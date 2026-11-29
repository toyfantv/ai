// Remake of "How you invented the water heater" (YouTube Short rm25U0uCihA, an OddTilt-style "How you invented" video), 53.4 s,
// 9:16, on the reference's own audio (no TTS). Your friend is in the backyard shower begging for hot water: you light a fire under
// the tank on the roof (clever!), it boils over onto you and you fall into the wheelbarrow; you paint the tank black and let the sun
// warm it (much better); he showers at night and it freezes; you run the pipe through the back of the kitchen stove (genius!), every
// fried egg blasts him with boiling water and his scream wakes the street; you coil the pipe over a gas flame (perfect), strike the
// match a second too late and blow yourself into the hedge; an electric rod in the tank (brilliant!) zaps you, your hair stands up;
// a new tank in the shed with a pilot flame (finally!) until he cranks it up and cooks like a lobster; a thermostat keeps it just
// right; he comes out hot and steamy.
// Animal Crossing (engine/acnh.js, the user's local models): the roof tank (polytank), stepladder, hand cart, garden pool, bucket,
// shower cap, kitchen oven + frying pan, Bill the duck in the yard and four villagers popping up over the fence at the scream.
// Ponlai: clear-day and moonlit sky plates (seaSky) + the ponlook finish. Colour vs monochrome (engine/colormono.js): the stove
// diagram, the match, the lobster, the thermostat. AAA VFX (engine/vfxkit): lightning for the zap, shockwaves (the scream, the
// blast, the zap), heat haze (the sun, the gas flame), two impact frames (the blast, the zap) held for whole frames.
// Sets: engine/heater773.js. Timings: build/ep773/timeline.json (tools/ep773/prep.py: the reference's word times).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { smoke, fireball } from '../engine/inventcar.js';
import { streaks, drips, flames } from '../engine/dryer721.js';
import { installColorMono } from '../engine/colormono.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, walkBetween, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';
import { heaterSets } from '../engine/heater773.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_jake_blue', PAL = 'farm_oliver';
const ENV_DAY = { ...DAY, ...P({ top: '#4f95e6', horizon: '#cfe6f7', haze: '#d8e9f2', sunColor: '#fff1da', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.45, 0.75, 0.5), sunI: 3.0, sunDisc: 0, hemiI: 1.0, amb: 0.22, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.03,
  clarity: 0.3, bounce: 0.45, fogNear: 300, fogFar: 1500, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_NIGHT = { ...ENV_DAY, ...P({ top: '#0a1230', horizon: '#22305a', haze: '#1a2446', sunColor: '#9fb6ff', hemiSky: '#3a4c8a', hemiGround: '#141c2c' }),
  sunDir: v3(-0.35, 0.7, 0.45), sunI: 0.9, hemiI: 0.55, amb: 0.1, exposure: 0.95, saturation: 1.0, win: 1.2, lamp: 2.0, fogNear: 200, fogFar: 900 };
const ENV_IN = { ...ENV_DAY, sunI: 1.2, hemiI: 0.8, amb: 0.3 };

// ---- helpers (as ep721) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS, b = c.J.fa * QS, S0 = arm.getWorldPosition(v3());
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
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k - a) + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const armsDown = (c, out = 0.12) => { for (const s of [0, 1]) c.arms[s].rotation.z = out * c.sx[s]; };
async function retex(c, rule) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (seen.has(m) || !m.map) continue; seen.add(m);
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; m.userData.src = src; const fn = rule(src); if (!fn) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, w = cv.width;
      for (let i = 0; i < a.length; i += 4) { const p = i / 4, r = fn(a[i], a[i + 1], a[i + 2], p % w, Math.floor(p / w), cv.width, cv.height); if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8;
      if (m.emissiveMap === m.map) m.emissiveMap = t2; m.map = t2; m.needsUpdate = true;
    })()); } });
  await Promise.all(jobs);
}
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const isSkin = (r, g, b) => r > 120 && r > g * 1.08 && g > b * 1.02 && r - b > 30;
const RN = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

// ---- the timeline: the reference's words (seconds) and its cuts ----
const T = {
  c1: 2.8, fire: 3.64, c2: 5.17, c3: 6.03, boil: 6.55, pour: 7.5, fall: 8.3, land: 8.56, c4: 8.63, paint: [8.95, 9.75], sun: 10.3, c5: 11.27,
  c6: 12.23, freeze: 14.8, c7: 15.63, pipe: [16.0, 17.6], c8: 18.2, c9: 19.13, egg: 20.3, c10: 20.83, blast: 20.95, c11: 22.37, scream: 22.6, wake: 23.6,
  c12: 24.73, perfect: 27.34, c13: 27.63, valve: 27.9, strike1: 28.45, strike2: 29.35, lit: 29.78, c14: 29.97, boom: 30.15, hedge: 30.8, c15: 31.97,
  rod: [32.3, 33.95], c16: 34.53, c17: 35.47, dip: [36.25, 36.85], c18: 37.37, zap: 37.42, landZ: 38.15, hair: [38.55, 39.25], c19: 39.93,
  shedOpen: [40.0, 40.55], pilot: 41.9, c20: 42.97, c21: 43.83, crank: [44.9, 45.85], c22: 45.93, cook: 46.24, leap: [46.55, 47.3], c23: 48.03,
  right: 49.9, c24: 50.67, out: [50.9, 52.4], end: 53.43,
};
// frame-exact impact frames (two 60 fps frames each)
const fr = (x) => Math.round(x * 60) / 60;
T.boom = fr(T.boom); T.zap = fr(T.zap);

// ---- places ----
const P0 = () => v3(0, W.N.floorY, -0.4);                 // the friend in the stall, facing +z
const LADF = () => W.ladFoot.clone();                     // your feet on the stepladder, facing -x
const KIT = () => v3(W.N.KX, 0, W.N.ovenBox.max.z + 1.9);  // you at the stove, facing -z
const GASP = () => W.N.gas.localToWorld(v3(0.6, 0, -2.4));  // you beside the gas rig (its +x side, the hedge behind you)
const SHEDP = () => v3(-10.8, 0, -3.2);                   // you beside the shed door
const NIGHTP = v3(7.5, 0, 9.0), ENDP = v3(6.0, 0, 6.5), WATCHP = v3(8.0, 0, 8.5);

// ---- poses: you ----
const LADF2 = () => v3(2.15, W.N.RY + 0.09, 0.3);              // the tank's +x side (the rod, the finger)
function onLadder(c, t, crouch = 0.12) { const s2 = t >= T.c15 && t < T.c19; place(c, s2 ? LADF2() : LADF(), s2 ? -Math.PI / 2 : Math.PI); legs(c, 0, 0, crouch); c.torso.rotation.x = 0.06 + crouch * 0.4; }
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  W.N.roller.visible = false; W.N.match.visible = false;
  let fc = 'neutral', look = null, a0 = null, a1 = null;
  const tank = W.N.tankBox, tankFace = v3(0.1, 0, tank.max.z + 0.05);
  if (t < T.c4) {                                              // 1-4: on the ladder; the fire; the boil-over; the fall into the cart
    onLadder(c, t, t < T.c2 ? 0.12 + 0.5 * smooth(T.c1 + 0.05, T.c1 + 0.4, t) * (1 - smooth(T.fire + 0.3, T.fire + 0.8, t)) : 0.12);
    if (t < T.c2) {                                            // lights the fire on the tray under the tank
      const k = smooth(T.c1 + 0.1, T.fire - 0.15, t) * (1 - smooth(T.fire + 0.3, T.fire + 0.8, t));
      if (k > 0.01) a1 = lp3(side(c, 1, 1.0, 3.0, 0.6), W.N.trayFireAt().add(v3(0.6, 0.2, 0)), k);
      W.N.match.visible = t > T.c1 && t < T.fire + 0.7;
      fc = t < T.fire ? 'focused' : 'happy'; look = t < T.fire + 0.6 ? W.N.trayFireAt() : W.N.tankTopP;
    } else if (t < T.c3) {                                     // "Clever!": proud, a thumb up
      const k = smooth(T.c2 + 0.05, T.c2 + 0.3, t);
      c.root.rotation.y = lerp(Math.PI, Math.PI - 2.4, smooth(T.c2 - 0.05, T.c2 + 0.25, t));
      a1 = side(c, 1, 0.9, lerp(3.0, 5.6, k), lerp(0.6, 1.6, k));
      fc = 'smug'; look = ctx.camera.position.clone();
    } else {
      const fallU = clamp((t - T.fall) / (T.land - T.fall));
      if (t < T.fall) {
        fc = t < T.boil + 0.2 ? 'neutral' : t < T.pour ? 'nervous' : 'shocked'; look = W.N.tankTopP;
        const guard = smooth(T.pour - 0.15, T.pour + 0.1, t);
        if (guard > 0) { a0 = side(c, 0, 0.6, 6.0, 1.2); a1 = side(c, 1, 0.6, 6.0, 1.2); }
        c.torso.rotation.x = 0.06 - 0.25 * guard;
      } else {                                                 // off the ladder, backwards, into the cart
        const p0 = LADF(), p1 = W.cartSeat.clone(), e = easeInOut(fallU);
        const p = lp3(p0, p1, e); p.y += Math.sin(fallU * Math.PI) * 3.0;
        place(c, p, lerp(Math.PI, Math.PI + 0.6, e));
        c.root.rotation.x = -1.15 * e; legs(c, 0, 0, 0.75 * e);
        a0 = side(c, 0, 1.8, 6.2, 0.3); a1 = side(c, 1, 1.8, 6.2, 0.3);
        fc = 'scream';
        if (t >= T.land) { const b = Math.exp(-(t - T.land) * 10) * Math.abs(Math.sin((t - T.land) * 20)) * 0.25; c.root.position.y += b; }
      }
    }
  } else if (t < T.c6) {                                       // 5: paints the tank black with the roller, then the sun
    onLadder(c, t);
    const pk = smooth(T.paint[0], T.paint[1], t), stroke = Math.sin((t - T.paint[0]) * 15) * 0.35 * (pk > 0 && pk < 1 ? 1 : 0);
    const ry = lerp(tank.max.y - 0.3, tank.min.y + 0.4, pk);
    W.rollerP = v3(0.1 + stroke, ry, tankFace.z + 0.3);
    a1 = W.rollerP.clone().add(v3(-0.62, 1.63, 0.63)); W.N.roller.visible = t < T.sun - 0.1;
    if (t > T.sun - 0.1) { a1 = side(c, 1, 0.5, 6.6, 0.9); fc = 'happy'; look = c.root.position.clone().add(W.sunDirW.clone().multiplyScalar(40)); }
    else { fc = 'focused'; look = W.rollerP; }
    if (t > T.c5) { fc = 'smug'; look = H(W.pal); }
  } else if (t < T.c7) {                                       // 6-7: night: in the yard, hugging himself
    place(c, NIGHTP.clone(), yawTo(NIGHTP, P0()) ); legs(c, 0, 0, 0);
    const k = smooth(T.freeze - 0.4, T.freeze + 0.1, t);
    if (k > 0) { a0 = side(c, 1, lerp(-1.6, 0.55, k), lerp(2.6, 4.0, k), lerp(0.2, 0.75, k)); a1 = side(c, 0, lerp(-1.6, 0.55, k), lerp(2.6, 4.0, k), lerp(0.2, 0.75, k)); }
    if (k > 0.3) c.root.position.x += 0.03 * Math.sin(t * 66);
    fc = t < T.freeze ? 'bored' : 'nervous'; look = H(W.pal);
  } else if (t >= T.c7 && t < T.c8) {                       // (offstage during the diagram)
    place(c, v3(-40, 0, 30), 0); legs(c, 0, 0, 0); armsDown(c);
  } else if (t < T.c11 && t >= T.c9 && t < T.c10) {          // 10: the egg into the pan
    place(c, KIT(), Math.PI); legs(c, 0, 0, 0);
    const pan = W.panP, drop = smooth(T.egg - 0.5, T.egg - 0.1, t);
    a1 = lp3(side(c, 1, 0.9, 3.4, 1.2), pan.clone().add(v3(0.3, 1.6, 0.4)), drop);
    a0 = W.panHandle.clone();
    fc = t < T.egg ? 'focused' : 'happy'; look = pan;
  } else if (t < T.c12) {                                      // (offstage: in the kitchen)
    place(c, KIT(), Math.PI); legs(c, 0, 0, 0); armsDown(c); fc = 'neutral';
  } else if (t < T.c15) {                                      // 12-15: the gas rig; kneels; the match; the blast into the hedge
    const g = W.N.gas, burner = g.burnerAt();
    if (t < T.c13) {
      place(c, GASP(), yawTo(GASP(), burner)); legs(c, 0, 0, 0);
      const hips = smooth(T.perfect - 0.3, T.perfect, t);
      if (hips > 0) { a0 = side(c, 0, 1.25, 2.7, 0.2); a1 = side(c, 1, 1.25, 2.7, 0.2); }
      else { const coil = burner.clone().add(v3(0, 2.0 + Math.sin(t * 4) * 0.6, 0)); a1 = coil; a0 = coil.clone().add(v3(0, -0.6, 0)); }
      fc = t < T.perfect - 0.3 ? 'focused' : 'smug'; look = hips > 0 ? ctx.camera.position.clone() : burner.clone().add(v3(0, 2, 0));
    } else if (t < T.boom) {                                   // kneeling, the valve, the match
      const kp = GASP().add(burner.clone().sub(GASP()).setY(0).normalize().multiplyScalar(0.4));
      place(c, kp, yawTo(GASP(), burner)); legs(c, 0, 0, 0.82);
      c.torso.rotation.x = 0.3;
      a0 = W.N.gas.botTop().add(v3(0.25, -0.1, 0.25));
      const s1 = t > T.strike1 - 0.2 && t < T.strike1 + 0.2, s2 = t > T.strike2 - 0.2 && t < T.strike2 + 0.25;
      const swipe = s1 ? (t - T.strike1) / 0.2 : s2 ? (t - T.strike2) / 0.2 : 0;
      a1 = side(c, 1, 0.7 + 0.5 * swipe, 2.3, 1.5 + 0.2 * Math.abs(swipe));
      if (t > T.lit) a1 = lp3(a1, burner.clone().add(v3(0.5, 0.3, 0.6)), smooth(T.lit, T.lit + 0.25, t));
      W.N.match.visible = true;
      fc = t < T.valve ? 'focused' : t < T.lit ? 'nervous' : 'shocked'; look = burner;
    } else {                                                   // the blast: backwards through the air, back-first into the hedge
      const kp = GASP(), u = clamp((t - T.boom) / (T.hedge - T.boom)), e = easeOut(u);
      const end = v3(W.N.hedgeX - 1.6, 2.8, kp.z + 1.2);
      const p = lp3(kp, end, e); p.y += Math.sin(u * Math.PI) * 4.0 + (end.y - kp.y) * 0;
      const yaw = yawTo(GASP(), W.N.gas.burnerAt());
      place(c, p, yaw); c.root.rotation.x = -lerp(0.2, 1.25, e); c.root.rotation.z = 0.3 * Math.sin(u * 7);
      legs(c, 0, 0, 0.35); a0 = side(c, 0, 2.0, 6.8, -0.4); a1 = side(c, 1, 2.0, 6.8, -0.4);
      fc = 'scream'; look = null;
      if (t > T.hedge) { c.root.position.x = end.x + Math.exp(-(t - T.hedge) * 8) * Math.sin((t - T.hedge) * 30) * 0.15; fc = t > T.hedge + 0.4 ? 'sleepy' : 'shocked'; }
    }
  } else if (t < T.c19) {                                      // 16-19: the rod, "Brilliant!", the finger, the zap, the hair
    onLadder(c, t);
    if (t < T.c16) { const rc = W.rodCap(t); a1 = rc.clone().add(v3(0.25, 0.25, 0.25)); a0 = rc.clone().add(v3(0.25, 0.25, -0.35)); fc = 'focused'; look = rc; }
    else if (t < T.c17) { a1 = side(c, 1, 0.9, 5.4, 1.5); fc = 'grin'; look = ctx.camera.position.clone(); }
    else if (t < T.zap) { const k = smooth(T.dip[0], T.dip[1], t); a1 = lp3(side(c, 1, 0.9, 3.6, 1.4), W.holeP.clone().add(v3(0.2, 0.5 - 0.75 * k, 0)), smooth(T.c17 + 0.05, T.dip[0], t)); fc = 'focused'; look = W.holeP; }
    else {                                                     // zapped: rigid, then flung back onto the lawn
      const u = clamp((t - T.zap - 0.35) / (T.landZ - T.zap - 0.35)), e = easeInOut(u);
      const p = lp3(LADF2(), W.zapLand, e); p.y += Math.sin(u * Math.PI) * 3.5;
      place(c, p, -Math.PI / 2 - 0.5 * e); c.root.rotation.x = -lerp(0, Math.PI / 2 - 0.06, e);
      if (t < T.zap + 0.35) { a1 = W.holeP.clone().add(v3(0.2, -0.25, 0)); a0 = side(c, 0, 1.5, 5.2, 0.8); c.root.position.x += 0.08 * Math.sin(Math.floor(t * 60) * 2.7); }
      else { a0 = side(c, 0, 1.9, 6.5, 0.2); a1 = side(c, 1, 1.9, 6.5, 0.2); legs(c, 0, 0, 0.1); }
      if (t > T.landZ) { c.root.position.y = 0.42 + Math.exp(-(t - T.landZ) * 9) * Math.abs(Math.sin((t - T.landZ) * 18)) * 0.25; }
      fc = t < T.zap + 0.35 ? 'shocked' : t < T.landZ ? 'scream' : 'sleepy';
    }
  } else if (t < T.c21) {                                      // 20-21: the shed, the heater; "Finally!"
    place(c, SHEDP(), yawTo(SHEDP(), W.N.heater.position)); legs(c, 0, 0, 0);
    if (t < T.c20) { const k = smooth(T.shedOpen[0] - 0.3, T.shedOpen[0], t) * (1 - smooth(T.shedOpen[1], T.shedOpen[1] + 0.3, t)); if (k > 0.01) a0 = lp3(side(c, 0, 1.2, 2.8, 0.4), W.doorHandle(), k); fc = 'focused'; look = W.N.heater.pilotAt(); }
    else { const k = smooth(T.c20, T.c20 + 0.25, t); a0 = side(c, 0, 1.0, lerp(3, 7.2, k), lerp(0.4, 0.6, k)); a1 = side(c, 1, 1.0, lerp(3, 7.2, k), lerp(0.4, 0.6, k)); fc = 'laugh'; look = ctx.camera.position.clone(); c.root.position.y = 0.35 * Math.abs(Math.sin((t - T.c20) * 7)); c.root.rotation.y = yawTo(SHEDP(), ctx.camera.position); }
  } else if (t < T.c24) {                                      // 22-24: watching from the lawn
    place(c, WATCHP.clone(), yawTo(WATCHP, P0())); legs(c, 0, 0, 0); armsDown(c);
    fc = t < T.cook ? 'neutral' : 'shocked'; look = H(W.pal);
    if (t > T.cook) { a0 = side(c, 0, 0.5, 5.4, 1.0); a1 = side(c, 1, 0.5, 5.4, 1.0); }
  } else {                                                     // 25: the end: hands on hips, proud
    place(c, ENDP.clone(), yawTo(ENDP, v3(0, 0, 9))); legs(c, 0, 0, 0);
    a0 = side(c, 0, 1.25, 2.7, 0.2); a1 = side(c, 1, 1.25, 2.7, 0.2); fc = 'smug'; look = H(W.pal);
  }
  for (const s of [0, 1]) { const tg = s ? a1 : a0; if (tg) reach(c, s, tg, v3(c.sx[s] * 0.5, -1, 0.3)); else if (c.arms[s].quaternion.w === 1) c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2, { closed: fc === 'sleepy' });
  // the hair: straight up after the zap (until the shed)
  const hk = t >= T.zap && t < T.c19 ? smooth(T.hair[0], T.hair[1], t) * 0.9 + (t > T.zap && t < T.zap + 0.35 ? 0.4 : 0) : 0;
  W.youHair.forEach((o) => { o.scale.set(1 + 0.08 * hk, 1 + 1.1 * hk, 1 + 0.08 * hk); o.position.y = o.userData.y0 + 0.55 * hk; });
  // held things: the roller (right hand), the match
  c.root.updateMatrixWorld(true);
  const hand = (s) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.98, 0));
  if (W.N.roller.visible) { W.N.roller.position.copy(W.rollerP); W.N.roller.rotation.set(0, Math.PI, 0); W.N.roller.rotateOnWorldAxis(v3(1, 0, 0), -1.2); }
  if (W.N.match.visible) { const hp = hand(1); W.N.match.position.copy(hp); W.N.match.rotation.set(0.4, c.root.rotation.y, -0.5); W.matchTip = W.N.match.tipAt(); }
}

// ---- poses: the friend ----
function posePal(t) {
  const c = W.pal; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, a0 = null, a1 = null, shiver = 0;
  const p = P0();
  place(c, p, 0); legs(c, 0, 0, 0);
  const hug = (k) => { a0 = side(c, 1, lerp(-1.6, 0.55, k), lerp(2.6, 4.0, k), lerp(0.2, 0.75, k)); a1 = side(c, 0, lerp(-1.6, 0.55, k), lerp(2.6, 4.0, k), lerp(0.2, 0.75, k)); };
  const scrub = () => { const w = Math.sin(t * 5); a0 = side(c, 0, 0.3, 5.6 + 0.2 * w, 0.5); a1 = side(c, 1, 0.35, 5.5 - 0.2 * w, 0.6); };
  const beg = () => { const w = 0.12 * Math.sin(t * 9); a0 = side(c, 0, 0.12, 4.15 + w, 1.35); a1 = side(c, 1, 0.12, 4.15 + w, 1.35); };
  if (t < T.c1) { beg(); shiver = 0.8; fc = 'nervous'; look = ctx.camera.position.clone(); }
  else if (t < T.c5) { hug(0.8); shiver = 0.4; fc = t < T.c3 ? 'bored' : 'skeptic'; look = H(W.you); }
  else if (t < T.c6) { scrub(); fc = 'happy'; }
  else if (t < T.c7) { hug(smooth(T.freeze - 0.3, T.freeze, t) * 0.6 + 0.4); shiver = 0.3 + 0.7 * smooth(T.freeze - 0.3, T.freeze, t); fc = t < T.freeze ? 'bored' : 'nervous'; look = H(W.you); }
  else if (t < T.c10) { scrub(); fc = 'grin'; }
  else if (t < T.c12) {                                        // blasted: a jolt, arms up, the scream
    const j = smooth(T.blast, T.blast + 0.1, t);
    a0 = side(c, 0, lerp(0.3, 1.6, j), lerp(5.6, 7.4, j), 0.6); a1 = side(c, 1, lerp(0.3, 1.6, j), lerp(5.6, 7.4, j), 0.6);
    fc = t < T.blast ? 'grin' : 'scream';
    c.root.position.y += 0.4 * Math.sin(clamp((t - T.blast) / 0.25) * Math.PI);
    if (t > T.c11) { c.neck.rotation.x = -0.25; }
  } else if (t < T.c21) { scrub(); fc = 'happy'; }
  else if (t < T.cook) {                                       // reaches across to the dial, cranks it all the way
    const k = smooth(T.c21 + 0.2, T.crank[0] - 0.1, t), kn = W.N.knobAt();
    a1 = lp3(side(c, 1, 1.4, 3.0, 0.4), kn, k); fc = t < T.crank[0] ? 'smug' : 'grin'; look = kn;
    c.torso.rotation.y = -0.15 * k;
  } else if (t < T.c24) {                                      // cooked: red, out of the door, into the pool
    const u = clamp((t - T.leap[0]) / (T.leap[1] - T.leap[0]));
    if (t < T.leap[0]) { a0 = side(c, 0, 1.4, 7.0, 0.3); a1 = side(c, 1, 1.4, 7.0, 0.3); fc = 'scream'; c.root.position.y += 0.3 * Math.abs(Math.sin((t - T.cook) * 14)); }
    else {
      const a = p.clone(), m = v3(-0.6, 4.6, W.N.stallHW + 2.2), b = W.poolLie.clone();
      const q1 = lp3(a, m, u), q2 = lp3(m, b, u), pos = lp3(q1, q2, u);
      const yaw = u < 0.3 ? 0 : lerp(0, yawTo(m, b), smooth(0.3, 0.6, u));
      place(c, pos, yaw); c.root.rotation.x = lerp(0, Math.PI / 2, smooth(0.15, 0.7, u));
      a0 = side(c, 0, 0.6, 7.6, 0.6); a1 = side(c, 1, 0.6, 7.6, 0.6);
      if (u >= 1) {                                            // in the pool on his back, flailing
        place(c, W.poolLie.clone(), W.poolYaw); c.root.rotation.x = -Math.PI / 2 + 0.25;
        const f = Math.sin((t - T.leap[1]) * 13);
        a0 = side(c, 0, 1.6, 5.8 + f, 1.4); a1 = side(c, 1, 1.6, 5.8 - f, 1.4);
        c.legs[0].rotation.x = -0.4 + 0.3 * f; c.legs[1].rotation.x = -0.4 - 0.3 * f;
      }
      fc = 'scream';
    }
  } else {                                                     // 25: out of the stall in his towel, steaming, happy
    const u = smooth(T.out[0], T.out[1], t), a = p.clone(), b = v3(0.4, 0, W.N.stallHW + 2.6);
    const pos = lp3(a, b, u); pos.y = lerp(W.N.floorY, 0, smooth(0.45, 0.6, u));
    place(c, pos, 0.1); legs(c, (t - T.out[0]) * 8, u > 0.02 && u < 0.98 ? 0.5 : 0, 0);
    if (u >= 1) { a0 = side(c, 0, 1.0, 6.8, 0.5); a1 = side(c, 1, 1.25, 2.7, 0.2); }
    fc = 'happy'; look = H(W.you);
  }
  for (const s of [0, 1]) { const tg = s ? a1 : a0; if (tg) reach(c, s, tg, v3(c.sx[s] * 0.4, -1, 0.6)); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (shiver > 0) { c.root.position.x += 0.035 * shiver * Math.sin(t * 70); c.torso.rotation.z = 0.03 * shiver * Math.sin(t * 53); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.6);
  // red skin: cooked like a lobster
  const red = t >= T.cook && t < T.c24 ? smooth(T.cook, T.cook + 0.3, t) : 0;
  W.skinMats.forEach((m, i) => { m.color.copy(W.skin0[i]).lerp(W.lobster, red); m.emissive.copy(W.skinE0[i]).lerp(new THREE.Color('#7a0c00'), red * 0.6); });
}

// ---- the duck, the neighbours ----
function poseAnimals(t) {
  const d = W.duck;
  d.root.visible = true;
  if (t < T.c12) { walkBetween(d, t, 1.0, 9.0, v3(-1.5, 0, 15.5), v3(-14, 0, 15.5), { face: v3(0, 0, 0) }); }
  else if (t < T.boom) { walkBetween(d, t, T.c12, T.c12 + 4, v3(4, 0, 6), v3(1.5, 0, 4.0), { face: W.N.gas.burnerAt() }); }
  else if (t < T.c19) { const r = walkBetween(d, t, T.boom + 0.15, T.boom + 2.4, v3(1.5, 0, 4.0), v3(-4, 0, 16), { clip: 'run', face: v3(0, 0, 0) }); void r; if (t < T.boom + 0.15) d.body('shock', t - T.boom, { loop: false }); }
  else { walkBetween(d, t, T.c19, T.c19 + 6, v3(-1, 0, 16), v3(-15.5, 0, 3.0), { face: v3(0, 0, 0) }); }
  if (t > T.boom && t < T.boom + 0.5) d.fx({ hop: (t - T.boom) / 0.45, hopHeight: 0.6 });
  d.face({ eyes: t > T.boom && t < T.boom + 1.5 ? 'wide' : blinkEyes(t, 4) });
  // the neighbours: pop up over the back fence when the scream wakes the street
  W.nbrs.forEach((v, i) => {
    const t0 = T.wake + i * 0.12, up = smooth(t0, t0 + 0.25, t);
    v.root.visible = t >= T.c11 && t < T.c12 && up > 0;
    if (!v.root.visible) return;
    v.root.position.copy(W.nbrAt[i]).add(v3(0, lerp(-2.5, W.nbrUp, easeOut(up)), 0)); v.root.rotation.y = yawTo(v.root.position, v3(0, 0, 0)) * 0.6;
    v.body('shock', t - t0, { loop: false }); v.face({ eyes: (i % 2) ? 'angry' : 'wide' });
  });
}

// ---- props ----
function propsAt(t) {
  const N = W.N;
  // the tank: blue until painted, black after; the paint line follows the roller
  N.paint(t < T.c4 ? 0 : t < T.c5 ? smooth(T.paint[0], T.paint[1], t) : 1);
  N.ice.grow(t >= T.c6 && t < T.c7 ? smooth(T.freeze - 0.2, T.freeze + 0.6, t) : 0);
  N.ice2.grow(t >= T.c6 && t < T.c7 ? smooth(T.freeze, T.freeze + 0.8, t) : 0);
  // the stall door: closed; bursts open for the lobster; open at the end
  const dOpen = t >= T.c22 && t < T.c24 ? smooth(T.leap[0] - 0.12, T.leap[0] + 0.05, t) * 1.55 : t >= T.c24 ? 1.45 * smooth(T.out[0] - 0.4, T.out[0], t) : 0;
  N.door.rotation.y = dOpen;
  N.knob.rotation.z = t < T.c21 ? 0 : -2.6 * smooth(T.crank[0], T.crank[1], t);
  // the shed door, the heater dial
  if (N.shedDoor) N.shedDoor.rotation.y = W.shedDoor0 + (t >= T.c19 ? 1.7 * smooth(T.shedOpen[0], T.shedOpen[1], t) : 0);
  N.heater.setNeedle(t < T.c22 ? 0 : t < T.c23 ? 1.25 * smooth(T.crank[0], T.crank[1], t) : t < T.right ? lerp(1.25, 0, smooth(T.c23 + 0.5, T.right, t)) + 0.06 * Math.sin(t * 9) * (1 - smooth(T.right - 0.3, T.right, t)) : 0);
  // the rod: lowered into the tank's top
  N.rod.visible = t >= T.c15 && t < T.c19;
  if (N.rod.visible) { N.rod.position.copy(W.rodCap(t)); N.rod.rotation.set(0, Math.PI / 2, 0); N.rod.led.material.emissiveIntensity = t > T.rod[1] ? 1.4 : 0.1; }
  // the kitchen: the pipe diagram, the egg
  N.pipeGrow(t >= T.c7 && t < T.c8 ? smooth(T.pipe[0], T.pipe[1], t) : t >= T.c8 ? 1 : 0);
  N.egg.visible = t >= T.egg && t < T.c11;
  if (N.egg.visible) { N.egg.position.copy(W.panP).add(v3(0, 0.14 + Math.max(0, 0.6 - (t - T.egg) * 6), 0)); N.egg.scale.setScalar(t - T.egg < 0.1 ? 0.6 : 1); }
  // the gas rig's coil shows from beat 12
  N.gas.visible = t >= T.c12 - 0.01 || t < 0;
}

// ---- particles: water, steam, breath, smoke, debris ----
function particles(t, cam) {
  const N = W.N, sl = [], dl = [], st = [];
  const emit = (arr, t0, t1, rate, fn, back = 3) => { const a = Math.max(t0, t - back), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const x = fn(k / rate, k); if (x) arr.push(x); } };
  const spray = N.sprayAt();
  // the shower: a spray of streaks (cold blue-white, warm white with steam)
  const sprayOn = (x) => (x < T.c1 || (x >= T.c5 && x < T.c7) || (x >= T.c8 && x < T.c12) || (x >= T.c20 && x < T.leap[0]) || x >= T.c24 - 0.01);
  emit(st, 0, T.end, 40, (t0, k) => (sprayOn(t0) ? { t0, from: spray.clone().add(v3((RN(k) - 0.5) * 0.7, 0, (RN(k + 1) - 0.5) * 0.7)), dir: v3((RN(k + 2) - 0.5) * 0.35, -1, (RN(k + 3) - 0.5) * 0.35).normalize(), speed: 9, len: 0.9, width: 0.05, dur: 0.6, color: t0 >= T.c6 && t0 < T.c7 ? '#bfe0ff' : '#e8f6ff', alpha: 0.7 } : null), 1);
  const warm = (x) => (x >= T.c5 && x < T.c6) || (x >= T.c8 && x < T.c12) || (x >= T.c20 && x < T.c24) || x >= T.c24;
  emit(sl, 0, T.end, 7, (t0, k) => (warm(t0) && sprayOn(t0) ? { t0, pos: spray.clone().add(v3((RN(k) - 0.5) * 2, -1.5 - RN(k + 1) * 3, (RN(k + 2) - 0.5) * 2)), vel: v3((RN(k + 3) - 0.5) * 0.8, 1, (RN(k + 4) - 0.5) * 0.8), rise: 1.6, size: 1.6, grow: 2.0, dur: 1.8, color: '#ffffff', alpha: 0.32 } : null));
  // the boil-over: steam off the tank, the gush over its lip onto you
  const lip = v3(N.tankBox.max.x, N.tankBox.max.y - 0.1, 0.2);
  emit(sl, T.boil - 0.3, T.c4, 10, (t0, k) => ({ t0, pos: v3((RN(k) - 0.5) * 2.4, N.tankBox.max.y + 0.2, (RN(k + 1) - 0.5) * 1.2), vel: v3((RN(k + 2) - 0.5), 2.0, (RN(k + 3) - 0.5)), rise: 2.5, size: 1.8, grow: 2.2, dur: 1.6, color: '#ffffff', alpha: 0.55 }));
  emit(st, T.pour - 0.1, T.fall + 0.2, 70, (t0, k) => ({ t0, from: lip.clone().add(v3(0.1, 0, (RN(k) - 0.5) * 1.4)), dir: v3(0.35 + RN(k + 1) * 0.2, -1, (RN(k + 2) - 0.5) * 0.2).normalize(), speed: 11, len: 1.6, width: 0.12, dur: 0.55, color: '#cfefff', alpha: 0.85 }), 1);
  emit(dl, T.pour, T.fall + 0.3, 30, (t0, k) => ({ t0, pos: H(W.you).add(v3((RN(k) - 0.5) * 1.2, 0, (RN(k + 1) - 0.5) * 1.2)), vel: v3((RN(k + 2) - 0.5) * 4, 3 + RN(k + 3) * 2, (RN(k + 4) - 0.5) * 4), dur: 0.8 }), 1);
  // the sun warming the black tank: shimmering wisps
  emit(sl, T.sun, T.c6, 6, (t0, k) => ({ t0, pos: v3((RN(k) - 0.5) * 2.4, N.tankBox.max.y + 0.2, (RN(k + 1) - 0.5) * 1.2), vel: v3(0, 1.4, 0), rise: 1.2, size: 1.3, grow: 1.8, dur: 1.5, color: '#ffffff', alpha: 0.28 }));
  // night breath
  emit(sl, T.c6, T.c7, 2.2, (t0, k) => { const c = k % 2 ? W.pal : W.you, h = H(c).add(v3(0, -0.5, 0)); const f = v3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y)); return { t0, pos: h.addScaledVector(f, 0.7), vel: f.multiplyScalar(1.4).add(v3(0, 0.3, 0)), rise: 0.4, size: 0.6, grow: 1.6, dur: 1.2, color: '#e8f2ff', alpha: 0.45 }; });
  // the egg sizzle, the blast of steam on him
  emit(sl, T.egg, T.c10, 14, (t0, k) => ({ t0, pos: W.panP.clone().add(v3((RN(k) - 0.5) * 0.8, 0.3, (RN(k + 1) - 0.5) * 0.8)), vel: v3(0, 1.2, 0), rise: 1, size: 0.6, grow: 1.6, dur: 1.0, color: '#ffffff', alpha: 0.4 }));
  emit(sl, T.blast - 0.05, T.c12, 26, (t0, k) => ({ t0, pos: spray.clone().add(v3((RN(k) - 0.5) * 0.6, -0.3, (RN(k + 1) - 0.5) * 0.6)), vel: v3((RN(k + 2) - 0.5) * 9, -6 + RN(k + 3) * 4, (RN(k + 4) - 0.5) * 9), rise: 3, size: 1.5, grow: 2.6, dur: 1.4, color: '#ffffff', alpha: 0.7 }));
  emit(st, T.blast - 0.05, T.c11, 60, (t0, k) => ({ t0, from: spray.clone().add(v3((RN(k) - 0.5) * 0.5, 0, (RN(k + 1) - 0.5) * 0.5)), dir: v3((RN(k + 2) - 0.5) * 0.9, -1, (RN(k + 3) - 0.5) * 0.9).normalize(), speed: 16, len: 1.6, width: 0.09, dur: 0.4, color: '#ffffff', alpha: 0.95 }), 1);
  // the gas: a faint shimmer of escaping gas before the match catches
  emit(sl, T.valve, T.boom, 9, (t0, k) => ({ t0, pos: N.gas.burnerAt().add(v3((RN(k) - 0.5) * 0.6, 0, (RN(k + 1) - 0.5) * 0.6)), vel: v3((RN(k + 2) - 0.5) * 2.5, 0.6, (RN(k + 3) - 0.5) * 2.5), rise: 0.3, size: 1.2, grow: 3.4, dur: 2.2, color: '#d7e9c8', alpha: 0.16 }));
  // the blast: smoke, debris (grass, sparks)
  if (t >= T.boom) {
    for (let j = 0; j < 22; j++) { const a = j * 0.9; sl.push({ t0: T.boom + 0.15 + (j % 4) * 0.05, pos: N.gas.burnerAt().add(v3(Math.cos(a) * 1.2, 1 + (j % 5) * 0.8, Math.sin(a) * 1.2)), vel: v3(Math.cos(a) * 6, 4 + RN(j) * 3, Math.sin(a) * 6), rise: 2.0, size: 3.5 + RN(j + 2) * 2, grow: 1.8, dur: 3.2, color: j % 3 ? '#3c3936' : '#6a625a', alpha: 0.7 }); }
    for (let j = 0; j < 30; j++) dl.push({ t0: T.boom, pos: N.gas.burnerAt().add(v3(0, 0.6, 0)), vel: v3((RN(j) - 0.5) * 16, 6 + RN(j + 1) * 9, (RN(j + 2) - 0.5) * 16), dur: 1.6 });
    // leaves off the hedge as you land
    for (let j = 0; j < 18; j++) sl.push({ t0: T.hedge, pos: v3(N.hedgeX - 1, 2 + RN(j) * 3, GASP().z + 1.2 + (RN(j + 1) - 0.5) * 3), vel: v3(-3 - RN(j + 2) * 4, 3 + RN(j + 3) * 3, (RN(j + 4) - 0.5) * 5), rise: -3.0, size: 0.35, grow: 0.2, dur: 1.6, color: '#3f7a2a', alpha: 1, spin: (RN(j) - 0.5) * 9, rot: RN(j) * 6 });
  }
  // the zap: smoke off you, then off your hair on the lawn
  emit(sl, T.zap, T.c19, 10, (t0, k) => ({ t0, pos: H(W.you).add(v3((RN(k) - 0.5) * 0.8, 0.5, (RN(k + 1) - 0.5) * 0.8)), vel: v3(0, 1.4, 0), rise: 1.3, size: 1.0, grow: 1.8, dur: 1.5, color: '#4a4744', alpha: 0.5 }));
  // the lobster: steam off him, the splash in the pool
  emit(sl, T.cook, T.c24, 14, (t0, k) => ({ t0, pos: W.pal.root.position.clone().add(v3((RN(k) - 0.5) * 1.6, 1 + RN(k + 1) * 4.5, (RN(k + 2) - 0.5) * 1.6)), vel: v3((RN(k + 3) - 0.5), 2.0, (RN(k + 4) - 0.5)), rise: 2.0, size: 1.4, grow: 2.0, dur: 1.4, color: '#ffffff', alpha: 0.5 }));
  if (t >= T.leap[1]) for (let j = 0; j < 40; j++) dl.push({ t0: T.leap[1], pos: W.poolLie.clone().add(v3((RN(j) - 0.5) * 3, 1.0, (RN(j + 1) - 0.5) * 3)), vel: v3((RN(j + 2) - 0.5) * 9, 7 + RN(j + 3) * 7, (RN(j + 4) - 0.5) * 9), dur: 1.3 });
  // the end: he comes out steaming
  emit(sl, T.c24, T.end, 12, (t0, k) => ({ t0, pos: W.pal.root.position.clone().add(v3((RN(k) - 0.5) * 1.8, 1.5 + RN(k + 1) * 4, (RN(k + 2) - 0.5) * 1.4)), vel: v3((RN(k + 3) - 0.5) * 0.6, 1.4, (RN(k + 4) - 0.5) * 0.6), rise: 1.6, size: 1.3, grow: 2.2, dur: 1.8, color: '#ffffff', alpha: 0.38 }));
  W.smoke.set(t, sl); W.drips.set(t, dl); W.str.set(t, st, cam);
}

// ---- shots (9:16; the action inside the frame, wide enough for bodies) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const RY = W.N.RY;
  add('pal_cold', 0, (u) => { const h = H(W.pal); return { pos: h.clone().add(v3(1.2 - u * 0.6, 0.9, 9.0 - u * 1.2)), look: h.clone().add(v3(0, -1.6, 0)), fov: 50 }; });
  add('fire', T.c1, (u) => ({ pos: v3(5.5 + u * 1.5, 7.5 + u, 21 - u * 1.5), look: v3(2.0, 6.6, 0), fov: 58 }));
  add('clever', T.c2, (u) => { const h = H(W.you); return { pos: h.clone().add(v3(4.0 - u * 0.6, -0.8, 11.0)), look: h.clone().add(v3(-1.2, -1.9, 0)), fov: 54 }; });
  add('boil', T.c3, (u) => ({ pos: v3(7.5, 8.0 - u * 1.4, 25 - u * 1.0), look: v3(5.5, 6.0 - u * 1.8, 2.5), fov: 60 }));
  add('paint', T.c4, (u) => ({ pos: v3(-8.5 + u * 1.0, 10.2, 12.5 - u), look: v3(1.0, 9.4, 1.0), fov: 58 }));
  add('better', T.c5, (u) => { const h = H(W.pal); return { pos: h.clone().add(v3(-1.0 + u * 0.6, 0.9, 9.0 - u * 0.8)), look: h.clone().add(v3(0, -1.5, 0)), fov: 50 }; });
  add('night', T.c6, (u) => ({ pos: v3(4.5, 6.5, 26 - u * 2), look: v3(4.2, 4.4, 3.5), fov: 60 }));
  add('diagram', T.c7, (u) => { const k = W.N.KX; return { pos: v3(k + 9.5 - u * 1.5, 6.5, 6.5 - u), look: v3(k + 1.5, 2.6, -5.2), fov: 50 }; });
  add('genius', T.c8, (u) => { const h = H(W.pal); return { pos: h.clone().add(v3(0.8, 0.9, 9.0 - u * 0.7)), look: h.clone().add(v3(0, -1.5, 0)), fov: 50 }; });
  add('egg', T.c9, (u) => { const k = KIT(); return { pos: k.clone().add(v3(8.5 - u * 0.6, 7.0, 6.0)), look: k.clone().add(v3(-1.2, 3.0, -2.2)), fov: 54 }; });
  add('blast', T.c10, (u) => { const h = H(W.pal); return { pos: h.clone().add(v3(-1.0, 0.2, 9.0 + u * 0.8)), look: h.clone().add(v3(0, -1.0, 0)), fov: 54 }; });
  add('street', T.c11, (u) => ({ pos: v3(-7.5 + u * 0.8, 5.2 + u * 0.6, 15 + u * 1.5), look: v3(-1.0, 5.2, -14), fov: 62 }));
  add('coil', T.c12, (u) => { const g = W.N.gas.burnerAt(); return { pos: g.clone().add(v3(-8.0 + u, 4.8, 8.5 - u)), look: g.clone().add(v3(1.2, 2.0, -0.5)), fov: 54 }; });
  add('match', T.c13, (u) => { const g = W.N.gas.burnerAt(); return { pos: g.clone().add(v3(-1.5 + u * 0.4, 4.2, 9.5 - u * 0.5)), look: g.clone().add(v3(1.8, 1.8, -0.4)), fov: 56 }; });
  add('boom', T.c14, (u) => { const g = W.N.gas.burnerAt(); return { pos: v3(g.x - 5, 6.5, 17 - u * 1.0), look: v3((g.x + W.N.hedgeX) / 2 + 0.5, 3.6, g.z + 0.6), fov: 60 }; });
  add('rod', T.c15, (u) => { const h = W.holeP; return { pos: h.clone().add(v3(6.0 - u * 0.5, 1.6, 10.5)), look: h.clone().add(v3(1.2, -1.8, 0)), fov: 56 }; });
  add('brilliant', T.c16, (u) => { const h = H(W.you); return { pos: h.clone().add(v3(6.0, -0.4, 6.0 - u * 0.6)), look: h.clone().add(v3(-0.8, -1.4, 0)), fov: 52 }; });
  add('dip', T.c17, (u) => { const h = W.holeP; return { pos: h.clone().add(v3(5.5 - u * 0.5, 0.8, 9.0)), look: h.clone().add(v3(1.6, -1.8, 0)), fov: 58 }; });
  add('zap', T.c18, (u) => { const t = T.c18 + u * (T.c19 - T.c18), k = smooth(T.zap + 0.3, T.landZ + 0.1, t); return { pos: v3(7.0 + u, lerp(8.5, 6.0, k), 21 - u * 1.2), look: lp3(v3(3.0, 8.6, 0.6), W.zapLand.clone().add(v3(2.0, 1.0, 1.1)), k), fov: 60 }; });
  add('shed', T.c19, (u) => { const h = W.N.heater.position; return { pos: h.clone().add(v3(4.0 - u * 1.5, 5.0, 15.5 - u * 3.5)), look: h.clone().add(v3(1.6, 2.5 - u * 1.2, 1)), fov: 54 }; });
  add('finally', T.c20, (u) => { const p = SHEDP(); return { pos: p.clone().add(v3(1.5, 5.2, 11.0 - u * 0.6)), look: p.clone().add(v3(0, 4.0, 0)), fov: 54 }; });
  add('crank', T.c21, (u) => { const h = H(W.pal); return { pos: h.clone().add(v3(-2.6 + u * 0.4, 0.8, 11.0 - u * 0.5)), look: h.clone().add(v3(0.5, -1.8, 0)), fov: 56 }; });
  add('lobster', T.c22, (u) => ({ pos: v3(-1.5, 8.5, 26 - u * 1.5), look: v3(-4.5, 3.0, 4), fov: 58 }));
  add('thermo', T.c23, (u) => { const d = W.N.heater.dial.getWorldPosition(v3()); return { pos: d.clone().add(W.heaterFwd.clone().multiplyScalar(4.6 - u * 0.8)).add(v3(0, 0.1, 0)), look: d, fov: 42 }; });
  add('end', T.c24, (u) => ({ pos: v3(3.2, 6.0, 21 - u * 2.5), look: v3(2.0, 4.0, 1.5), fov: 58 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t, tf, sh) {
  const cm = W.cm;
  if (sh === 'diagram') return cm.set({ mono: 1, contrast: 1.25, tint: '#9fc4ff', tintAmt: 0.25, only: [W.N.oven, W.N.stovePipe], keepSat: 1.3 });
  if (sh === 'match') { const k = smooth(T.valve, T.lit, t); return cm.set({ mono: 0.85 * k, contrast: 1.2, only: [W.you.root, W.N.match, W.fire2], keepSat: 1.2 }); }
  if (sh === 'boom') { if (tf < T.boom) return cm.set({ mono: 0.85, contrast: 1.2, only: [W.you.root], keepSat: 1.2 }); const r = easeOut(clamp((tf - T.boom) / 0.45)) * 1.6; if (r < 1.6) return cm.set({ mono: 0.85, contrast: 1.2, keepAmt: 0, burst: { at: W.N.gas.burnerAt(), r, soft: 0.1, ring: 0.6, ringColour: '#ffd27a' } }); return cm.set({ mono: 0 }); }
  if (sh === 'lobster' && tf >= T.cook) return cm.set({ mono: smooth(T.cook, T.cook + 0.12, tf), contrast: 1.3, only: [W.pal.root], keepSat: 1.4 });
  if (sh === 'thermo') { if (tf < T.right) return cm.set({ mono: 1, contrast: 1.2, only: [W.N.heater], keepSat: 1.25 }); const r = easeOut(clamp((tf - T.right) / 0.45)) * 1.6; if (r < 1.6) return cm.set({ mono: 1, contrast: 1.2, keepAmt: 0, burst: { at: W.N.heater.dial.getWorldPosition(v3()), r, soft: 0.1, ring: 0.5, ringColour: '#a6ffb8' } }); return cm.set({ mono: 0 }); }
  if (sh === 'night') { const k = smooth(T.freeze - 0.1, T.freeze + 0.4, t); return cm.set({ mono: 0.55 * k, tint: '#8fc0ff', tintAmt: 0.6, contrast: 1.1 }); }
  return cm.set({ mono: 0 });
}

// ---- VFX: fire, flames, fireball, lightning, the optical pass ----
function vfx(t, tf, sh, cam) {
  const N = W.N;
  // the fire on the tray (lit at "fire" until the cut to the paint)
  W.fire.set(t, t > T.fire && t < T.c4 ? smooth(T.fire, T.fire + 0.25, t) : 0, N.trayFireAt(), 1.7);
  // the match flame, the burner (blue), the pilot (tiny blue)
  W.fire2.set(t + 2, (t > T.c1 && t < T.fire + 0.6) || (t > T.lit && t < T.boom) ? 0.5 : 0, W.matchTip || v3(), 0.32);
  W.blue.set(t, sh === 'shed' || sh === 'thermo' ? (t > T.pilot - 0.6 || sh === 'thermo' ? 1 : 0.6) : 0, N.heater.pilotAt(), 0.26);
  W.blue2.set(t + 5, (sh === 'end' || sh === 'lobster') && false ? 1 : 0, v3(), 1);
  W.boomFire.set(t, T.boom, N.gas.burnerAt());
  { const age = t - T.boom, f = 1 - smooth(0.25, 0.75, age); W.boomFire.children.forEach((b) => { if (b.isMesh) { b.material.opacity *= f; b.visible = f > 0.02; } }); }
  // lightning: the tank's hole to your finger, then crackling round your body
  const zapOn = tf > T.zap && tf < T.zap + 0.5;
  W.bolts.forEach((b, i) => {
    b.mesh.visible = zapOn && Math.floor(tf * 30 + i) % 3 !== 0;
    if (!b.mesh.visible) return;
    const s = Math.floor(tf * 30) * 7 + i * 13, a = (s % 17) / 17 * 6.28, h = H(W.you);
    const from = i === 0 ? W.holeP.clone() : h.clone().add(v3(Math.cos(a) * 1.0, -1.5 + Math.sin(a) * 1.2, Math.sin(a) * 1.0));
    const to = i === 0 ? W.you.elbow[1].localToWorld(v3(0, -W.you.J.fa, 0)) : h.clone().add(v3(Math.cos(a + 2.5) * 1.1, -3.2 + Math.sin(a * 2) * 1.2, Math.sin(a + 2.5) * 1.1));
    b.update(from, to, { cameraPos: cam.position, seed: s + 1, widthStart: 0.12, widthEnd: 0.04 });
  });
  // the optical pass: impact frames (whole frames, keyed on the frame time), shockwaves, heat haze, chroma
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  if (tf >= T.boom && tf < T.boom + 1.9 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, N.gas.burnerAt(), cam); }
  if (tf >= T.zap && tf < T.zap + 1.9 / 60) { im.uImpactMode.value = 4; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, H(W.you), cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  if (sh === 'street') for (const k of [0, 1, 2]) sw(T.scream + k * 0.45, 0.6, 0.05, H(W.pal));
  if (sh === 'boom') sw(T.boom, 0.65, 0.08, N.gas.burnerAt());
  if (sh === 'zap') sw(T.zap, 0.45, 0.025, H(W.you));
  im.uHeatHaze.value = (sh === 'paint' && t > T.sun) ? 0.5 * smooth(T.sun, T.sun + 0.4, t) : (sh === 'boom' && t > T.boom) ? 0.6 * (1 - smooth(T.boom + 0.8, T.c15, t)) : (sh === 'lobster' && t > T.cook) ? 0.4 : 0;
  im.uChroma.value = (tf > T.zap && tf < T.zap + 0.25) ? 0.006 * (1 - (tf - T.zap) / 0.25) : (tf > T.boom && tf < T.boom + 0.25) ? 0.008 * (1 - (tf - T.boom) / 0.25) : 0;
}

function renderAt(t) {
  // the frame's own time (motion-blur sub-frames sample earlier t): impact frames, flashes and colour bursts key on it, so an
  // impact frame is a whole frame or none (no half-blended ghost of it)
  const tf = ctx.sub && ctx.pro ? t + ctx.pro.shutter * (ctx.sub.i / ctx.sub.N) : t;
  let sh = shotAt(W.shots, tf);
  const night = sh.name === 'night', inside = sh.name === 'diagram' || sh.name === 'egg';
  applyEnv(ctx, night ? ENV_NIGHT : inside ? ENV_IN : ENV_DAY);
  W.skyDay.visible = !night; W.skyNight.visible = night;
  W.pl.set({ strength: night ? 0.15 : 0.4 });
  W.N.kLight.intensity = inside ? 40 : 0; W.porch.intensity = night ? 34 : 0;
  W.N.yard.visible = !inside; W.N.kitchen.visible = inside;
  propsAt(t);
  posePal(t); poseYou(t); poseAnimals(t); W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, tf);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  posePal(t); poseYou(t); W.scene.updateMatrixWorld(true);
  particles(t, cam.position.clone());
  posePal(t); poseYou(t); poseAnimals(t); W.scene.updateMatrixWorld(true);
  vfx(t, tf, sh.name, cam);
  colourAt(t, tf, sh.name);
  W.skyDay.U.time.value = t; W.skyNight.U.time.value = t;
  const sk = (a, d, s) => (tf > a && tf < a + d ? s * (1 - (tf - a) / d) : 0);
  const shake = Math.max(sk(T.land, 0.3, 0.8), sk(T.boom, 0.7, 1.8), sk(T.hedge, 0.3, 0.7), sk(T.zap, 0.45, 1.2), sk(T.landZ, 0.3, 0.6), sk(T.blast, 0.3, 0.6), sk(T.leap[1], 0.3, 0.7));
  const fl = (a, d, s) => (tf >= a && tf < a + d ? s * (1 - (tf - a) / d) : 0);
  const flash = Math.max(fl(T.boom + 2 / 60, 0.2, 0.5), fl(T.zap + 2 / 60, 0.15, 0.35));
  const steady = ['diagram', 'thermo', 'rod', 'dip'].includes(sh.name);
  // shake keyed on the frame (one offset per frame, the same for every motion-blur sub-frame: no smeared doubles)
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake, q = Math.floor(tf * 60 + 1e-4), hn = (x) => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; sh = { ...sh, look: sh.look.clone().add(v3(hn(q * 1.31) * d, hn(q * 2.17 + 5) * d, hn(q * 0.73 + 9) * d * 0.5)) }; }
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: t > T.zap - 0.1 && t < T.zap + 0.5 ? '#dff2ff' : '#ffe2a8', shadowSpan: ['street', 'boom', 'night', 'fire', 'boil', 'lobster', 'zap', 'end'].includes(sh.name) ? 90 : 45, capT: tf, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep773', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'sleepy', 'bored', 'laugh', 'grin', 'nervous', 'scream', 'blink']);
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#f2c79a'); W.pal = mk(PAL, '#f0c7a2');
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.pal]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // the friend: bare chest and arms, a white towel round the waist, bare legs and feet
  const SK = [240, 199, 162];
  await retex(W.pal, (src) => {
    if (/UpperTorso|UpperArm|LowerArm|Hand/.test(src)) return (r, g, b) => (isSkin(r, g, b) ? null : SK.map((v) => v * (0.93 + 0.1 * lum(r, g, b))));
    if (/LowerTorso|UpperLeg/.test(src)) return (r, g, b, x, y, w, h) => { const st = Math.floor(y / h * 9) % 3 === 0 ? 0.9 : 1; return [246 * st, 246 * st, 242 * st]; };
    if (/LowerLeg|Foot/.test(src)) return (r, g, b) => (isSkin(r, g, b) ? null : SK);
    return null;
  });
  // his skin materials (for the lobster red)
  W.skinMats = []; W.lobster = new THREE.Color('#ff5a3c');
  W.pal.root.traverse((o) => { if (o.isMesh && o.material.userData.src && /Head|UpperTorso|Arm|Hand|LowerLeg|Foot/.test(o.material.userData.src) && !W.skinMats.includes(o.material)) W.skinMats.push(o.material); });
  W.pal.head.traverse((o) => { if (o.isMesh && !o.material.map && !W.skinMats.includes(o.material)) W.skinMats.push(o.material); });
  W.skin0 = W.skinMats.map((m) => m.color.clone()); W.skinE0 = W.skinMats.map((m) => m.emissive.clone());
  // hair: the friend's hidden under the ACNH shower cap; yours stands up after the zap
  const hairOf = (c) => { const out = []; c.root.traverse((o) => { if (o.isMesh && /hair/i.test(String(o.material.userData.src || '') + String(o.material.name))) out.push(o); }); return out; };
  await retex(W.you, () => null);
  hairOf(W.pal).forEach((o) => { o.visible = false; });
  W.youHair = hairOf(W.you); W.youHair.forEach((o) => { o.userData.y0 = o.position.y; });
  { const cap = await loadProp('cap_hat_showercap0', { height: 1 }); const c = W.pal; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const bb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) bb.expandByObject(o); });
    const cb = new THREE.Box3().setFromObject(cap), cw = cb.max.x - cb.min.x, hwid = bb.max.x - bb.min.x;
    const s = hwid * 1.18 / cw; cap.scale.setScalar(s);
    const top = v3((bb.min.x + bb.max.x) / 2, bb.max.y - (bb.max.y - bb.min.y) * 0.42, (bb.min.z + bb.max.z) / 2 - 0.05);
    c.head.add(cap); cap.position.copy(c.head.worldToLocal(top)); cap.scale.divideScalar(c.head.getWorldScale(v3()).x);
    cap.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); o.material.color.set('#ffd6e6'); } });
    W.cap = cap; console.warn('head box ' + JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))) + JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))) + ' cap scale ' + s.toFixed(2)); }
  // the sets
  const N = await heaterSets(scene); W.N = N;
  N.tankTopP = v3(0, N.tankBox.max.y, 0);
  W.holeP = v3(0.35, N.tankBox.max.y + 0.05, 0.1);
  W.rodCap = (t) => W.holeP.clone().add(v3(0, 3.2 - 3.2 * smooth(T.rod[0], T.rod[1], t), 0));
  // the ladder: stand on the step at the height that puts your hands at the tank
  // up on the stall's roof frame, on the slats in front of the tank (the ladder is how you got up there)
  W.ladFoot = v3(1.9, N.RY + 0.09, 2.2);
  // the cart: where you land, sitting in its bed
  { const b = new THREE.Box3().setFromObject(N.cart); W.cartSeat = b.getCenter(v3()).setY(b.min.y + (b.max.y - b.min.y) * 0.55 - W.you.m.hip * 0.55); }
  // the pool: where he lies
  { const b = N.poolBox; W.poolLie = b.getCenter(v3()).setY(b.max.y * 0.55); W.poolYaw = Math.PI / 2; }
  W.zapLand = v3(6.5, 0.42, 7.5);
  // the kitchen: the pan on the oven top
  { const b = N.ovenBox; W.panP = v3(N.KX - 0.7, b.max.y + 0.05, (b.min.z + b.max.z) / 2 + 0.3); N.pan.position.copy(W.panP).add(v3(0, -0.05, 0)); N.pan.rotation.y = -0.4; W.panHandle = W.panP.clone().add(v3(1.6, 0.25, 0.8)); }
  // the shed door handle, the heater's forward
  W.shedDoor0 = N.shedDoor ? N.shedDoor.rotation.y : 0;
  W.doorHandle = () => (N.shedDoor ? N.shedDoor.localToWorld(v3(0.7, 1.0, 0.05)) : v3(-12, 3, -4));
  W.heaterFwd = v3(Math.sin(N.heater.rotation.y), 0, Math.cos(N.heater.rotation.y));
  console.warn('shed box ' + JSON.stringify(N.shedBox.min.toArray().map((x) => +x.toFixed(1))) + JSON.stringify(N.shedBox.max.toArray().map((x) => +x.toFixed(1))) + ' shed door ' + !!N.shedDoor);
  // the villagers: Bill the duck in the yard; four neighbours behind the back fence
  await loadVillagers(['bill', 'bob', 'rolf', 'apollo', 'rosie']);
  const VU = 4.4;
  W.duck = makeVillager('bill', { unit: VU }); scene.add(W.duck.root);
  { const bb = new THREE.Box3().setFromObject(W.duck.root); console.warn('duck h ' + (bb.max.y - bb.min.y).toFixed(2) + ' rel ' + W.duck.man.relHeight); const b2 = new THREE.Box3().setFromObject(W.nbrs ? W.nbrs[0].root : W.duck.root); void b2; }
  W.nbrs = ['bob', 'rolf', 'apollo', 'rosie'].map((id) => { const v = makeVillager(id, { unit: VU }); scene.add(v.root); return v; });
  W.nbrAt = [v3(-13, 0, -23.5), v3(-9.2, 0, -23.5), v3(-5.6, 0, -23.5), v3(-2.0, 0, -23.5)]; W.nbrUp = 6.1 - VU * 0.62;
  // skies: Ponlai plates (clear day; the moonlit night of ep601)
  const day = [], nightP = [];
  for (let i = 0; i < 6; i++) day.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 });
  const ns = await loadPlate('/web/assets/ponlai/ghost01_sky.jpg');
  for (let i = 0; i < 4; i++) nightP.push({ tex: ns, yaw: i * 90 + 20, pitch: 22, fov: 62, aspect: 9 / 16, gain: 0.9 });
  W.skyDay = seaSky(scene, day, { gain: 1.0, sea: '#4d6f86', sky: '#7aa6d6' });
  W.skyNight = seaSky(scene, nightP, { gain: 1.0, sea: '#0c1428', sky: '#121c3a' });
  W.sunDirW = ENV_DAY.sunDir.clone().normalize();
  W.porch = new THREE.PointLight('#ffc98a', 0, 40, 1.6); W.porch.position.set(-4, 7.5, 6); scene.add(W.porch);
  // effects
  W.smoke = smoke(scene, 260); W.drips = drips(scene, 160); W.str = streaks(scene, 220);
  W.fire = flames(scene, { seed: 5 }); W.fire2 = flames(scene, { seed: 9 }); W.blue = flames(scene, { seed: 3 }); W.blue2 = flames(scene, { seed: 11 });
  W.blue.traverse((o) => { if (o.isMesh) o.material.color.set(new THREE.Color('#3d7bff').multiplyScalar(2.2)); if (o.isPointLight) o.color.set('#4a7dff'); });
  W.boomFire = fireball(scene); W.boomFire.scale.setScalar(0.42); W.boomFire.traverse((b) => { if (b.isMesh) { b.material.blending = THREE.AdditiveBlending; b.material.depthWrite = false; } });
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.8, 4.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2, 3].map(() => { const b = K.createLightningStrip(16, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; return b; });
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0012, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.you.root, W.pal.root, N.oven, N.stovePipe, N.match, N.heater, W.fire2]) W.cm.keep(o);
  { const L = []; W.pal.root.traverse((o) => { if (o.isMesh) L.push((o.material.userData.src || o.material.name || '?').split('/').pop()); }); console.warn('pal meshes ' + L.join(' ')); }
  console.warn('ep773 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ you: W.you.m, J: W.you.J, sx: W.you.sx, hair: W.youHair.length, skin: W.skinMats.length }));
  window.__ep773 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 46.4, T);
}
void noise1; void hopAt;
