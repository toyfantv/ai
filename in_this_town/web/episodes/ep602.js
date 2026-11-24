// GHOST-02 "The Crying Woman" (Ghost Stories Around the World, video 2: Mexico, a fictional adaptation of La Llorona). ~43 s, 9:16.
// Mateo hears his little sister Sofia crying by the river; he follows the voice. A woman in white stands on the water. A video call
// from home: Sofia is in Grandma's room, she never left the house. He runs home; Grandma bolts the door; "Your sister is sleeping in
// my room." Water seeps from under Sofia's empty door, and in the puddle a white dress stands where nobody is. "Mateo... I'm scared."
// The ghost's lines are Sofia's own voice (the last line is the very take of the first one at the window). No death is shown.
// Sets and props: engine/cryingriver.js. The river and the puddle are one planar mirror pass (the woman's dress in the water, and in
// the puddle only in the reflection). The sky is Ponlai's midnight plates at infinity (episode 401's). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
// (house shots: add 900 to x), ?dbgchar=name,az,dy,dist, ?shot=<name> to hold one shot's staging.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, noise1, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, NIGHT } from '../engine/stage.js';
import { dust } from '../engine/atmos.js';
import { jointify } from '../engine/infinitetower.js';
import { loadArt } from '../engine/elevator.js';
import { loadPF } from '../engine/shadowtown.js';
import { torch as makeTorch } from '../engine/watchhut.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { RIVER_PF, HOUSE, FARM, IN, groundY, riverGround, planeMirror, riverWater, puddle, dressRiver, farmOutside, adobeHouse, ghostHair, shawl, phone as makePhone } from '../engine/cryingriver.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const AV = { mateo: ['farm_grayson', 0.93], sofia: ['farm_ep33_girl', 0.62], grandma: ['farm_grandma', 0.9], woman: ['farm_ep28_gown', 1.0] };
const SKIN = { mateo: '#c98e62', sofia: '#c98e62', grandma: '#c08a66', woman: '#d8dce4' };
const HX = HOUSE.x;
const hv = (x, y, z) => v3(x + HX, y, z);   // a point in the house's frame

// palettes: the river by moonlight (bright enough to read on a phone), the warm evening room, the house at night
const RIVER = { ...NIGHT, ...P({ top: '#0a1430', horizon: '#1c2a52', haze: '#152040', sunColor: '#c4d4ff', hemiSky: '#4a5f9c', hemiGround: '#1e2a1e' }),
  sunDir: v3(0.12, 0.55, 0.83), sunI: 2.3, sunDisc: 0, hemiI: 0.75, amb: 0.3, envI: 0.32, exposure: 1.1, bloom: 0.0, vig: 0, saturation: 1.12, contrast: 1.0,
  clarity: 0.32, bounce: 0.1, fogNear: 260, fogFar: 900, stars: 0, moon: 0, win: 0, lamp: 0 };
const EVE = { ...RIVER, ...P({ haze: '#1a1410', sunColor: '#c4d4ff', hemiSky: '#6a5040', hemiGround: '#2a1a12' }), sunI: 0.6, hemiI: 0.45, amb: 0.22, envI: 0.18, exposure: 1.0, fogNear: 400, fogFar: 1200 };
const NIGHTIN = { ...RIVER, ...P({ haze: '#0c1222', hemiSky: '#3a4a78', hemiGround: '#1a1612' }), sunDir: v3(0.15, 0.5, 0.85), sunI: 2.0, hemiI: 0.42, amb: 0.2, envI: 0.16, exposure: 1.1, fogNear: 400, fogFar: 1200 };
const MROOM = { ...NIGHTIN, sunDir: v3(0.15, 0.48, -0.86) };   // Mateo's window faces -z: the moon is on that side for his room
const PLATES = [['rule_n0', 180, 5, 54], ['rule_n1', 114, 5, 54], ['rule_n2', 246, 5, 54], ['rule_s0', 0, 5, 54]];

// ---- helpers (episode 401's) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _m4 = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pp = v3(0, 0, 0), _ps = v3(0, 0, 0);
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.8 * c.S, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1, lim = 1.15) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3(0, 0, 0)), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function gait(c, dist, k = 1, amp = 0.5, arms = 0) {
  const hy = (c.hipY ?? 2) * c.S, stride = 2 * hy * Math.sin(amp) * 0.95, ph = Math.PI * dist / stride, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * 1.1; c.knee[1].rotation.x = Math.max(0, -cs) * a * 1.1; }
  if (arms) { c.arms[0].rotation.x = sn * a * arms; c.arms[1].rotation.x = -sn * a * arms; if (c.elbow) { c.elbow[0].rotation.x = -0.9 * k * arms; c.elbow[1].rotation.x = -0.9 * k * arms; } }
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * 0.08 * k + Math.abs(sn) * 0.05 * k * arms;
}
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * c.S, b = c.J.fa * c.S, S0 = arm.getWorldPosition(v3(0, 0, 0));
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
const handAt = (c, side) => { c.root.updateMatrixWorld(true); return v3(0, -c.J.fa, 0).applyMatrix4(c.elbow[side].matrixWorld); };
// sitting in bed, legs along the mattress; lean < 0 lies back toward the pillow
function inBed(c, hipsP, yaw, lean, top) {
  place(c, v3(hipsP.x, top - (c.hipY * c.S) + 0.42 * c.S, hipsP.z), yaw);
  c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2 + 0.04; }); c.torso.rotation.x = lean;
}

// ---- the timeline ----
const Bm = v3(0, 0, -27);                 // Mateo on the bank
const GO = v3(0, 0, 3);                    // the woman in the middle of the river (the hook)
const GF = v3(1.5, 0, 38);                 // between the willows beyond the far bank
const GC = v3(0.6, 0, -13.2);              // much closer: on the water just off our bank
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  return {
    curt0: s(2) - 0.25, curt1: s(2) + 0.75, turn: s(2) + 0.55, lampOff: s(3) + 1.5,
    wake: s(4) + 0.15, sitUp: s(4) + 0.75, grab: s(5) - 0.05, click: s(5) + 0.55, out0: s(5) + 0.85, out1: s(6) - 0.05,
    sweep: s(6) + 0.2, found: s(6) + 1.2, arms: s(7) - 0.15, buzz: e(7) + 0.45, pick: e(7) + 0.7, answer: s(8) - 0.3,
    lookUp: s(9) + 0.15, run0: e(9) + 0.25, inside: s(10) - 0.75, bolt: s(10) - 0.35, point: s(11) + 0.45,
    seep: e(11) + 0.35, refl: e(11) + 1.6, end: e(12) + 0.32, musicOff: e(12) + 0.32 - 3.0,
  };
}

// ---- staging ----
function hideAll() { for (const k of ['mateo', 'sofia', 'grandma', 'woman']) W[k].root.visible = false; W.torch.visible = false; W.torchStand.visible = true; W.phone.visible = false; W.hair.visible = false; W.blanketS.visible = true; W.blanketM.visible = true; }
function holdTorch(c, at, k = 1) { W.torch.visible = true; aimArm(c, 0, at, k); W.torchStand.visible = false; }
function poseWoman(t, p, yaw, armsK, o = {}) {
  const c = W.woman; place(c, p, yaw); c.root.position.y += 0.05 + 0.06 * Math.sin(t * 1.3);
  c.torso.rotation.x = 0.06 + 0.05 * armsK; c.neck.rotation.x = 0.32; c.neck.rotation.z = 0.08 * Math.sin(t * 0.6);
  const fwd = v3(Math.sin(yaw), 0, Math.cos(yaw)), side = v3(Math.cos(yaw), 0, -Math.sin(yaw)), base = c.root.position.clone();
  if (armsK > 0) for (const [sd, s] of [[0, -1], [1, 1]]) { const tgt = base.clone().add(v3(0, 4.3 + 0.2 * Math.sin(t * 0.9 + sd), 0)).addScaledVector(fwd, 6).addScaledVector(side, s * 1.0); aimArm(c, sd, tgt, armsK); if (c.elbow) c.elbow[sd].rotation.x = -0.12; }
  else { c.arms[0].rotation.z = 0.06; c.arms[1].rotation.z = -0.06; }
  W.hair.visible = true; c.root.updateMatrixWorld(true);
  W.ring = o.water ? v3(p.x, 1, p.z) : null;
}
function stage(t, sh) {
  const E = EV, s = (i) => L(i).start, e = (i) => L(i).end, name = sh.name;
  hideAll(); W.ring = null;
  const m = W.mateo, so = W.sofia, gm = W.grandma;
  const gB = groundY(Bm.x, Bm.z);
  // --- the river ---
  if (name === 'open') { poseWoman(t, GO, Math.PI, 0.0, { water: true }); }
  if (name === 'bank' || name === 'beyond' || name === 'arms' || name === 'buzz' || name === 'call' || name === 'closer' || name === 'face') {
    place(m, v3(Bm.x, gB, Bm.z), 0);
    const ws = name === 'beyond' ? smooth(E.sweep, E.found, t) : 1;
    let beam = name === 'bank' ? Bm.clone().add(v3(-2.5, -1.5, 6)) : lp3(v3(-26, 2, 40), GF.clone().add(v3(0, 3.2, 0)), ws);
    if (name === 'closer') beam = GC.clone().add(v3(0, 3.5, 0));
    if (name === 'face') beam = Bm.clone().add(v3(-4.0, -2.5, 1.5));
    const phoneUp = name === 'buzz' || name === 'call' || (name === 'closer' && t < E.lookUp + 0.4);
    holdTorch(m, phoneUp ? m.root.position.clone().add(v3(1.6, 0.6, 3)) : beam, 1);
    if (phoneUp) {
      const k = name === 'buzz' ? smooth(E.pick, E.pick + 0.45, t) : 1 - (name === 'closer' ? smooth(E.lookUp, E.lookUp + 0.35, t) : 0);
      const hp = m.root.position.clone().add(v3(-0.45, 3.85, 1.25)); reach(m, 1, lp3(m.root.position.clone().add(v3(-1.1, 2.4, 0.4)), hp, k), v3(-0.8, -1, 0.2), 1);
      W.phone.visible = k > 0.05; const hand = handAt(m, 1); W.phone.position.copy(hand).add(v3(0.06, 0.55, 0.12));
      if (name === 'buzz' && t < E.answer) W.phone.position.add(v3(Math.sin(t * 90) * 0.012, 0, 0));
      W.phone.up.set(0, 1, 0); W.phone.lookAt(H(m).add(v3(0, -0.2, 0))); W.phone.updateMatrixWorld(true);
      lookAtP(m, W.phone.position, 1); face(m, name === 'call' ? 'worried' : 'nervous', t, 0.2, {});
      if (name === 'closer') { const up = smooth(E.lookUp, E.lookUp + 0.3, t); if (up > 0.3) { lookAtP(m, GC.clone().add(v3(0, 5, 0)), 1); face(m, 'shocked', t, 0.2, { noBlink: true }); } }
    } else {
      m.arms[1].rotation.set(-0.15, 0, 0.12); m.elbow[1].rotation.x = -0.35;
      const at = name === 'bank' ? GO.clone().add(v3(0, 4.5, 0)) : name === 'closer' || name === 'face' ? GC.clone().add(v3(0, 5, 0)) : GF.clone().add(v3(0, 4.5, 0));
      lookAtP(m, at, 1); m.torso.rotation.x = name === 'face' ? -0.08 : 0.02;
      if (name === 'face') { m.root.position.z -= 0.6 * smooth(s(9) + 1.4, s(9) + 2.1, t); }
      face(m, name === 'face' ? 'scared' : name === 'bank' ? 'worried' : name === 'arms' ? 'nervous' : 'suspicious', t, 0.2, { noBlink: name === 'face' });
    }
    if (name === 'beyond' || name === 'arms' || name === 'buzz' || name === 'call') poseWoman(t, v3(GF.x, groundY(GF.x, GF.z), GF.z), Math.PI + 0.05, name === 'beyond' ? 0 : name === 'arms' ? smooth(E.arms, E.arms + 1.0, t) : 1);
    if (name === 'closer' || name === 'face') poseWoman(t, GC, Math.PI, 1, { water: true });
    if (name === 'bank') poseWoman(t, GO, Math.PI, 0, { water: true });
  }
  // --- the run home ---
  if (name === 'out') {   // out of the farmhouse door, toward the river (the camera waits on the path)
    const u = clamp((t - E.out0) / (E.out1 - E.out0)), a = FARM.clone().add(v3(1, 0, 14)), b = FARM.clone().add(v3(5.5, 0, 46)), p = lp3(a, b, u); p.y = groundY(p.x, p.z);
    place(m, p, yawTo(a, b)); gait(m, a.distanceTo(b) * u, 1, 0.85, 1.0); m.torso.rotation.x = 0.22;
    holdTorch(m, p.clone().add(v3(0.5, 0.5, 14)), 1); face(m, 'nervous', t, 0.2, {});
  }
  if (name === 'run') {   // up the path, away from the river, the farmhouse windows ahead
    const u = clamp((t - E.run0) / (E.inside - E.run0)), a = v3(-1, 0, -48), b = v3(-4.5, 0, -96), p = lp3(a, b, u); p.y = groundY(p.x, p.z);
    place(m, p, yawTo(a, b)); gait(m, a.distanceTo(b) * u, 1, 0.95, 1.1); m.torso.rotation.x = 0.3;
    W.torch.visible = true; W.torchStand.visible = false; m.arms[0].rotation.x = 0.4 * Math.sin(t * 9); face(m, 'scared', t, 0.2, { noBlink: true });
  }
  // --- the house: the evening ---
  if (name === 'curtain' || name === 'sleep') {
    const top = W.house.sofiaBed.top;
    inBed(so, hv(11.2, 0, 14.2), -Math.PI / 2, -1.5, top); so.neck.rotation.x = -0.12; face(so, 'neutral', t, 0.4, { closed: name === 'sleep' || t > s(2) + 1.2 });
    so.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.05; });
    if (name === 'curtain') {
      const tw = smooth(E.turn, E.turn + 0.6, t), p = hv(7.2, 0, 20.6 - 1.2 * tw);
      place(gm, p, lerp(0, Math.PI + 0.3, tw)); W.hair.visible = false;
      const ck = smooth(E.curt0, E.curt1, t);
      if (tw < 0.5) { for (const sd of [0, 1]) reach(gm, sd, hv(7.2 + (sd ? 1 : -1) * lerp(3.2, 0.6, ck), 7.2, 22.6), v3(sd ? 1 : -1, -1, -0.3), 1 - tw * 2); }
      else { gm.arms[0].rotation.set(-0.15, 0, 0.1); gm.arms[1].rotation.set(-0.3, 0, -0.1); }
      if (tw > 0.4) lookAtP(gm, H(so).add(v3(0, 2.4, 0)), 0.7); face(gm, tw > 0.5 ? 'worried' : 'neutral', t, 0.5, { viseme: talk(2, t) });
    } else {
      // grandmother bends to tuck her in, then straightens; the lamp goes out
      const p = hv(11.4, 0, 11.0); place(gm, p, 0.12); W.hair.visible = false;
      const b = smooth(s(3) + 0.1, s(3) + 0.7, t) * (1 - smooth(E.lampOff - 0.6, E.lampOff, t));
      gm.torso.rotation.x = 0.25 * b; reach(gm, 1, hv(12.2, 3.2, 13.4), v3(-0.5, -1, 0.3), b); lookAtP(gm, H(so), 1); face(gm, 'smirk', t, 0.5, {});
      if (t > E.lampOff - 0.6) reach(gm, 0, W.house.sofiaLamp.bulb.clone().add(v3(HX, -0.3, 0)), v3(0.5, -1, 0.3), smooth(E.lampOff - 0.6, E.lampOff - 0.2, t) * (1 - smooth(E.lampOff + 0.1, E.lampOff + 0.5, t)));
    }
  }
  // --- Mateo's room: he wakes ---
  if (name === 'wake' || name === 'grab') {
    const top = W.house.mateoBed.top;
    if (name === 'wake') {
      const up = smooth(E.wake, E.sitUp, t); inBed(m, hv(-9.5, 0, -14.6), Math.PI, lerp(-1.45, -0.05, up), top);
      lookAtP(m, W.house.mateoWin.clone().add(v3(HX, 0, 0)), up); m.arms.forEach((a, i) => { a.rotation.x = -0.4 * up; a.rotation.z = (i ? -1 : 1) * 0.12; });
      face(m, up < 0.2 ? 'neutral' : up < 0.8 ? 'surprised' : 'nervous', t, 0.2, { closed: t < E.wake + 0.05, noBlink: up > 0.3 });
    } else {
      // out of bed, a hand on the torch on the nightstand; it clicks on
      const p = hv(-6.8, 0, -10.2); place(m, p, Math.PI * 0.62); W.blanketM.visible = true;
      const st = W.house.mateoStand.clone().add(v3(HX, 0.25, 0.1)), k = smooth(E.grab - 0.05, E.grab + 0.35, t), lift = smooth(E.grab + 0.4, E.click, t);
      m.torso.rotation.x = 0.35 * k * (1 - lift * 0.6);
      const handP = lp3(st.clone().add(v3(-0.4, 1.6, -0.8)), st, k).add(v3(0, 1.6 * lift, -0.4 * lift));
      reach(m, 0, handP, v3(0.4, -1, 0.5), 1);
      if (k > 0.85) { W.torch.visible = true; W.torchStand.visible = false; }
      lookAtP(m, st, 1); face(m, 'nervous', t, 0.2, {});
    }
  }
  // --- the hall: the bolt, the point, the door ---
  if (name === 'lock' || name === 'point' || name === 'door') {
    const mp = hv(-9.6, 0, 1.9), gp = hv(-11.9, 0, -1.4);
    place(m, mp, Math.PI / 2 + 0.35); place(gm, gp, -Math.PI / 2 + 0.2);
    const pant = Math.sin(t * 7.5);
    m.torso.rotation.x = 0.1 + 0.04 * pant; m.arms[0].rotation.set(0.05, 0, 0.2); m.arms[1].rotation.set(0.05, 0, -0.2);
    if (name === 'lock') {
      const bk = smooth(E.bolt - 0.25, E.bolt + 0.25, t), hand = W.house.boltAt().clone();
      reach(gm, 0, hand.add(v3(0.25, -0.05, 0.1)), v3(0.4, -1, 0.3), smooth(E.bolt - 0.7, E.bolt - 0.3, t) * (1 - smooth(E.bolt + 0.6, E.bolt + 1.0, t)));
      lookAtP(gm, t < E.bolt + 0.6 ? W.house.boltAt() : H(m), 1); lookAtP(m, H(gm), 0.8);
      face(m, 'scared', t, 0.2, { viseme: talk(10, t) }); face(gm, t < E.bolt + 0.6 ? 'worried' : 'worried', t, 0.5, {});
    } else {
      gm.root.rotation.y = lerp(-Math.PI / 2 + 0.2, Math.PI / 2 + 0.15, smooth(s(11) - 0.2, s(11) + 0.3, t));
      gm.root.updateMatrixWorld(true);
      const doorP = hv(IN.sofiaDoor.x, 4.6, IN.hall.z1);
      const pk = smooth(E.point - 0.3, E.point + 0.2, t); if (pk > 0) aimArm(gm, 1, doorP, pk);
      lookAtP(gm, name === 'door' ? doorP : lp3(H(m), doorP, pk), 1); lookAtP(m, lp3(H(gm), doorP, smooth(E.point, E.point + 0.5, t)), 1);
      face(gm, 'worried', t, 0.5, { viseme: talk(11, t) }); face(m, name === 'door' ? 'scared' : 'nervous', t, 0.2, { noBlink: name === 'door' });
    }
    W.torch.visible = name === 'lock'; W.torchStand.visible = name !== 'lock'; if (name === 'lock') { m.arms[0].rotation.set(0.2, 0, 0.25); }
    W.house.bolt(name === 'lock' ? smooth(E.bolt - 0.2, E.bolt + 0.2, t) : 1);
  } else W.house.bolt(0);
  // --- the feed: Sofia on the call, in Grandma's room ---
  if (name === 'call') {
    place(so, hv(-8, 0, 13.6), Math.PI); so.neck.rotation.x = 0.05; so.arms[0].rotation.set(-1.15, 0, 0.3); so.elbow[0].rotation.x = -1.2;   // holding the phone up
    face(so, 'worried', t, 0.3, { viseme: talk(8, t) });
  }
  // the woman in the puddle: she stands before the door only in the reflection
  if (name === 'puddle' || name === 'door') { poseWoman(t, hv(IN.sofiaDoor.x, 0, IN.hall.z1 - 1.2), Math.PI, 0); W.woman.root.visible = false; W.hair.visible = false; }
  W.blanketS.visible = name === 'curtain' || name === 'sleep';
  W.blanketM.visible = name === 'wake' || name === 'grab';
  W.house.mateoLamp.visible = name !== 'grab';
  // the torch's light follows its lens; it's off until he clicks it
  const on = name === 'grab' ? smooth(E.click - 0.03, E.click + 0.03, t) : (name === 'wake' ? 0 : 1);
  W.torch.setOn(W.torch.visible ? on : 0, name === 'out' || name === 'run' ? 700 : 1200);
  m.root.updateMatrixWorld(true);
}

// ---- shots ----
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const gB = groundY(Bm.x, Bm.z), eye = gB + 5.0;
  add('open', 0, (u) => ({ pos: lp3(v3(3.6, 2.4, -14.5), v3(2.8, 2.2, -11.5), u), look: v3(0.2, 3.0, GO.z), fov: 40 }));
  add('bank', s(1) - 0.05, (u) => ({ pos: lp3(v3(-3.4, eye + 0.4, -17.5), v3(-2.9, eye + 0.3, -18.6), u), look: v3(0, eye - 1.4, Bm.z), fov: 50 }));
  add('curtain', s(2) - 0.1, (u) => ({ pos: lp3(hv(3.4, 6.2, 9.6), hv(3.9, 6.0, 10.6), u), look: hv(7.4, 4.6, 19.5), fov: 52 }));
  add('sleep', s(3) - 0.05, (u) => ({ pos: lp3(hv(8.4, 7.6, 21.6), hv(8.9, 7.3, 20.9), u), look: hv(12.2, 3.0, 13.0), fov: 54 }));
  add('wake', s(4) - 0.1, (u) => ({ pos: lp3(hv(-5.2, 6.6, -21.0), hv(-5.6, 6.4, -20.2), u), look: hv(-9.2, 4.6, -13.2), fov: 50 }));
  add('grab', E.grab - 0.1, (u) => ({ pos: lp3(hv(-1.0, 5.4, -13.0), hv(-1.3, 5.3, -12.7), u), look: hv(-5.4, 3.4, -9.9), fov: 50 }));
  add('out', E.out0, (u) => ({ pos: FARM.clone().add(v3(12, groundY(FARM.x, FARM.z + 52) + 4.2, 54)), look: FARM.clone().add(lp3(v3(1, 4.5, 16), v3(5, 4.0, 44), u)), fov: 50 }));
  add('beyond', E.out1, (u) => ({ pos: lp3(v3(2.3, eye + 1.3, Bm.z - 5.0), v3(2.1, eye + 1.2, Bm.z - 4.2), u), look: v3(1.2, 3.6, GF.z - 4), fov: 36 }));
  add('arms', s(7) - 0.1, (u) => ({ pos: lp3(v3(-1.0, 2.3, -17.5), v3(-0.6, 2.4, -14.0), u), look: v3(GF.x, groundY(GF.x, GF.z) + 4.0, GF.z), fov: 26 }));
  add('buzz', E.buzz - 0.05, (u) => { const ph = W.phone.position.clone(); return { pos: Bm.clone().add(v3(-3.4, gB + 5.0, -0.9)), look: ph.lengthSq() > 1 ? ph : Bm.clone().add(v3(-0.5, gB + 4, 1.3)), fov: 40 }; });
  add('call', s(8) - 0.2, (u) => { const ph = W.phone.position.clone(); return { pos: lp3(Bm.clone().add(v3(-2.9, gB + 4.9, -0.4)), Bm.clone().add(v3(-2.6, gB + 4.85, -0.1)), u), look: ph.lengthSq() > 1 ? ph : Bm.clone().add(v3(-0.5, gB + 4, 1.3)), fov: 34 }; });
  add('closer', s(9) - 0.1, (u) => ({ pos: lp3(v3(2.6, eye + 1.6, Bm.z - 6.5), v3(2.4, eye + 1.5, Bm.z - 5.6), u), look: v3(0.6, 4.2, GC.z), fov: 44 }));
  add('face', s(9) + 1.3, (u) => ({ pos: lp3(v3(-1.6, eye - 0.1, Bm.z + 7.4), v3(-1.4, eye, Bm.z + 6.6), u), look: v3(0, eye - 0.9, Bm.z), fov: 44 }));
  add('run', E.run0, (u) => { const a = v3(-1, 0, -48), b = v3(-4.5, 0, -96), p = lp3(a, b, u * 0.92); return { pos: p.clone().add(v3(9.5, groundY(p.x, p.z) + 5.2, 13)), look: p.clone().add(v3(-1.5, 3.4, -10)), fov: 54 }; });
  add('lock', E.inside, (u) => ({ pos: lp3(hv(-2.2, 5.6, 3.2), hv(-3.0, 5.5, 2.8), u), look: hv(-11.6, 3.9, -0.2), fov: 52 }));
  add('point', s(11) - 0.1, (u) => ({ pos: lp3(hv(-3.4, 5.3, -2.6), hv(-3.9, 5.2, -2.2), u), look: hv(-10.8, 3.9, 0.3), fov: 52 }));
  add('door', e(11) + 0.3, (u) => ({ pos: lp3(hv(6.2, 5.0, -4.6), hv(6.6, 3.4, -3.4), u), look: hv(7.0, lerp(4.0, 1.4, u), IN.hall.z1), fov: 62 }));
  add('puddle', E.refl, (u) => ({ pos: lp3(hv(9.2, 4.6, -4.4), hv(8.8, 4.0, -3.8), u), look: hv(7.0, 0.4, 2.6), fov: 54 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const RIVERSHOTS = new Set(['open', 'bank', 'beyond', 'arms', 'buzz', 'call', 'closer', 'face', 'out', 'run']);
const WATERSEEN = new Set(['open', 'bank', 'beyond', 'arms', 'closer', 'face']);

function renderAt(t) {
  const E = EV;
  let sh0 = shotAt(W.shots, t); if (Q.get('shot')) sh0 = { ...sh0, name: Q.get('shot') };
  stage(t, sh0);
  let sh = shotAt(W.shots, t); if (Q.get('shot')) { const x = W.shots.find((z) => z.name === Q.get('shot')); sh = { name: x.name, ...x.f(0.5, t) }; }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const dq = Q.get('dbgchar'); if (dq) { const o = dq.split(','), c = W[o[0]], hp = H(c).add(v3(0, -0.2, 0)), f = c.root.rotation.y + (+o[1] || 0) * Math.PI / 180, dist = +o[3] || 4.2; sh = { ...sh, pos: hp.clone().add(v3(Math.sin(f) * dist, +o[2] || 0, Math.cos(f) * dist)), look: hp, fov: 40 }; } }
  if (ctx.thumbMode) { stage(L(0).start + 1, { name: 'open' }); sh = { name: 'open', pos: v3(4.2, 2.3, -17), look: v3(0.3, 3.6, GO.z), fov: 44 }; }
  const n = sh.name, river = RIVERSHOTS.has(n), house = !river;
  const env = river ? RIVER : n === 'curtain' || n === 'sleep' ? EVE : n === 'wake' || n === 'grab' ? MROOM : NIGHTIN;
  applyEnv(ctx, env);
  W.fog.U.hfDensity.value = river ? 0.016 : 0.0;
  W.riverG.visible = river; W.house.visible = house || n === 'call'; W.farm.visible = n === 'out' || n === 'run' || n === 'beyond' || n === 'closer';
  W.sky.visible = river; W.sky.U.time.value = t; W.sky.U.gain.value = 0.95;
  // lights per room
  const eveLamp = n === 'curtain' ? 1 : n === 'sleep' ? 1 - smooth(E.lampOff - 0.05, E.lampOff + 0.15, t) : 0;
  W.sofLamp.intensity = 70 * eveLamp; W.house.sofiaLamp.shade.material.emissiveIntensity = 1.6 * eveLamp;
  W.sofFill.intensity = n === 'curtain' || n === 'sleep' ? 10 + 8 * eveLamp : 0;
  W.matMoon.intensity = n === 'wake' || n === 'grab' ? 90 : 0;
  W.hallLamp.intensity = n === 'lock' || n === 'point' || n === 'door' || n === 'puddle' ? 34 : 0;
  W.candle.intensity = (n === 'lock' || n === 'point' || n === 'door' || n === 'puddle' ? 7 : 0) * (0.85 + 0.15 * noise1(t * 9));
  W.underDoor.intensity = n === 'door' || n === 'puddle' ? 26 : 0;
  W.farmGlow.forEach((l) => { l.intensity = n === 'out' || n === 'run' ? 80 : 0; });
  W.feedKey.intensity = n === 'call' ? 26 : 0;
  W.ghostRim.intensity = W.woman.root.visible || n === 'puddle' || n === 'door' ? (n === 'puddle' || n === 'door' ? 14 : 30) : 0;
  if (W.woman.root.visible || n === 'puddle' || n === 'door') W.ghostRim.position.copy(W.woman.root.position).add(v3(0, 6.5, -3.5));
  // the water
  W.river.U.uTime.value = t;
  if (W.ring) { W.river.U.uRing.value.set(W.ring.x, W.ring.z, 0.55, 0); } else W.river.U.uRing.value.set(0, 0, 0, 0);
  const seep = n === 'door' || n === 'puddle' ? smooth(E.seep, E.end + 0.6, t) : 0;
  W.pud.set(Math.pow(seep, 0.8), t); W.seepLine.visible = seep > 0.01; W.seepLine.material.opacity = clamp(seep * 6) * 0.4;
  // the hair and the dust follow the camera
  if (W.hair.visible || n === 'puddle' || n === 'door') W.hair.place(sh.pos, t, 0, W.woman.root.position.y < 0.5 ? 0.02 : groundY(W.woman.root.position.x, W.woman.root.position.z));
  W.motes.update(t);
  // the phone: the caller screen while it buzzes, Sofia's feed once answered
  if (n === 'buzz' || n === 'call') {
    W.phone.setUI(n === 'call' ? 'feed' : 'call'); W.phone.U.glow.value = 1.0;
    if (n === 'call') { const sp = H(W.sofia); W.feedCam.position.copy(sp).add(v3(0.35, 0.15, -2.6)); W.feedCam.lookAt(sp.clone().add(v3(0, -0.35, 0))); W.feedCam.updateMatrixWorld(true);
      const r = ctx.renderer, prev = r.getRenderTarget(), wasM = W.mateo.root.visible; W.mateo.root.visible = false; W.riverG.visible = false; const fogd = W.fog.U.hfDensity.value; W.fog.U.hfDensity.value = 0;
      W.sofLamp.intensity = 0; r.setRenderTarget(W.feedRT); r.clear(); r.render(ctx.scene, W.feedCam); r.setRenderTarget(prev); W.mateo.root.visible = wasM; W.riverG.visible = river; W.fog.U.hfDensity.value = fogd;
      W.phone.setFeed(W.feedRT.texture, smooth(L(8).start - 0.2, L(8).start + 0.05, t)); }
    else W.phone.setFeed(null);
  }
  // the mirror: the river from below, or the hall floor (the woman stands in it only there)
  if (WATERSEEN.has(n) || seep > 0.01) {
    const hide = [W.river, W.pud, W.seepLine], show = [];
    if (n === 'door' || n === 'puddle') { show.push(W.woman.root, W.hair); }
    W.mirror.render(sh.pos, sh.look, sh.fov, hide, show);
  }
  ctx.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: river ? (n === 'out' || n === 'run' ? 90 : 60) : 26, shadows: true, captionsOff: E.end + 1 });
  return sh.name;
}

// ---- the cast ----
async function greenHoodie(c) {   // episode 501's: the navy hoodie turned green
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh || seen.has(o.material)) return; seen.add(o.material); const m = o.material;
    if (!m.map) { const k = m.color; if (k && k.b > k.g * 1.15 && k.b > k.r * 1.15) m.color.set('#3f8f4f'); return; }
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!/UpperTorso|LowerTorso|UpperArm|LowerArm|Hand|acc_/.test(src) || /Head/.test(src)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; let n = 0;
      for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2]; if (!(b > r * 1.12 && b >= gg * 1.02 && b > 26)) continue;
        const lum = (0.3 * r + 0.59 * gg + 0.11 * b) / 255, v = clamp(lum * 2.6 + 0.12, 0, 1.25); a[i] = Math.min(255, 58 * v + 10); a[i + 1] = Math.min(255, 150 * v + 26); a[i + 2] = Math.min(255, 78 * v + 12); n++; }
      if (!n) return; g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}
// Sofia's white nightgown becomes yellow pajamas (light, unsaturated cloth pixels onto a yellow ramp; skin and hair are left alone)
async function yellowPajamas(c) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh || seen.has(o.material)) return; seen.add(o.material); const m = o.material;
    if (!m.map) { const k = m.color; if (k && k.r > 0.75 && k.g > 0.75 && k.b > 0.7) m.color.set('#f2cf4a'); return; }
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (/Head/.test(src) || !/Torso|Arm|Leg|acc_/.test(src)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; let n = 0;
      for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (!(mx > 150 && mx - mn < 40)) continue;
        const v = mx / 255; a[i] = Math.min(255, 250 * v); a[i + 1] = Math.min(255, 205 * v); a[i + 2] = Math.min(255, 70 * v); n++; }
      if (!n) return; g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}
async function hideAcc(c) {   // the woman's own ginger updo goes: the black curtain of hair is hers
  const ms = []; c.root.traverse((o) => { if (o.isMesh && o.material?.map) ms.push(o); });
  for (const o of ms) { const m = o.material; for (let i = 0; i < 400 && !(m.map.image && (m.map.image.currentSrc || m.map.image.src)); i++) await new Promise((r) => setTimeout(r, 15));
    const src = m.map.image ? (m.map.image.currentSrc || m.map.image.src || '') : ''; if (/acc_/.test(src)) o.visible = false; }
}
function ghostly(c) {   // the woman: paler, a little light of her own, never casting a hard human shadow
  const seen = new Map();
  c.root.traverse((o) => { if (!o.isMesh) return; if (/^acc_/.test(o.name) || /acc_/.test(o.material?.name || '')) { o.visible = false; return; } let m = seen.get(o.material); if (!m) { m = o.material.clone(); if (m.color) m.color.lerp(new THREE.Color('#e8eef8'), 0.6); m.emissive = new THREE.Color('#9fb6e8'); m.emissiveIntensity = 0.3; if (m.map) m.emissiveMap = m.map; seen.set(o.material, m); } o.material = m; o.castShadow = true; });
}

export async function setup() {
  ctx = await initStage('ep602', { look: 'pro', avatars: Object.values(AV).map((a) => a[0]), models: [] }); L = ctx.L;
  EV = events();
  for (const c of ctx.TL.captions) { const ln = ctx.TL.lines.find((l) => c.start >= l.start - 0.02 && c.start < l.end); if (ln) c.end = Math.min(c.end, ln.end + 0.25); }
  await loadAlti(['neutral', 'nervous', 'scared', 'surprised', 'suspicious', 'worried', 'smirk', 'shocked', 'gasp', 'blink']);
  await loadPF(RIVER_PF);
  const { scene, camera } = ctx; camera.far = 5000; camera.near = 0.08; camera.updateProjectionMatrix();
  ctx.sky.mesh.visible = false;
  const art = await loadArt();
  U.skinGlow = 0.12;
  // the cast
  for (const [k, [avatar, scale]] of Object.entries(AV)) {
    const c = makeCharacter({ avatar, alti: true, skin: SKIN[k], caustic: false, scale }); scene.add(c.root);
    c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.S = scale; c.ud = {}; rs(c); c.root.visible = false; W[k] = c;
  }
  await greenHoodie(W.mateo); await yellowPajamas(W.sofia);
  for (const k of ['mateo', 'sofia', 'grandma', 'woman']) { const c = W[k]; place(c, v3(0, 0, 0), 0); const b = new THREE.Box3().setFromObject(c.root); console.warn(`H ${k} head=${H(c).y.toFixed(2)} neck=${c.neck.getWorldPosition(v3(0,0,0)).y.toFixed(2)} top=${b.max.y.toFixed(2)} w=${(b.max.x-b.min.x).toFixed(2)} hipY=${c.hipY} J=${JSON.stringify(c.J)}`); c.root.visible = false; }
  await hideAcc(W.woman); ghostly(W.woman); if (W.woman.faceSheet) W.woman.faceSheet.visible = false;
  W.woman.root.updateMatrixWorld(true); W.hair = ghostHair(W.woman, { len: 3.4 });
  shawl(W.grandma);
  // the world
  W.mirror = planeMirror(ctx);
  W.riverG = new THREE.Group(); scene.add(W.riverG);
  W.riverG.add(riverGround()); W.river = riverWater(W.mirror); W.riverG.add(W.river);
  dressRiver(W.riverG); W.farm = farmOutside(scene);
  W.house = adobeHouse(art); scene.add(W.house);
  W.house.traverse((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.y - IN.CH) < 0.01) o.castShadow = true; });
  W.house.sofiaBed.position.x = 11.0; W.house.mateoDoor.open(1.5);
  // blankets (sarape-striped wool over Sofia, a plain one over Mateo's legs)
  { const mk = (w, h, l, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l, 1, 1, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 })); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
    const top = W.house.sofiaBed.top; W.blanketS = mk(3.6, 0.5, 2.8, '#d26a3c'); W.blanketS.position.copy(hv(10.9, top + 0.12, 14.2)); W.blanketS.rotation.y = Math.PI / 2; W.blanketS.geometry = new RoundedBoxGeometryLite(3.6, 0.5, 2.8);
    const mt = W.house.mateoBed.top; W.blanketM = mk(5.4, 1.2, 6.0, '#5a6e8a'); W.blanketM.position.copy(hv(-9.5, mt + 0.4, -17.6)); }
  // the torch (in his right hand) and one on the nightstand; the phone
  const m = W.mateo;
  W.torch = makeTorch(); W.torch.rotation.x = -Math.PI / 2; W.torch.position.set(0, -m.J.fa - 0.02, 0); W.torch.scale.setScalar(1 / m.S); m.elbow[0].add(W.torch);
  W.torch.spot.castShadow = true; W.torch.spot.shadow.mapSize.set(1024, 1024); W.torch.spot.shadow.bias = -0.0015; W.torch.spot.angle = 0.3; W.torch.spot.penumbra = 0.6;
  W.torchStand = makeTorch(); W.torchStand.remove(W.torchStand.spot); W.torchStand.rotation.y = 1.1; W.torchStand.position.copy(W.house.mateoStand).add(v3(HX, 0.14, 0.2)); scene.add(W.torchStand);
  W.phone = makePhone(); scene.add(W.phone);
  W.feedRT = new THREE.WebGLRenderTarget(400, 820, { type: THREE.HalfFloatType }); W.feedCam = new THREE.PerspectiveCamera(48, 400 / 820, 0.1, 200);
  // the feed's room: a plaster wall behind Sofia in Grandma's room, a crucifix, a warm lamp
  { const g = new THREE.Group(); const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ color: '#d9c09a', roughness: 0.95 })); wall.position.copy(hv(-8, 6, 17.0)); wall.rotation.y = Math.PI; g.add(wall);
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.0, 0.15), new THREE.MeshStandardMaterial({ color: '#4a2e1a' })); cr.position.copy(hv(-9.4, 7.4, 16.9)); g.add(cr); const cr2 = cr.clone(); cr2.scale.set(3.6, 0.15, 1); cr2.position.y += 0.4; g.add(cr2); scene.add(g); W.feedSet = g; }
  // lights
  const pl = (col, I, d, p, sh = false) => { const l = new THREE.PointLight(col, I, d, 1.6); l.position.copy(p); if (sh) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; l.shadow.normalBias = 0.04; } scene.add(l); return l; };
  W.sofLamp = pl('#ffb868', 0, 40, W.house.sofiaLamp.bulb.clone().add(v3(HX, 0.1, 0)), true);
  W.sofFill = pl('#ffcf9a', 0, 30, hv(5, 9, 11));
  W.matMoon = new THREE.SpotLight('#a9c0ff', 0, 60, 0.6, 0.6, 1.2); W.matMoon.position.copy(hv(-5, 12, -30)); W.matMoon.target.position.copy(hv(-9.5, 3, -13)); W.matMoon.castShadow = true; scene.add(W.matMoon, W.matMoon.target);
  W.hallLamp = pl('#ffc28a', 0, 44, hv(-2, 10.5, 0), true);
  W.candle = pl('#ff9a4a', 0, 18, W.house.candleAt.clone().add(v3(HX, 0, 0)));
  W.underDoor = new THREE.SpotLight('#9fb8ff', 0, 16, 0.9, 0.8, 1.4); W.underDoor.position.copy(hv(IN.sofiaDoor.x, 0.18, IN.hall.z1 + 0.8)); W.underDoor.target.position.copy(hv(IN.sofiaDoor.x, 0, IN.hall.z1 - 6)); scene.add(W.underDoor, W.underDoor.target);
  W.feedKey = pl('#ffbf80', 0, 20, hv(-6.5, 6.5, 11.0));
  W.ghostRim = pl('#cfe0ff', 0, 24, v3(0, 7, 0));
  W.farmGlow = [-14, 0, 14].map((dx) => pl('#ffae5a', 0, 34, FARM.clone().add(v3(dx, 5, 16))));
  // the puddle and the bright seam of water under Sofia's door
  W.pud = puddle(W.mirror, { x: hv(IN.sofiaDoor.x, 0, 0).x, z: IN.hall.z1 - 0.4, w: IN.sofiaDoor.w - 0.6 }); scene.add(W.pud);
  W.seepLine = new THREE.Mesh(new THREE.PlaneGeometry(IN.sofiaDoor.w - 0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#7f98c8', transparent: true, opacity: 0, depthWrite: false })); W.seepLine.rotation.x = -Math.PI / 2; W.seepLine.position.copy(hv(IN.sofiaDoor.x, 0.035, IN.hall.z1 - 0.15)); W.seepLine.userData.noAO = true; scene.add(W.seepLine);
  W.motes = dust(scene, { count: 220, color: '#dfe8ff', size: 40, height: 10, centre: v3(0, 5, -20), pointSize: 0.35, amount: 0.25 });
  // the sky: Ponlai's midnight plates (episode 401's), turned so the moon stands over the far bank
  const plates = [];
  for (const [nm, yaw, pitch, fov] of PLATES) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/${nm}.jpg`), yaw, pitch, fov, aspect: 16 / 9, gain: 1 }); } catch { /* missing plate */ } }
  W.sky = seaSky(scene, plates, { gain: 0.95, twinkle: 0, sea: '#0a1220', sky: '#16224a' });
  W.fog = heightFog(scene, { colour: '#8a9ab8', density: 0.016, top: 3.5, falloff: 0.35 }); W.fog.hookAll();
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('key') || '0.1'), strength: 0.45, maxEV: 0.9, highlight: 6,
    localTone: { hinge: 0.12, high: 0.14, low: 0.1, width: 100 }, shadowContrast: { pivot: 0.03, slope: 0.08 },
    lut: { white: [0.99, 1.0, 1.02], shadows: { tint: [-0.008, 0.002, 0.018], sat: 1.05 }, mids: { tint: [0.002, 0, -0.002], sat: 1.06 }, highs: { tint: [0.012, 0.006, -0.008], sat: 0.98 },
      contrast: 0.14, bands: [{ hue: 32, width: 26, chroma: 0.14, bright: 0.02 }, { hue: 220, width: 40, chroma: 0.12 }] } });
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep602 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, L(0).start + 1.2, EV);
}
// a rounded blanket without the import cost of a second geometry module
function RoundedBoxGeometryLite(w, h, d) { const g = new THREE.BoxGeometry(w, h, d, 6, 2, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), z = p.getZ(i) / (d / 2), y = p.getY(i); if (y > 0) p.setY(i, y - 0.25 * (x * x) * h); } g.computeVertexNormals(); return g; }
