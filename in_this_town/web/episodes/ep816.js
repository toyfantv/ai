// ep816 LITE-001 "Nine Ships Have Died on This Rock" (video-farm stories/scripts/LITE-001_nine_ships_have_died_on_this_rock.md),
// ~59.7 s, 9:16, an original horror-mystery at sea narrated by the house storyteller (Antoni). A storm-lashed black rock, a
// wrecked steamer, old masts in the fog, a keeper in yellow oilskins on a broken tower stump; a shadow passes under the foam.
// You set a granite block (Lovely technique); the supply boat at the jetty; a time-lapse of forty courses and the lantern room
// lowered on; the giant Fresnel lens on its mercury float, the lamp lights (Beautiful work); the beam sweeps the fog, the
// shadow keeps to its edge; a ship drives into the rock inside the beam (impact frame) and the frame freezes in mono with the
// beam and the ship in colour; the keeper at the glass (braver than anyone I've ever watched); the sea walls, bastions and
// gates rise; the tide drains and fills twice; a hand on the warm, steaming stone (Best keeper I've ever had); a blue mono night:
// the shadow's tail throws a wall of water between a ship and the light, and herds it out to the dark; the silent climax: the
// island rises on the head of a colossal anglerfish, the tower its lure, the walls its jaw, an eye opens in the cliff (impact
// frame) and colour floods out from the beam; Sunday: the supply boat sails in through the gates, the keeper waves (You're my
// favourite), the gates close like a jaw; the storm frame again with ten wrecks. Ten.
// Models: Sketchfab CC BY (the Fresnel lens, the anglerfish, the steamer wreck, the humpback whale, the pirate ship), Polyfork
// CC BY (the supply boat); the rock, the tower, the lantern room, the fortress and the effects are built in code
// (engine/lite816.js). Credits: web/assets/models/LICENCE_ep816.md. Timings: build/ep816/timeline.json (tools/ep816/ep.py).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { rain } from '../engine/fire796.js';
import { splinters } from '../engine/tree805.js';
import * as K from '../engine/vfxkit/index.js';
import { loadModel, fitModel } from '../engine/unh770.js';
import * as X from '../engine/lite816.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, S = X.S, R = X.rnd;
const { PLAT_Y, TOP_Y } = X;

// ---- the timeline (narration word times, build/ep816/timeline.json) ----
const T = {
  count: 2.41, build: 4.85, c1: 6.53, set: 6.75, supply: 8.35, lapse: 10.95, courses: [11.1, 12.85], lower: [12.85, 13.6],
  lens: 13.75, light: 17.85, ignite: 17.95, beam: 19.85, edge: 22.0, ship: 24.85, hit: 25.80, mono1: [26.0, 29.65],
  watch: 29.65, fort: 32.7, walls: [32.9, 34.35], bast: [33.9, 35.0], gate: [34.8, 35.5], tide: 36.05,
  tideK: [[36.25, 37.0, 37.15, 37.9], [38.0, 38.65, 38.75, 39.4]], hand: 39.45, touch: 40.2, had: 42.45,
  herd: 44.65, sweep: 45.85, away: 47.25, turn: 48.6, climax: 49.95, rise: [50.0, 51.7], bolt: [50.15, 50.85], eyeT: 51.35,
  flood: [51.4, 52.3], sunday: 52.6, wave: 56.0, waveT: 56.3, gates: 57.75, shut: [58.0, 58.75], loop: 58.85, flashEnd: 58.95,
};

// ---- helpers (as ep805) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS * c.root.scale.x, b = c.J.fa * QS * c.root.scale.x, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.7, 0.7) * k; }
function kneel(c, k) { // one knee down (right), the other foot forward: hips drop
  const th = c.J.thigh ?? 1;
  c.legs[0].rotation.x = -0.2 * k; c.knee?.[0] && (c.knee[0].rotation.x = 1.75 * k);
  c.legs[1].rotation.x = -1.45 * k; c.knee?.[1] && (c.knee[1].rotation.x = 1.45 * k);
  c.hips.position.y = (c.hipY ?? 2) - th * 0.95 * k;
}
const H = (c) => { c.root.updateMatrixWorld(true); return c.head.getWorldPosition(v3()); };

// ---- the light ----
function beamYaw(t) {
  if (t >= T.herd && t < T.climax) return -0.15 + 0.55 * (t - T.herd);          // mono 2: the beam sweeps near the ship it's pushed out of
  return 0.147 + 0.8 * (t - T.hit);                                              // the hit: the beam is on the ship as it strikes
}
const lit = (t) => t >= T.ignite;
function beamK(t, sh) {
  if (!lit(t) || ['sunday', 'gates', 'fort'].includes(sh)) return 0;
  if (['lens', 'light'].includes(sh)) return 0;                                  // inside the lens: the glare carries it
  return smooth(T.ignite, T.ignite + 0.5, t) * (sh === 'tide' ? 0.6 : 1);
}

// ---- environments ----
function envAt(t, sh) {
  if (['supply', 'sunday', 'gates', 'fort'].includes(sh)) return W.GREY;
  if (sh === 'lapse') { const k = 0.5 + 0.5 * Math.sin((t - T.lapse) * 15); return mixEnv(W.GREY, W.NIGHT, clamp(k * 1.3 - 0.15)); }
  if (sh === 'tide') return W.DUSK;
  if (sh === 'herd' || sh === 'away') return W.MOON;
  if (sh === 'hand') return mixEnv(W.DUSK, W.NIGHT, smooth(T.hand, T.had, t));
  return W.NIGHT;
}
function mixEnv(a, b, k) { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = x && x.isColor ? x.clone().lerp(y, k) : x && x.isVector3 ? x.clone().lerp(y, k) : typeof x === 'number' ? lerp(x, y, k) : (k < 0.5 ? x : y); } return o; }

// ---- lightning events (times; flashes) ----
const BOLTS = [0.22, 1.55, 3.9, 9.0e9, 24.95, 26.0, 29.9, 31.6, 42.9, 50.15, 50.55, 50.85, 51.35, 58.88];
function flashAt(t, sh) {
  if (['supply', 'sunday', 'gates', 'fort', 'tide', 'lens', 'light'].includes(sh)) return 0;
  if (t >= T.mono1[0] && t < T.mono1[1]) return 0;
  let f = 0; for (const b of BOLTS) { const a = t - b; if (a >= 0 && a < 0.35) f = Math.max(f, (a < 0.06 ? 1 : a < 0.11 ? 0.35 : a < 0.16 ? 0.8 : 0) * Math.exp(-a * 3)); } return f;
}

// ---- the keeper ----
function poseKeeper(t, sh) {
  const c = W.you; rs(c); c.root.visible = true; W.lant.visible = false; W.heldBlock.visible = false;
  const tw = W.towerN;
  let look = null;
  if (sh === 'hook' || sh === 'count') {                     // on the stump, lantern up, looking out to sea
    const top = X.PLAT_Y + tw * X.TOWER.h; place(c, v3(3, top, 6), 0.55);
    W.lant.visible = true; reach(c, 0, side(c, 0, 1.6, 4.9, 1.2)); look = v3(140, 30, 330);
    W.lant.position.copy(side(c, 0, 1.6, 4.9 - 0.5, 1.2));
  } else if (sh === 'build') {                               // hauls the block onto the course and sets it
    const top = X.PLAT_Y + tw * X.TOWER.h; const at = W.slot.clone();
    const k = smooth(T.build + 0.2, T.set, t), dn = smooth(T.set - 0.35, T.set, t);
    const p = v3(at.x + Math.sin(W.slotA) * -6.2, top, at.z + Math.cos(W.slotA) * -6.2); place(c, p, W.slotA);
    const blk = lp3(p.clone().add(v3(Math.sin(W.slotA) * 2.2, 3.4, Math.cos(W.slotA) * 2.2)), at.clone().add(v3(0, 1.4 + (1 - dn) * 2.2, 0)), k);
    W.heldBlock.visible = true; W.heldBlock.position.copy(blk); W.heldBlock.rotation.y = W.slotA;
    c.torso.rotation.x = 0.25 + 0.25 * k; c.hips.position.y = (c.hipY ?? 2) - 0.35 * k;
    if (t < T.set + 0.15) { reach(c, 0, blk.clone().add(v3(Math.cos(W.slotA) * 2.3, 0.2, -Math.sin(W.slotA) * 2.3))); reach(c, 1, blk.clone().add(v3(-Math.cos(W.slotA) * 2.3, 0.2, Math.sin(W.slotA) * 2.3))); }
    else { const u = smooth(T.set + 0.15, T.set + 0.9, t); c.torso.rotation.x = 0.5 * (1 - u); reach(c, 0, side(c, 0, 0.9, 3.4, 1.4)); reach(c, 1, side(c, 1, 0.9, 3.4, 1.4)); }   // wipes the hands
    look = at;
  } else if (['lens', 'light'].includes(sh)) {             // a silhouette by the lens
    place(c, v3(Math.cos(-2.2) * 8.2, W.lantFloor, Math.sin(-2.2) * 8.2), yawTo(v3(Math.cos(-2.2) * 8.2, 0, Math.sin(-2.2) * 8.2), v3(0, 0, 0)));
    if (t > T.ignite - 0.4 && t < T.ignite + 0.5) reach(c, 0, v3(0, W.lensMid.y - 2, 0).add(v3(Math.cos(-2.2) * 4.6, 0, Math.sin(-2.2) * 4.6)));
    look = W.lensMid;
  } else if (sh === 'watch' || sh === 'wave') {              // at the glass, looking down / waving at the boat
    const a = Math.atan2(9.2, 2.6), p = v3(Math.sin(a) * 9.6, W.lantFloor, Math.cos(a) * 9.6); place(c, p, a);
    if (sh === 'watch') { look = W.ship.position.clone(); c.torso.rotation.x = 0.08; }
    else { look = W.boat.position.clone(); const u = smooth(T.waveT, T.waveT + 0.3, t); if (u > 0) { reach(c, 0, side(c, 0, 1.4, 5.6 + 0.15 * Math.sin(t * 9), 0.9), v3(0, -1, 0.4), u); } }
  } else if (sh === 'hand') {                                // kneels at the tower's foot, a bare hand flat on the rock
    const p = W.kneelAt.clone(); place(c, p, W.kneelYaw);
    const k = smooth(T.hand + 0.1, T.hand + 0.6, t); kneel(c, k); c.torso.rotation.x = 0.35 * k;
    const hp = W.handAt.clone(); hp.y += (1 - smooth(T.touch - 0.4, T.touch, t)) * 1.5;
    reach(c, 0, hp, v3(0, 1, 0.3), k); look = hp;
  } else if (sh === 'had') {                                 // stands, seen from behind, the beam sweeping overhead
    place(c, W.kneelAt.clone(), W.kneelYaw); look = v3(0, TOP_Y + 20, 0);
  } else { c.root.visible = false; return; }
  if (look) lookAtP(c, look, 1);
}

// ---- the ships, the shadow ----
const SHIP_END = v3(42, 0, 262), SHIP_YAW = Math.PI + 0.147;     // the wrecked ship's resting place (bow into the rock)
function shipAt(t) {
  if (t < T.ship) return { on: false };
  const a = clamp((t - T.hit) / 0.25);
  const k = t < T.hit ? 1 - (T.hit - t) / (T.hit - T.ship) : 1;
  const start = SHIP_END.clone().add(v3(Math.sin(0.147) * 200, 0, Math.cos(0.147) * 200));
  const p = lp3(start, SHIP_END, t < T.hit ? k : 1).add(v3(0, t < T.hit ? X.seaY(SHIP_END.x, SHIP_END.z + 80, t) * 0.6 : -6 * easeOut(a), 0));
  return { on: true, p, yaw: SHIP_YAW, pitch: t < T.hit ? 0.03 * Math.sin(t * 2.3) : -0.12 * easeOut(a), roll: t < T.hit ? 0.06 * Math.sin(t * 1.7) : 0.2 * easeOut(a) };
}
const H2 = v3(-330, 0, 1330);   // mono 2: the ship being herded away
function ship2At(t) {
  const sw = clamp((t - T.sweep) / 2.2);
  const p = H2.clone().add(v3(-sw * 120 - smooth(T.away, T.climax, t) * 260, 0, 40 * (t - T.herd) * 0.3 + sw * 200 + smooth(T.away, T.climax, t) * 380));
  const yaw = lerp(Math.PI + 0.25, Math.PI * 0.0 - 0.4, smooth(T.sweep, T.sweep + 1.6, t));
  return { p: p.add(v3(0, X.seaY(p.x, p.z, t) * 0.7, 0)), yaw, roll: 0.25 * Math.sin(clamp((t - T.sweep) / 1.2) * Math.PI) * (t > T.sweep ? 1 : 0) + 0.06 * Math.sin(t * 1.5) };
}
function shadowAt(t, sh) {   // { p (x, z), yaw, depth, k }
  if (sh === 'hook' || sh === 'count') { const u = clamp((t - 1.9) / 3.0); const p = v3(lerp(-380, 260, u), 0, 300 + 40 * Math.sin(u * 3)); return { p, yaw: Math.PI / 2 + 0.12, depth: 7, k: smooth(1.9, 2.6, t) * (1 - smooth(4.4, 4.85, t)) }; }
  if (sh === 'beam' || sh === 'edge') { const a = beamYaw(t) - 0.55 - 0.15 * Math.sin(t); const r = 520; const p = v3(Math.sin(a) * r, 0, Math.cos(a) * r);
    return { p, yaw: a - Math.PI / 2, depth: 6 + 6 * smooth(23.4, 24.2, t), k: 1 }; }
  if (sh === 'herd' || sh === 'away') { const s2 = ship2At(t); const u = smooth(T.herd, T.sweep, t);
    const p = s2.p.clone().add(v3(lerp(160, 60, u), 0, lerp(-200, -60, u))); if (t > T.away) p.add(v3(-80 - (t - T.away) * 50, 0, 120 + (t - T.away) * 60));
    const yaw = t < T.turn ? yawTo(p, s2.p) : lerp(yawTo(p, s2.p), yawTo(p, v3(0, 0, 0)), smooth(T.turn, T.turn + 0.9, t));
    return { p, yaw, depth: lerp(9, 2.5, u), k: 1 }; }
  return { k: 0 };
}

// ---- props ----
function propsAt(t, sh) {
  const day = ['supply', 'sunday', 'gates', 'fort'].includes(sh);
  // the tower
  let n = 3.45;
  if (t >= T.lapse) n = lerp(3.45, X.TOWER.courses, easeInOut(smooth(T.courses[0], T.courses[1], t)));
  if (sh === 'build' && t >= T.set) n = 3.45;
  if (sh === 'loop' || sh === 'hook' && t > 50) n = X.TOWER.courses;
  W.towerN = n; W.tower.set(n);
  W.tower.wins.forEach((w) => { w.material.emissiveIntensity = lit(t) && !day ? 1.2 : 0; });
  W.slotBlock.visible = t >= T.set && t < T.lapse + 0.1;
  // the lantern room: lowered on in the time-lapse
  const lw = t < T.lower[0] ? 0 : smooth(T.lower[0], T.lower[1], t);
  W.lantern.visible = t >= T.lower[0] - 0.05; W.lantern.position.y = TOP_Y + (1 - easeOut(lw)) * 90;
  W.lens.visible = W.lantern.visible;
  const ig = lit(t) ? smooth(T.ignite, T.ignite + 0.35, t) : 0;
  W.lantern.lamp.visible = ig > 0.01; W.lantern.lamp.scale.setScalar(0.4 + ig * 0.8);
  W.lantern.light.intensity = (day ? 0.3 : 1) * ig * (sh === 'lens' || sh === 'light' ? 260 : 60);
  W.lens.rotation.y = lit(t) ? (t - T.ignite) * 0.8 + 0.3 : 0.3;
  W.lensGlow.material.opacity = ig * (['lens', 'light'].includes(sh) ? 0.75 : 0.0);
  // the derrick + the supply boat at the jetty
  const dk = sh === 'supply' ? smooth(T.supply + 0.2, T.supply + 2.2, t) : 1;
  W.derrick.set(lerp(-0.9, 0.95, dk), lerp(6, 14, Math.sin(dk * Math.PI)));
  { const hk = W.derrick.hook.getWorldPosition(v3()); W.craneBlock.position.copy(hk).add(v3(0, -2.2, 0)); W.craneBlock.visible = sh === 'supply'; }
  let bp, byaw;
  if (sh === 'supply') { bp = W.jettyEnd.clone().add(v3(4, 0, 22)); byaw = -Math.PI / 2; }
  else { const u = clamp((t - T.sunday) / (T.shut[0] - T.sunday)); bp = v3(lerp(30, 0, u), 0, lerp(1080, 640, u) - (t > T.shut[0] ? (t - T.shut[0]) * 81 : 0)); byaw = Math.PI; }
  W.boat.position.copy(bp).add(v3(0, X.seaY(bp.x, bp.z, t) * 0.4 - 1.2, 0)); W.boat.rotation.set(0.04 * Math.sin(t * 1.9), byaw, 0.05 * Math.sin(t * 1.3));
  W.boat.visible = ['supply', 'sunday', 'gates', 'wave'].includes(sh);
  // the wrecked ship (S6 onward)
  const s = shipAt(t); W.ship.visible = s.on && !['supply', 'lapse', 'lens', 'light'].includes(sh);
  if (s.on) { W.ship.position.copy(s.p); W.ship.rotation.set(s.pitch, s.yaw, s.roll); }
  if (t >= T.hit + 0.3) { W.ship.position.copy(SHIP_END).add(v3(0, -6, 0)); W.ship.rotation.set(-0.12, SHIP_YAW, 0.2); }
  W.ship2.visible = sh === 'herd' || sh === 'away';
  if (W.ship2.visible) { const s2 = ship2At(t); W.ship2.position.copy(s2.p).add(v3(0, Number(Q.get('s2y') || 14), 0)); W.ship2.rotation.set(0, s2.yaw, s2.roll); }
  // the shadow
  const sd = shadowAt(t, sh); const su = W.sea.U;
  if (sd.k > 0) { W.whale.visible = true; W.whale.position.set(sd.p.x, -sd.depth, sd.p.z); W.whale.rotation.set(0, sd.yaw, 0);
    su.uShadow.value.set(sd.p.x, sd.p.z, 0, sd.k * clamp(1.3 - sd.depth / 14)); su.uShadowDir.value.set(Math.sin(sd.yaw), Math.cos(sd.yaw)); su.uShadowLen.value = 70; }
  else { W.whale.visible = false; su.uShadow.value.w = 0; }
  // the fortress
  let walls = 0, bast = 0, gk = 0, open = 0.0;
  if (t >= T.fort) { walls = smooth(T.walls[0], T.walls[1], t); bast = smooth(T.bast[0], T.bast[1], t); gk = smooth(T.gate[0], T.gate[0] + 0.4, t); open = 1 - smooth(T.gate[0] + 0.3, T.gate[1], t); }
  if (t >= T.tide) { walls = bast = gk = 1; open = 0; }
  if (t >= T.sunday) { open = 1 - smooth(T.shut[0], T.shut[1], t); }
    W.fort.set({ walls, bastions: bast, gateK: gk, open });
  su.uWalls.value = walls > 0.5 ? 1 : 0; su.uMaskB.value = W.maskB;
  // the tide (S8)
  let lv = 0; for (const [a, b, c, d] of T.tideK) lv = Math.min(lv, -easeInOut(smooth(a, b, t)) * (1 - easeInOut(smooth(c, d, t))));
  su.uLevel.value = lv * 46; su.uLagoon.value = sh === 'tide' || sh === 'hand' ? 1 : t >= T.tide ? 0.6 : 0;
  // the climax: the island rises on the anglerfish
  const rk = sh === 'climax' ? easeInOut(smooth(T.rise[0], T.rise[1], t)) : 0;
  W.isle.position.y = rk * Number(Q.get('frise') || 1150); W.fish.visible = sh === 'climax' || !!Q.get('fishdbg'); W.fish.rotation.x = -Number(Q.get('ftilt') || 0.42) * rk; if (Q.get('fishdbg')) { W.sea.visible = false; W.isle.children.forEach((c) => { if (c !== W.fish) c.visible = false; }); }
  W.eye.visible = sh === 'climax'; W.eye.set(smooth(T.eyeT - 0.12, T.eyeT + 0.1, t));
  // the older wrecks: the masts; the loop adds the tenth (the S6 ship)
  W.masts.visible = !['lens', 'light', 'watch', 'wave'].includes(sh);
  W.steamer.visible = true;
}

// ---- particles: spray, splinters, rain ----
function particles(t, sh) {
  const sp = [], spl = [];
  const day = ['supply', 'sunday', 'gates', 'fort'].includes(sh);
  // surf bursting on the rock (and on the walls once built): seeded bursts every ~0.5 s round the shore
  const near = W.camPos;
  for (let i = 0; i < 26; i++) { const per = 1.6 + R(i) * 1.4, ph = (t + R(i * 3) * per) % per, t0 = t - ph; const a = R(i * 7 + Math.floor((t + R(i * 3) * per) / per) * 3.1) * Math.PI * 2;
    const r = X.rockR(a, 2) + 6, p = v3(Math.cos(a) * r, 4, Math.sin(a) * r);
    for (let j = 0; j < 4; j++) sp.push({ t0: t0 + j * 0.05, dur: 1.4, pos: p, vel: v3(Math.cos(a) * (10 + j * 4), 26 + j * 7, Math.sin(a) * (10 + j * 4)), g: 30, size: 12 + j * 4, grow: 1.5, alpha: 0.32, color: day ? '#e9eef0' : '#9fb0ba' }); }
  if (W.fort.visible) for (let i = 0; i < 18; i++) { const per = 1.3 + R(i * 2) * 1.2, ph = (t + R(i * 5) * per) % per, t0 = t - ph; const k = R(i * 11 + Math.floor((t + R(i * 5) * per) / per) * 1.7);
    const P0 = W.fort.path[Math.floor(k * (W.fort.path.length - 1))]; const out = v3(P0.x, 0, P0.z - X.WALL.cz).normalize();
    const base = P0.clone().addScaledVector(out, X.WALL.th * 0.6).setY(X.WALL.h * 0.4);
    for (let j = 0; j < 4; j++) sp.push({ t0: t0 + j * 0.06, dur: 1.5, pos: base, vel: v3(out.x * 6, 40 + j * 10, out.z * 6), g: 34, size: 20 + j * 6, grow: 1.5, alpha: 0.32, color: day ? '#eef2f4' : '#a6b6c0' }); }
  // the ship's strike: splinters + a burst of spray
  if (t > T.hit - 0.05 && t < T.hit + 3) {
    const hp = SHIP_END.clone().add(v3(-Math.sin(0.147) * 70, 10, -Math.cos(0.147) * 70));
    for (let i = 0; i < 260; i++) spl.push({ t0: T.hit, dur: 2.6, pos: hp.clone().add(v3((R(i) - 0.5) * 14, R(i * 2) * 10, (R(i * 3) - 0.5) * 10)), vel: v3((R(i * 5) - 0.5) * 90, 20 + R(i * 7) * 70, (R(i * 9) - 0.3) * 80), g: 60, size: 2.2 + R(i * 4) * 2.5, len: 1 + R(i) * 3, color: R(i * 13) > 0.5 ? '#5a3f28' : '#7a5a3c' });
    for (let j = 0; j < 30; j++) sp.push({ t0: T.hit + j * 0.01, dur: 2.0, pos: hp, vel: v3((R(j) - 0.5) * 70, 30 + R(j * 2) * 60, (R(j * 3) - 0.2) * 60), g: 30, size: 30 + R(j) * 30, grow: 1.5, alpha: 0.7, color: '#c7d3d9' });
  }
  // the tail sweep: a wall of water between the ship and the light
  if (t > T.sweep - 0.1 && t < T.sweep + 2.4) { const s2 = ship2At(T.sweep); const c0 = s2.p.clone().add(v3(110, 0, -90));
    for (let j = 0; j < 60; j++) { const u = j / 59; const p = c0.clone().add(v3(lerp(-120, 120, u), 0, lerp(-40, 40, u)));
      sp.push({ t0: T.sweep + u * 0.35, dur: 2.0, pos: p, vel: v3(-40, 70 + R(j) * 50, 50), g: 40, size: 50 + R(j * 2) * 40, grow: 1.4, alpha: 0.75, color: '#b9c4cc' }); } }
  // the climax: waterfalls off the rising island's edges
  if (sh === 'climax' && t > T.rise[0] + 0.2) for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, r = X.rockR(a, 0) + 10, per = 0.7, ph = (t + R(i) * per) % per;
    const top = W.isle.position.y; sp.push({ t0: t - ph, dur: per * 1.4, pos: v3(Math.cos(a) * r, top * 0.6, Math.sin(a) * r), vel: v3(Math.cos(a) * 8, -10, Math.sin(a) * 8), g: 90, size: 34, grow: 1.5, alpha: 0.6, color: '#93a3ad' }); }
  // steam off the warm stone round the hand
  if (sh === 'hand' && t > T.touch) for (let i = 0; i < 40; i++) { const per = 1.6, ph = (t - T.touch + R(i) * per) % per; if (t - ph < T.touch) continue;
    const p = W.handAt.clone().add(v3((R(i * 2) - 0.5) * 5, 0.2, (R(i * 3) - 0.5) * 5)); sp.push({ t0: t - ph, dur: per, pos: p, vel: v3((R(i * 5) - 0.5) * 1.0, 2.2 + R(i) * 1.4, (R(i * 7) - 0.5) * 1.0), size: 0.6 + R(i * 11) * 0.6, grow: 2.6, alpha: 0.2, color: '#e9e2d8' }); }
  W.spray.set(t, sp); W.spl.set(t, spl);
  // rain round the camera (not inside the lantern room)
  const inside = ['lens', 'light', 'watch', 'wave'].includes(sh);
  W.rain.visible = !inside && !day && sh !== 'tide';
  W.rain.U.uTime.value = t; W.rain.U.uCenter.value.copy(near); W.rain.U.uCamPos.value.copy(near);
}

// ---- lightning bolts (behind the subject, from the camera) ----
function boltsAt(t, cam) {
  W.bolts.forEach((b) => { b.mesh.visible = false; });
  let j = 0;
  for (const b0 of BOLTS) { const a = t - b0; if (a < 0 || a > 0.22 || j >= W.bolts.length) continue;
    const f = cam.getWorldDirection(v3()); f.y = 0; f.normalize(); const sideV = v3(f.z, 0, -f.x);
    const off = (R(b0 * 7) - 0.5) * 1.1, far = 1700 + R(b0 * 3) * 900;
    const top = cam.position.clone().addScaledVector(f, far).addScaledVector(sideV, off * far * 0.6).setY(1100), bot = top.clone().add(v3((R(b0 * 11) - 0.5) * 260, -1100, (R(b0 * 13) - 0.5) * 200));
    const bb = W.bolts[j++]; bb.mesh.visible = a < 0.06 || (a > 0.11 && a < 0.16); bb.update(top, bot, { cameraPos: cam.position, seed: Math.floor(b0 * 100), jitter: 0.55, widthStart: 9, widthEnd: 3 }); }
}

// ---- shots (9:16) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const Y0 = PLAT_Y;
  add('hook', 0, (u) => ({ pos: v3(86, 100, 175), look: v3(40, 58, 20), fov: 60 }));
  add('count', T.count - 0.06, (u) => ({ pos: v3(lerp(250, 205, u), 26, lerp(420, 380, u)), look: v3(lerp(30, 70, u), 30, 210), fov: 60 }));
  add('build', T.build, (u) => { const at = W.slot; return { pos: at.clone().add(v3(Math.sin(W.slotA + 2.4) * lerp(40, 23, easeOut(u)), lerp(26, 9, easeOut(u)), Math.cos(W.slotA + 2.4) * lerp(40, 23, easeOut(u)))), look: at.clone().add(v3(0, 2.6, 0)), fov: 56 }; });
  add('supply', T.supply, (u) => ({ pos: W.jettyEnd.clone().add(v3(lerp(90, 75, u), 32, lerp(80, 70, u))), look: W.jettyEnd.clone().add(v3(-10, 14, 8)), fov: 58 }));
  add('lapse', T.lapse, (u) => ({ pos: v3(300, 170, 360), look: v3(0, 125, 0), fov: 60 }));
  add('lens', T.lens, (u) => { const a = 0.6 + u * 1.2; return { pos: v3(Math.cos(a) * 10.6, W.lensMid.y - 1 + u * 2, Math.sin(a) * 10.6), look: W.lensMid.clone().add(v3(0, -1, 0)), fov: 66 }; });
  add('light', T.light - 0.1, (u) => { const a = 2.0 + u * 0.4; return { pos: v3(Math.cos(a) * 10.2, W.lensMid.y - 5, Math.sin(a) * 10.2), look: W.lensMid.clone().add(v3(0, 2, 0)), fov: 66 }; });
  add('beam', T.beam, (u) => ({ pos: v3(lerp(620, 560, u), lerp(380, 330, u), lerp(820, 760, u)), look: v3(0, lerp(170, 140, u), 0), fov: 58 }));
  add('edge', T.edge, (u) => { const k = easeInOut(clamp(u * 1.6)); return { pos: v3(560, 300, 760), look: lp3(v3(0, 140, 0), v3(260, 0, 470), k), fov: 60 }; });
  add('ship', T.ship, (u) => ({ pos: v3(-120, 34, 520 - u * 40), look: v3(30, 34, 240), fov: 60 }));
  add('mono1', T.mono1[0], (u) => ({ pos: v3(lerp(170, 120, u), lerp(58, 72, u), lerp(470, 500, u)), look: v3(36, 32, 268), fov: 56 }));
  add('watch', T.watch, (u) => { const c = W.you.root.getWorldPosition(v3()), o = v3(c.x, 0, c.z).normalize(), sd = v3(-o.z, 0, o.x); return { pos: c.clone().addScaledVector(o, 15 + u * 2).addScaledVector(sd, 6).add(v3(0, 4.5, 0)), look: c.clone().add(v3(0, 3.2, 0)), fov: 62 }; });
  add('fort', T.fort, (u) => ({ pos: v3(lerp(1150, 1050, u), lerp(820, 760, u), lerp(1500, 1420, u)), look: v3(0, 0, 220), fov: 56 }));
  add('tide', T.tide, (u) => ({ pos: v3(-40, TOP_Y + 80, -110), look: v3(lerp(40, 30, u), -30, 430), fov: 64 }));
  add('hand', T.hand, (u) => { const c = W.kneelAt; return { pos: c.clone().add(v3(Math.sin(W.kneelYaw + 1.25) * lerp(17, 13, u), 6.5, Math.cos(W.kneelYaw + 1.25) * lerp(17, 13, u))), look: c.clone().add(v3(0, 2.4, 0)).lerp(W.handAt, 0.4), fov: 58 }; });
  add('had', T.had, (u) => { const c = W.kneelAt; return { pos: c.clone().add(v3(-Math.sin(W.kneelYaw) * 22, 2.6, -Math.cos(W.kneelYaw) * 22)), look: c.clone().add(v3(0, 22 + u * 8, 0)), fov: 66 }; });
  add('herd', T.herd, (u) => { const p = ship2At(T.herd + u * (T.away - T.herd)).p.setY(0); return { pos: p.clone().add(v3(95, 34, -85)), look: p.clone().add(v3(0, 18, 10)), fov: 60 }; });
  add('away', T.away, (u) => { const p = ship2At(T.away + u * (T.climax - T.away)).p.setY(0); return { pos: p.clone().add(v3(120, 70 + u * 40, -120)), look: p.clone().add(v3(-20, 8, 40)), fov: 60 }; });
  add('climax', T.climax, (u) => { const k = easeInOut(clamp(u * 1.25)), iy = W.isle.position.y; return { pos: lp3(v3(26, TOP_Y + 20 + iy, 60), v3(Number(Q.get('cx') || 1500), 250, 3800), Math.pow(k, 0.85)), look: lp3(v3(0, TOP_Y + 12 + iy, 0), v3(0, 680, 300), k), fov: lerp(60, 50, k) }; });
  add('sunday', T.sunday, (u) => { const b = W.boat.position; return { pos: b.clone().add(v3(70, 34, 120)), look: b.clone().add(v3(-10, 30, -140)), fov: 58 }; });
  add('wave', T.wave, (u) => { const c = W.you.root.position; return { pos: c.clone().add(v3(4, 4.8, 15 - u)), look: c.clone().add(v3(0, 3.4, 0)), fov: 58 }; });
  add('gates', T.gates, (u) => ({ pos: v3(230 - u * 30, 170, 1260), look: v3(0, 50, 640), fov: 56 }));
  add('loop', T.loop, (u) => ({ pos: v3(150, 120, 330), look: v3(30, 105, 20), fov: 62 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs mono, impact frames, lines ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.mono1[0] && t < T.mono1[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.beam], keepSat: 1.4 });
  if (t >= T.herd && t < T.flood[1]) {
    const fl = t >= T.flood[0] ? { at: v3(0, TOP_Y + 12 + W.isle.position.y, 0), r: 1.9 * easeOut(clamp((t - T.flood[0]) / (T.flood[1] - T.flood[0]))), soft: 0.15, ring: 0.3, ringColour: '#ffd49a' } : null;
    return cm.set({ mono: 1, contrast: 1.25, tint: '#5a7ab0', tintAmt: 0.55, only: [W.beam], keepSat: 1.3, burst: fl });
  }
  return cm.set({ mono: 0 });
}
function vfx(t, cam, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const hp = SHIP_END.clone().add(v3(0, 20, -60));
  const eyeP = W.eye.getWorldPosition(v3());
  const imp = t >= T.hit && t < T.hit + 2 / 60 ? 2 : t >= T.eyeT && t < T.eyeT + 2 / 60 ? 1 : 0;
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.hit, 0.55, 0.035, hp); sw(T.eyeT, 0.7, 0.03, eyeP); sw(T.shut[1] - 0.05, 0.45, 0.02, W.fort.gMid.clone().setY(40));
  if (im.uChroma) im.uChroma.value = 0;
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  W.afx.set(t, { streak: sh === 'climax' ? 0.45 * (1 - smooth(T.rise[1] - 0.3, T.rise[1], t)) : 0, angle: 1.57,
    focus: Math.max(f(T.hit, 0.5, 0.9), t >= T.mono1[0] && t < T.mono1[1] ? 0.55 : 0, f(T.eyeT, 0.6, 0.8)), cx: 0.5, cy: 0.5, impact: imp });
}

function renderAt(t) {
  const real = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  // the mono freeze: the world holds the instant just after the strike (the camera still drifts)
  const frz = real >= T.mono1[0] && real < T.mono1[1];
  const ts = frz ? T.hit + 0.32 : real;
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  const env0 = envAt(ts, sh.name), env = sh.name === 'climax' ? { ...env0, fogNear: env0.fogNear * 3, fogFar: env0.fogFar * 3 } : env0; const fl = flashAt(t, sh.name);
  const e2 = fl > 0 ? { ...env, hemiI: env.hemiI + fl * 1.6, hemiSky: env.hemiSky.clone().lerp(new THREE.Color('#c8d6ff'), fl), amb: env.amb + fl * 0.3 } : env;
  applyEnv(ctx, e2);
  W.sky.U.gain.value = env.skyGain * (1 + fl * 2.2);
  W.fog.U.hfColour.value.copy(env.haze); W.fog.U.hfDensity.value = env.hf;
  for (let pass = 0; pass < 2; pass++) { propsAt(ts, sh.name); poseKeeper(ts, sh.name); W.scene.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // shake on the frame time
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.hit, 0.6, 1.2), sk(T.eyeT, 0.7, 1.0), sh.name === 'climax' && t < T.rise[1] ? 0.35 : 0, sk(T.shut[1] - 0.05, 0.35, 0.5));
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.01 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  // the sea, the beam, the bolts
  const su = W.sea.U; W.sea.follow(cam); su.uT.value = ts; su.uFlash.value = fl;
  su.uSkyTop.value.copy(env.top); su.uSkyHor.value.copy(env.horizon); su.uFogC.value.copy(env.haze); su.uFog.value.set(env.fogNear, env.fogFar);
  su.uSun.value.copy(env.sunDir); su.uSunC.value.copy(env.sunColor); su.uDeep.value.copy(env.seaDeep); su.uMid.value.copy(env.seaMid);
  su.uAmp.value = sh.name === 'climax' ? 1.4 : 1;
  const bk = beamK(ts, sh.name), yaw = beamYaw(ts);
  W.beam.position.set(0, W.lampY + W.isle.position.y, 0); W.beam.set(ts, yaw, bk);
  W.spots.forEach((s, i) => { s.intensity = bk * 9000; const d = v3(Math.sin(yaw + i * Math.PI), -0.05, Math.cos(yaw + i * Math.PI)); s.position.copy(W.beam.position); s.target.position.copy(W.beam.position).addScaledVector(d, 600); s.target.updateMatrixWorld(); });
  su.uBeamO.value.copy(W.beam.position); su.uBeamYaw.value = yaw; su.uBeamI.value = bk;
  boltsAt(t, cam);
  vfx(t, cam, sh.name);
  particles(ts, sh.name); W.scene.updateMatrixWorld(true);
  colourAt(t, sh.name);
  const inLant = ['lens', 'light', 'watch', 'wave'].includes(sh.name);
  const span = inLant ? 30 : ['build', 'hand', 'had'].includes(sh.name) ? 50 : ['supply'].includes(sh.name) ? 90 : 700;
  const flash = fl * 0.12 + (t > T.ignite && t < T.ignite + 0.12 && inLant ? 0.35 : 0);
  frame(ctx, t, sh, { steady: ['lapse', 'loop', 'hook'].includes(sh.name), shake: 0, flash, flashColor: '#e8eeff', shadowSpan: span, captionsOff: ctx.dur });
  return sh.name;
}

async function pfModel(id) { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }
const fitS = (o, opt) => fitModel(o, { ...opt, size: opt.size / S });   // fitModel takes metres; these are studs
function longest(o, size) { const b = new THREE.Box3().setFromObject(o), s = b.getSize(v3()); const ax = s.x >= s.y && s.x >= s.z ? 'x' : s.z >= s.y ? 'z' : 'y'; return fitS(o, { size, axis: ax }); }
const darken = (o, c, k = 1) => o.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((q) => { if (q.color) q.color.lerp(new THREE.Color(c), k); if (q.emissive) q.emissive.set('#000000'); }); });

export async function setup() {
  ctx = await initStage('ep816', { look: 'pro' });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 30000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'focused', 'surprised', 'skeptic', 'nervous', 'sad', 'happy', 'blink']);
  const base = { sunDisc: 0, sunSize: 1, stars: 0, moon: 0, caus: '#ffffff', causI: 0, vig: 0, win: 0, lamp: 0, bloom: 0.03, saturation: 1.12, contrast: 1.08, clarity: 0.3, bounce: 0.3, envI: 0.3 };
  W.NIGHT = { ...base, ...P({ top: '#0d151c', horizon: '#26333b', haze: '#1a242b', sunColor: '#93a9c8', hemiSky: '#43566a', hemiGround: '#0b0d10', seaDeep: '#03090c', seaMid: '#0b2128' }),
    sunDir: v3(-0.35, 0.55, -0.6), sunI: 1.9, hemiI: 0.9, amb: 0.1, exposure: 1.12, fogNear: 300, fogFar: 3400, skyGain: 0.3, hf: 0.0015 };
  W.MOON = { ...W.NIGHT, exposure: 1.4, hemiI: 1.8, sunI: 2.8, skyGain: 0.55, fogNear: 600, fogFar: 5200 };   // mono 2: the moonlit herd (blue)
  W.GREY = { ...base, ...P({ top: '#59656d', horizon: '#a1acb0', haze: '#8b979c', sunColor: '#e6ecef', hemiSky: '#c9d3d8', hemiGround: '#3e4440', seaDeep: '#0c1d24', seaMid: '#24505a' }),
    sunDir: v3(0.45, 0.7, 0.4), sunI: 1.9, hemiI: 0.95, amb: 0.12, exposure: 1.0, fogNear: 700, fogFar: 5200, skyGain: 1.0, hf: 0.0011 };
  W.DUSK = { ...base, ...P({ top: '#2b3344', horizon: '#c98a66', haze: '#6f6670', sunColor: '#ffb27c', hemiSky: '#8a8aa6', hemiGround: '#2a2624', seaDeep: '#071219', seaMid: '#1b3640' }),
    sunDir: v3(0.15, 0.13, 0.95), sunI: 2.1, hemiI: 0.7, amb: 0.08, exposure: 1.0, fogNear: 600, fogFar: 4800, skyGain: 0.62, hf: 0.0012 };
  // ---- the sky (the Ponlai storm plate all the way round) and the sea ----
  ctx.sky.visible = false;
  { const storm = await loadPlate('/web/assets/ponlai/ep767_storm.jpg'); const sp = []; for (let i = 0; i < 6; i++) sp.push({ tex: storm, yaw: -i * 60, pitch: 8, fov: 54, aspect: (i % 2 ? -1 : 1) * 16 / 9, gain: 1.0 });
    W.sky = skyRing(scene, sp, { gain: 1.0, sea: '#2a3a44', low: '#5a6a72', top: '#3a4a52', fadeTop: 0.35 }); }
  W.maskA = X.shoreMask(false); W.maskB = X.shoreMask(true);
  W.sea = X.stormSea(); W.sea.U.uMaskA.value = W.maskA; W.sea.U.uMaskB.value = W.maskB; scene.add(W.sea);
  W.bed = X.seabed(); scene.add(W.bed);
  // ---- the island group (rises in the climax): the rock, ruins, tower, lantern, lens, jetty, wrecks on the rock ----
  W.isle = new THREE.Group(); scene.add(W.isle);
  W.rock = X.rock(); W.isle.add(W.rock);
  W.ruins = X.ruins(10); W.isle.add(W.ruins);
  W.tower = X.tower(); W.isle.add(W.tower);
  W.lantern = X.lantern(); W.isle.add(W.lantern); W.lantFloor = TOP_Y + 1.45 + X.LANT.floor;
  { const o = await loadModel('sf816_fresnel'); W.lens = fitS(o, { size: 19 }); W.lens.position.y = W.lantFloor; W.isle.add(W.lens);
    const b = new THREE.Box3().setFromObject(W.lens); W.lensMid = b.getCenter(v3()); W.lensBox = b; }
  W.lampY = W.lensMid.y + 2.2; W.lantern.lamp.position.y = W.lampY - TOP_Y; W.lantern.light.position.y = W.lampY - TOP_Y;
  { const tr = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.9, 10, 40), new THREE.MeshStandardMaterial({ color: '#d6dade', metalness: 1, roughness: 0.06 })); tr.rotation.x = Math.PI / 2; tr.position.set(0, W.lensBox.min.y + 4.6, 0); W.isle.add(tr); W.mercury = tr; }
  W.lensGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.puffTex(), color: '#ffd9a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, opacity: 0 })); W.lensGlow.scale.setScalar(16); W.lensGlow.position.set(0, W.lampY, 0); W.isle.add(W.lensGlow);
  // the stump's next block (the keeper's) and its slot
  W.slotA = 0.75; { const c = 3, r = W.tower.radiusAt(c) - X.TOWER.wall / 2; W.slot = v3(Math.sin(W.slotA) * r, PLAT_Y + 3.45 * X.TOWER.h + 1.4, Math.cos(W.slotA) * r); }
  W.heldBlock = X.block(); W.isle.add(W.heldBlock);
  W.slotBlock = X.block(); W.slotBlock.position.copy(W.slot).add(v3(0, 1.4, 0)); W.slotBlock.rotation.y = W.slotA; W.isle.add(W.slotBlock);
  // the jetty + the derrick (east side)
  W.jetty = X.jetty(48); W.jetty.position.set(196, 9, 0); W.jetty.rotation.y = Math.PI / 2; W.isle.add(W.jetty);
  W.jettyEnd = v3(196 + 48, 9, 0);
  W.derrick = X.derrick(); W.derrick.position.set(206, 9.6, -5); W.isle.add(W.derrick);
  W.craneBlock = X.block(); W.isle.add(W.craneBlock);
  // the wrecked steamer (the Titanic stern scan) against the rock; the old masts in the fog
  { const o = await loadModel('sf816_titanic'); W.steamer = longest(o, 230); darken(W.steamer, '#2a2826', 0.55); W.steamer.position.set(185, -14, 95); W.steamer.rotation.set(0.32, -0.9, 0.22); W.isle.add(W.steamer); }
  W.masts = X.masts(8); scene.add(W.masts);
  // the ship that strikes (the ep769 pirate ship) and the ship that's herded away
  { const o = await loadModel('sf_pirate_ship'); W.ship = longest(o, 150); darken(W.ship, '#4a4038', 0.65); scene.add(W.ship);
    const o2 = await loadModel('sf_pirate_ship'); W.ship2 = longest(o2, 150); darken(W.ship2, '#7a6c5e', 0.3); scene.add(W.ship2);
    for (const s of [W.ship2]) for (const p of [v3(0, 30, 40), v3(0, 34, -50)]) { const l = new THREE.PointLight('#ffb760', 600, 160, 1.4); l.position.copy(p); s.add(l); const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.4), toneMapped: false })); b.position.copy(p); b.visible = false; s.add(b); } }
  // the supply boat (Polyfork small fishing boat)
  { const b = await pfModel('small-fishing-boat-4ac0e3'); const g = new THREE.Group(); g.add(b); g.scale.setScalar(1.6); W.boat = g; scene.add(g); }
  // the shadow (the humpback, nearly black) and the anglerfish (the climax)
  { const o = await loadModel('sf816_whale'); W.whale = longest(o, 200); darken(W.whale, '#05090b', 0.9); scene.add(W.whale); }
  { const o = await loadModel('sf816_angler'); o.updateMatrixWorld(true);
    // its own lure (the stalk and the bulb: thin meshes on the centre line, high or hanging in the mouth) goes: the tower is the lure now
    const hideF = (Q.get('fhide') || 'Object_10|Object_14|Object_34').split('|'); W.fishHidden = [];
    o.traverse((m) => { if (m.isMesh && hideF.includes(m.name)) { m.visible = false; W.fishHidden.push(m.name); } });
    const f = fitS(o, { size: Number(Q.get('fsize') || 3400), axis: 'z' }); const tex = X.stoneTex('#5a5c5a', 70, 33); tex.repeat.set(40, 40);
    f.traverse((m) => { if (m.isMesh) m.material = X.std('#25282a', { map: tex, roughness: 0.42, bumpMap: tex, bumpScale: 3 }); });
    const fb = new THREE.Box3(); f.updateMatrixWorld(true); f.traverse((m) => { if (m.isMesh && m.visible) fb.union(new THREE.Box3().setFromObject(m)); }); W.fishH = fb.max.y - fb.min.y;
    W.fish = new THREE.Group(); W.fish.add(f); f.position.y = -fb.max.y + Number(Q.get('ftop') || -40); f.position.z = -300; W.fish.rotation.y = Number(Q.get('fyaw') || 0); W.isle.add(W.fish); if (Q.get('fishdbg')) { W.isle.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(W.fish); console.warn('FISH', JSON.stringify(bb), JSON.stringify(fb), W.fishHidden.join(',')); W.fish.traverse((m) => { if (m.isMesh) { const b = new THREE.Box3().setFromObject(m); console.warn('M', m.name, m.visible, [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(Math.round).join(' ')); } }); } }
  W.eye = X.eye(); W.eye.scale.setScalar(16); { const a = Math.PI / 2 + 0.25, r = X.rockR(a, 22) + 4; W.eye.position.set(Math.cos(a) * r, 22, Math.sin(a) * r); W.eye.lookAt(Math.cos(a) * r * 3, 22, Math.sin(a) * r * 3); } W.isle.add(W.eye);
  // ---- the fortress (outside the island group: it stays as the island rises? no: the walls are the jaw, they rise too) ----
  W.fort = X.fortress(); W.isle.add(W.fort);
  // ---- the keeper (a procedural body in yellow oilskins, the hood up) + the storm lantern ----
  U.skinGlow = 0.1;
  W.you = makeCharacter({ shirt: '#e8b10c', sleeves: '#e8b10c', pants: '#d9a20a', shoes: '#151515', hair: '#3a2a1c', hood: true, alti: true, skin: '#e9bf98', caustic: false, scale: QS });
  W.isle.add(W.you.root); W.you.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(W.you);
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.lant = new THREE.Group(); { const br = X.std('#a07a32', { metalness: 0.9, roughness: 0.35 }); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.1, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.5), toneMapped: false })); W.lant.add(f);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 10), br); top.position.y = 0.75; W.lant.add(top); const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 10), br); bt.position.y = -0.6; W.lant.add(bt);
    const pl = new THREE.PointLight('#ffb764', 90, 60, 1.3); W.lant.add(pl); } W.isle.add(W.lant);
  W.kneelYaw = 2.4; { const a = W.kneelYaw + Math.PI; const r = X.TOWER.r0 + 9; W.kneelAt = v3(Math.sin(a) * r, 0, Math.cos(a) * r); W.kneelAt.y = X.rockY(W.kneelAt.x, W.kneelAt.z); W.kneelYaw = yawTo(W.kneelAt, v3(0, 0, 0)) + 0.6;
    W.handAt = W.kneelAt.clone().add(v3(Math.sin(W.kneelYaw) * 2.6 + Math.cos(W.kneelYaw) * 1.0, 0, Math.cos(W.kneelYaw) * 2.6 - Math.sin(W.kneelYaw) * 1.0)); W.handAt.y = X.rockY(W.handAt.x, W.handAt.z) + 0.25; }
  // ---- the beam + its light on the world ----
  W.beam = X.beams(); scene.add(W.beam); W.beam.children.forEach((a) => { if (a.isGroup) a.rotation.x = 0.05; });
  W.spots = [0, 1].map(() => { const s = new THREE.SpotLight('#ffd49a', 0, 3600, 0.07, 0.6, 0); scene.add(s); scene.add(s.target); return s; });
  // ---- effects ----
  W.spray = X.sprayField(scene, 1400); W.spl = splinters(scene, 400);
  W.rain = rain(scene, 9000, v3(150, 90, 150)); W.rain.U.uAlpha.value = 0.16; W.rain.U.uVel.value.set(-22, -110, 14);
  { const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
    W.bolts = [0, 1].map(() => { const b = K.createLightningStrip(32, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; b.mesh.userData.noAO = true; return b; }); }
  W.afx = installActionFX(ctx);
  const noFogSprites = () => scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  noFogSprites();
  W.fog = heightFog(scene, { colour: '#1a242b', density: 0.0018, top: 20, falloff: 0.012, far: 4000 });
  W.ft = 0; W.camPos = v3(); W.towerN = 3.45;
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.16, strength: 0.4, minEx: 0.75, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) { const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.hit - 0.1 && t < T.hit + 0.6) || (t > T.eyeT - 0.1 && t < T.eyeT + 0.5) || (t > T.lapse && t < T.lower[1]) || (t > T.fort && t < T.tide) || (t > T.tide && t < T.hand) ? sh0 * 0.3 : sh0; return acc0(r, t); }; }
  W.cm = installColorMono(ctx);
  for (const o of [W.ship, W.beam]) W.cm.keep(o);
  noFogSprites(); W.fog.hookAll();
  window.__ep816 = { W, THREE, ctx, T };
  console.warn('ep816 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ lens: [W.lensBox.min.toArray().map((x) => +x.toFixed(1)), W.lensBox.max.toArray().map((x) => +x.toFixed(1))] }));
  return expose(ctx, (t) => renderAt(t), 25.9, T);
}
