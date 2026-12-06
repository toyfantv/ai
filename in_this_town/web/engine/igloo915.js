// ep915 (remake of From The Ground Up's "How a Snowdrift Becomes An Igloo", YouTube Short EmJqO41Wx2A): the set kit.
// A cutaway diorama: the snow field is cut along the plane z = 0 (the camera looks at the cut from +z), so the ground shows its
// section (a carved ice-and-firn cliff) under a thin band of snow surface, and every build stands on the cut: the snowdrift
// and its cave, the block igloo (only its back half, z <= 0, so its blocks show their section), the entrance stairs and the
// cold-trap trench, the sleeping bench, the seal-fat lamp, the ice glaze, the burying drift.
//   loadSet915()   Polyfork models (web/assets/polyfork, credits in LICENCE_ep915.md)
//   world(scene)   ground + cut face (two versions: before / after the trench), hills, spruces, rocks, sled, sky dressing
//   drift()        the snowdrift + its cave: .set(dig, cave, collapse)
//   igloo()        the blocks (spiral order) + chinking + ice glaze + the door plug: .set({ built, door, chink, ice })
//   mound()        the blizzard's drift over the igloo: .set(k, dug)
//   lamp(), bench(), saw(), snowfall(), arrows(), label()
// Units: studs (S = 3.4 a metre).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3, rng, lerp, clamp, smooth, noise1 } from './core.js';
import { canvasTex } from './props.js';

export const S = 3.4;
export const IG = { x: 5, rin: 9.6, rout: 11.4, ky: 1.06, rows: 9, emax: 1.36 };   // the igloo: centre, radii, height factor, rows of blocks
export const DR = { x: 4, rx: 17, ry: 10.5, rz: 15 };                             // the snowdrift
export const CAVE = { x: 6.5, rx: 7.2, ry: 5.6, rz: 6.5, mouthH: 3.4 };            // the cave dug into it
export const TR = { x0: -24.5, run: 1.25, rise: 1.0, n: 6, xe: -2.2, roofX0: -9.2, roofX1: -4.4, roofY: -3.4, depth: 7.5 };   // the stairs + trench (cold trap)
export const TRY = -TR.n * TR.rise;          // the trench floor
export const TRX1 = TR.x0 + TR.run * TR.n;   // the stairs' foot
export const BENCH = { x0: 4.4, x1: 14.2, h: 2.4 };   // the sleeping bench inside (right side)
export const LAMP = { x: -0.3 };              // the lamp's block (left of the bench)

// the excavation (section, in x-y; CCW): the stairs from the surface, the trench, up under the igloo's wall into its floor
export function trenchPoly() {
  const p = [[TR.x0, 0]];
  for (let i = 0; i < TR.n; i++) { const x = TR.x0 + TR.run * i, y = -TR.rise * i; p.push([x, y - TR.rise]); p.push([x + TR.run, y - TR.rise]); }
  p.push([TR.xe, TRY]); p.push([TR.xe, 0]); p.push([TR.roofX1, 0]); p.push([TR.roofX1, TR.roofY]); p.push([TR.roofX0, TR.roofY]); p.push([TR.roofX0, 0]);
  return p.reverse();   // as a hole: clockwise
}

const PF = new Map();
export const PF915 = ['snow-laden-spruce-36716e', 'wooden-runner-sled-30bcc1', 'shovel-997c4d', 'medium-rock-e08405', 'large-boulder-a29b99', 'basalt-boulder-a1929c', 'tall-pine-tree-ab4108'];
export async function loadSet915() {
  const ldr = new GLTFLoader();
  await Promise.all(PF915.map(async (id) => { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}
// snow on a model: whiten its upward-facing greens a touch (the spruce already carries snow); rocks get a cold tint
function tint(m, f) { m.traverse((o) => { if (o.isMesh) { o.material = [].concat(o.material).map((mt) => { const c = mt.clone(); f(c); return c; }); if (o.material.length === 1) o.material = o.material[0]; } }); return m; }

// ---------------- textures ----------------
const qn915 = (k, d) => { const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; return q && q.get(k) != null ? Number(q.get(k)) : d; };
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export const TEX = {};
function heightCanvas(W, H, seed, f) { const R = rng(seed), h = new Float32Array(W * H); f(h, R); return h; }
// a normal map from a height field (wraps)
function normalTex(W, H, h, k = 3) {
  return canvasTex(W, H, (g) => { const im = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, hl = h[y * W + ((x - 1 + W) % W)], hr = h[y * W + ((x + 1) % W)], hu = h[((y - 1 + H) % H) * W + x], hd = h[((y + 1) % H) * W + x];
      let nx = (hl - hr) * k, ny = (hd - hu) * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      im.data[i * 4] = (nx * 0.5 + 0.5) * 255; im.data[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; im.data[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); });
}
function texs() {
  if (TEX.cut) return TEX;
  // the cut face: carved firn and ice: vertical gouges, layered strata, chunky relief (a height field -> normal map + colour)
  { const W = 512, H = 512, h = heightCanvas(W, H, 41, (h, R) => {
      const blobs = []; for (let i = 0; i < 260; i++) blobs.push([R() * W, R() * H, 8 + R() * 46, (R() - 0.35) * 1.2, 0.3 + R() * 0.5]);
      // gouges: long vertical scoops (each its own width and depth, wandering a little), chips, faint strata
      void blobs; const gs = []; for (let i = 0; i < 70; i++) gs.push([R() * W, 6 + R() * 26, 0.5 + R() * 1.1, R() * 6.28, 0.4 + R() * 0.8, R() * H, 120 + R() * 380]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = 0.18 * Math.sin((y / H) * Math.PI * 2 * 7 + Math.sin((x / W) * Math.PI * 2 * 2) * 0.9);
      for (const [gx, gw, gd, ph, amp, gy, gl] of gs) for (let yy = 0; yy < gl; yy++) { const y = Math.floor(gy + yy), cx = gx + amp * 14 * Math.sin(yy * 0.02 + ph), k = Math.sin(Math.PI * yy / gl) ** 0.5;
        for (let x = Math.floor(cx - gw); x <= cx + gw; x++) { const d = (x - cx) / gw; if (Math.abs(d) < 1) h[(((y % H) + H) % H) * W + ((x % W) + W) % W] -= gd * k * (1 - d * d); } }
      for (let i = 0; i < 160; i++) { const bx = R() * W, by = R() * H, r = 4 + R() * 14, a = (R() - 0.5) * 1.2; for (let y = Math.floor(by - r); y < by + r; y++) for (let x = Math.floor(bx - r); x < bx + r; x++) { const d = ((x - bx) ** 2 + (y - by) ** 2) / (r * r); if (d < 1) h[(((y % H) + H) % H) * W + ((x % W) + W) % W] += a * (1 - d) ** 2; } }
      for (let i = 0; i < W * H; i++) h[i] += (R() - 0.5) * 0.12; });
    TEX.cutN = normalTex(W, H, h, 1.6);
    TEX.cut = canvasTex(W, H, (g) => { const im = g.createImageData(W, H), c1 = new THREE.Color('#d6e3ef'), c2 = new THREE.Color('#b2c7dc'), c3 = new THREE.Color('#f2f7fb'), c = new THREE.Color();
      for (let i = 0; i < W * H; i++) { const v = h[i], y = Math.floor(i / W); c.copy(c1).lerp(v < 0 ? c2 : c3, clamp(Math.abs(v) * 0.16)); const st = 0.04 * Math.sin(y * 0.11); c.offsetHSL(0, 0, st);
        im.data[i * 4] = c.r * 255; im.data[i * 4 + 1] = c.g * 255; im.data[i * 4 + 2] = c.b * 255; im.data[i * 4 + 3] = 255; }
      g.putImageData(im, 0, 0); });
    for (const t of [TEX.cut, TEX.cutN]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } TEX.cutN.colorSpace = THREE.NoColorSpace; }
  // snow: soft lumps + sparkle grain
  { const W = 256, H = 256, h = heightCanvas(W, H, 43, (h, R) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = 0.5 * Math.sin(x * 0.07 + Math.sin(y * 0.05) * 2) * Math.sin(y * 0.06 + x * 0.02) + (R() - 0.5) * 0.35; });
    TEX.snowN = normalTex(W, H, h, 1.4); TEX.snowN.colorSpace = THREE.NoColorSpace;
    TEX.snow = canvasTex(W, H, (g) => { const R = rng(47); g.fillStyle = '#f4f7fa'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const v = 215 + R() * 40; g.fillStyle = `rgba(${v - 8},${v - 3},${v},${0.25 + R() * 0.35})`; g.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 3); } });
    for (const t of [TEX.snow, TEX.snowN]) t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  // block faces: packed-snow grain with a faint saw-cut texture
  { TEX.block = canvasTex(256, 256, (g, W, H) => { const R = rng(53); g.fillStyle = '#eef2f6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(170,188,205,${0.1 + R() * 0.15})`; g.lineWidth = 1 + R() * 2; const y = R() * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (R() - 0.5) * 8); g.stroke(); }
      for (let i = 0; i < 1800; i++) { const v = 200 + R() * 55; g.fillStyle = `rgba(${v - 10},${v - 4},${v},${0.2 + R() * 0.3})`; g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); } });
    TEX.block.wrapS = TEX.block.wrapT = THREE.RepeatWrapping; }
  // fur (the bench's caribou hide)
  TEX.fur = canvasTex(256, 256, (g, W, H) => { const R = rng(59); g.fillStyle = '#7a5434'; g.fillRect(0, 0, W, H); for (let i = 0; i < 3500; i++) { const x = R() * W, y = R() * H, l = 3 + R() * 9; g.strokeStyle = `rgba(${R() < 0.5 ? '45,28,15' : '170,130,88'},${0.25 + R() * 0.4})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y + l); g.stroke(); } });
  TEX.fur.wrapS = TEX.fur.wrapT = THREE.RepeatWrapping;
  TEX.stone = canvasTex(128, 128, (g, W, H) => { const R = rng(61); g.fillStyle = '#7d8278'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,45,40' : '170,175,165'},${0.15 + R() * 0.2})`; g.fillRect(R() * W, R() * H, 2, 2); } });
  return TEX;
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
export function snowMat(o = {}) { const T = texs(); const m = std({ map: T.snow, normalMap: T.snowN, normalScale: new THREE.Vector2(0.6, 0.6), color: '#ffffff', roughness: 0.82, ...o }); return m; }
export function cutMat(o = {}) { const T = texs(); return std({ map: T.cut, normalMap: T.cutN, normalScale: new THREE.Vector2(0.8, 0.8), color: '#ffffff', roughness: 0.78, ...o }); }


// ShapeGeometry in the cut plane with uvs = world x, y / s
function planeShape(shape, s, z = 0, segs = 24) { const g = new THREE.ShapeGeometry(shape, segs), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { uv.setXY(i, (P.getX(i) + 600) / s, (P.getY(i) + 600) / s); P.setZ(i, z); } return g; }
const toV2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));

// ---------------- the world ----------------
export function world(scene) {
  const T = texs(), w = {};
  const snow = snowMat(); snow.map = T.snow.clone(); snow.map.repeat.set(1, 1); w.snow = snow;
  // the snow surface (y = 0, z <= 0) with the trench's opening (after the dig): two versions
  const surf = (hole) => { const sh = new THREE.Shape(toV2([[-260, 0], [260, 0], [260, 420], [-260, 420]]));
      if (hole) { sh.holes.push(new THREE.Path(toV2([[TR.x0, 0.0], [TR.x0, TR.depth], [TR.roofX0, TR.depth], [TR.roofX0, 0.0]]).reverse())); sh.holes.push(new THREE.Path(toV2([[TR.roofX1, 0.0], [TR.roofX1, TR.depth], [TR.xe, TR.depth], [TR.xe, 0.0]]).reverse())); }
      const g = new THREE.ShapeGeometry(sh, 4), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = -P.getY(i); P.setXYZ(i, x, 0, z); uv.setXY(i, x / 14, z / 14); }
      g.computeVertexNormals(); const m = new THREE.Mesh(g, snowMat({ map: T.snow, normalMap: T.snowN })); m.material.map = T.snow; m.receiveShadow = true; m.castShadow = true; scene.add(m); return m; };
  w.surf0 = surf(false); w.surf1 = surf(true);
  // fix the surface normals up (ShapeGeometry in x/-z flips the winding)
  for (const m of [w.surf0, w.surf1]) { const g = m.geometry; const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } g.computeVertexNormals(); }
  // the cut face: the section of the ground (z = 0), down to y = -110; two versions (the trench cut out of the second)
  const face = (hole) => { const sh = new THREE.Shape(toV2([[-160, -110], [160, -110], [160, 0], [-160, 0]].map(([x, y]) => [x, y])));
      if (hole) sh.holes.push(new THREE.Path(toV2(trenchPoly())));
      const m = new THREE.Mesh(planeShape(sh, 48, 0, 4), cutMat()); m.receiveShadow = true; scene.add(m); return m; };
  w.face0 = face(false); w.face1 = face(true);
  // a snow lip along the cut's top edge (a rounded rim of the surface layer, a little brighter)
  { const g = new THREE.CylinderGeometry(0.35, 0.35, 320, 8, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, snowMat({ color: '#f7fafc' })); m.position.set(0, -0.05, -0.02); m.rotation.x = Math.PI / 2; w.lip = m; m.receiveShadow = true; }
  // the trench's walls: the excavation extruded back from the cut (inside faces only), plus the stair treads lit from above
  { const sh = new THREE.Shape(toV2(trenchPoly().slice().reverse())), g = new THREE.ExtrudeGeometry(sh, { depth: TR.depth, bevelEnabled: false, steps: 1 }); g.translate(0, 0, -TR.depth);
    const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + P.getZ(i)) / 14, P.getY(i) / 14);
    w.trench = new THREE.Mesh(g, snowMat({ side: THREE.BackSide, color: '#e7eef5' })); w.trench.receiveShadow = true; w.trench.castShadow = false; scene.add(w.trench); }
  // the cold air pooling in the trench (a pale blue volume; its level rises)
  { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, -0.5); w.cold = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#8fd0ff', emissive: '#3aa0ff', emissiveIntensity: 0.12, transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.2 }));
    w.cold.renderOrder = 2; scene.add(w.cold); w.cold.visible = false;
    w.setCold = (k) => { w.cold.visible = k > 0.01; const x0 = TRX1, x1 = TR.xe - 0.05, h = (TR.roofY - TRY - 0.1) * k + 0.01; w.cold.position.set((x0 + x1) / 2, TRY + 0.02, -0.05); w.cold.scale.set(x1 - x0, h, TR.depth - 0.1); }; }
  // background: rolling snow hills (back) and far mountains, all dressed
  { const g = new THREE.PlaneGeometry(900, 520, 180, 90); g.rotateX(-Math.PI / 2); const P = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) - 300, d = -z - 55; let y = d > 0 ? Math.min(1, d / 120) ** 1.6 * (14 + 10 * Math.sin(x * 0.012 + 1.3) + 7 * Math.sin(x * 0.031 + z * 0.01) + 4 * Math.sin(x * 0.07)) : -1;
      y += 0.6 * Math.sin(x * 0.11 + z * 0.07); P.setXYZ(i, x, y - 0.4, z); uv.setXY(i, x / 20, z / 20); }
    g.computeVertexNormals(); w.hills = new THREE.Mesh(g, snowMat({ color: '#f3f6fa' })); w.hills.receiveShadow = true; scene.add(w.hills);
    const R = rng(67), rockM = std({ color: '#93a0b0', flatShading: true, roughness: 1 }), capM = std({ color: '#eef3f8', flatShading: true, roughness: 0.9 });
    for (let i = 0; i < 22; i++) { const a = -0.1 * Math.PI + (i / 21) * 1.2 * Math.PI, r = 1300 + R() * 400, h = 90 + R() * 110, rad = 260 + R() * 200;
      const x = Math.cos(a) * r * 1.2, z = -Math.sin(a) * r; if (z > -700) continue;
      const cg = new THREE.ConeGeometry(rad, h, 7 + Math.floor(R() * 4), 3), Pp = cg.attributes.position; for (let k = 0; k < Pp.count; k++) if (Pp.getY(k) < h / 2 - 1) { Pp.setX(k, Pp.getX(k) * (0.8 + R() * 0.4)); Pp.setZ(k, Pp.getZ(k) * (0.8 + R() * 0.4)); } cg.computeVertexNormals();
      const m = new THREE.Mesh(cg, rockM); m.position.set(x, h / 2 - 30, z); m.rotation.y = R() * 6; scene.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.55, h * 0.55, 7, 1), capM); cap.position.set(x, h - 30 - h * 0.275 + 0.5, z); cap.rotation.y = m.rotation.y; scene.add(cap); } }
  // spruces, rocks, a sled, a shovel stuck in the snow: behind the build and to the sides (never in front of the cut)
  { const R = rng(71), put = (id, x, z, s, ry, dy = 0, f) => { let m = pf(id, { x, y: dy, z, ry: ry ?? R() * 6, s }); if (f) m = tint(m, f); scene.add(m); return m; };
    const spots = [];
    for (let i = 0; i < 80; i++) { const x = -190 + R() * 380, z = -75 - R() * 200; spots.push([x, z]); }

    for (const [x, z] of spots) put('snow-laden-spruce-36716e', x, z, 0.9 + R() * 1.0, undefined, -0.3, (mt) => { const hsl = {}; mt.color.getHSL(hsl); if (hsl.s > 0.2) mt.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), hsl.l); });
    const rockF = (mt) => { mt.color.lerp(new THREE.Color('#5f6873'), 0.4); };
    put('large-boulder-a29b99', 27, -9, 1.0, 1.1, -0.6, rockF); put('medium-rock-e08405', 31, -4.5, 1.2, 0.3, -0.2, rockF); put('basalt-boulder-a1929c', -44, -14, 1.1, 2.2, -0.4, rockF);
    put('medium-rock-e08405', -38, -6, 0.9, 1.9, -0.2, rockF); put('large-boulder-a29b99', 58, -30, 1.6, 0.6, -0.8, rockF); put('basalt-boulder-a1929c', -70, -40, 1.8, 0.2, -0.6, rockF);
    // snow caps on the rocks
    for (const [x, z, s] of [[27, -9, 3.1], [31, -4.5, 1.6], [-44, -14, 2.6], [-38, -6, 1.3], [58, -30, 4.6], [-70, -40, 5.0]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), snowMat()); c.scale.set(1, 0.35, 1); c.position.set(x, s * 0.85, z); c.castShadow = c.receiveShadow = true; scene.add(c); }
    w.sled = put('wooden-runner-sled-30bcc1', 22, -6.5, 2.2, 1.35, 0.0);
    w.shovel = put('shovel-997c4d', -36, -3.5, 2.4, 0.4, -0.6); w.shovel.rotation.z = 0.25; }
  // a little snow heaped against the cut corners: nothing in front of the cut (z > 0)
  return w;
}

// ---------------- the snowdrift + its cave ----------------
// The drift is a half ellipsoid (z <= 0) cut at z = 0; its section is a Shape that loses the mouth (dug from the left) and the cave.
// set(dig, cave, collapse): dig 0..1 = the mouth's length; cave 0..1 = the cave's size; collapse 0..1 = the roof caves in (the drift slumps)
export function drift(scene) {
  const g = new THREE.SphereGeometry(1, 64, 32, Math.PI, Math.PI, 0, Math.PI / 2), P0 = g.attributes.position.array.slice();
  const outer = new THREE.Mesh(g, snowMat()); outer.castShadow = outer.receiveShadow = true; scene.add(outer);
  const caveG = new THREE.SphereGeometry(1, 40, 20, Math.PI, Math.PI, 0, Math.PI / 2), cave = new THREE.Mesh(caveG, snowMat({ side: THREE.BackSide, color: '#dfe7f0' })); cave.receiveShadow = true; scene.add(cave);
  const mouthG = new THREE.BoxGeometry(1, 1, 1); mouthG.translate(0.5, 0.5, -0.5); const mouth = new THREE.Mesh(mouthG, snowMat({ side: THREE.BackSide, color: '#e3eaf2' })); mouth.receiveShadow = true; scene.add(mouth);
  const faceM = cutMat({ color: '#eef3f8' }); let face = null, key = '';
  const grp = { outer, cave, mouth, visible: true };
  const ell = (rx, ry, a) => [rx * Math.cos(a), ry * Math.sin(a)];
  grp.set = (dig, cv, col) => {
    const vis = grp.visible; outer.visible = vis; cave.visible = vis && cv > 0.01 && col < 0.5; mouth.visible = vis && dig > 0.01 && col < 0.5; if (face) face.visible = vis; if (!vis) return;
    const ry = lerp(DR.ry, 3.6, col), rx = DR.rx;
    // the outer surface: a lumpy ellipsoid (slumped by the collapse; a dip where the roof fell in)
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2], n = 1 + 0.03 * Math.sin(x * 7 + z * 5) + 0.025 * Math.sin(y * 9 - x * 4);
      const dip = col * 0.35 * Math.exp(-((x * rx + DR.x - CAVE.x) ** 2) / 60); P.setXYZ(i, DR.x + x * rx * n, Math.max(0, y * ry * n * (1 - dip)), z * DR.rz * n); }
    P.needsUpdate = true; g.computeVertexNormals();
    const cs = cv * (1 - col); cave.scale.set(CAVE.rx * Math.max(cs, 1e-3), CAVE.ry * Math.max(cs, 1e-3), CAVE.rz * Math.max(cs, 1e-3)); cave.position.set(CAVE.x, 0, 0);
    // the section: outline CCW around the solid
    const xLeftAt = (y) => DR.x - rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2));
    const h = Math.min(CAVE.mouthH, ry * 0.8), xl = xLeftAt(h), crx = CAVE.rx * cs, cry = CAVE.ry * cs;
    const caveLeftAtH = cry > h ? CAVE.x - crx * Math.sqrt(1 - (h / cry) ** 2) : CAVE.x;
    const xe = col > 0.5 ? xl : lerp(xl, Math.max(xl, cry > h ? caveLeftAtH : CAVE.x - crx), dig);
    mouth.position.set(xl - 0.2, 0, 0); mouth.scale.set(Math.max(0.01, xe - xl + 0.3), h, CAVE.rz * 0.55);
    const k = [dig, cs, col].map((x) => x.toFixed(3)).join(',');
    if (k !== key) { key = k;
      const pts = [], N = 48;
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI; const [x, y] = ell(rx, ry, a); if (DR.x + x < xl - 1e-3 && y < h && dig > 0.01 && col < 0.5) continue; pts.push([DR.x + x, y]); }
      if (dig > 0.01 && col < 0.5) { pts.push([xl, h]); pts.push([xe, h]);
        if (cs > 0.02 && cry > h) { const a0 = Math.asin(h / cry); for (let i = 0; i <= 32; i++) { const a = Math.PI - a0 - (i / 32) * (Math.PI - a0); pts.push([CAVE.x + crx * Math.cos(a), cry * Math.sin(a)]); } }
        else { pts.push([xe, 0]); } }
      pts.push([DR.x + rx, 0]);
      const sh = new THREE.Shape(toV2(pts)); if (face) { face.geometry.dispose(); scene.remove(face); }
      face = new THREE.Mesh(planeShape(sh, 30, 0.0, 6), faceM); face.receiveShadow = true; scene.add(face); }
  };
  return grp;
}

// ---------------- the igloo ----------------
// A spherical shell (x-z radius r, y radius r * ky) of blocks in rows; only the back half (azimuth a in [0, pi]: z = -sin(a) r).
function shellPatch(r0, r1, a0, a1, e0, e1, ky, na = 4, ne = 2) {
  const pos = [], idx = [], P = (r, a, e) => [r * Math.cos(e) * Math.cos(a), r * Math.sin(e) * ky, -r * Math.cos(e) * Math.sin(a)];
  const grid = (fn, nu, nv, flip) => { const b = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...fn(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i, A = q, B = q + 1, C = q + nu + 2, D = q + nu + 1; if (flip) idx.push(A, C, B, A, D, C); else idx.push(A, B, C, A, C, D); } };
  grid((u, v) => P(r1, lerp(a0, a1, u), lerp(e0, e1, v)), na, ne, false);       // outside
  grid((u, v) => P(r0, lerp(a0, a1, u), lerp(e0, e1, v)), na, ne, true);        // inside
  grid((u, v) => P(lerp(r0, r1, v), lerp(a0, a1, u), e0), na, 1, true);         // bottom
  grid((u, v) => P(lerp(r0, r1, v), lerp(a0, a1, u), e1), na, 1, false);        // top
  grid((u, v) => P(lerp(r0, r1, u), a0, lerp(e0, e1, v)), 1, ne, true);         // the a0 end
  grid((u, v) => P(lerp(r0, r1, u), a1, lerp(e0, e1, v)), 1, ne, false);        // the a1 end
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function igloo(scene) {
  const T = texs(), grp = new THREE.Group(); grp.position.set(IG.x, 0, 0); scene.add(grp);
  const blockM = std({ map: T.block, color: '#ffffff', roughness: 0.8, normalMap: T.snowN, normalScale: new THREE.Vector2(0.35, 0.35) });
  const capM = std({ map: T.cut, color: '#f1f5f9', roughness: 0.8 });   // the cut ends (the section) look like the cut face
  const rows = IG.rows, de = IG.emax / rows, gap = 0.09;
  // the section band: a clean arch at z = +0.01 over the blocks' cut ends, with the block-row joints drawn on it (the reference's
  // section look); revealed row by row with the build (a clipping plane), its left foot (the door's two rows) only once plugged
  const clipBand = new THREE.Plane(v3(0, -1, 0), 100);
  const bandTex = canvasTex(1024, 64, (g, W, H) => { const R = rng(83); g.fillStyle = '#e8eff6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const v = 205 + R() * 50; g.fillStyle = `rgba(${v - 12},${v - 5},${v},${0.3 + R() * 0.3})`; g.fillRect(R() * W, R() * H, 2, 2); }
    g.fillStyle = 'rgba(120,145,170,0.85)'; for (let k = 1; k <= rows; k++) for (const th of [k * de, Math.PI - k * de]) g.fillRect(th / Math.PI * W - 2, 0, 4, H);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 0, W, 3); g.fillStyle = 'rgba(110,135,160,0.5)'; g.fillRect(0, H - 4, W, 4); });
  const bandM = std({ map: bandTex, normalMap: T.snowN, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.8, clippingPlanes: [clipBand] });
  const bandG = (th0, th1, n) => { const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 1; j++) { const th = lerp(th0, th1, i / n), r = j ? IG.rout : IG.rin; pos.push(r * Math.cos(th), r * Math.sin(th) * IG.ky, 0.012); uv.push(th / Math.PI, j); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const band = new THREE.Mesh(bandG(0, Math.PI - 2 * de, 160), bandM), bandFoot = new THREE.Mesh(bandG(Math.PI - 2 * de, Math.PI, 24), bandM); band.receiveShadow = bandFoot.receiveShadow = true; grp.add(band, bandFoot);
  const blocks = [];
  for (let k = 0; k < rows; k++) { const e0 = k * de, e1 = (k + 1) * de, em = (e0 + e1) / 2, rm = IG.rout * Math.cos(em), n = Math.max(2, Math.round((Math.PI * rm) / 3.0)), da = Math.PI / n, off = (k % 2) * da * 0.5;
    const cuts = []; for (let i = 0; i <= n; i++) cuts.push(clamp(i * da + (i > 0 && i < n ? off : 0), 0, Math.PI));
    for (let i = 0; i < n; i++) { const a0 = cuts[i] + (i > 0 ? gap / rm : 0), a1 = cuts[i + 1] - (i < n - 1 ? gap / rm : 0), ge = gap / IG.rout;
      const geo = shellPatch(IG.rin, IG.rout, a0, a1, e0 + (k > 0 ? ge : 0), e1 - ge, IG.ky, 5, 2);
      // the block's own centre as its origin (so it can drop in / pop)
      geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(v3()); geo.translate(-c.x, -c.y, -c.z);
      const m = new THREE.Mesh(geo, blockM); m.position.copy(c); m.userData.c = c.clone(); m.castShadow = m.receiveShadow = true; grp.add(m);
      blocks.push({ m, k, a: (a0 + a1) / 2, end: i === 0 || i === n - 1 }); } }
  // the key block (the top cap)
  { const geo = shellPatch(IG.rin, IG.rout, 0, Math.PI, IG.emax, Math.PI / 2, IG.ky, 10, 3); geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(v3()); geo.translate(-c.x, -c.y, -c.z);
    const m = new THREE.Mesh(geo, blockM); m.position.copy(c); m.userData.c = c.clone(); m.castShadow = m.receiveShadow = true; grp.add(m); blocks.push({ m, k: rows, a: Math.PI / 2, key: true }); }
  // build order: a spiral (row by row, each row from the right end (a = 0) round to the left (a = pi))
  blocks.sort((p, q) => p.k - q.k || p.a - q.a); blocks.forEach((b, i) => { b.i = i; });
  // the section caps: a flat half-ring at z = 0 the blocks' ends sit on is the section look; the ends themselves carry the cut texture
  // the door: the left end's two lowest blocks are left out until the door plug (a = pi end, rows 0-1)
  const door = blocks.filter((b) => b.k <= 1 && b.a > Math.PI - 0.55);
  door.forEach((b) => { b.door = true; });
  // chinking: a smooth shell between the blocks' radii (shows only in the gaps), revealed from the bottom up
  const clipChink = new THREE.Plane(v3(0, -1, 0), 0);
  const chinkM = std({ map: T.snow, color: '#f6f9fc', roughness: 0.85, clippingPlanes: [clipChink] });
  const chink = new THREE.Mesh(shellPatch(IG.rin + 0.06, IG.rout - 0.06, 0.004, Math.PI - 0.004, 0, Math.PI / 2, IG.ky, 48, 16), chinkM); grp.add(chink);
  // the ice glaze inside (from the lamp's melt): a glossy pale-blue lining, revealed from the top down; icicle drips
  const clipIce = new THREE.Plane(v3(0, 1, 0), 0);
  const iceM = new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.7, clippingPlanes: [clipIce], side: THREE.DoubleSide, depthWrite: false, emissive: '#5f9fd8', emissiveIntensity: 0.35 });
  const ice = new THREE.Mesh(shellPatch(IG.rin - 0.18, IG.rin - 0.02, 0.01, Math.PI - 0.01, 0.02, Math.PI / 2, IG.ky, 48, 16), iceM); ice.renderOrder = 3; grp.add(ice);
  // an ice-crystal pattern on the glaze (hex cells) as its bump
  iceM.normalMap = canvasTex(256, 256, (g, W, H) => { g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgb(150,150,255)'; g.lineWidth = 5; const s = 32; for (let y = 0; y < H + s; y += s * 0.87) for (let x = 0; x < W + s; x += s * 1.5) { const ox = (Math.round(y / (s * 0.87)) % 2) * s * 0.75; g.beginPath(); for (let a = 0; a < 7; a++) g.lineTo(x + ox + Math.cos(a * Math.PI / 3) * s * 0.5, y + Math.sin(a * Math.PI / 3) * s * 0.5); g.stroke(); } });
  iceM.normalMap.wrapS = iceM.normalMap.wrapT = THREE.RepeatWrapping; iceM.normalMap.repeat.set(6, 3); iceM.normalMap.colorSpace = THREE.NoColorSpace;
  const icicles = []; { const R = rng(73), m = new THREE.MeshPhysicalMaterial({ color: '#e4f3ff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8, emissive: '#3b7bb0', emissiveIntensity: 0.25 });
    for (let i = 0; i < 26; i++) { const a = 0.25 + R() * (Math.PI - 0.5), e = 0.45 + R() * 0.75, r = IG.rin - 0.2, p = v3(r * Math.cos(e) * Math.cos(a), r * Math.sin(e) * IG.ky, -r * Math.cos(e) * Math.sin(a));
      const L = 0.8 + R() * 1.3, c = new THREE.Mesh(new THREE.ConeGeometry(0.16, L, 6), m); c.rotation.x = Math.PI; c.position.copy(p).add(v3(0, -L / 2, 0)); c.userData.L = L; c.userData.p = p; c.userData.t = R(); grp.add(c); icicles.push(c); } }
  return { grp, blocks, door, chink, ice, icicles, blockM, band, bandFoot, nBlocks: blocks.length,
    // built: number of blocks placed (float: the last one is dropping in); door: 0 open .. 1 plugged; chink 0..1; ice 0..1; drip 0..1
    set({ built = 1e9, door: dp = 0, chink: ck = 0, ice: ic = 0, drip = 0, glint = 0, t = 0 }) {
      iceM.emissiveIntensity = 0.35 + 1.2 * glint; iceM.opacity = 0.7 + 0.2 * glint;
      for (const b of blocks) { const c = b.m.userData.c, u = built - b.i; let vis = u > 0;
        if (b.door) vis = vis && (dp > 0.02 ? true : false) || (vis && false);
        if (b.door && dp > 0) { const k = clamp(dp * door.length - door.indexOf(b)); vis = k > 0; b.m.position.copy(c).add(v3(-3 * (1 - k) ** 2, 0, 0)); b.m.scale.setScalar(1); b.m.visible = vis; continue; }
        b.m.visible = vis; if (!vis) continue;
        const k = clamp(u / 1.0), lift = (1 - smooth(0, 1, k)) * 2.2; b.m.position.copy(c).add(v3(c.x * 0.08 * (1 - k), lift, 0)); b.m.rotation.set(0, 0, (1 - k) * 0.25); }
      // the section band: up to the top of the row being laid; the door's foot once plugged
      { const nb = Math.floor(Math.min(built, blocks.length)); let hb = -1; if (nb > 0) { const b = blocks[nb - 1]; hb = b.key ? 99 : IG.rout * IG.ky * Math.sin(Math.min(Math.PI / 2, (b.k + 1) * de)) + 0.01; }
        clipBand.constant = hb; band.visible = nb > 0; bandFoot.visible = dp > 0.98; }
      // the chink: visible up to height ck (in shell height)

      chink.visible = ck > 0.001; clipChink.constant = ck * (IG.rout * IG.ky + 0.3) - 0.01 + 0;
      // clipping planes are in world space: the group sits at y = 0, so no offset
      ice.visible = ic > 0.001; clipIce.constant = -(1 - ic) * (IG.rin * IG.ky) - 0.0;   // keeps y > (1 - ic) * top
      clipIce.normal.set(0, 1, 0); clipIce.constant = -((1 - ic) * IG.rin * IG.ky);
      for (const c of icicles) { const g0 = clamp(drip * 1.6 - c.userData.t * 0.6); c.visible = g0 > 0.02; const s = g0; c.scale.set(1, Math.max(s, 0.02), 1); c.position.copy(c.userData.p).add(v3(0, -c.userData.L * s / 2, 0)); }
      void t;
    } };
}

// the blizzard's drift that buries the igloo (asymmetric: it stops short of the trench on the left); its section is a ring
export function mound(scene) {
  const g = new THREE.SphereGeometry(1, 64, 28, Math.PI, Math.PI, 0, Math.PI / 2), P0 = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, snowMat({ color: '#f3f6f9' })); m.castShadow = m.receiveShadow = true; scene.add(m);
  const faceM = cutMat({ color: '#e8eef4' }); let face = null, key = '';
  const o = { mesh: m, visible: false };
  o.set = (k, dig = 0) => {
    const vis = o.visible && k > 0.01; m.visible = vis; if (face) face.visible = vis; if (!vis) return;
    const L = lerp(IG.rout + 0.3, IG.rout + 2.6, k), Rr = lerp(IG.rout + 0.3, IG.rout + 9, k), Ry = lerp(IG.rout * IG.ky + 0.2, IG.rout * IG.ky + 6.5, k) - dig * 4.5;
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2], n = 1 + 0.02 * Math.sin(x * 6 + z * 4) + 0.02 * Math.sin(y * 8 + x * 3); P.setXYZ(i, IG.x + x * (x < 0 ? L : Rr) * n, y * Ry * n, z * Rr * n); }
    P.needsUpdate = true; g.computeVertexNormals();
    const kk = k.toFixed(3) + dig.toFixed(3); if (kk !== key) { key = kk;
      const pts = []; const N = 56; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI, c = Math.cos(a); pts.push([IG.x + c * (c < 0 ? L : Rr), Math.sin(a) * Ry]); }
      for (let i = 0; i <= 40; i++) { const a = Math.PI - (i / 40) * Math.PI; pts.push([IG.x + Math.cos(a) * (IG.rout - 0.02), Math.sin(a) * (IG.rout - 0.02) * IG.ky]); }
      const sh = new THREE.Shape(toV2(pts)); if (face) { face.geometry.dispose(); scene.remove(face); } face = new THREE.Mesh(planeShape(sh, 30, 0.01, 4), faceM); face.receiveShadow = true; scene.add(face); }
  };
  return o;
}

// the sleeping bench (a raised snow platform, fur hide on top) and the lamp's block
export function bench(scene) {
  const T = texs(), g = new THREE.Group(); scene.add(g);
  const w = BENCH.x1 - BENCH.x0, d = 7.5;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, BENCH.h, d), [snowMat(), snowMat(), snowMat(), snowMat(), cutMat({ color: '#f2f6fa' }), snowMat()]);
  top.position.set((BENCH.x0 + BENCH.x1) / 2, BENCH.h / 2, -d / 2); top.castShadow = top.receiveShadow = true; g.add(top);
  const hide = new THREE.Mesh(new THREE.BoxGeometry(w - 2.2, 0.18, d - 1.6), std({ map: T.fur, color: '#ffffff', roughness: 1 })); hide.position.set((BENCH.x0 + BENCH.x1) / 2 + 0.6, BENCH.h + 0.09, -d / 2 - 0.3); hide.castShadow = hide.receiveShadow = true; g.add(hide);
  const pil = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.2, 4, 10), std({ map: T.fur, color: '#d8c3a8', roughness: 1 })); pil.rotation.x = Math.PI / 2; pil.position.set(BENCH.x1 - 1.8, BENCH.h + 0.6, -d / 2 - 0.3); pil.castShadow = true; g.add(pil);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 2.6), [snowMat(), snowMat(), snowMat(), snowMat(), cutMat({ color: '#f2f6fa' }), snowMat()]); lb.position.set(LAMP.x, 1.0, -1.6); lb.castShadow = lb.receiveShadow = true; g.add(lb);
  return g;
}
// the qulliq: a half-moon soapstone dish of seal fat with a row of moss wicks; flames; a warm point light
export function lamp(scene) {
  const T = texs(), g = new THREE.Group(); g.position.set(LAMP.x, 2.0, -1.6); scene.add(g);
  const sh = new THREE.Shape(); sh.absarc(0, 0, 1.0, 0, Math.PI, false); sh.lineTo(-1.0, 0);
  const dish = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }), std({ map: T.stone, color: '#ffffff', roughness: 0.6 }));
  dish.rotation.x = -Math.PI / 2; dish.position.set(0, 0.0, 0.45); dish.castShadow = true; g.add(dish);
  const fat = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24, 0, Math.PI), std({ color: '#d9c48c', roughness: 0.3, emissive: '#5a3a10', emissiveIntensity: 0.0 })); fat.rotation.x = -Math.PI / 2; fat.position.set(0, 0.44, 0.38); g.add(fat);
  const flameM = new THREE.MeshBasicMaterial({ color: '#ffb347' }), coreM = new THREE.MeshBasicMaterial({ color: '#fff1c4' });
  const flames = []; for (let i = 0; i < 6; i++) { const x = -0.75 + i * 0.3, f = new THREE.Group(); f.position.set(x, 0.48, 0.36); const o = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 8), flameM); o.position.y = 0.2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 8), coreM); c.position.y = 0.11; f.add(o, c); g.add(f); flames.push(f); }
  const light = new THREE.PointLight('#ffb25a', 0, 70, 1.5); light.position.set(0, 1.2, 0.6); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.002; light.shadow.radius = 4; g.add(light);
  return { g, light, flames, fat, set(on, t) { for (const [i, f] of flames.entries()) { const k = clamp(on * 6 - i * 0.6); f.visible = k > 0.02; f.scale.set(1, k * (0.85 + 0.25 * noise1(t * 9 + i * 3.1)), 1); f.rotation.z = 0.12 * noise1(t * 5 + i); }
    light.intensity = on * qn915('lampI', 20) * (0.92 + 0.08 * noise1(t * 7.3)); fat.material.emissiveIntensity = on * 0.9; } };
}
// the snow saw (a long blade on a wooden handle; the hand at the origin, the blade along +y local)
export function saw() {
  const g = new THREE.Group(), steel = std({ color: '#c9d2da', metalness: 0.85, roughness: 0.28 }), wood = std({ color: '#8a5a32', roughness: 0.7 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.34), wood); h.position.y = 0.1; g.add(h);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.0, 0.62), steel); b.position.set(0, 2.0, 0.08); b.castShadow = true; g.add(b);
  for (let i = 0; i < 14; i++) { const tth = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), steel); tth.rotation.x = -Math.PI / 2; tth.position.set(0, 0.6 + i * 0.2, 0.42); g.add(tth); }
  return g;
}
// a snow block in hand / being cut (a box with the cut texture)
export function block() { const T = texs(); const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 1.4), std({ map: T.block, color: '#ffffff', roughness: 0.8 })); m.castShadow = m.receiveShadow = true; return m; }

// falling / blowing snow: pure in t (each flake's height wraps); density 0..1 per frame; wind slants it
export function snowfall(scene, n = 5000) {
  const R = rng(79), base = new Float32Array(n * 4); for (let i = 0; i < n; i++) base.set([-70 + R() * 140, R(), -70 + R() * 130, 0.4 + R() * 0.9], i * 4);
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = canvasTex(64, 64, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
  const m = new THREE.PointsMaterial({ map: tex, size: 0.36, transparent: true, depthWrite: false, color: '#ffffff', sizeAttenuation: true, fog: false });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
  return { p, set(t, dens, wind = 0, cam) { const k = Math.floor(n * clamp(dens)); g.setDrawRange(0, k); p.visible = k > 0; if (!k) return;
    const H = 60, ox = cam ? cam.x : 0, oz = cam ? cam.z - 40 : 0;
    for (let i = 0; i < k; i++) { const bx = base[i * 4], by = base[i * 4 + 1], bz = base[i * 4 + 2], sp = base[i * 4 + 3], fall = (by * H + t * 7 * sp) % H, y = 40 - fall;
      let x = bx + wind * fall * 1.1 + 0.6 * Math.sin(t * 1.3 * sp + i); x = ((x - ox + 70) % 140 + 140) % 140 - 70 + ox; pos.set([x, y - 8, bz + oz + 0.6 * Math.cos(t * 1.1 + i)], i * 3); }
    g.attributes.position.needsUpdate = true; } };
}

// flow arrows (warm air): a chain of chevron sprites moving along a polyline (world points), pure in t
export function arrows(scene, color = '#ffa84a', n = 24) {
  const tex = canvasTex(128, 128, (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 22; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(20, 64); c.lineTo(96, 64); c.moveTo(70, 34); c.lineTo(102, 64); c.lineTo(70, 94); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 13; c.beginPath(); c.moveTo(20, 64); c.lineTo(96, 64); c.moveTo(70, 34); c.lineTo(102, 64); c.lineTo(70, 94); c.stroke(); });
  const sp = []; for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthTest: false, depthWrite: false, fog: false }); const s = new THREE.Sprite(m); s.renderOrder = 20; s.visible = false; scene.add(s); sp.push(s); }
  // paths: [{ pts: [Vector3...], t0, t1, count, speed, size }]; the sprite turns with the path (screen-space angle from the camera)
  return { set(t, paths, cam) { let k = 0;
    for (const p of paths) { if (t < p.t0 || t > p.t1) continue; const fade = Math.min(1, (t - p.t0) / 0.25, (p.t1 - t) / 0.25), L = []; let tot = 0; for (let i = 1; i < p.pts.length; i++) { const d = p.pts[i].distanceTo(p.pts[i - 1]); L.push(d); tot += d; }
      for (let j = 0; j < (p.count || 5) && k < n; j++) { let s = (((t - p.t0) * (p.speed || 4) + (j / (p.count || 5)) * tot) % tot); let i = 0; while (i < L.length - 1 && s > L[i]) { s -= L[i]; i++; }
        const a = p.pts[i], b = p.pts[i + 1], q = a.clone().lerp(b, clamp(s / L[i])), spr = sp[k++]; spr.visible = true; spr.position.copy(q); spr.scale.setScalar(p.size || 1.6); spr.material.opacity = fade;
        if (cam) { const A = a.clone().project(cam), B = b.clone().project(cam); spr.material.rotation = Math.atan2((B.y - A.y) * 16, (B.x - A.x) * 9); } } }
    for (; k < n; k++) sp[k].visible = false; } };
}
// a world-space text label (sprite, always on top)
export function label(scene, text, color = '#ffffff', size = 1) {
  const W = 512, H = 160, tex = canvasTex(W, H, (c) => { c.clearRect(0, 0, W, H); c.font = '900 92px ITTInter, Arial Black, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#000'; c.lineWidth = 18; c.strokeText(text, W / 2, H / 2 + 4); c.fillStyle = color; c.fillText(text, W / 2, H / 2 + 4); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.scale.set(6.4 * size, 2.0 * size, 1); s.renderOrder = 21; s.visible = false; scene.add(s);
  return s;
}
export { smooth, lerp, clamp, R1 };
