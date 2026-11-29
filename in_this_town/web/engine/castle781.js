// ep781 (OddTilt remake "How you invented the castle!", YouTube Short BqnoOAXI9X4): the set kit.
//   loadSet781()      the Polyfork Neighborhood kit parts (web/assets/pfkits/neighborhood, CC BY 4.0) + the ACNH props
//                     (piranha, torch, banner flag: web/assets/models/local/acnh, git-ignored, never uploaded to Roblox)
//   world(scene)      the lawn with the moat cut out, the moat (bed, banks, water, the lawn ring that covers it until the dig),
//                     paths, the street and the neighbours' houses, two cooling towers on the horizon
//   house()           a beige cottage with an orange tile roof: a hinged teal door, an open window, a dim inside
//   castle()          grey stone curtain walls (rising out of the ground in segments), crenellations, four corner towers
//                     (their slate roofs + flags pop on at the end), a gate with two oak leaves, torches either side
//   bridge()          the plank bridge: .pose(mode, angle) - lying / falling from the far bank / drawn up on its hinges
//   chainLine(n)      a chain of instanced links between two points (.set(a, b, sag, visible fraction))
//   padlock(), hinge(), pole(), coolingTower()
//   splashes(scene)   water bursts: a crown of drops (instanced), foam puffs, an expanding ring (vfxkit polar ring)
// Units: studs (S = 3.4 a metre; a person ~5.6 tall at QS 0.93). The house's front faces +z; the castle wall's centre line
// is the square |x|, |z| = 30 (outer face 32, inner face 28, walkway at y = HW); the moat is the square ring 33.5..45.5.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, clamp, lerp, smooth, noise1 } from './core.js';
import { loadProp } from './acnh.js';
import * as K from './vfxkit/index.js';

export const S = 3.4;
export const HW = 13;                // the curtain wall's height (its walkway)
export const WC = 30, WT = 4;        // the wall's centre line (half size) and thickness: outer face 32, inner 28
export const MO0 = 33.5, MO1 = 45.5; // the moat's inner and outer edge (half sizes)
export const WATER = -1.2, BED = -7; // water level, moat bed
export const GATE = 4;               // the gate's half width (x -4..4 in the front wall, z 28..32), height 10
export const GATE_H = 10;
export const HINGE_Z = 33.0;         // the drawbridge's hinge line (on the berm)
export const BR_L = 15, BR_W = 8, BR_T = 0.8;
export const GAPX = (x) => Math.round((x + 2) / 6) * 6 - 2;   // the nearest crenel (gap between merlons) centre: x = -2 mod 6

const KIT = '/web/assets/pfkits/neighborhood/';
const KITS = ['porch-front-cottage', 'single-storey-ranch-house', 'two-storey-family-house', 'split-level-house', 'broad-canopy-shade-tree',
  'ornamental-front-yard-tree', 'columnar-evergreen-shrub', 'trimmed-foundation-shrub', 'residential-street-tile', 'sidewalk-slab-tile',
  'cobra-head-street-light', 'curbside-mailbox', 'picket-fence-run'];
const KM = new Map();
const AC = {};
export async function loadSet781() {
  const ldr = new GLTFLoader();
  await Promise.all(KITS.map(async (k) => { const g = await ldr.loadAsync(KIT + k + '.glb'); g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); KM.set(k, g.scene); }));
  AC.fish = await loadProp('fish_pirania', { height: 1 });
  AC.torch = await loadProp('ftr_torch', { height: 1 });
  AC.flag = await loadProp('ftr_banner_flag', { height: 1 });
}
export function kit(k, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent } = {}) {
  const m = SkeletonUtils.clone(KM.get(k)); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.y = ry; if (parent) parent.add(m); return m;
}
// an ACNH prop scaled to a height in studs (its own long axis kept), standing on y = 0, centred
export function acProp(name, height) { const g = AC[name].clone(true); g.scale.setScalar(height); return g; }

// ---------------- textures ----------------
function canvasTex(w, h, draw, rep = [1, 1]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
// a normal map from a height canvas (Sobel)
function normalFrom(hcv, k = 2.5) {
  const w = hcv.width, h = hcv.height, src = hcv.getContext('2d').getImageData(0, 0, w, h).data;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// grey rubble stone: irregular blocks in courses, dark mortar (the reference's castle). One tile = 8 studs.
let STONE = null;
function stoneMaps() {
  if (STONE) return STONE;
  const N = 1024, R = rng(31);
  const col = document.createElement('canvas'), hgt = document.createElement('canvas'); col.width = col.height = hgt.width = hgt.height = N;
  const c = col.getContext('2d'), h = hgt.getContext('2d');
  c.fillStyle = '#3e3d3b'; c.fillRect(0, 0, N, N); h.fillStyle = '#000'; h.fillRect(0, 0, N, N);
  let y = 0;
  while (y < N) {
    const ch = 70 + R() * 50 | 0; let x = -R() * 80;
    while (x < N) {
      const cw = 80 + R() * 110 | 0, m = 7;
      const v = 105 + R() * 70 | 0, warm = R() * 10;
      for (const ox of [0, N, -N]) for (const oy of [0, N, -N]) {
        const X = x + ox + m / 2, Y = y + oy + m / 2, Wd = cw - m, Ht = Math.min(ch, N - y + 200) - m;
        c.fillStyle = `rgb(${v + warm | 0},${v + warm * 0.5 | 0},${v - 2})`;
        c.beginPath(); c.roundRect ? c.roundRect(X, Y, Wd, Ht, 14) : c.rect(X, Y, Wd, Ht); c.fill();
        // speckle + a lit top edge, a dark bottom
        for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${R() < 0.5 ? '20,20,20' : '230,230,225'},${0.05 + R() * 0.1})`; c.fillRect(X + R() * Wd, Y + R() * Ht, 2 + R() * 5, 2 + R() * 4); }
        c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(X + 6, Y + 3, Wd - 12, 5);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(X + 6, Y + Ht - 7, Wd - 12, 6);
        const gr = h.createRadialGradient(X + Wd / 2, Y + Ht / 2, 2, X + Wd / 2, Y + Ht / 2, Math.max(Wd, Ht) * 0.62);
        gr.addColorStop(0, '#fff'); gr.addColorStop(0.75, '#bbb'); gr.addColorStop(1, '#222');
        h.fillStyle = gr; h.beginPath(); h.roundRect ? h.roundRect(X, Y, Wd, Ht, 14) : h.rect(X, Y, Wd, Ht); h.fill();
      }
      x += cw;
    }
    y += ch;
  }
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  STONE = { map, normal: normalFrom(hgt, 3.5) };
  return STONE;
}
export function stoneMat(tint = '#ffffff') {
  const s = stoneMaps();
  return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, normalScale: new THREE.Vector2(1.1, 1.1), color: tint, roughness: 0.92 });
}
// box UVs in world studs (tile size `tile`), so one material tiles evenly on every face
function boxUV(geo, w, h, d, tile = 8) {
  const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return geo;
}
export function sbox(w, h, d, x, y, z, tile = 8) { const g = boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, tile); g.translate(x, y, z); return g; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const shadowAll = (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

export function plankTex(base = '#6a4226') {
  return canvasTex(512, 512, (g, W, H) => {
    const R = rng(5); g.fillStyle = base; g.fillRect(0, 0, W, H);
    const n = 8, bw = W / n;
    for (let i = 0; i < n; i++) {
      const c = new THREE.Color(base).offsetHSL(0, (R() - 0.5) * 0.08, (R() - 0.5) * 0.08);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(i * bw + 2, 0, bw - 4, H);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(0,0,0,${0.08 + R() * 0.12})`; g.lineWidth = 1 + R() * 2; const x = i * bw + 6 + R() * (bw - 12); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (R() - 0.5) * 12, H * 0.3, x + (R() - 0.5) * 12, H * 0.7, x, H); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(i * bw, 0, 3, H);
      g.fillStyle = 'rgba(255,230,190,0.10)'; g.fillRect(i * bw + 3, 0, 3, H);
      if (R() < 0.6) { g.fillStyle = 'rgba(40,25,15,0.6)'; g.beginPath(); g.ellipse(i * bw + bw / 2, R() * H, 4, 7, 0, 0, Math.PI * 2); g.fill(); }
    }
  });
}
function roofTex() {
  return canvasTex(512, 512, (g, W, H) => {
    const R = rng(9); g.fillStyle = '#8a3418'; g.fillRect(0, 0, W, H);
    const rows = 10, cols = 8, rh = H / rows, cw = W / cols;
    for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
      const x = c * cw + (r % 2) * cw / 2, y = r * rh;
      const v = new THREE.Color('#c45a2c').offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.08);
      const gr = g.createLinearGradient(x, y, x, y + rh); gr.addColorStop(0, '#' + v.clone().offsetHSL(0, 0, 0.08).getHexString()); gr.addColorStop(1, '#' + v.clone().offsetHSL(0, 0, -0.1).getHexString());
      g.fillStyle = gr; g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + cw - 2, y); g.quadraticCurveTo(x + cw - 1, y + rh, x + cw / 2, y + rh + 2); g.quadraticCurveTo(x + 1, y + rh, x + 2, y); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 2, y + rh - 4, cw - 4, 3);
    }
  });
}
function stuccoTex() {
  return canvasTex(512, 512, (g, W, H) => { const R = rng(3); g.fillStyle = '#e5c99a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,90,50' : '255,245,220'},${0.04 + R() * 0.06})`; g.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 3); } });
}
export function lawnTex(rep = 120) {
  return canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#5e9a45'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 3200; i++) { const x = (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1 * W, y = (Math.sin(i * 47.3) * 23421.6 % 1 + 1) % 1 * H; g.fillStyle = i % 3 ? 'rgba(150,200,95,0.25)' : 'rgba(35,80,30,0.22)'; g.fillRect(x, y, 3, 9); }
  }, [rep, rep]);
}
function pathTex() {
  return canvasTex(256, 256, (g, W, H) => { const R = rng(4); g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '90,90,90' : '255,255,255'},${0.05 + R() * 0.07})`; g.fillRect(R() * W, R() * H, 2, 2); } g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 0, W, 3); });
}
function dirtTex() {
  return canvasTex(512, 512, (g, W, H) => { const R = rng(8); g.fillStyle = '#6b5034'; g.fillRect(0, 0, W, H); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,28,16' : '150,120,80'},${0.1 + R() * 0.2})`; g.fillRect(R() * W, R() * H, 2 + R() * 6, 2 + R() * 4); } }, [8, 2]);
}
// a ring-shaped flat (outer square half a minus inner half b), in the XZ plane at y, UVs in world units / tile
function squareRing(a, b, y, mat, tile = 10) {
  const sh = new THREE.Shape([[-a, -a], [a, -a], [a, a], [-a, a]].map(([x, z]) => new THREE.Vector2(x, z)));
  sh.holes.push(new THREE.Path([[-b, -b], [-b, b], [b, b], [b, -b]].map(([x, z]) => new THREE.Vector2(x, z))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / tile, p.getZ(k) / tile);
  const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true;
  return m;
}

// ---------------- the world ----------------
export function world(scene) {
  const W = {};
  const lawn = new THREE.MeshStandardMaterial({ map: lawnTex(1), roughness: 0.95 });
  lawn.map.repeat.set(1, 1);
  // outside the moat, the moat cover ring (until the dig), the island inside it
  W.outer = squareRing(3000, MO1, 0, lawn, 9); scene.add(W.outer);
  W.island = new THREE.Mesh(new THREE.PlaneGeometry(MO0 * 2, MO0 * 2), lawn); W.island.rotation.x = -Math.PI / 2; W.island.receiveShadow = true;
  { const uv = W.island.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * MO0 * 2 / 9, uv.getY(k) * MO0 * 2 / 9); }
  scene.add(W.island);
  // the cover: 16 strips round the ring (they sink in turn on the dig)
  W.cover = [];
  const cm = lawn, dm = new THREE.MeshStandardMaterial({ map: dirtTex(), roughness: 1 });
  const strips = [];
  for (let side = 0; side < 4; side++) for (let i = 0; i < 4; i++) {
    // each side split in four along its length; strips cover [MO0, MO1] across; corners belong to the x-sides
    const L = side < 2 ? MO1 * 2 : MO0 * 2, a = -L / 2 + L * i / 4, b = a + L / 4;
    strips.push({ side, a, b });
  }
  for (const s of strips) {
    const len = s.b - s.a, wd = MO1 - MO0, mid = (s.a + s.b) / 2, c = (MO0 + MO1) / 2;
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(s.side < 2 ? len : wd, 0.6, s.side < 2 ? wd : len), [dm, dm, cm, dm, dm, dm]);
    { const uv = top.geometry.attributes.uv; for (let k = 8; k < 12; k++) uv.setXY(k, uv.getX(k) * (s.side < 2 ? len : wd) / 9, uv.getY(k) * (s.side < 2 ? wd : len) / 9); }
    top.position.y = -0.3; top.receiveShadow = true; top.castShadow = true; g.add(top);
    if (s.side === 0) g.position.set(mid, 0, c); else if (s.side === 1) g.position.set(mid, 0, -c); else if (s.side === 2) g.position.set(c, 0, mid); else g.position.set(-c, 0, mid);
    g.userData.ang = Math.atan2(g.position.x, g.position.z);
    scene.add(g); W.cover.push(g);
  }
  // the moat: banks (dirt + stone footing), bed, water
  const bank = new THREE.MeshStandardMaterial({ map: dirtTex(), roughness: 1 });
  const bankG = [];
  for (const [h, sgn] of [[MO0, 1], [MO1, -1]]) for (let side = 0; side < 4; side++) {
    const L = h * 2, d = BED;
    const g = new THREE.PlaneGeometry(L, -d); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * L / 9, uv.getY(k) * -d / 9);
    g.translate(0, d / 2, 0);
    // face the moat: inner bank faces outward (+n), outer bank faces inward
    const rot = [0, Math.PI, Math.PI / 2, -Math.PI / 2][side] + (sgn > 0 ? 0 : Math.PI);
    g.rotateY(rot);
    const n = [[0, 1], [0, -1], [1, 0], [-1, 0]][side];
    g.translate(n[0] * h, 0, n[1] * h);
    bankG.push(g);
  }
  W.banks = new THREE.Mesh(mergeGeometries(bankG), bank); W.banks.receiveShadow = true; scene.add(W.banks);
  W.bed = squareRing(MO1 + 0.5, MO0 - 0.5, BED, new THREE.MeshStandardMaterial({ color: '#3b3224', roughness: 1 })); scene.add(W.bed);
  // water: deep blue, glossy, a scrolling ripple normal map; it rises from the bed on the dig
  const rip = document.createElement('canvas'); rip.width = rip.height = 256; { const g = rip.getContext('2d'), R = rng(12); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 220; i++) { const x = R() * 256, y = R() * 256, r = 8 + R() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${0.15 + R() * 0.2})`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  const wn = normalFrom(rip, 1.6); wn.repeat.set(1, 1);
  W.waterMat = new THREE.MeshStandardMaterial({ color: '#2a86c4', roughness: 0.12, metalness: 0.05, normalMap: wn, normalScale: new THREE.Vector2(0.55, 0.55), emissive: '#0d3a5c', emissiveIntensity: 0.35 });
  W.water = squareRing(MO1 + 0.3, MO0 - 0.3, WATER, W.waterMat, 14); scene.add(W.water);
  W.water.material.normalMap.repeat.set(1, 1);
  // paths: door -> gate -> bridge -> street (the outer piece on the cover until the dig)
  const pm = new THREE.MeshStandardMaterial({ map: pathTex(), roughness: 0.8 });
  const path = (z0, z1, w = 4.2, parent = scene, y = 0.03) => { const g = new THREE.PlaneGeometry(w, z1 - z0); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 4.2, uv.getY(k) * (z1 - z0) / 4.2); const m = new THREE.Mesh(g, pm); m.rotation.x = -Math.PI / 2; m.position.set(0, y, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m; };
  path(8.4, MO0); path(MO1, 74);
  W.coverPath = path(MO0, MO1, 4.2, scene, 0.035);
  // the street along x at z ~ 82, sidewalks, houses across it facing -z, more behind the castle and to the sides
  const sideT = (x, z, ry = 0) => kit('sidewalk-slab-tile', { x, z, ry, parent: scene });
  const tile = KM.get('residential-street-tile'); const tb = new THREE.Box3().setFromObject(tile); const tw = (tb.max.x - tb.min.x) * S || 4 * S;
  for (let i = -14; i <= 14; i++) { kit('residential-street-tile', { x: i * tw, z: 84, parent: scene }); }
  const sb = new THREE.Box3().setFromObject(KM.get('sidewalk-slab-tile')); const sw = (sb.max.x - sb.min.x) * S || 2 * S;
  for (let i = -26; i <= 26; i++) { sideT(i * sw, 84 - tw / 2 - sw / 2); sideT(i * sw, 84 + tw / 2 + sw / 2); }
  W.streetZ = 84; W.streetW = tw;
  W.houses = [];
  const HS = ['porch-front-cottage', 'single-storey-ranch-house', 'two-storey-family-house', 'split-level-house'];
  let k = 0;
  for (let x = -150; x <= 150; x += 42, k++) W.houses.push(kit(HS[k % 4], { x, z: 84 + tw / 2 + sw + 22, ry: Math.PI, parent: scene }));
  for (const [x, z, ry] of [[-92, 40, Math.PI / 2], [-92, -6, Math.PI / 2], [-92, -52, Math.PI / 2], [92, 40, -Math.PI / 2], [92, -6, -Math.PI / 2], [92, -52, -Math.PI / 2], [-50, -96, 0], [-8, -96, 0], [34, -96, 0], [76, -96, 0]]) W.houses.push(kit(HS[k++ % 4], { x, z, ry, parent: scene }));
  // trees and shrubs, kept off the castle, the moat and the street
  const R = rng(19);
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, r = 62 + R() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(z - 84) < 16 || (z > 20 && Math.abs(x) < 115) || (Math.abs(x) < 14 && z > 0)) continue;
    kit(R() < 0.55 ? 'broad-canopy-shade-tree' : 'ornamental-front-yard-tree', { x, z, ry: R() * 6, s: 0.9 + R() * 0.4, parent: scene });
  }
  // the plant on the horizon (OddTilt's running gag): two cooling towers with steam
  W.towers = [coolingTower(120, 34), coolingTower(100, 28)];
  W.towerPos = [v3(-70, 0, -330), v3(40, 0, -380)];
  W.towers.forEach((t, i) => { t.position.copy(W.towerPos[i]); scene.add(t); });
  return W;
}

export function coolingTower(h, r) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector2(r * (0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2), u * h)); }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), std('#e3ddd2', { roughness: 0.92, side: THREE.DoubleSide })); shell.castShadow = true; g.add(shell);
  const top = pts[pts.length - 1].x;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(top * 0.99, 40), std('#4a4844', { roughness: 1 })); inner.rotation.x = -Math.PI / 2; inner.position.y = h * 0.86; g.add(inner);
  for (const y of [0.18, 0.5]) { const w = r * (0.62 + 0.38 * ((y - 0.68) / 0.68) ** 2) + 0.08; const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h * 0.012, 64, 1, true), std('#cfc8bc')); b.scale.set(w, 1, w); b.position.y = y * h; g.add(b); }
  g.userData.h = h; g.userData.top = top;
  return g;
}

// ---------------- the house ----------------
// centred at the origin, 24 x 16, the front (door x -1.8..1.8, window x 4..10) at z = +8
export const HOUSE = { w: 24, d: 16, h: 9.5, door: [-1.8, 1.8, 7.2], win: [4, 10, 2.6, 6.8], front: 8 };
export function house() {
  const g = new THREE.Group(), { w, d, h } = HOUSE, t = 0.6;
  const st = new THREE.MeshStandardMaterial({ map: stuccoTex(), roughness: 0.9 });
  const trim = std('#f4f2ec', { roughness: 0.6 });
  const pieces = [];
  const wall = (x0, x1, y0, y1, z, th = t) => { const gg = new THREE.BoxGeometry(x1 - x0, y1 - y0, th); boxUV(gg, x1 - x0, y1 - y0, th, 7); gg.translate((x0 + x1) / 2, (y0 + y1) / 2, z); pieces.push(gg); };
  const F = d / 2, [dx0, dx1, dh] = HOUSE.door, [wx0, wx1, wy0, wy1] = HOUSE.win;
  // front with the door and window holes
  wall(-w / 2, dx0, 0, h, F - t / 2); wall(dx0, dx1, dh, h, F - t / 2); wall(dx1, wx0, 0, h, F - t / 2); wall(wx0, wx1, 0, wy0, F - t / 2); wall(wx0, wx1, wy1, h, F - t / 2); wall(wx1, w / 2, 0, h, F - t / 2);
  wall(-w / 2, w / 2, 0, h, -F + t / 2);
  { const a = new THREE.BoxGeometry(t, h, d - 2 * t); boxUV(a, t, h, d, 7); const b = a.clone(); a.translate(-w / 2 + t / 2, h / 2, 0); b.translate(w / 2 - t / 2, h / 2, 0); pieces.push(a, b); }
  // the gable ends (triangles up to the ridge)
  const rH = 5.6;
  for (const sx of [-1, 1]) { const sh = new THREE.Shape([new THREE.Vector2(-F - 0.2, 0), new THREE.Vector2(F + 0.2, 0), new THREE.Vector2(0, rH)]); const gg = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); gg.rotateY(Math.PI / 2); gg.translate(sx * w / 2 - (sx > 0 ? t : 0), h, 0); const uv = gg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 7, uv.getY(k) / 7); pieces.push(gg); }
  const shell = new THREE.Mesh(mergeGeometries(pieces.map((p) => p.index ? p.toNonIndexed() : p)), st); g.add(shell);
  // roof: two tiled slopes
  const rm = new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.75, side: THREE.DoubleSide });
  const slope = Math.hypot(F + 1.4, rH + 0.8), ang = Math.atan2(rH + 0.8, F + 1.4);
  for (const sz of [-1, 1]) {
    const gg = new THREE.BoxGeometry(w + 2.4, 0.5, slope); const uv = gg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (w + 2.4) / 6, uv.getY(k) * slope / 6);
    const m = new THREE.Mesh(gg, rm); m.position.set(0, h - 0.8 + (rH + 0.8) / 2, sz * (F + 1.4) / 2); m.rotation.x = sz * ang; g.add(m);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, w + 2.6, 10), std('#a8461f', { roughness: 0.7 })); ridge.rotation.z = Math.PI / 2; ridge.position.y = h + rH + 0.1; g.add(ridge);
  // trims: door frame, window frame + sill, a base course
  const fr = (x0, x1, y0, y1, z, th = 0.5) => { for (const [a, b, c, e] of [[x0 - th, x0, y0, y1], [x1, x1 + th, y0, y1], [x0 - th, x1 + th, y1, y1 + th]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, e - c, 0.35), trim); m.position.set((a + b) / 2, (c + e) / 2, z); g.add(m); } };
  fr(dx0, dx1, 0, dh, F + 0.1);
  fr(wx0, wx1, wy0, wy1, F + 0.1);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(wx1 - wx0 + 1.4, 0.35, 0.9), trim); m.position.set((wx0 + wx1) / 2, wy0 - 0.17, F + 0.25); g.add(m); }   // the sill
  { const m = new THREE.Mesh(new THREE.BoxGeometry(wx1 - wx0, 0.12, t + 0.05), trim); m.position.set((wx0 + wx1) / 2, wy0 - 0.06, F - t / 2); g.add(m); }
  // a second (closed, glazed) window left of the door
  { const x0 = -10, x1 = -4.5, y0 = 3.0, y1 = 6.8; fr(x0, x1, y0, y1, F + 0.1); const gl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), std('#8fb7c9', { roughness: 0.08, metalness: 0.4 })); gl.position.set((x0 + x1) / 2, (y0 + y1) / 2, F + 0.02); g.add(gl); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, y1 - y0, 0.2), trim); bar.position.set((x0 + x1) / 2, (y0 + y1) / 2, F + 0.08); g.add(bar); }
  // inside: a floor, a dim back wall, a rug, a sofa block (seen through the window)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, d - 2 * t), new THREE.MeshStandardMaterial({ map: plankTex('#9a6b43'), roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.04; g.add(fl);
  // the inside walls + ceiling as planes facing in (no inner front face: it would cover the door and the window)
  const inM = std('#c9b48f', { roughness: 0.95 }), iw = w - 2 * t - 0.05, id = d - 2 * t - 0.05;
  const inner = new THREE.Group(); g.add(inner);
  const ip = (W2, H2, x, y, z, ry, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W2, H2), inM); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true; inner.add(m); };
  ip(iw, h, 0, h / 2, -id / 2, 0); ip(id, h, -iw / 2, h / 2, 0, Math.PI / 2); ip(id, h, iw / 2, h / 2, 0, -Math.PI / 2); ip(iw, id, 0, h - 0.03, 0, 0, Math.PI / 2);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.5), std('#a8403a', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(5, 0.07, 1.5); g.add(rug);
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, 2.4), std('#3f6c8f')); sofa.position.set(-6.5, 1.3, -6.0); g.add(sofa);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.8), std('#d9a441')); pic.position.set(2.5, 5.2, -d / 2 + 0.66); g.add(pic);
  const lampS = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 1.4, 16), std('#f3e7c8', { emissive: '#ffe2a8', emissiveIntensity: 0.4 })); lampS.position.set(10, 4.6, -6.5); g.add(lampS);
  const roomL = new THREE.PointLight('#ffe0b0', 30, 26, 1.6); roomL.position.set(4, 7.5, 0); g.add(roomL);
  // the door: hinged on its left (x = dx0), closes in the wall's plane
  const leaf = new THREE.Group(); leaf.position.set(dx0, 0, F - 0.3);
  const dm = new THREE.Mesh(new THREE.BoxGeometry(dx1 - dx0 - 0.05, dh - 0.05, 0.32), std('#2aa3a8', { roughness: 0.45 })); dm.position.set((dx1 - dx0) / 2, dh / 2, 0); leaf.add(dm);
  for (const y of [2.0, 5.0]) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.06), std('#239095', { roughness: 0.5 })); p.position.set((dx1 - dx0) / 2, y, 0.18); leaf.add(p); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), std('#d8b440', { metalness: 0.8, roughness: 0.3 })); knob.position.set(dx1 - dx0 - 0.5, 3.4, 0.3); leaf.add(knob);
  g.add(leaf); g.door = leaf;
  g.doorFront = F;   // the door's outside face is at z = F - 0.3 + 0.16
  shadowAll(g); inner.traverse((o) => { o.castShadow = false; }); fl.castShadow = false;
  return g;
}

// ---------------- the castle ----------------
// segments: { group, delay } rise out of the ground (castle.rise(u)); the gate leaves: castle.gate(open 0..1)
export function castle() {
  const g = new THREE.Group(), sm = stoneMat('#c9c7c2'), smT = stoneMat('#bdbab4');
  const segs = [];
  const O = WC + WT / 2, I = WC - WT / 2;   // 32, 28
  // merlons along a wall's outer strip from a to b (along x if alongX), at the outer coordinate o (the strip o-1.2 .. o)
  const merlons = (geos, alongX, a, b, o, sgn) => {
    for (let c = Math.ceil((a + 2 - 3) / 6) * 6 - 2 + 3; c < b; c += 6) {   // merlon centres at x = 1 mod 6 (gaps at -2 mod 6)
      const lo = Math.max(a, c - 1.25), hi = Math.min(b, c + 1.25); if (hi - lo < 0.6) continue;
      const m = (hi + lo) / 2, L = hi - lo, z = o - sgn * 0.6;
      geos.push(alongX ? sbox(L, 2.6, 1.2, m, HW + 1.3, z) : sbox(1.2, 2.6, L, z, HW + 1.3, m));
    }
  };
  const seg = (geos, delay, key) => { const mesh = new THREE.Mesh(mergeGeometries(geos.map((x) => x.index ? x.toNonIndexed() : x)), sm); mesh.castShadow = true; mesh.receiveShadow = true; const gg = new THREE.Group(); gg.add(mesh); g.add(gg); segs.push({ group: gg, delay, key }); return gg; };
  // front wall (z +), with the gate
  { const L = [], R = [], T = [];
    L.push(sbox(O - GATE, HW, WT, (-O - GATE) / 2, HW / 2, WC)); merlons(L, true, -O + 4.5, -GATE, O, 1);
    R.push(sbox(O - GATE, HW, WT, (O + GATE) / 2, HW / 2, WC)); merlons(R, true, GATE, O - 4.5, O, 1);
    T.push(sbox(GATE * 2, HW - GATE_H, WT, 0, (HW + GATE_H) / 2, WC)); merlons(T, true, -GATE, GATE, O, 1);
    seg(L, 0.0, 'frontL'); seg(R, 0.08, 'frontR'); seg(T, 0.62, 'lintel'); }
  // back wall, side walls (between the corner towers)
  { const B = [sbox(O * 2 - 9, HW, WT, 0, HW / 2, -WC)]; merlons(B, true, -O + 4.5, O - 4.5, -O, -1); seg(B, 0.3, 'back'); }
  for (const sx of [-1, 1]) { const Sg = [sbox(WT, HW, O * 2 - 9, sx * WC, HW / 2, 0)]; merlons(Sg, false, -O + 4.5, O - 4.5, sx * O, sx); seg(Sg, sx < 0 ? 0.16 : 0.22, sx < 0 ? 'left' : 'right'); }
  // corner towers (9 x 9 x 18, merlons round the top)
  const TH = 18, TW = 9;
  g.towerTops = [];
  for (const [sx, sz, dl] of [[-1, 1, 0.04], [1, 1, 0.12], [1, -1, 0.34], [-1, -1, 0.26]]) {
    const cx = sx * WC, cz = sz * WC, G = [sbox(TW, TH, TW, cx, TH / 2, cz)];
    for (const [ox, oz, w, d] of [[0, TW / 2 - 0.6, 2.4, 1.2], [0, -TW / 2 + 0.6, 2.4, 1.2], [TW / 2 - 0.6, 0, 1.2, 2.4], [-TW / 2 + 0.6, 0, 1.2, 2.4], [TW / 2 - 0.6, TW / 2 - 0.6, 1.2, 1.2], [-TW / 2 + 0.6, TW / 2 - 0.6, 1.2, 1.2], [TW / 2 - 0.6, -TW / 2 + 0.6, 1.2, 1.2], [-TW / 2 + 0.6, -TW / 2 + 0.6, 1.2, 1.2]])
      G.push(sbox(w, 2.6, d, cx + ox, TH + 1.3, cz + oz));
    // arrow slits (dark)
    seg(G, dl, 'tower');
    g.towerTops.push(v3(cx, TH, cz));
  }
  // dark arrow slits on the towers' outer faces
  const slitM = std('#1a1816', { roughness: 1 });
  for (const p of g.towerTops) for (const [nx, nz] of [[Math.sign(p.x), 0], [0, Math.sign(p.z)]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(nx ? 0.1 : 0.7, 3.2, nz ? 0.1 : 0.7), slitM); s.position.set(p.x + nx * (TW / 2 + 0.02), 10.5, p.z + nz * (TW / 2 + 0.02));
    g.add(s); (g.slits = g.slits || []).push(s);
  }
  // the gate: two oak leaves on iron hinges at x = +-GATE (z = WC), opening inward
  const wood = new THREE.MeshStandardMaterial({ map: plankTex('#5a3720'), roughness: 0.8 });
  const iron = std('#2a2a2c', { metalness: 0.6, roughness: 0.45 });
  g.leaves = [];
  for (const sx of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(sx * GATE, 0, WC + 0.8);
    const lf = new THREE.Mesh(new THREE.BoxGeometry(GATE - 0.05, GATE_H - 0.05, 0.6), wood); lf.position.set(-sx * GATE / 2, GATE_H / 2, 0); pv.add(lf);
    for (const y of [1.6, 5, 8.4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(GATE - 0.2, 0.35, 0.7), iron); b.position.set(-sx * GATE / 2, y, 0); pv.add(b); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 16), iron); ring.position.set(-sx * 0.7, 4.5, 0.42); pv.add(ring);
    shadowAll(pv); g.add(pv); g.leaves.push(pv);
  }
  // the gate passage's floor and the dark of its ceiling
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(GATE * 2, WT), new THREE.MeshStandardMaterial({ map: pathTex(), roughness: 0.85 })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.04, WC); f.receiveShadow = true; g.add(f); }
  g.gate = (u, t0 = 0) => { void t0; g.leaves.forEach((pv, i) => { pv.rotation.y = (i ? -1 : 1) * (Math.PI / 2 - 0.05) * u; }); };   // both swing inward (-z)
  // the slate roofs on the towers + ACNH banner flags (they pop on at the end)
  g.roofs = g.towerTops.map((p) => {
    const r = new THREE.Group(); r.position.copy(p).add(v3(0, 2.6, 0));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6.9, 10, 4, 1), std('#3c74c8', { roughness: 0.55 })); cone.rotation.y = Math.PI / 4; cone.position.y = 5; r.add(cone);
    const flag = acProp('flag', 5.5); flag.position.y = 9.2; r.add(flag);
    shadowAll(r); g.add(r); r.visible = false; return r;
  });
  // the hinge anchors above the gate for the drawbridge chains
  g.anchors = [-1, 1].map((sx) => v3(sx * 3.6, 12.2, WC + WT / 2 + 0.1));
  for (const a of g.anchors) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 16), iron); r.position.copy(a); r.rotation.y = Math.PI / 2; g.add(r); }
  // ACNH torches on the berm either side of the gate (+ a small flame each, driven by the episode)
  g.torches = [-1, 1].map((sx) => { const tc = acProp('torch', 5.2); tc.position.set(sx * 6.4, 0, WC + WT / 2 + 0.8); g.add(tc); shadowAll(tc); return tc; });
  g.segs = segs;
  // rise: u 0..1 over the build; each segment rises with its own delay; returns the base points that are moving (for dust)
  g.rise = (u) => {
    const moving = [];
    for (const s of segs) {
      const k = clamp((u - s.delay) / 0.38), e = 1 - (1 - k) ** 3, h = s.key === 'tower' ? TH + 2.6 : HW + 2.6;
      s.group.position.y = -h * (1 - e) - (k <= 0 ? 0.5 : 0);
      s.group.visible = k > 0;
      if (k > 0 && k < 1) moving.push(s);
    }
    for (const sl of g.slits) sl.visible = u > 0.75;
    g.leaves.forEach((pv) => { const k = clamp((u - 0.7) / 0.3); pv.position.y = -GATE_H * (1 - (1 - (1 - k) ** 3)); pv.visible = k > 0; });
    g.torches.forEach((tc) => { tc.visible = u >= 1; });
    return moving;
  };
  return g;
}

// ---------------- the bridge ----------------
// local: x across (-W/2..W/2), y 0..T (top), z 0..L (outward). pose(mode, a):
//   'gone'  hidden;  'fall' a: 0 = standing upright on the far bank (its gate end up), 1 = lying across;
//   'lie'   lying across; 'raise' a: 0 lying .. 1 drawn up against the gate (pivot on the hinge line)
export function bridge() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wood = new THREE.MeshStandardMaterial({ map: plankTex('#6e4528'), roughness: 0.75 });
  wood.map.repeat.set(BR_W / 6, BR_L / 6);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(BR_W, BR_T, BR_L), wood); deck.position.set(0, BR_T / 2, BR_L / 2); body.add(deck);
  const iron = std('#2b2b2e', { metalness: 0.6, roughness: 0.4 });
  for (const z of [0.6, BR_L / 2, BR_L - 0.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(BR_W + 0.1, BR_T + 0.1, 0.45), wood.clone()); b.material.color.set('#8a8a8a'); b.position.set(0, BR_T / 2, z); body.add(b); }
  // the ring bolts at the outer end (the chains hook on)
  g.hooks = [-1, 1].map((sx) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 8, 16), iron); r.position.set(sx * 3.6, BR_T + 0.3, BR_L - 1.0); body.add(r); return r; });
  // the hinges (pop on in the insert): two black strap hinges with bolts on the deck's gate end
  g.hinges = [-1, 1].map((sx) => { const h = hinge(); h.position.set(sx * 2.4, BR_T, 0); body.add(h); h.visible = false; return h; });
  shadowAll(g);
  const M = new THREE.Matrix4();
  g.pose = (mode, a = 0) => {
    g.visible = mode !== 'gone'; if (!g.visible) return;
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
    if (mode === 'lie') { g.position.set(0, 0, HINGE_Z); }
    else if (mode === 'fall') {   // pivot on the far end's bottom edge (z = HINGE_Z + L, y = 0): stands upright (gate end up) at a = 0
      const th = (Math.PI / 2) * (1 - a);
      g.position.set(0, 0, HINGE_Z + BR_L); body.position.set(0, 0, -BR_L);   // the body spans local z -L..0 (toward the gate)
      g.rotation.x = th;                                                       // +th about x lifts local -z (the gate end) up
      return;
    } else if (mode === 'raise') {   // pivot on the hinge line, the outer end swings up
      g.position.set(0, 0, HINGE_Z); g.rotation.x = -(Math.PI / 2 - 0.02) * a;
    }
    body.position.set(0, 0, 0);
    void M;
  };
  // world positions of the outer-end hooks (for the chains)
  g.hookAt = () => g.hooks.map((h) => h.getWorldPosition(v3()));
  return g;
}
export function hinge() {
  const g = new THREE.Group(), m = std('#151517', { metalness: 0.55, roughness: 0.4 }), b = std('#5a5a5e', { metalness: 0.8, roughness: 0.3 });
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 3.6), m); strap.position.set(0, 0.07, 1.7); g.add(strap);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 14), m); barrel.rotation.z = Math.PI / 2; barrel.position.set(0, 0.2, -0.1); g.add(barrel);
  for (const z of [0.8, 1.8, 2.9]) { const bo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), b); bo.position.set(0, 0.17, z); g.add(bo); }
  shadowAll(g); return g;
}

// ---------------- a chain: n instanced links from a to b, sagging; .set(a, b, sag, frac) shows the first frac of it ----------------
export function chainLine(n = 40) {
  const geo = new THREE.TorusGeometry(0.32, 0.09, 6, 12); geo.scale(1, 1.5, 1);
  const im = new THREE.InstancedMesh(geo, std('#4a4b4f', { metalness: 0.85, roughness: 0.35 }), n); im.castShadow = true; im.frustumCulled = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = v3(), D = v3(), Sc = v3(1, 1, 1), up = v3(0, 1, 0);
  im.set = (a, b, sag = 0.6, frac = 1) => {
    const L = a.distanceTo(b), cnt = Math.max(2, Math.min(n, Math.round(L / 0.62)));
    let k = 0;
    for (let i = 0; i < cnt; i++) {
      const u = (i + 0.5) / cnt; if (u > frac) break;
      P.copy(a).lerp(b, u); P.y -= sag * 4 * u * (1 - u);
      const u2 = Math.min(1, u + 0.01); D.copy(a).lerp(b, u2); D.y -= sag * 4 * u2 * (1 - u2); D.sub(P).normalize();
      Q.setFromUnitVectors(up, D); Q2.setFromAxisAngle(up, (i % 2) * Math.PI / 2); Q.multiply(Q2);
      M.compose(P, Q, Sc); im.setMatrixAt(k++, M);
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.visible = k > 0;
  };
  im.count = 0;
  return im;
}

// ---------------- small props ----------------
export function padlock() {
  const g = new THREE.Group(), gold = std('#e2b13a', { metalness: 0.85, roughness: 0.25 }), steel = std('#c9ccd2', { metalness: 0.9, roughness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.45, 0.55), gold); body.position.y = -0.4; g.add(body);
  const sh = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.13, 10, 24, Math.PI), steel); sh.position.y = 0.35; g.add(sh);
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.45, 10), steel); l.position.set(sx * 0.52, 0.2, 0); g.add(l); }
  const key = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12), std('#2a2010')); key.rotation.x = Math.PI / 2; key.position.set(0, -0.55, 0.29); g.add(key);
  // the hasp plates on the door and the frame
  const hasp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.12), std('#9a8a5a', { metalness: 0.7, roughness: 0.35 })); hasp.scale.x = 0.8; hasp.position.set(0, 0.35, -0.3); g.add(hasp);
  shadowAll(g); return g;
}
export function pole(L = 19) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, L, 12), std('#f2c51c', { roughness: 0.45 })); p.position.y = L / 2; g.add(p);
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 1.6, 12), std('#22324a')); tape.position.y = L - 3.2; g.add(tape);
  shadowAll(g); g.L = L; return g;
}

// ---------------- the piranhas (ACNH): n fish, each placed per frame ----------------
export function piranhas(scene, n = 40, len = 2.2) {
  const list = Array.from({ length: n }, () => { const f = acProp('fish', len); scene.add(f); f.visible = false; f.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); return f; });
  return list;
}

// ---------------- splashes: crown drops (instanced), foam puffs are the episode's smoke list, rings ----------------
export function splashes(scene, nDrops = 400, nRings = 10, o = {}) {
  const dm = new THREE.MeshStandardMaterial({ color: o.color || '#d8f1ff', roughness: o.rough ?? 0.1, emissive: o.emissive || '#3c9fd6', emissiveIntensity: o.ei ?? 0.35 });
  const drops = new THREE.InstancedMesh(o.chunks ? K.createDebrisChunkGeometry ? new THREE.IcosahedronGeometry(0.22, 0) : new THREE.IcosahedronGeometry(0.22, 0) : new THREE.SphereGeometry(0.16, 8, 6), dm, nDrops); drops.castShadow = !!o.chunks; drops.frustumCulled = false; scene.add(drops);
  const ringGeo = K.createPolarRingGeometry(0.7, 1.0, 64, 1, 0);
  const rings = Array.from({ length: nRings }, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, opacity: 0.8 })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sc = v3(), P = v3();
  return {
    // list: [{ t0, at: Vector3 (water surface), n, speed, up, size, ring, red }] - pure in t
    set(t, list, g = 48) {
      let k = 0, r = 0;
      for (const s of list) {
        const a = t - s.t0; if (a < 0 || a > 2.2) continue;
        const R = rng(Math.round(s.t0 * 1000) + 7);
        for (let i = 0; i < (s.n || 40) && k < nDrops; i++) {
          const ang = R() * Math.PI * 2, sp = (s.speed || 6) * (0.4 + R() * 0.8), up = (s.up || 14) * (0.55 + R() * 0.7), d0 = R() * 0.08;
          const aa = a - d0; if (aa < 0) continue;
          P.set(s.at.x + Math.cos(ang) * sp * aa, s.at.y + up * aa - 0.5 * g * aa * aa, s.at.z + Math.sin(ang) * sp * aa);
          if (P.y < s.at.y - 0.2) continue;
          const vy = up - g * aa, st = 1 + Math.min(1.6, Math.abs(vy) * 0.05), sz = (s.size || 1) * (0.6 + R() * 0.8);
          Q.setFromUnitVectors(v3(0, 1, 0), v3(Math.cos(ang) * sp, vy, Math.sin(ang) * sp).normalize());
          Sc.set(sz / Math.sqrt(st), sz * st, sz / Math.sqrt(st)); M.compose(P, Q, Sc); drops.setMatrixAt(k++, M);
        }
        if (s.ring !== false && r < nRings && a < 1.4) {
          const m = rings[r++], u = a / 1.4; m.visible = true; m.position.set(s.at.x, s.at.y + 0.05, s.at.z); m.scale.setScalar((s.ring || 1) * (1 + 9 * (1 - (1 - u) ** 2)));
          m.material.opacity = 0.75 * (1 - u) ** 1.5; m.material.color.set(s.red ? '#ffd6d6' : '#ffffff');
        }
      }
      drops.count = k; drops.instanceMatrix.needsUpdate = true;
      for (; r < nRings; r++) rings[r].visible = false;
    },
  };
}
void lerp; void smooth; void noise1;
