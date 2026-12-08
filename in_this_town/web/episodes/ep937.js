// ep937: a remake of Liam3d's "How You Play GTA 6 Without Your Mom Noticing" (YouTube Short SOAzwW4jDps, 59.35 s, 9:16) on its own audio.
// The mom-proof room: the mattress on the door; hooks and straps; foam in the vent; blackout curtains; the internet cable; the wardrobe in
// the doorway - and the save is wiped, and she is standing behind you with her slipper, and you just locked yourself in with her.
// Set: engine/house937.js (a dollhouse cut open along z = 0). Warm, vivid, --samples 1, no blends. The 2D layer is one canvas.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?noui=1   ?lineup=farm_a,farm_b
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { house937, drawTV, drawPhone, YD, HT, DZ0, DZ1, CHAIR, TV, HOOKS, hash } from '../engine/house937.js';

let ctx, H;
const W = {}, PI = Math.PI;
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const AV = { you: Q.get('you') || 'farm_jake', mom: Q.get('mom') || 'farm_charlotte', dad: Q.get('dad') || 'farm_city_man' };
const LU = (Q.get('lineup') || '').split(',').filter(Boolean);
const BASE = { ...DAY, ...P({ top: '#141c52', horizon: '#6a4a86', haze: '#3a2c58', sunColor: '#ffdcb0', hemiSky: '#f2ecea', hemiGround: '#907a6c' }),
  sunDir: v3(-0.35, 0.62, 0.7), sunI: qn('sun', 1.5), sunDisc: 0, hemiI: qn('hem', 0.8), amb: 0.1, envI: qn('envi', 0.35), exposure: qn('ex', 0.95), bloom: 0, vig: 0,
  saturation: qn('sat', 1.04), contrast: qn('con', 1.08), clarity: qn('cla', 0.15), bounce: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 1, moon: 0, win: 0, lamp: 0 };
const REV = { ...BASE, sunDir: v3(-0.4, 0.6, -0.7) };                                   // looking back from the TV: the key comes from the TV's side
const YARD = { ...BASE, sunDir: v3(-0.45, 0.6, 0.65), sunI: qn('ysun', 1.0), hemiI: qn('yhem', 0.75), exposure: qn('yex', 1.05) };
const YARDB = { ...YARD, sunDir: v3(-0.5, 0.55, -0.6) };

// ---- helpers (ep973's)
const _m4 = new THREE.Matrix4();
const inT = (t, a, b) => t >= a && t < b;
const ph = (t, a, b) => clamp((t - a) / (b - a));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
function face(c, name, t, p = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, p) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q); const d = p.clone().sub(n), fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f)); c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux - 0.5, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.1), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function legIK(c, s, T) {
  c.root.updateMatrixWorld(true);
  const hip = c.legs[s].getWorldPosition(v3()), q = c.legs[s].parent.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q), d = T.clone().sub(hip);
  const dz = d.dot(f), dy = d.dot(up), L1 = c.J.thigh * c.q, L2 = c.J.shin * c.q, dist = clamp(Math.hypot(dz, dy), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.002);
  const bend = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1)), al = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)), phi = Math.atan2(dz, -dy);
  c.legs[s].rotation.x = -(phi + al); c.knee[s].rotation.x = bend;
}
const handOf = (c, sd, k = 0.95) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * k, 0)); };
const Rt = (c) => (c.sx[0] < 0 ? 0 : 1), Lt = (c) => 1 - Rt(c);          // facing +z, a character's right is -x
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.6 * c.q, 0)); };
function base(c, x, y, z, yaw) { rs(c); c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0, 'YXZ'); c.hips.position.y = c.hipY; for (const s of [0, 1]) { c.arms[s].rotation.set(0.04, 0, 0.1 * c.sx[s]); c.elbow[s].rotation.x = -0.2; } }
function grounded(c, y = 0) { const lo = W.lowest(c); c.root.position.y += y - lo; c.root.updateMatrixWorld(true); }
function walk(c, t, sp = 9, amp = 0.55) { const p = Math.sin(t * sp), q = Math.cos(t * sp); for (const s of [0, 1]) { const g = s ? -1 : 1; c.legs[s].rotation.x = -g * p * amp; c.knee[s].rotation.x = 0.1 + Math.max(0, g * q) * amp * 1.5; c.arms[s].quaternion.identity(); c.arms[s].rotation.set(g * p * amp * 0.9, 0, 0.08 * c.sx[s]); c.elbow[s].rotation.x = -0.3 - amp * 0.6; } }
function squat(c, k) { const a = 1.25 * k; for (const s of [0, 1]) { c.legs[s].rotation.x = -a; c.knee[s].rotation.x = a * 1.75; } c.torso.rotation.x = 0.35 * k; }
// in world: local offset (right, up, forward) of a character standing at p with yaw
const at = (p, yaw, r, u, f) => p.clone().add(v3(-Math.cos(yaw) * r + Math.sin(yaw) * f, u, Math.sin(yaw) * r + Math.cos(yaw) * f));
function sit(c, seat, yaw, floor = 0) { base(c, seat.x, 0, seat.z, yaw); c.root.position.y = seat.y + 0.42 * c.q - c.hipY * c.q; for (const s of [0, 1]) { c.legs[s].rotation.x = -1.52; c.knee[s].rotation.x = 1.35; } c.root.updateMatrixWorld(true); void floor; }
function hold(o, p, yaw, rx = 0, rz = 0) { o.visible = true; o.position.copy(p); o.rotation.set(rx, yaw, rz, 'YXZ'); }

// ---- the beats
const C = { sit: 1.45, face: 2.9, side: 4.4, hall: 5.55, push: 6.9, fall2: 8.42, fall3: 8.98, momIn: 9.35, drill: 9.72, hookR: 10.35, strap: 11.9, pads: 13.55, vent: 14.72, ear: 15.4, room: 16.4, tv: 17.2, clock: 17.78, run: 18.36, bed: 18.95, foam: 19.72, test: 21.6, quiet: 23.15, win: 24.35, yard: 25.05, up: 25.9, cur: 27.92, off: 30.2, app: 31.6, lit: 33.3, snip: 34.4, snip2: 35.05, safe: 35.85, dad: 37.3, hinge: 39.2, carry: 40.75, build: 41.6, pull: 43.3, swing: 44.05, gone: 44.95, wide: 45.75, finally: 46.35, play: 47.4, wiped: 48.85, shock: 49.75, snuck: 50.7, door2: 51.9, behind: 52.95, still: 54.15, right: 55.3, slip: 56.1, lock: 57.25 };
const FALLS = [[6.9, 7.72], [C.fall2, 8.52], [C.fall3, 9.06]];
const HT0 = [9.72, 10.35, 10.95, 11.45];           // the drill starts on hook i; it's in 0.4 s later
const CRASH = [16.75, 17.3], SNIP = 35.22, YANK = 40.28;

// the mattress: [x, tilt]
function mattress(t) {
  if (t < C.push) return [lerp(10.5, 0.28, Math.pow(ph(t, -0.15, 1.18), 1.35)), 0];
  if (t < C.drill) { const f = [...FALLS].reverse().find((q) => t >= q[0]); const d = doorA(t), x = Math.max(0.28, 4.35 * Math.sin(d) + 0.3), k = easeIn(ph(t, f[1], f[1] + 0.26)); if (t >= C.momIn) return [2.5, 1.36, 1.0]; return [x, 0.06 * ph(t, f[1] - 0.25, f[1]) * (1 - k) + 1.36 * k, 1.0 * k]; }
  if (t < YANK) return [0.28 + (inT(t, 37.5, YANK) ? 0.03 * Math.abs(Math.sin(t * 30)) * (t > C.hinge ? 1 : 0) : 0), 0];
  return null;
}
function doorA(t) {
  if (inT(t, C.momIn, C.drill)) return 0.6;
  if (inT(t, C.hall, C.push)) return 0.05 * Math.max(0, Math.sin((t - C.hall) * 9)) + 0.04 * ph(t, 6.2, 6.9);
  if (inT(t, C.push, C.drill)) { const f = [...FALLS].reverse().find((q) => t >= q[0]); return t < f[1] ? 0.1 + 0.07 * Math.sin((t - f[0]) * 15) : 0.13 + 0.27 * easeOut(ph(t, f[1], f[1] + 0.3)); }
  return 0;
}

function poseYou(t) {
  const c = W.you; let fc = 'happy', o = {}, look = null; c.root.visible = true;
  for (const n of ['pad', 'drill', 'stapler', 'snips']) H[n].visible = false;
  const playing = (exp = 'happy', k = 1) => {
    const bob = Math.sin(t * 7) * 0.05 * k, lean = Math.sin(t * 3.1) * 0.16 * k;
    sit(c, v3(CHAIR.x, 1.42, CHAIR.z - 0.05), PI); c.torso.rotation.set(0.12 + bob, 0, lean); c.root.updateMatrixWorld(true);
    const p = at(c.root.position.clone().setY(1.42), PI, lean * 1.2, 1.75 + bob, 1.55); for (const s of [0, 1]) reach(c, s, at(p, PI, s === Rt(c) ? 0.45 : -0.45, 0, 0), v3(s === Rt(c) ? 0.5 : -0.5, -1, 0)); hold(H.pad, p.add(v3(0, 0.05, -0.1)), PI, -0.5, -lean); fc = exp;
  };
  if (t < C.sit) {
    const [mx] = mattress(t), x = mx + 1 + 1.75, go = t < 1.15; base(c, x, 0, -13.8, -PI / 2); if (go) walk(c, t, 15, 0.75); else { c.legs[0].rotation.x = -0.4; c.knee[0].rotation.x = 0.5; c.legs[1].rotation.x = 0.4; } c.torso.rotation.x = 0.42; grounded(c, 0);
    for (const s of [0, 1]) reach(c, s, v3(mx + 1.04, 3.2, -13.8 + (s === Rt(c) ? -0.75 : 0.75)), v3(0, -1, 0)); c.neck.rotation.x = -0.2; fc = 'focused';
  } else if (t < C.hall || t >= C.finally && t < C.wiped) {
    const k = ph(t, C.sit, 1.95), sitting = t >= 1.95;
    if (!sitting) { const p = v3(lerp(21.5, CHAIR.x, k), 0, lerp(-9.5, CHAIR.z, k)); if (k < 0.45) { base(c, lerp(21, 19.9, k / 0.45), 0, lerp(-17.5, -15.6, k / 0.45), -0.6); walk(c, t, 15, 0.7); grounded(c); fc = 'happy'; } else { sit(c, v3(CHAIR.x, 1.42 + 2.2 * (1 - ph(k, 0.45, 1)) * (1 - ph(k, 0.45, 1)), CHAIR.z - 1.2 * (1 - ph(k, 0.45, 1))), PI); for (const s of [0, 1]) { c.arms[s].rotation.set(-2.2, 0, 0.5 * c.sx[s]); } } void p; }
    else playing(t < C.face ? 'happy' : t < C.side ? 'grin' : t < C.hall ? 'smug' : 'happy');
  } else if (t < C.push) c.root.visible = false;
  else if (t < C.drill) {
    const f = [...FALLS].reverse().find((q) => t >= q[0]), [mx] = mattress(t), k = t >= C.momIn ? 1 : easeIn(ph(t, f[1], f[1] + 0.26)), st = t < f[1] && t < C.momIn;
    if (st) { base(c, mx + 1 + 1.55, 0, -13.8, -PI / 2); c.torso.rotation.x = 0.35; c.legs[0].rotation.x = -0.45; c.knee[0].rotation.x = 0.5; c.legs[1].rotation.x = 0.5; grounded(c); c.root.position.x += 0.05 * Math.sin(t * 40); for (const s of [0, 1]) reach(c, s, v3(mx + 1.05, 3.6, -13.8 + (s === Rt(c) ? -0.8 : 0.8)), v3(0, -1, 0)); fc = 'pain'; }
    else { base(c, 0, 0, -13.8, -PI / 2); c.root.rotation.set(-PI / 2 * k, -PI / 2, 0, 'YXZ'); c.root.position.set(mx + 2.55 + 2.7 * k, 0, -13.8); for (const s of [0, 1]) { c.arms[s].rotation.set(-2.7, 0, 0.35 * c.sx[s]); c.elbow[s].rotation.x = -0.3 - 0.2 * Math.sin(t * 20 + s * 3); c.legs[s].rotation.x = 0.05; } grounded(c, 0.02); fc = k < 1 ? 'terrified' : 'pain'; }
  } else if (t < C.strap) {
    const i = HT0.reduce((a, q, j) => (t >= q ? j : a), 0), [hy, hz] = HOOKS[i], k = ph(t, HT0[i], HT0[i] + 0.12), zz = hz + (hz < -14 ? -0.55 : 0.55), buzz = t < HT0[i] + 0.42 ? 0.02 * Math.sin(t * 110) : 0;
    base(c, 3.5 - 0.2 * k, 0, zz, -PI / 2); if (hy < 4) squat(c, 0.5); c.torso.rotation.x = 0.1; grounded(c);
    const g = v3(2.35 - 0.3 * k + buzz, hy < 4 ? hy + 0.05 : Math.min(hy, 5.4), hz); reach(c, Rt(c), g.clone().add(v3(0.1, -0.7, 0))); reach(c, Lt(c), g.clone().add(v3(0.1, -0.5, 0.3))); hold(H.drill, handOf(c, Rt(c), 0.92).add(v3(0, 0.6, 0)), -PI / 2, hy > 4 ? -0.3 : 0); look = v3(0.3, hy, hz); fc = 'focused';
  } else if (t < C.vent) {
    const up = t > 12.65, y = up ? 5.2 : 2.9, k = up ? ph(t, 12.7, 13.15) : ph(t, 12.05, 12.5), z = lerp(-10.8, -16.8, easeInOut(k));
    if (t < C.pads) { base(c, 3.7, 0, z, -PI / 2); walk(c, t, 10, 0.3); if (!up) squat(c, 0.25); grounded(c); reach(c, Rt(c), v3(1.9, y, z - 0.3)); reach(c, Lt(c), v3(1.9, y, z + 0.5)); look = v3(1, y, z); fc = 'focused'; }
    else { base(c, 4.6, 0, -12.6, PI / 2 - 0.5); for (const s of [0, 1]) reach(c, s, at(c.root.position, PI / 2 - 0.5, s === Rt(c) ? 0.85 : -0.85, 2.25 * c.q, 0.1), v3(0, 0, -1).applyAxisAngle(v3(0, 1, 0), PI / 2 - 0.5).add(at(v3(), PI / 2 - 0.5, s === Rt(c) ? 1 : -1, 0, 0))); fc = 'smug'; }
  } else if (inT(t, C.foam, C.test)) {
    const i = [20.15, 20.55, 20.95, 21.3].reduce((a, q, j) => (t >= q - 0.35 ? j : a), 0), f = H.foam[i], x = Math.max(f.position.x, -0.2);
    base(c, 2.9, 0, -1.9, -PI / 2); squat(c, 0.62); c.torso.rotation.x = 0.25; grounded(c); for (const s of [0, 1]) reach(c, s, v3(Math.max(0.75, x + 0.4), f.position.y + (s ? 0.25 : -0.35), -1.9 + (s === Rt(c) ? -0.5 : 0.5)), v3(0, -1, 0)); look = v3(-1, 2.8, -1.8); fc = 'focused';
  } else if (inT(t, C.cur, C.off)) {
    const p = v3(H.wx + 1.3, 0, -21.9); base(c, p.x, 1.95, p.z, PI); const k = t < 28.35 ? 0 : 1, q = Math.abs(Math.sin(t * 13)) * 0.25 * k; reach(c, Rt(c), v3(H.wx + 2.2, 6.3 + q, -23.0), v3(0, -1, 0)); reach(c, Lt(c), v3(H.wx + 0.35, 6.1, -23.2), v3(0, -1, 0)); hold(H.stapler, handOf(c, Rt(c)).add(v3(0, 0.15, -0.2)), PI, -0.9); fc = 'nervous';
  } else if (inT(t, C.snip, C.safe)) {
    const p = v3(25.7, 0, -17.9); base(c, p.x, 0, p.z, PI - 0.1); squat(c, 0.75); c.torso.rotation.x = 0.4; grounded(c); const g = H.cut.clone().add(v3(0.05, 0.1, 0.62)), op = t < SNIP ? 0.4 * (1 - ph(t, SNIP - 0.12, SNIP)) : 0.02; hold(H.snips, g, PI, 0.1); H.blades.forEach((b, i) => { b.rotation.y = (i ? 1 : -1) * op; }); reach(c, Rt(c), g.clone().add(v3(0.1, 0, 0.45))); reach(c, Lt(c), g.clone().add(v3(-0.35, -0.1, 0.55))); look = H.cut; fc = t < SNIP ? 'nervous' : 'smug';
  } else if (inT(t, C.build, C.gone)) {
    const b = W.ward0, p = v3(-6.6, 0, -13.6);
    if (t < 43.35) { base(c, p.x, 0, p.z + 0.25 * Math.sin(t * 5), PI / 2); walk(c, t, 10, 0.25); grounded(c); const a = Math.sin(t * 17); for (const s of [0, 1]) reach(c, s, v3(-4.5, 3.6 + (s ? a : -a) * 0.7, -13.6 + (s === Rt(c) ? 0.7 : -0.7)), v3(0, -1, 0)); fc = t > 42.9 ? 'smug' : 'focused'; }
    else if (t < 44.25) { base(c, -5.55, 0, -13.35, PI / 2); grounded(c); const k = easeInOut(ph(t, 43.45, 43.75)); reach(c, Rt(c), v3(-3.6, 4.2, -12.6), v3(0, -1, 0), 1 - k); H.fake.updateMatrixWorld(true); const h = H.fake.getWorldPosition(v3()).add(v3(-0.1, -0.75, 0)); reach(c, Rt(c), h, v3(0, -1, 0.2), k); look = h; fc = 'grin'; }
    else { const k = ph(t, 44.45, 44.95); base(c, lerp(-6.4, -0.4, k), 0, lerp(-12.4, -13.2, k), PI / 2); walk(c, t, 13, 0.6); grounded(c); fc = 'grin'; } void b;
  } else if (t < C.shock || t < C.finally) { playing(inT(t, C.room, C.run) ? 'hysterical' : t > C.wiped ? 'shocked' : 'happy', t > C.wiped ? 0 : 1); }
  else {
    const cow = smooth(55.6, 55.9, t), turn = smooth(55.0, 55.4, t); sit(c, v3(CHAIR.x, 1.42, CHAIR.z - 0.05), PI); c.torso.rotation.set(0.1 + 0.2 * cow, turn * 0.45, 0); const sh = 0.02 * Math.sin(t * 60) * (t > 54 ? 1 : 0.3); c.root.position.x += sh; const h = Hd(c);
    for (const s of [0, 1]) { const r = s === Rt(c) ? 1 : -1; if (t < C.snuck || cow > 0.02) reach(c, s, at(h, PI, r * 0.75, cow > 0.02 ? 0.65 : 0.35, 0.1), at(v3(), PI, r, 0.2, 0.3)); else reach(c, s, v3(CHAIR.x + r * 1.35, 2.35, CHAIR.z - 0.6), v3(r, 0.2, 0.5)); }
    if (t > 55) look = Hd(W.mom); fc = t < C.snuck ? 'scream' : t < 53 ? 'cry' : 'terrified'; o.noBlink = true;
    hold(H.pad, v3(CHAIR.x - 0.6, t < 50.15 ? lerp(3.0, 0.32, easeIn(ph(t, 49.75, 50.15))) : 0.32, CHAIR.z - 2.4), PI + 0.5);
  }
  { const pov = inT(t, C.tv, C.run) || inT(t, C.play, C.shock); H.chair.visible = !pov; if (pov) { c.root.visible = false; H.pad.visible = false; } } c.root.updateMatrixWorld(true); if (look) lookAtP(c, look, 0.8, 1.1); face(c, fc, t, 0.25, o);
}

function hipsOn(c, yaw) { for (const s of [0, 1]) reach(c, s, at(c.root.position, yaw, s === Rt(c) ? 0.8 : -0.8, 2.3 * c.q, 0.15), at(v3(), yaw, s === Rt(c) ? 1 : -1, -0.2, -0.4)); }
function poseMom(t) {
  const c = W.mom; let fc = 'angry', o = {}, look = null; c.root.visible = true; H.phone.visible = false; H.slip.visible = false;
  if (inT(t, C.hall, C.drill)) {
    const d = doorA(t), x = -3.15 + 1.6 * Math.sin(d) * 1.2;
    if (t >= C.momIn) { base(c, -2.2, 0, -11.95, PI / 2 + 0.05); hipsOn(c, PI / 2 + 0.05); fc = 'fury'; look = v3(6, 2, -10); }
    else { base(c, x, 0, -13.0, PI / 2); c.torso.rotation.x = 0.35; c.legs[0].rotation.x = -0.45; c.knee[0].rotation.x = 0.4; c.legs[1].rotation.x = 0.45; grounded(c); const dz = -13.0 - DZ0, dx = -0.35 - 0.24 + dz * Math.sin(d); for (const s of [0, 1]) reach(c, s, v3(dx, 3.9, -13.0 + (s === Rt(c) ? 0.6 : -0.6)), v3(0, -1, 0)); c.root.position.x += 0.03 * Math.sin(t * 38); fc = 'angry'; }
  } else if (inT(t, C.vent, C.room) || inT(t, C.test, C.quiet)) {
    const w1 = t < C.test, k = w1 ? ph(t, C.vent, C.ear) : ph(t, C.test, 22.0), kn = w1 ? smooth(C.ear, 15.7, t) : smooth(22.0, 22.25, t);
    if (k < 1) { const a = w1 ? v3(-9, 0, -9.5) : v3(-8.6, 0, -5), b = v3(-6.0, 0, -2.0); const p = a.clone().lerp(b, k); base(c, p.x, 0, p.z, yawTo(a, b)); walk(c, t, 10, 0.5); grounded(c); fc = 'skeptic'; }
    else { base(c, -6.0, 0, -2.0, PI / 2); squat(c, 0.95 * kn); c.torso.rotation.x = 0.45 * kn; c.neck.rotation.z = 0; c.root.updateMatrixWorld(true); grounded(c); reach(c, Lt(c), v3(-4.35, 3.6, -2.7), v3(0, -1, 0), kn); reach(c, Rt(c), v3(-4.35, 2.6, -1.2), v3(0, -1, 0), kn); c.neck.rotation.y = -0.75 * kn; fc = w1 ? (t > 15.9 ? 'shocked' : 'skeptic') : 'skeptic'; }
  } else if (inT(t, C.run, C.foam)) {
    if (t < C.bed) { const k = ph(t, C.run, C.bed), p = v3(lerp(-7, -18, k), 0, lerp(-6.5, -12.6, Math.min(1, k * 1.2))); base(c, p.x, 0, p.z, -PI / 2 - 0.35); walk(c, t, 17, 0.95); c.torso.rotation.x = 0.25; grounded(c); fc = 'shocked'; }
    else { const k = easeOut(ph(t, C.bed, 19.12)), sk = Math.sin(t * 32) * 0.14 * k; base(c, lerp(-23, -25.95, k), 0, lerp(-15, -17.4, k), -PI / 2); if (k < 1) walk(c, t, 17, 0.8); c.torso.rotation.x = 0.35; grounded(c); for (const s of [0, 1]) reach(c, s, v3(-27.8 + sk, 3.3, -17.4 + (s === Rt(c) ? -0.5 : 0.5)), v3(0, -1, 0), k); fc = 'scream'; }
  } else if (inT(t, C.yard, C.snip)) {
    const p = W.yp; base(c, p.x, YD, p.z, 0); grounded(c, YD);
    if (t < C.cur) { const k = t > C.up ? 1 : smooth(25.5, 25.8, t); c.neck.rotation.x = -0.45; reach(c, Rt(c), at(Hd(c), 0, 0.5, 0.35, 1.5), v3(-0.4, -1, 0.2), t > C.up ? smooth(26.1, 26.35, t) : 0); if (t < C.up) hipsOn(c, 0); fc = 'shocked'; void k; }
    else if (t < C.app) { c.neck.rotation.x = -0.35; c.neck.rotation.y = 0.35 * Math.sin((t - 30.2) * 5); for (const s of [0, 1]) { c.arms[s].rotation.set(-0.5, 0, 0.75 * c.sx[s]); c.elbow[s].rotation.x = -1.3; } fc = t < 30.9 ? 'surprised' : 'skeptic'; }
    else { const g = at(p, 0, 0.35, t < C.lit ? 4.4 : 3.1, 1.85); reach(c, Rt(c), g.clone().add(t < C.lit ? v3(-0.3, -1.3, 0) : v3(-0.55, -0.45, 0)), v3(-0.6, -1, 0)); reach(c, Lt(c), g.clone().add(t < 32.6 ? v3(0.25, 0.1 + 0.25 * Math.sin(t * 6), -0.25) : v3(0.6, -0.4, 0)), v3(0.6, -1, 0)); hold(H.phone, g, PI + (t < C.lit ? 0.45 : 0.1), t < C.lit ? -0.4 : -0.8); c.neck.rotation.x = 0.28; fc = t < C.lit ? 'neutral' : 'fury'; o.noBlink = t > C.lit; }
  } else if (t >= C.snuck) {
    const rise = easeInOut(ph(t, 50.85, 51.45)), w = easeInOut(ph(t, 51.95, 53.3)), A = v3(24.6, 0, -2.1), B = v3(20.6, 0, -2.3), D = v3(19.9, 0, -10.2);
    const p = w < 0.3 ? A.clone().lerp(B, w / 0.3) : B.clone().lerp(D, (w - 0.3) / 0.7), mv = t > 51.95 && t < 53.3; base(c, p.x, 0, p.z, mv ? yawTo(w < 0.3 ? A : B, w < 0.3 ? B : D) : t < 52 ? -PI + 0.45 : PI + 0.55); if (mv) walk(c, t, 8, 0.5); if (rise < 1) squat(c, 1 - rise); grounded(c);
    const up = smooth(56.2, 56.5, t), yaw = c.root.rotation.y;
    if (!mv) { if (t < 56.1) { hipsOn(c, yaw); } else { const sw = 0.12 * Math.sin(t * 14) * up; const g = at(Hd(c), yaw, 1.0 + sw, lerp(-1.8, 1.45, up), 0.5); reach(c, Rt(c), g, at(v3(), yaw, 1, -0.3, 0.3)); reach(c, Lt(c), at(c.root.position, yaw, -0.8, 2.3 * c.q, 0.15), at(v3(), yaw, -1, -0.2, -0.4)); } }
    { const h = handOf(c, Rt(c), 1.0), u = t < 56.1 ? (mv ? 0 : 0) : up; H.slip.visible = true; H.slip.position.copy(h); H.slip.rotation.set(lerp(0.9, -1.9, u), yaw, 0, 'YXZ'); }
    look = t > 52 ? Hd(W.you) : W.camPos; fc = t < 52 ? 'smirk' : t < 55.9 ? 'fury' : 'angry'; if (inT(t, 55.2, 56.1)) fc = 'grin'; o.noBlink = true;
  } else c.root.visible = false;
  if (c.root.visible) { c.root.updateMatrixWorld(true); if (look) lookAtP(c, look, 0.7, 1.0); face(c, fc, t, 0.55, o); }
}

function poseDad(t) {
  const c = W.dad; let fc = 'sleepy', look = null, o = {}; c.root.visible = true; H.driver.visible = false; H.dadDoor.visible = false; H.quilt.visible = true;
  if (inT(t, C.run, C.foam)) {
    if (t < 19.28) { base(c, -29.2, 0, -17, 0); c.root.rotation.set(-PI / 2, 0, 0, 'YXZ'); c.root.position.set(-29.2, 3, -16.3); grounded(c, 2.42); c.root.position.x += 0.08 * Math.sin(t * 32) * (t > 19 ? 1 : 0); o.closed = true; }
    else { sit(c, v3(-28.2, 2.42, -17.4), PI / 2); c.torso.rotation.x = 0.1; for (const s of [0, 1]) { c.arms[s].rotation.set(-0.4, 0, 0.5 * c.sx[s]); c.elbow[s].rotation.x = -0.8; } look = Hd(W.mom); fc = 'shocked'; }
  } else if (inT(t, C.test, C.quiet)) { base(c, -9.3, 0, -4.6, PI / 2 - 0.2); grounded(c); const y = smooth(21.9, 22.2, t); reach(c, Rt(c), at(Hd(c), PI / 2 - 0.2, 0.2, -0.35, 0.75), v3(0, -1, 0), y); o.closed = true; fc = 'sleepy'; }
  else if (inT(t, C.dad, C.hinge) || inT(t, C.hinge, C.carry)) {
    const yk = ph(t, YANK, YANK + 0.35); base(c, -2.95 - 3 * yk, 0, -15.55, PI / 2); squat(c, t < C.hinge ? 0.75 : 0.2); grounded(c); const y = t < 38.5 ? 3.0 : 3.0, g = v3(-1.55, y, DZ0 + 0.12), tw = t * 9; hold(H.driver, g, PI / 2, 0, tw); reach(c, Rt(c), g.clone().add(v3(-0.25, 0, 0))); reach(c, Lt(c), v3(-0.95, 4.4, -14.2)); look = g; fc = t < 38.2 ? 'focused' : 'angry'; if (t > C.hinge) H.driver.visible = false;
  } else if (inT(t, C.carry, C.build)) {
    const k = ph(t, C.carry - 0.2, C.build), x = lerp(-6.2, -9.2, k), z = lerp(-11.5, -7.5, k), yaw = -0.55; base(c, x, 0, z, yaw); walk(c, t, 8, 0.4); grounded(c); const D = H.dadDoor; D.visible = true; const dp = at(c.root.position, yaw, 1.45, 0.45, -2.1); D.position.copy(dp); D.rotation.set(0, yaw, 0); reach(c, Rt(c), at(c.root.position, yaw, 1.2, 3.0, 0.6), v3(0, -1, 0)); reach(c, Lt(c), at(c.root.position, yaw, 0.9, 3.7, 1.2), v3(0, -1, 0)); fc = 'smug';
  } else if (inT(t, C.gone, C.finally)) {
    const k = ph(t, C.gone, 45.4), yaw = lerp(PI * 0.98, PI / 2, smooth(45.25, 45.5, t)); base(c, -6.8, 0, lerp(-7.2, -11.8, k), k < 1 ? PI : yaw); if (k < 1) walk(c, t, 9, 0.5); grounded(c); if (k >= 1) { const h = Hd(c); reach(c, Rt(c), at(h, yaw, 0.55, 0.75 + 0.1 * Math.sin(t * 16), 0.1), at(v3(), yaw, 1, 0, 0.2)); } fc = k < 1 ? 'neutral' : 'surprised';
  } else c.root.visible = false;
  if (c.root.visible) { c.root.updateMatrixWorld(true); if (look) lookAtP(c, look, 0.7, 1.0); face(c, fc, t, 0.8, o); }
}

function setState(t) {
  const m = mattress(t); H.mat.visible = !!m && !(t >= YANK); if (m) { H.mat.position.set(m[0], 0.02 + (m[2] || 0), -13.8); H.mat.scale.set(1, 1, 1); H.mat.rotation.z = -m[1]; }
  // the door; dad rips it out with the mattress strapped to it
  const yk = ph(t, YANK, YANK + 0.36); H.door.visible = t < YANK + 0.36; H.door.position.set(-0.35 - 11 * easeIn(yk), 0.15 * yk, DZ0); H.door.rotation.set(0, doorA(t) * 1, 0); if (yk > 0 && yk < 1) { H.mat.visible = true; H.mat.position.set(0.28 - 11 * easeIn(yk), 0.1, -13.8); H.mat.scale.set(1, 0.89, 0.8); H.mat.rotation.z = 0; }
  H.hinges.forEach((h, i) => { const t0 = 39.35 + i * 0.27, d = t - t0; h.visible = t < 40.75 && inT(t, C.hall, 40.75); h.position.copy(h.home); if (t > t0 && t < 40.75) { h.position.x += -0.4 - 2.5 * d; h.position.y = Math.max(0.15, h.home.y + 2 * d - 9 * d * d); h.rotation.set(d * 9, d * 7, 0); } else h.rotation.set(0, 0, 0); });
  H.hooks.forEach((h, i) => { const d = t - HT0[i] - 0.25; h.visible = d > 0; if (d > 0) { h.scale.setScalar(Math.min(1, d / 0.1) * (1 + 0.3 * Math.max(0, 1 - d / 0.3))); h.rotation.x = d < 0.3 ? d * 25 : 0; } });
  H.straps.forEach((s, i) => { const k = easeInOut(i ? ph(t, 12.7, 13.15) : ph(t, 12.05, 12.5)); s.visible = k > 0.01 && t < YANK; s.bar.scale.z = Math.max(0.01, k); s.buckle.visible = k > 0.6; s.buckle.scale.setScalar(k > 0.99 ? 1 + 0.25 * Math.max(0, 1 - (t - (i ? 13.15 : 12.5)) / 0.2) : 1); });
  H.pads.forEach((p, i) => { const d = t - 13.6 - i * 0.11; p.visible = d > 0; if (d > 0) p.scale.setScalar(d < 0.15 ? easeOut(d / 0.15) * 1.15 : 1 + 0.15 * Math.exp(-(d - 0.15) * 14)); });
  H.foam.forEach((f, i) => { const t0 = [20.15, 20.55, 20.95, 21.3][i], k = easeOut(ph(t, t0 - 0.3, t0)); f.visible = k > 0; f.position.copy(f.home); f.position.x = lerp(1.6, f.home.x, k); });
  H.vent2.visible = !inT(t, C.foam, C.test); H.grille.visible = true; H.ductIn.visible = false;
  // window
  const bk = t < 28.45 ? 0 : easeIn(ph(t, 28.55, 29.25)); H.black.visible = bk > 0.01; H.black.scale.y = Math.max(0.01, bk);
  const out = inT(t, C.yard, C.snip); H.night.visible = !out && t < 28.5; H.glass.visible = out; const fl = 0.5 + 0.22 * Math.sin(t * 11) * Math.sin(t * 7.3); H.glass.material.opacity = t < C.cur ? fl + 0.12 : 0; H.glass.material.color.set(Math.sin(t * 9) > 0.3 ? '#ffb07a' : '#ffd08a');
  // cable
  H.cabA.visible = H.cabB.visible = t < SNIP; H.cabA2.visible = H.cabB2.visible = t >= SNIP;
  // wardrobe
  const w = H.ward; w.visible = t >= C.build - 0.001; if (w.visible) { w.parts.forEach((p, i) => { const t0 = 41.65 + i * 0.13, k = easeOut(ph(t, t0, t0 + 0.16)); p.visible = k > 0; p.position.copy(p.home).addScaledVector(p.from, 1 - k); });
    const op = t > 43.3 ? easeOut(ph(t, 43.32, 43.6)) * (1 - easeIn(ph(t, 44.15, 44.3))) : 0; H.wd.forEach((d) => { d.rotation.y = -d.s * 1.9 * op; }); H.fake.position.y = 7.4 - 0.45 * ph(t, 43.85, 44.0) * (1 - ph(t, 44.2, 44.4)); const sw = easeInOut(ph(t, 44.15, 44.55)) * (1 - easeInOut(ph(t, 44.7, 45.0))); w.rotation.y = -1.35 * sw; }
  H.front.visible = W.rev || out; H.ext.visible = true; H.led.material.color.set(t < SNIP ? '#ff9a3c' : '#ff3b2a');
  // tv
  const mode = inT(t, 2.9, 4.4) ? 'title' : CRASH.some((q) => inT(t, q, q + 0.55)) || inT(t, 17.2, 17.85) ? 'crash' : t < C.sit + 0.2 ? 'title' : inT(t, C.finally, 48.75) ? 'title' : t >= 48.75 ? 'wiped' : 'drive'; W.tvMode = mode; drawTV(H, mode === 'crash' ? t - CRASH.reduce((a, q) => (t >= q ? q : a), CRASH[0]) : t, mode); if (H.phone.visible) drawPhone(H, t, t > 32.45 ? 1 : 0);
  const tl = mode === 'crash' ? 1.8 : mode === 'wiped' ? 1.1 : 1; W.L.tv.intensity = qn('tvi', 35) * tl * (0.9 + 0.1 * Math.sin(t * 17)); W.L.tv.color.set(mode === 'wiped' ? '#ff7a5a' : '#ffc090');
  W.L.yard.intensity = out ? qn('yl', 70) : 0; W.L.win.intensity = out ? 60 * (1 - bk) : 0; W.L.ph.intensity = inT(t, C.app, C.snip) ? 5 : 0; if (W.yp) W.L.ph.position.set(W.yp.x, YD + 4.6, W.yp.z + 1.1);
  W.L.vent.intensity = inT(t, C.vent, C.room) || inT(t, C.foam, C.quiet) ? 22 : 0;
}

function shots() {
  const S = [], add = (name, f) => S.push({ name, t0: () => (name === 'shove' ? 0 : C[name]), t1: () => 0, f });
  const mv = (a, al, b, bl, fov, o = {}) => (u) => { const k = easeInOut(u); return { pos: v3(...a).lerp(v3(...b), k), look: v3(...al).lerp(v3(...bl), k), fov, ...o }; };
  add('shove', (u, t) => { const x = mattress(t)[0]; return { pos: v3(lerp(16, 11.5, u), 5.6, -1.0), look: v3(x + 1.9, 4.1, -13.6), fov: 56 }; });
  add('sit', mv([10.5, 6.4, -4.0], [18.4, 3.6, -15.5], [11.5, 6.0, -4.6], [18.2, 3.7, -15], 54));
  add('face', mv([16.2, 5.6, -21.2], [18.0, 3.2, -12.6], [16.8, 5.2, -20.2], [18.0, 3.2, -12.6], 52, { rev: 1 }));
  add('side', mv([27.6, 5.8, -15.0], [10, 3.2, -13.2], [26.2, 5.6, -15.0], [10, 3.4, -13.3], 52));
  add('hall', mv([-11.5, 5.0, -4.0], [-2.6, 3.7, -13.2], [-10.6, 4.8, -5.4], [-2.2, 3.7, -13.2], 54));
  add('push', mv([11.5, 4.6, -5.0], [2.9, 3.7, -13.8], [19.6, 7.0, -11.0], [7.4, 2.2, -13.8], 54));
  add('fall2', mv([20.2, 7.2, -12.2], [7.4, 2.2, -13.7], [19.4, 6.8, -12.4], [7.6, 2.0, -13.7], 50));
  add('fall3', mv([16.4, 6.6, -18.6], [6, 2.8, -13.8], [16.2, 6.2, -18.4], [6.4, 2.5, -13.8], 54));
  add('momIn', mv([20.4, 7.0, -11.6], [6.4, 2.8, -13.0], [19.4, 6.8, -11.6], [6.0, 2.8, -13.0], 46));
  add('drill', mv([9.4, 4.6, -20.6], [1.6, 4.3, -16.6], [9.0, 4.6, -20.2], [1.6, 4.3, -16.6], 52));
  add('hookR', mv([17.8, 5.8, -13.2], [1.2, 3.9, -13.8], [17.2, 5.6, -13.8], [1.2, 3.9, -13.8], 62));
  add('strap', mv([15.6, 5.2, -12.2], [1.2, 4.2, -14.0], [14.6, 5.2, -13.4], [1.2, 4.2, -14.2], 54));
  add('pads', mv([14.5, 5.0, -10.6], [1.6, 4.2, -12.2], [17.5, 5.6, -9.4], [0.5, 4.4, -11.0], 56));
  add('vent', mv([-7.2, 5.2, 14.5], [-6.4, 4.2, -4], [-6.0, 4.4, 12.5], [-5.4, 3.7, -2], 46));
  add('ear', mv([-5.6, 3.9, 11.0], [-5.1, 3.4, -2], [-4.4, 3.6, 8.6], [-4.2, 3.2, -2], 46));
  add('room', mv([13.5, 5.4, -2.8], [17.4, 4.6, -20], [15.0, 5.2, -5.4], [17.8, 4.8, -22], 54));
  add('tv', mv([17.8, 5.4, -8.6], [18, 4.6, -23], [18, 5.4, -10.2], [18, 4.6, -23], 54));
  add('clock', mv([13.2, 4.0, -15.6], [13.1, 3.0, -22], [13.0, 3.6, -17.2], [12.95, 2.8, -22], 44));
  add('run', mv([-3.6, 4.6, -3.0], [-11, 3.4, -9.5], [-4.6, 4.6, -4.4], [-15, 3.4, -11.5], 56));
  add('bed', mv([-19.8, 5.6, -8.2], [-28.2, 2.9, -18.4], [-20.6, 5.2, -9.2], [-28.2, 2.9, -18.4], 56));
  add('foam', mv([1.2, 4.2, 12.0], [0.3, 3.2, -1.8], [0.6, 4.0, 10.8], [0.1, 3.1, -1.8], 46));
  add('test', mv([-6.2, 4.8, 13.0], [-6.0, 3.6, -3], [-4.2, 4.2, 12.4], [-4.0, 3.4, -3], 48));
  add('quiet', mv([9, 5.8, 8.5], [13, 4.4, -14], [13.0, 5.6, -1.5], [16.4, 4.2, -17], 52));
  add('win', mv([12.0, 5.4, -10], [8.2, 5.2, -23], [8.8, 5.3, -14.5], [6.7, 5.2, -24], 54));
  add('yard', (u) => { const k = easeOut(u); return { pos: v3(H.wx, lerp(5.5, 1.2, k), -32.5), look: v3(H.wx, YD + 3.5, -45.5), fov: 48 }; });
  add('up', mv([9.6, YD + 2.6, -55.5], [5.9, YD + 11.0, -32], [9.2, YD + 2.9, -54.6], [6.0, YD + 11.6, -32], 60));
  add('cur', mv([H.wx - 0.4, 5.4, -37.5], [H.wx, 5.2, -24], [H.wx - 0.1, 5.4, -33.2], [H.wx, 5.3, -24], 46));
  add('off', mv([W.yp.x + 1.6, YD + 5.4, -34.0], [W.yp.x, YD + 4.0, -46], [W.yp.x + 1.0, YD + 5.0, -37.0], [W.yp.x, YD + 4.1, -46], 46));
  add('app', mv([W.yp.x - 4.0, YD + 7.4, W.yp.z - 2.4], [W.yp.x - 0.2, YD + 4.1, W.yp.z + 1.5], [W.yp.x - 2.9, YD + 6.7, W.yp.z - 1.5], [W.yp.x - 0.3, YD + 4.1, W.yp.z + 1.7], 50));
  add('lit', mv([W.yp.x + 2.6, YD + 4.5, W.yp.z + 6.4], [W.yp.x, YD + 4.3, W.yp.z], [W.yp.x + 2.0, YD + 4.5, W.yp.z + 5.4], [W.yp.x, YD + 4.4, W.yp.z], 46));
  add('snip', mv([17.2, 5.0, -15.4], [24.8, 2.2, -19.6], [18.2, 4.6, -16.2], [25.2, 2.0, -19.6], 50));
  add('snip2', mv([29.4, 3.4, -21.8], [25.8, 1.6, -19.6], [29.2, 3.0, -21.6], [25.8, 1.6, -19.6], 56));
  add('safe', mv([13.2, 5.4, -5.0], [17.6, 4.2, -16], [10.0, 5.8, 5.5], [13.8, 4.4, -14], 52));
  add('dad', mv([-11.4, 5.0, -1.5], [-3.2, 3.6, -15], [-8.6, 4.3, -8.6], [-2.4, 3.2, -15.4], 50));
  add('hinge', mv([13.0, 5.4, -10.4], [1.0, 4.3, -13.8], [12.2, 5.2, -11.4], [0.6, 4.2, -13.8], 52));
  add('carry', mv([-8.8, 5.6, 8.5], [-7.4, 3.9, -9], [-8.8, 5.2, 6.8], [-8.0, 3.9, -9], 48));
  add('build', mv([-12.6, 5.0, -5.6], [-3.6, 4.2, -13.6], [-12.4, 4.8, -6.4], [-3.4, 4.2, -13.6], 56));
  add('pull', mv([-13.6, 5.2, -9.2], [-3.4, 4.6, -13.6], [-12.4, 5.2, -9.8], [-3.0, 5.0, -13.6], 54));
  add('swing', mv([-13.6, 5.4, -7.4], [-3.4, 4.2, -13.4], [-13.6, 5.2, -7.8], [-3.0, 4.1, -13.4], 56));
  add('gone', mv([-13.6, 4.8, -3.4], [-4.2, 4.1, -12.4], [-13.2, 4.8, -4.4], [-3.8, 4.2, -12.8], 56));
  add('wide', mv([-4.6, 5.6, 17], [-4.4, 4.4, -8], [-0.6, 5.8, 25], [0.4, 4.0, -8], 50));
  add('finally', mv([12.5, 6.2, 6], [15.6, 4.2, -15], [15.6, 5.4, -3.6], [17.6, 4.2, -18], 52));
  add('play', mv([18, 5.6, -5.0], [18, 4.6, -22], [18, 5.4, -8.5], [18, 4.6, -23], 54));
  add('wiped', mv([18, 5.4, -10.4], [18, 4.6, -23.4], [18, 5.5, -12.6], [18, 4.7, -23.4], 54));
  add('shock', mv([16.8, 5.0, -21.4], [18.0, 3.2, -12.9], [17.2, 4.6, -19.4], [18.0, 3.3, -12.9], 48, { rev: 1 }));
  add('snuck', mv([20.4, 5.4, -20.6], [20.8, 3.7, -9], [21.2, 5.2, -19.4], [21.6, 3.7, -7], 56, { rev: 1 }));
  add('door2', mv([21.2, 5.2, -19.4], [21.4, 3.6, -7], [20.4, 5.0, -20.6], [19.8, 3.6, -9], 54, { rev: 1 }));
  add('behind', mv([15.4, 4.9, -20.8], [18.7, 3.6, -11], [16.0, 4.7, -20.4], [18.9, 3.7, -11], 52, { rev: 1 }));
  add('still', mv([17.0, 4.2, -19.8], [18.8, 3.8, -11.5], [17.6, 4.1, -18.8], [18.9, 3.9, -11], 50, { rev: 1 }));
  add('right', mv([6.0, 4.8, -14.2], [18.6, 3.4, -11.9], [7.6, 4.6, -13.4], [18.6, 3.6, -11.7], 42));
  add('slip', mv([6.4, 4.8, -9.6], [18.6, 4.2, -11.7], [7.2, 4.8, -9.0], [18.6, 4.5, -11.6], 44));
  add('lock', (u) => { const k = easeInOut(clamp(u * 1.05)); return { pos: v3(14.6, 6.4, 2.5).lerp(v3(15.5, 6.6, 33), k), look: v3(18.6, 3.8, -12).lerp(v3(15.5, 2.0, -8), k), fov: 50 }; });
  S.sort((a, b) => a.t0() - b.t0()); S.forEach((x, i) => { const n = S[i + 1] ? S[i + 1].t0() : ctx.dur + 1; x.t1 = () => Math.min(n, ctx.dur + 0.02) === n ? n : ctx.dur; }); S[S.length - 1].t1 = () => ctx.dur; return S;
}

// ---- 3D effects (pure in t)
function fx(t) {
  const sl = [];
  const puff = (t0, p, n, sp, size, o = {}) => { if (t < t0 || t > t0 + 0.9) return; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + hash(j), v = o.plane === 'x' ? v3(0.8 + hash(j) * 1.5, Math.sin(a) * sp, Math.cos(a) * sp) : v3(Math.cos(a) * sp, 0.8 + hash(j) * 1.2, Math.sin(a) * sp); sl.push({ t0, pos: p.clone().add(v3(v.x * 0.15, Math.abs(v.y) * 0.1, v.z * 0.15)), vel: v, size: size * (0.7 + 0.6 * hash(j * 3)), dur: 0.85, color: '#f2d8b0', alpha: 0.42 }); } };
  puff(1.15, v3(1.0, 4, -13.8), 18, 5, 1.5, { plane: 'x' }); puff(1.15, v3(1, 0.3, -13.8), 12, 4, 1.2); for (const f of FALLS) puff(f[1] + 0.25, v3(5, 0.4, -13.8), 18, 5.5, 1.5);
  puff(13.15, v3(1.4, 4.5, -13.8), 8, 3, 0.8, { plane: 'x' }); puff(YANK + 0.05, v3(-0.4, 3.8, -13.8), 16, 5, 1.4, { plane: 'x' }); puff(42.85, v3(-3.5, 0.3, -13.6), 16, 4.5, 1.2); puff(1.95, v3(18, 0.6, -13), 10, 3, 0.8);
  W.smoke.set(t, sl);
  // sparks: the drill, the snip, the hinges
  const pos = W.sparks.geometry.attributes.position; let n = 0;
  const burst = (t0, org, cnt, sp, life, dir = v3()) => { const age = t - t0; if (age < 0 || age > life) return; for (let k = 0; k < cnt && n < 398; k++) { const v = v3(hash(k + t0 * 77) - 0.5, hash(k + 31 + t0 * 53) * 0.9 - 0.2, hash(k + 67 + t0 * 91) - 0.5).multiplyScalar(sp * (0.5 + hash(k * 3))).add(dir), p = (q) => org.clone().addScaledVector(v, q).add(v3(0, -9 * q * q, 0)), A = p(age), B = p(Math.max(0, age - 0.03)); pos.setXYZ(n * 2, A.x, A.y, A.z); pos.setXYZ(n * 2 + 1, B.x, B.y, B.z); n++; } };
  HOOKS.forEach(([y, z], i) => { for (let k = 0; k < 8; k++) burst(HT0[i] + 0.06 + k * 0.045, v3(0.3, y, z), 7, 5, 0.35, v3(3, 1, 0)); });
  burst(SNIP, H.cut, 70, 9, 0.55, v3(0, 3, 1)); [0, 1, 2].forEach((i) => burst(39.35 + i * 0.27, v3(0.3, H.hinges[i].home.y, DZ0), 24, 7, 0.4, v3(3, 1, 0))); burst(12.5, v3(1.5, 2.7, -13.8), 12, 5, 0.3, v3(2, 0, 0)); burst(13.15, v3(1.5, 6.3, -13.8), 12, 5, 0.3, v3(2, 0, 0));
  W.sparks.geometry.setDrawRange(0, n * 2); pos.needsUpdate = true; W.sparks.visible = n > 0;
  // broken strap ends / plank chips
  W.chips.forEach((m, i) => { const d = t - YANK; m.visible = d > 0 && d < 0.8; if (m.visible) { m.position.set(0.8 + (2 + 5 * hash(i)) * d, 4 + (hash(i + 4) - 0.3) * 8 * d - 9 * d * d + (hash(i + 9) - 0.5) * 4, -13.8 + (hash(i + 2) - 0.5) * 9 * d + (hash(i + 6) - 0.5) * 4); if (m.position.y < 0.1) m.position.y = 0.1; m.rotation.set(d * 9 + i, d * 7, i); } });
  W.moteU.value = t;
}
function post(t, tq) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0;
  const F = Math.round(tq * 60), hit = (t0, p, m = 0) => { if (F === Math.round(t0 * 60)) { im.uImpactMode.value = m; im.uImpactFrame.value = 1; im.uWashColorA.value.setRGB(1.0, 0.42, 0.06); im.uWashColorB.value.setRGB(1.0, 0.84, 0.5); K.setImpactTargetWorldPos(W.impact, p, ctx.camera); } };
  hit(1.18, v3(1.2, 4.2, -13.8)); hit(FALLS[0][1] + 0.26, v3(5, 1.5, -13.8)); hit(SNIP, H.cut);
  const a = { focus: 0, streak: 0, impact: 0 }, fl = (focus, cx, cy, inner) => Object.assign(a, { focus, color: 'rgba(255,236,200,0.34)', cx, cy, inner });
  if (inT(t, 0, 1.15)) Object.assign(a, { streak: 0.3, angle: 0, streakColor: 'rgba(255,236,200,0.4)' });
  if (inT(t, 1.2, 1.45)) fl(0.6, 0.4, 0.5, 0.6); for (const f of FALLS) if (inT(t, f[1] + 0.2, f[1] + 0.5)) fl(0.55, 0.5, 0.55, 0.65); if (inT(t, C.run, C.bed)) Object.assign(a, { streak: 0.4, angle: 0, streakColor: 'rgba(255,236,200,0.45)' }); if (inT(t, YANK, 40.65)) fl(0.6, 0.5, 0.5, 0.62); if (inT(t, C.lit, C.snip)) fl(0.4, 0.5, 0.45, 0.72); if (inT(t, C.shock, C.shock + 0.5)) fl(0.6, 0.5, 0.45, 0.65); if (inT(t, 56.3, 57.2)) fl(0.42, 0.5, 0.45, 0.72);
  W.afx.set(t, a);
  W.cm.set(inT(t, C.snuck, 51.85) ? { mono: 1, tint: '#c99a70', tintAmt: 0.75, contrast: 1.1, only: [W.mom.root], keepSat: 1.25 } : { mono: 0 });
}

// ---- the 2D layer
const INK = '#140a04';
function ui(t) {
  const x = W.ui, cam = ctx.camera; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, 1080, 1920); if (Q.get('noui')) return;
  const F = (s) => `900 ${s}px ITTInter, sans-serif`, pr = (p) => { const q = p.clone().project(cam); return [(q.x * 0.5 + 0.5) * 1080, (0.5 - q.y * 0.5) * 1920]; };
  // sound: waves down the vent (loud), then dying in the foam maze
  const waves = (a, b, dying) => { if (!inT(t, a, b)) return; x.lineCap = 'round'; const path = dying ? [[1.2, 3.0], [-0.4, 2.2], [-0.95, 2.1], [-1.5, 3.6], [-1.85, 3.8], [-2.3, 2.2], [-2.6, 2.1]] : [[1.6, 2.9], [-5.0, 2.9]]; for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i / 4) % 1, s = u * (path.length - 1), k = Math.min(path.length - 2, Math.floor(s)), f = s - k, X = lerp(path[k][0], path[k + 1][0], f), Y = lerp(path[k][1], path[k + 1][1], f), X2 = lerp(path[k][0], path[k + 1][0], Math.min(1, f + 0.05)), Y2 = lerp(path[k][1], path[k + 1][1], Math.min(1, f + 0.05)); const [px, py] = pr(v3(X, Y, 0.05)), [qx, qy] = pr(v3(X2, Y2, 0.05)); const al = dying ? (1 - u) ** 1.2 : Math.min(1, (1 - u) * 4), an = Math.atan2(qy - py, qx - px); x.save(); x.globalAlpha = al; x.translate(px, py); x.rotate(an); for (const [c, w] of [[INK, 20], [dying ? '#ffb52e' : '#ff4a2a', 11]]) { x.strokeStyle = c; x.lineWidth = w; for (const r of [22, 46]) { x.beginPath(); x.arc(-10, 0, r * (dying ? 2 : 2.8), -0.75, 0.75); x.stroke(); } } x.restore(); } };
  waves(C.ear + 0.35, C.room, false); waves(22.15, C.quiet, true);
  if (inT(t, 43.3, 44.1)) { const [px, py] = pr(H.fake.getWorldPosition(v3())); x.strokeStyle = '#ffd23a'; x.lineWidth = 9; x.beginPath(); x.arc(px, py + 30, 78 + 8 * Math.sin(t * 16), 0, 7); x.stroke(); }
  if (inT(t, 45.45, C.wide)) { const [px, py] = pr(Hd(W.dad).add(v3(0, 1.5, 0))); x.font = F(150); x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = INK; x.strokeText('?', px, py); x.fillStyle = '#ffd23a'; x.fillText('?', px, py); }
  // captions: the reference's pairs, the last word in colour
  const c = ctx.TL.chunks.find((q) => t >= q.start && t < q.end);
  if (c) {
    let size = 96; x.font = F(size); const full = c.ws.join(' '), mw = x.measureText(full).width; if (mw > 900) { size *= 900 / mw; x.font = F(size); }
    const a = t - c.start, sc = a < 0.1 ? lerp(0.86, 1.06, a / 0.1) : 1 + 0.06 * Math.exp(-(a - 0.1) * 20), sp = x.measureText(' ').width, tw = x.measureText(full).width; x.save(); x.translate(540, 1330); x.scale(sc, sc); let X = -tw / 2; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    c.ws.forEach((w, i) => { x.lineWidth = size * 0.2; x.strokeStyle = INK; x.strokeText(w, X, 5); x.strokeText(w, X, 0); x.fillStyle = i === c.ws.length - 1 ? c.col : '#ffffff'; x.fillText(w, X, 0); X += x.measureText(w).width + sp; }); x.restore();
  }
}

function renderAt(t) {
  t = Math.min(t, ctx.dur - 0.001); const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t); W.camPos = sh.pos.clone(); W.rev = !!sh.rev;
  setState(t); H.G.updateMatrixWorld(true); poseDad(t); poseMom(t); poseYou(t); if (t >= C.snuck) poseMom(t); setState(t);
  if (LU.length) { W.lu.forEach((c, i) => { base(c, 11 + (i % 5) * 2.6, 0, -8 - 4 * Math.floor(i / 5), 0); c.root.visible = true; face(c, 'neutral', t); }); sh = { pos: v3(16.2, 5, 8), look: v3(16.2, 3.5, -8), fov: 50 }; }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const out = inT(t, C.yard, C.snip);
  applyEnv(ctx, out ? (inT(t, C.up, C.off) || inT(t, C.app, C.lit) ? YARDB : YARD) : W.rev ? REV : BASE);
  if (ctx.sky.mesh) ctx.sky.mesh.position.copy(sh.pos);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  fx(t); post(t, tq);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(1.18, 0.25, 0.6), ...FALLS.map((f) => sk(f[1] + 0.25, 0.3, 0.8)), sk(YANK, 0.35, 0.8), inT(t, C.hall, C.push) ? 0.15 : 0);
  frame(ctx, t, sh, { steady: true, shake, flash: 0, shadowSpan: out ? 60 : 30 });
  ui(t);
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep937', { look: 'pro', avatars: [...Object.values(AV), ...LU] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.15; camera.updateProjectionMatrix();
  await loadAlti(['neutral', 'happy', 'grin', 'smug', 'smirk', 'nervous', 'scared', 'terrified', 'shocked', 'surprised', 'pain', 'gasp', 'focused', 'blink', 'angry', 'fury', 'scream', 'suspicious', 'skeptic', 'sleepy', 'hysterical', 'cry']);
  H = await house937(scene); W.yp = v3(H.wx, YD, -46); U.skinGlow = 0.1;
  W.lowest = (c) => { c.root.updateMatrixWorld(true); let lo = 1e9; const v = v3(); c.root.traverseVisible((m) => { if (!m.isMesh || m.material.transparent) return; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); } }); return lo; };
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c; };
  W.you = mk(AV.you, '#f0c49a', 0.88); W.mom = mk(AV.mom, '#f2c8a4', 1); blond(W.mom); W.dad = mk(AV.dad, '#e8b88e', 1.06); W.lu = LU.map((a) => mk(a, '#f0c49a', 0.85));
  dress(W.you, { UpperTorso: '#12b8a6', LowerTorso: '#3f5f8c', UpperArm: '#12b8a6', LowerArm: '#12b8a6', Hand: '#f0c49a', UpperLeg: '#3f5f8c', LowerLeg: '#3f5f8c', Foot: '#e8e4dc' });
  dress(W.mom, { UpperTorso: '#ff5fa0', LowerTorso: '#34527e', UpperArm: '#ff5fa0', LowerArm: '#f2c8a4', Hand: '#f2c8a4', UpperLeg: '#34527e', LowerLeg: '#34527e', Foot: '#2a2430' });
  dress(W.dad, { UpperTorso: '#2c2a34', LowerTorso: '#6a7f9c', UpperArm: '#2c2a34', LowerArm: '#e8b88e', Hand: '#e8b88e', UpperLeg: '#6a7f9c', LowerLeg: '#6a7f9c', Foot: '#2a2430' });
  for (const n of ['you', 'mom', 'dad']) { const c = W[n]; base(c, 0, 0, 0, 0); c.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.root, true); console.warn('ep937', n, JSON.stringify([b.min, b.max].map((p) => p.toArray().map((q) => +q.toFixed(2)))), 'hipY', c.hipY, JSON.stringify(c.J), c.sx); }
  // effects
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 6), 3)); W.sparks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(5, 2.8, 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); W.sparks.frustumCulled = false; W.sparks.userData.noAO = true; scene.add(W.sparks); }
  W.smoke = smoke(scene, 120); W.chips = Array.from({ length: 22 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35 + 0.4 * hash(i), 0.5), new THREE.MeshStandardMaterial({ color: ['#ff6a1a', '#fff6e8', '#ff6a1a'][i % 3] })); m.visible = false; m.castShadow = true; scene.add(m); return m; });
  { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = -38 + hash(i) * 68; p[i * 3 + 1] = 0.4 + hash(i + 7) * 9.6; p[i * 3 + 2] = -23 + hash(i + 13) * 22; } for (let i = 180; i < n; i++) { p[i * 3] = -20 + hash(i) * 56; p[i * 3 + 1] = YD + 0.6 + hash(i + 7) * 7; p[i * 3 + 2] = -76 + hash(i + 13) * 46; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); W.moteU = { value: 0 };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: W.moteU }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x*0.37+p.z*0.71; p.x += sin(uT*0.3+s)*0.8; p.y += sin(uT*0.5+s*1.3)*0.5; vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = clamp(70.0/-mv.z,1.5,6.0); vA = smoothstep(1.5,5.0,-mv.z); }', fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5,0.0,length(gl_PointCoord-0.5)); gl_FragColor = vec4(1.0,0.8,0.5,a*0.35*vA); }' })); m.frustumCulled = false; m.userData.noAO = true; scene.add(m); }
  const pl = (c, i, d, x, y, z, k = 1.2) => { const l = new THREE.PointLight(c, i, d, k); l.position.set(x, y, z); scene.add(l); return l; }, li = qn('li', 1);
  W.L = { room: pl('#ffe6ca', 60 * li, 34, 14, 8.6, -10), hall: pl('#ffd29a', 46 * li, 24, -8, 8.4, -10), par: pl('#ffd6a2', 50 * li, 26, -27, 6.5, -14), tv: pl('#ffc090', 35, 20, TV.x, 5, -20.5), down: pl('#ffd6a2', 60, 36, 4, YD + 9, -7), yard: pl('#ffb468', 0, 40, 12, YD + 6, -41), win: pl('#ffb070', 0, 26, H.wx, 5, -28), ph: pl('#bcd8ff', 0, 7), vent: pl('#ffdcaa', 0, 12, -4, 5, 4) };
  { const rim = new THREE.DirectionalLight('#ffb27a', qn('rim', 0.55)); rim.position.set(30, 22, -30); scene.add(rim, rim.target); }
  { const cvs = document.createElement('canvas'); cvs.width = 1080; cvs.height = 1920; Object.assign(cvs.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' }); document.getElementById('stage').insertBefore(cvs, document.getElementById('cap')); W.ui = cvs.getContext('2d'); }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); W.cm.keep(W.mom.root);
  W.afx = installActionFX(ctx);
  window.__ep937 = { W, H, THREE, ctx, C, renderAt };
  return expose(ctx, (t) => renderAt(t), 57, C);
}

// the mom's hair: dark brown to honey blonde, its shading kept
function blond(c) { c.root.traverse((o) => { const im = o.isMesh && o.material.map && o.material.map.image; if (!im || !/acc/i.test(im.currentSrc || im.src || '')) return; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data; let s = 0, n = 0; for (let i = 0; i < p.length; i += 16) { s += p[i] + p[i + 1] + p[i + 2]; n++; } const mean = Math.max(20, s / n / 3); for (let i = 0; i < p.length; i += 4) { const l = clamp((p[i] + p[i + 1] + p[i + 2]) / 3 / mean, 0.4, 1.5); p[i] = Math.min(255, 218 * l ** 0.5); p[i + 1] = Math.min(255, 156 * l ** 0.7); p[i + 2] = Math.min(255, 70 * l); } x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; o.material = o.material.clone(); o.material.map = tx; o.material.color.set('#fff'); }); }
// flat recolour of an avatar's parts by texture name, a little of the fabric shading kept
function dress(c, map) {
  const cache = new Map();
  c.root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return; const im = o.material.map && o.material.map.image, nm = ((im && (im.currentSrc || im.src)) || o.material.name || '').split('/').pop().replace(/\.(jpg|png)$/i, ''), key = Object.keys(map).find((k) => nm.endsWith(k)); if (!key) return;
    const id = o.material.uuid + key;
    if (!cache.has(id)) {
      const m = o.material.clone();
      if (im && im.width) {
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data, rgb = [1, 3, 5].map((i) => parseInt(map[key].slice(i, i + 2), 16)); let s = 0, n = 0; for (let i = 0; i < p.length; i += 16) { s += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; n++; }
        const mean = Math.max(25, s / n); for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mean, f = clamp(0.92 + 0.08 * l, 0.85, 1.06); for (let j = 0; j < 3; j++) p[i + j] = clamp(rgb[j] * f, 0, 255); }
        x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; m.map = tx; m.color.set('#ffffff');
      } else { m.map = null; m.color.set(map[key]); }
      m.emissiveMap = null; m.emissive = new THREE.Color(0); cache.set(id, m);
    }
    o.material = cache.get(id);
  });
}
