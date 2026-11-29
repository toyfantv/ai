// Episode 761 (UNH-002 "What to Do If Homework Eats Your Dog"): the sets and the props.
// Polyfork: the Neighborhood Pathways kit and the Open Plan kit (web/assets/pfkits/neighborhood, openplan) and single assets in
// web/assets/polyfork/ (Toy Town School, the classroom furniture, the market stall, the farm dog...): credits in
// web/assets/polyfork/LICENCE_ep761.md. The animal townsfolk and the fruit, tent and bell bag are the local villager library
// (engine/acnh.js, never committed). Built here in code: the chomping spiral notebook (two hinged covers, the dog's back half
// clipped inside it), sunglasses, aviators, a top hat, the flash card, the gold A, the hills, the bedroom and classroom shells,
// the school clock, the reins, the sky plate.
//   const N = await hwSets(scene, { U });   N.bed / N.street / N.hills / N.market / N.school / N.cls are the sets (groups)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3, clamp, smooth, lerp } from './core.js';
import { S, loadPF, pf } from './shadowtown.js';
import { loadProp } from './acnh.js';

const NB = '/web/assets/pfkits/neighborhood/', OP = '/web/assets/pfkits/openplan/';
const PFS = ['toy-town-school-fa7bb1', 'teacher-s-desk-381eeb', 'teaching-board-7ba611', 'pupil-table-1eebd1', 'stacking-pupil-chair-738aac',
  'wall-clock-0c555c', 'campus-plaza-fountain-a0cab1', 'market-stall-9d0b29', 'classroom-globe-16a96e', 'one-storey-shop-row-83c958',
  'lamp-post-c9e409', 'oak-tree-50ee7c', 'street-tree-0d33f3', 'flower-planter-550bfb', 'wooden-crate-e46521', 'school-door-set-2523aa'];
const NBK = ['two-storey-family-house', 'porch-front-cottage', 'broad-canopy-shade-tree', 'ornamental-front-yard-tree', 'sidewalk-slab-tile',
  'residential-street-tile', 'trimmed-foundation-shrub', 'front-walk-path-run', 'picket-fence-run', 'cobra-head-street-light', 'family-crossover-suv',
  'curbside-mailbox', 'columnar-evergreen-shrub'];
const OPK = ['bed', 'office-desk', 'office-chair', 'bath', 'floor-lamp', 'wool-rug', 'framed-art', 'bedside-table', 'alcove-bookcase', 'floor-houseplant',
  'table-lamp', 'curtain-panel', 'desk-monitor', 'chest-of-drawers'];
const KM = new Map();
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// recolour a kit part (zone colours are vertex colours): fn(r, g, b in sRGB 0..255) -> [r, g, b] | null
export function recolour(root, fn) {
  const c3 = new THREE.Color();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    o.geometry = o.geometry.clone(); const ca = o.geometry.attributes.color;
    for (let k = 0; k < ca.count; k++) {
      c3.setRGB(ca.getX(k), ca.getY(k), ca.getZ(k)).convertLinearToSRGB();
      const r = fn(c3.r * 255, c3.g * 255, c3.b * 255); if (!r) continue;
      c3.setRGB(r[0] / 255, r[1] / 255, r[2] / 255).convertSRGBToLinear(); ca.setXYZ(k, c3.r, c3.g, c3.b);
    }
    ca.needsUpdate = true;
  });
}

// ---------------------------------------------------------------- the notebook: a spiral notebook that chews
// Local frame: lying flat, spine (the wire) along x at z = -D/2, the open edge (the mouth) at z = +D/2. nb.set({ open }) lifts the
// top cover (radians) about the spine; the dog's back half sticks out of the mouth (the dog is added by the episode).
export function notebook({ W = 1.7, D = 1.3, cover = '#d8343f', th = 0.05 } = {}) {
  const g = new THREE.Group();
  const cm = std(cover, { roughness: 0.55 }), pm = std('#f7f4ea', { roughness: 0.9 }), wire = std('#c9ced6', { metalness: 0.85, roughness: 0.3 });
  const lines = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9cc0e8'; c.lineWidth = 3; for (let y = 30; y < h; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = '#e88a8a'; c.beginPath(); c.moveTo(40, 0); c.lineTo(40, h); c.stroke(); });
  const pageTop = std('#ffffff', { map: lines, roughness: 0.9 });
  // the bottom half: cover + a page block
  const bottom = new THREE.Group(); g.add(bottom);
  box(W, th, D, cm, 0, th / 2, 0, bottom);
  const pages = box(W * 0.96, 0.1, D * 0.95, [pm, pm, pageTop, pm, pm, pm], 0, th + 0.05, 0.02, bottom);
  // the top half hinged at the spine
  const hinge = new THREE.Group(); hinge.position.set(0, th + 0.1, -D / 2); g.add(hinge);
  const top = new THREE.Group(); hinge.add(top);
  box(W, th, D, cm, 0, 0.1 + th / 2, D / 2, top);
  const tpages = box(W * 0.96, 0.08, D * 0.95, [pm, pm, pm, pageTop, pm, pm], 0, 0.04, D / 2 + 0.02, top);
  // a label on the cover: "HOMEWORK"
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.62, D * 0.26), new THREE.MeshStandardMaterial({ map: canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#fbf6e4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2b2b30'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#2b2b30'; c.font = '900 78px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HOMEWORK', w / 2, h / 2 + 4); }), roughness: 0.8 }));
  lab.rotation.x = -Math.PI / 2; lab.position.set(0, 0.1 + th + 0.004, D * 0.42); top.add(lab);
  // the spiral: rings through both covers at the spine
  const ringG = new THREE.TorusGeometry(0.11, 0.018, 6, 14);
  const rings = new THREE.InstancedMesh(ringG, wire, 14); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
  for (let i = 0; i < 14; i++) { m4.compose(v3(-W / 2 + 0.08 + i * (W - 0.16) / 13, th + 0.08, -D / 2 - 0.02), q, v3(1, 1, 1)); rings.setMatrixAt(i, m4); }
  rings.castShadow = true; g.add(rings);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { W, D, th, hinge, top, bottom, mouthY: th + 0.1 };
  g.set = ({ open = 0.1 } = {}) => { hinge.rotation.x = -open; };
  // the mouth (local): the front edge centre between the covers, for the dog and the light leak
  g.mouth = () => v3(0, th + 0.1, D / 2);
  return g;
}

// sunglasses: two dark lenses on a bridge; kind 'wayfarer' (small, black) or 'aviator' (big, gold rim, mirrored)
export function shades(kind = 'wayfarer', w = 1.0) {
  const g = new THREE.Group();
  const av = kind === 'aviator';
  const frame = av ? std('#d9b24a', { metalness: 0.9, roughness: 0.25 }) : std('#111114', { roughness: 0.35 });
  const lens = av ? std('#6fb2e8', { metalness: 0.95, roughness: 0.06, envMapIntensity: 2 }) : std('#0b0c10', { metalness: 0.4, roughness: 0.12 });
  const sh = new THREE.Shape();
  if (av) { sh.moveTo(-0.5, 0.32); sh.bezierCurveTo(0.1, 0.42, 0.52, 0.32, 0.5, 0.05); sh.bezierCurveTo(0.48, -0.42, 0.05, -0.5, -0.2, -0.3); sh.bezierCurveTo(-0.5, -0.1, -0.55, 0.15, -0.5, 0.32); }
  else { sh.moveTo(-0.5, 0.3); sh.lineTo(0.5, 0.34); sh.lineTo(0.42, -0.22); sh.quadraticCurveTo(0.0, -0.38, -0.42, -0.25); sh.closePath(); }
  const lg = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 2 });
  const sz = w / 2.3;
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(lg, lens); l.scale.set(sz * s, sz, sz); l.position.set(s * w * 0.27, 0, 0); g.add(l);
    const rim = new THREE.Mesh(lg, frame); rim.scale.set(sz * s * 1.12, sz * 1.12, sz * 0.6); rim.position.set(s * w * 0.27, 0, -0.03); g.add(rim);
  }
  box(w * 0.16, w * 0.05, w * 0.05, frame, 0, w * 0.08, 0.02, g);
  for (const s of [-1, 1]) { const arm = box(w * 0.04, w * 0.05, w * 0.9, frame, s * w * 0.52, w * 0.08, -w * 0.45, g); arm.castShadow = false; }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function topHat(r = 0.5) {
  const g = new THREE.Group(), m = std('#17171c', { roughness: 0.45 }), band = std('#b8243a', { roughness: 0.5 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, r * 0.08, 28), m); g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, r * 1.9, 28), m); crown.position.y = r * 0.95; g.add(crown);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.955, r * 0.955, r * 0.3, 28), band); b.position.y = r * 0.25; g.add(b);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function flashCard() {
  const tex = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9474a'; c.fillRect(0, 0, w, 26); c.fillStyle = '#20232b'; c.font = '900 120px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('9 × 7', w / 2, h / 2 + 18); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.03), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }) : std('#fffdf3'))));
  m.castShadow = true; return m;
}
export function goldA(s = 0.5) {
  const tex = canvasTex(256, 256, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff3a6'); gr.addColorStop(0.7, '#f2c53d'); gr.addColorStop(1, '#c99212');
    c.fillStyle = gr; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? w * 0.42 : w * 0.5; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill();
    c.fillStyle = '#b5121b'; c.font = '900 150px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A', w / 2, h / 2 + 10);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }));
  return m;
}
// a clock face (canvas): .set(h, m, s) redraws only when the second changes; digital readout under it
export function clockFace(r = 2) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let last = '';
  const draw = (h, m, s) => {
    const k = `${h}:${m}:${s}`; if (k === last) return; last = k;
    c.clearRect(0, 0, 512, 512); c.fillStyle = '#fbf8ee'; c.beginPath(); c.arc(256, 256, 240, 0, Math.PI * 2); c.fill();
    c.lineWidth = 22; c.strokeStyle = '#26292f'; c.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 205 : 180; c.lineWidth = i % 5 ? 4 : 12; c.beginPath(); c.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); c.lineTo(256 + Math.sin(a) * 222, 256 - Math.cos(a) * 222); c.stroke(); }
    const hand = (a, len, wd, col) => { c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); c.moveTo(256 - Math.sin(a) * 30, 256 + Math.cos(a) * 30); c.lineTo(256 + Math.sin(a) * len, 256 - Math.cos(a) * len); c.stroke(); };
    hand(((h % 12) + m / 60 + s / 3600) / 12 * Math.PI * 2, 120, 18, '#26292f'); hand((m + s / 60) / 60 * Math.PI * 2, 175, 12, '#26292f'); hand(s / 60 * Math.PI * 2, 195, 5, '#d8262b');
    c.fillStyle = '#d8262b'; c.beginPath(); c.arc(256, 256, 14, 0, Math.PI * 2); c.fill();
    tex.needsUpdate = true;
  };
  draw(8, 59, 50);
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 }));
  face.position.z = 0.06; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 8, 48), std('#2c3138', { metalness: 0.6, roughness: 0.35 })); rim.position.z = 0.06; g.add(rim);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.1, 48), std('#2c3138')); back.rotation.x = Math.PI / 2; g.add(back);
  g.set = draw;
  return g;
}
// a rope between two world points (the reins): .set(a, b, sag)
export function rope(r = 0.05, col = '#7a4b25') {
  const N = 12, pts = Array.from({ length: N + 1 }, () => v3(0, 0, 0));
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p, i) => v3(i, 0, 0))), N * 2, r, 6), std(col, { roughness: 0.85 }));
  m.castShadow = true; m.frustumCulled = false;
  m.set = (a, b, sag = 0.4) => {
    for (let i = 0; i <= N; i++) { const u = i / N; pts[i].copy(a).lerp(b, u); pts[i].y -= sag * 4 * u * (1 - u); }
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, r, 6);
  };
  return m;
}
// a grassy hill: a smooth bump (height h, radius r) with a little noise; .yAt(x, z) is its surface height in world units
export function hill(h, r, grass, seed = 1) {
  const g = new THREE.CircleGeometry(r * 1.6, 96, 0, Math.PI * 2); const p = g.attributes.position;
  // rebuild as a dense radial grid
  const seg = 72, rings = 40, pos = [], idx = [];
  const f = (x, z) => { const d = Math.hypot(x, z) / r; const base = d < 1.6 ? h * Math.pow(Math.max(0, 1 - (d / 1.6) ** 2), 2.2) : 0; const n = Math.sin(x * 0.11 + seed) * Math.cos(z * 0.13 + seed * 2) * 0.6 * Math.min(1, d); return base + n * (d < 1.55 ? 1 : 0); };
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const rr = r * 1.6 * (i / rings) ** 1.2, a = j / seg * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr; pos.push(x, f(x, z) - 0.05, z); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  void p; g.dispose();
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const uv = []; for (let k = 0; k < pos.length; k += 3) uv.push(pos[k] / 12, pos[k + 2] / 12); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, grass); m.receiveShadow = true; m.castShadow = true;
  m.yAt = (x, z) => f(x - m.position.x, z - m.position.z);
  return m;
}
// a room: floor, walls (inside faces), a ceiling strip; returns { group, light }
function roomShell(c, w, d, h, { wall = '#cfe0e6', floor = '#b98b5c', floorMap = null, parent }) {
  const g = new THREE.Group(); g.position.copy(c); parent.add(g);
  const wm = std(wall, { roughness: 0.9, side: THREE.BackSide, shadowSide: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm); shell.position.y = h / 2; shell.receiveShadow = true; shell.castShadow = true; g.add(shell);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: floorMap ? '#ffffff' : floor, map: floorMap, roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.02; fl.receiveShadow = true; g.add(fl);
  // skirting boards
  for (const [x, z, ww, dd] of [[0, -d / 2 + 0.06, w, 0.1], [0, d / 2 - 0.06, w, 0.1], [-w / 2 + 0.06, 0, 0.1, d], [w / 2 - 0.06, 0, 0.1, d]]) box(ww, 0.45, dd, std('#f2efe8', { roughness: 0.7 }), x, 0.24, z, g);
  return g;
}
function planks(col = '#b98b5c') {
  const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const y = i * 64; c.fillStyle = `rgba(${i % 2 ? '255,230,200' : '60,30,10'},0.07)`; c.fillRect(0, y, w, 64); c.fillStyle = 'rgba(40,20,5,0.35)'; c.fillRect(0, y, w, 2); const off = (i * 197) % 512; c.fillRect(off, y, 2, 64); } for (let k = 0; k < 900; k++) { c.fillStyle = 'rgba(60,30,10,0.05)'; c.fillRect(hash(k) * w, hash(k + 9) * h, 30 + hash(k + 3) * 60, 1); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function cobble() {
  const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#b7aa98'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const ox = (y % 2) * 16; c.fillStyle = `hsl(${30 + hash(x * 7 + y) * 15},${12 + hash(x + y * 3) * 10}%,${58 + hash(x * 3 + y * 11) * 16}%)`; c.beginPath(); c.roundRect(x * 32 + ox + 2, y * 32 + 2, 28, 28, 7); c.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function grassTex(base = '#6fa45c') {
  const t = canvasTex(512, 512, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const x = hash(i) * W, y = hash(i + 0.5) * H; g.fillStyle = i % 3 ? 'rgba(170,215,110,0.22)' : 'rgba(40,90,40,0.2)'; g.fillRect(x, y, 3, 9); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// the far sky: the top of a Ponlai still (heart_morn, sea cropped away) on a cylinder section around `centre`
export function skyPlate(url, centre, { R = 1700, arc = 150, y0 = -40, y1 = 1300, yaw = 0, v0 = 0.36, rep = 1 } = {}) {
  const tex = new THREE.TextureLoader().load(url); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.MirroredRepeatWrapping; tex.repeat.set(rep, 1 - v0); tex.offset.set(0, v0);   // the sky part of the still (the horizon sits at v ~ 0.34)
  const a = THREE.MathUtils.degToRad(arc);
  const geo = new THREE.CylinderGeometry(R, R, y1 - y0, 64, 1, true, Math.PI - a / 2 + yaw, a);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: true }));
  m.position.set(centre.x, (y0 + y1) / 2, centre.z); m.renderOrder = -5;
  return m;
}

// ---------------------------------------------------------------- the sets
export async function hwSets(scene, { U = 4.5 } = {}) {
  await loadPF(PFS);
  const ldr = new GLTFLoader();
  const loadK = (dir, list) => Promise.all(list.map(async (k) => { const g = await ldr.loadAsync(dir + k + '.glb'); g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); KM.set(k, g.scene); }));
  await Promise.all([loadK(NB, NBK), loadK(OP, OPK)]);
  const kit = (k, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent = scene } = {}) => { const m = KM.get(k).clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.y = ry; m.traverse((o) => { if (o.isMesh && o.geometry.attributes.color) o.geometry = o.geometry.clone(); }); parent.add(m); return m; };
  const dogG = await ldr.loadAsync('/web/assets/polyfork/farm-dog-723730.glb');
  const N = { kit, U, dogG };
  const sz = (o) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); return b; };
  const fmt = (b) => JSON.stringify([b.min.toArray().map((x) => +x.toFixed(1)), b.max.toArray().map((x) => +x.toFixed(1))]);
  N.sz = sz; N.fmt = fmt;

  // the villager props (sizes in scene units)
  N.prop = async (id, h) => { const p = await loadProp(id, { height: h }); return p; };
  const lawn = new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95 }); lawn.map.repeat.set(1, 1);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95 }));
  ground.material.map.repeat.set(320, 320); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground); N.ground = ground;

  // ================= 1. the bedroom (x = -600) =================
  {
    const C = v3(-600, 0, 0); N.BR = C;
    const RW = 4.6 * S, RD = 4.0 * S, RH = 2.8 * S;
    const fm = planks('#b48a62'); fm.repeat.set(3, 3);
    const g = roomShell(C, RW, RD, RH, { wall: '#5d6d8c', floorMap: fm, parent: scene }); N.bed = g; N.bedDim = { RW, RD, RH };
    // a window in the back wall: a frame and a bright morning street beyond
    const win = canvasTex(512, 384, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#78b6ee'); gr.addColorStop(0.6, '#cfe8fb'); gr.addColorStop(0.61, '#8bbf6a'); gr.addColorStop(1, '#6aa452'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#e8d8c4'; c.fillRect(40, 150, 150, 110); c.fillStyle = '#b5564a'; c.beginPath(); c.moveTo(25, 155); c.lineTo(115, 95); c.lineTo(205, 155); c.fill(); c.fillStyle = '#f1efe8'; c.fillRect(300, 140, 170, 120); c.fillStyle = '#566a86'; c.beginPath(); c.moveTo(285, 145); c.lineTo(385, 85); c.lineTo(485, 145); c.fill(); c.fillStyle = '#4f8a3e'; c.beginPath(); c.arc(240, 200, 45, 0, 7); c.fill(); });
    const wv = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * S, 1.2 * S), new THREE.MeshBasicMaterial({ map: win, toneMapped: true })); wv.position.set(0.6 * S, 1.55 * S, -RD / 2 + 0.03); g.add(wv); N.winMat = wv.material;
    const fr = std('#f4f1ea', { roughness: 0.6 });
    for (const [w, h, x, y] of [[1.7 * S, 0.08 * S, 0.6 * S, 2.17 * S], [1.7 * S, 0.1 * S, 0.6 * S, 0.93 * S], [0.08 * S, 1.3 * S, -0.22 * S, 1.55 * S], [0.08 * S, 1.3 * S, 1.42 * S, 1.55 * S], [0.05 * S, 1.2 * S, 0.6 * S, 1.55 * S]]) box(w, h, 0.12, fr, x, y, -RD / 2 + 0.08, g);
    N.bedKit = {
      bed: kit('bed', { x: -1.25 * S, z: -RD / 2 + 1.1 * S, parent: g }),
      desk: kit('office-desk', { x: 0.2 * S, z: -0.15 * S, ry: Math.PI, parent: g }),
      lamp: kit('floor-lamp', { x: 1.9 * S, z: -RD / 2 + 0.4 * S, parent: g }),
      rug: kit('wool-rug', { x: 0.1 * S, z: 0.6 * S, parent: g }),
      art: kit('framed-art', { x: -1.4 * S, y: 1.5 * S, z: -RD / 2 + 0.05, parent: g }),
      side: kit('bedside-table', { x: -2.05 * S, z: -RD / 2 + 0.3 * S, parent: g }),
      books: kit('alcove-bookcase', { x: 2.0 * S, z: 0.6 * S, ry: -Math.PI / 2, parent: g }),
      plant: kit('floor-houseplant', { x: -2.0 * S, z: 1.5 * S, parent: g }),
    };
    // band posters on the walls (an emo kid's room)
    const poster = (txt, bg, fg) => canvasTex(300, 420, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = '900 64px ITTInter, Arial'; c.textAlign = 'center'; txt.split(' ').forEach((s, i) => c.fillText(s, w / 2, 120 + i * 80)); c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); });
    [['MIDNIGHT FROGS', '#1b1b22', '#e2354b', 1.75], ['SAD TOAST', '#e8e3d8', '#1b1b22', 2.35]].forEach(([s, b, f, x]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * S, 0.98 * S), new THREE.MeshStandardMaterial({ map: poster(s, b, f), roughness: 0.8 })); p.position.set(x * S - 1.1 * S, 1.6 * S, -RD / 2 + 0.04); g.add(p); });
    N.bedLight = new THREE.PointLight('#ffd9a8', 70, 40, 1.5); N.bedLight.position.set(-0.6 * S, RH - 0.5 * S, 0.6 * S); N.bedLight.castShadow = true; N.bedLight.shadow.mapSize.set(1024, 1024); N.bedLight.shadow.bias = -0.002; g.add(N.bedLight);
    N.bedRim = new THREE.PointLight('#9fc4ff', 26, 30, 1.6); N.bedRim.position.set(0.6 * S, 1.6 * S, -RD / 2 + 0.6 * S); g.add(N.bedRim);
  }

  // ================= 2. the street of lawns (x = 0) =================
  {
    const g = new THREE.Group(); scene.add(g); N.street = g;
    N.ST = v3(0, 0, 0);
    for (let i = -8; i <= 8; i++) { kit('residential-street-tile', { x: i * 4 * S, z: 0, parent: g }); kit('sidewalk-slab-tile', { x: i * 4 * S, z: -3.5 * S, parent: g }); kit('sidewalk-slab-tile', { x: i * 4 * S, z: 3.5 * S, parent: g }); }
    // four houses with front lawns, each with a white tub on the lawn (the neighbours sit in them)
    N.homes = []; N.tubs = [];
    const HX = [-21, -7, 7, 21].map((x) => x * S);
    HX.forEach((x, i) => {
      const k = i % 2 ? 'porch-front-cottage' : 'two-storey-family-house';
      const h = kit(k, { x, z: -14 * S, parent: g }); N.homes.push(h);
      const cols = [[236, 196, 150], [170, 205, 230], [232, 180, 190], [196, 226, 180]][i];
      recolour(h, (r, gg, b) => { const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510; return (mx - mn < 60 && l > 0.45 && l < 0.88) ? cols.map((v) => Math.min(255, v * (0.75 + l * 0.35))) : null; });
      kit('front-walk-path-run', { x: x + 2.2 * S, z: -7 * S, parent: g });
      kit('trimmed-foundation-shrub', { x: x - 3 * S, z: -9.5 * S, parent: g });
      kit(i % 2 ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', { x: x + (i % 2 ? 5 : -5.5) * S, z: -9 * S, ry: i, parent: g });
      const tub = kit('bath', { x: x - 1.4 * S, z: -7.2 * S, ry: 0, parent: g }); N.tubs.push(tub);
    });
    kit('curbside-mailbox', { x: HX[1] + 4 * S, z: -5.3 * S, parent: g });
    kit('family-crossover-suv', { x: 17 * S, z: 1.6 * S, ry: Math.PI / 2, parent: g });
    for (const x of [-30, -14, 0, 14, 30]) kit('cobra-head-street-light', { x: x * S, z: -5.2 * S, parent: g });
    // houses across the street (behind the camera in most shots; they fill reverse angles)
    [-24, -10, 4, 18].forEach((x, i) => { const h = kit(i % 2 ? 'two-storey-family-house' : 'porch-front-cottage', { x: x * S, z: 14 * S, ry: Math.PI, parent: g }); void h; });
    for (const [x, z] of [[-40, -20], [38, -22], [-2, -32], [30, 12], [-34, 12]]) kit('broad-canopy-shade-tree', { x: x * S, z: z * S, s: 1.1, parent: g });
  }

  // ================= 3. two hills with giant pears (x = 600) =================
  {
    const g = new THREE.Group(); scene.add(g); N.hills = g;
    const gm = new THREE.MeshStandardMaterial({ map: grassTex('#77ad5d'), roughness: 0.95 });
    { const isl = new THREE.Mesh(new THREE.CircleGeometry(300, 96), new THREE.MeshStandardMaterial({ map: grassTex('#77ad5d'), roughness: 0.95 })); isl.material.map.repeat.set(24, 24); isl.rotation.x = -Math.PI / 2; isl.position.set(630, -0.02, -60); isl.receiveShadow = true; g.add(isl);
      const sand = new THREE.Mesh(new THREE.RingGeometry(298, 318, 96), new THREE.MeshStandardMaterial({ color: '#e6d3a1', roughness: 0.95 })); sand.rotation.x = -Math.PI / 2; sand.position.set(630, -0.1, -60); g.add(sand);
      const sea = new THREE.Mesh(new THREE.CircleGeometry(1650, 64), new THREE.MeshStandardMaterial({ color: '#2a86b8', roughness: 0.18, metalness: 0.05 })); sea.rotation.x = -Math.PI / 2; sea.position.set(630, -0.4, -60); g.add(sea); }
    N.H1 = hill(9, 46, gm, 1); N.H1.position.set(600, 0, 0); g.add(N.H1);
    N.H2 = hill(14, 52, gm, 3); N.H2.position.set(600 + 62, 0, -118); g.add(N.H2);
    N.pearA = await loadProp('pear', { height: 30 }); N.pearA.position.set(600, N.H1.yAt(600, 0) - 0.6, 0); N.pearA.rotation.y = 0.6; N.pearA.scale.x *= 2.1; N.pearA.scale.z *= 2.1; g.add(N.pearA);
    N.pearB = await loadProp('pear', { height: 40 }); N.pearB.position.set(662, N.H2.yAt(662, -118) - 0.6, -118); N.pearB.rotation.y = 2.2; N.pearB.scale.x *= 2.1; N.pearB.scale.z *= 2.1; g.add(N.pearB);
    N.pearB.base = N.pearB.position.y;
    // the town below: houses scattered down the slope and in the valley
    const towns = [[520, 60], [560, 95], [640, 80], [700, 40], [480, 10], [740, -40], [520, -90], [760, -150], [560, -190], [700, -210], [450, -150]];
    towns.forEach(([x, z], i) => kit(i % 3 ? 'porch-front-cottage' : 'two-storey-family-house', { x, z, ry: i * 1.7, parent: g }));
    for (let i = 0; i < 30; i++) { const a = hash(i) * Math.PI * 2, r = 70 + hash(i + 4) * 160, x = 630 + Math.cos(a) * r, z = -60 + Math.sin(a) * r; if (Math.hypot(x - 600, z) < 40 || Math.hypot(x - 662, z + 118) < 48) continue; kit(i % 2 ? 'broad-canopy-shade-tree' : 'columnar-evergreen-shrub', { x, z, s: 1 + hash(i + 7) * 0.4, ry: i, parent: g }); }
    N.plate = skyPlate('/web/assets/ponlai/heart_morn.jpg', v3(630, 0, -60), { yaw: 0, arc: 360, rep: 4 }); g.add(N.plate);
    // the tiger's bathtub at the foot of her pear (where she lands)
    N.tub2 = kit('bath', { x: 662 - 26, z: -118 + 16, ry: 0.5, parent: g });
    N.tub2.position.y = N.H2.yAt(N.tub2.position.x, N.tub2.position.z) - 0.2;
  }

  // ================= 4. the market square (x = 1200) =================
  {
    const g = new THREE.Group(); scene.add(g); N.market = g; N.MK = v3(1200, 0, 0);
    const ct = cobble(); ct.repeat.set(26, 26);
    const sq = new THREE.Mesh(new THREE.CircleGeometry(95, 64), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.85 })); sq.rotation.x = -Math.PI / 2; sq.position.set(1200, 0.03, 0); sq.receiveShadow = true; g.add(sq);
    N.tent = await loadProp('resident_service_tent', { height: 2.45 * U }); N.tent.position.set(1200, 0, -16); g.add(N.tent);
    N.bellBag = await loadProp('bell_bag', { height: 0.3 * U * 1.6 }); g.add(N.bellBag);
    N.crate = pf('wooden-crate-e46521', { x: 1200 - 7, z: -4, s: 1.0, parent: g });
    pf('market-stall-9d0b29', { x: 1200 + 22, z: -10, ry: -0.5, parent: g });
    pf('campus-plaza-fountain-a0cab1', { x: 1200 - 26, z: 14, parent: g });
    pf('one-storey-shop-row-83c958', { x: 1200 - 10, z: -48, parent: g });
    pf('one-storey-shop-row-83c958', { x: 1200 + 46, z: -40, ry: -0.6, parent: g });
    for (const [x, z] of [[-18, -6], [16, 8], [-32, -20], [34, -22]]) pf('lamp-post-c9e409', { x: 1200 + x, z, parent: g });
    for (const [x, z] of [[-40, 30], [44, 26], [-60, -30], [60, -10]]) pf('street-tree-0d33f3', { x: 1200 + x, z, s: 1.2, parent: g });
    pf('flower-planter-550bfb', { x: 1200 + 10, z: -2, parent: g });
    // bunting across the square
    const flags = new THREE.Group(); g.add(flags); const cols = ['#ef5a5a', '#f6c84c', '#5bb4e8', '#7ed07a', '#f39ad1'];
    for (let i = 0; i < 26; i++) { const u = i / 25, x = 1200 - 30 + 60 * u, y = 15 - 3.5 * 4 * u * (1 - u); const f = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 3), std(cols[i % 5], { roughness: 0.7 })); f.rotation.z = Math.PI; f.position.set(x, y - 0.6, -30); flags.add(f); }
    N.apple = await loadProp('apple', { height: 7.5 }); g.add(N.apple);
  }

  // ================= 5. the road to school (x = 1800) =================
  {
    const g = new THREE.Group(); scene.add(g); N.school = g; N.SC = v3(1800, 0, 0);
    for (let i = -10; i <= 6; i++) { const z = -i * 4 * S; kit('residential-street-tile', { x: 1800, z, ry: Math.PI / 2, parent: g }); kit('sidewalk-slab-tile', { x: 1800 - 3.5 * S, z, ry: Math.PI / 2, parent: g }); kit('sidewalk-slab-tile', { x: 1800 + 3.5 * S, z, ry: Math.PI / 2, parent: g }); }
    N.schoolB = pf('toy-town-school-fa7bb1', { x: 1800, z: -175, parent: g });
    const sb = sz(N.schoolB); N.schoolBox = sb; console.warn('school', fmt(sb));
    N.clock = clockFace(5.2); N.clock.position.set(1800, sb.max.y * 0.5, sb.max.z + 0.4); g.add(N.clock);
    for (let i = 0; i < 6; i++) { kit(i % 2 ? 'porch-front-cottage' : 'two-storey-family-house', { x: 1800 - 26 * S * 0.5 - 18, z: 40 - i * 40, ry: Math.PI / 2, parent: g }); kit(i % 2 ? 'two-storey-family-house' : 'porch-front-cottage', { x: 1800 + 13 * S * 0.5 + 18, z: 20 - i * 40, ry: -Math.PI / 2, parent: g }); }
    for (let i = 0; i < 8; i++) { kit('broad-canopy-shade-tree', { x: 1800 + (i % 2 ? 1 : -1) * 22, z: 50 - i * 28, ry: i, parent: g }); }
  }

  // ================= 6. the classroom (x = 2400) =================
  {
    const C = v3(2400, 0, 0); N.CL = C;
    const RW = 9.5 * S, RD = 8.0 * S, RH = 3.2 * S; N.clsDim = { RW, RD, RH };
    const fm = canvasTex(256, 256, (c, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#d9d2c2' : '#cfc6b4'; c.fillRect(x * 64, y * 64, 64, 64); } });
    fm.wrapS = fm.wrapT = THREE.RepeatWrapping; fm.repeat.set(16, 14);
    const g = roomShell(C, RW, RD, RH, { wall: '#e9dcb8', floorMap: fm, parent: scene }); N.cls = g;
    box(RW, 1.0 * S, 0.06, std('#7aa6a0', { roughness: 0.85 }), 0, 0.5 * S, -RD / 2 + 0.04, g);   // a dado on the front wall
    box(0.06, 1.0 * S, RD, std('#7aa6a0', { roughness: 0.85 }), -RW / 2 + 0.04, 0.5 * S, 0, g);
    box(0.06, 1.0 * S, RD, std('#7aa6a0', { roughness: 0.85 }), RW / 2 - 0.04, 0.5 * S, 0, g);
    box(RW, 1.0 * S, 0.06, std('#7aa6a0', { roughness: 0.85 }), 0, 0.5 * S, RD / 2 - 0.04, g);
    // the board: the nine times table in chalk
    const board = pf('teaching-board-7ba611', { x: 0, y: 1.0 * S, z: -RD / 2 + 0.12, s: 1.25, parent: g }); N.board = board;
    const chalk = canvasTex(1024, 400, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.fillStyle = '#f4f2e6'; c.font = '600 46px "Comic Sans MS", ITTInter, Arial'; for (let i = 1; i <= 10; i++) { const col = i <= 5 ? 0 : 1; c.fillText(`9 × ${i} = ${9 * i}`, 90 + col * 470, 70 + ((i - 1) % 5) * 66); } });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(3.0 * S * 1.25 * 0.86, 1.15 * S * 1.25 * 0.72), new THREE.MeshBasicMaterial({ map: chalk, transparent: true, toneMapped: true }));
    cm.position.set(0, 1.0 * S + 1.15 * S * 1.25 * 0.5, -RD / 2 + 0.12 + 0.18 * S * 1.25 * 0.5 + 0.06); g.add(cm); N.chalk = cm;
    N.tDesk = pf('teacher-s-desk-381eeb', { x: 0, z: -RD / 2 + 2.3 * S, ry: Math.PI, s: 1.0, parent: g });
    N.globe = pf('classroom-globe-16a96e', { x: -0.45 * S, y: 0.78 * S, z: -RD / 2 + 2.3 * S - 0.1 * S, s: 1.3, parent: g });
    N.desks = [];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
      const x = (-2.6 + k * 2.6) * S, z = (-0.4 + r * 1.55) * S;
      N.desks.push(pf('pupil-table-1eebd1', { x, z, parent: g })); pf('stacking-pupil-chair-738aac', { x, z: z + 0.55 * S, ry: Math.PI, parent: g });
    }
    N.wallClock = pf('wall-clock-0c555c', { x: 2.6 * S, y: 2.45 * S, z: -RD / 2 + 0.06, s: 1.6, parent: g });
    // windows along the left wall: bright panes
    const pane = canvasTex(256, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd0fb'); gr.addColorStop(1, '#e8f6ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,180,90,0.9)'; c.beginPath(); c.arc(70, 230, 80, 0, 7); c.arc(190, 240, 70, 0, 7); c.fill(); });
    for (let i = 0; i < 3; i++) { const z = (-2.4 + i * 2.4) * S; const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * S, 1.4 * S), new THREE.MeshBasicMaterial({ map: pane })); w.rotation.y = Math.PI / 2; w.position.set(-RW / 2 + 0.03, 1.9 * S, z); g.add(w); (N.paneMats ||= []).push(w.material); for (const [ww, hh, dy, dz] of [[0.1, 1.5, 0.75, 0], [0.1, 1.5, -0.75, 0], [0.1, 0.08, 0, 0.8], [0.1, 0.08, 0, -0.8], [0.08, 1.4, 0, 0]]) box(0.1, hh * S, (dz ? 1.7 : (ww === 0.08 ? 0.06 : 0.08)) * S, std('#f4f1ea'), -RW / 2 + 0.08, 1.9 * S + dy * S * (dz ? 0 : 1) + (dz ? dz * S * 0.87 : 0), z, g); }
    // posters, a bookcase, two tubs in the back corner (the end)
    const kp = (txt, bg) => canvasTex(300, 400, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '900 52px ITTInter, Arial'; c.textAlign = 'center'; txt.split(' ').forEach((s, i) => c.fillText(s, w / 2, 110 + i * 70)); });
    [['READ EVERY DAY', '#3f7fd0', -3.4], ['NO DOGS', '#d44b4b', 3.6]].forEach(([s, b, x]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.75 * S, 1.0 * S), new THREE.MeshStandardMaterial({ map: kp(s, b), roughness: 0.8 })); p.position.set(x * S, 1.95 * S, -RD / 2 + 0.05); g.add(p); });
    kit('alcove-bookcase', { x: RW / 2 - 0.35 * S, z: -1.5 * S, ry: -Math.PI / 2, parent: g });
    N.tubA = kit('bath', { x: RW / 2 - 1.0 * S, z: RD / 2 - 0.55 * S, ry: 0, parent: g });
    N.tubB = kit('bath', { x: RW / 2 - 1.0 * S, z: RD / 2 - 1.55 * S, ry: 0, parent: g });
    N.clsKey = new THREE.PointLight('#fff1dc', 120, 70, 1.4); N.clsKey.position.set(-1.5 * S, RH - 0.4 * S, 0.5 * S); N.clsKey.castShadow = true; N.clsKey.shadow.mapSize.set(1024, 1024); N.clsKey.shadow.bias = -0.002; g.add(N.clsKey);
    N.clsRim = new THREE.PointLight('#bfe0ff', 40, 50, 1.6); N.clsRim.position.set(-RW / 2 + 1.0 * S, 2.0 * S, -1 * S); g.add(N.clsRim);
  }

  // ---- the dog: a rigged low-poly farm dog (Polyfork) ----
  N.dog = (s = 0.62) => {
    const m = SkeletonUtils.clone(dogG.scene); m.scale.setScalar(S * s);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.material = o.material.clone(); } });
    const mx = new THREE.AnimationMixer(m); const acts = Object.fromEntries(dogG.animations.map((a) => [a.name, mx.clipAction(a)]));
    const bone = (n) => m.getObjectByName(n);
    m.bones = { tail: bone('Tail'), tip: bone('TailTip'), jaw: bone('Jaw'), earL: bone('LeftEar'), earR: bone('RightEar'), hips: bone('Hips'), lh: bone('LeftHindUpLeg'), rh: bone('RightHindUpLeg'), lf: bone('LeftFrontUpLeg'), rf: bone('RightFrontUpLeg'), head: bone('Head') };
    m.rest = Object.fromEntries(Object.entries(m.bones).map(([k, b]) => [k, b ? b.quaternion.clone() : null]));
    m.pose = (t, name = 'Idle', speed = 1) => { for (const [n, a] of Object.entries(acts)) { a.enabled = n === name; a.setEffectiveWeight(n === name ? 1 : 0); if (n === name) a.play(); } mx.setTime(t * speed); };
    m.clips = Object.keys(acts);
    return m;
  };
  return N;
}

// ---- the sky ring: nightglass.js seaSky, copied for ep761 with two changes. (1) Each plate's top 35% fades out into a
// vertical gradient (horizon blue -> zenith blue) instead of a 3% edge into one flat colour: a low camera looking up saw
// the plates' top edge as a hard diagonal line. (2) No sea glitter. Plates as seaSky: { tex, yaw, pitch, fov, aspect, gain }.
export function skyRing(scene, plates, o = {}) {
  const MAXP = 6;
  const basis = (p) => {
    const y = THREE.MathUtils.degToRad(p.yaw || 0), e = THREE.MathUtils.degToRad(p.pitch || 0);
    const f = new THREE.Vector3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
    const r = new THREE.Vector3(Math.cos(y), 0, Math.sin(y)), u = new THREE.Vector3().crossVectors(r, f);
    return new THREE.Matrix3().set(r.x, r.y, r.z, u.x, u.y, u.z, f.x, f.y, f.z);
  };
  const tans = (p) => { const ty = Math.tan(THREE.MathUtils.degToRad(p.fov) / 2); return new THREE.Vector2(ty * p.aspect, ty); };
  const blank = new THREE.DataTexture(new Uint8Array([8, 12, 24, 255]), 1, 1); blank.needsUpdate = true;
  const U = { n: { value: 0 }, tex: { value: [] }, M: { value: [] }, tn: { value: [] }, g: { value: [] }, gain: { value: o.gain ?? 1 },
    sea: { value: new THREE.Color(o.sea || '#2d649e') }, low: { value: new THREE.Color(o.low || '#6a97cb') }, top: { value: new THREE.Color(o.top || '#3f7fd0') },
    fadeTop: { value: o.fadeTop ?? 0.35 } };
  for (let i = 0; i < MAXP; i++) { U.tex.value.push(blank); U.M.value.push(new THREE.Matrix3()); U.tn.value.push(new THREE.Vector2(1, 1)); U.g.value.push(0); }
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform int n; uniform sampler2D tex[${MAXP}]; uniform mat3 M[${MAXP}]; uniform vec2 tn[${MAXP}]; uniform float g[${MAXP}];
      uniform float gain, fadeTop; uniform vec3 sea, low, top;
      vec4 plate(sampler2D t, mat3 m, vec2 tg, float gi, vec3 dir){
        vec3 q = m * dir; if (q.z <= 0.001 || gi <= 0.0) return vec4(0.0);
        vec2 uv = vec2(q.x / q.z / tg.x, q.y / q.z / tg.y) * 0.5 + 0.5;
        float w = smoothstep(0.0, 0.06, min(uv.x, 1.0 - uv.x)) * smoothstep(0.0, 0.03, uv.y) * smoothstep(0.0, fadeTop, 1.0 - uv.y);
        if (w <= 0.0) return vec4(0.0);
        return vec4(texture2D(t, clamp(uv, 0.001, 0.999)).rgb * gi, 1.0) * w; }
      void main(){
        vec3 dir = normalize(d); vec4 a = vec4(0.0);
        ${Array.from({ length: MAXP }, (_, i) => `if (n > ${i}) a += plate(tex[${i}], M[${i}], tn[${i}], g[${i}], dir);`).join('\n        ')}
        vec3 skyc = mix(low, top, smoothstep(0.25, 0.95, dir.y));
        vec3 far = mix(sea, skyc, smoothstep(-0.02, 0.03, dir.y));
        vec3 c = a.a > 0.0 ? mix(far, a.rgb / a.a, min(a.a, 1.0)) : far;
        gl_FragColor = vec4(c * gain, 1.0); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m);
  mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.userData.noAO = true; mesh.castShadow = false;
  scene.add(mesh);
  plates.forEach((p, i) => { U.tex.value[i] = p.tex; U.M.value[i] = basis(p); U.tn.value[i] = tans(p); U.g.value[i] = p.gain ?? 1; U.n.value = Math.max(U.n.value, i + 1); });
  mesh.U = U;
  return mesh;
}
