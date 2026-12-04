// Remake of Liam3d's "How a Hole on a Beach Becomes a Bunker" (YouTube Short IKG9Hm8BfnM), on the reference's own audio (61.7 s, 9:16).
// A beach diorama cut open at z = 0, beat for beat with the reference: you dig a foxhole to hide from the warships ("a foxhole"); the
// first wave fills it and the walls slide in on top of you; up behind the dunes, formwork and poured concrete ("a lookout"); the ships
// spot the grey box and blast it apart (the impact frame); walls and roof as thick as you are tall, buried under sand and grass, just
// another dune ("a hideout"); a tank rolls off a landing boat and up the beach; you weld three beams into a giant X and spread them
// ("a tank trap"); high tide, the boats float over them; wooden poles with a mine on each; the shooting starts, no running across the
// open sand for bullets; a tunnel under the dunes to the supply camp ("your supply tunnel"); the ships aim into your window, so it
// turns sideways behind a thick wall: the ships can't see it, it sees every boat that lands; a stove, cards, a seagull steals your
// bread; "Congratulations, you have built a bunker."
// Set: engine/beach873.js (Polyfork tank, landing craft, tents, crates, gull, MG, mine cart; the Sketchfab destroyer; code-built sand,
// sea, concrete, hedgehogs, mined poles, stove). Vivid and clear: no Ponlai, no fog, no haze; a warm sun key, a cool rim, the bulb.
// Anti-ghosting: render --samples 1 (no sub-frame accumulation), everything pure in t, hard cuts, colour-vs-mono switches on a
// frame, one clean impact frame pair (the blast), captions switch without a fade.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet873, world, bunker, mound, pf, pfClips, pfInstanced, hedgehogGeo, steelMat, poleMine, helmet, stove, torch, ship, arrowMesh, concreteTex, boxMesh, puffs,
  groundS, profile, PAD, FH, B, W1, W2, FIN, TUN, CAMP, HIGH_TIDE, S } from '../engine/beach873.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = qn('qs', 0.95);
const YOU = 'farm_roblox_boy';
const ENV = { ...DAY, ...P({ top: '#2f7ee0', horizon: '#cfe7f7', haze: '#d4e8f4', sunColor: '#fff1da', hemiSky: '#d8ebff', hemiGround: '#b89a6a' }),
  sunDir: v3(0.5, 0.72, 0.48), sunI: qn('sun', 2.7), sunDisc: 0, hemiI: qn('hem', 0.95), amb: 0.16, envI: 0.55, exposure: qn('ex', 1.0), bloom: 0, vig: 0,
  saturation: qn('sat', 1.24), contrast: qn('con', 1.1), clarity: qn('cla', 0.3), bounce: 0.45, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep822; per-character scale c.q) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / c.q;
}
function sit(c, seat) { c.legs[0].rotation.x = c.legs[1].rotation.x = -1.45; c.knee[0].rotation.x = c.knee[1].rotation.x = 1.45; c.hips.position.y = seat / c.q; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));

// ---- the timeline (the reference's word times) ----
const T = {
  dig: [0.0, 2.45], fire0: 2.04, mono1: [2.6, 3.56],
  wave: [3.8, 4.55], fill: [4.55, 5.5], look: 5.9, slide: [6.4, 7.3], wave2: 7.05,
  run: [7.6, 9.0], form: [9.0, 9.3], pour: [9.44, 10.15], unform: [10.25, 10.6], mono2: [11.24, 12.24],
  sea: 12.24, guns: [13.3, 14.05], shot: 14.2, hit: 14.9, land: 15.45,
  rise: [16.16, 16.5], roof: [16.64, 16.95], tall: [17.08, 18.3], bury: [18.36, 19.2], grass: [19.4, 19.95], dune: 20.16, mono3: [21.48, 22.56],
  boat: [22.56, 23.42], ramp: [23.48, 23.82], roll: [23.82, 24.45], drive: [24.48, 25.5],
  beams: [26.04, 26.36, 26.72], cross: [27.36, 27.9], weld: [[25.8, 26.0], [27.4, 28.1]], spread: [28.36, 29.5], mono4: [29.8, 30.8],
  tide: [31.0, 31.7], float: [31.7, 33.36],
  plant: [33.56, 34.3], poles: [34.3, 35.1], mines: [35.32, 36.5],
  fire: [36.95, 37.75], empty: 37.85, dash: [38.32, 40.2], dive: 39.62,
  dug: [40.56, 43.2], mono5: [43.44, 44.84], cart: [43.44, 44.8],
  turn2: [45.0, 45.9], aim: [46.2, 47.32],
  plug1: [47.56, 47.86], arrow: [47.92, 48.6], open2: [48.62, 48.95], fin: [49.96, 50.4],
  smug: 51.68, lasers: [53.04, 54.2], cone: [54.36, 55.96],
  stove: 56.36, cards: 57.04, gull: [57.72, 59.4], grab: 58.3,
  end: 61.71,
};
const IMPACT = [{ f: Math.round(T.hit * 60), mode: 1, n: 2 }];
const ROOM = v3((B.x0 + B.x1) / 2, B.y0, -4.6);          // the bunker room's middle, on its floor
const MG = v3(B.x1 - 1.55, B.y0 + 0.45, (W1.z0 + W1.z1) / 2);   // the machine gun's base (on a box), aimed out of window 1
const W2P = v3((W2.x0 + W2.x1) / 2, W2.y0, B.z0 - B.T);   // window 2's outside sill
const W1P = v3(B.x1 + B.T, W1.y0, (W1.z0 + W1.z1) / 2);
const WELD = v3(14, 0, -34);
const TANKZ = -64, TRAPX = 15.5, DZ = -38;   // DZ: the dash's line, behind the mound
const HHOG = (() => { const l = [], r = (i) => R1(i * 3 + 1); for (let i = 0; i < 54; i++) { const row = i % 3, x = 11 + row * 6.5 + (r(i) - 0.5) * 2.5, z = -8 - Math.floor(i / 3) * 9.5 - row * 3 - r(i + 9) * 2; l.push({ x, z, ry: r(i + 4) * 3, t0: T.spread[0] + (i / 54) * (T.spread[1] - T.spread[0]) }); } return l; })();
const POLES = (() => { const l = []; for (let i = 0; i < 26; i++) { const row = i % 2, x = 36 + row * 6 + R1(i) * 1.5, z = -14 - Math.floor(i / 2) * 9 - row * 4.5; l.push({ x, z, t0: T.poles[0] + (i / 26) * (T.poles[1] - T.poles[0]), tm: T.mines[0] + (i / 26) * (T.mines[1] - T.mines[0]) }); } return l; })();
const POLE0 = { x: 33.2, z: -24 };
const SHIPS = [[700, -330, 0.35], [520, -620, -0.2], [900, -120, 0.6], [820, -820, 0.1], [460, -250, -0.5]];   // x, z, yaw (bow toward +z rotated)
const HERO = 4;                                              // the near ship that fires
const BOATS2 = [[34, -96], [38, -128], [33, -160], [40, -196]];   // landed boats down the beach (window 2's view)
const seaAt = (t) => (t >= T.tide[0] && t < T.plant[0] - 0.2 ? lerp(0, HIGH_TIDE, easeInOut(arc(t, T.tide[0], T.tide[1]))) : 0);
const pitD = (t) => (t < T.dig[1] ? lerp(0.12, 1, easeInOut(arc(t, T.dig[0] + 0.05, T.dig[1]))) : t < T.slide[0] ? 1 : t < T.run[0] ? lerp(1, 0.3, easeOut(arc(t, T.slide[0], T.slide[1]))) : 0.3);
const tunX = (t) => lerp(TUN.x1, TUN.x0, easeInOut(arc(t, T.dug[0], T.dug[1])));
const thick = (t) => t >= T.rise[0] - 0.4;      // the thick hideout exists (the lookout before)
const win2 = (t) => t >= T.open2[0];
const lookoutOn = (t) => t >= T.pour[0] && t < T.hit;

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)], crouch = 0, walk = 0, ph = 0, sitY = null;
  W.shovel = null; W.torchOn = false; W.held = null;
  const pitBottom = groundS(FH.x, -1.6) - FH.d * pitD(t) * 1.0;
  if (t < T.run[0]) {                                                    // A-C: the foxhole
    const yb = groundS(FH.x, -1.6) - FH.d * Math.max(pitD(Math.min(t, T.slide[0] - 0.01)), 0);
    c.root.position.set(FH.x, yb, -1.9); c.root.rotation.y = 0.5;
    if (t < T.dig[1]) {                                                  // digging: the shovel throws sand out over the rim
      const a = t * 2.6, cyc = a - Math.floor(a); crouch = 0.15; c.torso.rotation.x = 0.3 + 0.25 * Math.sin(cyc * Math.PI * 2);
      const bx = FH.x + 0.9, by = yb + (cyc < 0.5 ? 0.3 : 0.3 + 4.2 * Math.sin((cyc - 0.5) * Math.PI)), bz = -1.0 + (cyc < 0.5 ? 0 : -1.5 * (cyc - 0.5));
      W.shovel = { blade: v3(bx + (cyc > 0.5 ? 1.2 : 0), by, bz), top: v3(bx - 1.6, by + 3.2, bz + 0.4) };
      fc = 'focused'; look = v3(FH.x + 2, yb + 0.5, -1);
      if (t > T.fire0) { fc = 'surprised'; look = v3(600, 60, -330); }
    } else if (t < T.wave[0]) {                                          // "a foxhole": crouched, proud, peeking over the rim
      c.root.rotation.y = 0.9; ar[0] = side(c, 0, -0.35, 3.2 * c.q / 0.95, 1.0); ar[1] = side(c, 1, 0.8, 4.4, 0.8);
      fc = 'smug'; look = W.cam.position.clone();
    } else if (t < T.look) {                                             // the wave: water to his chest
      c.root.rotation.y = 0.9; for (const s of [0, 1]) ar[s] = side(c, s, 1.3, 4.0 + 0.3 * Math.sin(t * 9 + s * 2), 0.8);
      fc = t < T.fill[0] ? 'surprised' : 'shocked'; look = v3(30, 3, -6);
    } else {                                                             // the walls slide in: arms up, then just a hand waving
      c.root.rotation.y = 0.9; const sl = arc(t, T.slide[0], T.slide[1]);
      for (const s of [0, 1]) ar[s] = side(c, s, 0.7, 6.4 + 0.25 * Math.sin(t * 12 + s * 2), 0.5 + 0.3 * Math.sin(t * 10 + s));
      fc = sl < 0.3 ? 'terrified' : 'scared'; look = v3(FH.x, yb + 12, -1);
      if (sl > 0) { c.root.position.y = yb - 0.2 * sl; }
    }
    void pitBottom;
  } else if (t < T.form[0]) {                                            // D: running up the dune
    const u = arc(t, T.run[0], T.run[1]), x = lerp(-12, -35.5, u), z = -4.2;
    c.root.position.set(x, groundS(x, z), z); c.root.rotation.y = -Math.PI / 2 + 0.25; walk = 0.95; ph = t * 15; crouch = 0.06; c.torso.rotation.x = 0.25;
    for (const s of [0, 1]) ar[s] = side(c, s, 1.1, 2.3 + 0.7 * Math.sin(ph + s * Math.PI), 0.6 * Math.sin(ph + s * Math.PI));
    fc = 'focused';
  } else if (t < T.hit) {                                                // E: in the lookout; peering out of window 1
    const peek = t > T.unform[1] - 0.1;
    const p = peek ? v3(B.x1 - 1.4, B.y0, (W1.z0 + W1.z1) / 2 + 0.4) : ROOM.clone();
    c.root.position.copy(p); c.root.rotation.y = peek ? Math.PI / 2 : yawTo(p, W.cam.position);
    if (!peek) { for (const s of [0, 1]) ar[s] = t > T.pour[0] && t < T.pour[1] ? side(c, s, 1.2, 4.6, 0.6) : side(c, s, 0.9, 2.6, 0.3); fc = t < T.pour[0] ? 'surprised' : 'happy'; look = t < T.pour[1] ? v3(ROOM.x, B.y1 + 3, ROOM.z) : W.cam.position.clone(); }
    else { ar[0] = side(c, 0, 0.6, 4.3, 1.1); ar[1] = side(c, 1, 0.6, 4.3, 1.1); fc = t < T.sea ? 'smug' : t < T.shot ? 'focused' : 'shocked'; look = v3(600, 30, -300); if (t > T.mono2[1]) c.torso.rotation.x = 0.12; }
  } else if (t < T.rise[0] - 0.05) {                                     // F: blown out: flung, tumbling, lands on the sand
    const u = arc(t, T.hit, T.land), p0 = v3(B.x1 - 1.4, B.y0, -4.1), p1 = v3(-24.5, groundS(-24.5, -3.2), -3.2);
    if (u < 1) { c.root.position.copy(lp3(p0, p1, u)); c.root.position.y += 7 * Math.sin(Math.PI * u); c.root.rotation.set(-u * 5.2, Math.PI / 2, u * 1.2, 'YXZ');
      for (const s of [0, 1]) ar[s] = side(c, s, 1.6, 5.6, 0.2); c.legs[0].rotation.x = -0.6; c.legs[1].rotation.x = 0.5; fc = 'pain'; }
    else { c.root.position.copy(p1); c.root.rotation.y = yawTo(p1, W.cam.position); const sp = 0.5 * Math.sin(t * 9); fc = 'dizzy' in W.faces ? 'dizzy' : 'pain'; look = W.cam.position.clone().add(v3(sp * 3, 0, 0));
      for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.5, 0.3); c.torso.rotation.z = 0.1 * Math.sin(t * 6); }
  } else if (t < T.mono3[0]) {                                           // G: in the thick room: walls, roof, as tall as the wall is thick, buried
    const p = ROOM.clone().add(v3(1.1, 0, 0.4)); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.rise[1] ? 'surprised' : t < T.roof[1] ? 'shocked' : t < T.bury[0] ? 'happy' : 'smug'; look = t < T.roof[1] ? v3(ROOM.x, B.y1 + 2, ROOM.z) : W.cam.position.clone();
    if (t > T.tall[0] && t < T.tall[1]) { ar[0] = side(c, 0, 0.75, 2.9, 0.15); ar[1] = side(c, 1, 0.75, 2.9, 0.15); fc = 'smug'; }   // hands on hips
  } else if (t < T.mono3[1] + 0.02) {                                    // "This is a hideout": sitting on a crate, relaxed
    const p = W.seat.clone(); c.root.position.set(p.x, B.y0, p.z + 0.55); c.root.rotation.y = yawTo(p, W.cam.position);
    sitY = W.seatH; ar[0] = side(c, 0, -0.9, 5.3, -1.1); ar[1] = side(c, 1, -0.9, 5.3, -1.1); pole0 = [v3(0, 1, -0.4), v3(0, 1, -0.4)]; c.torso.rotation.x = -0.2;
    fc = 'happy'; look = W.cam.position.clone();
  } else if (t < T.weld[0][0] - 0.3) { c.root.visible = false; return;   // the tank lands (you're not in it)
  } else if (t < T.spread[0]) {                                          // H: welding the beams into an X
    const p = WELD.clone().add(v3(-3.6, 0, 2.2)); p.y = groundS(p.x, p.z); c.root.position.copy(p); c.root.rotation.y = yawTo(p, WELD);
    crouch = 0.35; c.torso.rotation.x = 0.35;
    const weld = T.weld.some(([a, b]) => t > a && t < b), j = weld ? 0.08 * Math.sin(t * 40) : 0;
    const tip = t < T.cross[0] ? WELD.clone().add(v3(0, 0.6, 0)) : WELD.clone().add(v3(0, 3.0, 0));
    ar[1] = tip.clone().add(v3(-0.9 + j, 0.2, 0.6)); ar[0] = side(c, 0, 0.8, 2.6, 1.2);
    W.torchOn = weld; W.held = { hand: 1, tip };
    fc = weld ? 'focused' : t > T.cross[1] ? 'smug' : 'neutral'; look = tip;
  } else if (t < T.plant[0] - 0.25) { c.root.visible = false; return;
  } else if (t < T.fire[0] - 0.3) {                                      // I: planting the poles, shin deep in the sea
    const p = v3(POLE0.x - 1.5, groundS(POLE0.x - 1.5, POLE0.z + 1.6), POLE0.z + 1.6); c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(POLE0.x, 0, POLE0.z));
    const u = arc(t, T.plant[0], T.plant[1]);
    if (u < 1) { const lift = Math.sin(Math.PI * Math.min(1, u * 1.4)); ar[0] = v3(POLE0.x, p.y + 4.6 + 1.6 * lift, POLE0.z + 0.35); ar[1] = v3(POLE0.x, p.y + 3.7 + 1.6 * lift, POLE0.z - 0.35); fc = 'focused'; look = v3(POLE0.x, p.y + 4, POLE0.z); }
    else { for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.2, 1.0); fc = t > T.mines[0] ? 'smug' : 'happy'; look = t > T.mines[0] ? v3(40, 8, -40) : W.cam.position.clone(); }
  } else if (t < T.dash[0] - 0.02) {                                     // J: at the machine gun; firing; empty
    const p = MG.clone().add(v3(-2.3, -0.45, 0)); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2; crouch = 0.12; c.torso.rotation.x = 0.15;
    const f = t > T.fire[0] && t < T.fire[1], j = f ? 0.06 * Math.sin(t * 70) : 0;
    ar[0] = W.mgGrip.clone().add(v3(j, 0, 0.32)); ar[1] = W.mgGrip.clone().add(v3(j, 0, -0.32));
    fc = f ? 'angry' : t > T.empty ? 'nervous' : 'focused'; look = t > T.empty ? W.mgBox.clone() : W1P.clone().add(v3(20, 0, 0));
  } else if (t < T.dug[0] - 0.25) {                                      // K: across the open sand, bullets everywhere
    const u = arc(t, T.dash[0], T.dash[1]), x = lerp(-44, -80, u), z = DZ - 2 * Math.sin(u * 7);
    const dv = smooth(T.dive, T.dive + 0.25, t);
    c.root.position.set(x, groundS(x, z) + 1.4 * Math.sin(Math.PI * arc(t, T.dive, T.dive + 0.45)) + 0.9 * dv, z); c.root.rotation.y = -Math.PI / 2 + 0.15;
    c.root.rotation.x = -1.1 * dv * (1 - arc(t, T.dive + 0.45, T.dive + 0.6));
    walk = 1.0 * (1 - dv); ph = t * 16; crouch = 0.1; c.torso.rotation.x = 0.3;
    for (const s of [0, 1]) ar[s] = dv > 0.5 ? side(c, s, 0.7, 5.0, 1.2) : side(c, s, 1.0, 4.4 + 0.5 * Math.sin(t * 20 + s * 3), 0.4);
    fc = 'terrified'; look = v3(400, 10, -300);
  } else if (t < T.cart[0]) {                                            // L: digging the tunnel, the dig front moving west
    const xf = tunX(t), x = Math.min(TUN.x1 - 1.2, xf + 2.4), a = (t - T.dug[0]) * 3.0, cyc = a - Math.floor(a);
    c.root.position.set(x, TUN.f, -2.6); c.root.rotation.y = -Math.PI / 2; crouch = 0.22; c.torso.rotation.x = 0.3 + 0.2 * Math.sin(cyc * Math.PI * 2);
    const rx = cyc < 0.5 ? lerp(x - 2.2, x - 3.0, cyc * 2) : lerp(x - 3.0, x - 0.6, (cyc - 0.5) * 2), by = TUN.f + (cyc < 0.5 ? 1.4 : 1.4 + 1.8 * Math.sin((cyc - 0.5) * Math.PI));
    W.shovel = t < T.dug[1] ? { blade: v3(Math.max(xf + 0.2, rx), by, -2.6), top: v3(Math.max(xf + 0.2, rx) + 3.2, by + 2.0, -2.4) } : { blade: v3(x - 0.9, TUN.f + 0.05, -3.8), top: v3(x - 0.6, TUN.f + 4.2, -3.9) };
    fc = t < T.dug[1] ? 'focused' : 'happy'; look = t < T.dug[1] ? v3(xf - 2, TUN.f + 2, -2.6) : W.cam.position.clone();
    if (t > T.dug[1]) c.root.rotation.y = yawTo(c.root.position, W.cam.position);
  } else if (t < T.cart[1] + 0.05) {                                     // M: pushing the cart home
    const cx = cartX(t), p = v3(cx - 2.6, TUN.f, -2.5); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2; walk = 0.7; ph = t * 11; crouch = 0.12; c.torso.rotation.x = 0.35;
    ar[0] = v3(cx - 1.0, TUN.f + 2.4, -1.9); ar[1] = v3(cx - 1.0, TUN.f + 2.4, -3.1); fc = 'happy'; look = v3(cx + 4, TUN.f + 2, -2.5);
  } else if (t < T.plug1[0] - 0.24) {                                    // N: the ships aim at the window: the red dot; you duck
    const p = v3(B.x1 - 2.2, B.y0, (W1.z0 + W1.z1) / 2 + 0.6); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    const duck = smooth(T.aim[0] + 0.35, T.aim[0] + 0.6, t); crouch = 0.45 * duck; c.torso.rotation.x = 0.4 * duck;
    for (const s of [0, 1]) ar[s] = duck > 0.5 ? side(c, s, 0.6, 5.2, 0.9) : side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.aim[0] + 0.2 ? 'neutral' : duck < 0.5 ? 'shocked' : 'scared'; look = t < T.aim[0] + 0.3 ? W.cam.position.clone() : W1P.clone().add(v3(10, 0, 0));
  } else if (t < T.fin[1] + 0.16) {                                      // N2: the window turns: you stand aside and watch it go
    const p = v3(B.x0 + 2.6, B.y0, -3.0); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position) + 0.6;
    for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); if (t > T.arrow[0]) ar[1] = side(c, 1, 1.2, 4.6, 1.0);
    fc = t < T.open2[0] ? 'surprised' : 'happy'; look = t < T.arrow[1] ? v3(B.x1, W1.y0 + 0.7, (W1.z0 + W1.z1) / 2) : v3((W2.x0 + W2.x1) / 2, W2.y0 + 0.7, B.z0);
  } else if (t < T.lasers[0]) {                                          // O: at window 2, looking down the beach; then smug at you
    const p = v3(W2P.x, B.y0, B.z0 + 1.5); c.root.position.copy(p);
    const turn = smooth(T.smug - 0.25, T.smug + 0.1, t); c.root.rotation.y = lerp(Math.PI, yawTo(p, W.cam.position) + Math.PI * 2 * (yawTo(p, W.cam.position) < 0 ? 1 : 0), turn);
    if (t < T.fin[1] + 0.1) { c.root.rotation.y = yawTo(p, W.cam.position); for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); fc = 'surprised'; look = v3(ROOM.x, B.y0 + 3, B.z0); }
    else if (turn < 0.5) { ar[0] = side(c, 0, 0.6, 4.3, 1.1); ar[1] = side(c, 1, 0.6, 4.3, 1.1); fc = 'focused'; look = v3(20, 2, -140); }
    else { ar[0] = side(c, 0, 0.75, 2.9, 0.15); ar[1] = side(c, 1, 0.75, 2.9, 0.15); fc = 'smug'; look = W.cam.position.clone(); }
  } else if (t < T.cone[1]) {                                            // P: at window 2 (the lasers outside; the view down the beach)
    const p = v3(W2P.x, B.y0, B.z0 + 1.5); c.root.position.copy(p); c.root.rotation.y = Math.PI;
    ar[0] = side(c, 0, 0.6, 4.3, 1.1); ar[1] = side(c, 1, 0.6, 4.3, 1.1); fc = 'focused'; look = v3(20, 2, -140);
  } else {                                                               // Q-R: the cosy end: on the crate with bread, the gull steals it
    const p = W.seat.clone(); c.root.position.set(p.x, B.y0, p.z + 0.55); c.root.rotation.y = yawTo(p, W.cam.position);
    sitY = W.seatH; c.torso.rotation.x = -0.05;
    const hasBread = t < T.grab;
    ar[1] = hasBread ? side(c, 1, 0.9, 3.6, 1.6) : side(c, 1, 1.1, 4.2 + 0.4 * Math.sin(t * 14), 1.3); ar[0] = side(c, 0, 0.7, 2.8, 1.0);
    if (t > T.cards && t < T.gull[0]) ar[0] = W.cardsP.clone().add(v3(0.3, 0.4, 0.3));
    W.held = hasBread ? { hand: 1, bread: true } : null;
    fc = t < T.gull[0] ? 'happy' : t < T.grab ? 'surprised' : t < T.end - 2.6 ? 'angry' : 'laugh';
    look = t > T.gull[0] && t < T.grab + 0.8 ? (W.gullP ? W.gullP.clone() : null) : W.cam.position.clone();
    if (t > T.grab + 0.5 && t < 59.0) look = v3(W2P.x, W2P.y + 1.5, W2P.z - 4);
  }
  if (walk || crouch) legs(c, ph, walk, crouch);
  if (sitY != null) sit(c, sitY);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (W.shovel) { const { blade, top } = W.shovel; reach(c, 1, lp3(blade, top, 0.62), v3(0, -1, 0.5)); reach(c, 0, lp3(blade, top, 0.94), v3(0, -1, 0.5)); }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
  void tq;
}
const cartX = (t) => lerp(TUN.sc[1] + 4, TUN.sb[0] - 5, easeInOut(arc(t, T.cart[0], T.cart[1])));

// ---- the set at t ----
function setAt(t, tq) {
  const wd = W.wd, bk = W.bk;
  wd.setPit(pitD(t));
  // water in the foxhole: from the wave to the walls sliding in
  { const on = t >= T.fill[0] - 0.05 && t < T.slide[0] + 0.5; W.pitWater.visible = on;
    if (on) { const d = pitD(t), yb = groundS(FH.x, -1.6) - FH.d * d, full = yb + FH.d * d * 0.82, L = t < T.slide[0] ? lerp(yb + 0.2, full, easeOut(arc(t, T.fill[0], T.fill[1]))) : lerp(full, yb + 0.3, arc(t, T.slide[0], T.slide[0] + 0.5));
      setFrustum(W.pitWater.geometry, d, yb, Math.min(L, groundS(FH.x, 0) - 0.15)); } }
  // the sea, foam
  const L = seaAt(t); wd.setSea(L); wd.setFoam(L, t); wd.flow(t);
  // the bunker: lookout (formwork + pour), then the thick hideout
  const lk = lookoutOn(tq), hd = thick(tq);
  bk.look.visible = lk; bk.hide.visible = hd;
  if (lk) { const u = easeOut(arc(t, T.pour[0], T.pour[1])); bk.look.scale.set(1, Math.max(1e-3, u), 1); bk.look.position.y = PAD * (1 - Math.max(1e-3, u)); }
  W.form.visible = tq >= T.form[0] && tq < T.unform[1]; if (W.form.visible) { const k = tq < T.unform[0] ? pop(t - T.form[0], 0.18, 1.06) : 1 - easeInOut(arc(t, T.unform[0], T.unform[1])); W.form.scale.set(1, Math.max(1e-3, k), 1); W.form.position.y = PAD * (1 - Math.max(1e-3, k)); }
  if (hd) {
    // the walls grow outward from the room, the roof drops on
    const g = easeOut(arc(t, T.rise[0], T.rise[1])), gg = Math.max(0.02, g);
    const sx = (o, ax, pivot, k) => { const p0 = (o.userData.p0 ??= o.position.clone()); o.scale[ax] = k; o.position[ax] = pivot + (p0[ax] - pivot) * k; };
    sx(bk.wallW, 'x', B.x0, gg); sx(bk.wallE, 'x', B.x1, gg); sx(bk.wallB, 'z', B.z0, gg);
    bk.roof.visible = tq >= T.roof[0]; bk.roof.position.y = (bk.roof.userData.p0 ??= bk.roof.position.clone()).y + Math.max(0, 14 * (1 - easeIn2(arc(t, T.roof[0], T.roof[1]))));
    bk.front.visible = !W.cut && tq >= T.roof[1];
    bk.plug1.visible = tq >= T.plug1[0]; bk.plug1.scale.set(1, 1, Math.max(1e-3, easeOut(arc(t, T.plug1[0], T.plug1[1]))));
    bk.plug2.visible = tq < T.open2[1]; bk.plug2.scale.set(Math.max(1e-3, 1 - easeOut(arc(t, T.open2[0], T.open2[1]))), 1, 1);
    bk.fin.visible = tq >= T.fin[0]; sx(bk.fin, 'y', PAD, Math.max(1e-3, easeOut(arc(t, T.fin[0], T.fin[1]))));
    const dug = tq >= T.dug[0]; bk.floorA.visible = !dug; bk.floorB.visible = dug;
  }
  bk.light.intensity = hd && tq >= T.roof[1] ? 34 : lk ? 0 : 0; bk.bulb.visible = hd && tq >= T.roof[1];
  // the mound and its grass
  W.mnd.set(easeInOut(arc(t, T.bury[0], T.bury[1])), win2(tq));
  { const g = W.mGrass, on = tq >= T.grass[0]; g.visible = on; if (on) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); W.mnd.grassList.forEach((p, i) => { const k = pop(t - (T.grass[0] + p.t * (T.grass[1] - T.grass[0])), 0.14, 1.15), y = PAD - 0.3 + W.mnd.h(p.x, p.z, win2(tq));
      M.compose(v3(p.x, y, p.z), q.setFromAxisAngle(v3(0, 1, 0), p.ry), v3(1, 1, 1).multiplyScalar(S * p.s * Math.max(1e-3, k))); for (const im of g.children) im.setMatrixAt(i, M); }); for (const im of g.children) im.instanceMatrix.needsUpdate = true; } }
  // the tunnel
  { const on = tq >= T.dug[0]; const xf = tunX(t); wd.setShafts(on && tq >= T.dug[0], on && tq >= T.dug[1] - 0.1);
    const n = W.tun.cols.filter((x) => x >= xf).length; W.tun.inside.geometry.setDrawRange(0, n * 18);
    W.tun.cover.geometry.setDrawRange(0, Math.max(0, W.tun.cols.length - 1 - n) * 6 + 6 * (on ? 0 : 1) * 0);
    if (!on) W.tun.cover.geometry.setDrawRange(0, (W.tun.cols.length - 1) * 6);
    W.tun.frames.forEach((f) => { f.visible = on && f.userData.x >= xf + 0.5; });
    W.tun.rails.visible = on; W.tun.rails.children.forEach((r) => { r.visible = r.userData.x >= xf + 0.6; });
    W.tun.ladders.forEach((l, i) => { l.visible = i === 0 ? on : on && tq >= T.dug[1]; });
    W.tun.lights.forEach((b) => { b.visible = on && b.userData.x >= xf + 1; });
    W.cart.visible = tq >= T.dug[1] - 0.05; W.cart.position.set(tq < T.cart[0] ? cartX(T.cart[0]) : cartX(t), TUN.f + 0.2, -2.5);
    W.hatchC.visible = on && tq >= T.dug[1]; }
  // props in the room
  W.seatBox.visible = hd; W.mgRig.visible = tq >= T.mono3[1] && tq < T.plug1[0] - 0.24 && hd; W.ammo.visible = W.mgRig.visible;
  W.stove.visible = tq >= T.stove; W.stove.scale.setScalar(Math.max(1e-3, pop(t - T.stove, 0.16, 1.12))); W.stove.light.intensity = tq >= T.stove ? 9 : 0;
  W.cards.visible = tq >= T.cards; W.cards.scale.setScalar(Math.max(1e-3, pop(t - T.cards, 0.14, 1.2)));
  W.bread.visible = !!(W.held && W.held.bread) || (tq >= T.grab && tq < T.gull[1]);
  // the tank: off the boat, up the beach; stuck on a hedgehog for the tank-trap beat
  { const tk = W.tank; tk.visible = tq >= T.boat[0] && tq < T.plant[0] - 0.2 && !(tq > T.drive[1] + 0.15 && tq < T.spread[0] - 0.2);
    let x, y, pitch = 0;
    if (tq < T.roll[0]) { x = boatX(t) - 1; y = W.boatDeck + boatBob(t); }
    else if (tq < T.drive[1] + 0.5) { const u = arc(t, T.roll[0], T.drive[1]); x = lerp(boatX(T.roll[0]) - 1, -2, easeInOut(u)); y = Math.max(seaGround(x), 0); pitch = tq < T.roll[1] ? -0.25 * Math.sin(Math.PI * arc(t, T.roll[0], T.roll[1])) : 0; }
    else { x = TRAPX + 2.2; y = groundS(x, TANKZ) + 3.2; pitch = 0.42; }
    const z = tq < T.drive[1] + 0.5 ? -76 : TANKZ;
    tk.position.set(x, y, z); tk.rotation.set(0, -Math.PI / 2, 0); tk.rotateX(pitch * (tq < T.drive[1] + 0.5 ? 1 : -1));
    const spin = tq > T.mono4[0] - 1 ? t * 9 : arc(t, T.roll[0], T.drive[1]) * 40; for (const w of W.tankWheels) w.rotation.x = spin;
    W.tankTurret.rotation.y = tq > T.mono4[0] - 1 ? 0.3 * Math.sin(t * 2) : 0; }
  // the landing boats
  { const b = W.boat; b.visible = (tq >= T.boat[0] && tq < T.drive[1] + 0.6) || (tq >= T.float[0] - 0.4 && tq < T.plant[0]);
    if (tq < T.drive[1] + 0.6) { b.position.set(boatX(t), boatBob(t), -76); W.ramp.rotation.x = W.ramp0 + W.rampSign * 1.25 * easeOut(arc(t, T.ramp[0], T.ramp[1])); }
    else { b.position.set(lerp(110, -6, arc(t, T.float[0] - 0.4, T.float[1] + 0.3)), L + boatBob(t) - 0.2, -42); W.ramp.rotation.x = W.ramp0; } }
  W.boats2.forEach((b, i) => { b.visible = tq >= T.cone[0] - 2.3 && tq < T.stove; const [x, z] = BOATS2[i]; b.position.set(x - 6 * (1 - easeOut(arc(t, T.cone[0] - 0.4 + i * 0.35, T.cone[0] + 0.6 + i * 0.35))), 0.2 + 0.15 * Math.sin(t * 2 + i), z); });
  // the hedgehogs: three beams by the welder, then the X; then rows across the sand
  { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    for (const h of HHOG) { if (tq < h.t0) continue; const s = Math.max(1e-3, pop(t - h.t0, 0.14, 1.15)); M.compose(v3(h.x, groundS(h.x, h.z) - 0.3, h.z), q.setFromAxisAngle(v3(0, 1, 0), h.ry), v3(s, s, s)); W.hog.setMatrixAt(k++, M); }
    if (tq >= T.spread[0] - 0.05) { M.compose(v3(TRAPX, groundS(TRAPX, TANKZ) - 0.3, TANKZ), q.setFromAxisAngle(v3(0, 1, 0), 0.4), v3(1, 1, 1)); W.hog.setMatrixAt(k++, M); }
    W.hog.count = k; W.hog.instanceMatrix.needsUpdate = true;
    // the welding set: three beams on the sand, flying into the X
    const wOn = tq >= T.beams[0] && tq < T.spread[0] + 1.2; W.weldX.visible = wOn && tq >= T.cross[1]; W.weldBeams.forEach((bm, i) => { bm.visible = wOn && tq >= T.beams[i] && tq < T.cross[1];
      const lie = W.beamLie[i], up = W.beamUp[i], u = easeInOut(arc(t, T.cross[0] + i * 0.06, T.cross[1])), s = Math.max(1e-3, pop(t - T.beams[i], 0.14, 1.1));
      bm.position.copy(lp3(lie.p, up.p, u)); bm.position.y += 2.5 * Math.sin(Math.PI * u); bm.quaternion.copy(lie.q).slerp(up.q, u); bm.scale.setScalar(s); }); }
  // the poles and mines
  { const show = tq >= T.plant[0] - 0.2 && tq < T.fire[0] - 0.3 || tq >= T.cone[0] - 2.3 || tq >= T.end - 2.8;
    W.poles.forEach((p, i) => { const P0 = POLES[i]; p.visible = show && (i === 0 ? tq >= T.plant[0] : tq >= P0.t0);
      const s = i === 0 ? 1 : Math.max(1e-3, pop(t - P0.t0, 0.14, 1.08)); p.scale.set(1, s, 1);
      p.mine.visible = tq >= P0.tm; p.mine.scale.setScalar(Math.max(1e-3, pop(t - P0.tm, 0.12, 1.25)) / Math.max(s, 1e-3) * (s > 0.01 ? 1 : 0) || 1e-3);
      if (i === 0) { const u = arc(t, T.plant[0], T.plant[1]); p.position.set(POLE0.x, groundS(POLE0.x, POLE0.z) - 1.2 + 1.6 * (1 - easeIn2(u)) * (u < 1 ? 1 : 0) + (u < 0.4 ? 1.6 * u : 0), POLE0.z); } }); }
  // the machine gun's barrel shakes when firing
  { const f = tq > T.fire[0] && tq < T.fire[1]; W.mgGun.position.x = W.mgGun0 + (f ? -0.06 * Math.abs(Math.sin(t * 90)) : 0); }
  // the ships bob; the hero ship's turrets turn
  W.ships.forEach((s, i) => { const [x, z, yw] = SHIPS[i]; s.position.set(x, 0.6 * Math.sin(t * 0.7 + i), z); s.rotation.set(0.012 * Math.sin(t * 0.9 + i), yw, 0.01 * Math.sin(t * 0.6 + i * 2)); });
  // the gull
  poseGull(t, tq);
}
const easeIn2 = (u) => u * u;
const boatX = (t) => lerp(140, 33, easeOut(arc(t, T.boat[0], T.boat[1])));
const boatBob = (t) => 0.18 * Math.sin(t * 2.2);
const seaGround = (x) => Math.max(profile(x), 0);

// the water in the foxhole: a frustum inside the pit's walls (opaque), level L
function setFrustum(g, d, yb, L) {
  const h = Math.max(0.01, FH.d * d), q = clamp((L - yb) / h), o = 0.06;
  const xb = FH.wb + o, xt = FH.wb + (FH.wt - FH.wb) * q + o, zb = FH.zb + o, zt = FH.zb + (FH.zt - FH.zb) * q + o;
  const c = [[FH.x - xb, yb, -zb], [FH.x + xb, yb, -zb], [FH.x + xb, yb, 0], [FH.x - xb, yb, 0], [FH.x - xt, L, -zt], [FH.x + xt, L, -zt], [FH.x + xt, L, 0], [FH.x - xt, L, 0]];
  const F = [[4, 7, 6, 5], [3, 2, 6, 7], [0, 4, 5, 1], [0, 3, 7, 4], [1, 5, 6, 2]];
  const P = g.attributes.position; let k = 0;
  for (const [a, b, cc, d2] of F) for (const i of [a, b, cc, a, cc, d2]) { P.setXYZ(k++, ...c[i]); }
  P.needsUpdate = true; g.computeVertexNormals();
}

// ---- the gull: in through window 2, onto your hand, off with the bread ----
function poseGull(t, tq) {
  const gl = W.gull; gl.root.visible = false; W.gullP = null;
  const flyAt = (u) => { // path: outside -> in through window 2 -> to your hand -> back out
    const a = v3(W2P.x - 6, W2P.y + 7, W2P.z - 26), b = v3(W2P.x, W2P.y + 0.7, W2P.z - 1.0), c = W.handP ? W.handP.clone().add(v3(0, 0.4, 0)) : ROOM.clone().add(v3(0, 4, 2));
    if (u < 0.5) return lp3(a, b, easeInOut(u / 0.5));
    return lp3(b, c, easeOut((u - 0.5) / 0.5));
  };
  let p, clip = 'Fly', yaw = 0, rate = 1.4;
  if (tq >= T.gull[0] && tq < T.grab + 0.25) { const u = arc(t, T.gull[0], T.grab); p = flyAt(u); const p2 = flyAt(Math.min(1, u + 0.02)); yaw = Math.atan2(p2.x - p.x, p2.z - p.z); if (u >= 1) { clip = 'Fly'; } }
  else if (tq >= T.grab + 0.25 && tq < T.gull[1] + 0.6) { const u = arc(t, T.grab + 0.25, T.gull[1] + 0.4), a = (W.handP || ROOM).clone().add(v3(0, 0.5, 0)), b = v3(W2P.x, W2P.y + 0.8, W2P.z - 0.4), c = v3(W2P.x + 8, W2P.y + 9, W2P.z - 30);
    p = u < 0.4 ? lp3(a, b, easeInOut(u / 0.4)) : lp3(b, c, easeIn2((u - 0.4) / 0.6)); const q2 = u < 0.4 ? b : c; yaw = Math.atan2(q2.x - p.x, q2.z - p.z); }
  else if (tq >= T.end - 2.6) { const u = (t - (T.end - 2.6)) / 2.6; p = v3(-20 + 30 * u, 30 + 2 * Math.sin(t * 2), -30 - 10 * u); yaw = 1.4; }
  else return;
  gl.root.visible = true; gl.root.position.copy(p); gl.root.rotation.set(0, yaw + W.gullYaw, 0);
  for (const k of Object.keys(gl.acts)) { const a = gl.acts[k]; a.weight = k === clip ? 1 : 0; a.time = ((t * rate) % a.getClip().duration + a.getClip().duration) % a.getClip().duration; }
  gl.mixer.update(0); W.gullP = p.clone();
  // the bread in its beak after the grab
  if (tq >= T.grab && W.bread.visible) { gl.root.updateMatrixWorld(true); const hd = gl.head ? gl.head.getWorldPosition(v3()) : p.clone(); W.bread.position.copy(hd).add(v3(0, -0.15, 0)); W.bread.rotation.set(0, yaw, 0.3); }
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], sp = [], dirt = [], fire = [];
  const emit = (t0, t1, rate, fn, list = sl) => { const a = Math.max(t0, t - 4.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  // digging: sand thrown out of the foxhole
  emit(T.dig[0] + 0.2, T.dig[1], 2.6, (t0) => ({ t0: t0 + 0.3, at: v3(FH.x + 1.6, groundS(FH.x, -1) + 0.3, -1.4), n: 16, speed: 4, up: 9, size: 0.9, ring: false }), dirt);
  // the warships fire: muzzle flashes and smoke at sea, shells landing in the water
  for (const [t0, i] of [[T.fire0, 0], [T.fire0 + 0.18, 1], [T.fire0 + 0.35, 2]]) { const [x, z] = SHIPS[i]; fire.push({ t0, pos: v3(x - 20, 14, z + 30), size: 26 }); sl.push({ t0, pos: v3(x - 20, 16, z + 30), vel: v3(-10, 6, 0), size: 24, grow: 3, dur: 3, color: '#cfd2d6', alpha: 0.7 }); }
  for (const [t0, x, z] of [[T.fire0 + 0.45, 120, -60], [T.fire0 + 0.6, 90, -140], [T.fire0 + 0.8, 160, -30]]) sp.push({ t0, at: v3(x, 0, z), n: 60, speed: 6, up: 30, size: 3.2, ring: 4 });
  // ships' funnels smoke all the time (pure: a puff stream)
  W.ships.forEach((s, i) => { emit(t - 3, t, 2.5, (t0, k) => ({ t0, pos: v3(SHIPS[i][0] + (i % 2 ? 10 : -10), 44, SHIPS[i][1]), vel: v3(-14, 8, 4), size: 14, grow: 2.4, dur: 3.2, color: '#4a4c50', alpha: 0.45, rise: 3 }), sl); });
  // the wave: a breaking crest rolling in, the splash in the hole
  sp.push({ t0: T.fill[0] - 0.05, at: v3(FH.x + 2, groundS(FH.x, 0), -2), n: 140, speed: 6, up: 14, size: 1.3, ring: 2.2 });
  sp.push({ t0: T.wave2, at: v3(FH.x + 4, 0.6, -3), n: 60, speed: 4, up: 8, size: 1.0, ring: 1.6 });
  // the walls slide: dust
  emit(T.slide[0], T.slide[1], 10, (t0, k) => ({ t0, pos: v3(FH.x + (R1(k) - 0.5) * 7, groundS(FH.x, -2) + 0.3, -2 + (R1(k + 1) - 0.5) * 3), vel: v3((R1(k + 2) - 0.5) * 2, 1, 0), size: 1.4, grow: 2, dur: 1.0, color: '#e3c99a', alpha: 0.45 }));
  // the pour: grey slurry from a chute, the walls' tops splashing
  emit(T.pour[0], T.pour[1], 24, (t0, k) => ({ t0, pos: v3(lerp(B.x0, B.x1, R1(k)), B.y1 + 0.4, -R1(k + 3) * 9), vel: v3(0, 1, 0), size: 1.1, grow: 1.8, dur: 0.6, color: '#b9bdc0', alpha: 0.6 }));
  // the blast: fireball, chunks, smoke
  fire.push({ t0: T.hit, pos: v3((B.x0 + B.x1) / 2, B.y0 + 3, -4.5), size: 34, big: true });
  for (let j = 0; j < 26; j++) sl.push({ t0: T.hit + 0.04 * (j % 5), pos: v3((B.x0 + B.x1) / 2 + (R1(j) - 0.5) * 10, B.y0 + 2 + R1(j + 3) * 5, -4.5 + (R1(j + 6) - 0.5) * 8), vel: v3((R1(j + 1) - 0.5) * 18, 9 + R1(j + 2) * 10, (R1(j + 4) - 0.5) * 12), size: 5 + R1(j + 5) * 5, grow: 2.5, dur: 2.6, color: j % 3 ? '#3b3c3f' : '#8a8c8f', alpha: 0.75 });
  // the walls going up, the roof landing, the mound settling: dust
  for (let j = 0; j < 10; j++) sl.push({ t0: T.roof[1], pos: v3(lerp(B.x0 - 5, B.x1 + 5, j / 9), B.y1 + 5.2, -0.5), vel: v3((j - 4.5) * 0.6, 2, 1.5), size: 2.2, grow: 2.4, dur: 1.2, color: '#cfd1d3', alpha: 0.5 });
  emit(T.bury[0], T.bury[1], 14, (t0, k) => ({ t0, pos: v3(-36 + (R1(k) - 0.5) * 40, PAD + 4 + R1(k + 1) * 8, -R1(k + 2) * 14), vel: v3((R1(k + 3) - 0.5) * 4, 2, 2), size: 3, grow: 2, dur: 1.2, color: '#ecd6a4', alpha: 0.45 }));
  // the tank: spray off the ramp, sand behind the tracks
  sp.push({ t0: T.ramp[1], at: v3(boatX(T.ramp[1]) - 7, 0.1, -76), n: 80, speed: 6, up: 9, size: 1.3, ring: 3 });
  emit(T.roll[0], T.drive[1], 14, (t0, k) => { const x = lerp(boatX(T.roll[0]) - 1, -2, easeInOut(arc(t0, T.roll[0], T.drive[1]))); return { t0, pos: v3(x + 8, Math.max(profile(x + 8), 0) + 0.6, -76 + (k % 2 ? 4.5 : -4.5)), vel: v3(4, 2.5, 0), size: 2.2, grow: 2.2, dur: 1.2, color: x > 30 ? '#e9f6ff' : '#e6cc98', alpha: 0.55 }; });
  // the stuck tank: exhaust, sand kicked by the spinning tracks
  emit(T.mono4[0] - 0.4, T.mono4[1] + 0.3, 14, (t0, k) => ({ t0, pos: v3(TRAPX + 9, groundS(TRAPX + 9, TANKZ) + 1.2, TANKZ + (k % 2 ? 4 : -4)), vel: v3(5, 3, 0), size: 2.2, grow: 2, dur: 1.1, color: k % 3 ? '#e6cc98' : '#5c5e62', alpha: 0.5 }));
  // welding: sparks (hot chunks) + glare light handled in vfx
  for (const [a, b] of T.weld) emit(a, b, 18, (t0) => ({ t0, at: WELD.clone().add(v3(0, t0 < T.cross[0] ? 0.6 : 3.0, 0)), n: 10, speed: 5, up: 6, size: 0.35, ring: false }), W.sparkList);
  // the hedgehogs land: a puff each
  for (const h of HHOG) if (t - h.t0 > -0.1 && t - h.t0 < 1.0) sl.push({ t0: h.t0, pos: v3(h.x, groundS(h.x, h.z) + 0.5, h.z), vel: v3(0, 1.5, 0), size: 2.2, grow: 2.2, dur: 0.8, color: '#ecd6a4', alpha: 0.45 });
  // high tide: the boat's bow wave
  emit(T.float[0], T.float[1], 10, (t0) => ({ t0, at: v3(lerp(110, -6, arc(t0, T.float[0] - 0.4, T.float[1] + 0.3)) - 9, HIGH_TIDE, -42 + (R1(t0 * 9) - 0.5) * 4), n: 8, speed: 3, up: 4, size: 0.8, ring: 1.2 }), sp);
  // the poles: a splash as each goes in; the planted one's thump
  sp.push({ t0: T.plant[1] - 0.05, at: v3(POLE0.x, 0, POLE0.z), n: 40, speed: 3.5, up: 6, size: 0.9, ring: 1.5 });
  for (const p of POLES.slice(1)) sp.push({ t0: p.t0, at: v3(p.x, 0, p.z), n: 12, speed: 2.5, up: 4, size: 0.7, ring: 1.0 });
  // the machine gun: smoke out of the window; brass falls
  emit(T.fire[0], T.fire[1], 16, (t0, k) => ({ t0, pos: W1P.clone().add(v3(1.5, 0.7, (R1(k) - 0.5))), vel: v3(4, 1, 0), size: 1.2, grow: 2.2, dur: 0.8, color: '#e0e2e4', alpha: 0.5 }));
  // bullets on the open sand
  emit(T.dash[0] + 0.05, T.dash[1], 9, (t0, k) => { const u = arc(t0, T.dash[0], T.dash[1]), x = lerp(-44, -80, u) + (R1(k) - 0.5) * 9, z = DZ + (R1(k + 5) - 0.5) * 10; return { t0, at: v3(x, groundS(x, z), z), n: 10, speed: 2.5, up: 8, size: 0.6, ring: false }; }, dirt);
  // tunnel digging: dirt from the front
  emit(T.dug[0], T.dug[1], 3, (t0) => ({ t0: t0 + 0.25, at: v3(tunX(t0) + 0.5, TUN.f + 1.2, -2.6), n: 10, speed: 3, up: 5, size: 0.8, ring: false }), dirt);
  // the turn: sand puffs where the window was and where it opens; the fin
  for (const [t0, p] of [[T.plug1[0], W1P.clone().add(v3(1, 0.8, 0))], [T.open2[0], W2P.clone().add(v3(0, 0.8, -1))]]) for (let j = 0; j < 8; j++) sl.push({ t0, pos: p.clone().add(v3((R1(j) - 0.5) * 3, R1(j + 1) * 2, (R1(j + 2) - 0.5) * 3)), vel: v3((R1(j + 3) - 0.5) * 3, 2, (R1(j + 4) - 0.5) * 3), size: 2.4, grow: 2, dur: 1, color: '#ecd6a4', alpha: 0.5 });
  for (let j = 0; j < 10; j++) sl.push({ t0: T.fin[0], pos: v3(lerp(FIN.x0, FIN.x1, R1(j)), PAD + 1, lerp(FIN.z0, FIN.z1, R1(j + 2))), vel: v3((R1(j + 3) - 0.5) * 5, 2.5, (R1(j + 4) - 0.5) * 5), size: 2.6, grow: 2.2, dur: 1.2, color: '#ecd6a4', alpha: 0.5 });
  // the lasers' hits on the fin / the mound: little sparks of sand
  for (let j = 0; j < 4; j++) dirt.push({ t0: T.lasers[0] + 0.15 + j * 0.25, at: W.laserHits[j % W.laserHits.length], n: 10, speed: 2, up: 4, size: 0.6, ring: false });
  // the stove: a puff; the gull: feathers when it grabs
  for (let j = 0; j < 6; j++) sl.push({ t0: T.stove, pos: W.stove.position.clone().add(v3((R1(j) - 0.5) * 2, 1, (R1(j + 3) - 0.5) * 2)), vel: v3((R1(j + 1) - 0.5) * 3, 1, (R1(j + 2) - 0.5) * 3), size: 1, grow: 2, dur: 0.7, color: '#e9e2d4', alpha: 0.45 });
  W.smoke.set(t, sl); W.splash.set(t, sp); W.dirt.set(t, dirt, 40); W.sparks.set(t, W.sparkList, 30); W.sparkList.length = 0;
  // fireballs (emissive cores; hard on and off)
  W.fireballs.forEach((f, i) => { const e = fire[i]; f.visible = !!e && t >= e.t0 && t < e.t0 + (e.big ? 0.75 : 0.25); if (!f.visible) return; const a = (t - e.t0) / (e.big ? 0.75 : 0.25); f.position.copy(e.pos); f.scale.setScalar(e.size * (0.35 + 0.65 * easeOut(a)) * (e.big ? 1 : 0.5)); f.material.emissiveIntensity = 4 * (1 - a) + 0.6; });
  // the blast's chunks: the lookout in pieces
  { const on = tq >= T.hit && tq < T.hit + 2.4, M = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    if (on) { const a = t - T.hit; for (let j = 0; j < 70; j++) { const d = v3(R1(j) - 0.4, 0.5 + R1(j + 1), R1(j + 2) - 0.5).normalize(), sp0 = 10 + R1(j + 3) * 18, p = v3(lerp(B.x0, B.x1, R1(j + 4)), B.y0 + R1(j + 5) * 6, -R1(j + 6) * 9);
      p.addScaledVector(d, sp0 * a); p.y -= 0.5 * 40 * a * a; const g = groundS(p.x, p.z) + 0.3; if (p.y < g) p.y = g; q.setFromEuler(new THREE.Euler(a * (3 + j % 5), a * (2 + j % 3), 0)); M.compose(p, q, v3(1, 1, 1).multiplyScalar(0.6 + R1(j + 7) * 1.4)); W.chunks.setMatrixAt(k++, M); } }
    W.chunks.count = k; W.chunks.instanceMatrix.needsUpdate = true; }
  // the shell in flight (a hot tracer), the MG tracers, the bullets, the lasers, the vision cone
  { const sh = W.shell; sh.visible = tq >= T.shot && tq < T.hit; if (sh.visible) { const u = arc(t, T.shot, T.hit), a = v3(SHIPS[HERO][0] - 20, 20, SHIPS[HERO][1] + 20), b = v3((B.x0 + B.x1) / 2, B.y0 + 3, -4.5); const p = lp3(a, b, u); p.y += 60 * Math.sin(Math.PI * u); const p2 = lp3(a, b, Math.min(1, u + 0.01)); p2.y += 60 * Math.sin(Math.PI * Math.min(1, u + 0.01)); sh.position.copy(p); sh.quaternion.setFromUnitVectors(v3(0, 1, 0), p2.sub(p).normalize()); } }
  { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0; const f = tq > T.fire[0] && tq < T.fire[1];
    if (f) for (let j = 0; j < 4; j++) { const ph = ((t * 11 + j * 0.25) % 1), p = W1P.clone().add(v3(1 + ph * 60, 0.7 + ph * 1.5, (R1(j) - 0.5) * 2 * ph)); q.setFromUnitVectors(v3(0, 1, 0), v3(1, 0.02, 0)); M.compose(p, q, v3(1, 1, 1)); W.tracers.setMatrixAt(k++, M); }
    if (tq > T.dash[0] && tq < T.dash[1]) for (let j = 0; j < 5; j++) { const t0 = Math.floor(t * 9 - j) / 9, ph = (t - t0) * 2.5, u = arc(t0, T.dash[0], T.dash[1]), tgt = v3(lerp(-44, -80, u) + (R1(j + t0 * 31) - 0.5) * 9, 9, DZ); const src = v3(300, 40, -260); if (ph > 1) continue; const p = lp3(src, tgt, ph); q.setFromUnitVectors(v3(0, 1, 0), tgt.clone().sub(src).normalize()); M.compose(p, q, v3(1, 1, 1)); W.tracers.setMatrixAt(k++, M); }
    W.tracers.count = k; W.tracers.instanceMatrix.needsUpdate = true; }
  W.lasers.forEach((l, i) => { const aim = tq >= T.aim[0] && tq < T.plug1[0] - 0.2 && i === 0, wall = tq >= T.lasers[0] && tq < T.lasers[1]; l.visible = aim || wall;
    if (!l.visible) return; const src = v3(SHIPS[i % SHIPS.length][0] - 20, 22, SHIPS[i % SHIPS.length][1] + 10), dst = aim ? v3(B.x0 + 0.1, W1.y0 + 0.7 + 0.15 * Math.sin(t * 7), (W1.z0 + W1.z1) / 2 + 0.2 * Math.cos(t * 5)) : W.laserHits[i % W.laserHits.length].clone().add(v3(0.3 * Math.sin(t * 6 + i), 0.3 * Math.cos(t * 5 + i), 0));
    const d = dst.clone().sub(src), Ln = aim ? d.length() * clamp((t - T.aim[0]) / 0.25) : d.length(); l.position.copy(src).addScaledVector(d.normalize(), Ln / 2); l.quaternion.setFromUnitVectors(v3(0, 1, 0), d); l.scale.set(1, Ln, 1); });
  W.dot.visible = tq >= T.aim[0] + 0.25 && tq < T.plug1[0] - 0.2; if (W.dot.visible) W.dot.position.set(B.x0 + 0.05, W1.y0 + 0.7 + 0.15 * Math.sin(t * 7), (W1.z0 + W1.z1) / 2 + 0.2 * Math.cos(t * 5));
  W.cone.visible = tq >= T.cone[0] && tq < T.cone[1]; if (W.cone.visible) { const u = easeOut(arc(t, T.cone[0], T.cone[0] + 0.35)); W.cone.scale.set(u, u, u);  }
  // the white arrows: your height vs the wall; the window turning sideways
  W.arrowTall.visible = tq >= T.tall[0] + 0.1 && tq < T.tall[1]; W.arrowWall.visible = tq >= T.tall[0] + 0.45 && tq < T.tall[1];
  W.arrowTurn.visible = tq >= T.arrow[0] && tq < T.fin[1] + 0.2; if (W.arrowTurn.visible) { const u = Math.max(0.05, easeInOut(arc(t, T.arrow[0], T.arrow[1]))); const pts = W.turnPts(u); W.arrowTurn.set(pts, 0.16); }
}

// ---- the VFX layer: one impact frame pair (the blast), focus lines on the gags, the weld glare ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, v3((B.x0 + B.x1) / 2, B.y0 + 3, -4.5), cam); }
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  const f = (a, d, s, cx, cy) => { if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,255,255,0.45)', cx, cy, inner: 0.6 }); };
  f(T.hit + 0.04, 0.4, 0.7, 0.5, 0.45); f(T.fill[0], 0.35, 0.5, 0.5, 0.5); f(T.roof[1], 0.3, 0.45, 0.5, 0.4); f(T.grab, 0.35, 0.55, 0.5, 0.5); f(T.aim[0] + 0.25, 0.35, 0.5, 0.5, 0.45);
  if (tq > T.dash[0] && tq < T.dash[1]) Object.assign(afx, { streak: 0.35, color: 'rgba(255,255,255,0.35)' });
  W.afx.set(t, afx);
  W.weldLight.intensity = W.torchOn ? 26 + 10 * Math.sin(t * 60) : 0; W.weldLight.position.copy(WELD).add(v3(0, tq < T.cross[0] ? 1.0 : 3.4, 0.4));
  W.mgLight.intensity = tq > T.fire[0] && tq < T.fire[1] && Math.sin(t * 70) > 0 ? 30 : 0;
  W.flashM.visible = W.mgLight.intensity > 0; if (W.flashM.visible) { W.flashM.position.copy(W.mgMuzzle); W.flashM.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(t * 53))); }
  W.fireLight.intensity = tq >= T.hit && tq < T.hit + 0.6 ? 80 * (1 - (t - T.hit) / 0.6) : 0;
  W.motes.material.uniforms.uT.value = t;
}

// ---- shots (cut: the diorama's section shows; else the world runs on past z = 0) ----
function shots() {
  const Sx = [], add = (name, t0, cut, f) => { const x = { name, cut, t0: () => t0, t1: () => 0 }; x.f = (u) => f(u, t0 + u * (x.t1() - t0)); Sx.push(x); };
  // fr: frame a target from distance d, yaw (0 = from +z, the cut's front; negative = from the -x side), pitch (up), fov
  const fr = (tg, d, yaw, pitch, fov = 60) => ({ pos: tg.clone().add(v3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d)), look: tg, fov });
  const runX = (t) => lerp(-12, -35.5, arc(t, T.run[0], T.run[1]));
  add('dig', 0, true, (u) => fr(v3(8.5, -0.8, -2.2), 21 - u * 2, -0.55, 0.2));
  add('foxhole', T.mono1[0], true, (u) => fr(v3(8.2, -1.8, -2.2), 15.5 - u * 0.8, -0.45, 0.17));
  add('wave', T.mono1[1], true, (u) => fr(v3(8.6, -1.6, -2.2), 19 - u * 2, -0.62, 0.2));
  add('run', T.run[0], true, (u, t) => fr(v3(runX(t), groundS(runX(t), -4) + 2.6, -4), 20, -0.15, 0.16));
  add('form', T.form[0] - 0.1, true, (u) => fr(v3(-36.3, 11.6, -4.5), 23 - u * 2, -0.35, 0.24));
  add('lookout', T.mono2[0], true, (u) => fr(v3(-36.3, 11.6, -4.6), 14.5 - u * 0.6, -0.15, 0.1));
  add('sea', T.sea, false, (u) => ({ pos: v3(26 + u * 4, 4.0, -30), look: v3(600, 25, -420), fov: 34 }));
  add('guns', T.guns[0], false, (u) => ({ pos: v3(SHIPS[HERO][0] - 140 - u * 10, 26, SHIPS[HERO][1] + 160), look: v3(SHIPS[HERO][0], 16, SHIPS[HERO][1] + 20), fov: 40 }));
  add('blast', T.shot + 0.2, true, (u) => fr(v3(-36.3, 12.4, -4.5), 30 + u * 3, -0.5, 0.22));
  add('thick', T.land + 0.05, true, (u) => fr(v3(-36.3, 13.2, -5), 27 - u * 1.5, -0.35, 0.2));
  add('tall', T.tall[0], true, (u) => fr(v3(-34.6, 12.8, -4), 19 - u * 0.6, -0.22, 0.12));
  add('bury', T.bury[0] - 0.05, true, (u) => fr(v3(-37, 14.5, -6), 42 + u * 3, -0.5, 0.1));
  add('dune', T.dune, false, (u) => fr(v3(-38, 13, -8), 70 - u * 4, 1.0, 0.3, 50));
  add('hideout', T.mono3[0], true, (u) => fr(v3(-36.3, 12.3, -4.6), 13.5 - u * 0.5, -0.12, 0.05));
  add('tanks', T.mono3[1], false, (u) => fr(v3(30, 3, -76), 66 - u * 6, -1.15, 0.1, 50));
  add('drive', T.drive[0], false, (u, t) => { const x = lerp(boatX(T.roll[0]) - 1, -2, easeInOut(arc(t, T.roll[0], T.drive[1]))); return fr(v3(x, 3, -76), 34, -0.75, 0.14, 56); });
  add('weld', T.weld[0][0] - 0.3, false, (u) => fr(v3(14.2, 2.2, -34), 18 - u * 1.5, 0.22, 0.3, 58));
  add('spread', T.spread[0] - 0.16, false, (u) => ({ pos: v3(-14 - u * 2, 26 + u * 3, 16 + u * 4), look: v3(20, 0, -70), fov: 58 }));
  add('trap', T.mono4[0], false, (u) => ({ pos: v3(-6 + u * 0.6, 8.5, -38 - u * 0.6), look: v3(18, 4, -64), fov: 56 }));
  add('tide', T.mono4[1], false, (u) => ({ pos: v3(-12 - u * 2, 16, -6 + u * 2), look: v3(26, 3, -52), fov: 60 }));
  add('poles', T.plant[0] - 0.2, false, (u) => ({ pos: v3(22 + u * 0.6, 6.2, -12 - u * 0.6), look: v3(35, 3.5, -27), fov: 58 }));
  add('rows', T.poles[0] + 0.05, false, (u) => ({ pos: v3(18 - u * 2, 14 + u * 2, -4 + u * 2), look: v3(40, 3, -70), fov: 58 }));
  add('mg', T.fire[0] - 0.3, true, (u) => fr(v3(-36.3, 12.3, -4.6), 13.5 - u * 0.5, -0.12, 0.05));
  add('dash', T.dash[0], false, (u, t) => { const x = lerp(-44, -80, arc(t, T.dash[0], T.dash[1])); return fr(v3(x, groundS(x, DZ) + 2.5, DZ), 19, -0.35, 0.32, 58); });
  add('tunnel', T.dug[0] - 0.25, true, (u, t) => fr(v3(Math.max(tunX(t) + 3, -84), 5.5, -2.5), 17, -0.15, 0.1, 60));
  add('supply', T.mono5[0], true, (u, t) => fr(v3(cartX(t), 5.5, -2.5), 17, 0.15, 0.1, 60));
  add('aimship', T.mono5[1], false, (u) => ({ pos: v3(SHIPS[0][0] - 120 - u * 8, 30, SHIPS[0][1] + 140), look: v3(SHIPS[0][0], 18, SHIPS[0][1] + 10), fov: 40 }));
  add('aim', T.aim[0] - 0.2, true, (u) => fr(v3(-36.3, 12.3, -4.6), 13.5 - u * 0.5, -0.12, 0.05));
  add('turn', T.plug1[0] - 0.24, true, (u) => fr(v3(-35.6, 11.5, -6), 15.5 - u * 0.5, -0.1, 0.12));
  add('fin', T.fin[0] - 0.3, false, (u) => fr(v3(-31, 12.5, -16), 30 - u * 1.5, 2.6, 0.12, 56));
  add('window2', T.fin[1] + 0.16, true, (u) => fr(v3(-36.0, 12.3, -5.0), 13.5 - u * 0.5, -0.2, 0.06));
  add('lasers', T.lasers[0], false, (u) => fr(v3(-31, 12.5, -16), 34 - u * 2, 2.35, 0.14, 56));
  add('sees', T.cone[0] - 0.16, false, (u) => ({ pos: v3(-40, 34 + u * 0.5, 0), look: v3(16, 0, -104), fov: 56 }));
  add('cozy', T.cone[1], true, (u) => fr(v3(-36.3, 12.3, -4.6), 13.5 - u * 0.5, -0.12, 0.05));
  add('congrats', T.gull[1] - 0.4, true, (u) => fr(v3(-48 + u * 4, 9, -10), 44 + u * 46, -0.35, 0.22 + u * 0.12, 58));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome: hard switches on the "This is a ..." beats ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.mono1[0] && t < T.mono1[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.you.root, W.helmet], keepSat: 1.3 });
  if (t >= T.mono2[0] && t < T.mono2[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bk.look], keepSat: 1.3 });
  if (t >= T.mono3[0] && t < T.mono3[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bk.hide, W.mnd.g, W.mGrass], keepSat: 1.3 });
  if (t >= T.mono4[0] && t < T.mono4[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.hog], keepSat: 1.4 });
  if (t >= T.mono5[0] && t < T.mono5[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.tun.inside, W.tun.rails, W.cart, ...W.tun.frames], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  const s0 = W.shots.find((s) => s.name === sh.name); W.cut = s0.cut;
  if (Q.get('cut')) W.cut = Q.get('cut') === '1';
  ctx.renderer.clippingPlanes = W.cut ? [W.clip] : [];
  W.wd.setCut(W.cut); W.mnd.front.visible = W.cut;
  W.mnd.top.castShadow = !W.cut; for (const g of [W.mGrass, W.wd.grass]) g.children.forEach((im) => { im.castShadow = !W.cut; });
  W.handP = null;
  poseYou(t, tq);
  // the helmet rides the head; the bread / torch in hand
  { const c = W.you; c.root.updateMatrixWorld(true); W.helmet.visible = c.root.visible; W.helmet.position.copy(c.head.localToWorld(W.helmetAt.clone())); W.helmet.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion()));
    const hand = c.elbow[1] ? c.elbow[1].localToWorld(v3(0, -c.J.fa * 1.0, 0)) : null; W.handP = hand;
    W.torchM.visible = !!(W.held && W.held.tip); if (W.torchM.visible && hand) { W.torchM.position.copy(hand); W.torchM.lookAt(W.held.tip); }
    if (W.held && W.held.bread && hand) { W.bread.position.copy(hand).add(v3(0, 0.25, 0)); W.bread.rotation.set(0, 0.4, 0); } }
  setAt(t, tq);
  W.scene.updateMatrixWorld(true);
  fx(t, tq);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.hit, 0.45, 0.5), sk(T.roof[1], 0.22, 0.25), sk(T.fill[0], 0.2, 0.2), tq > T.fire[0] && tq < T.fire[1] ? 0.12 : 0);
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  const wide = ['sea', 'guns', 'aimship', 'dune', 'spread', 'tunnel', 'congrats', 'bury', 'rows', 'tide', 'turn', 'lasers', 'sees', 'tanks', 'drive', 'dash'].includes(sh.name);
  frame(ctx, t, sh, { steady: false, shake: 0, flash: 0, shadowSpan: wide ? 110 : 34, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep873', { look: 'pro', avatars: [YOU] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true; W.clip = new THREE.Plane(v3(0, 0, -1), 0.0015);
  W.cam = new THREE.Object3D();
  // the reference's captions: two words, upper case, white with the second word coloured; a little above the middle
  { const st = document.createElement('style'); st.textContent = '#cap .pink { color: #ff5fc8; } #cap .green { color: #5dff6a; } #cap .yellow { color: #ffe23a; } #cap .red { color: #ff3b3b; } #cap .cyan { color: #4ff0ff; } #cap .purple { color: #c58bff; }'; document.head.appendChild(st); }
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '880px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', fontWeight: '900' });
  ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'pain', 'grin', 'suspicious', 'blink']);
  W.faces = {};
  await loadSet873();
  W.wd = world(scene);
  W.bk = bunker(scene);
  W.mnd = mound(scene, W.wd.sandMat, W.wd.strataMat);
  W.mGrass = pfInstanced('marram-grass-tuft-8c7a99', W.mnd.grassList.map((p) => ({ x: p.x, z: p.z }))); W.mGrass.children.forEach((im) => { im.count = W.mnd.grassList.length; }); scene.add(W.mGrass);
  // the soldier: navy shirt, dark shorts, bare knees, brown boots, the Brodie helmet
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: YOU, alti: true, skin: '#f0c49a', caustic: false, scale: QS }); c.q = QS; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); W.you = c;
  U.skinGlow = 0.1;
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
    const shirt = new THREE.MeshStandardMaterial({ color: '#263a5c', roughness: 0.85 }), shorts = new THREE.MeshStandardMaterial({ color: '#3a3d44', roughness: 0.85 }), boots = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.7 }), skin = new THREE.MeshStandardMaterial({ color: '#f0c49a', roughness: 0.75 });
    const hip = c.hipY * QS;
    c.torso.traverse((o) => { if (o.isMesh && !o.name.toLowerCase().includes('head') && !c.head.getObjectById(o.id)) { const b = new THREE.Box3().setFromObject(o); if (b.max.y < hip + 3.2 * QS) o.material = shirt; } });
    const ranked = (grp) => { const r = []; grp.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); r.push([o, (bb.min.y + bb.max.y) / 2]); } }); return r.sort((x, y) => y[1] - x[1]).map((x) => x[0]); };
    c.arms.forEach((a) => ranked(a).forEach((o, i) => { o.material = i === 0 ? shirt : skin; }));          // short sleeves, bare forearms and hands
    c.legs.forEach((l) => { const r = ranked(l); r.forEach((o, i) => { o.material = i === 0 ? shorts : i === r.length - 1 ? boots : skin; }); });   // shorts, bare shins, boots
    const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); W.youTop = hb.max.y;
    W.helmet = helmet((hb.max.x - hb.min.x) * 1.25); scene.add(W.helmet);
    const topW = v3((hb.min.x + hb.max.x) / 2, hb.max.y - (hb.max.y - hb.min.y) * qn('helm', 0.06), (hb.min.z + hb.max.z) / 2); W.helmetAt = c.head.worldToLocal(topW.clone()); }
  // the gull
  { const root = pf('herring-gull-base', { s: 1.25 }); scene.add(root); const mixer = new THREE.AnimationMixer(root), acts = {};
    for (const cl of pfClips('herring-gull-base')) { const a = mixer.clipAction(cl); a.play(); a.weight = 0; acts[cl.name] = a; }
    let head = null; root.traverse((o) => { if (o.isBone && o.name === 'Head') head = o; });
    W.gull = { root, mixer, acts, head }; W.gullYaw = qn('gullyaw', 0); }
  // ships
  W.ships = SHIPS.map(([x, z, yw], i) => { const s = ship(i === HERO || i === 0 ? 280 : 240); s.position.set(x, 0, z); s.rotation.y = yw; scene.add(s); return s; });
  // the tank and the landing boat (its ramp drops)
  { W.tank = pf('medium-tank-65da6b', { s: 1 }); scene.add(W.tank); W.tank.visible = false; W.tankWheels = []; W.tank.traverse((o) => { if (/^(wheel|sprocket|idler)-[lr]\d?$/.test(o.name)) W.tankWheels.push(o); if (o.name === 'turret') W.tankTurret = o; });
    W.boat = pf('infantry-landing-craft-3a45c5', { s: 0.95 }); scene.add(W.boat); W.ramp = W.boat.getObjectByName('bow-ramp'); W.ramp0 = W.ramp.rotation.x; W.rampSign = qn('rampsign', 1);
    W.boat.rotation.y = qn('boatyaw', -Math.PI / 2); W.boatDeck = qn('deck', 1.1);
    W.boats2 = BOATS2.map(() => { const b = pf('infantry-landing-craft-3a45c5', { s: 1.1 }); b.rotation.y = qn('boatyaw', -Math.PI / 2); b.visible = false; scene.add(b); return b; }); }
  // hedgehogs (instanced), the welding set
  { const hg = hedgehogGeo(7.4), sm = steelMat(); W.hog = new THREE.InstancedMesh(hg, sm, 80); W.hog.castShadow = W.hog.receiveShadow = true; W.hog.frustumCulled = false; W.hog.count = 0; scene.add(W.hog);
    W.weldX = new THREE.Mesh(hg, sm); W.weldX.position.copy(WELD).setY(groundS(WELD.x, WELD.z) - 0.3); W.weldX.rotation.y = 0.5; W.weldX.castShadow = true; scene.add(W.weldX);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 7.4), sm); beam.castShadow = true;
    const dirs = [v3(1, 1, 1), v3(-1, 1, 1), v3(0, 1, -1.35)], gy = groundS(WELD.x, WELD.z);
    W.beamUp = dirs.map((d) => { const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), d.clone().normalize()); const qy = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), 0.5); return { p: WELD.clone().setY(gy - 0.3 + 2.95), q: qy.multiply(q) }; });
    W.beamLie = [0, 1, 2].map((i) => ({ p: WELD.clone().add(v3(1.2 + i * 1.6, 0, -1.4)).setY(gy + 0.31), q: new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), 0.2 + i * 0.1) }));
    W.weldBeams = [0, 1, 2].map(() => { const b = beam.clone(); scene.add(b); b.visible = false; return b; });
    W.torchM = torch(); scene.add(W.torchM); W.torchM.visible = false; }
  W.poles = POLES.map((p, i) => { const g = poleMine(); g.position.set(p.x, groundS(p.x, p.z) - 1.2, p.z); g.rotation.z = -0.32; g.rotation.y = (R1(i) - 0.5) * 0.3; scene.add(g); g.visible = false; return g; });
  POLES.unshift({ ...POLE0, t0: T.plant[0], tm: T.mines[0] }); W.poles.unshift((() => { const g = poleMine(); g.rotation.z = -0.32; scene.add(g); g.visible = false; return g; })());
  // the formwork (planks round the lookout's walls), the room's props
  { const wood = new THREE.MeshStandardMaterial({ color: '#b98049', roughness: 0.85 }), t = B.t, g = new THREE.Group();
    for (const [x0, x1, z0, z1] of [[B.x0 - t - 0.3, B.x0 - t, B.z0 - t, 0], [B.x0, B.x0 + 0.3, B.z0, 0], [B.x1 - 0.3, B.x1, B.z0, 0], [B.x1 + t, B.x1 + t + 0.3, B.z0 - t, 0], [B.x0 - t, B.x1 + t, B.z0 - t - 0.3, B.z0 - t], [B.x0, B.x1, B.z0, B.z0 + 0.3]]) g.add(boxMesh(x0, x1, PAD, B.y1 + 0.3, z0, z1, wood));
    for (let i = 0; i < 6; i++) g.add(boxMesh(B.x0 - t - 0.5, B.x1 + t + 0.5, PAD + 1 + i * 1.0, PAD + 1.2 + i * 1.0, B.z0 - t - 0.5, B.z0 - t - 0.3, wood));
    W.form = g; scene.add(g); g.visible = false; }
  { const wood = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 0.85 });
    W.seat = v3(B.x0 + 2.2, B.y0, -3.6); W.seatH = 1.6;
    W.seatBox = new THREE.Group(); W.seatBox.add(boxMesh(W.seat.x - 1.0, W.seat.x + 1.0, B.y0, B.y0 + W.seatH - 0.05, W.seat.z - 1.2, W.seat.z + 0.2, wood));
    W.table = boxMesh(W.seat.x + 1.4, W.seat.x + 4.0, B.y0, B.y0 + 2.4, B.z0 + 0.4, B.z0 + 2.6, wood); W.seatBox.add(W.table);
    scene.add(W.seatBox);
    W.cardsP = v3(W.seat.x + 2.7, B.y0 + 2.42, B.z0 + 1.6);
    W.cards = new THREE.Group(); { const d = pf('card-deck-box-531a03', { s: 2.2 }); d.position.set(0.5, 0, -0.4); W.cards.add(d); for (let i = 0; i < 4; i++) { const cc = pf('playing-card-f2f787', { s: 2.6 }); cc.position.set(-0.4 + i * 0.32, 0.02 + i * 0.004, 0.3 - i * 0.1); cc.rotation.y = -0.4 + i * 0.25; W.cards.add(cc); } }
    W.cards.position.copy(W.cardsP); scene.add(W.cards); W.cards.visible = false;
    W.stove = stove(); W.stove.position.set(B.x0 + 1.6, B.y0, B.z0 + 2.0); scene.add(W.stove); W.stove.visible = false;
    W.bread = pf('bread-loaf-0e0ab5', { s: 0.95 }); scene.add(W.bread); W.bread.visible = false;
    // the machine gun on a box at window 1, its ammo box
    W.mgBase = boxMesh(MG.x - 0.9, MG.x + 0.9, B.y0, MG.y, MG.z - 0.9, MG.z + 0.9, wood);
    W.mgRig = new THREE.Group(); W.mgRig.add(W.mgBase); const mg = pf('tripod-machine-gun-80f906', { s: 1.0 }); mg.position.copy(MG); mg.rotation.y = qn('mgyaw', Math.PI / 2); W.mgRig.add(mg); scene.add(W.mgRig);
    W.mgGun = mg.getObjectByName('gun') || mg; W.mgGun0 = W.mgGun.position.x;
    mg.updateMatrixWorld(true); const gb = new THREE.Box3().setFromObject(mg); W.mgGrip = v3(gb.min.x + 0.2, gb.max.y - 0.6, MG.z); W.mgMuzzle = v3(gb.max.x + 0.2, gb.max.y - 0.5, MG.z); W.mgBox = v3(MG.x, MG.y + 0.6, MG.z + 0.9);
    W.ammo = boxMesh(MG.x - 2.6, MG.x - 1.6, B.y0, B.y0 + 0.7, MG.z + 1.4, MG.z + 2.0, new THREE.MeshStandardMaterial({ color: '#4f5a2e', roughness: 0.6, metalness: 0.3 })); scene.add(W.ammo); }
  // the tunnel: back wall, ceiling and floor per column from the bunker end (draw range = dug), the cover the other way; frames, rails, ladders, bulbs; the cart
  { const cols = []; for (let x = TUN.x1; x >= TUN.x0 - 1e-6; x -= 0.5) cols.push(+x.toFixed(3)); W.tun = { cols, frames: [], lights: [], ladders: [] };
    const ins = new Float32Array((cols.length - 1) * 18 * 3), uvs = new Float32Array((cols.length - 1) * 18 * 2), cov = new Float32Array((cols.length - 1) * 6 * 3), cuv = new Float32Array((cols.length - 1) * 6 * 2);
    let k = 0, q = 0; const put = (arr, uv, i, x, y, z) => { arr.set([x, y, z], i * 3); uv.set([x / 40, (y + 30) / 60], i * 2); };
    const c = (x) => W.wd.ceilAt(x);
    for (let i = 0; i < cols.length - 1; i++) { const xa = cols[i], xb = cols[i + 1], za = TUN.z;
      for (const [x, y, z] of [[xa, TUN.f, za], [xb, TUN.f, za], [xb, c(xb), za], [xa, TUN.f, za], [xb, c(xb), za], [xa, c(xa), za]]) put(ins, uvs, k++, x, y, z);   // back wall (faces +z)
      for (const [x, y, z] of [[xa, c(xa), za], [xb, c(xb), za], [xb, c(xb), 0], [xa, c(xa), za], [xb, c(xb), 0], [xa, c(xa), 0]]) put(ins, uvs, k++, x, y, z);   // ceiling (faces down)
      for (const [x, y, z] of [[xa, TUN.f, 0], [xb, TUN.f, 0], [xb, TUN.f, za], [xa, TUN.f, 0], [xb, TUN.f, za], [xa, TUN.f, za]]) put(ins, uvs, k++, x, y, z);  // floor (faces up)
    }
    for (let i = cols.length - 1; i > 0; i--) { const xa = cols[i], xb = cols[i - 1]; for (const [x, y] of [[xa, TUN.f], [xb, TUN.f], [xb, c(xb)], [xa, TUN.f], [xb, c(xb)], [xa, c(xa)]]) put(cov, cuv, q++, x, y, 0); }
    const gi = new THREE.BufferGeometry(); gi.setAttribute('position', new THREE.BufferAttribute(ins, 3)); gi.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); gi.computeVertexNormals();
    const tunMat = new THREE.MeshStandardMaterial({ map: W.wd.strataMat.map, color: '#c9a070', roughness: 0.98, side: THREE.DoubleSide });
    W.tun.inside = new THREE.Mesh(gi, tunMat); W.tun.inside.receiveShadow = true; W.tun.inside.frustumCulled = false; scene.add(W.tun.inside);
    const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.BufferAttribute(cov, 3)); gc.setAttribute('uv', new THREE.BufferAttribute(cuv, 2)); gc.computeVertexNormals();
    W.tun.cover = new THREE.Mesh(gc, W.wd.strataMat); W.tun.cover.frustumCulled = false; scene.add(W.tun.cover);
    const wood = new THREE.MeshStandardMaterial({ color: '#8a5d33', roughness: 0.9 });
    for (let x = TUN.sb[0] - 3; x > TUN.sc[1] + 1; x -= 4.5) { const f = new THREE.Group(); f.add(boxMesh(x - 0.25, x + 0.25, TUN.f, TUN.c - 0.4, TUN.z + 0.2, TUN.z + 0.7, wood)); f.add(boxMesh(x - 0.25, x + 0.25, TUN.f, TUN.c - 0.4, -0.7, -0.2, wood)); f.add(boxMesh(x - 0.3, x + 0.3, TUN.c - 0.4, TUN.c, TUN.z + 0.1, -0.1, wood)); f.userData.x = x; scene.add(f); W.tun.frames.push(f);
      if (Math.round(x * 2) % 3 === 0) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff6dd', emissive: '#ffe2a0', emissiveIntensity: 3 })); b.position.set(x, TUN.c - 0.75, -2.5); b.userData.x = x; const pl = new THREE.PointLight('#ffd49a', 7, 12, 1.8); b.add(pl); scene.add(b); W.tun.lights.push(b); } }
    W.tun.rails = new THREE.Group(); { const tr = pf('mine-rail-track-9532dd', { s: 1 }); const bx = new THREE.Box3().setFromObject(tr), len = Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z), alongZ = (bx.max.z - bx.min.z) > (bx.max.x - bx.min.x);
      for (let x = TUN.sb[0] - len / 2; x > TUN.sc[1] + len / 2 - 1; x -= len) { const r = pf('mine-rail-track-9532dd', { x, y: TUN.f, z: -2.5, ry: alongZ ? Math.PI / 2 : 0 }); r.userData.x = x; W.tun.rails.add(r); } } scene.add(W.tun.rails);
    for (const x of [(TUN.sb[0] + TUN.sb[1]) / 2, (TUN.sc[0] + TUN.sc[1]) / 2]) { const l = pf('rustic-wooden-ladder-a40b5f', { s: 1.4 }); const b = new THREE.Box3().setFromObject(l); l.scale.multiplyScalar((PAD - TUN.f + 1) / Math.max(0.1, b.max.y - b.min.y)); l.position.set(x, TUN.f, TUN.z + 0.9); l.rotation.x = -0.18; scene.add(l); W.tun.ladders.push(l); }
    W.cart = pf('mine-cart-94bd76', { s: 1.25 }); W.cart.rotation.y = Math.PI / 2; for (let i = 0; i < 2; i++) { const cr = pf('wooden-crate-e46521', { s: 0.55 }); cr.position.set(0, 0.55 + i * 0.25, -0.15 + i * 0.25); cr.scale.multiplyScalar(1 / 1.25); W.cart.add(cr); } scene.add(W.cart); W.cart.visible = false;
    W.hatchC = boxMesh(TUN.sc[0] - 0.4, TUN.sc[1] + 0.4, PAD - 0.05, PAD + 0.35, TUN.z - 0.4, 0.4, wood); W.hatchC.material = wood; scene.add(W.hatchC); W.hatchC.visible = false; }
  // the foxhole's water
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30 * 3), 3));
    W.pitWater = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4fb3e2', roughness: 0.15, emissive: '#1f6fa3', emissiveIntensity: 0.35 })); W.pitWater.frustumCulled = false; scene.add(W.pitWater); }
  // effects
  W.smoke = puffs(scene, 600);
  W.splash = splashes(scene, 900, 16);
  W.dirt = splashes(scene, 500, 1, { color: '#e2c690', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  W.sparks = splashes(scene, 300, 1, { color: '#ffd27a', emissive: '#ff9a2a', ei: 3, rough: 0.3 }); W.sparkList = [];
  W.chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.8, 1.2), W.bk.conc, 70); W.chunks.castShadow = true; W.chunks.frustumCulled = false; W.chunks.count = 0; scene.add(W.chunks);
  W.fireballs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff7a1a', emissiveIntensity: 4 })); m.visible = false; m.userData.noAO = true; scene.add(m); return m; });
  W.shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 6, 4, 8), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 5 })); W.shell.visible = false; scene.add(W.shell);
  W.tracers = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.09, 2.6, 3, 6), new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ffc04a', emissiveIntensity: 6 }), 12); W.tracers.frustumCulled = false; W.tracers.count = 0; scene.add(W.tracers);
  W.laserHits = [v3(FIN.x1 + 0.05, PAD + 3.5, (FIN.z0 + FIN.z1) / 2), v3(FIN.x1 + 0.05, PAD + 5, FIN.z0 + 1.5), v3(-22, PAD + 3, -6), v3(-21, PAD + 5, -12), v3(FIN.x1 + 0.05, PAD + 2.2, FIN.z1 - 1)];
  W.lasers = [0, 1, 2, 3, 4].map(() => { const g = new THREE.CylinderGeometry(0.16, 0.16, 1, 8); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4a6a').multiplyScalar(2.2) })); m.visible = false; m.userData.noAO = true; scene.add(m); return m; });
  W.dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3355').multiplyScalar(2.5) })); W.dot.rotation.y = Math.PI / 2; W.dot.visible = false; scene.add(W.dot);
  { const L = 150, g = new THREE.ConeGeometry(Math.tan(0.2) * L, L, 32, 1, true); g.translate(0, -L / 2, 0); g.rotateX(-Math.PI / 2); // apex at the origin, opening toward -z
    W.cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
    W.cone.position.copy(W2P).add(v3(0, 0.7, -0.2)); W.cone.lookAt(v3(28, 1, -130)); W.cone.visible = false; scene.add(W.cone); }
  // the white arrows
  { W.arrowTall = arrowMesh(); const x = ROOM.x - 0.6, z = -3.2; W.arrowTall.set([v3(x, B.y0 + 0.4, z), v3(x, B.y0 + 2.8, z), v3(x, B.y0 + W.youTop - 1.0, z)], 0.16); W.arrowTall.head.scale.setScalar(0.45); scene.add(W.arrowTall);
    W.arrowWall = arrowMesh(); W.arrowWall.set([v3(B.x1 + 0.2, B.y1 + 2.5, 0.5), v3(B.x1 + 2.5, B.y1 + 2.5, 0.5), v3(B.x1 + B.T - 0.6, B.y1 + 2.5, 0.5)], 0.16); W.arrowWall.head.scale.setScalar(0.45); scene.add(W.arrowWall);
    W.arrowTurn = arrowMesh(); W.arrowTurn.head.scale.setScalar(0.45); scene.add(W.arrowTurn); W.arrowTurn.visible = false;
    const wy = (W1.y0 + W1.y1) / 2, a0 = v3(B.x1 - 0.6, wy, (W1.z0 + W1.z1) / 2), a1 = v3(B.x1 - 1.2, wy + 0.4, B.z0 + 1.2), a2 = v3((W2.x0 + W2.x1) / 2 + 0.6, wy, B.z0 + 0.6);
    W.turnPts = (u) => { const c = new THREE.QuadraticBezierCurve3(a0, a1, a2), n = 12, pts = []; for (let i = 0; i <= n; i++) pts.push(c.getPoint((i / n) * u)); return pts; }; }
  // lights: a cool rim from behind, the weld flare, the MG flash, the blast
  { W.rim = new THREE.DirectionalLight('#cfe0ff', qn('rim', 1.1)); W.rim.position.set(-80, 50, -120); scene.add(W.rim, W.rim.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.3); fill.position.set(30, 8, 80); scene.add(fill, fill.target);
    W.weldLight = new THREE.PointLight('#bfe0ff', 0, 18, 1.6); scene.add(W.weldLight);
    W.mgLight = new THREE.PointLight('#ffc070', 0, 16, 1.6); W.mgLight.position.copy(W1P).add(v3(-2, 1, 0)); scene.add(W.mgLight);
    W.flashM = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(3) })); W.flashM.visible = false; scene.add(W.flashM);
    W.fireLight = new THREE.PointLight('#ff9a40', 0, 60, 1.6); W.fireLight.position.set((B.x0 + B.x1) / 2, B.y0 + 4, 2); scene.add(W.fireLight); }
  // sea-spray motes in the sun (pure in t)
  { const n = 420, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = -70 + R1(i) * 120; pos[i * 3 + 1] = 1 + R1(i + 7) * 26; pos[i * 3 + 2] = -60 + R1(i + 13) * 60; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.4 + s) * 0.8; p.y += sin(uT * 0.7 + s * 1.3) * 0.5; p.z += cos(uT * 0.5 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(110.0 / -mv.z, 1.0, 4.0); vA = 0.55 + 0.45 * sin(uT * 2.0 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.97, 0.88) * 1.2, a * 0.28 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx);
  for (const o of [W.you.root, W.helmet, W.bk.look, W.bk.hide, W.mnd.g, W.mGrass, W.hog, W.tun.inside, W.tun.rails, W.cart, ...W.tun.frames]) W.cm.keep(o);
  W.afx = installActionFX(ctx);
  // compile everything once (no first-use stalls or blank frames at a cut)
  renderer.compile(scene, camera);
  window.__ep873 = { W, THREE, ctx, T };
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('ep873 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ youTop: +W.youTop.toFixed(2), hip: +(c.hipY * QS).toFixed(2) }));
  void easeInOut; void FIN; void CAMP;
  return expose(ctx, renderAt, 20.5, T);
}
