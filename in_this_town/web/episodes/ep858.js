// ep858 INV-053 "The Lost & Found Bin" (video-farm stories/oddtilt-originals/INV-053_lost_and_found_bin.md: a sequel to the user's
// five school hook shorts INV-048..052), ~29 s, 9:16, narrated by Brady J (tools/ep858/narr.py). Built like ep852.
// The hallway: you (the emo trend boy) peer into the Lost & Found bin (a swirl in the jackets); the Y2K girl holds her nose, Rosie
// walks by. You lean in for your hoodie and get yanked in head-first; a shaft of forty damp jackets whips past as you fall; you drop
// out of the sky over a 14th-century castle field and faceplant. A knight (Zoro in a helm and cuirass on a barded war horse) charges,
// the lance clips your ribs (impact frame) and you cartwheel over the castle wall (Reneigh, Buck and Sterling gasp) into the Nevada
// desert, head-first into the sand. You pop out and shout. You sprint and tackle a cactus wearing your pink hoodie, on a live
// bombing range; a stealth fighter streaks over, a 500 lb bomb drops onto your skull: impact frames, a fireball and a mushroom of
// smoke. In the crater, sooty, you sit up and hold the hoodie high.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/lost858.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=hall|shaft|france|desert
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes, walkBetween } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as LF from '../engine/lost858.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep858';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: Q.get('youav') || 'farm_trend_emo_boy', girl: 'farm_trend_y2k_girl', knight: 'farm_zoro' };
const LSC = 1.1;
const VILL = ['rosie', 'reneigh', 'buck', 'sterling'];
const G = 9.8;
const HORSE = 'barded-war-horse-6e921e';
const HSC = 1.25;          // the horse, scaled to the blocky cast
const CAC_H = 2.3;         // the hoodie cactus's height

// ---- light per set: the WARM look (ep850's flag recipe, itt-renderer 27b1bbb): a ~3200-3500 K amber key, a cooler dim fill,
// cream whites, exposure below 1; vivid and clear (no Ponlai, no haze, no bloom)
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const HALLE = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5a48', sunColor: WK }), sunDir: v3(0.4, 0.8, 0.5), sunI: qn('hsun', 0.7), hemiI: 0.46, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('hx', 0.96) };
const SHAFTE = { ...BASE, ...P({ hemiSky: '#8a9ac8', hemiGround: '#5a3a28', sunColor: WK }), sunDir: v3(0.3, -0.8, 0.4), sunI: qn('ssun', 0.35), hemiI: 0.5, amb: 0.06, envI: 0.35, bounce: 0.2, exposure: qn('sx', 0.95) };
const FRE = { ...BASE, ...P({ top: '#3a78cc', horizon: '#ffc890', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#4a5a30' }), sunDir: v3(0.55, 0.5, 0.6), sunI: qn('fsun', 2.6), hemiI: 0.48, amb: 0.045, envI: 0.42, bounce: 0.26, exposure: qn('fx', 0.86) };
const DESE = { ...BASE, ...P({ top: '#2c64b8', horizon: '#bcd2ea', haze: '#d4dce6', sunColor: '#ffcc8e', hemiSky: '#c4d2ec', hemiGround: '#7a5a38' }), sunDir: v3(-0.5, 0.55, 0.6), sunI: qn('dsun', 2.4), hemiI: 0.44, amb: 0.04, envI: 0.4, bounce: 0.24, exposure: qn('dx', 0.8) };
const ENVS = { hall: HALLE, shaft: SHAFTE, france: FRE, desert: DESE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { hall: [0, 0], shaft: [300, 0], france: [600, 0], desert: [900, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lh = (x, y, z) => L('hall', x, y, z), Ls = (x, y, z) => L('shaft', x, y, z), Lf = (x, y, z) => L('france', x, y, z), Ld = (x, y, z) => L('desert', x, y, z);
const BIN = { x: 0, z: -0.45, H: 0.9 };
const YOUH = v3(0.05, 0, -1.33);          // you behind the bin (feet), facing it and the camera
const GIRL = v3(1.45, 0, -0.15);
const SHAFT_TOP = 62;                     // you enter the shaft here and fall to 0
const PF0 = v3(0, 0, 2);                  // where you land in France
const WALLZ = -10;                        // the castle wall's front face (z); its top is 5.8 m
const LANCE = 3.6;
const DA = v3(0, 0, 0);                   // where you land in the desert (head in the sand)
const CAC = v3(-3.4, 0, -3.0);            // the cactus wearing your hoodie (the bull's-eye)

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
// a slapstick ragdoll: the body's middle at `cen`, a spin (Euler YXZ), limbs flailing (pure in t)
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
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// a rigged Polyfork model playing one clip, pure in t (armor838's pfAnim, for any id)
const RIG = new Map();
async function loadRig(ids) { const ldr = new GLTFLoader(); await Promise.all(ids.map(async (id) => RIG.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)))); }
function pfAnim(id, clip, { s = 1, speed = 1 } = {}) {
  const g = RIG.get(id), m = SkeletonUtils.clone(g.scene); m.scale.setScalar(S * s);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  const mx = new THREE.AnimationMixer(m), cl = g.animations.find((a) => a.name === clip) || g.animations[0]; if (cl) mx.clipAction(cl).play();
  m.update = (t) => mx.setTime(Math.max(0, t * speed)); return m;
}

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    lost: inLine(0, 'lost'), bin: inLine(0, 'bin'), suicide: inLine(0, 'suicide'), mission: inLine(0, 'mission'),
    lean: inLine(1, 'lean'), hoodie1: inLine(1, 'hoodie'), plummet: inLine(1, 'plummet'), forty: inLine(1, 'forty'), jackets: inLine(1, 'jackets'), straight: inLine(1, 'straight'), france: inLine(1, 'france'),
    knight: inLine(2, 'knight'), clips: inLine(2, 'clips'), ribs: inLine(2, 'ribs'), launching: inLine(2, 'launching'), castle: inLine(2, 'castle'), nevada: inLine(2, 'nevada'), desert: inLine(2, 'desert'),
    not: inLine(3, 'not'), fck: inLine(3, 'f*cking'), sweat: inLine(3, 'sweatshirt'),
    tackle: inLine(4, 'tackle'), cactus: inLine(4, 'cactus'), bombing: inLine(4, 'bombing'), stealth: inLine(4, 'stealth'), drops: inLine(4, 'drops'), bomb: inLine(4, 'bomb'), directly: inLine(4, 'directly'), skull: inLine(4, 'skull'),
  });
  T.yank = T.plummet - 0.08;                // the bin pulls you in
  T.inShaft = T.plummet + 0.32;             // the shaft shot starts here
  T.outSky = T.straight - 0.04;             // out of the clouds over France
  T.land = Math.max(T.france + 0.12, T.outSky + 0.9);   // faceplant in the field
  T.hit = T.clips + 0.08;                   // the lance clips your ribs
  T.landD = T.desert + 0.05;                // head-first into the sand
  T.pop = T.l3 - 0.12;                      // out of the sand
  T.run = T.e3 + 0.04;                      // the sprint for the cactus
  T.dive = T.cactus - 0.22;                 // the tackle's dive ...
  T.hug = T.cactus + 0.04;                  // ... and the hug
  T.drop = T.drops + 0.06;                  // the bomb leaves the bay
  T.boom = T.skull + 0.06;                  // on your skull
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const h = Lh, s = Ls, f = Lf, d = Ld;
  add('hook', () => 0, 'hall', (u) => ({ pos: h(qn('hkx', 1.15) - 0.2 * u, qn('hky', 2.05), qn('hkz', 3.4) - 1.0 * u), look: h(qn('hlx', 0.7), qn('hly', 1.2), qn('hlz', -0.8)), fov: qn('hkf', 66) }), poseHall);
  add('lean', () => T.l1 - 0.04, 'hall', (u) => ({ pos: h(qn('lnx', -2.5), qn('lny', 1.4), qn('lnz', 0.4) - 0.2 * u), look: h(qn('llx', 0.2), qn('lly', 0.95), qn('llz', -0.95)), fov: qn('lnf', 62) }), poseHall);
  add('shaft', () => T.inShaft, 'shaft', (u, t) => { const p = W.youShaft(t); return { pos: p.clone().add(M(qn('shx', 2.0), qn('shy', -1.6), qn('shz', 1.6))), look: p.clone().add(M(0, 0.2, 0)), fov: qn('shf', 66) }; }, poseShaft);
  add('sky', () => T.outSky, 'france', (u, t) => { const p = W.youFr(t), k = smooth(T.outSky, T.land, t); return { pos: f(qn('skx', 4.2), qn('sky', 1.3), qn('skz', 9.5)), look: lp3(p.clone().add(M(0, 0.5, 0)), f(PF0.x - 0.6, 1.2, PF0.z), smooth(0.55, 1, k)), fov: qn('skf', 66) }; }, poseFrance);
  add('knight', () => T.l2 - 0.04, 'france', (u, t) => { const k = W.knightP(t); return { pos: k.clone().add(M(qn('knx', 3.4), qn('kny', 1.1), qn('knz', 4.6))), look: k.clone().add(M(1.4, 1.7, 0)), fov: qn('knf', 64) }; }, poseFrance);
  add('hit', () => T.clips - 0.3, 'france', (u) => ({ pos: f(PF0.x + qn('htx', 2.4), qn('hty', 1.3), PF0.z + qn('htz', 6.8)), look: f(PF0.x - 1.2, 1.4, PF0.z + 0.4), fov: qn('htf', 64) }), poseFrance);
  add('over', () => T.hit + 0.34, 'france', (u, t) => { const p = W.youFr(t); return { pos: f(qn('ovx', 15), qn('ovy', 3.5), qn('ovz', 9)), look: lp3(f(0, 6.5, -4), p, 0.7), fov: qn('ovf', 66) }; }, poseFrance);
  add('fly2', () => T.castle - 0.1, 'france', (u, t) => { const p = W.youFr(t); return { pos: p.clone().add(M(qn('f2x', 3.2), qn('f2y', 1.4), qn('f2z', 4.2))), look: p.clone().add(M(-0.4, -0.3, 0)), fov: qn('f2f', 62) }; }, poseFrance);
  add('nevada', () => T.nevada - 0.12, 'desert', (u) => ({ pos: d(qn('nvx', 3.6), qn('nvy', 1.6), qn('nvz', 5.4)), look: d(qn('nlx', -0.4), qn('nly', 1.6), qn('nlz', 0)), fov: qn('nvf', 66) }), poseDesert);
  add('angry', () => T.l3 - 0.04, 'desert', (u) => ({ pos: d(qn('agx', 1.3) + 0.12 * u, qn('agy', 1.45), qn('agz', 3.6) - 0.25 * u), look: d(qn('alx', -0.5), qn('aly', 1.2), qn('alz', -0.4)), fov: qn('agf', 62) }), poseDesert);
  add('tackle', () => T.run, 'desert', (u, t) => { const p = W.youDes(t).p || W.hugP; return { pos: lp3(p, Ld(CAC.x, 0, CAC.z), 0.5).add(M(qn('tkx', 4.3), qn('tky', 1.5), qn('tkz', -1.6))), look: lp3(p, Ld(CAC.x, 0, CAC.z), 0.6).add(M(0, 1.1, 0)), fov: qn('tkf', 64) }; }, poseDesert);
  add('range', () => T.bombing - 0.08, 'desert', (u) => ({ pos: d(CAC.x + qn('rgx', 10) - 1.2 * u, qn('rgy', 9), CAC.z + qn('rgz', 12) - 1.0 * u), look: d(CAC.x, 0.6, CAC.z), fov: qn('rgf', 66) }), poseDesert);
  add('jet', () => T.stealth - 0.06, 'desert', (u, t) => { const j = W.jetP(t); const at = d(CAC.x, 1.2, CAC.z); return { pos: at.clone().add(M(qn('jtx', 3.2), qn('jty', 0.3), qn('jtz', -3.4))), look: lp3(at.clone().add(M(0, 9, 8)), j, 0.65), fov: qn('jtf', 70) }; }, poseDesert);
  add('drop', () => T.drops - 0.04, 'desert', (u, t) => { const b = W.bombP(Math.max(t, T.drop)); return { pos: b.clone().add(M(qn('dpx', 3.0), qn('dpy', 0.8), qn('dpz', 2.6))), look: lp3(b, W.headTgt, 0.1), fov: qn('dpf', 64) }; }, poseDesert);
  add('skull', () => T.directly - 0.04, 'desert', (u) => { const hd = W.headTgt; return { pos: hd.clone().add(M(qn('skx2', 4.33), qn('sky2', -0.3), qn('skz2', -1.63))), look: hd.clone().add(M(0, qn('sly2', 1.6), 0)), fov: qn('skf2', 66) }; }, poseDesert);
  add('boom', () => T.boom + 0.12, 'desert', (u) => ({ pos: d(CAC.x + qn('bmx', 14) + 1.5 * u, qn('bmy', 3.2), CAC.z + qn('bmz', 17) + 1.5 * u), look: d(CAC.x, qn('bly', 6), CAC.z), fov: qn('bmf', 68) }), poseDesert);
  add('end', () => T.boom + qn('endt', 1.15), 'desert', (u) => ({ pos: d(CAC.x + qn('enx', 1.6) + 0.1 * u, qn('eny', 1.25), CAC.z + qn('enz', 3.4) - 0.3 * u), look: d(CAC.x + 0.1, 0.95, CAC.z), fov: qn('enf', 62) }), poseDesert);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the hallway
function poseHall(t) {
  const c = W.you, sh = W.shName;
  const base = Lh(YOUH.x, 0, YOUH.z);
  if (t < T.yank) {   // peering, then leaning in and reaching into the gap
    stand(c, base, 0);
    const lk = smooth(T.lean - 0.1, T.lean + 0.45, t);
    c.torso.rotation.x = 0.12 + 0.85 * lk;
    const m = W.mouthW;
    if (lk > 0.05) { const R = W.rightSide; reach(c, R, lp3(L2W(c, 0.2 * W.sd(R), 1.0, 0.35), m.clone().add(M(0.05, 0.08, 0.08)), lk), v3(0.4 * W.sd(R), -1, 0.3)); reach(c, 1 - R, L2W(c, 0.3 * W.sd(1 - R), 0.95, 0.4), v3(0.4 * W.sd(1 - R), -1, 0.2)); }
    else { for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.28 * W.sd(sd), 0.95, 0.3), v3(0.4 * W.sd(sd), -1, 0.2)); }
    c.neck.rotation.x = 0.35; face(c, t < T.suicide ? 'nervous' : t < T.lean ? 'shocked' : 'focused', t, 0.4);
  } else {   // yanked in head-first: pivot over the rim, sink into the heap, legs kicking
    const u = clamp((t - T.yank) / 0.5), k = easeInOut(clamp(u * 1.6));
    stand(c, base, 0); c.root.rotation.x = 2.5 * k;   // pitch forward over the rim
    const pv = lp3(Lh(YOUH.x, 1.0, YOUH.z + 0.2), Lh(BIN.x, 0.95 - 1.6 * clamp((u - 0.35) / 0.65), BIN.z - 0.05), k);
    c.root.updateMatrixWorld(true); const hp = c.hips.getWorldPosition(v3()); c.root.position.add(pv.clone().sub(hp)); c.root.updateMatrixWorld(true);
    c.legs[0].rotation.x = 0.5 * Math.sin(t * 30); c.legs[1].rotation.x = -0.5 * Math.sin(t * 30); c.knee[0].rotation.x = 0.6 + 0.4 * Math.sin(t * 27); c.knee[1].rotation.x = 0.6 - 0.4 * Math.sin(t * 27);
    armsUp(c, 1); face(c, 'scream', t, 0.4, { noBlink: true });
  }
  // the Y2K girl: holds her nose, then shock
  const g = W.girl; stand(g, Lh(GIRL.x, 0, GIRL.z), yawTo(GIRL, v3(BIN.x, 0, BIN.z)) + 0.35);
  if (t < T.yank + 0.05) { const R = W.gR; reach(g, R, L2W(g, 0.0, 1.66, 0.2), v3(0.6 * W.gsd(R), -0.6, 0.2)); reach(g, 1 - R, L2W(g, 0.28 * W.gsd(1 - R), 1.0, -0.02), v3(0.6 * W.gsd(1 - R), -0.2, -0.6)); g.torso.rotation.x = -0.08; }
  else { armsUp(g, 0.8 * smooth(T.yank, T.yank + 0.15, t)); g.torso.rotation.x = -0.15; }
  lookAtP(g, t < T.yank ? W.mouthW.clone().add(M(0, 0.3, 0)) : W.mouthW, 0.8);
  // Rosie walks down the hall, then stops and gapes
  const r = W.rosie; r.root.visible = true; const wb = walkBetween(r, t, 0.2, 3.4, Lh(7.5, 0, -2.1), Lh(2.6, 0, -2.1));
  if (t > T.yank + 0.05) { r.body('shock', t - T.yank - 0.05, { loop: false }); r.root.position.copy(Lh(2.6, 0, -2.1)); r.root.rotation.y = -Math.PI / 2 - 0.3; }
  else if (!wb.moving && t > 3.4) { r.body('idle', t); r.root.rotation.y = -Math.PI / 2 - 0.3; }
  r.face({ eyes: t > T.yank ? 'wide' : blinkEyes(t, 3), talk: null });
  W.vortex.visible = true; W.vortex.rotation.y = -t * 3.2; W.vortex.material.opacity = 1;
}

// ---------------------------------------------------------------- the jacket shaft
function poseShaft(t) {
  const c = W.you, p = W.youShaft(t);
  ragPose(c, p, 2.6 + 4 * (t - T.inShaft), 0.6 + 1.8 * (t - T.inShaft), 0.4 * Math.sin(t * 3), t, 1);
  face(c, 'scream', t, 0.4, { noBlink: true });
  // jackets: hanging in the shaft; the ones in your path are flung up and outward as you hit them
  W.jackets.forEach((j) => { const d = j.userData; let pos = d.home.clone(), rot = d.rot.clone();
    const th = W.hitTime(d.home.y); if (d.inPath && t > th) { const a = t - th, out = v3(d.home.x - Ls(0, 0, 0).x, 0, d.home.z - Ls(0, 0, 0).z).normalize();
      pos.add(out.multiplyScalar((2.5 * a) * S)).add(v3(0, (-3 * a + 6 * a) * S * 0.4, 0)); rot.x += a * 9; rot.z += a * 7; }
    else { rot.y += 0.4 * Math.sin(t * 2 + d.ph); pos.y += Math.sin(t * 3 + d.ph) * 0.03 * S; }
    j.position.copy(pos); j.rotation.copy(rot); });
  W.shaftLight.position.copy(p).add(M(0, -3, 0.5));
}

// ---------------------------------------------------------------- France
function horsePose(t) {
  const h = W.horse, k = W.knightP(t); h.visible = true; h.position.copy(k); h.rotation.set(0, Math.PI / 2, 0); h.update(t); h.updateMatrixWorld(true);
  return h;
}
function poseFrance(t) {
  const c = W.you;
  // you: out of the sky, faceplant, up dazed, clipped, cartwheeling over the wall
  if (t < T.land) { const p = W.youFr(t); ragPose(c, p, 1.8 + 3 * (t - T.outSky), 0.4, 0.6 * Math.sin(t * 2), t, 0.8); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (t < T.hit) {
    const up = smooth(T.l2 - 0.2, T.knight + 0.15, t);
    if (up < 0.02) { // flat on your face
      stand(c, Lf(PF0.x, 0, PF0.z), -Math.PI / 2); c.root.rotation.x = Math.PI / 2 - 0.02; c.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(c.root); c.root.position.y += Lf(0, 0, 0).y - bb.min.y; armsUp(c, 0.4); face(c, 'shocked', t, 0.4, { closed: true });
    } else {
      stand(c, Lf(PF0.x, 0, PF0.z), lerp(-Math.PI / 2, -Math.PI / 2 - 0.3, up)); c.root.rotation.x = (Math.PI / 2 - 0.02) * (1 - easeOut(up));
      c.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(c.root); c.root.position.y += Lf(0, 0, 0).y - bb.min.y;
      c.torso.rotation.z = 0.12 * Math.sin(t * 5) * up; c.neck.rotation.z = 0.2 * Math.sin(t * 4); armsUp(c, 0.25 * (1 - up));
      if (t > T.knight) { lookAtP(c, W.knightP(t).clone().add(M(0, 2, 0)), 0.8); armsUp(c, 0.6 * smooth(T.knight, T.knight + 0.2, t)); }
      face(c, t > T.knight ? 'shocked' : 'nervous', t, 0.4);
    }
  } else { const p = W.youFr(t); const a = t - T.hit; ragPose(c, p, -11 * a - 0.4, -Math.PI / 2, 0.8 * a, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  // the knight on his horse
  const hz = horsePose(t), k = W.kn;
  const sad = W.saddleW(); stand(k, sad, Math.PI / 2); k.legs.forEach((l, i) => { l.rotation.x = -1.25; l.rotation.z = (i === W.kLeft ? 1 : -1) * qn('kspl', 0.5); }); k.knee.forEach((n) => { n.rotation.x = 1.25; });
  k.root.updateMatrixWorld(true); { const hp = k.hips.getWorldPosition(v3()); k.root.position.add(sad.clone().add(M(0, qn('ksy', 0.08), qn('ksz', 0))).sub(hp)); }
  const bob = Math.sin(t * W.gallop * 2) * 0.03 * S; k.root.position.y += bob; k.torso.rotation.x = 0.18; k.root.updateMatrixWorld(true);
  const R = W.kRight; reach(k, R, L2W(k, -0.22 * W.ksd(R) * -1, 1.15, 0.32), v3(0.5 * W.ksd(R), -1, -0.2));
  reach(k, 1 - R, L2W(k, 0.12 * W.ksd(1 - R), 1.0, 0.55), v3(0.3 * W.ksd(1 - R), -1, 0.3));   // the reins
  lookAtP(k, Lf(PF0.x, 1.4, PF0.z), 0.7);
  // helm and cuirass ride the head and torso; the lance in the right hand, aimed at your ribs until the hit
  W.helm.visible = true; k.head.updateMatrixWorld(true); { const hb = W.headBox(k); W.helm.position.set((hb.min.x + hb.max.x) / 2, (hb.min.y + hb.max.y) / 2 - 0.02 * S, (hb.min.z + hb.max.z) / 2); W.helm.quaternion.copy(k.head.getWorldQuaternion(new THREE.Quaternion())); W.helm.scale.setScalar(W.helmSc); }
  W.cuir.visible = true; { const tq = k.torso.getWorldQuaternion(new THREE.Quaternion()), tb = W.torsoBox(k); W.cuir.position.copy(tb.getCenter(v3())).add(v3(0, 0.02 * S, 0)); W.cuir.quaternion.copy(tq); W.cuir.scale.set(...W.cuirSc); }
  const hand = handOf(k, R); W.lance.visible = true; W.lance.position.copy(hand);
  const tgt = t < T.hit ? W.ribs : W.ribs.clone().add(M(4, -0.4, -0.2)); const dir = tgt.clone().sub(hand).normalize(); if (t >= T.hit) dir.copy(W.lanceDirHit);
  W.lance.quaternion.setFromUnitVectors(v3(0, 0, 1), dir);
  // the onlookers by the wall
  const vs = [[W.reneigh, Lf(-5.5, 0, -6.5), 0.4], [W.buck, Lf(5.2, 0, -6.8), -0.5], [W.sterling, Lf(-2.6, 0, -7.6), 0.2]];
  vs.forEach(([v, p, y], i) => { v.root.visible = true; v.root.position.copy(p); v.root.rotation.y = y;
    if (t > T.hit + 0.1) v.body(i === 1 ? 'cheer' : 'shock', t - T.hit - 0.1, { loop: i === 1 }); else if (t > T.land) v.body('point', t - T.land, { loop: false }); else v.body('idle', t + i);
    v.face({ eyes: t > T.land ? 'wide' : blinkEyes(t, 4 + i), talk: null }); });
  // dust where you land and under the hooves (VFX lists)
}

// ---------------------------------------------------------------- Nevada
function poseDesert(t) {
  const c = W.you, sh = W.shName, y = W.youDes(t);
  W.cactus.visible = t < T.boom; W.chood.visible = t < T.boom; W.stump.visible = t >= T.boom; W.crater.visible = t >= T.boom;
  if (y.mode === 'fly') { ragPose(c, y.p, y.rx, 0.3, 0.4, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'stuck') {   // head in the sand, legs kicking
    stand(c, Ld(DA.x, 0, DA.z), 0.4); c.root.rotation.x = Math.PI - 0.12; c.root.updateMatrixWorld(true); const hb = W.headBox(c); c.root.position.y += Ld(0, 0, 0).y - (hb.min.y + hb.max.y) / 2 - 0.05 * S;
    c.legs[0].rotation.x = 0.6 * Math.sin(t * 18); c.legs[1].rotation.x = -0.6 * Math.sin(t * 18); c.legs[0].rotation.z = 0.3; c.legs[1].rotation.z = -0.3; armsUp(c, 0.2);
  } else if (y.mode === 'angry') {
    const pop = smooth(T.pop, T.pop + 0.22, t); stand(c, Ld(DA.x, 0, DA.z), lerp(0.4, qn('agyaw', 0.25), pop)); c.root.rotation.x = (Math.PI - 0.12) * (1 - easeOut(pop));
    c.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(c.root); if (pop < 1) c.root.position.y += Math.max(0, Ld(0, 0, 0).y - bb.min.y);
    const ang = t > T.l3 && t < T.e3 + 0.1, pump = Math.sin(t * 15) * 0.12, R = W.rightSide;
    if (ang) { c.torso.rotation.x = -0.12; reach(c, R, L2W(c, 0.25 * W.sd(R), 1.72 + pump, 0.35), v3(0.5 * W.sd(R), -1, 0.2)); reach(c, 1 - R, L2W(c, 0.32 * W.sd(1 - R), 0.95, 0.12), v3(0.6 * W.sd(1 - R), -1, -0.2)); }
    if (t > T.sweat) { reach(c, 1 - R, Ld(CAC.x, 1.3, CAC.z), v3(0, -1, 0), smooth(T.sweat, T.sweat + 0.15, t)); }
    lookAtP(c, t > T.sweat ? Ld(CAC.x, 1.2, CAC.z) : W.camPos, 0.7); face(c, t < T.l3 ? 'angry' : 'fury', t, 0.4, { noBlink: ang });
    W.sandC = 1 - pop;
  } else if (y.mode === 'run') { stand(c, y.p, y.yaw); runPose(c, t, 14, 1, 0.35); face(c, 'fury', t, 0.4); }
  else if (y.mode === 'dive') { stand(c, y.p, y.yaw); c.root.rotation.x = 0.9 * y.u; armsUp(c, 0.5); c.root.rotation.order = 'YXZ'; face(c, 'fury', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'hug') { hugPose(c, t); }
  else { endPose(c, t); }
  // the sooty look after the boom
  W.soot(t >= T.boom ? 1 : 0);
  // the jet and the bomb
  const j = W.jet; j.visible = t > T.stealth - 0.3 && t < T.drops + 2.2; j.position.copy(W.jetP(t)); j.rotation.set(0, Math.PI, 0); j.updateMatrixWorld(true);
  const b = W.bombM; b.visible = t > T.drops - 0.4 && t < T.boom;
  if (b.visible) { const p = W.bombP(t); b.position.copy(p); const v = W.bombV(t); b.quaternion.setFromUnitVectors(v3(0, -1, 0), v.clone().normalize()); }
}
// hugging the cactus (around its hood), feet planted; looking up at the bomb at the end
function hugPose(c, t) {
  const cc = Ld(CAC.x, 0, CAC.z), yaw = W.hugYaw; stand(c, W.hugP, yaw);
  c.torso.rotation.x = 0.18; const R = W.rightSide;
  for (const sd of [0, 1]) reach(c, sd, cc.clone().add(M(0, qn('hgy', 1.42), 0)).add(v3(Math.cos(yaw) * (sd === R ? -1 : 1) * qn('hgr', 0.5) * S, 0, -Math.sin(yaw) * (sd === R ? -1 : 1) * qn('hgr', 0.5) * S)).add(v3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(-0.05 * S)), v3(0.5 * W.sd(sd), 0, -0.6));
  const up = smooth(T.directly - 0.1, T.directly + 0.15, t); c.neck.rotation.x = -0.75 * up;
  face(c, up > 0.3 ? 'shocked' : 'grin', t, 0.4, { noBlink: up > 0.3 });
}
// in the crater: sat up, sooty, holding the hoodie high
function endPose(c, t) {
  const p = Ld(CAC.x + 0.2, 0, CAC.z + 0.4); stand(c, p, 0.35); sitPose(c, 1, 0.35); c.root.updateMatrixWorld(true);
  const bb = new THREE.Box3(); c.legs.forEach((l) => l.traverse((o) => { if (o.isMesh) bb.expandByObject(o); })); c.root.position.y += Ld(0, 0, 0).y - bb.min.y + 0.01 * S;
  const a = t - T.boom - 0.9, rise = smooth(0, 0.5, a); c.torso.rotation.x = -0.1 * rise;
  const R = W.rightSide; reach(c, R, L2W(c, 0.42 * W.sd(R), 1.35 + 0.6 * rise, 0.2), v3(0.6 * W.sd(R), -1, 0.1));
  reach(c, 1 - R, L2W(c, 0.4 * W.sd(1 - R), 0.62, 0.15), v3(0.6 * W.sd(1 - R), -1, 0));
  const hd = W.heldHood; hd.visible = true; hd.position.copy(handOf(c, R)).add(M(0, 0.02, 0.02)); hd.rotation.set(0, 0.35 + 0.08 * Math.sin(t * 3), 0.05 * Math.sin(t * 4));
  lookAtP(c, W.camPos, 0.6); face(c, rise > 0.5 ? 'smug' : 'shocked', t, 0.4);
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const sh = W.shName, fl = [], sm = [], dbr = [], dl = [], sp = [];
  // the bin's stink (green puffs) in the hall
  if (W.set === 'hall') { const m = W.mouthW; for (let j = 0; j < 14; j++) { const per = 1.6, t0 = t - ((t + hash(j) * per) % per); sm.push({ t0, pos: m.clone().add(M((hash(j + 1) - 0.5) * 1.0, 0.05, 0.25 + 0.3 * hash(j + 2))), vel: M((hash(j + 3) - 0.5) * 0.2, 0.4, 0.15), dur: per, size: 0.2 * S, grow: 1.4, alpha: 0.16, color: '#9fd86a' }); }
    if (t > T.yank) for (let j = 0; j < 30; j++) { const th = hash(j + 7) * 6.283; dbr.push({ t0: T.yank + 0.1 + (j % 6) * 0.03, pos: m.clone().add(M(0, 0.1, 0)), vel: M(Math.cos(th) * 2, 2.5 + 2 * hash(j), Math.sin(th) * 2), dur: 3, size: (0.05 + 0.07 * hash(j + 2)) * S, sx: 1, sy: 0.25, sz: 0.8, color: LF.JACKET_COLS[j % 10], spin: 8, floor: Lh(0, 0.02, 0).y, g: G * S }); } }
  // the shaft: damp drips streaming up past you
  if (W.set === 'shaft') { const p = W.youShaft(t); for (let j = 0; j < 70; j++) { const per = 0.5 + 0.4 * hash(j), t0 = t - ((t + hash(j + 1) * per) % per), a = hash(j + 2) * 6.283, r = 0.4 + 2.0 * hash(j + 3);
      sp.push({ t0, pos: W.youShaft(t0).clone().add(M(Math.cos(a) * r, -2.5 - 2 * hash(j + 4), Math.sin(a) * r)), vel: M(0, 0, 0), dur: per, size: 0.008 * S, color: '#bfe4ff', streak: 0.06 }); } void p; }
  if (W.set === 'france' && W.shName === 'sky') { for (let j = 0; j < 40; j++) { const a = hash(j + 70) * 6.283, r = 2 + 9 * hash(j + 71); sm.push({ t0: T.outSky - 1, pos: Lf(PF0.x - 3 + Math.cos(a) * r, 33 + 2.5 * hash(j + 72), PF0.z - 5 + Math.sin(a) * r), vel: M(0, 0, 0), dur: 9, size: (3 + 3 * hash(j + 73)) * S, grow: 0.1, alpha: 0.9, color: '#fbf6ee' }); } }
  // France: the faceplant's dust, the hooves' dust, sparks and grass at the hit
  if (W.set === 'france') {
    if (t > T.land) for (let j = 0; j < 16; j++) dl.push({ t0: T.land + (j % 4) * 0.02, pos: Lf(PF0.x + (hash(j) - 0.5) * 1.2, 0.1, PF0.z + (hash(j + 1) - 0.5) * 0.6), vel: M((hash(j + 2) - 0.5) * 2.2, 0.8 + hash(j + 3), (hash(j + 4) - 0.5) * 1.5), dur: 1.0, size: 0.45 * S, grow: 2, alpha: 0.45, color: '#c9b48a' });
    for (let j = 0; j < 10; j++) { const per = 0.5, t0 = t - ((t + j * 0.05) % per); if (t0 < T.l2 - 0.5) continue; dl.push({ t0, pos: W.knightP(t0).clone().add(M(-0.8 + 0.3 * hash(j), 0.1, (hash(j + 2) - 0.5) * 0.7)), vel: M(-1.2, 0.6, (hash(j + 3) - 0.5)), dur: per, size: 0.4 * S, grow: 1.8, alpha: 0.35, color: '#bfae86' }); }
    if (t > T.hit - 0.02 && t < T.hit + 0.6) for (let j = 0; j < 40; j++) { const a = hash(j + 7) * 6.283; sp.push({ t0: T.hit + (j % 8) * 0.01, pos: W.ribs, vel: M(2 + Math.cos(a) * 2, 1 + hash(j) * 2.5, Math.sin(a) * 2 - 1), dur: 0.35, size: 0.007 * S, color: '#fff2c0', streak: 0.02 }); }
  }
  // Nevada: the sand splash, the boom (fireball, smoke column, debris, sparks), the crater's smoke
  if (W.set === 'desert') {
    if (t > T.landD) for (let j = 0; j < 40; j++) { const th = hash(j + 3) * 6.283, s2 = 1.5 + 3 * hash(j + 4); dbr.push({ t0: T.landD, pos: Ld(DA.x, 0.1, DA.z), vel: M(Math.cos(th) * s2, 2 + 3 * hash(j + 5), Math.sin(th) * s2), dur: 3, size: (0.04 + 0.05 * hash(j + 6)) * S, sx: 1, sy: 1, sz: 1, color: j % 2 ? '#d9b07a' : '#c49860', spin: 6, floor: Ld(0, 0.02, 0).y, g: G * S }); }
    if (t > T.landD) for (let j = 0; j < 12; j++) dl.push({ t0: T.landD + (j % 3) * 0.03, pos: Ld(DA.x, 0.2, DA.z), vel: M((hash(j) - 0.5) * 3, 1 + hash(j + 1), (hash(j + 2) - 0.5) * 3), dur: 1.3, size: 0.6 * S, grow: 2.2, alpha: 0.5, color: '#d8bc90' });
    if (t > T.pop) for (let j = 0; j < 8; j++) dl.push({ t0: T.pop + 0.05, pos: Ld(DA.x, 0.15, DA.z), vel: M((hash(j + 9) - 0.5) * 2, 1.5, (hash(j + 10) - 0.5) * 2), dur: 0.9, size: 0.45 * S, grow: 1.8, alpha: 0.45, color: '#d8bc90' });
    if (t > T.hug - 0.02) for (let j = 0; j < 10; j++) dl.push({ t0: T.hug, pos: Ld(CAC.x, 0.15, CAC.z + 0.6), vel: M((hash(j + 20) - 0.5) * 2, 0.6, 0.8 * hash(j)), dur: 0.9, size: 0.4 * S, grow: 1.8, alpha: 0.4, color: '#d8bc90' });
    if (t >= T.boom) { const p = Ld(CAC.x, 1.5, CAC.z);
      for (let j = 0; j < 110; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, s2 = 5 + 11 * hash(j + 5);
        fl.push({ t0: T.boom + hash(j + 6) * 0.12, pos: p.clone().add(M(0, 0.5, 0)), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 * 1.3 + 3, Math.sin(th) * Math.cos(ph) * s2), dur: 0.8 + 0.7 * hash(j + 7), size: (1.4 + 1.6 * hash(j + 8)) * S, grow: 1.2, rot: hash(j) * 6, rise: 1.5 * S, gain: 1.0 }); }
      // the mushroom: a rising stem and a cap
      for (let j = 0; j < 40; j++) { const per = 2.5; sm.push({ t0: T.boom + 0.1 + j * 0.025, pos: p.clone().add(M((hash(j) - 0.5) * 1.2, 0, (hash(j + 1) - 0.5) * 1.2)), vel: M((hash(j + 2) - 0.5) * 0.6, 7 + 2 * hash(j + 3), (hash(j + 4) - 0.5) * 0.6), dur: per, size: (1.6 + 0.8 * hash(j + 5)) * S, grow: 1.4, alpha: 0.85, color: j % 3 ? '#2e2a28' : '#4a4440' }); }
      for (let j = 0; j < 40; j++) { const th = hash(j + 13) * 6.283; sm.push({ t0: T.boom + 0.5 + hash(j + 16) * 0.4, pos: p.clone().add(M(Math.cos(th) * 2, 11 + 2 * hash(j), Math.sin(th) * 2)), vel: M(Math.cos(th) * 3.5, 1.5 + hash(j + 17), Math.sin(th) * 3.5), dur: 3.2, size: (3 + 2 * hash(j + 18)) * S, grow: 1.5, alpha: 0.85, color: j % 3 ? '#3a3430' : '#5a504a' }); }
      for (let j = 0; j < 160; j++) { const th = hash(j + 23) * 6.283, s2 = 6 + 14 * hash(j + 25); dbr.push({ t0: T.boom, pos: p.clone().add(M(Math.cos(th) * 1.0, 1.0 * hash(j), Math.sin(th) * 1.0)), vel: M(Math.cos(th) * s2, 5 + 11 * hash(j + 26), Math.sin(th) * s2), dur: 5, size: (0.07 + 0.16 * hash(j + 27)) * S, sx: 1, sy: 1, sz: 1, color: j % 3 ? '#d9b07a' : j % 5 ? '#2e7a3a' : '#ff4fa3', spin: 10, floor: Ld(0, 0.04, 0).y, g: G * S }); }
      for (let j = 0; j < 60; j++) { const th = hash(j + 33) * 6.283; sp.push({ t0: T.boom + (j % 12) * 0.02, pos: p, vel: M(Math.cos(th) * (5 + 6 * hash(j)), 4 + 8 * hash(j + 1), Math.sin(th) * (5 + 6 * hash(j))), dur: 1.0, size: 0.012 * S, color: j % 2 ? '#ffd27a' : '#fff2c0', streak: 0.03 }); }
      if (W.shName === 'end') for (let j = 0; j < 14; j++) { const per = 1.8, t0 = t - ((t + hash(j) * per) % per); sm.push({ t0, pos: Ld(CAC.x + (hash(j + 1) - 0.5) * 2.4, 0.2, CAC.z + (hash(j + 2) - 0.5) * 1.6), vel: M(0.1, 0.9, 0), dur: per, size: 0.6 * S, grow: 1.8, alpha: 0.35, color: '#5a5450' }); }
    }
  }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = W.set === 'france' || W.set === 'desert';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  W.camPos = s0.f(u, t).pos;
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const shake = W.shName === 'hit' && t > T.hit ? 0.8 * Math.exp(-(t - T.hit) * 5) : W.shName === 'nevada' && t > T.landD ? 0.6 * Math.exp(-(t - T.landD) * 5) : W.shName === 'boom' ? 1.2 * Math.exp(-(t - T.boom) * 2.5) : W.shName === 'skull' && t > T.boom ? 1.0 : W.shName === 'jet' ? 0.3 * smooth(T.stealth, T.drops, t) : W.shName === 'shaft' ? 0.15 : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  ctx.sky.mesh.position.copy(cam.position);   // the sky sphere (r 1800) centred on the camera: the sets sit up to 3060 units out
  // the pink / cyan rims behind the subject
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.3); W.rimC.intensity = qn('rimc', 1.3); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'void') afx = { focus: 0.45, cx: 0.5, cy: 0.5 };
  if (W.shName === 'lean' && t > T.yank) afx = { focus: 0.6, cx: 0.45, cy: 0.5 };
  if (W.shName === 'shaft') afx = { streak: 0.7, angle: 1.57 };
  if (W.shName === 'sky' && t < T.land) afx = { streak: 0.5, angle: 1.57 };
  if (W.shName === 'knight') afx = { streak: 0.5, angle: 0 };
  if (W.shName === 'hit') { if (imp(T.hit)) afx = { impact: 1, cx: 0.5, cy: 0.45 }; else if (t > T.hit) afx = { streak: 0.7 * Math.exp(-(t - T.hit) * 2.5), angle: 0.5 }; else afx = { focus: 0.45, cx: 0.5, cy: 0.45 }; shock(T.hit + 0.03, W.ribs, 0.05, 0.4); }
  if (W.shName === 'over') afx = { streak: 0.35, angle: 0.9 };
  if (W.shName === 'fly2') afx = { streak: 0.6, angle: 0.4 };
  if (W.shName === 'nevada') { if (imp(T.landD, 1)) afx = { impact: 2, cx: 0.5, cy: 0.55 }; else if (t > T.landD) afx = { focus: 0.4 * Math.exp(-(t - T.landD) * 2), cx: 0.5, cy: 0.55 }; else afx = { streak: 0.5, angle: 1.2 }; }
  if (W.shName === 'angry') afx = { focus: t > T.not ? 0.5 : 0, cx: 0.5, cy: 0.5 };
  if (W.shName === 'tackle') afx = t > T.dive ? { streak: 0.6, angle: 0.2 } : { streak: 0.35, angle: 0.2 };
  if (W.shName === 'jet') afx = { streak: 0.45 * smooth(T.stealth, T.stealth + 0.3, t), angle: 1.2 };
  if (W.shName === 'drop') afx = { streak: 0.6, angle: 1.57 };
  if (W.shName === 'skull') { if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.5, cy: 0.4 }; else if (imp(T.boom + 2 / 60, 2)) afx = { impact: 2, cx: 0.5, cy: 0.4 }; else if (t < T.boom) afx = { focus: 0.55 * smooth(T.directly, T.boom, t), cx: 0.5, cy: 0.4 }; flash = t >= T.boom + 4 / 60 ? 0.5 * Math.exp(-(t - T.boom - 4 / 60) * 8) : 0; }
  if (W.shName === 'boom') { shock(T.boom + 0.12, Ld(CAC.x, 2, CAC.z), 0.08, 0.7); flash = t < T.boom + 0.2 ? 0.4 * (1 - (t - T.boom - 0.12) / 0.08) : 0; afx = { focus: 0.6 * Math.exp(-(t - T.boom) * 1.5), cx: 0.5, cy: 0.5 }; }
  W.boomL.intensity = W.set === 'desert' && t > T.boom ? qn('boomL', 45) * Math.exp(-(t - T.boom) * 1.4) : 0; W.boomL.position.copy(Ld(CAC.x, 3, CAC.z));
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: Math.max(0, flash), flashColor: '#fff2e0', shadowSpan: W.set === 'desert' ? 40 : W.set === 'france' ? 30 : W.set === 'hall' ? 8 : 12, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'blink']);
  const PFS = ['locker-bank-1784b8', 'fairy-tale-castle-wall-c4cd8f', 'castle-round-tower-cde2e6', 'castle-gatehouse-4ed5c6', 'faction-banner-pole-39835b', 'oak-tree-50ee7c', 'broadleaf-oak-997c22',
    'saguaro-cactus-8b588d', 'prickly-pear-cactus-57e065', 'red-scoria-rock-35bb9c', 'medium-rock-e08405', 'military-cargo-truck-652f66'];
  await loadPF(PFS);
  await loadRig([HORSE]);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.girl = mk(AV.girl, false); W.kn = mk(AV.knight, false);
  U.skinGlow = 0.1;
  W.cast = [W.you, W.girl, W.kn];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.gL = W.girl.sx[0] > 0 ? 0 : 1; W.gR = 1 - W.gL; W.gsd = (s) => (s === W.gL ? 1 : -1);
  W.kLeft = W.kn.sx[0] > 0 ? 0 : 1; W.kRight = 1 - W.kLeft; W.ksd = (s) => (s === W.kLeft ? 1 : -1);
  W.headBox = (c) => { const b = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !o.userData.noBox) b.expandByObject(o); }); return b; };
  W.torsoBox = (c) => { const b = new THREE.Box3(); c.torso.children.forEach((o) => { if (o.isMesh && !o.userData.noBox) b.expandByObject(o); }); if (b.isEmpty()) c.torso.traverse((o) => { if (o.isMesh && !o.userData.noBox && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) b.expandByObject(o); }); return b; };
  // your materials cloned, so the boom can soot them
  { const mats = []; W.you.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.color && !o.userData.noAO && o.renderOrder < 2) { o.material = o.material.clone(); mats.push([o.material, o.material.color.clone()]); } });
    const sootC = new THREE.Color('#2a2420'); W.soot = (k) => mats.forEach(([m, c0]) => m.color.copy(c0).lerp(sootC, 0.62 * k)); }
  W.props = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const plane = (k, mat, w, d, x, y, z, rx = -Math.PI / 2) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  const tex = (w, h, draw, rep) => { const t2 = T7.canvasTex(w, h, draw); if (rep) { t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(...rep); } return t2; };
  const grassT = (rep, base = '#56a83c') => tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 3 ? 'rgba(20,60,10,0.18)' : 'rgba(190,230,120,0.18)'; c.fillRect(hash(i) * w, hash(i + 4) * h, 2, 3); } }, rep);
  const sandT = (rep) => tex(512, 512, (c, w, h) => { c.fillStyle = '#d2a670'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(255,235,200,0.10)' : 'rgba(120,70,30,0.10)'; c.fillRect(hash(i) * w, hash(i + 7) * h, 2, 2); } for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(150,100,50,0.12)'; c.lineWidth = 3; c.beginPath(); const y0 = hash(i + 3) * h; c.moveTo(0, y0); for (let x = 0; x <= w; x += 16) c.lineTo(x, y0 + 8 * Math.sin(x * 0.03 + i)); c.stroke(); } }, rep);
  // ---- the HALL: tiled floor, a locker wall at z -2.75, a ceiling with light panels; the Lost & Found bin
  { const k = 'hall'; setG(k);
    const fl = tex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e0d4bc' : '#b8a888'; c.fillRect(i * 64, j * 64, 64, 64); } }, [16, 5]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.25 }), 32, 10, 0, 0, 0);
    const wm = new THREE.MeshStandardMaterial({ color: '#efe3c8', roughness: 0.9 });
    box(k, wm, 32, 3.4, 0.1, 0, 1.7, -3.05); box(k, wm, 32, 3.4, 0.1, 0, 1.7, 5.2); box(k, new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.9 }), 32, 0.1, 10, 0, 3.4, 0);
    box(k, new THREE.MeshStandardMaterial({ color: '#2a5a9a', roughness: 0.6 }), 32, 0.12, 0.04, 0, 2.3, -2.99);   // a school-blue stripe
    for (let i = -9; i <= 9; i++) { if (Math.abs(i) <= 0) continue; pfAt('locker-bank-1784b8', k, i * 1.0, 0, -2.75, { ry: 0 }); }
    pfAt('locker-bank-1784b8', k, 0, 0, -2.75, { ry: 0 });
    const pan = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffe2b8', emissiveIntensity: 0.9 }); for (const x of [-6, -2, 2, 6]) box(k, pan, 1.2, 0.03, 0.6, x, 3.34, -0.6);
    // a poster on the wall: "HAVE YOU SEEN MY HOODIE?"
    const post = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * S, 0.8 * S), new THREE.MeshStandardMaterial({ map: T7.canvasTex(256, 340, (c, w, h) => { c.fillStyle = '#fff6dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8283a'; c.font = '900 38px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('MISSING', w / 2, 52); c.fillStyle = '#ff4fa3'; c.fillRect(70, 80, 116, 150); c.fillStyle = '#fff'; c.fillRect(110, 150, 36, 8); c.fillStyle = '#1b1d22'; c.font = '800 26px ITTInter, Arial'; c.fillText('PINK HOODIE', w / 2, 270); c.fillText('REWARD $5', w / 2, 310); }), roughness: 0.7 }));
    post.position.copy(at(k, -10.4, 1.6, -2.99)); W.sets[k].add(post);
    const bin = LF.lfBin(); bin.position.copy(at(k, BIN.x, 0, BIN.z)); W.sets[k].add(bin); bin.updateMatrixWorld(true); W.mouthW = bin.userData.mouth.getWorldPosition(v3());
    // the swirl in the gap: a dark disc with a purple spiral
    const vt = T7.canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(10,4,20,1)'); g.addColorStop(1, 'rgba(10,4,20,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
      c.strokeStyle = 'rgba(170,90,255,0.75)'; c.lineWidth = 5; for (let a = 0; a < 3; a++) { c.beginPath(); for (let i = 0; i < 120; i++) { const r = i / 120 * 118, th = i * 0.12 + a * 2.09; c.lineTo(128 + Math.cos(th) * r, 128 + Math.sin(th) * r); } c.stroke(); } });
    W.vortex = new THREE.Mesh(new THREE.CircleGeometry(0.26 * S, 32), new THREE.MeshBasicMaterial({ map: vt, transparent: true, depthWrite: false })); W.vortex.rotation.x = -Math.PI / 2; W.vortex.position.copy(W.mouthW).add(M(0, -0.02, 0)); W.sets[k].add(W.vortex);
    spot(k, WK, [2.0, 3.2, 3.2], [0, 0.8, -1.0], qn('hkey', 150), { angle: 0.95 });
    point(k, WF, [-3, 3.0, 1.0], qn('hfill', 4), 9);
    point(k, '#b070ff', [BIN.x - 0.15, 0.85, BIN.z + 0.05], qn('vglow', 1.2), 1.6);
  }
  // ---- the SHAFT: a column of jackets, dark fabric walls; you fall from y SHAFT_TOP to 0
  { const k = 'shaft'; setG(k);
    const ft = tex(256, 512, (c, w, h) => { for (let i = 0; i < 60; i++) { c.fillStyle = LF.JACKET_COLS[i % 10]; c.globalAlpha = 0.85; c.fillRect(hash(i) * w - 30, hash(i + 3) * h - 30, 60 + 60 * hash(i + 4), 40 + 50 * hash(i + 5)); } c.globalAlpha = 0.55; c.fillStyle = '#101018'; c.fillRect(0, 0, w, h); }, [4, 12]);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.2 * S, 3.2 * S, 80 * S, 40, 1, true), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.95, side: THREE.BackSide })); wall.position.copy(at(k, 0, 30, 0)); W.sets[k].add(wall);
    W.jackets = [];
    for (let i = 0; i < 40; i++) { const inPath = i % 2 === 0; const a = hash(i + 11) * 6.283, r = inPath ? 0.15 + 0.3 * hash(i + 12) : 0.9 + 1.6 * hash(i + 13), y = 2 + (SHAFT_TOP - 4) * (i + hash(i)) / 40;
      const j = LF.jacket(LF.JACKET_COLS[i % 10], i); j.scale.multiplyScalar(1.4); j.position.copy(at(k, Math.cos(a) * r, y, Math.sin(a) * r)); j.userData = { home: j.position.clone(), rot: new THREE.Euler((hash(i + 14) - 0.5) * 1.6, a, (hash(i + 15) - 0.5) * 1.6), inPath, ph: i };
      W.sets[k].add(j); W.jackets.push(j); }
    W.shaftLight = new THREE.PointLight('#ffb070', 0, 12 * S, 1.6); scene.add(W.shaftLight); W.lightsBy[k].push([W.shaftLight, qn('shl', 22)]);
    point(k, WF, [0, 30, 0], 0, 1); // placeholder (kept dark)
    const top = new THREE.PointLight(WF, 0, 14 * S, 1.6); scene.add(top); W.lightsBy[k].push([top, qn('shf2', 6)]); W.shaftTop = top;
  }
  W.youShaft = (t) => { const u = clamp((t - T.inShaft) / (T.outSky - T.inShaft)); return Ls(0.05 * Math.sin(t * 2), lerp(SHAFT_TOP, 1, u), 0.05 * Math.cos(t * 2)); };
  W.hitTime = (yW) => { const y = yW / S; const u = (SHAFT_TOP - y) / (SHAFT_TOP - 1); return T.inShaft + u * (T.outSky - T.inShaft); };
  // ---- FRANCE: a field before a castle wall, round towers, the gatehouse, banners, oaks
  { const k = 'france'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([60, 60], '#5cae3e'), roughness: 0.9 }), 300, 300, 0, 0, 0);
    plane(k, new THREE.MeshStandardMaterial({ color: '#b89a6a', roughness: 0.95 }), 120, 2.6, 0, 0.005, 3.1);   // the lists' dirt track
    for (let i = -5; i <= 5; i++) { if (i === 0) { pfAt('castle-gatehouse-4ed5c6', k, 0, 0, WALLZ - 0.5); continue; } pfAt('fairy-tale-castle-wall-c4cd8f', k, i * 4, 0, WALLZ + 0.5); }
    for (const x of [-22, -10, 10, 22]) pfAt('castle-round-tower-cde2e6', k, x, 0, WALLZ);
    for (const x of [-14, -7, 7, 14]) pfAt('faction-banner-pole-39835b', k, x, 0, WALLZ + 2.6);
    for (const [x, z] of [[-30, 6], [28, 8], [-34, -2], [33, -4], [-18, 26], [16, 30]]) pfAt('broadleaf-oak-997c22', k, x, 0, z);
    // the tilt barrier (a low wooden fence along the lists)
    const wd = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.8 }); box(k, wd, 60, 0.12, 0.12, 0, 1.0, 4.6); for (let x = -30; x <= 30; x += 3) box(k, wd, 0.12, 1.0, 0.12, x, 0.5, 4.6);
    spot(k, WK, [10, 14, 12], [0, 1, 1], qn('fkey', 170), { angle: 0.8, dist: 50 });
  }
  W.horse = prop(pfAnim(HORSE, 'Run', { s: HSC, speed: qn('gal', 1.25) })); W.gallop = 7.5;
  W.helm = prop(T7.knightHelm()); W.cuir = prop(LF.breastplate()); W.lance = prop(LF.lance(LANCE));
  { const k = W.kn; rs(k); k.root.scale.setScalar(LSC); k.root.updateMatrixWorld(true); const hb = W.headBox(k), sz = hb.getSize(v3()); W.helmSc = Math.max(sz.x / (0.44 * S), sz.z / (0.46 * S), sz.y / (0.5 * S)) * 1.08;
    const tb = W.torsoBox(k), ts = tb.getSize(v3()); W.cuirSc = [ts.x / (0.52 * S) * 1.06, ts.y / (0.58 * S) * 0.92, ts.z / (0.36 * S) * 1.12]; }
  W.ribs = Lf(PF0.x, 1.15, PF0.z);
  // the knight's line: aimed so the lance tip (LANCE m from the hand) reaches your ribs at T.hit
  const KZ = PF0.z + qn('klane', 1.25), KSP = 9.5;
  W.kx0 = 0; W.knightP = (t) => Lf(W.kx0 + KSP * (t - T.hit), 0, KZ);
  W.saddleW = () => { W.horse.updateMatrixWorld(true); return W.horse.localToWorld(v3(0, qn('sdy', 1.25), qn('sdz', -0.1))); };
  { // solve kx0: pose at T.hit with kx0 = 0, measure the hand's offset from the knight's origin, then shift
    W.kx0 = 0; horsePose(T.hit); const sad = W.saddleW(); const k = W.kn; stand(k, sad, Math.PI / 2); k.root.updateMatrixWorld(true); const hp = k.hips.getWorldPosition(v3()); k.root.position.add(sad.clone().add(M(0, 0.08, 0)).sub(hp)); k.torso.rotation.x = 0.18; k.root.updateMatrixWorld(true);
    reach(k, W.kRight, L2W(k, 0.22 * W.ksd(W.kRight), 1.15, 0.32), v3(0.5 * W.ksd(W.kRight), -1, -0.2));
    const hand = handOf(k, W.kRight), o = hand.clone().sub(W.knightP(T.hit)), dy = W.ribs.y - hand.y, dz = W.ribs.z - hand.z, Lw = LANCE * S;
    const dx = Math.sqrt(Math.max(1e-6, Lw * Lw - dy * dy - dz * dz)); W.kx0 = (W.ribs.x - dx - o.x) / S - Lf(0, 0, 0).x / S + ORG.france[0];
    W.kx0 = (W.ribs.x - dx - o.x - Lf(0, 0, 0).x) / S;
    const hand2 = hand.clone().add(v3(W.kx0 * S, 0, 0)); W.lanceDirHit = W.ribs.clone().sub(hand2).normalize().add(v3(0.25, 0, 0)).normalize(); }
  // your path in France: out of the sky (a hole in the clouds above), the faceplant, the launch over the wall
  const FALL0 = Lf(PF0.x - 3, 34, PF0.z - 5);
  const LV = M(-1.0, 14.5, -9.6), LG = G * 1.3;
  W.youFr = (t) => { if (t < T.land) { const u = clamp((t - T.outSky) / (T.land - T.outSky)); const p = lp3(FALL0, Lf(PF0.x, 0.45, PF0.z), u * u * 0.6 + u * 0.4); return p; }
    if (t < T.hit) return Lf(PF0.x, 0.45, PF0.z);
    if (t >= T.castle - 0.1) { const a = t - T.castle; return Lf(-3 - 1.5 * a, 34 + 1.2 * Math.sin(a * 2), -40 - 15 * a); }
    const a = t - T.hit; return W.ribs.clone().add(LV.clone().multiplyScalar(a)).add(M(0, -0.5 * LG * a * a, 0)); };
  W.cloudHole = prop(new THREE.Mesh(new THREE.RingGeometry(1.6 * S, 4.5 * S, 32), new THREE.MeshBasicMaterial({ color: '#f4efe6', transparent: true, opacity: 0.95, side: THREE.DoubleSide }))); W.cloudHole.rotation.x = Math.PI / 2;
  // ---- the DESERT: sand to the horizon, red mesas, cacti, the range: rings, a sign, a wrecked truck
  { const k = 'desert'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: sandT([30, 30]), roughness: 0.95 }), 600, 600, 0, 0, 0);
    for (const [x, z, s, r] of [[-90, -160, 70, 0.3], [60, -190, 90, 1.2], [180, -120, 60, 2.1], [-200, -80, 80, 0.8], [-40, 160, 70, 2.6], [150, 120, 60, 1.9]]) pfAt('red-scoria-rock-35bb9c', k, x, -s * 0.05, z, { s, ry: r });
    for (let i = 0; i < 16; i++) { const a = hash(i + 41) * 6.283, r = 16 + 40 * hash(i + 42); pfAt(i % 3 ? 'saguaro-cactus-8b588d' : 'prickly-pear-cactus-57e065', k, Math.cos(a) * r, 0, Math.sin(a) * r, { ry: a, s: 0.7 + 0.5 * hash(i + 43) }); }
    for (let i = 0; i < 12; i++) { const a = hash(i + 61) * 6.283, r = 6 + 30 * hash(i + 62); pfAt('medium-rock-e08405', k, Math.cos(a) * r, 0, Math.sin(a) * r, { ry: a, s: 0.6 + hash(i + 63) }); }
    for (const [r, col] of [[2.4, '#d8283a'], [5, '#f2ead8'], [8, '#d8283a'], [11.5, '#f2ead8']]) { const ring = new THREE.Mesh(new THREE.RingGeometry((r - 0.3) * S, r * S, 64), new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 })); ring.rotation.x = -Math.PI / 2; ring.position.copy(at(k, CAC.x, 0.008, CAC.z)); ring.receiveShadow = true; W.sets[k].add(ring); }
    const rs2 = LF.sign([['DANGER', '#d8283a', 72], ['LIVE BOMBING RANGE', '#1b1d22', 44], ['U.S. AIR FORCE · NEVADA', '#1b1d22', 30]], { w: 2.0, h: 1.2, post: 1.1 });
    rs2.position.copy(at(k, CAC.x - 4.6, 0, CAC.z + 2.2)); rs2.rotation.y = 0.5; W.sets[k].add(rs2);
    const tr = pfAt('military-cargo-truck-652f66', k, CAC.x - 9, 0, CAC.z - 6, { ry: 0.7 }); tr.rotation.z = 0.25;
    spot(k, WK, [-8, 16, 10], [CAC.x, 0.5, CAC.z], qn('dkey', 120), { angle: 0.75, dist: 50 });
  }
  W.cactus = prop(T7.cactus(CAC_H)); W.cactus.position.copy(Ld(CAC.x, 0, CAC.z)); W.cactus.rotation.y = qn('cry', 0.5);
  W.chood = prop(LF.cactusHoodie(CAC_H)); W.chood.position.copy(W.cactus.position); W.chood.rotation.y = W.cactus.rotation.y;
  W.stump = prop(new THREE.Mesh(new THREE.CylinderGeometry(0.3 * S, 0.38 * S, 0.5 * S, 16), new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 0.9 }))); W.stump.position.copy(Ld(CAC.x - 0.6, 0.25, CAC.z - 0.5));
  W.crater = prop(new THREE.Group()); { const cr = new THREE.Mesh(new THREE.CircleGeometry(2.3 * S, 40), new THREE.MeshStandardMaterial({ color: '#5a4634', roughness: 1 })); cr.rotation.x = -Math.PI / 2; cr.position.y = 0.012 * S; W.crater.add(cr);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.4 * S, 0.3 * S, 8, 40), new THREE.MeshStandardMaterial({ color: '#b08a5a', roughness: 1 })); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.45; W.crater.add(rim); W.crater.position.copy(Ld(CAC.x, 0, CAC.z)); }
  W.heldHood = prop(LF.hoodie());
  W.cactus.userData.setClap(0); for (const a of W.cactus.userData.arms) { a.rotation.set(0, 0, 0); a.userData.fore.rotation.set(0, 0, 0); }
  // the hug: in front of the cactus (toward the camera side), facing it
  { const dir = v3(0.55, 0, 0.84).normalize(); const r = qn('hugd', 0.78); W.hugP = Ld(CAC.x + dir.x * r, 0, CAC.z + dir.z * r); W.hugYaw = Math.atan2(-dir.x, -dir.z); }
  W.headTgt = Ld(0, 0, 0); { const c = W.you; stand(c, W.hugP, W.hugYaw); c.torso.rotation.x = 0.18; c.root.updateMatrixWorld(true); const hb = W.headBox(c); W.headTgt = v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2); }
  // your path in the desert
  const RUN0 = Ld(DA.x, 0, DA.z);
  W.youDes = (t) => {
    if (t < T.landD) { const u = clamp((t - (T.nevada - 0.15)) / (T.landD - T.nevada + 0.15)); const p = lp3(Ld(DA.x + 5, 9, DA.z + 2), Ld(DA.x, 0.6, DA.z), u); return { mode: 'fly', p, rx: Math.PI * (0.5 + 2.5 * u) }; }
    if (t < T.pop) return { mode: 'stuck' };
    if (t < T.run) return { mode: 'angry' };
    if (t < T.dive) { const u = clamp((t - T.run) / (T.dive - T.run)); const goal = lp3(RUN0, W.hugP, 0.72); return { mode: 'run', p: lp3(RUN0, goal, u), yaw: yawTo(RUN0, W.hugP) }; }
    if (t < T.hug) { const u = clamp((t - T.dive) / (T.hug - T.dive)); const a = lp3(RUN0, W.hugP, 0.72); return { mode: 'dive', p: lp3(a, W.hugP, u).add(M(0, 0.25 * Math.sin(u * Math.PI), 0)), yaw: W.hugYaw, u: Math.sin(u * Math.PI) }; }
    if (t < T.boom) return { mode: 'hug' };
    return { mode: 'end' };
  };
  // the jet: low and fast over the range toward -z (nose at -z); the bomb leaves the bay at T.drop and lands on your head at T.boom
  const JH = qn('jh', 12), JV = 85;
  W.jetP = (t) => Ld(CAC.x + 1.2, JH, CAC.z + 22 - JV * (t - T.drop));
  const B0 = () => W.jetP(T.drop).add(M(0, -1.4, 0));
  W.bombP = (t) => { if (t < T.drop) return W.jetP(t).add(M(0, -1.4, 0)); const D = T.boom - T.drop, a = Math.min(t, T.boom) - T.drop, p0 = B0(), p1 = W.headTgt.clone().add(M(0, 0.25, 0));
    const g = G * 1.8 * S, v0 = p1.clone().sub(p0).divideScalar(D).add(v3(0, 0.5 * g * D, 0)); return p0.clone().addScaledVector(v0, a).add(v3(0, -0.5 * g * a * a, 0)); };
  W.bombV = (t) => { const a = W.bombP(Math.max(t, T.drop + 0.01)), b = W.bombP(Math.max(t, T.drop + 0.01) - 1 / 120); const v = a.sub(b); return v.lengthSq() > 1e-8 ? v : v3(0, 0, -1); };
  W.jet = prop(LF.stealth()); W.bombM = prop(LF.bomb());
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 60 * S, 1.6); scene.add(W.boomL);
  // ---- the villagers
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  [W.rosie, W.reneigh, W.buck, W.sterling] = W.vill;
  // ---- effects
  W.sparks = TB.sparks(scene, 300); W.dust = TB.dustSprites(scene, 140); W.debris = TB.debris(scene, 400);
  W.fire = B.fireSprites(scene, 420); W.smoke = B.smokeSprites(scene, 200);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  W.sandC = 0; W.camPos = v3();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep858 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn(`knight x0 ${W.kx0.toFixed(2)} helm ${W.helmSc.toFixed(2)} cuir ${W.cuirSc.map((x) => x.toFixed(2))}`);
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
