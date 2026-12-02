// ep799 (OddTilt remake "How you invented the bridge!", YouTube Short eQTERMssO0U): the set kit.
//   loadSet799()       the Polyfork models (web/assets/polyfork, credits in LICENCE_ep799.md)
//   world(scene)       grass on both banks, the river channel (dirt slopes + bed), the water (scrolling ripple normals), lumpy
//                      stylised trees, reeds, river stones, boulders, far hills, clouds
//   span()             the bridge (a Group pivoting at the river bed: it sways about x): two logs (their middles sag), the planks
//                      (instanced), posts, cross beams, diagonal braces, railings; .logs/.planks/.posts/.beams/.braces/.rails
//   logSag(log, fn)    bends a log's vertices: y += fn(x)
//   car()              the red family SUV (Polyfork), origin under its middle, long axis along x
//   bazooka()          an olive tube launcher, along +z from the shoulder rest at the origin; .muzzle / .rear (local points)
//   rocketMesh()       the warhead (along +z)
// Units: studs (S = 3.4 a metre; a person ~5.6 tall). The river runs along z at x = 0; the bridge spans x.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, lerp, smooth } from './core.js';
import { canvasTex } from './props.js';
import { treeShape, treeSet, barkMat } from './forest.js';
import { rockGeo } from './inventcar.js';
import { ringMat } from './inventcar.js';
import { clouds } from './atmos.js';

export const S = 3.4;
export const BANK = 17;            // the banks' edge (|x|); the slope runs down to |x| = 12.5
export const BED = -5.5;           // the river bed
export const WY = -1.8;            // the water level
export const LOG_R = 1.25, LOG_L = 40, LOG_Z = 1.35;   // logs: radius, length (x -20..20), centre lines z = -1.35 (the first), +1.35
export const DECK = LOG_R * 2 + 0.32;                    // the planks' top
export const PLANK_W = 1.3, PLANK_L = 6.6, NPLANK = 28; // planks along z, spaced along x
export const POST_X = 7, POST_Z = 2.7;                  // posts at (+-7, +-2.7)
export const RAIL_Z = 3.0, RAIL_H = 3.3;

const PF = new Map();
export const PF799 = ['family-crossover-suv-42027f', 'river-reed-cluster-cba87e', 'cattail-reed-6abbb3', 'reed-bed-bbbefb', 'river-stone-cluster-0b55bc',
  'basalt-boulder-a1929c', 'large-boulder-a29b99', 'berry-bush-ee4812', 'fern-clump-90ff4b', 'broadleaf-oak-997c22', 'medium-rock-e08405'];
export async function loadSet799() {
  const ldr = new GLTFLoader();
  await Promise.all(PF799.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g.scene); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id)); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}

// ---------------- textures ----------------
function specks(w, h, base, list, seed = 1) {
  return canvasTex(w, h, (c) => {
    const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [col, n, s0, s1, a] of list) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()); c.globalAlpha = a * (0.5 + r() * 0.5); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
  });
}
const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); return t; };
const grassTex = () => specks(512, 512, '#62a446', [['#4f9038', 900, 2, 9, 0.55], ['#7cbb55', 900, 1.5, 6, 0.55], ['#3d7a2a', 260, 1, 3, 0.6], ['#98c96a', 260, 1, 2.5, 0.5]], 3);
const dirtTex = () => specks(512, 512, '#9a7c5c', [['#86694c', 900, 2, 10, 0.55], ['#b09170', 700, 1.5, 7, 0.55], ['#6e5440', 500, 1, 3, 0.8], ['#c2ad92', 400, 1, 2.6, 0.8], ['#9f9a94', 160, 2, 4, 0.9]], 5);
export function plankTex() {
  const t = canvasTex(512, 128, (c) => {
    const r = rng(8); c.fillStyle = '#a8703f'; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(${110 + r() * 40},${62 + r() * 25},${30 + r() * 15},0.55)`; c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * 128; c.moveTo(0, y); c.bezierCurveTo(170, y + (r() - 0.5) * 8, 340, y + (r() - 0.5) * 8, 512, y + (r() - 0.5) * 6); c.stroke(); }
    c.fillStyle = '#4a2e18'; for (const x of [22, 490]) for (const y of [36, 92]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }   // nail heads
    c.strokeStyle = 'rgba(70,40,20,0.7)'; c.lineWidth = 4; c.strokeRect(1, 1, 510, 126);
  });
  return t;
}
function rippleNormal() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), R = rng(12);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const x = R() * 256, y = R() * 256, r = 6 + R() * 26; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(255,255,255,${0.15 + R() * 0.2})`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 1.8, 0, 0, 7); g.fill(); } }
  const w = 256, src = g.getImageData(0, 0, w, w).data, o = document.createElement('canvas'); o.width = o.height = w; const og = o.getContext('2d'), out = og.createImageData(w, w);
  const H = (x, y) => src[(((y + w) % w) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 2, dy = (H(x, y + 1) - H(x, y - 1)) * 2, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255; }
  og.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// the channel's height at x
export const groundY = (x) => { const a = Math.abs(x); return a >= BANK ? 0 : a <= 12.5 ? BED : BED * smooth(BANK, 12.5, a); };

// ---------------- the world ----------------
export function world(scene) {
  const W = {};
  const gm = new THREE.MeshStandardMaterial({ map: rep(grassTex(), 70, 70), roughness: 0.95 });
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(800, 1200), gm); g.rotation.x = -Math.PI / 2; g.position.set(s * (BANK + 400), 0, 0); g.receiveShadow = true; scene.add(g);
  }
  gm.map.repeat.set(70, 105);
  // the channel: a strip x -BANK..BANK with the profile; grass at the top lip, dirt on the slopes and bed
  { const nx = 68, nz = 240, L = 1200, pos = [], uv = [], col = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = -BANK + (2 * BANK) * i / nx, z = -L / 2 + L * j / nz, wob = 0.25 * Math.sin(z * 0.11 + i) * (Math.abs(x) > 12.5 && Math.abs(x) < BANK ? 1 : 0);
      pos.push(x, groundY(x) + wob, z); uv.push(x / 9, z / 9);
      const lip = smooth(BANK - 1.6, BANK, Math.abs(x)); col.push(lerp(1, 0.62, lip), lerp(1, 1.05, lip), lerp(1, 0.55, lip));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    W.channel = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rep(dirtTex(), 1, 1), vertexColors: true, roughness: 1 })); W.channel.receiveShadow = true; scene.add(W.channel); }
  // the water: deep-ish blue, glossy, ripples flow along +z
  { const wn = rippleNormal(); wn.repeat.set(3, 40);
    W.waterMat = new THREE.MeshStandardMaterial({ color: '#3f97cf', roughness: 0.22, metalness: 0.05, normalMap: wn, normalScale: new THREE.Vector2(0.45, 0.45), emissive: '#0f4c78', emissiveIntensity: 0.32, transparent: true, opacity: 0.93 });
    W.water = new THREE.Mesh(new THREE.PlaneGeometry(2 * BANK - 1.0, 1200), W.waterMat); W.water.rotation.x = -Math.PI / 2; W.water.position.y = WY; W.water.receiveShadow = true; W.water.renderOrder = 2; scene.add(W.water);
    W.flow = (t) => { wn.offset.set(0.02 * Math.sin(t * 0.3), -t * 0.09); }; }
  // far hills
  { const hm = new THREE.MeshStandardMaterial({ color: '#86b06c', roughness: 1, flatShading: true }), r = rng(9);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, d = 520 + r() * 160; const h = new THREE.Mesh(rockGeo(130 + r() * 90, 40 + i, 0.3, 2), hm); h.position.set(Math.cos(a) * d, -12, Math.sin(a) * d); scene.add(h); } }
  // trees: lumpy stylised crowns (as the reference), kept off the river, the bridge's approaches and the flight / landing patch
  const shapes = [treeShape({ seed: 3, h: 20, r0: 1.4, r1: 0.75, spread: 11, clumps: 14, cols: ['#2b5c2a', '#4f8a3f', '#8cc163'] }),
    treeShape({ seed: 7, h: 24, r0: 1.6, r1: 0.85, spread: 13, clumps: 15, cols: ['#2f6230', '#58944a', '#95c86c'] })];
  const list = [], rt = rng(21);
  const keepOut = (x, z) => Math.abs(x) < BANK + 6 || (x < 0 && x > -80 && z > -16 && z < 40) || (x > 0 && x < 42 && z > -14 && z < 14);
  for (let i = 0; i < 140; i++) { const x = (rt() < 0.5 ? -1 : 1) * (BANK + 8 + rt() * 150), z = -200 + rt() * 400; if (keepOut(x, z)) continue; list.push({ x, z, s: 0.8 + rt() * 0.4, yaw: rt() * 6.28, shape: list.length % 2 }); }
  // the row behind the bridge in the reference's frames
  for (const [x, z] of [[-34, -24], [-52, -30], [-22, -36], [30, -26], [48, -22], [66, -34], [26, 36], [50, 30], [-96, 22], [-90, -8], [-70, 52], [-40, 58]]) list.push({ x, z, s: 0.95 + rt() * 0.2, yaw: rt() * 6.28, shape: list.length % 2 });
  W.trees = treeSet(scene, shapes, list); W.treeList = list;
  // reeds and stones along the banks, boulders, bushes
  const R = rng(5);
  for (let i = 0; i < 34; i++) { const s = R() < 0.5 ? -1 : 1, z = -90 + R() * 180; if (Math.abs(z) < 7) continue; const x = s * (BANK - 2.6 - R() * 1.6);
    scene.add(pf(['river-reed-cluster-cba87e', 'cattail-reed-6abbb3', 'reed-bed-bbbefb'][i % 3], { x, y: groundY(x) - 0.2, z, ry: R() * 6.28, s: 0.9 + R() * 0.5 })); }
  for (let i = 0; i < 16; i++) { const s = R() < 0.5 ? -1 : 1, z = -80 + R() * 160; if (Math.abs(z) < 9) continue; const x = s * (12.5 + R() * 3); scene.add(pf('river-stone-cluster-0b55bc', { x, y: groundY(x) - 0.3, z, ry: R() * 6.28, s: 0.8 + R() * 0.6 })); }
  for (const [id, x, z, s] of [['basalt-boulder-a1929c', -24, -9, 0.7], ['large-boulder-a29b99', 27, -10, 0.6], ['medium-rock-e08405', -21, 11, 0.9], ['berry-bush-ee4812', -30, -14, 1.1], ['fern-clump-90ff4b', 23, 9, 1.2],
    ['berry-bush-ee4812', 34, 12, 1.0], ['medium-rock-e08405', 31, -4, 0.7], ['fern-clump-90ff4b', -45, -12, 1.2], ['broadleaf-oak-997c22', -66, -42, 1.4], ['broadleaf-oak-997c22', 70, 40, 1.3]]) scene.add(pf(id, { x, z, ry: x * 0.37, s }));
  // grass tufts
  { const blade = new THREE.PlaneGeometry(0.2, 0.55); blade.translate(0, 0.27, 0);
    const parts = []; for (let i = 0; i < 5; i++) { const b = blade.clone(); b.rotateZ((i - 2) * 0.22); b.rotateY(i * 1.1); b.translate((i - 2) * 0.1, 0, 0); parts.push(b); }
    const g = mergeGeometries(parts), m = new THREE.MeshStandardMaterial({ color: '#5fa43e', roughness: 0.9, side: THREE.DoubleSide });
    const tl = [], tr = rng(33); for (let i = 0; i < 3800; i++) { const x = (tr() < 0.5 ? -1 : 1) * (BANK + 0.3 + Math.pow(tr(), 1.6) * 70), z = -70 + tr() * 140; tl.push({ x, z, yaw: tr() * 6.3, s: 0.8 + tr() * 1.0, h: tr() }); }
    const im = new THREE.InstancedMesh(g, m, tl.length); im.receiveShadow = true; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    tl.forEach((t, i) => { M.compose(v3(t.x, 0, t.z), q.setFromAxisAngle(v3(0, 1, 0), t.yaw), v3(t.s, t.s * (0.8 + t.h), t.s)); im.setMatrixAt(i, M); im.setColorAt(i, c.setHSL(0.27 + t.h * 0.05, 0.5, 0.34 + t.h * 0.14)); });
    scene.add(im); W.tufts = im; W.tuftList = tl; }
  W.clouds = clouds(scene, { count: 9, y: 230, spread: 900, size: 34, seed: 4 });
  return W;
}

// ---------------- the bridge ----------------
let BARK = null;
const bark = () => BARK || (BARK = (() => { const m = barkMat('#6e4e33').clone(); m.vertexColors = false; m.color.set('#86603e'); return m; })());
export function logMesh(len = LOG_L, r = LOG_R) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(r, r, len, 22, 48, true); geo.rotateZ(Math.PI / 2);   // along x
  const side = new THREE.Mesh(geo, bark()); side.castShadow = side.receiveShadow = true; g.add(side);
  geo.userData.base = Float32Array.from(geo.attributes.position.array);
  g.ends = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(r * 0.995, 22), ringMat()); e.position.x = s * len / 2; e.rotation.y = s * Math.PI / 2; e.castShadow = true; g.add(e); g.ends.push(e); }
  g.side = side; g.len = len; g.r = r; return g;
}
// bend a log: y offset fn(x local) (0 at the ends)
export function logSag(log, fn) {
  const p = log.side.geometry.attributes.position, b = log.side.geometry.userData.base;
  for (let i = 0; i < p.count; i++) p.setY(i, b[i * 3 + 1] + fn(b[i * 3]));
  p.needsUpdate = true; log.side.geometry.computeVertexNormals();
}

const woodM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, map: rep(plankTex(), 1, 1) });
export function span() {
  const g = new THREE.Group(); g.position.y = BED;   // the pivot is on the river bed; children are placed in world-like y (minus BED)
  const L = new THREE.Group(); L.position.y = -BED; g.add(L); g.userData.L = L;
  // logs
  g.logs = [-LOG_Z, LOG_Z].map((z) => { const l = logMesh(); l.position.set(0, LOG_R, z); L.add(l); return l; });
  // planks (instanced; the episode sets each matrix)
  const pg = new THREE.BoxGeometry(PLANK_W * 0.92, 0.3, PLANK_L);
  g.planks = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.8 }), NPLANK); g.planks.castShadow = g.planks.receiveShadow = true; g.planks.frustumCulled = false; L.add(g.planks);
  g.plankX = Array.from({ length: NPLANK }, (_, i) => -((NPLANK - 1) / 2) * (PLANK_W + 0.1) + i * (PLANK_W + 0.1));
  // posts, beams, braces
  const pm = new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 0.85, map: rep(plankTex(), 1, 1) });
  g.posts = []; for (const x of [-POST_X, POST_X]) for (const z of [-POST_Z, POST_Z]) { const h = -BED + 0.2; const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, h, 0.75), pm); p.geometry.translate(0, h / 2, 0); p.position.set(x, BED - 0.2, z); p.castShadow = p.receiveShadow = true; p.userData.x = x; p.userData.z = z; L.add(p); g.posts.push(p); }
  g.beams = [-POST_X, POST_X].map((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 2 * POST_Z + 1.6), pm); b.position.set(x, -0.35, 0); b.castShadow = b.receiveShadow = true; L.add(b); return b; });
  const bm = new THREE.MeshStandardMaterial({ color: '#9a6a3c', roughness: 0.85, map: rep(plankTex(), 1, 1) });
  g.braces = [];
  for (const x of [-POST_X, POST_X]) for (const k of [-1, 1]) {   // an X between each post pair (in y-z), its centre at (x, -2.6, 0)
    const y0 = -4.6, y1 = -0.75, dz = 2 * POST_Z, len = Math.hypot(dz, y1 - y0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, len, 0.42), bm); b.position.set(x + k * 0.5, (y0 + y1) / 2, 0); b.rotation.x = k * Math.atan2(dz, y1 - y0); b.castShadow = true; L.add(b); g.braces.push(b);
  }
  // railings: posts + two rails each side, in one group that grows from the deck
  const rg = new THREE.Group(); rg.position.y = DECK; L.add(rg); g.rails = rg;
  const rm = new THREE.MeshStandardMaterial({ color: '#a87344', roughness: 0.82, map: rep(plankTex(), 1, 1) });
  const parts = [];
  for (const z of [-RAIL_Z, RAIL_Z]) {
    for (let x = -18; x <= 18.01; x += 4) { const b = new THREE.BoxGeometry(0.5, RAIL_H, 0.5); b.translate(x, RAIL_H / 2, z); parts.push(b); }
    for (const y of [1.5, RAIL_H - 0.2]) { const b = new THREE.BoxGeometry(37, 0.35, 0.3); b.translate(0, y, z); parts.push(b); }
  }
  const rmesh = new THREE.Mesh(mergeGeometries(parts), rm); rmesh.castShadow = rmesh.receiveShadow = true; rg.add(rmesh);
  return g;
}

// ---------------- the car, the bazooka, the rocket ----------------
export function car() {
  const m = pf('family-crossover-suv-42027f', { s: 1 });
  const b = new THREE.Box3().setFromObject(m), sz = b.getSize(v3()), c = b.getCenter(v3());
  const g = new THREE.Group(); g.add(m);
  if (sz.z > sz.x) m.rotation.y = Math.PI / 2;    // long axis along x
  g.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(m), c2 = b2.getCenter(v3());
  m.position.x -= c2.x; m.position.z -= c2.z; m.position.y -= b2.min.y;
  // paint it red (one textured material: the tint turns its white body red; glass and tyres stay dark)
  m.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.set('#e8322c'); } });
  g.size = b2.getSize(v3()); void c;
  return g;
}

export function bazooka() {
  const g = new THREE.Group();
  const olive = new THREE.MeshStandardMaterial({ color: '#4f5a2e', roughness: 0.55, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#23251f', roughness: 0.5, metalness: 0.6 });
  const L = 4.6, R0 = 0.34;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, L, 20, 1, true), olive); tube.rotation.x = Math.PI / 2; tube.position.z = 0.6; g.add(tube);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 0.9, R0 * 0.9, L, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#111', side: THREE.BackSide })); inner.rotation.x = Math.PI / 2; inner.position.z = 0.6; g.add(inner);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 1.55, R0 * 1.05, 0.9, 20, 1, true), dark); bell.rotation.x = -Math.PI / 2; bell.position.z = 0.6 - L / 2 - 0.4; bell.material.side = THREE.DoubleSide; g.add(bell);   // the rear venturi
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R0 * 1.02, 0.07, 8, 20), dark); ring.position.z = 0.6 + L / 2 - 0.05; g.add(ring);
  for (const z of [0.5, 1.9]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 1.06, R0 * 1.06, 0.22, 20), dark); band.rotation.x = Math.PI / 2; band.position.z = z; g.add(band); }
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.32), dark); grip.position.set(0, -0.62, 0.95); grip.rotation.x = 0.25; g.add(grip);
  const grip2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.3), dark); grip2.position.set(0, -0.55, 2.05); g.add(grip2);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.5), dark); sight.position.set(-0.36, 0.38, 1.3); g.add(sight);
  const rest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.9), olive); rest.position.set(0, -0.36, -0.05); g.add(rest);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(R0 * 0.85, 0.8, 16), new THREE.MeshStandardMaterial({ color: '#59612f', roughness: 0.5, metalness: 0.4 })); tip.rotation.x = Math.PI / 2; tip.position.z = 0.6 + L / 2 + 0.35; g.add(tip); g.tip = tip;   // the loaded warhead
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.muzzle = v3(0, 0, 0.6 + L / 2 + 0.1); g.rear = v3(0, 0, 0.6 - L / 2 - 0.9);
  g.gripR = v3(0, -0.85, 0.95); g.gripL = v3(0, -0.8, 2.05);
  return g;
}

export function rocketMesh() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#59612f', roughness: 0.5, metalness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.3, 14), m); body.rotation.x = Math.PI / 2; g.add(body);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 14), m); head.rotation.x = Math.PI / 2; head.position.z = 1.0; g.add(head);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.4), m); f.position.set(0, 0, -0.55); f.rotation.z = i * Math.PI / 2; f.translateY(0.25); g.add(f); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
