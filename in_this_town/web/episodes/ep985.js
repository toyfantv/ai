// ep985 "From Cardboard Box to a Cat Villa": a shot-for-shot remake of YouTube Hn1zb-KM7BM (Kaikx3D, 68 s, 9:16) on its ORIGINAL
// soundtrack (tools/ep985/mkep.py). A stray cat's cardboard box survives rain, snow, a dog, the frost, the garbage truck and a flood
// and ends up a two-storey villa. The set and the house are engine/villa985.js, the cat is engine/cat985.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeOut, easeIn, easeInOut, v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import * as K from '../engine/vfxkit/index.js';
import { loadCat, makeCat } from '../engine/cat985.js';
import { loadTex, alley, house, mouse, canvasTex, std, box, cyl, hash, HW, HH, HD, H2, ST, RISE, WALLZ, DOOR } from '../engine/villa985.js';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
let ctx; const W = {};
const PI = Math.PI;
const wd = (t, a, b) => t >= a && t < b;
const ramp = (a, b, t) => clamp((t - a) / (b - a));
const outB = (k) => { const c = 1.6; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };   // a little overshoot

// ---------------------------------------------------------------- light
const BASE = { ...DAY, ...P({ top: '#4a94e4', horizon: '#ffe6c4', haze: '#f6dcc0', sunColor: '#ffddb2', hemiSky: '#e2eaf8', hemiGround: '#b89474' }),
  sunDir: v3(0.5, 0.75, 0.75), sunI: 2.6, hemiI: 1.0, amb: 0.16, envI: 0.5, bounce: 0.2, exposure: 1.0,
  sunDisc: 0, bloom: 0, vig: 0, saturation: 1.06, contrast: 1.04, clarity: 0.4, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENVS = {
  day: BASE,
  rain: { ...BASE, ...P({ top: '#6a7c98', horizon: '#c8b8a8', haze: '#b8a898', sunColor: '#ffd6a8', hemiSky: '#c0ccde', hemiGround: '#a08464' }), sunI: 1.9, hemiI: 1.0, sunDir: v3(-0.5, 0.8, 0.8) },
  snow: { ...BASE, ...P({ top: '#7a9cd0', horizon: '#ffe2cc', haze: '#f4d8c8', sunColor: '#ffd6a6', hemiSky: '#c8d8f4', hemiGround: '#b8a494' }), sunI: 1.7, hemiI: 0.75, exposure: 0.95, sunDir: v3(0.8, 0.6, 0.65) },
  night: { ...BASE, ...P({ top: '#141c48', horizon: '#4a3f70', haze: '#3a3560', sunColor: '#8ea4f4', hemiSky: '#7a88d0', hemiGround: '#806858' }), sunI: 0.8, hemiI: 0.5, sunDir: v3(-0.6, 0.8, 0.6), stars: 1 },
  dusk: { ...BASE, ...P({ top: '#54508c', horizon: '#ffa868', haze: '#e0a080', sunColor: '#ffbe80', hemiSky: '#b4b4e0', hemiGround: '#a08060' }), sunI: 1.9, hemiI: 0.55, sunDir: v3(0.95, 0.42, 0.6) },
  spring: { ...BASE, sunI: 2.5, saturation: 1.1 },
  eve: { ...BASE, ...P({ top: '#2a2c64', horizon: '#e88a5a', haze: '#b87868', sunColor: '#ffb878', hemiSky: '#a8a8dc', hemiGround: '#a08060' }), sunI: 1.4, hemiI: 0.65, sunDir: v3(0.9, 0.5, 0.75), stars: 0.5, saturation: 0.94 },
};
const envAt = (t) => (t < 3.5 ? 'day' : t < 11.33 ? 'rain' : t < 26 ? 'snow' : t < 28.97 ? 'night' : t < 34.47 ? 'snow' : t < 37.77 ? 'dusk' : t < 42.33 ? 'snow' : t < 62.17 ? 'spring' : 'eve');

// ---------------------------------------------------------------- the house over time
const CUT = [[27.67, 31.63], [32.63, 33.63], [36.2, 37.77], [49.23, 51.57], [53.37, 54.23], [62.17, 63.17], [65.17, 65.9]];   // the front's off
const isCut = (t) => CUT.some(([a, b]) => wd(t, a, b));
const lift = (t) => (t < 8.4 ? 0 : t < 9.0 ? (t < 8.72 ? 2.1 * easeOut(ramp(8.4, 8.72, t)) : lerp(2.1, 0.9, easeIn(ramp(8.82, 9.0, t)))) : wd(t, 36.2, 37.77) ? 0.9 + 3.0 * easeInOut(ramp(36.3, 37.2, t)) : t < 45.87 ? 0.9 : lerp(0.9, ST, outB(ramp(46.05, 46.65, t))));
const tilt = (t) => (wd(t, 36.2, 37.77) ? 0.13 * smooth(36.35, 36.8, t) + 0.025 * Math.sin(t * 9) * smooth(36.5, 37, t) : 0);
const sagAt = (t) => (wd(t, 5.83, 6.87) ? 1.6 * easeOut(ramp(5.85, 6.1, t)) + 0.1 * Math.sin((t - 6.1) * 14) * Math.exp(-Math.max(0, t - 6.1) * 6) * (t > 6.1 ? 1 : 0) : wd(t, 5.17, 5.83) ? 0.3 * ramp(5.2, 5.8, t) : wd(t, 13.07, 13.73) ? 0.5 * ramp(13.1, 13.7, t) : wd(t, 13.73, 14.9) ? lerp(0.5, 1.65, easeOut(ramp(13.75, 14.0, t))) : 0);
const waterY = (t) => (t < 43.2 || t > 48.53 ? -0.3 : t < 47.8 ? lerp(-0.3, 0.8, smooth(43.2, 45.2, t)) : lerp(0.8, -0.3, smooth(47.85, 48.5, t)));
const snowY = (t) => (wd(t, 11.33, 42.4) ? 0.3 : wd(t, 42.4, 43.2) ? lerp(0.3, -1.6, easeIn(ramp(42.4, 43.2, t))) : -5);

function houseAt(t) {
  const H = W.H, L = lift(t), cut = isCut(t); H.G.position.y = L; H.G.rotation.z = tilt(t);
  H.sag(sagAt(t)); H.snowCap(wd(t, 11.33, 14.9) ? (t < 12.13 ? 0.4 : lerp(0.45, 1.05, ramp(12.13, 13.6, t))) : 0, sagAt(t));
  H.flapL.visible = H.flapR.visible = t < 21.97; H.tape.visible = t < 15.2;
  H.cardM.color.setScalar(1).lerp(new THREE.Color('#8a6a4c'), wd(t, 3.5, 6.87) ? smooth(4.0, 6, t) : 0); H.cardM.roughness = wd(t, 4, 6.87) ? 0.55 : 0.92;
  H.sheet.visible = wd(t, 7.3, 11.33); H.sheet.position.y = HH + 0.08 + 6 * (1 - easeIn(ramp(7.3, 7.85, t)));
  H.bricks.visible = t >= 8.3 && t < 45.87; H.bricks.children.forEach((g) => { g.position.x = g.userData.s * (2.0 + 9 * (1 - easeOut(ramp(8.4, 8.75, t)))); });
  // the roof
  const R = H.roof; R.visible = t >= 15.2 && !wd(t, 53.37, 54.23);
  const up = t < 52.23 ? 0 : t < 53.15 ? (t < 52.8 ? lerp(0, 16, easeInOut(ramp(52.3, 52.6, t))) : lerp(16, H2, easeIn(ramp(52.85, 53.1, t)))) : H2; R.position.y = HH + up;
  const kl = easeOut(ramp(15.2, 15.5, t)), kr = easeOut(ramp(15.6, 15.9, t)); H.rL.position.set(-9 * (1 - kl), RISE + 0.16 + 6 * (1 - kl), 0); H.rR.position.set(9 * (1 - kr), RISE + 0.16 + 6 * (1 - kr), 0); H.rL.visible = t > 15.2 && t < 55.35; H.rR.visible = t > 15.6 && t < 55.35; H.rL.rotation.z = 1.2 * (1 - kl); H.rR.rotation.z = -1.2 * (1 - kr);
  const kg = easeOut(ramp(15.9, 16.15, t)); H.ridge.visible = t > 15.9 && t < 55.35; H.ridge.position.y = RISE + 0.28 + 6 * (1 - kg); H.gab.forEach((g, i) => { g.visible = t > 15.9; g.position.z = (i ? -HD / 2 - 0.06 : HD / 2 - 0.1) + (i ? -1 : 6) * (1 - kg) * (i ? 0 : 1); });
  H.tiles.visible = t >= 55.03; H.tiles.position.y = 8 * (1 - easeIn(ramp(55.05, 55.35, t)));
  H.slab.forEach((m) => { m.visible = wd(t, 16.45, 18.2); const k = easeIn(ramp(17.35, 18.1, t)), d = H.sl / 2 + 5.2 * k; H.slabAt(m, d, 6 * (1 - easeIn(ramp(16.45, 16.72, t)))); if (d > H.sl) m.position.y -= (d - H.sl) ** 2 * 0.5; });
  W.heaps.visible = wd(t, 18.0, 42.6); W.heaps.position.y = Math.min(0, snowY(t) - 0.3);
  H.icicles.visible = wd(t, 26, 28.97); H.fairy.visible = t >= 55.35;
  // the front
  H.front.visible = t >= 22.0 && !cut && t < 38.95; H.front.position.z = 12 * (1 - easeOut(ramp(22.05, 22.4, t))); H.front.rotation.y = 0.8 * (1 - easeOut(ramp(22.05, 22.4, t)));
  H.escape.visible = wd(t, 24.2, 38.5);
  H.foam.visible = t >= 29.3; const f = (a) => easeOut(ramp(a, a + 0.28, t)); H.fB.position.z = -HD / 2 + 0.27; H.fL.visible = t > 29.55; H.fL.position.x = -HW / 2 + 0.27; H.fL.position.z = 0.1 + 8 * (1 - f(29.55)); H.fR.visible = t > 29.75; H.fR.position.z = 0.1 + 8 * (1 - f(29.75)); H.fT.visible = t > 29.95; H.fT.position.z = 8 * (1 - f(29.95));
  if (H.foam.visible) H.fB.scale.setScalar(clamp(f(29.3), 0.05, 1));
  H.strawAt(t < 30.5 ? 0 : Math.round(ramp(30.5, 31.35, t) * 60) / 60);
  H.flap.visible = t >= 31.85 && !cut; H.flap.position.z = HD / 2 + (t < 38.95 ? 0.56 : 0.82); H.flap.position.y = DOOR.h + (t < 38.95 ? 0.1 : -0.15); H.flap.scale.x = t < 38.95 ? 1 : 0.9;
  { const dt = t - 32.15; let r = t < 32.15 ? lerp(-2.4, 0, easeIn(ramp(31.85, 32.15, t))) : t < 34 ? -0.3 * Math.abs(Math.sin(dt * 9)) * Math.exp(-dt * 3.5) : 0; if (wd(t, 61.0, 62.17)) r = 0.95 * smooth(61.0, 61.15, t) + 0.12 * Math.sin(t * 22); H.flap.rotation.x = r; }
  // the crate, its bolts, the paint, the sign
  H.crate.visible = t >= 38.1; const c1 = easeOut(ramp(38.1, 38.4, t)), c2 = easeOut(ramp(38.4, 38.7, t)), c3 = easeOut(ramp(38.65, 38.92, t));
  H.cL.position.set(-10 * (1 - c1), 0, 0); H.cR.position.set(10 * (1 - c2), 0, 0); H.cR.visible = t > 38.4; H.cF.position.set(0, 0, 11 * (1 - c3)); H.cF.visible = t > 38.65 && !cut;
  H.brackets.visible = t >= 39.6; H.bolts.forEach((b, i) => { const k = easeIn(ramp(39.6 + (i % 4) * 0.08, 39.78 + (i % 4) * 0.08, t)); b.position.copy(b.userData.p).addScaledVector(b.userData.d, 4 * (1 - k)); });
  const px = lerp(-5, 5, ramp(40.35, 40.85, t)); W.cpA.constant = t < 41.1 ? px : 1e6; W.cpB.constant = t < 41.1 ? -px : -1e6; W.raw.forEach((m) => { m.visible = t < 41.1; });
  W.brush.visible = wd(t, 40.3, 40.9); W.brush.position.set(px, HH / 2 + 2.0 * Math.sin(t * 24), HD / 2 + 1.0);
  H.sign.visible = t >= 40.85; { const k = outB(ramp(40.85, 41.0, t)); H.sign.scale.setScalar(lerp(1.8, 1, k)); H.sign.position.set(0, t < 52.5 ? HH + 0.72 : HH + 0.42, t < 52.5 ? HD / 2 + 0.3 : HD / 2 + 0.72); }
  // stilts, ladder, porch, the second floor
  H.stilts.visible = t >= 45.87; H.porch.visible = t >= 47.8; { const k = outB(ramp(47.8, 48.1, t)); H.porch.position.set(0, 0, 8 * (1 - k)); }
  H.ladder.visible = t >= 47.05; { const k = outB(ramp(47.05, 47.35, t)); H.ladder.position.set(-2, 0.1 + 7 * (1 - k), HD / 2 + (t < 47.8 ? 0.75 : 4.0)); }
  H.floor2.visible = t >= 52.45; H.floor2.position.y = HH + 0.05 + 13 * (1 - easeIn(ramp(52.45, 52.85, t))); H.front2.visible = !wd(t, 53.37, 54.23) && !wd(t, 65.17, 65.9); W.pane.visible = t >= 54.75 && H.front2.visible;
  H.blanket.visible = t >= 62.4 && cut; H.blanket.position.y = 5 * (1 - easeIn(ramp(62.4, 62.72, t))); H.milk.visible = t >= 63.17; H.milk.position.set(1.9, 0, HD / 2 + 1.6);
  return { L, cut };
}

// ---------------------------------------------------------------- the cats
const HID = null;
function lunaAt(t) {           // -> { in: in the house's space, x, y, z, ry, rx, pose }
  const fl = t >= 31 ? 0.5 : 0.17;
  const sit = (o = {}) => ({ in: 1, x: 0, y: fl, z: -0.2, ry: 0, pose: {}, ...o });
  if (t < 0.93) return HID;
  if (t < 2.0) { const x = lerp(11.8, 5.6, (t - 0.93) / 1.07); return { x, y: 0, z: 4.6, ry: -PI / 2, pose: { stand: 1, walk: -x * 2.6, yaw: 0.55, tail: 0.7 } }; }
  if (t < 2.45) { const k = ramp(2.0, 2.45, t); return { x: lerp(5.2, 1.4, k), y: 0, z: lerp(8.6, 3.9, k), ry: PI + 0.68, pose: { stand: 1, walk: k * 8 } }; }
  if (t < 3.5) return sit({ pose: { yaw: 0.2 * Math.sin(t * 2), lid: 0.06 } });
  if (t < 5.83) return sit({ pose: { gaze: [0.1 * Math.sin(t * 3), 0.6], pitch: -0.14, ears: 0.35, mouth: 0.1, wet: 0.5 } });
  if (t < 6.87) { const k = easeOut(ramp(5.86, 6.05, t)); return sit({ z: 0.5, pose: { crouch: 2 * k, ears: k, pupil: 0.2, mouth: 0.1, wet: 0.7, sq: 1 - 0.14 * k, slant: 0.35 * k, noBlink: 1, gaze: [0, 0.3] } }); }
  if (t < 11.33) return sit({ pose: t < 8.03 ? { gaze: [0.2, 0.7], pitch: -0.15, mouth: 0.3 } : t < 9.6 ? { pupil: 0.46, ears: t < 9.05 ? 0.5 : 0, noBlink: 1 } : { lid: 0.35 * smooth(10.3, 10.8, t), mouth: 1 } });
  if (t < 13.73) return sit({ pose: { gaze: [0, 0.6], pitch: -0.1, ears: 0.4, mouth: 0.1, pupil: 0.3, crouch: 0.35 * smooth(13.1, 13.7, t) } });
  if (t < 14.9) { const k = easeOut(ramp(13.76, 13.98, t)); return sit({ z: 0.5, pose: { crouch: 2 * k, ears: k, pupil: 0.2, mouth: 0.1, sq: 1 - 0.14 * k, slant: 0.4 * k, noBlink: 1, yaw: -0.3 * k } }); }
  if (t < 19.3) return sit({ pose: t < 17.2 ? { gaze: [0.2, 0.7], pitch: -0.16, mouth: 0.4 } : { mouth: 1, lid: 0.25 * smooth(18.4, 18.9, t), yaw: 0.15 } });
  if (t < 21.97) return sit({ x: t > 20.1 ? -0.5 : 0, z: t > 20.1 ? -0.75 : -0.2, ry: t > 20.8 ? -0.1 : 0.1, pose: { pupil: 0.18, ears: 0.9, mouth: t > 20.8 ? 0.2 : 0.3, shiver: t > 20.8 ? 0.7 : 0, noBlink: 1, gaze: [0.3, 0.2], crouch: t > 20.8 ? 0.4 : 0 } });
  if (t < 23.63) return sit({ z: -0.4, pose: { lid: 0.1 } });
  if (t < 24.63) { const k = easeOut(ramp(23.63, 23.95, t)), h = Math.sin(PI * k) * 1.1; return { x: lerp(1.0, 3.0, k), y: 0.26 + h, z: lerp(4.2, 5.9, k), ry: 0.45, pose: { mouth: 1, stand: 1 - k, sq: 1 - 0.08 * Math.sin(PI * ramp(23.95, 24.2, t)), gaze: [0.1, 0.1] } }; }
  if (t < 27.67) return HID;
  if (t < 28.97) return sit({ x: -1.25, z: -0.6, ry: 0.35, pose: { crouch: 1.2, shiver: 1, ears: 0.75, pupil: 0.28, slant: 0.5, mouth: 0.1, lid: 0.12, pitch: 0.06 } });
  if (t < 31.63) return sit({ x: -0.6, z: -0.2, ry: 0.15, y: t < 30.5 ? 0.17 : lerp(0.17, 0.5, ramp(30.6, 31.3, t)), pose: { crouch: 0.8 * (1 - smooth(29.4, 30.3, t)), gaze: [0.35 * Math.sin(t * 5), 0.5], pitch: -0.1, mouth: 0.6 } });
  if (t < 32.63) return sit({ pose: {} });
  if (t < 33.63) return sit({ pose: { lid: 0.55, mouth: 1, roll: 0.1 * Math.sin(t * 2.4) } });
  if (t < 37.77) return sit({ pose: { pupil: 0.18, ears: 1, shiver: 0.8, mouth: 0.9, slant: 0.4, noBlink: 1, crouch: 0.3, gaze: [0.3 * Math.sin(t * 7), 0.1], roll: -tilt(t) * 0.7 } });
  if (t < 42.33) return wd(t, 41.1, 42.33) ? { x: 2.2, y: 0.26, z: 6.4, ry: 0.25, pose: { mouth: 1, lid: 0.25 } } : HID;
  if (t < 45.0) { const s = t < 43.33; return { x: 2.2, y: 0, z: 6.4, ry: t < 44.17 ? 0.15 : -0.5, pose: { mouth: s ? 1 : 0.2, gaze: s ? [0.1, 0.2] : [0, -0.6], pitch: s ? 0 : 0.22, ears: s ? 0 : 0.7, pupil: s ? 0.4 : 0.24, wet: s ? 0 : 0.4 } }; }
  if (t < 48.53) { const k = ramp(45.0, 45.27, t), y0 = HH + RISE + 0.5; return { in: 1, x: 0, y: y0 + (k < 1 ? lerp(-2.5, 0, k) + 4.4 * Math.sin(PI * k) : 0), z: lerp(5.8, 0.7, k), ry: 0.1, pose: { stand: 0.0, sq: 1 - 0.2 * Math.sin(PI * ramp(45.27, 45.5, t)), pupil: t < 45.9 ? 0.22 : 0.4, ears: t < 45.9 ? 0.8 : 0.1, mouth: t < 45.9 ? 0.2 : 0.8, gaze: [0, -0.4], pitch: 0.1, noBlink: t < 45.9 } }; }
  if (t < 49.23) return { in: 1, x: 0.9, y: 0.0, z: HD / 2 + 2.2, ry: -0.1, pose: { mouth: 1, lid: 0.2 * smooth(48.8, 49.1, t) } };
  if (t < 52.23) return sit({ z: -0.9, pose: t < 50 ? { mouth: 0.7 } : { mouth: 0.6, ears: 0.35, gaze: [0.4 * Math.sin(t * 5), -0.3], pupil: 0.3 } });
  if (t < 53.37) return HID;
  if (t < 54.23) return sit({ z: 0, pose: { gaze: [0, 0.4], mouth: 1 } });
  if (t < 55.03) return HID;
  if (t < 56.9) return { in: 1, x: 1.0, y: 0, z: HD / 2 + 2.2, ry: -0.05, pose: { mouth: 1, lid: 0.2 } };
  if (t < 62.17) return HID;
  if (wd(t, 62.17, 63.17) || wd(t, 65.17, 65.9)) return sit({ x: 0.2, y: 0.42, z: -0.3, ry: 0.1, pose: { lie: 1, lid: 1, mouth: 1, pitch: 0.28, roll: 0.08, crouch: 0.6 } });
  if (t >= 65.9) return { in: 1, x: -0.4, y: 0, z: HD / 2 + 2.0, ry: 0.05, pose: { mouth: 1, lid: 0.15 } };
  return HID;
}
// the kittens' run: 0..1 to the ladder's foot, 1..2 up it, 2..3 over the deck to the door
function runP(p) {
  const A = [-9, 0, 14.5], F = [-2, 0.1, HD / 2 + 7.15], T = [-2, ST + 0.15, HD / 2 + 4.0], D = [0, ST, HD / 2 + 0.95];
  const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  if (p < 1) return { p: L3(A, F, p), ry: Math.atan2(F[0] - A[0], F[2] - A[2]), rx: 0 };
  if (p < 2) { const q = L3(F, T, p - 1); q[1] += 0.25; return { p: q, ry: PI, rx: -0.75 }; }
  return { p: L3(T, D, p - 2), ry: Math.atan2(D[0] - T[0], D[2] - T[2]), rx: 0 };
}
function kittenAt(i, t) {
  const ks = (x, z, o = {}) => ({ in: 1, x, y: 0.45, z, ry: -x * 0.12, pose: { ph: i * 1.7, mouth: 1 }, ...o });
  if (wd(t, 49.97, 51.57)) { const X = [-2.35, -1.2, 0.05, 1.3, 2.4], Z = [0.5, 1.35, 1.5, 1.35, 0.5], k = outB(ramp(50.0 + i * 0.11, 50.22 + i * 0.11, t)); if (t < 50.0 + i * 0.11) return HID;
    return ks(X[i], Z[i], { s: 0.15 + 0.85 * k, pose: { ph: i * 1.7, mouth: 1, yaw: 0.3 * Math.sin(t * 3 + i * 2), roll: 0.12 * Math.sin(t * 4 + i), gaze: [0.3 * Math.sin(t * 2 + i), 0.2] } }); }
  if (wd(t, 51.57, 52.23) && i === 4) return ks(0.4, HD / 2 + 2.3, { y: 0, ry: -0.35, pose: { mouth: 0.2, ears: 0.4, gaze: [-0.2, 0.3], slant: 0.4, tail: 1.5 } });
  if (wd(t, 52.23, 53.37) && i === 4) return ks(0.4, HD / 2 + 2.3, { y: 0, pose: { gaze: [0, 0.9], pitch: -0.35, mouth: 0.5 } });
  if (wd(t, 53.37, 54.23)) { if (i > 2) return ks(i === 3 ? -2.3 : 2.35, 1.0, {}); return { in: 1, x: [-2, 0.2, 2.2][i], y: HH + 0.9, z: 0.5, ry: 0.1 * (1 - i), pose: { ph: i * 2, mouth: 1, yaw: 0.25 * Math.sin(t * 3 + i * 2), roll: 0.1 * Math.sin(t * 4 + i) } }; }
  if (wd(t, 54.23, 55.03) && i === 1) { const k = easeOut(ramp(54.45, 54.65, t)); return { in: 1, x: 0, y: HH + lerp(0.0, 0.9, k), z: HD / 2 - 0.75, s: 1.35, ry: 0, pose: { mouth: 1, gaze: [0.35 * Math.sin(t * 8), 0], noBlink: 1 } }; }
  if (wd(t, 55.03, 56.9)) { if (i === 0) return ks(-1.15, HD / 2 + 2.4, { y: 0 }); if (i === 3) return ks(2.6, HD / 2 + 1.6, { y: 0 }); return HID; }
  if (wd(t, 60.23, 62.17)) { const p = (t - 60.2) * 2.8 - i * 0.6; if (p < 0 || p >= 2.97) return HID; const r = runP(p); return { x: r.p[0], y: r.p[1] + (p < 1 || p > 2 ? 0.25 * Math.abs(Math.sin(t * 13 + i)) : 0), z: r.p[2], ry: r.ry, rx: r.rx, pose: { stand: 1, walk: t * 26 + i, ph: i, mouth: 0.8, gait: 1.2 } }; }
  if (wd(t, 62.17, 63.17) || wd(t, 65.17, 65.9)) { if (i < 2) return ks([-1.95, 2.1, 2.55][i], [0.5, 0.6, -0.2][i], { ry: [0.3, -0.25, -0.4][i], y: 0.42, pose: { lie: 1, lid: 1, pitch: 0.25, roll: [0.25, -0.2, 0.2][i], ph: i, mouth: 1, crouch: 0.6 } });
    return t > 65 ? { in: 1, x: [0, 0, 0.2, -2, 2.2][i], y: HH + 0.9, z: 0.6, ry: 0, pose: { lie: 1, lid: 1, pitch: 0.2, crouch: 0.5, ph: i } } : HID; }
  if (t >= 65.9) { if (i === 0) return ks(-2.3, HD / 2 + 2.5, { y: 0, ry: 0.15 }); if (i === 3) return ks(0.8, HD / 2 + 3.4, { y: 0, ry: -0.1 }); }
  return HID;
}

// ---------------------------------------------------------------- the dog: an idle clip + a walk and a neck of our own
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), ax = v3();
function rotB(name, ang) { const b = W.dogB[name]; if (!b) return; b.parent.updateWorldMatrix(true, false); ax.set(1, 0, 0).applyQuaternion(W.dog.getWorldQuaternion(qA)); b.parent.getWorldQuaternion(qB).invert(); ax.applyQuaternion(qB).normalize(); qA.setFromAxisAngle(ax, ang); b.quaternion.premultiply(qA); }
function dogAt(t) {
  let d = null;
  if (wd(t, 19.3, 20.1)) d = { z: lerp(18.5, 11, ramp(19.3, 20.15, t)), x: 0.8, w: 1, neck: 0.1 };
  else if (wd(t, 20.1, 20.83)) { const k = easeInOut(ramp(20.15, 20.6, t)); d = { z: lerp(11, 7.6, k), x: 0.9, w: 1 - ramp(20.5, 20.65, t), neck: lerp(0.1, 0.55, k) }; }
  else if (wd(t, 20.83, 21.97)) d = { z: 7.6 - 0.25 * Math.sin((t - 20.83) * 5), x: 1.2, w: 0, neck: 0.55 };
  else if (wd(t, 58.1, 59.23)) d = { z: lerp(27, 16, ramp(58.1, 59.23, t)), x: 1.6, w: 1, neck: 0 };
  else if (wd(t, 59.23, 60.23)) { const k = easeInOut(ramp(59.23, 59.6, t)); d = { z: lerp(14.5, 11.8, k) + (t > 59.6 ? 0.55 * Math.abs(Math.sin((t - 59.6) * 7)) : 0), x: 1.6, w: 1 - ramp(59.5, 59.65, t), neck: -0.05 }; }
  else if (wd(t, 60.23, 62.17)) d = { z: 11.6, x: 2.0, w: 0, neck: 0 };
  W.dog.visible = !!d; if (!d) return;
  W.dog.position.set(d.x, snowY(t) > 0 ? 0.24 : 0, d.z); W.dog.rotation.y = PI; W.dogMx.setTime((t * 1.0) % 12.9); W.dog.updateMatrixWorld(true);
  const ph = d.z * 1.25;
  for (const [n, p] of [['FrontUpperLegL', 0], ['FrontUpperLegR', PI], ['BackUpperLegL', PI], ['BackUpperLegR', 0]]) { const k = Object.keys(W.dogB).find((q) => q.startsWith(n)); if (k) rotB(k, Math.sin(ph + p) * 0.38 * d.w); }
  for (const n of ['Neck1_14', 'Neck2_13', 'Neck3_12']) rotB(n, d.neck * 0.55); rotB('Head_1', -d.neck * 0.7);
}

// ---------------------------------------------------------------- the truck and its arms
function truckAt(t) {
  const T = W.truck; let x = null, dir = -1;
  if (wd(t, 34.47, 35.47)) x = lerp(64, 17, easeOut(ramp(34.47, 35.5, t))); else if (wd(t, 35.47, 36.2)) x = lerp(22, 10, easeOut(ramp(35.47, 36.2, t))); else if (wd(t, 41.1, 41.75)) { x = lerp(-6, 72, ramp(41.1, 41.75, t)); dir = 1; }
  T.visible = x !== null; if (x !== null) { T.position.set(x, 0.05 + 0.06 * Math.sin(t * 40), 14.5); T.rotation.y = dir * PI / 2; }
  W.arms.visible = wd(t, 36.2, 37.77); const k = easeOut(ramp(36.2, 36.36, t)); W.arms.position.y = 7 * (1 - k); W.claws.forEach((c, i) => { c.position.x = (i ? 1 : -1) * lerp(6.4, 4.95, easeIn(ramp(36.28, 36.4, t))); });
  W.beacon.intensity = W.truck.visible ? 60 * (0.5 + 0.5 * Math.sin(t * 12)) : 0; W.beacon.position.set(T.position.x, 16, 14.5);
}

// ---------------------------------------------------------------- shots
const S = (t0, name, a, la, b, lb, fov = 46, e = {}) => ({ t0, name, a, la, b: b || a, lb: lb || la, fov, ...e });
const SHOTS = [
  S(0, 'open', [2, 7, 31], [1, 4.2, 0], [1.4, 6, 24], [0.6, 3.4, 0]),
  S(0.93, 'walkin', [10.4, 3.0, 18], [9.6, 2.6, 2], [6.6, 2.8, 17.5], [5.8, 2.5, 2]),
  S(2.0, 'enter', [7.5, 6.5, 17], [1.4, 2.4, 2], [6.6, 6, 16], [1.0, 2.2, 1]),
  S(2.45, 'shelter', [0.4, 3.4, 19], [0, 2.2, 0], [0.2, 3.1, 15.5], [0, 2.1, 0]),
  S(3.5, 'rain', [2, 7, 28], [0.8, 4, 0], [1.4, 6.2, 24], [0.6, 3.4, 0]),
  S(4.3, 'soak', [-6, 14, 14], [-0.2, 2.2, 0], [-5, 12.5, 13], [0, 2.2, 0]),
  S(5.17, 'drip', [0.5, 3.1, 12.5], [0, 2.0, 0], [0.2, 3.0, 11.5], [0, 2.0, 0]),
  S(5.83, 'cave', [0.5, 3.5, 16.5], [0, 2.2, 0], [0.3, 3.0, 13.5], [0, 1.9, 0]),
  S(6.87, 'wrap', [8, 11, 18], [0, 3.2, 0], [7.2, 10, 17.5], [0, 3, 0]),
  S(8.03, 'liftit', [0.6, 1.5, 18.5], [0, 3.0, 0], [0.2, 1.3, 18], [0, 3.1, 0]),
  S(9.05, 'bricks', [3.6, 1.8, 15], [0.4, 2.4, 1], [2.8, 1.7, 14], [0.3, 2.4, 1]),
  S(9.73, 'drybox', [1.2, 5.6, 26], [0.2, 3.2, 0], [0.6, 4.6, 20], [0, 2.9, 0]),
  S(11.33, 'snow', [2, 8, 31], [0.8, 4.6, 0], [1.6, 7.4, 28], [0.6, 4.2, 0]),
  S(12.13, 'heap', [7.5, 13, 17], [0, 3.8, 0], [6.6, 12, 16], [0, 3.8, 0]),
  S(13.07, 'weight', [0.2, 4.4, 14], [0, 3.5, 0], [0.1, 4.2, 13], [0, 3.4, 0]),
  S(13.73, 'crushed', [-6, 6, 21], [0, 2.8, 0], [-5, 5, 18], [0, 2.7, 0]),
  S(14.9, 'nail', [0.8, 6, 25], [0, 4.6, 0], [0.4, 5.6, 24], [0, 4.6, 0]),
  S(16.2, 'roof', [9, 11, 20], [0, 4.6, 0], [8.2, 10, 19.4], [0, 4.6, 0]),
  S(17.23, 'slide', [7.5, 5.5, 22], [1.8, 4.2, 0], [6.5, 5, 21], [2.0, 3.9, 0]),
  S(18.2, 'hut', [0.4, 5.4, 28], [0, 3.8, 0], [0.2, 4.8, 23], [0, 3.6, 0]),
  S(19.3, 'bigdog', [10, 8.5, 33], [0.6, 3.6, 6], [9, 8, 31], [0.6, 3.4, 5]),
  S(20.1, 'dogin', [20, 6, 17], [1.0, 3.6, 4.5], [17, 5.6, 16], [0.6, 3.4, 3]),
  S(20.83, 'nose', [-10.5, 5.2, 13], [0.2, 3.0, 1], [-9.5, 5, 12], [0.1, 3.0, 1]),
  S(21.97, 'front', [0.6, 5, 24], [0, 3.8, 0], [0.2, 4.6, 22], [0, 3.6, 0]),
  S(22.85, 'door', [0.6, 3.6, 15], [0, 2.2, 2], [0.3, 3.2, 13], [0, 2.0, 2]),
  S(23.63, 'catsize', [5, 4.2, 19], [2.1, 2.8, 4], [4.6, 4, 17.5], [2.2, 2.6, 4]),
  S(24.63, 'hole', [15.5, 5.6, 8.5], [3.8, 2.6, -0.8], [13.5, 5, 7.5], [3.8, 2.5, -0.8]),
  S(26.0, 'night', [3.4, 7, 33], [1.6, 5, 0], [2.6, 6.6, 29], [1.2, 4.6, 0]),
  S(26.93, 'freeze', [2.6, 5.4, 17], [0.8, 6.0, 2], [2.2, 5.2, 15], [0.8, 6.0, 2]),
  S(27.67, 'shiver', [1.2, 4.2, 14], [-0.6, 2.9, 0], [0.6, 4, 11.5], [-0.8, 2.8, 0]),
  S(28.97, 'foam', [0.4, 5, 21], [0, 4.2, 0], [0.1, 4.8, 19], [0, 4.0, 0]),
  S(30.5, 'straw', [0.6, 5.6, 15.5], [0, 2.8, 0], [0.2, 5.2, 14.5], [0, 2.8, 0]),
  S(31.63, 'hang', [1.4, 3.6, 16], [0, 2.4, 2], [1, 3.4, 15], [0, 2.4, 2]),
  S(32.63, 'cosy', [0.2, 4, 14], [0, 3.0, 0], [0, 3.8, 12.6], [0, 3.0, 0]),
  S(33.63, 'house', [6, 7.5, 28], [0.8, 4.2, 0], [6.5, 8, 30], [0.9, 4.6, 0]),
  S(34.47, 'truck', [-17, 11, 46], [20, 5, 5], [-15, 10, 45], [17, 5, 5], 52),
  S(35.47, 'grille', [-20, 4.2, 25], [8, 5.6, 14], [-19, 4, 24.5], [5, 5.6, 14], 46),
  S(36.2, 'grab', [1.4, 6, 29], [0, 5.4, 0], [1, 5.4, 27], [0, 6.2, 0], 46, { shake: 0.5 }),
  S(36.97, 'scared', [0.2, 7, 14.5], [-0.2, 6.2, 0], [0, 7.2, 12.5], [-0.3, 6.4, 0]),
  S(37.77, 'crate', [0.6, 5.2, 26], [0, 4.2, 0], [0.2, 5, 25], [0, 4.2, 0]),
  S(38.95, 'around', [9.5, 8.6, 21], [0, 3.8, 0], [8.6, 8, 20], [0, 3.8, 0]),
  S(39.55, 'bolt', [14, 7, 9], [4, 3.4, -2], [12.5, 6.4, 8], [4, 3.4, -2]),
  S(40.2, 'paint', [0.6, 5.2, 24], [0, 4.8, 0], [0.3, 5.2, 22], [0, 5.0, 0]),
  S(41.1, 'pass', [4, 7.5, 36], [2, 5, 0], [3.4, 7.2, 33], [1.8, 4.8, 0]),
  S(42.33, 'spring', [2.4, 6, 28], [1.2, 3.8, 2], [2.2, 5.6, 26], [1.2, 3.6, 2]),
  S(43.33, 'melt', [2.4, 4.2, 21], [1.6, 2.8, 4], [2.2, 4, 19.5], [1.7, 2.6, 4]),
  S(44.17, 'flood', [11, 4.4, 19], [1.6, 2.4, 3], [10, 4, 18], [1.6, 2.4, 3]),
  S(45.0, 'jump', [1.2, 11, 21], [0, 9.8, 0], [0.8, 11.5, 19.5], [0, 10.0, 0]),
  S(45.87, 'stilts', [0.6, 6, 33], [0, 5.4, 0], [0.3, 6.4, 32], [0, 6.4, 0]),
  S(46.93, 'ladder', [8, 5, 20], [-0.6, 3.6, 4], [7, 4.6, 19], [-0.8, 3.4, 4]),
  S(47.8, 'porch', [-10, 12, 26], [0, 4.8, 3], [-9, 11.4, 25], [0, 4.8, 3]),
  S(48.53, 'siton', [2.8, 7, 22], [0.5, 5.2, 4], [2.4, 6.8, 20.5], [0.6, 5.0, 4]),
  S(49.23, 'shehas', [0.2, 6.6, 15], [0, 5.0, 0], [0.1, 6.4, 14], [0, 5.0, 0]),
  S(49.97, 'five', [0.4, 7, 19], [0, 5.2, 1], [0.2, 6.8, 18], [0, 5.0, 1]),
  S(50.83, 'noroom', [5.6, 10, 16.5], [0, 4.2, 1], [5, 9.4, 15.5], [0, 4.2, 1]),
  S(51.57, 'anyone', [-5.5, 6.8, 20], [0, 4.4, 4], [-5, 6.6, 19], [0, 4.3, 4]),
  S(52.23, 'second', [0.6, 8.5, 38], [0, 7.6, 0], [0.4, 8.6, 37], [0, 8.0, 0]),
  S(53.37, 'nursery', [0.6, 12, 24], [0, 8.2, 0], [0.3, 11.6, 22], [0, 8.4, 0]),
  S(54.23, 'window', [0.6, 11.8, 17], [0, 10.4, 2], [0.2, 11.4, 14], [0, 10.4, 2]),
  S(55.03, 'tiles', [12, 13, 33], [0, 7.2, 1], [11, 12, 32], [0, 7.2, 1]),
  S(55.97, 'villa', [0.8, 8.4, 36], [0, 7.4, 1], [0.4, 8, 32], [0, 7.2, 1]),
  S(56.9, 'tiny', [0.6, 5.8, 19], [0, 4.6, 3], [0.4, 5.6, 17], [0, 4.6, 3]),
  S(58.1, 'dogback', [13, 10, 44], [1, 5.6, 6], [12, 9, 41], [1, 5.6, 6], 44),
  S(59.23, 'cantfit', [24, 6.8, 18], [0.6, 4.8, 7], [22, 6.4, 17.5], [0.6, 4.8, 6.6]),
  S(60.23, 'run', [-19, 5, 25], [-2, 3.8, 9], [-17, 5.2, 24.5], [-1.5, 4, 8]),
  S(61.07, 'walkright', [-10, 9.5, 23], [-0.6, 4.4, 5], [-9, 9, 21.5], [-0.5, 4.4, 4.6]),
  S(62.17, 'sleep', [0.4, 6.6, 15.5], [0.1, 4.6, 0.4], [0.2, 6.4, 14.5], [0.1, 4.6, 0.4]),
  S(63.17, 'milk', [5.2, 7.2, 13.5], [1.6, 3.8, 4.4], [4.4, 6.6, 12.2], [1.6, 3.8, 4.4]),
  S(64.03, 'mouse', [3.2, 4.8, 11.2], [2.3, 4.0, 4.5], [2.9, 4.6, 10.6], [2.45, 4.0, 4.5]),
  S(65.17, 'too', [0.4, 8.4, 27], [0, 7.0, 1], [0.2, 8.2, 25.5], [0, 7.0, 1]),
  S(65.9, 'end', [0.6, 7.6, 27], [0, 6.4, 1], [1.6, 9.5, 41], [0.6, 8.2, 0]),
];
const shotAtT = (t) => { let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t0 <= t + 1e-6) i++; const s = SHOTS[i], e = SHOTS[i + 1] ? SHOTS[i + 1].t0 : 68.4, u = clamp((t - s.t0) / (e - s.t0)), k = u * (2 - u) * 0.5 + u * 0.5; return { name: s.name, t0: s.t0, u, pos: v3(...s.a).lerp(v3(...s.b), k), look: v3(...s.la).lerp(v3(...s.lb), k), fov: s.fov, shake: s.shake || 0 }; };

// ---------------------------------------------------------------- effects (pure functions of t)
function installFX(scene) {
  const atlas = K.createVfxTextureAtlas(false), F = {}; W.F = F;
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = v3(1, 1, 1), p = v3(), zero = v3(0, 0, 0);
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.userData.noAO = true; scene.add(o); return o; };
  const NR = 420, rain = inst(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 4), new THREE.MeshBasicMaterial({ color: '#e4ecf6', transparent: true, opacity: 0.55, depthWrite: false }), NR);
  const NSP = 160, spl = inst(new THREE.RingGeometry(0.75, 1, 20).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#f4ece0', transparent: true, opacity: 0.5, depthWrite: false }), NSP);
  const NF = 320, snow = inst(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff6ec' }), NF);
  const NM = 70, mote = inst(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.8 }), NM);
  const NP = 60, petal = inst(new THREE.CircleGeometry(0.16, 6), new THREE.MeshBasicMaterial({ color: '#ffb8c8', side: THREE.DoubleSide }), NP);
  const spr = (map, color, add = false) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.visible = false; m.userData.noAO = true; scene.add(m); return m; };
  const puffT = canvasTex(128, 128, (c) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 * Math.sqrt(hash(i)), x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, g = c.createRadialGradient(x, y, 0, x, y, 28); g.addColorStop(0, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } });
  const puffs = Array.from({ length: 22 }, () => spr(puffT, '#fff0dc'));
  const heartT = canvasTex(128, 128, (c) => { c.fillStyle = '#ff4a6e'; c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.moveTo(64, 108); c.bezierCurveTo(-10, 60, 20, 6, 64, 40); c.bezierCurveTo(108, 6, 138, 60, 64, 108); c.closePath(); c.stroke(); c.fill(); }); const hearts = Array.from({ length: 8 }, () => spr(heartT, '#ffffff'));
  const zT = canvasTex(128, 128, (c) => { c.font = '900 110px ITTInter, Arial'; c.textAlign = 'center'; c.lineWidth = 16; c.strokeStyle = '#3a2a5a'; c.fillStyle = '#fff6e0'; c.strokeText('Z', 64, 104); c.fillText('Z', 64, 104); }); const zs = Array.from({ length: 4 }, () => spr(zT, '#ffffff'));
  const glints = Array.from({ length: 14 }, () => spr(atlas.starGlint, '#ffe6a0', true));
  const drops = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#9fd0f4', transparent: true, opacity: 0.75 })); m.scale.set(0.35, 1.3, 0.35); m.visible = false; scene.add(m); return m; });
  const mkRing = (r, col) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.13, 12, 80), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); m.visible = false; m.userData.noAO = true; scene.add(m); return m; };
  F.rA = mkRing(2.15, '#ffd21e'); F.rB = mkRing(1.65, '#5fe878');
  const ring = (m, k) => { m.visible = k > 0.01; m.geometry.setDrawRange(0, Infinity); const idx = m.geometry.index.count / 80 / 12; void idx; const seg = Math.floor(80 * clamp(k)); m.userData.seg = seg; };
  // a torus drawn on: rebuilt by its arc
  const arcRing = (m, r, k) => { m.visible = k > 0.02; const a = Math.round(clamp(k) * 48) / 48 * PI * 2; if (m.visible && m.userData.a !== a) { m.userData.a = a; m.geometry.dispose(); m.geometry = new THREE.TorusGeometry(r, 0.13, 12, 80, Math.max(0.05, a)); } }; void ring;
  const inHouse = (x, y, z, t) => Math.abs(x) < HW / 2 + 0.9 && z > -3.6 && z < HD / 2 + 0.9 && y < lift(t) + HH + 0.3 + (t > 15.2 ? Math.max(0, RISE * (1 - Math.abs(x) / 4.3)) : 0);
  F.set = (t, sh) => {
    const en = envAt(t), C = ctx.camera.position;
    rain.visible = spl.visible = en === 'rain';
    if (rain.visible) { for (let i = 0; i < NR; i++) { const x = -16 + 34 * hash(i * 3.1), z = -3.4 + 26 * hash(i * 5.3), y = 30 * (1 - ((t * 1.45 + hash(i * 7.7)) % 1)); p.set(x, y, z); const hid = inHouse(x, y, z, t) || p.distanceTo(sh.pos) < 4; M4.compose(p, q.identity(), hid ? zero : one); rain.setMatrixAt(i, M4); } rain.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NSP; i++) { const c = t * 2.6 + hash(i * 1.7), n = Math.floor(c), f = c - n, x = -16 + 34 * hash(i * 3 + n * 17), z = -3 + 24 * hash(i * 5 + n * 11); const s = inHouse(x, 0, z, t) ? 0 : 0.06 + 0.32 * f; p.set(x, 0.03, z); M4.compose(p, q.identity(), v3(s * (f < 0.85 ? 1 : 0), 1, s * (f < 0.85 ? 1 : 0))); spl.setMatrixAt(i, M4); } spl.instanceMatrix.needsUpdate = true; }
    snow.visible = wd(t, 11.33, 34.47) || wd(t, 37.77, 42.33);
    if (snow.visible) { for (let i = 0; i < NF; i++) { const y = 26 * (1 - ((t * (0.13 + 0.07 * hash(i)) + hash(i * 7.7)) % 1)), x = -16 + 34 * hash(i * 3.1) + 0.7 * Math.sin(t * 1.3 + i), z = -3.2 + 28 * hash(i * 5.3); p.set(x, y, z); const near = p.distanceTo(sh.pos) < 9; M4.compose(p, q.identity(), inHouse(x, y, z, t) || near ? zero : v3(1, 1, 1).multiplyScalar(0.7 + 0.9 * hash(i * 9))); snow.setMatrixAt(i, M4); } snow.instanceMatrix.needsUpdate = true; }
    mote.visible = en === 'day' || en === 'spring' || en === 'eve' || en === 'dusk'; if (mote.visible) { for (let i = 0; i < NM; i++) { p.set(-12 + 24 * hash(i * 3) + Math.sin(t * 0.6 + i) * 0.8, 1 + 15 * hash(i * 5) + Math.sin(t * 0.5 + i * 2) * 0.6, 1 + 16 * hash(i * 7)); M4.compose(p, q.identity(), p.distanceTo(sh.pos) < 4 ? zero : one); mote.setMatrixAt(i, M4); } mote.instanceMatrix.needsUpdate = true; }
    petal.visible = en === 'spring'; if (petal.visible) { for (let i = 0; i < NP; i++) { const y = 24 * (1 - ((t * 0.09 + hash(i * 7.7)) % 1)); p.set(-14 + 30 * hash(i * 3) + Math.sin(t + i) * 1.4, y, 4 + 16 * hash(i * 5)); q.setFromEuler(new THREE.Euler(t * 2 + i, t * 1.4 + i * 2, 0)); M4.compose(p, q, p.distanceTo(sh.pos) < 9 || inHouse(p.x, p.y, p.z, t) ? zero : one); petal.setMatrixAt(i, M4); } petal.instanceMatrix.needsUpdate = true; }
    // impact dust
    puffs.forEach((s) => { s.visible = false; }); let pi = 0; const dust = (t0, x, y, z, sp = 4, n = 7, col = '#ffeeda') => { const d = t - t0; if (d < 0 || d > 0.55 || t0 < sh.t0 - 0.02) return; for (let i = 0; i < n && pi < puffs.length; i++) { const s = puffs[pi++], a = i / n * PI * 2 + t0, r = sp * easeOut(d / 0.55); s.visible = true; s.position.set(x + Math.cos(a) * r, y + 0.4 + 0.7 * d * (1 + hash(i)), z + Math.abs(Math.sin(a)) * r * 0.7 + 0.5); s.scale.setScalar(0.9 + 1.8 * d / 0.55); s.material.opacity = 0.65 * (1 - d / 0.55); s.material.rotation = i + d; s.material.color.set(col); } };
    const L = lift(t);
    dust(9.0, 0, 0.4, 3, 5); dust(13.95, 0, L + 5, 3, 4, 8, '#ffffff'); dust(16.1, 0, L + HH + 0.6, 3.4, 4); dust(16.72, 0, L + HH + 2, 3.4, 4, 8, '#ffffff'); dust(18.1, 6.6, 0.3, 1, 2.5, 6, '#ffffff'); dust(22.38, 0, 0.8, 3.6, 4.5); dust(38.38, -4, 2, 3, 2); dust(38.68, 4, 2, 3, 2); dust(38.92, 0, 1, 4, 4.5); dust(45.27, 0, L + HH + RISE, 1.5, 1.8, 6); dust(52.85, 0, L + HH, 3.6, 5); dust(53.1, 0, L + HH + H2, 3.6, 5); dust(55.35, 0, L + HH + H2 + 1, 3.6, 5); dust(47.35, -2, 3.4, 4, 1.5, 6); dust(48.1, 0, ST, 6, 4);
    if (wd(t, 27.67, 28.97)) for (let k = 0; k < 2; k++) { const u = ((t - 27.7) / 0.7 + k * 0.5) % 1, s = puffs[pi++]; s.visible = true; s.position.set(-0.75 + 0.9 * u, L + 2.5 + 0.5 * u, 1.3 + 1.3 * u); s.scale.setScalar(0.3 + 0.9 * u); s.material.opacity = 0.42 * Math.sin(PI * u); s.material.color.set('#f4f2ff'); }
    hearts.forEach((s, i) => { const on = wd(t, 32.63, 33.63) || wd(t, 50.2, 50.83) || t > 66.2, u = ((t * 0.8 + i * 0.137) % 1); s.visible = on && i < 5; s.position.set((i - 2) * 1.0 + 0.25 * Math.sin(t * 3 + i), L + 3.8 + 2.2 * u, t > 66 ? HD / 2 + 2.4 : 2.9); if (t > 66) s.position.x -= 0.4; s.scale.setScalar(0.55 * Math.sin(PI * u) + 0.05); });
    zs.forEach((s, i) => { const u = (t * 0.6 + i * 0.25) % 1; s.visible = wd(t, 62.17, 63.17) || wd(t, 65.17, 65.9); s.position.set(1.0 + 1.3 * u + 0.2 * Math.sin(u * 8), L + 3.2 + 1.7 * u, 2.9); s.scale.setScalar(0.3 + 0.5 * u); s.material.opacity = Math.sin(PI * u); });
    glints.forEach((s, i) => { const on = t > 66.0 || wd(t, 55.4, 56.9) || wd(t, 40.95, 41.1), u = (t * 1.1 + hash(i * 3)) % 1, n = Math.floor(t * 1.1 + hash(i * 3)); s.visible = on; s.position.set(-5.2 + 10.4 * hash(i * 7 + n), L + 0.5 + 12 * hash(i * 5 + n * 3), HD / 2 + 1.2); s.scale.setScalar(1.3 * Math.sin(PI * u)); s.material.rotation = u; });
    drops.forEach((m, i) => { m.visible = wd(t, 4.3, 5.83) || wd(t, 43.33, 44.17) && false; const u = (t * 1.6 + hash(i * 3)) % 1; m.position.set(-2.8 + 5.6 * hash(i * 5), L + HH - 0.4 - 4.6 * u * u, 2.0 + 0.9 * hash(i * 7)); });
    F.rA.position.set(0, (t < 40 ? 0.9 : ST) + 1.75, HD / 2 + (t < 40 ? 0.7 : 1.15)); arcRing(F.rA, 2.15, wd(t, 22.85, 23.63) ? ramp(22.95, 23.2, t) : wd(t, 57.3, 58.1) ? ramp(57.35, 57.6, t) : 0); const pu = 1 + 0.05 * Math.sin(t * 14); F.rA.scale.setScalar(pu);
    F.rB.position.set(HW / 2 + 0.45, 0.9 + 1.9, -0.9); F.rB.rotation.y = PI / 2; arcRing(F.rB, 1.65, wd(t, 24.63, 26) ? ramp(24.85, 25.1, t) : 0); F.rB.scale.setScalar(pu); void C;
  };
}

// ---------------------------------------------------------------- one frame
function renderAt(t) {
  let sh = shotAtT(t);
  const d = Q.get('dbgcam'); if (d) { const [a, b, c, e, f, g, h] = d.split(',').map(Number); sh = { ...sh, pos: v3(a, b, c), look: v3(e, f, g), fov: h || 46 }; }
  const { L } = houseAt(t), en = envAt(t), E = ENVS[en]; applyEnv(ctx, E);
  // the alley
  const A = W.A; A.snow.position.y = snowY(t); A.snow.visible = snowY(t) > -2; A.snow.material.color.set(en === 'spring' ? '#dcd4cc' : '#fff8f0'); A.snowBits.forEach((s) => { s.visible = wd(t, 11.33, 42.9); }); A.water.visible = waterY(t) > -0.28; A.water.position.y = waterY(t); A.waterN.offset.set(t * 0.12, t * 0.07);
  A.floorM.roughness = en === 'rain' ? 0.28 : 0.75; A.floorM.color.set(en === 'rain' ? '#c8b098' : '#f3dfc6'); A.weeds.visible = !(snowY(t) > -0.3);
  const dark = en === 'night' || en === 'eve'; A.bulbM.color.set(dark ? '#ffd890' : '#f0c078').multiplyScalar(dark ? 2.2 : 1); A.winM.emissiveIntensity = dark ? 1.5 : en === 'dusk' ? 1.1 : 0.6;
  W.H.fairyM.color.set('#ffdf90').multiplyScalar(en === 'eve' ? 2.4 : 1);
  W.lampA.intensity = en === 'eve' ? 60 : dark ? 140 : en === 'dusk' ? 90 : en === 'rain' ? 40 : 0; W.lampB.intensity = en === 'eve' ? 80 : dark ? 100 : 0;
  // inside the house: warm in the cut-aways, a glow through the window at night
  const cut = isCut(t) || t < 21.97; W.inA.position.set(0, L + 3.6, isCut(t) || t < 21.97 ? 5.5 : 1); W.inA.intensity = en === 'eve' ? (isCut(t) ? 4 : 12) : en === 'night' ? 7 : cut ? 9 : 4;
  W.inB.position.set(0, L + HH + 3.2, isCut(t) ? 4.5 : 1.4); W.inB.intensity = t > 53 ? (en === 'eve' ? 4 : 5) : 0;
  W.rim.intensity = dark ? 0.35 : 0.6;
  // the cats
  const collar = t >= 40.85; W.luna.root.visible = W.lunaC.root.visible = false; const lp = lunaAt(t);
  const put = (c, o, s) => { c.root.visible = !!o; if (!o) return; const par = o.in ? W.H.G : W.scene; if (c.root.parent !== par) par.add(c.root); c.root.scale.setScalar(s * (o.s || 1)); c.root.position.set(o.x, o.y, o.z); c.root.rotation.set(o.rx || 0, o.ry || 0, 0, 'YXZ'); c.pose({ t, ...o.pose }); };
  put(collar ? W.lunaC : W.luna, lp, 8); W.kits.forEach((c, i) => put(c, kittenAt(i, t), 3.6));
  dogAt(t); truckAt(t);
  W.mouse.visible = t >= 63.95 && t < 68.4; { const k = t < 64.9 ? easeOut(ramp(64.05, 64.5, t)) : 1; W.mouse.position.set(lerp(5.2, 3.0, k), ST + (t < 64.5 ? 0.12 * Math.abs(Math.sin(t * 18)) : 0), HD / 2 + 2.95); W.mouse.rotation.y = t < 64.5 ? -PI / 2 : 0.25; W.mouse.userData.head.rotation.set(0.1 * Math.sin(t * 7), 0.35 * Math.sin(t * 3), 0); }
  W.H.milkTop.position.y = 0.42;
  W.F.set(t, sh);
  // speed and focus lines, single impact frames, colour vs mono
  let fx = {}; const F60 = 1 / 60, hit = (t0) => t >= t0 - 1e-4 && t < t0 + F60 - 1e-4;
  if (wd(t, 20.83, 21.97)) fx = { focus: 0.5 * (1 - ramp(21.2, 21.5, t)), cx: 0.45, cy: 0.45 }; if (wd(t, 36.97, 37.4)) fx = { focus: 0.45, cx: 0.5, cy: 0.42 }; if (wd(t, 41.1, 41.6)) fx = { streak: 0.55, angle: 0 }; if (wd(t, 45.0, 45.25)) fx = { streak: 0.5, angle: PI / 2 };
  if (hit(20.85)) fx = { impact: 1, cx: 0.45, cy: 0.45 }; if (hit(36.4)) fx = { impact: 2, cx: 0.5, cy: 0.4 };
  W.fx.set(t, fx);
  W.cm.set(wd(t, 20.87, 21.45) ? { mono: 1, contrast: 1.15, only: [W.luna.root] } : {});
  K.resetImpactPostUniforms(W.ip); { const sw = (t0, p, s = 0.3) => { const u = (t - t0) / 0.5; if (u >= 0 && u < 1 && sh.t0 <= t0 + 0.02) { W.ip.uniforms.uShockwaveProgress.value = u; W.ip.uniforms.uShockwaveStrength.value = s * (1 - u); K.setImpactTargetWorldPos(W.ip, p, ctx.camera); } }; sw(9.0, v3(0, 1, 3), 0.15); sw(16.72, v3(0, 7, 3), 0.15); sw(22.4, v3(0, 3, 3), 0.15); sw(53.1, v3(0, 10, 3), 0.2); sw(55.35, v3(0, 13, 3), 0.2); }
  const bump = [9.0, 16.1, 22.4, 38.92, 52.85, 53.1, 55.35].reduce((a, x) => (t >= x && t < x + 0.25 ? Math.max(a, 0.45 * (1 - (t - x) / 0.25)) : a), 0);
  frame(ctx, t, sh, { steady: true, shake: Math.max(bump, sh.shake), shadowSpan: 28 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage('ep985', { look: 'pro' }); const { scene, camera } = ctx; W.scene = scene; camera.near = 0.1; camera.far = 6000; camera.updateProjectionMatrix(); ctx.renderer.localClippingEnabled = true;
  { const st = document.createElement('style'); st.textContent = '#cap .yellow{color:#ffd21e}#cap .pink{color:#ff6fcf}#cap .green{color:#5fe05a}#cap .red{color:#ff4a3a}#cap .blue{color:#4ab4ff}'; document.head.appendChild(st); }
  Object.assign(ctx.cap.style, { fontSize: '80px', top: '1260px', webkitTextStroke: '15px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' }); ctx.capFade = false;
  await Promise.all([loadTex(), loadCat(), loadPF(['garbage-truck-a7ffbf', 'wall-lantern-abf2b1', 'potted-autumn-mums-08db8c', 'flower-planter-500ed2'])]);
  W.A = alley(scene); W.H = house(scene); const H = W.H;
  // the paint wipe: every crate panel twice (painted left of the plane, raw wood right of it)
  W.cpA = new THREE.Plane(v3(-1, 0, 0), 1e6); W.cpB = new THREE.Plane(v3(1, 0, 0), -1e6); H.painted.clippingPlanes = [W.cpA]; H.rawM.clippingPlanes = [W.cpB]; W.raw = H.crateM.map((m) => { const c = new THREE.Mesh(m.geometry, H.rawM); c.castShadow = c.receiveShadow = true; m.add(c); return c; });
  W.brush = new THREE.Group(); { const r = cyl(0.45, 0.45, 2.4, std('#5fd0cc', { roughness: 0.5 }), 0, 0, 0, W.brush); r.rotation.z = 0; const h = cyl(0.1, 0.1, 2.6, std('#d8452e'), 0, -2.2, 0.5, W.brush); void h; } H.G.add(W.brush);
  // the round window's glowing pane (the kitten looks out before it's fitted)
  W.pane = new THREE.Mesh(new THREE.CircleGeometry(1.06, 40), new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb040', emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.55 })); W.pane.position.set(0, 2.5, HD / 2 + 0.5); H.front2.add(W.pane); for (const r of [0, PI / 2]) { const b = box(2.1, 0.14, 0.1, std('#fff3de'), 0, 0, 0.04, W.pane); b.rotation.z = r; }
  // heaps of snow where the roof's slid off
  W.heaps = new THREE.Group(); scene.add(W.heaps); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 14), H.snowM); m.scale.set(1.1, 0.5, 1.1); m.position.set(s * (5.4 + 0.5 * hash(i + s)), 0.1, -2 + i * 1.5); m.castShadow = m.receiveShadow = true; W.heaps.add(m); }
  // dressing: the lantern, pots of flowers
  W.lantern = pf('wall-lantern-abf2b1', { x: -5.8, y: 13, z: WALLZ, s: 1.6, parent: scene });
  for (const [id, x, z, s, ry] of [['potted-autumn-mums-08db8c', -5.6, -1.6, 1.0, 0.3], ['potted-autumn-mums-08db8c', -6.9, 0.5, 0.8, 1.4], ['flower-planter-500ed2', 7.4, 0.8, 0.8, 0], ['potted-autumn-mums-08db8c', -12, 3.6, 1.0, 2]]) pf(id, { x, z, s, ry, parent: scene });
  // lights (their number never changes)
  const pl = (c, x, y, z, d) => { const l = new THREE.PointLight(c, 0, d, 1.7); l.position.set(x, y, z); scene.add(l); return l; };
  W.lampA = pl('#ffbe78', -5.6, 13, 1.2, 40); W.lampB = pl('#ffc888', 5, 12, 13, 45); W.inA = pl('#ffb868', 0, 5, 2, 16); W.inB = pl('#ffb868', 0, 9, 1.4, 12); W.beacon = pl('#ff9a2a', 0, 16, 14, 40);
  W.rim = new THREE.DirectionalLight('#ffd0a0', 0.6); W.rim.position.set(-30, 25, 12); scene.add(W.rim);
  // the cast
  W.luna = makeCat({ coat: 'ginger' }); W.lunaC = makeCat({ coat: 'ginger', collar: '#d8242a' }); W.kits = ['grey', 'black', 'brown', 'cream', 'ginger'].map((c) => makeCat({ coat: c, shells: 9 })); for (const c of [W.luna, W.lunaC, ...W.kits]) scene.add(c.root);
  { const g = await new GLTFLoader().loadAsync('/web/assets/models/sf985/labrador.glb'); W.dog = new THREE.Group(); g.scene.scale.setScalar(2.5); W.dog.add(g.scene); scene.add(W.dog); W.dogB = {}; g.scene.traverse((o) => { if (o.isBone || !o.isMesh) W.dogB[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.material.color.multiply(new THREE.Color('#f4d8b8')); } }); W.dogMx = new THREE.AnimationMixer(g.scene); W.dogMx.clipAction(g.animations[0]).play(); }
  W.truck = new THREE.Group(); { const g = pf('garbage-truck-a7ffbf', {}); g.scale.setScalar(4); W.truck.add(g); scene.add(W.truck); g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); const ca = o.geometry.attributes.color; if (ca) { o.geometry = o.geometry.clone(); const A = o.geometry.attributes.color.clone(); o.geometry.setAttribute('color', A); for (let i = 0; i < A.count; i++) { const r = A.getX(i), gg = A.getY(i), bb = A.getZ(i), mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb); if (mx - mn < 0.14 && mx > 0.09) { const l = 0.45 + 0.8 * Math.min(0.6, mx); A.setXYZ(i, 0.09 * l, 0.5 * l, 0.22 * l); } } } } }); }
  W.mouse = mouse(); W.mouse.scale.setScalar(0.95); scene.add(W.mouse);
  // the truck's hazard-striped arms: a beam and two claws that move with the house
  const hz = std('#ffffff', { roughness: 0.5, map: canvasTex(64, 64, (c) => { c.fillStyle = '#f2b81e'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#1c1a18'; c.beginPath(); c.moveTo(0, 0); c.lineTo(32, 0); c.lineTo(64, 32); c.lineTo(64, 64); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 32); c.lineTo(32, 64); c.lineTo(0, 64); c.closePath(); c.fill(); }) }), st = std('#aab2ba', { metalness: 0.8, roughness: 0.35 });
  W.arms = new THREE.Group(); H.G.add(W.arms); box(13, 1.1, 1.1, hz, 0, 10.2, 0.6, W.arms, { tile: 1.6 }); cyl(0.5, 0.5, 20, st, 0, 20, 0.6, W.arms); W.claws = [-1, 1].map((s) => { const g = new THREE.Group(); W.arms.add(g); box(0.7, 7.6, 0.8, st, 0.4 * s, 6.4, 0.6, g); box(0.5, 0.9, 2.6, hz, 0.4 * s, 2.9, 0.6, g, { tile: 1.2 }); box(1.3, 0.7, 1.6, st, -0.6 * s, 2.9, 0.6, g); return g; });
  // the blanket lies over the sleepers' backs
  { const p = H.blG.attributes.position; for (let i = 0; i < p.count; i++) { const x = H.blBase[i * 3], z = H.blBase[i * 3 + 2]; const v = z / 2.6 + 0.5, top = 0.82 + 0.12 * Math.exp(-((x - 0.2) ** 2) / 1.2), a = v * PI / 2; p.setXYZ(i, x, 0.5 + (top - 0.5) * Math.cos(a) + 0.03 * Math.sin(x * 5), 1.75 + 0.6 * Math.sin(a) + 0.06 * Math.sin(x * 4 + 1) * v); } H.blG.computeVertexNormals(); }
  installFX(scene); W.fx = installActionFX(ctx); W.cm = installColorMono(ctx); W.ip = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.ip);
  window.__ep985 = { W, THREE, ctx };
  return expose(ctx, renderAt, 56.4, {});
}
