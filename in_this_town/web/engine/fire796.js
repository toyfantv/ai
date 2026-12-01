// ep796 (OddTilt remake "How you stopped rain putting out your fire!", YouTube Short x83T5LIy2G4): the set kit.
//   loadSet796()    the Polyfork models (Prehistoric Valley + Space Base kit parts, a magnolia; web/assets/polyfork,
//                   credits in LICENCE_ep796.md)
//   world(scene)    the valley: grass, a low ring of hills, round thatched huts, cycads / tree ferns / redwoods / ginkgos,
//                   boulders, ferns, a brachiosaurus and pteranodons far off; returns the sway list and the dinosaurs
//   island()        everything that leaves the ground with the fire (a Group): the yard chunk (grass ring + dirt floor + the
//                   torn earth under it), the stone-ring campfire, posts, the thatched roof, the log walls (instanced, they
//                   rise), the stone chimney (rings stacked), the little chimney roof, four stakes, the rocket under it, the
//                   glass dome, the air pump
//   crater()        the pit the chunk leaves behind
//   rain(scene)     instanced rain streaks round the camera, pure in t; culled under the roof / inside the walls
//   ripples(scene)  splash rings on the ground (instanced, pure in t)
//   rope()          a rope tube between two points with sag (.set(a, b, sag, fraction))
//   embers(scene)   sparks rising off the fire (points, pure in t)
// Units: studs (S = 3.4 a metre; a person ~5.6 tall at QS 0.93). The fire sits at the origin of the island group.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3, rng, clamp, lerp, smooth, noise1 } from './core.js';
import { rockGeo } from './inventcar.js';
import * as K from './vfxkit/index.js';

export const S = 3.4;
export const HALF = 8;               // the shelter's half size (posts at +-7.6, walls' centre line +-8)
export const EAVE = 9, APEX = 14.6;  // roof heights (the roof overhangs to +-RO)
export const RO = 9.8;
export const CH_R = 1.7, CH_Y0 = 11.2, CH_Y1 = 21.5;   // the chimney: radius, its foot (under the roof) and top
export const CAP_Y = CH_Y1;          // the little roof's legs stand on the chimney's top
export const CHUNK_R = 22;           // the yard chunk the storm pulls up
export const STAKE = 15;             // stakes at (+-15, +-15)
export const DOOR = 2.4;             // the front (+z) wall's doorway half width
export const ISL_Y = 18;             // the chunk's hover height (the rocket is built under it)

const PF = new Map();
export const PF796 = ['cycad-05ad50', 'tree-fern-78320e', 'dawn-redwood-001c29', 'ginkgo-tree-baa895', 'fern-covered-boulder-2e0375',
  'volcanic-boulder-cluster-7e29ea', 'fern-clump-90ff4b', 'river-stone-cluster-0b55bc', 'hollow-log-329fd7', 'giant-horsetail-stand-3a4f94',
  'williamsonia-7b0a4f', 'brachiosaurus-f795d5', 'pteranodon-e88e96', 'stegosaurus-96f08c', 'club-moss-mat-edcb1b', 'moss-covered-stump-7253ab',
  'stone-ring-campfire-8a0c6f', 'oxygen-tank-223f7f', 'fuel-tank-3a0111', 'horizontal-tank-6e9b8b', 'flowering-magnolia-dd76cb'];
export async function loadSet796() {
  const ldr = new GLTFLoader();
  await Promise.all(PF796.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g.scene); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id)); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}

// ---------------- textures ----------------
function cTex(w, h, draw, rep = [1, 1], srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.cv = cv; return t;
}
function normalFrom(cv, k = 2.5) {
  const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data;
  const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); const out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4 + 1] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const TX = {};
function grassTex() {
  if (TX.grass) return TX.grass;
  const t = cTex(1024, 1024, (g, w, h) => {
    const R = rng(11); g.fillStyle = '#4f7f35'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = R() < 0.5 ? '70,112,44' : '92,128,52'; gr.addColorStop(0, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 52000; i++) { const x = R() * w, y = R() * h, L = 4 + R() * 9, a = -Math.PI / 2 + (R() - 0.5) * 0.9; const v = R(); g.strokeStyle = v < 0.3 ? 'rgba(48,84,28,0.55)' : v < 0.85 ? 'rgba(104,148,60,0.5)' : 'rgba(160,184,92,0.5)'; g.lineWidth = 1 + R() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  }, [60, 60]);
  TX.grass = { map: t, normalMap: normalFrom(t.cv, 1.6) }; TX.grass.normalMap.repeat.set(60, 60);
  return TX.grass;
}
function dirtTex() {
  if (TX.dirt) return TX.dirt;
  const t = cTex(512, 512, (g, w, h) => {
    const R = rng(5); g.fillStyle = '#6b513a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = R() * w, y = R() * h, s = 1 + R() * 3.5; const v = R(); g.fillStyle = v < 0.4 ? 'rgba(60,42,28,0.5)' : v < 0.8 ? 'rgba(130,100,72,0.4)' : 'rgba(170,150,120,0.5)'; g.fillRect(x, y, s, s); }
    for (let i = 0; i < 140; i++) { const x = R() * w, y = R() * h, r = 2 + R() * 6; g.fillStyle = `rgba(${150 + R() * 40 | 0},${140 + R() * 30 | 0},${125 + R() * 30 | 0},0.9)`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, R() * 3, 0, 7); g.fill(); }
  }, [4, 4]);
  TX.dirt = { map: t, normalMap: normalFrom(t.cv, 3) }; TX.dirt.normalMap.repeat.set(4, 4);
  return TX.dirt;
}
function thatchTex() {
  if (TX.thatch) return TX.thatch;
  const t = cTex(512, 512, (g, w, h) => {
    const R = rng(21); g.fillStyle = '#8a7457'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const x = R() * w, y = R() * h, L = 14 + R() * 30, a = Math.PI / 2 + (R() - 0.5) * 0.25; const v = R(); g.strokeStyle = v < 0.3 ? 'rgba(92,74,52,0.7)' : v < 0.8 ? 'rgba(160,136,100,0.55)' : 'rgba(205,184,140,0.55)'; g.lineWidth = 1 + R() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(60,46,32,0.35)'; g.fillRect(0, y, w, 5); }   // the bundles' courses
  }, [3, 2]);
  TX.thatch = { map: t, normalMap: normalFrom(t.cv, 3.5) }; TX.thatch.normalMap.repeat.set(3, 2);
  return TX.thatch;
}
function barkTex() {
  if (TX.bark) return TX.bark;
  const t = cTex(256, 512, (g, w, h) => {
    const R = rng(8); g.fillStyle = '#7b5a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { const x = R() * w, y = R() * h, L = 20 + R() * 70; const v = R(); g.strokeStyle = v < 0.5 ? 'rgba(66,46,30,0.6)' : 'rgba(150,118,84,0.45)'; g.lineWidth = 1 + R() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + L); g.stroke(); }
  }, [1, 1]);
  TX.bark = { map: t, normalMap: normalFrom(t.cv, 4) };
  return TX.bark;
}
function wattleTex() {
  if (TX.wattle) return TX.wattle;
  const t = cTex(512, 256, (g, w, h) => {
    const R = rng(13); g.fillStyle = '#9b7d5c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 4) { const o = Math.sin(x / 32 * Math.PI + (y / 16) * Math.PI) * 5; g.fillStyle = `rgba(${110 + R() * 40 | 0},${84 + R() * 30 | 0},${58 + R() * 20 | 0},1)`; g.fillRect(x, y + 3 + o * 0.3, 4, 10); }
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(70,52,34,0.9)'; g.fillRect(x, 0, 6, h); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${170 + R() * 40 | 0},${150 + R() * 30 | 0},${110},0.25)`; g.fillRect(R() * w, R() * h, 3, 2); }   // daub
  }, [6, 1]);
  TX.wattle = { map: t, normalMap: normalFrom(t.cv, 3) }; TX.wattle.normalMap.repeat.set(6, 1);
  return TX.wattle;
}
const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });

// ---------------- the valley ----------------
export function roundHut(r = 5, h = 4.2, roofH = 6, seed = 1) {
  const g = new THREE.Group(), W = wattleTex(), T = thatchTex();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 40, 1, true), mat({ map: W.map, normalMap: W.normalMap, side: THREE.DoubleSide })); wall.position.y = h / 2; g.add(wall);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.3), mat({ color: '#1c140e' })); door.position.set(0, 1.65, r * 1.03 + 0.02); g.add(door);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.32, roofH, 40, 4, true), mat({ map: T.map, normalMap: T.normalMap, side: THREE.DoubleSide }));
  { const p = roof.geometry.attributes.position, R = rng(seed); for (let i = 0; i < p.count; i++) { if (p.getY(i) < -roofH / 2 + 0.01) p.setY(i, p.getY(i) - R() * 0.5); } roof.geometry.computeVertexNormals(); }
  roof.position.y = h + roofH / 2 - 0.4; g.add(roof);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
export function world(scene) {
  const out = { sway: [], dinos: [], ptero: [] };
  const G = grassTex();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1400, 96), mat({ map: G.map, normalMap: G.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.82, color: '#ffffff' }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground); out.ground = ground;
  { const p = ground.geometry.attributes.uv; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) * 28, p.getY(i) * 28); }
  G.map.repeat.set(1, 1); G.normalMap.repeat.set(1, 1);
  // hills: a ring of soft low-poly mounds far off
  const R = rng(3), hillM = mat({ color: '#5d8a48', flatShading: true, roughness: 0.95 }), hillF = mat({ color: '#7fa0a2', flatShading: true, roughness: 1 });
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + R() * 0.2, d = 330 + R() * 220, far = d > 460;
    const geo = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (1 + (R() - 0.5) * 0.2), p.getY(k) * (1 + (R() - 0.5) * 0.3), p.getZ(k) * (1 + (R() - 0.5) * 0.2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, far ? hillF : hillM); m.scale.set(90 + R() * 120, 40 + R() * 70, 70 + R() * 80); m.position.set(Math.sin(a) * d, -4, -Math.cos(a) * d); m.rotation.y = R() * 6; m.receiveShadow = true; scene.add(m);
  }
  // the village: round huts at a distance
  const huts = [[-34, -30, 5.5], [30, -40, 6], [-52, 6, 5], [46, 12, 5.2], [8, -62, 6.5], [-22, -64, 5], [62, -24, 4.8]];
  huts.forEach(([x, z, r], i) => { const h = roundHut(r, r * 0.8, r * 1.15, i + 2); h.position.set(x, 0, z); h.rotation.y = Math.atan2(-x, -z); scene.add(h); });
  // trees and plants (Polyfork Prehistoric Valley)
  const put = (id, x, z, s = 1, sway = 0.6) => { const m = pf(id, { x, z, ry: R() * 6.28, s }); scene.add(m); if (sway) out.sway.push({ m, k: sway, ph: R() * 10 }); return m; };
  const trees = [['dawn-redwood-001c29', -70, -80, 1], ['dawn-redwood-001c29', 80, -95, 1.1], ['ginkgo-tree-baa895', -44, -46, 0.9], ['ginkgo-tree-baa895', 56, -55, 1],
    ['tree-fern-78320e', -30, -14, 0.9], ['tree-fern-78320e', 34, -18, 1], ['tree-fern-78320e', -12, -42, 0.85], ['cycad-05ad50', 26, 4, 1.2], ['cycad-05ad50', -27, 10, 1.1],
    ['cycad-05ad50', 16, -30, 1], ['flowering-magnolia-dd76cb', -60, -20, 1], ['flowering-magnolia-dd76cb', 40, -70, 1.1], ['williamsonia-7b0a4f', 46, 8, 1], ['williamsonia-7b0a4f', -36, 34, 1],
    ['giant-horsetail-stand-3a4f94', -24, -24, 1], ['giant-horsetail-stand-3a4f94', 22, -10, 0.9], ['dawn-redwood-001c29', -110, 20, 1.2], ['ginkgo-tree-baa895', 100, 30, 1.1],
    ['tree-fern-78320e', 64, 44, 1], ['cycad-05ad50', -50, 50, 1], ['dawn-redwood-001c29', 20, -120, 1], ['ginkgo-tree-baa895', -90, -40, 1]];
  for (const [id, x, z, s] of trees) put(id, x, z, s, id.startsWith('cycad') || id.startsWith('tree-fern') ? 1 : 0.5);
  const low = [['fern-clump-90ff4b', 24, 14], ['fern-clump-90ff4b', -24, 18], ['fern-clump-90ff4b', -18, -20], ['fern-clump-90ff4b', 28, -6], ['fern-covered-boulder-2e0375', -28, 24],
    ['fern-covered-boulder-2e0375', 32, -26], ['volcanic-boulder-cluster-7e29ea', 26, 22], ['volcanic-boulder-cluster-7e29ea', -32, -6], ['hollow-log-329fd7', -26, 30], ['moss-covered-stump-7253ab', 24, -20],
    ['club-moss-mat-edcb1b', 20, 26], ['club-moss-mat-edcb1b', -22, -10], ['river-stone-cluster-0b55bc', 25, 0], ['fern-clump-90ff4b', 0, 34], ['fern-clump-90ff4b', 10, 30], ['volcanic-boulder-cluster-7e29ea', -8, 32]];
  for (const [id, x, z] of low) put(id, x, z, 1, id.startsWith('fern-clump') ? 0.3 : 0);
  // dinosaurs, far off
  const br = pf('brachiosaurus-f795d5', { x: -150, z: -210, ry: 1.2, s: 1 }); scene.add(br); out.dinos.push({ m: br, p0: br.position.clone(), dir: v3(Math.sin(1.2), 0, Math.cos(1.2)), sp: 2.2 });
  const st = pf('stegosaurus-96f08c', { x: 120, z: -150, ry: -2.2, s: 1 }); scene.add(st); out.dinos.push({ m: st, p0: st.position.clone(), dir: v3(Math.sin(-2.2), 0, Math.cos(-2.2)), sp: 1.6 });
  for (let i = 0; i < 3; i++) { const p = pf('pteranodon-e88e96', { s: 1.4 }); scene.add(p); out.ptero.push({ m: p, c: v3(-40 + i * 50, 70 + i * 12, -160 - i * 30), r: 40 + i * 12, w: 0.25 + i * 0.05, ph: i * 2.1 }); }
  return out;
}
export function worldAt(Wd, t, wind) {
  for (const s of Wd.sway) { const k = s.k * (0.02 + wind * 0.09); s.m.rotation.z = k * (Math.sin(t * 1.7 + s.ph) * 0.5 + wind * 0.8 + 0.35 * noise1(t * 3 + s.ph) * wind); s.m.rotation.x = k * 0.4 * Math.sin(t * 1.3 + s.ph * 2); }
  for (const d of Wd.dinos) d.m.position.copy(d.p0).addScaledVector(d.dir, d.sp * t);
  for (const p of Wd.ptero) { const a = p.ph + t * p.w; p.m.position.set(p.c.x + Math.cos(a) * p.r, p.c.y + Math.sin(t * 1.3 + p.ph) * 2, p.c.z + Math.sin(a) * p.r); p.m.rotation.set(0.1 * Math.sin(t * 2 + p.ph), -a, -0.35); }
}

// ---------------- the island: everything that leaves with the fire ----------------
function palisadeSide(n, len, h, along) {
  const B = barkTex(), geo = new THREE.CylinderGeometry(0.46, 0.5, 1, 9, 1); geo.translate(0, 0.5, 0);
  const tipG = new THREE.ConeGeometry(0.46, 0.7, 9); tipG.translate(0, 0.35, 0);
  const im = new THREE.InstancedMesh(geo, mat({ map: B.map, normalMap: B.normalMap, color: '#c9a27a' }), n), tips = new THREE.InstancedMesh(tipG, mat({ map: B.map, color: '#a8845e' }), n);
  im.castShadow = im.receiveShadow = tips.castShadow = true; im.frustumCulled = tips.frustumCulled = false;
  const R = rng(n * 7 + Math.round(len)); im.userData.logs = [];
  for (let i = 0; i < n; i++) { const s = (i + 0.5) / n * len - len / 2; im.userData.logs.push({ s, h: h + (R() - 0.5) * 0.5, tilt: (R() - 0.5) * 0.04, rot: R() * 6 }); }
  im.userData.along = along; im.userData.tips = tips;
  return im;
}
export function island() {
  const g = new THREE.Group(); g.name = 'island';
  const D = dirtTex(), G = grassTex();
  // the chunk: a grass ring (r 13..CHUNK_R) and the dirt floor (r 13), then the torn earth under it
  const top = new THREE.Group(); g.add(top);
  const grassM = mat({ map: G.map, normalMap: G.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.82 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(12.6, CHUNK_R, 96, 1), grassM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.receiveShadow = true; top.add(ring);
  { const p = ring.geometry.attributes.position, uv = ring.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 50, p.getY(i) / 50); }
  const floorM = mat({ map: D.map, normalMap: D.normalMap, roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12.8, 64), floorM); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.06; floor.receiveShadow = true; top.add(floor);
  { const p = floor.geometry.attributes.position, uv = floor.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { const R0 = Math.hypot(p.getX(i), p.getY(i)); const j = R0 > 12 ? (Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 23) * 0.4) : 0; if (R0 > 12) { const k = (R0 + j) / R0; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } uv.setXY(i, p.getX(i) / 12, p.getY(i) / 12); } }
  // the torn earth under it: a jagged inverted cone of dirt with rock lumps and roots, shown once it lifts
  const under = new THREE.Group(); g.add(under); g.userData.under = under;
  { const geo = new THREE.ConeGeometry(CHUNK_R, 14, 48, 6, true); geo.rotateX(Math.PI); geo.translate(0, -7, 0);
    const p = geo.attributes.position, R = rng(77);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -0.01) continue; const k = 1 + (R() - 0.5) * 0.25 * (-y / 14 + 0.3); p.setXYZ(i, p.getX(i) * k, y + (R() - 0.5) * 1.6 * (-y / 14), p.getZ(i) * k); }
    geo.computeVertexNormals();
    const em = mat({ map: D.map, normalMap: D.normalMap, color: '#9a7a5e', side: THREE.DoubleSide, flatShading: true }); D.map.repeat.set(4, 4);
    const cone = new THREE.Mesh(geo, em); cone.castShadow = true; under.add(cone);
    const rockM = mat({ color: '#77706a', flatShading: true, roughness: 0.95 });
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, y = -1 - R() * 11, rr = CHUNK_R * (1 + y / 14) * 0.98; const m = new THREE.Mesh(rockGeo(0.8 + R() * 1.6, i + 3, 0.8, 1), rockM); m.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); m.castShadow = true; under.add(m); }
    const rootM = mat({ color: '#5a4030', roughness: 1 });
    for (let i = 0; i < 30; i++) { const a = R() * 6.28, y = -0.6 - R() * 8, rr = CHUNK_R * (1 + y / 14) + 0.2; const pts = []; for (let k = 0; k < 5; k++) pts.push(v3(Math.cos(a) * (rr + k * 0.35), y - k * (0.6 + R() * 0.5), Math.sin(a) * (rr + k * 0.35)).add(v3((R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.6)));
      under.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.12 + R() * 0.12, 5), rootM)); }
  }
  under.visible = false;
  // the campfire: Polyfork's stone ring (its own flame cones hidden: ours burn)
  const fire = pf('stone-ring-campfire-8a0c6f', { s: 1.05 }); g.add(fire); g.userData.fire = fire;
  fire.traverse((o) => { if (o.isMesh && o.material) { const c = o.material.color, h = {}; c?.getHSL(h); if ((o.material.emissive && o.material.emissive.getHex() !== 0 && o.material.emissiveIntensity > 0) || (h.h < 0.16 && h.s > 0.6 && h.l > 0.45)) o.visible = false; } });
  // ashes under the fire (shown when it is out)
  const ash = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), mat({ color: '#2a2622', roughness: 1 })); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.12; g.add(ash);
  // posts + roof
  const B = barkTex(), T = thatchTex();
  const postM = mat({ map: B.map, normalMap: B.normalMap, color: '#d1aa80' });
  g.userData.posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, EAVE + 0.4, 10), postM); m.geometry.translate(0, (EAVE + 0.4) / 2, 0); m.position.set(sx * (HALF - 0.4), 0, sz * (HALF - 0.4)); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
  { const roof = new THREE.Group(); g.add(roof); g.userData.roof = roof;
    const geo = new THREE.ConeGeometry(RO * Math.SQRT2, APEX - EAVE, 4, 3, true); geo.rotateY(Math.PI / 4); geo.translate(0, (APEX - EAVE) / 2, 0);
    { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 7, p.getY(i) / 3); }
    const rm = new THREE.Mesh(geo, mat({ map: T.map, normalMap: T.normalMap, color: '#c8b8a0', side: THREE.DoubleSide })); rm.castShadow = rm.receiveShadow = true; roof.add(rm);
    // a frame of beams under the eaves
    for (const [sx, sz, ry] of [[0, -1, 0], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, Math.PI / 2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 0.6, 0.6, 0.6), postM); b.position.set(sx * (HALF - 0.4), -0.25, sz * (HALF - 0.4)); b.rotation.y = ry; b.castShadow = true; roof.add(b); }
    // a fringe of straw along the eaves
    const fr = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 1.1, 4), mat({ color: '#9b8565' }), 4 * 64); const M = new THREE.Matrix4(), R = rng(4); let k = 0;
    for (let s = 0; s < 4; s++) for (let i = 0; i < 64; i++) { const u = (i + 0.5) / 64 * 2 * RO - RO, x = s < 2 ? u : (s === 2 ? -RO : RO), z = s < 2 ? (s === 0 ? -RO : RO) : u; M.makeRotationX(Math.PI + (R() - 0.5) * 0.3); M.setPosition(x * 1.0, -0.2 - R() * 0.3, z * 1.0); fr.setMatrixAt(k++, M); }
    roof.add(fr); roof.position.y = EAVE;
  }
  // the walls: four sides of logs (the front one with a doorway), instanced so each log rises on its own
  g.userData.walls = [];
  for (const [ax, sgn] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) {
    const im = palisadeSide(18, 2 * HALF - 0.4, EAVE, ax);
    im.userData.sgn = sgn; if (ax === 'z' && sgn === 1) im.userData.door = true;   // the front (+z) side
    g.add(im); g.add(im.userData.tips); g.userData.walls.push(im);
  }
  // the chimney: rings of stones stacked from the floor's height up through the roof's apex
  const chim = new THREE.Group(); g.add(chim); g.userData.chim = chim; chim.userData.rings = [];
  { const stoneM = mat({ color: '#a7a29a', roughness: 0.85, flatShading: true }), R = rng(31);
    const nR = Math.round((CH_Y1 - CH_Y0) / 0.95);
    for (let r = 0; r < nR; r++) { const ring = new THREE.Group(); ring.position.y = CH_Y0 + r * ((CH_Y1 - CH_Y0) / nR); chim.add(ring); chim.userData.rings.push(ring);
      const n = 9; for (let i = 0; i < n; i++) { const a = (i + (r % 2) * 0.5) / n * Math.PI * 2; const m = new THREE.Mesh(rockGeo(0.62 + R() * 0.12, r * 31 + i, 0.75, 1), stoneM); m.position.set(Math.cos(a) * CH_R, 0.45, Math.sin(a) * CH_R); m.scale.set(1.15, 0.8, 1); m.rotation.y = -a; m.castShadow = true; m.receiveShadow = true; ring.add(m); } }
    // the flue's dark inside
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(CH_R - 0.45, CH_R - 0.45, CH_Y1 - CH_Y0, 16, 1, true), mat({ color: '#1d1917', side: THREE.BackSide })); fl.position.y = (CH_Y0 + CH_Y1) / 2 + 0.4; chim.add(fl); chim.userData.flue = fl;
    // a hood over the fire inside (wattle cone) leading up into it
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(CH_R - 0.1, 3.6, 2.4, 20, 1, true), mat({ map: wattleTex().map, color: '#b59a7a', side: THREE.DoubleSide })); hood.position.y = CH_Y0 - 1.0; hood.castShadow = true; chim.add(hood); chim.userData.hood = hood;
  }
  // the little roof on the chimney: four legs and a small thatched pyramid
  const cap = new THREE.Group(); g.add(cap); g.userData.cap = cap;
  { const leg = new THREE.CylinderGeometry(0.16, 0.18, 2.2, 6); leg.translate(0, 1.1, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const m = new THREE.Mesh(leg, postM); m.position.set(sx * 1.55, 0, sz * 1.55); m.castShadow = true; cap.add(m); }
    const geo = new THREE.ConeGeometry(3.1, 1.9, 4, 1, false); geo.rotateY(Math.PI / 4); geo.translate(0, 2.2 + 0.95, 0);
    { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 4, p.getY(i) / 2); }
    const r = new THREE.Mesh(geo, mat({ map: T.map, normalMap: T.normalMap, color: '#c8b8a0' })); r.castShadow = true; cap.add(r);
    cap.userData.corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => v3(sx * 2.0, 2.35, sz * 2.0));
    cap.position.y = CAP_Y;
  }
  // stakes (they belong to the chunk: hammered in at the ropes' ends)
  g.userData.stakes = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.05, 2.4, 6), postM); m.geometry.translate(0, 0.4, 0); m.position.set(sx * STAKE, 0, sz * STAKE); m.rotation.set(-sz * 0.35, 0, sx * 0.35); m.castShadow = true; g.add(m); return m; });
  return g;
}

// the pit the chunk leaves
export function crater() {
  const D = dirtTex();
  const geo = new THREE.CircleGeometry(CHUNK_R + 1.5, 64, 0, Math.PI * 2); const p = geo.attributes.position, R = rng(9);
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, -Math.max(0, 1 - r / (CHUNK_R + 1.5)) * 6 + (r > CHUNK_R ? (R() - 0.5) * 0.4 : 0)); }
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat({ map: D.map, normalMap: D.normalMap, color: '#7a5e46' })); m.receiveShadow = true; m.position.y = 0.03; m.visible = false;
  return m;
}

// ---------------- the rocket (built under the chunk) ----------------
export function rocket() {
  const g = new THREE.Group(); g.userData.parts = [];
  const white = new THREE.MeshPhysicalMaterial({ color: '#f2f2ee', roughness: 0.32, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const black = new THREE.MeshPhysicalMaterial({ color: '#1b1d22', roughness: 0.4, metalness: 0.2, clearcoat: 0.3 });
  const orange = new THREE.MeshPhysicalMaterial({ color: '#f08a24', roughness: 0.35, metalness: 0.05, clearcoat: 0.5 });
  const steel = new THREE.MeshStandardMaterial({ color: '#8d9399', roughness: 0.35, metalness: 0.85 });
  const panel = (() => { const t = cTex(256, 512, (c, w, h) => { c.fillStyle = '#0b1f4a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7f9fd8'; c.lineWidth = 3; for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = '#c9d4e8'; c.lineWidth = 8; c.strokeRect(0, 0, w, h); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.5, emissive: '#0a1a40', emissiveIntensity: 0.4 }); })();
  const add = (m, order) => { m.castShadow = true; m.receiveShadow = true; m.userData.order = order; g.add(m); g.userData.parts.push(m); return m; };
  // the platform the chunk sits on (top at y 0): a white saucer with a black band
  const sau = new THREE.Mesh(new THREE.CylinderGeometry(CHUNK_R + 0.6, CHUNK_R - 4, 2.4, 64), white); sau.position.y = -1.2; add(sau, 0);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(CHUNK_R + 0.7, CHUNK_R + 0.7, 0.8, 64, 1, true), black); band.position.y = -0.5; add(band, 0);
  // windows round the saucer's rim
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const w = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshStandardMaterial({ color: '#9fe2ff', emissive: '#3fb8ff', emissiveIntensity: 0.6, roughness: 0.1 })); w.position.set(Math.cos(a) * (CHUNK_R - 1.6), -1.4, Math.sin(a) * (CHUNK_R - 1.6)); w.lookAt(w.position.clone().multiplyScalar(2).setY(-3.5)); add(w, 0); }
  // the main body: white with black checker bands, down to the engine bell
  const body = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 13, 48), white); body.position.y = -2.4 - 6.5; add(body, 1);
  for (const y of [-4.6, -11.5]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(7.56, 7.56, 1.4, 48, 1, true), black); b.position.y = y; add(b, 1); }
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 9, 2.6, 48), white); skirt.position.y = -16.2; add(skirt, 1);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, 3.2, 32, 1, true), steel); bell.position.y = -19.1; bell.material.side = THREE.DoubleSide; add(bell, 2);
  // four boosters: orange with white nose cones and steel bells
  g.userData.nozzles = [v3(0, -20.6, 0)];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 9.8, z = Math.sin(a) * 9.8;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 13, 24), orange); c.position.set(x, -11.5, z); add(c, 2);
    const n = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.6, 24), white); n.position.set(x, -3.2, z); add(n, 2);
    const nb = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.0, 1.8, 20, 1, true), steel); nb.position.set(x, -18.9, z); nb.material.side = THREE.DoubleSide; add(nb, 3);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 3.2), white); fin.position.set(Math.cos(a) * 12.2, -15.6, Math.sin(a) * 12.2); fin.rotation.y = -a; add(fin, 3);
    g.userData.nozzles.push(v3(x, -19.8, z));
  }
  // two solar panels on arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 7, 8), steel); arm.rotation.z = Math.PI / 2; arm.position.set(s * 11, -8, 0); add(arm, 4);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6, 10), panel); p.position.set(s * 15.5, -8, 0); add(p, 4);
  }
  return g;
}

// ---------------- the glass dome + the air pump ----------------
export function dome(tex) {
  const g = new THREE.Group(); const R = CHUNK_R + 0.2;
  const ribM = new THREE.MeshStandardMaterial({ color: '#e8ecf0', roughness: 0.3, metalness: 0.7 });
  g.userData.ribs = [];
  // meridians and parallels as tubes; each is revealed along its length (drawRange)
  const add = (pts, delay) => { const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.18, 6); const m = new THREE.Mesh(geo, ribM); m.castShadow = true; m.userData.delay = delay; m.userData.full = geo.index.count; g.add(m); g.userData.ribs.push(m); };
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, pts = []; for (let k = 0; k <= 24; k++) { const e = k / 24 * Math.PI / 2; pts.push(v3(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R)); } add(pts, i * 0.02); }
  for (const e of [0.35, 0.7, 1.05]) { const pts = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; pts.push(v3(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R)); } add(pts, 0.25 + e * 0.15); }
  const base = new THREE.Mesh(new THREE.TorusGeometry(R, 0.4, 8, 96), ribM); base.rotation.x = Math.PI / 2; base.position.y = 0.2; g.add(base); g.userData.base = base;
  const glass = new THREE.Mesh(K.createEnergyDomeGeometry(R, 96, 48), K.createEnergyDomeMaterial(tex.noise, { colorBase: '#3a6a8a', colorRim: '#bfe8ff', colorHot: '#ffffff', fresnelPower: 2.6, hdrBoost: 0.9 }));
  glass.renderOrder = 4; glass.frustumCulled = false; glass.userData.noAO = true; g.add(glass); g.userData.glass = glass;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff3a3a', emissive: '#ff2020', emissiveIntensity: 2 })); top.position.y = R + 0.4; g.add(top);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), ribM); mast.position.y = R; g.add(mast);
  return g;
}
export function pump() {
  const g = new THREE.Group();
  const t1 = pf('oxygen-tank-223f7f', { s: 2.4 }); t1.position.set(-1.6, 0, 0); g.add(t1);
  const t2 = pf('oxygen-tank-223f7f', { s: 2.4 }); t2.position.set(-0.4, 0, -1.2); g.add(t2);
  const big = pf('fuel-tank-3a0111', { s: 0.5 }); big.position.set(1.8, 0, 0); g.add(big); g.userData.big = big;
  return g;
}
export function hose(n = 40) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.5 }));
  m.castShadow = true; m.frustumCulled = false;
  m.set = (pts) => { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.28, 8); };
  return m;
}

// ---------------- rope ----------------
export function rope() {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#b89a68', roughness: 0.95 }));
  m.castShadow = true; m.frustumCulled = false; m.visible = false;
  m.set = (a, b, sag = 0.5, frac = 1) => {
    m.visible = frac > 0.001; if (!m.visible) return;
    const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16 * frac; const p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); }
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.14, 6);
  };
  return m;
}

// ---------------- rain: instanced streaks round a centre, pure in t ----------------
// Each drop: a seed -> a column in a box (size BOX) round uCenter, falling at uVel; it wraps every period. Culled under the
// roof (traced back along its velocity to the roof's height) and inside the walls, in the island's frame (uIsl).
export function rain(scene, n = 9000, BOX = v3(140, 70, 140)) {
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1); base.translate(0, -0.5, 0);
  geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
  const seeds = new Float32Array(n * 4), R = rng(17);
  for (let i = 0; i < n; i++) { seeds[i * 4] = R(); seeds[i * 4 + 1] = R(); seeds[i * 4 + 2] = R(); seeds[i * 4 + 3] = R(); }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4)); geo.instanceCount = n;
  const U = { uTime: { value: 0 }, uCenter: { value: v3() }, uBox: { value: BOX }, uVel: { value: v3(0, -95, 0) }, uLen: { value: 2.4 }, uWidth: { value: 0.05 },
    uAlpha: { value: 0.5 }, uColor: { value: new THREE.Color('#dbe8f5') }, uIsl: { value: new THREE.Matrix4() }, uRoofY: { value: -1e4 }, uRoofHalf: { value: RO }, uWallH: { value: -1e4 }, uWallHalf: { value: HALF + 0.3 },
    uChimY: { value: -1e4 }, uCamPos: { value: v3() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec4 aSeed; uniform float uTime, uLen, uWidth, uRoofY, uRoofHalf, uWallH, uWallHalf, uChimY; uniform vec3 uCenter, uBox, uVel, uCamPos; uniform mat4 uIsl;
      varying float vA; varying vec2 vUv;
      void main(){
        float per = uBox.y / max(1.0, -uVel.y);
        float ph = fract(uTime / per + aSeed.w);
        // a drop's world column (fixed in the world, drifting with the wind as it falls), wrapped into the box round the centre
        float age = ph * per; vec3 c = uCenter;
        vec3 p = vec3(aSeed.x * uBox.x + uVel.x * age, c.y + uBox.y * 0.5 - ph * uBox.y, aSeed.y * uBox.z + uVel.z * age);
        p.x = c.x + (mod(p.x - c.x + uBox.x * 0.5, uBox.x) - uBox.x * 0.5);
        p.z = c.z + (mod(p.z - c.z + uBox.z * 0.5, uBox.z) - uBox.z * 0.5);
        vA = 1.0;
        if (p.y < 0.0) vA = 0.0;
        // under the roof / inside the walls (island frame)
        vec3 q = (uIsl * vec4(p, 1.0)).xyz;
        if (q.y < uRoofY) { vec3 v = (uIsl * vec4(uVel, 0.0)).xyz; vec3 r = q + v * ((uRoofY - q.y) / v.y); if (abs(r.x) < uRoofHalf && abs(r.z) < uRoofHalf) vA = 0.0; }
        if (q.y < uWallH && abs(q.x) < uWallHalf && abs(q.z) < uWallHalf) vA = 0.0;
        if (q.y < uChimY && length(q.xz) < 1.4) vA = 1.0;
        // a camera-facing sliver along the velocity
        vec3 X = normalize(uVel), toC = normalize(uCamPos - p), Y = normalize(cross(X, toC));
        float d = length(uCamPos - p); float w = uWidth * clamp(d / 18.0, 0.6, 3.0);
        vec3 wp = p - X * position.y * uLen + Y * position.x * w;
        vUv = uv; if (d < 2.0) vA = 0.0;
        vA *= smoothstep(140.0, 60.0, d);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uAlpha; varying float vA; varying vec2 vUv;
      void main(){ if (vA < 0.01) discard; float a = (1.0 - abs(vUv.x - 0.5) * 2.0) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(uColor, a * uAlpha * vA); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.noAO = true; scene.add(mesh); mesh.U = U;
  return mesh;
}

// ground splash rings: n instanced rings, each recycling every `per` seconds at a seeded spot round the centre
export function ripples(scene, n = 700, half = 45) {
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1); base.rotateX(-Math.PI / 2);
  geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
  const seeds = new Float32Array(n * 3), R = rng(23); for (let i = 0; i < n; i++) { seeds[i * 3] = R(); seeds[i * 3 + 1] = R(); seeds[i * 3 + 2] = R(); }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3)); geo.instanceCount = n;
  const U = { uTime: { value: 0 }, uCenter: { value: v3() }, uHalf: { value: half }, uAlpha: { value: 0.5 }, uIsl: { value: new THREE.Matrix4() }, uCover: { value: -1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec3 aSeed; uniform float uTime, uHalf, uCover; uniform vec3 uCenter; uniform mat4 uIsl; varying vec2 vUv; varying float vU;
      void main(){ float per = 0.45; float k = floor(uTime / per + aSeed.z); float ph = fract(uTime / per + aSeed.z); vU = ph;
        float h1 = fract(sin(k * 12.9898 + aSeed.x * 78.233) * 43758.5453), h2 = fract(sin(k * 39.346 + aSeed.y * 11.135) * 24634.6345);
        vec3 p = vec3(uCenter.x + (h1 - 0.5) * 2.0 * uHalf, 0.08, uCenter.z + (h2 - 0.5) * 2.0 * uHalf);
        vec3 q = (uIsl * vec4(p, 1.0)).xyz; if (uCover > 0.0 && abs(q.x) < uCover && abs(q.z) < uCover) vU = 2.0;
        float s = 0.25 + ph * 1.1; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p + position * s, 1.0); }`,
    fragmentShader: `uniform float uAlpha; varying vec2 vUv; varying float vU;
      void main(){ if (vU > 1.0) discard; float r = length(vUv - 0.5) * 2.0; float ring = smoothstep(0.75, 0.88, r) * smoothstep(1.0, 0.9, r); gl_FragColor = vec4(vec3(0.85, 0.9, 0.95), ring * uAlpha * (1.0 - vU)); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.noAO = true; scene.add(mesh); mesh.U = U;
  return mesh;
}

// embers: small hot points rising and drifting off the fire (pure in t)
export function embers(parent, n = 90) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; { const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
  const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(3.2, 1.4, 0.4), size: 0.075, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.userData.noAO = true; parent.add(pts);
  pts.set = (t, amt, wind = 0, top = 9) => {
    pts.visible = amt > 0.02; if (!pts.visible) return;
    for (let i = 0; i < n; i++) { const per = 1.2 + (i % 7) * 0.13, ph = ((t + i * 0.137) % per) / per, k = Math.floor((t + i * 0.137) / per); const a = i * 2.39 + k, r = 0.4 + ((i * 7) % 11) / 11 * 0.9;
      pos[i * 3] = Math.cos(a) * r + Math.sin(t * 3 + i) * 0.3 * ph + wind * ph * 3; pos[i * 3 + 1] = 0.6 + ph * top * amt; pos[i * 3 + 2] = Math.sin(a) * r + Math.cos(t * 2.7 + i) * 0.3 * ph; }
    geo.attributes.position.needsUpdate = true; m.opacity = amt;
  };
  return pts;
}
void clamp; void lerp; void smooth;
