// ep934 "How a Park Bench Becomes Girlfriend's Best Friend Proof": a shot-for-shot remake of YouTube Short Qm0j8FZipH0 (The Gmod
// Player, 56.4 s, 9:16) on its ORIGINAL soundtrack (tools/ep934/mkep.py). He saws the park bench in half so her best friend can't
// sit between them; the friend climbs the backrest; a high back and a curved roof; a camping chair; walls and a sliding door; his face
// on the window; one-way glass; knocking; a scissor lift; a trampoline; a hot air balloon - flown by her dad, who sits between them.
// One set in metres (M() = 3.4 units a metre): the bench on x = 0 facing +z. Props: engine/bench934.js. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?noov=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import * as FX from '../engine/fridge993.js';
import * as B9 from '../engine/bench934.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = new URLSearchParams(location.search);
const EPID = 'ep934', qn = (k, d) => +(Q.get(k) ?? d), PI = Math.PI;
const AVS = 1, AV = { bf: 'farm_jake_blue', gf: 'farm_emma', fr: 'farm_finn', dad: 'farm_grandpa' };
// ---- light: a warm amber key from the front left, a dim cooler fill; vivid and clear, not too bright
const BASE = { ...DAY, ...P({ top: '#2c84e6', horizon: '#d6e8ee', haze: '#e6e6d2', sunColor: '#ffd29c', hemiSky: '#c8d4e8', hemiGround: '#8a7038' }),
  sunDir: v3(-0.55, 0.62, 0.6), sunI: qn('sun', 2.5), hemiI: qn('hemi', 0.8), amb: 0.14, envI: 0.45, bounce: 0.3, exposure: qn('ex', 0.95),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.14), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(AVS); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY ?? 2; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
// two-bone IK: limb pivot -> target (world), the bend toward `pole`
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const arm = (c, sd, T0, pole = v3(0, -1, 0.4), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));      // the character's own right (+x when facing +z is its left: Roblox faces +z)
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
// place: feet on the point p (metres, world via F/Sh), facing yaw
function place(c, p, yaw = 0, o = {}) { c.root.position.copy(p); c.root.rotation.y = yaw; if (o.pitch) c.root.rotation.x = o.pitch; if (o.roll) c.root.rotation.z = o.roll; c.root.updateMatrixWorld(true); }
function walkLegs(c, t, sp = 7.5, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * 0.7 * amp * 1.6; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * 0.7 * amp * 1.6; c.hips.position.y = c.hipY + Math.abs(Math.cos(t * sp)) * 0.08; return p; }
function swingArms(c, p, amp = 0.5) { c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = -0.3; c.elbow[1].rotation.x = -0.3; }
// sit on a seat at world height y (metres) with feet on the floor at fy, knees forward
function sitPose(c, seat, yaw, floorY) {
  const H = c.hipY * AVS / S;                         // hip height, metres
  place(c, seat.clone().add(M(0, -(H - c.seatDrop), 0)), yaw);
  const f = fwd(yaw); const sd = rgt(yaw);
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const foot = seat.clone().add(f.clone().multiplyScalar(0.48 * S)).add(sd.clone().multiplyScalar(side * 0.16 * S)); foot.y = M(0, floorY + c.ankleH, 0).y; leg(c, i, foot, f.clone()); }
}
// kneel on one knee or both, facing yaw at ground y
function kneelPose(c, p, yaw, gy, o = {}) {
  const f = fwd(yaw), sd = rgt(yaw), H = (o.hipH ?? 0.62);
  place(c, p.clone().setY(M(0, gy + H, 0).y - c.hipY * AVS), yaw);
  c.torso.rotation.x = o.lean ?? 0.25;
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const up = o.one && i === c.rightSide;
    const foot = p.clone().add(sd.clone().multiplyScalar(side * 0.15 * S)).add(f.clone().multiplyScalar((up ? 0.45 : -0.42) * S)); foot.y = M(0, gy + (up ? c.ankleH : 0.08), 0).y;
    leg(c, i, foot, up ? f.clone() : f.clone().add(v3(0, -1.2, 0))); }
}
const { SEAT } = B9, CX = 0.62;
// sit: the seat top at y (metres), the hips at (x, z)
function sit(c, x, y, z, yaw = 0, o = {}) {
  place(c, M(x, y + 0.14, z).sub(v3(0, c.hipY, 0)), yaw); c.torso.rotation.x = o.lean ?? 0;
  for (const i of [0, 1]) { const sd = i === c.leftSide ? 1 : -1; c.legs[i].rotation.set(-1.25, -sd * (o.spread ?? 0.04), 0); c.knee[i].rotation.x = 1.2 + (o.swing ? 0.2 * Math.sin(o.swing + i * 1.5) : 0);
    c.arms[i].rotation.set(-0.62, 0, -sd * 0.12); c.elbow[i].rotation.x = -0.75; }
}
function rest(c, t) { for (const i of [0, 1]) { const sd = i === c.leftSide ? 1 : -1; c.arms[i].rotation.set(0.04 * Math.sin(t * 2), 0, sd * 0.07); c.elbow[i].rotation.x = -0.12; } }
// walk a -> b (metres) between t0 and t1; stand after
function walk(c, t, a, b, t0, t1, sp = 11, yawEnd = null) { const k = clamp((t - t0) / (t1 - t0)), x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); place(c, M(x, 0, z), k >= 1 && yawEnd != null ? yawEnd : yaw); if (k > 0 && k < 1) { const p = walkLegs(c, t, sp, 0.6); swingArms(c, p, 0.55); } else rest(c, t); }
const hop = (t, t0, d) => { const k = (t - t0) / d; return k > 0 && k < 1 ? 4 * k * (1 - k) : 0; };

// ---- the shots
const C = { saw: 0, wave: 1.38, half: 2.86, betw: 3.3, date: 4.82, climb: 5.98, head: 7.52, build: 9.55, roof: 11.15, love: 13.02, chair: 14.42, stare: 17.18, walls: 18.35, booth: 20.5, press: 22.58, in1: 24.15, way: 25.5, in2: 27.32, cant: 28.6, smart: 29.95, knock: 30.88, in3: 31.92, lift: 33.4, raise: 35.5, tramp: 37.36, bounce: 38.82, pop: 40.33, shake: 41.5, tie: 43.34, fly: 45.5, hug: 47.46, dad: 51.22, thumb: 52.2, end: 53.0 };
const HUP = 3, HI = 34;                                // the lift's rise; the height the booth flies at
const liftK = (t) => easeInOut(smooth(35.75, 36.75, t));
function boothY(t) {
  if (t < 34.28) return 0;
  if (t < 34.95) { const k = (t - 34.28) / 0.67; return k < 0.45 ? 1.15 * easeOut(k / 0.45) : lerp(1.15, B9.LIFT_TOP + 0.03, easeIn((k - 0.45) / 0.55)); }
  const y = B9.LIFT_TOP + 0.03 + HUP * liftK(t); if (t < C.fly) return y;
  if (t < C.hug) { const d = t - C.fly - 0.1; return y + (d > 0 ? 1.1 * d + 4.2 * d * d : 0); }
  return HI;
}
// the friend's bounce (trampoline): height of his soles above the mat
function bounce(t, t0, per, h) { const k = (((t - t0) / per) % 1 + 1) % 1; return k < 0.86 ? h * 4 * (k / 0.86) * (1 - k / 0.86) : -0.22 * Math.sin((k - 0.86) / 0.14 * PI); }
const TRP = [-0.7, 3.15];
function shots() {
  const L = []; const add = (name, t0, f, o = {}) => L.push({ name, t0: () => t0, o, f });
  add('saw', C.saw, (u) => ({ pos: [0.95, 1.95, 8.9 - 0.4 * u], look: [1.2, 0.95, -0.3], fov: 48 }), { out: 0 });
  add('wave', C.wave, (u, t) => { const k = easeInOut(smooth(1.38, 1.9, t)); return { pos: [lerp(0.95, 2.1, k), lerp(1.95, 1.6, k), lerp(8.5, 5.0, k)], look: [lerp(1.2, 2.3, k), lerp(0.95, 0.98, k), -0.3 + 0.1 * k], fov: 48 }; }, { in: 0, out: 0 });
  add('half', C.half, () => ({ pos: [2.2, 1.65, 5.8], look: [2.05, 0.85, -0.1], fov: 50 }), { in: 0 });
  add('betw', C.betw, (u) => ({ pos: [0.45, 1.8, 7.2 - 0.3 * u], look: [0.15, 0.95, 0], fov: 48 }), { out: 0 });
  add('date', C.date, (u) => ({ pos: [0.45 - 0.4 * u, 1.75, 6.9 - 1.2 * easeInOut(u)], look: [0.15 - 0.15 * u, 1.0, 0], fov: 47 }), { in: 0 });
  add('climb', C.climb, (u) => ({ pos: [0.1, 1.9, 6.6 - 0.5 * u], look: [0, 1.2, -0.3], fov: 46 }));
  add('head', C.head, (u) => ({ pos: [0.1, 1.5, 4.7 - 0.4 * u], look: [0, 1.12, 0], fov: 44 }));
  add('build', C.build, (u) => ({ pos: [4.6 - 0.3 * u, 2.9, -6.4 + 0.3 * u], look: [0.2, 1.0, -1.35], fov: 48 }));
  add('roof', C.roof, (u) => ({ pos: [7.4, 1.9, 1.9], look: [0, 1.45 + 0.15 * easeInOut(u), -0.35], fov: 46 }));
  add('love', C.love, (u) => ({ pos: [0.5 - 0.5 * easeInOut(u), 1.75, 8.2 - 1.6 * easeInOut(u)], look: [0, 1.4, 0], fov: 46 }));
  add('chair', C.chair, (u, t) => { const k = easeInOut(smooth(14.9, 16.0, t)); return { pos: [lerp(1.7, 0.35, k), lerp(1.7, 2.1, k), lerp(8.2, 8.4, k)], look: [lerp(1.3, 0.05, k), 1.25, 0], fov: 46 }; });
  add('stare', C.stare, (u) => ({ pos: [0, 1.85, -2.3 + 0.12 * u], look: [0, 1.02, 2], fov: 50, inside: 1 }));
  add('walls', C.walls, (u) => ({ pos: [-4.4 + 1.2 * easeInOut(u), 2.4, 8.0 + 0.5 * u], look: [0.05, 1.35, 0.9], fov: 46 }));
  add('booth', C.booth, (u) => ({ pos: [-1.0 + 0.8 * easeInOut(u), 2.9, 8.2], look: [0, 1.75, 0.5], fov: 46 }));
  const door = (u) => ({ pos: [1.7, 1.9, 5.9 - 0.2 * u], look: [-0.45, 1.35, 1.1], fov: 46 });
  add('press', C.press, (u) => door(u));
  const ins = (u) => ({ pos: [0.1, 1.9, -2.05 + 0.15 * u], look: [-0.25, 1.5, 1.2], fov: 50, inside: 1 });
  add('in1', C.in1, ins); add('way', C.way, (u) => ({ ...door(u), pos: [1.5 - 0.3 * u, 1.85, 5.8 - 0.2 * u] })); add('in2', C.in2, ins);
  add('cant', C.cant, (u) => ({ pos: [1.6, 1.8, 5.2 - 0.2 * u], look: [-0.7, 1.3, 1.3], fov: 44 }), { out: 0 });
  add('smart', C.smart, () => ({ pos: [1.4, 1.75, 5.0], look: [-0.7, 1.3, 1.3], fov: 44 }), { in: 0, out: 0 });
  add('knock', C.knock, (u) => ({ pos: [-3.3 + 0.1 * u, 1.7, 3.9], look: [-0.6, 1.2, 1.35], fov: 42 }), { in: 0 });
  add('in3', C.in3, ins);
  add('lift', C.lift, (u) => ({ pos: [2.2, 2.7, 16.4 - 0.2 * u], look: [1.95, 1.8, 0], fov: 46, abs: 1 }));
  add('raise', C.raise, (u) => { const k = easeInOut(clamp(u * 1.4)); return { pos: [1.4, 1.5, 13.4], look: [-0.15, lerp(2.4, 3.5, k), 0], fov: 50, abs: 1 }; });
  add('tramp', C.tramp, (u) => ({ pos: [-1.6 + 0.6 * u, 2.8, 12.2], look: [-1.1 + 0.5 * u, 3.0, 1.0], fov: 50, abs: 1 }));
  add('bounce', C.bounce, () => ({ pos: [-3.2, 3.6, 12.6], look: [-0.4, 3.5, 1.2], fov: 50, abs: 1 }));
  add('pop', C.pop, () => ({ pos: [-0.45, 1.75, -1.75], look: [-0.5, 1.35, 1.2], fov: 50, inside: 1 }));
  add('shake', C.shake, (u, t) => { const k = smooth(42.55, 43.05, t); return { pos: [2.6, lerp(5.3, 5.8, k), 7.2], look: [lerp(-0.2, -0.5, k), lerp(4.85, 2.6, k), lerp(1.6, 2.4, k)], fov: 46, abs: 1 }; });
  add('tie', C.tie, (u) => ({ pos: [-1.0, 8.1, 9.2 - 0.2 * u], look: [-0.1, 7.65, 0.3], fov: 46, abs: 1 }));
  add('fly', C.fly, (u, t) => { const y = boothY(t), k = smooth(45.6, 46.7, t); return { pos: [-2.4, 1.1, 10.5], look: [-0.3, lerp(4.2, Math.min(y + 2.0, 17), k), lerp(1.5, 0.6, k)], fov: lerp(56, 60, k), abs: 1 }; });
  const front = (u) => ({ pos: [0, 1.75, 6.0 - 0.3 * u], look: [0, 1.5, 0], fov: 44, cutaway: 1 });
  add('hug', C.hug, front);
  add('dad', C.dad, (u) => ({ pos: [1.9 - 0.4 * u, 6.75, 4.5 - 0.2 * u], look: [0, 6.45, 0.3], fov: 46 }));
  add('thumb', C.thumb, (u) => ({ pos: [-2.1, 5.2 + 0.3 * u, 5.8], look: [-2.35, 0.75, 3.9], fov: 50, abs: 1 }));
  add('end', C.end, (u) => ({ ...front(0), pos: [0, 1.75, 6.5 - 0.5 * easeInOut(u)] }));
  L.forEach((x, i) => { const n = L[i + 1], f = x.f; x.t1 = () => (n ? n.t0() : ctx.dur + 1);
    // a whip pan on both sides of a cut (clean frames, speed lines only)
    x.f = (u, t) => { const o = f(u, t), by = o.abs ? 0 : W.by, d = 0.1; let w = 0, wi = 0; if ((x.o.out ?? 1) && n) { const k = (t - (x.t1() - d)) / d; if (k > 0) w = easeIn(k); } if ((x.o.in ?? 1) && i) { const k = (t - x.t0()) / d; if (k < 1) wi = 1 - easeOut(k); }
      const pos = M(o.pos[0], o.pos[1] + by, o.pos[2]), look = M(o.look[0], o.look[1] + by, o.look[2]), dir = look.clone().sub(pos); dir.applyAxisAngle(v3(0, 1, 0), -0.5 * w + 0.5 * wi); return { ...o, pos, look: pos.clone().add(dir), whip: Math.max(w, wi) }; }; });
  return L;
}
function couple(t, by, o = {}) {
  const { gf, bf } = W, x = o.x ?? CX; gf.root.visible = bf.root.visible = true;
  sit(gf, -x, SEAT + by, -0.08, o.gyaw ?? 0.12, { swing: t * 2 }); sit(bf, x, SEAT + by, -0.08, o.byaw ?? -0.12);
  gf.neck.rotation.y = 0.35; bf.neck.rotation.y = -0.35; gf.neck.rotation.z = -0.06 * Math.sin(t * 1.7); face(gf, 'happy', t, 0.1); face(bf, 'happy', t, 0.6);
}
function pose(t, nm) {
  const { bf, gf, fr, dad, by } = W; for (const c of [bf, gf, fr, dad]) { rs(c); c.root.visible = false; } for (const h of Object.values(W.hold)) h.visible = false; W.chair.visible = t > 16.22 && t < C.lift; W.stars = 0;
  const L = (c) => c.leftSide, R = (c) => c.rightSide;
  if (nm === 'saw' || nm === 'wave' || nm === 'half') {
    gf.root.visible = bf.root.visible = fr.root.visible = true;
    sit(gf, -0.35, SEAT, -0.08, 0.2, { swing: t * 2 }); gf.neck.rotation.y = 0.5; face(gf, nm === 'half' ? 'surprised' : 'happy', t, 0.1);
    const s = Math.sin(t * 21), sawing = t < 1.34; place(bf, M(1.28, 0, -1.02), 0); bf.torso.rotation.x = 0.28; bf.neck.rotation.x = 0.2;
    const g = sawing ? M(1.28, 1.08 - 0.12 * smooth(0, 1.2, t), -0.6 + 0.09 * s) : M(1.28, 1.12, -0.66); rest(bf, t); arm(bf, R(bf), g, v3(-1, -0.6, -0.4)); if (sawing) arm(bf, L(bf), M(1.62, 1.14, -0.6), v3(1, -0.6, -0.4)); face(bf, sawing ? 'focused' : 'smug', t, 0.6);
    W.hold.saw.visible = true; W.hold.saw.position.copy(g); W.hold.saw.rotation.set(0, -PI / 2, -0.35, 'YXZ');
    const fa = W.fall; sit(fr, 2.75 - 0.25 * fa, SEAT - 0.1 * fa, -0.08, -0.25 * (1 - fa)); fr.root.rotation.z = 0.2 * fa; fr.neck.rotation.y = -0.4 * (1 - fa);
    if (nm === 'wave' && t > 2.0) { const k = smooth(2.0, 2.2, t) * (1 - smooth(2.72, 2.86, t)); arm(fr, R(fr), W.headP(fr).add(M(-0.5 + 0.1 * Math.sin(t * 17), 0.28, 0.15)), v3(-1, -1, 0), k); fr.neck.rotation.y = -0.15; }
    if (nm === 'half') { for (const i of [0, 1]) { const sd = i === L(fr) ? 1 : -1; fr.arms[i].rotation.set(-0.4, 0, sd * (0.4 + 0.9 * fa)); } face(fr, 'shocked', t, 0.2, { noBlink: 1 }); } else face(fr, 'happy', t, 0.2);
    return;
  }
  if (nm === 'betw' || nm === 'date') {
    couple(t, 0); face(bf, 'smug', t, 0.6); fr.root.visible = t < 5.9;
    if (t < 3.92) walk(fr, t, [2.3, 1.55], [-0.55, 1.75], 3.2, 3.92, 12); else if (t < 4.5) { place(fr, M(-0.55, 0, 1.75), lerp(-1.5, -PI, smooth(3.92, 4.1, t))); rest(fr, t); fr.torso.rotation.x = 0.35 * smooth(4.0, 4.2, t); fr.neck.rotation.y = 0.5 * Math.sin(t * 9); } else walk(fr, t, [-0.55, 1.75], [3.6, 2.1], 4.5, 5.5, 11);
    face(fr, 'sad', t, 0.2); if (nm === 'date') { gf.neck.rotation.z = -0.22 * smooth(5, 5.4, t); face(gf, 'happy', t, 0.1, { closed: t > 5.4 && t < 5.9 }); }
    return;
  }
  if (nm === 'climb' || nm === 'head') {
    couple(t, 0, { x: 0.68 }); fr.root.visible = true; const k = smooth(6.05, 6.55, t);
    if (t < 6.1) { place(fr, M(0, 0, -1.5), 0); rest(fr, t); } else { sit(fr, 0, lerp(0.1, 1.06, easeOut(k)) + 0.3 * hop(t, 6.1, 0.5), lerp(-1.3, -0.56, k), 0); for (const i of [0, 1]) { fr.legs[i].rotation.x = -1.25; fr.knee[i].rotation.x = 1.6; } }
    const gr = smooth(6.6, 6.75, t); gf.neck.rotation.y = lerp(0.35, 0.75, gr); bf.neck.rotation.y = lerp(-0.35, -0.75, gr); if (t > 6.6) { gf.neck.rotation.x = bf.neck.rotation.x = -0.25; } face(gf, t > 6.6 ? 'surprised' : 'happy', t, 0.1); face(bf, t > 6.6 ? 'shocked' : 'happy', t, 0.6); face(fr, 'happy', t, 0.2);
    if (nm === 'head') { const q = easeOut(smooth(7.6, 7.95, t)); place(fr, M(0, lerp(1.2, 0.98, q), lerp(-0.56, -0.74, q)).sub(v3(0, fr.hipY, 0)), 0); fr.torso.rotation.x = 1.12 * q; fr.neck.rotation.x = -1.02 * q; fr.neck.rotation.z = 0.28 * q * Math.sin((t - 7.9) * 2.2);
      for (const i of [0, 1]) { fr.arms[i].rotation.x = 1.0 * q; fr.elbow[i].rotation.x = -0.1; fr.legs[i].rotation.x = -0.5; fr.knee[i].rotation.x = 1.3; }
      gf.neck.rotation.set(0, 0.5, 0); bf.neck.rotation.set(0, t > 8.7 ? -0.1 : -0.55, 0); face(gf, 'nervous', t, 0.1); face(bf, 'angry', t, 0.6, { noBlink: 1 }); face(fr, 'happy', t, 0.2); }
    return;
  }
  if (nm === 'build' || nm === 'roof') {
    gf.root.visible = bf.root.visible = fr.root.visible = true; sit(gf, -CX, SEAT, -0.08, 0, { swing: t });
    if (nm === 'roof') { gf.neck.rotation.x = -0.45 * smooth(11.6, 12, t); face(gf, 'surprised', t, 0.1); } else { gf.neck.rotation.y = 1.0 * smooth(9.9, 10.2, t); face(gf, 'shocked', t, 0.1); }
    if (nm === 'build') { place(bf, M(1.05, 0, -1.28), -PI / 2 + 0.2); rest(bf, t); const p = smooth(9.75, 9.95, t); for (const i of [0, 1]) arm(bf, i, M(0.62 - 0.12 * p, t < 10.3 ? 1.1 : 1.25, i === L(bf) ? -1.35 : -0.85), v3(0, -1, 0), smooth(9.6, 9.75, t)); bf.torso.rotation.x = 0.2; face(bf, 'angry', t, 0.6);
      if (t < 9.85) { sit(fr, 0, 1.06, -0.56, 0); fr.root.rotation.x = -0.1 * p; }
      else { const k = clamp((t - 9.85) / 0.6), z = lerp(-0.56, -2.35, easeOut(k)), y = lerp(1.2, 0.16, k * k) + 0.2 * hop(t, 9.85, 0.6); for (const i of [0, 1]) { fr.legs[i].rotation.x = -1.45; fr.knee[i].rotation.x = 0.4; fr.arms[i].rotation.set(-0.8 * (1 - k) - 0.2, 0, (i === L(fr) ? 1 : -1) * 0.7); } fr.root.rotation.set(-2 * PI * easeInOut(k), 0.2 * k, 0); fr.root.position.set(0, 0, 0); fr.root.position.add(M(0, y, z).sub(W.hipsP(fr))); }
      W.stars = t > 10.6 ? 1 : 0; face(fr, 'shocked', t, 0.2, { noBlink: 1 }); }
    else { place(bf, M(0.95, 0, -1.0), 0); const up = smooth(11.5, 11.9, t); for (const i of [0, 1]) { const s = i === L(bf) ? 1 : -1; bf.arms[i].rotation.set(-2.85 * up, 0, s * 0.1); bf.elbow[i].rotation.x = -0.1; } bf.neck.rotation.x = -0.3 * up; bf.root.position.y += 0.1 * S * hop(t, 12.4, 0.3); face(bf, 'happy', t, 0.6); sit(fr, 0.1, 0.02, -2.35, 0.9); for (const i of [0, 1]) { fr.legs[i].rotation.x = -1.45; fr.knee[i].rotation.x = 0.3; } W.stars = 1; face(fr, 'sad', t, 0.2); }
    return;
  }
  if (nm === 'love' || nm === 'chair' || nm === 'stare') {
    couple(t, 0, nm === 'stare' ? { x: 0.56, gyaw: 0, byaw: 0 } : {}); if (nm === 'love') gf.neck.rotation.z = -0.2 * smooth(13.4, 13.8, t);
    if (nm === 'chair') { if (t > 15.2) { face(gf, 'nervous', t, 0.1); face(bf, 'shocked', t, 0.6); gf.neck.rotation.y = 0.25; bf.neck.rotation.y = -0.1; } fr.root.visible = true; if (t < 15.1) walk(fr, t, [5.4, 2.6], [2.6, 2.7], 14.45, 15.1, 11); else if (t < 15.95) walk(fr, t, [2.6, 2.7], [0.2, 2.75], 15.1, 15.85, 11, PI); else if (t < 16.55) { place(fr, M(0.2, 0, 2.4), PI); rest(fr, t); fr.torso.rotation.x = 0.4 * hop(t, 16.0, 0.5); } else { const k = smooth(16.55, 16.75, t); sit(fr, 0.2, lerp(0.48, 0.4, k), lerp(2.4, 3.1, k), PI); }
      const bag = W.hold.bag; bag.visible = t < 16.24; if (bag.visible) { bag.position.copy(handOf(fr, R(fr))).add(v3(0, -0.12 * S, 0)); bag.rotation.y = fr.root.rotation.y; } }
    if (nm === 'stare') { fr.root.visible = true; gf.neck.rotation.y = bf.neck.rotation.y = 0; sit(fr, 0.2, 0.4, 3.1, PI, { lean: 0.15 }); fr.neck.rotation.x = -0.1; face(fr, 'focused', t, 0, { noBlink: 1 }); gf.neck.rotation.y = 0.3 * Math.sin(t * 5); }
    return;
  }
  if (nm === 'walls' || nm === 'booth') {
    couple(t, 0); fr.root.visible = true; sit(fr, 0.2, 0.4, 3.1, PI); face(fr, 'surprised', t, 0.2);
    if (nm === 'walls' && t < 20.2) { const k = smooth(18.5, 18.85, t); rs(bf); place(bf, M(lerp(0.62, 0.3, k), 0.04, lerp(0.35, 0.6, k)), 0); rest(bf, t); if (t > 18.9) for (const i of [0, 1]) bf.arms[i].rotation.set(-1.2 - 0.6 * Math.abs(Math.sin(t * 9)), 0, (i === L(bf) ? 1 : -1) * 0.5); face(bf, 'angry', t, 0.6); }
    return;
  }
  const atDoor = (pz = 1.72) => { fr.root.visible = true; place(fr, M(-0.7, 0, pz), PI); rest(fr, t); };
  const leanOn = (k) => { for (const i of [0, 1]) arm(fr, i, M(-0.7 + (i === L(fr) ? -0.5 : 0.5), 1.3, 1.36), v3(0, -1, 0.5), k); };
  if (nm === 'press' || nm === 'way' || nm === 'cant' || nm === 'smart' || nm === 'knock') {
    if (nm === 'press' || nm === 'way') couple(t, 0); if (nm === 'press') face(gf, t > 23.5 ? 'surprised' : 'happy', t);
    if (nm === 'press') { fr.root.visible = true; { walk(fr, t, [0.5, 3.3], [-0.7, 1.95], 22.58, 23.4, 11, PI); const k = smooth(23.4, 23.55, t); if (k > 0) { atDoor(lerp(1.95, 1.72, k)); fr.torso.rotation.x = 0.1 * k; leanOn(k); } } return; }
    atDoor(); if (nm === 'way' || nm === 'cant') { fr.torso.rotation.x = 0.1; leanOn(1); }
    if (nm === 'cant') { const k = smooth(28.9, 29.1, t); arm(fr, R(fr), W.headP(fr).add(M(0.17, 0.14, -0.3)), v3(1, -0.4, 0.2), k); fr.neck.rotation.y = 0.35 * Math.sin((t - 28.8) * 7); fr.neck.rotation.x = 0.1; }
    if (nm === 'smart') { const k = smooth(30.1, 30.3, t); fr.arms[R(fr)].rotation.set(-2.7 * k, 0, -0.1); fr.elbow[R(fr)].rotation.x = -0.3 * k; fr.neck.rotation.x = -0.12 * k; fr.root.position.y += 0.12 * S * hop(t, 30.15, 0.28); }
    if (nm === 'knock') { const s = t > 31.1 ? Math.abs(Math.sin((t - 31.15) * 14)) : 0; arm(fr, R(fr), M(-0.45, 1.25, 1.42 + 0.14 * (1 - s)), v3(1, -0.7, 0.6)); fr.torso.rotation.x = 0.08; face(fr, 'happy', t, 0.2); }
    return;
  }
  if (nm === 'in1' || nm === 'in2' || nm === 'in3' || nm === 'pop') {
    couple(t, by, { x: 0.56, gyaw: 0, byaw: 0 }); gf.neck.rotation.y = -0.15; bf.neck.rotation.y = 0.1; atDoor(1.66); fr.root.position.x -= 0.16 * S; face(fr, 'happy', t, 0.2); gf.neck.rotation.x = bf.neck.rotation.x = -0.1;
    if (nm === 'in1') { arm(fr, R(fr), W.headP(fr).add(M(0.3 + 0.06 * Math.sin(t * 17), 0.1, -0.12)), v3(1, -1, 0.3)); const k = smooth(24.9, 25.1, t); arm(bf, R(bf), W.headP(bf).add(M(-0.05, 0.02, 0.32)), v3(-1, -1, 0.2), k); bf.neck.rotation.x = lerp(-0.1, 0.4, k); }
    if (nm === 'in2') { const k = smooth(27.6, 27.75, t); arm(gf, L(gf), M(-0.15 + 0.08 * Math.sin(t * 16), 1.42 + by, 0.6), v3(0.5, -1, 0), k); fr.neck.rotation.y = 0.5 * Math.sin(t * 5); fr.neck.rotation.x = 0.1; face(fr, 'nervous', t, 0.2); }
    if (nm === 'in3') { const s = Math.abs(Math.sin(t * 14)); arm(fr, R(fr), M(-0.45, 1.5, 1.36 + 0.08 * (1 - s)), v3(1, -0.7, 0.6)); bf.neck.rotation.z = (t > 32.1 ? 0.06 : 0) * Math.sin(t * 28); }
    if (nm === 'pop') { gf.root.visible = false; rs(bf); sit(bf, -0.45, SEAT + by, -0.08, 0); bf.neck.rotation.x = -0.12; const k = (t - 40.42) / 0.75; fr.root.visible = k > 0 && k < 1; place(fr, M(-0.75 + 0.15 * k, by - 2.1 + 2.15 * 4 * k * (1 - k), 1.72), PI, { roll: 0.12 * Math.sin(t * 6) }); for (const i of [0, 1]) fr.arms[i].rotation.set(-0.4, 0, (i === L(fr) ? 1 : -1) * (1.2 + 0.2 * Math.sin(t * 20))); face(fr, 'happy', t, 0.2, { noBlink: 1 }); }
    return;
  }
  if (nm === 'lift') {
    bf.root.visible = true; place(bf, M(W.liftX + 2.1, 0, 0.3), -PI / 2); if (t < 34.95) { if (t < 34.2 || (t > 34.45 && t < 34.8)) walkLegs(bf, t, 11, 0.6); bf.torso.rotation.x = 0.2; for (const i of [0, 1]) arm(bf, i, M(W.liftX + 1.64, 0.97, 0.3 + (i === L(bf) ? 0.28 : -0.28)), v3(0, -1, 0)); } else rest(bf, t);
    bf.neck.rotation.x = -0.3 * hop(t, 34.2, 0.8); face(bf, 'focused', t, 0.6); fr.root.visible = t < 33.9; walk(fr, t, [-0.9, 1.9], [-4.6, 2.5], 33.35, 33.9, 12); return;
  }
  if (nm === 'raise') { fr.root.visible = true; place(fr, M(-2.1, 0, 2.2), 1.2); rest(fr, t); fr.neck.rotation.x = -0.55 * smooth(35.8, 36.6, t); face(fr, t > 35.9 ? 'shocked' : 'neutral', t, 0.2); return; }
  if (nm === 'tramp') { fr.root.visible = true; place(fr, M(W.trX - 1.75, 0, TRP[1] + 0.1), PI / 2); if (t < 38.2) { walkLegs(fr, t, 12, 0.6); fr.torso.rotation.x = 0.3; for (const i of [0, 1]) arm(fr, i, M(W.trX - 1.33, B9.TY + 0.06, TRP[1] + (i === L(fr) ? -0.2 : 0.4)), v3(0, -1, 0)); } else { rest(fr, t); fr.neck.rotation.x = -0.4; fr.neck.rotation.y = 0.3; } face(fr, t > 38.2 ? 'smug' : 'focused', t, 0.2); return; }
  if (nm === 'bounce' || nm === 'shake') {
    fr.root.visible = true; let y; if (nm === 'bounce') y = bounce(t, 38.62, 0.82, 3.35); else { const k = (t - 41.4) / 1.62; y = t < 43.02 ? 3.55 * 4 * k * (1 - k) : -0.2 * Math.sin(clamp((t - 43.02) / 0.3) * PI); } const ap = clamp(y / 3.3); W.frY = y;
    place(fr, M(TRP[0], B9.TY + 0.03 + y, TRP[1] - 0.95 * ap * ap), nm === 'shake' ? PI - 0.5 : PI); for (const i of [0, 1]) { const s = i === L(fr) ? 1 : -1; fr.arms[i].rotation.set(-0.5 * ap, 0, s * (0.35 + 1.0 * ap + 0.15 * Math.sin(t * 12 + i))); fr.legs[i].rotation.x = -0.55 * Math.sin(ap * PI) * (i ? 1 : 0.5); fr.knee[i].rotation.x = 0.9 * Math.sin(ap * PI); }
    face(fr, 'happy', t, 0.2, { noBlink: 1 }); if (nm === 'shake') { fr.neck.rotation.y = -0.6; fr.arms[R(fr)].rotation.set(0, 0, 0); arm(fr, R(fr), W.headP(fr).add(M(0.42, -0.12 + 0.03 * Math.sin(t * 9), -0.05)), v3(1, -1, 0)); face(fr, t > 42.3 ? 'smug' : 'happy', t, 0.2); const sh = W.hold.shake; sh.visible = true; sh.position.copy(handOf(fr, R(fr))); }
    W.matD = y < 0 ? -y : 0; return;
  }
  if (nm === 'tie') { bf.root.visible = true; const yR = by + B9.BO.H + B9.BO.A + 0.06, b = t > 44.4 && t < 45.0; kneelPose(bf, M(-0.68, yR, 0.38), 0.35, yR, { hipH: 0.4, lean: b ? 0.6 : 0 }); rest(bf, t); if (b) for (const i of [0, 1]) arm(bf, i, M(-0.6 + (i === L(bf) ? 0.12 : -0.1), yR + 0.18 + 0.05 * Math.sin(t * 22 + i * 2), 0.8), v3(0, -1, -0.5)); else if (t > 43.8) bf.neck.rotation.x = -0.45; face(bf, b ? 'focused' : t > 43.95 ? 'happy' : 'neutral', t, 0.6); return; }
  if (nm === 'fly') {
    fr.root.visible = true; const j = t - 46.12, y = j < 0 ? 0 : Math.max(0, 7.8 * j - 7.4 * j * j); place(fr, M(TRP[0], B9.TY + 0.03 + y, TRP[1] - 0.3 * clamp(j)), PI - 0.25);
    if (j < 0) { const k = smooth(45.6, 46.0, t); fr.root.position.y -= 0.3 * S * k; for (const i of [0, 1]) { fr.legs[i].rotation.x = -0.7 * k; fr.knee[i].rotation.x = 1.4 * k; fr.arms[i].rotation.x = 0.8 * k; } fr.torso.rotation.x = 0.4 * k; W.matD = 0.24 * k; } else for (const i of [0, 1]) { const s = i === L(fr) ? 1 : -1; fr.arms[i].rotation.set(-2.9 + 0.25 * Math.sin(t * 14 + i * 2), 0, s * 0.15); fr.legs[i].rotation.x = 0.35 * Math.sin(t * 13 + i * PI); fr.knee[i].rotation.x = 0.4; }
    fr.neck.rotation.x = -0.4; return;
  }
  if (nm === 'hug') { couple(t, by); const k = smooth(48.4, 48.9, t) * (1 - smooth(49.5, 49.8, t)), up = smooth(49.9, 50.2, t); gf.neck.rotation.z = -0.28 * k; bf.neck.rotation.z = 0.15 * k; gf.neck.rotation.x = bf.neck.rotation.x = -0.6 * up; gf.neck.rotation.y = lerp(0.35, 0.1, up); bf.neck.rotation.y = lerp(-0.35, -0.1, up); face(gf, up > 0.5 ? 'surprised' : 'happy', t, 0.1, { closed: k > 0.8 }); face(bf, up > 0.5 ? 'nervous' : 'happy', t, 0.6, { closed: k > 0.8 && t < 49.4 }); return; }
  if (nm === 'dad') { dad.root.visible = true; place(dad, M(0, W.ballY + 0.08, 0.3), 0.25); rest(dad, t); for (const i of [0, 1]) { const s = i === L(dad) ? 1 : -1; arm(dad, i, M(s * 0.5, W.ballY + 1.08, 0.9), v3(s, -0.5, -0.5)); } dad.neck.rotation.y = 0.2 * Math.sin(t * 2.4); dad.neck.rotation.x = 0.12; face(dad, 'smug', t, 0.4); return; }
  if (nm === 'thumb') { fr.root.visible = true; place(fr, M(-2.75, 0, 4.0), 0.36); rest(fr, t); fr.neck.rotation.x = -0.75; arm(fr, R(fr), W.headP(fr).add(M(-0.35, -0.15, 0.4)), v3(-1, -1, 0)); face(fr, 'happy', t, 0.2); return; }
  if (nm === 'end') { couple(t, by, { x: 0.77, gyaw: 0, byaw: 0 }); dad.root.visible = true; sit(dad, 0, SEAT + by, 0.3, 0); for (const [c, i] of [[gf, L(gf)], [bf, R(bf)]]) { c.arms[i].rotation.set(0.12, 0, 0); c.elbow[i].rotation.x = -0.05; c.arms[1 - i].rotation.z = 0; } for (const c of [gf, bf]) c.root.position.z -= 0.06 * S; dad.root.position.y += 0.05 * S * hop(t, 53.05, 0.3); dad.neck.rotation.y = t < 53.8 ? 0.3 * Math.sin(t * 3) : 0; face(dad, t > 54.6 ? 'happy' : 'smug', t, 0.4); gf.neck.rotation.y = 0.5; bf.neck.rotation.y = t < 54.2 ? -0.6 : 0.05; face(gf, 'happy', t, 0.1); face(bf, t < 54.2 ? 'shocked' : 'sad', t, 0.6); if (t > 54.6) bf.neck.rotation.x = 0.12; }
}

const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler();
function renderAt(t) {
  W.by = boothY(t); const by = W.by; let sh = shotAt(W.shots, t); const nm = sh.name; W.matD = 0; applyEnv(ctx, BASE);
  // ---- the bench's other half: no middle leg of its own, so it drops on the cut end
  const fa = W.fall = easeIn(smooth(2.96, 3.2, t)); W.Bb.rotation.z = 0.13 * fa; W.Bb.position.set(1.5 * B9.BW + 0.03 + 0.12 * fa, 0, 0); W.Bb.visible = t < C.head;
  // ---- the booth's build (its parts drop in)
  const B = W.booth, inside = !!sh.inside, cut = !!sh.cutaway, drop = (o, t0, d = 0.16, h = 2.6) => { o.visible = t > t0 - d; o.position.y = o.visible ? h * (1 - smooth(t0 - d, t0, t)) ** 2 : 0; };
  W.Bg.position.set(0, by, 0); W.Bg.rotation.z = t > C.fly && t < C.hug ? 0.05 * Math.sin((t - C.fly) * 3.2) : 0;
  B.back.visible = t > 10.28 && !inside; B.back.scale.y = Math.max(0.01, easeOut(smooth(10.28, 10.6, t)) + 0.06 * Math.sin(clamp((t - 10.6) / 0.25) * PI));
  { const k = easeIn(smooth(12.1, 12.48, t)); B.roof.visible = t > 12.08; B.roof.position.set(0, 3.2 * (1 - k) - 0.05 * hop(t, 12.48, 0.2), 1.6 * (1 - k)); B.roof.rotation.x = 0.5 * (1 - k); }
  const pop = (o, t0) => { o.visible = t > t0; const k = clamp((t - t0) / 0.28); o.scale.setScalar(o.visible ? easeOut(k) * (1 + 0.25 * Math.sin(k * PI)) + 0.001 : 1); };
  B.posts.visible = t > C.love; drop(B.sides[0], 19.0); drop(B.sides[1], 19.18); drop(B.front, 19.42); drop(B.door, 19.75); B.floor.visible = t > C.walls; pop(B.sign, 21.5); pop(B.heart, 13.5); if (t > 13.8) B.heart.scale.setScalar(1 + 0.06 * Math.sin(t * 7)); if (inside) B.heart.visible = false;
  B.doorX(lerp(0.72, -0.7, easeInOut(smooth(19.95, 20.4, t))));
  if (cut) { B.front.visible = B.door.visible = B.posts.visible = false; }
  const way = (a) => (inside || cut ? 0 : easeOut(smooth(a, a + 0.18, t))); B.winR.way(way(26.2)); B.winL.way(way(26.65)); B.glass[0].way(way(26.85)); B.glass[1].way(way(26.85));
  W.inL.position.copy(M(0, by + 2.15, cut ? 0.9 : 0.35)); W.inL.intensity = t > 12.6 ? (inside ? qn('inl', 16) : cut ? qn('cul', 9) : 7) : 0;
  W.faL.position.copy(M(-0.6, by + 1.75, 0.95)); W.faL.intensity = inside && t > C.in1 ? qn('fal', 5) : 0;
  // ---- the lift, the trampoline, the balloon
  W.lift.visible = t >= C.lift && !inside && nm !== 'hug' && nm !== 'end' && nm !== 'dad'; W.liftX = t > 34.45 ? lerp(3.0, 0, easeInOut(smooth(34.45, 34.8, t))) : lerp(5.4, 3.0, easeOut(smooth(33.45, 34.25, t))); W.lift.position.set(W.liftX, 0, 0.3); W.lift.set(HUP * liftK(t));
  W.tr.visible = t > C.tramp - 0.2 && !inside; W.trX = lerp(-4.2, TRP[0], easeOut(smooth(37.3, 38.3, t))); W.tr.position.set(W.trX, 0, TRP[1]);
  const ball = W.ball; ball.visible = t > 43.85; const bdrop = 1.75; W.ballY = by + B9.BO.H + B9.BO.A + 0.15 + bdrop; if (t < C.fly) W.ballY += 5 * (1 - easeOut(smooth(43.9, 44.2, t))); ball.position.set(0, W.ballY, 0.3); ball.rotation.z = W.Bg.rotation.z; ball.rope(bdrop, smooth(44.2, 44.45, t)); ball.fire.uT.value = t;
  pose(t, nm); W.tr.set(W.matD || 0); { const k = clamp((t - 16.22) / 0.22); W.chair.position.set(t < C.press ? 0.2 : -3.0, 0, 3.1); W.chair.scale.set(1, easeOut(k) + 0.15 * Math.sin(k * PI) + 0.01, 1); }
  // ---- sawdust, petals drifting in the air
  W.dust.forEach((s, i) => { const u = (t * 1.6 + i / W.dust.length) % 1; s.visible = t < 1.36; s.position.set(1.28 + 0.1 * (hash(i) - 0.5), 0.95 - 0.95 * u * u, -0.25 + 0.3 * (hash(i * 3) - 0.5) + 0.25 * u); s.rotation.set(t * 9 + i, i, 0); }); W.pile.visible = t < C.head; W.pile.scale.setScalar(0.25 + 0.75 * smooth(0, 1.3, t));
  for (let i = 0; i < W.petN; i++) { const cp = sh.pos, y = ((7 * hash(i * 3) - t * (0.25 + 0.2 * hash(i))) % 7 + 7) % 7; _pm.compose(v3(-9 + 18 * hash(i * 1.7) + 0.5 * Math.sin(t * 0.8 + i), y, -10 + 14 * hash(i * 5.1)), _pq.setFromEuler(_pe.set(t * 1.5 + i, t * 1.1 + i * 2, i)), v3(1, 1, 1)); if (Math.hypot(_pm.elements[12] * S - cp.x, _pm.elements[13] * S - cp.y, _pm.elements[14] * S - cp.z) < 2.6 * S) _pm.makeScale(0, 0, 0); W.pet.setMatrixAt(i, _pm); } W.pet.instanceMatrix.needsUpdate = true;
  W.scene.updateMatrixWorld(true); W.clouds.u.uT.value = t;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const hq = Q.get('dbghead'); if (hq) { const [who, a] = hq.split(','), c = W[who], ang = +a * PI / 180, d = v3(Math.sin(ang), 0.15, Math.cos(ang)).applyQuaternion(c.neck.getWorldQuaternion(new THREE.Quaternion())), hp = W.headP(c); sh = { ...sh, pos: hp.clone().addScaledVector(d, 1.5 * S), look: hp, fov: 40 }; } }
  ctx.sky.mesh.position.copy(sh.pos); W.clouds.position.copy(sh.pos);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), d = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, d * 1.2).addScaledVector(rt, d * 0.9).add(v3(0, d * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = 0.7; }
  let afx = {}, shake = 0; if (sh.whip > 0.05) afx = { streak: 0.65 * sh.whip, angle: 0, streakColor: 'rgba(255,240,214,0.5)' }; if (nm === 'fly' && t > 46.15 && t < 46.9) afx = { streak: 0.4, angle: PI / 2, streakColor: 'rgba(255,244,220,0.5)' }; if (nm === 'stare' && t > 17.4) afx = { focus: 0.35 * smooth(17.4, 17.8, t), cx: 0.5, cy: 0.42 };
  for (const t0 of [10.45, 12.48, 19.0, 19.42, 34.95]) if (t > t0 && t < t0 + 0.15) shake = 0.4; if (t >= 34.95 && t < 34.95 + 1 / 60) afx = { impact: 1, cx: 0.5, cy: 0.62 };
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake, shadowSpan: ['fly', 'raise', 'bounce', 'tie', 'dad', 'tramp', 'lift'].includes(nm) ? 46 : 30, captionsOff: ctx.dur - 0.02 });
  overlay(t, nm); return nm;
}
function overlay(t, nm) {
  const ov = W.ov, g = ov.g; ov.clear(); if (Q.get('noov')) return;
  const prw = (v) => { const p = v.clone().project(ctx.camera); return [(p.x * 0.5 + 0.5) * 1080, (-p.y * 0.5 + 0.5) * 1920]; }, pr = (x, y, z) => prw(M(x, y, z)), by = W.by;
  const K = (a, b, d = 0.14) => (t < a || t > b ? 0 : Math.min(clamp((t - a) / d), clamp((b - t) / d)));
  const emo = (n, x, y, sz, k) => { if (k <= 0) return; const im = W.emo[n], s = sz * easeOut(k) * (1 + 0.2 * Math.sin(k * PI)), h = s * im.height / im.width; x = clamp(x, 100, 980); g.save(); g.translate(x, y + 6 * Math.sin(t * 6)); g.rotate(0.08 * Math.sin(t * 5)); g.drawImage(im, -s / 2, -h / 2, s, h); g.restore(); };
  const hd = (c, dx = 0, dy = 0.48) => prw(W.headP(c).add(M(dx, dy, 0)));
  const hrt = (x, y, s, a, col = '#ff2d46') => { g.save(); g.globalAlpha = a; g.translate(x, y); g.beginPath(); g.moveTo(0, 0.9 * s); g.bezierCurveTo(-1.6 * s, -0.2 * s, -0.7 * s, -1.3 * s, 0, -0.45 * s); g.bezierCurveTo(0.7 * s, -1.3 * s, 1.6 * s, -0.2 * s, 0, 0.9 * s); g.lineWidth = 6; g.strokeStyle = 'rgba(110,0,24,.8)'; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); };
  const hearts = (t0, t1, x, y, n = 4) => { if (t < t0 || t > t1) return; for (let i = 0; i < n; i++) { const q = (t - t0) * 0.75 + i / n, u = q % 1; if (q < 0.3) continue; hrt(x + 380 * (hash(i + 3) - 0.5) + 24 * Math.sin(t * 4 + i), y - 320 * u, 20 + 16 * hash(i), Math.max(0, Math.sin(u * PI) * Math.min(1, (t1 - t) * 5)), i % 2 ? '#ff5f8f' : '#ff2d46'); } };
  const spark = (t0, x, y, n = 8, R = 150) => { const k = (t - t0) / 0.6; if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, r = R * (0.3 + 0.7 * hash(i)) * (0.6 + 0.4 * easeOut(k)), s = 26 * Math.sin(k * PI) * (0.6 + 0.7 * hash(i * 3)), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; g.fillStyle = i % 3 ? '#fff8e0' : '#ffd84a'; g.beginPath(); for (let j = 0; j < 8; j++) { const q = j % 2 ? s * 0.22 : s; g.lineTo(X + Math.cos(j * PI / 4) * q, Y + Math.sin(j * PI / 4) * q); } g.fill(); } };
  const burst = (t0, x, y, R = 70, col = '#fff8ea') => { const k = (t - t0) / 0.28; if (k <= 0 || k >= 1) return; g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 8 * (1 - k); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; g.beginPath(); g.moveTo(x + Math.cos(a) * R * (0.5 + k * 0.6), y + Math.sin(a) * R * (0.5 + k * 0.6)); g.lineTo(x + Math.cos(a) * R * (0.8 + k * 0.9), y + Math.sin(a) * R * (0.8 + k * 0.9)); g.stroke(); } };
  const dizzy = (c) => { const [x, y] = hd(c, 0, 0.32); for (let i = 0; i < 4; i++) { const a = t * 5 + i * PI / 2, X = x + Math.cos(a) * 70, Y = y + Math.sin(a) * 22, s = 22; g.fillStyle = '#ffd02e'; g.strokeStyle = '#6a4200'; g.lineWidth = 4; g.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? s * 0.45 : s; g.lineTo(X + Math.cos(j * PI / 5 + t) * q, Y + Math.sin(j * PI / 5 + t) * q); } g.closePath(); g.stroke(); g.fill(); } };
  const { bf, gf, fr, dad } = W;
  if (nm === 'wave') emo('wave', hd(fr)[0] - 190, hd(fr)[1] + 20, 130, K(2.2, 2.82));
  if (nm === 'half') burst(3.18, ...pr(1.4, 0.2, 0.2), 110);
  if (nm === 'date') { const [x, y] = pr(0, 1.7, 0); hearts(4.9, 5.95, x, y, 5); spark(5.35, x, y + 260, 10, 260); }
  if (nm === 'climb') burst(6.58, ...pr(0, 1.1, -0.5), 120);
  if (nm === 'head') { emo('grimace', hd(gf)[0], hd(gf)[1], 130, K(8.1, 9.2)); emo('huff', hd(bf)[0], hd(bf)[1], 150, K(8.6, 9.48)); }
  if (nm === 'build') { burst(9.83, ...pr(0.4, 1.3, -0.8), 110); burst(10.62, ...pr(0, 2.3, -0.6), 150); burst(10.47, ...pr(0, 0.1, -2.35), 110); } if (W.stars) dizzy(fr);
  if (nm === 'roof') burst(12.48, ...pr(0, 2.5, 1.1), 130);
  if (nm === 'love') { const [x, y] = pr(0, 1.85, 0); emo('eyes', x - 200, y, 110, K(13.6, 14.4)); hearts(13.5, 14.42, x, y, 4); spark(13.15, x, y, 10, 330); }
  if (nm === 'chair') burst(16.3, ...pr(0.2, 0.5, 3.1), 130);
  if (nm === 'walls') { burst(19.0, ...pr(-1.4, 1.6, 0.4), 130); burst(19.18, ...pr(1.4, 1.6, 0.4), 130); burst(19.42, ...pr(0.7, 1.6, 1.1), 130); burst(20.4, ...pr(-0.7, 1.5, 1.2), 110); }
  if (nm === 'booth') { emo('brow', hd(fr, 0.1)[0] + 130, hd(fr)[1], 110, K(21.5, 22.4)); const [x, y] = pr(0, 3.5, 0.5); spark(21.5, x, y, 12, 240); hearts(21.9, 22.55, x, y, 4); }
  if (nm === 'press') burst(23.55, ...pr(-0.7, 1.35, 1.4), 120);
  if (nm === 'way') { spark(26.2, ...pr(0.7, 1.4, 1.2), 10, 170); spark(26.65, ...pr(-0.7, 1.5, 1.2), 10, 170); }
  if (nm === 'in2') emo('cool', hd(bf)[0], hd(bf, 0, 0.42)[1], 150, K(28.0, 28.5));
  if (nm === 'cant') emo('brow', hd(fr, 0.1)[0] + 150, hd(fr)[1] - 10, 130, K(29.0, 29.9));
  if (nm === 'smart') { emo('bulb', hd(fr)[0] - 70, hd(fr)[1] - 70, 130, K(30.2, 30.88)); spark(30.2, hd(fr)[0] - 70, hd(fr)[1] - 70, 8, 130); }
  if (nm === 'knock' || nm === 'in3') { const [x, y] = nm === 'knock' ? pr(-0.5, 1.3, 1.35) : pr(-0.5, 1.5, 1.1); if (t > 31.15) for (let i = 0; i < 3; i++) { const u = ((t - 31.15) * 4.45 + i * 0.33) % 1; g.strokeStyle = `rgba(255,216,74,${1 - u})`; g.lineWidth = 9 * (1 - u) + 1; g.beginPath(); g.arc(x, y, 26 + 95 * u, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(x, y, 26 + 95 * u, PI - 0.9, PI + 0.9); g.stroke(); } if (nm === 'in3') { emo('clock', 540, 480, 150, K(32.45, 33.35)); emo('angry', hd(bf)[0], hd(bf, 0, 0.42)[1], 160, K(32.6, 33.35)); } }
  if (nm === 'lift') { const [x, y] = pr(0, 0.6, 1.3); burst(34.95, x, y, 190, '#ffd02e'); spark(34.95, x, y, 12, 260); }
  if (nm === 'raise') { const k = K(35.95, 37.4); if (k > 0) { g.save(); g.translate(215, 620 - 26 * Math.sin(t * 5)); g.scale(k, k); g.beginPath(); for (const [x, y] of [[0, -150], [85, -50], [38, -50], [38, 120], [-38, 120], [-38, -50], [-85, -50]]) g.lineTo(x, y); g.closePath(); g.lineWidth = 16; g.strokeStyle = '#3a2000'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#ffd02e'; g.fill(); g.restore(); ov.text('3 M', 215, 830, 100 * k + 1, '#ffd02e', '#3a2000', 18); } emo('scream', hd(fr)[0] + 20, hd(fr)[1] - 40, 100, K(36.0, 37.2)); }
  if (nm === 'tramp') emo('smirk', hd(fr)[0], hd(fr)[1] - 20, 110, K(38.25, 38.8));
  if (nm === 'pop') emo('scream', hd(bf)[0] - 260, hd(bf, 0, 0.3)[1], 190, K(40.5, 41.2));
  if (nm === 'shake') emo('wink', hd(fr)[0] + 60, hd(fr)[1] - 20, 120, K(42.25, 42.75));
  if (nm === 'tie') burst(44.95, ...pr(-0.6, by + 3.1, 0.8), 110);
  if (nm === 'hug') { const [x, y] = pr(0, by + 1.85, 0); hearts(47.8, 49.5, x, y, 5); emo('hearts', x, y - 60, 130, K(48.35, 49.2)); emo('think', hd(bf)[0] + 60, hd(bf)[1], 130, K(49.75, 50.7)); }
  if (nm === 'dad') emo('cool', hd(dad)[0] + 130, hd(dad)[1], 120, K(51.45, 52.15));
  if (nm === 'thumb') emo('thumb', hd(fr)[0] - 130, hd(fr)[1], 130, K(52.28, 52.98));
  if (nm === 'end') { emo('smirk', hd(dad)[0], hd(dad, 0, 0.75)[1], 140, K(53.95, 57)); emo('cry', hd(bf)[0] + 20, hd(bf, 0, 0.5)[1], 130, K(54.6, 57)); }
}

async function mk(key, o) {
  const c = makeCharacter({ avatar: AV[key], alti: true, skin: o.skin, caustic: false, scale: 1 }); c.alti = true; W.scene.add(c.root); const names = [];
  c.root.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const n = m.name + '|' + (m.material?.name || ''); names.push(n); if (o.paint) o.paint(m, n); });
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.ankleH = 0.08; c.seatDrop = 0.08;
  const hb = new THREE.Box3().setFromObject(c.head), bb = new THREE.Box3().setFromObject(c.root), f = (v) => [v.x, v.y, v.z].map((x) => (x / S).toFixed(2)).join(',');
  c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); console.warn(key, 'hip', (c.hipY / S).toFixed(2), 'box', f(bb.min), f(bb.max), 'head', f(hb.min), f(hb.max), names.join(' '));
  // a hat fitted to the head's own visible vertices above the brim line (frac of the head's height from the top)
  c.hat = (build, frac, m = 1.05) => {
    const pts = [], v = v3(), neckY = c.neck.getWorldPosition(v3()).y; c.root.traverse((q) => { if (!q.isMesh || !q.visible || !q.geometry.attributes.position) return; const b = new THREE.Box3().setFromObject(q); if (b.min.y < neckY - 0.4 || b.max.y - b.min.y > 4) return; const pa = q.geometry.attributes.position; for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); pts.push(c.neck.worldToLocal(q.localToWorld(v.clone()))); } });
    const top = Math.max(...pts.map((p) => p.y)), bot = Math.min(...pts.map((p) => p.y)), yb = top - frac * (top - bot), up = pts.filter((p) => p.y > yb - 0.05), b = new THREE.Box3().setFromPoints(up), hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2, cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2, hy = (top - yb) * (key === 'fr' ? 1.5 : 1.15);
    let k = 0, kd = 0; for (const p of up) { k = Math.max(k, Math.hypot((p.x - cx) / hx, (p.z - cz) / hz)); kd = Math.max(kd, Math.hypot((p.x - cx) / hx, Math.max(0, p.y - yb) / hy, (p.z - cz) / hz)); }
    console.warn(key, 'hat', top, bot, hx, hz, k, kd); const h = build(hx, hy, hz, k * m, kd * m); h.position.add(v3(cx, yb, cz)); c.neck.add(h); };
  return c;
}
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  const st = document.createElement('style'); st.textContent = '#cap .pink{color:#ff7ac0} #cap .green{color:#6be04a} #cap .blue{color:#4fc4ff} #cap .yellow{color:#ffcf3a} #cap .red{color:#ff4a3c}'; document.head.appendChild(st);
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1330px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)' }); ctx.capFade = false;
  await loadAlti(['neutral', 'shocked', 'surprised', 'nervous', 'focused', 'happy', 'sad', 'smug', 'angry', 'blink']);
  await loadPF(['grass-tuft-62e90c', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'flowering-magnolia-dd76cb', 'wildflower-68d3a1', 'medium-rock-e08405', 'lamp-post-c9e409', 'wire-trash-basket-269c1c', 'flower-bed-708e73']);
  W.emo = {}; await Promise.all(['wave', 'grimace', 'huff', 'eyes', 'hearts', 'brow', 'cool', 'bulb', 'angry', 'scream', 'wink', 'think', 'smirk', 'cry', 'thumb', 'clock'].map(async (n) => { const i = new Image(); i.src = `/web/assets/emoji934/${n}.png`; await i.decode(); W.emo[n] = i; }));
  U.skinGlow = 0.1;
  const cloth = (col, r = 0.8) => new THREE.MeshStandardMaterial({ color: col, roughness: r });
  W.bf = await mk('bf', { skin: '#f0c8a0', paint: (m, n) => { if (/UpperTorso|LowerTorso|UpperArm|LowerArm/.test(n) && m.material.map) { m.material = m.material.clone(); m.material.color.set('#8fd8b8'); } } });
  W.gf = await mk('gf', { skin: '#f5d0b0' });
  W.fr = await mk('fr', { skin: '#f0c8a0', paint: (m, n) => { if (/UpperLeg|LowerLeg/.test(n)) m.material = cloth('#f3e8d4'); if (/Foot/.test(n)) m.material = cloth('#fbf4e8', 0.5); if (/acc_|hair/i.test(n)) m.visible = false; } });
  W.dad = await mk('dad', { skin: '#efc4a0' });
  W.headP = (ch) => { ch.root.updateMatrixWorld(true); return ch.neck.localToWorld(ch.eyeL.clone()); }; W.hipsP = (ch) => { ch.root.updateMatrixWorld(true); return ch.hips.getWorldPosition(v3()); };
  W.fr.hat((hx, hy, hz, k, kd) => { const g = B9.backCap(hx * kd + 0.03, hy * kd, hz * kd + 0.03), hm = cloth('#4a2c1a', 0.7); hm.side = THREE.DoubleSide; const n = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.97, 0.42, 40, 1, true, PI * 0.5 - 0.05, PI + 0.1), hm); n.scale.set(hx * k * 1.02, 1, hz * k * 1.02); n.position.y = -0.3; n.castShadow = true; g.add(n); return g; }, 0.24);
  W.dad.hat((hx, hy, hz, k) => B9.pilotCap(hx * k + 0.03, hy, hz * k + 0.03), 0.2);
  // ---- the metre world
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  const gt = TR.grassTex(7); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(320, 320); const gr = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: gt, color: '#e0d8a8', roughness: 0.95 })); gr.rotation.x = -PI / 2; gr.receiveShadow = true; R.add(gr);
  const pt = FX.ctex(512, 512, (c, w, h) => { c.fillStyle = '#b08a62'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { c.fillStyle = ['#d9b68a', '#cfa878', '#e2c49c', '#c99d6e'][Math.floor(hash(x * 3 + y * 11) * 4)]; c.beginPath(); c.roundRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58, 8); c.fill(); } }, [60, 1.6]);
  for (const z of [9.5, -13]) { FX.box(160, 0.03, 2.2, FX.std('#ffffff', { map: pt, roughness: 0.9 }), 0, 0.012, z, R).castShadow = false; for (const s of [-1, 1]) FX.box(160, 0.08, 0.12, FX.std('#e8dcc8'), 0, 0.03, z + s * 1.15, R).castShadow = false; }
  B9.hedge(R, -16, 16, -4.6, 1.05, 1); B9.hedge(R, -30, 30, 17, 0.9, 5);
  W.Bg = new THREE.Group(); R.add(W.Bg); W.A = B9.bench(B9.BW, true, true); W.Bg.add(W.A); W.Bb = new THREE.Group(); R.add(W.Bb); { const b = B9.bench(B9.BW, false, true); b.position.x = -B9.BW / 2; W.Bb.add(b); }   // pivots on its own (right) leg
  W.booth = B9.booth(); W.Bg.add(W.booth); W.lift = B9.lift(); R.add(W.lift); W.tr = B9.trampoline(); R.add(W.tr); W.ball = B9.balloon(); R.add(W.ball); W.chair = B9.campChair(); W.chair.position.set(0.2, 0, 3.1); W.chair.rotation.y = PI; R.add(W.chair);
  W.inL = new THREE.PointLight('#ffd2a0', 0, 5 * S, 1.2); scene.add(W.inL);
  W.faL = new THREE.PointLight('#ffe0bc', 0, 2.4 * S, 1.2); scene.add(W.faL);
  W.hold = { saw: TR.saw(), bag: B9.chairBag(), shake: B9.shake() }; W.hold.bag.scale.setScalar(S); W.hold.shake.scale.setScalar(S * 1.15); for (const o of Object.values(W.hold)) scene.add(o);
  W.dust = Array.from({ length: 24 }, () => FX.box(0.02, 0.012, 0.015, FX.std('#e8c084'), 0, 0, 0, R)); W.pile = FX.mesh(new THREE.ConeGeometry(0.2, 0.1, 24), FX.std('#e2b878', { roughness: 1 }), 1.28, 0.045, 0, R);
  // ---- trees: oaks and pink magnolias behind (z < -7) and beyond the path (z > 19)
  { const oak = [], oak2 = [], pink = []; for (let i = 0; i < 130; i++) { const back = i % 3 !== 0, x = -46 + 92 * hash(i * 1.37 + 3), z = back ? -7.5 - 46 * hash(i * 2.9 + 1) ** 1.3 : 20 + 40 * hash(i * 2.3); if (Math.abs(z + 13) < 2.4) continue; if (back && z > -10 && Math.abs(x) < 2) continue; (i % 7 === 2 && Math.abs(z) > 17 ? pink : i % 2 ? oak : oak2).push({ x: x * S, z: z * S, ry: hash(i) * 6, s: 0.6 + 0.4 * hash(i * 7) }); } oak2.push({ x: 4.2 * S, z: -9.4 * S, ry: 1, s: 0.75 }); oak.push({ x: -2.2 * S, z: -8.2 * S, ry: 1, s: 0.75 }, { x: 7 * S, z: -8.6 * S, ry: 4, s: 0.8 }); pfMany('broadleaf-oak-997c22', oak, scene); pfMany('oak-tree-50ee7c', oak2, scene); pfMany('flowering-magnolia-dd76cb', pink, scene); }
  { const tl = []; for (let i = 0; i < 5200; i++) { const x = -15 + 30 * hash(i * 1.91 + 3), z = -20 + 38 * hash(i * 2.73 + 3); if (Math.abs(z - 9.5) < 1.4 || Math.abs(z + 13) < 1.4 || (x > -2.4 && x < 4.4 && z > -1.2 && z < 2.1)) continue; tl.push({ x: x * S, z: z * S, ry: hash(i) * 6, s: 0.34 + 0.34 * hash(i + 28) }); } const g = pfMany('grass-tuft-62e90c', tl, scene), tm = new THREE.MeshStandardMaterial({ color: '#6fa02c', roughness: 0.85 }); g.traverse((o) => { if (o.isInstancedMesh) { o.material = tm; o.castShadow = false; } });
    pfMany('wildflower-68d3a1', Array.from({ length: 260 }, (_, i) => ({ x: (-13 + 26 * hash(i * 3.3)) * S, z: (i % 2 ? -3.2 - 0.9 * hash(i * 4.1) : 2.4 + 6 * hash(i * 4.1)) * S, ry: i, s: 0.9 + 0.5 * hash(i + 4) })), scene); pfMany('medium-rock-e08405', Array.from({ length: 9 }, (_, i) => ({ x: (-12 + 24 * hash(i * 3.3 + 7)) * S, z: -3.6 * S, ry: i, s: 0.22 })), scene); pfMany('flower-bed-708e73', [-7.5, -4.2, 4.6, 8].map((x) => ({ x: x * S, z: -3.4 * S, ry: 0, s: 0.8 })), scene); }
  for (const [x, z] of [[-4.6, -3.9], [5.6, -3.9], [-5, 7.9], [6, 7.9]]) { const l = pf('lamp-post-c9e409'); l.position.copy(M(x, 0, z)); scene.add(l); } for (const x of [-2.6, -3.3]) { const b = pf('wire-trash-basket-269c1c'); b.position.copy(M(x, 0, -2.9)); scene.add(b); }
  FX.skyline(R, -150).position.x = -25; { const s2 = FX.skyline(R, -150); s2.rotation.y = PI; s2.position.x = 25; } W.clouds = FX.clouds(scene);
  W.petN = 130; W.pet = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 6), new THREE.MeshStandardMaterial({ color: '#ffb0cf', side: THREE.DoubleSide, roughness: 0.6 }), W.petN); W.pet.frustumCulled = false; W.pet.userData.noAO = true; R.add(W.pet);
  W.rimP = new THREE.DirectionalLight('#ffc98e', 0); scene.add(W.rimP, W.rimP.target); W.ov = FX.overlay(); W.fxA = installActionFX(ctx); W.shots = shots(); window.__ep934 = { W, THREE, ctx };
  return expose(ctx, renderAt, 14, C);
}
