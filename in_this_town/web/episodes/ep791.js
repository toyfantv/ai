// ep791 "What to do if your vacuum walks your neighbour on a leash" (remake of RelatableDZack's Short Ds4CD-SdTxk, 20.45 s, 9:16),
// on the reference's ORIGINAL audio (build/ep791/orig.wav; timings: build/ep791/timeline.json from tools/ep791/prep.py, the
// reference's own word times). A vacuum cleaner (Animal Crossing's, googly-eyed) walks the neighbour on a leash down the sidewalk;
// most people hang spaghetti on the washing line (a grey "before"); that is a mistake (a B&W freeze in the studio); instead
// Dracula (Fang in a vampire coat) drops in, is folded flat into a suitcase; the hero tickles the first mummy he sees (Lucky, by
// an open sarcophagus in the desert) until it hands him a sink; he proposes to the nearest traffic light, sitting on a horse (it
// turns green: a heart burst); and just like that a collar snaps on: the vacuum walks him on a leash as well.
// Sets / props: engine/vacuum791.js, engine/door741.js (the suburb kit, the studio cyc). ACNH models: engine/acnh.js (local only).
//   ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { installColorMono } from '../engine/colormono.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { smoke } from '../engine/inventcar.js';
import * as K from '../engine/vfxkit/index.js';
import { cyc, PFS } from '../engine/door741.js';
import { loadVillagers, makeVillager, talkEnvelope, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';
import { suburb791, spaghettiBundle, spaghettiHeap, laundryBasket, suitcase, sarcophagus, feather, ringBox, collar, leash, googlyEyes, desert, redCarpet, cloneSkinned } from '../engine/vacuum791.js';

let ctx, TL;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const HERO = 'farm_noah', NEIGH = 'farm_omar';
const TLIGHT = 'traffic-light-5e5ae6';
const ENV = { ...DAY, ...P({ top: '#3f86e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.42, 0.72, 0.55), sunI: 2.9, sunDisc: 0, hemiI: 1.05, amb: 0.22, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.16, contrast: 1.04,
  clarity: 0.3, bounce: 0.4, fogNear: 500, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_DES = { ...ENV, ...P({ top: '#3a8ae6', horizon: '#f3e2c2', haze: '#f0dcb6', sunColor: '#fff0d0', hemiSky: '#e6f0ff', hemiGround: '#c9a36a' }), sunDir: v3(-0.5, 0.75, 0.45), sunI: 3.1, fogNear: 300, fogFar: 1600 };
const ENV_IN = { ...ENV, sunDir: v3(0.35, 0.8, 0.5), sunI: 1.7, hemiI: 1.2, amb: 0.3, fogNear: 4000, fogFar: 9000 };

// ---- places (world studs; the suburb kit's metres x PFS) ----
const SIDE_Z = -2.56 * PFS;                 // the north sidewalk's centre line
const LINE = v3(-30, 0, -31);               // the clothesline (on the two-storey house's front lawn), along x
const TL_P = v3(13.6, 0, -4.2);             // the traffic light at the crossroads corner
const HORSE = v3(4.5, 0, 2.6);              // the horse in the road, facing the light
const CYC = v3(4000, 0, 0);
const DES = v3(-4000, 0, 0);

// ---- helpers (ep741) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS * (c.sc ?? 1), b = c.J.fa * QS * (c.sc ?? 1), S0 = arm.getWorldPosition(v3());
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
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS };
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
function mk(avatar, skin) {
  const c = makeCharacter({ avatar, alti: true, skin, caustic: false, scale: QS });
  W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); return c;
}
// on all fours: kneeling (thighs down, shins flat behind), the torso pitched forward, hands planted under the shoulders.
// ph: the crawl's phase (hands and knees step in opposition); amp 0 = still. wave: 0..1 lifts the left (arms[0]) hand in a wave.
function crawl(c, ph, amp = 0.3, wave = 0, t = 0) {
  const m = c.m, s = Math.sin(ph), th = 0.12;
  c.legs[0].rotation.x = th + s * amp * 0.35; c.legs[1].rotation.x = th - s * amp * 0.35;
  c.knee[0].rotation.x = Math.PI / 2 - c.legs[0].rotation.x; c.knee[1].rotation.x = Math.PI / 2 - c.legs[1].rotation.x;
  c.hips.position.y = (m.legT + m.thigh * Math.cos(th) + 0.02) / QS;
  c.torso.rotation.x = 1.3 + 0.03 * Math.sin(ph * 2);
  c.neck.rotation.x = -1.05;
  c.root.updateMatrixWorld(true);
  const yaw = c.root.rotation.y, fwd = v3(Math.sin(yaw), 0, Math.cos(yaw));
  [0, 1].forEach((i) => {
    const sh = c.arms[i].getWorldPosition(v3()), off = Math.sin(ph + (i ? Math.PI : 0)) * amp * 0.55, lift = Math.max(0, Math.cos(ph + (i ? Math.PI : 0))) * amp * 0.5;
    let T = v3(sh.x, 0.14 + lift, sh.z).addScaledVector(fwd, 0.35 + off);
    if (i === 0 && wave > 0) T = lp3(T, sh.clone().addScaledVector(fwd, 0.9).add(v3(0, 1.6 + 0.35 * Math.sin(t * 14), 0)).addScaledVector(v3(fwd.z, 0, -fwd.x), 0.6 * Math.sin(t * 14) - 0.4), wave);
    reach(c, i, T, v3(0, 0.2, -1).applyAxisAngle(v3(0, 1, 0), yaw), 1);
  });
}
// astride a horse: thighs forward and splayed, shins down; the root set so the seat rests on saddleY
function astride(c, saddleY, splay = 0.42) {
  [0, 1].forEach((i) => { c.legs[i].rotation.set(-0.6, 0, (i ? -1 : 1) * splay * (W.sx ?? 1)); c.knee[i].rotation.x = 0.75; });
  c.root.position.y = saddleY - (c.hipY * QS - c.m.legT * 0.9);
}

// ---- the timeline: the reference's own word times ----
let T = {};
function wd(line, word, k = 0) {
  const ws = TL.lines[line].words || []; let n = 0;
  for (const w of ws) if (w[2].toLowerCase().replace(/[^a-z]/g, '') === word) { if (n === k) return w[0]; n++; }
  throw new Error(`no word ${word} in line ${line}`);
}
function buildT() {
  const L = TL.lines;
  T = {
    end: TL.duration,
    is0: wd(0, 'is'), leash0: wd(0, 'leash'),
    most: L[1].start, hang: wd(1, 'hang'), spag: wd(1, 'spaghetti'), washing: wd(1, 'washing'),
    voidA: L[2].start, mistake: wd(2, 'mistake'),
    instead: L[3].start, fold: wd(3, 'fold'), dracula: wd(3, 'dracula'), suitcase: wd(3, 'suitcase'),
    and: L[4].start, tickle: wd(4, 'tickle'), mummy: wd(4, 'mummy'), until: wd(4, 'until'), hands: wd(4, 'hands'), sink: wd(4, 'sink'),
    you: L[5].start, propose: wd(5, 'propose'), nearest: wd(5, 'nearest'), traffic: wd(5, 'traffic'), sitting: wd(5, 'sitting'), horse: wd(5, 'horse'),
    and2: L[6].start, just: wd(6, 'just'), that: wd(6, 'that'), vac2: wd(6, 'vacuum'), leash2: wd(6, 'leash'), well: wd(6, 'well'),
  };
  T.drop = T.mistake + 0.32;                          // Dracula drops in (between "mistake" and "instead")
  T.snap = T.just + 0.06;                             // the collar snaps on
}

// ---- the opening walk: the vacuum leads, the neighbour crawls behind (x along the sidewalk) ----
const CRAWL_V = 3.0;                                  // studs a second
const nbX = (t) => -50 + CRAWL_V * t;
const vacX = (t) => nbX(t) + 7.2;
// the ending walk: back the other way (-x), the hero and the neighbour side by side
const endX = (t) => 4 - CRAWL_V * (t - T.that);

// ---- poses ----
function poseHero(t) {
  const c = W.hero; rs(c); c.root.visible = true;
  W.basket.visible = false; W.feather.visible = false; W.rbox.visible = false; W.heroCollar.visible = false;
  let fc = 'neutral', look = null;
  if (t < T.leash0 - 0.35) c.root.visible = false;     // A, B: not in the opening
  else if (t < T.most) {                                // C: on the lawn, watching them pass
    place(c, v3(-33, 0, -16), -0.35); legs(c, 0, 0, 0);
    look = W.nb.root.position.clone().add(v3(0, 2, 0)); fc = 'shocked';
    reach(c, 0, c.root.localToWorld(xs(1.0, 3.0, 0.7)), v3(0.5, -1, 0)); reach(c, 1, c.root.localToWorld(xs(-1.0, 3.0, 0.7)), v3(-0.5, -1, 0));
  } else if (t < T.hang) {                              // D: holding the basket of spaghetti, smug
    place(c, LINE.clone().add(v3(-3.2, 0, 4.2)), 0.25); legs(c, 0, 0, 0);
    W.basket.visible = true;
    W.basket.position.copy(c.root.localToWorld(xs(0, 2.35, 1.55))); W.basket.rotation.set(0, c.root.rotation.y, 0);
    const lift = 0.15 * Math.sin((t - T.most) * 3);
    W.basket.position.y += lift;
    [0, 1].forEach((i) => reach(c, i, W.basket.localToWorld(v3((i ? -1 : 1) * (W.basket.userData.size.w / 2 + 0.05) * (W.sx ?? 1), 0.85, 0)), v3((i ? -0.6 : 0.6) * (W.sx ?? 1), -1, 0)));
    fc = t < T.most + 0.5 ? 'neutral' : 'smug'; look = W.camPos;
  } else if (t < T.washing - 0.2) {                     // E: draping bundles over the line
    place(c, LINE.clone().add(v3(-0.2, 0, -3.1)), 0.06); legs(c, 0, 0, 0);
    const k = (t - T.hang) / 0.45, i = Math.floor(k), f = k - i;   // a bundle every 0.45 s
    const bx = W.bundleX(Math.min(i, W.bundles.length - 1));
    const over = v3(LINE.x + bx, W.lineY + 0.35, LINE.z - 0.5), down = v3(LINE.x + bx + 0.2, W.lineY - 0.6, LINE.z - 1.4);
    reach(c, 1, lp3(down, over, Math.sin(Math.PI * f)), v3(-0.6, -1, 0.2));
    reach(c, 0, c.root.localToWorld(xs(1.0, 3.1, 0.6)), v3(0.5, -1, 0));
    fc = 'focused'; look = over;
  } else if (t < T.voidA) {                             // F: hands on hips, proud of the line
    place(c, LINE.clone().add(v3(-1.0, 0, 4.4)), 0.12); legs(c, 0, 0, 0);
    [0, 1].forEach((i) => reach(c, i, c.root.localToWorld(xs((i ? -1 : 1) * 1.25, 2.55, 0.15)), v3((i ? -1 : 1) * (W.sx ?? 1), 0.2, -0.6)));
    fc = 'smug'; look = W.camPos;
  } else if (t < T.fold - 0.05) {                       // G: the studio: palms out ("stop"), then startled by Dracula
    place(c, CYC.clone().add(v3(-1.6, 0, 0)), 0.18); legs(c, 0, 0, 0);
    const up = smooth(T.voidA + 0.1, T.voidA + 0.4, t), jolt = smooth(T.drop, T.drop + 0.15, t);
    [0, 1].forEach((i) => reach(c, i, c.root.localToWorld(xs((i ? -1 : 1) * lerp(1.0, 1.35, jolt), lerp(2.9, 4.6 + 0.6 * jolt, up), lerp(0.7, 1.7 - 0.6 * jolt, up))), v3((i ? -1 : 1) * (W.sx ?? 1), -0.6, -0.4)));
    c.torso.rotation.x = -0.12 * jolt; c.root.rotation.y = 0.18 + 0.5 * jolt;
    fc = t < T.mistake - 0.1 ? 'neutral' : t < T.drop ? 'focused' : 'shocked'; look = t < T.drop ? W.camPos : W.fangHead();
  } else if (t < T.and) {                               // H: folding Dracula, closing the case
    place(c, CYC.clone().add(v3(-1.0, 0, 1.8)), 1.05); legs(c, 0, 0, 0);
    const f = W.fang.root.position;
    if (t < T.fold + 0.9) [0, 1].forEach((i) => reach(c, i, f.clone().add(v3(-0.8, 2.6 - 1.2 * smooth(T.fold, T.fold + 0.6, t), (i ? 0.7 : -0.7))), v3(0, -1, 0)));
    else { const lid = W.case.lidPt(); reach(c, 1, lid.clone().add(v3(-0.4, 0.15 + 0.12 * Math.max(0, Math.sin((t - T.suitcase) * 16)), 0.3)), v3(0, -1, 0)); reach(c, 0, lid.clone().add(v3(-0.5, 0.15, -0.6)), v3(0, -1, 0), smooth(T.fold + 0.9, T.fold + 1.2, t)); }
    c.torso.rotation.x = 0.25 * smooth(T.fold, T.fold + 0.3, t);
    fc = t < T.suitcase ? 'focused' : 'smug'; look = W.case.position.clone().add(v3(0, 1, 0));
  } else if (t < T.you) {                               // I/J: the desert: the feather, then the sink
    place(c, DES.clone().add(v3(-3.4, 0, 1.6)), 1.25); legs(c, 0, 0, 0);
    if (t < T.hands - 0.1) {
      W.feather.visible = true;
      const tk = Math.max(0, t - T.tickle + 0.2), wig = Math.sin(tk * 26) * 0.35 * smooth(T.tickle - 0.2, T.tickle, t);
      const tip = W.lucky.root.position.clone().add(v3(-1.15, 1.75 + wig * 0.6, 0.55 + wig));
      reach(c, 1, tip.clone().add(v3(-1.2, -0.25, 0.2)), v3(-0.3, -1, 0.3));
      reach(c, 0, c.root.localToWorld(xs(1.0, 3.0, 0.6)), v3(0.5, -1, 0));
      fc = 'laugh'; look = W.lucky.root.localToWorld(v3(0, W.lucky.height * 0.75, 0));
    } else {
      const g = W.sinkGrip(c);
      [0, 1].forEach((i) => reach(c, i, g[i], v3((i ? -1 : 1) * (W.sx ?? 1) * 0.6, -1, 0), smooth(T.hands + 0.2, T.hands + 0.45, t)));
      fc = t < T.sink ? 'surprised' : 'happy'; look = t < T.sink ? W.sink.position : W.camPos;
    }
  } else if (t < T.that) {                              // K/L/M/N: on the horse, the ring box; the collar snaps on
    place(c, W.seat(), W.horseYaw); astride(c, W.saddleY);
    W.rbox.visible = t < T.snap + 0.4;
    const open = smooth(T.you + 0.25, T.you + 0.6, t), hold = smooth(T.sitting - 0.2, T.sitting + 0.2, t);
    const boxP = lp3(c.root.localToWorld(xs(0.1, 2.85, 1.55)), c.root.localToWorld(xs(-0.3, 4.4, 2.5)), hold);
    W.rbox.position.copy(boxP); W.rbox.rotation.set(0, c.root.rotation.y, 0); W.rbox.open(open);
    reach(c, 1, boxP.clone().add(v3(0, -0.05, 0)), v3(-0.5, -1, 0)); reach(c, 0, boxP.clone().add(v3(0, 0.2, 0)), v3(0.5, -1, 0), 1 - hold * 0.9);
    if (hold > 0.9) reach(c, 0, c.root.localToWorld(xs(1.1, 4.4, 0.8)), v3(0.5, -1, 0));
    W.heroCollar.visible = t > T.snap;
    fc = t < T.propose ? 'happy' : t < T.horse + 0.2 ? 'smirk' : t < T.snap ? 'happy' : 'shocked';
    look = t < T.traffic - 0.1 ? W.rbox.position : t < T.snap ? W.tlHead : W.camPos;
  } else {                                              // O: crawling beside the neighbour, collared
    place(c, v3(endX(t), 0, SIDE_Z + 1.6), -Math.PI / 2); crawl(c, (t - T.that) * 5.2, 0.32);
    W.heroCollar.visible = true; fc = t < T.leash2 ? 'nervous' : 'skeptic';
  }
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2);
}
function poseNeigh(t) {
  const c = W.nb; rs(c);
  c.root.visible = t < T.most || t > T.that - 0.05;
  if (!c.root.visible) return;
  if (t < T.most) { place(c, v3(nbX(t), 0, SIDE_Z + 0.4), Math.PI / 2); crawl(c, t * 5.2, 0.32); face(c, t < T.is0 + 0.3 ? 'neutral' : 'nervous', t, 0.7); }
  else {
    place(c, v3(endX(t), 0, SIDE_Z - 1.6), -Math.PI / 2);
    const wv = smooth(T.well - 0.35, T.well, t);
    crawl(c, (t - T.that) * 5.2 + 1.3, 0.32 * (1 - wv), wv, t);
    face(c, t < T.well - 0.4 ? 'neutral' : 'happy', t, 0.7);
  }
}
function poseVac(t) {
  const v = W.vac; v.visible = t < T.most || t > T.that - 0.05;
  if (!v.visible) return;
  const x = t < T.most ? vacX(t) : endX(t) - 7.6, dir = t < T.most ? 1 : -1;
  // it rolls along on little hops (a cartoon trot), the hose sways
  const hop = Math.abs(Math.sin(t * 7.5)) * 0.25;
  v.position.set(x, hop, SIDE_Z + (t < T.most ? 0.4 : 0));
  v.rotation.set(0, dir > 0 ? Math.PI / 2 + W.vacFront : -Math.PI / 2 + W.vacFront, 0.05 * Math.sin(t * 7.5));
  W.eyes.look(0.4 * Math.sin(t * 1.3), 0.1);
}
function poseFang(t) {
  const v = W.fang;
  v.root.visible = t > T.drop - 0.05 && t < T.and;
  if (!v.root.visible) return;
  v.root.scale.setScalar(1); v.root.rotation.set(0, 0, 0);
  if (t < T.fold - 0.05) {                              // G: drops in upside-down (a bat's hang), flips and lands at "instead"
    const base = CYC.clone().add(v3(3.0, 0, -0.4)), fl = smooth(T.instead - 0.05, T.instead + 0.3, t);
    if (fl < 0.02) {
      const d = easeOut(clamp((t - T.drop) / 0.28)), bob = 0.25 * Math.sin((t - T.drop) * 9) * Math.exp(-(t - T.drop) * 3);
      v.root.position.copy(base).add(v3(0, lerp(26, 10.4, d) + bob, 0)); v.root.rotation.z = Math.PI;
      v.body('idle', t); v.face({ eyes: t < T.drop + 0.4 ? 'wide' : 'squint' });
    } else {
      const hp = hopAt(t, T.instead + 0.05, 0.45);
      const th = -Math.PI * (1 - fl), hh = v.height / 2, cy = lerp(10.4 - v.height - hh, hh, smooth(0, 1, fl));   // a flip about the body's centre
      v.root.position.copy(base).add(v3(Math.sin(th) * hh, cy - Math.cos(th) * hh, 0)); v.root.rotation.z = th;
      v.body('shock', t - T.instead); if (hp != null) v.fx({ hop: hp });
      v.face({ eyes: 'angry', talk: talkEnvelope(t, [T.instead + 0.2, T.instead + 0.6], { seed: 5 }) });
    }
    return;
  }
  // H: on the carpet behind the open case; folded flat (squash, then laid on his back) and lowered in
  const stand = CYC.clone().add(v3(3.6, 0, -1.2)), ci = W.case.position;
  const f1 = smooth(T.fold, T.fold + 0.45, t), f2 = smooth(T.fold + 0.45, T.suitcase - 0.12, t);
  const S = v3(lerp(1, 0.72, f1), lerp(1, 0.45, f1), lerp(1, 0.24, f1));
  v.body('idle', t); v.root.scale.copy(S);
  const thick = W.fangDepth * S.z, lying = v3(ci.x, ci.y + 0.18 + thick / 2 + 0.02, ci.z + W.fangLen * S.y / 2);
  const arc = Math.sin(Math.PI * f2) * 2.2;
  v.root.position.copy(lp3(stand, lying, easeInOut(f2))).add(v3(0, arc, 0));
  v.root.rotation.x = -Math.PI / 2 * easeInOut(f2);
  v.face({ eyes: t < T.fold + 0.2 ? 'wide' : 'shut' });
  v.root.visible = t < T.suitcase + 0.05 || W.case.lidU < 0.98;
}
function poseLucky(t) {
  const v = W.lucky; v.root.visible = t > T.and - 0.05 && t < T.you;
  if (!v.root.visible) return;
  v.root.position.copy(DES.clone().add(v3(1.2, 0, 0.6))); v.root.rotation.y = -0.45;
  if (t < T.tickle) { v.body('idle', t); v.face({ eyes: blinkEyes(t, 4) }); }
  else if (t < T.hands - 0.1) {                         // giggling: shaking, hopping a little
    v.body('cheer', t - T.tickle, { blend: t < T.tickle + 0.25 ? ['idle', t, 1 - (t - T.tickle) / 0.25] : null });
    v.fx({ hop: hopAt(t, T.mummy + 0.1, 0.35) ?? hopAt(t, T.until - 0.3, 0.35), tilt: 0.12 * Math.sin((t - T.tickle) * 22) });
    v.face({ eyes: 'happy', talk: talkEnvelope(t, [T.tickle + 0.1, T.hands - 0.2], { rate: 11, seed: 9 }) });
  } else { v.body('idle', t); v.face({ eyes: t < T.sink + 0.2 ? 'happy' : blinkEyes(t, 4) }); }
}

// ---- props ----
function propsAt(t) {
  // the spaghetti on the line: a bundle a 0.45 s from "hang", all of them up from F on
  const nb = t < T.hang ? 0 : t < T.washing - 0.2 ? Math.floor((t - T.hang) / 0.45 + 0.55) : W.bundles.length;
  W.bundles.forEach((b, i) => { b.visible = i < nb && t < T.voidA; b.rotation.x = 0.06 * Math.sin(t * 2.2 + i); });
  W.heap.scale.setScalar(1 - 0.5 * clamp(nb / W.bundles.length));
  W.groundBasket.visible = t > T.washing - 0.2 && t < T.voidA;
  // the suitcase: open, shut over "suitcase", patted
  const lid = smooth(T.suitcase - 0.12, T.suitcase + 0.15, t); W.case.lidU = lid; W.case.open(1 - lid);
  W.case.visible = t > T.fold - 0.06 && t < T.and;
  // the sink: it rises out of a sand swirl in Lucky's hands, then into the hero's
  W.sink.visible = t > T.hands - 0.15 && t < T.you;
  if (W.sink.visible) {
    const pop = K.easeOutBack(clamp((t - (T.hands - 0.15)) / 0.3)), give = smooth(T.hands + 0.2, T.sink - 0.05, t);
    const a = W.lucky.root.localToWorld(v3(0, W.lucky.height * 0.36, W.lucky.height * 0.42)), b = W.hero.root.localToWorld(xs(0, 2.75, 2.1));
    W.sink.position.copy(lp3(a, b, give)); W.sink.scale.setScalar(W.sinkS * Math.max(0.001, pop));
    W.sink.rotation.y = lerp(W.lucky.root.rotation.y, W.hero.root.rotation.y + Math.PI, give);
  }
  // the coffin's lid swings a little in the desert wind
  W.sarc.open(0.95 + 0.04 * Math.sin(t * 1.3));
  // the traffic light: red until "horse", amber blink, then green
  const g = t > T.horse + 0.05, am = !g && t > T.horse - 0.3;
  const lamp = (m, on, I) => { m.emissiveIntensity = on ? I : 0; m.color.copy(m.userData.hex).multiplyScalar(on ? 1 : 0.12); };
  lamp(W.tlLamps.red, !g && !am, 3.2); lamp(W.tlLamps.amber, am, 3.2); lamp(W.tlLamps.green, g, 3.6);
  // the horse: its saddlebags carry the case and the sink from K on
  W.cargo.visible = t > T.you - 0.05;
  W.horse.visible = t > T.you - 0.05;
  // the leashes: the opening (one), the ending (two)
  const leashTo = (ln, c) => { c.root.updateMatrixWorld(true); const a = W.vacHook(), b = c.collarG.ringO.getWorldPosition(v3()); ln.visible = true; ln.set(a, b, 1.0); };
  W.leashA.visible = false; W.leashB.visible = false;
  if (t < T.most) leashTo(W.leashA, W.nb);
  else if (t > T.that - 0.05) { leashTo(W.leashA, W.nb); leashTo(W.leashB, W.hero); }
  else if (t > T.snap && t < T.that) {                  // N: the leash whips in from off frame as the collar snaps on
    const c = W.hero; c.root.updateMatrixWorld(true); const b = c.heroCollarRing(), a = b.clone().add(v3(9, 1.5 + 4 * (1 - smooth(T.snap, T.snap + 0.2, t)), -3));
    W.leashB.visible = true; W.leashB.set(a, b, 1.2);
  }
  W.tlHead = W.tl.localToWorld(v3(0, W.tlH * 0.82, 0));
}

// ---- puffs and VFX ----
function puffs(t) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 2.5), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  // the vacuum's dust behind it (both walks)
  const vacDust = (t0, t1) => emit(t0, t1, 10, (t0_, k) => { const p = W.vacAt(t0_); return { t0: t0_, pos: p.clone().add(v3((R(k) - 0.5) * 1.5, 0.4, (R(k + 1) - 0.5) * 1.5)), vel: v3((R(k + 2) - 0.5) * 2, 0.8, (R(k + 3) - 0.5) * 2), size: 0.9 + R(k + 4) * 0.6, grow: 1.6, dur: 0.9, color: '#d9d3c6', alpha: 0.3 }; });
  if (t < T.most) vacDust(0, T.most);
  if (t > T.that) vacDust(T.that, T.end);
  // Dracula's arrival: a burst of dark smoke where he drops
  if (t > T.drop - 0.1 && t < T.drop + 1.6) for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2 + R(j) * 0.6, sp = 3 + R(j + 7) * 6; list.push({ t0: T.drop + R(j + 3) * 0.12, pos: CYC.clone().add(v3(2.6 + (R(j + 1) - 0.5) * 2, 8.5 + R(j + 2) * 3, -0.4)), vel: v3(Math.cos(a) * sp, Math.sin(a) * sp * 0.7, 1.5), size: 1.2 + R(j + 4) * 1.8, grow: 2.0, dur: 0.7 + R(j + 5) * 0.4, color: j % 4 ? '#3a2152' : '#7a2a5e', alpha: 0.5 }); }
  // the fold: a puff as he lands in the case, and as the lid slams
  if (t > T.suitcase - 0.15 && t < T.suitcase + 1.2) for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2; list.push({ t0: T.suitcase + 0.1, pos: W.case.position.clone().add(v3(Math.cos(a) * 2.2, 0.6, Math.sin(a) * 1.6)), vel: v3(Math.cos(a) * 4, 0.6, Math.sin(a) * 3), size: 1.1, grow: 1.6, dur: 0.8, color: '#e9e2d6', alpha: 0.45 }); }
  // the tickle: little pink sparkles round the feather tip; then the sand swirl and the sink's glints
  if (t > T.tickle - 0.2 && t < T.hands) emit(T.tickle - 0.2, T.hands - 0.15, 18, (t0_, k) => ({ t0: t0_, pos: W.lucky.root.position.clone().add(v3(-0.9 + (R(k) - 0.5), 1.7 + R(k + 1) * 0.8, 0.8)), vel: v3((R(k + 2) - 0.5) * 3, 1.5 + R(k + 3) * 2, (R(k + 4) - 0.5) * 2), size: 0.35 + R(k + 5) * 0.25, grow: 0.4, dur: 0.6, color: '#ffb3dc', alpha: 0.85 }));
  if (t > T.hands - 0.3 && t < T.hands + 1.6) emit(T.hands - 0.25, T.hands + 0.4, 40, (t0_, k) => { const a = R(k) * 6.28, r = 1.5 + R(k + 1) * 2.2; return { t0: t0_, pos: W.lucky.root.position.clone().add(v3(Math.cos(a) * r, 0.3, Math.sin(a) * r + 1.0)), vel: v3(-Math.sin(a) * 5, 2.5 + R(k + 2) * 3, Math.cos(a) * 5), size: 1.0 + R(k + 3), grow: 1.8, dur: 1.1, color: '#e6c88e', alpha: 0.45 }; });
  // the proposal: hearts of pink light burst from the lamp when it turns green
  if (t > T.horse && t < T.end) for (let j = 0; j < 20; j++) { const a = j / 20 * Math.PI * 2; list.push({ t0: T.horse + 0.05, pos: W.tlHead.clone(), vel: v3(Math.cos(a) * 9, 3 + Math.sin(a) * 7, Math.sin(a) * 2), rise: 1.5, size: 0.9, grow: 0.8, dur: 1.3, color: j % 3 ? '#ff6fae' : '#ffe0f0', alpha: 0.9 }); }
  W.smoke.set(t, list);
}
function vfxAt(t) {
  // Dracula's sigil on the cyc wall behind his drop: anticipation (fade in) -> payload (the drop) -> cooling
  const su = W.sigil.material.uniforms;
  su.uTime.value = t; su.uIntensity.value = K.pulseEnvelope(t, T.drop - 0.3, T.drop, T.drop + 0.35, T.instead + 0.2) * 1.4;
  W.sigil.visible = t > T.drop - 0.3 && t < T.instead + 0.2;
  // the sand vortex under the sink's arrival
  const vu = W.vortex.material.uniforms, v0 = T.hands - 0.3;
  vu.uTime.value = t; vu.uOpacity.value = K.pulseEnvelope(t, v0, v0 + 0.25, T.hands + 0.25, T.sink + 0.3); vu.uDissolve.value = K.remap(t, T.hands + 0.25, T.sink + 0.3) * 0.9;
  W.vortex.visible = t > v0 && t < T.sink + 0.3;
  // the proposal: a pink energy dome blooms round the lamp head as it turns green
  const du = W.domeRing.material.uniforms, d0 = T.horse + 0.05, dk = K.remap(t, d0, d0 + 0.7);
  du.uTime.value = t; du.uOpacity.value = dk > 0 && dk < 1 ? (1 - dk) : 0; du.uDissolve.value = dk * 0.8; W.dome.scale.setScalar(1.5 + 7 * K.easeOutExpo(dk));
  W.dome.position.copy(W.tlHead); W.dome.visible = dk > 0 && dk < 1;
  if (W.camPos) W.dome.lookAt(W.camPos);
  // the diamond glint
  W.rbox.gem.material.emissiveIntensity = 0.6 + 2.5 * K.pulseEnvelope(t, T.you + 0.55, T.you + 0.65, T.you + 0.7, T.you + 0.95);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // A: the pair coming down the sidewalk, front three-quarter, low; full bodies (the vacuum leads)
  add('lead', 0, (u, t) => { const c = v3(nbX(t) + 3.8, 0, SIDE_Z); return { pos: c.clone().add(v3(9.5, 3.2, 12.5)), look: c.clone().add(v3(0, 2.0, 0)), fov: 58 }; });
  // B: the neighbour crawling, the collar and leash: medium from the street side, tracking
  add('neigh', T.is0, (u, t) => { const c = v3(nbX(t), 0, SIDE_Z); return { pos: c.clone().add(v3(5.5, 3.8, 11.5)), look: c.clone().add(v3(1.4, 1.9, 0)), fov: 50 }; });
  // C: over the hero's shoulder on the lawn: they pass on the sidewalk
  add('watch', T.leash0 - 0.35, (u) => ({ pos: v3(-30.5 - u * 0.8, 5.6, -27.5), look: v3(-39, 2.6, -8.7), fov: 50 }));
  // D: the hero with the basket by the line (the grey "before")
  add('basket', T.most, (u) => { const p = LINE.clone().add(v3(-3.2, 0, 4.2)); return { pos: p.clone().add(v3(3.2, 5.2, 15.5 - u * 1.5)), look: p.clone().add(v3(0.8, 3.6, -1.0)), fov: 54 }; });
  // E: hanging the bundles: from beside, the line and the hero in profile
  add('hang', T.hang, (u) => ({ pos: LINE.clone().add(v3(-0.9 - u * 0.6, 4.9, 10.5 - u)), look: LINE.clone().add(v3(-1.3, 3.9, -1.0)), fov: 48 }));
  // F: the whole line, spaghetti hung, the hero proud (wide)
  add('line', T.washing - 0.2, (u) => { const p = LINE.clone().add(v3(0, 0, 2)); return { pos: p.clone().add(v3(1.5, 5.6, 21 + u * 1.5)), look: p.clone().add(v3(0.2, 3.6, 0)), fov: 56 }; });
  // G: the studio: full body; tilt up to Dracula's drop
  add('void', T.voidA, (u, t) => { const k = smooth(T.drop - 0.1, T.drop + 0.3, t) * (1 - smooth(T.instead + 0.1, T.instead + 0.5, t)); return { pos: CYC.clone().add(v3(0.6, lerp(4.6, 6.4, k), 21)), look: CYC.clone().add(v3(0.6, lerp(3.9, 7.2, k), 0)), fov: lerp(46, 54, k) }; });
  // H: the fold and the case: a three-quarter from the front left
  add('fold', T.fold - 0.05, (u) => ({ pos: CYC.clone().add(v3(-4.5 + u, 7.4, 17.5)), look: CYC.clone().add(v3(1.8, 2.4, 0.4)), fov: 52 }));
  // I: the desert: the hero tickles Lucky by the sarcophagus (two-shot, full bodies)
  add('tickle', T.and - 0.02, (u) => ({ pos: DES.clone().add(v3(1.0 - u * 0.8, 4.4, 17.5 - u * 1.2)), look: DES.clone().add(v3(-0.8, 3.4, 0)), fov: 54 }));
  // J: the sink: closer, a push in
  add('sink', T.hands - 0.32, (u) => ({ pos: DES.clone().add(v3(1.8 - u * 0.6, 4.6, 13.0 - u * 1.5)), look: DES.clone().add(v3(-1.0, 3.0, 1.2)), fov: 50 }));
  // K: on the horse, the ring box opens (medium, from the front side)
  add('ring', T.you - 0.02, (u) => { const s = W.seat(), f = W.hf(), r = W.hr(); return { pos: s.clone().addScaledVector(f, 9.5 - u).addScaledVector(r, -6.0).setY(W.saddleY + 3.6), look: s.clone().addScaledVector(f, 0.8).setY(W.saddleY + 2.3), fov: 50 }; });
  // L: the traffic light, low, against the sky
  add('light', T.nearest, (u) => { const p = W.tlHead; return { pos: TL_P.clone().add(v3(-6.5 - u, 4.0, 9.5)), look: p.clone().add(v3(0, -1.5, 0)), fov: 50 }; });
  // M: the proposal: wide, the horse, the hero, the light (it turns green)
  add('propose', T.sitting - 0.1, (u) => { const s = W.seat(), f = W.hf(), r = W.hr(); return { pos: s.clone().addScaledVector(f, -12 + u).addScaledVector(r, -9.5).setY(W.saddleY + 4.2), look: lp3(s.clone().setY(W.saddleY + 2.6), W.tlHead, 0.5), fov: 54 }; });
  // N: the hero on the horse, waist up: the collar snaps on
  add('collar', T.and2, (u) => { const s = W.seat(), f = W.hf(), r = W.hr(); return { pos: s.clone().addScaledVector(f, 6.2 - u * 0.6).addScaledVector(r, -2.6).setY(W.saddleY + 3.6), look: s.clone().setY(W.saddleY + 3.1), fov: 50 }; });
  // O: the vacuum walks both down the sidewalk toward us; the horse and the light behind
  add('end', T.that, (u, t) => { const c = v3(endX(t) - 4.5, 0, SIDE_Z); return { pos: c.clone().add(v3(-12.5 - u * 1.5, 4.2, 6.2)), look: c.clone().add(v3(2.0, 2.4, 0.2)), fov: 58 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome (engine/colormono.js) and the optical pass ----
function colourAt(t, sh) {
  const n = sh.name; let s = { mono: 0 };
  if (n === 'basket' || n === 'hang' || n === 'line') s = { mono: 0.82, tint: '#9fb4cc', tintAmt: 0.55, contrast: 1.05, keepAmt: 0 };          // the grey "before"
  else if (n === 'void') {
    if (t < T.mistake) s = { mono: 0 };
    else if (t < T.instead) s = { mono: 1, tint: '#ffffff', tintAmt: 0, contrast: 1.4, keepAmt: 1, keepSat: 1.35, only: [W.hero.root, W.fang.root] };   // the freeze: B&W, the two in colour
    else { const r = K.easeOutExpo(K.remap(t, T.instead, T.instead + 0.5)); s = r < 0.999 ? { mono: 1, contrast: 1.2, keepAmt: 1, only: [W.hero.root, W.fang.root], burst: { at: W.fangHead(), r: r * 1.5, soft: 0.06, ring: 0.9, ringColour: '#ffd8f0' } } : { mono: 0 }; }
  }
  if (Q.get('nocm')) s = { mono: 0 };
  W.cm.set(s);
}
function impactAt(t, camera) {
  const u = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); u.uTime.value = t;
  // "mistake": a 2-frame diagonal slash cut, and a shockwave from the hero's palms
  if (t >= T.mistake && t < T.mistake + 2 / 60) { u.uImpactMode.value = 1; u.uImpactFrame.value = 1; }
  if (t > T.mistake && t < T.mistake + 0.7) { K.setImpactTargetWorldPos(W.impact, W.hero.root.position.clone().add(v3(0, 4.4, 1.5)), camera); const sw = K.remap(t, T.mistake, T.mistake + 0.6); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.06 * (1 - sw) : 0; }
  // the sink's arrival: heat haze over the sand swirl
  if (t > T.hands - 0.3 && t < T.sink + 0.3) { K.setImpactTargetWorldPos(W.impact, W.lucky.root.position.clone().add(v3(0, 1.5, 1)), camera); u.uHeatHaze.value = 0.45 * K.pulseEnvelope(t, T.hands - 0.3, T.hands, T.hands + 0.3, T.sink + 0.3); }
  // the light turns green: a shockwave of pink light
  if (t > T.horse && t < T.horse + 0.8) { K.setImpactTargetWorldPos(W.impact, W.tlHead, camera); const sw = K.remap(t, T.horse + 0.05, T.horse + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0; }
  // the collar snaps on: one RGB-glitch impact frame (2 frames)
  if (t >= T.snap && t < T.snap + 2 / 60) { u.uImpactMode.value = 4; u.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.hero.heroCollarRing(), camera); }
}

function renderAt(t) {
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const n = sh.name, indoor = n === 'void' || n === 'fold', des = n === 'tickle' || n === 'sink';
  applyEnv(ctx, indoor ? ENV_IN : des ? ENV_DES : ENV);
  W.skyBand.visible = !indoor;
  W.camPos = sh.pos;
  poseVac(t); poseNeigh(t); poseFang(t); poseLucky(t);
  propsAt(t);
  poseHero(t);
  propsAt(t);                                          // again: the leashes / sink follow the posed hero
  W.scene.updateMatrixWorld(true);
  puffs(t);
  vfxAt(t);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  colourAt(t, sh);
  impactAt(t, cam);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.mistake, 0.18, 0.5), sk(T.snap, 0.25, 0.7), sk(T.suitcase + 0.1, 0.2, 0.35));
  frame(ctx, t, sh, { steady: !['lead', 'neigh', 'end'].includes(n), shake, shadowSpan: n === 'propose' || n === 'lead' ? 90 : 60, captionsOff: T.end - 0.05 });
  return n;
}

export async function setup() {
  ctx = await initStage('ep791', { look: 'pro', avatars: [HERO, NEIGH] }); TL = ctx.TL; buildT();
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.2; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '96px', top: '1250px', webkitTextStroke: '18px #000', textShadow: '0 8px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'smirk', 'laugh', 'angry', 'blink']);
  await loadPF([TLIGHT]);
  // the sets
  W.sub = await suburb791(scene);
  W.cyc = cyc('#7fb6d8'); W.cyc.position.copy(CYC); scene.add(W.cyc);
  { const cp = redCarpet(10, 70); cp.position.copy(CYC).add(v3(1.5, 0.03, 10)); scene.add(cp); }
  W.des = desert(DES); scene.add(W.des);
  // a Ponlai sky band (the noon plate's sky, above its horizon) round everything outdoors
  { const tex = await new THREE.TextureLoader().loadAsync('/web/assets/ponlai/heart_noon.jpg'); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping; tex.repeat.set(4, 1);
    const g = new THREE.CylinderGeometry(5200, 5200, 3200, 64, 1, true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, lerp(0.665, 0.995, uv.getY(i)));
    W.skyBand = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })); W.skyBand.position.set(0, 1600 - 60, 0); W.skyBand.renderOrder = -10; scene.add(W.skyBand); }
  // the cast
  U.skinGlow = 0.12;
  W.hero = mk(HERO, '#f2c79a'); W.nb = mk(NEIGH, '#6b4430');
  U.skinGlow = 0.1;
  { const c = W.hero; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; }
  const hh = (() => { const c = W.hero; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.root); return b.max.y - b.min.y; })();
  const VU = 0.8 * hh;                                   // a typical villager's height next to the avatars
  await loadVillagers(['lucky', 'fang']);
  W.lucky = makeVillager('lucky', { unit: VU }); scene.add(W.lucky.root);
  W.fang = makeVillager('fang', { unit: VU }); scene.add(W.fang.root);
  W.fangHead = () => { W.fang.root.updateMatrixWorld(true); return W.fang.root.localToWorld(v3(0, W.fang.height * 0.75, 0)); };
  { const b = new THREE.Box3(); W.fang.root.position.set(0, 0, 0); W.fang.root.rotation.set(0, 0, 0); W.fang.body('idle', 0); W.fang.root.updateMatrixWorld(true); W.fang.root.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) b.expandByObject(o); }); W.fangLen = W.fang.height; W.fangDepth = Math.min(2.6, b.max.z - b.min.z); }
  W.lucky.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); W.fang.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // collars: on both necks (on the torso at the neck's pivot, so the head turns inside it)
  const putCollar = (c) => { const g = collar(0.55, 0.12); c.torso.add(g); g.position.copy(c.neck.position).add(v3(0, -0.05, 0)); g.scale.setScalar(1); c.collarG = g; return g; };
  putCollar(W.nb); W.heroCollar = putCollar(W.hero);
  W.hero.heroCollarRing = () => { W.hero.root.updateMatrixWorld(true); return W.heroCollar.ringO.getWorldPosition(v3()); };
  // the vacuum (Animal Crossing's canister cleaner) with googly eyes; its hose is the leash's anchor
  W.vac = new THREE.Group(); scene.add(W.vac);
  W.vacModel = await loadProp('ftr_cleaner', { height: 3.6 }); W.vac.add(W.vacModel);
  W.vacFront = Number(Q.get('vacfront') || 0);           // the model's front (+z) is turned to face its walk
  W.eyes = googlyEyes(0.36, 0.86); W.eyes.position.set(0, 1.75, 1.2); W.vac.add(W.eyes);
  W.vacHook = () => { W.vac.updateMatrixWorld(true); return W.vac.localToWorld(v3(0, 1.0, -1.0)); };
  W.vacAt = (tt) => v3(tt < T.most ? vacX(tt) : endX(tt) - 7.6, 0, SIDE_Z);
  W.leashA = leash('#2a2a2e', 0.075); scene.add(W.leashA); W.leashB = leash('#2a2a2e', 0.075); scene.add(W.leashB);   // the vacuum's cord
  // the clothesline (Animal Crossing's) and the spaghetti
  W.line = await loadProp('ftr_clothesline', { height: 5.6 }); W.line.position.copy(LINE); scene.add(W.line);
  W.lineY = Number(Q.get('liney') || 4.9);
  W.bundleX = (i) => [-1.45, -2.15, -2.8, 1.9, 2.6, 0.95][i] ?? 0;
  W.bundles = [0, 1, 2, 3, 4, 5].map((i) => { const b = spaghettiBundle(11 + i, { len: 2.6 }); b.position.set(LINE.x + W.bundleX(i), W.lineY, LINE.z); scene.add(b); return b; });
  W.basket = laundryBasket(3.0, 1.15, 2.0); scene.add(W.basket);
  W.heap = spaghettiHeap(3, { rx: 1.25, rz: 0.82, h: 0.75 }); W.heap.position.y = 0.95; W.basket.add(W.heap);
  W.groundBasket = laundryBasket(3.0, 1.15, 2.0); W.groundBasket.position.copy(LINE).add(v3(1.9, 0, 4.0)); W.groundBasket.rotation.y = 0.3; scene.add(W.groundBasket);
  // the studio: the sigil on the wall, the case on the carpet
  W.case = suitcase(4.6, 1.5, 3.1); W.case.position.copy(CYC).add(v3(3.6, 0, 2.4)); W.case.rotation.y = -0.1; scene.add(W.case);
  W.case.lidPt = () => W.case.localToWorld(v3(0, 1.55, 0.2));
  // the desert: the open sarcophagus, Lucky, the sink
  W.sarc = sarcophagus(7.8); W.sarc.position.copy(DES).add(v3(1.6, 0, -2.6)); W.sarc.rotation.y = -0.25; scene.add(W.sarc);
  W.sink = await loadProp('ftr_lavatory', { height: 1.7 }); scene.add(W.sink); W.sinkS = 1;
  W.sinkGrip = (c) => { W.sink.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(W.sink); const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y = bb.min.y + 0.45 * (bb.max.y - bb.min.y); const r = v3(Math.cos(c.root.rotation.y), 0, -Math.sin(c.root.rotation.y)).multiplyScalar(W.sx ?? 1); const hw = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.36; return [v3(cx, y, cz).addScaledVector(r, hw), v3(cx, y, cz).addScaledVector(r, -hw)]; };
  W.feather = feather(2.4); W.hero.elbow[1].add(W.feather); W.feather.position.set(0, -W.hero.J.fa * 0.95, 0.35); W.feather.rotation.set(Math.PI / 2 + 0.3, 0, 0); W.feather.scale.setScalar(1 / QS);
  W.rbox = ringBox(0.62); scene.add(W.rbox);
  // the horse (Polyfork, skinned) in the road facing the light; the case and the sink strapped on behind the saddle
  { const g = await new GLTFLoader().loadAsync('/web/assets/polyfork/saddled-horse-da86d3.glb'); W.horse = new THREE.Group(); const m = cloneSkinned(g.scene); m.scale.setScalar(PFS * 1.15); W.horse.add(m); scene.add(W.horse);
    W.horse.position.copy(HORSE); W.horseYaw = yawTo(HORSE, TL_P) + Number(Q.get('horseyaw') || 0); W.horse.rotation.y = W.horseYaw;
    W.horse.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.horse); W.horseH = b.max.y - b.min.y;
    W.saddleY = Number(Q.get('saddley') || W.horseH * 0.66);
    W.hf = () => v3(Math.sin(W.horseYaw), 0, Math.cos(W.horseYaw)); W.hr = () => v3(Math.cos(W.horseYaw), 0, -Math.sin(W.horseYaw));
    W.seat = () => HORSE.clone().add(v3(Math.sin(W.horseYaw), 0, Math.cos(W.horseYaw)).multiplyScalar(Number(Q.get('seatz') || -0.3))).setY(0);
    W.cargo = new THREE.Group(); W.horse.add(W.cargo);
    const sc = suitcase(4.6, 1.5, 3.1); sc.open(0); sc.scale.setScalar(0.42); sc.position.set(1.15, W.saddleY * 0.82, -2.2); sc.rotation.set(0, Math.PI / 2, Math.PI / 2); W.cargo.add(sc);
    const sk = await loadProp('ftr_lavatory', { height: 1.7 }); sk.scale.multiplyScalar(0.55); sk.position.set(-1.25, W.saddleY * 0.72, -2.2); sk.rotation.y = -Math.PI / 2; W.cargo.add(sk); }
  // the traffic light (Polyfork) on the corner, facing the horse
  W.tl = new THREE.Group(); pf(TLIGHT, { parent: W.tl, s: 1.25 }); W.tl.position.copy(TL_P); W.tl.rotation.y = yawTo(TL_P, HORSE) + Number(Q.get('tlyaw') || 0); scene.add(W.tl);
  { W.tl.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.tl); W.tlH = b.max.y - b.min.y;
    // its lamps are vertex-coloured: find the red / amber / green lenses (vertex hue), put a glowing lens of our own on each
    const acc = { red: [], amber: [], green: [] }, col = new THREE.Color(), hsl = {}, P0 = v3();
    W.tl.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.color) return; const g = o.geometry, cA = g.attributes.color, pA = g.attributes.position;
      for (let i = 0; i < cA.count; i++) { col.fromBufferAttribute(cA, i); col.getHSL(hsl); if (hsl.s < 0.6 || hsl.l < 0.06) continue; const h = hsl.h * 360;   // linear colours: red h1, amber h15, green h164 (the teal body is h177)
        const k = h < 8 || h > 340 ? 'red' : h < 40 ? 'amber' : h > 140 && h < 172 ? 'green' : null; if (k) acc[k].push(P0.fromBufferAttribute(pA, i).applyMatrix4(o.matrixWorld).clone()); } });
    const L = {};
    for (const k of ['red', 'amber', 'green']) {
      const ps = acc[k], c = v3(); ps.forEach((q) => c.add(q)); if (ps.length) c.divideScalar(ps.length);
      let r = 0; ps.forEach((q) => { r = Math.max(r, Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z)); });
      const hex = k === 'red' ? '#ff2a1a' : k === 'amber' ? '#ffb21a' : '#22ff6a';
      const m = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0, roughness: 0.2 }); m.userData.hex = new THREE.Color(hex); L[k] = m;
      const lens = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.15, r * 0.9), 20, 12), m); lens.scale.set(1, 1, 0.45);
      W.tl.worldToLocal(c); lens.position.copy(c); W.tl.add(lens); lens.lookAt(W.tl.localToWorld(c.clone().add(v3(0, 0, 1))));
      console.warn(`tl lamp ${k}: ${ps.length} verts, r ${r.toFixed(2)}`);
    }
    W.tlLamps = L; W.tlHead = W.tl.localToWorld(v3(0, W.tlH * 0.82, 0)); }
  W.smoke = smoke(scene, 260);
  // VFX (engine/vfxkit): Dracula's sigil, the sand vortex, the pink dome; the optical pass; the colour pass last
  const tex = K.createVfxTextureAtlas(false);
  W.sigil = new THREE.Mesh(new THREE.CircleGeometry(5, 64), K.createSdfSigilMaterial({ style: 3, coreColor: '#ffd8f0', primaryColor: '#b0124a', secondaryColor: '#5a1a8a', spinDir: -1 }));
  W.sigil.position.copy(CYC).add(v3(2.6, 13.5, -11)); scene.add(W.sigil);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.5, 4.6, 96, 12, 0.3), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#7a5426', colorMid: '#e3b765', colorInner: '#fff0c4', colorHot: '#ffffff' }));
  W.vortex.position.copy(DES).add(v3(1.2, 0.12, 1.8)); scene.add(W.vortex);
  W.dome = new THREE.Group(); scene.add(W.dome);
  W.domeRing = new THREE.Mesh(K.createPolarRingGeometry(0.55, 1.0, 96, 8, 0), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#8a1046', colorMid: '#ff5fa8', colorInner: '#ffd0e8', colorHot: '#ffffff' })); W.domeRing.rotation.x = Math.PI / 2; W.dome.add(W.domeRing);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0009, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.hero.root); W.cm.keep(W.fang.root);
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, x]) => [k, +x.toFixed(2)]))) + ` horseH ${W.horseH.toFixed(2)} tlH ${W.tlH.toFixed(2)} hero ${hh.toFixed(2)} fangDepth ${W.fangDepth.toFixed(2)}`);
  window.__ep791 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, T.end, T);
}
