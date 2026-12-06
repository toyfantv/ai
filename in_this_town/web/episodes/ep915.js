// Remake of From The Ground Up's "How a Snowdrift Becomes An Igloo" (YouTube Short EmJqO41Wx2A), on the reference's own audio
// (69.19 s, 9:16), shot for shot, as a cutaway diorama (the snow field cut along z = 0, the camera looking at the section):
// you dig a cave into a snowdrift to hide from a blizzard; by morning the soft roof caves in on you; you saw blocks from the snow
// and stack them in a ring that spirals in until the key block closes the dome; crawling in lets the warm air out of the door, so
// the door moves down a tunnel below the floor: cold air sinks into it (a cold trap); the wind whistles through the gaps, so you
// pack them with loose snow (trapped air, a blanket: warm-air arrows bounce off the wall); pitch black, so you light a seal-fat
// lamp; the walls melt and drip, the drips freeze into a shell of ice; the real blizzard buries the igloo for three days (day and
// night flick past); 40 F inside, -40 F outside; you dig out and stand on the roof: "Congratulations! You have built an igloo."
// Set: engine/igloo915.js. Warm amber key (a low golden sun from the camera side, raking the cut so its carved relief reads),
// a cool sky fill; vivid and clear: no Ponlai, no fog, no haze. Colour-vs-mono beats: the pitch-black night and the burial go
// nearly grey, colour returns with the lamp and with "it gets warmer". Anti-ghosting: render --samples 1; everything pure in t;
// hard cuts; impact frames one frame each.
//   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { splashes } from '../engine/castle781.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { puffs } from '../engine/beach873.js';
import { loadSet915, world, drift, igloo, mound, bench, lamp, saw, block, snowfall, arrows, label,
  IG, DR, CAVE, TR, TRY, TRX1, BENCH, LAMP, R1 } from '../engine/igloo915.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = qn('qs', 0.95);
const AV = { you: 'farm_ep39_worker_b' };

// ---- the timeline (the reference's cuts and word times) ----
const T = {
  dig: [0.25, 2.0], crawl: [2.05, 3.45], sit: 3.6, morning: 6.0, caves: 7.06, buried: 7.3, cut: 8.54, saw: [8.9, 10.05], stack: [10.05, 15.6],
  key: 15.6, crawl2: [16.55, 17.75], warm: [18.15, 20.1], move: 20.22, plug: [20.55, 21.1], dug: 21.18, cold: [23.62, 25.7], trap: 26.24, label: 26.9,
  wind: [28.3, 30.3], pack: [30.55, 31.95], blanket: 32.5, zoomOut: 35.4, black: 36.44, lampKneel: 38.55, lit: 39.18, melt: [41.05, 42.6], trick: 43.16,
  freeze: [44.84, 46.7], stronger: 47.68, bliz: 49.06, hits: 50.26, days: [50.9, 53.3], inside: 54.02, warmer: 55.2, outside: 55.76, minus: 57.12,
  top: 58.12, body: 60.9, digOut: 62.88, out: 63.3, onRoof: 64.1, stand: 65.44, raise: 65.9, congrats: 66.74, end: 67.74, dur: 69.19,
};
const IMPACT = [{ f: Math.round(T.caves * 60), mode: 3, n: 1, at: () => v3(CAVE.x, 4, 0) }, { f: Math.round((T.out + 0.02) * 60), mode: 1, n: 1, at: () => v3(IG.x, 13, 0) }];
// places
const IN = v3(IG.x - 2.4, 0, -2.4);            // where you stand inside the igloo
const LAMPP = v3(LAMP.x, 2.0, -1.6);           // the lamp
const ROOF = () => v3(IG.x, IG.rout * IG.ky - 0.05, -1.2);   // on the roof

// ---- the light: day (warm golden key from the camera side), blizzard (overcast, still warm-keyed), night (cool, dark) ----
const ENV_DAY = { ...DAY, ...P({ top: '#3c73c2', horizon: '#a6c4e2', haze: '#b9cde2', sunColor: '#ffcf96', hemiSky: '#c3d3ec', hemiGround: '#8b8a86' }),
  sunDir: v3(0.5, 0.42, 0.76), sunI: qn('sun', 2.4), sunDisc: 0, hemiI: qn('hem', 0.72), amb: 0.05, envI: 0.4, exposure: qn('ex', 0.78), bloom: 0, vig: 0,
  saturation: qn('sat', 1.2), contrast: qn('con', 1.1), clarity: qn('cla', 0.3), bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_STORM = { ...ENV_DAY, ...P({ top: '#6f7f97', horizon: '#aab6c6', haze: '#b4bfcc', sunColor: '#ffd6aa', hemiSky: '#b9c4d4' }), sunI: 1.2, hemiI: 0.95, exposure: 0.8 };
const ENV_NIGHT = { ...ENV_DAY, ...P({ top: '#0a1430', horizon: '#1d2c52', haze: '#18244a', sunColor: '#7f97d6', hemiSky: '#3a4e86', hemiGround: '#1a2030' }), sunDir: v3(0.45, 0.55, 0.7), sunI: 0.5, hemiI: 0.55, stars: 0.6, exposure: 1.25 };
function mixEnv(a, b, k) { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = x && x.isColor ? x.clone().lerp(y, k) : x && x.isVector3 ? x.clone().lerp(y, k) : typeof x === 'number' ? lerp(x, y, k) : k < 0.5 ? x : y; } return o; }
function envAt(t, tq) {
  let e;
  if (tq < T.cut) e = mixEnv(ENV_STORM, ENV_NIGHT, smooth(T.morning - 0.1, T.morning + 0.2, t) * (1 - smooth(6.7, 6.9, t)) * 0.75);   // the night passes (6.0 - 6.8)
  else if (tq < T.black) e = ENV_DAY;
  else if (tq < T.bliz) e = ENV_NIGHT;
  else if (tq < T.digOut) { // the blizzard: three days and nights flick past while it buries you
    const d = tq >= T.days[0] && tq < T.days[1] ? 0.5 - 0.5 * Math.cos(((t - T.days[0]) / (T.days[1] - T.days[0])) * Math.PI * 6) : 0;
    e = mixEnv(ENV_STORM, ENV_NIGHT, d * 0.85); }
  else e = ENV_DAY;
  e = { ...e };
  // colour vs mono: the pitch-black night (until the lamp) and the burial go grey; colour comes back with the lamp / "warmer"
  let mono = 0;
  if (tq >= T.black && tq < T.lit + 0.4) mono = 0.85 * (1 - smooth(T.lit, T.lit + 0.35, t));
  if (tq >= T.days[0] && tq < T.inside + 1.2) mono = Math.max(mono, 0.7 * smooth(T.days[0], T.days[0] + 0.5, t) * (1 - smooth(T.inside, T.inside + 1.0, t)));
  e.saturation = lerp(e.saturation, 0.18, mono);
  return e;
}

// ---- helpers (as ep896) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3) { c.setFace(name, { blink: blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, sd, Tg, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = Tg.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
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
function kneel(c, th = 0) { const m = c.m; for (const i of [0, 1]) { c.legs[i].rotation.x = th; c.knee[i].rotation.x = Math.PI / 2 - th; } c.hips.position.y = (m.thigh * Math.cos(th) + 0.32 * c.q) / c.q; }
// sitting on the snow, knees up (hugging them): hips just above the floor
function sitKnees(c) { const m = c.m; for (const i of [0, 1]) { c.legs[i].rotation.x = -2.05; c.knee[i].rotation.x = 2.15; } c.hips.position.y = (0.55 * c.q) / c.q; void m; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));

// ---- the build state at t ----
const built = (t) => (t < T.stack[0] ? 0 : W.ig.nBlocks * Math.pow(clamp((t - T.stack[0]) / (T.stack[1] - T.stack[0])), 0.92) + 0.999);
const digOut = (t) => easeInOut(arc(t, T.digOut + 0.15, T.out + 0.25));

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole = [v3(0, -1, 0.4), v3(0, -1, 0.4)], walk = 0, ph = 0, crouch = 0;
  W.holdSaw = null; W.holdBlock = null;
  const stand = (p, yaw) => { c.root.position.copy(p); c.root.rotation.y = yaw; };
  const toCam = (p) => yawTo(p, W.cam.position);
  const xl = DR.x - DR.rx * Math.sqrt(1 - (CAVE.mouthH / DR.ry) ** 2);   // the drift's face at the mouth's height
  if (tq < T.crawl[0]) {                                    // digging into the drift's side (snow flies back over your shoulder)
    const p = v3(xl - 2.3 + 0.9 * easeInOut(arc(t, T.dig[0], T.dig[1])), 0, -2.2); stand(p, Math.PI / 2); c.torso.rotation.x = 0.45; crouch = 0.25;
    for (const s of [0, 1]) { const ph2 = t * 7 + s * Math.PI, k = Math.sin(ph2); ar[s] = side(c, s, 0.6, 2.2 + 0.9 * Math.max(0, k), 2.1 + 0.8 * k); }
    fc = 'focused'; look = v3(xl + 1, 1.5, -2.2);
  } else if (tq < T.sit) {                                  // crawling in along the mouth
    const u = easeInOut(arc(t, T.crawl[0], T.crawl[1])), p = v3(lerp(xl - 1.4, CAVE.x - 2.2, u), 0, -2.6); stand(p, Math.PI / 2); kneel(c, 0.2); c.torso.rotation.x = 1.2;
    const fw = v3(1, 0, 0); for (const s of [0, 1]) { const hp = p.clone().addScaledVector(fw, 2.5 + 0.35 * Math.sin(t * 9 + s * Math.PI)).add(v3(0, 0.15, (s ? 1 : -1) * c.sx[s] * 0.8)); ar[s] = hp; }
    fc = 'focused'; look = v3(CAVE.x + 3, 1, -2.6);
  } else if (tq < T.buried) {                               // sitting in the cave, knees up, arms round them; shivering
    const p = v3(CAVE.x - 0.6, 0, -3.0); stand(p, 0.2); sitKnees(c); c.torso.rotation.x = 0.25 + 0.03 * Math.sin(t * 40);
    for (const s of [0, 1]) ar[s] = side(c, s, 0.2, 1.45, 1.35); pole = [v3(0, 0.3, -1), v3(0, 0.3, -1)];
    fc = tq < T.morning ? 'nervous' : tq < T.caves ? 'sad' : 'shocked'; look = tq < T.caves - 0.15 ? W.cam.position.clone() : v3(p.x, 8, -2);
  } else if (tq < T.cut) { c.root.visible = false; return;   // under the fallen roof
  } else if (tq < T.crawl2[0]) {                            // cutting blocks with the saw; then watching them stack
    const p = v3(-14.4, 0, -2.4); stand(p, Math.PI / 2 - 0.35);
    if (tq < T.saw[1]) { const k = Math.sin((t - T.saw[0]) * 11); c.torso.rotation.x = 0.55; crouch = 0.3;
      const hc = c.root.localToWorld(v3(0, 1.4, 2.4)).add(v3(0, 0, 0)); W.holdSaw = { hand: 1, tip: hc.clone().add(v3(0.5 + 0.6 * k, -2.2, 0)) }; ar[1] = hc.clone().add(v3(0.6 * k, 0.4, 0)); ar[0] = side(c, 0, 0.9, 2.2, 1.3); fc = 'focused'; look = v3(p.x + 3, 0, p.z); }
    else { W.holdSaw = { hand: 1, down: true }; ar[1] = side(c, 1, 0.9, 2.5, 0.35); ar[0] = side(c, 0, 0.9, 2.6, 0.3); fc = t < 13.5 ? 'focused' : 'happy'; look = v3(IG.x, Math.min(11, (t - T.stack[0]) * 2.2), -3); }
  } else if (tq < T.crawl2[1]) {                            // crawling in through the door (low, on the left)
    const u = easeInOut(arc(t, T.crawl2[0], T.crawl2[1])), p = v3(lerp(-13.5, IN.x - 2.0, u), 0, -3.2); stand(p, Math.PI / 2); kneel(c, 0.2); c.torso.rotation.x = 1.22;
    for (const s of [0, 1]) ar[s] = p.clone().add(v3(2.5 + 0.35 * Math.sin(t * 9 + s * Math.PI), 0.15, (s ? 1 : -1) * c.sx[s] * 0.8)); fc = 'focused'; look = v3(IG.x, 1, -3.2);
  } else if (tq < T.lampKneel) {                            // inside: standing; the wind; packing the gaps; the dark
    const p = IN.clone(); stand(p, toCam(p) + 0.2);
    if (tq < T.warm[0]) { const u = smooth(T.crawl2[1], T.crawl2[1] + 0.35, t); kneel(c, 0.2 * (1 - u)); if (u > 0.5) { rs(c); c.root.position.copy(p); c.root.rotation.y = toCam(p) + 0.2; } fc = 'happy'; }
    else if (tq < T.move) { fc = 'surprised'; look = v3(IG.x - 12, 1.5, -2); ar[0] = side(c, 0, 1.1, 3.6, 1.2); }
    else if (tq < T.wind[0]) { fc = tq < T.trap ? 'focused' : 'smug'; look = tq < T.cold[1] ? v3(-12, -4, -2) : W.cam.position.clone(); if (tq >= T.trap && tq < T.wind[0]) { ar[1] = side(c, 1, 1.3, 3.4, 1.2); } }
    else if (tq < T.pack[0]) { fc = 'scared'; c.torso.rotation.x = 0.1 + 0.03 * Math.sin(t * 38); for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.3, 0.85); pole = [v3(0, 0, -1), v3(0, 0, -1)]; look = v3(IG.x + 8, 6, -4); }
    else if (tq < T.blanket) { // packing loose snow into the gaps: turning to the wall, throwing handfuls
      stand(p, -Math.PI / 2 - 0.5 + 0.9 * smooth(T.pack[0], T.pack[1], t)); const k = ((t - T.pack[0]) * 2.6) % 1, s = Math.floor((t - T.pack[0]) * 2.6) % 2;
      ar[s] = side(c, s, 0.8, lerp(2.4, 4.6, Math.sin(Math.PI * k)), lerp(0.4, 2.2, Math.sin(Math.PI * k))); ar[1 - s] = side(c, 1 - s, 0.9, 2.5, 0.4); fc = 'focused'; look = c.root.localToWorld(v3(0, 5, 6)); }
    else if (tq < T.black) { fc = 'happy'; look = W.cam.position.clone(); }
    else { fc = 'nervous'; look = v3(p.x + 3 * Math.sin(t * 1.6), 6, -6); }
  } else if (tq < T.melt[0]) {                              // kneeling by the lamp, lighting it
    const p = v3(LAMPP.x + 2.9, 0, -2.2); stand(p, -Math.PI / 2 + 0.25); kneel(c, 0);
    const tip = LAMPP.clone().add(v3(0.3, 0.7, 0.4)); ar[1] = tip.clone().add(v3(0.3, 0.25 + 0.15 * Math.sin(t * 6) * (t < T.lit ? 1 : 0), 0.2)); ar[0] = side(c, 0, 0.8, 2.6, 1.2);
    fc = t < T.lit ? 'focused' : 'happy'; look = LAMPP.clone().add(v3(0, 1, 0));
    if (t > T.lit + 0.7) { const u = smooth(T.lit + 0.7, T.melt[0], t); kneel(c, 0); c.hips.position.y = lerp(c.hips.position.y, c.m.hip / c.q, u); for (const i of [0, 1]) { c.legs[i].rotation.x *= 1 - u; c.knee[i].rotation.x *= 1 - u; } look = v3(IG.x, 9, -5); }
  } else if (tq < T.digOut) {                               // inside, the lamp lit: melting, the ice, the blizzard, warmer, body heat
    const p = IN.clone(); stand(p, toCam(p) + 0.2);
    if (tq < T.trick) { fc = 'surprised'; look = v3(IG.x + 2, 9, -6); }
    else if (tq < T.bliz) { fc = tq < T.freeze[0] ? 'smug' : 'happy'; look = tq < T.freeze[0] ? W.cam.position.clone() : v3(IG.x, 9, -6); if (tq < T.freeze[0]) ar[1] = side(c, 1, 1.1, 4.2, 1.3); }
    else if (tq < T.inside) { fc = 'nervous'; look = v3(IG.x + 2, 10, -6); }
    else if (tq < T.top) { fc = 'happy'; look = W.cam.position.clone(); }
    else { // body heat: rubbing the hands, then arms out, warm
      const rub = tq < T.body ? 1 : 0; fc = 'happy'; look = W.cam.position.clone();
      if (rub) { const k = Math.sin(t * 18) * 0.18; for (const s of [0, 1]) ar[s] = c.root.localToWorld(v3(c.sx[s] * (0.18 + k * (s ? 1 : -1)), 3.6, 1.25)); pole = [v3(0, -1, 0.2), v3(0, -1, 0.2)]; }
      else { for (const s of [0, 1]) ar[s] = side(c, s, 1.6, 3.0, 0.9); fc = 'grin'; } }
  } else if (tq < T.onRoof) { c.root.visible = false; return;   // digging out (inside the drift)
  } else {                                                  // on the roof; the saw raised
    const p = ROOF(); stand(p, toCam(p) + 0.1);
    const up = smooth(T.raise, T.raise + 0.3, t); W.holdSaw = { hand: 1, up };
    ar[1] = lp3(side(c, 1, 0.9, 2.5, 0.35), side(c, 1, 0.65, 7.1, 0.2), up); ar[0] = tq >= T.congrats ? side(c, 0, 1.05, 2.05, 0.05) : side(c, 0, 0.9, 2.6, 0.3); if (tq >= T.congrats) pole[0] = v3(0, 0, -1);
    fc = tq < T.stand ? 'happy' : 'grin'; look = W.cam.position.clone();
  }
  if (walk || crouch) legs(c, ph, walk, crouch);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
}

// ---- the set at t ----
function setAt(t, tq) {
  // the drift + cave (until the blocks have eaten it)
  { const d = W.drift; d.visible = tq < T.stack[0] + 1.0;
    const dig = easeInOut(arc(t, T.dig[0], T.crawl[0] + 0.3)), cv = easeOut(arc(t, T.dig[0] + 0.6, T.sit)), col = tq < T.caves ? 0 : easeOut(arc(t, T.caves, T.caves + 0.35));
    d.set(dig, cv, col);
    // the blocks are sawn out of the slumped drift: it shrinks away while they stack
    if (tq >= T.saw[0]) { const k = 1 - easeInOut(arc(t, T.saw[0], T.stack[0] + 1.0)); d.outer.scale.set(1, Math.max(k, 0.001), 1); } else d.outer.scale.set(1, 1, 1); }
  // the igloo
  const ig = W.ig; ig.grp.visible = tq >= T.stack[0];
  ig.set({ built: tq >= T.stack[1] ? 1e9 : built(t), door: easeInOut(arc(t, T.plug[0], T.plug[1])), chink: easeInOut(arc(t, T.pack[0], T.pack[1])), ice: easeInOut(arc(t, T.freeze[0], T.freeze[1])), drip: arc(t, T.melt[0], T.freeze[1]), glint: tq >= T.stronger - 0.1 ? Math.sin(Math.PI * clamp((t - T.stronger + 0.1) / 0.9)) : 0 });
  W.bench.visible = tq >= T.stack[1];
  W.lampO.g.visible = tq >= T.black - 0.0 && true;
  W.lampO.set(tq >= T.lit ? easeOut(arc(t, T.lit, T.lit + 0.45)) : 0, t);
  // the trench: dug at "down"; the cold air pools in it
  const dug = tq >= T.dug; W.wd.face0.visible = W.wd.surf0.visible = !dug; W.wd.face1.visible = W.wd.surf1.visible = W.wd.trench.visible = dug;
  W.wd.setCold(tq >= T.cold[0] && tq < T.black ? easeInOut(arc(t, T.cold[0], T.cold[1])) : tq >= T.black ? 0.85 : 0);
  // the burying drift (three days), then dug away
  W.mound.visible = tq >= T.days[0] - 0.4 && tq < T.onRoof + 0.2;
  W.mound.set(easeInOut(arc(t, T.hits, T.days[1] + 0.2)), digOut(t));
  // the blizzard's tunnel exit: the cold-trap box hides while buried (still there)
  // labels
  W.lTrap.visible = tq >= T.label && tq < 28.3; if (W.lTrap.visible) { W.lTrap.position.set(-12.5, -3.4, 0.6); W.lTrap.material.opacity = smooth(T.label, T.label + 0.2, t); W.lTrap.scale.set(6.4 * 1.5 * Math.min(1, 0.6 + 0.4 * smooth(T.label, T.label + 0.2, t)), 2.0 * 1.5 * Math.min(1, 0.6 + 0.4 * smooth(T.label, T.label + 0.2, t)), 1); }
  W.l40.visible = tq >= T.warmer - 0.1 && tq < T.digOut; if (W.l40.visible) W.l40.position.set(IG.x + 0.5, 8.2, 0.6);
  W.lM40.visible = tq >= T.minus - 0.1 && tq < T.digOut; if (W.lM40.visible) W.lM40.position.set(IG.x - 9.5, 17.8, 0.6);
}

// ---- snow, chunks, flakes (pure in t) ----
function fx(t, tq, cam) {
  const sl = [], ch = [];
  const xl = DR.x - DR.rx * Math.sqrt(1 - (CAVE.mouthH / DR.ry) ** 2);
  // digging: chunks of snow flung back over the shoulder
  if (tq < T.crawl[0] + 0.4) for (let k = Math.ceil((t - 1.2) * 7); k <= Math.floor(t * 7); k++) { const t0 = k / 7; if (t0 < T.dig[0] || t0 > T.dig[1]) continue; ch.push({ t0, at: v3(xl - 0.6, 1.5, -2.2), n: 5, speed: 2.5, up: 6, size: 0.9, ring: false }); }
  // the roof caving in: a burst of snow at the cave, falling chunks, a cloud
  for (let j = 0; j < 14; j++) sl.push({ t0: T.caves + j * 0.015, pos: v3(CAVE.x + (R1(j) - 0.5) * 14, 2 + R1(j + 3) * 4, 0.8 + R1(j + 5) * 1.5), vel: v3((R1(j + 1) - 0.5) * 6, 2 + R1(j + 2) * 3, (R1(j + 4) - 0.5) * 2), size: 2.6, grow: 2.4, dur: 1.4, color: '#f4f7fa' });
  ch.push({ t0: T.caves, at: v3(CAVE.x, 6, 0.8), n: 40, speed: 6, up: 5, size: 1.1, ring: false });
  // sawing: a spray of snow dust at the blade
  if (tq >= T.saw[0] && tq < T.saw[1]) for (let k = Math.ceil((t - 0.8) * 10); k <= Math.floor(t * 10); k++) { const t0 = k / 10; if (t0 < T.saw[0] || t0 > T.saw[1]) continue; ch.push({ t0, at: v3(-11.5, 0.2, -1.0), n: 4, speed: 2, up: 4, size: 0.45, ring: false }); }
  // each block landing: a small puff
  if (tq >= T.stack[0] && tq < T.stack[1] + 0.3) { const b0 = Math.max(0, Math.floor(built(t - 0.5))), b1 = Math.min(W.ig.nBlocks - 1, Math.floor(built(t))); for (let i = b0; i <= b1; i++) { const b = W.ig.blocks[i]; if (b.door) continue; const tl = T.stack[0] + (T.stack[1] - T.stack[0]) * Math.pow(i / W.ig.nBlocks, 1 / 0.92) + 0.25; const c = b.m.userData.c; sl.push({ t0: tl, pos: v3(IG.x + c.x, c.y, c.z + 0.3), vel: v3(0, 0.6, 0.5), size: 0.8, grow: 2, dur: 0.6, color: '#f6f9fc' }); } }
  // the trench dug out in one go: snow thrown up along it
  for (let j = 0; j < 16; j++) ch.push({ t0: T.dug - 0.05 + j * 0.02, at: v3(lerp(TR.x0 + 1, TR.xe - 1, j / 15), 0.3, -2 - R1(j) * 4), n: 10, speed: 3, up: 9, size: 0.9, ring: false });
  for (let j = 0; j < 10; j++) sl.push({ t0: T.dug - 0.05 + j * 0.02, pos: v3(lerp(TR.x0 + 1, TR.xe - 1, j / 9), 0.5, -3), vel: v3(0, 3, 1), size: 2.2, grow: 2.2, dur: 1.0, color: '#f2f6fa' });
  // the door plug: a puff as the blocks go in
  sl.push({ t0: T.plug[1] - 0.1, pos: v3(IG.x - IG.rout, 1.5, -1.5), vel: v3(-1, 1, 0.5), size: 1.6, grow: 2, dur: 0.7, color: '#f6f9fc' });
  // packing: handfuls of snow flying to the wall
  if (tq >= T.pack[0] && tq < T.blanket) for (let k = Math.ceil((t - 1) * 2.6); k <= Math.floor(t * 2.6); k++) { const t0 = T.pack[0] + k / 2.6 + 0.2; if (t0 > T.pack[1] || t0 > t) continue; const a = 0.4 + R1(k) * 2.3, e = 0.15 + R1(k + 9) * 0.9; ch.push({ t0, at: v3(IG.x + IG.rin * Math.cos(e) * Math.cos(a) * 0.98, IG.rin * Math.sin(e) * IG.ky, -IG.rin * Math.cos(e) * Math.sin(a) * 0.98), n: 8, speed: 2, up: 2, size: 0.4, ring: false }); }
  // the melt: drips falling from the ceiling
  const drips = [];
  if (tq >= T.melt[0] && tq < T.freeze[1]) for (let k = Math.ceil((t - 1.0) * 9); k <= Math.floor(t * 9); k++) { const t0 = k / 9; if (t0 < T.melt[0] || t0 > T.freeze[0] + 0.6) continue; const a = 0.35 + R1(k) * (Math.PI - 0.7), e = 0.55 + R1(k + 4) * 0.7, r = IG.rin - 0.3; const at = v3(IG.x + r * Math.cos(e) * Math.cos(a), r * Math.sin(e) * IG.ky, -r * Math.cos(e) * Math.sin(a)); const u = t - t0, y = at.y - 0.5 * 30 * u * u; if (y > 0.1) drips.push(v3(at.x, y, at.z)); }
  W.dripM.count = Math.min(drips.length, 80); { const M = new THREE.Matrix4(); drips.slice(0, 80).forEach((p, i) => { M.makeScale(1, 1.8, 1); M.setPosition(p); W.dripM.setMatrixAt(i, M); }); W.dripM.instanceMatrix.needsUpdate = true; }
  // the dig out: chunks burst from the drift's top; snow cloud
  for (let j = 0; j < 10; j++) ch.push({ t0: T.out - 0.25 + j * 0.05, at: v3(IG.x + (R1(j) - 0.5) * 3, IG.rout * IG.ky + 3.5 - j * 0.3, -1.5), n: 14, speed: 5, up: 9, size: 1.1, ring: false });
  for (let j = 0; j < 8; j++) sl.push({ t0: T.out - 0.2 + j * 0.04, pos: v3(IG.x + (R1(j + 2) - 0.5) * 8, IG.rout * IG.ky + 2, -2), vel: v3((R1(j) - 0.5) * 8, 3, 1), size: 2.4, grow: 2.2, dur: 1.1, color: '#f4f7fa' });
  W.chunks.set(t, ch, 30); W.smoke.set(t, sl);
  // falling snow: the first blizzard, a light fall during the day, gusts through the gaps, the real blizzard
  let dens = 0, wind = 0.25;
  if (tq < T.cut) dens = 0.55 * (1 - smooth(6.6, 7.0, t)) + 0.15;
  else if (tq < T.black) dens = tq >= T.wind[0] && tq < T.pack[1] ? 0.35 : 0.05;
  else if (tq < T.bliz) dens = 0.04;
  else if (tq < T.digOut) dens = tq < T.hits ? 0.4 : 1.0 * (1 - smooth(57.5, 58.5, t)) + 0.35;
  else dens = 0.03;
  if (tq >= T.wind[0] && tq < T.pack[1]) wind = 1.4;
  if (tq >= T.hits && tq < T.inside) wind = 1.2;
  W.flakes.set(t, dens, wind, cam.position);
  // wind through the gaps: thin streaks of snow entering through the right wall
  const gust = [];
  if (tq >= T.wind[0] && tq < T.pack[1]) { const ck = easeInOut(arc(t, T.pack[0], T.pack[1])); for (let k = 0; k < 4; k++) { const e = 0.25 + k * 0.22; if (e / 1.36 < ck) continue; const r = IG.rout + 1.5, a = 0.25 + k * 0.08, p0 = v3(IG.x + r * Math.cos(e) * Math.cos(a), r * Math.sin(e) * IG.ky, -r * Math.cos(e) * Math.sin(a)), p1 = v3(IG.x + 2, p0.y - 1.5, p0.z + 1);
    gust.push({ pts: [p0, p0.clone().lerp(p1, 0.5).add(v3(0, 0.6, 0)), p1], t0: T.wind[0] + k * 0.15, t1: T.pack[1], count: 4, speed: 9, size: 1.0 }); } }
  W.windA.set(t, gust, cam);
  // warm air: out through the door; held in by the dome (curling); bouncing off the wall like a blanket; body heat rising
  const paths = [];
  const door = v3(IG.x - IG.rout - 1, 1.6, -0.6), inside = v3(IN.x + 1, 4.5, -0.6);
  paths.push({ pts: [inside.clone().add(v3(1, 2, 0)), v3(IG.x - IG.rin + 1.5, 1.8, -0.6), door, door.clone().add(v3(-6, 1.5, 0))], t0: T.warm[0], t1: T.warm[1], count: 6, speed: 7, size: 2.2 });
  if (tq >= T.cold[0] && tq < T.trap) { const ring = []; for (let i = 0; i <= 12; i++) { const a = 0.35 + (i / 12) * (Math.PI - 0.7); ring.push(v3(IG.x + Math.cos(a) * (IG.rin - 2.2), 1.5 + Math.sin(a) * (IG.rin - 2.4) * IG.ky, -0.6)); } paths.push({ pts: ring.reverse(), t0: T.cold[0] + 0.4, t1: T.trap, count: 6, speed: 6, size: 1.3 }); }
  if (tq >= T.blanket + 1.1 && tq < T.black) { const wl = v3(IG.x - IG.rin + 0.9, 5.8, -0.6); for (let k = 0; k < 3; k++) paths.push({ pts: [v3(IG.x + 1.5, 4.8 + k * 1.2, -0.6), wl.clone().add(v3(0.3 * k, k * 1.3 - 1.2, 0)), v3(IG.x - 0.5, 5.6 + k * 1.2, -0.6)], t0: T.blanket + 1.1 + k * 0.12, t1: T.black - 0.1, count: 3, speed: 6, size: 1.3 }); }
  if (tq >= T.body && tq < T.digOut) for (let k = 0; k < 3; k++) { const x = IN.x - 1 + k; paths.push({ pts: [v3(x, 4.5, -0.6), v3(x + 0.6, 7, -0.6), v3(x - 0.4, 9.5, -0.6)], t0: T.body + k * 0.1, t1: T.digOut - 0.1, count: 2, speed: 4, size: 1.1 }); }
  W.warmA.set(t, paths, cam);
}

// ---- the VFX layer: two clean single impact frames (the cave-in, the dig out); focus lines ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, e.at(), cam); }
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  const fl = (a, d, s, cx, cy) => { if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,255,255,0.45)', cx, cy, inner: 0.6 }); };
  fl(T.caves + 0.03, 0.5, 0.6, 0.5, 0.45); fl(T.key, 0.45, 0.4, 0.55, 0.38); fl(T.stronger, 0.5, 0.45, 0.55, 0.42); fl(T.out + 0.03, 0.5, 0.6, 0.5, 0.35); fl(T.congrats, 0.5, 0.4, 0.5, 0.35);
  if (tq > T.hits && tq < T.days[1]) Object.assign(afx, { streak: 0.25, color: 'rgba(255,255,255,0.3)' });
  W.afx.set(t, afx);
}

// ---- shots (the reference's cuts) ----
function shots() {
  const Sx = [], add = (name, t0, f) => { const x = { name, t0: () => t0, t1: () => 0 }; x.f = (u) => f(u, t0 + u * (x.t1() - t0)); Sx.push(x); };
  const side = (cx, cy, d, ly = cy - 1.5, fov = 50, dx = 0) => ({ pos: v3(cx + dx, cy, d), look: v3(cx, ly, 0), fov });
  add('drift', 0, (u) => side(1.5, 6.0, 60 - u * 4, 2.5));
  add('cave', 4.42, (u) => side(5.2, 5.0, 48 - u * 3, 1.8));
  add('cut', T.cut, (u) => side(-0.5, 7.0, 64 - u * 2, 3.5));
  add('crawl', 16.5, (u) => side(2.0, 6.5, 54 - u * 2, 3.5));
  add('tunnel', T.move, (u) => side(-4.0, 4.5, 80 - u * 3, -0.5));
  add('trap', T.trap, (u) => side(-7.0, 2.5, 66 + u * 3, -2.8));
  add('gaps', 27.72, (u) => side(4.0, 7.0, 52 - u * 2, 4.0));
  add('wall', T.blanket, (u) => side(-0.8, 7.0, 34 - u * 2, 5.0));
  add('wall2', T.zoomOut, (u) => side(1.5, 6.5, 50 - u * 1.5, 4.0));
  add('dark', T.black, (u) => side(3.0, 6.5, 52 - u * 3, 4.0));
  add('lamp', T.lampKneel, (u) => side(2.5, 5.5, 44 - u * 3, 3.5));
  add('trick', T.trick, (u) => side(4.0, 6.5, 56 - u * 3, 4.5));
  add('bliz', T.bliz, (u) => side(3.0, 8.5, 64 - u * 4, 5.5));
  add('warmer', T.inside, (u) => side(3.5, 8.0, 56 - u * 5, 6.0));
  add('blanket', T.top, (u) => side(3.5, 6.5, 46 - u * 4, 5.0));
  add('digout', T.digOut, (u) => side(4.0, 9.0, 62, 7.5));
  add('roof', T.onRoof, (u) => side(4.5, 10.5, 56 - u * 5, 9.5));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  setAt(t, tq);
  poseYou(t, tq);
  // the saw in hand
  { const c = W.you; c.root.updateMatrixWorld(true); const hand = (s) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 1.0, 0));
    W.sawM.visible = !!W.holdSaw && c.root.visible;
    if (W.sawM.visible) { const h = hand(W.holdSaw.hand), el = c.elbow[W.holdSaw.hand].getWorldPosition(v3()); W.sawM.position.copy(h);
      let dir; if (W.holdSaw.tip) dir = W.holdSaw.tip.clone().sub(h); else if (W.holdSaw.down) dir = v3(0.35, -1, 0.25); else dir = lp3(v3(0.35, -1, 0.25), h.clone().sub(el).normalize().add(v3(0, 0.6, 0)), W.holdSaw.up ?? 0);
      W.sawM.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.normalize()); } }
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, envAt(t, tq));
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  fx(t, tq, cam);
  vfx(t, tq, cam);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.caves, 0.45, 0.5), sk(T.dug, 0.3, 0.25), sk(T.out, 0.4, 0.45), tq > T.hits && tq < T.days[1] ? 0.08 : 0);
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: 55, capT: t });
  return sh.name;
}

function dressAvatar(c) {
  // the reference's worker: an orange hi-vis jacket with silver reflective bands, dark work trousers (his orange hard hat stays)
  const jacket = new THREE.MeshStandardMaterial({ color: '#ff6a12', roughness: 0.62 }), pants = new THREE.MeshStandardMaterial({ color: '#23262c', roughness: 0.8 }), band = new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.3, metalness: 0.55, emissive: '#3a3d42', emissiveIntensity: 0.3 });
  const ranked = (grp) => { const r = []; grp.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); r.push([o, (bb.min.y + bb.max.y) / 2]); } }); return r.sort((x, y) => y[1] - x[1]).map((x) => x[0]); };
  const hip = c.hipY * c.q, tb = new THREE.Box3();
  c.torso.traverse((o) => { if (o.isMesh && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id)) && !c.legs.some((l) => l.getObjectById(o.id))) { const b = new THREE.Box3().setFromObject(o); if (b.max.y < hip + 3.0 * c.q) { o.material = jacket; tb.union(b); } } });
  // two bands round the chest (children of the torso, in its local frame)
  if (!tb.isEmpty()) { c.root.updateMatrixWorld(true); const sz = tb.getSize(v3()), ctr = tb.getCenter(v3());
    for (const fy of [0.32, 0.62]) { const bnd = new THREE.Mesh(new THREE.BoxGeometry(sz.x + 0.08, 0.2, sz.z + 0.08), band); const wp = v3(ctr.x, tb.min.y + sz.y * fy, ctr.z); c.torso.worldToLocal(wp); bnd.position.copy(wp); c.torso.add(bnd); } }
  c.arms.forEach((a) => { const r = ranked(a); r.forEach((o, i) => { if (i < r.length - 1) o.material = jacket; });
    const lo = r[Math.max(0, r.length - 2)]; if (lo) { const b = new THREE.Box3().setFromObject(lo), sz = b.getSize(v3()); const bnd = new THREE.Mesh(new THREE.BoxGeometry(sz.x + 0.06, 0.16, sz.z + 0.06), band); const wp = b.getCenter(v3()); lo.parent.worldToLocal(wp); bnd.position.copy(wp); lo.parent.add(bnd); } });
  c.legs.forEach((l) => { const r = ranked(l); r.forEach((o, i) => { if (i < r.length - 1) o.material = pants; }); });
}

export async function setup() {
  ctx = await initStage('ep915', { look: 'pro', avatars: [AV.you] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  W.cam = new THREE.Object3D();
  // the reference's captions: one word at a time, white, black outline, on the snow line
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '930px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', fontWeight: '900', color: '#ffffff' });
  ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'pain', 'grin', 'suspicious', 'blink']);
  await loadSet915();
  W.wd = world(scene);
  U.skinGlow = 0.1;
  { const c = makeCharacter({ avatar: AV.you, alti: true, caustic: false, scale: QS }); c.q = QS; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
    c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
    dressAvatar(c); W.you = c; }
  W.drift = drift(scene);
  W.ig = igloo(scene);
  W.mound = mound(scene);
  W.bench = bench(scene);
  W.lampO = lamp(scene);
  W.sawM = saw(); scene.add(W.sawM); W.sawM.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.blockM = block(); W.blockM.visible = false; scene.add(W.blockM);
  W.dripM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', roughness: 0.05, clearcoat: 1, emissive: '#4a8fc0', emissiveIntensity: 0.4 }), 80); W.dripM.count = 0; W.dripM.frustumCulled = false; scene.add(W.dripM);
  W.chunks = splashes(scene, 900, 1, { color: '#f3f7fb', emissive: '#000000', ei: 0, rough: 0.9, chunks: true });
  W.smoke = puffs(scene, 300);
  W.flakes = snowfall(scene, 5000);
  W.warmA = arrows(scene, '#ffa448', 40);
  W.windA = arrows(scene, '#e8f6ff', 20);
  W.lTrap = label(scene, 'COLD TRAP', '#ffffff', 1.0);
  W.l40 = label(scene, '40°F', '#ffc21a', 1.45);
  W.lM40 = label(scene, '-40°F', '#8fdcff', 1.45);
  // light: a cool sky rim from behind, a faint warm bounce off the snow
  { const rim = new THREE.DirectionalLight('#cfe0ff', qn('rim', 0.7)); rim.position.set(-40, 60, -120); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe6c8', 0.18); fill.position.set(-60, 10, 40); scene.add(fill, fill.target); }
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.afx = installActionFX(ctx);
  renderer.compile(scene, camera);
  window.__ep915 = { W, THREE, ctx, T };
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('ep915 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ hipYou: +(W.you.hipY * QS).toFixed(2), m: W.you.m, blocks: W.ig.nBlocks }));
  void easeInOut; void TRY; void TRX1; void BENCH; void lerp;
  return expose(ctx, renderAt, 15.8, T);
}
