// ep927 "Dead Tree Becomes a Spy Tower": a shot-for-shot remake of YouTube IeQ-zgcPlGQ (LenonAnime, 73 s, 9:16) on its ORIGINAL
// soundtrack (tools/ep927/mkep.py: faster-whisper word times, the source's own mix; no TTS).
// The story: a WWI scout loses helmet, mirror, glove, pan and lunch to a sniper; the only tall thing in no man's land is one dead
// tree; he measures it at night, builds a copy (a steel tube with a ladder, wrapped in crumpled iron painted like bark), swaps it
// in under a cannon blast, tunnels to it, climbs up and looks; a flash, a bullet rattling round the tube, wire mesh over the slot;
// and the enemy's dead tree across the field has a slot and an eye looking back.
// Sets (metres; M() = 3.4 units a metre): 'field' (our trench along x at z = 0, the poppy field, the tree at TZ, the enemy line),
// 'shop' (the workshop yard, 600 m east). Cut-away shots clip the field with one shared plane (CUT) and show a soil face (caps).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=field|shop
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import * as K from '../engine/vfxkit/index.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep927';
const qn = (k, d) => +(Q.get(k) ?? d);
const AVS = qn('avs', 1.0);
const AV = { scout: 'farm_ep34_soldier_a', enemy: 'farm_ep34_soldier_a' };

// ---- the world (metres)
const TZ = -12, TR_R = 0.72;                      // the dead tree (real, then the copy), our side of no man's land
const ETR = { x: -4.5, z: -30 };                  // the enemy's own fake tree
const NEST = { x: 1.6, z: -40 };                  // the sniper's nest (its slot faces +z)
const GUN = { x: -12.5, z: -43 };                    // the enemy field gun
const TRENCH = { z0: -0.8, z1: 0.8, floor: -2.0, x0: -16, x1: 16, step: -0.72 };
const BENCH = { x: 3.2, y: -1.5, z: 0.5 };
const ORG = { field: [0, 0], shop: [600, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const F = (x, y, z) => L('field', x, y, z), Sh = (x, y, z) => L('shop', x, y, z);

// ---- light: the warm recipe (an amber key, a cool dim fill), vivid and clear
const WK = '#ffcf98', WF = '#bcd0ff';
const BASE = { ...DAY, ...P({ top: '#2f86ea', horizon: '#bfe4ff', haze: '#d2ecfa', sunColor: WK, hemiSky: '#cfe0f6', hemiGround: '#5a7a30' }),
  sunDir: v3(0.55, 0.65, -0.5), sunI: qn('sun', 2.5), hemiI: qn('hemi', 0.85), amb: 0.12, envI: 0.45, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const NIGHTE = { ...BASE, ...P({ top: '#0c1f5e', horizon: '#3a5aa8', haze: '#22397a', sunColor: '#a8c0ff', hemiSky: '#6a88d8', hemiGround: '#2a3a40' }),
  sunDir: v3(-0.4, 0.7, 0.55), sunI: 1.3, hemiI: 0.75, amb: 0.1, stars: 1, exposure: qn('nx', 1.35), saturation: 1.2 };
const DAWNE = { ...BASE, ...P({ top: '#7a8ae0', horizon: '#ffb8c8', haze: '#f4c2cc', sunColor: '#ffb07a', hemiSky: '#e8c0d8', hemiGround: '#5a6a30' }),
  sunDir: v3(-0.2, 0.25, -0.95), sunI: 2.0, hemiI: 0.7, exposure: qn('dx', 1.05) };
const ENVS = { day: BASE, night: NIGHTE, dawn: DAWNE };

// ---- clipping: one plane for the field's cut-aways, one per fake tree's x-ray
const OFF = 1e7;
const CUT = new THREE.Plane(v3(0, 0, -1), OFF);
const TUBE = new THREE.Plane(v3(-1, 0, 0), OFF);      // our fake tree: keep x < tree x
const ETUBE = new THREE.Plane(v3(-1, 0, 0), OFF);     // the enemy's
const SHOPC = new THREE.Plane(v3(0, 0, -1), OFF);     // the workshop tube's front half
const WRAPP = new THREE.Plane(v3(-1, 0, 0), OFF);     // the crumpled iron, wrapped along x
const PAINTP = new THREE.Plane(v3(-1, 0, 0), OFF);    // the bark paint, along x
const setPlane = (pl, n, c) => { pl.normal.copy(n); pl.constant = c; };

// ---- helpers
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(AVS); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY ?? 2; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
// two-bone IK: limb pivot -> target (world), the bend toward `pole`
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const arm = (c, sd, T0, pole = v3(0, -1, 0.4), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));      // the character's own right (+x when facing +z is its left: Roblox faces +z)
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
// place: feet on the point p (metres, world via F/Sh), facing yaw
function place(c, p, yaw = 0, o = {}) { c.root.position.copy(p); c.root.rotation.y = yaw; if (o.pitch) c.root.rotation.x = o.pitch; if (o.roll) c.root.rotation.z = o.roll; c.root.updateMatrixWorld(true); }
function walkLegs(c, t, sp = 7.5, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * 0.7 * amp * 1.6; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * 0.7 * amp * 1.6; c.hips.position.y = c.hipY + Math.abs(Math.cos(t * sp)) * 0.08; return p; }
function swingArms(c, p, amp = 0.5) { c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = -0.3; c.elbow[1].rotation.x = -0.3; }
// sit on a seat at world height y (metres) with feet on the floor at fy, knees forward
function sitPose(c, seat, yaw, floorY) {
  const H = c.hipY * AVS / S;                         // hip height, metres
  place(c, seat.clone().add(M(0, -(H - c.seatDrop), 0)), yaw);
  const f = fwd(yaw); const sd = rgt(yaw);
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const foot = seat.clone().add(f.clone().multiplyScalar(0.48 * S)).add(sd.clone().multiplyScalar(side * 0.16 * S)); foot.y = M(0, floorY + c.ankleH, 0).y; leg(c, i, foot, f.clone()); }
}
// kneel on one knee or both, facing yaw at ground y
function kneelPose(c, p, yaw, gy, o = {}) {
  const f = fwd(yaw), sd = rgt(yaw), H = (o.hipH ?? 0.62);
  place(c, p.clone().setY(M(0, gy + H, 0).y - c.hipY * AVS), yaw);
  c.torso.rotation.x = o.lean ?? 0.25;
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const up = o.one && i === c.rightSide;
    const foot = p.clone().add(sd.clone().multiplyScalar(side * 0.15 * S)).add(f.clone().multiplyScalar((up ? 0.45 : -0.42) * S)); foot.y = M(0, gy + (up ? c.ankleH : 0.08), 0).y;
    leg(c, i, foot, up ? f.clone() : f.clone().add(v3(0, -1.2, 0))); }
}
// crawl on all fours toward yaw
function crawlPose(c, p, yaw, gy, ph) {
  const f = fwd(yaw), sd = rgt(yaw);
  place(c, p.clone().setY(M(0, gy + 0.55, 0).y - c.hipY * AVS), yaw, { pitch: 1.15 });
  c.neck.rotation.x = -0.9;
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1, s = Math.sin(ph + i * Math.PI) * 0.12;
    const hand = p.clone().add(f.clone().multiplyScalar((0.62 + s) * S)).add(sd.clone().multiplyScalar(side * 0.2 * S)); hand.y = M(0, gy + 0.04, 0).y; arm(c, i, hand, f.clone().negate().add(v3(0, 0.3, 0)));
    const knee = p.clone().add(f.clone().multiplyScalar((-0.18 - s) * S)).add(sd.clone().multiplyScalar(side * 0.14 * S)); knee.y = M(0, gy + 0.1, 0).y;
    const foot = knee.clone().add(f.clone().multiplyScalar(-0.42 * S)).setY(M(0, gy + 0.1, 0).y); leg(c, i, foot, f.clone().add(v3(0, -1, 0))); }
}

// ---- the timeline: word times from the source (build/ep927/timeline.json "words")
let T = {};
function timeline() {
  const WD = ctx.TL.words; const at = (w, n = 1) => { let k = 0; for (const x of WD) if (x.w === w && ++k === n) return x.s; throw new Error('no word ' + w + ' ' + n); };
  T = { end: ctx.dur };
  Object.assign(T, {
    scout: at('scout'), raise1: at('raise'), sniper1: at('sniper'), helmet: at('helmet'), problem: at('problem'), look1: at('look'),
    raise2: at('raise', 2), mirror: at('mirror'), shoots1: at('shoots', 2), mirror2: at('mirror', 2), glove: at('glove'), pan: at('pan'), lunch: at('lunch'),
    deadTree: at('dead'), sunrise1: at('sunrise'), easiest: at('easiest'), war: at('war'), climb1: at('climb'), copy1: at('copy'), night1: at('night'),
    crawl: at('crawl'), measure: at('measure'), stump: at('stump'), knot: at('knot'), burn: at('burn'), roll: at('roll'), steel: at('steel'),
    shoulders: at('shoulders'), bolt: at('bolt'), ladder: at('ladder'), wrap: at('wrap'), crumpled: at('crumpled'), painted: at('painted'), bark: at('bark'),
    thisIs: at('this'), stared: at('stared'), morning: at('morning'), branch1: at('branch'), know: at('know'), night2: at('night', 2), saw: at('saw'),
    real: at('real'), stroke: at('stroke'), cannon: at('cannon'), blast: at('blast'), plant: at('plant'), copy2: at('copy', 2), hole: at('hole'),
    sunrise2: at('sunrise', 2), stops: at('stops'), stays: at('stays'), crow: at('crow'), lands: at('lands'), moves: at('moves'),
    walk: at('walk'), daylight: at('daylight'), finish: at('finish'), step: at('step'), dig: at('dig'), poppies: at('poppies'), roots: at('roots'),
    hallway: at('hallway'), climb2: at('climb', 2), slot1: at('slot'), spyglass: at('spyglass'), finally: at('finally'), look2: at('look', 2),
    glass: at('glass'), flashes1: at('flashes'), sun: at('sun'), sniper3: at('sniper', 3), flashes2: at('flashes', 2), bullet: at('bullet'), through: at('through'),
    rattles: at('rattles'), bee: at('bee'), jar: at('jar'), cover: at('cover'), mesh: at('mesh'), match: at('match'), seeOut: at('see'), nobody: at('nobody'),
    everything: at('everything'), guns: at('guns'), soup: at('soup'), deadTree2: at('dead', 2), slot4: at('slot', 4), eye: at('eye'),
    congrats: at('congratulations'), camouflage: at('camouflage'),
  });
  // the cuts (the source's, read from its frames)
  Object.assign(T, { c_nest1: 2.30, c_bullet: 2.62, c_hit: 3.25, c_trench1: 3.86, c_trench2: 6.30, c_mirror: 7.24, c_field1: 10.36, c_treeup: 12.34,
    c_sunrise: 12.86, c_bench: 15.55, c_pov: 17.0, c_nightup: 17.95, c_measure: 18.48, c_plan: 21.56, c_shop: 21.95, c_upright: 26.88, c_nest2: 27.98,
    c_scope1: 28.95, c_saw: 32.66, c_scope2: 38.34, c_walk: 43.02, c_dig: 46.5, c_hall: 48.55, c_climb: 49.96, c_nestlook: 53.55, c_flash: 53.95,
    c_nest3: 55.3, c_shot: 55.95, c_rattle: 57.95, c_mesh: 60.78, c_meshout: 61.96, c_seeout: 62.95, c_scope3: 63.95, c_glass: 64.85, c_both: 69.98,
    c_ours: 70.62, c_theirs: 71.3 });
  // events
  Object.assign(T, { helmetHit: 3.27, mirrorHit: T.mirror2 + 0.05, gloveHit: T.glove + 0.35, panHit: T.pan + 0.2, lunchHit: T.lunch + 0.3,
    sunShot: 15.18, flare: 20.75, fall: 36.55, pull: 36.95, lower: 37.2, crowIn: 40.6, crowLand: 41.45, heelHit: 44.62,
    glint: 54.55, muzzle3: 55.62, slotHit: 57.62, bounces: [58.05, 58.42, 58.8, 59.15, 59.55, 59.95, 60.3], meshOn: 61.3, paint: 62.1 });
}

// ---- the shots
function shots() {
  const Sx = []; const add = (name, t0, set, env, f) => Sx.push({ name, t0: () => t0, t1: () => 0, set, env, f });
  const tc = W.tree, en = W.etree;
  const scoutHead = () => W.headP(W.sc);
  // 1) peeking over the parapet among the poppies, low and close
  add('peek', 0, 'field', 'day', (u, t) => { const k = ease(0, 2.3, t); return { pos: F(0.55 - 0.15 * k, 0.95, -3.4 + 0.25 * k), look: F(0.0, 0.72, -0.55), fov: 40 }; });
  // 2) the sniper's nest, a lens bubble, the glint
  add('nest1', T.c_nest1, 'field', 'day', (u) => ({ pos: F(NEST.x + 0.2 - 0.3 * u, 0.9, NEST.z + 4.5 - 0.6 * u), look: F(NEST.x, 0.55, NEST.z), fov: 38, lens: 0.62 }));
  // 3) the bullet: a whip along its tracer across the poppies to the scout
  add('bullet', T.c_bullet, 'field', 'day', (u, t) => { const b = W.bulletAt(t); return { pos: b.clone().add(M(0.6, 0.35, 1.6)), look: b.clone().add(M(0, 0, -6)), fov: 52, roll: 0.15 }; });
  // 4) the hit: the helmet flies, his mouth falls open
  add('hit', T.c_hit, 'field', 'day', (u) => ({ pos: F(0.9 - 0.15 * u, 1.0, -3.0 + 0.2 * u), look: F(0.0, 0.85, -0.55), fov: 42 }));
  // 5) the trench: sitting with his helmet, then up on the fire step to look, then down
  add('trench1', T.c_trench1, 'field', 'day', (u, t) => { const k = ease(4.5, 5.4, t); return { pos: F(lerp(5.6, 4.6, k), lerp(-0.45, -0.25, k), lerp(0.55, 0.45, k)), look: F(lerp(2.6, 0.6, k), lerp(-0.85, -0.2, k), -0.15), fov: 56 }; });
  // 6) from behind: he walks to the mirror on a stick
  add('trench2', T.c_trench2, 'field', 'day', (u) => ({ pos: F(1.6 - 0.5 * u, -0.55, 0.25), look: F(-2.6, -1.0, -0.1), fov: 52 }));
  // 7) the mirror, glove, pan and lunch on a stick: a low side view of him and the parapet
  add('mirror', T.c_mirror, 'field', 'day', (u) => ({ pos: F(-0.3, -0.75, 0.7), look: F(-2.5, -0.3, -0.5), fov: 64 }));
  // 8) a whip to the field: the cut-away of the dead tree in the poppies
  add('field1', T.c_field1, 'field', 'day', (u, t) => { const k = ease(T.c_field1, T.c_field1 + 0.4, t), p = ease(10.8, 12.3, t); return { pos: F(lerp(6, 0.3, k), lerp(1.2, 0.4, k), lerp(-2.5, -4.4 + 0.8 * p, k)), look: F(0, lerp(1.0, 1.15, p), TZ), fov: 46, cut: 'C1' }; });
  // 9) up the trunk
  add('treeup', T.c_treeup, 'field', 'day', (u) => ({ pos: F(0.4, 0.6, TZ + 2.3), look: F(0, lerp(1.5, 5.5, easeInOut(u)), TZ), fov: 54 }));
  // 10) sunrise: the scout sat on top of the tree with his notebook, the sun behind him; the sniper's crosshair
  add('sunrise', T.c_sunrise, 'field', 'dawn', (u) => ({ pos: F(0.2, 5.4 + 0.1 * u, TZ + 4.6 - 0.25 * u), look: F(0, 6.55, TZ), fov: 44 }));
  // 11) the trench bench, the tree over the parapet behind
  add('bench', T.c_bench, 'field', 'day', (u) => ({ pos: F(BENCH.x - 2.3 + 0.2 * u, -0.55, -0.45), look: F(BENCH.x, -0.95, BENCH.z - 0.1), fov: 58 }));
  // 12) over his shoulder: the pencil held up against the tree
  add('pov', T.c_pov, 'field', 'day', (u) => { const e = W.eyeP(W.sc); return { pos: e.clone().add(M(0.12, 0.2, 0.42)), look: F(0, lerp(2.0, 2.4, u), TZ), fov: 38 }; });
  // 13) night: up at the broken top against the stars, a whip down
  add('nightup', T.c_nightup, 'field', 'night', (u, t) => { const k = easeIn(smooth(18.15, 18.48, t)); return { pos: F(0.3, 1.0, TZ + 3.2), look: F(0, lerp(6.5, 0.8, k), TZ), fov: 48 }; });
  // 14) the night measuring: crawl in, the stump, the knot, the burn, arms out; a flare goes up
  add('measure', T.c_measure, 'field', 'night', (u, t) => {
    if (t < T.knot - 0.05) { const k = ease(T.c_measure, T.measure, t); return { pos: F(lerp(3.4, 3.0, k), 1.3, TZ + lerp(3.8, 3.4, k)), look: F(0.8, 0.4, TZ + 1.3), fov: 50 }; }
    if (t < T.burn - 0.1) return { pos: F(-1.6, 1.6, TZ + 2.4), look: F(0.05, 1.4, TZ + 0.8), fov: 48 };
    const k = ease(T.burn - 0.1, T.burn + 0.6, t); return { pos: F(0.3, 1.25, TZ + lerp(3.2, 4.1, k)), look: F(0.1, 1.15, TZ + 0.9), fov: 52 }; });
  // 15) the blueprint (a 2D sheet)
  add('plan', T.c_plan, 'field', 'night', (u) => ({ pos: F(0, 2, TZ + 6), look: F(0, 2, TZ), fov: 50, plan: u }));
  // 16) the workshop: roll the tube, measure it against his shoulders, bolt the ladder (lying in it), wrap, paint
  add('shop', T.c_shop, 'shop', 'day', (u, t) => {
    if (t < T.bolt - 0.1) { const k = ease(T.c_shop, T.shoulders, t); return { pos: Sh(lerp(1.2, 0.9, k), 1.35, 4.4), look: Sh(0.4, 0.95, 0), fov: 56 }; }
    if (t < T.wrap - 0.05) return { pos: Sh(-0.6, 1.25, 2.9), look: Sh(0.2, 0.9, 0), fov: 52 };
    const k = ease(T.wrap, T.bark + 0.4, t); return { pos: Sh(lerp(0.9, 0.2, k), 1.35, 4.7), look: Sh(-0.1, 0.95, 0), fov: 56 }; });
  // 17) "This is your tree": the finished copy upright in the yard, the camera tilts up it
  add('upright', T.c_upright, 'shop', 'day', (u) => ({ pos: Sh(-2.0 + 0.2 * u, 0.9, 5.6), look: Sh(-4.5, lerp(1.6, 4.0, easeInOut(u)), -1.2), fov: 62 }));
  // 18) a whip to the nest: the tally board
  add('nest2', T.c_nest2, 'field', 'day', (u, t) => { const k = easeOut(smooth(T.c_nest2, T.c_nest2 + 0.3, t)); return { pos: F(NEST.x + lerp(4, 1.3, k), 1.0, NEST.z + lerp(5, 2.6, k)), look: F(NEST.x + 0.6, 0.55, NEST.z), fov: 44 }; });
  // 19) through his scope: our dead tree, morning after morning
  add('scope1', T.c_scope1, 'field', 'day', (u, t) => { const o = W.scopeEye(); const k = ease(31.0, 31.6, t), j = ease(32.0, 32.6, t); return { pos: o, look: F(lerp(0, -0.9, k) + 1.4 * j, lerp(3.3, 4.0, k), TZ), fov: lerp(9, 6, k), scope: 1 }; });
  // 20) the night swap, cut away: saw, the cannon blast, the fall, the copy into the hole
  add('saw', T.c_saw, 'field', 'night', (u, t) => { const k = ease(33.3, 33.9, t), q = ease(36.4, 37.0, t);
    return { pos: F(lerp(2.4, 1.5, k) - 0.4 * q, lerp(1.7, 1.0, k) + 0.8 * q, TZ + lerp(6.2, 4.4, k) + 1.5 * q), look: F(0.35, lerp(1.4, 0.35, k) + 0.6 * q, TZ + 0.5), fov: 54, cut: 'C1' }; });
  // 21) the scope at sunrise: the copy; the crow; he moves on
  add('scope2', T.c_scope2, 'field', 'dawn', (u, t) => { const o = W.scopeEye(); const k = ease(39.5, 40.3, t), m = easeIn(smooth(42.55, 43.02, t)); return { pos: o, look: F(lerp(0.4, 0, k) + 5 * m, lerp(3.0, 3.9, k), TZ), fov: lerp(9, 7.5, k), scope: 1 }; });
  // 22) the trench: over the top, a bullet at his heel, back down on the bench, the shovel
  add('walk', T.c_walk, 'field', 'day', (u, t) => { const k = ease(T.heelHit, T.heelHit + 0.5, t); return { pos: F(2.7, -0.45, lerp(-0.45, -0.3, k)), look: lp3(F(0.6, 0.4, -1.0), F(0.9, -1.0, 0.3), k), fov: 60 }; });
  // 23) the side cut-away: digging under the poppies; the tunnel reaches the tube
  add('dig', T.c_dig, 'field', 'day', (u, t) => { const p = W.digP(t); return { pos: p.clone().add(M(5.6, 0.5, 0.8)), look: p.clone().add(M(0, 0.4, -0.3)), fov: 52, cut: 'C2' }; });
  // 24) the hallway: wide side cut-away, trench to tree
  add('hall', T.c_hall, 'field', 'day', (u, t) => { const k = easeIn(smooth(49.55, 49.96, t)); return { pos: F(15, lerp(0.2, 1.5, k), lerp(-6.4, -11, k)), look: F(0, lerp(-1.0, 1.5, k), lerp(-6.4, TZ, k)), fov: lerp(46, 40, k), cut: 'C2' }; });
  // 25) the climb, cut away: up the ladder, the slot, the spyglass, a push in to his face
  add('climb', T.c_climb, 'field', 'day', (u, t) => { const k = ease(52.4, 53.4, t), w = easeOut(smooth(T.c_climb, T.c_climb + 0.3, t));
    return { pos: F(lerp(3.9, 2.6, k), lerp(4.05, 4.7, k) - 2 * (1 - w), TZ + lerp(1.1, 0.9, k)), look: F(-0.1, lerp(3.75, 4.5, k) - 1.5 * (1 - w), TZ + lerp(0.1, -0.3, k)), fov: lerp(56, 36, k), tube: 1 }; });
  // 26) the nest in a lens bubble
  add('nestlook', T.c_nestlook, 'field', 'day', (u) => ({ pos: F(NEST.x + 1.0, 0.9, NEST.z + 3.6 - 0.4 * u), look: F(NEST.x, 0.5, NEST.z), fov: 40, lens: 0.64 }));
  // 27) the tree from our side: the spyglass out of the slot, the glass flashes
  add('flash', T.c_flash, 'field', 'day', (u) => ({ pos: F(2.4, 3.4, TZ - 3.8 + 0.3 * u), look: F(0.1, 4.2, TZ - 0.5), fov: 48 }));
  // 28) a whip to the nest: the muzzle flash
  add('nest3', T.c_nest3, 'field', 'day', (u, t) => { const k = easeOut(smooth(T.c_nest3, T.c_nest3 + 0.25, t)); return { pos: F(NEST.x + lerp(-5, -1.6, k), 0.9, NEST.z + lerp(6, 3.2, k)), look: F(NEST.x, 0.5, NEST.z), fov: 42 }; });
  // 29) low under the slot: the bullet comes through
  add('shot', T.c_shot, 'field', 'day', (u, t) => ({ pos: F(1.7, 3.0, TZ - 2.4 + 0.25 * u), look: F(0.05, 4.55, TZ - 0.6), fov: 46 }));
  // 30) cut away: the bullet rattles round the tube, sparks; he dances
  add('rattle', T.c_rattle, 'field', 'day', (u) => ({ pos: F(4.1, 3.55, TZ + 0.9), look: F(-0.1, 3.65, TZ), fov: 52, tube: 1 }));
  // 31) inside, close: the wire mesh over the slot
  add('mesh', T.c_mesh, 'field', 'day', (u) => ({ pos: F(2.7, 4.75, TZ + 0.7), look: F(-0.05, 4.45, TZ - 0.45), fov: 46, tube: 1 }));
  // 32) outside, close: the mesh painted to match
  add('meshout', T.c_meshout, 'field', 'day', (u) => ({ pos: F(0.7 - 0.1 * u, 4.65, TZ - 2.4 + 0.2 * u), look: F(0, 4.5, TZ - 0.6), fov: 36 }));
  // 33) cut away again: he looks out, pleased
  add('seeout', T.c_seeout, 'field', 'day', (u, t) => { const w = easeOut(smooth(T.c_seeout, T.c_seeout + 0.3, t)); return { pos: F(3.9 - 2 * (1 - w), 3.9, TZ + 1.0), look: F(-0.1, 3.85, TZ), fov: 52, tube: 1 }; });
  // 34) through the sniper's scope: nobody in; the scope closes
  add('scope3', T.c_scope3, 'field', 'day', (u, t) => ({ pos: W.scopeEye(), look: F(0.2, 4.2, TZ), fov: 6.5, scope: 1 - smooth(64.45, 64.8, t) }));
  // 35) through our spyglass: their gun, their soup, their dead tree, its slot, an eye
  add('glass', T.c_glass, 'field', 'day', (u, t) => {
    const o = W.glassEye(); let lk, fov;
    if (t < T.soup - 0.1) { lk = F(GUN.x, 0.9, GUN.z); fov = 7.5; }
    else if (t < T.deadTree2 - 0.25) { lk = F(NEST.x + 1.5, 0.6, NEST.z + 0.9); fov = 6; }
    else { const k = ease(T.deadTree2 - 0.25, T.deadTree2 + 0.25, t), z = ease(T.slot4 - 0.3, T.slot4 + 0.25, t);
      lk = F(ETR.x, lerp(3.4, 4.55, z), ETR.z + lerp(0, TR_R, z)); fov = lerp(lerp(7.5, 13, k), 1.3, z); }
    return { pos: o, look: lk, fov, glass: 1 }; });
  // 36) both trees, wide; a whip to ours; a whip to theirs
  add('both', T.c_both, 'field', 'day', (u) => ({ pos: F(14 + 0.4 * u, 5, 2), look: F(-2.0, 3.2, -20), fov: 34, tube: 1, etube: 1 }));
  add('ours', T.c_ours, 'field', 'day', (u, t) => { const w = easeOut(smooth(T.c_ours, T.c_ours + 0.25, t)); return { pos: F(3.8, 3.6, TZ + 1.0 + 0.9 * (1 - w)), look: F(-0.1, 3.6, TZ + 0.9 * (1 - w)), fov: 52, tube: 1 }; });
  add('theirs', T.c_theirs, 'field', 'day', (u, t) => { const w = easeOut(smooth(T.c_theirs, T.c_theirs + 0.3, t)); return { pos: F(ETR.x + 3.9, 3.6, ETR.z - 1.0 - 0.9 * (1 - w)), look: F(ETR.x - 0.1, 3.6, ETR.z - 0.9 * (1 - w)), fov: 52, etube: 1 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
  void tc; void en; void scoutHead;
}

// ---------------------------------------------------------------- the scout, as a function of t
function poseScout(t, shot) {
  const c = W.sc; rs(c); c.root.visible = true; W.helmOn.visible = true;
  const hold = W.hold; for (const k in hold) hold[k].visible = false;
  const PI = Math.PI;
  const atHand = (obj, sd, dir, up = v3(0, 1, 0)) => { obj.visible = true; const h = handOf(c, sd); obj.position.copy(h); obj.up.copy(up); obj.lookAt(h.clone().add(dir)); return h; };
  const R = c.rightSide, Lf = c.leftSide;
  // ---- 0-3.86: peeking over the parapet, the helmet shot off, ducking, peeking again
  if (t < T.c_trench1) {
    const duck = smooth(0.75, 1.0, t) * (1 - smooth(1.25, 1.6, t)) + smooth(3.42, 3.62, t) * 0.5;
    place(c, F(0, TRENCH.step - 0.42 * duck, -0.55), PI);
    const e = W.eyeP(c), f = fwd(PI);
    const bino = smooth(0.0, 0.05, t) * (1 - smooth(0.25, 0.4, t)) + smooth(1.45, 1.75, t) * (1 - smooth(3.27, 3.4, t));
    for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1; const tgt = lp3(e.clone().add(M(side * 0.22, -0.55, 0.12)), e.clone().add(f.clone().multiplyScalar(0.12 * S)).add(rgt(PI).multiplyScalar(side * 0.05 * S)).add(M(0, -0.03, 0)), bino); arm(c, sd, tgt, v3(side * 0.6, -1, 0)); }
    if (bino > 0.5) { const b = hold.bino; b.visible = true; b.position.copy(e.clone().add(f.clone().multiplyScalar(0.13 * S)).add(M(0, -0.02, 0))); b.lookAt(b.position.clone().add(f)); }
    W.helmOn.visible = !(t > 0.18 && t < 1.25) && !(t > T.helmetHit);
    const gape = (t > 0.18 && t < 1.2) || t > T.helmetHit;
    face(c, gape ? 'shocked' : bino > 0.5 ? 'focused' : 'neutral', t, 0.2, { noBlink: gape });
    c.neck.rotation.x = gape ? -0.12 : 0;
    return;
  }
  // ---- trench1: sitting with the helmet, up on the step with binoculars, ducking
  if (t < T.c_trench2) {
    const up = smooth(4.45, 4.95, t), duck = smooth(5.98, 6.15, t);
    if (up < 0.02) { sitPose(c, F(BENCH.x, BENCH.y, BENCH.z), PI, TRENCH.floor);
      const hp = F(BENCH.x, BENCH.y + qn('hpy', 0.4), BENCH.z - qn('hpz', 0.62)); hold.helmA.visible = true; hold.helmA.position.copy(hp); hold.helmA.rotation.set(qn('hrx', -1.2), 0.3, 0.2);
      const hw = qn('hpw', 0.24); arm(c, 0, hp.clone().add(M(-hw, 0.02, 0.06)), v3(0, -1, 0.3)); arm(c, 1, hp.clone().add(M(hw, 0.02, 0.06)), v3(0, -1, 0.3)); W.helmOn.visible = false;
      c.neck.rotation.x = 0.45; face(c, 'sad', t, 0.3); return; }
    const x = lerp(BENCH.x - 0.6, 0.6, smooth(4.5, 5.0, t)), y = lerp(TRENCH.floor, TRENCH.step, smooth(4.75, 5.05, t)) - 0.5 * duck;
    place(c, F(x, y, lerp(0.1, -0.5, smooth(4.6, 5.0, t))), PI);
    if (t < 5.05) { const p = walkLegs(c, t, 9, 0.5); swingArms(c, p, 0.4); }
    const e = W.eyeP(c), f = fwd(PI), b = smooth(5.1, 5.35, t) * (1 - duck);
    for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1; if (b > 0.01) arm(c, sd, lp3(e.clone().add(M(side * 0.22, -0.55, 0.1)), e.clone().add(f.clone().multiplyScalar(0.12 * S)).add(rgt(PI).multiplyScalar(side * 0.05 * S)), b), v3(side * 0.6, -1, 0));
      if (duck > 0.01) arm(c, sd, e.clone().add(M(side * 0.14, 0.12, -0.05)), v3(side, 0, 0.5), duck); }
    if (b > 0.5) { hold.bino.visible = true; hold.bino.position.copy(e.clone().add(f.clone().multiplyScalar(0.13 * S))); hold.bino.lookAt(hold.bino.position.clone().add(f)); }
    face(c, duck > 0.3 ? 'scared' : b > 0.5 ? 'focused' : 'neutral', t, 0.5); return;
  }
  // ---- trench2: walking along the trench to the mirror
  if (t < T.c_mirror) {
    const k = smooth(T.c_trench2, 7.15, t); place(c, F(lerp(0.4, -1.9, k), TRENCH.floor, 0.05), -PI / 2); const p = walkLegs(c, t); swingArms(c, p, 0.45); face(c, 'neutral', t); return;
  }
  // ---- mirror .. lunch on a stick
  if (t < T.c_field1) {
    const sat = smooth(10.12, 10.36, t);
    if (sat > 0.5) { sitPose(c, F(-2.0, -1.55, 0.5), PI, TRENCH.floor); c.neck.rotation.x = 0.5; face(c, 'sad', t); return; }
    place(c, F(-2.25, TRENCH.floor, -0.25), PI + 0.35);
    const items = [['mirror', T.c_mirror, T.mirror2 + 0.4], ['glove', T.mirror2 + 0.4, T.glove + 0.55], ['pan', T.glove + 0.55, T.pan + 0.5], ['lunch', T.pan + 0.5, 10.12]];
    const it = items.find(([, a, b]) => t >= a && t < b) || items[3];
    const [kind, a] = it, hitT = { mirror: T.mirrorHit, glove: T.gloveHit, pan: T.panHit, lunch: T.lunchHit }[kind];
    const lift = ease(a, a + 0.35, t), recoil = t > hitT ? Math.exp(-(t - hitT) * 9) * Math.sin((t - hitT) * 40) : 0;
    const st = hold[kind]; st.visible = true;
    const base = F(-2.55, lerp(-1.9, -0.95, lift) + 0.03 * recoil, -0.62);
    st.position.copy(base); st.rotation.set(0.05 + 0.08 * recoil, 0, 0.06);
    const grip1 = base.clone().add(M(0, 0.55, 0)), grip2 = base.clone().add(M(0, 0.95, 0));
    arm(c, R, grip1, v3(0.2, -1, 0.5)); arm(c, Lf, grip2, v3(-0.2, -1, 0.5));
    // the hit thing: the mirror shatters, the glove flies off, the pan rings, the lunch goes
    const gone = t > hitT; if (st.top) { st.top.visible = !(gone && kind !== 'pan'); }
    c.neck.rotation.x = -0.5; face(c, gone && t < hitT + 0.35 ? 'shocked' : 'focused', t, 0.4);
    return;
  }
  // ---- field1/treeup: not in shot
  if (t < T.c_sunrise) { c.root.visible = false; return; }
  // ---- sunrise: sat on the tree top with a notebook
  if (t < T.c_bench) {
    const top = F(0, W.tree.H - 0.42, TZ); sitPose(c, top, 0, W.tree.H - 0.95);
    const flinch = t > T.sunShot ? Math.exp(-(t - T.sunShot) * 6) : 0; c.torso.rotation.z = 0.3 * flinch;
    const nb = top.clone().add(M(0, 0.45, 0.38)); hold.note.visible = true; hold.note.position.copy(nb); hold.note.rotation.set(-0.9, 0, 0);
    arm(c, Lf, nb.clone().add(M(0.08, 0, 0)), v3(0, -1, 0.3)); const wri = Math.sin(t * 14) * 0.02; arm(c, R, nb.clone().add(M(-0.05 + wri, 0.05, 0.02)), v3(0, -1, 0.3));
    c.neck.rotation.x = t > 14.3 && t < T.sunShot ? 0.0 : 0.38; face(c, t > T.sunShot ? 'shocked' : t > 14.3 ? 'nervous' : 'happy', t, 0.2); return;
  }
  // ---- bench: "don't climb the tree", wagging a finger; then the pencil to measure
  if (t < T.c_nightup) {
    if (t < T.c_pov) { sitPose(c, F(BENCH.x, BENCH.y, BENCH.z), PI, TRENCH.floor); const wag = smooth(16.0, 16.2, t); arm(c, R, W.eyeP(c).clone().add(M(0.25, -0.05, -0.3)), v3(0.4, -1, 0), wag); c.elbow[R].rotation.z = 0.25 * Math.sin(t * 18) * wag; face(c, t > 16.0 ? 'smug' : 'neutral', t); return; }
    place(c, F(1.6, TRENCH.step, -0.5), PI);
    const e = W.eyeP(c), f = fwd(PI); const h = e.clone().add(f.clone().multiplyScalar(0.62 * S)).add(M(-0.08, -0.06, 0)); arm(c, R, h, v3(0.5, -1, 0)); arm(c, Lf, W.hipsP(c).clone().add(M(-0.25, 0.25, -0.15)), v3(-1, -1, 0));
    hold.pencil.visible = true; hold.pencil.position.copy(handOf(c, R)).add(M(0, -0.04, 0)); hold.pencil.rotation.set(0, 0, 0); face(c, 'focused', t); c.root.rotation.y = PI + 0.05; return;
  }
  // ---- nightup: not in shot; measure: crawl in, measure, knot, arms out
  if (t < T.c_measure) { c.root.visible = false; return; }
  if (t < T.c_plan) {
    if (t < T.measure) { const k = smooth(T.c_measure, T.measure, t); const yw = -PI / 2 - 0.6, p0 = F(lerp(2.2, 0.85, k), 0, TZ + lerp(2.4, 1.3, k)); place(c, p0, yw); const pw = walkLegs(c, t, 8, 0.4); c.hips.position.y -= 0.12 * S; c.torso.rotation.x = 0.55; const f0 = fwd(yw), s0 = rgt(yw); void pw;
      for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1, sw = 0.12 * Math.sin(t * 9 + sd * PI); const h = p0.clone().add(f0.clone().multiplyScalar((0.45 + sw) * S)).add(s0.clone().multiplyScalar(side * 0.22 * S)); h.y = M(0, 0.75, 0).y; arm(c, sd, h, v3(0, -1, 0)); }
      c.neck.rotation.x = -0.45; face(c, 'focused', t); return; }
    if (t < T.knot - 0.05) { kneelPose(c, F(0.55, 0, TZ + 1.25), PI - 0.25, 0, { lean: 0.45 }); const sp = 0.25 + 0.08 * Math.sin(t * 3);
      arm(c, R, F(0.55 - sp, 0.32, TZ + 0.78), v3(0.3, -1, 0.3)); arm(c, Lf, F(0.55 + sp * 0.5, 0.3, TZ + 0.8), v3(-0.3, -1, 0.3)); face(c, 'focused', t); return; }
    if (t < T.burn - 0.1) { place(c, F(0.5, 0, TZ + 1.15), -2.15); arm(c, R, W.real.parts.knot.getWorldPosition(v3()).add(M(0.05, 0, 0.12)), v3(0.4, -1, 0.3)); arm(c, Lf, F(0.6, 1.0, TZ + 0.85), v3(-0.4, -1, 0.2)); c.neck.rotation.x = 0.2; face(c, 'focused', t); return; }
    // arms out along the trunk: measuring the burn; a flare: he freezes like a tree
    place(c, F(0.1, 0, TZ + 1.05), PI); const sp = smooth(T.burn - 0.1, T.burn + 0.25, t);
    for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1; arm(c, sd, W.eyeP(c).clone().add(M(-side * lerp(0.3, 0.95, sp), lerp(-0.6, -0.2, sp), -0.15)), v3(0, -1, 0.3)); }
    face(c, t > T.flare ? 'terrified' : 'focused', t, 0.3, { noBlink: t > T.flare }); return;
  }
  // ---- plan: no one; shop: roll, shoulders, bolt (lying in it), wrap, paint
  if (t < T.c_shop) { c.root.visible = false; return; }
  if (t < T.c_upright) {
    if (t < T.bolt - 0.1) {
      const k = smooth(T.c_shop + 0.1, T.steel + 0.3, t), wk = smooth(T.steel + 0.3, T.shoulders - 0.2, t);
      place(c, Sh(lerp(1.5, 1.05, wk), 0, lerp(-0.2, 0.75, wk)), lerp(-PI / 2, PI * 0.9, wk));
      if (wk > 0 && wk < 1) { const p = walkLegs(c, t); swingArms(c, p, 0.4); }
      if (k < 1) { arm(c, R, Sh(1.0, 1.0 + 0.1 * k, 0.3), v3(0, -1, 0.3)); arm(c, Lf, Sh(1.0, 1.2 + 0.1 * k, -0.3), v3(0, -1, 0.3)); }
      if (t > T.shoulders - 0.3) { for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1; arm(c, sd, W.eyeP(c).clone().add(M(-side * 0.55, -0.35, -0.2)), v3(0, -1, 0)); } }
      face(c, t > T.shoulders - 0.3 ? 'happy' : 'focused', t); return;
    }
    if (t < T.wrap - 0.05) {   // lying on his front, head and arms inside the tube, a spanner
      place(c, Sh(-0.3, 0.72, 0.05), PI / 2, { pitch: PI / 2 - 0.05 }); c.neck.rotation.x = -0.5;
      const bang = Math.sin(t * 16) * 0.05; arm(c, R, Sh(-1.25 + bang, 1.25, -0.25), v3(0, 0, -1)); arm(c, Lf, Sh(-1.2, 1.2, 0.2), v3(0, 0, -1)); face(c, 'focused', t); return;
    }
    // wrapping then painting: he walks along the tube with the brush
    const k = smooth(T.wrap, T.bark + 0.3, t), x = lerp(1.7, -1.5, k);
    place(c, Sh(x, 0, 0.95), PI); { const p = walkLegs(c, t, 6, 0.35); swingArms(c, p * 0.2, 0.2); }
    const bx = Sh(x - 0.1, 0.95 + 0.25 * Math.sin(t * 9), 0.62); arm(c, R, bx, v3(0.3, -1, 0.5)); arm(c, Lf, Sh(x + 0.25, 0.85, 0.65), v3(-0.3, -1, 0.5));
    hold.brush.visible = t > T.painted - 0.2; hold.brush.position.copy(handOf(c, R)); hold.brush.rotation.set(-1.2, 0, 0); face(c, 'happy', t); return;
  }
  // ---- upright: proud beside the copy
  if (t < T.c_nest2) { place(c, Sh(-3.8, 0, -0.6), PI + 0.5); for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1; arm(c, sd, W.hipsP(c).clone().add(rgt(PI + 0.5).multiplyScalar(side * 0.26 * S)).add(M(0, 0.05, 0)), v3(side, 0, 0)); } c.neck.rotation.x = -0.4; face(c, 'smug', t); return; }
  if (t < T.c_saw) { c.root.visible = false; return; }
  // ---- saw: sawing at the base, the blast, the swap
  if (t < T.c_scope2) {
    if (t < T.pull) { kneelPose(c, F(0.75, 0, TZ + 1.0), PI - 0.6, 0, { one: true, lean: 0.35 }); const s = Math.sin((t - 33.5) * 11) * 0.22 * smooth(33.5, 33.7, t) * (1 - smooth(T.fall - 0.1, T.fall, t));
      const h1 = F(0.25 + s, 0.38, TZ + 0.85), h2 = h1.clone().add(M(0.12, 0.02, 0.05)); arm(c, R, h1, v3(0.3, -1, 0.4)); arm(c, Lf, h2, v3(-0.3, -1, 0.4));
      hold.saw.visible = true; hold.saw.position.copy(handOf(c, R)); hold.saw.rotation.set(0, PI + 0.6, 0); face(c, t > 35.85 && t < 36.4 ? 'nervous' : 'focused', t); return; }
    // guide the copy down into the hole
    place(c, F(1.25, 0, TZ + 0.6), -PI / 2 - 0.3); const cy = W.copyY(t);
    arm(c, R, F(0.82, Math.max(1.6, cy + 1.6), TZ + 0.35), v3(0, -1, 0.5)); arm(c, Lf, F(0.82, Math.max(1.4, cy + 1.4), TZ + 0.65), v3(0, -1, 0.5)); face(c, 'focused', t); return;
  }
  if (t < T.c_walk) { c.root.visible = false; return; }
  // ---- walk: over the top, the heel shot, back down on the bench, picks up the shovel
  if (t < T.c_dig) {
    const up = smooth(43.25, 44.3, t), back = smooth(T.heelHit, T.heelHit + 0.45, t);
    if (back < 0.98) {
      const y = lerp(TRENCH.step, 0.1, up) - lerp(0, 0.9, back), z = lerp(-0.55, -1.35, up) + 1.0 * back;
      place(c, F(0.6, y, z), PI, { pitch: -0.25 * back }); const p = walkLegs(c, t, 8, 0.6 * up); swingArms(c, p, 0.5);
      if (back > 0) { arm(c, R, W.eyeP(c).clone().add(M(0.3, 0.4, 0.2)), v3(1, 0, 0)); arm(c, Lf, W.eyeP(c).clone().add(M(-0.3, 0.4, 0.2)), v3(-1, 0, 0)); }
      face(c, back > 0 ? 'terrified' : 'focused', t, 0.3, { noBlink: back > 0 }); return; }
    sitPose(c, F(0.9, -1.5, 0.5), PI, TRENCH.floor);
    if (t < T.dig - 0.3) { const foot = F(0.75, -1.25, -0.0); leg(c, R, foot, v3(0, 0, -1)); arm(c, R, foot.clone().add(M(0.05, 0.12, 0)), v3(0, -1, 0)); arm(c, Lf, foot.clone().add(M(-0.08, 0.1, 0)), v3(0, -1, 0)); c.neck.rotation.x = 0.6; face(c, 'shocked', t); return; }
    const k = smooth(T.dig - 0.3, T.dig, t); arm(c, R, F(1.4, lerp(-1.6, -0.9, k), 0.0), v3(0, -1, 0)); hold.shovel.visible = true; hold.shovel.position.copy(handOf(c, R)); hold.shovel.rotation.set(0, 0, 0.1); face(c, 'smug', t); return;
  }
  // ---- dig: crawling along the tunnel with the shovel
  if (t < T.c_hall) {
    const p = W.digP(t); kneelPose(c, p.clone().add(M(0, 0, 0.55)), PI, -2.3, { lean: 0.9, hipH: 0.55 });
    const s = Math.sin(t * 9); const h = p.clone().add(M(0.1, -2.0 + 0.25 + 0.1 * s, -0.1 - 0.15 * s)); h.y = M(0, -2.3 + 0.35 + 0.12 * s, 0).y;
    arm(c, R, h, v3(0.3, -1, 0.3)); arm(c, Lf, h.clone().add(M(-0.12, 0.15, 0.2)), v3(-0.3, -1, 0.3));
    hold.shovel.visible = true; hold.shovel.position.copy(handOf(c, R)); hold.shovel.rotation.set(-PI / 2 + 0.3 + 0.3 * s, 0, 0);
    if (t > T.roots) { arm(c, R, F(0, -1.35, TZ + 0.1), v3(0, 0, 1)); hold.shovel.visible = false; }
    face(c, 'focused', t); return;
  }
  // ---- hall: standing under the tree in the tunnel, at the bottom hatch
  if (t < T.c_climb) { place(c, F(0, -2.3, TZ + 0.55), PI); for (const sd of [0, 1]) { const side = sd === Lf ? -1 : 1; arm(c, sd, F(side * 0.2, -1.4, TZ + 0.2), v3(side, 0, 1)); } c.neck.rotation.x = -0.6; face(c, 'happy', t); return; }
  // ---- climb, slot, spyglass (inside the tube: x-ray from +x)
  if (t < T.c_nestlook || (t >= T.c_flash && t < T.c_nest3) || (t >= T.c_rattle && t < T.c_scope3) || t >= T.c_both) {
    return poseInTube(c, t, W.tree, false);
  }
  c.root.visible = shot === 'shot' || shot === 'meshout';
  if (c.root.visible) poseInTube(c, t, W.tree, false);
}
// inside a fake tree: climbing (50-50.9), then standing on a rung with an eye at the slot
function poseInTube(c, t, tree, enemy) {
  const PI = Math.PI, base = tree.root.position, rung = tree.parts.slotY - c.eyeH;
  const R = c.rightSide, Lf = c.leftSide;
  const climb = enemy ? 1 : smooth(T.c_climb + 0.05, T.slot1 - 0.3, t);
  const footY = lerp(-0.6, rung, climb), z = base.z / S, x = base.x / S;
  const yaw = enemy ? 0 : PI;                  // ours looks toward -z (the enemy), theirs toward +z
  place(c, M(x + 0.12, footY, z + (enemy ? -0.12 : 0.12)), yaw);
  if (climb < 1) {   // climbing: hands on rungs, alternating
    const ph = t * 9, lx = x + tree.parts.ladderX;
    arm(c, R, M(lx + 0.05, footY + 1.75 + 0.17 * Math.sin(ph), z + 0.12), v3(1, -0.3, 0)); arm(c, Lf, M(lx + 0.05, footY + 1.75 - 0.17 * Math.sin(ph), z - 0.12), v3(1, -0.3, 0));
    c.root.rotation.y = -PI / 2; c.neck.rotation.x = -0.4; face(c, 'focused', t); return;
  }
  const W2 = W.hold; const g = enemy ? W2.eGlass : W2.glass;
  const slotP = tree.parts.slot.getWorldPosition(v3());
  const e = W.eyeP(c);
  // the slot hatch / spyglass
  const raise = enemy ? 1 : smooth(T.spyglass - 0.35, T.spyglass + 0.1, t);
  const dodge = !enemy && t > T.bounces[0] - 0.1 && t < T.c_mesh ? 1 : 0;
  if (dodge) {   // the bee in a jar: duck, twist, hop as the bullet goes round
    const ph = (t - T.bounces[0]) * 12; c.torso.rotation.z = 0.35 * Math.sin(ph); c.torso.rotation.x = 0.3 + 0.2 * Math.sin(ph * 1.3); c.hips.position.y += 0.25 * Math.abs(Math.sin(ph * 0.8));
    arm(c, R, e.clone().add(M(0.15, 0.15, -0.05)), v3(1, 0, 0)); arm(c, Lf, e.clone().add(M(-0.15, 0.15, -0.05)), v3(-1, 0, 0)); face(c, 'terrified', t, 0.2, { noBlink: true }); return;
  }
  const meshing = !enemy && t >= T.c_mesh && t < T.c_meshout + 0.3;
  if (meshing) { const k = smooth(T.c_mesh, T.meshOn, t);
    arm(c, R, lp3(e.clone().add(M(0.35, -0.35, -0.1)), slotP.clone().add(M(0.18, 0, 0.12)), k), v3(1, -0.3, 0)); arm(c, Lf, lp3(e.clone().add(M(-0.25, -0.35, -0.1)), slotP.clone().add(M(-0.18, 0, 0.12)), k), v3(-1, -0.3, 0));
    face(c, 'focused', t); return; }
  if (raise > 0.01) {
    const dir = v3(0, 0, enemy ? 1 : -1);
    const ep = slotP.clone().add(dir.clone().multiplyScalar((t > T.meshOn && !enemy ? -0.5 : -0.28) * S));
    g.visible = true; g.position.copy(lp3(e.clone().add(M(0.3, -0.5, 0)), ep, raise)); g.lookAt(g.position.clone().add(dir));
    arm(c, R, g.position.clone().add(dir.clone().multiplyScalar(0.1 * S)).add(M(0, -0.03, 0)), v3(1, -1, 0)); arm(c, Lf, g.position.clone().add(dir.clone().multiplyScalar(0.28 * S)).add(M(0, -0.03, 0)), v3(-1, -1, 0));
  } else { arm(c, R, slotP.clone().add(M(0.1, -0.05, 0.1)), v3(1, -1, 0)); }
  const ex = !enemy && t > T.glint - 0.05 && t < T.c_rattle;
  face(c, enemy ? 'smug' : ex ? 'nervous' : t > T.c_seeout ? 'happy' : 'focused', t, 0.4);
}
// the enemy: in his own tree (the end), and only there
function poseEnemy(t) {
  const c = W.en; rs(c);
  const show = t >= T.c_both || (t >= T.slot4 - 0.3 && t < T.c_both);
  c.root.visible = show; W.hold.eGlass.visible = false; if (!show) return;
  poseInTube(c, t, W.etree, true);
  if (t >= T.c_theirs + 0.6) { const k = smooth(T.c_theirs + 0.6, T.c_theirs + 0.9, t); arm(c, c.rightSide, W.eyeP(c).clone().add(M(-0.12, 0.12, 0.1)), v3(1, 0, 0), k); }
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  // sky: the mornings in the scope (pink, blue, grey-blue, pink) and the night
  let env = ENVS[s0.env];
  if (sh.name === 'scope1') { const d = Math.floor((t - T.c_scope1) / 0.62) % 4; env = [DAWNE, BASE, { ...BASE, ...P({ top: '#6a8ac0', horizon: '#c8d4e4', haze: '#c8d4e4' }) }, DAWNE][d]; }
  if (sh.name === 'saw' && t > T.cannon - 0.05 && t < T.blast + 0.45) { const f = Math.exp(-(t - T.cannon) * 5); env = { ...NIGHTE, ...P({ top: '#3a2a6e', horizon: '#ff9a5a', haze: '#c87a6a', sunColor: '#ffb070' }), sunI: 1.3 + 3 * f, exposure: NIGHTE.exposure * (1 + 0.6 * f) }; }
  applyEnv(ctx, { ...env }); ctx.sky.visible = true; ctx.sky.mesh.visible = true;
  for (const [k, gg] of Object.entries(W.sets)) gg.visible = k === W.set;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  // the trees: real until the swap, then the copy (with its ladder) in its place
  const copyIn = t >= T.lower || (t >= T.c_shop && t < T.c_saw) ? true : false;
  const realStanding = t < T.pull;
  W.tree.root.visible = W.set === 'field' && t >= T.lower;
  W.real.root.visible = W.set === 'field' && t < T.c_scope2; void realStanding;
  void copyIn;
  W.tree.root.position.copy(F(0, W.copyY(t), TZ));
  // the real tree falls (its top) at 'fall', its stump is pulled at 'pull'
  { const f = easeIn(smooth(T.fall, T.fall + 0.38, t)); W.realTop.rotation.z = 1.45 * f; W.realUpdateCut(); W.realTop.visible = true; W.realStump.visible = t < T.pull; W.realCutLine.visible = t > 33.6 && t < T.fall + 0.1; W.realCutLine.scale.x = 0.3 + 0.7 * smooth(33.6, 36.4, t); }
  // the cut-aways
  setPlane(CUT, v3(0, 0, -1), OFF); W.capC1.visible = false; W.capC2.visible = false; W.pit.visible = false; W.tunnel.visible = false;
  if (sh.cut === 'C1') { setPlane(CUT, v3(0, 0, -1), (TZ + 1.45) * S); W.capC1.visible = true; W.pit.visible = true; }
  if (sh.cut === 'C2') { setPlane(CUT, v3(-1, 0, 0), 0.6 * S); W.capC2.visible = true; W.tunnel.visible = true; const de = W.digEnd(t); W.plug.position.z = M(0, 0, de).z; W.plug.scale.z = Math.max(0.001, (de - (TZ - 0.55))) / 1; }
  setPlane(TUBE, v3(-1, 0, 0), sh.tube ? 0.02 * S : OFF); setPlane(ETUBE, v3(-1, 0, 0), sh.etube ? (ETR.x + 0.02) * S : OFF);
  W.tunnel.visible = W.tunnel.visible || (t >= T.c_dig && t < T.c_climb);
  // the slot: hatch shut until 'slot1', the mesh from meshOn, painted from 'paint'
  { const p = W.tree.parts, o = smooth(T.slot1 - 0.2, T.slot1 + 0.2, t); p.hatch.position.y = 0.16 * S * o; p.wire.visible = t > T.meshOn; p.paint(smooth(T.paint - 0.1, T.paint + 0.6, t)); W.etree.parts.hatch.position.y = 0.16 * S; }
  if (W.set === 'shop') {
    W.rollSheet(smooth(T.c_shop + 0.05, T.steel + 0.4, t)); W.shopTube.visible = t < T.c_upright; W.shopLadder.visible = t > T.bolt - 0.05;
    const wx = lerp(1.75, -1.75, smooth(T.wrap, T.painted - 0.1, t)), px = lerp(1.75, -1.75, smooth(T.painted - 0.15, T.bark + 0.5, t));
    W.wrap.visible = t > T.wrap; W.paint.visible = t > T.painted - 0.15;
    setPlane(WRAPP, v3(1, 0, 0), -(ORG.shop[0] + wx) * S); setPlane(PAINTP, v3(1, 0, 0), -(ORG.shop[0] + px) * S);
    setPlane(SHOPC, v3(0, 0, -1), t >= T.bolt - 0.1 && t < T.wrap - 0.05 ? 0.02 * S : OFF); }
  // the scout, the enemy, props
  poseScout(t, sh.name); poseEnemy(t);
  W.flyHelm.visible = false;
  { const h0 = t > 0.18 && t < 1.25 ? 0.18 : t > T.helmetHit && t < T.c_trench1 ? T.helmetHit : null;
    if (h0 !== null) { const dt = t - h0, p0 = W.eyeP(W.sc).clone().add(M(0, 0.2, 0)); W.flyHelm.visible = true; W.flyHelm.position.copy(p0.add(M(0.5 * dt, 2.6 * dt - 4.9 * dt * dt, 1.4 * dt))); W.flyHelm.rotation.set(dt * 9, dt * 4, dt * 6); } }
  // the crow: flies in at crowIn, lands on the branch at crowLand; sits there afterwards
  { const tip = W.tree.parts.branchTip(0.72), from = tip.clone().add(M(-6, 3, -4)), k = easeOut(smooth(T.crowIn, T.crowLand, t));
    const on = t >= T.crowIn && W.tree.root.visible; W.crow.visible = on; if (on) { W.crow.position.copy(lp3(from, tip, k)); W.crow.rotation.y = -2.3 + 0.3 * Math.sin(t * 1.7); }
    const etip = W.etree.parts.branchTip(0.72); W.ecrow.visible = t > T.c_theirs + 0.3; W.ecrow.position.copy(lp3(etip.clone().add(M(4, 2.5, 3)), etip, easeOut(smooth(T.c_theirs + 0.3, T.c_theirs + 0.85, t)))); W.ecrow.rotation.y = 1.0; }
  // the bullets and their flashes
  W.fx(t, sh);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50, roll: 0 }; } }
  { const hq = Q.get('dbghelm'); if (hq) { const [who, ang] = hq.split(','); const c = who === 'en' ? W.en : W.sc, hp = W.headP(c);
      const pos = ang === 'top' ? hp.clone().add(v3(0.05 * S, qn('hd', 2.0) * S, 0)) : hp.clone().add(fwd(c.root.rotation.y + (+ang) * Math.PI / 180).multiplyScalar(qn('hd', 2.0) * S)).add(v3(0, 0.25 * S, 0));
      sh = { ...sh, pos, look: hp.clone().add(v3(0, 0.1 * S, 0)), fov: 40, roll: 0 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); ctx.sky.mesh.position.copy(sh.pos); cam.fov = sh.fov || 50; cam.updateProjectionMatrix();
  // the rims (behind the subject), warm-cool, gentle
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, Math.min(12 * S, sh.pos.distanceTo(sh.look)));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 0.6) * (s0.env === 'night' ? 0.6 : 1); W.rimC.intensity = qn('rimc', 0.7); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // the sunrise disc behind the scout on the tree
  W.sunDisc.visible = sh.name === 'sunrise'; if (W.sunDisc.visible) { W.sunDisc.position.copy(F(0, 6.75, TZ - 9)); }
  // overlays: scope, spyglass, lens bubble, the blueprint
  { let ov = {};
    if (sh.scope !== undefined) { const r = sh.scope; ov = r > 0.02 ? { kind: 'scope', r: 0.44 * r, cy: 880, cross: 1 } : { kind: 'scope', r: 0.001, cy: 880 }; }
    if (sh.name === 'scope1' && t > 31.0 && t < 31.75) ov.cross = 1;
    if (sh.glass) { const sr = sh.name === 'glass' && t > T.c_both - 0.3 ? lerp(0.62, 0.16, smooth(T.c_both - 0.3, T.c_both - 0.02, t)) : 0.62; ov = { kind: 'glass', r: sr, cy: 900 }; }
    if (sh.lens) ov = { kind: 'lens', r: sh.lens, cy: 880 };
    if (sh.name === 'plan') ov = { kind: 'plan', plan: smooth(T.c_plan, T.c_shop - 0.08, t) };
    if (sh.name === 'sunrise' && t > 14.55 && t < T.sunShot + 0.05) ov = { kind: 'cross', x: 540, y: 760 };
    if (Q.get('noov')) ov = {};
    W.ov.set(ov.kind === 'cross' ? {} : ov);
    W.cross.style.opacity = ov.kind === 'cross' ? '1' : '0';
    if (ov.kind === 'cross') { const k = smooth(14.55, 14.85, t); W.cross.style.transform = `translate(${lerp(240, 0, k)}px, ${lerp(-160, 0, k)}px)`; } }
  // speed streaks on whips, focus lines on the big moments, two-tone impact frames (one frame each)
  let afx = {};
  const wd = (a, b) => t >= a && t < b;
  const F60 = 1 / 60;
  if (sh.name === 'bullet') afx = { streak: 0.7, angle: 0.08 };
  if (wd(T.c_trench1 - 0.16, T.c_trench1 + 0.12)) afx = { streak: 0.6, angle: 0 };
  if (wd(T.c_field1 - 0.05, T.c_field1 + 0.35)) afx = { streak: 0.6, angle: 0 };
  if (sh.name === 'nightup' && t > 18.15) afx = { streak: 0.6, angle: Math.PI / 2 };
  if (wd(T.c_nest2, T.c_nest2 + 0.28) || wd(T.c_nest3, T.c_nest3 + 0.22)) afx = { streak: 0.6, angle: 0.3 };
  if (sh.name === 'hall' && t > 49.55) afx = { streak: 0.6, angle: Math.PI / 2 };
  if (wd(T.c_climb, T.c_climb + 0.25) || wd(T.c_seeout, T.c_seeout + 0.25) || wd(T.c_ours, T.c_ours + 0.22) || wd(T.c_theirs, T.c_theirs + 0.28)) afx = { streak: 0.6, angle: 0 };
  if (sh.name === 'shot' && t > T.slotHit - 0.35 && t < T.slotHit) afx = { focus: 0.5, cx: 0.5, cy: 0.42 };
  if (sh.name === 'glass' && t > T.eye - 0.05 && t < T.c_both - 0.3) afx = { focus: 0.45, cx: 0.5, cy: 0.47 };
  if (wd(T.helmetHit, T.helmetHit + F60)) afx = { impact: 1, cx: 0.5, cy: 0.4 };
  if (wd(T.slotHit, T.slotHit + F60)) afx = { impact: 2, cx: 0.5, cy: 0.42 };
  W.fxA.set(t, afx);
  // colour vs mono: "one dead tree" (the tree alone in colour), "an eye looking at you"
  { let cm = {};
    if (sh.name === 'field1' && t > T.deadTree - 0.05) cm = { mono: 1, contrast: 1.2, only: [W.real.root] };
    if (sh.name === 'treeup' && t < T.c_treeup + 0.25) cm = { mono: 1 - smooth(T.c_treeup, T.c_treeup + 0.25, t), contrast: 1.2, only: [W.real.root] };
    if (sh.name === 'glass' && t > T.eye - 0.05 && t < T.c_both - 0.3) cm = { mono: 1, contrast: 1.25, only: [W.en.root, W.hold.eGlass] };
    W.cm.set(cm); }
  // the kit's optical pass: the cannon's shockwave
  { const ip = W.impact; K.resetImpactPostUniforms(ip);
    if (sh.name === 'saw' && t > T.cannon - 0.02 && t < T.cannon + 0.7) { const k = (t - T.cannon) / 0.7; ip.uniforms.uShockwaveProgress.value = k; ip.uniforms.uShockwaveStrength.value = 0.5 * (1 - k); K.setImpactTargetWorldPos(ip, F(-14, 3, TZ - 30), ctx.camera); }
    if (sh.name === 'glass' && t > 65.2 && t < 65.7) { const k = (t - 65.2) / 0.5; ip.uniforms.uShockwaveProgress.value = k; ip.uniforms.uShockwaveStrength.value = 0.25 * (1 - k); K.setImpactTargetWorldPos(ip, F(GUN.x, 1.0, GUN.z + 1.8), ctx.camera); } }
  const flashK = sh.name === 'saw' && t > T.cannon - 0.02 && t < T.blast + 0.3 ? 0.35 * Math.exp(-(t - T.cannon) * 6) : 0;
  frame(ctx, t, sh, { steady: true, shake: sh.name === 'saw' && t > T.cannon && t < T.blast + 0.5 ? 0.6 : 0, shadowSpan: W.set === 'field' && ['both', 'hall'].includes(sh.name) ? 40 : 16, captionsOff: T.end - 0.02, flash: flashK, flashColor: '#ffb070' });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AV.scout] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.05; camera.updateProjectionMatrix();
  ctx.renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1330px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'shocked', 'scared', 'terrified', 'nervous', 'focused', 'happy', 'sad', 'smug', 'blink']);
  await loadPF(['grass-tuft-62e90c', 'sandbag-wall-section-7075ee', 'crow-base', 'wildflower-68d3a1', 'towed-field-howitzer-bb9a08', 'shovel-997c4d']);
  W.eggs = {}; for (const f of ['llamacorn.jpg', 'roblox_song.jpg']) { const t2 = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${f}`); t2.colorSpace = THREE.SRGBColorSpace; W.eggs[f] = t2; }
  U.skinGlow = 0.1;
  // ---- the scout (horizon blue) and the enemy (charcoal, a red bandana)
  const mk = (tint, skin) => { const c = makeCharacter({ avatar: AV.scout, alti: true, skin, caustic: false, scale: 1 }); c.alti = true; scene.add(c.root);
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const nm = (o.name + (o.parent?.name || '') + (o.material?.name || '')).toLowerCase();
      if (!/head|hand/.test(nm) && o.material && o.material.map) { o.material = o.material.clone(); o.material.color.set(tint).multiplyScalar(qn('tintk', 2.2)); } } });
    jointify(c); return c; };
  W.sc = mk('#86aeea', '#f0c8a0'); W.en = mk('#5a5a62', '#e8bc94');
  for (const c of [W.sc, W.en]) {
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
    c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;   // the character's own left arm sits at +x (it faces +z)
    const bb = new THREE.Box3().setFromObject(c.root); c.heightM = (bb.max.y - bb.min.y) / S;
    const hb = new THREE.Box3().setFromObject(c.head); c.headTopL = c.neck.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2));
    c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()).add(v3(0, 0.05 * S, 0)));
    c.seatDrop = qn('seat', 0.08); c.ankleH = 0.08;
    console.warn(`char h ${c.heightM.toFixed(2)} m hipY ${(c.hipY / S).toFixed(2)} m J ${JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([k, x]) => [k, +(x / S).toFixed(2)])))} left ${c.leftSide}`);
  }
  W.eyeP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()).add(fwd(c.root.rotation.y).multiplyScalar(0.12 * S)); };
  for (const c of [W.sc, W.en]) { rs(c); c.root.position.set(0, 0, 0); c.eyeH = W.eyeP(c).y / S; }
  W.headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); };
  W.hipsP = (c) => { c.root.updateMatrixWorld(true); return c.hips.getWorldPosition(v3()); };
  // helmets: the scout's on his head (horizon blue, Adrian), a flying one; the enemy's (black, no crest) + his red bandana
  // fit the helmet to the head's own vertices (the head + its hair, in neck space): the dome (an ellipsoid on the brim plane) must hold
  // every vertex above the brim with a margin, so nothing of the head pokes through (the user: "the helmet is meshed into his head")
  const fitHelm = (c) => {
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const P = [], v = v3();
    c.root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const bx = new THREE.Box3().setFromObject(o);
      const cy = c.neck.worldToLocal(bx.getCenter(v3())); if (c.neck.worldToLocal(bx.max.clone()).y < c.headTopL.y - 0.5 * S || Math.abs(cy.x) > 0.25 * S) return;
      const pa = o.geometry.attributes.position, sk = o.isSkinnedMesh;
      for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); if (sk) o.applyBoneTransform(k, v); P.push(c.neck.worldToLocal(o.localToWorld(v.clone()))); } });
    const top = Math.max(...P.map((p) => p.y)), yb = top - qn('helmd', 0.15) * S, up = P.filter((p) => p.y > yb);
    const bb = new THREE.Box3().setFromPoints(up), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    const hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, hy = top - yb;
    let k = 0; for (const p of up) k = Math.max(k, Math.hypot((p.x - cx) / hx, (p.y - yb) / hy, (p.z - cz) / hz));
    const m = k * qn('helmm', 1.05) + 0.03;                       // a margin + the shell
    const sc = v3(hx * m / (0.15 * S), hy * m / (0.123 * S), hz * m / (0.168 * S));
    console.warn(`helmet fit: ${up.length} verts above the brim, k ${k.toFixed(3)}, dome ${[hx * m, hy * m, hz * m].map((x) => (x / S).toFixed(3))} m`);
    return { pos: v3(cx, yb, cz), sc };
  };
  const hfS = fitHelm(W.sc), hfE = fitHelm(W.en); W.helmFit = hfS;
  W.helmOn = TR.helmet('#6f8fc4'); W.sc.neck.add(W.helmOn); W.helmOn.position.copy(hfS.pos); W.helmOn.scale.copy(hfS.sc);
  W.flyHelm = TR.helmet('#6f8fc4'); W.flyHelm.scale.copy(hfS.sc).multiplyScalar(AVS); scene.add(W.flyHelm);
  { const eh = TR.helmet('#26262a', false); W.en.neck.add(eh); eh.position.copy(hfE.pos); eh.scale.copy(hfE.sc);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.27 * S, 0.29 * S, 0.17 * S, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#c8242a', roughness: 0.8, side: THREE.DoubleSide }));
    band.position.copy(W.en.eyeL).add(v3(0, -0.2 * S, 0.02 * S)); W.en.neck.add(band); band.scale.set(1, 1, 1.05); }
  // held props
  W.hold = { bino: TR.binoculars(), helmA: TR.helmet('#6f8fc4'), mirror: TR.stickWith('mirror'), glove: TR.stickWith('glove'), pan: TR.stickWith('pan'), lunch: TR.stickWith('lunch'),
    note: TR.notebook(), pencil: TR.pencil(), saw: TR.saw(), glass: TR.spyglass(), eGlass: TR.spyglass(), shovel: pf('shovel-997c4d', { s: 1 }),
    brush: (() => { const g = new THREE.Group(); TR.cylM(0.012, 0.014, 0.28, TR.std('#a06a3a'), 0, 0.14, 0, g); TR.boxM(0.07, 0.07, 0.025, TR.std('#2a1e16'), 0, 0.3, 0, g); return g; })() };
  W.hold.helmA.scale.copy(hfS.sc);
  for (const o of Object.values(W.hold)) scene.add(o);

  W.sets = {}; W.lightsBy = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(L(k, ...p)); l.target.position.copy(L(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(L(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight('#ffd2a8', 0); W.rimC = new THREE.DirectionalLight('#9ec4ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);

  // ---- materials
  const soilT = TR.soilTex(5), soilM = new THREE.MeshStandardMaterial({ map: soilT, bumpMap: soilT, bumpScale: 2.5, roughness: 0.95, color: '#ffffff', side: THREE.DoubleSide });
  const soilDark = new THREE.MeshStandardMaterial({ map: soilT, roughness: 1, color: '#8a6a58', side: THREE.DoubleSide });
  const grassT = TR.grassTex(7), grassM = new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.92, color: '#ffffff' }); grassT.repeat.set(200, 200);
  const plankT = TR.plankTex('#c98f55', 2); plankT.wrapS = plankT.wrapT = THREE.RepeatWrapping;
  const plankM = (rx, ry) => { const t2 = plankT.clone(); t2.needsUpdate = true; t2.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t2, roughness: 0.75, color: '#ffffff' }); };
  const postM = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.8 });
  const hillM = new THREE.MeshStandardMaterial({ color: '#58b83a', roughness: 0.95 });
  const hillM2 = new THREE.MeshStandardMaterial({ color: '#6cc84a', roughness: 0.95 });

  // ======================================================== the FIELD
  { const k = 'field', G = setG(k);
    // the ground, a hole for the trench
    const sh = new THREE.Shape(); sh.moveTo(-400, -400); sh.lineTo(400, -400); sh.lineTo(400, 400); sh.lineTo(-400, 400); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(TRENCH.x0, TRENCH.z0); hole.lineTo(TRENCH.x1, TRENCH.z0); hole.lineTo(TRENCH.x1, TRENCH.z1); hole.lineTo(TRENCH.x0, TRENCH.z1); hole.closePath(); sh.holes.push(hole);
    const gg = new THREE.ShapeGeometry(sh); gg.scale(S, S, S); { const uv = gg.attributes.uv, p = gg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / S / 800 + 0.5, p.getY(i) / S / 800 + 0.5); }
    const ground = new THREE.Mesh(gg, grassM); ground.rotation.x = Math.PI / 2; ground.position.y = 0; ground.receiveShadow = true; G.add(ground);
    // ShapeGeometry is in XY; rotation +PI/2 about x maps shape y -> world +z, normal -> -y... flip it so the grass faces up
    ground.scale.y = 1; ground.rotation.x = -Math.PI / 2; ground.scale.set(1, -1, 1);
    // the trench: plank walls, posts, duckboards, the fire step, the bench, sandbags on top
    const len = TRENCH.x1 - TRENCH.x0, dep = -TRENCH.floor;
    TR.boxM(len, dep, 0.06, plankM(len / 2, dep / 1.2), 0, TRENCH.floor / 2, TRENCH.z0 - 0.03, G);
    TR.boxM(len, dep, 0.06, plankM(len / 2, dep / 1.2), 0, TRENCH.floor / 2, TRENCH.z1 + 0.03, G);
    for (let x = TRENCH.x0 + 1; x < TRENCH.x1; x += 2.2) for (const z of [TRENCH.z0 + 0.06, TRENCH.z1 - 0.06]) TR.boxM(0.12, dep + 0.25, 0.1, postM, x, TRENCH.floor / 2 + 0.12, z, G);
    TR.boxM(len, 0.1, TRENCH.z1 - TRENCH.z0, soilDark, 0, TRENCH.floor - 0.05, 0, G);
    for (let x = TRENCH.x0; x < TRENCH.x1; x += 0.32) TR.boxM(0.22, 0.05, 0.9, plankM(0.3, 0.2), x, TRENCH.floor + 0.04, 0, G);
    TR.boxM(0.12, 0.05, 0.12, postM, 0, 0, 0, G).visible = false;
    for (const zz of [-0.3, 0.3]) TR.boxM(len, 0.04, 0.06, postM, 0, TRENCH.floor + 0.02, zz, G);
    TR.boxM(6.5, 0.07, 0.34, plankM(3, 0.2), 0, TRENCH.step - 0.035, TRENCH.z0 + 0.19, G);            // the fire step
    TR.boxM(6.5, TRENCH.step - TRENCH.floor, 0.3, plankM(3, 0.6), 0, (TRENCH.step + TRENCH.floor) / 2, TRENCH.z0 + 0.17, G);
    for (const bx of [BENCH.x, -2.0, 0.9]) { TR.boxM(1.3, 0.06, 0.34, plankM(0.6, 0.2), bx, BENCH.y - 0.03, BENCH.z + 0.08, G); for (const lx of [-0.55, 0.55]) TR.boxM(0.07, BENCH.y - TRENCH.floor, 0.3, postM, bx + lx, (BENCH.y + TRENCH.floor) / 2, BENCH.z + 0.08, G); }
    // trench clutter: buckets, a kettle, crates, a lantern
    const tin = TR.std('#9aa0a6', { metalness: 0.7, roughness: 0.35 });
    TR.cylM(0.13, 0.11, 0.26, tin, 2.4, TRENCH.floor + 0.13, 0.4, G); TR.cylM(0.13, 0.11, 0.26, tin, -1.2, TRENCH.floor + 0.13, 0.45, G); TR.cylM(0.09, 0.1, 0.18, TR.std('#3a3a3c', { metalness: 0.5 }), 4.0, TRENCH.floor + 0.09, -0.4, G);
    TR.boxM(0.5, 0.4, 0.4, plankM(0.4, 0.4), 5.0, TRENCH.floor + 0.2, 0.45, G); TR.boxM(0.4, 0.3, 0.35, plankM(0.3, 0.3), -3.6, TRENCH.floor + 0.15, 0.45, G);
    // the parapet and parados: Polyfork sandbag sections along the top (scaled lower)
    for (let x = TRENCH.x0 + 2; x < TRENCH.x1; x += 3.9) { pf('sandbag-wall-section-7075ee', { x: x * S, y: 0, z: (TRENCH.z0 - 0.33) * S, s: 1, parent: G }).scale.set(S, 0.42 * S, S);
      pf('sandbag-wall-section-7075ee', { x: x * S + 1.4 * S, y: 0, z: (TRENCH.z1 + 0.33) * S, s: 1, parent: G }).scale.set(S, 0.4 * S, S); }
    // the mirror stick leaning on the wall (before he takes it)
    // the field: poppies (wildflowers turned red), grass tufts, a few white and yellow ones
    { const wf = pf('wildflower-68d3a1', { s: 1 }); const mats = new Map(); wf.traverse((o) => { if (o.isMesh) mats.set(o.material.uuid, o.material); });
      const red = []; for (const m of mats.values()) { const hsl = {}; m.color.getHSL(hsl); if (hsl.s > 0.4 && (hsl.h < 0.2 || hsl.h > 0.9)) red.push(m); }
      const mk2 = (col) => { for (const m of red) m.color.set(col); };
      void mk2; const listR = [], listW = [];
      for (let i = 0; i < 5200; i++) { const x = -30 + 60 * hash(i * 1.31 + 3), z = -1.6 - 52 * hash(i * 2.17 + 5) ** 1.15; if (Math.abs(x) < 0.9 && Math.abs(z - TZ) < 0.9) continue;
        (hash(i * 7.7) < 2 ? listR : listW).push({ x: x * S, y: 0, z: z * S, ry: hash(i) * 6, s: 1.3 + 0.9 * hash(i + 8) }); }
      for (let i = 0; i < 900; i++) { const x = -30 + 60 * hash(i * 3.3 + 11), z = 1.6 + 30 * hash(i * 4.1 + 13); listR.push({ x: x * S, y: 0, z: z * S, ry: hash(i) * 6, s: 1.2 + 0.8 * hash(i + 4) }); }
      W.poppyRed = new THREE.MeshStandardMaterial({ color: '#e8281e', roughness: 0.55 });
      wf.traverse((o) => { const ca = o.geometry?.attributes?.color; if (!ca || o.geometry.userData.red) return; o.geometry.userData.red = 1; const c = new THREE.Color(), hsl = {};
        for (let i = 0; i < ca.count; i++) { c.setRGB(ca.getX(i), ca.getY(i), ca.getZ(i)); c.getHSL(hsl); if (hsl.h > 0.17 && hsl.h < 0.5) continue; if (hsl.s < 0.2) continue;
          if (hsl.h < 0.09 && hsl.l < 0.35) c.setRGB(0.05, 0.03, 0.03); else c.setHSL(0.995, 0.88, Math.min(0.5, 0.3 + 0.35 * hsl.l)); ca.setXYZ(i, c.r, c.g, c.b); } ca.needsUpdate = true; });
      const gR = pfMany('wildflower-68d3a1', listR, G); gR.traverse((o) => { if (o.isInstancedMesh) { const hsl = {}; o.material.color.getHSL(hsl); if (hsl.s > 0.4 && (hsl.h < 0.2 || hsl.h > 0.9)) o.material = W.poppyRed; } });
      if (listW.length) pfMany('wildflower-68d3a1', listW, G); }
    { const list = []; for (let i = 0; i < 3800; i++) { const x = -32 + 64 * hash(i + 23), z = 1.4 - 56 * hash(i + 24) ** 1.1; if (z > TRENCH.z0 - 0.4 && z < TRENCH.z1 + 0.4) continue; list.push({ x: x * S, y: 0, z: z * S, ry: hash(i) * 6, s: 0.5 + 0.45 * hash(i + 28) }); }
      const g2 = pfMany('grass-tuft-62e90c', list, G); const tm = new THREE.MeshStandardMaterial({ color: '#4fae2e', roughness: 0.85 }); g2.traverse((o) => { if (o.isInstancedMesh) o.material = tm; }); }
    // barbed wire: posts and wires across no man's land, ours and theirs
    for (const wz of [-3.4, -36]) for (let x = -24; x <= 24; x += 2.6) { TR.cylM(0.04, 0.05, 1.25, postM, x, 0.62, wz + 0.15 * Math.sin(x), G, 6); }
    for (const wz of [-3.4, -36]) for (const wy of [0.35, 0.7, 1.05]) { const w = TR.cylM(0.006, 0.006, 48, TR.std('#6a6a6a', { metalness: 0.6 }), 0, wy, wz, G, 4); w.rotation.z = Math.PI / 2; w.castShadow = false; }
    // the hills: big soft green mounds all round (the backdrop the source has)
    const hillG = new THREE.Group(); hillG.userData.noCut = true; G.add(hillG);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.13, d = 150 + 70 * hash(i * 3), r = 55 + 40 * hash(i * 5);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(r * S, 40, 20), i % 2 ? hillM : hillM2); hm.scale.set(1.4, 0.32 + 0.18 * hash(i * 7), 1); hm.position.set(Math.cos(a) * d * S, -r * 0.1 * S, (Math.sin(a) * d - 20) * S); hm.rotation.y = a; hm.receiveShadow = true; hillG.add(hm); }
    // the tree (real) and the copy (fake); the enemy's copy
    W.real = TR.makeTree({ H: 6.2, R: TR_R, seed: 3 }); W.real.root.position.copy(F(0, 0, TZ)); G.add(W.real.root); W.real.root.userData.noCut = true;
    // the real tree's top falls at the cut (a pivot at 0.35 m), its stump stays until pulled
    { const r = W.real; const pivot = new THREE.Group(); pivot.position.y = 0.35 * S; r.root.add(pivot);
      const top = new THREE.Group(); pivot.add(top); top.position.y = -0.35 * S;
      const kids = r.root.children.filter((o) => o !== pivot && o.position.y > 0.2 * S); kids.forEach((o) => { r.root.remove(o); top.add(o); });
      // the trunk mesh is clipped into two pieces: above and below the cut
      const cutUp = new THREE.Plane(v3(0, 1, 0), 0), cutDn = new THREE.Plane(v3(0, -1, 0), 0);
      W.realTop = pivot; W.realCutPlanes = [cutUp, cutDn];
      const stump = new THREE.Group(); r.root.children.filter((o) => o !== pivot && o.position.y <= 0.2 * S).forEach((o) => { r.root.remove(o); stump.add(o); }); r.root.add(stump); W.realStump = stump;
      top.traverse((o) => { if (o.isMesh && o.parent === top && (o === r.parts.trunk)) { const s2 = o.clone(); s2.material = o.material.clone(); s2.material.clippingPlanes = [cutDn]; stump.add(s2); o.material = o.material.clone(); o.material.clippingPlanes = [cutUp]; } });
      W.realUpdateCut = () => { r.root.updateMatrixWorld(true); const p0 = r.root.localToWorld(v3(0, 0.35 * S, 0)); cutUp.setFromNormalAndCoplanarPoint(v3(0, 1, 0).applyQuaternion(pivot.getWorldQuaternion(new THREE.Quaternion())), pivot.getWorldPosition(v3())); cutDn.setFromNormalAndCoplanarPoint(v3(0, -1, 0), p0); };
      const cl = new THREE.Mesh(new THREE.TorusGeometry(TR_R * 1.01 * S, 0.012 * S, 6, 40), new THREE.MeshBasicMaterial({ color: '#f2d27a' })); cl.rotation.x = Math.PI / 2; cl.position.y = 0.35 * S; r.root.add(cl); W.realCutLine = cl; }
    W.tree = TR.makeTree({ H: 6.2, R: TR_R, seed: 3, fake: true, clip: [TUBE] }); W.tree.root.position.copy(F(0, 0, TZ)); G.add(W.tree.root); W.tree.root.userData.noCut = true;
    W.etree = TR.makeTree({ H: 5.8, R: TR_R, seed: 8, fake: true, clip: [ETUBE], branchDir: v3(0.6, 0.55, -0.55) }); W.etree.root.position.copy(F(ETR.x, 0, ETR.z)); W.etree.root.rotation.y = Math.PI; G.add(W.etree.root); W.etree.root.userData.noCut = true;
    // the copy's height through the swap: lowered into the hole
    W.copyY = (t) => (t < T.lower ? 0 : -3.5 * (1 - easeOut(smooth(T.lower, T.lower + 0.75, t))));
    // the sniper's nest: sandbags in a horseshoe, a slot with a rifle, the tally board, the soup
    { const ng = new THREE.Group(); ng.position.copy(F(NEST.x, 0, NEST.z)); G.add(ng);
      for (const [x, y, z, ry, sy] of [[0, 0, 0.3, 0, 0.42], [0, 0.55, 0.3, 0, 0.3], [-1.8, 0, -1, Math.PI / 2, 0.6], [1.8, 0, -1, Math.PI / 2, 0.6], [0, 0.98, -0.6, 0, 0.3]]) { const sb = pf('sandbag-wall-section-7075ee', { x: x * S, y: y * S, z: z * S, ry, s: 1, parent: ng }); sb.scale.set(S, sy * S, S); }
      TR.boxM(3.6, 0.08, 2.0, plankM(2, 1), 0, 0.98, -0.6, ng);
      const rifle = new THREE.Group(); rifle.position.set(0.1 * S, 0.62 * S, 0.1 * S); ng.add(rifle); TR.cylM(0.012, 0.012, 1.1, TR.std('#2a2a2c', { metalness: 0.6 }), 0, 0, 0.55, rifle, 8).rotation.x = Math.PI / 2;
      { const sc2 = TR.cylM(0.022, 0.022, 0.32, TR.std('#1a1a1c', { metalness: 0.5 }), 0, 0.06, 0.1, rifle, 10); sc2.rotation.x = Math.PI / 2; }
      W.muzzleP = ng.localToWorld(v3(0.1 * S, 0.62 * S, 1.15 * S));
      const board = new THREE.Mesh(new THREE.PlaneGeometry(0.55 * S, 0.4 * S), new THREE.MeshStandardMaterial({ map: TR.canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#3a2c22'; c.fillRect(0, 0, w, h); c.strokeStyle = '#efe6d2'; c.lineWidth = 8; c.lineCap = 'round';
        for (let g2 = 0; g2 < 3; g2++) { const x0 = 30 + g2 * 75; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x0 + i * 13, 40); c.lineTo(x0 + i * 13 + 3, 150); c.stroke(); } c.beginPath(); c.moveTo(x0 - 8, 130); c.lineTo(x0 + 52, 55); c.stroke(); } }), roughness: 0.9 }));
      board.position.set(1.05 * S, 0.85 * S, 0.62 * S); board.rotation.y = -0.2; ng.add(board); TR.cylM(0.03, 0.03, 0.9, postM, 1.05, 0.45, 0.58, ng, 6);
      // the soup: a pot on a crate, steam
      TR.boxM(0.45, 0.4, 0.4, plankM(0.4, 0.4), 1.75, 0.2, 0.75, ng); TR.cylM(0.14, 0.12, 0.18, TR.std('#3a3a3e', { metalness: 0.6, roughness: 0.4 }), 1.75, 0.49, 0.75, ng, 18);
      TR.cylM(0.13, 0.13, 0.01, TR.std('#c8782a', { roughness: 0.3 }), 1.75, 0.575, 0.75, ng, 18); W.soupP = ng.localToWorld(v3(1.75 * S, 0.6 * S, 0.75 * S));
      for (let i = 0; i < 2; i++) { const pk = new THREE.Mesh(new THREE.BoxGeometry(0.04 * S, 0.42 * S, 0.04 * S), TR.std('#2a2a2a')); pk.position.set((1.95 + i * 0.07) * S, 0.65 * S, 0.62 * S); pk.rotation.z = 0.25; ng.add(pk); } }
    // the enemy gun and its crew-less sandbags
    { const gun = pf('towed-field-howitzer-bb9a08', { x: GUN.x * S, y: 0, z: GUN.z * S, ry: 0, s: 1, parent: G }); gun.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); const hsl = {}; o.material.color.getHSL(hsl); if (hsl.s > 0.25) o.material.color.setHSL(0.22, 0.32, hsl.l * 0.9); } });
      W.gunMuzzle = F(GUN.x, 1.0, GUN.z + 2.6);
      for (const dx of [-2.2, 2.2]) pf('sandbag-wall-section-7075ee', { x: (GUN.x + dx) * S, y: 0, z: (GUN.z + 1.2) * S, ry: Math.PI / 2, s: 1, parent: G }).scale.set(S, 0.5 * S, 0.7 * S); }
    // easter eggs: the song covers as posters on our trench's back wall (background only), a TOY FAN TV crate stencil
    { [['llamacorn.jpg', 6.6], ['roblox_song.jpg', -5.4]].forEach(([f, x]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.42 * S), new THREE.MeshStandardMaterial({ map: W.eggs[f], roughness: 0.85, color: '#e8e0d4' })); m.position.copy(F(x, -0.95, TRENCH.z1 - 0.005)); m.rotation.y = Math.PI; m.rotation.z = 0.05; m.receiveShadow = true; G.add(m); });
      const tx = T7.canvasTex(256, 128, (c, w2, h2) => { c.clearRect(0, 0, w2, h2); c.fillStyle = 'rgba(40,24,10,0.85)'; c.textAlign = 'center'; c.font = '900 44px ITTInter, Arial'; c.fillText('TOY FAN', w2 / 2, 56); c.fillText('TV', w2 / 2, 104); });
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.21 * S), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.9 })); st.position.copy(F(5.0, TRENCH.floor + 0.25, 0.245)); st.rotation.y = Math.PI; G.add(st); }
    // the cut-away caps: C1 (in front of the tree, a window onto the pit), C2 (the side, the trench and the tunnel)
    { const cz = TZ + 1.45; const s1 = new THREE.Shape(); s1.moveTo(-40, -7); s1.lineTo(40, -7); s1.lineTo(40, -0.002); s1.lineTo(-40, -0.002); s1.closePath();
      const win = new THREE.Path(); win.moveTo(-0.95, -1.75); win.lineTo(0.95, -1.75); win.lineTo(0.95, -0.002); win.lineTo(-0.95, -0.002); win.closePath(); s1.holes.push(win);
      const g1 = new THREE.ShapeGeometry(s1); g1.scale(S, S, S); { const uv = g1.attributes.uv, p = g1.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / S / 3, p.getY(i) / S / 3); }
      W.capC1 = new THREE.Mesh(g1, soilM); W.capC1.position.copy(F(0, 0, cz - 0.004)); W.capC1.userData.noCut = true; G.add(W.capC1);
      // the pit behind the window: back, sides, floor (soil)
      const pit = new THREE.Group(); pit.userData.noCut = true; G.add(pit); W.pit = pit;
      const pm = soilDark; const pd = cz - (TZ - 1.0);
      TR.boxM(1.9, 0.05, pd, pm, 0, -1.77, (cz + TZ - 1.0) / 2, pit); TR.boxM(0.05, 1.75, pd, pm, -0.97, -0.875, (cz + TZ - 1.0) / 2, pit); TR.boxM(0.05, 1.75, pd, pm, 0.97, -0.875, (cz + TZ - 1.0) / 2, pit); TR.boxM(1.9, 1.75, 0.05, pm, 0, -0.875, TZ - 1.0, pit);
      // the grass edge along the cut: a thin turf strip
      const turf = TR.boxM(80, 0.08, 0.05, TR.std('#3f8a22', { roughness: 0.9 }), 0, -0.04, cz - 0.03, G); turf.userData.noCut = true; turf.material.clippingPlanes = []; W.turf1 = turf; pit.add(turf);
      // C2: the side face at x = 0.6 (keep x < 0.6): holes = the trench section + the tunnel
      const s2 = new THREE.Shape(); s2.moveTo(30, -7); s2.lineTo(-60, -7); s2.lineTo(-60, -0.002); s2.lineTo(30, -0.002); s2.closePath();
      const h2 = new THREE.Path(); [[TRENCH.z1, -0.002], [TRENCH.z1, TRENCH.floor], [TRENCH.z0, TRENCH.floor], [TRENCH.z0, -2.3], [TZ - 0.6, -2.3], [TZ - 0.6, -1.3], [TRENCH.z0, -1.3], [TRENCH.z0, -0.002]].forEach(([z, y], i) => (i ? h2.lineTo(-z, y) : h2.moveTo(-z, y))); h2.closePath(); s2.holes.push(h2);
      const g2 = new THREE.ShapeGeometry(s2); g2.scale(S, S, S); { const uv = g2.attributes.uv, p = g2.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / S / 3, p.getY(i) / S / 3); }
      W.capC2 = new THREE.Mesh(g2, soilM); W.capC2.rotation.y = Math.PI / 2; W.capC2.position.copy(F(0.6 - 0.004, 0, 0)); W.capC2.userData.noCut = true; G.add(W.capC2);
      // the tunnel: floor, ceiling, back wall (x = -0.6), timber props; the unexcavated plug that retreats as he digs
      const tun = new THREE.Group(); tun.userData.noCut = true; G.add(tun); W.tunnel = tun; const tl = -(TZ - 0.6 - TRENCH.z0), tzc = (TZ - 0.6 + TRENCH.z0) / 2;
      TR.boxM(1.25, 0.05, tl, soilDark, 0, -2.32, tzc, tun); TR.boxM(1.25, 0.05, tl, soilDark, 0, -1.28, tzc, tun); TR.boxM(0.05, 1.05, tl, soilDark, -0.62, -1.8, tzc, tun);
      for (let z = TRENCH.z0 - 1.2; z > TZ + 0.5; z -= 1.6) { TR.boxM(0.08, 1.0, 0.08, postM, -0.45, -1.8, z, tun); TR.boxM(1.0, 0.08, 0.1, postM, 0.05, -1.34, z, tun); }
      const lampM = new THREE.MeshBasicMaterial({ color: '#ffd27a' }); for (let z = TRENCH.z0 - 2; z > TZ + 0.5; z -= 3.2) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.05 * S, 10, 8), lampM); lb.position.copy(F(-0.4, -1.45, z)); tun.add(lb); }
      W.plug = new THREE.Mesh(new THREE.BoxGeometry(1.2 * S, 1.02 * S, 1 * S), soilM); W.plug.geometry.translate(0, 0, -0.5 * S); W.plug.position.copy(F(0, -1.8, 0)); tun.add(W.plug);
      const tl1 = point('field', '#ffc27a', [-0.2, -1.6, -5.0], 0, 9); W.tunL = [tl1]; }
    W.digEnd = (t) => lerp(TRENCH.z0 - 0.3, TZ - 0.55, smooth(T.c_dig - 0.1, T.roots + 0.1, t));
    W.digP = (t) => F(0, -2.3, W.digEnd(t) + 0.55);
    // the scope's eye (in the nest's slot) and our spyglass's eye (in our slot)
    W.scopeEye = () => F(NEST.x + 0.1, 1.3, NEST.z + 1.25);
    W.glassEye = () => F(0.3, W.tree.parts.slotY, TZ - TR_R - 2.6);
    // lights: the warm sun is the key; fill from the trench side; a lantern in the trench
    point(k, WF, [0, 3, 8], qn('ffill', 3), 40);
    spot(k, WK, [ETR.x + 3, 7, ETR.z + 9], [ETR.x, 3.5, ETR.z], qn('espot', 400), { angle: 0.35, pen: 0.5, shadow: false, dist: 30 });
    { const fl = new THREE.DirectionalLight('#d4e0ff', 0); fl.position.copy(F(-10, 15, 30)); fl.target.position.copy(F(0, 0, -20)); scene.add(fl, fl.target); W.lightsBy[k].push([fl, qn('dfill', 0.9)]); }
    point(k, '#ffc890', [3.6, -1.1, 0.3], qn('tlamp', 4), 6);
    // clip every dressing material of the field with CUT (not the trees, caps, hills, characters, props)
    const skip = new Set(); [W.real.root, W.tree.root, W.etree.root, hillG, W.capC1, W.capC2, W.pit, W.tunnel].forEach((o) => o.traverse((m) => skip.add(m)));
    G.traverse((o) => { if (o.isMesh && !skip.has(o)) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (!m.clippingPlanes || !m.clippingPlanes.length) m.clippingPlanes = [CUT]; }); } });
    W.poppyRed.clippingPlanes = [CUT];
  }
  // ======================================================== the SHOP (the workshop yard)
  { const k = 'shop', G = setG(k);
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(300 * S, 300 * S), new THREE.MeshStandardMaterial({ map: (() => { const t2 = TR.soilTex(9); t2.repeat.set(60, 60); return t2; })(), roughness: 0.95, color: '#d8c0a8' }));
    yard.rotation.x = -Math.PI / 2; yard.position.copy(Sh(0, 0, 0)); yard.receiveShadow = true; G.add(yard);
    const back = TR.boxM(14, 2.4, 0.08, plankM(7, 2), 0, 1.2, -2.2, G); back.position.copy(Sh(0, 1.2, -2.2));
    for (let x = -6.5; x < 7; x += 3.9) { const sb = pf('sandbag-wall-section-7075ee', { s: 1, parent: G }); sb.position.copy(Sh(x, 2.4, -2.3)); sb.scale.set(S, 0.45 * S, S); }
    for (let x = -6.6; x < 7; x += 2.2) { const p2 = TR.boxM(0.14, 2.6, 0.12, postM, 0, 0, 0, G); p2.position.copy(Sh(x, 1.3, -2.12)); }
    // sawhorses, an anvil on a stump, the blueprint on the wall, a lantern
    for (const sx of [-1.1, 1.1]) { const sg = new THREE.Group(); sg.position.copy(Sh(sx, 0, 0)); G.add(sg); TR.boxM(0.1, 0.08, 1.0, postM, 0, 0.62, 0, sg); for (const zz of [-0.4, 0.4]) for (const xx of [-0.2, 0.2]) { const l2 = TR.boxM(0.06, 0.68, 0.06, postM, xx * 0.6, 0.31, zz, sg); l2.rotation.x = 0; l2.rotation.z = xx > 0 ? -0.25 : 0.25; } }
    { const ag = new THREE.Group(); ag.position.copy(Sh(2.4, 0, 0.9)); G.add(ag); TR.cylM(0.3, 0.34, 0.55, TR.std('#8a5a32', { roughness: 0.85 }), 0, 0.275, 0, ag, 16); TR.boxM(0.5, 0.16, 0.2, TR.std('#2a2a2e', { metalness: 0.7, roughness: 0.35 }), 0, 0.63, 0, ag); TR.boxM(0.3, 0.12, 0.16, TR.std('#2a2a2e', { metalness: 0.7, roughness: 0.35 }), 0, 0.5, 0, ag); }
    { const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.75 * S, 1.0 * S), new THREE.MeshStandardMaterial({ map: TR.canvasTex(270, 360, (c, w, h) => { const tmp = document.createElement('canvas'); tmp.width = 1080; tmp.height = 1920; const ov2 = TR.installOverlay; void ov2; c.fillStyle = '#f3ecd8'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#3a3632'; c.lineWidth = 3; c.beginPath(); c.moveTo(95, 330); c.lineTo(100, 70); c.lineTo(120, 50); c.lineTo(140, 66); c.lineTo(160, 48); c.lineTo(175, 70); c.lineTo(178, 330); c.stroke(); c.beginPath(); c.moveTo(176, 180); c.lineTo(230, 120); c.stroke(); c.beginPath(); c.ellipse(138, 250, 14, 10, 0, 0, 6.283); c.stroke(); c.strokeStyle = '#2a4a7a'; c.beginPath(); c.moveTo(60, 50); c.lineTo(60, 330); c.stroke(); }), roughness: 0.9 }));
      bp.position.copy(Sh(-1.2, 1.45, -2.13)); G.add(bp); }
    // the tube on the sawhorses: rolled from a sheet, the ladder bolted inside, wrapped in crumpled iron, painted like bark
    const tg = new THREE.Group(); tg.position.copy(Sh(0, 0.66 + 0.6, 0)); tg.rotation.z = Math.PI / 2; G.add(tg); W.shopTube = tg;
    const stT = TR.steelTex(4); stT.repeat.set(3, 1.5);
    W.sheetM = new THREE.MeshStandardMaterial({ map: stT, metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide, clippingPlanes: [SHOPC] });
    W.sheet = new THREE.Mesh(new THREE.BufferGeometry(), W.sheetM); W.sheet.castShadow = W.sheet.receiveShadow = true; tg.add(W.sheet); W.sheetK = -1;
    W.rollSheet = (kk) => { kk = Math.round(kk * 40) / 40; if (kk === W.sheetK) return; W.sheetK = kk; const r = lerp(2.6, 0.6, kk), th = lerp(1.0, 6.28, kk);
      W.sheet.geometry.dispose(); W.sheet.geometry = new THREE.CylinderGeometry(r * S, r * S, 3.4 * S, 48, 1, true, Math.PI - th / 2 + Math.PI / 2, th); W.sheet.position.x = (r - 0.6) * S; };
    const ladS = new THREE.Group(); tg.add(ladS); W.shopLadder = ladS; const lm = TR.std('#9aa2aa', { metalness: 0.7, roughness: 0.35 });
    for (const zz of [-0.22, 0.22]) TR.boxM(0.04, 3.3, 0.04, lm, 0.45, 0, zz, ladS); for (let y = -1.5; y <= 1.5; y += 0.34) { const rg = TR.cylM(0.02, 0.02, 0.44, lm, 0.45, y, 0, ladS, 8); rg.rotation.x = Math.PI / 2; }
    const crT = TR.steelTex(6); crT.repeat.set(4, 2);
    const crG = new THREE.CylinderGeometry(0.66 * S, 0.66 * S, 3.4 * S, 48, 30, true); { const p = crG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x); const r = 1 + 0.06 * Math.sin(a * 13 + y * 0.9) * Math.sin(y * 1.7 + a * 3) + 0.03 * Math.sin(a * 29 + y * 2.3); p.setXYZ(i, x * r, y, z * r); } crG.computeVertexNormals(); }
    W.wrapM = new THREE.MeshStandardMaterial({ map: crT, color: '#c4c8cc', metalness: 0.25, roughness: 0.55, side: THREE.DoubleSide, clippingPlanes: [WRAPP, SHOPC] });
    W.wrap = new THREE.Mesh(crG, W.wrapM); W.wrap.castShadow = true; tg.add(W.wrap);
    const bt = TR.barkTex(3); bt.repeat.set(2, 1.5); W.paintM = new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 4, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [PAINTP, SHOPC] });
    W.paint = new THREE.Mesh(crG.clone().scale(1.012, 1, 1.012), W.paintM); W.paint.castShadow = true; tg.add(W.paint);
    W.boltLight = point(k, '#ffd08a', [-0.9, 1.25, 0.0], 0, 3);
    // the finished copy, upright, in the corner of the yard
    W.upTree = TR.makeTree({ H: 6.2, R: TR_R, seed: 3, fake: true, clip: [] }); W.upTree.root.position.copy(Sh(-5.2, 0, -1.5)); G.add(W.upTree.root);
    spot(k, WK, [4.5, 7.5, 6.5], [0, 0.8, 0], qn('skey', 300), { angle: 0.8, dist: 50 });
    point(k, WF, [-4, 2, 5], 4, 20);
  }
  // ---- the crows (Polyfork, scaled up a little to read), the sunrise disc, the scope crosshair (2D)
  W.crow = pf('crow-base', { s: 1.6 }); scene.add(W.crow); W.ecrow = pf('crow-base', { s: 1.6 }); scene.add(W.ecrow);
  { const t2 = TR.canvasTex(512, 512, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.32, '#ffd24a'); g.addColorStop(0.34, '#ffb02a'); g.addColorStop(0.55, '#ff8a1a'); g.addColorStop(0.58, 'rgba(255,120,30,0.75)'); g.addColorStop(0.8, 'rgba(255,110,40,0.35)'); g.addColorStop(1, 'rgba(255,110,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    W.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: t2, transparent: true, depthWrite: false, toneMapped: false })); W.sunDisc.scale.set(5.2 * S, 5.2 * S, 1); scene.add(W.sunDisc); }
  { const d = document.createElement('div'); Object.assign(d.style, { position: 'absolute', left: '390px', top: '610px', width: '300px', height: '300px', pointerEvents: 'none', opacity: '0' });
    d.innerHTML = '<svg viewBox="0 0 100 100" width="300" height="300"><circle cx="50" cy="50" r="40" fill="none" stroke="#111" stroke-width="2.4"/><line x1="0" y1="50" x2="38" y2="50" stroke="#111" stroke-width="2.4"/><line x1="62" y1="50" x2="100" y2="50" stroke="#111" stroke-width="2.4"/><line x1="50" y1="0" x2="50" y2="38" stroke="#111" stroke-width="2.4"/><line x1="50" y1="62" x2="50" y2="100" stroke="#111" stroke-width="2.4"/><circle cx="50" cy="50" r="1.6" fill="#c00"/></svg>';
    document.getElementById('stage').insertBefore(d, document.getElementById('flash')); W.cross = d; }
  W.ov = TR.installOverlay();
  W.fxA = installActionFX(ctx);
  W.cm = installColorMono(ctx);
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // ---- the VFX: tracers, muzzle flashes, glints, sparks, smoke (pure functions of t)
  installFX(scene);
  ctx.capFade = false;
  W.shots = shots();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep927 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  return expose(ctx, renderAt, 12.4, T);
}

// ---------------------------------------------------------------- VFX
function installFX(scene) {
  const atlas = K.createVfxTextureAtlas(false);
  const add = (m) => { scene.add(m); return m; };
  const tracerM = new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const tracer = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.035 * S, 1.4 * S, 4, 10), tracerM)); tracer.visible = false;
  const glowT = T7.softTex;
  const spr = (col, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.scale.set(s * S, s * S, 1); m.visible = false; return add(m); };
  const glint = (() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: atlas.starGlint, color: '#fff2c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.visible = false; return add(m); })();
  const muzzle = spr('#ffb84a', 1.0), tracerGlow = spr('#ffcf40', 0.5);
  const flashL = new THREE.PointLight('#ffc070', 0, 6 * S, 1.6); scene.add(flashL);
  // sparks: thin additive streaks flying out of a point
  const sparkG = new THREE.Group(); scene.add(sparkG); const sparkM = new THREE.MeshBasicMaterial({ color: '#ffe08a', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sparks = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012 * S, 0.012 * S, 0.16 * S), sparkM); sparkG.add(m); sparks.push(m); }
  const burst = (p, t0, t, seed, sp = 3) => { const dt = t - t0; if (dt < 0 || dt > 0.3) return false; sparkM.opacity = 1 - dt / 0.3;
    sparks.forEach((m, i) => { const a = hash(i * 3.1 + seed) * 6.283, b = (hash(i * 5.7 + seed) - 0.3) * 2.2, d = v3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), s = sp * (0.6 + 0.8 * hash(i + seed));
      m.position.copy(p).addScaledVector(d, s * dt * S).add(v3(0, -4 * dt * dt * S, 0)); m.lookAt(m.position.clone().add(d)); m.visible = true; }); return true; };
  // smoke puffs (the cannon, the soup's steam)
  const smokeM = (col, op) => new THREE.SpriteMaterial({ map: atlas.smokePuff, color: col, transparent: true, depthWrite: false, opacity: op });
  const puffs = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(smokeM('#e8e4dc', 0.8)); s.visible = false; scene.add(s); puffs.push(s); }
  const steam = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(smokeM('#ffffff', 0.5)); s.visible = false; scene.add(s); steam.push(s); }
  // shards of mirror glass
  const shardM = new THREE.MeshStandardMaterial({ color: '#dff2ff', metalness: 1, roughness: 0.05, emissive: '#7ab0d8', emissiveIntensity: 0.6, side: THREE.DoubleSide });
  const shards = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(K.createShardGeometry(), shardM); m.scale.setScalar(0.04 * S); m.visible = false; scene.add(m); shards.push(m); }
  const flying = TR.stickWith('glove').top.clone(); flying.visible = false; scene.add(flying);
  const flyLunch = TR.stickWith('lunch').top.clone(); flyLunch.visible = false; scene.add(flyLunch);
  // a path for the first bullet: the nest's muzzle to the scout's helmet
  W.bulletAt = (t) => { const a = W.muzzleP.clone(), b = F(0.0, 0.85, -0.5), k = clamp((t - T.c_bullet) / (T.helmetHit - T.c_bullet)); return lp3(a, b, k); };
  W.fx = (t, sh) => {
    tracer.visible = false; tracerGlow.visible = false; muzzle.visible = false; glint.visible = false; flashL.intensity = 0; sparks.forEach((m) => { m.visible = false; });
    puffs.forEach((s) => { s.visible = false; }); steam.forEach((s) => { s.visible = false; }); shards.forEach((m) => { m.visible = false; }); flying.visible = false; flyLunch.visible = false;
    const showTracer = (p, dir) => { tracer.visible = true; tracer.position.copy(p); tracer.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize()); tracerGlow.visible = true; tracerGlow.position.copy(p); };
    const nm = sh.name;
    // the first shot: glint + muzzle at the nest, the tracer, the hit sparks
    if (nm === 'nest1' && t > 2.4) { const k = Math.exp(-(t - 2.4) * 10); muzzle.visible = true; muzzle.position.copy(W.muzzleP); muzzle.scale.setScalar((0.5 + 1.2 * k) * S); flashL.position.copy(W.muzzleP); flashL.intensity = 30 * k;
      glint.visible = true; glint.position.copy(W.muzzleP.clone().add(M(0, 0.06, -0.85))); glint.scale.setScalar(0.6 * S * (0.7 + 0.3 * Math.sin(t * 40))); }
    if (nm === 'bullet') { const p = W.bulletAt(t); showTracer(p, F(0, 0.85, -0.5).sub(W.muzzleP)); }
    if (nm === 'peek' || nm === 'hit') { for (const h0 of [0.18, T.helmetHit]) if (burst(W.eyeP(W.sc).clone().add(M(0, 0.25, 0)), h0, t, h0 * 7)) break; }
    // the mirror shatters, the glove flies off, the pan rings, the lunch goes
    if (nm === 'mirror') { const top = (k) => W.hold[k].top.getWorldPosition(v3()).add(M(0, 0.1, 0));
      if (t > T.mirrorHit && t < T.mirrorHit + 0.8) { const p0 = W.hold.mirror.top.getWorldPosition(v3()).add(M(0, 0.09, 0)); shards.forEach((m, i) => { const dt = t - T.mirrorHit, a = hash(i * 3) * 6.283; m.visible = true; m.position.copy(p0).add(M(Math.cos(a) * 1.2 * dt, 2.4 * dt - 4.9 * dt * dt, Math.sin(a) * 1.2 * dt - 0.6 * dt)); m.rotation.set(dt * 20 + i, dt * 13, i); }); burst(p0, T.mirrorHit, t, 5); }
      if (t > T.gloveHit && t < T.gloveHit + 1.0) { const dt = t - T.gloveHit; flying.visible = true; flying.position.copy(W.hold.glove.getWorldPosition(v3()).add(M(0.3 * dt, 1.6 + 3 * dt - 4.9 * dt * dt, 1.5 * dt))); flying.rotation.set(dt * 14, dt * 6, 0); burst(top('glove'), T.gloveHit, t, 9); }
      if (t > T.panHit && t < T.panHit + 0.3) { burst(top('pan'), T.panHit, t, 13, 4); glint.visible = true; glint.position.copy(top('pan')); glint.scale.setScalar(0.9 * S * Math.exp(-(t - T.panHit) * 8)); }
      if (t > T.lunchHit && t < T.lunchHit + 1.0) { const dt = t - T.lunchHit; flyLunch.visible = true; flyLunch.position.copy(W.hold.lunch.getWorldPosition(v3()).add(M(-0.4 * dt, 1.6 + 2.5 * dt - 4.9 * dt * dt, 1.2 * dt))); flyLunch.rotation.set(dt * 10, dt * 7, dt * 4); burst(top('lunch'), T.lunchHit, t, 17); } }
    // the sunrise shot: a tracer whizzes past his head
    if (nm === 'sunrise' && t > T.sunShot - 0.12 && t < T.sunShot + 0.12) { const k = (t - (T.sunShot - 0.12)) / 0.24; const a = F(-6, 6.7, TZ - 10), b = F(5, 6.9, TZ + 6); showTracer(lp3(a, b, k), b.clone().sub(a)); }
    // the flare at night (a falling light over the field)
    if (nm === 'measure' && t > T.flare) { const dt = t - T.flare; muzzle.visible = true; muzzle.position.copy(F(-3, 9 - 0.4 * dt, TZ - 8)); muzzle.scale.setScalar(1.4 * S); flashL.position.copy(muzzle.position); flashL.intensity = 260 * Math.min(1, dt * 6); flashL.distance = 40 * S; flashL.color.set('#ffe6b0'); }
    else { flashL.distance = 6 * S; flashL.color.set('#ffc070'); }
    // the cannon at night (far left, a flash on the horizon) and in the spyglass (smoke)
    if (nm === 'saw' && t > T.cannon - 0.02 && t < T.cannon + 0.4) { muzzle.visible = true; muzzle.position.copy(F(-14, 2.0, TZ - 30)); muzzle.scale.setScalar(6 * S * Math.exp(-(t - T.cannon) * 5)); }
    if (nm === 'glass') { for (const [t0, i0] of [[65.2, 0], [66.45, 5]]) { const dt = t - t0; if (dt < 0 || dt > 2.0) continue;
      if (dt < 0.15) { muzzle.visible = true; muzzle.position.copy(W.gunMuzzle); muzzle.scale.setScalar(2.2 * S * (1 - dt / 0.15)); flashL.position.copy(W.gunMuzzle); flashL.intensity = 60 * (1 - dt / 0.15); }
      for (let j = 0; j < 5; j++) { const s = puffs[i0 + j], d = Math.max(0, dt - j * 0.04); s.visible = true; s.material.opacity = 0.85 * Math.exp(-d * 1.2); s.position.copy(W.gunMuzzle).add(M(0.3 * j * d, 0.5 * d + 0.15 * j * d, 1.2 * d * (1 + j * 0.25))); const sc = (0.5 + 1.6 * d) * S * (1 + 0.2 * j); s.scale.set(sc, sc, 1); s.material.rotation = j + d; } }
      steam.forEach((s, i) => { const ph = ((t * 0.5 + i / 5) % 1); s.visible = true; s.material.opacity = 0.45 * Math.sin(ph * Math.PI); s.position.copy(W.soupP).add(M(0.03 * Math.sin(i + t), 0.05 + 0.5 * ph, 0)); const sc = (0.12 + 0.3 * ph) * S; s.scale.set(sc, sc, 1); });
      if (t > T.eye + 0.1 && t < T.c_both) { glint.visible = true; glint.position.copy(W.hold.eGlass.getWorldPosition(v3()).add(M(0, 0, 0.56))); glint.scale.setScalar(0.25 * S * (0.6 + 0.4 * Math.sin(t * 30))); } }
    // the glass flash in the sun, the sniper's muzzle, the bullet through the slot, the rattle
    if (nm === 'flash' && t > T.glint - 0.1 && t < T.glint + 0.6) { glint.visible = true; glint.position.copy(W.hold.glass.lens.getWorldPosition(v3())); glint.scale.setScalar(1.1 * S * Math.sin(clamp((t - T.glint + 0.1) / 0.7) * Math.PI)); }
    if ((nm === 'nest3' || nm === 'nestlook') && t > T.muzzle3) { const k = Math.exp(-(t - T.muzzle3) * 10); muzzle.visible = true; muzzle.position.copy(W.muzzleP); muzzle.scale.setScalar((0.5 + 1.2 * k) * S); flashL.position.copy(W.muzzleP); flashL.intensity = 30 * k; }
    if (nm === 'nestlook') { glint.visible = true; glint.position.copy(W.muzzleP.clone().add(M(0, 0.06, -0.85))); glint.scale.setScalar(0.5 * S); }
    if (nm === 'shot' && t > T.slotHit - 0.4 && t < T.slotHit + 0.02) { const a = F(4, 1.5, TZ - 9), b = W.tree.parts.slot.getWorldPosition(v3()), k = (t - (T.slotHit - 0.4)) / 0.4; showTracer(lp3(a, b, k), b.clone().sub(a)); }
    if (nm === 'shot' && t > T.slotHit) burst(W.tree.parts.slot.getWorldPosition(v3()), T.slotHit, t, 21, 2);
    if (nm === 'rattle') { const B = T.bounces, c0 = F(0, W.tree.parts.slotY - 0.35, TZ), rr = (TR_R - 0.1) * S;
      const pts = B.map((b, i) => { const a = -Math.PI / 2 + i * 2.35; return c0.clone().add(v3(Math.cos(a) * rr * 0.9, (hash(i * 7) - 0.5) * 1.4 * S, Math.sin(a) * rr)); }); pts.unshift(W.tree.parts.slot.getWorldPosition(v3()));
      const i = B.findIndex((b) => t < b); if (i >= 0) { const t0 = i ? B[i - 1] : T.c_rattle, k = clamp((t - t0) / (B[i] - t0)); const a = pts[i], b = pts[i + 1]; showTracer(lp3(a, b, k), b.clone().sub(a)); tracer.scale.set(0.8, 0.45, 0.8); } else tracer.scale.set(1, 1, 1);
      B.forEach((b, j) => burst(pts[j + 1], b, t, 30 + j, 2)); }
    else tracer.scale.set(1, 1, 1);
  };
}
