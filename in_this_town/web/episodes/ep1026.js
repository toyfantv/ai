// Remake of "Why Irish Monks Put Their Door 10 Feet Off the Ground" (Brain Intelligence, YouTube Short 2s-1caZhL9o), 75.8 s on the
// reference's own audio, 9:16, one-word captions. An Irish monastery (900-1200 AD): stone rings stack into a round tower (30 m); a
// ground-level door lets a Viking stroll in (troll face); the door is raised higher than a basketball hoop, reached by a ladder the
// monk pulls up (mono: "a raised doorway"); Vikings take monks as slaves; wooden floors stack inside (cutaway) for monks and relics;
// the sails are seen too late, so four windows at the top; a wooden roof would burn, so rings of stone step inward to a point (one
// impact frame on the last stone; mono: "a conical stone cap"). One morning: sails on the river; the monks sprint with the relics,
// climb, the last pulls up the ladder (troll face); raiders circle a wall with no door, no corners. The foundations are barely knee
// deep (cutaway): a ground doorway would crack the base. A bronze bell rings over the raiders as they row away. "Bellhouse" (mono).
// Set: engine/tower1026.js (tower, church, huts, enclosure, longships, river, hills, props) + Polyfork oaks (CC BY 4.0).
// Anti-ghosting: render --samples 1, every on/off keyed on the frame's own time tq, no crossfades.  ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as TK from '../engine/tower1026.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d);
const TWR = TK.TW, DA = TWR.DOORA, SILL = TWR.ST;
const MONKS = ['farm_john', 'farm_grandpa', 'farm_noah', 'farm_gerald', 'farm_daniel'];
const VIKS = ['farm_lumber_joe', 'farm_fisherman', 'farm_marcus', 'farm_ethan'];
// warm: an amber morning sun key, warm bounce, gentle warm rims (memory threejs-no-ghosting-vivid)
const ENV = { ...DAY, ...P({ top: '#2f7fd6', horizon: '#d6e6ee', haze: '#e4dccb', sunColor: '#ffd29a', hemiSky: '#dfe9f6', hemiGround: '#9a8358' }),
  sunDir: v3(qn('sx', -0.62), qn('sy', 0.55), qn('sz', 0.5)), sunI: qn('sun', 3.0), sunDisc: 0, hemiI: 0.82, amb: 0.14, envI: 0.42, exposure: qn('ex', 1.0), bloom: 0, vig: 0, saturation: qn('sat', 1.25), contrast: 1.1,
  clarity: 0.4, bounce: 0.5, fogNear: 700, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the timeline (the reference's word times) ----
const T = {
  label: [0, 2.2], stack: [2.25, 3.95], hideout: 4.24, church: 5.28, door: 7.66, raider: [8.5, 10.3], so: 10.24, fill: 10.4, raise: 10.8,
  iron: [11.5, 12.6], hoop: 13.28, reached: 14.32, climb: [14.32, 15.3], enter: [15.3, 15.75], pull: [15.75, 16.45], raised: [16.24, 18.0],
  slaves: [18.08, 20.8], floors: [21.1, 22.1], fladders: [22.0, 22.5], fmonks: 22.92, sails: [24.32, 26.5], late: 26.06,
  top: 26.56, windows: [27.78, 28.45], dirs: [28.76, 30.2], roof: 30.6, burn: 31.32, gone: 32.15, rings: [33.26, 36.4], seal: 36.96,
  cap: [37.78, 40.0], morning: 40.18, ships: [40.2, 48], grab: 42.96, sprint: [43.92, 45.0], climbs: [45.0, 46.6], pullup: [46.64, 47.6],
  circle: [47.84, 50.3], nodoor: 50.32, high: 53.14, found: [56.26, 60.6], cut: [60.76, 63.6], crack: 62.0, bell: 63.95, ring: [66.08, 69.0],
  giveup: 67.4, rowaway: 68.06, hide: 69.0, bellhouse: [70.84, 72.5], congrats: 72.6, end: 75.76,
};
const IMPACT = [{ f: Math.round((T.seal + 0.02) * 60), mode: 1, n: 1 }];

// ---- helpers (as ep1020; per-character scale c.q) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, T0, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function measureC(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + (0.16 + Math.abs(Math.cos(ph)) * 0.08) * amp) / c.q;
}
function swing(c, ph, amp) { for (const i of [0, 1]) { c.arms[i].rotation.set((i ? 1 : -1) * Math.sin(ph) * amp, 0, 0.1 * c.sx[i]); c.elbow[i].rotation.x = -0.25 - 0.2 * amp; } }
function rest(c, t, ph = 0) { const s = Math.sin(t * 2.1 + ph) * 0.03; for (const i of [0, 1]) { c.arms[i].rotation.set(-0.05 + s, 0, (0.1 + s) * c.sx[i]); c.elbow[i].rotation.x = -0.15; } }
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const fwdV = (y) => v3(Math.sin(y), 0, Math.cos(y));
const dirA = (a) => v3(Math.sin(a), 0, Math.cos(a));
const polar = (a, r, y = 0) => v3(Math.sin(a) * r, y, Math.cos(a) * r);
function at(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
// walk along a polyline of points at speed (studs/s), from t0; returns { p, yaw, moving }
function path(pts, t, t0, speed) {
  let d = Math.max(0, (t - t0) * speed);
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = a.distanceTo(b); if (d <= L || i === pts.length - 2) { const u = clamp(d / L); return { p: lp3(a, b, u), yaw: yawTo(a, b), moving: d < L, done: d >= L && i === pts.length - 2 }; } d -= L; }
  return { p: pts[pts.length - 1].clone(), yaw: 0, moving: false, done: true };
}
function walkPose(c, t, spd, run = false) { const ph = t * (run ? 12.5 : 8.5); legs(c, ph, spd ? (run ? 0.75 : 0.5) : 0); if (spd) swing(c, ph, run ? 0.9 : 0.45); }
function hide(c) { c.root.visible = false; }

// the door's outside point (at radius r) and the ladder
const doorOut = (r = TK.rOut(SILL) + 0.2, y = SILL) => polar(DA, r, y);
const LBASE = polar(DA, TK.rOut(0) + 3.4, 0);
const LTOP = polar(DA, TK.rOut(SILL) + 0.35, SILL + 0.6);
const LDIR = LTOP.clone().sub(LBASE).normalize(), LLEN = LTOP.distanceTo(LBASE) + 0.8;
// the church: its door faces the tower along DA
const CH_D = 47;

// ---- the tower state per shot ----
function towerState(t, tq, cut) {
  const s = { cut };
  if (tq < T.hideout - 0.02) { s.stack = Math.floor(clamp((tq - T.stack[0]) / ((T.stack[1] - T.stack[0]) / 10), 0, 10) + (tq >= T.stack[0] ? 1 : 0)); s.stack = Math.min(10, s.stack); s.ghost = false; return s; }
  s.ghost = tq >= T.hideout && tq < T.church;
  s.groundDoor = (tq >= T.door && tq < T.fill) || (tq >= T.cut[0] + 0.5 && tq < T.cut[1]);
  s.groundOpen = tq >= T.door && tq < T.fill ? 1.5 * smooth(T.door, T.door + 0.4, t) : 0;
  if (tq >= T.cut[0]) s.groundOpen = -1;   // the gap only (no door leaf) in the "what if" beat
  s.raisedDoor = tq >= T.raise && !(tq >= T.cut[0] + 0.5 && tq < T.cut[1]);
  s.jambK = pop(t - T.raise, 0.18, 1.12);
  s.raisedOpen = (tq >= T.reached - 0.1 && tq < T.pull[1] + 0.2) ? 1.3 : (tq >= T.sprint[0] && tq < T.pullup[1] + 0.25) ? 1.3 : 0;
  s.floors = tq < T.floors[0] ? 0 : Math.min(9, Math.floor((tq - T.floors[0]) / ((T.floors[1] - T.floors[0]) / 9)) + 1);
  s.ladders = tq < T.fladders[0] ? 0 : Math.min(8, Math.floor((tq - T.fladders[0]) / 0.06) + 1);
  s.windows = tq < T.windows[0] ? 0 : Math.min(4, Math.floor((tq - T.windows[0]) / 0.18) + 1);
  s.roofW = tq >= T.roof && tq < T.gone;
  // open-topped until the rings (as the reference), then the rings drop in one by one, the capstone seals it
  s.capRings = tq < T.rings[0] ? 0 : Math.min(9, Math.floor((tq - T.rings[0]) / ((T.rings[1] - T.rings[0]) / 9)) + 1) + (tq >= T.seal ? 1 : 0);
  s.bell = tq >= T.bell;
  return s;
}

// ---- the cast at t ----
function cast(t, tq, shot) {
  const all = [...W.monks, ...W.viks]; all.forEach((c) => { c.root.visible = false; c.held?.forEach((h) => { h.visible = false; }); });
  W.ladderX.visible = false; W.carry.forEach((x) => { x.visible = false; });
  const show = (c) => { rs(c); c.root.visible = true; return c; };
  const you = W.monks[0], vk = W.viks[0];
  const cam = W.camPos;
  // A 5.3-7.3: you walk out of the church door toward the tower
  if (tq >= T.church && tq < T.door) {
    const c = show(you), a = path([W.chDoor, W.chDoor.clone().lerp(doorOut(TK.rOut(0) + 2.5, 0), 0.75)], t, T.church + 0.1, 4.2); at(c, a.p, a.yaw); walkPose(c, t, a.moving); face(c, 'happy', t);
    const c2 = show(W.monks[1]); const b = path([W.chDoor.clone().add(v3(0, 0, 0)), W.chDoor.clone().lerp(doorOut(TK.rOut(0) + 2.5, 0), 0.5).add(v3(2.5, 0, 2.5))], t, T.church + 0.9, 3.6); at(c2, b.p, b.yaw); walkPose(c2, t, b.moving); face(c2, 'neutral', t, 0.7);
  }
  // B 7.6-10.3: a Viking strolls straight in through the ground door (troll face)
  if (tq >= T.door && tq < T.fill) {
    const c = show(vk), p0 = polar(DA, TK.rOut(0) + 9, 0), p1 = polar(DA, TK.rIn(0) - 1.5, 0), a = path([p0, p1], t, T.raider[0] - 0.4, 5.0);
    at(c, a.p, a.yaw); walkPose(c, t, a.moving); face(c, 'trolle', t, 0.1); if (tq < 9.5) lookAtP(c, W.camPos, smooth(8.0, 8.4, t) * (1 - smooth(9.2, 9.5, t)));
    const inside = a.p.length() < TK.rOut(0) - 0.4; if (inside && !shot.cut) c.root.visible = tq < T.raider[1] - 0.1 && a.p.length() > TK.rIn(0) + 0.6;
    vk.held.forEach((h) => { h.visible = c.root.visible; });
  }
  // C 14.3-16.5: you climb the ladder, step in, pull it up
  if (tq >= T.reached - 0.1 && tq < T.raised[0] + 0.3) {
    const c = show(you); W.ladderX.visible = true;
    if (tq < T.enter[0]) { climbPose(c, arc(t, T.climb[0] - 0.75, T.climb[1]), t, 0.78); placeLadder(0); face(c, 'focused', t); }
    else if (tq < T.pull[0]) { const u = arc(t, T.enter[0], T.enter[1]); const p = lp3(polar(DA, TK.rOut(SILL) + 0.6, SILL), polar(DA, TK.rIn(SILL) - 0.6, SILL), easeInOut(u)); legs(c, t * 8, 0.4); at(c, p, DA + Math.PI); rest(c, t); placeLadder(0); face(c, 'happy', t); }
    else { const u = arc(t, T.pull[0], T.pull[1]); const p = polar(DA, TK.rIn(SILL) + 0.3, SILL); legs(c, 0, 0); at(c, p, DA); c.torso.rotation.x = 0.25 * (1 - u); placeLadder(u);
      if (u < 0.98) { W.ladderX.updateMatrixWorld(true); const top = W.ladderX.localToWorld(v3(0, W.ladderX.len - 0.5, 0)); for (const s of [0, 1]) reach(c, s, top.clone().add(v3(Math.cos(DA) * (s ? 0.6 : -0.6), 0, -Math.sin(DA) * (s ? 0.6 : -0.6))), v3(0, -1, 0)); }
      else rest(c, t);
      face(c, u > 0.5 ? 'smug' : 'focused', t); W.ladderX.visible = u < 0.999; }
  }
  // D 18.1-20.8: a Viking leads a monk away past the huts (the monk's sad, the Viking's grin)
  if (tq >= T.slaves[0] && tq < T.slaves[1]) {
    const p0 = W.hutPath[0], p1 = W.hutPath[1], a = path([p0, p1], t, T.slaves[0], 3.2);
    const m = show(W.monks[2]), v = show(vk); const side = v3(Math.cos(a.yaw), 0, -Math.sin(a.yaw));
    at(m, a.p.clone().addScaledVector(side, -1.6), a.yaw); at(v, a.p.clone().addScaledVector(side, 1.6).addScaledVector(fwdV(a.yaw), -0.6), a.yaw);
    walkPose(m, t, true); walkPose(v, t + 0.3, true); m.torso.rotation.x = 0.15; face(m, 'sad', t); face(v, 'smug', t, 0.5);
    m.root.updateMatrixWorld(true); const sh = m.arms[m.sxL].getWorldPosition(v3()).add(v3(0, 0.15, 0)); reach(v, v.sxR, sh, v3(0, -1, 0.3));
    vk.held[0].visible = true;
  }
  // E 22.9-24.3: monks and relics on the floors (cutaway)
  if (tq >= T.fmonks && tq < T.sails[0]) {
    const spots = [[1, -0.25], [3, 0.3], [5, -0.3], [7, 0.25]];
    spots.forEach(([fl, sx], i) => { const c = show(W.monks[i + 1]); const y = fl * TWR.ST, r = TK.rIn(y); const p = v3(sx * r * 1.1, y, -r * 0.55); legs(c, 0, 0); at(c, p, sx > 0 ? -0.4 : 0.4); rest(c, t, i); face(c, ['happy', 'neutral', 'smug', 'happy'][i], t, i * 0.3);
      c.root.scale.setScalar(Math.max(1e-3, pop(t - T.fmonks - i * 0.12, 0.15, 1.15))); c.root.position.y = y;
      const ch = W.carry[i]; ch.visible = true; ch.position.copy(p).add(v3(-sx * 2.4, 0, 0.3)); ch.rotation.y = 0.3 * sx; ch.scale.setScalar(Math.max(1e-3, pop(t - T.fmonks - 0.5 - i * 0.12, 0.15, 1.2))); });
  }
  // F 24.3-26.5: you at the enclosure wall watch the sails glide past too late
  if (tq >= T.sails[0] && tq < T.sails[1]) { const c = show(you); legs(c, 0, 0); at(c, W.lookout, Math.PI); rest(c, t); lookAtP(c, W.ships[0].position.clone().add(v3(0, 12, 0)), 0.9); face(c, tq < T.late ? 'neutral' : 'shocked', t); if (tq >= T.late) { for (const s of [0, 1]) { c.arms[s].rotation.set(-0.6, 0, 0.5 * c.sx[s]); c.elbow[s].rotation.x = -1.6; } } }
  // G 26.6-30.3: you at the top, looking out each window
  if (tq >= T.top && tq < T.roof) { const c = show(you); const y = 9 * TWR.ST - 9.6 + 0.0; const yy = 86.4; legs(c, 0, 0); at(c, v3(0, yy, -1.4), Math.PI); rest(c, t);
    const dirs = [Math.PI * 1.25, Math.PI * 0.75, Math.PI * 1.75, Math.PI * 0.25]; if (tq >= T.dirs[0]) { const k = Math.min(3, Math.floor((tq - T.dirs[0]) / 0.36)); c.root.rotation.y = lerp(c.root.rotation.y, dirs[k] + Math.PI, 0); lookAtP(c, polar(dirs[k], 30, yy + 4), 1); c.root.rotation.y = Math.PI + clamp(dirs[k] - Math.PI, -1.2, 1.2) * 0.6; }
    face(c, tq < T.windows[0] ? 'neutral' : 'focused', t); void y; }
  // H 42.7-47.6: the raid: the monks grab the relics and sprint; climb; the last pulls the ladder up
  if (tq >= T.grab - 0.3 && tq < T.pullup[1] + 0.6) raid(t, tq, shot);
  // I 47.8-55.5: the raiders circle; the leader at the wall looks up
  if (tq >= T.ships[1] - 0.2 && tq < T.found[0]) {
    W.viks.forEach((c, i) => { show(c); c.held.forEach((h) => { h.visible = true; }); });
    if (tq < T.nodoor) { W.viks.forEach((c, i) => { const a0 = i * Math.PI / 2 + (t - T.circle[0]) * 0.32, r = TK.rOut(0) + 6; const p = polar(a0, r, 0); at(c, p, a0 + Math.PI / 2); walkPose(c, t + i * 0.2, true); face(c, 'angry', t, i * 0.2); lookAtP(c, v3(0, 30, 0), 0.6); }); }
    else { W.viks.forEach((c, i) => { const a0 = DA + 0.55 + i * 0.5 + (i ? 0.3 : 0), r = TK.rOut(0) + (i ? 5.5 : 1.35); at(c, polar(a0, r, 0), a0 + Math.PI); legs(c, 0, 0); rest(c, t, i); lookAtP(c, v3(0, 40, 0), 1); face(c, tq < T.high ? 'skeptic' : 'shocked', t, i * 0.3);
      if (i === 0) { c.root.updateMatrixWorld(true); const pw = polar(a0 + 0.12, TK.rOut(5.2) + 0.15, 5.2); reach(c, c.sxR, pw, v3(0.2, -1, 0)); } }); }
  }
  // J 56.3-60.6: a Viking beside the foundation (cutaway): knee deep
  if (tq >= T.found[0] && tq < T.cut[0]) { const c = show(vk); c.held.forEach((h) => { h.visible = true; }); legs(c, 0, 0); at(c, v3(TK.rOut(0) + 3.6, 0, -1.2), Math.PI * 0.5 + 0.35); rest(c, t); face(c, 'skeptic', t); lookAtP(c, W.camPos, 0.5); }
  // K 63.9-66.7: you at the bell rope
  if (tq >= T.bell && tq < T.ring[0] + 0.62) { const c = show(you); legs(c, 0, 0); at(c, v3(3.0, 86.4, -1.8), -Math.PI * 0.5 - 0.3); rest(c, t); face(c, 'happy', t); const rp = W.ropeEnd.clone(); if (tq >= T.ring[0] - 0.3) { reach(c, c.sxR, rp, v3(0, -1, 0)); reach(c, 1 - c.sxR, rp.clone().add(v3(0, -0.6, 0)), v3(0, -1, 0)); } }
  // L 66.7-69: the raiders give up and walk back to the ship
  if (tq >= T.ring[0] + 0.62 && tq < T.hide) { W.viks.forEach((c, i) => { show(c); c.held.forEach((h) => { h.visible = true; }); const p0 = polar(-1.3 + i * 0.22, 24 + i * 3, 0), p1 = p0.clone().add(v3(-4, 0, -16)); const a = path([p0, p1], t, T.giveup - 0.2, 4.5); at(c, a.p, a.yaw); walkPose(c, t + i * 0.3, a.moving); face(c, tq < T.giveup ? 'angry' : 'sad', t, i * 0.2); if (tq >= T.giveup) c.torso.rotation.x = 0.2; }); }
  // M 72.6-75.8: you wave from the raised door
  if (tq >= T.bellhouse[0] && tq < T.end + 1) { }
  void cam;
}
// the ladder (W.ladderX): u = 0 leaning against the sill, u 0..1 pulled up and in through the door
function placeLadder(u) {
  const L = W.ladderX; L.scale.setScalar(1);
  if (u <= 0) { L.position.copy(LBASE); L.quaternion.setFromUnitVectors(v3(0, 1, 0), LDIR); return; }
  // top point slides in through the doorway while the ladder swings near level
  const k1 = smooth(0, 0.35, u), k2 = smooth(0.3, 1, u);
  const top = lp3(LTOP, polar(DA, TK.rIn(SILL) - 2.0, SILL + 2.6), k1 * 0.25 + k2 * 0.75);
  top.y = lerp(LTOP.y, SILL + 2.6, k1);
  const lvl = dirA(DA).multiplyScalar(-1).add(v3(0, 0.12, 0)).normalize();   // ladder pointing (base -> top) inward, nearly level
  const d = lp3(LDIR, lvl, easeInOut(k1)).normalize();
  L.position.copy(top).addScaledVector(d, -L.len); L.quaternion.setFromUnitVectors(v3(0, 1, 0), d);
}
// climbing: u 0..1 up the ladder; hands on the rails, feet on the rungs
function climbPose(c, u, t, rate = 0.8) {
  const yHip = lerp(c.m.hip * 0.6, SILL + c.m.hip * 0.35, u), along = (yHip - c.m.hip * 0.6) / LDIR.y;
  const base = LBASE.clone().addScaledVector(LDIR, along).add(dirA(DA).multiplyScalar(1.05));
  base.y = Math.max(0, yHip - c.m.hip);
  at(c, base, DA + Math.PI); c.torso.rotation.x = 0.12;
  const ph = u * Math.PI * 2 * 4; legs(c, ph, 0.0); for (const i of [0, 1]) { const s = Math.sin(ph + i * Math.PI); c.legs[i].rotation.x = -0.55 - 0.45 * Math.max(0, s); c.knee[i].rotation.x = 0.9 + 0.6 * Math.max(0, s); }
  c.hips.position.y = c.m.hip / c.q * 0.92;
  c.root.updateMatrixWorld(true);
  for (const s of [0, 1]) { const hy = yHip + 1.6 + 0.5 * Math.sin(ph + s * Math.PI); const along2 = (hy - LBASE.y) / LDIR.y; const side = v3(Math.cos(DA), 0, -Math.sin(DA)).multiplyScalar(c.sx[s] * 0.72);
    reach(c, s, LBASE.clone().addScaledVector(LDIR, along2).add(side).add(dirA(DA).multiplyScalar(0.3)), v3(0, -1, 0).add(dirA(DA))); }
  void rate; void t;
}
// the raid: three monks (B, C, you) grab relics at the church door, sprint, climb, and you pull the ladder up
function raid(t, tq, shot) {
  W.ladderX.visible = tq < T.pullup[1] + 0.05; placeLadder(tq >= T.pullup[0] ? arc(t, T.pullup[0], T.pullup[1]) : 0);
  const order = [W.monks[1], W.monks[3], W.monks[0]], ch = W.chDoor, foot = LBASE.clone().add(dirA(DA).multiplyScalar(1.4));
  order.forEach((c, i) => {
    rs(c); c.root.visible = true; const tr = T.sprint[0] + i * 0.4, tc = 45.0 + i * 0.42, tin = tc + 0.95;
    const rel = W.carry[i];
    if (tq < tr) { const p = ch.clone().add(v3(0, 0, (i - 1) * 2.6)).addScaledVector(dirA(DA), -2); legs(c, 0, 0); at(c, p, DA + Math.PI); face(c, 'scared', t, i * 0.3); rel.visible = tq >= T.grab + i * 0.12; holdChest(c, rel, p, DA + Math.PI); if (!rel.visible) rest(c, t); return; }
    if (tq < tc) { const pts = [ch.clone().add(v3(0, 0, (i - 1) * 2.6)).addScaledVector(dirA(DA), -2), foot]; const a = path(pts, t, tr, 15); at(c, a.p, a.yaw); walkPose(c, t + i * 0.2, true, true); holdChest(c, rel, a.p, a.yaw); rel.visible = true; face(c, 'scared', t, i * 0.3); if (!a.moving && tq > tr + 0.6) { legs(c, 0, 0); } return; }
    if (tq < tin) { climbPose(c, arc(t, tc, tin), t); face(c, 'focused', t, i); rel.visible = false; return; }
    if (i < 2) { if (shot.cut) { c.root.visible = false; } else c.root.visible = false; return; }
    // you: in the doorway, pulling the ladder up (troll face)
    const p = polar(DA, TK.rIn(SILL) + 0.3, SILL); legs(c, 0, 0); at(c, p, DA); const u = arc(t, T.pullup[0], T.pullup[1]);
    if (tq >= T.pullup[0] && u < 0.98) { W.ladderX.updateMatrixWorld(true); const top = W.ladderX.localToWorld(v3(0, W.ladderX.len - 0.5, 0)); for (const s of [0, 1]) reach(c, s, top.clone().add(v3(Math.cos(DA) * (s ? 0.6 : -0.6), 0, -Math.sin(DA) * (s ? 0.6 : -0.6))), v3(0, -1, 0)); } else rest(c, t);
    face(c, 'trolle', t, 0.4);
  });
}
function holdChest(c, ch, p, yaw) { if (!ch.visible) return; const B = p.clone().addScaledVector(fwdV(yaw), 1.3).add(v3(0, W.chestY - 1.0, 0)); ch.position.copy(B).add(v3(0, -0.55, 0)); ch.rotation.set(0, yaw, 0); ch.scale.setScalar(0.85);
  const sideV = v3(Math.cos(yaw), 0, -Math.sin(yaw)); for (const s of [0, 1]) reach(c, s, B.clone().addScaledVector(sideV, c.sx[s] * 0.75).add(v3(0, -0.15, 0)), v3(0, -1, 0)); }

// ---- effects: smoke, fire, sound rings, dust ----
function fx(t, tq) {
  const sl = [];
  // the stacking rings: dust puffs where each ring lands
  for (let i = 0; i < 10; i++) { const t0 = T.stack[0] + (i + 1) * (T.stack[1] - T.stack[0]) / 10; if (t > t0 && t < t0 + 1.2 && i === 0) for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2; sl.push({ t0, pos: polar(a, 9.5, 0.6), vel: polar(a, 7, 0.5), size: 3.2, grow: 2.2, dur: 1.1, color: '#d8c8a8', alpha: 0.55 }); } }
  // the wooden roof burns: smoke, then a big puff hides it as it goes
  if (t > T.burn && t < T.gone + 2) for (let k = Math.ceil((t - 2.5) * 14); k <= Math.floor(t * 14); k++) { const t0 = k / 14; if (t0 < T.burn || t0 > T.gone + 0.5) continue; sl.push({ t0, pos: v3((R1(k) - 0.5) * 8, TWR.H + 4 + R1(k + 2) * 10, (R1(k + 4) - 0.5) * 8), vel: v3((R1(k + 6) - 0.5) * 3, 6, (R1(k + 7) - 0.5) * 3), rise: 3, size: 6, grow: 2.2, dur: 2.2, color: '#5a4e46', alpha: 0.7 }); }
  if (t > T.gone - 0.12 && t < T.gone + 2) for (let j = 0; j < 24; j++) { const a = j / 24 * Math.PI * 2; sl.push({ t0: T.gone - 0.12, pos: polar(a, 4, TWR.H + 6 + (j % 3) * 4), vel: polar(a, 10, 3), size: 11, grow: 1.6, dur: 1.5, color: '#efe8de', alpha: 0.95 }); }
  // the seal: stone dust off the cap
  if (t > T.seal && t < T.seal + 1.4) for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; sl.push({ t0: T.seal, pos: v3(0, TWR.H + TWR.CAP - 2, 0).add(polar(a, 1, 0)), vel: polar(a, 6, 1), size: 2.4, grow: 2, dur: 1.2, color: '#d6c8b0', alpha: 0.6 }); }
  // the cracks beat: grit falling from the cracked base
  if (t > T.crack + 0.5 && t < T.cut[1]) for (let k = Math.ceil((t - 1.2) * 18); k <= Math.floor(t * 18); k++) { const t0 = k / 18; if (t0 < T.crack + 0.5) continue; sl.push({ t0, pos: polar(DA + (R1(k) - 0.5) * 0.5, TK.rOut(6) + 0.4, 6 + R1(k + 1) * 6), vel: v3(0, -6, 0), size: 1.2, grow: 1.5, dur: 1.0, color: '#b8ab98', alpha: 0.6 }); }
  // the ground-door raider: dust kicked at the door
  W.smoke.set(t, sl);
  // fire on the wooden roof: flickering flame cones (emissive, opaque)
  const fire = tq >= T.burn && tq < T.gone; W.fire.visible = fire;
  if (fire) { const k = smooth(T.burn, T.burn + 0.5, t); W.fire.children.forEach((f, i) => { const n = 0.75 + 0.35 * noise1(tq * 9 + i * 3.1); f.scale.set(n * k, (0.7 + 0.6 * noise1(tq * 11 + i)) * k, n * k); }); }
  // the bell's sound rings: expanding gold rings out of the four windows
  const rr = []; if (t > T.ring[0] && t < T.ring[1] + 1.0) for (let k = 0; k < 6; k++) { const t0 = T.ring[0] + k * 0.45, u = (t - t0) / 1.5; if (u > 0 && u < 1) rr.push(u); }
  W.rings.forEach((m, i) => { const u = rr[i]; m.visible = u != null; if (u != null) { m.scale.setScalar(6 + u * 70); m.material.opacity = 0.85 * (1 - u); } });
  // the cracks
  const cu = arc(t, T.crack, T.crack + 0.8); W.cracks.visible = tq >= T.crack && tq < T.cut[1]; W.cracks.children.forEach((m) => { m.visible = cu > m.userData.k; });
}

// ---- the VFX layer: impact frame, focus / speed lines, motes ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60), hitP = v3(0, TWR.H + TWR.CAP - 2, 0);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, hitP, cam); }
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.raise && t < T.raise + 0.45) Object.assign(afx, { focus: 0.5 * (1 - (t - T.raise) / 0.45), color: 'rgba(255,248,225,0.45)', cx: 0.5, cy: 0.45, inner: 0.6 });
  if (t > T.seal + 1 / 60 && t < T.seal + 0.5) Object.assign(afx, { focus: 0.7 * (1 - (t - T.seal) / 0.5), color: 'rgba(255,255,255,0.5)', cx: 0.5, cy: 0.3, inner: 0.5 });
  if (t > T.sprint[0] && t < T.climbs[0]) Object.assign(afx, { streak: 0.28, angle: 0, streakColor: 'rgba(255,245,225,0.3)' });
  if (t > T.late && t < T.late + 0.45) Object.assign(afx, { focus: 0.55 * (1 - (t - T.late) / 0.45), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.45, inner: 0.55 });
  W.afx.set(t, afx);
  W.motes.material.uniforms.uT.value = t;
}

// ---- shots (9:16; the vertical first, medium framings, action wide) ----
function shots() {
  const Sx = [], add = (name, t0, f, cut = false) => Sx.push({ name, t0: () => t0, f: (u, t) => ({ ...f(u, t), cut }), t1: () => 0 });
  const Dd = dirA(DA), Ds = v3(Math.cos(DA), 0, -Math.sin(DA)), DP = (r, y, s = 0) => Dd.clone().multiplyScalar(r).addScaledVector(Ds, s).setY(y);
  add('aerial', 0, (u) => ({ pos: v3(150 - u * 6, 92 - u * 3, 190 - u * 8), look: v3(-6, 4, -30), fov: 50 }));
  add('stack', T.stack[0] - 0.05, (u) => ({ pos: v3(96 - u * 4, 58, 132 - u * 6), look: v3(0, 30, 0), fov: 52 }));
  add('hideout', T.hideout, (u) => ({ pos: v3(88 - u * 3, 46, 150 - u * 5), look: v3(0, 56, 0), fov: 56 }));
  add('church', T.church, (u) => ({ pos: DP(64, 9, 22 - u * 2), look: DP(18, 12, -2), fov: 56 }));
  add('raider', T.door - 0.04, (u) => ({ pos: DP(30 - u * 3, 7, 12), look: DP(11, 4.0, 1), fov: 54 }));
  add('raise', T.so, (u) => ({ pos: DP(40 - u * 3, 12, 14), look: DP(6, 9.5, 0), fov: 50 }));
  add('iron', T.iron[0], (u) => ({ pos: DP(20 - u * 2, 13, 4), look: DP(TK.rOut(SILL), 12.4, 0), fov: 40 }));
  add('hoop', T.hoop - 0.04, (u) => ({ pos: DP(28 - u * 1.5, 8, 11), look: DP(9, 7.0, 5.5), fov: 62 }));
  add('ladder', T.reached, (u) => ({ pos: DP(30 - u * 2, 10, 13), look: DP(8, 9.0, 0), fov: 52 }));
  add('raised', T.raised[0], (u) => ({ pos: DP(30, 15, -12 - u * 2), look: DP(6, 12.5, 0), fov: 54 }));
  add('slaves', T.slaves[0], (u, t) => { const a = path([W.hutPath[0], W.hutPath[1]], t, T.slaves[0], 3.2), sd = v3(Math.cos(a.yaw), 0, -Math.sin(a.yaw)); return { pos: a.p.clone().addScaledVector(fwdV(a.yaw), 13).addScaledVector(sd, 6).add(v3(0, 6, 0)), look: a.p.clone().add(v3(0, 3.4, 0)), fov: 54 }; });
  add('floors', T.slaves[1], (u) => ({ pos: v3(16, 74 - u * 10, 66), look: v3(0, 44 - u * 10, -3), fov: 60 }), true);
  add('relic', T.fmonks - 0.1, (u) => ({ pos: v3(10, 28 + u * 6, 40), look: v3(0, 30 + u * 6, -4), fov: 54 }), true);
  add('sails', T.sails[0], (u) => ({ pos: W.lookout.clone().add(v3(4, 7, 14)), look: W.lookout.clone().add(v3(-4, 6, -30)), fov: 58 }));
  add('late', 25.4, (u) => ({ pos: W.lookout.clone().add(v3(-5, 6.5, -13 + u)), look: W.lookout.clone().add(v3(0, 3.8, 0)), fov: 54 }));
  add('top', T.top, (u) => ({ pos: v3(2, 92, 34 - u * 3), look: v3(0, 89, -2), fov: 54 }), true);
  add('windows', T.dirs[0], (u) => ({ pos: polar(-0.4 + u * 0.6, 42, 94), look: v3(0, 89.5, 0), fov: 50 }), true);
  add('roof', T.roof - 0.2, (u) => ({ pos: v3(18, 88 + u * 2, 58), look: v3(0, 101, 0), fov: 52 }));
  add('rings', T.gone + 0.2, (u) => ({ pos: v3(8, 104 + u * 2, 44), look: v3(0, 104, -2), fov: 54 }), true);
  add('cap', T.cap[0], (u) => ({ pos: v3(56, 62, 150 - u * 4), look: v3(0, 60, 0), fov: 54 }), true);
  add('morning', T.morning, (u) => ({ pos: v3(-40 + u * 4, 64, 120 - u * 6), look: v3(10, 22, -90), fov: 56 }));
  add('grab', T.grab - 0.3, (u) => ({ pos: W.chDoor.clone().addScaledVector(Ds, 16).addScaledVector(Dd, -16).setY(7), look: W.chDoor.clone().addScaledVector(Dd, -4).setY(3.5), fov: 58 }));
  add('sprint', T.sprint[0] + 0.3, (u) => ({ pos: DP(25, 7, -27), look: DP(21 - u * 4, 4, 0), fov: 58 }));
  add('climbs', T.climbs[0] - 0.1, (u) => ({ pos: DP(30, 9, 15 - u * 2), look: DP(8, 9, 0), fov: 54 }));
  add('pullup', T.pullup[0] - 0.1, (u) => ({ pos: DP(17, 13.5, 6), look: DP(TK.rOut(SILL), 12, 0), fov: 50 }));
  add('circle', T.circle[0], (u) => ({ pos: polar(DA + 0.3 + u * 0.6, 40, 30), look: polar(DA + 0.3 + u * 0.6, 5, 5), fov: 58 }));
  add('nodoor', T.nodoor, (u) => ({ pos: polar(DA + 0.75 + u * 0.7, 26, 6), look: polar(DA + 0.6, 6, 10 + u * 6), fov: 56 }));
  add('high', T.high, (u) => ({ pos: polar(DA + 0.55, 24, 4), look: polar(DA + 0.3, 7, lerp(6, 12, easeInOut(clamp(u * 1.5)))), fov: 54 }));
  add('found', T.found[0], (u) => ({ pos: v3(20 - u * 2, 3.0, 24 - u * 3), look: v3(8.5, -0.2, -1), fov: 46 }), true);
  add('cut', T.cut[0], (u) => ({ pos: DP(27 - u * 3, 7, 7), look: DP(8, 6.5, 0), fov: 56 }));
  add('bell', T.bell - 0.15, (u) => ({ pos: v3(4, 90, 24 - u * 2), look: v3(0, 89.5, -2), fov: 52 }), true);
  add('ring', T.ring[0] + 0.62, (u, t) => { const c = v3(); for (let i = 0; i < 4; i++) { const p0 = polar(-1.3 + i * 0.22, 24 + i * 3, 0); c.add(path([p0, p0.clone().add(v3(-4, 0, -16))], t, T.giveup - 0.2, 4.5).p); } c.multiplyScalar(0.25);
    return { pos: c.clone().add(v3(-24, 8, 4)), look: c.clone().add(v3(6, 9, -2)), fov: 58 }; });
  add('hide', T.hide, (u) => ({ pos: v3(30, 60, 160 - u * 6), look: v3(0, 58, 0), fov: 52 }), true);
  add('bellhouse', T.bellhouse[0], (u) => ({ pos: polar(Math.PI * 1.25 + 0.04, 17 - u * 1.5, 90.0), look: v3(0, 89.2, -1.2), fov: 36 }));
  add('congrats', T.congrats, (u) => ({ pos: polar(DA - 1.3, 88 - u * 6, 5 + u * 2), look: v3(0, 52, 0), fov: 58 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.raised[0] && t < T.raised[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.tw.doorR, W.tw.jambs], keepSat: 1.35 });
  if (t >= T.cap[0] && t < T.cap[1]) return cm.set({ mono: 1, contrast: 1.25, only: W.capKeep, keepSat: 1.35 });
  if (t >= T.bellhouse[0] && t < T.bellhouse[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.tw.bell], keepSat: 1.4 });
  return cm.set({ mono: 0 });
}

// ---- overlays: the place / date line, measurement labels ----
function labels(t, tq, cam) {
  W.title.style.display = tq < T.label[1] ? 'block' : 'none';
  const lab = (el, on, p) => { el.style.display = on ? 'block' : 'none'; if (!on) return; const q = p.clone().project(cam); el.style.left = `${(q.x * 0.5 + 0.5) * 1080}px`; el.style.top = `${(0.5 - q.y * 0.5) * 1920}px`; };
  lab(W.lab30, tq >= T.hideout + 0.05 && tq < T.church, v3(0, TWR.H + TWR.CAP, 0).add(polar(DA - 1.2, 15, 0)));
  lab(W.lab3, tq >= T.hoop + 0.2 && tq < T.reached, W.m3.position.clone().add(v3(0, 5.2, 0)));
  lab(W.lab06, tq >= T.found[0] + 1.2 && tq < T.cut[0], W.m06.position.clone().add(v3(0.6, -0.6, 0)));
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50, cut: Q.get('cut') === '1' }; } }
  const cut = !!sh.cut; W.camPos = sh.pos.clone();
  // the world: cut or whole
  W.groundFull.visible = !cut; W.groundCut.visible = cut; W.encl.setCut(cut);
  W.front.forEach((o) => { o.visible = !cut; });
  const st = towerState(t, tq, cut); W.tw.set(st);
  // the stacking rings drop in
  W.tw.stack.forEach((m, i) => { const t0 = T.stack[0] + i * (T.stack[1] - T.stack[0]) / 10; const u = arc(t, t0, t0 + 0.22); m.position.y = (1 - easeIn(u)) * 40; });
  // the stone cap rings drop in, one by one; the capstone slams
  W.tw.caps.full.concat(W.tw.caps.half).forEach((m, j) => { const i = j % 9; const t0 = T.rings[0] + i * (T.rings[1] - T.rings[0]) / 9; const u = tq < T.rings[0] ? 1 : arc(t, t0, t0 + 0.28); m.position.y = (1 - easeIn(u)) * 26; });
  { const u = tq < T.rings[0] ? 1 : arc(t, T.seal - 0.3, T.seal); W.tw.capstone.position.y = TWR.H + TWR.CAP * (9.5) / 10 + (1 - easeIn(u)) * 30; }
  W.tw.roofW.scale.setScalar(Math.max(1e-3, pop(t - T.roof, 0.18, 1.1)));
  W.tw.bell.position.y = 90.6 + (1 - easeOut(arc(t, T.bell, T.bell + 0.35))) * 6;
  { const sw = t > T.ring[0] ? Math.sin((t - T.ring[0]) * 5.2) * 0.45 * (1 - smooth(T.ring[1], T.ring[1] + 2, t)) : 0; W.tw.bell.rotation.z = sw; W.tw.bell.clapper.rotation.z = -sw * 0.8; }
  W.ropeEnd = W.tw.bell.localToWorld(v3(0, -1.0, 0)).add(v3(2.8, -2.2, -0.6));
  W.rope.visible = tq >= T.bell + 0.3 && tq < T.ring[0] + 0.62; if (W.rope.visible) { W.tw.bell.updateMatrixWorld(true); const a = W.tw.bell.localToWorld(v3(0, 0.1, 0)), b = W.ropeEnd; W.rope.position.copy(a).lerp(b, 0.5); W.rope.scale.set(1, a.distanceTo(b), 1); W.rope.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); }
  // the hoop + measures
  W.hoop.visible = tq >= T.hoop && tq < T.reached + 1.1; W.hoop.scale.setScalar(Math.max(1e-3, pop(t - T.hoop, 0.18, 1.15)));
  W.m30.visible = tq >= T.hideout && tq < T.church; W.m30.set(easeOut(arc(t, T.hideout, T.hideout + 0.45)));
  W.m3.visible = tq >= T.hoop + 0.1 && tq < T.reached; W.m3.set(easeOut(arc(t, T.hoop + 0.1, T.hoop + 0.4)));
  W.m06.visible = tq >= T.found[0] + 1.0 && tq < T.cut[0]; W.m06.set(easeOut(arc(t, T.found[0] + 1.0, T.found[0] + 1.3)));
  W.footGlow.visible = tq >= T.found[0] + 0.6 && tq < T.cut[0]; W.footGlow.material.emissiveIntensity = 0.8 + 0.4 * Math.sin(t * 6);
  // the ships: one glides past the lookout; in the morning they come round the bend; at the end they row away
  W.ships.forEach((s, i) => {
    const tc = Math.min(t, T.rowaway); let x = -150 + i * 62 + tc * 3.2, z; s.visible = true;
    if (t > T.rowaway) x -= (t - T.rowaway) * 9 * (1 + i * 0.2);
    z = W.riv.zAt(x) + (i - 1) * 3; s.position.set(x, 0.8, z); s.rotation.y = Math.atan2(-(W.riv.zAt(x + 1) - W.riv.zAt(x - 1)) / 2, 1) * 0 + (t > T.rowaway ? Math.PI : 0); s.row(t + i, 1);
    s.position.y = 0.8 + Math.sin(t * 1.3 + i) * 0.15;
  });
  W.riv.tick(t); W.ships[0].visible = true;
  cast(t, tq, sh);
  W.scene.updateMatrixWorld(true);
  fx(t, tq);
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  labels(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.seal, 0.3, 0.4), sk(T.gone - 0.1, 0.25, 0.2));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; sh = { ...sh, look: Lk }; }
  const wide = ['aerial', 'stack', 'hideout', 'cap', 'morning', 'hide', 'congrats', 'circle', 'floors', 'ring'].includes(sh.name);
  frame(ctx, t, sh, { steady: false, shake: 0, flash: 0, shadowSpan: wide ? 150 : 60, capT: t });
  ctx.cap.style.opacity = '1';
  return sh.name;
}

// the cast's clothes
function dressMonk(c, robe) {
  c.root.traverse((m) => { if (!m.isMesh || !m.material) return; const n = m.material.name || '';
    if (/acc_/i.test(n) && !/mustache|beard/i.test(n)) { m.visible = false; return; }
    if (/Hand/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set('#e9bd8c'); m.material.needsUpdate = true; return; }
    if (/Torso|UpperArm|LowerArm|UpperLeg|LowerLeg/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set(robe); m.material.roughness = 0.95; m.material.emissiveMap = null; m.material.needsUpdate = true; }
    else if (/Foot/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set('#3a2a1c'); m.material.needsUpdate = true; } });
}
function dressViking(c, tunic, trous) {
  c.root.traverse((m) => { if (!m.isMesh || !m.material) return; const n = m.material.name || '';
    if (/acc_/i.test(n) && !/mustache|beard/i.test(n)) { m.visible = false; return; }
    if (/Hand/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set('#e2b07e'); m.material.needsUpdate = true; return; }
    if (/LowerArm/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set('#e2b07e'); m.material.needsUpdate = true; return; }
    if (/Torso|UpperArm/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set(tunic); m.material.roughness = 0.9; m.material.needsUpdate = true; }
    else if (/UpperLeg|LowerLeg/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set(trous); m.material.roughness = 0.95; m.material.needsUpdate = true; }
    else if (/Foot/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set('#4a3220'); m.material.needsUpdate = true; } });
}

export async function setup() {
  ctx = await initStage('ep1026', { look: 'pro', avatars: [...MONKS, ...VIKS] });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix();
  // the reference's captions: one word, white, a soft dark shadow, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '80px', top: '1010px', webkitTextStroke: '3px rgba(0,0,0,0.55)', paintOrder: 'stroke fill', textShadow: '0 4px 10px rgba(0,0,0,0.55), 0 2px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'sad', 'focused', 'surprised', 'skeptic', 'angry', 'shocked', 'scared', 'blink', 'trolle']);
  // the ground: whole, and cut at z = 0 (an earth section)
  const gm = TK.grassMat(220);
  W.groundFull = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), gm); W.groundFull.rotation.x = -Math.PI / 2; W.groundFull.receiveShadow = true; scene.add(W.groundFull);
  { const g = new THREE.Group(); const top = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500), gm); top.rotation.x = -Math.PI / 2; top.position.z = -750; top.receiveShadow = true; g.add(top);
    const em = TK.earthMat(); em.map.repeat.set(160, 3); const face = new THREE.Mesh(new THREE.PlaneGeometry(3000, 80), em); face.position.set(0, -40, -0.06); face.receiveShadow = true; g.add(face);
    // the tower's inside floor (earth inside the ring) + a lip of turf on the section edge
    const lip = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.5, 0.4), TK.grassMat(40)); lip.position.set(0, -0.2, -0.26); g.add(lip);
    W.groundCut = g; scene.add(g); }
  // the tower
  W.tw = TK.tower(); scene.add(W.tw.group);
  // the earth floor inside the tower (ground level), the foundation glow
  { const m = new THREE.Mesh(new THREE.CircleGeometry(TK.rIn(0), 40), TK.earthMat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.receiveShadow = true; scene.add(m); }
  W.footGlow = new THREE.Mesh(TK.ringWall({ y0: -0.6 * TK.M - 0.05, y1: 0.02, ro: () => TWR.R0 + 0.78, ri: () => TK.rIn(0) - 0.48, a0: Math.PI / 2, a1: Math.PI * 1.5, seg: 64 }), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb030', emissiveIntensity: 1, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(W.footGlow);
  // the church, huts, enclosure, river, ships, hills, trees
  W.church = TK.church(); W.church.position.copy(dirA(DA).multiplyScalar(CH_D)); W.church.rotation.y = DA - Math.PI / 2; scene.add(W.church);
  W.chDoor = dirA(DA).multiplyScalar(CH_D - W.church.L / 2 - 1.2);
  W.front = [];
  const huts = [[-34, -24, 5], [-56, 26, 4.4], [-22, 34, 5.2], [28, 40, 4.6], [-50, -40, 4.2]];
  for (const [x, z, r] of huts) { const h = TK.hut(r); h.position.set(x, 0, z); h.rotation.y = Math.atan2(-x, -z); scene.add(h); if (z > 0) W.front.push(h); }
  W.hutPath = [v3(-28, 0, 14), v3(-62, 0, -28)];
  W.encl = TK.enclosure(76, [[Math.PI * 1.02, Math.PI * 1.08]]); scene.add(W.encl);
  W.lookout = v3(-14, 0, -72);
  W.riv = TK.river(-150, 14); scene.add(W.riv);
  W.ships = [0, 1, 2].map(() => { const s = TK.longship(34); scene.add(s); return s; });
  scene.add(TK.hills());
  { try { const { createAsset } = await import('/web/assets/pfkits/medieval/tree-oak.mjs');
      const TR = [[-60, -60, 1.3], [-80, -10, 1.5], [52, -64, 1.4], [-90, 40, 1.6], [96, -40, 1.5], [-120, -110, 1.8], [40, -112, 1.6], [130, -100, 1.7], [-140, 20, 1.9], [140, 60, 1.8], [-62, 58, 1.4], [16, -128, 1.4], [-170, -60, 2]];
      TR.forEach(([x, z, s], i) => { const o = createAsset({ colorway: 'summer-oak', tallness: 0.9 + R1(i) * 0.4 }); o.scale.setScalar(s * TK.M * 1.2); o.position.set(x, 0, z); o.rotation.y = R1(i + 9) * 6; o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); scene.add(o); if (z > 0) W.front.push(o); });
    } catch (e) { console.warn('oaks', e.message); } }
  // the cast
  U.skinGlow = 0.1;
  const mk = (av, q, pre) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); if (pre) pre(c); jointify(c); c.m = measureC(c); c.held = []; return c; };
  const robes = ['#6b4a30', '#5e4230', '#74513a', '#654634', '#6f4c2e'];
  W.monks = MONKS.map((a, i) => mk(a, 0.92, (c) => dressMonk(c, robes[i])));
  const tun = [['#3f6a3a', '#5a4a3a'], ['#2f4f7a', '#4a3e34'], ['#8a3226', '#4e4238'], ['#6a5a2a', '#3e3a34']];
  W.viks = VIKS.map((a, i) => mk(a, 0.98, (c) => dressViking(c, ...tun[i])));
  for (const ch of [...W.monks, ...W.viks]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); ch.sxR = ch.sx[0] < 0 ? 0 : 1; ch.sxL = 1 - ch.sxR; }
  { const c = W.monks[0]; rs(c); legs(c, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); W.chestY = c.arms[0].getWorldPosition(v3()).y - 0.55; }
  // monk robes: a skirt from the waist to the shins (on the hips), a rope belt, a tonsure fringe
  for (const c of W.monks) { rs(c); legs(c, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const hb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh && /LowerTorso/i.test(o.material?.name || '')) hb.expandByObject(o); }); const hp = c.hips.getWorldPosition(v3());
    const half = Math.max(hb.max.x - hp.x, hp.x - hb.min.x, (hb.max.z - hb.min.z) / 2), top = hb.max.y - hp.y, len = top + c.m.thigh + c.m.shin * 0.62;
    const robeM = new THREE.MeshStandardMaterial({ color: c.root.getObjectByProperty('isMesh', true) ? '#6b4a30' : '#6b4a30', roughness: 0.95, side: THREE.DoubleSide });
    c.root.traverse((o) => { if (o.isMesh && /UpperTorso/i.test(o.material?.name || '')) robeM.color.copy(o.material.color); });
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(half + 0.06, half + 0.55, len, 20, 1, false), robeM); sk.position.y = (top - len / 2) / c.q; sk.scale.setScalar(1 / c.q); sk.scale.z *= 0.8; sk.castShadow = true; c.hips.add(sk);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(half + 0.16, 0.09, 6, 20), new THREE.MeshStandardMaterial({ color: '#c8b48a', roughness: 0.9 })); belt.rotation.x = Math.PI / 2; belt.scale.set(1 / c.q, 0.8 / c.q, 1 / c.q); belt.position.y = (top - 0.1) / c.q; c.hips.add(belt);
    const hb2 = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !/acc_/i.test(o.material?.name || '')) hb2.expandByObject(o); }); const hc = c.head.worldToLocal(hb2.getCenter(v3())), hs = hb2.getSize(v3());
    const fr = new THREE.Mesh(new THREE.TorusGeometry(Math.max(hs.x, hs.z) / 2 / c.q * 0.98, 0.16 / c.q, 6, 24), new THREE.MeshStandardMaterial({ color: ['#6a5848', '#bfbab2', '#d8d4cc', '#4a3a2c', '#5e4a38'][W.monks.indexOf(c)], roughness: 0.95 })); fr.rotation.x = Math.PI / 2; fr.position.copy(hc).add(v3(0, hs.y / c.q * 0.18, -0.05 / c.q)); fr.scale.z = 0.92; c.head.add(fr);
  }
  // Viking kit: a helmet, a round shield on the left forearm, a spear / axe in the right hand
  const shc = [['#b8322a', '#e8dcc0'], ['#2f5f9a', '#e8dcc0'], ['#d9a52e', '#3a2a1a'], ['#2e6a3a', '#e8dcc0']];
  W.viks.forEach((c, i) => { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const hb2 = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !/acc_/i.test(o.material?.name || '')) hb2.expandByObject(o); }); const hc = c.head.worldToLocal(hb2.getCenter(v3())), hs = hb2.getSize(v3());
    const hm = TK.helmet(Math.max(hs.x, hs.z) / 2 / c.q * 1.06); hm.position.copy(hc).add(v3(0, hs.y / c.q * 0.12, 0)); c.head.add(hm);
    const sd = TK.shield(1.25, ...shc[i]); sd.scale.setScalar(1 / c.q); const el = c.elbow[c.sxL]; sd.position.set(c.sx[c.sxL] * 0.35 / c.q, -c.J.fa * 0.55, 0); sd.rotation.set(0, Math.PI / 2 * c.sx[c.sxL], 0); el.add(sd); c.held.push(sd);
    const wp = i % 2 ? TK.axe(3.2) : TK.spear(8); wp.scale.setScalar(1 / c.q); const er = c.elbow[c.sxR]; wp.position.set(0, -c.J.fa * 0.95, 0.1); wp.rotation.x = Math.PI / 2 - 0.2; if (i % 2 === 0) { wp.rotation.x = 0; wp.position.y -= 3.0 / c.q; } er.add(wp); c.held.push(wp); });
  // props: the outside ladder, relic chests, the hoop, measures, fire, sound rings, cracks, the bell rope
  W.ladderX = TK.ladder(LLEN); scene.add(W.ladderX);
  W.carry = [0, 1, 2, 3].map(() => { const c = TK.chest(1); scene.add(c); return c; });
  W.hoop = TK.hoop(); W.hoop.position.copy(polar(DA + 0.95, TK.rOut(0) + 3.4, 0)); W.hoop.rotation.y = DA + 0.95; scene.add(W.hoop);
  W.m30 = TK.measure(TWR.H + TWR.CAP); W.m30.position.copy(polar(DA - 1.2, 15, 0)); scene.add(W.m30);
  W.m3 = TK.measure(SILL); W.m3.position.copy(polar(DA + 0.62, TK.rOut(0) + 2.2, 0)); scene.add(W.m3);
  W.m06 = TK.measure(0.6 * TK.M); W.m06.position.set(TK.rOut(0) + 1.4, -0.6 * TK.M, -0.3); scene.add(W.m06);
  W.fire = new THREE.Group(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, y = TWR.H + 2 + (i % 4) * 4, r = (TWR.R1 + 1.3) * (1 - (y - TWR.H) / 20) + 0.3;
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? 3.2 : 2.6, i % 2 ? 1.3 : 0.9, 0.25), toneMapped: false })); f.position.copy(polar(a, r, y + 2)); W.fire.add(f); }
  scene.add(W.fire);
  W.rings = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 4, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.45), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); m.rotation.x = Math.PI / 2; m.position.y = 89; scene.add(m); return m; });
  W.cracks = new THREE.Group(); { const cm = new THREE.MeshBasicMaterial({ color: '#1c1612' });
    for (let i = 0; i < 8; i++) { let a = DA + (i % 2 ? 1 : -1) * (TWR.DOORW / 2 / TWR.R0 + 0.02 + (i >> 1) * 0.05), y = 0.4 + (i >> 1) * 1.6 + R1(i) * 1.2; const sgn = i % 2 ? 1 : -1;
      for (let k = 0; k < 7; k++) { const a2 = a + sgn * (0.02 + R1(i * 9 + k) * 0.07), y2 = y + 0.8 + R1(i * 7 + k + 3) * 1.0;
        const p1 = polar(a, TK.rOut(y) + 0.05, y), p2 = polar(a2, TK.rOut(y2) + 0.05, y2), L = p1.distanceTo(p2);
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, L, 0.05), cm); b.position.copy(p1).lerp(p2, 0.5); b.quaternion.setFromUnitVectors(v3(0, 1, 0), p2.clone().sub(p1).normalize());
        b.userData.k = (i >> 1) * 0.08 + k / 7 * 0.8; W.cracks.add(b); a = a2; y = y2; } } }
  scene.add(W.cracks);
  W.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), new THREE.MeshStandardMaterial({ color: '#c8b48a', roughness: 0.9 })); scene.add(W.rope); W.ropeEnd = v3();
  // effects
  W.smoke = smoke(scene, 420);
  // dust motes drifting in the sun (pure in t)
  { const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i + 7) - 0.5) * 90; pos[i * 3 + 1] = R1(i + 13) * 100 + 0.3; pos[i * 3 + 2] = (R1(i + 19) - 0.5) * 90; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.9; p.y += sin(uT * 0.5 + s * 1.3) * 0.6; p.z += cos(uT * 0.35 + s) * 0.8; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(160.0 / -mv.z, 1.0, 3.5); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.93, 0.76) * 1.1, a * 0.3 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // the light: the sun is the warm shadow-casting key; warm rims from behind; a soft warm fill
  { const rim = new THREE.DirectionalLight('#ffe0b8', 0.9); rim.position.set(-40, 30, -50); scene.add(rim, rim.target);
    const rim2 = new THREE.DirectionalLight('#ffc890', 0.5); rim2.position.set(45, 18, -40); scene.add(rim2, rim2.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.22); fill.position.set(-10, 8, 60); scene.add(fill, fill.target); }
  // overlays
  const host = ctx.cap.parentElement;
  const mkDiv = (css, html) => { const d = document.createElement('div'); d.innerHTML = html; Object.assign(d.style, { position: 'absolute', display: 'none', fontFamily: 'ITTInter, sans-serif', fontWeight: '800', zIndex: 20, ...css }); host.appendChild(d); return d; };
  W.title = mkDiv({ left: '0', width: '1080px', top: '150px', textAlign: 'center', fontSize: '40px', color: '#fff', textShadow: '0 2px 6px rgba(0,0,0,0.6)' }, 'Ireland, 900&ndash;1200 AD');
  const tag = { fontSize: '34px', color: '#fff', background: 'rgba(0,0,0,0.82)', padding: '6px 14px', borderRadius: '6px', transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap' };
  W.lab30 = mkDiv(tag, '&asymp;30 m / 100 ft'); W.lab3 = mkDiv(tag, '3 m / 10 ft'); W.lab06 = mkDiv(tag, '0.6 m / 2 ft');
  applyEnv(ctx, ENV);
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;   // no motion blur anywhere
  W.cm = installColorMono(ctx);
  W.capKeep = [...W.tw.caps.full, ...W.tw.caps.half, W.tw.capstone];
  for (const m of [W.tw.doorR, W.tw.jambs, W.tw.bell, ...W.capKeep]) W.cm.keep(m);
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  renderer.compile(scene, camera);
  window.__ep1026 = { W, THREE, ctx, T };
  console.warn('ep1026 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ chestY: +W.chestY.toFixed(2) }));
  return expose(ctx, renderAt, T.end, T);
}
