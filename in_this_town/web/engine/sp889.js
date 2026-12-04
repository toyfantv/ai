// ep889 sets: "Why does school feel so much like prison?" (remake of NTreze Animates AGFUDvNgLB0). Every location twice, side by
// side in the frame: the School (warm, colourful) and the Prison (cool concrete), built to match beat for beat.
//   await loadSet889()             the Polyfork models (web/assets/polyfork, credits in LICENCE_ep889.md)
//   const S = buildSets(scene)     S[side][name] = { g, ...anchors } for side 'S' | 'P'; each set sits at its own offset (g.position)
// Units: studs (a kid is ~5.3 tall); Polyfork models are in metres (x M).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3 } from './core.js';
import { model } from './library.js';

export const M = 3.3;
const PFIDS = ['yellow-school-bus-0fd3b6', 'campus-shuttle-bus-27dcaa', 'public-school-19ade5', 'perimeter-security-fence-run-f4e838', 'mesh-perimeter-fence-run-ffce82',
  'barbed-wire-fence-section-a01906', 'toilet-2edbd9', 'yard-basketball-post-b71ee3', 'playground-slide-8b764c', 'locker-bank-1784b8', 'pupil-table-1eebd1',
  'stacking-pupil-chair-738aac', 'teacher-s-desk-381eeb', 'desk-monitor-32cfce', 'office-chair-7c9874', 'bed-6e10e8', 'wall-clock-0c555c', 'serving-tray-a1cf27',
  'faculty-office-desk-a6575a', 'school-door-set-2523aa', 'hand-bell-cc0a37', 'berry-bush-ee4812', 'broadleaf-oak-997c22'];
const PF = new Map();
export async function loadSet889() {
  const ldr = new GLTFLoader();
  await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { console.warn('ep889 missing', id); } }));
}
// a Polyfork model: metres -> studs; recolour(name, colour) by material name or index
export function pf(id, o = {}) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = g.scene.clone(true); m.scale.setScalar((o.s ?? 1) * M);
  m.traverse((x) => { if (x.isMesh) { x.castShadow = o.cast !== false; x.receiveShadow = true; x.material = x.material.clone(); } });
  if (o.tint) m.traverse((x) => { if (x.isMesh) { const c = o.tint(x.material.name || '', x.material.color, x); if (c) x.material.color.set(c); } });
  if (o.pos) m.position.copy(o.pos); if (o.ry) m.rotation.y = o.ry;
  if (o.parent) o.parent.add(m);
  return m;
}

// ---- materials and textures ----
const MC = new Map();
export function mat(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.75, metalness: o.m ?? 0, emissive: o.e ?? '#000000', emissiveIntensity: o.ei ?? 0, map: o.map ?? null, side: o.ds ? THREE.DoubleSide : THREE.FrontSide }));
  return MC.get(k);
}
export function tex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep[0] !== 1 || rep[1] !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const T = {};
function texes() {
  T.brick = (rep) => tex(512, 512, (g, w, h) => { g.fillStyle = '#c8cfc9'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { const x = c * 64 + (r % 2) * 32, y = r * 32;
    const k = R1(r * 13 + c); g.fillStyle = `hsl(${8 + k * 10},${52 + k * 14}%,${38 + k * 10}%)`; g.fillRect(x + 2, y + 2, 60, 28); g.fillRect(x - 512 + 2, y + 2, 60, 28); } }, rep);
  T.block = (rep, base = 188) => tex(512, 512, (g, w, h) => { g.fillStyle = `rgb(${base - 40},${base - 36},${base - 30})`; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const x = c * 128 + (r % 2) * 64, y = r * 64;
    const k = R1(r * 7 + c * 3) * 14; g.fillStyle = `rgb(${base + k - 6},${base + k - 2},${base + k + 4})`; g.fillRect(x + 3, y + 3, 122, 58); g.fillRect(x - 512 + 3, y + 3, 122, 58);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + R1(i + r * 50 + c) * 0.05})`; g.fillRect(x + R1(i * 3 + r) * 120, y + R1(i * 5 + c) * 58, 3, 3); } } }, rep);
  T.checker = (rep, a = '#efe2c4', b = '#d4b98c') => tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? b : a; g.fillRect(i * 64, j * 64, 64, 64); }
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } }, rep);
  T.concrete = (rep, base = 150) => tex(512, 512, (g, w, h) => { g.fillStyle = `rgb(${base},${base + 3},${base + 8})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const k = R1(i) * 40 - 20; g.fillStyle = `rgba(${base + k},${base + k},${base + k + 4},0.5)`; g.fillRect(R1(i + 7) * w, R1(i + 11) * h, 2 + R1(i + 3) * 10, 2 + R1(i + 5) * 10); }
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, rep);
  T.asphalt = (rep) => tex(512, 512, (g, w, h) => { g.fillStyle = '#4b4e55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const k = R1(i) * 50; g.fillStyle = `rgba(${60 + k},${62 + k},${68 + k},0.6)`; g.fillRect(R1(i + 1) * w, R1(i + 2) * h, 2, 2); } }, rep);
  T.grass = (rep) => tex(512, 512, (g, w, h) => { g.fillStyle = '#5fae4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const k = R1(i) * 30; g.fillStyle = `rgba(${60 + k},${150 + k},${55 + k * 0.5},0.7)`; g.fillRect(R1(i + 1) * w, R1(i + 2) * h, 2, 5); } }, rep);
  T.wood = (rep, a = '#b9814a') => tex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { g.fillStyle = `rgba(0,0,0,${0.05 + R1(r) * 0.08})`; g.fillRect(0, r * 64, w, 2);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,40,10,${0.06 + R1(i + r * 40) * 0.08})`; g.fillRect(R1(i * 3 + r) * w, r * 64 + R1(i * 7) * 60, 40 + R1(i) * 80, 1.5); } } }, rep);
}

// a box: castShadow off for walls and ceilings (the sun is the key light through them)
export function box(parent, w, h, d, c, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? mat(c, o) : c);
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}
export function cyl(parent, r0, r1, h, c, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, o.seg ?? 20), typeof c === 'string' ? mat(c, o) : c);
  m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}
// a flat textured plane (a floor, a wall, a sign face): opaque
export function plane(parent, w, h, t, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: o.r ?? 0.8, color: o.color ?? '#ffffff', emissive: o.e ? '#ffffff' : '#000000', emissiveMap: o.e ? t : null, emissiveIntensity: o.e ?? 0 }));
  m.position.set(x, y, z); m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); m.receiveShadow = true; m.castShadow = false; parent.add(m); return m;
}
// a sign: a board with text (opaque)
export function sign(parent, text, w, h, o = {}) {
  const px = 128, t = tex(Math.round(w * px), Math.round(h * px), (g, W, H) => {
    g.fillStyle = o.bg || '#ffd23a'; g.fillRect(0, 0, W, H);
    if (o.border !== false) { g.strokeStyle = o.bd || 'rgba(0,0,0,0.75)'; g.lineWidth = H * 0.08; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth); }
    g.fillStyle = o.fg || '#1a2540'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = String(text).split('\n'); let fs = H * (o.size ?? 0.62) / lines.length;
    g.font = `900 ${fs}px ITTInter, sans-serif`; const mw = Math.max(...lines.map((l) => g.measureText(l).width)); if (mw > W * 0.9) { fs *= W * 0.9 / mw; g.font = `900 ${fs}px ITTInter, sans-serif`; }
    lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.05));
  });
  const g = new THREE.Group(); box(g, w + 0.12, h + 0.12, 0.14, o.frame || '#2a2f38', 0, 0, -0.08, { cast: false });
  plane(g, w, h, t, 0, 0, 0.001, { e: o.glow ?? 0.12 }); if (o.pos) g.position.copy(o.pos); if (o.ry) g.rotation.y = o.ry; parent.add(g); return g;
}

// ---- props ----
// the red alarm bell on the wall (the reference's): .ring(k 0..1, t) shakes it
export function alarmBell() {
  const g = new THREE.Group(), red = mat('#d9312b', { r: 0.35, m: 0.3 });
  box(g, 0.9, 0.9, 0.4, '#3a3f48', 0, 0, 0, { cast: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), red); dome.rotation.x = Math.PI / 2; dome.position.z = 0.2; g.add(dome);
  const lip = cyl(g, 1.14, 1.14, 0.12, '#b32722', 0, 0, 0.22, { rx: Math.PI / 2 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), mat('#eee', { m: 0.8, r: 0.3 })); knob.position.set(0, 0, 1.25); g.add(knob);
  const ham = new THREE.Group(); ham.position.set(0, -1.25, 0.5); g.add(ham);
  box(ham, 0.08, 0.7, 0.08, '#444', 0, 0.35, 0); const hb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat('#555', { m: 0.7 })); hb.position.y = 0.72; ham.add(hb);
  g.userData.dome = [dome, lip, knob]; g.userData.ham = ham;
  g.ring = (k, t) => { const s = k * Math.sin(t * 95); g.rotation.z = s * 0.06; ham.rotation.z = k * Math.sin(t * 95) * 0.6; };
  return g;
}
// a phone (screen lit: 7:58)
export function phone(col = '#2b2f3a') {
  const g = new THREE.Group(); box(g, 0.48, 0.95, 0.07, col, 0, 0, 0, { r: 0.3, m: 0.4 });
  const t = tex(96, 190, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6b4cff'); gr.addColorStop(1, '#ff6ac1'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.font = '900 30px ITTInter'; x.textAlign = 'center'; x.fillText('7:58', w / 2, 60); });
  plane(g, 0.42, 0.86, t, 0, 0, 0.037, { e: 0.6 }); return g;
}
// a clipboard with a sheet: title + names, ticks appear: .tick(n)
export function clipboard(title, names) {
  const g = new THREE.Group(); box(g, 1.3, 1.75, 0.06, '#a8743c', 0, 0, 0, { r: 0.6 }); box(g, 0.5, 0.18, 0.12, '#c0c4cc', 0, 0.86, 0.04, { m: 0.8, r: 0.3 });
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 340; const x = cv.getContext('2d'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  let last = -1;
  const draw = (n) => { if (n === last) return; last = n; x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, 256, 340); x.fillStyle = '#c63b2f'; x.font = '900 30px ITTInter'; x.textAlign = 'center'; x.fillText(title, 128, 40);
    x.textAlign = 'left'; x.font = '800 28px ITTInter'; names.forEach((nm, i) => { const y = 92 + i * 50; x.fillStyle = nm === 'YOU' ? '#1d2b5a' : '#333'; x.fillText(nm, 20, y);
      x.strokeStyle = '#555'; x.lineWidth = 3; x.strokeRect(196, y - 26, 34, 34); if (i < n) { x.strokeStyle = '#1f9a4a'; x.lineWidth = 6; x.beginPath(); x.moveTo(200, y - 10); x.lineTo(210, y + 2); x.lineTo(228, y - 26); x.stroke(); } });
    t.needsUpdate = true; };
  draw(0); plane(g, 1.15, 1.5, t, 0, -0.06, 0.035); g.tick = draw; return g;
}
export function passCard(text, bg = '#ffd23a') { return sign(new THREE.Group(), text, 1.5, 1.0, { bg, fg: '#1a2540', frame: '#1a2540', glow: 0.15 }).parent.children[0]; }
// the year calendar: a binder top, the red (school) or grey (prison) header, a big number; .set(n, flip 0..1) turns the top page over its hinge
export function calendar(head = '#d8382e', paper = '#fbf6ea') {
  const g = new THREE.Group(), W = 5.2, H = 5.6;
  box(g, W + 0.3, H + 0.3, 0.3, '#2b2f38', 0, 0, -0.2, { cast: false });
  for (const sx of [-1, 1]) cyl(g, 0.18, 0.18, 0.5, '#9aa0aa', sx * W * 0.28, H / 2 + 0.1, 0.05, { rx: Math.PI / 2, m: 0.8 });
  const page = (n) => tex(512, 552, (x, w, h) => { x.fillStyle = paper; x.fillRect(0, 0, w, h); x.fillStyle = head; x.fillRect(0, 0, w, 150);
    x.fillStyle = '#fff'; x.font = '900 96px ITTInter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('YEAR', w / 2, 80);
    x.fillStyle = '#1b2236'; x.font = `900 ${n >= 10 ? 300 : 330}px ITTInter`; x.fillText(String(n), w / 2, 360); });
  const P = new Map(); const pg = (n) => { if (!P.has(n)) P.set(n, page(n)); return P.get(n); };
  const under = plane(g, W, H, pg(1), 0, 0, 0.0, { e: 0.08 });
  const hinge = new THREE.Group(); hinge.position.set(0, H / 2, 0.02); g.add(hinge);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: pg(1), roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: pg(1), emissiveIntensity: 0.08 }));
  top.position.y = -H / 2; hinge.add(top);
  for (let i = 1; i <= 13; i++) pg(i);
  g.set = (n, k = 0, prev = n) => { under.material.map = under.material.emissiveMap = pg(n); top.material.map = top.material.emissiveMap = pg(prev);
    top.visible = k > 0 && k < 1; hinge.rotation.x = -Math.PI * 0.98 * k; under.material.needsUpdate = true; top.material.needsUpdate = true; };
  g.set(1); return g;
}
// the mortarboard and the rolled diploma
export function mortar() {
  const g = new THREE.Group(); box(g, 1.5, 0.45, 1.45, '#1b2148', 0, 0, 0); box(g, 2.3, 0.08, 2.3, '#1b2148', 0, 0.28, 0, { ry: Math.PI / 4 });
  const bt = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#f2c230', { r: 0.4 })); bt.position.y = 0.35; g.add(bt);
  const ts = box(g, 0.06, 0.8, 0.06, '#f2c230', 0.95, -0.05, 0.3); ts.rotation.z = 0.1; box(g, 0.14, 0.2, 0.14, '#f2c230', 1.0, -0.45, 0.32); return g;
}
export function diploma() { const g = new THREE.Group(); cyl(g, 0.18, 0.18, 1.5, '#fbf3df', 0, 0, 0, { rz: Math.PI / 2 }); cyl(g, 0.2, 0.2, 0.18, '#c8322c', 0, 0, 0, { rz: Math.PI / 2 }); return g; }
// a lunch tray with mystery slop (the slop and its bubbles: .slop, .bubbles)
export function lunchTray(prison) {
  const g = new THREE.Group(); box(g, 2.6, 0.12, 1.8, prison ? '#9aa1aa' : '#e7643c', 0, 0, 0, { m: prison ? 0.6 : 0, r: 0.4 });
  for (const [x, z, w, d] of [[-0.62, 0.1, 1.2, 1.4], [0.65, -0.4, 1.1, 0.6], [0.65, 0.42, 1.1, 0.6]]) box(g, w, 0.1, d, prison ? '#8a9199' : '#d4552f', x, 0.08, z, { m: prison ? 0.6 : 0 });
  const slop = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 12), mat(prison ? '#8f9a7c' : '#a9a47a', { r: 0.35 })); slop.scale.set(1, 0.42, 1.05); slop.position.set(-0.62, 0.2, 0.1); g.add(slop);
  const pea = mat('#7cbc4c', { r: 0.5 }); for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), pea); p.position.set(0.45 + R1(i) * 0.4, 0.2, -0.55 + R1(i + 3) * 0.3); g.add(p); }
  box(g, 0.8, 0.22, 0.4, '#e8d59a', 0.65, 0.22, 0.42);   // bread
  const bubbles = []; for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(prison ? '#a4ae90' : '#bdb88c', { r: 0.2 })); g.add(b); bubbles.push(b); }
  g.slop = slop; g.bubbles = bubbles; return g;
}
export function whistle() { const g = new THREE.Group(); cyl(g, 0.17, 0.17, 0.4, '#c9ced6', 0, 0, 0, { rz: Math.PI / 2, m: 0.9, r: 0.25 }); box(g, 0.32, 0.12, 0.14, '#c9ced6', 0.32, 0.06, 0, { m: 0.9, r: 0.25 }); return g; }
export function mug(c = '#d94b3a') { const g = new THREE.Group(); cyl(g, 0.24, 0.22, 0.5, c, 0, 0, 0); const h = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 8, 14), mat(c)); h.position.set(0.27, 0, 0); g.add(h); return g; }

// ---- the sets ----
const SETS = ['street', 'front', 'bedroom', 'entry', 'hall', 'class', 'lunch', 'yard', 'monitor', 'room'];
export function buildSets(scene) {
  texes();
  const S = { S: {}, P: {} };
  SETS.forEach((name, i) => {
    for (const side of ['S', 'P']) {
      const g = new THREE.Group(); g.name = `${side}:${name}`; g.position.set(i * 400, 0, side === 'S' ? 0 : 1600); scene.add(g);
      const o = BUILDERS[name](g, side === 'P'); S[side][name] = { g, side, name, ...o };
      g.visible = false;
    }
  });
  return S;
}

const room = (g, w, d, h, wallT, floorT, o = {}) => {
  plane(g, w, d, floorT, 0, 0, 0, { rx: -Math.PI / 2, r: o.floorR ?? 0.55 });
  const walls = [];
  if (o.back !== false) walls.push(plane(g, w, h, wallT(w, h), 0, h / 2, -d / 2, {}));
  if (o.left !== false) walls.push(plane(g, d, h, wallT(d, h), -w / 2, h / 2, 0, { ry: Math.PI / 2 }));
  if (o.right !== false) walls.push(plane(g, d, h, wallT(d, h), w / 2, h / 2, 0, { ry: -Math.PI / 2 }));
  if (o.front) walls.push(plane(g, w, h, wallT(w, h), 0, h / 2, d / 2, { ry: Math.PI }));
  if (o.ceil) { const c = plane(g, w, d, o.ceil, 0, h, 0, { rx: Math.PI / 2 }); walls.push(c); }
  return walls;
};
const schoolWall = (w, h) => tex(512, 512, (x, W, H) => { x.fillStyle = '#f4e4c1'; x.fillRect(0, 0, W, H); x.fillStyle = '#d9c39a'; x.fillRect(0, H * 0.62, W, H * 0.38); x.fillStyle = '#e1673a'; x.fillRect(0, H * 0.6, W, H * 0.035); x.fillStyle = '#bfa77c'; x.fillRect(0, H * 0.97, W, H * 0.03); }, [Math.max(1, Math.round(w / 12)), 1]);
const prisonWall = (w, h) => { const t = T.block([w / 10, h / 10], 176); return t; };
function windowTo(g, w, h, kind, x, y, z, ry = 0, bars = false) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; g.add(f);
  const t = tex(256, 256, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H);
    if (kind === 'night') { gr.addColorStop(0, '#0b1438'); gr.addColorStop(1, '#2b3a78'); } else { gr.addColorStop(0, '#5aa7ea'); gr.addColorStop(1, '#cfe9ff'); }
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    if (kind === 'night') { c.fillStyle = '#fff6d8'; for (let i = 0; i < 40; i++) c.fillRect(R1(i) * W, R1(i + 9) * H * 0.7, 2, 2); c.beginPath(); c.arc(W * 0.7, H * 0.28, 22, 0, 7); c.fill(); }
    else { c.fillStyle = '#5daa4c'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(i * 50 + 20, H * 0.82, 40 + R1(i) * 20, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(60, 60, 22, 0, 7); c.arc(90, 55, 28, 0, 7); c.arc(120, 62, 20, 0, 7); c.fill(); } });
  plane(f, w, h, t, 0, 0, 0, { e: kind === 'night' ? 0.35 : 0.9 });
  const fr = bars ? '#3a3f47' : '#ffffff';
  box(f, w + 0.3, 0.25, 0.3, fr, 0, h / 2, 0.1, { cast: false }); box(f, w + 0.3, 0.35, 0.5, fr, 0, -h / 2, 0.15, { cast: false });
  box(f, 0.25, h, 0.3, fr, -w / 2, 0, 0.1, { cast: false }); box(f, 0.25, h, 0.3, fr, w / 2, 0, 0.1, { cast: false });
  if (bars) for (let i = 1; i < 6; i++) cyl(f, 0.07, 0.07, h, '#30353c', -w / 2 + i * w / 6, 0, 0.25, { m: 0.8, r: 0.4, cast: false });
  else { box(f, 0.12, h, 0.2, fr, 0, 0, 0.1, { cast: false }); box(f, w, 0.12, 0.2, fr, 0, 0, 0.1, { cast: false }); }
  return f;
}
const poster = (g, i, x, y, z, ry = 0, w = 2.2, h = 3) => { const cols = ['#ff7a59', '#4cb3ff', '#ffd23a', '#7bd36a', '#c58bff', '#ff5a8a'], words = ['READ!', 'MATH', 'BE KIND', 'SCIENCE', 'ART', 'GO TEAM'];
  const t = tex(220, 300, (c, W, H) => { c.fillStyle = cols[i % 6]; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, H * 0.4, 60, 0, 7); c.fill(); c.fillStyle = cols[(i + 2) % 6]; c.fillRect(W / 2 - 30, H * 0.4 - 30, 60, 60);
    c.fillStyle = '#1d2540'; c.font = '900 36px ITTInter'; c.textAlign = 'center'; c.fillText(words[i % 6], W / 2, H * 0.85); });
  const p = plane(g, w, h, t, x, y, z, { ry, e: 0.08 }); p.castShadow = false; return p; };
const rules = (g, x, y, z, ry = 0) => { const t = tex(220, 300, (c, W, H) => { c.fillStyle = '#f2f0e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#2b2f38'; c.font = '900 40px ITTInter'; c.textAlign = 'center'; c.fillText('RULES', W / 2, 46);
  c.fillStyle = '#666'; for (let i = 0; i < 9; i++) c.fillRect(24, 80 + i * 24, 150 + R1(i) * 30, 8); }); return plane(g, 2, 2.7, t, x, y, z, { ry, e: 0.06 }); };
const clock = (g, x, y, z, ry = 0, prison = false) => { const c = pf('wall-clock-0c555c', { parent: g, pos: v3(x, y, z), ry, s: 1.3, cast: false, tint: (n, col) => (prison && /frame|rim|case/i.test(n) ? '#30353c' : null) }); return c; };
const ceilingLights = (g, w, d, h, n, warm, along = 'x') => { const L = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5;
  const p = box(g, along === 'x' ? 3.2 : 1.6, 0.12, along === 'x' ? 1.6 : 3.2, warm ? '#fff6e4' : '#eef4ff', along === 'x' ? u * w : 0, h - 0.06, along === 'x' ? 0 : u * d, { e: warm ? '#fff1d6' : '#e6f0ff', ei: 1.6, cast: false }); L.push(p); } return L; };

const BUILDERS = {
  // the road: buses drive along x; S: houses and oaks; P: the wall, the razor wire, the tower
  street(g, P) {
    plane(g, 400, 34, T.asphalt([20, 2]), 0, 0.02, 0, { rx: -Math.PI / 2 });
    for (let i = -20; i < 20; i++) box(g, 4, 0.04, 0.4, P ? '#e0e0e0' : '#f6d23a', i * 10, 0.05, 0, { cast: false });
    plane(g, 400, 12, P ? T.concrete([40, 2], 160) : T.concrete([40, 2], 196), 0, 0.3, -23, { rx: -Math.PI / 2 });
    box(g, 400, 0.3, 0.6, '#c9cdd2', 0, 0.15, -17, { cast: false });
    plane(g, 400, 12, P ? T.concrete([40, 2], 160) : T.concrete([40, 2], 196), 0, 0.3, 23, { rx: -Math.PI / 2 });
    if (!P) {
      plane(g, 400, 80, T.grass([30, 6]), 0, 0.25, -69, { rx: -Math.PI / 2 });
      for (let i = 0; i < 9; i++) model('suburban_house', { parent: g, seed: 30 + i }).position.set(-160 + i * 40, 0.3, -50);
      for (let i = 0; i < 10; i++) { const tr = pf('broadleaf-oak-997c22', { parent: g, s: 1.1 + R1(i) * 0.5 }); tr.position.set(-180 + i * 38 + R1(i + 4) * 8, 0.3, -32 - R1(i + 2) * 6); }
      for (let i = 0; i < 14; i++) pf('berry-bush-ee4812', { parent: g, pos: v3(-170 + i * 26, 0.3, -29), s: 1.4 });
    } else {
      plane(g, 400, 80, T.concrete([30, 6], 135), 0, 0.25, -69, { rx: -Math.PI / 2 });
      plane(g, 400, 20, T.block([40, 2], 168), 0, 10, -30, {});
      box(g, 400, 0.8, 1.2, '#9ea4ab', 0, 20.2, -30, { cast: false });
      for (let i = 0; i < 100; i++) pf('barbed-wire-fence-section-a01906', { parent: g, pos: v3(-198 + i * 4, 20.4, -30), s: 1.0 / M * M, cast: false });
      for (let i = 0; i < 6; i++) { const tw = tower(g); tw.position.set(-150 + i * 60, 0, -36); }
      for (let i = 0; i < 9; i++) { const l = floodlight(g); l.position.set(-170 + i * 40, 0.3, -27); }
    }
    return {};
  },
  // the building behind its fence: S a brick school (SCHOOL sign, clock), P a concrete prison (PRISON sign, camera); the gate at x 0
  front(g, P) {
    plane(g, 300, 160, P ? T.concrete([20, 10], 145) : T.grass([20, 10]), 0, 0, -40, { rx: -Math.PI / 2 });
    plane(g, 300, 40, T.asphalt([15, 2]), 0, 0.03, 36, { rx: -Math.PI / 2 });
    plane(g, 300, 10, T.concrete([30, 1], P ? 160 : 200), 0, 0.06, 13, { rx: -Math.PI / 2 });
    plane(g, 12, 46, T.concrete([1, 4], P ? 158 : 205), 0, 0.08, -15, { rx: -Math.PI / 2 });   // the path to the door
    const b = new THREE.Group(); b.position.set(0, 0, -40); g.add(b);
    if (!P) {
      // brick front: two floors of windows, the entrance with its SCHOOL sign, the clock
      box(b, 70, 26, 14, T.brick ? new THREE.MeshStandardMaterial({ map: T.brick([7, 3]), roughness: 0.85 }) : '#b5503a', 0, 13, 0, { cast: false });
      box(b, 72, 1.2, 16, '#efe6d3', 0, 26.4, 0, { cast: false });
      for (let f = 0; f < 2; f++) for (let i = -3; i <= 3; i++) { if (i === 0 && f === 0) continue; windowTo(b, 5, 5.6, 'day', i * 9.5, 7.5 + f * 10, 7.05, 0); }
      box(b, 12, 12, 1, '#efe6d3', 0, 6, 7.2, { cast: false }); box(b, 9, 10, 0.5, '#3c6fc0', 0, 5, 7.6); box(b, 0.3, 10, 0.6, '#d9e1ea', 0, 5, 7.9);
      sign(b, 'SCHOOL', 9, 2.4, { bg: '#ffd23a', pos: v3(0, 13.4, 7.8) });
      const ck = model('clock', { parent: b, radius: 2.2, glow: false }); (ck.g || ck).position.set(0, 21, 7.6);
      pf('yellow-school-bus-0fd3b6', { parent: g, pos: v3(-26, 0, 24), ry: Math.PI / 2 });
      for (let i = 0; i < 8; i++) pf('broadleaf-oak-997c22', { parent: g, pos: v3((i < 4 ? -1 : 1) * (48 + (i % 4) * 14), 0, -20 - R1(i) * 20), s: 1.3 + R1(i + 2) * 0.4 });
      for (let i = 0; i < 10; i++) pf('berry-bush-ee4812', { parent: g, pos: v3((i < 5 ? -1 : 1) * (10 + (i % 5) * 6), 0, -31), s: 1.5 });
    } else {
      box(b, 80, 24, 14, new THREE.MeshStandardMaterial({ map: T.block([8, 2.4], 170), roughness: 0.9 }), 0, 12, 0, { cast: false });
      box(b, 82, 1.2, 16, '#8d939b', 0, 24.4, 0, { cast: false });
      for (let f = 0; f < 2; f++) for (let i = -4; i <= 4; i++) { if (i === 0 && f === 0) continue; box(b, 1.2, 5, 0.4, '#1e232b', i * 8.5, 8 + f * 9, 7.1, { cast: false }); }
      box(b, 12, 12, 1, '#9aa0a8', 0, 6, 7.2, { cast: false }); box(b, 9, 10, 0.5, '#5b626c', 0, 5, 7.6, { m: 0.5, r: 0.5 }); box(b, 2.4, 1.2, 0.3, '#1e232b', 0, 7, 7.95);
      sign(b, 'PRISON', 9, 2.4, { bg: '#3a3f48', fg: '#ff8a2a', pos: v3(0, 13.4, 7.8) });
      const cam = model('security_cam', { parent: b }); cam.position.set(7.5, 13, 8); cam.scale.setScalar(1.6);
      pf('campus-shuttle-bus-27dcaa', { parent: g, pos: v3(-26, 0, 24), ry: Math.PI / 2, tint: (n, c) => prisonBusTint(n, c) });
      const tw = tower(g); tw.position.set(-50, 0, -22); const tw2 = tower(g); tw2.position.set(52, 0, -24);
      for (let i = 0; i < 4; i++) { const l = floodlight(g); l.position.set(-30 + i * 20, 0, -30); }
    }
    // the fence along z 9, the gate in the middle (x -5..5)
    const fence = new THREE.Group(); fence.position.z = 9; g.add(fence);
    if (!P) {
      const green = mat('#2f7d4a', { r: 0.45, m: 0.3 });
      for (let x = -120; x <= 120; x += 0.9) { if (Math.abs(x) < 5.5) continue; cyl(fence, 0.09, 0.09, 8, green, x, 4, 0, { seg: 6 }); }
      for (const y of [0.6, 7.6]) box(fence, 240, 0.25, 0.25, green, 0, y, 0);
      const gate = new THREE.Group(); fence.add(gate); const L = new THREE.Group(), Rg = new THREE.Group(); L.position.x = -5; Rg.position.x = 5; gate.add(L, Rg);
      for (const [pv, sx] of [[L, 1], [Rg, -1]]) { for (let i = 0; i < 6; i++) cyl(pv, 0.09, 0.09, 8, green, sx * (0.45 + i * 0.9), 4, 0, { seg: 6 }); for (const y of [0.6, 4, 7.6]) box(pv, 5, 0.25, 0.25, green, sx * 2.5, y, 0); }
      for (const x of [-5.4, 5.4]) box(fence, 0.6, 9, 0.6, '#256b3d', x, 4.5, 0);
      sign(fence, 'SCHOOL', 6, 1.4, { bg: '#ffd23a', pos: v3(0, 9.6, 0) });
      return { gateL: L, gateR: Rg, bld: b };
    }
    for (let i = -30; i < 30; i++) { if (i === -1 || i === 0) continue; pf('perimeter-security-fence-run-f4e838', { parent: fence, pos: v3(i * 4 * 1.0 + 2, 0, 0), s: 1.25, cast: false }); }
    const gate = new THREE.Group(); fence.add(gate); const L = new THREE.Group(), Rg = new THREE.Group(); L.position.x = -5; Rg.position.x = 5; gate.add(L, Rg);
    { const gm = mat('#59616b', { m: 0.6, r: 0.4 }); for (const [pv, sx] of [[L, 1], [Rg, -1]]) { for (let i = 0; i < 6; i++) cyl(pv, 0.1, 0.1, 11, gm, sx * (0.45 + i * 0.9), 5.5, 0, { seg: 6 }); for (const y of [0.6, 5.5, 10.6]) box(pv, 5, 0.3, 0.3, gm, sx * 2.5, y, 0); } }
    for (const x of [-5.4, 5.4]) box(fence, 0.6, 12, 0.6, '#5d646d', x, 6, 0, { m: 0.5 });
    sign(fence, 'PRISON', 6, 1.4, { bg: '#3a3f48', fg: '#ff8a2a', pos: v3(0, 13.2, 0) });
    return { gateL: L, gateR: Rg, bld: b };
  },
  // S: a kid's bedroom at night (posters, a rug, the moon); P: a cell (bunk, toilet, rules, bars); the red bell on the back wall
  bedroom(g, P) {
    const w = 20, d = 16, h = 13;
    room(g, w, d, h, P ? prisonWall : (W, H) => tex(256, 256, (c, A, B) => { c.fillStyle = '#3b5a9a'; c.fillRect(0, 0, A, B); c.fillStyle = 'rgba(255,240,180,0.55)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(R1(i) * A, R1(i + 5) * B, 2 + R1(i + 2) * 3, 0, 7); c.fill(); } }, [W / 8, H / 8]),
      P ? T.concrete([3, 3], 120) : T.wood([3, 3], '#9b6a3c'));
    const bell = alarmBell(); bell.position.set(0, h - 2.4, -d / 2 + 0.3); g.add(bell);
    if (!P) {
      const rug = new THREE.Mesh(new THREE.CircleGeometry(4.5, 40), mat('#d24b3a')); rug.rotation.x = -Math.PI / 2; rug.position.set(1, 0.03, 3); rug.receiveShadow = true; g.add(rug);
      const rug2 = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.6, 40), mat('#f2a93a')); rug2.rotation.x = -Math.PI / 2; rug2.position.set(1, 0.05, 3); g.add(rug2);
      windowTo(g, 4.5, 4.5, 'night', -6, 7.5, -d / 2 + 0.05);
      poster(g, 1, 6.5, 7.5, -d / 2 + 0.05); poster(g, 4, 3.6, 8, -d / 2 + 0.05, 0, 1.8, 2.4);
      // the bookshelf
      const sh = new THREE.Group(); sh.position.set(w / 2 - 1, 0, -2); sh.rotation.y = -Math.PI / 2; g.add(sh);
      box(sh, 5, 7, 1.4, '#8a5a33', 0, 3.5, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) box(sh, 0.5, 1.4 + R1(i + r * 9) * 0.5, 1, ['#d9412f', '#3c7be0', '#f2c230', '#4fb35a', '#9b59d0'][(i + r) % 5], -2 + i * 0.62, 1.2 + r * 2.2, 0.1);
      const rocket = new THREE.Group(); rocket.position.set(w / 2 - 1.2, 7.6, -2); g.add(rocket); cyl(rocket, 0.35, 0.45, 1.6, '#e8e8f0', 0, 0, 0); const nose = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 16), mat('#d9412f')); nose.position.y = 1.2; rocket.add(nose);
    } else {
      rules(g, 6.5, 7.5, -d / 2 + 0.05); windowTo(g, 3.2, 2.4, 'night', -6, 9.5, -d / 2 + 0.05, 0, true);
      pf('toilet-2edbd9', { parent: g, pos: v3(w / 2 - 2.5, 0, -d / 2 + 2.6), s: 1.3, ry: 0, tint: () => '#c8ccd2' });
      box(g, 2.4, 0.8, 1.6, '#c8ccd2', w / 2 - 2.6, 4, -d / 2 + 6, { m: 0.6, r: 0.3 });
      // the cell's bars across the front (behind the camera they would block: only the edges)
      for (let i = 0; i < 5; i++) cyl(g, 0.12, 0.12, h, '#30353c', -w / 2 + 0.6 + i * 0.9, h / 2, d / 2 - 0.3, { m: 0.8, r: 0.35 });
    }
    // the bed (S: a quilt bed; P: the bottom bunk of a steel bunk)
    const bed = new THREE.Group(); bed.position.set(-2.2, 0, -2.4); g.add(bed);
    const BL = 12, BW = 5.6, top = P ? 2.6 : 2.9;
    if (!P) { box(bed, BW, 1.6, BL, '#7a4a2a', 0, 0.8, 0); box(bed, BW - 0.2, 0.9, BL - 0.3, '#f4f1ea', 0, 2.1, 0.1); box(bed, BW + 0.3, 4.2, 0.5, '#7a4a2a', 0, 2.1, -BL / 2);
      const quilt = box(bed, BW + 0.1, 1.25, BL * 0.6, '#3c63c9', 0, 3.17, BL * 0.2); box(bed, BW + 0.14, 1.27, 0.8, '#f2c230', 0, 3.18, BL * 0.2 - BL * 0.26);
      box(bed, BW * 0.7, 0.7, 1.8, '#ffffff', 0, 2.9, -BL / 2 + 1.4); void quilt; }
    else { const st = mat('#7d858f', { m: 0.7, r: 0.4 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(bed, 0.3, 11, 0.3, st, sx * BW / 2, 5.5, sz * BL / 2, {});
      for (const y of [1.6, 7.6]) { box(bed, BW, 0.3, BL, st, 0, y, 0); box(bed, BW - 0.3, 0.6, BL - 0.3, '#5f6f5a', 0, y + 0.45, 0); }
      box(bed, BW * 0.7, 0.5, 1.6, '#d6d6d0', 0, 2.55, -BL / 2 + 1.2); box(bed, BW - 0.1, 1.2, BL * 0.6, '#7a8476', 0, 2.95, BL * 0.2); }
    return { bed, bedTop: top, BL, bell, h, d };
  },
  // the door in: a table with the grey bin of phones; the bag search on its other end
  entry(g, P) {
    const w = 24, d = 18, h = 14;
    room(g, w, d, h, P ? prisonWall : schoolWall, P ? T.concrete([3, 3], 140) : T.checker([5, 4]));
    if (!P) { pf('school-door-set-2523aa', { parent: g, pos: v3(-3, 0, -d / 2 + 0.3), s: 1.45 }); poster(g, 2, 6, 7, -d / 2 + 0.05); poster(g, 0, 9, 7, -d / 2 + 0.05);
      sign(g, 'WELCOME!', 6, 1.4, { bg: '#4cb3ff', fg: '#ffffff', pos: v3(-3, 12, -d / 2 + 0.2) }); }
    else { box(g, 6, 10.5, 0.6, '#636a74', -3, 5.25, -d / 2 + 0.3, { m: 0.6, r: 0.45 }); box(g, 1.5, 0.9, 0.2, '#1e232b', -3, 7.4, -d / 2 + 0.65); box(g, 0.3, 1.4, 0.5, '#aab0b8', -0.6, 5, -d / 2 + 0.8, { m: 0.9 });
      sign(g, 'CHECKPOINT', 6, 1.2, { bg: '#3a3f48', fg: '#ff8a2a', pos: v3(-3, 12, -d / 2 + 0.2) });
      // the metal detector arch
      const a = new THREE.Group(); a.position.set(-8.5, 0, -2); g.add(a); box(a, 0.8, 9, 1.4, '#c9ced6', -2.6, 4.5, 0, { m: 0.4 }); box(a, 0.8, 9, 1.4, '#c9ced6', 2.6, 4.5, 0, { m: 0.4 }); box(a, 6, 0.8, 1.4, '#c9ced6', 0, 9.2, 0, { m: 0.4 });
      box(a, 0.5, 0.5, 0.2, '#e34b3a', 0, 8.6, 0.75, { e: '#ff3a2a', ei: 1.2 }); rules(g, 7, 7.5, -d / 2 + 0.05); }
    // the table
    const tb = new THREE.Group(); tb.position.set(3, 0, 1); g.add(tb);
    box(tb, 9, 0.35, 3.4, P ? '#8f969e' : '#c9a06a', 0, 3.6, 0, { m: P ? 0.5 : 0 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(tb, 0.25, 3.6, 0.25, '#3b4048', sx * 4.2, 1.8, sz * 1.5);
    const bin = new THREE.Group(); bin.position.set(-2.2, 3.78, 0); tb.add(bin); const bc = P ? '#6f7680' : '#8e959e';
    box(bin, 3, 0.15, 2.2, bc, 0, 0.075, 0); box(bin, 3, 0.9, 0.12, bc, 0, 0.45, 1.05); box(bin, 3, 0.9, 0.12, bc, 0, 0.45, -1.05); box(bin, 0.12, 0.9, 2.2, bc, 1.45, 0.45, 0); box(bin, 0.12, 0.9, 2.2, bc, -1.45, 0.45, 0);
    const cols = ['#ff5a8a', '#3cc46a', '#4cb3ff', '#ffd23a', '#9b59d0'];
    for (let i = 0; i < 5; i++) { const p = phone(cols[i]); p.rotation.set(-Math.PI / 2 + (R1(i) - 0.5) * 0.3, 0, (R1(i + 4) - 0.5) * 1.2); p.position.set(-0.9 + i * 0.45, 0.2 + i * 0.03, (R1(i + 2) - 0.5) * 0.8); bin.add(p); }
    return { table: tb, bin, tableTop: 3.78 };
  },
  // the long hallway along x (-60..60): S lockers both sides, posters, a clock; P cell bars on the back wall and grey lockers in front;
  // the far end (x +60): double doors with a sign; a side door (DETENTION / SOLITARY) at x +30 on the back wall
  hall(g, P) {
    const L = 140, d = 18, h = 13;
    plane(g, L, d, P ? T.concrete([14, 2], 138) : T.checker([28, 4], '#efe4c8', '#c9b48a'), 0, 0, 0, { rx: -Math.PI / 2, r: 0.35 });
    plane(g, L, h, P ? prisonWall(L, h) : schoolWall(L, h), 0, h / 2, -d / 2, {});
    plane(g, L, h, P ? prisonWall(L, h) : schoolWall(L, h), 0, h / 2, d / 2, { ry: Math.PI });
    plane(g, L, d, P ? T.concrete([10, 2], 120) : T.checker([20, 3], '#f6f2e8', '#ebe5d6'), 0, h, 0, { rx: Math.PI / 2 });
    ceilingLights(g, L, d, h, 12, !P);
    if (P) box(g, L, 0.4, 0.05, '#e7c233', 0, 0.2, -d / 2 + 0.05, { cast: false });
    // the back wall (z -9): lockers (S) / cell bars (P), the side door at x +30
    const lockers = [];
    if (!P) for (let i = 0; i < 20; i++) { const x = -66 + i * 6.93; if (Math.abs(x - 30) < 6.5 || Math.abs(x + 20) < 5.5) continue;
      const c = i % 2 ? '#f2b630' : '#3f6fd0'; lockers.push(pf('locker-bank-1784b8', { parent: g, pos: v3(x, 0, -d / 2 + 1.75), s: 2.1, tint: (n) => (/handle|lock|vent/i.test(n) ? null : c) })); }
    else for (let x = -66; x < 66; x += 1.1) { if (Math.abs(x - 30) < 3.6 || Math.abs(x + 20) < 2.2) continue;
      if (Math.round((x + 66) / 1.1) % 12 !== 0) cyl(g, 0.12, 0.12, h, '#30353c', x, h / 2, -d / 2 + 1.2, { m: 0.8, r: 0.35, cast: false });
      else box(g, 1.2, h, 1.2, '#7b828c', x, h / 2, -d / 2 + 0.8, { cast: false }); }
    if (P) { for (let x = -66; x < 66; x += 13.2) { box(g, 13.2, 0.4, 2, '#5c636c', x + 6.6, 0.2, -d / 2 + 0.5, { cast: false }); }
      for (let i = 0; i < 8; i++) { const bk = new THREE.Group(); bk.position.set(-60 + i * 16, 0, -d / 2 - 3); g.add(bk); box(bk, 6, 0.4, 2.4, '#7d858f', 0, 2.5, 0, { m: 0.6, cast: false }); box(bk, 6, 0.4, 2.4, '#7d858f', 0, 7, 0, { m: 0.6, cast: false }); }
      plane(g, L, h, T.block([14, 1.3], 120), 0, h / 2, -d / 2 - 4.8, {});
      plane(g, L, 5, T.concrete([14, 1], 110), 0, 0.01, -d / 2 - 2.4, { rx: -Math.PI / 2 }); }
    // the front wall (z +9): S lockers there too (the count and the line pass them); P grey lockers
    // (left bare: the cameras stand against it)
    // the hero locker at x -20 on the back wall: its door swings (S) / a grey one (P)
    const hl = new THREE.Group(); hl.position.set(-20, 0, -d / 2 + 0.2); g.add(hl);
    const lc = P ? '#7f8792' : '#f2b630';
    box(hl, 3.4, 12.4, 0.2, lc, 0, 6.2, -0.1, { m: 0.35, r: 0.5 }); for (const sx of [-1, 1]) box(hl, 0.25, 12.4, 2.2, lc, sx * 1.575, 6.2, 0.9, { m: 0.35, r: 0.5 });
    for (const y of [0.15, 12.25]) box(hl, 3.4, 0.3, 2.2, lc, 0, y, 0.9, { m: 0.35, r: 0.5 }); box(hl, 2.9, 11.8, 0.1, P ? '#9aa1aa' : '#d9dde3', 0, 6.2, 0.05, { cast: false, r: 0.6 });
    box(hl, 2.8, 0.2, 2, lc, 0, 8.6, 1.0, { m: 0.35 });   // the shelf
    const door = new THREE.Group(); door.position.set(-1.45, 0, 2.05); hl.add(door);
    const dm = box(door, 2.9, 11.8, 0.18, lc, 1.45, 6.2, 0, { m: 0.35, r: 0.45 });
    for (let i = 0; i < 4; i++) box(door, 1.6, 0.12, 0.08, '#2a2f37', 1.45, 10.4 + i * 0.35, 0.12, { cast: false });
    box(door, 0.2, 1.2, 0.2, '#c9ced6', 2.5, 6.2, 0.2, { m: 0.9, r: 0.3 }); void dm;
    // posters, clock, signs, cameras
    if (!P) { for (let i = 0; i < 6; i++) { const b = new THREE.Group(); b.position.set(-50 + i * 20, 9.2, -d / 2 + 0.06); g.add(b); box(b, 7, 3.6, 0.15, '#c08a4e', 0, 0, 0, { cast: false });
        for (let k = 0; k < 4; k++) poster(b, i + k, -2.4 + k * 1.6, 0, 0.1, 0, 1.3, 2.2); } }
    clock(g, 0, 10.6, d / 2 - 0.2, Math.PI, P);
    const ex = new THREE.Group(); ex.position.set(L / 2 - 0.1, 0, 0); ex.rotation.y = -Math.PI / 2; g.add(ex);
    plane(ex, d, h, P ? prisonWall(d, h) : schoolWall(d, h), 0, h / 2, 0, {});
    const outside = tex(256, 256, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); const gr = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.7); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#ffe9b8'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
    plane(ex, 7.6, 9.6, outside, 0, 4.8, -0.05, { e: 2.2 });
    const dL = new THREE.Group(), dR = new THREE.Group(); dL.position.set(-3.8, 0, 0.1); dR.position.set(3.8, 0, 0.1); ex.add(dL, dR);
    const dc = P ? '#6a717b' : '#d9dde3';
    for (const [dg, sx] of [[dL, 1], [dR, -1]]) { box(dg, 3.8, 9.6, 0.25, dc, sx * 1.9, 4.8, 0, { m: 0.4, r: 0.4 }); box(dg, 2.2, 3, 0.1, '#cfe8ff', sx * 1.9, 6.6, 0.14, { cast: false, e: '#bfe0ff', ei: 0.3 }); box(dg, 0.3, 0.2, 2.6, '#c9ced6', sx * 0.6, 4.6, 0.4, { m: 0.9 }); }
    box(ex, 8.6, 0.5, 0.6, P ? '#555c66' : '#e1673a', 0, 9.9, 0.2, { cast: false });
    sign(ex, P ? 'GOOD BEHAVIOR' : 'EARLY DISMISSAL', 7.6, 1.4, { bg: P ? '#3a3f48' : '#3f6fd0', fg: '#ffffff', pos: v3(0, 11.4, 0.3) });
    // the side door
    const sd = new THREE.Group(); sd.position.set(30, 0, -d / 2 + 0.1); g.add(sd);
    box(sd, 6, 10.4, 0.5, P ? '#555c66' : '#efe6d3', 0, 5.2, 0, { cast: false });
    const sdd = new THREE.Group(); sdd.position.set(-2.2, 0, 0.3); sd.add(sdd); box(sdd, 4.4, 9.4, 0.25, P ? '#5b626c' : '#b5703a', 2.2, 4.7, 0, { m: P ? 0.5 : 0 });
    if (P) box(sdd, 1.6, 0.4, 0.1, '#1e232b', 2.2, 6.4, 0.14, { cast: false }); else box(sdd, 1.2, 2.4, 0.1, '#cfe8ff', 2.2, 6.6, 0.14, { cast: false });
    sign(sd, P ? 'SOLITARY' : 'DETENTION', 5.6, 1.2, { bg: P ? '#3a3f48' : '#3f6fd0', fg: '#ffffff', pos: v3(0, 11.2, 0.3) });
    // cameras: one high on the front wall over x -40 (looking down the hall)
    const cam = model('security_cam', { parent: g }); cam.position.set(-40, 11.6, P ? -d / 2 + 0.5 : -3.2); cam.scale.setScalar(1.7); cam.rotation.y = 0;
    const cam2 = model('security_cam', { parent: g }); cam2.position.set(20, P ? 11.6 : 12.0, P ? -d / 2 + 0.5 : -3.2); cam2.scale.setScalar(1.7);
    return { lockerDoor: door, hl, exitL: dL, exitR: dR, exit: ex, sideDoor: sdd, cam, cam2, L, d, h };
  },
  // S: a classroom, 4 x 3 desks facing -z, the blackboard; P: a steel dayroom, 3 tables with bolted stools
  class(g, P) {
    const w = 34, d = 30, h = 13;
    room(g, w, d, h, P ? prisonWall : schoolWall, P ? T.concrete([4, 4], 135) : T.wood([4, 4], '#c08a52'));
    const seats = [];
    if (!P) {
      const bb = new THREE.Group(); bb.position.set(0, 6.8, -d / 2 + 0.15); g.add(bb); box(bb, 18, 6.4, 0.2, '#2d5a43', 0, 0, 0, { cast: false }); box(bb, 18.6, 0.4, 0.6, '#b98a55', 0, -3.3, 0.2, { cast: false });
      plane(bb, 17, 5.8, tex(512, 180, (c, W, H) => { c.fillStyle = '#2d5a43'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4; c.font = '700 44px ITTInter'; c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillText('2 + 2 = 4', 40, 70); c.fillText('RULES: RAISE HAND', 40, 140); }), 0, 0, 0.12, { e: 0.1 });
      pf('teacher-s-desk-381eeb', { parent: g, pos: v3(9, 0, -d / 2 + 5), s: 1.5 });
      for (let i = 0; i < 3; i++) windowTo(g, 6, 6, 'day', -w / 2 + 0.05, 7, -8 + i * 9, Math.PI / 2);
      for (let i = 0; i < 4; i++) poster(g, i + 2, w / 2 - 0.05, 7.5, -9 + i * 6, -Math.PI / 2);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -9 + c * 6, z = -4 + r * 6.4;
        pf('pupil-table-1eebd1', { parent: g, pos: v3(x, 0, z), s: 1.45 }); pf('stacking-pupil-chair-738aac', { parent: g, pos: v3(x, 0, z - 2.1), s: 1.45 }); seats.push(v3(x, 1.45 * 0.45 * M, z - 2.1)); }
    } else {
      for (let i = 0; i < 3; i++) windowTo(g, 3.4, 2.4, 'day', -w / 2 + 0.05, 9.5, -8 + i * 9, Math.PI / 2, true);
      rules(g, 0, 7.5, -d / 2 + 0.05); sign(g, 'DAYROOM', 7, 1.4, { bg: '#3a3f48', fg: '#ff8a2a', pos: v3(-9, 10.5, -d / 2 + 0.2) });
      const st = mat('#8f969e', { m: 0.6, r: 0.35 });
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -9 + c * 6, z = -4 + r * 6.4;
        box(g, 4.2, 0.3, 2.6, st, x, 3.6, z); cyl(g, 0.3, 0.5, 3.6, st, x, 1.8, z);
        cyl(g, 0.8, 0.8, 0.3, st, x, 1.5, z - 2.1); cyl(g, 0.15, 0.25, 1.5, st, x, 0.75, z - 2.1); seats.push(v3(x, 1.65, z - 2.1)); }
      box(g, 6, 8, 3, '#59606a', 12, 4, -d / 2 + 2, { m: 0.4 }); box(g, 5, 2, 0.2, '#86c0e8', 12, 6.5, -d / 2 + 3.55, { cast: false });
    }
    clock(g, -6, 10.8, -d / 2 + 0.2, 0, P);
    return { seats, w, d, h };
  },
  // the lunchroom: long tables; the wall clock (its hands run); the serving counter
  lunch(g, P) {
    const w = 40, d = 32, h = 14;
    room(g, w, d, h, P ? prisonWall : (W, H) => tex(512, 512, (x, A, B) => { x.fillStyle = '#ffe9c2'; x.fillRect(0, 0, A, B); x.fillStyle = '#7bd36a'; x.fillRect(0, B * 0.6, A, B * 0.4); x.fillStyle = '#ffffff'; x.fillRect(0, B * 0.58, A, B * 0.03); }, [W / 14, 1]), P ? T.concrete([4, 4], 138) : T.checker([8, 6], '#f6efe0', '#e98b5a'));
    const clk = model('clock', { parent: g, radius: 3.4, glow: false }); clk.g.position.set(0, 10, -d / 2 + 0.35); clk.setTime(0);
    const mh = new THREE.Group(), hh = new THREE.Group();
    const cnt = new THREE.Group(); cnt.position.set(0, 0, -d / 2 + 3); g.add(cnt);
    box(cnt, 22, 3.8, 2.6, P ? '#7d858f' : '#d9e1ea', 0, 1.9, 0, { m: 0.5, r: 0.35 }); box(cnt, 22, 0.25, 3, P ? '#9aa1aa' : '#c0c8d2', 0, 3.9, 0, { m: 0.6 });
    for (let i = 0; i < 6; i++) box(cnt, 2.6, 0.5, 1.6, P ? '#6c737c' : '#b8c1cc', -8.5 + i * 3.4, 4.2, 0, { m: 0.7 });
    sign(g, P ? 'CHOW HALL' : 'CAFETERIA', 9, 1.6, { bg: P ? '#3a3f48' : '#ff7a59', fg: P ? '#ff8a2a' : '#ffffff', pos: v3(-12, 11, -d / 2 + 0.2) });
    if (!P) sign(g, "TODAY'S MENU:\n???", 6, 3, { bg: '#2d5a43', fg: '#ffffff', pos: v3(12, 9.5, -d / 2 + 0.2), size: 0.55 });
    const seats = [];
    for (let r = 0; r < 3; r++) { const z = -2 + r * 8.5;
      box(g, 26, 0.35, 3.4, P ? '#8f969e' : '#f2f2ec', 0, 3.6, z, { m: P ? 0.5 : 0 }); for (const sx of [-11, 0, 11]) box(g, 0.5, 3.6, 0.5, '#3b4048', sx, 1.8, z);
      for (const sz of [-1, 1]) { box(g, 26, 0.3, 1.2, P ? '#7d858f' : '#3f6fd0', 0, 1.9, z + sz * 2.6, { m: P ? 0.5 : 0 }); for (let i = 0; i < 5; i++) seats.push(v3(-10 + i * 5, 2.05, z + sz * 2.6)); } }
    for (let i = 0; i < (P ? 0 : 3); i++) windowTo(g, 6, 6, 'day', w / 2 - 0.05, 7, -8 + i * 9, -Math.PI / 2);
    return { seats, mh, hh, clock: clk, d };
  },
  // the yard: S a playground (hoop, slide, court lines, the school behind, trees); P the prison yard (fences, the tower, a hoop)
  yard(g, P) {
    plane(g, 300, 200, P ? T.concrete([20, 14], 150) : T.asphalt([20, 14]), 0, 0, 0, { rx: -Math.PI / 2 });
    const lines = new THREE.Group(); g.add(lines); const lc = P ? '#e7c233' : '#ffffff';
    box(lines, 0.35, 0.03, 60, lc, 0, 0.03, -10, { cast: false }); const ring = new THREE.Mesh(new THREE.RingGeometry(6, 6.4, 48), mat(lc)); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.04, -10); g.add(ring);
    pf('yard-basketball-post-b71ee3', { parent: g, pos: v3(-14, 0, -36), s: 1.4 }); pf('yard-basketball-post-b71ee3', { parent: g, pos: v3(14, 0, -36), s: 1.4 });
    if (!P) {
      pf('playground-slide-8b764c', { parent: g, pos: v3(22, 0, -18), ry: -0.6, s: 1.6 });
      const b = new THREE.Group(); b.position.set(0, 0, -58); g.add(b); box(b, 140, 22, 10, new THREE.MeshStandardMaterial({ map: T.brick([14, 2.6]), roughness: 0.85 }), 0, 11, 0, { cast: false });
      for (let i = -6; i <= 6; i++) windowTo(b, 5, 5, 'day', i * 10, 12, 5.05);
      for (let i = 0; i < 10; i++) pf('broadleaf-oak-997c22', { parent: g, pos: v3(-70 + i * 15 + R1(i) * 5, 0, -45 - R1(i + 1) * 4), s: 1.2 + R1(i + 3) * 0.4 });
      const green = mat('#2f7d4a', { r: 0.45, m: 0.3 }); for (let x = -40; x <= 40; x += 1.2) cyl(g, 0.08, 0.08, 6, green, x, 3, 14, { seg: 6 }); box(g, 80, 0.25, 0.25, green, 0, 5.9, 14);
    } else {
      for (let i = -20; i < 20; i++) pf('perimeter-security-fence-run-f4e838', { parent: g, pos: v3(i * 5 + 2.5, 0, -44), s: 1.25, cast: false });
      for (let i = -12; i < 12; i++) pf('perimeter-security-fence-run-f4e838', { parent: g, pos: v3(i * 5 + 2.5, 0, 14), s: 1.25, cast: false });
      const tw = tower(g); tw.position.set(-34, 0, -54); const tw2 = tower(g); tw2.position.set(40, 0, -56);
      plane(g, 300, 26, T.block([30, 2.6], 160), 0, 13, -70, {});
      const bar = new THREE.Group(); bar.position.set(22, 0, -20); g.add(bar); const st = mat('#6f7680', { m: 0.7, r: 0.4 }); cyl(bar, 0.2, 0.2, 9, st, -3, 4.5, 0); cyl(bar, 0.2, 0.2, 9, st, 3, 4.5, 0); cyl(bar, 0.14, 0.14, 6.2, st, 0, 8.8, 0, { rz: Math.PI / 2 });
      for (let i = 0; i < 3; i++) { const l = floodlight(g); l.position.set(-40 + i * 40, 0, -46); }
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), mat(P ? '#c86a2a' : '#e8703a', { r: 0.6 })); ball.castShadow = true; g.add(ball);
    return { ball };
  },
  // the monitor room: a wall of screens (the hall feed), the desk, the chair
  monitor(g, P) {
    const w = 22, d = 18, h = 13;
    room(g, w, d, h, P ? prisonWall : schoolWall, P ? T.concrete([3, 3], 120) : T.checker([4, 4], '#d9cdb5', '#b9a580'));
    const wall = new THREE.Group(); wall.position.set(0, 7.2, -d / 2 + 0.6); g.add(wall);
    const feeds = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = (c - 1) * 4.3, y = (r - 1) * 3.1; box(wall, 4, 2.9, 0.6, '#20242b', x, y, 0, { cast: false });
      const t = tex(256, 180, (q, W, H) => { q.fillStyle = P ? '#5d6a74' : '#c9b48a'; q.fillRect(0, 0, W, H); q.fillStyle = P ? '#3e4850' : '#e9dcc0'; q.fillRect(0, H * 0.55, W, H * 0.45);
        q.fillStyle = P ? '#454f58' : '#3f6fd0'; for (let i = 0; i < 8; i++) q.fillRect(i * 34 + 4, H * 0.2, 26, H * 0.4);
        q.fillStyle = P ? '#f07a2a' : '#3d5fbf'; const n = (r * 3 + c) % 3 + 1; for (let i = 0; i < n; i++) { q.fillRect(60 + i * 50 + c * 8, H * 0.45, 14, 40); q.beginPath(); q.arc(67 + i * 50 + c * 8, H * 0.4, 10, 0, 7); q.fillStyle = '#f1c7a1'; q.fill(); q.fillStyle = P ? '#f07a2a' : '#3d5fbf'; }
        q.fillStyle = '#ff3a2a'; q.beginPath(); q.arc(W - 18, 16, 7, 0, 7); q.fill(); q.fillStyle = '#ffffff'; q.font = '700 18px ITTInter'; q.fillText('CAM ' + (r * 3 + c + 1), 10, 22);
        for (let y = 0; y < H; y += 4) { q.fillStyle = 'rgba(0,0,0,0.12)'; q.fillRect(0, y, W, 1); } });
      feeds.push(plane(wall, 3.6, 2.5, t, x, y, 0.31, { e: 1.1 })); }
    pf('faculty-office-desk-a6575a', { parent: g, pos: v3(0, 0, -d / 2 + 3.4), s: 1.5, tint: (n, c) => (P ? '#6a717b' : null) });
    pf('office-chair-7c9874', { parent: g, pos: v3(0, 0, -d / 2 + 6.8), ry: Math.PI, s: 1.6 });
    pf('desk-monitor-32cfce', { parent: g, pos: v3(-2.2, 1.21 * 1.5 * M, -d / 2 + 2.8), s: 1.4 });
    if (!P) { poster(g, 3, -9, 7, -d / 2 + 0.05); const pl = new THREE.Group(); pl.position.set(9, 0, -d / 2 + 2); g.add(pl); cyl(pl, 0.8, 0.6, 1.6, '#c86a3a', 0, 0.8, 0); const lf = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), mat('#4fa34a')); lf.position.y = 2.6; pl.add(lf); }
    else rules(g, -9, 7, -d / 2 + 0.05);
    return { feeds, seat: v3(0, 1.6 * 0.47 * M, -d / 2 + 6.8) };
  },
  // a small room: S detention (a desk, a chair, the window) / P solitary (a steel bench, the door with its slot); the calendar above
  room(g, P) {
    const w = 16, d = 14, h = 15;
    room(g, w, d, h, P ? prisonWall : schoolWall, P ? T.concrete([3, 3], 125) : T.wood([3, 3], '#b9814a'));
    const cal = calendar(P ? '#5b626c' : '#d8382e'); cal.position.set(0, 10.6, -d / 2 + 0.4); g.add(cal);
    let seat, door = null;
    if (!P) {
      pf('pupil-table-1eebd1', { parent: g, pos: v3(-1.6, 0, 1.0), s: 1.45 }); pf('stacking-pupil-chair-738aac', { parent: g, pos: v3(-1.6, 0, -1.1), s: 1.45 });
      seat = v3(-1.6, 1.45 * 0.45 * M, -1.1);
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat('#d9312b', { r: 0.4 })); apple.position.set(-3.2, 1.45 * 0.64 * M + 0.4, 1.2); g.add(apple);
      box(g, 1.4, 0.5, 1, '#3c7be0', 0.2, 1.45 * 0.64 * M + 0.25, 1.3); box(g, 1.3, 0.4, 0.95, '#f2c230', 0.2, 1.45 * 0.64 * M + 0.7, 1.3);
      pf('school-door-set-2523aa', { parent: g, pos: v3(w / 2 - 0.3, 0, -1), ry: -Math.PI / 2, s: 1.4 });
      windowTo(g, 4, 4, 'day', -w / 2 + 0.05, 7.4, -2, Math.PI / 2);
      const bell = alarmBell(); bell.scale.setScalar(0.55); bell.position.set(-w / 2 + 0.3, 12.4, 3.5); bell.rotation.y = Math.PI / 2; g.add(bell);
    } else {
      const st = mat('#8f969e', { m: 0.6, r: 0.4 }); box(g, 7, 0.4, 2.6, st, -2, 2.6, -d / 2 + 1.5); for (const sx of [-1, 1]) box(g, 0.3, 2.6, 2.4, st, -2 + sx * 3.2, 1.3, -d / 2 + 1.5);
      seat = v3(-2, 2.8, -d / 2 + 1.5);
      // the door (right wall), opens at "three years": a bright corridor behind it
      const fr = new THREE.Group(); fr.position.set(w / 2 - 0.1, 0, -1); fr.rotation.y = -Math.PI / 2; g.add(fr);
      plane(fr, 5, 9.4, tex(64, 64, (c) => { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, 64, 64); }), 0, 4.7, -0.3, { e: 1.8 });
      door = new THREE.Group(); door.position.set(-2.5, 0, 0.05); fr.add(door); box(door, 5, 9.4, 0.3, '#5b626c', 2.5, 4.7, 0, { m: 0.5, r: 0.45 }); box(door, 1.6, 0.35, 0.1, '#1e232b', 2.5, 6.6, 0.18, { cast: false });
      box(fr, 0.4, 9.8, 0.6, '#3e444c', -2.7, 4.9, 0); box(fr, 0.4, 9.8, 0.6, '#3e444c', 2.7, 4.9, 0); box(fr, 5.8, 0.4, 0.6, '#3e444c', 0, 9.6, 0);
      pf('toilet-2edbd9', { parent: g, pos: v3(-w / 2 + 1.6, 0, 2), ry: Math.PI / 2, s: 1.3, tint: () => '#c8ccd2' });
      const bell = alarmBell(); bell.scale.setScalar(0.55); bell.position.set(-w / 2 + 0.3, 12.4, 3.5); bell.rotation.y = Math.PI / 2; g.add(bell);
    }
    return { cal, seat, door, w, d, h };
  },
};

function prisonBusTint(n, c) { const hx = c.getHexString(); const r = c.r, g = c.g, b = c.b;
  if (r > 0.6 && g > 0.6 && b > 0.6) return '#e9edf2'; if (r > g * 1.3 && r > b * 1.3) return '#3c5d93'; if (r + g + b > 1.3) return '#c9cfd8'; void hx; return null; }
// a concrete guard tower
export function tower(parent) {
  const g = new THREE.Group(); parent.add(g); const c = mat('#a9aeb5', { r: 0.9 });
  box(g, 4, 26, 4, c, 0, 13, 0); box(g, 8, 6, 8, '#9aa0a8', 0, 29, 0); box(g, 7.6, 2.4, 0.2, '#1e2a36', 0, 30, 4.05, { cast: false, e: '#3a5f7a', ei: 0.3 });
  box(g, 9, 0.6, 9, '#6f757d', 0, 32.3, 0); const l = box(g, 1.2, 0.8, 1.2, '#fff6d8', 3.5, 31.6, 3.5, { e: '#fff1c8', ei: 1.5, cast: false }); void l; return g;
}
export function floodlight(parent) {
  const g = new THREE.Group(); parent.add(g); cyl(g, 0.25, 0.35, 14, '#6f757d', 0, 7, 0, { m: 0.6 }); box(g, 2.4, 1.2, 0.8, '#3a3f48', 0, 14.2, 0.3); box(g, 2.1, 0.9, 0.1, '#fffbe6', 0, 14.2, 0.75, { e: '#fff6d8', ei: 1.4, cast: false }); return g;
}
