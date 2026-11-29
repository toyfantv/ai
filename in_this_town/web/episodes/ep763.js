// UNH-004 "Load the Dishwasher in Five Easy Steps" (video-farm stories/scripts/UNH-004_load_the_dishwasher_in_five_easy_steps.md),
// ~62 s, 9:16, 60 fps, narrated by the house storyteller (Antoni, episodes/ep763_load_the_dishwasher.json). A five-step tutorial
// skips three, repeats four, jumps to eleven and B; every mistake makes the dishwasher bigger, until it holds the sofa, the car and
// a polite horse, and washes the street and the moon. Then Mum walks in and turns one fork round.
// Sets: Polyfork's Open Plan kit (the kitchen) and Neighborhood Pathways kit (the street) built whole; the props are code
// (engine/dishwasher763.js); the cat in a sweater and the horse are animal villagers (engine/acnh.js, local models only).
// VFX (engine/vfxkit): the growth pops (shockwave + heat haze), the fork's ribbon, the dial (clockwork-dial impact frame), the wash
// (ground vortex, helix beams of water to the moon, spray slash ribbons, diagonal-slash impact frame, steam). Colour vs mono:
// the fork alone in colour (engine/colormono.js). Timings come from the narration's word times (build/ep763/timeline.json).
//   tools/ep763/st.sh 0.5 1 2 3        stills on the Intel graphics (no gpu lock); RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov"
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DUSK } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { installColorMono } from '../engine/colormono.js';
import { smoke } from '../engine/inventcar.js';
import { sparkles } from '../engine/atmos.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, walkBetween, talkEnvelope, blinkEyes, hopAt } from '../engine/acnh.js';
import { buildKit } from '/web/assets/pfkits/neighborhood/kit.mjs';
import { buildKit as buildKitOP } from '/web/assets/pfkits/openplan/kit.mjs';
import { S, MAT, dishwasher, rackLine, groundPath, mug, coffee, stockPot, fork, moon, fridgeNotes, DIAL_ANG, plateGeos, plateBand } from '../engine/dishwasher763.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.92, QM = 0.97;
const LEAD = 'farm_trend_street_boy', MUM = 'farm_classic_mom';
const KX = v3(-800, 0, 0);                                         // the kitchen's origin (Open Plan kit metres x S)
const Kp = (x, y, z) => v3(KX.x + x * S, KX.y + y * S, KX.z + z * S);
const Xp = (x, y, z) => v3(x * S, y * S, z * S);                    // the street (Neighborhood kit metres x S)
const FLOOR = 0.05 * S;                                            // the kitchen's floor tiles' top
const ENV_OUT = { ...DUSK, ...P({ top: '#24306e', horizon: '#ff9f72', haze: '#c99aa6', sunColor: '#ffbf8a', hemiSky: '#9fa8d8', hemiGround: '#4c4a44' }),
  sunDir: v3(0.75, 0.22, 0.35), sunI: 2.2, sunDisc: 0, sunSize: 1.3, hemiI: 1.05, amb: 0.2, envI: 0.5, exposure: 1.0, bloom: 0.05, vig: 0,
  saturation: 1.12, contrast: 1.04, clarity: +(new URLSearchParams(location.search).get('clar') ?? 0.12), bounce: 0.35,   /* clarity 0.3 drew thin edge halos (ep761's finding); ?clar= compares */ fogNear: 260, fogFar: 1400, stars: 0.25, moon: 0, win: 1.2, lamp: 2.4 };
const ENV_IN = { ...ENV_OUT, sunI: 0.0, hemiI: 1.15, amb: 0.28, hemiSky: new THREE.Color('#ffe9cf'), hemiGround: new THREE.Color('#8a6a52'), fogNear: 4000, fogFar: 9000, bounce: 0.45 };
const ENV_MONO = { ...ENV_IN, hemiI: 0.25, amb: 0.04 };

// ---- helpers (ep751) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c, q = QS) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * q, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), gaze: o.gaze }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1, q = QS) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * q, b = c.J.fa * q, S0 = arm.getWorldPosition(v3());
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
function measure(c, q) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  return { hip: c.hipY * q, thigh: c.J.thigh * q, shin: c.J.shin * q, foot: c.hipY * q - (c.J.thigh + c.J.shin) * q, q };
}
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph);
  const a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  const hip = m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k - a);
  c.hips.position.y = (hip + Math.abs(Math.cos(ph)) * amp * 0.12) / m.q;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
function walkArms(c, ph, amp) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(Math.sin(ph) * amp * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.25, 0, 0)); }
const hand = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
// walk c from a to b between t0 and t1 (ease at both ends), facing the way it goes (or backwards); returns { p, moving, dist }
function walkTo(c, t, t0, t1, a, b, { back = false, stride = 0.5, amp = 0.55, crouch = 0, yaw = null } = {}) {
  const u = clamp((t - t0) / Math.max(1e-3, t1 - t0)), e = easeInOut(u), p = lp3(a, b, e), dist = a.distanceTo(b) * e;
  const y = yaw ?? (yawTo(a, b) + (back ? Math.PI : 0));
  place(c, p, y);
  const moving = u > 0.02 && u < 0.98;
  const ph = dist * stride * (back ? -1 : 1);
  legs(c, ph, moving ? amp : 0, crouch);
  walkArms(c, ph, moving ? amp * 0.8 : 0);
  return { p, moving, dist };
}

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function wordAfter(word, after) { for (const c of ctx.TL.captions) if (c.start > after && c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase()) return c.start; throw new Error('no word ' + word + ' after ' + after); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    rack: wordT('rack'), keep: L(1).start, neighbour1: wordT('neighbour', 1), say: wordT('say'), hello: wordT('hello'),
    s2: L(2).start, every: wordT('every', 1), plate: wordT('plate'), mum1: wordT('mum', 1), she: wordT('she'), why: wordT('why'), endWhy: L(2).end,
    s3: L(3).start, three: wordT('three'), s4: L(4).start, cups: wordT('cups'), upside1: wordT('upside', 1), not1: wordT('not', 1), that1: wordT('that', 1),
    careful: L(5).start, every2: wordT('every', 2), bigger: wordT('bigger'), mum2: wordT('mum', 2), quieter: wordT('quieter'),
    s4b: L(6).start, big: wordT('big'), fit: wordT('fit'), that2: L(7).start, counts: wordT('counts'),
    s11: L(8).start, load: wordT('load'), sofa: wordT('sofa'), car: wordT('car'), polite: wordT('polite'), horse1: wordT('horse', 1),
    hes: L(9).start, before: wordT('before'), s_face: L(10).start, face3: wordT('face', 2), mum3: wordT('mum', 3),
    sB: L(11).start, there3: wordAfter('there', L(11).start), fork1: wordT('fork', 1),
    room: L(12).start, fork2: wordT('fork', 2), never: wordT('never'),
    thr: L(13).start, across: wordT('across'), street: wordT('street'),
    choose: L(14).start, not2: wordT('not', 2), one3: L(14).end,
    press: L(15).start, stand: wordT('stand'), behind: wordT('behind'), nb2: wordT('neighbour', 2), climax: L(15).end,
    open: L(16).start, everything: wordT('happy') - 0.2, spotless: wordT('ending'),
    even: L(17).start, nb3: wordT('neighbour', 3), even2: wordT('even', 2), moon: wordT('moon'),
    s5: L(18).start, mum4: wordT('mum', 4), walks: wordT('walks'), s5end: L(18).end, end: ctx.dur,
  };
  T.rack0b = 1.3;
  T.pan = T.big + 0.3;   // "It's too big. It won't fit." (the pan is never named since the double-entendre pass)
  T.pop1 = T.bigger + 0.06; T.pop2 = T.counts + 0.12;
  T.cupDrop = T.upside1 - 0.05; T.cup2 = T.not1 + 0.25; T.cup3 = T.not1 + 0.62;
  T.throwAt = T.across - 0.35; T.land = T.street + 0.05; T.slam = T.land + 0.28;
  T.bolt = T.not2 - 0.12; T.beep = T.press + 0.3;
  T.hold0 = T.climax + 1.05; T.hold1 = T.hold0 + 0.5; T.hit = T.hold1 + 0.5;
  T.doorOpen = T.open + 0.35;
  T.fork0 = T.walks + 0.3; T.click = T.fork0 + 1.1; T.stare = T.fork0 + 1.6; T.ding = T.stare + 0.6;
}

// ---- where things are ----
const DWK = () => Kp(-1.95, 0.05, -4.95);                 // the kitchen dishwasher's root (left-back corner)
const DWG = () => Xp(18.6, 0, -10.8);                     // the garage-sized one on the front lawn (k 8)
const DWH = () => Xp(15.8, 0, -20.76);                    // the house-sized one in place of the ranch (k 14)
function dwState(t, sh) {
  const n = sh;
  if (/^g_/.test(n)) return { at: DWG(), k: 8 };
  if (/^(h_|t_|d_|p_|c_|o_|e_|m_)/.test(n)) return { at: DWH(), k: 14 };
  const k = t < T.pop1 ? 1 : t < T.pop2 ? 2 : 3.08;
  return { at: DWK(), k };
}

// ---- poses ----
function poseLead(t, sh) {
  const c = W.lead; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, gaze;
  W.heldPlate.visible = false; W.heldCup.visible = false; W.pot.visible = false; W.forkH.visible = false;
  const DW = W.dw;
  if (sh === 'rack0' || sh === 'rack1') {                      // kitchen: crouched, walking backwards, both hands on the rack's handle
    const fr = W.kPath.at(W.frontK(t)); const p = fr.p.clone().addScaledVector(fr.tan, 0.42 * S); p.y = FLOOR;
    const yaw = Math.atan2(-fr.tan.x, -fr.tan.z);
    place(c, p, yaw); const ph = -(W.frontK(t)) * 0.95; legs(c, ph, 0.32, 0.42); c.torso.rotation.x = 0.55;
    const hp = fr.p.clone().addScaledVector(fr.tan, 0.03 * S); hp.y = FLOOR + 0.16 * S;
    const side = fr.tan.clone().cross(v3(0, 1, 0)).normalize();
    reach(c, 0, hp.clone().addScaledVector(side, 0.09 * S), v3(0, -1, 0.3), 1); reach(c, 1, hp.clone().addScaledVector(side, -0.09 * S), v3(0, -1, 0.3), 1);
    fc = 'focused'; look = hp.clone().add(v3(0, 1.2, 0));
  } else if (/^out/.test(sh)) {                                // the street: the same backwards pull, to the neighbour's step
    const f = W.frontX(t), fr = W.xPath.at(f); const p = fr.p.clone().addScaledVector(fr.tan, 0.42 * S);
    let yaw = Math.atan2(-fr.tan.x, -fr.tan.z);
    const moving = W.frontX(t + 0.05) - W.frontX(t - 0.05) > 0.02;
    const aside = smooth(T.neighbour1 + 0.3, T.say + 0.1, t), sd = fr.tan.clone().cross(v3(0, 1, 0)).normalize();
    p.addScaledVector(sd, 0.8 * S * aside).addScaledVector(fr.tan, -0.25 * S * aside);
    yaw = yaw + wrap(yawTo(p, W.NS) - yaw) * aside;
    place(c, p, yaw); legs(c, -f * 0.95, moving ? 0.32 : 0, moving ? 0.42 : 0.42 * (1 - smooth(T.say - 0.3, T.say, t)));
    const up = smooth(T.say - 0.3, T.say, t);
    c.torso.rotation.x = 0.55 * (1 - up);
    const hp = fr.p.clone().addScaledVector(fr.tan, 0.03 * S); hp.y = 0.16 * S;
    const side = fr.tan.clone().cross(v3(0, 1, 0)).normalize();
    if (up < 1) { reach(c, 0, hp.clone().addScaledVector(side, 0.09 * S), v3(0, -1, 0.3), 1 - up); reach(c, 1, hp.clone().addScaledVector(side, -0.09 * S), v3(0, -1, 0.3), 1 - up); }
    if (t > T.hello - 0.1) { const w = smooth(T.hello - 0.1, T.hello + 0.15, t) * (1 - smooth(T.s2 - 0.35, T.s2 - 0.1, t)); reach(c, 1, c.root.localToWorld(xs(-1.2, 4.9 + 0.15 * Math.sin((t - T.hello) * 9), 0.7)), v3(-1, 0, -0.3), w); }
    fc = t < T.say ? 'focused' : 'bored'; look = hp.clone().add(v3(0, 1, 0));
    if (t > T.say) look = W.catHead();
  } else if (sh === 'load' || sh === 'mumIn' || sh === 'mumWhy' || sh === 'stareM' || sh === 'stareP') {   // loading plates into the long rack
    const p = Kp(-0.95, 0.05, -1.2); place(c, p, -Math.PI / 2 + 0.25); legs(c, 0, 0, 0.35); c.torso.rotation.x = 0.35;
    const cyc = ((t - T.s2) % 1.6 + 1.6) % 1.6, put = smooth(0.35, 0.8, cyc) * (1 - smooth(1.2, 1.5, cyc));
    const slot = Kp(-1.65, 0.05 + 0.17, -1.2 - 0.15); const hold = c.root.localToWorld(xs(-0.6, 3.2, 1.6));
    const hp = lp3(hold, slot, put);
    reach(c, 1, hp, v3(-0.5, -1, 0.2), 1); reach(c, 0, hp.clone().add(v3(0, 0, 0.35)), v3(0.5, -1, 0.2), 1);
    W.heldPlate.visible = put < 0.95; W.heldPlate.position.copy(hp).add(v3(0, 0.25, 0)); W.heldPlate.rotation.set(0, Math.PI / 2, 0);
    fc = t > T.mum1 ? 'skeptic' : 'focused'; look = t > T.mum1 + 0.2 ? H(W.mum, QM) : slot;
  } else if (sh === 'fridge0' || sh === 'fridge1') {
    const p = Kp(0.25, 0.05, -2.7); place(c, p, yawTo(p, Kp(-0.95, 0, -4.25))); legs(c, 0, 0, 0); armsDown(c, 0.02);
    reach(c, 1, c.root.localToWorld(xs(-0.9, 3.3, 1.5)), v3(-0.5, -1, 0), 1);
    W.heldPlate.visible = true; W.heldPlate.position.copy(hand(c, 1)).add(v3(0, 0.3, 0)); W.heldPlate.rotation.set(0, c.root.rotation.y, 0);
    fc = 'skeptic'; look = W.notesP().clone();
  } else if (/^cup/.test(sh)) {                                // the top rack: a cup upside down
    const p = Kp(-2.3, 0.05, -3.6); place(c, p, yawTo(p, Kp(-1.65, 0, -4.4))); legs(c, 0, 0, 0.3); c.torso.rotation.x = 0.35;
    const slot = DW.world(v3(-0.05, 0.62, -0.1 + 0.32));
    const put = smooth(T.s4 + 0.2, T.cups - 0.1, t) * (1 - smooth(T.cupDrop + 0.1, T.cupDrop + 0.5, t));
    const hp = lp3(c.root.localToWorld(xs(-0.7, 3.1, 1.5)), slot.clone().add(v3(0, 0.55, 0)), put);
    reach(c, 1, hp, v3(-0.5, -1, 0.2), 1);
    W.heldCup.visible = t < T.cupDrop; W.heldCup.position.copy(hp).add(v3(0, -0.1, 0)); W.heldCup.rotation.set(Math.PI, 0, 0);
    const up = smooth(T.cupDrop + 0.15, T.cupDrop + 0.5, t);
    c.torso.rotation.x = 0.35 * (1 - up) - 0.1 * up; legs(c, 0, 0, 0.3 * (1 - up));
    fc = t < T.cupDrop + 0.2 ? 'focused' : t < T.not1 ? 'surprised' : 'bored'; look = t < T.cupDrop + 0.1 ? slot : Kp(-1.5, 2.6, -3.6);
  } else if (/^(grow|pan|pop2)/.test(sh)) {
    const k = W.dwK, front = 0.6 * k;          // the dishwasher's front from its back (m)
    const zf = -4.95 + front;
    if (sh === 'pan0' || sh === 'pan1') {
      const p = Kp(-1.95 + 0.3 * k + 0.05, 0.05, zf + 0.55 + 0.735 * k + 0.2); place(c, p, Math.PI); legs(c, 0, 0, 0.12);
      const push = sh === 'pan1' ? 0.5 + 0.5 * Math.sin(Math.max(0, t - T.pan) * 9) : 0;
      const lift = smooth(T.s4b, T.s4b + 0.5, t);
      c.torso.rotation.x = 0.25 + 0.12 * push * smooth(T.pan, T.pan + 0.2, t);
      const pc = W.potPos(t);
      W.pot.visible = true; W.pot.position.copy(pc); W.pot.rotation.set(0.05 * push * smooth(T.pan, T.pan + 0.2, t), 0.3, 0);
      reach(c, 0, pc.clone().add(xs(0.75, 0.6, 0.15)), v3(0.6, -1, 0.2), lift); reach(c, 1, pc.clone().add(xs(-0.75, 0.6, 0.15)), v3(-0.6, -1, 0.2), lift);
      fc = t < T.fit ? 'focused' : 'annoyed' === 'x' ? 'x' : 'skeptic'; look = pc.clone();
    } else {
      const back = sh === 'grow0' ? smooth(T.careful + 0.3, T.careful + 0.9, t) : 1;
      const p = Kp(0.75, 0.05, -2.5 + 0.35 * back + (sh === 'pop2' ? 0.3 : 0)); place(c, p, yawTo(p, Kp(-1.4, 0, -4.2)));
      legs(c, 0, 0, 0); armsDown(c, 0.02);
      fc = t < T.pop1 ? 'nervous' : t < T.pop1 + 0.6 ? 'shocked' : sh === 'pop2' ? (t < T.pop2 ? 'bored' : 'shocked') : 'nervous';
      look = DW.world(v3(0, 0.85, -0.3));
    }
  } else if (/^g_/.test(sh)) {                                 // the front lawn: beside the garage-sized dishwasher, deadpan
    const p = Xp(25.3, 0, -1.6); place(c, p, -0.5); legs(c, 0, 0, 0); armsDown(c, 0.02);
    fc = 'bored'; look = sh === 'g_mum' || sh === 'g_car2' ? H(W.mum, QM) : DW.world(v3(0, 0.3, 0.2));
    if (sh === 'g_est') look = ctx.camera.position.clone();
  } else if (sh === 'h_est' || sh === 'h_lead' || sh === 'h_pov') {
    const p = Xp(25.6, 0, -3.0); place(c, p, yawTo(p, Xp(20, 0, -12.4))); legs(c, 0, 0, 0); armsDown(c);
    reach(c, 1, c.root.localToWorld(xs(-0.8, 3.6, 1.6)), v3(-0.5, -1, 0), 1);
    W.forkH.visible = true; W.forkPin(c, 1);
    fc = sh === 'h_pov' && t > T.never ? 'bored' : 'skeptic'; look = sh === 'h_pov' && t > T.never - 0.1 ? hand(c, 1) : DW.world(v3(0, 0.5, -0.2));
    if (sh === 'h_est') look = DW.world(v3(0, 0.85, 0));
  } else if (/^t_/.test(sh)) {                                 // the throw, from the neighbour's step
    const p = W.NS.clone().add(Xp(1.0, 0, -0.4)); place(c, p, yawTo(p, Xp(20, 0, -12.4)));
    legs(c, 0, 0, 0); armsDown(c);
    const wind = smooth(T.thr + 0.2, T.throwAt - 0.05, t), rel = smooth(T.throwAt - 0.05, T.throwAt + 0.12, t);
    const back = c.root.localToWorld(xs(-1.2, 5.8, -1.4)), fwd = c.root.localToWorld(xs(-0.6, 4.2, 2.6));
    reach(c, 1, lp3(lp3(c.root.localToWorld(xs(-0.9, 3.3, 1.2)), back, wind), fwd, rel), v3(-1, -0.2, -0.3), 1);
    c.torso.rotation.y = 0.3 * wind - 0.6 * rel; c.torso.rotation.x = 0.15 * rel;
    W.forkH.visible = t < T.throwAt; if (W.forkH.visible) W.forkPin(c, 1);
    fc = t < T.throwAt ? 'focused' : 'bored'; look = W.dw.slotWorld();
  } else if (/^d_/.test(sh)) {                                 // the dial: braced, hauling it round with both hands
    const dc = DW.dialWorld(), p = dc.clone().add(v3(-0.4, 0, 0)); p.y = 0; p.z += 1.9;
    place(c, p, Math.PI); legs(c, 0, 0, 0.25);
    const a = W.dialA(t), r = 0.035 * 14 * S * 0.62;
    const g1 = dc.clone().add(v3(Math.sin(a) * r, Math.cos(a) * r, 0.25)), g2 = dc.clone().add(v3(-Math.sin(a) * r, -Math.cos(a) * r, 0.25));
    reach(c, 0, g2, v3(0.6, -1, 0.3), 1); reach(c, 1, g1, v3(-0.6, -1, 0.3), 1);
    c.torso.rotation.x = 0.2 + 0.08 * Math.sin(t * 7) * (t < T.bolt ? 1 : 0); c.torso.rotation.z = -0.1 * Math.sin(a);
    fc = t < T.bolt ? 'focused' : t < T.not2 ? 'shocked' : 'bored'; look = dc;
  } else if (sh === 'p_start') {
    const b = DW.world(v3(0.216, 0.062, 0.02)), p = b.clone().add(v3(0, 0, 2.2)); p.y = 0; p.x -= 0.6;
    place(c, p, Math.PI); legs(c, 0, 0, 0.3); c.torso.rotation.x = 0.3;
    const pr = smooth(T.press, T.beep, t) * (1 - smooth(T.beep + 0.15, T.beep + 0.4, t));
    reach(c, 1, lp3(c.root.localToWorld(xs(-0.8, 3.0, 1.5)), b.clone().add(v3(0, 0, 0.25)), pr), v3(-0.5, -1, 0), 1);
    fc = 'focused'; look = b;
  } else if (sh === 'p_run' || /^c_/.test(sh) || sh === 'e_nb') {      // runs across the street and crouches behind the cat
    const from = Xp(22.5, 0, -0.8), to = W.NS.clone().add(Xp(0.43, 0, 0.55));   // behind the cat, clear of him (clip probe)
    if (sh === 'p_run') {
      // round the cat, not through him (clipping probe: the straight line passed 0.09 m from his centre)
      const wp = W.NS.clone().add(Xp(0.85, 0, -0.25)), t0 = T.stand - 0.2, t1 = T.nb2 + 0.25, l1 = from.distanceTo(wp), l2 = wp.distanceTo(to), tm = t0 + (t1 - t0) * l1 / (l1 + l2);
      const r = t < tm ? walkTo(c, t, t0, tm, from, wp, { stride: 0.7, amp: 0.85 }) : walkTo(c, t, tm, t1, wp, to, { stride: 0.7, amp: 0.85 }); void r;
      const cr = smooth(T.nb2 + 0.15, T.nb2 + 0.45, t);
      if (cr > 0) { c.root.rotation.y = lerp(c.root.rotation.y, W.yawNS + Math.PI, cr); legs(c, 0, 0, 0.75 * cr); c.torso.rotation.x = 0.35 * cr; c.root.position.y += 0.075 * S * cr; }
    } else { place(c, to, W.yawNS + Math.PI); legs(c, 0, 0, 0.75); c.torso.rotation.x = 0.35; c.root.position.y += 0.075 * S; }   // the crouch's shins clear of the ground
    armsDown(c); reach(c, 0, c.root.localToWorld(xs(0.9, 1.9, 1.3)), v3(0.4, -1, 0.3), smooth(T.nb2, T.nb2 + 0.4, t)); reach(c, 1, c.root.localToWorld(xs(-0.9, 1.9, 1.3)), v3(-0.4, -1, 0.3), smooth(T.nb2, T.nb2 + 0.4, t));
    fc = /^c_/.test(sh) ? (t < T.hit ? 'nervous' : 'shocked') : 'nervous'; look = DW.world(v3(0, 0.8, 0));
    if (sh === 'e_nb') { fc = 'bored'; look = W.catHead(); }
  } else if (/^o_/.test(sh) || sh === 'e_moon' || /^m_/.test(sh)) {   // in front of the giant door (the last stare)
    const p = Xp(24.2, 0, -0.6); place(c, p, -0.35); legs(c, 0, 0, 0); armsDown(c);
    fc = 'bored'; look = ctx.camera.position.clone();
    if (sh !== 'm_stare') c.root.visible = sh === 'o_door';
  } else c.root.visible = false;
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2, { gaze });
}

function poseMum(t, sh) {
  const c = W.mum; rs(c); c.root.visible = false;
  let fc = 'neutral', look = null;
  // the mug: held at a right-angled elbow, raised in front of her chin for the sip beats (a hand at the mouth folds this
  // blocky arm past ~120 degrees: the forearm floated over an open sleeve; the clipping review)
  const sip = (k) => { c.root.updateMatrixWorld(true); const q = c.root.getWorldQuaternion(new THREE.Quaternion()), ua = c.J.ua * QM, fa = c.J.fa * QM;
    const up = v3(0, 1, 0), fw = v3(0, 0, 1).applyQuaternion(q), sd = v3(1, 0, 0).applyQuaternion(q), sh0 = c.arms[1].getWorldPosition(v3());
    const hold = sh0.clone().addScaledVector(up, -0.92 * ua).addScaledVector(fw, 0.95 * fa).addScaledVector(sd, -0.15 * ua);
    const lift = sh0.clone().addScaledVector(up, 0.38 * ua).addScaledVector(fw, 1.12 * ua).addScaledVector(sd, -0.45 * ua);
    const mp = lp3(hold, lift, k); W.mugSd = sd; reach(c, 1, mp, v3(0.45, -1, -0.15).applyQuaternion(q), 1, QM); return mp; };
  if (sh === 'mumIn' || sh === 'mumWhy' || sh === 'stareM' || sh === 'stareP' || sh === 'load') {
    c.root.visible = true;
    const a = Kp(-4.6, 0.05, -0.6), b = Kp(-2.35, 0.05, -0.2);
    walkTo(c, t, T.plate - 0.2, T.endWhy + 0.2, a, b, { stride: 0.5, amp: 0.45 });
    const mp = sip(t > T.she ? smooth(T.she, T.she + 0.3, t) * (1 - smooth(T.why + 0.3, T.why + 0.6, t)) : 0);
    W.mumMug.position.copy(mp).add(v3(0, -0.3, 0)).addScaledVector(W.mugSd, 0.1); W.mumMug.visible = true;
    fc = t > T.endWhy ? 'skeptic' : 'neutral'; look = H(W.lead);
  } else if (sh === 'mumQ') {
    c.root.visible = true; { const p = Kp(-2.0, 0.05, -1.3); place(c, p, yawTo(p, Kp(-1.4, 0, -4.2))); } legs(c, 0, 0, 0); armsDown(c);
    const mp = sip(smooth(T.mum2 + 0.1, T.mum2 + 0.45, t)); W.mumMug.position.copy(mp).add(v3(0, -0.3, 0)).addScaledVector(W.mugSd, 0.1); W.mumMug.visible = true;
    fc = 'skeptic'; look = W.dw.world(v3(0, 0.85, 0));
  } else if (sh === 'g_mum' || sh === 'g_car2') {
    c.root.visible = true;
    walkTo(c, t, T.s_face - 0.4, T.mum3 + 0.4, Xp(19, 0, 0.5), Xp(25, 0, 0.5), { stride: 0.5, amp: 0.45 });
    const mp = sip(0); W.mumMug.position.copy(mp).add(v3(0, -0.3, 0)).addScaledVector(W.mugSd, 0.1); W.mumMug.visible = true;
    fc = 'neutral'; look = null;
  } else if (/^m_/.test(sh) && sh !== 'm_stare') {          // up the giant door, the fork
    c.root.visible = true;
    const d0 = W.rampAt(0.45).add(Xp(1.8, 0, 0)), d1 = (() => { const sl = W.dw.slotWorld(), o = W.rampAt(0.07).add(Xp(1.8, 0, 0)), d = o.clone().sub(sl); d.y = 0; d.setLength(0.42 * S); const p = sl.clone().add(d); p.y = W.rampY(p); return p; })();   // within arm's reach of the basket (clipping review: the fork was floating)
    if (sh === 'm_walk') {
      const r = walkTo(c, t, T.s5 + 0.2, T.fork0 - 0.1, d0, d1, { stride: 0.55, amp: 0.45 });
      c.root.position.y = W.rampY(r.p);
      const mp = sip(0); W.mumMug.position.copy(mp).add(v3(0, -0.3, 0)).addScaledVector(W.mugSd, 0.1); W.mumMug.visible = true;
    } else {
      place(c, d1, yawTo(d1, W.dw.slotWorld()) ); c.root.position.y = W.rampY(d1); legs(c, 0, 0, 0); armsDown(c);
      const sl = W.dw.slotWorld();
      const k = smooth(T.fork0, T.fork0 + 0.3, t) * (1 - smooth(T.click + 0.1, T.click + 0.35, t));
      const lift = smooth(T.fork0 + 0.3, T.fork0 + 0.55, t) * (1 - smooth(T.click - 0.25, T.click, t));
      const hp = sl.clone().add(v3(0, 0.6 + 1.0 * lift, 0));
      reach(c, 0, lp3(c.root.localToWorld(xs(0.9, 3.0, 1.0)), hp, k), v3(0.6, -1, 0), 1, QM);
      const mp = sip(0); W.mumMug.position.copy(mp).add(v3(0, -0.3, 0)).addScaledVector(W.mugSd, 0.1); W.mumMug.visible = true;
      // the fork rides in her hand while lifted, turned round in the air (yaw 0 -> PI)
      W.forkFlip = { lift, k, hp, spin: smooth(T.fork0 + 0.55, T.click - 0.3, t) };
      if (t > T.click + 0.3) { const away = smooth(T.click + 0.3, T.click + 1.0, t); c.root.rotation.y += Math.PI * away; }
      fc = 'neutral'; look = sl;
    }
  }
  if (c.root.visible) { if (look) lookAtP(c, look, 0.85); face(c, fc, t, 0.55); }
}

// the villagers: the neighbour (a cat in a sweater) on his porch step, the polite horse in the racks
function poseCat(t, sh) {
  const v = W.cat; const on = /^out/.test(sh) || /^t_/.test(sh) || sh === 'p_run' || /^c_/.test(sh) || sh === 'e_nb';
  v.root.visible = on; if (!on) return;
  const p = W.NS.clone(), yaw = W.yawNS;
  if (/^out/.test(sh)) {
    const out = smooth(T.neighbour1 - 0.6, T.neighbour1, t);
    v.root.position.copy(lp3(W.NS.clone().addScaledVector(W.fwdNS, -0.6 * S), p, out)); v.root.rotation.y = yaw;
    if (t > T.say) v.body('wave', t - T.say, { blend: t < T.say + 0.25 ? ['idle', t, 1 - (t - T.say) / 0.25] : null }); else v.body(out > 0 && out < 1 ? 'walk' : 'idle', t);
    v.face({ eyes: t > T.say ? 'happy' : blinkEyes(t, 3), talk: talkEnvelope(t, [T.say, T.s2 - 0.1], { seed: 4 }) });
  } else if (/^t_/.test(sh)) {
    v.root.position.copy(p); v.root.rotation.y = yaw + 0.5; v.body('idle', t); v.face({ eyes: t > T.throwAt ? 'wide' : blinkEyes(t, 3) });
  } else if (sh === 'p_run' || /^c_/.test(sh)) {
    v.root.position.copy(p); v.root.rotation.y = yaw;
    if (sh === 'c_after') { v.body('cheer', t - (T.hit + 1.3), { blend: ['idle', t, 1 - smooth(T.hit + 1.3, T.hit + 1.5, t)] }); }
    else v.body(t > T.nb2 + 0.3 ? 'idle' : 'idle', t);
    v.fx({ turn: sh === 'p_run' ? 0.8 * smooth(T.nb2, T.nb2 + 0.4, t) : 0 });
    v.face({ eyes: /^c_/.test(sh) ? (t > T.hit ? 'wide' : 'half') : 'open' });
  } else if (sh === 'e_nb') {
    v.root.position.copy(p); v.root.rotation.y = yaw + 0.2; v.body('idle', t); v.fx({ squash: [1.04, 1.0] }); v.face({ eyes: t > T.nb3 + 0.3 && t < T.nb3 + 0.6 ? 'shut' : 'happy' });
  }
}
function poseHorse(t, sh) {
  const v = W.horse; const on = /^g_(horse|sit|mum|car2)/.test(sh) || sh === 'h_est' || sh === 'h_lead' || sh === 'h_pov' || sh === 'o_inside' || sh === 'o_door';
  v.root.visible = on; if (!on) return;
  if (sh === 'g_horse') {
    const a = W.rampAt(1.05), b = W.rampAt(0.1);
    const r = walkBetween(v, t, T.polite - 0.25, T.hes - 0.05, a, b, {}); void r;
    v.root.position.y = W.rampY(v.root.position);
    v.face({ eyes: blinkEyes(t, 5) });
  } else {
    const seat = W.dw.world(v3(0, 0.47 + 0.02, -0.03 + W.topOut - 0.22));
    v.root.position.copy(seat); v.root.position.y = seat.y - v.hipHeight * 0.62 + 0.06 * S; v.root.rotation.y = 0;
    v.body('sit', t);
    let turn = 0;
    if (sh === 'g_mum' || sh === 'g_car2') turn = -0.9 * smooth(T.horse1 + 2.2, T.face3 + 0.3, t);
    v.fx({ turn });
    const nod = sh === 'g_sit' ? Math.sin(clamp((t - (T.done ?? T.hes + 0.4)) / 0.5) * Math.PI) * 0.18 : 0;
    if (nod) v.model.rotation.x += nod;
    const shiny = sh === 'o_inside';
    v.face({ eyes: shiny ? (Math.floor((t - T.everything) / 0.45) % 3 === 1 ? 'shut' : 'happy') : blinkEyes(t, 5) });
  }
}

// ---- props and effects each frame ----
function propsAt(t, sh) {
  const DW = W.dw, st = dwState(t, sh); W.dwK = st.k;
  const kitchen = W.setOf(sh) === 'kitchen';
  // the dishwasher: position, scale, door, racks, dial
  DW.root.visible = !(sh === 'f_mono0' || sh === 'f_mono1' || /^rack/.test(sh) ? false : false) && !['f_mono0', 'f_mono1'].includes(sh);
  DW.root.position.copy(st.at);
  let door = 0, bottom = 0, top = 0, glow = 0, start = 0, dial = DIAL_ANG.eco, tines = true, basketMax = 99;
  if (kitchen) {
    door = Math.PI / 2; bottom = 0; top = /^cup/.test(sh) ? 0.3 : 0.0;
    if (/^(rack|load|mum|stare)/.test(sh)) { bottom = -9; }               // the endless line replaces it
    if (/^pan/.test(sh)) { bottom = 0.25; }
    if (/^grow|pop2/.test(sh)) { door = Math.PI / 2; }
    // the growth tremble before each pop
    const tr = (a) => (t > a - 0.9 && t < a ? Math.sin(t * 70) * 0.012 * smooth(a - 0.9, a - 0.1, t) : 0);
    DW.root.position.x += (tr(T.pop1) + tr(T.pop2)) * S;
  } else if (st.k === 8) {
    door = Math.PI / 2 + 0.136; bottom = 0.0; top = 0.26; tines = false;
  } else {
    // house-sized: open as a ramp, slammed shut after the fork, open again after the wash
    const ramp = Math.PI / 2 + 0.137;
    const sl = 1 - easeOut(smooth(T.slam - 0.02, T.slam + 0.12, t));
    const op = K.easeOutBack ? K.easeOutBack(clamp((t - T.doorOpen) / 0.45)) : smooth(T.doorOpen, T.doorOpen + 0.45, t);
    door = t < T.slam ? ramp : t < T.doorOpen ? ramp * sl : ramp * Math.min(1, op);
    bottom = 0.0; top = 0.0; tines = false; basketMax = 3.4;
    if (sh === 'm_walk' || sh === 'm_fork') bottom = 0.1;
    if (sh === 'o_inside') top = 0.3 * easeOut(smooth(T.everything - 0.05, T.everything + 0.55, t));   // the horse rolls out, gleaming
    dial = W.dialA(t);
    start = smooth(T.beep - 0.1, T.beep, t) * (1 - smooth(T.beep + 0.15, T.beep + 0.3, t));
    glow = t > T.beep ? (t < T.doorOpen ? 1 : 0.3) : 0;
  }
  W.topOut = top;
  DW.set({ k: st.k, door, bottom: Math.max(0, bottom), top, dial, start, glow, tines, basketMax });
  DW.bottom.visible = bottom > -1;
  // the rack's plates: in the kitchen and on the lawn they're plates; in the giant one they stand at the back only
  DW.plates.forEach((p, i) => { p.visible = st.k < 4 || i >= 5; });
  DW.mugs.forEach((m, i) => { m.visible = st.k < 4 ? !(/^cup/.test(sh) && i < 2 && t > T.cup2 - 0.3) : (i === 0 || i === 2); });
  DW.mugs[2].position.x = st.k < 4 ? 0.06 : 0.175;   // the giant racks: the right mug clear of the seated horse (clipping review)
  // the cups flying UP to the ceiling (pure: a constant upward "gravity" from each release time)
  const ceil = Kp(0, 2.6, 0).y;
  const flyUp = (cup, t0, from, i) => {
    if (t < t0) { cup.position.copy(from); cup.rotation.set(Math.PI, 0, 0); return; }
    const u = t - t0, y = from.y + 0.5 * 12 * S * u * u;
    const stuck = y > ceil - 0.096 * S;
    cup.position.set(from.x, stuck ? ceil - 0.096 * S * 0 - 0.001 : y, from.z);
    cup.rotation.set(Math.PI + (stuck ? 0 : 0.3 * u * (i - 1)), 0, 0);
    if (stuck) cup.position.y = ceil - 0.002;
  };
  W.cups.forEach((c, i) => { c.visible = kitchen && t > T.s4 && !/^(grow|pan|pop2)/.test(sh) ? (i === 0 ? t > T.cupDrop - 0.01 : t > [0, T.cup2, T.cup3][i] - 0.4) : kitchen && t >= T.s4; });
  if (kitchen) {
    flyUp(W.cups[0], T.cupDrop, DW.world(v3(-0.05, 0.6, -0.1 + 0.3)), 0);
    flyUp(W.cups[1], T.cup2, DW.world(v3(-0.18, 0.575, -0.15 + 0.3)), 1);
    flyUp(W.cups[2], T.cup3, DW.world(v3(0.18, 0.575, -0.15 + 0.3)), 2);
    // on the ceiling after a pop: they stay where they stuck (x, z of the k-1 rack positions)
    if (t > T.pop1) W.cups.forEach((c, i) => { const p = [v3(-1.7, 0, -4.15), v3(-1.83, 0, -4.2), v3(-1.47, 0, -4.2)][i]; c.position.copy(Kp(p.x, 0, p.z)); c.position.y = ceil - 0.002; c.rotation.set(Math.PI, 0, 0); c.visible = true; });
  }
  // the fridge: shoved aside by the growing dishwasher
  if (W.fridge) { const right = -1.95 + 0.6 * (kitchen ? st.k : 1) + 0.05; W.fridge.position.x = Math.max(-0.95, right + 0.36) * 1; W.notes.position.set(W.fridge.position.x, 1.18, -4.243); }
  // the endless rack (kitchen and street)
  if (/^(rack|load|mum|stare)/.test(sh)) {
    const front = /^rack/.test(sh) ? W.frontK(t) : W.frontK(T.keep);
    W.rl.group.visible = true;
    W.rl.set(W.kPath, front, { yawAt: /^(load|mum|stare)/.test(sh) ? (i, p, yaw) => W.plateYaw(t, i, p, yaw) : (i, p, yaw) => yaw + Math.PI / 2 + Math.sin(t * 40 + i * 1.7) * 0.06 * (/^rack/.test(sh) ? 1 : 0) });
  } else if (/^out/.test(sh)) {
    W.rl.group.visible = true;
    W.rl.set(W.xPath, W.frontX(t), { yawAt: (i, p, yaw) => yaw + Math.PI / 2 + Math.sin(t * 40 + i * 1.7) * 0.06 * (W.frontX(t + 0.05) > W.frontX(t - 0.05) + 0.01 ? 1 : 0) });
  } else W.rl.group.visible = false;
  // the outdoor loads: the sofa, the car, the horse (pure positions on the ramp / in the racks)
  const big = st.k >= 8;
  W.sofa.visible = big && (sh !== 'g_est' && (sh !== 'g_sofa' || true)); W.car.visible = big && !['g_est', 'g_sofa'].includes(sh);
  if (big) {
    const inSofa = DW.world(v3(0.16, 0.125, -0.28)), inCar = DW.world(v3(-0.13, 0.125, -0.27));
    if (sh === 'g_sofa') { const u = easeInOut(clamp((t - T.sofa + 0.35) / 0.8)); const a = W.rampAt(1.12); const pos = u < 0.6 ? lp3(a, W.rampAt(0.05), u / 0.6) : lp3(W.rampAt(0.05), inSofa, (u - 0.6) / 0.4); W.sofa.position.copy(pos); if (u < 0.6) W.sofa.position.y = W.rampY(pos); W.sofa.rotation.set(0, Math.PI, 0); W.sofa.position.x += 0.13 * 8 * S * 0; }
    else { W.sofa.position.copy(inSofa); W.sofa.rotation.set(0, Math.PI, 0); }
    if (sh === 'g_car') { const u = easeInOut(clamp((t - T.car + 0.3) / 0.75)); const a = W.rampAt(1.5).add(v3(-0.13 * 8 * S, 0, 0)), b = W.rampAt(0.02).add(v3(-0.13 * 8 * S, 0, 0)); const pos = u < 0.7 ? lp3(a, b, u / 0.7) : lp3(b, inCar, (u - 0.7) / 0.3); W.car.position.copy(pos); if (u < 0.7) W.car.position.y = W.rampY(pos); W.car.rotation.set(u < 0.7 && u > 0.05 ? 0.135 : 0, 0, 0); }
    else { W.car.position.copy(inCar); W.car.rotation.set(0, 0, 0); }
    if (sh === 'g_car2') { const k = smooth(T.face3 - 0.1, T.face3 + 0.4, t); W.car.rotation.y = 0.32 * k; }
    const blink = sh === 'g_car2' && t > T.mum3 - 0.05 && (Math.floor((t - T.mum3 + 0.05) / 0.16) % 2 === 0) && t < T.mum3 + 0.6;
    W.carLights.forEach((l) => { l.material.emissiveIntensity = blink ? 6 : 0.4; });
    if (st.k === 14) { W.sofa.position.y += 0; }
  }
  // the house's roof: lifted onto the giant dishwasher; the ranch's walls gone (the dishwasher fills the house)
  const house = st.k === 14;
  W.ranch.forEach((o) => { o.visible = !house; });
  W.roof.visible = house;
  if (house) { DW.root.updateMatrixWorld(true); const topY = DW.world(v3(0, 0.85, 0)).y; W.roof.position.set(0, topY - W.eave + 0.05 * S, 0); }
  // the pickup on the drive: away while the car loads (there is one family car)
  if (W.pickup) W.pickup.visible = !big;
  // fork: held, flying, in the basket, lifted by Mum
  W.forkF.visible = false; W.forkF.scale.setScalar(S * (sh === 'm_fork' ? 2.2 : 1));   // Mum's fork reads in her hand (a serving-size fork)
  if (/^t_fly|^t_slam/.test(sh) || (/^(t_wind)/.test(sh) && t > T.throwAt)) {
    const p = W.forkPath(t); W.forkF.visible = true; W.forkF.position.copy(p.p); W.forkF.rotation.set(t * 22, 0.6, t * 9);
  }
  if (t > T.land && !/^(t_|f_mono)/.test(sh) && st.k === 14) {
    W.forkF.visible = true; const sl = DW.slotWorld();
    const ff = W.forkFlip;
    if (sh === 'm_fork' && ff && ff.k > 0) {
      W.forkF.position.copy(sl).add(v3(0, 0.75 * ff.lift * 1.1, 0)); W.forkF.rotation.set(0, Math.PI * ff.spin, 0);
      if (ff.lift > 0.02) { W.forkF.position.copy(ff.hp).add(v3(0, -0.1, 0)); }
    } else { W.forkF.position.copy(sl); W.forkF.rotation.set(0, t > T.click ? Math.PI : 0, 0); }
  }
  W.forkFlip = null;
  // the monochrome fork on the counter
  W.forkC.visible = sh === 'f_mono0' || sh === 'f_mono1';
  // the ceiling plaster dust and the fridge notes are always there; the moon is always in the sky
}

// the fork's flight: an arc from the lead's hand to the cutlery basket's slot
function forkFlight() {
  const a = W.NS.clone().add(Xp(1.3, 2.2, -0.6)), b = () => W.dw.slotWorld();
  return (t) => {
    const u = clamp((t - T.throwAt) / (T.land - T.throwAt)), B = b(), p = lp3(a, B, u); p.y += Math.sin(u * Math.PI) * 6 * S;
    return { p, u };
  };
}

// ---- puffs: steam, plaster dust, spray ----
function puffs(t, sh) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 6), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  const set = W.setOf(sh);
  if (set === 'kitchen') {
    // the pops: a puff ring round the base; at the second, plaster dust off the ceiling
    for (const [tp, n] of [[T.pop1, 14], [T.pop2, 18]]) if (t > tp && t < tp + 2) for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, c = W.dw.world(v3(0, 0.05, -0.3)); list.push({ t0: tp, pos: c.clone().add(v3(Math.cos(a) * 2.2 * W.dwK, 0.4, Math.sin(a) * 2.2 * W.dwK)), vel: v3(Math.cos(a) * 9, 1.2, Math.sin(a) * 9), size: 2.2, grow: 1.4, dur: 1.2, color: '#f1ece2', alpha: 0.6 }); }
    if (t > T.pop2) emit(T.pop2, T.pop2 + 0.8, 40, (t0, k) => ({ t0, pos: W.dw.world(v3((R(k) - 0.5) * 0.6, 0.85, -0.3 + (R(k + 1) - 0.5) * 0.4)).setY(Kp(0, 2.55, 0).y), vel: v3(0, -2, 0), rise: -5, size: 0.5 + R(k + 2) * 0.9, grow: 0.8, dur: 1.5, color: '#efe9dd', alpha: 0.85 }));
  }
  if (W.dwK === 14) {
    // steam leaking from the door seams in the anticipation, then the great rinse cloud, then steam rolling down the street
    if (t > T.climax && t < T.hold0) emit(T.climax, T.hold0, 22, (t0, k) => { const s = W.dw.world(v3((R(k) - 0.5) * 0.6, 0.12 + R(k + 1) * 0.7, 0.01)); return { t0, pos: s, vel: v3((R(k + 2) - 0.5) * 6, 3, 6), rise: 3, size: 4 + R(k + 3) * 4, grow: 1.6, dur: 1.6, color: '#f4f6f8', alpha: 0.5 }; });
    if (t > T.hit - 0.1) emit(T.hit - 0.1, T.open + 0.3, 26, (t0, k) => { const a = R(k) * Math.PI * 2, r = (3 + R(k + 1) * 6) * S; const c = W.dw.world(v3(0, 0, -0.3)); return { t0, pos: c.clone().add(v3(Math.cos(a) * r, 1 + R(k + 2) * 8, Math.sin(a) * r)), vel: v3(Math.cos(a) * 20, 2, Math.sin(a) * 20 + 8), rise: 1.5, size: 18 + R(k + 3) * 16, grow: 1.6, dur: 3.2, color: '#eef3f7', alpha: 0.55 }; });
  }
  W.smoke.set(t, list);
}

// ---- the colour vs monochrome beats ----
function colourAt(t, sh) {
  if (sh === 'f_mono0' || sh === 'f_mono1') return W.cm.set({ mono: 1, contrast: 1.3, only: [W.forkC], keepSat: 1.4 });
  if (sh === 'h_est') { const r = easeOut(clamp((t - T.room) / 0.5)) * 1.6; if (r < 1.6) return W.cm.set({ mono: 1, contrast: 1.2, keepAmt: 0, burst: { at: W.dw.world(v3(0, 0.5, 0)), r, soft: 0.1, ring: 0.8, ringColour: '#bfeaff' } }); }
  return W.cm.set({ mono: 0 });
}

// ---- the wash (vfxkit) ----
function washAt(t, sh) {
  const V = W.vfx; const on = W.dwK === 14 && /^c_/.test(sh);
  V.group.visible = on || sh === 'o_door';
  if (!V.group.visible) return;
  const base = W.dw.world(v3(0, 0, -0.3)); base.y = 0.15;
  V.vortex.position.copy(base);
  const build = K.easeInCubic(K.remap(t, T.hold1 - 0.05, T.hit)), cool = K.remap(t, T.hit + 1.2, T.open + 0.6);
  const vu = V.vortex.material.uniforms; vu.uTime.value = t; const wake = K.easeOutCubic(K.remap(t, 47.6, T.hold0));
  vu.uOpacity.value = Math.min(1, 0.6 * wake + 0.6 * build) * (1 - cool); vu.uDissolve.value = cool * 0.9;
  V.vortex.scale.setScalar(0.7 + 0.3 * wake + 0.25 * build);
  // the helix beams from the chimney to the moon
  const ch = W.chimneyTop(), mn = W.moon.group.position.clone(), dir = mn.clone().sub(ch), L = dir.length();
  const grow = K.easeOutExpo(K.remap(t, T.hit - 0.42, T.hit)), fade = 1 - K.remap(t, T.hit + 1.3, T.hit + 2.1);
  V.beams.forEach((b, i) => {
    b.position.copy(ch); b.lookAt(mn); b.rotateZ(i * 2.1 + t * 6.5 * (i === 3 ? 0 : 1));
    b.scale.set(1, 1, Math.max(1e-3, L * grow));
    const u = b.material.uniforms; u.uTime.value = t + i; u.uOpacity.value = t > T.hit - 0.42 ? fade * (i === 3 ? 0.9 : 1) : 0;
    b.visible = t > T.hit - 0.42 && fade > 0;
  });
  // spray slash ribbons whipping down the street
  V.slashes.forEach((s, i) => {
    const t0 = T.hit + 0.35 + i * 0.12;
    const u = s.material.uniforms; u.uTime.value = t; u.uOpacity.value = K.pulseEnvelope(t, t0, t0 + 0.06, t0 + 0.32, t0 + 0.7);
    s.visible = t > t0 && t < t0 + 0.7;
    s.position.copy(W.dw.world(v3(0, 0, 0.2))); s.position.z += (4 + i * 5) * S * K.easeOutExpo(K.remap(t, t0, t0 + 0.5)); s.position.y = (0.6 + 0.5 * i) * S;
    s.rotation.set(0, i * 1.3, 0);
  });
  // the frisbee plate: from the cloud into the cat's hands
  const pt0 = T.hit + 1.35, pt1 = pt0 + 0.55;
  W.frisbee.visible = sh === 'c_after' && t > pt0 - 0.2;
  if (W.frisbee.visible) {
    const u = clamp((t - pt0) / (pt1 - pt0)), a = W.dw.world(v3(0.1, 0.4, 0.3)), b = W.catHands();
    const p = lp3(a, b, u); p.y += Math.sin(u * Math.PI) * 4 * S * (1 - u * 0.3);
    W.frisbee.position.copy(u < 1 ? p : b); W.frisbee.rotation.set(-Math.PI / 2 + 0.25, t * 18 * (1 - u), 0);
  }
}

// ---- shots ----
const ang = (yaw, d) => v3(Math.sin(yaw) * d, 0, Math.cos(yaw) * d);
// a camera in front of character c: off = the angle from its facing, d metres away, dy metres above its head point; looks at lookDy
function onFace(c, off, d, dy = -0.15, lookDy = -0.3, q = QS, fov = 50) { const h = H(c, q), y = c.root.rotation.y + off; return { pos: h.clone().add(ang(y, d * S)).add(v3(0, dy * S, 0)), look: h.clone().add(v3(0, lookDy * S, 0)), fov }; }
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => (typeof t0 === 'function' ? t0() : t0), f, t1: () => 0 });
  const zf = (t) => -4.9 + W.frontK(t) / S;
  // ---- the kitchen: the endless rack
  add('rack0', 0, (u, t) => ({ pos: Kp(-1.25, 1.75, -3.9), look: Kp(-1.65, 0.45, zf(t) + 0.3), fov: 58 }));
  add('rack1', () => T.rack0b, (u, t) => { const fr = W.kPath.at(W.frontK(t) - 1.4 * S); const p = fr.p.clone(); return { pos: p.clone().add(v3(2.2, 0.9, 1.0 + u * 1.4)), look: p.clone().add(v3(-0.4, 0.5, -3.5)), fov: 50 }; });
  // ---- the street: the rack to the neighbour's step
  add('out0', () => T.keep, (u) => ({ pos: Xp(36 - u, 11 - u, 9), look: Xp(25, 0, -2), fov: 60 }));
  add('out1', () => T.neighbour1 - 0.5, (u) => ({ pos: W.NS.clone().add(Xp(-2.6 + 0.3 * u, 1.3, -4.2)), look: W.NS.clone().add(Xp(0.3, 0.8, -0.4)), fov: 56 }));
  add('out2', () => T.say - 0.05, (u) => ({ pos: W.NS.clone().add(Xp(1.8 - 0.2 * u, 1.2, -4.6)), look: W.NS.clone().add(Xp(-0.2, 0.75, -0.6)), fov: 52 }));
  // ---- the kitchen: plates face Mum
  add('load', () => T.s2, (u) => ({ pos: Kp(-3.0 + 0.25 * u, 1.25, -0.4), look: Kp(-1.1, 0.75, -1.3), fov: 52 }));
  add('mumIn', () => T.plate - 0.05, (u) => ({ pos: Kp(-4.4, 1.3, 1.4 - 0.2 * u), look: Kp(-1.8, 0.6, -1.6), fov: 60 }));
  add('mumWhy', () => T.she - 0.1, (u) => onFace(W.mum, -0.3, 2.2 - 0.15 * u, -0.15, -0.35, QM, 50));
  add('stareM', () => T.endWhy + 0.02, (u) => onFace(W.mum, 0.25, 1.9, -0.1, -0.3, QM, 46));
  add('stareP', () => T.endWhy + 0.55, (u) => { const h = H(W.mum, QM), y = W.mum.root.rotation.y; return { pos: h.clone().add(ang(y, -0.55 * S)).add(ang(y + Math.PI / 2, 0.3 * S)).add(v3(0, 0.05 * S, 0)), look: Kp(-1.65, 0.3, -1.4), fov: 50 }; });
  add('fridge0', () => T.s3, (u) => onFace(W.lead, -0.75, 2.1 - 0.15 * u));
  add('fridge1', () => T.three - 0.15, (u) => { const n = W.notesP(); return { pos: n.clone().add(v3(0.05 * S, 0.0, (0.85 - 0.08 * u) * S)), look: n.clone(), fov: 44 }; });
  // ---- the cups
  add('cup0', () => T.s4, (u) => ({ pos: Kp(-0.2 - 0.15 * u, 1.3, -2.4), look: Kp(-1.8, 0.85, -4.1), fov: 58 }));
  add('cup1', () => T.cupDrop - 0.05, (u) => ({ pos: Kp(-1.0, 0.6, -2.9), look: Kp(-1.7, 0.95 + 1.35 * smooth(0.05, 0.85, u), -4.2), fov: 70 }));
  add('cup2', () => T.upside1 + 0.55, (u) => { const h = H(W.lead); return { pos: Kp(-1.75, 2.45, -4.05), look: h.clone().add(v3(0, -0.2 * S, 0)), fov: 62 }; });
  add('cup3', () => T.not1, (u) => ({ pos: Kp(0.2 - 0.15 * u, 1.25, -2.3), look: Kp(-1.6, 1.55, -4.2), fov: 66 }));
  // ---- the pops (one wide angle from the front right; the lead in the right foreground)
  const KW = (u, t, up = 0) => ({ pos: Kp(0.4 + 0.1 * u, 1.2, -1.2 + 0.15 * u), look: Kp(-1.4, 0.9, -4.2), fov: 60 });
  add('grow0', () => T.careful, (u, t) => KW(u, t));
  add('grow1', () => T.every2 - 0.02, (u, t) => { const k = smooth(T.every2, T.pop1, t); return { pos: lp3(Kp(0.5, 1.2, -1.05), Kp(-0.3, 0.95, -2.3), k), look: Kp(-1.55, 0.7, -4.3), fov: 60 - 6 * k }; });
  add('grow2', () => T.pop1, (u, t) => ({ pos: Kp(0.9, 1.05, 0.0), look: Kp(-1.25, 1.15, -4.0), fov: 64 }));
  add('mumQ', () => T.mum2 - 0.18, (u) => onFace(W.mum, -0.35, 2.0 - 0.15 * u, -0.15, -0.35, QM, 50));
  add('pan0', () => T.s4b, (u) => { const r = Kp(-1.0, 0, -2.2); return { pos: r.clone().add(v3(8.5, 6.0, 11.5 - u)), look: r.clone().add(v3(-0.3, 2.4, -1.0)), fov: 60 }; });
  add('pan1', () => wordT("it's") - 0.08, (u) => { const p = W.potPos(T.pan + 0.3); return { pos: p.clone().add(v3(3.4, 1.4, 3.6)), look: p.clone().add(v3(-0.4, 0.1, -0.5)), fov: 52 }; });
  add('pop2', () => T.that2, (u, t) => { const k = smooth(T.pop2, T.pop2 + 0.35, t); return { pos: Kp(1.3, 1.0, 0.9), look: Kp(-1.2, 1.0 + 0.9 * k, -3.8), fov: 62 + 4 * k }; });
  // ---- the lawn: garage-sized, door down like a ramp
  add('g_est', () => T.s11, (u) => { const c = Xp(21, 0, -6); return { pos: c.clone().add(Xp(5.5 - u * 1.2, 1.1, 13.5)), look: c.clone().add(Xp(-0.4, 2.8, 0)), fov: 64 }; });
  add('g_sofa', () => T.load - 0.04, (u) => ({ pos: Xp(25.5 - 0.3 * u, 1.6, 2.5), look: Xp(20.5, 1.2, -4), fov: 58 }));
  add('g_car', () => T.car - 0.12, (u) => ({ pos: Xp(17.5 + 0.3 * u, 1.4, 2.8), look: Xp(20.5, 1.3, -4), fov: 58 }));
  add('g_horse', () => T.polite - 0.3, (u) => ({ pos: Xp(27.5 - 0.3 * u, 1.4, 0.5), look: Xp(21, 1.6, -4), fov: 58 }));
  add('g_sit', () => T.hes - 0.02, (u) => { const s = W.dw.world(v3(0, 0.55, 0.01)); return { pos: s.clone().add(Xp(1.2, 0.3, 4.2 - u * 0.3)), look: s.clone().add(Xp(0, 0.1, 0)), fov: 52 }; });
  add('g_mum', () => T.s_face - 0.02, (u) => ({ pos: Xp(21, 1.3, 5.5), look: Xp(21.5, 2.5, -6), fov: 64 }));
  add('g_car2', () => T.face3 - 0.12, (u) => { const h = W.horse.root.position.clone().add(Xp(0, 0.2, 0)); return { pos: h.clone().add(Xp(-1.0 + 0.2 * u, 0.9, 5.6 - 0.5 * u)), look: h, fov: 52 }; });
  // ---- the fork in colour (kitchen counter, mono)
  add('f_mono0', () => T.sB, (u) => { const f = W.forkC.position; return { pos: f.clone().add(v3(1.4, 2.2, 3.2 - u * 0.4)), look: f.clone().add(v3(0, 0.1, 0)), fov: 46 }; });
  add('f_mono1', () => T.there3 - 0.02, (u) => { const f = W.forkC.position; return { pos: f.clone().add(v3(0.45, 1.1 - u * 0.2, 1.6 - u * 0.5)), look: f.clone().add(v3(0, 0, -0.1)), fov: 40 }; });
  // ---- the house-sized dishwasher
  add('h_est', () => T.room, (u) => { const c = Xp(20, 0, -14); return { pos: c.clone().add(Xp(8.5 - u * 1.5, 0.9, 24)), look: c.clone().add(Xp(0, 7.5 + u, 0)), fov: 66 }; });
  add('h_lead', () => T.fork2 - 0.06, (u) => onFace(W.lead, 0.35, 1.7 - 0.1 * u));
  add('h_pov', () => T.never - 0.2, (u) => { const h = H(W.lead), y = W.lead.root.rotation.y; const e = easeInOut(u); return { pos: h.clone().add(ang(y, -(1.3 - 0.45 * e) * S)).add(ang(y + Math.PI / 2, (0.5 - 0.12 * e) * S)).add(v3(0, (0.15 + 0.1 * e) * S, 0)), look: W.dw.world(v3(0, 0.35 + 0.08 * e, 0)), fov: 62 - 7 * e }; });
  // ---- the throw
  add('t_wind', () => T.thr, (u) => onFace(W.lead, 0.95, 2.6, -0.2, -0.4));
  add('t_fly', () => T.throwAt + 0.08, (u, t) => { const p = W.forkPath(t).p; return { pos: Xp(29, 2.0, 7.5), look: p.clone().lerp(Xp(21, 3, -11), 0.25), fov: 60 }; });
  add('t_slam', () => T.land - 0.18, (u) => { const c = Xp(20, 0, -12); return { pos: c.clone().add(Xp(7, 1.5, 22)), look: c.clone().add(Xp(0, 5.5, 0)), fov: 66 }; });
  // ---- the dial, the start button
  add('d_dial0', () => T.choose, (u) => { const d = W.dw.dialWorld(); return { pos: d.clone().add(Xp(2.6 - 0.2 * u, 0.5, 1.2)), look: d.clone().add(Xp(-0.6, 0.1, 0.4)), fov: 56 }; });
  add('d_dial1', () => T.bolt - 0.02, (u) => { const d = W.dw.dialWorld(); return { pos: d.clone().add(Xp(1.1, 0.15, 0.9 - u * 0.1)), look: d.clone().add(Xp(-0.1, 0, 0)), fov: 46 }; });
  add('p_start', () => T.press, (u) => { const b = W.dw.world(v3(0.216, 0.062, 0.02)); return { pos: b.clone().add(Xp(1.6, 0.4, 0.9)), look: b.clone().add(Xp(-0.6, 0.2, 0.3)), fov: 56 }; });
  add('p_run', () => T.stand - 0.25, (u) => ({ pos: Xp(26.5 + u, 1.4, 6.0), look: Xp(29.5, 0.9, 11.5), fov: 62 }));
  // ---- the wash
  add('c_ant', () => T.climax, (u) => ({ pos: Xp(27.5, 3.2 + 2.2 * u, 10 - 0.8 * u), look: Xp(20, 2.6 + 1.6 * u, -13), fov: 62 }));
  add('c_hold', () => T.hold0, (u) => { const d = W.dw.world(v3(0.18, 0.84, 0.03)); return { pos: d.clone().add(Xp(0.6, -0.2, 2.3)), look: d.clone().add(Xp(0, -0.2, 0)), fov: 50 }; });
  add('c_beam', () => T.hold1, (u, t) => { const c = Xp(20, 0, -14); const k = easeInOut(clamp((t - T.hold1) / 0.75)); return { pos: c.clone().add(Xp(5, 2.6, 23)), look: c.clone().add(Xp(0, lerp(3, 30, k), lerp(0, -8, k))), fov: 74 }; });
  add('c_spray', () => T.hit + 0.8, (u) => { const c = Xp(22, 0, 4); return { pos: c.clone().add(Xp(6, 0.7, 4)), look: c.clone().add(Xp(-4, 1.5, -6)), fov: 66 }; });
  add('c_after', () => T.hit + 1.25, (u) => ({ pos: W.NS.clone().add(Xp(-2.0, 1.0, -3.6)), look: W.NS.clone().add(Xp(0.2, 0.8, 0.1)), fov: 56 }));
  // ---- spotless
  add('o_door', () => T.open, (u) => ({ pos: Xp(23, 1.4, 3.5 - u * 0.6), look: Xp(20.5, 4.5, -12.36), fov: 62 }));
  add('o_inside', () => T.everything - 0.05, (u) => { const r = W.dw.world(v3(0, 0.14, -0.26)); const hz = W.horse.root.position.clone().add(Xp(0, 0.75, 0)); return { pos: hz.clone().add(Xp(-0.1, 3.4 - 0.3 * u, 7.4 - 0.9 * u)), look: hz.clone().add(Xp(0, -0.25, 0)), fov: 50 }; });
  add('e_nb', () => T.even, (u) => ({ pos: W.NS.clone().add(Xp(1.0, 1.1, -3.6 + u * 0.3)), look: W.NS.clone().add(Xp(0, 0.75, 0)), fov: 50 }));
  add('e_moon', () => T.even2 - 0.05, (u) => { const m = W.moon.group.position; const c = Xp(26, 1.5, 6); const lk = c.clone().lerp(m, 0.12 + 0.88 * easeInOut(clamp(u * 1.6))); return { pos: c, look: lk, fov: 46 - 16 * easeInOut(clamp(u * 1.6)) }; });
  // ---- Mum's fork
  add('m_walk', () => T.s5, (u) => { const m = W.mum.root.position; return { pos: Xp(27, 2.8, -4.5), look: m.clone().add(Xp(0, 0.9, 0)), fov: 56 }; });
  add('m_fork', () => T.fork0 - 0.15, (u) => { const sl = W.dw.slotWorld(), m = W.mum.root.position; const f = sl.clone().sub(m); f.y = 0; f.normalize(); const r = v3(-f.z, 0, f.x); if (r.x < 0) r.negate();   // side-on to Mum and the basket: her hand, the fork, her face
    const c = m.clone().lerp(sl, 0.5); c.y = sl.y + 0.55 * S; return { pos: c.clone().addScaledVector(r, (1.75 - 0.15 * u) * S).addScaledVector(f, -0.25 * S).add(v3(0, 0.12 * S, 0)), look: c, fov: 56 }; });
  add('m_stare', () => T.stare, (u) => { const h = H(W.lead); return { pos: h.clone().add(Xp(0.25, -0.35, 3.0 - u * 0.15)), look: h.clone().add(Xp(0, -0.42, 0)), fov: 50 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function probe(t, sh) { if (!Q.get('probe')) return; const f = (v) => v ? `(${(v.x / S).toFixed(2)},${(v.y / S).toFixed(2)},${(v.z / S).toFixed(2)})` : '-'; console.warn(`probe t=${t} ${sh} mum ${f(W.mum.root.position)} lead ${f(W.lead.root.position)} slot ${f(W.dw.slotWorld())} ramp0 ${f(W.rampAt(0))} ramp1 ${f(W.rampAt(1))} car ${f(W.car.position)} sofa ${f(W.sofa.position)} horse ${f(W.horse.root.position)} cat ${f(W.cat.root.position)} dial ${f(W.dw.dialWorld())} k ${W.dwK} cam ${f(ctx.camera.position)} fork ${W.forkF.visible} ${f(W.forkF.position)} sc ${W.forkF.scale.x.toFixed(2)} ff ${W.forkFlip ? W.forkFlip.k.toFixed(2) + '/' + W.forkFlip.lift.toFixed(2) : '-'} vis car ${W.car.visible} sofa ${W.sofa.visible} horse ${W.horse.root.visible} carBox ${(() => { const bb = new THREE.Box3().setFromObject(W.car); return f(bb.min) + f(bb.max); })()} horseBox ${(() => { const bb = new THREE.Box3().setFromObject(W.horse.root); return f(bb.min) + f(bb.max); })()}`); }
// clipping probe (?clipchk=1, tools/ep763/clip.sh; the ep762 pattern): every visible character's vertices (skinned)
// against the solid things they touch: the top-rack mugs, a cat's body (shrunk to its core), the mug at Mum's mouth /
// the cup in the lead's hand vs their heads, and the floor or the giant door's ramp under their feet. Prints the worst
// depth (metres) per character and obstacle.
function clipCheck(t, sh) {
  const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const shrink = (bb, k) => { const c = bb.getCenter(v3()), h = bb.getSize(v3()).multiplyScalar(0.5 * (1 - k)); return new THREE.Box3(c.clone().sub(h), c.clone().add(h)); };
  const B = [];
  W.dw.mugs.forEach((m, i) => { if (vis(m)) B.push({ name: 'mug' + i, box: shrink(new THREE.Box3().setFromObject(m), 0.15) }); });
  if (vis(W.cat.root)) B.push({ name: 'cat', box: shrink(new THREE.Box3().setFromObject(W.cat.root), 0.35), skip: 'cat' });
  if (vis(W.mumMug)) B.push({ name: 'mumMug', box: shrink(new THREE.Box3().setFromObject(W.mumMug), 0.1), only: 'mum' });
  if (vis(W.heldCup)) B.push({ name: 'cup', box: shrink(new THREE.Box3().setFromObject(W.heldCup), 0.1), only: 'lead' });
  const street = W.setOf(sh) === 'street', onRamp = { mum: street && t > T.s5 - 0.5, horse: street && t < T.s11 + 2.5 && t > T.horse1 - 1 };
  const who = [['lead', W.lead.root], ['mum', W.mum.root], ['cat', W.cat.root], ['horse', W.horse.root]].filter(([, r]) => vis(r));
  const p = v3(), out = [];
  for (const [id, root] of who) {
    const worst = {}, hit = (k, d, at) => { if (!worst[k] || d > worst[k][0]) worst[k] = [d, at]; };
    root.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO || o.material.transparent && o.material.depthWrite === false) return;
      const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld);
        for (const b of B) { if (b.skip === id || (b.only && b.only !== id)) continue; if (b.box.containsPoint(p)) {
          const d = Math.min(p.x - b.box.min.x, b.box.max.x - p.x, p.y - b.box.min.y, b.box.max.y - p.y, p.z - b.box.min.z, b.box.max.z - p.z) / S; hit(b.name, d, (o.name || o.parent.name || o.parent.type)); } }
        const fl = onRamp[id] ? W.rampY(p) : 0, sink = (fl - p.y) / S; if (sink > 0.03) hit(onRamp[id] ? 'ramp' : 'floor', sink, (o.name || o.parent.name || o.parent.type)); } });
    Object.entries(worst).forEach(([k, [d, mn]]) => out.push(`${id}/${k}:${d.toFixed(2)}(${mn})`));
  }
  console.warn('CLIP', t.toFixed(2), sh, out.length ? out.join(' ') : 'none');
}
function renderAt(t) {
  let sh0 = shotAt(W.shots, t).name;
  const set = W.setOf(sh0);
  applyEnv(ctx, sh0 === 'f_mono0' || sh0 === 'f_mono1' ? ENV_MONO : set === 'kitchen' ? ENV_IN : ENV_OUT);
  // the dishwasher first (the poses and the shots read its world points)
  propsAt(t, sh0);
  poseLead(t, sh0); poseMum(t, sh0); poseCat(t, sh0); poseHorse(t, sh0);
  propsAt(t, sh0);       // again: the fork in Mum's hand needs her pose
  W.scene.updateMatrixWorld(true);
  probe(t, sh0); if (Q.get('clipchk')) clipCheck(t, sh0);
  let sh = shotAt(W.shots, t);
  { const al = Q.get('alt'); if (al) { const a = (+al) * Math.PI / 180, d = sh.pos.clone().sub(sh.look); const c = Math.cos(a), sn = Math.sin(a); sh = { ...sh, pos: sh.look.clone().add(v3(d.x * c - d.z * sn, d.y + (+(Q.get('altY') || 0)) * S, d.x * sn + d.z * c)), fov: sh.fov + (+(Q.get('altF') || 0)) }; } }   // clipping review: the same shot seen from `alt` degrees round its look point
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  if (sh.name === 'g_est' || sh.name === 'm_stare') { poseLead(t, sh.name); }
  W.kitchen.group.visible = set === 'kitchen'; W.street.group.visible = set === 'street';
  W.kLights.forEach((l) => { l.visible = set === 'kitchen'; });
  W.monoSpot.visible = sh.name === 'f_mono0' || sh.name === 'f_mono1';
  W.kLights.forEach((l) => { if (W.monoSpot.visible) l.visible = false; });
  // street lamps flicker in the anticipation
  const fl = sh.name === 'c_ant' ? (Math.sin(t * 53) > 0.2 || Math.sin(t * 17.3) > 0.6 ? 1 : 0.15) : 1;
  W.lampLights.forEach((l) => { l.intensity = set === 'street' ? l.userData.i * fl : 0; });
  puffs(t, sh.name);
  washAt(t, sh.name);
  colourAt(t, sh.name);
  // the fork's ribbon trail
  W.trail.update(t, sh.name);
  // sparkles on the clean things
  W.spark.visible = sh.name === 'o_inside' || sh.name === 'e_nb' || sh.name === 'o_door';
  if (W.spark.visible) { W.spark.position.copy(sh.name === 'e_nb' ? W.NS.clone().add(Xp(0, 0.4, 0)) : sh.name === 'o_inside' ? W.horse.root.position.clone().add(Xp(0, 1.0, -0.2)) : W.dw.world(v3(0, 0.25, 0.0))); W.spark.scale.setScalar(sh.name === 'e_nb' ? 0.5 : sh.name === 'o_inside' ? 1.3 : 4); W.spark.update?.(t); }
  W.glint.visible = sh.name === 'e_moon'; if (W.glint.visible) { const k = K.pulseEnvelope(t, T.moon - 0.1, T.moon + 0.05, T.moon + 0.4, T.moon + 0.9); W.glint.material.opacity = k; W.glint.scale.setScalar(W.moon.R * (0.8 + 1.4 * k)); }
  // optical post: pops (shockwave + heat haze), the dial (clockwork dial), the beam's hit (diagonal slash cut)
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  const pop = (tp, at) => { const sw = K.remap(t, tp, tp + 0.55); if (sw > 0 && sw < 1) { K.setImpactTargetWorldPos(im, at, ctx.camera); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = 0.06 * (1 - sw); u.uHeatHaze.value = 0.5 * (1 - sw); } };
  if (sh.name === 'grow1') pop(T.pop1, W.dw.world(v3(0, 0.4, 0)));
  if (sh.name === 'pop2') pop(T.pop2, W.dw.world(v3(0, 0.6, 0)));
  if (sh.name === 'd_dial1') { K.setImpactTargetWorldPos(im, W.dw.dialWorld(), ctx.camera); u.uImpactMode.value = 0; u.uImpactFrame.value = t >= T.bolt && t < T.bolt + 3 / 60 ? 1 : 0; const sw = K.remap(t, T.bolt, T.bolt + 0.5); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.04 * (1 - sw) : 0; }
  if (sh.name === 'c_beam') { K.setImpactTargetWorldPos(im, W.moon.group.position, ctx.camera); u.uImpactMode.value = 1; u.uImpactFrame.value = t >= T.hit && t < T.hit + 3 / 60 ? 1 : 0; const sw = K.remap(t, T.hit, T.hit + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0; u.uHeatHaze.value = 0.35 * K.pulseEnvelope(t, T.hit - 0.4, T.hit, T.hit + 0.8, T.hit + 1.3); }
  if (sh.name === 'c_ant') { u.uHeatHaze.value = 0.25 * smooth(T.climax, T.hold0, t); }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.pop1, 0.4, 1.0), sk(T.pop2, 0.45, 1.2), sk(T.slam, 0.3, 0.8), sk(T.hit, 0.9, 1.2), sh.name === 'c_ant' ? 0.25 : 0);
  const flash = t > T.hit && t < T.hit + 0.16 ? 0.35 * (1 - (t - T.hit) / 0.16) : 0;
  const outdoor = set === 'street';
  frame(ctx, t, sh, { steady: !['out0', 'g_est', 'h_est', 'o_door', 'c_ant', 'p_run'].includes(sh.name) || t < 2.6, shake, flash, flashColor: '#e9f7ff', shadowSpan: outdoor ? 120 : 40 });
  return sh.name;
}

// ---- setup ----
async function streetSet(scene) {
  const place = await buildKit({ folder: '/web/assets/pfkits/neighborhood/', keep: ['single-storey-ranch-house', 'porch-front-cottage', 'front-porch-bay-module', 'suburban-pickup-truck', 'cobra-head-street-light', 'curbside-mailbox', 'family-minivan', 'family-crossover-suv', 'compact-hatchback'], people: 'none', terrainParams: { edges: 'tile' } });
  const g = new THREE.Group(); g.scale.setScalar(S); g.add(place.group); scene.add(g);
  place.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: '#4f8742', roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.25; lawn.receiveShadow = true; g.add(lawn); lawn.scale.setScalar(1 / S);
  try { await place.surround(); } catch (e) { console.warn('surround', e.message); }
  return { group: g, place };
}
async function kitchenSet(scene) {
  const place = await buildKitOP({ folder: '/web/assets/pfkits/openplan/', keep: ['fridge-freezer', 'dishwasher', 'kitchen-bin', 'sideboard', 'table-lamp', 'crockery-stack', 'dining-table', 'dining-chair', 'area-rug', 'floor-houseplant', 'pendant-light'], skip: ['ceiling-panel', 'cornice-run'], people: 'none' });
  const g = new THREE.Group(); g.scale.setScalar(S); g.position.copy(KX); g.add(place.group); scene.add(g);
  place.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.6, 0); g.add(ceil);
  return { group: g, place };
}

export async function setup() {
  ctx = await initStage('ep763', { look: 'pro', avatars: [LEAD, MUM] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'bored', 'blink', 'lookleft', 'lookright', 'angry', 'grin']);
  await loadVillagers(['punchy', 'colton']);
  const [street, kitchen] = await Promise.all([streetSet(scene), kitchenSet(scene)]);
  W.street = street; W.kitchen = kitchen;
  const of = (pl, k) => { try { return pl.of(k) || []; } catch (e) { return []; } };
  // the kitchen: the kit's dishwasher, bin, the sideboard by it and the dining set go (the endless rack crosses that floor)
  for (const k of ['dishwasher', 'kitchen-bin', 'dining-table', 'dining-chair', 'area-rug', 'pendant-light']) of(kitchen.place, k).forEach((o) => { o.visible = false; });
  of(kitchen.place, 'sideboard').forEach((o) => { const p = o.position; if (Math.abs(p.x) < 0.3 && p.z < -4) o.visible = false; });
  of(kitchen.place, 'table-lamp').forEach((o) => { const p = o.position; if (p.z < -4.5 && p.x < 0.2 && p.x > -1) o.visible = false; });
  of(kitchen.place, 'crockery-stack').forEach((o) => { const p = o.position; if (p.z < -4.5 && p.x > 0) o.visible = false; if (Math.abs(p.x - 0.05) < 0.1) o.visible = false; });
  of(kitchen.place, 'floor-houseplant').forEach((o) => { if (o.position.x > -1.7 && o.position.x < -1.3) o.visible = false; });
  W.fridge = of(kitchen.place, 'fridge-freezer')[0];
  if (W.fridge) { W.fridge.position.set(-0.95, W.fridge.position.y, -4.62); W.fridge.rotation.set(0, 0, 0); }
  console.warn('fridge', W.fridge ? 'kept' : 'missing', 'sideboards', of(kitchen.place, 'sideboard').length);
  // fridge notes (STEP 1, 2, -, 4) on its door
  W.notes = fridgeNotes(); kitchen.group.add(W.notes);
  { const fb = new THREE.Box3().setFromObject(W.fridge || new THREE.Object3D()); console.warn('fridgeBox', JSON.stringify(fb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(fb.max.toArray().map((x) => +x.toFixed(2)))); }
  W.notesP = () => { kitchen.group.updateMatrixWorld(true); const fb = new THREE.Box3().setFromObject(W.fridge); return v3((fb.min.x + fb.max.x) / 2, fb.min.y + (fb.max.y - fb.min.y) * 0.62, fb.max.z + 0.02); };
  // kitchen lights: a warm key over the counter (shadows), a cool rim from the window side, a soft fill; the mono spot
  const key = new THREE.SpotLight('#ffd9a8', 900, 60, 0.85, 0.6, 1.4); key.position.copy(Kp(0.8, 2.5, -1.0)); key.target.position.copy(Kp(-1.6, 0, -4.0)); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; scene.add(key, key.target);
  const rim = new THREE.PointLight('#9fc2ff', 120, 40, 1.6); rim.position.copy(Kp(-4.8, 2.2, -2.2)); scene.add(rim);
  const fill = new THREE.PointLight('#ffe7c9', 90, 50, 1.6); fill.position.copy(Kp(0.5, 2.3, 3.0)); scene.add(fill);
  W.kLights = [key, rim, fill];
  W.monoSpot = new THREE.SpotLight('#fff6e8', 1400, 30, 0.16, 0.5, 1.2); scene.add(W.monoSpot, W.monoSpot.target);
  // the street: the ranch (the lead's house), the cottage across (the neighbour), lamps
  const sp = street.place;
  const ranch = of(sp, 'single-storey-ranch-house'); W.ranch = ranch;
  const cott = of(sp, 'porch-front-cottage').concat(of(sp, 'front-porch-bay-module'));
  for (const o of cott) { const b = new THREE.Box3().setFromObject(o); console.warn('cott', JSON.stringify(b.min.toArray().map((x) => +(x / S).toFixed(2))), JSON.stringify(b.max.toArray().map((x) => +(x / S).toFixed(2)))); }
  W.pickup = of(sp, 'suburban-pickup-truck')[0];
  W.parked = ['family-minivan', 'family-crossover-suv', 'compact-hatchback'].flatMap((k) => of(sp, k));
  for (const o of W.parked) if (o.position.x > 16 && o.position.x < 24 && o.position.z > 0 && o.position.z < 3.5) o.position.x -= 9;
  for (const o of W.parked) { const b = new THREE.Box3().setFromObject(o); console.warn('parked', JSON.stringify(b.min.toArray().map((x) => +(x / S).toFixed(1))), JSON.stringify(b.max.toArray().map((x) => +(x / S).toFixed(1)))); }
  const rb = new THREE.Box3(); ranch.forEach((o) => rb.expandByObject(o));
  console.warn('ranch', JSON.stringify(rb.min.toArray().map((x) => +(x / S).toFixed(2))), JSON.stringify(rb.max.toArray().map((x) => +(x / S).toFixed(2))));
  // the neighbour's porch step (the brick cottage, facing -z): the porch module's front edge
  { const pm = of(sp, 'front-porch-bay-module').find((o) => o.position.z > 10) || null; const b = pm ? new THREE.Box3().setFromObject(pm) : null;
    W.NS = b ? v3(31.55 * S, 0, b.min.z - 0.35 * S) : Xp(31.55, 0, 15.2); W.NS.y = b ? 0 : 0; console.warn('NS', JSON.stringify(W.NS.toArray().map((x) => +(x / S).toFixed(2)))); }
  W.yawNS = Math.PI; W.fwdNS = v3(0, 0, -1);
  // the roof: a copy of the ranch clipped above the eaves, set on the giant dishwasher
  W.eave = rb.min.y + (rb.max.y - rb.min.y) * 0.46;
  { const roof = new THREE.Group(); const plane = new THREE.Plane(v3(0, 1, 0), 0); W.roofPlane = plane;
    for (const o of ranch) { const c = o.clone(true); c.traverse((m) => { if (m.isMesh) { m.material = [].concat(m.material).map((x) => { const y = x.clone(); y.clippingPlanes = [plane]; y.clipShadows = true; return y; }); if (m.material.length === 1) m.material = m.material[0]; } });
      const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(); o.updateMatrixWorld(true); o.matrixWorld.decompose(wp, wq, ws); c.position.copy(wp); c.quaternion.copy(wq); c.scale.copy(ws); roof.add(c); }
    scene.add(roof); W.roof = roof; roof.visible = false;
    W.roof.onBeforeRender = () => {};
    // the clip plane follows the roof's lift (keep what was above the eaves)
    const upd = () => { plane.set(v3(0, 1, 0), -(W.eave + roof.position.y)); };
    roof.updateClip = upd; }
  W.chimneyTop = () => v3(rb.max.x - (rb.max.x - rb.min.x) * 0.22, rb.max.y + W.roof.position.y, (rb.min.z + rb.max.z) / 2);
  // lamp lights (the kit lamps' heads), warm, no shadows
  W.lampLights = [];
  for (const o of of(sp, 'cobra-head-street-light')) { const b = new THREE.Box3().setFromObject(o); const l = new THREE.PointLight('#ffcf8a', 160, 70, 1.5); l.position.set((b.min.x + b.max.x) / 2, b.max.y - 0.3 * S, (b.min.z + b.max.z) / 2 + 1.2 * S); l.userData.i = 160; scene.add(l); W.lampLights.push(l); }
  // the moon, high over the house (behind it, seen from the neighbour's side)
  W.moon = moon(55); W.moon.group.position.copy(Xp(20, 0, -14)).add(v3(-120, 1350, -1150)); scene.add(W.moon.group);
  // the dishwasher
  W.dw = dishwasher(); scene.add(W.dw.root);
  // the endless rack and its paths
  W.rl = rackLine(scene, 90);
  W.kPath = groundPath([Kp(-1.65, 0.05, -4.9), Kp(-1.65, 0.05, 0), Kp(-1.65, 0.05, 6)]);
  W.frontK = (t) => (2.55 + 0.55) * S + 1.15 * S * t;
  W.xPath = groundPath([Xp(20.55, 0, -11.9), Xp(20.55, 0, -6.5), Xp(21.4, 0, -2.4), Xp(25.5, 0, 1.6), Xp(30.2, 0, 4.6), Xp(31.55, 0, 8.5), W.NS.clone().add(Xp(0, 0, -1.3))]);
  W.frontX = (t) => { const L = W.xPath.len; if (t < T.neighbour1 - 0.5) return lerp(0.42 * L, 0.62 * L, clamp((t - T.keep) / (T.neighbour1 - 0.5 - T.keep))); return Math.min(L, lerp(0.86 * L, L, easeOut(clamp((t - (T.neighbour1 - 0.5)) / 0.9)))); };
  // plates turn to face Mum: each plate's yaw eases toward her with a delay by its distance along the line (a click wave)
  W.plateYaw = (t, i, p, yaw) => {
    const base = yaw + Math.PI / 2; if (t < T.plate - 0.1) return base;
    const m = W.mum.root.position, want = Math.atan2(m.x - p.x, m.z - p.z);
    const delay = (i % 300) * 0.018, k = smooth(T.plate - 0.1 + delay, T.plate + 0.08 + delay, t);
    const step = Math.round(wrap(want - base) / (Math.PI / 8)) * (Math.PI / 8);   // click-click: in 22.5 degree notches
    return base + step * k;
  };
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } }); jointify(c); c.m = measure(c, q); return c; };
  W.lead = mk(LEAD, '#7c563e', QS); W.mum = mk(MUM, '#f2c79a', QM);
  // Mum's classic shirt / pants shells (UpperTorso3, LowerTorso2: 8-vertex boxes set forward of the body) poke out under
  // the sweater's hem and show as flat pale slabs at her side once the mug arm leaves it: hidden here (ep763 only), and
  // the sweater drawn double-sided so its open side under the raised arm reads as knit, not see-through.
  { const shells = []; W.mum.root.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count;
      if (n <= 36 && o.parent === W.mum.torso && !Q.get('mumshells')) { o.visible = false; shells.push(n); }
      // the plain upper-arm boxes under the sleeves: one edge pokes out of the raised sleeve as a thin plank
      if (n === 54 && o.parent !== W.mum.torso && o.material.color.getHexString() === 'cda9c1' && !Q.get('mumshells')) { o.visible = false; shells.push(n); }
      const src = o.material.map && o.material.map.image && (o.material.map.image.src || o.material.map.image.currentSrc || '');
      if (/Sweater/i.test(src || '')) o.material.side = THREE.DoubleSide; });
    console.warn('mum shells hidden', shells.length); }
  // Mum's long knit sleeves are one mesh each; jointify moves whole meshes, so the sleeve stayed on the upper arm and the
  // bare forearm folded out of it whenever her elbow bent (the mug). Cut each sleeve at the elbow: triangles below the
  // joint (or straddling it, so no gap opens) also go onto the elbow pivot. ep763 only.
  if (!Q.get('nosleevecut')) W.mum.arms.forEach((arm, i) => { const j = W.mum.elbow[i], px = -j.children.find((m) => m.isMesh)?.position.x ?? -j.position.x;
    const jp = j.position, cutY = jp.y;
    arm.children.filter((m) => m.isMesh && m.geometry.boundingBox && m.geometry.boundingBox.min.y < cutY - 0.15 * (m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y)).forEach((m) => {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, up = { p: [], n: [], uv: [] }, lo = { p: [], n: [], uv: [] };
      for (let v = 0; v + 2 < P.count; v += 3) { const ys = [P.getY(v), P.getY(v + 1), P.getY(v + 2)], hi = Math.max(...ys) > cutY, low = Math.min(...ys) < cutY;
        for (const [dst, on] of [[up, hi], [lo, low]]) { if (!on) continue; for (let k = 0; k < 3; k++) { dst.p.push(P.getX(v + k), P.getY(v + k), P.getZ(v + k)); if (N) dst.n.push(N.getX(v + k), N.getY(v + k), N.getZ(v + k)); if (UV) dst.uv.push(UV.getX(v + k), UV.getY(v + k)); } } }
      const mk2 = (d) => { const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); if (d.n.length) ng.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); if (d.uv.length) ng.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2)); ng.computeBoundingBox(); return ng; };
      if (!lo.p.length) return;
      const lm = new THREE.Mesh(mk2(lo), m.material); lm.castShadow = m.castShadow; lm.receiveShadow = m.receiveShadow; lm.position.set(-jp.x, -jp.y, -jp.z); j.add(lm);
      m.geometry = mk2(up); void px; }); });
  { const hm = (Q.get('mumhide') || '').split(',').filter(Boolean).map(Number); let i = 0; const L = [];   // debug: ?mumhide=i,j hides Mum's meshes by index
    W.mum.root.traverse((o) => { if (!o.isMesh) return; const bb = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position);
      L.push(`${i}:${o.parent.name || (o.parent === W.mum.torso ? 'torso' : o.parent === W.mum.head ? 'head' : '?')}:${o.geometry.attributes.position.count}:${o.material.color.getHexString()}:${bb.min.x.toFixed(2)},${bb.max.x.toFixed(2)}`); if (hm.includes(i)) o.visible = false; i++; });
    if (Q.get('mumlist')) console.warn('mum meshes ' + L.join(' ')); }
  U.skinGlow = 0.1;
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.rotation.y = 0; W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1;
    const b = new THREE.Box3().setFromObject(W.lead.root); W.leadH = b.max.y - b.min.y; console.warn('lead height', W.leadH.toFixed(2)); }
  const VU = 0.8 * W.leadH;
  W.cat = makeVillager('punchy', { unit: VU }); scene.add(W.cat.root);
  W.horse = makeVillager('colton', { unit: VU }); scene.add(W.horse.root);
  W.catHead = () => W.cat.root.position.clone().add(v3(0, W.cat.height * 0.8, 0));
  W.catHands = () => W.cat.root.position.clone().add(v3(0, W.cat.height * 0.5, 0)).addScaledVector(W.fwdNS, 0.32 * W.cat.height);
  // props in hands
  const pg = plateGeos();
  const plateM = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(pg.body, MAT.plate), new THREE.Mesh(pg.band, MAT.band)); g.scale.setScalar(S); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; };
  W.heldPlate = plateM();
  W.frisbee = plateM(); W.frisbee.scale.setScalar(S * 1.0);
  W.heldCup = mug('#e8d7b5', '#c4623f'); W.heldCup.scale.setScalar(S); scene.add(W.heldCup);
  W.cups = [0, 1, 2].map((i) => { const c = mug(i ? '#f3efe6' : '#e8d7b5', i === 1 ? '#3e7c86' : '#c4623f'); c.scale.setScalar(S); scene.add(c); return c; });
  W.mumMug = coffee(mug('#f7f3ea', '#7a4a5e')); W.mumMug.scale.setScalar(S); scene.add(W.mumMug);
  W.pot = stockPot(); W.pot.scale.setScalar(S); scene.add(W.pot);
  // the pot over the rack: lifted in, pushed down, it stops on the tines (the rack at k 2: the plates in it)
  W.potPos = (t) => { const r = W.dw.world(v3(-0.07, 0.125 + 0.13, -0.08 + 0.25)); const hold = r.clone().add(v3(0, 1.6 * S * 0.3, 1.2)); const down = smooth(T.s4b + 0.4, T.big, t); const bump = t > T.pan ? 0.06 * S * Math.abs(Math.sin((t - T.pan) * 9)) : 0; return lp3(hold, r.clone().add(v3(0, 0.24 * S, 0)), down).add(v3(0, bump, 0)); };
  W.forkH = fork({ handle: '#17b8c4' }); W.forkH.scale.setScalar(S); scene.add(W.forkH);
  W.forkF = fork({ handle: '#17b8c4' }); W.forkF.scale.setScalar(S * 1.0); scene.add(W.forkF);
  W.forkC = fork({ handle: '#17b8c4' }); W.forkC.scale.setScalar(S); scene.add(W.forkC); W.forkC.position.copy(Kp(-3.45, 0.905, -4.45)); W.forkC.rotation.set(-Math.PI / 2, 0, 0.6);
  W.monoSpot.position.copy(W.forkC.position).add(v3(0.6, 7, 2.0)); W.monoSpot.target.position.copy(W.forkC.position);
  W.forkPin = (c, side) => { const h = hand(c, side); W.forkH.position.copy(h).add(v3(0, -0.15, 0)); W.forkH.rotation.set(0.2, c.root.rotation.y, 0.3); };
  W.forkPath = forkFlight();
  // the sofa (the kit's), the car (Polyfork hatchback, with headlights)
  const ldr = new GLTFLoader();
  const sofaG = await ldr.loadAsync('/web/assets/pfkits/openplan/living-sofa.glb'); W.sofa = sofaG.scene; W.sofa.scale.setScalar(S); scene.add(W.sofa); W.sofa.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const carG = await ldr.loadAsync('/web/assets/polyfork/compact-hatchback-386417.glb'); W.car = new THREE.Group(); const cm = carG.scene; cm.scale.setScalar(S); W.car.add(cm); scene.add(W.car); cm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  { const b = new THREE.Box3().setFromObject(cm); console.warn('car', JSON.stringify(b.min.toArray().map((x) => +(x / S).toFixed(2))), JSON.stringify(b.max.toArray().map((x) => +(x / S).toFixed(2))));
    const sb = new THREE.Box3().setFromObject(W.sofa); console.warn('sofa', JSON.stringify(sb.min.toArray().map((x) => +(x / S).toFixed(2))), JSON.stringify(sb.max.toArray().map((x) => +(x / S).toFixed(2))));
    // headlights on the car's front (+z in its own frame, assumed): two emissive discs
    W.carLights = [-1, 1].map((s) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.09 * S, 20), new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff4c8', emissiveIntensity: 0.4 })); l.position.set(s * (b.max.x - b.min.x) * 0.33, (b.max.y - b.min.y) * 0.42 + b.min.y, b.max.z + 0.01); W.car.add(l); return l; }); }
  // the ramp: the house-size / garage-size door's top surface; rampAt(u): u 0 at the hinge, 1 at the tip (world, on its surface)
  W.rampAt = (u) => { const k = W.dwK || 8; const ang = Math.PI / 2 + 0.136, L = 0.735 * k * S, hin = W.dw.world(v3(0, 0.1, 0)); return v3(hin.x, hin.y - Math.sin(ang - Math.PI / 2) * L * u + 0.03 * k * S * Math.cos(0), hin.z + Math.cos(ang - Math.PI / 2) * L * u); };
  W.rampY = (p) => { const k = W.dwK || 8; const hin = W.dw.world(v3(0, 0.1, 0)), L = 0.735 * k * S, dz = clamp((p.z - hin.z) / (L * Math.cos(0.136))); return Math.max(0, hin.y - Math.tan(0.136) * dz * L * Math.cos(0.136) + 0.035 * k * S); };
  // the dial: ECO, past QUICK, to the bolt
  W.dialA = (t) => { if (t < T.choose + 0.2) return DIAL_ANG.eco; if (t < T.bolt) { const u = (t - T.choose - 0.2) / (T.bolt - T.choose - 0.2); const steps = 9, s = Math.floor(u * steps), f = smooth(0, 1, (u * steps - s) / 0.35); return lerp(DIAL_ANG.eco, DIAL_ANG.bolt - 0.25, (s + f) / steps); } return lerp(DIAL_ANG.bolt - 0.25, DIAL_ANG.bolt, easeOut(clamp((t - T.bolt) / 0.06))); };
  W.throwYaw = 0;
  // smoke, sparkles, glint
  W.smoke = smoke(scene, 300);
  W.spark = new THREE.Group(); scene.add(W.spark);
  { const sp2 = sparkles(W.spark, { count: 60, size: 3, color: '#ffffff', pointSize: 1.2 }); W.spark.update = (t) => sp2.update?.(t); }
  const tex = K.createVfxTextureAtlas(false);
  W.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); W.glint.position.copy(W.moon.group.position).add(v3(-30, 30, 60)); scene.add(W.glint);
  // the wash: vortex, helix beams (3 strands + a core), spray slashes
  W.vfx = { group: new THREE.Group() }; scene.add(W.vfx.group);
  const water = { colorOuter: '#0b3d74', colorMid: '#2aa6ff', colorInner: '#a8e8ff', colorHot: '#f4fdff' };
  W.vfx.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.4 * S * 6, 9.5 * S, 96, 12, 0.6 * S), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, ...water, hdrBoost: 1.1 })); W.vfx.group.add(W.vfx.vortex);
  W.vfx.beams = [0, 1, 2].map(() => new THREE.Mesh(K.createBeamHelixGeometry(1, 2.6 * S, 22, 1.5 * S, 600), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#0b3d74', colorMid: '#3cb4ff', colorHot: '#eaf9ff', hdrBoost: 1.3 })));
  W.vfx.beams.push(new THREE.Mesh(K.createBeamGeometry(1, 1.4 * S, 2.2 * S, 16, 40), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#1a5ea8', colorMid: '#7fd2ff', colorHot: '#ffffff', hdrBoost: 1.2 })));
  W.vfx.beams.forEach((b) => { b.frustumCulled = false; W.vfx.group.add(b); });
  W.vfx.slashes = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(K.createArcRibbonGeometry({ radiusStart: (4 + i) * S, radiusEnd: (5.5 + i) * S, width: 1.3 * S, arcAngle: Math.PI * 1.1, yStart: 0, yEnd: 1.2 * S, yArch: 0.8 * S, bankAngle: 0.5 }), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#0b3d74', colorMid: '#46bcff', colorHot: '#f2fcff', hdrBoost: 1.2 })); m.frustumCulled = false; W.vfx.group.add(m); return m; });
  for (const g of [W.vfx.group, W.spark, W.smoke && (W.smoke.group || W.smoke.mesh || W.smoke.points)]) if (g && g.traverse) g.traverse((o) => { o.userData.noAO = true; });   // VFX out of GTAO (ep762)
  // the fork's ribbon trail: a strip through its past positions (pure: sampled at t - k dt)
  { const n = 28, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (let i = 0; i < n; i++) { uv[i * 4] = i / (n - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / (n - 1); uv[i * 4 + 3] = 1; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 2 * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(idx);
    const mat = K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#1a4f9a', colorMid: '#7fd4ff', colorHot: '#ffffff', hdrBoost: 1.3 });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.userData.noAO = true; scene.add(mesh);
    W.trail = { mesh, update(t, sh) {
      const on = !Q.get('notrail') && (sh === 't_fly' || sh === 't_slam' || sh === 't_wind') && t > T.throwAt && t < T.land + 0.25; mesh.visible = on; if (!on) return;
      const cam = ctx.camera.position;
      for (let i = 0; i < n; i++) { const tt = Math.max(T.throwAt, Math.min(T.land, t - i * 0.012)); const p = W.forkPath(tt).p, d = W.forkPath(Math.min(T.land, tt + 0.01)).p.sub(W.forkPath(Math.max(T.throwAt, tt - 0.01)).p); if (d.lengthSq() < 1e-8) d.set(-1, 0.3, -1); d.normalize(); const side = d.clone().cross(cam.clone().sub(p).normalize()).normalize().multiplyScalar(0.7 * S * (1 - i / n));
        pos.set([p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z], i * 6); }
      geo.attributes.position.needsUpdate = true; mat.uniforms.uTime.value = t; mat.uniforms.uOpacity.value = 1 - smooth(T.land, T.land + 0.25, t); } }; }
  // which set a shot is on
  W.setOf = (n) => (/^(rack|load|mum|stare|fridge|cup|grow|pan|pop2|f_mono)/.test(n) ? 'kitchen' : 'street');
  W.shots = shots();
  // ---- the Ponlai pipeline: sea / sky plates around the horizon (outdoors and through the kitchen windows), height fog, the finish
  { const dusk = await loadPlate('/web/assets/ponlai/heart_dusk.jpg');
    W.plates = [0, 72, 144, 216, 288].map((yaw, i) => ({ tex: dusk, yaw: yaw - 10, pitch: -7, fov: 46, aspect: 1.6875, gain: i === 0 ? 1.0 : 0.9 }));
    W.band = plateBand(scene, W.plates, { gain: 1.0, fadeTop: 0.5 }); }
  scene.traverse((o) => { if (o.isSprite && o.material) o.material.fog = false; });   // the height-fog chunk needs `transformed` (sprites lack it)
  W.hf = heightFog(scene, { colour: '#c99aa6', density: 0.0011, top: 6, falloff: 0.04, far: 2400 }); W.hf.hookAll();
  W.pl = installPonlai(ctx, { key: 0.22, strength: 0.4,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },   // full strength again: the base is edge-aware below (no ghosting)
    // the grade: cool shadows, warm skin and highlights, a touch more colour in the mids (the house story / Blender look)
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  { const lt = Q.get('lt'); if (lt) { const [high, low, width] = lt.split(',').map(Number); W.pl.set({ localTone: { hinge: 0.18, high, low, width } }); } }   // halo check: ?lt=high,low,width
  // no ghosting: Ponlai's local-tone base (16 taps on two rings, not edge-aware) drew shifted pale copies of dark
  // silhouettes onto bright walls and sky (the ep761 halo). ep762's fix in ep763's own pass: 24 taps on three rings,
  // each weighted by how close its log luminance is to the pixel's (a bilateral, sigma ~0.8 stop). ?oldlt=1 = the old base.
  { const m = W.pl.hdr.material, re = /float b = 0\.0, w = 0\.0;[\s\S]*?b = b \/ w \* 0\.75 \+ log2\(L\) \* 0\.25;/;
    if (!re.test(m.fragmentShader)) console.warn('ponlook halo patch: pattern not found');
    else if (!Q.get('oldlt')) { m.fragmentShader = m.fragmentShader.replace(re, `float lc = log2(L), b = lc, w = 1.0;
      for (int i = 0; i < 24; i++) { float k = mod(float(i), 3.0); float a = float(i) * 0.2618 + k * 0.37;
        float r = k < 0.5 ? width : (k < 1.5 ? width * 0.6 : width * 0.3);
        vec2 o = px * r * vec2(cos(a), sin(a)); float l = log2(max(luma(texture2D(tDiffuse, vUv + o).rgb * ev), 1e-5));
        float dl = l - lc, wt = exp(-dl * dl * 0.78); b += l * wt; w += wt; }
      b = b / w * 0.75 + lc * 0.25;`); m.needsUpdate = true; } }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.forkC);
  for (let i = 0; i < W.shots.length; i += 12) console.warn('shots ' + W.shots.slice(i, i + 12).map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  { const e = Object.entries(T); for (let i = 0; i < e.length; i += 16) console.warn('T ' + e.slice(i, i + 16).map(([k, v]) => `${k}:${(+v).toFixed(2)}`).join(' ')); }
  window.__ep763 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 61.3, T);
}
