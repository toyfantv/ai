// Episode 762 (UNH-003 "In the Event of a Pop Quiz", an original RelatableDZack-style skit): the sets and props.
// Polyfork models (web/assets/polyfork/, credits in LICENCE_ep762.md): the yellow school bus (the flying exterior), the public
// school, the ship's wheel, palm trees, the rustic ladder, the School kit's folding tables, pupil chairs, servery counter, strip
// lights, wall clock, exit sign, display boards, door set; the Neighborhood Pathways kit (web/assets/pfkits/neighborhood) for the
// street. Built here in code: the bus interior (bench seats, windows, driver's seat and wheel, ceiling hatches), the yellow oxygen
// masks on their tubes, quiz sheets, seat cushions, the pilot's cap and aviators, the EXIT badge, the giant fruit slices, the
// island's cafeteria block (outside and in, with landing lights on its roof), the sea (a wave / foam / wake shader).
//
//   const N = await popSets(scene);
//   N.cabin (group, follows the bus), N.CAB (its measures), N.busX (the exterior bus, .fold(k)), N.street, N.island (.group,
//   .ground(x,z)), N.cafe (measures), N.sea.update(...), N.maskSet(parent, pivots), quizSheet(), cushion(), pilotCap(), aviators(),
//   exitBadge(), fruitSlice(kind)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, clamp, lerp, smooth } from './core.js';
import { Batch, surf, paint } from './kit.js';
import { S, loadPF, pf } from './shadowtown.js';
import { makeIsland } from './isles.js';

const KIT = '/web/assets/pfkits/neighborhood/';
const KITS = ['two-storey-family-house', 'porch-front-cottage', 'broad-canopy-shade-tree', 'ornamental-front-yard-tree', 'sidewalk-slab-tile',
  'residential-street-tile', 'trimmed-foundation-shrub', 'cobra-head-street-light', 'family-minivan', 'family-crossover-suv', 'curbside-mailbox', 'picket-fence-run'];
export const PFS = ['yellow-school-bus-0fd3b6', 'ship-s-wheel-7e7426', 'palm-tree-a307da', 'public-school-19ade5', 'rustic-wooden-ladder-a40b5f',
  'folding-dining-table-7b68ce', 'stacking-pupil-chair-738aac', 'servery-counter-3afbb9', 'pendant-strip-light-a7006f', 'wall-clock-0c555c',
  'exit-sign-aa48ad', 'wall-display-board-626293', 'school-door-set-2523aa', 'locker-bank-1784b8', 'pupil-backpack-d9b5fb', 'hamburger-060fd6', 'hotdog-4e86d3'];

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function shadowAll(o, cast = true) { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; }

// ---------------------------------------------------------------- small props
// a quiz sheet (1.5 x 2.0 units, the face toward +z, centred), "POP QUIZ" and three fraction questions
let QUIZ_TEX = null;
export function quizSheet(w = 1.5, h = 2.0) {
  if (!QUIZ_TEX) QUIZ_TEX = canvasTex(480, 640, (g, W, H) => {
    g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(70,110,200,0.25)'; for (let i = 0; i < 22; i++) g.fillRect(0, 120 + i * 24, W, 2);
    g.fillStyle = 'rgba(220,60,60,0.4)'; g.fillRect(60, 0, 3, H);
    g.fillStyle = '#d23b33'; g.font = '900 64px ITTInter, Arial'; g.textAlign = 'center'; g.fillText('POP QUIZ', W / 2, 78);
    g.fillStyle = '#2b2d35'; g.font = 'bold 38px Arial'; g.textAlign = 'left';
    ['1.  3/4 + 1/8 =', '2.  2/3 of 9 =', '3.  1/2 ÷ 1/4 =', 'Name: ________'].forEach((s, i) => g.fillText(s, 78, 190 + i * 92));
    g.strokeStyle = '#2b2d35'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(330, 196 + i * 92); g.lineTo(440, 196 + i * 92); g.stroke(); }
  });
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: QUIZ_TEX, roughness: 0.9 }));
  const bk = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#f4f2ea', roughness: 0.9 })); bk.rotation.y = Math.PI; bk.position.z = -0.005;
  const pen = new THREE.Group(); pen.position.set(w * 0.22, -h * 0.18, 0.06); pen.rotation.z = 0.7; g.add(pen);
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 6), new THREE.MeshStandardMaterial({ color: '#f2c23a', roughness: 0.5 })); pen.add(pb);
  const pt = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#e8c9a0' })); pt.position.y = -0.63; pt.rotation.z = Math.PI; pen.add(pt);
  const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.12, 6), new THREE.MeshStandardMaterial({ color: '#f08aa0' })); pe.position.y = 0.6; pen.add(pe);
  for (const m of [f, bk, pb]) { m.castShadow = true; m.receiveShadow = true; }
  g.add(f, bk); g.pen = pen; return g;
}
// a bench-seat cushion (green vinyl, piped), centred, w along x
export function cushion(w = 3.2, d = 2.2, h = 0.7, colour = '#3e7d57') {
  const b = new Batch();
  b.box(paint(colour, { roughness: 0.42 }), w, h, d, 0, 0, 0, { r: 0.28 });
  b.box(paint('#2c5c40', { roughness: 0.5 }), w + 0.04, 0.08, d + 0.04, 0, 0, 0, { r: 0.04 });
  const g = b.done(); shadowAll(g); return g;
}
// an airline pilot's cap: white crown, black band, black peak, a gold badge and braid (centred on the head top, peak toward +z)
export function pilotCap(r = 1) {
  const b = new Batch(), white = paint('#f4f4f2', { roughness: 0.55 }), black = paint('#16181d', { roughness: 0.4 }), gold = paint('#e2b33c', { metalness: 0.8, roughness: 0.3 });
  b.add(black, new THREE.CylinderGeometry(0.9 * r, 0.92 * r, 0.42 * r, 28), 0, 0.21 * r, 0);
  b.add(white, new THREE.CylinderGeometry(1.08 * r, 0.9 * r, 0.32 * r, 28), 0, 0.58 * r, 0.04 * r);
  b.add(white, new THREE.CylinderGeometry(1.06 * r, 1.08 * r, 0.06 * r, 28), 0, 0.76 * r, 0.04 * r);
  const peak = new THREE.CylinderGeometry(0.78 * r, 0.82 * r, 0.06 * r, 24, 1, false, -Math.PI / 2, Math.PI); peak.scale(1, 1, 0.7);
  b.add(black, peak, 0, 0.04 * r, 0.62 * r, 0, -0.18);
  b.box(gold, 0.26 * r, 0.22 * r, 0.06 * r, 0, 0.42 * r, 0.93 * r, { r: 0.03 });
  b.add(gold, new THREE.TorusGeometry(0.66 * r, 0.025 * r, 6, 24, Math.PI * 0.6), 0, 0.18 * r, 0.42 * r, 0, Math.PI / 2 + 0.95, 0);
  const g = b.done(); shadowAll(g); return g;
}
// aviator sunglasses: two teardrop dark lenses in a thin gold frame (centred, lenses facing +z)
export function aviators(w = 1) {
  const g = new THREE.Group(), lens = new THREE.MeshStandardMaterial({ color: '#1b2430', metalness: 0.6, roughness: 0.08, envMapIntensity: 1.6 }), gold = paint('#d8b04a', { metalness: 0.9, roughness: 0.25 });
  const shape = new THREE.Shape(); shape.moveTo(-0.5, 0.25); shape.bezierCurveTo(-0.1, 0.32, 0.45, 0.3, 0.48, 0.12); shape.bezierCurveTo(0.5, -0.2, 0.2, -0.45, -0.1, -0.42); shape.bezierCurveTo(-0.45, -0.38, -0.55, 0.0, -0.5, 0.25);
  for (const s of [-1, 1]) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.02, bevelSegments: 1 });
    const m = new THREE.Mesh(geo, [lens, gold]); m.scale.set(s * w * 0.62, w * 0.62, w * 0.62); m.position.set(s * 0.36 * w, 0, 0); g.add(m);
  }
  const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.1 * w, 0.025 * w, 6, 12, Math.PI), gold); bridge.position.set(0, 0.1 * w, 0.02); g.add(bridge);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03 * w, 0.03 * w, 0.9 * w), gold); arm.position.set(s * 0.68 * w, 0.1 * w, -0.45 * w); g.add(arm); }
  shadowAll(g); return g;
}
// the EXIT badge on the horse's sweater: green glowing letters on a darker green plate (faces +z)
export function exitBadge(w = 1.2) {
  const tex = canvasTex(512, 220, (g, W, H) => {
    g.fillStyle = '#0d5a2e'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#7dffa8'; g.lineWidth = 10; g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = '#c9ffd9'; g.font = '900 150px ITTInter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', W / 2, H / 2 + 8);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 220 / 512), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.7, transparent: false }));
  return m;
}

// ---------------------------------------------------------------- the yellow oxygen masks
// one mask: a yellow cup on a clear tube from a ceiling hatch, an elastic band. m.at(pivot, end, faceDir) places it (world or parent space)
let MASK_MATS = null;
export function oxyMask(r = 0.5) {
  if (!MASK_MATS) MASK_MATS = {
    cup: new THREE.MeshStandardMaterial({ color: '#ffd21f', roughness: 0.38, emissive: '#3a2a00', emissiveIntensity: 0.15 }),
    rim: new THREE.MeshStandardMaterial({ color: '#f2b900', roughness: 0.45 }),
    tube: new THREE.MeshStandardMaterial({ color: '#e8f2f4', roughness: 0.25, transparent: true, opacity: 0.75 }),
    band: new THREE.MeshStandardMaterial({ color: '#c9c3b6', roughness: 0.8 }),
    bag: new THREE.MeshStandardMaterial({ color: '#f6f2e0', roughness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  };
  const g = new THREE.Group();
  const cup = new THREE.Group(); g.add(cup);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.78, r * 0.75, 20, 1, false), MASK_MATS.cup); c.rotation.x = Math.PI / 2; cup.add(c);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, r * 0.07, 8, 24), MASK_MATS.rim); rim.position.z = r * 0.38; cup.add(rim);
  const bag = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 14, 10), MASK_MATS.bag); bag.scale.set(0.85, 1.3, 0.7); bag.position.set(0, -r * 0.95, -r * 0.2); cup.add(bag);
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, r * 0.03, 5, 28, Math.PI), MASK_MATS.band); band.position.z = r * 0.2; band.rotation.set(0, 0, Math.PI); cup.add(band);
  cup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.07, 1, 8, 1, true), MASK_MATS.tube); tube.castShadow = true; g.add(tube);
  g.cup = cup; g.band = band; g.tube = tube; g.r = r;
  const up = v3(0, 1, 0), q = new THREE.Quaternion(), mid = v3(), d = v3();
  // pivot: the hatch; end: the cup's centre; face: the way the open cup points (unit); tubeTo: where the tube meets the cup
  g.at = (pivot, end, face = v3(0, 0, 1)) => {
    cup.position.copy(end); cup.quaternion.setFromUnitVectors(v3(0, 0, 1), face.clone().normalize());
    const top = end.clone().addScaledVector(face, -r * 0.38);
    d.copy(pivot).sub(top); const L = Math.max(0.01, d.length());
    tube.position.copy(mid.copy(pivot).add(top).multiplyScalar(0.5)); tube.scale.set(1, L, 1); tube.quaternion.copy(q.setFromUnitVectors(up, d.normalize()));
  };
  return g;
}
// a dropping mask on a pendulum: age = t - drop time. Returns { end, face } in the pivot's frame (y down the cord)
export function maskSwing(age, len, seed = 1, o = {}) {
  if (age <= 0) return { drop: 0, end: v3(0, -0.35, 0), swing: 0 };
  const fall = Math.min(1, (0.5 * 30 * age * age) / len);                       // free fall, then the cord catches it
  const ta = Math.max(0, age - Math.sqrt(2 * len / 30));
  const bounce = ta > 0 ? 0.12 * len * Math.exp(-ta * 6) * Math.sin(ta * 22) : 0;
  const L = Math.max(0.35, len * fall - bounce);
  const amp = (o.amp ?? 0.32) * (0.7 + 0.6 * hash(seed)), w = 2.6 + 0.8 * hash(seed + 3), dmp = o.damp ?? 0.55;
  const ax = amp * Math.exp(-ta * dmp) * Math.sin(ta * w + hash(seed + 7) * 6) + (o.sway ?? 0);
  const az = amp * 0.6 * Math.exp(-ta * dmp) * Math.sin(ta * w * 1.13 + hash(seed + 11) * 6) + (o.swayZ ?? 0);
  return { drop: fall, end: v3(Math.sin(az) * L, -Math.cos(ax) * Math.cos(az) * L, Math.sin(ax) * L), swing: ax };
}

// ---------------------------------------------------------------- giant fruit slices
function fleshTex(kind) {
  return canvasTex(256, 256, (g, W, H) => {
    const cx = W / 2, cy = H / 2;
    if (kind === 'orange') {
      g.fillStyle = '#ff9a1f'; g.beginPath(); g.arc(cx, cy, 127, 0, 7); g.fill();
      g.fillStyle = '#fff1d6'; g.beginPath(); g.arc(cx, cy, 116, 0, 7); g.fill();
      for (let i = 0; i < 10; i++) { const a0 = i / 10 * Math.PI * 2 + 0.04, a1 = (i + 1) / 10 * Math.PI * 2 - 0.04; g.fillStyle = i % 2 ? '#ffb43a' : '#ffa82c'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 108, a0, a1); g.closePath(); g.fill(); }
      g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill();
    } else if (kind === 'apple') {
      g.fillStyle = '#fbf1cf'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e8d9a6'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 60, 80, 0, 0, 7); g.stroke();
      g.fillStyle = '#5a3418'; for (const [x, y] of [[cx - 14, cy - 10], [cx + 14, cy + 10]]) { g.beginPath(); g.ellipse(x, y, 7, 14, 0.4, 0, 7); g.fill(); }
    } else if (kind === 'melon') {
      g.fillStyle = '#ff4f5e'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1e1b18'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(40 + (i * 53) % 180, 40 + (i * 89) % 160, 5, 9, i, 0, 7); g.fill(); }
    } else {
      g.fillStyle = '#9a0f22'; g.beginPath(); g.arc(cx, cy, 127, 0, 7); g.fill();
      g.fillStyle = '#d8344a'; g.beginPath(); g.arc(cx, cy, 112, 0, 7); g.fill();
      g.fillStyle = '#efd6b8'; g.beginPath(); g.arc(cx, cy, 40, 0, 7); g.fill();
    }
  });
}
// a slice: 'orange' (a half), 'apple' (a quarter), 'cherry' (a half), 'melon' (a wedge); unit size, centred
export function fruitSlice(kind) {
  const g = new THREE.Group(), flesh = new THREE.MeshStandardMaterial({ map: fleshTex(kind), roughness: 0.55 });
  if (kind === 'orange' || kind === 'cherry') {
    const peel = std(kind === 'orange' ? '#ff8a12' : '#b0121f', { roughness: kind === 'orange' ? 0.7 : 0.25 });
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), peel); g.add(h);
    const f = new THREE.Mesh(new THREE.CircleGeometry(1, 28), flesh); f.rotation.x = Math.PI / 2; g.add(f);
    if (kind === 'cherry') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.4, 6), std('#4a6b22')); st.position.set(0.15, 1.5, 0); st.rotation.z = -0.35; g.add(st); }
  } else if (kind === 'apple') {
    const skin = std('#d8262b', { roughness: 0.35 });
    const q = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI / 2), skin); g.add(q);
    for (const a of [0, Math.PI / 2]) { const f = new THREE.Mesh(new THREE.CircleGeometry(1, 24, Math.PI / 2, Math.PI), flesh); f.rotation.y = a + (a ? 0 : Math.PI); f.rotation.y = a === 0 ? -Math.PI / 2 : 0; g.add(f); }
  } else {
    const rind = std('#3f8f3a', { roughness: 0.5 }), white = std('#e8f3d2');
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 24, 1, false, 0, Math.PI / 2.5), [rind, flesh, flesh]); g.add(w);
    const sideA = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), flesh); sideA.position.set(0, 0, 0.5); sideA.rotation.y = -Math.PI / 2; g.add(sideA);
    void white;
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.side = THREE.DoubleSide; } });
  return g;
}

// ---------------------------------------------------------------- the bus interior (avatar scale; the front toward -z)
export const CAB = { x0: -6.6, x1: 6.6, H: 7.6, sill: 2.5, winTop: 6.0, zF: -20, zR: 15, rows: [-9.0, -4.8, -0.6, 3.6, 7.8], benchZ: 11.7, pitch: 4.2,
  aisle: 1.8, seatW: 4.6, seatD: 1.7, backH: 2.5, seatTop: 0.7, seats: { LW: -5.2, LA: -2.95, RA: 2.95, RW: 5.2 }, driver: v3(-3.9, 0, -14.6), wheel: v3(-3.9, 2.55, -17.3), wheelTilt: -1.22, dBack: 0.5 };   // dBack: the driver's seat sits this far behind driver.z (room for a big villager)
export function busInterior() {
  const g = new THREE.Group(); g.name = 'cabin';
  const b = new Batch();
  const wall = paint('#eee6d0', { roughness: 0.75 }), lower = paint('#cfc5a8', { roughness: 0.7 }), ceil = paint('#f6f2e6', { roughness: 0.8 }),
    rib = paint('#e3dcc8', { roughness: 0.6 }), floor = surf('rubber', '#4b4f56', { roughness: 0.9 }), frame = paint('#b9bcc2', { metalness: 0.6, roughness: 0.35 }),
    seat = paint('#3d7c56', { roughness: 0.42 }), seatDark = paint('#2c5c40', { roughness: 0.5 }), steel = paint('#c8cbd0', { metalness: 0.75, roughness: 0.3 }),
    black = paint('#22252b', { roughness: 0.5 }), dash = paint('#2d3036', { roughness: 0.6 }), yellow = paint('#f3b81f', { roughness: 0.5 });
  const { x0, x1, H, sill, winTop, zF, zR } = CAB, L = zR - zF, zc = (zF + zR) / 2;
  b.box(floor, x1 - x0 + 0.6, 0.4, L, 0, -0.2, zc, { r: 0.05 });
  b.box(paint('#2f3238', { roughness: 0.85 }), 3.2, 0.06, L - 8, 0, 0.03, zc + 2, { r: 0.02 });   // the aisle runner
  // the side walls with a window per row: lower wall, the strip between the windows, the top band
  for (const s of [-1, 1]) {
    const x = s * (x1 + 0.2);
    b.box(lower, 0.4, sill, L, x, sill / 2, zc, { r: 0.05 });
    b.box(wall, 0.4, H - winTop, L, x, (winTop + H) / 2, zc, { r: 0.05 });
    // window posts: windows 4.2 long every 5.3, aligned with the rows
    const posts = []; for (let z = zF + 1.2; z < zR; z += CAB.pitch) posts.push(z);
    for (const z of posts) b.box(wall, 0.4, winTop - sill, 1.1, x, (sill + winTop) / 2, z, { r: 0.05 });
    for (let z = zF + 1.2; z < zR - 2; z += CAB.pitch) {
      b.box(frame, 0.16, 0.14, 3.1, x - s * 0.18, (sill + winTop) / 2 + 0.1, z + CAB.pitch / 2, { r: 0.03 });   // the sliding sash's middle rail
      b.box(frame, 0.2, 0.16, 3.2, x - s * 0.2, sill + 0.08, z + CAB.pitch / 2, { r: 0.04 });
      b.box(frame, 0.2, 0.16, 3.2, x - s * 0.2, winTop - 0.08, z + CAB.pitch / 2, { r: 0.04 });
    }
    b.box(rib, 0.5, 0.35, L, s * (x1 - 0.05), sill + 0.15, zc, { r: 0.1 });   // the sill ledge
  }
  // the ceiling: a shallow barrel of panels with ribs
  b.box(ceil, x1 - x0 + 0.8, 0.4, L + 0.6, 0, H + 0.2, zc, { r: 0.05 });
  for (const s of [-1, 1]) b.box(ceil, 1.6, 0.3, L, s * (x1 - 0.6), H - 0.35, zc, { r: 0.1, rz: s * 0.6 });   // the coves
  for (let z = zF + 1.2; z < zR; z += CAB.pitch) b.box(rib, x1 - x0 - 1.0, 0.16, 0.45, 0, H - 0.08, z, { r: 0.05 });
  // two strip lights down the ceiling
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#fff3da', emissiveIntensity: 1.1, roughness: 0.4 });
  for (const s of [-1, 1]) b.box(lampM, 0.6, 0.12, L - 8, s * 2.4, H - 0.12, zc + 2, { r: 0.05 });
  // the rear wall with the emergency door and its window
  b.box(wall, x1 - x0 + 0.8, H, 0.4, 0, H / 2, zR + 0.2, { r: 0.05 });
  // the front: the dash, the windscreen opening (posts, a top band), the stairwell and door on the right
  b.box(wall, x1 - x0 + 0.8, 2.9, 0.5, 0, 1.45, zF - 0.25, { r: 0.05 });
  b.box(wall, x1 - x0 + 0.8, H - 6.7, 0.5, 0, (6.7 + H) / 2, zF - 0.25, { r: 0.05 });
  for (const x of [x0 + 0.2, 0, x1 - 0.2]) b.box(black, 0.4, 3.9, 0.4, x, 4.8, zF - 0.2, { r: 0.08 });
  b.box(dash, 8.6, 1.1, 2.0, -2.0, 2.35, zF + 1.0, { r: 0.35 });
  b.box(black, 2.4, 0.7, 0.5, -3.9, 3.0, zF + 1.3, { r: 0.12, rx: -0.4 });   // the gauge hood
  b.box(paint('#ff5a3a', { emissive: '#ff3a18', emissiveIntensity: 0.6 }), 0.2, 0.2, 0.08, -3.2, 3.05, zF + 1.6, { r: 0.05 });
  b.box(lower, 4.2, 1.2, 5.2, 4.4, 0.0, zF + 3.6, { r: 0.1 });   // the stair box
  b.box(yellow, 4.2, 0.1, 0.22, 4.4, 0.62, zF + 6.2, { r: 0.03 });
  // the entrance door (folding, glazed) on the right front
  for (const dz of [0, 1.7]) b.box(frame, 0.22, 6.4, 1.6, x1 + 0.15, 3.4, zF + 2.2 + dz, { r: 0.08 });
  // grab poles
  b.cyl(steel, 0.12, 0.12, H - 0.2, x1 - 1.0, (H - 0.2) / 2, zF + 6.6, { seg: 10 });
  // the guard barrier behind the driver
  b.box(steel, 4.0, 0.14, 0.14, -4.3, 2.6, CAB.driver.z + 2.2, { r: 0.06 });
  b.box(lower, 4.0, 2.4, 0.25, -4.3, 1.2, CAB.driver.z + 2.2, { r: 0.06 });
  // the bench seats: cushion, a tall padded back with a steel top rail, both sides of every row; the full back bench
  const bench = (x, z, w) => {
    const y = CAB.seatTop;
    b.box(seat, w, 0.45, CAB.seatD, x, y - 0.22, z, { r: 0.2 });
    b.box(seatDark, w - 0.1, Math.max(0.1, y - 0.45), 0.25, x, (y - 0.45) / 2, z - 0.3, { r: 0.04 });
    b.box(seat, w, CAB.backH, 0.55, x, y + CAB.backH / 2 - 0.2, z + CAB.seatD / 2 + 0.15, { r: 0.22 });
    b.box(steel, w - 0.3, 0.14, 0.14, x, y + CAB.backH - 0.18, z + CAB.seatD / 2 + 0.15, { r: 0.06 });
    if (z === CAB.rows[0] && x > 0) b.box(seat, w, 1.9, 0.5, x, 0.95, z - CAB.seatD / 2 - 1.5, { r: 0.2 });   // a padded barrier in front of row 0
  };
  CAB.rows.forEach((z) => { for (const s of [-1, 1]) { const w = CAB.seatW, x = s * (CAB.aisle + w / 2); bench(x, z, w); } });
  // the back bench across the width
  { const y = CAB.seatTop, z = CAB.benchZ; b.box(seat, x1 - x0 - 0.4, 0.45, CAB.seatD, 0, y - 0.22, z, { r: 0.2 }); b.box(seatDark, x1 - x0 - 0.6, Math.max(0.1, y - 0.45), 0.25, 0, (y - 0.45) / 2, z - 0.3, { r: 0.04 }); b.box(seat, x1 - x0 - 0.4, CAB.backH + 0.5, 0.55, 0, y + CAB.backH / 2, z + CAB.seatD / 2 + 0.2, { r: 0.22 }); }
  // the driver's seat (a bucket on a pedestal) and the big flat wheel
  { const d = CAB.driver.clone().add(new THREE.Vector3(0, 0, CAB.dBack)), y = CAB.seatTop + 0.2; b.box(black, 2.2, 0.5, 1.8, d.x, y - 0.25, d.z, { r: 0.2 }); b.box(black, 2.2, 2.9, 0.5, d.x, y + 1.3, d.z + 1.05, { r: 0.22, rx: 0.12 }); b.cyl(steel, 0.25, 0.3, Math.max(0.1, y - 0.5), d.x, Math.max(0.1, y - 0.5) / 2, d.z, { seg: 10 }); }
  const out = b.done(g);
  void out;
  // the wheel: a separate mesh so it can turn (axis toward the driver, tilted)
  const wh = new THREE.Group(); wh.position.copy(CAB.wheel); wh.rotation.x = CAB.wheelTilt; g.add(wh);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.11, 10, 36), paint('#1d1f24', { roughness: 0.45 })); wh.add(rim);
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.08), paint('#2a2d33')); sp.rotation.z = -i * 2.094; sp.position.set(Math.sin(i * 2.094) * 0.5, Math.cos(i * 2.094) * 0.5, 0); wh.add(sp); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 18), paint('#2a2d33')); hub.rotation.x = Math.PI / 2; wh.add(hub);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.0, 10), paint('#2a2d33')); col.position.set(0, 0, -1.0); col.rotation.x = Math.PI / 2; wh.add(col);
  g.wheel = wh;
  // the ceiling hatches: one above each seat, a flap that hangs open
  g.hatches = [];
  const flapM = paint('#ece6d4', { roughness: 0.7 }), holeM = paint('#3a3a36', { roughness: 0.9 });
  g.addHatch = (p) => {
    const h = new THREE.Group(); h.position.copy(p); g.add(h);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 1.0), holeM); h.add(hole);
    const flap = new THREE.Group(); flap.position.set(0, 0, -0.5); h.add(flap);
    const fm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.0), flapM); fm.position.z = 0.5; flap.add(fm);
    h.flap = flap; g.hatches.push(h); return h;
  };
  // interior light: two warm fills (no shadows) and a cool bounce from the windows
  g.fills = []; for (const z of [-12, -3, 6]) { const l = new THREE.PointLight('#fff1dc', 14, 22, 1.6); l.position.set(0, H - 1.2, z); g.add(l); g.fills.push(l); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------------------------------------------------------------- the sky: Ponlai plates on a dome (after nightglass.js seaSky), with soft top
// edges and a graded zenith above them, so looking up past the plates shows sky, not a seam
const MAXP = 6;
export function skyDome(scene, plates, o = {}) {
  const basis = (p) => {
    const y = THREE.MathUtils.degToRad(p.yaw || 0), e = THREE.MathUtils.degToRad(p.pitch || 0);
    const f = new THREE.Vector3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
    const r = new THREE.Vector3(Math.cos(y), 0, Math.sin(y)), u = new THREE.Vector3().crossVectors(r, f);
    return new THREE.Matrix3().set(r.x, r.y, r.z, u.x, u.y, u.z, f.x, f.y, f.z);
  };
  const tans = (p) => { const ty = Math.tan(THREE.MathUtils.degToRad(p.fov) / 2); return new THREE.Vector2(ty * p.aspect, ty); };
  const U = { n: { value: plates.length }, tex: { value: plates.map((p) => p.tex) }, M: { value: plates.map(basis) }, tn: { value: plates.map(tans) }, gain: { value: o.gain ?? 1 },
    hor: { value: new THREE.Color(o.hor || '#9fc2e6') }, zen: { value: new THREE.Color(o.zen || '#3f78c8') }, sea: { value: new THREE.Color(o.sea || '#2f6496') }, tint: { value: new THREE.Color('#ffffff') } };
  while (U.tex.value.length < MAXP) { U.tex.value.push(plates[0].tex); U.M.value.push(new THREE.Matrix3()); U.tn.value.push(new THREE.Vector2(1, 1)); }
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform int n; uniform sampler2D tex[${MAXP}]; uniform mat3 M[${MAXP}]; uniform vec2 tn[${MAXP}]; uniform float gain; uniform vec3 hor, zen, sea, tint;
      vec4 plate(sampler2D t, mat3 m, vec2 tg, vec3 dir){
        vec3 q = m * dir; if (q.z <= 0.001) return vec4(0.0);
        vec2 uv = vec2(q.x / q.z / tg.x, q.y / q.z / tg.y) * 0.5 + 0.5;
        vec2 e = min(uv, 1.0 - uv); float w = smoothstep(0.0, 0.12, e.x) * smoothstep(0.0, 0.05, uv.y) * smoothstep(0.0, 0.3, 1.0 - uv.y);
        if (w <= 0.0) return vec4(0.0);
        return vec4(texture2D(t, clamp(uv, 0.001, 0.999)).rgb, 1.0) * w; }
      void main(){
        vec3 dir = normalize(d); vec4 a = vec4(0.0);
        ${Array.from({ length: MAXP }, (_, i) => `if (n > ${i}) a += plate(tex[${i}], M[${i}], tn[${i}], dir);`).join(' ')}
        vec3 far = dir.y < 0.0 ? sea : mix(hor, zen, smoothstep(0.25, 0.95, dir.y));
        vec3 c = a.a > 0.0 ? mix(far, a.rgb / a.a, min(a.a, 1.0)) : far;
        gl_FragColor = vec4(c * gain * tint, 1.0); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m);
  mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.userData.noAO = true; mesh.castShadow = false; scene.add(mesh);
  mesh.U = U; return mesh;
}

// ---------------------------------------------------------------- the sea: waves, sky reflection, sun glint, foam round the island and its wake
export function sea(scene) {
  const u = { uT: { value: 0 }, uSun: { value: v3(0, 1, 0) }, uSunC: { value: new THREE.Color('#fff4e0') }, uTop: { value: new THREE.Color('#4f8fd8') },
    uHor: { value: new THREE.Color('#a6c4e2') }, uDeep: { value: new THREE.Color('#0b4f8a') }, uMid: { value: new THREE.Color('#137eb0') }, uShal: { value: new THREE.Color('#38c7c0') },
    uFogC: { value: new THREE.Color('#5f88b8') }, uFog: { value: new THREE.Vector2(1400, 6600) }, uIsl: { value: v3(0, 0, -1e5) }, uIslR: { value: 200 },
    uVel: { value: new THREE.Vector2(1, 0) }, uWake: { value: 0 }, uRing: { value: -1 }, uRingC: { value: v3(0, 0, 0) } };
  const g = new THREE.PlaneGeometry(14000, 14000, 2, 2); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; varying vec3 vP;
      uniform float uT, uIslR, uWake, uRing; uniform vec3 uSun, uSunC, uTop, uHor, uDeep, uMid, uShal, uFogC, uIsl, uRingC; uniform vec2 uFog, uVel;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float hgt(vec2 p){ float t = uT; return vn(p * 0.035 + vec2(t * 0.16, t * 0.07)) + vn(p * 0.09 - vec2(t * 0.22, -t * 0.15)) * 0.5 + vn(p * 0.24 + vec2(-t * 0.4, t * 0.33)) * 0.25 + vn(p * 0.7 + vec2(t * 0.8, t * 0.6)) * 0.1; }
      void main(){
        vec2 p = vP.xz; float dist = length(cameraPosition - vP), e = 0.6 + dist * 0.004;
        float h0 = hgt(p), hx = hgt(p + vec2(e, 0.0)), hz = hgt(p + vec2(0.0, e));
        float amp = 1.6 * mix(1.0, 0.2, smoothstep(300.0, 2600.0, dist));
        vec3 n = normalize(vec3((h0 - hx) / e * amp, 1.0, (h0 - hz) / e * amp));
        vec3 V = normalize(cameraPosition - vP);
        // the island: a ring of shallows and foam round its (noisy) shore; the wake trails behind it along -uVel
        vec2 d = p - uIsl.xz; float r = length(d); float ang = atan(d.y, d.x);
        float shore = uIslR * (1.0 + 0.09 * sin(3.0 * ang + 1.7) + 0.05 * sin(5.0 * ang + 0.4));
        float near = r / shore;
        float sh = smoothstep(1.55, 1.0, near);
        vec3 body = mix(uDeep, uMid, smoothstep(0.0, 0.45, sh)); body = mix(body, uShal, smoothstep(0.5, 1.0, sh));
        float ca = vn(p * 0.12 + uT * 0.3) * vn(p * 0.17 - uT * 0.25); body += uShal * smoothstep(0.26, 0.5, ca) * 0.4 * sh;
        float fres = pow(1.0 - max(dot(n, V), 0.0), 4.0);
        vec3 Rf = reflect(-V, n); vec3 skyc = mix(uHor, uTop, pow(clamp(Rf.y, 0.0, 1.0), 0.55));
        vec3 c = mix(body, skyc, 0.08 + 0.5 * fres);
        float sd = max(dot(Rf, normalize(uSun)), 0.0);
        c += uSunC * (pow(sd, 700.0) * 5.0 + pow(sd, 70.0) * 0.35) * (0.4 + 0.6 * step(0.5, vn(p * 0.9 + uT * 1.1)));
        float lap = sin(uT * 1.3 + near * 22.0 + vn(p * 0.05) * 8.0);
        float foam = smoothstep(0.96, 1.0, near) * (1.0 - smoothstep(1.06, 1.16 + 0.05 * lap, near));
        // wake: behind the island (along -vel), a widening V of foam and a churned stripe
        vec2 vd = normalize(uVel); float along = -dot(d, vd), side = abs(d.x * vd.y - d.y * vd.x);
        float wk = uWake * smoothstep(0.0, shore * 0.6, along) * exp(-along / (shore * 7.0));
        float vline = exp(-pow((side - shore * 0.85 - along * 0.32) / (6.0 + along * 0.05), 2.0));
        float churn = exp(-pow(side / (shore * 0.75), 2.0)) * 0.55;
        foam = max(foam, wk * max(vline, churn) * smoothstep(0.35, 0.7, vn(p * 0.32 + uT * 0.6) + vn(p * 1.1 - uT) * 0.4));
        // the bow wave in front of it
        float bow = uWake * smoothstep(0.0, -shore * 0.2, along) * exp(-pow((near - 1.12) / 0.06, 2.0)) * smoothstep(0.2, 0.9, dot(normalize(d), vd));
        foam = max(foam, bow * smoothstep(0.3, 0.7, vn(p * 0.5 + uT)));
        c = mix(c, vec3(0.97, 0.99, 1.0), clamp(foam, 0.0, 1.0) * 0.92);
        if (uRing >= 0.0) { float rr = length(p - uRingC.xz); float band = exp(-pow((rr - uRing) / (6.0 + uRing * 0.06), 2.0)); c = mix(c, vec3(1.0), band * 0.8 * exp(-uRing * 0.004)); }
        float fk = smoothstep(uFog.x, uFog.y, dist); c = mix(c, uFogC, fk);
        gl_FragColor = vec4(c, 1.0 - smoothstep(uFog.y * 0.55, uFog.y, dist));
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = -2.0; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noAO = true; scene.add(mesh);
  mesh.u = u;
  mesh.update = (t, cam) => { u.uT.value = t; mesh.position.set(Math.round(cam.x / 50) * 50, -2.0, Math.round(cam.z / 50) * 50); };
  return mesh;
}

// ---------------------------------------------------------------- the street (along z; the bus drives toward -z; the coast at z -760)
async function loadKit() {
  const ldr = new GLTFLoader(), K = new Map();
  await Promise.all(KITS.map(async (k) => { const g = await ldr.loadAsync(KIT + k + '.glb'); shadowAll(g.scene); K.set(k, g.scene); }));
  return (k, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent } = {}) => { const m = K.get(k).clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.y = ry; if (parent) parent.add(m); return m; };
}
function street(kit) {
  const g = new THREE.Group(); g.name = 'street';
  const lawnTex = canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#74ad5e'; x.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const px = (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1 * W, py = (Math.sin(i * 47.3) * 23421.6 % 1 + 1) % 1 * H; x.fillStyle = i % 3 ? 'rgba(170,215,110,0.22)' : 'rgba(40,95,40,0.2)'; x.fillRect(px, py, 3, 9); } });
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping; lawnTex.repeat.set(70, 70);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1100), new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -260); ground.receiveShadow = true; g.add(ground);
  const b = new Batch();
  b.box(surf('asphalt', '#55585e', { roughness: 0.9 }), 30, 0.2, 1100, 0, 0.02, -260, { r: 0.02 });
  for (let z = 280; z > -800; z -= 14) b.box(paint('#f2d24a', { roughness: 0.6 }), 0.6, 0.04, 6, 0, 0.14, z, { r: 0.01 });
  for (const s of [-1, 1]) { b.box(paint('#cfcac0', { roughness: 0.85 }), 8, 0.6, 1100, s * 19, 0.3, -260, { r: 0.08 }); b.box(paint('#b8b2a6'), 0.6, 0.65, 1100, s * 15.2, 0.3, -260, { r: 0.1 }); }
  // the beach and the coast at the end of the road
  b.box(paint('#ead7a5', { roughness: 0.95 }), 1600, 0.5, 60, 0, -0.1, -840, { r: 0.1 });
  b.done(g);
  g.trees = [];
  const houses = ['two-storey-family-house', 'porch-front-cottage'];
  let i = 0;
  for (let z = 120; z > -760; z -= 52, i++) for (const s of [-1, 1]) {
    const k = houses[(i + (s > 0 ? 1 : 0)) % 2];
    const h = kit(k, { x: s * (48 + (i % 3) * 3), z: z - (s > 0 ? 18 : 0), ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, s: 1.05, parent: g });
    h.userData.house = true;
    if ((i + (s > 0 ? 1 : 0)) % 3 === 0) kit('family-crossover-suv', { x: s * 27, z: z - 12, ry: 0, parent: g });
    kit('curbside-mailbox', { x: s * 24.5, z: z - 4, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, parent: g });
    kit('trimmed-foundation-shrub', { x: s * 32, z: z + 8, parent: g });
    const tr = kit(i % 2 ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', { x: s * (30 + (i * 7) % 6), z: z - 30, s: 1 + 0.15 * ((i * 3) % 3), ry: i * 1.7, parent: g });
    g.trees.push(tr);
    if (i % 2 === 0) kit('cobra-head-street-light', { x: s * 17, z: z - 8, ry: s > 0 ? Math.PI : 0, parent: g });
  }
  // more trees behind the houses (the skyline the bus climbs past)
  for (let k = 0; k < 40; k++) { const s = k % 2 ? 1 : -1, z = 140 - k * 23, x = s * (90 + (k * 37) % 70); g.trees.push(kit(k % 3 ? 'broad-canopy-shade-tree' : 'ornamental-front-yard-tree', { x, z, s: 1.3 + (k % 4) * 0.15, ry: k, parent: g })); }
  g.trees.forEach((t) => { t.userData.base = t.position.clone(); });
  return g;
}

// ---------------------------------------------------------------- the island school
export const CAFE = { c: v3(44, 0, -18), w: 58, d: 40, h: 14, floor: 9.4 };   // island-local: centre, width (x), depth (z), wall height, floor top
export const MAIN = v3(-52, 0, -34);                                          // the main school (Polyfork public school, 68 x 41 x 45)
function cafeBlock() {
  const g = new THREE.Group(); g.name = 'cafe';
  const { w, d, h } = CAFE, b = new Batch(), x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  const brick = surf('brick', '#c98262', { roughness: 0.9 }), trim = paint('#efe9db', { roughness: 0.7 }), frameM = paint('#e8e6e0', { roughness: 0.5 }),
    roofM = surf('concrete', '#9da3a8', { roughness: 0.9 }), inner = paint('#f1ead8', { roughness: 0.8 }), dado = paint('#5c8fc2', { roughness: 0.6 }),
    floorM = surf('tile', '#d9d4c6', { roughness: 0.55 }), ceilM = paint('#f4f2ec', { roughness: 0.85 });
  const T = 0.8;
  // walls with window bands: long walls (front z1, back z0) have 6 windows, the sides 4; window sill 3.6, top 10.4
  const wallWithWindows = (len, n, place, door = null) => {
    const sill = 3.6, top = 10.4, ww = len / n * 0.62;
    b.box(brick, len, sill, T, 0, sill / 2, 0, { r: 0.05 }); b.box(brick, len, h - top, T, 0, (top + h) / 2, 0, { r: 0.05 });
    for (let i = 0; i <= n; i++) { const x = -len / 2 + i * len / n; const piers = i === 0 || i === n ? len / n * 0.19 : len / n * 0.38; b.box(brick, piers, top - sill, T, Math.max(-len / 2 + piers / 2, Math.min(len / 2 - piers / 2, x)), (sill + top) / 2, 0, { r: 0.05 }); }
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * len / n; b.box(frameM, ww + 0.3, 0.35, T + 0.3, x, sill, 0, { r: 0.05 }); b.box(frameM, 0.25, top - sill, T * 0.5, x, (sill + top) / 2, 0, { r: 0.03 }); b.box(frameM, ww, 0.2, T * 0.5, x, 7.2, 0, { r: 0.03 }); }
    const parts = b.done(); place(parts); return parts;
  };
  const front = wallWithWindows(w, 6, (p) => { p.position.set(0, 0, z1); g.add(p); });
  const back = wallWithWindows(w, 6, (p) => { p.position.set(0, 0, z0); g.add(p); });
  const left = wallWithWindows(d, 4, (p) => { p.position.set(x0, 0, 0); p.rotation.y = Math.PI / 2; g.add(p); });
  const right = wallWithWindows(d, 4, (p) => { p.position.set(x1, 0, 0); p.rotation.y = Math.PI / 2; g.add(p); });
  void front; void back; void left; void right;
  // floor, ceiling, roof slab, parapet, trims
  b.box(floorM, w - 0.4, 0.3, d - 0.4, 0, 0.15, 0, { r: 0.02 });
  b.box(ceilM, w, 0.35, d, 0, h - 0.6, 0, { r: 0.02 });
  b.box(roofM, w + 1.2, 0.6, d + 1.2, 0, h + 0.1, 0, { r: 0.05 });
  for (const [cx, cz, lw, ld] of [[0, z1 + 0.2, w + 1.6, 1.0], [0, z0 - 0.2, w + 1.6, 1.0], [x0 - 0.2, 0, 1.0, d + 1.6], [x1 + 0.2, 0, 1.0, d + 1.6]]) {
    b.box(trim, lw, 1.5, ld, cx, h + 1.1, cz, { r: 0.1 }); b.box(brick, lw * 0.999, 0.9, ld, cx, h + 0.2, cz, { r: 0.05 });
  }
  // inside: a blue dado round the walls
  for (const [cx, cz, lw, ld] of [[0, z1 - 0.45, w - 1, 0.1], [0, z0 + 0.45, w - 1, 0.1], [x0 + 0.45, 0, 0.1, d - 1], [x1 - 0.45, 0, 0.1, d - 1]]) b.box(dado, lw, 3.0, ld, cx, 1.6, cz, { r: 0.02 });
  b.done(g);
  // the roof: a painted landing circle (a yellow ring and a big school bus "B") on the concrete
  const padTex = canvasTex(512, 512, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.strokeStyle = '#ffd22e'; x.lineWidth = 26; x.beginPath(); x.arc(W / 2, H / 2, 220, 0, 7); x.stroke();
    x.lineWidth = 8; x.setLineDash([30, 22]); x.beginPath(); x.arc(W / 2, H / 2, 178, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#ffd22e'; x.font = '900 300px ITTInter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('B', W / 2, H / 2 + 14);
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshStandardMaterial({ map: padTex, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, h + 0.42, 0); pad.receiveShadow = true; g.add(pad);
  // the landing lights round the parapet (each bulb its own material so they can chase)
  g.lights = [];
  const per = [], n = 34; for (let i = 0; i < n; i++) { const u = i / n * 2 * (w + d); let x, z; if (u < w) { x = x0 + u; z = z1 + 0.2; } else if (u < w + d) { x = x1 + 0.2; z = z1 - (u - w); } else if (u < 2 * w + d) { x = x1 - (u - w - d); z = z0 - 0.2; } else { x = x0 - 0.2; z = z0 + (u - 2 * w - d); } per.push([x, z]); }
  for (const [x, z] of per) {
    const m = new THREE.MeshStandardMaterial({ color: '#fff4c4', emissive: '#ffd36a', emissiveIntensity: 1.5, roughness: 0.3 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), m); bulb.position.set(x, h + 2.15, z); bulb.userData.noAO = true; g.add(bulb);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.4, 10), paint('#3a3d42')); base.position.set(x, h + 1.9, z); g.add(base);
    g.lights.push(m);
  }
  g.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  // a soft interior fill so the room reads through the windows (no shadows)
  g.fill = []; for (const x of [-14, 14]) { const l = new THREE.PointLight('#fff2dc', 0, 70, 1.4); l.position.set(x, h - 2.5, 0); g.add(l); g.fill.push(l); }
  return g;
}

export async function popSets(scene) {
  await loadPF(PFS);
  const kit = await loadKit();
  const N = { kit, CAB, CAFE, MAIN };
  // the street
  N.street = street(kit); scene.add(N.street);
  // the exterior bus: Polyfork's yellow school bus, wheels on pivots so they can fold up
  N.busX = new THREE.Group(); N.busX.name = 'busX'; scene.add(N.busX);
  { const m = pf('yellow-school-bus-0fd3b6', { s: 1.25, parent: N.busX }); N.busXm = m; N.wheels = [];
    ['wheel-fl', 'wheel-fr', 'wheel-rl', 'wheel-rr'].forEach((nm) => { const w = m.getObjectByName(nm); if (!w) return; const mesh = w.children[0]; mesh.geometry.computeBoundingBox(); const c = mesh.geometry.boundingBox.getCenter(v3());
      const piv = new THREE.Group(); piv.position.copy(c); w.add(piv); w.remove(mesh); piv.add(mesh); mesh.position.copy(c).negate(); piv.userData.c = c.clone(); piv.userData.side = Math.sign(c.x) || 1; N.wheels.push(piv); });
    shadowAll(m);
    { const bb = new THREE.Box3().setFromObject(m); m.position.y -= bb.min.y; const fl = m.getObjectByName('wheel-fl'); N.busFront = fl ? Math.sign(fl.getWorldPosition(v3()).z + N.wheels[0].userData.c.z * 4.25) : 0;
    console.warn('wheel-fl', JSON.stringify(fl.getWorldPosition(v3()).toArray().map((x) => +x.toFixed(2))), JSON.stringify(N.wheels[0].userData.c.toArray().map((x) => +x.toFixed(2)))); if (N.busFront > 0) m.rotation.y = Math.PI;
      console.warn('bus box', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(1))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(1))), 'front', N.busFront); }
    N.busX.fold = (k) => N.wheels.forEach((p) => { const c = p.userData.c; p.position.set(c.x - p.userData.side * 0.15 * k, c.y + 0.42 * k, c.z); p.rotation.z = p.userData.side * k * Math.PI / 2; p.scale.setScalar(1 - 0.25 * k); });
    // the bus's own "cockpit" lights (a faint warm glow in the windows is enough: they are opaque)
  }
  // the cabin (interior), the seat top measured by the episode (CAB.seatTop) before busInterior() is called: see makeCabin
  N.makeCabin = () => { N.cabin = busInterior(); scene.add(N.cabin); return N.cabin; };
  // the island with the school (island-local; the group sails)
  const isl = new THREE.Group(); isl.name = 'island'; scene.add(isl); N.island = isl;
  const I = makeIsland({ seed: 7, R: 235, top: 6, peak: 0, segs: 120, rings: 30 }); isl.add(I.group); N.isl = I;
  const yard = new Batch();
  yard.box(surf('asphalt', '#8d9196', { roughness: 0.92 }), 210, 3, 120, -6, CAFE.floor - 1.5, -26, { r: 0.4 });
  yard.box(paint('#d9d2c2', { roughness: 0.9 }), 212, 0.3, 122, -6, CAFE.floor - 2.9, -26, { r: 0.1 });
  for (let i = 0; i < 9; i++) yard.box(paint('#f2f2ee', { roughness: 0.7 }), 0.6, 0.05, 10, -40 + i * 9, CAFE.floor + 0.03, 22, { r: 0.01 });
  yard.done(isl);
  N.main = pf('public-school-19ade5', { x: MAIN.x, y: CAFE.floor, z: MAIN.z, parent: isl }); shadowAll(N.main);
  N.mainTop = CAFE.floor + 13.2 * S;
  N.cafe = cafeBlock(); N.cafe.position.set(CAFE.c.x, CAFE.floor, CAFE.c.z); isl.add(N.cafe);
  N.roofY = CAFE.floor + CAFE.h + 0.4;
  // the ship's wheel on the main school's roof (front edge), the flag
  N.helm = pf('ship-s-wheel-7e7426', { x: MAIN.x + 10, y: N.mainTop, z: MAIN.z + 15, s: 1.5, parent: isl }); shadowAll(N.helm);
  N.helmWheel = N.helm.getObjectByName('wheel');
  // palms, rocks, a dock
  N.palms = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2, r = 150 + (k * 37) % 40; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 40 && Math.abs(x) < 80) continue; const y = I.heightAt(x, z); if (y < 2.4) continue; N.palms.push(pf('palm-tree-a307da', { x, y: y - 0.3, z, s: 1.6 + (k % 3) * 0.3, ry: k * 2.1, parent: isl })); }
  // the ladder against the cafeteria's front wall, right end
  N.ladderP = v3(CAFE.c.x + CAFE.w / 2 - 6, CAFE.floor, CAFE.c.z + CAFE.d / 2 + 2.6);
  N.ladder = pf('rustic-wooden-ladder-a40b5f', { x: N.ladderP.x, y: CAFE.floor, z: N.ladderP.z, rx: -0.17, s: 1.62, parent: isl }); shadowAll(N.ladder);
  // the cafeteria door (front wall, left of centre)
  N.doorP = v3(CAFE.c.x - 12, CAFE.floor, CAFE.c.z + CAFE.d / 2);
  N.door = pf('school-door-set-2523aa', { x: N.doorP.x, y: CAFE.floor, z: N.doorP.z + 0.1, s: 1.6, parent: isl }); shadowAll(N.door);
  // the cafeteria inside: three tables end to end down the room (along z), pupil chairs both sides, the servery, lights, clock
  const C = CAFE, inside = new THREE.Group(); inside.position.set(C.c.x, C.floor, C.c.z); isl.add(inside); N.cafeIn = inside;
  N.cafeRows = [-9, -2, 5, 12]; N.cafeSeats = { LW: -5.6, LA: -2.6, RA: 2.6, RW: 5.6, XL: -20, XR: 20 };
  N.tableS = 0.86; N.tableTop = 0.72 * S * N.tableS;
  N.tables = []; N.chairs = []; N.trayAt = [];
  N.cafeRows.forEach((rz, i) => {
    for (const x of [-4.4, 4.4, -20, 20]) { if (Math.abs(x) > 10 && i === 3) continue; N.tables.push(pf('folding-dining-table-7b68ce', { x, z: rz - 2.6, s: N.tableS, parent: inside }));
      const bb = new Batch(); bb.box(paint('#3d7c56', { roughness: 0.45 }), 7.0, 0.3, 1.5, x, CAB.seatTop - 0.15, rz + 0.5, { r: 0.12 }); for (const lx of [-3, 3]) bb.box(paint('#8d9399', { metalness: 0.6, roughness: 0.4 }), 0.18, CAB.seatTop - 0.3, 0.9, x + lx, (CAB.seatTop - 0.3) / 2, rz + 0.5, { r: 0.04 }); bb.done(inside); }
    for (const x of [-5.6, -2.6, 2.6, 5.6, -21.5, -18.5, 18.5, 21.5]) { if (Math.abs(x) > 10 && i === 3) continue; N.trayAt.push([x, rz - 2.0]); }
  });
  N.chairSeat = 0.43 * S * 1.45;
  pf('servery-counter-3afbb9', { x: -C.w / 2 + 3.2, z: -6, ry: Math.PI / 2, s: 1.4, parent: inside }); pf('servery-counter-3afbb9', { x: -C.w / 2 + 3.2, z: 4, ry: Math.PI / 2, s: 1.4, parent: inside });
  for (const z of [-13, 3]) for (const x of [-14, 14]) pf('pendant-strip-light-a7006f', { x, y: C.h - 0.6 - 2.4 * 1.4, z, s: 1.4, parent: inside });
  pf('wall-clock-0c555c', { x: 0, y: 0, z: -C.d / 2 + 0.6, s: 1.8, parent: inside });
  pf('wall-display-board-626293', { x: -12, y: 0, z: -C.d / 2 + 0.55, s: 1.6, parent: inside }); pf('wall-display-board-626293', { x: 12, y: 0, z: -C.d / 2 + 0.55, s: 1.6, parent: inside });
  pf('exit-sign-aa48ad', { x: -12, y: 2.4, z: C.d / 2 - 0.55, ry: Math.PI, s: 1.8, parent: inside });
  for (let i = 0; i < 5; i++) pf('locker-bank-1784b8', { x: C.w / 2 - 0.9, z: -12 + i * 3.4, ry: -Math.PI / 2, s: 1.0, parent: inside });
  shadowAll(inside);
  // the trays on the tables (they leap at touchdown): a plain tray with a burger or a hot dog
  N.trays = [];
  const trayM = paint('#e5743c', { roughness: 0.5 });
  N.trayAt.forEach(([tx, tz], i) => { const tr = new THREE.Group(); const t0 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.3), trayM); t0.castShadow = true; tr.add(t0);
    const food = pf(i % 3 ? 'hamburger-060fd6' : 'hotdog-4e86d3', { x: -0.25, y: 0.05, z: 0, s: 2.4, parent: tr }); shadowAll(food);
    tr.position.set(tx, N.tableTop + 0.08, tz); tr.userData.base = tr.position.clone(); inside.add(tr); N.trays.push(tr); });
  // the sea
  N.sea = sea(scene);
  return N;
}
