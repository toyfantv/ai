// ep883 (OddTilt remake "How you invented the fan", YouTube Short lEk-6QyFNd4): the set kit.
//   loadSet883()   the Polyfork models (web/assets/polyfork, credits in LICENCE_ep883.md)
//   camp(scene)    a dry savanna camp: a grass-and-dirt plain, hide teepees with their poles, olive trees, grass tufts, rocks,
//                  pots and a campfire ring; the hollow log you sit on; two cooling towers far behind (they rise out of the
//                  ground: .towers[i].mesh, .towers[i].top); distant hills. Returns { log, logTop, towers, fire }
//   fanRig()       the fan: a lashed tripod, the pivot head (.head yaws for the oscillation), the stick along the head's +x
//                  (the crank end at -x, the leaves at +x), the rotor (.rotor spins about x) with four leaves (.leaves[i]),
//                  the crank (on the rotor's back end, .grip = the handle's local point), the motor (.motor), the cage
//                  (.cage, .cageParts[i] pop in a wave), the gears (.gears: .big, .small turn) and the cable (.cable(u) reveal)
//   bigLeaf()      the giant hand-held leaf (its stem at the origin, the blade along +y)
// Units: studs (S = 3.4 a metre; a person ~5.6 tall at q 0.93).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, lerp } from './core.js';
import { canvasTex } from './props.js';
import { barkMat } from './forest.js';
import { rockGeo, ringMat } from './inventcar.js';

export const S = 3.4;
const PF = new Map();
export const PF883 = ['olive-tree-3cb4a4', 'grass-tuft-62e90c', 'stone-ring-campfire-8a0c6f', 'clay-storage-pot-626452',
  'woven-storage-basket-983d80', 'hide-rain-catchment-funnel-e41d94', 'medium-rock-e08405', 'garden-rock-7f5d60', 'axe-b545d6', 'moss-covered-stump-7253ab'];
export async function loadSet883() {
  const ldr = new GLTFLoader();
  await Promise.all(PF883.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}
// barkMat uses vertex colours: give plain geometry a white colour attribute (else it renders black)
export function fixVC(root) { root.traverse((o) => { if (o.isMesh && o.material?.vertexColors && !o.geometry.attributes.color) { const n = o.geometry.attributes.position.count; o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); } }); }
const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };
function specks(w, h, base, list, seed = 1) {
  return canvasTex(w, h, (c) => {
    const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [col, n, s0, s1, a] of list) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()); c.globalAlpha = a * (0.5 + r() * 0.5); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
  });
}
// the plain: dry olive-gold grass with dirt patches and blade strokes
function groundTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const r = rng(11); c.fillStyle = '#a59a5c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); const x = r() * w, y = r() * h, s = 40 + r() * 140;
      const col = r() < 0.45 ? 'rgba(146,120,78,0.55)' : r() < 0.6 ? 'rgba(120,138,64,0.5)' : 'rgba(186,170,104,0.45)'; g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.translate(x, y); c.scale(s, s * (0.6 + r() * 0.5)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h, l = 4 + r() * 11, a = -Math.PI / 2 + (r() - 0.5) * 1.2;
      c.strokeStyle = ['#8a8a46', '#6f7a38', '#c2b471', '#9a8650', '#5e6a30', '#b5a668'][Math.floor(r() * 6)]; c.globalAlpha = 0.35 + r() * 0.5; c.lineWidth = 1 + r() * 1.4;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.globalAlpha = 1;
    for (let i = 0; i < 500; i++) { c.fillStyle = ['#7d6a4e', '#9a8a70', '#5d5040'][i % 3]; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  });
}
// teepee hide: stitched panels of tanned leather, smoke-darkened at the top
function hideTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(23); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a2a18'); g.addColorStop(0.25, '#7a4426'); g.addColorStop(1, '#8a5030');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,30,14,0.18)' : 'rgba(170,110,70,0.14)'; c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 10, 1 + r() * 5, r() * 3, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(40,20,10,0.75)'; c.lineWidth = 3;
    for (let k = 0; k < 6; k++) { const x = (k + 0.5) / 6 * w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
      c.strokeStyle = 'rgba(230,200,150,0.6)'; c.lineWidth = 1.5; for (let y = 6; y < h; y += 14) { c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y + 5); c.stroke(); } c.strokeStyle = 'rgba(40,20,10,0.75)'; c.lineWidth = 3; }
  });
}
function concreteTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(5); c.fillStyle = '#c9bfae'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) { c.fillStyle = `rgba(90,80,70,${0.05 + r() * 0.08})`; c.fillRect(0, y, w, 2); }
    for (let i = 0; i < 700; i++) { c.fillStyle = r() < 0.5 ? 'rgba(80,70,60,0.12)' : 'rgba(255,255,250,0.1)'; c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 30); }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(90,85,80,0.12)'; c.fillRect(r() * w, 0, 2 + r() * 8, h); }
  });
}
// a leaf: a pointed oval with a midrib and veins (green both sides, the underside a little paler)
function leafTex() {
  return canvasTex(256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3f9a2a'); g.addColorStop(0.5, '#5cc23a'); g.addColorStop(1, '#3f9a2a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#c9f08a'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 6); c.stroke();
    c.lineWidth = 2.2; c.strokeStyle = 'rgba(200,240,140,0.55)';
    for (let i = 0; i < 9; i++) { const y = h * (0.12 + i * 0.09); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2, y + 30); c.quadraticCurveTo(w / 2 + s * w * 0.22, y + 8, w / 2 + s * w * 0.46, y - 14); c.stroke(); } }
    const r = rng(8); for (let i = 0; i < 400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,70,10,0.12)' : 'rgba(190,240,120,0.08)'; c.fillRect(r() * w, r() * h, 2, 2 + r() * 6); }
  });
}
let LEAFM = null;
const leafMat = () => (LEAFM ||= new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.5, side: THREE.DoubleSide, emissive: '#1d4a10', emissiveIntensity: 0.25 }));
// leaf geometry: length L along +y from the stem point, width W, cupped a little (z bend)
export function leafGeo(L = 2.2, W = 1.1, cup = 0.12, segY = 16, segX = 8) {
  const g = new THREE.PlaneGeometry(1, 1, segX, segY), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i);
    const half = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.03)), 0.75) * (1 - 0.35 * v) * (v < 0.04 ? v / 0.04 * 0.4 + 0.1 : 1);
    const x = (u - 0.5) * 2 * half * W / 2, y = v * L, z = -cup * W * (1 - ((u - 0.5) * 2) ** 2) * half + 0.25 * cup * L * v * v;
    p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g;
}
export function bigLeaf() {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(leafGeo(5.2, 2.6, 0.1, 22, 10), leafMat()); blade.position.y = 0.7; blade.castShadow = true; g.add(blade);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.0, 8), new THREE.MeshStandardMaterial({ color: '#4c7a22', roughness: 0.6 })); stem.position.y = 0.3; g.add(stem);
  return g;
}

// ---------------- the camp ----------------
function teepee(r = 5.2, h = 10.5, seed = 1) {
  const g = new THREE.Group(), R = rng(seed);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 40, 6, true), new THREE.MeshStandardMaterial({ map: hideTex(), roughness: 0.92, side: THREE.DoubleSide }));
  cone.position.y = h / 2; cone.castShadow = true; cone.receiveShadow = true; g.add(cone);
  // the door: a dark oval at the front, its flap pinned back
  const door = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: '#1c1009', roughness: 1 }));
  const da = 0, dr = r * (1 - 1.6 / h); door.scale.set(1.05, 1.6, 1); door.position.set(Math.sin(da) * dr + 0.05, 1.6, Math.cos(da) * dr + 0.06); door.rotation.x = -Math.atan(r / h); g.add(door);
  // the poles through the smoke hole
  const pm = barkMat('#6b5038');
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + R() * 0.3, top = v3(Math.cos(a) * 0.5, h + 1.8 + R() * 0.8, Math.sin(a) * 0.5), base = v3(Math.cos(a) * r * 0.86, h * 0.86, Math.sin(a) * r * 0.86).multiplyScalar(0).add(v3(0, h - 0.7, 0));
    const len = top.distanceTo(base), m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, len, 6), pm);
    m.position.copy(top).add(base).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(v3(0, 1, 0), top.clone().sub(base).normalize()); m.castShadow = true; g.add(m); }
  // pegs around the base
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.5, 5), pm); m.position.set(Math.cos(a) * (r + 0.1), 0.15, Math.sin(a) * (r + 0.1)); m.rotation.z = 0.4; g.add(m); }
  return g;
}

export function camp(scene) {
  const out = {};
  // the plain
  const gm = new THREE.MeshStandardMaterial({ map: rep(groundTex(), 22, 22), roughness: 1, color: '#ffffff' });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // the log you sit on (along x): a barked trunk with sawn, ringed ends and a few knots
  { const lg = new THREE.Group(), r = 1.05, len = 7.6;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, len, 28, 6), barkMat('#6e5640')); body.rotation.z = Math.PI / 2; body.castShadow = true; body.receiveShadow = true; lg.add(body);
    for (const sx of [-1, 1]) { const end = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 28), ringMat()); end.position.x = sx * len / 2 + sx * 0.005; end.rotation.y = sx * Math.PI / 2; lg.add(end); }
    for (const [x, a] of [[-2.1, 0.6], [1.7, 2.2], [2.9, -0.9]]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), barkMat('#5a4532')); k.position.set(x, Math.cos(a) * r, Math.sin(a) * r); k.scale.set(1, 0.45, 1); k.lookAt(x, 0, 0); lg.add(k); }
    lg.position.set(0.8, r * 0.92, -0.15); scene.add(lg); lg.updateMatrixWorld(true);
    out.log = lg; out.logTop = lg.position.y + r; out.logBox = new THREE.Box3().setFromObject(lg); }
  // teepees around the camp (behind and to the sides of the seat: the camera looks toward -z mostly)
  const TP = [[-13, -16, 1.0, 0.3], [6, -26, 1.1, -0.2], [22, -14, 0.95, -0.9], [-26, -34, 1.15, 0.5], [32, -40, 1.0, -0.4], [-6, -48, 1.2, 0.1], [-34, -8, 0.9, 1.0], [40, -6, 0.9, -1.2], [16, -58, 1.1, 0]];
  out.teepees = TP.map(([x, z, s, ry], i) => { const t = teepee(5.2 * s, 10.5 * s, i + 3); t.position.set(x, 0, z); t.rotation.y = ry + Math.atan2(-x, -z) * 0 ; t.lookAt(0, 0, 0); scene.add(t); return t; });
  // olive trees, gnarled and silvery green
  const OT = [[-20, -24, 1.4], [24, -46, 1.6], [30, -26, 1.3], [-36, -50, 1.7], [-24, -74, 1.5], [46, -60, 1.6], [-50, -20, 1.4], [24, -80, 1.7], [-28, -90, 1.6], [56, -24, 1.3], [-14, -30, 1.0], [8, 22, 1.4], [-24, 18, 1.5], [30, 16, 1.4]];
  OT.forEach(([x, z, s], i) => scene.add(pf('olive-tree-3cb4a4', { x, z, s: s * 1.2, ry: i * 1.7 })));
  // grass tufts everywhere (instanced, from the Polyfork tuft)
  { const src = PF.get('grass-tuft-62e90c').scene; src.updateMatrixWorld(true); const r = rng(77);
    const mats = []; src.traverse((o) => { if (o.isMesh) mats.push(o); });
    const N = 1400, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const spots = []; for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, d = 3 + Math.pow(r(), 0.7) * 90; const x = Math.cos(a) * d, z = Math.sin(a) * d - 12; if (Math.abs(x - 3) < 7 && z > -3 && z < 6) continue; if (z > 6 && Math.abs(x - 4) < 9) continue; spots.push([x, z, (0.7 + r() * 0.8) * S * 1.1, r() * 6.28]); }
    for (const sm of mats) { const im = new THREE.InstancedMesh(sm.geometry, sm.material, spots.length); im.castShadow = false; im.receiveShadow = true;
      spots.forEach(([x, z, s, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); M.compose(v3(x, 0, z), q, v3(s, s * 1.15, s)); M.multiply(sm.matrixWorld); im.setMatrixAt(i, M); }); scene.add(im); } }
  // rocks, pots, a basket, a stump with an axe, the rain funnel, the campfire ring
  const R = rng(9);
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = 9 + R() * 60; if (Math.cos(a) * d > -4 && Math.cos(a) * d < 16 && Math.sin(a) * d - 15 > -8) continue; scene.add(pf(R() < 0.5 ? 'medium-rock-e08405' : 'garden-rock-7f5d60', { x: Math.cos(a) * d, z: Math.sin(a) * d - 15, s: 0.5 + R() * 0.9, ry: R() * 6 })); }
  scene.add(pf('clay-storage-pot-626452', { x: -9, z: -6, s: 1.0, ry: 0.4 }), pf('clay-storage-pot-626452', { x: -10.6, z: -5, s: 0.75, ry: 1.4 }));
  scene.add(pf('woven-storage-basket-983d80', { x: -7.5, z: -8.5, s: 1.0, ry: 0.2 }));
  scene.add(pf('moss-covered-stump-7253ab', { x: 13, z: -5, s: 0.8, ry: 0.8 }));
  { const ax = pf('axe-b545d6', { x: 13, z: -5, s: 1.0, ry: 0.5 }); ax.position.y = 2.6; ax.rotation.z = 0.5; scene.add(ax); }
  scene.add(pf('hide-rain-catchment-funnel-e41d94', { x: 17, z: -11, s: 1.0, ry: -0.6 }));
  { const cf = pf('stone-ring-campfire-8a0c6f', { x: -4, z: -12, s: 1.0, ry: 0.3 }); scene.add(cf); out.fire = cf.position.clone(); }
  // distant low hills on the horizon
  { const hm = new THREE.MeshStandardMaterial({ color: '#9b9a66', roughness: 1, flatShading: true }), r = rng(4);
    for (let i = 0; i < 12; i++) { const h = new THREE.Mesh(rockGeo(70 + r() * 60, 60 + i, 0.22, 2), hm); const a = -Math.PI * 0.95 + i / 11 * Math.PI * 0.9 - Math.PI * 0.05; h.position.set(Math.cos(a) * 420, -14, Math.sin(a) * 420 - 40); h.receiveShadow = true; scene.add(h); } }
  // the cooling towers: hyperboloids of concrete, rim and band, built far behind (they rise up out of the ground on cue)
  { const prof = []; for (let i = 0; i <= 28; i++) { const u = i / 28, y = u * 64, rr = 17 + 24 * ((u - 0.7) ** 2) / 0.49; prof.push(new THREE.Vector2(rr, y)); }
    const tg = new THREE.LatheGeometry(prof, 72), tm = new THREE.MeshStandardMaterial({ map: rep(concreteTex(), 4, 1), roughness: 0.85, side: THREE.DoubleSide });
    const bandM = new THREE.MeshStandardMaterial({ color: '#8a8378', roughness: 0.8 });
    out.towers = [];
    for (const [x, z] of [[-6, -172], [22, -205]]) { const g = new THREE.Group(), t = new THREE.Mesh(tg, tm); t.castShadow = true; t.receiveShadow = true; g.add(t);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(17 + 24 * 0.09 / 0.49, 0.9, 8, 72), bandM); lip.rotation.x = Math.PI / 2; lip.position.y = 64; g.add(lip);
      for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 1.2), bandM); leg.position.set(Math.cos(a) * 40.5, 1.5, Math.sin(a) * 40.5); leg.rotation.z = Math.cos(a) * 0.2; leg.rotation.x = -Math.sin(a) * 0.2; g.add(leg); }
      g.position.set(x, 0, z); scene.add(g); out.towers.push({ mesh: g, base: v3(x, 0, z), top: v3(x, 64, z) }); }
    // a small reactor hall and a chimney between them
    const hall = new THREE.Mesh(new THREE.BoxGeometry(40, 18, 26), new THREE.MeshStandardMaterial({ map: rep(concreteTex(), 3, 1), roughness: 0.9 })); hall.position.set(10, 9, -186); hall.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(13, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.6 })); dome.position.set(4, 18, -186);
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 70, 24), new THREE.MeshStandardMaterial({ color: '#c8c0b2', roughness: 0.8 })); chim.position.set(34, 35, -190);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 5, 24), new THREE.MeshStandardMaterial({ color: '#c33a2a', roughness: 0.6 })); stripe.position.set(34, 66, -190);
    out.plant = new THREE.Group(); out.plant.add(hall, dome, chim, stripe); scene.add(out.plant); }
  fixVC(scene);
  return out;
}

// ---------------- the fan ----------------
export const FAN = { TH: 3.55, BACK: 3.3, FRONT: 1.25, LEAF: 1.85, LW: 1.0, CR: 0.68, CAGE: 2.45 };   // tripod height; stick length behind / in front of the pivot; leaf length / width; crank radius; cage radius
export function fanRig() {
  const g = new THREE.Group(), bark = barkMat('#7a5e44'), bark2 = barkMat('#8a6a4a');
  const lash = new THREE.MeshStandardMaterial({ color: '#5a3018', roughness: 0.85 });
  const { TH, BACK, FRONT, LEAF, LW, CR, CAGE } = FAN;
  const seg = (a, b, r0, r1, m, parent) => { const len = a.distanceTo(b), mm = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 9, 3), m); mm.position.copy(a).add(b).multiplyScalar(0.5); mm.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); mm.castShadow = true; mm.receiveShadow = true; parent.add(mm); return mm; };
  // the tripod: three crooked sticks lashed at the top
  g.tripod = new THREE.Group(); g.add(g.tripod);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, foot = v3(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5), top = v3(-Math.cos(a) * 0.25, TH + 0.25, -Math.sin(a) * 0.25);
    const mid = foot.clone().lerp(top, 0.5).add(v3(Math.sin(a * 3) * 0.08, 0, Math.cos(a * 2) * 0.08)); seg(foot, mid, 0.1, 0.09, bark, g.tripod); seg(mid, top, 0.09, 0.075, bark, g.tripod); }
  { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.55, 14), lash); l.position.y = TH - 0.55; l.castShadow = true; g.tripod.add(l);
    for (let k = 0; k < 3; k++) { const rr = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 18), lash); rr.rotation.x = Math.PI / 2; rr.position.y = TH - 0.75 + k * 0.2; g.tripod.add(rr); } }
  // the head: yaws on top of the tripod (the oscillation); the stick along +x
  g.head = new THREE.Group(); g.head.position.y = TH; g.add(g.head);
  g.stick = seg(v3(-BACK, 0, 0), v3(FRONT + 0.35, 0, 0), 0.13, 0.12, bark2, g.head);
  { const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 12), lash); yoke.rotation.z = Math.PI / 2; g.head.add(yoke); }
  // the rotor: spins about x at the front end; the hub, four leaves; its back end carries the crank (at -BACK)
  g.rotor = new THREE.Group(); g.rotor.position.x = FRONT; g.head.add(g.rotor);
  { const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.5, 16), lash); hub.rotation.z = Math.PI / 2; hub.castShadow = true; g.rotor.add(hub);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), new THREE.MeshStandardMaterial({ color: '#4a2812', roughness: 0.7 })); cap.position.x = 0.3; cap.scale.x = 0.6; g.rotor.add(cap); g.hub = hub; }
  g.leaves = [];
  for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.x = i * Math.PI / 2 + Math.PI / 4; g.rotor.add(arm);
    const pv = new THREE.Group(); pv.position.y = 0.22; arm.add(pv);
    const lf = new THREE.Mesh(leafGeo(LEAF, LW, 0.14), leafMat()); lf.rotation.y = Math.PI / 2 - 0.55; lf.castShadow = true; pv.add(lf);   // the blade's face toward +x, pitched
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.4, 6), new THREE.MeshStandardMaterial({ color: '#4c7a22', roughness: 0.6 })); st.position.y = 0.05; pv.add(st);
    g.leaves.push(pv); }
  // the crank: a second rotor at the back end (same spin): an arm out and a handle back toward you
  g.crank = new THREE.Group(); g.crank.position.x = -BACK; g.head.add(g.crank);
  seg(v3(0, 0, 0), v3(0, CR, 0), 0.08, 0.07, bark2, g.crank);
  seg(v3(0, CR, 0), v3(-0.75, CR, 0), 0.075, 0.075, bark2, g.crank);
  { const kn = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.05, 6, 12), lash); kn.position.set(0, CR, 0); kn.rotation.y = Math.PI / 2; g.crank.add(kn); }
  g.grip = v3(-0.45, CR, 0);   // where your hand closes (crank-local)
  // the motor: a red drum with chrome bands on the stick behind the pivot, a terminal box, the cable out of it
  g.motor = new THREE.Group(); g.motor.position.x = -BACK + 2.15; g.head.add(g.motor);
  { const red = new THREE.MeshStandardMaterial({ color: '#e1381c', roughness: 0.35, metalness: 0.2 }), chrome = new THREE.MeshStandardMaterial({ color: '#e8ecef', roughness: 0.18, metalness: 1.0 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 28), red); body.rotation.z = Math.PI / 2; body.castShadow = true; g.motor.add(body);
    for (const x of [-0.75, 0.75]) { const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.12, 28), chrome); cp.rotation.z = Math.PI / 2; cp.position.x = x * 1.02; g.motor.add(cp); }
    for (const x of [-0.42, -0.14, 0.14, 0.42]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.045, 8, 28), chrome); b.rotation.y = Math.PI / 2; b.position.x = x; g.motor.add(b); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.42), red); box.position.set(0, 0.74, 0); g.motor.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.46), chrome); lid.position.set(0, 0.92, 0); g.motor.add(lid);
    const feet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.9), new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.5, metalness: 0.6 })); feet.position.y = -0.62; g.motor.add(feet);
    g.motorPlug = v3(0, -0.62, 0); }
  // the cage: two rings and bowed ribs front and back, a centre badge (bone-cream cane)
  g.cage = new THREE.Group(); g.cage.position.x = FRONT; g.head.add(g.cage); g.cageParts = [];
  { const cane = new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 0.55 });
    const ring = (r, x, th = 0.05) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, th, 6, 64), cane); m.rotation.y = Math.PI / 2; m.position.x = x; m.castShadow = true; g.cage.add(m); g.cageParts.push({ m, k: 0 }); return m; };
    ring(CAGE, 0.0, 0.075); ring(CAGE * 0.97, -0.25, 0.05);
    for (const [r, x] of [[CAGE * 0.78, 0.55], [CAGE * 0.55, 0.85], [CAGE * 0.32, 1.0], [CAGE * 0.75, -0.75]]) ring(r, x);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, pts = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10, rr = CAGE * Math.sin(Math.PI / 2 * (1 - u) + 0.02) * 1.0, x = 1.05 * Math.sin(Math.PI / 2 * u) ; pts.push(v3(x, Math.cos(a) * Math.max(0.18, rr * (1 - 0.0 * u)), Math.sin(a) * Math.max(0.18, rr))); }
      const front = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.04, 5), cane); front.castShadow = true; g.cage.add(front); g.cageParts.push({ m: front, k: 1 });
      const back = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(-0.25 - p.x * 0.6, p.y, p.z))), 20, 0.035, 5), cane); g.cage.add(back); g.cageParts.push({ m: back, k: 2 }); }
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 28), cane); badge.rotation.z = Math.PI / 2; badge.position.x = 1.06; g.cage.add(badge); g.cageParts.push({ m: badge, k: 3 }); }
  // the gears: a big wooden gear standing on the tripod's top (turning about z) meshing a pinion on the stick; a link rod to the head
  g.gears = new THREE.Group(); g.gears.position.set(-0.6, TH - 0.15, 0.55); g.add(g.gears);
  { const wood = new THREE.MeshStandardMaterial({ color: '#c99a62', roughness: 0.72, map: rep(specks(256, 256, '#d2a46c', [['#a8783f', 260, 1, 4, 0.6], ['#e2bb84', 200, 1, 3, 0.5]], 31), 2, 2) });
    const gear = (r, n, th) => { const sh = new THREE.Shape(); for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, q = i % 4, rr = q === 0 || q === 1 ? r : r * 0.84; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }
      const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.16, 0, Math.PI * 2, true); sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); geo.translate(0, 0, -th / 2);
      const m = new THREE.Mesh(geo, wood); m.castShadow = true; return m; };
    g.gears.big = gear(1.05, 14, 0.22); g.gears.add(g.gears.big);
    g.gears.small = gear(0.5, 7, 0.24); g.gears.small.position.set(-1.45, 0.45, 0); g.gears.add(g.gears.small);
    const axl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), lash); axl.rotation.x = Math.PI / 2; g.gears.add(axl);
    g.gears.rod = seg(v3(0, 0, 0), v3(1, 0, 0), 0.05, 0.05, bark2, g.gears); }
  fixVC(g);
  return g;
}

// the cable: a black rubber tube from the motor's plug, down to the ground and off toward the plant; .reveal(u) grows it from the plant end
export function cableMesh(points) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'), N = 600;
  const geo = new THREE.TubeGeometry(curve, N, 0.09, 6, false);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.45, metalness: 0.1 })); m.castShadow = true; m.frustumCulled = false;
  const per = 6 * 6;   // indices per tubular segment (radial 6 x 2 tris x 3)
  m.reveal = (u) => { const n = Math.round(N * Math.max(0, Math.min(1, u))); geo.setDrawRange((N - n) * per, n * per); m.visible = n > 0; };
  m.curve = curve; return m;
}
void mergeGeometries;
