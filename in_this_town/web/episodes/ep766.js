// UNH-007 "Your Crush Looks Up in Ten Seconds" (an original in the RelatableDZack style), ~60 s, 9:16. The narrator (Antoni,
// episodes/ep766_your_crush_looks_up.json) coaches you through the ten slowed-down seconds before your crush looks up, at a
// seaside café terrace: lean on something firm (the umbrella eats you), give your 40,000 butterflies a job (they spell MARRY ME
// across the sky), hide the words with yourself (the butterflies lift you into a giant heart that eclipses the sun). At zero
// she looks up and waves; you wave back with both hands and drop into the sea. She liked the umbrella part.
// One world, every frame a pure function of t; the timings come from the narration's word times (build/ep766/timeline.json).
// Time slows at "slow right down": the sea, the frozen wave and the gull run on tw(t) (nearly stopped until "Zero"), the cast
// and the butterflies on t, the world drains to mono except the two leads and the butterflies (colormono, with this
// episode's own mask pass: the butterflies' wings are alpha-tested and flap in the vertex shader).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { loadVillagers, makeVillager, talkEnvelope, blinkEyes, sitAt, walkBetween } from '../engine/acnh.js';
import { installColorMono } from '../engine/colormono.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as K from '../engine/vfxkit/index.js';
import { skyRing } from '../engine/homework761.js';
import { sea } from '../engine/popquiz762.js';
import { S as PFS, loadPF, pf, pfBox, pfMany } from '../engine/shadowtown.js';
import { PF766, bistroChair, bistroTable, umbrella, flipClock, label, book, icedDrink, napkin, pen, clipboard, transferForm, newspaper, apron, stripes, whistle,
  leagueScreen, portrait, gull, spray, splashColumn, butterflies, glyphPoints, inHeart, heartCaster, heartPass, SEA_Y, RAIL_Z } from '../engine/crush766.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const LEAD = 'farm_trend_tech_boy', CRUSH = 'farm_trend_coquette_girl';
const VILS = ['bob', 'blathers', 'apollo', 'ankha', 'bianca', 'phil'];
const NB = +(Q.get('bf') || 40000);
// the sun: Ponlai's clear-day plates turned so their painted sun sits at yaw 30 (yaw 0 = -z, the sea), elevation 23; the 3D
// light comes from the same yaw but higher (midday shadows); the eclipse lines the heart up with the painted sun
const deg = THREE.MathUtils.degToRad;
const SUN_YAW = deg(+(Q.get('sunyaw') || 30)), SUN_EL = deg(23), LIGHT_EL = deg(+(Q.get('lightel') || 42));
const SKY_OFF = +(Q.get('skyoff') || (THREE.MathUtils.radToDeg(SUN_YAW) - 83));
const dirOf = (y, e) => v3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
const SUND = dirOf(SUN_YAW, SUN_EL), SUNL = dirOf(SUN_YAW, LIGHT_EL);
const ENV = { ...DAY, ...P({ top: '#4f8fd8', horizon: '#d6e8f4', haze: '#cddff0', sunColor: '#fff0d8', hemiSky: '#d8ebff', hemiGround: '#a89e88' }),
  sunDir: SUNL, sunI: 3.1, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.12, contrast: 1.03,
  clarity: 0.12, bounce: 0.4, fogNear: 900, fogFar: 7000, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (ep751 / ep762) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const fwdY = (y) => v3(Math.sin(y), 0, Math.cos(y));
const leftY = (y) => v3(Math.cos(y), 0, -Math.sin(y));      // a character's left when facing yaw y (yaw 0 faces +z, its left is +x)
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const GZ = { idx: null, img: new Map(), tex: new Map() };
async function loadGaze(presets, gazes) {
  GZ.idx = GZ.idx || await (await fetch('/web/assets/faces/alti/index.json')).json();
  const want = new Set();
  for (const g of gazes) for (const n of presets) gazeLayers(n, g).forEach((i) => want.add(i));
  await Promise.all([...want].filter((i) => !GZ.img.has(i)).map((i) => new Promise((ok, no) => { const m = new Image(); m.onload = () => { GZ.img.set(i, m); ok(); }; m.onerror = () => no(new Error('alti ' + i)); m.src = `/web/assets/faces/alti/${i}.png`; })));
}
function gazeLayers(name, gaze) {
  const I = GZ.idx, p = I.presets[name] || I.presets.neutral, out = [];
  if (p.extra) out.push(I.extras[p.extra]);
  const e = I.eyes[p.eyes || 1]; out.push(e.L[gaze] ?? e.L.forward, e.R[gaze] ?? e.R.forward);
  if (p.brows) { const b = I.brows[p.brows]; out.push(b.L, b.R); }
  if (typeof p.mouth === 'string') out.push(I.speech[p.mouth]); else if (p.mouth) out.push(I.mouths[p.mouth]);
  return out.filter(Boolean);
}
function gazeTex(name, gaze) {
  const k = name + '/' + gaze;
  if (!GZ.tex.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = 700; const x = cv.getContext('2d'); for (const i of gazeLayers(name, gaze)) { const im = GZ.img.get(i); if (im) x.drawImage(im, 0, 0); } const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; GZ.tex.set(k, tx); }
  return GZ.tex.get(k);
}
function face(c, name, t, ph = 0.3, o = {}) {
  const blink = o.closed ? true : o.noBlink ? false : blinkAt(t, ph);
  if (o.gaze && o.gaze !== 'forward' && !blink) { c.setFace('blink', { blink: true }); const m = c.faceSheet.material; m.map = m.emissiveMap = gazeTex(name, o.gaze); m.needsUpdate = true; return; }
  c.setFace(name, { blink });
}
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS, b = c.J.fa * QS, S0 = arm.getWorldPosition(v3());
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
const handW = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.02, 0)); };
const elbowW = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].getWorldPosition(v3()); };
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  return { hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS };
}
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph);
  const a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  const hip = m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k - a);
  c.hips.position.y = (hip + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.set(0, yaw, 0); }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
// seated on a bistro chair: hips over the seat, thighs level, shins down (the chair's sitter faces yaw)
function sitAv(c, seatC, yaw, seatY, t, o = {}) {
  const f = fwdY(yaw), hip = seatC.clone().addScaledVector(f, (o.fwd ?? 0.05));
  place(c, v3(hip.x, o.dy || 0, hip.z), yaw);
  c.hips.position.y = seatY / QS + 0.46;
  c.legs.forEach((l, i) => { l.rotation.x = -1.5 + (i ? 0.05 : -0.05); c.knee[i].rotation.x = 1.5; });
  c.torso.rotation.x = -(o.lean ?? 0.05) + Math.sin(t * 1.9 + (o.ph || 0)) * 0.012;
  c.arms[0].quaternion.setFromEuler(new THREE.Euler(-0.42, 0, -0.06 * (W.sx ?? 1))); c.arms[1].quaternion.setFromEuler(new THREE.Euler(-0.42, 0, 0.06 * (W.sx ?? 1))); c.elbow[0].rotation.set(-0.75, 0, 0); c.elbow[1].rotation.set(-0.75, 0, 0);
}
const bone = (v, n) => v.bones[n] || (v.bones[n] = v.model.getObjectByName(n));
function armUp(v, side, k, spread = 0.3) {
  const a = bone(v, 'Clavicle_' + side) || bone(v, 'Arm_1_' + side); if (!a) return;
  const s = side === 'L' ? 1 : -1; a.rotation.z += s * k * 1.9; a.rotation.x += -k * spread;
}
function headNod(v, k) { const h = bone(v, 'Head'); if (h) h.rotation.x += k; }
function headTurn(v, k) { const h = bone(v, 'Head'); if (h) h.rotation.y += k; }
const boneW = (v, n) => { v.root.updateMatrixWorld(true); const b = bone(v, n); return b ? b.getWorldPosition(v3()) : v.root.position.clone().add(v3(0, v.height * 0.6, 0)); };
// a villager seated on a bistro chair (seat top seatY, the back behind it); faces yaw
function sitV(v, seatC, yaw, seatY, t, o = {}) {
  const f = fwdY(yaw), dz = Math.max(o.fwd ?? 0.0, (v.sitBack ?? 0.8) - W.chairBackR + 0.08);
  v.root.position.copy(seatC).addScaledVector(f, dz); v.root.position.y = sitAt(v, seatY) + (o.dy || 0); v.root.rotation.set(0, yaw, 0);
  v.body('sit', t + (o.ph || 0));
}

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    ten: wordT('ten'), s1: L(1).start, napkin: wordT('napkin'), mistake: wordT('mistake'),
    slow: L(2).start, down: wordT('down'),
    s3: L(3).start, firm: wordT('firm'), e3: L(3).end,
    s4: L(4).start, umb1: wordT('umbrella', 1),
    s5: L(5).start, bfly: wordT('butterflies', 1),
    s6: L(6).start, mouth: wordT('mouth'), late: wordT('late'), forty: wordT('forty'),
    s7: L(7).start, hide1: wordT('hide'), job: wordT('job'),
    s8: L(8).start, say: wordT('say'),
    s9: L(9).start, overshare: wordT('overshare'),
    s10: L(10).start, s11: L(11).start, league: wordT('league'),
    s12: L(12).start, transfer: wordT('transfer'), one: wordT('one'),
    s13: L(13).start, marry: wordT('marry'), hide2: wordT('hide', 2),
    s14: L(14).start, yourself: wordT('yourself'), e14: L(14).end,
    s15: L(15).start,
    s16: L(16).start, warming: wordT('warming'),
    zero: L(17).start,
    s18: L(18).start, waves: wordT('waves'),
    s19: L(19).start, both: wordT('both'),
    s20: L(20).start, umb2: wordT('umbrella', 2), end: ctx.dur,
  };
  T.flip9 = [T.slow + 1.62, T.slow + 2.7];   // the slow flip to 9 (seen in the clock insert)
  T.stand = T.s3 - 0.1; T.step = T.stand + 0.4; T.lean = T.step + 0.6; T.bend = T.firm - 0.1;
  T.shut = T.e3 + 0.12;                       // the umbrella snaps shut (silent beat)
  T.bob = T.s4 + 0.2;                         // the barista walks over
  T.pop = T.s5 + 0.12;                        // and pops it open
  T.glance = [832 / 60, 834 / 60];            // the crush glances up for two frames (the second-watch detail)
  T.gape = T.mouth + 0.25;                    // his mouth opens
  T.stream = T.late - 0.1;                    // the butterflies stream out
  T.swirl = T.s7 - 0.2; T.queue = T.s7 + 1.4;
  T.hi = T.s8 + 0.05; T.nod = T.say - 0.55;
  T.lines = T.s9 + 0.05; T.wide = T.overshare - 0.2;
  T.six = T.s10; T.tv = T.s11;
  T.eagle = T.s12 - 0.9; T.slap = T.s12 + 0.15; T.sign = [T.transfer + 0.05, T.transfer + 0.95]; T.up1 = T.one - 0.1; T.whistle = T.one;
  T.big = T.s13 - 0.55;                       // the sky letters regroup into MARRY / ME
  T.paper = T.hide2 - 0.45;                   // the owl lowers his newspaper
  T.lift = T.s14 - 0.05; T.liftTop = T.s15 - 0.05;
  T.three = T.s15;
  T.vortex = T.s15 + 1.0; T.form = T.vortex + 1.25; T.hold = T.form + 0.35; T.slide = T.hold + 0.5; T.ecl = T.slide + 0.7;
  T.unfreeze = T.ecl + 0.12;                  // the frozen wave crashes
  T.heater = T.s16; T.lit = T.warming + 0.75;
  T.burst = T.s19 + 2.25; T.drop = T.burst + 0.5;
  T.splash = T.drop + Math.sqrt(2 * 40.9 / 60);
  T.land = T.umb2 + 0.25;                     // a butterfly lands on her book
}
// world time: the sea, the wave, the gull. Nearly stopped from "slow right down" to "Zero" (linear speed ramps)
const KS = 0.01;
function tw(t) {
  const a = T.slow, d = 0.5, b = T.zero, e = 0.3;
  if (t < a) return t;
  if (t < a + d) { const u = (t - a) / d; return a + d * (u - (1 - KS) * u * u / 2); }
  const b1 = a + d * (1 + KS) / 2;
  if (t < b) return b1 + (t - a - d) * KS;
  const b2 = b1 + (b - a - d) * KS;
  if (t < b + e) { const u = (t - b) / e; return b2 + e * (KS * u + (1 - KS) * u * u / 2); }
  return b2 + e * (1 + KS) / 2 + (t - b - e);
}
const sprayT = (t) => (t < T.unfreeze ? tw(t) : tw(T.unfreeze) + (t - T.unfreeze));

// ---- places (filled in setup from the measured cast) ----
const PL = {};
// the heart: centre path; its plane faces the eclipse camera
const heartC = (t) => (t < T.slide ? PL.Hc0.clone() : lp3(PL.Hc0, PL.He, easeInOut(clamp((t - T.slide) / (T.ecl - T.slide)))));
// the lead's carrier path during the lift (root = feet)
function liftP(t) {
  const S = PL.S, A1 = S.clone().add(v3(0, 1.6, -8.5)), top = PL.top;
  if (t < T.lift) return S.clone();
  if (t < T.lift + 1.0) { const u = easeInOut((t - T.lift) / 1.0); return lp3(S, A1, u).add(v3(0, Math.sin(u * Math.PI) * 0.4, 0)); }
  if (t < T.liftTop) { const u = (t - T.lift - 1.0) / (T.liftTop - T.lift - 1.0), e = 1 - Math.pow(1 - u, 2.2);
    const c1 = A1.clone().add(v3(0, 10, -6)), c2 = top.clone().add(v3(0, -8, 4)), k = 1 - e;
    return A1.clone().multiplyScalar(k * k * k).addScaledVector(c1, 3 * k * k * e).addScaledVector(c2, 3 * k * e * e).addScaledVector(top, e * e * e); }
  return top.clone().add(v3(0, 0.25 * Math.sin((t - T.liftTop) * 2.2), 0));
}
function leadCarrier(t) {   // the lead's root from the lift to the splash
  if (t < T.vortex) return liftP(t);
  if (t < T.drop) { const h = heartC(t); return h.addScaledVector(PL.eyh, -2.6).addScaledVector(PL.nh, 1.8).add(v3(0, t > T.burst ? 0 : 0.2 * Math.sin((t - T.vortex) * 2), 0)); }
  const h = heartC(T.drop).addScaledVector(PL.eyh, -2.6).addScaledVector(PL.nh, 1.8), s = t - T.drop;
  h.y -= 30 * s * s; return h;
}

// ---- the lead ----
function poseLead(t) {
  const c = W.lead; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, gaze = null, closed = false;
  W.drink.visible = false; W.pen.visible = false;
  const gH = () => H(W.crush);
  if (t < T.stand) {                                    // frozen mid-sip, eyes on her; 2.6-6.8 the napkin flick
    sitAv(c, PL.LC, PL.yawL, PL.seatL, t, { lean: 0.16 });
    // the glass in his near hand, the straw at his lips
    const hd = H(c), fq = c.head.getWorldQuaternion(new THREE.Quaternion()), hf = v3(0, 0, 1).applyQuaternion(fq);
    const lips = hd.clone().addScaledVector(hf, W.faceZ).add(v3(0, W.lipY, 0));
    W.drink.visible = true; W.drink.position.copy(lips).addScaledVector(fwdY(PL.yawL), 0.62).add(v3(0, -2.05, 0)); W.drink.rotation.set(0, PL.yawL - Math.PI / 2, 0);
    W.drink.updateMatrixWorld(true);
    { const tip = W.drink.strawTip(), d = lips.clone().sub(tip); W.drink.position.add(d); W.drink.updateMatrixWorld(true); }
    const gl = W.drink.localToWorld(v3(0, 0.45, 0)), side = W.nearArm;
    reach(c, side, gl.clone().addScaledVector(leftY(PL.yawL), side === W.leftArm ? 0.34 : -0.34), v3(side === W.leftArm ? 1 : -1, -1, 0).applyAxisAngle(v3(0, 1, 0), PL.yawL), 1);
    // eyes: on her; at the napkin; away; back to her (the "mistake")
    const nap = PL.napkin, k1 = t > T.napkin - 0.3 && t < T.napkin + 0.55, k2 = t >= T.napkin + 0.55 && t < T.mistake - 0.45;
    if (k1) { look = nap; gaze = 'down'; fc = 'nervous'; }
    else if (k2) { look = PL.LC.clone().add(v3(-6, 4.5, 8)); gaze = 'left'; fc = 'nervous'; }
    else { look = gH(); fc = t > T.mistake - 0.45 && t < T.slow ? 'focused' : 'neutral'; }
  } else if (t < T.shut) {                              // stands, steps to the umbrella, leans an elbow on its pole
    const up = smooth(T.stand, T.step, t), walk = clamp((t - T.step) / (T.lean - T.step));
    if (t < T.step) {
      sitAv(c, PL.LC, PL.yawL, PL.seatL, t, { lean: 0.16 * (1 - up) });
      c.hips.position.y = lerp(PL.seatL / QS + 0.46, c.hipY, up);
      c.legs.forEach((l, i) => { l.rotation.x = lerp(-1.5, 0, up); c.knee[i].rotation.x = lerp(1.5, 0, up); });
      c.root.position.add(fwdY(PL.yawL).multiplyScalar(-0.5 * up));
      c.torso.rotation.x = lerp(-0.05, 0.25, Math.sin(up * Math.PI));
      look = gH();
    } else {
      const from = PL.LC.clone().addScaledVector(fwdY(PL.yawL), -0.45), p = lp3(from, PL.S, easeInOut(walk)); const y = lerp(PL.yawL, PL.yawS, easeInOut(walk));
      place(c, p, y); legs(c, walk * Math.PI * 2, walk > 0 && walk < 1 ? 0.45 : 0, 0); armsDown(c, 0.05 * Math.sin(walk * 6));
      const ln = smooth(T.lean, T.lean + 0.45, t);
      if (ln > 0) {
        // the cool lean: the whole body tilts toward the pole about the feet, the elbow on the pole, the hand by his head
        const toP = PL.dirS.clone().negate(), side = W.poleArm;
        c.root.rotation.set(0, PL.yawS, 0); c.root.updateMatrixWorld(true);
        const tilt = 0.14 * ln; c.root.rotateOnWorldAxis(fwdY(PL.yawS), tilt * W.tiltSign);
        c.torso.rotation.x = -0.04 * ln;
        const sh = c.arms[side].getWorldPosition(v3());
        reach(c, side, sh.clone().add(v3(0, 0.55, 0)).addScaledVector(toP, 0.35).addScaledVector(fwdY(PL.yawS), 0.35), toP.clone().add(v3(0, -0.35, 0)), ln);
        // slide the body so the elbow rests on the pole's surface
        const el = elbowW(c, side), pole = PL.PU, dx = el.x - pole.x, dz = el.z - pole.z, dd = Math.hypot(dx, dz) || 1, want = 0.13 + 0.3;
        c.root.position.add(v3(dx / dd * (want - dd), 0, dz / dd * (want - dd)).multiplyScalar(ln));
        // the other hand in a pocket-ish rest, one ankle crossed
        const o = 1 - side; c.arms[o].rotation.set(0.15, 0, (o ? -1 : 1) * 0.22 * (W.sx ?? 1)); c.elbow[o].rotation.x = -0.5;
      }
      fc = t > T.lean + 0.2 ? 'smug' : 'neutral'; look = gH();
    }
  } else if (t < T.lift) {                              // in the bell, rigid; reopened: still standing there, arms at his sides
    place(c, PL.S, PL.yawS); legs(c, 0, 0, 0); armsDown(c);
    fc = 'neutral'; look = gH();
    if (t < T.pop + 0.3) { fc = 'shocked'; closed = false; look = null; }
    else if (t < T.gape) { fc = 'neutral'; look = gH(); }
    else if (t < T.swirl + 0.3) { fc = t < T.stream + 0.2 ? 'gasp' : 'shocked'; look = gH(); }
    else if (t < T.hi) { fc = 'surprised'; look = PL.swirlC.clone(); gaze = 'up'; }
    else if (t < T.s9) { const nod = Math.sin(clamp((t - T.nod) / 0.55) * Math.PI); fc = t > T.nod - 0.1 && t < T.s9 ? 'smug' : 'surprised'; look = PL.letters.clone(); c.neck.rotation.x = 0; gaze = 'up'; W.nodK = nod * 0.22; }
    else if (t < T.eagle) { fc = t > T.wide ? 'shocked' : 'surprised'; look = PL.letters.clone(); gaze = t > T.wide ? null : 'up'; }
    else if (t < T.s13) {                               // the transfer: he signs the form on his table
      const sg = smooth(T.sign[0] - 0.35, T.sign[0], t) * (1 - smooth(T.sign[1] + 0.2, T.sign[1] + 0.5, t));
      fc = t < T.slap + 0.4 ? 'surprised' : 'focused'; look = W.formP.clone();
      if (sg > 0) {
        c.torso.rotation.x = 0.32 * sg;
        const s = clamp((t - T.sign[0]) / (T.sign[1] - T.sign[0])), tip = W.form.localToWorld(v3(-0.4 + 0.8 * s, -0.62 + 0.04 * Math.sin(s * 23), 0.02));
        reach(c, W.tableArm, tip.clone().add(v3(0, 0.42, 0)), v3(0, -1, 0.3), sg);
        W.pen.visible = true; W.pen.position.copy(tip).add(v3(0, 0.42, 0)); W.pen.rotation.set(0.35, PL.yawS, 0.2);
      }
      if (t > T.up1) { fc = 'happy'; look = W.tvP.clone(); }
    } else { fc = t > T.hide2 ? 'nervous' : 'shocked'; look = PL.letters.clone(); gaze = 'up'; }
    if (W.nodK) { c.neck.rotation.x += W.nodK; }
  } else if (t < T.splash + 0.15) {                     // carried: the lift, the vortex, the heart, the wave, the drop
    const p = leadCarrier(t); const y = t < T.vortex ? lerp(PL.yawS, PL.yawH, smooth(T.lift + 1.0, T.liftTop, t)) : PL.yawH;
    place(c, p, y); legs(c, 0, 0, 0); armsDown(c);
    fc = t < T.vortex ? 'nervous' : t < T.ecl ? 'focused' : 'neutral'; look = t < T.s19 ? PL.cafeLook.clone() : gH();
    if (t >= T.s19 - 0.1 && t < T.drop + 0.1) {        // both hands, both arms high, beaming
      const k = smooth(T.s19, T.s19 + 0.3, t), w = Math.sin((t - T.s19) * 9);
      for (const sd of [0, 1]) { const sh = c.arms[sd].getWorldPosition(v3()), out = leftY(y).multiplyScalar(sd === W.leftArm ? 1 : -1);
        reach(c, sd, sh.clone().add(v3(0, 2.0, 0)).addScaledVector(out, 0.75 + 0.45 * w * (sd === W.leftArm ? 1 : -1)).addScaledVector(fwdY(y), 0.25), out.clone().add(v3(0, -0.4, 0)), k); }
      fc = t < T.both + 0.25 ? 'grin' : 'happy'; if (t > T.burst) fc = 'shocked';
    }
    if (t >= T.drop) { fc = 'scared'; armsDown(c); }
    if (t > T.splash) c.root.visible = false;
  } else c.root.visible = false;
  W.nodK = 0;
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2, { closed, gaze });
}

// ---- the crush's outfit (ep766 only) ----
// Her coquette outfit is layered clothing the avatar export leaves out: the body textures carry only a near-white blouse,
// a faint plaid band and bare skin on the arms and thighs, so she read as wearing nothing. Repaint her body textures here
// (shared avatar files untouched): a soft pink cardigan over a cream camisole (upper torso, upper arms), a rose plaid
// skirt (lower torso, thighs) and white knee socks (the bare shins). ep765's plaidBottoms() is the same idea.
async function coquetteOutfit(g) {
  const done = new Map();
  const plaid = (x, y) => {
    const u = ((x % 28) + 28) % 28, v = ((y % 28) + 28) % 28;
    let c = [226, 96, 140];
    if (u < 4 || v < 4) c = [242, 150, 182];
    if (u === 14 || v === 14) c = [255, 226, 236];
    if (u < 4 && v < 4) c = [250, 182, 206];
    return c;
  };
  const paint = async (tex) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    if (!/coquette/.test(src)) return null;
    const m = src.match(/t_(UpperTorso|LeftUpperArm|RightUpperArm|LowerTorso|LeftUpperLeg|RightUpperLeg|LeftLowerLeg|RightLowerLeg)\.jpg/); if (!m) return null;
    if (done.has(src)) return done.get(src);
    const part = m[1], skirt = /LowerTorso|UpperLeg/.test(part);
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
    const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2], L = (r + gg + b) / 3;
      if (L < 60) continue;                                            // unused (black) texture area
      const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), sh = Math.min(1.06, Math.max(0.72, L / 222));
      const skin = r - b > 38 && r - gg > 12;
      let c;
      if (/LowerLeg/.test(part)) { if (!skin) continue; c = [252, 246, 242]; }    // white knee socks over the bare shins
      else if (skirt) c = plaid(px, py);
      else if (part === 'UpperTorso' && skin) c = [255, 240, 226];      // the heart neckline: a cream camisole
      else c = skin ? [240, 150, 182] : [246, 168, 196];               // the cardigan (its ruffle detail kept as shading)
      a[i] = Math.min(255, c[0] * sh); a[i + 1] = Math.min(255, c[1] * sh); a[i + 2] = Math.min(255, c[2] * sh);
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY;
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; g.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  let n = 0; for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; n++; } }
  console.warn('coquette outfit on ' + n + ' meshes');
}

// ---- the crush ----
function poseCrush(t) {
  const g = W.crush; rs(g);
  sitAv(g, PL.GC, PL.yawG, PL.seatG, t, { lean: 0.1, ph: 1.2 });
  { const kn = +(Q.get('kn') ?? 0.03); g.legs.forEach((l) => { l.rotation.order = 'YXZ'; l.rotation.y = -Math.sign(l.position.x) * kn; }); }   // knees together
  if (Q.get('notable') && W.tables) W.tables.crush.visible = false;   // debug: see her legs from the front
  const f = fwdY(PL.yawG), hd = H(g);
  let fc = 'neutral', look = null, gaze = 'down';
  // the book: held open in both hands, then down on the table at "She looks up", open on the table at the end
  const down = smooth(T.s18 + 0.05, T.s18 + 0.45, t);
  const held = hd.clone().addScaledVector(f, 1.35).add(v3(0, -1.55, 0)), table = PL.CT.clone().addScaledVector(f, -0.55).setY(PL.tableG + 0.17);
  W.book.position.copy(lp3(held, table, down));
  W.book.rotation.set(0, 0, 0); W.book.rotation.order = 'YXZ'; W.book.rotation.y = PL.yawG + Math.PI; W.book.rotation.x = lerp(-0.95, -Math.PI / 2, down);
  W.book.set(0); W.book.updateMatrixWorld(true);
  const bl = W.book.localToWorld(v3(-1.1, -0.2, 0.08)), br = W.book.localToWorld(v3(1.1, -0.2, 0.08));
  const hk = 1 - smooth(T.s18 + 0.35, T.s18 + 0.6, t);
  if (hk > 0.001) { reach(g, 0, W.sx > 0 ? br : bl, v3(0, -1, 0.2), hk); reach(g, 1, W.sx > 0 ? bl : br, v3(0, -1, 0.2), hk); }
  look = W.book.position.clone().addScaledVector(f, -0.2);
  if (t >= T.glance[0] && t < T.glance[1]) { fc = 'happy'; gaze = null; look = H(W.lead); }
  if (t >= T.s18 + 0.35) {                               // she looks up at the heart, a small smile, one small wave
    look = W.heartP ? W.heartP.clone() : PL.He.clone(); gaze = 'up'; fc = t > T.s18 + 0.8 ? 'happy' : 'neutral';
    const wv = smooth(T.waves - 0.2, T.waves + 0.1, t) * (1 - smooth(T.s19 - 0.1, T.s19 + 0.3, t));
    if (wv > 0) { const sh = g.arms[W.crushWaveArm].getWorldPosition(v3()), out = leftY(PL.yawG).multiplyScalar(W.crushWaveArm === W.leftArmG ? 1 : -1);
      reach(g, W.crushWaveArm, sh.clone().add(v3(0, 0.75, 0)).addScaledVector(out, 0.45 + 0.18 * Math.sin((t - T.waves) * 10)).addScaledVector(f, 0.55), out.clone().add(v3(0, -1, 0)), wv); }
    if (t >= T.s20 - 0.2) { look = PL.hub.clone(); gaze = null; fc = t > T.umb2 ? 'happy' : 'smirk'; }
    else if (t >= T.drop) { look = PL.splashP.clone(); fc = 'surprised'; gaze = null; }
    if (t > T.s18 + 0.6) { // hands rest by the book
      const rl = W.book.localToWorld(v3(-1.5, 0, 0.1)), rr = W.book.localToWorld(v3(1.5, 0, 0.1)), k = smooth(T.s18 + 0.6, T.s18 + 0.9, t);
      const other = 1 - W.crushWaveArm; reach(g, other, (W.sx > 0) === (other === 0) ? rr : rl, v3(0, -1, 0.3), k);
      if (!(t > T.waves - 0.25 && t < T.s19 + 0.3)) reach(g, W.crushWaveArm, (W.sx > 0) === (W.crushWaveArm === 0) ? rr : rl, v3(0, -1, 0.3), k);
    }
  }
  if (look) lookAtP(g, look, 0.85, 1.0);
  face(g, fc, t, 0.55, { gaze });
}

// ---- the villagers ----
function poseVillagers(t) {
  const V = W.V;
  for (const v of Object.values(V)) v.root.visible = true;
  // the barista: at the café door; walks over and pops the umbrella open; later wheels the patio heater over and lights it
  { const v = V.bob, door = PL.door, at = PL.bobUmb;
    let r;
    if (t < T.heater - 0.6) {
      if (t < T.bob) { v.root.position.copy(door); v.root.rotation.set(0, Math.PI * 0.95, 0); v.body('idle', t).fx({}); r = null; }
      else if (t < T.pop + 1.2) {
        r = walkBetween(v, t, T.bob, T.pop - 0.08, door, at, { face: PL.S });
        const k = smooth(T.pop - 0.12, T.pop + 0.12, t) * (1 - smooth(T.pop + 0.55, T.pop + 0.9, t));
        if (k > 0) { v.body('cheer', 0.3, { loop: false }); v.fx({}); armUp(v, 'L', k * 0.25); armUp(v, 'R', k * 0.25); }
      } else r = walkBetween(v, t, T.pop + 1.4, T.pop + 4.6, at, door, { face: Math.PI });
      v.face({ eyes: t > T.pop && t < T.pop + 0.8 ? 'happy' : blinkEyes(t, 3), talk: talkEnvelope(t, [[T.pop + 0.05, T.pop + 0.35]], { seed: 4 }) });
    } else {
      const u = clamp((t - (T.heater - 0.6)) / 1.2), hp = heaterAt(t);
      const behind = hp.clone().add(PL.heaterPush.clone().multiplyScalar(-3.0));
      if (u < 1) { v.root.position.copy(behind); v.root.rotation.set(0, yawTo(behind, hp), 0); v.body('walk', t * 1.3).fx({}); armUp(v, 'L', 0.35, 0.6); armUp(v, 'R', 0.35, 0.6); }
      else { const lk = smooth(T.lit - 0.35, T.lit - 0.05, t) * (1 - smooth(T.lit + 0.3, T.lit + 0.6, t)); v.root.position.copy(behind); v.root.rotation.set(0, yawTo(behind, PL.GC), 0); v.body('idle', t).fx({});
        if (lk > 0) armUp(v, 'R', lk * 0.55, 0.9); }
      v.face({ eyes: t > T.lit ? 'happy' : blinkEyes(t, 3), talk: talkEnvelope(t, [[T.lit + 0.05, T.lit + 0.4]], { seed: 6 }) });
    }
  }
  // the regular: the owl at the corner table behind his newspaper; lowers it to watch the sky
  { const v = V.blathers; sitV(v, PL.OC, PL.yawO, PL.seatO, t, { ph: 0.7 });
    const lw = smooth(T.paper, T.paper + 0.45, t);
    headNod(v, -0.32 * lw); headTurn(v, 0.25 * lw);
    W.paperObj.position.copy(PL.OC).addScaledVector(fwdY(PL.yawO), 1.15 + 0.15 * lw).setY(lerp(PL.paperY, PL.paperY - 1.35, lw)); W.paperObj.rotation.set(-0.15 - 0.9 * lw, PL.yawO, 0, 'YXZ');
    armUp(v, 'L', 0.35 * (1 - lw), 0.8); armUp(v, 'R', 0.35 * (1 - lw), 0.8);
    v.face({ eyes: lw > 0.5 ? 'wide' : blinkEyes(t, 11, 'half') }); }
  // the league official: the eagle in a referee's shirt; slaps the form down, blows the whistle as he moves up one place
  { const v = V.apollo, a = PL.eagleFrom, b = PL.eagleAt;
    if (t < T.eagle - 0.1 || t > T.s13 + 1.5) { v.root.visible = false; }
    else {
      walkBetween(v, t, T.eagle, T.slap - 0.25, a, b, { face: PL.LT });
      const sl = t < T.slap ? smooth(T.slap - 0.3, T.slap - 0.08, t) : 1 - smooth(T.slap, T.slap + 0.12, t);
      if (t > T.slap - 0.32 && t < T.slap + 0.4) { v.body('point', 0.5, { loop: false }).fx({ lean: 0.18 * sl }); armUp(v, 'R', 0.9 * sl, -0.4); }
      if (t > T.whistle - 0.1 && t < T.whistle + 0.6) { v.body('cheer', t - T.whistle, { loop: false }).fx({}); }
      v.face({ eyes: t > T.whistle && t < T.whistle + 0.6 ? 'happy' : blinkEyes(t, 17), talk: talkEnvelope(t, [[T.slap + 0.05, T.slap + 0.3]], { seed: 8 }) });
    } }
  // the promenade onlookers: walking by, they stop and point up at the sky
  [['ankha', 0], ['bianca', 1], ['phil', 2]].forEach(([id, i]) => {
    const v = V[id], a = PL.walkA[i], b = PL.walkB[i], t0 = T.s12 + 0.4 + i * 0.25, t1 = T.s13 - 0.2 + i * 0.15;
    if (t < T.s12 - 1) { v.root.visible = false; return; }
    walkBetween(v, t, t0, t1, a, b, { face: PL.letters });
    const pt = t > t1 + 0.1 && t < T.s14 + 1.5;
    if (pt) { v.body('point', t - t1 - 0.1, { loop: false }).fx({ lean: -0.18 }); armUp(v, 'R', 0.35 * smooth(t1, t1 + 0.4, t), 0.4); }
    v.face({ eyes: pt ? 'wide' : blinkEyes(t, 21 + i) });
  });
}

// ---- the props ----
const heaterAt = (t) => lp3(PL.heaterStart, PL.heaterEnd, easeInOut(clamp((t - (T.heater - 0.6)) / 1.2)));
function clockAt(t) {   // [from, to, k] on the split-flap clock
  const seq = (t0, digits, step) => { for (let i = 0; i < digits.length - 1; i++) { const a = t0 + i * step; if (t < a + step) return [digits[i], digits[i + 1], clamp((t - a) / step)]; } return null; };
  if (t < T.flip9[0]) return ['10', '10', 0];
  if (t < T.flip9[1]) return ['10', ' 9', clamp((t - T.flip9[0]) / (T.flip9[1] - T.flip9[0]))];
  if (t < T.six) return [' 9', ' 9', 0];
  let r = seq(T.six, [' 9', ' 8', ' 7', ' 6'], 0.1); if (t < T.six + 0.3) return r;
  if (t < T.three) return [' 6', ' 6', 0];
  r = seq(T.three, [' 6', ' 5', ' 4', ' 3'], 0.1); if (t < T.three + 0.3) return r;
  if (t < T.zero) return [' 3', ' 3', 0];
  r = seq(T.zero, [' 3', ' 2', ' 1', ' 0'], 0.08); if (t < T.zero + 0.24) return r;
  return [' 0', ' 0', 0];
}
function umbrellaAt(t) {
  const u = W.umb;
  const bend = deg(19.5) * smooth(T.bend, T.shut - 0.05, t);
  let close = smooth(T.shut, T.shut + 0.22, t);
  if (t > T.pop) close = 1 - easeOut(clamp((t - T.pop) / 0.3));
  // a little wobble after it pops open
  const wob = t > T.pop ? 0.06 * Math.exp(-(t - T.pop - 0.3) * 4) * Math.sin((t - T.pop) * 18) * (t > T.pop + 0.3 ? 1 : 0) : 0;
  const shutWob = t > T.shut + 0.22 && t < T.pop ? 0.04 * Math.exp(-(t - T.shut - 0.22) * 6) * Math.sin((t - T.shut) * 22) : 0;
  u.set({ close: clamp(close + shutWob), bend, tilt: wob });
  W.umbClose = close;
}
// the wave against the sea wall: crashes every 3.6 s of spray time; one hangs in the air from "slow right down" to the shockwave
function waveDrops(t) {
  const st = sprayT(t), list = [];
  const crashes = [T.slow - 0.8 - 3.6 * 2, T.slow - 0.8 - 3.6, T.slow - 0.8, T.slow - 0.8 + 3.6, T.slow - 0.8 + 7.2, T.slow - 0.8 + 10.8, T.slow - 0.8 + 14.4];
  crashes.forEach((c0, j) => {
    const a = st - c0; if (a < 0 || a > 3.0) return;
    const x0 = PL.waveX + (R(j * 3 + 1) - 0.5) * 6;
    for (let i = 0; i < 1300; i++) { const r1 = R(i * 7 + j * 131), r2 = R(i * 11 + j * 71 + 3), r3 = R(i * 13 + j * 37 + 5);
      const x = x0 + (r1 - 0.5) * 22, delay = r3 * 0.18;
      list.push({ t: a - delay, p0: v3(x, SEA_Y + 0.5, RAIL_Z - 1.2 - r2 * 1.5), v: v3((r1 - 0.5) * 4, 24 + 14 * r2, -2 - 5 * r3), s: 0.07 + 0.15 * R(i * 5 + j), floor: SEA_Y - 1, grow: 0.3 });
    }
  });
  // the splash where he lands
  if (t > T.splash) { const a = t - T.splash;
    for (let i = 0; i < 700; i++) { const r1 = R(i * 3 + 900), r2 = R(i * 5 + 901), r3 = R(i * 7 + 903), ang = r1 * 6.283, rad = r2 * 1.6;
      list.push({ t: a - r3 * 0.12, p0: PL.splashP.clone().add(v3(Math.cos(ang) * rad, 0.2, Math.sin(ang) * rad)), v: v3(Math.cos(ang) * (2 + 5 * r2), 22 + 26 * (1 - r2) * (0.6 + 0.4 * r3), Math.sin(ang) * (2 + 5 * r2)), s: 0.2 + 0.4 * r3, floor: SEA_Y - 1, grow: 0.5, stretch: 1.4 }); } }
  W.spray.set(list, 32);
  W.splashCol.set(t - T.splash);
}
function propsAt(t, sh) {
  const c = clockAt(t); W.clock.set(c[0], c[1], c[2]);
  umbrellaAt(t);
  // the TV: his row moves up one place
  W.tv.set(smooth(T.up1, T.up1 + 0.45, t));
  // the transfer form: slapped on his table, signed; the clipboard under the eagle's wing
  W.form.visible = t > T.slap - 0.12 && t < T.s14 + 3;
  { const k = smooth(T.slap - 0.12, T.slap, t); W.form.position.copy(W.formP).add(v3(0, 1.4 * (1 - k), 0)); W.form.rotation.set(-Math.PI / 2, 0, PL.yawS + 0.2, 'YXZ'); W.form.rotation.set(-Math.PI / 2 + 0.6 * (1 - k), PL.yawS + Math.PI, 0, 'YXZ');
    W.form.set(clamp((t - T.sign[0]) / (T.sign[1] - T.sign[0]))); }
  // the heater: wheeled over, lit
  { const hp = heaterAt(t); W.heater.position.copy(hp); W.heater.visible = t > T.heater - 0.7; const lit = smooth(T.lit, T.lit + 0.25, t);
    W.flame.material.emissiveIntensity = 0.2 + 5.5 * lit * (1 + 0.08 * Math.sin(t * 21)); W.flameL.intensity = 26 * lit; W.flame.visible = W.heater.visible; }
  // the sea (its time slowed), the shockwave ring, the splash ring
  { const s = W.sea, u = s.u; s.update(tw(t), ctx.camera.position); s.position.y = SEA_Y; u.uSun.value.copy(SUND); u.uIsl.value.set(0, 0, -1e5);
    if (t > T.splash) { u.uRing.value = (t - T.splash) * 14; u.uRingC.value.copy(PL.splashP); }
    else if (t > T.ecl) { const r = (t - T.ecl) * 170; u.uRing.value = r < 1500 ? r : -1; u.uRingC.value.copy(PL.He).setY(SEA_Y); } else u.uRing.value = -1; }
  waveDrops(t);
  // the gull hangs mid-flap; it flies on at "Zero"
  { const g = W.gull, a = tw(t); g.pose(a * 1.0 + 0.3); const p = PL.gull0.clone().add(v3(-7 * (a - T.slow), 0.6 * Math.sin(a * 1.3), 1.2 * (a - T.slow))); g.position.copy(p); g.rotation.set(0, -Math.PI / 2 + 0.2, 0.08 * Math.sin(a)); }
  // the heart's shadow on the café from the eclipse until it bursts
  W.caster.visible = t > T.ecl - 0.05 && t < T.burst;
  W.caster.scale.setScalar(smooth(T.ecl - 0.05, T.ecl + 0.15, t));
  // glitter scales: a ring rolling out from the heart, drifting down
  { const on = t > T.ecl && t < T.zero + 1.0; W.glitter.visible = on;
    if (on) { const a = t - T.ecl, P = W.glitter.geometry.attributes.position, n = P.count, hc = PL.He;
      for (let i = 0; i < n; i++) { const r1 = R(i * 3 + 7), r2 = R(i * 5 + 9), r3 = R(i * 7 + 11), ang = r1 * 6.283, sp = 60 + 120 * r2;
        const d = sp * (1 - Math.exp(-a * 1.4)) / 1.4, el = (r3 - 0.5) * 0.7;
        P.setXYZ(i, hc.x + Math.cos(ang) * Math.cos(el) * d + Math.sin(a * 1.3 + i) * 1.5, hc.y + Math.sin(el) * d * 0.5 - a * (3 + 4 * r3), hc.z + Math.sin(ang) * Math.cos(el) * d); }
      P.needsUpdate = true; W.glitter.material.opacity = 0.9 * (1 - smooth(T.zero - 0.5, T.zero + 1.0, t)); } }
  // the three collar butterflies' source, the stream centres
  void sh;
}

// ---- 40,000 butterflies: every position a pure function of t ----
// states in order: hidden -> (collar trio | puff | stream from the mouth / sleeves) -> swirl -> (queues) -> small sky lines ->
// MARRY / ME -> (the carpet under his feet) -> vortex -> heart -> burst. Each stage blends from the one before over its own,
// per-butterfly staggered window.
const _p = v3(), _q = v3(), _o1 = v3(), _o2 = v3(); let F = { hc: v3() };
function bfSwirl(i, t, out) {
  const B = W.BF, k = W.swK, C = W.swC, r = lerp(10 + 42 * B.r1[i], 60 + 120 * B.r1[i], k), w = (0.32 + 0.22 * B.r3[i]) * (1 - 0.6 * k), th = B.r5[i] * 6.283 + w * t;
  out.set(C.x + r * Math.cos(th), C.y + (B.r2[i] - 0.5) * lerp(30, 95, k) + 2.5 * Math.sin(th * 2 + B.r6[i] * 6), C.z + r * Math.sin(th) * lerp(0.8, 0.35, k));
  return out;
}
function bfHome(i, t, out) {
  bfSwirl(i, t, out);
  const B = W.BF;
  if (B.queue[i] >= 0 && t > T.queue - 0.6) {   // neat queues in mid-air, as if clocking in
    const q = B.queue[i], k = B.slot[i], A = PL.qA[q], Bq = PL.letters, len = A.distanceTo(Bq), u = (((k * 0.85 + 7 * (t - T.queue)) / len) % 1 + 1) % 1;
    _q.copy(A).lerp(Bq, u * 0.85); _q.y += 3 * Math.sin(u * Math.PI);
    const w = smooth(T.queue - 0.6, T.queue + 0.4, t) * (1 - smooth(T.hi + 2.0, T.hi + 3.2, t));
    out.lerp(_q, w);
  }
  return out;
}
function bfPos(i, t, out) {
  const B = W.BF;
  let vis = 1, disp = 0;   // disp: 1 = displayed in letters / the heart (the wings face the viewer)
  // the start
  if (i < 3) {             // three already leaking out of his collar
    const nk = W.neck0, a = t + i * 1.7;
    out.set(nk.x + Math.sin(a * 1.1 + i) * (0.6 + 0.2 * a), nk.y + 0.25 * a + 0.3 * Math.sin(a * 2.3), nk.z + Math.cos(a * 0.9 + i * 2) * (0.6 + 0.2 * a));
    if (t > T.stand) { const k = smooth(T.stand, T.stand + 3, t); out.lerp(bfSwirl(i, t, _p), k); }
  } else if (i < 63) {     // the puff from under the canopy
    const a = t - T.pop - 0.08 - B.r4[i] * 0.15; if (a < 0) return 0;
    const ang = B.r1[i] * 6.283, sp = 3 + 4 * B.r2[i];
    out.set(PL.hub.x + Math.cos(ang) * (2.6 + sp * a), PL.hub.y - 4.5 + (5 + 3 * B.r3[i]) * a - 0.8 * a * a + 0.4 * Math.sin(a * 7 + i), PL.hub.z + Math.sin(ang) * (2.6 + sp * a));
    if (a > 1.2) out.lerp(bfSwirl(i, t, _p), smooth(1.2, 4.0, a));
  } else {
    const a = t - B.te[i]; if (a < 0) return 0;
    const src = B.src[i] === 0 ? W.mouthP : B.src[i] === 1 ? W.cuffP[0] : W.cuffP[1], f = PL.fS;
    // a ribbon: out and up, curling
    const sp = 9 + 8 * B.r2[i], rr = 0.3 + 2.2 * a, ph = B.r5[i] * 6.283 + a * 5;
    out.set(src.x + f.x * sp * a + Math.cos(ph) * rr * 0.6, src.y + (6 + 7 * B.r3[i]) * a + 3.0 * a * a + Math.sin(ph) * rr * 0.5, src.z + f.z * sp * a + Math.sin(ph) * rr * 0.6 - 2 * a);
    if (a > 0.5) out.lerp(bfHome(i, t, _p), smooth(0.5, 2.6, a));
    if (a < 0.08) vis = a / 0.08;
  }
  // the small sky lines
  if (B.ts[i] > 0 && t > B.ts[i]) { const e = easeInOut(clamp((t - B.ts[i]) / 0.75)), g = B.gs[i];
    const tx = W.gS[g * 3], ty = W.gS[g * 3 + 1], tz = W.gS[g * 3 + 2];
    _p.set(tx + 0.15 * Math.sin(t * 3 + i), ty + 0.15 * Math.cos(t * 2.7 + i), tz); _p.y += Math.sin(e * Math.PI) * 4;
    out.lerp(_p, e); disp = e; }
  // MARRY / ME, big
  if (B.tb[i] > 0 && t > B.tb[i]) { const e = easeInOut(clamp((t - B.tb[i]) / 0.8)), g = B.gb[i];
    _p.set(W.gB[g * 3] + 0.2 * Math.sin(t * 3 + i), W.gB[g * 3 + 1] + 0.2 * Math.cos(t * 2.5 + i), W.gB[g * 3 + 2]);
    out.lerp(_p, e); disp = Math.max(disp * (1 - e), e); }
  // the carpet under his feet
  if (B.carpet[i] && t > T.lift - 0.5) { const e = smooth(T.lift - 0.5 + B.r4[i] * 0.4, T.lift + 0.3 + B.r4[i] * 0.4, t);
    const f = W.footP, ang = B.r1[i] * 6.283, rad = Math.sqrt(B.r2[i]) * 2.3;
    _p.set(f.x + Math.cos(ang) * rad + 0.12 * Math.sin(t * 9 + i), f.y - 0.25 - B.r3[i] * 1.1 * (1 - rad / 2.6) + 0.1 * Math.sin(t * 7 + i * 3), f.z + Math.sin(ang) * rad);
    out.lerp(_p, e); disp *= 1 - e; }
  // the vortex round him, then the heart
  if (t > T.vortex - 0.2) {
    const e = smooth(T.vortex - 0.2 + B.r4[i] * 0.8, T.vortex + 0.6 + B.r4[i] * 0.8, t);
    if (e > 0) { const hc = F.hc, r0 = 5 + 20 * B.r1[i], s = clamp((t - T.vortex) / (T.form - T.vortex)), r = lerp(r0, 4 + 11 * B.r1[i], s), th = B.r5[i] * 6.283 + (2.2 + 1.5 * (1 - B.r1[i])) * (t - T.vortex) * 1.6;
      _p.copy(hc).addScaledVector(PL.exh, Math.cos(th) * r).addScaledVector(PL.nh, Math.sin(th) * r * 0.85).addScaledVector(PL.eyh, (B.r2[i] - 0.5) * 22 * (1 - s * 0.5) + 2 * Math.sin(th * 2));
      out.lerp(_p, e); disp *= 1 - e; }
    const eh = smooth(T.form - 0.15 + B.r6[i] * 0.3, T.form + 0.3 + B.r6[i] * 0.3, t);
    if (eh > 0) { const hc = F.hc;
      _p.copy(hc).addScaledVector(PL.exh, B.hx[i] * 15).addScaledVector(PL.eyh, B.hy[i] * 15).addScaledVector(PL.nh, B.hz[i] * 1.4);
      _p.x += 0.12 * Math.sin(t * 4 + i); _p.y += 0.12 * Math.cos(t * 3.3 + i);
      if (t > T.burst) { const a = t - T.burst - B.r4[i] * 0.12; if (a > 0) { const dx = B.hx[i], dy = B.hy[i], dl = Math.hypot(dx, dy) + 0.05, sp = 9 + 16 * B.r2[i], d = sp * (1 - Math.exp(-a * 1.1)) / 1.1;
        _p.addScaledVector(PL.exh, dx / dl * d).addScaledVector(PL.eyh, dy / dl * d + a * 1.5).addScaledVector(PL.nh, (B.r3[i] - 0.4) * d * 0.8); if (a > 1.6) vis *= 1 - clamp((a - 1.6) / 1.2); } }
      out.lerp(_p, eh); disp = Math.max(disp, eh) * (t > T.burst ? 1 - smooth(T.burst, T.burst + 0.4, t) : 1); }
  }
  B.disp = disp;
  return vis;
}
function butterfliesAt(t) {
  const bf = W.bf, B = W.BF, n = NB; let cx = 0, cy = 0, cz = 0, cn = 0;
  bf.U.uT.value = t;
  const dt = 1 / 120;
  const camP = ctx.camera.position, F0 = { hc: heartC(t) }, F1 = { hc: heartC(t + dt) };
  W.swK = smooth(T.queue - 0.3, T.queue + 2.2, t); W.swC = lp3(PL.swirlC, PL.letters.clone().add(v3(0, 14, -75)), W.swK);   // the cloud draws back behind the queues, then behind the words
  for (let i = 0; i < n; i++) {
    F = F0; const vis = bfPos(i, t, _o1); const disp = B.disp;
    if (!(vis > 0)) { bf.place(i, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0); continue; }
    const px = _o1.x, py = _o1.y, pz = _o1.z;
    let fx, fy, fz, ux, uy, uz;
    if (disp > 0.9) { fx = PL.dispUp.x; fy = PL.dispUp.y; fz = PL.dispUp.z; ux = PL.dispN.x; uy = PL.dispN.y; uz = PL.dispN.z;
      if (t > T.vortex) { fx = PL.eyh.x; fy = PL.eyh.y; fz = PL.eyh.z; ux = PL.nh.x; uy = PL.nh.y; uz = PL.nh.z; } }
    else { F = F1; bfPos(i, t + dt, _o2); fx = _o2.x - px; fy = _o2.y - py; fz = _o2.z - pz; if (fx * fx + fy * fy + fz * fz < 1e-8) { fx = Math.sin(B.r5[i] * 6.28); fz = Math.cos(B.r5[i] * 6.28); fy = 0; }
      ux = 0.2 * Math.sin(t * 3 + i); uy = 1; uz = 0.2 * Math.cos(t * 2.3 + i); }
    // size: small near his face, bigger in the sky (they read at a distance), display size in the letters
    const dc = Math.hypot(px - camP.x, py - camP.y, pz - camP.z);
    let s = (0.2 + 0.18 * smooth(4, 60, dc) + 0.45 * smooth(80, 300, dc)) * (0.8 + 0.4 * B.r3[i]);
    if (disp > 0) s = lerp(s, i % 2 ? 0.95 : 0.8, disp * (t > T.vortex ? 0.45 : 1));
    if (i < 3 || (t < T.stream + 1 && i < 63)) s = 0.32;
    s *= vis * smooth(0.8, 2.5, dc);   // never one over the lens
    bf.place(i, px, py, pz, fx, fy, fz, ux, uy, uz, s);
    if (i % 97 === 0 && i > 62) { cx += px; cy += py; cz += pz; cn++; }
  }
  bf.done();
  W.bfCentre = cn ? v3(cx / cn, cy / cn, cz / cn) : null;
}
// the one that lands on her open book at the end
function lander(t) {
  const m = W.landBf; m.visible = t > T.s20 - 0.3;
  if (!m.visible) return;
  W.book.updateMatrixWorld(true);
  const spot = W.book.localToWorld(v3(0.55, 0.2, 0.36)), from = spot.clone().add(v3(-5, 3.5, -4)), u = clamp((t - (T.s20 - 0.3)) / (T.land - T.s20 + 0.3));
  const e = easeOut(u), p = lp3(from, spot, e); p.y += Math.sin(e * Math.PI) * 1.2 + (u < 1 ? 0.15 * Math.sin(t * 13) : 0);
  m.position.copy(p); m.rotation.set(0, PL.yawG + 0.5 + (u < 1 ? 0.6 * Math.sin(t * 3) : 0), 0);
  const fl = u < 1 ? 0.9 : 0.35 + 0.35 * Math.sin((t - T.land) * 4);
  m.children[0].rotation.z = fl; m.children[1].rotation.z = -fl;
}

// ---- shots (9:16: the 4:5 / vertical medium framing first, action wide with full bodies) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0(), f, t1: () => 0 });
  const LH = () => H(W.lead), GH = () => H(W.crush);
  const at = (p, d, y = 0) => p.clone().add(d).add(v3(0, y, 0));
  // 1: frame 0, medium-wide from the sea side: her at her table under the clock, him at the next one mid-sip
  add('open', () => 0, (u) => ({ pos: v3(+(Q.get('o0x') || 1.2) + u * 0.3, +(Q.get('o0y') || 3.8), +(Q.get('o0z') || -9) + u * 0.4), look: v3(1.0, +(Q.get('o0ly') || 5.2), 8), fov: +(Q.get('o0f') || 64), focus: v3(0, 0, 5) }));
  // 2: medium on him: eyes to the napkin and away; the pastry case's label beside him
  add('napkin', () => T.s1, (u) => { const l = PL.LC; return { pos: at(l, PL.medL.clone().multiplyScalar(1), 4.9 - u * 0.2), look: at(l, v3(0, 0, 0), 3.4).addScaledVector(PL.pastryDir, 0.9), fov: 58, focus: l }; });
  // 3: insert: the label
  add('label', () => T.napkin + 0.35, (u) => ({ pos: PL.labelP.clone().addScaledVector(PL.labelN, 3.2 - u * 0.25).add(v3(0, 0.3, 0)), look: PL.labelP.clone(), fov: 44, focus: PL.labelP }));
  // 4: back on him: "This is a mistake"
  add('mistake', () => T.mistake - 0.45, (u) => { const l = LH(); return { pos: at(l, PL.medL.clone().multiplyScalar(0.8), -0.4), look: at(l, v3(0, -0.6, 0)), fov: 50 - u * 2, focus: PL.LC }; });
  // 5: time slows: from the café side, out to sea: the frozen wave behind the railing, the gull mid-flap
  add('slowWide', () => T.slow, (u) => ({ pos: v3(5.5 - u * 0.6, 9.2, 21.5), look: v3(-5.5, 5.6, -18), fov: 60, focus: v3(-2, 0, -6) }));
  // 6: the clock flips, slowly, to 9
  add('clock9', () => T.flip9[0] - 0.12, (u) => ({ pos: PL.clockP.clone().add(v3(1.2, -2.2, -14 + u * 0.6)), look: PL.clockP.clone().add(v3(0, -0.6, 0)), fov: 40, focus: PL.clockP }));
  // 7: he stands, cool, and leans on the umbrella pole
  add('stand', () => T.stand, (u) => ({ pos: at(PL.S, PL.leanCam, 0), look: at(PL.S, v3(0, 3.4, 0)).addScaledVector(PL.dirS, -0.6), fov: 56, focus: PL.S }));
  // 8: it snaps shut over him
  add('shut', () => T.shut - 0.12, (u) => ({ pos: at(PL.S, PL.shutCam, 0), look: at(PL.S, v3(0, 4.2, 0)), fov: 58 - u * 2, focus: PL.S }));
  // 9: hold: the closed umbrella with legs; the barista strolls in
  add('held', () => T.s4, (u) => ({ pos: at(PL.S, PL.heldCam.clone().multiplyScalar(1 - u * 0.06), 0), look: at(PL.S, v3(0, 3.6, 0)), fov: 54, focus: PL.S }));
  // 10: he pops it open: still standing there; a puff of butterflies; (the crush beyond, the two-frame glance)
  add('reopen', () => T.pop - 0.3, (u) => ({ pos: at(PL.S, PL.popCam, 0), look: at(PL.S, v3(0, 4.4, 0)).lerp(PL.GC.clone().setY(4), 0.18), fov: 60, focus: PL.S }));
  // 11: close: he opens his mouth; butterflies stream out of it and his sleeves
  add('mouth', () => T.s6, (u) => { const l = LH(); return { pos: at(l, PL.faceCam, -0.5 + u * 0.1), look: at(l, v3(0, -0.85, 0)), fov: 52 + u * 4, focus: PL.S }; });
  // 12: the stream: wider, from his side, the sky starting to speckle
  add('speckle', () => T.forty - 0.7, (u) => ({ pos: at(PL.S, PL.streamCam, 0), look: at(PL.S, v3(0, 7 + 4 * u, 0)).addScaledVector(PL.fS, 8), fov: 64, focus: PL.S }));
  // 13: wide, looking up: the swirl over the café
  add('swirl', () => T.swirl, (u) => ({ pos: v3(8 - u * 2, 3.2, 12), look: PL.swirlC.clone().add(v3(0, -2, 0)), fov: 72, focus: v3(0, 0, 2) }));
  // 14: queues, clocking in
  add('queues', () => T.queue, (u) => ({ pos: v3(-14 + u, 4.0, 18), look: lp3(PL.swirlC, PL.letters, 0.35).add(v3(0, 4, 0)), fov: 66, focus: v3(-4, 0, 5) }));
  // 15: HI across the sky; him below (over the shoulder)
  add('hi', () => T.hi, (u) => ({ pos: at(PL.S, PL.overCam, 0).add(v3(0, u * 0.4, 0)), look: PL.letters.clone().add(v3(0, PL.lineY[0] * 0.75, 0)), fov: 50, focus: PL.S }));
  // 16: he nods: good
  add('nod', () => T.nod - 0.25, (u) => { const l = LH(); return { pos: at(l, PL.nodCam, -1.2), look: at(l, v3(0, -0.6, 0)), fov: 50, focus: PL.S }; });
  // 17: line after line
  add('lines', () => T.lines, (u) => ({ pos: v3(4 + u * 0.5, 3.6, 12), look: PL.letters.clone().add(v3(0, 6, 0)), fov: 54 - u * 2, focus: v3(0, 0, 5) }));
  // 18: his eyes go wide
  add('wide', () => T.wide, (u) => { const l = LH(); return { pos: at(l, PL.nodCam.clone().multiplyScalar(0.8), -0.7), look: at(l, v3(0, -0.4, 0)), fov: 44 - u * 3, focus: PL.S }; });
  // 19: the clock: 6
  add('clock6', () => T.six - 0.1, (u) => ({ pos: PL.clockP.clone().add(v3(-1.5, -1.8, -13 + u * 0.5)), look: PL.clockP.clone().add(v3(0, -0.5, 0)), fov: 40, focus: PL.clockP }));
  // 20: the TV over the counter: the league table
  add('tv', () => T.tv, (u) => ({ pos: W.tvP.clone().add(v3(0.6 - u * 0.4, -1.2, -12.5 + u * 0.8)), look: W.tvP.clone().add(v3(0, 0.5, 0)), fov: 44, focus: W.tvP }));
  // 21: the eagle slaps a transfer form on his table
  add('form', () => T.s12 - 0.05, (u) => ({ pos: at(PL.LT, PL.formCam, 0), look: at(PL.LT, v3(0, 3.0, 0)).lerp(PL.S, 0.35).setY(3.4), fov: 58, focus: PL.LT }));
  // 22: he signs
  add('sign', () => T.sign[0] - 0.1, (u) => ({ pos: W.formP.clone().add(PL.signCam), look: W.formP.clone().add(v3(0, 0.6, 0)), fov: 46, focus: PL.LT }));
  // 23: the TV: up one place, a tiny fanfare
  add('tvUp', () => T.up1 - 0.45, (u) => ({ pos: W.tvP.clone().add(v3(0.4, -1.2, -13 + u * 0.4)), look: W.tvP.clone().add(v3(0, 0.5, 0)), fov: 44, focus: W.tvP }));
  // 24: wide from the promenade: MARRY / ME over the sea; the passers-by stop and point
  add('prom', () => T.s13 - 0.1, (u) => ({ pos: PL.promCam.clone().add(v3(u * 1.2, 0, 0)), look: PL.letters.clone().add(v3(8, -12, 0)), fov: 66, focus: PL.walkB[1] }));
  // 25: the owl lowers his newspaper
  add('owl', () => T.paper - 0.35, (u) => ({ pos: at(PL.OC, PL.owlCam, 0), look: at(PL.OC, v3(0, 3.0, 0)), fov: 50 - u * 2, focus: PL.OC }));
  // 26: the butterflies pour under him and lift him off the terrace
  add('liftLow', () => T.lift, (u, t) => { const p = leadCarrier(t); return { pos: at(PL.S, PL.liftCam, 0), look: p.clone().add(v3(0, 2.2, 0)), fov: 60, focus: PL.S }; });
  // 27: wide: up past the umbrella, in front of the letters
  add('liftWide', () => T.lift + 1.45, (u, t) => { const p = leadCarrier(t); return { pos: v3(-1, 4.0, 3.5), look: lp3(p, PL.letters, 0.12).add(v3(0, 2, 0)), fov: 70, focus: v3(-4, 0, 0) }; });
  // 28: the clock: 3
  add('clock3', () => T.three - 0.1, (u) => ({ pos: PL.clockP.clone().add(v3(1.0, -1.6, -12.5 + u * 0.6)), look: PL.clockP.clone().add(v3(0, -0.5, 0)), fov: 40, focus: PL.clockP }));
  // 29: CLIMAX: the vortex of wings round him (a slow orbit, wide: his full body)
  add('vortex', () => T.vortex, (u, t) => { const h = heartC(t), a = -0.45 + 0.7 * u; return { pos: h.clone().add(v3(46 * Math.sin(a), -18, 46 * Math.cos(a))), look: h.clone().add(v3(0, -1, 0)), fov: 64, focus: PL.cafeC }; });
  // 30: the hold: the heart, him at its centre
  add('heart', () => T.hold - 0.05, (u, t) => { const h = heartC(t); return { pos: h.clone().addScaledVector(PL.nh, 56 - u * 2).add(v3(0, 6, 0)), look: h.clone().add(v3(0, -0.5, 0)), fov: 56, focus: PL.cafeC }; });
  // 31: from the terrace: it slides across the sun (the heart-shaped eclipse corona impact frame)
  add('eclipse', () => T.slide - 0.1, (u, t) => { const lk = lp3(heartC(t).sub(PL.Ecam).normalize(), SUND, 0.45 + 0.55 * smooth(T.slide, T.ecl, t)); return { pos: PL.Ecam.clone(), look: PL.Ecam.clone().addScaledVector(lk, 50).add(v3(0, -8, 0)), fov: 74, focus: PL.cafeC }; });
  // 32: wide: the shockwave of scales over the sea, the wave crashes, the café in the heart's shadow
  add('shock', () => T.ecl + 0.75, (u) => ({ pos: v3(-34 + u * 2, 30, 52), look: v3(4, 4, -8), fov: 62, focus: PL.cafeC }));
  // 33: in the heart's shadow, the barista wheels a patio heater over and lights it
  add('heater', () => T.heater, (u) => ({ pos: at(PL.GC, PL.heaterCam, 0), look: at(PL.GC, v3(1.2, 3.8, 0)), fov: 58, focus: PL.GC }));
  // 34: the clock: 0; colour floods back from it
  add('clock0', () => T.zero - 0.1, (u) => ({ pos: PL.clockP.clone().add(v3(0.4, -3.0, -16 + u * 0.4)), look: PL.clockP.clone().add(v3(0, -2.0, 0)), fov: 50, focus: PL.clockP }));
  // 35: medium on her: she lowers the book, looks up, smiles, one small wave
  add('crushUp', () => T.s18, (u) => { const g = GH(); return { pos: at(g, PL.crushCam, -1.0), look: at(g, v3(0, -0.9, 0)).add(v3(0, u * 0.2, 0)), fov: 52, focus: PL.GC }; });
  // 36: in the heart: he waves back with both hands
  add('waveBack', () => T.s19, (u, t) => { const l = H(W.lead); return { pos: l.clone().addScaledVector(PL.nh, 17 - u * 0.8).add(v3(0, -1.2, 0)), look: l.clone().add(v3(0, -1.0, 0)), fov: 44, focus: PL.cafeC, fill: true }; });
  // 37: the heart bursts; he hangs there a beat
  add('burst', () => T.burst - 0.15, (u, t) => { const h = heartC(t); return { pos: h.clone().addScaledVector(PL.nh, 40).add(v3(0, -8, 0)), look: h.clone().add(v3(0, -4, 0)), fov: 62, focus: PL.cafeC }; });
  // 38: the drop, past the railing, into the sea
  add('fall', () => T.drop + 0.1, (u, t) => ({ pos: PL.fallCam.clone(), look: lp3(PL.splashP.clone().add(v3(0, 14, 0)), leadCarrier(Math.min(t, T.splash)).add(v3(0, 2, 0)), 0.5), fov: 64, focus: PL.cafeC }));
  // 39: the splash
  add('splash', () => T.splash - 0.12, (u) => ({ pos: PL.splashP.clone().add(v3(14, 22, 44)), look: PL.splashP.clone().add(v3(0, 6, 0)), fov: 50, focus: PL.cafeC }));
  // 40: her table: a butterfly lands on the open book; she looks at the (still bent) umbrella and smiles
  add('book', () => T.s20, (u) => { const g = GH(); return { pos: at(g, PL.bookCam, -1.6 + u * 0.1), look: at(g, v3(0, -1.6, 0)).addScaledVector(fwdY(PL.yawG), 0.9), fov: 54, focus: PL.GC }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour: the world drains to mono from "slow right down" to "Zero" ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (t < T.slow || t > T.zero + 0.55) return cm.set({ mono: 0 });
  const k = smooth(T.slow - 0.02, T.slow + 0.25, t);
  const base = { mono: 0.88 * k, tint: '#cfdcf0', tintAmt: 0.25, contrast: 1.18, keepSat: 1.15 };
  if (t >= T.zero) {   // colour floods back from the clock
    const r = 1.6 * easeOut(clamp((t - T.zero) / 0.5)), cp = PL.clockP.clone().project(ctx.camera);
    return cm.set({ ...base, burst: { x: cp.x * 0.5 + 0.5, y: cp.y * 0.5 + 0.5, r, soft: 0.1, ring: 0.7, ringColour: '#ffb8d8' } });
  }
  void sh;
  return cm.set(base);
}

// ---- the clipping probe (?clipchk=1): seated / touching characters against the furniture and the umbrella ----
function clipCheck(t) {
  const out = [], p = v3();
  const who = [['lead', W.lead.root], ['crush', W.crush.root], ['owl', W.V.blathers.model], ['bob', W.V.bob.model], ['eagle', W.V.apollo.model]];
  const vols = W.clipVols;
  for (const [id, root] of who) {
    if (!root.visible || (root.parent && !root.parent.visible)) continue;
    root.updateMatrixWorld(true); const worst = {};
    root.traverse((o) => { if (!o.isMesh || !o.visible || o.userData.noAO) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld);
        for (const v of vols) { const d = v.depth(p, t); if (d > 0 && (!worst[v.name] || d > worst[v.name][0])) worst[v.name] = [d, o.name || o.parent?.name || '', p.clone()]; } } });
    Object.entries(worst).forEach(([b, [d, mn, q]]) => out.push(`${id}/${b}:${d.toFixed(2)}(${mn}@${q.toArray().map((x) => x.toFixed(1)).join(',')})`));
  }
  console.warn('CLIP', t.toFixed(2), out.length ? out.join(' ') : 'none');
}
function buildClipVols() {
  const V = [];
  const cyl = (name, c, r, y0, y1) => V.push({ name, depth: (p) => { if (p.y < y0 || p.y > y1) return 0; const d = r - Math.hypot(p.x - c.x, p.z - c.z); return d > 0 ? Math.min(d, p.y - y0, y1 - p.y) : 0; } });
  for (const [nm, ch] of Object.entries(W.chairs)) { const c = ch.position, sy = ch.userData.seatY, r = ch.userData.r;
    cyl(`seat_${nm}`, c, r - 0.08, sy - 0.14 + 0.03, sy - 0.05);                  // the seat (a 0.09 sink into the cushion allowed)
    const bk = ch.localToWorld(v3(0, 0, ch.userData.backZ)); cyl(`back_${nm}`, bk, 0.55, sy + 0.4, sy + 1.6); }
  for (const [nm, tb] of Object.entries(W.tables)) { const c = tb.position, ty = tb.userData.topY; cyl(`top_${nm}`, c, tb.userData.r - 0.04, ty - 0.12, ty); cyl(`post_${nm}`, c, 0.13, 0.1, ty - 0.1); }
  cyl('pole', PL.PU, 0.13, 0.35, 4.0);
  // the closed bell: inside its fabric is where he must be (vertices beyond the bell's inner radius are through it)
  V.push({ name: 'bell', depth: (p, t) => { if ((W.umbClose ?? 0) < 0.95) return 0; const hub = W.umb.hub.getWorldPosition(v3()); const y = p.y - hub.y; if (y > 0 || y < -5.7) return 0;
    const r = Math.hypot(p.x - hub.x, p.z - hub.z), rb = W.umb.bellR(y); return r > rb - 0.1 && r < rb + 0.25 ? 0.25 - Math.abs(r - rb) : 0; } });
  return V;
}

function renderAt(t) {
  W.scene.updateMatrixWorld(true); W.heartP = heartC(t);
  poseLead(t); poseCrush(t); poseVillagers(t);
  W.scene.updateMatrixWorld(true);
  // the butterflies' sources (from his pose)
  { const c = W.lead, hd = H(c), hf = v3(0, 0, 1).applyQuaternion(c.head.getWorldQuaternion(new THREE.Quaternion()));
    W.mouthP = hd.clone().addScaledVector(hf, W.faceZ).add(v3(0, W.lipY, 0)); W.cuffP = [handW(c, 0), handW(c, 1)];
    W.neck0 = c.neck.getWorldPosition(v3()).addScaledVector(hf, 0.35).add(v3(0, -0.15, 0)); W.footP = c.root.position.clone(); }
  propsAt(t);
  lander(t);
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50, focus: v3(o[3], 0, o[5]) }; } }
  { const cc = Q.get('cc'); if (cc) {   // two-angle close stills: cc=t:who,yaw,dist,h;...
    for (const part of cc.split(';')) { const [tt, rest] = part.split(':'); if (Math.abs(+tt - t) > 0.004) continue; const [who, yaw, dist, h] = rest.split(','); const tgt = who === 'lead' ? W.lead.root.position : who === 'crush' ? W.crush.root.position : W.V[who].root.position;
      const a = deg(+yaw), d = +dist; sh = { ...sh, pos: tgt.clone().add(v3(Math.sin(a) * d, +h, Math.cos(a) * d)), look: tgt.clone().add(v3(0, +h * 0.6, 0)), fov: 40, focus: tgt.clone() }; } } }
  applyEnv(ctx, ENV);
  W.focus = sh.focus || null;
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  if (Q.get('vis')) { W.crush.root.updateMatrixWorld(true); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse)); console.warn('VIS ' + t.toFixed(4) + ' ' + (W.crush.root.visible && fr.intersectsBox(new THREE.Box3().setFromObject(W.crush.root)) ? 1 : 0)); }   // debug: is the crush in the frame
  W.fill.intensity = sh.fill ? 60 : 0; if (sh.fill) W.fill.position.copy(sh.pos).add(v3(0, 2, 0));
  butterfliesAt(t);
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('dbgkids')) W.scene.children.forEach((o, i) => console.warn('KID', i + ':' + o.type + ':' + (o.name || '') + ':' + o.visible + ':' + o.position.toArray().map((x) => x.toFixed(1)).join(',')));
  if (Q.get('hides')) { const sg = W.scene.getObjectByName('set'); const [a0, a1] = Q.get('hides').split('-').map(Number); sg.children.forEach((o, i) => { if (i >= a0 && i < a1) o.visible = false; }); if (Q.get('dbgkids')) sg.children.forEach((o, i) => console.warn('SETKID', i, o.type, o.name, o.position.toArray().map((x) => x.toFixed(1)).join(','), o.children.length)); }
  if (Q.get('hide')) for (const i of Q.get('hide').split(',').map(Number)) if (W.scene.children[i]) W.scene.children[i].visible = false;
  if (Q.get('dbgheat')) { W.scene.traverse((o) => { if (o.name === 'patio-heater') { let vis = true, p = o; const ch = []; while (p) { vis = vis && p.visible; ch.push(p.name || p.type); p = p.parent; } const b = new THREE.Box3().setFromObject(o); console.warn('HEAT', ch.join('<'), vis, o.getWorldPosition(v3()).toArray().map((x) => x.toFixed(2)).join(','), b.min.toArray().map((x) => x.toFixed(1)).join(','), b.max.toArray().map((x) => x.toFixed(1)).join(','), o.parent === W.heater, o.parent?.parent === W.heater); } }); }
  if (Q.get('dbgpick')) { const [x, y] = Q.get('dbgpick').split(',').map(Number), rc = new THREE.Raycaster(); W.scene.updateMatrixWorld(true); rc.setFromCamera(new THREE.Vector2(x, y), ctx.camera); const visc = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
    const hs = rc.intersectObjects(W.scene.children, true).filter((h) => !h.object.isSkinnedMesh && visc(h.object)).slice(0, 8).map((h) => { let o = h.object, path = []; while (o && path.length < 6) { path.push((o.name || o.type) + (o.userData?.pf ? '[' + o.userData.pf + ']' : '')); o = o.parent; } const ob = h.object, mt = [].concat(ob.material)[0]; return h.distance.toFixed(1) + ' ' + ob.geometry.type + '/' + ob.geometry.attributes.position.count + '/' + (mt.color?.getHexString()) + '/' + (mt.map?.name || mt.map?.image?.src?.slice(-30) || '') + '/' + JSON.stringify(ob.parent?.userData || {}).slice(0, 60) + ' ' + path.join('<') + ' ' + h.point.toArray().map((v) => v.toFixed(2)).join(','); });
    console.warn('PICK', hs.join(' | ')); }
  if (Q.get('dbgfind')) { const [x, y, z, r] = Q.get('dbgfind').split(',').map(Number), q = v3(x, y, z), b = new THREE.Box3(), out = [];
    W.scene.traverse((o) => { if (!o.isMesh || !o.visible || o.isInstancedMesh) return; b.setFromObject(o); if (b.distanceToPoint(q) < r && b.max.y < 0.6) out.push((o.parent?.parent?.name || '') + '/' + (o.name || o.parent?.name || o.type) + ':' + [].concat(o.material)[0].color?.getHexString() + ':' + b.getCenter(v3()).toArray().map((x) => x.toFixed(1)).join(',')); });
    console.warn('FIND', out.slice(0, 40).join(' | ')); }
  // the optical post: the heart-shaped eclipse corona (2 frames), the shockwave of scales
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  const hp = W.hpass.uniforms; hp.uAmt.value = 0; hp.uGlow.value = 0;
  if (sh.name === 'eclipse' || sh.name === 'shock') {
    const hc = heartC(t), c0 = hc.clone().project(ctx.camera), top = hc.clone().addScaledVector(PL.eyh, 15).project(ctx.camera), bot = hc.clone().addScaledVector(PL.eyh, -15).project(ctx.camera);
    hp.uC.value.set(c0.x * 0.5 + 0.5, c0.y * 0.5 + 0.5); hp.uS.value = Math.abs(top.y - bot.y) * 0.5 / 1.55;
    if (sh.name === 'eclipse') { hp.uAmt.value = t >= T.ecl && t < T.ecl + 2 / 60 ? 1 : 0; hp.uGlow.value = t > T.ecl ? 0.8 * Math.exp(-(t - T.ecl) * 2.5) : 0.25 * smooth(T.ecl - 0.35, T.ecl, t); }
    K.setImpactTargetWorldPos(im, hc, ctx.camera); const sw = K.remap(t, T.ecl, T.ecl + 0.9); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.045 * (1 - sw) : 0;
  }
  colourAt(t, sh.name);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.ecl, 0.6, 0.9), sk(T.splash, 0.4, 0.4), sk(T.shut, 0.2, 0.15));
  const steady = t < 3 || !['vortex', 'eclipse', 'shock', 'splash'].includes(sh.name);
  frame(ctx, t, sh, { steady, shake, shadowSpan: ['shock', 'vortex', 'heart', 'eclipse', 'burst', 'fall', 'splash', 'slowWide', 'prom', 'liftWide', 'swirl', 'queues', 'lines', 'hi'].includes(sh.name) ? 90 : 34, captionsOff: T.end - 0.02 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep766', { look: 'pro', avatars: [LEAD, CRUSH] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.12; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #6dff7e; } #cap .orange { color: #ff9f2e; } #cap .pink { color: #ff7ac8; }'; document.head.appendChild(st); }
  // the sun's shadow box follows the shot's subject
  { const sT = ctx.sun.target.position, sP = ctx.sun.position, cT = sT.copy.bind(sT), cP = sP.copy.bind(sP); sT.copy = (v) => cT(W.focus || v); sP.copy = (v) => cP(W.focus || v); }
  ctx.sky.mesh.visible = false;
  const FACES = ['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'gasp', 'grin', 'scared', 'smirk', 'blink'];
  await loadAlti(FACES);
  await loadGaze(['neutral', 'nervous', 'focused', 'happy', 'smirk', 'surprised', 'smug', 'shocked'], ['down', 'left', 'up']);
  await loadVillagers(VILS);
  await loadPF(PF766);
  // ---- the cast ----
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: LEAD, alti: true, skin: '#e2bea0', caustic: false, scale: QS }); scene.add(c.root);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); W.lead = c;
  const g = makeCharacter({ avatar: CRUSH, alti: true, skin: '#f5d6be', caustic: false, scale: QS }); scene.add(g.root);
  g.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(g); g.m = measure(g); W.crush = g;
  await coquetteOutfit(g);
  U.skinGlow = 0.1;
  { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftArm = W.sx > 0 ? 0 : 1; W.leftArmG = W.leftArm;
  // the tech mask and the fringe in front of the face go (the Alti face must read, the mouth must open): head-local cut
  const cutFront = (ch, loFrac, label) => { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); const hInv = new THREE.Matrix4().copy(ch.head.matrixWorld).invert(), box3 = new THREE.Box3();
    ch.headParts?.forEach((m) => { m.geometry.computeBoundingBox(); box3.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld))); });
    let cut = 0, tot = 0;
    if (!box3.isEmpty()) { const cz = (box3.min.z + box3.max.z) / 2, Hh = box3.max.y - box3.min.y, top = box3.min.y + Hh * 0.8, lo = box3.min.y + Hh * loFrac, hx = (box3.max.x - box3.min.x) / 2, cx = (box3.min.x + box3.max.x) / 2;
      ch.head.traverse((m) => { if (!m.isMesh || ch.headParts.includes(m) || m === ch.faceSheet || m.userData.noAO) return; const M = new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld), gg = m.geometry.clone(), q = gg.attributes.position, n = gg.index ? gg.index.count : q.count, keep = [], vv = new THREE.Vector3();
        const inBox = (i) => { vv.fromBufferAttribute(q, i).applyMatrix4(M); return vv.z > cz + 0.05 && vv.y < top && vv.y > lo && Math.abs(vv.x - cx) < hx * 0.92; };
        for (let i = 0; i < n; i += 3) { const ids = gg.index ? [gg.index.getX(i), gg.index.getX(i + 1), gg.index.getX(i + 2)] : [i, i + 1, i + 2]; tot++; if (ids.some(inBox)) cut++; else keep.push(...ids); }
        if (keep.length < n) { gg.setIndex(keep); m.geometry = gg; } }); }
    console.warn('cut', label, cut, 'of', tot, 'head triangles; head box', JSON.stringify([box3.min.toArray().map((x) => +x.toFixed(2)), box3.max.toArray().map((x) => +x.toFixed(2))]));
    return box3; };
  const hb = cutFront(c, +(Q.get('cutlo') || 0.0), 'lead');
  cutFront(g, 0.28, 'crush');
  // the face's front and lip height (head-local -> world offsets at rest)
  { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const hd = H(c); const fb = new THREE.Box3().setFromObject(c.faceSheet || c.head); W.faceZ = Math.max(0.5, fb.max.z - hd.z + 0.02); W.lipY = (fb.min.y + (fb.max.y - fb.min.y) * 0.3) - hd.y;
    console.warn('face sheet z', W.faceZ.toFixed(2), 'lip dy', W.lipY.toFixed(2), 'head box', JSON.stringify(hb.min.toArray().map((x) => +x.toFixed(2)))); }
  const box = new THREE.Box3().setFromObject(c.root); W.leadH = box.max.y - box.min.y;
  const VU = 0.8 * W.leadH;
  W.V = {}; for (const id of VILS) { const v = makeVillager(id, { unit: VU }); v.bones = {}; scene.add(v.root); W.V[id] = v; }
  // ---- the places ----
  PL.seatL = c.m.foot + c.m.shin - 0.46 * QS + 0.05; PL.seatG = g.m.foot + g.m.shin - 0.46 * QS + 0.05;
  PL.seatO = PL.seatL;
  PL.tableL = PL.seatL + 1.45; PL.tableG = PL.seatG + 1.45;
  console.warn('lead', JSON.stringify(c.m), 'height', W.leadH.toFixed(2), 'seat', PL.seatL.toFixed(2), '| crush', JSON.stringify(g.m), 'seat', PL.seatG.toFixed(2));
  PL.LC = v3(-3.6, 0, 7.4); PL.GC = v3(3.9, 0, 3.6);
  PL.yawL = yawTo(PL.LC, PL.GC); PL.yawG = Math.PI;
  PL.LT = PL.LC.clone().addScaledVector(fwdY(PL.yawL), 2.3); PL.CT = PL.GC.clone().addScaledVector(fwdY(PL.yawG), 2.3);
  { const sea = v3(Math.cos(PL.yawL), 0, -Math.sin(PL.yawL)).multiplyScalar(-1); const L = leftY(PL.yawL); const toSea = L.z < 0 ? L : L.clone().negate();
    PL.S = PL.LC.clone().addScaledVector(toSea, 2.4).addScaledVector(fwdY(PL.yawL), 0.4); void sea; }
  PL.yawS = yawTo(PL.S, PL.GC); PL.fS = fwdY(PL.yawS);
  { const L = leftY(PL.yawS), toSea = L.z < 0 ? L : L.clone().negate(); PL.PU = PL.S.clone().addScaledVector(toSea, 4.6 * Math.sin(deg(19.5))); PL.dirS = PL.S.clone().sub(PL.PU).setY(0).normalize();
    W.tiltSign = 1; W.poleSideLeft = L.z < 0; }
  W.poleArm = W.poleSideLeft ? W.leftArm : 1 - W.leftArm; W.poleLeg = W.poleArm; W.tableArm = 1 - W.poleArm; W.nearArm = 1 - W.leftArm;
  W.crushWaveArm = 1 - W.leftArm;
  // the tilt toward the pole: rotating about his forward axis by +a tips his up vector toward his right... check sign once
  { const f = fwdY(PL.yawS), up = v3(0, 1, 0).applyAxisAngle(f, 0.2), toP = PL.dirS.clone().negate(); W.tiltSign = up.dot(toP) > 0 ? 1 : -1; }
  PL.hub = PL.S.clone().setY(4.0 + 4.6 * Math.cos(deg(19.5)));
  PL.napkin = PL.LT.clone().addScaledVector(fwdY(PL.yawL), -0.6).addScaledVector(leftY(PL.yawL), 0.55).setY(PL.tableL + 0.02);
  PL.door = v3(-1.5, 0, 16.0); PL.bobUmb = PL.S.clone().addScaledVector(v3(PL.dirS.z, 0, -PL.dirS.x), -2.95);   // beside the bell, clear of his empty chair
  PL.OC = v3(15.5, 0, 9.0); PL.yawO = Math.PI + 0.25; PL.OT = PL.OC.clone().addScaledVector(fwdY(PL.yawO), 2.2);
  PL.eagleFrom = v3(-16, 0, 15); PL.eagleAt = PL.LT.clone().add(v3(0.7, 0, 2.9));
  PL.walkA = [v3(-58, 0, -6.5), v3(-61, 0, -9.0), v3(-64, 0, -7.0)]; PL.walkB = [v3(-36.6, 0, -6.6), v3(-39.2, 0, -9.2), v3(-41.8, 0, -7.0)];
  PL.heaterStart = v3(-1.0, 0, 15.5); PL.heaterEnd = PL.GC.clone().add(v3(3.2, 0, -0.3)); PL.heaterPush = PL.heaterEnd.clone().sub(PL.heaterStart).setY(0).normalize();
  PL.cafeC = v3(0, 0, 8); PL.cafeLook = v3(2, 3, 6);
  PL.waveX = -9; PL.gull0 = v3(-4, 9.5, -24);
  PL.swirlC = v3(-6, 30, -48);
  // the sky letters: a plane over the sea facing the terrace
  PL.letters = v3(-14, 60, -215);
  { const V0 = v3(0, 5, 6), d3 = PL.letters.clone().sub(V0).normalize(), ex = v3(-d3.z, 0, d3.x).normalize(), ey = new THREE.Vector3().crossVectors(ex, d3).normalize();
    PL.lex = ex; PL.ley = ey; PL.dispN = d3.clone().negate(); PL.dispUp = ey.clone(); PL.sky = PL.letters.clone(); }
  // the eclipse: the camera on the terrace, the heart where it covers the painted sun
  PL.Ecam = v3(3.2, 4.0, 0.8);
  PL.He = PL.Ecam.clone().addScaledVector(SUND, 62);
  { const D = SUND, ex = v3(-D.z, 0, D.x).normalize(), ey = new THREE.Vector3().crossVectors(ex, D).normalize(); PL.exh = ex; PL.eyh = ey; PL.nh = D.clone().negate(); }
  PL.Hc0 = v3(-12, 28, -52);
  PL.top = PL.Hc0.clone().addScaledVector(PL.eyh, -2.6).addScaledVector(PL.nh, 1.8);
  PL.yawH = yawTo(v3(0, 0, 0), PL.nh.clone().setY(0));
  PL.splashP = leadCarrierInit();
  // camera offsets (shots)
  { const f = fwdY(PL.yawL), L = leftY(PL.yawL); PL.medL = f.clone().multiplyScalar(7.2).addScaledVector(L, 2.2); PL.pastryDir = L.clone().negate(); }
  PL.leanCam = PL.fS.clone().multiplyScalar(7.6).addScaledVector(PL.dirS, -2.6).add(v3(0, 4.2, 0));
  PL.shutCam = PL.fS.clone().multiplyScalar(10.5).addScaledVector(PL.dirS, -5.5).add(v3(0, 4.6, 0));
  PL.heldCam = PL.fS.clone().multiplyScalar(-2.5).addScaledVector(PL.dirS, -10.5).add(v3(0, 3.6, 0));
  PL.popCam = PL.fS.clone().multiplyScalar(-8.5).addScaledVector(PL.dirS, -6.5).add(v3(0, 4.8, 0));
  PL.faceCam = PL.fS.clone().multiplyScalar(3.6).addScaledVector(PL.dirS, -1.2);
  PL.streamCam = PL.fS.clone().multiplyScalar(-6).addScaledVector(PL.dirS, -6.5).add(v3(0, 2.8, 0));
  PL.overCam = PL.fS.clone().multiplyScalar(-4.2).addScaledVector(PL.dirS, 1.6).add(v3(0, 6.0, 0)).add(v3(0, 0, 4.5));
  PL.nodCam = PL.fS.clone().multiplyScalar(4.0).addScaledVector(PL.dirS, -2.4).add(v3(0, 0, -1.0));
  PL.formCam = PL.fS.clone().multiplyScalar(-1.5).add(v3(0, 5.6, -8.5));
  PL.signCam = v3(-2.6, 4.6, -4.6);
  PL.promCam = v3(-42.5, 4.0, 7.5);
  PL.owlCam = fwdY(PL.yawO).multiplyScalar(6.8).addScaledVector(leftY(PL.yawO), 2.2).add(v3(0, 4.4, 0));
  PL.liftCam = PL.fS.clone().multiplyScalar(5).addScaledVector(PL.dirS, -6).add(v3(0, 0.9, -3));
  PL.heaterCam = v3(2.6, 4.6, -9.5);
  PL.crushCam = v3(1.3, 0.2, -6.8);
  PL.bookCam = v3(-2.4, 2.4, -7.2);
  PL.fallCam = v3(-14, 7.5, -2);
  // ---- the set ----
  await buildSet(scene);
  // ---- props ----
  W.drink = icedDrink(); scene.add(W.drink);
  W.nap = napkin(); W.nap.position.copy(PL.napkin); W.nap.rotation.y = 0.4; scene.add(W.nap);
  W.book = book(); scene.add(W.book);
  W.pen = pen(); scene.add(W.pen);
  W.form = transferForm(); scene.add(W.form);
  W.formP = PL.LT.clone().addScaledVector(PL.S.clone().sub(PL.LT).setY(0).normalize(), 0.75).setY(PL.tableL + 0.03);
  W.paperObj = newspaper(); scene.add(W.paperObj);
  { const b = new THREE.Box3(); W.V.blathers.root.position.set(0, 0, 0); W.V.blathers.body('sit', 0).fx({}); W.V.blathers.root.updateMatrixWorld(true); b.setFromObject(W.V.blathers.model); PL.paperY = sitAt(W.V.blathers, PL.seatO) + (b.max.y - b.min.y) * 0.72; }
  // villager props: the barista's apron, the eagle's stripes, clipboard and whistle
  { const v = W.V.bob; const ap = apron(1.25 * VU / 4.5, 1.25 * VU / 4.5); const sp = bone(v, 'Spine_2') || bone(v, 'Spine_1'); if (sp) { v.root.updateMatrixWorld(true); sp.add(ap); const ws = sp.getWorldScale(v3()); ap.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); ap.position.set(0, 0, 0); ap.quaternion.copy(sp.getWorldQuaternion(new THREE.Quaternion()).invert()); ap.position.copy(sp.worldToLocal(v3(0, v.height * 0.34, v.height * 0.2))); } W.apron = ap; }
  { const v = W.V.apollo; const st = stripes(); v.model.traverse((o) => { if (!o.isMesh) return; [].concat(o.material).forEach((m) => { if (/top|shirt|cloth|tops/i.test(m.name)) { m.map = st; m.color = new THREE.Color('#ffffff'); m.needsUpdate = true; } }); });
    const cb = clipboard(); const wing = bone(v, 'Hand_L') || bone(v, 'Arm_2_L'); if (wing) { wing.add(cb); const ws = wing.getWorldScale(v3()); cb.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); } W.clipboard = cb;
    const wh = whistle(); const hd = bone(v, 'Head'); if (hd) { hd.add(wh); const ws = hd.getWorldScale(v3()); wh.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); wh.position.set(0, -0.05 / ws.y, 0.4 / ws.z); } }
  // seated depth of the owl (for the chair back)
  for (const v of [W.V.blathers]) { v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); v.body('sit', 0).fx({}); v.root.updateMatrixWorld(true); let z0 = 1e9; const p = v3(); v.model.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); if (p.y > 0.3) z0 = Math.min(z0, p.z); } }); v.sitBack = -z0; console.warn('owl sitBack', v.sitBack.toFixed(2)); }
  // the umbrella
  W.umb = umbrella({ H: 8.6, joint: 4.0, R: 6.0 }); W.umb.group.position.copy(PL.PU); W.umb.group.rotation.y = Math.atan2(-PL.dirS.z, PL.dirS.x); scene.add(W.umb.group);
  // the clock, the label, the TV
  W.clock = flipClock(); W.clock.position.copy(PL.clockP); scene.add(W.clock); W.clock.rotation.y = Math.PI;
  // the league table (portraits from the two leads' faces)
  const pHer = portrait({ skin: '#f5d6be', hair: '#3a2a1c', face: 'happy', bows: true }), pHim = portrait({ skin: '#e2bea0', hair: '#f4f4f4', face: 'nervous', white: true });
  W.tv = leagueScreen({ her: pHer, him: pHim }); W.tv.position.copy(W.tvP).add(v3(0, 0, -0.16)); W.tv.rotation.y = Math.PI; scene.add(W.tv);
  // the heater
  W.heater = new THREE.Group(); scene.add(W.heater); { const m = pf('patio-heater-1559f3', { parent: W.heater }); void m; const b = new THREE.Box3().setFromObject(W.heater); const top = b.max.y;
    W.flame = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.16, 8, 32), new THREE.MeshStandardMaterial({ color: '#ff8a3a', emissive: '#ff6a1a', emissiveIntensity: 0.2, roughness: 0.4 })); W.flame.rotation.x = Math.PI / 2; W.flame.position.y = top - 0.9; W.heater.add(W.flame);
    W.flameL = new THREE.PointLight('#ff9a50', 0, 22, 1.6); W.flameL.position.y = top - 1.4; W.heater.add(W.flameL); console.warn('heater h', top.toFixed(2)); }
  // the sea, the wave spray, the gull
  W.sea = sea(scene); W.sea.userData.noAO = false;
  W.spray = spray(scene, 6000); W.splashCol = splashColumn(); W.splashCol.position.copy(PL.splashP).setY(SEA_Y - 1.2); scene.add(W.splashCol);
  W.gull = await gull(3.4 * 1.1); scene.add(W.gull);
  // the butterflies
  W.bf = butterflies(NB); scene.add(W.bf);
  W.landBf = (() => { const g2 = new THREE.Group(); const tex = W.bf.material.map; for (const sd of [1, -1]) { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: '#ff6fa8', emissive: '#ff3d7f', emissiveIntensity: 0.4 }));
    m.geometry.translate(0.21 * sd, 0, 0); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, sd > 0 ? 0.5 + uv.getX(i) * 0.5 : uv.getX(i) * 0.5); m.rotation.x = -Math.PI / 2; p.add(m); g2.add(p); } scene.add(g2); return g2; })();
  setupButterflies();
  // the heart's shadow caster and the glitter
  W.caster = heartCaster(26); W.caster.position.copy(PL.cafeC).addScaledVector(SUNL, 55); W.caster.lookAt(W.caster.position.clone().add(SUNL)); scene.add(W.caster);
  { const n = 4000, gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const glint = K.createStarGlintTexture ? K.createStarGlintTexture() : null;
    W.glitter = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.8, map: glint, color: '#ffd6ec', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); W.glitter.frustumCulled = false; W.glitter.userData.noAO = true; scene.add(W.glitter); }
  W.fill = new THREE.PointLight('#ffe8d8', 0, 40, 1.4); scene.add(W.fill);
  // ---- the sky: Ponlai's clear-day ring, their sun at yaw 30 (per-plate gains: no seam columns) ----
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60 + SKY_OFF, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.sky = skyRing(scene, plates, { gain: 1.0, sea: '#2d649e', low: '#6a97cb', top: '#4a86d2', fadeTop: 0.35 }); }
  // sprites: no fog chunk (heightFog's fog_vertex needs 'transformed')
  scene.traverse((o) => { if (o.isSprite || o.isPoints) o.material.fog = false; });
  W.shots = shots();
  W.clipVols = buildClipVols();
  // ---- the finish: Ponlai height haze over the sea, metered exposure, the edge-aware local tone, a daylight grade ----
  W.hf = heightFog(scene, { colour: '#cddff0', density: 0.0011, top: 2.0, falloff: 0.014 });
  W.pl = installPonlai(ctx, { key: 0.24, strength: 0.4, maxEV: 0.6,
    localTone: { hinge: 0.2, high: 0.26, low: 0.16, width: 100 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.995, 0.985], shadows: { tint: [-0.004, 0.002, 0.012], sat: 0.96 }, mids: { tint: [0.004, 0.002, -0.002], sat: 1.04 }, highs: { tint: [0.01, 0.006, -0.006], sat: 0.97 },
      contrast: 0.08, bands: [{ hue: 32, width: 26, chroma: 0.06, bright: 0.01 }] } });
  { const m = W.pl.hdr.material, re = /float b = 0\.0, w = 0\.0;[\s\S]*?b = b \/ w \* 0\.75 \+ log2\(L\) \* 0\.25;/;
    if (!re.test(m.fragmentShader)) console.warn('ponlook halo patch: pattern not found');
    else { m.fragmentShader = m.fragmentShader.replace(re, `float lc = log2(L), b = lc, w = 1.0;
      for (int i = 0; i < 24; i++) { float k = mod(float(i), 3.0); float a = float(i) * 0.2618 + k * 0.37;
        float r = k < 0.5 ? width : (k < 1.5 ? width * 0.6 : width * 0.3);
        vec2 o = px * r * vec2(cos(a), sin(a)); float l = log2(max(luma(texture2D(tDiffuse, vUv + o).rgb * ev), 1e-5));
        float dl = l - lc, wt = exp(-dl * dl * 0.78); b += l * wt; w += wt; }
      b = b / w * 0.75 + lc * 0.25;`); m.needsUpdate = true; } }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.hpass = heartPass(); ctx.composer.addPass(W.hpass);
  W.cm = installColorMono(ctx);
  for (const o of [W.lead.root, W.crush.root, W.bf, W.book, W.drink, W.pen, W.landBf]) W.cm.keep(o);
  monoMask();
  { const off = (Q.get('off') || '').split(','); if (off.includes('hdr')) W.pl.hdr.enabled = false; if (off.includes('lut')) W.pl.lut.enabled = false; if (off.includes('gtao') && ctx.pro) ctx.pro.gtao.enabled = false; if (off.includes('mono')) W.cm.pass.enabled = false; }
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  for (let i = 0; i < W.shots.length; i += 10) console.warn('shots ' + W.shots.slice(i, i + 10).map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn('PL', JSON.stringify(Object.fromEntries(Object.entries(PL).filter(([, v]) => v && v.isVector3).map(([k, v]) => [k, v.toArray().map((x) => +x.toFixed(2))]))));
  window.__ep766 = { W, THREE, ctx, T, PL };
  return expose(ctx, renderAt, 0.4, T);
}
function leadCarrierInit() { const h = PL.Hc0.clone(); void h; const p = PL.Ecam.clone().addScaledVector(SUND, 62).addScaledVector(PL.eyh, -2.6).addScaledVector(PL.nh, 1.8); return v3(p.x, SEA_Y, p.z); }

// the set: the promenade deck, the sea wall, the café row, the terrace furniture
async function buildSet(scene) {
  const g = new THREE.Group(); g.name = 'set'; scene.add(g);
  const conc = new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.92 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(220, 16, 110), conc); deck.position.set(0, -8.02, -14.3 + 55); deck.receiveShadow = true; deck.castShadow = true; g.add(deck);
  const wallTex = new THREE.MeshStandardMaterial({ color: '#b9b2a3', roughness: 0.95 });
  const coping = new THREE.Mesh(new THREE.BoxGeometry(220, 0.6, 1.2), new THREE.MeshStandardMaterial({ color: '#e3ddd0', roughness: 0.8 })); coping.position.set(0, -0.1, -14.0); coping.receiveShadow = true; g.add(coping);
  void wallTex;
  // paving
  { const list = []; for (let x = -95.2; x <= 95.2; x += 13.6) for (let z = -7.5; z <= 52; z += 13.6) list.push({ x, z }); pfMany('promenade-paving-tile-5656ce', list, g); }
  // the railing along the sea edge
  { const list = []; for (let x = -95.2; x <= 95.2; x += 13.6) list.push({ x, z: RAIL_Z + 0.35 }); pfMany('balustrade-railing-run-2be0d5', list, g); }
  // the café row: three storefronts, the café in the middle
  const sb = pfBox('cafe-storefront-unit-443728'); const sw = (sb.max.x - sb.min.x) * PFS, sd = (sb.max.z - sb.min.z) * PFS;
  console.warn('storefront', JSON.stringify([sb.min.toArray().map((x) => +x.toFixed(2)), sb.max.toArray().map((x) => +x.toFixed(2))]));
  const FRONT = 17.0, ry = +(Q.get('sfry') ?? Math.PI);
  const zc = FRONT + sd / 2;
  for (const [i, x] of [[0, 0], [1, -sw - 0.2], [2, sw + 0.2]]) { const m = pf('cafe-storefront-unit-443728', { x, z: zc, ry, parent: g }); if (i) m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.offsetHSL(i === 1 ? 0.08 : -0.06, 0, 0.02); } }); }
  PL.front = FRONT; PL.clockP = v3(+(Q.get('clx') || 4.6), +(Q.get('cly') || 13.6), FRONT - 0.5);
  W.tvP = v3(-5.5, 9.2, FRONT + 6.5);
  pf('cafe-counter-d8b226', { x: -5.5, z: FRONT + 7.5, ry, parent: g });
  { const bz = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.55, 0.3), new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.35, metalness: 0.3 })); bz.position.copy(W.tvP).add(v3(0, 0, 0.05)); g.add(bz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1.2), bz.material); arm.position.copy(W.tvP).add(v3(0, 0, 0.75)); g.add(arm); }
  // the café's sign
  { const s = label('TIDE CAFÉ', 'coffee · iced tea · pastries', 9, 2.4); s.position.set(0, +(Q.get('signy') || 19.6), FRONT - 0.45); s.rotation.y = Math.PI; g.add(s); }
  // the pastry case beside the lead, with its label
  { const pp = PL.LC.clone().addScaledVector(PL.pastryDir, 3.2).addScaledVector(fwdY(PL.yawL), -1.6); pp.z = Math.max(pp.z, 9.5); const pc = pf('pastry-display-case-8bcce5', { x: pp.x, z: pp.z, ry: Math.PI + 0.35, parent: g });
    const b = new THREE.Box3().setFromObject(pc); const lb = label('SWEET NOTHINGS', 'whispered to order', 2.9, 0.9); const n = v3(0, 0, -1).applyAxisAngle(v3(0, 1, 0), 0.35); lb.position.set(pp.x, b.max.y + 0.62, pp.z).addScaledVector(n, (b.max.z - b.min.z) * 0.3); lb.rotation.y = Math.PI + 0.35; lb.rotation.x = 0; g.add(lb);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.6, roughness: 0.35 })); post.position.copy(lb.position).add(v3(0, -0.6, 0)); g.add(post);
    PL.labelP = lb.position.clone(); PL.labelN = n.clone(); }
  // the hero tables and chairs (built in code: exact measures for the clipping probe)
  W.chairs = {}; W.tables = {};
  const chairAt = (name, p, yaw, seatY) => { const ch = bistroChair({ seatY }); ch.position.copy(p); ch.rotation.y = yaw; g.add(ch); ch.updateMatrixWorld(true); W.chairs[name] = ch; return ch; };
  const tableAt = (name, p, topY) => { const tb = bistroTable({ topY }); tb.position.copy(p); g.add(tb); W.tables[name] = tb; return tb; };
  chairAt('lead', PL.LC, PL.yawL, PL.seatL); tableAt('lead', PL.LT, PL.tableL);
  chairAt('crush', PL.GC, PL.yawG, PL.seatG); tableAt('crush', PL.CT, PL.tableG);
  chairAt('owl', PL.OC, PL.yawO, PL.seatO); tableAt('owl', PL.OT, PL.tableL);
  W.chairBackR = 0.95 * 0.72;
  // a cup on the owl's table
  { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 16), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.4 })); cup.position.copy(PL.OT).setY(PL.tableL + 0.22); cup.castShadow = true; g.add(cup); }
  // background furniture, parasols, planters, lamps, benches, a bin
  for (const [x, z, r] of [[-17, 3, 0.3], [-15, 13, 1.2], [14, -5, 2.0], [24, 8, 0.8], [-27, -4, 2.6], [30, -6, 1.1]]) pf('cafe-table-set-1868d1', { x, z, ry: r, parent: g });
  for (const [x, z] of [[-17, 3], [14, -5], [24, 8], [-27, -4]]) pf('cafe-parasol-61a313', { x, z, parent: g }).traverse((o) => { if (o.isSkinnedMesh) o.visible = false; });   // the skinned valance loses its bones in the clone: it drew an orange octagon at the origin
  for (const x of [-12, -6, 6, 12]) pf('flower-planter-550bfb', { x, z: FRONT - 1.6, parent: g });
  for (const x of [-72, -22, 22, 60]) pf('seafront-lamp-post-28bada', { x, z: RAIL_Z + 1.6, parent: g });
  for (const x of [-48, -24]) pf('back-to-back-promenade-8c153b', { x, z: -2.5, ry: Math.PI / 2, parent: g });
  pf('seafront-litter-bin-2e001f', { x: -30.5, z: RAIL_Z + 1.8, parent: g });
  for (const x of [-9, 9]) pf('cafe-wall-sconce-1ee40b', { x, y: 8.5, z: FRONT - 0.2, ry, parent: g });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// the butterflies' per-instance constants, the glyph targets, the heart targets
function setupButterflies() {
  const n = NB, B = { r1: new Float32Array(n), r2: new Float32Array(n), r3: new Float32Array(n), r4: new Float32Array(n), r5: new Float32Array(n), r6: new Float32Array(n),
    te: new Float32Array(n), src: new Uint8Array(n), queue: new Int16Array(n).fill(-1), slot: new Int16Array(n), ts: new Float32Array(n), gs: new Int32Array(n), tb: new Float32Array(n), gb: new Int32Array(n),
    carpet: new Uint8Array(n), hx: new Float32Array(n), hy: new Float32Array(n), hz: new Float32Array(n), disp: 0 };
  const h = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < n; i++) { B.r1[i] = h(i * 1.13 + 1); B.r2[i] = h(i * 2.31 + 2); B.r3[i] = h(i * 3.17 + 3); B.r4[i] = h(i * 4.71 + 4); B.r5[i] = h(i * 5.53 + 5); B.r6[i] = h(i * 6.67 + 6);
    const k = (i - 63) / Math.max(1, n - 63); B.te[i] = T.stream + 2.2 * Math.pow(Math.max(0, k), 0.85); B.src[i] = B.r6[i] < 0.5 ? 0 : B.r6[i] < 0.75 ? 1 : 2; }
  // queues: every third butterfly
  const NQ = 44; PL.qA = []; for (let q = 0; q < NQ; q++) { const a = q / NQ * 6.283; PL.qA.push(PL.swirlC.clone().add(v3(Math.cos(a) * 34, (h(q + 50) - 0.5) * 22, Math.sin(a) * 26))); }
  let qk = 0; for (let i = 63; i < n; i += 3) { B.queue[i] = qk % NQ; B.slot[i] = Math.floor(qk / NQ); qk++; }
  // the small lines
  PL.lineY = [30, 15, 1, -14];
  const small = [{ text: 'HI', y: 30, h: 12 }, { text: 'NICE BOOK', y: 15, h: 9 }, { text: 'I LIKE YOUR BOWS', y: 1, h: 7.5 }, { text: 'MARRY ME', y: -14, h: 9 }];
  const bigL = [{ text: 'MARRY', y: 17, h: 26 }, { text: 'ME', y: -17, h: 26 }];
  const fit = (lines, target) => { const p1 = glyphPoints(lines, 1.0); const step = Math.sqrt(p1.length / target); return glyphPoints(lines, step); };
  const sp = fit(small, +(Q.get('nsmall') || 9000)), bp = fit(bigL, +(Q.get('nbig') || 18000));
  const toW = (pts) => { const a = new Float32Array(pts.length * 3); pts.forEach((q, k) => { const w = PL.letters.clone().addScaledVector(PL.lex, q[0]).addScaledVector(PL.ley, q[1]); a.set([w.x, w.y, w.z], k * 3); }); return a; };
  W.gS = toW(sp); W.gB = toW(bp);
  const starts = [T.hi - 0.9, T.lines - 1.2, T.lines - 0.8, T.lines - 0.4];
  // small targets: the queue butterflies first, then the rest
  const order = []; for (let i = 63; i < n; i += 3) order.push(i); for (let i = 64; i < n; i++) if ((i - 63) % 3) order.push(i);
  sp.forEach((q, k) => { const i = order[k % order.length]; B.gs[i] = k; B.ts[i] = starts[q[2]] + 0.7 * q[3] + 0.15 * B.r4[i]; });
  const used = new Set(order.slice(0, sp.length)), bigOrder = order.slice(0, sp.length); for (let k = 0; bigOrder.length < bp.length && k < n; k++) { const i = 63 + ((k * 7919) % (n - 63)); if (!used.has(i)) { used.add(i); bigOrder.push(i); } }
  bp.forEach((q, k) => { const i = bigOrder[k]; B.gb[i] = k; B.tb[i] = T.big + 0.45 * q[3] + 0.2 * B.r4[i]; });
  // the carpet: 3000 that are in no letter
  let cn = 0; for (let i = n - 1; i > 63 && cn < 3000; i--) if (!B.tb[i] && !B.ts[i]) { B.carpet[i] = 1; cn++; }
  // the heart: area-filling points (heart space x -1..1)
  for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let k = 0; k < 40; k++) { x = h(i * 7.7 + k * 1.31) * 2 - 1; y = h(i * 3.9 + k * 2.17) * 2.1 - 1.05; if (inHeart(x, y)) break; }
    B.hx[i] = x; B.hy[i] = y; B.hz[i] = Math.abs(x) < 0.2 && y > -0.22 && y < 0.24 ? -1 - B.r3[i] * 0.5 : (B.r3[i] - 0.5) * 2; }
  W.BF = B;
  console.warn('butterflies', n, 'small', sp.length, 'big', bp.length, 'carpet', cn);
}

// colormono's own mask pass replaced for this episode: the mask draws each mesh with a black / white copy of its own kind,
// so the butterflies' alpha-tested, vertex-flapped wings keep their real shape (the shared pass's scene.overrideMaterial drew
// every butterfly as a flat square of colour)
function monoMask() {
  const cm = W.cm, pass = cm.pass, maskRT = cm.maskRT, LAYER = cm.layer, { renderer, scene, camera } = ctx;
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, toneMapped: false });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false, depthFunc: THREE.LessEqualDepth, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  const bfMat = (k) => { const m = new THREE.MeshBasicMaterial({ map: W.bf.material.map, alphaTest: 0.5, side: THREE.DoubleSide, fog: false, toneMapped: false, color: k ? 0xffffff : 0x000000 });
    if (k) { m.depthFunc = THREE.LessEqualDepth; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; }
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = W.bf.U.uT; sh.uniforms.uFlap = W.bf.U.uFlap;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFl; uniform float uT, uFlap;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float fa = (0.35 + 0.95 * sin(uT * 19.0 * aFl.y + aFl.x)) * uFlap; float sgn = sign(position.x + 1e-5); float ax = abs(position.x); transformed = vec3(sgn * ax * cos(fa), ax * sin(fa), position.z);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb = vec3(${k ? '1.0' : '0.0'});`); };
    m.customProgramCacheKey = () => 'bfmask' + k; return m; };
  W.bf.userData.maskB = bfMat(0); W.bf.userData.maskW = bfMat(1);
  const see = (m) => [].concat(m).some((x) => x && (x.transparent && x.opacity < 0.98 || x.depthWrite === false || x.visible === false || x.colorWrite === false));
  const renderMask = () => {
    const bg = scene.background, lm = camera.layers.mask, au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, prevRT = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    const hid = [], meshes = [];
    scene.traverse((x) => { if (!x.visible) return; if (x.isSprite || x.isPoints || x.isLine || (x.isMesh && see(x.material) && !x.userData.maskB)) { x.visible = false; hid.push(x); } else if (x.isMesh) meshes.push(x); });
    const mats = meshes.map((x) => x.material);
    scene.background = null; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true); renderer.autoClear = false;
    meshes.forEach((x) => { x.material = x.userData.maskB || black; });
    renderer.render(scene, camera);
    for (const x of hid) if (x.isMesh && x.layers.isEnabled(LAYER)) { x.visible = true; meshes.push(x); mats.push(x.material); }
    meshes.forEach((x) => { x.material = x.userData.maskW || white; });
    camera.layers.set(LAYER); renderer.render(scene, camera);
    meshes.forEach((x, i) => { x.material = mats[i]; });
    camera.layers.mask = lm; scene.background = bg; renderer.shadowMap.autoUpdate = au; renderer.autoClear = ac;
    for (const x of hid) x.visible = true;
    renderer.setRenderTarget(prevRT); renderer.setClearColor(cc, ca);
  };
  pass.render = (r, wb, rb, dt, mask) => { if (pass.uniforms.useMask.value > 0.5) renderMask(); ShaderPass.prototype.render.call(pass, r, wb, rb, dt, mask); };
}
