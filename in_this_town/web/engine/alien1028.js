// Episode 1028 "Don't Give Your Alien Cat Food" (remake of codebruh's YouTube Short 44jEbNYP4y0): the sets and props, built in METRES
// inside groups the episode scales by S (3.4 units a metre). Polyfork models via pfm() (CC BY 4.0, web/assets/polyfork/LICENCE_ep1028.md).
//   yard(parent, o)      the backyard: lawn, a tall board privacy fence (the crash section's boards apart), our house's back wall + porch,
//                        neighbours' houses, trees, the driveway + street beyond the right fence (gate), hills. o.mini: a tank-sized copy
//   dome()               "the bubble": a clear dome on a slate ring, two glove sleeves (front), a zipper flap / steel hatch (front right)
//   alien(skin)          the little green alien rig (1.05 m at scale 1): hips > spine > neck > head; shoulders > elbow > hand; hips > knee > foot
//   props: hose(curve), catFood(), bowl(), slice(), pizzaBox(open), monitor(), fishbowl(), fridgeK() (eaten top-down), kitchen(),
//          hatch(), partyHat(), bounceSign(), balloons(), shoe(), mattress(), pond(), label(text, o), room() (the alien's room + tank)
import * as THREE from 'three';
import { v3 } from './core.js';
import { canvasTex, hash } from './toaster769.js';
import { pf } from './shadowtown.js';

export const S = 3.4;
const PI = Math.PI;
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
export const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
export const cyl = (r1, r2, h, mat, x, y, z, p, seg = 20) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, p);
export const sph = (r, mat, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 24, 16), mat, x, y, z, p); m.scale.set(sx, sy, sz); return m; };
// a Polyfork model placed in metres inside a metre group
export const pfm = (id, o = {}, parent) => { const m = pf(id, { ...o, s: (o.s ?? 1) / S }); if (parent) parent.add(m); return m; };
const FONT = (w, px) => `${w} ${px}px "Poppins", "Arial Black", Arial, sans-serif`;

// ---------------- layout (metres, world = these × S) ----------------
export const DOME = { x: 0, z: -2.2, r: 3.0, zipA: 0.62 };       // zipA: the zipper's azimuth from +z toward +x
export const FENCE = { zb: -7, xl: -13, xr: 13, zf: 12, h: 1.9 };
export const GATE = { x: 13, z0: 3.0, z1: 4.6 };
export const SHIP = { x: -6.6, z: -5.0, R: 1.25 };
export const HOUSE_Z = 12.4;                                    // our house's back wall (faces -z)
export const DOOR_X = 5.6;
export const PORCH = { x0: 2.4, x1: 9.0, z0: 10.0, h: 0.36 };
export const KIT = { x: 70, z: 0 };                             // the kitchen set
export const ROOM = { x: -90, z: 0 };                           // the alien's room
export const TANK = { w: 2.7, d: 1.5, h: 1.25, y: 1.0, k: 0.07 };   // the glass tank on its cabinet; k: the mini yard's scale

// ---------------- textures ----------------
const grassTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5fae3e'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const x = hash(i) * w, y = hash(i + 0.5) * h, l = 6 + 10 * hash(i + 1.3); c.strokeStyle = hash(i + 2.1) > 0.5 ? 'rgba(40,110,40,0.55)' : 'rgba(150,210,90,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (hash(i + 3) - 0.5) * 5, y - l); c.stroke(); } });
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
const woodTex = canvasTex(64, 512, (c, w, h) => { c.fillStyle = '#c08350'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(110,60,30,${0.15 + 0.25 * hash(i)})`; c.lineWidth = 1 + 2 * hash(i + 1); c.beginPath(); const x = hash(i + 2) * w; c.moveTo(x, 0); c.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.7, x + 3, h); c.stroke(); }
  c.fillStyle = 'rgba(90,50,25,0.5)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(hash(i + 7) * w, hash(i + 8) * h, 4, 8, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(60,35,20,0.6)'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); });
const sidingTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5c86c4'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(20,40,80,0.35)'; c.fillRect(0, y, w, 4); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, y + 4, w, 6); } });
sidingTex.wrapS = sidingTex.wrapT = THREE.RepeatWrapping;
const deckTex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#b97a48'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 42) { c.fillStyle = 'rgba(70,40,20,0.6)'; c.fillRect(x, 0, 3, h); } for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(90,50,25,${0.2 * hash(i)})`; c.fillRect(hash(i + 1) * w, 0, 2, h); } });
deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;

// ---------------- the backyard ----------------
const FENCE_MAT = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, color: '#ffffff' });
// a run of boards from a to b (metres, along x or z), boards PW wide, on the yard side two rails; returns { g, boards[] } (boards: meshes, for the crash)
function fenceRun(parent, a, b, { h = FENCE.h, skip = null, rails = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g); const boards = [];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.round(L / 0.15), yaw = Math.atan2(dx, dz);
  const geo = new THREE.BoxGeometry(0.14, h, 0.025);
  const tops = new THREE.BoxGeometry(0.14, 0.06, 0.03);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = a[0] + dx * u, z = a[1] + dz * u; if (skip && skip(x, z)) continue;
    const m = mesh(geo, FENCE_MAT, x, h / 2 + 0.03, z, g); m.rotation.y = yaw + PI / 2; m.scale.y = 1 - 0.03 * hash(i * 3.1); m.position.y = h * m.scale.y / 2 + 0.03;
    const tp = mesh(tops, FENCE_MAT, 0, 0.5 + 0.03 / h, 0, m); tp.rotation.z = PI / 4 * 0; tp.scale.set(1, 1 / m.scale.y, 1); boards.push(m); }
  // rails and posts on the inside (the yard side: +side normal)
  const nx = -dz / L, nz = dx / L;
  for (const y of [0.35, h - 0.3]) { const r = box(L, 0.09, 0.045, FENCE_MAT, (a[0] + b[0]) / 2 + nx * 0.04 * rails, y, (a[1] + b[1]) / 2 + nz * 0.04 * rails, g); r.rotation.y = yaw + PI / 2; }
  for (let k = 0; k <= Math.ceil(L / 2.4); k++) { const u = Math.min(1, k * 2.4 / L), x = a[0] + dx * u, z = a[1] + dz * u; if (skip && skip(x, z)) continue; box(0.1, h + 0.05, 0.1, FENCE_MAT, x + nx * 0.07 * rails, (h + 0.05) / 2, z + nz * 0.07 * rails, g); }
  return { g, boards };
}
const shingle = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7a4a34'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 * 16; x < w; x += 32) { c.fillStyle = `rgba(${60 + 40 * hash(x + y)},30,20,0.5)`; c.fillRect(x, y, 30, 22); } });
shingle.wrapS = shingle.wrapT = THREE.RepeatWrapping;
// our house's back: blue siding, white trim, windows with warm glow at night, a back door (.door pivots), a porch deck with steps and a lamp
function ourHouse(parent) {
  const g = new THREE.Group(); parent.add(g); const Wd = 26, Hh = 5.6, z = HOUSE_Z;
  const sm = new THREE.MeshStandardMaterial({ map: sidingTex.clone(), roughness: 0.8 }); sm.map.repeat.set(Wd / 4, Hh / 4); sm.map.needsUpdate = true;
  box(Wd, Hh, 0.4, sm, 0, Hh / 2, z + 0.2, g);
  const trim = std('#f4efe6', { roughness: 0.6 });
  box(Wd, 0.18, 0.5, trim, 0, Hh, z + 0.2, g); box(0.2, Hh, 0.46, trim, -Wd / 2, Hh / 2, z + 0.2, g);
  // the roof: a long prism sloping up away from the yard
  const rm = new THREE.MeshStandardMaterial({ map: shingle, roughness: 0.85 }); shingle.repeat.set(8, 2);
  const roof = box(Wd + 0.8, 0.22, 5.2, rm, 0, Hh + 1.45, z + 2.0, g); roof.rotation.x = -0.55;
  // windows (glass glows warm at night: .winMat)
  const winMat = new THREE.MeshStandardMaterial({ color: '#3b5f8c', roughness: 0.15, metalness: 0.3, emissive: '#ffb860', emissiveIntensity: 0 }); g.userData.winMat = winMat;
  for (const [x, y, w, h] of [[-8.5, 1.9, 1.5, 1.4], [-4.5, 1.9, 1.5, 1.4], [1.0, 1.9, 1.8, 1.2], [-8.5, 4.2, 1.3, 1.1], [-4.5, 4.2, 1.3, 1.1], [1.0, 4.2, 1.3, 1.1], [5.6, 4.2, 1.3, 1.1], [9.5, 4.2, 1.3, 1.1], [9.8, 1.9, 1.5, 1.4]]) {
    box(w, h, 0.06, winMat, x, y, z - 0.02, g); box(w + 0.2, 0.12, 0.12, trim, x, y + h / 2 + 0.04, z - 0.04, g); box(w + 0.26, 0.1, 0.2, trim, x, y - h / 2 - 0.04, z - 0.06, g);
    box(0.08, h, 0.1, trim, x - w / 2 - 0.04, y, z - 0.04, g); box(0.08, h, 0.1, trim, x + w / 2 + 0.04, y, z - 0.04, g); box(0.05, h, 0.08, trim, x, y, z - 0.05, g); }
  // the back door
  box(1.3, 2.35, 0.1, trim, DOOR_X, PORCH.h + 1.17, z - 0.02, g);
  const dp = new THREE.Group(); dp.position.set(DOOR_X - 0.52, PORCH.h + 0.02, z - 0.06); g.add(dp); g.userData.door = dp;
  const dm = std('#7a3b2c', { roughness: 0.55 }); box(1.04, 2.14, 0.06, dm, 0.52, 1.07, 0, dp);
  for (const y of [0.55, 1.55]) box(0.8, 0.6, 0.02, std('#6a3226', { roughness: 0.6 }), 0.52, y, -0.04, dp);
  sph(0.04, std('#e8c060', { metalness: 0.9, roughness: 0.25 }), 0.92, 1.05, -0.06, dp);
  // the porch deck, steps, a post lamp by the door
  const dk = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.8 }); deckTex.repeat.set(2, 1);
  box(PORCH.x1 - PORCH.x0, PORCH.h, HOUSE_Z - PORCH.z0, dk, (PORCH.x0 + PORCH.x1) / 2, PORCH.h / 2, (PORCH.z0 + HOUSE_Z) / 2, g);
  box(1.6, PORCH.h / 2, 0.4, dk, DOOR_X, PORCH.h / 4, PORCH.z0 - 0.2, g);
  const lampG = new THREE.Group(); lampG.position.set(DOOR_X + 1.0, 2.35, z - 0.15); g.add(lampG);
  box(0.16, 0.3, 0.16, std('#2a2a2e', { metalness: 0.6, roughness: 0.4 }), 0, 0, 0, lampG);
  const bulb = mesh(new THREE.BoxGeometry(0.11, 0.2, 0.11), new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb050', emissiveIntensity: 0.4 }), 0, 0, 0.01, lampG); bulb.castShadow = false; g.userData.lampMat = bulb.material;
  g.userData.lampPos = v3(DOOR_X + 1.0, 2.3, z - 0.5);
  return g;
}
export function yard(parent, o = {}) {
  const Y = { g: new THREE.Group() }; parent.add(Y.g); const g = Y.g, mini = !!o.mini;
  // lawn
  const gt = grassTex.clone(); gt.needsUpdate = true; const lw = mini ? 30 : 400, ld = mini ? 20 : 400; gt.repeat.set(lw / 5, ld / 5);
  const lawn = mesh(new THREE.PlaneGeometry(lw, ld), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 }), 0, 0, mini ? 7 : 0, g); lawn.rotation.x = -PI / 2; lawn.castShadow = false; Y.lawn = lawn;
  if (mini) { const soil = box(30, 1.2, 20, std('#7a5236', { roughness: 0.95 }), 0, -0.61, 7, g); soil.receiveShadow = false; }
  // fences: the back one (the crash breaks x -8.4..-4.8), the sides, the gate gap in the right one
  const brk = (x, z) => !mini && x > -8.4 && x < -4.8;
  const zb = mini ? -3 : FENCE.zb;
  const back = mini ? { boards: [] } : fenceRun(g, [FENCE.xl, FENCE.zb], [FENCE.xr, FENCE.zb], { rails: 1 });
  Y.back = back;
  if (!mini) { const cr = fenceRun(g, [-8.4, FENCE.zb], [-4.8, FENCE.zb], { rails: 1 }); Y.crash = cr.boards; for (const b of Y.crash) b.userData.p0 = b.position.clone(); }
  // (fenceRun already laid the whole back run: hide its boards inside the crash span so the separate set can fly)
  back.boards.forEach((b) => { if (brk(b.position.x, b.position.z)) b.visible = false; });
  fenceRun(g, [FENCE.xl, FENCE.zf], [FENCE.xl, zb], { rails: 1 });
  fenceRun(g, [FENCE.xr, zb], [FENCE.xr, GATE.z0], { rails: 1 });
  fenceRun(g, [FENCE.xr, GATE.z1], [FENCE.xr, FENCE.zf], { rails: 1 });
  { const gp = new THREE.Group(); gp.position.set(FENCE.xr, 0, GATE.z0); g.add(gp); Y.gate = gp; const gr = fenceRun(gp, [0, 0], [0, GATE.z1 - GATE.z0 - 0.04], { h: FENCE.h - 0.05, rails: -1 }); void gr; }
  ourHouse(g); Y.house = g.children[g.children.length - 1];
  if (!mini) {
    // the neighbours behind the back fence and across the street, trees, bushes, hills
    pfm('small-detached-house-36b4fa', { x: -12, z: -17, s: 1.0, ry: 0 }, g); pfm('two-storey-family-house-c63c4a', { x: 1, z: -18, s: 0.95, ry: 0 }, g);
    pfm('single-storey-ranch-house-3880ea', { x: 15, z: -17, s: 1.0, ry: 0 }, g); pfm('split-level-house-40fe1a', { x: -27, z: -6, s: 1.0, ry: PI / 2 }, g);
    pfm('small-detached-house-36b4fa', { x: 31, z: 2, s: 1.0, ry: -PI / 2 }, g); pfm('single-storey-ranch-house-3880ea', { x: 32, z: -14, s: 1.0, ry: -PI / 2 }, g);
    for (let i = 0; i < 16; i++) { const id = ['oak-tree-50ee7c', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'front-yard-fir-tree-0a278d'][i % 4]; const a = hash(i * 2.7); pfm(id, { x: -30 + 60 * a, z: -11 - 16 * hash(i * 5.1), s: 1.0 + 0.5 * hash(i * 3), ry: hash(i) * 6 }, g); }
    for (const [x, z] of [[-10.6, -6.2], [-2.5, -6.3], [6.5, -6.2], [11.6, -6.0], [-12.2, 3.5], [12.0, 7.5]]) pfm('berry-bush-ee4812', { x, z, s: 1.3, ry: hash(x) * 6 }, g);
    pfm('lamp-post-c9e409', { x: 10.5, z: -5.6, s: 0.8 }, g);
    // the driveway and street outside the right fence: concrete, asphalt, a hoop, bins, a mailbox
    box(7, 0.04, 22, std('#c9c2b4', { roughness: 0.9 }), 17.0, 0.02, 2, g); box(10, 0.03, 80, std('#3a3c40', { roughness: 0.95 }), 25.5, 0.015, 0, g);
    for (let k = -8; k < 8; k++) box(0.15, 0.035, 2.2, std('#f2d24a', { roughness: 0.7 }), 25.5, 0.02, k * 5, g);
    pfm('driveway-basketball-hoop-40deb7', { x: 15.0, z: -3.5, s: 1.0, ry: 0.4 }, g); pfm('roll-out-wheelie-bin-3b540e', { x: 14.0, z: 9.5, s: 1.0, ry: -PI / 2 }, g);
    pfm('roll-out-wheelie-bin-3b540e', { x: 14.0, z: 10.4, s: 1.0, ry: -PI / 2 }, g); pfm('mailbox-8e36e8', { x: 20.4, z: 6.0, s: 1.0, ry: -PI / 2 }, g);
    const hill = std('#6aa356', { roughness: 1 }); for (let i = 0; i < 7; i++) { const m = sph(1, hill, -160 + 55 * i + 20 * hash(i), -6, -140 - 30 * hash(i * 3), g, 60 + 30 * hash(i * 5), 18 + 10 * hash(i * 7), 40); m.castShadow = false; }
    for (let i = 0; i < 30; i++) pfm('grass-tuft-62e90c', { x: -12 + 24 * hash(i * 1.7), z: -6.5 + 18 * hash(i * 2.9), s: 0.9 + 0.5 * hash(i), ry: hash(i) * 6 }, g);
  } else {
    pfm('oak-tree-50ee7c', { x: -10, z: 9, s: 1.0 }, g); pfm('broadleaf-oak-997c22', { x: 10.5, z: 8.5, s: 1.0 }, g);
    for (const [x, z] of [[-11.6, 4.2], [11.8, -1.5], [-11.8, -1.0]]) pfm('berry-bush-ee4812', { x, z, s: 1.3, ry: hash(x) * 6 }, g);
  }
  return Y;
}

// ---------------- the bubble ----------------
// fresnel glass: clear in the middle, a bright cool rim; transparent, no depth write (memory: MeshPhysical transmission renders invisible here)
export function glassMat(o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(o.color ?? '#e8f6ff') }, uA: { value: o.a ?? 0.05 }, uR: { value: o.rim ?? 0.6 }, uK: { value: new THREE.Color(o.spec ?? '#fff4dc') }, uSun: { value: v3(0.42, 0.62, 0.66).normalize() }, uS: GLASS_SPEC },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform vec3 uC; uniform vec3 uK; uniform vec3 uSun; uniform float uA; uniform float uR; uniform float uS; varying vec3 vN; varying vec3 vV; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float f = pow(1.0 - abs(dot(n, normalize(vV))), 3.0); vec3 h = normalize(uSun + normalize(vV)); float sp = pow(max(dot(n, h), 0.0), 400.0); float a = clamp(uA + uR * f + uS * sp, 0.0, 0.9); gl_FragColor = vec4(mix(uC, uK, clamp(sp * 2.0 * uS, 0.0, 1.0)), a); }' });
}
const ORANGE = std('#f29a2e', { roughness: 0.55 });
export const GLASS_SPEC = { value: 0.2 };   // the sun's glint on the glass: set per frame (0 at night)
export function dome() {
  const D = { g: new THREE.Group() }, g = D.g, R = DOME.r; g.position.set(DOME.x, 0, DOME.z);
  const gm = glassMat({ a: 0.045, rim: 0.55 }); D.glass = gm;
  const zp = PI / 2 + DOME.zipA, w = 0.34, th0 = Math.acos(1.75 / R);   // the flap: phi zp±w/2, theta th0..PI/2 (ground up to 1.75 m)
  const main = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 28, zp + w / 2, 2 * PI - w, 0, PI / 2), gm); g.add(main);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 8, 10, zp - w / 2, w, 0, th0), gm); g.add(cap);
  // the flap hinges on its left edge (phi zp - w/2): a pivot at that edge's base, the patch drawn relative to it
  const hp = new THREE.Group(); const ha = zp - w / 2; hp.position.set(-R * Math.cos(ha), 0, R * Math.sin(ha)); g.add(hp); D.flap = hp;
  const pg = new THREE.SphereGeometry(R, 8, 10, zp - w / 2, w, th0, PI / 2 - th0); pg.translate(R * Math.cos(ha), 0, -R * Math.sin(ha));
  const patch = new THREE.Mesh(pg, gm); hp.add(patch); D.patch = patch;
  D.flapAxis = v3(0, 1, 0);
  // the ring base
  const ring = mesh(new THREE.TorusGeometry(R, 0.13, 14, 96), std('#4c6576', { roughness: 0.5, metalness: 0.2 }), 0, 0.05, 0, g); ring.rotation.x = PI / 2; ring.scale.z = 0.55;
  // the zipper: teeth up the left edge of the flap, a pull tab (.zipT 0 = closed (top) .. 1 = open (bottom))
  const teethM = std('#30343a', { metalness: 0.6, roughness: 0.35 }); D.teeth = [];
  for (let k = 0; k < 26; k++) { const th = th0 + (PI / 2 - th0 - 0.03) * (k / 25), ph = zp - w / 2; const p = v3(-R * Math.cos(ph) * Math.sin(th), R * Math.cos(th), R * Math.sin(ph) * Math.sin(th)).multiplyScalar(1.004);
    const t = box(0.05, 0.025, 0.012, teethM, p.x, p.y, p.z, g); t.lookAt(p.clone().multiplyScalar(2)); D.teeth.push(t); }
  { const ph = zp - w / 2 + 0.03; const tab = new THREE.Group(); g.add(tab); D.tab = tab; box(0.05, 0.09, 0.02, std('#d23a3a', { roughness: 0.4 }), 0, -0.05, 0.015, tab);
    D.tabAt = (k) => { const th = th0 + (PI / 2 - th0 - 0.05) * k; const p = v3(-R * Math.cos(ph) * Math.sin(th), R * Math.cos(th), R * Math.sin(ph) * Math.sin(th)).multiplyScalar(1.01); tab.position.copy(p); tab.lookAt(p.clone().multiplyScalar(2)); }; D.tabAt(0); }
  D.zipTop = (() => { const ph = zp - w / 2 + 0.03; return v3(-R * Math.cos(ph) * Math.sin(th0), R * Math.cos(th0), R * Math.sin(ph) * Math.sin(th0)); })();
  // the hatch (hidden until fitted): its frame and a door of wedges (eaten one by one), centred on the flap
  { const thc = (th0 + PI / 2) / 2 + 0.04, p = v3(-R * Math.cos(zp) * Math.sin(thc), R * Math.cos(thc), R * Math.sin(zp) * Math.sin(thc));
    const hg = new THREE.Group(); hg.position.copy(p); hg.lookAt(p.clone().multiplyScalar(2)); g.add(hg); D.hatch = hg; hg.visible = false;
    const steel = std('#aab4be', { metalness: 0.85, roughness: 0.3 }), dark = std('#59626c', { metalness: 0.8, roughness: 0.35 });
    const fr = mesh(new THREE.TorusGeometry(0.62, 0.08, 12, 48), dark, 0, 0, 0.02, hg); void fr;
    for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; sph(0.03, steel, Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.09, hg); }
    D.wedges = []; for (let k = 0; k < 6; k++) { const wd = mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 16, 1, false, k / 6 * 2 * PI, 2 * PI / 6), steel, 0, 0, 0.04, hg); wd.rotation.x = PI / 2; D.wedges.push(wd); }
    const wheel = new THREE.Group(); wheel.position.z = 0.14; hg.add(wheel); D.wheel = wheel;
    mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 32), std('#f06a1e', { roughness: 0.4 }), 0, 0, 0, wheel);
    for (let k = 0; k < 3; k++) { const s = box(0.48, 0.035, 0.035, std('#f06a1e', { roughness: 0.4 }), 0, 0, 0, wheel); s.rotation.z = k * PI / 3; }
    cyl(0.05, 0.05, 0.08, dark, 0, 0, 0, wheel).rotation.x = PI / 2;
    D.hatchW = p.clone(); }
  // the glove sleeves on the front (+z), at x ±0.34, 1.18 m up: a flange on the dome; the sleeve runs from the flange to .target (local)
  D.sleeves = [-0.34, 0.34].map((x) => { const y = 1.18, z = Math.sqrt(R * R - x * x - y * y); const fl = mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 28), std('#5a6a76', { metalness: 0.5, roughness: 0.4 }), x, y, z, g); fl.lookAt(v3(x, y, z).multiplyScalar(2).add(g.position)); fl.lookAt(g.localToWorld(v3(x, y, z).multiplyScalar(1.5)));
    const s = new THREE.Group(); g.add(s); const tube = mesh(new THREE.CylinderGeometry(0.07, 0.06, 1, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2e3238', roughness: 0.7, side: THREE.DoubleSide }), 0, 0, 0, s); tube.geometry.translate(0, 0.5, 0);
    const hand = new THREE.Group(); s.add(hand); sph(0.07, ORANGE, 0, 0, 0, hand, 1, 0.75, 1.1);
    for (let k = 0; k < 4; k++) { const f = cyl(0.016, 0.015, 0.09, ORANGE, -0.045 + k * 0.03, 0.02, 0.07, hand); f.rotation.x = PI / 2 - 0.3; }
    const th = cyl(0.018, 0.016, 0.07, ORANGE, 0.065, 0, 0.03, hand); th.rotation.z = -0.9;
    return { base: v3(x, y, z), fl, s, tube, hand }; });
  // point the sleeve from its flange to a local target (dome space), the glove at the end
  D.reach = (i, target) => { const sl = D.sleeves[i], d = target.clone().sub(sl.base), L = Math.max(0.15, d.length()); sl.s.position.copy(sl.base); sl.s.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()); sl.tube.scale.y = L; sl.hand.position.set(0, L, 0); };
  D.rest = (i, t = 0) => { const sl = D.sleeves[i]; D.reach(i, sl.base.clone().add(v3(0.02 * Math.sin(t * 1.3 + i), -0.42, -0.25))); };
  D.rest(0); D.rest(1);
  return D;
}

// ---------------- the alien ----------------
// a little green alien rig, 1.05 m tall at scale 1 (the episode scales .root by S × height). Joints: .hips .spine .neck .head .sh[2] .el[2]
// .hand[2] .hip[2] .kn[2] .ft[2]; .belly (growls), .mouth (scale.y opens), .eyes; .tint(k) to blue; .setSkin(col)
export function alien(skin = '#7ed34e', o = {}) {
  const A = { root: new THREE.Group() }, root = A.root;
  const mat = std(skin, { roughness: 0.48, ...(o.matOpts || {}) }); A.mat = mat; A.skin0 = new THREE.Color(skin);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.08, metalness: 0.35, ...(o.eyeOpts || {}) });
  const hips = new THREE.Group(); hips.position.y = 0.382; root.add(hips); A.hips = hips;
  sph(0.085, mat, 0, 0, 0, hips, 1, 0.8, 0.8);
  const spine = new THREE.Group(); spine.position.y = 0.03; hips.add(spine); A.spine = spine;
  sph(0.078, mat, 0, 0.1, 0, spine, 1, 1.35, 0.85);
  A.belly = sph(0.07, mat, 0, 0.055, 0.022, spine, 1, 0.95, 0.9);
  const neck = new THREE.Group(); neck.position.y = 0.205; spine.add(neck); A.neck = neck; cyl(0.026, 0.03, 0.07, mat, 0, 0.02, 0, neck, 12);
  const head = new THREE.Group(); head.position.y = 0.045; neck.add(head); A.head = head;
  const prof = [[0, -0.005], [0.05, 0.0], [0.095, 0.045], [0.14, 0.13], [0.165, 0.215], [0.162, 0.28], [0.13, 0.345], [0.07, 0.383], [0, 0.392]].map(([x, y]) => new THREE.Vector2(x, y));
  const hm = mesh(new THREE.LatheGeometry(prof, 40), mat, 0, 0, 0, head); hm.scale.set(1, 1, 0.9);
  A.eyes = [-1, 1].map((sd) => { const e = new THREE.Group(); e.position.set(sd * 0.068, 0.17, 0.118); e.rotation.set(-0.15, sd * 0.42, sd * 0.5); head.add(e);
    const m = sph(0.052, eyeM, 0, 0, 0, e, 1.45, 0.78, 0.55); m.castShadow = false;
    const hl = mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -sd * 0.025, 0.012, 0.028, e); hl.castShadow = false; e.userData.hl = hl; return e; });
  A.mouth = sph(0.022, new THREE.MeshStandardMaterial({ color: '#2a0e12', roughness: 0.6 }), 0, 0.065, 0.098, head, 1.3, 0.18, 0.35); A.mouth.castShadow = false;
  const lid = std(skin, { roughness: 0.48 }); A.lidM = lid;
  A.sh = []; A.el = []; A.hand = []; A.hip = []; A.kn = []; A.ft = [];
  for (const sd of [0, 1]) { const sx = sd ? 1 : -1;   // 0 = the alien's right (-x when facing +z)
    const s = new THREE.Group(); s.position.set(sx * 0.088, 0.165, 0); spine.add(s); A.sh.push(s); s.rotation.order = 'XZY';
    sph(0.028, mat, 0, 0, 0, s); cyl(0.022, 0.019, 0.16, mat, 0, -0.08, 0, s, 10);
    const e = new THREE.Group(); e.position.y = -0.16; s.add(e); A.el.push(e); sph(0.019, mat, 0, 0, 0, e); cyl(0.019, 0.016, 0.15, mat, 0, -0.075, 0, e, 10);
    const h = new THREE.Group(); h.position.y = -0.15; e.add(h); A.hand.push(h); sph(0.026, mat, 0, -0.012, 0, h, 1, 1.1, 0.7);
    for (let k = 0; k < 3; k++) { const f = cyl(0.008, 0.006, 0.05, mat, (k - 1) * 0.013, -0.045, 0.004, h, 8); f.rotation.z = (k - 1) * 0.25; }
    const hp = new THREE.Group(); hp.position.set(sx * 0.048, -0.02, 0); hips.add(hp); A.hip.push(hp); hp.rotation.order = 'XZY';
    cyl(0.032, 0.026, 0.17, mat, 0, -0.085, 0, hp, 12);
    const k2 = new THREE.Group(); k2.position.y = -0.17; hp.add(k2); A.kn.push(k2); sph(0.026, mat, 0, 0, 0, k2); cyl(0.026, 0.022, 0.16, mat, 0, -0.08, 0, k2, 12);
    const f = new THREE.Group(); f.position.y = -0.16; k2.add(f); A.ft.push(f); sph(0.034, mat, 0, -0.014, 0.024, f, 1, 0.55, 1.75); }
  root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  A.reset = () => { root.rotation.set(0, 0, 0); root.rotation.order = 'YXZ'; hips.position.set(0, 0.382, 0); hips.rotation.set(0, 0, 0); spine.rotation.set(0, 0, 0); neck.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    for (const L of [A.sh, A.el, A.hand, A.hip, A.kn, A.ft]) L.forEach((j) => { j.rotation.set(0, 0, 0); j.quaternion.identity(); });
    A.sh[0].rotation.z = -0.12; A.sh[1].rotation.z = 0.12; A.mouth.scale.set(1.3, 0.18, 0.35); A.belly.scale.set(1, 0.95, 0.9); mat.color.copy(A.skin0); A.eyes.forEach((e) => { e.scale.set(1, 1, 1); e.userData.hl.position.x = (e.position.x < 0 ? 1 : -1) * 0.025; }); root.scale.y = root.scale.x; root.visible = false; };
  A.tint = (k, col = '#4a86e8') => { mat.color.copy(A.skin0).lerp(new THREE.Color(col), k); };
  A.reset();
  return A;
}

// ---------------- props ----------------
export function hose(curvePts) {   // a corrugated orange hose along points (metres); .show(k) reveals 0..1 of it
  const curve = new THREE.CatmullRomCurve3(curvePts); const N = 160;
  const tex = canvasTex(64, 16, (c, w, h) => { c.fillStyle = '#e8762a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(120,40,10,0.45)'; c.fillRect(x, 0, 3, h); } });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(curve.getLength() * 14, 1);
  const geo = new THREE.TubeGeometry(curve, N, 0.065, 12, false);
  const m = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); m.userData.curve = curve;
  const total = geo.index.count; m.show = (k) => { geo.setDrawRange(0, Math.floor(total * Math.max(0, Math.min(1, k)) / 72) * 72); m.visible = k > 0.002; };
  return m;
}
const labelTex = (text, bg, fg, w = 256, h = 160) => canvasTex(w, h, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(900, 40); text.split('\n').forEach((l, i, a) => c.fillText(l, W / 2, H / 2 + (i - (a.length - 1) / 2) * 44)); });
export function catFood() {
  const g = new THREE.Group(); const lab = labelTex('CAT\nFOOD', '#e9d24a', '#c22a2a');
  const can = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.075, 28), [new THREE.MeshStandardMaterial({ map: lab, roughness: 0.4 }), std('#c8ccd2', { metalness: 0.8, roughness: 0.3 }), std('#c8ccd2', { metalness: 0.8, roughness: 0.3 })], 0, 0.0375, 0, g);
  void can; return g;
}
export function bowl(kibble = '#8a4a22', R = 0.11) {
  const g = new THREE.Group();
  const pts = [[0, 0], [R * 0.7, 0], [R * 0.82, 0.01], [R, R * 0.42], [R * 1.08, R * 0.48], [R * 0.93, R * 0.44], [R * 0.75, 0.025], [0, 0.025]].map(([x, y]) => new THREE.Vector2(x, y));
  mesh(new THREE.LatheGeometry(pts, 36), std('#e85a8c', { roughness: 0.35 }), 0, 0, 0, g);
  const km = std(kibble, { roughness: 0.8 }); for (let i = 0; i < 26; i++) { const a = hash(i) * 2 * PI, r = R * 0.7 * Math.sqrt(hash(i * 3)); sph(R * 0.11, km, Math.cos(a) * r, R * 0.3 + R * 0.08 * hash(i * 5), Math.sin(a) * r, g, 1, 0.7, 1); }
  return g;
}
export function slice() {   // a wedge of pepperoni pizza, tip at +z, crust at the origin (0.2 m long); .bite(k) shortens it from the tip
  const g = new THREE.Group(), p = new THREE.Group(); g.add(p);
  const sh = new THREE.Shape(); sh.moveTo(-0.08, 0); sh.lineTo(0.08, 0); sh.lineTo(0, 0.2); sh.lineTo(-0.08, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: false }); geo.rotateX(PI / 2); geo.translate(0, 0.014, 0);
  mesh(geo, std('#f3c24a', { roughness: 0.6 }), 0, 0, 0, p);
  const cr = cyl(0.016, 0.016, 0.17, std('#c98a3c', { roughness: 0.7 }), 0, 0.012, 0, p, 10); cr.rotation.z = PI / 2;
  const pep = std('#c4302a', { roughness: 0.5 }); for (const [x, z] of [[0, 0.05], [-0.03, 0.03], [0.03, 0.04], [0, 0.11]]) { const c = cyl(0.014, 0.014, 0.004, pep, x, 0.016, z, p, 12); void c; }
  g.bite = (k) => { p.scale.z = Math.max(0.001, 1 - k); g.visible = k < 0.999; };
  return g;
}
const pzBox = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e6c48c'; c.fillRect(0, 0, w, h); c.fillStyle = '#c22a2a'; c.beginPath(); c.arc(w / 2, h / 2, 70, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(900, 40); c.fillText('PIZZA', w / 2, h / 2); });
export const PZB = { w: 0.42, h: 0.05 };
export function pizzaBox(open = false, withPizza = true) {
  const g = new THREE.Group(); const card = std('#e2c08a', { roughness: 0.85 }), top = new THREE.MeshStandardMaterial({ map: pzBox, roughness: 0.8 });
  const W = PZB.w, H = PZB.h; box(W, 0.006, W, card, 0, 0.003, 0, g);
  for (const [x, z, w, d] of [[0, -W / 2, W, 0.006], [0, W / 2, W, 0.006], [-W / 2, 0, 0.006, W], [W / 2, 0, 0.006, W]]) box(w, H, d, card, x, H / 2, z, g);
  const lid = new THREE.Group(); lid.position.set(0, H, -W / 2); g.add(lid); g.userData.lid = lid;
  mesh(new THREE.BoxGeometry(W, 0.006, W), [card, card, top, card, card, card], 0, 0, W / 2, lid);
  lid.rotation.x = open ? -1.9 : 0;
  if (withPizza) { const pz = cyl(0.18, 0.18, 0.015, std('#f0b440', { roughness: 0.6 }), 0, 0.012, 0, g, 28); g.userData.pizza = pz; const pep = std('#c4302a', { roughness: 0.5 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + 0.3, r = 0.06 + 0.06 * hash(i); cyl(0.018, 0.018, 0.005, pep, Math.cos(a) * r, 0.021, Math.sin(a) * r, g, 12); } }
  return g;
}
// the baby monitor; .phone(k) turns it into a phone: an antenna mast, a dish, a handset on top, blinking lights (.blink(t))
export function monitor() {
  const g = new THREE.Group(), body = std('#eef2f6', { roughness: 0.35 }), blue = std('#4fa8e0', { roughness: 0.4 });
  box(0.1, 0.13, 0.05, body, 0, 0.065, 0, g); box(0.084, 0.05, 0.004, std('#20262c', { roughness: 0.5 }), 0, 0.085, 0.026, g);
  for (let i = 0; i < 4; i++) box(0.06, 0.004, 0.004, blue, 0, 0.035 + i * 0.008, 0.026, g);
  const ant = cyl(0.006, 0.006, 0.06, body, 0.035, 0.16, 0, g, 8); void ant;
  const ph = new THREE.Group(); g.add(ph); g.userData.ph = ph;
  const mast = cyl(0.004, 0.004, 0.2, std('#9aa4ae', { metalness: 0.9, roughness: 0.3 }), -0.035, 0.23, 0, ph, 8);
  const dish = mesh(new THREE.SphereGeometry(0.045, 20, 8, 0, 2 * PI, 0, 1.0), std('#d8dee4', { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }), -0.035, 0.33, 0.01, ph); dish.rotation.x = -1.2;
  const hs = new THREE.Group(); hs.position.set(0, 0.14, 0); ph.add(hs); g.userData.handset = hs;
  const red = std('#d8402e', { roughness: 0.4 }); box(0.15, 0.022, 0.035, red, 0, 0.012, 0, hs); box(0.035, 0.03, 0.04, red, -0.065, 0.0, 0, hs); box(0.035, 0.03, 0.04, red, 0.065, 0.0, 0, hs);
  const leds = [0, 1, 2].map((i) => { const l = mesh(new THREE.SphereGeometry(0.007, 8, 6), new THREE.MeshBasicMaterial({ color: '#40ff80', toneMapped: false }), -0.03 + i * 0.03, 0.115, 0.027, ph); l.castShadow = false; return l; });
  const wires = std('#ffd040', { roughness: 0.5 }); for (let i = 0; i < 3; i++) { const w = cyl(0.002, 0.002, 0.09, wires, 0.052, 0.07 + i * 0.02, 0, ph, 6); w.rotation.z = 1.2 + 0.3 * i; }
  g.phone = (k) => { ph.visible = k > 0; ph.scale.setScalar(Math.max(0.001, k)); };
  g.blink = (t) => leds.forEach((l, i) => l.material.color.set(Math.sin(t * 9 + i * 2) > 0 ? '#40ff80' : '#ff4060'));
  g.phone(0); return g;
}
export function fishbowl(r = 0.2) {   // worn upside down as a helmet: the sphere's centre at the origin, the open mouth below (y -0.77 r)
  const g = new THREE.Group(); const gm = glassMat({ a: 0.07, rim: 0.7, color: '#dff6ff' });
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20, 0, 2 * PI, 0.0, PI * 0.78), gm); b.renderOrder = 4; g.add(b);
  const rim = mesh(new THREE.TorusGeometry(r * Math.sin(PI * 0.78), 0.01, 8, 40), new THREE.MeshStandardMaterial({ color: '#cfeefa', transparent: true, opacity: 0.7, roughness: 0.1 }), 0, r * Math.cos(PI * 0.78), 0, g); rim.rotation.x = PI / 2; rim.castShadow = false;
  return g;
}
export function mattress() { const g = new THREE.Group(); const pink = std('#f28bb2', { roughness: 0.65 });
  const m = mesh(new THREE.BoxGeometry(1.35, 0.24, 0.85, 6, 1, 4), pink, 0, 0.12, 0, g); void m; box(1.36, 0.05, 0.86, std('#e86f9c', { roughness: 0.7 }), 0, 0.235, 0, g);
  box(0.55, 0.14, 0.4, std('#f4cf4a', { roughness: 0.6 }), 0.35, 0.33, -0.1, g);   // a yellow pillow
  for (let i = 0; i < 6; i++) sph(0.018, std('#c85080', { roughness: 0.5 }), -0.45 + (i % 3) * 0.45, 0.262, i < 3 ? -0.2 : 0.2, g, 1, 0.4, 1);
  return g; }
export function pond(r = 0.85) {   // an opaque water disc at y 0.03 (anything below it is hidden: the swimmer sits low), a stone ring
  const g = new THREE.Group(); const wt = canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#5cc4ec'); gr.addColorStop(0.75, '#3aa0d6'); gr.addColorStop(1, '#2a7cb6'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w / 2 + 20 * hash(i), h / 2, 30 + 20 * i, 0.4 + i, 1.6 + i); c.stroke(); } });
  const water = mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.08, metalness: 0.15 }), 0, 0.035, 0, g); water.rotation.x = -PI / 2; water.castShadow = false; g.userData.water = water;
  const st = std('#a7a49c', { roughness: 0.9 }); for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI; sph(0.13 + 0.03 * hash(i), st, Math.cos(a) * (r + 0.06), 0.05, Math.sin(a) * (r + 0.06), g, 1.3, 0.62, 1); }
  return g;
}
export function shovel() { const g = new THREE.Group(); cyl(0.016, 0.016, 1.1, std('#a8743c', { roughness: 0.7 }), 0, 0.55, 0, g, 8); box(0.18, 0.04, 0.03, std('#2a2a2a'), 0, 1.1, 0, g); const b = box(0.2, 0.26, 0.02, std('#8a949e', { metalness: 0.8, roughness: 0.35 }), 0, -0.12, 0, g); void b; return g; }
export function dirtMound(r = 0.5) { const g = new THREE.Group(); const m = std('#7a5236', { roughness: 0.95 }); for (let i = 0; i < 8; i++) sph(r * (0.4 + 0.3 * hash(i)), m, (hash(i * 3) - 0.5) * r, 0.02, (hash(i * 5) - 0.5) * r, g, 1, 0.45, 1); return g; }
export function partyHat() { const g = new THREE.Group(); const t = canvasTex(256, 256, (c, w, h) => { const cols = ['#ff4f9a', '#3ad0ff', '#ffd23a', '#8a5cff']; for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 4]; c.save(); c.translate(w / 2, h); c.rotate(-0.9 + i * 0.25); c.fillRect(-12, -h * 1.5, 24, h * 1.5); c.restore(); } for (let i = 0; i < 30; i++) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(hash(i) * w, hash(i + 1) * h, 4, 0, 7); c.fill(); } });
  mesh(new THREE.ConeGeometry(0.09, 0.24, 28, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide }), 0, 0.12, 0, g);
  sph(0.03, std('#ff4f9a', { roughness: 0.8 }), 0, 0.245, 0, g);
  const fr = mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 28), std('#ffd23a', { roughness: 0.8 }), 0, 0.004, 0, g); fr.rotation.x = PI / 2; return g; }
export function bounceSign() { const g = new THREE.Group(); const t = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c22a2a'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = FONT(900, 86); c.lineWidth = 12; c.strokeStyle = '#1a2a6a'; c.strokeText('BOUNCE', w / 2, 80); c.fillStyle = '#ff3b3b'; c.fillText('BOUNCE', w / 2, 80); c.strokeText('HOUSE', w / 2, 170); c.fillText('HOUSE', w / 2, 170);
    c.fillStyle = '#c22a2a'; c.fillRect(40, 222, w - 80, 64); c.fillStyle = '#ffffff'; c.font = FONT(900, 50); c.fillText('NO SHOES', w / 2, 256); });
  const wd = std('#8a5a32', { roughness: 0.8 }); box(0.06, 1.0, 0.06, wd, -0.45, 0.5, 0, g); box(0.06, 1.0, 0.06, wd, 0.45, 0.5, 0, g);
  mesh(new THREE.BoxGeometry(1.1, 0.68, 0.03), [wd, wd, wd, wd, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), wd], 0, 0.85, 0.035, g); return g; }
export function balloons() { const g = new THREE.Group(); const cols = ['#ff3b3b', '#8a5cff', '#ffb020', '#3ad0ff', '#ff4f9a']; g.userData.b = [];
  cols.forEach((c, i) => { const p = v3(-0.28 + 0.14 * i + 0.05 * hash(i), 1.55 + 0.3 * hash(i * 3), 0.1 * (hash(i * 5) - 0.5)); const b = sph(0.16, std(c, { roughness: 0.25, metalness: 0.05 }), p.x, p.y, p.z, g, 1, 1.18, 1); g.userData.b.push(b);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 4), std('#eeeeee')); const d = p.clone().sub(v3(0, 0.62, 0)); s.position.copy(v3(0, 0.62, 0).add(d.clone().multiplyScalar(0.5))); s.scale.y = d.length() - 0.18; s.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); g.add(s); }); return g; }
export function shoe() { const g = new THREE.Group(); const m = std('#121214', { roughness: 0.3, metalness: 0.2 }); sph(0.06, m, 0, 0.04, 0.05, g, 0.85, 0.6, 2.0); box(0.1, 0.02, 0.27, std('#2a2a2a', { roughness: 0.7 }), 0, 0.01, 0.04, g); return g; }
export function sunglasses() { const g = new THREE.Group(); const m = std('#08080a', { roughness: 0.1, metalness: 0.5 }); box(0.07, 0.035, 0.01, m, -0.042, 0, 0, g); box(0.07, 0.035, 0.01, m, 0.042, 0, 0, g); box(0.03, 0.008, 0.008, m, 0, 0.01, 0, g); return g; }
export function curlers() { const g = new THREE.Group(); const cols = ['#ff7fb8', '#7fd8ff', '#ffd23a', '#9a7fff']; for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; const c = cyl(0.03, 0.03, 0.09, std(cols[i % 4], { roughness: 0.5 }), Math.sin(a) * 0.1, 0.06 + 0.03 * Math.cos(a), Math.cos(a) * 0.04 - 0.02, g, 12); c.rotation.z = PI / 2; } return g; }
export function phoneH() { const g = new THREE.Group(); box(0.075, 0.15, 0.01, std('#16181c', { roughness: 0.2, metalness: 0.4 }), 0, 0, 0, g); const s = box(0.068, 0.138, 0.002, new THREE.MeshBasicMaterial({ color: '#7ac8ff', toneMapped: false }), 0, 0, 0.006, g); s.castShadow = false; return g; }
// a big floating label (canvas sprite): "6×", "×17", "×40", "Bubble"
export function label(text, { color = '#ffd23a', stroke = '#1a1a1a', px = 140, font = 900 } = {}) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d');
  const draw = (tx) => { c.clearRect(0, 0, 512, 256); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(font, px); c.lineJoin = 'round'; c.lineWidth = px * 0.16; c.strokeStyle = stroke; c.strokeText(tx, 256, 132); c.fillStyle = color; c.fillText(tx, 256, 132); };
  draw(text); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); sp.renderOrder = 10; sp.scale.set(2, 1, 1); sp.userData.noAO = true;
  sp.setText = (tx) => { if (sp.userData.tx === tx) return; sp.userData.tx = tx; draw(tx); t.needsUpdate = true; }; sp.userData.tx = text; return sp;
}

// ---------------- the kitchen (at KIT) ----------------
export const FR = { w: 0.86, h: 1.8, d: 0.7, n: 6 };   // the fridge, built of n horizontal slabs (eaten top-down)
export function kitchen() {
  const K = { g: new THREE.Group() }, g = K.g; g.position.set(KIT.x, 0, KIT.z);
  const fl = canvasTex(512, 512, (c, w, h) => { for (let y = 0; y < h; y += 64) for (let x = -(y / 64 % 2) * 80; x < w; x += 160) { c.fillStyle = `hsl(28,${45 + 10 * hash(x + y)}%,${38 + 8 * hash(x * 3 + y)}%)`; c.fillRect(x, y, 158, 62); } }); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ map: fl, roughness: 0.55 }), 0, 0.002, 0, g); floor.rotation.x = -PI / 2;
  const wall = std('#e9d8b8', { roughness: 0.85 }), tile = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c9773e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,240,220,0.6)'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } });
  box(9, 3.0, 0.2, wall, 0, 1.5, -2.6, g); box(0.2, 3.0, 9, wall, -3.6, 1.5, 1.5, g);
  box(4.2, 0.7, 0.02, new THREE.MeshStandardMaterial({ map: tile, roughness: 0.4 }), 1.3, 1.25, -2.48, g);
  const cab = std('#5d7f74', { roughness: 0.55 }), top = std('#e8e2d6', { roughness: 0.35 });
  box(4.2, 0.88, 0.62, cab, 1.3, 0.44, -2.18, g); box(4.3, 0.05, 0.66, top, 1.3, 0.905, -2.16, g);
  for (let i = 0; i < 6; i++) { box(0.66, 0.7, 0.02, std('#6e9184', { roughness: 0.5 }), -0.45 + i * 0.7, 0.45, -1.86, g); box(0.12, 0.02, 0.03, std('#d8c48a', { metalness: 0.8, roughness: 0.3 }), -0.45 + i * 0.7, 0.72, -1.85, g); }
  box(4.2, 0.75, 0.36, cab, 1.3, 2.15, -2.3, g); for (let i = 0; i < 6; i++) box(0.66, 0.68, 0.02, std('#6e9184', { roughness: 0.5 }), -0.45 + i * 0.7, 2.15, -2.11, g);
  { const st = std('#2a2c30', { metalness: 0.5, roughness: 0.4 }); for (const x of [2.6, 3.0]) for (const z of [-2.3, -2.02]) { const b = mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 20), st, x, 0.94, z, g); b.rotation.x = PI / 2; }
    const kettle = sph(0.1, std('#e8742a', { roughness: 0.35 }), 2.6, 1.02, -2.3, g, 1, 0.85, 1); void kettle; }
  // a poster on the side wall: a TOY FAN TV card (the house easter egg)
  { const t = canvasTex(256, 340, (c, w, h) => { c.fillStyle = '#26285e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.textAlign = 'center'; c.font = FONT(900, 42); c.fillText('TOY FAN', w / 2, 70); c.fillText('TV', w / 2, 118); c.fillStyle = '#ff6a4a'; c.beginPath(); c.arc(w / 2, 215, 62, 0, 7); c.fill(); c.strokeStyle = '#ffd9a0'; c.lineWidth = 8; c.beginPath(); c.ellipse(w / 2, 215, 100, 24, -0.25, 0, 7); c.stroke(); c.fillStyle = '#ffffff'; c.font = FONT(800, 30); c.fillText('2026', w / 2, 318); });
    const p = mesh(new THREE.PlaneGeometry(0.62, 0.82), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), -3.48, 1.85, -0.9, g); p.rotation.y = PI / 2; }
  // the fridge at the left of the run: slabs (body + door halves) so it can be eaten top-down; the door pivots (.door, 0 shut .. open)
  const fg = new THREE.Group(); fg.position.set(-1.35, 0, -2.18); g.add(fg); K.fridge = fg;
  const white = std('#f2f4f6', { roughness: 0.3 }), inside = std('#dfe8ee', { roughness: 0.4 });
  K.slabs = []; const sh = FR.h / FR.n;
  for (let i = 0; i < FR.n; i++) { const y0 = i * sh, s = new THREE.Group(); fg.add(s); K.slabs.push(s);
    box(FR.w, sh, 0.04, white, 0, y0 + sh / 2, -FR.d / 2 + 0.02, s); box(0.04, sh, FR.d, white, -FR.w / 2 + 0.02, y0 + sh / 2, 0, s); box(0.04, sh, FR.d, white, FR.w / 2 - 0.02, y0 + sh / 2, 0, s);
    if (i === 0) box(FR.w, 0.06, FR.d, white, 0, 0.03, 0, s); if (i === FR.n - 1) box(FR.w, 0.04, FR.d, white, 0, FR.h - 0.02, 0, s);
    box(FR.w - 0.08, sh, 0.01, inside, 0, y0 + sh / 2, -FR.d / 2 + 0.045, s); }
  for (const y of [0.4, 0.75, 1.1, 1.45]) { const sl = box(FR.w - 0.09, 0.012, FR.d - 0.1, new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.55, roughness: 0.1 }), 0, y, 0.01, fg); K.slabs[Math.min(FR.n - 1, Math.floor(y / sh))].attach(sl); }
  const door = new THREE.Group(); door.position.set(FR.w / 2, 0, FR.d / 2); fg.add(door); K.door = door; K.doorSlabs = [];
  for (let i = 0; i < FR.n; i++) { const s = new THREE.Group(); door.add(s); K.doorSlabs.push(s); box(FR.w, sh - (i === 3 ? 0.02 : 0), 0.06, white, -FR.w / 2, i * sh + sh / 2, 0.03, s); if (i === 2 || i === 4) box(0.035, 0.3, 0.04, std('#b0b8c0', { metalness: 0.8, roughness: 0.3 }), -FR.w + 0.08, i * sh + sh / 2, 0.08, s);
    if (i > 0) box(FR.w - 0.1, 0.012, 0.08, inside, -FR.w / 2, i * sh + 0.03, -0.04, s); }
  // food: jars, milk, a cake, a chicken, juice... (.food: eaten one by one)
  K.food = []; const fc = ['#ff5a4a', '#ffd23a', '#7ad84a', '#ffffff', '#ff9a3a', '#c86ad8', '#4ab0ff', '#ffb0c8'];
  [[0.42, -0.25], [0.42, 0.0], [0.42, 0.22], [0.77, -0.2], [0.77, 0.12], [1.12, -0.22], [1.12, 0.05], [1.12, 0.26], [1.47, -0.1], [1.47, 0.2], [0.08, -0.15], [0.08, 0.15]].forEach(([y, x], i) => {
    const f = i % 3 === 0 ? cyl(0.06, 0.06, 0.18, std(fc[i % 8], { roughness: 0.4 }), x, y + 0.1, -0.05, fg, 14) : box(0.16, 0.12 + 0.06 * hash(i), 0.14, std(fc[i % 8], { roughness: 0.5 }), x, y + 0.08, -0.04, fg);
    K.food.push(f); });
  K.inLight = new THREE.PointLight('#fff2d8', 0, 3.5 * S, 1.5); K.inLight.position.set(0, 1.0, 0.25); fg.add(K.inLight);
  // the back door ajar on the right
  box(1.1, 2.2, 0.08, std('#7a3b2c', { roughness: 0.55 }), 4.1, 1.1, 1.6, g).rotation.y = 0.0;
  return K;
}

// ---------------- the alien's room (at ROOM) ----------------
export function room() {
  const Rm = { g: new THREE.Group() }, g = Rm.g; g.position.set(ROOM.x, 0, ROOM.z);
  const hex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#9a6ad8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7e4fbf'; c.lineWidth = 5; const r = 30; for (let y = 0; y < h + r; y += r * 1.5) for (let x = (Math.round(y / (r * 1.5)) % 2) * r * 0.866; x < w + r; x += r * 1.732) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + PI / 6; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.stroke(); } });
  hex.wrapS = hex.wrapT = THREE.RepeatWrapping; hex.repeat.set(3, 1.5);
  box(16, 7, 0.3, new THREE.MeshStandardMaterial({ map: hex, roughness: 0.8 }), 0, 3.5, -3.2, g);
  const sw = new THREE.MeshStandardMaterial({ map: hex.clone(), roughness: 0.8 }); sw.map.repeat.set(2, 1.5); sw.map.needsUpdate = true; box(0.3, 7, 12, sw, -6.5, 3.5, 2.5, g);
  const ft = canvasTex(256, 256, (c, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#3a4ab8' : '#4a5ec8'; c.beginPath(); c.arc(x * 64 + 32, y * 64 + 32, 40, 0, 7); c.fill(); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(10, 8);
  const fl = mesh(new THREE.PlaneGeometry(16, 13), new THREE.MeshStandardMaterial({ map: ft, color: '#ffffff', roughness: 0.6 }), 0, 0, 3, g); fl.rotation.x = -PI / 2;
  // a round rug, the porthole with a ringed planet, a shelf with toy houses and a toy car
  const rug = mesh(new THREE.CircleGeometry(2.6, 48), std('#ff5f86', { roughness: 0.95 }), 0.3, 0.006, 0.6, g); rug.rotation.x = -PI / 2; const rr = mesh(new THREE.RingGeometry(2.0, 2.3, 48), std('#ffd23a', { roughness: 0.95 }), 0.3, 0.008, 0.6, g); rr.rotation.x = -PI / 2;
  { const pt = canvasTex(256, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#120a3a'); gr.addColorStop(1, '#4a2a7a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = '#ffffff'; c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 2); } c.fillStyle = '#ff9a5a'; c.beginPath(); c.arc(128, 128, 50, 0, 7); c.fill(); c.strokeStyle = '#ffd9a0'; c.lineWidth = 9; c.beginPath(); c.ellipse(128, 128, 92, 22, -0.3, 0, 7); c.stroke(); });
    const win = mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ map: pt, toneMapped: false, color: '#dddddd' }), 1.0, 4.8, -3.03, g); win.castShadow = false;
    const fr = mesh(new THREE.TorusGeometry(0.9, 0.12, 12, 40), std('#3ac0c8', { metalness: 0.5, roughness: 0.35 }), 1.0, 4.8, -3.0, g); void fr; }
  box(4.0, 0.1, 0.5, std('#ff7a4a', { roughness: 0.6 }), -2.3, 3.3, -2.8, g);
  for (const [x, c] of [[-3.8, '#e84a4a'], [-3.0, '#4ab0ff'], [-2.2, '#ffd23a']]) { box(0.5, 0.42, 0.4, std(c, { roughness: 0.6 }), x, 3.56, -2.8, g); const r = box(0.55, 0.06, 0.45, std('#7a3a2c', { roughness: 0.6 }), x, 3.8, -2.8, g); r.rotation.z = 0.0; }
  box(0.7, 0.22, 0.32, std('#3a8ad8', { roughness: 0.4 }), -1.0, 3.48, -2.8, g);
  // the cabinet and the tank on it
  const cab = std('#e8a040', { roughness: 0.6 }); box(TANK.w + 0.5, TANK.y, TANK.d + 0.4, cab, 0, TANK.y / 2, 0, g); box(TANK.w + 0.6, 0.06, TANK.d + 0.5, std('#c9782a', { roughness: 0.5 }), 0, TANK.y + 0.03, 0, g);
  for (const x of [-0.7, 0.7]) box(1.1, 0.7, 0.02, std('#f0b25a', { roughness: 0.55 }), x, 0.5, TANK.d / 2 + 0.21, g);
  const tank = new THREE.Group(); tank.position.set(0, TANK.y + 0.06, 0); g.add(tank); Rm.tank = tank;
  const gm = glassMat({ a: 0.035, rim: 0.42, color: '#e8f8ff' });
  const glass = mesh(new THREE.BoxGeometry(TANK.w, TANK.h, TANK.d), gm, 0, TANK.h / 2, 0, tank); glass.castShadow = false; glass.receiveShadow = false; glass.renderOrder = 5;
  const frame = std('#ff8a3a', { roughness: 0.4, metalness: 0.2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, TANK.h, 0.05, frame, sx * TANK.w / 2, TANK.h / 2, sz * TANK.d / 2, tank);
  for (const y of [0, TANK.h]) { box(TANK.w + 0.05, 0.05, 0.05, frame, 0, y, TANK.d / 2, tank); box(TANK.w + 0.05, 0.05, 0.05, frame, 0, y, -TANK.d / 2, tank); box(0.05, 0.05, TANK.d, frame, TANK.w / 2, y, 0, tank); box(0.05, 0.05, TANK.d, frame, -TANK.w / 2, y, 0, tank); }
  // the mini yard inside, scale TANK.k, clipped to the tank (lawn 30×22 × k): the house wall at the back
  const mini = new THREE.Group(); mini.scale.setScalar(TANK.k); mini.position.set(0, 0.06 + 0.61 * TANK.k * 0 + 1.2 * TANK.k, 7 * TANK.k); mini.rotation.y = PI; tank.add(mini); Rm.mini = mini;
  // a toy plant and a lamp for the room
  cyl(0.35, 0.28, 0.6, std('#2a9a8a', { roughness: 0.6 }), 4.0, 0.3, -2.2, g); for (let i = 0; i < 7; i++) { const l = sph(0.32, std('#3fbf5a', { roughness: 0.7 }), 4.0 + 0.3 * Math.cos(i), 0.95 + 0.25 * hash(i), -2.2 + 0.3 * Math.sin(i), g, 0.5, 1.3, 0.5); l.rotation.z = (hash(i) - 0.5) * 0.8; }
  return Rm;
}
