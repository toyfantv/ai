// ep741 "What to do if your door ends up on your roof" (remake of RelatableDZack's Short sb9abtWr0H4, ~24.8 s, 9:16), re-voiced
// with the house narrator (Antoni). A man finds his front door on the roof; most people would call a plumber (a grey "before");
// that is a mistake (a monochrome freeze, only the thrown phone in colour); instead (colour bursts back in from a glass of milk)
// he pours the milk on the lawn, rides a shopping cart to the nearest Eiffel Tower holding a lamp; a pilot takes the lamp and
// he becomes the Eiffel Tower (the world drains, a helix beam carries him up, colour bursts from his giant head on the top);
// his first task: find out why the neighbour is in his fridge (a grey kitchen, the red fridge in colour, the neighbour bursts out).
// Timings: build/ep741/timeline.json (tools/tts.py + tools/ep741/prep.py: each line's word times). Sets: engine/door741.js.
//   ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { installColorMono } from '../engine/colormono.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { phone, smoke, confetti } from '../engine/inventcar.js';
import * as K from '../engine/vfxkit/index.js';
import { suburb, kitchen, eiffel, door, shoppingCart, redFridge, milkGlass, milkStream, plunger, pilotCap, cyc, PFS } from '../engine/door741.js';

let ctx, TL;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const HERO = 'farm_noah', PLUMB = 'farm_marcus_hardhat', PILOT = 'farm_police_sergeant', NEIGH = 'farm_finn';
const LAMP_PF = 'floor-lamp-f0ba3f';
const ENV = { ...DAY, ...P({ top: '#3f86e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.42, 0.72, 0.55), sunI: 2.9, sunDisc: 0, hemiI: 1.05, amb: 0.22, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.16, contrast: 1.04,
  clarity: 0.3, bounce: 0.4, fogNear: 500, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_IN = { ...ENV, sunI: 1.6, hemiI: 1.25, amb: 0.3, fogNear: 4000, fogFar: 9000 };   // the kitchen and the studio

// ---- places (world studs) ----
const HOUSE = { x: -20.4, z: -49.4, deck: 1.45 };          // the front wall (z) and the door's centre (x) of the two-storey house
const RIDGE = { y: 32.6, z: -63 };                         // the roof ridge under the moved door
const ST_Z = 2 * PFS;                                      // the street's centre line (kit z 2 m)
const TOWER = v3(272, 0, ST_Z);
const CYC = v3(4000, 0, 0);
const POUR = v3(-5, 0, -40);                                // the front lawn west of the walk                                // the studio set
const KIT = v3(2000, 0, 2000);                             // the kitchen's kit origin
const FRIDGE = v3(2000, 0, 2000 - 4.95 * PFS + 1.75);     // against the back wall, where the sideboard was

// ---- helpers (ep711) ----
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

// ---- the timeline: the narrator's word times ----
let T = {};
function wd(line, word, k = 0) {   // the start of a word (its k-th match) in a line
  const ws = TL.lines[line].words || []; let n = 0;
  for (const w of ws) if (w[2].toLowerCase().replace(/[^a-z]/g, '') === word) { if (n === k) return w[0]; n++; }
  throw new Error(`no word ${word} in line ${line}`);
}
function buildT() {
  const L = TL.lines;
  T = {
    end: TL.duration,
    roof: wd(0, 'moves') - 0.1,                     // cut to the roof
    phone: L[1].start - 0.05, plumber: wd(1, 'call') - 0.05,
    voidA: L[2].start - 0.05, mistake: wd(2, 'mistake'), hold: 0.5,
    instead: L[3].start, pour: wd(3, 'pour') - 0.2,
    ride: wd(4, 'ride') - 0.15, arrive: wd(4, 'eiffel') - 0.1, lampW: wd(4, 'lamp'),
    pilot: L[5].start - 0.1, takes: wd(5, 'takes'),
    become: L[6].start - 0.05, wide: wd(6, 'now') + 0.05, climax: wd(6, 'eiffel'),
    land: L[7].start - 0.1,
    fridge: L[8].start - 0.1, open: wd(8, 'neighbor') - 0.05, jump: wd(8, 'fridge') - 0.15,
  };
  T.hold1 = T.mistake + T.hold;
}
// the "mistake" freeze: the picture holds on the beat (the void shot runs on this time)
const pt = (t) => (t < T.mistake + 0.04 ? t : t < T.mistake + 0.04 + T.hold ? T.mistake + 0.04 : t - T.hold);

// ---- poses ----
function poseHero(t) {
  const c = W.hero; rs(c); c.root.visible = true; c.root.scale.setScalar(1);
  W.ph.visible = false; W.glass.visible = false; W.lampHeld = false;
  let fc = 'neutral', look = null;
  const deck = HOUSE.deck;
  if (t < T.roof) {                                    // A: at the wall where the door was, patting it
    place(c, v3(HOUSE.x + 0.6, deck, HOUSE.z + 2.3), Math.PI + 0.12); legs(c, 0, 0, 0); c.torso.rotation.x = 0.05;
    const pat = Math.max(0, Math.sin(t * 9)) * 0.35;
    reach(c, 1, v3(HOUSE.x - 0.4, 5.6 + pat * 0.6, HOUSE.z + 0.15 + pat), v3(-0.5, -1, 0.3));
    reach(c, 0, v3(HOUSE.x + 1.9, 4.3, HOUSE.z + 0.3), v3(0.5, -1, 0.3), smooth(0.3, 0.6, t));
    fc = t < 0.7 ? 'skeptic' : 'surprised'; look = v3(HOUSE.x, 6, HOUSE.z);
  } else if (t < T.phone) {                            // B: (the roof wide) he stands on the lawn looking up
    place(c, v3(HOUSE.x + 6, 0, HOUSE.z + 16), Math.PI - 0.2); legs(c, 0, 0, 0);
    fc = 'shocked'; look = v3(HOUSE.x, RIDGE.y + 4, RIDGE.z);
    reach(c, 0, c.root.localToWorld(xs(0.9, 4.6, 0.9)), v3(0.5, -1, 0));
  } else if (t < T.voidA) {                            // C: on the phone, worried (and in D's wide, still on it)
    place(c, v3(HOUSE.x + 6, 0, HOUSE.z + 16), 0.35); legs(c, 0, 0, 0);
    W.ph.visible = true;
    reach(c, 1, c.root.localToWorld(xs(-1.0, 4.85, 0.25)), v3(-0.8, -1, 0.3));
    reach(c, 0, c.root.localToWorld(xs(0.9, 3.2, 1.0)), v3(0.5, -1, 0), 0.7);
    c.torso.rotation.x = 0.04 + 0.03 * Math.sin(t * 3); fc = t < T.plumber ? 'nervous' : 'skeptic';
    look = t < T.plumber ? null : v3(HOUSE.x, RIDGE.y, RIDGE.z);
  } else if (t < T.pour) {                             // E/F: the studio: the phone thrown, then the glass of milk
    const p = pt(t);
    place(c, CYC.clone().add(v3(0, 0, 0)), 0); legs(c, 0, 0, 0);
    if (t < T.instead) {
      const wind = smooth(T.voidA + 0.2, T.mistake - 0.15, p), thr = smooth(T.mistake - 0.15, T.mistake + 0.04, p);
      // arms[1] (his right) winds back over the shoulder, then flings up and out
      const back = c.root.localToWorld(xs(-1.2, 5.6, -1.4)), out = c.root.localToWorld(xs(-2.2, 7.2, 1.2)), rest = c.root.localToWorld(xs(-1.0, 3.3, 1.2));
      const tgt = thr > 0 ? lp3(back, out, easeOut(thr)) : lp3(rest, back, wind);
      reach(c, 1, tgt, v3(-0.6, -0.4, -1));
      c.torso.rotation.y = (W.sx ?? 1) * (0.35 * wind - 0.6 * thr); c.torso.rotation.x = -0.05 * wind + 0.12 * thr;
      W.ph.visible = thr < 0.98 && p < T.mistake;
      fc = p < T.mistake - 0.2 ? 'focused' : p < T.mistake + 0.1 ? 'angry' : 'smug';
      look = p > T.mistake ? CYC.clone().add(v3(-6, 12, 6)) : null;
    } else {
      const up = smooth(T.instead - 0.05, T.instead + 0.25, t);
      W.glass.visible = true;
      reach(c, 1, c.root.localToWorld(xs(-0.6, lerp(3.4, 5.0, up), 1.9)), v3(-0.6, -1, 0));
      fc = 'smirk'; look = W.camPos;
    }
  } else if (t < T.ride) {                             // G: on the lawn, pouring the milk
    place(c, POUR, 0.93); legs(c, 0, 0, 0);
    W.glass.visible = true;
    const tilt = smooth(T.pour, T.pour + 0.35, t);
    reach(c, 1, c.root.localToWorld(xs(-0.5, 3.7, 2.2)), v3(-0.6, -1, 0));
    fc = t < T.pour + 0.6 ? 'neutral' : 'happy'; look = c.root.localToWorld(xs(-0.3, 0, 4.5)); void tilt;
  } else if (t < T.pilot) {                            // H: riding the cart, holding up the lamp
    const cp = W.cartPos(t); place(c, cp.clone().add(v3(0, W.cart.seatY, 0)), Math.PI / 2 + 0.0);
    legs(c, 0, 0, 0.12); c.torso.rotation.x = -0.02 + 0.02 * Math.sin(t * 13);
    W.lampHeld = true;
    reach(c, 1, W.lampGrip(c, 1), v3(-0.6, -1, 0.2)); reach(c, 0, W.lampGrip(c, 0), v3(0.6, -1, 0.2));
    fc = t < T.arrive ? 'happy' : 'smug'; look = TOWER.clone().setY(80);
  } else if (t < T.become) {                           // I: at the tower; the pilot takes the lamp
    const cp = W.cartPos(t); place(c, cp.clone().add(v3(-2.5, 0, 3.0)), Math.PI / 2 + 0.6); legs(c, 0, 0, 0);
    const give = 1 - smooth(T.takes + 0.05, T.takes + 0.35, t);
    W.lampHeld = give > 0.5;
    if (W.lampHeld) { reach(c, 1, W.lampGrip(c, 1), v3(-0.6, -1, 0.2)); reach(c, 0, W.lampGrip(c, 0), v3(0.6, -1, 0.2)); }
    else reach(c, 1, c.root.localToWorld(xs(-1.0, 4.0, 1.4)), v3(-0.6, -1, 0), 1 - smooth(T.takes + 0.4, T.takes + 0.8, t));
    fc = t < T.takes ? 'happy' : 'surprised'; look = H(W.pilot);
  } else if (t < T.wide) {                             // J1: the vortex, the beam; he rises (arms out)
    const lift = smooth(T.become + 0.25, T.wide, t);
    place(c, TOWER.clone().add(v3(-4, 6 * lift * lift, 26)), Math.PI * 0.08); legs(c, 0, 0, 0);
    reach(c, 1, c.root.localToWorld(xs(-2.6, 5.2 + lift, 0.6)), v3(-1, 0, 0)); reach(c, 0, c.root.localToWorld(xs(2.6, 5.2 + lift, 0.6)), v3(1, 0, 0));
    fc = lift < 0.3 ? 'surprised' : 'shocked'; look = TOWER.clone().setY(200);
  } else if (t < T.climax) {                           // J2: carried up the beam
    const u = easeInOut(clamp((t - T.wide) / (T.climax - T.wide)));
    place(c, TOWER.clone().add(v3(-4 * (1 - u), lerp(6, W.tower.P[2] - 4, u * u), 26 * (1 - u))), t * 9); legs(c, 0, 0, 0);
    reach(c, 1, c.root.localToWorld(xs(-2.4, 6.2, 0)), v3(-1, 0, 0)); reach(c, 0, c.root.localToWorld(xs(2.4, 6.2, 0)), v3(1, 0, 0));
    c.root.scale.setScalar(lerp(1, 0.6, u)); fc = 'shocked';
  } else c.root.visible = false;
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2);
}
function posePlumber(t) {
  const c = W.plumb; rs(c);
  c.root.visible = t > T.plumber - 0.05 && t < T.voidA;
  W.plg.visible = c.root.visible; if (!c.root.visible) return;
  // on the ridge beside the door, plunging its face (front of the door at +z)
  const base = v3(HOUSE.x + 0.5, RIDGE.y - 1.0, RIDGE.z + 5.2);
  place(c, base, Math.PI); legs(c, 0, 0, 0.35); c.torso.rotation.x = 0.35;
  const pump = 0.5 + 0.5 * Math.sin((t - T.plumber) * 14);
  const cup = v3(HOUSE.x + 0.6, RIDGE.y + 3.0 + 0.1 * pump, RIDGE.z + 0.75);
  const top = cup.clone().add(v3(0, 1.6, 3.4 + 0.9 * pump));
  W.plg.position.copy(cup); W.plg.lookAt(top); W.plg.rotateX(Math.PI / 2);
  W.plg.scale.set(1, 1, 1);
  reach(c, 0, lp3(cup, top, 0.92).add(v3(-0.3, 0, 0)), v3(0.3, -1, 0.4)); reach(c, 1, lp3(cup, top, 0.8).add(v3(0.3, 0, 0)), v3(-0.3, -1, 0.4));
  face(c, 'focused', t, 0.4); lookAtP(c, cup, 0.8);
}
function posePilot(t) {
  const c = W.pilot; rs(c);
  c.root.visible = t > T.pilot - 0.1 && t < T.become + 0.2;
  W.cap.visible = c.root.visible; if (!c.root.visible) return;
  const hero = W.hero.root.position, meet = hero.clone().add(v3(3.9, 0, -1.0));
  const from = meet.clone().add(v3(18, 0, 4)), away = meet.clone().add(v3(14, 0, 12));
  let p, yaw, walk = 0;
  if (t < T.takes - 0.15) { const u = clamp((t - T.pilot) / (T.takes - 0.15 - T.pilot)); p = lp3(from, meet, easeOut(u)); yaw = yawTo(from, meet); walk = u < 0.95 ? (t - T.pilot) * 11 : 0; }
  else if (t < T.takes + 0.5) { p = meet; yaw = yawTo(meet, hero); }
  else { const u = clamp((t - T.takes - 0.5) / 1.2); p = lp3(meet, away, easeInOut(u)); yaw = yawTo(meet, away); walk = (t - T.takes) * 11; }
  place(c, p, yaw); legs(c, walk, walk ? 0.55 : 0, 0);
  const has = t > T.takes + 0.05;
  if (has) { W.lampHolder = c; reach(c, 1, W.lampGrip(c, 1, true), v3(-0.6, -1, 0.2)); }
  else if (t > T.takes - 0.4) reach(c, 1, W.lampGrip(W.hero, 1).add(v3(0, 0.6, 0)), v3(-0.6, -1, 0.2), smooth(T.takes - 0.4, T.takes, t));
  face(c, t < T.takes ? 'neutral' : 'smirk', t, 0.5); lookAtP(c, has ? p.clone().add(v3(-6, 4, 8)) : H(W.hero), 0.8);
}
function poseNeigh(t) {
  const c = W.neigh; rs(c);
  c.root.visible = t > T.fridge - 0.1;
  if (!c.root.visible) return;
  const fl = FRIDGE.clone().add(v3(0, 0.35, -0.1));
  if (t < T.jump) {                                    // crouched inside, arms folded, looking out
    place(c, fl, 0); legs(c, 0, 0, 0.95); c.torso.rotation.x = 0.12;
    reach(c, 0, c.root.localToWorld(xs(-0.5, 2.6, 1.15)), v3(0.4, -1, 0.3)); reach(c, 1, c.root.localToWorld(xs(0.5, 2.9, 1.2)), v3(-0.4, -1, 0.3));
    face(c, t < T.open + 0.3 ? 'neutral' : 'smug', t, 0.7); lookAtP(c, W.camPos || v3(2000, 6, 2020), 0.7);
  } else {                                             // springs up and out, arms high
    const u = clamp((t - T.jump) / 0.55), arc = Math.sin(u * Math.PI);
    place(c, lp3(fl, FRIDGE.clone().add(v3(0, 0, 6.5)), easeOut(u)).add(v3(0, arc * 1.6, 0)), 0);
    legs(c, 0, 0, lerp(0.95, 0, smooth(0, 0.5, u)) + 0.3 * arc);
    const wave = Math.sin((t - T.jump) * 7) * 0.4 * smooth(0.6, 1, u);
    reach(c, 1, c.root.localToWorld(xs(-1.7 - wave, 7.0, 0.5)), v3(-1, 0, 0)); reach(c, 0, c.root.localToWorld(xs(1.7 - wave, 7.0, 0.5)), v3(1, 0, 0));
    face(c, 'laugh', t, 0.7); lookAtP(c, W.camPos || v3(2000, 6, 2020), 0.8);
  }
}

// ---- the props ----
function propsAt(t) {
  // the door on the roof: it wobbles and swings a little in the wind
  W.roofDoor.hinge.rotation.y = -0.25 - 0.18 * Math.sin(t * 1.7) - (t > T.plumber && t < T.voidA ? 0.05 * Math.sin(t * 14) : 0);
  W.roofDoor.rotation.z = 0.015 * Math.sin(t * 2.3);
  // the phone: in his hand, or flying (the void shot, picture time)
  if (W.ph.visible || (t > T.voidA && t < T.instead)) {
    const p = pt(t);
    if (t > T.voidA && p >= T.mistake) {               // thrown: an arc up and out of frame
      const u = p - T.mistake; W.ph.visible = u < 1.2;
      if (W.ph.parent !== W.scene) W.scene.add(W.ph);
      W.ph.position.copy(W.throwFrom).add(v3(-14 * u * (W.sx ?? 1) * -1, 16 * u - 9 * u * u, 4 * u)); W.ph.rotation.set(u * 14, u * 9, u * 4); W.ph.scale.setScalar(1.6);
    } else {
      if (W.ph.parent !== W.hand) W.hand.add(W.ph);
      W.ph.position.set(0, -W.hero.J.fa * 0.95, 0.5); W.ph.rotation.set(-Math.PI / 2 + 0.5, 0, 0); W.ph.scale.setScalar(1.6 / QS);
    }
  }
  // the glass (in the right hand) and the pour
  W.glass.rotation.set(0, 0, 0);
  W.stream.visible = false; W.puddle.visible = false;
  if (t > T.pour - 0.3 && t < T.ride) {
    const tilt = smooth(T.pour, T.pour + 0.35, t);
    { // world-set: the lip (local +z) faces the hero's front, the glass tips toward it
      W.scene.updateMatrixWorld(true);
      const yaw = W.hero.root.rotation.y, f = v3(Math.sin(yaw), 0, Math.cos(yaw));
      const q = new THREE.Quaternion().setFromAxisAngle(v3(f.z, 0, -f.x), 1.9 * tilt).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw));
      const pq = W.glass.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); W.glass.quaternion.copy(pq.multiply(q)); }
    W.glass.level(1 - smooth(T.pour + 0.3, T.ride - 0.25, t));
    W.scene.updateMatrixWorld(true);
    const mouth = W.glass.localToWorld(v3(0, 1.85, 0.55));
    const flow = smooth(T.pour + 0.25, T.pour + 0.4, t) * (1 - smooth(T.ride - 0.3, T.ride - 0.15, t));
    const dir = W.glass.localToWorld(v3(0, 3, 0)).sub(W.glass.localToWorld(v3(0, 0, 0))).normalize().multiplyScalar(1.3);   // out of the mouth
    W.stream.set(mouth, dir, flow > 0 ? 0.62 : 0, 0.15);
    W.puddle.visible = t > T.pour + 0.45;
    const pr = smooth(T.pour + 0.45, T.ride - 0.1, t);
    const sh = (dir.y + Math.sqrt(dir.y * dir.y + 64 * Math.max(0, mouth.y - 0.15))) / 32, hit = mouth.clone().addScaledVector(dir, sh).setY(0.15); W.puddle.position.set(hit.x, 0.12, hit.z); W.puddle.scale.setScalar(0.4 + 2.2 * pr);
    W.splashAt = flow > 0.2 ? hit.setY(0.15) : null;
  } else { W.glass.level(1); W.splashAt = null; }
  // the cart and the lamp
  W.cart.visible = t > T.ride - 0.2 && t < T.become;
  if (W.cart.visible) { const cp = W.cartPos(t); W.cart.position.copy(cp); W.cart.rotation.y = Math.PI / 2; const sp = W.cartSpeed(t); W.cart.wheels.forEach((w) => { w.rotation.x = cp.x / 0.34; }); W.cart.position.y += 0.03 * Math.abs(Math.sin(t * 31)) * Math.min(1, sp / 10); }
  W.lamp.visible = t > T.ride - 0.2 && t < T.become + 0.2;
  if (W.lamp.visible) {
    const c = W.lampHeld ? W.hero : W.pilot; c.root.updateMatrixWorld(true);
    W.lamp.position.copy(c.root.localToWorld(xs(0, 1.05 * (c === W.pilot ? 0.9 : 1), 1.75))); W.lamp.rotation.set(0, c.root.rotation.y, 0);
    if (!W.lampHeld && t < T.takes + 0.05) W.lamp.position.lerp(W.pilot.root.localToWorld(xs(0, 0.95, 1.75)), smooth(T.takes - 0.15, T.takes + 0.05, t));
  }
  const glow = t > T.lampW - 0.3 ? smooth(T.lampW - 0.3, T.lampW + 0.1, t) : 0;
  W.lampShade.forEach((m) => { m.emissiveIntensity = 0.15 + 1.4 * glow; });
  W.lampLight.intensity = 22 * glow;
  // the tower: the mast before, the head after
  const pop = clamp((t - T.climax) / 0.32);
  W.tower.mast.visible = t < T.climax;
  W.towerHead.root.visible = t >= T.climax;
  if (W.towerHead.root.visible) {
    const c = W.towerHead; rs(c); c.hideBody();
    c.root.scale.setScalar(c.big * K.easeOutBack(pop));
    c.root.position.copy(TOWER).add(v3(0, W.tower.P[2] + 5.4 - c.headBase * c.big * K.easeOutBack(pop), 0)); c.root.rotation.y = Math.PI * 0.04 + 0.25 * Math.sin((t - T.climax) * 1.3) * smooth(T.land, T.land + 0.5, t);
    face(c, t < T.land ? 'shocked' : t < T.land + 1.2 ? 'smug' : 'happy', t, 0.1);
    c.head.rotation.y = t > T.land ? 0.35 * Math.sin((t - T.land) * 1.6) : 0;
  }
  // the school bus crossing the landmark shot
  if (W.bus) { const u = clamp((t - T.land) / (T.fridge - T.land)); W.bus.position.x = W.busX0 + lerp(-40, 70, u); }
  // the fridge
  const op = smooth(T.open, T.open + 0.3, t);
  W.fridge.open(op);
}

// ---- puffs and VFX ----
function puffs(t) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 2.5), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  // milk splash droplets as small white puffs
  if (t > T.pour && t < T.ride + 0.5) emit(T.pour + 0.4, T.ride - 0.15, 30, (t0, k) => ({ t0, pos: W.splashBase.clone(), vel: v3((R(k) - 0.5) * 5, 3 + R(k + 1) * 3, (R(k + 2) - 0.5) * 5), rise: -9, size: 0.35 + R(k + 3) * 0.25, grow: 0.2, dur: 0.45, color: '#ffffff', alpha: 0.95 }));
  // the cart's dust on the street
  if (t > T.ride && t < T.pilot) emit(T.ride, T.pilot - 0.3, 16, (t0, k) => { const p = W.cartPos(t0); return { t0, pos: p.clone().add(v3(-2.2, 0.3, (R(k) - 0.5) * 2.5)), vel: v3(-3 - R(k + 1) * 2, 0.8, (R(k + 2) - 0.5)), size: 1.0 + R(k + 3), grow: 1.5, dur: 1.0, color: '#d8d2c6', alpha: 0.35 }; });
  // the tower climax: a smoke ring round the top, debris of light
  if (t > T.climax - 0.1 && t < T.climax + 2.5) for (let j = 0; j < 22; j++) { const a = j / 22 * Math.PI * 2; list.push({ t0: T.climax, pos: TOWER.clone().add(v3(Math.cos(a) * 6, W.tower.P[2] + 6, Math.sin(a) * 6)), vel: v3(Math.cos(a) * 34, 4 + R(j) * 6, Math.sin(a) * 34), size: 7, grow: 3, dur: 1.8, color: '#fff3dc', alpha: 0.55 }); }
  // the fridge's cold breath when it opens
  if (t > T.open && t < T.end) emit(T.open, T.open + 1.2, 22, (t0, k) => ({ t0, pos: FRIDGE.clone().add(v3((R(k) - 0.5) * 4, 0.6 + R(k + 1) * 6, 2.2)), vel: v3((R(k + 2) - 0.5) * 2, -0.6, 2.5 + R(k + 3) * 2), size: 1.6 + R(k + 4), grow: 2.2, dur: 1.5, color: '#eef6ff', alpha: 0.38 }));
  W.smoke.set(t, list);
}
function vfxAt(t) {
  // J: the ground vortex and the helix beam up the tower (anticipation -> payload -> cooling)
  const a0 = T.become, c0 = T.climax;
  const build = K.easeInCubic(K.remap(t, a0, a0 + 0.6)), dip = 1 - K.pulseEnvelope(t, c0 - 0.12, c0 - 0.08, c0 - 0.02, c0);
  const cool = K.remap(t, c0 + 0.2, c0 + 1.2);
  const vu = W.vortex.material.uniforms; vu.uTime.value = t; vu.uOpacity.value = t < c0 ? build * dip : 1 - cool; vu.uDissolve.value = cool * 0.9;
  W.vortex.visible = t > a0 && t < c0 + 1.25;
  const bu = W.beam.material.uniforms; bu.uTime.value = t; bu.uOpacity.value = (t < c0 ? K.remap(t, a0 + 0.3, T.wide) * dip : 1 - K.remap(t, c0, c0 + 0.12));
  W.beam.visible = t > a0 + 0.3 && t < c0 + 0.12;
  W.beam.rotation.y = t * 2.2;
  // lightning arcs from the beam to the tower's legs during the rise
  const bolting = t > T.wide && t < c0; W.bolting = bolting;
  W.bolts.forEach((b, i) => { b.mesh.visible = bolting && ((Math.floor(t * 12) + i) % 3 !== 0); });
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const hx = HOUSE.x, hz = HOUSE.z;
  // A: over his shoulder at the wall where the door was (waist-up, the empty wall beside him)
  add('wall', 0, (u) => ({ pos: v3(hx + 5.2 - u * 0.6, 6.6, hz + 13.5 - u * 1.2), look: v3(hx + 0.2, 4.9, hz + 0.6), fov: 46 }));
  // B: the house from the street; a crane up to the door on the roof
  add('roof', T.roof, (u) => { const k = easeInOut(u); return { pos: v3(hx + 1.5, lerp(7, 14, k), hz + lerp(52, 40, k)), look: v3(hx, lerp(20, RIDGE.y + 3.5, k), lerp(hz, RIDGE.z, k)), fov: lerp(58, 40, k) }; });
  // C: him on the phone, medium (the grey "before")
  add('phone', T.phone, (u) => ({ pos: v3(hx + 6 + 4.4, 5.0, hz + 16 + 10.5 - u * 0.8), look: v3(hx + 6, 4.0, hz + 16), fov: 44 }));
  // D: the plumber on the roof plunging the door, from the street, high
  add('plumber', T.plumber, (u) => ({ pos: v3(hx + 9 - u * 1.5, RIDGE.y + 6, RIDGE.z + 30), look: v3(hx + 0.5, RIDGE.y + 2.5, RIDGE.z + 1), fov: 46 }));
  // E/F: the studio: full body, the throw, the freeze; then the glass (a push-in)
  add('void', T.voidA, (u, t) => { const k = smooth(T.instead, T.instead + 1.2, t); return { pos: CYC.clone().add(v3(1.2, lerp(4.6, 4.9, k), lerp(19, 12.5, k))), look: CYC.clone().add(v3(0.2, lerp(3.6, 4.4, k), 0)), fov: lerp(50, 46, k) }; });
  // G: the lawn, low three-quarter: the milk on the grass
  add('pour', T.pour, (u) => ({ pos: POUR.clone().add(v3(1.8 - u, 3.8, 13.5)), look: POUR.clone().add(v3(1.7, 2.3, 0.8)), fov: 54 }));
  // H1: riding: tracking beside the cart, a little ahead
  add('ride', T.ride, (u, t) => { const p = W.cartPos(t); return { pos: p.clone().add(v3(6.5, 5.0, 12.5)), look: p.clone().add(v3(1.0, 4.6, 0)), fov: 52 }; });
  // H2: behind and low: the tower ahead down the street; then the lamp
  add('arrive', T.arrive, (u, t) => { const p = W.cartPos(t), k = smooth(T.lampW - 0.5, T.lampW + 0.1, t); return { pos: p.clone().add(v3(lerp(-18, 9, k), lerp(3.0, 5.2, k), lerp(14, 8.5, k))), look: lp3(p.clone().add(v3(40, 45, -4)), p.clone().add(v3(0, 5.2, 0)), k), fov: lerp(64, 52, k) }; });
  // I: under the tower: the pilot takes the lamp (two-shot, full bodies, the legs behind)
  add('pilot', T.pilot, (u) => { const h = W.cartPos(T.pilot).add(v3(-2.5, 0, 3.0)); return { pos: h.clone().add(v3(4.0 - u * 0.8, 4.2, 19)), look: h.clone().add(v3(2.2, 4.6, 0)), fov: 54 }; });
  // J1: the vortex under him, he lifts
  add('become', T.become, (u) => { const h = TOWER.clone().add(v3(-4, 0, 26)); return { pos: h.clone().add(v3(3.5, 3.0 + u * 3, 17 - u * 2)), look: h.clone().add(v3(0, 5.5 + u * 4, 0)), fov: 56 }; });
  // J2: the whole tower, low: the beam carries him up; the head pops on the top
  add('tower', T.wide, (u, t) => { const k = smooth(T.climax, T.climax + 1.2, t); return { pos: TOWER.clone().add(v3(-60 + 20 * u, 10, 330 - 40 * u)), look: TOWER.clone().add(v3(0, lerp(150, 178, k), 0)), fov: 64 }; });
  // J3: the top, closer: the head pops on
  add('top', T.climax - 0.02, (u) => ({ pos: TOWER.clone().add(v3(-30 + 8 * u, W.tower.P[2] - 30, 120 - 14 * u)), look: TOWER.clone().add(v3(0, W.tower.P[2] + 8, 0)), fov: 50 }));
  // K: the landmark: down the street, the tower with his face at the end of it
  add('land', T.land, (u) => ({ pos: v3(-30 + u * 18, 9.5, ST_Z + 1.5), look: v3(TOWER.x, 105, ST_Z), fov: 50 }));
  // L: the kitchen: the fridge, front on (medium, a slow push)
  add('fridge', T.fridge, (u) => ({ pos: FRIDGE.clone().add(v3(0.6, 6.2, 24 - u * 3)), look: FRIDGE.clone().add(v3(0, 5.0, 0)), fov: 50 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome (engine/colormono.js) and the optical pass ----
function colourAt(t, sh) {
  const n = sh.name; let s = { mono: 0 };
  if (n === 'phone' || n === 'plumber') s = { mono: 0.82, tint: '#9fb4cc', tintAmt: 0.55, contrast: 1.05, keepAmt: 0 };                 // the grey "before"
  else if (n === 'void') {
    const frz = t >= T.mistake + 0.04 && t < T.hold1 + 0.04;
    if (t < T.mistake + 0.04) s = { mono: 0.82, tint: '#9fb4cc', tintAmt: 0.55, contrast: 1.05, keepAmt: 0 };
    else if (frz) s = { mono: 1, tint: '#ffffff', tintAmt: 0, contrast: 1.45, keepAmt: 1, keepSat: 1.4, only: [W.ph] };                // the freeze: B&W, the phone in colour
    else if (t < T.instead) s = { mono: 0.9, tint: '#9fb4cc', tintAmt: 0.4, contrast: 1.15, keepAmt: 1, only: [W.ph] };
    else { const r = K.easeOutExpo(K.remap(t, T.instead, T.instead + 0.5)); s = r < 0.999 ? { mono: 1, contrast: 1.2, keepAmt: 1, only: [W.glass], burst: { at: W.glass.getWorldPosition(v3()).add(v3(0, 1, 0)), r: r * 1.45, soft: 0.06, ring: 0.9 } } : { mono: 0 }; }
  } else if (n === 'become') { const k = smooth(T.become, T.become + 0.4, t); s = { mono: k, contrast: 1.25, keepAmt: 1, keepSat: 1.3, only: [W.hero.root, W.vortex] }; }
  else if (n === 'tower' || n === 'top') {
    if (t < T.climax) s = { mono: 1, contrast: 1.3, keepAmt: 1, keepSat: 1.3, only: [W.beam, W.hero.root] };
    else { const r = K.easeOutExpo(K.remap(t, T.climax, T.climax + 0.6)); s = r < 0.999 ? { mono: 1, contrast: 1.3, keepAmt: 1, only: [W.towerHead.root], burst: { at: TOWER.clone().setY(W.tower.P[2] + 12), r: r * 1.5, soft: 0.05, ring: 1.0, ringColour: '#fff2c8' } } : { mono: 0 }; }
  } else if (n === 'fridge') {
    if (t < T.open) s = { mono: 0.92, tint: '#c9d2dc', tintAmt: 0.25, contrast: 1.15, keepAmt: 1, keepSat: 1.3, only: [W.fridge] };       // a grey kitchen, the red fridge
    else { const r = K.easeOutExpo(K.remap(t, T.open + 0.05, T.open + 0.6)); s = r < 0.999 ? { mono: 0.92, contrast: 1.15, keepAmt: 1, only: [W.fridge, W.neigh.root], burst: { at: FRIDGE.clone().add(v3(0, 4.5, 1.8)), r: r * 1.45, soft: 0.06, ring: 0.8, ringColour: '#fff6e6' } } : { mono: 0 }; }
  }
  if (Q.get('nocm')) s = { mono: 0 };
  W.cm.set(s);
}
function impactAt(t, camera) {
  const u = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); u.uTime.value = t;
  // the "mistake" freeze: a 2-frame diagonal slash cut as it lands
  if (t >= T.mistake + 0.04 && t < T.mistake + 0.04 + 2 / 60) { u.uImpactMode.value = 1; u.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.ph.getWorldPosition(v3()), camera); }
  // the tower: eclipse corona impact frame + a shockwave from the head
  const c0 = T.climax;
  if (t > c0 - 0.3 && t < c0 + 1.2) {
    K.setImpactTargetWorldPos(W.impact, TOWER.clone().setY(W.tower.P[2] + 12), camera);
    if (t >= c0 && t < c0 + 2 / 60) { u.uImpactMode.value = 2; u.uImpactFrame.value = 1; }
    const sw = K.remap(t, c0, c0 + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.07 * (1 - sw) : 0;
    u.uHeatHaze.value = 0.5 * K.pulseEnvelope(t, T.wide, T.wide + 0.2, c0, c0 + 0.4);
  }
  // the fridge door: a small shockwave of cold light
  if (t > T.open && t < T.open + 0.8) { K.setImpactTargetWorldPos(W.impact, FRIDGE.clone().add(v3(0, 4.5, 1.8)), camera); const sw = K.remap(t, T.open + 0.05, T.open + 0.65); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.045 * (1 - sw) : 0; }
}

function renderAt(t) {
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const indoor = sh.name === 'void' || sh.name === 'fridge';
  applyEnv(ctx, indoor ? ENV_IN : ENV);
  W.skyBand.visible = !indoor;
  W.camPos = sh.pos;
  // the void shot runs on picture time (the freeze)
  const tp = sh.name === 'void' ? pt(t) : t;
  if (sh.name === 'void' && !W.throwFrom) { const t0 = T.mistake - 0.005; poseHero(t0); propsAt(t0); W.scene.updateMatrixWorld(true); W.throwFrom = W.ph.getWorldPosition(v3()); }   // where the throw leaves the hand (any frame order)
  poseHero(t); posePlumber(t); posePilot(t); poseNeigh(t);
  propsAt(tp === t ? t : t);
  W.scene.updateMatrixWorld(true);
  if (W.splashAt) W.splashBase = W.splashAt.clone();
  puffs(t);
  vfxAt(t);
  // the camera is posed first (frame() renders): the camera-facing bolts and the post's target need it
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  if (W.bolting) { const top = W.hero.root.position.clone().add(v3(0, 3, 0)); W.bolts.forEach((b, i) => { const leg = TOWER.clone().add(v3((i % 2 ? 1 : -1) * 40, 18 + i * 25, (i < 2 ? 1 : -1) * 40)); b.update(top, leg, { cameraPos: cam.position, seed: Math.floor(t * 24) + i * 7, widthStart: 1.2, widthEnd: 0.4 }); b.mesh.visible = (Math.floor(t * 12) + i) % 3 !== 0; }); } else W.bolts.forEach((b) => { b.mesh.visible = false; });
  colourAt(t, sh);
  impactAt(t, cam);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.climax, 0.7, 1.4), sk(T.open, 0.3, 0.6), sk(T.mistake + 0.04, 0.15, 0.5));
  frame(ctx, t, sh, { steady: !['ride', 'arrive'].includes(sh.name), shake, shadowSpan: sh.name === 'tower' || sh.name === 'land' || sh.name === 'top' ? 220 : 70, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep741', { look: 'pro', avatars: [HERO, PLUMB, PILOT, NEIGH] }); TL = ctx.TL; buildT();
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.2; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '96px', top: '1250px', webkitTextStroke: '18px #000', textShadow: '0 8px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'smirk', 'laugh', 'angry', 'blink']);
  await loadPF([LAMP_PF]);
  // the sets
  W.sub = await suburb(scene);
  W.kit = await kitchen(scene, KIT);
  W.cyc = cyc('#79b9c4'); W.cyc.position.copy(CYC); scene.add(W.cyc);
  { const plant = pf(LAMP_PF, { parent: scene }); plant.visible = false; }
  W.tower = eiffel(300, 52); W.tower.position.copy(TOWER); scene.add(W.tower);
  // the road on to the tower past the kit's east edge
  { const road = new THREE.Mesh(new THREE.BoxGeometry(420, 0.2, 7.0 * PFS / 3.4 * 3.4 * 0.95), new THREE.MeshStandardMaterial({ color: '#55595f', roughness: 0.9 })); road.position.set(130 + 210, 0.02, ST_Z); road.receiveShadow = true; scene.add(road); }
  // a Ponlai sky band (the noon plate's sky, above its horizon) round everything outdoors
  { const tex = await new THREE.TextureLoader().loadAsync('/web/assets/ponlai/heart_noon.jpg'); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping; tex.repeat.set(4, 1);
    const g = new THREE.CylinderGeometry(5200, 5200, 3200, 64, 1, true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, lerp(0.665, 0.995, uv.getY(i)));
    W.skyBand = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })); W.skyBand.position.set(0, 1600 - 60, 0); W.skyBand.renderOrder = -10; scene.add(W.skyBand); }
  // the house: the front door is gone (a patch of its siding), the door stands on the roof ridge
  { const patch = new THREE.Mesh(new THREE.BoxGeometry(4.3, 7.6, 0.4), new THREE.MeshStandardMaterial({ color: '#ecebe2', roughness: 0.85 })); patch.position.set(HOUSE.x, HOUSE.deck + 3.75, HOUSE.z + 0.12); patch.castShadow = patch.receiveShadow = true; scene.add(patch); }
  W.roofDoor = door(1); W.roofDoor.position.set(HOUSE.x, RIDGE.y - 0.4, RIDGE.z); scene.add(W.roofDoor);
  W.roofDoor.leaf.material = W.roofDoor.leaf.material.clone(); W.roofDoor.leaf.material.color.set('#0f4d22');
  // the bus: kept by the kit so it can drive through the landmark shot
  W.bus = W.sub.place.of('yellow-school-bus')[0]; if (W.bus) W.busX0 = W.bus.position.x;
  // props
  W.cart = shoppingCart(); scene.add(W.cart);
  W.lamp = new THREE.Group(); scene.add(W.lamp); { const m = pf(LAMP_PF, { parent: W.lamp }); W.lampShade = []; m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); const hsl = {}; o.material.color.getHSL(hsl); if (hsl.s > 0.4 && hsl.l > 0.35) { o.material.emissive = new THREE.Color('#ffb648'); o.material.emissiveIntensity = 0.15; W.lampShade.push(o.material); } } }); }
  W.lampLight = new THREE.PointLight('#ffc070', 0, 30, 1.6); W.lampLight.position.set(0, 5.4, 0); W.lamp.add(W.lampLight);
  W.fridge = redFridge(4.8, 8.2, 3.4); W.fridge.position.copy(FRIDGE); scene.add(W.fridge);
  W.glass = milkGlass(); W.stream = milkStream(); scene.add(W.stream);
  W.puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: '#fbfbf6', roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.06 })); W.puddle.rotation.x = -Math.PI / 2; scene.add(W.puddle);
  W.plg = plunger(); scene.add(W.plg);
  W.smoke = smoke(scene, 240);
  // the cast
  U.skinGlow = 0.12;
  W.hero = mk(HERO, '#f2c79a'); W.plumb = mk(PLUMB, '#c98d5e'); W.pilot = mk(PILOT, '#e8b98e'); W.neigh = mk(NEIGH, '#6b4430');
  W.towerHead = mk(HERO, '#f2c79a');
  U.skinGlow = 0.1;
  { const c = W.hero; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; }
  // the giant head on the tower: the same avatar, everything but the head hidden
  { const c = W.towerHead; const hm = new Set(); c.head.traverse((o) => hm.add(o));
    c.hideBody = () => c.root.traverse((o) => { if (o.isMesh && !hm.has(o)) o.visible = false; });
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.hideBody();
    const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    c.headBase = hb.min.y; c.big = 20; }
  // hands: the phone and the glass in his right (arms[1]) hand
  W.hand = W.hero.elbow[1];
  W.ph = phone(); W.hand.add(W.ph);
  W.ph.children[0].material = W.ph.children[0].material.clone(); W.ph.children[0].material.color.set('#e0202a'); W.ph.children[0].material.metalness = 0.2;   // a red case: the colour accent
  W.hand.add(W.glass); W.glass.position.set(0, -W.hero.J.fa * 0.98, 0.55); W.glass.scale.setScalar(0.95 / QS); W.glass.rotation.set(0, 0, 0);
  // the pilot's cap on his head (his own hat hidden)
  W.cap = pilotCap(); W.pilot.head.add(W.cap);
  { const hb = new THREE.Box3(); W.pilot.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); W.pilot.root.updateMatrixWorld(true); const top = W.pilot.head.worldToLocal(v3(0, hb.max.y, 0)); W.cap.position.set(0, top.y - 0.55, 0.05); W.cap.scale.setScalar(0.62 / QS); }
  // the cart's path: down the street to the tower, a stop between its legs
  const X0 = -60, X1 = TOWER.x - 70, X2 = TOWER.x - 26;
  W.cartPos = (t) => {
    if (t < T.arrive) { const u = clamp((t - T.ride + 0.2) / (T.arrive - T.ride + 0.2)); return v3(lerp(X0, X0 + 60, u), 0, ST_Z + 2); }
    const u = clamp((t - T.arrive) / (T.pilot - 0.3 - T.arrive)); return v3(lerp(X1, X2, easeOut(u)), 0, ST_Z + 2);
  };
  W.cartSpeed = (t) => W.cartPos(t + 0.02).distanceTo(W.cartPos(t)) / 0.02;
  // the lamp's pole in front of the holder: two grip points up the pole
  W.lampGrip = (c, side, pil) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(xs(0, (pil ? 0.95 : 1.05) + (side ? 4.0 : 3.1), 1.75)); };
  // VFX (engine/vfxkit): the vortex, the helix beam, the dome flash, the bolts; the optical pass; the colour pass last
  const tex = K.createVfxTextureAtlas(false);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.6, 26, 96, 12, 0.6), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#5a2a06', colorMid: '#ffb02e', colorInner: '#fff0a0', colorHot: '#ffffff' }));
  W.vortex.position.copy(TOWER).add(v3(-4, 0.12, 26)); scene.add(W.vortex);
  W.beam = new THREE.Mesh(K.createBeamHelixGeometry(1, 1, 5, 0.5), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#6a2a04', colorMid: '#ffb53a', colorHot: '#fff8e0' }));
  W.beam.scale.set(9, W.tower.P[2] + 6, 9); W.beam.position.copy(TOWER).add(v3(-2, 0, 13)); scene.add(W.beam);
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2, 3].map(() => { const b = K.createLightningStrip(22, boltMat); scene.add(b.mesh); b.mesh.visible = false; return b; });
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0009, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.ph); W.cm.keep(W.glass); W.cm.keep(W.hero.root); W.cm.keep(W.vortex); W.cm.keep(W.beam); W.cm.keep(W.towerHead.root); W.cm.keep(W.fridge); W.cm.keep(W.neigh.root);
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, x]) => [k, +x.toFixed(2)]))));
  window.__ep741 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, T.climax + 0.8, T);
}
