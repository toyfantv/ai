// GHOST-05 "When the Crying Gets Quiet" (Ghost Stories Around the World, video 5; a fictional adaptation of the Pontianak legend).
// Amir and Daniel take the shortcut home along a kampung road through banana groves. White flowers on the path; a woman crying,
// loud and far away; they walk faster and the crying gets quieter, and she gets closer: a white shape far off in the grove, then
// one between the leaves beside them, then her hair on Daniel's shoulder. Amir raises his torch: she hangs upside down from the
// branch over the road, her hair down to their shoulders. She lowers her head between them; and she has stopped crying.
// The rule reads without sound: the crying is captioned at the top of the frame in a size that shrinks as she gets closer.
// Set: engine/kampung.js; the ghost: engine/pontianak.js; sky: Ponlai midnight plates at infinity (nightglass.js seaSky).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, noise1, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, NIGHT } from '../engine/stage.js';
import { dust } from '../engine/atmos.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany, S as PFS } from '../engine/shadowtown.js';
import { torch as makeTorch } from '../engine/watchhut.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { kampung, oldTree, pathFlowers, stiltHouse, sodiumLamp, wires, RW, KP_PF } from '../engine/kampung.js';
import { retex, isSkin, lum, ghostFaceTexture, longHair, drapeStrands, legWrap, fallenHem, tieBand } from '../engine/pontianak.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const AV = { amir: 'farm_chloe', dan: 'farm_jake_blue', ghost: 'farm_charlotte' };
const XA = -1.7, XD = 1.75;   // the two lanes
// night: a low moon ahead of them (toward -z), cool and soft; the colour is in the set, not the light
const NITE = { ...NIGHT, ...P({ top: '#060a18', horizon: '#141d34', haze: '#0e1526', sunColor: '#b8c8ff', hemiSky: '#3a4d7a', hemiGround: '#1c2216' }),
  sunDir: v3(0.25, 0.5, -0.83), sunI: 1.25, sunDisc: 0, hemiI: 0.55, amb: 0.2, envI: 0.22, exposure: 1.0, bloom: 0.0, vig: 0, saturation: 1.12, contrast: 1.0,
  clarity: 0.3, bounce: 0.05, fogNear: 60, fogFar: 420, stars: 0, moon: 0, win: 0, lamp: 0 };
const TORCH_I = parseFloat(Q.get('torch') || '1400');
const PLATES = [['gs5_n0', 0, 20, 58], ['gs5_n1', -60, 20, 58], ['gs5_n2', 60, 20, 58], ['gs5_s0', 180, 20, 58]];

// ---- helpers (ep401) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { if (Q.get('dbgface')) name = Q.get('dbgface').split(',')[Math.floor(t) % Q.get('dbgface').split(',').length]; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1, lim = 1.15) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.75 - c.torso.rotation.x * 0.8, -0.75, 0.6) * k; }
function walk(c, dist, k = 1, amp = 0.5) {
  const hy = (c.hipY ?? 2) * QS, stride = 2 * hy * Math.sin(amp) * 0.95, ph = Math.PI * dist / stride, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * 0.9; c.knee[1].rotation.x = Math.max(0, -cs) * a * 0.9; }
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * 0.06 * k;
  return sn;
}

// ---- where they are: speed segments integrated once (deterministic for every worker) ----
const SEG = {
  amir: [[3.3, 6.75, 4.0], [13.35, 14.7, 4.0], [16.95, 23.75, 5.6]],
  dan: [[3.25, 6.5, 4.0], [13.45, 14.5, 4.0], [17.05, 24.0, 5.6]],
};
const speed = (who, t) => SEG[who].reduce((v, [a, b, s]) => v + s * smooth(a, a + 0.4, t) * (1 - smooth(b - 0.4, b, t)), 0);
const TAB = {};
function integrate() { for (const who of ['amir', 'dan']) { const dt = 1 / 240, n = Math.ceil(ctx.dur * 240) + 2, d = new Float32Array(n); for (let i = 1; i < n; i++) d[i] = d[i - 1] + 0.5 * (speed(who, (i - 1) * dt) + speed(who, i * dt)) * dt; TAB[who] = d; } }
const dist = (who, t) => { const d = TAB[who], x = clamp(t, 0, ctx.dur) * 240, i = Math.floor(x), f = x - i; return d[Math.min(i, d.length - 2)] * (1 - f) + d[Math.min(i + 1, d.length - 1)] * f; };
const Z0 = 0;
const zA = (t) => Z0 - dist('amir', t), zD = (t) => Z0 + 0.3 - dist('dan', t), zM = (t) => (zA(t) + zD(t)) / 2;
// fixed points to look at (never last frame's pose: sub-frames and workers render out of order)
const headA = (t) => v3(XA, 4.55, zA(t)), headD = (t) => v3(XD, 4.55, zD(t)), shoulderD = (t) => v3(XD + 0.62, 4.25, zD(t) + 0.02);

// ---- the timeline ----
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const sniff = s(2) - 0.3;                       // Daniel stops, turns to the bananas, sniffs
  const flowers = e(2) + 0.1;                     // they look down: white flowers in the torch light
  const cry = e(3) + 0.28;                        // the loud cry, far away
  const beam = s(5) - 0.1;                        // Daniel shines his torch into the trees
  const glimpse = s(7) + 2.2, gone = glimpse + 1.05;   // a white figure between the banana leaves, close
  const stop = s(8) - 0.45;                       // Amir stops: hair on Daniel's shoulder
  const brush = s(9) + 0.45, brushEnd = brush + 0.7;
  const raise = s(11) + 1.0, raised = s(12) - 0.25;   // Amir raises the torch, slowly
  const lookUp = s(12) - 0.1;
  const reveal = e(12) + 0.1;                     // the wide: silence
  const lower = reveal + 2.2, turn = lower + 0.3, faceOn = lower + 1.25;
  return { sniff, flowers, cry, beam, glimpse, gone, stop, brush, brushEnd, raise, raised, lookUp, reveal, lower, turn, faceOn, end: ctx.dur };
}

// ---- the boys ----
// a boy walking or standing on his lane, the torch in his right hand aimed at `beam`
function poseBoy(who, t, o) {
  const c = W[who], E = EV, z = who === 'amir' ? zA(t) : zD(t), x = who === 'amir' ? XA : XD, d = dist(who, t), v = speed(who, t);
  place(c, v3(x, 0, z), Math.PI);
  const k = clamp(v / 4), sw = walk(c, d, k, 0.42 + 0.1 * clamp((v - 4) / 1.6));
  c.torso.rotation.x = 0.04 + 0.06 * clamp((v - 4) / 1.6);
  // the free arm swings
  c.arms[1].rotation.set(sw * 0.45 * k, 0, -0.06); if (c.elbow) c.elbow[1].rotation.x = -0.25 - 0.2 * k;
  aimArm(c, 0, o.beam);
  if (o.reach) aimArm(c, 1, o.reach.p, o.reach.k);
  if (o.twist) c.torso.rotation.y = o.twist;
  lookAtP(c, o.look, o.lookK ?? 1, o.lim ?? 1.2);
  if (o.tilt) c.neck.rotation.z = o.tilt;
  face(c, o.face || 'neutral', t, who === 'amir' ? 0.3 : 0.75, { viseme: o.say, noBlink: o.noBlink });
  c.root.updateMatrixWorld(true);
}
// where each looks and aims, through the story
function stageBoys(t) {
  const E = EV, s = (i) => L(i).start, e = (i) => L(i).end;
  const za = zA(t), zd = zD(t), ahead = (z, dx = 0) => v3(dx, 0.2, z - 16);
  const A = { beam: ahead(za, -0.6), look: v3(XA, 4.2, za - 14), face: 'neutral' };
  const D = { beam: ahead(zd, 0.8), look: v3(XD, 4.2, zd - 14), face: 'neutral' };
  // walking: a glance at each other now and then
  if (t < E.sniff) { const g = smooth(s(1) + 0.6, s(1) + 1.0, t) * (1 - smooth(s(1) + 1.9, s(1) + 2.3, t)); A.look = lp3(A.look, headD(t), g); D.look = lp3(D.look, headA(t), g * 0.6); A.face = 'smirk'; D.face = 'neutral'; }
  // Daniel sniffs the air, turns to the bananas; Amir turns to him
  if (t >= E.sniff && t < E.flowers) {
    const g = smooth(E.sniff, E.sniff + 0.5, t); D.look = lp3(D.look, v3(12, 6.5, zd - 3), g); D.face = 'suspicious'; D.say = talk(2, t); D.tilt = -0.08 * g;
    A.look = lp3(A.look, headD(t), smooth(E.sniff + 0.4, E.sniff + 0.8, t)); A.face = 'neutral';
  }
  // the flowers: both look down at the path in the torch light
  if (t >= E.flowers && t < E.cry) {
    const g = smooth(E.flowers, E.flowers + 0.5, t), fc = W.flowerAt;
    A.beam = lp3(A.beam, fc.clone().add(v3(-0.2, 0, 1.8)), g); D.beam = lp3(D.beam, fc.clone().add(v3(0.7, 0, 1.4)), g); A.look = lp3(A.look, fc, g); D.look = lp3(D.look, fc, g); A.face = 'suspicious'; D.face = 'skeptic';
  }
  // the cry: heads snap to the grove on the right, the torches follow
  if (t >= E.cry && t < s(5) - 0.1) {
    const g = smooth(E.cry, E.cry + 0.22, t), F = W.far;
    A.look = lp3(W.flowerAt, F, g); D.look = lp3(W.flowerAt, F, g); A.beam = lp3(W.flowerAt, F.clone().add(v3(0, -2, 0)), smooth(E.cry + 0.2, E.cry + 0.6, t)); D.beam = lp3(W.flowerAt, F.clone().add(v3(0, -2, 0)), smooth(E.cry + 0.1, E.cry + 0.5, t));
    A.face = 'gasp'; D.face = 'surprised'; A.noBlink = D.noBlink = true;
    if (t > s(4) - 0.2) { const h = smooth(s(4) - 0.2, s(4) + 0.3, t); A.look = lp3(A.look, headD(t), h); A.face = 'nervous'; A.say = talk(4, t); A.beam = lp3(A.beam, ahead(za), h); }
  }
  // Daniel sweeps his torch through the trees
  if (t >= s(5) - 0.1 && t < s(6) - 0.15) {
    const g = smooth(E.beam, E.beam + 0.4, t), u = t - E.beam, sweep = v3(11, 2.5 + 1.2 * Math.sin(u * 1.1), zd - 2 - 5 * Math.sin(u * 0.9));
    D.beam = lp3(ahead(zd), sweep, g); D.look = lp3(sweep, headA(t), smooth(s(5) + 0.5, s(5) + 0.85, t) * (1 - smooth(e(5) - 0.2, e(5) + 0.2, t))); D.say = talk(5, t); D.face = 'skeptic';
    A.look = lp3(A.look, sweep, 0.7); A.face = 'nervous'; A.beam = lp3(ahead(za), sweep.clone().add(v3(-2, -1, 3)), 0.5 * g);
  }
  // faster: glances back over the shoulder
  if (t >= s(6) - 0.15 && t < E.stop) {
    const back = (ph) => smooth(ph, ph + 0.35, t) * (1 - smooth(ph + 0.9, ph + 1.25, t));
    const ga = back(s(6) + 0.6), gd = back(s(6) + 1.3) + back(e(7) - 0.4);
    A.look = lp3(A.look, v3(XA - 4, 4, za + 20), ga); A.twist = 0.35 * ga; D.look = lp3(D.look, v3(XD + 4, 4, zd + 20), gd); D.twist = -0.35 * gd;
    A.face = 'nervous'; D.face = ga + gd > 0.3 ? 'nervous' : 'neutral';
    if (t > s(7)) { D.face = 'smirk'; A.face = 'neutral'; }
    if (t > E.glimpse - 0.1) { A.face = 'nervous'; }
  }
  // hair on Daniel's shoulder: Amir stops dead and stares at it
  if (t >= E.stop) {
    const sh = shoulderD(t);
    A.look = sh; A.lim = 1.3; A.face = 'scared'; A.noBlink = true; A.beam = lp3(ahead(za), sh.clone().add(v3(0, -1.3, 0)), smooth(E.stop, E.stop + 0.6, t)); A.say = talk(8, t);
    D.look = lp3(v3(XD, 4.2, zd - 14), headA(t), smooth(s(8) + 0.3, s(8) + 0.7, t)); D.face = 'neutral'; D.say = talk(9, t);
    if (t > E.brush - 0.4) { const g = smooth(E.brush - 0.4, E.brush, t) * (1 - smooth(E.brushEnd, E.brushEnd + 0.4, t)); D.look = lp3(D.look, sh, 0.6 * g); D.face = 'smirk'; D.reach = { p: sh.clone().add(v3(0.3 * Math.sin((t - E.brush) * 9), 0.15, 0)), k: g }; }
  }
  // Amir remembers; the torch comes up, slowly, to what is above them
  if (t >= s(10) - 0.1) { A.face = 'scared'; A.look = lp3(A.look, v3(XA, 4.6, za - 10), smooth(s(10) - 0.1, s(10) + 0.4, t)); D.look = headA(t); D.face = 'nervous'; }
  if (t >= E.raise) {
    const g = easeInOut(smooth(E.raise, E.raised, t)), up = W.ghostHang.clone().add(v3(0, -4, 0));
    A.beam = lp3(ahead(za), up, g); A.look = lp3(A.look, up, smooth(E.raise + 0.5, E.raised, t)); A.lim = 1.3;
    if (t > E.lookUp - 0.6) { const h = smooth(E.lookUp - 0.6, E.lookUp, t); D.look = lp3(D.look, up.clone().add(v3(0, -3, -6)), h); D.beam = lp3(ahead(zd), up.clone().add(v3(0.4, 0, 0)), smooth(E.lookUp, E.lookUp + 0.7, t)); D.face = 'scared'; D.say = talk(12, t); D.noBlink = true; }
  }
  if (t >= E.reveal) { A.face = 'gasp'; D.face = 'scared'; A.noBlink = D.noBlink = true; const hd = W.ghostHead ? W.ghostHead.clone() : W.ghostHang; A.look = hd; D.look = hd; A.beam = hd.clone().add(v3(-0.2, 2.4, 0)); D.beam = hd.clone().add(v3(0.3, 3.0, 0)); }
  if (t >= E.lower + 0.6) { A.face = 'shocked'; D.face = 'gasp'; }
  // as she comes down between them the torches sink, shaking, to the road at their feet
  if (t >= E.lower) { const g = easeInOut(smooth(E.lower, E.lower + 1.1, t)), sh = 0.25 * Math.sin(t * 23) * g;
    A.beam = lp3(A.beam, v3(XA - 0.6 + sh, 0, za - 5), g); D.beam = lp3(D.beam, v3(XD + 0.6 - sh, 0, zd - 5), g); }
  poseBoy('amir', t, A); poseBoy('dan', t, D);
}

// ---- the ghost ----
// where she is: far in the grove (the loud cry), between the leaves (the glimpse), on the branch (from the stop on)
const FACE_I = parseFloat(Q.get('facei') || '4'), NEAR_I = parseFloat(Q.get('neari') || '10');
const DROP1 = parseFloat(Q.get('drop1') || '0.8'), DROP2 = parseFloat(Q.get('drop2') || '8.8');
function poseGhost(t) {
  const c = W.ghost, E = EV, G = W.g;
  let mode = 'hide';
  if (t < L(1).start) mode = 'hang';
  else if (t >= E.cry - 0.1 && t < L(5).start + 0.3) mode = 'far';
  else if (t >= E.glimpse && t < E.gone) mode = 'near';
  else if (t >= E.stop - 0.3) mode = 'hang';
  if (Q.get('ghost')) mode = Q.get('ghost');
  c.root.visible = mode !== 'hide'; G.hem.visible = G.hair.visible = mode !== 'hide'; G.band.visible = mode === 'hang';
  if (mode === 'hide') return mode;
  rs(c);
  if (mode === 'far' || mode === 'near') {
    const p = mode === 'far' ? W.farFeet : W.nearFeet;
    c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(0, 0, zM(t))) + (mode === 'near' ? 0.5 : 0);
    c.neck.rotation.x = 0.35; c.arms[0].rotation.set(0.1, 0, 0.05); c.arms[1].rotation.set(0.1, 0, -0.05);
    c.hips.position.y = c.hipY + 0.05 * Math.sin(t * 2.3);
  } else {
    // upside down from the branch: the wrap's tie is at `feet`, she hangs below it; she comes down twice
    const drop = DROP1 * easeInOut(smooth(E.raise - 1.0, E.reveal - 0.2, t)) + DROP2 * easeInOut(smooth(E.lower, E.lower + 2.0, t));
    const feet = W.ghostHang.clone().add(v3(0, W.g.top - drop, 0));
    if (t < L(1).start) feet.y = W.ghostHang.y + W.g.top - 3.6;   // frame 0: the flash-forward, already low
    c.root.position.copy(feet); c.root.rotation.set(0, 0, 0);
    // turned away (+z) until the end, then a slow half-turn to face the camera (-z)
    const yaw = Math.PI * easeInOut(smooth(E.turn, E.faceOn, t)) + 0.05 * Math.sin(t * 0.5);
    c.root.quaternion.setFromEuler(new THREE.Euler(0, yaw, Math.PI));
    c.root.position.x += 0.12 * Math.sin(t * 0.6); c.root.position.z += 0.1 * Math.sin(t * 0.47);
    // arms hang down (overhead for her), a little apart, a slow drift
    c.arms[0].rotation.set(Math.PI - 0.12, 0, 0.16 + 0.03 * Math.sin(t * 0.8)); c.arms[1].rotation.set(Math.PI - 0.1, 0, -0.16 - 0.03 * Math.sin(t * 0.7 + 1));
    // the head: hanging slack, then lifted to look at them
    c.neck.rotation.x = -0.15 + 0.35 * smooth(E.turn, E.faceOn, t);
  }
  c.root.updateMatrixWorld(true);
  W.ghostHead = c.head.localToWorld(W.g.headC.clone());
  if (W.faceLight) { W.faceLight.position.copy(W.ghostHead).add(v3(0.2, 0.3, -2.6)); W.faceLight.intensity = FACE_I * smooth(E.lower + 0.2, E.lower + 1.2, t);
    if (mode === 'near') { W.faceLight.position.copy(W.ghostHead).add(v3(2.6, 0.6, 1.2)); W.faceLight.intensity = NEAR_I; } }
  return mode;
}
function ghostCloth(t, mode, camPos) {
  const c = W.ghost, G = W.g;
  c.root.updateMatrixWorld(true);
  const q = c.hips.getWorldQuaternion(new THREE.Quaternion()), X = v3(1, 0, 0).applyQuaternion(q), Z = v3(0, 0, 1).applyQuaternion(q);
  const hang = mode === 'hang';
  const ring = c.hips.localToWorld(v3(0, hang ? 0.15 : 0.55, 0));
  G.hem.update({ ring, X, Z, axis: v3(0, -1, 0), t }); if (hang || Q.get('nohem')) G.hem.visible = false; if (Q.get('nohair')) G.hair.visible = false;
  if (hang) { const tie = c.hips.localToWorld(v3(0, G.wrapBottom, 0)); G.band.span(tie, W.ghostHang.clone().add(v3(0, 1.2, 0))); }
  // her hair: hangs from the scalp, drapes over the boys' heads and shoulders when it reaches them
  const cols = [];
  for (const b of [W.amir, W.dan]) { const h = H(b); cols.push({ c: h, r: 0.95 }); const sh = b.torso.localToWorld(v3(0, 1.55, 0)); cols.push({ c: sh, r: 1.25 }); }
  G.hair.update({ head: c.head, centre: G.headC, W: G.headW, Hh: G.headH, D: G.headD, camera: camPos, t, spread: hang ? 0.07 : 0.05, colliders: hang ? cols : [], floor: 0.04 });
}

// ---- the sound captions: the crying, in a size that shrinks as she gets closer ----
function sndCap(t) {
  const E = EV, s = (i) => L(i).start, e = (i) => L(i).end;
  const list = [[E.cry, s(5) - 0.2, 'LOUD CRYING', 88, 1], [s(5) - 0.1, e(5) + 0.4, 'crying', 66, 0.95], [s(6) + 0.3, e(6) + 0.6, 'crying, quieter', 52, 0.9],
    [s(7) + 0.4, E.stop, 'soft crying', 42, 0.85], [E.stop + 0.3, s(10) - 0.1, 'faint crying', 32, 0.8], [s(10), e(11) + 0.3, 'barely a whisper', 25, 0.7],
    [E.reveal + 0.2, E.lower + 0.2, 'silence', 26, 0.6]];
  const c = list.find((x) => t >= x[0] && t < x[1]);
  if (!c) return null;
  const a = clamp((t - c[0]) / 0.25) * clamp((c[1] - t) / 0.3);
  return { text: c[2], size: c[3], a: a * c[4] };
}
function drawSndCap(t) {
  const el = W.snd, c = sndCap(t);
  if (!c || ctx.thumbMode) { el.style.opacity = '0'; return; }
  const k = c.text + c.size; if (el.dataset.k !== k) { el.innerHTML = `<span class="br">[</span> ${c.text} <span class="br">]</span>`; el.style.fontSize = c.size + 'px'; el.dataset.k = k; }
  el.style.opacity = c.a.toFixed(3);
}

// ---- shots ----
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const zT = W.zStop;
  add('open', 0, (u) => ({ pos: lp3(v3(-0.6, 1.3, zT - 9.5), v3(-0.5, 1.6, zT - 8.6), u), look: v3(0.3, 10.8, zT + 0.5), fov: lerp(64, 60, u) }));
  add('road', s(1) - 0.05, (u, t) => ({ pos: v3(0.7, 3.4, zM(t) - 13.5), look: v3(0, 3.7, zM(t) + 3), fov: 50 }));
  add('smell', E.sniff + 0.25, (u, t) => ({ pos: lp3(v3(5.4, 4.6, zM(t) - 7.6), v3(5.0, 4.5, zM(t) - 7.0), u), look: v3(-0.4, 4.0, zM(t)), fov: 46 }));
  add('flowers', E.flowers - 0.05, (u) => { const f = W.flowerAt; return { pos: lp3(v3(f.x - 1.2, 4.2, f.z - 3.6), v3(f.x - 1.0, 3.6, f.z - 3.0), u), look: f.clone().add(v3(0, 0.2, 0.9)), fov: 52 }; });
  add('cry', E.cry - 0.08, (u, t) => { const m = zM(t); return { pos: lp3(v3(-3.2, 5.2, m + 5.5), v3(-3.0, 5.2, m + 5.0), u), look: W.far.clone().add(v3(0, -1.0, 0)), fov: 34 }; });
  add('keep', s(4) - 0.15, (u, t) => ({ pos: lp3(v3(-0.3, 6.1, zA(t) - 6.6), v3(-0.4, 6.0, zA(t) - 6.0), u), look: v3(-1.6, 4.1, zA(t)), fov: 46 }));
  add('beam', s(5) - 0.1, (u, t) => ({ pos: lp3(v3(-0.2, 5.8, zD(t) + 5.0), v3(0.2, 5.6, zD(t) + 4.4), u), look: v3(8.5, 3.6, zD(t) - 4.5), fov: 50 }));
  add('faster', s(6) - 0.15, (u, t) => ({ pos: v3(-0.6, 4.4, zM(t) - 11.5), look: v3(0, 3.9, zM(t)), fov: 52 }));
  add('farther', s(7) - 0.05, (u, t) => ({ pos: v3(4.0, 14.5 - 1.5 * u, zM(t) + 17), look: v3(0, 3.0, zM(t) - 14), fov: 48 }));
  add('glimpse', E.glimpse - 0.35, (u, t) => { const m = zM(t); return { pos: v3(-4.6, 4.5, m - 0.5), look: W.nearFeet.clone().add(v3(0, 3.6, 0)), fov: 44 }; });
  add('amirfreeze', E.stop + 0.08, (u) => ({ pos: lp3(v3(0.9, 4.9, zA(30) - 5.8), v3(0.8, 4.9, zA(30) - 5.3), u), look: v3(-1.5, 4.35, zA(30)), fov: 40 }));
  add('shoulder', s(8) + 0.62, (u) => { const sh = shoulderD(E.stop + 1.2); return { pos: lp3(v3(sh.x - 2.6, sh.y + 1.9, sh.z - 4.4), v3(sh.x - 2.4, sh.y + 1.8, sh.z - 3.9), u), look: sh.clone().add(v3(0.2, -0.35, 0)), fov: 46 }; });
  add('brush', s(9) - 0.08, (u) => ({ pos: lp3(v3(XD + 3.6, 4.9, zD(27) - 5.6), v3(XD + 3.3, 4.9, zD(27) - 5.0), u), look: v3(XD - 0.6, 4.1, zD(27)), fov: 48 }));
  add('remember', s(10) - 0.06, (u) => ({ pos: lp3(v3(-3.4, 4.9, zA(30) - 5.2), v3(-2.6, 4.8, zA(30) - 4.0), easeInOut(u)), look: v3(-1.7, 4.45, zA(30)), fov: 40 }));
  add('raise', s(11) - 0.05, (u) => ({ pos: lp3(v3(0.1, 1.3, zT - 5.8), v3(0.1, 1.2, zT - 5.3), u), look: v3(-0.2, 6.4, zT + 0.6), fov: 60 }));
  add('danup', s(12) - 0.2, (u) => ({ pos: lp3(v3(XD + 0.6, 3.6, zD(40) - 5.2), v3(XD + 0.5, 3.5, zD(40) - 4.6), u), look: v3(XD, 5.4, zD(40)), fov: 52 }));
  add('above', s(12) + 1.05, (u) => ({ pos: lp3(v3(-5.2, 3.6, zT - 5.0), v3(-4.8, 3.8, zT - 4.5), u), look: v3(0.25, 12.5, zT + 0.2), fov: 60 }));
  add('reveal', E.reveal, (u) => ({ pos: lp3(v3(0.1, 1.5, zT - 12.8), v3(0.1, 1.9, zT - 10.6), easeInOut(u)), look: v3(0.1, 8.6, zT), fov: 64 }));
  add('lower', E.lower, (u, t) => ({ pos: lp3(v3(0.15, 4.0, zT - 9.0), v3(0.15, 4.6, zT - 7.2), easeInOut(u)), look: lp3(v3(0.2, 8.6, zT), (poseGhost(t), W.ghostHead.clone()), easeInOut(u)), fov: 58 }));
  add('face', E.faceOn - 0.3, (u, t) => { poseGhost(t); const h = W.ghostHead.clone(); return { pos: lp3(h.clone().add(v3(0.35, -0.6, -7.6)), h.clone().add(v3(0.3, -0.5, -6.6)), easeInOut(u)), look: h.clone().add(v3(0, -0.9, 0)), fov: 50 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  const E = EV;
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const ls = cq.split(';'), o = ls[Math.round(t * 100) % ls.length].split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { name: 'thumb', pos: v3(0.1, 1.7, W.zStop - 11.2), look: v3(0.1, 8.8, W.zStop), fov: 64 };
  applyEnv(ctx, NITE);
  U.uTime.value = t; W.U.wT.value = t;
  const mode = poseGhost(t);
  stageBoys(t);
  ghostCloth(t, mode, sh.pos);
  // the strands on Daniel's shoulder: from the stop until his hand sweeps them off
  { const on = t >= E.stop - 0.1 && t < E.brushEnd + 0.5; W.drape.visible = on;
    if (on) { const c = W.dan, sh2 = W.danShoulder(), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), fwd = v3(0, 0, 1).applyQuaternion(q), side = v3(1, 0, 0).applyQuaternion(q);
      W.drape.update({ shoulder: sh2, side, fwd, camera: sh.pos, t, sweep: easeInOut(smooth(E.brush, E.brushEnd, t)), top: 9 }); } }
  // torches: always on
  { const dim = 1 - 0.82 * smooth(E.flowers, E.flowers + 0.4, t) * (1 - smooth(E.cry - 0.1, E.cry + 0.2, t)); const d2 = 1 - 0.4 * smooth(E.reveal - 0.3, E.reveal, t) - 0.3 * smooth(E.lower, E.lower + 1.5, t); for (const k of ['amir', 'dan']) W.torch[k].setOn(1, TORCH_I * dim * d2); }
  // the far-off things: the lamp they left, the house's window
  W.dust.forEach((d) => d.update(t));
  W.sky.U.time.value = t;
  drawSndCap(t);
  ctx.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: sh.name === 'farther' || sh.name === 'road' ? 60 : 30, shadows: true, black: 0 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep605', { look: 'pro', avatars: Object.values(AV), models: [] }); L = ctx.L;
  integrate(); EV = events();
  // captions leave soon after their line
  for (const c of ctx.TL.captions) { const ln = ctx.TL.lines.find((l) => c.start >= l.start - 0.02 && c.start < l.end); if (ln) c.end = Math.min(c.end, ln.end + 0.25); }
  await loadAlti(['neutral', 'nervous', 'scared', 'surprised', 'suspicious', 'skeptic', 'smirk', 'gasp', 'shocked', 'blink', ...(Q.get('dbgface') ? Q.get('dbgface').split(',') : [])]);
  await loadPF(KP_PF);
  const { scene, camera } = ctx; camera.far = 4000; camera.near = 0.15; camera.updateProjectionMatrix();
  ctx.sky.mesh.visible = false;
  W.U = { wT: { value: 0 } };
  W.zStop = (zA(EV.stop + 2) + zD(EV.stop + 2)) / 2;
  // the boys
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.amir = mk(AV.amir, '#b98262'); W.dan = mk(AV.dan, '#c79270');
  // Amir's shirt red (everything on the torso and upper arms that isn't skin); Daniel's hair black
  await retex(W.amir, (src) => /UpperTorso|LowerTorso|UpperArm/.test(src), (r, g, b) => { if (isSkin(r, g, b)) return null; const v = clamp(lum(r, g, b) * 2.2 + 0.25, 0, 1.2); return [190 * v + 18, 34 * v + 8, 38 * v + 10]; });
  await retex(W.dan, (src) => /acc_Hair/.test(src), (r, g, b) => { const v = lum(r, g, b); return [18 + v * 40, 15 + v * 34, 16 + v * 34]; });
  // torches in their right hands (ep401)
  W.torch = {};
  for (const k of ['amir', 'dan']) { const c = W[k], tr = makeTorch(); tr.rotation.x = -Math.PI / 2; tr.position.set(0, -c.J.fa - 0.02, 0); tr.scale.setScalar(1 / QS); c.elbow[0].add(tr);
    tr.spot.castShadow = true; tr.spot.shadow.mapSize.set(1024, 1024); tr.spot.shadow.bias = -0.0015; tr.spot.shadow.camera.near = 0.3; tr.spot.angle = 0.42; tr.spot.penumbra = 0.6; tr.spot.distance = 90; W.torch[k] = tr; }
  W.danShoulder = () => { W.dan.root.updateMatrixWorld(true); return W.dan.torso.localToWorld(v3(-0.62, 1.52, 0.02)); };
  // the ghost: the captured woman turned pale, her clothes into a white gown, her own hair taken off
  W.ghost = makeCharacter({ avatar: AV.ghost, alti: true, skin: '#cfd2cf', caustic: false, scale: 0.97 }); scene.add(W.ghost.root); jointify(W.ghost);
  W.ghost.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  await retex(W.ghost, (src) => /Torso|Arm|Leg|Foot/.test(src), (r, g, b) => { const v = lum(r, g, b); return isSkin(r, g, b) ? [205 + v * 20, 208 + v * 20, 205 + v * 20] : [200 + v * 40, 197 + v * 40, 188 + v * 40]; });
  await retex(W.ghost, (src) => /Hand|Head/.test(src), (r, g, b) => { const v = lum(r, g, b); return [190 + v * 30, 194 + v * 30, 192 + v * 30]; });
  W.ghost.root.traverse((o) => { if (!o.isMesh) return; const src = (o.material.map && (o.material.map.image?.currentSrc || o.material.map.image?.src)) || ''; if (/acc_/i.test(src) || /acc_|hair/i.test(o.material.name || '')) o.visible = false; });
  { const ft = ghostFaceTexture(); const m = W.ghost.faceSheet.material; m.map = ft; m.emissiveMap = ft; m.emissiveIntensity = 0.1; m.needsUpdate = true; W.ghost.setFace = () => {}; }
  { const g = W.ghost; g.root.position.set(0, 0, 0); rs(g); g.root.updateMatrixWorld(true); const hb = new THREE.Box3(); g.headParts.forEach((m) => hb.expandByObject(m)); const sz = hb.getSize(v3());
    const fb = new THREE.Box3(); g.legs[0].traverse((o) => { if (o.isMesh) fb.expandByObject(o); });
    W.g = { headW: sz.x, headH: sz.y, headD: sz.z, top: -1.0, headC: g.head.worldToLocal(hb.getCenter(v3())), wrapBottom: -(g.hipY) - 0.55 };
    W.g.wrap = legWrap(g, { top: 0.25, bottom: W.g.wrapBottom, rTop: 1.08, rBot: 0.62, tie: 0.28 });
    W.g.hem = fallenHem(scene, { n: 46, len: 2.4, w: 1.2, d: 0.75 }); W.g.band = tieBand(scene);
    W.g.hair = longHair(scene, { n: 210, len: 10.5, seed: 17, color: '#060507', lambert: true });
    { const hp = g.headParts[0], bb = new THREE.Box3(); g.headParts.forEach((m) => { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); }); const bs = bb.getSize(v3()), bc = bb.getCenter(v3());
      const ch = bs.y * 0.38, cap = new THREE.Mesh(new THREE.BoxGeometry(bs.x * 1.05, ch, bs.z * 1.05), new THREE.MeshLambertMaterial({ color: Q.get('capdbg') ? '#ff0000' : '#060507' }));
      cap.position.copy(bc).add(v3(0, bs.y * 0.5 - ch / 2 + bs.y * 0.025, -bs.z * 0.01)); hp.add(cap); W.g.cap = cap; } }
  W.drape = drapeStrands(scene, { n: 10 });
  W.faceLight = new THREE.PointLight('#bcd0ff', 0, 9, 1.6); scene.add(W.faceLight);
  // the set
  const fz = zA(EV.flowers) - 3.2, zS = W.zStop;
  W.flowerAt = v3(0.3, 0.05, fz);
  W.far = v3(44, 3.4, zM(EV.cry) - 26); W.farFeet = v3(W.far.x, 0, W.far.z);
  W.nearFeet = v3(-15.5, 0, zM(EV.glimpse + 0.5) - 8.5);
  W.ghostHang = v3(0.25, 23.5, zS + 0.2);
  const holes = [{ x: W.farFeet.x, z: W.farFeet.z, r: 5 }, { x: W.nearFeet.x, z: W.nearFeet.z, r: 2.2 }];
  { const a = v3(RW / 2 + 2, 0, zM(EV.cry)), b = W.farFeet; for (let i = 1; i < 12; i++) { const p = lp3(a, b, i / 12); holes.push({ x: p.x, z: p.z, r: 2.6 }); } }   // a sightline through the grove to her
  W.set = kampung(scene, { zMin: zS - 110, zMax: 80, ZT: zS, holes, U: W.U });
  W.tree = oldTree({ x: RW / 2 + 7.5, z: zS - 1.5, hang: W.ghostHang, U: W.U }); scene.add(W.tree);
  { const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(91), list = [];
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 3.6; list.push({ x: W.flowerAt.x + Math.cos(a) * d * 1.3, z: W.flowerAt.z + Math.sin(a) * d * 1.8, ry: r() * 6, s: 0.8 + r() * 0.5, tx: (r() - 0.5) * 0.3, tz: (r() - 0.5) * 0.3 }); }
    for (let z = fz - 4; z > zS + 2; z -= 2.2 + r() * 2) list.push({ x: (r() - 0.5) * 6, z, ry: r() * 6, s: 0.9 });   // a trail of them on the way
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 4; list.push({ x: Math.cos(a) * d * 1.4, z: zS + Math.sin(a) * d, ry: r() * 6, s: 0.8 + r() * 0.5 }); }   // and many under her
    pathFlowers(scene, list); }
  // the last lamp and a house far behind them
  { const l = sodiumLamp(); l.position.set(RW / 2 + 1.2, 0, Z0 + 16); l.rotation.y = 0; scene.add(l); W.lamp = l; }
  { const h = stiltHouse(); h.position.set(-38, 0, Z0 + 42); h.rotation.y = 0.5; scene.add(h); }
  // palms behind the bananas, utility poles and wires on the right
  { const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(5), list = [];
    for (let z = zS - 100; z < 90; z += 9 + r() * 10) for (const sd of [-1, 1]) if (r() < 0.75) list.push({ x: sd * (26 + r() * 30), z: z + r() * 5, ry: r() * 6, s: 1.2 + r() * 0.6 });
    pfMany('palm-tree-a307da', list, scene);
    const poles = [], tops = []; for (let z = Z0 + 30; z > zS - 100; z -= 42) { const x = RW / 2 + 4.2; if (Math.abs(z - zS) < 10) continue; poles.push({ x, z, ry: Math.PI / 2, s: 1 }); tops.push(v3(x, 26.2, z)); }
    pfMany('utility-pole-574130', poles, scene); }
  // fireflies along the road and a low mist over the ground
  W.dust = [dust(scene, { count: 320, color: '#d8ff8c', size: 70, height: 9, centre: v3(0, 4, (Z0 + zS) / 2), pointSize: 0.28, amount: 1.0, seed: 3 }),
    dust(scene, { count: 180, color: '#d8ff8c', size: 40, height: 8, centre: v3(0, 5, zS), pointSize: 0.25, amount: 0.8, seed: 9 })];
  heightFog(scene, { colour: '#24304a', density: 0.03, top: 2.2, falloff: 0.32 });
  // the sky: Ponlai midnight plates at infinity
  const plates = [];
  for (const [name, yaw, pitch, fov] of PLATES) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/${name}.jpg`), yaw, pitch, fov, aspect: 16 / 9, gain: 1 }); } catch { /* not made yet */ } }
  W.sky = seaSky(scene, plates, { gain: parseFloat(Q.get('skyg') || '0.85'), twinkle: 0, sea: '#05080f', sky: '#0c1426' });
  // the sound captions: a line of their own at the top of the frame
  { const el = document.createElement('div'); el.id = 'sndcap';
    el.style.cssText = 'position:absolute;left:40px;right:40px;top:250px;text-align:center;pointer-events:none;font-family:ITTInter,sans-serif;font-weight:900;font-style:italic;letter-spacing:2px;color:#cfeeff;text-shadow:0 0 6px #000,0 3px 10px #000,0 0 24px rgba(0,0,0,0.8);opacity:0;text-transform:uppercase;';
    const st = document.createElement('style'); st.textContent = '#sndcap .br{color:#7fc8ff;font-style:normal}'; document.head.appendChild(st);
    (document.getElementById('cap')?.parentElement || document.body).appendChild(el); W.snd = el; }
  W.shots = shots();
  poseGhost(EV.end - 0.05); W.headEnd = W.ghostHead.clone();
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('key') || '0.09'), strength: 0.5, maxEV: 1.0, highlight: 6,
    localTone: { hinge: 0.12, high: 0.1, low: 0.08, width: 100 }, shadowContrast: { pivot: 0.03, slope: 0.08 },
    lut: { white: [0.985, 1.0, 1.02], shadows: { tint: [-0.008, 0.004, 0.018], sat: 1.05 }, mids: { tint: [0, 0.002, 0], sat: 1.06 }, highs: { tint: [0.012, 0.006, -0.008], sat: 0.98 },
      contrast: 0.14, bands: [{ hue: 32, width: 26, chroma: 0.12, bright: 0.02 }, { hue: 110, width: 40, chroma: 0.1 }] } });
  console.warn('ep605', JSON.stringify({ zStop: +W.zStop.toFixed(2), flowers: +fz.toFixed(2), far: W.far.toArray(), near: W.nearFeet.toArray(), dur: ctx.dur, ev: EV }));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep605 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, EV.lower + 2.2, EV);
}
