// ep852 INV-052 "The 7:00 AM School Bus" (video-farm stories/oddtilt-originals/INV-052_school_bus.md: one of the user's five school
// hook shorts, 2026-12-03), ~30 s, 9:16, narrated by Brady J (tools/ep852/narr.py).
// Freezing rain at the stop, 7:00 AM: Bus Twelve's driver (Sukuna) grins behind the wipers. You (the rich trend boy, red backpack)
// sprint up to the door; he floors it, the bus lunges, the kerb-side mirror hooks your backpack (impact frame) and flings you
// along the kerb through six plastic wheelie bins (garbage everywhere). You sit up in the heap, shouting after the tail lights.
// The backyard: four leaf blowers strapped to your twin mattress, a plywood ramp; full throttle, flame trail, speed lines, up and
// away. Over the school you bail out and dive through homeroom's open window into your seat (Gojo, Luffy, Zoro, Yuji and two
// villagers at their desks, Apollo at the board); the flaming bed hangs, then drops onto Bus Twelve in the parking lot: impact
// frame, fireball, shockwave, the bus flips and the driver ragdolls across the lot.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/bus852.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=street|yard|school|room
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
import { rain, ripples } from '../engine/fire796.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep852';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_rich_boy', drv: 'farm_sukuna', luffy: 'farm_luffy', zoro: 'farm_zoro', yuji: 'farm_yuji', gojo: 'farm_gojo' };
const LSC = 1.1;
const VILL = ['apollo', 'bob', 'rosie'];
const G = 9.8;
const DESKH = 0.9;   // homeroom desk top: seated thighs top out at 0.74 m, the apron's bottom is at DESKH - 0.09

// ---- light per set (vivid and clear: no Ponlai, no haze, no bloom)
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const RAINE = { ...BASE, ...P({ top: '#2c5aa0', horizon: '#9fc0e2', sunColor: '#dfe9ff', hemiSky: '#c6d8f4', hemiGround: '#3c4250' }), sunDir: v3(-0.45, 0.8, 0.5), sunI: qn('rsun', 1.6), hemiI: qn('rhem', 0.75), amb: 0.07, envI: 0.5, bounce: 0.3, exposure: qn('rx', 1.0) };
const YARDE = { ...BASE, ...P({ top: '#2f7fe0', horizon: '#ffe0b8', sunColor: '#ffe6c0', hemiSky: '#ffe9d0', hemiGround: '#4a6a30' }), sunDir: v3(0.6, 0.55, 0.55), sunI: qn('ysun', 2.9), hemiI: 0.6, amb: 0.05, envI: 0.5, bounce: 0.3, exposure: qn('yx', 0.95) };
const SCHE = { ...YARDE, sunDir: v3(0.45, 0.7, 0.6) };
const ROOME = { ...BASE, ...P({ hemiSky: '#f4f6f2', hemiGround: '#6a6458', sunColor: '#fff4e4' }), sunDir: v3(0.5, 0.75, 0.4), sunI: qn('osun', 1.0), hemiI: 0.6, amb: 0.06, envI: 0.45, bounce: 0.35, exposure: qn('ox', 0.98) };
// ---- WARM (default on; ?warm=0 = the bright 461/469 look). The user, 2026-12-04: "the videos come out too bright, can you try using
// a warm light?" (the ep850 look, itt-renderer 27b1bbb): lower exposure, a ~3200 K amber key, a cooler dimmer fill / sky, cream surfaces.
// Outdoors a warm early-morning / golden sun; the rain stop stays moody but warm-tinted (a dawn glow on the horizon, amber lamps).
const WARM = qn('warm', 1);
const WK = '#ffd29e', WF = '#c6d6ff';   // warm key, cool fill
if (WARM) {
  Object.assign(RAINE, P({ top: '#34507e', horizon: '#e6b98a', haze: '#d8c4ae', sunColor: '#ffd6a8', hemiSky: '#aebbd4', hemiGround: '#4a4038' }), { sunI: qn('rsun', 1.5), hemiI: qn('rhem', 0.6), amb: 0.06, envI: 0.42, bounce: 0.28, exposure: qn('rx', 0.9) });
  Object.assign(YARDE, P({ top: '#3a78cc', horizon: '#ffc890', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#4a5a30' }), { sunDir: v3(0.6, 0.48, 0.55), sunI: qn('ysun', 2.6), hemiI: 0.48, amb: 0.045, envI: 0.42, bounce: 0.26, exposure: qn('yx', 0.86) });
  Object.assign(SCHE, P({ top: '#2f68bc', horizon: '#f2b47a', haze: '#c9d6e4', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#4a5a30' }), { sunDir: v3(0.45, 0.6, 0.6), sunI: qn('ysun', 2.6), hemiI: 0.48, amb: 0.045, envI: 0.42, bounce: 0.26, exposure: qn('yx', 0.86) });
  Object.assign(ROOME, P({ hemiSky: '#c4d2ec', hemiGround: '#6a5a48', sunColor: WK }), { sunI: qn('osun', 0.9), hemiI: 0.46, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('ox', 0.88) });
}
const WC = (warm, cold) => (WARM ? warm : cold);
const ENVS = { street: RAINE, yard: YARDE, school: SCHE, room: ROOME };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { street: [0, 0], yard: [300, 0], school: [600, 0], room: [900, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Ls = (x, y, z) => L('street', x, y, z), Ly = (x, y, z) => L('yard', x, y, z), Lc = (x, y, z) => L('school', x, y, z), Lr = (x, y, z) => L('room', x, y, z);
const CURB = 0.15;          // the sidewalk's height
const RUNZ = 0.8;           // your lane on the sidewalk (the kerb edge)
const BUS = { len: 7.7, h: 3.3, laneZ: -1.85, stopX: 7.2 };   // the bus stops with its front at x = stopX, facing -x
const BINX = [0.4, -1.6, -3.6, -5.6, -7.6, -9.6], BINZ = 0.8;
const PARK = v3(6, 0, 6);   // Bus Twelve in the school lot (its centre), facing -x
const WIN = v3(-2.5, 6.4, -13.9);   // homeroom's open window on the school's facade (set metres)

// ---- helpers (ep847's)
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
// a run cycle on the jointed body (pure in t): thighs, knees, arms with bent elbows, a bob and a lean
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
  const mid = (c.hipY ?? 2) * 1.05 * QS * sc;   // the pivot: about the waist
  const off = v3(0, mid, 0).applyEuler(c.root.rotation); c.root.position.copy(cen).sub(off);
  const f = flail;
  c.legs[0].rotation.x = (-0.6 + 0.9 * Math.sin(t * 17)) * f; c.legs[1].rotation.x = (0.4 - 0.9 * Math.sin(t * 15 + 1)) * f; c.legs[0].rotation.z = 0.35 * f; c.legs[1].rotation.z = -0.35 * f;
  c.knee[0].rotation.x = (0.6 + 0.5 * Math.sin(t * 13)) * f; c.knee[1].rotation.x = (0.8 + 0.5 * Math.sin(t * 11 + 2)) * f;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? 1 : -1) * 1.2 * Math.sin(t * 19 + s) * f, 0, c.sx[s] * (1.4 + 0.9 * Math.sin(t * 21 + s * 2)) * f); c.elbow[s].rotation.x = -0.8 * f; }
  c.neck.rotation.x = 0.3 * Math.sin(t * 23) * f; c.root.updateMatrixWorld(true);
}

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    abandon: inLine(0, 'abandoning'), freezing: inLine(0, 'freezing'), seven: inLine(0, 'seven'),
    glass: inLine(1, 'glass'), maniac: inLine(1, 'maniac'), floors: inLine(1, 'floors'), clipW: inLine(1, 'clipping'), mirror: inLine(1, 'mirror'), rag: inLine(1, 'ragdolling'), six: inLine(1, 'six'), cans: inLine(1, 'cans'),
    never: inLine(2, 'never'), twelve: inLine(2, 'twelve'),
    strapW: inLine(3, 'strap'), four: inLine(3, 'four'), mattressW: inLine(3, 'mattress'), launchW: inLine(3, 'launch'), rampW: inLine(3, 'ramp'), ninety: inLine(3, 'ninety'),
    bail: inLine(4, 'bail'), homeroom: inLine(4, 'homeroom'), flaming: inLine(4, 'flaming'), drops: inLine(4, 'drops'), sky: inLine(4, 'sky'), blowing: inLine(4, 'blowing'), parking: inLine(4, 'parking'),
  });
  T.arrive = 0.0;                         // the bus rolls in to the stop over the opening
  T.go = T.floors + 0.06;                 // he floors it
  T.turn = T.go + 0.08;                   // you see it coming and turn to run
  T.hook = T.clipW + 0.5;                 // the mirror hooks the backpack
  T.rel = T.hook + 0.45;                  // ... and flings you
  T.go2 = T.launchW + 0.02;               // the blowers' full throttle
  T.lip = T.go2 + 0.55;                   // off the ramp's lip
  T.leap = T.bail + 0.12;                 // you dive off the bed
  T.inWin = T.homeroom - 0.02;            // through the window (the room shot starts here)
  T.seat = T.inWin + 0.55;                // in your chair
  T.plunge = T.drops - 0.1;               // the bed stops hanging and falls
  T.boom = T.blowing + 0.02;              // it lands on Bus Twelve
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const s = Ls, y = Ly, c = Lc, r = Lr;
  add('cab', () => 0, 'street', (u) => { const n = W.noseP; return { pos: n.clone().add(M(qn('cbx', -2.3) - 0.2 * u, qn('cby', 0.6), qn('cbz', -0.2) + 0.1 * u)), look: n.clone().add(M(0.85, 0.45, 0.4)), fov: qn('cbf', 44) }; }, poseStreet);
  add('stop', () => T.abandon - 0.05, 'street', (u) => ({ pos: s(qn('stx', -1.9) + 0.2 * u, qn('sty', 1.6), qn('stz', -2.2)), look: s(qn('slx', -0.6), qn('sly', 1.2), qn('slz', 2.0)), fov: qn('stf', 64) }), poseStreet);
  add('sprint', () => T.l1 - 0.04, 'street', (u, t) => { const p = W.youAt(t); return { pos: v3(p.x, 0, 0).add(M(qn('spx', 2.8), qn('spy', 1.45), qn('spz', 0.1))), look: v3(p.x, 0, 0).add(M(-1.0, 1.1, 1.3)), fov: qn('spf', 64) }; }, poseStreet);
  add('cab2', () => T.floors - 0.04, 'street', (u) => { const n = W.noseP; return { pos: n.clone().add(M(-2.2 - 0.3 * u, 0.6, 0.2)), look: n.clone().add(M(0.85, 0.45, 0.45)), fov: 42 }; }, poseStreet);
  add('clip', () => T.go + 0.3, 'street', (u, t) => { const p = W.hookX; return { pos: s(p - qn('clx', 5.2), qn('cly', 0.9), qn('clz', 2.4)), look: s(p + 1.0, 1.55, 0.0), fov: qn('clf', 62) }; }, poseStreet);
  add('bins', () => T.rel - 0.02, 'street', (u, t) => { const x = Math.max(BINX[5] - 1.0, Math.min(BINX[0] + 1.5, W.tumble(Math.max(t, T.rel)).p.x / S - ORG.street[0])); return { pos: s(x - qn('bnx', 3.6), qn('bny', 1.5), qn('bnz', 1.9)), look: s(x + 0.6, 0.75, 0.75), fov: qn('bnf', 66) }; }, poseStreet);
  add('angry', () => T.l2 - 0.04, 'street', (u) => { const h = W.restP; return { pos: h.clone().add(M(qn('agx', -2.7) + 0.15 * u, qn('agy', 1.45), qn('agz', 1.5))), look: h.clone().add(M(0.2, 0.7, -0.1)), fov: qn('agf', 62) }; }, poseStreet);
  add('strap', () => T.l3 - 0.04, 'yard', (u) => ({ pos: y(qn('syx', 2.6) - 0.2 * u, qn('syy', 1.5), qn('syz', -4.8) + 0.2 * u), look: y(0, 0.55, -2.0), fov: qn('syf', 64) }), poseYard);
  add('launch', () => T.launchW - 0.04, 'yard', (u, t) => { const p = W.bedAt(t); const k = smooth(T.lip - 0.15, T.lip + 0.5, t);
    const f = smooth(T.lip + 0.5, T.lip + 1.4, t); return { pos: lp3(y(qn('lnx', 5.4), lerp(1.0, 2.2, k), lerp(-1.2, 3.0, k)), p.clone().add(M(4.5, -0.5, -4.5)), f), look: lp3(y(0, 0.7, 0.2), p.clone().add(M(0, 0.6, 0)), clamp(0.35 + k)), fov: lerp(66, 70, k) }; }, poseYard);
  add('fly', () => T.l4 - 0.04, 'school', (u, t) => { const p = W.bedAt(t); const yu = W.youFly(t);
    const tgt = t < T.leap ? p.clone().add(M(0, 0.6, 0)) : lp3(p.clone().add(M(0, 0.6, 0)), yu, smooth(T.leap, T.leap + 0.3, t));
    return { pos: tgt.clone().add(M(qn('flx', 6.5), qn('fly', 1.5), qn('flz', 7.5))), look: tgt.clone().add(M(-1.0, -0.3, -2.0)), fov: qn('flf', 62) }; }, poseSchool);
  add('room', () => T.inWin, 'room', (u) => ({ pos: r(qn('rmx', 2.6), qn('rmy', 1.55), qn('rmz', 2.7) - 0.1 * u), look: r(qn('rlx', -0.8), qn('rly', 0.95), qn('rlz', -0.9)), fov: qn('rmf', 68) }), poseRoom);
  add('drop', () => T.flaming - 0.04, 'school', (u, t) => ({ pos: c(PARK.x - qn('drx', 8.5), qn('dry', 1.1), PARK.z + qn('drz', 8.0)), look: c(PARK.x, lerp(qn('dly', 7), 3.5, smooth(T.plunge, T.boom, t)), PARK.z), fov: qn('drf', 66) }), poseSchool);
  add('boom', () => T.boom - 0.16, 'school', (u) => ({ pos: c(PARK.x - qn('bmx', 11) - 0.8 * u, qn('bmy', 4.6), PARK.z + qn('bmz', 11)), look: c(PARK.x - 1.5, qn('bly', 3.0), PARK.z), fov: qn('bmf', 70) }), poseSchool);
  add('end', () => T.e4 + 0.35, 'room', (u) => ({ pos: r(qn('enx', -1.4) + 0.1 * u, 1.35, qn('enz', -1.8)), look: r(-0.5, 1.0, 0.9), fov: 58 }), poseRoom);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the bus: rolls in to the stop, waits, floors it (swerving to the kerb), then away
function busX(t) {
  const x0 = BUS.stopX + 22, a0 = T.arrive, a1 = T.abandon + 0.4;
  if (t < a1) { const u = clamp((t - a0) / (a1 - a0)); return lerp(x0, BUS.stopX, 1 - (1 - u) * (1 - u)); }
  if (t < T.go) return BUS.stopX;
  const d = t - T.go, acc = W.busAcc, vmax = 14, tv = vmax / acc;
  return d < tv ? BUS.stopX - 0.5 * acc * d * d : BUS.stopX - 0.5 * acc * tv * tv - vmax * (d - tv);
}
function busZ(t) { const k = smooth(T.go, T.hook, t) * (1 - smooth(T.hook + 0.05, T.hook + 0.4, t)); return BUS.laneZ + k * W.swerve; }
function busLift(t) { const k = smooth(T.go, T.hook, t) * (1 - smooth(T.hook + 0.05, T.hook + 0.4, t)); return clamp((busZ(t) + W.bus.userData.wid / S / 2 - 0.1) / 0.3) * CURB * k; }
function busPose(t) { const g = W.bus; g.visible = true; g.position.copy(Ls(busX(t) + (g.userData.len || 0) / S / 2, W.swerve ? busLift(t) : 0, busZ(t))); g.rotation.set(0, 0, 0);
  const lurch = t > T.go && t < T.go + 0.6 ? 0.025 * Math.sin((t - T.go) * 14) * Math.exp(-(t - T.go) * 5) : 0; g.rotation.z = -lurch;   // squat on the launch
  g.updateMatrixWorld(true); }
// your path on the street: at the shelter, the sprint, the turn, the hook and the fling (a precomputed tumble)
function youStreet(t) {
  if (t < T.l1 - 0.05) return { mode: 'wait', p: Ls(-0.6, CURB, 2.0), yaw: Math.PI + 0.6 };
  if (t < T.turn) { const u = clamp((t - (T.l1 - 0.05)) / (T.turn - T.l1 + 0.05)); const x = lerp(-0.6, W.reachX, easeOut(u) * 0.6 + u * 0.4); const z = lerp(2.0, RUNZ, smooth(0, 0.35, u));
    return { mode: 'run', p: Ls(x, CURB, z), yaw: Math.PI / 2 - 0.25 * (1 - smooth(0, 0.35, u)) }; }
  if (t < T.hook) { const u = clamp((t - T.turn) / (T.hook - T.turn)); return { mode: 'turn', p: Ls(W.reachX - 0.6 * u * u, CURB, RUNZ), yaw: lerp(Math.PI / 2, -Math.PI / 2, easeInOut(u)) }; }
  if (t < T.rel) { const m = W.mirrorW(t); return { mode: 'drag', p: v3(m.x, Ls(0, CURB, 0).y, Ls(0, 0, RUNZ).z), yaw: -Math.PI / 2, u: (t - T.hook) / (T.rel - T.hook) }; }
  return { mode: 'rag', ...W.tumble(t) };
}
// the precomputed tumble: released at the mirror, flying along the kerb, bouncing through the six bins, into the heap
function simTumble() {
  const dt = 1 / 240, out = [], hits = [];
  const m = W.mirrorW(T.rel); let p = v3(m.x / S, 1.25, RUNZ), v = v3(-7.5, 2.6, 0), rot = v3(0, -Math.PI / 2, 0), w = v3(9, 1.2, 6);
  let t = T.rel, bi = 0, rest = false;
  for (let i = 0; i < 2400 && t < T.rel + 6; i++) {
    if (!rest) {
      v.y -= G * 1.3 * dt; p.addScaledVector(v, dt); rot.addScaledVector(w, dt);
      if (bi < BINX.length && p.x <= BINX[bi] + 0.35) { hits.push(t); v.x *= 0.9; v.y = Math.max(v.y, 2.2 + 0.4 * (bi % 2)); w.x = (bi % 2 ? -1 : 1) * (8 + bi); w.z = 4 + 3 * hash(bi); bi++; }
      const floor = CURB + 0.38;
      if (p.y < floor) { p.y = floor; if (Math.abs(v.y) > 1.5) { v.y = -v.y * 0.45; v.x *= 0.8; } else { v.y = 0; v.x *= 0.92; } }
      if (bi >= BINX.length && p.x < BINX[5] - 1.4) { rest = true; }
    }
    out.push({ t, p: p.clone(), rot: rot.clone(), rest }); t += dt;
  }
  const last = out.findIndex((o) => o.rest); W.restAt = last > 0 ? out[last].t : out[out.length - 1].t;
  W.restPos = last > 0 ? out[last].p.clone() : p.clone();
  W.tum = out; W.binHits = hits;
}
function tumbleAt(t) {
  const o = W.tum, i = clamp(Math.floor((t - o[0].t) * 240), 0, o.length - 1), a = o[i];
  return { p: M(a.p.x, a.p.y, a.p.z), rot: a.rot, rest: t >= W.restAt };
}
// the bed's flight: the yard launch (rolling, the ramp, up), then over the school (apex at the bail, hanging, the plunge)
function bedYard(t) {
  if (t < T.go2) return { p: Ly(0, 0, -2.2), pitch: 0, roll: 0 };
  const a = 22, d = t - T.go2, run = 2.2 + 3.2, dRun = Math.sqrt(2 * run / a);
  if (d < Math.sqrt(2 * 2.2 / a)) return { p: Ly(0, 0, -2.2 + 0.5 * a * d * d), pitch: 0, roll: 0 };
  if (d < dRun) { const s2 = 0.5 * a * d * d - 2.2, k = s2 / 3.2; return { p: Ly(0, 1.25 * k + 0.03, s2), pitch: -Math.atan2(1.25, 3.2), roll: 0 }; }
  const v0 = a * dRun, e = d - dRun, ang = Math.atan2(1.25, 3.2) + 0.25; return { p: Ly(0, 1.28 + v0 * Math.sin(ang) * e - 0.5 * 4 * e * e, 3.2 + v0 * Math.cos(ang) * e), pitch: -ang + 0.15 * e, roll: 0.2 * Math.sin(e * 3) };
}
function bedSchool(t) {
  const apex = Lc(PARK.x + 0.6, 17, PARK.z - 0.5), from = Lc(PARK.x + 24, 9, PARK.z + 30);
  if (t < T.bail) { const u = clamp((t - (T.l4 - 0.6)) / (T.bail - T.l4 + 0.6)); const p = lp3(from, apex, easeOut(u)); p.y = lerp(from.y, apex.y, 1 - (1 - u) * (1 - u)); return { p, pitch: -0.25 * (1 - u), roll: 0.1 * Math.sin(t * 5) }; }
  if (t < T.plunge) { const h = t - T.bail; return { p: apex.clone().add(M(-0.3 * h, 0.5 * h - 0.2 * h * h, 0)), pitch: 0.1 * Math.sin(h * 4), roll: 0.15 * Math.sin(h * 3) }; }
  const h0 = T.plunge - T.bail, top = apex.clone().add(M(-0.3 * h0, 0.5 * h0 - 0.2 * h0 * h0, 0)), D = Math.max(0.2, T.boom - T.plunge), d = Math.min(t, T.boom) - T.plunge;
  const land = Lc(PARK.x, BUS.h + 0.05, PARK.z);
  return { p: lp3(top, land, (d / D) * (d / D)), pitch: 0.5 * (d / D), roll: 0.4 * (d / D) };
}

// ---------------------------------------------------------------- the poses
function poseStreet(t) {
  busPose(t);
  const sh = W.shName;
  W.bus.visible = !(sh === 'cab' || sh === 'cab2');
  W.nose.visible = sh === 'cab' || sh === 'cab2';
  // the driver: in the cab close-ups only (the model's glass is opaque)
  if (W.nose.visible) { W.nose.position.copy(W.noseP); W.nose.rotation.y = -Math.PI / 2; W.nose.wipe(t, 1); W.nose.updateMatrixWorld(true);
    const d = W.drv; const st = W.nose.localToWorld(v3(0.48, qn('dsy', -1.7), qn('dsz', -1.3))); stand(d, st, -Math.PI / 2); d.legs.forEach((l) => { l.visible = false; });
    const go = smooth(T.go - 0.1, T.go + 0.05, t); d.torso.rotation.x = 0.18 + 0.12 * go + (sh === 'cab2' ? 0.05 * Math.sin(t * 22) : 0);
    const wh = W.nose.userData.wheel.getWorldPosition(v3()); for (const s of [0, 1]) reach(d, s, wh.clone().add(M(0, 0.02, (s === W.leftSide ? 1 : -1) * 0.18)), v3(0, -1, 0.3 * (s ? 1 : -1)));
    lookAtP(d, sh === 'cab' ? Ls(-0.6, 1.6, 2.0) : Ls(W.reachX, 1.6, RUNZ), 0.8); d.neck.rotation.z = 0.15 * Math.sin(t * 3); }
  // you
  const c = W.you, y = youStreet(t);
  if (y.mode === 'wait') { stand(c, y.p, y.yaw); const sh2 = 0.025 * Math.sin(t * 38); c.torso.rotation.x = 0.12 + sh2; for (const s of [0, 1]) reach(c, s, L2W(c, -0.12 * W.sd(s), 1.25, 0.22), v3(0.4 * W.sd(s), -1, 0.2)); c.neck.rotation.x = 0.15;
    face(c, t < T.seven ? 'sad' : 'nervous', t, 0.4); if (t > T.freezing) lookAtP(c, Ls(busX(t), 1.6, BUS.laneZ), 0.6); }
  else if (y.mode === 'run') { stand(c, y.p, y.yaw); runPose(c, t, 13, 1, 0.3); face(c, t < T.go ? 'focused' : 'shocked', t, 0.4); }
  else if (y.mode === 'turn') { stand(c, y.p, y.yaw); runPose(c, t, 13, 0.7, 0.1); armsUp(c, 0.7); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (y.mode === 'drag') { stand(c, y.p, y.yaw); c.root.position.y += 0.35 * y.u; c.root.rotation.z = 0.5 * y.u; c.root.rotation.x = -0.4 * y.u; armsUp(c, 1); c.legs[0].rotation.x = -0.8; c.legs[1].rotation.x = 0.5; face(c, 'scream', t, 0.4, { noBlink: true }); }
  else { const r = y.rot, rest = y.rest;
    if (!rest) { ragPose(c, y.p, r.x, r.y, r.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
    else restPose(c, t); }
  // the backpack on your back (on the mirror while it drags you)
  backpackOn(c, t);
  // the bins: standing until hit, then flung (lid side first), garbage everywhere
  W.bins.forEach((b, i) => { const th = W.binHits[i] ?? 1e9, a = t - th + 1 / 60; const b0 = Ls(BINX[i], CURB, BINZ);
    if (a < 0) { b.position.copy(b0); b.rotation.set(0, 0.3 * (hash(i) - 0.5), 0); return; }
    const vx = -5.5 - 2 * hash(i + 3), vy = 4.5 + 1.5 * hash(i + 4), vz = 1.6 + 2.2 * hash(i + 5), g = G * 1.3;
    const tl = (vy + Math.sqrt(vy * vy)) / g * 0.95; const ae = Math.min(a, tl);
    const p = b0.clone().add(M(vx * ae + (a > tl ? vx * 0.25 * (1 - Math.exp(-(a - tl) * 4)) : 0), vy * ae - 0.5 * g * ae * ae, vz * ae)); p.y = Math.max(p.y, Ls(0, CURB, 0).y);
    b.position.copy(p); const sp = Math.min(a, tl) * (7 + 3 * hash(i)); b.rotation.set(a > tl ? Math.PI / 2 * (i % 2 ? 1 : -1) * 0.98 : sp * 0.7, sp * 0.3, a > tl ? 0.4 : sp); });
  W.heap.visible = true;
}
// in the heap: sat up in the garbage, shouting at the bus, a banana peel on your head
function restPose(c, t) {
  const p = W.restP; stand(c, p, -Math.PI / 2 - 0.35); sitPose(c, 1, 0.3); c.torso.rotation.x = -0.25 + (t > T.l2 ? 0.25 * smooth(T.l2, T.l2 + 0.2, t) : 0);
  const ang = t > T.l2 && t < T.e2 + 0.2; const pump = ang ? Math.sin(t * 16) * 0.12 : 0;
  if (ang) { const R = W.rightSide; reach(c, R, L2W(c, 0.25 * W.sd(R), 1.6 + pump, 0.45), v3(0.5 * W.sd(R), -1, 0.2)); reach(c, 1 - R, L2W(c, 0.3 * W.sd(1 - R), 0.85, 0.25), v3(0.5 * W.sd(1 - R), -1, 0)); }
  else { armsUp(c, 0.45); }
  const bf = Ls(busX(t), 1.7, BUS.laneZ); lookAtP(c, bf, 0.7);
  face(c, t < T.l2 - 0.15 ? 'shocked' : ang ? 'fury' : 'angry', t, 0.4, { noBlink: ang });
  W.peel.visible = true; c.head.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(c.head); W.peel.position.set((hb.min.x + hb.max.x) / 2, hb.max.y - 0.03 * S, (hb.min.z + hb.max.z) / 2); W.peel.rotation.set(0.2, t * 0.0 + 0.5, 0.15);
}
function backpackOn(c, t) {
  const bp = W.pack; bp.visible = true; c.torso.updateMatrixWorld(true);
  const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && !o.userData.noBox) tb.expandByObject(o); });
  const q = c.torso.getWorldQuaternion(new THREE.Quaternion()), back = v3(0, 0, -1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const cen = tb.getCenter(v3()), d = W.torsoD * c.root.scale.x / LSC;
  bp.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI));
  bp.position.copy(cen).addScaledVector(back, d * 0.5 + 0.07 * S).addScaledVector(up, -0.24 * S);
}
function poseYard(t) {
  const sh = W.shName, b = bedYard(t);
  W.bed.visible = true; W.bed.position.copy(b.p); W.bed.rotation.set(b.pitch, 0, b.roll, 'YXZ'); W.bed.updateMatrixWorld(true);
  W.rig.forEach((o) => { o.visible = true; });
  W.burn = 0;
  const c = W.you;
  if (t < T.mattressW + 0.1) {   // kneeling at the mattress's side, cinching the strap
    stand(c, Ly(-1.0, 0, -2.6), Math.PI / 2 + 0.1); c.torso.rotation.x = 0.45; c.legs[0].rotation.x = -1.4; c.knee[0].rotation.x = 1.5; c.legs[1].rotation.x = 0.1; c.knee[1].rotation.x = 1.55; c.hips.position.y -= (c.J.thigh ?? 1) * 0.75;
    const pull = 0.06 * Math.max(0, Math.sin(t * 9)); const buck = W.bed.localToWorld(M(-0.55, 0.42, -0.4).divideScalar(S).multiplyScalar(S / S));
    for (const s of [0, 1]) reach(c, s, Ly(-0.55 - pull, 0.5, -2.6 + (s === W.leftSide ? 0.12 : -0.12)), v3(0.4 * W.sd(s), -1, 0.3));
    face(c, 'focused', t, 0.4); lookAtP(c, Ly(-0.4, 0.4, -2.6), 0.8); void buck;
  } else {   // lying prone on the bed, gripping the front edge, riding it
    const g = W.bed; const p = g.localToWorld(M(0, B.MAT.H + 0.14, 0.15).divideScalar(1));
    stand(c, p, 0); c.root.quaternion.copy(g.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
    c.root.position.copy(g.localToWorld(v3(0, (B.MAT.H + 0.13) * S / S, -0.75 * S / S).clone()));
    for (const s of [0, 1]) reach(c, s, g.localToWorld(v3((s === W.leftSide ? 0.3 : -0.3), B.MAT.H + 0.04, 0.92).multiplyScalar(1)), v3(0.3 * W.sd(s), 0, -1));
    c.neck.rotation.x = -0.9; face(c, t < T.go2 ? 'grin' : 'scream', t, 0.4, { noBlink: t > T.go2 });
    c.legs.forEach((l, i) => { l.rotation.x = 0.1 + 0.25 * Math.sin(t * 20 + i) * smooth(T.go2, T.go2 + 0.2, t); });
  }
  backpackOff();
}
function backpackOff() { W.pack.visible = false; }
function poseSchool(t) {
  const sh = W.shName, b = bedSchool(t);
  W.bus2.visible = true;
  // the bed: flying in, the hang, the plunge (gone at the boom)
  W.bed.visible = t < T.boom; W.bed.position.copy(b.p); W.bed.rotation.set(b.pitch, Math.PI * 0.85, b.roll, 'YXZ'); W.bed.updateMatrixWorld(true); W.rig.forEach((o) => { o.visible = W.bed.visible; });
  W.burn = smooth(T.l4 - 0.6, T.drops, t);
  // you: riding, then the dive toward the window
  const c = W.you;
  if (sh === 'fly') {
    if (t < T.leap) { const g = W.bed; stand(c, g.localToWorld(v3(0, B.MAT.H * S, -0.1 * S).divideScalar(1)), 0); c.root.quaternion.copy(g.quaternion); const k = smooth(T.bail - 0.25, T.leap, t); c.hips.position.y -= (c.J.thigh ?? 1) * 0.8 * (1 - k); c.legs.forEach((l) => { l.rotation.x = -1.2 * (1 - k); }); c.knee.forEach((n) => { n.rotation.x = 1.6 * (1 - k); }); armsUp(c, 0.4 + 0.4 * k); face(c, 'grin', t, 0.4); }
    else { const p = W.youFly(t), u = clamp((t - T.leap) / (T.inWin - T.leap)); stand(c, p, 0); const to = W.winW.clone().sub(p).normalize(); c.root.quaternion.setFromUnitVectors(v3(0, 1, 0), to); c.root.rotateY(Math.PI);
      c.root.position.copy(p); armsUp(c, 1); c.legs.forEach((l) => { l.rotation.x = 0.1; }); face(c, 'smug', t, 0.4); void u; }
    backpackOn(c, t);
  } else { c.root.visible = false; W.pack.visible = false; }
  // the driver at the parked bus: sitting on the step with a donut, looking up, then blown across the lot
  const d = W.drv, step = Lc(PARK.x - 2.6, 0, PARK.z + 1.55);
  if (t < T.boom) { stand(d, step.clone().add(M(0, 0.32, 0.25)), 0.2); sitPose(d, 1, 1); d.root.position.y -= 0; const up = smooth(T.drops - 0.2, T.drops + 0.1, t);
    reach(d, W.rightSide, L2W(d, 0.12 * W.sd(W.rightSide), 1.2 + 0.25 * (1 - up), 0.35), v3(0.5, -1, 0.2)); W.donut.visible = true; W.donut.position.copy(handOf(d, W.rightSide)).add(M(0, 0.05, 0.03));
    d.neck.rotation.x = -0.9 * up; if (up > 0.5) armsUp(d, 0.4); }
  else { const a = t - T.boom; const p = step.clone().add(M(-9 * a + 2 * a * a, 1.0 + 7 * a - 0.5 * G * 1.4 * a * a, 7 * a - 1.5 * a * a)); const fl = Ls(0, 0.45, 0).y; if (p.y < fl) p.y = fl;
    ragPose(d, p, 7 * a, 0.4, 10 * a, t, 1); W.donut.visible = true; W.donut.position.copy(p).add(M(1.2 * a, 0.8 * a, 0.5)); }
  // the bus: parked, then thrown up and over
  const g = W.bus2; g.position.copy(Lc(PARK.x, 0, PARK.z)); g.rotation.set(0, 0, 0);
  if (t >= T.boom) { const a = t - T.boom, k = Math.min(a, 1.5) / 1.5, up = Math.max(0, 9 * a - 0.5 * G * 1.2 * a * a); g.position.add(M(-2.2 * k, up, 3 * k)); g.rotation.set(Math.PI * easeOut(k), 0.45 * k, 0.9 * Math.sin(Math.PI * k)); }   // over and onto its roof, settling flat
  g.updateMatrixWorld(true);
  if (t >= T.boom) {   // rest the wreck on the lot: its rotated box's lowest point never below the asphalt
    const bb = new THREE.Box3().setFromObject(g), gy = Lc(0, 0, 0).y;
    if (bb.min.y < gy) { g.position.y += gy - bb.min.y; g.updateMatrixWorld(true); }
  }
  W.wreck = t >= T.boom;
}
function poseRoom(t) {
  const sh = W.shName;
  // students seated: anime boys and villagers
  W.kids.forEach((k, i) => { const s = W.seats[k.seat]; stand(k.c, s.root, Math.PI); sitPose(k.c, 1, 1); k.c.root.position.y = s.rootY; for (const sd of [0, 1]) reach(k.c, sd, s.desk.clone().add(M((sd === W.leftSide ? 0.16 : -0.16), 0.02, 0.1)), v3(0.4 * W.sd(sd), -1, 0));
    const look = t < T.inWin + 0.05 ? s.desk.clone().add(M(0, 0, 1)) : t > T.boom ? W.winR.clone() : W.youRoom(t).clone().add(M(0, 1.0, 0)); lookAtP(k.c, look, 0.9); });
  W.vkids.forEach((v, i) => { const s = W.seats[v.seat]; v.v.root.visible = true; v.v.root.position.copy(s.root); v.v.root.position.y = Lr(0, sitAt(v.v, 0.46 * S / S) / S, 0).y; v.v.root.rotation.y = Math.PI;
    if (t > T.boom + 0.05) v.v.body('shock', t - T.boom - 0.05, { loop: false }); else v.v.body('sit', t + i); v.v.face({ eyes: t > T.inWin + 0.1 ? 'wide' : blinkEyes(t, 2 + i), talk: null }); });
  const tch = W.teacher; tch.root.visible = true; tch.root.position.copy(Lr(-0.4, 0, -2.6)); tch.root.rotation.y = 0.3;
  if (t > T.boom + 0.05) tch.body('react_big', t - T.boom - 0.05, { loop: false }); else if (t > T.inWin + 0.1) tch.body('shock', t - T.inWin - 0.1, { loop: false }); else tch.body('talk', t);
  tch.face({ eyes: t > T.inWin + 0.1 ? 'wide' : blinkEyes(t, 5), talk: null });
  // you: through the window, a tuck and roll, into your seat (the empty one)
  const c = W.you, s = W.seats[W.mySeat], a = t - T.inWin;
  if (t < T.seat) { const u = clamp(a / (T.seat - T.inWin)); const p = W.youRoom(t); stand(c, p, Math.PI); const r = -Math.PI * 2 * easeInOut(clamp((u - 0.15) / 0.75));
    c.root.rotation.set(r, Math.PI, 0, 'YXZ'); const mid = (c.hipY ?? 2) * 0.55 * QS * LSC; c.root.position.copy(p).sub(v3(0, mid, 0).applyEuler(c.root.rotation)).add(v3(0, mid, 0));
    sitPose(c, smooth(0.2, 0.9, u), 1); armsUp(c, 0.6 * (1 - u)); face(c, 'grin', t, 0.4); }
  else { stand(c, s.root, Math.PI); sitPose(c, 1, 1); c.root.position.y = s.rootY; const R = W.rightSide;
    if (sh === 'end' && t > T.boom + 0.3) { reach(c, R, L2W(c, 0.2 * W.sd(R), 1.75, 0.15), v3(0.5 * W.sd(R), -1, 0)); } else reach(c, R, s.desk.clone().add(M(-0.16, 0.02, 0.1)), v3(-0.4, -1, 0));
    reach(c, 1 - R, s.desk.clone().add(M(0.16, 0.02, 0.1)), v3(0.4, -1, 0)); face(c, 'smug', t, 0.4); lookAtP(c, t > T.boom ? W.winR : Lr(-0.4, 1.6, -2.6), 0.6); }
  backpackOn(c, t);
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const sh = W.shName, fl = [], sm = [], dbr = [], dl = [], sp = [];
  // the bins' garbage: paper, cans, bags out of each bin as it is hit
  if (W.set === 'street' && t > W.binHits[0]) {
    W.binHits.forEach((th, i) => { if (t < th) return; const b0 = Ls(BINX[i], CURB + 0.9, BINZ);
      for (let j = 0; j < 26; j++) { const h = hash(i * 31 + j); dbr.push({ t0: th, pos: b0.clone().add(M((hash(j + 3) - 0.5) * 0.3, 0, (hash(j + 4) - 0.5) * 0.3)), vel: M(-4 - 4 * h, 2 + 4 * hash(j + 5), (hash(j + 6) - 0.3) * 4), dur: 9, size: (0.05 + 0.09 * hash(j + 7)) * S, sx: j % 3 ? 1 : 0.5, sy: j % 3 ? 0.4 : 1, sz: 1, color: B.TRASH_COLS[(i + j) % B.TRASH_COLS.length], spin: 9, floor: Ls(0, CURB + 0.03, 0).y, g: G * 1.3 * S }); }
      for (let j = 0; j < 6; j++) dl.push({ t0: th, pos: b0.clone().add(M(0, -0.3, 0)), vel: M(-1.5 - 1.5 * hash(j), 0.5, (hash(j + 2) - 0.5) * 1.5), dur: 0.9, size: 0.35 * S, grow: 1.8, alpha: 0.35, color: '#e8ecf2' }); }); }
  // the hook: sparks off the mirror
  if (W.set === 'street' && t > T.hook - 0.02 && t < T.hook + 0.5) { const p = W.mirrorW(T.hook); for (let j = 0; j < 40; j++) { const a = hash(j + 7) * 6.283; sp.push({ t0: T.hook + (j % 10) * 0.01, pos: p, vel: M(Math.cos(a) * 1.5 + 3, 0.5 + hash(j) * 2, Math.sin(a) * 1.5), dur: 0.35, size: 0.006 * S, color: '#fff2c0', streak: 0.02 }); } }
  // the bed's fire trail and the blowers' flames (yard after the throttle, the school while it flies)
  const bedOn = (W.set === 'yard' && t > T.go2 - 0.1) || (W.set === 'school' && t < T.boom);
  W.flames.forEach((f) => f.visible = false);
  if (bedOn) {
    const k = W.set === 'yard' ? smooth(T.go2 - 0.08, T.go2 + 0.05, t) : (t < T.plunge ? 1 : 0.5);
    W.blowers.forEach((bw, i) => { bw.updateMatrixWorld(true); const tip = bw.nozzle.getWorldPosition(v3()), dir = v3(0, 0, 1).transformDirection(bw.matrixWorld);
      W.flames[i].set(t, k * (1 + 0.15 * Math.sin(t * 30 + i)), tip, dir, i);
      const n = 22; for (let j = 0; j < n; j++) { const t0 = t - (j + (t * 60) % 1) / 60 * 1.4; const age = t - t0; const P0 = W.trailPos(t0, i); if (!P0) continue;
        fl.push({ t0, pos: P0, vel: dir.clone().multiplyScalar(3 * S).add(M((hash(j + i * 7) - 0.5) * 1.2, 1.2, (hash(j + 3) - 0.5) * 1.2)), dur: 0.55, size: (0.28 + 0.12 * hash(j)) * S, grow: 1.4, rot: hash(j) * 6, gain: 0.9 });
        if (j % 3 === 0) sm.push({ t0, pos: P0, vel: M(0, 1.0, 0), dur: 1.4, size: 0.5 * S, grow: 2.5, alpha: 0.45, color: '#5a5a60' }); void age; } });
    // the mattress itself burning (school): flames along its top
    if (W.set === 'school') { const b = W.bed; for (let j = 0; j < 26; j++) { const lx = (hash(j) - 0.5) * 0.9, lz = (hash(j + 5) - 0.5) * 1.8; const P0 = b.localToWorld(v3(lx * S, (B.MAT.H + 0.05) * S, lz * S));
      const per = 0.4 + 0.2 * hash(j + 9), t0 = t - ((t + hash(j) * per) % per); fl.push({ t0, pos: P0, vel: M(0, 2.2, 0).add(W.bedVel(t).multiplyScalar(-0.35)), dur: per, size: (0.3 + 0.2 * hash(j + 2)) * S, grow: 0.8, rot: j, gain: 0.85 * W.burn }); } }
  }
  // the boom: a fireball, black smoke, bus parts and lot debris
  if (W.set === 'school' && t >= T.boom) { const p = Lc(PARK.x, 1.5, PARK.z), a = t - T.boom;
    for (let j = 0; j < 90; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, sp2 = 4 + 9 * hash(j + 5);
      fl.push({ t0: T.boom + hash(j + 6) * 0.12, pos: p.clone().add(M(0, 0.5, 0)), vel: M(Math.cos(th) * Math.cos(ph) * sp2, Math.abs(Math.sin(ph)) * sp2 * 1.2 + 2, Math.sin(th) * Math.cos(ph) * sp2), dur: 0.8 + 0.6 * hash(j + 7), size: (1.2 + 1.4 * hash(j + 8)) * S, grow: 1.2, rot: hash(j) * 6, rise: 1.5 * S, gain: 1.0 }); }
    for (let j = 0; j < 50; j++) { const th = hash(j + 13) * 6.283, sp2 = 2 + 5 * hash(j + 15);
      sm.push({ t0: T.boom + 0.15 + hash(j + 16) * 0.4, pos: p.clone().add(M(Math.cos(th) * 1.5, 2 + 2 * hash(j), Math.sin(th) * 1.5)), vel: M(Math.cos(th) * sp2 * 0.5, 3 + 3 * hash(j + 17), Math.sin(th) * sp2 * 0.5), dur: 3.5, size: (1.6 + 1.6 * hash(j + 18)) * S, grow: 1.8, alpha: 0.8, color: j % 3 ? '#2a2a2e' : '#47474c' }); }
    for (let j = 0; j < 160; j++) { const th = hash(j + 23) * 6.283, sp2 = 6 + 14 * hash(j + 25);
      dbr.push({ t0: T.boom, pos: p.clone().add(M(Math.cos(th) * 1.2, 1.2 * hash(j), Math.sin(th) * 1.2)), vel: M(Math.cos(th) * sp2, 5 + 10 * hash(j + 26), Math.sin(th) * sp2), dur: 5, size: (0.08 + 0.22 * hash(j + 27)) * S, sx: j % 2 ? 1 : 0.3, sy: j % 2 ? 0.2 : 1, sz: 0.7, color: j % 3 ? '#f6b80e' : j % 5 ? '#2a2a2a' : '#c9ccd2', spin: 10, floor: Lc(0, 0.04, 0).y }); }
    for (let j = 0; j < 60; j++) { const th = hash(j + 33) * 6.283; sp.push({ t0: T.boom + (j % 12) * 0.02, pos: p, vel: M(Math.cos(th) * (5 + 6 * hash(j)), 4 + 8 * hash(j + 1), Math.sin(th) * (5 + 6 * hash(j))), dur: 1.0, size: 0.012 * S, color: j % 2 ? '#ffd27a' : '#fff2c0', streak: 0.03 }); }
    void a; }
  // the window glow and smoke behind you at the end (seen through homeroom's window)
  if (W.set === 'room' && t >= T.boom) { const p = W.winR.clone().add(M(-1.5, 2, -14)); for (let j = 0; j < 20; j++) sm.push({ t0: T.boom + j * 0.05, pos: p.clone().add(M((hash(j) - 0.5) * 6, 0, (hash(j + 1) - 0.5) * 3)), vel: M(0, 2.5, 0), dur: 3, size: 3 * S, grow: 1.5, alpha: 0.85, color: '#2e2e33' });
    for (let j = 0; j < 16; j++) fl.push({ t0: T.boom + (j % 8) * 0.06, pos: p.clone().add(M((hash(j + 4) - 0.5) * 4, -1, 0)), vel: M(0, 3, 0), dur: 1.4, size: 3.4 * S, grow: 1, gain: 0.9, rot: j }); }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = W.set !== 'room';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of [...W.vill]) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  W.wreck = false; W.drv.legs.forEach((l) => { l.visible = true; });
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.rainM.visible = W.set === 'street'; W.rip.visible = W.set === 'street';
  W.bed.burn(W.set === 'school' ? W.burn : 0);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // camera shake on the hits
  const shake = W.shName === 'clip' && t > T.hook ? 0.8 * Math.exp(-(t - T.hook) * 5) : W.shName === 'cab2' && t > T.go ? 0.35 * Math.exp(-(t - T.go) * 4) : W.shName === 'boom' && t > T.boom ? 1.1 * Math.exp(-(t - T.boom) * 3) : W.shName === 'bins' ? 0.12 : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // rain round the camera
  if (W.rainM.visible) { const U2 = W.rainM.U; U2.uTime.value = t; U2.uCenter.value.copy(cam.position).add(v3(0, 0, 0)); U2.uCamPos.value.copy(cam.position); W.rip.U.uTime.value = t; W.rip.U.uCenter.value.copy(cam.position).setY(0); }
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.4); W.rimC.intensity = qn('rimc', 1.4); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX (set before frame() renders)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'clip') { if (imp(T.hook)) afx = { impact: 1, cx: 0.5, cy: 0.42 }; else if (t > T.hook) afx = { streak: 0.7 * Math.exp(-(t - T.hook) * 2.5), angle: 0 }; else if (t > T.go) afx = { focus: 0.4, cx: 0.5, cy: 0.45 }; shock(T.hook + 0.03, W.mirrorW(T.hook), 0.04, 0.4); }
  if (W.shName === 'bins') afx = { streak: 0.55, angle: 0.0 };
  if (W.shName === 'cab2') afx = { focus: 0.5 * smooth(T.go - 0.05, T.go + 0.1, t), cx: 0.5, cy: 0.42 };
  if (W.shName === 'angry') afx = { focus: t > T.never ? 0.45 : 0, cx: 0.5, cy: 0.5 };
  if (W.shName === 'launch' && t > T.go2) afx = { streak: 0.75 * smooth(T.go2, T.go2 + 0.15, t), angle: -0.42 };
  if (W.shName === 'fly') afx = { streak: 0.45, angle: 0.6 };
  if (W.shName === 'room' && t < T.seat) afx = { focus: 0.5 * (1 - smooth(T.seat - 0.1, T.seat, t)), cx: 0.45, cy: 0.5 };
  if (W.shName === 'drop' && t > T.plunge) afx = { streak: 0.6, angle: 1.57 };
  if (W.shName === 'boom') { const at = Lc(PARK.x, 1.5, PARK.z); if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.5, cy: 0.5 }; else if (imp(T.boom + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.5 }; else if (t > T.boom) afx = { focus: 0.7 * Math.exp(-(t - T.boom) * 1.5), cx: 0.5, cy: 0.5 };
    shock(T.boom + 0.05, at, 0.08, 0.7); flash = t >= T.boom + 3 / 60 && t < T.boom + 0.12 ? 0.55 : 0; }
  // the boom's light (orange) and the room's window glow
  W.boomL.intensity = W.set === 'school' && t > T.boom ? qn('boomL', 40) * Math.exp(-(t - T.boom) * 1.6) : 0; W.boomL.position.copy(Lc(PARK.x, 3, PARK.z));
  W.winL.intensity = W.set === 'room' && t > T.boom ? qn('winL', 6) * (0.75 + 0.25 * Math.sin(t * 13)) * Math.exp(-(t - T.boom) * 0.3) : 0;
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'school' ? 40 : W.set === 'room' ? 8 : 16, captionsOff: T.end - 0.05 });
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
  const PFS = ['roll-out-wheelie-bin-3b540e', 'bus-shelter-f786b4', 'public-school-19ade5', 'street-lamp-136745', 'two-storey-family-house-c63c4a', 'two-story-house-40f6dc', 'gabled-farmhouse-c7534f',
    'wooden-fence-section-d72055', 'oak-tree-50ee7c', 'street-tree-0d33f3', 'fire-hydrant-b68b17', 'teacher-s-desk-381eeb', 'classroom-globe-16a96e', 'town-car-56eeb6', 'broadleaf-oak-997c22'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  const busGl = await new GLTFLoader().loadAsync('/web/assets/models/sf852_bus/model.glb');
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.drv = mk(AV.drv, false);
  const kidsAv = [AV.luffy, AV.zoro, AV.yuji, AV.gojo].map((a) => mk(a, false));
  U.skinGlow = 0.1;
  W.cast = [W.you, W.drv, ...kidsAv];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.updateMatrixWorld(true); const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh) tb.expandByObject(o); }); W.torsoD = tb.getSize(v3()).z; }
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
  const asphalt = (rep) => tex(512, 512, (c, w, h) => { c.fillStyle = '#3a3e46'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)'; c.fillRect(hash(i) * w, hash(i + 7) * h, 2, 2); } for (let i = 0; i < 14; i++) { const g = c.createRadialGradient(hash(i + 3) * w, hash(i + 5) * h, 0, hash(i + 3) * w, hash(i + 5) * h, 30 + 60 * hash(i)); g.addColorStop(0, 'rgba(10,14,22,0.55)'); g.addColorStop(1, 'rgba(10,14,22,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }, rep);
  const paving = (rep) => tex(256, 256, (c, w, h) => { c.fillStyle = '#9aa0a8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,44,52,0.55)'; c.lineWidth = 3; for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(hash(i) * w, hash(i + 2) * h, 2, 2); } }, rep);
  const grassT = (rep, base = '#4f9a3a') => tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 3 ? 'rgba(20,60,10,0.18)' : 'rgba(190,230,120,0.18)'; c.fillRect(hash(i) * w, hash(i + 4) * h, 2, 3); } }, rep);
  // ---- the STREET: road z -9..0, kerb, sidewalk to z 4, lawns and houses beyond
  { const k = 'street'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: asphalt([20, 2]), roughness: 0.22, metalness: 0.0 }), 220, 9.5, 0, 0, -4.6);
    const line = (z, col, dash) => { for (let x = -100; x < 100; x += dash ? 4 : 200) { const p = plane(k, new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }), dash ? 2 : 200, 0.14, x + (dash ? 1 : 0), 0.004, z); void p; } };
    line(-4.6, '#ffc21a', true); line(-0.35, '#f4f4f4', false);
    box(k, new THREE.MeshStandardMaterial({ color: '#b8bcc2', roughness: 0.5 }), 220, CURB, 0.25, 0, CURB / 2, 0.12);
    plane(k, new THREE.MeshStandardMaterial({ map: paving([110, 2]), roughness: 0.3 }), 220, 3.9, 0, CURB, 2.2);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([60, 6]), roughness: 0.9 }), 220, 30, 0, CURB - 0.01, 19);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([60, 6]), roughness: 0.9 }), 220, 40, 0, -0.01, -29);
    // puddles (glossy) on the road and the sidewalk
    for (let i = 0; i < 18; i++) { const r = 0.5 + 0.9 * hash(i), x = -40 + 80 * hash(i + 1), z = i % 3 ? -0.8 - 7 * hash(i + 2) : 1 + 2.5 * hash(i + 2); const p = new THREE.Mesh(new THREE.CircleGeometry(r * S, 24), new THREE.MeshStandardMaterial({ color: '#2a3442', roughness: 0.03, metalness: 0.4 })); p.rotation.x = -Math.PI / 2; p.scale.set(1.6, 1, 1); p.position.copy(at(k, x, (z > 0 ? CURB : 0) + 0.006, z)); W.sets[k].add(p); }
    // the shelter, its board, the lamps, a hydrant
    const sh = pfAt('bus-shelter-f786b4', k, 0, CURB, 3.0, { ry: qn('shry', Math.PI) });
    const bd = B.stopBoard(); bd.position.copy(at(k, -1.35, CURB + 2.0, 2.4)); bd.rotation.y = 0; W.sets[k].add(bd);
    for (const x of [-14, -5.5, 9, 21]) pfAt('street-lamp-136745', k, x, CURB, 0.7, { ry: Math.PI });
    pfAt('fire-hydrant-b68b17', k, 4.6, CURB, 1.3);
    // houses and trees behind
    const H = ['two-storey-family-house-c63c4a', 'two-story-house-40f6dc', 'gabled-farmhouse-c7534f'];
    for (let i = 0; i < 9; i++) { const x = -48 + i * 12; pfAt(H[i % 3], k, x, CURB, 13 + 2 * hash(i), { ry: Math.PI }); pfAt('street-tree-0d33f3', k, x + 6, CURB, 5.4); }
    for (let i = 0; i < 8; i++) pfAt(H[(i + 1) % 3], k, -44 + i * 13, 0, -22, { ry: 0 });
    for (let i = 0; i < 4; i++) { const car = pfAt('town-car-56eeb6', k, -30 + i * 17, 0, -7.4, { ry: Math.PI / 2 }); void car; }
    // light: a cool overcast key (the sun), warm sodium lamps and a shelter tube; the bus's headlamps ride with it
    for (const x of [-14, -5.5, 9, 21]) point(k, WC('#ffb870', '#ffcf8a'), [x, 5.6, 0.2], qn('lamp', WC(17, 14)), 9);
    point(k, WC(WF, '#e8f4ff'), [0, CURB + 2.4, 3.0], qn('shl', WC(4, 6)), 4);
    spot(k, WC('#ffd6a8', '#f2f6ff'), [-6, 9, 9], [0, 0.5, 0], qn('skey', WC(230, 260)), { angle: 0.9 });
    W.heap = new THREE.Group(); W.sets[k].add(W.heap);
  }
  // the bus (the street's moving one and the parked one at school), its numbers, lamps and the kerb-side mirror marker
  const mkBus = () => { const g = new THREE.Group(); const m = busGl.scene.clone(true); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const b0 = new THREE.Box3().setFromObject(m), sz = b0.getSize(v3()), kk = BUS.h * S / sz.y; m.scale.setScalar(kk);
    const b1 = new THREE.Box3().setFromObject(m); m.position.set(-(b1.min.x + b1.max.x) / 2, -b1.min.y, -(b1.min.z + b1.max.z) / 2);
    const inner = new THREE.Group(); inner.add(m); inner.rotation.y = -Math.PI / 2; g.add(inner);   // the model's front (+z) -> -x, its door side (+x) -> +z
    const len = sz.z * kk, wid = sz.x * kk; g.userData.len = len; g.userData.wid = wid;
    const nf = B.numberBoard('12', 0.55, 0.32); nf.position.set(-len / 2 - 0.02 * S, qn('nfy', 2.55) * S, 0); nf.rotation.y = -Math.PI / 2; g.add(nf);
    const nr = B.numberBoard('12', 0.55, 0.32); nr.position.set(len / 2 + 0.02 * S, qn('nry', 2.2) * S, 0); nr.rotation.y = Math.PI / 2; g.add(nr);
    const tail = new THREE.MeshStandardMaterial({ color: '#ff2020', emissive: '#ff1010', emissiveIntensity: 2.2 }), head = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff2d0', emissiveIntensity: 2.0 });
    for (const z of [-0.95, 0.95]) { const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 0.22 * S, 0.22 * S), tail); t2.position.set(len / 2 + 0.01 * S, 1.05 * S, z * S); g.add(t2);
      const h2 = new THREE.Mesh(new THREE.CircleGeometry(0.11 * S, 16), head); h2.position.set(-len / 2 - 0.02 * S, qn('hly', 0.95) * S, z * 0.95 * S); h2.rotation.y = -Math.PI / 2; g.add(h2); }
    const mir = new THREE.Object3D(); mir.position.set(-len / 2 + qn('mirx', 0.3) * S, qn('miry', 1.95) * S, wid / 2 + qn('mirz', 0.3) * S); g.add(mir); g.userData.mirror = mir;
    return g; };
  W.bus = mkBus(); W.sets.street.add(W.bus);
  { const hl = new THREE.SpotLight(WC('#ffdcaa', '#fff2d8'), 0, 40 * S, 0.5, 0.5, 1.3); hl.position.set(-W.bus.userData.len / 2 - 0.1 * S, 1.0 * S, 0); hl.target.position.set(-W.bus.userData.len / 2 - 10 * S, 0, 0.5 * S); W.bus.add(hl, hl.target); W.lightsBy.street.push([hl, qn('headl', 120)]); }
  W.bus2 = mkBus();
  BUS.len = W.bus.userData.len / S;
  W.mirrorW = (t) => { busPose(t); W.bus.updateMatrixWorld(true); return W.bus.userData.mirror.getWorldPosition(v3()); };
  // the swerve that puts the mirror on your lane, the hook point and the acceleration that gets the mirror there on the word
  W.swerve = 0; W.busAcc = 1;
  { busPose(T.go); W.bus.updateMatrixWorld(true); const m0 = W.bus.userData.mirror.getWorldPosition(v3()); const mz = (m0.z / S - ORG.street[1]) - BUS.laneZ;
    W.swerve = RUNZ + 0.05 - (BUS.laneZ + mz); W.reachX = qn('reach', 5.0); const hookX = W.reachX - 0.6;
    const dx = (m0.x / S) - hookX, dtt = Math.max(0.2, T.hook - T.go); W.busAcc = 2 * dx / (dtt * dtt); W.hookX = hookX; }
  W.youAt = (t) => youStreet(t).p;
  W.noseP = Ls(BUS.stopX - 0.05, 1.2, BUS.laneZ);
  W.nose = prop(B.busFront());
  simTumble(); W.tumble = tumbleAt;
  W.restP = M(W.restPos.x, CURB, W.restPos.z);
  W.binHits.forEach((h, i) => { T['bin' + i] = h; }); T.restAt = W.restAt; T.busStop = T.abandon + 0.4;
  // ---- the bins (on the kerb) and the heap where you land
  W.bins = BINX.map((x, i) => { const b = pf('roll-out-wheelie-bin-3b540e'); b.position.copy(Ls(x, CURB, BINZ)); W.sets.street.add(b); return b; });
  { const cols = ['#16181c', '#1c2a1c', '#14141a', '#2a2a30']; for (let i = 0; i < 9; i++) { const g2 = B.bag(cols[i % 4]); const a = i / 9 * 6.283, r = 0.45 + 0.35 * hash(i); g2.position.copy(W.restP).add(M(Math.cos(a) * r * 1.4 - 0.2, 0, Math.sin(a) * r)); g2.rotation.y = a; g2.scale.setScalar(0.9 + 0.5 * hash(i + 3)); W.heap.add(g2); } }
  W.peel = prop(B.peel());
  W.pack = prop(B.backpack('#e8332a'));
  // ---- the YARD: lawn, fence, the back of the house, the ramp, the bed rig
  { const k = 'yard'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([40, 40], '#56a83c'), roughness: 0.9 }), 160, 160, 0, 0, 0);
    for (let i = -6; i <= 6; i++) { pfAt('wooden-fence-section-d72055', k, i * 2.0, 0, 12, { ry: 0 }); }
    for (let i = -6; i <= 6; i++) { pfAt('wooden-fence-section-d72055', k, -12, 0, i * 2.0, { ry: Math.PI / 2 }); pfAt('wooden-fence-section-d72055', k, 12, 0, i * 2.0, { ry: Math.PI / 2 }); }
    pfAt('two-storey-family-house-c63c4a', k, 0, 0, -12, { ry: 0 });
    for (const [x, z] of [[-8, 6], [8, 8], [-9, -4], [9, -6]]) pfAt('oak-tree-50ee7c', k, x, 0, z);
    for (let i = 0; i < 6; i++) pfAt('broadleaf-oak-997c22', k, -25 + i * 10, 0, 30 + 5 * hash(i));
    const rp = B.ramp(3.2, 1.25, 1.5); rp.position.copy(at(k, 0, 0, 0)); W.sets[k].add(rp);
    spot(k, WC(WK, '#fff1dc'), [5, 7, -6], [0, 0.5, -1], qn('ykey', WC(140, 160)), { angle: 0.9 });
  }
  // the bed rig: mattress + four blowers + straps (a prop that rides in the yard and over the school)
  W.bed = prop(B.mattress());
  W.blowers = [[-0.33, 0.62], [0.33, 0.62], [-0.33, 0.25], [0.33, 0.25]].map(([x, z], i) => { const bw = B.blower(i % 2 ? '#ff6a10' : '#ffcf1a'); bw.position.set(x * S, B.MAT.H * S, z * S); bw.rotation.y = Math.PI; W.bed.add(bw); return bw; });
  // the blowers face -z (the bed's tail); the bed flies toward +z... the nozzles point back: rotate them to point at the tail (+z is forward)
  W.blowers.forEach((bw) => { bw.rotation.y = Math.PI; bw.position.z = -Math.abs(bw.position.z) + 0.0; });
  for (const z of [-0.55, 0.45]) { const s2 = B.strap(); s2.position.set(0, 0, z * S); W.bed.add(s2); }
  W.rig = [];
  W.flames = W.blowers.map(() => { const f = B.flameCone(0.9, 0.14); scene.add(f); f.visible = false; return f; });
  W.trailPos = (t0, i) => { const sh = W.set; let b; if (sh === 'yard') { if (t0 < T.go2) return null; b = bedYard(t0); } else { if (t0 > T.boom) return null; b = bedSchool(t0); }
    const o = new THREE.Object3D(); o.position.copy(b.p); o.rotation.set(b.pitch, sh === 'yard' ? 0 : Math.PI * 0.85, b.roll, 'YXZ'); o.updateMatrixWorld(true);
    const bw = W.blowers[i]; return o.localToWorld(bw.position.clone().add(v3(0, 0.13 * S, -0.8 * S))); };
  W.bedVel = (t) => { const a = bedSchool(t).p, b = bedSchool(t - 1 / 60).p; return a.sub(b).multiplyScalar(60 / S); };
  W.bedAt = (t) => (W.set === 'school' ? bedSchool(t).p : bedYard(t).p);
  // ---- the SCHOOL: the building, the lot (lines), the lawn, trees; Bus Twelve parked
  { const k = 'school'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([60, 60], '#5aac40'), roughness: 0.9 }), 300, 300, 0, -0.02, 0);
    plane(k, new THREE.MeshStandardMaterial({ map: asphalt([8, 6]), roughness: 0.55 }), 44, 30, 2, 0, 4);
    for (let i = 0; i < 10; i++) plane(k, new THREE.MeshStandardMaterial({ color: WC('#e6dcc6', '#f4f4f4'), roughness: 0.5 }), 0.12, 5, -16 + i * 3.2, 0.006, 14);
    W.sets[k].add(W.bus2);
    const sc = pfAt('public-school-19ade5', k, 0, 0, -20, { ry: 0 }); const sb = pfBox('public-school-19ade5'); W.schoolBox = sb;
    // homeroom's open window: a dark room with a warm glow behind the facade's grid, the frame swung open
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * S, 1.6 * S), new THREE.MeshStandardMaterial({ color: '#3a2a20', emissive: '#ffb070', emissiveIntensity: 0.35, roughness: 0.9 })); wn.position.copy(at(k, WIN.x, WIN.y, -20 + 6 + 0.06)); W.sets[k].add(wn); W.winPlane = wn;
    for (const [x, z] of [[-14, 8], [16, 10], [-18, -4], [20, -2], [-6, 24], [10, 26]]) pfAt('broadleaf-oak-997c22', k, x, 0, z);
    for (let i = 0; i < 4; i++) pfAt('town-car-56eeb6', k, -14 + i * 3.2, 0, 14.5, { ry: 0 });
    spot(k, WC(WK, '#fff0dc'), [PARK.x + 8, 14, PARK.z + 10], [PARK.x, 0, PARK.z], qn('ckey', WC(175, 200)), { angle: 0.8 });
  }
  W.winW = Lc(WIN.x, WIN.y, -20 + 6 + 0.1);
  W.youFly = (t) => { const from = W.bedAt(Math.min(t, T.leap)).clone().add(M(0, 0.6, 0)), u = clamp((t - T.leap) / (T.inWin - T.leap)); const p = lp3(from, W.winW, u); p.y += Math.sin(u * Math.PI) * 2.0 * S; return p; };
  W.donut = prop(TB.plate(0.06)); { const d = new THREE.Mesh(new THREE.TorusGeometry(0.05 * S, 0.025 * S, 10, 20), new THREE.MeshStandardMaterial({ color: '#ff7ab8', roughness: 0.5 })); d.rotation.x = Math.PI / 2; W.donut.clear(); W.donut.add(d); }
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 40 * S, 1.6); scene.add(W.boomL);
  // ---- the ROOM (homeroom): 8 x 7 m, the window wall at x = -4 (the open window), desks in rows facing -z (the board)
  { const k = 'room'; setG(k);
    const fl = tex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? WC('#e0d4bc', '#e8e2d4') : WC('#c6b89e', '#cfc6b2'); c.fillRect(i * 64, j * 64, 64, 64); } }, [8, 7]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.4 }), 8, 7, 0, 0, 0);
    const wm = new THREE.MeshStandardMaterial({ color: WC('#e6d5ae', '#f2e6c8'), roughness: 0.9 }), cm = new THREE.MeshStandardMaterial({ color: WC('#ddd3c2', '#f6f4ee'), roughness: 0.9 });
    box(k, wm, 8, 3, 0.1, 0, 1.5, -3.5); box(k, wm, 8, 3, 0.1, 0, 1.5, 3.5); box(k, wm, 0.1, 3, 7, 4, 1.5, 0); box(k, cm, 8, 0.1, 7, 0, 3.05, 0);
    // the window wall (x = -4) with an opening 1.6 x 1.4 at z = -0.6, sill 0.9
    const wz0 = -1.4, wz1 = 0.2, wy0 = 0.9, wy1 = 2.3;
    box(k, wm, 0.1, 3, wz0 + 3.5, -4, 1.5, (-3.5 + wz0) / 2); box(k, wm, 0.1, 3, 3.5 - wz1, -4, 1.5, (3.5 + wz1) / 2);
    box(k, wm, 0.1, wy0, wz1 - wz0, -4, wy0 / 2, (wz0 + wz1) / 2); box(k, wm, 0.1, 3 - wy1, wz1 - wz0, -4, (3 + wy1) / 2, (wz0 + wz1) / 2);
    const frm = new THREE.MeshStandardMaterial({ color: WC('#ece0c8', '#ffffff'), roughness: 0.5 }); for (const [h, d, y, z] of [[0.06, wz1 - wz0, wy0, (wz0 + wz1) / 2], [0.06, wz1 - wz0, wy1, (wz0 + wz1) / 2], [wy1 - wy0, 0.06, (wy0 + wy1) / 2, wz0], [wy1 - wy0, 0.06, (wy0 + wy1) / 2, wz1]]) box(k, frm, 0.12, h, d, -3.98, y, z);
    // outside the window: a sky plane, the far school lot (a green band), lit
    const out = new THREE.Mesh(new THREE.PlaneGeometry(30 * S, 16 * S), new THREE.MeshBasicMaterial({ map: T7.canvasTex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f86da'); g.addColorStop(0.62, '#cfe6f6'); g.addColorStop(0.63, '#5aac40'); g.addColorStop(1, '#3f7a32'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), toneMapped: false, color: WC('#e0cfb4', '#ffffff') }));
    out.position.copy(at(k, -18, 1.6, -0.6)); out.rotation.y = Math.PI / 2; W.sets[k].add(out);
    const cb = B.chalkboard(3.4, 1.2); cb.position.copy(at(k, 0.2, 1.6, -3.44)); W.sets[k].add(cb);
    pfAt('teacher-s-desk-381eeb', k, 1.6, 0, -2.5, { ry: 0 }); pfAt('classroom-globe-16a96e', k, 2.0, 0.78, -2.5);
    // the desks: 3 rows x 3 columns; seats are {root, rootY, desk}
    W.seats = [];
    for (let r = 0; r < 3; r++) for (let cI = 0; cI < 3; cI++) { const x = -2.0 + cI * 1.5, z = -0.9 + r * 1.35;
      const d = B.desk(DESKH); d.position.copy(at(k, x, 0, z)); d.rotation.y = 0; W.sets[k].add(d); const ch = B.chair(); ch.position.copy(at(k, x, 0, z + 0.48)); W.sets[k].add(ch);
      W.seats.push({ root: at(k, x, 0, z + 0.42), rootY: 0, desk: at(k, x, DESKH + 0.005, z + 0.05) }); }
    const ss = [W.seats[0], W.seats[1], W.seats[2]]; void ss;
    spot(k, WC(WK, '#fff2e0'), [1.5, 2.9, 3.0], [-0.5, 0.6, -1.0], qn('rkey', WC(185, 200)), { angle: 1.0 });
    point(k, WC(WF, '#eaf2ff'), [0, 2.9, 0], qn('rfill', WC(3.5, 5)), 7);
    W.winL = new THREE.PointLight('#ff8a2a', 0, 9 * S, 1.6); W.winL.position.copy(at(k, -4.6, 1.8, -0.6)); scene.add(W.winL);
  }
  W.winR = Lr(-4.2, 1.6, -0.6);
  // the seat height for the jointed cast: sit on the chair's top (0.455 m) with the thighs level
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); const lb = new THREE.Box3(); c.legs.forEach((l) => l.traverse((o) => { if (o.isMesh && o.parent === l) lb.expandByObject(o); }));
    const thighBottom = (c.legs[0].getWorldPosition(v3()).y) - 0.08 * S; W.seatY = 0.455 * S - thighBottom + qn('sty2', 0) * S; W.seats.forEach((s) => { s.rootY = Lr(0, 0, 0).y + W.seatY; }); }
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, W.seatY, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); const lb = new THREE.Box3(); c.legs.forEach((l) => l.traverse((o) => { if (o.isMesh) lb.expandByObject(o); })); W.thighTop = lb.max.y / S; W.kneeZ = lb.min.z / S; console.warn(`seated legs top ${W.thighTop.toFixed(3)} m, front ${W.kneeZ.toFixed(3)} m, back ${(lb.max.z / S).toFixed(3)}`); }
  W.mySeat = 4;
  W.kids = [{ c: kidsAv[0], seat: 0 }, { c: kidsAv[1], seat: 2 }, { c: kidsAv[2], seat: 3 }, { c: kidsAv[3], seat: 7 }];
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  W.teacher = W.vill[0]; W.vkids = [{ v: W.vill[1], seat: 5 }, { v: W.vill[2], seat: 6 }];
  W.youRoom = (t) => { const s = W.seats[W.mySeat], u = clamp((t - T.inWin) / (T.seat - T.inWin)); const from = Lr(-4.3, 1.6, -0.6), to = s.root.clone(); to.y = s.rootY; const p = lp3(from, to, easeOut(u)); p.y += Math.sin(u * Math.PI) * 0.5 * S; return p; };
  // ---- effects
  W.sparks = TB.sparks(scene, 300); W.dust = TB.dustSprites(scene, 120); W.debris = TB.debris(scene, 400);
  W.fire = B.fireSprites(scene, 420); W.smoke = B.smokeSprites(scene, 160);
  W.rainM = rain(scene, 9000, v3(60 * S / 3.4, 30 * S / 3.4, 60 * S / 3.4).multiplyScalar(1)); W.rainM.U.uVel.value.set(-0.25 * S * 3, -9 * S, 0.1 * S); W.rainM.U.uLen.value = 0.55 * S; W.rainM.U.uWidth.value = 0.012 * S; W.rainM.U.uAlpha.value = qn('ra', 0.55); W.rainM.U.uColor.value.set(WC('#eee4d4', '#e6f0ff'));
  W.rip = ripples(scene, 600, 12 * S); W.rip.U.uAlpha.value = 0.45;
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;   // captions pop word to word, no opacity ramp
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  // compile every set up front (no white / half-built frame at a cut)
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep852 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn(`bus len ${BUS.len.toFixed(2)} acc ${W.busAcc.toFixed(2)} swerve ${W.swerve.toFixed(2)} hits ${W.binHits.map((x) => x.toFixed(2)).join(',')} rest ${W.restAt.toFixed(2)} @ ${(W.restPos.x).toFixed(2)},${W.restPos.z.toFixed(2)} school ${JSON.stringify(W.schoolBox.max.toArray().map((x) => +x.toFixed(1)))}`);
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  // rendered with --samples 1: no sub-frame accumulation
  return expose(ctx, renderAt, 1.0, T);
}
