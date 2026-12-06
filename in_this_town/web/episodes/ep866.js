// ep866 INV-059 "Middle School Picture Day" (video-farm stories/oddtilt-originals/INV-059_middle_school_picture_day.md: one of the user's
// school hook shorts), ~27 s, 9:16, narrated by Brady J (tools/ep866/narr.py). Built like ep858.
// The gym on picture day: you (the tech trend boy) grin on the stool before the blue backdrop; the photographer (the soft trend boy)
// snaps you mid-blink and holds up the proof: possessed. A second strobe flash knocks you backward through the backdrop into an
// Egyptian pyramid's chamber; a cursed pharaoh (Sukuna in a nemes) bursts out of his gold coffin and dropkicks you through a
// booby-trapped wall (darts) onto a secret Pentagon runway. You shout, waving the glossy wallet prints; you leap into the stealth
// bomber's cockpit, take off, fly back over the school, elbow the DO NOT PRESS button; the bunker-buster drops through the gym roof
// onto the photographer's skull (impact frames) and the gymnasium's roof goes sky-high in a fireball.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/picture866.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=gym|pyr|runway|town
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as PD from '../engine/picture866.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep866';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: Q.get('youav') || 'farm_trend_street_boy', ph: Q.get('phav') || 'farm_trend_soft_boy', phar: 'farm_sukuna', ex1: 'farm_luffy', ex2: 'farm_gojo' };
const LSC = 1.1;
const VILL = ['marshal', 'bob', 'apollo'];
const G = 9.8;

// ---- light per set: the WARM look (ep850's flag recipe): a ~3200-3500 K amber key, a cooler dim fill, cream whites, exposure below 1;
// vivid and clear (no Ponlai, no haze, no bloom). Outdoor sets: bright warm daylight.
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const GYME = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5040', sunColor: WK }), sunDir: v3(0.4, 0.8, 0.5), sunI: qn('gsun', 0.6), hemiI: 0.44, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('gx', 0.95) };
const PYRE = { ...BASE, ...P({ hemiSky: '#8a90b8', hemiGround: '#6a4628', sunColor: WK }), sunDir: v3(0.3, 0.9, 0.3), sunI: qn('psun', 0.3), hemiI: 0.36, amb: 0.05, envI: 0.3, bounce: 0.3, exposure: qn('px', 1.12) };
const RWE = { ...BASE, ...P({ top: '#3a78cc', horizon: '#ffd4a0', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a5a40' }), sunDir: v3(-0.5, 0.55, 0.6), sunI: qn('rsun', 2.5), hemiI: 0.46, amb: 0.045, envI: 0.42, bounce: 0.26, exposure: qn('rx', 0.84) };
const TOWNE = { ...RWE, sunDir: v3(0.45, 0.6, 0.6), exposure: qn('tx', 0.84) };
const ENVS = { gym: GYME, pyr: PYRE, void: { ...PYRE, exposure: qn('vx', 1.0) }, runway: RWE, town: TOWNE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { gym: [0, 0], pyr: [300, 0], void: [600, 0], runway: [900, 0], town: [1900, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lv = (x, y, z) => L('void', x, y, z), Lg = (x, y, z) => L('gym', x, y, z), Lp = (x, y, z) => L('pyr', x, y, z), Lr = (x, y, z) => L('runway', x, y, z), Lt = (x, y, z) => L('town', x, y, z);
const BDZ = -3.0;                          // the backdrop's sheet (z)
const STOOL = v3(0, 0, -1.6);
const TRIPOD = v3(0.25, 0, 2.6);
const PHP = v3(0.25, 0, 3.25);              // the photographer behind the camera
const GCEIL = 8;
const PY0 = v3(0, 0, 0);                   // where you land in the chamber
const PORTAL = v3(0, 1.3, -6.9);           // the torn blue paper hole on the chamber's back wall
const SARC = v3(-3.4, 0, -0.4);            // the coffin (long along x, head at -x)
const TRAPX = 6.5;                         // the booby-trapped wall's face (x)
const RW0 = v3(0, 0, 4), RW1 = v3(4.5, 0, 4);   // runway: landing and where the skid ends
const BP = v3(26, 0, -7);                  // the bomber parked (nose +x)
const GEARH = 2.4;                         // the bomber's belly above the tarmac on its gear

// ---- helpers (ep858's)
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
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// move the root so the hips sit at p (world)
function hipsAt(c, p) { c.root.updateMatrixWorld(true); const hp = c.hips.getWorldPosition(v3()); c.root.position.add(p.clone().sub(hp)); c.root.updateMatrixWorld(true); }
// rest the lowest point of the body on a floor height (world y)
function floorAt(c, y, parts) { c.root.updateMatrixWorld(true); const bb = new THREE.Box3(); (parts || [c.root]).forEach((o) => o.traverse((m) => { if (m.isMesh && !m.userData.noBox) bb.expandByObject(m); })); c.root.position.y += y - bb.min.y; c.root.updateMatrixWorld(true); }

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    snap: inLine(0, 'snap'), picture: inLine(0, 'picture'), midblink: inLine(0, 'mid-blink'), possessed: inLine(0, 'possessed'),
    strobe: inLine(1, 'strobe'), flashes: inLine(1, 'flashes'), knocks: inLine(1, 'knocks'), backward: inLine(1, 'backward'), backdrop: inLine(1, 'backdrop'), egyptian: inLine(1, 'egyptian'), pyramid: inLine(1, 'pyramid'),
    cursed: inLine(2, 'cursed'), pharaoh: inLine(2, 'pharaoh'), dropkicks: inLine(2, 'dropkicks'), chest: inLine(2, 'chest'), booby: inLine(2, 'booby-trapped'), wall: inLine(2, 'wall'), straight: inLine(2, 'straight'), pentagon: inLine(2, 'pentagon'), runway: inLine(2, 'runway'),
    mom: inLine(3, 'mom'), forty: inLine(3, 'forty'), wallet: inLine(3, 'wallet'),
    hijack: inLine(4, 'hijack'), bomber: inLine(4, 'bomber'), fly: inLine(4, 'fly'), retakes: inLine(4, 'retakes'), accidentally: inLine(4, 'accidentally'), dropping: inLine(4, 'dropping'), buster: inLine(4, 'bunker-buster'),
    photog: inLine(4, "photographer's"), skull: inLine(4, 'skull'), blowing: inLine(4, 'blowing'), skyhigh: inLine(4, 'sky-high'),
  });
  T.click = T.snap + 0.12;                  // the first strobe pop (the mid-blink photo)
  T.flash = T.flashes + 0.05;               // the big flash (it stays white-hot through 'so bright')
  T.blast = T.knocks + 0.3;                 // knocked off the stool
  T.tear = T.backward + 0.06;               // through the backdrop
  T.landP = T.egyptian + 0.42;              // the chamber floor
  T.lid = T.cursed - 0.05;                  // the coffin lid bursts open
  T.sit = T.pharaoh + 0.05;                 // the pharaoh sits up
  T.kick = T.dropkicks + 0.16;              // the feet hit your chest
  T.leap = T.kick - 0.42;
  T.wallHit = Math.max(T.kick + 0.4, T.booby + 0.1);   // through the trap wall
  T.landR = T.straight + 0.55;              // the runway
  T.up = T.l3 - 0.3;                        // on your feet
  T.run = T.hijack - 0.1;                   // the dash for the bomber ...
  T.inCock = T.bomber + 0.15;               // ... and into the cockpit
  T.roll = T.inCock + 0.25;                 // the take-off roll
  T.oops = T.accidentally + 0.15;           // the elbow on the button
  T.drop = T.dropping + 0.05;               // the bunker-buster leaves the bay
  T.boom = T.skull + 0.06;                  // on the photographer's skull
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const g = Lg, p = Lp, r = Lr, tw = Lt;
  add('hook', () => 0, 'gym', (u) => ({ pos: g(qn('hkx', 1.5) - 0.3 * u, qn('hky', 1.75), qn('hkz', 5.4) - 1.2 * u), look: g(qn('hlx', 0.1), qn('hly', 1.05), qn('hlz', -1.6)), fov: qn('hkf', 62) }), poseGym);
  add('print', () => T.midblink - 0.1, 'gym', (u) => { const c = W.proofW(); return { pos: c.clone().add(M(qn('prx', 0.3), qn('pry', 0.05), qn('prz', -1.0) + 0.12 * u)), look: c.clone().add(M(qn('plx', 0.12), qn('ply', 0.1), 0)), fov: qn('prf', 60) }; }, poseGym);
  add('strobe', () => T.l1 - 0.04, 'gym', (u) => ({ pos: g(qn('stx', 2.6), qn('sty2', 1.5), qn('stz', 2.6) + 0.3 * u), look: g(qn('slx', -0.3), qn('sly', 1.1), qn('slz', -2.0)), fov: qn('stf', 64) }), poseGym);
  add('void', () => T.tear + 0.2, 'void', (u, t) => { const p = W.youVoid(t); return { pos: p.clone().add(M(qn('vdx', 1.2), qn('vdy', 0.5), qn('vdz', -3.2))), look: p.clone().add(M(0, 0.1, 0)), fov: qn('vdf', 68) }; }, poseVoid);
  add('pyr', () => T.egyptian - 0.12, 'pyr', (u) => ({ pos: p(qn('pyx', 3.6) - 0.4 * u, qn('pyy', 1.8), qn('pyz', 5.2)), look: p(qn('pylx', -0.4), qn('pyly', 1.2), qn('pylz', -2.2)), fov: qn('pyf', 68) }), posePyr);
  add('sarc', () => T.l2 - 0.04, 'pyr', (u) => ({ pos: p(qn('scx', 1.2) + 0.3 * u, qn('scy', 1.7), qn('scz', 5.4)), look: p(qn('sclx', -2.5), qn('scly', 1.0), qn('sclz', -0.4)), fov: qn('scf', 66) }), posePyr);
  add('kick', () => T.leap - 0.1, 'pyr', (u, t) => { const y = W.youPyr(t); const at = lp3(Lp(qn('kkax', -1.6), 1.1, 0), y.p || Lp(0, 1, 0), smooth(T.kick, T.kick + 0.4, t) * 0.7); return { pos: at.clone().add(M(qn('kkx', 0.6), qn('kky', 0.6), qn('kkz', 6.2))), look: at.clone().add(M(0, 0.1, 0)), fov: qn('kkf', 66) }; }, posePyr);
  add('trap', () => T.kick + 0.42, 'pyr', (u) => ({ pos: p(qn('tpx', 1.0), qn('tpy', 1.5), qn('tpz', 4.4)), look: p(TRAPX - 0.5, qn('tply', 1.3), 0), fov: qn('tpf', 68) }), posePyr);
  add('runway', () => T.straight - 0.02, 'runway', (u, t) => { const k = easeInOut(smooth(T.pentagon - 0.35, T.pentagon + 0.45, t)); return { pos: r(qn('rwx', -2.2) - 2 * k, qn('rwy', 1.3) + 1.2 * k, qn('rwz', 9.2) + 3 * k), look: lp3(r(qn('rwlx', 2.6), qn('rwly', 0.8), qn('rwlz', 3.4)), r(qn('rwpx', 16), qn('rwpy', 6), qn('rwpz', -30)), k), fov: qn('rwf', 66) }; }, poseRunway);
  add('angry', () => T.l3 - 0.04, 'runway', (u) => ({ pos: r(RW1.x + qn('agx', -0.9) + 0.15 * u, qn('agy', 1.5), RW1.z + qn('agz', 4.3) - 0.3 * u), look: r(RW1.x + qn('alx', 0.3), qn('aly', 1.35), RW1.z - 0.4), fov: qn('agf', 62) }), poseRunway);
  add('hijack', () => T.run, 'runway', (u) => ({ pos: r(BP.x + qn('hjx', -14), qn('hjy', 6.5), BP.z + qn('hjz', 16)), look: r(BP.x + qn('hjlx', -4), qn('hjly', 2.0), BP.z + 3), fov: qn('hjf', 64) }), poseRunway);
  add('takeoff', () => T.fly - 0.08, 'runway', (u, t) => { const b = W.bomberRW(t).p; return { pos: r(BP.x + qn('tox', 40), qn('toy', 5), BP.z + qn('toz', 22)), look: lp3(b, r(BP.x + 70, 8, BP.z), 0.15).add(M(0, 2, 0)), fov: qn('tof', 64) }; }, poseRunway);
  add('cockpit', () => T.retakes - 0.1, 'town', (u, t) => { const f = W.bomberTW(t); const s = f.seat; return { pos: s.clone().add(f.fw.clone().multiplyScalar(qn('ckd', 3.0) * S)).add(M(qn('ckx', 0.6), qn('cky', 1.35), 0)), look: s.clone().add(M(0, qn('ckly', 0.75), 0)), fov: qn('ckf', 62) }; }, poseTown);
  add('drop', () => T.dropping - 0.04, 'town', (u, t) => { const b = W.bombP(Math.max(t, T.drop)); return { pos: b.clone().add(M(qn('dpx', 3.0), lerp(-2.6, qn('dpy', 1.2), smooth(T.drop + 0.1, T.drop + 0.6, t)), qn('dpz', 5.0))), look: b.clone().add(M(0, lerp(0.3, -1.2, smooth(T.drop + 0.1, T.drop + 0.6, t)), 0)), fov: qn('dpf', 64) }; }, poseTown);
  add('skull', () => T.buster + qn('sk0', 0.35), 'gym', (u) => ({ pos: g(PHP.x + qn('skx', 1.9), qn('sky', 1.45), PHP.z + qn('skz', -1.9)), look: g(PHP.x + 0.1, qn('skly', 1.6), PHP.z), fov: qn('skf', 74) }), poseGym);
  add('boom', () => T.blowing - 0.05, 'town', (u) => ({ pos: tw(qn('bmx', 22) + 4 * u, qn('bmy', 5) + 2 * u, qn('bmz', 42) + 6 * u), look: tw(qn('bmlx', -2), qn('bmly', 13) + 6 * u, 0), fov: qn('bmf', 66) }), poseTown);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the gym
function sitStool(c, t) {
  stand(c, Lg(STOOL.x, 0, STOOL.z), 0); sitPose(c, 1, 1); hipsAt(c, Lg(STOOL.x, 0.66 + qn('sth', 0.14), STOOL.z + qn('stz0', 0.02)));
  const R = W.rightSide; for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.2 * W.sd(sd), 0.62, 0.38), v3(0.6 * W.sd(sd), -1, 0));
  void R; void t;
}
function poseGym(t) {
  const c = W.you, bd = W.bd.userData;
  W.vortex.visible = false;
  if (t < T.l4) {
    if (t < T.blast) {
      sitStool(c, t); c.torso.rotation.x = -0.03; lookAtP(c, Lg(TRIPOD.x, 1.5, TRIPOD.z), 0.8);
      if (t > T.flash) { c.torso.rotation.x = -0.18; for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.12 * W.sd(sd), 1.45, 0.42), v3(0.6 * W.sd(sd), -1, 0)); face(c, 'pain', t, 0.4, { noBlink: true }); }
      else if (t > T.flashes - 0.25) { c.torso.rotation.x = -0.12; face(c, 'nervous', t, 0.4, { noBlink: true }); }
      else face(c, t > T.click - 0.05 && t < T.click + 0.35 ? 'sleepy' : 'grin', t, 0.5, { noBlink: t > T.click - 0.05 && t < T.click + 0.35 });
    } else {   // blasted backward off the stool, through the paper
      const a = t - T.blast, u = clamp(a / (T.tear - T.blast + 0.25));
      const p0 = Lg(STOOL.x, 1.0, STOOL.z), p1 = Lg(0, 1.15, BDZ - 1.2);
      ragPose(c, lp3(p0, p1, easeOut(u)), -0.9 - 2.5 * a, 0, 0.3 * Math.sin(a * 6), t, 1);
      c.root.visible = a < 0.42; face(c, 'scream', t, 0.4, { noBlink: true });
    }
    const torn = t >= T.tear; bd.paper.visible = !torn; bd.torn.visible = torn; bd.shreds.visible = torn;
    W.vortex.visible = torn; W.vortex.rotation.z = -t * 4;
    W.stoolM.visible = true; W.stoolM.rotation.z = t > T.blast ? -Math.min(1.5, (t - T.blast) * 6) : 0; W.stoolM.position.copy(Lg(STOOL.x, 0, STOOL.z)).add(M(0, 0, t > T.blast ? -Math.min(0.5, (t - T.blast) * 2) : 0));
  } else { bd.paper.visible = false; bd.torn.visible = true; bd.shreds.visible = true; W.vortex.visible = false; W.stoolM.rotation.z = -1.5; W.stoolM.position.copy(Lg(STOOL.x, 0.2, STOOL.z - 0.5)); }
  // the strobes: a pop at the snap, the big flash
  const pop = Math.max(t > T.click ? Math.exp(-(t - T.click) * 14) : 0, t > T.flash ? 4 * Math.exp(-(t - T.flash) * 2.5) : 0, t > T.blast ? 3 * Math.exp(-(t - T.blast) * 6) : 0, t > T.flashes - 0.25 && t < T.flash ? 0.6 * smooth(T.flashes - 0.25, T.flash, t) : 0);
  for (const s of W.strobes) s.userData.bulb.emissiveIntensity = 0.25 + 9 * pop;
  W.popL.forEach((l) => { l.intensity = W.set === 'gym' ? qn('popI', 60) * pop : 0; });
  // the photographer: at the viewfinder; holds up the proof; at the end looking at it, then up
  const ph = W.ph; stand(ph, Lg(PHP.x, 0, PHP.z), Math.PI);
  const R = W.pR;
  if (t < T.midblink - 0.1) { ph.torso.rotation.x = 0.28; reach(ph, R, W.camTop.clone().add(M(-0.12, 0.0, 0.05)), v3(0.5 * W.psd(R), -1, 0)); reach(ph, 1 - R, W.camTop.clone().add(M(0.14, -0.06, 0.1)), v3(0.5 * W.psd(1 - R), -1, 0)); face(ph, 'focused', t, 0.6); W.proof.visible = false; }
  else if (t < T.l4) {
    ph.torso.rotation.x = 0.0; const up = smooth(T.midblink - 0.1, T.midblink + 0.15, t);
    reach(ph, R, lp3(L2W(ph, 0.25 * W.psd(R), 0.95, 0.2), L2W(ph, 0.12 * W.psd(R), 1.45, 0.42), up), v3(0.6 * W.psd(R), -1, 0));
    reach(ph, 1 - R, L2W(ph, 0.32 * W.psd(1 - R), 0.9, 0.05), v3(0.6 * W.psd(1 - R), -1, 0));
    W.proof.visible = true; W.proof.position.copy(handOf(ph, R)).add(M(0, 0.1, 0.02)); W.proof.rotation.set(0, Math.PI + qn('pry2', 0.0), 0); // facing the stool side (-z) ... turned below
    W.proof.rotation.y = 0; face(ph, t > T.flash ? 'shocked' : 'smug', t, 0.6);
    if (t > T.flash) { ph.torso.rotation.x = -0.1; armsUp(ph, 0.5); }
  } else {   // the end: alone with the proof, then the bomb
    const look = smooth(T.photog - 0.1, T.photog + 0.2, t);
    ph.torso.rotation.x = 0.06; reach(ph, R, L2W(ph, 0.1 * W.psd(R), 1.2, 0.38), v3(0.6 * W.psd(R), -1, 0)); reach(ph, 1 - R, L2W(ph, -0.05 * W.psd(1 - R), 1.18, 0.4), v3(0.6 * W.psd(1 - R), -1, 0));
    W.proof.visible = t < T.boom; W.proof.position.copy(handOf(ph, R)).add(M(0, 0.06, 0.03)); W.proof.rotation.set(-0.5 * (1 - look), Math.PI, 0);
    ph.neck.rotation.x = lerp(0.45, -0.7, look); face(ph, look > 0.4 ? 'terrified' : 'laugh', t, 0.6, { noBlink: look > 0.4 });
    ph.root.visible = t < T.boom;
  }
  // classmates in line
  const ex = [[W.ex1, Lg(3.4, 0, 0.2)], [W.ex2, Lg(4.4, 0, 0.5)]];
  ex.forEach(([e, p], i) => { stand(e, p, -Math.PI / 2 + 0.25 * (i ? -1 : 1)); lookAtP(e, Lg(0, 1.2, -1.6), 0.7); if (t > T.flash + 0.05 && t < T.l4) armsUp(e, 0.85); e.root.visible = t < T.l4; });
  [W.marshal, W.bob].forEach((v, i) => { v.root.visible = t < T.l4; v.root.position.copy(Lg(5.4 + i * 0.9, 0, 0.3 + 0.3 * i)); v.root.rotation.y = -Math.PI / 2 + 0.2;
    if (t > T.flash + 0.05) v.body('shock', t - T.flash, { loop: false }); else v.body(i ? 'idle' : 'talk', t + i * 0.7);
    v.face({ eyes: t > T.flash ? 'wide' : blinkEyes(t, 3 + i), talk: null }); });
  // the bunker-buster through the ceiling (the end)
  const bb = W.bbGym; bb.visible = t > T.boom - 0.3 && t < T.boom + 0.02;
  if (bb.visible) { const k = clamp((t - (T.boom - 0.3)) / 0.3); bb.position.copy(lp3(W.headPh.clone().setY(Lg(0, GCEIL + 2.5, 0).y), W.headPh.clone().add(M(0, 2.1, 0)), k)); bb.rotation.set(0, 0, 0); }
  W.ceilHole.visible = t > T.boom - 0.22;
}

// ---------------------------------------------------------------- the blue paper vortex between the gym and the pyramid
function poseVoid(t) {
  const c = W.you, p = W.youVoid(t), a = t - T.tear;
  ragPose(c, p, -1.2 - 4 * a, 0.5 + 1.5 * a, 0.4 * Math.sin(t * 3), t, 1); face(c, 'scream', t, 0.4, { noBlink: true });
  W.voidTube.rotation.y = t * 0.6;
}

// ---------------------------------------------------------------- the pyramid's chamber
function posePyr(t) {
  const c = W.you, y = W.youPyr(t), ph = W.phar;
  if (y.mode === 'fly') { ragPose(c, y.p, y.rx, 0.2, 0.3, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'flat') { stand(c, Lp(PY0.x, 0, PY0.z), 0.3); c.root.rotation.x = Math.PI / 2 - 0.02; floorAt(c, Lp(0, 0, 0).y); armsUp(c, 0.4); face(c, 'dizzy', t, 0.4, { closed: true }); }
  else if (y.mode === 'up') {
    const up = smooth(T.cursed - 0.4, T.cursed + 0.1, t);
    stand(c, Lp(PY0.x, 0, PY0.z), lerp(0.3, -Math.PI / 2 + 0.25, up)); c.root.rotation.x = (Math.PI / 2 - 0.02) * (1 - easeOut(up)); floorAt(c, Lp(0, 0, 0).y);
    c.torso.rotation.z = 0.1 * Math.sin(t * 5) * up; lookAtP(c, Lp(SARC.x, 1.3, SARC.z), 0.8 * up);
    if (t > T.sit) { armsUp(c, 0.55 * smooth(T.sit, T.sit + 0.2, t)); c.torso.rotation.x = -0.15; }
    face(c, t > T.lid ? 'terrified' : 'dizzy', t, 0.4, { noBlink: t > T.lid });
  } else { ragPose(c, y.p, -0.2, -Math.PI / 2, -1.2 - 6 * (t - T.kick), t, 1); face(c, 'pain', t, 0.4, { noBlink: true }); }
  // the coffin lid and the pharaoh
  const lid = W.sarc.userData.lid; const lo = easeOut(smooth(T.lid, T.lid + 0.3, t)); lid.rotation.z = 2.1 * lo + (lo > 0.98 ? 0.05 * Math.sin(t * 20) * Math.exp(-(t - T.lid - 0.3) * 6) : 0);
  ph.root.visible = t > T.lid - 0.05;
  const hip0 = Lp(SARC.x - 0.1, 0.58, SARC.z);
  if (t < T.leap) {
    const s = smooth(T.sit - 0.1, T.sit + 0.25, t);
    stand(ph, hip0, Math.PI / 2); ph.root.rotation.x = -Math.PI / 2 * (1 - s); ph.legs.forEach((l) => { l.rotation.x = -Math.PI / 2 * s; }); hipsAt(ph, hip0);
    if (s > 0.5) { const R = W.phR; reach(ph, R, L2W(ph, 0.32 * W.phsd(R), 1.15, 0.45), v3(0.6 * W.phsd(R), -1, 0)); reach(ph, 1 - R, L2W(ph, 0.32 * W.phsd(1 - R), 1.15, 0.45), v3(0.6 * W.phsd(1 - R), -1, 0)); }
    lookAtP(ph, Lp(PY0.x, 1.2, PY0.z), s);
  } else if (t < T.kick + 0.12) {   // the leap: an arc, turning horizontal, feet first at your chest
    const u = clamp((t - T.leap) / (T.kick - T.leap)), turn = easeInOut(clamp(u * 1.6));
    const tgt = W.chestP.clone().add(M(-1.05, 0, 0)), top = lp3(hip0, tgt, 0.5).add(M(0, 1.3, 0));
    const q = (1 - u) * (1 - u), p = hip0.clone().multiplyScalar(q).add(top.clone().multiplyScalar(2 * u * (1 - u))).add(tgt.clone().multiplyScalar(u * u));
    stand(ph, hip0, Math.PI / 2); ph.root.rotation.set(0, Math.PI / 2, 0); ph.root.rotation.order = 'YXZ';
    ph.root.rotation.x = -Math.PI / 2 * turn;   // tipping back: feet come forward (+x)
    ph.legs.forEach((l) => { l.rotation.x = -0.15 * turn; }); for (const s2 of [0, 1]) { ph.arms[s2].quaternion.identity(); ph.arms[s2].rotation.set(2.6 * turn, 0, ph.sx[s2] * 0.5); }
    hipsAt(ph, p);
  } else {   // lands, crouched, pointing
    const p = W.chestP.clone().add(M(-1.3, 0, 0)).setY(Lp(0, 0, 0).y);
    stand(ph, p, Math.PI / 2); sitPose(ph, 0.35, 1); floorAt(ph, Lp(0, 0, 0).y, ph.legs); const R = W.phR; reach(ph, R, L2W(ph, 0.1 * W.phsd(R), 1.4, 0.7), v3(0.6 * W.phsd(R), -1, 0));
  }
  // nemes and collar ride the pharaoh's head and torso
  ph.root.updateMatrixWorld(true);
  { const hb = W.headBox(ph); W.nemes.visible = ph.root.visible; W.nemes.position.set((hb.min.x + hb.max.x) / 2, (hb.min.y + hb.max.y) / 2 + 0.03 * S, (hb.min.z + hb.max.z) / 2); W.nemes.quaternion.copy(ph.head.getWorldQuaternion(new THREE.Quaternion())); W.nemes.scale.setScalar(W.nemSc);
    const q = ph.torso.getWorldQuaternion(new THREE.Quaternion()), n = ph.neck.getWorldPosition(v3()); W.collar.visible = ph.root.visible; W.collar.position.copy(n).add(v3(0, -0.06 * S, 0).applyQuaternion(q)); W.collar.quaternion.copy(q); W.collar.scale.setScalar(W.colSc); }
  // the trap wall's centre block breaks
  W.trapBlock.visible = t < T.wallHit;
}

// ---------------------------------------------------------------- the runway
function poseRunway(t) {
  const c = W.you, y = W.youRW(t);
  if (y.mode === 'fly') { ragPose(c, y.p, y.rx, Math.PI / 2, 0.3, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'skid') { stand(c, y.p, Math.PI / 2); c.root.rotation.x = -Math.PI / 2 + 0.05; floorAt(c, Lr(0, 0, 0).y); armsUp(c, 0.8); c.legs[0].rotation.x = 0.3; face(c, 'pain', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'angry') {
    const up = smooth(T.up, T.up + 0.25, t); stand(c, Lr(RW1.x, 0, RW1.z), lerp(Math.PI / 2, qn('agyaw', 0.2), up)); c.root.rotation.x = (-Math.PI / 2 + 0.05) * (1 - easeOut(up)); floorAt(c, Lr(0, 0, 0).y);
    const ang = t > T.l3 && t < T.e3 + 0.1, pump = Math.sin(t * 15) * 0.1, R = W.rightSide;
    if (up > 0.6) { c.torso.rotation.x = ang ? -0.12 : 0; reach(c, R, L2W(c, 0.28 * W.sd(R), 1.72 + (ang ? pump : 0), 0.32), v3(0.5 * W.sd(R), -1, 0.2)); reach(c, 1 - R, L2W(c, 0.3 * W.sd(1 - R), 1.0 + (ang ? -pump : 0), 0.3), v3(0.6 * W.sd(1 - R), -1, -0.2)); }
    W.sheet.visible = up > 0.6; W.sheet.position.copy(handOf(c, R)).add(M(0, 0.17, 0.02)); W.sheet.rotation.set(0, c.root.rotation.y + 0.15 * Math.sin(t * 9), 0.08 * Math.sin(t * 13));
    lookAtP(c, W.camPos, 0.6); face(c, ang ? 'fury' : 'angry', t, 0.4, { noBlink: ang });
  } else if (y.mode === 'run') { stand(c, y.p, y.yaw); runPose(c, t, 15, 1, 0.35); face(c, 'fury', t, 0.4); W.sheet.visible = false; }
  else if (y.mode === 'jump') { stand(c, y.p, y.yaw); c.legs.forEach((l, i) => { l.rotation.x = -0.9 + 0.3 * i; }); c.knee.forEach((n) => { n.rotation.x = 1.2; }); armsUp(c, 0.7); hipsAt(c, y.p); face(c, 'grin', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'seat') { seatIn(c, W.bomb, t); }
  else c.root.visible = false;
  if (y.mode !== 'angry') W.sheet.visible = false;
  // the bomber: parked, rolling, airborne
  const b = W.bomberRW(t); W.bomb.position.copy(b.p); W.bomb.rotation.set(b.pitch, Math.PI / 2, 0, 'YXZ'); W.bomb.rotation.order = 'YXZ'; W.bomb.rotation.set(-b.pitch, Math.PI / 2, 0); W.bomb.updateMatrixWorld(true);
  W.gear.forEach((gx) => { gx.visible = b.gear; }); W.bomb.userData.canopy.visible = t > T.inCock - 0.05;
  W.bomb.userData.glow.color.set(t > T.roll ? '#ffd090' : '#a05a30');
  // Apollo by the bomber
  const ap = W.apollo; ap.root.visible = true; ap.root.position.copy(Lr(BP.x - 9, 0, BP.z + 6.5)); ap.root.rotation.y = -0.6;
  if (t > T.landR) ap.body(t > T.run ? 'shock' : 'point', t - T.landR, { loop: false }); else ap.body('idle', t); ap.face({ eyes: t > T.landR ? 'wide' : blinkEyes(t, 2), talk: null });
}
// you in the bomber's seat (the bomber group posed first)
function seatIn(c, bom, t) {
  bom.updateMatrixWorld(true); const s = bom.userData.seat.getWorldPosition(v3()), q = bom.getWorldQuaternion(new THREE.Quaternion());
  const yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  stand(c, s, yaw.y); c.root.rotation.x = yaw.x; sitPose(c, 1, 1); hipsAt(c, s.clone().add(v3(0, qn('seh', 0.12) * S, 0).applyQuaternion(q)));
  const R = W.rightSide, fwd = v3(0, 0, 1).applyQuaternion(q);
  const stick = bom.userData.stick.getWorldPosition(v3()).add(M(0, 0.25, 0));
  reach(c, 1 - R, stick, v3(0.6 * W.sd(1 - R), -1, 0));
  const btn = bom.userData.button.getWorldPosition(v3());
  if (t > T.oops - 0.35 && t < T.oops + 0.6) { const k = smooth(T.oops - 0.35, T.oops, t); reach(c, R, lp3(L2W(c, 0.5 * W.sd(R), 1.25, 0.55), btn.clone().add(M(0, 0.1, 0)), k), v3(0.8 * W.sd(R), -0.2, -0.4)); }
  else if (t > T.retakes - 0.1 && t < T.oops - 0.35) reach(c, R, L2W(c, 0.25 * W.sd(R), 1.6, 0.6), v3(0.6 * W.sd(R), -1, 0));
  else reach(c, R, stick.clone().add(fwd.clone().multiplyScalar(-0.05 * S)), v3(0.6 * W.sd(R), -1, 0));
  bom.userData.button.material.emissiveIntensity = t > T.oops ? 2.5 + Math.sin(t * 30) : 0.6;
  face(c, t > T.oops ? 'shocked' : t > T.retakes - 0.1 ? 'grin' : 'smug', t, 0.4, { noBlink: t > T.oops });
  lookAtP(c, t > T.oops + 0.1 ? btn : s.clone().add(fwd.clone().multiplyScalar(10 * S)), 0.7);
}

// ---------------------------------------------------------------- the town (the flight back, the blast)
function poseTown(t) {
  const f = W.bomberTW(t); W.bomb.position.copy(f.p); W.bomb.rotation.set(0, f.yaw, f.bank, 'YXZ'); W.bomb.updateMatrixWorld(true);
  W.gear.forEach((gx) => { gx.visible = false; }); W.bomb.userData.canopy.visible = true; W.bomb.userData.glow.color.set('#ffd090');
  const op = smooth(T.drop - 0.35, T.drop - 0.05, t); W.bomb.userData.doors.forEach((d, i) => { d.rotation.z = (i ? -1 : 1) * 1.5 * op; });
  seatIn(W.you, W.bomb, t);
  const bb = W.bbFall; bb.visible = t > T.drop - 0.3 && t < T.boom;
  if (bb.visible) { const p = W.bombP(t); bb.position.copy(p); const v = W.bombV(t); bb.quaternion.setFromUnitVectors(v3(0, -1, 0), v.clone().normalize()); }
  // the gym: whole, then the roof goes sky-high and the walls char
  const gy = W.gymB.userData, a = t - T.boom;
  if (a > 0) { gy.roof.position.set(0, gy.size[1] + 14 * a + 4 * a * a, 0); gy.roof.rotation.set(0.35 * a, 0.2 * a, 0.5 * a); } else { gy.roof.position.set(0, gy.size[1], 0); gy.roof.rotation.set(0, 0, 0); }
  W.charGym(a > 0 ? 1 : 0);
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  if (W.set === 'gym' && t < T.l4) {
    if (t > T.tear) { const hp = Lg(0, 1.15, BDZ); for (let j = 0; j < 40; j++) { const th = hash(j + 3) * 6.283; dbr.push({ t0: T.tear, pos: hp.clone().add(M(Math.cos(th) * 0.5, Math.sin(th) * 0.6, 0)), vel: M(Math.cos(th) * 1.5, 1.5 + 2 * hash(j), -1.5 + 3 * hash(j + 1)), dur: 2.5, size: (0.05 + 0.08 * hash(j + 2)) * S, sx: 1, sy: 0.05, sz: 1, color: j % 3 ? PD.BLUE : '#7aa8f0', spin: 7, floor: Lg(0, 0.02, 0).y, g: G * S }); } }
    if (t > T.flash) for (let j = 0; j < 30; j++) { const th = hash(j + 33) * 6.283; sp.push({ t0: T.flash + (j % 6) * 0.01, pos: W.strobes[1].userData.head.getWorldPosition(v3()), vel: M(Math.cos(th) * 3, 1 + 3 * hash(j), Math.sin(th) * 3), dur: 0.5, size: 0.008 * S, color: '#fff6e0', streak: 0.03 }); }
  }
  if (W.set === 'gym' && t >= T.l4) {   // the ceiling breaks, then the blast
    if (t > T.boom - 0.22) { const hp = W.headPh.clone().setY(Lg(0, GCEIL, 0).y); for (let j = 0; j < 40; j++) { const th = hash(j + 3) * 6.283; dbr.push({ t0: T.boom - 0.22, pos: hp.clone().add(M(Math.cos(th) * 0.8, 0, Math.sin(th) * 0.8)), vel: M(Math.cos(th) * 1.5, -2 - 3 * hash(j), Math.sin(th) * 1.5), dur: 3, size: (0.08 + 0.15 * hash(j + 2)) * S, sx: 1, sy: 0.3, sz: 1, color: j % 2 ? '#e8e2d4' : '#9aa3ad', spin: 6, floor: Lg(0, 0.02, 0).y, g: G * S }); } }
    if (t >= T.boom) { const p = W.headPh; for (let j = 0; j < 90; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, s2 = 4 + 8 * hash(j + 5);
      fl.push({ t0: T.boom + hash(j + 6) * 0.08, pos: p.clone(), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 + 2, Math.sin(th) * Math.cos(ph) * s2), dur: 0.7 + 0.5 * hash(j + 7), size: (1.0 + 1.2 * hash(j + 8)) * S, grow: 1.3, rot: hash(j) * 6, rise: 1.2 * S, gain: 1.0 }); } }
  }
  if (W.set === 'void') { for (let j = 0; j < 60; j++) { const per = 0.6 + 0.5 * hash(j), t0 = t - ((t + hash(j + 1) * per) % per), a = hash(j + 2) * 6.283, r = 0.6 + 2.2 * hash(j + 3);
      dbr.push({ t0, pos: W.youVoid(t0).clone().add(M(Math.cos(a) * r, Math.sin(a) * r, -6 - 4 * hash(j + 4))), vel: M(0, 0, 14), dur: per, size: (0.12 + 0.12 * hash(j + 5)) * S, sx: 1, sy: 0.04, sz: 1.2, color: j % 3 ? PD.BLUE : '#8ab4f4', spin: 5, floor: -1e9, g: 0 }); } }
  if (W.set === 'pyr') {
    // darts out of the side wall across your path
    if (t > T.booby - 0.05) for (let j = 0; j < 10; j++) { const t0 = T.booby - 0.05 + (j % 5) * 0.06; if (t0 > t) continue; dbr.push({ t0, pos: Lp(4.2 + (j % 3) * 0.6, 0.9 + (j % 2) * 0.6, -6.9), vel: M(0.3 * (hash(j) - 0.5), 0.2, 16), dur: 1.0, size: 0.12 * S, sx: 0.08, sy: 0.08, sz: 1.6, color: j % 2 ? '#2a1a10' : '#e8e0cc', spin: 0, floor: -1e9, g: 0 }); }
    // torch flames
    for (const tp of W.torchP) for (let j = 0; j < 4; j++) { const per = 0.35, t0 = t - ((t + hash(j) * per) % per); fl.push({ t0, pos: tp.clone().add(M((hash(j + 1) - 0.5) * 0.06, 0, 0)), vel: M(0, 0.6, 0), dur: per, size: 0.22 * S, grow: 0.5, rot: hash(j) * 6, rise: 0.4 * S, gain: 0.7 }); }
    if (t > T.landP) for (let j = 0; j < 14; j++) dl.push({ t0: T.landP + (j % 3) * 0.02, pos: Lp(PY0.x, 0.1, PY0.z), vel: M((hash(j) - 0.5) * 2.4, 0.8 + hash(j + 1), (hash(j + 2) - 0.5) * 1.6), dur: 1.1, size: 0.45 * S, grow: 2, alpha: 0.45, color: '#c9a878' });
    if (t > T.lid) { for (let j = 0; j < 26; j++) { const per = 1.4, t0 = Math.max(T.lid, t - ((t + hash(j) * per) % per)); sm.push({ t0, pos: Lp(SARC.x + (hash(j + 1) - 0.5) * 1.8, 0.7, SARC.z + (hash(j + 2) - 0.5) * 0.5), vel: M((hash(j + 3) - 0.5) * 0.4, 0.7, (hash(j + 4) - 0.5) * 0.4), dur: per, size: 0.45 * S, grow: 1.6, alpha: 0.32, color: j % 2 ? '#7dff6a' : '#9a5aff' }); } }
    if (t > T.kick - 0.02 && t < T.kick + 0.6) for (let j = 0; j < 36; j++) { const a = hash(j + 7) * 6.283; sp.push({ t0: T.kick + (j % 6) * 0.01, pos: W.chestP, vel: M(2 + Math.cos(a) * 2, 1 + hash(j) * 2.5, Math.sin(a) * 2), dur: 0.35, size: 0.007 * S, color: '#fff2c0', streak: 0.02 }); }
    if (t > T.wallHit - 0.02) { for (let j = 0; j < 90; j++) { const th = hash(j + 13) * 6.283, s2 = 2 + 6 * hash(j + 14); dbr.push({ t0: T.wallHit, pos: Lp(TRAPX, 1.3 + (hash(j) - 0.5) * 2, (hash(j + 1) - 0.5) * 2), vel: M(3 + s2, Math.sin(th) * s2 * 0.6 + 1, Math.cos(th) * s2 * 0.6), dur: 3, size: (0.1 + 0.18 * hash(j + 2)) * S, sx: 1, sy: 0.7, sz: 1.2, color: j % 3 ? '#c89c62' : '#d6b07a', spin: 6, floor: Lp(0, 0.04, 0).y, g: G * S }); }
      for (let j = 0; j < 16; j++) dl.push({ t0: T.wallHit + (j % 4) * 0.02, pos: Lp(TRAPX, 1.2, 0), vel: M(-1.5 + 3 * hash(j), 0.5 + hash(j + 1), (hash(j + 2) - 0.5) * 3), dur: 1.3, size: 0.7 * S, grow: 2.2, alpha: 0.5, color: '#d8bc90' }); }
  }
  if (W.set === 'runway') {
    if (t > T.landR && t < T.landR + 0.8) { const y = W.youRW(Math.min(t, T.landR + 0.5)); for (let j = 0; j < 50; j++) { const t0 = T.landR + j * 0.01; if (t0 > t) break; const pp = W.youRW(t0).p || Lr(RW1.x, 0, RW1.z); sp.push({ t0, pos: pp.clone().setY(Lr(0, 0.05, 0).y), vel: M(-2 - 3 * hash(j), 1 + 2 * hash(j + 1), (hash(j + 2) - 0.5) * 3), dur: 0.4, size: 0.008 * S, color: '#ffd27a', streak: 0.03 }); } void y; }
    if (t > T.landR) for (let j = 0; j < 12; j++) dl.push({ t0: T.landR + (j % 4) * 0.08, pos: Lr(RW0.x + j * 0.35, 0.2, RW0.z), vel: M((hash(j) - 0.5) * 1.6, 0.6 + hash(j + 1), (hash(j + 2) - 0.5) * 1.2), dur: 1.3, size: 0.55 * S, grow: 2.2, alpha: 0.4, color: '#b8b4ac' });
    if (t > T.roll) { const b = W.bomberRW(t); for (let j = 0; j < 30; j++) { const per = 0.5, t0 = t - ((t + hash(j) * per) % per); if (t0 < T.roll) continue; const p = W.bomberRW(t0).p; dl.push({ t0, pos: p.clone().add(M(-6, 0.6 - (b.gear ? GEARH : 0), (hash(j + 1) - 0.5) * 8)).setY(Math.max(Lr(0, 0.3, 0).y, p.y - GEARH * S)), vel: M(-6, 0.8, (hash(j + 2) - 0.5) * 2), dur: per, size: 0.9 * S, grow: 2.5, alpha: 0.25, color: '#d8d2c8' }); } }
  }
  if (W.set === 'town') {
    if (t >= T.boom) { const p = Lt(0, 6, 0);
      for (let j = 0; j < 130; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, s2 = 8 + 16 * hash(j + 5);
        fl.push({ t0: T.boom + hash(j + 6) * 0.15, pos: p.clone(), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 * 1.4 + 6, Math.sin(th) * Math.cos(ph) * s2), dur: 1.0 + 0.8 * hash(j + 7), size: (3 + 3 * hash(j + 8)) * S, grow: 1.3, rot: hash(j) * 6, rise: 3 * S, gain: 1.0 }); }
      for (let j = 0; j < 50; j++) sm.push({ t0: T.boom + 0.15 + j * 0.02, pos: p.clone().add(M((hash(j) - 0.5) * 8, 0, (hash(j + 1) - 0.5) * 6)), vel: M((hash(j + 2) - 0.5) * 2, 12 + 4 * hash(j + 3), (hash(j + 4) - 0.5) * 2), dur: 2.6, size: (4 + 3 * hash(j + 5)) * S, grow: 1.5, alpha: 0.85, color: j % 3 ? '#2e2a28' : '#4a4440' });
      for (let j = 0; j < 160; j++) { const th = hash(j + 23) * 6.283, s2 = 8 + 18 * hash(j + 25); dbr.push({ t0: T.boom, pos: p.clone().add(M(Math.cos(th) * 4, 2 * hash(j), Math.sin(th) * 4)), vel: M(Math.cos(th) * s2, 10 + 18 * hash(j + 26), Math.sin(th) * s2), dur: 5, size: (0.25 + 0.5 * hash(j + 27)) * S, sx: 1, sy: 0.6, sz: 1, color: j % 3 ? '#b4523a' : j % 5 ? '#9aa3ad' : '#c8a060', spin: 8, floor: Lt(0, 0.05, 0).y, g: G * S }); }
      for (let j = 0; j < 60; j++) { const th = hash(j + 33) * 6.283; sp.push({ t0: T.boom + (j % 12) * 0.02, pos: p, vel: M(Math.cos(th) * (8 + 8 * hash(j)), 8 + 12 * hash(j + 1), Math.sin(th) * (8 + 8 * hash(j))), dur: 1.2, size: 0.02 * S, color: j % 2 ? '#ffd27a' : '#fff2c0', streak: 0.04 }); } }
  }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = W.set === 'runway' || W.set === 'town';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  if (W.set === 'void') W.voidL.position.copy(W.youVoid(t)).add(M(0, 0, -6));
  if (W.set === 'pyr') W.torchL.forEach((l, i) => { l.intensity *= 1 + 0.12 * Math.sin(t * 17 + i * 2) + 0.08 * Math.sin(t * 29 + i); });
  if (W.set === 'runway' || W.set === 'town') { W.bomb.visible = true; }
  if (W.set === 'gym') { W.bd.visible = true; W.stoolM.visible = true; }
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  W.camPos = s0.f(u, t).pos;
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const n = W.shName;
  const shake = n === 'strobe' && t > T.flash ? 0.8 * Math.exp(-(t - T.flash) * 4) : n === 'kick' && t > T.kick ? 0.9 * Math.exp(-(t - T.kick) * 5) : n === 'trap' && t > T.wallHit ? 0.7 * Math.exp(-(t - T.wallHit) * 4)
    : n === 'runway' && t > T.landR ? 0.6 * Math.exp(-(t - T.landR) * 5) : n === 'takeoff' ? 0.25 : n === 'skull' && t > T.boom ? 1.2 : n === 'boom' ? 0.9 * Math.exp(-(t - T.blowing) * 1.5) : n === 'cockpit' ? 0.12 : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  ctx.sky.mesh.position.copy(cam.position);
  // the proof faces the camera in its insert
  if (n === 'print') { W.proof.lookAt(cam.position); W.proof.updateMatrixWorld(true); }
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, Math.min(12 * S, sh.pos.distanceTo(sh.look)));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const out = W.set === 'runway' || W.set === 'town'; W.rimP.intensity = qn('rimp', out ? 0.7 : 1.3); W.rimC.intensity = qn('rimc', out ? 0.7 : 1.3); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, k = 2) => t >= a && t < a + k / 60;
  if (n === 'hook' && t > T.click && t < T.click + 0.25) flash = 0.35 * Math.exp(-(t - T.click) * 14);
  if (n === 'print') afx = { focus: 0.35 * smooth(T.midblink, T.possessed, t), cx: 0.5, cy: 0.45 };
  if (n === 'strobe') { if (t > T.flashes - 0.25 && t < T.flash) afx = { focus: 0.5 * smooth(T.flashes - 0.25, T.flash, t), cx: 0.45, cy: 0.5 };
    if (imp(T.blast, 2)) afx = { impact: 1, cx: 0.45, cy: 0.45 }; else if (imp(T.blast + 2 / 60, 2)) afx = { impact: 2, cx: 0.45, cy: 0.45 }; else if (t > T.blast) afx = { streak: 0.7 * Math.exp(-(t - T.blast) * 2), angle: 0.2 }; else if (t > T.flash) afx = { focus: 0.4, cx: 0.45, cy: 0.5 };
    if (t >= T.flash) flash = Math.max(0.85 * Math.exp(-(t - T.flash) * 2.2), t > T.blast + 4 / 60 ? 0.6 * Math.exp(-(t - T.blast - 4 / 60) * 6) : 0); shock(T.flash + 0.03, W.strobes[1].userData.head.getWorldPosition(v3()), 0.06, 0.5); shock(T.blast + 0.03, W.you.hips.getWorldPosition(v3()), 0.05, 0.4); }
  if (n === 'void') afx = { streak: 0.7, angle: 1.57 };
  if (n === 'pyr') { if (imp(T.landP, 1)) afx = { impact: 2, cx: 0.5, cy: 0.6 }; else if (t < T.landP) afx = { streak: 0.5, angle: 0.3 }; }
  if (n === 'sarc' && t > T.lid) afx = { focus: 0.35, cx: 0.4, cy: 0.5 };
  if (n === 'kick') { if (imp(T.kick, 2)) afx = { impact: 1, cx: 0.5, cy: 0.45 }; else if (imp(T.kick + 2 / 60, 2)) afx = { impact: 2, cx: 0.5, cy: 0.45 }; else if (t > T.kick) afx = { streak: 0.7 * Math.exp(-(t - T.kick) * 2.5), angle: 0 }; else afx = { focus: 0.45, cx: 0.5, cy: 0.45 }; shock(T.kick + 0.03, W.chestP, 0.06, 0.4); }
  if (n === 'trap') { if (imp(T.wallHit, 1)) afx = { impact: 2, cx: 0.65, cy: 0.5 }; else afx = { streak: 0.5, angle: 0 }; }
  if (n === 'runway') { if (imp(T.landR, 1)) afx = { impact: 2, cx: 0.5, cy: 0.6 }; else if (t < T.landR) afx = { streak: 0.55, angle: 0.4 }; }
  if (n === 'angry') afx = { focus: t > T.l3 ? 0.5 : 0, cx: 0.5, cy: 0.5 };
  if (n === 'hijack') afx = { streak: t > T.run ? 0.35 : 0, angle: 0 };
  if (n === 'takeoff') afx = { streak: 0.5 * smooth(T.roll, T.roll + 0.6, t), angle: 0 };
  if (n === 'cockpit') { afx = t > T.oops ? { focus: 0.55, cx: 0.5, cy: 0.5 } : { streak: 0.45, angle: 0 }; }
  if (n === 'drop') afx = { streak: 0.6, angle: 1.57 };
  if (n === 'skull') { if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.5, cy: 0.35 }; else if (imp(T.boom + 2 / 60, 2)) afx = { impact: 2, cx: 0.5, cy: 0.35 }; else if (t < T.boom) afx = { focus: 0.55 * smooth(T.photog, T.boom, t), cx: 0.5, cy: 0.35 }; flash = t >= T.boom + 4 / 60 ? 0.6 * Math.exp(-(t - T.boom - 4 / 60) * 8) : 0; }
  if (n === 'boom') { shock(T.blowing, Lt(0, 8, 0), 0.08, 0.7); afx = { focus: 0.5 * Math.exp(-(t - T.blowing) * 1.5), cx: 0.5, cy: 0.5 }; }
  W.boomL.intensity = (W.set === 'town' || W.set === 'gym') && t > T.boom ? qn('boomL', 45) * Math.exp(-(t - T.boom) * 1.2) : 0; W.boomL.position.copy(W.set === 'gym' ? W.headPh : Lt(0, 10, 0));
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: Math.max(0, flash), flashColor: '#fff6ea', shadowSpan: W.set === 'town' ? 70 : W.set === 'runway' ? 50 : W.set === 'gym' ? 10 : 12, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'scream', 'grin', 'sleepy', 'dizzy', 'pain', 'terrified', 'laugh', 'angry', 'fury', 'blink']);
  const PFS = ['bleacher-stand-run-1627c2', 'basketball-backboard-2624e9', 'gym-floor-mat-d148b7', '35-mm-reflex-camera-dc12e7', 'wall-torch-sconce-6ddb52', 'stone-sarcophagus-cc96a4',
    'runway-edge-light-run-ebe7e1', 'floodlight-mast-45d1a3', 'public-school-19ade5', 'oak-tree-50ee7c', 'broadleaf-oak-997c22', 'yellow-school-bus-0fd3b6'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.ph = mk(AV.ph, true); W.phar = mk(AV.phar, false); W.ex1 = mk(AV.ex1, false); W.ex2 = mk(AV.ex2, false);
  U.skinGlow = 0.1;
  W.cast = [W.you, W.ph, W.phar, W.ex1, W.ex2];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.pL = W.ph.sx[0] > 0 ? 0 : 1; W.pR = 1 - W.pL; W.psd = (s) => (s === W.pL ? 1 : -1);
  W.phL = W.phar.sx[0] > 0 ? 0 : 1; W.phR = 1 - W.phL; W.phsd = (s) => (s === W.phL ? 1 : -1);
  W.headBox = (c) => { const b = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !o.userData.noBox) b.expandByObject(o); }); return b; };
  W.torsoBox = (c) => { const b = new THREE.Box3(); c.torso.children.forEach((o) => { if (o.isMesh && !o.userData.noBox) b.expandByObject(o); }); return b; };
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
  const vortexTex = () => T7.canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,190,90,1)'); g.addColorStop(0.75, 'rgba(120,60,20,1)'); g.addColorStop(1, 'rgba(40,20,10,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(255,230,160,0.8)'; c.lineWidth = 5; for (let a = 0; a < 3; a++) { c.beginPath(); for (let i = 0; i < 120; i++) { const r = i / 120 * 118, th = i * 0.12 + a * 2.09; c.lineTo(128 + Math.cos(th) * r, 128 + Math.sin(th) * r); } c.stroke(); } });
  // ---- the GYM: a maple court, bleachers, a backboard, a PICTURE DAY banner; the backdrop, stool, strobes, the camera on its tripod
  { const k = 'gym'; setG(k);
    const fl = tex(512, 512, (c, w, h) => { c.fillStyle = '#d8a86a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,220,170' : '150,90,40'},0.18)`; c.fillRect(0, i * 16, w, 15); } for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(120,70,30,0.15)'; c.fillRect(hash(i + 5) * w, Math.floor(hash(i + 6) * 32) * 16, 40 + 60 * hash(i), 1); } }, [10, 6]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.28 }), 40, 26, 0, 0, 1);
    const ln = new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.4 }); for (const [w, d, x, z] of [[40, 0.06, 0, 8.5], [0.06, 26, 9, 1], [0.06, 26, -9, 1]]) plane(k, ln, w, d, x, 0.004, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.75 * S, 1.8 * S, 48), new THREE.MeshStandardMaterial({ color: '#2a5a9a', roughness: 0.4 })); ring.rotation.x = -Math.PI / 2; ring.position.copy(at(k, 9, 0.005, 1)); W.sets[k].add(ring);
    const wm = new THREE.MeshStandardMaterial({ color: '#efe3c8', roughness: 0.9 }), wb = new THREE.MeshStandardMaterial({ color: '#2a5a9a', roughness: 0.7 });
    box(k, wm, 40, GCEIL, 0.2, 0, GCEIL / 2, -7.2); box(k, wm, 40, GCEIL, 0.2, 0, GCEIL / 2, 12); box(k, wm, 0.2, GCEIL, 20, -18, GCEIL / 2, 2); box(k, wm, 0.2, GCEIL, 20, 18, GCEIL / 2, 2);
    box(k, wb, 40, 1.2, 0.22, 0, 0.6, -7.1); box(k, wb, 0.22, 1.2, 20, 17.9, 0.6, 2); box(k, wb, 0.22, 1.2, 20, -17.9, 0.6, 2);
    const ceil = box(k, new THREE.MeshStandardMaterial({ color: '#e8e2d4', roughness: 0.9 }), 40, 0.15, 20, 0, GCEIL, 2); void ceil;
    for (let x = -16; x <= 16; x += 4) box(k, new THREE.MeshStandardMaterial({ color: '#5a6068', roughness: 0.5, metalness: 0.5 }), 0.25, 0.5, 20, x, GCEIL - 0.3, 2);
    const pan = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffe2b8', emissiveIntensity: 0.8 }); for (const x of [-10, -2, 6]) for (const z of [-3, 4]) box(k, pan, 1.0, 0.1, 1.0, x, GCEIL - 0.6, z);
    pfAt('bleacher-stand-run-1627c2', k, -9, 0, -5.6, { ry: 0 }); pfAt('bleacher-stand-run-1627c2', k, 9, 0, -5.6, { ry: 0 });
    pfAt('basketball-backboard-2624e9', k, 17.7, 2.9, 1, { ry: -Math.PI / 2 });
    pfAt('gym-floor-mat-d148b7', k, -6, 0, 2, { ry: 0.3 });
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(7 * S, 1.3 * S), new THREE.MeshStandardMaterial({ map: T7.canvasTex(1024, 190, (c, w, h) => { c.fillStyle = '#f2c81a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f3f9a'; c.font = '900 120px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PICTURE DAY!', w / 2, h / 2 + 6); c.fillStyle = '#d8283a'; c.beginPath(); c.arc(70, h / 2, 40, 0, 7); c.arc(w - 70, h / 2, 40, 0, 7); c.fill(); }), roughness: 0.7 }));
    ban.position.copy(at(k, 0, 5.4, -7.08)); W.sets[k].add(ban);
    W.bd = PD.backdrop(3.4, 3.0); W.bd.position.copy(at(k, 0, 0, BDZ)); W.sets[k].add(W.bd);
    W.vortex = new THREE.Mesh(new THREE.CircleGeometry(0.62 * S, 32), new THREE.MeshBasicMaterial({ map: vortexTex(), transparent: true, depthWrite: false, toneMapped: false })); W.vortex.position.copy(at(k, 0, 1.15, BDZ - 0.06)); W.vortex.scale.set(0.85, 1.15, 1); W.sets[k].add(W.vortex);
    W.stoolM = PD.stool(); W.sets[k].add(W.stoolM);
    W.strobes = [[-1.7, -0.4], [1.8, -0.5]].map(([x, z]) => { const s = PD.strobe(); s.position.copy(at(k, x, 0, z)); s.rotation.y = Math.atan2(STOOL.x - x, STOOL.z - z) + Math.PI; s.rotation.y = Math.atan2(STOOL.x - x, STOOL.z - z); W.sets[k].add(s); return s; });
    W.camM = pfAt('35-mm-reflex-camera-dc12e7', k, TRIPOD.x, 0, TRIPOD.z, { ry: Math.PI });
    W.camTop = at(k, TRIPOD.x, 1.62, TRIPOD.z + 0.12);
    spot(k, WK, [3.2, 6.5, 4.5], [0, 1.0, -1.6], qn('gkey', 260), { angle: 0.7 });
    spot(k, WK, [-6, 6.8, 6], [0.5, 1.0, 2.5], qn('gkey2', 90), { angle: 0.8, shadow: false });
    point(k, WF, [-4, 5.0, 3.0], qn('gfill', 5), 14); point(k, WK, [PHP.x + 0.8, 4.0, PHP.z - 1.5], qn('gend', 6), 9); point(k, WF, [6, 5.0, -2.0], qn('gfill2', 3), 14);
    W.popL = W.strobes.map((s) => { const l = new THREE.PointLight('#fff6ea', 0, 9 * S, 1.6); l.position.copy(s.position).add(M(0, 2.0, 0)); scene.add(l); return l; });
    W.ceilHole = new THREE.Mesh(new THREE.CircleGeometry(1.0 * S, 18), new THREE.MeshBasicMaterial({ color: '#cfe2ff', toneMapped: false })); W.ceilHole.rotation.x = Math.PI / 2; W.sets[k].add(W.ceilHole);
  }
  W.proof = prop(PD.proof()); W.sheet = prop(PD.walletSheet()); W.sheet.scale.multiplyScalar(1.8); W.bbGym = prop(PD.bunker());
  W.proofW = () => W.proof.getWorldPosition(v3());
  // ---- the PYRAMID's chamber: sandstone, hieroglyph walls, torches, the gold coffin; the trap wall at +x, the paper hole at the back
  { const k = 'pyr'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: PD.sandstoneTex([8, 6]), roughness: 0.9 }), 16, 14, 0, 0, 0);
    const hm = new THREE.MeshStandardMaterial({ map: PD.hieroTex([3, 1]), roughness: 0.85 });
    const hw = (w, h, x, y, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), hm.clone()); p.material.map = hm.map.clone(); p.material.map.needsUpdate = true; p.material.map.repeat.set(w / 5, 1); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; W.sets[k].add(p); return p; };
    hw(16, 5, 0, 2.5, -7, 0); hw(14, 5, -7.5, 2.5, 0, Math.PI / 2); hw(16, 5, 0, 2.5, 7, Math.PI);
    // the trap wall (x = TRAPX): left, right and top parts and a centre block that bursts
    const sm2 = new THREE.MeshStandardMaterial({ map: PD.hieroTex([1, 1]), roughness: 0.85 });
    box(k, sm2, 1.0, 5, 6, TRAPX + 0.5, 2.5, -4.5); box(k, sm2, 1.0, 5, 6, TRAPX + 0.5, 2.5, 4.5); box(k, sm2, 1.0, 2.4, 3, TRAPX + 0.5, 3.8, 0);
    W.trapBlock = box(k, sm2, 1.0, 2.6, 3, TRAPX + 0.5, 1.3, 0);
    const day = new THREE.Mesh(new THREE.PlaneGeometry(6 * S, 4 * S), new THREE.MeshBasicMaterial({ color: '#dff0ff', toneMapped: false })); day.position.copy(at(k, TRAPX + 3, 1.5, 0)); day.rotation.y = -Math.PI / 2; W.sets[k].add(day);
    // dart holes on the side walls near the trap
    const hole = new THREE.MeshStandardMaterial({ color: '#1b120a', roughness: 1 }); for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.05 * S, 10), hole); d.position.copy(at(k, 4.2 + (i % 3) * 0.6, 0.9 + Math.floor(i / 3) * 0.6, -6.98)); W.sets[k].add(d); }
    box(k, new THREE.MeshStandardMaterial({ map: PD.sandstoneTex([6, 1]), roughness: 0.9 }), 16, 0.3, 14, 0, 5.1, 0);
    for (const x of [-4.5, 2.5]) for (const z of [-5.6, 5.6]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * S, 0.5 * S, 5 * S, 16), new THREE.MeshStandardMaterial({ map: PD.hieroTex([1, 1]), roughness: 0.85 })); col.position.copy(at(k, x, 2.5, z)); col.castShadow = true; col.receiveShadow = true; W.sets[k].add(col); }
    // the paper hole on the back wall: a torn blue patch with a glowing gym-light centre
    const pt = new THREE.Mesh(new THREE.CircleGeometry(0.9 * S, 24), new THREE.MeshStandardMaterial({ color: PD.BLUE, roughness: 0.9, emissive: '#1a3a8a', emissiveIntensity: 0.4 })); pt.position.copy(at(k, PORTAL.x, PORTAL.y, -6.97)); pt.scale.set(0.95, 1.2, 1); W.sets[k].add(pt);
    const pg = new THREE.Mesh(new THREE.CircleGeometry(0.62 * S, 24), new THREE.MeshBasicMaterial({ map: vortexTex(), transparent: true, toneMapped: false })); pg.position.copy(at(k, PORTAL.x, PORTAL.y, -6.95)); pg.scale.set(0.9, 1.2, 1); W.sets[k].add(pg); W.portalM = pg;
    W.sarc = PD.sarcophagus(); W.sarc.position.copy(at(k, SARC.x, 0, SARC.z)); W.sets[k].add(W.sarc);
    pfAt('stone-sarcophagus-cc96a4', k, -5.6, 0, -4.4, { ry: 0.2 }); pfAt('stone-sarcophagus-cc96a4', k, -5.8, 0, 3.8, { ry: -0.15 });
    W.torchP = []; W.torchL = [];
    for (const [x, z, ry] of [[-3.5, -6.9, 0], [3.0, -6.9, 0], [-7.4, -3, Math.PI / 2], [-7.4, 3, Math.PI / 2], [0.5, 6.9, Math.PI]]) {
      pfAt('wall-torch-sconce-6ddb52', k, x, 1.9, z, { ry }); const fp = at(k, x + Math.sin(ry) * 0.25, 2.45, z + Math.cos(ry) * 0.25); W.torchP.push(fp);
      const l = new THREE.PointLight('#ff9a48', 0, 9 * S, 1.7); l.position.copy(fp).add(M(Math.sin(ry) * 0.2, 0.1, Math.cos(ry) * 0.2)); scene.add(l); W.lightsBy[k].push([l, qn('torch', 12)]); W.torchL.push(l); }
    spot(k, WK, [3.5, 4.8, 3.5], [-1, 0.8, -0.5], qn('pkey', 160), { angle: 0.9 });
    point(k, WF, [0, 4.6, 3.5], qn('pfill', 3), 12);
    point(k, '#7dff6a', [SARC.x, 1.0, SARC.z], qn('cglow', 0), 4); W.cGlow = W.lightsBy[k][W.lightsBy[k].length - 1];
  }
  W.nemes = prop(T7.nemes()); W.collar = prop(PD.collar());
  { const p = W.phar; rs(p); p.root.scale.setScalar(LSC); p.root.updateMatrixWorld(true); const hb = W.headBox(p), sz = hb.getSize(v3()); W.nemSc = Math.max(sz.x / (0.46 * S), sz.z / (0.44 * S)) * 1.06;
    const tb = W.torsoBox(p).getSize(v3()); W.colSc = Math.max(tb.x, tb.z) / (0.62 * S) * 1.05; }
  W.chestP = Lp(PY0.x + 0.15, 1.15, PY0.z);
  // ---- the VOID: a tube of mottled blue paper you tumble down (along -z), warm light ahead
  { const k = 'void'; setG(k);
    const vt = T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = PD.BLUE; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { const x = hash(i) * w, y = hash(i + 1) * h, r = 30 + 90 * hash(i + 2); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hash(i + 3) > 0.5 ? 'rgba(190,220,255,0.35)' : 'rgba(10,25,90,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
    vt.wrapS = vt.wrapT = THREE.RepeatWrapping; vt.repeat.set(3, 8);
    W.voidTube = new THREE.Mesh(new THREE.CylinderGeometry(4 * S, 4 * S, 120 * S, 32, 1, true), new THREE.MeshStandardMaterial({ map: vt, roughness: 0.9, side: THREE.BackSide, emissive: '#2a4ea8', emissiveIntensity: 1.0 }));
    W.voidTube.rotation.x = Math.PI / 2; W.voidTube.position.copy(at(k, 0, 0, -50)); W.sets[k].add(W.voidTube);
    const end = new THREE.Mesh(new THREE.CircleGeometry(4 * S, 32), new THREE.MeshBasicMaterial({ map: vortexTex(), toneMapped: false })); end.position.copy(at(k, 0, 0, -108)); W.sets[k].add(end);
    const l = new THREE.PointLight('#ffb070', 0, 30 * S, 1.4); scene.add(l); W.lightsBy[k].push([l, qn('vl', 90)]); W.voidL = l;
    point(k, '#9fc0ff', [0, 2, 0], qn('vfill', 6), 30);
  }
  W.youVoid = (t) => { const u = clamp((t - T.tear) / (T.egyptian - T.tear)); return Lv(0.3 * Math.sin(t * 2), 0.3 * Math.cos(t * 2.3), -u * 60); };
  W.youPyr = (t) => {
    if (t < T.landP) { const u = clamp((t - (T.egyptian - 0.15)) / (T.landP - T.egyptian + 0.15)); const p = lp3(Lp(PORTAL.x, PORTAL.y, -6.6), Lp(PY0.x, 0.45, PY0.z), u).add(M(0, 1.2 * Math.sin(u * Math.PI), 0)); return { mode: 'fly', p, rx: -Math.PI * (0.3 + 1.7 * u) }; }
    if (t < T.cursed - 0.4) return { mode: 'flat' };
    if (t < T.kick) return { mode: 'up' };
    const a = t - T.kick, wallP = Lp(TRAPX, 1.25, 0); if (t < T.wallHit) { const u = a / (T.wallHit - T.kick); return { mode: 'kicked', p: lp3(W.chestP, wallP, u).add(M(0, 0.5 * Math.sin(u * Math.PI), 0)) }; }
    return { mode: 'kicked', p: wallP.clone().add(M(12 * (t - T.wallHit), 0, 0)) };
  };
  // ---- the RUNWAY: tarmac with markings, edge lights, grass, the Pentagon behind, the bomber parked on its gear
  { const k = 'runway'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([80, 80], '#5cae3e'), roughness: 0.9 }), 700, 700, 0, -0.02, 0);
    const tm = tex(256, 256, (c, w, h) => { c.fillStyle = '#4a4c50'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = hash(i) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 2); } }, [60, 6]);
    plane(k, new THREE.MeshStandardMaterial({ map: tm, roughness: 0.85 }), 500, 46, 60, 0, 0);
    const wl = new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.6 });
    for (let x = -180; x < 300; x += 18) plane(k, wl, 9, 0.6, x, 0.006, 0);
    for (const z of [-21.5, 21.5]) plane(k, wl, 500, 0.5, 60, 0.006, z);
    for (let x = -180; x < 300; x += 20) for (const z of [-23, 23]) pfAt('runway-edge-light-run-ebe7e1', k, x, 0, z, { ry: 0 });
    const ym = new THREE.MeshStandardMaterial({ color: '#f2c81a', roughness: 0.6 }); plane(k, ym, 0.4, 30, BP.x - 10, 0.007, -22);
    // the PENTAGON on the field behind
    const pg = PD.pentagon(70, 9); pg.position.copy(at(k, 40, 0, -115)); pg.rotation.y = 0.3; W.sets[k].add(pg);
    for (const [x, z] of [[-60, -60], [120, -80], [-120, -120], [180, -140]]) pfAt('broadleaf-oak-997c22', k, x, 0, z, { s: 1.2 });
    for (const [x, z] of [[-20, -30], [60, -32]]) pfAt('floodlight-mast-45d1a3', k, x, 0, z);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4 * S, 1.4 * S), new THREE.MeshStandardMaterial({ map: T7.canvasTex(512, 180, (c, w, h) => { c.fillStyle = '#1b1d22'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c81a'; c.font = '900 58px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('RESTRICTED AREA', w / 2, 72); c.fillStyle = '#fff'; c.font = '800 36px ITTInter, Arial'; c.fillText('PENTAGON · RUNWAY 7', w / 2, 138); }), roughness: 0.6 }));
    sg.position.copy(at(k, -9, 1.6, -26)); W.sets[k].add(sg); box(k, new THREE.MeshStandardMaterial({ color: '#7a7c80' }), 0.12, 1.0, 0.12, -10.5, 0.5, -26.1); box(k, new THREE.MeshStandardMaterial({ color: '#7a7c80' }), 0.12, 1.0, 0.12, -7.5, 0.5, -26.1);
    spot(k, WK, [-14, 22, 22], [RW1.x, 0.5, RW1.z], qn('rkey', 90), { angle: 0.6, dist: 60 });
  }
  W.bomb = prop(PD.bomber());
  // the gear: three struts with wheels (on the bomber, hidden once airborne)
  W.gear = [[0, 6.5], [-4, -0.5], [4, -0.5]].map(([x, z]) => { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, GEARH, 8), new THREE.MeshStandardMaterial({ color: '#8a8e96', metalness: 0.7, roughness: 0.4 })); st.position.y = -GEARH / 2 - 0.4; g.add(st);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.8 })); w.rotation.z = Math.PI / 2; w.position.set(s * 0.25, -GEARH - 0.4, 0); g.add(w); }
    g.position.set(x, 0, z); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); W.bomb.children[0].add(g); return g; });
  W.bomberRW = (t) => {   // parked; the roll from T.roll; lift-off 2.2 s later
    const a = Math.max(0, t - T.roll), acc = 30, x = BP.x + 0.5 * acc * a * a, lift = Math.max(0, a - 0.9), y = GEARH + 0.4 + 0.5 * 9 * lift * lift, pitch = Math.min(0.25, lift * 0.5);
    return { p: Lr(x, y, BP.z), pitch, gear: lift < 0.8 };
  };
  W.youRW = (t) => {
    if (t < T.landR) { const u = clamp((t - (T.straight - 0.05)) / (T.landR - T.straight + 0.05)); return { mode: 'fly', p: lp3(Lr(RW0.x - 14, 7, RW0.z + 2), Lr(RW0.x, 0.5, RW0.z), u), rx: -Math.PI * 2 * u }; }
    if (t < T.landR + 0.5) { const u = easeOut(clamp((t - T.landR) / 0.5)); return { mode: 'skid', p: lp3(Lr(RW0.x, 0, RW0.z), Lr(RW1.x, 0, RW1.z), u) }; }
    if (t < T.run) return { mode: 'angry' };
    const seat = () => { W.bomb.position.copy(W.bomberRW(T.inCock).p); W.bomb.rotation.set(0, Math.PI / 2, 0, 'YXZ'); W.bomb.updateMatrixWorld(true); return W.bomb.userData.seat.getWorldPosition(v3()); };
    const jumpAt = Lr(BP.x - 5, 0, BP.z + 7.5), jt = T.inCock - 0.45;
    if (t < jt) { const u = clamp((t - T.run) / (jt - T.run)); return { mode: 'run', p: lp3(Lr(RW1.x, 0, RW1.z), jumpAt, u), yaw: yawTo(RW1, v3(BP.x - 5, 0, BP.z + 7.5)) }; }
    if (t < T.inCock) { const u = clamp((t - jt) / (T.inCock - jt)); const s = seat(); const p = lp3(jumpAt.clone().add(M(0, 1.0, 0)), s, u).add(M(0, 3.0 * Math.sin(u * Math.PI), 0)); return { mode: 'jump', p, yaw: yawTo(v3(BP.x - 5, 0, BP.z + 7.5), v3(BP.x, 0, BP.z)) }; }
    return { mode: 'seat' };
  };
  // ---- the TOWN: grass, a road, the school, the gymnasium, trees; clouds above; the bomber's pass and the drop
  { const k = 'town'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([90, 90], '#5cae3e'), roughness: 0.9 }), 800, 800, 0, -0.02, 0);
    const tm = new THREE.MeshStandardMaterial({ color: '#55575c', roughness: 0.9 }); plane(k, tm, 600, 10, 0, 0, 22); plane(k, tm, 40, 30, -40, 0.002, -4);
    W.gymB = PD.gym(24, 9, 18); W.gymB.position.copy(at(k, 0, 0, 0)); W.sets[k].add(W.gymB);
    { const mats = []; W.gymB.userData.walls.traverse((o) => { if (o.isMesh && o.material?.color) mats.push([o.material, o.material.color.clone()]); }); const ch = new THREE.Color('#2a2420'); W.charGym = (kk) => mats.forEach(([m, c0]) => m.color.copy(c0).lerp(ch, 0.55 * kk)); }
    pfAt('public-school-19ade5', k, -27, 0, -2, { ry: 0 });
    pfAt('yellow-school-bus-0fd3b6', k, -36, 0, 14, { ry: Math.PI / 2 });
    for (const [x, z, s] of [[22, -12, 1.2], [26, 8, 1.0], [-50, 10, 1.3], [-14, 16, 0.9], [40, -30, 1.4], [-60, -30, 1.2], [60, 30, 1.2], [18, 40, 1.1]]) pfAt(hash(x + z) > 0.5 ? 'oak-tree-50ee7c' : 'broadleaf-oak-997c22', k, x, 0, z, { s, ry: x });
    for (let i = 0; i < 9; i++) { const c2 = T7.cloud(46, 16, 10); c2.position.copy(at(k, -160 + i * 50 + 20 * hash(i), 48 + 6 * hash(i + 1), (i % 2 ? 1 : -1) * (35 + 50 * hash(i + 2)))); c2.scale.multiplyScalar(1.4); W.sets[k].add(c2); }
    spot(k, WK, [30, 40, 50], [0, 4, 0], qn('tkey', 120), { angle: 0.6, dist: 120 });
  }
  W.bbFall = prop(PD.bunker());
  // the bomber's line over the town (heading +x at 60 m/s, 70 m up); the drop leaves the bay at T.drop and lands on the gym's roof at T.boom
  const FV = 60, FH = 70;
  W.bomberTW = (t) => { const x = -FV * (T.drop - t) - 20, p = Lt(x, FH + 2 * Math.sin(t * 0.8), 0); W.bomb.position.copy(p); W.bomb.rotation.set(0, Math.PI / 2, 0.05 * Math.sin(t * 1.1), 'YXZ'); W.bomb.updateMatrixWorld(true);
    return { p, yaw: Math.PI / 2, bank: 0.05 * Math.sin(t * 1.1), seat: W.bomb.userData.seat.getWorldPosition(v3()), fw: v3(1, 0, 0) }; };
  W.bomberTW(T.drop); W.bomb.updateMatrixWorld(true); W.bay0 = W.bomb.userData.bay.getWorldPosition(v3());
  W.bombP = (t) => { const f = null; const p0 = t < T.drop ? W.bay0.clone().add(M(-FV * (T.drop - t), 0, 0)) : W.bay0.clone();
    if (t < T.drop) return p0; const D = T.boom - T.drop, a = Math.min(t, T.boom) - T.drop, p1 = Lt(0, 9.5, 0), g = G * 3 * S, v0 = p1.clone().sub(p0).divideScalar(D).add(v3(0, 0.5 * g * D, 0)); void f;
    return p0.clone().addScaledVector(v0, a).add(v3(0, -0.5 * g * a * a, 0)); };
  W.bombV = (t) => { const a = W.bombP(Math.max(t, T.drop + 0.01)), b = W.bombP(Math.max(t, T.drop + 0.01) - 1 / 120); const v = a.sub(b); return v.lengthSq() > 1e-8 ? v : v3(0, -1, 0); };
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 80 * S, 1.6); scene.add(W.boomL);
  // the photographer's head (the bomb's target in the gym)
  { const p = W.ph; stand(p, Lg(PHP.x, 0, PHP.z), Math.PI); const hb = W.headBox(p); W.headPh = v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2); W.ceilHole.position.copy(W.headPh).setY(Lg(0, GCEIL - 0.08, 0).y); }
  // ---- the villagers
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  [W.marshal, W.bob, W.apollo] = W.vill;
  // ---- effects
  W.sparks = TB.sparks(scene, 300); W.dust = TB.dustSprites(scene, 140); W.debris = TB.debris(scene, 400);
  W.fire = B.fireSprites(scene, 420); W.smoke = B.smokeSprites(scene, 200);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  W.camPos = v3();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep866 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
