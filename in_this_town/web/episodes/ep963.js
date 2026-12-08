// ep963 "Who actually says yes?": a remake of Punchline Pending's GX-u8wqvmUk on its ORIGINAL audio (build/ep963/mix.wav), 103 s,
// 9:16. A white rooster in 8D won't swap his seat for 32B; the hen asking for it turns out not to have 8C either.
// Shot for shot in a warm, golden-hour cabin, with cutaways on the beats: 32B (the squashed husband), the seat map and its SKIP
// button, the 18 rows, the suitcase left on the runway, the hold, the 160 other people. Over the original's credits (the audio
// runs on): row 32, where the hen flops into 32C, her real seat (her handbag has been on it all along).
// Engine: fowl963.js (birds, animals) + cabin963.js (plane). Vivid, clear, warm; rendered with --samples 1; every state is a pure
// function of t; hard cuts only.   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeOut, easeInOut, v3, rng } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { makeChicken, makeAnimal, std, add, ell, rb, canvasTex } from '../engine/fowl963.js';
import { buildCabin, apron, airliner, suitcase, cargoHold, makeMats, SEATY, WALLX } from '../engine/cabin963.js';

let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const SC = 0.86, EC = v3(0, 0, -300), HO = v3(200, 0, 0);    // scale of the birds; where the economy cabin and the hold are
const LX = 4.55, LZ = 0.32, KZ = 1.95;                          // Larry's seat (8D); where the hen stands in the aisle

// ---- light: golden hour. A warm low sun through the +x windows, warm cabin lamps, a cool thin fill
const ENV = { ...DAY, ...P({ top: '#4f8fd0', horizon: '#ffd09a', haze: '#f2c79a', sunColor: '#ffe4c2', hemiSky: '#e4e8ff', hemiGround: '#7a6050' }),
  sunDir: v3(0.62, 0.5, 0.62), sunI: qn('sun', 0.85), sunDisc: 1, sunSize: 1.3, hemiI: qn('hem', 0.62), amb: 0.08, envI: qn('envI', 0.3), bounce: 0.3, exposure: qn('ex', 1.0), bloom: 0, vig: 0,
  saturation: qn('sat', 1.12), contrast: qn('con', 1.08), clarity: qn('cla', 0.35), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- acting: keys hold until the next one (a quick ease between them)
//   [t, { lid, low, tilt, brow, browS, gx, gy, yaw, pitch, roll, lean, L: [out, fwd], R: [out, fwd] }]   L / R = the bird's -x / +x wing
const BASE = { lid: 0.25, low: 0, tilt: 0, brow: 0, browS: 0, gx: 0, gy: 0, yaw: 0, pitch: 0, roll: 0, lean: 0, Lo: 0.4, Lf: 0, Ro: 0.4, Rf: 0 };
const flat = (o) => { const r = { ...o }; if (o.L) [r.Lo, r.Lf] = o.L; if (o.R) [r.Ro, r.Rf] = o.R; delete r.L; delete r.R; return r; };
function act(keys, base, t, ease = 0.2) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const B = { ...BASE, ...flat(base) }, b = { ...B, ...flat(keys[i][1]) }; if (i === 0) return b;
  const a = { ...B, ...flat(keys[i - 1][1]) }, u = clamp((t - keys[i][0]) / ease), k = u < 1 ? 1 - Math.pow(1 - u, 3) * Math.cos(u * 2.2) : 1, o = {};
  for (const n of Object.keys(b)) o[n] = lerp(a[n], b[n], k); return o;
}
// Larry: deadpan, half-lidded. yaw: -0.95 at her, -0.5 to camera, +0.5 out of the window
const dead = { lid: 0.52, yaw: -0.9 };
const KL = [
  [0, { yaw: 0.6, lid: 0.35 }], [0.75, { yaw: -0.95, lid: 0.1, brow: 0.8 }], [2.6, { yaw: -0.95, lid: 0.3 }],
  [4.0, { yaw: -0.35, pitch: 0.2, lid: 0.95, roll: 0.06 }], [4.85, { yaw: -0.6, lid: 0.6, roll: 0.1 }], [5.4, { yaw: -0.85, lid: 0.5 }], [6.2, { yaw: -0.95, lid: 0.35, browS: 1, L: [0.75, 0.5] }],
  [7.2, { yaw: -0.9, lid: 0.45 }], [7.9, { yaw: -0.8, lid: 0.0, brow: 1.2, pitch: -0.12 }], [8.45, { yaw: -0.75, lid: 0.1, brow: 1, pitch: 0.1, L: [0.35, 1.25], R: [0.35, 1.25] }], [9.4, dead],
  [10.4, { yaw: -0.55, lid: 0.3, pitch: 0.05, gx: -0.3, L: [0.8, 0.6] }], [12.4, dead], [13.15, { yaw: -0.95, lid: 0.62, pitch: 0.06 }], [14.0, { yaw: -0.9, lid: 0.3, brow: 0.6, roll: 0.12, L: [0.8, 0.7] }], [14.9, dead],
  [17.1, { yaw: -0.3, lid: 0.7, gx: -0.5 }], [18.0, { yaw: -0.95, lid: 0.5, browS: 1, L: [0.6, 0.6] }], [19.2, dead],
  [22.3, { yaw: -0.95, lid: 0.6, browS: 1.1, pitch: 0.08 }], [23.05, { yaw: -0.75, lid: 0.15, brow: 0.8, L: [0.9, 0.7], R: [0.6, 0.8] }], [24.2, { yaw: -0.5, pitch: 0.2, lid: 0.4, L: [0.25, 1.1] }], [26.2, { yaw: -0.9, lid: 0.6, tilt: 0.3, pitch: 0.05 }], [26.8, { yaw: -0.55, lid: 0.1, brow: 1.1, L: [0.15, 1.75], R: [0.15, 1.75] }], [27.4, dead],
  [29.4, { yaw: -0.95, lid: 0.55, pitch: 0.1 }], [31.7, { yaw: -0.3, lid: 0.95, pitch: 0.05 }], [32.4, { yaw: -0.85, lid: 0.55, roll: 0.1, L: [0.9, 0.4] }], [33.8, dead],
  [35.6, { yaw: -0.85, lid: 0.45, tilt: 0.5, L: [1.1, 0.4] }], [36.6, { yaw: -0.2, lid: 0.3, gx: 0.2, browS: 1 }], [38.1, { yaw: -0.15, lid: 0.45, tilt: 0.35, L: [1.2, 0.3], R: [1.2, 0.3], pitch: -0.05 }], [40.1, dead],
  [43.75, { yaw: -0.9, lid: 0.5 }], [44.75, { yaw: -0.95, lid: 0.4, R: [0.3, 1.2] }], [45.4, { yaw: -0.7, lid: 0.55, R: [0.35, 0.9], L: [0.35, 1.2] }], [46.4, { yaw: -0.85, lid: 0.95, pitch: 0.1 }], [47.1, { yaw: 0.4, lid: 0.6 }], [47.9, dead],
  [49.7, { yaw: -0.9, lid: 0.8, pitch: 0.06 }], [50.2, { yaw: -0.6, lid: 0.3, L: [1.2, 0.3] }], [52.4, { yaw: -0.9, lid: 0.25, brow: 0.8, L: [0.8, 0.9] }], [53.3, dead],
  [56.95, { yaw: -0.95, lid: 0.35, tilt: 0.3, browS: 0.6, L: [0.7, 0.8] }], [58.4, { yaw: -0.8, lid: 0.5, pitch: 0.1 }], [60.2, { yaw: -0.85, lid: 0.35, tilt: 0.55, L: [0.2, 1.7] }], [61.0, dead],
  [62.7, { yaw: -0.95, lid: 0.2, tilt: 0.4, L: [0.2, 1.5], R: [0.3, 0.4] }], [63.8, { yaw: -0.9, lid: 0.35, tilt: 0.4, L: [1.1, 0.5] }], [64.5, { yaw: -0.95, lid: 0.35, tilt: 0.5, L: [0.4, 1.35] }], [65.4, { yaw: -0.8, lid: 0.3, tilt: 0.4, L: [0.7, 1.0], R: [0.6, 1.0] }], [66.4, { yaw: -0.55, lid: 0.0, brow: 1.3, L: [0.1, 1.8], R: [0.1, 1.8], pitch: -0.05 }], [67.5, { yaw: 0.25, lid: 0.65 }], [67.95, { yaw: -0.3, lid: 0.95, pitch: 0.15 }], [68.4, { yaw: -0.7, lid: 0.4, browS: 1.1, roll: 0.1 }], [69.4, dead],
  [72.1, { yaw: -0.85, lid: 0.35, L: [0.9, 0.6] }], [73.3, { yaw: -0.9, lid: 0.4, roll: 0.08, L: [1.25, 0.2] }], [74.2, { yaw: -0.9, lid: 0.3, L: [0.4, 1.0], R: [0.4, 1.0] }], [75.4, { yaw: -0.7, lid: 0.35, brow: 0.8, L: [1.1, 0.9], R: [0.6, 0.6] }], [76.6, { yaw: -0.95, lid: 0.5, browS: 1 }],
  [79.4, { yaw: 0.1, lid: 0.72, pitch: 0.05, low: 0.35 }], [80.5, { yaw: -0.35, lid: 0.62, low: 0.35, roll: 0.1 }], [81.0, { yaw: -0.6, lid: 0.55, low: 0.4, L: [1.5, 1.4] }], [81.7, { yaw: -0.95, lid: 0.6, low: 0.4 }], [82.45, { yaw: 0.3, lid: 0.68, low: 0.45, browS: 0.8 }], [83.4, { yaw: 0.6, lid: 0.8, low: 0.3 }],
  [84.5, { yaw: -0.9, lid: 0.25, brow: 0.5 }], [86.8, { yaw: -0.9, lid: 0.0, brow: 1.2, pitch: -0.05 }], [87.15, { yaw: -0.8, lid: 0.3, roll: 0.06 }], [88.2, { yaw: -0.9, lid: 0.45, tilt: 0.25, browS: 1 }], [89.0, { yaw: -0.85, lid: 0.1, brow: 1.0, L: [1.2, 0.6] }], [90.0, { yaw: -0.9, lid: 0.15, brow: 0.7 }],
  [92.6, { yaw: -0.8, lid: 0.05, brow: 1.2, L: [0.6, 1.25] }], [93.7, { yaw: -0.9, lid: 0.15, brow: 0.8 }], [96.8, { yaw: -0.7, lid: 0.0, brow: 1.3, pitch: -0.04 }], [97.2, { yaw: 0.0, lid: 0.05, brow: 0.9, gx: -0.5 }], [97.75, { yaw: -0.35, lid: 0.5, tilt: 0.6, pitch: 0.06 }], [98.6, { yaw: -0.5, lid: 0.45, tilt: 0.9, pitch: 0.08, R: [0.35, 1.2] }],
];
// the hen. yaw 0 = at Larry (her body is turned that way); -0.8 swings her head toward the camera / aft
const smug = { lid: 0.5, tilt: 0.15 };
const KK = [
  [0, { lid: 0.2, yaw: 0.1, lean: 0.16, brow: 0.4 }], [0.9, { lid: 0.1, brow: 0.8, lean: 0.14, L: [0.5, 0.9], R: [0.5, 0.9] }], [2.2, { yaw: -1.1, lid: 0.25, R: [1.55, 0.1], lean: 0.05 }], [3.0, { yaw: 0, lid: 0.05, brow: 1, roll: 0.12, L: [0.3, 1.1], R: [0.3, 1.1] }], [4.0, { lid: 0.15, brow: 0.7, roll: 0.08 }],
  [7.0, { lid: 0.4, yaw: 0.05 }], [7.6, { lid: 0.55, gx: 0.4 }], [9.4, { lid: 0.2, brow: 0.5, pitch: 0.12 }], [12.4, { lid: 0.3, brow: 0.6, pitch: 0.1 }], [13.2, { lid: 0.15 }],
  [15.1, { lid: 0.15, tilt: 0.55, pitch: -0.08, L: [0.8, 0.4], R: [0.8, 0.4] }], [15.95, { lid: 0.35, tilt: 0.5, L: [0.9, 1.0] }], [17.0, { lid: 0.5, tilt: 0.45 }],
  [19.1, { lid: 0.15, tilt: -0.8, brow: 0.8, yaw: -0.9, R: [1.4, 0.1], roll: 0.1 }], [20.2, { lid: 0.2, tilt: -0.9, brow: 0.8, L: [0.1, 1.5], R: [0.1, 1.5] }], [20.65, { lid: 0.25, tilt: -0.6, yaw: 0.1, L: [0.9, 0.5] }], [22.2, { lid: 0.2, tilt: -0.4 }],
  [27.4, { lid: 0.5, tilt: 0.4, L: [0.75, -0.1], R: [0.75, -0.1] }], [28.5, { lid: 0.45, tilt: 0.4, yaw: -0.9, R: [1.6, 0.0] }], [30.5, { lid: 0.35, tilt: 0.1, brow: 0.5, roll: -0.12, L: [0.5, 1.1] }], [31.6, smug],
  [33.8, { lid: 0.4, tilt: 0.35, L: [1.2, 0.8] }], [34.6, { lid: 0.45, tilt: 0.4, L: [0.8, 0.6], R: [0.8, 0.6] }], [35.5, smug],
  [40.1, { lid: 0.0, brow: 1.3, tilt: 0.6, pitch: -0.15 }], [40.6, { lid: 0.2, tilt: 0.85, L: [0.15, 1.5] }], [41.5, { lid: 0.35, tilt: 0.7, yaw: -0.4, L: [0.8, 0.3], R: [0.8, 0.3] }], [42.6, { lid: 0.3, tilt: 0.8, yaw: 0.1, pitch: 0.06 }],
  [47.9, { lid: 0.55, tilt: 0.3, pitch: -0.1, yaw: 0.2, L: [0.75, -0.1], R: [0.75, -0.1] }], [49.2, { lid: 0.6, tilt: 0.4, pitch: -0.12 }],
  [53.3, { lid: 0.3, tilt: 0.3, L: [1.1, 1.1] }], [54.1, { lid: 0.3, tilt: 0.1, L: [0.35, 1.2], R: [0.35, 1.0] }], [54.8, { lid: 0.2, tilt: -0.8, yaw: -0.9, R: [1.5, 0.1] }], [57.0, { lid: 0.2, tilt: -0.4 }],
  [59.0, { lid: 0.1, tilt: 0.5, pitch: -0.1, L: [0.6, 1.2] }], [60.2, { lid: 0.4, tilt: 0.6 }], [61.0, { lid: 0.15, tilt: 1.0, lean: 0.12, pitch: 0.05, L: [0.3, 1.45] }], [62.6, { lid: 0.35, tilt: 0.9, L: [0.75, -0.1], R: [0.75, -0.1] }],
  [69.4, { lid: 0.6, tilt: 0.4, yaw: -0.5, pitch: -0.1, L: [1.0, 0.2] }], [70.4, { lid: 0.45, tilt: 0.6, yaw: 0.1, L: [0.15, 1.5], R: [0.6, 0.1] }], [71.3, { lid: 0.7, tilt: 0.4, pitch: -0.15 }],
  [76.6, { lid: 0.0, brow: 1.2, pitch: -0.08 }], [77.4, { lid: 0.1, brow: 1, tilt: -0.5, yaw: 0 }], [78.1, { lid: 0.05, tilt: -0.9, brow: 1, yaw: -0.9, R: [1.5, 0.0], roll: 0.1 }], [79.3, { lid: 0.1, tilt: -0.3 }],
  [81.6, { lid: 0.1, tilt: 1, pitch: 0.1, lean: 0.12, L: [1.3, 1.2] }], [82.2, { lid: 0.4, tilt: 1, pitch: -0.1 }],
];
// the homie
const cool = { lid: 0.42, brow: 0.2 };
const KH = [
  [0, { ...cool }], [84.2, { lid: 0.15, brow: 0.9, yaw: 0.1, pitch: -0.1, L: [1.5, 0.9], roll: 0.1 }], [85.2, { lid: 0.3, yaw: 0.25, pitch: 0.15, L: [0.7, 1.15] }], [86.1, { lid: 0.2, brow: 0.6, roll: -0.12, pitch: -0.08, R: [0.8, 0.8] }], [86.9, cool],
  [90.0, { lid: 0.0, brow: 1.3, pitch: -0.1 }], [90.6, { lid: 0.3, yaw: -0.5, L: [0.8, 0.8] }], [91.15, { lid: 0.0, brow: 1, yaw: -1.0, L: [1.3, 0.3], R: [1.4, 0.2] }], [92.0, { lid: 0.3, tilt: 0.2, yaw: 0.1, L: [0.3, 1.4], R: [0.6, 0.2] }], [92.7, cool],
  [93.7, { lid: 0.0, brow: 1.1, pitch: 0.12, yaw: 0 }], [94.9, { lid: 0.2, L: [0.7, 1.2], R: [0.7, 1.2], brow: 0.6 }], [95.75, { lid: 0.25, L: [0.1, 1.7], R: [0.1, 1.7], pitch: -0.05 }], [96.3, { lid: 0.1, brow: 1, pitch: 0.1, yaw: 0.3, L: [0.75, 1.15] }], [97.0, cool],
];
const jawOf = (who, t) => { const l = ctx.TL.lines.find((x) => t >= x.start - 0.04 && t < x.end + 0.12); if (!l || l.role !== who) return 0; const e = ctx.TL.env, i = Math.round(t * 60); return clamp(((e[i] ?? 0) * 0.6 + (e[i + 1] ?? 0) * 0.4) * 1.2); };
const blink = (t, ph) => { const p = t + ph * 3.1, n = Math.floor(p / 3.1), at = ((Math.sin(n * 12.9898 + ph * 78.233) * 43758.5453) % 1 + 1) % 1 * 2.4, d = p - n * 3.1 - at; return d > 0 && d < 0.14 ? Math.sin((d / 0.14) * Math.PI) : 0; };
function pose(c, k, t, who, ph, side = 1) {
  const j = jawOf(who, t), br = Math.sin(t * 1.7 + ph * 9), nod = j * 0.07;
  c.rest(); c.body.scale.set(1 - br * 0.006, 1 + br * 0.008 + j * 0.008, 1 + br * 0.006);
  c.look(k.yaw + 0.03 * Math.sin(t * 0.9 + ph), k.pitch - nod + 0.02 * br, k.roll + 0.02 * Math.sin(t * 0.7 + ph * 5));
  c.B0.rotation.x = 0; c.body.rotation.x = k.lean;
  const wob = j * 0.1; c.wing(-1, k.Lo + (k.Lo > 0.5 || k.Lf > 0.3 ? wob : 0), k.Lf + (k.Lf > 0.3 ? wob : 0)); c.wing(1, k.Ro + (k.Ro > 0.5 || k.Rf > 0.3 ? wob : 0), k.Rf + (k.Rf > 0.3 ? wob : 0));
  c.wat.forEach((w, i) => { w.rotation.set(0.1 * Math.sin(t * 9 + i) * j, 0, 0.08 * Math.sin(t * 7 + i) * j); });
  c.face({ ...k, jaw: j, lid: Math.max(k.lid, blink(t, ph)) }); void side;
}
function walk(c, t, sp, amp) { const p = Math.sin(t * sp); c.legs[0].hip.rotation.x = p * amp; c.legs[1].hip.rotation.x = -p * amp; c.legs[0].knee.rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.1; c.legs[1].knee.rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.1; c.body.position.y = c.legH - 0.06 + Math.abs(Math.cos(t * sp)) * 0.08; c.body.rotation.z = p * 0.07; }

// ---- shots: [t0, name, set, f(u, t)]. Set: 'front' (rows 8...), 'econ' (row 32), 'hold', 'out', 'phone'
const cam = (p, l, fov, roll) => ({ pos: v3(...p), look: v3(...l), fov, roll });
const pu = (a, b) => (u) => { const k = u, f = (x, y) => x.map((v, i) => lerp(v, y[i], k)); return cam(f(a[0], b[0]), f(a[1], b[1]), lerp(a[2], b[2], k)); };
const A1 = [[-1.0, 4.3, 5.1], [4.35, 3.15, 0.4], 46], A1b = [[-0.75, 4.25, 4.9], [4.35, 3.2, 0.4], 45];
const A2 = [[0.3, 4.0, 3.75], [4.4, 3.55, 0.45], 41], A2b = [[0.55, 4.0, 3.6], [4.4, 3.6, 0.45], 39];
const A3 = [[0.6, 3.1, 4.9], [4.4, 3.2, 0.4], 48], A3b = [[0.8, 3.15, 4.7], [4.4, 3.25, 0.4], 46];
const B1 = [[2.9, 4.3, 7.0], [0.05, 2.95, 1.9], 49], B1b = [[2.8, 4.25, 6.8], [0.05, 3.0, 1.9], 48];
const B2 = [[2.45, 3.9, 5.7], [0.4, 3.3, 2.0], 46], B2b = [[2.35, 3.9, 5.5], [0.4, 3.35, 2.0], 45];
const B3 = [[3.1, 3.1, 6.3], [0.05, 2.9, 1.9], 52], B3b = [[3.0, 3.15, 6.1], [0.05, 3.0, 1.9], 51];
const SHOTS = [
  [0, 'W0', 'front', (u) => pu([[0.6, 6.2, 14.2], [2.1, 3.0, 0.3], 54], [[0.8, 5.7, 12.6], [2.2, 3.0, 0.6], 53])(easeInOut(u))],
  [1.375, 'B1', 'front', pu(B1, B1b)], [4.208, 'A1', 'front', pu(A1, A1b)], [7.042, 'B2', 'front', pu(B2, B2b)], [8.125, 'A2', 'front', pu(A2, A2b)],
  [9.708, 'B2', 'front', pu(B2, B2b)], [10.375, 'A1', 'front', pu(A1b, A1)], [11.3, 'E1', 'econ', pu([[-3.1, 4.6, 8.2], [-3.2, 3.0, 0.4], 46], [[-3.15, 4.2, 7.2], [-3.2, 3.1, 0.4], 45])],
  [12.375, 'B1', 'front', pu(B1, B1b)], [13.208, 'A2', 'front', pu(A2, A2b)], [15.125, 'B3', 'front', pu(B3, B3b)], [17.042, 'A1', 'front', pu(A1, A1b)], [19.125, 'B1', 'front', pu(B1, B1b)],
  [22.333, 'A3', 'front', pu(A3, A3b)], [24.2, 'PH', 'phone', (u) => pu([[0.15, 4.15, 11.6], [0.1, 3.1, 8.0], 64], [[0.1, 4.0, 11.4], [0.1, 3.1, 8.0], 63])(u)], [26.18, 'A2', 'front', pu(A2, A2b)],
  [27.417, 'B1', 'front', pu(B1, B1b)], [28.52, 'R18', 'front', (u) => { const k = easeInOut(u), z = lerp(6, -20.5, k); return cam([0, lerp(5.0, 4.4, k), z], [0, lerp(3.8, 3.6, k), z - 10], 62); }],
  [29.5, 'A1', 'front', pu(A1b, A1)], [30.458, 'B2', 'front', pu(B2, B2b)], [31.792, 'A2', 'front', pu(A2, A2b)], [33.875, 'B3', 'front', pu(B3, B3b)], [35.625, 'A1', 'front', pu(A1, A1b)],
  [36.95, 'OUT', 'out', (u) => pu([[3.6, -6.4, 216], [0.9, -6.2, 200], 50], [[3.2, -6.5, 214.6], [0.9, -6.1, 200], 50])(u)], [38.15, 'HOLD', 'hold', pu([[0.4, 4.2, 8.6], [0, 2.7, -2], 50], [[0.2, 3.9, 7.0], [0, 2.9, -2], 49])],
  [40.125, 'B2', 'front', pu(B2, B2b)], [42.25, 'B3', 'front', pu(B3, B3b)], [43.75, 'A1', 'front', pu(A1, A1b)], [46.3, 'A2', 'front', pu(A2, A2b)], [48, 'B1', 'front', pu(B1, B1b)], [49.708, 'A3', 'front', pu(A3, A3b)],
  [50.5, 'ALL', 'front', (u) => pu([[0.2, 6.9, 1.6], [0.0, 3.4, -13], 62], [[0.0, 6.4, -1.4], [0.0, 3.4, -14], 60])(u)], [52.35, 'A2', 'front', pu(A2, A2b)], [53.375, 'B1', 'front', pu(B1, B1b)],
  [54.95, 'E2', 'econ', pu([[-3.0, 4.0, 6.0], [-3.2, 3.35, 0.4], 44], [[-3.1, 3.9, 5.2], [-3.2, 3.45, 0.4], 43])], [56.958, 'A1', 'front', pu(A1, A1b)], [59.125, 'B2', 'front', pu(B2, B2b)], [60.25, 'A2', 'front', pu(A2, A2b)], [61.083, 'B2x', 'front', pu([[2.3, 3.6, 5.3], [0.45, 3.4, 2.0], 45], [[2.15, 3.55, 5.0], [0.45, 3.45, 2.0], 44])],
  [62.792, 'A1', 'front', pu(A1, A1b)], [66.3, 'A2x', 'front', pu([[0.2, 3.9, 3.8], [4.4, 3.55, 0.45], 43], [[0.9, 3.9, 3.35], [4.4, 3.65, 0.45], 37])], [69.417, 'B1', 'front', pu(B1, B1b)], [72.167, 'A3', 'front', pu(A3, A3b)], [74.2, 'A1', 'front', pu(A1, A1b)],
  [76.583, 'B2', 'front', pu(B2, B2b)], [79.458, 'A2', 'front', pu(A2, A2b)], [81.625, 'WX', 'front', pu([[0.6, 5.4, 12.2], [2.1, 3.0, 0.2], 53], [[0.6, 5.3, 12.0], [2.1, 3.0, 0.2], 53])], [82.458, 'A2', 'front', pu(A2, A2b)],
  [85.208, 'C1', 'front', pu(B1, B1b)], [86.833, 'A1', 'front', pu(A1, A1b)], [88.2, 'A2', 'front', pu(A2, A2b)], [90.083, 'C2', 'front', pu(B2, B2b)], [91.1, 'C1', 'front', pu(B1, B1b)], [92.708, 'A2', 'front', pu(A2, A2b)], [93.833, 'C1', 'front', pu(B3, B3b)], [95.72, 'C2', 'front', pu(B2, B2b)],
  [97, 'AZ', 'front', (u) => { const k = easeInOut(u), d = lerp(1, 0.62, k), p = v3(-1.3, 4.1, 5.4).sub(v3(4.4, 3.55, 0.45)).multiplyScalar(d).add(v3(4.4, 3.55, 0.45)); return { pos: p, look: v3(4.4, 3.55, 0.45), fov: lerp(31, 45, k) }; }],
  [99.208, 'TAG', 'econ', (u) => pu([[-1.6, 4.5, 8.6], [-2.4, 3.0, 0.4], 46], [[-1.9, 4.2, 7.7], [-2.25, 3.1, 0.4], 45])(easeInOut(u))],
];
const shotAt = (t) => { let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1][0] <= t + 1e-4) i++; const s = SHOTS[i], t1 = i + 1 < SHOTS.length ? SHOTS[i + 1][0] : ctx.dur, u = clamp((t - s[0]) / (t1 - s[0])); const c = s[3](u, t), off = s[2] === 'econ' ? EC : s[2] === 'hold' ? HO : null; if (off) { c.pos.add(off); c.look.add(off); } return { name: s[1] + '@' + s[0], id: s[1], set: s[2], t0: s[0], t1, u, ...c }; };

// ---- the phone screen
function drawPhone(x, st) {
  const w = 540, h = 1080; x.fillStyle = '#fff3de'; x.fillRect(0, 0, w, h); x.fillStyle = '#23407e'; x.fillRect(0, 0, w, 150); x.fillStyle = '#ffe9c4'; x.font = '900 43px ITTInter, sans-serif'; x.textAlign = 'center'; x.fillText('CHOOSE YOUR SEATS', w / 2, 98);
  x.fillStyle = '#e9d4b0'; x.beginPath(); x.roundRect(70, 180, 400, 620, 120); x.fill();
  const R = rng(5); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const px = 104 + c * 70 + (c > 1 ? 62 : 0), py = 258 + r * 64; x.fillStyle = R() < 0.4 ? '#b8a88c' : '#3f9a5a'; if (r === 3 && c >= 2) x.fillStyle = '#f2a01e'; x.beginPath(); x.roundRect(px, py, 56, 48, 12); x.fill(); if (r === 3 && c >= 2) { x.fillStyle = '#3a2408'; x.font = '900 30px ITTInter, sans-serif'; x.fillText(c === 2 ? '8C' : '8D', px + 28, py + 35); } }
  x.fillStyle = '#3f9a5a'; x.beginPath(); x.roundRect(60, 830, 420, 84, 24); x.fill(); x.fillStyle = '#fff'; x.font = '900 38px ITTInter, sans-serif'; x.fillText('PICK SEATS  +$19', w / 2, 886);
  x.fillStyle = st > 0 ? '#8f1c12' : '#d8392a'; x.beginPath(); x.roundRect(40, 936, 460, 106, 28); x.fill(); x.fillStyle = '#fff'; x.font = '900 37px ITTInter, sans-serif'; x.fillText('SKIP SEAT SELECTION', w / 2, 1002);
  if (st > 1) { x.fillStyle = 'rgba(40,20,8,0.72)'; x.fillRect(0, 150, w, h - 150); x.fillStyle = '#fff3de'; x.beginPath(); x.roundRect(40, 360, 460, 360, 36); x.fill(); x.fillStyle = '#d8392a'; x.font = '900 60px ITTInter, sans-serif'; x.fillText('SKIPPED!', w / 2, 460); x.fillStyle = '#3a2408'; x.font = '900 36px ITTInter, sans-serif'; x.fillText('Husband: 32B', w / 2, 560); x.font = '900 30px ITTInter, sans-serif'; x.fillText('(middle seat)', w / 2, 620); }
}

function renderAt(t) {
  const tq = t, sh = shotAt(t); const S = W.sets, set = sh.set;
  S.front.visible = set === 'front' || set === 'phone'; S.econ.visible = set === 'econ'; S.hold.visible = set === 'hold'; S.out.visible = true; S.outOnly.visible = set === 'out'; S.phone.visible = set === 'phone'; S.econOut.position.z = 0;
  // the apron follows the cabin in use (seen through the windows)
  S.out.position.set(0, 0, set === 'econ' ? EC.z : 0); ctx.sky.mesh && ctx.sky.mesh.position.set(0, 0, set === 'econ' ? EC.z : 0);
  const id = sh.id, A = id[0] === 'A' && id !== 'ALL', B = id[0] === 'B' || id[0] === 'C', Wd = id[0] === 'W';
  // seats in the cameras' way
  for (const [k, s] of Object.entries(W.cab.seats)) { const r = parseInt(k, 10), c = k.slice(-1); let vis = true; if (A) vis = !(r <= 7); else if (B) vis = !(r <= 7 && 'CD'.includes(c)); else if (Wd) vis = !(r <= 7 && 'CD'.includes(c)) && !(r <= 6); else if (set === 'phone') vis = r >= 8; s.visible = vis; }
  for (const [k, s] of Object.entries(W.eco.seats)) s.visible = parseInt(k, 10) >= 32;
  // Larry
  const larry = W.larry, kl = act(KL, BASE, tq);
  if (set === 'hold') { larry.root.position.copy(HO).add(v3(0, 1.32, -2.85)); larry.root.rotation.y = 0; pose(larry, { ...kl, yaw: 0.05 + 0.12 * Math.sin(t * 2), gx: 0 }, t, 'L', 0.2); } else { larry.root.position.set(LX, SEATY, LZ); larry.root.rotation.y = 0; pose(larry, kl, t, 'L', 0.2); larry.legs.forEach((l, i) => { l.knee.rotation.x += 0.1 * Math.sin(t * 2.2 + i * 2); }); }
  // the hen
  const hen = W.hen, kk = act(KK, BASE, tq); hen.root.visible = t < 82.45 && set === 'front'; hen.root.position.set(0, 0, KZ); hen.root.rotation.y = 1.05; pose(hen, { ...kk, yaw: kk.yaw + 0.35 }, t, 'K', 0.55);
  if (id === 'WX') { const k = t - 81.625, go = smooth(0.42, 0.55, k); hen.root.rotation.y = lerp(1.35, Math.PI, go); hen.root.position.z = KZ - Math.max(0, k - 0.42) * 7; if (go > 0) walk(hen, t, 20, 0.6 * go); hen.root.position.x -= 0.12 * go; hen.root.scale.x = hen.root.scale.y * (1 - 0.1 * go); hen.wing(-1, 0.1); hen.wing(1, 0.1); }
  // the homie
  const hm = W.homie, kh = act(KH, BASE, tq); hm.root.visible = t >= 85.2 && set === 'front'; { const k = clamp((t - 85.2) / 0.3); hm.root.position.set(0, 0, KZ - 1.0 * (1 - easeOut(k))); hm.root.rotation.y = 1.05; pose(hm, { ...kh, yaw: kh.yaw + 0.3 }, t, 'H', 0.8); if (k < 1) walk(hm, t, 15, 0.45 * (1 - k)); else { hm.body.position.y = hm.legH - 0.04 * Math.abs(Math.sin(t * 3.4)); hm.body.rotation.z = 0.03 * Math.sin(t * 3.4); hm.legs.forEach((l) => { const d = hm.legH - hm.body.position.y; l.hip.rotation.x = -Math.acos(clamp(1 - d / 1.55)); l.knee.rotation.x = -2 * l.hip.rotation.x; l.foot.rotation.x = l.hip.rotation.x; }); } }
  // the other passengers
  W.pax.forEach((p, i) => { const n = Math.sin(t * 0.5 + i * 2.4); let yaw = 0.35 * Math.sin(t * 0.37 + i * 1.9), pitch = 0.05 * n; if (id === 'ALL') { const s = smooth(0.35, 0.5, t - sh.t0 - (i % 5) * 0.06), back = smooth(1.15, 1.3, t - sh.t0 - (i % 4) * 0.05); yaw = lerp(0.1, Math.atan2(-p.root.position.x, 12), s) + back * (p.root.position.x > 0 ? 1.0 : -1.0); pitch = lerp(0.2, -0.22, s) + back * 0.35; } else if (p.gossip && set === 'front') { yaw = p.gossip + 0.1 * n; } p.look(yaw, pitch); p.body.scale.y = 1 + 0.008 * Math.sin(t * 1.6 + i); });
  W.paxC.forEach((c, i) => { const n = Math.sin(t * 0.6 + i * 2); c.rest(); let yaw = 0.4 * n; let pitch = 0.05; if (id === 'ALL') { const s = smooth(0.35, 0.5, t - sh.t0), back = smooth(1.2, 1.35, t - sh.t0); yaw = lerp(0.1, 0, s) + back * (i % 2 ? 0.9 : -0.9); pitch = lerp(0.2, -0.2, s) + back * 0.4; } c.look(yaw, pitch); c.face({ lid: Math.max(0.35, blink(t, 0.13 * i)) }); });
  // row 32
  if (set === 'econ') {
    const h = W.husband, wheeze = id === 'E2', br = Math.sin(t * (wheeze ? 17 : 5)); h.rest(); h.body.scale.set(1 + br * 0.012, 1 - br * 0.012, 1 + br * 0.012); h.look(0.12 * Math.sin(t * 7) * (wheeze ? 1.2 : 0.5), wheeze ? 0.06 : 0, 0.03 * Math.sin(t * 23)); h.face({ lid: wheeze ? 0.02 : 0.08, low: 0.12, tilt: -1, brow: 1.1, gx: Math.sin(t * 5) * 0.6, jaw: wheeze ? 0.25 + 0.2 * br : 0.12 }); h.wing(-1, wheeze ? -0.5 : 0.1, wheeze ? 1.45 : 0.6); h.wing(1, wheeze ? -0.5 : 0.1, wheeze ? 1.45 : 0.6);
    W.bag.visible = wheeze; if (wheeze) { const k = 0.5 + 0.5 * br; W.bagIn.scale.set(lerp(0.75, 1.12, k), lerp(0.94, 1.05, k), lerp(0.75, 1.12, k)); }
    W.sweat.forEach((s, i) => { const p = (t * 0.9 + i / W.sweat.length) % 1; s.visible = true; const sd = i % 2 ? 1 : -1; s.position.set(EC.x - 3.2 + sd * (0.5 + p * 0.9), SEATY + 2.5 + Math.sin(p * Math.PI) * 0.5 - p * 0.6, EC.z + 0.75); s.scale.setScalar(0.055 * (1 - p * 0.6)); });
    const k = t - 99.208, tag = id === 'TAG'; W.purse.visible = !(tag && k > 0.85); { const b = W.purse, f = tag ? clamp((k - 0.14) / 0.3) : 0; b.userData.p0 ||= b.position.clone(); b.position.copy(b.userData.p0).add(v3(3.6 * f * f, 1.9 * smooth(0, 0.45, f), 1.0 * f)); b.rotation.z = -1.2 * f * f; }
    const h2 = W.hen2; h2.root.visible = tag; if (tag) { const land = 0.78, hu = clamp((k - 0.34) / (land - 0.34)), d = 1 - hu ** 3, on = k > 0.34, sq = k > land ? Math.exp(-(k - land) * 5) * Math.cos((k - land) * 18) : 0; h2.root.visible = on; h2.root.position.copy(EC).add(v3(-1.4 + 3.6 * (1 - hu) ** 1.3, SEATY + d * 2.6, 0.42 + 0.5 * (1 - hu))); const look = k > 2.3 ? { yaw: -0.7, lid: 0.5, tilt: 0.9, pitch: 0.05 } : { yaw: 0.15, lid: 0.42, tilt: 0.9, pitch: 0.04 }; const kk2 = act([[0, { yaw: 0.15, lid: 0.3, tilt: 0.9, Lo: 0.15, Lf: 1.1, Ro: 0.15, Rf: 1.1 }], [2.3, { ...look, Lo: 0.15, Lf: 1.1, Ro: 0.15, Rf: 1.1 }]], BASE, k); pose(h2, kk2, t, 'K', 0.5); h2.body.scale.set(1 + sq * 0.1, 1 - sq * 0.16, 1 + sq * 0.1); if (k > land) { h.body.position.y = Math.max(0, Math.sin((k - land) * 9)) * Math.exp(-(k - land) * 2.4) * 0.45; W.pig.body.position.y = Math.max(0, Math.sin((k - land) * 8 - 0.4)) * Math.exp(-(k - land) * 2.6) * 0.25; } if (k > 1.6) { h.look(0.75, 0.02, 0.04 * Math.sin(t * 20)); h.face({ lid: 0.0, tilt: -1, brow: 1.2, gx: 0.6, jaw: 0.1 }); h.wing(1, 0.5, 1.75 + 0.15 * Math.sin(t * 14)); } } else W.pig.body.position.y = 0;
    if (!tag || k < 0.78) { W.pig.body.position.y = 0; }
    W.pig.look(0.25 + 0.05 * Math.sin(t), 0.1); W.pig.body.rotation.x = 0;
  }
  // the runway: the jet leaves, the case topples
  if (set === 'out') { const k = t - 36.95; W.jet.position.set(-26 + k * 5, -3 + k * 9, 120 - k * 46); W.jet.rotation.set(-0.2, Math.PI, 0); const f = clamp((k - 0.5) / 0.35), a = f < 1 ? f * f : 1 - 0.06 * Math.abs(Math.sin((k - 0.85) * 18)) * Math.exp(-(k - 0.85) * 6); W.lone.rotation.z = -a * Math.PI / 2 + Math.sin(k * 24) * 0.04 * (1 - f); W.lone.position.y = -9 ; }
  // the phone
  if (set === 'phone') { const st = t < 25.5 ? 0 : t < 25.85 ? 1 : 2; if (W.phoneSt !== st) { W.phoneSt = st; drawPhone(W.phoneX, st); W.phoneTex.needsUpdate = true; } const pr = smooth(25.0, 25.5, t), rl = smooth(25.6, 25.8, t); const d = pr - rl; W.finger.rotation.set(-0.5, 0, 0.6); W.finger.position.set(0.1, 2.8, 8.12).sub(v3(0, 0.36, 0).applyEuler(W.finger.rotation)).add(v3(0.4, -0.35, 0.5).multiplyScalar(1 - d)); W.phone.position.y = 3.75 - 0.03 * (t > 25.5 && t < 25.7 ? 1 : 0); W.phone.rotation.set(-0.06, 0.05 * Math.sin(t), 0.02 * Math.sin(t * 1.3)); }
  W.moteT(t);
  // the lamps for the set in use
  const at = set === 'econ' ? EC : set === 'hold' ? HO : v3(0, 0, 0);
  const L = W.L; if (set === 'hold') { L.key.position.copy(HO).add(v3(1.6, 7.4, 2.4)); L.key.target.position.copy(HO).add(v3(0, 2, -2.6)); L.key.intensity = qn('hkey', 250); L.rim.position.copy(HO).add(v3(-4, 6, -4.4)); L.rim.target.position.copy(HO).add(v3(0, 3, -2.6)); L.rim.intensity = 70; } else if (set === 'econ') { L.key.position.copy(at).add(v3(1.2, 7.6, 8)); L.key.target.position.copy(at).add(v3(-3, 2.6, 0)); L.key.intensity = qn('ekey', 140); L.rim.position.copy(at).add(v3(-1, 7.4, -4)); L.rim.target.position.copy(at).add(v3(-3, 3, 0)); L.rim.intensity = 90; } else { const onL = A; L.key.position.set(onL ? -1.6 : 3.4, onL ? 7.0 : 6.4, onL ? 6.2 : 8.2); L.key.target.position.set(onL ? 4.4 : Wd ? 2 : 0, 2.8, onL ? 0.4 : 1.4); L.key.intensity = qn('key', onL ? 64 : Wd ? 180 : 165); L.rim.position.set(onL ? 1.2 : -2.8, 7.0, onL ? -4.6 : -2.6); L.rim.target.position.set(onL ? 4.4 : 0, 3.2, onL ? 0.4 : 1.9); L.rim.intensity = qn('rim', 90); }
  if (id === 'ALL' || id === 'R18') { L.key.position.set(0, 8, sh.pos.z + 1); L.key.target.position.set(0, 2.5, sh.pos.z - 11); L.key.intensity = 210; L.rim.position.set(0, 8, sh.pos.z - 24); L.rim.target.position.set(0, 2, sh.pos.z - 12); L.rim.intensity = 150; }
  L.key.target.updateMatrixWorld(); L.rim.target.updateMatrixWorld();
  applyEnv(ctx, set === 'hold' ? { ...ENV, sunI: 0.0, hemiI: 0.5, envI: 0.2, bounce: 0 } : set === 'out' ? { ...ENV, sunI: 2.8, envI: 0.5 } : ENV);
  // "8C": the penny drops - the world drains, Larry keeps his colour, focus lines
  const pen = id === 'AZ' && t > 97.1 && t < 97.9; W.cm.set({ mono: pen ? 1 : 0, tint: '#ffcf9a', tintAmt: 0.45, contrast: 1.1 });
  W.afx.set(t, { focus: pen ? 0.75 : 0, cx: 0.5, cy: 0.42, streak: id === 'R18' ? 0.5 : 0, angle: Math.PI / 2, impact: 0 });
  if (Q.get('dbgcam')) { const d = Q.get('dbgcam').split(',').map(Number); Object.assign(sh, { pos: v3(d[0], d[1], d[2]), look: v3(d[3], d[4], d[5]), fov: d[6] || 45 }); }
  frame(ctx, t, sh, { steady: id === 'R18' || id === 'PH', shadowSpan: set === 'out' ? 60 : 34 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep963', { look: 'pro' });
  const { scene, camera } = ctx; camera.near = 0.1; camera.far = 4000; camera.updateProjectionMatrix();
  { const st = document.createElement('style'); st.textContent = '#cap .spL{color:#fff6e0} #cap .spK{color:#ffc27e} #cap .spH{color:#b9f5a4}'; document.head.appendChild(st); }
  Object.assign(ctx.cap.style, { fontSize: '92px', top: '1290px', webkitTextStroke: '16px #2a1608', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(42,22,8,0.55)' }); ctx.capFade = false;
  const S = (W.sets = { front: new THREE.Group(), econ: new THREE.Group(), hold: new THREE.Group(), out: new THREE.Group(), outOnly: new THREE.Group(), phone: new THREE.Group(), econOut: new THREE.Group() }); Object.values(S).forEach((g) => scene.add(g));
  const ap = apron(); S.out.add(ap.g);
  // the front cabin: 2 + 2, rows 5-16
  W.cab = buildCabin({ cols: [['A', -4.55, 2.3], ['B', -2.2, 2.3], ['C', 2.2, 2.3], ['D', 4.55, 2.3]], first: 5, last: 16, zero: 8 }); S.front.add(W.cab.g);
  // economy: 3 + 3, rows 30-35, row 32 at z = 0 of the set
  W.eco = buildCabin({ cols: [['A', -5.0, 1.78], ['B', -3.2, 1.78], ['C', -1.4, 1.78], ['D', 1.4, 1.78], ['E', 3.2, 1.78], ['F', 5.0, 1.78]], first: 30, last: 35, zero: 32, mats: makeMats({ leather: '#7a3b2c', cloth: '#f0d9a8' }) }); W.eco.g.position.copy(EC); S.econ.add(W.eco.g);
  // the birds
  const sc = (c, s, p) => { c.root.scale.setScalar(s); (p || scene).add(c.root); return c; };
  W.larry = sc(makeChicken({ breed: 'larry', seated: true, seed: 3 }), SC); W.hen = sc(makeChicken({ breed: 'lady', hen: true, pearls: true, tail: '#f0dcc0', seed: 5 }), SC); W.homie = sc(makeChicken({ breed: 'homie', cap: '#1f8a48', chain: true, seed: 9 }), SC * 1.04);
  W.husband = sc(makeChicken({ breed: 'husband', seated: true, glasses: true, seed: 4 }), 0.66, S.econ); W.husband.root.position.copy(EC).add(v3(-3.2, SEATY, 0.42)); W.hen2 = sc(makeChicken({ breed: 'lady', hen: true, pearls: true, seated: true, seed: 5 }), 0.66, S.econ);
  W.pig = makeAnimal('pig', { shirt: '#3f7a5a' }); W.pig.root.scale.setScalar(0.8); W.pig.root.position.copy(EC).add(v3(-5.0, SEATY, 0.15)); S.econ.add(W.pig.root);
  // her handbag, on 32C from the start
  { const g = new THREE.Group(), m = std('#e0487a', { roughness: 0.4 }), gd = std('#f2c04a', { metalness: 0.7, roughness: 0.3 }); add(g, rb(1.0, 0.75, 0.5, 0.16, 4), m, 0, 0.38, 0); add(g, rb(1.02, 0.3, 0.54, 0.12, 4), std('#c8366a', { roughness: 0.4 }), 0, 0.62, 0); ell(g, gd, 0.09, 0.09, 0.05, 0, 0.5, 0.28); add(g, new THREE.TorusGeometry(0.32, 0.045, 8, 24, Math.PI), gd, 0, 0.74, 0); g.position.copy(EC).add(v3(-1.4, SEATY, 0.2)); g.rotation.y = -0.2; S.econ.add(g); W.purse = g; }
  // the paper bag he breathes into
  { const g = new THREE.Group(); W.bagIn = new THREE.Group(); g.add(W.bagIn); const bm = std('#c99a62', { roughness: 0.95 }); add(W.bagIn, rb(0.62, 0.8, 0.5, 0.12, 3), bm, 0, -0.42, 0); add(W.bagIn, new THREE.CylinderGeometry(0.3, 0.2, 0.2, 14, 1, true), std('#b08450', { roughness: 0.95, side: THREE.DoubleSide }), 0, 0.06, 0); g.position.copy(EC).add(v3(-3.2, SEATY + 1.54, 0.42 + 0.92)); S.econ.add(g); W.bag = g; }
  W.sweat = Array.from({ length: 8 }, () => { const m = ell(S.econ, std('#9fd8ff', { roughness: 0.1, emissive: '#5fb8f0', emissiveIntensity: 0.3 }), 1, 1.4, 1, 0, 0, 0, 0, 0, 0, 12); m.castShadow = false; return m; });
  // passengers
  W.pax = []; W.paxC = []; const rz = W.cab.rz, X = { A: -4.55, B: -2.2, C: 2.2, D: 4.55 };
  const seat = (k, kind, o = {}, gossip = 0) => { const p = makeAnimal(kind, o), r = parseInt(k, 10); p.root.position.set(X[k.slice(-1)], SEATY, rz(r) + 0.15); p.root.scale.setScalar(o.s || 1); p.gossip = gossip; S.front.add(p.root); W.pax.push(p); };
  const seatC = (k, o) => { const c = makeChicken({ seated: true, ...o }), r = parseInt(k, 10); c.root.scale.setScalar(0.82); c.root.position.set(X[k.slice(-1)], SEATY, rz(r) + 0.32); S.front.add(c.root); W.paxC.push(c); };
  seat('8A', 'sheep', {}, 0.5); seat('9A', 'cow', { shirt: '#3a6a8a', hat: '#8a5a30' }, 0.7); seat('9B', 'horse', { shirt: '#c88a3a' }, 0.75); seat('9D', 'duck', { shirt: '#2f7a6a', phones: true }); seat('10A', 'pig', { shirt: '#d8a43a' }); seatC('10B', { breed: 'grey', hen: true, seed: 12 }); seat('10C', 'cow', { shirt: '#8a3a4a' }); seat('10D', 'sheep', {});
  seat('11A', 'duck', { shirt: '#b8543a' }); seat('11B', 'sheep', {}); seatC('11C', { breed: 'red', seed: 15 }); seat('11D', 'horse', { shirt: '#4a6a9a', color: '#4a3a30' }); seat('12A', 'horse', { shirt: '#5a8a4a', color: '#a8794a' }); seat('12B', 'pig', { shirt: '#4a5aa0', phones: true }); seat('12C', 'duck', { shirt: '#e0a03a' }); seat('12D', 'cow', { shirt: '#c86a3a' });
  seat('13B', 'cow', { shirt: '#6a4a8a', hat: '#3a4a30' }); seat('13C', 'pig', { shirt: '#b84a3a' }); seat('14A', 'sheep', {}); seat('14B', 'duck', { shirt: '#3a7a9a' }); seat('14C', 'horse', { shirt: '#a85a3a' }); seat('14D', 'pig', { shirt: '#5a8a7a' }); seat('15B', 'pig', { shirt: '#8a6a3a' }); seat('15C', 'sheep', {});
  // behind row 32
  for (const [x, kind, o] of [[-5, 'cow', { shirt: '#4a6a9a' }], [-3.2, 'duck', { shirt: '#c8783a' }], [-1.4, 'horse', { shirt: '#5a7a4a' }], [1.4, 'sheep', {}], [3.2, 'pig', { shirt: '#a84a5a' }]]) { const p = makeAnimal(kind, o); p.root.scale.setScalar(0.8); p.root.position.copy(EC).add(v3(x, SEATY, -4.3 + 0.1)); S.econ.add(p.root); W.pax.push(p); }
  { const p = makeAnimal('sheep', {}); p.root.scale.setScalar(0.8); p.root.position.copy(EC).add(v3(1.4, SEATY, 0.1)); S.econ.add(p.root); W.pax.push(p); }
  // the hold, the runway
  const hg = cargoHold(); hg.position.copy(HO); S.hold.add(hg);
  W.jet = airliner({ accent: '#2f9a6a' }); W.jet.userData.gear.visible = false; S.outOnly.add(W.jet); W.lone = suitcase('#d8452e', { w: 2.0, h: 2.8, d: 1.1 }); { const g = new THREE.Group(); W.lone.position.x = -1.0; g.add(W.lone); g.position.set(0.6, -9, 200); S.outOnly.add(g); W.lone = g; W.loneY = -9; }
  // the phone
  { const c = document.createElement('canvas'); c.width = 540; c.height = 1080; W.phoneX = c.getContext('2d'); drawPhone(W.phoneX, 0); W.phoneSt = 0; W.phoneTex = new THREE.CanvasTexture(c); W.phoneTex.colorSpace = THREE.SRGBColorSpace; W.phoneTex.anisotropy = 8;
    const ph = new THREE.Group(); ph.position.set(0.1, 3.75, 8); add(ph, rb(1.28, 2.5, 0.14, 0.06, 4), std('#1c1a20', { roughness: 0.3 }), 0, 0, 0); const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 2.32), new THREE.MeshBasicMaterial({ map: W.phoneTex })); sc2.position.z = 0.076; sc2.userData.noAO = true; ph.add(sc2); S.phone.add(ph); W.phone = ph;
    const wm = W.hen.mesh.material, dk = std('#6b2c0c', { roughness: 0.85 }), wl = (p, len, r, x, y, z, rx, ry, rz2, m = wm) => { const q = ell(p, m, r, len, r * 0.8, x, y, z, rx, ry, rz2); return q; };
    wl(ph, 0.95, 0.42, -0.25, -1.45, -0.34, 0.25, 0, -0.25); for (const [x, y] of [[-0.72, -0.35], [-0.74, -0.62], [-0.72, -0.9]]) wl(ph, 0.3, 0.1, x, y, 0.0, 0, 0, 1.35, dk);
    const f = new THREE.Group(); wl(f, 0.85, 0.3, 0, -0.75, 0, 0, 0, 0); wl(f, 0.36, 0.11, 0, 0.0, 0, 0, 0, 0, dk); wl(f, 0.3, 0.1, 0.14, -0.12, 0, 0, 0, -0.3, dk); S.phone.add(f); W.finger = f; }
  // easter eggs: the song posters and a TOY FAN TV card on the bulkhead behind the last row and beside the wall panels
  { const tl = new THREE.TextureLoader(), eg = async (src, w, h, x, y, z, ry) => { const tx = await tl.loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: tx, roughness: 0.6 })); m.position.set(x, y, z); m.rotation.y = ry; S.front.add(m); }; const zb = W.cab.z0 + 0.06; await eg('/web/assets/eggs/llamacorn.jpg', 1.5, 1.5, -2.4, 5.0, zb, 0).catch(() => {}); await eg('/web/assets/eggs/roblox_song.jpg', 1.5, 1.5, 2.4, 5.0, zb, 0).catch(() => {});
    const tv = canvasTex(512, 256, (x) => { x.fillStyle = '#ff3b5c'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.font = '900 92px sans-serif'; x.textAlign = 'center'; x.fillText('TOY FAN', 256, 118); x.fillText('TV', 256, 222); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), std('#ffffff', { map: tv })); m.position.set(0, 6.2, zb); S.front.add(m); }
  // dust in the sunbeams
  { const n = 260, pos = new Float32Array(n * 3), R = rng(77); for (let i = 0; i < n; i++) { pos[i * 3] = (R() - 0.5) * 11; pos[i * 3 + 1] = 1 + R() * 6; pos[i * 3 + 2] = -10 + R() * 18; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.7 + p.z * 1.3; p.x += sin(uT * 0.25 + s) * 0.3; p.y += sin(uT * 0.3 + s * 1.7) * 0.25; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(26.0 / -mv.z, 1.0, 5.0); vA = 0.5 + 0.5 * sin(uT * 1.1 + s * 4.0); }', fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(1.0, 0.82, 0.55, a * 0.4 * vA); }' }); const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.noAO = true; S.front.add(pts); W.moteT = (t) => { m.uniforms.uT.value = t; }; }
  // lamps: a warm shadowed key and a warm rim (moved per shot), the window glow along the +x wall
  { const key = new THREE.SpotLight('#ffead2', 120, 40, 0.62, 0.6, 1.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.camera.near = 0.5; const rim = new THREE.SpotLight('#ffc88e', 90, 30, 0.7, 0.7, 1.7); scene.add(key, key.target, rim, rim.target); W.L = { key, rim }; }
  W.cm = installColorMono(ctx); W.cm.keep(W.larry.root);
  W.afx = installActionFX(ctx);
  window.__ep963 = { W, THREE, ctx, shotAt, renderAt };
  return expose(ctx, renderAt, 0.9, {});
}
void WALLX;
