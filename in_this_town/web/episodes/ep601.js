// Ghost Stories Around the World 01, "The Woman With No Face" (Japan, the Noppera-bo). ~27 s, 9:16, no music under the last line.
// Script: video-farm stories/scripts/GHOST-001_the_woman_with_no_face.md (brief: stories/ghost_stories_world/PROMPT.md).
// Ren (17, navy gakuran) waits for the last train at Kagenomori, a small suburban station. The woman beside him turns: no face.
// He runs to the station office; the attendant takes off his cap: no face. He runs to the arriving train; in its dark window his
// reflection's eyes go, then his own face empties, and the woman stands behind him in the glass: "You found it."
// Faces are real texture swaps: every head is an Alti Wyre sheet over plain skin (engine/altiface.js); the faceless have no sheet,
// and Ren's sheet is redrawn with each feature at its own opacity. The train window is a real mirror pass (engine/nightglass.js),
// posed on its own ('refl'): the reflection loses its eyes first, and the woman is only in the glass.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt, altiLayers, altiImage, altiIndex } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, NIGHT } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadArt } from '../engine/elevator.js';
import { loadPF } from '../engine/shadowtown.js';
import { wearCoat } from '../engine/bluetown.js';
import { model } from '../engine/library.js';
import { seaSky, nightGlass, loadPlate } from '../engine/nightglass.js';
import { installPonlai } from '../engine/ponlook.js';
import { dust } from '../engine/atmos.js';
import { station, commuterTrain, trainX, NS, NS_PF } from '../engine/nopperastation.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.95;
const AV = { ren: 'farm_ep601_ren', woman: 'farm_ep601_woman', att: 'farm_ep601_attendant' };
const SKIN = { ren: '#efc6a0', woman: '#f2d3b8', att: '#e2b48c' };
const KEY = parseFloat(Q.get('key') || '1'), EXP = parseFloat(Q.get('exp') || '1');
// night under the canopy: cool fluorescent light, a dark-blue sky; enough fill that nothing important goes black
const NITE = { ...NIGHT, ...P({ top: '#0a1230', horizon: '#1b2546', haze: '#121a34', sunColor: '#9fb4ff', hemiSky: '#4a5f9c', hemiGround: '#2a2a33' }),
  sunDir: v3(0.35, 0.8, 0.5), sunI: 0.55, sunDisc: 0, hemiI: 0.75, amb: 0.3, envI: 0.35, exposure: 1.05 * EXP, bloom: 0.0, vig: 0, saturation: 1.08, contrast: 1.0,
  clarity: 0.3, bounce: 0.15, fogNear: 260, fogFar: 1400, stars: 0, moon: 0, win: 0, lamp: 0 };
const OFFICE = { ...NITE, exposure: 1.0 * EXP };

// ---- helpers (ep401) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.rotation.set(0, 0, 0); }); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpA = (a, b, u) => a + wrap(b - a) * u;
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function lookAtP(c, p, k = 1, lim = 1.15) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
// a stride cycle: dist travelled (units) drives the legs; arms swing opposite; run = bigger, leaning
function stride(c, dist, k = 1, amp = 0.5, run = 0) {
  const hy = (c.hipY ?? 2) * QS, sl = 2 * hy * Math.sin(amp) * (run ? 1.25 : 0.95), ph = Math.PI * dist / sl, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * (0.9 + run * 0.7); c.knee[1].rotation.x = Math.max(0, -cs) * a * (0.9 + run * 0.7); }
  c.arms[0].rotation.x = sn * a * (0.8 + run * 0.5); c.arms[1].rotation.x = -sn * a * (0.8 + run * 0.5);
  if (c.elbow) { c.elbow[0].rotation.x = -(0.25 + run * 0.9) * k; c.elbow[1].rotation.x = -(0.25 + run * 0.9) * k; }
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * (0.06 + run * 0.14) * k + run * 0.05 * k;
  c.torso.rotation.x = run * 0.22 * k;
}
const ends = (d, D, r = 0.7) => clamp(Math.min(d, D - d) / r);
function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1].clone();
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lp3(ks[i - 1][1], ks[i][1], smooth(ks[i - 1][0], ks[i][0], t));
  return ks[ks.length - 1][1].clone();
}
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
const handAt = (c, side) => { c.root.updateMatrixWorld(true); return v3(0, -c.J.fa, 0).applyMatrix4(c.elbow[side].matrixWorld); };

// ---- Ren's face, feature by feature: each layer of the Alti face drawn with its own opacity (a real texture on the head) ----
const FACE = { cache: new Map(), cls: null };
function layerClass(id) {
  if (!FACE.cls) { const I = altiIndex(), m = new Map();
    for (const e of Object.values(I.eyes)) for (const side of ['L', 'R']) for (const v of Object.values(e[side] || {})) m.set(v, 'eyes');
    for (const e of Object.values(I.closed)) { m.set(e.L, 'eyes'); m.set(e.R, 'eyes'); }
    for (const e of Object.values(I.brows)) { m.set(e.L, 'brows'); m.set(e.R, 'brows'); }
    for (const v of Object.values(I.extras || {})) m.set(v, 'extra');
    FACE.cls = m; }
  return FACE.cls.get(id) || 'mouth';
}
function fadeFace(c, name, f, al) {
  const q = (x) => Math.round(clamp(x) * 20) / 20, A = { eyes: q(al.eyes ?? 1), brows: q(al.brows ?? 1), mouth: q(al.mouth ?? 1), extra: q(al.extra ?? 1) };
  const ids = altiLayers(name, f), k = ids.join() + '|' + [A.eyes, A.brows, A.mouth, A.extra].join();
  const m = c.faceSheet.material;
  if (c.ud.faceKey === k) return;
  c.ud.faceKey = k;
  if (A.eyes + A.brows + A.mouth + A.extra === 0) { c.faceSheet.visible = false; return; }
  c.faceSheet.visible = true;
  if (!FACE.cache.has(k)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 700; const x = cv.getContext('2d');
    for (const id of ids) { const a = A[layerClass(id)]; if (a <= 0) continue; x.globalAlpha = a; x.drawImage(altiImage(id), 0, 0); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; FACE.cache.set(k, t);
  }
  m.map = m.emissiveMap = FACE.cache.get(k); m.needsUpdate = true;
}

// ---- the timeline ----
const TR = { xs: 12, tStop: 21.6, T: 3.4, v0: 34 };            // the train: from -x, braking to a stop with its window in front of Ren
const WIN_I = 1;                                                // which window of the front car is the mirror (local x -16)
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const turnW = 0.12, turnW1 = 1.05;                            // the woman turns to the camera
  const glance = 1.25, recoil = 1.95;                           // Ren looks at her, and flinches
  const back0 = s(1) - 0.25, back1 = e(1) + 0.3;                // he backs away along the platform
  const step0 = s(2) + 0.2, step1 = s(2) + 1.9;                 // she takes a step toward him under the flickering tube
  const run0 = e(2) + 0.2, run1 = s(4) - 0.15;                  // he turns and runs to the office window
  const capT = e(5) - 0.25, capOff = capT + 1.15, headUp = capT + 0.75, headUp1 = capT + 1.55;   // the attendant takes his cap off
  const horror = headUp1 + 0.55;                                // Ren backs off the window
  const flee0 = 18.45, flee1 = TR.tStop - 0.1, turnGlass = TR.tStop + 0.05;   // he runs back toward the arriving train, stops at a window
  const reflEyes = s(7) + 0.75, reflEyes1 = s(7) + 1.35;        // in the glass his eyes go
  const touch = s(7) + 1.1;                                     // his hand comes up to his face
  const brows = 24.25, brows1 = 24.65, mouth = 24.55, mouth1 = 25.1;   // the rest of his face goes (the climax)
  return { turnW, turnW1, glance, recoil, back0, back1, step0, step1, run0, run1, capT, capOff, headUp, headUp1, horror, flee0, flee1, turnGlass,
    reflEyes, reflEyes1, touch, brows, brows1, mouth, mouth1, end: ctx.dur };
}

// ---- places ----
const G = {};
function layout() {
  G.W0 = v3(-24, 0, 5.6);                       // the woman, under the flickering tube
  G.R0 = v3(-20.2, 0, 4.6);                     // Ren, beside her
  G.Rback = v3(-12.5, 0, 6.2);                  // where he has backed to
  const O = NS.office, wz = (O.win.z0 + O.win.z1) / 2;
  G.Rwin = v3(O.x0 - 2.35, 0, wz - 0.25);         // at the office window
  G.Rglass = v3(-4.0, 0, 3.2);                  // in front of the train window
  G.paneZ = NS.trackZ + NS.car.w / 2 + 0.04;    // the mirror pane, just proud of the car's side
  G.Wrefl = v3(-5.8, 0, 6.0);                   // the woman, only in the glass: behind his shoulder
}

// ---- the woman ----
function poseWoman(c, t, who) {
  const E = EV;
  if (who === 'refl-only') return;
  let p = G.W0.clone(), yaw = -Math.PI / 2;
  const tw = smooth(E.turnW, E.turnW1, t);
  yaw = lerpA(-Math.PI / 2, Math.PI, tw);                                  // from looking down the line to facing the track side (the camera)
  if (t > E.back0) yaw = lerpA(Math.PI, Math.PI / 2, smooth(E.back0, E.back0 + 1.4, t));   // then toward Ren as he backs off
  const st = smooth(E.step0, E.step1, t); p.x += 1.6 * st;
  place(c, p, yaw); stride(c, 1.6 * st, ends(1.6 * st, 1.6, 0.4) * (st > 0 && st < 1 ? 1 : 0), 0.28);
  c.arms[0].rotation.x = 0.04; c.arms[1].rotation.x = 0.04;
  c.neck.rotation.z = 0.12 * smooth(E.step0 + 0.6, E.step1, t);               // a small tilt of the head: "have you seen my face?"
  c.neck.rotation.y = -0.15 * (1 - tw) + 0.1 * Math.sin(t * 0.7) * 0.2;
  c.hips.position.y = c.hipY + Math.sin(t * 1.7) * 0.01;
}
// in the glass, at the end: right behind his shoulder, perfectly still, facing the window
function poseWomanRefl(c, t) { place(c, G.Wrefl, Math.PI); c.neck.rotation.y = 0.12; c.neck.rotation.z = 0.08; c.arms[0].rotation.x = 0.05; c.arms[1].rotation.x = 0.05; }

// ---- the attendant (seated behind the glass) ----
function poseAtt(c, t) {
  const E = EV, o = W.st.office, ch = o.chairAt;
  place(c, v3(ch.x, 0, ch.z), -Math.PI / 2);
  c.hips.position.y = (o.chairTop + G.attLegT) / QS;
  c.legs.forEach((l) => { l.rotation.x = -1.5; }); c.knee.forEach((k) => { k.rotation.x = 1.5; });
  const up = smooth(E.headUp, E.headUp1, t);
  c.torso.rotation.x = 0.16 - 0.12 * up;
  c.neck.rotation.x = lerp(0.42, -0.02, up);                                // bowed: the brim hides his face; then he looks up at Ren
  c.neck.rotation.y = 0.0;
  // hands: on the desk; the right one takes the cap off and lays it down
  const desk = NS.office.win.y0 - 0.05 + 0.25, x0 = NS.office.x0;
  const Lh = v3(x0 + 1.4, desk, ch.z + 1.3), Rdesk = v3(x0 + 1.5, desk, ch.z - 1.2);
  reach(c, 1, Lh, v3(0.3, -1, 0.6));
  c.root.updateMatrixWorld(true);
  const capSpot = H(c).add(v3(-0.15, 0.95, 0)), lifted = H(c).add(v3(0.4, 1.0, -1.9)), down = v3(x0 + 1.4, desk + 0.2, ch.z - 1.9);
  const R = key(t, [[E.capT, Rdesk], [E.capT + 0.4, capSpot], [E.capT + 0.65, capSpot], [E.capOff - 0.1, lifted], [E.capOff + 0.5, down], [E.capOff + 0.9, Rdesk]]);
  reach(c, 0, R, v3(0.4, -1, -0.6));
  // the cap: on his head until his fingers close on the brim, then in his hand, then on the desk
  const onHead = t < E.capT + 0.55, onDesk = t > E.capOff + 0.5;
  c.root.updateMatrixWorld(true);
  if (onHead) { W.cap.matrix.copy(c.head.matrixWorld); }
  else if (onDesk) { W.cap.matrix.compose(v3(x0 + 1.4, desk + 0.1, ch.z - 1.9).sub(v3(0, 0, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -1.2, 0)), v3(QS, QS, QS)); W.cap.matrix.multiply(W.capOffInv); }
  else { const hand = handAt(c, 0), q = c.head.getWorldQuaternion(new THREE.Quaternion()), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.6 * smooth(E.capT + 0.55, E.capOff, t)));
    W.cap.matrix.compose(hand.clone().add(v3(0, 0.25, 0.15)), q.multiply(tilt), v3(QS, QS, QS)); W.cap.matrix.multiply(W.capOffInv); }
}

// ---- Ren ----
function poseRen(c, t, who) {
  const E = EV, refl = who === 'refl';
  let fc = 'neutral', look = null, say = undefined, al = { eyes: 1, brows: 1, mouth: 1 };
  if (t < E.back0) {                                                        // beside her, looking down the line; then at her
    place(c, G.R0, -Math.PI / 2);
    const gl = smooth(E.glance, E.glance + 0.35, t), rc = smooth(E.recoil, E.recoil + 0.35, t);
    look = lp3(v3(-60, 5, 4), H(W.woman), gl);
    c.torso.rotation.x = -0.12 * rc; c.root.position.x += 0.5 * rc;
    fc = rc > 0.3 ? 'scared' : gl > 0.5 ? 'surprised' : 'neutral';
  } else if (t < E.run0) {                                                  // backing away, facing her
    const k = smooth(E.back0, E.back1, t), p = lp3(G.R0.clone().add(v3(0.5, 0, 0)), G.Rback, k), D = G.R0.distanceTo(G.Rback);
    place(c, p, lerpA(-Math.PI / 2, -Math.PI / 2 - 0.25, k)); stride(c, -D * k, ends(D * k, D, 0.5), 0.32);
    c.torso.rotation.x = -0.08; look = H(W.woman); fc = 'scared';
    c.arms[0].rotation.x = -0.25; c.arms[1].rotation.x = -0.25;
  } else if (t < E.run1 + 0.05) {                                           // he runs to the office
    const D = G.Rback.distanceTo(G.Rwin), k = clamp((t - E.run0) / (E.run1 - E.run0)), u = k < 0.15 ? k * k / 0.3 : k > 0.85 ? 1 - (1 - k) * (1 - k) / 0.3 : (k - 0.075) / 0.85;
    const p = lp3(G.Rback, G.Rwin, clamp(u)), yaw = yawTo(G.Rback, G.Rwin);
    place(c, p, lerpA(-Math.PI / 2, yaw, smooth(E.run0, E.run0 + 0.3, t))); stride(c, D * u, ends(D * u, D, 1.4), 0.75, 1);
    fc = 'terrified'; look = p.clone().add(v3(20, 4.6, 0));
  } else if (t < E.flee0) {                                                 // at the window
    place(c, G.Rwin, Math.PI / 2);
    const hr = smooth(E.horror, E.horror + 0.4, t);
    c.root.position.x -= 0.9 * hr;
    const cnt = NS.office.win.y0 + 0.3, x0 = NS.office.x0 - 0.9;
    if (hr < 0.5) { reach(c, 0, v3(x0, cnt, G.Rwin.z - 0.9), v3(0, -1, -0.5)); reach(c, 1, v3(x0, cnt, G.Rwin.z + 0.9), v3(0, -1, 0.5)); }
    else { c.arms[0].rotation.x = -0.5; c.arms[1].rotation.x = -0.5; c.elbow.forEach((e) => { e.rotation.x = -0.9; }); }
    c.torso.rotation.x = 0.12 - 0.25 * hr;
    look = H(W.att); say = t > L(4).start && t < L(4).end ? visemeAt(L(4).text, L(4).start, L(4).end, t) : undefined;
    fc = t < L(4).end + 0.2 ? 'terrified' : t < E.headUp + 0.2 ? 'nervous' : 'shocked';
  } else if (t < E.flee1 + 0.05) {                                          // back along the platform toward the train
    const A = G.Rwin.clone().add(v3(-0.9, 0, 0)), D = A.distanceTo(G.Rglass), k = clamp((t - E.flee0) / (E.flee1 - E.flee0)), u = k < 0.12 ? k * k / 0.24 : k > 0.78 ? 1 - (1 - k) * (1 - k) / 0.44 : (k - 0.06) / 0.72;
    const p = lp3(A, G.Rglass, clamp(u * 0.94 + (k > 0.78 ? 0.06 * smooth(0.78, 1, k) : 0))), yaw = yawTo(A, G.Rglass);
    place(c, p, lerpA(Math.PI / 2, yaw, smooth(E.flee0, E.flee0 + 0.3, t))); stride(c, D * u, ends(D * u, D, 1.2), 0.75 - 0.35 * smooth(0.8, 1, k), 1 - smooth(0.82, 1, k));
    fc = 'terrified'; look = p.clone().add(v3(-20, 4.4, -4));
  } else {                                                                  // facing the window
    const tg = smooth(E.flee1, E.turnGlass + 0.25, t);
    place(c, G.Rglass, lerpA(yawTo(G.Rwin, G.Rglass), Math.PI, tg));
    c.torso.rotation.x = 0.03 + Math.sin(t * 3.1) * 0.012 * (1 - smooth(23.5, 24.5, t));   // breathing hard, then still
    look = v3(c.root.position.x, 4.9, G.paneZ); fc = 'nervous';
    // the reflection's eyes go first; then his own face empties (the climax)
    if (t > E.reflEyes - 0.3) fc = 'scared';
    const eyesGone = refl ? smooth(E.reflEyes, E.reflEyes1, t) : smooth(23.55, 23.95, t);
    al = { eyes: 1 - eyesGone, brows: Math.min(1 - smooth(E.brows, E.brows1, t), refl ? 1 - eyesGone : 1), mouth: 1 - smooth(E.mouth, E.mouth1, t) };
    if (t > E.mouth - 0.6) fc = 'gasp';
    // a hand comes up toward his face, and stops short
    const hk = smooth(E.touch, E.touch + 0.5, t) * (1 - smooth(25.6, 26.3, t));
    if (hk > 0) { const hp = H(c).add(v3(0.55, -0.55, -0.85)); reach(c, 0, lp3(handAt(c, 0), hp, hk), v3(0.6, -1, -0.2), 1); }
  }
  if (look) lookAtP(c, look, 1, 1.0);
  fadeFace(c, fc, { blink: t > E.reflEyes - 0.5 ? false : blinkAt(t, 0.3), viseme: say }, al);
}

// one pass of the set; who: 'real' or 'refl'
function stage(t, who) {
  const E = EV, refl = who === 'refl';
  poseRen(W.ren, t, who);
  if (refl && t > 25.3) { W.woman.root.visible = true; poseWomanRefl(W.woman, t); }
  else if (t < E.run1 + 2.5) { poseWoman(W.woman, t, who); W.woman.root.visible = true; }
  else W.woman.root.visible = false;                                         // after he leaves her, she is gone from the platform
  poseAtt(W.att, t);
  W.ren.root.updateMatrixWorld(true); W.woman.root.updateMatrixWorld(true); W.att.root.updateMatrixWorld(true);
}

// ---- shots ----
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const O = NS.office, wz = (O.win.z0 + O.win.z1) / 2, ch = W.st.office.chairAt;
  // A: the two of them at the edge, from over the track; she turns to us
  add('open', 0, (u) => ({ pos: lp3(v3(-21.0, 5.0, -8.6), v3(-21.4, 4.9, -7.4), u), look: v3(-22.4, 4.35, 5.2), fov: 46 }));
  // B: along the platform, low: Ren backs toward us; she stands under her light
  add('back', E.back0 + 0.1, (u) => ({ pos: lp3(v3(-18.8, 5.3, -18.5), v3(-18.4, 5.2, -17.4), u), look: v3(-19.2, 4.3, 5.6), fov: 48 }));
  // C: under the flickering tube
  add('flicker', s(2) - 0.15, (u) => ({ pos: lp3(v3(-11.6, 5.4, 8.6), v3(-12.6, 5.3, 8.2), u), look: v3(-22.0, 4.5, 5.6), fov: 44 }));
  // D: he runs; the camera runs with him from the track side
  add('run', E.run0 - 0.05, (u, t) => { const x = W.ren.root.position.x; const z = W.ren.root.position.z; return { pos: v3(x + 8.5 - 2.0 * u, 4.9, z + 9.0), look: v3(x + 0.6, 4.0, z), fov: 50 }; });
  // D2: the office ahead, lit; he reaches its window
  add('arrive', 10.55, (u) => ({ pos: lp3(v3(16, 6.2, 3.2), v3(18.5, 6.0, 3.6), u), look: v3(36, 4.6, 12.5), fov: 44 }));
  // E: from inside the office, over the attendant's shoulder: Ren at the glass
  add('plead', E.run1 + 0.04, (u) => ({ pos: lp3(v3(ch.x + 4.9, 6.25, ch.z + 6.6), v3(ch.x + 4.6, 6.15, ch.z + 6.75), u), look: v3(G.Rwin.x, 4.0, G.Rwin.z - 1.05), fov: 44 }));
  // F: over Ren's shoulder at the attendant, bowed under his cap; he takes it off
  add('cap', s(5) - 0.1, (u) => ({ pos: lp3(v3(G.Rwin.x - 3.4, 6.5, G.Rwin.z - 2.4), v3(G.Rwin.x - 3.0, 6.4, G.Rwin.z - 2.2), u), look: v3(ch.x, 5.6, ch.z), fov: 38 }));
  // G: the face, through the glass (no one speaks)
  add('reveal', E.capOff + 0.25, (u) => ({ pos: lp3(v3(G.Rwin.x - 0.6, 6.1, G.Rwin.z - 1.5), v3(G.Rwin.x - 0.1, 6.0, G.Rwin.z - 1.2), u), look: v3(ch.x, 6.0, ch.z), fov: 30 }));
  // G2: Ren, from inside: horror
  add('horror', E.horror - 0.1, (u) => ({ pos: lp3(v3(ch.x + 0.3, 6.0, ch.z + 1.1), v3(ch.x - 0.4, 5.9, ch.z + 0.9), u), look: H(W.ren).add(v3(0, -0.5, 0)), fov: 36 }));
  // H: behind him as he runs at the arriving train, its headlights in our eyes
  add('flee', E.flee0 + 0.2, (u, t) => { const p = W.ren.root.position; return { pos: v3(p.x + 8.0, 5.0, p.z + 2.6), look: v3(p.x - 12, 4.3, p.z - 3.2), fov: 50 }; });
  // H2: from the back of the platform: the cars slide past and stop; he stops in front of a window
  add('stops', 20.15, (u) => { const x = Math.max(W.ren.root.position.x, -4); return { pos: v3(x + 3.2, 5.4, 15.5 - 0.8 * u), look: v3(x - 1.4, 4.7, -1.0), fov: 50 }; });
  // I: over his shoulder, high: his face in the dark glass
  add('mirror', s(7) - 0.05, (u) => ({ pos: lp3(v3(-1.7, 7.9, 8.4), v3(-2.0, 7.7, 7.6), u), look: v3(-4.6, 5.1, G.paneZ), fov: 36 }));
  // J: closer on the face in the glass: the eyes go
  add('eyes', E.reflEyes - 0.25, (u) => ({ pos: lp3(v3(-2.5, 7.2, 6.3), v3(-2.7, 7.1, 5.8), u), look: v3(-4.25, 5.35, G.paneZ), fov: 27 }));
  // K: his own face, from between him and the train
  add('vanish', 23.95, (u) => ({ pos: lp3(v3(-3.6, 5.6, G.paneZ + 0.5), v3(-3.75, 5.5, G.paneZ + 0.95), u), look: H(W.ren).add(v3(0, -0.35, 0)), fov: 38 }));
  // L: back over his shoulder: the blank face in the glass, and the woman behind him
  add('found', 25.3, (u) => ({ pos: lp3(v3(-2.0, 7.3, 8.9), v3(-2.2, 7.1, 8.2), u), look: v3(-3.9, 5.3, G.paneZ), fov: 38 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const INSIDE = new Set(['plead', 'horror']);

function renderAt(t) {
  const E = EV, st = W.st;
  stage(t, 'real');                                                         // pose first: shots that follow a character read this frame's pose
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { name: 'thumb', pos: v3(-17.6, 5.2, 10.0), look: v3(-22.4, 4.4, 5.8), fov: 44 };
  applyEnv(ctx, INSIDE.has(sh.name) ? OFFICE : NITE);
  // the flickering tube over the woman: buzzing dips, worse while she speaks; dark for a moment after her line
  { const sp = t > L(2).start - 0.4 && t < L(2).end + 0.3 ? 1 : 0.35, n = Math.sin(t * 37.0) * Math.sin(t * 13.3 + 1.2) * Math.sin(t * 5.1);
    let k = 1 - sp * (n > 0.35 ? 0.85 : n > 0.15 ? 0.4 : 0) - (Math.sin(t * 61) > 0.96 ? 0.5 : 0);
    if (t > L(2).end + 0.05 && t < L(2).end + 0.25) k = 0.08;
    k = clamp(k, 0.05, 1); st.flicker.level(k); W.flickL.intensity = W.flickL.userData.I * k * KEY; }
  // the office: its tube; the crossing far down the line rings while the train comes
  st.update(t);
  st.crossing.set(t, t > 16.8 && t < TR.tStop + 0.3 ? 1 : 0);
  // the train: at its x; headlights on; the mirror pane only once it stands still
  const tx = trainX(t, TR); W.train.position.x = tx; W.train.visible = t > 15.5;
  const stopped = t >= TR.tStop - 0.02;
  W.dust.update(t);
  // the reflection, as the glass has it; then the platform as it is
  W.glass.mesh.visible = stopped;
  if (stopped) {
    stage(t, 'refl'); W.glass.capture(sh.pos, sh.look, sh.fov, [W.dust, W.train], 0.55);   // the train itself is behind the glass: not in its mirror
  }
  stage(t, 'real');
  if (sh.name === 'found' || sh.name === 'mirror' || sh.name === 'eyes') W.woman.root.visible = false;
  ctx.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: 60, shadows: true, black: 0 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep601', { look: 'pro', avatars: Object.values(AV), models: ['pf_vending_machine'] }); L = ctx.L;
  EV = events();
  // a caption leaves soon after its line: the silences stay clean
  for (const c of ctx.TL.captions) { const ln = ctx.TL.lines.find((l) => c.start >= l.start - 0.02 && c.start < l.end); if (ln) c.end = Math.min(c.end, ln.end + 0.25); }
  await loadAlti(['neutral', 'surprised', 'scared', 'terrified', 'nervous', 'shocked', 'gasp']);
  await loadPF(NS_PF);
  const { scene, camera } = ctx; camera.far = 3000; camera.near = 0.08; camera.updateProjectionMatrix();
  ctx.sky.mesh.visible = false;
  const art = await loadArt();
  U.skinGlow = 0.12;
  W.st = station(scene, { art });
  // the vending machine: lit, by the seats
  { const vm = model('pf_vending_machine', { parent: scene, height: 6.4 }); vm.position.set(-50.5, 0, NS.backZ - 2.4); vm.rotation.y = Math.PI;
    const l = new THREE.PointLight('#dff3ff', 40, 18, 1.8); l.position.set(-50.5, 4, NS.backZ - 5.5); scene.add(l); }
  // the cast
  const mk = (k, o = {}) => { const c = makeCharacter({ avatar: AV[k], alti: true, skin: SKIN[k], caustic: false, scale: QS, ...o }); scene.add(c.root); c.root.traverse((m) => { if (m.isMesh) m.castShadow = true; }); jointify(c); c.ud = {}; return c; };
  W.ren = mk('ren'); W.woman = mk('woman'); W.att = mk('att');
  // the faceless: no sheet at all, just the head's plain skin
  W.woman.faceSheet.visible = false; W.att.faceSheet.visible = false;
  W.woman.setFace = () => {}; W.att.setFace = () => {};
  W.ren.root.traverse((m) => { if (m.isMesh) m.layers.enable(1); });
  wearCoat(W.woman, { color: '#e7ddc6', len: 0.62 });
  // the attendant's cap: its meshes leave the head and follow a matrix we set (on his head, in his hand, on the desk)
  { const capMeshes = []; W.att.head.traverse((m) => { if (m.isMesh && m.material.map && /Hat/i.test(m.material.map.image?.src || m.material.map.name || '')) capMeshes.push(m); });
    W.cap = new THREE.Group(); W.cap.matrixAutoUpdate = false; scene.add(W.cap);
    const holder = new THREE.Group(); W.cap.add(holder); capMeshes.forEach((m) => { m.parent.remove(m); holder.add(m); });
    W.capOffInv = new THREE.Matrix4();
    // grey hair under it, cut short: a shell over the crown and the back of the head
    const hb = new THREE.Box3(); W.att.head.traverse((m) => { if (m.isMesh && !capMeshes.includes(m) && m !== W.att.faceSheet) { m.geometry.computeBoundingBox(); hb.union(m.geometry.boundingBox); } });
    const sz = hb.getSize(v3()), cn = hb.getCenter(v3()), hair = new THREE.MeshStandardMaterial({ color: '#55585c', roughness: 0.95 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(sz.x * 1.03, sz.y * 0.1, sz.z * 1.03), hair); top.position.set(cn.x, hb.max.y - sz.y * 0.04, cn.z);
    const back = new THREE.Mesh(new THREE.BoxGeometry(sz.x * 1.05, sz.y * 0.55, sz.z * 0.2), hair); back.position.set(cn.x, hb.max.y - sz.y * 0.32, hb.min.z + sz.z * 0.06);
    const sides = [-1, 1].map((sx) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sz.x * 0.08, sz.y * 0.3, sz.z * 0.45), hair); m.position.set(cn.x + sx * sz.x * 0.51, hb.max.y - sz.y * 0.3, cn.z - sz.z * 0.2); return m; });
    [top, back, ...sides].forEach((m) => { m.castShadow = true; W.att.head.add(m); });
    W.capMeshes = capMeshes; }
  layout();
  // the seated attendant's thigh thickness: hips sit that far above the stool
  { const lb = new THREE.Box3(); W.att.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); }); G.attLegT = (lb.max.z - lb.min.z) / 2; }
  // the train, and its window that is a mirror
  W.train = commuterTrain(); W.train.position.set(trainX(0, TR), 0, NS.trackZ); scene.add(W.train);
  { const wx = TR.xs + W.train.windows[WIN_I].x, ww = W.train.windows[WIN_I].w - 0.3, [y0, y1] = NS.car.win;
    W.glass = nightGlass(ctx, { x0: wx - ww / 2, x1: wx + ww / 2, y0: y0 + 0.12, y1: y1 - 0.12, z: G.paneZ, gain: parseFloat(Q.get('refl') || '0.85'), through: 0.55, tint: '#e8eeff' }); }
  // lights: the canopy tubes as a few soft points, a shadowed spot over the woman (the flicker), a shadowed spot over Ren's window place
  for (let x = -76; x < 34; x += 16) for (const z of [5.2, 18.5]) { const l = new THREE.PointLight('#e4f1ff', 34, 30, 1.6); l.position.set(x + 4, NS.canopy.y - 2.2, z); scene.add(l); }
  W.flickL = new THREE.SpotLight('#eef7ff', 260, 34, 0.9, 0.6, 1.5); W.flickL.position.set(-24, NS.canopy.y - 1.7, 5.4); W.flickL.userData.I = 260;
  W.flickL.castShadow = true; W.flickL.shadow.mapSize.set(1024, 1024); W.flickL.shadow.bias = -0.002; W.flickL.shadow.normalBias = 0.04;
  { const tg = new THREE.Object3D(); tg.position.set(-23, 0, 6); scene.add(tg); W.flickL.target = tg; } scene.add(W.flickL);
  W.keyR = new THREE.SpotLight('#f0f6ff', 200, 36, 0.8, 0.6, 1.5); W.keyR.position.set(-1.0, NS.canopy.y - 1.7, 7.5); W.keyR.castShadow = true; W.keyR.shadow.mapSize.set(1024, 1024); W.keyR.shadow.bias = -0.002;
  { const tg = new THREE.Object3D(); tg.position.set(-4, 2, 2); scene.add(tg); W.keyR.target = tg; } scene.add(W.keyR);
  W.dust = dust(scene, { count: 220, color: '#e8f2ff', size: 14, height: 9, centre: v3(-16, 6, 8), pointSize: 0.38, amount: 0.16 });
  // the sky: a Ponlai midnight still (moon, cloud) at infinity, repeated round the horizon
  { let tex = null; try { tex = await loadPlate('/web/assets/ponlai/ghost01_sky.jpg'); } catch { tex = null; }
    const plates = tex ? [0, 90, 180, 270].map((yaw) => ({ tex, yaw, pitch: 24, fov: 60, aspect: 16 / 9, gain: 1 })) : [];
    W.sky = seaSky(scene, plates, { gain: 0.75, twinkle: 0, sea: '#0d1428', sky: '#101a3a' }); }
  W.shots = shots();
  // the finish: metered exposure, local tone, cool shadows with warm skin kept
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('pkey') || '0.11'), strength: 0.4, maxEV: 0.8, highlight: 6,
    localTone: { hinge: 0.12, high: 0.14, low: 0.12, width: 100 }, shadowContrast: { pivot: 0.03, slope: 0.08 },
    lut: { white: [0.99, 1.0, 1.02], shadows: { tint: [-0.004, 0.004, 0.016], sat: 1.05 }, mids: { tint: [0.002, 0.001, -0.001], sat: 1.06 }, highs: { tint: [0.008, 0.004, -0.006], sat: 0.98 },
      contrast: 0.12, bands: [{ hue: 32, width: 26, chroma: 0.12, bright: 0.02 }, { hue: 210, width: 40, chroma: 0.1 }] } });
  console.warn('ep601', JSON.stringify({ hip: +(W.ren.hipY * QS).toFixed(2), legT: +G.attLegT.toFixed(2), ren: H(W.ren).toArray().map((x) => +x.toFixed(2)), dur: ctx.dur, cap: W.capMeshes.length, pane: W.glass.mesh.position.toArray().map((x) => +x.toFixed(2)), paneW: W.glass.mesh.geometry.parameters.width }));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep601 = { W, THREE, ctx, L, EV, G };
  return expose(ctx, renderAt, 1.2, EV);
}
