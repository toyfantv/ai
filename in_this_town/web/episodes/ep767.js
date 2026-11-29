// UNH-008 "You've Rowed Four Thousand Miles" (video-farm stories/scripts/UNH-008_youve_rowed_four_thousand_miles.md), ~60 s,
// 9:16, 60 fps, narrated by the house storyteller (Antoni, episodes/ep767_youve_rowed_four_thousand_miles.json). Your crush says no
// with a handmade card, so you move on, literally: one chair, your house (two tigers carry it), the country (a seaplane), then
// four thousand miles in a rowing boat with two tennis rackets. The world is round: rowing in a circle opens a whirlpool that fires
// the boat back into the fountain behind her table. She writes a second, equally kind card. You row off the other way.
// Sets (all code or Polyfork models): the garden terrace (table, chairs, fountain, hedges, the swan topiary), the street (the house),
// the bay (a pier, the seaplane), the open sea (Ponlai plates + the shader sea), a small planet. Props: engine/rowed767.js. The
// horse, the tigers and the dodo are animal villagers (engine/acnh.js, local models only, never committed or uploaded).
// VFX (engine/vfxkit): the whirlpool (ground vortex), lightning, the inverted-ink impact frame (actionfx impact 1), a helix beam
// of water, the shockwave (sea ring + impact pass), spray. Colour vs mono: the flashback in mono, the bouquet and the card in
// colour (engine/colormono.js); colour bursts back at "Move country". Timings come from the narration (build/ep767/timeline.json).
//   tools/ep767/st.sh 0.5 1 2 3       stills on the Intel graphics (no gpu lock); RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov"
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { smoke } from '../engine/inventcar.js';
import { sparkles } from '../engine/atmos.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, talkEnvelope, blinkEyes } from '../engine/acnh.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { sea as seaMesh, pilotCap } from '../engine/popquiz762.js';
import { skyRing } from '../engine/homework761.js';
import { S, canvasTex, racket, bouquet, card, cafeTable, teacup, pen, FOUNT, fountain, leafMat, hedge, swan, strawHat, shears, thumbGlove, overallBib, seaplane, fishSchool, heroFish, globe, wakeDots, snackBag, sternName } from '../engine/rowed767.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const LEAD = 'farm_trend_rich_boy', CRUSH = 'farm_trend_oldmoney_girl';
const M = (x, y, z) => v3(x * S, y * S, z * S);                       // the garden (metres, origin = the table)
const BO = v3(-1400, 0, 1300), Bp = (x, y, z) => BO.clone().add(M(x, y, z));     // the bay
const SO = v3(-3200, 0, -2600);                                       // the open sea
const GO = v3(14000, 0, 9000);                                        // the small planet
const BS = 0.9;                                                       // the dinghy's scale (3.2 m)
const SEAY = -2.0;                                                    // the sea mesh's height (scene units)
const deg = THREE.MathUtils.degToRad;
const SUN_YAW = deg(30), SUN_EL = deg(23), LIGHT_EL = deg(42);
const dirOf = (y, e) => v3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
const SUND = dirOf(SUN_YAW, SUN_EL), SUNL = dirOf(SUN_YAW, LIGHT_EL);
const SKY_OFF = THREE.MathUtils.radToDeg(SUN_YAW) - 83;               // the clear-day ring (ep766's alignment)
const SEA_OFF = +(Q.get('seaoff') || 82);                             // the cloudy golden-hour ring: its sun in plate 1, 8 deg right of centre
const ENV = { ...DAY, ...P({ top: '#4f8fd8', horizon: '#d6e8f4', haze: '#cddff0', sunColor: '#fff0d8', hemiSky: '#d8ebff', hemiGround: '#a89e88' }),
  sunDir: SUNL, sunI: 3.1, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.12, contrast: 1.03,
  clarity: +(Q.get('clar') ?? 0.12), bounce: 0.4, fogNear: 900, fogFar: 7000, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_SEA = { ...ENV, ...P({ top: '#6f8fb4', horizon: '#d9cdb4', haze: '#b9b8ae', sunColor: '#ffdcaa', hemiSky: '#c9d3e0', hemiGround: '#5b6670' }),
  sunDir: dirOf(SUN_YAW, deg(28)), sunI: 2.7, hemiI: 1.05, amb: 0.22, fogNear: 1500, fogFar: 9000 };
const ENV_STORM = { ...ENV_SEA, ...P({ sunColor: '#cfd8e6', hemiSky: '#9aa6b8', hemiGround: '#3c4650', haze: '#8f99a3' }), sunI: 1.5, hemiI: 0.85 };
const ENV_SPACE = { ...ENV, ...P({ top: '#02040c', horizon: '#071226', haze: '#040a18', sunColor: '#fff4e0', hemiSky: '#6a7a9a', hemiGround: '#10141c' }),
  sunI: 2.4, hemiI: 0.4, amb: 0.05, stars: 1, fogNear: 1e6, fogFar: 2e6 };

// ---- helpers (ep751 / ep763) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.quaternion.identity(); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const fwdY = (y) => v3(Math.sin(y), 0, Math.cos(y));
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
function measure(c, q) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * q, thigh: c.J.thigh * q, shin: c.J.shin * q, foot: c.hipY * q - (c.J.thigh + c.J.shin) * q, q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), hip = m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k0 - a);
  c.hips.position.y = (hip + Math.abs(Math.cos(ph)) * amp * 0.12) / m.q;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.set(0, yaw, 0); }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
function walkArms(c, ph, amp) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(Math.sin(ph) * amp * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.25, 0, 0)); }
function lapArms(c) { c.arms[0].quaternion.setFromEuler(new THREE.Euler(-0.42, 0, -0.06 * (W.sx ?? 1))); c.arms[1].quaternion.setFromEuler(new THREE.Euler(-0.42, 0, 0.06 * (W.sx ?? 1))); c.elbow[0].rotation.set(-0.75, 0, 0); c.elbow[1].rotation.set(-0.75, 0, 0); }
const hand = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
function walkTo(c, t, t0, t1, a, b, { back = false, stride = 0.5, amp = 0.55, crouch = 0, yaw = null } = {}) {
  const u = clamp((t - t0) / Math.max(1e-3, t1 - t0)), e = easeInOut(u), p = lp3(a, b, e), dist = a.distanceTo(b) * e;
  const y = yaw ?? (yawTo(a, b) + (back ? Math.PI : 0));
  place(c, p, y);
  const moving = u > 0.02 && u < 0.98, ph = dist * stride * (back ? -1 : 1);
  legs(c, ph, moving ? amp : 0, crouch); walkArms(c, ph, moving ? amp * 0.8 : 0);
  return { p, moving, dist };
}
// seated (k 1) or standing (k 0) at hip point p (world, on the seat), facing yaw; seatTop is world, floorY the ground under the feet
function seat(c, p, yaw, seatTop, floorY, k, t, o = {}) {
  place(c, v3(p.x, floorY, p.z), yaw);
  const sitHip = (seatTop - floorY) / QS + 0.46, standHip = c.hipY;
  c.hips.position.y = lerp(standHip, sitHip, k);
  c.legs.forEach((l, i) => { l.rotation.x = lerp(0, -1.5 + (i ? 0.05 : -0.05), k); c.knee[i].rotation.x = lerp(0, 1.5, k); });
  c.torso.rotation.x = lerp(0, -(o.lean ?? 0.05), k) + Math.sin(t * 1.9 + (o.ph || 0)) * 0.012 * k;
  lapArms(c);
}
const sideOf = (c, p) => { c.root.updateMatrixWorld(true); const a = c.arms[0].getWorldPosition(v3()).distanceTo(p), b = c.arms[1].getWorldPosition(v3()).distanceTo(p); return a < b ? 0 : 1; };
const bone = (v, n) => v.bones[n] || (v.bones[n] = v.model.getObjectByName(n));
const boneW = (v, n) => { v.root.updateMatrixWorld(true); const b = bone(v, n); return b ? b.getWorldPosition(v3()) : v.root.position.clone().add(v3(0, v.height * 0.6, 0)); };
function armUp(v, side, k, spread = 0.3) { const a = bone(v, 'Clavicle_' + side) || bone(v, 'Arm_1_' + side); if (!a) return; const s = side === 'L' ? 1 : -1; a.rotation.z += s * k * 1.9; a.rotation.x += -k * spread; }
function headNod(v, k) { const h = bone(v, 'Head'); if (h) h.rotation.x += k; }

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    four: wordT('four'), no1: wordT('no', 1), s1: L(1).start, asked: wordT('asked'), crush: wordT('crush'),
    s2: L(2).start, kindly: wordT('kindly'), card: wordT('card'), s3: L(3).start, someone: wordT('someone'), about: L(4).start, hedges: wordT('hedges'),
    calm: L(4).end, s5: L(5).start, move1: wordT('move', 1), mistake: wordT('mistake'), s6: L(6).start, literally: wordT('literally'), small: wordT('small'),
    s7: L(7).start, enough: wordT('enough'), s8: L(8).start, house: wordT('house'), tigers: wordT('tigers'), s9: L(9).start, country: wordT('country'), snacks: wordT('snacks'),
    s10: L(10).start, halfway: wordT('halfway'), row1: wordT('row', 1), s11: L(11).start, rebound: wordT('rebound'), boat: wordT('boat'),
    s12: L(12).start, fish1: wordT('fish', 1), s13: L(13).start, fish2: wordT('fish', 2), s14: L(14).start, forget: wordT('forget'), but: wordT('but'), round: wordT('round'),
    s15: L(15).start, circle: wordT('circle'), climax: L(15).end, s16: L(16).start, back: wordT('back'), endBack: L(16).end,
    s17: L(17).start, kind: wordT('kind'), s18: L(18).start, hedge: wordT('hedge'), amazing: wordT('amazing'), s19: L(19).start, other: wordT('other'), end: ctx.dur,
  };
  // the flashback
  T.walk0 = T.s1 - 0.1; T.walk1 = T.asked + 0.1; T.offer = T.asked + 0.15;
  T.write0 = T.s2 + 0.25; T.write1 = T.card - 0.95; T.hand = T.card - 0.75; T.handGot = T.card - 0.35;
  T.wave0 = T.about + 0.05; T.blink1 = T.calm + 0.42;
  T.sip0 = T.s5 + 0.4; T.sip1 = T.move1 + 0.6;
  T.shuf0 = T.s6 + 0.15; T.shufUp = T.shuf0 + 0.35; T.shufAt = T.small - 0.15; T.shufSit = T.small + 0.25;
  T.pwave = T.enough - 0.3;
  // the plane and the drop
  T.burst = T.s9 + 0.05; T.take0 = T.snacks - 0.2; T.door = T.halfway - 0.3; T.drop = T.row1 - 0.6; T.thunk = T.row1 + 0.1;
  T.pick0 = T.boat - 0.75; T.pick1 = T.boat - 0.2; T.row0 = T.boat + 0.1;
  // the climax (silent)
  T.ant = T.climax; T.lip = T.climax + 1.28; T.plunge = T.lip + 0.55; T.beam = T.plunge + 0.38; T.arc = T.beam + 0.7; T.arcEnd = T.s16 + 0.1;
  // the fountain
  T.land = T.s16 + 0.7; T.turnG = T.endBack + 0.15; T.write2 = T.s17 + 0.05; T.give = T.kind + 0.4; T.got2 = T.give + 0.42;
  T.thumb = T.hedge + 0.25; T.tuck = T.amazing + 1.0; T.out0 = T.s19 + 0.05; T.spin1 = T.out0 + 0.95; T.rim0 = T.other - 0.2;
}

// ---- the garden layout (metres) ----
const SEAT = 0.475;                                    // the taverna chairs' seat top
const CH = { G: { p: M(-0.8, 0, 0), yaw: Math.PI / 2 }, A: { p: M(0.8, 0, 0), yaw: -Math.PI / 2 }, B: { p: M(0, 0, 0.8), yaw: Math.PI }, D: { p: M(0, 0, -0.8), yaw: 0 } };
const FC = M(-3.9, 0, 0);                              // the fountain's centre
const SP = M(-0.88, 0, 0.78);                          // where she stands at the rim (~0.3 m outside the coping: she leans, her toes clear the wall)
const FDIR = SP.clone().sub(FC).setY(0).normalize();   // from the fountain's centre toward her spot
const FTAN = v3(-FDIR.z, 0, FDIR.x);                   // the boat's bow in the fountain (side-on to her)
const BCF = FC.clone().addScaledVector(FDIR, 1.5 * S); // the boat's centre in the fountain
const HEDGE_X = -9.5, GAP = 1.3;
const HORSE_P = M(-8.1, 0, -2.4), SWAN_P = M(-8.55, 0, -4.3);
const TABLE_TOP = 0.752;
const CUP_P = M(-0.47, TABLE_TOP, -0.16), WRITE_P = M(-0.4, TABLE_TOP + 0.004, 0.06);
// the street: the house walks along z at x 18.5 m
const HOUSE_X = 18.5;

// ---- the boat ----
const boatL = (x, y, z) => W.boat.localToWorld(v3(x * S * BS, y * S * BS, z * S * BS));
const THWART = { z: -0.2, top: 0.435 };
const FLOOR_N = 0.137;
function boatSeaPose(t) {
  // the open sea: a straight course away from the storm (heading HEAD), then (from "Do not row in a circle") a circle about CC,
  // spiralling into the whirlpool, plunging, fired up the water beam and arcing away toward the coast
  const bob = (k = 1) => ({ y: SEAY - 0.1 * S * BS + 0.05 * S * Math.sin(t * 1.7) * k, rx: 0.03 * Math.sin(t * 1.3) * k, rz: 0.04 * Math.sin(t * 1.1 + 1) * k });
  if (t < T.s15) {
    const along = t < T.drop ? 1.4 * t : t < T.row0 ? 1.4 * T.drop : 1.4 * T.drop + 1.6 * (t - T.row0);
    const p = SO.clone().addScaledVector(W.HEAD, along * S); const b = bob(); p.y = b.y;
    return { p, yaw: Math.atan2(W.HEAD.x, W.HEAD.z), rx: b.rx, rz: b.rz };
  }
  const R0 = 9 * S, w = 2.6 / 9;
  let a = W.A0 + w * (t - T.s15), r = R0, y = bob().y, rx = bob().rx, rz = bob().rz, extra = 0;
  if (t > T.ant) { const u = clamp((t - T.ant) / (T.lip - T.ant)); r = lerp(R0, 4.8 * S, easeInOut(u)); a += 0.35 * u * u; rz = lerp(rz, -0.22, u); }
  if (t > T.lip) { r = 4.8 * S; rz = -0.22 + 0.06 * Math.sin((t - T.lip) * 22); rx = 0.18 * smooth(T.lip, T.plunge, t); a = W.A0 + w * (T.lip - T.s15) + 0.35 + 0.2 * (t - T.lip); }
  const C = W.CC;
  if (t > T.plunge) {
    const u = clamp((t - T.plunge) / (T.beam - T.plunge)), aa = W.A0 + w * (T.lip - T.s15) + 0.35 + 0.2 * (T.plunge - T.lip);
    r = lerp(4.8 * S, 0, easeOut(u)); a = aa + 2.2 * u; y = lerp(SEAY, SEAY - 3.5 * S, u * u); rx = lerp(0.18, 1.1, u); rz = -0.22;
    if (t > T.beam) {
      const v = clamp((t - T.beam) / (T.arc - T.beam)); r = 0; y = lerp(SEAY - 3.5 * S, 70 * S, Math.pow(v, 0.6)); rx = lerp(1.1, -0.3, v); extra = v * 6.0;
      if (t > T.arc) { const k = clamp((t - T.arc) / (T.arcEnd - T.arc)); const p = C.clone().addScaledVector(W.COAST, 160 * S * k); p.y = 70 * S + 40 * S * Math.sin(k * Math.PI * 0.7); return { p, yaw: Math.atan2(W.COAST.x, W.COAST.z), rx: -0.3 + 0.5 * k, rz: 0.2 * Math.sin(k * 9), spin: 0 }; }
    }
  }
  const p = C.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)); p.y = y;
  const tan = v3(-Math.sin(a), 0, Math.cos(a));
  return { p, yaw: Math.atan2(tan.x, tan.z) + extra, rx, rz };
}
// the fountain: the landing, the second card, the turn and the way out over the rim and across the lawn
const WATER_Y = FOUNT.water * S, FLOAT_Y = WATER_Y - 0.1 * S;
function boatFountainPose(t) {
  const yaw0 = Math.atan2(FTAN.x, FTAN.z);
  if (t < T.land) {   // falling in from the sky behind the hedge (from -x, high)
    const u = clamp((t - (T.land - 1.25)) / 1.25), from = FC.clone().add(M(-26, 34, 4)), p = lp3(from, BCF, u); p.y = lerp(from.y, FLOAT_Y, u * u);
    return { p, yaw: yaw0 + 0.9 * (1 - u), rx: -0.5 * (1 - u), rz: 0.3 * (1 - u) };
  }
  const sp = (t - T.land), bounce = Math.exp(-sp * 5) * Math.sin(sp * 18) * 0.08 * S;
  if (t < T.out0) { const p = BCF.clone(); p.y = FLOAT_Y + bounce + 0.015 * S * Math.sin(t * 1.6); return { p, yaw: yaw0, rx: 0.05 * Math.exp(-sp * 3) * Math.sin(sp * 14), rz: 0.015 * Math.sin(t * 1.3) }; }
  // to the centre, turn to face -x (the other way), then out over the rim
  const u1 = smooth(T.out0, T.out0 + 0.55, t), u2 = smooth(T.out0 + 0.25, T.spin1, t);
  const yawOut = -Math.PI / 2;   // bow toward -x
  let p = lp3(BCF, FC, u1), yaw = yaw0 + wrap(yawOut - yaw0) * u2, y = FLOAT_Y, rx = 0;
  if (t > T.spin1) {
    const d = (t - T.spin1) * 3.0 * S;          // distance rowed toward -x
    p = FC.clone().add(v3(-d, 0, 0));
    const cx = p.x / S;                          // the boat's centre (m); the hull is over the rim between -8.34 and -4.69
    const up = smooth(-4.35, -4.75, cx), down = smooth(-8.1, -8.6, cx);
    y = lerp(FLOAT_Y, 0.56 * S, up) * (1 - down) + 0.0 * down;
    rx = -0.22 * (smooth(-4.35, -4.7, cx) - smooth(-4.8, -5.4, cx)) + 0.2 * (smooth(-7.9, -8.3, cx) - smooth(-8.4, -8.9, cx));
  }
  p.y = y;
  return { p, yaw, rx, rz: 0 };
}
function setBoat(t, sh) {
  const b = W.boat, set = W.setOf(sh);
  let st = null;
  if (set === 'sea' && sh !== 'r_globe') st = boatSeaPose(t);
  else if (set === 'garden' && t > T.s16 - 0.2) st = boatFountainPose(t);
  b.visible = !!st; if (!st) return;
  b.position.copy(st.p); b.rotation.set(st.rx, st.yaw, st.rz, 'YXZ'); b.updateMatrixWorld(true);
}

// ---- poses ----
const BQ_HOLD = 0.35;   // where along the bouquet (0 tip .. 1 heads) the hands hold it
function bouquetAt(o) { const b = W.bq; b.visible = true; b.position.copy(o.p); b.quaternion.setFromUnitVectors(v3(0, 1, 0), o.dir.clone().normalize()); if (o.roll) b.rotateY(o.roll); b.scale.setScalar(S * (o.s || 1.2)); }
function rowArms(c, t, rate = 1.15, amp = 1, hard = 0) {
  // both rackets at once, canoe-style: catch forward, pull back in the water, lift and return
  const ph = t * Math.PI * 2 * rate;
  for (const i of [0, 1]) {
    const sg = i === 0 ? 1 : -1, s = Math.sin(ph), cph = Math.cos(ph);
    const T0 = c.root.localToWorld(xs(sg * 2.25, 1.35 + 0.45 * Math.max(0, s) * amp + 0.15 * hard, 0.55 + 0.9 * cph * amp));
    reach(c, i, T0, v3(0, -1, -0.3), 1);
    const r = W.rk[i]; r.visible = true; const h = hand(c, i); r.position.copy(h);
    const dl = xs(sg * (0.42 + 0.25 * Math.max(0, s)), -1, -0.15 - 0.35 * cph * amp).normalize();
    const q = c.root.getWorldQuaternion(new THREE.Quaternion());
    r.quaternion.copy(q).multiply(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dl)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI / 2));
  }
  c.torso.rotation.x = 0.12 + 0.1 * Math.cos(ph) * amp + 0.08 * hard;
}
function holdCard(c, cd, t, o = {}) {
  // both hands on the card in front of the chest, the card facing the eyes
  c.root.updateMatrixWorld(true);
  const ctr = c.root.localToWorld(v3(0, c.hips.position.y + (o.y ?? 1.05), o.z ?? 1.45)), eye = H(c).add(v3(0, -0.2, 0));
  cd.visible = true; cd.position.copy(ctr); cd.lookAt(eye); cd.set({ open: o.open ?? 0.85 });
  const r = c.root.getWorldQuaternion(new THREE.Quaternion()), side = v3(1, 0, 0).applyQuaternion(r);
  const w = 0.13 * S * (cd.scale.x / S);
  const dn = v3(0, -0.055 * S, 0);
  reach(c, 0, ctr.clone().addScaledVector(side, w * (W.sx ?? 1)).add(dn), v3(0.4, -1, 0), 1);
  reach(c, 1, ctr.clone().addScaledVector(side, -w * (W.sx ?? 1)).add(dn), v3(-0.4, -1, 0), 1);
}
function poseLead(t, sh) {
  const c = W.lead; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, gaze, closed = false;
  W.rk.forEach((r) => { r.visible = false; }); W.card1.visible = false; W.card2.visible = false; W.snack.visible = false;
  const set = W.setOf(sh);
  if (set === 'sea' && sh !== 'r_globe' && sh !== 'a_door' && !(sh === 'a_drop' && t < T.thunk) && W.boat.visible) {
    // seated on the middle thwart, facing the bow, rowing with the rackets
    const sp = boatL(0, THWART.top + 0.06, THWART.z);
    place(c, sp, 0); c.root.quaternion.copy(W.boat.quaternion);
    c.hips.position.y = 0.46;
    c.legs.forEach((l, i) => { l.rotation.x = -1.5 + (i ? 0.05 : -0.05); c.knee[i].rotation.x = 1.5; });
    const rowing = !(sh === 'a_drop' || sh === 'r_stern' || (sh === 'r_pick' && t < T.pick1));
    if (rowing) {
      const hard = sh === 'r_hard' || /^c_/.test(sh) ? 1 : 0;
      rowArms(c, t, hard ? 1.9 : 1.15, 1, hard);
      fc = hard ? 'angry' : sh === 'r_stare' || sh === 'r_rose' || sh === 'r_fish' ? 'bored' : 'focused';
      if (sh === 'c_lip' || sh === 'c_plunge') fc = 'shocked';
      if (sh === 'c_beam' || sh === 'c_arc') { fc = 'shocked'; c.torso.rotation.x = -0.25; }
      look = boatL(0, 1.2, 4);
      if (sh === 'r_stare' || sh === 'r_rose') look = W.heroP ? W.heroP.clone() : look;
    } else {
      lapArms(c);
      if (sh === 'r_pick') {   // picks up the two rackets from the floor
        const k = smooth(T.pick0, T.pick0 + 0.35, t) * (1 - smooth(T.pick1 - 0.25, T.pick1, t));
        c.torso.rotation.x = 0.55 * k;
        for (const i of [0, 1]) { const g = W.rackRest(i); reach(c, i, g.p, v3(0, -1, 0.3), k); }
        const up = smooth(T.pick1 - 0.25, T.pick1, t);
        W.rk.forEach((r, i) => { r.visible = true; const g = W.rackRest(i); if (up > 0) { const h = hand(c, i); r.position.copy(lp3(g.p, h, up)); r.quaternion.copy(g.q); } else { r.position.copy(g.p); r.quaternion.copy(g.q); } });
        fc = 'focused'; look = boatL(0, 0.2, 0.4);
      } else {
        W.rk.forEach((r, i) => { const g = W.rackRest(i); r.visible = true; r.position.copy(g.p); r.quaternion.copy(g.q); });
        fc = sh === 'a_drop' ? 'shocked' : 'bored'; look = boatL(0, 1.4, 3);
        if (sh === 'r_stern') { fc = 'bored'; look = ctx.camera.position.clone(); }
      }
    }
  } else if (sh === 'a_door' || sh === 'a_drop') {
    // seated, rigid, in the open door; then a straight drop into the boat's seat
    const pl = W.plane, d0 = pl.localToWorld(v3(-0.85, 1.2, 1.0));
    const fall = clamp((t - T.drop) / (T.thunk - T.drop)), sp = W.boat.visible ? boatL(0, THWART.top + 0.06, THWART.z) : d0;
    const p = t < T.drop ? d0 : lp3(d0, sp, fall); if (t >= T.drop) p.y = lerp(d0.y, sp.y, fall * fall);
    const yaw = t < T.drop ? Math.atan2(-W.planeDir.z, -W.planeDir.x) * 0 + pl.rotation.y - Math.PI / 2 : lerp(pl.rotation.y - Math.PI / 2, W.boat.rotation.y, smooth(0, 0.6, fall));
    place(c, p, yaw); c.hips.position.y = 0.46; c.legs.forEach((l, i) => { l.rotation.x = -1.5; c.knee[i].rotation.x = 1.5; }); armsDown(c, 0); c.arms.forEach((a, i) => a.rotation.set(-0.2, 0, (i ? -1 : 1) * 0.1));
    fc = t < T.drop ? 'bored' : 'shocked'; look = p.clone().add(fwdY(yaw).multiplyScalar(5)).add(v3(0, 4, 0));
  } else if (sh === 'f_est') {
    const a = M(3.2, 0, 2.6), b = M(1.05, 0, 0.62);
    const r = walkTo(c, t, T.walk0, T.walk1 - 0.1, a, b, { stride: 0.55, amp: 0.45 });
    const her = H(W.girl), dir = her.clone().sub(r.p).setY(0).normalize();
    W.leadHoldBq(c, dir, 0.25);
    fc = 'happy'; look = her;
  } else if (sh === 'f_offer' || sh === 'f_write') {
    const p = M(1.05, 0, 0.62), her = H(W.girl); place(c, p, yawTo(p, M(-0.8, 0, 0))); legs(c, 0, 0, 0);
    const dir = her.clone().sub(p).setY(0).normalize();
    const out = smooth(T.offer - 0.1, T.offer + 0.35, t);
    W.leadHoldBq(c, dir, 0.25 + 0.4 * out);
    fc = sh === 'f_write' ? 'happy' : 'grin'; look = sh === 'f_write' ? W.card1.position.clone() : her;
  } else if (/^f_/.test(sh) && sh !== 'f_hedge0') {
    // seated at chair A (B after the shuffle), the card in both hands
    const atB = t > T.shufAt;
    let k = 1, p = CH.A.p, yaw = CH.A.yaw;
    if (sh === 'f_shuffle') {
      const up = smooth(T.shuf0, T.shufUp, t), down = smooth(T.shufAt, T.shufSit, t);
      k = 1 - up + down;
      // a precise little side-step round the table, from A to B
      const mv = smooth(T.shufUp, T.shufAt, t), ang = lerp(0, Math.PI / 2, mv);
      p = v3(Math.cos(ang) * 0.8 * S, 0, Math.sin(ang) * 0.8 * S); yaw = -Math.PI / 2 - ang;
      if (mv > 0 && mv < 1) { const ph = mv * 9; legs(c, ph, 0.25 * (1 - k), 0); }
    } else if (atB) { p = CH.B.p; yaw = CH.B.yaw; }
    seat(c, p.clone().addScaledVector(fwdY(yaw), -0.03 * S), yaw, SEAT * S, 0, k, t, { lean: -0.02 });
    if (sh === 'f_shuffle' && k < 1) { const mv = smooth(T.shufUp, T.shufAt, t); if (mv > 0 && mv < 1) { const ph = mv * 9; c.legs[0].rotation.x += Math.sin(ph) * 0.25; c.legs[1].rotation.x -= Math.sin(ph) * 0.25; } }
    if (sh === 'f_hand') {
      const k2 = smooth(T.hand - 0.3, T.hand, t);
      if (t < T.handGot) { const cp = W.card1.position.clone(); reach(c, 0, cp.clone().add(v3(0, 0, 0.1 * S)), v3(0.4, -1, 0), k2); reach(c, 1, cp.clone().add(v3(0, 0, -0.1 * S)), v3(-0.4, -1, 0), k2); }
      else holdCard(c, W.card1, t, { open: 0.35 + 0.5 * smooth(T.handGot, T.handGot + 0.4, t) });
      fc = 'happy'; look = W.card1.position.clone();
    } else {
      if (k > 0.6) holdCard(c, W.card1, t, { open: sh === 'f_card1' || sh === 'f_read' ? 1 : 0.85 });
      fc = 'neutral'; look = W.card1.position.clone();
      if (sh === 'f_pause' || sh === 'f_hedge') { fc = 'bored'; look = t > T.about + 0.2 ? HORSE_P.clone().add(M(0, 1.3, 0)) : W.card1.position.clone(); }
      if (sh === 'f_read') { closed = t > T.blink1 && t < T.blink1 + 0.14; fc = 'bored'; }
      if (sh === 'f_two' || sh === 'f_sip' || sh === 'f_nod') { fc = 'bored'; const nod = sh === 'f_nod' || sh === 'f_two' ? 0.14 * Math.max(0, Math.sin((t - T.s5) * 3.2)) : 0; c.neck.rotation.x += nod; look = W.card1.position.clone(); }
      if (sh === 'f_still') { fc = 'bored'; look = ctx.camera.position.clone(); }
      if (sh === 'f_shuffle') { fc = 'focused'; look = CH.B.p.clone().add(M(0, 0.5, 0)); }
    }
  } else if (/^m_/.test(sh)) {
    // in the house's open front door, as it walks off down the street
    const d = W.houseDoor(); place(c, d.p, d.yaw); legs(c, 0, 0, 0); armsDown(c, 0.02);
    fc = 'bored'; look = ctx.camera.position.clone();
  } else if (sh === 'b_dock') {
    // on the pier: the bouquet over his shoulder, the crisps in his other hand
    const a = Bp(4.5, 0, 0), b = Bp(9.6, 0, 0);
    const r = walkTo(c, t, T.s9 - 0.1, T.snacks + 0.1, a, b, { stride: 0.5, amp: 0.4 }); c.root.position.y = W.pierTop;
    const sh0 = c.arms[0].getWorldPosition(v3());
    reach(c, 0, c.root.localToWorld(xs(1.15, 4.75, 0.35)), v3(0.4, 0.2, 1), 1);
    const h0 = hand(c, 0); bouquetAt({ p: h0.clone().add(v3(0, -0.1 * S, 0)), dir: fwdY(c.root.rotation.y).multiplyScalar(-0.9).add(v3(0, 0.55, 0)), s: 1.1 });
    void sh0;
    reach(c, 1, c.root.localToWorld(xs(-1.25, 2.6, 0.5)), v3(-0.3, -1, 0), 1);
    const h1 = hand(c, 1); W.snack.visible = true; W.snack.position.copy(h1).add(v3(0, -0.32 * S, 0)); W.snack.rotation.set(0, c.root.rotation.y + Math.PI / 2, 0);
    fc = 'focused'; look = W.plane.localToWorld(v3(-1, 2, 1.2));
    void r;
  } else if (/^g_/.test(sh) && W.boat.visible) {
    // in the boat in the fountain: soaked, sunburnt, the rackets in one hand (both, rowing, at the end)
    const sp = boatL(0, THWART.top + 0.06, THWART.z); place(c, sp, 0); c.root.quaternion.copy(W.boat.quaternion);
    c.hips.position.y = 0.46; c.legs.forEach((l, i) => { l.rotation.x = -1.5 + (i ? 0.05 : -0.05); c.knee[i].rotation.x = 1.5; });
    const her = W.girl.root.visible ? H(W.girl) : M(-0.8, 1.2, 0);
    if (sh === 'g_turnb' || sh === 'g_out') { rowArms(c, t, 1.3, 0.9); fc = 'bored'; look = boatL(0, 1.2, 4); }
    else {
      lapArms(c);
      const near = sideOf(c, SP), far = 1 - near;
      // both rackets upright in the far hand
      reach(c, far, c.root.localToWorld(xs((far === 0 ? 1 : -1) * 1.45, 2.0, 1.1)), v3(0, -1, 0.2), 1);
      W.rk.forEach((r, i) => { r.visible = true; const h = hand(c, far); r.position.copy(h).add(fwdY(W.boat.rotation.y).multiplyScalar((i - 0.5) * 0.06 * S)); r.quaternion.copy(c.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, Math.PI / 2 + i * 0.3, (far === 0 ? -1 : 1) * 0.12))); });
      fc = 'bored'; look = her;
      if (sh === 'g_land') { fc = 'shocked'; look = boatL(0, 1.4, 3); }
      if (sh === 'g_card2' || sh === 'g_card2i' || sh === 'g_swan' || sh === 'g_nod') {
        // takes the second card with the near hand, then holds it
        const got = t > T.got2;
        if (sh === 'g_card2' && !got) { const k = smooth(T.give - 0.3, T.give + 0.15, t); c.torso.rotation.x = 0.3 * k; c.torso.rotation.y = (near === 0 ? 1 : -1) * 0.5 * k * (W.sx ?? 1); reach(c, near, W.card2End(), v3(0, -1, 0.3), k); }
        else {
          const tuck = sh === 'g_nod' ? smooth(T.tuck - 0.2, T.tuck + 0.25, t) : 0;
          const hp = lp3(c.root.localToWorld(xs((near === 0 ? 1 : -1) * 0.7, 2.6, 1.6)), c.root.localToWorld(xs((near === 0 ? 1 : -1) * 0.6, 1.65, 0.6)), tuck);   // tucked into the jacket's side, clear of his face
          reach(c, near, hp, v3(0, -1, 0.3), 1);
          const h = hand(c, near); W.card2.visible = tuck < 0.95; W.card2.position.copy(h); W.card2.lookAt(H(c)); W.card2.set({ open: sh === 'g_card2i' ? 1 : lerp(0.9, 0, tuck) });
          if (sh === 'g_nod') { c.neck.rotation.x += 0.18 * Math.max(0, Math.sin((t - T.s18) * 4.2)) * (1 - tuck); }
        }
        fc = sh === 'g_swan' ? 'bored' : 'neutral'; look = sh === 'g_swan' ? HORSE_P.clone().add(M(0, 1.3, 0)) : her;
      }
    }
  } else c.root.visible = false;
  if (c.root.visible) { if (look) lookAtP(c, look, 0.9); face(c, fc, t, 0.2, { gaze, closed }); }
  // the sunburn (after the trip)
  const burn = t > T.s16 - 0.3 ? 1 : 0; W.skinMats.forEach((m) => m.color.copy(W.skinCol).lerp(W.burnCol, burn * 0.55));
}

function poseGirl(t, sh) {
  const c = W.girl; rs(c); c.root.visible = false;
  W.pen.visible = false; W.cup.position.copy(CUP_P); W.cup.rotation.set(0, 0.4, 0);
  const set = W.setOf(sh);
  if (set !== 'garden' || /^m_/.test(sh)) return;
  c.root.visible = true;
  let fc = 'happy', look = H(W.lead), gaze;
  const ch = CH.G;
  const seated = !(/^g_(card2|card2i|swan|nod|turnb|out)$/.test(sh));
  if (seated) {
    seat(c, ch.p.clone().addScaledVector(fwdY(ch.yaw), -0.03 * S), ch.yaw, SEAT * S, 0, 1, t, { lean: -0.03, ph: 1.3 });
    if (sh === 'f_write') {   // writes on the little card on the table
      const k = smooth(T.write0 - 0.25, T.write0, t) * (1 - smooth(T.write1 + 0.1, T.write1 + 0.35, t));
      c.torso.rotation.x = 0.22 * k;
      const wp = WRITE_P.clone().add(v3(0.018 * S * Math.sin(t * 19), 0.02 * S, 0.03 * S * Math.sin(t * 7)));
      const side = sideOf(c, WRITE_P.clone().add(M(0, 0, 0.3)));
      reach(c, side, wp.clone().add(v3(0, 0.05 * S, 0)), v3(0, -1, 0.3), k);
      W.pen.visible = true; const h = hand(c, side); W.pen.position.copy(h).add(v3(0, -0.07 * S, 0)); W.pen.rotation.set(0.5, 0, -0.3);
      const o = 1 - side; reach(c, o, WRITE_P.clone().add(M(0.02, 0.03, -0.12)), v3(0, -1, 0.3), k);
      fc = 'focused'; look = WRITE_P.clone();
    } else if (sh === 'f_hand') {
      const k = smooth(T.write1, T.hand - 0.2, t) * (1 - smooth(T.handGot, T.handGot + 0.35, t));
      c.torso.rotation.x = 0.25 * k;
      W.card1Pos = lp3(WRITE_P.clone().add(M(0, 0.01, 0)), M(0.05, TABLE_TOP + 0.22, 0.0), smooth(T.write1, T.hand, t));
      const side = sideOf(c, M(0, 1, 0.3)); reach(c, side, W.card1Pos.clone().add(M(-0.11, 0, 0)), v3(0, -1, 0.3), k);
      fc = 'happy'; look = H(W.lead);
    } else if (sh === 'f_two' || sh === 'f_sip') {
      const k = smooth(T.sip0, T.sip0 + 0.4, t) * (1 - smooth(T.sip1, T.sip1 + 0.4, t));
      const side = sideOf(c, CUP_P); W.girlSip(c, side, k);
      fc = 'happy'; look = H(W.lead);
    } else if (sh === 'f_hedge') {
      const wv = smooth(T.wave0 + 0.25, T.wave0 + 0.5, t);
      c.torso.rotation.y = -0.5 * wv * (W.sx ?? 1); look = HORSE_P.clone().add(M(0, 1.4, 0));
      const side = 1; reach(c, side, c.root.localToWorld(xs(-1.3, 4.6 + 0.25 * Math.sin((t - T.wave0) * 10), -0.6)), v3(-1, 0, 0), wv);
      fc = 'happy';
    } else if (sh === 'f_still') {
      const wv = smooth(T.pwave - 0.1, T.pwave + 0.15, t) * (1 - smooth(T.pwave + 0.9, T.pwave + 1.1, t));
      const side = sideOf(c, H(W.lead)); reach(c, side, c.root.localToWorld(xs((side === 0 ? 1 : -1) * 0.9, 3.9 + 0.12 * Math.sin((t - T.pwave) * 9), 1.0)), v3(side === 0 ? 1 : -1, -0.3, 0), wv);
      fc = 'happy'; look = H(W.lead);
    } else if (/^g_/.test(sh)) {
      fc = 'neutral'; look = M(2, 1.2, 0);
      if (sh === 'g_turn' || (sh === 'g_soaked' && t > T.turnG)) { const k = smooth(T.turnG, T.turnG + 0.45, t); c.torso.rotation.y = 0.75 * k * (W.sx ?? 1) * -1; look = W.lead.root.visible ? H(W.lead) : look; fc = k > 0.5 ? 'neutral' : 'neutral'; }
      if (sh === 'g_land') { const k = smooth(T.land, T.land + 0.15, t) * (1 - smooth(T.land + 0.6, T.land + 1.0, t)); c.torso.rotation.x = -0.12 * k; fc = 'surprised'; }
    }
  } else {
    // standing at the fountain's rim: writes the second card, hands it over the rim, smiles, waves him off
    const yaw = yawTo(SP, W.lead.root.position); place(c, SP, yaw); legs(c, 0, 0, 0); armsDown(c, 0.02);
    fc = 'happy'; look = H(W.lead);
    if (sh === 'g_card2') {
      const wr = 1 - smooth(T.give - 0.35, T.give - 0.1, t);
      if (wr > 0) {   // writing on the card held in the far hand
        const near = sideOf(c, W.lead.root.position), far = 1 - near;
        const cp = c.root.localToWorld(xs((far === 0 ? 1 : -1) * 0.35, 2.75, 1.3)); W.card2Pos = cp;
        reach(c, far, cp.clone().add(xs((far === 0 ? 1 : -1) * 0.25, -0.1, 0)), v3(0, -1, 0.2), 1);
        const wp = cp.clone().add(v3(0.03 * S * Math.sin(t * 18), 0.02 * S, 0)); reach(c, near, wp.clone().add(v3(0, 0.08 * S, 0)), v3(0, -1, 0.3), 1);
        W.pen.visible = true; const h = hand(c, near); W.pen.position.copy(h).add(v3(0, -0.08 * S, 0)); W.pen.rotation.set(0.6, 0, 0.2);
        c.torso.rotation.x = 0.18; look = cp; fc = 'focused';
      } else {
        const near = sideOf(c, W.lead.root.position), k = smooth(T.give - 0.35, T.give, t) * (1 - smooth(T.got2 + 0.1, T.got2 + 0.45, t));
        c.torso.rotation.x = 0.55 * k;
        W.card2Pos = W.card2Meet.clone();
        reach(c, near, W.card2Meet.clone().addScaledVector(W.card2Axis, -0.11 * S * 1.25), v3(0, -1, 0.3), k);
        fc = 'happy'; look = H(W.lead);
      }
    } else if (sh === 'g_turnb' || sh === 'g_out') {
      const side = 1, wv = smooth(T.out0 + 0.4, T.out0 + 0.7, t);
      reach(c, side, c.root.localToWorld(xs(-1.2, 4.7 + 0.25 * Math.sin((t - T.out0) * 9), 0.6)), v3(-1, 0, 0), wv);
      fc = 'happy'; look = W.boat.visible ? W.boat.position.clone().add(M(0, 1.0, 0)) : look;
    }
  }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.55, { gaze });
}

// ---- the villagers ----
function poseHorse(t, sh) {
  const v = W.horse, set = W.setOf(sh), on = set === 'garden' && !/^m_/.test(sh);
  v.root.visible = on; W.hat.visible = on; W.shears.visible = on; W.glove.visible = false; if (!on) return;
  const toTable = yawTo(HORSE_P, M(0, 0, 0)), toBush = yawTo(HORSE_P, SWAN_P.clone().add(M(0.3, 0, 0)));
  v.root.position.copy(HORSE_P);
  let yaw = toBush, eyes = blinkEyes(t, 5), talk = 0;
  if (sh === 'f_hedge') {
    const up = smooth(T.about - 0.1, T.about + 0.25, t); yaw = lerp(toBush, toTable, up);
    v.root.rotation.y = yaw; if (up > 0.5) v.body('wave', t - T.about, { blend: t < T.about + 0.4 ? ['idle', t, 1 - (t - T.about) / 0.4] : null }); else v.body('idle', t);
    eyes = up > 0.5 ? 'happy' : eyes;
  } else if (sh === 'g_swan') {
    yaw = toTable; v.root.rotation.y = yaw;
    const th = smooth(T.thumb - 0.25, T.thumb + 0.05, t);
    v.body('idle', t, { blend: th > 0 ? ['cheer', 0.35 + 0.25 * th, th * 0.65, false] : null });
    // the white glove's thumbs-up on the hoof nearer the camera (ep762's approach)
    const gl = W.glove, k = clamp((th - 0.15) / 0.45); gl.visible = k > 0.01;
    { const nr = W.shearHand === 'Hand_L' ? 'R' : 'L'; W.gloveSide = nr; armUp(v, nr, 0.75 * th, 0.35); }   // the free hoof (the shears are in the other)
    if (Q.get('probe')) console.warn('glove', k.toFixed(2), JSON.stringify(boneW(v, 'Hand_L').toArray().map((x) => +(x / S).toFixed(2))), JSON.stringify(boneW(v, 'Hand_R').toArray().map((x) => +(x / S).toFixed(2))), !!bone(v, 'Hand_L'));
    if (gl.visible) { const cam = ctx.camera.position, h = boneW(v, 'Hand_' + W.gloveSide);
      const toC = cam.clone().sub(h).setY(0).normalize(); const outw = h.clone().sub(v.root.position).setY(0).normalize(); gl.position.copy(h).addScaledVector(toC, 0.1 * S).addScaledVector(outw, 0.12 * S).add(v3(0, 0.16 * S, 0)); gl.lookAt(gl.position.clone().add(toC)); gl.scale.setScalar(S * 1.3 * easeOut(k)); }
    eyes = th > 0.5 ? 'happy' : eyes;
  } else {
    v.root.rotation.y = yaw; v.body('idle', t * 0.8);
    // trimming: a little bob of the head
    headNod(v, 0.12 * Math.sin(t * 5));
  }
  v.face({ eyes, talk });
  // the hat on his head, the shears in a hoof
  const hd = boneW(v, 'Head'); W.hat.position.copy(hd).add(v3(0, W.hatDy, 0)); W.hat.rotation.set(-0.12, v.root.rotation.y, 0);
  const sn = sh === 'g_swan' ? 0 : 0.5 + 0.5 * Math.sin(t * 10);
  const hh = boneW(v, W.shearHand); W.shears.position.copy(hh).addScaledVector(fwdY(v.root.rotation.y), 0.18 * S); W.shears.rotation.set(0.3, v.root.rotation.y, 0); W.shears.snip(sn);
}
function poseTigers(t, sh) {
  const on = /^m_/.test(sh); W.house.visible = on; [W.tA, W.tB].forEach((v) => { v.root.visible = on; }); W.bibs.forEach((b) => { b.visible = on; }); if (!on) return;
  const u = (t - T.s8), z = lerp(3.5, -2.8, clamp(u / 2.6)), bob = 0.04 * S * Math.abs(Math.sin(u * 5.5));
  const hc = M(HOUSE_X, 0, z);
  W.house.position.copy(hc).add(v3(0, W.tigerTop + bob, 0)); W.house.rotation.set(0, W.houseYaw, 0.01 * Math.sin(u * 5.5));
  [[W.tA, -2.15, 2.6], [W.tB, -2.15, -2.75]].forEach(([v, dx, dz], i) => {
    v.root.position.copy(hc).add(M(dx, 0, dz)); v.root.rotation.y = Math.PI;      // walking toward -z
    v.body('walk', u * 1.1 + i * 0.37);
    armUp(v, 'L', 0.9, 0.1); armUp(v, 'R', 0.9, 0.1);
    const grunt = i === 0 ? [[T.tigers - 0.05, T.tigers + 0.25]] : [[T.tigers + 0.45, T.tigers + 0.75]];
    v.face({ eyes: 'squint', talk: talkEnvelope(t, grunt, { seed: 3 + i }) });
    const ch = boneW(v, W.chestBone); W.bibs[i].position.copy(ch).add(v3(0, -0.1 * S, 0)).addScaledVector(fwdY(v.root.rotation.y), W.bibFwd); W.bibs[i].rotation.set(0, v.root.rotation.y, 0);
  });
}
function poseDodo(t, sh) {
  const v = W.dodo; const on = sh === 'b_dock' || sh === 'b_take' || sh === 'a_door' || (sh === 'a_drop' && t < T.thunk + 0.6);
  v.root.visible = on; if (!on) return;
  if (sh === 'b_dock') {
    v.root.position.copy(Bp(12.0, 0, -1.05)); v.root.position.y = W.pierTop; v.root.rotation.y = yawTo(v.root.position, Bp(9.6, 0, 0));
    const sal = smooth(T.country - 0.2, T.country + 0.1, t);
    v.body('idle', t); armUp(v, 'R', 0.85 * sal, 0.6); v.face({ eyes: sal > 0.5 ? 'happy' : blinkEyes(t, 9), talk: talkEnvelope(t, [[T.country + 0.1, T.country + 0.4]], { seed: 9 }) });
  } else {
    // in the cockpit (b_take) / leaning out of the open door, waving (a_door)
    const pl = W.plane; const inDoor = sh !== 'b_take';
    const lp = inDoor ? v3(-0.82, 1.3, 0.5) : v3(0, 1.6, 1.9);
    v.root.position.copy(pl.localToWorld(lp)); v.root.rotation.set(0, pl.rotation.y + (inDoor ? -Math.PI / 2 : 0), 0);
    if (inDoor) { v.body('wave', t - T.door); } else v.body('idle', t);
    v.face({ eyes: 'happy', talk: inDoor ? talkEnvelope(t, [[T.door + 0.2, T.door + 0.5]], { seed: 11 }) : 0 });
  }
}

// ---- props and effects each frame ----
function planeAt(t, sh) {
  const p = W.plane; p.visible = sh === 'b_dock' || sh === 'b_take' || sh === 'a_door' || sh === 'a_drop';
  if (!p.visible) return;
  if (sh === 'b_dock' || sh === 'b_take') {
    // moored by the pier, nose +x; then the take-off run toward the sun
    const u = Math.max(0, t - T.take0), x = 13.4 + 0.5 * 30 * u * u, lift = Math.max(0, x - 24) * 0.25;
    p.position.copy(Bp(x, 0, -3.25)); p.position.y = SEAY - 0.1 * S + lift * S; p.rotation.set(0, Math.PI / 2, 0); p.rotateX(-Math.min(0.18, lift * 0.03));
    p.set({ t, rpm: t > T.take0 - 0.6 ? 60 : 0, door: 0 });
  } else {
    // over the open sea, level, 14 m above the boat, crossing its course; the door opens, the lead drops
    const d = W.planeDir, bp = boatSeaPose(T.drop).p, u = t - T.drop;
    p.position.copy(bp).addScaledVector(d, (u * 22 - 1.0) * S).add(M(0, 14, 0)).add(v3(-d.z, 0, d.x).multiplyScalar(-0.85 * S));
    p.rotation.set(0, Math.atan2(d.x, d.z), 0);
    p.set({ t, rpm: 60, door: smooth(T.door, T.door + 0.4, t) });
  }
  p.updateMatrixWorld(true);
}
function propsAt(t, sh) {
  const set = W.setOf(sh);
  W.garden.visible = set === 'garden'; W.bay.visible = set === 'bay'; W.globeG.visible = sh === 'r_globe';
  W.street.visible = set === 'garden' && /^m_/.test(sh);
  W.seaM.visible = sh !== 'r_globe';
  W.skyDay.visible = set === 'garden' || set === 'bay'; const storm = W.isStorm(sh); W.skySea.visible = set === 'sea' && sh !== 'r_globe' && !storm; W.skyStorm.visible = set === 'sea' && storm;
  setBoat(t, sh); planeAt(t, sh);
  W.fount.update(t);
  // the bouquet: offered (flashback), on the lawn by his chair, over his shoulder (the pier), in the boat's bow
  W.bq.visible = false;
  const wilt = t > T.s16 - 0.3 ? 0.85 : 0; W.bq.set({ wilt });
  if (set === 'garden' && /^f_/.test(sh) && !['f_est', 'f_offer', 'f_write'].includes(sh)) { W.bq.visible = true; W.bq.position.copy(W.bqLawn.p); W.bq.quaternion.copy(W.bqLawn.q); W.bq.scale.setScalar(S * 1.2); }
  if (W.boat.visible && sh !== 'b_dock') { W.bq.visible = true; W.bq.position.copy(boatL(0, 0.62, 1.12)); W.bq.quaternion.copy(W.boat.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0, 0))); W.bq.scale.setScalar(S * BS * 1.05); }
  // the snack bag lies in the stern once he is in the boat
  if (W.boat.visible && t > T.thunk) { W.snackB.visible = true; W.snackB.position.copy(boatL(0.15, FLOOR_N, -1.15)); W.snackB.quaternion.copy(W.boat.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.2, 0.4, 0))); }
  else W.snackB.visible = false;
  W.swan.set({ swan: t > T.s16 - 0.3 ? 1 : 0 });
  // the card in the flashback: on the table while she writes, then passed over
  if (sh === 'f_write') { W.card1.visible = true; W.card1.position.copy(WRITE_P); W.card1.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); W.card1.set({ open: 1 }); }
  // chair B slides out a little for the shuffle (the scrape)
  const pull = smooth(T.shufUp + 0.1, T.shufUp + 0.45, t) * (1 - smooth(T.shufAt, T.shufSit, t));
  W.chairs.B.position.copy(CH.B.p).add(M(0, 0, 0.18 * pull));
  // the fountain's water heaves when the boat lands
  const sp = t - T.land; W.fount.water.position.y = FOUNT.water + (sp > 0 ? 0.06 * Math.exp(-sp * 3) * Math.sin(sp * 16) : 0);
  // the sea: island / wake uniforms put round the boat (a foam collar, the wake); the shockwave ring in the climax
  const su = W.seaM.u; su.uIsl.value.set(0, 0, -1e6); su.uWake.value = 0; su.uRing.value = -1;
  if (set === 'sea' && W.boat.visible) {
    if (t < T.ant) { su.uIsl.value.copy(W.boat.position); su.uIslR.value = 0.62 * S * BS; su.uWake.value = 0.8; su.uVel.value.set(Math.sin(W.boat.rotation.y), Math.cos(W.boat.rotation.y)); }
    if (sh === 'c_top' || sh === 'r_hard') { su.uIsl.value.copy(W.CC); su.uIslR.value = 9 * S; su.uWake.value = 0; }
    if (t > T.beam) { su.uRing.value = (t - T.beam) * 140; su.uRingC.value.copy(W.CC); }
  }
  const seaPal = set === 'sea' ? W.seaPal.sea : W.seaPal.day; for (const [k, c] of Object.entries(seaPal)) su[k].value.copy(c);
  su.uSun.value.copy(set === 'sea' ? ENV_SEA.sunDir : SUNL);
}
// fish leaping round the boat: arcs from t, seeded; the two with a part
function fishAt(t, sh) {
  const on = sh === 'r_fish' || sh === 'r_rose' || sh === 'r_stare';
  W.school.visible = on; W.roseF.visible = false; W.winkF.visible = false; W.heroP = null;
  if (!on) return [];
  const list = [], spl = [], bp = W.boat.position, hy = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < 70; i++) {
    const t0 = T.s12 + 0.05 + hy(i) * 4.6, dur = 0.7 + 0.5 * hy(i + 7), u = (t - t0) / dur;
    const a = hy(i + 3) * Math.PI * 2, r = (2.4 + 9 * hy(i + 5)) * S, dir = a + 1.2 + hy(i + 9), L = (1.2 + 1.6 * hy(i + 11)) * S, h = (0.7 + 1.5 * hy(i + 13)) * S;
    const p0 = bp.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)); p0.y = SEAY;
    const fw = v3(Math.cos(dir), 0, Math.sin(dir));
    if (u > -0.05 && u < 0.05) spl.push({ t0, pos: p0.clone(), vel: v3(0, 1.5 * S, 0), size: 1.2 * S, grow: 1.5, dur: 0.5, color: '#f4fbff', alpha: 0.8 });
    if (u > 0.95 && u < 1.05) spl.push({ t0: t0 + dur, pos: p0.clone().addScaledVector(fw, L), vel: v3(0, 1.2 * S, 0), size: 1.0 * S, grow: 1.5, dur: 0.45, color: '#f4fbff', alpha: 0.8 });
    if (u < 0 || u > 1) { list.push(null); continue; }
    const p = p0.clone().addScaledVector(fw, L * u); p.y = SEAY + 4 * h * u * (1 - u);
    const vy = 4 * h * (1 - 2 * u) / L;
    list.push({ p, yaw: Math.atan2(fw.x, fw.z), pitch: -Math.atan(vy), roll: Math.sin(u * 7 + i) * 0.3, s: 1.3 + 0.6 * hy(i + 17) });
  }
  W.school.set(list);
  // the rose fish and the winking fish: slow, close, toward the camera
  if (sh === 'r_rose' || sh === 'r_stare') {
    const cam = ctx.camera.position;
    for (const [f, t0, off] of [[W.roseF, T.fish1 - 0.6, -0.9], [W.winkF, T.fish1 + 0.1, 1.0]]) {
      const u = clamp((t - t0) / 1.7); if (u <= 0 || u >= 1) continue; f.visible = true;
      const side = v3(Math.cos(W.boat.rotation.y), 0, -Math.sin(W.boat.rotation.y)), fz = off < 0 ? 2.3 : 0.3;
      const p0 = bp.clone().addScaledVector(side, (off < 0 ? 1.8 : 2.5) * S).addScaledVector(fwdY(W.boat.rotation.y), fz * S); p0.y = SEAY;
      const p = p0.clone().addScaledVector(fwdY(W.boat.rotation.y), (off < 0 ? -1 : 1) * 0.9 * S * u); p.y = SEAY + 1.5 * S * 4 * u * (1 - u);
      f.position.copy(p); const toC = cam.clone().sub(p).setY(0).normalize(); f.rotation.set(0, Math.atan2(toC.x, toC.z) + 0.5 * off, 0); f.rotateX(-0.6 * (1 - 2 * u));
      f.scale.setScalar(S * 1.9); if (f === W.winkF) f.set({ wink: smooth(0.45, 0.55, u) * (1 - smooth(0.78, 0.88, u)) }); W.heroP = p.clone();
    }
  }
  return spl;
}
// the globe: the boat, the wake he has rowed, the course ahead round the planet back to the coast
function globeAt(t, sh) {
  if (sh !== 'r_globe') return;
  const g = W.globe, R = g.R; g.u.uT.value = t;
  g.rotation.y = 0.05 * (t - T.s14);
  const dl = W.gLand, ax = W.gAxis;
  const pt = (phi, lift = 1.004) => dl.clone().applyAxisAngle(ax, phi).multiplyScalar(R * lift).applyEuler(g.rotation).add(g.position);
  const phB = 0.62, grow = smooth(T.but - 0.15, T.round + 0.15, t), N = W.dots.count, M4 = new THREE.Matrix4(), Sx = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const phi = (i / (N - 1)) * Math.PI * 2;
    const past = phi <= phB, ahead = phi > phB && (phi - phB) / (Math.PI * 2 - phB) <= grow;
    const show = (past || ahead) && i % 2 === 0;
    Sx.setScalar(show ? R * (past ? 0.0075 : 0.0055) : 0);
    M4.compose(pt(phi), new THREE.Quaternion(), Sx); W.dots.setMatrixAt(i, M4);
  }
  W.dots.instanceMatrix.needsUpdate = true;
  W.gBoat.position.copy(pt(phB, 1.01)); W.gBoat.scale.setScalar(R * 0.02);
  W.gPin.position.copy(pt(0.0, 1.0)); W.gPin.lookAt(g.position); W.gPin.rotateX(-Math.PI / 2); W.gPin.scale.setScalar(R * 0.05 * (0.8 + 0.4 * smooth(T.round - 0.1, T.round + 0.2, t)));
}
// ---- puffs: splashes, spray ----
function puffs(t, sh, extra) {
  const L = extra.slice();
  const set = W.setOf(sh);
  if (set === 'sea' && W.boat.visible && t > T.row0 - 0.2 && t < T.ant) {
    // the racket splashes at each catch (1.15 strokes a second)
    const rate = sh === 'r_hard' || sh === 'c_top' ? 1.9 : 1.15;
    for (let k = Math.floor(t * rate) - 2; k <= Math.floor(t * rate); k++) { const t0 = (k + 0.3) / rate; if (t - t0 < 0 || t - t0 > 0.6) continue;
      for (const s of [-1, 1]) L.push({ t0, pos: boatL(s * 0.95, 0.0, 0.25), vel: v3(0, 0.9 * S, 0), size: 0.55 * S, grow: 1.6, dur: 0.55, color: '#f2f9ff', alpha: 0.75 }); }
  }
  if (sh === 'a_drop' && t > T.thunk) for (let i = 0; i < 6; i++) L.push({ t0: T.thunk, pos: boatL((i - 2.5) * 0.3, 0.1, 0), vel: v3((i - 2.5) * 0.6 * S, 2.2 * S, 0), size: 0.8 * S, grow: 1.8, dur: 0.8, color: '#f4fbff', alpha: 0.85 });
  if (/^c_/.test(sh) && t > T.plunge) {
    for (let i = 0; i < 26; i++) { const a = i * 0.97, t0 = T.beam - 0.05 + (i % 6) * 0.07; L.push({ t0, pos: W.CC.clone().add(v3(Math.cos(a) * 3 * S, SEAY + 1, Math.sin(a) * 3 * S)), vel: v3(Math.cos(a) * 9 * S, (6 + (i % 4) * 3) * S, Math.sin(a) * 9 * S), size: 2.6 * S, grow: 2.2, dur: 1.4, color: '#eef8ff', alpha: 0.85 }); }
  }
  if (sh === 'c_arc') for (let i = 0; i < 12; i++) { const t0 = T.arc + i * 0.06; const st = boatSeaPose(t0); L.push({ t0, pos: st.p.clone(), vel: v3(0, -1 * S, 0), size: 1.2 * S, grow: 1.6, dur: 0.6, color: '#f4fbff', alpha: 0.7 }); }
  if (set === 'garden' && t > T.land - 0.05) {
    // the landing splash in the fountain: a crown of spray, then drips off the lead
    for (let i = 0; i < 30; i++) { const a = i * 0.7, t0 = T.land + (i % 5) * 0.03; L.push({ t0, pos: BCF.clone().add(v3(Math.cos(a) * 1.2 * S, WATER_Y, Math.sin(a) * 1.2 * S)), vel: v3(Math.cos(a) * 3.5 * S, (3 + (i % 4)) * S, Math.sin(a) * 3.5 * S), size: 1.3 * S, grow: 2.0, dur: 1.2, color: '#f2f9ff', alpha: 0.85 }); }
    if (W.lead.root.visible && t < T.s17) for (let k = 0; k < 10; k++) { const t0 = T.land + 0.6 + k * 0.17; const hp = H(W.lead); L.push({ t0, pos: hp.clone().add(v3(((k * 7) % 5 - 2) * 0.12 * S, -0.3 * S, ((k * 3) % 5 - 2) * 0.1 * S)), vel: v3(0, -2.2 * S, 0), size: 0.09 * S, grow: 0.4, dur: 0.5, color: '#bfe6ff', alpha: 0.9 }); }
  }
  if (sh === 'g_out') for (let k = 0; k < 14; k++) { const t0 = T.spin1 + 0.4 + k * 0.17; if (t0 > t) continue; const st = boatFountainPose(t0); L.push({ t0, pos: st.p.clone().add(v3(0, 0.1 * S, 0)), vel: v3(0, 0.5 * S, 0), size: 0.7 * S, grow: 1.4, dur: 0.9, color: '#9bc77a', alpha: 0.6 }); }
  W.smoke.set(t, L);
}
// ---- colour vs monochrome ----
function colourAt(t, sh) {
  if (/^(f_|m_)/.test(sh)) return W.cm.set({ mono: 1, contrast: 1.15, only: [W.bq, W.card1], keepSat: 1.3 });
  if (sh === 'b_dock') { const r = easeOut(clamp((t - T.burst) / 0.5)) * 1.6; if (r < 1.6) return W.cm.set({ mono: 1, contrast: 1.15, keepAmt: 0, burst: { at: W.bq.position.clone().add(M(0, 0.4, 0)), r, soft: 0.1, ring: 0.8, ringColour: '#fff2c4' } }); }
  return W.cm.set({ mono: 0 });
}
// ---- the whirlpool, the lightning, the beam ----
function climaxAt(t, sh) {
  const V = W.vfx, on = /^c_/.test(sh) || sh === 'c_top';
  V.group.visible = on; W.bolts.forEach((b) => { b.mesh.visible = false; });
  if (!on) return 0;
  V.vortex.position.copy(W.CC); V.vortex.position.y = SEAY + 0.12;
  const vu = V.vortex.material.uniforms; vu.uTime.value = t;
  const open = K.easeOutCubic(K.remap(t, T.ant - 0.3, T.lip)), shut = K.remap(t, T.beam + 0.2, T.arc + 0.3);
  vu.uOpacity.value = Math.min(1, open * 1.1) * (1 - shut); vu.uDissolve.value = shut * 0.9;
  V.vortex.scale.setScalar(0.35 + 0.75 * open);
  V.vortex.rotation.y = -t * 1.4;
  // lightning: forks round the storm bank (behind the whirlpool from the anticipation shot), flickering
  let flash = 0;
  if (t > T.ant && t < T.plunge + 0.1) W.bolts.forEach((b, j) => {
    const per = 0.42 + j * 0.13, ph = ((t - T.ant + j * 0.21) % per) / per, live = ph < 0.22;
    if (!live) return; const seed = Math.floor((t - T.ant + j * 0.21) / per) * 7 + j;
    const a = W.stormYaw + (j - 1) * 0.35 + 0.2 * Math.sin(seed), far = 170 * S;
    const top = W.CC.clone().add(v3(Math.sin(a) * far, 55 * S, -Math.cos(a) * far)), bot = top.clone().add(v3(8 * S * Math.sin(seed * 1.7), -55 * S - SEAY, 6 * S));
    b.mesh.visible = true; b.update(top, bot, { cameraPos: ctx.camera.position, seed, jitter: 0.6, widthStart: 1.6 * S, widthEnd: 0.5 * S }); flash = Math.max(flash, 1 - ph / 0.22);
  });
  // the helix beam of water: from the whirlpool's eye straight up, the boat riding it
  const grow = K.easeOutExpo(K.remap(t, T.beam - 0.08, T.beam + 0.25)), fade = 1 - K.remap(t, T.arc + 0.2, T.arcEnd);
  const base = W.CC.clone(); base.y = SEAY - 0.5; const top = base.clone().add(v3(0, 90 * S, 0));
  V.beams.forEach((b, i) => {
    b.visible = t > T.beam - 0.08 && fade > 0 && sh !== 'c_arc'; if (!b.visible) return;   // the chase beside the flying boat would sit inside the column
    b.position.copy(base); b.lookAt(top); b.rotateZ(i * 2.1 + t * 7 * (i === 3 ? 0 : 1)); b.scale.set(1, 1, Math.max(1e-3, 90 * S * grow));
    const u = b.material.uniforms; u.uTime.value = t + i; u.uOpacity.value = fade * (i === 3 ? 0.85 : 1);
  });
  return flash;
}

// ---- shots ----
const ang = (yaw, d) => v3(Math.sin(yaw) * d, 0, Math.cos(yaw) * d);
function onFace(c, off, d, dy = -0.15, lookDy = -0.3, fov = 50, q = QS) { const h = H(c, q), y = c.root.rotation.y + off; return { pos: h.clone().add(ang(y, d * S)).add(v3(0, dy * S, 0)), look: h.clone().add(v3(0, lookDy * S, 0)), fov }; }
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => (typeof t0 === 'function' ? t0() : t0), f, t1: () => 0 });
  const bw = (x, y, z) => boatL(x, y, z);
  const byaw = () => W.boat.rotation.y;
  const rel = (fwd, side, up) => { const y = byaw(); return W.boat.position.clone().add(v3(Math.sin(y) * fwd * S + Math.cos(y) * side * S, up * S, Math.cos(y) * fwd * S - Math.sin(y) * side * S)); };
  // ---- the open sea: frame 0
  add('o_wide', 0, (u) => { const L = dirOf(deg(+(Q.get('o0yaw') || 2)), 0).setY(0).normalize(), b = W.boat.position; return { pos: b.clone().addScaledVector(L, -(18 - 1.5 * u) * S).add(M(0, 4.2, 0)), look: b.clone().add(M(0, 3.1, 0)), fov: 52 }; });
  add('o_row', 1.3, (u) => ({ pos: rel(4.3 - 0.3 * u, 2.3, 1.55), look: rel(0.1, 0, 1.0), fov: 50 }));
  // ---- the flashback (mono; the bouquet and the card in colour)
  add('f_est', () => T.s1 - 0.08, (u) => ({ pos: M(4.6 - 0.4 * u, 1.75, 4.8 - 0.3 * u), look: M(-0.9, 0.8, -0.2), fov: 58 }));
  add('f_offer', () => T.asked - 0.1, (u) => ({ pos: M(1.2, 1.45, 4.3 - 0.25 * u), look: M(0.1, 1.15, 0.2), fov: 54 }));
  add('f_write', () => T.s2 - 0.03, (u) => ({ pos: M(0.35, 1.45, -2.6 + 0.15 * u), look: M(-0.45, 0.9, 0.05), fov: 50 }));
  add('f_hand', () => T.hand - 0.55, (u) => ({ pos: M(0.1, 1.25, 2.3 - 0.1 * u), look: M(0.0, 0.95, 0.0), fov: 50 }));
  add('f_card1', () => T.card - 0.18, (u) => W.overCard(W.lead, W.card1, u));
  add('f_pause', () => T.s3 - 0.05, (u) => onFace(W.lead, -0.35, 2.4 - 0.15 * u, -0.05, -0.32, 50));
  add('f_hedge', () => T.about - 0.08, (u) => ({ pos: M(1.6, 1.25, 1.6), look: M(-6.2 + 0.4 * u, 1.05, -1.9), fov: 40 }));
  add('f_read', () => T.calm + 0.05, (u) => onFace(W.lead, 0.3, 1.7 - 0.1 * u, -0.1, -0.35, 46));
  add('f_two', () => T.s5 - 0.05, (u) => ({ pos: M(2.1, 1.65, 1.5 - 0.1 * u), look: M(-0.5, 0.95, -0.15), fov: 50 }));
  add('f_sip', () => T.move1 - 0.35, (u) => onFace(W.girl, 0.85, 2.1 - 0.12 * u, -0.05, -0.3, 48));
  add('f_nod', () => T.mistake - 0.55, (u) => onFace(W.lead, -0.25, 2.0 - 0.12 * u, -0.05, -0.32, 48));
  add('f_shuffle', () => T.s6 - 0.05, (u) => ({ pos: M(2.9, 1.6, 3.4), look: M(0.25, 0.75, 0.35), fov: 54 }));
  add('f_still', () => T.s7 - 0.05, (u) => ({ pos: M(-0.1, 1.25, 2.95 - 0.12 * u), look: M(-0.4, 0.95, 0.35), fov: 52 }));
  // ---- the house, carried down the street
  add('m_wide', () => T.s8 - 0.05, (u) => ({ pos: M(6.5, 1.0, 13.5 - 0.6 * u), look: M(HOUSE_X, 2.6, 0.8), fov: 60 }));
  add('m_win', () => T.tigers - 0.3, (u) => { const d = W.houseDoor(); return { pos: d.p.clone().add(M(-4.6, 0.6, 2.2 - 0.3 * u)), look: d.p.clone().add(M(0, 0.2, -0.6)), fov: 56 }; });
  // ---- the bay (colour returns)
  add('b_dock', () => T.s9 - 0.03, (u) => ({ pos: Bp(3.0 + 1.5 * u, 2.0, 9.4), look: Bp(8.0 + 1.2 * u, 1.3, -1.0), fov: 58 }));
  add('b_take', () => T.snacks + 0.02, (u) => { const p = W.plane.position; return { pos: Bp(22, 0.9, 11), look: p.clone().add(M(2, 1.2, 0)), fov: 56 }; });
  // ---- the drop
  add('a_door', () => T.s10 - 0.03, (u) => { const p = W.plane.position, dd = v3(-W.planeDir.z, 0, W.planeDir.x); return { pos: p.clone().addScaledVector(dd, 19 * S).add(M(0, 2.5, 0)).addScaledVector(W.planeDir, 3 * S), look: p.clone().addScaledVector(dd, -1.2 * S).add(M(0, 0.6, 0)), fov: 50 }; });
  add('a_drop', () => T.drop - 0.12, (u) => ({ pos: W.boat.position.clone().add(M(-5.5, 6.5, 6.5)), look: W.boat.position.clone().add(M(0, 5.5 * (1 - smooth(0, 0.75, u)), 0)), fov: 58 }));
  // ---- the boat
  add('r_stern', () => T.s11 - 0.03, (u) => { const k = easeInOut(smooth(0.45, 1, u)); return { pos: bw(0.12 + 0.3 * k, 0.62 + 0.9 * k, -3.3 - 0.4 * k), look: bw(0, 0.43 + 0.6 * k, -1.8 + 1.4 * k), fov: 44 }; });
  add('r_pick', () => T.boat - 0.9, (u) => ({ pos: rel(1.6, 3.0, 1.3), look: rel(-0.05, 0, 0.6), fov: 52 }));
  add('r_fish', () => T.s12 - 0.03, (u) => ({ pos: rel(9 - u, 6.5, 3.4), look: rel(-0.5, 0, 0.4), fov: 60 }));
  add('r_rose', () => T.fish1 - 0.15, (u) => ({ pos: rel(1.2, 6.4 - 0.3 * u, 1.0), look: rel(1.3, 2.0, 1.1), fov: 52 }));
  add('r_stare', () => T.s13 - 0.03, (u) => ({ pos: rel(3.2, -1.2, 1.5), look: rel(0.1, 0, 1.1), fov: 48 }));
  add('r_rise', () => T.s14 - 0.03, (u) => { const k = easeInOut(u); return { pos: rel(-2 - 6 * k, 0.6 + 2 * k, 3 + 140 * k * k), look: rel(0, 0, 0.5 - 40 * k * k), fov: 50 + 12 * k }; });
  add('r_globe', () => T.but - 0.18, (u) => { const g = W.globe.position, R = W.globe.R; const d = W.gCam; return { pos: g.clone().addScaledVector(d, R * (2.35 - 0.1 * u)), look: g.clone().add(v3(0, -R * 0.12, 0)), fov: 50 }; });
  add('r_hard', () => T.s15 - 0.03, (u) => ({ pos: rel(3.0 - 0.3 * u, -1.9, 1.5), look: rel(0.1, 0, 1.15), fov: 50 }));
  add('c_top', () => T.circle - 0.55, (u) => ({ pos: W.CC.clone().add(M(0.1, 34 + 6 * u, 0.1)), look: W.CC.clone(), fov: 60 }));
  // ---- the climax (silent)
  add('c_ant', () => T.ant, (u) => { const c = W.CC.clone(), st = W.stormDir; return { pos: c.clone().addScaledVector(st, -26 * S).add(M(0, 7.5 - 1.5 * u, 0)), look: c.clone().addScaledVector(st, 6 * S).add(M(0, 1.5, 0)), fov: 62 }; });
  add('c_lip', () => T.lip, (u) => ({ pos: rel(3.6, 2.6, 0.9), look: rel(0, 0, 0.9), fov: 50 }));
  add('c_plunge', () => T.plunge, (u) => { const c = W.CC.clone(); return { pos: c.clone().add(M(9, 6, 9)), look: W.boat.position.clone(), fov: 56 }; });
  add('c_beam', () => T.beam, (u, t) => { const c = W.CC.clone(), st = W.stormDir; const k = easeInOut(clamp((t - T.beam) / 0.7)); return { pos: c.clone().addScaledVector(st, -30 * S).add(M(0, 3, 0)), look: c.clone().add(M(0, lerp(6, 40, k), 0)), fov: 70 }; });
  add('c_arc', () => T.arc, (u) => { const b = W.boat.position, sd = v3(-W.COAST.z, 0, W.COAST.x); return { pos: b.clone().addScaledVector(W.COAST, (2.0 - 0.8 * u) * S).addScaledVector(sd, 5.5 * S).add(M(0, -2.6, 0)), look: b.clone().add(M(0, 1.2, 0)), fov: 56 }; });   // from below: only sky behind (the sea's far fog ring reads as an arc from up here)   // chasing the flying boat, ahead of it
  // ---- the fountain
  add('g_land', () => T.s16 - 0.03, (u) => ({ pos: M(3.4 - 0.2 * u, 1.65, 3.6), look: M(-2.6, 1.6 - 0.5 * u, 0.2), fov: 60 }));
  add('g_soaked', () => T.land + 0.85, (u) => { const s = BCF.clone(); return { pos: s.clone().addScaledVector(FDIR, 3.2 * S).addScaledVector(FTAN, 1.6 * S).add(M(0, 1.55, 0)), look: s.clone().add(M(0, 0.95, 0)), fov: 50 }; });
  add('g_turn', () => T.turnG - 0.05, (u) => { const h = H(W.girl); return { pos: M(-2.15, 1.25, 1.75 - 0.1 * u), look: h.clone().add(M(0, -0.12, 0)), fov: 48 }; });
  add('g_card2', () => T.s17 - 0.03, (u) => { const m = W.card2MeetP.clone(); m.y = 0; return { pos: m.clone().addScaledVector(FTAN, (4.0 - 0.2 * u) * S).addScaledVector(W.card2Axis, -0.3 * S).add(M(0, 1.45, 0)), look: m.clone().add(M(0, 0.95, 0)), fov: 52 }; });
  add('g_card2i', () => T.got2 + 0.15, (u) => W.overCard(W.lead, W.card2, u));
  add('g_swan', () => T.s18 - 0.03, (u) => ({ pos: M(-3.5 - 0.25 * u, 1.45, 0.95 - 0.2 * u), look: M(-8.25, 1.05, -2.9), fov: 48 }));
  add('g_nod', () => T.amazing + 0.95, (u) => onFace(W.lead, 0.9, 2.3 - 0.1 * u, -0.05, -0.35, 48));
  add('g_turnb', () => T.s19 - 0.05, (u) => ({ pos: M(-1.2, 2.6, 4.6), look: M(-3.9, 0.6, 0.0), fov: 56 }));
  add('g_out', () => T.spin1 + 0.05, (u) => ({ pos: M(0.6 - 0.6 * u, 2.2, 6.2), look: M(-5.8 - 2.5 * u, 0.8, 0.2), fov: 56 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function probe(t, sh) { if (!Q.get('probe')) return; const f = (v) => v ? `(${(v.x / S).toFixed(2)},${(v.y / S).toFixed(2)},${(v.z / S).toFixed(2)})` : '-'; console.warn(`probe t=${t} ${sh} lead ${f(W.lead.root.position)} girl ${f(W.girl.root.position)} boat ${W.boat.visible} ${f(W.boat.position)} yaw ${W.boat.rotation.y.toFixed(2)} plane ${f(W.plane.position)} cam ${f(ctx.camera.position)} card2 ${f(W.card2.position)} meet ${f(W.card2Meet)} leadH ${f(hand(W.lead, 0))}/${f(hand(W.lead, 1))}`); }
// clipping probe (?clipchk=1, tools/ep767/clip.sh; ep762 / ep763's pattern): every visible character's vertices against the solid
// things they touch: the table top, the fountain's basin wall, the boat's hull (inside its footprint: below the floor; outside it
// below the gunwale), the house's floor (the tigers' heads), the ground. Prints the worst depth (metres) per character and obstacle.
function clipCheck(t, sh) {
  const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const who = [['lead', W.lead.root], ['girl', W.girl.root], ['horse', W.horse.root], ['tigerA', W.tA.root], ['tigerB', W.tB.root], ['dodo', W.dodo.root]].filter(([, r]) => vis(r));
  const p = v3(), out = [], inv = new THREE.Matrix4();
  const garden = W.setOf(sh) === 'garden' && !/^m_/.test(sh);
  if (W.boat.visible) inv.copy(W.boat.matrixWorld).invert();
  const houseInv = W.house.visible ? new THREE.Matrix4().copy(W.house.matrixWorld).invert() : null;
  for (const [id, root] of who) {
    const worst = {}, hit = (k, d, at) => { if (!worst[k] || d > worst[k][0]) worst[k] = [d, at]; };
    root.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO || (o.material.transparent && o.material.depthWrite === false)) return;
      const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); const nm = o.name || o.parent.name || o.parent.type;
        if (garden) {
          const r = Math.hypot(p.x, p.z) / S, y = p.y / S;
          if (r < 0.40 && y > TABLE_TOP - 0.04 && y < TABLE_TOP - 0.005) hit('table', Math.min(0.4 - r, y - (TABLE_TOP - 0.04)), nm);
          const rf = Math.hypot(p.x - FC.x, p.z - FC.z) / S; if (rf > FOUNT.rIn + 0.01 && rf < FOUNT.rOut + 0.04 && y < FOUNT.rim - 0.01) hit('fountainWall', Math.min(rf - FOUNT.rIn, FOUNT.rOut + 0.05 - rf, FOUNT.rim - y), nm);
          if (y < -0.03 && id !== 'lead') hit('ground', -y, nm);
        }
        if (W.boat.visible && id === 'lead') { const q = p.clone().applyMatrix4(inv).multiplyScalar(1 / (S * BS));   // boat-native metres
          if (Math.abs(q.z) < 1.5 && Math.abs(q.x) < 0.62 && q.y < FLOOR_N - 0.01 && q.y > -0.2) hit('boatFloor', FLOOR_N - q.y, nm);
          if (Math.abs(q.z) < 1.2 && Math.abs(q.x) > 0.66 && Math.abs(q.x) < 0.76 && q.y < 0.55 && q.y > 0.05) hit('boatSide', 0.76 - Math.abs(q.x), nm);
          if (Math.abs(q.z - THWART.z) < 0.12 && Math.abs(q.x) < 0.55 && q.y < THWART.top - 0.015 && q.y > THWART.top - 0.06) hit('thwart', THWART.top - q.y, nm); }
        if (houseInv && /^tiger/.test(id)) { const q = p.clone().applyMatrix4(houseInv).multiplyScalar(1 / S); if (q.y > 0.02 && Math.abs(q.x) < 2.8 && Math.abs(q.z) < 3.8) hit('houseFloor', q.y, nm); }
      } });
    Object.entries(worst).forEach(([k, [d, mn]]) => out.push(`${id}/${k}:${d.toFixed(2)}(${mn})`));
  }
  console.warn('CLIP', t.toFixed(2), sh, out.length ? out.join(' ') : 'none');
}
function renderAt(t) {
  const sh0 = shotAt(W.shots, t).name, set = W.setOf(sh0);
  applyEnv(ctx, sh0 === 'r_globe' ? ENV_SPACE : set === 'sea' ? (W.isStorm(sh0) ? ENV_STORM : ENV_SEA) : ENV);
  propsAt(t, sh0);
  // the poses (characters read the boat and the plane), then the card hand-off point
  W.card2Meet = W.card2MeetP.clone();
  poseGirl(t, sh0); poseLead(t, sh0); poseGirl(t, sh0); poseLead(t, sh0);
  poseHorse(t, sh0); poseTigers(t, sh0); poseDodo(t, sh0);
  if (sh0 === 'f_hand' && t < T.handGot) { W.card1.visible = true; W.card1.position.copy(W.card1Pos || WRITE_P); W.card1.rotation.set(-0.6, Math.PI / 2, 0); W.card1.set({ open: 0.35 }); }
  if (sh0 === 'g_card2' || (sh0 === 'g_card2i' && t < T.got2)) {
    if (t < T.got2 && W.card2Pos) { W.card2.visible = true; W.card2.position.copy(W.card2Pos); W.card2.lookAt(H(W.girl)); W.card2.set({ open: 0.9 }); }
  }
  W.scene.updateMatrixWorld(true);
  probe(t, sh0); if (Q.get('clipchk')) clipCheck(t, sh0);
  let sh = shotAt(W.shots, t);
  { const al = Q.get('alt'); if (al) { const a = (+al) * Math.PI / 180, d = sh.pos.clone().sub(sh.look); const c = Math.cos(a), sn = Math.sin(a); sh = { ...sh, pos: sh.look.clone().add(v3(d.x * c - d.z * sn, d.y + (+(Q.get('altY') || 0)) * S, d.x * sn + d.z * c)), fov: sh.fov + (+(Q.get('altF') || 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  if (W.dome) W.dome.visible = W.dome.position.distanceTo(ctx.camera.position) < 1500;   // the stage's sky sphere (r ~530 m round the origin): out at sea the camera is outside it (a blue ball); the sky ring is the sky there
  if (Q.get('vis')) { const cp = ctx.camera.position; W.scene.children.forEach((o, i) => { if (!o.visible) return; const bb = new THREE.Box3().setFromObject(o); if (bb.isEmpty()) return; const d = bb.distanceToPoint(cp) / S; if (d < 40 || Math.max(...bb.getSize(v3()).toArray()) > 30 * S) console.warn('VIS', i, o.type, o.geometry ? o.geometry.type : '', o.material ? o.material.type : '', JSON.stringify(o.position.toArray().map((x) => Math.round(x))), o.name || '', (o.userData && o.userData.tag) || '', d.toFixed(1), bb.getSize(v3()).divideScalar(S).toArray().map((x) => x.toFixed(1)).join(',')); }); }
  // the camera-dependent bits: the lead's eye line to the camera, the glove, the fish turned to the camera
  if (['m_win', 'm_wide', 'f_still', 'r_stern'].includes(sh.name)) poseLead(t, sh.name);
  if (sh.name === 'g_swan') poseHorse(t, sh.name);
  const spl = fishAt(t, sh.name);
  globeAt(t, sh.name);
  puffs(t, sh.name, spl);
  const bolt = climaxAt(t, sh.name);
  colourAt(t, sh.name);
  W.sparkG.visible = sh.name === 'c_arc' || sh.name === 'c_beam'; if (W.sparkG.visible) { W.sparkG.position.copy(W.boat.position); W.sparkG.update?.(t); }
  // optical post: the shockwave and heat haze at the beam; the inverted-ink impact frame at the plunge (actionfx)
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  if (sh.name === 'c_beam' || sh.name === 'c_plunge') { K.setImpactTargetWorldPos(im, W.CC.clone().add(v3(0, SEAY, 0)), ctx.camera); const sw = K.remap(t, T.beam, T.beam + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.06 * (1 - sw) : 0; u.uHeatHaze.value = 0.35 * K.pulseEnvelope(t, T.beam - 0.2, T.beam, T.beam + 0.6, T.arc); }
  if (sh.name === 'c_ant' || sh.name === 'c_lip') u.uHeatHaze.value = 0.18 * smooth(T.ant, T.lip, t);
  const impact = t >= T.plunge && t < T.plunge + 3 / 60 ? 1 : 0;
  W.afx.set(t, { impact, focus: impact ? 1 : (sh.name === 'c_beam' ? 0.5 * (1 - K.remap(t, T.beam, T.beam + 0.5)) : 0), cx: 0.5, cy: 0.55 });
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.thunk, 0.35, 0.7), sk(T.beam, 0.9, 1.3), sk(T.land, 0.5, 1.0), sh.name === 'c_ant' ? 0.18 : 0, sh.name === 'c_lip' ? 0.3 : 0);
  const flash = Math.max(bolt * 0.25, t > T.beam && t < T.beam + 0.16 ? 0.3 * (1 - (t - T.beam) / 0.16) : 0);
  frame(ctx, t, sh, { steady: t < 3.3 || !['c_ant', 'c_lip', 'c_beam', 'a_drop', 'g_land'].includes(sh.name), shake, flash, flashColor: '#e9f7ff', shadowSpan: set === 'sea' ? 60 : 50 });
  return sh.name;
}

// the crush's navy pleated skirt (ep765's plaidBottoms approach): the avatar export leaves out the layered skirt, so the upper
// legs' texture is skin below a thin navy hem; its skin-coloured pixels are repainted as navy pleats (this episode only)
async function skirtLegs(g) {
  const done = new Map();
  const pleat = (x) => { const u = ((x % 16) + 16) % 16; return u < 1 ? [18, 22, 36] : u < 8 ? [36, 42, 66] : [30, 35, 56]; };
  const paint = async (tex) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    if (!/t_(LeftUpperLeg|RightUpperLeg)\.jpg/.test(src)) return null;
    if (done.has(src)) return done.get(src);
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
    const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2];
      if (r > 170 && r - b > 30 && r - gg > 12 && gg - b > 8) { const c = pleat((i / 4) % cv.width); a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; }
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY;
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; g.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  let n = 0; for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; n++; } }
  console.warn('skirt on ' + n + ' meshes');
}

// ---- setup ----
export async function setup() {
  ctx = await initStage('ep767', { look: 'pro', avatars: [LEAD, CRUSH] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .pink{color:#ff9ed2}'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'bored', 'blink', 'lookleft', 'lookright', 'angry', 'grin']);
  await loadVillagers(['colton', 'rolf', 'bianca', 'wilbur']);
  const PFS = ['rowing-dinghy-022673', 'painted-taverna-chair-f4e97e', 'two-story-house-40f6dc', 'pier-deck-section-7047d7'];
  await loadPF(PFS);
  // ---- the garden
  W.garden = new THREE.Group(); scene.add(W.garden);
  { const grass = canvasTex(512, 512, (x, Wd, Hh) => { x.fillStyle = '#5f9a45'; x.fillRect(0, 0, Wd, Hh); for (let i = 0; i < 5200; i++) { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 47.3) * 23421.6; x.fillStyle = i % 3 ? 'rgba(150,200,95,0.22)' : 'rgba(35,85,35,0.22)'; x.fillRect((a - Math.floor(a)) * Wd, (b - Math.floor(b)) * Hh, 2, 7); } });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(60, 60);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(76 * S, 90 * S), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.copy(M(22, 0, 0)); lawn.receiveShadow = true; W.garden.add(lawn);
    // the terrace: pale flagstones under the table and round the fountain
    const flag = canvasTex(512, 512, (x, Wd, Hh) => { x.fillStyle = '#d9d2c2'; x.fillRect(0, 0, Wd, Hh); x.strokeStyle = 'rgba(120,110,90,0.5)'; x.lineWidth = 4; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, Hh); x.stroke(); x.beginPath(); x.moveTo(0, i * 64 + (i % 2) * 20); x.lineTo(Wd, i * 64 + (i % 2) * 20); x.stroke(); } });
    flag.wrapS = flag.wrapT = THREE.RepeatWrapping; flag.repeat.set(5, 3);
    const ter = new THREE.Mesh(new THREE.PlaneGeometry(10.5 * S, 7 * S), new THREE.MeshStandardMaterial({ map: flag, roughness: 0.85 })); ter.rotation.x = -Math.PI / 2; ter.position.copy(M(-2.2, 0.004, 0)); ter.receiveShadow = true; W.garden.add(ter);
    // the sea wall at the bottom of the lawn
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6 * S, 1.2 * S, 90 * S), new THREE.MeshStandardMaterial({ color: '#cfc6b2', roughness: 0.9 })); wall.position.copy(M(-16.3, -0.45, 0)); wall.castShadow = wall.receiveShadow = true; W.garden.add(wall); }
  W.table = cafeTable(); W.table.position.copy(M(0, 0, 0)); W.garden.add(W.table);
  W.chairs = {};
  for (const [k, c] of Object.entries(CH)) { const ch = pf('painted-taverna-chair-f4e97e', { x: c.p.x, z: c.p.z, ry: c.yaw }); W.garden.add(ch); W.chairs[k] = ch; }
  W.cup = teacup(); W.garden.add(W.cup); W.saucer = W.cup.saucer; W.saucer.position.copy(CUP_P); W.garden.add(W.saucer);
  W.pen = pen(); scene.add(W.pen);
  W.fount = fountain(); W.fount.position.copy(FC); W.fount.rotation.y = 0; W.garden.add(W.fount);
  const lm = leafMat('#3f7a35');
  for (const [z0, z1] of [[-14, -GAP], [GAP, 14]]) { const len = z1 - z0, h = hedge(len, 1.5, 0.9, lm); h.position.copy(M(HEDGE_X, 0, (z0 + z1) / 2)); h.rotation.y = Math.PI / 2; W.garden.add(h); }
  // side hedges down the garden's edges, low, to frame it
  for (const z of [-14, 14]) { const h = hedge(22, 1.1, 0.8, lm); h.position.copy(M(1.5, 0, z)); W.garden.add(h); }
  W.swan = swan(leafMat('#467f38')); W.swan.position.copy(SWAN_P); W.swan.rotation.y = -Math.PI / 2; W.garden.add(W.swan);
  W.bq = bouquet(); scene.add(W.bq);
  // the bouquet lying on the lawn beside his chair (flashback)
  { const b = W.bq; b.scale.setScalar(S * 1.2); b.position.set(0, 0, 0); b.quaternion.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2 + 0.12)); b.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(b); W.bqLawn = { p: M(1.35, 0, -1.55).add(v3(0, -bb.min.y, 0)), q: b.quaternion.clone() }; }
  W.leadHoldBq = (c, dir, outK) => {
    // both arms round the cone, the heads up and out toward her
    const hp = c.root.localToWorld(v3(0, 2.6 + 0.3 * outK, 1.35 + 0.5 * outK));
    const ax = dir.clone().multiplyScalar(0.35 + 0.35 * outK).add(v3(0, 1, 0)).normalize();
    const tip = hp.clone().addScaledVector(ax, -BQ_HOLD * 1.5 * 1.2 * S);
    bouquetAt({ p: tip, dir: ax, s: 1.2 });
    const r = c.root.getWorldQuaternion(new THREE.Quaternion()), sd = v3(1, 0, 0).applyQuaternion(r);
    reach(c, 0, hp.clone().addScaledVector(sd, 0.3 * S * 0.5 * (W.sx ?? 1)), v3(0.5, -1, 0), 1); reach(c, 1, hp.clone().addScaledVector(sd, -0.3 * S * 0.5 * (W.sx ?? 1)), v3(-0.5, -1, 0), 1);
  };
  // ---- the street and the house
  W.street = new THREE.Group(); scene.add(W.street);
  { const road = new THREE.Mesh(new THREE.PlaneGeometry(7 * S, 80 * S), new THREE.MeshStandardMaterial({ color: '#5b5e64', roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.copy(M(HOUSE_X, 0.01, 0)); road.receiveShadow = true; W.street.add(road);
    for (let z = -38; z < 40; z += 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.15 * S, 1.8 * S), new THREE.MeshStandardMaterial({ color: '#f1efe6', roughness: 0.7 })); d.rotation.x = -Math.PI / 2; d.position.copy(M(HOUSE_X + 3.2, 0.015, z)); W.street.add(d); }
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.25 * S, 0.15 * S, 80 * S), new THREE.MeshStandardMaterial({ color: '#c9c4ba', roughness: 0.9 })); curb.position.copy(M(HOUSE_X - 3.6, 0.075, 0)); W.street.add(curb); }
  W.house = pf('two-story-house-40f6dc', {}); scene.add(W.house);
  { W.house.updateMatrixWorld(true); let door = null; W.house.traverse((o) => { if (o.isMesh && /door/i.test(o.name)) door = o; });
    const db = door ? new THREE.Box3().setFromObject(door) : null; const dc = db ? db.getCenter(v3()) : v3(0, 0, 1);
    // turn the house so its front door faces -x (toward the garden and the camera)
    const a0 = Math.atan2(dc.x, dc.z); W.houseYaw = -Math.PI / 2 - a0; W.doorLocal = dc.clone(); W.doorMesh = door;
    if (door && !Q.get('housedoor')) door.visible = false; console.warn('house door', JSON.stringify(dc.toArray().map((x) => +(x / S).toFixed(2))), 'yaw', W.houseYaw.toFixed(2)); }
  W.houseDoor = () => { W.house.updateMatrixWorld(true); const d = W.doorLocal.clone(); d.y = 0; const p = W.house.localToWorld(d.clone().multiplyScalar(1 / S).multiplyScalar(1)); void p;
    const wp = d.clone().applyAxisAngle(v3(0, 1, 0), W.houseYaw).add(W.house.position); const inward = v3(1, 0, 0); wp.addScaledVector(inward, 0.35 * S); return { p: wp, yaw: -Math.PI / 2 }; };
  // ---- the bay: sand, the pier, the seaplane
  W.bay = new THREE.Group(); scene.add(W.bay);
  { const sand = new THREE.Mesh(new THREE.PlaneGeometry(200 * S, 400 * S), new THREE.MeshStandardMaterial({ color: '#e6d3a3', roughness: 0.95 })); sand.rotation.x = -Math.PI / 2; sand.position.copy(Bp(-101, 0, 0)); sand.position.y = -1.0; sand.receiveShadow = true; W.bay.add(sand);
    const pb = new THREE.Box3().setFromObject(pf('painted-taverna-chair-f4e97e', {})); void pb;
    W.pierTop = SEAY + 0.42 * S;
    for (let i = 0; i < 4; i++) { const s = pf('pier-deck-section-7047d7', { x: 0, z: 0 }); s.position.copy(Bp(1 + i * 4, 0, 0)); s.position.y = W.pierTop - 1.12 * S; W.bay.add(s); } }
  W.plane = seaplane(); scene.add(W.plane);
  W.snack = snackBag(); scene.add(W.snack); W.snackB = snackBag(); scene.add(W.snackB);
  // ---- the boat: the Polyfork dinghy (its oars hidden), REBOUND on the transom, the rackets
  W.boat = new THREE.Group(); scene.add(W.boat); W.boat.rotation.order = 'YXZ';
  { const m = pf('rowing-dinghy-022673', { s: BS }); m.traverse((o) => { if (/oar/i.test(o.name)) o.visible = false; }); W.boat.add(m);
    const nm = sternName(); nm.position.set(0, 0.42 * S * BS, -1.815 * S * BS); nm.scale.setScalar(S * BS); W.boat.add(nm); W.stern = nm; }
  W.rk = [racket('#d8323b', '#f4f4f0'), racket('#2a6fd6', '#f4f4f0')]; W.rk.forEach((r) => { r.scale.setScalar(S * 1.25); scene.add(r); });
  W.rackRest = (i) => ({ p: boatL((i ? -1 : 1) * 0.2, FLOOR_N + 0.02, 0.45), q: W.boat.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, (i ? 1 : -1) * 0.15))) });
  // ---- the cards
  W.card1 = card(["you're so", 'sweet, but', 'no :)'], 'heart'); W.card1.scale.setScalar(S * 1.25); scene.add(W.card1);
  W.card2 = card(['still no :)', 'but great', 'tan'], 'sun'); W.card2.scale.setScalar(S * 1.25); scene.add(W.card2);
  // the second card changes hands over the rim: 0.8 m from her toward his seat, 1.0 m up
  { const seatP = BCF.clone().addScaledVector(FTAN, THWART.z * BS * S); W.card2Axis = seatP.clone().sub(SP).setY(0).normalize();
    W.card2MeetP = SP.clone().addScaledVector(W.card2Axis, +(Q.get('meet') || 0.8) * S); W.card2MeetP.y = 1.0 * S; }
  W.card2Meet = W.card2MeetP.clone();
  W.card2End = () => W.card2Meet.clone().addScaledVector(W.card2Axis, 0.11 * S * 1.25);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } }); jointify(c); c.m = measure(c, QS); return c; };
  W.lead = mk(LEAD, '#8a5a3c'); W.girl = mk(CRUSH, '#f0d2b4');
  await skirtLegs(W.girl);   // her layered pleated skirt is missing from the export: the upper legs read as bare skin
  if (Q.get('gmesh')) W.girl.root.traverse((o) => { if (o.isMesh) console.warn('GM', o.name, o.material.map ? ((o.material.map.image && (o.material.map.image.currentSrc || o.material.map.image.src)) || 'map').slice(-60) : 'nomap', o.material.color ? o.material.color.getHexString() : '', o.geometry.attributes.position.count); });
  W.skinCol = new THREE.Color('#8a5a3c'); W.burnCol = new THREE.Color('#c0503a');
  W.skinMats = []; W.lead.root.traverse((o) => { if (o.isMesh && o.material.color && !o.material.map && o.material.color.getHexString() === W.skinCol.getHexString()) W.skinMats.push(o.material); });
  console.warn('lead skin mats', W.skinMats.length);
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1;
    const b = new THREE.Box3().setFromObject(W.lead.root); W.leadH = b.max.y - b.min.y; console.warn('lead height', W.leadH.toFixed(2), 'sx', W.sx); }
  // her sip: the cup held at a right-angled elbow in front of her chin (ep763's lesson: a hand at the mouth folds the arm)
  W.girlSip = (c, side, k) => { c.root.updateMatrixWorld(true); const q = c.root.getWorldQuaternion(new THREE.Quaternion()), ua = c.J.ua * QS, fa = c.J.fa * QS;
    const up = v3(0, 1, 0), fw = v3(0, 0, 1).applyQuaternion(q), sd = c.arms[side].getWorldPosition(v3()).sub(c.root.position).setY(0).normalize(), sh0 = c.arms[side].getWorldPosition(v3());
    const lift = sh0.clone().addScaledVector(up, 0.3 * ua).addScaledVector(fw, 1.1 * ua).addScaledVector(sd, -0.4 * ua);
    const cupAt = lp3(CUP_P.clone().add(v3(0, 0.03 * S, 0)), lift, k);
    reach(c, side, cupAt.clone().add(v3(0, 0.02 * S, 0)), v3(0, -1, 0).addScaledVector(sd, 0.4), Math.min(1, k * 3)); W.cup.position.copy(cupAt).add(v3(0, -0.035 * S, 0)); void fa; };
  U.skinGlow = 0.1;
  const VU = 0.8 * W.leadH;
  W.horse = makeVillager('colton', { unit: VU }); scene.add(W.horse.root); W.horse.bones = W.horse.bones || {};
  W.tA = makeVillager('rolf', { unit: VU }); scene.add(W.tA.root); W.tA.bones = W.tA.bones || {};
  W.tB = makeVillager('bianca', { unit: VU }); scene.add(W.tB.root); W.tB.bones = W.tB.bones || {};
  W.dodo = makeVillager('wilbur', { unit: VU }); scene.add(W.dodo.root); W.dodo.bones = W.dodo.bones || {};
  W.chestBone = bone(W.tA, 'Spine_3') ? 'Spine_3' : 'Spine_2'; W.bibFwd = 0.32 * S;
  W.shearHand = bone(W.horse, 'Hand_L') ? 'Hand_L' : 'Wrist_L';
  // the tigers' head tops (idle at the origin) -> the house's floor height
  { const v = W.tA; v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); v.body('walk', 0); v.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(v.root); W.tigerTop = b.max.y - 0.02 * S; console.warn('tiger top', (W.tigerTop / S).toFixed(2)); }
  { const v = W.horse; v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); v.body('idle', 0); v.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(v.root); W.hatDy = b.max.y - boneW(v, 'Head').y - 0.12 * S; console.warn('horse top', (b.max.y / S).toFixed(2), 'hatDy', (W.hatDy / S).toFixed(2)); }
  W.hat = strawHat(); W.hat.scale.setScalar(S * 1.15); scene.add(W.hat);
  W.shears = shears(); W.shears.scale.setScalar(S); scene.add(W.shears);
  W.glove = thumbGlove(); scene.add(W.glove); W.glove.visible = false;
  W.bibs = [overallBib(), overallBib()]; W.bibs.forEach((b) => { b.scale.setScalar(S * 1.6); scene.add(b); });
  { const v = W.dodo; v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); v.body('idle', 0); v.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(v.root);
    const hd = boneW(v, 'Head'); const cap = pilotCap(0.62); bone(v, 'Head').add(cap); cap.position.copy(bone(v, 'Head').worldToLocal(v3(hd.x, b.max.y - 0.2 * S, hd.z)));
    const ws = bone(v, 'Head').getWorldScale(v3()); cap.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); cap.quaternion.copy(bone(v, 'Head').getWorldQuaternion(new THREE.Quaternion()).invert());
    v.model.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => /cap/i.test(m.name))) o.visible = false; }); }
  // ---- the sea, the fish, the planet
  W.seaM = seaMesh(scene);
  W.seaPal = { day: { uTop: new THREE.Color('#4f8fd8'), uHor: new THREE.Color('#a6c4e2'), uDeep: new THREE.Color('#0b4f8a'), uMid: new THREE.Color('#137eb0'), uShal: new THREE.Color('#137eb0'), uFogC: new THREE.Color('#9fbcd8'), uSunC: new THREE.Color('#fff4e0') },
    sea: { uTop: new THREE.Color('#7f9bb8'), uHor: new THREE.Color('#cfc8b6'), uDeep: new THREE.Color('#0d3a5c'), uMid: new THREE.Color('#1c6a8a'), uShal: new THREE.Color('#1c6a8a'), uFogC: new THREE.Color('#b3b4ad'), uSunC: new THREE.Color('#ffe2b0') } };
  W.HEAD = dirOf(deg(SEA_OFF + 0), 0).setY(0).normalize();   // the boat's course: away from the storm (the storm plates at yaw ~-98)
  W.stormYaw = deg(SEA_OFF - 180); W.stormDir = dirOf(W.stormYaw, 0).setY(0).normalize();
  W.planeDir = v3(W.HEAD.z, 0, -W.HEAD.x);
  { const p = boatSeaPose(T.s15 - 1e-3).p; const left = v3(W.HEAD.z, 0, -W.HEAD.x); W.CC = p.clone().addScaledVector(left, 9 * S); W.CC.y = 0; const d = p.clone().sub(W.CC); W.A0 = Math.atan2(d.z, d.x); }
  W.COAST = W.HEAD.clone().negate();
  W.school = fishSchool(70); scene.add(W.school);
  W.roseF = heroFish({ colour: '#ff6a3d', rose: true }); scene.add(W.roseF); W.winkF = heroFish({ colour: '#3fb3e8', wink: true }); scene.add(W.winkF);
  W.globeG = new THREE.Group(); scene.add(W.globeG);
  W.globe = globe(1800); W.globe.position.copy(GO); W.globeG.add(W.globe);
  W.gLand = v3(0.15, 0.55, 0.82).normalize(); W.gAxis = v3(0.9, 0.2, -0.38).normalize().projectOnPlane(W.gLand).normalize();
  W.globe.u.uLand.value.copy(W.gLand); W.globe.u.uSun.value.copy(v3(0.5, 0.6, 0.62).normalize());
  W.gCam = W.gLand.clone().applyAxisAngle(W.gAxis, 0.42).add(v3(0, 0.25, 0)).normalize();
  W.dots = wakeDots(220); W.globeG.add(W.dots);
  W.gBoat = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd23a' })); W.gBoat.userData.noAO = true; W.globeG.add(W.gBoat);
  W.gPin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1, 16), new THREE.MeshBasicMaterial({ color: '#ff5d8f' })); W.gPin.userData.noAO = true; W.globeG.add(W.gPin);
  // ---- VFX: smoke / spray, sparkles, the whirlpool, the beam, the lightning
  W.smoke = smoke(scene, 420);
  W.sparkG = new THREE.Group(); scene.add(W.sparkG);
  { const sp2 = sparkles(W.sparkG, { count: 90, size: 14 * S, color: '#ffffff', pointSize: 1.4 }); W.sparkG.update = (t) => sp2.update?.(t); }
  const tex = K.createVfxTextureAtlas(false);
  W.vfx = { group: new THREE.Group() }; scene.add(W.vfx.group);
  const water = { colorOuter: '#0b3d74', colorMid: '#2aa6ff', colorInner: '#a8e8ff', colorHot: '#f4fdff' };
  W.vfx.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.6 * S, 15 * S, 128, 16, 0), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, ...water, hdrBoost: 1.05 })); W.vfx.group.add(W.vfx.vortex); W.vfx.vortex.renderOrder = 3;
  W.vfx.beams = [0, 1, 2].map(() => new THREE.Mesh(K.createBeamHelixGeometry(1, 2.4 * S, 26, 1.4 * S, 600), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#0b3d74', colorMid: '#3cb4ff', colorHot: '#eaf9ff', hdrBoost: 1.3 })));
  W.vfx.beams.push(new THREE.Mesh(K.createBeamGeometry(1, 1.6 * S, 2.4 * S, 16, 40), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#1a5ea8', colorMid: '#7fd2ff', colorHot: '#ffffff', hdrBoost: 1.2 })));
  W.vfx.beams.forEach((b) => { b.frustumCulled = false; W.vfx.group.add(b); });
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2].map(() => { const b = K.createLightningStrip(28, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; b.mesh.userData.noAO = true; return b; });
  for (const g of [W.vfx.group, W.sparkG, W.globeG]) g.traverse((o) => { o.userData.noAO = true; });
  // which set a shot is on
  W.setOf = (n) => (/^(f_|g_|m_)/.test(n) ? 'garden' : /^b_/.test(n) ? 'bay' : 'sea');
  // ---- the sky: Ponlai plates. The garden and the bay: the clear-day ring (ep766's, per-plate gains); the open sea: the cloudy
  // golden-hour ring rendered for this video (ep767_sea0..5), its island plates (2-4) replaced by the overcast storm plate
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60 + SKY_OFF, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skyDay = skyRing(scene, plates, { gain: 1.0, sea: '#2d649e', low: '#6a97cb', top: '#4a86d2', fadeTop: 0.35 }); }
  { const plates = [], gq = (Q.get('seagain') || '1,1,0.9,0.9,0.9,1').split(',').map(Number), storm = await loadPlate('/web/assets/ponlai/ep767_storm.jpg');
    const open = [0, 1, 5].map((i) => loadPlate(`/web/assets/ponlai/ep767_sea${i}.jpg`)), tx = await Promise.all(open);   // the open-sea plates only (2-4 have islands)
    for (let i = 0; i < 6; i++) plates.push({ tex: tx[i % 3], yaw: -i * 60 + SEA_OFF, pitch: 10, fov: 54, aspect: (i >= 3 ? -1 : 1) * 16 / 9, gain: gq[[0, 1, 5][i % 3]] });
    W.skySea = skyRing(scene, plates, { gain: 1.0, sea: '#3b5f78', low: '#a6a49a', top: '#6f8fb4', fadeTop: 0.35 });
    // the whirlpool's storm: the overcast storm plate all the way round (mirrored on alternate positions), only for the circle shots
    const sp = []; for (let i = 0; i < 6; i++) sp.push({ tex: storm, yaw: -i * 60 + SEA_OFF, pitch: 8, fov: 54, aspect: (i % 2 ? -1 : 1) * 16 / 9, gain: 1.0 });
    W.skyStorm = skyRing(scene, sp, { gain: 1.0, sea: '#2a4a5c', low: '#56707a', top: '#3c5560', fadeTop: 0.35 }); W.skyStorm.visible = false; }
  W.isStorm = (sh) => /^c_(top|ant|lip|plunge|beam)$/.test(sh);
  W.overCard = (c, cd, u) => { const h = H(c), cp = cd.position.clone(), d = cp.clone().sub(h); const n = v3(0, 0, 1).applyQuaternion(cd.getWorldQuaternion(new THREE.Quaternion()));
    const rt = v3(1, 0, 0).applyQuaternion(cd.getWorldQuaternion(new THREE.Quaternion()));   // the card's +x: its text page
    const look = cp.clone().addScaledVector(rt, 0.055 * S); void d;
    return { pos: look.clone().addScaledVector(n, (0.27 - 0.02 * u) * S).add(v3(0, 0.03 * S, 0)), look, fov: 50 }; };
  W.dome = scene.children.find((o) => o.isMesh && o.geometry?.type === 'SphereGeometry' && o.material?.type === 'ShaderMaterial') || null;
  W.shots = shots();
  // ---- the finish: sprites without the fog chunk, Ponlai height haze, metered exposure, the edge-aware local tone, the grade
  scene.traverse((o) => { if ((o.isSprite || o.isPoints) && o.material) o.material.fog = false; });
  W.hf = heightFog(scene, { colour: '#cddff0', density: 0.0011, top: 2.0, falloff: 0.014 }); W.hf.hookAll();
  W.pl = installPonlai(ctx, { key: 0.24, strength: 0.4, maxEV: 0.6,
    localTone: { hinge: 0.2, high: 0.26, low: 0.16, width: 100 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.995, 0.985], shadows: { tint: [-0.004, 0.002, 0.012], sat: 0.96 }, mids: { tint: [0.004, 0.002, -0.002], sat: 1.04 }, highs: { tint: [0.01, 0.006, -0.006], sat: 0.97 },
      contrast: 0.08, bands: [{ hue: 32, width: 26, chroma: 0.06, bright: 0.01 }] } });
  // no ghosting: the local-tone base made edge-aware (ep762's fix, in this episode's own pass; ponlook.js untouched)
  { const m = W.pl.hdr.material, re = /float b = 0\.0, w = 0\.0;[\s\S]*?b = b \/ w \* 0\.75 \+ log2\(L\) \* 0\.25;/;
    if (!re.test(m.fragmentShader)) console.warn('ponlook halo patch: pattern not found');
    else if (!Q.get('oldlt')) { m.fragmentShader = m.fragmentShader.replace(re, `float lc = log2(L), b = lc, w = 1.0;
      for (int i = 0; i < 24; i++) { float k = mod(float(i), 3.0); float a = float(i) * 0.2618 + k * 0.37;
        float r = k < 0.5 ? width : (k < 1.5 ? width * 0.6 : width * 0.3);
        vec2 o = px * r * vec2(cos(a), sin(a)); float l = log2(max(luma(texture2D(tDiffuse, vUv + o).rgb * ev), 1e-5));
        float dl = l - lc, wt = exp(-dl * dl * 0.78); b += l * wt; w += wt; }
      b = b / w * 0.75 + lc * 0.25;`); m.needsUpdate = true; } }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.afx = installActionFX(ctx);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.bq); W.cm.keep(W.card1);
  for (let i = 0; i < W.shots.length; i += 12) console.warn('shots ' + W.shots.slice(i, i + 12).map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  { const e = Object.entries(T); for (let i = 0; i < e.length; i += 16) console.warn('T ' + e.slice(i, i + 16).map(([k, v]) => `${k}:${(+v).toFixed(2)}`).join(' ')); }
  window.__ep767 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 47.5, T);
}
