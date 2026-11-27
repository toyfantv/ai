// ODD remake ep701 "How You Invented the Chair" (OddTilt Short WJrnb7Fj98g, remade in the three.js Roblox style on its
// original audio). The narrator talks to "you", a caveman: his rear hurts on the cold rock floor, so he lugs over a tree
// stump; too wide and heavy, he carves it into a stool on four legs (clever!). His friend falls off backwards, so a
// backrest; the friend still complains it's too low, so the caveman throws him out and welds on an adjustable gas lift;
// the wood still hurts, so he straps on a pillow; now he can play games all day. "Congratulations! You've invented the chair!"
// Every beat is timed to the reference's own words (tools/ep701/timeline.py -> build/ep701/timeline.json).
// Props: engine/chair701.js (one chair object through every stage). Set: a stone-age clearing (Polyfork cliffs, rocks,
// thatched hut, oaks, campfire) with a flagstone "rock floor".
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, noise1, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { dust, flame } from '../engine/atmos.js';
import { surf, sign } from '../engine/kit.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany, S as PFS } from '../engine/shadowtown.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { chair, stoneAxe, weldTorch, particles, gameScreen, pcTower, retexXY, furAt, leopardAt, gravelMaterial } from '../engine/chair701.js';
import { isSkin } from '../engine/pontianak.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const AV = { cave: ['farm_charlotte', 1.0], bud: ['farm_chloe', 1.0] };
const PF_IDS = ['cliff-perch-ledge-afb065', 'ruined-lair-wall-176561', 'rock-outcrop-158ac3', 'fern-covered-boulder-2e0375', 'medium-rock-e08405',
  'large-boulder-a29b99', 'stone-ring-campfire-8a0c6f', 'office-desk-021eb3', 'desk-monitor-32cfce', 'thatched-cottage-0e63f5', 'oak-tree-50ee7c',
  'broadleaf-oak-997c22', 'berry-bush-ee4812', 'garden-rock-7f5d60', 'large-coastal-boulder-a2cab1', 'twisted-pine-on-a-525dc7'];
const SEAT = 1.05;                       // the stump's and the stool's seat height
const TS = v3(-11.5, 0, -3.2);          // where the stump stands at first (cut from the felled oak beside it)
const DESK_Z = -3.9, DS = 1.35;         // the gaming desk (final shots), Polyfork scale
// a bright stone-age morning: warm key from the front right, sky fill, a ground bounce
const SUN = { ...DAY, ...P({ top: '#4f9ff0', horizon: '#cde8ff', haze: '#d6eaf6', sunColor: '#fff0d6', hemiSky: '#d4e9ff', hemiGround: '#a39270' }),
  sunDir: v3(0.5, 0.66, 0.56), sunI: 2.9, sunDisc: 0, hemiI: 0.9, amb: 0.24, envI: 0.55, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.18, contrast: 1.0,
  clarity: 0.3, bounce: 0.6, fogNear: 140, fogFar: 900, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (ep605 / ep501) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const SC = (c) => c.spec.scale || 1;
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const headOf = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.7 * SC(c), 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
function lookAtP(c, p, k = 1, lim = 1.15) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.5, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.5) * k; }
function walkLegs(c, dist, k = 1, amp = 0.5) {
  const hy = (c.hipY ?? 2) * SC(c), stride = 2 * hy * Math.sin(amp) * 0.95, ph = Math.PI * dist / stride, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * 0.9; c.knee[1].rotation.x = Math.max(0, -cs) * a * 0.9; }
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * 0.06 * k; return sn;
}
const nearArm = (c, p) => { c.root.updateMatrixWorld(true); return c.arms[0].getWorldPosition(v3()).distanceTo(p) <= c.arms[1].getWorldPosition(v3()).distanceTo(p) ? 0 : 1; };
function restArms(c, t, ph = 0) { const b = Math.sin(t * 2.1 + ph) * 0.025; c.arms[0].rotation.set(b * 2, 0, -0.07); c.arms[1].rotation.set(-b * 2, 0, 0.07); c.torso.rotation.x += b; }
// the shin's knee angle so a foot rests on the ground (or hangs) below a hip at world height hy with the thigh at angle th (rad from down)
function kneeFor(c, hy, th) { const s = SC(c), kneeY = hy - Math.cos(th) * c.J.thigh * s, need = kneeY - 0.06, sh = c.J.shin * s; const phi = need >= sh ? 0 : Math.acos(clamp(need / sh, -1, 1)); return th - phi; }
// k 0 standing .. 1 seated on a seat whose top is at `top`
function seat(c, k, top, o = {}) {
  const s = SC(c), sitY = (top + 0.48 * s) / s, th = 1.5 + (o.knees || 0);
  c.hips.position.y = lerp(c.hipY, sitY, k);
  const hy = c.hips.position.y * s, kn = kneeFor(c, hy, th * k);
  c.legs.forEach((l, i) => { l.rotation.x = -th * k + (o.splay ? 0 : 0); l.rotation.z = (i ? 1 : -1) * (o.splay || 0) * k; c.knee[i].rotation.x = Math.max(0, kn); });
  c.torso.rotation.x = (o.lean ?? -0.05) * k;
}
// kneeling on the back knee, the front foot planted (k 0..1)
function kneel(c, k, front = 0) {
  const s = SC(c), hy = lerp(c.hipY * s, c.J.thigh * s * 0.98 + 0.3, k);
  c.hips.position.y = hy / s;
  const f = c.legs[front], b = c.legs[1 - front];
  f.rotation.x = -1.35 * k; c.knee[front].rotation.x = kneeFor(c, hy, 1.35 * k);
  b.rotation.x = 0.12 * k; c.knee[1 - front].rotation.x = 1.55 * k;
}
// put the root so the hips land on `target` (after rotations are set)
function pinHips(c, target) { c.root.updateMatrixWorld(true); const h = c.hips.getWorldPosition(v3()); c.root.position.add(target.clone().sub(h)); c.root.updateMatrixWorld(true); }

// ---- when things happen (the reference's words) ----
function events() {
  return {
    cutB: 3.3, cutC: 7.767, cutD: 10.867, cutE: 14.9, cutF: 19.733, cutG: 23.467, cutH: 25.8, cutI: 30.067, cutJ: 33.4,
    standA: 2.0, idea: 2.48,                         // "being a genius caveman"
    hug: 3.45, lug0: 4.0, lug1: 6.55, drop: 6.95,    // "lug over a tree stump ... rock floor."
    works: 7.84, upC: 8.5, wide: 9.08, heavy: 9.95,  // "It works, but it's way too wide and heavy"
    carve0: 11.0, carve1: 12.95, upD: 13.25, clever: 14.0,
    complain: 15.2, leans: 16.9, tip: 17.12, flat: 17.62, grab: 17.75, insert: 18.25, seated: 18.95,
    head: 19.95, low: 21.5, yank: 22.62, thrown: 23.3,
    weld0: 23.55, swap: 24.3, pump: 24.66,
    sitH: 25.8, ouch: 26.86, pick: 27.9, place: 28.45, strap: 28.95,
    play: 30.07, comfy: 31.1, congrats: 32.62, end: 35.6,
  };
}

// ---- the stump on its way (shot B) ----
function stumpAt(t) {
  const E = EV, u = easeInOut(smooth(E.lug0, E.lug1, t)), p = lp3(TS, v3(0, 0, 0), u);
  const tilt = 0.28 * smooth(E.lug0 - 0.35, E.lug0, t) * (1 - smooth(E.lug1, E.drop, t)), wob = 0.06 * Math.sin(t * 9) * smooth(E.lug0, E.lug0 + 0.2, t) * (1 - smooth(E.lug1 - 0.2, E.lug1, t));
  return { p, tilt: tilt + wob, yaw: yawTo(TS, v3(0, 0, 0)) };
}

// ---- the caveman ----
function cave(t) {
  const c = W.cave, E = EV, s = SC(c), ch = W.chair;
  let fc = 'neutral', look = null, noBlink = false;
  if (t < E.cutB) {
    // on the cold rock floor, rubbing his sore rear; then up, finger raised: an idea
    const up = easeInOut(smooth(E.standA, E.standA + 0.45, t));
    place(c, v3(0.2, 0, 0.6), 0.15);
    const k = 1 - up, sy = 0.5 * s / s;
    c.hips.position.y = lerp(c.hipY, 0.5, k);
    c.legs.forEach((l, i) => { l.rotation.x = -1.45 * k; l.rotation.z = (i ? 1 : -1) * 0.16 * k; c.knee[i].rotation.x = 0.25 * k; });
    c.torso.rotation.x = -0.16 * k;
    // hands: one rubs the floor beside him, one rubs his back side; standing: the right hand up, index raised
    const rub = Math.sin(t * 9) * 0.12;
    c.arms[0].rotation.set(0.55 * k + rub * k, 0, -0.35 * k); c.arms[1].rotation.set(0.75 * k, 0, 0.25 * k); c.elbow[1].rotation.x = -0.6 * k;
    if (t > E.standA) { const g = smooth(E.idea - 0.25, E.idea, t); c.arms[0].rotation.x = lerp(c.arms[0].rotation.x, -2.75, g); c.arms[0].rotation.z = lerp(c.arms[0].rotation.z, 0.15, g); c.elbow[0].rotation.x = -0.35 * g; c.arms[1].rotation.z = 0.1; }
    fc = t < 1.45 ? 'pain' : t < E.standA ? 'sad' : t < E.idea - 0.1 ? 'surprised' : 'grin'; void sy;
    look = t < E.standA ? v3(0.2, 3, 12) : v3(0.4, 7.2, 10);
  } else if (t < E.cutC) {
    // lugs the stump over: hugs it, walks backwards dragging it, sets it down
    const st = stumpAt(t), dir = v3(Math.sin(st.yaw), 0, Math.cos(st.yaw));
    const pos = st.p.clone().add(dir.clone().multiplyScalar(2.15));
    const walking = t > E.lug0 && t < E.lug1;
    place(c, pos, st.yaw + Math.PI);
    const d = pos.distanceTo(TS.clone().add(dir.clone().multiplyScalar(2.15)));
    if (walking || t > E.lug0) walkLegs(c, -d, smooth(E.lug0, E.lug0 + 0.2, t) * (1 - smooth(E.lug1 - 0.15, E.lug1, t)), 0.42);
    c.torso.rotation.x = 0.32 * smooth(E.hug - 0.2, E.hug + 0.3, t) * (1 - 0.5 * smooth(E.drop, E.drop + 0.3, t)) - 0.1 * smooth(E.lug0, E.lug0 + 0.3, t) * (1 - smooth(E.lug1, E.drop, t));
    const hug = smooth(E.hug - 0.15, E.hug + 0.25, t) * (1 - smooth(E.drop + 0.05, E.drop + 0.45, t));
    const side = v3(-dir.z, 0, dir.x), mid = st.p.clone().add(v3(0, 1.75, 0)).add(dir.clone().multiplyScalar(1.0 - 1.2 * st.tilt));
    aimArm(c, 0, mid.clone().add(side.clone().multiplyScalar(1.25 * (nearArm(c, mid.clone().add(side)) === 0 ? 1 : -1))), hug);
    aimArm(c, 1, mid.clone().add(side.clone().multiplyScalar(1.25 * (nearArm(c, mid.clone().add(side)) === 1 ? 1 : -1))), hug);
    c.elbow.forEach((e) => { e.rotation.x = -0.55 * hug; });
    if (hug < 0.05) restArms(c, t);
    fc = t < E.lug0 ? 'focused' : t < E.lug1 ? 'pain' : 'happy'; noBlink = t > E.lug0 && t < E.lug1;
    look = t > E.lug0 - 0.2 && t < E.lug1 ? W.camPos : st.p.clone().add(v3(0, 1.5, 0));
    if (t > E.drop) look = W.camPos;
  } else if (t < E.cutD) {
    // sits: it works. Up again: too wide (arms spread across it) and heavy (hugs it, strains, can't lift it)
    const up = easeInOut(smooth(E.upC, E.upC + 0.4, t)), k = 1 - up;
    const seatP = v3(0, 0, -0.25), standP = v3(0.25, 0, -2.75);
    place(c, lp3(seatP, standP, up), 0);
    seat(c, k, SEAT, { lean: -0.06 });
    c.arms[0].rotation.set(-0.55 * k, 0, -0.35 * k); c.arms[1].rotation.set(-0.55 * k, 0, 0.35 * k); c.elbow.forEach((e) => { e.rotation.x = -0.5 * k; });
    // a happy bounce on the seat
    c.hips.position.y += 0.06 * Math.abs(Math.sin((t - E.cutC) * 7)) * k * (1 - smooth(E.works + 0.4, E.upC, t));
    fc = 'grin';
    if (t > E.upC) {
      const wd = smooth(E.wide - 0.15, E.wide + 0.2, t) * (1 - smooth(E.heavy - 0.3, E.heavy - 0.05, t));
      const hv = smooth(E.heavy - 0.2, E.heavy + 0.15, t);
      c.torso.rotation.x = 0.55 * hv; c.torso.rotation.x += -0.08 * wd;
      if (wd > 0.01) { const a = nearArm(c, v3(4, 2.6, -2.6)); aimArm(c, a, v3(4.2, 3.0, -2.4), wd); aimArm(c, 1 - a, v3(-3.7, 3.0, -2.4), wd); fc = 'skeptic'; }
      if (hv > 0.01) { const sq = Math.sin(t * 30) * 0.05 * hv; const a = nearArm(c, v3(2, 1, -1));
        aimArm(c, a, v3(1.45, 0.75 + sq, -0.7), hv); aimArm(c, 1 - a, v3(-1.45, 0.75 - sq, -0.7), hv); c.elbow.forEach((e) => { e.rotation.x = -0.4 * hv; });
        kneel(c, 0.35 * hv); c.hips.position.y += 0.04 * Math.sin(t * 28) * hv; fc = t > E.heavy + 0.35 ? 'pain' : 'angry'; noBlink = true; }
      if (wd < 0.01 && hv < 0.01) restArms(c, t);
    }
    look = t > E.heavy - 0.3 ? v3(0, 0.9, 0) : t > E.upC + 0.2 ? W.camPos : v3(0.5, 4.5, 9);
  } else if (t < E.cutE) {
    // kneels at the stump and carves: the stone axe swings, chips fly; then up, admiring: "Clever!"
    const up = easeInOut(smooth(E.upD, E.upD + 0.4, t)), k = 1 - up;
    place(c, lp3(v3(2.55, 0, 0.5), v3(2.6, 0, 1.4), up), lerp(-Math.PI / 2 + 0.2, -Math.PI / 2 + 0.75, up));
    kneel(c, k, 0);
    const sw = W.swing(t);   // 0 = up, 1 = struck
    const hitP = W.hitPoint(t);
    const hand = 0;
    const raised = hitP.clone().add(v3(0.9, 3.2, 0.2));
    aimArm(c, hand, lp3(raised, hitP.clone().add(v3(0.4, 0.4, 0)), sw), k); c.elbow[hand].rotation.x = -0.9 * (1 - sw) * k - 0.2 * k;
    aimArm(c, 1, hitP.clone().add(v3(-0.1, 0.9, -0.9)), 0.7 * k); c.elbow[1].rotation.x = -0.5 * k;
    c.torso.rotation.x = (0.3 + 0.12 * sw) * k;
    fc = 'focused'; look = hitP;
    if (up > 0) {
      // "Clever!": taps his temple, the other hand shows off the stool
      const g = smooth(E.clever - 0.3, E.clever, t);
      if (k < 0.99) restArms(c, t);
      { c.arms[0].rotation.set(-0.75 * g, 0, -0.95 * g); c.arms[1].rotation.set(-0.75 * g, 0, 0.95 * g); c.elbow.forEach((e) => { e.rotation.x = -0.3 * g; }); c.torso.rotation.x = -0.06 * g; }
      fc = t > E.clever - 0.2 ? 'smug' : 'happy'; look = t > E.clever - 0.2 ? W.camPos : v3(0, 1.8, 0);
    }
  } else if (t < E.cutF) {
    // watches the friend complain and fall; brings the backrest and slides it into the sockets
    const go = easeInOut(smooth(E.grab - 0.35, E.grab + 0.1, t));
    const p0 = v3(-3.3, 0, 1.4), p1 = v3(-2.0, 0, -1.55);
    place(c, lp3(p0, p1, go), lerp(Math.PI / 2 - 0.55, Math.PI / 2 + 0.25, go));
    if (go > 0 && go < 1) walkLegs(c, go * 3.0, 1, 0.4);
    restArms(c, t, 1);
    fc = t < E.tip ? 'skeptic' : t < E.grab ? 'shocked' : 'focused';
    look = t < E.grab ? headOf(W.bud) : v3(0, 3.2, -1.2);
    if (t >= E.grab - 0.05) { const b = W.backrestPose(t); aimArm(c, 0, b.l, 1); aimArm(c, 1, b.r, 1); c.elbow.forEach((e) => { e.rotation.x = -0.35; }); if (nearArm(c, b.l) !== 0) { aimArm(c, 1, b.l, 1); aimArm(c, 0, b.r, 1); } }
    if (t > E.seated) { fc = 'smug'; }
  } else if (t < E.cutG) {
    // beside the chair; grabs the friend's arm and throws him out
    place(c, v3(2.9, 0, -1.35), -1.0);
    restArms(c, t, 2);
    fc = t < E.low ? 'bored' : t < E.yank - 0.2 ? 'angry' : 'fury';
    look = headOf(W.bud);
    if (t > E.yank - 0.35) { const g = smooth(E.yank - 0.35, E.yank, t), pull = smooth(E.yank, E.thrown - 0.25, t);
      const hand = W.budHand || v3(1.2, 2.6, 0.3); aimArm(c, nearArm(c, hand), hand, g); c.torso.rotation.y = 0.6 * pull; c.torso.rotation.x = -0.1 * pull; }
  } else if (t < E.cutH) {
    // welds: kneeling at the seat with the torch, sparks; then stands and pumps the lever
    const up = easeInOut(smooth(E.pump - 0.2, E.pump + 0.25, t)), k = 1 - up;
    place(c, lp3(v3(2.5, 0, 0.75), v3(2.7, 0, 1.35), up), -Math.PI / 2 + lerp(0.25, 0.6, up));
    kneel(c, k, 1);
    const tip = v3(0.55 + 0.12 * Math.sin(t * 7), 0.62 + 0.1 * Math.sin(t * 5.3), 0.35 + 0.2 * Math.sin(t * 3.1));
    aimArm(c, 0, tip, k); c.elbow[0].rotation.x = -0.6 * k; aimArm(c, 1, v3(0.7, 1.3, -0.6), 0.6 * k);
    c.torso.rotation.x = 0.42 * k;
    fc = 'focused'; look = tip; noBlink = true;
    if (up > 0) { if (k < 0.99) restArms(c, t); const pumpK = smooth(E.pump, E.pump + 0.2, t); aimArm(c, 0, v3(0.7, W.chair.seatTop() - 0.5 + 0.2 * Math.sin((t - E.pump) * 9), 0.25), pumpK); fc = 'grin'; look = v3(0, 2.4, 0); noBlink = false; }
  } else if (t < E.cutI) {
    // sits on the gas-lift chair and swivels; ouch: jumps up holding his rear; straps the pillow on
    const top = ch.seatTop(), up = easeOut(smooth(E.ouch, E.ouch + 0.2, t)), k = 1 - up;
    const swiv = 0.35 * Math.sin((t - E.sitH) * 3.2) * (1 - smooth(E.ouch - 0.6, E.ouch - 0.2, t));
    const pPick = v3(2.9, 0, 0.9), stand = lp3(v3(1.9, 0, 1.0), pPick, smooth(E.pick - 0.4, E.pick, t)), stand2 = lp3(stand, v3(1.55, 0, 1.75), smooth(E.place - 0.35, E.place, t));
    place(c, lp3(v3(0, 0, -0.2), stand2, up), lerp(swiv, -Math.PI / 2 + 0.6 + 0.3 * smooth(E.place - 0.35, E.place, t), up));
    seat(c, k, top, { lean: -0.08 });
    c.arms[0].rotation.set(-0.5 * k, 0, -0.3 * k); c.arms[1].rotation.set(-0.5 * k, 0, 0.3 * k); c.elbow.forEach((e) => { e.rotation.x = -0.5 * k; });
    // the hop: up in the air, both hands on his rear
    const hop = Math.sin(Math.PI * smooth(E.ouch, E.ouch + 0.45, t)) * 1.4;
    c.root.position.y += hop;
    fc = t < E.ouch - 0.45 ? 'happy' : t < E.ouch ? 'surprised' : t < E.pick ? 'pain' : t < E.strap + 0.3 ? 'focused' : 'happy';
    noBlink = t > E.ouch - 0.45 && t < E.ouch + 0.8;
    if (up > 0.01 && t < E.pick - 0.3) { const back = c.hips.localToWorld(v3(0, -0.4, -1.0)); aimArm(c, 0, back.clone().add(v3(0.5, 0, 0)), up); aimArm(c, 1, back.clone().add(v3(-0.5, 0, 0)), up); c.elbow.forEach((e) => { e.rotation.x = -1.0 * up; }); c.torso.rotation.x = -0.15 * up; }
    if (t >= E.pick - 0.3) { const pl = W.pillowPose(t), g = smooth(E.pick - 0.3, E.pick, t) * (1 - smooth(E.strap + 0.2, E.strap + 0.5, t));
      c.torso.rotation.x = 0.35 * g * (1 - smooth(E.place, E.place + 0.2, t)) + 0.25 * smooth(E.place, E.place + 0.2, t) * g;
      aimArm(c, 0, pl.clone().add(v3(0, 0.3, 0.9)), g); aimArm(c, 1, pl.clone().add(v3(0, 0.3, -0.9)), g); c.elbow.forEach((e) => { e.rotation.x = -0.4 * g; });
      if (g < 0.98) { const r = 1 - g; c.arms[0].rotation.x *= 1; void r; }
      look = pl; }
    if (t > E.strap + 0.5) { restArms(c, t); look = W.camPos; fc = 'smug'; }
    if (!look) look = up > 0.2 ? W.camPos : v3(2, 4, 8);
  } else {
    // at the desk, gaming; leans back, comfortable
    const top = ch.seatTop();
    place(c, v3(0, 0, 0.2), Math.PI);
    seat(c, 1, top, { lean: lerp(0.06, -0.14, smooth(E.comfy, E.comfy + 0.6, t)) });
    const kb = W.keyboard, typ = Math.sin(t * 17) * 0.05, typ2 = Math.sin(t * 19 + 1) * 0.05;
    aimArm(c, 0, kb.clone().add(v3(0.55, 0.15 + typ, 0)), 1); aimArm(c, 1, kb.clone().add(v3(-0.55, 0.15 + typ2, 0)), 1); c.elbow.forEach((e) => { e.rotation.x = -0.25; });
    fc = t < E.comfy ? 'focused' : t < E.cutJ ? 'happy' : 'grin'; look = W.screenP;
    if (t > E.cutJ + 0.3) { const g = smooth(E.cutJ + 0.3, E.cutJ + 0.8, t); lookAtP(c, W.camPos, g); look = null; }
  }
  if (look) lookAtP(c, look, 1, 1.2);
  face(c, fc, t, 0.3, { noBlink });
  c.root.updateMatrixWorld(true);
}

// ---- the friend ----
function bud(t) {
  const c = W.bud, E = EV, s = SC(c);
  if (t < E.cutE) { c.root.visible = false; return; }
  let fc = 'neutral', look = W.camPos, viseme;
  const talk = (i) => (t > L(i).start && t < L(i).end ? visemeAt('blah blah ugh no no blah', L(i).start, L(i).end, t) : undefined);
  if (t < E.cutF) {
    // seated on the stool, complaining with his hands; leans back... and over he goes, onto his back with his legs on the stool
    place(c, v3(0, 0, -0.2), 0);
    seat(c, 1, SEAT, { lean: -0.04 });
    const wav = (ph) => Math.sin((t - E.complain) * 5.5 + ph);
    c.arms[0].rotation.set(-0.9 - 0.45 * wav(0), 0, -0.3); c.arms[1].rotation.set(-0.9 - 0.45 * wav(2), 0, 0.3); c.elbow.forEach((e, i) => { e.rotation.x = -0.9 - 0.3 * wav(i * 2); });
    fc = 'angry'; viseme = t < E.leans ? talk(3) : undefined;
    const lean = smooth(E.leans - 0.1, E.tip, t), tip = easeOut(smooth(E.tip, E.flat, t)) ** 1.2;
    if (lean > 0 || tip > 0) {
      const rx = -0.35 * lean - 1.2 * tip;
      c.torso.rotation.x = -0.04 - 0.1 * lean;
      c.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, -2.6, smooth(E.tip, E.tip + 0.25, t)); a.rotation.z = (i ? 1 : -1) * lerp(0.3, 0.9, tip); });
      // the body tips about the back edge of the seat, then drops to the floor behind it
      c.root.rotation.x = rx;
      const hip0 = v3(0, (SEAT + 0.48 * s), -0.2), hip1 = v3(0, 0.55, -2.55);
      const hp = lp3(hip0, hip1, tip); hp.y += 0.5 * Math.sin(Math.PI * tip) * (1 - tip);
      pinHips(c, hp.add(v3(0, 0, -0.35 * lean * (1 - tip))));
      fc = tip > 0.05 ? 'shocked' : 'surprised';
      if (t > E.flat + 0.25) { fc = 'dizzy'; c.neck.rotation.y = 0.3 * Math.sin(t * 3); }
    }
  } else if (t < E.cutG) {
    // in the chair with the backrest: still complaining, head in his hands; "too low!", both arms up; yanked out and thrown
    const thr = smooth(E.yank, E.thrown, t);
    place(c, v3(0, 0, -0.05), 0);
    seat(c, 1, SEAT, { lean: -0.16, knees: 0.12 });
    const hd = smooth(E.head - 0.2, E.head + 0.2, t) * (1 - smooth(E.low - 0.35, E.low - 0.05, t)), lo = smooth(E.low - 0.25, E.low + 0.05, t);
    const hh = headOf(c);
    if (hd > 0) { aimArm(c, 0, hh.clone().add(v3(0.75, 0.15, 0.2)), hd); aimArm(c, 1, hh.clone().add(v3(-0.75, 0.15, 0.2)), hd); c.elbow.forEach((e) => { e.rotation.x = -1.3 * hd; }); c.neck.rotation.z = 0.12 * Math.sin(t * 6) * hd; }
    if (lo > 0) { const sh = 0.15 * Math.sin(t * 16); c.arms[0].rotation.set(-2.7 + sh, 0, -0.35); c.arms[1].rotation.set(-2.7 - sh, 0, 0.35); c.elbow.forEach((e) => { e.rotation.x = -0.25; }); }
    if (hd <= 0 && lo <= 0) { c.arms[0].rotation.set(-0.7, 0, -0.3); c.arms[1].rotation.set(-0.7, 0, 0.3); c.elbow.forEach((e) => { e.rotation.x = -0.6; }); }
    fc = t < E.head ? 'angry' : t < E.low ? 'cry' : 'fury'; viseme = t < E.yank ? talk(4) : undefined;
    c.root.updateMatrixWorld(true); W.budHand = c.elbow[1].localToWorld(v3(0, -c.J.fa, 0));
    if (t > E.yank) {
      // flung out to the caveman's side and beyond, tumbling
      c.arms[1].rotation.set(-1.4, 0, 0.9); c.legs.forEach((l, i) => { l.rotation.x = -1.2 + 0.5 * Math.sin(t * 20 + i * 3); });
      c.root.rotation.set(0, 0, 1.9 * thr);
      const hp = lp3(v3(0, SEAT + 0.5, -0.05), v3(-6.8, 0.9, 1.6), thr); hp.y += 3.2 * Math.sin(Math.PI * thr);
      pinHips(c, hp); fc = 'scream';
    }
  } else if (t < E.cutJ) {
    c.root.visible = false; return;
  } else {
    // the end: sulking on the ground behind, arms crossed
    place(c, v3(5.2, 0, 2.2), Math.PI - 0.35);
    c.hips.position.y = 0.5; c.legs.forEach((l, i) => { l.rotation.x = -1.25; l.rotation.z = (i ? 1 : -1) * 0.25; c.knee[i].rotation.x = 1.1; });
    aimArm(c, 0, c.root.localToWorld(v3(0.6, 2.2, 1.2)), 1); aimArm(c, 1, c.root.localToWorld(v3(-0.6, 2.25, 1.2)), 1); c.elbow.forEach((e) => { e.rotation.x = -1.7; });
    fc = 'angry'; look = W.cave.root.position.clone().add(v3(0, 3.5, 0));
  }
  if (look && t < E.tip) lookAtP(c, look, 1, 1.1);
  face(c, fc, t, 0.8, { viseme });
  c.root.updateMatrixWorld(true);
}

// ---- the chair and the props through the story ----
function props(t) {
  const E = EV, ch = W.chair;
  const st = { wide: 1, back: 0, backDrop: 0, lift: 0, rise: 0, pillow: 0, pillowIn: 0, backAt: null, pillowAt: null };
  ch.visible = true; ch.rotation.set(0, 0, 0); ch.position.set(0, 0, 0);
  if (t < E.cutB) ch.visible = false;
  else if (t < E.cutC) { const s = stumpAt(t); ch.position.copy(s.p); ch.rotation.set(0, s.yaw, 0); ch.rotateX(-s.tilt); }
  if (t >= E.cutD) st.wide = 1 - W.carved(t);
  if (t >= E.cutE) st.wide = 0;
  if (t >= E.grab - 0.05 && t < E.cutF) { const b = W.backrestPose(t); st.backAt = b.at; }
  if (t >= E.cutF) st.back = 1;
  if (t >= E.cutG) { const sw = smooth(E.swap - 0.05, E.swap + 0.05, t); st.lift = sw; st.rise = 0.55 * easeOut(smooth(E.pump, E.pump + 0.9, t)) + 0.08 * Math.sin((t - E.pump) * 9) * smooth(E.pump, E.pump + 0.2, t) * (1 - smooth(E.pump + 0.7, E.pump + 1.0, t)); }
  if (t >= E.cutH) { st.lift = 1; st.rise = 0.55; }
  if (t >= E.cutH && t < E.cutI) { if (t < E.place + 0.3) st.pillowAt = { p: W.pillowPose(t), r: [0, 0.4 * (1 - smooth(E.pick, E.place, t)), 0] }; else st.pillow = 1; st.pillowIn = t > E.strap ? 1 : 0; }
  if (t >= E.cutI) { st.pillow = 1; st.pillowIn = 1; ch.rotation.y = Math.PI; ch.position.set(0, 0, 0.2); }
  ch.set(st);
  // carving: the axe in his hand; chips at each strike
  W.axe.visible = t >= E.cutD && t < E.upD + 0.15;
  if (W.axe.visible) { const c = W.cave; c.root.updateMatrixWorld(true); W.axe.position.copy(c.elbow[0].localToWorld(v3(0, -c.J.fa + 0.05, 0))); const dirA = c.elbow[0].localToWorld(v3(0, -c.J.fa - 1, 0)).sub(W.axe.position); W.axe.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(0, 1, 0)); W.axe.lookAt(W.axe.position.clone().add(dirA)); W.axe.rotateX(Math.PI / 2); W.axe.translateY(0.55); }
  // welding: the torch, its light and sparks
  W.torch.visible = t >= E.cutG && t < E.pump - 0.1;
  if (W.torch.visible) { const c = W.cave; c.root.updateMatrixWorld(true); W.torch.position.copy(c.elbow[0].localToWorld(v3(0, -c.J.fa + 0.05, 0))); const d = c.elbow[0].localToWorld(v3(0, -c.J.fa - 1, 0)).sub(W.torch.position); W.torch.lookAt(W.torch.position.clone().add(d)); W.torch.rotateX(Math.PI / 2); }
  const welding = t >= E.weld0 && t < E.swap + 0.1;
  W.weldLight.intensity = welding ? 26 * (0.6 + 0.4 * Math.abs(noise1(t * 40))) : 0;
  if (welding) { W.torch.updateMatrixWorld(true); W.weldLight.position.copy(W.torch.localToWorld(v3(0, 1.1, 0))).add(v3(0.3, 0.2, 0.3)); }
  W.chips.update(t); W.sparks.update(t);
  // the backrest leans on the rock until grabbed; the pillow sits on the boulder until picked up
  W.fire.update(t); W.dust.forEach((d) => d.update(t));
  W.desk.visible = t >= E.cutI; W.desk.children.forEach(() => {});
  // the felled trunk's stump top shows a fresh cut once the stump is gone (shot B onward)
}

// ---- shots ----
function shots() {
  const E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  add('floor', 0, (u) => ({ pos: lp3(v3(1.2, 3.3, 14.0), v3(1.0, 3.4, 12.6), easeInOut(u)), look: v3(0.2, 3.0, 0.4), fov: 50 }));
  add('lug', E.cutB, (u, t) => { const s = stumpAt(t), m = s.p.clone().add(v3(1.0, 0, 0)); return { pos: v3(m.x - 8.0, 4.6, m.z + 13.0), look: v3(m.x + 0.6, 2.3, m.z - 0.4), fov: 48 }; });
  add('works', E.cutC, (u) => ({ pos: lp3(v3(-1.6, 3.9, 16.0), v3(-1.0, 3.8, 14.6), u), look: v3(0.3, 2.6, -0.6), fov: 50 }));
  add('carve', E.cutD, (u) => { const a = lerp(0.62, 0.42, easeInOut(u)), d = 15; return { pos: v3(Math.sin(a) * d + 0.6, 4.4, Math.cos(a) * d), look: v3(1.1, 1.9, 0.2), fov: 48 }; });
  add('fall', E.cutE, (u) => ({ pos: lp3(v3(14.0, 4.8, 11.0), v3(13.0, 4.6, 10.0), u), look: v3(-0.6, 2.0, -1.0), fov: 56 }));
  add('toolow', E.cutF, (u, t) => { const k = smooth(E.yank - 0.1, E.thrown, t); return { pos: lp3(v3(1.6, 3.8, 15.0), v3(-2.6, 4.2, 17.0), k), look: lp3(v3(0.9, 2.7, -0.4), v3(-3.4, 2.5, 0.4), k), fov: 50 }; });
  add('weld', E.cutG, (u) => ({ pos: lp3(v3(-8.0, 3.4, 10.5), v3(-7.0, 3.6, 11.4), easeInOut(u)), look: v3(0.8, 1.8, 0.2), fov: 48 }));
  add('pillow', E.cutH, (u) => ({ pos: lp3(v3(-1.0, 4.0, 16.0), v3(-0.4, 3.9, 14.8), u), look: v3(0.9, 2.9, 0.3), fov: 50 }));
  add('game', E.cutI, (u) => ({ pos: lp3(v3(6.2, 7.2, 8.4), v3(5.5, 7.0, 7.6), easeInOut(u)), look: lp3(v3(0, 3.8, -2.0), v3(0, 4.2, -2.8), u), fov: 50 }));
  add('invented', E.cutJ, (u) => ({ pos: lp3(v3(3.6, 8.2, -15.5), v3(4.6, 10.6, -20.0), easeInOut(u)), look: lp3(v3(-0.8, 3.4, -1.6), v3(-1.0, 3.0, -2.0), u), fov: 52 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  const E = EV;
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { name: 'thumb', pos: v3(1.0, 3.6, 11.2), look: v3(0.4, 3.2, 0), fov: 50 };
  W.camPos = sh.pos.clone();
  { const cp = ctx.TL.captions.find((x) => t >= x.start && t < x.end); ctx.cap.style.fontSize = cp && cp.text.length > 12 ? '84px' : ''; }
  applyEnv(ctx, SUN);
  U.uTime.value = t;
  props(t);
  bud(t);      // first: the caveman reads the friend's hand
  cave(t);
  props(t);    // again: the axe / torch / backrest follow the caveman's hands
  ctx.scene.updateMatrixWorld(true);
  const flash = 0.55 * smooth(E.swap - 0.04, E.swap, t) * (1 - smooth(E.swap + 0.02, E.swap + 0.22, t));
  frame(ctx, t, sh, { steady: true, shake: t > E.tip && t < E.flat + 0.15 ? 0.25 : t > E.thrown - 0.25 && t < E.thrown + 0.1 ? 0.2 : 0, shadowSpan: 36, shadows: true, flash, flashColor: '#dff2ff' });
  return sh.name;
}

// ---- the set ----
async function buildSet(scene) {
  // grass all round, a flagstone floor where he lives (the "cold rock floor")
  const grassM = surf('grass', '#6aa64a', { roughness: 0.95 }), rockM = gravelMaterial();
  const gg = new THREE.PlaneGeometry(900, 900); { const p = gg.attributes.position, uv = gg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 12, p.getY(i) / 12); }
  const ground = new THREE.Mesh(gg, grassM); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  { const n = 64, sh = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = 15 + 2.2 * Math.sin(a * 3 + 1) + 1.2 * Math.sin(a * 7); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const g = new THREE.ShapeGeometry(sh, 8); { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 14, p.getY(i) / 14); }
    const m = new THREE.Mesh(g, rockM); m.rotation.x = -Math.PI / 2; m.position.set(-2, 0.03, -2); m.receiveShadow = true; scene.add(m); }
  // pebbles and twigs on the floor
  { const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(41), list = [];
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 3 + Math.sqrt(r()) * 12; list.push({ x: -2 + Math.cos(a) * d, z: -2 + Math.sin(a) * d, ry: r() * 6, s: 0.12 + r() * 0.18 }); }
    pfMany('medium-rock-e08405', list.filter((p) => Math.hypot(p.x, p.z) > 3.4 && Math.hypot(p.x - TS.x, p.z - TS.z) > 2.5), scene);
    const twig = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.9 });
    for (let i = 0; i < 28; i++) { const a = r() * 6.28, d = 4 + r() * 11, m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9 + r() * 1.2, 5), twig); m.position.set(-2 + Math.cos(a) * d, 0.08, -2 + Math.sin(a) * d); m.rotation.set(0, r() * 6, Math.PI / 2); m.castShadow = true; if (Math.hypot(m.position.x, m.position.z) > 3.5) scene.add(m); } }
  // the cliffs behind (north), boulders round the floor
  pf('ruined-lair-wall-176561', { x: -9, z: -30, s: 3.2, ry: 0.15, parent: scene });
  pf('ruined-lair-wall-176561', { x: 6, z: -31, s: 3.6, ry: -0.1, parent: scene });
  pf('ruined-lair-wall-176561', { x: 21, z: -27, s: 3.0, ry: -0.5, parent: scene });
  pf('ruined-lair-wall-176561', { x: -24, z: -26, s: 3.0, ry: 0.55, parent: scene });
  pf('cliff-perch-ledge-afb065', { x: -15, z: -22, s: 1.15, ry: 0.4, parent: scene });
  pf('cliff-perch-ledge-afb065', { x: 14, z: -21, s: 1.0, ry: 2.6, parent: scene });
  pf('cliff-perch-ledge-afb065', { x: 30, z: -10, s: 1.3, ry: 1.8, parent: scene });
  pf('cliff-perch-ledge-afb065', { x: -34, z: -8, s: 1.2, ry: -1.2, parent: scene });
  pf('large-coastal-boulder-a2cab1', { x: 8.5, z: -15, s: 1.4, ry: 0.4, parent: scene });
  pf('rock-outcrop-158ac3', { x: -6.5, z: -14, s: 1.1, ry: 0.8, parent: scene });
  pf('rock-outcrop-158ac3', { x: 15, z: -6, s: 0.9, ry: 2.2, parent: scene });
  pf('fern-covered-boulder-2e0375', { x: 13.5, z: -3.0, s: 1.0, ry: -0.6, parent: scene });
  pf('fern-covered-boulder-2e0375', { x: -23, z: -2, s: 1.2, ry: 0.9, parent: scene });
  pf('large-boulder-a29b99', { x: 5.5, z: -4.2, s: 0.75, ry: 0.3, parent: scene });
  pf('large-boulder-a29b99', { x: -12, z: -7, s: 0.8, ry: 2.3, parent: scene });
  W.rock = pf('garden-rock-7f5d60', { x: 5.6, z: -1.8, s: 1.2, ry: 1.1, parent: scene });
  // the hut, the oak the stump was cut from (and the rest of it lying felled), more oaks and bushes
  pf('thatched-cottage-0e63f5', { x: -19, z: -13, s: 0.9, ry: 0.75, parent: scene });
  pf('oak-tree-50ee7c', { x: -16.5, z: -8.5, s: 1.25, ry: 0.2, parent: scene });
  pf('broadleaf-oak-997c22', { x: 19, z: -15, s: 1.15, ry: 1.0, parent: scene });
  pf('broadleaf-oak-997c22', { x: 24, z: 9, s: 1.0, ry: 2.0, parent: scene });
  pf('oak-tree-50ee7c', { x: -26, z: 14, s: 1.1, ry: 2.4, parent: scene });
  pfMany('berry-bush-ee4812', [{ x: -9, z: -11, s: 1.1 }, { x: 13, z: -10, s: 1.0 }, { x: -24, z: 10, s: 1.2 }, { x: 12, z: 17, s: 1.0 }, { x: 18, z: -2, s: 1.1 }, { x: -22, z: -4, s: 1.0 }].map((p, i) => ({ ...p, ry: i * 1.7 })), scene);
  // the south (behind the camera until the last shot): oaks, pines and a second rock line
  { const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7), oaks = [], pines = [];
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 34 + r() * 40, p = { x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * 6, s: 0.9 + r() * 0.5 }; if (p.z < -24) continue; (i % 3 ? oaks : pines).push(p); }
    pfMany('broadleaf-oak-997c22', oaks, scene); pfMany('twisted-pine-on-a-525dc7', pines, scene);
    for (let i = 0; i < 5; i++) pf('cliff-perch-ledge-afb065', { x: -40 + i * 20 + r() * 6, z: 58 + r() * 10, s: 1.6 + r() * 0.5, ry: r() * 6, parent: scene }); }
  { const bark = W.chair.parts.slab.children[0].material, trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 13, 28), bark); trunk.rotation.set(0, 0, Math.PI / 2); trunk.rotation.y = 0.5; trunk.position.set(-17.5, 1.6, -1.5); trunk.castShadow = trunk.receiveShadow = true; scene.add(trunk);
    const cut = new THREE.Mesh(new THREE.CircleGeometry(1.55, 28), W.chair.parts.slab.children[1].material); cut.position.copy(trunk.position).add(v3(Math.cos(0.5) * 6.5, 0, -Math.sin(0.5) * 6.5)); cut.rotation.y = Math.PI / 2 + 0.5; scene.add(cut); }
  // the campfire, burning
  pf('stone-ring-campfire-8a0c6f', { x: 8.5, z: -8.5, s: 1.2, parent: scene });
  W.fire = flame(scene, { pos: v3(8.5, 0.45, -8.5), size: 1.1, intensity: 22, seed: 3 });
  // the easter eggs: the two song covers as hide-framed pictures on the cliff foot, a stone tablet carved TOY FAN TV
  { const ld = new THREE.TextureLoader(), frameM = new THREE.MeshStandardMaterial({ color: '#6e4a2c', roughness: 0.9 });
    const art = async (src, x, y, z, ry, sz) => { const tx = await ld.loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group();
      const fr = new THREE.Mesh(new THREE.BoxGeometry(sz + 0.3, sz + 0.3, 0.14), frameM); fr.castShadow = true; g.add(fr);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 })); pic.position.z = 0.08; g.add(pic);
      g.position.set(x, y, z); g.rotation.set(-0.12, ry, 0.04); scene.add(g); };
    await art('/web/assets/eggs/llamacorn.jpg', -3.6, 1.15, -12.4, 0.15, 1.7);
    await art('/web/assets/eggs/roblox_song.jpg', -1.2, 1.1, -12.7, -0.1, 1.6);
    const st = sign('TOY FAN TV', { w: 2.4, h: 0.8, bg: '#8f8a83', fg: '#4a4540' }); st.position.set(6.8, 0.75, -9.6); st.rotation.set(-0.25, -0.5, 0); scene.add(st); }
  // sun motes and a few drifting seeds
  W.dust = [dust(scene, { count: 260, color: '#fff3c8', size: 40, height: 10, centre: v3(0, 4, 0), pointSize: 0.16, amount: 0.8, seed: 5 })];
}

function gamingCorner(scene) {
  const g = new THREE.Group(); scene.add(g);
  const desk = pf('office-desk-021eb3', { x: 0, z: DESK_Z, s: DS, ry: 0, parent: g });
  const db = new THREE.Box3().setFromObject(desk), top = db.max.y;
  const mon = pf('desk-monitor-32cfce', { x: 0, y: top, z: DESK_Z - 0.6, s: DS, ry: 0, parent: g });
  const mb = new THREE.Box3().setFromObject(mon), ms = mb.getSize(v3()), mc = mb.getCenter(v3());
  // our own screen over the monitor's face, with the game on it
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(ms.x * 0.92, ms.x * 0.92 * 9 / 16), new THREE.MeshBasicMaterial({ map: gameScreen() }));
  scr.position.set(mc.x, mb.max.y - ms.y * 0.42 + 0.05, mb.max.z + 0.02); scr.userData.noAO = true; g.add(scr);
  W.screenP = scr.position.clone();
  const tower = pcTower(); tower.position.set(db.min.x + 0.9, top, DESK_Z - 0.4); tower.rotation.y = Math.PI / 2 + 0.3; tower.scale.setScalar(0.85); g.add(tower);
  // keyboard and mouse
  const kbM = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.5 });
  const kb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.72), kbM); kb.position.set(0, top + 0.05, db.max.z - 0.75); kb.castShadow = true; g.add(kb);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a5cff').multiplyScalar(0.9) })); keys.rotation.x = -Math.PI / 2; keys.position.set(0, top + 0.105, db.max.z - 0.75); g.add(keys);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), kbM); mouse.scale.set(1, 0.5, 1.4); mouse.position.set(-1.6, top + 0.08, db.max.z - 0.7); g.add(mouse);
  W.keyboard = kb.position.clone();
  console.warn('desk', JSON.stringify({ top: +top.toFixed(2), front: +db.max.z.toFixed(2), mon: mb.min.toArray().concat(mb.max.toArray()).map((x) => +x.toFixed(2)) }));
  return g;
}

export async function setup() {
  ctx = await initStage('ep701', { look: 'pro', avatars: Object.values(AV).map((a) => a[0]), models: [] }); L = ctx.L;
  EV = events();
  await loadAlti(['neutral', 'pain', 'sad', 'surprised', 'grin', 'focused', 'happy', 'skeptic', 'angry', 'smug', 'shocked', 'dizzy', 'bored', 'fury', 'cry', 'scream', 'blink']);
  await loadPF(PF_IDS);
  const { scene, camera } = ctx; camera.far = 3000; camera.near = 0.1; camera.updateProjectionMatrix();
  U.skinGlow = 0.1;
  const mk = (av, scale, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.cave = mk(AV.cave[0], AV.cave[1], '#e9b98f'); W.bud = mk(AV.bud[0], AV.bud[1], '#8a5a3c');
  // the caveman in a full fur suit (everything but hands and head); the friend in leopard print, his own dark skin kept
  await retexXY(W.cave, (src) => /Torso|Arm|Leg|Foot|Hand/.test(src), (r, g, b, x, y, src, w) => (/Foot/.test(src) ? [70, 46, 30] : /Hand/.test(src) ? (isSkin(r, g, b) ? null : [233, 185, 143]) : furAt(x, y, w)));
  await retexXY(W.bud, (src) => /Torso|UpperArm|Leg|Foot/.test(src), (r, g, b, x, y, src, w) => (/Foot/.test(src) ? [92, 64, 38] : (r + g + b > 45 && isSkin(r, g, b)) ? null : leopardAt(x, y, w)));
  W.chair = chair({ seat: SEAT }); scene.add(W.chair); W.chair.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  W.axe = stoneAxe(); scene.add(W.axe); W.torch = weldTorch(); scene.add(W.torch);
  W.weldLight = new THREE.PointLight('#bfe2ff', 0, 14, 1.6); scene.add(W.weldLight);
  { for (const k of ['cave', 'bud']) { const c = W[k]; place(c, v3(0, 0, 0), 0); c.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(c.root); console.warn('size', k, bb.min.toArray().concat(bb.max.toArray()).map((x) => +x.toFixed(2)).join(','), 'hipY', c.hipY.toFixed(2), 'J', JSON.stringify(c.J)); } }
  await buildSet(scene);
  W.desk = gamingCorner(scene);
  { const bb = new THREE.Box3().setFromObject(W.rock); W.rockTop = v3(W.rock.position.x - 0.2, bb.max.y + 0.05, W.rock.position.z); }
  // carving: strikes every 0.32 s, each takes a slice off; the hit point walks round the stump
  const strikes = []; for (let s = EV.carve0; s < EV.carve1 - 0.05; s += 0.32) strikes.push(s);
  W.swing = (t) => { const i = strikes.findIndex((s) => t < s + 0.32); if (i < 0) return 0; const u = (t - strikes[i]) / 0.32; return u < 0 ? 0 : u < 0.35 ? easeOut(u / 0.35) : 1 - smooth(0.35, 1, u); };
  W.carved = (t) => clamp(strikes.filter((s) => t >= s + 0.11).length / strikes.length);
  W.hitPoint = (t) => { const k = W.carved(t), r = lerp(1.7, 1.0, k); return v3(r * 0.92, lerp(0.95, 0.5, (strikes.findIndex((s) => t < s + 0.32) % 3) / 2), r * 0.35); };
  W.chips = particles(scene, strikes.map((s, i) => ({ t0: s + 0.11, p: v3(1.5 - 0.5 * i / strikes.length, 0.8, 0.4), dir: v3(4.5, 5.5, 2.5 * Math.sin(i)), spread: 5, n: 9, jit: 0.02 })), { kind: 'chips', life: 2 });
  { const ev = []; for (let s = EV.weld0; s < EV.swap; s += 0.06) ev.push({ t0: s, p: v3(0.55 + 0.12 * Math.sin(s * 7), 0.62 + 0.1 * Math.sin(s * 5.3), 0.35 + 0.2 * Math.sin(s * 3.1)), dir: v3(1.5, 3, 2.5), spread: 9, n: 7, jit: 0.05 });
    W.sparks = particles(scene, ev, { kind: 'sparks', life: 0.5, g: 30 }); }
  // the backrest: leaning on the boulder at the right until grabbed, then lifted over the seat and pushed down into its sockets
  W.backrestPose = (t) => {
    const E = EV, lean = { p: v3(-4.5, 0.2, -2.5), r: [0, 1.1, 0.42] }, over = { p: v3(0, SEAT + 2.9, -1.1), r: [-0.12, 0, 0] }, home = { p: v3(0, SEAT - 0.27, -1.1), r: [-0.12, 0, 0] };
    const a = easeInOut(smooth(E.grab, E.insert, t)), b = easeInOut(smooth(E.insert, E.seated, t));
    const p = lp3(lp3(lean.p, over.p, a), home.p, b); p.y += 1.2 * Math.sin(Math.PI * a);
    const r = [0, 1, 2].map((i) => lerp(lerp(lean.r[i], over.r[i], a), home.r[i], b));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), top = p.clone().add(v3(0, 2.2, 0).applyQuaternion(q));
    return { at: t < E.grab ? lean : { p, r }, l: top.clone().add(v3(0.75, 0, 0).applyQuaternion(q)), r: top.clone().add(v3(-0.75, 0, 0).applyQuaternion(q)) };
  };
  // the pillow: on the boulder until picked up, carried, set on the seat
  W.pillowPose = (t) => { const E = EV, rest = W.rockTop.clone(), held = v3(2.0, 3.6, 1.7), seatP = v3(0, W.chair.seatTop() + 0.02, 0.05);
    return lp3(lp3(rest, held, easeInOut(smooth(E.pick, E.pick + 0.35, t))), seatP, easeInOut(smooth(E.place - 0.1, E.place + 0.35, t))); };
  W.camPos = v3(0, 4, 12);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0025, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.85, maxEx: 1.3, local: 0.22 });
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep701 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, 9.0, EV);
}
