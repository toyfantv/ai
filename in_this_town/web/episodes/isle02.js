// ISLE-002 "I've Built This Bridge Eleven Times" (The Island That Keeps Me, episode 2; the Flicky style), ~69 s, 9:16.
// He hammers the last plank into the bridge over the plaza stream, eleven chalk tallies on the post; every morning only the
// posts are left. Brindle (the tiger) says bridges don't last here; the mayor's day tape (hiss, the res-resident skip) says build
// it again. The debt goes up. After the falling curfew chime he hides in a bush: the PA comes on LIVE (a hummed lullaby, a soft
// "yes, yes"), the wreckers come out of the tents, alligators and eagles with their eyes shut, humming along, Brindle too, and
// strip the bridge plank by plank and carry it up the hill past the cemetery to the storeroom's lit window; the bug catcher
// crosses the other way with his jar. He grabs an alligator to wake it; an eagle swings a sledgehammer blind (death: the toon
// blood on the planks, the ink burst and the burn in post). Sepia wake in his tent (ep1's framing), the emoji insert, and the
// twist: the bridge gone again, splinters in his palms, a bent nail in his pocket: "my hands have splinters from tonight's shift."
// Staged here, rendered in Blender (?bake=1: node render.js bake isle02 30; video-farm three_take.py + three_specs/isle02.py).
// The villagers are local models (engine/acnh.js), never named on screen. Sets: engine/isle.js on engine/isles.js (ep1's island:
// the same seed, plaza, tent and cemetery), plus the river under the bridge (isle.js river()).
//   ?mask=1   the character-ID pass for inkframes (the lead white)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3 } from '../engine/core.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { dust, sparkles } from '../engine/atmos.js';
import { palmTime } from '../engine/isles.js';
import { loadVillagers, makeVillager, walkBetween, blinkEyes, talkEnvelope, loadProp } from '../engine/acnh.js';
import { loadAlti } from '../engine/altiface.js';
import { bakeEpisode } from '../engine/blendbake.js';
import { buildIsland, loadFaces, makeLead, LEAD_AVATARS, strawHat, rest, walk, sitFloor, paHorn, noticeboard, leaf, tent, cemetery, bridge,
  river, tallies, crowbar, sledge, clawHammer, fireflyJar, palms, scatter, bushGeo, hash, tex } from '../engine/isle.js';

let ctx;
const W = {};
const Q = new URLSearchParams(location.search);
const MASK = Q.get('mask') === '1';
const BAKE = Q.get('bake') === '1';

// ---- palettes (ep1's) ----
const GOLD = { ...DAY, ...P({ top: '#5a86c8', horizon: '#ffd7a0', haze: '#f2cf9e', sunColor: '#ffc27a', hemiSky: '#ffe0b8', hemiGround: '#a07a48' }),
  sunDir: v3(0.8, 0.3, 0.35), sunI: 3.4, sunDisc: 0, hemiI: 0.75, amb: 0.1, envI: 0.4, exposure: 1.0, bloom: 0.12, vig: 0, saturation: 1.12, contrast: 1.06,
  clarity: 0.3, bounce: 0.45, fogNear: 260, fogFar: 1800, stars: 0, moon: 0, win: 0, lamp: 0 };
const DUSK = { ...GOLD, ...P({ top: '#3a4a8a', horizon: '#ff8a50', haze: '#e08a68', sunColor: '#ff8a4a', hemiSky: '#c89aa8', hemiGround: '#6a4a40' }), sunDir: v3(0.85, 0.12, 0.3), sunI: 2.6, hemiI: 0.6 };
const SEPIA = { ...GOLD, ...P({ top: '#a89c78', horizon: '#c8bc98', haze: '#b8ac88', sunColor: '#e8dcb8', hemiSky: '#e6dcbc', hemiGround: '#7a6e50' }),
  sunDir: v3(0.1, 1, 0.15), sunI: 0.5, hemiI: 1.15, amb: 0.25, envI: 0.35, bounce: 0.2, saturation: 0.75, contrast: 0.98, bloom: 0.08 };
const NIGHT = { ...GOLD, ...P({ top: '#040814', horizon: '#14203e', haze: '#0a1022', sunColor: '#8ea8ff', hemiSky: '#2a3a70', hemiGround: '#0c0c14' }),
  sunDir: v3(-0.5, 0.75, -0.3), sunI: 0.45, hemiI: 0.28, amb: 0.05, envI: 0.12, bounce: 0.08, saturation: 1.05, contrast: 1.08, bloom: 0.2, fogNear: 220, fogFar: 1400 };
const WHITE = { ...SEPIA, ...P({ haze: '#ffffff', horizon: '#ffffff', top: '#ffffff', hemiSky: '#ffffff', hemiGround: '#e8e8e8', sunColor: '#ffffff' }), sunDir: v3(0.2, 0.6, 1), sunI: 1.6, hemiI: 1.4, saturation: 1, bloom: 0 };
const ENVS = { gold: GOLD, dusk: DUSK, sepia: SEPIA, night: NIGHT, white: WHITE, black: NIGHT };
const HF = { gold: { colour: '#f2d8b0', density: 0.0022, top: 3, falloff: 0.05 }, dusk: { colour: '#e8a07a', density: 0.0026, top: 3, falloff: 0.05 },
  sepia: { colour: '#c8bc98', density: 0.004, top: 3, falloff: 0.08 }, night: { colour: '#0e1630', density: 0.006, top: 6, falloff: 0.05 } };
const PL = { gold: { key: 0.2, strength: 0.38, maxEV: 0.6 }, dusk: { key: 0.19, strength: 0.38, maxEV: 0.6 }, sepia: { key: 0.22, strength: 0.4, maxEV: 0.6 },
  night: { key: 0.12, strength: 0.35, maxEV: 0.6 }, white: { key: 0.5, strength: 0, maxEV: 0.1 }, black: { key: 0.12, strength: 0, maxEV: 0.1 } };

// ---- the timeline ----
let T = {};
function timeline() {
  const L = (i) => ctx.TL.lines[i], s = (i) => L(i).start - 0.1;
  T = { l: (i) => L(i).start, e: (i) => L(i).end };
  Object.assign(T, { s2: s(1), s3: s(2), shrug: L(2).start + 0.25, s4: s(3), s5: s(4), s6: s(5), s6b: L(5).start + 0.85, s7: s(6), s8: s(7), flap: L(7).start + 0.9,
    s9: s(8), s10: L(9).start - 0.05, s10b: L(9).start + 3.3, s11: s(11), s12: s(12), s13: s(13), s13b: L(13).start + 1.25, s14: s(14), s15: s(15), s16: s(16) });
  T.step = L(16).start + 0.1; T.grab = L(16).start + 0.75; T.swing = L(16).end + 0.2; T.hit = T.swing + 0.5; T.ink = T.hit + 0.12; T.wake = L(17).start - 0.15;
  Object.assign(T, { s21: s(19), s22: s(20), s23: s(21), s24: s(22), s25: s(23), end: ctx.dur });
}

// ---- helpers ----
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function headP(c) { c.root.updateMatrixWorld(true); return c.head.getWorldPosition(v3()); }
function vHead(v) { const h = v.model.getObjectByName('Head') || v.model; v.root.updateMatrixWorld(true); return h.getWorldPosition(v3()); }
function wrist(v, side = 'R') { const w = v.model.getObjectByName('Wrist_' + side); v.root.updateMatrixWorld(true); return w ? w.getWorldPosition(v3()) : v.root.position.clone().add(v3(0, v.height * 0.45, 0)); }
const fwdOf = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const rightOf = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
const G = (x, z) => W.gm(x, z);
const onG = (p) => { p.y = G(p.x, p.z); return p; };

// ---- the bridge: planks 0..21 along BR.ax (0 at the near end); built / bare / stripped ----
function plankState(t) {
  // -> visible per plank: the full bridge in S1 and at dusk; bare by morning; stripped plank by plank at night (ends first)
  const n = W.br.planks.length, out = new Array(n).fill(true);
  if (t >= T.s2 && t < T.s6) out.fill(false);                                    // the morning: only the posts
  else if (t >= T.s6 && t < T.s6b) out.forEach((_, i) => { out[i] = i < 9 + Math.floor((t - T.s6) / (T.s6b - T.s6) * 6); });   // hauling planks across
  else if (t >= T.s13 && t < T.wake) out.forEach((_, i) => { const order = Math.min(i, n - 1 - i); out[i] = t < T.s13 + 0.25 + order * 0.32; });   // stripped, the ends first
  else if (t >= T.wake) out.fill(false);                                         // the next morning: gone again
  return out;
}

// ---- the lead each frame ----
function poseLead(t, sh) {
  const c = W.lead; rest(c); c.root.visible = true; c.root.rotation.order = 'YXZ'; c.setFlicky('flat'); c.hat.visible = true;
  W.hammer.visible = false; W.carry.visible = false; W.chalkHand.visible = false;
  const BR = W.BR;
  const handR = () => { c.root.updateMatrixWorld(true); return c.arms[1].localToWorld(v3(0, -1.75, 0.2)); };
  const holdHammer = () => { W.hammer.visible = true; c.root.updateMatrixWorld(true); const q = c.arms[1].getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
    W.hammer.position.copy(handR()); W.hammer.quaternion.copy(q); };
  if (t < T.s2 || (t >= T.s8 && t < T.s9)) {                                     // kneeling on the deck at the near end, hammering the last plank
    c.root.position.copy(BR.kneel); c.root.rotation.set(0, BR.yawNear, 0);
    c.legs.forEach((l) => { l.rotation.x = Math.PI / 2; }); c.hips.position.y = 0.55; c.torso.rotation.x = 0.32; c.neck.rotation.x = 0.28;
    const k = t < T.s2 ? Math.max(0, Math.sin(t * 7.5)) : 0;
    c.arms[1].rotation.set(-1.75 + 0.95 * (1 - k) * (t < T.s2 ? 1 : 0.4), 0, -0.1); c.arms[0].rotation.set(-0.85, 0, 0.18);
    if (t >= T.s8) { c.torso.rotation.x = 0.05; c.neck.rotation.x = -0.12; c.neck.rotation.y = -0.5; c.arms[1].rotation.set(-0.3, 0, -0.1); }   // at dusk: done, looking round at the tents
    holdHammer();
  } else if (t < T.s3) {                                                         // the morning: walks in with a plank under his arm, stops at the bank
    const u = smooth(T.s2, T.s2 + 1.4, t), p = BR.walkIn0.clone().lerp(BR.bankNear, u); onG(p); c.root.position.copy(p); c.root.rotation.set(0, yawTo(BR.walkIn0, BR.bankNear), 0);
    if (u < 1) walk(c, (t - T.s2) * 7, 0.5 * (1 - smooth(0.85, 1, u)));
    if (u >= 1) { c.root.rotation.y = lerp(c.root.rotation.y, BR.yawAcross, smooth(T.s2 + 1.4, T.s2 + 1.8, t)); }
    c.arms[0].rotation.set(-0.15, 0, 0.35); W.carry.visible = true; c.root.updateMatrixWorld(true); W.carry.position.copy(c.arms[0].localToWorld(v3(0.2, -1.2, 0))); W.carry.rotation.set(0, c.root.rotation.y + 0.15, 0.08);
  } else if (t < T.s4) {                                                         // off screen (Brindle's single)
    c.root.visible = false;
  } else if (t < T.s5) {                                                         // the two-shot: on the bank, looking at Brindle
    c.root.position.copy(BR.twoShot); c.root.rotation.set(0, yawTo(BR.twoShot, W.rolf.root.position), 0); c.neck.rotation.x = 0.1;
  } else if (t < T.s7) {                                                         // building it again: planks across the posts, then the chalk
    if (t < T.s6b) { const ph = (t - T.s6) * 1.6; c.root.position.copy(BR.deckAt(8.5 + 2 * Math.sin(ph))); c.root.rotation.set(0, BR.yawFar, 0); walk(c, t * 7, 0.45);
      c.arms.forEach((a) => a.rotation.set(-1.0, 0, 0)); W.carry.visible = true; c.root.updateMatrixWorld(true); W.carry.position.copy(c.torso.localToWorld(v3(0, 1.0, 1.4))); W.carry.rotation.set(0, c.root.rotation.y + Math.PI / 2, 0); }
    else { c.root.visible = false; W.chalkHand.visible = true; const u = smooth(T.s6b + 0.05, T.s6b + 0.55, t); W.chalkHand.position.copy(W.tallyPost.localToWorld(v3(0.32 + 0.04 * u, 3.35 - 0.35 * u, 0.44))); }
  } else if (t < T.s8) {                                                         // the noticeboard: his shoulder in the foreground (the stand-in)
    c.root.visible = false;
  } else if (t < T.s16) {                                                        // in the bush: crouched, his head out between the leaves
    c.root.position.copy(W.bush.hide); c.root.rotation.set(0, W.bush.yaw, 0); sitFloor(c); c.legs.forEach((l) => { l.rotation.x = -1.2; }); c.hips.position.y = 0.6; c.torso.rotation.x = 0.35; c.neck.rotation.x = -0.15;
    const look = t >= T.s11 ? Math.sin(t * 0.7) * 0.25 : 0; c.neck.rotation.y = look;
  } else if (t < T.wake) {                                                       // out of the bush, the grab, the swing, down
    const A = W.alli.root.position, toA = A.clone().sub(W.bush.out).setY(0).normalize(), grabP = A.clone().addScaledVector(toA, -2.3);
    const u = smooth(T.step, T.grab, t), p = W.bush.out.clone().lerp(grabP, u); onG(p); c.root.position.copy(p); c.root.rotation.set(0, yawTo(p, A), 0);
    if (u > 0 && u < 1) walk(c, (t - T.step) * 8, 0.5);
    if (t >= T.grab - 0.15) { c.arms[1].rotation.set(-1.45, 0, 0.1); c.arms[0].rotation.set(-0.6, 0, 0.1); }
    if (t >= T.hit) {                                                            // knocked off his feet sideways, onto the ground
      const k = smooth(T.hit, T.hit + 0.35, t), side = W.hitDir;
      const p2 = grabP.clone().addScaledVector(side, 3.4 * easeOut(k)); onG(p2); p2.y += 1.6 * Math.sin(Math.PI * Math.min(1, k * 1.2)) + 0.5 * k;
      c.root.position.copy(p2); c.root.rotation.set(0, yawTo(p, A), -Math.PI / 2 * k * Math.sign(side.dot(rightOf(c.root.rotation.y)) || 1));
      c.arms.forEach((a, i) => a.rotation.set(-0.6 - k, 0, (i ? -1 : 1) * 1.2 * k)); c.legs.forEach((l, i) => l.rotation.set((i ? 1 : -1) * 0.4 * k, 0, 0));
      c.hat.visible = t < T.hit + 0.18;
    }
  } else if (t < T.s22) {                                                        // the tent: lying back, the jolt upright (ep1's)
    const tt = W.tentG, cot = tt.cot; c.root.position.copy(tt.localToWorld(v3(cot.x, cot.top, 0.2))); c.root.rotation.set(0, W.tentYaw, 0);
    sitFloor(c); c.hips.position.y = 0.5;
    const jolt = smooth(T.wake + 0.12, T.wake + 0.3, t);
    c.torso.rotation.x = lerp(-Math.PI / 2 + 0.05, 0, jolt); c.neck.rotation.x = lerp(-0.2, 0.08, jolt);
    c.arms.forEach((a, i) => a.rotation.set(-0.35 * jolt, 0, (i ? -1 : 1) * (0.12 + 0.25 * (1 - jolt))));
    if (t >= T.s21) c.setFlicky('emoji');
  } else {                                                                       // the next morning at the bank: the bare posts; the nail
    c.root.position.copy(BR.bankNear); c.root.rotation.set(0, BR.yawAcross + 0.25, 0);
    if (t >= T.s25) { c.root.rotation.y = BR.yawCam; c.arms[1].rotation.set(-1.95 * smooth(T.s25, T.s25 + 0.4, t), 0, -0.3 * smooth(T.s25, T.s25 + 0.4, t)); c.neck.rotation.x = 0.05; }
    else if (t >= T.s22 + 0.8) c.neck.rotation.y = -0.6;   // over his shoulder: the hill
  }
  if (sh.name === 's23' || sh.name === 's24' || sh.name === 's13b') c.root.visible = t >= T.s25;   // the inserts play on their own stage
  // the nail between his fingers (S25)
  W.nailHeld.visible = t >= T.s25; if (W.nailHeld.visible) { c.root.updateMatrixWorld(true); W.nailHeld.position.copy(handR()).add(v3(0, 0.35, 0)); W.nailHeld.rotation.set(0, c.root.rotation.y, 0.3); }
}

function fileAt(t) { const file0 = T.s11 - 0.2, file1 = T.s13 - 0.15, u = clamp((t - file0) / (file1 - file0)); const a = v3(), b = v3();
  WRK.forEach((k) => { a.add(W.fileFrom[k]); b.add(W.stations[k].p); }); a.multiplyScalar(1 / WRK.length); b.multiplyScalar(1 / WRK.length); return a.lerp(b, u); }
// ---- the villagers each frame ----
const WRK = ['alli', 'del', 'drago', 'apollo', 'buzz', 'keaton'];
function poseVillagers(t, sh) {
  const BR = W.BR;
  for (const k of [...WRK, 'rolf', 'dot', 'flick']) W[k].root.visible = false;
  W.tools.forEach((x) => { x.visible = false; }); W.torches.forEach((f) => { f.visible = false; f.children[0].intensity = 0; }); W.vplanks.forEach((p) => { p.visible = false; });
  W.jar.visible = false; W.jar.light.intensity = 0; W.net.visible = false; W.cart.visible = false; W.cartPlanks.visible = false;
  const R = W.rolf;
  // Brindle by day: at the weeds by the stream (S3, S4), never looking up; a shrug on his line
  if (t >= T.s3 && t < T.s5) {
    R.root.visible = true; R.root.position.copy(W.rolfP); R.root.rotation.y = W.rolfYaw;
    if (t >= T.shrug && t < T.shrug + R.duration('shrug')) { R.body('shrug', t - T.shrug, { loop: false }); R.fx({ lean: 0.3 }); }
    else { R.body('idle', t); R.fx({ lean: 0.38 + 0.16 * Math.sin(t * 9), squash: [1 - 0.02 * Math.sin(t * 18), 1 + 0.04 * Math.sin(t * 18)] }); }
    R.face({ eyes: 'angry', talk: talkEnvelope(t, [T.l(2), T.e(2)], { rate: 7 }) });
    W.weedFly.forEach((w, i) => { const ph = ((t * 1.6 + i / W.weedFly.length) % 1); w.position.lerpVectors(W.weedFrom, W.weedPile, ph); w.position.y += Math.sin(ph * Math.PI) * 3; w.rotation.set(ph * 6, ph * 4, 0); w.visible = true; });
  } else W.weedFly.forEach((w) => { w.visible = false; });
  // Dot at dusk: at her tent flap, smile gone, then the flap shut
  if (t >= T.s8 && t < T.s9) { const D = W.dot; D.root.visible = t < T.flap + 0.45; D.root.position.copy(W.dotFlap); D.root.rotation.y = W.dotYaw; D.body('idle', t); D.fx({ lean: 0.1 }); D.face({ eyes: 'sad' }); }
  W.flapShut.scale.setScalar(Math.max(1e-3, smooth(T.flap, T.flap + 0.45, t) * (t < T.s9 ? 1 : 1)));
  W.flapShut.visible = t >= T.flap && t < T.wake;
  const night = t >= T.s9 && t < T.wake;
  if (!night) return;
  // the wreckers: out of the tents in a loose file (S11, S12), to their places at the bridge (S13, S14), the carriers up the hill (S15)
  const file0 = T.s11 - 0.2, file1 = T.s13 - 0.15;
  WRK.forEach((k, i) => {
    const v = W[k], st = W.stations[k]; v.root.visible = t >= file0;
    if (!v.root.visible) return;
    if (t < file1) {                                                             // the file: shuffling slow, eyes shut
      const t0 = file0 + i * 0.28, a = W.fileFrom[k], b = st.p;
      if (k === 'keaton' && W.palmBump) {                                        // the eagle walks into a palm, steps round it
        const pb = W.palmBump, tb = lerp(t0, file1, pb.u);
        if (t < tb) walkBetween(v, t, t0, tb, a, pb.hit, { ease: 0.1 });
        else if (t < tb + 0.5) { v.root.position.copy(pb.hit); v.body('idle', t); v.fx({ lean: -0.25 * Math.sin(Math.PI * clamp((t - tb) / 0.5)) }); }
        else walkBetween(v, t, tb + 0.5, file1, pb.round, b, { ease: 0.1 });
      } else walkBetween(v, t, t0, file1, a, b, { ease: 0.1 });
      onG(v.root.position); v.fx({ lean: 0.08 });
    } else if (t < T.s15 || !st.carry) {                                         // at the bridge: levering and passing planks
      v.root.position.copy(st.p); v.root.rotation.y = st.yaw; v.body('idle', t + i);
      v.fx({ lean: 0.3 + 0.18 * Math.max(0, Math.sin((t + i * 0.7) * 3.2)) });
      if (st.tool === 'bar') { const b = W.toolOf[k]; b.visible = true; b.position.copy(wrist(v)); b.rotation.set(0.9 + 0.35 * Math.sin((t + i * 0.7) * 3.2), st.yaw, 0); }
    }
    if (k === 'alli' && t >= T.s16) {                                            // carrying a plank past the bush; stopped by the grab
      const a = W.alliRoute[0], b = W.alliRoute[1], tStop = T.grab;
      if (t < tStop) walkBetween(v, t, T.s16 - 1.4, tStop + 0.9, a, b, { ease: 0.1 });
      else { v.body('idle', t); }
      onG(v.root.position); v.fx({ lean: t >= T.hit ? -0.15 : 0.05 });
      const p = W.vplanks[0]; p.visible = true; p.position.copy(v.root.position).addScaledVector(fwdOf(v.root.rotation.y), 1.0).add(v3(0, v.height * 0.42, 0)); p.rotation.set(0, v.root.rotation.y + Math.PI / 2, 0);
    }
    if (k === 'buzz' && t >= T.s16) {                                            // the eagle with the sledgehammer, behind the alligator; the blind swing
      const P0 = W.buzzP; v.root.position.copy(P0); const turn = smooth(T.grab, T.grab + 0.4, t);
      v.root.rotation.y = lerp(W.buzzYaw, yawTo(P0, W.lead.root.position), turn); v.body('idle', t); v.fx({ turn: 0 });
      const s = W.sledge; s.visible = true; const sw = smooth(T.swing, T.hit, t), back = smooth(T.swing - 0.35, T.swing, t) * (1 - sw);
      const fw = fwdOf(v.root.rotation.y), rt = rightOf(v.root.rotation.y);
      const ang = lerp(-1.9, 0.35, sw) - 0.5 * back;                            // a long flat arc from behind his right side into the lead
      const grip = v.root.position.clone().add(v3(0, v.height * 0.48, 0)).addScaledVector(fw, 0.6);
      s.position.copy(grip); s.quaternion.setFromUnitVectors(v3(0, 1, 0), fw.clone().multiplyScalar(Math.cos(ang)).addScaledVector(rt, -Math.sin(ang)).add(v3(0, 0.15, 0)).normalize());
      W.hitDir = fw.clone().multiplyScalar(0.35).addScaledVector(rt, -1).setY(0).normalize();
    }
    v.face({ eyes: 'shut' });
  });
  // the carriers on the hill (S15): two push the cart, one carries a plank on his shoulder; the bug catcher crosses down, awake
  if (t >= T.s15 && t < T.s16) {
    const H = W.hill, u0 = T.s15 - 0.2, u1 = T.s16 + 0.3;
    const cartAt = (tt) => H.pathA.clone().lerp(H.pathB, clamp((tt - u0) / (u1 - u0)) * 0.55 + 0.1);
    const cp = onG(cartAt(t)), yaw = yawTo(H.pathA, H.pathB), fw = fwdOf(yaw), rt = rightOf(yaw);
    W.cart.visible = W.cartPlanks.visible = true; W.cart.position.copy(cp); W.cart.rotation.y = yaw + W.cartYaw0;
    [['del', -1.3], ['drago', 1.3]].forEach(([k, s]) => { const v = W[k]; v.root.visible = true; const p = onG(cp.clone().addScaledVector(fw, -3.4).addScaledVector(rt, s));
      v.root.position.copy(p); v.root.rotation.y = yaw; v.body('walk', t * 0.8 + s); v.fx({ lean: 0.3 }); v.face({ eyes: 'shut' }); });
    { const v = W.apollo; v.root.visible = true; const p = onG(cp.clone().addScaledVector(fw, -7.5).addScaledVector(rt, 0.4)); v.root.position.copy(p); v.root.rotation.y = yaw; v.body('walk', t); v.face({ eyes: 'shut' });
      const pl = W.vplanks[1]; pl.visible = true; pl.position.copy(p).add(v3(0, v.height * 0.8, 0)).addScaledVector(rt, 0.5); pl.rotation.set(0.1, yaw, 0); }
    WRK.filter((k) => !['del', 'drago', 'apollo'].includes(k)).forEach((k) => { W[k].root.visible = false; });
    const F = W.flick; F.root.visible = true; walkBetween(F, t, T.s15 - 0.3, T.s16 + 0.6, H.flickA, H.flickB); onG(F.root.position); F.face({ eyes: blinkEyes(t, 4) });
    W.net.visible = true; W.net.position.copy(wrist(F, 'R')); W.net.rotation.set(0.2, F.root.rotation.y, 0.25);
    W.jar.visible = true; W.jar.light.intensity = 14; W.jar.position.copy(wrist(F, 'L')).add(v3(0, -0.3, 0));
  }
  // Brindle at night, among them (S13, S14): eyes shut, a crowbar
  if (t >= T.s13 - 0.15 && t < T.s15) { R.root.visible = true; R.root.position.copy(W.stations.rolf.p); R.root.rotation.y = W.stations.rolf.yaw; R.body('idle', t);
    R.fx({ lean: 0.28 + 0.16 * Math.max(0, Math.sin(t * 3.2 + 1)) }); R.face({ eyes: 'shut' }); const b = W.toolOf.rolf; b.visible = true; b.position.copy(wrist(R)); b.rotation.set(0.9 + 0.3 * Math.sin(t * 3.2 + 1), W.stations.rolf.yaw, 0); }
  // the torches: two of the file carry them
  [['apollo', 0], ['del', 1]].forEach(([k, i]) => { const v = W[k], f = W.torches[i]; if (!v.root.visible) return; f.visible = true; f.position.copy(wrist(v, 'L')).add(v3(0, 1.4, 0)); f.children[0].intensity = 34 + 6 * Math.sin(t * 23 + i * 5); });
}

// ---- the splashes: planks slipping into the river while it's stripped (the points cache) ----
const SPL = 500;
function splashPts(scene) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(SPL * 3), seed = new Float32Array(SPL);
  for (let i = 0; i < SPL; i++) { seed[i] = hash(i * 2.31 + 5); pos[i * 3 + 1] = -5000; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#f4fbff', size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
  p.frustumCulled = false; p.userData.noAO = true; scene.add(p); return p;
}
function splashAt(t) {
  const pa = W.splash.geometry.attributes.position, Gr = 32;
  for (let i = 0; i < SPL; i++) {
    const ev = W.drops[i % W.drops.length], a = t - ev.t - hash(i + 3) * 0.08;
    if (a < 0 || a > 1.1) { pa.setXYZ(i, 0, -5000, 0); continue; }
    const vy = 3 + 6 * hash(i * 9.1), vh = 1 + 3 * hash(i * 4.7), dir = hash(i * 1.3) * 6.28, y = vy * a - 0.5 * Gr * a * a;
    if (y < -0.05) { pa.setXYZ(i, 0, -5000, 0); continue; }
    pa.setXYZ(i, ev.p.x + Math.cos(dir) * vh * a + (hash(i + 7) - 0.5) * 2.2, ev.p.y + Math.max(0, y), ev.p.z + Math.sin(dir) * vh * a + (hash(i + 8) - 0.5) * 1.2);
  }
  pa.needsUpdate = true;
}
function bakeCaches() {
  const sgp = W.splash.geometry.attributes.position;
  return [{ name: 'splash', kind: 'points', count: sgp.count, index: null, uv: null, meta: { seed: Array.from(W.splash.geometry.attributes.seed.array) },
    at: () => (W.splashOn ? Float32Array.from(sgp.array) : null) }];
}

// ---- shots ----
const cam = (pos, look, fov) => ({ pos, look, fov });
function shots() {
  const BR = W.BR, PZ = W.plaza, H = W.hill, out = [];
  const S = (name, t0, t1, set, f, o = {}) => out.push({ name, t0: typeof t0 === 'function' ? t0 : () => t0, t1: typeof t1 === 'function' ? t1 : () => t1, set, f, ...o });
  const up = (p, y) => p.clone().add(v3(0, y, 0));
  // S1: medium on him kneeling at the near end, the tally post sharp in the foreground; the bridge and palms behind
  S('s1', 0, () => T.s2, 'gold', (u) => cam(BR.cam1.clone().addScaledVector(BR.ax, u * 0.3), up(BR.kneel, 2.2).addScaledVector(BR.ax, 0.6), 58), { steady: true });
  // S2: the same framing, morning: bare posts; he walks in with a plank
  S('s2', () => T.s2, () => T.s3, 'gold', () => cam(BR.cam22.clone().addScaledVector(BR.dir, 2.5).add(v3(0, 0.6, 0)), up(BR.bankNear, 2.4).lerp(up(BR.deckAt(5), 2.0), 0.35), 62), { steady: true });
  // S3: Brindle at the weeds
  S('s3', () => T.s3, () => T.s4, 'gold', (u) => cam(W.rolfCam.clone().addScaledVector(fwdOf(W.rolfYaw), -u * 0.4), up(W.rolfP, 2.0), 60), { steady: true });
  // S4: the two-shot over his shoulder
  S('s4', () => T.s4, () => T.s5, 'gold', () => { const h = headP(W.lead); return cam(h.clone().addScaledVector(W.lead.root.position.clone().sub(W.rolfP).setY(0).normalize(), 8.5).addScaledVector(rightOf(W.lead.root.rotation.y), -4.2).add(v3(0, 1.0, 0)), up(W.rolfP.clone().lerp(W.lead.root.position, 0.3), 1.7), 64); }, { steady: true });
  // S5: the PA horn on its palm
  S('s5', () => T.s5, () => T.s6, 'gold', (u) => cam(PZ.hornCam.clone().lerp(PZ.hornCam2, easeInOut(u)), PZ.horn.clone().add(v3(0, -1.5, 0)), 56), { steady: true });
  // S6a: hauling planks; S6b: the chalk insert on the post
  S('s6a', () => T.s6, () => T.s6b, 'gold', () => cam(BR.cam6, up(BR.deckAt(9), 2.6), 60));
  S('s6b', () => T.s6b, () => T.s7, 'gold', () => cam(W.tallyPost.localToWorld(v3(0.6, 3.2, 3.6)), W.tallyPost.localToWorld(v3(0.1, 2.95, 0.3)), 38), { steady: true });
  // S7: the noticeboard over his shoulder
  S('s7', () => T.s7, () => T.s8, 'gold', (u) => cam(PZ.boardCam.clone().lerp(PZ.boardCam2, easeInOut(u)), PZ.board.clone().add(v3(-0.5, 5.3, 0)), 46), { steady: true });
  // S8: dusk, wide: the bridge finished, the tents beyond; Dot shuts her flap
  S('s8', () => T.s8, () => T.s9, 'dusk', (u) => cam(W.cam8.clone().addScaledVector(W.dir8, u * 0.6), W.look8, 30), { steady: true });
  // S9: the bush, his face out of it
  S('s9', () => T.s9, () => T.s10, 'night', (u) => cam(W.bush.cam.clone().addScaledVector(W.bush.toCam, -u * 0.5), up(W.bush.hide, 2.6), 50), { steady: true });
  // S10a: the PA horn at night, live; S10b: his eyes in the bush
  S('s10a', () => T.s10, () => T.s10b, 'night', (u) => cam(PZ.hornCam.clone().lerp(PZ.hornCam2, 0.35 * easeInOut(u)), PZ.horn.clone().add(v3(0, -1.0, 0)), 54), { steady: true });
  S('s10b', () => T.s10b, () => T.s11, 'night', (u) => cam(W.bush.cam.clone().addScaledVector(W.bush.toCam, -2.0 - u * 0.4), up(W.bush.hide, 3.0), 40), { steady: true });
  // S11: from the bush at ground level: the file comes from the tents
  S('s11', () => T.s11, () => T.s12, 'night', () => cam(W.cam11, W.look11, 62), { steady: true });
  // S12: a slow dolly along the file
  S('s12', () => T.s12, () => T.s13, 'night', (u) => { const a = W.file12a, b = W.file12b; return cam(a.clone().lerp(b, u), W.keaton.root.position.clone().lerp(W.alli.root.position, 0.5).add(v3(0, 2.4, 0)), 60); });
  // S13a: wide on the bridge being stripped; S13b: the crowbar and the bent nail (the insert stage)
  S('s13a', () => T.s13, () => T.s13b, 'night', (u) => cam(BR.cam13.clone().addScaledVector(BR.ax, u * 1.2), up(BR.c0, 1.6).addScaledVector(BR.ax, 2), 66), { steady: true });
  S('s13b', () => T.s13b, () => T.s14, 'night', (u) => cam(W.ins.nailCam.clone().add(v3(0, -u * 0.15, 0)), W.ins.nailLook, 34), { steady: true });
  // S14: Brindle among them
  S('s14', () => T.s14, () => T.s15, 'night', (u) => { const p = W.stations.rolf.p; return cam(p.clone().addScaledVector(fwdOf(W.stations.rolf.yaw), 9.5 - u * 0.6).addScaledVector(rightOf(W.stations.rolf.yaw), 2.2).add(v3(0, 3.6, 0)), up(p, 2.1), 58); }, { steady: true });
  // S15: the hill path: the cart, the planks, the cemetery, the storeroom's window; the bug catcher crossing
  S('s15', () => T.s15, () => T.s16, 'night', (u) => cam(H.cam15.clone().addScaledVector(H.side, u * 0.8), H.look15, 62), { steady: true });
  // S16: out of the bush, the grab
  S('s16', () => T.s16, () => T.swing, 'night', () => cam(W.cam16, W.look16, 62), { steady: true });
  // S17: the swing, locked, wide
  S('s17', () => T.swing, () => T.ink + 0.02, 'night', () => cam(W.cam16.clone().addScaledVector(W.dir16, 2.0).add(v3(0, 0.4, 0)), W.look16, 68), { steady: true });
  S('s18', () => T.ink + 0.02, () => T.wake, 'black', () => cam(W.cam16, W.look16, 66), { steady: true });
  // S20: the tent, sepia (ep1's framing)
  S('s20', () => T.wake, () => T.s21, 'sepia', (u) => { const tt = W.tentG; return cam(tt.localToWorld(v3(0.2, 4.7, 5.8 - u * 0.4)), tt.localToWorld(v3(W.tentG.cot.x, 2.7, 0.0)), 70 - u * 3); }, { steady: true });
  // S21: the emoji insert on white
  S('s21', () => T.s21, () => T.s22, 'white', () => { const h = W.white.head; return cam(h.clone().add(v3(0, 0.1, 5.2)), h.clone().add(v3(0, -0.2, 0)), 34); }, { steady: true });
  // S22: the S2 framing, morning: bare posts; the hill over his shoulder
  S('s22', () => T.s22, () => T.s23, 'gold', (u) => cam(BR.cam22.clone().addScaledVector(BR.dir, 2.5).add(v3(0, 0.6, 0)).addScaledVector(BR.ax, -u * 0.3), up(BR.bankNear, 2.4).lerp(up(BR.deckAt(5), 2.0), 0.35), 62), { steady: true });
  // S23: his palms (the insert stage); S24: the bent nail out of the pocket
  S('s23', () => T.s23, () => T.s24, 'gold', (u) => cam(W.ins.palmCam.clone().add(v3(0, -u * 0.3, 0)), W.ins.palmLook, 34), { steady: true });
  S('s24', () => T.s24, () => T.s25, 'gold', (u) => cam(W.ins.pocketCam, W.ins.pocketLook, 36), { steady: true });
  // S25: medium, centred, the nail held up, the posts and tallies behind
  S('s25', () => T.s25, () => T.end + 1, 'gold', (u) => { const p = BR.bankNear, f = fwdOf(BR.yawCam); return cam(p.clone().addScaledVector(f, 8.6 - u * 0.5).add(v3(0, 3.8, 0)), up(p, 3.8), 60); }, { steady: true });
  return out;
}

// ---- the mask pass: the lead white, the rest black, the joints logged (ep1's) ----
function maskPass(t) {
  const { renderer, scene, camera } = ctx;
  if (!W.maskMats) W.maskMats = { white: new THREE.MeshBasicMaterial({ color: '#ffffff' }), black: new THREE.MeshBasicMaterial({ color: '#000000' }) };
  const lead = new Set(); W.lead.root.traverse((o) => lead.add(o));
  const saved = [];
  scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite || o.isInstancedMesh) { saved.push([o, o.material, o.visible]);
    if (o.isPoints || o.isSprite || (o.material && o.material.transparent && !lead.has(o) && !o.material.alphaTest)) o.visible = false;
    else o.material = lead.has(o) ? W.maskMats.white : W.maskMats.black; } });
  const bg = scene.background, fog = scene.fog, tm = renderer.toneMapping; scene.background = new THREE.Color('#000000'); scene.fog = null; renderer.toneMapping = THREE.NoToneMapping;
  W.sky.forEach((s) => { s.visible = false; });
  renderer.setRenderTarget(null); renderer.render(scene, camera);
  for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
  scene.background = bg; scene.fog = fog; renderer.toneMapping = tm;
  const c = W.lead; c.root.updateMatrixWorld(true);
  const px = (p) => { const q = p.clone().project(camera); return [+((q.x * 0.5 + 0.5) * 1080).toFixed(1), +((1 - (q.y * 0.5 + 0.5)) * 1920).toFixed(1)]; };
  const part = (obj, top, bot) => ({ c: px(obj.localToWorld(top.clone().lerp(bot, 0.5))), top: px(obj.localToWorld(top)), bottom: px(obj.localToWorld(bot)) });
  const d = c.dims || { arm: 1.85, leg: 2, torso: 2, head: 1.25 };
  const parts = { Head: part(c.neck, v3(0, d.head + 0.05, 0), v3(0, 0.05, 0)), Torso: part(c.torso, v3(0, d.torso, 0), v3(0, 0, 0)),
    'Left Arm': part(c.arms[0], v3(0, 0, 0), v3(0, -d.arm, 0)), 'Right Arm': part(c.arms[1], v3(0, 0, 0), v3(0, -d.arm, 0)),
    'Left Leg': part(c.legs[0], v3(0, 0, 0), v3(0, -d.leg, 0)), 'Right Leg': part(c.legs[1], v3(0, 0, 0), v3(0, -d.leg, 0)) };
  for (const k in parts) console.warn('MASKP ' + JSON.stringify([k, parts[k]]));
}

// ---- each frame ----
function renderAt(t) {
  const sh0 = shotAt(W.shots, t), def = W.shots.find((s) => s.name === sh0.name), set = def.set;
  applyEnv(ctx, ENVS[set]);
  const e = ENVS[set];
  W.seaM.u.uT.value = t; W.seaM.u.uTop.value.copy(e.top); W.seaM.u.uHor.value.copy(e.horizon); W.seaM.u.uFogC.value.copy(e.haze); W.seaM.u.uSun.value.copy(e.sunDir).normalize(); W.seaM.u.uSunC.value.copy(e.sunColor);
  W.seaM.u.uDim.value = set === 'night' ? 0.25 : set === 'sepia' ? 0.8 : 1;
  W.sky.forEach((s, i) => { s.visible = (set === 'gold' && i === 0) || (set === 'dusk' && i === 1) || (set === 'night' && i === 2); });
  { const h = HF[set] || HF.gold, u = W.hf.U; u.hfColour.value.set(h.colour); u.hfDensity.value = set === 'white' ? 0 : h.density; u.hfTop.value = h.top; u.hfFalloff.value = h.falloff; }
  if (W.pl) W.pl.set(PL[set]);
  palmTime(t);
  W.whiteSet.visible = set === 'white'; W.island.visible = set !== 'white'; W.seaM.visible = set !== 'white' && set !== 'sepia';
  W.tentG.canvasMat.emissiveIntensity = set === 'sepia' ? 0.55 : 0;
  W.tentLight.intensity = set === 'sepia' ? 260 : 0;
  // the bridge
  const ps = plankState(t); W.br.planks.forEach((p, i) => { p.visible = ps[i]; });
  W.lastPlankNail.visible = t < T.s2;
  // the tallies: eleven, the twelfth chalked in S6b
  W.tally11.visible = t < T.s6b + 0.3; W.tally12.visible = !W.tally11.visible;
  // the lead, the villagers
  poseVillagers(t, sh0);   // first: the lead's grab aims at where the alligator is this frame
  poseLead(t, sh0);
  poseVillagers(t, sh0);
  W.white.lead.root.visible = set === 'white';
  W.leadBoard.root.visible = sh0.name === 's7';
  // the blood: one frame of colour on the plank in the alligator's arms and the ground, then the ink
  W.blood.forEach((b) => { b.visible = t >= T.hit && t < T.ink + 0.2; b.scale.setScalar(smooth(T.hit, T.hit + 0.06, t) * b.userData.s); });
  { const pl = W.vplanks[0]; W.bloodPlank.visible = t >= T.hit && t < T.wake; W.bloodPlank.position.copy(pl.position).add(v3(0, 0.1, 0)); W.bloodPlank.rotation.copy(pl.rotation); }
  // the grave 42: open until he dies tonight, then it wears his hat
  W.cem.hats42.visible = t >= T.wake; W.cem.pit.visible = t < T.wake; W.cem.mound.visible = t >= T.wake;
  // night: the storeroom window, the fireflies, the moon
  const night = set === 'night';
  W.moonKey.intensity = night ? 0.9 : 0; W.storeLight.intensity = night ? 70 : 0; W.hornLight.intensity = sh0.name === 's10a' ? 6 : 0; W.storeWin.material.emissiveIntensity = night ? 2.4 : 0.05;
  W.fireflies.visible = night; W.fireflies.update(t);
  W.dust.visible = set === 'gold'; W.dust.update(t);
  // the inserts' own stage: the crowbar and the nail (night), his palms and the pocket (day)
  const ins = W.ins; ins.g.visible = ['s13b', 's23', 's24'].includes(sh0.name);
  ins.night.visible = sh0.name === 's13b'; ins.palms.visible = sh0.name === 's23'; ins.pocket.visible = sh0.name === 's24'; ins.light.intensity = sh0.name === 's13b' ? 40 : 0;
  { const u = clamp((t - T.s13b - 0.25) / 0.6); ins.bar.rotation.z = -0.25 - 0.9 * easeInOut(u); ins.nail.position.y = ins.nail0 + 0.9 * easeOut(u); ins.nail.visible = true;
    ins.nailStraight.visible = u < 0.4; ins.nailBent.visible = u >= 0.4; ins.nail.rotation.z = u * 0.5; }
  { const u = smooth(T.s24 + 0.2, T.s24 + 1.2, t); ins.hand2.position.y = ins.hand2y + u * 1.35; ins.hand2.rotation.x = -0.4 * u; }
  { const u = smooth(T.s23, T.s23 + 0.7, t); ins.palmL.rotation.z = Math.PI * (1 - u) * 0.0 + 0; ins.palmGrp.rotation.x = -0.6 + 0.6 * easeInOut(u); }
  // the splashes
  W.splashOn = t >= T.s13 - 0.1 && t < T.s15; if (W.splashOn) splashAt(t); W.splash.visible = W.splashOn;
  W.dropPlanks.forEach((p, i) => { const ev = W.drops[i], k = clamp((t - ev.t + 0.45) / 0.45); p.visible = t >= ev.t - 0.45 && t < ev.t + 1.6 && t < T.s15;
    p.position.copy(ev.from.clone().lerp(ev.p, k)); p.position.y = lerp(ev.from.y, ev.p.y, k * k) - (t > ev.t ? Math.min(0.3, (t - ev.t) * 0.4) : 0); p.rotation.set(k * 0.8, ev.yaw, k * 0.5); });
  W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  if (Q.get('dbgcam')) { const d = Q.get('dbgcam').split(',').map(Number); sh = { name: sh.name, pos: v3(d[0], d[1], d[2]), look: v3(d[3], d[4], d[5]), fov: d[6] || 60 }; }
  if (Q.get('noroof')) W.tentG.children[0].visible = false;
  if (BAKE) { ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.up.set(0, 1, 0); ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld(true);
    return { shot: sh.name, set, look: sh.look.clone() }; }
  if (MASK) { ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.up.set(0, 1, 0); ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld(true); maskPass(t); console.warn('MASKCAM ' + t + ' ' + sh.name + ' ' + [sh.pos, sh.look, W.lead.root.position].map((v) => v.toArray().map((x) => x.toFixed(1)).join(',')).join(' ') + ' asp ' + ctx.camera.aspect.toFixed(3)); ctx.cap.innerHTML = ''; return; }
  frame(ctx, t, sh, { steady: def.steady, shadowSpan: ['s8', 's11', 's13a', 's15', 's16', 's17'].includes(sh.name) ? 140 : 70, black: set === 'black' ? 1 : 0 });
  ctx.cap.style.transform = 'none'; ctx.cap.style.opacity = ctx.cap.innerHTML ? '1' : '0';
}

export async function setup() {
  const ff = new FontFace('GochiHand', 'url(/web/fonts/GochiHand-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
  ctx = await initStage('isle02', { look: 'pro', avatars: LEAD_AVATARS });
  await loadAlti(['neutral']);
  { const s = ctx.cap.style; s.fontFamily = 'GochiHand, sans-serif'; s.fontWeight = '400'; s.fontSize = '86px'; s.letterSpacing = '0px'; s.lineHeight = '1.0';
    s.webkitTextStroke = '0px'; s.textShadow = '0 0 14px rgba(0,0,0,0.85), 0 3px 4px rgba(0,0,0,0.9)'; s.top = '1330px'; s.textTransform = 'lowercase'; }
  timeline();
  const { scene } = ctx; W.scene = scene;
  // ---- ep1's island
  const isl = buildIsland(scene); W.island = isl.I.group; W.seaM = isl.sea; W.ground = isl.ground; W.at = isl.at;
  const rc = new THREE.Raycaster(), dn = v3(0, -1, 0);
  const meshG = (x, z) => { W.island.updateMatrixWorld(true); rc.set(v3(x, 200, z), dn); const h = rc.intersectObject(W.island, true)[0]; return h ? h.point.y : W.ground(x, z); };
  W.gm = meshG;
  const g = (p) => { p.y = W.ground(p.x, p.z); return p; };
  const aB = Math.PI / 2, aP = aB + 0.18;
  // ---- the plaza (ep1's places)
  const PZ = {}; W.plaza = PZ;
  PZ.c = g(W.at(0.52, aP)); PZ.dir = v3(Math.cos(aP), 0, Math.sin(aP)); PZ.side = v3(-PZ.dir.z, 0, PZ.dir.x);
  const yawOut = Math.atan2(PZ.dir.x, PZ.dir.z);
  // ---- the river: down the slope towards the beach (along PZ.dir) through the bridge's place; the island mesh lowered under it
  const BR = {}; W.BR = BR;
  BR.c0 = PZ.c.clone().addScaledVector(PZ.side, 3).addScaledVector(PZ.dir, 9); BR.bank = meshG(BR.c0.x, BR.c0.z);
  BR.ax = PZ.side.clone(); BR.dir = PZ.dir.clone();
  const rv = river(scene, { c: PZ.c.clone().addScaledVector(PZ.side, 3).addScaledVector(PZ.dir, 14), dir: PZ.dir, len: 50, width: 8, depth: 2.6, span: 34, groundM: meshG });
  W.river = rv;
  { const m = W.island.children[0], pa = m.geometry.attributes.position, d = new THREE.Vector3(), M = m.matrixWorld; m.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(M).invert();
    for (let i = 0; i < pa.count; i++) { d.fromBufferAttribute(pa, i).applyMatrix4(M); const dx = d.x - rv.c.x, dz = d.z - rv.c.z, s = dx * rv.side.x + dz * rv.side.z, l = dx * rv.dir.x + dz * rv.dir.z;
      if (Math.abs(s) < 34 / 2 - 4.5 && Math.abs(l) < 50 / 2 - 4.5) { d.y -= 6; d.applyMatrix4(inv); pa.setXYZ(i, d.x, d.y, d.z); } }
    pa.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
  W.gm = (x, z) => rv.ground(x, z) ?? meshG(x, z);
  BR.bankAt = (s, d = 0) => onG(BR.c0.clone().addScaledVector(BR.ax, s).addScaledVector(BR.dir, d));
  // the bridge over it: length along BR.ax, planks 0 (near end, -ax) .. 21; the deck ~0.7 above the banks
  W.br = bridge(); W.br.position.copy(BR.c0); W.br.position.y = BR.bank - 2.95; W.br.rotation.y = yawOut + Math.PI; scene.add(W.br); W.br.updateMatrixWorld(true);
  { const lx = W.br.localToWorld(v3(1, 0, 0)).sub(W.br.position).setY(0).normalize(); if (lx.dot(BR.ax) < 0) { W.br.rotation.y = yawOut; W.br.updateMatrixWorld(true); } }
  BR.deckY = W.br.position.y + 3.62 + 0.09;
  BR.deckAt = (s) => { const i = clamp(Math.round(s), 0, 21); const p = W.br.planks[i].getWorldPosition(v3()); p.y = BR.deckY; return p; };
  BR.kneel = BR.deckAt(2); BR.yawNear = Math.atan2(-BR.ax.x, -BR.ax.z); BR.yawFar = Math.atan2(BR.ax.x, BR.ax.z);
  BR.bankNear = BR.bankAt(-10.2, 1.5); BR.walkIn0 = BR.bankAt(-16, -4); BR.yawAcross = BR.yawFar; BR.twoShot = BR.bankAt(-10.5, -4.5);
  W.lastPlankNail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6), new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 0.8, roughness: 0.3 }));
  W.lastPlankNail.position.copy(BR.deckAt(0)).add(v3(0, 0.12, 0)).addScaledVector(BR.dir, 1.4); scene.add(W.lastPlankNail);
  // the tally post on the near bank, downstream side, facing the S1 camera (+dir)
  W.tallyPost = new THREE.Group(); { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 4.2, 10), new THREE.MeshStandardMaterial({ color: '#5e3f28', roughness: 0.9 })); p.position.y = 1.5; p.castShadow = p.receiveShadow = true; W.tallyPost.add(p); }
  W.tally11 = tallies(11, { w: 0.82, h: 0.8 }); W.tally12 = tallies(12, { w: 0.82, h: 0.8 });
  for (const tl of [W.tally11, W.tally12]) { tl.position.set(0, 3.05, 0.345); W.tallyPost.add(tl); }
  W.tallyPost.position.copy(BR.deckAt(0)).addScaledVector(BR.dir, 2.6).addScaledVector(BR.ax, -1.6); W.tallyPost.position.y = BR.deckY - 0.9; W.tallyPost.rotation.y = Math.atan2(BR.dir.x, BR.dir.z) - 0.35; scene.add(W.tallyPost); W.tallyPost.updateMatrixWorld(true);
  W.chalkHand = new THREE.Group(); { const h = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: '#c48a64', roughness: 0.7 })); W.chalkHand.add(h);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.9 })); ch.position.set(-0.12, -0.06, -0.1); W.chalkHand.add(ch); }
  W.chalkHand.rotation.y = W.tallyPost.rotation.y; scene.add(W.chalkHand);
  // the S1 camera: downstream, low over the near bank, the post in the right foreground
  BR.cam1 = BR.kneel.clone().addScaledVector(BR.dir, 8.4).addScaledVector(BR.ax, -2.4); BR.cam1.y = BR.deckY + 3.3;
  BR.cam6 = BR.c0.clone().addScaledVector(BR.dir, 14).addScaledVector(BR.ax, -3); BR.cam6.y = BR.deckY + 4;
  BR.cam13 = BR.c0.clone().addScaledVector(BR.ax, -21).addScaledVector(BR.dir, 7); BR.cam13.y = BR.deckY + 5.5;
  BR.cam22 = BR.bankNear.clone().addScaledVector(BR.dir, 7.5).addScaledVector(BR.ax, -3.5); BR.cam22.y += 3.6;
  BR.yawCam = 0;
  // ---- Brindle's weeds on the near bank upstream
  W.rolfP = BR.bankAt(-11.5, -8); W.rolfYaw = Math.atan2(BR.ax.x, BR.ax.z) + 0.4;
  W.rolfCam = W.rolfP.clone().addScaledVector(fwdOf(W.rolfYaw), 7.5).addScaledVector(rightOf(W.rolfYaw), 2.5).add(v3(0, 3.8, 0));
  W.weedFrom = W.rolfP.clone().addScaledVector(fwdOf(W.rolfYaw), 1.2).add(v3(0, 0.3, 0)); W.weedPile = W.rolfP.clone().addScaledVector(rightOf(W.rolfYaw), 3).add(v3(0, 0.4, 0));
  const weed = await loadProp('unit_icon_plt_weed', { height: 1.2 });
  W.weedFly = []; for (let i = 0; i < 4; i++) { const w = weed.clone(true); scene.add(w); W.weedFly.push(w); }
  for (let i = 0; i < 12; i++) { const w = weed.clone(true); const p = W.weedPile.clone().add(v3((hash(i) - 0.5) * 2.2, -0.5 + Math.floor(i / 5) * 0.7, (hash(i + 1) - 0.5) * 2.2)); w.position.copy(p); w.rotation.set(hash(i + 2) * 3, hash(i + 3) * 6, 0); scene.add(w); }
  for (let i = 0; i < 8; i++) { const w = weed.clone(true); w.position.copy(onG(W.rolfP.clone().addScaledVector(fwdOf(W.rolfYaw), 1.5 + hash(i + 7) * 3).addScaledVector(rightOf(W.rolfYaw), -2 + hash(i + 8) * 3))); scene.add(w); }
  // ---- the lead
  const faces = await loadFaces();
  W.lead = makeLead(faces); scene.add(W.lead.root); W.lead.root.userData.bakeTag = 'lead';
  W.hammer = clawHammer(); scene.add(W.hammer);
  W.carry = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 4.6), W.br.planks[0].material); W.carry.castShadow = true; scene.add(W.carry);
  W.nailHeld = bentNail(); W.nailHeld.scale.setScalar(2.6); scene.add(W.nailHeld);
  // ---- the villagers (local models)
  await loadVillagers(['rolf', 'rosie', 'flick', ...WRK]);
  const VU = 0.8 * 5.3;
  W.rolf = makeVillager('rolf', { unit: VU }); W.dot = makeVillager('rosie', { unit: VU }); W.flick = makeVillager('flick', { unit: VU });
  for (const k of WRK) W[k] = makeVillager(k, { unit: VU });
  for (const k of ['rolf', 'dot', 'flick', ...WRK]) { scene.add(W[k].root); W[k].root.userData.bakeTag = 'villager:' + k; }
  // ---- the noticeboard (108,000 now), the PA palm (ep1's places)
  PZ.board = g(PZ.c.clone().addScaledVector(PZ.side, 14).addScaledVector(PZ.dir, 4)); W.board = noticeboard('108,000'); W.board.position.copy(PZ.board); W.board.position.y = W.gm(PZ.board.x, PZ.board.z); W.board.rotation.y = yawOut - 0.35; scene.add(W.board);
  { const lf = leaf(0.9); W.board.add(lf); lf.position.set(-2.1, 3.65, 0.24); lf.rotation.z = 0.6;
    const st = tex(512, 64, (c, Wd, H) => { c.clearRect(0, 0, Wd, H); c.fillStyle = '#3a2a1a'; c.font = '30px Courier New'; c.fillText('98,000', 10, 42); c.fillText('103,000', 190, 42);
      c.strokeStyle = 'rgba(138,16,16,0.95)'; c.lineWidth = 4; c.beginPath(); c.moveTo(4, 32); c.lineTo(130, 32); c.moveTo(184, 32); c.lineTo(330, 32); c.stroke(); });
    const strk = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.24), new THREE.MeshStandardMaterial({ map: st, transparent: true, roughness: 0.85 })); strk.position.set(-0.17, 5.16, 0.2); W.board.add(strk); }
  PZ.board = W.board.position.clone();
  PZ.palm = g(PZ.c.clone().addScaledVector(PZ.side, -8).addScaledVector(PZ.dir, 2)); palms(scene, [{ x: PZ.palm.x, y: PZ.palm.y, z: PZ.palm.z, s: 1.25, ry: 0.3 }]);
  W.horn = paHorn(); PZ.horn = PZ.palm.clone().add(v3(0, 11, 0)).addScaledVector(PZ.dir, 0.9); W.horn.position.copy(PZ.horn); W.horn.rotation.y = yawOut - 0.4; W.horn.rotation.x = 0.25; scene.add(W.horn);
  PZ.hornCam = PZ.palm.clone().addScaledVector(PZ.dir, 9).addScaledVector(PZ.side, 3).add(v3(0, 4, 0)); PZ.hornCam2 = PZ.hornCam.clone().addScaledVector(PZ.dir, -2).add(v3(0, 1, 0));
  PZ.hornCamN = PZ.palm.clone().addScaledVector(PZ.dir, 7).addScaledVector(PZ.side, -2).add(v3(0, 2.5, 0));
  PZ.boardCam = PZ.board.clone().addScaledVector(v3(Math.sin(yawOut - 0.35), 0, Math.cos(yawOut - 0.35)), 9).add(v3(1.5, 6, 0)); PZ.boardCam2 = PZ.board.clone().addScaledVector(v3(Math.sin(yawOut - 0.35), 0, Math.cos(yawOut - 0.35)), 6.5).add(v3(0.6, 5.6, 0));
  W.leadBoard = makeLead(faces); scene.add(W.leadBoard.root); W.leadBoard.root.position.copy(onG(PZ.board.clone().addScaledVector(v3(Math.sin(yawOut - 0.35), 0, Math.cos(yawOut - 0.35)), 4.6).addScaledVector(v3(Math.cos(yawOut - 0.35), 0, -Math.sin(yawOut - 0.35)), 1.6))); W.leadBoard.root.rotation.y = yawOut - 0.35 + Math.PI;
  W.resTent = await loadProp('resident_service_tent', { height: VU * 2.4 }); W.resTent.position.copy(g(PZ.c.clone().addScaledVector(PZ.dir, -17))); W.resTent.rotation.y = yawOut; scene.add(W.resTent);
  // ---- his tent (ep1's place) and Dot's beside it
  W.tentG = tent({ cotX: 0, cotTop: 1.6 }); const tP = g(W.at(0.62, aP - 0.3));
  const deckFor = (p) => { let mx = -1e9; for (let i = -6; i <= 6; i++) for (let j = -7; j <= 7; j++) mx = Math.max(mx, W.gm(p.x + i, p.z + j)); p.y = mx + 0.05; return p; };
  deckFor(tP);
  const mkDeck = (p, yaw) => { const d = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 14), new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.9 })); d.position.copy(p).add(v3(0, -3.02, 0)); d.rotation.y = yaw; d.receiveShadow = d.castShadow = true; scene.add(d); return d; };
  W.tentYaw = yawOut + 0.4; W.tentG.position.copy(tP); W.tentG.rotation.y = W.tentYaw; mkDeck(tP, W.tentYaw); scene.add(W.tentG); W.tentG.updateMatrixWorld(true);
  W.tentLight = new THREE.PointLight('#e8dcb0', 0, 30, 1.2); W.tentLight.position.copy(W.tentG.localToWorld(v3(0, 6, 0))); scene.add(W.tentLight);
  W.dotTent = tent({ colour: '#f0c8d0' }); const dP = deckFor(tP.clone().addScaledVector(rightOf(W.tentYaw), -17).addScaledVector(fwdOf(W.tentYaw), 2)); W.dotTent.position.copy(dP); W.dotTent.rotation.y = W.tentYaw; mkDeck(dP, W.tentYaw); scene.add(W.dotTent); W.dotTent.updateMatrixWorld(true);
  if (W.dotTent.localToWorld(v3(0, 0, 1)).sub(dP).dot(BR.c0.clone().sub(dP)) < 0) { W.dotTent.rotation.y += Math.PI; W.dotTent.updateMatrixWorld(true); }
  W.dotFlap = W.dotTent.localToWorld(v3(0.4, 0, W.dotTent.dims.L / 2 + 0.6)); W.dotYaw = W.dotTent.rotation.y;
  { const L = W.dotTent.dims.L, hw = W.dotTent.dims.Wd / 2, Hh = W.dotTent.dims.Hh, f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute([-hw * 0.3, 0, 0, hw * 0.3, 0, 0, 0, Hh * 0.98, 0], 3)); f.computeVertexNormals();
    W.flapShut = new THREE.Mesh(f, W.dotTent.canvasMat); W.flapShut.position.copy(W.dotTent.localToWorld(v3(0, 0, L / 2 + 0.25))); W.flapShut.rotation.y = W.dotTent.rotation.y; scene.add(W.flapShut); }
  // ---- S8: across the river, the finished bridge in front, the tents beyond
  { W.dir8 = dP.clone().sub(BR.c0).setY(0).normalize(); const perp = v3(-W.dir8.z, 0, W.dir8.x); const toBoard = W.plaza.board.clone().sub(BR.c0); if (perp.dot(toBoard) > 0) perp.negate();
    W.cam8 = null; W.look8 = null; }
  // ---- the bush on the near bank (upstream of the bridge), facing the bridge
  { const B = {}; W.bush = B; B.p = BR.bankAt(-15.5, -6.5); B.yaw = Math.atan2(BR.ax.x, BR.ax.z) + 0.5;
    const bm = new THREE.MeshStandardMaterial({ color: '#2f6a2a', roughness: 0.85, flatShading: true });
    scatter(scene, bushGeo(), bm, [{ x: B.p.x, y: B.p.y + 1.2, z: B.p.z, s: 1.9, ry: 0.3 }, { x: B.p.x + 1.5, y: B.p.y + 0.8, z: B.p.z - 1.2, s: 1.4, ry: 1.1 }, { x: B.p.x - 1.4, y: B.p.y + 0.9, z: B.p.z + 0.6, s: 1.5, ry: 2.1 }]);
    B.toCam = fwdOf(B.yaw); B.hide = onG(B.p.clone().addScaledVector(B.toCam, 0.9)); B.out = onG(B.p.clone().addScaledVector(B.toCam, 3.2));
    B.cam = B.hide.clone().addScaledVector(B.toCam, 7.5).add(v3(0, 2.6, 0)); }
  { const h = W.bush.hide, d = h.clone().sub(W.dotFlap).setY(0).normalize(), pr = v3(-d.z, 0, d.x); W.dir8 = d.clone().negate();
    W.cam8 = h.clone().addScaledVector(d, 5.5).addScaledVector(pr, 1.6); W.cam8.y = h.y + 3.4; W.look8 = W.dotFlap.clone().add(v3(0, 2.4, 0)).addScaledVector(pr, 1.5); }
  // ---- the hill and the cemetery (ep1's), the storeroom at the top of the path
  { const H = {}; W.hill = H; const aH = aB - 0.05;
    H.gravesC = g(W.at(0.16, aH)); H.fwd = v3(-Math.cos(aH), 0, -Math.sin(aH)); H.side = v3(-H.fwd.z, 0, H.fwd.x);
    W.cem = cemetery({ ground: W.ground, origin: H.gravesC, hat: strawHat }); W.cem.position.copy(H.gravesC); W.cem.rotation.y = Math.atan2(-H.fwd.x, -H.fwd.z); scene.add(W.cem); W.cem.updateMatrixWorld(true);
    W.cem.markers.forEach((m) => { if (!m) return; const wp = m.getWorldPosition(v3()); m.position.y += W.ground(wp.x, wp.z) - wp.y; });
    { const wp = W.cem.pit.getWorldPosition(v3()); W.cem.pit.position.y += W.ground(wp.x, wp.z) - wp.y + 0.03; }
    W.cem.updateMatrixWorld(true);
    { const h = strawHat(); h.scale.setScalar(0.82); h.position.set(0, 2.1 - 0.42, 0.02); h.rotation.set(0.1, 0.3, 0.05); W.cem.markers[42].add(h); W.cem.hats42 = h;
      const mound = new THREE.Mesh(bushGeo(), new THREE.MeshStandardMaterial({ color: '#5a3f28', roughness: 1, flatShading: true })); mound.scale.set(1.0, 0.35, 1.6); mound.position.copy(W.cem.pit.position).add(v3(0, 0.1, 0)); W.cem.add(mound); W.cem.mound = mound; }
    const m41 = W.cem.markers[41].getWorldPosition(v3());
    H.stand1 = m41.clone().addScaledVector(H.fwd, -4.2).addScaledVector(H.side, 1.2); H.stand0 = H.stand1.clone().addScaledVector(H.fwd, -4);
    H.pathB = H.stand0.clone().addScaledVector(H.fwd, -1.7).addScaledVector(H.side, 5); H.pathA = H.pathB.clone().addScaledVector(H.fwd, -11).addScaledVector(H.side, 9);
    // the path runs on up past the graves' side to the storeroom
    const pdir = H.pathB.clone().sub(H.pathA).setY(0).normalize();
    H.store = onG(H.gravesC.clone().addScaledVector(H.side, 19).addScaledVector(H.fwd, 4));
    W.store = storeroom(); W.store.position.copy(H.store); W.store.rotation.y = Math.atan2(-pdir.x, -pdir.z) + 0.6; scene.add(W.store); W.store.updateMatrixWorld(true);
    W.hornLight = new THREE.PointLight('#a8c0ff', 0, 16, 1.4); W.hornLight.position.copy(PZ.horn).addScaledVector(PZ.dir, 2.2).add(v3(0, -0.6, 0)); scene.add(W.hornLight);
    W.storeWin = W.store.win; W.storeLight = new THREE.PointLight('#ffb468', 0, 30, 1.5); W.storeLight.position.copy(W.store.localToWorld(v3(0, 3.2, 3.4))); scene.add(W.storeLight);
    H.flickA = onG(H.pathB.clone().addScaledVector(H.side, -2.5)); H.flickB = onG(H.pathA.clone().addScaledVector(H.side, -2.5).lerp(H.pathB, 0.25));
    H.cam15 = H.pathA.clone().addScaledVector(pdir, -12).addScaledVector(rightOf(yawTo(H.pathA, H.pathB)), 4); H.cam15.y = W.gm(H.cam15.x, H.cam15.z) + 5.5;
    H.look15 = H.pathA.clone().lerp(H.pathB, 0.75).add(v3(0, 2.5, 0));
    const trunkM = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.9 }), leafM = new THREE.MeshStandardMaterial({ color: '#16301e', roughness: 0.9, flatShading: true });
    const tl = [], ll = []; for (let i = 0; i < 16; i++) { const p = H.gravesC.clone().addScaledVector(H.fwd, 18 + hash(i + 200) * 10).addScaledVector(H.side, (i - 7.5) * 4.2); p.y = W.ground(p.x, p.z);
      if (p.distanceTo(H.store) < 9) continue; tl.push({ x: p.x, y: p.y + 6, z: p.z, s: 1 }); ll.push({ x: p.x, y: p.y + 13 + hash(i) * 3, z: p.z, s: 3.6 + hash(i + 1) * 1.5, ry: hash(i + 2) * 6 }); }
    scatter(scene, new THREE.CylinderGeometry(0.5, 0.8, 12, 8), trunkM, tl); scatter(scene, bushGeo(), leafM, ll);
    W.cart = await loadProp('ftr_handcart', { height: VU * 0.75 }); scene.add(W.cart); W.cartYaw0 = 0;
    W.cartPlanks = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 4.2), W.br.planks[0].material); p.position.set((i % 3 - 1) * 0.66, VU * 0.55 + Math.floor(i / 3) * 0.2, 0); p.rotation.y = (hash(i) - 0.5) * 0.1; p.castShadow = true; W.cartPlanks.add(p); }
    W.cart.add(W.cartPlanks);
    W.net = await loadProp('flick_net', { height: VU * 0.9 }); scene.add(W.net);
    W.jar = fireflyJar(); scene.add(W.jar); }
  // ---- the night crew: where they come from (beside the tents), where they work, the alligator's route past the bush
  { const st = {}; W.stations = st; const sy = (p, q) => yawTo(p, q);
    const near = (s, d) => BR.bankAt(s, d), mid = BR.c0;
    const put = (k, p, tool, carry) => { st[k] = { p, yaw: sy(p, mid), tool, carry }; };
    put('alli', near(-9.6, 2.6), 'none'); put('apollo', near(9.6, 2.4), 'bar'); put('keaton', near(9.4, -2.6), 'bar'); put('rolf', near(-9.5, -2.6), 'bar');
    put('buzz', near(-12.0, 4.5), 'sledge'); put('del', near(10.8, 5.0), 'none'); put('drago', near(-14.0, 7.6), 'none');
    W.fileFrom = {}; WRK.forEach((k, i) => { W.fileFrom[k] = onG(tP.clone().lerp(dP, i / 5).addScaledVector(fwdOf(W.tentYaw), -(11 + (i % 2) * 2))); });
    // the eagle's palm on his way
    { const a = W.fileFrom.keaton, b = st.keaton.p, hit = onG(a.clone().lerp(b, 0.22)); const pr = rightOf(yawTo(a, b)); const palmAt = hit.clone().addScaledVector(fwdOf(yawTo(a, b)), 1.1);
      palms(scene, [{ x: palmAt.x, y: palmAt.y, z: palmAt.z, s: 1.0, ry: 1.2 }]); W.palmBump = { u: 0.22, hit, round: onG(hit.clone().addScaledVector(pr, 2.4)) }; W.palmAt = palmAt; }
    W.cam11 = W.bush.hide.clone().addScaledVector(W.bush.toCam, 2.4).add(v3(0, 2.2, 0)); W.look11 = W.fileFrom.alli.clone().lerp(BR.c0, 0.45).add(v3(0, 2.5, 0));
    { const a = W.fileFrom.keaton.clone().lerp(st.keaton.p, 0.35), r = rightOf(yawTo(W.fileFrom.keaton, st.keaton.p)); W.file12a = a.clone().addScaledVector(r, -13).add(v3(0, 5.0, 0)); W.file12b = W.file12a.clone().addScaledVector(fwdOf(yawTo(W.fileFrom.keaton, st.keaton.p)), 5); }
    // S16: the alligator walks from the bridge past the bush with a plank; the eagle with the hammer behind it
    W.alliRoute = [near(-9.6, 2.6), onG(W.bush.out.clone().addScaledVector(rightOf(W.bush.yaw), -3.0).addScaledVector(W.bush.toCam, 1.4))];
    W.buzzP = onG(W.alliRoute[1].clone().addScaledVector(rightOf(W.bush.yaw), 3.6).addScaledVector(W.bush.toCam, 2.6)); W.buzzYaw = yawTo(W.buzzP, W.alliRoute[1]);
    const mid16 = W.alliRoute[1].clone().lerp(W.bush.out, 0.5);
    W.dir16 = rightOf(W.bush.yaw).clone().multiplyScalar(-0.3).add(W.bush.toCam).setY(0).normalize();
    W.cam16 = mid16.clone().addScaledVector(W.dir16, 17).add(v3(0, 4.6, 0)); W.look16 = mid16.clone().add(v3(0, 2.4, 0));
    W.hitDir = v3(1, 0, 0); }
  // the tools and the torches
  W.tools = []; W.toolOf = {};
  for (const k of ['apollo', 'keaton', 'rolf']) { const b = crowbar(); scene.add(b); W.tools.push(b); W.toolOf[k] = b; }
  W.sledge = sledge(); scene.add(W.sledge); W.tools.push(W.sledge);
  W.torches = [0, 1].map(() => { const f = new THREE.Group(); const l = new THREE.PointLight('#ff9a40', 0, 30, 1.6); f.add(l); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffcc70', toneMapped: false })); f.add(fl);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.6, 6), new THREE.MeshStandardMaterial({ color: '#4a3220' })); st.position.y = -0.9; f.add(st); scene.add(f); return f; });
  W.vplanks = [0, 1].map(() => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 4.4), W.br.planks[0].material); p.castShadow = true; scene.add(p); return p; });
  // the planks that slip into the river (the splashes)
  W.drops = [[T.s13 + 0.5, -2], [T.s13 + 1.0, 3], [T.s14 + 0.35, -4]].map(([tt, s], i) => { const p = BR.c0.clone().addScaledVector(BR.ax, s).addScaledVector(BR.dir, 2.6 + i); p.y = W.river.ground(p.x, p.z) ?? BR.bank - 2; p.y = Math.max(p.y, W.river.waterAt(p));
    const from = BR.deckAt(11 + s); return { t: tt, p, from, yaw: Math.atan2(BR.ax.x, BR.ax.z) + 0.3 * i }; });
  W.dropPlanks = W.drops.map(() => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 4.4), W.br.planks[0].material); p.castShadow = true; scene.add(p); return p; });
  W.splash = splashPts(scene);
  // the blood
  W.blood = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 12), new THREE.MeshBasicMaterial({ color: '#d0101a', side: THREE.DoubleSide })); const a = hash(i + 90) * 6.28, r = 0.4 + hash(i + 91) * 1.8;
    const c0 = W.alliRoute[1].clone().addScaledVector(W.bush.toCam, -1.0); m.position.copy(onG(c0.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)))).add(v3(0, 0.05, 0)); m.rotation.x = -Math.PI / 2; m.userData.s = 0.3 + hash(i + 92) * 0.6; scene.add(m); W.blood.push(m); }
  W.bloodPlank = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 2.0), new THREE.MeshBasicMaterial({ color: '#d0101a', side: THREE.DoubleSide, transparent: true, map: tex(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(w * (0.2 + hash(i) * 0.6), h * (0.1 + hash(i + 5) * 0.8), 6 + hash(i + 2) * 26, 4 + hash(i + 3) * 18, hash(i) * 3, 0, 7); c.fill(); } }) }));
  W.bloodPlank.geometry.rotateX(-Math.PI / 2); scene.add(W.bloodPlank);
  // ---- the inserts' stage (far from everything): the crowbar on a plank, his palms, the pocket
  W.ins = insertStage(scene);
  // ---- the emoji insert: a head on white (ep1's)
  { const wg = new THREE.Group(); wg.position.set(0, 600, 0); scene.add(wg); W.whiteSet = wg;
    const wall = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, toneMapped: false, fog: false })); wg.add(wall);
    const L2 = makeLead(faces); L2.setFlicky('emoji'); L2.root.position.set(0, -4.6, 0); wg.add(L2.root); const k = new THREE.DirectionalLight('#ffffff', 2.2); k.position.set(3, 6, 10); wg.add(k); wg.add(k.target);
    W.white = { lead: L2, head: v3(0, 600 - 4.6 + 4.65, 0) }; }
  // ---- palms round the plaza (ep1's list), kept off the river, the bridge, the tents and the paths
  { const pl = [];
    for (let i = 0; i < 26; i++) { const a = aB - 0.7 + i * 0.056, u = 0.8 + hash(i) * 0.06; const p = W.at(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 1.0 + hash(i + 3) * 0.5, ry: hash(i + 5) * 6 }); }
    for (let i = 0; i < 18; i++) { const a = hash(i + 40) * Math.PI * 2, u = 0.35 + hash(i + 41) * 0.4; const p = W.at(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 1.1 + hash(i + 42) * 0.4, ry: hash(i + 43) * 6 }); }
    const keep = [[PZ.c, 22], [PZ.board, 8], [tP, 11], [dP, 11], [BR.c0, 16], [W.bush.p, 6], [W.store.position, 10], [W.rolfP, 8]];
    const offRiver = (p) => { const dx = p.x - rv.c.x, dz = p.z - rv.c.z; return Math.abs(dx * rv.side.x + dz * rv.side.z) > 9 || Math.abs(dx * rv.dir.x + dz * rv.dir.z) > 27; };
    palms(scene, pl.filter((p) => offRiver(p) && keep.every(([c, r]) => Math.hypot(p.x - c.x, p.z - c.z) > r)).map((p) => ({ ...p, y: W.gm(p.x, p.z) }))); }
  // ---- lights
  W.moonKey = new THREE.DirectionalLight('#9fb6ff', 0); W.moonKey.position.set(-200, 300, -100); scene.add(W.moonKey);
  W.fireflies = sparkles(scene, { count: 160, pointSize: 0.3, size: 40, height: 10, centre: W.bush.p.clone().add(v3(0, 4, 0)), color: '#d8ff90' });
  W.dust = dust(scene, { count: 700, size: 40, height: 14, centre: BR.c0.clone().add(v3(0, 5, 0)), color: '#fff0c8' });
  const plate = async (name, fb) => { for (const u of [`/web/assets/ponlai/${name}.jpg`, `/web/assets/ponlai/${fb}.jpg`]) { const r = await fetch(u, { method: 'HEAD' }); if (r.ok) return loadPlate(u); } return null; };
  const ring = async (pre, fbs, pitch) => { const ps = []; for (let i = 0; i < 6; i++) { const tx = await plate(`${pre}${i}`, fbs[i % fbs.length]); if (tx) ps.push({ tex: tx, yaw: -i * 60, pitch, fov: 54, aspect: 16 / 9, gain: 1 }); } return ps; };
  W.sky = [seaSky(scene, await ring('isle_day', ['fight_sky0', 'fight_sky1', 'fight_sky2', 'fight_sky3', 'fight_sky4', 'fight_sky5'], 8), { gain: 1.0, sea: '#2d649e', sky: '#5a86c8' }),
    seaSky(scene, await ring('isle_dusk', ['heart_dusk'], 8), { gain: 1.0, sea: '#3a3a5a', sky: '#e08a68' }),
    seaSky(scene, await ring('isle_night', ['rule_n0', 'rule_n1', 'rule_n2', 'rule_s0'], 10), { gain: 0.9, twinkle: 0.5, sea: '#05080f', sky: '#0c1426' })];
  if (ctx.sky && ctx.sky.mesh) ctx.sky.mesh.visible = false;
  W.hf = heightFog(scene, HF.gold);
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
    vFogDepth = - mvPosition.z;
    vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
  #endif`;
  W.pl = installPonlai(ctx, { ...PL.gold, highlight: 4, localTone: { hinge: 0.18, high: 0.22, low: 0.14, width: 90 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.99, 0.97], shadows: { tint: [-0.004, 0.0, 0.012], sat: 1.04 }, mids: { tint: [0.006, 0.002, -0.004], sat: 1.05 }, highs: { tint: [0.01, 0.004, -0.008], sat: 1.0 }, contrast: 0.08 } });
  W.hf.hookAll?.();
  // camera clearance: pull a static camera in toward its subject until nothing (palms, tents, the hill) sits between them
  { const rc = new THREE.Raycaster(), skip = (o) => { for (let q = o; q; q = q.parent) if (q.userData && /^(lead|villager)/.test(q.userData.bakeTag || '')) return true; return false; };
    scene.updateMatrixWorld(true);
    W.clearCam = (cam, tgt) => { const d = cam.clone().sub(tgt), L = d.length(); d.normalize(); rc.set(tgt, d); rc.far = L;
      const h = rc.intersectObjects(scene.children, true).find((x) => x.object.isMesh && x.object.visible && !(x.object.material && x.object.material.transparent) && !skip(x.object) && x.distance > 1.2);
      if (h) console.warn('CLEAR moved ' + (L - h.distance + 0.8).toFixed(1));
      return h ? tgt.clone().addScaledVector(d, h.distance - 0.8) : cam; };
    W.cam8 = W.clearCam(W.cam8, W.look8);
    { const f = fileAt(lerp(T.s11, T.s12, 0.6)), w = fileAt(T.s13).sub(fileAt(T.s11)).setY(0).normalize(), pr = v3(-w.z, 0, w.x).multiplyScalar(+(Q.get('s11side') || 1)), c = f.clone().addScaledVector(pr, 12).addScaledVector(w, 4);
      c.y = W.gm(c.x, c.z) + 6.5; W.look11 = f.clone().add(v3(0, 2.0, 0)); W.cam11 = W.clearCam(c, W.look11);
      const g = fileAt(lerp(T.s12, T.s13, 0.5)).add(v3(0, 2.2, 0)), a = g.clone().addScaledVector(pr, -12).addScaledVector(w, -3); a.y = Math.max(a.y, W.gm(a.x, a.z) + 4.5);
      W.file12a = W.clearCam(a, g); W.file12b = W.clearCam(a.clone().addScaledVector(w, 5), g.clone().addScaledVector(w, 3)); } }
  W.shots = shots();
  if (Q.get('clipcheck')) {   // walk the night and log bodies closer than they should be (villager/villager, villager/tent, villager/palm)
    const tents = [[W.tentG.position, 7.6], [W.dotTent.position, 7.6], [W.store.position, 5]], out = [];
    for (let t = T.s9; t < T.wake; t += 0.1) { const sh = shotAt(W.shots, t); poseLead(t, sh); poseVillagers(t, sh);
      const vs = [...WRK, 'rolf', 'flick'].filter((k) => W[k].root.visible).map((k) => [k, W[k].root.position]); if (t >= T.s16) vs.push(['lead', W.lead.root.position]);
      for (let i = 0; i < vs.length; i++) { for (let j = i + 1; j < vs.length; j++) { const d = Math.hypot(vs[i][1].x - vs[j][1].x, vs[i][1].z - vs[j][1].z); if (d < 1.6) out.push(t.toFixed(1) + ' ' + vs[i][0] + '/' + vs[j][0] + ' ' + d.toFixed(2)); }
        for (const [c, r] of tents) { const d = Math.hypot(vs[i][1].x - c.x, vs[i][1].z - c.z); if (d < r) out.push(t.toFixed(1) + ' ' + vs[i][0] + '/tent ' + d.toFixed(2)); } } }
    const u = {}; out.forEach((x) => { const [t, k, d] = x.split(' '); if (!u[k] || +d < u[k][1]) u[k] = [t, +d]; }); console.warn('CLIP ' + out.length + ' ' + Object.entries(u).map(([k, [t, d]]) => k + '@' + t + '=' + d).join(' ')); }
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(2)]))));
  { const f = (v) => v.toArray().map((x) => +x.toFixed(1)).join(',');
    console.warn('POS br ' + f(BR.c0) + ' ax ' + f(BR.ax) + ' dir ' + f(BR.dir) + ' deckY ' + BR.deckY.toFixed(2) + ' tent ' + f(W.tentG.position) + ' dotTent ' + f(W.dotTent.position) + ' bush ' + f(W.bush.p) + ' board ' + f(W.plaza.board)
      + ' rolf ' + f(W.rolfP) + ' cam8 ' + f(W.cam8) + ' cam15 ' + f(W.hill.cam15) + ' pathA ' + f(W.hill.pathA) + ' pathB ' + f(W.hill.pathB) + ' store ' + f(W.hill.store) + ' graves ' + f(W.hill.gravesC) + ' tally ' + f(W.tallyPost.position) + ' kneel ' + f(BR.kneel) + ' walkIn0 ' + f(BR.walkIn0) + ' bankNear ' + f(BR.bankNear)); console.warn('POS2 dotFlap ' + f(W.dotFlap) + ' look8 ' + f(W.look8) + ' file11 ' + f(fileAt(lerp(T.s11, T.s12, 0.6))) + ' hide ' + f(W.bush.hide) + ' tentF ' + f(W.dotTent.localToWorld(v3(0, 0, 3)))); }
  window.__isle02 = { W, THREE, ctx, T };
  if (BAKE) window.__bake = (fps) => bakeEpisode({ scene, camera: ctx.camera, fps, dur: ctx.dur, renderAt, caches: bakeCaches(),
    extra: () => ({ T: Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number')), captions: ctx.TL.captions, lines: ctx.TL.lines }) });
  return expose(ctx, renderAt, 2, T);
}

// ---- a bent nail (a hook) and a straight one ----
function bentNail(straight = false) {
  const m = new THREE.MeshStandardMaterial({ color: '#b8bcc2', metalness: 0.85, roughness: 0.3 });
  const pts = straight ? [v3(0, 0, 0), v3(0, 0.6, 0)] : [v3(0, 0, 0), v3(0, 0.32, 0), v3(0.06, 0.45, 0), v3(0.2, 0.5, 0), v3(0.3, 0.42, 0)];
  const g = new THREE.Group(); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.022, 6), m); g.add(tube);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), m); head.position.copy(pts[pts.length - 1]); if (straight) head.position.y = 0.6; g.add(head);
  g.traverse((x) => { if (x.isMesh) x.castShadow = true; }); return g;
}
// ---- the storeroom on the hill: a small plank hut, one lit window ----
function storeroom() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.9 }), roofM = new THREE.MeshStandardMaterial({ color: '#3a2a22', roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 6), wood); body.position.y = 3; body.castShadow = body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 4), roofM); roof.position.y = 7.5; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.8); roof.castShadow = true; g.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshStandardMaterial({ color: '#ffcf80', emissive: '#ffb050', emissiveIntensity: 2.4, roughness: 0.6 })); win.position.set(1.6, 3.6, 3.02); g.add(win);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshStandardMaterial({ color: '#2a1c14', roughness: 0.9 })); door.position.set(-1.6, 1.6, 3.02); g.add(door);
  g.win = win; return g;
}
// ---- the inserts' stage: a plank with a crowbar prying a nail (night), his two palms with splinters, the pocket and the nail ----
function insertStage(scene) {
  const g = new THREE.Group(); g.position.set(0, 600, 320); scene.add(g);
  const wood = new THREE.MeshStandardMaterial({ color: '#b08a60', roughness: 0.85 });
  const night = new THREE.Group(); g.add(night);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, 1.6), wood); pl.receiveShadow = true; night.add(pl);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), new THREE.MeshBasicMaterial({ color: '#020306', side: THREE.BackSide, fog: false })); night.add(dome);
  const under = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 4), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 1 })); under.position.y = -0.4; night.add(under);
  const bar = crowbar(); bar.scale.setScalar(0.9); const barP = new THREE.Group(); barP.position.set(0.25, 0.2, 0); barP.add(bar); bar.position.set(-0.2, -2.1, 0); bar.rotation.z = 0; night.add(barP);
  const nail = new THREE.Group(), ns = bentNail(true), nb = bentNail(false); nail.add(ns); nail.add(nb); nail.position.set(0, -0.1, 0); night.add(nail);
  const light = new THREE.PointLight('#ff9a40', 0, 14, 1.6); light.position.set(-1.5, 2.2, 1.6); g.add(light);
  // the palms: two skin blocks palm up, splinters drawn on the palm faces
  const palms = new THREE.Group(); g.add(palms); const palmGrp = new THREE.Group(); palms.add(palmGrp);
  const skin = tex(256, 256, (c, w, h) => { c.fillStyle = '#c48a64'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { const x = 30 + hash(i) * 190, y = 30 + hash(i + 3) * 190, a = hash(i + 6) * 3, L = 18 + hash(i + 9) * 40;
      c.strokeStyle = 'rgba(150,40,30,0.55)'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
      c.strokeStyle = '#7a5530'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * 0.85, y + Math.sin(a) * L * 0.85); c.stroke(); } });
  const sk = new THREE.MeshStandardMaterial({ color: '#c48a64', roughness: 0.7 }), face = new THREE.MeshStandardMaterial({ map: skin, roughness: 0.65 });
  const palmL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 1.2), [sk, sk, face, sk, sk, sk]); palmL.position.set(-0.62, 0, 0); palmGrp.add(palmL);
  const palmR = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 1.2), [sk, sk, face, sk, sk, sk]); palmR.position.set(0.62, 0, 0); palmGrp.add(palmR);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 2.6), new THREE.MeshStandardMaterial({ color: '#c48a64', roughness: 0.7 })); arm.position.set(s * 0.62, -0.25, 1.9); palmGrp.add(arm); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2.2; palms.add(ground);
  // the pocket: frayed denim, the hand coming out of it with the nail
  const pocket = new THREE.Group(); g.add(pocket); pocket.position.set(14, 0, 0);
  const denim = tex(256, 256, (c, w, h) => { c.fillStyle = '#4a6a92'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '220,230,240' : '20,30,50'},0.12)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 3, 1); }
    c.strokeStyle = '#d8a050'; c.setLineDash([8, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(40, 70); c.quadraticCurveTo(128, 110, 216, 70); c.stroke(); });
  const leg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 1.4), new THREE.MeshStandardMaterial({ map: denim, roughness: 0.9 })); leg.position.y = -1.0; pocket.add(leg);
  const hand2 = new THREE.Group(); const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.36), sk); hand2.add(hb); { const fa = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.6, 0.34), sk); fa.position.y = -1.05; hand2.add(fa); } const n2 = bentNail(false); n2.scale.setScalar(1.6); n2.position.set(0.05, 0.25, 0.25); n2.rotation.z = -0.3; hand2.add(n2);
  hand2.position.set(0, -0.6, 0.75); pocket.add(hand2);
  { const pk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.22), new THREE.MeshStandardMaterial({ map: denim, roughness: 0.9 })); pk.position.set(0, -0.65, 0.92); pocket.add(pk);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2.7; pocket.add(gnd); }
  const at = (o, x, y, z) => o.localToWorld(v3(x, y, z));
  g.updateMatrixWorld(true);
  return { g, night, palms, pocket, light, bar: barP, nail, nail0: nail.position.y, nailStraight: ns, nailBent: nb, palmL, palmGrp, hand2, hand2y: hand2.position.y,
    nailCam: at(g, 0.9, 1.6, 3.4), nailLook: at(g, 0.1, 0.25, 0), palmCam: at(g, 0, 5.0, 3.4), palmLook: at(g, 0, 0.1, 0.3), pocketCam: at(pocket, 0.7, 2.9, 5.6), pocketLook: at(pocket, 0, 0.1, 0.7) };
}
