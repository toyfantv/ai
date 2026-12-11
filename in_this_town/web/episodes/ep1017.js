// ep1017: a beat-for-beat remake of YouTube Short 8AzHya92uTQ (fiddydinky, "Living Next To A Highway Will Make You Rich!", 25.02 s,
// 9:16) on its ORIGINAL audio, unchanged. A bald man in a grey tee lives in a log cabin beside a four-lane highway:
// 0 he rides a rocking horse, arms up, cars roar past | 3.4 a poop lands on his head | 3.8 he topples over | 4.52 he stands with a
// football by a goal | 5.4 the road | 5.75 over his shoulder | 6.25 he kicks the ball onto the road | 7.75 a teal hatchback flattens
// it | 8.45 his angry face | 9.45 he wheels a suitcase out of the front door | 11.2 a FOR SALE $7 sign pops up | 12.15 angry again |
// 12.8 "but instead" | 13.2 he walks off | 13.8 a billboard drops into the verge: Ohio | 14.3 he rolls white paint over it and
// paints Texas | 16.1 he hops down, it reads Texas | 17.45 he rubs his hands (the troll face) | 18.65 a driver's view past the sign |
// 19.5 the pile-up (one impact frame) | 20.75 the sign says $9,999,999, he jumps for joy | 22.55 a government agent, cubes of
// cash drop beside him. Set and props: engine/hwy1017.js (Polyfork models, LICENCE_ep1017.md). Every state is a pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)  ?lineup=a,b,c (avatars side by side)
import * as THREE from 'three';
import { clamp, lerp, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { rs, reach, measure, legs } from '../engine/rig953.js';
import * as C from '../engine/hwy1017.js';
const { PI, H, ROAD, CATY, BB } = C;

const Q = new URLSearchParams(location.search), q0 = (k, d) => +(Q.get(k) ?? d);
let ctx, S = 1; const W = {};
const k01 = (t, a, b) => clamp((t - a) / (b - a)), ez = (t, a, b) => easeInOut(k01(t, a, b));
const M = (x, y, z) => v3(x, y, z).multiplyScalar(S);
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// ---- the beats (seconds; the word times are in build/ep1017/timeline.json)
const TB = { poop: 3.42, fall: 3.8, cB: 4.52, cRoad: 5.4, cShoulder: 5.75, cKick: 6.0, kick: 6.25, squash: 7.75, cAngry: 8.45, cDoor: 9.45, sign1: 11.2,
  cAngry2: 12.15, cInstead: 12.8, cWalk: 13.2, cBoard: 13.72, land: 14.02, cPaint: 14.35, paint0: 14.5, paint1: 15.95, hop: 16.1, cTroll: 17.45, cPov: 18.65,
  cPile: 19.5, crash: 19.95, crash2: 20.35, cRich: 20.75, cAgent: 22.55, end: 25.02 };
const CASH_T = [23.0, 23.56, 23.96, 24.3, 24.62];

// ---- places (metres)
const HP = { x: 1.6, z: 2.4 }, SP = { x: 9, z: 0.9 }, DOOR = { x: 0.2, z: 6.2 }, YARD = { x: 0.7, z: 4.4 }, BPX = 34, BPZ = -0.6, AP = { x: -14, z: 6.5 };

// ---- light: a warm late-afternoon sun behind the camera (from the road side), warm bounce, a warm rim from behind
const ENV = { ...DAY, ...P({ top: '#6fa6dc', horizon: '#ffdcb4', haze: '#f2d6b4', sunColor: '#ffc690', hemiSky: '#ffe6c8', hemiGround: '#8a6a3c' }),
  sunDir: v3(-0.45, 0.55, -0.7), sunI: q0('sun', 2.7), sunDisc: 0, hemiI: q0('hem', 0.85), amb: 0.12, envI: 0.35, exposure: q0('ex', 1.0), bloom: 0, vig: 0,
  saturation: q0('sat', 1.12), contrast: 1.05, clarity: 0.3, bounce: 0.3, fogNear: 140, fogFar: 900, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- characters
const AV = { hero: Q.get('hero') || 'farm_city_man', agent: Q.get('agentav') || 'farm_bacon_dad_suit' };
function makeChar(id, bald = false) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: 1 }); c.q = 1; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  if (bald) c.root.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => /acc_.*(hair|Hair)/.test(m.name || '') || /hair/i.test(o.name || ''))) o.visible = false; });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  c.R = c.sx[0] < 0 ? 0 : 1; c.L = 1 - c.R;
  c.root.visible = false; return c;
}
const _bc = new THREE.Vector3();
function soleY(c) { c.root.updateMatrixWorld(true); let lo = 1e9; c.legs.forEach((l) => l.traverse((m) => { if (!m.isMesh || !m.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); })); return lo; }
function plant(c, floor = 0) { const d = soleY(c) - floor; c.root.position.y -= d; c.root.updateMatrixWorld(true); }
function at(c, p, yaw) { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.yaw = yaw; c.root.updateMatrixWorld(true); }
const loc = (c, x, y, z) => c.root.localToWorld(v3(x, y, z));
const neckP = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()); };
const NOBLINK = ['trolle', 'Payday', 'fury', 'bigbusiness', 'cool', 'Awesome'];
function face(c, nm, t, ph = 0.3) { c.setFace(nm, { blink: NOBLINK.includes(nm) ? false : blinkAt(t, ph) }); }
// a hand to a point in his own frame (x to his side, y up from the neck, z forward)
function hand(c, s, x, y, z, pole) { const n = neckP(c); reach(c, s, n.clone().add(loc(c, c.sx[s] * x * S, y * S, z * S).sub(c.root.position)), pole || v3(c.sx[s] * 0.6, -1, 0)); }
function armsUp(c, t, k = 1) { for (const s of [0, 1]) hand(c, s, lerp(0.62, 0.78, k), lerp(-0.74, 0.72 + 0.05 * Math.sin(t * 9 + s * 2), k), 0.05, v3(c.sx[s] * 0.8, 0, -0.5)); }
function armsDown(c, t) { for (const s of [0, 1]) hand(c, s, 0.4, -0.85, 0.02 + 0.01 * Math.sin(t * 2 + s), v3(c.sx[s] * 0.5, -1, 0)); }
// astride the rocking horse: thighs forward and apart, shins down
function straddle(c) {
  for (const i of [0, 1]) { c.legs[i].rotation.x = -q0('lx', 0.55); c.legs[i].rotation.z = (c.sx[i]) * q0('lz', 0.42); c.knee[i].rotation.x = q0('kx', 0.7); }
  c.hips.position.y = W.horseHip; c.root.updateMatrixWorld(true);
}
function walkTo(c, A, B, t, t0, t1, { stride = 0.7, gait = 0.55 } = {}) {
  const u = k01(t, t0, t1), e = easeInOut(u), p = A.clone().lerp(B, e), d = A.distanceTo(B) * e;
  at(c, p, yawTo(A, B)); legs(c, d / (stride * S) * PI, u > 0 && u < 1 ? gait : 0, 0); plant(c, 0);
  const sw = Math.sin(d / (stride * S) * PI) * (u > 0 && u < 1 ? gait : 0); for (const s of [0, 1]) { c.arms[s].rotation.x = (s ? 1 : -1) * sw * 0.8; c.elbow[s].rotation.x = -0.35; }
  return u;
}

// ---- the hero over time
function heroAt(t) {
  const h = W.hero, pv = W.piv; pv.position.set(0, 0, 0); pv.rotation.set(0, 0, 0); h.poop.visible = t >= TB.poop - 0.3 && t < TB.cB; h.roller.visible = false; h.case.visible = false;
  const horseYaw = PI / 2;
  if (t < TB.cB) {   // on the rocking horse, arms up; the poop lands; he tips over
    const rock = 0.11 * Math.sin(t * 5.2) * (1 - k01(t, TB.fall - 0.1, TB.fall));
    W.horse.visible = true; W.horse.position.copy(M(HP.x, 0, HP.z)); W.horse.rotation.set(0, horseYaw, 0); W.horse.rotateX(rock);
    at(h, M(HP.x, 0, HP.z), horseYaw); straddle(h); h.root.rotateX(rock);
    // the seat: the saddle top under his pelvis (his root rides on the horse's rock)
    h.root.position.add(v3(0, 0, -0.05 * S).applyAxisAngle(v3(0, 1, 0), horseYaw)); h.root.updateMatrixWorld(true);
    if (t < TB.poop + 0.05) { armsUp(h, t); face(h, 'Awesome', t); }
    else { const k = ez(t, TB.poop + 0.05, TB.poop + 0.3); armsUp(h, t, 1 - 0.4 * k); face(h, 'shocked', t, 0.4); h.neck.rotation.x = 0.15 * k; }
    if (t >= TB.fall) {   // the horse and he roll over to his left, about the rocker's outer edge
      const f = easeOut(k01(t, TB.fall, TB.fall + 0.42)), bounce = 0.06 * Math.sin(k01(t, TB.fall + 0.42, TB.fall + 0.7) * PI) * (t < TB.fall + 0.7 ? 1 : 0);
      const ang = (PI / 2 - 0.12) * f - bounce, pz = M(HP.x, 0, HP.z + 0.28);
      pv.position.copy(pz); pv.rotation.x = ang; pv.updateMatrixWorld(true);
      W.horse.position.sub(pz); h.root.position.sub(pz); h.root.updateMatrixWorld(true);
      face(h, t < TB.fall + 0.45 ? 'scared' : 'dizzy', t, 0.3);
    }
    // the poop: falls onto his head, then rides it
    const hd = h.head.getWorldPosition(v3()).add(M(0, 0.24, 0));
    if (t < TB.poop) { const u = k01(t, TB.poop - 0.3, TB.poop); h.poop.position.copy(hd).add(M(0.0, 3.5 * (1 - u * u), 0)); h.poop.rotation.set(0, t * 3, 0); }
    else { h.poop.position.set(0, 0, 0); }
    if (t >= TB.poop) { h.head.add(h.poop); h.poop.position.set(0, W.headTop, 0); h.poop.rotation.set(0, 0.4, 0); h.poop.scale.setScalar(1 / (h.head.getWorldScale(v3()).x || 1) * S); }
    else { W.scene.add(h.poop); h.poop.scale.setScalar(S); }
    return;
  }
  W.scene.add(h.poop); h.poop.visible = false;
  if (t < TB.cDoor) {   // the football: he stands, kicks it onto the road; then glares
    const P0 = M(SP.x, 0, SP.z), yaw = PI;
    if (t < TB.kick - 0.2) { at(h, P0, yaw); plant(h, 0); armsDown(h, t); face(h, t < TB.cRoad ? 'smug' : 'focused', t, 0.2); if (t >= TB.cShoulder) h.neck.rotation.y = 0.1; return; }
    if (t < TB.cAngry) {
      const k = ez(t, TB.kick - 0.2, TB.kick), sw = t < TB.kick ? -0.6 * k : lerp(-0.6, 1.1, ez(t, TB.kick, TB.kick + 0.12)) * (1 - ez(t, TB.kick + 0.3, TB.kick + 0.7)) + (t > TB.kick + 0.7 ? 0 : 0);
      at(h, P0.clone().add(M(0, 0, -0.25 * ez(t, TB.kick - 0.3, TB.kick + 0.1))), yaw); plant(h, 0);
      h.legs[h.R].rotation.x = -sw; h.knee[h.R].rotation.x = Math.max(0, -sw) * 1.1 + 0.15; h.legs[h.L].rotation.x = 0.08; plant(h, 0);
      for (const s of [0, 1]) hand(h, s, 0.72, -0.6, s === h.R ? -0.2 : 0.25, v3(h.sx[s] * 0.8, -1, 0)); h.torso.rotation.x = -0.08 * sw;
      face(h, t < TB.squash ? 'focused' : 'shocked', t, 0.3); h.neck.rotation.x = t > TB.kick + 0.4 ? -0.05 : 0.12; return;
    }
    at(h, M(SP.x, 0, SP.z - 0.25), yaw); plant(h, 0); for (const s of [0, 1]) hand(h, s, 0.6, -0.7, 0.08, v3(h.sx[s] * 0.6, -1, 0)); h.torso.rotation.x = 0.05; face(h, 'fury', t); return;
  }
  if (t < TB.cWalk) {   // the suitcase out of the door; the sign; angry; "but instead"
    const A = M(DOOR.x, 0, DOOR.z), B = M(YARD.x, 0, YARD.z);
    if (t < 10.45) { walkTo(h, A, B, t, TB.cDoor, 10.45, { stride: 0.55, gait: 0.45 }); h.root.rotation.y = PI; }
    else { at(h, B, PI); plant(h, 0); }
    h.case.visible = t < 10.6 || true; const grip = t < 10.45;
    let cp; if (grip) { h.root.updateMatrixWorld(true); cp = h.root.localToWorld(v3(h.sx[h.R] * 0.62 * S, 0, -0.05 * S)); cp.y = 0; } else cp = B.clone().add(M(-0.55, 0, 0.3));
    h.case.position.copy(cp); h.case.rotation.set(0, grip ? h.root.rotation.y + PI / 2 : PI, 0);
    if (grip) { reach(h, h.R, cp.clone().add(v3(0, W.caseH * 1.02, 0)), v3(h.sx[h.R], -0.3, 0)); hand(h, h.L, 0.63, -0.74, 0.05); }
    else if (t < TB.cInstead) { // hands at his sides, then fists, angry
      armsDown(h, t); h.torso.rotation.x = 0.04;
    } else {   // "instead": a shrug, then a scheming look
      const k = ez(t, TB.cInstead, TB.cInstead + 0.2); for (const s of [0, 1]) hand(h, s, lerp(0.63, 0.75, k), lerp(-0.74, -0.38, k), lerp(0.02, 0.28, k), v3(h.sx[s], -1, 0)); h.neck.rotation.z = 0.12 * k;
    }
    face(h, t < TB.sign1 ? 'sad' : t < TB.cInstead ? 'fury' : 'smirk', t, 0.5); return;
  }
  const B0 = M(BPX - 12, 0, BPZ + 4.5), B1 = M(BPX - 4.5, 0, BPZ + 2.0);
  if (t < TB.cPaint) { walkTo(h, B0, B1, t, TB.cWalk, 14.25, { stride: 0.75, gait: 0.55 }); face(h, 'smug', t, 0.2); return; }
  if (t < TB.hop) {   // on the catwalk, rolling paint along the board
    const k = k01(t, TB.paint0, TB.paint1), zz = lerp(-BB.w / 2 + 0.8, BB.w / 2 - 0.6, k < 0.5 ? k * 2 : (k - 0.5) * 2);
    const zback = k >= 0.5 && k < 0.53 ? lerp(BB.w / 2 - 0.6, -BB.w / 2 + 0.8, (k - 0.5) / 0.03) : zz;
    W.paintZ = zback; const p = M(BPX - 0.62, 0, BPZ + zback); at(h, p, PI / 2); legs(h, zback / 0.35 * PI * 0.25, 0.25, 0); plant(h, CATY * S);
    h.roller.visible = true;
    const up = 0.5 + 0.5 * Math.sin(t * 9), tip = M(BPX - 0.2, BB.y0 + BB.h * lerp(0.2, 0.82, up), BPZ + zback + 0.25);
    reach(h, h.R, tip.clone().add(M(-0.25, -0.35, 0)), v3(0, -1, 0)); reach(h, h.L, tip.clone().add(M(-0.3, -0.9, -0.05)), v3(0, -1, 0));
    h.roller.position.copy(tip); h.roller.rotation.set(0, 0, 0);
    face(h, 'focused', t, 0.4); return;
  }
  if (t < TB.cTroll) {   // hops down, lands, admires it
    const A = M(BPX - 0.62, CATY, BPZ + BB.w / 2 - 0.6), Bp = M(BPX - 2.2, 0, BPZ + 2.6), u = k01(t, TB.hop, TB.hop + 0.38);
    const p = A.clone().lerp(Bp, u); p.y = lerp(A.y, 0, u * u) + Math.sin(u * PI) * 0.5 * S;
    at(h, p, lerp(PI / 2, PI * 0.5 + 0.9, ez(t, TB.hop + 0.3, TB.hop + 0.8)));
    if (u >= 1) { plant(h, 0); const land = 1 - ez(t, TB.hop + 0.38, TB.hop + 0.62); legs(h, 0, 0, 0.35 * land); plant(h, 0); } else { legs(h, 0.5, 0.4, 0.2); }
    if (u < 1) armsUp(h, t, 0.6); else { for (const s of [0, 1]) hand(h, s, 0.66, -0.6, 0.2, v3(h.sx[s], -1, 0)); h.neck.rotation.x = -0.25; }
    face(h, u < 1 ? 'happy' : 'smug', t, 0.3); return;
  }
  if (t < TB.cPov) {   // rubbing his hands: the troll face
    at(h, M(BPX - 2.2, 0, BPZ + 2.6), PI * 0.5 + 0.9); plant(h, 0);
    const r = 0.025 * Math.sin(t * 16); hand(h, h.R, 0.08 + r, -0.22, 0.42, v3(h.sx[h.R], -1, 0)); hand(h, h.L, 0.08 - r, -0.18, 0.43, v3(h.sx[h.L], -1, 0));
    h.torso.rotation.x = 0.06; h.neck.rotation.x = 0.06; face(h, 'trolle', t); return;
  }
  if (t < TB.cRich) { h.root.visible = false; return; }
  if (t < TB.cAgent) {   // jumping for joy by the sign
    const ph = k01(t, TB.cRich + 0.15, TB.cAgent), j = Math.abs(Math.sin(ph * PI * 4.2)) * (t > TB.cRich + 0.15 ? 1 : 0);
    at(h, M(YARD.x, 0, YARD.z), PI); legs(h, 0, 0, 0.15 * (1 - j)); plant(h, 0); h.root.position.y += j * 0.38 * S;
    armsUp(h, t * 1.4, 0.6 + 0.4 * j); face(h, 'Payday', t); return;
  }
  h.root.visible = false;
}

function agentAt(t) {
  const g = W.agent; if (t < TB.cAgent) { g.root.visible = false; return; }
  at(g, M(AP.x, 0, AP.z), PI); plant(g, 0);
  const nod = t > 24.55 ? 0.18 * ez(t, 24.55, 24.8) : 0;
  g.neck.rotation.x = nod; let lk = 0; for (let i = 0; i < CASH_T.length; i++) if (t > CASH_T[i] - 0.25) lk = i;
  g.neck.rotation.y = lerp(0.35, -0.35, lk / 4) * 0.6;
  face(g, t < 24.4 ? 'bigbusiness' : 'cool', t, 0.6);
}

// ---- cars: each a lane, a speed and a time it reaches a point; a pure function of t
// lane z, direction (+1 drives +x), the time it passes x0
const CARS = [
  { id: 'model-of-a-gt3-32b70d', lane: 0, dir: 1, x0: HP.x, t0: 2.15, v: 26 },
  { id: 'crew-minivan-2ed5f1', lane: 1, dir: 1, x0: HP.x, t0: 3.25, v: 19 },
  { id: 'town-car-56eeb6', lane: 2, dir: -1, x0: HP.x, t0: 1.0, v: 22 },
  { id: 'city-taxi-eefa91', lane: 3, dir: -1, x0: HP.x, t0: 3.9, v: 20 },
  { id: 'boxy-sedan-70s-7d55f7', lane: 2, dir: -1, x0: SP.x, t0: 5.55, v: 22 },
  { id: 'hatchback-80s-e95554', lane: 0, dir: 1, x0: SP.x - 0.2, t0: TB.squash, v: 14, tag: 'squash' },
  { id: 'family-minivan-924de0', lane: 3, dir: -1, x0: SP.x, t0: 8.9, v: 21 },
  { id: 'city-taxi-eefa91', lane: 1, dir: 1, x0: YARD.x, t0: 10.6, v: 22 },
  { id: 'town-car-56eeb6', lane: 2, dir: -1, x0: YARD.x, t0: 11.7, v: 20 },
  { id: 'family-crossover-suv-42027f', lane: 0, dir: 1, x0: BPX, t0: 13.2, v: 22 },
  { id: 'boxy-sedan-70s-7d55f7', lane: 3, dir: -1, x0: BPX, t0: 16.7, v: 21 },
  { id: 'family-minivan-924de0', lane: 1, dir: 1, x0: BPX, t0: 17.2, v: 20 },
];
// the pile-up past the sign (lanes 0 and 1): stopped cars, braking cars, the rear-end
const PX = BPX + 34;
function pileAt(t) {
  const P = W.pile; P.forEach((c) => { c.visible = false; });
  if (t < TB.cPov - 0.01) return;
  const put = (i, x, lane, yaw = 0, y = 0, roll = 0) => { const c = P[i]; c.visible = true; c.position.copy(M(x, y, ROAD.lanes[lane])); c.rotation.set(0, PI / 2 + yaw, 0); c.rotateZ(roll); };
  // braking: from v to 0 over d metres ending at time tb at x
  const brake = (x, v, tb, tt) => { const dt = Math.max(0, tb - tt), a = 8, tau = v / a; return dt < tau ? x - 0.5 * a * dt * dt : x - 0.5 * a * tau * tau - v * (dt - tau); };
  put(0, PX + 6, 0, 0.05);                                   // the first car, stopped (it braked at the sign)
  put(1, PX + 7.5, 1, -0.22);                                // a taxi skewed across its lane
  const crashX = PX + 6 - 4.9;
  // the SUV in front of the jeep: it stops just behind the first car at 19.7
  put(2, t < TB.crash ? brake(crashX, 16, 19.7, t) : crashX + 1.3 * easeOut(k01(t, TB.crash, TB.crash + 0.35)), 0, t < TB.crash ? 0 : 0.22 * easeOut(k01(t, TB.crash, TB.crash + 0.4)));
  // the jeep: no brakes till too late, rams the SUV at TB.crash, bounces back, its nose pitched up
  const jx = crashX - 4.0;
  if (t < TB.crash) put(3, jx - 17 * (TB.crash - t), 0, 0); else { const u = k01(t, TB.crash, TB.crash + 0.5); put(3, jx - 0.9 * easeOut(u), 0, -0.12 * easeOut(u), 0.25 * Math.sin(u * PI) * (u < 1 ? 1 : 0), 0); }
  // a sedan in lane 1 that bumps the skewed taxi at crash2
  const sx = PX + 7.5 - 5.0;
  if (t < TB.crash2) put(4, sx - 15 * (TB.crash2 - t), 1, 0); else put(4, sx - 0.6 * easeOut(k01(t, TB.crash2, TB.crash2 + 0.4)), 1, 0.1 * easeOut(k01(t, TB.crash2, TB.crash2 + 0.4)));
  put(5, PX + 13, 0, 0); put(6, PX + 14.5, 1, 0.08);
}
function carsAt(t) {
  for (const [i, c] of CARS.entries()) {
    const o = W.cars[i]; let x = c.x0 + c.dir * c.v * (t - c.t0); const z = ROAD.lanes[c.lane];
    o.visible = Math.abs(x - c.x0) < 160; o.position.copy(M(x, 0, z)); o.rotation.set(0, c.dir > 0 ? PI / 2 : -PI / 2, 0);
    // a little body bounce
    o.position.y += 0.012 * S * Math.sin(t * 17 + i);
  }
}

// ---- shards (car crash debris, dust) as in ep1008: ballistic pieces settling on the ground
function shardSys(n, geo, mat) { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; W.scene.add(im); return { im, list: [] }; }
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
function shardsAt(sys, t) {
  const g = 9.8 * S * 1.2; let n = 0;
  for (const p of sys.list) {
    const tau = t - p.t0; if (tau < 0 || (p.life && tau > p.life)) continue;
    const floor = p.sz * 0.25, a = 0.5 * g, b = p.v.y, c = p.p0.y - floor, th = (b + Math.sqrt(b * b + 4 * a * c)) / (2 * a);
    let x, y, z, rt;
    if (tau < th) { x = p.p0.x + p.v.x * tau; z = p.p0.z + p.v.z * tau; y = p.p0.y + p.v.y * tau - a * tau * tau; rt = tau; }
    else { const sl = 0.2 * (1 - Math.exp(-(tau - th) * 5)); x = p.p0.x + p.v.x * (th + sl); z = p.p0.z + p.v.z * (th + sl); y = floor; rt = th + sl * 0.5; }
    _e.set(p.r0.x + p.w.x * rt, p.r0.y + p.w.y * rt, p.r0.z + p.w.z * rt); _q.setFromEuler(_e);
    const sc = p.grow ? p.sz * (1 + p.grow * Math.min(tau, 1)) : p.sz;
    _m4.compose(_s.set(x, y, z), _q, v3(sc, sc * (p.sy || 1), sc)); sys.im.setMatrixAt(n, _m4); if (p.col) sys.im.setColorAt(n, p.col); n++;
  }
  sys.im.count = n; sys.im.instanceMatrix.needsUpdate = true; if (sys.im.instanceColor) sys.im.instanceColor.needsUpdate = true;
}
// dust puffs: soft spheres that drift out and shrink (opaque, no ghosting)
function puffsAt(sys, t) {
  let n = 0;
  for (const p of sys.list) { const tau = t - p.t0; if (tau < 0 || tau > p.life) continue; const u = tau / p.life, e = 1 - Math.pow(1 - u, 3);
    const s = p.sz * (0.4 + 1.2 * e) * (1 - u * u);
    _m4.compose(_s.set(p.p0.x + p.v.x * e, p.p0.y + p.v.y * e, p.p0.z + p.v.z * e), _q.identity(), v3(s, s * 0.8, s)); sys.im.setMatrixAt(n++, _m4); }
  sys.im.count = n; sys.im.instanceMatrix.needsUpdate = true;
}

// ---- the camera: keys (t, pos, look, fov) in metres, eased between keys; 'cut' holds; 'f' = a function of t
const KEYS = [
  [0.0, [HP.x + 4.6, 1.15, HP.z - 5.4], [HP.x, 1.1, HP.z + 0.6], 62], [1.45, [HP.x + 4.2, 1.25, HP.z - 3.4], [HP.x, 1.25, HP.z + 0.3], 60],
  [2.0, [HP.x + 4.8, 1.35, HP.z + 2.4], [HP.x, 1.25, HP.z - 0.6], 60], [3.3, [HP.x + 3.6, 1.35, HP.z + 2.6], [HP.x, 1.2, HP.z - 0.4], 60],
  [3.75, [HP.x + 2.8, 1.3, HP.z + 3.2], [HP.x, 0.9, HP.z + 0.3], 62], [TB.cB - 0.01, [HP.x + 2.6, 1.15, HP.z + 3.6], [HP.x, 0.5, HP.z + 0.9], 64],
  ['cut', TB.cB], [TB.cB, [SP.x + 1.0, 1.55, SP.z - 6.0], [SP.x, 1.0, SP.z + 1.0], 60], [TB.cRoad - 0.01, [SP.x + 0.9, 1.5, SP.z - 5.4], [SP.x, 1.0, SP.z + 1.0], 60],
  ['cut', TB.cRoad], [TB.cRoad, [SP.x + 2.0, 1.2, SP.z - 2.4], [SP.x - 6.0, 0.6, ROAD.lanes[1]], 58], [TB.cShoulder - 0.01, [SP.x + 1.8, 1.2, SP.z - 2.5], [SP.x - 6.0, 0.6, ROAD.lanes[1]], 58],
  ['cut', TB.cShoulder], [TB.cShoulder, [SP.x + 0.55, 1.75, SP.z + 1.3], [SP.x - 0.8, 1.0, ROAD.lanes[0]], 62],
  [TB.cKick + 0.05, [SP.x + 1.6, 1.6, SP.z + 3.0], [SP.x - 0.6, 0.7, ROAD.lanes[0] + 1], 64], [7.2, [SP.x + 1.9, 1.55, SP.z + 3.2], [SP.x - 0.6, 0.6, ROAD.lanes[0]], 64],
  [TB.cAngry - 0.01, [SP.x + 2.4, 1.5, SP.z + 3.0], [SP.x + 0.5, 0.6, ROAD.lanes[0]], 62],
  ['cut', TB.cAngry], [TB.cAngry, [SP.x - 0.1, 1.5, SP.z - 2.9], [SP.x, 1.25, SP.z], 50], [TB.cDoor - 0.01, [SP.x - 0.1, 1.5, SP.z - 2.7], [SP.x, 1.27, SP.z], 49],
  ['cut', TB.cDoor], [TB.cDoor, [YARD.x + 0.5, 1.55, YARD.z - 5.0], [DOOR.x, 1.05, DOOR.z - 0.2], 58], [TB.cAngry2 - 0.01, [YARD.x + 0.7, 1.5, YARD.z - 4.3], [YARD.x, 1.05, YARD.z + 0.4], 58],
  ['cut', TB.cAngry2], [TB.cAngry2, [YARD.x - 0.05, 1.55, YARD.z - 2.6], [YARD.x, 1.27, YARD.z], 50], [TB.cWalk - 0.01, [YARD.x - 0.05, 1.55, YARD.z - 2.4], [YARD.x, 1.27, YARD.z], 49],
  ['cut', TB.cWalk], [TB.cWalk, ['track', 4.2, 1.45, -2.4], 0, 60], [TB.cBoard - 0.01, ['track', 3.4, 1.4, -2.6], 0, 60],
  ['cut', TB.cBoard], [TB.cBoard, [BPX - 15, 2.6, BPZ + 5.5], [BPX, 4.2, BPZ], 60], [TB.cPaint - 0.01, [BPX - 14, 3.0, BPZ + 5.0], [BPX, 5.5, BPZ], 60],
  ['cut', TB.cPaint], [TB.cPaint, ['paint'], 0, 60], [TB.paint1, ['paint'], 0, 60],
  [TB.hop + 0.05, [BPX - 9.5, 4.0, BPZ + 4.2], [BPX - 1, 3.5, BPZ + 1.6], 64], [TB.cTroll - 0.01, [BPX - 14.5, 2.4, BPZ + 6.0], [BPX - 1, 4.6, BPZ + 0.6], 62],
  ['cut', TB.cTroll], [TB.cTroll, ['troll', 2.3, 1.45], 0, 50], [TB.cPov - 0.01, ['troll', 2.1, 1.45], 0, 48],
  ['cut', TB.cPov], [TB.cPov, ['pov'], 0, 62], [TB.cPile - 0.01, ['pov'], 0, 62],
  ['cut', TB.cPile], [TB.cPile, [PX - 16, 3.6, 3.2], [PX - 1, 0.6, ROAD.lanes[1]], 54], [TB.cRich - 0.01, [PX - 15, 3.4, 3.0], [PX - 1, 0.6, ROAD.lanes[1]], 52],
  ['cut', TB.cRich], [TB.cRich, [YARD.x + 0.4, 1.6, YARD.z - 4.6], [YARD.x + 0.3, 1.25, YARD.z + 0.3], 60], [TB.cAgent - 0.01, [YARD.x + 0.4, 1.55, YARD.z - 4.2], [YARD.x + 0.3, 1.25, YARD.z + 0.3], 60],
  ['cut', TB.cAgent], [TB.cAgent, [AP.x, 2.2, AP.z - 7.6], [AP.x, 0.85, AP.z], 56], [TB.end, [AP.x, 2.1, AP.z - 6.8], [AP.x, 0.85, AP.z], 56],
];
function special(k, t) {
  if (k[1][0] === 'track') { const p = W.hero.root.position.clone(); p.y = 0; return { pos: p.clone().add(M(k[1][1], k[1][2], k[1][3])), look: p.clone().add(M(0.6, 1.0, 0)), fov: k[3] }; }
  if (k[1][0] === 'paint') { const z = W.paintZ ?? -3; return { pos: M(BPX - 10.5, CATY + 0.4, BPZ + z * 0.55 - 1.2), look: M(BPX, CATY + 1.3, BPZ + z * 0.75), fov: k[3] }; }
  if (k[1][0] === 'troll') {   // in front of him, a little to his side
    const h = W.hero, n = neckP(h), fw = v3(Math.sin(h.yaw), 0, Math.cos(h.yaw)), sd = v3(fw.z, 0, -fw.x);
    const pos = n.clone().addScaledVector(fw, k[1][1] * S).addScaledVector(sd, 0.35 * S); pos.y = k[1][2] * S; return { pos, look: n.clone().add(M(0, -0.25, 0)), fov: k[3] };
  }
  // the driver's view: in the car that passes the sign (lane 0), his eyes on the left
  const x = BPX - 42 + 23 * (t - TB.cPov), pos = M(x, 1.2, ROAD.lanes[0] - 0.4), look = M(x + 10, 1.05 + 0.03 * Math.sin(t * 3), ROAD.lanes[0] + 0.7);
  return { pos, look, fov: k[3] };
}
function camAt(t) {
  const dc = Q.get('dbgcam'); if (dc) { const a = dc.split(',').map(Number); return { name: 'dbg', pos: M(a[0], a[1], a[2]), look: M(a[3], a[4], a[5]), fov: a[6] || 60 }; }
  const ks = []; for (const k of KEYS) { if (k[0] === 'cut') ks.push({ t: k[1], cut: true }); else if (typeof k[1][0] === 'string') ks.push({ t: k[0], f: (tt) => special(k, tt) }); else ks.push({ t: k[0], f: () => ({ pos: M(...k[1]), look: M(...k[2]), fov: k[3] }) }); }
  let i = 0; while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
  const a = ks[i].cut ? ks[i + 1] : ks[i], b = ks.slice(i + 1).find((x) => !x.cut) || a;
  const cutAhead = ks[i + 1] && ks[i + 1].cut;
  if (!b || a === b || cutAhead || t <= a.t) { const s = (a.f || b.f)(t); return { name: 'k' + i, ...s }; }
  const A = a.f(t), B = b.f(t), e = easeInOut(k01(t, a.t, b.t));
  const da = A.look.clone().sub(A.pos).normalize(), db = B.look.clone().sub(B.pos).normalize(), pos = A.pos.clone().lerp(B.pos, e);
  const dl = A.pos.distanceTo(A.look) * (1 - e) + B.pos.distanceTo(B.look) * e, dir = da.clone().lerp(db, e).normalize();
  return { name: 'k' + i, pos, look: pos.clone().addScaledVector(dir, dl), fov: lerp(A.fov, B.fov, e), whip: da.angleTo(db) / Math.max(0.05, b.t - a.t) };
}

// ---- the shots
function render(t) {
  applyEnv(ctx, ENV); const cam = ctx.camera, h = W.hero;
  W.horse.visible = false; W.horse.position.set(0, 0, 0); W.piv.add(W.horse);
  heroAt(t); agentAt(t); carsAt(t); pileAt(t);
  // the football: at his feet, kicked onto the road, flattened by the hatchback
  { const b = W.ball, foot = M(SP.x - 0.05, 0, SP.z - 0.5), road = M(SP.x - 0.2, 0, ROAD.lanes[0] + 0.25);
    b.visible = t >= TB.cB && t < TB.cDoor; b.scale.setScalar(S); b.rotation.set(0, 0, 0);
    if (t < TB.kick + 0.02) b.position.copy(foot);
    else if (t < TB.squash) { const u = k01(t, TB.kick + 0.02, 7.15), p = foot.clone().lerp(road, easeOut(u)); p.y = (Math.abs(Math.sin(u * PI * 1.6)) * 0.9 * (1 - u)) * S; b.position.copy(p); b.rotation.x = -u * 22; if (u >= 1) { b.position.copy(road); b.rotation.x = -22 + 0.3 * Math.sin(t * 2); } }
    else { b.position.copy(road); b.scale.set(1.7 * S, 0.12 * S, 1.7 * S); } }
  // the signs: $7 pops at sign1; the rich one is there from cRich
  { const p1 = ez(t, TB.sign1, TB.sign1 + 0.22), bnc = 1 + 0.15 * Math.sin(k01(t, TB.sign1 + 0.22, TB.sign1 + 0.6) * PI * 2) * (1 - k01(t, TB.sign1 + 0.22, TB.sign1 + 0.6));
    W.sign7.visible = t >= TB.sign1 && t < TB.cRich; W.sign7.scale.set(S, S * p1 * bnc, S);
    W.signRich.visible = t >= TB.cRich && t < TB.cAgent; const p2 = ez(t, TB.cRich, TB.cRich + 0.2); W.signRich.scale.set(S, S * Math.max(0.01, p2), S); }
  // the billboard: drops in from the sky; paint from paint0 to paint1
  { const bb = W.bb, u = k01(t, TB.cBoard, TB.land); bb.visible = t >= TB.cBoard - 0.3 || t >= TB.cRich;
    bb.position.copy(M(BPX, (1 - u * u) * 18, BPZ)); bb.rotation.set(0, -PI / 2, 0); bb.rotateZ(t < TB.land ? (1 - u) * 0.5 : 0.04 * Math.sin(k01(t, TB.land, TB.land + 0.4) * PI * 3) * (1 - k01(t, TB.land, TB.land + 0.4)));
    bb.paint(k01(t, TB.paint0, TB.paint1)); }
  // effects: car debris, the landing dust
  for (const s of [W.sh.glass, W.sh.metal]) s.im.count = 0; W.dust.im.count = 0;
  if (t >= TB.crash - 0.01 && t < TB.cRich) { shardsAt(W.sh.glass, t); shardsAt(W.sh.metal, t); }
  if (t >= TB.land && t < TB.cPaint) puffsAt(W.dust, t);
  if (t >= TB.crash && t < TB.cRich) puffsAt(W.dust2, t); else W.dust2.im.count = 0;
  const sh = camAt(t);
  // the driver's view: the mirror and the door rail ride with the camera
  W.mirror.visible = sh.name && t >= TB.cPov && t < TB.cPile; W.hood.visible = false;
  if (W.mirror.visible) { W.mirror.position.copy(sh.pos).add(M(1.4, -0.3, -0.4)); W.hood.visible = true; W.hood.position.copy(sh.pos).add(M(3.0, -1.06, 0.45)); W.hood.scale.setScalar(S); W.mirror.rotation.set(0, 0.12, 0); W.mirror.scale.setScalar(S); }
  // overlays: focus lines on the poop and the angry faces, streaks on the driver's view, one impact frame on the crash
  let focus = 0, streak = 0, angle = 0, impact = 0, cx = 0.5, cy = 0.45;
  if (t >= TB.poop && t < TB.poop + 0.3) { focus = 0.7; cy = 0.35; }
  if (t >= TB.cAngry && t < TB.cAngry + 0.35) focus = 0.55; if (t >= TB.cAngry2 && t < TB.cAngry2 + 0.3) focus = 0.5;
  if (t >= TB.cTroll && t < TB.cTroll + 0.3) focus = 0.45;
  if (t >= TB.cPov && t < TB.cPile) { streak = 0.45; angle = 0; }
  if (t >= TB.crash && t < TB.crash + 2 / 60) impact = 1;
  W.afx.set(t, { focus, streak, angle, cx, cy, impact });
  const u = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); u.uTime.value = t;
  // no shockwave: its chromatic fringe reads as ghosting (memory jointify-procedural-bodies)
  const shake = t >= TB.land && t < TB.land + 0.4 ? 1.2 * Math.exp(-(t - TB.land) * 6) : t >= TB.crash && t < TB.crash + 0.45 ? 1.4 * Math.exp(-(t - TB.crash) * 5) : t >= TB.cPov && t < TB.cPile ? 0.15 : 0;
  frame(ctx, t, sh, { steady: true, shake, shadowSpan: 26 * S, capT: t });
}

// ---- a debug lineup of avatars
async function lineup(ids) {
  ids.forEach((id, i) => { const c = makeChar(id, Q.get('bald') === '1'); at(c, M(((i % 4) - 1.5) * 1.5, 0, Math.floor(i / 4) * 3), PI); plant(c, 0); armsDown(c, 0); face(c, 'neutral', 0); });
  return expose(ctx, (t) => { applyEnv(ctx, ENV); frame(ctx, t, { name: 'l', pos: M(0, 2.2, -9), look: M(0, 1.0, 1.5), fov: 50 }, { steady: true }); }, 0, {});
}

export async function setup() {
  const lu = Q.get('lineup');
  ctx = await initStage('ep1017', { look: 'pro', avatars: lu ? lu.split(',') : Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 4000; camera.updateProjectionMatrix(); if (ctx.pro) ctx.pro.shutter = 0;
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1300px', webkitTextStroke: '13px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', fontWeight: '900', fontStyle: 'normal', color: '#ffffff' }); ctx.capFade = false;
  await loadAlti(['neutral', 'Awesome', 'shocked', 'scared', 'dizzy', 'smug', 'focused', 'fury', 'sad', 'smirk', 'happy', 'trolle', 'Payday', 'bigbusiness', 'cool', 'blink']); U.skinGlow = 0.08;
  await C.loadPF();
  if (lu) { const tmp = makeChar(lu.split(',')[0]); S = tmp.m.hip / q0('hipm', 0.8); console.warn('S', S, JSON.stringify(tmp.m), tmp.sx, tmp.J && JSON.stringify(tmp.J)); tmp.root.removeFromParent(); const R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); C.ground(R); return lineup(lu.split(',')); }
  W.hero = makeChar(AV.hero, true); W.agent = makeChar(AV.agent);
  S = W.hero.m.hip / q0('hipm', 0.8); W.S = S;
  W.horseHip = (C.SEATH + 0.06) * S;
  const R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.R = R;
  C.ground(R); C.dress(R);
  // the house: Polyfork's porch log cabin, its porch toward the road
  W.house = C.pf('porch-log-cabin-d2f3ef', { x: 0, z: 10.6, ry: PI }, R);
  C.pf('football-goal-78fee1', { x: SP.x + 0.2, z: SP.z + 4.2, ry: PI }, R);
  for (let i = 0; i < 6; i++) C.pf('wooden-fence-section-d72055', { x: -9 + i * 2.1, z: 8.5, ry: 0 }, R);
  C.pf('garden-rock-7f5d60', { x: 4.2, z: 5.4, ry: 1 }, R); C.pf('garden-rock-7f5d60', { x: -3.4, z: 4.0, ry: 2, s: 0.7 }, R);
  // the pivot the horse and he roll over on
  W.piv = new THREE.Group(); scene.add(W.piv); W.piv.add(W.hero.root);
  W.horse = C.rockingHorse(); W.horse.scale.setScalar(S); W.piv.add(W.horse);
  // his props
  const h = W.hero; h.poop = C.poop(); scene.add(h.poop);
  { h.root.updateMatrixWorld(true); const hb = new THREE.Box3(); h.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); const top = h.head.worldToLocal(v3(0, hb.max.y, 0)).y; W.headTop = top - 0.02 * S / (h.head.getWorldScale(v3()).x || 1); }
  h.case = C.pf('suitcase-6c392f', {}, null); h.case.scale.setScalar(S * 1.35); scene.add(h.case); { const bx = new THREE.Box3().setFromObject(h.case); W.caseH = bx.max.y - bx.min.y; }
  h.roller = new THREE.Group(); { const rm = C.std('#f4f4ef', { roughness: 0.9 }), hm = C.std('#d0402a'); C.cyl(h.roller, 0.07, 0.07, 0.42, rm, 0, 0, 0).rotation.x = PI / 2; C.box(h.roller, 0.03, 0.03, 0.2, hm, -0.08, -0.05, 0); C.cyl(h.roller, 0.02, 0.02, 0.9, hm, -0.25, -0.5, 0).rotation.z = 0.35; }
  h.roller.scale.setScalar(S); scene.add(h.roller);
  W.ball = C.ball(); scene.add(W.ball);
  W.sign7 = C.saleSign('$7'); W.sign7.position.copy(M(YARD.x + 0.95, 0, YARD.z - 0.35)); W.sign7.rotation.y = PI + 0.15; scene.add(W.sign7);
  W.signRich = C.saleSign('$9,999,999'); W.signRich.position.copy(M(YARD.x + 0.95, 0, YARD.z - 0.35)); W.signRich.rotation.y = PI + 0.15; scene.add(W.signRich);
  W.bb = C.billboard(); W.bb.scale.setScalar(S); scene.add(W.bb);
  W.mirror = C.mirror(); scene.add(W.mirror); W.hood = new THREE.Group(); { const hm = C.std('#b8302a', { roughness: 0.3, metalness: 0.25 }); C.box(W.hood, 2.6, 0.3, 1.8, hm, 0, 0, 0); const w = C.box(W.hood, 0.08, 0.5, 1.8, C.std('#1d2a33', { roughness: 0.1, metalness: 0.5 }), -1.35, 0.25, 0); w.rotation.z = 0.9; } scene.add(W.hood);
  // cars
  W.cars = CARS.map((c) => { const o = C.pf(c.id, {}, null); o.scale.setScalar(S); scene.add(o); return o; });
  W.pile = ['town-car-56eeb6', 'city-taxi-eefa91', 'family-crossover-suv-42027f', 'scout-jeep-c02efe', 'boxy-sedan-70s-7d55f7', 'family-minivan-924de0', 'crew-minivan-2ed5f1'].map((id) => { const o = C.pf(id, {}, null); o.scale.setScalar(S); scene.add(o); return o; });
  // cash cubes
  W.cash = CASH_T.map(() => { const c = C.cashCube(0.5); c.scale.setScalar(S); scene.add(c); return c; });
  const renderCash = (t) => CASH_T.forEach((t0, i) => { const c = W.cash[i]; c.visible = t >= TB.cAgent && t >= t0 - 0.45; const tp = M(AP.x + 1.1 - i * 0.55, 0, AP.z - 1.0 + 0.04 * H(i)); const u = k01(t, t0 - 0.45, t0);
    c.position.copy(tp); c.position.y = (1 - u * u) * 7 * S; const bnc = t > t0 ? 0.08 * S * Math.abs(Math.sin(k01(t, t0, t0 + 0.3) * PI)) * (1 - k01(t, t0, t0 + 0.3)) : 0; c.position.y += bnc; c.rotation.set(0, 0.06 * (H(i * 3) - 0.5) + (1 - u) * 1.5, 0); });
  // lights: a warm rim from behind (the house side), a warm porch lamp
  W.rim = new THREE.DirectionalLight('#ffd2a0', q0('rim', 0.6)); W.rim.position.copy(M(4, 6, 20)); scene.add(W.rim, W.rim.target);
  const porch = new THREE.PointLight('#ffb070', 1.2 * S * S, 8 * S, 1.6); porch.position.copy(M(0.3, 2.6, 7.0)); scene.add(porch);
  // debris and dust
  W.sh = { glass: shardSys(80, K.createShardGeometry(), C.std('#cfe6f2', { roughness: 0.1, metalness: 0.3 })), metal: shardSys(60, K.createDebrisChunkGeometry(), C.std('#ffffff', { roughness: 0.5, metalness: 0.4 })) };
  const cc = new THREE.Color(), hit = M(PX + 6 - 4.9 - 2.4, 0.75, ROAD.lanes[0]);
  for (let i = 0; i < 80; i++) W.sh.glass.list.push({ p0: hit.clone().add(M((H(i) - 0.5) * 0.6, H(i * 2) * 0.5, (H(i * 3) - 0.5) * 1.6)), v: M((H(i * 4) - 0.5) * 3, 1 + 3 * H(i * 5), (H(i * 6) - 0.5) * 5), t0: TB.crash, sz: (0.04 + 0.05 * H(i * 7)) * S, r0: v3(H(i) * 6, H(i * 2) * 6, 0), w: v3(H(i * 4) * 14 - 7, H(i * 5) * 14 - 7, H(i * 6) * 10 - 5) });
  for (let i = 0; i < 60; i++) W.sh.metal.list.push({ p0: hit.clone().add(M((H(i * 9) - 0.5) * 0.5, H(i * 8) * 0.6, (H(i * 7) - 0.5) * 1.4)), v: M((H(i * 3) - 0.5) * 2.5, 0.8 + 2.5 * H(i * 2), (H(i * 5) - 0.5) * 4), t0: TB.crash + (i > 40 ? TB.crash2 - TB.crash : 0), sz: (0.05 + 0.07 * H(i * 11)) * S, r0: v3(H(i) * 6, H(i * 2) * 6, 0), w: v3(H(i * 4) * 12 - 6, H(i * 5) * 12 - 6, 0), col: cc.set(['#2f4a2a', '#3a4a6a', '#999ca2', '#1b1b1d'][i % 4]).clone() });
  const puff = (n, ctr, t0, spread, up, sz, col) => { const s = { im: new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), C.std(col, { roughness: 1 }), n), list: [] }; s.im.frustumCulled = false; s.im.castShadow = false; s.im.count = 0; scene.add(s.im);
    for (let i = 0; i < n; i++) { const a = H(i * 1.3) * PI * 2; s.list.push({ p0: ctr.clone().add(M(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3)), v: M(Math.cos(a) * spread * (0.6 + 0.6 * H(i * 3)), up * (0.3 + H(i * 5)), Math.sin(a) * spread * (0.6 + 0.6 * H(i * 7))), t0: t0 + 0.04 * H(i * 9), life: 0.9 + 0.5 * H(i * 11), sz: sz * (0.6 + 0.6 * H(i * 13)) * S }); } return s; };
  W.dust = puff(40, M(BPX, 0, BPZ - 0.35), TB.land, 2.8, 1.1, 0.38, '#e8dcc6');
  W.dust2 = { im: new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), C.std('#fff'), 1), list: [] }; W.dust2.im.count = 0; scene.add(W.dust2.im);
  W.afx = installActionFX(ctx);
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  const base = render; const all = (t) => { base(t); };
  return expose(ctx, (t) => { renderCash(t); all(t); }, 17.5, {});
}
