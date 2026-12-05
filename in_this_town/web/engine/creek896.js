// ep896 (remake of Marcos3DFilms' "Without Your Buddy, There Would Be No Water Tap", YouTube Short yrL5xXQsqFM): the set kit.
// A mountain creek under a rock cliff: the big waterfall (x ~ -8) feeds a pool and the creek, which runs toward +z down the meadow and
// on into a gorge of cascades (z > 60); a narrower spring jets out of the rock face at x = SPR.x. The water line (split-log channel,
// then the hollow-log pipe with iron rings, the barrel under the spring, the brass tap) runs from the spring down to the tap at z = TAP.z.
// Warm golden-morning light (the user's warm-light rule): the sun low from +z, amber; cool sky fill.
//   loadSet896()     Polyfork models (web/assets/polyfork, credits in LICENCE_ep896.md)
//   world(scene)     ground, cliff, creek water (pee tint + flood), waterfall, spring, rocks, trees, mountains; .set(t, o)
//   props: logPipe, splitLog, trestle, barrel, tap, bucket, mug, auger, ring, dam, stream (a liquid arc)
// Units: studs (S = 3.4 a metre).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3, rng, lerp, clamp, smooth } from './core.js';
import { canvasTex } from './props.js';

export const S = 3.4;
export const xc = (z) => -7 + 3.5 * Math.sin(z * 0.035) + (z > 40 ? (z - 40) * 0.05 : 0);   // the creek's centre line
export const CW = 4.2;                                     // its half width
export const CLIFF_Z = -36;                                // the rock face
export const SPR = { x: 15, z: -33.2, y: 30 };             // the spring: jets out of the rock at y, lands on the slab
export const POOL = { x: -8, z: -30 };
const gorge = (z) => (z > 50 ? -(z - 50) * 0.32 - 3 * Math.floor(Math.max(0, z - 50) / 14) * 0 : 0);
export function base(z) { return -0.075 * (z + 10) + gorge(z); }            // the meadow's slope (down toward +z)
const bump = (x, z) => 0.35 * Math.sin(x * 0.21 + z * 0.13) + 0.25 * Math.sin(x * 0.07 - z * 0.19) + 0.15 * Math.sin(x * 0.53 + z * 0.41);
export const bedD = (x, z) => { const d = Math.abs(x - xc(z)) / CW; return d < 1 ? 1.5 * (1 - d * d) : d < 1.5 ? 0 : 0; };
// banks of the gorge rise beside the creek (z > 46)
const banks = (x, z) => { const k = smooth(40, 70, z), d = Math.abs(x - xc(z)) - CW; return d > 0 ? k * Math.min(14, d * d * 0.09) : 0; };
export function ground(x, z) {
  let y = base(z) + bump(x, z) * smooth(CW, CW * 2.2, Math.abs(x - xc(z))) - bedD(x, z) + banks(x, z);
  if (z < CLIFF_Z + 6) y += smooth(CLIFF_Z + 6, CLIFF_Z, z) * 0.0;   // (the cliff is its own mesh)
  return y;
}
export const waterY = (z) => ground(xc(z), z) + 0.75;   // the creek's surface
export const TAP = { x: SPR.x, z: 4 };                  // the water line's lower end (the tap)
export const LINE = { z0: -28.4, z1: TAP.z, y0: 5.0, y1: ground(TAP.x, TAP.z) + 2.75, r: 0.85, n: 3 };   // the logs' centre line; n logs
export const lineY = (z) => lerp(LINE.y0, LINE.y1, (z - LINE.z0) / (LINE.z1 - LINE.z0));
export const JOINTS = [1, 2].map((i) => lerp(LINE.z0, LINE.z1, i / LINE.n));
export const BARREL = { x: SPR.x, z: -30.0, y: 4.3, h: 3.4, r: 1.2 };   // on a stone plinth (y: the plinth's top)
export const DAM = { z: -12 };

const PF = new Map();
export const PF896 = ['tall-pine-tree-ab4108', 'young-pine-0d7695', 'pine-tree-3ea075', 'hammer-fa3e51', 'tree-stump-00f3bf', 'rock-outcrop-158ac3', 'large-boulder-a29b99',
  'basalt-boulder-a1929c', 'river-stone-cluster-0b55bc', 'fern-covered-boulder-2e0375', 'fern-clump-90ff4b', 'grass-tuft-62e90c', 'medium-rock-e08405', 'boulder-field-cluster-08e364'];
export async function loadSet896() {
  const ldr = new GLTFLoader();
  await Promise.all(PF896.map(async (id) => { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}
// warm the look: Polyfork's flat colours a touch richer (no pure whites)
function tintModel(m, k = 1) { m.traverse((o) => { if (o.isMesh) for (const mt of [].concat(o.material)) { if (mt.userData.t896) continue; mt.userData.t896 = 1; const hsl = {}; mt.color.getHSL(hsl); mt.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.15 * k), Math.min(0.82, hsl.l)); } }); return m; }

// ---------------- textures ----------------
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export const TEX = {};
function texs() {
  if (TEX.bark) return TEX;
  TEX.bark = canvasTex(256, 512, (g, W, H) => { const R = rng(3); g.fillStyle = '#5a3e28'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const x = R() * W; g.strokeStyle = `rgba(${R() < 0.5 ? '30,20,12' : '125,95,65'},${0.35 + R() * 0.4})`; g.lineWidth = 2 + R() * 6; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= H; y += 32) g.lineTo(x + (R() - 0.5) * 10, y); g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,14,8' : '150,120,85'},${0.12 + R() * 0.15})`; g.fillRect(R() * W, R() * H, 2 + R() * 4, 3 + R() * 10); } });
  TEX.bark.wrapS = TEX.bark.wrapT = THREE.RepeatWrapping;
  TEX.wood = canvasTex(256, 256, (g, W, H) => { const R = rng(5); g.fillStyle = '#d7a96c'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(140,90,45,${0.15 + R() * 0.25})`; g.lineWidth = 1 + R() * 2.5; const y = R() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (R() - 0.5) * 14, W * 0.7, y + (R() - 0.5) * 14, W, y); g.stroke(); } });
  TEX.wood.wrapS = TEX.wood.wrapT = THREE.RepeatWrapping;
  TEX.endgrain = canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#e2b77d'; g.fillRect(0, 0, W, H); for (let r = 8; r < 128; r += 7 + (r % 5)) { g.strokeStyle = `rgba(150,100,55,${0.25 + (r % 3) * 0.08})`; g.lineWidth = 2; g.beginPath(); g.arc(W / 2 + 3, H / 2 - 2, r, 0, Math.PI * 2); g.stroke(); } g.strokeStyle = '#5a3e28'; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, H / 2, 121, 0, Math.PI * 2); g.stroke(); });
  TEX.staves = canvasTex(512, 256, (g, W, H) => { const R = rng(7), n = 16, bw = W / n; for (let i = 0; i < n; i++) { const c = new THREE.Color('#9a5f30').offsetHSL(0, (R() - 0.5) * 0.06, (R() - 0.5) * 0.08); g.fillStyle = '#' + c.getHexString(); g.fillRect(i * bw, 0, bw, H);
    for (let k = 0; k < 10; k++) { g.strokeStyle = `rgba(60,30,12,${0.1 + R() * 0.15})`; g.lineWidth = 1 + R() * 2; const x = i * bw + R() * bw; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - 0.5) * 6, H); g.stroke(); }
    g.fillStyle = 'rgba(30,15,5,0.55)'; g.fillRect(i * bw, 0, 2, H); g.fillStyle = 'rgba(255,220,170,0.12)'; g.fillRect(i * bw + 2, 0, 2, H); } });
  TEX.staves.wrapS = THREE.RepeatWrapping;
  TEX.rock = canvasTex(512, 512, (g, W, H) => { const R = rng(11); g.fillStyle = '#8f8576'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const c = new THREE.Color('#8f8576').offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.18); g.fillStyle = '#' + c.getHexString(); g.beginPath(); const x = R() * W, y = R() * H, r = 10 + R() * 40; g.moveTo(x + r, y); for (let a = 0; a < 6.3; a += 0.9) g.lineTo(x + Math.cos(a) * r * (0.6 + R() * 0.5), y + Math.sin(a) * r * (0.4 + R() * 0.4)); g.fill(); }
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(40,34,28,${0.25 + R() * 0.3})`; g.lineWidth = 1 + R() * 2; let x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 50; y += R() * 30; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,35,30' : '220,210,190'},${0.08 + R() * 0.1})`; g.fillRect(R() * W, R() * H, 2, 2); } });
  TEX.rock.wrapS = TEX.rock.wrapT = THREE.RepeatWrapping;
  TEX.ground = canvasTex(512, 512, (g, W, H) => { const R = rng(13); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5000; i++) { const v = 150 + R() * 105; g.fillStyle = `rgba(${v},${v},${v},${0.35 + R() * 0.4})`; g.fillRect(R() * W, R() * H, 2 + R() * 5, 2 + R() * 5); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(60,55,50,${0.15 + R() * 0.25})`; g.beginPath(); g.arc(R() * W, R() * H, 1 + R() * 3.5, 0, 6.3); g.fill(); } });
  TEX.ground.wrapS = TEX.ground.wrapT = THREE.RepeatWrapping;
  // flowing water: white streaks on blue (scrolls along v), alpha-free
  TEX.flow = canvasTex(256, 512, (g, W, H) => { const R = rng(17); g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * H, l = 20 + R() * 90, w = 2 + R() * 8; const v = 215 + R() * 40; g.fillStyle = `rgba(${v},${v},${v},${0.5 + R() * 0.5})`; g.fillRect(x, y, w, l); g.fillRect(x - W, y, w, l); g.fillRect(x, y - H, w, l); } });
  TEX.flow.wrapS = TEX.flow.wrapT = THREE.RepeatWrapping;
  TEX.fall = canvasTex(256, 512, (g, W, H) => { const R = rng(19); g.fillStyle = '#c9dbe3'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { const x = R() * W, y = R() * H, l = 40 + R() * 160, w = 2 + R() * 9, v = 215 + R() * 40; g.fillStyle = `rgba(${v},${v + 3},${v + 6},${0.55 + R() * 0.45})`; g.fillRect(x, y, w, l); g.fillRect(x, y - H, w, l); } });
  TEX.fall.wrapS = TEX.fall.wrapT = THREE.RepeatWrapping;
  return TEX;
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });

// ---------------- the world ----------------
export function world(scene) {
  const T = texs(), w = { mats: {} };
  // ground: a heightfield with vertex colours (grass, gravel bank, creek bed, dirt path)
  { const X0 = -150, X1 = 150, Z0 = CLIFF_Z - 2, Z1 = 230, nx = 240, nz = 270, gg = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); gg.rotateX(-Math.PI / 2);
    const P = gg.attributes.position, col = new Float32Array(P.count * 3), uv = gg.attributes.uv, C = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) + (X0 + X1) / 2, z = P.getZ(i) + (Z0 + Z1) / 2; P.setXYZ(i, x, ground(x, z), z); uv.setXY(i, x / 9, z / 9);
      const d = Math.abs(x - xc(z)) - CW, path = Math.abs(x - (SPR.x - 5.5)) < 2.2 + 0.6 * Math.sin(z * 0.3) && z > -32 && z < 30, r = R1(Math.floor(x * 0.7) * 131 + Math.floor(z * 0.7));
      if (d < 0) C.set('#8a8378');                                     // the bed: grey gravel (under the water)
      else if (d < 2.2 + r * 1.2 || z > 52) C.set('#a69a86').offsetHSL(0, 0, (r - 0.5) * 0.08);    // the gravel bank; the gorge floor
      else if (path || (Math.abs(x - SPR.x) < 7 && z < -22)) C.set('#9d8a6c').offsetHSL(0, 0, (r - 0.5) * 0.06);   // trodden dirt by the line and the spring
      else C.set(r < 0.3 ? '#6f9a3e' : r < 0.6 ? '#7aa645' : '#668f3a');
      if (z > 46) { const b = banks(x, z); if (b > 1.5) C.set('#8f8576').offsetHSL(0, 0, (r - 0.5) * 0.1); }
      col.set([C.r, C.g, C.b], i * 3); }
    gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals();
    w.ground = new THREE.Mesh(gg, std({ map: T.ground, vertexColors: true, roughness: 0.95 })); w.ground.receiveShadow = true; scene.add(w.ground); }
  // the cliff: a displaced wall along z = CLIFF_Z, a ledge on top with pines
  { const g = new THREE.PlaneGeometry(320, 70, 160, 40), P = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 33, n = 2.2 * Math.sin(x * 0.31 + y * 0.17) + 1.4 * Math.sin(x * 0.11 - y * 0.29) + 0.8 * Math.sin(x * 0.9 + y * 0.7) + (R1(Math.round(x * 2) * 37 + Math.round(y * 2)) - 0.5) * 0.5;
      const lean = y * 0.12, nearFall = Math.abs(x - POOL.x) < 9 ? -1.5 : 0;
      P.setXYZ(i, x, y - 3, CLIFF_Z - lean + n + nearFall - 1.2); uv.setXY(i, x / 16, y / 16); }
    g.computeVertexNormals();
    w.cliff = new THREE.Mesh(g, std({ map: T.rock, color: '#d9d2c6', roughness: 0.93 })); w.cliff.receiveShadow = true; w.cliff.castShadow = false; scene.add(w.cliff);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(320, 120), std({ color: '#5e8a38', roughness: 0.95, map: T.ground })); top.rotation.x = -Math.PI / 2; top.position.set(0, 62, CLIFF_Z - 68); scene.add(top); }
  // creek water: a ribbon along the centre line (vertex colours for the pee tint and the flood's foam)
  { const n = 260, z0 = POOL.z - 4, z1 = 225, g = new THREE.PlaneGeometry(1, 1, 6, n); const P = g.attributes.position, uv = g.attributes.uv; w.wN = n;
    const col = new Float32Array(P.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    w.wRows = []; for (let j = 0; j <= n; j++) w.wRows.push(lerp(z0, z1, j / n));   // row 0 upstream: the ribbon faces up
    const lay = (lift = 0, wid = 1) => { for (let i = 0; i < P.count; i++) { const j = Math.floor(i / 7), k = i % 7, z = w.wRows[j], u = k / 6 - 0.5, half = (z < POOL.z + 3 ? 7.5 : CW * 1.05) * wid; P.setXYZ(i, xc(z) + u * 2 * half, waterY(z) + lift * Math.max(0, 1 - Math.abs(u * 2) ** 4), z); uv.setXY(i, u * 2, z / 14); } P.needsUpdate = true; g.computeVertexNormals(); };
    lay(); w.layWater = lay;
    w.wMat = std({ map: T.flow, color: '#ffffff', vertexColors: true, roughness: 0.12, metalness: 0.0, emissive: '#1d5f7a', emissiveIntensity: 0.18 });
    w.water = new THREE.Mesh(g, w.wMat); w.water.receiveShadow = true; scene.add(w.water); }
  // the pool under the waterfall
  { const p = new THREE.Mesh(new THREE.CircleGeometry(9, 40), std({ map: T.flow, color: '#79c6e0', roughness: 0.1, emissive: '#1d5f7a', emissiveIntensity: 0.2 })); p.rotation.x = -Math.PI / 2; p.position.set(POOL.x, waterY(POOL.z) + 0.02, POOL.z - 1); p.scale.set(1, 0.7, 1); scene.add(p); w.pool = p; }
  // the waterfall: a ribbon off the cliff top into the pool; the spring: a narrower one onto a slab
  const fall = (x, z, y0, y1, wid) => { const L = y0 - y1, g = new THREE.PlaneGeometry(wid, L, 6, 30), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const yy = P.getY(i), k = (L / 2 - yy) / L; P.setXYZ(i, P.getX(i) * (1 + k * 0.35), -k * L, 1.2 * Math.sqrt(Math.max(0, k)) * 3 + 0.5); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, std({ map: T.fall.clone(), color: '#9cc0d2', roughness: 0.35, emissive: '#2f6375', emissiveIntensity: 0.18, side: THREE.DoubleSide })); m.material.map.repeat.set(wid / 8, L / 30); m.position.set(x, y0, z); m.userData.L = L; m.userData.y0 = y0;
    m.endAt = (y) => { m.scale.y = clamp((y0 - y) / L, 0.01, 1); }; scene.add(m); return m; };
  w.fall = fall(POOL.x, CLIFF_Z + 2.2, 58, waterY(POOL.z) - 0.2, 7.5);
  w.spring = fall(SPR.x, CLIFF_Z + 2.6, SPR.y, ground(SPR.x, -29.3) + 0.9, 1.3);
  { const slab = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.4, 9), std({ map: T.rock, color: '#b4a891' })); slab.position.set(SPR.x, ground(SPR.x, -29.6) + 0.2, -29.6); slab.castShadow = slab.receiveShadow = true; scene.add(slab); w.slab = slab; }
  // rocks along the cliff foot and the creek; ferns, grass tufts
  { const put = (id, x, z, s, ry = 0, dy = 0) => { const m = tintModel(pf(id, { x, y: ground(x, z) + dy, z, ry, s })); scene.add(m); return m; };
    const R = rng(23);
    for (let x = -120; x < 120; x += 9 + R() * 8) { if (Math.abs(x - POOL.x) < 7 || Math.abs(x - SPR.x) < 4.5) continue; put(R() < 0.5 ? 'rock-outcrop-158ac3' : 'large-boulder-a29b99', x, CLIFF_Z + 2.5 + R() * 3, 0.9 + R() * 0.9, R() * 6, -0.6); }
    put('fern-covered-boulder-2e0375', POOL.x - 9, POOL.z + 1, 1.2, 0.4); put('large-boulder-a29b99', POOL.x + 8.5, POOL.z + 0.5, 1.0, 1.3, -0.5);
    put('basalt-boulder-a1929c', SPR.x - 8.5, -32.5, 0.9, 2.1, -0.3); put('medium-rock-e08405', SPR.x + 5, -30.5, 1.4, 0.7);
    for (let z = -24; z < 220; z += 6 + R() * 7) { if (z > -20 && z < 6) continue; const sd = R() < 0.5 ? -1 : 1, x = xc(z) + sd * (CW + 0.6 + R() * 1.8); put(R() < 0.6 ? 'river-stone-cluster-0b55bc' : 'medium-rock-e08405', x, z, 0.8 + R() * 1.1, R() * 6, -0.3); }
    for (let z = 52; z < 220; z += 9 + R() * 6) for (const sd of [-1, 1]) put(R() < 0.5 ? 'boulder-field-cluster-08e364' : 'large-boulder-a29b99', xc(z) + sd * (CW + 6 + R() * 5), z, 1.4 + R() * 1.6, R() * 6, -0.5);
    for (let i = 0; i < 70; i++) { const x = -60 + R() * 120, z = -28 + R() * 80, d = Math.abs(x - xc(z)) - CW; if (d < 3 || Math.abs(x - SPR.x) < 5) continue; put(R() < 0.4 ? 'fern-clump-90ff4b' : 'grass-tuft-62e90c', x, z, 1.0 + R() * 1.2, R() * 6); } }
  // pines: the meadow's edges, the cliff top, the far slopes
  { const R = rng(29), put = (id, x, z, s, y) => { const m = tintModel(pf(id, { x, y: y ?? ground(x, z), z, ry: R() * 6, s })); scene.add(m); };
    for (let i = 0; i < 60; i++) { const x = (R() < 0.5 ? -1 : 1) * (32 + R() * 80), z = -28 + R() * 110; put(R() < 0.6 ? 'tall-pine-tree-ab4108' : 'young-pine-0d7695', x, z, 0.9 + R() * 0.7); }
    for (let i = 0; i < 50; i++) { const x = -150 + R() * 300, z = CLIFF_Z - 12 - R() * 60; put('tall-pine-tree-ab4108', x, z, 0.9 + R() * 0.8, 62); }
    for (let i = 0; i < 40; i++) { const x = (R() < 0.5 ? -1 : 1) * (14 + R() * 50), z = 60 + R() * 160, y = ground(x, z); put(R() < 0.5 ? 'tall-pine-tree-ab4108' : 'pine-tree-3ea075', x, z, 1.0 + R() * 0.8, y); } }
  // mountains: big faceted cones on a ring (snow caps), hazy blue with distance
  { const R = rng(31), mats = ['#6f7f86', '#7a8a8e', '#667a82'].map((c) => std({ color: c, flatShading: true, roughness: 1 })), snow = std({ color: '#e9eef2', flatShading: true, roughness: 0.9 });
    for (let i = 0; i < 26; i++) { const a = -0.15 * Math.PI + (i / 25) * 1.3 * Math.PI, r = 600 + R() * 300, h = 160 + R() * 220, rad = 160 + R() * 160;
      const x = Math.cos(a) * r, z = 40 + Math.sin(a) * r; if (z < 120) continue;
      const g = new THREE.ConeGeometry(rad, h, 7 + Math.floor(R() * 4), 3); const P = g.attributes.position; for (let k = 0; k < P.count; k++) if (P.getY(k) < h / 2 - 1) { P.setX(k, P.getX(k) * (0.8 + R() * 0.4)); P.setZ(k, P.getZ(k) * (0.8 + R() * 0.4)); } g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats[i % 3]); m.position.set(x, h / 2 - 40, z); m.rotation.y = R() * 6; scene.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.28, h * 0.28, 7, 1), snow); cap.position.set(x, h - 40 - h * 0.14 + 0.5, z); cap.rotation.y = m.rotation.y; scene.add(cap); } }
  // per frame: water flow, the pee tint (a yellow front travelling down from a source), the flood (a raised foaming hump)
  w.set = (t, o = {}) => {
    T.flow.offset.set(0, -t * 1.35); w.fall.material.map.offset.set(0, t * 2.4); w.spring.material.map.offset.set(0, t * 2.8); w.pool.material.map.offset.set(t * 0.05, -t * 0.3);
    const g = w.water.geometry, Cc = g.attributes.color, Y = new THREE.Color('#f5d43c'), Wh = new THREE.Color('#ffffff'), Bl = new THREE.Color('#79c6e0'), cc = new THREE.Color();
    for (let i = 0; i < Cc.count; i++) { const z = w.wRows[Math.floor(i / 7)]; cc.copy(Bl);
      for (const p of o.pee || []) { const front = p.z + (t - p.t0) * (p.v || 9); if (t > p.t0 && z > p.z - 1 && z < front) { const k = clamp((t - p.t0) * 1.5) * (p.k ?? 0.85) * (p.t1 && t > p.t1 ? clamp(1 - (t - p.t1) * 0.8) : 1); cc.lerp(Y, k); } }
      if (o.flood) { const d = (z - o.flood.z) / 6; if (d > -3 && d < 1) cc.lerp(Wh, clamp(1 - Math.abs(d + 1) / 2) * 0.9); }
      Cc.setXYZ(i, cc.r, cc.g, cc.b); }
    Cc.needsUpdate = true;
    // the flood: lift the ribbon near the front; the dammed lake behind the dam
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const j = Math.floor(i / 7), k = i % 7, z = w.wRows[j], u = k / 6 - 0.5; let lift = 0, wid = 1;
      if (o.flood) { const d = z - o.flood.z; lift = d < 0 && d > -o.flood.len ? o.flood.h * (1 - Math.pow(Math.abs(d + 4) / o.flood.len, 2) * 0.6) * smooth(-o.flood.len, -o.flood.len + 8, d) : d >= 0 && d < 5 ? o.flood.h * (1 - d / 5) : 0; wid = 1 + lift * 0.18; }
      if (o.lake && z < DAM.z && z > DAM.z - 24) { lift = Math.max(lift, o.lake * smooth(DAM.z - 24, DAM.z - 14, z)); wid = Math.max(wid, 1 + o.lake * 0.12); }
      if (o.dry && z > DAM.z && (!o.flood || z > o.flood.z + 5)) lift = -0.55;
      const half = (z < POOL.z + 3 ? 7.5 : CW * 1.05) * wid; P.setXYZ(i, xc(z) + u * 2 * half, waterY(z) + lift * Math.max(0, 1 - Math.abs(u * 2) ** 4), z); }
    P.needsUpdate = true; g.computeVertexNormals();
  };
  return w;
}

// ---------------- props ----------------
export function mats() {
  const T = texs();
  return { bark: std({ map: T.bark, color: '#ffffff', roughness: 0.95 }), wood: std({ map: T.wood, color: '#ffffff', roughness: 0.8 }), end: std({ map: T.endgrain, roughness: 0.85 }),
    staves: std({ map: T.staves, roughness: 0.75 }), iron: std({ color: '#2b2b2e', roughness: 0.45, metalness: 0.75 }), brass: std({ color: '#d9a531', roughness: 0.28, metalness: 0.9, emissive: '#3a2600', emissiveIntensity: 0.2 }),
    stone: std({ map: T.rock, color: '#c9bfae', roughness: 0.92 }), dark: std({ color: '#2a1a0e', roughness: 1 }) };
}
// a log along +z, length L, radius r, centred at the origin. hollow: a bore (dark) shows in the end caps
export function logMesh(L, r, M, hollow = false) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, L, 18, 1, true), M.bark); body.rotation.x = Math.PI / 2; body.material.map.repeat?.set(1, 1); g.add(body);
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(hollow ? new THREE.RingGeometry(r * 0.38, r, 18) : new THREE.CircleGeometry(r, 18), M.end); cap.position.z = s * L / 2; cap.rotation.y = s > 0 ? 0 : Math.PI; g.add(cap);
    if (hollow) { const bore = new THREE.Mesh(new THREE.CircleGeometry(r * 0.38, 14), M.dark); bore.position.z = s * (L / 2 - 0.6); bore.rotation.y = s > 0 ? 0 : Math.PI; g.add(bore); } }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// a split log (a U channel, open on top) along +z: bark outside, pale wood inside; .water (a strip, scaled along z by .fill(0..1) from the top end -z)
export function splitLog(L, r, M) {
  const g = new THREE.Group();
  const out = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 16, 1, true, -Math.PI / 2, Math.PI), M.bark); out.rotation.x = Math.PI / 2; g.add(out);
  const inn = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, L, 16, 1, true, -Math.PI / 2, Math.PI), M.wood); inn.material = M.wood.clone(); inn.material.side = THREE.BackSide; inn.rotation.x = Math.PI / 2; g.add(inn);
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, 0.08, L), M.wood); rim.position.set(s * r * 0.86, 0, 0); g.add(rim);
    const cap = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 12, 1, Math.PI, Math.PI), M.end); cap.position.z = s * L / 2; cap.rotation.y = s > 0 ? 0 : Math.PI; if (s < 0) cap.rotation.z = 0; g.add(cap); }
  const wm = new THREE.MeshStandardMaterial({ map: texs().flow, color: '#86cde4', roughness: 0.1, emissive: '#1d5f7a', emissiveIntensity: 0.2 });
  const wg = new THREE.PlaneGeometry(r * 1.25, 1); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, 0.5);
  g.water = new THREE.Mesh(wg, wm); g.water.position.set(0, -r * 0.3, -L / 2); g.add(g.water);
  g.fill = (k, tint) => { g.water.visible = k > 0.001; g.water.scale.z = Math.max(1e-3, k * L); if (tint) wm.color.set(tint); };
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o !== g.water; o.receiveShadow = true; } });
  return g;
}
// an X trestle (two crossed poles, seen from the line's axis) of height h under a log at its top
export function trestle(h, M) {
  const g = new THREE.Group(), r = 0.22, L = h * 1.45;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), M.bark); p.rotation.z = s * 0.78; p.position.y = h * 0.5; g.add(p);
    const p2 = p.clone(); p2.position.z = 0.6; g.add(p2); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return g;
}
// an iron band round a log of radius r
export function ringMesh(r, M) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.55, 22, 1, true), M.iron); m.material = M.iron.clone(); m.material.side = THREE.DoubleSide; m.rotation.x = Math.PI / 2; m.castShadow = true; return m; }
// a barrel (staves, three iron bands) of height h, radius r, origin at its base; the lid (with the air hole) is .lid, positioned on top
export function barrel(h, r, M) {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(r * (0.86 + 0.14 * Math.sin(Math.PI * u)), u * h)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), M.staves); body.material = M.staves.clone(); body.material.side = THREE.DoubleSide; g.add(body);
  for (const u of [0.1, 0.5, 0.9]) { const rr = r * (0.86 + 0.14 * Math.sin(Math.PI * u)) + 0.04; const b = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.32, 28, 1, true), M.iron); b.material = M.iron.clone(); b.material.side = THREE.DoubleSide; b.position.y = u * h; g.add(b); }
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 24), M.wood); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.25; g.add(bot);
  { const sh = new THREE.Shape(); sh.absarc(0, 0, r * 0.9, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(-r * 0.4, 0, r * 0.17, 0, Math.PI * 2, true); sh.holes.push(hole);
    const lg = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false, curveSegments: 28 }); lg.rotateX(-Math.PI / 2);
    const lt = texs().wood.clone(); lt.repeat.set(0.35, 0.35); lt.needsUpdate = true;
    g.lid = new THREE.Mesh(lg, [std({ map: lt, color: '#a87a48' }), std({ color: '#6a4426' })]); g.lid.position.y = h - 0.32; g.add(g.lid);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.17, 0.07, 8, 20), M.iron); rim.rotation.x = Math.PI / 2; rim.position.set(-r * 0.4, 0.23, 0); g.lid.add(rim);
    g.holeAt = v3(-r * 0.4, h - 0.1, 0); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// the brass tap: a short body along +z (its inlet at the origin), the spout down, a lever on top
export function tap(M) {
  const g = new THREE.Group(), b = M.brass;
  const add = (geo, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, b); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 16), 0, 0, 0.25, Math.PI / 2);          // the collar on the log end
  add(new THREE.CylinderGeometry(0.22, 0.22, 1.0, 14), 0, 0, 0.9, Math.PI / 2);          // the body
  add(new THREE.SphereGeometry(0.3, 14, 10), 0, 0, 1.4);
  add(new THREE.CylinderGeometry(0.18, 0.2, 0.8, 14), 0, -0.45, 1.45);                     // the spout
  g.lever = new THREE.Group(); g.lever.position.set(0, 0.25, 1.4); g.add(g.lever);
  const lv = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.0, 10), b); lv.position.y = 0.45; g.lever.add(lv);
  const kb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), b); kb.position.y = 0.95; g.lever.add(kb);
  g.spout = v3(0, -0.9, 1.45);
  return g;
}
// the wooden bucket (staves, two bands, a rope handle), origin at its base centre
export function bucket(M, h = 1.55, r = 0.78) {
  const g = new THREE.Group(), pts = [new THREE.Vector2(r * 0.8, 0), new THREE.Vector2(r, h)];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), M.staves); body.material = M.staves.clone(); body.material.side = THREE.DoubleSide; g.add(body);
  for (const u of [0.18, 0.82]) { const rr = lerp(r * 0.8, r, u) + 0.03; const bd = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.16, 24, 1, true), M.iron); bd.position.y = u * h; g.add(bd); }
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 20), M.wood); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.12; g.add(bot);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, 0.06, 6, 20, Math.PI), std({ color: '#b08a55' })); hd.position.y = h; g.add(hd); g.handle = hd;
  g.water = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 20), std({ map: texs().flow, color: '#86cde4', roughness: 0.1, emissive: '#1d5f7a', emissiveIntensity: 0.2 })); g.water.rotation.x = -Math.PI / 2; g.add(g.water);
  g.level = (k) => { g.water.visible = k > 0.02; g.water.position.y = 0.15 + k * (h - 0.35); g.water.scale.setScalar(lerp(0.8, 1, k)); };
  g.h = h; g.r = r;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// the wooden mug, origin at its base
export function mug(M) {
  const g = new THREE.Group(), r = 0.36, h = 0.75;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 16, 1, true), M.staves); body.material = M.staves.clone(); body.material.side = THREE.DoubleSide; body.position.y = h / 2; g.add(body);
  for (const y of [0.15, 0.6]) { const bd = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.025, r + 0.025, 0.08, 16, 1, true), M.iron); bd.position.y = y; g.add(bd); }
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 16), M.wood); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.04; g.add(bot);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12, Math.PI), M.wood); hd.rotation.z = -Math.PI / 2; hd.position.set(r + 0.02, h * 0.5, 0); g.add(hd);
  g.juice = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 16), std({ color: '#e9c24a', roughness: 0.2, emissive: '#6a4a00', emissiveIntensity: 0.25 })); g.juice.rotation.x = -Math.PI / 2; g.juice.position.y = h * 0.82; g.add(g.juice);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// the hand auger: a T handle (along x) on a shaft down -y ending in a spiral bit; origin at the handle's middle
export function auger(M) {
  const g = new THREE.Group();
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.6, 10), M.wood); hd.rotation.z = Math.PI / 2; g.add(hd);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), M.iron); sh.position.y = -1.1; g.add(sh);
  const pts = []; for (let i = 0; i <= 60; i++) { const a = i * 0.6; pts.push(v3(Math.cos(a) * 0.16, -2.2 - i * 0.022, Math.sin(a) * 0.16)); }
  const bit = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.045, 5), M.iron); g.add(bit);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.tipLen = 3.5;
  return g;
}
// a liquid arc (pee, a leak, the spring's trickle): a tube along a ballistic path; .set(from, vel, dur, on)
export function stream(color = '#f2cf3a', r = 0.07, o = {}) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color, roughness: 0.15, emissive: o.emissive || '#6a4a00', emissiveIntensity: o.ei ?? 0.35 }));
  m.frustumCulled = false; m.visible = false;
  m.set = (from, vel, dur = 0.5, floorY = -1e9, tt = 0) => { const pts = []; const n = 16; for (let i = 0; i <= n; i++) { const a = (i / n) * dur, p = from.clone().addScaledVector(vel, a); p.y -= 0.5 * 40 * a * a;
      p.x += 0.04 * Math.sin(tt * 30 + i) * (i / n); if (p.y < floorY) { p.y = floorY; pts.push(p); break; } pts.push(p); }
    if (pts.length < 2) { m.visible = false; return null; }
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 6); m.visible = true; return pts[pts.length - 1]; };
  return m;
}
// the dam: vertical boards across the creek at DAM.z (+ the prop: a log braced on its downstream face). .boards (each), .prop
export function dam(M) {
  const g = new THREE.Group(), x0 = xc(DAM.z) - CW - 1.5, x1 = xc(DAM.z) + CW + 1.5, n = 11, bw = (x1 - x0) / n, gy = ground(xc(DAM.z), DAM.z);
  const pl = std({ map: texs().wood, color: '#b98a56' }); g.boards = [];
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * bw, gy0 = ground(x, DAM.z); const b = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.96, 5.6, 0.35), pl); b.position.set(x, Math.min(gy0, gy + 1.2) + 2.3, DAM.z); b.castShadow = b.receiveShadow = true; b.userData.p0 = b.position.clone(); g.add(b); g.boards.push(b); }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, x1 - x0 + 1, 10), M.bark); rail.rotation.z = Math.PI / 2; rail.position.set((x0 + x1) / 2, gy + 4.2, DAM.z + 0.5); rail.castShadow = true; g.add(rail); g.rail = rail; rail.userData.p0 = rail.position.clone();
  g.propBase = v3(xc(DAM.z) + 2.8, ground(xc(DAM.z) + 2.8, DAM.z + 6), DAM.z + 6); g.propTop = v3(xc(DAM.z) + 2.8, gy + 4.0, DAM.z + 0.7);
  const L = g.propBase.distanceTo(g.propTop); g.prop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, L, 10), M.bark); g.prop.castShadow = true; g.add(g.prop);
  g.setProp = (a, b) => { g.prop.position.copy(a).add(b).multiplyScalar(0.5); g.prop.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); };
  g.setProp(g.propBase, g.propTop);
  return g;
}
export { smooth, lerp, clamp, R1 };
