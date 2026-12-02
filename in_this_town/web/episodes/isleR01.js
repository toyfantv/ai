// ISLE-R01 "I Won a One-Way Ticket to Paradise" (The Island That Keeps Me, the reboot, ep 1 of 6; crash-sandbox
// stories/scripts/ISLE-R01_i_won_a_one_way_ticket_to_paradise.md + ISLE-R00_series_bible.md). Kai's first day: the seaplane, the
// dock, the hat, the house next to Milo, the noticeboard, Noa at the point at sunset, lights out at eight, the old hat with a K.
// The shared world, cast, staff, props and light: engine/isler.js (every later episode builds on it). Shot list S1-S24 timed
// off the TTS timeline (episodes/isleR01_one_way_ticket.json). 9:16. ?bake=1: the Blender bake (tools/blender/three_specs/isleR01.py).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3 } from '../engine/core.js';
import { initStage, shotAt, frame, expose } from '../engine/stage.js';
import { loadVillagers, walkBetween, talkEnvelope } from '../engine/acnh.js';
import { bakeEpisode } from '../engine/blendbake.js';
import { buildWorld, installLook, applySet, deClip, makeKai, makeTrend, makeStaff, castAvatars, loadFaces, rest, walk, sit, kneel, head, hand, aimArm,
  vLook, fwdOf, rightOf, yawTo, seaplane, ticketR, bag, coconut, hatProp, noticeboardR, lei, hash, VU } from '../engine/isler.js';

let ctx;
const W = {};
const Q = new URLSearchParams(location.search);
const BAKE = Q.get('bake') === '1';
const ISL = ['egirl', 'emo', 'kawaii', 'tech'];
const STAFF = { horse: 'buck', ostrich: 'julia', eagle: 'apollo', tiger: 'rolf', eagle2: 'keaton' };

// ---- the timeline ----
let T = {};
function timeline() {
  const L = (i) => ctx.TL.lines[i], s = (i) => L(i).start - 0.1;
  T = { l: (i) => L(i).start, e: (i) => L(i).end };
  Object.assign(T, { s2: s(1), s3: s(2), s4: s(3), s5: s(4), s6: s(5), s7: s(6) });
  T.s8 = T.e(6) + 0.15; T.chime = L(7).start - 1.62; T.s9 = s(8); T.s10 = s(9); T.s11 = s(10); T.s12 = s(11); T.s13 = s(12); T.drop = L(12).start - 0.05;
  T.s14 = s(13); T.s15 = s(14); T.s16 = s(15); T.s17 = s(16); T.s18 = T.e(16) + 0.15; T.chime2 = T.e(16) + 0.2; T.tap = L(17).end + 0.05; T.s19 = s(18);
  T.s20 = s(19); T.s21 = s(20); T.s22 = T.e(20) + 0.25; T.s23 = T.s22 + 1.45; T.s24 = T.s23 + 1.25; T.end = ctx.dur;
}

// ---- helpers ----
const cam = (pos, look, fov) => ({ pos, look, fov });
const up = (p, y) => p.clone().add(v3(0, y, 0));
const G = (x, z) => W.R.gm(x, z);
const onG = (p, dy = 0) => { p.y = G(p.x, p.z) + dy; return p; };
const vHead = (v) => { const h = v.model.getObjectByName('Head') || v.model; v.root.updateMatrixWorld(true); return h.getWorldPosition(v3()); };
const wrist = (v, side = 'R') => { const w = v.model.getObjectByName('Wrist_' + side); v.root.updateMatrixWorld(true); return w ? w.getWorldPosition(v3()) : v.root.position.clone().add(v3(0, v.height * 0.45, 0)); };
// an avatar walking a->b between t0 and t1 (eased ends)
function walkTo(c, t, t0, t1, a, b, o = {}) {
  const u = clamp((t - t0) / Math.max(1e-3, t1 - t0)), e = o.ease === false ? u : easeInOut(u), p = a.clone().lerp(b, e); onG(p, o.dy ?? 0);
  c.root.position.copy(p); c.root.rotation.y = o.yaw ?? yawTo(a, b) + (o.back ? Math.PI : 0);
  if (u > 0 && u < 1) walk(c, (t - t0) * (o.rate ?? 7.5), (o.amp ?? 0.5) * Math.min(1, u * 8, (1 - u) * 8));
  return u;
}
const kaiFace = (t, expr = 'smirk') => W.kai.face(expr, t);

// ---- the cast each frame ----
function poseKai(t, sh) {
  const c = W.kai, PL = W.plane, D = W.R.P.dock, PZ = W.R.P.plaza, K = W.R.P.kai; rest(c); kaiFace(t);
  c.hat.visible = t >= W.hatOn; W.hatCarry.visible = false; W.lei.visible = false; W.bag.visible = false; W.ticket.visible = false;
  const holdTicket = () => { W.ticket.visible = true; };
  if (t < T.s4) {                                                                 // in the plane: the back bench, by the left window, the ticket on the glass
    PL.updateMatrixWorld(true); c.root.position.copy(PL.localToWorld(PL.seatKai.clone().add(v3(-0.8, 0, 0)))); c.root.rotation.y = PL.rotation.y; sit(c, { hip: 0.42 });
    c.neck.rotation.y = 0.75;
    const tp = PL.localToWorld(PL.windowKai.clone().add(v3(-0.32, -0.55, t >= T.s2 ? 1.1 : 1.35)));
    W.ticket.visible = true; W.ticket.position.copy(tp); W.ticket.rotation.set(0, PL.rotation.y + Math.PI / 2, 0);
    c.arms[0].rotation.set(-0.9, 0, -0.2);
    if (t >= T.s3) { c.neck.rotation.y = 0.15; c.neck.rotation.x = -0.05; kaiFace(t, 'smirk'); aimArm(c, 0, tp, 0.0); c.arms[0].rotation.set(-0.5, 0, 0.1); W.ticket.visible = false; }   // laughing at the pilot
  } else if (t < T.s5) {                                                          // S4: off the float onto the boards with his bag; the lei
    const a = W.step0, b = W.step1, u = smooth(T.s4, T.s4 + 1.1, t), p = a.clone().lerp(b, u); p.y = lerp(a.y, b.y, smooth(0, 0.6, u)) + Math.sin(Math.PI * u) * 0.5;
    c.root.position.copy(p); c.root.rotation.y = yawTo(a, b); if (u < 1) walk(c, (t - T.s4) * 7, 0.45);
    if (u >= 1) { c.root.rotation.y = lerp(yawTo(a, b), yawTo(b, W.celesteP), smooth(T.s4 + 1.1, T.s4 + 1.5, t)); }
    W.bag.visible = true; bagOnShoulder(c);
    W.lei.visible = t >= W.leiOn;
  } else if (t < T.s6) {                                                          // S5: the hat from the horse; walking past the desk
    const p = W.hatSpot.clone(); c.root.position.copy(p); c.root.rotation.y = W.hatYaw; W.bag.visible = true; bagOnShoulder(c); W.lei.visible = true;
    if (t >= W.hatOn) { const k = smooth(W.hatOn, W.hatOn + 0.5, t); c.arms[1].rotation.set(-2.3 * k * (1 - smooth(W.hatOn + 1.0, W.hatOn + 1.4, t)), 0, -0.55 * k); kaiFace(t, 'smirk'); }
    if (t > W.hatOn + 1.3) { const u2 = walkTo(c, t, W.hatOn + 1.3, T.s6 + 0.3, W.hatSpot, W.R.P.dock.at(D.g.len - 9, 0)); void u2; }
  } else if (t < T.s7) {                                                          // S6: up the path, Milo walking backwards ahead with the bag
    walkTo(c, t, T.s6 - 0.2, T.s7 + 0.4, W.path0, W.path1, { rate: 7.2 }); W.lei.visible = true;
  } else if (t < T.s8) {                                                          // S7: at the door, then in
    const u = walkTo(c, t, T.s7, T.s7 + 2.4, W.path1, K.door.clone().lerp(K.p, 0.25)); W.lei.visible = true; if (u >= 1) c.neck.rotation.y = 0.4 * Math.sin((t - T.s7) * 1.4);
  } else if (t < T.s9) {                                                          // S8: on the cot, the bounce; facing the lamp
    c.root.position.copy(W.cotSit); c.root.rotation.y = W.cotYaw; sit(c, { hip: 0.42 + 0.18 * Math.max(0, Math.sin(Math.PI * clamp((t - T.s8 - 0.35) / 0.4))), lean: 0.02 });
    c.neck.rotation.y = W.lampTurn; c.arms.forEach((a, i) => a.rotation.set(-0.35, 0, (i ? -1 : 1) * 0.25)); W.lei.visible = true; kaiFace(t, 'smirk');
    W.cotSag = 0.12 * Math.max(0, Math.sin(Math.PI * clamp((t - T.s8 - 0.35) / 0.4)));
  } else if (t < T.s10) {                                                         // S9: across the plaza with Milo
    walkTo(c, t, T.s9 - 0.3, T.s10 + 0.2, W.plz0, W.plz1); W.lei.visible = true;
  } else if (t < T.s12) {                                                         // S10, S11: at the board; Milo's arm round him; laughing
    c.root.position.copy(PZ.boardStand); c.root.rotation.y = yawTo(PZ.boardStand, PZ.board); W.lei.visible = true;
    if (t >= T.s11) { c.root.rotation.y = yawTo(PZ.board, PZ.boardStand) + 0.45; kaiFace(t, 'smirk'); c.torso.rotation.x = -0.06 * Math.max(0, Math.sin(t * 14)); }
    else c.neck.rotation.x = -0.12;
  } else if (t < T.s13) {                                                         // S12: the beach walk past the dock foot
    walkTo(c, t, T.s12 - 0.3, T.s13 + 0.3, W.beach0, W.beach1, { rate: 6.6, amp: 0.45, ease: false }); W.lei.visible = true;
  } else if (t < T.s15) {                                                         // S13-S14: arriving behind her on the rock
    const u = walkTo(c, t, T.s13 - 0.6, T.s13 + 1.1, W.pt0, W.ptStand); if (u >= 1) c.root.rotation.y = yawTo(W.ptStand, W.noaP); W.lei.visible = true; kaiFace(t, 'smirk');
  } else if (t < T.s18 + 0.2 || t < T.s19) {                                      // S15-S18: sitting beside her, facing the sea
    c.root.position.copy(W.kaiSeat); c.root.rotation.y = W.R.P.point.yawSea; sit(c, { hip: 0.42 }); W.lei.visible = true;
    c.neck.rotation.y = t < T.s17 ? 0.35 : 0.0; if (t >= T.s18) { c.neck.rotation.y = 0.45; c.neck.rotation.x = -0.25; }
  } else if (t < T.s20) {                                                         // S19: still sitting, watching her go
    c.root.position.copy(W.kaiSeat); c.root.rotation.y = W.R.P.point.yawSea; sit(c, { hip: 0.42 }); W.lei.visible = true; c.neck.rotation.y = 1.0; c.torso.rotation.y = 0.4;
  } else if (t < T.s21) {                                                         // S20: across the plaza to his house
    walkTo(c, t, T.s20 - 0.2, T.s21 + 0.4, W.dusk0, W.dusk1); W.lei.visible = true;
  } else {                                                                        // S21-S24: kneeling at the cot, the bag, the old hat
    c.root.position.copy(W.kneelP); c.root.rotation.y = W.kneelYaw; kneel(c, { lean: 0.35 }); W.lei.visible = true;
    if (t < T.s22) {                                                              // shoving the bag under; it stops halfway
      const u = smooth(T.s21 + 0.3, T.s21 + 1.3, t), st = u < 0.7 ? u : 0.7 + 0.04 * Math.sin((t - T.s21) * 20) * (1 - smooth(T.s21 + 1.3, T.s21 + 1.8, t));
      W.bag.visible = true; W.bag.position.copy(W.bagUnder0.clone().lerp(W.bagUnder1, st)); W.bag.rotation.set(0, W.kneelYaw + Math.PI / 2, 0);
      aimArm(c, 0, W.bag.position.clone().add(v3(0, 0.9, 0)).addScaledVector(fwdOf(W.kneelYaw), -0.9), 1); aimArm(c, 1, W.bag.position.clone().add(v3(0, 0.9, 0)).addScaledVector(fwdOf(W.kneelYaw), -0.9), 1);
      kaiFace(t, t > T.s21 + 1.4 ? 'skeptic' : 'neutral');
    } else {
      W.bag.visible = true; W.bag.position.copy(W.bagOut); W.bag.rotation.set(0, W.kneelYaw + 0.6, 0);
      const k = smooth(T.s22 + 0.1, T.s22 + 1.1, t);
      const hp = W.underHat.clone().lerp(W.hatHeld, k); W.oldHat.position.copy(hp); W.oldHat.rotation.set(t >= T.s23 && t < T.s24 ? Math.PI : -0.3 * k, W.kneelYaw + Math.PI, 0);
      aimArm(c, 0, hp.clone().add(v3(0, 0.3, 0)).addScaledVector(rightOf(W.kneelYaw), -0.8), 1); aimArm(c, 1, hp.clone().add(v3(0, 0.3, 0)).addScaledVector(rightOf(W.kneelYaw), 0.8), 1);
      c.neck.rotation.x = 0.3 * (1 - smooth(T.s24 + 0.4, T.s24 + 1.2, t)); kaiFace(t, t >= T.s24 ? 'nervous' : 'skeptic');
      if (t >= T.s24 + 1.2) { c.neck.rotation.y = 0.75 * smooth(T.s24 + 1.2, T.s24 + 1.8, t); }   // he looks at the doorway
    }
  }
  W.oldHat.visible = t >= T.s21;
  if (t >= T.s21 && t < T.s22) { W.oldHat.position.copy(W.underHat); W.oldHat.rotation.set(0, W.kneelYaw, 0); }
  if (W.lei.visible) { c.root.updateMatrixWorld(true); W.lei.position.copy(c.torso.localToWorld(v3(0, c.dims.torso * 0.86, 0.12))); W.lei.quaternion.copy(c.torso.getWorldQuaternion(new THREE.Quaternion())); W.lei.rotateX(0.22); }
  if (sh.name === 's23') { c.root.visible = false; W.lei.visible = false; W.bag.visible = false; }
}
function bagOnShoulder(c) {
  c.root.updateMatrixWorld(true); const s = c.arms[1].getWorldPosition(v3()); const r = rightOf(c.root.rotation.y);
  W.bag.position.copy(s).addScaledVector(r, 0.75).add(v3(0, -1.9, 0)); W.bag.rotation.set(0, c.root.rotation.y, 0); c.arms[1].rotation.set(0.05, 0, -0.25);
}

function poseCast(t, sh) {
  const N = W.noa, M = W.milo, C = W.celeste, PZ = W.R.P.plaza;
  [N, M, C, ...ISL.map((k) => W[k])].forEach((c) => { rest(c); c.root.visible = false; });
  // ---- Celeste at the welcome desk (S4, S5): the lei, then writing in her notebook
  if (t >= T.s4 - 0.5 && t < T.s6) {
    C.root.visible = true; C.root.position.copy(W.celesteP); C.root.rotation.y = W.celesteYaw;
    if (t < T.s5) { const k = smooth(W.leiOn - 0.9, W.leiOn - 0.35, t) * (1 - smooth(W.leiOn + 0.1, W.leiOn + 0.6, t)); C.arms.forEach((a, i) => a.rotation.set(-1.9 * k - 0.15, 0, (i ? -1 : 1) * 0.15));
      C.root.rotation.y = W.celesteYaw + 0.5 * smooth(W.leiOn - 1.0, W.leiOn - 0.4, t) * (1 - smooth(W.leiOn + 0.2, W.leiOn + 0.8, t)) * W.celesteTurn;
      C.face('smirk', t, t >= T.l(3) && t < T.e(3) ? ["welcome. you'll want sunscreen.", T.l(3), T.e(3)] : null);
      if (t < W.leiOn) { W.lei.visible = true; C.root.updateMatrixWorld(true); const h = C.arms[0].localToWorld(v3(0, -C.dims.arm, 0)).lerp(C.arms[1].localToWorld(v3(0, -C.dims.arm, 0)), 0.5); W.lei.position.copy(h).add(v3(0, -0.2, 0)); W.lei.rotation.set(0.0, 0, 0); } }
    else { C.torso.rotation.x = 0.28; C.neck.rotation.x = 0.35; C.arms[1].rotation.set(-0.9 + 0.08 * Math.sin(t * 13), 0, 0.2); C.arms[0].rotation.set(-0.6, 0, 0.25); C.face('neutral', t); }
  }
  // ---- Milo: S6 (the bag, backwards up the path), S7 (the flap), S9-S11 (the plaza, the board)
  if (t >= T.s6 && t < T.s8) {
    M.root.visible = true; M.face('smirk', t, t >= T.l(5) && t < T.e(5) ? ["neighbours! you're gonna love it.", T.l(5), T.e(5)] : null);
    if (t < T.s7) {
      const ent = smooth(T.s6, T.s6 + 0.6, t), k = W.kai.root.position;
      const ahead = k.clone().addScaledVector(fwdOf(W.kai.root.rotation.y), 3.4).addScaledVector(rightOf(W.kai.root.rotation.y), 0.6);
      const from = ahead.clone().addScaledVector(rightOf(W.kai.root.rotation.y), -6); const p = from.lerp(ahead, ent); onG(p);   // in from his left: the plaza palm is on his right
      M.root.position.copy(p); M.root.rotation.y = ent < 1 ? yawTo(p, k) - 0.4 * (1 - ent) : W.kai.root.rotation.y + Math.PI; walk(M, t * 7.2 + 1.5, 0.45);
      const grab = t >= T.s6 + 0.55; W.miloBag = grab;
      if (grab) { M.root.updateMatrixWorld(true); W.bag.visible = true; W.bag.position.copy(M.arms[1].localToWorld(v3(0, -M.dims.arm - 0.4, 0))); W.bag.rotation.set(0, M.root.rotation.y + Math.PI / 2, 0); M.arms[1].rotation.x = 0; }
    } else {
      const K = W.R.P.kai; M.root.position.copy(W.flapStand); M.root.rotation.y = yawTo(W.flapStand, K.door) - 0.9;
      aimArm(M, 0, W.flapHold, 1); M.root.updateMatrixWorld(true); W.bag.visible = true; W.bag.position.copy(onG(W.flapStand.clone().addScaledVector(rightOf(M.root.rotation.y), 1.4), 0)); W.bag.rotation.set(0, 0.3, 0);
    }
  }
  if (t >= T.s9 - 0.3 && t < T.s12) {
    M.root.visible = true;
    if (t < T.s10) { walkTo(M, t, T.s9 - 0.3, T.s10 + 0.2, W.plz0.clone().addScaledVector(W.plzSide, 2.0), W.plz1.clone().addScaledVector(W.plzSide, 2.0)); M.arms[0].rotation.set(-0.6, 0, 0.5); M.face('smirk', t); }
    else { M.root.position.copy(W.miloBoard); M.root.rotation.y = t >= T.s11 ? yawTo(PZ.board, W.miloBoard) - 0.45 : yawTo(W.miloBoard, PZ.board);
      if (t >= T.s11) { { const kh = head(W.kai).add(v3(0, -1.15, 0)), toM = M.root.position.clone().sub(kh).setY(0).normalize(); aimArm(M, 1, kh.addScaledVector(toM, 0.95), 1); } M.face('smirk', t, t < T.e(10) ? ["everyone owes. it's basically rent.", T.l(10), T.e(10)] : null); }
      else M.face('neutral', t); }
  }
  // ---- Noa: the point (S13-S19)
  if (t >= T.s12 + 0.5 && t < T.s20) {
    N.root.visible = true; const P = W.R.P.point;
    if (t < T.s18) {
      N.root.position.copy(W.noaP); N.root.rotation.y = P.yawSea; sit(N, { hip: 0.42 });
      const turn = smooth(T.drop - 0.45, T.drop - 0.05, t) * (1 - smooth(T.s15 - 0.2, T.s15 + 0.4, t));
      N.torso.rotation.y = -0.55 * turn; N.neck.rotation.y = -0.75 * turn; N.arms[0].rotation.set(-0.9, 0, 0.15);
      // the coconut in her right hand until she sees him
      W.nut.visible = true; N.root.updateMatrixWorld(true); const hp = N.arms[1].localToWorld(v3(0, -N.dims.arm, 0.15));
      if (t < T.drop) { N.arms[1].rotation.set(-1.1, 0, -0.1); N.root.updateMatrixWorld(true); W.nut.position.copy(N.arms[1].localToWorld(v3(0, -N.dims.arm - 0.25, 0.1))); W.nutFrom = null; }
      else { if (!W.nutFrom || W.nutAt !== T.drop) { N.arms[1].rotation.set(-1.1, 0, -0.1); N.root.updateMatrixWorld(true); W.nutFrom = N.arms[1].localToWorld(v3(0, -N.dims.arm - 0.25, 0.1)); W.nutAt = T.drop; }
        N.arms[1].rotation.set(-1.1 + 0.5 * smooth(T.drop, T.drop + 0.3, t), 0, -0.1);
        const u = clamp((t - T.drop) / 0.62), a = W.nutFrom, b = W.R.P.point.pool; W.nut.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y - 0.35, u * u) + Math.sin(Math.PI * u) * 1.0, lerp(a.z, b.z, u)); W.nut.rotation.set(u * 5, 0, u * 3); if (u >= 1) W.nut.position.y = b.y - 0.3 - 0.1 * smooth(T.drop + 0.62, T.drop + 1.6, t); }
      void hp;
      // S14: the shades up, a held look; S16: profile, gold
      if (t >= T.s14 && t < T.s15) { const k = smooth(T.s14 + 0.05, T.s14 + 0.35, t) * (1 - smooth(T.s14 + 0.6, T.s14 + 0.9, t)); N.arms[0].rotation.set(-2.6 * k - 0.9 * (1 - k), 0, 1.1 * k + 0.15); W.shadesUp = smooth(T.s14 + 0.3, T.s14 + 0.6, t); }
      if (t >= T.s15) { N.neck.rotation.y = t < T.s16 ? -0.3 : 0.0; aimArm(N, 1, W.R.P.point.c.clone().addScaledVector(P.toSea, 80).add(v3(0, 8, 0)), t >= T.s15 + 0.4 && t < T.s16 ? smooth(T.s15 + 0.4, T.s15 + 0.8, t) : 0); }
      const expr = t < T.drop ? 'neutral' : t < T.s14 ? 'sad' : t < T.s15 ? 'sad' : 'smirk';
      const ln = [[12, "you're new."], [13, "you're new?"], [15, 'best one on the island.']].find(([i]) => t >= T.l(i) && t < T.e(i));
      N.face(expr, t, ln ? [ln[1], T.l(ln[0]), T.e(ln[0])] : null);
    } else if (t < T.s19) {                                                       // S18: up, brushes off, two taps on his brim
      const P0 = W.noaP, st = smooth(T.s18, T.s18 + 0.7, t), standP = W.noaStand;
      N.root.position.copy(P0.clone().lerp(standP, st)); N.root.rotation.y = lerp(P.yawSea, yawTo(standP, W.kaiSeat), st);
      if (st < 1) sit(N, { hip: lerp(0.42, N.hipY ?? 2, st), drop: 0.35 + (Math.PI / 2 - 0.35) * st });
      const kh = W.kai.hatTop(); const tapK = (Math.max(0, Math.sin(Math.PI * clamp((t - T.tap) / 0.18))) + Math.max(0, Math.sin(Math.PI * clamp((t - T.tap - 0.24) / 0.18))));
      if (t >= T.tap - 0.35 && t < T.tap + 0.7) aimArm(N, 1, kh.clone().add(v3(0, 0.35 * (1 - tapK), 0)), smooth(T.tap - 0.35, T.tap - 0.1, t));
      else if (st >= 1 && t < T.tap - 0.35) { N.arms.forEach((a) => a.rotation.set(-0.5 + 0.3 * Math.sin(t * 18), 0, 0)); }
      W.tapK = tapK;
      const ln = [[17, 'lights out at eight.']].find(([i]) => t >= T.l(i) && t < T.e(i)); N.face('smug', t, ln ? [ln[1], T.l(ln[0]), T.e(ln[0])] : null);
    } else {                                                                      // S19: backwards up the rocks, then turning to go
      const u = walkTo(N, t, T.s19, T.s20 + 0.3, W.noaStand, W.noaGone, { back: true, rate: 6, amp: 0.4 });
      if (t > T.s19 + 1.0) N.root.rotation.y = lerp(yawTo(W.noaStand, W.noaGone) + Math.PI, yawTo(W.noaStand, W.noaGone), smooth(T.s19 + 1.0, T.s19 + 1.35, t));
      void u; const ln = [[18, "don't be late."]].find(([i]) => t >= T.l(i) && t < T.e(i)); N.face('smug', t, ln ? [ln[1], T.l(ln[0]), T.e(ln[0])] : null);
    }
    W.nut.visible = t >= T.s12 + 0.5 && t < T.s18;
  } else W.nut.visible = false;
  setShades(t);
  // ---- the islanders: in the plaza (S8 through the doorway: they all look up on the chime's first note), S9, S20 (inside at once)
  ISL.forEach((k, i) => {
    const c = W[k], spot = W.islSpots[i];
    if (t >= T.s8 - 0.2 && t < T.s10) {
      c.root.visible = true; c.root.position.copy(spot.p); c.root.rotation.y = spot.yaw; c.face('smirk', t);
      if (spot.walk) { const ph = (t * 0.12 + i * 0.3) % 1, a = spot.p, b = spot.p2; const u = ph < 0.5 ? ph * 2 : 2 - ph * 2; c.root.position.copy(a.clone().lerp(b, easeInOut(u))); onG(c.root.position); c.root.rotation.y = ph < 0.5 ? yawTo(a, b) : yawTo(b, a); walk(c, t * 7, 0.45); }
      else { c.arms.forEach((a, j) => a.rotation.set(-0.25 + 0.25 * Math.sin(t * 2 + i + j), 0, (j ? -1 : 1) * 0.1)); c.neck.rotation.y = 0.35 * Math.sin(t * 0.8 + i); }
      lookUp(c, t, i);
    } else if (t >= T.s20 - 0.2 && t < T.s21) {
      c.root.visible = true; const h = W.R.P.houses[i + 1], a = W.duskSpots[i], b = h.door.clone().lerp(h.p, 0.15), t0 = T.s20 - 0.3 + i * 0.12, t1 = T.s20 + 2.0 + i * 0.2;
      walkTo(c, t, t0, t1, a, b, { rate: 9, amp: 0.6 }); c.face('nervous', t); c.root.visible = t < t1 + 0.05;
    }
  });
}
// the chime's first note: head up toward the horn on the same frame, a hold, then back
function lookUp(c, t, i) {
  const k = smooth(T.chime - 0.02, T.chime + 0.06, t) * (1 - smooth(T.chime + 1.4, T.chime + 1.9, t)); if (k <= 0) return;
  c.root.updateMatrixWorld(true); const hp = head(c), d = W.R.P.plaza.horn.clone().sub(hp);
  const yaw = Math.atan2(d.x, d.z) - c.root.rotation.y, pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  c.neck.rotation.y = lerp(c.neck.rotation.y, Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 0.7, k); c.neck.rotation.x = lerp(c.neck.rotation.x, -clamp(pitch, 0, 0.7), k);
  void i;
}
function setShades(t) {
  const k = W.shadesUp || 0; W.shades.forEach((m) => { m.position.copy(m.userData.p0).add(v3(0, 0.12 * k, -0.18 * k)); m.rotation.x = m.userData.r0 - 0.35 * k; });
  if (t < T.s14) W.shadesUp = 0;
}

function poseStaff(t, sh) {
  const PZ = W.R.P.plaza, D = W.R.P.dock; Object.values(W.staff).forEach((v) => { v.root.visible = false; });
  const { pilot, horse, ostrich, eagle, tiger, eagle2 } = W.staff;
  // the pilot: in his seat (S1-S3); his line over the shoulder
  if (t < T.s4) { pilot.root.visible = true; W.plane.updateMatrixWorld(true); pilot.root.position.copy(W.plane.localToWorld(W.plane.seatPilot.clone().add(v3(0, -0.2, 0.05)))); pilot.root.rotation.y = W.plane.rotation.y;
    pilot.body('sit', 0.6, { loop: false }); pilot.fx({ turn: t >= T.s3 ? -0.7 * smooth(T.s3, T.s3 + 0.35, t) : 0 }); pilot.face({ eyes: 'happy', talk: talkEnvelope(t, [T.l(2), T.e(2)], { rate: 8 }) });
    if (t >= T.s3) vLook(pilot, head(W.kai), smooth(T.s3, T.s3 + 0.35, t)); }
  // the horse: the hat (S5)
  if (t >= T.s5 - 0.6 && t < T.s6 + 0.5) { horse.root.visible = true; horse.root.position.copy(W.horseP); horse.root.rotation.y = W.horseYaw;
    const k = smooth(W.hatOn - 0.9, W.hatOn - 0.2, t) * (1 - smooth(W.hatOn + 0.25, W.hatOn + 0.8, t));
    if (t < W.hatOn + 0.5) horse.body('point', clamp(t - (W.hatOn - 0.9), 0, 0.8), { loop: false }); else horse.body('idle', t);
    horse.fx({ lean: 0.18 * k }); horse.face({ eyes: 'happy' }); horse.staffPose(t);
    if (t < W.hatOn) { W.hatCarry.visible = true; const w = wrist(horse, 'R'); W.hatCarry.position.copy(w.lerp(W.kai.hatWorld(), k * k)).add(v3(0, 0.3 * (1 - k), 0)); W.hatCarry.rotation.set(0, W.kai.root.rotation.y, 0); }
    vLook(horse, head(W.kai), 1); }
  // the dock staff: on the boards near the foot (S12): heads follow Kai while he's near, then back to the clipboards
  if (t >= T.s12 - 0.4 && t < T.s13) { const k = W.kai.root.position;
    for (const [v, p, yaw] of [[ostrich, W.dockStaff[0], W.dockYaw[0]], [eagle, W.dockStaff[1], W.dockYaw[1]]]) {
      v.root.visible = true; v.root.position.copy(p); v.root.rotation.y = yaw; v.body('idle', t + p.x); v.staffPose(t); v.face({ eyes: 'neutral' });
      const near = 1 - smooth(18, 26, Math.hypot(k.x - D.foot.x, k.z - D.foot.z)); vLook(v, head(W.kai), near * smooth(T.s12 - 0.1, T.s12 + 0.25, t), { pitchK: 0.3 }); } }
  // the plaza staff: S8 (through the doorway: they look up too), S9 (the tiger raking), S20 (into the Resident Services tent)
  const plaza = [[tiger, 0], [horse, 1], [eagle2, 2]];
  for (const [v, i] of plaza) {
    const sp = W.staffSpots[i];
    if (t >= T.s8 - 0.2 && t < T.s10 && !(v === horse && t < T.s6 + 0.5)) {
      v.root.visible = true; v.root.position.copy(sp.p); v.root.rotation.y = sp.yaw; v.body('idle', t + i); v.staffPose(t); v.face({ eyes: 'neutral' });
      if (v === tiger) { v.fx({ lean: 0.25 + 0.12 * Math.sin(t * 4.5) }); W.rake.visible = true; const w = wrist(v, 'R'); W.rake.position.copy(w); W.rake.rotation.set(0.9 + 0.2 * Math.sin(t * 4.5), sp.yaw, 0); }
      const k = smooth(T.chime - 0.02, T.chime + 0.06, t) * (1 - smooth(T.chime + 1.4, T.chime + 1.9, t)); vLook(v, PZ.horn, k, { pitchK: 0.9 });
    } else if (t >= T.s20 - 0.2 && t < T.s21) {
      v.root.visible = true; const a = sp.p, b = W.resDoor; walkBetween(v, t, T.s20 - 0.1 + i * 0.2, T.s20 + 1.6 + i * 0.2, a, b, { ease: 0.15 }); onG(v.root.position); v.staffPose(t); v.face({ eyes: 'neutral' });
      v.root.visible = t < T.s20 + 1.6 + i * 0.2;
    }
  }
  if (!(t >= T.s8 - 0.2 && t < T.s10)) W.rake.visible = false;
}

// ---- the world each frame ----
function poseWorld(t, sh) {
  const PL = W.plane, P = W.R.P;
  // the seaplane: gliding in on the lagoon (S1-S3), then bobbing at the dock
  const u = smooth(-0.5, T.s4 - 0.2, t), p = W.plane0.clone().lerp(W.plane1, 1 - (1 - u) * (1 - u));
  PL.position.copy(p); PL.position.y = W.planeY + 0.12 * Math.sin(t * 1.7) + (1 - u) * 0.15 * Math.sin(t * 6.1);
  PL.rotation.set(0.012 * Math.sin(t * 1.3) - 0.02 * (1 - u), W.planeYaw, 0.02 * Math.sin(t * 1.1)); PL.spin(t, 1 - smooth(T.s4 - 1.2, T.s4 + 0.6, t) * 0.85);
  W.wakeOn = t < T.s4 + 0.4; W.planeSpeed = (1 - u) * 2;
  // Kai's house: the lamp (dusk), the flap; the others' lamps go on at dusk, out once they're in
  const dusk = t >= T.s18;
  P.kai.g.setLamp(t >= T.s20 ? 1 : 0); P.kai.g.setFlap(0);
  P.houses.forEach((h, i) => { const tin = T.s20 + 2.0 + (i - 1) * 0.2 + 0.1; h.g.setFlap(i > 0 && t >= T.s20 ? smooth(tin, tin + 0.35, t) : 0);
    h.g.setLamp(!dusk ? 0 : t < T.s20 ? 1 : i === 0 ? 1 - smooth(T.s20 + 0.4, T.s20 + 0.5, t) : 1 - smooth(tin + 0.6, tin + 0.7, t)); });
  // the cot's sag under him (S8)
  P.kai.g.cot.sheet.scale.y = 1; P.kai.g.cot.sheet.position.y = P.kai.g.cot.top - 0.11 - (W.cotSag || 0); W.cotSag = 0;
  // the torches on the hill (S20)
  P.hill.torches.forEach((f, i) => { f.set(t, t >= T.s18, i); f.position.copy(P.hill.torchAt(i, t)); });
  // the splash of the coconut in the pool
  W.splashOn = t >= T.drop + 0.55 && t < T.drop + 1.8; if (W.splashOn) splashAt(t); W.splash.visible = W.splashOn;
  // the wake behind the floats
  wakeAt(t);
}

// ---- splash and wake: points caches (Blender: the same particles) ----
const SPL = 260, WK = 900;
function pts(scene, n, size, color = '#f4fbff') {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { seed[i] = hash(i * 2.31 + n); pos[i * 3 + 1] = -5000; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.9, depthWrite: false })); p.frustumCulled = false; p.userData.noAO = true; scene.add(p); return p;
}
function splashAt(t) {
  const pa = W.splash.geometry.attributes.position, Gr = 30, c = W.R.P.point.pool, t0 = T.drop + 0.6;
  for (let i = 0; i < SPL; i++) { const a = t - t0 - hash(i + 3) * 0.06; if (a < 0 || a > 1.0) { pa.setXYZ(i, 0, -5000, 0); continue; }
    const vy = 2.5 + 4.5 * hash(i * 9.1), vh = 0.8 + 2.2 * hash(i * 4.7), dir = hash(i * 1.3) * 6.28, y = vy * a - 0.5 * Gr * a * a;
    if (y < -0.05) { pa.setXYZ(i, 0, -5000, 0); continue; } pa.setXYZ(i, c.x + Math.cos(dir) * vh * a, c.y + Math.max(0, y), c.z + Math.sin(dir) * vh * a); }
  pa.needsUpdate = true;
}
function wakeAt(t) {
  const pa = W.wake.geometry.attributes.position, PL = W.plane; W.wake.visible = W.wakeOn;
  if (!W.wakeOn) return; PL.updateMatrixWorld(true);
  for (let i = 0; i < WK; i++) {
    const s = i % 2 ? 1 : -1, age = (hash(i * 1.7) + t * 1.3) % 1, sp = W.planeSpeed * (1 - age);
    const loc = v3(s * (4.0 + 0.9 + age * 2.5 + hash(i * 3.3) * 0.6), 0.15 + Math.max(0, Math.sin(age * 9 + i) * 0.5 * sp) * (age < 0.3 ? 1 : 0.2), -6 + 5 - age * 18 + hash(i * 5.1) * 1.5);
    if (sp < 0.05 && age > 0.2) { pa.setXYZ(i, 0, -5000, 0); continue; }
    const w = PL.localToWorld(loc); w.y = W.R.P.dock.deckY - 2.0 + 0.12 + loc.y * sp; pa.setXYZ(i, w.x, w.y, w.z);
  }
  pa.needsUpdate = true;
}
function bakeCaches() {
  const sp = W.splash.geometry.attributes.position, wk = W.wake.geometry.attributes.position;
  return [{ name: 'splash', kind: 'points', count: sp.count, index: null, uv: null, meta: {}, at: () => (W.splashOn ? Float32Array.from(sp.array) : null) },
    { name: 'wake', kind: 'points', count: wk.count, index: null, uv: null, meta: {}, at: () => (W.wakeOn ? Float32Array.from(wk.array) : null) }];
}

// ---- shots ----
function shots() {
  const out = [], P = W.R.P, PZ = P.plaza, K = P.kai, PT = P.point;
  const S = (name, t0, t1, set, f, o = {}) => out.push({ name, t0: typeof t0 === 'function' ? t0 : () => t0, t1: typeof t1 === 'function' ? t1 : () => t1, set, f, ...o });
  const plane = (l) => W.plane.localToWorld(l.clone());
  // S1: water level alongside the plane, locked to it: Kai's face in the window, the ticket on the glass
  S('s1', 0, () => T.s2, 'warm', () => { W.plane.updateMatrixWorld(true); const w = plane(W.plane.windowKai.clone().add(v3(0, -0.6, 0.6))); return cam(plane(v3(17, W.plane.dims.FL + 2.2, 3.5)), w, 42); }, { steady: true });
  // S2: inside, over his shoulder: the ticket held up, the window and the lagoon beyond
  S('s2', () => T.s2, () => T.s3, 'warm', (u) => { W.plane.updateMatrixWorld(true); const hp = head(W.kai); void hp; return cam(plane(v3(-0.9, W.plane.dims.FL + 3.9, 0.5)), W.ticket.position.clone(), 44 - u * 2); }, { steady: true });
  // S3: the cockpit from the back seat: the pilot turns round, Kai at the frame's edge
  S('s3', () => T.s3, () => T.s4, 'warm', () => { W.plane.updateMatrixWorld(true); return cam(plane(v3(-1.9, W.plane.dims.FL + 5.0, -3.4)), plane(v3(1.0, W.plane.dims.FL + 4.0, 2.4)), 58); }, { steady: true });
  // S4: the dock, medium-wide, full bodies: the plane, Kai stepping off, Celeste at the desk with the lei
  S('s4', () => T.s4, () => T.s5, 'warm', (u) => cam(W.cam4.clone().addScaledVector(W.cam4side, u * 0.8), W.look4, 62), { steady: true });
  // S5: medium on Kai: the horse sets the hat; Celeste writing behind, soft
  S('s5', () => T.s5, () => T.s6, 'warm', (u) => cam(W.cam5.clone().addScaledVector(W.cam5in, u * 0.6), W.look5, 60), { steady: true });
  // S6: the path: Milo bounds in, walking backwards ahead with the bag (tracking)
  S('s6', () => T.s6, () => T.s7, 'warm', () => { const k = W.kai.root.position; const lk = k.clone().lerp(W.path1, 0.2).add(v3(0, 2.8, 0)); return cam(W.cam6, lk, 60); });
  // S7: Kai's house, medium-wide: Milo holds the flap, Kai steps in
  S('s7', () => T.s7, () => T.s8, 'warm', (u) => cam(W.cam7.clone().addScaledVector(W.cam7in, u * 0.8), W.look7, 64), { steady: true });
  // S8: from inside: Kai on the cot, the doorway and the plaza behind him
  S('s8', () => T.s8, () => T.s9, 'warm', () => cam(W.cam8, W.look8, 74), { steady: true });
  // S9: the plaza, wide, walking: past the Resident Services tent, the tiger raking, the palm with the horn
  S('s9', () => T.s9, () => T.s10, 'warm', (u) => { const lk = W.kai.root.position.clone().lerp(W.R.P.plaza.palm, 0.15).add(v3(0, 3.0, 0)); return cam(W.R.clearCam(W.cam9.clone().addScaledVector(W.plzDir, u * 3.0), lk, true), lk, 66); });
  // S10: the noticeboard, the series' fixed angle, over his shoulder
  S('s10', () => T.s10, () => T.s11, 'warm', (u) => cam(PZ.boardCam.clone().lerp(PZ.boardLook, u * 0.05), PZ.boardLook, 50), { steady: true });
  // S11: two-shot medium: Milo's arm round him, both laughing
  S('s11', () => T.s11, () => T.s12, 'warm', () => cam(W.cam11, W.look11, 62), { steady: true });
  // S12: the beach, wide, tracking with Kai past the dock foot; the staff small on the boards
  S('s12', () => T.s12, () => T.s13, 'warm', () => { const k = W.kai.root.position, D = W.R.P.dock; const lk = k.clone().addScaledVector(D.dir, 5).add(v3(0, 2.8, 0)); return cam(W.R.clearCam(k.clone().addScaledVector(D.dir, -16).addScaledVector(D.side, -5).add(v3(0, 5.5, 0)), lk, true), lk, 62); });
  // S13: medium on Noa on the rock under the palm; she turns, the coconut drops
  S('s13', () => T.s13, () => T.s14, 'warm', (u) => cam(W.cam13.clone().addScaledVector(W.cam13in, u * 0.5), W.look13, 58), { steady: true });
  // S14: her face, close: the shades pushed up
  S('s14', () => T.s14, () => T.s15, 'warm', (u) => { const h = head(W.noa), N = W.noa, f = fwdOf(N.root.rotation.y + N.torso.rotation.y + N.neck.rotation.y); return cam(h.clone().addScaledVector(f, 6.6 - u * 0.3).add(v3(0, 0.2, 0)), h.clone().add(v3(0, -0.5, 0)), 46); }, { steady: true });
  // S15: two-shot medium from the sea side: she points past the reef
  S('s15', () => T.s15, () => T.s16, 'warm', (u) => cam(W.cam15.clone().addScaledVector(PT.side, u * 0.5), W.look15, 60), { steady: true });
  // S16: Noa in profile, gold on her face
  S('s16', () => T.s16, () => T.s17, 'warm', (u) => { const h = head(W.noa), aw = W.noaP.clone().sub(W.kaiSeat).setY(0).normalize(); return cam(h.clone().addScaledVector(aw, 4.6).addScaledVector(PT.toSea, 3.6).add(v3(0, -0.6, 0)), h.clone().add(v3(0, -0.9, 0)).addScaledVector(PT.toSea, 0.4), 50 - u); }, { steady: true });
  // S17: wide from behind: two silhouettes, the sun on the sea, the trunk at the left edge
  S('s17', () => T.s17, () => T.s18, 'dusk', (u) => cam(W.cam17.clone().addScaledVector(PT.toSea, u * 0.7), W.look17, 52), { steady: true });
  // S18: medium two-shot: she stands, taps his brim twice
  S('s18', () => T.s18, () => T.s19, 'dusk', () => cam(W.cam18, W.look18, 60), { steady: true });
  // S19: medium on Noa walking backwards up the rocks
  S('s19', () => T.s19, () => T.s20, 'dusk', () => { const n = W.noa.root.position; return cam(W.cam19, n.clone().add(v3(0, 2.8, 0)), 58); }, { steady: true });
  // S20: the plaza at dusk, wide: everyone in at once; the torches on the hill behind
  S('s20', () => T.s20, () => T.s21, 'dusk', (u) => cam(W.cam20.clone().addScaledVector(W.cam20in, u * 1.2), W.look20, 64), { steady: true });
  // S21: Kai's house, lamplit: kneeling at the cot, the bag under it
  S('s21', () => T.s21, () => T.s22, 'lamp', (u) => cam(W.cam21.clone().addScaledVector(W.cam21in, u * 0.3), W.look21, 60), { steady: true });
  // S22: low, the old hat out from under the cot
  S('s22', () => T.s22, () => T.s23, 'lamp', () => cam(W.cam22, W.look22, 56), { steady: true });
  // S23: the insert: the band, the K
  S('s23', () => T.s23, () => T.s24, 'lamp', (u) => { W.oldHat.updateMatrixWorld(true); const k = W.oldHat.bandK; const b = W.oldHat.localToWorld(k.clone());
    return cam(W.oldHat.localToWorld(v3(-k.x * 0.7, -1.7 + u * 0.1, -k.z * 0.7)), b, 30); }, { steady: true });
  // S24: medium: Kai kneeling, the new hat on, the old one in his hands, the lamp; he looks at the doorway
  S('s24', () => T.s24, () => T.end + 1, 'lamp', (u) => cam(W.cam24.clone().addScaledVector(W.cam21in, u * 0.4), W.look24, 62), { steady: true });
  return out;
}

// ---- ?lineup=front|back|side|sit: every avatar in a row on the plaza (the clothing and face check) ----
function lineup(mode) {
  const PZ = W.R.P.plaza, ks = ['kai', 'noa', 'milo', 'celeste', ...ISL], c0 = PZ.c.clone().addScaledVector(PZ.side, -4.2), yaw = PZ.yawOut;
  Object.values(W.staff).forEach((v) => { v.root.visible = false; });
  ks.forEach((k, i) => { const c = W[k]; rest(c); c.root.visible = true; const p = onG(c0.clone().addScaledVector(PZ.side, (i % 4) * 2.8).addScaledVector(fwdOf(yaw), i < 4 ? 3.5 : -1)); c.root.position.copy(p);
    c.root.rotation.y = yaw + (mode === 'back' ? Math.PI : mode === 'side' ? Math.PI / 2 : 0); if (mode === 'sit') { c.root.position.y += 1.6; sit(c, { hip: 0.42 }); } c.face('neutral', 0); });
  const mid = onG(c0.clone().addScaledVector(PZ.side, 2.8 * 1.5), 3.2);
  return { name: 'lineup', pos: W.R.clearCam(mid.clone().addScaledVector(fwdOf(yaw), 20).add(v3(0, 2.5, 0)), mid, true), look: mid, fov: 50 };
}

// ---- each frame ----
function renderAt(t) {
  const sh0 = shotAt(W.shots, t), def = W.shots.find((s) => s.name === sh0.name), set = def.set;
  applySet(ctx, W.R, set, t);
  poseWorld(t, sh0);
  poseKai(t, sh0);
  poseCast(t, sh0);
  poseStaff(t, sh0);
  { const sitting = t >= T.s12 + 0.5 && t < T.s18 + 0.7 ? [W.noa] : [];   // Noa on the rock
    const k0 = W.kai.root.position.clone();
    const mv = deClip(W.R, [W.milo, W.celeste, W.noa, ...ISL.map((k) => W[k])], [], { skip: sitting, solidOnly: [W.kai] });   // trees, tent walls, each other
    const dm = mv.get(W.milo); if (dm && W.miloBag && W.bag.visible) W.bag.position.add(dm);
    const dk = mv.get(W.kai); if (dk) for (const o of [W.bag, W.lei]) if (o && o.visible && !(o === W.bag && W.miloBag) && o.position.distanceTo(k0) < 4) o.position.add(dk); }
  if (Q.get('dbgclip')) { const m = W.milo.root.position, k = W.kai.root.position, near = (W.R.__solids || []).map((q) => [Math.hypot(q.x - m.x, q.z - m.z).toFixed(2), q.r.toFixed(2)]).sort((x, y) => x[0] - y[0]).slice(0, 3);
    const pl = (W.R.palmList || []).map((q) => Math.hypot(q.x - m.x, q.z - m.z)).sort((x, y) => x - y).slice(0, 2).map((x) => x.toFixed(2));
    console.warn('CLIP t ' + t.toFixed(2) + ' milo ' + m.toArray().map((x) => x.toFixed(1)) + ' up ' + (m.y - W.R.gm(m.x, m.z)).toFixed(2) + ' solids ' + JSON.stringify(near) + ' palmbase ' + pl + ' kai ' + k.toArray().map((x) => x.toFixed(1))); }
  W.inside = ['s21', 's22', 's23', 's24', 's8'].includes(sh0.name);
  W.R.P.kai.g.lamp.light.castShadow = W.inside;
  W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  if (Q.get('lineup')) sh = lineup(Q.get('lineup'));
  if (Q.get('dbgcam')) { const d = Q.get('dbgcam').split(',').map(Number); sh = { name: sh.name, pos: v3(d[0], d[1], d[2]), look: v3(d[3], d[4], d[5]), fov: d[6] || 60 }; }
  if (BAKE) { ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.up.set(0, 1, 0); ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld(true);
    return { shot: sh.name, set, look: sh.look.clone() }; }
  frame(ctx, t, sh, { steady: def.steady, shadowSpan: ['s9', 's12', 's17', 's20'].includes(sh.name) ? 140 : 60, black: 0 });
  ctx.cap.style.transform = 'none'; ctx.cap.style.opacity = ctx.cap.innerHTML ? '1' : '0';
}

export async function setup() {
  const ff = new FontFace('GochiHand', 'url(/web/fonts/GochiHand-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
  ctx = await initStage('isleR01', { look: 'pro', avatars: castAvatars(['lucas', 'noa', 'milo', 'celeste', ...ISL]) });
  await loadFaces();
  { const s = ctx.cap.style; s.fontFamily = 'GochiHand, sans-serif'; s.fontWeight = '400'; s.fontSize = '86px'; s.letterSpacing = '0px'; s.lineHeight = '1.0';
    s.webkitTextStroke = '0px'; s.textShadow = '0 0 14px rgba(0,0,0,0.85), 0 3px 4px rgba(0,0,0,0.9)'; s.top = '1330px'; s.textTransform = 'lowercase'; }
  timeline();
  const { scene } = ctx; W.scene = scene;
  await loadVillagers(['wilbur', ...new Set(Object.values(STAFF))]);
  const R = await buildWorld(scene); W.R = R; const P = R.P, D = P.dock, PZ = P.plaza, K = P.kai, PT = P.point;
  await installLook(ctx, R);
  // ---- the cast
  W.kai = makeKai(); scene.add(W.kai.root); W.kai.root.userData.bakeTag = 'lead';
  W.kai.hatWorld = () => { W.kai.root.updateMatrixWorld(true); const b = W.kai.hatLocal; return b ? W.kai.head.localToWorld(b.getCenter(v3()).setY(b.min.y)) : head(W.kai).add(v3(0, 1, 0)); };
  W.kai.hatTop = () => { W.kai.root.updateMatrixWorld(true); const b = W.kai.hatLocal; return b ? W.kai.head.localToWorld(v3((b.min.x + b.max.x) / 2, b.min.y + 0.1, b.max.z)) : head(W.kai).add(v3(0, 1, 0.8)); };
  for (const k of ['noa', 'milo', 'celeste', ...ISL]) { W[k] = await makeTrend(k === 'noa' || k === 'milo' || k === 'celeste' ? { noa: 'trend_y2k_girl', milo: 'trend_soft_boy', celeste: 'trend_oldmoney_girl' }[k] : { egirl: 'trend_egirl', emo: 'trend_emo_boy', kawaii: 'trend_kawaii_girl', tech: 'trend_tech_boy' }[k]);
    scene.add(W[k].root); W[k].root.userData.bakeTag = 'cast:' + k; }
  W.shades = []; W.noa.head.traverse((m) => { if (m.isMesh && /Shades/i.test(m.material.map?.image?.src || '')) { m.userData.p0 = m.position.clone(); m.userData.r0 = m.rotation.x; W.shades.push(m); } });
  // ---- the staff
  W.staff = { pilot: makeStaff('wilbur', { vest: false, pin: false, tag: 'pilot' }) };
  for (const [k, id] of Object.entries(STAFF)) W.staff[k] = makeStaff(id, { tag: k, clipboard: k === 'tiger' ? null : k === 'horse' ? 'L' : 'L' });
  Object.values(W.staff).forEach((v) => scene.add(v.root));
  // ---- props
  W.plane = seaplane(); scene.add(W.plane); W.plane.userData.bakeTag = 'seaplane';
  W.ticket = ticketR({ w: 1.5 }); { const b = W.ticket.children[1]; b.material = W.ticket.front.material; } scene.add(W.ticket);
  W.bag = bag(); scene.add(W.bag); W.lei = lei(0.95); scene.add(W.lei);
  W.hatCarry = hatProp(); scene.add(W.hatCarry); W.oldHat = hatProp({ old: true }); scene.add(W.oldHat);
  W.nut = coconut(); scene.add(W.nut);
  W.rake = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6), new THREE.MeshStandardMaterial({ color: '#8a6a40' })); h.position.y = -2.0; const tn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: '#555', metalness: 0.5 })); tn.position.y = -4.1; W.rake.add(h, tn); } scene.add(W.rake);
  { const b = noticeboardR({ rows: [['ROSA', '12,400'], ['DEV', '27,000'], ['MILO', '40,000'], ['JUN', '8,950'], ['LUCAS', '98,000', 'MOVE-IN BALANCE'], ['PIP', '61,200'], ['IVY', '3,300']] });
    b.position.copy(PZ.board); b.rotation.y = PZ.boardYaw; scene.add(b); W.board = b; }
  W.splash = pts(scene, SPL, 0.14); W.wake = pts(scene, WK, 0.22);
  // ---- places for the shots
  // the seaplane: in along the lane beside the dock, nose to the shore, Kai's window (+x) to open water, moored by the end platform
  W.planeYaw = D.yawIn; W.planeY = D.deckY - 2.0; W.plane1 = D.moor.clone().addScaledVector(D.dir, 1.0); W.plane0 = W.plane1.clone().addScaledVector(D.dir, 46);
  // the dock end: the door side faces the platform; Kai steps off the float onto the boards
  const endS = D.g.len + 3.6;
  W.step0 = W.plane1.clone().addScaledVector(D.side, -3.4).setY(D.deckY + 0.2); W.step1 = D.at(endS, D.g.endW / 2 - 3.5);
  W.celesteP = P.desk.g.position.clone().addScaledVector(fwdOf(P.desk.g.rotation.y), -1.6); W.celesteP.y = D.deckY; W.celesteYaw = P.desk.g.rotation.y;
  W.celesteTurn = 1; W.leiOn = T.s4 + 2.0;
  P.desk.g.rotation.y = yawTo(P.desk.g.position, W.step1); W.celesteP = P.desk.g.position.clone().addScaledVector(fwdOf(P.desk.g.rotation.y), -1.7); W.celesteP.y = D.deckY; W.celesteYaw = P.desk.g.rotation.y;
  W.hatSpot = D.at(endS - 3.5, 0.0); W.hatYaw = D.yawIn; W.horseP = W.hatSpot.clone().addScaledVector(fwdOf(D.yawIn), 4.3); W.horseYaw = D.yawOut; W.hatOn = T.s5 + 0.9;
  W.cam4 = D.at(endS + 3, 18).add(v3(0, 4.6, 0)); W.cam4side = D.dir.clone().negate(); W.look4 = W.step1.clone().lerp(W.celesteP, 0.4).add(v3(0, 2.6, 0));
  W.cam4 = D.at(endS - 25, -0.5).add(v3(0, 6.0, 0)); W.look4 = W.step1.clone().lerp(W.celesteP, 0.45).add(v3(0, 2.4, 0));
  W.cam5 = W.hatSpot.clone().addScaledVector(D.side, 7.5).addScaledVector(D.dir, -3.0).add(v3(0, 4.0, 0)); W.cam5in = D.side.clone().negate(); W.look5 = W.hatSpot.clone().addScaledVector(D.dir, -0.8).add(v3(0, 3.3, 0));
  // the path: from the dock's foot up to Kai's house
  W.path0 = onG(D.foot.clone().addScaledVector(D.dir, -3)); W.path1 = onG(K.door.clone().addScaledVector(K.door.clone().sub(K.p).setY(0).normalize(), 6));
  { const out = K.door.clone().sub(K.p).setY(0).normalize(), s = v3(-out.z, 0, out.x); W.path0 = onG(W.path1.clone().addScaledVector(out, 13).addScaledVector(s, 7));   // on the plaza side: the house's door faces the plaza
    const mid = W.path0.clone().lerp(W.path1, 0.5), d = W.path1.clone().sub(W.path0).setY(0).normalize(), sd = v3(-d.z, 0, d.x); const lk = mid.clone().add(v3(0, 2.8, 0));
    W.cam6 = R.clearCam(onG(mid.clone().addScaledVector(sd, -14).addScaledVector(d, 3), 4.5), lk); }
  // S7: Milo by the doorway holding a flap; the camera outside, medium-wide
  { const out = K.door.clone().sub(K.p).setY(0).normalize(), sd = v3(-out.z, 0, out.x);
    W.flapStand = onG(K.door.clone().addScaledVector(sd, -3.4).addScaledVector(out, 0.8)); W.flapHold = K.g.localToWorld(v3(-K.g.dims.Wd * 0.18, 4.2, K.g.dims.L / 2 + 0.3));
    W.cam7 = onG(K.door.clone().addScaledVector(out, 15).addScaledVector(sd, 3.5), 5.0); W.cam7in = out.clone().negate(); W.look7 = K.door.clone().add(v3(0, 3.6, 0)).addScaledVector(sd, -0.8);
    W.cam7 = R.clearCam(W.cam7, W.look7);
    // S8: inside, the cot, the doorway behind him
    const cot = K.g.cot; W.cotSit = K.g.localToWorld(v3(cot.x, cot.top, cot.z + 1.4)); W.cotYaw = K.yaw + Math.PI / 2; W.lampTurn = 0.6;
    W.cam8 = K.g.localToWorld(v3(3.0, 3.6, -6.9)); W.look8 = K.g.localToWorld(v3(-2.8, 3.0, 4.0));
    // S21-S24: kneeling at the cot's side (toward the room's middle), the bag under it, the old hat at the far end
    W.kneelP = K.g.localToWorld(v3(cot.x + 3.0, 0.05, cot.z + 0.4)); W.kneelYaw = K.yaw - Math.PI / 2;
    W.bagUnder0 = K.g.localToWorld(v3(cot.x + 2.4, 0.05, cot.z + 0.4)); W.bagUnder1 = K.g.localToWorld(v3(cot.x + 0.3, 0.05, cot.z + 0.4));
    W.bagOut = K.g.localToWorld(v3(cot.x + 3.0, 0.05, cot.z + 2.6));
    W.underHat = K.g.localToWorld(v3(cot.x - 0.2, 0.05, cot.z + 0.2)); W.hatHeld = K.g.localToWorld(v3(cot.x + 2.1, 2.0, cot.z + 1.7));
    W.cam21 = K.g.localToWorld(v3(cot.x - 0.9, 3.0, 5.8)); W.look21 = K.g.localToWorld(v3(cot.x + 2.6, 2.4, 0.4)); W.cam21in = W.look21.clone().sub(W.cam21).normalize();
    W.cam22 = K.g.localToWorld(v3(cot.x - 0.7, 2.7, 6.3)); W.look22 = K.g.localToWorld(v3(cot.x + 2.2, 1.5, 0.6));
    W.cam24 = K.g.localToWorld(v3(cot.x + 0.3, 3.3, cot.z + 5.2)); W.look24 = K.g.localToWorld(v3(cot.x + 2.9, 2.8, cot.z + 0.7));
    // the people seen through the doorway (S8), the staff on the plaza
    const toPz = PZ.c.clone().sub(K.door).setY(0), L = toPz.length(); toPz.normalize(); const ps = v3(-toPz.z, 0, toPz.x);
    const at = (d, s) => onG(K.door.clone().addScaledVector(toPz, d).addScaledVector(ps, s));
    W.islSpots = [{ p: at(12, -3.5), yaw: 0.4 }, { p: at(15, 2.5), p2: at(15, 9), walk: true }, { p: at(22, -6.5), yaw: -1.2 }, { p: at(24, -4.6), yaw: 1.6 }];
    W.islSpots.forEach((s) => { if (s.yaw != null) s.yaw += yawTo(s.p, K.door); });
    W.staffSpots = [{ p: at(19, 4.0), yaw: yawTo(at(19, 4.0), at(10, 9)) }, { p: at(27, 0.5), yaw: yawTo(at(27, 0.5), K.door) }, { p: at(30, 7), yaw: yawTo(at(30, 7), at(20, 0)) }];
    void L; }
  W.resDoor = onG(PZ.resTent.position.clone().addScaledVector(PZ.dir, 7));
  // S9: across the plaza with Milo; the camera ahead, wide
  W.plzDir = PZ.board.clone().sub(K.door).setY(0).normalize(); W.plzSide = v3(-W.plzDir.z, 0, W.plzDir.x);
  W.plz0 = onG(K.door.clone().addScaledVector(W.plzDir, 6)); W.plz1 = onG(PZ.boardStand.clone().addScaledVector(W.plzDir, -6));
  W.cam9 = onG(W.plz0.clone().lerp(W.plz1, 0.85).addScaledVector(W.plzSide, 15), 6.5);
  // S10-S11: the board: Milo beside him
  W.miloBoard = onG(PZ.boardStand.clone().addScaledVector(rightOf(PZ.boardYaw), 2.6));
  { const f = fwdOf(PZ.boardYaw); W.look11 = PZ.boardStand.clone().lerp(W.miloBoard, 0.5).add(v3(0, 3.0, 0)); W.cam11 = R.clearCam(W.look11.clone().addScaledVector(f, 13).add(v3(0, 0.6, 0)), W.look11); }
  // S12: the beach walk: along the sand past the dock foot
  { W.beach0 = onG(D.start.clone().addScaledVector(D.dir, -5).addScaledVector(D.side, -15)); W.beach1 = onG(D.start.clone().addScaledVector(D.dir, -5).addScaledVector(D.side, 13));
    W.beachDir = W.beach1.clone().sub(W.beach0).setY(0).normalize(); W.beachIn = W.beach0.clone().setY(0).normalize().negate();
    W.dockStaff = [D.at(5, -1.8), D.at(7.5, 1.6)]; W.dockYaw = [D.yawOut + 1.2, D.yawOut - 1.6]; }
  // S13-S19: the point
  { const f = PT.toSea, s = PT.side;
    W.noaP = PT.seat(1.3).add(v3(0, 0.32, 0)); W.kaiSeat = PT.seat(-1.5); W.ptStand = onG(PT.c.clone().addScaledVector(f, -5.5).addScaledVector(s, 3.5)); W.ptStand.y = Math.max(W.ptStand.y, PT.top - 0.2);
    W.pt0 = onG(PT.c.clone().addScaledVector(f, -16).addScaledVector(s, 6)); W.noaStand = W.noaP.clone().lerp(W.kaiSeat, 0.42).addScaledVector(f, -1.6); W.noaGone = onG(PT.c.clone().addScaledVector(f, -14).addScaledVector(s, -7));
    W.toKaiFromNoa = W.ptStand.clone().sub(W.noaP).setY(0).normalize();
    W.cam13 = W.noaP.clone().addScaledVector(f, 9.5).addScaledVector(s, -2.5).add(v3(0, 2.4, 0)); W.cam13in = f.clone().negate(); W.look13 = W.noaP.clone().add(v3(0, 2.1, 0)).addScaledVector(s, 0.6);
    W.cam15 = W.noaP.clone().lerp(W.kaiSeat, 0.5).addScaledVector(f, 11).add(v3(0, 1.8, 0)); W.look15 = W.noaP.clone().lerp(W.kaiSeat, 0.5).add(v3(0, 2.4, 0));
    W.cam17 = W.noaP.clone().lerp(W.kaiSeat, 0.5).addScaledVector(f, -15).addScaledVector(s, -1.5).add(v3(0, 4.2, 0)); W.look17 = W.noaP.clone().lerp(W.kaiSeat, 0.5).addScaledVector(f, 40).add(v3(0, 2.8, 0));
    W.cam18 = W.noaP.clone().lerp(W.kaiSeat, 0.5).addScaledVector(f, 8.5).addScaledVector(s, -3).add(v3(0, 2.6, 0)); W.look18 = W.noaP.clone().lerp(W.kaiSeat, 0.5).add(v3(0, 3.0, 0));
    W.cam19 = W.kaiSeat.clone().addScaledVector(f, 9.0).addScaledVector(s, -3.5).add(v3(0, 3.2, 0)); }
  // S20: the plaza at dusk: from the beach side looking inland past the houses to the hill
  { const toHill = P.hill.c.clone().sub(PZ.c).setY(0).normalize(); W.dusk0 = onG(PZ.c.clone().addScaledVector(toHill, 4)); W.dusk1 = onG(K.door.clone().lerp(K.p, 0.1));
    const kOut = K.door.clone().sub(PZ.c).setY(0).normalize(), kS = v3(-kOut.z, 0, kOut.x), hS = v3(-toHill.z, 0, toHill.x); W.cam20 = onG(PZ.c.clone().addScaledVector(toHill, -14).addScaledVector(hS, -11), 15); W.cam20in = toHill.clone();
    W.look20 = PZ.c.clone().addScaledVector(toHill, 22).add(v3(0, 9.0, 0)); W.duskSpots = [[-5, 2], [3, 6], [6, -3], [-2, 9]].map(([a, b]) => onG(PZ.c.clone().addScaledVector(hS, a).addScaledVector(toHill, b))); W.dusk1 = onG(K.door.clone().addScaledVector(kOut, 1.2).addScaledVector(kS, 1.5));
 }
  W.shots = shots();
  console.warn('DIMS ' + JSON.stringify(W.kai.dims));
  { const f = (v) => v.toArray().map((x) => +x.toFixed(1)).join(','); console.warn('POS kai.p ' + f(K.p) + ' door ' + f(K.door) + ' yaw ' + K.yaw.toFixed(2) + ' path0 ' + f(W.path0) + ' path1 ' + f(W.path1) + ' cam6 ' + f(W.cam6) + ' cotSit ' + f(W.cotSit) + ' cam8 ' + f(W.cam8) + ' kneel ' + f(W.kneelP) + ' cam21 ' + f(W.cam21) + ' houses ' + P.houses.map((h) => f(h.p)).join(' | ') + ' plaza ' + f(PZ.c) + ' dockfoot ' + f(D.foot)); }
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(2)]))));
  window.__isleR01 = { W, THREE, ctx, T };
  // the glTF exporter stops on a texture with no image data (a map whose image never loaded): drop those maps before the bake
  const noImg = () => { const bad = new Set(); scene.traverse((x) => { if (!x.isMesh && !x.isPoints) return; for (const m of [].concat(x.material || [])) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'bumpMap']) { const t = m[k]; const im = t && t.image; if (t && (!im || !(im.width || (im.data && im.data.length)))) { bad.add((m.name || '?') + '.' + k); m[k] = null; m.needsUpdate = true; } } }); if (bad.size) console.warn('BAKE dropped maps without images: ' + [...bad].join(', ')); };
  if (BAKE) window.__bake = (fps) => (noImg(), bakeEpisode({ scene, camera: ctx.camera, fps, dur: ctx.dur, renderAt, caches: bakeCaches(),
    extra: () => ({ T: Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number')), captions: ctx.TL.captions, lines: ctx.TL.lines }) }));
  return expose(ctx, renderAt, 2, T);
}
