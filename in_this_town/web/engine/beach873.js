// ep873 (remake of Liam3d's "How a Hole on a Beach Becomes a Bunker", YouTube Short IKG9Hm8BfnM): the set kit.
// A beach diorama cut open at z = 0 (the camera stands at z > 0): the sea at +x, the beach rising to a dune plateau at -x, the
// supply camp further inland. The cut shows the foxhole, the bunker, its tunnel and the sea in section, as the reference does.
// Exterior shots switch the cut off (world.setCut(false)): the ground and the sea run on past z = 0, the bunker gets its front wall.
//   loadSet873()        the models (Polyfork, web/assets/polyfork, credits in LICENCE_ep873.md; the Sketchfab destroyer, models/sf873_destroyer)
//   world(scene, ren)   ground (a heightfield + the cut face), sea, foxhole pit, bunker (thin lookout / thick hideout), sand mound,
//                       tunnel, camp, dune grass, ships, clouds; .set*(...) per frame
// Units: studs (S = 3.4 a metre). Sea level 0 at low tide; the plateau at PAD.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, lerp, clamp, smooth } from './core.js';
import { canvasTex } from './props.js';
import { clouds } from './atmos.js';

export const S = 3.4;
export const PAD = 9;                         // the dune plateau's height
export const FH = { x: 8, zb: 3.2, zt: 5.6, wb: 1.7, wt: 4.2, d: 5.2 };   // the foxhole: centre x, bottom / top half-depth in z, half-width in x, depth
export const B = { x0: -40, x1: -32.6, z0: -9, z1: 0, y0: PAD + 0.4, y1: PAD + 6.4, T: 5, t: 0.7 };   // the bunker's room (inside) and wall thicknesses
export const W1 = { y0: B.y0 + 3.0, y1: B.y0 + 4.4, z0: -6, z1: -3 };       // the first window: the seaward wall (+x)
export const W2 = { y0: B.y0 + 3.0, y1: B.y0 + 4.4, x0: -36.6, x1: -34.0 }; // the sideways one: the back wall (-z), down the beach
export const FIN = { x0: B.x1 + B.T - 2.6, x1: B.x1 + B.T, z0: B.z0 - B.T - 7.5, z1: B.z0 - B.T };   // the thick wing wall that hides it from the sea
export const TUN = { x0: -86, x1: -37.5, f: 1, c: 7, z: -5, sb: [-40, -37.5], sc: [-86, -83.5] };   // the tunnel: x range, floor, ceiling, depth; the shafts
export const CAMP = { x: -100, z: -16 };
export const HIGH_TIDE = 6.5;

const PF = new Map();
export const PF873 = ['medium-tank-65da6b', 'infantry-landing-craft-3a45c5', 'mine-cart-94bd76', 'mine-rail-track-9532dd', 'tripod-machine-gun-80f906',
  'playing-card-f2f787', 'card-deck-box-531a03', 'military-cargo-truck-652f66', 'herring-gull-base', 'bread-loaf-0e0ab5', 'marram-grass-tuft-8c7a99',
  'soldiers-tent-4bd5b9', 'commander-s-tent-c8b8b5', 'wooden-crate-e46521', 'cargo-crate-696892', 'shovel-997c4d', 'barrel-aadc94', 'beach-flag-pole-2bf334',
  'fuel-tank-3a0111', 'rustic-wooden-ladder-a40b5f', 'net-pile-0bd489'];
let SHIP = null;
export async function loadSet873() {
  const ldr = new GLTFLoader();
  await Promise.all(PF873.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g); }));
  SHIP = (await ldr.loadAsync('/web/assets/models/sf873_destroyer/model.glb')).scene;
}
export const pfClips = (id) => PF.get(id).animations;
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}
// one InstancedMesh per material of a Polyfork model (its meshes merged in the model's frame), placed by a list [{x,y,z,ry,s}]
export function pfInstanced(id, list, scale = 1) {
  const src = PF.get(id).scene; src.updateMatrixWorld(true);
  const byMat = new Map();
  src.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); if (g.attributes.color && g.attributes.color.itemSize !== 3) { const c = g.attributes.color, n = c.count, a3 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a3[i * 3] = c.getX(i); a3[i * 3 + 1] = c.getY(i); a3[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(a3, 3)); } if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(g.index ? g.toNonIndexed() : g); });
  const grp = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [mat, gs] of byMat) {
    const im = new THREE.InstancedMesh(mergeGeometries(gs), mat, list.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    list.forEach((p, i) => { M.compose(v3(p.x, p.y || 0, p.z), q.setFromAxisAngle(v3(0, 1, 0), p.ry || 0), v3(1, 1, 1).multiplyScalar(S * scale * (p.s || 1))); im.setMatrixAt(i, M); });
    grp.add(im);
  }
  return grp;
}

// ---------------- the ground ----------------
const sm = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// the beach's profile along x (the shore runs along z)
export function profile(x) {
  if (x >= 30) return -1 - Math.min(13, (x - 30) * 0.22);
  if (x >= -16) return lerp(3, -1, (x + 16) / 46);
  if (x >= -26) return 3 + (PAD - 3) * sm(-16, -26, x);
  return PAD;
}
// dunes on the plateau (none on the sight line down the beach: x > -50 is open)
const DUNES = [[-66, -1, 12, 10], [-64, -36, 13, 11], [-60, -84, 15, 10], [-64, -140, 17, 12], [-126, -14, 15, 11], [-104, -66, 17, 12], [-140, -54, 18, 13], [-56, -200, 18, 11], [-120, -130, 20, 12]];
const dune = (x, z) => { let h = 0; for (const [cx, cz, r, hh] of DUNES) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1) h = Math.max(h, hh * (1 - d * d) ** 2); } return h; };
const ripple = (x, z) => 0.06 * Math.sin(x * 0.9 + z * 0.35) + 0.04 * Math.sin(x * 0.37 - z * 0.8);
export function groundS(x, z) {   // the static ground
  let y = profile(x);
  if (x < -18) y += dune(x, z);
  if (x < 30 && x > -16) y += ripple(x, z) * clamp((x + 16) / 6) * clamp((30 - x) / 4);
  // the camp's yard is flat
  if (x < -86 && x > -116 && z > -34) y = lerp(y, PAD, clamp(1 - Math.max(0, Math.hypot(x - CAMP.x, (z - CAMP.z) * 0.8) - 14) / 6));
  return y;
}
// the foxhole: a frustum dug into the beach, open on the cut face; d (0..1) its depth (the walls slide back in as d drops)
export function pitDip(x, z, d) {
  if (d <= 0 || z < -FH.zt - 0.3 || Math.abs(x - FH.x) > FH.wt + 0.3) return 0;
  const az = Math.abs(z) < 0 ? 0 : -z;   // z <= 0 here
  const fx = clamp((Math.abs(x - FH.x) - FH.wb) / (FH.wt - FH.wb)), fz = clamp((az - FH.zb) / (FH.zt - FH.zb));
  return FH.d * d * (1 - Math.max(fx, fz));
}

function sandTex() {
  const t = canvasTex(512, 512, (c) => {
    const r = rng(5); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) { const s = 0.6 + r() * 1.8; c.fillStyle = r() < 0.5 ? 'rgba(150,120,80,0.22)' : 'rgba(255,250,235,0.35)'; c.fillRect(r() * 512, r() * 512, s, s); }
    c.strokeStyle = 'rgba(150,118,80,0.10)'; c.lineWidth = 3;
    for (let k = 0; k < 18; k++) { c.beginPath(); const y0 = k * 28 + r() * 10; for (let x = 0; x <= 512; x += 8) c.lineTo(x, y0 + 6 * Math.sin(x / 512 * Math.PI * 4 + k)); c.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function strataTex() {   // the cut face of the sand: soft bands, wavy layer lines, shells and pebbles (world uv: u = x / 40, v = (y + 30) / 60)
  const t = canvasTex(512, 1024, (c) => {
    const r = rng(9), H = 1024, py = (y) => (1 - (y + 30) / 60) * H;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e4c48c'); g.addColorStop(0.35, '#d6b27a'); g.addColorStop(0.7, '#c39d66'); g.addColorStop(1, '#a8834f');
    c.fillStyle = g; c.fillRect(0, 0, 512, H);
    for (let k = 0; k < 46; k++) { const y0 = py(28 - k * 1.25) , a = 0.08 + r() * 0.12; c.strokeStyle = `rgba(${r() < 0.5 ? '120,90,55' : '250,235,200'},${a})`; c.lineWidth = 2 + r() * 5;
      c.beginPath(); for (let x = 0; x <= 512; x += 8) c.lineTo(x, y0 + 7 * Math.sin(x / 512 * Math.PI * 2 * 2 + k * 1.7) + 3 * Math.sin(x / 512 * Math.PI * 2 * 5 + k)); c.stroke(); }
    for (let i = 0; i < 900; i++) { const s = 1 + r() * 2.5; c.fillStyle = ['rgba(110,85,55,0.5)', 'rgba(255,248,230,0.6)', 'rgba(160,130,95,0.5)'][i % 3]; c.beginPath(); c.ellipse(r() * 512, r() * H, s, s * 0.7, r() * 3, 0, 7); c.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t;
}
export function concreteTex(tint = '#a9adb0') {
  const t = canvasTex(512, 512, (c) => {
    const r = rng(14); c.fillStyle = tint; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) { const s = 1 + r() * 3; c.fillStyle = r() < 0.5 ? 'rgba(80,84,88,0.10)' : 'rgba(255,255,255,0.10)'; c.fillRect(r() * 512, r() * 512, s, s); }
    c.fillStyle = 'rgba(60,62,66,0.18)'; for (let y = 0; y < 512; y += 128) c.fillRect(0, y, 512, 2);   // board lines
    for (let y = 64; y < 512; y += 128) for (let x = 32; x < 512; x += 128) { c.fillStyle = 'rgba(120,40,40,0.55)'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }   // form-tie dots
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function plankTex2() {
  const t = canvasTex(256, 256, (c) => {
    const r = rng(3); c.fillStyle = '#b07a45'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) { c.fillStyle = `rgba(90,55,25,${0.35 + r() * 0.2})`; c.fillRect(0, y, 256, 2); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(120,75,35,${0.2 + r() * 0.2})`; c.fillRect(r() * 256, y + 4 + r() * 24, 20 + r() * 60, 1); } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function rippleNormal() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), R = rng(12);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const x = R() * 256, y = R() * 256, r = 6 + R() * 26; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(255,255,255,${0.15 + R() * 0.2})`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + dx, y + dy, r * 1.8, r, 0, 0, 7); g.fill(); } }
  const w = 256, src = g.getImageData(0, 0, w, w).data, o = document.createElement('canvas'); o.width = o.height = w; const og = o.getContext('2d'), out = og.createImageData(w, w);
  const H = (x, y) => src[(((y + w) % w) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 2, dy = (H(x, y + 1) - H(x, y - 1)) * 2, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255; }
  og.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// grid coordinates: fine where things happen
function axis(spans) { const a = []; for (const [x0, x1, st] of spans) for (let x = x0; x < x1 - 1e-6; x += st) a.push(+x.toFixed(4)); a.push(spans[spans.length - 1][1]); return a; }

// a box mesh from min/max corners
export function boxMesh(x0, x1, y0, y1, z0, z1, mat) { const g = new THREE.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)); const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; return m; }
// world-scaled uvs on a box (so textures keep their size on any box)
function worldUV(mesh, sc = 1 / 8) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv; mesh.updateMatrixWorld(true);
  for (let i = 0; i < P.count; i++) { const p = v3(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(mesh.matrixWorld), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
    if (ny > 0.5) UV.setXY(i, p.x * sc, p.z * sc); else if (nx > 0.5) UV.setXY(i, p.z * sc, p.y * sc); else UV.setXY(i, p.x * sc, p.y * sc); }
  UV.needsUpdate = true; return mesh;
}

export function world(scene) {
  const W = { g: new THREE.Group() }; scene.add(W.g);
  const add = (m) => { W.g.add(m); return m; };
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex(), vertexColors: true, roughness: 0.96 });
  const strataMat = new THREE.MeshStandardMaterial({ map: strataTex(), roughness: 0.97 });
  W.sandMat = sandMat; W.strataMat = strataMat;
  // --- the heightfield
  const XS = axis([[-300, -130, 4], [-130, 3, 1], [3, 13.2, 0.25], [13.2, 60, 1], [60, 240, 6]]);
  const ZS = axis([[-900, -220, 10], [-220, -40, 2], [-40, -8, 1], [-8, 0, 0.25], [0, 40, 1], [40, 360, 8]]);
  const nx = XS.length, nz = ZS.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  const cS = new THREE.Color(), dry = new THREE.Color('#f0d9a6'), wet = new THREE.Color('#c9a774'), dark = new THREE.Color('#b8955f'), grassy = new THREE.Color('#d9cf95');
  W.pitIdx = []; W.shaftIdx = { b: [], c: [] };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = XS[i], z = ZS[j], k = j * nx + i, y = groundS(x, z);
    pos.set([x, y, z], k * 3); uv.set([x / 9, z / 9], k * 2);
    const wetK = clamp((x - 10) / 10) * (1 - clamp((x - 34) / 4)); cS.copy(dry).lerp(wet, wetK); if (x > 34) cS.copy(dark);
    if (x < -20) cS.lerp(grassy, clamp(dune(x, z) / 8) * 0.5);
    col.set([cS.r, cS.g, cS.b], k * 3);
    if (Math.abs(x - FH.x) < FH.wt + 0.6 && z > -FH.zt - 0.6 && z <= 0) W.pitIdx.push(k);
    if (x >= TUN.sb[0] - 0.01 && x <= TUN.sb[1] + 0.01 && z >= TUN.z - 0.01 && z <= 0) W.shaftIdx.b.push(k);
    if (x >= TUN.sc[0] - 0.01 && x <= TUN.sc[1] + 0.01 && z >= TUN.z - 0.01 && z <= 0) W.shaftIdx.c.push(k);
  }
  const idx = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  W.ground = add(new THREE.Mesh(gg, sandMat)); W.ground.receiveShadow = true; W.ground.castShadow = true;
  W.XS = XS; W.ZS = ZS; W.nx = nx;
  W.lastPit = -1; W.lastShaft = '';
  W.setPit = (d) => {   // the foxhole's depth 0..1
    d = Math.round(d * 400) / 400; if (d === W.lastPit) return; W.lastPit = d;
    const P = gg.attributes.position;
    for (const k of W.pitIdx) { const x = P.getX(k), z = P.getZ(k); P.setY(k, groundS(x, z) - pitDip(x, z, d)); }
    P.needsUpdate = true; gg.computeVertexNormals();
    W.buildFront();
  };
  W.setShafts = (b, c) => {   // the tunnel's shafts at both ends open (true) or not
    const key = `${b}${c}`; if (key === W.lastShaft) return; W.lastShaft = key;
    const P = gg.attributes.position;
    for (const k of W.shaftIdx.b) P.setY(k, b ? TUN.f : groundS(P.getX(k), P.getZ(k)));
    for (const k of W.shaftIdx.c) P.setY(k, c ? TUN.f : groundS(P.getX(k), P.getZ(k)));
    P.needsUpdate = true; gg.computeVertexNormals();
  };
  // --- the cut face (z = 0): columns from y = -30 up to the ground, with the tunnel's hole
  const fX = XS.filter((x) => x >= -300 && x <= 240);
  const frontGeo = new THREE.BufferGeometry(); const fpos = new Float32Array(fX.length * 2 * 6 * 3); frontGeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  frontGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(fX.length * 2 * 6 * 2), 2));
  W.front = add(new THREE.Mesh(frontGeo, strataMat)); W.front.receiveShadow = false; W.front.frustumCulled = false;
  const inTun = (x) => x > TUN.x0 + 1e-3 && x < TUN.x1 - 1e-3;
  const ceilAt = (x) => (x <= TUN.sc[1] || x >= TUN.sb[0] ? groundS(x, 0) : TUN.c);
  W.ceilAt = ceilAt;
  W.buildFront = () => {
    const P = frontGeo.attributes.position, UV = frontGeo.attributes.uv; let k = 0;
    const quad = (xa, xb, ya0, ya1, yb0, yb1) => { for (const [x, y] of [[xa, ya0], [xb, yb0], [xb, yb1], [xa, ya0], [xb, yb1], [xa, ya1]]) { P.setXYZ(k, x, y, 0); UV.setXY(k, x / 40, (y + 30) / 60); k++; } };
    const top = (x) => groundS(x, 0) - pitDip(x, 0, W.lastPit < 0 ? 0 : W.lastPit);
    for (let i = 0; i < fX.length - 1; i++) {
      const xa = fX[i], xb = fX[i + 1], xm = (xa + xb) / 2;
      if (inTun(xm)) { quad(xa, xb, -30, TUN.f, -30, TUN.f); const ca = ceilAt(xa), cb = ceilAt(xb); if (Math.max(top(xa) - ca, top(xb) - cb) > 0.01) quad(xa, xb, ca, top(xa), cb, top(xb)); }
      else quad(xa, xb, -30, top(xa), -30, top(xb));
    }
    frontGeo.setDrawRange(0, k); P.needsUpdate = true; UV.needsUpdate = true; frontGeo.computeVertexNormals();
  };
  W.buildFront();
  // --- the sea: a big flat surface (opaque), its cut face from the sea floor up to the surface, foam on the shore
  { const wn = rippleNormal(); wn.repeat.set(60, 60); W.wn = wn;
    W.seaMat = new THREE.MeshStandardMaterial({ color: '#2a86c8', roughness: 0.12, metalness: 0.08, normalMap: wn, normalScale: new THREE.Vector2(0.45, 0.45), emissive: '#0b3f6a', emissiveIntensity: 0.32, transparent: true, opacity: 0.74 });   // see-through, so the hedgehogs and poles show under the high tide (depth-written: no sorting smear)
    const sg = new THREE.PlaneGeometry(6000, 6000, 1, 1); sg.rotateX(-Math.PI / 2); sg.translate(3000 - 40, 0, 0);
    W.sea = add(new THREE.Mesh(sg, W.seaMat)); W.sea.receiveShadow = true;
    // its cut face: lighter, with depth shading (vertex colours)
    const xs = XS.filter((x) => x >= -20), n = xs.length, sp = new Float32Array(n * 6 * 3), sc = new Float32Array(n * 6 * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3)); g.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    W.seaFront = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#2a7fb8', emissiveIntensity: 0.25 }))); W.seaFront.frustumCulled = false;
    const cTop = new THREE.Color('#5cc3ec'), cDeep = new THREE.Color('#1c5f9a');
    W.setSea = (L) => {
      W.sea.position.y = L; let k = 0; const P = g.attributes.position, C = g.attributes.color;
      for (let i = 0; i < n - 1; i++) { const xa = xs[i], xb = Math.min(xs[i + 1], 2000), ya = Math.min(L, groundS(xa, 0)), yb = Math.min(L, groundS(xb, 0)); if (ya >= L - 1e-3 && yb >= L - 1e-3) continue;
        for (const [x, y] of [[xa, ya], [xb, yb], [xb, L], [xa, ya], [xb, L], [xa, L]]) { P.setXYZ(k, x, y, 0.002); const c = cTop.clone().lerp(cDeep, clamp((L - y) / 14)); C.setXYZ(k, c.r, c.g, c.b); k++; } }
      g.setDrawRange(0, k); P.needsUpdate = true; C.needsUpdate = true; g.computeVertexNormals();
      W.seaL = L;
    };
    W.flow = (t) => { wn.offset.set(t * 0.012, -t * 0.02); };
    // shore foam: cut-out white bands that lap at the waterline (alphaTest: opaque, no blending)
    const ft = canvasTex(512, 64, (c) => { const r = rng(8); c.clearRect(0, 0, 512, 64); c.fillStyle = '#ffffff'; for (let i = 0; i < 520; i++) { c.beginPath(); c.ellipse(r() * 512, 20 + r() * 28 * r(), 4 + r() * 14, 2 + r() * 4, 0, 0, 7); c.fill(); } c.fillRect(0, 22, 512, 6); });
    ft.wrapS = THREE.RepeatWrapping; ft.repeat.set(24, 1);
    const fm = new THREE.MeshStandardMaterial({ map: ft, alphaTest: 0.5, roughness: 0.8, emissive: '#ffffff', emissiveIntensity: 0.25 });
    W.foam = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1200), fm); m.rotation.x = -Math.PI / 2; m.position.z = -600 + 300; m.receiveShadow = true; m.userData.noAO = true; add(m); return m; });
    W.setFoam = (L, t) => { const xs0 = shoreX(L); W.foam.forEach((m, i) => { const ph = ((t * 0.18 + i / 3) % 1); m.position.set(xs0 + 0.6 + ph * 9 - 1.2, Math.max(L, groundS(xs0 + ph * 9, 0)) + 0.04 + 0.01 * i, -600 + 300); }); };
  }
  // the shore line for a sea level
  function shoreX(L) { let a = -26, b = 60; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (profile(m) > L) a = m; else b = m; } return (a + b) / 2; }
  W.shoreX = shoreX;
  // --- the dune grass (Polyfork marram tufts, instanced), not on the beach's flat, the bunker's pad, the sight line or the camp's yard
  { const list = [], r = rng(31);
    for (let i = 0; i < 2600; i++) { const x = -18 - Math.pow(r(), 0.8) * 200, z = 30 - r() * 380; const y = groundS(x, z);
      if (x > -50 && x < -20 && z > -30 && z < 12) continue;            // the bunker's pad (its own grass comes with the mound)
      if (x > -50 && z < -14 && z > -230 && r() < 0.75) continue;         // keep the sight line down the beach open-ish
      if (Math.abs(x - CAMP.x) < 22 && z > -36 && z < 8) continue;
      if (x > -86 && x < -40 && z > -47 && z < -29) continue;            // the dash across the open sand
      if (x > TUN.sc[0] - 3 && x < TUN.sc[1] + 3 && z > -8 && z < 4) continue;
      if (dune(x, z) < 0.5 && r() < 0.6) continue;
      list.push({ x, y: y - 0.1, z, ry: r() * 6.3, s: 0.9 + r() * 0.9 }); }
    W.grass = add(pfInstanced('marram-grass-tuft-8c7a99', list)); }
  // --- the camp: tents, crates, barrels, a truck, the flag
  { const C = new THREE.Group(); W.camp = add(C);
    const put = (id, x, z, ry = 0, s = 1) => C.add(pf(id, { x, y: groundS(x, z), z, ry, s }));
    put('soldiers-tent-4bd5b9', -104, -10, 0.2, 1.15); put('soldiers-tent-4bd5b9', -120, -24, -0.3, 1.15); put('commander-s-tent-c8b8b5', -96, -32, 0.6, 1.1);
    put('military-cargo-truck-652f66', -118, -2, 1.3, 1); put('fuel-tank-3a0111', -110, -40, 0.4, 1);
    for (const [x, z, ry, s] of [[-92, -6, 0.3, 1.2], [-93.5, -9.5, 1.0, 1.1], [-90, -14, 0.1, 1.2], [-108, -28, 0.5, 1.3], [-88, -24, 0.9, 1.2]]) put('wooden-crate-e46521', x, z, ry, s);
    for (const [x, z, ry] of [[-96, -2.5, 0.2], [-112, -12, 1.4]]) put('cargo-crate-696892', x, z, ry, 1.0);
    for (const [x, z] of [[-99, -20], [-100.5, -21.5], [-86, -30]]) put('barrel-aadc94', x, z, 0, 1.2);
    put('beach-flag-pole-2bf334', -92, -38, 0, 1.2);
    put('net-pile-0bd489', -84, -40, 0.5, 1.2); }
  // --- clouds
  W.clouds = clouds(scene, { count: 12, y: 260, spread: 1400, size: 40, seed: 6 });
  W.setCut = (on) => { W.front.visible = on; W.seaFront.visible = on; };
  return W;
}

// ---------------- the bunker ----------------
// walls from boxes; window holes by splitting; world-scaled concrete
export function bunker(scene) {
  const K = { g: new THREE.Group() }; scene.add(K.g);
  const conc = new THREE.MeshStandardMaterial({ map: concreteTex(), roughness: 0.9, color: '#ffffff' });
  const concIn = new THREE.MeshStandardMaterial({ map: concreteTex('#9da1a5'), roughness: 0.92, color: '#ffffff' });
  K.conc = conc;
  const mk = (x0, x1, y0, y1, z0, z1, m = conc) => worldUV(boxMesh(x0, x1, y0, y1, z0, z1, m));
  // a wall along an axis with a window: splits the box round [a0,a1] x [w.y0,w.y1] (a: z for an x-wall, x for a z-wall)
  function wallWin(x0, x1, y0, y1, z0, z1, axisZ, a0, a1, wy0, wy1) {
    const g = new THREE.Group();
    g.add(mk(x0, x1, y0, wy0, z0, z1)); g.add(mk(x0, x1, wy1, y1, z0, z1));
    if (axisZ) { g.add(mk(x0, x1, wy0, wy1, z0, a0)); g.add(mk(x0, x1, wy0, wy1, a1, z1)); }
    else { g.add(mk(x0, a0, wy0, wy1, z0, z1)); g.add(mk(a1, x1, wy0, wy1, z0, z1)); }
    return g;
  }
  // the thin lookout: four low walls without a roof (+ its front for exterior shots), window 1 in the seaward wall
  { const t = B.t, L = new THREE.Group(), y0 = PAD, y1 = B.y1;
    L.add(mk(B.x0 - t, B.x0, y0, y1, B.z0 - t, 0));
    L.add(wallWin(B.x1, B.x1 + t, y0, y1, B.z0 - t, 0, true, W1.z0, W1.z1, W1.y0, W1.y1));
    L.add(mk(B.x0, B.x1, y0, y1, B.z0 - t, B.z0));
    K.lookFront = mk(B.x0 - t, B.x1 + t, y0, y1, 0, t); L.add(K.lookFront);
    L.add(mk(B.x0 - t, B.x1 + t, PAD, B.y0, B.z0 - t, 0, concIn));
    K.look = L; K.g.add(L);
    K.lookBox = new THREE.Box3(v3(B.x0 - t, PAD, B.z0 - t), v3(B.x1 + t, y1, 0)); }
  // the thick hideout: walls and roof T thick; window 1 (seaward) and window 2 (back) with plugs; the fin; the floor with the shaft's hatch
  { const T = B.T, H = new THREE.Group(), y0 = PAD, y1 = B.y1, top = B.y1 + T;
    K.wallW = mk(B.x0 - T, B.x0, y0, y1, B.z0 - T, 0); H.add(K.wallW);
    K.wallE = wallWin(B.x1, B.x1 + T, y0, y1, B.z0 - T, 0, true, W1.z0, W1.z1, W1.y0, W1.y1); H.add(K.wallE);
    K.wallB = wallWin(B.x0, B.x1, y0, y1, B.z0 - T, B.z0, false, W2.x0, W2.x1, W2.y0, W2.y1); H.add(K.wallB);
    K.roof = mk(B.x0 - T, B.x1 + T, y1, top, B.z0 - T, 0); H.add(K.roof);
    K.front = mk(B.x0 - T, B.x1 + T, y0, top, 0, T); H.add(K.front);
    K.plug1 = mk(B.x1, B.x1 + T, W1.y0, W1.y1, W1.z0, W1.z1); H.add(K.plug1);
    K.plug2 = mk(W2.x0, W2.x1, W2.y0, W2.y1, B.z0 - T, B.z0); H.add(K.plug2);
    K.fin = mk(FIN.x0, FIN.x1, y0, B.y1 + 1.5, FIN.z0, FIN.z1); H.add(K.fin);
    // the floor slab: whole, or with the hatch to the tunnel open
    K.floorA = mk(B.x0 - T, B.x1 + T, PAD, B.y0, B.z0 - T, 0, concIn); H.add(K.floorA);
    K.floorB = new THREE.Group(); K.floorB.add(mk(TUN.sb[1], B.x1 + T, PAD, B.y0, B.z0 - T, 0, concIn)); K.floorB.add(mk(B.x0 - T, TUN.sb[1], PAD, B.y0, B.z0 - T, TUN.z, concIn)); K.floorB.add(mk(B.x0 - T, TUN.sb[0], PAD, B.y0, TUN.z, 0, concIn)); H.add(K.floorB);
    K.hide = H; K.g.add(H);
    K.box = new THREE.Box3(v3(B.x0 - T, PAD, B.z0 - T), v3(B.x1 + T, top, 0)); K.top = top; }
  // the bulb
  { const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff6dd', emissive: '#ffe7b0', emissiveIntensity: 3 }));
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), new THREE.MeshStandardMaterial({ color: '#222' })); cord.position.y = 0.85;
    K.bulb = new THREE.Group(); K.bulb.add(bulb, cord); K.bulb.position.set((B.x0 + B.x1) / 2 + 0.6, B.y1 - 1.5, -4.0); K.g.add(K.bulb);
    K.light = new THREE.PointLight('#ffd9a0', 0, 22, 1.6); K.light.position.copy(K.bulb.position).add(v3(0, -0.3, 0)); K.light.castShadow = true; K.light.shadow.mapSize.set(1024, 1024); K.light.shadow.bias = -0.002; K.g.add(K.light); }
  return K;
}

// the sand mound that buries the hideout: a heightfield over the plateau, cut at z = 0 round the bunker; grooves keep the windows clear
export function mound(scene, sandMat, strataMat) {
  const M = { g: new THREE.Group() }; scene.add(M.g);
  const T = B.T, bx0 = B.x0 - T - 0.2, bx1 = B.x1 + T + 0.2, bz0 = B.z0 - T - 0.2, top = B.y1 + T;
  const cx = (bx0 + bx1) / 2, cz = -3, R = 30, Hm = 15.5;
  const need = top + 0.9 - PAD;
  const winY = W1.y0 - PAD - 0.35;
  M.h = (x, z, win2) => {
    const r = Math.hypot(x - cx, (z - cz) * 1.05) / R; let m = r < 1 ? Hm * (1 - r * r) ** 1.6 : 0;
    const dx = Math.max(bx0 - x, 0, x - bx1), dz = Math.max(bz0 - z, 0, z - 6); const d = Math.hypot(dx, dz);
    m = Math.max(m, need * (1 - sm(0, 9, d)));
    // window 1's groove (seaward) / window 2's (down the beach)
    if (!win2) { const zc = (W1.z0 + W1.z1) / 2, hw = 1.6 + Math.max(0, x - bx1) * 0.35; if (x > bx1 - 0.3 && Math.abs(z - zc) < hw) m = Math.min(m, winY - Math.max(0, x - bx1) * 0.4); }
    else { const xc = (W2.x0 + W2.x1) / 2, hw = 1.5 + Math.max(0, bz0 - z) * 0.35; if (z < bz0 + 0.3 && Math.abs(x - xc) < hw) m = Math.min(m, winY - Math.max(0, bz0 - z) * 0.4); }
    return Math.max(0, m);
  };
  // the top surface over x cx±R, z -R..R (only where m > 0 shows above the plateau)
  const XS = axis([[cx - R - 1, cx + R + 1, 0.6]]), ZS = axis([[cz - R - 1, 0, 0.6], [0, cz + R + 1, 0.6]]);
  const nx = XS.length, nz = ZS.length, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3);
  const idx = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  M.top = new THREE.Mesh(g, sandMat); M.top.castShadow = M.top.receiveShadow = true; M.g.add(M.top);
  // the cut face: columns from the plateau up to the mound, minus the bunker's section
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nx * 12 * 3), 3)); fg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nx * 12 * 2), 2));
  M.front = new THREE.Mesh(fg, strataMat); M.front.receiveShadow = false; M.front.frustumCulled = false; M.g.add(M.front);
  const c0 = new THREE.Color('#ecd4a0'), c1 = new THREE.Color('#d8cd92');
  M.key = '';
  M.set = (k, win2) => {   // k 0..1: how far it has risen
    k = Math.round(k * 200) / 200; const key = `${k}${win2}`; if (key === M.key) return; M.key = key;
    M.g.visible = k > 0; if (!M.g.visible) return;
    const P = g.attributes.position, C = g.attributes.color;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = XS[i], z = ZS[j], q = j * nx + i, m = M.h(x, z, win2) * k; P.setXYZ(q, x, PAD - 0.25 + m, z); uv.set([x / 9, z / 9], q * 2); const c = c0.clone().lerp(c1, clamp(m / Hm)); C.setXYZ(q, c.r, c.g, c.b); }
    P.needsUpdate = true; C.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.computeVertexNormals();
    const FP = fg.attributes.position, FU = fg.attributes.uv; let q = 0;
    const quad = (xa, xb, ya0, ya1, yb0, yb1) => { if (ya1 - ya0 < 1e-3 && yb1 - yb0 < 1e-3) return; for (const [x, y] of [[xa, ya0], [xb, yb0], [xb, yb1], [xa, ya0], [xb, yb1], [xa, ya1]]) { FP.setXYZ(q, x, y, 0.001); FU.setXY(q, x / 40, (y + 30) / 60); q++; } };
    for (let i = 0; i < nx - 1; i++) { const xa = XS[i], xb = XS[i + 1], ma = PAD + M.h(xa, 0, win2) * k, mb = PAD + M.h(xb, 0, win2) * k;
      if (xa >= bx0 - 0.25 && xb <= bx1 + 0.25) { quad(xa, xb, Math.min(ma, top), ma, Math.min(mb, top), mb); }
      else quad(xa, xb, PAD - 0.05, ma, PAD - 0.05, mb); }
    fg.setDrawRange(0, q); FP.needsUpdate = true; FU.needsUpdate = true; fg.computeVertexNormals();
  };
  // its grass (pops in): tufts on the mound's slopes
  M.grassList = []; { const r = rng(77); for (let i = 0; i < 420; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R * 0.95, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (z > 0.5 && r() < 0.5) continue; if (M.h(x, z, false) < 1.2 || (x < -40.5 && z > -19 && z < -5)) continue; if (Math.abs(x - (W2.x0 + W2.x1) / 2) < 5.5 && z < bz0 + 1) continue; if (z > W1.z0 - 3.5 && z < W1.z1 + 3.5 && x > bx1 - 1) continue; if (x > FIN.x0 - 3 && x < FIN.x1 + 3 && z < FIN.z1 + 1 && z > FIN.z0 - 3) continue; M.grassList.push({ x, z, ry: r() * 6.3, s: 0.8 + r() * 0.8, t: r() }); } }
  return M;
}

// ---------------- props ----------------
// the steel X: three I-beams crossed (a Czech hedgehog), base on y = 0, ~6 studs tall
export function hedgehogGeo(L = 7.4) {
  const sh = new THREE.Shape(); const w = 0.62, h = 0.62, tf = 0.12, tw = 0.1;
  sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, -h / 2 + tf); sh.lineTo(tw / 2, -h / 2 + tf); sh.lineTo(tw / 2, h / 2 - tf); sh.lineTo(w / 2, h / 2 - tf); sh.lineTo(w / 2, h / 2);
  sh.lineTo(-w / 2, h / 2); sh.lineTo(-w / 2, h / 2 - tf); sh.lineTo(-tw / 2, h / 2 - tf); sh.lineTo(-tw / 2, -h / 2 + tf); sh.lineTo(-w / 2, -h / 2 + tf); sh.closePath();
  const beam = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); beam.translate(0, 0, -L / 2);
  const parts = []; const dirs = [v3(1, 1, 1), v3(-1, 1, 1), v3(0, 1, -1.35)];
  // three beams through a common centre, each from one ground point up: they read as an X from every side
  for (const d of dirs) { const b = beam.clone(); const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), d.clone().normalize()); b.applyQuaternion(q); parts.push(b); }
  const g = mergeGeometries(parts); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); g.computeVertexNormals(); return g;
}
export function beamGeo(L = 7.4) { const g = hedgehogGeo(L); void g; const sh = new THREE.BoxGeometry(0.62, 0.62, L); return sh; }
export const steelMat = () => new THREE.MeshStandardMaterial({ color: '#4a4d52', roughness: 0.55, metalness: 0.6 });
// a wooden pole with a Teller mine on top (pole base at y = 0, leaning toward +x)
export function poleMine() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 9, 10), new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.9 })); pole.position.y = 4.5; pole.castShadow = pole.receiveShadow = true;
  const mine = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.38, 22), new THREE.MeshStandardMaterial({ color: '#5a6238', roughness: 0.6, metalness: 0.3 }));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.2, 14), new THREE.MeshStandardMaterial({ color: '#3d4226', roughness: 0.5, metalness: 0.4 })); cap.position.y = 0.27;
  mine.add(disc, cap); mine.position.y = 9.1; mine.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(pole, mine); g.pole = pole; g.mine = mine; return g;
}
// the soldier's Brodie helmet (in its own frame: crown up, brim at y 0)
export function helmet(w = 1.4) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#59633a', roughness: 0.7, metalness: 0.15 });
  const pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * w * 0.43 + 0.001, Math.cos(a) * w * 0.3)); }
  const crown = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), m); crown.position.y = 0.04;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.66, w * 0.68, 0.07, 28), m);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(w * 0.4, 0.03, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#4a3a22' })); strap.rotation.z = Math.PI; strap.position.y = -0.05; strap.rotation.y = Math.PI / 2;
  g.add(crown, brim, strap); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
// the pot-belly stove (base on y = 0)
export function stove() {
  const g = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: '#232427', roughness: 0.55, metalness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 2.4, 22), iron); body.position.y = 1.55;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.25, 22), iron); base.position.y = 0.45;
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.16), iron); const a = i * 2.09; l.position.set(Math.cos(a) * 0.75, 0.2, Math.sin(a) * 0.75); g.add(l); }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 12), iron); pipe.position.y = 4.9;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshStandardMaterial({ color: '#ff9a3c', emissive: '#ff7a1a', emissiveIntensity: 3.2 })); glow.position.set(0, 1.3, 0.92);
  g.add(body, base, pipe, glow); g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.light = new THREE.PointLight('#ff9a4a', 0, 12, 1.8); g.light.position.set(0, 1.4, 1.4); g.add(g.light);
  return g;
}
// a welding torch (hand at the origin, nozzle along +z)
export function torch() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.6 })); h.rotation.x = Math.PI / 2; h.position.z = 0.3;
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#c49a4a', metalness: 0.8, roughness: 0.3 })); n.rotation.x = Math.PI / 2; n.position.z = 0.95;
  g.add(h, n); return g;
}
// the destroyer (HMS Harvester 1939, Sketchfab, CC BY): bow toward +z, waterline at y = 0, ~length L studs
export function ship(L = 260) {
  const m = SHIP.clone(true), b = new THREE.Box3().setFromObject(m), sz = b.getSize(v3());
  const long = sz.x > sz.z ? 'x' : 'z', s = L / Math.max(sz.x, sz.z), outer = new THREE.Group(), mid = new THREE.Group();
  m.position.sub(b.getCenter(v3())); mid.add(m); if (long === 'x') mid.rotation.y = Math.PI / 2;
  mid.scale.setScalar(s); outer.add(mid); outer.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(outer); mid.position.y = -b2.min.y - (b2.max.y - b2.min.y) * 0.16;
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; for (const mm of [].concat(o.material)) { mm.side = THREE.FrontSide; if (mm.transparent) { mm.transparent = false; mm.opacity = 1; } if (!mm.userData.dk) { mm.userData.dk = 1; mm.color?.multiplyScalar(0.6); mm.roughness = 0.7; mm.metalness = 0.15; } } } });
  return outer;
}
export function arrowMesh(color = '#ffffff') {   // a 3D arrow from a curve: .set(points) rebuilds the tube; the head sits at the end
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.5 });
  g.tube = new THREE.Mesh(new THREE.BufferGeometry(), mat); g.head = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 16), mat); g.add(g.tube, g.head);
  g.set = (pts, r = 0.28) => { const c = new THREE.CatmullRomCurve3(pts); g.tube.geometry.dispose(); g.tube.geometry = new THREE.TubeGeometry(c, 40, r, 10, false); const e = c.getPoint(1), d = c.getTangent(1); g.head.position.copy(e).addScaledVector(d, 0.6); g.head.quaternion.setFromUnitVectors(v3(0, 1, 0), d); };
  return g;
}
// low-poly smoke: opaque flat-shaded balls (the reference's dark puff balls; no transparency, so nothing ghosts)
export function puffs(scene, n = 400) {
  const g = new THREE.IcosahedronGeometry(1, 1), m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true });
  const im = new THREE.InstancedMesh(g, m, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0;
  im.setColorAt(0, new THREE.Color()); scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(), P = v3();
  return { mesh: im, set(t, list) {
    let k = 0;
    for (const p of list) { const u = (t - p.t0) / p.dur; if (u < 0 || u > 1 || k >= n) continue;
      P.copy(p.pos).addScaledVector(p.vel || v3(), (t - p.t0) * (1 - 0.35 * u)); P.y += (p.rise || 0) * u * u;
      const g0 = p.grow || 2, sz = p.size * 0.32 * (0.45 + (g0 * 0.55 - 0.45) * (1 - Math.pow(1 - Math.min(1, u * 2.2), 2))) * (u > 0.62 ? 1 - smooth(0.62, 1, u) : 1);
      if (sz <= 1e-3) continue; Q.setFromAxisAngle(v3(0.3, 1, 0.2).normalize(), p.t0 * 7 + u); M.compose(P, Q, v3(sz, sz * 0.92, sz)); im.setMatrixAt(k, M); im.setColorAt(k, C.set(p.color || '#ffffff')); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
}
export { smooth };
