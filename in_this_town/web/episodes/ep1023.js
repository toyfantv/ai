// ep1023 "Can a Bullet Kill a Crocodile?": a shot-for-shot remake of YouTube AtPy447-jNw (ZipStories, 21.92 s, 9:16) on its ORIGINAL
// audio, unchanged (tools/ep1023/mkep.py: one-word white captions mid-frame, as the Short has them). Warm golden-hour light on a
// muddy riverbank instead of the Short's blue grid void.
// 0 over the shoulder, a man fires a pistol at a crocodile far down the bank | 0.62 the pistol close | 0.82 low down the bank, the bullet
// flies past | 2.0 the crocodile charges at the camera and roars ("kill it instantly") | 4.84 front, the jaws open | 5.9 three-quarter
// | 6.74 the side ("A crocodile's body") | 7.6 a gorilla pounds its back ("attacks from other animals") | 10.2 the body cross-section:
// scutes, skin (10.58), muscle (11.84), the spine | 13.0 the skull turns ("heavily reinforced", mono beat) | 15.0 the hide turns to steel
// plates ("natural armor") | 16.6 first person: the pistol fires ("low-caliber") | 17.4 behind the bullet, the crocodile charging | 18.9
// its head: the bullet hits (19.3, impact frame) | 19.6 the bullet bounces off, flattened, and drops in the mud | 20.6 the crocodile
// lunges and knocks the man down ("making you the target").
// Set (metres): the near bank runs along x at z 0.3..8 (y 0.25), the river at z < -1, the far bank at z < -22. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { planeMirror, riverWater } from '../engine/cryingriver.js';
import * as T7 from '../engine/toaster769.js';
import * as C9 from '../engine/croc997.js';
import * as CR from '../engine/croc1023.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const { S, M, hash } = T7;
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1023', qn = (k, d) => +(Q.get(k) ?? d), AVID = 'farm_ep34_soldier_a', CK = CR.CK, PI = Math.PI;
// ---- helpers (the ep997 set)
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY ?? 2; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.neck.visible = true; }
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
const rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function place(c, p, yaw = 0, o = {}) { c.root.position.copy(p); c.root.rotation.y = yaw; if (o.pitch) c.root.rotation.x = o.pitch; if (o.roll) c.root.rotation.z = o.roll; c.root.updateMatrixWorld(true); }

// ---- light: warm golden hour (an amber key low from the left-front, a dim cooler fill), vivid and clear
const BASE = { ...DAY, ...P({ top: '#3b8fe0', horizon: '#ffdcae', haze: '#ffd8a8', sunColor: '#ffc88a', hemiSky: '#e2e4e8', hemiGround: '#6e6038' }),
  sunDir: v3(-0.5, 0.55, 0.65), sunI: qn('sun', 3.4), hemiI: qn('hemi', 1.0), amb: 0.1, envI: 0.45, bounce: 0.3, exposure: qn('ex', 1.15), sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.14), contrast: qn('con', 1.08), clarity: qn('cla', 0.32), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENVS = { a: BASE, b: { ...BASE, sunDir: v3(0.55, 0.55, 0.62) }, c: { ...BASE, sunDir: v3(-0.62, 0.5, -0.6) } };
// ---- the ground (metres)
const gB = (x, z) => {
  const near = -0.6 + 0.85 * smooth(-2.6, 0.3, z + 0.3 * Math.sin(x * 0.4)) + 0.4 * smooth(8, 14, z) + 1.8 * smooth(14, 32, z);
  const far = -0.6 + 1.1 * smooth(21, 24, -z + 0.6 * Math.sin(x * 0.3)) + 2.5 * smooth(26, 42, -z);
  return Math.max(near, far) + 0.025 * Math.sin(x * 2.3 + z) * Math.sin(z * 2.9 - x) + 0.04 * Math.sin(x * 0.7 + 1) * smooth(1, 6, z);
};
const BZ = 3.0;                                    // the crocodile's lane along the bank
const G0 = (x) => gB(x, BZ);
// ---- the timeline
const T = { flash: 0.62, lane: 0.82, charge: 2.0, front: 4.84, threeq: 5.9, side: 6.74, gor: 7.6, sect: 10.2, skull: 13.0, armor: 15.0, fps: 16.6, chase: 17.4, head: 18.9, hit: 19.3, bounce: 19.6, target: 20.6, end: 21.92,
  fire1: 0.38, fire2: 16.98, lunge: 20.85 };
const MAN = { x: 3.2, z: BZ + 0.15 };
const GHITS = [8.12, 8.6, 9.12, 9.6];
const STOP = -6.2;                                 // where the first charge stops (the crocodile's root, x)
// where the crocodile is (root x along the lane) and its gait phase
function crocX(t) {
  if (t < T.front) { const u = clamp(t / 3.55); return lerp(-27, STOP, 1 - (1 - u) ** 2.2); }
  if (t < T.fps) return STOP;
  if (t < T.hit + 0.02) { const u = (t - T.fps) / (T.hit - T.fps); return lerp(-21, -6.6, u); }
  if (t < T.lunge) return -6.6 + 3.4 * (t - T.hit) - 0.6 * (t - T.hit) ** 2;
  return lerp(-1.6, 1.45, easeOut(smooth(T.lunge, T.lunge + 0.32, t)));
}
const speedAt = (t) => Math.abs(crocX(t + 0.01) - crocX(t - 0.01)) / 0.02;
function gaitAt(t) { let ph = 0; const dt = 1 / 60; for (let s = Math.max(0, t < T.fps ? 0 : T.fps); s < t; s += dt) ph += speedAt(s) * dt / 1.25 * 2 * PI; return ph; }
// the bullets: the first flies past the low camera; the second is the one that bounces
const MUZ = () => W.pistol.localToWorld(W.pistol.muzzle.clone());
function crocPose(t) {
  const c = W.croc, x = crocX(t), sp = speedAt(t), ga = gaitAt(t), st = clamp(sp / 4.5) * 0.85;
  c.visible = !(t >= T.sect && t < T.armor);
  c.position.copy(M(x, G0(x + 1) - 0.02, BZ)); c.rotation.set(0, PI / 2, 0);
  let jaw = -0.18, head = 0;
  if (t < T.front) { const o = ease(3.72, 3.98, t) * (1 - ease(4.42, 4.75, t)); jaw = lerp(-0.18, 0.55, o); head = 0.3 * o; }
  else if (t < T.gor) { const o = ease(5.32, 5.55, t) * (1 - ease(7.05, 7.4, t)); jaw = lerp(-0.18, 0.5, o) + 0.03 * Math.sin(t * 7) * o; head = 0.24 * o; }
  else if (t < T.sect) { const hits = GHITS, hk = hits.reduce((a, h) => a + Math.exp(-Math.max(0, t - h) * 9) * (t > h ? 1 : 0), 0); jaw = -0.18 + 0.35 * clamp(hk); head = 0.12 * clamp(hk); c.position.y -= 0.03 * S * clamp(hk); }
  else if (t >= T.fps && t < T.hit) { jaw = -0.12; }
  else if (t >= T.hit && t < T.lunge) { const k = Math.exp(-Math.max(0, t - T.hit) * 6); head = -0.1 * k; jaw = -0.18; }
  else if (t >= T.lunge) { const o = ease(T.lunge, T.lunge + 0.16, t) * (1 - ease(T.lunge + 0.34, T.lunge + 0.46, t)); jaw = lerp(-0.18, 0.62, o); head = 0.25 * o; c.position.y += 0.18 * S * Math.sin(PI * smooth(T.lunge, T.lunge + 0.4, t)); }
  c.pose({ jaw, head, sway: 0.35 * st, ph: ga * 0.5, gait: ga, stride: st, lift: 0 });
  c.U.uArmor.value = t >= T.armor && t < T.fps ? ease(T.armor + 0.15, T.armor + 0.7, t) : 0;
  c.U.uGlow.value = 0;
}
const headTop = () => W.croc.at(0, 8.6, 17.5, 1);                      // between the eyes
// ---- shots
function shots() {
  const X = []; const add = (name, t0, env, f) => X.push({ name, t0: () => t0, t1: () => 0, env, f });
  const mp = (x, y, z) => M(x, y, z);
  add('aim', 0, 'a', (u, t) => { const k = easeInOut(u); return { pos: mp(MAN.x + lerp(1.7, 1.55, k), 1.85, MAN.z - lerp(0.32, 0.28, k)), look: mp(-10, 0.7, BZ + 0.35), fov: 44 }; });
  add('flash', T.flash, 'a', (u) => { const g = W.pistol.position.clone(); return { pos: g.clone().add(M(-0.4 - 0.05 * u, 0.18, -1.15)), look: g.clone().add(M(-0.2, 0.0, 0)), fov: 36 }; });
  add('lane', T.lane, 'a', (u) => ({ pos: mp(lerp(1.6, 0.9, u), 0.55, BZ + 0.1), look: mp(-20, 0.5, BZ - 0.1), fov: 42 }));
  add('charge', T.charge, 'a', (u, t) => { const k = ease(2.0, 4.0, t); return { pos: mp(lerp(0.4, -0.6, k), lerp(0.55, 0.62, k), BZ + 0.05), look: mp(-12, lerp(0.45, 0.6, k), BZ), fov: lerp(42, 46, k) }; });
  add('front', T.front, 'a', (u) => ({ pos: mp(STOP + 4.2 - 0.25 * u, 0.75, BZ + 0.2), look: mp(STOP + 0.4, 0.42, BZ), fov: 44 }));
  add('threeq', T.threeq, 'b', (u) => ({ pos: mp(STOP + 3.6 + 0.2 * u, 0.85, BZ + 2.7), look: mp(STOP + 0.2, 0.4, BZ), fov: 46 }));
  add('side', T.side, 'b', (u) => ({ pos: mp(STOP + 0.2 + 0.25 * u, 1.0, BZ + 5.6), look: mp(STOP - 0.1, 0.42, BZ), fov: 48 }));
  add('gor', T.gor, 'b', (u, t) => { const k = ease(T.gor, 9.4, t), w = ease(9.4, 10.2, t), a = lerp(0.5, -0.1, k); return { pos: mp(STOP + 0.4 + Math.sin(a) * lerp(3.8, 5.6, w), lerp(1.05, 1.35, w), BZ + Math.cos(a) * lerp(3.8, 5.6, w)), look: mp(STOP - 0.1, lerp(0.85, 0.7, w), BZ - 0.5), fov: 48 }; });
  add('sect', T.sect, 'a', (u, t) => { const k = ease(T.sect, 11.6, t), m2 = ease(11.5, 12.4, t); const Cn = W.SEC, fw = v3(Math.sin(0.35), 0, Math.cos(0.35)); return { pos: Cn.clone().addScaledVector(fw, lerp(2.4, 1.2, k) * S - 0.25 * m2 * S).add(M(lerp(-0.2, -0.3, k) + 0.15 * m2, lerp(0.3, 0.35, k) - 0.2 * m2, 0)), look: Cn.clone().add(M(lerp(0, -0.3, k) + 0.18 * m2, lerp(0.0, 0.2, k) - 0.18 * m2, 0)), fov: 42 }; });
  add('skull', T.skull, 'a', (u) => { const Cn = W.SKP; return { pos: Cn.clone().add(M(0.15, 0.5 - 0.05 * u, 1.55 - 0.15 * u)), look: Cn.clone().add(M(0, 0.12, 0)), fov: 42 }; });
  add('armor', T.armor, 'b', (u) => ({ pos: mp(STOP + 1.9 + 0.3 * u, 0.95, BZ + 3.3), look: mp(STOP - 0.4, 0.45, BZ), fov: 46 }));
  add('fps', T.fps, 'a', (u) => { W.man.root.updateMatrixWorld(true); const e = W.headP(W.man).add(M(0.45, 0.3, 0.02)); return { pos: e, look: M(-18, 0.9, BZ), fov: 50 }; });
  add('chase', T.chase, 'a', (u, t) => { const b = W.b2.position; return { pos: b.clone().add(M(lerp(0.75, 0.5, u), 0.11, 0.16)), look: b.clone().add(M(-3, -0.06, -0.02)), fov: 42 }; });
  add('head', T.head, 'a', (u, t) => { const h = headTop(), k = ease(T.head, T.hit, t); return { pos: h.clone().add(M(lerp(1.0, 0.36, k), lerp(0.28, 0.2, k), lerp(0.28, 0.12, k))), look: h.clone().add(M(0, 0.02, 0)), fov: 40 }; });
  add('bounce', T.bounce, 'a', (u, t) => { const b = W.b2.position; return { pos: b.clone().add(M(0.3, 0.15, 0.5)).setY(Math.max(b.y + 0.1 * S, (G0(b.x / S) + 0.14) * S)), look: b.clone(), fov: 40 }; });
  add('target', T.target, 'c', (u) => ({ pos: mp(lerp(3.0, 3.2, u), 1.95, BZ + 5.6), look: mp(3.55, 0.45, BZ + 0.1), fov: 52 }));
  X.forEach((x, i) => { const n = X[i + 1]; x.t1 = n ? () => n.t0() : () => 99; }); return X;
}
// ---- the man: aims, (FPS), watches the bounce, is knocked down
function poseMan(t, shot) {
  const c = W.man; rs(c); c.root.visible = true; W.pistol.visible = true; const R = c.rightSide, Lf = c.leftSide, yaw = -PI / 2, f = fwd(yaw), r = rgt(yaw);
  const show = ['aim', 'flash', 'fps', 'target', 'lane'].includes(shot);
  if (!show) { c.root.visible = false; W.pistol.visible = false; return; }
  const down = smooth(T.lunge + 0.12, T.lunge + 0.55, t);
  if (t < T.lunge + 0.12) {
    place(c, M(MAN.x, gB(MAN.x, MAN.z), MAN.z), yaw);
    const aimUp = t < T.target ? 1 : 1 - ease(T.target, T.target + 0.25, t);
    const rec = (t > T.fire1 && t < T.fire1 + 0.2 ? Math.exp(-(t - T.fire1) * 18) : 0) + (t > T.fire2 && t < T.fire2 + 0.2 ? Math.exp(-(t - T.fire2) * 18) : 0);
    const sh = W.headP(c), g0 = sh.clone().add(M(0, -0.2 + 0.06 * rec, 0)).addScaledVector(f, (0.55 - 0.05 * rec) * S).addScaledVector(r, -0.04 * S);
    const low = c.arms[R].getWorldPosition(v3()).addScaledVector(f, 0.3 * S).add(M(0, -0.45, 0));
    const gp = g0.clone().lerp(low, 1 - aimUp), dir = f.clone().add(v3(0, -0.02 + 0.4 * rec, 0)).lerp(v3(f.x, -1.6, f.z), 1 - aimUp).normalize();
    W.pistol.position.copy(gp); W.pistol.up.set(0, 1, 0); W.pistol.lookAt(gp.clone().add(dir)); W.pistol.updateMatrixWorld(true);
    arm(c, R, W.pistol.localToWorld(W.pistol.grip.clone()), v3(0, -1, 0).addScaledVector(r, 0.6)); if (aimUp > 0.3) arm(c, Lf, W.pistol.localToWorld(W.pistol.grip.clone().add(M(0.035, -0.02, 0))), v3(0, -1, 0).addScaledVector(r, -0.7));
    c.torso.rotation.x = 0.05; c.neck.rotation.x = -0.05 * aimUp; c.neck.visible = shot !== 'fps';
    face(c, t > T.target + 0.1 ? 'shocked' : 'focused', t, 0.3, { noBlink: t > T.target });
  } else {   // knocked back: thrown onto his back, the pistol flies
    const u = easeOut(clamp((t - T.lunge - 0.12) / 0.4));
    place(c, M(MAN.x + 0.25 * u, gB(MAN.x + 0.9, MAN.z) + 0.3 * Math.sin(PI * u) + 0.16 * u, MAN.z + 0.1 * u), yaw, { pitch: -1.5 * u });
    for (const sd of [0, 1]) { const si = sd === Lf ? 1 : -1; c.arms[sd].rotation.set(-2.4 * u, 0, si * 0.6 * u); c.elbow[sd].rotation.x = -0.6; }
    c.legs[0].rotation.x = -0.9 * u; c.legs[1].rotation.x = -0.35 * u; c.knee[0].rotation.x = 0.9 * u; c.knee[1].rotation.x = 0.4 * u; c.neck.rotation.x = 0.2 * u;
    face(c, 'terrified', t, 0, { noBlink: true });
    const d = t - T.lunge - 0.12; W.pistol.position.copy(M(MAN.x - 0.2 + 1.6 * d, 1.2 + 3.2 * d - 4.9 * d * d, MAN.z + 0.6 * d)); W.pistol.position.y = Math.max(W.pistol.position.y, (gB(MAN.x + 1, MAN.z) + 0.03) * S); W.pistol.rotation.set(d * 9, d * 5, d * 7);
  }
}
// ---- the gorilla: rears up and pounds the crocodile's back
function poseGor(t) {
  const g = W.gor; g.visible = t >= T.gor - 0.05 && t < T.sect;
  if (!g.visible) return;
  // each hit: both fists up overhead (0.3 s), then down onto the crocodile's back at the beat
  let a = 0.45 + 0.04 * Math.sin(t * 5), lean = 0;
  for (const h of GHITS) { const d = t - h; if (d > -0.42 && d < 0.3) { const up = easeOut(smooth(-0.42, -0.14, d)), dn = easeIn(smooth(-0.14, 0, d)), rel = smooth(0.08, 0.3, d); a = lerp(lerp(0.45, 1.25, up), 1.05, dn) * (1 - rel) + 0.45 * rel; lean = (0.22 * dn - 0.28 * up * (1 - dn)) * (1 - rel); } }
  g.position.copy(M(STOP - 0.35, gB(STOP - 0.35, BZ - 0.95), BZ - 0.95)); g.rotation.set(0, 0.0, 0);
  g.pose({ armL: a, armR: a, lean, twist: 0.05 * Math.sin(t * 3) });
}
// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t); const s0 = W.shots.find((s) => s.name === sh.name);
  applyEnv(ctx, { ...ENVS[s0.env] });
  crocPose(t); poseGor(t); bullets(t); poseMan(t, sh.name); W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);   // the camera follows things placed this frame
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.sec.visible = sh.name === 'sect'; W.skull.visible = W.rock.visible = sh.name === 'skull';
  if (sh.name === 'skull') { const a = 0.9 + 1.4 * smooth(T.skull, T.armor, t); W.skull.rotation.set(0, a, 0); W.turn.rotation.y = a; }
  if (sh.name === 'sect') { const M2 = W.sec.mats; M2.skin.emissive.set('#ff8a50'); M2.skin.emissiveIntensity = 0.35 * Math.exp(-Math.max(0, t - 10.58) * 3) * (t > 10.5 ? 1 : 0); M2.muscle.emissive.set('#ff3020'); M2.muscle.emissiveIntensity = 0.3 * Math.exp(-Math.max(0, t - 11.84) * 3) * (t > 11.8 ? 1 : 0); }
  W.fx(t, sh);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = 6 * S;
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimC.position.copy(sh.look).addScaledVector(fw, dist).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.fill.position.copy(sh.pos).add(v3(0, 1.5 * S, 0));
    W.rimP.intensity = 0.8; W.rimC.intensity = 0.5; W.fill.intensity = qn('fill', 0.35); for (const l of [W.rimP, W.rimC, W.fill]) { l.target.position.copy(sh.look); l.target.updateMatrixWorld(); } }
  const wd = (a, b) => t >= a && t < b; let afx = {};
  if (wd(2.0, 3.45) || wd(T.chase, T.head)) afx = { streak: 0.5, angle: 0 };
  if (wd(T.hit, T.hit + 1 / 60)) afx = { impact: 1, cx: 0.5, cy: 0.5 }; else if (wd(T.hit, T.hit + 0.28)) afx = { focus: 0.45, cx: 0.5, cy: 0.5 };
  if (wd(T.lunge, T.lunge + 1 / 60)) afx = { impact: 1, cx: 0.55, cy: 0.5 }; else if (wd(T.lunge, T.lunge + 0.5)) afx = { focus: 0.4, cx: 0.55, cy: 0.5 };
  W.fxA.set(t, afx);
  W.cm.set(wd(13.62, 14.5) ? { mono: 1, contrast: 1.2, only: [W.skull] } : {});
  W.water.U.uTime.value = t; W.mir.render(sh.pos, sh.look, sh.fov, [W.water], []);
  ctx.sky.mesh.position.copy(sh.pos);
  frame(ctx, t, sh, { steady: true, shake: wd(3.75, 4.3) ? 0.5 : wd(T.hit, T.hit + 0.25) ? 0.6 : wd(T.lunge, T.lunge + 0.4) ? 0.7 : 0, shadowSpan: 26 });
  return sh.name;
}
// ---- the bullets (pure functions of t)
function bullets(t) {
  const b1 = W.b1, b2 = W.b2; b1.visible = b2.visible = false;
  if (t >= 1.12 && t < T.charge) { const u = (t - 1.12) / (T.charge - 1.12); b1.visible = true; b1.position.copy(M(lerp(0.8, -12, u ** 2.2), lerp(0.44, 0.5, u), BZ + 0.1)); b1.rotation.set(0, -PI / 2, 0); b1.m.rotation.z = t * 40; }
  if (t >= T.chase && t < T.bounce + 1.2) {
    const tgt = () => headTop();
    if (t < T.hit) { const u = (t - T.chase) / (T.hit - T.chase), h = tgt(), a = M(MAN.x - 0.7, 1.42, MAN.z); b2.visible = true; b2.position.copy(a.lerp(h.clone().add(M(0.02, 0.01, 0)), easeIn(u) * 0.35 + u * 0.65)); b2.lookAt(h); b2.m.rotation.z = t * 40; b2.scale.setScalar(2.2); }
    else { const d = t - T.hit; b2.visible = true; crocPose(T.hit); W.hitP = headTop(); crocPose(t); const p0 = W.hitP;
      const y = 0.0 + 1.9 * d - 4.9 * d * d, gy = (G0(p0.x / S + 0.6 * d) + 0.015) * S; b2.position.copy(p0).add(M(0.55 * d, Math.max(y, -9), 1.5 * d)); if (b2.position.y < gy) b2.position.y = gy; b2.rotation.set(d * 22, d * 13, d * 7); b2.scale.set(2.6, 2.6, 1.2); }
  }
}
// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AVID] }); const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1030px', webkitTextStroke: '9px #000', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', color: '#ffffff' }); ctx.capFade = false;
  await loadAlti(['neutral', 'focused', 'shocked', 'terrified', 'trolle']);
  await Promise.all([CR.load(), loadPF(['banana-plant-978d7f', 'palm-tree-a307da', 'tree-fern-78320e', 'fern-clump-90ff4b', 'tropical-fern-bush-c70147', 'taro-plant-8c0493', 'river-reed-cluster-cba87e', 'cattail-reed-6abbb3', 'reed-bed-bbbefb', 'river-stone-cluster-0b55bc', 'mulberry-tree-032f4e', 'grass-tuft-62e90c', 'fern-covered-boulder-2e0375'])]);
  U.skinGlow = 0.1;
  const c = makeCharacter({ avatar: AVID, alti: true, skin: '#f0c8a0', caustic: false, scale: 1 }); c.alti = true; scene.add(c.root); W.man = c;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; let up = o, inHead = false; while (up) { if (up === c.neck || up === c.head) inHead = true; up = up.parent; } if (!inHead && o.material && o.material.map) { o.material = o.material.clone(); o.material.color.set('#3c66c0').multiplyScalar(4.6); } } }); jointify(c);
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); { const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; }
  { const hb = new THREE.Box3().setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()).add(v3(0, 0.05 * S, 0))); }
  c.elbow.forEach((e) => { const bb = new THREE.Box3(); e.children.forEach((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().translate(m.position)); } }); const sz = bb.getSize(v3()), ce = bb.getCenter(v3()), h = sz.y * 0.42; const m = new THREE.Mesh(new RoundedBoxGeometry(sz.x * 1.04, h, sz.z * 1.04, 4, sz.x * 0.14), new THREE.MeshStandardMaterial({ color: '#f0c8a0', roughness: 0.65 })); m.position.set(ce.x, bb.min.y + h / 2 - 0.02, ce.z); m.castShadow = m.receiveShadow = true; e.add(m); });
  W.headP = (ch) => { ch.root.updateMatrixWorld(true); return ch.neck.localToWorld(ch.eyeL.clone()); };
  W.croc = CR.croc(); scene.add(W.croc);
  W.gor = CR.gorilla(); scene.add(W.gor);
  W.pistol = CR.pistol(); W.pistol.scale.setScalar(1.8); scene.add(W.pistol); console.warn('pistol', JSON.stringify(W.pistol.info), 'gorilla', JSON.stringify(W.gor.info));
  W.b1 = CR.bullet(); W.b1.scale.setScalar(3.0); W.b2 = CR.bullet(); scene.add(W.b1, W.b2);
  W.sec = CR.section(); W.SEC = M(9, 1.05, BZ + 0.6); W.sec.position.copy(W.SEC); W.sec.rotation.y = 0.35; scene.add(W.sec);
  W.SKP = M(13.5, gB(13.5, BZ + 0.4) + 0.6, BZ + 0.4); W.skull = CR.skull(); W.skull.position.copy(W.SKP); scene.add(W.skull); console.warn('skull', JSON.stringify(new THREE.Box3().setFromObject(W.skull)));
  { const r = new THREE.Group(), wood = T7.canvasTex(256, 256, (c) => { c.fillStyle = '#7a4a26'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${60 + 40 * hash(i)},${30 + 20 * hash(i)},16,0.5)`; c.lineWidth = 1 + 2 * hash(i * 3); c.beginPath(); c.arc(128, 128, 4 + 2 * i + 3 * hash(i * 5), 0, 6.3); c.stroke(); } });
    const ped = new THREE.Mesh(new RoundedBoxGeometry(0.62 * S, 0.55 * S, 0.62 * S, 4, 0.03 * S), new THREE.MeshStandardMaterial({ color: '#b4a088', roughness: 0.85 })); ped.position.y = -0.33 * S; r.add(ped);
    W.turn = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * S, 0.42 * S, 0.05 * S, 48), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5 })); W.turn.position.y = -0.025 * S; r.add(W.turn);
    r.position.copy(W.SKP); r.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(r); W.rock = r; }
  W.rimP = new THREE.DirectionalLight('#ffd09a', 0); W.rimC = new THREE.DirectionalLight('#ffe2b8', 0); W.fill = new THREE.DirectionalLight('#dfe4f2', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target, W.fill, W.fill.target);
  // ---- the riverbank
  { const G = new THREE.Group(); scene.add(G);
    const mt = CR.mudTex(5, '#9a7550'); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.anisotropy = 8;
    G.add(C9.terrain(170, 120, 300, gB, new THREE.MeshStandardMaterial({ map: mt, bumpMap: mt, bumpScale: 2.5, roughness: 0.82 }), 4));
    W.mir = planeMirror(ctx, { w: 720, h: 1280 }); W.water = riverWater(W.mir, { flow: 0.4, color: '#6a5030', deep: '#3a2814', refl: 0.8 }); W.water.scale.set(1.2, 6, 1); G.add(W.water);
    const scat = (id, list) => pfMany(id, list.map((p) => ({ ...p, x: p.x * S, y: p.y * S, z: p.z * S })), G);
    const at = (x, z, s = 1) => ({ x, y: gB(x, z) - 0.04, z, s });
    const gen = (n, seed, f) => { const o = []; for (let i = 0; i < n * 4 && o.length < n; i++) { const q = f(hash(i * 1.71 + seed), hash(i * 2.93 + seed * 3), hash(i * 4.37 + seed * 7)); if (q) o.push({ ry: hash(i * 9.1 + seed) * 6.28, ...q }); } return o; };
    const lane = (x, z) => z > 0.6 && z < 9.6 && x > -32 && x < 17;    // the open mud: the lane, the man, the props
    const rd = (id, n, seed, x0, x1, z0, z1, s0, ok = () => true) => scat(id, gen(n, seed, (a, b, c2) => { const x = lerp(x0, x1, a), z = lerp(z0, z1, b); return ok(x, z) && !lane(x, z) ? at(x, z, s0 * (0.75 + 0.5 * c2)) : null; }));
    rd('river-reed-cluster-cba87e', 160, 3, -45, 40, 10, 13, 1.1); rd('cattail-reed-6abbb3', 170, 4, -45, 40, 10.2, 13.5, 1.15); rd('reed-bed-bbbefb', 60, 5, -45, 40, 10.5, 14, 1.0);
    rd('river-reed-cluster-cba87e', 50, 6, -45, 40, -0.9, 0.5, 1.0); rd('grass-tuft-62e90c', 320, 17, -45, 40, 0.4, 12, 0.8); rd('fern-clump-90ff4b', 110, 18, -45, 40, 11, 16, 1.1);
    rd('banana-plant-978d7f', 12, 20, -45, 40, 10, 16, 1.1); rd('taro-plant-8c0493', 70, 61, -45, 40, 11, 15, 1.3); rd('palm-tree-a307da', 26, 23, -50, 45, 12, 26, 1.0); rd('mulberry-tree-032f4e', 46, 26, -55, 50, 14, 34, 1.4); rd('tree-fern-78320e', 24, 29, -50, 45, 12, 17, 1.1);
    rd('river-reed-cluster-cba87e', 200, 13, -60, 60, -21.5, -24, 1.4); rd('cattail-reed-6abbb3', 200, 14, -60, 60, -21.8, -24.5, 1.4); rd('fern-clump-90ff4b', 120, 19, -60, 60, -24, -29, 1.5); rd('banana-plant-978d7f', 10, 21, -60, 60, -25, -30, 1.2);
    rd('taro-plant-8c0493', 90, 62, -60, 60, -24, -28, 1.6); rd('mulberry-tree-032f4e', 80, 27, -70, 70, -28, -46, 1.5); rd('palm-tree-a307da', 40, 24, -70, 70, -26, -40, 1.1); rd('tree-fern-78320e', 36, 28, -60, 60, -25, -31, 1.2);
    scat('river-stone-cluster-0b55bc', gen(60, 41, (a, b, c2) => { const x = -40 + 80 * a, z = -1.2 + 2.0 * b; return at(x, z, 0.4 + 0.6 * c2); }));
    scat('fern-covered-boulder-2e0375', [at(17.5, 2.2, 0.7), at(-31, 6.2, 0.8), at(7, 10.2, 0.5), at(11.5, 10.4, 0.6)]);
    for (let i = 0; i < 10; i++) { const x = -40 + i * 9, z = -23.5 - 2 * hash(i), q = C9.bamboo(12, 0.9, 9, 20 + i); q.position.set(x * S, gB(x, z) * S, z * S); G.add(q); }
    const lot = (x, z, r, col) => { const p = C9.lilyPad(r); p.position.set(x * S, 0.03 * S, z * S); p.rotation.y = hash(x * 3 + z) * 6; G.add(p); if (col) { const f = C9.lotus(col, 1); f.position.set((x + r * 0.9) * S, 0.05 * S, z * S); f.scale.setScalar(1.15); G.add(f); } };
    for (let i = 0; i < 40; i++) lot(-35 + 70 * hash(i * 3.1), -3 - 16 * hash(i * 5.3), 0.25 + 0.2 * hash(i), hash(i * 7) < 0.35 ? (hash(i * 11) < 0.5 ? '#ff9ac0' : '#fff0a8') : null);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, d = 110 + 25 * hash(i * 3), r = 26 + 12 * hash(i * 5), m = new THREE.Mesh(new THREE.SphereGeometry(r * S, 24, 14), new THREE.MeshStandardMaterial({ color: ['#5f8f2e', '#78a038', '#4f8432'][i % 3], roughness: 1 })); m.scale.set(1.4, 0.55 + 0.4 * hash(i * 7), 1); m.position.set(Math.cos(a) * d * S, -8 * S, Math.sin(a) * d * S); G.add(m); }
  }
  W.fxA = installActionFX(ctx); W.cm = installColorMono(ctx);
  installFX(scene); W.shots = shots(); window.__ep1023 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 4.0, T);
}
// ---------------------------------------------------------------- VFX, pure functions of t
function installFX(scene) {
  const flameT = T7.canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,230,120,1)'); g.addColorStop(0.55, 'rgba(255,140,30,0.75)'); g.addColorStop(1, 'rgba(255,70,0,0)'); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, r = i % 2 ? 46 + 20 * hash(i) : 92 + 36 * hash(i * 3); c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.closePath(); c.fill(); });
  const fl = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); scene.add(s); return s; });
  const light = new THREE.PointLight('#ffa040', 0, 6 * S, 1.5); scene.add(light);
  const drop = new THREE.SphereGeometry(0.012 * S, 8, 6), spM = new THREE.MeshBasicMaterial({ color: '#ffd080', toneMapped: false }), mudM = new THREE.MeshStandardMaterial({ color: '#6a4c30', roughness: 0.9 });
  const pool = (m, n) => { const im = new THREE.InstancedMesh(drop, m, n); im.frustumCulled = false; scene.add(im); return im; }; const sp = pool(spM, 120), mud = pool(mudM, 160), o = new THREE.Object3D(), cnt = {};
  const burst = (im, p, dt, life, n, seed, f) => { if (dt < 0 || dt > life) return; for (let i = 0; i < n; i++) { const v = f((k) => hash(i * 7.13 + seed * 3.7 + k * 11.3)); o.position.copy(p).add(v3(v.x * dt, v.y * dt - 4.9 * dt * dt, v.z * dt).multiplyScalar(S)); o.scale.setScalar((v.s || 1) * (1 - 0.7 * dt / life)); o.updateMatrix(); const j = cnt[im.uuid]++; if (j < im.instanceMatrix.count) im.setMatrixAt(j, o.matrix); } };
  const smoke = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.softTex, color: '#efe4d0', transparent: true, depthWrite: false })); scene.add(s); smoke.push(s); }
  const dust = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.softTex, color: '#c8a678', transparent: true, depthWrite: false })); scene.add(s); dust.push(s); }
  const N = 160, mg = new THREE.BufferGeometry(), mp = new Float32Array(N * 3); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: T7.softTex, color: '#ffe6a0', size: 0.04 * S, transparent: true, depthWrite: false, opacity: 0.75 })); motes.frustumCulled = false; scene.add(motes);
  // dents on the scutes where the bullet struck
  const dent = new THREE.Mesh(new THREE.CircleGeometry(0.02 * S, 16), new THREE.MeshStandardMaterial({ color: '#cfa060', metalness: 0.6, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 })); scene.add(dent);
  W.fx = (t, sh) => {
    [sp, mud].forEach((m) => { cnt[m.uuid] = 0; }); for (const m of [...fl, ...smoke, ...dust]) m.visible = false; light.intensity = 0; dent.visible = false;
    for (let i = 0; i < N; i++) { const c = sh.look, f = (k) => hash(i * 3.3 + k * 17.1); mp[i * 3] = c.x + (f(1) - 0.5 + 0.02 * t * (f(5) - 0.5)) * 6 * S; mp[i * 3 + 1] = c.y + (f(2) - 0.35) * 3 * S + 0.1 * S * Math.sin(t * (0.5 + f(6)) + i); mp[i * 3 + 2] = c.z + (f(3) - 0.5) * 6 * S + 0.1 * S * Math.sin(t * 0.7 + i * 2); } mg.attributes.position.needsUpdate = true; motes.visible = !['fps', 'chase', 'head', 'flash'].includes(sh.name);
    for (const tf of [T.fire1, T.fire2]) { const d = t - tf; if (d >= 0 && d < 0.075 && W.pistol.visible) { const mz = MUZ(), dir = mz.clone().sub(W.pistol.localToWorld(v3(0, 0, 0))).normalize(), k = 1 - d / 0.075; fl.forEach((s, i) => { s.visible = true; s.position.copy(mz).addScaledVector(dir, (0.03 + i * 0.05) * S); s.scale.setScalar((0.22 - i * 0.05) * S * (0.6 + 0.4 * k)); s.material.rotation = hash(tf * 10 + i) * 6; }); light.position.copy(mz); light.intensity = 30 * k; }
      if (d > 0 && d < 1.2 && W.pistol.visible) smoke.forEach((s, i) => { const e = d - i * 0.05; if (e < 0) return; s.visible = true; s.position.copy(MUZ()).add(M(-0.15 * e + 0.03 * Math.sin(i * 2), 0.03 + 0.25 * e, 0.04 * Math.sin(i))); s.scale.setScalar((0.04 + 0.22 * e) * S); s.material.rotation = i + e; s.material.opacity = 0.32 * (1 - e / 1.2); }); }
    // the charge: mud flung by the feet; the hit: sparks and a dent; the lunge: a mud splash
    if (sh.name === 'charge' || sh.name === 'chase') for (let i = 0; i < 6; i++) { const ts = Math.floor(t * 8) / 8 - i / 8, p = W.croc.at(i % 2 ? 7 : -7, 0.3, i < 3 ? 6 : -10); p.y = (G0(p.x / S) + 0.02) * S; burst(mud, p, t - ts, 0.45, 8, Math.round(ts * 8) + i * 31, (r) => ({ x: -1.5 - 1.5 * r(1), y: 0.9 + 1.4 * r(2), z: (r(3) - 0.5) * 1.4, s: 0.6 + 0.8 * r(4) })); }
    if (t > T.hit && W.hitP) { dent.visible = t < T.target; dent.position.copy(headTop()).add(M(0, 0.004, 0)); dent.lookAt(dent.position.clone().add(v3(0, 1, 0))); burst(sp, W.hitP, t - T.hit, 0.3, 90, 7, (r) => { const a = r(1) * 6.28; return { x: Math.cos(a) * 2.6 * r(2), y: 0.8 + 2.6 * r(3), z: Math.sin(a) * 2.6 * r(2), s: 0.12 + 0.22 * r(4) }; }); if (t - T.hit < 0.06) { light.position.copy(W.hitP).add(M(0, 0.1, 0)); light.intensity = 40 * (1 - (t - T.hit) / 0.06); } }
    if (t > T.lunge) { const p = W.croc.at(0, 0.5, 15); p.y = (G0(p.x / S) + 0.02) * S; burst(mud, p, t - T.lunge, 0.7, 70, 91, (r) => { const a = r(1) * 6.28; return { x: Math.cos(a) * 1.8 * r(2) + 0.8, y: 1.2 + 2.2 * r(3), z: Math.sin(a) * 1.8 * r(2), s: 0.7 + 1.2 * r(4) }; });
      dust.forEach((s, i) => { const e = t - T.lunge - 0.05 * (i % 4); if (e < 0) return; s.visible = true; const a = i / 16 * 6.28; s.position.copy(p).add(M(Math.cos(a) * (0.4 + 1.1 * e), 0.15 + 0.25 * e, Math.sin(a) * (0.4 + 1.1 * e))); s.scale.setScalar((0.25 + 0.6 * e) * S); s.material.opacity = 0.28 * Math.max(0, 1 - e / 1.1); }); }
    for (const im of [sp, mud]) { im.count = Math.min(cnt[im.uuid], im.instanceMatrix.count); im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0; }
  };
}
