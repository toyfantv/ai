// Remake of Kaikx3D's "Your crush wants to get in the pool with you so you build one" (YouTube Short dI8eFsPNYGE), on the reference's own
// audio (64.25 s, 9:16), beat for beat: one backyard cut open along z = 0, one camera that keeps moving. Set: engine/pool961.js, machines:
// engine/machines961.js, the water (the user: "use high quality water model"): engine/water961.js.
// Warm amber sun, vivid and clear; nights lit by string lights, windows and the pool's LEDs. Anti-ghosting: --samples 1, opaque water,
// everything pure in t.   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, rng } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { splashes } from '../engine/castle781.js';
import { puffs } from '../engine/beach873.js';
import { loadSet961, world, profile, floorY, outerY, xAt, LEDS, LV, SH, DP, X0, X1, ZB, LU, slideAt, slideTan, pf, std, tube, cyl } from '../engine/pool961.js';
import { excavator, tanker } from '../engine/machines961.js';
import { makeWater } from '../engine/water961.js';

let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = 0.95, DK = 0.42;
const AV = { her: 'farm_city_woman', you: 'farm_jake', nb: 'farm_city_man' };
const SUN = v3(-0.5, 0.62, 0.6);
const C0 = (c) => new THREE.Color(c);
const DAYE = { ...DAY, ...P({ top: '#2f6cc0', horizon: '#6f9ec6', haze: '#7ca2c2', sunColor: '#ffc98a', hemiSky: '#c6cee0', hemiGround: '#7a6040' }),
  sunDir: SUN, sunI: qn('sun', 3.0), sunDisc: 0, hemiI: qn('hem', 0.8), amb: 0.06, envI: 0.42, exposure: qn('ex', 1.25), bloom: 0, vig: 0, saturation: qn('sat', 1.0), contrast: 1.08, clarity: 0.3, bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const NIGHTE = { ...DAYE, ...P({ top: '#0b1430', horizon: '#241a2a', haze: '#1a1a2c', sunColor: '#c9a98c', hemiSky: '#5a6494', hemiGround: '#4a3424' }), sunI: qn('nsun', 0.55), hemiI: qn('nhem', 0.55), envI: 0.16, sunDir: SUN };

// ---- helpers (as ep896) ----
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.5, 0.5) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.4)) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al)), zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  arm.quaternion.copy(arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)))); c.elbow[sd].rotation.x = -phi;
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) { const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch; c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp; c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1; c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / c.q; }
function kneel(c, th = 0) { const m = c.m; for (const i of [0, 1]) { c.legs[i].rotation.x = th; c.knee[i].rotation.x = Math.PI / 2 - th; } c.hips.position.y = (m.thigh * Math.cos(th) + 0.32 * c.q) / c.q; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, a, b) => clamp((t - a) / (b - a));
const pop = (a, d = 0.16, o = 1.18) => (a < 0 ? 0 : a < d ? Math.max(1e-3, easeOut(a / d) * o) : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
function popG(g, t, t0, off = 1e9) { const s = t >= off ? 0 : pop(t - t0); g.visible = s > 0; if (s > 0) g.scale.set(1, s, 1); }

// poses: put(c, x, y, z, yaw), then the hands
function put(c, x, y, z, yaw = 0) { rs(c); c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.y = yaw; }
const H = { up: [1.1, 5.9, 0.6], wide: [2.2, 4.8, 0.4], hip: [1.15, 2.3, 0.25], hug: [-0.35, 3.2, 1.05], face: [0.35, 4.3, 1.1], chin: [0.2, 3.6, 1.1], fwd: [0.8, 3.1, 1.7], down: [1.1, 1.9, 0.25], wave: [1.4, 5.6, 0.6], work: [0.5, 2.2, 1.5], heart: [0.3, 3.1, 1.15] };
function hands(c, a, b = a, w = 0, t = 0) { c.root.updateMatrixWorld(true); [a, b].forEach((h, s) => { if (!h) return; const p = H[h] || h; reach(c, s, side(c, s, p[0], p[1] + w * Math.sin(t + s * 2.1), p[2]), h === 'hip' ? v3(0, 0.1, -1) : v3(0, -1, 0.2)); }); }
function walk(c, t, amp = 0.6, sp = 11) { legs(c, t * sp, amp); c.arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * Math.sin(t * sp) * amp * 0.9; c.elbow[i].rotation.x = -0.35; }); }
function go(c, A, B, t, t0, t1, amp = 0.6, sp = 11, yawEnd = null) { const u = arc(t, t0, t1), p = A.clone().lerp(B, u); put(c, p.x, p.y, p.z, u < 1 ? yawTo(A, B) : yawEnd ?? yawTo(A, B)); if (u < 1 && t > t0) walk(c, t, amp, sp); }
const FMAP = { happy: 'grin', pain: 'cry' };   // the pack's whole faces named happy / pain would win over the presets
const FACE = (c, n, t) => c.setFace(FMAP[n] || n, { blink: blinkAt(t, c.ph) });

// ---- the state of things ----
const nightAt = (t) => ((t >= 20.85 && t < 21.35) || (t >= 52.3 && t < 56.75) || t >= 60.62 ? 1 : 0);
const ledAt = (t) => (nightAt(t) && t > 55.35 ? (t < 55.75 ? [1, 0.15, 0.9, 0.3, 1][Math.floor((t - 55.35) / 0.08)] ?? 1 : 1) : 0);
const level = (t) => (t < 19.8 ? -20 : t < 22.9 ? lerp(DP + 0.05, DP + 0.9, arc(t, 19.8, 21.6)) : lerp(DP + 0.9, LV, easeInOut(arc(t, 22.9, 24.25))));
const front = (t) => lerp(-16, 16.5, arc(t, 4.35, 6.2));
const PUDDLE = v3(-16.6, 0.03, -3);

// ---- the cast ----
function poseHer(t) {
  const c = W.her, sh = Math.sin; let f = 'happy', look = null; c.root.visible = true; W.ring.visible = false; W.shades.visible = false;
  if (t < 1.6) { put(c, -6, 0, -6, 0.35); W.ring.visible = true; W.ring.position.set(-6, 2.15, -6); hands(c, [1.6, 3.0, 0.5], t < 0.35 ? [1.6, 3.0, 0.5] : 'wave', 0.25, t * 13); f = 'flirty'; look = W.camP; }
  else if (t < 6.4) c.root.visible = false;
  else if (t < 8.7) { put(c, -16.6, 0, -4, 1.1); hands(c, t < 7.3 ? 'heart' : 'face'); f = t < 7.3 ? 'happy' : 'shocked'; look = v3(-7, -2, -6); }
  else if (t < 13.35) { put(c, -16.6, 0, -4, 1.1); hands(c, 'hip'); f = 'neutral'; look = v3(-3, -3, -4); c.root.visible = t < 12.4; }
  else if (t < 15) { go(c, v3(-9.5, SH, -8.5), v3(-6.5, SH, -5.5), t, 13.4, 14.2, 0.45, 10, 0.2); if (t > 14.2) { hands(c, 'hug', 'chin'); look = W.camP; } f = t < 14.1 ? 'neutral' : 'bored'; }
  else if (t < 18) { put(c, -16.6, 0, -4, 1.0); hands(c, t < 16.5 ? 'hip' : 'heart'); f = t < 16.5 ? 'bored' : 'surprised'; look = v3(0, -3, -5); }
  else if (t < 18.9) { put(c, -5.2, SH + 0.5 * Math.abs(sh(t * 8)), -5, -0.2); hands(c, 'up', 'up', 0.2, t * 14); f = 'grin'; look = W.camP; }
  else if (t < 24.75) c.root.visible = false;
  else if (t < 26.8) { put(c, -15.4, 0, -4, 0.9); const g = t > 25.7; hands(c, g ? 'face' : 'hip'); f = g ? 'shocked' : t < 25.3 ? 'happy' : 'bored'; look = v3(-6, -1, -5); }
  else if (t < 29.3) c.root.visible = false;
  else if (t < 30.6) { put(c, -15.4, 0, -4, 0.7); hands(c, 'up', 'up', 0.2, t * 13); f = 'happy'; look = v3(-4, -1, -5); }
  else if (t < 32.05) { put(c, -13.75, 0.26, -4, 1.35); if (t < 31.15) { c.legs[0].rotation.x = -0.75 * sh(Math.PI * arc(t, 30.65, 31.2)); hands(c, 'wide'); f = 'nervous'; } else { c.root.position.x += 0.05 * sh(t * 55); hands(c, 'hug', 'hug', 0.06, t * 40); f = 'scared'; } look = v3(-8, -1, -3); }
  else if (t < 34.4) c.root.visible = false;
  else if (t < 38.3) { put(c, -8, SH, -5, t < 37.3 ? 0.4 : 0); hands(c, t < 37.3 ? 'wide' : 'up', t < 37.3 ? 'wide' : 'up', 0.15, t * 5); f = t < 34.9 ? 'happy' : t < 37.3 ? 'skeptic' : 'grin'; look = t < 37.3 ? v3(-5, -1, -2) : W.camP; }
  else if (t < 40.4) { const A = v3(-21.5, 0, -2.6), B = PUDDLE.clone().setY(0);
    if (t < 39.12) go(c, A, B, t, 38.2, 39.12, 0.55, 11);
    else { const u = arc(t, 39.12, 39.5); put(c, lerp(B.x, B.x - 0.7, easeOut(u)), 1.3 * sh(Math.PI * u), B.z, Math.PI / 2 - 0.5 * u); c.torso.rotation.x = -0.35 * u; const hy = lerp(c.m.hip, 0.62, u); c.hips.position.y = hy / c.q; c.legs.forEach((l, i) => { l.rotation.x = -(1.35 + 0.12 * i) * u; c.knee[i].rotation.x = 0.25 * u; }); if (u < 1) hands(c, 'up'); else hands(c, [1.3, 0.35, -0.9], [0.3, 2.9, 1.0]); }
    f = t < 39.12 ? 'happy' : t < 39.5 ? 'scream' : 'pain'; look = t > 39.5 ? W.camP : null; }
  else if (t < 41.45) { put(c, 16.5, 0, -15.5, -0.4); hands(c, 'hip'); f = 'neutral'; look = v3(-4, 1, -12); }
  else if (t < 43.4) { const u = arc(t, 42.0, 43.1), x = lerp(-15, -5.6, u); let y = DK; if (x > X0) { const i = Math.floor((x - X0) / 1.45); y = i < 4 ? lerp(-1.0 - (i - 1) * 0.85, -1.0 - i * 0.85, smooth(0.1, 0.5, ((x - X0) / 1.45) % 1)) : SH; if (i === 0) y = lerp(0.26, -1.0, smooth(0.1, 0.5, (x - X0) / 1.45)); } put(c, x, y, -4.2, Math.PI / 2); if (u > 0 && u < 1) walk(c, t, 0.4, 10); if (u >= 1) { c.root.rotation.y = 0.5; hands(c, 'up', 'wide'); look = W.camP; } f = 'smug'; }
  else if (t < 49.4) { put(c, 4, DK, -17.6, 0.05); if (t < 45.1) { hands(c, t < 44.1 ? 'hip' : 'face', [0.45, 5.1, 1.0]); f = t < 43.9 ? 'nervous' : 'pain'; look = W.camP; } else if (t < 47.4) { hands(c, 'hug', 'down'); f = t < 46.6 ? 'sad' : 'surprised'; look = v3(5, 10, -14); } else { hands(c, 'hip'); f = 'smug'; W.shades.visible = true; } }
  else if (t < 52.3) { put(c, -4.6, SH, -5, 0.5); hands(c, t < 51.6 ? 'hug' : 'up', t < 51.6 ? 'hug' : 'up', 0.06, t * 9); f = t < 50.4 ? 'nervous' : t < 51.6 ? 'surprised' : 'happy'; look = v3(28, 11, -14); c.root.visible = true; }
  else if (t < 54.25) { go(c, v3(-15, DK, -22), v3(-3.6, DK, -16.2), t, 52.5, 53.6, 0.5, 10, 0.1); if (t > 53.6) { hands(c, 'hip', [1.3, 3.2, 1.2]); f = 'skeptic'; look = v3(-4, -1, -6); } else f = 'neutral'; }
  else if (t < 56.75) { put(c, -4.4, DK, -15.6, 0); if (t > 55.4) { hands(c, 'heart', 'heart', 0.05, t * 8); f = t < 56.3 ? 'surprised' : 'happy'; } else { hands(c, 'hug'); f = 'neutral'; } look = v3(-4, -1, -5); }
  else if (t < 60.62) { put(c, -4.5, SH, -5.4, 1.2); hands(c, 'up', 'up', 0.2, t * 10); f = t < 59 ? 'surprised' : 'laugh'; look = v3(12, 3, -8); }
  else jump(c, t, -6.4, 'her');
  if (c.root.visible) { if (t >= 60.62) f = t < 61.4 ? 'flirty' : t < 62.5 ? 'grin' : 'happy'; FACE(c, f, t); if (look) lookAtP(c, look); }
  const b = smooth(43.45, 44.0, t) * (t < 47.45 ? 1 : 0); c.skin.forEach((m) => { m.color.copy(m.userData.c0).lerp(m.userData.c0.clone().multiply(W.burn), b); if (m.emissiveIntensity < 1) m.emissive.copy(m.color); });
}
// the last beat: the two on the deck, a run, a jump, in together
function jump(c, t, x, who) {
  const T0 = 61.35, T1 = 61.62, T2 = 62.06, z0 = -18.2, z1 = -14.9, z2 = who === 'her' ? -4.6 : -4.2; c.wet = false;
  const x1 = x; x = lerp(x - 1.6, x1, arc(t, T0, T2)); if (t < T0) { put(c, x, DK, z0, who === 'her' ? 0.7 : -0.7); hands(c, who === 'her' ? 'hip' : 'down', who === 'her' ? [0.9, 3.2, 1.2] : 'wave', 0.15, t * 9); }
  else if (t < T1) { const u = arc(t, T0, T1); put(c, x, DK, lerp(z0, z1, u), 0); walk(c, t, 0.9, 20); }
  else if (t < T2) { const u = arc(t, T1, T2); put(c, x, lerp(DK, LV - 2.6, u * u) + 3.4 * Math.sin(Math.PI * u), lerp(z1, z2, u), 0); c.legs.forEach((l, i) => { l.rotation.x = -1.2 * Math.sin(Math.PI * Math.min(1, u * 1.2)); c.knee[i].rotation.x = 1.5 * Math.sin(Math.PI * Math.min(1, u * 1.2)); }); hands(c, 'up', 'wide'); }
  else { const a = t - T2, y = a < 0.28 ? lerp(LV - 2.6, SH, easeOut(a / 0.28)) : SH + 0.12 * Math.abs(Math.sin((t - T2) * 3)); put(c, x, y, z2, who === 'her' ? 0.6 : -0.45); const j = who === 'her' ? 'you' : 'her'; void j;
    if (a < 0.7) hands(c, 'up', 'up', 0.25, t * 16); else { const s = c.sx[0] * Math.cos(c.root.rotation.y) * (who === 'her' ? 1 : -1) > 0 ? 0 : 1; c.root.updateMatrixWorld(true); const mid = v3(-4.75, y + 2.95 + 0.06 * Math.sin(t * 4), z2 + 1.1); reach(c, s, mid.clone().add(v3(who === 'her' ? -0.1 : 0.1, 0, 0))); reach(c, 1 - s, side(c, 1 - s, 1.6, 4.5 + 0.3 * Math.sin(t * 7), 0.8)); } lookAtP(c, v3(who === 'her' ? -3.1 : -6.4, y + 4.6, z2 + 3.6)); }
}

function poseYou(t) {
  const c = W.you, sn = Math.sin; let f = 'happy', look = null; c.root.visible = true; W.shovel.visible = false;
  const trunks = (t >= 54.25 && t < 56.75) || t >= 56.75; c.wear(trunks);
  if (t < 2) { put(c, 8, 0, -6, -0.35); hands(c, t < 1.5 ? 'hip' : 'chin', t < 1.5 ? 'hip' : 'down'); f = t < 1.5 ? 'surprised' : 'smug'; look = W.camP; }
  else if (t < 3.4) { const u = arc(t, 2, 3.2), x = lerp(8, -11, u); put(c, x, 0, -6, -Math.PI / 2); walk(c, t, 0.95, 17); c.root.position.y = 1.9 * Math.max(0, sn(Math.PI * arc(t, 2.35, 2.8))); f = 'focused'; }
  else if (t < 6.4) { const e = W.ex.position; put(c, e.x + 0.55, 3.55, e.z + 0.3, -Math.PI / 2); c.hips.position.y = 0.35 / c.q; c.legs.forEach((l, i) => { l.rotation.x = -1.5; c.knee[i].rotation.x = 1.4; }); hands(c, [0.8, 1.6, 1.4]); f = t < 4.3 ? 'grin' : 'focused'; }
  else if (t < 7.35) { put(c, -7, -5.2, -6, 0.25); W.shovel.visible = true; hands(c, 'hip', [1.5, 2.7, 0.9]); f = 'smug'; look = W.camP; }
  else if (t < 8.7) { const s = t < 8.1; put(c, -7 + (s ? 0.06 * sn(t * 50) : 0), -5.2, -6, 0.4); hands(c, s ? 'up' : 'hip', s ? 'face' : 'wide', 0.2, t * 12); f = s ? 'terrified' : 'bored'; look = s ? v3(2, 1, -6) : W.camP; }
  else if (t < 10) { go(c, v3(-9, SH, -5), v3(-1, SH, -5), t, 9.0, 9.9, 0.5, 12, 0.5); f = 'focused'; hands(c, 'fwd'); if (t < 9.2) c.root.position.y = lerp(-5.2, SH, arc(t, 8.8, 9.2)); }
  else if (t < 11.45) { put(c, -5, SH, -1.3, 0.3); kneel(c, 0.2); c.torso.rotation.x = 0.8; hands(c, [0.5, 0.5, 1.5], [0.5, 0.5, 1.5], 0.25, t * 13); f = 'focused'; }
  else if (t < 12.4) { put(c, -6, SH, -6, 0.9); hands(c, 'wide', 'wave', 0.3, t * 9); f = 'grin'; look = v3(2, 4, -3); c.root.visible = true; }
  else if (t < 13.35) { put(c, 11.1, DP, -5, Math.PI / 2 - 0.25); const k = sn(Math.PI * clamp(((t - 12.5) * 4) % 1)); hands(c, 'hip', [0.2, 3.7, 1.75 - 0.5 * k]); f = 'smug'; look = W.camP; }
  else if (t < 15) c.root.visible = false;
  else if (t < 15.5) { put(c, -8, SH, -5, 0); hands(c, 'hip'); f = 'angry'; look = W.camP; }
  else if (t < 18) { const x = t < 16.45 ? lerp(-10, 3, arc(t, 15.5, 16.4)) : lerp(-10, 9.5, easeInOut(arc(t, 16.55, 17.9))); put(c, x, floorY(x), -7, Math.PI * 0.75); walk(c, t, 0.4, 12); hands(c, 'work', [0.8, 3.8, 1.6], 0.8, t * 14); f = 'focused'; }
  else if (t < 18.9) { put(c, -8.8, SH, -5, 0.3); hands(c, 'hip', 'wide'); f = 'grin'; look = W.camP; }
  else if (t < 19.75) { put(c, -6.6, 0, -15.8, 1.6); hands(c, 'down', [0.2, 3.4, 1.7]); f = 'neutral'; look = v3(-4, 3, -16); }
  else if (t < 21.4) { put(c, 4.6, 0.26, -13.7, 0.35); hands(c, 'hip', t > 20.6 ? 'face' : 'hip'); f = t < 20.6 ? 'bored' : 'sleepy'; look = v3(8, -9, -8); }
  else if (t < 24.75) { if (t < 22.4) go(c, v3(4.6, 0, -15), v3(13.5, 0, -15.2), t, 21.4, 22.3, 0.5, 11, -0.3); else { put(c, 13.5, 0, -15.2, -0.4); hands(c, 'hip', t < 24.2 ? 'wave' : 'up', 0.25, t * 10); } f = t < 22.4 ? 'neutral' : 'grin'; look = t > 22.4 ? v3(4, 0, -10) : null; }
  else if (t < 26.8) c.root.visible = false;
  else if (t < 29.3) { put(c, -15.5, 0, -4.6, -2.3); c.torso.rotation.x = 0.3; legs(c, 0, 0, 0.2); hands(c, 'work', 'fwd', 0.35, t * 12); f = 'focused'; }
  else if (t < 30.6) { put(c, -18.5, 0, -3, 0.7); hands(c, 'hip'); f = 'smug'; look = W.camP; }
  else if (t < 32.05) c.root.visible = false;
  else if (t < 34.4) { put(c, -22.6, 0, -12, -0.1); hands(c, t < 33.7 ? 'hip' : 'heart', t < 33 ? [1.2, 3, 1.1] : 'hug'); f = t < 33.6 ? 'happy' : 'grin'; look = W.camP; }
  else if (t < 35.7) c.root.visible = false;
  else if (t < 38.3) { put(c, 3, 0.27, -14.1, 0); if (t < 37.2) { kneel(c, 0.15); c.torso.rotation.x = 0.75; hands(c, [0.4, 0.4, 1.7], [0.4, 0.4, 1.7], 0.3, t * 14); f = 'focused'; } else { hands(c, 'hip'); f = 'smug'; look = v3(0, 0, 0); } }
  else if (t < 40.4) c.root.visible = false;
  else if (t < 42) { if (t < 41.45) { put(c, -9, DK, -15.6, 1.2); kneel(c, 0.15); c.torso.rotation.x = 0.6; hands(c, [0.4, 0.5, 1.5], [0.4, 1.2, 1.5], 0.6, t * 18); } else { put(c, -14.6, DK, -9.6, 0.8); kneel(c, 0.15); c.torso.rotation.x = 0.45; hands(c, 'work', [0.5, 1.6, 1.6], 0.4, t * 16); } f = 'focused'; }
  else if (t < 43.4) { put(c, -14.6, DK, -9.6, 0.5); hands(c, 'hip'); f = 'smug'; look = W.her.root.position.clone().add(v3(0, 4, 0)); }
  else if (t < 44.9) c.root.visible = false;
  else if (t < 48.1) { put(c, 9.2, DK, -17, -0.9); const w = t > 45.4 && t < 47.2; hands(c, w ? 'up' : 'hip', w ? 'fwd' : 'hip', w ? 0.5 : 0, t * 14); f = w ? 'focused' : 'smug'; look = v3(5, 5, -18); }
  else if (t < 50.1) c.root.visible = false;
  else if (t < 52.3) { const z = lerp(-4, -13, arc(t, 50.3, 51.4)); put(c, 19.2, DK, z, t < 51.5 ? Math.PI / 2 : -0.5); if (t < 51.45) walk(c, t, 0.35, 10); hands(c, t < 51.5 ? 'work' : 'hip', t < 51.5 ? [0.5, 3.6, 1.6] : 'hip', t < 51.5 ? 0.8 : 0, t * 20); f = t < 51.5 ? 'focused' : 'smug'; look = t < 51.5 ? null : W.camP; }
  else if (t < 54.25) c.root.visible = false;
  else if (t < 56.75) { put(c, -1.2, floorY(-1.2), -11.2, t < 55.3 ? Math.PI : 0.2); c.root.position.y = SH; if (t < 55.3) { hands(c, [0.3, 1.9, 1.6], [0.3, 1.9, 1.6], 0.2, t * 12); f = 'focused'; } else { hands(c, 'wide', 'up'); f = 'grin'; look = W.camP; } }
  else if (t < 58.55) { put(c, 16.2, DK, -4.6, t < 58.1 ? Math.PI - 0.4 : 0.2); hands(c, 'work', [0.6, 4.2, 1.6], 0.6, t * 16); f = 'focused'; }
  else if (t < 59.0) { put(c, 18.2, 9.06, -9, -Math.PI / 2); hands(c, 'up', 'up', 0.2, t * 14); f = 'grin'; look = W.camP; }
  else if (t < 59.78) { const u = Math.pow(arc(t, 59, 59.78), 1.35), p = slideAt(u), n = slideTan(u); put(c, p.x, p.y, p.z, -Math.PI / 2); c.root.position.y = p.y - 0.2; c.root.rotation.x = Math.max(0, 0) ; c.hips.position.y = 0.62 / c.q; c.torso.rotation.x = -0.45 + Math.atan2(-n.y, -n.x) * 0.3; c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2 + Math.atan2(-n.y, -n.x); }); hands(c, [1.0, 4.6, 0.6], [1.0, 4.6, 0.6]); f = 'hysterical'; }
  else if (t < 60.62) { const a = t - 59.78, u = clamp(a / 0.16); put(c, lerp(8, 6.6, u), lerp(0.4, LV - 3.2, easeOut(u)) - (a < 0.45 ? 1.8 * sn(Math.PI * a / 0.45) : 0), -8, -0.2); legs(c, t * 8, 0.4, 0.1); hands(c, 'up', 'up', 0.25, t * 13); f = 'grin'; look = W.camP; }
  else { jump(c, t, -3.1, 'you'); f = t < 61.4 ? 'smug' : t < 62.5 ? 'laugh' : 'happy'; }
  if (c.root.visible) { FACE(c, f, t); if (look) lookAtP(c, look); }
  if (W.shovel.visible) { c.root.updateMatrixWorld(true); const h = c.elbow[1].localToWorld(v3(0, -c.J.fa, 0)); W.shovel.position.set(h.x, -5.2, h.z + 0.3); }
}
function poseNb(t) { const c = W.nb; c.root.visible = W.bino.visible = t > 47.5 && t < 50.4; if (!c.root.visible) return; put(c, 30.5, 8.4, -18.6, -0.25); hands(c, [0.32, 4.6, 0.85], [0.32, 4.6, 0.85]); FACE(c, 'neutral', t); c.root.updateMatrixWorld(true); W.bino.position.copy(c.head.getWorldPosition(v3()).add(v3(Math.sin(-0.25) * 0.62, qn('by', 0.55), Math.cos(0.25) * 0.62))); W.bino.rotation.y = -0.25 + 0.12 * Math.sin(t * 2); W.bino.rotation.x = 0.15; c.neck.rotation.x = 0.1; }

// ---- the camera: keys [t, target, distance, yaw, pitch, move time (0 = cut)] ----
const KEYS = [
  [0, [-6, 2.5, -6], 11.5, 0.12, 0.1, 0], [0.9, [-6, 2.6, -6], 10.6, 0.1, 0.09, 1], [1.15, [8, 2.6, -6], 11, 0.05, 0.08, 0.35],
  [2.0, [0, 0, -7], 37, 0, 0.22, 0.45], [3.4, [3, -1.5, -6], 36, -0.06, 0.2, 0], [4.3, [0, -2.5, -6], 38, 0, 0.2, 0.6],
  [6.4, [-8.2, -2.2, -5], 25, 0.1, 0.2, 0], [7.3, [-9, -2.4, -5], 21, 0.1, 0.2, 0.6], [8.7, [-2, -4, -5], 35, 0, 0.26, 0],
  [10, [-4, -4.6, -2], 22, 0.08, 0.28, 0], [11.45, [0, -3.5, -5], 40, 0, 0.24, 0], [12.45, [8, -6, -5], 22, -0.15, 0.18, 0],
  [13.35, [-7.5, -2.2, -6], 17.5, 0.08, 0.22, 0], [15, [-10, -2.4, -5], 22, 0.06, 0.2, 0], [15.5, [0, -4, -5], 41, 0, 0.24, 0.5], [18, [-7, -2.4, -5], 18, 0, 0.16, 0],
  [18.9, [-4, 2, -16], 11.5, 0.1, 0.16, 0], [19.75, [6.5, -5, -8], 27, -0.05, 0.3, 0], [21.4, [6, -1, -10], 34, -0.05, 0.22, 0.5], [21.9, [1, -1.5, -8], 41, 0, 0.2, 0],
  [24.75, [-10.5, -0.6, -4], 22, 0.08, 0.18, 0], [25.5, [-4, -2.6, -5], 35, 0.02, 0.24, 0.6], [26.8, [-17, 0, -5], 24, 0.12, 0.16, 0], [28.6, [-14, -1.8, -4], 27, 0.1, 0.16, 0.5], [29.3, [-3, -3, -5], 38, 0, 0.22, 0],
  [30.6, [-12.6, 0.6, -4], 17, -0.05, 0.16, 0], [32.05, [-25.2, 2.4, -12], 17, -0.06, 0.12, 0], [34.4, [-2, -2, -6], 36, 0, 0.24, 0], [35.7, [1, -1, -10], 23, 0, 0.34, 0], [37.2, [-2, -1.8, -8], 28, 0, 0.3, 0.5],
  [38.3, [-16.2, 1.0, -3], 17, 0.05, 0.14, 0], [40.4, [-2, -0.6, -8], 44, 0, 0.26, 0], [41.45, [-12, -1.4, -5], 22, 0, 0.2, 0], [42.45, [-9.2, -1.4, -5], 22, 0, 0.2, 0.6], [43.4, [4, 2.2, -16], 17.5, -0.06, 0.18, 0], [44.9, [5, 3.4, -16], 31, -0.04, 0.16, 0], [47.4, [4.4, 3.2, -17], 15, -0.05, 0.14, 0.4],
  [48.1, [30, 12.4, -17], 14, -0.05, 0.0, 0], [49.4, [-4.2, -1, -5], 18, 0.1, 0.2, 0], [50.2, [12, 1.5, -8], 40, -0.22, 0.22, 0.5], [51.6, [16.5, 3, -11], 20, -0.3, 0.12, 0.4],
  [52.3, [-5, 2, -14], 29, 0.05, 0.16, 0], [54.25, [-2.2, -2, -9], 22, 0.05, 0.18, 0], [55.35, [-3, -0.6, -9], 31, 0, 0.26, 0.6], [56.75, [12, 2.2, -8], 39, -0.12, 0.2, 0], [58.55, [12, 1.6, -8], 36, -0.1, 0.2, 0], [60.05, [5.5, -1, -8], 19, -0.1, 0.2, 0.4],
  [60.62, [-4.8, 2.6, -16], 20, 0.06, 0.16, 0], [61.4, [-4.8, 0, -8], 24, 0.02, 0.2, 0.5], [62.5, [-4.75, -1.2, -4], 15.5, 0.0, 0.1, 0.5], [63.4, [-4.75, -1.1, -4], 13.8, 0, 0.08, 1],
].map(([t, p, d, yaw, pitch, m]) => ({ t, p: v3(p[0], p[1] + (p[1] < 2 ? (d > 30 ? 3.4 : d > 20 ? 1.8 : 0.5) : 0), p[2]), d, yaw, pitch, m }));
function camAt(t) {
  let i = KEYS.length - 1; while (i > 0 && t < KEYS[i].t) i--;
  let S = { p: KEYS[0].p, d: KEYS[0].d, yaw: KEYS[0].yaw, pitch: KEYS[0].pitch };
  for (let k = Math.max(0, i - 3); k <= i; k++) { const K = KEYS[k]; if (k === Math.max(0, i - 3)) { S = K; continue; } const u = K.m ? easeInOut(arc(t, K.t, K.t + K.m)) : 1; S = { p: S.p.clone().lerp(K.p, u), d: lerp(S.d, K.d, u), yaw: lerp(S.yaw, K.yaw, u), pitch: lerp(S.pitch, K.pitch, u) }; }
  const K = KEYS[i], nx = KEYS[i + 1], push = !nx || nx.m === 0 ? 1 - 0.05 * arc(t, K.t + K.m, nx ? nx.t : 64.25) : 1;   // a slow push-in before a cut
  const dir = v3(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch));
  return { name: 'k' + i, pos: S.p.clone().addScaledVector(dir, S.d * push), look: S.p.clone(), fov: 50 };
}

// ---- the set, stage by stage ----
function setAt(t) {
  const w = W.w;
  W.ex.visible = t > 3.3 && t < 8.7; const xf = front(t); W.ex.position.set(t < 4.2 ? lerp(46, 6, easeOut(arc(t, 3.3, 4.2))) : t < 6.2 ? clamp(xf + 5.4, 6, 19.8) : 19.8, 0, -5);
  if (W.ex.visible) { const ph = (t - 4.3) * 3.2, dig = t > 4.2 && t < 6.25, bx = dig ? clamp(xf - 2.5, -11, 10) : W.ex.position.x - 12, by = dig ? lerp(4.5, outerY(bx) + 0.6, 0.5 - 0.5 * Math.cos(ph * 2)) : 4; W.ex.aim(bx, by); }
  let soil; if (t < 4.35) soil = () => 0; else if (t < 7.3) soil = (x) => outerY(x) * smooth(0, 3.2, xf - x);
  else if (t < 9.2) { const k = easeOut(arc(t, 7.35, 8.3)) * (1 - smooth(8.75, 9.15, t)); soil = (x, z) => outerY(x) + k * (2.3 * Math.exp(-((x + 7) ** 2 + (z + 6) ** 2) / 14) + 6 * Math.exp(-((x - 5) ** 2 / 46 + (z + 9) ** 2 / 50)) + 3.2 * Math.exp(-((z + 13.5) ** 2) / 5) + 0.35 * Math.sin(x * 1.9 + z) * Math.sin(z * 2.3)); }
  else soil = t < 12.42 ? (x) => outerY(x) : null;
  const key = soil ? (t < 4.35 ? 'a' : t < 9.2 ? t : 'b') : 'n'; if (W.soilKey !== key) { w.soil.set(soil); W.soilKey = key; }
  w.grass.pool.visible = t < 4.35; { const x = clamp(xf, -14, 14); w.lawn.visible = t < 6.2 && x < 13.9; w.lawn.scale.x = (14 - x) / 28; w.lawn.position.x = (14 + x) / 2; } w.grass.deck.visible = t < 40.9;
  w.outline.visible = t > 2.15 && t < 4.35; w.outline.scale.set(clamp(easeOut(arc(t, 2.15, 2.9)), 0.01, 1), 1, 1);
  const conc = t >= 12.42; LU.uMode.value = conc ? 1 : 0; LU.uWood.value = lerp(-15, 15, arc(t, 9.1, 10.0)); w.liner.visible = t > 9.1; LU.uRise.value = conc ? 5 : lerp(-11.5, 0.3, arc(t, 11.45, 12.4)); w.sec.visible = t > 11.4;
  LU.uPl.value = lerp(-16, 19, arc(t, 15.5, 16.4)); LU.uTi.value = lerp(-17, 17, easeInOut(arc(t, 16.5, 17.9)));
  w.form.visible = t > 9.9 && !conc; w.rebar.visible = t > 10 && !conc; w.rebar.children.forEach((g, i, a) => { g.visible = t > 10.05 + 1.3 * i / a.length; });
  popG(w.coping, t, 17.95);
  w.hose.visible = t > 18.4 && t < 21.9;
  W.tank.visible = t > 21.9 && t < 24.75; W.tank.position.set(lerp(-75, -3, easeOut(arc(t, 21.9, 22.85))), 0, -20.5); W.those.visible = t > 22.8 && t < 24.75;
  popG(w.filter, t, 27.35); w.pipes.visible = t > 28.4; w.pipes.scale.set(1, clamp(easeOut(arc(t, 28.4, 28.8)), 0.01, 1), 1);
  popG(w.heat, t, 32.55); w.fan.rotation.z = t * 14;
  w.skim.visible = t > 36.55; W.wet.visible = t > 37.8 && t < 40.6;
  w.deck.children.forEach((b, i, a) => { const s = pop(t - (40.6 + 0.85 * i / a.length), 0.1, 1.05); b.visible = s > 0; b.scale.set(Math.max(s, 0.01), 1, 1); }); w.lounge.visible = t > 41.45;
  popG(w.steps, t, 41.75);
  w.perg.visible = t > 45.5; w.posts.forEach((b, i) => { const s = clamp(easeOut(arc(t, 45.5 + i * 0.1, 45.75 + i * 0.1)), 0.01, 1); b.scale.y = s; b.position.y = 4.8 * s; }); w.beams.forEach((b, i) => { b.visible = t > 46.05 + i * 0.05; }); w.sail.visible = t > 46.6; w.sail.scale.x = clamp(easeOut(arc(t, 46.6, 46.95)), 0.01, 1);
  w.fence.children.forEach((b, i) => { const s = pop(t - 50.3 - i * 0.045, 0.14, 1.06); b.visible = s > 0; b.scale.y = Math.max(s, 0.01); b.position.y = 5 * Math.max(s, 0.01); });
  w.leds.visible = t > 54.9; popG(w.slide, t, 57.45); W.w.float.visible = t > 56.75; W.w.float.position.set(-1, LV + 0.05 * Math.sin(t * 2), -10); W.w.float.rotation.y = 2.6 + t * 0.1;
  W.w.string.visible = t > 47;
}
function fx(t) {
  const list = [], ev = [], str = [], dirt = [], dust = [], at = (x, z) => v3(x, LV, z);
  const spl = (t0, x, z, n, speed, up, size, crown, amp) => { list.push({ t0, at: at(x, z), n, speed, up, size, crown }); ev.push({ x, z, t0, amp }); };
  // wading rings
  const wade = (a, b, x, z) => { for (let k = Math.floor((t - 4.5) / 0.9); k <= t / 0.9; k++) { const q = k * 0.9; if (q > a && q < b) ev.push({ x, z, t0: q, amp: 0.05 }); } };
  wade(34.4, 38.3, -8, -5); wade(49.4, 52.3, -4.6, -5); wade(54.25, 56.75, -1.2, -11.2); wade(56.8, 60.6, -4.5, -5.4); wade(62.7, 65, -4.75, -4.4);
  spl(42.75, -8.5, -4.2, 30, 2.5, 5, 0.7, 0, 0.14); spl(42.98, -6.6, -4.2, 40, 3, 6, 0.5, 0, 0.16); spl(30.95, -12.6, -4, 14, 1.8, 4, 0.6, 0, 0.07);
  spl(59.72, 7.6, -8.5, 900, 8, 15, 0.85, 0.8, 0.6); spl(59.84, 7.2, -8.3, 300, 4, 18, 0.8, 0, 0.3);
  spl(61.98, -6.4, -4.8, 700, 7, 13, 0.8, 0.7, 0.55); spl(61.98, -3.1, -4.6, 700, 7, 13, 0.8, 0.7, 0.55); spl(62.08, -4.8, -5, 500, 4, 17, 0.75, 0, 0.3);
  // pours: the garden hose's trickle, the truck's big hose
  const L = level(t); if (t > 18.9 && t < 21.4) { str.push({ from: v3(8.3, 0.3, -12.7), vel: v3(0, 0, 3), r: 0.13, yEnd: L, t0: 19.4 }); for (let q = 19.9; q < Math.min(t, 21.4); q += 0.3) ev.push({ x: 8.3, z: -10.4, t0: q, amp: 0.06 }); }
  if (t > 22.75 && t < 24.6) { str.push({ from: v3(-1.6, 2.6, -13.2), vel: v3(8, 4, 5), r: 0.6, yEnd: L, t0: 22.85, t1: 24.25 });
    for (let q = 23.15; q < Math.min(t, 24.3); q += 0.1) { ev.push({ x: 4.6 + Math.sin(q * 31) * 0.5, z: -9.4, t0: q, amp: 0.22 }); const lq = level(q); list.push({ t0: q, at: v3(4.6, lq, -9.4), n: 26, speed: 4, up: 9, size: 1, crown: 0 }); } }
  W.water.set(t, { level: L, ev, list, str, show: t > 19.8 });
  // the water's colour: clear, then a week of algae, clear again; night and the LEDs
  const g = smooth(25.2, 26.1, t) * (1 - smooth(28.9, 29.6, t)), n = nightAt(t), led = ledAt(t), u = W.water.U, mix = (a, b) => a.clone().lerp(b, g);
  u.uSun.value.copy(SUN).normalize(); u.uSunCol.value.set('#ffc98a').multiplyScalar(n ? 0.28 : 1.7); u.uSky.value.set(n ? '#241a30' : '#b8cbe0'); u.uAbs.value.copy(mix(v3(0.13, 0.026, 0.013), v3(0.13, 0.06, 0.28))); u.uScat.value.copy(mix(v3(0.005, 0.13, 0.2), v3(0.1, 0.17, 0.015))).multiplyScalar(n ? 0.1 : 1);
  u.uDens.value = lerp(0.085, 0.22, g); u.uAmp.value = t < 22.5 ? 0.03 : t < 25 ? 0.2 : t > 59.8 && t < 60.62 ? 0.2 : t > 62 ? 0.16 : 0.11; u.uCaus.value = (n ? 0.5 + led : 0.85) * (1 - g * 0.8); u.uRay.value = (n ? 0.12 * led : 0.14) * (1 - g * 0.7); u.uAlgae.value = g; u.uLed.value = led * 0.5; W.water.show = 1;
  // dirt, dust
  for (let k = 0; k < 6; k++) { const q = 4.6 + k * 0.28; dirt.push({ t0: q, at: v3(Math.min(front(q) + 1, 11), -1, -5), n: 26, speed: 5, up: 10, size: 1.3, ring: false }); }
  for (let k = 0; k < 5; k++) dirt.push({ t0: 7.4 + k * 0.15, at: v3(-6 + k * 3, -2.5, -8), n: 24, speed: 5, up: 6, size: 1.5, ring: false });
  const R = rng(5), pf2 = (t0, x, y, z, n2, col, s = 1.6) => { for (let i = 0; i < n2; i++) dust.push({ t0: t0 + R() * 0.1, dur: 0.5 + R() * 0.4, pos: v3(x + (R() - 0.5) * 3, y, z + (R() - 0.5) * 2), vel: v3((R() - 0.5) * 7, 1 + R() * 2, (R() - 0.5) * 4), size: s * (0.5 + R()), color: col }); };
  pf2(7.6, 2, -5, -7, 16, '#a9774c', 2.2); 
  W.dirt.set(t, dirt); W.dust.set(t, dust);
  // leaves
  { const im = W.leaves, O = new THREE.Object3D(), rr = rng(77); let k = 0; if (t > 34.2 && t < 38.2) for (let i = 0; i < 46; i++) { const x0 = lerp(-11.5, 12, rr()), z0 = lerp(-12, -1, rr()), td = 34.2 + rr() * 1.1, ph = rr() * 9; let y = LV + 0.14 + Math.max(0, (td + 0.9 - t)) * 11, x = x0 + Math.sin(t * 0.8 + ph) * 0.25, z = z0; const s = smooth(37.1 + rr() * 0.2, 37.8, t); x = lerp(x, 3, s); z = lerp(z, -12.4, s); if (y > 11 || s > 0.97) continue; const air = y > LV + 0.3; O.position.set(x + (air ? Math.sin(t * 5 + ph) * 0.8 : 0), y, z); O.rotation.set(air ? t * 5 + ph : 0.08, ph + t * 0.3, air ? t * 3 : 0); O.scale.setScalar(0.75 + 0.4 * (ph / 9)); O.updateMatrix(); im.setMatrixAt(k++, O.matrix); } im.count = k; im.instanceMatrix.needsUpdate = true; }
  // the concrete's hose, hanging from above
  W.chose.visible = t > 11.4 && t < 12.42; { const x = lerp(-12.5, 12.5, arc(t, 11.45, 12.4)), yb = outerY(x) + 0.3; W.chose.position.set(x, 0, 0.75); W.cst.scale.y = (1 - yb) / 8; W.cst.position.y = (1 + yb) / 2; }
  return { n, led };
}

function dress() {
  const flat = (c, col, o = {}) => { const m = std({ color: col, roughness: 0.65, ...o }); m.userData.c0 = m.color.clone(); return m; };
  const each = (c, fn) => c.root.traverse((o) => { if (o.isMesh && !Array.isArray(o.material)) fn(o, o.material.name || ''); });
  W.her.skin = []; W.you.skin = [];
  { const c = W.her, sk = flat(c, '#e8b78f'), red = std({ color: '#d42a38', roughness: 0.55 }); c.skin.push(sk); c.headParts.forEach((h) => { const m = h.material; m.userData.c0 = m.color.clone(); if (!c.skin.includes(m)) c.skin.push(m); }); each(c, (o, n) => { if (/Sweater/.test(n)) o.visible = false; else if (/Torso/.test(n)) o.material = red; else if (/Arm|Hand|Leg|Foot/.test(n)) o.material = sk; }); }
  { const c = W.you, sk = flat(c, '#eab98f'), tee = std({ color: '#e6b02a', roughness: 0.8 }), jean = std({ color: '#3d5f92', roughness: 0.85 }), shoe = std({ color: '#f0ece4', roughness: 0.6 }), trunk = std({ color: '#2a7fd0', roughness: 0.7 }), swap = [];
    each(c, (o, n) => { if (/UpperTorso/.test(n)) swap.push([o, tee, sk]); else if (/LowerTorso/.test(n)) swap.push([o, jean, trunk]); else if (/UpperArm/.test(n)) swap.push([o, tee, sk]); else if (/LowerArm|Hand/.test(n)) swap.push([o, sk, sk]); else if (/UpperLeg/.test(n)) swap.push([o, jean, trunk]); else if (/LowerLeg/.test(n)) swap.push([o, jean, sk]); else if (/Foot/.test(n)) swap.push([o, shoe, sk]); });
    c.wear = (tr) => swap.forEach(([o, a, b]) => { o.material = tr ? b : a; }); c.wear(false); }
}

function renderAt(t) {
  const sh0 = camAt(t); let sh = sh0; { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.camP = sh.pos.clone(); setAt(t); poseHer(t); poseYou(t); poseNb(t);
  W.ring.rotation.set(Math.PI / 2, 0, 0); if (W.shades.visible) { W.her.head.updateWorldMatrix(true, false); }
  const { n, led } = fx(t); W.scene.updateMatrixWorld(true);
  applyEnv(ctx, n ? NIGHTE : DAYE); const w = W.w; w.sky.material.uniforms.uN.value = n; w.sky.material.uniforms.uT.value = t; w.sky.position.copy(sh.pos);
  const dark = t >= 52.3 && t < 55.35; w.bulbM.emissiveIntensity = n ? (dark ? 1.2 : 2.6) : 0.05; w.nightL.forEach((l) => { l.intensity = n ? (dark ? qn('nl', 62) : qn('nl', 62) * 1.6) : 0; }); w.home.glass.emissiveIntensity = n ? 1.1 : 0; w.nb.glass.emissiveIntensity = n ? 0.9 : 0;
  w.ledM.emissiveIntensity = led * 4; w.ledL.forEach((l) => { l.intensity = led * qn('ll', 26); });
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.up.set(0, 1, 0); cam.lookAt(sh.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  W.water.pre(); frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: 48, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep961', { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.2; camera.updateProjectionMatrix();
  { const st = document.createElement('style'); st.textContent = '#cap .pink { color: #ff5fc8; } #cap .green { color: #5dff6a; } #cap .yellow { color: #ffe23a; } #cap .red { color: #ff4a4a; } #cap .cyan { color: #4ff0ff; } #cap .purple { color: #c58bff; } #cap .orange { color: #ff9a2a; }'; document.head.appendChild(st); }
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1230px', webkitTextStroke: '13px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', fontWeight: '900' }); ctx.capFade = false;
  await loadAlti(['neutral', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'grin', 'bored', 'sleepy', 'flirty', 'scream', 'hysterical', 'cry', 'blink']);
  await loadSet961(); W.w = world(scene); ctx.sky.mesh && (ctx.sky.mesh.visible = false); U.skinGlow = 0.1;
  for (const [k, av] of Object.entries(AV)) { const c = makeCharacter({ avatar: av, alti: true, skin: k === 'her' ? '#e8b78f' : '#eab98f', caustic: false, scale: QS }); c.q = QS; c.ph = k === 'her' ? 0.7 : 0.3; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
    c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); W[k] = c; }
  dress(); W.burn = C0('#ff5a40').convertSRGBToLinear(); W.burn.setRGB(1, 0.36, 0.28);
  W.water = makeWater(ctx, { x0: X0, x1: X1, zb: ZB, profile, xAt, leds: LEDS });
  W.ex = excavator(); scene.add(W.ex); W.tank = tanker(); scene.add(W.tank);
  W.those = tube([v3(-6, 3, -18), v3(-5.6, 0.8, -16.4), v3(-4.6, 0.9, -15), v3(-3.2, 2.0, -14.2), v3(-1.5, 2.65, -13.15)], 0.62, std({ color: '#2b4f86', roughness: 0.5 }), 80, 18); scene.add(W.those);
  W.chose = new THREE.Group(); W.chose.add(tube([v3(3, 40, -3), v3(0.6, 18, -1.5), v3(0, 5, -0.4), v3(0, 0.6, -0.3)], 0.55, std({ color: '#2e3136', roughness: 0.7 }))); { const s = cyl(0.36, 8, std({ color: '#8e8a82', roughness: 0.9 }), 0, -3, -0.3); W.chose.add(s); W.cst = s; } scene.add(W.chose);
  W.ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.4, 20, 48), std({ color: '#ff9cc4', roughness: 0.3 })); W.ring.castShadow = true; scene.add(W.ring);
  W.shades = new THREE.Group(); { const m = std({ color: '#15151a', roughness: 0.15, metalness: 0.4 }); W.her.root.updateMatrixWorld(true); }
  { const c = W.her; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const hp = c.head.getWorldPosition(v3()); W.headP = hp; const m = std({ color: '#15151a', roughness: 0.12, metalness: 0.4 }); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.08), m); l.position.set(s * 0.27, 0.12, 0.64); const a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.7), m); a.position.set(s * 0.62, 0.2, 0.32); W.shades.add(l, a); } const br = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.08), m); br.position.set(0, 0.25, 0.64); W.shades.add(br); { const g = c.faceSheet.geometry; g.computeBoundingBox(); const b = g.boundingBox, hw = (b.max.x - b.min.x) / 1.25; W.shades.scale.set(hw, hw, hw); W.shades.position.set((b.max.x + b.min.x) / 2, (b.min.y + b.max.y) / 2 + 0.02, b.max.z - 0.62 * hw); } c.head.add(W.shades); }
  W.bino = new THREE.Group(); { const m = std({ color: '#202226', roughness: 0.4 }); for (const s of [-1, 1]) { const a = cyl(0.26, 0.8, m, s * 0.3, 0, 0.4); a.rotation.x = Math.PI / 2; W.bino.add(a); const g2 = cyl(0.21, 0.02, std({ color: '#6fa0d0', roughness: 0.05, metalness: 0.5 }), s * 0.3, 0, 0.81); g2.rotation.x = Math.PI / 2; W.bino.add(g2); } W.bino.scale.setScalar(0.75); scene.add(W.bino); }
  W.shovel = pf('shovel-997c4d'); scene.add(W.shovel);
  W.wet = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshPhysicalMaterial({ color: '#5b8aa6', roughness: 0.04, metalness: 0.3, clearcoat: 1 })); W.wet.rotation.x = -Math.PI / 2; W.wet.scale.set(1.3, 0.8, 1); W.wet.position.copy(PUDDLE).setY(0.1); W.wet.receiveShadow = true; scene.add(W.wet);
  { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.quadraticCurveTo(0.42, -0.1, 0, 0.5); s.quadraticCurveTo(-0.42, -0.1, 0, -0.5); const im = new THREE.InstancedMesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), std({ side: THREE.DoubleSide, roughness: 0.8 }), 60), cs = ['#d8742a', '#c2521e', '#e0a032', '#9a6a24'], R = rng(4); for (let i = 0; i < 60; i++) im.setColorAt(i, C0(cs[Math.floor(R() * 4)])); im.frustumCulled = false; im.castShadow = true; W.leaves = im; scene.add(im); }
  W.dirt = splashes(scene, 300, 1, { color: '#7d5230', emissive: '#000000', ei: 0, rough: 1, chunks: true }); W.dust = puffs(scene, 200);
  { const rim = new THREE.DirectionalLight('#ffd9b0', 0.5); rim.position.set(40, 60, -120); scene.add(rim, rim.target); }
  if (ctx.pro) ctx.pro.shutter = 0;
  window.__ep961 = { W, THREE, ctx };
  return expose(ctx, renderAt, 56.2, {});
}
