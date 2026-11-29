// UNH-006 "How to Politely Return a Late Library Book" (RelatableDZack-style surreal etiquette guide), ~60 s, 9:16, 60 fps.
// Your library book is nine years late (a red police beacon spins on its spine, a seagull's searchlight at the window). You
// apologise to it, carry it to the library like a baby with a giant cherry as a gift, and at the desk every apology doubles the
// fine: twelve apologies turn one apple into 4,096. A fox behind the library sells apples; you order all of them and they come
// in through the glass dome. The satisfied owl stamps the book, then you; you are now a library book, and a horse who has never
// returned anything borrows you.
// Lead: farm_trend_egirl with an animated Alti Wyre face; the animals are the user's local villager models (engine/acnh.js:
// never named in captions). Sets: engine/library765.js (Polyfork models + code). AAA VFX kit: the crystal-fracture impact
// frame, shockwaves and chroma kicks; colormono.js for the 4,096 freeze and the beacons. Timings come from the narration's
// word times (build/ep765/timeline.json): a re-voice moves the picture.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installColorMono } from '../engine/colormono.js';
import { smoke } from '../engine/inventcar.js';
import { shaft } from '../engine/atmos.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, walkBetween, talkEnvelope, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';
import { librarySets, hardback, searchlight, beacon, dateStamp, dueDecal, toteBag, appleAvalanche, domeShards, hash, bboxOf } from '../engine/library765.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const LEAD = 'farm_trend_egirl';

// The avatar's plaid skirt is layered clothing that the OBJ export did not carry: the upper legs (and any lower-torso
// skin) were bare from the hips to the leg warmers. Paint those skin pixels as dark plaid bottoms, matching the plaid hem
// the textures already have (episode-local; the shared avatar files stay as they are).
async function plaidBottoms(g) {
  const done = new Map();
  const plaid = (x, y) => {
    const u = ((x % 24) + 24) % 24, v = ((y % 24) + 24) % 24;
    let c = [40, 38, 46];
    if (u < 3 || v < 3) c = [74, 72, 84];
    if ((u >= 11 && u < 12) || (v >= 11 && v < 12)) c = [128, 34, 48];
    if ((u < 3) && (v < 3)) c = [96, 94, 108];
    return c;
  };
  const paint = async (tex) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    if (!/t_(LeftUpperLeg|RightUpperLeg|LowerTorso)\.jpg/.test(src)) return null;
    if (done.has(src)) return done.get(src);
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
    const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2];
      if (r > 170 && r - b > 40 && r - gg > 15 && gg - b > 10) {   // skin (#e8bea0-ish)
        const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), c = plaid(px, py);
        a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2];
      }
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY;
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; g.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; W.plaid = (W.plaid || 0) + 1; } }
  console.warn('plaid bottoms on ' + (W.plaid || 0) + ' meshes');
}

// ---- palettes per set ----
const ENV_DAY = { ...DAY, ...P({ top: '#4f8fdc', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.45, 0.8, 0.5), sunI: 3.0, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.16, contrast: 1.04,
  clarity: 0.12, bounce: 0.4,   /* 0.12: 0.3 drew thin edge halos (ep761's finding) */ fogNear: 300, fogFar: 1700, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_NIGHT = { ...ENV_DAY, ...P({ top: '#060a1e', horizon: '#1a2448', haze: '#0c1022', sunColor: '#9fb4ff', hemiSky: '#3a4a90', hemiGround: '#1a1420' }),
  sunDir: v3(-0.75, 0.55, 0.15), sunI: 0.55, hemiI: 0.32, amb: 0.06, envI: 0.12, exposure: 1.0, saturation: 1.1, contrast: 1.06, bounce: 0.15, fogNear: 400, fogFar: 2000 };
const ENV_LIB = { ...ENV_DAY, ...P({ hemiSky: '#ffe9c8', hemiGround: '#7a5a3a', sunColor: '#fff2d8', haze: '#e8dcc4' }),
  sunDir: v3(0.18, 1, 0.12), sunI: 3.4, hemiI: 0.62, amb: 0.14, envI: 0.3, bounce: 0.5, fogNear: 400, fogFar: 2000 };
const ENV_IN = { ...ENV_DAY, ...P({ hemiSky: '#ffe2bd', hemiGround: '#5a4030', haze: '#2a2018' }),
  sunDir: v3(0.2, 1, 0.1), sunI: 0.0, hemiI: 0.55, amb: 0.12, envI: 0.25, bounce: 0.4, fogNear: 400, fogFar: 2000 };
const ENV_HOME = { ...ENV_IN, ...P({ hemiSky: '#ffcfa0', hemiGround: '#3a2418' }), hemiI: 0.38, amb: 0.08 };

// ---- rig helpers (ep751) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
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
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.08, 0, 0)); }
// a bow from the hips: k 0..1 (0.95 rad at 1), the head follows
function bow(c, k, deep = 0.95) { c.torso.rotation.x = deep * k; c.neck.rotation.x = 0.15 * k; }
const fwdOf = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const sideOf = (yaw) => v3(Math.cos(yaw), 0, -Math.sin(yaw));
// a bow schedule: down over 0.22 s, held, up over 0.25 s
const bowK = (t, t0, hold = 0.25, dn = 0.22, up = 0.25) => smooth(t0, t0 + dn, t) * (1 - smooth(t0 + dn + hold, t0 + dn + hold + up, t));

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    nine: wordT('nine'), s1: L(1).start, apol0: wordT('apologise', 1), book2: wordT('book', 2), l1end: L(1).end,
    s2: L(2).start, baby: wordT('baby'), s3: L(3).start, criminals: wordT('criminals'), s4: L(4).start, gift: wordT('gift'),
    s5: L(5).start, owl1: wordT('owl', 1), date: wordT('date'), s6: L(6).start, first: wordT('first', 2), s7: L(7).start,
    s8: L(8).start, doubles: wordT('doubles'), s9: L(9).start, that: wordT('that'), apol3: wordT('apologise', 4), cherry: wordT('cherry'),
    apol4: wordT('apologise', 5), apologising: wordT('apologising'), l9end: L(9).end, s10: L(10).start, four: wordT('four'), apples: wordT('apples', 1),
    s11: L(11).start, fox: wordT('fox'), s12: L(12).start, fair: wordT('fair'), s13: L(13).start, all: wordT('all'), l13end: L(13).end,
    s14: L(14).start, satisfied: wordT('satisfied'), s15: L(15).start, book3: wordT('book', 3), you1: wordT('you', 1),
    s16: L(16).start, s17: L(17).start, borrows: wordT('borrows'), s18: L(18).start, two: wordT('two'), s19: L(19).start, never: wordT('never'),
    not: wordT('not', 4), l19end: L(19).end, end: ctx.dur,
  };
  // the beacon calms in the silence after line 1
  T.calm0 = T.l1end + 0.15; T.calm1 = T.calm0 + 0.75; T.lastBlink = T.calm1 + 0.15; T.straight = T.lastBlink + 0.2;
  // the twelve flips: 1 -> 2 on "Apologise.", 4 / 8 / 16 on the three spoken ones, then the blur to 4,096 landing on "four"
  T.flips = [T.s7 + 0.55, T.that + 0.25, T.cherry + 0.32, T.apologising + 0.35];
  const b0 = Math.max(T.l9end + 0.02, T.apologising + 0.75), b1 = wordT('ninetysix') + 0.05;
  for (let i = 0; i < 8; i++) { const u = (i + 1) / 8; T.flips.push(b0 + (b1 - b0) * (1 - Math.pow(1 - u, 1.6))); }
  T.land = T.flips[11];
  // the climax (silent): a tap on the dome, a second tap, the break, the pour, the aftermath
  T.c0 = T.l13end + 0.12; T.tap1 = T.c0 + 0.45; T.tap2 = T.tap1 + 1.0; T.brk = T.tap2 + 0.6; T.c2 = T.brk + 1.05;
  T.thunk1 = T.book3 + 0.05; T.thunk2 = T.you1 + 0.1;
  T.grab = T.borrows + 0.1; T.slot = T.l19end + 0.35; T.leave = T.slot + 0.9; T.pop = T.slot + 2.1;
}

// ---- the lead ----
function bookOnDesk(t) {
  const B = W.L.book, d = B.userData.dims, dk = W.deskP;
  // lying flat (spine toward her, +x), stood upright when she sets it up
  const up = smooth(T.s1 + 0.15, T.s1 + 0.75, t);
  B.quaternion.setFromEuler(new THREE.Euler(up * Math.PI / 2, Math.PI / 2, 0, 'YXZ'));
  B.position.set(dk.x, W.L.deskTop + 0.01 + up * d.h / 2 + Math.sin(up * Math.PI) * 0.5, dk.z);
  // the beacon: upright on the cover by the spine while the book lies flat, on the spine's head once it stands
  B.beacon.position.set(lerp(-d.w / 2 + 0.45, -d.w / 2 + 0.05, up), lerp(d.d + 0.04, d.d / 2, up), lerp(-d.h / 2 + 0.45, -d.h / 2 - 0.02, up));
  B.beacon.rotation.x = -up * Math.PI / 2;
}
function poseLead(t) {
  const c = W.g; rs(c); c.root.visible = true;
  W.tote.visible = true; W.decal.visible = t >= T.thunk2; W.headBeacon.visible = false; W.endGlow.intensity = 0;
  let fc = 'neutral', look = null, o = {};
  if (t < T.s2) {                                                      // the bedroom
    const p = W.leadBed; place(c, p, -Math.PI / 2); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.3) * 0.02);
    const B = W.L.book;
    // she picks the book up and stands it upright on the desk, then bows deeply to it
    const set = smooth(T.s1, T.s1 + 0.3, t) * (1 - smooth(T.s1 + 0.75, T.s1 + 1.05, t));
    if (set > 0) { B.updateMatrixWorld(true); const bp = B.getWorldPosition(v3()); reach(c, 0, bp.clone().add(v3(0.3, 0.3, 0.75)), v3(0.4, -1, 0.3), set); reach(c, 1, bp.clone().add(v3(0.3, 0.3, -0.75)), v3(0.4, -1, -0.3), set); }
    const bk = smooth(T.apol0 - 0.25, T.apol0 + 0.2, t) * (1 - smooth(T.calm1 + 0.25, T.straight + 0.1, t));
    bow(c, bk, 1.05); c.arms.forEach((a, i) => { if (set <= 0) { a.rotation.x = -0.15 * bk; } });
    fc = t < T.s1 ? 'neutral' : t < T.apol0 - 0.3 ? 'focused' : 'neutral';
    look = W.L.book.getWorldPosition(v3());
    if (t >= T.lastBlink && t < T.lastBlink + 0.3) fc = 'neutral';
  } else if (t < T.s5) {                                               // the street: cradling the book, walking slowly
    const u = clamp((t - T.s2 - 0.1) / (T.s5 - T.s2 - 0.1)), p = lp3(W.walkA, W.walkB, u);
    place(c, p, Math.PI / 2); const ph = (p.x - W.walkA.x) * 0.75; legs(c, ph, 0.42, 0.02);
    c.torso.rotation.x = -0.06; c.root.position.y = Math.abs(Math.sin(ph)) * 0.05;
    const pull = t >= T.s4;
    const ch = c.root.localToWorld(xs(0, 3.0 * QS, 1.15));
    reach(c, 0, ch.clone().add(sideOf(Math.PI / 2).multiplyScalar(0.55 * (W.sx ?? 1))).add(v3(0, -0.1, 0)), v3(0, -1, 0.2));
    if (!pull) reach(c, 1, ch.clone().add(sideOf(Math.PI / 2).multiplyScalar(-0.7 * (W.sx ?? 1))).add(v3(0, 0.25, 0)), v3(0, -1, 0.2));
    else reach(c, 1, W.cartHandle(), v3(0, -1, -0.3));
    fc = 'neutral'; look = p.clone().add(v3(20, 5.4, 0));
    if (t > T.s3 && t < T.s4) look = p.clone().add(v3(12, 5.2, 2));
    if (W.catBowAt(t)) { fc = 'happy'; }
  } else if (t < T.s11) {                                              // the desk
    const p = W.leadDesk; place(c, p, Math.PI); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.5) * 0.02);
    look = W.owlHead();
    // the staring contest: both stare; she blinks first on "Apologise."
    if (t >= T.s6 - 0.2) fc = 'shocked';
    if (t >= T.s7) fc = t < T.s7 + 0.14 ? 'shocked' : 'neutral';
    if (t >= T.s7 && t < T.s7 + 0.14) o.closed = true;
    if (t >= T.s6 - 0.2 && t < T.s7) o.noBlink = true;
    // the bows: one per flip, the cherry one turns to point at the door first
    let k = 0;
    T.flips.forEach((tf, i) => { const dn = i < 4 ? 0.22 : 0.08, hold = i < 4 ? 0.2 : 0.04; k = Math.max(k, bowK(t, tf - dn, hold, dn, i < 4 ? 0.28 : 0.08)); });
    if (t > T.land - 0.06) k = 1;                       // frozen mid-bow on 4,096
    if (t > T.land + 1.05) k = 1 - smooth(T.land + 1.05, T.land + 1.4, t);
    const ptK = smooth(T.cherry - 0.8, T.cherry - 0.55, t) * (1 - smooth(T.cherry - 0.15, T.cherry + 0.04, t));
    if (ptK > 0) { c.root.rotation.y = Math.PI + 2.4 * ptK; reach(c, 1, c.root.localToWorld(xs(-1.0, 5.4 * QS, 2.4)), v3(-1, -0.2, 0), ptK); look = W.cherryP(); }
    bow(c, k, 0.95);
    if (k > 0.3) fc = t > T.land - 0.06 && t < T.land + 1.2 ? 'shocked' : 'nervous';
  } else if (t < T.c0) {                                               // the yard: the bell bag, then a finger straight up
    const p = W.leadYard; place(c, p, yawTo(p, W.foxP)); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.4) * 0.02);
    look = W.foxHead();
    const give = smooth(T.s13 - 0.05, T.s13 + 0.3, t) * (1 - smooth(T.all - 0.05, T.all + 0.15, t));
    if (give > 0) reach(c, 1, W.bagGive(), v3(-0.6, -1, 0), give);
    const up = smooth(T.all + 0.05, T.all + 0.3, t);
    if (up > 0) { reach(c, 0, c.root.localToWorld(xs(0.7, 8.4 * QS, 0.5)), v3(1, 0, 0), up); look = c.root.position.clone().add(v3(0, 30, -8)); }
    fc = t < T.s12 ? 'neutral' : t < T.s13 ? 'suspicious' : t < T.all ? 'smug' : 'neutral';
  } else if (t < T.s14) {                                              // the climax: she isn't in it
    c.root.visible = false; W.tote.visible = false;
  } else if (t < T.s16) {                                              // standing on the apples at the desk; the stamps
    const p = W.leadPile(); place(c, p, yawTo(p, W.owlPile)); legs(c, 0, 0, 0); armsDown(c);
    const bk = smooth(T.thunk2 - 0.5, T.thunk2 - 0.05, t) * (1 - smooth(T.thunk2 + 0.55, T.thunk2 + 0.85, t));
    bow(c, bk, 0.62);
    look = W.owlHead(); fc = t < T.thunk2 - 0.05 ? 'neutral' : t < T.thunk2 + 0.4 ? 'shocked' : 'neutral';
    if (t > T.thunk2 && t < T.thunk2 + 0.12) o.closed = true;
  } else if (t < T.grab) {                                             // stood rigidly on the giant shelf
    place(c, W.L.giantCase.slot.clone().setY(W.L.giantCase.boardY), 0); legs(c, 0, 0, 0); armsDown(c, 0);
    c.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.0; });
    fc = 'neutral'; o.noBlink = t < T.s17; look = ctx.camera.position.clone();
  } else if (t < T.slot - 0.5) {                                       // carried rigid under the horse's arm
    W.carry(c, t); fc = 'neutral'; look = null;
    if (t > T.s18 && t < T.s19) { lookAtP(c, ctx.camera.position, 0.6); }
  } else {                                                             // slotted onto the horse's shelf; the beacon on her head
    const s = W.L.homeCase.slot;
    const k = smooth(T.slot - 0.5, T.slot, t), st = s.clone().setY(W.L.homeCase.boardY), front = st.clone().add(v3(0, 0.3, 3.6));
    if (k >= 1) { place(c, st, 0); legs(c, 0, 0, 0); armsDown(c, 0); }
    else {
      W.carry(c, t);
      const a = clamp(k / 0.55), b = clamp((k - 0.55) / 0.45);
      if (b <= 0) { const mid0 = v3(0, 2.7, 0).applyQuaternion(c.root.quaternion), ctr0 = c.root.position.clone().add(mid0);
        c.root.quaternion.slerp(new THREE.Quaternion(), easeInOut(a)); const mid = v3(0, 2.7, 0).applyQuaternion(c.root.quaternion);
        c.root.position.copy(lp3(ctr0, front.clone().add(v3(0, 2.7, 0)), easeInOut(a))).sub(mid); }
      else { c.root.quaternion.identity(); c.root.position.copy(lp3(front, st, easeInOut(b))); }
    }
    fc = 'neutral'; look = null; o.noBlink = t > T.pop - 0.4 && t < T.pop + 0.5;
    const pk = smooth(T.pop - 0.08, T.pop + 0.06, t);
    if (pk > 0) { W.headBeacon.visible = true; W.headBeacon.scale.setScalar(pk * (1 + 0.25 * Math.sin(clamp((t - T.pop) / 0.25) * Math.PI))); W.headBeacon.set(1, (t - T.pop - 0.1) * 7.5, 1); }
    W.endGlow.intensity = pk > 0 ? 26 * pk * Math.pow(Math.max(0, Math.cos((t - T.pop - 0.1) * 7.5)), 2) : 0;
    if (pk > 0) { c.root.updateMatrixWorld(true); W.endGlow.position.copy(W.headBeacon.getWorldPosition(v3())).add(fwdOf(c.root.rotation.y).multiplyScalar(1.2)); }
    if (t > T.pop + 0.6) fc = 'neutral';
  }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.27, o);
}

// ---- the villagers ----
function poseAnimals(t) {
  const { owl, fox, horse, gull, cat1, cat2, bun } = W;
  for (const v of [owl, fox, horse, gull, cat1, cat2, bun]) v.root.visible = false;
  W.stamp.visible = false; W.bag.visible = false; W.owlApple.visible = false;
  // the seagull with the searchlight: at the bedroom window, then over the street
  if (t < T.s2) {
    gull.root.visible = true; const p = W.gullBed.clone().add(v3(0, Math.sin(t * 2.2) * 0.35, Math.sin(t * 1.3) * 0.3));
    gull.root.position.copy(p); gull.root.rotation.y = Math.PI / 2 + 0.25; gull.body('cheer', t * 1.6); gull.fx({ tilt: Math.sin(t * 2.2) * 0.06 });
    gull.face({ eyes: blinkEyes(t, 5) });
    W.searchB.visible = true; W.searchB.aim(W.gullHand(gull), W.L.book.getWorldPosition(v3()).add(v3(0, 0.3, 0)), 520, 0.05);
  } else W.searchB.visible = false;
  if (t >= T.s2 && t < T.s5) {
    gull.root.visible = true; const lx = W.leadX(t);
    const p = v3(lx - 4.5, 12 + Math.sin(t * 2.0) * 0.4, W.L.walkZ + 5);
    gull.root.position.copy(p); gull.root.rotation.y = -Math.PI / 2 + 0.6; gull.body('cheer', t * 1.6); gull.fx({ tilt: Math.sin(t * 2) * 0.06 });
    gull.face({ eyes: blinkEyes(t, 5), talk: t > T.s3 + 0.1 && t < T.s3 + 0.35 ? talkEnvelope(t, [T.s3 + 0.1, T.s3 + 0.35]) : 0 });
    W.searchS.visible = true; W.searchS.aim(W.gullHand(gull), W.g.root.position.clone().add(v3(0, 2.5, 0)), 900, 0.1);
  } else W.searchS.visible = false;
  // the two cats on the pavement: they stop and bow as she passes
  if (t >= T.s2 && t < T.s5) {
    [[cat1, W.cat1P, 3], [cat2, W.cat2P, 4]].forEach(([v, p, sd]) => {
      v.root.visible = true; v.root.position.copy(p);
      const lx = W.leadX(t), near = lx > p.x - 7 && lx < p.x + 6;
      const tb = W.catBowT(p.x);
      v.root.rotation.y = wrap(yawTo(p, W.g.root.position) * smooth(tb - 0.6, tb - 0.2, t) + 0 * (1 - smooth(tb - 0.6, tb - 0.2, t)));
      v.body('idle', t + sd);
      const b = smooth(tb - 0.15, tb + 0.15, t) * (1 - smooth(tb + 0.9, tb + 1.2, t));
      v.fx({ lean: 0.55 * b });
      v.face({ eyes: b > 0.3 ? 'shut' : blinkEyes(t, sd) });
      void near;
    });
  }
  // the owl at the desk (standing on a box behind the counter)
  if (t >= T.s5 && t < T.s11) {
    owl.root.visible = true; owl.root.position.copy(W.owlP); owl.root.rotation.y = 0;
    const tap = smooth(T.doubles - 0.35, T.doubles - 0.1, t) * (1 - smooth(T.doubles + 0.35, T.doubles + 0.6, t));
    owl.body('idle', t);
    const reading = t > T.s5 + 0.3 && t < T.date + 0.2;
    owl.fx({ lean: reading ? 0.28 : 0, turn: tap * 0.8 });
    const hd = owl.model.getObjectByName('Head'); if (hd && reading) hd.rotation.x += 0.35;
    // the stamp in his right wing from "doubles" (he taps the board with it); held by the wrist bone
    if (t > T.s8 - 0.2) { W.stamp.visible = true; W.holdStamp(owl, tap); }
    const wide = t >= T.date + 0.25;
    owl.face({ eyes: wide && t < T.s7 + 0.5 ? 'wide' : t > T.land - 0.05 && t < T.land + 1.2 ? 'wide' : blinkEyes(t, 8) });
  }
  // the fox at his tent: spreads his paws, leans in, the wink (a squint, a head tilt, a glint), takes the bag
  if (t >= T.s11 && t < T.c0) {
    fox.root.visible = true; fox.root.position.copy(W.foxP); fox.root.rotation.y = 0;
    const spread = t > T.fox - 0.1 && t < T.s12;
    if (spread) fox.body('cheer', t - T.fox, { blend: t < T.fox + 0.15 ? ['idle', t, 1 - (t - T.fox + 0.1) / 0.25] : null });
    else if (t >= T.s13 + 0.2) fox.body('clap', t - T.s13);
    else fox.body('idle', t);
    const wink = smooth(T.fair - 0.35, T.fair - 0.1, t) * (1 - smooth(T.fair + 0.5, T.fair + 0.7, t));
    fox.fx({ lean: 0.18 * wink + (spread ? -0.08 : 0), tilt: 0.22 * wink, hop: hopAt(t, T.s12 + 0.15, 0.4) });
    fox.face({ eyes: wink > 0.5 ? 'shut' : t > T.s13 + 0.2 ? 'happy' : 'squint' });
    W.glint.visible = wink > 0.6; if (W.glint.visible) { const hd = fox.model.getObjectByName('Head'); hd.updateMatrixWorld(true); W.glint.position.copy(hd.getWorldPosition(v3())).add(v3(0.55, 0.55, 1.1)); W.glint.material.rotation = (t - T.fair) * 3; W.glint.scale.setScalar(1.6 * Math.sin(clamp((wink - 0.6) / 0.4) * Math.PI * 0.5 + 0.0) + 0.2); }
    // the bell bag: in her hand, then his
    if (t > T.s13 - 0.1) { W.bag.visible = true; const p = t < T.all - 0.05 ? W.bagGive() : W.bagFox(); W.bag.position.copy(p).add(v3(0, -0.6, 0)); }
  } else W.glint.visible = false;
  // the climax: the owl looks up; the bunny reads at the table, then is buried
  if (t >= T.c0 && t < T.s14) {
    owl.root.visible = true; owl.root.position.copy(W.owlP); owl.root.rotation.y = 0; owl.body('idle', t);
    const upK = smooth(T.tap1 - 0.05, T.tap1 + 0.25, t);
    owl.fx({ lean: -0.35 * upK }); owl.face({ eyes: t > T.tap1 ? 'wide' : 'open' });
    const hd = owl.model.getObjectByName('Head'); if (hd) hd.rotation.x -= 0.5 * upK;
    bun.root.visible = true; bun.root.position.copy(W.bunP); bun.root.rotation.y = Math.PI / 2;
    bun.body('idle', t); bun.fx({ lean: 0.12 }); bun.face({ eyes: t > T.brk + 0.35 ? 'wide' : 'half', talk: t > T.brk + 0.7 && t < T.brk + 0.95 ? 0.6 : 0 });
    const sink = smooth(T.brk + 0.75, T.brk + 1.15, t); bun.root.position.y = Math.max(0, W.av.hAt(W.bunP.x, W.bunP.z) * smooth(T.brk + 0.35, T.brk + 1.3, t) - bun.height * 0.82);
    W.bunBook.visible = sink < 0.6;
  } else W.bunBook.visible = false;
  // after: the owl's head out of the pile, an apple on his head; then he rises a little and stamps
  if (t >= T.s14 && t < T.s16) {
    owl.root.visible = true; const base = W.owlP.clone(); const pileH = W.av.hAt(base.x, base.z);
    const zz = W.owlPile.z, hf = W.av.hAt(W.owlPile.x, zz), emerge = smooth(T.s14 - 0.25, T.s14 + 0.3, t), up2 = smooth(T.s15 - 0.35, T.s15, t);
    owl.root.position.set(W.owlPile.x, hf - owl.height * (0.92 - 0.52 * emerge - 0.22 * up2), zz); owl.root.rotation.y = 0.25; void pileH;
    owl.body('idle', t);
    const lean = smooth(T.thunk2 - 0.45, T.thunk2 - 0.08, t) * (1 - smooth(T.thunk2 + 0.4, T.thunk2 + 0.7, t));
    owl.fx({ lean: 0.35 * lean });
    owl.face({ eyes: t < T.s15 ? 'happy' : t < T.thunk1 + 0.2 ? 'happy' : 'happy' });
    W.owlApple.visible = true; { const hd = owl.model.getObjectByName('Head'); hd.updateMatrixWorld(true); const p = hd.getWorldPosition(v3()); W.owlApple.position.copy(p).add(v3(0, owl.height * 0.43, 0)); /* on top of the head: 0.36 sank it into the head from behind */ W.owlApple.rotation.set(0.1, 0.5, 0); }
    if (t > T.s15 - 0.4) { W.stamp.visible = true; W.stampFlow(t); }
  }
  // the horse: walks up to the giant shelf, takes her, carries her down the street and home, shelves her, leaves
  if (t >= T.s17 - 0.01 && t < T.end) {
    horse.root.visible = true; W.poseHorse(t);
  }
  // the owl waving his date stamp from the library door (the street, on "two weeks")
  if (t >= T.s18 && t < T.s19) {
    owl.root.visible = true; owl.root.position.copy(W.owlDoor); owl.root.rotation.y = -0.3; owl.body('wave', t - T.s18);
    owl.face({ eyes: 'happy' }); W.stamp.visible = true; W.holdStamp(owl, 0);
  }
}

// ---- props each frame ----
function propsAt(t) {
  const L = W.L, B = L.book;
  // the beacon on the book: spinning, slowing to a stop in the silence, one last blink, then off
  const om = 7.5;
  const ang = t < T.calm0 ? om * t : om * T.calm0 + om * (1 - Math.exp(-3.2 * (t - T.calm0))) / 3.2;
  let on = 1, k = 0.75 + 0.25 * Math.sin(t * 10);
  if (t > T.calm0) on = 1 - 0.75 * smooth(T.calm0, T.calm1, t);
  if (t > T.calm1) on = 0.2;
  if (t > T.lastBlink && t < T.lastBlink + 0.12) on = 1.2;
  if (t > T.lastBlink + 0.12) on = 0;
  B.beacon.set(on, ang, k); B.beacon.visible = true;
  // where the book is
  B.visible = true;
  if (t < T.s2) bookOnDesk(t);
  else if (t < T.s5) { const c = W.g; c.root.updateMatrixWorld(true); const p = c.root.localToWorld(xs(0, 3.05 * QS, 1.35)); B.position.copy(p); B.quaternion.setFromEuler(new THREE.Euler(0, Math.PI / 2 + Math.PI / 2, 0.15)); B.position.y -= 0.1; }
  else if (t < T.s11) { B.position.copy(W.bookDesk); B.quaternion.setFromEuler(new THREE.Euler(0, 0, 0)); }
  else if (t >= T.s14 && t < T.s16) { B.position.copy(W.bookPile()); B.quaternion.setFromEuler(new THREE.Euler(0, 0.3, 0)); }
  else B.visible = false;
  // the cover: shut, opened by the owl at the desk, shut again
  B.cover.rotation.z = (t >= T.s5 && t < T.s11) ? Math.PI * 0.93 * smooth(T.s5 + 0.35, T.s5 + 0.9, t) * (1 - smooth(T.s7 + 0.1, T.s7 + 0.4, t)) : 0;
  // the stamped due date on the book after the first thunk
  B.dueMark.visible = t > T.thunk1;
  // the cart and the giant cherry (seen from the reveal on), wedged in the library door from the desk scene on
  const cartOn = (t >= T.s4 && t < T.s5) || (t >= T.s5 && t < T.s11);
  W.cart.visible = cartOn;
  if (t >= T.s4 && t < T.s5) { const c = W.g; const p = c.root.position.clone().add(v3(-W.cartLen * 0.5 - 1.6, 0, 0.2)); W.cart.position.copy(p); W.cart.rotation.y = W.cartYaw; }
  else if (t >= T.s5) { W.cart.position.copy(W.cartDoor); W.cart.rotation.y = W.cartDoorYaw; }
  // the FINE board
  let n = 0; T.flips.forEach((tf) => { if (t >= tf) n++; });
  const prev = Math.pow(2, Math.max(0, n - 1)), cur = Math.pow(2, n);
  const last = n > 0 ? T.flips[n - 1] : -9, fu = n > 0 ? clamp((t - last) / (n > 4 ? 0.07 : 0.12)) : 1;
  L.board.show(n > 0 ? prev : 1, cur, fu);
  // apples, shards, dome
  W.av.set(t); W.av.visible = t >= T.brk - 0.1;
  const broken = t >= T.brk ? 1 : 0, crack = smooth(T.tap2, T.tap2 + 0.08, t) * 0.9 + smooth(T.tap1, T.tap1 + 0.05, t) * 0.25;
  L.dome.setBroken(t >= T.s14 ? 1 : broken, Math.min(1, crack));
  W.shards.visible = t >= T.brk && t < T.s14; if (W.shards.visible) W.shards.set(t);
  // the tapping apple: drops onto the dome, bounces, again, then the mass behind it
  W.tapApple.visible = t >= T.c0 && t < T.brk + 0.05;
  if (W.tapApple.visible) {
    const top = L.LC.clone().add(v3(0, L.domeY + L.dome.R + 1.3, 0)).add(W.tapOff);
    const hop = (t0) => { const d = t - t0; return d < 0 ? 0 : Math.abs(Math.sin(d * 5.2)) * 2.6 * Math.exp(-d * 3.2); };
    const y = t < T.tap1 ? 9 * (1 - smooth(T.c0, T.tap1, t)) : t < T.tap2 - 0.35 ? hop(T.tap1) : t < T.tap2 ? 2.2 * (1 - smooth(T.tap2 - 0.35, T.tap2, t)) : 0;
    W.tapApple.position.copy(top).add(v3(0, y, 0)); W.tapApple.rotation.set(t * 0.8, 0.4, 0.2);
  }
  // the beacons: the shelf books in the stacks and the horse's house blink, each on its own beat
  for (const [list, on] of [[W.beaconsStacks, t >= T.s16 && t < T.s18], [W.beaconsHome, t >= T.s19]]) list.forEach((b, i) => { const ph = hash(i * 3.7) * 6.28, sp = 5 + hash(i * 1.3) * 4; b.visible = on; if (on) b.set(1, t * sp + ph, 0.35 + 0.65 * (Math.sin(t * (2.2 + hash(i) * 1.6) + ph) > 0.2 ? 1 : 0.15)); });
}

// the horse: walk in, take her, carry her; pure in t
function poseHorseFn(t) {
  const h = W.horse, gc = W.L.giantCase, hc = W.L.homeCase;
  if (t < T.s18) {                       // the stacks: from the aisle to the shelf, the grab, off to the right
    const at = gc.slot.clone().add(v3(4.0, 0, 6.0)).setY(0), from = at.clone().add(v3(14, 0, 6)), away = at.clone().add(v3(16, 0, 8));
    if (t < T.grab) { walkBetween(h, t, T.s17 - 0.15, T.grab - 0.15, from, at, { face: gc.slot }); h.fx({}); }
    else { walkBetween(h, t, T.grab + 0.45, T.s18 + 0.6, at, away); }
    h.face({ eyes: t > T.grab - 0.25 && t < T.grab + 0.35 ? 'happy' : blinkEyes(t, 11) });
    // the nod facing the gap, then a turn toward the way out before she is tipped horizontal (her length then points away from the books)
    if (t > T.grab - 0.3 && t < T.grab + 0.45) { if (t < T.grab + 0.3) h.body('nod', t - T.grab + 0.3, { loop: false });
      const y0 = yawTo(at, gc.slot), y1 = yawTo(at, away), k = smooth(T.grab + 0.1, T.grab + 0.4, t); h.root.position.copy(at); h.root.rotation.y = wrap(y0 + wrap(y1 - y0) * k); }
  } else if (t < T.s19) {                // the street: strolling home
    const a = v3(W.libDoorX + 6, 0, W.L.walkZ), b = a.clone().add(v3(-26, 0, 0));
    walkBetween(h, t, T.s18 - 0.4, T.s19 + 0.4, a, b); h.face({ eyes: blinkEyes(t, 11) });
  } else {                               // home: in from the door, to the shelf, slots her, walks off
    const door = W.L.HC.clone().add(v3(14, 0, 14)), at = hc.slot.clone().add(v3(4.2, 0, 5.0)).setY(0), off = at.clone().add(v3(18, 0, 10));
    if (t < T.slot) walkBetween(h, t, T.s19 - 0.3, T.slot - 0.5, door, at, { face: hc.slot });
    else walkBetween(h, t, T.leave, T.leave + 2.4, at, off);
    if (t >= T.slot - 0.5 && t < T.leave) { h.body('nod', t - T.slot + 0.5, { loop: false }); h.root.position.copy(at); h.root.rotation.y = wrap(yawTo(at, hc.slot)); }
    h.face({ eyes: blinkEyes(t, 11) });
  }
}
// the lead tucked under the horse's arm: rigid, horizontal, her face toward the horse's left (the camera side)
function carryFn(c, t) {
  const h = W.horse; h.root.updateMatrixWorld(true);
  const yaw = h.root.rotation.y, f = fwdOf(yaw), sd = sideOf(yaw);
  const lift = t < T.grab + 0.7 ? smooth(T.grab - 0.05, T.grab + 0.7, t) : 1;
  const ctr = h.root.position.clone().addScaledVector(sd, h.height * 0.36).add(v3(0, h.height * 0.42, 0)).addScaledVector(f, 0.2);
  rs(c); legs(c, 0, 0, 0); armsDown(c, 0);
  if (lift < 1 && t < T.s18) {
    const st = W.L.giantCase.slot.clone().setY(W.L.giantCase.boardY);
    // from standing on the shelf to horizontal at the horse's side
    const out = st.clone().add(v3(0, 0.3, 3.6)), a = clamp(lift / 0.4), b = clamp((lift - 0.4) / 0.6);
    if (b <= 0) { c.root.quaternion.identity(); c.root.position.copy(lp3(st, out, easeInOut(a))); return; }
    c.root.quaternion.identity().slerp(carryQ(yaw), b);
    const mid = v3(0, 2.7, 0).applyQuaternion(c.root.quaternion);
    c.root.position.copy(lp3(out.clone().add(v3(0, 2.7, 0)), ctr, b)).sub(mid);
    return;
  }
  c.root.quaternion.copy(carryQ(yaw));
  const mid = v3(0, 2.7, 0).applyQuaternion(c.root.quaternion);
  c.root.position.copy(ctr).sub(mid).add(v3(0, Math.abs(Math.sin(t * 6.3)) * 0.12, 0));
}
// horizontal: her head toward the horse's front, her face to the horse's outer side
const carryQ = (yaw) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + Math.PI / 2, -Math.PI / 2, 'YXZ'));

// ---- dust, puffs ----
function puffs(t) {
  const list = [], R = (i) => hash(i * 1.37 + 0.5);
  if (t > T.brk - 0.05 && t < T.s14 + 2.5) {
    const C = W.L.LC;
    // the pile's dust: billows round the foot of the pile as apples land
    for (let i = 0; i < 34; i++) { const a = R(i) * Math.PI * 2, rr = 6 + R(i + 1) * 16; const t0 = T.brk + 0.35 + R(i + 2) * 1.2; list.push({ t0, pos: C.clone().add(v3(Math.cos(a) * rr, 1 + R(i + 3) * 4, Math.sin(a) * rr)), vel: v3(Math.cos(a) * 6, 3 + R(i + 4) * 3, Math.sin(a) * 6), rise: 1.2, size: 4 + R(i + 5) * 3, grow: 1.5, dur: 2.6, color: '#e8d6b8', alpha: 0.16 }); }
    // glass dust from the dome
    for (let i = 0; i < 26; i++) { const a = R(i + 99) * Math.PI * 2; list.push({ t0: T.brk + R(i + 98) * 0.1, pos: C.clone().add(v3(Math.cos(a) * 15, W.L.domeY + 2 + R(i + 97) * 6, Math.sin(a) * 15)), vel: v3(Math.cos(a) * 9, -2, Math.sin(a) * 9), size: 9, grow: 1.5, dur: 2.2, color: '#f2f8ff', alpha: 0.2 }); }
  }
  if (t > T.thunk2 - 0.02 && t < T.thunk2 + 0.8) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; list.push({ t0: T.thunk2, pos: W.foreheadP().add(v3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.3)), vel: v3(Math.cos(a) * 4, Math.sin(a) * 4, 1.5), size: 0.8, grow: 1.2, dur: 0.6, color: '#ffffff', alpha: 0.55 }); }
  W.smoke.set(t, list);
}

// ---- colour beats ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (sh.startsWith('blur') || sh === 'land') {   // 4,096: the world freezes to B&W, the board stays in colour
    const k = smooth(T.land - 0.02, T.land + 0.05, t) * (1 - smooth(T.land + 1.0, T.land + 1.25, t));
    if (k > 0) return cm.set({ mono: k, contrast: 1.3, only: [W.L.board], keepSat: 1.3 });
  }
  if (sh === 'homeWide' || sh === 'beaconsRow') {                        // "Not once.": the world drains, the blinking beacons keep their red
    const k = smooth(T.not - 0.1, T.not + 0.15, t);
    if (k > 0) return cm.set({ mono: k, contrast: 1.2, only: W.beaconsHome, keepSat: 1.4 });
  }
  return cm.set({ mono: 0 });
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, set, f) => Sx.push({ name, set, t0: () => t0(), f, t1: () => 0 });
  const L = W.L;
  // 1. the bedroom: medium on her, the book with its beacon, the window and the gull behind (no shake)
  add('bed0', () => 0, 'bed', (u) => { const p = W.leadBed; return { pos: p.clone().add(v3(3.2 - u * 0.4, 5.6, 3.0 - u * 0.3)), look: p.clone().add(v3(-4.8, 4.7, -0.4)), fov: 58 }; });
  // 2. the bow: side-on, she and the upright book, the beacon slowing
  add('bedBow', () => T.s1 + 0.05, 'bed', (u) => { const p = W.leadBed; return { pos: p.clone().add(v3(-4.6, 4.6, 5.6 - u * 0.5)), look: p.clone().add(v3(-1.2, 3.3, -0.6)), fov: 56 }; });
  add('bowClose', () => T.apol0 - 0.3, 'bed', (u) => { const m = W.leadBed.clone().add(v3(-1.6, 0, -0.6)); return { pos: m.clone().add(v3(0.4 + u * 0.3, 3.6, 7.4 - u * 0.5)), look: m.clone().add(v3(0, 3.0, 0)), fov: 46 }; });
  add('beaconCalm', () => T.calm0, 'bed', (u) => { const l = W.deskP.clone().setY(W.L.deskTop + 1.25); return { pos: l.clone().add(v3(-1.3, 0.9, 4.6 - u * 0.4)), look: l.clone().add(v3(0.9, -0.2, 0)), fov: 42 }; });
  // 3. the street, wide: she walks toward us cradling the book; the cats bow
  add('street0', () => T.s2, 'street', (u, t) => { const x = W.leadX(t); return { pos: v3(x + 10, 5.2, L.walkZ - 3.6), look: v3(x + 1.2, 3.9, L.walkZ + 0.6), fov: 56 }; });
  add('cradle', () => T.baby - 0.15, 'street', (u, t) => { const x = W.leadX(t); return { pos: v3(x + 5.8, 4.7, L.walkZ - 2.4), look: v3(x + 0.3, 3.9, L.walkZ + 0.2), fov: 50 }; });
  // 4. high: the gull's searchlight follows her
  add('streetHigh', () => T.s3, 'street', (u, t) => { const x = W.leadX(t); return { pos: v3(x - 9.5, 17.5, L.walkZ + 2.5), look: v3(x + 0.5, 2.5, L.walkZ), fov: 56 }; });
  // 5. the reveal: side-on and wide: the trolley and the cherry behind her
  add('reveal', () => T.s4, 'street', (u, t) => { const x = W.leadX(t); return { pos: v3(x + 9.5, 5.0, L.walkZ + 4.2), look: v3(x - 4.5, 4.6, L.walkZ - 0.4), fov: 60 }; });
  // 6. the desk: medium over her shoulder, the owl opens the cover and reads
  add('desk', () => T.s5, 'lib', (u) => { const p = W.leadDesk; return { pos: p.clone().add(v3(5.5 - u * 0.5, 6.4, 6.0)), look: W.owlP.clone().add(v3(-0.6, 3.6, 0)), fov: 52 }; });
  add('card', () => T.date - 0.35, 'lib', (u) => { const b = W.bookDesk; return { pos: b.clone().add(v3(0.25, 2.5 - u * 0.2, 1.35)), look: b.clone().add(v3(0.1, 0.2, -0.1)), fov: 42 }; });
  // 7. the staring contest: a close two-shot in profile, a slow push in
  add('stare', () => T.s6, 'lib', (u) => { const a = H(W.g), b = W.owlHead(); return { pos: a.clone().add(v3(-1.5, 0.3, 2.8)), look: b.clone().add(v3(0, -0.5, 0)), fov: 36 - u * 4 }; });
  add('stareHer', () => T.first - 0.12, 'lib', (u) => { const a = H(W.g), b = W.owlHead(); return { pos: b.clone().add(v3(1.3, 0.5, -2.6)), look: a.clone().add(v3(0, -0.7, 0)), fov: 36 - u * 4 }; });
  // 8. "Apologise.": wider, her bow and the board above (the "1" readable first)
  add('apol', () => T.s7, 'lib', (u) => { const p = W.leadDesk; return { pos: p.clone().add(v3(5.5, 6.5, 13.5)), look: p.clone().lerp(W.owlP, 0.5).add(v3(3.0, 5.6, 0)), fov: 58 }; });
  // 9. the board insert: "2", the owl taps it
  add('board', () => T.s8, 'lib', (u) => { const b = L.board.getWorldPosition(v3()); return { pos: b.clone().add(v3(-1.2, -1.2, 15.5 - u * 1.2)), look: b.clone().add(v3(-1.0, -1.5, 0)), fov: 50 }; });
  // 10-12. the bows: each a quicker cut
  add('bow4', () => T.s9, 'lib', (u) => { const p = W.leadDesk; return { pos: p.clone().add(v3(12.5, 5.0, 2.0)), look: p.clone().add(v3(-1.5, 5.5, -4)), fov: 58 }; });
  add('bow8', () => T.cherry - 0.8, 'lib', (u) => { const p = W.leadDesk; return { pos: W.owlP.clone().add(v3(-4.5, 7.5, -2)), look: p.clone().add(v3(0, 4.0, 8)), fov: 56 }; });
  add('bow16', () => T.apol4 - 0.05, 'lib', (u) => { const p = W.leadDesk; return { pos: p.clone().add(v3(-6.5, 3.2, 8.5)), look: p.clone().add(v3(1.5, 6.0, -3)), fov: 58 }; });
  // 13. the blur: cuts between her bow and the board as it races up
  { const b0 = T.flips[4] - 0.12; const n = 6; for (let i = 0; i < n; i++) { const tt = b0 + (T.land - 0.08 - b0) * (i / n); add('blur' + i, () => tt, 'lib', i % 2 ? (u) => { const b = L.board.getWorldPosition(v3()); return { pos: b.clone().add(v3(1.5 * (i % 3 - 1), -0.6, 10.5 - i * 0.4)), look: b.clone().add(v3(0, -0.4, 0)), fov: 46, roll: 0.08 * (i % 3 - 1) }; } : (u) => { const p = W.leadDesk; return { pos: p.clone().add(v3(8 - i, 4.5 + i * 0.3, 7)), look: p.clone().add(v3(0, 3.8, 0)), fov: 56 - i * 2, roll: -0.06 * (i % 3 - 1) }; }); } }
  add('land', () => T.land - 0.08, 'lib', (u) => { const p = W.leadDesk; return { pos: p.clone().add(v3(6.5, 6.8, 14.5)), look: p.clone().lerp(W.owlP, 0.5).add(v3(3.2, 5.4, 0)), fov: 60 }; });
  // 14. the yard: the fox under his tent, the apple pyramid
  add('yard', () => T.s11, 'yard', (u) => { const f = W.foxP; return { pos: f.clone().add(v3(-5 + u * 1.5, 6.0, 19 - u * 1.5)), look: f.clone().add(v3(-1.0, 4.6, -2)), fov: 58 }; });
  add('foxPaws', () => T.fox - 0.1, 'yard', (u) => { const f = W.foxP; return { pos: f.clone().add(v3(1.5, 4.4, 9.5 - u * 0.6)), look: f.clone().add(v3(0, 3.4, 0)), fov: 50 }; });
  add('wink', () => T.s12, 'yard', (u) => { const f = W.foxHead(); return { pos: f.clone().add(v3(1.2, 0.2, 9.5 - u * 0.8)), look: f.clone().add(v3(0, -0.8, 0)), fov: 44 }; });
  add('order', () => T.s13, 'yard', (u) => { const p = W.leadYard; return { pos: p.clone().lerp(W.foxP, 0.5).add(v3(-1.5, 5.0, 15.5)), look: p.clone().lerp(W.foxP, 0.5).add(v3(0, 4.8, 0)), fov: 60 }; });
  // 15. the climax: looking up at the dome (the taps), the break from high, the floor
  add('owlUp', () => T.c0, 'lib', (u) => { const o = W.owlHead(); return { pos: o.clone().add(v3(1.2, 0.5, 7.5)), look: o.clone().add(v3(0, 0.8, 0)), fov: 46 }; });
  add('domeUp', () => T.tap1 + 0.3, 'lib', (u) => { const o = W.owlP; return { pos: o.clone().add(v3(3, 3.0, 12)), look: L.LC.clone().add(v3(-2.5, L.domeY + 8, 1.5)), fov: 40 + u * 8 }; });
  add('pour', () => T.brk - 0.02, 'lib', (u) => ({ pos: L.LC.clone().add(v3(14, 24, 19)), look: L.LC.clone().add(v3(-1, lerp(15, 6, smooth(0.2, 1, u)), -2)), fov: 72 }));
  add('floor', () => T.brk + 1.05, 'lib', (u) => { const b = W.bunP, y = W.av.hAt(b.x, b.z); return { pos: b.clone().add(v3(-2.5 - u * 0.6, y + 2.4, 7.5)), look: b.clone().add(v3(0.4, y + 0.6, 0)), fov: 50 }; });
  // 16. the owl in the pile; the stamps
  add('owlPile', () => T.s14, 'lib', (u) => { const o = W.owlHead(), c = o.clone().add(v3(-2.6, 3.6, 8.6 - u * 0.6)); c.y = Math.max(c.y, W.av.hAt(c.x, c.z) + 2.4); return { pos: c, look: o.clone().add(v3(0.6, -0.3, 0)), fov: 44 }; });
  add('stamps', () => T.s15, 'lib', (u) => { const a = W.owlHead(), b = H(W.g); const m = a.clone().lerp(b, 0.5), c = m.clone().add(v3(-7.4, 1.2, 6.4)); c.y = Math.max(c.y, W.av.hAt(c.x, c.z) + 2.6); return { pos: c, look: m.clone().add(v3(0, -1.4, 0)), fov: 56 }; });
  add('stampHead', () => T.thunk2 - 0.65, 'lib', (u) => { const a = W.owlHead(), b = H(W.g); const m = a.clone().lerp(b, 0.55), c = m.clone().add(v3(-4.4, 0.4, 4.0)); c.y = Math.max(c.y, W.av.hAt(c.x, c.z) + 2.4); return { pos: c, look: m.clone().add(v3(0, -0.6, 0)), fov: 46 }; });
  // 17. the teleport: on the giant shelf
  add('shelf', () => T.s16, 'stacks', (u) => { const s = L.giantCase.slot; return { pos: s.clone().add(v3(0.5, 5.0, 15.5 - u * 1.5)), look: s.clone().add(v3(0, 4.0, 0)), fov: 56 }; });
  add('borrow', () => T.s17, 'stacks', (u, t) => { const s = L.giantCase.slot, k = smooth(T.grab + 0.3, T.grab + 1.2, t), hp = W.horse.root.position; const look = lp3(s.clone().add(v3(3.0, 4.2, 2)), hp.clone().add(v3(0, 3.6, 0)), k); return { pos: look.clone().add(v3(4.5, 2.0, 15.5)), look, fov: 58 }; });
  // 18. the street: carried home past us; the owl waves from the library door
  add('carry', () => T.s18, 'street', (u, t) => { const hx = W.horse.root.position.x; return { pos: v3(hx - 2, 5.0, L.walkZ + 15), look: v3(hx + 2, 4.4, L.walkZ - 1), fov: 56 }; });
  add('owlDoor', () => T.two - 0.25, 'street', (u) => { const o = W.owlDoor; return { pos: o.clone().add(v3(1.5, 4.0, 9.0 - u * 0.5)), look: o.clone().add(v3(0, 3.2, 0)), fov: 46 }; });
  // 19. the horse's house: the wall of beacon books; then the last shot
  add('homeWide', () => T.s19, 'home', (u) => { const s = L.homeCase.slot; return { pos: s.clone().add(v3(7 - u * 3, 9 - u * 2, 26)), look: s.clone().add(v3(0, 11 - u * 3, 0)), fov: 62 }; });
  add('beaconsRow', () => T.never + 0.55, 'home', (u) => { const h = L.HC; return { pos: v3(h.x + 4.5 - u * 1.5, 13.6, h.z - 5.5), look: v3(h.x - 1.5, 12.6, h.z - 17), fov: 46 }; });
  add('homeLast', () => T.slot - 0.5, 'home', (u) => { const s = L.homeCase.slot; return { pos: s.clone().add(v3(1.5, 4.6, 14.5 - u * 2.0)), look: s.clone().add(v3(0, 4.0, 0)), fov: 54 }; });
  add('beaconEnd', () => T.pop - 0.45, 'home', (u) => { const s = L.homeCase.slot.clone().setY(L.homeCase.boardY); return { pos: s.clone().add(v3(0.6, 5.6, 8.6 - u * 1.6)), look: s.clone().add(v3(0, 5.3, 0)), fov: 42 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

const SETS = ['bed', 'street', 'lib', 'yard', 'stacks', 'home'];
// ?clipchk=1: a vertex probe (after ep762's): every visible character's vertices (skinned ones posed) against the solid
// obstacles of the set (world boxes); prints CLIP <t> <who>/<obstacle>:<depth> for anything deeper than 0.08
function clipCheck(t, set) {
  const L = W.L, obs = [];
  const add = (name, o) => { if (o && o.visible !== false) { o.updateMatrixWorld(true); obs.push([name, new THREE.Box3().setFromObject(o)]); } };
  if (set === 'bed') add('desk', L.desk);
  if (set === 'yard') add('tent', W.tent);
  if (set === 'lib') { add('counter', L.issue.children[0]); add('countertop', L.issue.children[1]); }
  const books = set === 'stacks' ? L.giantCase.books : set === 'home' ? [...L.homeCase.books, ...L.homeCaseL.books, ...L.homeCaseR.books] : [];
  books.forEach((b, i) => add('book' + i, b));
  const who = [['lead', W.g.root], ...['owl', 'fox', 'horse', 'gull', 'cat1', 'cat2', 'bun'].map((k) => [k, W[k] && W[k].root])].filter(([, r]) => { for (let q = r; q; q = q.parent) if (!q.visible) return false; return !!r; });
  const p = v3(), out = [];
  for (const [id, root] of who) {
    const worst = {};
    root.updateMatrixWorld(true); root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.update(); });   // the bone matrices, else last frame's
    root.traverse((o) => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); if (o.isSkinnedMesh) o.applyBoneTransform(i, p); p.applyMatrix4(o.matrixWorld);
        for (const [nm, b] of obs) { if (!b.containsPoint(p)) continue; const dp = Math.min(p.x - b.min.x, b.max.x - p.x, p.y - b.min.y, b.max.y - p.y, p.z - b.min.z, b.max.z - p.z);
          if (!worst[nm] || dp > worst[nm][0]) worst[nm] = [dp, (o.name || o.parent && o.parent.name || '?') + (o.isSkinnedMesh ? '[s]' : '') + '@' + p.toArray().map((x) => x.toFixed(1)).join(',')]; } } });
    Object.entries(worst).forEach(([b, [dp, at]]) => { if (dp > 0.08) out.push(`${id}/${b}:${dp.toFixed(2)}@${at}`); });
  }
  console.warn('CLIP', t.toFixed(2), set, out.length ? out.join(' ') : 'none');
}
// Ponlai per set: height fog (colour, density, top, falloff) and the ponlook meter (key, strength, max EV)
const HF = { bed: { colour: '#161c38', density: 0.006, top: 3, falloff: 0.15 }, street: { colour: '#d6e8f2', density: 0.0025, top: 2, falloff: 0.05 },
  lib: { colour: '#e8dcc4', density: 0.003, top: 4, falloff: 0.05 }, yard: { colour: '#d6e8f2', density: 0.0025, top: 2, falloff: 0.05 },
  stacks: { colour: '#5a4430', density: 0.004, top: 3, falloff: 0.05 }, home: { colour: '#3a2a20', density: 0.004, top: 3, falloff: 0.08 } };
const PL = { bed: { key: 0.18, strength: 0.38, maxEV: 0.6 }, street: { key: 0.22, strength: 0.38, maxEV: 0.6 }, lib: { key: 0.22, strength: 0.38, maxEV: 0.6 },
  yard: { key: 0.22, strength: 0.38, maxEV: 0.6 }, stacks: { key: 0.2, strength: 0.38, maxEV: 0.6 }, home: { key: 0.2, strength: 0.38, maxEV: 0.6 } };
function renderAt(t) {
  W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  const set = W.shots.find((s) => s.name === sh.name).set;
  applyEnv(ctx, { bed: ENV_NIGHT, street: ENV_DAY, lib: ENV_LIB, yard: ENV_DAY, stacks: ENV_IN, home: ENV_HOME }[set]);
  // the freeze on 4,096: everyone holds where they were
  const tt = t > T.land && t < T.land + 0.95 ? T.land : t;
  poseAnimals(tt); poseLead(tt);
  propsAt(t);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const oq = Q.get('orbit'); if (oq) { const [deg, k, dy] = oq.split(',').map(Number); const d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), deg * Math.PI / 180).multiplyScalar(k || 1); d.y += dy || 0; sh = { ...sh, pos: sh.look.clone().add(d) }; } }
  if (Q.get('dbgpos')) { const f = (v) => v.toArray().map((x) => +x.toFixed(2)).join(','); console.warn(`dbg t=${t.toFixed(2)} ${sh.name} cam ${f(sh.pos)} look ${f(sh.look)} owlRoot ${f(W.owl.root.position)} owlHead ${f(W.owlHead())} owlVis ${W.owl.root.visible} lead ${f(W.g.root.position)} yaw ${W.g.root.rotation.y.toFixed(2)} leadHead ${f(H(W.g))} bun ${f(W.bun.root.position)} horse ${f(W.horse.root.position)} hyaw ${W.horse.root.rotation.y.toFixed(2)} leadQ ${W.g.root.quaternion.toArray().map((x) => x.toFixed(2))} slot ${f(W.L.giantCase.slot)}`); }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  for (const s of SETS) W.L[s].visible = s === set;
  W.skyDay.visible = set === 'street' || set === 'yard'; W.skyZen.visible = set === 'lib' || set === 'stacks'; W.skyNight.visible = set === 'bed' || set === 'home'; W.skyNight.U.time.value = t;
  { const f = HF[set], U = W.hf.U; U.hfColour.value.set(f.colour); U.hfDensity.value = f.density; U.hfTop.value = f.top; U.hfFalloff.value = f.falloff; }
  W.pl.set(PL[set]);
  W.L.ground.visible = set === 'street' || set === 'yard';
  if (Q.get('clipchk')) clipCheck(t, set);
  // lights per set
  W.bedFill.intensity = set === 'bed' ? 45 : 0; W.libKey.intensity = 0;
  W.stackKey.intensity = set === 'stacks' ? 900 : 0; W.homeKey.intensity = set === 'home' ? 700 : 0; W.homeKey.castShadow = set === 'home'; W.stackKey.castShadow = set === 'stacks';
  W.shafts.forEach((s) => { s.visible = set === 'lib'; s.material.uniforms.amount.value = t > T.brk ? 0.16 : 0.07; });
  puffs(t);
  colourAt(t, sh.name);
  // optical post: chroma kicks on the flips, the colour wash at 4,096, the crystal-fracture break, the stamp's ring, the teleport wash
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  T.flips.forEach((tf, i) => { const d = t - tf; if (d >= 0 && d < 0.12) u.uChroma.value = Math.max(u.uChroma.value, (0.015 + i * 0.006) * (1 - d / 0.12)); });
  { const d = t - T.land; if (d >= 0 && d < 0.5) u.uColorWash.value = 0.6 * (1 - d / 0.5); }
  if (sh.name === 'pour' || sh.name === 'domeUp') {
    K.setImpactTargetWorldPos(im, W.L.LC.clone().add(v3(0, W.L.domeY + 4, 0)), ctx.camera);
    u.uImpactMode.value = 3; u.uImpactFrame.value = t >= T.brk && t < T.brk + 2 / 60 ? 1 : 0;
    const sw = K.remap(t, T.brk, T.brk + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0;
  }
  if (sh.name === 'stamps') { K.setImpactTargetWorldPos(im, W.foreheadP(), ctx.camera); const sw = K.remap(t, T.thunk2, T.thunk2 + 0.4); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.03 * (1 - sw) : 0; }
  { const d = t - T.s16; if (d >= 0 && d < 0.4) u.uColorWash.value = Math.max(u.uColorWash.value, 0.55 * (1 - d / 0.4)); }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.brk, 1.1, 1.6), sk(T.brk + 0.4, 1.4, 0.6), sk(T.thunk1, 0.15, 0.25), sk(T.thunk2, 0.18, 0.3));
  const flash = t >= T.brk && t < T.brk + 0.1 ? 0.3 * (1 - (t - T.brk) / 0.1) : 0;
  const steady = t < T.s2 || ['stare', 'stareHer', 'board', 'beaconEnd', 'card', 'beaconCalm', 'wink', 'owlPile', 'shelf', 'homeLast'].includes(sh.name);
  frame(ctx, t, sh, { steady, shake, flash, flashColor: '#ffffff', shadowSpan: set === 'street' || set === 'yard' ? 90 : 60, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep765', { look: 'pro', avatars: [LEAD] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.2; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'focused', 'shocked', 'surprised', 'nervous', 'suspicious', 'smug', 'blink']);
  // the lead
  U.skinGlow = 0.12;
  const g = makeCharacter({ avatar: LEAD, alti: true, caustic: false, scale: QS }); scene.add(g.root);
  g.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } });
  await plaidBottoms(g);
  jointify(g); g.m = measure(g); W.g = g; U.skinGlow = 0.1;
  { rs(g); g.root.position.set(0, 0, 0); g.root.rotation.y = 0; g.root.updateMatrixWorld(true); W.sx = Math.sign(g.arms[0].getWorldPosition(v3()).x) || 1; }
  const gb = bboxOf(g.root); W.leadH = gb.max.y - gb.min.y; console.warn('lead height ' + W.leadH.toFixed(2));
  const VU = 0.8 * W.leadH;
  const L = await librarySets(scene, { unit: VU }); W.L = L;
  await loadVillagers(['blathers', 'crazy_redd', 'peaches', 'gulliver', 'ankha', 'raymond', 'zipper_t_bunny']);
  const mv = (id, s = 1) => { const v = makeVillager(id, { unit: VU * s }); scene.add(v.root); return v; };
  W.owl = mv('blathers'); W.fox = mv('crazy_redd'); W.horse = mv('peaches', 1.22); W.gull = mv('gulliver'); W.cat1 = mv('ankha'); W.cat2 = mv('raymond'); W.bun = mv('zipper_t_bunny');
  // the props
  W.tote = toteBag(); g.torso.add(W.tote); W.tote.position.set(1.55 * (W.sx ?? 1), 0.2, -0.1); W.tote.rotation.z = 0.08;
  W.decal = dueDecal(0.95); g.head.add(W.decal);
  { g.root.updateMatrixWorld(true); const hb = new THREE.Box3(); g.headParts.forEach((m) => hb.expandByObject(m)); const c = g.head.worldToLocal(hb.getCenter(v3())), sz = hb.getSize(v3()); W.decal.position.set(c.x, c.y + sz.y * 0.28 / QS, c.z + sz.z * 0.5 / QS + 0.03); W.headTop = c.y + sz.y * 0.5 / QS; }
  W.endGlow = new THREE.PointLight('#ff2a14', 0, 9, 1.6); scene.add(W.endGlow);
  W.headBeacon = beacon(0.48, { range: 30 }); g.head.add(W.headBeacon); W.headBeacon.position.set(0, W.headTop + 0.05, 0);
  // the book's cover hinge and its date card are added onto the hardback here (the set made the plain book)
  { const B = L.book; B.clear(); const nb = bookWithCover({ h: 1.45, d: 0.38 }); B.add(nb); B.userData.dims = nb.userData.dims; B.cover = nb.cover; B.beacon = nb.beacon; B.dueMark = nb.dueMark; }
  // where things are
  W.deskP = v3(L.BC.x - 9 + 2.6, 0, -1.3);
  { const db = bboxOf(L.desk); W.deskP.set((db.min.x + db.max.x) / 2 + 0.2, 0, (db.min.z + db.max.z) / 2 - 1.2); W.leadBed = v3(db.max.x + 1.9, 0, W.deskP.z + 0.9); }
  W.gullBed = v3(L.BC.x - 9 - 3.2, 6.6, -1.2);
  W.gullHand = (v) => { const w = v.model.getObjectByName('Wrist_R'); w.updateMatrixWorld(true); return w.getWorldPosition(v3()).add(v3(0, 0.2, 0)); };
  W.searchB = searchlight({ len: 34, r1: 3.2, shadows: true }); scene.add(W.searchB);
  W.searchS = searchlight({ len: 34, r1: 5.0, shadows: false }); scene.add(W.searchS);
  W.walkA = v3(-36, 0, L.walkZ); W.walkB = v3(-6, 0, L.walkZ);
  W.leadX = (t) => lerp(W.walkA.x, W.walkB.x, clamp((t - T.s2 - 0.1) / (T.s5 - T.s2 - 0.1)));
  W.cat1P = v3(-26, 0, L.walkZ + 2.7); W.cat2P = v3(-17.5, 0, L.walkZ + 2.9);
  W.catBowT = (x) => { const u = (x - W.walkA.x + 1.5) / (W.walkB.x - W.walkA.x); return T.s2 + 0.1 + clamp(u) * (T.s5 - T.s2 - 0.1); };
  W.catBowAt = (t) => [W.cat1P, W.cat2P].some((p) => { const tb = W.catBowT(p.x); return t > tb && t < tb + 0.9; });
  // the cart with the giant cherry
  { const cart = new THREE.Group(); scene.add(cart); W.cart = cart;
    const hc = L.street.children.length; void hc;
    const src = await new Promise((res) => { import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().load('/web/assets/polyfork/wooden-hand-cart-3ae5b5.glb', (gl) => res(gl.scene))); });
    src.scale.setScalar(3.4 * 0.95); src.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); cart.add(src);
    const cb = bboxOf(src); src.position.set(-(cb.min.x + cb.max.x) / 2, -cb.min.y, -(cb.min.z + cb.max.z) / 2);
    const cb2 = bboxOf(cart); W.cartSize = cb2.getSize(v3()); console.warn('cart ' + JSON.stringify(W.cartSize.toArray().map((x) => +x.toFixed(2))));
    const cherry = await loadProp('cherry', { height: 8.6 }); cherry.position.set(0, W.cartSize.y * 0.55, 0); cherry.rotation.y = 0.6; cart.add(cherry);
    // the cart's long axis: the larger of x / z
    W.cartLen = Math.max(W.cartSize.x, W.cartSize.z); W.cartAlongZ = W.cartSize.z > W.cartSize.x;
    W.cartYaw = W.cartAlongZ ? Math.PI / 2 : 0;
    W.cartHandle = () => { W.cart.updateMatrixWorld(true); return W.cart.localToWorld(W.cartAlongZ ? v3(0, 2.6, W.cartLen * 0.5) : v3(W.cartLen * 0.5, 2.6, 0)); };
  }
  // the library: the lead in front of the counter, the owl behind it on a box, the book on the counter
  { const cz = L.counterZ, cd = L.counterD; W.counterY = L.counterTop;
    W.leadDesk = v3(L.LC.x - 1.8, 0, cz + cd / 2 + 2.5);   /* 2.5: at 1.9 her bows dipped 0.15 into the counter's lip (clipchk) */
    W.owlP = v3(L.LC.x - 1.5, L.counterTop - W.owl.height * 0.5, cz - cd / 2 - 1.0);
    { const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, W.owlP.y, 2.2), new THREE.MeshStandardMaterial({ color: '#4e331d', roughness: 0.7 })); step.position.set(W.owlP.x, W.owlP.y / 2, W.owlP.z); L.lib.add(step); }
    W.bookDesk = v3(L.LC.x - 1.4, L.counterTop + 0.02, cz + 0.5);
    W.cartDoor = v3(L.LC.x, 0, L.doorZ - 3.2); W.cartDoorYaw = W.cartAlongZ ? 0 : Math.PI / 2;
    W.cherryP = () => W.cartDoor.clone().add(v3(0, 7, 0)); }
  W.owlHead = () => { const hd = W.owl.model.getObjectByName('Head'); W.owl.root.updateMatrixWorld(true); hd.updateMatrixWorld(true); return hd.getWorldPosition(v3()).add(v3(0, W.owl.height * 0.12, 0)); };
  W.bunP = v3(L.readT.x - 4.4, 0, L.readT.z);
  W.bunBook = hardback({ cloth: '#7a2c5a' }); W.bunBook.beacon.visible = false; W.bunBook.beacon.set(0, 0); scene.add(W.bunBook); W.bunBook.scale.setScalar(0.7); W.bunBook.position.set(L.readT.x - 2.7, 3.1, L.readT.z); W.bunBook.rotation.set(-0.9, Math.PI / 2, 0);
  // the stamp: in the owl's right wing
  W.stamp = dateStamp(0.75); scene.add(W.stamp);
  W.holdStamp = (v, tap) => { const w = v.model.getObjectByName('Wrist_R'); v.root.updateMatrixWorld(true); w.updateMatrixWorld(true); const p = w.getWorldPosition(v3()); if (tap > 0) { const b = L.board.getWorldPosition(v3()).add(v3(-3.6, -1.2, 0.5)); p.lerp(b, tap); } W.stamp.position.copy(p).add(v3(0, -0.4, 0.2)); W.stamp.rotation.set(0, 0, tap * 1.2); };
  // the stamp's path in the pile scene: down on the book (THUNK), then up to her forehead (THUNK)
  W.foreheadP = () => { W.g.root.updateMatrixWorld(true); return W.decal.getWorldPosition(v3()); };
  W.stampFlow = (t) => {
    const hand = (() => { const w = W.owl.model.getObjectByName('Wrist_R'); W.owl.root.updateMatrixWorld(true); w.updateMatrixWorld(true); return w.getWorldPosition(v3()); })();
    const book = W.bookPile().add(v3(0, 0.5, 0)), fh = W.foreheadP();
    const fn = W.decal.getWorldDirection(v3());   // the forehead's outward normal
    let p = hand.clone(), rot = new THREE.Euler(0, 0, 0);
    const a1 = smooth(T.thunk1 - 0.35, T.thunk1, t), r1 = smooth(T.thunk1 + 0.15, T.thunk1 + 0.4, t);
    const a2 = smooth(T.thunk2 - 0.4, T.thunk2, t), r2 = smooth(T.thunk2 + 0.3, T.thunk2 + 0.6, t);
    if (t < T.thunk1 + 0.45) { const top = book.clone().add(v3(0, 1.6, 0)); p = t < T.thunk1 ? lp3(lp3(hand, top, smooth(T.thunk1 - 0.7, T.thunk1 - 0.35, t)), book, a1) : lp3(book, hand, r1); }
    else { const foot = fh.clone().addScaledVector(fn, 0.06); const pre = foot.clone().addScaledVector(fn, 1.6); p = t < T.thunk2 ? lp3(lp3(hand, pre, smooth(T.thunk2 - 0.8, T.thunk2 - 0.4, t)), foot, a2) : lp3(foot, hand, r2);
      if (t > T.thunk2 - 0.8 && t < T.thunk2 + 0.6) { const q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), fn.clone().negate()); W.stamp.quaternion.copy(q); W.stamp.position.copy(p); return; } }
    W.stamp.position.copy(p); W.stamp.rotation.copy(rot);
  };
  // the yard: the fox, his tent, the apple pyramid; the bell bag
  { W.foxP = L.tentPos.clone().add(v3(0, 0, 8.9));   // clear of the tent's deck (his tail clipped it at 7.5)
    W.tent = await loadProp('resident_service_tent', { height: VU * 2.2 }); W.tent.position.copy(L.tentPos).add(v3(0, 0, -2)); L.yard.add(W.tent);
    W.leadYard = W.foxP.clone().add(v3(4.2, 0, 5.6));
    W.foxHead = () => { const hd = W.fox.model.getObjectByName('Head'); W.fox.root.updateMatrixWorld(true); hd.updateMatrixWorld(true); return hd.getWorldPosition(v3()); };
    W.bag = await loadProp('bell_bag', { height: 1.7 }); scene.add(W.bag);
    W.bagGive = () => W.leadYard.clone().lerp(W.foxP, 0.42).add(v3(-0.6, 3.4, 0));
    W.bagFox = () => W.foxP.clone().add(v3(0, W.fox.height * 0.5, 1.2));
    W.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.createStarGlintTexture(128), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(W.glint);
  }
  // the apples: one source for the pyramid, the avalanche, the tapping apple and the one on the owl's head
  const appleR = 1.25;
  const appleSrc = await loadProp('apple', { height: appleR * 2 });
  { const pyr = new THREE.Group(); L.yard.add(pyr); const n = 6; let k = 0;
    for (let lv = 0; lv < n; lv++) for (let i = 0; i < n - lv; i++) for (let j = 0; j < n - lv; j++) { const a = appleSrc.clone(true); a.position.set(L.tentPos.x - 8 + (i - (n - lv - 1) / 2) * appleR * 2, lv * appleR * 1.62, L.tentPos.z - 9 + (j - (n - lv - 1) / 2) * appleR * 2); a.rotation.set(hash(k) * 6, hash(k + 1) * 6, 0); pyr.add(a); k++; }
    const pyr2 = pyr.clone(true); pyr2.position.set(20, 0, 2); L.yard.add(pyr2); }
  W.tapApple = appleSrc.clone(true); scene.add(W.tapApple); W.tapOff = v3(-4.5, 0, 3);
  W.owlApple = appleSrc.clone(true); W.owlApple.scale.multiplyScalar(0.7); scene.add(W.owlApple);
  W.av = appleAvalanche(appleSrc, { n: 760, centre: L.LC.clone(), roomHalf: 21, domeY: L.domeY, holeR: 14, r: appleR, tBreak: T.brk, pour: 1.0 });
  L.lib.add(W.av);
  W.shards = domeShards(16, L.domeY, (x, z) => W.av.hAt(x + L.LC.x, z + L.LC.z), { n: 260, tBreak: T.brk }); W.shards.position.copy(L.LC); L.lib.add(W.shards);
  { const sh = W.shards, set0 = sh.set; sh.set = (t) => set0(t); }
  // the pile scene: her feet on the apples in front of the buried desk, the book on the apples between them
  W.owlPile = v3(L.LC.x - 2.0, 0, L.counterZ + 0.4);
  W.leadPile = () => { const p = v3(L.LC.x + 1.2, 0, L.counterZ + 3.6); p.y = W.av.hAt(p.x, p.z) - 0.25; return p; };
  W.bookPile = () => { const p = v3(L.LC.x - 0.4, 0, L.counterZ + 2.0); p.y = W.av.hAt(p.x, p.z) + 0.2; return p; };
  // the horse's moves; the carry
  W.libDoorX = L.libFrontBox.getCenter(v3()).x;
  W.owlDoor = v3(W.libDoorX, 0, L.libFrontBox.max.z + 1.5);
  W.poseHorse = poseHorseFn; W.carry = carryFn;
  W.beaconsStacks = L.giantCase.beacons; W.beaconsHome = [...L.homeCase.beacons, ...L.homeCaseL.beacons, ...L.homeCaseR.beacons];
  // lights: a cool fill in the bedroom; the stacks' and the house's shadowed warm keys; light shafts down from the dome
  W.bedFill = new THREE.PointLight('#b8a8ff', 0, 40, 1.4); W.bedFill.position.copy(L.BC).add(v3(-1, 8, 7)); scene.add(W.bedFill);
  W.libKey = new THREE.PointLight('#ffe2b0', 0, 80, 1.2); W.libKey.position.copy(L.LC).add(v3(0, 20, 0)); scene.add(W.libKey);
  W.stackKey = new THREE.PointLight('#ffe0b0', 0, 90, 1.5); W.stackKey.position.copy(L.SC).add(v3(-6, 20, 4)); W.stackKey.shadow.mapSize.set(1024, 1024); W.stackKey.shadow.bias = -0.002; scene.add(W.stackKey);
  W.homeKey = new THREE.PointLight('#ffc890', 0, 90, 1.5); W.homeKey.position.copy(L.HC).add(v3(8, 18, 8)); W.homeKey.shadow.mapSize.set(1024, 1024); W.homeKey.shadow.bias = -0.002; scene.add(W.homeKey);
  W.shafts = [0, 1, 2].map((i) => shaft(scene, { from: L.LC.clone().add(v3(-4 + i * 4, L.domeY + 8, -3 + i * 2)), to: L.LC.clone().add(v3(-2 + i * 3, 0, 2 + i)), top: 4, bottom: 8, amount: 0.08, color: '#fff0d0', parent: L.lib }));
  W.smoke = smoke(scene, 140);
  W.shots = shots();
  // Ponlai: plates at infinity (the clear-day ring for the street, the yard and the sky through the dome; the moonlit sea
  // in the bedroom window), the height fog in every set (HF), and the ponlook finish: metered exposure, local tone, LUT (PL)
  { const SKY_OFF = 49, day = [], night = [];
    // each fight_sky plate was auto-exposed on its own (4 and 5 ~2.6x darker): per-plate gains even them (ep761's numbers)
    const GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) day.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60 + SKY_OFF, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    for (const [n, yaw] of [['rule_n0', -90], ['rule_n1', -156], ['rule_n2', -24], ['rule_s0', 90]]) night.push({ tex: await loadPlate(`/web/assets/ponlai/${n}.jpg`), yaw, pitch: 5, fov: 54, aspect: 16 / 9, gain: 1 });
    // ep761's skyRing: the plates' top 35% fades into a sky gradient (seaSky's hard top edge showed from low cameras)
    W.skyDay = skyRing(scene, day, { gain: 1.0, sea: '#2d649e', low: '#6a97cb', top: '#3f7fd0', fadeTop: 0.35 });
    W.skyNight = seaSky(scene, night, { gain: 0.95, twinkle: 0.5, sea: '#05080f', sky: '#0c1426' });
    // the sky straight up through the library's dome: the same day plates tipped up around the zenith
    W.skyZen = seaSky(scene, [0, 1, 3, 4].map((i, k) => ({ ...day[i], yaw: k * 90 + 20, pitch: 68 })), { gain: 1.0, twinkle: 0, sea: '#2d649e', sky: '#4a86d4' });
    if (ctx.sky && ctx.sky.mesh) ctx.sky.mesh.visible = false;
    if (L.nightBD) L.nightBD.visible = false; }
  W.hf = heightFog(scene, HF.street);
  // the fog's world position from mvPosition (every fogged shader has it; sprites and some shader materials have no `transformed`)
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
    vFogDepth = - mvPosition.z;
    vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
  #endif`;
  W.pl = installPonlai(ctx, { ...PL.street, highlight: 4,
    localTone: { hinge: 0.18, high: 0.08, low: 0.06, width: 30 }   /* gentle and tight: at 0.22 / 90 px the ring average left a pale halo round silhouettes against the sky */, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.995, 0.985], shadows: { tint: [-0.004, 0.0, 0.012], sat: 1.04 }, mids: { tint: [0.004, 0.002, -0.002], sat: 1.05 },
      highs: { tint: [0.008, 0.004, -0.006], sat: 1.0 }, contrast: 0.08, bands: [{ hue: 32, width: 26, chroma: 0.08, bright: 0.01 }] } });
  W.hf.hookAll();
  { const lq = Q.get('lt'); if (lq) { const [hi, lo, wd] = lq.split(',').map(Number); W.pl.set({ localTone: { hinge: 0.18, high: hi, low: lo, width: wd } }); } }   // debug: ?lt=high,low,width
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // no ghosting: ponlook's local-tone base (16 taps on two rings, not edge-aware) drew pale shifted copies of dark
  // silhouettes into the sky. As ep762 (renderer 7a5cd7a): an edge-aware base, 24 taps on three rings weighted by log-luminance
  // similarity (a bilateral, sigma 0.8 stop), in this episode's HDR pass only (ponlook.js is shared). ?oldlt=1 = the ring base.
  { const m = W.pl.hdr.material, re = /float b = 0\.0, w = 0\.0;[\s\S]*?b = b \/ w \* 0\.75 \+ log2\(L\) \* 0\.25;/;
    if (!re.test(m.fragmentShader)) console.warn('ponlook halo patch: pattern not found');
    else if (!Q.get('oldlt')) { m.fragmentShader = m.fragmentShader.replace(re, `float lc = log2(L), b = lc, w = 1.0;
      for (int i = 0; i < 24; i++) { float k = mod(float(i), 3.0); float a = float(i) * 0.2618 + k * 0.37;
        float r = k < 0.5 ? width : (k < 1.5 ? width * 0.6 : width * 0.3);
        vec2 o = px * r * vec2(cos(a), sin(a)); float l = log2(max(luma(texture2D(tDiffuse, vUv + o).rgb * ev), 1e-5));
        float dl = l - lc, wt = exp(-dl * dl * 0.78); b += l * wt; w += wt; }
      b = b / w * 0.75 + lc * 0.25;`); m.needsUpdate = true; } }
  // see-through VFX and glass stay out of the GTAO pass (look.js draws every mesh into its depth buffer unless userData.noAO;
  // ep762's dome got a black crescent that way): every transparent mesh here (the glass dome, shards, beacon domes, shafts, dust)
  scene.traverse((o) => { if (o.isMesh || o.isInstancedMesh || o.isPoints) { const ms = Array.isArray(o.material) ? o.material : [o.material]; if (ms.some((mm) => mm && (mm.transparent || mm.blending === THREE.AdditiveBlending))) o.userData.noAO = true; } });
  W.cm = installColorMono(ctx);
  W.cm.keep(L.board); W.beaconsHome.forEach((b) => W.cm.keep(b));
  { const h = (p) => +W.av.hAt(p.x, p.z).toFixed(2); console.warn('pile centre ' + h(L.LC) + ' owl ' + h(W.owlP) + ' leadPile ' + h(W.leadPile()) + ' bun ' + h(W.bunP) + ' door ' + h(v3(L.LC.x, 0, L.doorZ - 4)) + ' z+12 ' + h(L.LC.clone().add(v3(0, 0, 12)))); }
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep765 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, T.land + 0.3, T);
}

// the hardback rebuilt with a cover that opens (lying flat: page block along x (width) / z (height), the spine at -x, the front
// cover on top hinged at the spine), a date-due card inside, the stamped mark, and the beacon on the spine's head (-z)
function bookWithCover({ w = 1.25, h = 1.7, d = 0.42 }) {
  const g = new THREE.Group(), W0 = h * 0.74, Hh = h, D = d;    // W0 = the cover's width (x), Hh = its height (z)
  const cloth = '#2f5d4a';
  const tx = (wd, ht, draw) => { const cv = document.createElement('canvas'); cv.width = wd; cv.height = ht; draw(cv.getContext('2d'), wd, ht); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const coverT = tx(256, 360, (c, X, Y) => { c.fillStyle = cloth; c.fillRect(0, 0, X, Y); c.strokeStyle = '#d9b860'; c.lineWidth = 6; c.strokeRect(18, 18, X - 36, Y - 36); c.fillStyle = '#d9b860'; c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.fillText('THE', X / 2, 150); c.fillText('NOVEL', X / 2, 200); });
  const pageM = new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.9 }), clothM = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.75 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(W0, D * 0.9, Hh * 0.97), [pageM, clothM, pageM, clothM, pageM, pageM]); block.position.y = D * 0.45 + 0.02; block.castShadow = true; block.receiveShadow = true; g.add(block);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W0 + 0.06, 0.05, Hh), clothM); back.position.y = 0.025; back.castShadow = true; g.add(back);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.05, D, Hh), clothM); spine.position.set(-W0 / 2 - 0.02, D / 2, 0); g.add(spine);
  // the card inside: DATE DUE with old stamps; the last one nine years ago
  const cardT = tx(240, 340, (c, X, Y) => { c.fillStyle = '#f7f1dc'; c.fillRect(0, 0, X, Y); c.fillStyle = '#7a1d1d'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.fillText('DATE DUE', X / 2, 40); c.fillStyle = '#c33'; c.fillRect(20, 52, X - 40, 3); c.fillStyle = '#3550a0'; c.font = 'bold 26px Courier New'; ['MAR 03 2009', 'JUL 19 2012', 'NOV 28 2017'].forEach((s, i) => c.fillText(s, X / 2, 100 + i * 42)); c.save(); c.translate(X / 2, 280); c.rotate(-0.25); c.strokeStyle = '#d41f2a'; c.lineWidth = 5; c.strokeRect(-95, -28, 190, 56); c.fillStyle = '#d41f2a'; c.font = '900 30px Arial'; c.fillText('9 YRS LATE', 0, 10); c.restore(); });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(W0 * 0.62, Hh * 0.62), new THREE.MeshStandardMaterial({ map: cardT, roughness: 0.85 })); card.rotation.x = -Math.PI / 2; card.position.set(0.05, D * 0.9 + 0.03, 0); g.add(card);
  // the front cover on its hinge
  const cover = new THREE.Group(); cover.position.set(-W0 / 2 - 0.02, D, 0); g.add(cover); g.cover = cover;
  const cv = new THREE.Mesh(new THREE.BoxGeometry(W0 + 0.06, 0.05, Hh), [clothM, clothM, new THREE.MeshStandardMaterial({ map: coverT, roughness: 0.75 }), pageM, clothM, clothM]); cv.position.set(W0 / 2 + 0.03, 0.025, 0); cv.castShadow = true; cover.add(cv);
  // the cover's texture runs along z: rotate the map so the title reads with the book's head at -z
  coverT.center.set(0.5, 0.5); coverT.rotation = Math.PI / 2;
  // the stamped mark on the cover (after the first thunk)
  const markT = tx(256, 120, (c, X, Y) => { c.clearRect(0, 0, X, Y); c.save(); c.translate(X / 2, Y / 2); c.rotate(-0.08); c.strokeStyle = 'rgba(205,22,32,0.9)'; c.lineWidth = 8; c.strokeRect(-110, -42, 220, 84); c.fillStyle = 'rgba(205,22,32,0.92)'; c.font = '900 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RETURNED', 0, 2); c.restore(); });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(W0 * 0.8, W0 * 0.8 * 120 / 256), new THREE.MeshBasicMaterial({ map: markT, transparent: true, depthWrite: false })); mark.rotation.x = -Math.PI / 2; mark.rotation.z = Math.PI / 2; mark.position.set(W0 / 2 + 0.03, 0.06, 0); cover.add(mark); g.dueMark = mark;
  // the beacon on the spine's head (pointing -z, the book's head)
  g.beacon = beacon(0.34); g.beacon.position.set(-W0 / 2 + 0.05, D / 2, -Hh / 2 - 0.02); g.beacon.rotation.x = -Math.PI / 2; g.add(g.beacon);
  g.userData.dims = { w: W0, h: Hh, d: D };
  return g;
}
