// ep859 "Why Did People Put Bells On Graves?": a scene-for-scene remake of YouTube w7PGmnhNUMY (Zack D. Films, 35 s) on its ORIGINAL
// soundtrack (tools/ep859/mkep.py: the timeline is the source's word timings, mix.wav its own audio; no TTS).
// The shots follow the source:
//   0.0-10.6  a man in a black suit wakes up in a blue-satin casket (overhead on his face, the camera swings to the side), pulls out to
//             a cross-section of the grave: the soil cut away, grass on top, a stone cross, blue sky; he pushes and claws at the lid.
//  10.6-19.6  a stone wall on a lawn: an old coffin stands against it, its lid swings open on a skeleton; the lid's inside is clawed with
//             scratch marks and the camera pushes in on them.
//  19.6-28.4  inside the casket: a rope through a brass grommet in the lid; the camera pulls out of the cross-section and up a steel pipe
//             to the surface: a little bell on a wooden frame with a rope wheel, beside the cross.
//  28.4-31.8  a whip down the pipe: his hand grabs the rope and pulls; a whip back up.
//  31.8-35.4  the bell rings (strikes on the source's dings).
// Warm light (the ep850 recipe, itt-renderer 27b1bbb): an amber ~3300 K key, a cool dim fill, cream whites; vivid and clear, no Ponlai.
// Units: metres via M() (S = 3.4 units a metre). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=grave|yard
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep859';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, LSC = 1.05;
const AV = { man: 'farm_bacon_dad_suit' };

// ---- light: the warm recipe
const WK = '#ffcf98', WF = '#bcd0ff';
const BASE = { ...DAY, ...P({ top: '#2f7fe0', horizon: '#bfe0ff', haze: '#d6e8f2', sunColor: WK, hemiSky: '#c4d6f0', hemiGround: '#6a4a30' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const GRAVEE = { ...BASE, sunDir: v3(-0.35, 0.62, 0.7), sunI: qn('gsun', 2.4), hemiI: 0.5, amb: 0.06, envI: 0.4, bounce: 0.3, exposure: qn('gx', 1.22) };
const YARDE = { ...BASE, sunDir: v3(0.45, 0.6, 0.66), sunI: qn('ysun', 2.3), hemiI: 0.5, amb: 0.06, envI: 0.4, bounce: 0.3, exposure: qn('yx', 0.9) };
const ENVS = { grave: GRAVEE, yard: YARDE };

// ---- the sets (metres)
const ORG = { grave: [0, 0], yard: [400, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lg = (x, y, z) => L('grave', x, y, z), Ly = (x, y, z) => L('yard', x, y, z);
// the buried casket: outer 2.2 x 0.66 x 0.75 m, its front cut away flush with the soil face (z = 0)
const CK = { y: -1.8, len: 2.3, h: 0.86, dep: 1.05, wall: 0.06 };
CK.z = -CK.dep / 2; CK.floor = CK.y - CK.h / 2 + CK.wall; CK.ceil = CK.y + CK.h / 2 - 0.075;
const PIPE = { x: -0.25, z: -0.3 };      // the steel pipe from the lid to the surface (behind the cut, so the soil hides it until it's there)
const CROSS = { x: -1.45, z: -2.1 };    // the stone cross on the grave
const BELLF = { x: PIPE.x - 0.60, z: -0.95 };    // the bell frame (the pipe comes up at its right post)
// the yard: a stone wall at z = -1.6; the coffin and the lid lean on it
const COF = { x: 0.32, z: -1.15, lean: 0.11 };

// ---- helpers (ep855's)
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
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }

// ---- the timeline: the source's word times (build/ep859/timeline.json "words")
let T = {};
function timeline() {
  const WD = ctx.TL.words; const at = (w, n = 1) => { let k = 0; for (const [x, t] of WD) if (x.toLowerCase().replace(/[^\w']/g, '') === w && ++k === n) return t; throw new Error('no word ' + w); };
  T = { end: ctx.dur };
  Object.assign(T, {
    imagine: at('imagine'), coffin1: at('coffin'), realizing: at('realizing'), buried: at('buried'), now: at('now'), today: at('today'),
    but: at('but'), century: at('century'), old: at('old'), scratch: at('scratch'), concern: at('concern'), so: at('so'),
    adding: at('adding'), traveled: at('traveled'), ground: at('ground'), connected: at('connected'), bell1: at('bell'),
    andIf: at('and', 3), woke: at('woke'), underground: at('underground'), coffin3: at('coffin', 2), ring: at('ring'), bell2: at('bell', 2), alive: at('alive', 2),
  });
  // the cuts (the source's, read from its frames)
  T.c2 = 10.62;        // the grave -> the yard (a quick flip)
  T.c3 = 19.62;        // the yard -> inside the casket (a whip)
  T.up = 22.35;        // the pull out of the casket and up the pipe
  T.c4 = 28.38;        // the whip down the pipe
  T.c5 = 29.85;        // the hand on the rope
  T.c6 = 31.42;        // the whip up
  T.ringC = 31.82;     // the bell
  T.lidOpen = 11.25;   // the yard coffin's lid swings open
  T.grab = 30.0; T.pull = 30.55;   // the hand grabs the rope, pulls
  T.strikes = [32.35, 33.25, 34.15];   // the dings in the source's audio
}

// ---- the shots: { name, t0, set, cam(u, t) }
function shots() {
  const Sx = [];
  const add = (name, t0, set, f) => Sx.push({ name, t0: () => t0, t1: () => 0, set, f });
  const g = Lg, y = Ly;
  // 1) the face overhead -> swing to the side -> pull out to the cross-section; slow drift; push back in
  add('grave', 0, 'grave', (u, t) => {
    const head = W.headP;   // the face, world
    const k1 = easeInOut(smooth(0.25, 1.65, t)), k2 = easeInOut(smooth(1.55, 3.5, t)), k3 = easeInOut(smooth(6.6, 10.6, t));
    const pA = head.clone().add(M(0.16, qn('fy', 0.38), 0.04)), lA = head.clone().add(M(0.1, 0, 0));
    const pB = g(-0.2, CK.y + 0.32, 1.7), lB = g(-0.15, CK.y - 0.12, CK.z);
    const pC = g(qn('g1x', 0.0), qn('g1y', -1.15), qn('g1z', 5.3)), lC = g(0.0, qn('g1ly', -1.3), -0.4);
    const pD = g(0.1, -1.35, 3.4), lD = g(0.0, -1.75, -0.4);
    let p = lp3(pA, pB, k1), l = lp3(lA, lB, k1);
    p = lp3(p, pC, k2); l = lp3(l, lC, k2);
    const drift = smooth(3.5, 6.6, t); p.add(M(0.15 * drift, -0.05 * drift, -0.25 * drift));
    p = lp3(p, pD, k3); l = lp3(l, lD, k3);
    const roll = lerp(-1.25, 0, k1) * (1 - k2) ;
    return { pos: p, look: l, fov: lerp(lerp(74, 50, k1), 56, k2), roll };
  });
  // 2) the yard: the coffin, its lid swings open on a skeleton; push in on the scratch marks
  add('yard', T.c2, 'yard', (u, t) => {
    const k0 = easeOut(smooth(T.c2, T.c2 + 0.35, t)), k = easeInOut(smooth(12.6, 19.62, t));
    const p0 = y(0.0, 1.15, 4.6), l0 = y(-0.05, 1.05, -1.2);
    const lid = W.lidHit, p1 = lid.clone().add(M(0.38, 0.06, 1.35)), l1 = lid.clone().add(M(0.18, -0.02, 0));
    const p = lp3(p0, p1, k), l = lp3(l0, l1, k);
    return { pos: p.add(M(0.9 * (1 - k0), 0, 0)), look: l, fov: 50, roll: 0.5 * (1 - k0) };
  });
  // 3) inside the casket on the rope -> pull out and up the pipe -> the bell on the surface
  add('rope', T.c3, 'grave', (u, t) => {
    const gp = W.grommet;   // the grommet under the lid
    const kw = easeOut(smooth(T.c3, T.c3 + 0.35, t)), k1 = easeInOut(smooth(T.up, 24.6, t)), k2 = easeInOut(smooth(24.3, 26.4, t)), k3 = easeInOut(smooth(26.3, 28.38, t));
    const pA = gp.clone().add(M(0.42, -0.1, 0.5)), lA = gp.clone().add(M(-0.04, -0.1, -0.02));
    const pB = g(-0.3, -1.0, 2.6), lB = g(-0.3, -1.25, -0.3);
    const pC = g(-0.55, -0.6, 5.0), lC = g(-0.55, -0.75, -0.6);
    const bt = W.bellTop, pD = bt.clone().add(M(0.02, -0.05, 2.1)), lD = bt.clone().add(M(0.02, -0.42, 0));
    let p = lp3(pA, pB, k1), l = lp3(lA, lB, k1); p = lp3(p, pC, k2); l = lp3(l, lC, k2); p = lp3(p, pD, k3); l = lp3(l, lD, k3);
    p.add(M(0, -0.35 * (1 - kw), 0.2 * (1 - kw)));
    return { pos: p, look: l, fov: 48, roll: 0.35 * (1 - kw) };
  });
  // 4) the whip down the pipe
  add('down', T.c4, 'grave', (u, t) => { const k = easeInOut(smooth(T.c4, T.c5, t)); const yy = lerp(0.1, CK.y + 0.55, k);
    return { pos: g(PIPE.x + 0.02, yy, 0.95), look: g(PIPE.x, yy - 0.25, PIPE.z), fov: 48 }; });
  // 5) the hand on the rope (inside, from the cut side)
  add('hand', T.c5, 'grave', (u, t) => { const gp = W.grommet; return { pos: gp.clone().add(M(0.42 - 0.06 * u, -0.17, 0.6 - 0.05 * u)), look: gp.clone().add(M(-0.02, -0.16, -0.05)), fov: 46 }; });
  // 6) the whip up the pipe
  add('upw', T.c6, 'grave', (u, t) => { const k = easeInOut(smooth(T.c6, T.ringC, t)); const yy = lerp(CK.y + 0.5, 0.35, k);
    return { pos: g(PIPE.x + 0.02, yy, 0.95), look: g(PIPE.x, yy + 0.3, PIPE.z), fov: 48 }; });
  // 7) the bell rings
  add('ring', T.ringC, 'grave', (u, t) => { const bt = W.bellTop; return { pos: bt.clone().add(M(0.13 - 0.04 * u, -0.08, 2.0 - 0.18 * u)), look: bt.clone().add(M(0.13, -0.46, 0)), fov: 50 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the man in the casket
// lying on his back, head at -x; returns nothing, poses W.man
function lie(c) {
  rs(c); c.root.scale.setScalar(LSC); c.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  // feet near the casket's +x end; back on the mattress
  c.root.position.copy(Lg(qn('manx', CK.len / 2 - 0.55), 0, CK.z + 0.02)); c.root.updateMatrixWorld(true);
  c.root.position.y += W.lieDY; c.root.updateMatrixWorld(true);
}
function poseMan(t) {
  const c = W.man; c.root.visible = true; lie(c);
  const R = W.rightSide, Lf = W.leftSide, lidY = Lg(0, CK.ceil - 0.015, 0).y;
  c.legs[0].rotation.x = 0.04; c.legs[1].rotation.x = -0.04;
  if (t < T.c3) {
    // waking: a hand to his face (0-0.6), then both hands up on the lid, pushing and clawing
    // the right hand: to his forehead as he wakes, then up on the lid, clawing; the left hand on his chest, then pushing too (from 'buried')
    const wake = smooth(0.0, 0.5, t), push = smooth(1.2, 1.9, t), both = smooth(T.buried - 0.2, T.buried + 0.4, t) * (1 - smooth(9.9, 10.4, t));
    const cz = c.root.position.z;
    for (const sd of [0, 1]) {
      const side = Math.sign(c.arms[sd].getWorldPosition(v3()).z - cz) || 1;
      const ph = t * (sd === R ? 6.3 : 5.1) + sd * 1.7, claw = Math.sin(ph), slam = Math.max(0, Math.sin(t * 2.3 + sd * 2)) ** 6;
      const far = side < 0;   // the arm away from the cut (the camera): it claws over his chest; the near one rests, then pushes over his belly
      const onLid = Lg(far ? qn('clx', 0.05) + 0.07 * claw : 0.4 + 0.05 * claw, 0, CK.z + side * 0.1).setY(lidY - 0.025 * S * slam);
      const chest = W.chestP.clone().add(M(far ? 0.25 : 0.5, -0.02, side * 0.12)), forehead = W.headP.clone().add(M(0.12, 0.16, side * 0.05));
      if (!far) { c.arms[sd].quaternion.identity(); c.arms[sd].rotation.set(0.05 + 0.08 * slam, 0, -side * 0.12); c.elbow[sd].rotation.x = -0.15 - 0.25 * both * slam; continue; }   // the near arm along his side, the fist thumping
      const tgt = lp3(lp3(chest, forehead, wake), onLid, push);
      reach(c, sd, tgt, v3(0.4, -0.25, side * 1.0));
    }
    c.neck.rotation.x = -0.15 + 0.08 * Math.sin(t * 3.1);
    face(c, t < 0.6 ? 'shocked' : t < 3 ? 'scared' : 'terrified', t, 0.4, { noBlink: t > 0.6 && t < 1.2 });
  } else {
    // later: hands on the chest; then he reaches for the rope and pulls
    const gp = W.grommet, knot = W.knotP(t);
    const cz = c.root.position.z, sideOf = (sd) => Math.sign(c.arms[sd].getWorldPosition(v3()).z - cz) || 1;
    if (sideOf(Lf) > 0) { c.arms[Lf].quaternion.identity(); c.arms[Lf].rotation.set(0.05, 0, -0.12); c.elbow[Lf].rotation.x = -0.15; } else reach(c, Lf, W.chestP.clone().add(M(0.25, -0.02, sideOf(Lf) * 0.12)), v3(0.4, -0.3, sideOf(Lf)));
    const grab = smooth(T.grab - 0.3, T.grab + 0.05, t);
    reach(c, R, lp3(W.chestP.clone().add(M(0.05, 0.02, sideOf(R) * 0.1)), knot.clone().add(M(0.0, -0.04, 0)), grab), v3(0.4, -0.3, sideOf(R)));
    c.neck.rotation.x = -0.1 - 0.25 * grab;
    face(c, t < T.grab - 0.3 ? 'scared' : 'nervous', t, 0.5);
  }
  c.root.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = true;
  for (const [k, gg] of Object.entries(W.sets)) gg.visible = k === W.set;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  W.man.root.visible = false;
  if (Q.get('dbgman')) { const c = W.man; rs(c); c.root.scale.setScalar(LSC); c.root.position.copy(Ly(-1.6, 0, 0.6)); c.root.visible = true; face(c, 'scared', t); c.root.updateMatrixWorld(true); }
  // the rig (pipe, rope, bell) exists from the "strings" scene on
  const rig = t >= T.c3; W.rig.visible = rig && W.set === 'grave'; W.face0.visible = !rig; W.face1.visible = rig;
  if (W.set === 'grave') poseMan(t);
  // the casket's interior light: on for the close shots inside
  W.inL.intensity = ['rope', 'hand'].includes(W.shName) || (W.shName === 'grave' && t < 2.2) ? qn('inL', 16) * (W.shName === 'rope' ? 1 - 0.7 * smooth(T.up, T.up + 1.2, t) : W.shName === 'grave' ? 1 - smooth(1.4, 2.2, t) : 1) : 0;
  // the yard: the lid swings open on its left hinge
  { const k = easeInOut(smooth(T.lidOpen, T.lidOpen + 0.7, t)); W.lidHinge.rotation.y = -2.95 * k; }
  // the rope: pulled from T.pull; the bell swings with the pulls, ringing on the source's dings
  { const pull = t > T.pull ? (0.5 - 0.5 * Math.cos(Math.min(t - T.pull, 6) * Math.PI / 0.45)) * smooth(T.pull, T.pull + 0.1, t) : 0;
    W.pullK = pull;
    let ang = 0; const tS = T.strikes; if (t > 31.6) { const amp = 0.33 * smooth(31.6, 32.2, t); ang = amp * Math.cos(Math.PI * (t - tS[0]) / 0.9); }
    W.bell.rotation.z = ang; W.clapper.rotation.z = -0.55 * ang + 0.06 * Math.sin(t * 9);
    W.wheel.rotation.z = -ang * 1.3;
    W.knot.position.copy(W.knotP(t)); W.ropeIn.position.copy(W.grommet.clone().lerp(W.knot.position, 0.5)); W.ropeIn.scale.y = W.grommet.distanceTo(W.knot.position) / (0.1 * S); }
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50, roll: 0 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 50; cam.updateProjectionMatrix();
  // the rims (behind the subject, left and right of the camera's view), warm-cool, gentle
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 0.6); W.rimC.intensity = qn('rimc', 0.7); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // whips: speed streaks while the camera flies
  let afx = {};
  const wd = (a, b) => t >= a && t < b;
  if (wd(T.c2 - 0.12, T.c2 + 0.3)) afx = { streak: 0.55, angle: 0 };
  if (wd(T.c3 - 0.15, T.c3 + 0.3)) afx = { streak: 0.55, angle: 0.6 };
  if (W.shName === 'down' && t < T.c5 - 0.15) afx = { streak: 0.55 * Math.sin(Math.PI * clamp((t - T.c4) / (T.c5 - T.c4))), angle: Math.PI / 2 };
  if (W.shName === 'upw') afx = { streak: 0.6, angle: Math.PI / 2 };
  if (W.shName === 'ring') { const s = T.strikes.find((x) => t >= x && t < x + 0.1); if (s) afx = { focus: 0.35, cx: 0.5, cy: 0.42 }; }
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: 14, captionsOff: T.end - 0.02 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.01; camera.updateProjectionMatrix();
  ctx.renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1310px', webkitTextStroke: '15px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'shocked', 'scared', 'terrified', 'nervous', 'blink']);
  await loadPF(['giant-yard-skeleton-770f04', 'grass-tuft-62e90c']);
  W.eggs = {}; for (const f of ['llamacorn.jpg', 'roblox_song.jpg']) { const t2 = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${f}`); t2.colorSpace = THREE.SRGBColorSpace; W.eggs[f] = t2; }
  // ---- the man: the suit avatar (black suit, white shirt, tie, brown hair)
  U.skinGlow = 0.1;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); c.alti = true; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.man = mk(AV.man, '#f0c8a0');
  W.man.root.traverse((o) => { if (o.isMesh && /hair/i.test(o.name + (o.parent?.name || ''))) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color('#9a7058')); } });
  { const c = W.man; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.man.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  W.sets = {}; W.lightsBy = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const tex = (w, h, draw, rep) => { const t2 = T7.canvasTex(w, h, draw); if (rep) { t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(...rep); } return t2; };
  const box = (par, k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; par.add(b); return b; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight('#ffd2a8', 0); W.rimC = new THREE.DirectionalLight('#9ec4ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);

  // ---- materials
  const grain = (base, dark, seed, w = 512, h = 256) => tex(w, h, (c, W2, H2) => { c.fillStyle = base; c.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 70; i++) { const y0 = hash(i + seed) * H2; c.strokeStyle = i % 3 ? `rgba(${dark},0.22)` : `rgba(255,235,210,0.12)`; c.lineWidth = 1 + 3 * hash(i * 3 + seed); c.beginPath(); c.moveTo(0, y0);
      for (let x = 0; x <= W2; x += 16) c.lineTo(x, y0 + 7 * Math.sin(x * 0.018 + i) + 4 * Math.sin(x * 0.05 + i * 2)); c.stroke(); }
    for (let i = 0; i < 6; i++) { const x = hash(i * 7 + seed) * W2, y = hash(i * 11 + seed) * H2; c.strokeStyle = `rgba(${dark},0.35)`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 18, 6, 0, 0, 6.283); c.stroke(); } });
  const woodM = new THREE.MeshStandardMaterial({ map: grain('#a4643e', '80,35,18', 3), roughness: 0.45, metalness: 0.0, color: '#ffffff' });
  const trimM = new THREE.MeshStandardMaterial({ map: grain('#e7c6a2', '150,90,60', 9), roughness: 0.3, color: '#ffffff' });
  const satinT = tex(256, 256, (c, w, h) => { const g2 = c.createLinearGradient(0, 0, w, h); g2.addColorStop(0, '#36b4ee'); g2.addColorStop(0.5, '#5cc8f6'); g2.addColorStop(1, '#2aa2e0'); c.fillStyle = g2; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(10,60,120,0.22)'; c.lineWidth = 3; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i * 64 + 256, 0); c.lineTo(i * 64, 256); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(i * 64 + 32, j * 64, 4, 0, 6.283); c.fill(); } }, [6, 2]);
  const satinM = new THREE.MeshStandardMaterial({ map: satinT, roughness: 0.32, metalness: 0.05, color: '#ffffff' });
  const soilT = tex(1024, 1024, (c, w, h) => { c.fillStyle = '#74462a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60000; i++) { const s2 = 1 + 2.2 * hash(i + 5); c.fillStyle = i % 3 ? `rgba(35,15,6,${0.18 + 0.3 * hash(i)})` : `rgba(160,95,55,${0.15 + 0.25 * hash(i + 1)})`; c.beginPath(); c.arc(hash(i * 1.3) * w, hash(i * 2.7) * h, s2, 0, 6.283); c.fill(); }
    for (let i = 0; i < 90; i++) { const x = hash(i + 101) * w, y = hash(i + 202) * h, r = 2.5 + 5 * hash(i + 303); c.fillStyle = ['#b9b2a6', '#8c857c', '#d4c9b6'][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 0.7, hash(i) * 3, 0, 6.283); c.fill(); c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + 1.5, y + 2, r, r * 0.5, 0, 0, Math.PI); c.fill(); } }, [5, 5]);
  const soilM = new THREE.MeshStandardMaterial({ map: soilT, bumpMap: soilT, bumpScale: 2.5, roughness: 0.95, color: '#e2cfc4' });
  const grassT = tex(512, 512, (c, w, h) => { c.fillStyle = '#4f9a2a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { const x = hash(i * 1.7) * w, y = hash(i * 3.1) * h; c.strokeStyle = ['#3d8420', '#6fc03c', '#5aa82e', '#2f6c18', '#86d24e'][i % 5]; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 * (hash(i) - 0.5), y - 6 - 6 * hash(i + 9)); c.stroke(); } }, [40, 40]);
  const grassM = new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.9, color: '#ffffff' });
  const stoneT = tex(256, 256, (c, w, h) => { c.fillStyle = '#9a958c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'; c.fillRect(hash(i) * w, hash(i + 7) * h, 2, 2); } for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(70,80,50,0.18)'; c.beginPath(); c.arc(hash(i + 3) * w, hash(i + 5) * h, 8 + 20 * hash(i), 0, 6.283); c.fill(); } });
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneT, bumpMap: stoneT, bumpScale: 1.5, roughness: 0.9, color: '#ffffff' });
  const steelM = new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 0.85, roughness: 0.28 });
  const brassM = new THREE.MeshStandardMaterial({ color: '#e0a84a', metalness: 1.0, roughness: 0.28, emissive: '#3a2200', emissiveIntensity: 0.25 });
  const ropeT = tex(64, 256, (c, w, h) => { c.fillStyle = '#c7a06a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a6838'; c.lineWidth = 7; for (let y = -64; y < h + 64; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 40); c.stroke(); } }, [1, 6]);
  const ropeM = new THREE.MeshStandardMaterial({ map: ropeT, roughness: 0.85, color: '#ffffff' });
  const frameWoodM = new THREE.MeshStandardMaterial({ map: grain('#7a3a1e', '40,15,5', 21), roughness: 0.75, color: '#ffffff' });

  const tuftM = new THREE.MeshStandardMaterial({ color: '#4f9a2a', roughness: 0.85 });
  const tuftGreen = (g) => { g.traverse((o) => { if (o.isMesh) o.material = tuftM; }); g.list.forEach((p, i) => { void p; void i; }); return g; };
  // ---- the GRAVE: the cut-away soil face (a hole where the casket is), the casket, grass, the cross; later the pipe and the bell
  { const k = 'grave', G = setG(k);
    const cx0 = -CK.len / 2, cx1 = CK.len / 2, cy0 = CK.y - CK.h / 2, cy1 = CK.y + CK.h / 2;
    const sh = new THREE.Shape(); sh.moveTo(-14, -9); sh.lineTo(14, -9); sh.lineTo(14, 0); sh.lineTo(-14, 0); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(cx0, cy0); hole.lineTo(cx0, cy1); hole.lineTo(cx1, cy1); hole.lineTo(cx1, cy0); hole.closePath(); sh.holes.push(hole);
    // the same face with a slot cut over the pipe (once the pipe is there)
    const sh2 = new THREE.Shape(); sh2.moveTo(-14, -9); sh2.lineTo(14, -9); sh2.lineTo(14, 0); sh2.lineTo(PIPE.x + 0.09, 0); sh2.lineTo(PIPE.x + 0.09, cy1); sh2.lineTo(PIPE.x - 0.09, cy1); sh2.lineTo(PIPE.x - 0.09, 0); sh2.lineTo(-14, 0); sh2.closePath(); sh2.holes.push(hole);
    const faceOf = (shape) => { const sg = new THREE.ShapeGeometry(shape); sg.scale(S, S, S); { const uv = sg.attributes.uv, p = sg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / S / 2.4, p.getY(i) / S / 2.4); }
      const f = new THREE.Mesh(sg, soilM); f.position.copy(at(k, 0, 0, 0)); f.receiveShadow = true; G.add(f); return f; };
    W.face0 = faceOf(sh); W.face1 = faceOf(sh2);
    soilT.repeat.set(1, 1);
    // the soil block behind the face (its top is the ground), so nothing shows through from above
    box(G, k, soilM, 28, 9, 40, 0, -4.5, -20 - CK.dep - 0.02).receiveShadow = true;
    // the grass: a thin turf layer on the cut and the lawn going back to the horizon
    const turf = box(G, k, new THREE.MeshStandardMaterial({ color: '#3f7a22', roughness: 0.9 }), 28, 0.07, 0.06, 0, -0.035, -0.03);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(400 * S, 400 * S), grassM); lawn.rotation.x = -Math.PI / 2; lawn.position.copy(at(k, 0, 0.002, -200)); lawn.receiveShadow = true; G.add(lawn);
    grassT.repeat.set(160, 160);
    { const list = []; for (let i = 0; i < 2600; i++) { const x = -6 + 12 * hash(i + 3), z = -0.05 - 5 * hash(i + 4) ** 1.4; list.push({ x: at(k, x, 0, z).x, y: 0, z: at(k, x, 0, z).z, ry: hash(i) * 6, s: 0.3 + 0.3 * hash(i + 8) }); }
      tuftGreen(pfMany('grass-tuft-62e90c', list, G)); }
    // the casket: floor, back, ends, lid (front cut away), blue satin inside, a pillow
    const cas = new THREE.Group(); G.add(cas);
    const z0 = CK.z, d = CK.dep, w = CK.wall;
    box(cas, k, woodM, CK.len, w, d, 0, cy0 + w / 2, z0);                                   // floor
    box(cas, k, woodM, CK.len, CK.h, w, 0, CK.y, z0 - d / 2 + w / 2);                        // back
    box(cas, k, woodM, w, CK.h, d, cx0 + w / 2, CK.y, z0); box(cas, k, woodM, w, CK.h, d, cx1 - w / 2, CK.y, z0);   // ends
    box(cas, k, woodM, CK.len + 0.02, 0.075, d, 0, cy1 - 0.0375, z0);                       // lid
    box(cas, k, trimM, CK.len + 0.04, 0.02, d + 0.0, 0, cy1 - 0.07, z0);                     // the lid's trim (the light seam the source shows)
    for (const sx of [cx0 + 0.01, cx1 - 0.01]) box(cas, k, trimM, 0.025, 0.2, 0.06, sx + (sx < 0 ? -0.02 : 0.02), CK.y, z0 + d / 2 - 0.05);   // brass-ish handles' plates
    // satin lining
    box(cas, k, satinM, CK.len - 2 * w, 0.03, d - w, 0, cy0 + w + 0.015, z0 + w / 2);          // mattress
    box(cas, k, satinM, CK.len - 2 * w, CK.h - 0.16, 0.02, 0, CK.y - 0.005, z0 - d / 2 + w + 0.01);   // back lining
    box(cas, k, satinM, CK.len - 2 * w, 0.02, d - w, 0, CK.ceil + 0.0, z0 + w / 2);            // under the lid
    box(cas, k, satinM, 0.02, CK.h - 0.16, d - w, cx0 + w + 0.01, CK.y - 0.005, z0 + w / 2); box(cas, k, satinM, 0.02, CK.h - 0.16, d - w, cx1 - w - 0.01, CK.y - 0.005, z0 + w / 2);
    { const pil = new THREE.Mesh(new THREE.CapsuleGeometry(0.06 * S, 0.3 * S, 6, 12), satinM); pil.rotation.x = Math.PI / 2; pil.scale.set(1.6, 1, 0.75); pil.position.copy(at(k, cx0 + qn('pilx', 0.13), cy0 + w + 0.07, z0 + 0.02)); pil.castShadow = pil.receiveShadow = true; cas.add(pil); }
    // the stone cross (on the grave, above the head end)
    { const cg = new THREE.Group(); cg.position.copy(at(k, CROSS.x, 0, CROSS.z)); cg.rotation.y = 0.18; G.add(cg);
      const b2 = (w2, h2, d2, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2 * S, h2 * S, d2 * S), stoneM); m.position.set(x * S, y * S, z * S); m.castShadow = m.receiveShadow = true; cg.add(m); return m; };
      b2(0.42, 0.16, 0.3, 0, 0.08, 0); b2(0.3, 0.1, 0.22, 0, 0.21, 0); b2(0.15, 1.0, 0.12, 0, 0.72, 0); b2(0.58, 0.14, 0.12, 0, 0.92, 0); }
    // the rig: the pipe, the bell frame, the rope, the bell (shown from the "strings" scene on)
    const rig = new THREE.Group(); G.add(rig); W.rig = rig;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * S, 0.035 * S, (0.2 - cy1) * S, 20), steelM); pipe.position.copy(at(k, PIPE.x, (0.2 + cy1) / 2, PIPE.z)); pipe.castShadow = pipe.receiveShadow = true; rig.add(pipe);
    // a slot cut into the soil face in front of the pipe (the cross-section shows it)
    const slot = new THREE.Shape(); slot.moveTo(PIPE.x - 0.09, cy1); slot.lineTo(PIPE.x + 0.09, cy1); slot.lineTo(PIPE.x + 0.09, -0.005); slot.lineTo(PIPE.x - 0.09, -0.005); slot.closePath();
    { const sm = new THREE.MeshStandardMaterial({ map: soilT, color: '#8a6a56', roughness: 1 }); const hh = -cy1, yc = cy1 / 2, dz = -PIPE.z + 0.08;
      box(rig, k, sm, 0.18, hh, 0.02, PIPE.x, yc, PIPE.z - 0.07).castShadow = false;
      for (const sx of [-1, 1]) box(rig, k, sm, 0.01, hh, dz, PIPE.x + sx * 0.09, yc, PIPE.z - 0.07 + dz / 2).castShadow = false; }
    void slot;
    // the grommet under the lid, the rope and its knot
    const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * S, 0.035 * S, 0.03 * S, 20), steelM); gr.position.copy(at(k, PIPE.x, CK.ceil - 0.015, PIPE.z)); rig.add(gr);
    W.grommet = at(k, PIPE.x, CK.ceil - 0.03, PIPE.z);
    W.ropeIn = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * S, 0.012 * S, 0.1 * S, 10), ropeM); rig.add(W.ropeIn);
    W.knot = new THREE.Mesh(new THREE.SphereGeometry(0.03 * S, 14, 10), ropeM); W.knot.scale.set(1, 1.3, 1); rig.add(W.knot);
    W.knotP = (t) => W.grommet.clone().add(M(0, -0.13 - 0.07 * (W.pullK || 0), 0));
    // the bell frame: two posts, an arched beam, the bell, a rope wheel on the right post, the rope down into the pipe
    const bf = new THREE.Group(); bf.position.copy(at(k, BELLF.x, 0, BELLF.z)); rig.add(bf);
    const fb = (w2, h2, d2, x, y, z, m = frameWoodM) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w2 * S, h2 * S, d2 * S), m); o.position.set(x * S, y * S, z * S); o.castShadow = o.receiveShadow = true; bf.add(o); return o; };
    fb(0.09, 0.95, 0.09, -0.34, 0.475, 0); fb(0.09, 0.95, 0.09, 0.34, 0.475, 0); fb(0.2, 0.05, 0.2, -0.34, 0.025, 0); fb(0.2, 0.05, 0.2, 0.34, 0.025, 0);
    { const arc = new THREE.Mesh(new THREE.TorusGeometry(0.34 * S, 0.045 * S, 10, 28, Math.PI), frameWoodM); arc.position.set(0, 0.95 * S, 0); arc.castShadow = true; bf.add(arc); }
    W.bell = new THREE.Group(); W.bell.position.set(0, 1.17 * S, 0); bf.add(W.bell);
    { const pts = [[0.0, 0.0], [0.035, 0.0], [0.07, -0.02], [0.095, -0.07], [0.105, -0.14], [0.115, -0.21], [0.14, -0.27], [0.175, -0.31], [0.18, -0.325], [0.165, -0.33]].map(([r, y]) => new THREE.Vector2(r * S, y * S));
      const bm = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ color: '#e7b257', metalness: 1, roughness: 0.25, side: THREE.DoubleSide, emissive: '#402800', emissiveIntensity: 0.3 })); bm.castShadow = true; W.bell.add(bm);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.1 * S, 0.05 * S, 0.06 * S), frameWoodM); yoke.position.y = 0.02 * S; W.bell.add(yoke);
      const hang = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * S, 0.012 * S, 0.09 * S, 8), steelM); hang.position.y = 0.075 * S; W.bell.add(hang);
      W.clapper = new THREE.Group(); W.clapper.position.y = -0.03 * S; W.bell.add(W.clapper);
      const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 0.24 * S, 8), steelM); cl.position.y = -0.12 * S; W.clapper.add(cl);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03 * S, 14, 10), steelM); ball.position.y = -0.25 * S; W.clapper.add(ball); }
    W.wheel = new THREE.Group(); W.wheel.position.set(0.47 * S, 0.86 * S, 0.075 * S); bf.add(W.wheel);
    { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13 * S, 0.018 * S, 8, 32), frameWoodM); W.wheel.add(rim);
      for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.014 * S, 0.25 * S, 0.014 * S), frameWoodM); sp.rotation.z = i * Math.PI / 6 * 2 / 2; W.wheel.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.05 * S, 12), steelM); hub.rotation.x = Math.PI / 2; W.wheel.add(hub);
      W.wheel.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
    // the rope: up from the pipe's top to the wheel's right edge, over it, and across to the bell's yoke
    { const rx = 0.60, r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01 * S, 0.01 * S, 0.66 * S, 8), ropeM); r1.position.set(rx * S, 0.53 * S, 0.075 * S); bf.add(r1);
      const ov = new THREE.Mesh(new THREE.TorusGeometry(0.135 * S, 0.01 * S, 6, 20, Math.PI), ropeM); ov.position.set(0.47 * S, 0.86 * S, 0.075 * S); bf.add(ov);
      const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * S, 0.02 * S, 0.06 * S, 8), steelM); ax.rotation.x = Math.PI / 2; ax.position.set(0.47 * S, 0.86 * S, 0.04 * S); bf.add(ax);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16 * S, 0.03 * S, 0.03 * S), frameWoodM); arm.position.set(0.41 * S, 0.86 * S, 0.0); bf.add(arm);
      const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 0.42 * S, 8), ropeM); r2.position.set(0.17 * S, 1.02 * S, 0.075 * S); r2.rotation.z = 1.2; bf.add(r2); }
    const pipeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * S, 0.04 * S, 0.04 * S, 20), steelM); pipeTop.position.copy(at(k, PIPE.x, 0.2, PIPE.z)); rig.add(pipeTop);
    W.bellTop = at(k, BELLF.x, 1.17, BELLF.z);
    // easter egg: a small brass TOY FAN TV plaque on the bell frame's left post
    { const tx = T7.canvasTex(256, 128, (c, w2, h2) => { c.fillStyle = '#b88a3c'; c.fillRect(0, 0, w2, h2); c.strokeStyle = '#6a4a18'; c.lineWidth = 8; c.strokeRect(6, 6, w2 - 12, h2 - 12); c.fillStyle = '#3a2408'; c.textAlign = 'center'; c.font = '900 46px ITTInter, Arial'; c.fillText('TOY FAN', w2 / 2, 58); c.fillText('TV', w2 / 2, 106); });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.1 * S, 0.05 * S), new THREE.MeshStandardMaterial({ map: tx, metalness: 0.5, roughness: 0.4 })); pl.position.set(-0.34 * S, 0.32 * S, 0.047 * S); bf.add(pl); }
    // lights: the warm key from the front left (a spot, shadows), a cool dim fill, warm bounce inside the casket for the close shots
    spot(k, WK, [-3.5, 4.5, 7], [0, -1.2, -0.5], qn('gkey', 260), { angle: 0.7, dist: 40 });
    point(k, WF, [3.5, 1.0, 5], qn('gfill', 4), 20);
    W.inL = new THREE.PointLight('#ffd7a8', 0, 3.5 * S, 1.6); W.inL.position.copy(at(k, -0.1, CK.y + 0.05, 0.6)); scene.add(W.inL);
  }
  // ---- the YARD: a lawn, a stone wall, the coffin standing against it (lid on a hinge), a skeleton inside, a bone in the grass
  { const k = 'yard', G = setG(k);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(300 * S, 300 * S), grassM.clone()); lawn.material.map = grassT.clone(); lawn.material.map.needsUpdate = true; lawn.material.map.repeat.set(120, 120); lawn.rotation.x = -Math.PI / 2; lawn.position.copy(at(k, 0, 0, -100)); lawn.receiveShadow = true; G.add(lawn);
    { const list = []; for (let i = 0; i < 1100; i++) { const x = -5 + 10 * hash(i + 13), z = -1.4 + 7 * hash(i + 14); list.push({ x: at(k, x, 0, z).x, y: 0, z: at(k, x, 0, z).z, ry: hash(i) * 6, s: 0.35 + 0.35 * hash(i + 18) }); } tuftGreen(pfMany('grass-tuft-62e90c', list, G)); }
    const wallT = tex(512, 256, (c, w, h) => { c.fillStyle = '#5a5a5a'; c.fillRect(0, 0, w, h); let y = 0, r = 0;
      while (y < h) { const bh = 34 + 10 * hash(r); let x = -30 * hash(r + 1); let n = 0; while (x < w) { const bw = 52 + 30 * hash(r * 13 + n); const v = 120 + 50 * hash(r * 7 + n * 3); c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(x + 3, y + 3, bw - 6, bh - 6);
        c.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 25; i++) c.fillRect(x + 3 + hash(i + n * 5 + r) * (bw - 8), y + 3 + hash(i * 3 + n + r) * (bh - 8), 3, 2); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 3, y + 3, bw - 6, 3); x += bw; n++; } y += bh; r++; } }, [4, 1.2]);
    const wallM = new THREE.MeshStandardMaterial({ map: wallT, bumpMap: wallT, bumpScale: 3, roughness: 0.9, color: '#ffffff' });
    box(G, k, wallM, 16, 1.75, 0.4, 0, 0.875, -1.8);
    box(G, k, new THREE.MeshStandardMaterial({ color: '#8a8a86', roughness: 0.9 }), 16, 0.08, 0.48, 0, 1.79, -1.8);
    // the coffin (a six-sided toe-pincher, standing): box + lid on a hinge at its left edge
    const outline = [[-0.21, 0], [0.21, 0], [0.37, 1.42], [0.25, 1.98], [-0.25, 1.98], [-0.37, 1.42]];
    const shp = (o, sc2 = 1) => { const s2 = new THREE.Shape(); o.forEach(([x, y], i) => { const px = x * sc2 * S, py = (y - 0.99) * sc2 * S + 0.99 * S; if (i) s2.lineTo(px, py); else s2.moveTo(px, py); }); s2.closePath(); return s2; };
    const coffinWood = new THREE.MeshStandardMaterial({ map: grain('#9c8670', '60,42,28', 31, 256, 512), roughness: 0.8, color: '#e2d8d0' });
    const innerWood = new THREE.MeshStandardMaterial({ map: grain('#5e4430', '30,18,8', 33, 256, 512), roughness: 0.9, color: '#ffffff' });
    const cg = new THREE.Group(); cg.position.copy(at(k, COF.x, 0.02, COF.z)); cg.rotation.x = -COF.lean; G.add(cg);
    const ring = shp(outline); ring.holes.push(new THREE.Path(shp(outline, 0.86).getPoints()));
    const walls = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.4 * S, bevelEnabled: false }), coffinWood); walls.castShadow = walls.receiveShadow = true; cg.add(walls);
    const back = new THREE.Mesh(new THREE.ExtrudeGeometry(shp(outline), { depth: 0.03 * S, bevelEnabled: false }), innerWood); back.position.z = 0.0; back.castShadow = back.receiveShadow = true; cg.add(back);
    { const fl = new THREE.Mesh(new THREE.BoxGeometry(0.4 * S, 0.06 * S, 0.37 * S), innerWood); fl.position.set(0, 0.15 * S, 0.2 * S); cg.add(fl); }
    // the skeleton, standing in it (its yard base clipped off below the coffin's floor)
    { const sk = pf('giant-yard-skeleton-770f04', { s: 1 }); const bb = new THREE.Box3().setFromObject(sk); const sc2 = 1.74 * S / (bb.max.y - bb.min.y);
      sk.scale.set(S * sc2 * 0.66, S * sc2, S * sc2 * 0.8); sk.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(sk);
      sk.position.set(-(b2.min.x + b2.max.x) / 2, 0.06 * S - b2.min.y, 0.2 * S - (b2.min.z + b2.max.z) / 2); cg.add(sk); W.skel = sk;
      cg.updateMatrixWorld(true); const pl = new THREE.Plane(); const n = v3(0, 1, 0).applyQuaternion(cg.quaternion), p0 = cg.localToWorld(v3(0, 0.185 * S, 0.2 * S)); pl.setFromNormalAndCoplanarPoint(n, p0);
      sk.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [pl]; o.material.color.lerp(new THREE.Color('#f2e6cc'), 0.3); o.castShadow = true; } }); }
    // the lid: the hinge at the coffin's left shoulder edge; the scratch marks on its inside
    W.lidHinge = new THREE.Group(); W.lidHinge.position.set(-0.37 * S, 0, 0.42 * S); cg.add(W.lidHinge);
    const scrT = tex(256, 512, (c, w, h) => { const g2 = grain('#a08a74', '60,42,28', 41, 256, 512).image; c.drawImage(g2, 0, 0, w, h);
      c.strokeStyle = 'rgba(20,10,5,0.85)'; c.lineCap = 'round';
      for (let i = 0; i < 46; i++) { const x = 40 + 176 * hash(i + 3), y = 70 + 90 * hash(i + 5), len = 40 + 70 * hash(i + 7); c.lineWidth = 2 + 3 * hash(i + 9); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 6 * (hash(i) - 0.5), y + len * 0.3, x - 8 * (hash(i + 1) - 0.5), y + len * 0.7, x + 10 * (hash(i + 2) - 0.5), y + len); c.stroke(); }
      c.strokeStyle = 'rgba(255,225,190,0.35)'; c.lineWidth = 1; for (let i = 0; i < 30; i++) { const x = 44 + 170 * hash(i + 33), y = 80 + 80 * hash(i + 35); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y + 30 + 40 * hash(i)); c.stroke(); } });
    const lidG = new THREE.ExtrudeGeometry(shp(outline), { depth: 0.04 * S, bevelEnabled: false });
    { const uv = lidG.attributes.uv, p = lidG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) / S + 0.37) / 0.74, p.getY(i) / S / 1.98); }
    const lid = new THREE.Mesh(lidG, coffinWood); lid.position.set(0.37 * S, 0, -0.02 * S); lid.castShadow = lid.receiveShadow = true; W.lidHinge.add(lid);
    // the clawed inside: a layer on the lid's inner face only (hidden by the lid from outside)
    { const ig = new THREE.ShapeGeometry(shp(outline)); const uv = ig.attributes.uv, p = ig.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) / S + 0.37) / 0.74, p.getY(i) / S / 1.98);
      const inner = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ map: scrT, roughness: 0.8, color: '#e2d8d0', side: THREE.DoubleSide })); inner.position.z = -0.003 * S; inner.receiveShadow = true; lid.add(inner); }
    // the lid's inside faces +z once it's swung 180 deg: the scratches' spot (for the camera)
    { cg.updateMatrixWorld(true); const hz = W.lidHinge.clone(); void hz; const hw = cg.localToWorld(v3(-0.37 * S, 0, 0.42 * S)); W.lidHit = hw.clone().add(M(-0.37 * Math.cos(0.19), 1.62, 0.04)); }
    // a bone in the grass
    { const bg = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: '#efe4cc', roughness: 0.6 }); const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.22 * S, 10), bm); sh2.rotation.z = Math.PI / 2; bg.add(sh2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const kn = new THREE.Mesh(new THREE.SphereGeometry(0.025 * S, 10, 8), bm); kn.position.set(sx * 0.11 * S, 0, sz * 0.018 * S); bg.add(kn); }
      bg.position.copy(at(k, -0.05, 0.03, 0.55)); bg.rotation.y = 0.6; bg.traverse((o) => { if (o.isMesh) o.castShadow = true; }); G.add(bg); }
    // easter eggs: the user's two song covers as weathered posters on the wall, right of the coffin (background only)
    { const egg = (f) => W.eggs[f];
      [['llamacorn.jpg', 1.45, 1.05, 0.06], ['roblox_song.jpg', 2.05, 0.98, -0.05]].forEach(([f, x, yy, rz]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.42 * S), new THREE.MeshStandardMaterial({ map: egg(f), roughness: 0.85, color: '#e8e0d4' }));
        m.position.copy(at(k, x, yy, -1.595)); m.rotation.z = rz; m.receiveShadow = true; G.add(m); }); }
    spot(k, WK, [3.2, 4.5, 6], [0, 0.9, -1.2], qn('ykey', 240), { angle: 0.7, dist: 40 });
    point(k, WF, [-3.5, 1.4, 4], qn('yfill', 4), 20);
  }
  // the man's mattress offset: lying, his lowest point on the mattress
  { const c = W.man; rs(c); c.root.scale.setScalar(LSC); c.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const bb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh) bb.expandByObject(o); });
    W.lieDY = Lg(0, CK.floor + 0.03, 0).y - bb.min.y; console.warn('man lying box (m) ' + JSON.stringify([bb.min.toArray(), bb.max.toArray()].map((a) => a.map((x) => +(x / S).toFixed(2)))));
    lie(c); c.head.updateMatrixWorld(true); W.headP = c.head.getWorldPosition(v3()); c.root.updateMatrixWorld(true);
    const hb = new THREE.Box3().setFromObject(c.head); W.headP = hb.getCenter(v3()); { const tb = new THREE.Box3().setFromObject(c.torso); W.chestP = tb.getCenter(v3()); W.chestP.y = tb.max.y; } console.warn('head (m) ' + JSON.stringify(W.headP.toArray().map((x) => +(x / S).toFixed(2))) + ' ceil ' + CK.ceil); }
  W.fxA = installActionFX(ctx);
  ctx.capFade = false;
  W.shots = shots();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.man.root.visible = true;
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep859 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, renderAt, 3.0, T);
}
