// Episode 801: FIGHT-001 "One Inch Short" (video-farm stories/scripts/FIGHT-001_one_inch_short.md). Gojo vs Sukuna, 60.0 s,
// 9:16 first. Nothing Sukuna throws touches Gojo: every blow stops an inch short and the force goes sideways into the city.
// A shopfront, a street, a tower, the sky, a crater; the last clash erases the block; Gojo finds one thin cut on his cheek.
//
// TIME: every time below is OUTPUT time (the finished video). Two clocks run under it (one map for picture and sound):
//   the WORLD clock Wc(v): slows in the slow-motion beats (15.5-18, 34-35.2, 47.4-51, H12's crawl), never stops;
//   the FIGHTER clock Fc(v): the same, but frozen for each hit's hit-stop (the fighters hold at contact while rings, dust and
//   debris keep moving). A strike is sampled at clipHit + (Fc(v) - Fc(hit)), so every contact lands on its listed frame.
// The world: the street runs along z (north = -z), engine/fight801.js builds it and everything that breaks.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov ; ?noimp=1 (no impact frames).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, rng, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { initStage, applyEnv, shotAt, frame, expose, P } from '../engine/stage.js';
import { loadAnimSet, sample, blend, applyPose, aimArm, keyed, gripLocal, CLIPS } from '../engine/anims.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { installActionFX } from '../engine/actionfx.js';
import { pf } from '../engine/shadowtown.js';
import { loadPF, PF801, street, facades, glassFront, windowWave, chunks, dustCloud, cutInTwo, slashNet, brickShop,
  officeBlock, bowlCrater, orb, glowSprite, forceDome, holeMat, HOLES, installRings, crackOverlay, box, M, ROAD, WALK, OFZ, ballistic } from '../engine/fight801.js';

let ctx; const W = {};
const Q = new URLSearchParams(location.search);
const lp3 = (a, b, u) => a.clone().lerp(b, u);

// ---------------------------------------------------------------------------------------------------------------- light
const AFT = P({ top: '#4f86c9', horizon: '#f2dcb8', haze: '#e9d6b8', sunColor: '#ffd7a0', sunI: 3.6, sunDir: v3(0.6, 0.38, 0.42),
  sunDisc: 0, sunSize: 1, stars: 0, moon: 0, hemiSky: '#9fc0ea', hemiGround: '#7a6a5a', hemiI: 0.75, amb: 0.05, caus: '#ffffff', causI: 0,
  exposure: 1.0, vig: 0, win: 0, lamp: 0, fogNear: 500, fogFar: 2600, bloom: 0.02, envI: 0.6, saturation: 1.15, contrast: 1.06, bounce: 0.2 });
const DUST = { ...AFT, ...P({ haze: '#d8c09e', fogNear: 160, fogFar: 1500, hemiI: 0.85 }) };
const SKY = { ...AFT, ...P({ sunI: 4.0, hemiI: 0.95, fogNear: 1200, fogFar: 6000 }) };
const INSIDE = { ...AFT, ...P({ sunI: 2.2, hemiI: 0.9, amb: 0.16, fogNear: 400, fogFar: 1800 }) };

// ---------------------------------------------------------------------------------------------------------------- places
const SHOPZ = 80, FZ = 40, CRZ = -120, BIGR = 200, BIGD = 26, CR = 24, CD = 7, ERASE = 290;
const HZ0 = OFZ - 30;   // the hole in the office ceilings (x 0), where Gojo goes up

// ---------------------------------------------------------------------------------------------------------------- hits
// c: contact (output s), f: hit-stop frames, imp: impact frames ('i' film negative, 'w' white silhouettes on black,
// 'b' black silhouettes on grey, 'c' white silhouettes + cracked glass), s: scale, dir: the shake's world direction
const HITS = [
  { n: 1, c: 0.10, f: 3, imp: ['i'], s: 3, dir: v3(-1, 0, 0) }, { n: 2, c: 8.20, f: 4, imp: [], s: 4, dir: v3(-1, 0, 0) },
  { n: 3, c: 11.40, f: 4, imp: [], s: 4, dir: v3(-1, 0, 0) }, { n: 4, c: 13.20, f: 5, imp: ['b', 'i'], s: 5, dir: v3(1, 0, 0) },
  { n: 5, c: 18.00, f: 6, imp: ['w', 'b'], s: 6, dir: v3(-1, 0, -0.3) }, { n: 6, c: 21.30, f: 5, imp: [], s: 6, dir: v3(0, 0, -1) },
  { n: 7, c: 25.20, f: 6, imp: ['i', 'b'], s: 7, dir: v3(0, 0, -1) }, { n: 8, c: 28.40, f: 6, imp: [], s: 7, dir: v3(0, 0, -1) },
  { n: 9, c: 30.60, f: 7, imp: ['b', 'w'], s: 8, dir: v3(0, 1, 0) }, { n: 10, c: 35.20, f: 8, imp: ['i', 'b', 'i'], s: 9, dir: v3(0, -1, 0) },
  { n: 11, c: 47.40, f: 7, imp: ['w', 'b'], s: 9, dir: v3(1, 0, 0.5) }, { n: 12, c: 51.00, f: 8, imp: ['b', 'i', 'c'], s: 10, dir: v3(0, 0.3, 1) },
];
const H = Object.fromEntries(HITS.map((h) => [h.n, h.c]));
const FLURRY = [10.15, 10.42, 10.68, 10.92, 11.16, H[3]];   // six blows, the sixth is H3
const LAND10 = 35.78;   // Gojo hits the street standing (after H10 in the sky)
const CRAWL = 20 / 60;  // H12: a 0.15x crawl for 20 output frames after its hit-stop
const SNAP12 = H[12] + 8 / 60 + CRAWL;

// ---------------------------------------------------------------------------------------------------------------- clocks
const DT = 1 / 1200, NT = Math.ceil(62 / DT) + 2;
let WCT, FCT;
function speeds(v) {
  let sw = 1;
  if (v >= 15.5 && v < 18.0) sw = lerp(1, 0.5, smooth(15.5, 16.4, v));
  if (v >= 34.0 && v < 35.2) sw = lerp(1, 0.45, smooth(34.0, 34.2, v));
  if (v >= 47.4 && v < 51.0) sw = lerp(1, 0.4, smooth(47.4, 47.7, v));
  if (v >= H[12] + 8 / 60 && v < SNAP12) sw = 0.15;
  let sf = sw;
  for (const h of HITS) if (v >= h.c && v < h.c + h.f / 60 - 1e-6) sf = 0;
  return [sw, sf];
}
function buildClocks() {
  WCT = new Float64Array(NT); FCT = new Float64Array(NT);
  for (let i = 1; i < NT; i++) { const [a, b] = speeds((i - 0.5) * DT); WCT[i] = WCT[i - 1] + a * DT; FCT[i] = FCT[i - 1] + b * DT; }
}
const lookT = (T, v) => { const x = clamp(v / DT, 0, NT - 1.001), i = Math.floor(x), k = x - i; return T[i] + (T[i + 1] - T[i]) * k; };
const Wc = (v) => lookT(WCT, v), Fc = (v) => lookT(FCT, v);
function holdAt(v) { for (const h of HITS) { const k = Math.floor((v - h.c) * 60 + 1e-4); if (k >= 0 && k < h.f) return { h, k }; } return null; }

// ---------------------------------------------------------------------------------------------------------------- poses
const ST = { lR: [-14, 0, -4], lL: [10, 0, 4] };
const PK = { aR: [16, 0, 9], aL: [16, 0, -9] };   // hands in the pockets
const POCKETS = keyed([{ t: 0, ...PK, torso: [-3, 0, 0], neck: [-3, 0, 0] }, { t: 2.4, ...PK, torso: [-2, 0, 0], neck: [-1, 4, 0] }, { t: 4.8, ...PK, torso: [-3, 0, 0], neck: [-3, 0, 0] }], { loop: true });
const PWALK = keyed([{ t: 0, ...PK, torso: [-2, 0, 0], lR: [-24, 0, 0], lL: [24, 0, 0] }, { t: 0.45, ...PK, torso: [-2, 0, 0], lR: [24, 0, 0], lL: [-24, 0, 0], h: 0.985 }, { t: 0.9, ...PK, torso: [-2, 0, 0], lR: [-24, 0, 0], lL: [24, 0, 0], h: 1 }], { loop: true });
const WALKC = keyed([{ t: 0, aR: [20, 0, 6], aL: [-20, 0, -6], lR: [-24, 0, 0], lL: [24, 0, 0], torso: [4, 0, 0] }, { t: 0.4, aR: [-20, 0, 6], aL: [20, 0, -6], lR: [24, 0, 0], lL: [-24, 0, 0], torso: [4, 0, 0], h: 0.985 }, { t: 0.8, aR: [20, 0, 6], aL: [-20, 0, -6], lR: [-24, 0, 0], lL: [24, 0, 0], torso: [4, 0, 0], h: 1 }], { loop: true });
const PALM = keyed([{ t: 0, aR: [-30, 0, 6], aL: [16, 0, -9], torso: [4, 0, 0], ...ST }, { t: 0.12, ease: 'snap', aR: [-92, 0, -4], aL: [16, 0, -9], torso: [6, -10, 0], neck: [-2, 0, 0], ...ST }, { t: 1.0, aR: [-90, 0, -4], aL: [16, 0, -9], torso: [6, -10, 0], ...ST }]);
const POINT = keyed([{ t: 0, ...PK }, { t: 0.25, ease: 'out', aR: [-96, 0, -2], aL: [16, 0, -9], torso: [0, -8, 0], neck: [-2, 0, 0], ...ST }, { t: 1.6, aR: [-98, 0, -2], aL: [16, 0, -9], torso: [0, -8, 0], ...ST }]);
const ORBP = keyed([{ t: 0, ...PK }, { t: 0.6, ease: 'io', aR: [-72, 0, -24], aL: [-72, 0, 24], torso: [6, 0, 0], neck: [4, 0, 0], ...ST }, { t: 3, aR: [-74, 0, -26], aL: [-74, 0, 26], torso: [8, 0, 0], neck: [4, 0, 0], ...ST }]);
const ROLL = keyed([{ t: 0, ...PK, torso: [-3, 0, 0] }, { t: 0.35, aR: [-10, 0, 20], aL: [16, 0, -9], torso: [-3, 0, -8], neck: [-4, 0, 6] }, { t: 0.75, aR: [8, 0, 12], aL: [16, 0, -9], torso: [-4, 0, 4], neck: [-6, 0, -4] }, { t: 1.2, ...PK, torso: [-3, 0, 0], neck: [-5, 6, 0] }]);
const HAMMER = keyed([{ t: 0, aR: [-170, 0, -8], aL: [-170, 0, 8], torso: [-14, 0, 0], neck: [-10, 0, 0], lR: [-30, 0, 0], lL: [20, 0, 0] },
  { t: 0.45, aR: [-178, 0, -6], aL: [-178, 0, 6], torso: [-20, 0, 0], neck: [-12, 0, 0], lR: [-35, 0, 0], lL: [25, 0, 0] },
  { t: 0.62, ease: 'snap', aR: [-60, 0, -10], aL: [-60, 0, 10], torso: [22, 0, 0], neck: [8, 0, 0], lR: [-40, 0, 0], lL: [30, 0, 0] },
  { t: 1.4, aR: [-40, 0, -14], aL: [-40, 0, 14], torso: [14, 0, 0], neck: [4, 0, 0], lR: [-30, 0, 0], lL: [20, 0, 0] }]);
const XSLASH = keyed([{ t: 0, aR: [-120, 0, 60], aL: [-120, 0, -60], torso: [-6, 0, 0], lR: [-10, 0, 0], lL: [24, 0, 0] },
  { t: 0.5, aR: [-150, 0, 80], aL: [-150, 0, -80], torso: [-12, 0, 0] },
  { t: 0.66, ease: 'snap', aR: [-40, 0, -70], aL: [-40, 0, 70], torso: [16, 0, 0], lR: [-30, 0, 0], lL: [30, 0, 0] },
  { t: 1.6, aR: [-30, 0, -40], aL: [-30, 0, 40], torso: [10, 0, 0] }]);
const SLASH1 = keyed([{ t: 0, aR: [-60, 0, -10], aL: [-30, 0, 10], ...ST },
  { t: 0.4, aR: [-150, 0, 50], aL: [-30, 0, 10], torso: [-6, 20, 0], ...ST },
  { t: 0.5, ease: 'snap', aR: [-50, 0, -80], aL: [-20, 0, 14], torso: [14, -30, 0], lR: [-30, 0, 0], lL: [24, 0, 0] },
  { t: 1.4, aR: [-40, 0, -60], aL: [-20, 0, 14], torso: [10, -24, 0], lR: [-26, 0, 0], lL: [20, 0, 0] }]);
const TWOF = keyed([{ t: 0, aR: [-10, 0, 0], aL: [10, 0, -4] }, { t: 0.5, aR: [-150, 0, -6], aL: [10, 0, -4], neck: [-4, 0, 0] }, { t: 1.4, aR: [-152, 0, -6], aL: [10, 0, -4], neck: [-4, 0, 0] }]);
const FLYUP = keyed([{ t: 0, ...PK, lR: [4, 0, 0], lL: [-4, 0, 0], torso: [-2, 0, 0], neck: [6, 0, 0] }]);
const LEAPUP = keyed([{ t: 0, aR: [-160, 0, -10], aL: [-30, 0, 10], lR: [-50, 0, 0], lL: [10, 0, 0], torso: [-8, 0, 0], neck: [-14, 0, 0] }]);
const FALLEN = keyed([{ t: 0, hips: [-86, 0, 0], neck: [10, 0, 0], aR: [-10, 0, 70], aL: [-10, 0, -60], lR: [10, 0, -10], lL: [30, 0, 10], h: 0.18 }]);
const PANT = keyed([{ t: 0, torso: [18, 0, 0], neck: [-10, 0, 0], aR: [-30, 0, 10], aL: [-20, 0, -10], lR: [-30, 0, 0], lL: [24, 0, 0], h: 0.93 }, { t: 0.6, torso: [22, 0, 0], neck: [-6, 0, 0], aR: [-28, 0, 10], aL: [-18, 0, -10], lR: [-30, 0, 0], lL: [24, 0, 0], h: 0.91 }, { t: 1.2, torso: [18, 0, 0], neck: [-10, 0, 0], aR: [-30, 0, 10], aL: [-20, 0, -10], lR: [-30, 0, 0], lL: [24, 0, 0], h: 0.93 }], { loop: true });
const FIST = keyed([{ t: 0, aR: [-40, 0, 6], aL: [-50, 0, -10], torso: [6, 20, 0], lR: [-30, 0, 0], lL: [24, 0, 0], h: 0.94 }, { t: 1.2, aR: [10, 0, 16], aL: [-56, 0, -10], torso: [4, 34, 0], lR: [-34, 0, 0], lL: [26, 0, 0], h: 0.92 }]);
function registerClips() {
  Object.assign(CLIPS, { __pockets: POCKETS, __pwalk: PWALK, __walk: WALKC, __palm: PALM, __point: POINT, __orb: ORBP, __roll: ROLL, __hammer: HAMMER,
    __xslash: XSLASH, __slash1: SLASH1, __twof: TWOF, __flyup: FLYUP, __leapup: LEAPUP, __fallen: FALLEN, __pant: PANT, __fist: FIST, __run: CLIPS.ss_run });
}
const S_ = (n, t, o) => sample(n, t, o);
const strike = (name, clipHit, c, spd = 1) => (F) => S_(name, clipHit + (F - Fc(c)) * spd);
const loopP = (name, off = 0, spd = 1) => (F) => S_(name, (F + off) * spd, { loop: true });
const from = (name, v0, a = 0, spd = 1) => (F) => S_(name, a + (F - Fc(v0)) * spd);
const still = (name, a = 0) => () => S_(name, a);
function seq(list, v) {
  const F = Fc(v); let i = 0; for (let k = 0; k < list.length; k++) if (v >= list[k][0]) i = k;
  const cur = list[i][1](F); if (i === 0) return cur;
  const b = list[i][2] ?? 0.12, k = (F - Fc(list[i][0])) / b; return k >= 1 ? cur : blend(list[i - 1][1](F), cur, easeInOut(clamp(k)));
}
// a root track on the fighter clock: keys [outputT, x, y (above the ground), z, ry, ease?]
function track(keys, v) {
  const F = Fc(v); if (v <= keys[0][0]) return { p: v3(keys[0][1], keys[0][2], keys[0][3]), ry: keys[0][4] };
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (v < b[0]) {
      if (b[5] === 'jump') return { p: v3(a[1], a[2], a[3]), ry: a[4] };
      const fa = Fc(a[0]), fb = Fc(b[0]), u = clamp((F - fa) / Math.max(1e-6, fb - fa)), e = b[5] === 'lin' ? u : b[5] === 'out' ? easeOut(u) : b[5] === 'in' ? easeIn(u) : easeInOut(u);
      let d = b[4] - a[4]; d = Math.atan2(Math.sin(d), Math.cos(d));
      return { p: v3(lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e)), ry: a[4] + d * e };
    }
  }
  const l = keys[keys.length - 1]; return { p: v3(l[1], l[2], l[3]), ry: l[4] };
}

// ---------------------------------------------------------------------------------------------------------------- the strike solver
function limbTip(ch, Pp, ry, part, side) {
  ch.reset(); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, ry, 0); applyPose(ch, Pp, { travel: 0 }); ch.root.updateMatrixWorld(true);
  if (part === 'arm') return ch.arms[side].localToWorld(gripLocal(ch, side).clone());
  if (part === 'elbow') return ch.arms[side].localToWorld(gripLocal(ch, side).clone().multiplyScalar(0.5));
  return ch.legs[side].localToWorld(v3(0, -(ch.hipY ?? 2) * 0.92, 0.25));
}
function leadArm(ch, Pp, ry) { const f = v3(Math.sin(ry), 0, Math.cos(ry)); return limbTip(ch, Pp, ry, 'arm', 0).dot(f) >= limbTip(ch, Pp, ry, 'arm', 1).dot(f) ? 0 : 1; }
function leadLeg(ch, Pp, ry) { return limbTip(ch, Pp, ry, 'leg', 0).y >= limbTip(ch, Pp, ry, 'leg', 1).y ? 0 : 1; }
function headAt(ch, rootP, ry, Pp) { ch.reset(); ch.root.position.copy(rootP); ch.root.rotation.set(0, ry, 0); applyPose(ch, Pp, { travel: 0 }); ch.root.updateMatrixWorld(true); return new THREE.Box3().setFromObject(ch.head || ch.neck).getCenter(v3()); }
function solveRoot(ch, Pp, ry, part, side, target) { const tip = limbTip(ch, Pp, ry, part, side); return v3(target.x - tip.x, 0, target.z - tip.z); }
const INCH = 0.6, E = Math.PI / 2;
function solveAll() {
  const g = W.gojo, s = W.sukuna, po = S_('__pockets', 0), o = {};
  { const head = headAt(g, v3(-17, 0, SHOPZ), E, po), Pp = S_('cross_punch', 0.47), sd = leadArm(s, Pp, -E);
    o.s1 = solveRoot(s, Pp, -E, 'arm', sd, head.clone().add(v3(0.7 + INCH, 0, 0))); o.h1 = head.clone().add(v3(0.7 + INCH / 2, 0, 0)); }
  { o.g2 = v3(-3.2, 0, FZ); const pa = S_('__palm', 1.0), tipG = limbTip(g, pa, E, 'arm', 0).add(o.g2), Pp = S_('cross_punch', 0.47), sd = leadArm(s, Pp, -E);
    o.s2 = solveRoot(s, Pp, -E, 'arm', sd, tipG.clone().add(v3(INCH, 0, 0))); o.h2 = tipG.clone().add(v3(INCH / 2, 0, 0)); }
  { const head = headAt(g, o.g2, E, po), Pp = S_('cross_punch', 0.47), sd = leadArm(s, Pp, -E); o.s3 = solveRoot(s, Pp, -E, 'arm', sd, head.clone().add(v3(0.7 + INCH, -0.3, 0))); o.h3 = head.clone().add(v3(0.7 + INCH / 2, -0.3, 0)); }
  { const sh = headAt(s, o.s3, -E, S_('bouncing_guard', 0)), Pp = S_('roundhouse', 0.60), ld = leadLeg(g, Pp, E);
    o.g4 = solveRoot(g, Pp, E, 'leg', ld, sh.clone().add(v3(-0.9, -1.6, 0))); o.g4.z = FZ; o.h4 = sh.clone().add(v3(-0.9, -1.6, 0)); }
  o.s6 = v3(4, 0, -12);
  { const Pp = S_('hook_punch', 0.53), sd = leadArm(g, Pp, Math.PI); o.s8 = v3(0, 0, OFZ - 24);
    const sh = headAt(s, o.s8, 0, S_('bouncing_guard', 0)); const tgt = sh.clone().add(v3(0, -1.4, 0.9)); o.g8 = solveRoot(g, Pp, Math.PI, 'elbow', sd, tgt); o.g8.x = 0; o.h8 = tgt; }
  { o.g9 = v3(0, 0, HZ0); const head = headAt(g, o.g9, Math.PI, po), Pp = S_('uppercut', 0.37), sd = leadArm(s, Pp, 0);
    o.s9 = solveRoot(s, Pp, 0, 'arm', sd, head.clone().add(v3(0, -0.8 - INCH, -0.45))); o.s9.x = Math.max(-1.2, Math.min(1.2, o.s9.x)); o.h9 = head.clone().add(v3(0, -0.8 - INCH / 2, -0.4)); }
  { const head = headAt(g, v3(0, 240, o.g9.z), Math.PI, po), Pp = S_('__hammer', 0.62); s.reset(); s.root.position.set(0, 0, 0); s.root.rotation.set(0, Math.PI, 0); applyPose(s, Pp, { travel: 0 }); s.root.updateMatrixWorld(true);
    const tip = s.arms[0].localToWorld(gripLocal(s, 0).clone()); o.s10y = head.y + 0.7 + INCH - tip.y; o.h10 = head.clone().add(v3(0, 0.7 + INCH / 2, 0)); }
  o.g11 = v3(0, 0, CRZ + 7); o.s11 = v3(0, 0, CRZ - 4); o.h11 = v3(0, 4, CRZ + 5.6);
  o.g12 = v3(0, 0, CRZ + 3.2);
  { const Pp = S_('cross_punch', 0.47), sd = leadArm(s, Pp, 0), chest = headAt(g, o.g12, Math.PI, po).add(v3(0, -1.5, -1.9));
    o.s12 = solveRoot(s, Pp, 0, 'arm', sd, chest.clone().add(v3(0, 0, -INCH))); o.h12 = chest; o.s12arm = sd; }
  o.armC = leadArm(s, S_('cross_punch', 0.47), -E); o.armH = leadArm(s, S_('hook_punch', 0.53), -E); o.armU = leadArm(s, S_('uppercut', 0.37), 0);
  o.h5 = v3(31, 4.4, FZ); o.h7 = v3(0, 6, OFZ);
  return o;
}
// the crater floors under the fighters (they grow with the craters)
function groundY(x, z, tw) {
  let y = 0;
  if (tw >= W.T.c12) { const r = Math.hypot(x, z - CRZ) / BIGR, k = easeOut(clamp((tw - W.T.c12) / 1.4)); if (r < 1) y = Math.min(y, -BIGD * (1 - r * r) * k); }
  if (tw >= W.T.c10) { const r = Math.hypot(x, z - CRZ) / CR, k = easeOut(clamp((tw - W.T.c10) / 0.35)); if (r < 1) y = Math.min(y, -CD * (1 - r * r) * k); }
  return y;
}

// ---------------------------------------------------------------------------------------------------------------- choreography
let GK, SK, GP, SP;
function choreograph() {
  const s = W.sol, s10z = s.g9.z;
  GK = [
    [0, -17, 0, SHOPZ, E], [3.0, -6, 0, FZ, E, 'jump'], [7.55, -6, 0, FZ, E], [8.2, s.g2.x, 0, FZ, E, 'out'],
    [12.4, s.g2.x, 0, FZ, E], [12.95, s.g4.x, 0, FZ, E, 'io'], [19.9, s.g4.x, 0, FZ, E],
    [20.6, s.g4.x, 0, FZ, Math.PI, 'io'], [25.2, s.g4.x, 0, FZ, Math.PI],
    [25.2, 0, 0, OFZ + 34, Math.PI, 'jump'], [28.0, 0, 0, s.g8.z + 1.2, Math.PI, 'lin'], [H[8], 0, 0, s.g8.z, Math.PI, 'out'],
    [29.4, 0, 0, s.g8.z, Math.PI], [30.4, 0, 0, s.g9.z, Math.PI, 'io'],
    [H[9] + 7 / 60, 0, 0, s.g9.z, Math.PI], [31.7, 0, 52, s.g9.z, Math.PI, 'in'], [33.6, 0, 214, s.g9.z, Math.PI, 'out'],
    [34.0, 0, 236, s.g9.z, Math.PI, 'jump'], [H[10], 0, 240, s.g9.z, Math.PI, 'out'], [H[10] + 8 / 60, 0, 240, s.g9.z, Math.PI],
    [LAND10, 0, 0, CRZ, Math.PI, 'in'], [44.5, 0, 0, CRZ, Math.PI],
    [44.5, 0, 0, CRZ + CR + 6, Math.PI, 'jump'], [47.1, 0, 0, s.g11.z, Math.PI, 'io'], [H[11] + 7 / 60, 0, 0, s.g11.z, Math.PI],
    [47.9, 0, 0, s.g12.z, Math.PI, 'io'], [55.5, 0, 0, s.g12.z, Math.PI],
    [55.5, -5, 0, CRZ, E, 'jump'], [60, -5, 0, CRZ, E],
  ];
  const tF = H[4] + 5 / 60 + 0.18, tB = H[4] + 5 / 60 + 0.34;
  W.T.wallF = tF; W.T.wallB = tB;
  SK = [
    [0, s.s1.x, 0, SHOPZ, -E], [1.4, s.s1.x + 1.6, 0, SHOPZ, -E, 'out'], [3.0, 6, 0, FZ, -E, 'jump'], [7.55, 6, 0, FZ, -E], [8.2, s.s2.x, 0, FZ, -E, 'out'],
    [9.9, s.s2.x, 0, FZ, -E], [10.05, s.s3.x, 0, FZ, -E, 'io'], [H[4], s.s3.x, 0, FZ, -E],
    [tF, 34, 3.2, FZ, -E, 'lin'], [tB, 64, 3.0, FZ, -E, 'lin'], [H[4] + 1.2, 100, 0, FZ, -E, 'out'],
    [15.5, 58, 0, FZ, -E, 'jump'], [17.1, 33, 0, FZ, -E, 'lin'], [19.0, 33, 0, FZ, -E],
    [19.35, 20, 12, 10, -E - 0.6, 'out'], [19.75, 4, 0, -12, 0, 'in'], [23.0, 4, 0, -12, 0],
    [25.2, 0, 1.0, OFZ - 8, 0, 'lin'], [27.0, 0, 0, OFZ - 22, 0, 'out'], [28.1, 0, 0, s.s8.z, 0, 'io'],
    [H[8] + 6 / 60, 0, 0, s.s8.z, 0], [28.9, 0, 2.6, OFZ - 62, 0, 'out'], [29.25, 0, 0, OFZ - 66, 0, 'in'],
    [29.75, 0, 0, OFZ - 66, 0], [30.3, s.s9.x, 0, s.s9.z, 0, 'io'], [31.3, s.s9.x, 0, s.s9.z, 0],
    [31.6, 0, 30, s.g9.z - 3, 0, 'in'], [33.6, 0, 200, s.g9.z - 3, 0, 'out'],
    [34.0, 0, 252, s10z - 1.5, Math.PI, 'jump'], [H[10], 0, s.s10y, s10z - 0.6, Math.PI, 'io'], [36.2, 0, 256, s10z - 4, Math.PI, 'out'],
    [38.2, 0, 70, CRZ - CR - 4, 0, 'jump'], [38.75, 0, 0.9, CRZ - CR - 4, 0, 'in'], [44.5, 0, 0.9, CRZ - CR - 4, 0],
    [44.5, 0, 0, CRZ - CR - 6, 0, 'jump'], [47.1, 0, 0, s.s11.z, 0, 'io'], [H[11] + 7 / 60, 0, 0, s.s11.z, 0],
    [47.9, s.s12.x, 0, s.s12.z, 0, 'io'], [55.5, s.s12.x, 0, s.s12.z, 0],
    [55.5, 5, 0, CRZ, -E, 'jump'], [60, 5, 0, CRZ, -E],
  ];
  GP = [
    [0, loopP('__pockets')], [7.5, loopP('__run'), 0.08], [8.05, from('__palm', 8.05), 0.06], [9.4, loopP('__pockets'), 0.5],
    [12.4, strike('roundhouse', 0.60, H[4], 1.2), 0.15], [14.3, loopP('__pockets'), 0.5],
    [20.9, from('__point', 20.9), 0.1], [23.6, loopP('__pockets'), 0.5],
    [25.2, loopP('__pwalk'), 0.05], [28.0, strike('hook_punch', 0.53, H[8], 1.3), 0.1], [28.9, loopP('__pockets'), 0.4],
    [29.4, loopP('__pwalk'), 0.15], [30.4, loopP('__pockets'), 0.15],
    [H[9] + 7 / 60, still('__flyup'), 0.1], [LAND10 + 0.02, loopP('__pockets'), 0.1],
    [44.5, loopP('__run'), 0.05], [47.05, loopP('__pockets'), 0.12],
    [47.5, from('__orb', 47.5), 0.2], [55.5, loopP('__pockets'), 0.05], [58.4, from('__roll', 58.4), 0.15],
  ];
  SP = [
    [0, strike('cross_punch', 0.47, H[1])], [0.9, loopP('bouncing_guard'), 0.5],
    [3.0, loopP('bouncing_guard'), 0.01], [7.5, loopP('__run'), 0.1], [7.9, strike('cross_punch', 0.47, H[2], 1.4), 0.08], [9.1, loopP('bouncing_guard'), 0.4],
    ...FLURRY.map((c, i) => [c - 0.2, strike(i % 2 ? 'hook_punch' : 'cross_punch', i % 2 ? 0.53 : 0.47, c, 1.8), 0.06]),
    [11.65, loopP('bouncing_guard'), 0.3],
    [H[4], from('hitFly', H[4], 0.05), 0.04], [H[4] + 1.2, still('__fallen'), 0.2],
    [15.5, loopP('__walk'), 0.05], [16.9, from('__twof', 16.9), 0.2], [17.5, from('__slash1', 17.5, 0), 0.15],
    [18.9, still('__leapup'), 0.15], [19.75, loopP('bouncing_guard'), 0.15],
    [22.95, from('hitFly', 22.95, 0.03), 0.04], [26.9, still('__fallen'), 0.2],
    [27.4, from('struggleUp', 27.4, 0, 2.3), 0.1], [28.1, loopP('bouncing_guard'), 0.15],
    [H[8], from('react_body', H[8], 0.15), 0.04], [28.75, from('hitFly', 28.75, 0.06), 0.1], [29.25, still('__fallen'), 0.08],
    [29.3, from('struggleUp', 29.3, 0, 3.2), 0.08], [29.8, loopP('__run'), 0.1],
    [30.1, strike('uppercut', 0.37, H[9], 1.0), 0.06], [31.3, still('__leapup'), 0.2],
    [34.0, from('__hammer', H[10], 0.62), 0.05], [36.2, still('__leapup'), 0.3],
    [38.2, still('__leapup'), 0.01], [38.75, loopP('__pant'), 0.2],
    [44.5, loopP('__run'), 0.05], [46.75, from('__xslash', H[11], 0.66), 0.08],
    [47.9, from('__fist', 47.9), 0.4], [50.4, strike('cross_punch', 0.47, H[12], 0.5), 0.2],
    [55.5, loopP('__pant', 0, 0.7), 0.05],
  ];
}

// ---------------------------------------------------------------------------------------------------------------- the camera
// a two-shot: both full bodies inside the 4:5 centre (the medium shot), from azimuth az (0 = from +x, pi/2 = from +z)
const CROP = 1350 / 1920;
function two(v, o = {}) {
  const a = W.gR(v).p, b = W.sR(v).p, m = a.clone().lerp(b, 0.5);
  const az = o.az ?? 1.2, el = o.el ?? 0.08, fov = o.fov ?? 62, dir = v3(Math.cos(az), 0, Math.sin(az));
  const vf = fov * Math.PI / 360, tv = Math.tan(vf) * (o.crop ?? CROP), th = Math.tan(vf) * 1080 / 1920;
  const ab = b.clone().sub(a), perp = Math.abs(ab.x * dir.z - ab.z * dir.x);
  const near = Math.max(a.clone().sub(m).dot(dir), b.clone().sub(m).dot(dir), 0);
  const hY = Math.abs(a.y - b.y);
  const d = Math.max((o.H ?? 7.4) / 2 / tv + hY / 2 / tv + near, (perp / 2 + 2.2) / th + near) * (o.k ?? 1.0);
  const look = m.clone().add(v3(0, o.ly ?? 2.9, 0));
  const pos = look.clone().addScaledVector(dir, d * Math.cos(el)).add(v3(0, d * Math.sin(el), 0));
  pos.y = Math.max(pos.y, (o.minY ?? 0.9) + groundY(pos.x, pos.z, Wc(v)));
  return { pos, look, fov };
}
function shots() {
  const S = [], add = (name, t0, f) => S.push({ name, t0: () => t0, f, t1: () => 0 });
  const s = W.sol, g4 = s.g4.x;
  // 1 the hook: low three-quarter, the shop behind Gojo; held to H1, then a slow pull back and up
  add('hook', 0, (u, v) => { const k = easeInOut(smooth(1.0, 3.0, v)); const lk = v3(-15.4, lerp(3.4, 4.2, k), SHOPZ - 0.6);
    return { pos: lp3(v3(-2.8, 1.5, SHOPZ + 12.6), v3(1.5, 4.2, SHOPZ + 19.5), k), look: lk, fov: lerp(62, 64, k) }; });
  // 2 the stare-down: down the street's axis, side-on, a slow push-in
  add('stare', 3.0, (u) => ({ pos: lp3(v3(0, 2.8, FZ + 26), v3(0, 2.9, FZ + 21.5), easeInOut(u)), look: v3(0, 3.0, FZ), fov: 62 }));
  // 3 the dash, a 90 degree whip into H2, hold, pull back to show the windows
  add('dash', 6.5, (u, v) => { const w = easeInOut(smooth(7.55, 8.05, v)), pb = easeInOut(smooth(8.9, 10.0, v));
    return two(v, { az: lerp(Math.PI / 2 + 1.25, Math.PI / 2 + 0.12, w), el: lerp(0.06, 0.32, pb), k: lerp(1.05, 2.4, pb), fov: 62 }); });
  // 4 the orbit: 180 degrees round the flurry, a slight push on H4
  add('orbit', 10.0, (u, v) => two(v, { az: lerp(Math.PI / 2 + 0.12, Math.PI / 2 + 0.12 - Math.PI, easeInOut(smooth(10.0, 13.15, v))), el: 0.08, k: lerp(1.15, 0.98, smooth(12.3, 13.2, v)), fov: 62 }));
  // 5 the tunnel: whip pan to look down the line of the holes
  add('tunnel', H[4] + 5 / 60 + 0.06, (u, v) => { const w = easeOut(smooth(H[4] + 0.1, H[4] + 0.42, v)), pb = easeInOut(smooth(14.4, 15.5, v));
    // the whip ends on the shop from the street: Gojo full height, the hole and the dust jet beyond him
    const p = v3(g4 - 8, 5.5, FZ + 38), lk0 = v3(g4 - 26, 4, FZ + 16), lk1 = v3(g4 + 11, lerp(4.5, 5.0, pb), FZ);
    return { pos: p.add(v3(pb * 1.5, 0, -pb * 4)), look: lp3(lk0, lk1, w), fov: 60 }; });
  // 6 low behind Gojo's legs, Sukuna small in the hole
  add('back', 15.5, (u) => ({ pos: lp3(v3(g4 - 13, 1.0, FZ + 3.4), v3(g4 - 12.4, 1.0, FZ + 3.2), u), look: v3(34, 5.6, FZ), fov: 44 }));
  // 7 H5: crane up to overhead, the street a vertical strip
  add('crane', 17.95, (u, v) => { const k = easeInOut(smooth(18.1, 20.6, v));
    return { pos: lp3(v3(g4 - 15, 6.5, FZ + 7), v3(4, 150, FZ + 34), k), look: lp3(v3(20, 4.5, FZ - 3), v3(0, 0, FZ - 18), k), fov: lerp(60, 54, k) }; });
  // 8 the pull and the ball: Gojo points, the wreckage gathers, the ball is flung and carries Sukuna north
  add('pull', 20.7, (u) => ({ pos: lp3(v3(g4 + 15, 6.5, FZ + 21), v3(g4 + 16, 7.0, FZ + 17), u), look: v3(g4 + 1.5, 5.0, FZ - 5), fov: 62 }));
  add('track', 22.85, (u, v) => { const c = W.ballC(v); return { pos: v3(c.x + 14, 5.0, c.z + 12), look: c.clone().add(v3(0, -0.6, -3)), fov: 60 }; });
  // 9 H7 and the walk in, behind Gojo
  add('lobby', 25.05, (u, v) => { const g = W.gR(v).p; return { pos: g.clone().add(v3(3.4, 4.6, 13.5)), look: g.clone().add(v3(0, 6.5, -14)), fov: 60 }; });
  // 10 the office floor from its corner, high; a short push on H8
  add('office', 28.05, (u, v) => ({ pos: lp3(v3(-17, 7.6, OFZ - 9), v3(-15, 7.2, OFZ - 12), easeInOut(smooth(28.2, 29.4, v))), look: v3(0, 2.6, OFZ - 38), fov: 62 }));
  // 11 the rocket: up with Gojo through the floors and out into the sky
  add('rocket', 30.35, (u, v) => { const g = W.gR(v).p; const y = Math.max(g.y, 0); return { pos: v3(10, y + lerp(2.2, -3, smooth(31.5, 33.5, v)), s.g9.z + lerp(9, -1, smooth(30.9, 31.6, v))), look: v3(0, y + 3.2, s.g9.z), fov: 66 }; });
  // 12 the sky, Dutch 15 degrees, held; H10
  add('sky', 34.0, () => ({ pos: v3(17, 236, s.g9.z - 15), look: v3(0, 244, s.g9.z), fov: 56, roll: 0.26 }));
  // 13 H10 lands: a high wide over the street, the crater centred; pull back
  add('quake', H[10] + 8 / 60 + 0.22, (u, v) => { const k = easeOut(smooth(LAND10, 38.0, v)); return { pos: lp3(v3(5, 64, CRZ + 66), v3(8, 98, CRZ + 108), k), look: v3(0, 0, CRZ - 6), fov: 58 }; });
  // 14 the lull, low on the rim: Sukuna on the rim in the foreground, Gojo small in the middle
  add('rim', 38.0, () => ({ pos: v3(3.2, 10, CRZ - CR - 14), look: v3(0, -5, CRZ), fov: 56 }));
  // 15 Sukuna, waist up: "Still one inch."
  add('line', 41.0, (u, v) => { const p = W.sR(v).p; return { pos: p.clone().add(v3(2.2, 4.4, 9.2)), look: p.clone().add(v3(0, 3.9, 0)), fov: 52 }; });
  // 16 back to the rim wide
  add('rim2', 42.2, (u) => ({ pos: lp3(v3(-3.2, 9.6, CRZ - CR - 14), v3(-2.8, 9.4, CRZ - CR - 12.8), u), look: v3(0, -5, CRZ), fov: 56 }));
  // 17 the charge: a side dolly along the crater, a slight push on H11
  add('charge', 44.5, (u, v) => two(v, { az: Math.PI / 2 - 0.2, el: 0.14, k: lerp(1.15, 1.0, smooth(46.6, 47.4, v)), fov: 62 }));
  // 18 0.4x push-in from wide to a medium two-shot (both still full height)
  add('push', 47.4 + 7 / 60, (u, v) => two(v, { az: 0.42, el: 0.07, k: lerp(1.9, 1.0, easeInOut(smooth(47.6, 51.0, v))), fov: lerp(64, 58, smooth(47.6, 51.0, v)) }));
  // 19 the snap: ripped back and up, the ring crossing the city
  add('blast', SNAP12, (u, v) => { const k = 1 - Math.pow(1 - smooth(SNAP12, SNAP12 + 1.3, v), 3);
    return { pos: lp3(v3(10, 4, CRZ + 22), v3(10, 190, CRZ + 420), k), look: lp3(v3(0, 4, CRZ), v3(0, 10, CRZ - 40), k), fov: lerp(60, 64, k) }; });
  // 20 the aftermath: one long crane up and back
  add('after', 52.6, (u, v) => { const k = easeInOut(smooth(52.6, 55.5, v)); return { pos: lp3(v3(10, 190, CRZ + 420), v3(14, 260, CRZ + 520), k), look: lp3(v3(0, 10, CRZ - 40), v3(0, -10, CRZ - 70), k), fov: 64 }; });
  // 21 down in the crater: the two of them; then Gojo's cheek
  add('floor', 55.5, () => ({ pos: v3(0.6, -BIGD + 3.0, CRZ + 19), look: v3(0, -BIGD + 3.4, CRZ), fov: 60 }));
  add('cheek', 56.55, (u, v) => { const g = W.gR(v).p; return { pos: g.clone().add(v3(4.6, 4.9, 3.2)), look: g.clone().add(v3(0, 4.6, 0)), fov: 48 }; });
  // 22 the two-shot wide, a slight push on the line
  add('final', 57.6, (u) => ({ pos: lp3(v3(0.5, -BIGD + 3.1, CRZ + 18), v3(0.4, -BIGD + 3.2, CRZ + 15.5), easeInOut(u)), look: v3(0, -BIGD + 3.3, CRZ), fov: 60 }));
  S.forEach((x, i) => { if (S[i + 1]) { const t1 = S[i + 1].t0(); x.t1 = () => t1; } });
  S[S.length - 1].t1 = () => 61;
  return S;
}

// ---------------------------------------------------------------------------------------------------------------- the world
function world() {
  const { scene } = ctx;
  W.street = street(scene);
  W.street.traverse((m) => { if (m.isMesh && m.material && !m.material.userData.holed) { holeMat(m.material); m.material.userData.holed = true; } });
  // buildings both sides; the H1 shop (west) and the brick shop (east) are built here
  W.blds = facades(scene, { zFrom: 230, zTo: OFZ + 6, reserve: [{ side: -1, z0: 44, z1: 102 }, { side: 1, z0: 22, z1: 58 }], seed: 5 });
  // the skyline behind the office block and both sides of the far end
  const far = [['art-deco-setback-tower-b3a788', 0, OFZ - 150, 1.0], ['office-tower-1538cc', -95, -520, 1.3], ['office-tower-1538cc', 120, -560, 1.4], ['postwar-apartment-slab-cee5f9', -140, -380, 1.2],
    ['art-deco-setback-tower-b3a788', 210, -420, 1.1], ['office-tower-1538cc', -230, -260, 1.2], ['postwar-apartment-slab-cee5f9', 230, -180, 1.1], ['art-deco-setback-tower-b3a788', -260, -620, 1.3],
    ['office-tower-1538cc', 40, -700, 1.6], ['brick-church-322885', -120, -170, 1.0]];
  W.skyline = far.map(([id, x, z, sc]) => pf(id, { x, z, s: sc, parent: scene }));
  W.tower = W.skyline[0];
  // the H1 shop: a deep, open-fronted shop with a glass front, a sign and a dark interior
  { const g = new THREE.Group(); scene.add(g); W.shop1 = g; const x0 = -WALK, xb = -WALK - 26, z0 = 46, z1 = 100, h = 18;
    box(26, h, 0.8, M.stone, (x0 + xb) / 2, h / 2, z0, g); box(26, h, 0.8, M.stone, (x0 + xb) / 2, h / 2, z1, g); box(0.8, h, z1 - z0, M.stone, xb, h / 2, (z0 + z1) / 2, g);
    box(27, 1, z1 - z0 + 1.6, M.stone, (x0 + xb) / 2, h + 0.5, (z0 + z1) / 2, g); box(1.2, h - 11.5, z1 - z0, M.stone, x0 - 0.6, 11.5 + (h - 11.5) / 2, (z0 + z1) / 2, g);
    box(26, 0.3, z1 - z0, M.interior, (x0 + xb) / 2, 0.15, (z0 + z1) / 2, g);
    for (let i = 0; i < 4; i++) box(1.4, 5, 8, M.frame, xb + 4 + i * 5, 2.5, z1 - 6 - (i % 2) * 18, g);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#7a1f1f'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffe9c2'; x.font = '900 70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NOODLE BAR', 256, 68);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    W.sign1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.4), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, side: THREE.DoubleSide })); W.sign1.rotation.y = Math.PI / 2; scene.add(W.sign1);
    W.glass1 = glassFront(scene, { x0: x0 + 0.1, z0: z0 + 1, z1: z1 - 1, y0: 0.6, y1: 11.2, cols: 7, rows: 2, seed: 12, n: 9 });
    W.dust1 = dustCloud(scene, { count: 30, seed: 4, size: 7, life: 6, color: '#cbb9a1' }); }
  // the brick corner shop (H4): two walls in line take a body-shaped hole each
  W.brick = brickShop(scene, { xf: WALK, xb: WALK + 30, z0: 24, z1: 56, h: 16 });
  W.dust4 = [dustCloud(scene, { count: 24, seed: 8, size: 5, life: 7, color: '#b49a84' }), dustCloud(scene, { count: 24, seed: 9, size: 5, life: 7, color: '#b49a84' })];
  // street furniture: lamps both sides, a few props
  W.lamps = [];
  for (let z = 210; z > OFZ + 20; z -= 44) for (const sd of [-1, 1]) { if ((Math.abs(z - FZ) < 12 || (z > 30 && z < 118)) && sd < 0) continue; W.lamps.push(pf('street-lamp-136745', { x: sd * (ROAD + 3), y: 0.5, z: z + (sd > 0 ? 22 : 0), ry: sd < 0 ? Math.PI / 2 : -Math.PI / 2, parent: scene })); }
  [['newsstand-6dfd65', -27, 20, Math.PI / 2], ['mailbox-8e36e8', 25, 100, -Math.PI / 2], ['fire-hydrant-b68b17', 22.5, -40, 0], ['wire-trash-basket-269c1c', -23, 120, 0], ['parking-meter-e9cf71', 22.5, 140, 0],
    ['street-tree-0d33f3', -28, 150, 0], ['street-tree-0d33f3', 28, -70, 0], ['street-tree-0d33f3', -28, -210, 0], ['traffic-light-b217a2', 22, -250, -Math.PI / 2]].forEach(([id, x, z, ry]) => W.lamps.push(pf(id, { x, y: 0.5, z, ry, parent: scene })));
  // H3: the lamp post behind Gojo
  W.lamp3 = new THREE.Group(); W.lamp3.position.set(-ROAD - 3, 0.5, FZ); scene.add(W.lamp3); pf('street-lamp-136745', { ry: Math.PI / 2, parent: W.lamp3 });
  // parked cars (H2 rocks them; H5 cuts two; H10 flips the ones by the crater)
  const car = (id, x, z, ry) => { const o = pf(id, { x, z, ry, parent: scene }); return { o, p: v3(x, 0, z), ry }; };
  W.cars = [car('yellow-cab-8df4a0', 15.5, 118, Math.PI), car('town-car-56eeb6', -15.5, 140, 0), car('compact-hatchback-386417', 15.5, 74, Math.PI), car('police-cruiser-a2d25e', -15.5, 4, 0),
    car('delivery-truck-a9537e', 15.5, -60, Math.PI), car('town-car-56eeb6', -15.5, -230, 0), car('yellow-cab-8df4a0', 15.5, -200, Math.PI)];
  W.flip = [car('compact-hatchback-386417', 14.5, CRZ + 18, Math.PI), car('yellow-cab-8df4a0', -15, CRZ - 14, 0), car('police-cruiser-a2d25e', 15, CRZ - 30, Math.PI)];
  // H5 cuts two cars and two lamps; H6 pulls them into the ball
  const cA = car('yellow-cab-8df4a0', 15.5, 10, Math.PI), cB = car('compact-hatchback-386417', -15.5, -18, 0);
  const cutAt = (c) => { const d = c.p.clone().sub(W.sol.h5).setY(0).normalize(); return cutInTwo(c.o, v3(-d.z, 0.25, d.x), c.p.clone().add(v3(0, 2, 0))); };
  W.cut = [cutAt(cA), cutAt(cB)]; W.cutCars = [cA, cB];
  W.bl = [new THREE.Group(), new THREE.Group()]; [[ROAD + 3, 0.5, -2], [-ROAD - 3, 0.5, 18]].forEach(([x, y, z], i) => { W.bl[i].position.set(x, y, z); scene.add(W.bl[i]); pf('street-lamp-136745', { ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, parent: W.bl[i] }); });
  W.rocks = []; { const r = rng(21); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + r() * 0.9, 0), M.rubble); m.castShadow = true; m.position.set((r() - 0.5) * 24, 0.6, FZ - 20 - r() * 30); scene.add(m); m.visible = false; W.rocks.push(m); } }
  // the slash net (H5) and the scars it leaves in the road
  W.slashDirs = [];
  { const r = rng(55); for (let i = 0; i < 11; i++) { const a = lerp(-0.55, 0.95, i / 10) + (r() - 0.5) * 0.08; W.slashDirs.push({ dir: v3(-Math.cos(a), 0, -Math.sin(a)), len: 260, y: i % 2 ? 0.25 : 0.4 + r() * 7.5, tilt: (r() - 0.5) * 0.3, trail: 120, flat: i % 2 === 1 }); } }
  W.slash5 = slashNet(scene, W.slashDirs, { color: '#ffffff', speed: 420, width: 0.4 });
  W.scars = W.slashDirs.map((L) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), new THREE.MeshBasicMaterial({ color: '#111114', polygonOffset: true, polygonOffsetFactor: -4 })); m.geometry.translate(0.5, 0, 0); m.rotation.set(-Math.PI / 2, 0, Math.atan2(-L.dir.z, L.dir.x)); scene.add(m); m.visible = false; return { m, L }; });
  // the office block and its floors (H7-H9)
  W.office = officeBlock(scene, { zf: OFZ, w: 70, d: 120, fh: 11, floors: 4 });
  W.paper = paper(scene, 160);
  W.colCut = cutInTwo(W.office.column, v3(0.35, 1, 0.2), W.office.column.position.clone().add(v3(0, 1, 0)));
  W.dust7 = dustCloud(scene, { count: 18, seed: 17, size: 5, life: 3.5, color: '#d4ccc2' , opacity: 0.35 });
  W.dust8 = dustCloud(scene, { count: 22, seed: 18, size: 4, life: 5, color: '#d8d2ca' });
  // H10's crater, the cars by it, its dust wall; H12's crater
  W.cr10 = bowlCrater(scene, { R: CR, D: CD, at: v3(0, 0, CRZ), seed: 5, rimH: 2.2 });
  W.dust10 = [dustCloud(scene, { count: 40, seed: 31, size: 12, life: 10, color: '#cdb89c' }), dustCloud(scene, { count: 30, seed: 32, size: 14, life: 10, color: '#c8b296' })];
  W.ch10 = chunks(scene, { count: 70, seed: 33, size: 0.9, mat: M.rubble });
  W.cr12 = bowlCrater(scene, { R: BIGR, D: BIGD, at: v3(0, 0, CRZ), seed: 9, rimH: 9, grow: 1.4, slabs: 60 });
  W.dome = forceDome(scene); W.dome.position.set(0, 0, CRZ + 2);
  W.ch12 = chunks(scene, { count: 110, seed: 41, size: 0.9, mat: M.rubble });
  W.dust12 = Array.from({ length: 6 }, (_, i) => dustCloud(scene, { count: 30, seed: 50 + i, size: 40, life: 14, color: '#a9a49c', opacity: 0.35 }));
  // H11's slash wave and the two buildings it cuts
  W.slash11 = slashNet(scene, [{ dir: v3(0, 0, 1), len: 420, y: 4, tilt: 0.75, trail: 220 }, { dir: v3(0, 0, 1), len: 420, y: 4, tilt: -0.75, trail: 220 }], { color: '#fff1f1', speed: 300, width: 1.6, life: 0.7 });
  W.cut11 = [-1, 1].map((sd) => { const b = W.blds.filter((m) => Math.sign(m.position.x) === sd).sort((p, q) => Math.abs((p.userData.bb.z0 + p.userData.bb.z1) / 2 + 80) - Math.abs((q.userData.bb.z0 + q.userData.bb.z1) / 2 + 80))[0];
    const bb = b.userData.bb; return { c: cutInTwo(b, v3(-sd * 0.55, 1, 0.35), v3((bb.x0 + bb.x1) / 2, bb.h * 0.5, (bb.z0 + bb.z1) / 2)), sd, bb }; });
  // the window wave (H2): every window down both sides
  const wins = [];
  W.blds.forEach((b) => { const bb = b.userData.bb, sd = Math.sign((bb.x0 + bb.x1) / 2); if ((bb.z0 + bb.z1) / 2 < -230) return;
    for (let y = 7; y < Math.min(bb.h - 3, 32); y += 8) for (let z = bb.z0 + 4; z < bb.z1 - 3; z += 8) wins.push({ p: v3(sd * (WALK - 0.2), y, z), n: v3(-sd, 0, 0), wz: 4.5, h: 4 }); });
  W.wave = windowWave(scene, wins, { seed: 4, per: 6 });
  // orbs (H12), the fist's flame, the glint at the inch
  W.orbR = orb('#ff3b3b', 0.38); W.orbB = orb('#3b7bff', 0.38); W.orbV = orb('#a64bff', 0.6); [W.orbR, W.orbB, W.orbV].forEach((o) => scene.add(o));
  W.flame = glowSprite('#ff7a2a', 3.4); scene.add(W.flame);
  W.inch = glowSprite('#cfe4ff', 1.2); scene.add(W.inch);
  W.bloodMat = new THREE.MeshBasicMaterial({ color: '#b0101a', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
}
// paper: flat white sheets that flutter down (the office's blizzard)
function paper(scene, n) {
  const r = rng(77), L = Array.from({ length: n }, () => ({ v: v3(r() - 0.5, r(), r() - 0.5), ph: r() * 6.28, sp: 1.5 + r() * 2, s: 0.5 + r() * 0.4 }));
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.75), new THREE.MeshStandardMaterial({ color: '#f4f2ec', side: THREE.DoubleSide, roughness: 0.9 }), n); im.frustumCulled = false; scene.add(im);
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let T0 = 1e9, AT = v3(), DIR = v3();
  im.fire = (t0, at, dir) => { T0 = t0; AT = at.clone(); DIR = dir.clone(); };
  im.set = (tw) => { const a = tw - T0; L.forEach((c, i) => {
    if (a <= 0) { Mx.makeScale(0, 0, 0); im.setMatrixAt(i, Mx); return; }
    const k = 1 - Math.exp(-a * 2.2), p = AT.clone().add(DIR.clone().multiplyScalar(14 * k * (0.4 + c.v.y))).add(v3(c.v.x * 16 * k, 6 * c.v.y * k, c.v.z * 16 * k));
    p.y = Math.max(0.3, p.y - a * c.sp * 0.6) + 0.4 * Math.sin(a * 3 + c.ph); p.x += Math.sin(a * 2 + c.ph) * 0.6;
    Mx.compose(p, q.setFromEuler(e.set(a * 2.1 + c.ph, a * 1.3, Math.sin(a * 3 + c.ph))), v3(c.s, c.s, c.s)); im.setMatrixAt(i, Mx); }); im.instanceMatrix.needsUpdate = true; };
  return im;
}
// a strip of blood stuck to a body part (a little quad in that part's local space)
function bloodOn(part, local, w, h, rz = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), W.bloodMat); m.position.copy(local); m.rotation.set(0, 0, rz); part.add(m); m.visible = false; return m; }

// ---------------------------------------------------------------------------------------------------------------- the ball (H6)
function ballSetup() {
  const r = rng(91); W.pieces = [];
  W.cut.forEach((c) => [0, 1].forEach((i) => W.pieces.push({ kind: 'half', c, i })));
  W.bl.forEach((o) => W.pieces.push({ kind: 'obj', o }));
  W.rocks.forEach((o) => W.pieces.push({ kind: 'obj', o }));
  W.pieces.forEach((p, i) => { const a = i / W.pieces.length * Math.PI * 2 * 2.3, z = (r() - 0.5) * 2; const d = v3(Math.cos(a), z * 0.5, Math.sin(a)).normalize();
    p.slot = d.multiplyScalar(p.kind === 'half' ? 2.2 : 3.4); p.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); p.delay = r() * 0.12;
    if (p.kind === 'obj') p.base = p.o.position.clone(); });
  const g4 = W.sol.g4.x;
  W.ballC = (v) => {
    const F = Fc(v), c0 = v3(g4 + 0.4, 6.4, FZ - 10.5);
    if (v < 22.5) return c0.clone().add(v3(0, 0.25 * Math.sin(F * 3), 0));
    if (v < 23.0) { const u = easeIn(clamp((F - Fc(22.5)) / (Fc(23.0) - Fc(22.5)))); return lp3(c0, W.sR(23.0).p.clone().add(v3(0, 3.6, 4.6)), u); }
    if (v < 25.2) return W.sR(v).p.clone().add(v3(0, 3.6, 4.6));
    const end = v3(-9, 4.2, OFZ - 5), // to the side: Gojo walks past it, not through it
    st = W.sR(25.2).p.clone().add(v3(0, 3.6, 4.6)), u = easeOut(clamp((F - Fc(25.2)) / 0.45));
    const p = lp3(st, end, u); p.y += Math.sin(u * Math.PI) * 1.2; return p;
  };
}
function ballPose(v, tw) {
  const F = Fc(v), tCut = Wc(H[5]);
  const rest = (p) => {
    if (p.kind === 'half') { const c = W.cutCars[W.cut.indexOf(p.c)], sl = 1.3 * easeOut(clamp((tw - tCut - 0.05) / 0.6)), r0 = p.c.rest(p.i);
      const n = c.p.clone().sub(W.sol.h5).setY(0).normalize(), nn = v3(-n.z, 0, n.x); return { pos: r0.pos.clone().addScaledVector(nn, p.i ? -sl : sl), quat: r0.quat.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(n, (p.i ? -1 : 1) * 0.07 * sl)) }; }
    if (W.bl.includes(p.o)) { const k = easeIn(clamp((tw - tCut - 0.1) / 0.9)), sd = Math.sign(p.base.x); return { pos: p.base.clone(), quat: new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), sd * k * 1.45) }; }
    return { pos: p.base.clone(), quat: new THREE.Quaternion() };
  };
  const pull0 = 20.95, C = W.ballC(v), spin = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0.3).normalize(), -(F - Fc(H[6])) * (v > 22.5 ? 4.2 : 1.6));
  W.pieces.forEach((p) => {
    const rs = rest(p); let pos = rs.pos, quat = rs.quat;
    if (p.kind === 'obj' && W.rocks.includes(p.o)) p.o.visible = v >= H[5] && !W.gone12(pos.x, pos.z);
    const k = easeIn(clamp((F - Fc(pull0) - p.delay) / (Fc(H[6]) - Fc(pull0) - p.delay)));
    if (k > 0) { const slot = C.clone().add(p.slot.clone().applyQuaternion(spin)); const arc = Math.sin(k * Math.PI) * 4; pos = lp3(rs.pos, slot, k).add(v3(0, arc, 0)); quat = rs.quat.clone().slerp(spin.clone().multiply(p.q), k); }
    if (p.kind === 'half') p.c.place(p.i, pos, quat); else { p.o.position.copy(pos); p.o.quaternion.copy(quat); }
  });
}

// ---------------------------------------------------------------------------------------------------------------- a frame
function poseFighter(ch, R, Pp) { ch.reset(); ch.root.position.copy(R.p); ch.root.rotation.set(0, R.ry, 0); applyPose(ch, Pp, { travel: 0 }); }
function renderAt(v0) {
  const v = ctx.sub && ctx.pro ? v0 + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : v0;
  const hold = holdAt(v), tw = Wc(v);
  let sh = shotAt(W.shots, v); const n = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const q = cq.split(',').map(Number); sh = { ...sh, pos: v3(q[0], q[1], q[2]), look: v3(q[3], q[4], q[5]), fov: q[6] }; } }
  const T = W.T;
  applyEnv(ctx, ['sky', 'rocket'].includes(n) && W.gR(v).p.y > 40 ? SKY : n === 'office' ? INSIDE : (v >= SNAP12 || (v >= LAND10 && v < 44.5)) ? DUST : AFT);
  W.tw = tw;
  // ---- the fighters ----
  const gr = W.gR(v), sr = W.sR(v), g = W.gojo, s = W.sukuna;
  poseFighter(g, gr, seq(GP, v)); poseFighter(s, sr, seq(SP, v));
  // Sukuna's blows aim at the face and stop an inch short of it: the arm turned onto the contact, the body nudged to the inch
  for (const [c, nH, arm, dx, dz] of W.aims) { const d = v - c; if (d > -0.3 && d < 0.4) { const k = smooth(-0.3, -0.06, d) * (1 - smooth(0.2, 0.4, d)); if (k <= 0) continue;
    const T = W.hitAt(nH).add(v3(dx * INCH / 2, 0, dz * INCH / 2)); s.root.updateMatrixWorld(true); aimArm(s, arm, T, k); const tip = W.gripW(s, arm); s.root.position.x += (T.x - tip.x) * k; s.root.position.z += (T.z - tip.z) * k; } }
  // Sukuna wipes his lip; Gojo touches his cheek
  if (v >= 15.6 && v < 16.8) aimArm(s, 1, W.headW(s).add(v3(0, -0.5, 0.6).applyAxisAngle(v3(0, 1, 0), sr.ry)), Math.sin(Math.PI * smooth(15.6, 16.8, v)));
  if (v >= 56.0 && v < 57.6) aimArm(g, 0, W.headW(g).add(v3(-0.55, -0.35, 0.5).applyAxisAngle(v3(0, 1, 0), gr.ry)), Math.sin(Math.PI * smooth(56.0, 57.6, v)) * 0.95);
  // toon blood
  W.bl1.visible = v >= 15.7; W.bl2.visible = v >= 29.3; W.bl3.visible = v >= 56.0; W.bl3b.visible = v >= 56.3; W.bl3b.scale.y = Math.max(0.01, smooth(56.3, 57.6, v));
  // ---- H1: the shopfront blows out backwards, the sign creaks and drops, dust rolls out ----
  W.glass1.shatter(Wc(H[1]), v3(-WALK, 4.6, SHOPZ), v3(-1, 0.55, 0), 1.25).set(tw);
  { const a = tw - Wc(2.2);
    if (a < 0) { W.sign1.position.set(-WALK + 0.3, 13.5, SHOPZ); W.sign1.rotation.set(0, Math.PI / 2, a > -1.2 && tw > Wc(H[1]) ? 0.03 * Math.sin(a * 30) : 0); }
    else { const sw = Math.min(a / 0.5, 1) * 1.1, fall = Math.max(0, a - 0.5), y = Math.max(2.2, 13.5 - 2.2 * Math.sin(sw) - 15 * fall * fall);
      W.sign1.position.set(-WALK + 0.3 + fall * 2, y, SHOPZ + Math.sin(sw) * 4); W.sign1.rotation.set(0, Math.PI / 2, -sw * 0.6 - (y <= 2.21 ? 0.9 : 0)); } }
  W.dust1.fire(Wc(H[1]) + 0.05, v3(-WALK - 6, 1.5, SHOPZ), v3(1, 0, 0), { spread: 14, up: 4, speed: 12, life: 6 }).set(tw, ctx.camera);
  // ---- H2: the window wave; parked cars rock ----
  W.wave.fire(Wc(H[2]), W.sol.h2, 220).set(tw);
  W.cars.forEach((c) => { const a = tw - Wc(H[2]) - Math.abs(c.p.z - FZ) / 220; c.o.rotation.set(0, c.ry, a > 0 ? 0.05 * Math.sin(a * 13) * Math.exp(-a * 2.2) : 0); });
  // ---- H3: the lamp post snaps ----
  { const a = tw - Wc(H[3]), k = a > 0 ? Math.min(1, a * a * 2.4) : 0; W.lamp3.rotation.set(0, 0, k * 1.5); W.lamp3.position.set(-ROAD - 3 - k * 0.6, 0.5 + (a > 0 ? 0.25 : 0), FZ); }
  // ---- H4: the brick walls ----
  W.brick.front.set(tw, Wc(T.wallF), v3(WALK, 3.4, FZ), v3(1, 0, 0), 3.0); W.brick.back.set(tw, Wc(T.wallB), v3(WALK + 30, 3.0, FZ), v3(1, 0, 0), 3.0);
  W.dust4[0].fire(Wc(T.wallF), v3(WALK - 1, 3, FZ), v3(-1, 0, 0), { spread: 5, up: 3, speed: 5, life: 8 }).set(tw, ctx.camera);
  W.dust4[1].fire(Wc(T.wallB), v3(WALK + 31, 3, FZ), v3(1, 0, 0), { spread: 5, up: 3, speed: 6, life: 8 }).set(tw, ctx.camera);
  // ---- H5: the slash net, the scars, the cut cars and lamps; H6: the ball ----
  W.slash5.fire(Wc(H[5]), W.sol.h5).set(tw, ctx.camera);
  W.scars.forEach(({ m, L }) => { const a = tw - Wc(H[5]), len = Math.min(L.len, Math.max(0, a * 420)); m.visible = len > 0.5 && !W.gone12(0, 0); m.position.copy(W.sol.h5).setY(0.04); m.scale.set(len, 1, 1); });
  ballPose(v, tw);
  // ---- H7-H9: the office ----
  W.office.front.shatter(Wc(H[7]), v3(0, 6, 0), v3(1, 0.25, 0), 1.3).set(tw);
  W.dust7.fire(Wc(H[7]), v3(0, 3, OFZ - 4), v3(0, 0, -1), { spread: 16, up: 5, speed: 8, life: 3.5 }).set(tw, ctx.camera);
  W.office.desks.forEach((d) => { const a = tw - Wc(T.deskT(d.p.z));
    if (Math.abs(d.p.x) > 9 || a <= 0) { d.dk.position.copy(d.p); d.dk.rotation.set(0, 0, 0); d.mo.position.copy(d.p).add(v3(0, 2.55, -0.6)); d.mo.rotation.set(0, 0, 0); return; }
    const sd = Math.sign(d.p.x), [x, y, z] = ballistic(d.p, v3(sd * 12, 7, -9), a, { g: 30, floor: 0, rest: 0, bounce: 0.2 }); d.dk.position.set(x, y, z); d.dk.rotation.set(Math.min(a, 0.8) * 3 * sd, 0, Math.min(a, 0.8) * 4 * sd);
    const [x2, y2, z2] = ballistic(d.p.clone().add(v3(0, 2.6, -0.6)), v3(sd * 7, 10, -12), a, { g: 30, floor: 0, rest: 0, bounce: 0.2 }); d.mo.position.set(x2, y2, z2); d.mo.rotation.set(a * 5, a * 3, 0); });
  W.paper.fire(Wc(H[8]), W.sol.h8, v3(0, 0.3, -1)); W.paper.set(tw);
  { const a = tw - Wc(T.colT), k = a > 0 ? easeOut(clamp(a / 0.7)) : 0; W.colCut.set(v3(), v3(0.5 * k, -0.25 * k, -1.4 * k), null, v3(-0.16 * k, 0, 0.1 * k)); }
  W.dust8.fire(Wc(T.colT), v3(0, 3, OFZ - 68), v3(0, 0, 1), { spread: 8, up: 4, speed: 4, life: 5 }).set(tw, ctx.camera);
  W.office.slabs.forEach((sl, i) => { const tH = Wc(T.slabT[i]); sl.plug.visible = tw < tH; sl.ch.fire(tH, v3(0, sl.y, HZ0), v3(0, 1, 0), { speed: 16, spread: 7, up: 8, radius: 3 }).set(tw); sl.ch.visible = tw < Wc(H[12]); });
  W.office.roofDeck.visible = tw < Wc(T.slabT[3]);
  // ---- H10: the crater, the dust wall, cars flip ----
  W.cr10.fire(Wc(LAND10)).set(tw); W.cr10.visible = W.cr10.visible && tw < T.c12 + 0.6;
  W.dust10[0].fire(Wc(LAND10), v3(0, 0, CRZ), v3(0, 0, 1), { spread: 40, up: 8, speed: 60, life: 6 }).set(tw, ctx.camera);
  W.dust10[1].fire(Wc(LAND10), v3(0, 0, CRZ), v3(0, 0, -1), { spread: 40, up: 8, speed: 60, life: 6 }).set(tw, ctx.camera);
  W.ch10.fire(Wc(LAND10), v3(0, 1, CRZ), v3(0, 1, 0), { speed: 16, spread: 34, up: 18, radius: 8, floor: (x, z) => groundY(x, z, Wc(LAND10) + 2) }).set(tw); W.ch10.visible = tw < T.c12;
  W.flip.forEach((c, i) => { const a = tw - Wc(LAND10); if (a <= 0) { c.o.position.copy(c.p); c.o.rotation.set(0, c.ry, 0); return; }
    const out = c.p.clone().sub(v3(0, 0, CRZ)).setY(0).normalize(), [x, y, z] = ballistic(c.p, out.clone().multiplyScalar(9).add(v3(0, 13 + i * 2, 0)), a, { g: 30, floor: 0, rest: 0, bounce: 0.15 });
    c.o.position.set(x, y, z); const ang = Math.min(a, 1.0) * Math.PI; c.o.rotation.set(0, c.ry, 0); c.o.rotateOnWorldAxis(v3(out.z, 0, -out.x), -ang); });
  // ---- H11: the slash wave splits round Gojo and cuts both facades ----
  W.slash11.fire(Wc(H[11]) - 0.04, v3(0, 4 + groundY(0, CRZ, tw), CRZ - 2)).set(tw, ctx.camera);
  W.cut11.forEach(({ c, sd, bb }) => { const a = tw - Wc(H[11]) - Math.abs((bb.z0 + bb.z1) / 2 - CRZ) / 300, k = a > 0 ? easeIn(clamp(a / 2.4)) : 0;
    c.set(v3(), v3(sd * 3 * k, -bb.h * 0.35 * k * k, 2 * k), null, v3(0.02 * k, 0, sd * 0.22 * k)); });
  // ---- H12: the orbs, the fist, the dome, the block erased ----
  { const gw = W.gripW(g, 0), gw2 = W.gripW(g, 1), mid = gw.clone().lerp(gw2, 0.5).add(v3(0, 0, -0.5)), k0 = smooth(47.5, 48.3, v), mrg = smooth(49.6, 50.6, v), on = v < H[12] + 2 / 60;
    W.orbR.position.copy(lp3(gw.clone().add(v3(0, 0, -0.4)), mid, mrg)); W.orbB.position.copy(lp3(gw2.clone().add(v3(0, 0, -0.4)), mid, mrg)); W.orbV.position.copy(mid);
    W.orbR.set(on ? k0 * (1 - mrg) : 0, tw); W.orbB.set(on ? k0 * (1 - mrg) : 0, tw); W.orbV.set(on ? mrg * (1 + 0.3 * smooth(50.4, 51.0, v)) : 0, tw);
    const fw = W.gripW(s, W.sol.s12arm); W.flame.position.copy(fw); W.flame.material.opacity = (v >= 47.9 && v < H[12] + 0.05) ? 0.85 * smooth(47.9, 48.6, v) * (0.85 + 0.15 * Math.sin(tw * 31)) : 0; W.flame.scale.setScalar(3.2 + 0.5 * Math.sin(tw * 17)); }
  W.dome.set(tw - Wc(H[12]) - 0.02, 260);
  W.cr12.fire(T.c12).set(tw);
  HOLES.value[0].set(0, CRZ, CR * 1.28, tw >= Wc(LAND10) && tw < T.c12 + 0.6 ? 1 : 0); HOLES.value[1].set(0, CRZ, BIGR * 1.3, tw >= T.c12 ? 1 : 0);
  W.erasable.forEach((o) => { const c = o.userData.c; o.visible = !W.gone12(c.x, c.z); });
  W.ch12.fire(Wc(H[12]) + 0.05, v3(0, 2, CRZ), v3(0, 0.4, 0), { speed: 60, spread: 120, up: 40, radius: 4, floor: (x, z) => groundY(x, z, Wc(H[12]) + 3) }).set(tw);
  W.dust12.forEach((d, i) => { const a = i / 6 * Math.PI * 2 + 0.4, r = 120 + (i % 2) * 70; d.fire(Wc(H[12]) + 0.3 + i * 0.12, v3(Math.cos(a) * r, 0, CRZ + Math.sin(a) * r), v3(Math.cos(a), 0, Math.sin(a)), { spread: 70, up: 30, speed: 50, life: 14 }).set(tw, ctx.camera); });
  // the inch: a faint blue-white glint where a blow stops
  { let best = null; for (const h of HITS) { const a = tw - Wc(h.c); if (a > -0.04 && a < 0.35 && (!best || a < best.a)) best = { a, n: h.n, s: h.s }; }
    for (const c of FLURRY.slice(0, 5)) { const a = tw - Wc(c); if (a > -0.02 && a < 0.2 && (!best || a < best.a)) best = { a, n: 3, s: 2 }; }
    if (best) { W.inch.position.copy(W.hitAt(best.n)); W.inch.material.opacity = clamp(1 - best.a / 0.35) * 0.9; W.inch.scale.setScalar(1.0 + best.s * 0.35); } else W.inch.material.opacity = 0; }
  // ---- the camera: steady (no idle drift), a directional kick at each hit ----
  const pos = sh.pos.clone(), look = sh.look.clone();
  for (const h of HITS) { const a = v - h.c; if (a >= 0 && a < 0.5) { const d = pos.distanceTo(look) * 0.011 * h.s, amp = d * Math.exp(-a * 16) * Math.cos(a * 46), off = h.dir.clone().normalize().multiplyScalar(amp); pos.addScaledVector(off, 0.6); look.add(off); } }
  if (v >= LAND10 && v < LAND10 + 0.5) { const a = v - LAND10, d = pos.distanceTo(look) * 0.02, amp = d * Math.exp(-a * 10) * Math.cos(a * 40); pos.y -= amp * 0.6; look.y -= amp; }
  if (v >= SNAP12 && v < SNAP12 + 2.5) { const a = v - SNAP12, d = pos.distanceTo(look) * 0.006 * Math.exp(-a * 1.5); look.x += noise1(v * 23) * d; look.y += noise1(v * 19 + 5) * d; }
  sh = { ...sh, pos, look };
  // nothing tall right against the lens: lamps within 4 m of the camera step out of the shot
  [...W.lamps, W.lamp3].forEach((o) => { if (o.visible && Math.hypot(o.userData.c.x - pos.x, o.userData.c.z - pos.z) < 4) o.visible = false; });
  const near = ['line', 'cheek'].includes(n) ? 0.08 : 0.2; if (ctx.camera.near !== near) { ctx.camera.near = near; ctx.camera.updateProjectionMatrix(); }
  // ---- impact frames (inside the hit-stops): film negative, or silhouettes with radial lines and an empty circle ----
  const kind = hold && hold.k < hold.h.imp.length && !Q.get('noimp') ? hold.h.imp[hold.k] : null;
  const sil = kind === 'w' || kind === 'b' || kind === 'c';
  if (sil) {
    const keep = new Set([g.root, s.root]);
    W.hid = ctx.scene.children.filter((o) => o.visible && !keep.has(o) && !o.isLight && !o.isCamera); W.hid.forEach((o) => { o.visible = false; });
    ctx.scene.overrideMaterial = kind === 'b' ? W.silB : W.silW;
    ctx.scene.background.set(kind === 'b' ? '#5d5968' : '#000000'); ctx.scene.fog.near = 1e5; ctx.scene.fog.far = 2e5;
  }
  W.pl.hdr.enabled = !sil; W.rings.enabled = !sil; if (W.pl.lut) W.pl.lut.enabled = !sil;
  // rings: each blow's distortion ring grows from its contact (world clock)
  const cam = ctx.camera;
  const proj = (p) => { cam.position.copy(pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); if (sh.roll) cam.up.set(Math.sin(sh.roll), Math.cos(sh.roll), 0); cam.lookAt(look); cam.updateMatrixWorld(true);
    const q = p.clone().project(cam); return q.z < 1 ? [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5] : null; };
  const rings = [];
  for (const h of HITS) { const a = tw - Wc(h.c) + (h.n === 1 ? 0.06 : 0); if (a > 0 && a < 0.8) { const q = proj(W.hitAt(h.n)); if (q) rings.push({ x: q[0], y: q[1], r: a * (0.9 + h.s * 0.12) * (h.n === 12 ? 1.6 : 1), w: 0.035 + h.s * 0.004, k: (1 - a / 0.8) * (0.6 + h.s * 0.06) }); } }
  for (const c of FLURRY.slice(0, 5)) { const a = tw - Wc(c); if (a > 0 && a < 0.35) { const q = proj(W.hitAt(3)); if (q) rings.push({ x: q[0], y: q[1], r: a * 1.1, w: 0.025, k: (1 - a / 0.35) * 0.45 }); } }
  W.rings.set(rings.slice(-4));
  // height fog fades out for a camera inside the crater (below street level it went black: the meter)
  W.fog.U.hfDensity.value = W.fogD * clamp((pos.y + 2) / 4) * (pos.z < OFZ + 2 && pos.z > OFZ - 122 && Math.abs(pos.x) < 36 && pos.y < 46 ? 0.12 : 1);
  vfxSet(v, tw, sh, sil);
  frame(ctx, v, sh, { capT: v, steady: true, shake: 0, shadowSpan: ['crane', 'quake', 'blast', 'after', 'sky', 'track', 'stare'].includes(n) ? 160 : 60, flash: 0, shadows: true });
  if (sil) { W.hid.forEach((o) => { o.visible = true; }); ctx.scene.overrideMaterial = null; }
  // speed lines, focus lines, impact frames
  const q = proj(W.hitAt(hold ? hold.h.n : 1)), cx = q ? clamp(q[0]) : 0.5, cy = q ? clamp(q[1]) : 0.45;
  if (kind === 'i') W.fx.set(v, { impact: 3, cx, cy });
  else if (sil) W.fx.set(v, { focus: 1, cx, cy, color: kind === 'b' ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.85)', inner: 0.42, seed: hold.k * 7 + hold.h.n });
  else W.fx.set(v, fxAt(v, n));
  W.crack.set(kind === 'c' ? 1 : 0, cx, cy, 12);
  return n;
}
// speed lines / focus lines outside the impact frames
function fxAt(v, n) {
  const o = { focus: 0, streak: 0, cx: 0.5, cy: 0.45, angle: 0 };
  const bump = (c, a, b) => smooth(c - a, c, v) * (1 - smooth(c, c + b, v));
  if (v >= 6.6 && v < 8.2) o.focus = 0.55 * smooth(6.6, 7.2, v);                    // the dash: radial lines
  if (n === 'dash' && v >= 7.55 && v < 8.05) o.streak = bump(7.85, 0.25, 0.2);       // the whip
  if (n === 'tunnel') o.streak = 0.9 * bump(H[4] + 0.25, 0.15, 0.3);
  if (n === 'track') { o.streak = 0.7; o.angle = 0.18; }
  if (n === 'rocket') { o.streak = 0.85 * smooth(30.8, 31.4, v); o.angle = Math.PI / 2; }
  if (n === 'charge') { o.focus = 0.5 * smooth(44.6, 45.0, v); o.streak = 0.35; }
  if (n === 'quake' && v < LAND10 + 0.05) { o.streak = 0.9; o.angle = Math.PI / 2; }
  for (const h of HITS) { const k = bump(h.c, 0.0, 0.3) * 0.6; if (k > o.focus) o.focus = k; }
  return o;
}

// ---------------------------------------------------------------------------------------------------------------- AAA VFX (engine/vfxkit)
// One distinct 3D silhouette per technique, 3-value palettes (dark rim / mid body / hot core), all on the world clock (the
// hit-stops freeze the fighters, not the energy). Optical post: the inch's lens bubble, shockwaves, black-hole lensing for
// Hollow Purple, heat haze over the craters. Impact frames stay the episode's own (actionfx / silhouettes / the crack).
const RED = { colorOuter: '#1a0002', colorMid: '#b80c0c', colorHot: '#ff7a5a' };
const E6 = { pull: 20.95, fling: 22.5, flurry: FLURRY };
const BLUE = { colorOuter: '#061a5e', colorMid: '#2a7cff', colorHot: '#f4fbff' };
function vfxSetup(ctx) {
  const scene = ctx.scene, tex = K.createVfxTextureAtlas(false), X = {};
  // H5 Dismantle: two long arc ribbons sweeping across the street at knee and waist height (red)
  X.slash5 = [0, 1].map((i) => { const m = new THREE.Mesh(K.createArcRibbonGeometry({ radiusStart: 2.4 + i * 0.5, radiusEnd: 3.0 + i * 0.5, width: 0.5, arcAngle: Math.PI * 1.1, yStart: -0.6 + i * 0.5, yEnd: 0.7 + i * 0.4, bankAngle: 0.1, widthTaper: 0.8 }),
    K.createEnergyRibbonMaterial(tex.noise, { ...RED, hdrBoost: 0.8, scrollSpeed: 6 })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
  // H11 Cleave: two crossing vertical arcs (an X) over the crater
  X.slash11 = [1, -1].map((sd) => { const g = new THREE.Group(); const m = new THREE.Mesh(K.createArcRibbonGeometry({ radiusStart: 2.6, radiusEnd: 3.0, width: 0.55, arcAngle: Math.PI * 0.9, bankAngle: 0, widthTaper: 0.85 }),
    K.createEnergyRibbonMaterial(tex.noise, { ...RED, hdrBoost: 0.85, scrollSpeed: 7 })); m.rotation.set(Math.PI / 2, 0, 0); m.frustumCulled = false; g.add(m); g.userData.sd = sd; g.visible = false; scene.add(g); return g; });
  // H6 Blue: a ground vortex sucking the street into the ball
  X.vortex6 = new THREE.Mesh(K.createPolarRingGeometry(0.8, 11, 96, 12, 0.6), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#061a5e', colorMid: '#2a7cff', colorInner: '#8fd0ff', colorHot: '#f4fbff' }));
  X.vortex6.visible = false; scene.add(X.vortex6);
  // H9: a blue helix spiralling up the hole Gojo punches through the floors
  X.helix9 = new THREE.Mesh(K.createBeamHelixGeometry(1, 3.0, 5, 1.4), K.createEnergyRibbonMaterial(tex.noise, { ...BLUE, hdrBoost: 1.4, scrollSpeed: 5 }));
  X.helix9.rotation.x = -Math.PI / 2; X.helix9.frustumCulled = false; X.helix9.visible = false; scene.add(X.helix9);
  // H10: red lightning crawling down with the fall, then earthing round the landing
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 0.55, 0.45), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
  X.bolts = [0, 1, 2, 3].map(() => { const b = K.createLightningStrip(22, boltMat); b.mesh.frustumCulled = false; b.mesh.visible = false; scene.add(b.mesh); return b; });
  // Hollow Purple: a violet sigil behind the hands and a purple vortex on the crater floor (the anticipation)
  X.sigil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), K.createSdfSigilMaterial({ style: 2, coreColor: '#fff0ff', primaryColor: '#b04bff', secondaryColor: '#ff3b6b' }));
  X.sigil.visible = false; scene.add(X.sigil);
  X.vortexP = new THREE.Mesh(K.createPolarRingGeometry(0.8, 15, 96, 12, 0.4), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#1a0638', colorMid: '#8a2cff', colorInner: '#ff5ad8', colorHot: '#fff0ff' }));
  X.vortexP.visible = false; scene.add(X.vortexP);
  // the optical pass, last in the chain
  X.post = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(X.post);
  W.vfx = X;
}
function vfxSet(v, tw, sh, sil) {
  const X = W.vfx, g = W.gR(v).p, s = W.sR(v).p, cam = ctx.camera, P = K.pulseEnvelope;
  // pose the camera as frame() will, so camera-facing pieces and the post target project right
  cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); if (sh.roll) cam.up.set(Math.sin(sh.roll), Math.cos(sh.roll), 0); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  const w = (n) => tw - Wc(H[n]);
  // H5 slash ribbons: sweep in over 0.12 s, burn, dissolve by 0.7 s
  { const a = w(5), h5 = W.sol.h5; X.slash5.forEach((m, i) => { m.visible = a > -0.02 && a < 0.75; if (!m.visible) return; const u = m.material.uniforms;
      u.uTime.value = tw; u.uOpacity.value = P(a, -0.02, 0.06, 0.25, 0.75); u.uDissolve.value = K.remap(a, 0.25, 0.75);
      m.position.copy(W.hitAt(5)); m.rotation.y = a * 9 + i * 1.3; m.rotation.z = 0.25 - i * 0.5; }); }
  // H11 cleave X
  { const a = w(11); X.slash11.forEach((gp) => { gp.visible = a > -0.06 && a < 0.8; if (!gp.visible) return; const m = gp.children[0], u = m.material.uniforms;
      u.uTime.value = tw; u.uOpacity.value = P(a, -0.06, 0.02, 0.3, 0.8); u.uDissolve.value = K.remap(a, 0.3, 0.8);
      gp.position.copy(W.hitAt(11)); gp.quaternion.copy(cam.quaternion); gp.rotateZ(gp.userData.sd * 0.75 + a * 2); m.position.set(0, 0, 0); }); }
  // H6 the Blue vortex: builds from the pull, peaks on the crush, dissolves as the ball is flung
  { const t0 = Wc(E6.pull), a = tw - t0, end = Wc(E6.fling) - t0; X.vortex6.visible = a > 0 && a < end + 0.6; if (X.vortex6.visible) { const u = X.vortex6.material.uniforms;
      u.uTime.value = tw; u.uOpacity.value = K.easeInCubic(K.remap(a, 0, 0.35)) * (1 - K.remap(a, end, end + 0.6)); u.uDissolve.value = K.remap(a, end, end + 0.6) * 0.9;
      const c = W.ballC(E6.pull); X.vortex6.position.set(c.x, 0.06, c.z); } }
  // H9 helix: from the floor Gojo left up to Gojo, for 1.6 s
  { const a = w(9); X.helix9.visible = a > 0 && a < 1.8; if (X.helix9.visible) { const u = X.helix9.material.uniforms, gy = Math.max(g.y, 2);
      u.uTime.value = tw; u.uOpacity.value = P(a, 0, 0.08, 1.0, 1.8); u.uDissolve.value = K.remap(a, 1.0, 1.8);
      X.helix9.position.set(W.sol.g9.x, 0.3, W.sol.g9.z); X.helix9.scale.set(1, 1, gy + 3); } }
  // H10 lightning: two bolts ride the fall (Gojo to the street), then four earth round the crater for 0.5 s
  { const a = tw - Wc(H[10]), land = Wc(LAND10) - Wc(H[10]), seed = Math.floor(tw * 24);
    X.bolts.forEach((b, i) => { const fall = a > 0 && a < land && i < 2, earth = a >= land && a < land + 0.5; b.mesh.visible = fall || earth; if (!b.mesh.visible) return;
      const A = fall ? g.clone().add(v3(0, 3, 0)) : v3(0, 1.5 + groundY(0, CRZ, tw), CRZ);
      const ang = i * 1.7 + 0.4, B = fall ? v3(Math.sin(ang) * 6, 0.2, CRZ + Math.cos(ang) * 6) : v3(Math.cos(ang) * (CR + 4), 0.3, CRZ + Math.sin(ang) * (CR + 4));
      b.update(A, B, { cameraPos: cam.position, seed: seed * 7 + i + 1, widthStart: earth ? 0.9 : 0.6, widthEnd: 0.15 }); }); }
  // Hollow Purple: the sigil faces the camera behind the hands; the floor vortex winds up; both vanish in the 0.6 s silence
  { const gw = W.gripW(W.gojo, 0).lerp(W.gripW(W.gojo, 1), 0.5), k = K.easeInCubic(K.remap(v, 47.6, 49.6)), dip = 1 - K.remap(v, 50.2, 50.4);
    X.sigil.visible = v > 47.6 && v < 50.4 && !sil; if (X.sigil.visible) { const u = X.sigil.material.uniforms; u.uTime.value = tw; u.uIntensity.value = k * dip * 0.9;
      X.sigil.position.copy(gw).add(cam.position.clone().sub(gw).normalize().multiplyScalar(-1.2)); X.sigil.quaternion.copy(cam.quaternion); X.sigil.scale.setScalar(0.45 + 0.3 * k); }
    X.vortexP.visible = v > 47.8 && v < 51.0 && !sil; if (X.vortexP.visible) { const u = X.vortexP.material.uniforms; u.uTime.value = tw; u.uOpacity.value = K.remap(v, 47.8, 49.0) * (1 - K.remap(v, 50.3, 50.9)) * 0.8;
      X.vortexP.position.set((g.x + s.x) / 2, groundY((g.x + s.x) / 2, (g.z + s.z) / 2, tw) + 0.08, (g.z + s.z) / 2); } }
  // the optical pass: one target per frame, the most recent event wins
  const p = X.post, u = p.uniforms; K.resetImpactPostUniforms(p); u.uTime.value = tw; p.enabled = !sil && !Q.has('nopost');
  let target = null;
  const lens = (c, n) => { const a = tw - Wc(c); if (a > -0.01 && a < 0.22) { target = W.hitAt(n); u.uBubbleRadius.value = 0.16; u.uBubbleDistort.value = 1.6 * (1 - a / 0.22); } };
  lens(H[1], 1); E6.flurry.slice(0, 5).forEach((c) => lens(c, 3)); lens(H[2], 2); lens(H[3], 3);
  const shock = (t0, at, str, dur) => { const a = tw - t0; if (a > 0 && a < dur) { target = at; u.uShockwaveProgress.value = a / dur; u.uShockwaveStrength.value = str * (1 - a / dur); } };
  shock(Wc(H[2]), W.hitAt(2), 0.05, 0.7); shock(Wc(H[4]), W.hitAt(4), 0.05, 0.6); shock(Wc(H[7]), W.hitAt(7), 0.06, 0.8);
  shock(Wc(LAND10), v3(0, 0.5, CRZ), 0.09, 1.0); shock(Wc(H[11]), W.hitAt(11), 0.06, 0.8); shock(Wc(SNAP12), W.hitAt(12), 0.08, 1.4);
  // Hollow Purple's mass bends the frame round the orb as it grows
  if (v > 49.6 && v < H[12]) { target = W.orbV.position.clone(); u.uBlackHoleRadius.value = 0.05; u.uBlackHoleMass.value = 0.55 * K.easeInCubic(K.remap(v, 49.6, 50.95)); }
  // heat haze over the craters (the snap's colour split washed the frame green: left out)
  const haze = (t0, t1, at) => { if (tw > t0 && tw < t1) { const k = P(tw, t0, t0 + 0.4, t1 - 2, t1); if (k > u.uHeatHaze.value) { u.uHeatHaze.value = k * 0.5; if (!target) target = at; } } };
  haze(Wc(LAND10) + 0.3, Wc(LAND10) + 5, v3(0, 1, CRZ)); haze(Wc(SNAP12) + 0.6, Wc(SNAP12) + 8, v3(0, -BIGD + 2, CRZ));
  if (target) K.setImpactTargetWorldPos(p, target, cam);
  if (Q.has('noribbon')) [...X.slash5, ...X.slash11].forEach((m) => { m.visible = false; });
}

// ---------------------------------------------------------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage('ep801', { look: 'pro', avatars: ['farm_gojo', 'farm_sukuna'] });
  ctx.renderer.localClippingEnabled = true;
  buildClocks();
  await loadAnimSet('fight_set'); registerClips();
  await loadPF(PF801);
  const { scene, camera } = ctx; camera.far = 9000; camera.near = 0.2; camera.updateProjectionMatrix();
  W.gojo = makeCharacter({ avatar: 'farm_gojo', caustic: false }); W.sukuna = makeCharacter({ avatar: 'farm_sukuna', caustic: false });
  scene.add(W.gojo.root, W.sukuna.root);
  [W.gojo, W.sukuna].forEach((c) => c.root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }));
  W.headW = (ch) => { ch.root.updateMatrixWorld(true); return new THREE.Box3().setFromObject(ch.head || ch.neck).getCenter(v3()); };
  W.gripW = (ch, side) => { ch.root.updateMatrixWorld(true); return ch.arms[side].localToWorld(gripLocal(ch, side).clone()); };
  W.sol = solveAll();
  W.T = {};
  choreograph();
  W.gR = (v) => { const r = track(GK, v); r.p.y += groundY(r.p.x, r.p.z, Wc(v)); return r; };
  W.sR = (v) => { const r = track(SK, v); r.p.y += groundY(r.p.x, r.p.z, Wc(v)); return r; };
  // world times of the breaks that follow a body
  W.T.c10 = Wc(LAND10); W.T.c12 = Wc(H[12]) + 0.25;
  W.gone12 = (x, z) => { const tw = W.tw ?? 0, a = tw - Wc(H[12]); if (a <= 0) return false; const R = 260 * (1 - Math.pow(1 - clamp(a / 1.6), 2.2)); return Math.hypot(x, z - CRZ) < Math.min(ERASE, R); };
  const firstAt = (f, a, b) => { for (let t = a; t < b; t += 1 / 240) if (f(t)) return t; return b; };
  W.T.slabT = [11, 22, 33, 44].map((y) => firstAt((t) => track(GK, t).p.y + 5.6 > y - 0.5, H[9], 34));
  W.T.deskT = (z) => firstAt((t) => track(SK, t).p.z < z + 1.5, H[8], 29.4);
  W.T.colT = firstAt((t) => track(SK, t).p.z < OFZ - 64, H[8], 29.5);
  world();
  ballSetup();
  // the contact points (the crater floor under H11 / H12)
  W.hitAt = (nH) => { const o = W.sol, p = { 1: o.h1, 2: o.h2, 3: o.h3, 4: o.h4, 5: o.h5, 6: v3(o.g4.x, 4.6, FZ - 3), 7: o.h7, 8: o.h8, 9: o.h9, 10: o.h10, 11: o.h11, 12: o.h12 }[nH].clone();
    if (nH >= 11) p.y += groundY(p.x, p.z, W.T.c10 + 1); return p; };
  // what H12 erases: every building, lamp and prop within reach (centres measured once)
  const cutSrc = W.cut11.map(({ c }) => c.src);
  W.erasable = [...W.blds.filter((b) => !cutSrc.includes(b)), ...W.lamps, W.shop1, W.sign1, W.brick.g, W.office.g, W.tower, ...W.cars.map((c) => c.o), ...W.flip.map((c) => c.o), W.lamp3,
    ...W.cut11.flatMap(({ c }) => c.halves.map((h) => h.obj)), ...W.cut.flatMap((c) => c.halves.map((h) => h.obj)), ...W.bl, W.glass1, W.office.front, W.paper, W.wave];
  W.erasable.forEach((o) => { const b = new THREE.Box3().setFromObject(o); o.userData.c = b.isEmpty() ? o.position.clone() : b.getCenter(v3()); });
  [W.office.g, W.office.front, W.tower, W.paper].forEach((o) => { o.userData.c = v3(0, 0, CRZ); });   // the tower block goes entirely
  W.wave.userData.c = v3(0, 0, 1e5);
  // toon blood: Sukuna's lip and forearm, Gojo's cheek (placed on the head / arm in their own space)
  // a point on the face (the face is on +z; the back hair reaches further): cast a ray from in front of the head onto it, so hair never pushes the mark off the skin
  const headLocal = (ch, off) => { ch.reset(); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(ch.head || ch.neck); const ctr = c.getCenter(v3()), sz = c.getSize(v3());
    const o = v3(ctr.x + off.x * sz.x, ctr.y + off.y * sz.y, c.max.z + 2), rc = new THREE.Raycaster(o, v3(0, 0, -1), 0, 50);
    const hit = rc.intersectObject(ch.root, true).find((h) => h.object.isMesh && h.object.visible);
    const p = hit ? hit.point.add(v3(0, 0, 0.015)) : ctr.add(v3(off.x * sz.x, off.y * sz.y, sz.z * 0.5 + 0.02));
    return ch.neck.worldToLocal(p); };
  W.bl1 = bloodOn(W.sukuna.neck, headLocal(W.sukuna, v3(0.18, -0.32, 0)), 0.09, 0.32, 0.2);
  W.bl2 = bloodOn(W.sukuna.arms[1], gripLocal(W.sukuna, 1).clone().multiplyScalar(0.55).add(v3(0, 0, 0.34)), 0.16, 0.5, 0.1);
  W.bl3 = bloodOn(W.gojo.neck, headLocal(W.gojo, v3(0.12, -0.28, 0)), 0.42, 0.05, -0.25);
  W.bl3b = bloodOn(W.gojo.neck, headLocal(W.gojo, v3(0.1, -0.33, 0)), 0.05, 0.24, 0); W.bl3b.geometry.translate(0, -0.12, 0);
  // Ponlai: afternoon sky plates at infinity, height fog, metered exposure, local tone, a warm LUT
  const plates = [];
  for (let i = 0; i < 6; i++) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 }); } catch { /* not made */ } }
  W.skyP = seaSky(scene, plates, { gain: parseFloat(Q.get('skyg') || '1.0'), sea: '#4d6f86', sky: '#7aa6d6' });
  W.fogD = parseFloat(Q.get('fogd') || '0.0035');
  W.fog = heightFog(scene, { colour: '#e2cfb2', density: W.fogD, top: 5, falloff: 0.03, far: 2400 });
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('key') || '0.18'), strength: 0.4, maxEV: 0.8, highlight: 5,
    lut: { white: [1.0, 0.99, 0.96], shadows: { tint: [-0.01, 0.0, 0.03], sat: 1.05 }, mids: { tint: [0.01, 0.0, -0.01], sat: 1.1 }, highs: { tint: [0.02, 0.01, -0.02], sat: 1.0 } } });
  W.rings = installRings(ctx);
  vfxSetup(ctx);
  W.fx = installActionFX(ctx);
  W.crack = crackOverlay();
  W.silW = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false }); W.silB = new THREE.MeshBasicMaterial({ color: '#000000', fog: false, toneMapped: false });
  const so = W.sol; W.aims = [[H[1], 1, so.armC, 1, 0], [H[2], 2, so.armC, 1, 0], ...FLURRY.map((c, i) => [c, 3, i % 2 ? so.armH : so.armC, 1, 0]), [H[9], 9, so.armU, 0, -1], [H[12], 12, so.s12arm, 0, -1]];
  W.shots = shots();
  if (Q.get('dbgpos')) console.warn('POS', JSON.stringify(Q.get('dbgpos').split(',').map(Number).map((t) => [t, W.gR(t).p.toArray().map((x) => +x.toFixed(1)), W.sR(t).p.toArray().map((x) => +x.toFixed(1))])));
  const EV = { hits: HITS.map((h) => ({ n: h.n, t: h.c, f: h.f, s: h.s, imp: h.imp.length })), flurry: FLURRY, land10: LAND10, snap12: SNAP12, wallF: W.T.wallF, wallB: W.T.wallB,
    slabs: W.T.slabT, desks: W.T.deskT(OFZ - 38), column: W.T.colT, ballPull: 20.95, ballFling: 22.5, ballHit: 23.0, lines: [[41.0, 42.2], [58.0, 60.0]] };
  return expose(ctx, renderAt, 18.4, EV);
}
