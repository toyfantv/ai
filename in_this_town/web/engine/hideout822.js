// ep822 (remake of Backyard Films' "How a River in Your Backyard Becomes a Secret Hideout", YouTube Short NIZbpB70Lns): the set kit.
// A cutaway diorama: the backyard and the river are cut off at z = 0 (the camera stands at z > 0 and sees the soil's strata on the cut
// face), so the room dug into the bank shows from the front, like the reference.
//   loadSet822()       the Polyfork models (web/assets/polyfork, credits in LICENCE_ep822.md)
//   world(scene)       the soil blocks round the room (strata on every cut face, grass on top), the ledge, the channel, the far bank,
//                      the stairs down the bank, water (river + the room's water), the house, fences, trees, flowers, clouds
//   .setDig(xf)        the room's undug soil: x -14..xf (xf from the wall's inside -1.2 to -14)
//   .setRiver(y, x0)   the river's surface height and where it starts (0: over the ledge, 4: the channel only, BAGX1: behind the bags)
//   .setRoomWater(y)   the water standing in the room and on the ledge (null: none)
// Props: sandbags (instanced), boards + poles, the blanket, the metal sheet, the bean bag, the fishing rod, snacks, the sign, string
// lights, the lantern, the shovel, the cap.
// Units: studs (S = 3.4 a metre). Grass at y = 0; the river face of the near bank is x = 0; the river runs along -z.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, lerp } from './core.js';
import { canvasTex } from './props.js';
import { treeShape, treeSet } from './forest.js';
import { clouds } from './atmos.js';
import { plankTex } from './bridge799.js';

export const S = 3.4;
export const FLOOR = -12.2;        // the room's floor = the ledge's top
export const CEIL = -5.6;          // the room's ceiling
export const RX0 = -14, RX1 = -1.2, RZ0 = -12;   // the room: x RX0..RX1 (RX1 = the wall's inside), z RZ0..0
export const DZ0 = -8.4, DZ1 = -3.6, DTOP = -6.7; // the doorway in the wall (x -1.2..0)
export const LEDGE = 4;            // the ledge x 0..4
export const BED = -15.5, FAR = 18; // the channel's bed (x 4..18), the far bank's face
export const HIGH = -2.6;          // the river at the start
export const LOW = -13.0;          // summer
export const BAGX = 2.95, BAGX1 = 3.95, BAG_H = 0.86, BAG_L = 1.55;   // the bag wall's centre line, its river face, a bag's height / length
export const BAGZ0 = -33.5, BAGZ1 = -0.6;
export const STAIR = { x0: 0, x1: 2.2, zTop: -40, zBot: -26, n: 10 };   // steps down the bank face, top (y 0) at zTop
export const HOLE = { x0: -8.2, x1: -5.8, z0: -2.6, z1: 0 };            // where the dog digs through (open on the cut face)
export const SHEET_Y = -0.95;

const PF = new Map();
export const PF822 = ['farm-dog-723730', 'shovel-997c4d', 'two-storey-family-house-c63c4a', 'wooden-fence-section-d72055', 'backyard-garden-shed-38d79f',
  'broadleaf-oak-997c22', 'apple-tree-ef0ba0', 'berry-bush-ee4812', 'flower-bed-708e73', 'camp-cooler-8ba941', 'garden-rock-7f5d60', 'river-stone-cluster-0b55bc',
  'reed-bed-bbbefb', 'cattail-reed-6abbb3'];
export async function loadSet822() {
  const ldr = new GLTFLoader();
  await Promise.all(PF822.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g); }));
}
export const pfClips = (id) => PF.get(id).animations;
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}

// ---------------- textures ----------------
const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); return t; };
function specks(w, h, base, list, seed = 1) {
  return canvasTex(w, h, (c) => {
    const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [col, n, s0, s1, a] of list) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()); c.globalAlpha = a * (0.5 + r() * 0.5); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
  });
}
const grassTex = () => specks(512, 512, '#5fa443', [['#4c8f35', 900, 2, 9, 0.55], ['#7cbd52', 900, 1.5, 6, 0.55], ['#3b7a29', 260, 1, 3, 0.6], ['#9bd06b', 260, 1, 2.5, 0.5]], 3);
const floorTex = () => specks(512, 512, '#5b4a3f', [['#4a3b31', 900, 2, 10, 0.55], ['#6e5a4b', 700, 1.5, 7, 0.5], ['#2f2620', 300, 1, 3, 0.7], ['#8d8580', 160, 1.5, 3.5, 0.8]], 7);
// the cut face: v = (y + 41) / 41.6 (grass at the top), u repeats every 32 studs along x (or z on the side faces)
const SV = (y) => (y + 41) / 41.6;
function strataTex() {
  const W = 512, H = 1024, py = (y) => (1 - SV(y)) * H;   // canvas y for a world y
  const t = canvasTex(W, H, (c) => {
    const r = rng(17);
    const band = (y0, y1, col, wob = 10, ph = 0) => {   // a band from world y0 (top) to y1 with a wavy tileable top edge
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, py(y0) + wob * Math.sin((x / W) * Math.PI * 2 * 3 + ph) + wob * 0.5 * Math.sin((x / W) * Math.PI * 2 * 7 + ph * 2));
      c.lineTo(W, H); c.closePath(); c.fill(); void y1;
    };
    c.fillStyle = '#8a5b34'; c.fillRect(0, 0, W, H);
    band(-0.9, -6, '#7d5130', 5, 1);        // dark topsoil
    band(-4.8, -14, '#b97a45', 9, 2);       // clay
    band(-9.5, -16, '#c88b4f', 8, 0.5);     // orange clay
    band(-17.5, -26, '#a76a3d', 10, 3);
    band(-27, -41, '#6f4b32', 12, 4);       // deep
    // pebbles and roots
    for (let i = 0; i < 1600; i++) { const x = r() * W, y = r() * H, s = 1 + r() * 3.5; c.globalAlpha = 0.35 + r() * 0.4; c.fillStyle = r() < 0.5 ? '#5a3c25' : '#d6a66f'; c.beginPath(); c.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); c.fill(); }
    for (let i = 0; i < 110; i++) { const x = r() * W, y = py(-2 - r() * 34), s = 3 + r() * 6; c.globalAlpha = 0.9; c.fillStyle = ['#6e6a66', '#8d8781', '#4f4b48'][i % 3]; c.beginPath(); c.ellipse(x, y, s, s * 0.75, r() * 3, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(x - s * 0.3, y - s * 0.3, s * 0.35, s * 0.25, 0, 0, 7); c.fill(); }
    c.globalAlpha = 0.5; c.strokeStyle = '#4a3020'; c.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { let x = r() * W, y = py(-1) + r() * 40; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 14; y += 4 + r() * 8; c.lineTo(x, y); } c.stroke(); }
    c.globalAlpha = 1;
    // the grass strip on top: a green band with blades poking up
    c.fillStyle = '#4f9a37'; c.fillRect(0, 0, W, py(-0.55));
    for (let x = 0; x < W; x += 2) { c.fillStyle = r() < 0.5 ? '#63b046' : '#3e832b'; c.fillRect(x, py(-0.55) - 2, 2, 3 + r() * 5); }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8;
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

// a soil box: strata on the sides (world-space uv), a chosen material on top
let MATS = null;
function mats() {
  if (MATS) return MATS;
  const strata = new THREE.MeshStandardMaterial({ map: strataTex(), roughness: 0.97 });
  const grass = new THREE.MeshStandardMaterial({ map: rep(grassTex(), 1, 1), roughness: 0.95 });
  const floor = new THREE.MeshStandardMaterial({ map: rep(floorTex(), 1, 1), roughness: 0.92 });
  const mud = new THREE.MeshStandardMaterial({ color: '#3f362f', roughness: 0.6 });
  return (MATS = { strata, grass, floor, mud });
}
export function soilBox(x0, x1, y0, y1, z0, z1, top = 'grass') {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i);
    if (Math.abs(ny) > 0.5) UV.setXY(i, x / 9, z / 9);
    else if (Math.abs(nx) > 0.5) UV.setXY(i, z / 32, SV(y));
    else UV.setXY(i, x / 32, SV(y));
  }
  const M = mats(), tm = M[top];
  const m = new THREE.Mesh(g, [M.strata, M.strata, tm, M.strata, M.strata, M.strata]); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------------- the world ----------------
export function world(scene) {
  const W = {}, G = new THREE.Group(); scene.add(G); W.g = G;
  const add = (m) => { G.add(m); return m; };
  const ZB = -420;
  // the near bank round the room
  add(soilBox(-260, RX0, -41, 0, ZB, 0));
  add(soilBox(RX0, LEDGE, -41, FLOOR, ZB, 0, 'floor'));                 // under the room and the ledge (the room floor, the ledge top)
  add(soilBox(RX0, 0, FLOOR, 0, ZB, RZ0));                              // behind the room
  // the roof over the room, with the plug the dog digs out
  for (const [x0, x1, z0, z1] of [[RX0, HOLE.x0, RZ0, 0], [HOLE.x1, 0, RZ0, 0], [HOLE.x0, HOLE.x1, RZ0, HOLE.z0], [HOLE.x0, HOLE.x1, HOLE.z1, 0]]) if (z1 - z0 > 0.01) add(soilBox(x0, x1, CEIL, 0, z0, z1));
  W.plug = add(soilBox(HOLE.x0, HOLE.x1, CEIL, 0, HOLE.z0, HOLE.z1));
  // the wall between the room and the river, with its doorway
  add(soilBox(RX1, 0, FLOOR, CEIL, RZ0, DZ0)); add(soilBox(RX1, 0, FLOOR, CEIL, DZ1, 0)); add(soilBox(RX1, 0, DTOP, CEIL, DZ0, DZ1));
  W.doorFill = add(soilBox(RX1, 0, FLOOR, DTOP, DZ0, DZ1));
  // the undug room (scaled along x)
  W.fill = null; W.lastXf = null;
  W.setDig = (xf) => {   // rebuilt when it changes, so the strata keep their world-space scale
    xf = Math.round(xf * 50) / 50; if (xf === W.lastXf) return; W.lastXf = xf;
    if (W.fill) { G.remove(W.fill); W.fill.geometry.dispose(); W.fill = null; }
    if (xf > RX0 + 0.02) W.fill = add(soilBox(RX0, xf, FLOOR, CEIL, RZ0, 0, 'floor'));
  };
  // the channel and the far bank
  add(soilBox(LEDGE, FAR, -41, BED, ZB, 0, 'mud'));
  add(soilBox(FAR, 260, -41, 0, ZB, 0));
  // the stairs down the bank face (stone-edged earth steps)
  { const s = STAIR, n = s.n, rise = -FLOOR / n, run = (s.zBot - s.zTop) / n, M = mats();
    const sm = new THREE.MeshStandardMaterial({ color: '#8f8a82', roughness: 0.9 });
    for (let i = 0; i < n; i++) {
      const yTop = FLOOR + rise * (i + 1), z1 = s.zBot - run * i, z0 = z1 - run;
      add(soilBox(s.x0, s.x1, FLOOR, yTop - 0.25, z0, z1, 'floor'));
      const cap = new THREE.Mesh(new THREE.BoxGeometry(s.x1 - s.x0 + 0.1, 0.25, run + 0.05), sm); cap.position.set((s.x0 + s.x1) / 2, yTop - 0.125, (z0 + z1) / 2); cap.castShadow = cap.receiveShadow = true; add(cap);
    }
    W.stairY = (z) => { const u = (s.zBot - z) / (s.zBot - s.zTop); return u <= 0 ? FLOOR : u >= 1 ? 0 : FLOOR + rise * Math.min(n, Math.floor(u * n) + 1); };
    void M; }
  // water: the river (a box: its top and its cut face), the room's water
  { const wn = rippleNormal(); wn.repeat.set(2, 30);
    W.waterMat = new THREE.MeshStandardMaterial({ color: '#2f8fd2', roughness: 0.18, metalness: 0.05, normalMap: wn, normalScale: new THREE.Vector2(0.5, 0.5), emissive: '#0e4f80', emissiveIntensity: 0.35, transparent: true, opacity: 0.8, depthWrite: true });
    const bx = new THREE.BoxGeometry(1, 1, 1); bx.translate(0.5, 0.5, -0.5);   // x 0..1, y 0..1, z -1..0
    W.river = new THREE.Mesh(bx, W.waterMat); W.river.renderOrder = 2; W.river.receiveShadow = true; add(W.river);
    W.setRiver = (y, x0 = LEDGE) => { const yb = x0 < LEDGE ? FLOOR : BED; W.river.position.set(x0, yb, 0); W.river.scale.set(FAR - x0 - 0.01, Math.max(0.01, y - yb), -ZB); };
    W.roomMat = W.waterMat.clone(); W.roomMat.opacity = 0.72; W.roomMat.normalMap = wn;
    W.room = new THREE.Mesh(bx, W.roomMat); W.room.renderOrder = 2; add(W.room);
    W.setRoomWater = (y, x1 = BAGX - 0.75) => { W.room.visible = y != null && y > FLOOR + 0.01; if (!W.room.visible) return; W.room.position.set(RX0 + 0.01, FLOOR, -0.02); W.room.scale.set(x1 - RX0 - 0.02, y - FLOOR, -BAGZ0 - 0.02); };
    W.flow = (t) => { wn.offset.set(0.02 * Math.sin(t * 0.3), -t * 0.08); }; }
  // the backyard: the house (its back door toward the river), the shed, fences, trees, bushes, flowers
  W.house = add(pf('two-storey-family-house-c63c4a', { x: -46, z: -40, ry: 0, s: 1 }));
  add(pf('backyard-garden-shed-38d79f', { x: -30, z: -86, ry: Math.PI / 2 }));
  { const f = pf('wooden-fence-section-d72055'), b = new THREE.Box3().setFromObject(f), len = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), along = (b.max.x - b.min.x) > (b.max.z - b.min.z);
    for (let z = -6; z > -200; z -= len) add(pf('wooden-fence-section-d72055', { x: FAR + 7, z: z - len / 2, ry: along ? Math.PI / 2 : 0 }));     // the far bank's fence
    for (let x = -14; x > -120; x -= len) add(pf('wooden-fence-section-d72055', { x: x - len / 2, z: -122, ry: along ? 0 : Math.PI / 2 }));    // the back fence
    W.fenceLen = len; }
  const shapes = [treeShape({ seed: 3, h: 22, r0: 1.4, r1: 0.75, spread: 12, clumps: 14, cols: ['#2b5c2a', '#4f8a3f', '#8cc163'] }),
    treeShape({ seed: 7, h: 26, r0: 1.6, r1: 0.85, spread: 13, clumps: 15, cols: ['#2f6230', '#58944a', '#95c86c'] })];
  const list = [], rt = rng(21);
  for (let i = 0; i < 90; i++) { const x = FAR + 14 + rt() * 160, z = -20 - rt() * 300; list.push({ x, z, s: 0.7 + rt() * 0.5, yaw: rt() * 6.28, shape: i % 2 }); }
  for (let i = 0; i < 60; i++) { const x = -70 - rt() * 160, z = -10 - rt() * 300; list.push({ x, z, s: 0.7 + rt() * 0.5, yaw: rt() * 6.28, shape: i % 2 }); }
  for (const [x, z] of [[-24, -70], [-12, -104], [-60, -96], [30, -40], [44, -78], [36, -120], [-30, -128], [-4, -150], [10, -170]]) list.push({ x, z, s: 0.9 + rt() * 0.25, yaw: rt() * 6.28, shape: list.length % 2 });
  W.trees = treeSet(scene, shapes, list);
  add(pf('broadleaf-oak-997c22', { x: -26, z: -18, ry: 0.7, s: 1.2 }));
  add(pf('apple-tree-ef0ba0', { x: -62, z: -20, ry: 2.1, s: 1.3 }));
  for (const [id, x, z, s, ry] of [['berry-bush-ee4812', -18, -30, 1.1, 0.4], ['berry-bush-ee4812', -34, -24, 1.0, 1.4], ['flower-bed-708e73', -22, -8, 1.0, 0], ['flower-bed-708e73', -36, -9, 1.0, 0.3],
    ['berry-bush-ee4812', 26, -14, 1.0, 2], ['garden-rock-7f5d60', -16, -14, 0.8, 1], ['camp-cooler-8ba941', -40, -30, 1.0, 0.6],
    ['river-stone-cluster-0b55bc', 9, -60, 1.1, 1.2], ['river-stone-cluster-0b55bc', 14, -110, 1.0, 0.2]]) add(pf(id, { x, y: id.startsWith('river') ? BED : 0, z, ry, s }));
  for (let i = 0; i < 14; i++) { const z = -20 - i * 13 - rt() * 6; add(pf(['reed-bed-bbbefb', 'cattail-reed-6abbb3'][i % 2], { x: FAR - 1.2 - rt(), y: BED, z, ry: rt() * 6, s: 1.0 + rt() * 0.4 })); }
  // grass tufts and little flowers on both banks (not on the room's roof patch the dog digs, nor the hole)
  { const blade = new THREE.PlaneGeometry(0.2, 0.55); blade.translate(0, 0.27, 0);
    const parts = []; for (let i = 0; i < 5; i++) { const b = blade.clone(); b.rotateZ((i - 2) * 0.22); b.rotateY(i * 1.1); b.translate((i - 2) * 0.1, 0, 0); parts.push(b); }
    const g = mergeGeometries(parts), m = new THREE.MeshStandardMaterial({ color: '#5fa43e', roughness: 0.9, side: THREE.DoubleSide });
    const tl = [], tr = rng(33);
    for (let i = 0; i < 4200; i++) { const s = tr() < 0.75 ? -1 : 1, x = s < 0 ? -0.4 - Math.pow(tr(), 1.4) * 80 : FAR + 0.4 + tr() * 50, z = -0.3 - tr() * 130;
      if (x > HOLE.x0 - 1.5 && x < HOLE.x1 + 1.5 && z > HOLE.z0 - 1.5 && z < HOLE.z1 + 1.5) continue; if (x > -1.2 && x < 0 && z < STAIR.zBot) continue;
      tl.push({ x, z, yaw: tr() * 6.3, s: 0.8 + tr() * 1.0, h: tr() }); }
    const im = new THREE.InstancedMesh(g, m, tl.length); im.receiveShadow = true; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    tl.forEach((t, i) => { M.compose(v3(t.x, 0, t.z), q.setFromAxisAngle(v3(0, 1, 0), t.yaw), v3(t.s, t.s * (0.8 + t.h), t.s)); im.setMatrixAt(i, M); im.setColorAt(i, c.setHSL(0.27 + t.h * 0.05, 0.5, 0.34 + t.h * 0.14)); });
    G.add(im);
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 420), fr = rng(5), cols = ['#ffffff', '#ffd23f', '#ff6fa3', '#b388ff', '#ff5a4a'];
    for (let i = 0; i < 420; i++) { const x = i % 5 === 0 ? FAR + 1 + fr() * 30 : -1 - fr() * 46, z = -0.5 - fr() * 70; M.compose(v3(x, 0.5 + fr() * 0.35, z), q.identity(), v3(1, 0.6, 1)); fl.setMatrixAt(i, M); fl.setColorAt(i, c.set(cols[i % 5])); }
    G.add(fl); }
  W.clouds = clouds(scene, { count: 9, y: 230, spread: 900, size: 34, seed: 4 });
  return W;
}

// ---------------- props ----------------
function burlapTex() {
  const t = canvasTex(256, 256, (c) => {
    const r = rng(4); c.fillStyle = '#a98a5c'; c.fillRect(0, 0, 256, 256);
    c.globalAlpha = 0.35; for (let i = 0; i < 256; i += 4) { c.fillStyle = r() < 0.5 ? '#86693f' : '#c2a473'; c.fillRect(i, 0, 2, 256); c.fillRect(0, i + 1, 256, 2); }
    c.globalAlpha = 0.5; c.fillStyle = '#8a6c44'; for (let i = 0; i < 120; i++) c.fillRect(r() * 256, r() * 256, 2 + r() * 4, 1);
    c.globalAlpha = 1;
  });
  return rep(t, 2, 2);
}
// a sandbag: a pillow with a tied end, its long axis along z, bottom at y = 0
export function bagGeometry() {
  const g = new THREE.SphereGeometry(0.5, 20, 12), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); y = y < 0 ? y * 0.35 : y; const sq = 1 - 0.12 * Math.abs(z * 2) ** 4; P.setXYZ(i, x * 1.75 * sq, (y + 0.175) * BAG_H / 0.675, z * BAG_L); }
  g.computeVertexNormals(); return g;
}
export function sandbags(n) {
  const im = new THREE.InstancedMesh(bagGeometry(), new THREE.MeshStandardMaterial({ map: burlapTex(), roughness: 0.95, color: '#ffffff' }), n);
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
}
export function board(len = 12.6, w = 1.7) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.28, w), new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.82, color: '#e8d2b4' })); m.castShadow = m.receiveShadow = true; return m;
}
export function pole(h = 6.3, r = 0.34) {
  const g = new THREE.CylinderGeometry(r, r * 1.08, h, 14); g.translate(0, h / 2, 0);
  const tex = canvasTex(64, 256, (c) => { const R = rng(9); c.fillStyle = '#8a5d36'; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${70 + R() * 30},${40 + R() * 20},${20},0.5)`; c.beginPath(); const x = R() * 64; c.moveTo(x, 0); c.lineTo(x + (R() - 0.5) * 6, 256); c.stroke(); } });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.castShadow = m.receiveShadow = true; return m;
}
// the blanket: hangs from a rod over the doorway, in the plane x = const, unrolling down (set(u): 0 rolled up .. 1 down)
export function blanket() {
  const w = DZ1 - DZ0 + 1.2, h = DTOP - FLOOR + 0.9;
  const tex = canvasTex(256, 256, (c) => { const R = rng(31); c.fillStyle = '#6b4a31'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { c.fillStyle = R() < 0.5 ? '#5b3e28' : '#7c573a'; c.globalAlpha = 0.5; c.fillRect(R() * 256, R() * 256, 2 + R() * 3, 2 + R() * 3); } c.globalAlpha = 0.8; c.fillStyle = '#4a3220'; c.fillRect(0, 0, 256, 6); c.fillRect(0, 250, 256, 6); for (let i = 0; i < 256; i += 10) c.fillRect(i, 250, 3, 6); c.globalAlpha = 1; });
  const g = new THREE.PlaneGeometry(w, h, 16, 16); g.translate(0, -h / 2, 0); g.rotateY(Math.PI / 2);   // faces +x, hangs down from y = 0
  const base = Float32Array.from(g.attributes.position.array);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.98, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, w, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.98 })); roll.rotation.x = Math.PI / 2;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, w + 0.8, 8), new THREE.MeshStandardMaterial({ color: '#4b3a2a', roughness: 0.7 })); rod.rotation.x = Math.PI / 2;
  const grp = new THREE.Group(); grp.add(m, roll, rod); grp.cloth = m; grp.roll = roll; grp.h = h;
  // u: how far down; wave: a little sway (pure in t)
  grp.set = (u, t) => {
    const P = g.attributes.position, hh = h * Math.max(0.02, u);
    for (let i = 0; i < P.count; i++) { const y0 = base[i * 3 + 1], z = base[i * 3 + 2], k = -y0 / h; const y = -k * hh; P.setXYZ(i, base[i * 3] + 0.12 * Math.sin(z * 2.1 + t * 1.6) * k * 0.6 + 0.05, y, z); }
    P.needsUpdate = true; g.computeVertexNormals();
    roll.position.y = -hh; roll.visible = u < 0.98; roll.scale.setScalar(1); roll.position.x = 0.32;
  };
  return grp;
}
// the metal sheet laid under the grass (x -13.4..-0.3, z -11.6..-0.4); its cut edge shows on the cut face
export function sheet() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(13.1, 0.16, 11.66), new THREE.MeshStandardMaterial({ color: '#a8b2ba', roughness: 0.32, metalness: 0.85 }));
  m.castShadow = m.receiveShadow = true; return m;   // centred; laid at (-6.85, SHEET_Y, -5.81): z -11.64..+0.02
}
// the bean bag: a slumped teardrop (red), squash(k) for the flop
export function beanBag() {
  const g = new THREE.SphereGeometry(1.5, 32, 20), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); y = y < 0 ? y * 0.45 : y * (1 - 0.15 * (z / 1.5)); x *= 1 + 0.1 * (1 - y / 1.5); P.setXYZ(i, x, y + 0.68, z * 1.1); }
  g.computeVertexNormals();
  const tex = canvasTex(256, 256, (c) => { const R = rng(3); c.fillStyle = '#d4251c'; c.fillRect(0, 0, 256, 256); c.globalAlpha = 0.25; for (let i = 0; i < 900; i++) { c.fillStyle = R() < 0.5 ? '#a8150f' : '#ff4a3a'; c.fillRect(R() * 256, R() * 256, 2, 2); } c.globalAlpha = 0.6; c.strokeStyle = '#9c140e'; c.lineWidth = 3; for (const y of [64, 128, 192]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } c.globalAlpha = 1; });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, color: '#ffffff' })); m.castShadow = m.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(m); grp.bag = m; return grp;
}
export function fishingRod() {
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#202428', roughness: 0.4, metalness: 0.4 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.08, 7.2, 8), new THREE.MeshStandardMaterial({ color: '#2a4f8a', roughness: 0.35, metalness: 0.2 })); rod.position.y = 3.6; g.add(rod);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.2, 10), new THREE.MeshStandardMaterial({ color: '#c9a36a', roughness: 0.9 })); grip.position.y = 0.8; g.add(grip);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 14), dark); reel.rotation.z = Math.PI / 2; reel.position.set(0.24, 1.55, 0); g.add(reel);
  for (const y of [2.6, 4.0, 5.3, 6.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 12), dark); r.position.set(0.07, y, 0); r.rotation.y = Math.PI / 2; g.add(r); }
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.6, 4), new THREE.MeshBasicMaterial({ color: '#f0f0f0' })); line.position.set(0.08, 6.4, 0); g.add(line);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff3a2a', roughness: 0.4 })); bob.position.set(0.08, 5.6, 0); g.add(bob);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
// snacks: a crate with chip bags, a soda can
export function snacks() {
  const g = new THREE.Group();
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.3), new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.85, color: '#ead7bb' })); crate.position.y = 0.55; g.add(crate);
  const bagTex = (a, b, word) => canvasTex(128, 192, (c) => { const gr = c.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, a); gr.addColorStop(1, b); c.fillStyle = gr; c.fillRect(0, 0, 128, 192); c.fillStyle = '#ffffff'; c.font = '900 34px ITTInter, Arial'; c.textAlign = 'center'; c.fillText(word, 64, 104); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(0, 0, 128, 14); c.fillRect(0, 178, 128, 14); });
  [['#ffcf2e', '#f08a12', 'CHIPS', -0.45, 0.2], ['#3aa0ff', '#1450c0', 'CRUNCH', 0.15, -0.25], ['#ff4d6d', '#b0103a', 'SNAX', 0.55, 0.25]].forEach(([a, b, w, x, rz]) => {
    const geo = new THREE.SphereGeometry(0.5, 16, 12), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * 0.95, P.getY(i) * 1.35, P.getZ(i) * 0.38); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bagTex(a, b, w), roughness: 0.3, metalness: 0.35 })); m.position.set(x, 1.45, 0.05); m.rotation.z = rz; g.add(m); });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 14), new THREE.MeshStandardMaterial({ color: '#e1261c', roughness: 0.3, metalness: 0.7 })); can.position.set(1.15, 0.25, 0.3); g.add(can);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
export function sign() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 0.22), new THREE.MeshStandardMaterial({ color: '#7a5433', roughness: 0.9 })); post.position.y = 1.5; g.add(post);
  const tex = canvasTex(512, 320, (c) => { c.fillStyle = '#fbf6ec'; c.fillRect(0, 0, 512, 320); c.strokeStyle = '#d0201a'; c.lineWidth = 22; c.strokeRect(14, 14, 484, 292); c.fillStyle = '#d0201a'; c.font = '900 96px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('NO MOMS', 256, 148); c.font = '900 74px ITTInter, Arial'; c.fillText('ALLOWED', 256, 250); });
  tex.colorSpace = THREE.SRGBColorSpace;
  const bd = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.45, 0.1), [0, 0, 0, 0, 1, 1].map((k) => (k ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }) : new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.8 }))));
  bd.position.y = 2.5; g.add(bd);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
// a sagging string of coloured bulbs from a to b (emissive; no light each)
export function stringLights(a, b, n = 18, sag = 0.7) {
  const g = new THREE.Group(), cols = ['#ffd36b', '#ff7a6b', '#7ad1ff', '#a6ff7a', '#ffb0f0'];
  const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.025, 4), new THREE.MeshStandardMaterial({ color: '#1e1e1e' })); g.add(wire);
  g.bulbs = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u) + 0.13;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i % 5], emissive: cols[i % 5], emissiveIntensity: 2.2, roughness: 0.3 })); m.position.copy(p); g.add(m); g.bulbs.push(m); }
  return g;
}
export function lantern() {
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.5, metalness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 14), dark); base.position.y = 0.07; g.add(base);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.6, 14), new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf7a', emissiveIntensity: 2.6, roughness: 0.2 })); glass.position.y = 0.45; g.add(glass);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.24, 14), dark); top.position.y = 0.87; g.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 14), dark); ring.position.y = 1.06; g.add(ring);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.04), dark); const a = i * Math.PI / 2 + 0.4; b.position.set(Math.cos(a) * 0.27, 0.45, Math.sin(a) * 0.27); g.add(b); }
  g.light = new THREE.PointLight('#ffc46b', 18, 16, 1.6); g.light.position.y = 0.5; g.add(g.light);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o !== glass; }); return g;
}
// the red cap for the kid: a crown and a brim (local: the head's top centre at the origin, the brim toward +z)
export function cap(w = 1.35) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#e2311f', roughness: 0.55 });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(w * 0.56, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); crown.scale.set(1, 0.72, 1); g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.565, w * 0.565, 0.16, 24, 1, true), m); band.position.y = 0.02; g.add(band);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.48, w * 0.48, 0.07, 24, 1, false, -Math.PI / 2, Math.PI), m); brim.scale.set(1, 1, 1.05); brim.position.set(0, -0.02, w * 0.33); g.add(brim);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), m); btn.position.y = w * 0.4; g.add(btn);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
