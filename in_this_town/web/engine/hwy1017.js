// ep1017 (remake of fiddydinky's "Living Next To A Highway Will Make You Rich!", YouTube Short 8AzHya92uTQ): the set and the props.
// Everything in METRES inside groups the episode scales by S (its units a metre). The highway runs along x; the house is on the
// grass at z > 0 and faces the road (-z). Polyfork models (web/assets/polyfork, credits in LICENCE_ep1017.md).
//   loadPF()               the Polyfork models
//   pf(id, {x,y,z,ry,s})    a clone in metres (parent it under the metre group)
//   ground(R)              grass, the four-lane highway, kerbs, guardrails, lamps, the tree line, hills
//   rockingHorse()         a wooden rocking horse, origin on the ground under the saddle, facing +z; SEATH saddle top
//   billboard()            a roadside billboard: .board (canvas: Ohio -> Texas, paint(k)), catwalk at CATY, faces +z
//   saleSign(text)         a FOR SALE yard sign on a post, faces +z
//   cashCube()             a cube of banknote bundles (1 m), origin at its base
//   poop(), ball(), mirror()
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const PI = Math.PI;
export const H = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const ROAD = { z0: -3.2, z1: -16.4, lanes: [-4.8, -7.9, -11.7, -14.8] };   // near kerb, far kerb, lane centres (+x near two, -x far two)
export const SEATH = 0.78, CATY = 5.25, BB = { w: 8.4, h: 3.4, y0: 5.6 };

export function ctex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export function mesh(par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; par.add(m); return m;
}
export const box = (par, w, h, d, mat, x, y, z, ry = 0) => mesh(par, new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry);
export const cyl = (par, r0, r1, h, mat, x, y, z, seg = 20) => mesh(par, new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);

// ---- Polyfork
export const PFIDS = ['porch-log-cabin-d2f3ef', 'model-of-a-gt3-32b70d', 'crew-minivan-2ed5f1', 'hatchback-80s-e95554', 'scout-jeep-c02efe', 'family-crossover-suv-42027f',
  'city-taxi-eefa91', 'boxy-sedan-70s-7d55f7', 'family-minivan-924de0', 'town-car-56eeb6', 'football-goal-78fee1', 'suitcase-6c392f', 'street-lamp-136745',
  'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'pine-tree-3ea075', 'berry-bush-ee4812', 'garden-rock-7f5d60', 'wooden-fence-section-d72055'];
const PF = new Map();
export async function loadPF() { const l = new GLTFLoader(); await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await l.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { /* optional */ } })); }
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}, par) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = SkeletonUtils.clone(g.scene); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  if (par) par.add(m); return m;
}
export const hasPF = (id) => PF.has(id);

// ---- textures
const grassTex = () => ctex(1024, 1024, (x, w) => {
  x.fillStyle = '#6f9a34'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 26000; i++) { const g = H(i * 1.7); x.fillStyle = g < 0.33 ? 'rgba(150,190,70,0.35)' : g < 0.66 ? 'rgba(70,110,30,0.35)' : 'rgba(190,200,90,0.22)'; x.fillRect(H(i * 3.1) * w, H(i * 5.3) * w, 2, 3 + 5 * H(i * 7.7)); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '120,160,50' : '90,125,40'},0.18)`; x.beginPath(); x.arc(H(i * 9) * w, H(i * 11) * w, 40 + 90 * H(i * 13), 0, 7); x.fill(); }
}, { repeat: [40, 40] });
const asphaltTex = () => ctex(1024, 1024, (x, w) => {
  x.fillStyle = '#5d5c5f'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 30000; i++) { const g = H(i * 2.3); x.fillStyle = g < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.10)'; x.fillRect(H(i * 3.7) * w, H(i * 4.1) * w, 2, 2); }
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(30,30,32,0.12)'; x.fillRect(0, H(i * 5) * w, w, 8 + 20 * H(i * 7)); }
}, { repeat: [30, 2] });
const concreteTex = () => ctex(256, 256, (x, w) => { x.fillStyle = '#b8b2a8'; x.fillRect(0, 0, w, w); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '255,255,255' : '0,0,0'},0.06)`; x.fillRect(H(i * 3) * w, H(i * 7) * w, 2, 2); } x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, 0, 3, w); }, { repeat: [60, 1] });

export function ground(R) {
  const g = new THREE.Group(); R.add(g);
  const gm = std('#ffffff', { map: grassTex(), roughness: 0.95 });
  const gr = mesh(g, new THREE.PlaneGeometry(700, 700), gm, 0, 0, 0, -PI / 2); gr.castShadow = false;
  const road = mesh(g, new THREE.PlaneGeometry(700, ROAD.z0 - ROAD.z1), std('#ffffff', { map: asphaltTex(), roughness: 0.92 }), 0, 0.012, (ROAD.z0 + ROAD.z1) / 2, -PI / 2); road.castShadow = false;
  // kerbs and the median
  const cm = std('#ffffff', { map: concreteTex(), roughness: 0.85 });
  for (const z of [ROAD.z0 + 0.15, ROAD.z1 - 0.15]) box(g, 700, 0.16, 0.3, cm, 0, 0.08, z);
  box(g, 700, 0.36, 0.6, cm, 0, 0.18, (ROAD.z0 + ROAD.z1) / 2);
  // lane markings: dashes between lanes, solid edge lines
  const wm = std('#f4f1e8', { roughness: 0.6 });
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 0.16), wm, 2 * 120); let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0));
  for (const z of [(ROAD.lanes[0] + ROAD.lanes[1]) / 2, (ROAD.lanes[2] + ROAD.lanes[3]) / 2]) for (let i = 0; i < 120; i++) dash.setMatrixAt(n++, m4.compose(new THREE.Vector3(-300 + i * 5, 0.02, z), q, new THREE.Vector3(1, 1, 1)));
  dash.receiveShadow = true; g.add(dash);
  for (const z of [ROAD.z0 - 0.45, ROAD.z1 + 0.45, -9.3 - 0.6, -9.8 + 0.6]) { const l = mesh(g, new THREE.PlaneGeometry(700, 0.14), std(Math.abs(z + 9.55) < 1 ? '#f2c230' : '#f4f1e8'), 0, 0.02, z, -PI / 2); l.castShadow = false; }
  // guardrails: the far side and along the median, W-beam on posts
  const rail = std('#b9bcc0', { metalness: 0.6, roughness: 0.35 }), post = std('#8d9095', { metalness: 0.5, roughness: 0.45 });
  for (const z of [ROAD.z1 - 0.9]) {
    box(g, 700, 0.32, 0.08, rail, 0, 0.72, z); box(g, 700, 0.06, 0.1, rail, 0, 0.84, z - 0.02);
    const pi = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), post, 180); for (let i = 0; i < 180; i++) pi.setMatrixAt(i, m4.makeTranslation(-270 + i * 3, 0.4, z + 0.1)); pi.castShadow = true; g.add(pi);
  }
  // the verge beyond: a gentle bank, the tree line and soft hills (no bare horizon)
  const hillM = std('#78a04a', { roughness: 1 });
  for (let i = 0; i < 9; i++) { const h = mesh(g, new THREE.SphereGeometry(1, 24, 12), hillM, -240 + i * 60, -18, -120 - 40 * H(i * 3)); h.scale.set(70 + 30 * H(i), 34 + 18 * H(i * 5), 40); h.castShadow = false; }
  for (let i = 0; i < 9; i++) { const h = mesh(g, new THREE.SphereGeometry(1, 24, 12), hillM, -240 + i * 60, -16, 140 + 40 * H(i * 7)); h.scale.set(70 + 30 * H(i * 2), 30 + 14 * H(i * 4), 40); h.castShadow = false; }
  return g;
}

// trees, bushes and lamps (Polyfork), laid out once
export function dress(R) {
  const g = new THREE.Group(); R.add(g);
  const trees = ['broadleaf-oak-997c22', 'oak-tree-50ee7c', 'pine-tree-3ea075'];
  for (let i = 0; i < 46; i++) { const x = -150 + i * 6.8 + 3 * H(i), z = ROAD.z1 - 7 - 10 * H(i * 3); pf(trees[i % 3], { x, z, ry: H(i * 5) * 6, s: 0.9 + 0.5 * H(i * 7) }, g); }
  for (let i = 0; i < 30; i++) { const x = -110 + i * 8 + 4 * H(i * 2), z = 24 + 18 * H(i * 9); if (Math.abs(x) < 10 && z < 30) continue; pf(trees[(i + 1) % 3], { x, z, ry: H(i * 4) * 6, s: 0.9 + 0.5 * H(i * 8) }, g); }
  for (let i = 0; i < 12; i++) pf('berry-bush-ee4812', { x: -40 + i * 7.5 + 2 * H(i), z: 9 + 6 * H(i * 3), ry: H(i) * 6, s: 1.1 }, g);
  for (let i = 0; i < 16; i++) { const x = -160 + i * 22; if ((x > -12 && x < 26) || (x > 42 && x < 80)) continue; pf('street-lamp-136745', { x, z: ROAD.z0 + 0.9, ry: PI }, g); }
  return g;
}

// ---- the rocking horse: rockers on the ground (origin), the saddle top at SEATH, facing +z
export function rockingHorse() {
  const g = new THREE.Group();
  const wood = std('#b47a3e', { map: woodTex('#b47a3e'), roughness: 0.6 }), dark = std('#6e4320', { roughness: 0.7 }), mane = std('#3a2414', { roughness: 0.9 });
  // two rockers: arcs of a big circle
  for (const s of [-1, 1]) { const r = mesh(g, new THREE.TorusGeometry(1.6, 0.035, 8, 40, 0.95), wood, s * 0.2, 1.6, 0, 0, PI / 2, -PI / 2 - 0.475); r.scale.set(1, 1, 2.2); }
  for (const z of [-0.55, 0, 0.55]) box(g, 0.48, 0.04, 0.06, dark, 0, 0.05 + Math.abs(z) * 0.12, z);
  // legs from the rockers to the body
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(g, 0.07, 0.42, 0.07, wood, sx * 0.13, 0.33, sz * 0.36); l.rotation.x = sz * 0.28; l.rotation.z = -sx * 0.12; }
  // body, saddle, neck, head
  box(g, 0.24, 0.22, 0.92, wood, 0, 0.6, 0);
  box(g, 0.3, 0.06, 0.32, std('#7d1f1a', { roughness: 0.55 }), 0, SEATH - 0.03, -0.04);
  const neck = box(g, 0.18, 0.5, 0.2, wood, 0, 0.86, 0.42); neck.rotation.x = 0.42;
  const head = new THREE.Group(); head.position.set(0, 1.12, 0.58); g.add(head);
  box(head, 0.17, 0.2, 0.34, wood, 0, 0, 0.08); box(head, 0.15, 0.13, 0.16, wood, 0, -0.05, 0.3);
  for (const s of [-1, 1]) { const e = box(head, 0.04, 0.1, 0.04, wood, s * 0.06, 0.14, -0.02); e.rotation.z = s * 0.2; const ey = mesh(head, new THREE.SphereGeometry(0.022, 8, 6), std('#111'), s * 0.088, 0.03, 0.12); void ey; }
  for (let i = 0; i < 7; i++) { const m = box(g, 0.05, 0.14, 0.07, mane, 0, 0.95 + i * 0.03, 0.3 + i * 0.045); m.rotation.x = 0.5; }
  box(g, 0.05, 0.3, 0.05, mane, 0, 0.55, -0.5).rotation.x = -0.6;   // the tail
  const hb = cyl(g, 0.015, 0.015, 0.42, dark, 0, 1.02, 0.5); hb.rotation.z = PI / 2;   // handle through the neck
  return g;
}
function woodTex(base) { return ctex(256, 256, (x, w) => { x.fillStyle = base; x.fillRect(0, 0, w, w); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${H(i) > 0.5 ? '90,50,20' : '255,220,170'},0.12)`; x.lineWidth = 1 + 2 * H(i * 3); x.beginPath(); const y0 = H(i * 7) * w; x.moveTo(0, y0); x.bezierCurveTo(w / 3, y0 + 8 * H(i), 2 * w / 3, y0 - 8 * H(i * 5), w, y0); x.stroke(); } }); }

// ---- the billboard: a steel pole, a board with a catwalk; the board's face is a canvas redrawn as the paint goes on
const BW = 1024, BH = Math.round(1024 * BB.h / BB.w);
function drawBoard(x, k) {   // k 0: "Ohio"; 0..0.5 white paint rolls over it left to right; 0.5..1 "Texas" painted on left to right
  x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, BW, BH);
  for (let i = 0; i < 1400; i++) { x.fillStyle = 'rgba(0,0,0,0.025)'; x.fillRect(H(i * 3) * BW, H(i * 7) * BH, 3, 3); }
  const word = (txt, sz) => { x.font = `900 ${sz}px ITTInter, Arial Black, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#16161a'; x.fillText(txt, BW / 2, BH / 2 + 8); };
  const a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1);
  x.save(); x.beginPath(); x.rect(a * BW, 0, BW, BH); x.clip(); word('Ohio', 300); x.restore();
  if (a > 0 && a < 1) {   // the wet roller edge
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.fillRect(0, 0, a * BW, BH); for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(225,225,220,0.5)'; x.fillRect(a * BW - 26, i * BH / 18, 22, BH / 30); }
  }
  if (b > 0) { x.save(); x.beginPath(); x.rect(0, 0, b * BW, BH); x.clip(); word('Texas', 270); x.restore(); }
  // the owner's tag, bottom right (an easter egg)
  x.fillStyle = '#e8402a'; x.fillRect(BW - 150, BH - 56, 130, 44); x.fillStyle = '#fff'; x.font = '900 30px ITTInter, Arial'; x.textAlign = 'center'; x.fillText('TFTV', BW - 85, BH - 32);
}
export function billboard() {
  const g = new THREE.Group();
  const steel = std('#3d4046', { metalness: 0.55, roughness: 0.45 }), frame = std('#2b2d31', { metalness: 0.4, roughness: 0.5 });
  cyl(g, 0.26, 0.3, BB.y0 + 0.4, steel, 0, (BB.y0 + 0.4) / 2, -0.35, 24);
  cyl(g, 0.6, 0.7, 0.3, std('#9c9890'), 0, 0.15, -0.35, 24);   // the concrete footing
  box(g, BB.w + 0.3, BB.h + 0.3, 0.2, frame, 0, BB.y0 + BB.h / 2, -0.2);
  for (const sx of [-1, 1]) box(g, 0.12, 0.12, 0.6, frame, sx * BB.w * 0.3, BB.y0 + 0.2, -0.45);
  // the catwalk: grating on brackets, in front of the board's foot
  const grate = ctex(256, 64, (x, w, h) => { x.fillStyle = '#55585e'; x.fillRect(0, 0, w, h); x.fillStyle = '#2d2f33'; for (let i = 0; i < 32; i++) x.fillRect(i * 8 + 2, 2, 4, h - 4); }, { repeat: [8, 1] });
  box(g, BB.w, 0.06, 0.7, std('#ffffff', { map: grate, metalness: 0.4, roughness: 0.5 }), 0, CATY - 0.03, 0.3);
  for (const sx of [-0.42, 0, 0.42]) { const br = box(g, 0.08, 0.08, 0.9, frame, sx * BB.w, CATY - 0.25, 0.1); br.rotation.x = -0.5; }
  const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; const cx = cv.getContext('2d'); drawBoard(cx, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = mesh(g, new THREE.PlaneGeometry(BB.w, BB.h), std('#ffffff', { map: tex, roughness: 0.65 }), 0, BB.y0 + BB.h / 2, -0.09); face.castShadow = false;
  // two lamps on arms over the top
  for (const sx of [-0.25, 0.25]) { const a = box(g, 0.06, 0.06, 0.8, frame, sx * BB.w, BB.y0 + BB.h + 0.25, 0.25); void a; box(g, 0.35, 0.12, 0.2, frame, sx * BB.w, BB.y0 + BB.h + 0.2, 0.62); }
  let last = -1; g.paint = (k) => { const q = Math.round(k * 200) / 200; if (q === last) return; last = q; drawBoard(cx, q); tex.needsUpdate = true; };
  return g;
}

// ---- the FOR SALE sign: a post with a hanging board
export function saleSign(price) {
  const g = new THREE.Group(); const wood = std('#8a5a2e', { map: woodTex('#8a5a2e') });
  box(g, 0.09, 1.3, 0.09, wood, 0, 0.65, 0);
  const t = ctex(512, 320, (x, w, h) => {
    x.fillStyle = '#e8b04a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7a4a1a'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#c8241c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 92px ITTInter, Arial Black, Arial'; x.fillText('FOR SALE', w / 2, 100);
    x.font = `900 ${price.length > 6 ? 84 : 120}px ITTInter, Arial Black, Arial`; x.fillText(price, w / 2, 222);
  });
  const b = box(g, 0.95, 0.6, 0.05, [std('#c9923e'), std('#c9923e'), std('#c9923e'), std('#c9923e'), std('#ffffff', { map: t }), std('#c9923e')], 0, 0.98, 0.07);
  void b; return g;
}

// ---- cash: a cube of bundled banknotes, origin at its base
let CASH = null;
export function cashCube(sz = 0.9) {
  if (!CASH) {
    const side = ctex(256, 256, (x, w) => { x.fillStyle = '#d9ddd0'; x.fillRect(0, 0, w, w); for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? '#c9cec0' : '#e6e9de'; x.fillRect(0, i * 4, w, 2); } for (let j = 0; j < 4; j++) { x.fillStyle = '#c6a14a'; x.fillRect(0, j * 64 + 28, w, 8); } for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(i * 64, 0, 2, w); } });
    const top = ctex(256, 256, (x, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = '#7fa36a'; x.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); x.fillStyle = '#5b7f4c'; x.fillRect(i * 64 + 6, j * 64 + 6, 52, 52); x.fillStyle = '#d6e2c4'; x.beginPath(); x.arc(i * 64 + 32, j * 64 + 32, 13, 0, 7); x.fill(); x.fillStyle = '#c6a14a'; x.fillRect(i * 64 + 28, j * 64, 8, 64); x.fillStyle = '#2f4a2a'; x.font = '900 14px Arial'; x.textAlign = 'center'; x.fillText('100', i * 64 + 32, j * 64 + 37); } });
    const s = std('#ffffff', { map: side, roughness: 0.8 }), tp = std('#ffffff', { map: top, roughness: 0.75 });
    CASH = [s, s, tp, s, s, s];
  }
  const g = new THREE.Group(); box(g, sz, sz, sz, CASH, 0, sz / 2, 0); return g;
}

export function poop() {   // the cartoon swirl
  const g = new THREE.Group(), m = std('#6b3f1d', { roughness: 0.45 });
  [[0.13, 0.045, 0.04], [0.1, 0.04, 0.11], [0.065, 0.035, 0.17]].forEach(([r, t, y]) => { const q = mesh(g, new THREE.TorusGeometry(r, t, 10, 24), m, 0, y, 0, PI / 2); q.scale.z = 1.25; });
  const tip = mesh(g, new THREE.ConeGeometry(0.045, 0.09, 12), m, 0.01, 0.23, 0); tip.rotation.z = -0.3;
  return g;
}
export function ball() {   // a football: white with black patches
  const t = ctex(512, 256, (x, w, h) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1c'; for (let i = 0; i < 12; i++) { const cx = (i % 6) * w / 6 + (i < 6 ? 0 : w / 12), cy = i < 6 ? h * 0.3 : h * 0.72; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 2 * PI / 5 - PI / 2; x.lineTo(cx + 26 * Math.cos(a), cy + 22 * Math.sin(a)); } x.fill(); } });
  const g = new THREE.Group(); mesh(g, new THREE.SphereGeometry(0.11, 24, 16), std('#ffffff', { map: t, roughness: 0.45 }), 0, 0.11, 0); return g;
}
export function mirror() {   // a car's side mirror and the door's window frame, for the driver's view
  const g = new THREE.Group(), body = std('#b8302a', { roughness: 0.35, metalness: 0.2 }), blk = std('#18181a', { roughness: 0.5 });
  const hous = mesh(g, new THREE.SphereGeometry(0.15, 20, 12), body, 0, 0, 0); hous.scale.set(0.55, 0.75, 1.25);
  const gl = mesh(g, new THREE.CircleGeometry(0.12, 24), std('#a9c4dc', { roughness: 0.15, emissive: '#3a4a58', emissiveIntensity: 0.6 }), -0.075, 0, 0, 0, -PI / 2); gl.scale.set(1.15, 0.72, 1); gl.castShadow = false;
  box(g, 0.05, 0.04, 0.14, blk, 0.04, -0.07, 0.14);
  return g;
}
