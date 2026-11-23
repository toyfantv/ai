// HEART-001 "The Last Empty Seat" (episode 501). Script: video-farm stories/scripts/HEART-001_the_last_empty_seat.md.
// A coast bus. Grayson (14) keeps the seat beside him free with a folded paw-print blanket for thirty days and never says who
// it is for. The old woman asks, the workman grumbles, the small girl stares; one by one they start keeping it for him. Day 24:
// a photo of his little dog Peanut, lying on that blanket; she ran off at Gull Point. Day 30, golden hour: the doors open on the
// empty stop, one bark, and Peanut runs down the aisle, jumps onto the blanket and curls up. "The seat was never empty."
// Sea and sky: Ponlai stills (tools/ponlai.py) on a far cylinder, one per time of day, and a Ponlai clip behind the one exterior shot.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov;...  ?lineup=farm_a,farm_b  ?day=30 (force a day's light)  ?shot=name (hold one shot's staging)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, noise1 } from '../engine/core.js';
import { makeCharacter, pose } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { dust } from '../engine/atmos.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { loadArt } from '../engine/elevator.js';
import { model } from '../engine/library.js';
import { Batch, surf, paint } from '../engine/kit.js';
import { BUS, rowZ, PF_BUS, coastBus, coastRoad, seaBackdrop, blanket, blanketOpen, photoPrint, trolleyBag, lunchbox, newspaper, peanut } from '../engine/coastbus.js';

const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
let ctx, L, EV, CAPS;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const LINEUP = Q.get('lineup') ? Q.get('lineup').split(',') : null, FACES = Q.get('faces') ? Q.get('faces').split(',') : null;

// ---- the cast: [avatar, scale, skin] ----
const AV = { gray: ['farm_grayson', 0.9], old: ['farm_grandma', 0.92], work: ['farm_marcus_hardhat', 1.02], girl: ['farm_ep35_girl', 0.68], mom: ['farm_classic_mom', 0.96], drv: ['farm_old_man', 1.0],
  pack: ['farm_leo', 0.98] };
// the regulars, in the same seats every day: [avatar, scale, row, col]
const EXTRA = { a: ['farm_city_woman', 0.95, 0, 'win'], b: ['farm_beanie_guy', 1.0, 0, 'aisle'], c: ['farm_chloe', 0.93, 1, 'win'], d: ['farm_omar', 1.0, 1, 'aisle'],
  e: ['farm_skater_boi', 0.92, 3, 'win'], f: ['farm_nia', 0.94, 3, 'aisle'], g: ['farm_john', 1.0, 4, 'win'], h: ['farm_claire', 0.94, 4, 'aisle'], i: ['farm_grandpa', 0.97, 3, 'single'],
  j: ['farm_zoe', 0.93, 4, 'single'], k: ['farm_ethan', 0.98, 5, 'win'], l: ['farm_maya', 0.93, 6, 'r1'], m: ['farm_jake', 0.98, 6, 'r3'] };
const HERO = 2, HZ = rowZ(HERO);
const SEAT_G = { x: BUS.xWin, z: HZ }, SEAT_B = { x: BUS.xAisle, z: HZ }, SEAT_OLD = { x: BUS.xSingle, z: HZ }, SEAT_GIRL = { x: BUS.xSingle, z: rowZ(1) }, SEAT_MOM = { x: BUS.xSingle, z: rowZ(0) };
const BLK = v3(BUS.xAisle + 0.25, BUS.seatY, HZ - 0.05);        // where the folded blanket lies
const SPEED = 37;                                                // the bus: units a second (about 40 km/h)

// ---- light: one palette per time of day; the plate decides the mood, the palette follows it ----
const BASE = { ...DAY, ...P({ top: '#7fb2e6', horizon: '#cfe3f3', haze: '#d6e3ea', sunColor: '#fff1dc', hemiSky: '#dfeaf2', hemiGround: '#b9ad98' }),
  sunDir: v3(0.78, 0.5, -0.3), sunI: 2.5, sunDisc: 0, hemiI: 1.0, amb: 0.3, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.1, contrast: 0.98, clarity: 0.28,
  bounce: 0.5, fogNear: 900, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
const PAL = {
  dawn: { ...BASE, ...P({ sunColor: '#ffc9a0', hemiSky: '#e6d3de', hemiGround: '#a89aa0', horizon: '#f2cfd0' }), sunDir: v3(0.86, 0.2, -0.42), sunI: 2.0, hemiI: 0.9, amb: 0.3, envI: 0.5, saturation: 1.08 },
  noon: { ...BASE, ...P({ sunColor: '#fffaf0', hemiSky: '#cfe4ff', hemiGround: '#c8c2b0', horizon: '#d6ecff' }), sunDir: v3(0.42, 0.88, -0.2), sunI: 3.1, hemiI: 1.1, amb: 0.3, envI: 0.6, saturation: 1.16 },
  aft: { ...BASE, ...P({ sunColor: '#fff0d2', hemiSky: '#d6e6f6', hemiGround: '#c4b9a2' }), sunDir: v3(0.74, 0.56, 0.3), sunI: 2.8, hemiI: 1.0, amb: 0.3, envI: 0.55, saturation: 1.14 },
  morn: { ...BASE, ...P({ sunColor: '#fff3df', hemiSky: '#d8eaf8', hemiGround: '#bfb6a2' }), sunDir: v3(0.8, 0.44, -0.36), sunI: 2.7, hemiI: 1.0, amb: 0.3, envI: 0.55, saturation: 1.14 },
  dusk: { ...BASE, ...P({ sunColor: '#ffa894', hemiSky: '#b9aee0', hemiGround: '#7f7896', horizon: '#d8b4d0' }), sunDir: v3(0.92, 0.16, 0.34), sunI: 1.2, hemiI: 0.85, amb: 0.26, envI: 0.42, saturation: 1.08, exposure: 1.0 },
  gold: { ...BASE, ...P({ sunColor: '#ffad62', hemiSky: '#f0c8a4', hemiGround: '#a8805e', horizon: '#ffcf9c' }), sunDir: v3(0.95, 0.13, -0.2), sunI: 3.6, hemiI: 0.95, amb: 0.32, envI: 0.5, saturation: 1.2, bounce: 0.8 },
};
// day -> { pal, plate, yaw (the plate turned, so each day has its own piece of sea), lamps, gain }
const DAYS = { 1: { pal: 'dawn', plate: 'sunrise', yaw: 0.12, lamps: 0.5 }, 6: { pal: 'noon', plate: 'noon', yaw: 0.3, lamps: 0 }, 11: { pal: 'aft', plate: 'aft', yaw: -0.2, lamps: 0 },
  14: { pal: 'morn', plate: 'morn', yaw: 0.3, lamps: 0 }, 17: { pal: 'dusk', plate: 'sunrise', yaw: 0.6, lamps: 1, gain: 0.95 }, 19: { pal: 'morn', plate: 'fair', yaw: -0.3, lamps: 0 },
  24: { pal: 'dusk', plate: 'sunrise', yaw: -0.5, lamps: 1, gain: 0.9 }, 30: { pal: 'gold', plate: 'gold', yaw: 0.1, lamps: 0.12, gain: 1.3 } };
// the plates (tools/ponlai.py stills, 3240x1920, fov 46, looking 7 degrees down): gold is Ponlai's dusk preset, the sun on the horizon
const PLATES = { sunrise: 'heart_sunrise', noon: 'heart_noon', aft: 'heart_aft', morn: 'heart_morn', fair: 'heart_gold', gold: 'heart_dusk' };

// ---- helpers ----
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const SC = (c) => c.spec.scale || 1;
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpYaw = (a, b, k) => a + wrap(b - a) * k;
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * SC(c), 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), a = wrap(yawTo(n, p) - c.root.rotation.y); const base = c.neck.rotation.x; c.neck.rotation.y = clamp(a, -1.25, 1.25) * k; c.neck.rotation.x = base * (1 - k) + clamp(-Math.atan2(p.y - n.y - 0.6, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.5) * k + base * k * 0.6; }
const grip = (c, side, back = 0.3, fwd = 0.1) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -(c.J.fa - back), fwd)); };
const armReach = (c) => (c.J.ua + c.J.fa) * SC(c);
const shoulder = (c, side) => { c.root.updateMatrixWorld(true); return c.arms[side].getWorldPosition(v3()); };
// an arm to a point: straight if it is in reach, else pointing at it
function reach(c, side, p, k = 1) { aimArm(c, side, p, k); }
const capT = (txt, after = 0) => { const c = CAPS.find((x) => x.text === txt && x.start >= after - 0.01); return c ? c.start : after; };

// seated on a bus seat ({ x, z }, facing -z): the shins hang in front of the shallow cushion, the back leans to the seat back
function sit(c, seat, t, o = {}) {
  const s = SC(c), lean = o.lean ?? 0.3;
  const kneeZ = seat.z + BUS.seatFront - 0.42 * s, hipZ = kneeZ + c.J.thigh * s;
  place(c, v3(seat.x + (o.dx || 0), 0, hipZ + (o.dz || 0)), o.yaw ?? Math.PI);
  c.hips.position.y = (BUS.seatY + 0.46 * s + (o.dy || 0)) / s;
  const sw = o.swing ? Math.sin(t * 3.6 + (o.ph || 0)) * o.swing : 0;
  c.legs.forEach((l, i) => { l.rotation.x = -1.5 + (i ? sw : -sw); c.knee[i].rotation.x = 1.5 + (i ? -sw : sw) * 0.6; });
  const br = Math.sin(t * 1.9 + (o.ph || 0)) * 0.012;
  c.torso.rotation.x = -lean + br; c.neck.rotation.x = lean * 0.85;
  // hands on the lap
  c.arms[0].rotation.set(-0.12 - lean * 0.4, 0, -0.08); c.arms[1].rotation.set(-0.12 - lean * 0.4, 0, 0.08); c.elbow[0].rotation.set(-1.05, 0, 0); c.elbow[1].rotation.set(-1.05, 0, 0);
}
// the bus rocks: every body leans a little with it
function swayBody(c, t, k = 1, ph = 0) { c.torso.rotation.z += Math.sin(t * 1.7 + ph) * 0.02 * k + W.bend * 0.1; c.neck.rotation.z -= Math.sin(t * 1.7 + ph) * 0.012 * k; }
function stand(c, p, yaw, t, o = {}) { place(c, p, yaw); pose(c, 'idle', t + (o.ph || 0)); if (o.strap) { aimArm(c, o.strap === 'L' ? 1 : 0, v3(o.strapX ?? (p.x < -1.9 ? -4.35 : 0.6), 6.1, p.z + (o.strapDz || 0)), 1); } }
function walkAlong(c, a, b, t0, t1, t, o = {}) { const u = clamp((t - t0) / (t1 - t0)), p = lp3(a, b, u), moving = u > 0 && u < 1; place(c, p, yawTo(a, b)); pose(c, moving ? (o.run ? 'run' : 'walk') : 'idle', (t - t0) * (o.rate || 0.9)); if (moving && !o.run) { c.legs.forEach((l) => { l.rotation.x *= 0.85; }); } return { u, moving }; }

// ---- when things happen ----
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const E = {};
  E.est = s(1) - 0.1; E.ask = s(2) - 0.28; E.taken1 = s(3) - 0.14; E.aisle = s(4) - 0.16; E.blanket = s(5) - 0.12; E.gull1 = s(6) - 0.15;
  E.serious = s(7) - 0.3; E.taken2 = s(8) - 0.14; E.past = s(9) - 0.18; E.who = s(10) - 0.28; E.smile = s(11) - 0.14;
  E.slide = s(12) - 0.2; E.slideGo = s(12) + 0.25; E.caught = capT('SOMEONE ELSE CAUGHT IT.', s(12)) + 0.1; E.still = s(13) - 0.42; E.pat = s(13) + 0.35;
  E.late = s(14) - 0.2; E.driver = s(15) - 0.14; E.doors19 = capT('DOORS OPEN.', s(15)) - 0.06; E.gate = s(16) - 0.55; E.arrive = s(17) - 0.25; E.lay = s(17) + 1.25;
  E.dog = s(18) - 0.3; E.name = s(19) - 0.14; E.photo = s(20) - 0.2; E.match = s(20) + 1.3; E.ranoff = s(21) - 0.18; E.looked = s(22) - 0.18;
  E.day30 = s(23) - 0.3; E.empty = capT('THE STOP WAS EMPTY.', s(23)) - 0.1; E.wait = e(23) + 0.4; E.bark = e(23) + 1.45; E.heads = E.bark - 0.06; E.doorway = E.bark + 0.6;
  E.peanutQ = s(24) - 0.22; E.run = e(24) + 0.3; E.jump = E.run + 1.5; E.land = E.jump + 0.5; E.turned = E.land + 0.75; E.curled = E.turned + 0.7; E.hand = E.curled + 0.1;
  E.end = s(25) - 0.55; E.stop30 = E.day30 + 1.55; E.open30 = E.stop30 + 0.25;
  return E;
}
// which day a shot is in
const DAY_OF = { hook: 1, est: 1, ask: 1, taken1: 1, aisle: 1, blanket: 1, gull1: 1, serious: 6, taken2: 6, past: 11, who: 14, smile: 14, slide: 17, still: 17, late: 19, driver: 19, doors19: 19, gate: 19, arrive: 19,
  dog: 24, name: 24, photo: 24, match: 24, ranoff: 24, looked: 24, day30: 30, empty: 30, wait: 30, heads: 30, doorway: 30, peanutQ: 30, run: 30, jump: 30, end: 30 };
const MARK = { est: 'DAY 1', serious: 'DAY 6', past: 'DAY 11', who: 'DAY 14', slide: 'DAY 17', late: 'DAY 19', dog: 'DAY 24', day30: 'DAY 30' };

// ---- the outside: how far the bus has driven, and where Gull Point is (null = somewhere else on the route) ----
function outside(t, shot) {
  const E = EV; let scroll = t * SPEED, stopZ = null, door = 0, sway = 1;
  const arrive = (t0, dur, dist = 46) => { const u = clamp((t - t0) / dur), k = 1 - (1 - u) * (1 - u); return { z: -dist * (1 - k), v: 2 * dist / dur * (1 - u) }; };   // easing to a halt at t0 + dur
  if (shot === 'gull1') { const a = arrive(E.gull1 - 0.4, 2.0); stopZ = a.z; scroll = 230 + (46 + a.z) - 46; sway = a.v / (2 * 46 / 2.0); door = smooth(E.gull1 + 1.7, E.gull1 + 2.15, t); }
  else if (['late', 'driver', 'doors19', 'gate', 'arrive'].includes(shot)) { stopZ = 36; scroll = 230; sway = 0; door = 1 - smooth(E.lay - 0.2, E.lay + 0.4, t); }
  else if (shot === 'ranoff' || shot === 'looked') { stopZ = -52 + (t - E.ranoff) * SPEED; }
  else if (DAY_OF[shot] === 30 && shot !== 'est') { const a = arrive(E.day30 - 0.3, E.stop30 - E.day30 + 0.3, 40); stopZ = a.z; scroll = 230 + a.z; sway = clamp(a.v / 40); door = smooth(E.open30, E.open30 + 0.5, t); }
  return { scroll, stopZ, door, sway };
}

// ---- the cast ----
function people() {
  const mk = (avatar, scale) => { const c = makeCharacter({ avatar, alti: true, skin: '#f2c79a', caustic: false, scale }); ctx.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); rs(c); c.root.visible = false; return c; };
  for (const [k, [avatar, scale]] of Object.entries(AV)) { W[k] = mk(avatar, scale); W[k].key = k; }
  W.ex = {}; for (const [k, [avatar, scale, row, col]] of Object.entries(EXTRA)) { const c = mk(avatar, scale); c.seat = W.bus.seat(row, col); c.ph = k.charCodeAt(0) * 1.7; W.ex[k] = c; }
  W.main = Object.keys(AV).map((k) => W[k]);
}
// Grayson's hoodie is navy as captured: turn it green (the baked torso and arm textures go through a canvas, navy onto a green ramp)
async function greenHoodie(c) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh || seen.has(o.material)) return; seen.add(o.material); const m = o.material;
    if (!m.map) { const k = m.color; if (k && k.b > k.g * 1.15 && k.b > k.r * 1.15) m.color.set('#3f8f4f'); return; }
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!/UpperTorso|LowerTorso|UpperArm|LowerArm|Hand|acc_/.test(src) || /Head/.test(src)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; let n = 0;
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i], gg = a[i + 1], b = a[i + 2]; if (!(b > r * 1.12 && b >= gg * 1.02 && b > 26)) continue;      // navy / blue cloth only
        const lum = (0.3 * r + 0.59 * gg + 0.11 * b) / 255, v = clamp(lum * 2.6 + 0.12, 0, 1.25);
        a[i] = Math.min(255, 58 * v + 10); a[i + 1] = Math.min(255, 150 * v + 26); a[i + 2] = Math.min(255, 78 * v + 12); n++;
      }
      if (!n) return; g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}

// ---- staging: everybody, every frame ----
function extras(t, shot) {
  const d = DAY_OF[shot], E = EV;
  for (const [k, c] of Object.entries(W.ex)) {
    sit(c, c.seat, t, { ph: c.ph }); swayBody(c, t, W.sway, c.ph);
    const m = Math.floor(c.ph * 3 + d) % 4;   // what they are doing today
    if (m === 0) { c.neck.rotation.y = (c.seat.x > 0 ? -1 : 1) * (0.55 + 0.08 * Math.sin(t * 0.5 + c.ph)); }                 // looking out of the window
    else if (m === 1) { c.neck.rotation.x += 0.3; c.arms[0].rotation.x = -0.95; c.arms[1].rotation.x = -0.95; c.elbow[0].rotation.x = -1.0; c.elbow[1].rotation.x = -1.0; }   // a phone in the lap
    else if (m === 2) { c.neck.rotation.y = 0.12 * Math.sin(t * 0.4 + c.ph); }
    else { c.neck.rotation.x += 0.12; c.neck.rotation.z += 0.08; }
    let f = 'neutral';
    if (d === 30 && t > E.bark + 0.15) { lookAtP(c, t > E.run + 0.3 ? W.dog.root.position.clone().add(v3(0, 0.8, 0)) : v3(6, 2, -18), 0.85 * smooth(E.bark + 0.15 + (c.ph % 0.3), E.bark + 0.6 + (c.ph % 0.3), t)); f = t > E.land ? 'happy' : 'surprised'; }
    face(c, f, t, c.ph % 1);
  }
  // the old man's newspaper
  { const c = W.ex.i, np = W.paper; c.arms[0].rotation.set(-1.05, 0, -0.25); c.arms[1].rotation.set(-1.05, 0, 0.25); c.elbow[0].rotation.x = -0.7; c.elbow[1].rotation.x = -0.7; c.neck.rotation.x += 0.2; c.neck.rotation.y = 0;
    if (!(d === 30 && t > E.bark + 0.3)) { np.visible = true; const hp = H(c); np.position.set(hp.x, hp.y - 1.25, hp.z - 1.45); np.rotation.set(-0.35, Math.PI, 0); } else { np.visible = true; const hp = H(c); np.position.set(hp.x, hp.y - 2.3, hp.z - 1.3); np.rotation.set(-1.3, Math.PI, 0); c.arms[0].rotation.x = -0.6; c.arms[1].rotation.x = -0.6; } }
}
const BK = { rest: () => { W.blk.visible = true; W.blk.position.copy(BLK); W.blk.rotation.set(0, 0, 0); } };
// Grayson in his seat, his left hand flat on the blanket
function graySeated(t, o = {}) {
  const c = W.gray; sit(c, SEAT_G, t, { ph: 0.4, lean: o.lean ?? 0.3 }); swayBody(c, t, W.sway, 0.4);
  if (o.hand !== false) { const tp = W.blk.position.clone().add(v3(1.15, W.blk.H + 0.42, -0.02)); aimArm(c, 1, tp, 1); c.elbow[1].rotation.set(0, 0, 0); c.torso.rotation.z -= 0.05; }
  return c;
}
const mother = (t) => { const c = W.mom; sit(c, SEAT_MOM, t, { ph: 2.2 }); swayBody(c, t, W.sway, 2.2); c.neck.rotation.y = 0.5; face(c, 'neutral', t, 0.8); };
const girlSeated = (t) => { const c = W.girl; sit(c, SEAT_GIRL, t, { ph: 1.1, swing: 0.3 }); swayBody(c, t, W.sway, 1.1); return c; };
// the girl standing on her seat, turned round, arms folded on the seat back, chin on them
function girlBackwards(t, k = 1) {
  const c = W.girl, s = SC(c); place(c, v3(SEAT_GIRL.x, BUS.seatY, SEAT_GIRL.z + 0.38), 0.32); pose(c, 'idle', t);
  const top = v3(SEAT_GIRL.x, 3.42, SEAT_GIRL.z + 1.12);
  c.torso.rotation.x = 0.05; aimArm(c, 0, top.clone().add(v3(-0.7, -0.25, 0.0)), 1); aimArm(c, 1, top.clone().add(v3(0.7, -0.25, 0.0)), 1);
  void s; void k; return c;
}
const oldSeated = (t) => { const c = W.old; sit(c, SEAT_OLD, t, { ph: 3.1 }); swayBody(c, t, W.sway, 3.1); W.bag.visible = true; W.bag.position.set(-7.0, 0, HZ - 2.35); W.bag.rotation.y = 0.15; return c; };
const driver = (t, o = {}) => { const c = W.drv; sit(c, W.bus.driverSeat, t, { ph: 5.0, lean: 0.12 }); const wh = W.bus.wheel.getWorldPosition(v3());
  if (W.sway > 0.05) { aimArm(c, 0, wh.clone().add(v3(0.75, 0.2, 0.25)), 1); aimArm(c, 1, wh.clone().add(v3(-0.75, 0.2, 0.25)), 1); c.elbow[0].rotation.x = -0.25; c.elbow[1].rotation.x = -0.25; }
  if (o.steer) W.bus.wheel.rotation.z = Math.sin(t * 0.9) * 0.12 * W.sway; face(c, 'neutral', t, 0.2); return c; };
const workStand = (t, p = v3(-0.6, 0, HZ + 3.4), yaw = Math.PI) => { const c = W.work; stand(c, p, yaw, t, { strap: 'L', ph: 1.3, strapX: 0.6, strapDz: -0.2 }); swayBody(c, t, W.sway * 1.6, 1.3); W.lunch.visible = true; const g = grip(c, 0, 0.1, 0.05); W.lunch.position.copy(g).add(v3(0, -0.85, 0)); W.lunch.rotation.y = yaw + 1.57; return c; };

function stage(t, shot) {
  const E = EV, d = DAY_OF[shot], g = W.gray, old = W.old, wk = W.work, girl = W.girl;
  W.main.forEach((c) => { c.root.visible = false; }); W.bag.visible = false; W.lunch.visible = false; W.photo.visible = false; W.dog.root.visible = false; W.pack.root.visible = false;
  BK.rest(); extras(t, shot); mother(t); driver(t, { steer: true });
  // ---- day 1 ----
  if (shot === 'hook' || shot === 'blanket' || shot === 'aisle') {
    graySeated(t); face(g, 'neutral', t, 0.4); g.neck.rotation.y = 0.7; g.neck.rotation.x += 0.22;
    girlSeated(t); face(girl, 'neutral', t, 0.1);
    // the old woman has not found her seat yet on day 1: she stands further back, by her trolley bag
    stand(old, v3(-2.6, 0, HZ + 7.4), Math.PI - 0.25, t, { strap: 'L', strapX: -4.35 }); swayBody(old, t, W.sway * 1.5, 3.1); face(old, 'neutral', t, 0.7); W.bag.visible = true; W.bag.position.set(-1.2, 0, HZ + 7.9); W.bag.rotation.y = Math.PI + 0.3;
    if (shot === 'aisle') { const a = v3(-2.2, 0, HZ + 0.6), b = v3(-2.4, 0, HZ + 5.2); walkAlong(old, a, b, E.aisle - 0.4, E.aisle + 2.4, t, { rate: 0.7 }); W.bag.position.copy(old.root.position).add(v3(0.9, 0, -1.3)); W.bag.rotation.y = 0.2; aimArm(old, 1, W.bag.localToWorld(W.bag.handle.clone()), 1); face(old, 'neutral', t, 0.7); g.neck.rotation.y = 0.3; }
    return;
  }
  if (shot === 'ask' || shot === 'taken1') {
    graySeated(t); const up = smooth(E.ask + 0.2, E.ask + 0.7, t);
    const op = v3(-1.5, 0, HZ - 1.75); stand(old, op, yawTo(op, v3(BUS.xWin, 0, HZ - 0.4)), t); swayBody(old, t, W.sway * 1.4, 3.1);
    W.bag.visible = true; W.bag.position.set(-3.2, 0, HZ - 2.6); W.bag.rotation.y = 0.9; aimArm(old, 1, W.bag.localToWorld(W.bag.handle.clone()), 1);
    // she nods at the seat: her right hand, open, toward it
    const pt = smooth(E.ask + 0.25, E.ask + 0.65, t) * (1 - smooth(L(2).end + 0.25, L(2).end + 0.7, t)); aimArm(old, 0, lp3(shoulder(old, 0).add(v3(0.1, -1.6, 0.2)), v3(BLK.x - 0.4, 1.9, BLK.z - 0.4), pt), 1);
    lookAtP(old, t < L(2).end + 0.2 ? H(g) : v3(BLK.x, 1.2, BLK.z), 0.85); face(old, t > L(3).end - 0.1 ? 'skeptic' : 'neutral', t, 0.7, { viseme: talk(2, t) });
    lookAtP(g, H(old), 0.85 * up); face(g, 'neutral', t, 0.4, { viseme: talk(3, t) });
    girlSeated(t); face(girl, 'neutral', t, 0.1); return;
  }
  if (shot === 'gull1') {
    graySeated(t, { hand: true }); const k = smooth(E.gull1 + 0.5, E.gull1 + 1.3, t);
    g.torso.rotation.z += 0.2 * k; g.neck.rotation.y = -1.0 * k; g.neck.rotation.x += 0.05; face(g, 'neutral', t, 0.4);
    girlSeated(t); face(girl, 'neutral', t, 0.1); stand(old, v3(-2.6, 0, HZ + 7.4), Math.PI - 0.25, t, { strap: 'L', strapX: -4.35 }); face(old, 'neutral', t, 0.7); W.bag.visible = true; W.bag.position.set(-1.2, 0, HZ + 7.9); return;
  }
  // ---- day 6: the workman ----
  if (shot === 'serious' || shot === 'taken2') {
    graySeated(t); oldSeated(t); face(old, 'neutral', t, 0.7); old.neck.rotation.y = -0.5; girlSeated(t); face(girl, 'neutral', t, 0.1);
    const wp = v3(-0.9, 0, HZ - 1.5); stand(wk, wp, yawTo(wp, v3(BUS.xWin, 0, HZ - 0.2)), t, { ph: 1.3 }); swayBody(wk, t, W.sway * 1.4, 1.3);
    const sag = smooth(E.serious + 0.1, E.serious + 0.6, t); wk.torso.rotation.x = 0.2 * sag; W.lunch.visible = true;
    // one hand on the seat-back handle in front, the other, open, at the seat
    aimArm(wk, 1, v3(1.2, 3.62, rowZ(HERO - 1) + 1.37), 1); const ask = smooth(E.serious + 0.2, E.serious + 0.6, t) * (1 - smooth(L(8).start + 0.2, L(8).start + 0.8, t));
    aimArm(wk, 0, lp3(shoulder(wk, 0).add(v3(0.2, -1.9, 0.1)), v3(BLK.x - 0.5, 2.3, BLK.z - 0.2), ask), 1); { const gp = grip(wk, 0, 0.1, 0.05); W.lunch.position.copy(gp).add(v3(0, -0.8, 0)); W.lunch.rotation.y = 1.2; W.lunch.visible = ask < 0.2; }
    lookAtP(wk, t > L(8).end + 0.1 ? v3(12, 4.5, HZ - 6) : H(g), 0.85); face(wk, t > L(8).end + 0.1 ? 'bored' : 'skeptic', t, 0.2, { viseme: talk(7, t) });
    lookAtP(g, H(wk), 0.8); face(g, 'neutral', t, 0.4, { viseme: talk(8, t) }); return;
  }
  // ---- day 11: he walks past ----
  if (shot === 'past') {
    graySeated(t); const a = v3(-1.7, 0, HZ - 9.5), b = v3(-1.3, 0, HZ + 4.2), r = walkAlong(wk, a, b, E.past - 0.25, E.past + 2.3, t, { rate: 0.82 }); W.lunch.visible = true; { const gp = grip(wk, 0, 0.1, 0.05); W.lunch.position.copy(gp).add(v3(0, -0.8, 0)); W.lunch.rotation.y = 0; }
    const near = 1 - smooth(0, 3.4, Math.abs(wk.root.position.z - (HZ - 1.2))); lookAtP(wk, v3(BLK.x, 1.3, BLK.z), 0.8 * near); face(wk, 'neutral', t, 0.2);
    if (!r.moving && r.u >= 1) { stand(wk, b, Math.PI, t, { strap: 'L', strapX: 0.6 }); }
    lookAtP(g, H(wk), 0.7 * near); face(g, 'neutral', t, 0.4);
    oldSeated(t); face(old, 'neutral', t, 0.7); old.neck.rotation.y = 0.5; girlSeated(t); face(girl, 'neutral', t, 0.1); return;
  }
  // ---- day 14: the girl ----
  if (shot === 'who' || shot === 'smile') {
    graySeated(t); oldSeated(t); face(old, 'neutral', t, 0.7); old.neck.rotation.y = 0.45; workStand(t); face(wk, 'bored', t, 0.2); wk.neck.rotation.y = 0.9;
    girlBackwards(t); lookAtP(girl, v3(BLK.x, 3.2, BLK.z), 0.7); girl.neck.rotation.x = 0.04; girl.neck.rotation.z = 0.1; face(girl, 'neutral', t, 0.1, { viseme: talk(10, t) });
    const tw = smooth(E.smile + 0.75, E.smile + 1.25, t); lookAtP(g, H(girl), 0.75 * (1 - tw)); g.neck.rotation.y = lerp(g.neck.rotation.y, -0.95, tw); face(g, t > E.smile - 0.2 ? 'smirk' : 'neutral', t, 0.4); return;
  }
  // ---- day 17: the blanket slides ----
  if (shot === 'slide' || shot === 'still') {
    const c = graySeated(t, { hand: false, lean: 0.34 }); c.torso.rotation.z += 0.2; c.neck.rotation.z = 0.24; c.neck.rotation.y = -0.2; c.neck.rotation.x += 0.1; c.root.position.x += 0.25; face(c, 'neutral', t, 0.4, { closed: true });
    c.arms[1].rotation.set(-0.5, 0, 0.15); c.elbow[1].rotation.set(-0.8, 0, 0);
    girlSeated(t); face(girl, 'neutral', t, 0.1, { closed: true }); girl.neck.rotation.z = 0.2; workStand(t); face(wk, 'bored', t, 0.2);
    // the old woman is on her feet in the aisle (her stop is next), a hand on the pole
    const sl = smooth(E.slideGo, E.caught + 0.05, t), back = smooth(E.still + 0.1, E.still + 0.75, t);
    const edge = v3(BLK.x - 1.62, BUS.seatY, BLK.z - 0.1);
    W.blk.position.copy(lp3(lp3(BLK, edge, easeInOut(sl)), BLK, easeInOut(back))); W.blk.rotation.set(0, 0.22 * sl * (1 - back), -0.2 * smooth(0.75, 1, sl) * (1 - back));
    const op = v3(-1.45, 0, HZ - 2.15); stand(old, op, yawTo(op, v3(BLK.x, 0, BLK.z + 0.6)), t, { ph: 3.1 }); swayBody(old, t, W.sway * 1.3, 3.1);
    const bend = smooth(E.caught - 0.4, E.caught, t) * (1 - smooth(E.pat + 0.55, E.pat + 1.2, t)); old.torso.rotation.x = 0.42 * bend;
    const hand = W.blk.position.clone().add(v3(-1.0, W.blk.H + 0.25, 0.0)), pat = Math.max(0, Math.sin((t - E.pat) * 9)) * 0.28 * smooth(E.pat, E.pat + 0.1, t) * (1 - smooth(E.pat + 0.5, E.pat + 0.6, t));
    aimArm(old, 0, lp3(shoulder(old, 0).add(v3(0.15, -1.7, 0.1)), hand.clone().add(v3(0.5 * back, pat + 0.15 * back, 0)), bend), 1);
    aimArm(old, 1, lp3(shoulder(old, 1).add(v3(-0.1, -1.7, 0.1)), W.blk.position.clone().add(v3(-0.4, W.blk.H + 0.3, -0.5)), bend * smooth(E.still - 0.1, E.still + 0.3, t) * (1 - smooth(E.pat - 0.2, E.pat + 0.1, t))), 1);
    lookAtP(old, t > E.pat + 0.2 ? H(c) : W.blk.position.clone().add(v3(0, 0.4, 0)), 0.8); face(old, t > E.pat - 0.3 ? 'smirk' : 'neutral', t, 0.7, { viseme: talk(13, t) }); return;
  }
  // ---- day 19: he is late ----
  if (['late', 'driver', 'doors19', 'gate', 'arrive'].includes(shot)) {
    oldSeated(t); girlSeated(t); face(girl, 'neutral', t, 0.1); W.blk.visible = false;
    const dc = W.drv; if (shot === 'driver' || shot === 'doors19') { const k = smooth(E.driver + 0.15, E.driver + 0.7, t); dc.neck.rotation.y = -0.95 * k; dc.torso.rotation.y = -0.25 * k; face(dc, 'neutral', t, 0.2); }
    // the workman stands just behind the row; when the backpacker comes he steps in and his arm comes down across the seat
    const stepIn = smooth(E.gate + 0.1, E.gate + 0.55, t) * (1 - smooth(E.arrive + 0.9, E.arrive + 1.5, t)), gk = smooth(E.gate + 0.4, E.gate + 0.75, t) * (1 - smooth(E.arrive + 0.75, E.arrive + 1.2, t));
    const wp = lp3(v3(-0.9, 0, HZ + 1.5), v3(-0.35, 0, HZ - 1.15), stepIn);
    stand(wk, wp, Math.PI + 0.12, t, { strap: 'L', ph: 1.3, strapX: 0.6, strapDz: 0.4 }); W.lunch.visible = false;
    if (stepIn > 0 && stepIn < 1) { const st = Math.sin(stepIn * Math.PI) * 0.4; wk.legs[0].rotation.x = -st; wk.legs[1].rotation.x = st * 0.7; }
    const handle = v3(1.15, 3.66, rowZ(HERO - 1) + 1.37); aimArm(wk, 0, lp3(shoulder(wk, 0).add(v3(0.3, -1.9, -0.1)), handle, gk), 1); wk.torso.rotation.x = 0.1 * gk;
    lookAtP(old, shot === 'late' ? v3(BLK.x, 1.2, BLK.z) : H(wk), 0.7); face(old, 'neutral', t, 0.7); lookAtP(girl, v3(BLK.x, 1.2, BLK.z), 0.5);
    // the backpacker comes down the aisle for the free seat, and stops; then finds a strap further up
    if (shot === 'gate' || shot === 'arrive') { const c = W.pack; const a = v3(-2.3, 0, HZ - 10), b = v3(-2.0, 0, HZ - 4.6); walkAlong(c, a, b, E.gate - 0.35, E.gate + 0.5, t, { rate: 0.9 }); const off = smooth(E.arrive - 0.3, E.arrive + 0.3, t); if (off > 0) { c.root.position.lerp(v3(-3.4, 0, HZ - 8.2), off); c.root.rotation.y = lerpYaw(0, 2.6, off); } lookAtP(c, H(wk), 0.7 * (1 - off)); face(c, t > E.gate + 0.7 ? 'surprised' : 'neutral', t, 0.5); }
    const away = smooth(E.arrive + 0.75, E.arrive + 1.25, t);
    if (shot === 'late') { wk.neck.rotation.y = 0.5; wk.neck.rotation.x = 0.25; face(wk, 'neutral', t, 0.2); }
    else { lookAtP(wk, shot === 'gate' ? H(W.pack) : away > 0 ? v3(-12, 5, HZ + 3) : v3(-1.4, 4.4, HZ - 6.5), 0.85); face(wk, away > 0.5 ? 'bored' : 'neutral', t, 0.2, { viseme: talk(16, t) }); }
    // Grayson arrives at a run, the blanket under his arm, and lays it down
    if (shot === 'arrive') { const a = v3(-1.6, 0, HZ - 12.5), b = v3(-0.75, 0, HZ - 2.3); const r = walkAlong(g, a, b, E.arrive - 0.2, E.arrive + 0.75, t, { run: true, rate: 0.75 });
      const lay = smooth(E.lay - 0.45, E.lay, t), turn = smooth(E.arrive + 0.7, E.arrive + 1.05, t);
      if (!r.moving) { g.root.rotation.y = lerpYaw(yawTo(a, b), yawTo(b, v3(BLK.x + 2, 0, BLK.z + 0.6)), turn); g.torso.rotation.x = 0.08 + 0.34 * lay * (1 - smooth(E.lay + 0.25, E.lay + 0.7, t)); g.hips.position.y += Math.sin(t * 7) * 0.02; }
      W.blk.visible = true; g.arms[0].rotation.set(-0.15, 0, -0.32); g.elbow[0].rotation.set(-0.5, 0, 0);
      g.root.updateMatrixWorld(true); const carry = g.torso.localToWorld(v3(-1.3, 0.8, 0.2));
      if (lay > 0) { const tgt = lp3(carry, BLK, easeInOut(lay)); W.blk.position.copy(tgt); W.blk.rotation.set(0, lerp(g.root.rotation.y + 1.57, 0, lay), lerp(1.25, 0, lay)); aimArm(g, 0, W.blk.position.clone().add(v3(-0.7, 0.45, -0.2)), 1); aimArm(g, 1, W.blk.position.clone().add(v3(-0.5, 0.45, 0.5)), lay * (1 - smooth(E.lay + 0.3, E.lay + 0.7, t))); }
      else { W.blk.position.copy(carry); W.blk.rotation.set(0, g.root.rotation.y + 1.57, 1.25); }
      lookAtP(g, lay > 0.2 ? BLK.clone().add(v3(0, 0.6, 0)) : H(wk), 0.8); face(g, lay > 0.6 ? 'smirk' : 'surprised', t, 0.4); }
    return;
  }
  // ---- day 24: the photo ----
  if (['dog', 'name', 'photo', 'match', 'ranoff', 'looked'].includes(shot)) {
    oldSeated(t); face(old, 'neutral', t, 0.7); workStand(t); face(wk, 'neutral', t, 0.2);
    const c = graySeated(t, { hand: shot === 'match' || shot === 'ranoff' || shot === 'looked' });
    if (shot === 'dog' || shot === 'name' || shot === 'photo') {
      // the photo in both hands in front of his chest, tilted up to his face
      const hp = H(c), pc = hp.clone().add(v3(-0.15, -1.55, -1.45)); W.photo.visible = true; W.photo.position.copy(pc); W.photo.rotation.set(0, 0, 0); W.photo.lookAt(hp.clone().add(v3(0, 0.25, 0))); W.photo.rotateZ(0.04);
      aimArm(c, 0, pc.clone().add(v3(0.47, -0.5, 0.3)), 1); aimArm(c, 1, pc.clone().add(v3(-0.47, -0.5, 0.3)), 1); c.elbow[0].rotation.set(-0.2, 0, 0); c.elbow[1].rotation.set(-0.2, 0, 0); c.torso.rotation.z = 0;
      lookAtP(c, pc, 0.9); face(c, shot === 'dog' ? 'neutral' : 'smirk', t, 0.4, { viseme: talk(19, t) });
      // the girl has come across the aisle: on tiptoe at the blanket seat's edge (never on it), looking at the photo
      const gp = v3(0.15, 0, HZ - 1.55); stand(girl, gp, yawTo(gp, v3(BUS.xWin, 0, HZ - 0.6)), t); girl.torso.rotation.x = 0.16; girl.hips.position.y += 0.08 / SC(girl);
      aimArm(girl, 0, v3(1.3, BUS.seatY + 0.15, HZ - 0.95), 1); aimArm(girl, 1, v3(0.85, BUS.seatY + 0.15, HZ - 1.2), 1);
      lookAtP(girl, t > L(18).end + 0.15 ? H(c) : pc, 0.9); face(girl, 'neutral', t, 0.1, { viseme: talk(18, t) });
    } else {
      girlSeated(t); face(girl, 'neutral', t, 0.1);
      const k = shot === 'match' ? 0 : 1; c.torso.rotation.z += 0.16 * k; c.neck.rotation.y = -0.95 * k; face(c, 'neutral', t, 0.4);
      if (shot === 'ranoff') { lookAtP(c, v3(17, 3.5, (W.stopZ ?? 0) - 4.4), 0.9); }
      if (shot === 'looked') { c.neck.rotation.y = -1.15; c.neck.rotation.x = 0.02; c.torso.rotation.z += 0.06; }
    }
    return;
  }
  // ---- day 30 ----
  { const E2 = E; oldSeated(t); workStand(t, v3(-0.9, 0, HZ + 3.3));
    const c = graySeated(t, { hand: true }); const dg = W.dog; let f = 'neutral';
    girlSeated(t);
    const heard = smooth(E2.bark + 0.12, E2.bark + 0.45, t), door = v3(7, 4.3, -18.8);
    const lookOut = smooth(E2.day30 + 0.6, E2.day30 + 1.3, t) * (1 - heard); c.torso.rotation.z += 0.18 * lookOut; c.neck.rotation.y = -0.95 * lookOut;
    // where Peanut is
    const PS = 0.9, Y1 = 2.9 + Math.PI * 2; const P0 = v3(11.6, BUS.paveY, -19.2), S2 = v3(7.5, BUS.stepY[1], -18.8), S1 = v3(5.55, BUS.stepY[0], -18.8), TOP = v3(3.2, 0, -18.4), A0 = v3(-1.5, 0, -15.6), A1 = v3(-0.75, 0, HZ - 1.6), ON = v3(BLK.x - 0.05, BUS.seatY + W.blk.H, BLK.z);
    let seen = heard > 0 ? door : null;
    if (t >= E2.doorway - 0.3) {
      dg.root.visible = true; let o;
      const hop = (a, b, u, h) => { const p = lp3(a, b, u); p.y += Math.sin(Math.PI * u) * h; return p; };
      if (t < E2.doorway + 0.55) { o = { ...xyz(P0), yaw: -Math.PI / 2 + 0.25, headPitch: -0.55, wag: 1, t, ears: -0.3, mouth: 0.6, eyes: 'open' }; }
      else if (t < E2.run) { const u1 = clamp((t - (E2.doorway + 0.55)) / 0.3), u2 = clamp((t - (E2.doorway + 0.9)) / 0.28), u3 = clamp((t - (E2.doorway + 1.22)) / 0.28);
        const p = u2 <= 0 ? hop(P0, S2, easeInOut(u1), 0.9) : u3 <= 0 ? hop(S2, S1, easeInOut(u2), 0.8) : hop(S1, TOP, easeInOut(u3), 0.8);
        o = { ...xyz(p), yaw: -Math.PI / 2, phase: t * 20, run: 0.8, pitch: -0.25, wag: 1, t, mouth: 0.5 }; }
      else if (t < E2.jump) { const u = clamp((t - E2.run) / (E2.jump - E2.run)), k = easeInOut(clamp(u / 0.18)), tot = TOP.distanceTo(A0) + A0.distanceTo(A1), dd = u * tot, d0 = TOP.distanceTo(A0);
        const p = dd < d0 ? lp3(TOP, A0, dd / d0) : lp3(A0, A1, (dd - d0) / (tot - d0)), yw = dd < d0 ? lerpYaw(-Math.PI / 2, yawTo(TOP, A0), k) : lerpYaw(yawTo(TOP, A0), yawTo(A0, A1), clamp((dd - d0) / 3));
        o = { ...xyz(p), yaw: yw, phase: t * 21, run: 1, wag: 0.6, t, mouth: 0.8, ears: 0.2 }; }
      else if (t < E2.land) { const u = clamp((t - E2.jump) / (E2.land - E2.jump)); const p = lp3(A1, ON, u); p.y = lerp(A1.y, ON.y, u) + Math.sin(Math.PI * u) * 1.5;
        o = { ...xyz(p), yaw: lerpYaw(yawTo(A0, A1), yawTo(A1, ON), smooth(0, 0.4, u)), pitch: lerp(-0.6, 0.3, u), stretch: Math.sin(Math.PI * u) * 0.8, wag: 0.5, t, mouth: 0.6 }; }
      else { const tu = smooth(E2.land, E2.turned, t), cu = smooth(E2.turned, E2.curled, t), y0 = yawTo(A1, ON);
        o = { ...xyz(ON), yaw: lerp(y0, Y1, tu), lie: cu, curl: cu, wag: (1 - cu * 0.8) * (1 - smooth(E2.curled + 0.8, E2.curled + 2.2, t)), t, mouth: 0.5 * (1 - cu), eyes: t > E2.curled + 0.55 ? 'closed' : cu > 0.5 ? 'happy' : 'open', breathe: Math.sin(t * 2.2) * cu, headPitch: 0.2 * cu,
          run: (1 - cu) * 0.25 * (tu < 1 ? 1 : 0), phase: t * 14 }; o.y += Math.abs(Math.sin(tu * Math.PI * 3)) * 0.06 * (1 - cu); }
      o.scale = PS; dg.set(o); seen = dg.root.position.clone().add(v3(0, 0.6, 0));
    }
    // Grayson: hears it, half stands, then sits as she lands, his hand on her back
    const up = smooth(E2.peanutQ - 0.15, E2.peanutQ + 0.35, t) * (1 - smooth(E2.land - 0.1, E2.land + 0.5, t));
    if (up > 0) { c.hips.position.y += 0.75 * up / SC(c); c.legs.forEach((l, i) => { l.rotation.x = lerp(-1.5, -0.55, up); c.knee[i].rotation.x = lerp(1.5, 0.6, up); }); c.torso.rotation.x = lerp(c.torso.rotation.x, 0.22, up); c.root.position.z -= 0.35 * up; c.neck.rotation.x = 0; }
    if (seen) lookAtP(c, seen, 0.9 * Math.max(heard, 0)); f = t > E2.end - 0.2 ? 'smirk' : t > E2.land ? 'happy' : t > E2.peanutQ - 0.05 && t < E2.run ? 'gasp' : heard > 0.3 ? 'surprised' : 'neutral';
    if (t > E2.hand - 0.45) { const hk = smooth(E2.hand - 0.45, E2.hand, t); const back = W.dog.root.position.clone().add(v3(0.85, 0.78, 0.35)); aimArm(c, 1, lp3(W.blk.position.clone().add(v3(1.15, W.blk.H + 0.42, 0)), back, hk), 1); }
    else if (heard > 0) { const rest = W.blk.position.clone().add(v3(1.15, W.blk.H + 0.42, -0.02)); aimArm(c, 1, lp3(rest, shoulder(c, 1).add(v3(-0.5, -1.5, -0.9)), smooth(E2.peanutQ, E2.peanutQ + 0.3, t)), 1); }
    face(c, f, t, 0.4, { viseme: talk(24, t), noBlink: heard > 0 && t < E2.land });
    // the others
    const react = (ch, ph) => { if (seen) lookAtP(ch, seen, 0.85 * smooth(E2.bark + 0.15 + ph, E2.bark + 0.55 + ph, t)); face(ch, t > E2.land ? 'happy' : t > E2.bark + 0.3 + ph ? 'surprised' : 'neutral', t, ph * 3 + 0.2); };
    react(W.old, 0.1); react(W.work, 0.2); react(W.girl, 0.0); react(W.mom, 0.15);
    if (t > E2.run) { const k = smooth(E2.run, E2.run + 0.4, t) * (1 - smooth(E2.land, E2.land + 0.6, t)); W.girl.arms[0].rotation.x = lerp(W.girl.arms[0].rotation.x, -2.6, k); W.girl.arms[1].rotation.x = lerp(W.girl.arms[1].rotation.x, -2.6, k); if (t > E2.run + 0.2) face(W.girl, 'happy', t, 0.1); }
    { const dc = W.drv, k = smooth(E2.wait - 0.3, E2.wait + 0.2, t); dc.neck.rotation.y = -0.95 * k; dc.torso.rotation.y = -0.25 * k; face(dc, t > E2.land ? 'happy' : 'neutral', t, 0.2); }
  }
}
const xyz = (p) => ({ x: p.x, y: p.y, z: p.z });

// ---- shots ----
function shots() {
  const E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // A: the two seats from across the aisle (the blanket in front, the boy and the sea behind it)
  const CA = (u, o = {}) => ({ pos: lp3(v3(-5.9, 5.35, HZ - 1.75), v3(-5.2, 5.15, HZ - 1.45), u), look: v3(4.3, 0.9 + (o.dy || 0), HZ - 0.15), fov: o.fov || 48 });
  // B: Grayson from the front, low, from the knee room beside the blanket seat
  const CB = (u, o = {}) => ({ pos: lp3(v3(1.2, 3.9, HZ - 2.5), v3(1.45, 3.9, HZ - 2.45), u).add(v3(o.dx || 0, o.dy || 0, 0)), look: H(W.gray).add(v3(-0.9, -1.0 + (o.ly || 0), -0.1)), fov: (o.fov || 46) + 9 });
  // C: from the window side, over the blanket seat, to whoever stands in the aisle
  const CC = (u, o = {}) => ({ pos: lp3(v3(7.5, 4.3, HZ - 2.3), v3(7.35, 4.25, HZ - 2.2), u).add(v3(0, o.dy || 0, o.dz || 0)), look: v3(-1.0 + (o.lx || 0), 4.0 + (o.ly || 0), HZ - 1.6 + (o.lz || 0)), fov: o.fov || 52 });
  // the whole bus from the front corner, high
  const WIDE = (u) => ({ pos: lp3(v3(-7.4, 7.35, -16.4), v3(-7.2, 7.2, -15.8), u), look: v3(3.2, 1.5, HZ + 0.6), fov: 58 });
  add('hook', 0, (u) => CA(easeInOut(u)));
  add('est', E.est, () => ({ pos: W.estCam.pos, look: W.estCam.look, fov: W.estCam.fov }));
  add('ask', E.ask, (u) => CC(u));
  add('taken1', E.taken1, (u) => CB(u));
  add('aisle', E.aisle, WIDE);
  add('blanket', E.blanket, (u) => ({ pos: lp3(v3(-2.9, 2.9, HZ - 2.3), v3(-1.7, 2.5, HZ - 1.9), easeOut(u)), look: v3(BLK.x + 0.1, 1.15, BLK.z - 0.05), fov: 40 }));
  add('gull1', E.gull1, (u) => ({ pos: lp3(v3(0.8, 4.6, HZ + 1.9), v3(1.1, 4.55, HZ + 1.7), u), look: v3(9.0, 4.2, HZ - 1.2), fov: 56 }));
  add('serious', E.serious, (u) => CC(u, { ly: 0.6, lx: 0.1, dy: -0.3 }));
  add('taken2', E.taken2, (u) => CB(u, { fov: 42, dx: 0.5 }));
  add('past', E.past, (u) => ({ pos: lp3(v3(7.7, 4.5, HZ - 2.2), v3(7.6, 4.45, HZ - 2.0), u), look: v3(-0.8, 3.3, HZ - 0.4), fov: 58 }));
  add('who', E.who, (u) => ({ pos: lp3(v3(1.9, 3.8, HZ - 1.3), v3(1.6, 3.8, HZ - 1.45), u), look: v3(SEAT_GIRL.x + 0.1, 3.75, SEAT_GIRL.z + 0.9), fov: 30 }));
  add('smile', E.smile, (u) => CB(u, { fov: 44 }));
  add('slide', E.slide, (u) => ({ pos: lp3(v3(-4.8, 2.7, HZ + 1.0), v3(-4.5, 2.6, HZ + 0.9), u), look: v3(1.6, 1.35, HZ - 0.25), fov: 46 }));
  add('still', E.still, (u) => ({ pos: lp3(v3(5.2, 2.6, HZ - 2.6), v3(5.0, 2.6, HZ - 2.5), u), look: v3(0.2, 2.95, HZ - 0.9), fov: 50 }));
  add('late', E.late, (u) => CA(0.3 + 0.4 * u));
  add('driver', E.driver, (u) => ({ pos: lp3(v3(1.1, 4.9, -21.3), v3(0.8, 4.85, -21.2), u), look: v3(-5.3, 3.7, -19.6), fov: 48 }));
  add('doors19', E.doors19, (u) => ({ pos: lp3(v3(-2.2, 5.0, -17.0), v3(-1.9, 4.95, -17.1), u), look: v3(9.5, 0.4, -19.2), fov: 56 }));
  add('gate', E.gate, (u) => ({ pos: lp3(v3(-0.5, 5.4, HZ - 8.4), v3(-0.4, 5.35, HZ - 8.2), u), look: v3(0.5, 3.7, HZ - 1.6), fov: 50 }));
  add('arrive', E.arrive, (u) => ({ pos: lp3(v3(7.6, 4.6, HZ - 2.1), v3(7.5, 4.5, HZ - 2.0), u), look: v3(-0.5, 3.2, HZ - 1.6), fov: 58 }));
  add('dog', E.dog, (u) => ({ pos: lp3(v3(7.7, 4.4, HZ - 2.45), v3(7.6, 4.35, HZ - 2.4), u), look: v3(3.2, 2.7, HZ - 1.1), fov: 60 }));
  add('name', E.name, (u) => CB(u, { fov: 42, dx: 0.6 }));
  // the print fills the frame (a portrait print in a vertical frame), from just in front of his face, easing back until its border shows
  add('photo', E.photo, (u) => { const p = W.photo.position.clone(), n = v3(0, 0, 1).applyQuaternion(W.photo.quaternion); return { pos: p.clone().add(n.multiplyScalar(1.5)), look: p, fov: lerp(50, 61, easeInOut(u)) }; });
  add('match', E.match, (u) => ({ pos: lp3(v3(BLK.x - 0.35, 3.9, BLK.z - 1.75), v3(BLK.x - 0.3, 4.1, BLK.z - 1.9), u), look: v3(BLK.x + 0.05, 0.9, BLK.z), fov: 46 }));
  add('ranoff', E.ranoff, (u) => ({ pos: lp3(v3(0.8, 4.6, HZ + 1.6), v3(1.0, 4.55, HZ + 1.5), u), look: v3(9.3, 4.1, HZ - 1.4), fov: 54 }));
  add('looked', E.looked, (u) => ({ pos: lp3(v3(12.4, 4.0, HZ - 1.5), v3(11.8, 3.95, HZ - 1.4), u), look: H(W.gray).add(v3(0, -0.55, -0.1)), fov: 44 }));
  add('day30', E.day30, WIDE);
  add('empty', E.empty, (u) => ({ pos: lp3(v3(-1.6, 5.1, -17.4), v3(-1.2, 5.0, -17.5), u), look: v3(10.5, 0.2, -19.4), fov: 56 }));
  add('wait', E.wait, (u) => ({ pos: lp3(v3(0.9, 4.9, -21.2), v3(0.7, 4.85, -21.1), u), look: v3(-5.3, 3.75, -19.6), fov: 46 }));
  add('heads', E.heads, (u) => ({ pos: lp3(v3(2.2, 6.5, -14.9), v3(2.1, 6.4, -14.6), u), look: v3(-0.4, 2.7, HZ + 1.2), fov: 60 }));
  add('doorway', E.doorway, (u) => ({ pos: lp3(v3(2.4, 5.7, -18.0), v3(2.8, 5.5, -18.1), u), look: v3(11.6, -2.7, -19.3), fov: 44 }));
  // from the window side, over row 1's shoulder (clear of that passenger's head), his face in the upper half as he half stands
  add('peanutQ', E.peanutQ, (u) => ({ pos: lp3(v3(7.9, 4.95, HZ - 4.3), v3(7.85, 5.0, HZ - 4.15), u), look: H(W.gray).add(v3(0, -0.75, 0)), fov: 50 }));
  add('run', E.run, (u) => ({ pos: lp3(v3(-1.7, 1.0, HZ - 0.4), v3(-1.75, 1.05, HZ + 0.1), u), look: v3(-0.9, 1.0, -15), fov: 56 }));
  add('jump', E.jump - 0.12, (u) => CA(0.2 + 0.3 * u, { fov: 56 }));
  add('end', E.end, (u) => CA(0.5 + 0.5 * easeOut(u)));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 0.5; return Sx;
}

function marker(t, shot) {
  const el = W.mark, txt = MARK[shot]; if (!txt || ctx.thumbMode) { el.style.opacity = '0'; return; }
  const sh = W.shots.find((s) => s.name === shot), a = clamp((t - sh.t0() - 0.05) / 0.25) * (1 - clamp((t - sh.t0() - 1.9) / 0.4));
  el.textContent = txt; el.style.opacity = a.toFixed(3);
}

function renderAt(t) {
  let sh = shotAt(W.shots, t); const name = Q.get('shot') || sh.name, dkey = +(Q.get('day') || DAY_OF[name] || 1), D = DAYS[dkey], est = name === 'est';
  const out = outside(t, name); W.sway = out.sway; W.stopZ = out.stopZ;
  W.bend = name === 'slide' ? Math.sin(Math.PI * smooth(EV.slide + 0.2, EV.caught + 0.5, t)) : 0;
  applyEnv(ctx, PAL[D.pal]);
  W.bus.visible = !est; W.road.visible = !est; W.sky.visible = !est; W.est.visible = est;
  W.bus.door(out.door); W.bus.update(t, out.sway); W.bus.setLights(D.lamps); W.road.set(out.scroll, out.stopZ);
  W.sky.use(D.plate, { yaw: D.yaw, gain: D.gain ?? 1.22, glit: 0.5, time: t });
  W.dust.update(t);
  if (LINEUP) lineup(t); else if (est) { W.main.forEach((c) => { c.root.visible = false; }); Object.values(W.ex).forEach((c) => { c.root.visible = false; }); W.blk.visible = false; W.bag.visible = false; W.lunch.visible = false; W.paper.visible = false; W.photo.visible = false; W.dog.root.visible = false; } else { Object.values(W.ex).forEach((c) => { c.root.visible = true; }); stage(t, name); }
  if (Q.get('dbgdog')) { const k = Math.floor(t), ph = (t % 1) * 6.28, P = [{}, { run: 1, phase: ph }, { run: 1, phase: ph + 2 }, { stretch: 0.8, pitch: -0.4 }, { lie: 1 }, { lie: 1, curl: 0.5 }, { lie: 1, curl: 1, eyes: 'closed' }, { lie: 1, curl: 1, eyes: 'closed', headPitch: 0.2 }, { sit: 1, headPitch: -0.4, mouth: 0.6 }][k % 9];
    W.dog.root.visible = true; W.dog.set({ x: 0, y: 0, z: 58, yaw: +(Q.get('dbgdog')) || 0, t, ...P }); }
  ctx.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  // the bus rocks: a small roll and bob of the camera with the road; the bend leans it
  if (!est && !LINEUP) { const k = out.sway; sh = { ...sh, pos: sh.pos.clone().add(v3(0, Math.sin(t * 3.1) * 0.02 * k + noise1(t * 1.3) * 0.02 * k, 0)), roll: (Math.sin(t * 1.7) * 0.004 + noise1(t * 0.9 + 4) * 0.003) * k - W.bend * 0.045 }; }
  if (est) estStage(t);
  { const cq = Q.get('dbgcam'); if (cq) { const q = cq.split(';'), o = q[Math.round(t * 100) % q.length].split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50, roll: 0 }; } }
  if (Q.get('dbgdog')) { const a = (t % 1) > 0.5 ? 1 : 0; sh = { name: 'dog', pos: a ? v3(1.0, 8.5, 58 + 4.5) : v3(6.5, 3.2, 58 + 5.5), look: v3(0, 0.5, 58), fov: 30 }; }
  else if (LINEUP) { const n = LINEUP.length; sh = FACES ? { name: 'lineup', pos: v3(0, 4.6, 58 - 2.6 - n * 2.2), look: v3(0, 4.5, 58), fov: 40 } : { name: 'lineup', pos: v3(0, 3.6, 58 - 5 - n * 3.4), look: v3(0, 2.9, 58), fov: 44 }; }
  if (ctx.thumbMode) sh = { ...sh, ...W.shots[0].f(0.6) };
  if (name !== 'looked') W.bus.cull(sh.pos); else W.bus.cull(v3(0, 4, 0));
  marker(t, name);
  ctx.ponlai.set({ key: est ? 0.26 : 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.35, local: 0.22, time: t });
  if (est) { const e = { ...PAL.dawn, sunDir: v3(0.25, 0.42, 0.87), sunI: 2.9 }; applyEnv(ctx, e); ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.up.set(0, 1, 0); ctx.camera.lookAt(sh.look); W.est.card.userData.place(); }
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: est ? 190 : 34, shadows: true, black: 0, captionsOff: L(25).end + 0.9 });
  return sh.name;
}
function lineup(t) {
  W.main.forEach((c) => { c.root.visible = false; }); Object.values(W.ex).forEach((c) => { c.root.visible = false; });
  LINEUP.forEach((k, i) => { const c = W['L' + i]; place(c, v3((i - (LINEUP.length - 1) / 2) * 4.4, 0, 58), Math.PI); pose(c, 'idle', 0); face(c, FACES ? FACES[Math.floor(t) % FACES.length] : 'neutral', 0, 0, { noBlink: true }); });
}

// ---- the one exterior shot: the bus on the cliff road, a Ponlai clip (sunrise, pushed in slowly) behind it ----
// The clip was shot looking 13 degrees down with a 46 degree lens; this camera does the same, so the road sits in its sea.
const EST = { pitch: 13, fov: 46, h: 60, d: 212, yaw: -0.22, n: 210 };
function buildEst(scene) {
  const G = new THREE.Group(); scene.add(G); G.visible = false;
  const R = new THREE.Group(); R.position.set(0, 0, -EST.d); R.rotation.y = EST.yaw; G.add(R);   // local x along the road, -z to the sea
  const b = new Batch(), asphalt = surf('concrete', '#565b61', { roughness: 0.9 }), grass = surf('grass', '#7fae52', { roughness: 0.95 }), grassD = surf('grass', '#6a9a48', { roughness: 0.95 }), wood = paint('#8a6a48', { roughness: 0.85 }), white = paint('#ecebe4', { roughness: 0.7 });
  b.box(asphalt, 2400, 0.5, 38, 0, -0.25, 0, { r: 0.02 }); b.box(grass, 2400, 0.6, 15, 0, -0.2, -26.4, { r: 0.1 }); b.box(grassD, 2400, 0.6, 420, 0, -0.22, 229, { r: 0.1 });
  b.box(white, 2400, 0.06, 0.5, 0, 0.03, -18.2, { r: 0.01 }); b.box(white, 2400, 0.06, 0.5, 0, 0.03, 18.2, { r: 0.01 });
  for (let x = -600; x <= 600; x += 24) b.box(white, 9, 0.06, 0.5, x, 0.03, 0, { r: 0.01 });
  for (let x = -600; x <= 600; x += 12) { b.box(wood, 0.5, 3.0, 0.5, x, 1.5, -32.4, { r: 0.05 }); b.box(wood, 12, 0.45, 0.22, x + 6, 2.6, -32.4, { r: 0.05 }); b.box(wood, 12, 0.45, 0.22, x + 6, 1.5, -32.4, { r: 0.05 }); }
  for (let x = -420; x <= 420; x += 120) { b.cyl(wood, 0.28, 0.36, 30, x + 37, 15, -22.5, { seg: 8 }); b.box(wood, 0.4, 0.4, 5.5, x + 37, 27.5, -22.5, { r: 0.05 }); }
  b.done(R);
  const r2 = (() => { let s2 = 7; return () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; }; })();
  const clump = new THREE.IcosahedronGeometry(1, 1), cm = paint('#5f8f47', { roughness: 0.95 }), cm2 = paint('#74a550', { roughness: 0.95 }), N = 110, im = new THREE.InstancedMesh(clump, cm, N), im2 = new THREE.InstancedMesh(clump, cm2, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) { const far = i % 3 === 0; m4.compose(v3((r2() - 0.5) * 420, 0.3, far ? -21 - r2() * 10 : 24 + r2() * 190), q, v3(1.5 + r2() * 3.2, 0.6 + r2() * 1.2, 1.5 + r2() * 3.2)); im.setMatrixAt(i, m4);
    m4.compose(v3((r2() - 0.5) * 420, 0.25, 22 + r2() * 200), q, v3(1 + r2() * 1.6, 0.7 + r2() * 0.9, 1 + r2() * 1.6)); im2.setMatrixAt(i, m4); }
  im.castShadow = true; im.receiveShadow = true; im2.receiveShadow = true; im.frustumCulled = im2.frustumCulled = false; R.add(im, im2);
  [[-52, 60, 1.2, 0.5], [70, 42, 1.0, 2.1], [-20, 120, 1.3, 4.0], [118, -27, 0.9, 1.0], [-118, -26.5, 1.0, 3.3]].forEach(([x, z, s2, ry]) => pf('twisted-pine-on-a-525dc7', { x, y: 0, z, s: s2, ry, parent: R }));
  [[26, 34, 1.3, 0.4], [-78, 30, 1.0, 2.0], [40, 100, 1.5, 1.0], [-36, -26, 0.8, 0.3], [88, 70, 1.2, 5]].forEach(([x, z, s2, ry]) => pf('large-coastal-boulder-a2cab1', { x, y: -0.1, z, s: s2, ry, parent: R }));
  // the bus, in the sea-side lane
  const bus = pf('city-bus-49fd97', { x: 50, y: 0, z: -9.5, ry: -Math.PI / 2, s: 1.28, parent: R }); G.bus = bus; G.R = R;
  // the clip: a card that fills the lens, far behind everything
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, depthWrite: false, depthTest: false, toneMapped: false });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); card.renderOrder = -30; card.frustumCulled = false; card.userData.noAO = true; G.add(card); G.card = card;
  const p = EST.pitch * Math.PI / 180; W.estCam = { pos: v3(0, EST.h, 0), look: v3(0, EST.h - Math.tan(p) * 100, -100), fov: EST.fov };
  return G;
}
const CLIP = { tex: new Map(), n: 0, still: null };
const clipIndex = (t) => clamp(Math.round((t - EV.est) * 60), 0, Math.max(0, CLIP.n - 1));
async function clipLoad(i) { if (CLIP.tex.has(i) || !CLIP.n) return; const tx = await new THREE.TextureLoader().loadAsync(`/build/ep501/clip/${String(i).padStart(5, '0')}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; CLIP.tex.set(i, tx); for (const k of CLIP.tex.keys()) if (Math.abs(k - i) > 6) { CLIP.tex.get(k).dispose(); CLIP.tex.delete(k); } }
function estStage(t) {
  const u = t - EV.est, G = W.est; G.bus.position.x = 46 - 23 * u;
  const cam = ctx.camera, D = 5200, hh = 2 * D * Math.tan(cam.fov * Math.PI / 360);
  G.card.material.map = CLIP.n ? (CLIP.tex.get(clipIndex(t)) || CLIP.tex.get(clipIndex(t) + 1) || CLIP.still) : CLIP.still; G.card.material.color.setScalar(W.estGain || 1.25);
  G.card.userData.place = () => { cam.updateMatrixWorld(true); const dir = v3(0, 0, -1).applyQuaternion(cam.quaternion); G.card.position.copy(cam.position).add(dir.multiplyScalar(D)); G.card.quaternion.copy(cam.quaternion); G.card.scale.set(hh * 9 / 16, hh, 1); };
}

export async function setup() {
  const avs = [...new Set([...Object.values(AV).map((a) => a[0]), ...Object.values(EXTRA).map((a) => a[0]), ...(LINEUP || [])])];
  ctx = await initStage('ep501', { look: 'pro', avatars: avs, models: ['pf_pupil_backpack'] }); L = ctx.L;
  { const r = await fetch('/build/ep501/timeline.json'); CAPS = r.ok ? (await r.json()).captions : []; }
  await loadPF(PF_BUS);
  await loadAlti(FACES || ['neutral', 'happy', 'smirk', 'surprised', 'shocked', 'skeptic', 'bored', 'blink', 'gasp']);
  const { scene, camera } = ctx; camera.near = 0.2; camera.far = 12000; camera.updateProjectionMatrix();
  ctx.sky.mesh.visible = false;
  const art = await loadArt();
  W.bus = coastBus(art); scene.add(W.bus);
  W.road = coastRoad(); scene.add(W.road);
  W.sky = seaBackdrop(scene);
  { const tl = new THREE.TextureLoader(), FALL = '/web/assets/ponlai/heart_sunrise.jpg';
    const meta = await (await fetch('/web/assets/ponlai/heart_plates.json')).json().catch(() => ({}));
    for (const [k, file] of Object.entries(PLATES)) { let tex; try { tex = await tl.loadAsync(`/web/assets/ponlai/${file}.jpg`); } catch (e) { tex = await tl.loadAsync(FALL); } W.sky.add_(k, tex, meta[k] || { fovV: 27, pitch: 5, aspect: 1.6875 }); } }
  W.est = buildEst(scene);
  { const j = await fetch('/build/ep501/clip/clip.json'); if (j.ok) CLIP.n = (await j.json()).frames; CLIP.still = await new THREE.TextureLoader().loadAsync('/web/assets/ponlai/heart_est_still.jpg').catch(() => null); if (CLIP.still) CLIP.still.colorSpace = THREE.SRGBColorSpace; }
  W.blk = blanket(); scene.add(W.blk);
  W.bag = trolleyBag(); scene.add(W.bag); W.lunch = lunchbox(); scene.add(W.lunch); W.paper = newspaper(); scene.add(W.paper);
  W.dog = peanut(); scene.add(W.dog.root);
  // the photo: Peanut curled on the open blanket, rendered once from the same models
  { const rt = new THREE.WebGLRenderTarget(800, 1300, { samples: 4 }); const ps = new THREE.Scene(); ps.background = new THREE.Color('#b98a5a');
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#b98654', roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; ps.add(fl);
    for (let i = -6; i <= 6; i++) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 30), new THREE.MeshBasicMaterial({ color: '#8a6238' })); ln.rotation.x = -Math.PI / 2; ln.position.set(i * 1.6, 0.005, 0); ps.add(ln); }
    const bo = blanketOpen(); ps.add(bo); const az = v3(-0.53, 0, -0.85), dp = v3(0.2, 0, 0).addScaledVector(az, -0.35);   // she lies on the far half, the blanket below her in the picture
    const d2 = peanut(); d2.set({ x: dp.x, y: bo.H, z: dp.z, yaw: 1.9, lie: 1, curl: 1, eyes: 'closed' }); ps.add(d2.root); W.photoDog = d2;
    ps.add(new THREE.HemisphereLight('#fff4e0', '#9a7a5a', 1.5)); const sl = new THREE.DirectionalLight('#fff0d0', 2.4); sl.position.set(4, 8, 3); ps.add(sl);
    const pc = new THREE.PerspectiveCamera(40, 800 / 1300, 0.1, 100); pc.position.set(dp.x + az.x * 6.93, bo.H + 4.0, dp.z + az.z * 6.93); pc.lookAt(dp.x + az.x * 1.56, 0.3, dp.z + az.z * 1.56);   // 30 degrees up: her face, not the top of her head
    const tm = ctx.renderer.toneMapping; ctx.renderer.toneMapping = THREE.NoToneMapping; ctx.renderer.setRenderTarget(rt); ctx.renderer.render(ps, pc); ctx.renderer.setRenderTarget(null); ctx.renderer.toneMapping = tm;
    W.photo = photoPrint(rt.texture, { w: 1.02, h: 1.5 }); scene.add(W.photo); W.photoScene = { ps, pc, rt }; }
  W.dust = dust(scene, { count: 220, color: '#fff4e0', size: 26, height: 6, centre: v3(0, 4, -2), pointSize: 0.45, amount: 0.22 });
  // the day marker (small, top left, clear of the app's own buttons)
  { const el = document.createElement('div'); el.style.cssText = "position:absolute;left:64px;top:236px;font-family:'ITTInter',sans-serif;font-weight:900;font-size:46px;letter-spacing:3px;color:#fff;-webkit-text-stroke:9px rgba(0,0,0,0.78);paint-order:stroke fill;opacity:0;pointer-events:none;";
    document.getElementById('stage').insertBefore(el, ctx.cap); W.mark = el; }
  EV = events();
  if (LINEUP) LINEUP.forEach((k, i) => { const c = makeCharacter({ avatar: k, alti: true, skin: '#f2c79a', caustic: false, scale: 0.95 }); scene.add(c.root); jointify(c); W['L' + i] = c; });
  people();
  await greenHoodie(W.gray);
  W.pack.bp = model('pf_pupil_backpack', { parent: W.pack.torso, height: 1.5 }); W.pack.bp.position.set(0, 1.0, -0.75); W.pack.bp.rotation.y = Math.PI;
  W.shots = shots();
  installPonlai(ctx, { fog: { density: 0.004, falloff: 0.02, base: BUS.roadY }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.35, local: 0.22 });
  window.__ep501 = { W, THREE, ctx, L, EV };
  const info = expose(ctx, renderAt, 0.5, EV);
  // the clip's frames load as they are needed: the render call waits for the two a frame (and its shutter) can show
  const base = window.__render; window.__render = async (t) => { if (CLIP.n && t >= EV.est - 0.1 && t < EV.ask + 0.1) { const i = clipIndex(t); await Promise.all([clipLoad(i), clipLoad(Math.max(0, i - 1))]); } return base(t); };
  return info;
}
