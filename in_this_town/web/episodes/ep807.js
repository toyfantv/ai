// ep807 UNH-018 "How to Boil an Egg" (crash-sandbox stories/scripts/UNH-018_how_to_boil_an_egg.md; 112 words shouted, ~34 s,
// the free-form UNH spec of 2026-12-01: no music, Brady J as a furious TV chef). A cheerful, useless cook in a striped apron
// (you) is shouted through six numbered steps: the pot under the tap; the egg lowered into a bath, then held up in the sea; a
// walnut off the head; the hob, and a red dragon squeezed into the kitchen breathing on the pot (the ceiling scorched); the
// back door swinging; the egg slips, cracks on the pot rim; a tiny egg general (bicorne, handlebar moustache, sash) climbs out
// and plants his flag in the butter; the worktop battle at macro scale (you, shrunk, on the toaster ramparts with a spatula;
// toast soldiers launched from the slots; the bacon turns its coat and marches; the sausages charge from behind; peas, flour
// smoke, one impact frame as the line breaks); the tea towel; you in a tiny bicorne saluting the general on his toaster throne;
// the bathroom, the general in a rubber ring tapping his foot; you carry the pot to the hob and the dragon lights it.
// Each picture is cut on its word (tools/ep807/narr.py's narration). The numbered step cards and the title card are DOM
// overlays inside the 9:16 safe zone (clear of the app's top bar, right rail and caption band).
// Models: Polyfork (kitchen parts, hob, bath, the rigged red fire dragon and herring gulls, bacon), CC BY; props in engine/egg807.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as SC from '../engine/school771.js';
import * as PH from '../engine/photo776.js';
import * as E from '../engine/egg807.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep807';
const qn = (k, d) => +(Q.get(k) ?? d);
const qs = (k, d) => (Q.get(k) ? '#' + Q.get(k) : d);
const QS = 0.93;
const AV = { lead: Q.get('av') || 'farm_trend_soft_boy' };
const LSC = qn('lsc', 1.14);    // the lead's size in the normal-scale shots (a Roblox avatar is 1.53 m: scaled to ~1.75 m)
const TINY = qn('tiny', 0.1);     // the lead shrunk for the worktop battle
const WT = 0.89;                  // the worktop's top (m)

// ---- light per set
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.1, contrast: 1.05, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const KITE = { ...BASE, ...P({ hemiSky: '#f4f6f2', hemiGround: '#6a6458', sunColor: '#fff4e4' }), sunDir: v3(-0.35, 0.75, -0.55), sunI: qn('ksun', 1.2), hemiI: qn('khem', 0.62), amb: 0.06, envI: 0.45, bounce: 0.35, exposure: qn('kx', 0.95) };
const BATHE = { ...BASE, ...P({ hemiSky: '#eefcff', hemiGround: '#5a8a8a', sunColor: '#fff4e4' }), sunDir: v3(0.3, 0.8, -0.5), sunI: qn('bsun', 1.0), hemiI: qn('bhem', 0.65), amb: 0.06, envI: 0.45, bounce: 0.4, exposure: qn('bx', 0.95) };
const SEAE = { ...BASE, ...P({ sunColor: '#fff1dc', hemiSky: '#cfe2ff', hemiGround: '#3a6a7a', haze: '#bcd6ee' }), sunDir: v3(0.45, 0.62, 0.65), sunI: qn('ssun', 2.8), hemiI: qn('shem', 0.55), amb: 0.04, envI: 0.5, bounce: 0.3, exposure: qn('sx', 0.95), fogNear: 300 * S, fogFar: 2400 * S };
const ENVS = { kit: KITE, bath: BATHE, sea: SEAE };
const KEYS = { kit: qn('kkey', 0.14), bath: qn('bkey', 0.14), sea: qn('skey', 0.17) };   // darker than 0.2 after the brightness pass (L* 62 -> about 52, the clipped whites back under 5%)
const SHOTX = { hook: 0.52, tap: 0.84, bath: 0.76, walnut: 0.52, hob: 0.62, egg: 0.66, slip: 0.55, general: 0.38, battle: 0.52, hold: 0.82, surrender: 0.9, bathEnd: 0.41 };   // per-shot exposure from the brightness pass (L* about 56, clipped whites under 5%)
const RIM = { warm: ['#ffd7a8', 1.0], cool: ['#cfe0ff', 1.0] };

// ---- the sets (metres); only the shot's set is shown
const ORG = { kit: [0, 0], bath: [60, 0], sea: [600, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lk = (x, y, z) => L('kit', x, y, z), Lb = (x, y, z) => L('bath', x, y, z), Ls = (x, y, z) => L('sea', x, y, z);

// ---- the kitchen layout (m)
const POT = v3(0.3, 0, -1.66);       // the pot on the hob's left burner (y from the hob top)
const HOBX = 0.45, BUTX = 1.16, TOASTX = 1.72, BZ = -1.68;
const ISL = v3(-0.75, 0, 0.25);

// ---- helpers (ep776's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  const all = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
  const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && o.visible && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) tb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, h: all.max.y, head: hb, neckY: c.neck.getWorldPosition(v3()).y, torso: tb };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
function walkPose(c, ph, a = 1) {
  c.legs[0].rotation.x = 0.5 * a * Math.sin(ph); c.legs[1].rotation.x = -0.5 * a * Math.sin(ph);
  c.knee[0].rotation.x = 0.55 * a * Math.max(0, Math.sin(ph - 1.3)); c.knee[1].rotation.x = 0.55 * a * Math.max(0, -Math.sin(ph - 1.3));
  c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set((i ? 1 : -1) * 0.42 * a * Math.sin(ph), 0, (i ? -1 : 1) * 0.06 * W.sx); });
  c.elbow.forEach((e) => e.rotation.set(-0.25 * a - 0.1, 0, 0));
  c.hips.position.y = c.hipY + 0.05 * a * Math.abs(Math.cos(ph));
}
function stand(c, p, yaw = 0, sc = c === W.lead ? LSC : 1) { c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function attachAt(c, bone, obj, worldP, worldQ = null) { c.root.updateMatrixWorld(true); bone.updateMatrixWorld(true); const lp = bone.worldToLocal(worldP.clone()); bone.add(obj); obj.position.copy(lp); if (worldQ) obj.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQ)); obj.scale.divideScalar(bone.getWorldScale(v3()).x); return obj; }
const SD = (c, s) => (s === W.leftSide ? 1 : -1);   // +1 for the character's left hand side

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { bath: inLine(2, 'bath'), sea: inLine(2, 'sea'), pot2: inLine(2, 'pot'), walnut: inLine(2, 'walnut'), heat: inLine(3, 'heat'), heat2: inLine(3, 'heat', 2), dragon: inLine(3, 'dragon'),
    in4: inLine(4, 'in'), gently: inLine(6, 'gently'), cracked: inLine(7, 'cracked'), tiny: inLine(8, 'tiny'), general: inLine(8, 'general'), climbing: inLine(8, 'climbing'), war: inLine(8, 'war'),
    breakfast: inLine(8, 'breakfast'), spatula: inLine(10, 'spatula'), toaster: inLine(10, 'toaster'), bacon: inLine(11, 'bacon'), switched: inLine(11, 'switched'),
    sausages: inLine(12, 'sausages'), hard: inLine(12, 'hard'), behind: inLine(12, 'behind'), lineW: inLine(13, 'line'), surrender: inLine(14, 'surrender'), you14: inLine(14, 'you'),
    egg14: inLine(14, 'egg'), bath15: inLine(15, 'bath'), boil: inLine(15, 'boil'), water: inLine(15, 'water') });
  T.steps = [T.l1, T.l3, T.l6, T.l10, T.l14, T.l15];
  T.hit = T.cracked + 0.02;                       // the egg hits the pot rim
  T.slip = T.gently + 0.12;                       // it leaves the fingers
  T.crash = T.lineW + 0.05;                       // the sausages break the line
  T.flag = T.war + 0.05;                          // the flag goes into the butter
  T.title2 = T.water + 0.25;
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const k = Lk, b = Lb, s = Ls;
  add('hook', () => 0, 'kit', (u) => ({ pos: k(qn('hkx', -0.68), qn('hky', 1.62), qn('hkz', 1.85) - 0.2 * u), look: k(-0.74, 1.2, -0.45), fov: qn('hfov', 56) }), poseHook);
  add('tap', () => T.l1 - 0.04, 'kit', (u) => ({ pos: CL(W.lead, qn('tcx', 1.3) - 0.05 * u, qn('tcy', 1.6), qn('tcz', 2.1) - 0.1 * u), look: CL(W.lead, 0.05, 1.05, 0.45), fov: qn('tfov', 62) }), poseTap);
  add('bath', () => T.bath - 0.05, 'bath', (u) => ({ pos: CL(W.lead, qn('bcx', 1.1) - 0.05 * u, qn('bcy', 1.6), qn('bcz', 2.0) - 0.08 * u), look: CL(W.lead, 0.1, 0.95, 0.45), fov: qn('bfov', 64) }), poseBath);
  add('sea', () => T.sea - 0.05, 'sea', (u) => ({ pos: s(-0.2, 1.0 + 0.05 * u, 2.5 - 0.2 * u), look: s(-0.1, 0.75, 0), fov: 58 }), poseSea);
  add('walnut', () => T.pot2 - 0.05, 'kit', (u, t) => { const z = smooth(T.walnut - 0.22, T.walnut - 0.04, t), hd = W.leadHead || k(-0.75, 1.6, -0.45);
    return { pos: lp3(k(-0.65, 1.42, 1.75), hd.clone().add(M(0.05, -0.02, 0.85)), easeOut(z)), look: lp3(k(-0.72, 1.12, -0.4), hd.clone().add(M(0, -0.12, 0)), z), fov: lerp(58, 46, z) }; }, poseWalnut);
  add('hob', () => T.l3 - 0.04, 'kit', (u) => ({ pos: k(POT.x + 0.32 - 0.05 * u, WT + 0.62, POT.z + 0.62 - 0.08 * u), look: k(POT.x + 0.04, WT + 0.16, POT.z), fov: 50 }), poseHob);
  add('dragon', () => T.dragon - 0.05, 'kit', (u) => ({ pos: k(qn('dkx', -2.3) + 0.15 * u, qn('dky', 1.25), qn('dkz', 1.95)), look: k(qn('dlx', 0.35), qn('dly', 1.45), qn('dlz', -1.1)), fov: qn('dfov', 70) }), poseDragon);
  add('door', () => T.l4 - 0.04, 'kit', (u) => ({ pos: k(qn('ocx', -2.3) + 0.1 * u, qn('ocy', 1.5), qn('ocz', 2.0)), look: k(qn('olx', 1.6), 1.35, qn('olz', -0.5)), fov: qn('ofov', 68) }), poseDoor);
  add('egg', () => T.l6 - 0.04, 'kit', (u) => ({ pos: k(qn('ecx', 2.05) - 0.08 * u, qn('ecy', 1.38), qn('ecz', -0.95)), look: k(POT.x - 0.3, 1.18, POT.z + 0.4), fov: qn('efov', 70) }), poseEgg);
  add('slip', () => T.gently + 0.24, 'kit', (u) => ({ pos: k(POT.x + qn('slx', 0.26), WT + qn('sly', 0.6), POT.z + qn('slz', 1.0)), look: k(POT.x + 0.3, WT + 0.12, POT.z + 0.02), fov: qn('slf', 56) }), poseSlip);
  add('general', () => T.l8 - 0.04, 'kit', (u, t) => { const g = W.genW || W.eggRest, q = smooth(T.climbing + 0.3, T.war - 0.15, t);
    const lk = lp3(W.eggRest.clone().add(M(0, 0.035, 0)), g.clone().add(M(0, 0.035, 0)), q);
    return { pos: lk.clone().add(M(0.03 + 0.05 * q, 0.035 + 0.01 * u, 0.24 - 0.02 * u)), look: lk, fov: 42 }; }, poseGeneral);
  add('clap', () => T.l9 - 0.04, 'kit', (u) => ({ pos: CL(W.lead, -0.8, 1.55, 2.0), look: CL(W.lead, 0, 1.1, 0.2), fov: 60 }), poseClap);
  add('battle', () => T.l10 - 0.04, 'kit', (u, t) => { const a = easeInOut(u), pa = k(qn('bx0', 0.62), WT + qn('by0', 0.11), qn('bz0', -1.12)), pb = k(qn('bx1', 1.32), WT + qn('by1', 0.09), qn('bz1', -1.2));
    const la = k(1.25, WT + 0.08, BZ - 0.04), lb = k(TOASTX - 0.05, WT + 0.15, BZ - 0.02);
    return { pos: lp3(pa, pb, a).add(M(0, 0.02 * Math.sin(u * 3.1), 0)), look: lp3(la, lb, a), fov: lerp(qn('bf0', 56), qn('bf1', 50), a) }; }, poseBattle);
  add('hold', () => T.l13 - 0.04, 'kit', (u) => ({ pos: k(TOASTX + qn('hox', -0.55) - 0.03 * u, WT + qn('hoy', 0.07), BZ + qn('hoz', 0.42) - 0.02 * u), look: k(TOASTX - 0.1, WT + 0.3, BZ), fov: qn('hof', 52) }), poseHold);
  add('surrender', () => T.l14 - 0.04, 'kit', (u) => ({ pos: k(TOASTX - 0.3 + 0.03 * u, WT + 0.26, BZ + 0.36), look: k(TOASTX - 0.08, WT + 0.27, BZ), fov: 50 }), poseSurrender);
  add('throne', () => T.you14 - 0.04, 'kit', (u) => ({ pos: k(TOASTX + qn('thx', 0.06) + 0.02 * u, WT + qn('thy', 0.24), BZ + qn('thz', 0.6) - 0.03 * u), look: k(TOASTX + 0.07, WT + 0.15, BZ + 0.08), fov: qn('thf', 56) }), poseThrone);
  add('bathEnd', () => T.l15 - 0.04, 'bath', (u) => { const r = W.rimP; return { pos: r.clone().add(M(0.1 - 0.02 * u, 0.06, 0.32 - 0.03 * u)), look: r.clone().add(M(0, 0.04, -0.02)), fov: 46 }; }, poseBathEnd);
  add('boil', () => T.boil - 0.05, 'kit', (u) => ({ pos: k(qn('ocx2', -1.5) + 0.15 * u, 1.5, qn('ocz2', 0.55) - 0.1 * u), look: k(0.55, 1.2, -0.75), fov: qn('ofov2', 66) }), poseBoil);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses, one per picture
// the pot in both hands in front of the chest (local x, y, z of the pot base), its handles reached
function holdPot(c, y = 0.92, z = 0.34, level = 0, t = 0) {
  const pot = W.pot; pot.visible = true; const p = L2W(c, 0, y, z); pot.position.copy(p); pot.rotation.set(0, c.root.rotation.y, 0); pot.water(level, 0, t);
  pot.updateMatrixWorld(true); const hr = (E_POT.r + 0.028) * S, hy = E_POT.h * 0.82 * S;
  const hL = pot.localToWorld(v3(hr, hy, 0)), hR = pot.localToWorld(v3(-hr, hy, 0));
  const left = W.leftSide, right = W.rightSide, lw = L2W(c, 1, 0, 0).sub(c.root.position).x;   // which pot side is the character's left
  const [pl, pr] = lw * (hL.x - hR.x) >= 0 ? [hL, hR] : [hR, hL];
  reach(c, left, pl, v3(0.5 * SD(c, left), -1, 0), 1); reach(c, right, pr, v3(0.5 * SD(c, right), -1, 0), 1);
}
const E_POT = { r: qn('potr', 0.15), h: qn('poth', 0.16) };
function kitExtras(t) { W.dragon.root.visible = false; }
function poseHook(t, u) {
  const c = W.lead; stand(c, k0(ISL.x, 0, ISL.z - 0.72), 0); c.torso.rotation.y = 0.08 * Math.sin(t * 2.2); c.neck.rotation.x = -0.05;
  holdPot(c, qn('hpy', 0.74), qn('hpz', 0.36), 0, t); face(c, 'happy', t, 0.4);
  W.egg.visible = true; W.egg.position.copy(k0(ISL.x + 0.38, 0.9, ISL.z - 0.1)); W.egg.rotation.set(0, 0, 0);
}
const k0 = (x, y, z) => Lk(x, y, z);
const CL = (c, x, y, z) => { c.root.updateMatrixWorld(true); const r = c.root.rotation.y, o = c.root.position; return v3(o.x + (x * Math.cos(r) + z * Math.sin(r)) * S, o.y + y * S, o.z + (-x * Math.sin(r) + z * Math.cos(r)) * S); };
function poseTap(t, u) {
  const c = W.lead; stand(c, k0(-0.62, 0, -1.5), -Math.PI / 2 + qn('tly', 0.15)); c.torso.rotation.x = 0.1;
  holdPot(c, 0.74, 0.38, 0, t); W.pot.water(clamp((t - T.l1 - 0.2) / 1.6) * 0.75, 0, t);
  W.stream.visible = true; W.stream.position.copy(W.tapP); W.stream.set(1, t); face(c, 'grin', t, 0.2);
}
function poseBath(t, u) {
  const c = W.lead; stand(c, Lb(qn('blx', 1.2), 0, qn('blz', -0.9)), -Math.PI / 2 + qn('bly', 0.15)); c.torso.rotation.x = 0.45; c.neck.rotation.x = -0.1;
  const k = smooth(T.bath, T.sea - 0.1, t), hp = lp3(L2W(c, -0.1, 1.05, 0.45), Lb(0.55, W.bathWaterY + 0.1, -1.05), k);
  reach(c, W.rightSide, hp, v3(-0.4, -1, 0.3), 1); W.egg.visible = true; W.egg.position.copy(handOf(c, W.rightSide)).add(M(0, -0.035, 0)); face(c, 'happy', t, 0.3);
}
function poseSea(t, u) {
  const c = W.lead; const bob = 0.03 * Math.sin(t * 1.6); stand(c, Ls(0, -0.95 + bob, 0), 0.15);
  const up = L2W(c, qn('sux', -0.6) * W.sx, qn('suy', 1.75), qn('suz', 0.0)); reach(c, W.rightSide, up, v3(-1, 0, 0.3), 1); W.egg.visible = true; W.egg.position.copy(handOf(c, W.rightSide)).add(M(0, 0.01, 0));
  reach(c, W.leftSide, L2W(c, 0.35 * W.sx, 1.1, 0.25), v3(0.4, -1, 0), 1); face(c, 'happy', t, 0.6); c.neck.rotation.x = -0.15;
  W.gulls.forEach((g, i) => { g.root.visible = true; const a = t * 0.6 + i * 2.2; g.root.position.copy(Ls(-2 + 3.5 * Math.cos(a) + i * 1.5, 3.2 + 0.4 * Math.sin(a * 1.7) + i * 0.6, -3 + 1.5 * Math.sin(a))); g.root.rotation.set(0, -a + Math.PI / 2, 0.3); g.play('Fly', t + i * 0.3); });
}
function poseWalnut(t, u) {
  const c = W.lead; stand(c, k0(ISL.x, 0, ISL.z - 0.72), 0); holdPot(c, qn('hpy', 0.74), qn('hpz', 0.36), 0.75, t);
  const hit = T.walnut + 0.06, hb = t - hit; c.root.updateMatrixWorld(true); const top = c.head.localToWorld(v3(0, 0, 0)); W.leadHead = top.clone();
  const m = W.m.get(c), headTop = L2W(c, 0, m.head.max.y / S + 0.02, 0);
  c.neck.rotation.x = hb > 0 ? 0.25 * Math.exp(-hb * 6) * Math.sin(hb * 30) : 0; c.neck.rotation.z = hb > 0 ? 0.12 * Math.exp(-hb * 5) * Math.sin(hb * 24) : 0;
  face(c, hb > 0 && hb < 0.5 ? 'surprised' : 'happy', t, 0.3, { noBlink: true });
  W.nut.visible = true; const g = 9.8 * S;
  if (hb < 0) { const fall = hit - t; W.nut.position.copy(headTop).add(v3(0, 0.5 * g * fall * fall, 0)); }
  else { W.nut.position.copy(headTop).add(v3(0.6 * S * hb, 2.2 * S * hb - 0.5 * g * hb * hb, 0.3 * S * hb)); }
  W.nut.rotation.set(t * 7, t * 5, 0);
  W.egg.visible = true; W.egg.position.copy(k0(ISL.x + 0.38, 0.9, ISL.z - 0.1));
}
function potOnHob(t, level = 0.75, boil = 0) { const p = W.pot; p.visible = true; p.position.copy(W.potP); p.rotation.set(0, 0, 0); p.water(level, boil, t); }
function poseHob(t, u) {
  potOnHob(t); W.ringGlow.visible = true; W.ringGlow.material.color.setRGB(0.6, 0.12, 0.02).multiplyScalar(0.5 + 2.0 * smooth(T.heat, T.heat + 0.3, t) + 1.2 * smooth(T.heat2, T.heat2 + 0.2, t));
  W.knob.rotation.z = -1.4 * smooth(T.l3 + 0.1, T.heat, t);
}
function dragonAt(clip, t) { const d = W.dragon; d.root.visible = true; d.root.position.copy(W.dragonP); d.root.rotation.set(0, W.dragonYaw, 0); d.play(clip, t); return d; }
function dragonSquash(d, k = 1) { const B = d.B; if (B.Neck) B.Neck.rotation.x += 0.35 * k; if (B.Neck1) B.Neck1.rotation.x += 0.5 * k; if (B.Head) B.Head.rotation.x += -0.2 * k;
  for (const [n, s] of [['LeftWing', 1], ['RightWing', -1]]) if (B[n]) { B[n].rotation.z += -0.7 * s * k; B[n].rotation.x += 0.6 * k; } }
function poseDragon(t, u) {
  potOnHob(t, 0.75, smooth(T.dragon + 0.3, T.dragon + 1.0, t)); W.ringGlow.visible = true; W.ringGlow.material.color.setRGB(1.6, 0.35, 0.05);
  const d = dragonAt('FireBreath', t - T.dragon + qn('fbo', 0.2)); dragonSquash(d);
  const c = W.lead; stand(c, k0(ISL.x + 0.2, 0, ISL.z - 0.62), qn('dly2', -0.5)); face(c, 'happy', t, 0.3); c.torso.rotation.x = -0.1;
  for (const s of [0, 1]) reach(c, s, L2W(c, 0.3 * SD(c, s), 1.75, 0.25), v3(0.5 * SD(c, s), 0, 0.3), 1);   // hands up, delighted
  W.scorch.material.opacity = 0.85 * smooth(T.dragon + 0.2, T.dragon + 1.2, t);
}
function poseDoor(t, u) {
  potOnHob(t, 0.75, 0.6); const d = dragonAt('Idle', t); dragonSquash(d);
  const sh = Math.sin(Math.PI * clamp((t - T.in4 + 0.1) / 0.7)); const B = d.B;
  if (B.LeftWing) { B.LeftWing.rotation.z += -0.5 * sh; B.RightWing.rotation.z += 0.5 * sh; } if (B.Head) B.Head.rotation.z += 0.3 * sh;
  const dk = t - T.l4; W.doorHinge.rotation.y = -1.25 + 0.18 * Math.sin(dk * 3.2) * Math.exp(-dk * 0.4);
  const c = W.lead; stand(c, k0(ISL.x + 0.15, 0, ISL.z - 0.7), 0.6); face(c, t > T.l5 ? 'skeptic' : 'happy', t, 0.3);
  const shrug = Math.sin(Math.PI * clamp((t - T.l5 + 0.05) / 0.6)); c.torso.rotation.x = -0.05;
  for (const s of [0, 1]) reach(c, s, L2W(c, 0.42 * SD(c, s), 1.0 + 0.12 * shrug, 0.25), v3(0.5 * SD(c, s), -1, 0), shrug);
  W.scorch.material.opacity = 0.85;
}
function poseEgg(t, u) {
  potOnHob(t, 0.75, 1); W.scorch.material.opacity = 0.85;
  const c = W.lead; stand(c, k0(POT.x - qn('elx', 0.48), 0, POT.z + qn('elz', 0.5)), Math.PI / 2 + qn('ely', 0.25)); c.torso.rotation.x = 0.02; c.neck.rotation.x = -0.12;
  const over = W.potP.clone().add(M(0.02, E_POT.h + 0.1, 0.0));
  const hp = lp3(L2W(c, 0.25 * W.sx, 0.95, 0.35), over, smooth(T.l6 + 0.1, T.l6 + 0.6, t));
  reach(c, W.leftSide, hp.clone().add(M(0, 0.03, 0)), v3(0.5 * SD(c, W.leftSide), -1, 0.2), 1);
  W.egg.visible = true; const f = Math.max(0, t - T.slip); W.egg.position.copy(hp).add(v3(0, -0.5 * 9.8 * S * f * f, 0)); W.egg.rotation.set(f * 4, 0, f * 2);
  face(c, t > T.slip ? 'surprised' : 'focused', t, 0.4);
}
// the egg's fall onto the rim, the crack, the hop onto the hob's edge
function eggPath(t) {
  const rim = W.potP.clone().add(M(E_POT.r - 0.005, E_POT.h, 0.0)), g = 9.8 * S;
  if (t < T.hit) { const f = T.hit - t; return { p: rim.clone().add(v3(0, 0.5 * g * f * f, 0)), rot: (T.hit - t) * 3, crack: 0 }; }
  const r = t - T.hit, land = 0.32, rest = W.eggRest;
  if (r < land) { const q = r / land; const p = lp3(rim, rest, q); p.y += 0.05 * S * 4 * q * (1 - q); return { p, rot: -q * 4.2, crack: smooth(0, 0.22, r) }; }
  return { p: rest.clone(), rot: -4.2 + 0.15 * Math.exp(-(r - land) * 8) * Math.sin((r - land) * 30), crack: 1 };
}
function poseSlip(t, u) {
  potOnHob(t, 0.75, 1); W.scorch.material.opacity = 0.85;
  const e = eggPath(t); W.cegg.visible = true; W.cegg.position.copy(e.p); W.cegg.rotation.set(0, 0.4, e.rot % (Math.PI * 2) === 0 ? 0 : (t < T.hit ? e.rot : Math.max(-0.0, 0) + 0)); W.cegg.crack(e.crack); W.cegg.open(0);
  if (t < T.hit) W.cegg.rotation.set(0.3 * e.rot, 0.4, 0.5 * e.rot); else W.cegg.rotation.set(0, 0.4, 0);
  W.butterM.visible = true;
}
// the general: inside the egg, a leg over the rim (tiny), the head and hat up (general), climbs out (climbing), walks to the butter, plants the flag (war)
function poseGeneral(t, u) {
  potOnHob(t, 0.75, 1); W.butterM.visible = true; W.cegg.visible = true; W.cegg.position.copy(W.eggRest); W.cegg.rotation.set(0, 0.4, 0); W.cegg.crack(1);
  const op = smooth(T.l8 - 0.05, T.l8 + 0.25, t); W.cegg.open(op);
  const g = W.gen; g.visible = true; const e = W.eggRest, h = 0.062, sp = W.cegg.userData.split;
  const rise = smooth(T.general - 0.25, T.general + 0.05, t), out = smooth(T.climbing + 0.05, T.climbing + 0.5, t);
  const stand0 = e.clone().add(M(0, sp - 0.03 + 0.032 * rise, 0)), ground = e.clone().add(M(-0.0, 0, 0.07));
  const walkK = smooth(T.climbing + 0.5, T.war - 0.2, t), butterSide = W.butterP.clone().add(M(-0.075, 0, 0.055));
  let p = lp3(stand0, ground, out); p.y += 0.04 * S * 4 * out * (1 - out);
  if (walkK > 0) p = lp3(ground, butterSide, walkK);
  g.position.copy(p); const yaw = walkK > 0 && walkK < 1 ? Math.atan2(butterSide.x - ground.x, butterSide.z - ground.z) : walkK >= 1 ? 0.6 : 0.2;
  g.rotation.set(0, yaw, 0);
  const leg = smooth(T.tiny - 0.1, T.tiny + 0.15, t) * (1 - rise);
  const plant = smooth(T.war - 0.2, T.flag, t);
  g.pose({ walk: walkK > 0 && walkK < 1 ? 1 : 0, ph: t * 22, tap: -1.6 * leg, armUp: walkK >= 1 ? 1 - plant * 0.6 : 0.6 * out, lean: -0.1 * rise });
  W.genW = g.position.clone();
  // the flag: carried over his shoulder, then planted in the butter's top
  W.flag.visible = t > T.climbing; W.flag.set(t);
  if (plant > 0) { const top = W.butterP.clone().add(M(-0.02, 0.055, 0.0)); const fp = lp3(g.handR().add(M(0, -0.05, 0)), top, plant); W.flag.position.copy(fp); W.flag.rotation.set(0, 0.6, 0.25 * (1 - plant)); }
  else { const hp = g.handR(); W.flag.position.copy(hp).add(M(0, -0.06, 0)); W.flag.rotation.set(0.0, yaw, -0.5); }
}
function poseClap(t, u) {
  potOnHob(t, 0.75, 1); W.scorch.material.opacity = 0.85;
  const c = W.lead; stand(c, k0(POT.x - 0.5, 0, POT.z + 0.55), Math.PI / 2 + 0.45); face(c, 'happy', t, 0.6, { closed: true });
  const cl = 0.5 + 0.5 * Math.cos((t - T.l9) * 2 * Math.PI * 4.2), mid = L2W(c, 0, 0.9, 0.4);
  for (const s of [0, 1]) reach(c, s, mid.clone().add(L2W(c, 0.12 * SD(c, s) * cl + 0.015 * SD(c, s), 0, 0).sub(c.root.position)), v3(0.4 * SD(c, s), -1, 0.3), 1);
  c.hips.position.y = c.hipY + 0.03 * Math.abs(Math.sin((t - T.l9) * 9));
}
// ---- the battle on the worktop
function battleState(t) {
  // bacon: a line of 8 strips stand guard in front of the toaster facing the egg (-x); on "switched" they spin round, flags up, and march on it
  const sw = smooth(T.switched - 0.1, T.switched + 0.25, t), mk = clamp((t - T.switched - 0.3) / 1.6);
  W.bacons.forEach((bc, i) => { bc.visible = true; const row = i % 2, col = Math.floor(i / 2);
    const base = Lk(TOASTX - 0.28 - 0.07 * row - 0.11 * sw, WT, BZ - 0.1 + col * 0.055 + 0.025 * row);
    const p = base.clone().add(M(0.07 * mk * (0.8 + 0.4 * hash(i)), 0.006 * Math.abs(Math.sin(t * 14 + i)), 0));
    bc.position.copy(p); bc.rotation.set(0, (-Math.PI / 2) * (1 - sw) + (Math.PI / 2) * sw + 0.15 * Math.sin(t * 9 + i) * mk, 0.08 * Math.sin(t * 12 + i * 2)); });
  // the sausages: a column from the far end (+x) charging -x behind the toaster
  const ch = (tt) => clamp((tt - T.l12 + 0.1) / (T.crash - T.l12 + 0.1));
  W.sausages.forEach((s2, i) => { s2.visible = true; const row = i % 3, col = Math.floor(i / 3), k2 = ch(t - col * 0.08);
    const x = lerp(2.55 + 0.14 * col, TOASTX + 0.2 + 0.13 * col, easeInOut(k2)); s2.position.copy(Lk(x, WT + 0.012 * Math.abs(Math.sin(t * 16 + i)) * (k2 > 0 && k2 < 1 ? 1 : 0), BZ - 0.06 + row * 0.06)); s2.rotation.set(0, Math.PI, 0.1 * Math.sin(t * 14 + i));
    if (t > T.crash) { const r = t - T.crash; if (col === 0) s2.position.add(M(-0.02 * Math.min(1, r * 6), 0, 0)); } });
  // toast soldiers: launched from the slots in arcs toward the egg's side, every 0.32 s from "toaster"
  W.toasts.forEach((ts, i) => { const t0 = T.toaster - 0.1 + i * 0.32, r = t - t0, dur = 0.75 + 0.15 * hash(i); ts.visible = r > 0;
    const slot = W.toastM.userData.slotTop(i % 2), land = Lk(BUTX + 0.12 + 0.2 * hash(i + 3), WT, BZ - 0.08 + 0.16 * hash(i + 5));
    if (r <= 0) return; if (r < dur) { const q = r / dur; ts.position.copy(lp3(slot, land, q)); ts.position.y += 0.22 * S * 4 * q * (1 - q) - 0.06 * S * (1 - Math.min(1, r / 0.1)); ts.rotation.set(q * 7, 0, q * 5); }
    else { ts.position.copy(land); ts.rotation.set(Math.PI / 2 * 0.9, hash(i) * 6, 0); } });
  // peas from the egg's side onto the toaster
  W.peaShots = Array.from({ length: 16 }, (_, i) => ({ t0: T.l10 + 0.4 + i * 0.36, dur: 0.55, a: Lk(0.6 + 0.1 * hash(i), WT + 0.05, BZ - 0.1 + 0.2 * hash(i + 1)), b: Lk(TOASTX - 0.1 + 0.15 * hash(i + 2), WT + 0.1 + 0.1 * hash(i + 3), BZ - 0.1 + 0.2 * hash(i + 4)), arc: 0.12 }));
  W.peaFx.visible = true; W.peaFx.update(t, W.peaShots);
}
function toasterAt() { W.toastM.visible = true; }
function tinyLead(p, yaw, t, mode = 'fight') {
  const c = W.tiny; stand(c, p, yaw, TINY); W.spat.visible = true;
  let hand;
  if (mode === 'fight') { const sw = Math.sin(t * 9); hand = L2W(c, -0.3 * W.sx, 1.55 + 0.35 * sw, 0.35 + 0.1 * sw); c.legs[0].rotation.x = -0.35; c.legs[1].rotation.x = 0.3; c.knee.forEach((k) => { k.rotation.x = 0.3; }); c.torso.rotation.y = 0.2 * sw; face(c, 'determined', t, 0.3); }
  else if (mode === 'hold') { hand = L2W(c, -0.25 * W.sx, 2.15, 0.15); c.legs[0].rotation.x = -0.45; c.legs[1].rotation.x = 0.4; c.knee.forEach((k) => { k.rotation.x = 0.35; }); face(c, 'determined', t, 0.3, { noBlink: true }); }
  else if (mode === 'wave') { const sw = Math.sin(t * 7); hand = L2W(c, -0.25 * W.sx + 0.15 * sw, 2.1, 0.2); face(c, 'surprised', t, 0.3); }
  else { hand = L2W(c, -0.3 * W.sx, 1.0, 0.25); }
  reach(c, W.rightSide, hand, v3(-0.4, -1, 0.3), 1);
  const hp = handOf(c, W.rightSide); W.spat.position.copy(hp); const dir = hp.clone().sub(L2W(c, -0.2 * W.sx, 1.35, 0)).normalize(); W.spat.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
  return c;
}
function poseBattle(t, u) {
  potOnHob(t, 0.75, 1); toasterAt(); W.butterM.visible = true; battleState(t);
  W.cegg.visible = true; W.cegg.position.copy(W.eggRest); W.cegg.rotation.set(0, 0.4, 0); W.cegg.crack(1); W.cegg.open(1);
  W.flag.visible = true; W.flag.position.copy(W.butterP.clone().add(M(-0.02, 0.055, 0))); W.flag.rotation.set(0, 0.6, 0); W.flag.set(t, 1.4);
  const g = W.gen; g.visible = true; g.position.copy(W.butterP.clone().add(M(0.0, 0.055, 0.0))); g.rotation.set(0, Math.PI / 2, 0); g.pose({ armUp: 0.9 + 0.1 * Math.sin(t * 10), bob: 0.03 * Math.abs(Math.sin(t * 6)) });
  tinyLead(W.toastTop(-0.1), -Math.PI / 2, t, 'fight');
}
function poseHold(t, u) {
  potOnHob(t, 0.75, 1); toasterAt(); W.butterM.visible = true; battleState(t);
  const j = t > T.crash ? 0.012 * Math.exp(-(t - T.crash) * 7) * Math.sin((t - T.crash) * 60) : 0; W.toastM.position.copy(W.toastP).add(M(-j, 0, 0));
  tinyLead(W.toastTop(-0.1), -Math.PI / 2 + 0.25, t, 'hold');
}
function poseSurrender(t, u) {
  potOnHob(t, 0.75, 1); toasterAt(); W.butterM.visible = true; battleState(t);
  const g = W.gen; g.visible = true; g.position.copy(W.toastTop(0.04).add(M(0, 0, 0.03))); g.rotation.set(0, -Math.PI / 2 + 0.3, 0); g.pose({ armUp: 0.6 });
  tinyLead(W.toastTop(-0.1), -Math.PI / 2 + 0.6, t, 'wave');
  W.towel.visible = true; const sp = W.spat; sp.updateMatrixWorld(true); W.towel.position.copy(sp.localToWorld(v3(0, W.spatLen * 0.97 * S, 0))); W.towel.rotation.set(0, -0.6, 0); W.towel.set(t, 1);
}
function poseThrone(t, u) {
  potOnHob(t, 0.75, 1); toasterAt(); W.butterM.visible = true;
  W.cush.visible = true; W.cush.position.copy(W.toastTop(0.03)); W.cush.rotation.set(0, 0, 0);
  const g = W.gen; g.visible = true; g.position.copy(W.toastTop(0.03).add(M(0, 0.018, 0))); g.rotation.set(0, 0.15, 0);
  const sal = smooth(T.you14 + 0.2, T.egg14, t); g.pose({ armUp: 0.0, salute: 0, lean: -0.08 });
  W.flag.visible = true; W.flag.position.copy(W.toastTop(-0.09)); W.flag.rotation.set(0, 0.3, 0); W.flag.set(t);
  const c = W.tiny; stand(c, Lk(TOASTX + qn('tlx', 0.13), WT, BZ + qn('tlz', 0.22)), -Math.PI / 2 + 0.6, TINY); W.spat.visible = false;
  const brim = c.head.localToWorld(v3(0, 0, 0)); void brim;
  reach(c, W.rightSide, L2W(c, -0.12 * W.sx, 1.62 + 0.05 * sal, 0.12), v3(-0.6, 0, 0.6), sal); face(c, 'happy', t, 0.2);
  c.neck.rotation.x = -0.35;
  W.tinyHat.visible = true;
}
function poseBathEnd(t, u) {
  const g = W.gen; g.visible = true; g.position.copy(W.rimP); g.rotation.set(0, 0.2, 0);
  const tap = Math.max(0, Math.sin(t * 15)) * 0.5; g.pose({ tap: -tap, lean: -0.05 });
  W.ring.visible = true; W.ring.position.copy(W.rimP.clone().add(M(0, 0.035, 0))); W.ring.rotation.set(0, 0, 0);
  W.bathWater.visible = false;
}
function poseBoil(t, u) {
  const d = dragonAt(t > T.water - 0.1 ? 'FireBreath' : 'Idle', t > T.water - 0.1 ? t - T.water + 0.4 : t); dragonSquash(d); W.scorch.material.opacity = 0.85;
  const c = W.lead, wk = smooth(T.boil - 0.05, T.boil + 0.7, t); stand(c, lp3(k0(-0.2, 0, -0.55), k0(POT.x + 0.1, 0, POT.z + 0.62), wk), Math.PI - 0.3 * (1 - wk) + 0.1);
  if (wk < 1) walkPose(c, t * 10, 0.6 * (1 - wk));
  const put = smooth(T.boil + 0.6, T.water - 0.05, t);
  if (put < 1) holdPot(c, 0.95 - 0.0 * put, 0.34, 0.75, t);
  if (put > 0) { const held = W.pot.position.clone(); potOnHob(t, 0.75, smooth(T.water, T.water + 0.6, t)); W.pot.position.copy(lp3(held, W.potP, put)); if (put < 1) holdPot(c, 0.95, 0.34, 0.75, t); }
  if (put >= 1) { armsDown(c); potOnHob(t, 0.75, smooth(T.water, T.water + 0.6, t)); const tw = smooth(T.water - 0.05, T.water + 0.4, t); c.root.rotation.y += 2.2 * tw; }
  face(c, 'happy', t, 0.3);
  W.ringGlow.visible = put >= 1; W.ringGlow.material.color.setRGB(1.6, 0.35, 0.05);
  W.gen.visible = true; W.gen.position.copy(Lk(POT.x + 0.32, WT, POT.z + 0.05)); W.gen.rotation.set(0, -0.6, 0); W.gen.pose({ armUp: 1 });
}

// ---------------------------------------------------------------- the frame
const _ov = {};
function overlays(t) {
  // the step cards: stamp in (scale 2.2 -> 1 with a jolt), hold 1.15 s, fade
  let si = -1; T.steps.forEach((s, i) => { if (t >= s - 0.02 && t < s + 1.45) si = i; });
  const st = _ov.step; if (si < 0) { st.style.opacity = '0'; } else { const r = t - T.steps[si] + 0.02;
    const sc = r < 0.09 ? lerp(2.3, 0.9, easeOut(r / 0.09)) : r < 0.17 ? lerp(0.9, 1.0, (r - 0.09) / 0.08) : 1;
    st.style.opacity = String(clamp(r / 0.03) * (1 - clamp((r - 1.25) / 0.2))); st.style.transform = `translateX(-50%) scale(${sc.toFixed(3)}) rotate(${[-5, 4, -4, 5, -3, 4][si]}deg)`;
    if (st.dataset.k !== String(si)) { st.innerHTML = `<span class="sn">STEP</span><span class="nn">${si + 1}</span>`; st.dataset.k = String(si); } }
  // the title card: frame 0 until "Step one"; again from "water" to the end
  const tt = _ov.title; let op = 0, sc = 1;
  if (t < T.l1 - 0.05) op = 1 - clamp((t - T.l1 + 0.2) / 0.15);
  if (t > T.title2) { const r = t - T.title2; op = clamp(r / 0.04); sc = r < 0.1 ? lerp(2.0, 0.94, easeOut(r / 0.1)) : r < 0.18 ? lerp(0.94, 1, (r - 0.1) / 0.08) : 1; }
  tt.style.opacity = String(op); tt.style.transform = `translateX(-50%) scale(${sc.toFixed(3)}) rotate(-2deg)`;
}
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  let env = ENVS[W.set] || KITE;
  if (SHOTX[W.shName]) env = { ...env, exposure: env.exposure * SHOTX[W.shName] };
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: (KEYS[W.set] ?? 0.2) });
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  W.skies.day.visible = W.set !== 'bath' && W.set !== 'kit' ? true : false; W.skies.day.visible = W.set === 'sea';
  for (const c of W.cast) { c.root.visible = false; c.torso.rotation.set(0, 0, 0); }
  for (const o of W.props) o.visible = false;
  for (const r of W.rigs) r.root.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) if (k === W.set) l.intensity = i;
  W.toastM.position.copy(W.toastP); W.doorHinge.rotation.y = 0; W.scorch.material.opacity = 0; W.bathWater.visible = W.set === 'bath';
  W.leadHead = null; W.genW = null; W.fireL.intensity = 0;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  if (W.set === 'sea') W.sea.update(t, env.sunDir);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = W.set === 'sea' ? RIM.cool : RIM.warm, dist = sh.pos.distanceTo(sh.look);
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, Math.max(dist * 2, 1.5 * S)).add(v3(-dist * 0.6, dist * 1.2, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, 'cam', sh.pos.toArray().map((x) => (x / S).toFixed(2)).join(','));
  // ---- VFX (pure functions of t), set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  let afx = {};
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  const bursts = [];
  if (W.shName === 'tap') { /* the stream is a prop */ }
  if (W.shName === 'dragon' || (W.shName === 'boil' && t > T.water - 0.1)) { const d = W.dragon; d.root.updateMatrixWorld(true); const a = (d.B.Flame || d.B.Head).localToWorld(v3(0, 0, 0)); const tgt = W.potP.clone().add(M(0, 0.05, 0));
    const t0 = W.shName === 'dragon' ? T.dragon + 0.15 : T.water - 0.02, t1 = W.shName === 'dragon' ? T.l4 - 0.1 : T.end; W.fire.update(t, t0, t1, a, tgt.clone().sub(a), a.distanceTo(tgt) / S * 1.05, 1); W.fireL.intensity = qn('firel', 25) * smooth(t0, t0 + 0.15, t);
    W.fireL.position.copy(lp3(a, tgt, 0.6)); }
  if (W.shName === 'dragon') { afx = { focus: 0.35 * Math.sin(Math.PI * clamp((t - T.dragon) / 1.0)), cx: 0.6, cy: 0.3 }; }
  if (['hob', 'dragon', 'door', 'egg', 'slip', 'general', 'clap', 'battle', 'hold', 'surrender', 'throne', 'boil'].includes(W.shName)) { W.steam.visible = true;
    const sk = W.shName === 'hob' ? 0.2 : 1; W.steam.update(t, Array.from({ length: 8 }, (_, i) => ({ t: Math.floor(t / 0.5) * 0.5 - i * 0.15, p: W.potP.clone().add(M(0, E_POT.h, 0)), r: 0.06 * sk, col: '#f4f8ff', n: 3, op: 0.35, rise: 3 })), 1.3); }
  if (W.shName === 'slip') { impactAt(T.hit, W.potP.clone().add(M(E_POT.r, E_POT.h, 0)), 3); shock(T.hit, W.potP.clone().add(M(E_POT.r, E_POT.h, 0)), 0.05, 0.4); W.glints.update(t, T.hit, 0.5, (i) => W.potP.clone().add(M(E_POT.r + (hash(i) - 0.5) * 0.05, E_POT.h + 0.03 * hash(i + 1), (hash(i + 2) - 0.5) * 0.05)), 0.02); }
  if (W.shName === 'general') { W.glints.update(t, T.flag, 0.6, (i) => W.butterP.clone().add(M((hash(i) - 0.5) * 0.06, 0.06 + 0.04 * hash(i + 1), (hash(i + 2) - 0.5) * 0.04)), 0.012); }
  if (W.shName === 'battle' || W.shName === 'hold' || W.shName === 'surrender') {
    for (const s of W.peaShots || []) if (t > s.t0 + s.dur) bursts.push({ t: s.t0 + s.dur, p: s.b, r: 0.03, col: '#fbf7ee', n: 4, op: 0.8 });
    W.toasts.forEach((ts, i) => { const t0 = T.toaster - 0.1 + i * 0.32 + 0.75 + 0.15 * hash(i); bursts.push({ t: t0, p: Lk(BUTX + 0.12 + 0.2 * hash(i + 3), WT, BZ - 0.08 + 0.16 * hash(i + 5)), r: 0.04, col: '#fff8ea', n: 4, op: 0.75 }); });
    bursts.push({ t: T.crash, p: W.toastP.clone().add(M(0.18, 0.05, 0)), r: 0.09, col: '#fffaf0', n: 14, op: 0.9 });
    for (let i = 0; i < 6; i++) bursts.push({ t: T.l10 + 0.2 + i * 0.6, p: Lk(1.15 + 0.3 * hash(i), WT, BZ - 0.1 + 0.2 * hash(i + 1)), r: 0.05, col: '#f6f1e6', n: 5, op: 0.6 });
  }
  if (W.shName === 'battle') { afx = { streak: 0.45 + 0.15 * Math.sin(t * 3), angle: 0.0 }; }
  if (W.shName === 'hold') { const tc = W.toastP.clone().add(M(0.12, 0.1, 0)); impactAt(T.crash, tc, 1); shock(T.crash, tc, 0.06, 0.5);
    afx = { focus: 0.55, cx: 0.5, cy: 0.35, streak: 0.6 * smooth(T.crash - 0.4, T.crash, t) * (1 - smooth(T.crash + 0.2, T.crash + 0.7, t)), angle: 0.0 };
    W.tiny.root.updateMatrixWorld(true); const hd = W.tiny.head.localToWorld(v3(0, 0, 0)); bursts.push({ t: T.l13, p: hd, r: 0.015, col: '#ffffff', n: 6, op: 0.7, rise: 0.4 }); }
  if (bursts.length) { W.flour.visible = true; W.flour.update(t, bursts, 1.2); }
  W.fxA.set(t, afx);
  overlays(t);
  const macro = ['slip', 'general', 'battle', 'hold', 'surrender', 'throne', 'bathEnd'].includes(W.shName);
  frame(ctx, t, sh, { steady: true, shake: W.shName === 'hold' && t > T.crash ? 0.6 * Math.exp(-(t - T.crash) * 4) : 0, flash: 0, shadowSpan: macro ? 2.5 : W.set === 'sea' ? 30 : 8, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- rigged Polyfork animals (dragon, gulls)
const _rigSrc = {};
async function rigged(id, height) {
  if (!_rigSrc[id]) _rigSrc[id] = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`);
  const src = _rigSrc[id], root = SkeletonUtils.clone(src.scene);
  root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root), k = height / Math.max(1e-6, b.max.y - b.min.y);
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); inner.add(root); root.position.y = -b.min.y; g.add(inner);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const B = {}; root.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const rest = Object.fromEntries(Object.entries(B).map(([n, o]) => [n, o.quaternion.clone()]));
  const mixer = new THREE.AnimationMixer(root), acts = {};
  for (const cl of src.animations) { acts[cl.name] = mixer.clipAction(cl); }
  const r = { root: g, B, mixer, acts, k, play(name, t) { Object.entries(B).forEach(([n, o]) => o.quaternion.copy(rest[n]));   // from rest every call: pose offsets added after play() never accumulate across sub-frames
    for (const [n, a] of Object.entries(acts)) { if (n === name) { a.enabled = true; a.setEffectiveWeight(1); a.play(); } else { a.enabled = false; a.stop(); } }
    if (acts[name]) { const d = acts[name].getClip().duration; mixer.setTime(0); mixer.setTime(((t % d) + d) % d); } else Object.entries(B).forEach(([n, o]) => o.quaternion.copy(rest[n])); } };
  return r;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  // the overlays: step cards and the title card (inside the 9:16 safe zone: below the top bar, left of the right rail)
  { const st = document.createElement('style'); st.textContent = `#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }
    .stepc { position: absolute; left: 520px; top: 250px; transform-origin: 50% 50%; padding: 6px 44px 14px; background: #fff3d6; border: 10px solid #1b1b1b; border-radius: 22px;
      box-shadow: 0 14px 0 rgba(0,0,0,0.45); font-family: 'ITTInter', sans-serif; font-weight: 900; color: #e0242f; white-space: nowrap; pointer-events: none; opacity: 0; }
    .stepc .sn { font-size: 92px; letter-spacing: 2px; vertical-align: middle; } .stepc .nn { font-size: 150px; margin-left: 26px; color: #1b1b1b; vertical-align: middle; -webkit-text-stroke: 0; }
    .titlec { position: absolute; left: 520px; top: 230px; transform-origin: 50% 50%; text-align: center; padding: 18px 50px 26px; background: #e0242f; border: 10px solid #1b1b1b; border-radius: 26px;
      box-shadow: 0 16px 0 rgba(0,0,0,0.45); font-family: 'ITTInter', sans-serif; font-weight: 900; color: #fff; white-space: nowrap; pointer-events: none; line-height: 1.0; }
    .titlec .a { font-size: 74px; color: #ffe23a; letter-spacing: 4px; display: block; } .titlec .b { font-size: 120px; display: block; -webkit-text-stroke: 0; }`;
    document.head.appendChild(st);
    const stage = document.getElementById('stage');
    _ov.step = document.createElement('div'); _ov.step.className = 'stepc'; stage.appendChild(_ov.step);
    _ov.title = document.createElement('div'); _ov.title.className = 'titlec'; _ov.title.innerHTML = '<span class="a">HOW TO</span><span class="b">BOIL AN EGG</span>'; stage.appendChild(_ov.title); }
  await loadAlti(['neutral', 'surprised', 'grin', 'happy', 'skeptic', 'focused', 'determined']);
  await loadPF(['hob-01fe88', 'kitchen-island-47f4c8', 'kitchen-sink-7ea438', 'base-cabinet-run-71d050', 'built-in-oven-housing-d292c6', 'kitchen-extraction-canopy-94df44',
    'open-kitchen-shelf-f751de', 'crockery-set-43bd4b', 'kitchen-bin-ac6752', 'bath-fad968', 'mirror-cabinet-3cb9fd', 'ceramic-floor-tile-ecf05f', 'bacon-strip-8c64c7', 'microwave-oven-7f60d4', 'bread-loaf-0e0ab5']);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(AV.lead, true); W.tiny = mk(AV.lead, true);
  W.cast = [W.lead, W.tiny];
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  for (const c of W.cast) c.sx = W.sx;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)} torso z ${(m.torso.max.z / S).toFixed(2)}`).join(' | '));
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {}; W.rigs = [];
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0003; l.shadow.camera.near = 0.05; } scene.add(l, l.target); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  const wallTex = (top, tile) => T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h);
    if (tile) { c.fillStyle = tile; c.fillRect(0, h * 0.5, w, h * 0.5); c.strokeStyle = 'rgba(120,120,120,0.45)'; c.lineWidth = 3; for (let y = h * 0.5; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); const off = ((y - h * 0.5) / 32) % 2 ? 32 : 0; for (let x = off; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } }
    c.fillStyle = 'rgba(0,0,0,0.035)'; for (let i = 0; i < 600; i++) c.fillRect(hash(i) * w, hash(i * 3) * h * 0.5, 2, 2); });
  const wallPlane = (k, tex, w, h, x, y, z, ry, rep = 1) => { const t2 = tex.clone(); t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(w / (2.6 * rep), 1); t2.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.75 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };

  // ---- the KITCHEN: 5.2 x 4.2 m, 2.6 m high; the worktop run on the back wall (z = -2), the island, the back door on the right wall
  { const k = 'kit'; setG(k);
    const floorT = T7.canvasTex(256, 256, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e9e4da' : '#2f3a4a'; c.fillRect(i * 64, j * 64, 64, 64); } c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 400; i++) c.fillRect(hash(i) * w, hash(i + 1) * w, 2, 2); });
    floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5.2 / 1.2, 4.4 / 1.2);
    plane(k, new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.35 }), 5.2, 4.4, 0, 0, 0.1, -Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.9 }), 5.2, 4.4, 0, 2.6, 0.1, Math.PI / 2);
    const wt = wallTex(qs('kwall', '#cfe0d2'), '#f7f7f4');
    wallPlane(k, wt, 5.2, 2.6, 0, 1.3, -2.0, 0); wallPlane(k, wt, 4.4, 2.6, -2.6, 1.3, 0.1, Math.PI / 2); wallPlane(k, wt, 4.4, 2.6, 2.6, 1.3, 0.1, -Math.PI / 2);
    // the worktop run: oven tower, base cabinets, a quartz worktop slab
    pfAt('built-in-oven-housing-d292c6', k, -2.3, 0, -1.7);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) pfAt('base-cabinet-run-71d050', k, x, 0, -1.7);
    { const c2 = pfAt('base-cabinet-run-71d050', k, 2.3, 0, -1.7); c2.scale.x *= 0.6; }
    const cb = pfBox('base-cabinet-run-71d050'); console.warn('cabinet box', cb.min.toArray().map((x) => x.toFixed(2)), cb.max.toArray().map((x) => x.toFixed(2)));
    const quartz = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f2efe9'; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { c.strokeStyle = `rgba(150,140,130,${0.05 + 0.08 * hash(i)})`; c.lineWidth = 1 + 2 * hash(i + 1); c.beginPath(); c.moveTo(hash(i + 2) * w, 0); c.bezierCurveTo(hash(i + 3) * w, h * 0.3, hash(i + 4) * w, h * 0.6, hash(i + 5) * w, h); c.stroke(); } });
    quartz.wrapS = THREE.RepeatWrapping; quartz.repeat.set(3, 1);
    const top = box(k, new THREE.MeshStandardMaterial({ map: quartz, roughness: 0.25 }), 4.6, 0.04, 0.66, 0.2, WT - 0.02, -1.69);
    void top;
    W.topY = WT;
    pfAt('kitchen-sink-7ea438', k, -1.0, WT - 0.3 + qn('sinky', 0.3), -1.72);
    const hb = pfBox('hob-01fe88'); pfAt('hob-01fe88', k, HOBX, WT - hb.min.y, -1.68); W.hobTop = WT + (hb.max.y - hb.min.y) * qn('hobk', 0.3);
    console.warn('hob box', hb.min.toArray().map((x) => x.toFixed(2)), hb.max.toArray().map((x) => x.toFixed(2)));
    pfAt('kitchen-extraction-canopy-94df44', k, HOBX, 1.55, -1.55);
    pfAt('open-kitchen-shelf-f751de', k, -0.15, 1.55, -1.84); pfAt('crockery-set-43bd4b', k, -0.15, 1.59, -1.84);
    pfAt('microwave-oven-7f60d4', k, -1.75, WT, -1.72);
    pfAt('kitchen-bin-ac6752', k, 2.25, 0, -0.9, { ry: -Math.PI / 2 });
    pfAt('bread-loaf-0e0ab5', k, 2.25, WT, -1.78, { ry: 0.3 });
    const win = SC.windowView(1.2, 0.85, 'trees'); win.position.copy(at(k, -1.0, 1.72, -1.995)); W.sets[k].add(win);
    const frm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }); for (const [w, h, x, y] of [[1.3, 0.06, -1.0, 2.17], [1.3, 0.06, -1.0, 1.27], [0.06, 0.94, -1.62, 1.72], [0.06, 0.94, -0.38, 1.72], [0.04, 0.9, -1.0, 1.72]]) box(k, frm, w, h, 0.06, x, y, -1.97);
    // the island (lead stands behind it for the hook)
    pfAt('kitchen-island-47f4c8', k, ISL.x, 0, ISL.z);
    // the back door on the right wall: a panelled door on a hinge at z = 0.45
    W.doorHinge = new THREE.Group(); W.doorHinge.position.copy(at(k, 2.58, 0, qn('doorz', -1.3))); W.sets[k].add(W.doorHinge);
    { const dm = new THREE.MeshStandardMaterial({ color: '#3d6f8f', roughness: 0.55 }), d = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 2.05 * S, 0.86 * S), dm); d.position.set(-0.02 * S, 1.025 * S, 0.43 * S); d.castShadow = true; W.doorHinge.add(d);
      for (const [y, h] of [[0.55, 0.7], [1.45, 0.75]]) { const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.02 * S, h * S, 0.6 * S), new THREE.MeshStandardMaterial({ color: '#346380', roughness: 0.6 })); pnl.position.set(-0.05 * S, y * S, 0.43 * S); W.doorHinge.add(pnl); }
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.03 * S, 12, 10), T7.CHROME); kn.position.set(-0.08 * S, 1.0 * S, 0.78 * S); W.doorHinge.add(kn);
      const out = SC.windowView(0.9, 2.1, 'trees'); out.position.copy(at(k, 2.62, 1.05, qn('doorz', -1.3) + 0.43)); out.rotation.y = -Math.PI / 2; W.sets[k].add(out); }
    // light: a warm key over the island and the worktop (shadows), the window's cool fill, a practical under the canopy
    spot(k, '#fff4e6', [-0.2, 2.5, 1.6], [-0.2, 0.9, -1.0], qn('kk', 220), { angle: 0.9 });
    point(k, '#dceaff', [-1.0, 1.7, -1.4], qn('kwin', 9), 6);
    point(k, '#fff0d8', [HOBX, 1.45, -1.55], qn('kcan', 6), 3);
    // the ceiling scorch (over the dragon's breath)
    W.scorch = E.scorch(1.8); W.scorch.position.copy(at(k, 0.35, 2.595, -0.95)); W.sets[k].add(W.scorch);
    // the burner's glow ring under the pot; the hob knob
    W.ringGlow = prop(new THREE.Mesh(new THREE.TorusGeometry(E_POT.r * 0.75 * S, 0.006 * S, 6, 40), new THREE.MeshBasicMaterial({ color: '#ff5a1a' }))); W.ringGlow.rotation.x = Math.PI / 2;
    W.knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.012 * S, 16), new THREE.MeshStandardMaterial({ color: '#1c1c1f', roughness: 0.4 })); W.knob.rotation.set(Math.PI / 2, 0, 0); W.knob.position.copy(at(k, HOBX + 0.2, WT + 0.012, -1.4)); W.sets[k].add(W.knob);
  }
  W.potP = Lk(POT.x, W.hobTop, POT.z); W.ringGlow.position.copy(W.potP.clone().add(M(0, 0.004, 0)));
  W.eggRest = Lk(0.86, WT, POT.z + 0.06);
  W.tapP = Lk(-1.0 + qn('tapx', 0.0), WT + qn('tapy', 0.42), -1.72 + qn('tapz', 0.08));
  // ---- the BATHROOM: 3.2 x 3 m, aqua tiles; the bath on the back wall
  { const k = 'bath'; setG(k);
    for (let x = -1.5; x < 1.6; x++) for (let z = -1.5; z < 1.6; z++) pfAt('ceramic-floor-tile-ecf05f', k, x, 0, z);
    const bt = wallTex('#f5f2ec', '#9fd8d3');
    wallPlane(k, bt, 3.2, 2.6, 0, 1.3, -1.5, 0); wallPlane(k, bt, 3.0, 2.6, -1.6, 1.3, 0, Math.PI / 2); wallPlane(k, bt, 3.0, 2.6, 1.6, 1.3, 0, -Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 0.9 }), 3.2, 3.0, 0, 2.6, 0, Math.PI / 2);
    pfAt('bath-fad968', k, 0, 0, -1.1); const bb = pfBox('bath-fad968'); console.warn('bath box', bb.min.toArray().map((x) => x.toFixed(2)), bb.max.toArray().map((x) => x.toFixed(2)));
    W.bathWaterY = bb.max.y * qn('bwy', 0.82);
    W.bathWater = new THREE.Mesh(new THREE.PlaneGeometry((bb.max.x - bb.min.x) * 0.82 * S, (bb.max.z - bb.min.z) * 0.62 * S), new THREE.MeshPhysicalMaterial({ color: '#8fd3ea', roughness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1 }));
    W.bathWater.rotation.x = -Math.PI / 2; W.bathWater.position.copy(at(k, 0, W.bathWaterY, -1.1)); W.sets[k].add(W.bathWater);
    W.rimP = at(k, qn('rimx', 0.35), bb.max.y + qn('rimdy', 0.0), -1.1 + (bb.max.z - bb.min.z) / 2 * qn('rimz', 0.86));
    pfAt('mirror-cabinet-3cb9fd', k, -1.55, 1.45, -0.4, { ry: Math.PI / 2 });
    const win = SC.windowView(0.9, 0.7, 'trees'); win.position.copy(at(k, 0, 1.75, -1.495)); W.sets[k].add(win);
    spot(k, '#fff1e0', [0.8, 2.5, 1.0], [0.0, 0.6, -1.0], qn('bk', 200), { angle: 0.9 });
    point(k, '#e0f4ff', [0, 1.8, -1.2], 6, 5);
  }
  // ---- the SEA: open water to the horizon under a day sky
  { const k = 'sea'; setG(k);
    W.sea = X.seaWater({ swell: 0.35, deep: '#0b5a7a', mid: '#1a8aa8', shal: '#3ccac2' }); W.sea.position.copy(at(k, 0, 0, 0)); W.sets[k].add(W.sea);
  }
  // ---- props
  W.pot = prop(E.stockPot(E_POT.r, E_POT.h));
  W.stream = prop(E.tapStream(0.3));
  W.egg = prop(E.egg(0.062));
  W.cegg = prop(E.crackEgg(0.062));
  W.nut = prop(E.walnut(0.035));
  W.gen = prop(E.eggGeneral(qn('genh', 0.042)));
  W.flag = prop(E.eggFlag(0.14, 0.08, 0.055));
  W.butterM = prop(T7.butter()); W.butterP = Lk(BUTX, WT, BZ); W.butterM.position.copy(W.butterP); W.butterM.rotation.y = 0.2;
  W.toastP = Lk(TOASTX, WT, BZ - 0.02); W.toastM = prop(T7.toaster({ wheels: false, sticker: null })); W.toastM.position.copy(W.toastP);
  W.toastTop = (dx = 0) => Lk(TOASTX + dx, WT + T7.TOAST.H + 0.012, BZ - 0.02);
  W.spatLen = 0.32 * TINY * 1.6; W.spat = prop(E.spatula(W.spatLen));
  W.towel = prop(E.teaTowel(0.07, 0.05));
  W.cush = prop(E.cushion(0.08, 0.06));
  W.ring = prop(X.ringBuoy('')); W.ring.scale.setScalar(qn('ringk', 0.075));
  W.bacons = Array.from({ length: 8 }, (_, i) => { const g = new THREE.Group(); const b = pf('bacon-strip-8c64c7', { s: 0.62 }); b.rotation.set(0, 0, Math.PI / 2); b.position.set(0.0, 0.0, 0); g.add(b);
    const ey = E.angryEyes(0.006); ey.position.set(0.012 * S, 0.11 * S, 0.0); ey.rotation.y = Math.PI / 2; g.add(ey); return prop(g); });
  W.sausages = Array.from({ length: 9 }, () => prop(E.sausage(0.1, 0.016)));
  W.toasts = Array.from({ length: 10 }, () => prop(E.toastSoldier(0.07)));
  W.tinyHat = prop(PH.bicorne());
  // the apron on both leads; the tiny lead's bicorne
  for (const c of W.cast) { const m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const ap = E.apron(qn('apw', 0.42), qn('aph', 0.72)); attachAt(c, c.torso, ap, v3(0, m.neckY - 0.05 * S, m.torso.max.z + qn('apz', 0.012) * S)); }
  { const c = W.tiny, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); W.props.splice(W.props.indexOf(W.tinyHat), 1); W.tinyHat.scale.setScalar(qn('hatk', 0.62));
    attachAt(c, c.head, W.tinyHat, v3((m.head.min.x + m.head.max.x) / 2, m.head.max.y - 0.01 * S, (m.head.min.z + m.head.max.z) / 2)); W.tinyHatFixed = true; W.props.push(W.tinyHat); }
  // ---- rigged animals
  W.dragon = await rigged('red-fire-dragon-base', qn('dragh', 2.3)); scene.add(W.dragon.root); W.rigs.push(W.dragon);
  W.dragonP = Lk(qn('dgx', 1.45), 0, qn('dgz', 0.75)); W.dragonYaw = qn('dgry', -2.65);
  W.gulls = []; for (let i = 0; i < 3; i++) { const g = await rigged('herring-gull-base', 0.45); scene.add(g.root); W.rigs.push(g); W.gulls.push(g); }
  // ---- effects
  W.fire = fx(E.fireJet(110)); W.fireL = new THREE.PointLight('#ff8a3a', 0, 6 * S, 1.6); scene.add(W.fireL);
  W.steam = fx(E.puffs(30)); W.flour = fx(E.puffs(160)); W.peaFx = fx(E.peas(20)); W.glints = fx(X.makeGlints(16));
  W.fxA = installActionFX(ctx);
  // ---- the sky (the sea insert): Ponlai day plates
  W.skies = {};
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53]; for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skies.day = skyRing(scene, plates, { gain: 1.0, sea: '#2a8aa8', low: '#8ab4dd', top: '#4a86d2', fadeTop: 0.35 }); }
  // ---- the finish
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0002, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.4, minEx: 0.55, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  window.__ep807 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  T.fx = { hit: T.hit, slip: T.slip, crash: T.crash, flag: T.flag, title2: T.title2, steps: T.steps };
  return expose(ctx, renderAt, 1.0, T);
}
