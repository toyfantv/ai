// ep854 INV-054 "Fifth-Period Dodgeball" (video-farm stories/oddtilt-originals/INV-054_fifth_period_dodgeball.md: the user's school hook
// shorts, 2026-12-04), ~27 s, 9:16, narrated by Brady J (tools/ep854/narr.py).
// The gym, fifth period: Coach Buck hands a red dodgeball to Chad (the rich flex boy, light-skinned, built 1.6x) and his two hulking teammates (Goku, Sukuna)
// beat their chests. Chad winds up and drills you (the soft boy) in the chest: impact frame; you skip three times across the court
// and punch through the end wall's drywall. Splash into the middle of the Pacific; a yellow submarine surfaces under you, scoops you
// up, and its deck tube fires you into the sky. You hit the red dust of Mars (Earth in the sky) and stand up shouting. You run, jump
// on a NASA rover, it lifts off on rocket flames; re-entry at Mach ten in a plasma sheath over Earth; the rover bursts through the
// gym roof and lands on Chad: impact frame, fireball, shockwave. Chad lies flat as a pancake under it; you stand on the burning roof.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/dodge854.js (+ bus852's fire and smoke).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=gym|sea|mars|space
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes, sitAt } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as D from '../engine/dodge854.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep854';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_soft_boy', chad: 'farm_trend_rich_boy', goku: 'farm_goku', sukuna: 'farm_sukuna', luffy: 'farm_luffy', zoro: 'farm_zoro', yuji: 'farm_yuji', gojo: 'farm_gojo' };
const LSC = 1.1, CSC = qn('csc', 1.6), HSC = 1.45;
const VILL = ['buck', 'bob', 'rosie', 'punchy', 'kid_cat'];
const G = 9.8;

// ---- light per set: vivid and clear, the WARM recipe (ep850, itt-renderer 27b1bbb): a ~3300 K amber key, a cool dim fill, cream
// whites, exposure ~0.86-0.9; no Ponlai, no haze, no bloom
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const GYME = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5a48', sunColor: WK }), sunDir: v3(0.4, 0.8, 0.45), sunI: qn('gsun', 0.85), hemiI: qn('ghem', 0.46), amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('gx', 0.96) };
const SEAE = { ...BASE, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#e8d0b0', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#2a4a6a' }), sunDir: v3(-0.5, 0.5, 0.6), sunI: qn('ssun', 2.6), hemiI: 0.5, amb: 0.045, envI: 0.42, bounce: 0.26, exposure: qn('sx', 0.86) };
const MARSE = { ...BASE, ...P({ top: '#a86a48', horizon: '#f2b27a', haze: '#e8a878', sunColor: '#ffcf94', hemiSky: '#e2b494', hemiGround: '#6a3420' }), sunDir: v3(0.55, 0.55, 0.6), sunI: qn('msun', 2.5), hemiI: 0.45, amb: 0.045, envI: 0.4, bounce: 0.3, exposure: qn('mx', 0.82) };
const SPACEE = { ...BASE, ...P({ top: '#020309', horizon: '#0c1838', haze: '#0c1838', sunColor: '#ffe0b0', hemiSky: '#4a5a80', hemiGround: '#141420' }), sunDir: v3(0.6, 0.45, 0.65), sunI: qn('psun', 2.8), hemiI: 0.35, amb: 0.04, envI: 0.35, bounce: 0.2, exposure: qn('px', 0.9), stars: 1 };
const ENVS = { gym: GYME, sea: SEAE, mars: MARSE, space: SPACEE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { gym: [0, 0], sea: [400, 0], mars: [800, 0], space: [1300, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lg = (x, y, z) => L('gym', x, y, z), Ls = (x, y, z) => L('sea', x, y, z), Lm = (x, y, z) => L('mars', x, y, z), Lp = (x, y, z) => L('space', x, y, z);
const WALLX = -15.5;                 // the end wall you punch through (the gym runs x -15.5..15.5, z -8..8)
const CH0 = v3(11, 0, 0.5);          // Chad at the start (gym metres)
const YOU0 = v3(4.0, 0, 0);          // you, across the attack line
const CRX = v3(6, 0, 0.3);           // where Chad stands celebrating when the rover lands on him
const BUCK = v3(11.2, 0, 2.9), BIN = v3(12.4, 0, 3.8);
const HULK = [v3(12.9, 0, -1.9), v3(13.7, 0, 1.7)];
const ROOF = 9;
const RVM = v3(3.4, 0, -2.6);        // the rover on Mars
const EARTH_M = v3(110, 150, -260), EARTH_R = 34;   // Earth in Mars' sky (set metres)

// ---- helpers (ep852's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], sc = c.root.scale.x, a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02 * sc, a + b - 0.004 * sc);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
const handOf = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, c.sx[i] * 0.06); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function runPose(c, t, sp = 12, amp = 1, lean = 0.25) {
  const p = Math.sin(t * sp), q = Math.cos(t * sp);
  c.legs[0].rotation.x = -p * 0.95 * amp; c.legs[1].rotation.x = p * 0.95 * amp;
  c.knee[0].rotation.x = (0.25 + Math.max(0, q) * 1.3) * amp; c.knee[1].rotation.x = (0.25 + Math.max(0, -q) * 1.3) * amp;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 1.0 * amp, 0, c.sx[s] * 0.12); c.elbow[s].rotation.x = -1.3 * amp; }
  c.hips.position.y = (c.hipY ?? 2) + Math.abs(q) * 0.18 * amp; c.torso.rotation.x = lean;
}
function ragPose(c, cen, rx, ry, rz, t, flail = 1, sc = LSC) {
  c.root.visible = true; rs(c); c.root.scale.setScalar(sc); c.root.rotation.set(rx, ry, rz, 'YXZ'); c.root.updateMatrixWorld(true);
  const mid = (c.hipY ?? 2) * 1.05 * QS * sc;
  const off = v3(0, mid, 0).applyEuler(c.root.rotation); c.root.position.copy(cen).sub(off);
  const f = flail;
  c.legs[0].rotation.x = (-0.6 + 0.9 * Math.sin(t * 17)) * f; c.legs[1].rotation.x = (0.4 - 0.9 * Math.sin(t * 15 + 1)) * f; c.legs[0].rotation.z = 0.35 * f; c.legs[1].rotation.z = -0.35 * f;
  c.knee[0].rotation.x = (0.6 + 0.5 * Math.sin(t * 13)) * f; c.knee[1].rotation.x = (0.8 + 0.5 * Math.sin(t * 11 + 2)) * f;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? 1 : -1) * 1.2 * Math.sin(t * 19 + s) * f, 0, c.sx[s] * (1.4 + 0.9 * Math.sin(t * 21 + s * 2)) * f); c.elbow[s].rotation.x = -0.8 * f; }
  c.neck.rotation.x = 0.3 * Math.sin(t * 23) * f; c.root.updateMatrixWorld(true);
}
// ep775's: lay a model's long axis along x (PCA in the ground plane) at `len` metres; returns a group scaled by S
function alignLong(obj, len) {
  obj.updateMatrixWorld(true); const pts = []; const p = v3();
  obj.traverse((o) => { if (!o.isMesh || !o.visible) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); pts.push(p.clone().applyMatrix4(o.matrixWorld)); } });
  const c = pts.reduce((a, b) => a.add(b), v3()).divideScalar(pts.length);
  let cxx = 0, cxz = 0, czz = 0; for (const q of pts) { const dx = q.x - c.x, dz = q.z - c.z; cxx += dx * dx; cxz += dx * dz; czz += dz * dz; }
  const ang = 0.5 * Math.atan2(2 * cxz, cxx - czz);
  const inner = new THREE.Group(); inner.add(obj); obj.position.sub(c); inner.rotation.y = ang;
  const mid = new THREE.Group(); mid.add(inner); mid.updateMatrixWorld(true);
  const b = new THREE.Box3(); mid.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o); }); const sz = b.getSize(v3()), k = len / sz.x;
  const g = new THREE.Group(); const sc = new THREE.Group(); sc.scale.setScalar(k * S); sc.add(mid); mid.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.add(sc);
  g.userData.k = k; g.userData.size = sz.multiplyScalar(k); g.userData.sc = sc; return g;
}
// the jointed body's waist height (metres) for a seat top at h, with the thighs level (measured once per scale in setup)
const seatRoot = (sc, h) => h - W.thighUnder[sc];

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    hand: inLine(0, 'hand'), dodge: inLine(0, 'dodgeballs'), kids: inLine(0, 'kids'), silver: inLine(0, 'silverback'), gorillas: inLine(0, 'gorillas'),
    drills: inLine(1, 'drills'), chest: inLine(1, 'chest'), skip: inLine(1, 'skip'), court: inLine(1, 'court'), punch: inLine(1, 'punch'), drywall: inLine(1, 'drywall'), splashW: inLine(1, 'splash'), pacific: inLine(1, 'pacific'),
    sub: inLine(2, 'submarine'), scoops: inLine(2, 'scoops'), fires: inLine(2, 'fires'), torpedo: inLine(2, 'torpedo'), mars: inLine(2, 'mars'),
    nobody: inLine(3, 'nobody'), pe: inLine(3, 'p-e'),
    hijack: inLine(4, 'hijack'), nasa: inLine(4, 'nasa'), rover: inLine(4, 'rover'), reenter: inLine(4, 're-enter'), mach: inLine(4, 'mach'), crush: inLine(4, 'crush'), flat: inLine(4, 'flat'), flaming: inLine(4, 'flaming'), titanium: inLine(4, 'titanium'),
  });
  T.give = T.hand + 0.1;                  // the ball leaves Buck's hand ...
  T.got = T.give + 0.45;                  // ... into Chad's
  T.wind = T.l1 - 0.3;                    // Chad's wind-up
  T.rel = T.drills + 0.05;                // release
  T.hit = T.rel + 0.22;                   // the ball hits your chest
  T.wall = T.punch + 0.05;                // through the drywall
  T.sk = [1, 2, 3].map((k) => lerp(T.hit, T.wall, k / 4));   // three skips on the floor
  T.sk1 = T.sk[0]; T.sk2 = T.sk[1]; T.sk3 = T.sk[2];
  T.sp = T.splashW + 0.1;                 // splash down
  T.scoop = T.scoops + 0.15;              // the deck lifts you out of the sea
  T.fire = T.fires + 0.12;                // the tube fires
  T.land = T.mars + 0.12;                 // Martian dust
  T.up = T.l3 - 0.25;                     // you stand up in the crater
  T.jump = T.l4 + 0.42; T.onR = T.jump + 0.32;   // run, jump on the rover's roof
  T.lift = Math.max(T.onR + 0.15, T.rover + 0.12);   // rocket lift-off
  T.roof = T.crush - 0.26;                // the rover bursts through the gym roof
  T.boom = T.crush + 0.04;                // ... onto Chad
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const g = Lg, s = Ls, m = Lm;
  // the gym: Buck hands Chad the ball (low, looking up at the giant)
  add('hand', () => 0, 'gym', (u) => ({ pos: g(qn('hdx', 7.4) + 0.4 * u, qn('hdy', 0.9), qn('hdz', 5.6) - 0.3 * u), look: g(11.3, qn('hly', 1.9), 1.4), fov: qn('hdf', 66) }), poseGym);
  add('hulks', () => T.kids - 0.04, 'gym', (u) => ({ pos: g(qn('hkx', 7.0) - 0.3 * u, qn('hky', 0.55), qn('hkz', 2.6) + 0.3 * u), look: g(12.2, qn('hkly', 2.3), 0.1), fov: qn('hkf', 70) }), poseGym);
  add('throw', () => T.l1 - 0.04, 'gym', (u, t) => ({ pos: g(qn('thx', 14.6), qn('thy', 2.9), qn('thz', 2.3)), look: g(qn('tlx', 4.0), qn('tly', 1.1), qn('tlz', -0.3)), fov: qn('thf', 46) }), poseGym);
  add('skip', () => T.hit, 'gym', (u, t) => { const x = Math.max(qn('skmin', -11.6), W.youSkip(Math.max(t, T.hit)).x / S - ORG.gym[0]); const yy = W.youSkip(Math.max(t, T.hit)).y / S; return { pos: g(x + qn('skx', 3.4), qn('sky', 1.6), qn('skz', 5.2)), look: g(x - qn('skl', 0.7), 0.6 + 0.4 * yy, 0), fov: qn('skf', 66) }; }, poseGym);
  // the sea
  add('splash', () => T.sp - 0.5, 'sea', (u) => ({ pos: s(qn('spx', 7) - 0.5 * u, qn('spy', 2.0), qn('spz', 10)), look: s(qn('slx', -2.5), qn('sly', 2.6), 0), fov: qn('spf', 66) }), poseSea);
  add('sub', () => T.l2 - 0.04, 'sea', (u) => ({ pos: s(qn('sbx', 7.5) - 0.4 * u, qn('sby', 1.6), qn('sbz', 10.5)), look: s(qn('sblx', 1.0), qn('sbly', 1.4), 0), fov: qn('sbf', 66) }), poseSea);
  add('fire', () => T.fires - 0.06, 'sea', (u, t) => { const tb = W.tubeBase(), tp = W.tubeTip(); const k = smooth(T.fire, T.fire + 0.5, t);
    const base = { pos: tb.clone().add(M(qn('fx', -3.2), qn('fy', 1.2), qn('fz', 5.0))), look: lp3(tp.clone().add(M(0.5, 0.6, 0)), tp.clone().add(M(4, 6, 0)), k), fov: qn('ff', 64) };
    const c = smooth(T.fire + 0.25, T.fire + 0.6, t); if (c <= 0) return base; const yp = W.youFlyP(Math.max(t, T.fire));   // then chase you up into the sky
    const chase = { pos: yp.clone().add(M(-3.2, -1.6, 5.2)), look: yp.clone().add(M(0.2, 0.3, 0)) };
    return { pos: lp3(base.pos, chase.pos, c), look: lp3(base.look, chase.look, c), fov: lerp(64, 60, c) }; }, poseSea);
  // Mars
  add('mars', () => T.land - 0.55, 'mars', (u) => ({ pos: m(qn('mx', -5.5), qn('my', 1.4), qn('mz', 9.5)), look: m(qn('mlx', 0.5), qn('mly', 2.6), 0), fov: qn('mf', 66) }), poseMars);
  add('angry', () => T.l3 - 0.04, 'mars', (u) => ({ pos: m(qn('agx', -2.0) + 0.15 * u, qn('agy', 0.75), qn('agz', 3.6)), look: m(0.2, qn('agly', 2.0), 0), fov: qn('agf', 64) }), poseMars);
  add('hijack', () => T.l4 - 0.04, 'mars', (u, t) => { const rp = W.roverMars(t); const k = smooth(T.lift, T.lift + 0.6, t);
    return { pos: m(qn('hjx', -4.2), qn('hjy', 1.6), qn('hjz', 6.4)), look: lp3(m(1.8, 1.4, -1.4), rp.clone().add(M(0, 1.5, 0)), k), fov: qn('hjf', 66) }; }, poseMars);
  // re-entry over Earth
  add('reentry', () => T.reenter - 0.04, 'space', (u, t) => { const p = W.roverSpace(t); return { pos: p.clone().add(M(qn('rex', 5.5), qn('rey', 2.6), qn('rez', 8.5))), look: p.clone().add(M(0.6, 0.2, 0)), fov: qn('ref', 64) }; }, poseSpace);
  // the gym: the rover lands on Chad
  add('crash', () => T.crush - 0.55, 'gym', (u) => ({ pos: g(qn('crx', 2.4) + 0.3 * u, qn('cry', 2.4), qn('crz', 8.6)), look: g(CRX.x - 0.2, qn('crly', 3.4), 0), fov: qn('crf', 70) }), poseGym);
  add('end', () => T.flat + 0.3, 'gym', (u) => ({ pos: g(qn('enx', 10.6) - 0.3 * u, qn('eny', 2.4), qn('enz', 7.2) - 0.2 * u), look: g(CRX.x + 0.2, qn('enly', 1.7), 0), fov: qn('enf', 64) }), poseGym);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the ball: Buck's hand -> Chad's hand -> the throw -> your chest -> a rebound and a roll
function ballAt(t) {
  if (t < T.give) return W.buckHand();
  if (t < T.got) { const u = easeInOut((t - T.give) / (T.got - T.give)); const p = lp3(W.buckHand(), W.chadHand(T.got), u); p.y += Math.sin(u * Math.PI) * 0.25 * S; return p; }
  if (t < T.rel) return W.chadHand(t);
  const chest = W.youChest();
  if (t < T.hit) { const u = (t - T.rel) / (T.hit - T.rel); const p = lp3(W.chadHand(T.rel), chest, u); p.y += Math.sin(u * Math.PI) * 0.12 * S; return p; }
  const a = t - T.hit; const p = chest.clone().add(M(2.5 * a, 3.2 * a - 0.5 * G * a * a, 0.8 * a)); const fl = Lg(0, D.BALL_R, 0).y;
  if (p.y < fl) { const a0 = (3.2 + Math.sqrt(3.2 * 3.2 + 2 * G * (chest.y / S - D.BALL_R))) / G; const b = a - a0; const h = Math.max(0, 1.6 * b - 0.5 * G * b * b); p.set(chest.x + 2.5 * S * a0 + 1.6 * S * b, fl + h * S, chest.z + 0.8 * S * a0 + 0.3 * S * b); }
  return p;
}
// your skip: three bounces along the court to the wall, spinning backwards
function youSkip(t) {
  const u = clamp((t - T.hit) / (T.wall - T.hit));
  const x = lerp(YOU0.x, WALLX + 0.35, u + 0.04 * Math.sin(u * Math.PI));
  const ph = u * 4, k = ph % 1, hop = Math.sin(k * Math.PI) * (1.25 - 0.22 * Math.floor(ph));
  const p = Lg(x, 0.42 + Math.max(0, hop), 0.15 * Math.sin(u * 5));
  if (t > T.wall) p.add(M(-9 * (t - T.wall), 0, 0));   // through and gone
  return p;
}
// the sub: rising under you, the deck at the surface
function subY(t) { return lerp(-9, qn('subup', 0.7), easeOut(smooth(T.scoops - 0.6, T.scoop, t))); }
// the rover on Mars: parked, then lifting off on its rockets
function roverMars(t) { const a = Math.max(0, t - T.lift); return Lm(RVM.x + 0.6 * a * a, 0.0 + 0.5 * 26 * a * a, RVM.z); }
function roverSpace(t) { const a = t - T.reenter; return Lp(-9 + 9 * a, 9 - 7 * a, 0); }
// the gym crash: the rover drops from the roof onto Chad
function roverGym(t) {
  if (t < T.roof) return null;
  if (t < T.boom) { const u = (t - T.roof) / (T.boom - T.roof); return { p: Lg(CRX.x - 1.4 * (1 - u), lerp(ROOF + 0.5, 0, u * u * 0.2 + u * 0.8), CRX.z), pitch: 0.35 * (1 - u), roll: 0.1 }; }
  const a = t - T.boom; const bounce = Math.max(0, 0.35 * Math.sin(Math.min(a, 0.4) / 0.4 * Math.PI)) * Math.exp(-a * 3);
  return { p: Lg(CRX.x, bounce, CRX.z), pitch: -0.05 * Math.exp(-a * 4) * Math.sin(a * 20), roll: 0 };
}

// ---------------------------------------------------------------- the poses
function setRover(r, p, yaw = 0, pitch = 0, roll = 0) { r.visible = true; r.position.copy(p); r.rotation.set(pitch, yaw, roll, 'YXZ'); r.updateMatrixWorld(true); }
function poseGym(t) {
  const sh = W.shName;
  // the bleachers crowd: anime kids and villagers, seated; on their feet cheering after the crash
  const cheer = t > T.boom + 0.25;
  W.crowd.forEach((k, i) => { const p = k.p, sc = LSC;
    if (!cheer) { stand(k.c, Lg(p.x, seatRoot(sc, p.h), p.z), 0, sc); sitPose(k.c, 1, 1); if (t > T.hit - 0.1 && t < T.wall + 0.6) armsUp(k.c, 0.5 + 0.2 * Math.sin(t * 9 + i)); lookAtP(k.c, t < T.l1 ? Lg(CH0.x, 2, 0) : t < T.wall + 0.3 ? W.youSkip(t) : Lg(CRX.x, 2, 0), 0.8); }
    else { stand(k.c, Lg(p.x, p.h, p.z), 0, sc); armsUp(k.c, 0.8 + 0.2 * Math.sin(t * 11 + i * 2)); k.c.root.position.y += Math.max(0, Math.sin(t * 8 + i)) * 0.12 * S; lookAtP(k.c, Lg(CRX.x, 1.5, 0), 0.8); } });
  W.vcrowd.forEach((k, i) => { const v = k.v, p = k.p; v.root.visible = true; v.root.rotation.y = 0;
    if (!cheer) { v.root.position.copy(Lg(p.x, 0, p.z)); v.root.position.y = sitAt(v, p.h * S); if (t > T.hit && t < T.wall + 0.8) v.body('shock', t - T.hit, { loop: false }); else v.body('sit', t + i); v.face({ eyes: t > T.hit ? 'wide' : blinkEyes(t, 2 + i), talk: null }); }
    else { v.root.position.copy(Lg(p.x, p.h, p.z)); v.body('cheer', t + i * 0.2); v.face({ eyes: 'happy', talk: null }); } });
  // Coach Buck: talking, handing the ball, whistle; shocked at the crash
  { const v = W.buck; v.root.visible = true; v.root.position.copy(Lg(BUCK.x, 0, BUCK.z)); v.root.rotation.y = Math.atan2(CH0.x - BUCK.x, CH0.z - BUCK.z);
    if (t > T.boom) { v.root.rotation.y = Math.atan2(CRX.x - BUCK.x, CRX.z - BUCK.z); v.body('react_big', t - T.boom, { loop: false }); v.face({ eyes: 'wide', talk: null }); }
    else if (t > T.hit) { v.body('shock', t - T.hit, { loop: false }); v.face({ eyes: 'wide', talk: null }); }
    else { v.body(t < T.give + 0.4 && t > T.give - 0.3 ? 'point' : 'talk', t); v.face({ eyes: blinkEyes(t, 4), talk: null }); } }
  // Chad and the hulks
  const c = W.chad, R = W.rightSide;
  if (t < T.boom) {
    if (t < T.l1 - 0.35) {   // handed the ball, then beating his chest
      stand(c, Lg(CH0.x, 0, CH0.z), lerp(-0.35, -Math.PI / 2 + 0.3, smooth(T.got, T.kids, t)), CSC); c.torso.rotation.x = 0.12; c.legs[0].rotation.z = 0.1; c.legs[1].rotation.z = -0.1;
      if (t > T.silver - 0.1) { const b = Math.sin(t * 15); for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.14 * W.sd(sd), 1.22 + 0.06 * (sd ? b : -b), 0.32 + 0.08 * Math.max(0, sd ? b : -b)), v3(0.6 * W.sd(sd), -1, 0)); }
      else { reach(c, R, t < T.got ? lp3(L2W(c, 0.25 * W.sd(R), 1.0, 0.5), W.buckHand(), smooth(T.give - 0.3, T.give, t)) : L2W(c, 0.26 * W.sd(R), 1.05, 0.45), v3(0.6 * W.sd(R), -1, 0)); }
      face(c, 'smug', t, 0.3); lookAtP(c, t < T.got ? Lg(BUCK.x, 1.4, BUCK.z) : Lg(YOU0.x, 1.4, YOU0.z), 0.7);
    } else if (t < T.rel + 0.5) {   // the wind-up and the throw
      stand(c, Lg(CH0.x, 0, CH0.z), -Math.PI / 2, CSC); const w = smooth(T.wind, T.rel - 0.06, t), f = smooth(T.rel - 0.06, T.rel + 0.06, t);
      c.torso.rotation.y = 0.55 * w * (1 - f) - 0.45 * f; c.torso.rotation.x = 0.05 + 0.35 * f; c.legs[0].rotation.x = -0.45; c.legs[1].rotation.x = 0.35; c.hips.position.y -= 0.1;
      reach(c, R, lp3(L2W(c, 0.3 * W.sd(R), 1.95, -0.55), L2W(c, 0.12 * W.sd(R), 1.25, 0.85), f), v3(0.7 * W.sd(R), 0.2, -0.6));
      reach(c, 1 - R, L2W(c, 0.35 * W.sd(1 - R), 1.35, 0.5), v3(0.6 * W.sd(1 - R), -1, 0));
      face(c, 'fury', t, 0.3, { noBlink: true }); lookAtP(c, Lg(YOU0.x, 1.4, YOU0.z), 0.8);
    } else {   // gloating, then at CRX celebrating (the crash shot)
      const at = sh === 'crash' ? CRX : CH0; stand(c, Lg(at.x, 0, at.z), sh === 'crash' ? 0.15 : -Math.PI / 2, CSC);
      armsUp(c, 0.85 + 0.1 * Math.sin(t * 10)); c.root.position.y += Math.max(0, Math.sin(t * 9)) * 0.08 * S;
      face(c, sh === 'crash' && t > T.roof ? 'shocked' : 'grin', t, 0.3); if (sh === 'crash' && t > T.roof - 0.1) { c.neck.rotation.x = -0.7; }
    }
  } else c.root.visible = false;
  W.pancake.visible = t >= T.boom; W.pancake.position.copy(Lg(CRX.x + qn('pkx', 0.3), 0.002, CRX.z + qn('pkz', 1.7))); W.pancake.rotation.y = Math.PI + qn('pkr', 0.5);
  W.hulks.forEach((h, i) => { const p = HULK[i]; stand(h, Lg(p.x, 0, p.z), -Math.PI / 2 + (i ? 0.25 : -0.2), HSC); h.torso.rotation.x = 0.1;
    if (t > T.boom) { armsUp(h, 0.9); face(h, 'shocked', t); }
    else if (t > T.gorillas - 0.15 && t < T.l1 + 0.6) { const b = Math.sin(t * 14 + i * 1.7); for (const sd of [0, 1]) reach(h, sd, L2W(h, 0.14 * W.sd(sd), 1.22 + 0.06 * (sd ? b : -b), 0.3 + 0.08 * Math.max(0, sd ? b : -b)), v3(0.6 * W.sd(sd), -1, 0)); }
    else { for (const sd of [0, 1]) reach(h, sd, L2W(h, 0.13 * W.sd(sd), 1.05, 0.38), v3(0.6 * W.sd(sd), -1, 0)); }
    const bp = W.hulkBalls[i]; bp.visible = !(t > T.gorillas - 0.15 && t < T.l1 + 0.6) && t < T.boom; if (bp.visible) bp.position.copy(L2W(h, 0, 1.05, 0.48));
    lookAtP(h, t < T.l1 ? Lg(YOU0.x, 1.4, 0) : W.youSkip(Math.max(t, T.hit)), 0.6); });
  // the ball
  W.ball.visible = t < T.wall + 1.5 && sh !== 'crash' && sh !== 'end'; if (W.ball.visible) { W.ball.position.copy(ballAt(t)); W.ball.rotation.set(t * 9, t * 4, 0); }
  // you: ready stance, then the skip and through the wall
  const y = W.you;
  if (t < T.hit) { stand(y, Lg(YOU0.x, 0, YOU0.z), Math.PI / 2); y.legs[0].rotation.x = -0.35; y.legs[1].rotation.x = 0.25; y.knee.forEach((n) => { n.rotation.x = 0.45; }); y.hips.position.y -= 0.12; y.torso.rotation.x = 0.2;
    for (const sd of [0, 1]) reach(y, sd, L2W(y, 0.22 * W.sd(sd), 1.0, 0.35), v3(0.6 * W.sd(sd), -1, 0)); face(y, t > T.rel ? 'scream' : 'nervous', t, 0.4); lookAtP(y, W.ball.position, 0.8); }
  else if (t < T.wall + 0.12) { const p = youSkip(t); ragPose(y, p, 0, Math.PI / 2, (t - T.hit) * 9.5, t, 1); face(y, 'scream', t, 0.4, { noBlink: true }); }
  else y.root.visible = false;
  // the end: you on the burning rover's roof, arms crossed
  const r = roverGym(t); W.rover.visible = !!r;
  if (r) { setRover(W.rover, r.p, Math.PI / 2 + 0.15, r.pitch, r.roll);
    if (t > T.boom + 0.35) { const top = W.rover.localToWorld(v3(0, W.rvTop * S / W.rover.scale.x, 0)); stand(y, top, 0.35); for (const sd of [0, 1]) reach(y, sd, L2W(y, -0.12 * W.sd(sd), 1.18, 0.22), v3(0.4 * W.sd(sd), -1, 0.3)); face(y, 'smug', t, 0.4); lookAtP(y, ctx.camera.position, 0.5); } }
  W.wallHole.visible = t > T.wall - 0.01;
  W.roofHole.visible = t > T.roof;
}
function poseSea(t) {
  const sh = W.shName; W.sea.set(t);
  const y = W.you, wy = (x, z) => W.sea.height(x, z, t);
  // the sub (rising under you), its tube
  const sy = subY(t); W.sub.visible = sy > -6.5; W.sub.position.copy(Ls(0.6, sy - W.subDeck + 0.0 * wy(0, 0), 0)); W.sub.rotation.set(0, 0, 0.02 * Math.sin(t * 1.3)); W.sub.updateMatrixWorld(true);
  const deckY = sy;   // deck top (set metres)
  if (t < T.sp) { const u = clamp((t - (T.sp - 0.5)) / 0.5); const p = lp3(Ls(-22, 15, -7), Ls(0, 0.2, 0), u); ragPose(y, p, 0.3, 0.6, t * 8, t, 1); face(y, 'scream', t, 0.4, { noBlink: true }); }
  else if (deckY < wy(0, 0) - 0.9 || t < T.scoop - 0.2) {   // in the water, flailing
    const h = Math.max(wy(0, 0) - 1.05, deckY - 0.05);
    stand(y, Ls(0, h, 0), 0.4); armsUp(y, 0.7 + 0.3 * Math.sin(t * 9)); y.arms.forEach((a, i) => { a.rotation.x = 0.5 * Math.sin(t * 9 + i * 3); }); face(y, 'scream', t, 0.4); y.neck.rotation.x = -0.2;
  } else if (t < T.fires - 0.06) {   // on the deck, sat up, dripping
    stand(y, Ls(0, deckY, 0), 0.3); sitPose(y, 1, 0.3); y.torso.rotation.x = -0.2; armsUp(y, 0.3); face(y, t < T.scoop + 0.4 ? 'shocked' : 'nervous', t, 0.4); lookAtP(y, W.tubeTip(), 0.6);
  } else if (t < T.fire) { y.root.visible = false; }
  else { const a = t - T.fire; const p = W.youFlyP(t); ragPose(y, p, 0.2, 0, -1.2 + a * 14, t, 1); face(y, 'scream', t, 0.4, { noBlink: true }); }
}
function poseMars(t) {
  const sh = W.shName, y = W.you;
  W.crater.visible = t > T.land;
  if (t < T.land) { const u = clamp((t - (T.land - 0.55)) / 0.55); const p = lp3(Lm(-26, 30, -9), Lm(0, 0.35, 0), u); ragPose(y, p, 0.4, 0.3, t * 9, t, 1); face(y, 'scream', t, 0.4, { noBlink: true }); }
  else if (t < T.up) { const a = t - T.land; ragPose(y, Lm(0, 0.33 + Math.max(0, 0.4 * Math.sin(Math.min(a, 0.35) / 0.35 * Math.PI)) * Math.exp(-a * 2), 0), -Math.PI / 2 + 0.1, 0.3, 0.1, t, Math.max(0.1, Math.exp(-a * 4))); face(y, 'dizzy' in W.faces ? 'dizzy' : 'shocked', t, 0.4); }
  else if (sh !== 'hijack' || t < T.l4) {   // up, shouting at Earth, fist shaking
    const k = smooth(T.up, T.up + 0.35, t); stand(y, Lm(0, 0, 0), -0.35); y.torso.rotation.x = -0.15 * k; const R = W.rightSide, pump = Math.sin(t * 18) * 0.1;
    reach(y, R, L2W(y, 0.25 * W.sd(R), 1.2 + 0.55 * k + pump, 0.35), v3(0.5 * W.sd(R), -1, 0.2)); reach(y, 1 - R, L2W(y, 0.3 * W.sd(1 - R), 0.85, 0.15), v3(0.5 * W.sd(1 - R), -1, 0));
    face(y, t > T.nobody - 0.1 ? 'fury' : 'angry', t, 0.4, { noBlink: t > T.nobody }); lookAtP(y, Lm(EARTH_M.x, EARTH_M.y, EARTH_M.z), 0.9);
  } else {   // the run, the jump, riding the roof
    const top = () => { W.rover.updateMatrixWorld(true); return W.rover.localToWorld(v3(0, W.rvTop * S / W.rover.scale.x, 0)); };
    if (t < T.jump) { const u = clamp((t - T.l4) / (T.jump - T.l4)); const p = lp3(Lm(0, 0, 0), Lm(RVM.x - 1.6, 0, RVM.z + 0.9), u); stand(y, p, Math.atan2(RVM.x - 0.0, RVM.z - 0.0)); runPose(y, t, 14, 1, 0.3); face(y, 'fury', t, 0.4); }
    else if (t < T.onR) { setRover(W.rover, roverMars(t), 0.4); const u = (t - T.jump) / (T.onR - T.jump); const p = lp3(Lm(RVM.x - 1.6, 0, RVM.z + 0.9), top(), u); p.y += Math.sin(u * Math.PI) * 1.0 * S; stand(y, p, 0.8); armsUp(y, 0.8); y.legs[0].rotation.x = -0.9; y.knee[0].rotation.x = 1.2; face(y, 'grin', t, 0.4); }
    else { setRover(W.rover, roverMars(t), 0.4); stand(y, top(), 0.9); sitPose(y, 0.7, 0.8); y.torso.rotation.x = 0.35; for (const sd of [0, 1]) reach(y, sd, L2W(y, 0.25 * W.sd(sd), 0.35, 0.45), v3(0.5 * W.sd(sd), -1, 0)); face(y, t > T.lift ? 'scream' : 'grin', t, 0.4, { noBlink: t > T.lift }); }
  }
  setRover(W.rover, roverMars(t), 0.4);
}
function poseSpace(t) {
  const y = W.you, p = W.roverSpace(t); setRover(W.rover, p, Math.PI / 2, 0, 0.6); W.rover.rotation.set(0, 0, -0.55); W.rover.rotateY(Math.PI / 2); W.rover.updateMatrixWorld(true);
  const top = W.rover.localToWorld(v3(0, W.rvTop * S / W.rover.scale.x, 0)); stand(y, top, Math.PI / 2 - 0.2); sitPose(y, 0.7, 0.8); y.root.rotation.z = -0.4; y.torso.rotation.x = 0.4;
  for (const sd of [0, 1]) reach(y, sd, L2W(y, 0.28 * W.sd(sd), 0.3, 0.5), v3(0.5 * W.sd(sd), -1, 0)); face(y, 'grin', t, 0.4, { noBlink: true }); y.neck.rotation.x = -0.3;
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  if (W.set === 'gym') {
    // the skips: dust puffs and floor squeaks; the drywall burst
    T.sk.forEach((ts, i) => { if (t < ts) return; const p = youSkip(ts).clone(); p.y = Lg(0, 0.1, 0).y; for (let j = 0; j < 6; j++) dl.push({ t0: ts, pos: p, vel: M(-1 - hash(j + i), 0.4 + 0.5 * hash(j), (hash(j + 3) - 0.5) * 2), dur: 0.6, size: 0.4 * S, grow: 1.5, alpha: 0.35, color: '#efe4cc' }); });
    if (t > T.wall) { const p = Lg(WALLX + 0.1, 1.1, 0.0);
      for (let j = 0; j < 90; j++) { const h = hash(j + 70); dbr.push({ t0: T.wall, pos: p.clone().add(M(0, (hash(j + 1) - 0.5) * 1.6, (hash(j + 2) - 0.5) * 1.0)), vel: M(1.5 + 5 * h, 1 + 4 * hash(j + 3), (hash(j + 4) - 0.5) * 6), dur: 4, size: (0.05 + 0.14 * hash(j + 5)) * S, sx: 1, sy: 0.25, sz: 0.8, color: j % 4 ? '#f1e6cc' : '#b9a98a', spin: 8, floor: Lg(0, 0.03, 0).y, g: G * S }); }
      for (let j = 0; j < 16; j++) dl.push({ t0: T.wall + j * 0.01, pos: p.clone().add(M(0.3, (hash(j) - 0.5) * 1.5, (hash(j + 1) - 0.5))), vel: M(1 + 2 * hash(j + 2), 0.5, (hash(j + 3) - 0.5) * 2), dur: 1.6, size: 0.8 * S, grow: 2.2, alpha: 0.55, color: '#f4ecd8' }); }
    // the ball hit: a puff of chest dust
    if (t > T.hit && t < T.hit + 0.5) { const c = W.youChestAt; for (let j = 0; j < 22; j++) { const a = hash(j) * 6.28; sp.push({ t0: T.hit, pos: c, vel: M(-2 - 2 * hash(j + 1), Math.sin(a) * 2, Math.cos(a) * 2), dur: 0.25, size: 0.008 * S, color: '#ffffff', streak: 0.02 }); } }
    // the roof bursting, the flaming rover, the landing
    const r = roverGym(t);
    if (t > T.roof) { const rp = Lg(CRX.x - 1.4, ROOF, CRX.z);
      for (let j = 0; j < 80; j++) dbr.push({ t0: T.roof, pos: rp.clone().add(M((hash(j) - 0.5) * 3, 0, (hash(j + 1) - 0.5) * 3)), vel: M((hash(j + 2) - 0.5) * 6, -2 - 6 * hash(j + 3), (hash(j + 4) - 0.5) * 6), dur: 4, size: (0.1 + 0.3 * hash(j + 5)) * S, sx: 1, sy: 0.15, sz: 1, color: j % 3 ? '#e8e0cc' : '#8a8f96', spin: 6, floor: Lg(0, 0.03, 0).y, g: G * S });
      for (let j = 0; j < 14; j++) sm.push({ t0: T.roof + j * 0.02, pos: rp.clone().add(M((hash(j) - 0.5) * 3, -0.3, (hash(j + 1) - 0.5) * 2)), vel: M(0, -1.5, 0), dur: 2.5, size: 1.4 * S, grow: 1.5, alpha: 0.6, color: '#d8d2c4' }); }
    if (r) { const per = 0.35; for (let j = 0; j < 30; j++) { const P0 = W.rover.localToWorld(v3((hash(j) - 0.5) * 2.0 * S / W.rover.scale.x, (0.8 + 1.4 * hash(j + 3)) * S / W.rover.scale.x, (hash(j + 5) - 0.5) * 3.6 * S / W.rover.scale.x)); const t0 = t - ((t + hash(j) * per) % per);
        fl.push({ t0, pos: P0, vel: M(0, t < T.boom ? 9 : 2.2, 0), dur: per, size: (0.4 + 0.3 * hash(j + 2)) * S * (t < T.boom ? 1.3 : 0.8), grow: 0.8, rot: j, gain: t < T.boom ? 1 : 0.8 * Math.max(0.35, Math.exp(-(t - T.boom) * 0.4)) }); }
      if (t > T.boom) for (let j = 0; j < 10; j++) { const t0 = t - ((t + hash(j + 40) * 0.9) % 0.9); sm.push({ t0, pos: W.rover.position.clone().add(M((hash(j) - 0.5) * 2, 2.2, (hash(j + 1) - 0.5) * 2)), vel: M(0.2, 2.2, 0), dur: 0.9 * 3, size: 1.0 * S, grow: 2, alpha: 0.5, color: '#3a3a3e' }); } }
    if (t >= T.boom && W.shName === 'crash') { const p = Lg(CRX.x, 0.8, CRX.z);
      for (let j = 0; j < 80; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.2, sp2 = 3 + 8 * hash(j + 5);
        fl.push({ t0: T.boom + hash(j + 6) * 0.1, pos: p, vel: M(Math.cos(th) * Math.cos(ph) * sp2, Math.abs(Math.sin(ph)) * sp2 + 1.5, Math.sin(th) * Math.cos(ph) * sp2), dur: 0.7 + 0.5 * hash(j + 7), size: (0.9 + 1.1 * hash(j + 8)) * S, grow: 1.2, rot: hash(j) * 6, rise: 1.2 * S, gain: 1.0 }); }
      for (let j = 0; j < 30; j++) { const th = hash(j + 13) * 6.283; sm.push({ t0: T.boom + 0.15 + hash(j + 16) * 0.3, pos: p.clone().add(M(Math.cos(th) * 1.2, 1.5 + hash(j), Math.sin(th) * 1.2)), vel: M(Math.cos(th) * 1.5, 2 + 2 * hash(j + 17), Math.sin(th) * 1.5), dur: 3, size: (1.3 + 1.2 * hash(j + 18)) * S, grow: 1.8, alpha: 0.75, color: j % 3 ? '#2a2a2e' : '#47474c' }); }
      for (let j = 0; j < 120; j++) { const th = hash(j + 23) * 6.283, sp2 = 4 + 10 * hash(j + 25); dbr.push({ t0: T.boom, pos: p.clone().add(M(Math.cos(th) * 0.8, 0.3 * hash(j), Math.sin(th) * 0.8)), vel: M(Math.cos(th) * sp2, 3 + 7 * hash(j + 26), Math.sin(th) * sp2), dur: 5, size: (0.06 + 0.16 * hash(j + 27)) * S, sx: j % 2 ? 1 : 0.3, sy: j % 2 ? 0.2 : 1, sz: 0.7, color: j % 4 ? '#c9a46a' : j % 3 ? '#e8262a' : '#c9ccd2', spin: 10, floor: Lg(0, 0.03, 0).y, g: G * S }); }
      for (let j = 0; j < 50; j++) { const th = hash(j + 33) * 6.283; sp.push({ t0: T.boom + (j % 10) * 0.02, pos: p, vel: M(Math.cos(th) * (4 + 6 * hash(j)), 3 + 7 * hash(j + 1), Math.sin(th) * (4 + 6 * hash(j))), dur: 0.9, size: 0.012 * S, color: j % 2 ? '#ffd27a' : '#fff2c0', streak: 0.03 }); } }
  }
  if (W.set === 'sea') {
    // the splash: a white column, droplets and a foam ring
    if (t > T.sp) { const p = Ls(0, 0.1, 0);
      for (let j = 0; j < 40; j++) { const th = hash(j) * 6.283, r = 0.3 + 0.5 * hash(j + 1); dl.push({ t0: T.sp + hash(j + 2) * 0.08, pos: p.clone().add(M(Math.cos(th) * r, 0, Math.sin(th) * r)), vel: M(Math.cos(th) * 1.5, 6 + 5 * hash(j + 3), Math.sin(th) * 1.5), dur: 1.1, size: (0.5 + 0.4 * hash(j + 4)) * S, grow: 1.4, alpha: 0.85, color: '#f4fbff' }); }
      for (let j = 0; j < 90; j++) { const th = hash(j + 9) * 6.283; dbr.push({ t0: T.sp, pos: p, vel: M(Math.cos(th) * (2 + 4 * hash(j)), 5 + 9 * hash(j + 1), Math.sin(th) * (2 + 4 * hash(j))), dur: 1.6, size: (0.025 + 0.035 * hash(j + 2)) * S, sx: 1, sy: 1, sz: 1, color: '#e8f6ff', spin: 0, floor: Ls(0, -0.5, 0).y, g: G * S }); }
      for (let j = 0; j < 18; j++) { const th = j / 18 * 6.283; dl.push({ t0: T.sp + 0.15, pos: p.clone().add(M(Math.cos(th) * 0.6, -0.05, Math.sin(th) * 0.6)), vel: M(Math.cos(th) * 2.2, 0.1, Math.sin(th) * 2.2), dur: 2.2, size: 0.7 * S, grow: 1.6, alpha: 0.6, color: '#ffffff' }); } }
    // the sub surfacing: foam streaming off the deck
    if (t > T.scoops - 0.3 && t < T.scoop + 1.2) { for (let j = 0; j < 40; j++) { const t0 = T.scoops - 0.3 + hash(j) * 1.2, x = -6 + 12 * hash(j + 1), z = (hash(j + 2) > 0.5 ? 1 : -1) * (1.0 + 0.6 * hash(j + 3)); dl.push({ t0, pos: Ls(x + 0.6, 0.2, z), vel: M(0, 1.5 + 2 * hash(j + 4), z * 1.2), dur: 0.9, size: 0.6 * S, grow: 1.4, alpha: 0.7, color: '#ffffff' }); } }
    // the tube blast: a flash of fire, white smoke rings, sparks
    if (t > T.fire) { const tp = W.tubeTip(), dir = W.tubeDir();
      for (let j = 0; j < 30; j++) fl.push({ t0: T.fire + hash(j) * 0.05, pos: tp, vel: dir.clone().multiplyScalar((6 + 8 * hash(j + 1)) * S).add(M((hash(j + 2) - 0.5) * 3, (hash(j + 3) - 0.5) * 3, (hash(j + 4) - 0.5) * 3)), dur: 0.3 + 0.2 * hash(j + 5), size: (0.5 + 0.5 * hash(j + 6)) * S, grow: 1, rot: j, gain: 1 });
      for (let j = 0; j < 24; j++) sm.push({ t0: T.fire + 0.03 + hash(j) * 0.2, pos: tp.clone().addScaledVector(dir, hash(j + 1) * 1.2 * S), vel: dir.clone().multiplyScalar(2 * S * hash(j + 2)).add(M((hash(j + 3) - 0.5) * 2, 0.8, (hash(j + 4) - 0.5) * 2)), dur: 2.4, size: (0.9 + 0.8 * hash(j + 5)) * S, grow: 1.8, alpha: 0.7, color: '#e9edf2' });
      for (let j = 0; j < 30; j++) sp.push({ t0: T.fire + (j % 6) * 0.015, pos: tp, vel: dir.clone().multiplyScalar(8 + 8 * hash(j)).add(M((hash(j + 1) - 0.5) * 5, (hash(j + 2) - 0.5) * 5, (hash(j + 3) - 0.5) * 5)), dur: 0.5, size: 0.01 * S, color: '#ffe6a0', streak: 0.03 }); }
  }
  if (W.set === 'mars' && t > T.land) { const p = Lm(0, 0.2, 0);
    for (let j = 0; j < 36; j++) { const th = hash(j) * 6.283; dl.push({ t0: T.land + hash(j + 1) * 0.08, pos: p, vel: M(Math.cos(th) * (2 + 4 * hash(j + 2)), 1.5 + 4 * hash(j + 3), Math.sin(th) * (2 + 4 * hash(j + 2))), dur: 2.2, size: (0.8 + 0.8 * hash(j + 4)) * S, grow: 1.8, alpha: 0.7, color: '#d98a5a' }); }
    for (let j = 0; j < 90; j++) { const th = hash(j + 9) * 6.283; dbr.push({ t0: T.land, pos: p, vel: M(Math.cos(th) * (2 + 6 * hash(j)), 3 + 8 * hash(j + 1), Math.sin(th) * (2 + 6 * hash(j))), dur: 5, size: (0.05 + 0.14 * hash(j + 2)) * S, sx: 1, sy: 0.7, sz: 0.9, color: j % 3 ? '#9a4a28' : '#c86a40', spin: 8, floor: Lm(0, 0.03, 0).y, g: 3.7 * S }); } }
  if (W.set === 'mars' && t > T.lift - 0.15) {   // the rover's rockets
    W.rover.updateMatrixWorld(true); const k = smooth(T.lift - 0.15, T.lift, t);
    W.jets.forEach((f, i) => { const lp = W.jetAt[i]; const tip = W.rover.localToWorld(lp.clone()); f.set(t, k * 1.6, tip, v3(0, -1, 0), i);
      for (let j = 0; j < 8; j++) { const t0 = t - (j + (t * 60) % 1) / 60 * 1.5; if (t0 < T.lift - 0.1) continue; W.rover.updateMatrixWorld(true); const pp = roverMars(t0).clone().add(lp.clone().multiplyScalar(W.rover.scale.x / S).multiplyScalar(S).applyAxisAngle(v3(0, 1, 0), 0.4).sub(v3(0, 0, 0)));
        fl.push({ t0, pos: pp, vel: M((hash(j + i) - 0.5) * 2, -6, (hash(j + 3) - 0.5) * 2), dur: 0.5, size: 0.55 * S, grow: 1.3, rot: j, gain: 0.95 }); if (j % 2 === 0) sm.push({ t0, pos: pp, vel: M((hash(j + i * 5) - 0.5) * 4, -1, (hash(j + 9) - 0.5) * 4), dur: 1.8, size: 1.2 * S, grow: 2.2, alpha: 0.5, color: '#c88a62' }); } });
  } else W.jets.forEach((f) => { f.visible = false; });
  if (W.set === 'space') {   // the plasma sheath: fire streaming back off the rover's nose
    const p = W.roverSpace(t), vel = M(9, -7, 0).normalize();
    for (let j = 0; j < 70; j++) { const per = 0.32, t0 = t - ((t + hash(j) * per) % per), a = t - t0; const P0 = W.roverSpace(t0).clone().add(M(vel.x * 1.6 + (hash(j + 1) - 0.5) * 2.4, vel.y * 1.6 - 0.6 + (hash(j + 2) - 0.5) * 1.6, (hash(j + 3) - 0.5) * 2.8));
      fl.push({ t0, pos: P0, vel: M(-9 * 0.3, 7 * 0.3, 0).add(M((hash(j + 4) - 0.5), 1.5, (hash(j + 5) - 0.5))), dur: per, size: (0.7 + 0.6 * hash(j + 6)) * S, grow: 1.2, rot: j, gain: 1.1 }); void a; }
    for (let j = 0; j < 20; j++) { const per = 0.9, t0 = t - ((t + hash(j + 30) * per) % per); sm.push({ t0, pos: W.roverSpace(t0).clone().add(M(-1, 1.5, (hash(j) - 0.5) * 2)), vel: M(-3, 2.5, 0), dur: per * 2, size: 1.2 * S, grow: 2, alpha: 0.45, color: '#5a4a4a' }); }
    void p; }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  { const e = { ...(ENVS[W.set] || BASE) }; if (W.shName === 'fire') e.exposure *= qn('fxk', 0.66); applyEnv(ctx, e); } ctx.sky.visible = true; ctx.sky.mesh.visible = W.set !== 'gym';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  W.youChestAt = W.youChest();
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // camera shake on the hits
  const shake = W.shName === 'skip' && t < T.hit + 0.5 ? 0.9 * Math.exp(-(t - T.hit) * 5) : W.shName === 'skip' && t > T.wall ? 0.9 * Math.exp(-(t - T.wall) * 4) : W.shName === 'crash' && t > T.boom ? 1.2 * Math.exp(-(t - T.boom) * 3) : W.shName === 'crash' && t > T.roof ? 0.4 : W.shName === 'mars' && t > T.land ? 0.8 * Math.exp(-(t - T.land) * 4) : W.shName === 'fire' && t > T.fire ? 0.6 * Math.exp(-(t - T.fire) * 4) : W.shName === 'reentry' ? 0.25 : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.3); W.rimC.intensity = qn('rimc', 1.3); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'throw' && t > T.wind) afx = { focus: 0.45 * smooth(T.wind, T.rel, t), cx: 0.5, cy: 0.5 };
  if (W.shName === 'throw' && t > T.rel) afx = { streak: 0.5, angle: 0.05 };
  if (W.shName === 'hulks' && t > T.gorillas - 0.1) afx = { focus: 0.35, cx: 0.5, cy: 0.45 };
  if (W.shName === 'skip') { if (imp(T.hit, 2)) afx = { impact: 1, cx: 0.5, cy: 0.45 }; else if (imp(T.hit + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.45 }; else if (imp(T.wall, 1)) afx = { impact: 2, cx: 0.4, cy: 0.5 }; else afx = { streak: 0.55, angle: 0.0 };
    shock(T.hit + 0.03, W.youChestAt, 0.05, 0.45); shock(T.wall + 0.02, Lg(WALLX, 1.2, 0), 0.04, 0.4); }
  if (W.shName === 'splash' && t < T.sp) afx = { streak: 0.6, angle: -0.6 };
  if (W.shName === 'fire') { if (imp(T.fire, 1)) afx = { impact: 1, cx: 0.5, cy: 0.4 }; else if (t > T.fire) afx = { streak: 0.7, angle: 1.0 }; shock(T.fire + 0.02, W.tubeTip(), 0.05, 0.4); }
  if (W.shName === 'mars') { if (t < T.land) afx = { streak: 0.6, angle: 0.9 }; else if (imp(T.land, 1)) afx = { impact: 2, cx: 0.5, cy: 0.6 }; shock(T.land + 0.02, Lm(0, 0.3, 0), 0.05, 0.5); }
  if (W.shName === 'angry') afx = { focus: t > T.nobody ? 0.45 : 0, cx: 0.5, cy: 0.5 };
  if (W.shName === 'hijack' && t > T.lift) afx = { streak: 0.6 * smooth(T.lift, T.lift + 0.2, t), angle: 1.57 };
  if (W.shName === 'reentry') afx = { streak: 0.85, angle: -0.65 };
  if (W.shName === 'crash') { const at = Lg(CRX.x, 1.0, CRX.z); if (t > T.roof && t < T.boom) afx = { streak: 0.6, angle: 1.57 };
    if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.5, cy: 0.55 }; else if (imp(T.boom + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.55 }; else if (t > T.boom) afx = { focus: 0.7 * Math.exp(-(t - T.boom) * 1.5), cx: 0.5, cy: 0.55 };
    shock(T.boom + 0.05, at, 0.08, 0.7); flash = t >= T.boom + 3 / 60 && t < T.boom + 0.12 ? 0.5 : 0; }
  // lights: the crash fireball, the re-entry glow, the tube flash
  W.boomL.intensity = W.set === 'gym' && t > T.roof ? qn('boomL', 30) * (t < T.boom ? 0.5 : Math.max(0.2, Math.exp(-(t - T.boom) * 1.2))) * (0.85 + 0.15 * Math.sin(t * 23)) : W.set === 'space' ? qn('plasL', 26) * (0.85 + 0.15 * Math.sin(t * 31)) : W.set === 'sea' && t > T.fire ? 22 * Math.exp(-(t - T.fire) * 6) : W.set === 'mars' && t > T.lift - 0.1 ? 16 : 0;
  if (W.set === 'gym') W.boomL.position.copy(W.rover.visible ? W.rover.position.clone().add(M(0, 2.0, 1.5)) : Lg(CRX.x, 2, 0)); else if (W.set === 'space') W.boomL.position.copy(W.roverSpace(t).clone().add(M(1.5, -0.5, 2))); else if (W.set === 'sea') W.boomL.position.copy(W.tubeTip()); else W.boomL.position.copy(W.rover.position.clone().add(M(0, -0.5, 1)));
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'gym' ? 26 : W.set === 'space' ? 30 : 24, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  W.faces = { };
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'blink']);
  const PFS = ['basketball-backboard-2624e9', 'ball-bin-3198fe', 'wall-bars-2ab841', 'gym-floor-mat-d148b7', 'locker-bank-1784b8', 'wall-clock-0c555c', 'exploration-rover-7afd91',
    'red-scoria-rock-35bb9c', 'lava-rock-pile-d56d19', 'rock-outcrop-158ac3', 'medium-rock-e08405', 'caique-fishing-boat-262c24'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  const subGl = await new GLTFLoader().loadAsync('/web/assets/models/sf775_sub/model.glb');
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f1ccaa'); W.chad = mk(AV.chad, true, '#efc6a2');
  W.hulks = [mk(AV.goku, false), mk(AV.sukuna, false)];
  const crowdAv = [AV.luffy, AV.zoro, AV.yuji, AV.gojo].map((a) => mk(a, false));
  U.skinGlow = 0.1;
  W.cast = [W.you, W.chad, ...W.hulks, ...crowdAv];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  // the seat offset: the waist height under a seat top with the thighs level (per scale)
  W.thighUnder = {};
  for (const sc of [LSC]) { const c = W.you; rs(c); c.root.scale.setScalar(sc); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); W.thighUnder[sc] = (c.legs[0].getWorldPosition(v3()).y) / S - 0.08; }
  W.props = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 40 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const plane = (k, mat, w, d, x, y, z, rx = -Math.PI / 2) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  // ---- the GYM: court x -15.5..15.5, z -8..8, bleachers behind (z -9 .. -12.6), the end wall at x = WALLX
  { const k = 'gym'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: D.courtTex(), roughness: 0.32, metalness: 0.0 }), 31, 16.6, 0, 0, 0);
    plane(k, new THREE.MeshStandardMaterial({ color: '#b8875a', roughness: 0.4 }), 60, 40, 0, -0.01, 0);
    const wt = D.wallTex('GO HORNETS'), wt2 = D.wallTex('FIFTH PERIOD P.E.'); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(3, 1);
    const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85 }), wm2 = new THREE.MeshStandardMaterial({ map: wt2, roughness: 0.85 }), wplain = new THREE.MeshStandardMaterial({ color: '#efe2c6', roughness: 0.9 });
    box(k, wm, 34, ROOF, 0.2, 0, ROOF / 2, -13.2); box(k, wm, 34, ROOF, 0.2, 0, ROOF / 2, 9.5);
    box(k, wm2, 0.2, ROOF, 23, WALLX - 0.1, ROOF / 2, -1.8); box(k, wm2, 0.2, ROOF, 23, 16.6, ROOF / 2, -1.8);
    // the ceiling: panels, steel trusses, warm high-bay lamps
    box(k, new THREE.MeshStandardMaterial({ color: '#d9cfbc', roughness: 0.9 }), 34, 0.2, 23, 0, ROOF + 0.1, -1.8);
    const steel = new THREE.MeshStandardMaterial({ color: '#4a5260', roughness: 0.5, metalness: 0.6 });
    for (let x = -14; x <= 14; x += 4) box(k, steel, 0.25, 0.5, 22.5, x, ROOF - 0.3, -1.8);
    const lampM = new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffd9a0', emissiveIntensity: 1.4 });
    for (let x = -12; x <= 12; x += 6) for (const z of [-4, 3]) { box(k, lampM, 0.9, 0.12, 0.9, x, ROOF - 0.62, z); }
    // the bleachers: four tiers, wood planks on navy risers
    const wood = new THREE.MeshStandardMaterial({ color: '#d9a866', roughness: 0.55 }), riser = new THREE.MeshStandardMaterial({ color: '#25386e', roughness: 0.6 });
    W.tiers = [];
    for (let i = 0; i < 4; i++) { const h = 0.45 * (i + 1), z = -9.4 - 0.8 * i; box(k, riser, 22, h, 0.8, 0, h / 2, z); box(k, wood, 22, 0.06, 0.82, 0, h + 0.03, z); W.tiers.push({ h: h + 0.06, z }); }
    // ends: backboards, wall bars, mats, lockers, the scoreboard, a clock, the ball bin
    pfAt('basketball-backboard-2624e9', k, 15.6, 0, 0, { ry: -Math.PI / 2 });
    pfAt('wall-bars-2ab841', k, -4, 0, 9.3, { ry: Math.PI }); pfAt('wall-bars-2ab841', k, -6, 0, 9.3, { ry: Math.PI });
    pfAt('gym-floor-mat-d148b7', k, 14.2, 0, 7.2, { ry: 0.2 }); pfAt('locker-bank-1784b8', k, 8, 0, 9.3, { ry: Math.PI }); pfAt('locker-bank-1784b8', k, 10.2, 0, 9.3, { ry: Math.PI });
    const sb = D.scoreboard(); sb.position.copy(at(k, 0, 6.6, -13.05)); W.sets[k].add(sb);
    pfAt('wall-clock-0c555c', k, 6, 6.0, -13.08);
    pfAt('ball-bin-3198fe', k, BIN.x, 0, BIN.z, { ry: 0.4 });
    for (let i = 0; i < 6; i++) { const b = D.dodgeball(i % 2 ? '#e8262a' : '#2f7be0'); b.position.copy(at(k, BIN.x + (hash(i) - 0.5) * 0.5, 0.95 + 0.06 * (i % 2), BIN.z + (hash(i + 3) - 0.5) * 0.5)); W.sets[k].add(b); }
    for (let i = 0; i < 5; i++) { const b = D.dodgeball(['#e8262a', '#ffcf1a', '#2f7be0'][i % 3]); b.position.copy(at(k, -2 + i * 1.1, D.BALL_R, -6.8 + 0.4 * hash(i))); W.sets[k].add(b); }
    // the holes: the body-shaped one in the end wall, the burst in the roof
    W.wallHole = D.holeDecal(1.4, 1.9); W.wallHole.position.copy(at(k, WALLX + 0.005, 1.15, 0.0)); W.wallHole.rotation.y = Math.PI / 2; W.sets[k].add(W.wallHole);
    W.roofHole = new THREE.Mesh(new THREE.CircleGeometry(2.2 * S, 18), new THREE.MeshBasicMaterial({ color: '#ffd9a8', toneMapped: true })); W.roofHole.rotation.x = Math.PI / 2; W.roofHole.position.copy(at(k, CRX.x - 1.4, ROOF - 0.01, CRX.z)); W.sets[k].add(W.roofHole);
    // light: a warm shadow-casting key from the high bays, a cool dim fill, warm practicals
    spot(k, WK, [4, ROOF - 0.7, 6], [6, 0, -0.5], qn('gkey', 260), { angle: 1.0, dist: 50 });
    point(k, WF, [-4, 6, 3], qn('gfill', 6), 22);
    for (const x of [-12, 0, 12]) point(k, '#ffcf96', [x, ROOF - 1.0, -0.5], qn('glamp', 9), 16);
  }
  // the bleachers crowd: who sits where (x on the tier)
  const T0 = W.tiers;
  W.crowd = [{ c: crowdAv[0], p: { x: -3.5, ...T0[0] } }, { c: crowdAv[1], p: { x: 1.2, ...T0[1] } }, { c: crowdAv[2], p: { x: 5.6, ...T0[0] } }, { c: crowdAv[3], p: { x: -7.8, ...T0[1] } }];
  W.crowd.forEach((k) => { k.p.z = k.p.z + 0.1; });
  // ---- the SEA
  { const k = 'sea'; setG(k);
    W.sea = D.ocean(700, 140); W.sea.position.copy(at(k, 0, 0, 0)); W.sets[k].add(W.sea);
    pfAt('caique-fishing-boat-262c24', k, -38, 0, -60, { ry: 0.8 });
    spot(k, '#ffd6a8', [-10, 20, 14], [0, 0, 0], qn('skey', 120), { angle: 0.7, dist: 60 });
  }
  // the submarine: the CC BY model, recoloured yellow, its length along x, the deck top measured
  { const m = subGl.scene.clone(true); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && /Iron|case|Wings|Motor/i.test(o.name)) { o.material = o.material.clone(); o.material.color = new THREE.Color(/Motor/i.test(o.name) ? '#e8a020' : '#ffd21f'); o.material.map = null; o.material.metalness = 0.35; o.material.roughness = 0.35; } } });
    const a = alignLong(m, qn('sublen', 10)); a.rotation.y = qn('subflip', 0) ? Math.PI : 0; const g = new THREE.Group(); g.add(a); g.updateMatrixWorld(true);
    const hb = new THREE.Box3(); a.traverse((o) => { if (o.isMesh && /Iron|case/i.test(o.name)) hb.expandByObject(o); }); if (hb.isEmpty()) hb.setFromObject(a);
    W.subDeck = hb.max.y / S * qn('deck', 0.97); W.subLen = (hb.max.x - hb.min.x) / S;
    console.warn(`sub: hull ${hb.min.toArray().map((x) => (x / S).toFixed(2))} .. ${hb.max.toArray().map((x) => (x / S).toFixed(2))}, size ${a.userData.size.toArray().map((x) => x.toFixed(2))}`);
    const tb = D.tube(1.7, 0.34); tb.position.set(qn('tubx', 1.2) * S, (W.subDeck - 0.1) * S, 0); tb.rotation.set(0, Math.PI / 2, 0); tb.rotateX(-qn('tubel', 0.85)); g.add(tb); W.tube = tb;
    W.sub = g; W.sets.sea.add(g); }
  W.tubeTip = () => { W.sub.updateMatrixWorld(true); return W.tube.userData.tip.getWorldPosition(v3()); };
  W.tubeBase = () => { W.sub.updateMatrixWorld(true); return W.tube.getWorldPosition(v3()); };
  W.youFlyP = (t) => { const a = Math.max(0, t - T.fire); return W.tubeTip().addScaledVector(W.tubeDir(), (12 * a + 30 * Math.min(a, 0.6) * a) * S); };
  W.tubeDir = () => { W.sub.updateMatrixWorld(true); return v3(0, 0, 1).transformDirection(W.tube.matrixWorld).normalize(); };
  // ---- MARS
  { const k = 'mars'; setG(k);
    const g = D.dunes(500, 120, new THREE.MeshStandardMaterial({ map: D.marsTex([40, 40]), roughness: 0.95 })); g.position.copy(at(k, 0, 0, 0)); W.sets[k].add(g);
    const rocks = ['red-scoria-rock-35bb9c', 'lava-rock-pile-d56d19', 'rock-outcrop-158ac3', 'medium-rock-e08405'];
    for (let i = 0; i < 26; i++) { const a = hash(i) * 6.283, r = 7 + 40 * hash(i + 1); if (Math.abs(a - 4.0) < 0.5 && r < 15) continue; pfAt(rocks[i % 4], k, Math.cos(a) * r, 0, Math.sin(a) * r, { ry: hash(i + 2) * 6, s: 0.8 + 1.6 * hash(i + 3) }); }
    W.crater = new THREE.Mesh(new THREE.TorusGeometry(1.3 * S, 0.28 * S, 10, 28), new THREE.MeshStandardMaterial({ color: '#8a3e20', roughness: 1 })); W.crater.rotation.x = Math.PI / 2; W.crater.scale.set(1, 1, 0.45); W.crater.position.copy(at(k, 0, 0.02, 0)); W.sets[k].add(W.crater);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(1.25 * S, 24), new THREE.MeshStandardMaterial({ color: '#5a2614', roughness: 1 })); pit.rotation.x = -Math.PI / 2; pit.position.y = -0.0 * S + 0.01 * S; W.crater.add(pit); pit.rotation.x = 0; pit.position.set(0, 0, 0.01 * S);
    const e = D.earth(EARTH_R * S); e.position.copy(at(k, EARTH_M.x, EARTH_M.y, EARTH_M.z)); W.sets[k].add(e);
    spot(k, '#ffcf94', [8, 16, 10], [0, 0, 0], qn('mkey', 140), { angle: 0.7, dist: 60 });
  }
  // the rover (one, used on Mars, in space and in the gym) + four rocket jets under it
  { const r = pf('exploration-rover-7afd91'); const g = new THREE.Group(); g.add(r); scene.add(g); W.props.push(g); W.rover = g; g.visible = false;
    const bb = pfBox('exploration-rover-7afd91'); W.rvTop = qn('rvtop', 0.62) * (bb.max.y - bb.min.y); console.warn(`rover box ${bb.min.toArray().map((x) => x.toFixed(2))} .. ${bb.max.toArray().map((x) => x.toFixed(2))}`);
    W.jetAt = [[-0.8, -1.4], [0.8, -1.4], [-0.8, 1.4], [0.8, 1.4]].map(([x, z]) => v3(x * S, 0.25 * S, z * S));
    W.jets = W.jetAt.map(() => { const f = B.flameCone(1.1, 0.2); scene.add(f); f.visible = false; return f; }); }
  W.roverMars = roverMars; W.roverSpace = roverSpace;
  // ---- SPACE: Earth's curve below, black sky
  { const k = 'space'; setG(k);
    const e = D.earth(420 * S); e.position.copy(at(k, 0, -440, 0)); e.rotation.set(0.3, 0.8, 0); W.sets[k].add(e);
    spot(k, '#ffe0b0', [30, 40, 30], [0, 0, 0], qn('pkey', 160), { angle: 0.6, dist: 120 });
  }
  W.pancake = prop(D.pancake({ shirt: '#73706e', pants: '#4c4b4b', skin: '#efc6a2', hair: '#3a2a1c', shoes: '#dcd4d4' })); W.pancake.scale.multiplyScalar(qn('pks', 1.9));
  W.ball = prop(D.dodgeball('#e8262a'));
  W.hulkBalls = [prop(D.dodgeball('#2f7be0')), prop(D.dodgeball('#ffcf1a'))];
  // ---- villagers: Coach Buck, the bleachers
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: (id === 'buck' ? 0.95 : 0.8) * avH }); scene.add(v.root); v.root.visible = false; return v; });
  W.buck = W.vill[0];
  W.vcrowd = [{ v: W.vill[1], p: { x: -1.2, ...T0[0] } }, { v: W.vill[2], p: { x: 3.4, ...T0[1] } }, { v: W.vill[3], p: { x: -5.6, ...T0[2] } }, { v: W.vill[4], p: { x: 8.0, ...T0[1] } }];
  W.buckHand = () => Lg(BUCK.x - 0.45, 1.05, BUCK.z - 0.4);
  W.chadHand = (t) => { const c = W.chad; return handOf(c, W.rightSide).add(M(0, -0.05, 0)); };
  W.youChest = () => { const c = W.you; if (!c.root.visible) return Lg(YOU0.x, 1.25, YOU0.z); return Lg(YOU0.x, 1.25, YOU0.z); };
  W.youSkip = youSkip;
  // ---- effects
  W.sparks = TB.sparks(scene, 300); W.dust = TB.dustSprites(scene, 160); W.debris = TB.debris(scene, 500);
  W.fire = B.fireSprites(scene, 480); W.smoke = B.smokeSprites(scene, 160);
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 40 * S, 1.6); scene.add(W.boomL);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep854 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
