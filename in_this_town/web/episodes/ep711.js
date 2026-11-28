// OddTilt remake: "How did you invent the car?" (YouTube Short w-YKrZATwRw), ~43.5 s, 9:16, on the reference's own audio.
// A caveman pushes a boulder, piles rocks on a platform and rolls it on logs, carries the log that comes out the back
// round to the front, cuts four discs from a log and bores them, fits them to two axles under the platform, pushes the
// cart, drops an engine on it; his friend takes it out, the path bends and he hits a tree (fireball). A way to turn and
// stop sounds like too much work, so he buys a car on his phone; it drops from the sky; confetti.
// Timings: build/ep711/timeline.json (tools/ep711/prep.py: the reference's word times). Set kit: engine/inventcar.js.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, rng } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { meadow, boulder, cart, logRoll, disc, axle, hammer, engine, smoke, fireball, confetti, phone, PATH } from '../engine/inventcar.js';

let ctx, L;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const CAVE = 'farm_daniel', PAL = 'farm_omar';
const CAR_PF = 'family-crossover-suv-42027f';
const ENV = { ...DAY, ...P({ top: '#5f9be0', horizon: '#d6e9f5', haze: '#cfe2ee', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.55, 0.62, 0.55), sunI: 3.1, sunDisc: 0, hemiI: 1.0, amb: 0.22, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.02,
  clarity: 0.3, bounce: 0.4, fogNear: 260, fogFar: 1400, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (Episodes 401 / 501 / 604) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);   // a local point on the avatar, arms[1]'s side written as -x
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS };
}
// legs: a walk cycle (ph radians, amp) with a knee on the back swing; crouch (0..1)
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
// retexture a baked avatar's maps: rule(src) -> fn(r, g, b, x, y, w, h) => [r, g, b] | null
async function retex(c, rule) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (seen.has(m) || !m.map) continue; seen.add(m);
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; const fn = rule(src); if (!fn) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, w = cv.width, h = cv.height;
      for (let i = 0; i < a.length; i += 4) { const p = i / 4, r = fn(a[i], a[i + 1], a[i + 2], p % w, Math.floor(p / w), w, h); if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })()); } });
  await Promise.all(jobs);
}
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const isSkin = (r, g, b) => r > 120 && r > g * 1.08 && g > b * 1.02 && r - b > 30;
// a leopard print: rosettes on a jittered grid (pixel space), shaded by the source's own light
function leopard(seed) {
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (r, g, b, x, y, w) => {
    const cell = w / 11, gx = x / cell, gy = y / cell, ix = Math.floor(gx), iy = Math.floor(gy);
    let best = 9, br = 0, ang = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = ix + i + 0.2 + 0.6 * hash(ix + i, iy + j), cy = iy + j + 0.2 + 0.6 * hash(iy + j, ix + i + 9), rr = 0.2 + 0.14 * hash(ix + i + 3, iy + j + 5);
      const dx = (gx - cx) / (1 + 0.35 * hash(ix + i, iy + j + 2)), dy = gy - cy, d = Math.hypot(dx, dy) / rr;
      if (d < best) { best = d; br = hash(ix + i + 7, iy + j + 1); ang = Math.atan2(dy, dx) + br * 6.3; }
    }
    const shade = clamp(0.62 + lum(r, g, b) * 1.6, 0.6, 1.12);
    let col = [222, 168, 62];                                      // golden fur
    const gap = Math.sin(ang * 3) > 0.55;                          // rosettes are broken rings
    if (best < 1) col = br < 0.35 ? [52, 32, 16] : best > 0.58 && !gap ? [52, 32, 16] : best <= 0.58 ? [196, 128, 44] : col;   // solid spots, broken rings, ochre centres
    return col.map((v) => clamp(v * shade, 0, 255));
  };
}
const hide = (r, g, b, x, y) => { const v = clamp(0.55 + lum(r, g, b) * 1.5, 0.55, 1.15), n = 0.9 + 0.1 * Math.sin(x * 0.21) * Math.sin(y * 0.17); return [138 * v * n, 92 * v * n, 54 * v * n]; };

// ---- the timeline (seconds; the reference's word times) ----
const T = {
  pushA: [0, 3.05],
  turnB: 3.1, tapB: 4.2,
  rocks: [5.56, 5.76, 5.96, 6.2, 6.44],
  push0: 7.42, push1: 10.42, clever: 9.1, logOut: 10.6,
  pick0: 11.0, lift: 11.55, carry0: 11.85, carry1: 13.1, drop1: 13.55,
  chop: [14.38, 14.88, 15.36, 15.84], bore: [16.3, 16.66, 17.02, 17.38],
  axles: 18.55, fit: [18.9, 19.05, 19.2, 19.35], spin: [19.2, 20.2], lift0: 20.55, slide: [20.86, 21.55], set: 21.95,
  push2: [23.15, 25.55],
  engDrop: [26.25, 26.62], run: 27.0, fire1: [27.85, 28.5], spinDust: [27.3, 30.7],
  palIn: [28.55, 29.55], climb: [29.6, 30.15], fire2: [30.2, 30.7], go: 30.75, crash: 33.28,
  phone: 36.4, carDrop: [39.5, 39.78], party: 40.42, end: 43.5,
};
const CX0 = 6, PUSH_V = 0.8, CX1 = CX0 + PUSH_V * (T.push1 - T.push0);   // the cart on logs, then on wheels
const CX2 = CX1 + 3.0;                                                        // after the push on wheels (G)
const CY = 1.95;                                                              // the cart's origin above the ground (beams on logs / axles)
const TREE = v3(77, 0, 0);                                                    // the tree at the bend
const GO_A = 2 * ((TREE.x - 1.7 - 4.4) - CX2) / ((T.crash - T.go) ** 2);
const XE = CX0 + 15, ZE = 0.4, DROW = [-4.8, -1.6, 1.6, 4.8];                                                // the chopping spot
const BOULDER_R = 1.9;
const bx = (t) => -14 + 1.15 * clamp(t, 0, T.pushA[1]);                        // the boulder in shot A
// the cart's x at t (pure), the wheel angle
function cartX(t) {
  if (t < T.push0) return CX0;
  if (t < T.push1) return CX0 + PUSH_V * (t - T.push0);
  if (t < T.push2[0]) return CX1;
  if (t < T.push2[1]) { const u = (t - T.push2[0]) / (T.push2[1] - T.push2[0]); return CX1 + 3.0 * (u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.0); }
  if (t < T.go) return CX2;
  const u = t - T.go; return Math.min(CX2 + 0.5 * GO_A * u * u, TREE.x - 1.7 - 4.4);
}
const WR = 1.5;   // wheel radius
function wheelAngle(t) {
  let a = (cartX(t) - CX1) / WR;
  if (t > T.spinDust[0]) a += 9 * smooth(T.spinDust[0], T.spinDust[0] + 0.4, t) * (Math.min(t, T.go) - T.spinDust[0]) * (t < T.fire1[0] ? 0.5 : 1);
  return a;
}
// the rolling logs (shot C/D): rest x of each (world), and their roll
const LOG_REL = [-2.8, 0, 2.8], LOG_R = 0.9;
function logsAt(t) {
  const dx = cartX(Math.min(t, T.push1)) - CX0;
  return LOG_REL.map((r, i) => ({ x: CX0 + r + dx / 2, rot: -(dx / 2) / LOG_R, i }));
}
// the caveman's carry route (D): from behind the back log, round the front of the cart, to its front
const BACKLOG = () => logsAt(T.push1)[0].x;
const ROUTE = () => [v3(BACKLOG() - 1.7, 0, 0), v3(BACKLOG() - 0.6, 0, 5.0), v3(CX1 + 6.6, 0, 5.0), v3(CX1 + 8.6, 0, 1.2)];
function routeAt(u) {
  const R = ROUTE(), seg = []; let tot = 0; for (let i = 0; i < R.length - 1; i++) { const l = R[i].distanceTo(R[i + 1]); seg.push(l); tot += l; }
  let d = u * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = clamp(d / seg[i]); return { p: lp3(R[i], R[i + 1], k), dir: R[i + 1].clone().sub(R[i]).normalize(), dist: u * tot }; } d -= seg[i]; }
}
const FRONTLOG = () => v3(CX1 + 4.3 + 0.95, LOG_R, 0);

// ---- poses ----
function poseCave(t) {
  const c = W.cave; rs(c); c.root.visible = true;
  W.ham.visible = false; W.ph.visible = false;
  let fc = 'neutral', look = null, noBlink = false;
  if (t < T.turnB) {                                   // A: pushing the boulder
    const x = bx(t) - 3.2; place(c, v3(x, 0, 0), Math.PI / 2);
    legs(c, t * 5.2, 0.5, 0.18); c.torso.rotation.x = 0.55;
    const B = v3(bx(t), BOULDER_R, 0);
    reach(c, 0, B.clone().add(v3(-1.55, 0.55, -0.9)), v3(0, -1, -0.5)); reach(c, 1, B.clone().add(v3(-1.55, 0.55, 0.9)), v3(0, -1, 0.5));
    fc = t < 1.0 ? 'focused' : 'pain'; look = B.clone().add(v3(4, 2.5, 0));
  } else if (t < T.rocks[0] - 0.15) {                  // B: he straightens, turns, taps his head
    const x = bx(T.pushA[1]) - 3.2, k = smooth(T.turnB, T.turnB + 0.55, t);
    place(c, v3(x, 0, 0), lerp(Math.PI / 2, 0.45, k));
    c.torso.rotation.x = lerp(0.55, 0.02, k) + Math.sin(t * 2.1) * 0.02; legs(c, 0, 0, lerp(0.18, 0, k));
    const tap = smooth(T.tapB - 0.3, T.tapB, t);
    if (tap > 0) { reach(c, 1, c.root.localToWorld(xs(-1.45, 2.35, 0.1)), v3(-1, 0, -0.4), tap); reach(c, 0, c.root.localToWorld(xs(1.45, 2.35, 0.1)), v3(1, 0, -0.4), tap); c.torso.rotation.x -= 0.08 * tap; }
    fc = t < T.tapB - 0.2 ? 'neutral' : 'smug'; look = v3(x + 3, 4.6, 9);
  } else if (t < T.pick0) {                            // C: piling, then pushing the cart on logs
    const X = cartX(t), bar = W.cart.railWorld();
    if (t < T.push0 - 0.35) {
      const stand = v3(X - 5.9, 0, 1.4); place(c, stand, Math.PI / 2 - 0.25);
      legs(c, 0, 0, 0); c.torso.rotation.x = 0.04;
      const wave = smooth(T.rocks[0] - 0.1, T.rocks[0] + 0.15, t) * (1 - smooth(T.rocks[4] + 0.3, T.rocks[4] + 0.6, t));
      if (wave > 0) reach(c, 1, c.root.localToWorld(xs(-0.9, 4.2 + 0.3 * Math.sin(t * 9), 2.2)), v3(-0.4, -1, 0), wave);
      fc = t < T.rocks[2] ? 'focused' : 'happy'; look = v3(X, 4, 0);
    } else {
      const k = smooth(T.push0 - 0.35, T.push0, t), pushing = t < T.push1;
      const stand = lp3(v3(X - 5.9, 0, 1.4), v3(bar.x - 1.75, 0, 0), k);
      place(c, stand, lerp(Math.PI / 2 - 0.25, Math.PI / 2, k));
      legs(c, pushing ? (t - T.push0) * 5.0 : 0, pushing ? 0.42 * k : 0, 0.14 * k); c.torso.rotation.x = lerp(0.04, pushing ? 0.42 : 0.1, k);
      const up = t > T.clever && t < T.clever + 0.7 ? smooth(T.clever, T.clever + 0.15, t) * (1 - smooth(T.clever + 0.5, T.clever + 0.7, t)) : 0;
      reach(c, 0, bar.clone().add(v3(0, 0, -1.0)), v3(0, -1, -0.4), k);
      if (up > 0) reach(c, 1, c.root.localToWorld(xs(-1.1, 4.4, 1.2)), v3(-0.5, -1, 0)); else reach(c, 1, bar.clone().add(v3(0, 0, 1.0)), v3(0, -1, 0.4), k);
      fc = up > 0 || (t > T.clever && t < T.clever + 1.0) ? 'happy' : pushing ? 'focused' : 'surprised';
      look = t > T.push1 ? logsAt(t)[0].x !== undefined ? v3(BACKLOG(), 0.5, 0) : null : v3(X + 6, 3.5, 0);
    }
  } else if (t < T.chop[0] - 0.55) {                   // D: picks up the back log, carries it round the front, sets it down
    const R = ROUTE();
    if (t < T.carry0) {
      const k = smooth(T.pick0, T.pick0 + 0.25, t), lift = smooth(T.lift - 0.05, T.carry0, t);
      const crouch = smooth(T.pick0 + 0.1, T.lift - 0.1, t) * (1 - lift);
      const p0 = v3(W.cart.railWorld().x - 1.75, 0, 0); place(c, lp3(p0, R[0], k), Math.PI / 2);
      legs(c, 0, 0, crouch * 0.8); c.torso.rotation.x = 0.1 + 0.5 * crouch;
      const lg = W.logs[0].position;
      for (const s of [0, 1]) reach(c, s, lp3(v3(lg.x - 0.2, lg.y + 0.8, (s ? 1 : -1) * 1.0), v3(lg.x, lg.y, (s ? 1 : -1) * 1.0), 1), v3(0, -1, s ? 0.5 : -0.5), clamp(crouch * 2 + lift));
      fc = 'focused';
    } else if (t < T.carry1) {
      const u = easeInOut(clamp((t - T.carry0) / (T.carry1 - T.carry0))), r = routeAt(u);
      place(c, r.p, Math.atan2(r.dir.x, r.dir.z)); legs(c, r.dist * 0.9, 0.85, 0.08); c.torso.rotation.x = 0.12;
      const lg = W.logs[0].position;
      for (const s of [0, 1]) { c.root.updateMatrixWorld(true); reach(c, s, c.root.localToWorld(xs((s ? -1 : 1) * 1.05, 6.15 / QS * QS, 0.2)), v3(0, 0, -1)); }
      fc = 'focused'; void lg;
    } else {
      const p = ROUTE()[3], k = smooth(T.carry1, T.drop1, t);
      place(c, p, -Math.PI / 2 + 0.25); legs(c, 0, 0, 0.5 * Math.sin(k * Math.PI)); c.torso.rotation.x = 0.1 + 0.35 * Math.sin(k * Math.PI);
      const lg = W.logs[0].position;
      for (const s of [0, 1]) { const tgt = v3(lg.x + 0.15, lg.y + 0.75, (s ? 1 : -1) * 1.1); reach(c, s, tgt, v3(0, -1, s ? 0.4 : -0.4), 1 - smooth(T.drop1, T.drop1 + 0.2, t)); }
      fc = t > T.drop1 ? 'happy' : 'focused';
    }
  } else if (t < T.axles - 0.3) {                      // E: chop four discs from the log, then bore them
    W.ham.visible = true;
    const boring = t > T.bore[0] - 0.45;
    const bi = T.bore.findIndex((s) => t < s + 0.12), bx0 = XE + 3.6 + DROW[Math.max(0, bi < 0 ? 3 : bi - 1)], bx1 = XE + 3.6 + DROW[bi < 0 ? 3 : bi];
    const bxNow = bi <= 0 ? bx1 : lerp(bx0, bx1, smooth(T.bore[bi - 1] + 0.1, T.bore[bi] - 0.2, t));
    const sp = boring ? v3(bxNow + 0.4, 0, ZE + 1.0) : v3(XE + 5.5, 0, ZE + 0.2);
    const yaw = boring ? 0.05 : -Math.PI / 2 - 0.15;
    place(c, sp, yaw);
    // swing phase: 0 = up, 1 = strike; each strike at its time
    const S = boring ? T.bore : T.chop;
    let sw = 0; for (const s of S) { if (t > s - 0.42 && t < s + 0.25) sw = t < s - 0.12 ? smooth(s - 0.42, s - 0.2, t) * -1 : t < s ? -1 + 2 * easeOut((t - s + 0.12) / 0.12) : 1 - smooth(s + 0.05, s + 0.25, t); }
    const crouch = boring ? 0.62 : 0.12;
    legs(c, 0, 0, crouch); c.torso.rotation.x = boring ? 0.5 : 0.28;
    // the right arm with the hammer: up and back (sw -1) to forward and down (sw 1)
    const ar = c.arms[1]; ar.quaternion.identity();
    const raise = sw < 0 ? lerp(-0.7, -2.7, -sw) : lerp(-0.7, boring ? -0.55 : -1.0, sw);
    ar.rotation.set(raise, 0, boring ? 0.18 : 0.1); c.elbow[1].rotation.x = sw < 0 ? -0.5 * -sw : 0;
    reach(c, 0, c.root.localToWorld(xs(0.9, 2.4 + crouch * -0.6, 1.2)), v3(0.5, -1, 0));
    fc = sw > 0.6 ? 'angry' : 'focused';
  } else if (t < T.push2[0] - 0.35) {                  // F: he conducts the assembly
    place(c, v3(CX1 - 6.5, 0, 6.5), Math.PI / 2 + 0.35); legs(c, 0, 0, 0); c.torso.rotation.x = 0.02;
    const g = Math.sin(t * 2.4);
    reach(c, 1, c.root.localToWorld(xs(-1.7, 3.6 + 0.25 * g, 1.6)), v3(-0.3, -1, 0)); reach(c, 0, c.root.localToWorld(xs(1.4, 3.0 - 0.2 * g, 1.4)), v3(0.3, -1, 0));
    fc = t < T.set ? 'surprised' : 'happy'; look = v3(CX1, 1.8, 3);
  } else if (t < T.run - 0.1) {                        // G: pushing the cart on wheels; tired
    const X = cartX(t), bar = W.cart.railWorld(), pushing = t > T.push2[0] && t < T.push2[1];
    place(c, v3(bar.x - 1.75, 0, 0), Math.PI / 2);
    legs(c, pushing ? (t - T.push2[0]) * 4.2 : 0, pushing ? 0.38 : 0, 0.16); c.torso.rotation.x = pushing ? 0.5 : 0.3;
    reach(c, 0, bar.clone().add(v3(0, 0, -1.0)), v3(0, -1, -0.4)); reach(c, 1, bar.clone().add(v3(0, 0, 1.0)), v3(0, -1, 0.4));
    fc = t < T.push2[1] - 0.3 ? 'sleepy' : t < T.engDrop[0] ? 'bored' : 'shocked'; void X;
    if (t > T.engDrop[0]) look = v3(cartX(t), 9, 0);
  } else if (t < T.crash + 0.2) {                       // H-J: he jumps back from the engine, watches the friend go
    const back = smooth(T.run - 0.1, T.run + 0.35, t);
    const p = lp3(v3(CX2 - 5.6, 0, 0.6), v3(CX2 - 5.2, 0, 6.4), back);
    place(c, p, lerp(Math.PI / 2, Math.PI / 2 - 0.2, back));
    const hop = Math.sin(clamp((t - T.run + 0.1) / 0.45) * Math.PI);
    legs(c, 0, 0, 0.2 * hop); c.root.position.y = 0.9 * hop; c.torso.rotation.x = -0.1 * hop;
    if (t < T.go + 0.2) { reach(c, 0, c.root.localToWorld(xs(1.1, 4.0, 1.3)), v3(0.4, -1, 0), 0.8 * hop + 0.2 * (t < T.palIn[0] ? 1 : 0)); }
    fc = t < T.fire1[1] ? 'surprised' : t < T.go ? 'neutral' : t < T.crash - 0.1 ? 'nervous' : 'shocked';
    look = t < T.palIn[0] ? v3(cartX(t), 5, 0) : t < T.go ? H(W.pal) : v3(cartX(t), 4, 0);
  } else if (t < 36.1) {                                // K: the face: hands to his cheeks, then the thought
    place(c, v3(CX2 - 5.2, 0, 6.4), 0.1); legs(c, 0, 0, 0); c.torso.rotation.x = 0.03;
    const cheeks = smooth(33.4, 33.7, t) * (1 - smooth(34.6, 35.0, t)), open = smooth(34.7, 35.1, t);
    c.root.updateMatrixWorld(true); const hd = H(c);
    if (cheeks > 0) for (const s of [0, 1]) reach(c, s, hd.clone().add(c.root.localToWorld(xs((s ? -1 : 1) * 0.95, -0.55, 0.55)).sub(c.root.position)), v3((s ? -0.6 : 0.6), -1, 0.3), cheeks);
    if (open > 0) { reach(c, 1, c.root.localToWorld(xs(-1.9, 2.9, 1.6)), v3(-0.4, -1, 0.2), open); reach(c, 0, c.root.localToWorld(xs(1.9, 2.9, 1.6)), v3(0.4, -1, 0.2), open); }
    fc = t < 34.7 ? 'shocked' : 'skeptic'; look = t < 34.7 ? v3(c.root.position.x + 1, 4.7, 20) : v3(c.root.position.x - 6, 6, 18);
  } else {                                              // L-N: the phone, the car, the party
    place(c, v3(CX2 - 5.2, 0, 6.4), 0.12); legs(c, 0, 0, 0); c.torso.rotation.x = 0.02 + Math.sin(t * 2) * 0.01;
    const ph = smooth(T.phone - 0.3, T.phone, t);
    W.ph.visible = ph > 0.05;
    if (t < T.party) {
      reach(c, 1, c.root.localToWorld(xs(-0.35, 3.3, 1.55)), v3(-0.5, -1, 0), ph);
      const tap = t > 37.0 && t < 38.9 ? 0.06 * Math.max(0, Math.sin(t * 16)) : 0;
      reach(c, 0, c.root.localToWorld(xs(0.15, 3.45 + tap, 1.5)), v3(0.5, -1, 0), smooth(36.8, 37.0, t) * (1 - smooth(38.95, 39.2, t)));
      fc = t < 37.0 ? 'neutral' : t < 39.0 ? 'bored' : t < T.carDrop[1] ? 'smirk' : 'surprised';
      look = t < 39.3 ? W.ph.getWorldPosition(v3()) : v3(W.carPos.x, 4, W.carPos.z);
    } else {
      const k = smooth(T.party, T.party + 0.25, t), w = Math.sin((t - T.party) * 9);
      reach(c, 1, c.root.localToWorld(xs(-1.6 - 0.3 * w, 6.4, 0.6)), v3(-1, 0, 0), k);
      reach(c, 0, c.root.localToWorld(xs(1.5 + 0.3 * w, 6.2, 0.6)), v3(1, 0, 0), k);
      c.root.position.y = 0.35 * Math.max(0, Math.sin((t - T.party) * 7)) * (1 - smooth(42.4, 42.9, t));
      fc = t < 41.4 ? 'laugh' : 'happy'; look = v3(c.root.position.x + 4, 5.2, 26);
    }
  }
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2, { noBlink });
}
function posePal(t) {
  const c = W.pal; rs(c);
  c.root.visible = t > T.palIn[0] - 0.2 && t < T.crash + 0.05;
  if (!c.root.visible) return;
  const X = cartX(t), seat = W.cart.localToWorld(v3(-3.25, W.cart.top, 0));
  if (t < T.climb[0]) {
    const u = clamp((t - T.palIn[0] + 0.2) / (T.palIn[1] - T.palIn[0] + 0.2)), p = lp3(v3(CX2 + 11, 0, 4.4), v3(seat.x, 0, 4.0), easeInOut(u));
    place(c, p, u < 0.95 ? -Math.PI / 2 : lerp(-Math.PI / 2, Math.PI, smooth(0.95, 1, u)));
    legs(c, u * 15, u < 0.97 ? 0.6 : 0, 0); c.torso.rotation.x = 0.06;
    face(c, 'grin', t, 0.6); lookAtP(c, v3(X + 1, 4, 0), 0.8);
  } else if (t < T.climb[1]) {
    const u = clamp((t - T.climb[0]) / (T.climb[1] - T.climb[0])), arc = Math.sin(u * Math.PI);
    place(c, v3(seat.x, lerp(0, seat.y - c.m.hip * 0.62, easeInOut(u)) + arc * 1.4, lerp(4.0, 0, easeInOut(u))), lerp(Math.PI, Math.PI / 2, smooth(0.4, 1, u)));
    legs(c, 0, 0, 0.5 * arc); c.torso.rotation.x = 0.3 * arc;
    face(c, 'happy', t, 0.6);
  } else {                                              // sitting on the deck, legs out in front, hands on the deck behind
    place(c, v3(seat.x, seat.y + c.m.legT - c.hipY * QS + c.hipY * QS - c.m.foot * 0 , seat.z), Math.PI / 2);
    c.root.position.y = seat.y + c.m.legT - c.hipY * QS;
    c.legs.forEach((l) => { l.rotation.x = -1.5; }); c.torso.rotation.x = -0.12;
    W.cart.updateMatrixWorld(true);
    const crash = t > T.crash - 0.35;
    if (!crash) { reach(c, 0, W.cart.localToWorld(v3(-4.2, W.cart.top + 0.1, -1.4)), v3(0, -1, -0.5)); reach(c, 1, W.cart.localToWorld(v3(-4.2, W.cart.top + 0.1, 1.4)), v3(0, -1, 0.5)); }
    else { reach(c, 0, c.root.localToWorld(xs(1.4, 7.2, 0.4)), v3(1, 0, 0)); reach(c, 1, c.root.localToWorld(xs(-1.4, 7.2, 0.4)), v3(-1, 0, 0)); }
    c.root.position.y += (t > T.go ? 0.08 * Math.abs(Math.sin(t * 23)) : 0);
    face(c, crash ? 'scream' : t > T.go + 1.4 ? 'nervous' : 'laugh', t, 0.6);
    lookAtP(c, t > T.go + 1.2 ? TREE.clone().setY(8) : v3(X + 20, 5, 0), 0.8);
  }
}

// ---- the props ----
function propsAt(t) {
  const X = cartX(t), cr = W.cart;
  cr.visible = t >= T.rocks[0] - 0.3 && t < T.crash + 0.05;
  // the cart lifts while the wheels slide under it (F)
  const lift = smooth(T.lift0, T.slide[0], t) * (1 - smooth(T.slide[1], T.set, t));
  cr.position.set(X, CY + 2.1 * lift, 0);
  // suspension: the engine landing, the engine running
  const land = t > T.engDrop[1] ? Math.exp(-(t - T.engDrop[1]) * 7) * Math.sin((t - T.engDrop[1]) * 26) * 0.12 : 0;
  cr.position.y -= land;
  cr.rotation.z = t > T.go ? -0.015 : 0; cr.rotation.x = t > T.run && t < T.go ? 0.006 * Math.sin(t * 40) : 0;
  // the boulder of shot A, then on the deck
  for (const [i, r] of W.rocks.entries()) {
    const ti = T.rocks[i];
    if (t < T.engDrop[0] - 0.4) {
      if (r.parent !== cr.deck) cr.deck.add(r);
      const fall = clamp((t - ti) / 0.32), y0 = r.userData.rest.y;
      r.visible = t > ti - 0.01;
      r.position.set(r.userData.rest.x, y0 + 14 * (1 - fall) ** 2 + (fall >= 1 ? Math.exp(-(t - ti - 0.32) * 12) * Math.abs(Math.sin((t - ti - 0.32) * 20)) * 0.35 : 0), r.userData.rest.z);
      r.rotation.copy(r.userData.rot);
    } else {                                            // unloaded beside the cart (they would be under the engine)
      if (r.parent !== W.scene) W.scene.add(r);
      r.visible = true; r.position.copy(r.userData.ground); r.rotation.copy(r.userData.rot);
    }
  }
  W.boulderA.visible = t < T.rocks[0] - 0.15;
  { const x = bx(t); W.boulderA.position.set(x, BOULDER_R * 0.9, 0); W.boulderA.rotation.set(0, 0, -(x + 14) / BOULDER_R); }
  // the logs under the cart (C, D), the carried one, then the cut logs
  const LS = logsAt(t);
  W.logs.forEach((lg, i) => {
    lg.visible = t > T.rocks[0] - 0.3 && t < T.axles - 0.3;
    lg.position.set(LS[i].x, LOG_R, 0); lg.rotation.set(0, 0, LS[i].rot);
  });
  // E: the chopping log (shortens a disc a strike) and the discs
  const cut = T.chop.filter((s) => t > s).length;
  W.chopLog.visible = t > T.chop[0] - 1.0 && t < T.axles - 0.3;
  const CL = 5.4 - cut * 0.55; W.chopLog.scale.set(1, 1, CL / 5.4); W.chopLog.position.set(XE + 3.6 - CL / 2 - 0.3, WR, ZE - 1.2);
  W.discs.forEach((d, i) => {
    const ts = T.chop[i], rowX = XE + 3.6 + DROW[i], rest = v3(rowX, d.th / 2, ZE + 3.3);
    d.hole(smooth(T.bore[i] - 0.02, T.bore[i] + 0.08, t));
    if (t < T.axles - 0.3) {
      d.visible = t > ts && t > T.chop[0] - 1.0;
      const u = clamp((t - ts) / 0.42), from = v3(XE + 3.6 - (5.4 - i * 0.55) - 0.3 + 0.3 * 0, WR, ZE - 1.2);
      // pop off the log's near end, arc out and land flat
      const end = v3(W.chopLog.position.x + CL / 2 + 0.25 + 0.55 * 0, WR, ZE - 1.2); void from;
      const p = lp3(end, rest, easeOut(u)); p.y = lerp(WR, rest.y, u) + Math.sin(u * Math.PI) * 1.8;
      d.position.copy(p); d.rotation.set(lerp(0, 0, u), 0, lerp(Math.PI / 2, 0, easeOut(u)));
      if (u >= 1) d.position.y = rest.y;
    } else {
      // F: on the ground in front of the cart, then onto the axles, then under the cart
      d.visible = true;
      const ax = i < 2 ? 0 : 1, sideZ = i % 2 ? 1 : -1;
      const g0 = v3(CX1 + (ax ? 2.9 : -2.9) + sideZ * 1.6, d.th / 2, 9.6 + (i % 2 ? 2.4 : -2.4));
      const on = W.assemblyAt(ax, t).clone().add(v3(0, 0, sideZ * 3.1));
      const u = easeInOut(clamp((t - T.fit[i]) / 0.38));
      const p = lp3(g0, on, u); p.y += Math.sin(u * Math.PI) * 2.0;
      d.position.copy(p);
      d.rotation.set(lerp(0, Math.PI / 2, u), 0, 0);
      if (u >= 1) d.rotation.set(Math.PI / 2, 0, 0, 'XYZ');
      if (u >= 1) { d.rotation.set(Math.PI / 2, wheelAngle(t) * (t > T.slide[0] ? 1 : 0) + W.spinA(t), 0); }
      d.hole(1);
    }
  });
  // the axles (F on) and the wheel blocks
  W.axles.forEach((a, i) => { a.visible = t > T.axles; a.position.copy(W.assemblyAt(i, t)); a.rotation.set(0, 0, -(wheelAngle(t) * (t > T.slide[0] ? 1 : 0) + W.spinA(t))); a.glow((smooth(T.axles, T.axles + 0.2, t) - smooth(20.3, 20.8, t)) * (0.6 + 0.4 * Math.sin(t * 9))); });
  W.stump.visible = t > T.axles - 0.3;
  // the engine (H on)
  const eng = W.eng;
  eng.visible = t > T.engDrop[0];
  { const u = clamp((t - T.engDrop[0]) / (T.engDrop[1] - T.engDrop[0])); eng.position.set(0.7, cr.top + 30 * (1 - u * u) * (u < 1 ? 1 : 0), 0); }
  const fire = Math.max(smooth(T.fire1[0], T.fire1[0] + 0.1, t) * (1 - smooth(T.fire1[1] - 0.15, T.fire1[1], t)), smooth(T.fire2[0], T.fire2[0] + 0.08, t) * (1 - smooth(T.fire2[1] - 0.1, T.fire2[1] + 0.1, t)), t > T.go + 0.3 && t < T.crash ? 0.35 : 0);
  eng.update(t, { run: t > T.run ? 1 : 0, fire: fire * 1.3 });
  // the hammer (E) and the phone (L)
  // the car (M, N)
  W.car.visible = t > T.carDrop[0];
  { const u = clamp((t - T.carDrop[0]) / (T.carDrop[1] - T.carDrop[0])), b = t > T.carDrop[1] ? Math.exp(-(t - T.carDrop[1]) * 6) * Math.abs(Math.sin((t - T.carDrop[1]) * 14)) * 0.7 : 0;
    W.car.position.set(W.carPos.x, 40 * (1 - u * u) + b, W.carPos.z); W.car.rotation.set(0.12 * (1 - u), W.carYaw, 0.05 * (1 - u)); }
  W.fire.set(t, T.crash, TREE.clone().add(v3(-1.5, 0, 0)));
  W.conf.set(t, T.party, v3(W.carPos.x - 3, 0, W.carPos.z - 1));
  // the tree at the bend shakes when hit
  W.trees.pose((tr) => (tr === W.crashTreeItem && t > T.crash ? { angle: 0.12 * Math.exp(-(t - T.crash) * 2.5) * Math.sin((t - T.crash) * 11), dir: v3(1, 0, 0) } : null));
}
// the carried log follows his pose (after poseCave)
function carried(t) {
  const LS = logsAt(t);
  if (t > T.lift - 0.05 && t < T.drop1 + 0.05) {        // log 0: lifted overhead, carried, set down at the front
    const c = W.cave; c.root.updateMatrixWorld(true);
    if (t < T.carry0) { const k = smooth(T.lift - 0.05, T.carry0, t); W.logs[0].position.lerp(c.root.localToWorld(xs(0, 6.6, 0.3)), k); W.logs[0].rotation.set(0, lerp(0, c.root.rotation.y - Math.PI / 2 * 0, k) * 0, LS[0].rot); W.logs[0].rotation.y = c.root.rotation.y * k + 0 * (1 - k); }
    else if (t < T.carry1) { W.logs[0].position.copy(c.root.localToWorld(xs(0, 6.6, 0.3))); W.logs[0].rotation.set(0, c.root.rotation.y + Math.PI / 2, 0); W.logs[0].rotation.y = c.root.rotation.y - Math.PI / 2; }
    else { const k = smooth(T.carry1, T.drop1, t); W.logs[0].position.copy(lp3(c.root.localToWorld(xs(0, 6.6, 0.3)), FRONTLOG(), k)); W.logs[0].rotation.set(0, 0, 0); }
  } else if (t >= T.drop1 + 0.05) { W.logs[0].position.copy(FRONTLOG()); W.logs[0].rotation.set(0, 0, 0); }
}
// puffs: dust, smoke from the stacks, the crash smoke (pure: rebuilt from t)
function puffs(t) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 3.2), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  // A: dust at his feet and the boulder
  emit(0, T.pushA[1], 9, (t0, k) => ({ t0, pos: v3(bx(t0) - 0.4 + R(k) * 1.2, 0.3, (R(k + 3) - 0.5) * 3), vel: v3(-1.5 - R(k + 1), 1.2, (R(k + 2) - 0.5) * 2), size: 1.4 + R(k + 4), dur: 1.4, color: '#c9ad8a', alpha: 0.4 }));
  // rocks landing on the deck
  T.rocks.forEach((ti, i) => { for (let j = 0; j < 4; j++) list.push({ t0: ti + 0.32, pos: v3(CX0 + W.rocks[i].userData.rest.x, CY + 0.9, W.rocks[i].userData.rest.z), vel: v3(Math.cos(j * 1.6) * 3, 0.8, Math.sin(j * 1.6) * 3), size: 1.6, dur: 0.9, color: '#cdbfae', alpha: 0.45 }); });
  // E: chips of dust on every strike
  [...T.chop, ...T.bore].forEach((s, i) => { const bo = i >= 4, p = bo ? W.discs[i - 4].position.clone() : v3(W.chopLog.position.x + W.chopLog.scale.z * 2.7, WR, ZE - 1.2); for (let j = 0; j < 5; j++) list.push({ t0: s, pos: p.clone().setY(bo ? 0.5 : WR), vel: v3(Math.cos(j * 1.3 + i) * 4, 2.2, Math.sin(j * 1.3 + i) * 4), size: 0.9, dur: 0.8, color: '#d8c09a', alpha: 0.55 }); });
  // the engine landing
  for (let j = 0; j < 10; j++) list.push({ t0: T.engDrop[1], pos: v3(CX2 + Math.cos(j * 0.63) * 4, 0.6, Math.sin(j * 0.63) * 3), vel: v3(Math.cos(j * 0.63) * 6, 1.2, Math.sin(j * 0.63) * 5), size: 2.6, dur: 1.4, color: '#cdb79a', alpha: 0.5 });
  // wheel spin dust (H, I) and the drive (J)
  emit(T.spinDust[0], T.crash, 14, (t0, k) => { const x = cartX(t0), w = k % 2 ? -2.9 : 2.9, z = (k % 4 < 2 ? 1 : -1) * 3.1; return { t0, pos: v3(x + w - 1.2, 0.4, z), vel: v3(-4 - R(k) * 3, 1.5 + R(k + 1), (R(k + 2) - 0.5) * 2), size: 1.6 + R(k + 3), dur: 1.3, color: '#c4a582', alpha: 0.45 }; });
  // exhaust smoke from the stacks
  emit(T.run, T.crash, 12, (t0, k) => { const s = W.eng.stackTops[k % 2], x = cartX(t0); const fire = (t0 > T.fire1[0] && t0 < T.fire1[1]) || (t0 > T.fire2[0] && t0 < T.fire2[1]); return { t0, pos: v3(x + 0.7 + s.x, CY + W.cart.top + s.y + 0.6, s.z), vel: v3(-1.5, 3, (R(k) - 0.5)), rise: 2.2, size: fire ? 2.6 : 1.8, grow: 2.2, dur: 2.2, color: fire ? '#3c3a38' : '#6e6c6a', alpha: 0.6 }; });
  // the crash
  emit(T.crash, T.crash + 1.4, 18, (t0, k) => ({ t0, pos: TREE.clone().add(v3(-2 + R(k) * 2, 3 + R(k + 1) * 4, (R(k + 2) - 0.5) * 4)), vel: v3((R(k + 3) - 0.5) * 6, 4 + R(k + 4) * 4, (R(k + 5) - 0.5) * 6), rise: 3, size: 6 + R(k) * 4, grow: 2, dur: 3, color: '#2e2b29', alpha: 0.7 }));
  // the car landing
  for (let j = 0; j < 12; j++) list.push({ t0: T.carDrop[1], pos: W.carPos.clone().add(v3(Math.cos(j * 0.52) * 7, 0.6, Math.sin(j * 0.52) * 5)), vel: v3(Math.cos(j * 0.52) * 8, 1.4, Math.sin(j * 0.52) * 6), size: 3.2, dur: 1.5, color: '#cdb79a', alpha: 0.5 });
  W.smoke.set(t, list);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // A: pushing the boulder, front three-quarter, wide enough for the whole body
  add('push', 0, (u, t) => { const x = bx(t); return { pos: v3(x + 2.5, 4.4, 13.5 - u * 1.0), look: v3(x - 2.6, 2.6, 0), fov: 50 }; });
  // B: medium on him, a slow push-in
  add('genius', 3.12, (u) => { const x = bx(T.pushA[1]) - 3.2; return { pos: v3(x + 3.6 - u * 0.4, 4.6, 11.5 - u * 1.2), look: v3(x + 0.1, 3.5, 0), fov: 46 }; });
  // C/D: the cart, side on and wide (the whole set, the cave behind)
  add('cart', 5.42, (u, t) => { const x = lerp(CX0 - 1.5, CX1 + 2.8, smooth(5.4, 13.6, t)); return { pos: v3(x - 0.8, 6.0, 20.5), look: v3(x - 0.8, 4.2, 0), fov: 58 }; });
  // E: chopping, three-quarter from the front
  add('chop', 13.92, (u, t) => { const px = XE + 3.6 + lerp(0, 2.6, smooth(14.2, 15.6, t)) + lerp(0, -5.2, smooth(15.7, 16.3, t)) + lerp(0, 6.0, smooth(16.4, 17.6, t)); return { pos: v3(px + 1.2, 5.6, ZE + 21 - u * 1.5), look: v3(px, 1.6, ZE + 1.5), fov: 54 }; });
  // F: the assembly, high and wide
  add('fit', 18.2, (u) => ({ pos: v3(CX1 + 1.5 - u * 2.5, 12.5, 24 - u * 2), look: v3(CX1 - 1.8, 4.0, 4), fov: 54 }));
  // G: low three-quarter behind him, pushing
  add('tired', 22.95, (u, t) => { const x = cartX(t); return { pos: v3(x - 15 + u * 1.2, 4.6, 15), look: v3(x - 3.0, 2.6, 0), fov: 50 }; });
  // H/I: the engine lands; the friend climbs on (front three-quarter, wide)
  add('engine', 25.9, (u) => ({ pos: v3(CX2 + 9, 7.0 + 0.5 * u, 19.5 - 1.0 * u), look: v3(CX2 - 0.8, 6.0, 1.2), fov: 56 }));
  // J: over his head: the cart goes, the path bends, the tree
  add('pov', T.go - 0.05, (u, t) => { const x = cartX(t); return { pos: v3(CX2 - 7.7, 5.9, 6.9), look: lp3(v3(CX2 + 6, 3.6, 2.0), v3(TREE.x - 6, 4.6, 1.2), smooth(T.go, T.go + 1.6, t)), fov: 40 }; void x; });
  // K: his face (a short insert)
  add('face', T.crash + 0.25, (u) => ({ pos: v3(CX2 - 4.9, 4.9, 6.4 + 7.0 - u * 0.8), look: v3(CX2 - 5.2, 4.1, 6.4), fov: 44 }));
  // L: wide front: the phone; the car drops in on the right
  add('phone', 36.12, (u) => ({ pos: v3(CX2 - 2.4, 5.0, 6.4 + 16 + u * 1.0), look: v3(CX2 - 2.6, 4.6, 6.4), fov: 50 }));
  // N: the car and the party, a slow pull back
  add('party', 40.2, (u) => ({ pos: v3(CX2 + 5 + u * 2, 6.5 + u * 1.0, 6.4 + 20 + u * 4), look: v3(CX2 - 0.2, 5.2, 6.5), fov: 54 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  propsAt(t);
  poseCave(t); posePal(t); carried(t);
  W.scene.updateMatrixWorld(true);
  puffs(t);
  W.clouds.update(t);
  U.uLeafT && (U.uLeafT.value = t);
  // impacts: a flash and a shake on the crash, a thump when the engine and the car land
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.crash, 0.6, 1.6), sk(T.engDrop[1], 0.3, 0.9), sk(T.carDrop[1], 0.35, 0.9));
  const flash = t > T.crash && t < T.crash + 0.25 ? 0.3 * (1 - (t - T.crash) / 0.25) : 0;
  frame(ctx, t, sh, { steady: sh.name !== 'pov' && sh.name !== 'tired', shake, flash, flashColor: '#ffd9a0', shadowSpan: sh.name === 'pov' ? 120 : 60, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep711', { look: 'pro', avatars: [CAVE, PAL] }); L = ctx.L;
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.2; camera.updateProjectionMatrix();
  // captions: the reference's small white words, mid-low
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'pain', 'surprised', 'shocked', 'skeptic', 'sleepy', 'bored', 'smirk', 'laugh', 'grin', 'nervous', 'scream', 'angry', 'blink']);
  await loadPF([CAR_PF]);
  // the set
  const M = meadow(scene); Object.assign(W, M);
  W.crashTreeItem = M.treeList.find((x) => x.x === M.crashTree.x && x.z === M.crashTree.z);
  // the cart, its rocks, the logs, the boulder of shot A
  W.cart = cart(); scene.add(W.cart);
  W.cart.railWorld = () => { W.cart.updateMatrixWorld(true); return W.cart.localToWorld(W.cart.railBar.clone()); };
  const RK = [[0.9, 0.2, 1.75, 21], [-1.8, -1.2, 0.95, 22], [-1.9, 1.5, 0.85, 23], [3.3, -1.6, 0.8, 24], [3.3, 1.7, 0.75, 25]];
  const GR = [v3(CX2 - 1, 0, -6.5), v3(CX2 + 3.5, 0, -6.2), v3(CX2 - 9.5, 0, -4.2), v3(CX2 + 7.5, 0, -5.4), v3(CX2 - 12, 0, -7)];
  W.rocks = RK.map(([x, z, r, s], i) => { const b = boulder(r, s, { sq: 0.8 }); b.userData.rest = v3(x, W.cart.top + r * 0.78, z); b.userData.rot = new THREE.Euler(0, i * 1.3, 0); b.userData.ground = GR[i].clone().setY(r * 0.78); W.cart.deck.add(b); return b; });
  W.boulderA = boulder(BOULDER_R, 21, { sq: 0.92 }); scene.add(W.boulderA);
  W.logs = [0, 1, 2].map(() => { const l = logRoll(5.0, LOG_R); scene.add(l); return l; });
  // E: the log to cut (r = the wheels), the discs, the hammer
  W.chopLog = logRoll(5.4, WR); W.chopLog.rotation.y = Math.PI / 2; scene.add(W.chopLog);
  W.discs = [0, 1, 2, 3].map(() => { const d = disc(WR, 0.5); scene.add(d); return d; });
  // F: two axles and a stump under the cart (it rests on it while the wheels go on)
  W.axles = [0, 1].map(() => { const a = axle(6.9); scene.add(a); return a; });
  W.stump = logRoll(1.8, 0.85); W.stump.rotation.x = Math.PI / 2; W.stump.position.set(CX1, 0.9, 0); scene.add(W.stump);
  W.spinA = (t) => (t > T.spin[0] && t < T.slide[0] ? (t - T.spin[0]) * 6 : t >= T.slide[0] ? (T.slide[0] - T.spin[0]) * 6 : 0);
  // an assembly's axle centre at t: on the ground in front of the cart, then rolled under it
  W.assemblyAt = (i, t) => {
    const x = (i ? 2.9 : -2.9);
    if (t < T.slide[0]) return v3(CX1 + x, WR, 9.6);
    if (t < T.set) { const u = easeInOut(clamp((t - T.slide[0]) / (T.slide[1] - T.slide[0]))); return v3(CX1 + x, WR, lerp(9.6, 0, u)); }
    return v3(cartX(t) + x, WR, 0);
  };
  W.eng = engine(); W.cart.add(W.eng);
  // the cast
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: CAVE, alti: true, skin: '#f2c79a', caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); jointify(c); W.cave = c; c.m = measure(c);
  const g = makeCharacter({ avatar: PAL, alti: true, skin: '#5c3a26', caustic: false, scale: QS });
  scene.add(g.root); g.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); jointify(g); W.pal = g; g.m = measure(g);
  U.skinGlow = 0.1;
  const LEO = leopard(3);
  await retex(c, (src) => /acc_/i.test(src) ? (r, gg, b) => { const v = lum(r, gg, b); return [16 + 50 * v, 13 + 42 * v, 12 + 36 * v]; }
    : /Foot/.test(src) ? (r, gg, b) => (isSkin(r, gg, b) ? null : (() => { const v = clamp(0.5 + lum(r, gg, b), 0.5, 1.1); return [96 * v, 64 * v, 38 * v]; })())
    : /Torso|UpperArm|LowerArm|UpperLeg|LowerLeg/.test(src) ? (r, gg, b, x, y, w, h) => (isSkin(r, gg, b) ? null : LEO(r, gg, b, x, y, w, h)) : null);
  await retex(g, (src) => /Jacket|Torso|UpperLeg|LowerLeg/.test(src) ? (r, gg, b, x, y) => (isSkin(r, gg, b) && !/Jacket/.test(src) ? null : hide(r, gg, b, x, y))
    : /Foot/.test(src) ? (r, gg, b) => { const v = clamp(0.5 + lum(r, gg, b), 0.5, 1.1); return [70 * v, 46 * v, 28 * v]; } : null);
  // the hammer in his right hand (arms[1]) along the arm, the phone in the same hand later
  { rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; console.warn('arms[0] side x', W.sx); }
  W.ham = hammer(); { const j = c.elbow[1]; j.add(W.ham); W.ham.position.set(0, -c.J.fa * 0.86, 0); W.ham.rotation.set(Math.PI, 0, 0); W.ham.scale.setScalar(0.62 / QS); }
  W.ph = phone(); { const j = c.elbow[1]; j.add(W.ph); W.ph.position.set(0, -c.J.fa * 0.95, 0.55); W.ph.rotation.set(-Math.PI / 2 + 0.5, 0, 0); W.ph.scale.setScalar(1.3 / QS); }
  // the car from the sky: Polyfork's crossover, painted red
  W.car = new THREE.Group(); scene.add(W.car);
  { const m = pf(CAR_PF, { parent: W.car }); const bb = new THREE.Box3().setFromObject(m); console.warn('car', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))));
    m.position.y -= bb.min.y;
    const seen = new Set(); m.traverse((o) => { if (!o.isMesh) return; const mt = o.material; if (seen.has(mt)) return; seen.add(mt); const hsl = {}; mt.color.getHSL(hsl); console.warn('carmat', mt.name, mt.color.getHexString());
      if (/body|paint|car|main/i.test(mt.name) || (hsl.s < 0.25 && hsl.l > 0.25 && hsl.l < 0.75)) { o.material = mt.clone(); o.material.color.set('#c8121c'); o.material.roughness = 0.28; o.material.metalness = 0.35; } }); }
  W.car.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.color) return; o.geometry = o.geometry.clone(); const ca = o.geometry.attributes.color, c3 = new THREE.Color();
    for (let k = 0; k < ca.count; k++) { c3.setRGB(ca.getX(k), ca.getY(k), ca.getZ(k)).convertLinearToSRGB(); const r = c3.r * 255, gg = c3.g * 255, b = c3.b * 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510;
      if (b > r + 12 && b >= gg && l > 0.12 && l < 0.6 && mx - mn < 90) { c3.setRGB(Math.min(1, 0.6 + l * 0.9), 0.05 + l * 0.1, 0.08 + l * 0.1).convertSRGBToLinear(); ca.setXYZ(k, c3.r, c3.g, c3.b); } }
    ca.needsUpdate = true; });
  W.carPos = v3(CX2 + 4.6, 0, 3.6); W.carYaw = -0.55;
  W.smoke = smoke(scene, 220); W.fire = fireball(scene); W.conf = confetti(scene, 480);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0022, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ m: c.m, CX1, CX2, GO_A }));
  window.__ep711 = { W, THREE, ctx, L, T };
  return expose(ctx, renderAt, 41.5, T);
}
void rng; void PATH; void pfBox;
