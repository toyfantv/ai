// ep861 props (remake of Liam3d "How You Never Take Another Math Test"): the dirt room under the desk and its furniture.
// Everything in metres inside wrap() (toaster769's S = 3.4 units a metre), opaque materials only (no see-through meshes).
import * as THREE from 'three';
import { v3 } from './core.js';
import { S, M, hash, canvasTex, wrap } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });

// ---------------------------------------------------------------- soil
// a packed-earth texture: warm brown base, darker clods, pale pebbles, root threads
export function soilTex(seed = 1, w = 512) {
  return canvasTex(w, w, (c) => {
    c.fillStyle = '#7a5232'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 1400; i++) { const x = hash(i + seed) * w, y = hash(i * 1.7 + seed) * w, r = 2 + 18 * hash(i * 2.3 + seed) ** 2;
      c.fillStyle = `rgba(${hash(i + 3) > 0.5 ? '58,36,20' : '150,108,70'},${0.12 + 0.25 * hash(i + 9)})`; c.beginPath(); c.ellipse(x, y, r, r * (0.5 + hash(i + 5) * 0.5), hash(i + 7) * 3, 0, 6.3); c.fill(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${200 + 40 * hash(i)},${180 + 30 * hash(i + 1)},${150},0.55)`; c.fillRect(hash(i * 5 + seed) * w, hash(i * 7 + seed) * w, 2 + 4 * hash(i), 2 + 3 * hash(i + 2)); }
    c.strokeStyle = 'rgba(60,38,22,0.5)'; c.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { let x = hash(i * 11 + seed) * w, y = hash(i * 13 + seed) * w; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (hash(i * 17 + k) - 0.5) * 40; y += 10 + hash(i * 19 + k) * 20; c.lineTo(x, y); } c.stroke(); }
  });
}
const _soil = {};
export function soilMat(seed = 1, rep = 1) {
  const k = seed + ':' + rep; if (_soil[k]) return _soil[k];
  const t = soilTex(seed); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  return (_soil[k] = std('#ffffff', { map: t, roughness: 0.95 }));
}
// a lumpy earth wall: w x h metres, facing +z, subdivided and pushed in / out by smooth noise (amp metres)
export function dirtWall(w, h, { seed = 1, amp = 0.06, rep = 1.4, seg = 28 } = {}) {
  const g = new THREE.PlaneGeometry(w * S, h * S, seg, Math.max(4, Math.round(seg * h / w)));
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / S, y = p.getY(i) / S;
    const edge = Math.min(1, (w / 2 - Math.abs(x)) / 0.15, (h / 2 - Math.abs(y)) / 0.15);
    const n = Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 + seed * 2) * 0.5 + Math.sin(x * 7.3 + y * 5.1 + seed) * 0.3 + (hash(i + seed * 97) - 0.5) * 0.35;
    p.setZ(i, n * amp * S * Math.max(0, edge));
    uv.setXY(i, (x + w / 2) / 2.2 * rep, (y + h / 2) / 2.2 * rep);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, soilMat(seed % 3)); m.receiveShadow = true; m.castShadow = true; return m;
}
// a rough timber beam (x long)
export function beam(len, w = 0.16, h = 0.18) {
  return wrap((m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), std('#6b4428', { map: woodTex(), roughness: 0.8 })); m.add(b); });
}
let _wood;
export function woodTex() {
  if (_wood) return _wood;
  _wood = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#8a5a34'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${hash(i) > 0.5 ? '60,36,18' : '170,120,80'},0.35)`; c.lineWidth = 1 + 2 * hash(i + 1); c.beginPath(); const y = hash(i + 2) * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (hash(i + 3) - 0.5) * 10, w * 0.6, y + (hash(i + 4) - 0.5) * 10, w, y); c.stroke(); } });
  _wood.wrapS = _wood.wrapT = THREE.RepeatWrapping; return _wood;
}

// ---------------------------------------------------------------- the classroom floor: grey / white checker in 0.3 m squares,
// UVs from world x / z so every piece lines up; a rect (x0..x1, z0..z1) at y = 0
let _chk;
function checkerTex() {
  if (_chk) return _chk;
  _chk = canvasTex(512, 512, (c, w) => { const n = 2, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#d9dcda' : '#f4f3ee'; c.fillRect(i * s, j * s, s, s); }
    c.strokeStyle = 'rgba(120,125,125,0.35)'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, w); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < 900; i++) c.fillRect(hash(i) * w, hash(i + 5) * w, 2, 2); });
  _chk.wrapS = _chk.wrapT = THREE.RepeatWrapping; return _chk;
}
export const floorMat = () => std('#ffffff', { map: checkerTex(), roughness: 0.32, metalness: 0.0 });
export function floorRect(x0, x1, z0, z1, mat) {
  const g = new THREE.PlaneGeometry((x1 - x0) * S, (z1 - z0) * S); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / S + (x0 + x1) / 2) / 0.6, -(p.getZ(i) / S + (z0 + z1) / 2) / 0.6);
  const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2 * S, 0, (z0 + z1) / 2 * S); m.receiveShadow = true; return m;
}
// the lid: the hole's own 0.6 m floor tile with a thin edge (it is slammed back over the hole)
export function lid(mat) {
  return wrap((m) => { const top = floorRect(-0.3, 0.3, -0.3, 0.3, mat); top.position.set(0, 0, 0); top.scale.setScalar(1 / S); top.position.y = 0.0005; m.add(top);
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.6), std('#c9ccca', { roughness: 0.5 })); e.position.y = -0.0155; m.add(e); });
}

// ---------------------------------------------------------------- the dirt room's furniture
// a big blue bean pouf (0.95 m across, 0.42 tall); squash(k) flattens it under a sitter
export function beanbag(color = '#2457d6') {
  const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI, r = 0.47 * Math.sin(a) ** 0.55, y = 0.21 - 0.21 * Math.cos(a); pts.push(new THREE.Vector2(Math.max(0.001, r * (1 + 0.04 * Math.sin(a * 3))), y)); }
  pts.reverse();
  const g = wrap((m, g) => { const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.35 });
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat); m.add(body); g.userData.body = body;
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 8, 64), std('#1a3c9a', { roughness: 0.5 })); seam.rotation.x = Math.PI / 2; seam.position.y = 0.21; m.add(seam); g.userData.seam = seam; });
  g.squash = (k, wob = 0) => { const b = g.userData.body, s = g.userData.seam; b.scale.set(1 + 0.1 * k + wob * 0.05, 1 - 0.32 * k - wob * 0.15, 1 + 0.1 * k + wob * 0.05); s.position.y = 0.21 * b.scale.y; s.scale.setScalar(b.scale.x); };
  g.topY = () => 0.42 * g.userData.body.scale.y;
  return g;
}
// the round braided rug: concentric red / yellow / brown rings (radius metres)
export function rug(r = 0.95) {
  const t = canvasTex(512, 512, (c, w) => { const cols = ['#c8261e', '#f2b51c', '#7a2a1a', '#e24a1c', '#f5d14a', '#9c2c22']; for (let i = 0; i < 18; i++) { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.arc(w / 2, w / 2, w / 2 * (1 - i / 18), 0, 6.3); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2; for (let i = 0; i < 36; i++) { c.beginPath(); c.arc(w / 2, w / 2, w / 2 * (1 - i / 36), 0, 6.3); c.stroke(); } });
  return wrap((m) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.015, 64), [std('#7a2a1a'), std('#ffffff', { map: t, roughness: 0.95 }), std('#7a2a1a')]); d.position.y = 0.0075; m.add(d); });
}
// a column of textbooks (n books, ~0.045 m each); show(k) shows the bottom k; the colours of the reference
const BOOKC = ['#d62828', '#1d4fd6', '#21a04a', '#f2c418', '#8a2bd6', '#f07a18', '#1aa3c8', '#e0408a'];
const _bookGeo = new THREE.BoxGeometry(1, 1, 1);
export function bookStack(n, seed = 1) {
  const covers = BOOKC.map((c) => std(c, { roughness: 0.55 })), pages = std('#f3ead6', { roughness: 0.9 });
  const g = wrap((m, g) => { const bs = []; let y = 0;
    for (let i = 0; i < n; i++) { const th = 0.038 + 0.012 * hash(i + seed * 31), w = 0.3 + 0.07 * hash(i * 3 + seed), d = 0.22 + 0.05 * hash(i * 5 + seed);
      const b = new THREE.Group(); const cv = new THREE.Mesh(_bookGeo, covers[Math.floor(hash(i * 7 + seed) * covers.length)]); cv.scale.set(w, th, d); b.add(cv);
      const pg = new THREE.Mesh(_bookGeo, pages); pg.scale.set(w * 0.96, th * 0.8, d * 1.01); pg.position.x = 0.004; b.add(pg);
      b.position.set((hash(i * 11 + seed) - 0.5) * 0.03, y + th / 2, (hash(i * 13 + seed) - 0.5) * 0.03); b.rotation.y = (hash(i * 17 + seed) - 0.5) * 0.35; y += th; m.add(b); bs.push(b); }
    g.userData.books = bs; g.userData.h = y; });
  g.show = (k) => { g.userData.books.forEach((b, i) => { b.visible = i < k; }); };
  g.heightAt = (k) => { const bs = g.userData.books; const i = Math.max(0, Math.min(bs.length, Math.floor(k))) - 1; return i < 0 ? 0 : bs[i].position.y + bs[i].children[0].scale.y / 2; };
  return g;
}
// a hanging string of warm bulbs from a to b (metres, in the set's frame): a sagging wire + bulbs (glowing, opaque)
export function stringLights(a, b, n = 12, sag = 0.18) {
  const g = new THREE.Group(); const pts = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(M(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - sag * 4 * u * (1 - u), a.z + (b.z - a.z) * u)); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.004 * S, 5, false), std('#2a2420', { roughness: 0.6 })); g.add(wire);
  const bm = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffc46a', emissiveIntensity: 2.2, roughness: 0.4 });
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const p = M(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - sag * 4 * u * (1 - u), a.z + (b.z - a.z) * u);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022 * S, 12, 10), bm); bulb.scale.y = 1.3; bulb.position.copy(p).add(v3(0, -0.035 * S, 0)); g.add(bulb); }
  g.userData.bulbMat = bm; return g;
}
// a plain wooden ruler (30 cm), markings on top
export function ruler() {
  const t = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#e8c27a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a1a'; for (let i = 0; i <= 60; i++) { const x = 8 + i * (w - 16) / 60; c.fillRect(x, 0, 2, i % 10 === 0 ? 26 : i % 2 ? 9 : 15); } c.font = 'bold 14px Arial'; for (let i = 0; i <= 6; i++) c.fillText(String(i * 5), 4 + i * (w - 16) / 6, 44); });
  return wrap((m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.004, 0.032), [std('#d9b06a'), std('#d9b06a'), std('#ffffff', { map: t, roughness: 0.6 }), std('#d9b06a'), std('#d9b06a'), std('#d9b06a')]); m.add(b); });
}
// her cardigan: a cream cable-knit tube with two sleeves, sized for the skeleton's ribcage (pivot at the collar)
let _knit;
export function knitTex() {
  if (_knit) return _knit;
  _knit = canvasTex(256, 256, (c, w) => { c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, w, w); for (let x = 0; x < w; x += 32) { for (let y = 0; y < w; y += 16) { c.strokeStyle = 'rgba(150,130,100,0.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 6, y); c.quadraticCurveTo(x + 16, y + 8, x + 6, y + 16); c.moveTo(x + 26, y); c.quadraticCurveTo(x + 16, y + 8, x + 26, y + 16); c.stroke(); } c.fillStyle = 'rgba(120,100,70,0.35)'; c.fillRect(x, 0, 2, w); } });
  _knit.wrapS = _knit.wrapT = THREE.RepeatWrapping; _knit.repeat.set(2, 2); return _knit;
}
export function cardigan(chestR = 0.17, len = 0.5) {
  const mat = std('#ffffff', { map: knitTex(), roughness: 0.98 });
  return wrap((m) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(chestR, chestR * 1.08, len, 24, 1, false), mat); body.position.y = -len / 2; body.scale.z = 0.72; m.add(body);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(chestR, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat); sh.scale.set(1.05, 0.35, 0.75); m.add(sh);
    for (const s of [-1, 1]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.44, 12), mat); sl.position.set(s * (chestR + 0.05), -0.2, 0); sl.rotation.z = s * 0.12; m.add(sl); }
    const rib = new THREE.Mesh(new THREE.TorusGeometry(chestR * 1.06, 0.015, 8, 32), std('#d8c8a6')); rib.rotation.x = Math.PI / 2; rib.scale.y = 0.72; rib.position.y = -len; m.add(rib);
  });
}
// the same cardigan folded over a chair back (a draped box)
export function cardiganDraped() { const mat = std('#ffffff', { map: knitTex(), roughness: 0.98 }); return wrap((m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.06), mat); b.position.y = -0.1; m.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.07), mat); s.position.set(0.12, -0.2, 0.05); m.add(s); }); }
// a mug, a whiteboard marker
export function mug(color = '#d83a2a') { return wrap((m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 20), std(color, { roughness: 0.4 })); c.position.y = 0.05; m.add(c); const h = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16, Math.PI), std(color, { roughness: 0.4 })); h.position.set(0.045, 0.05, 0); h.rotation.z = -Math.PI / 2; m.add(h); }); }
export function marker() { return wrap((m) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.13, 12), std('#f4f4f4', { roughness: 0.4 })); b.rotation.z = Math.PI / 2; m.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.04, 12), std('#1a3cd0', { roughness: 0.4 })); c.rotation.z = Math.PI / 2; c.position.x = -0.07; m.add(c); }); }
// a whiteboard's maths: drawn on a canvas, w x h metres; write(k) reveals the first k of its lines (for the writing beat)
export function boardMath(w = 2.2, h = 0.9) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const c = cv.getContext('2d');
  const lines = ['3x + 7 = 22', 'x = (22 - 7) / 3', 'x = 5', 'y = 2x² - 4x + 1', 'Find f(3) if f(x) = x² + 2', 'TEST TODAY'];
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 }));
  let lastK = -1;
  m.write = (k) => { const kk = Math.round(k * 20) / 20; if (kk === lastK) return; lastK = kk; c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, cv.width, cv.height);
    c.font = '600 52px "Comic Sans MS", Arial'; c.lineWidth = 3;
    const all = lines.length; for (let i = 0; i < all; i++) { const vis = Math.max(0, Math.min(1, kk - i)); if (vis <= 0) break; const s = lines[i]; const n = Math.round(s.length * vis);
      c.fillStyle = i === all - 1 ? '#c8202a' : i % 2 ? '#1a3cd0' : '#20242a'; c.fillText(s.slice(0, n), 40 + (i % 2) * 520 * (i > 2 ? 1 : 0), 70 + (i > 2 ? (i - 3) : i) * 72 + (i > 2 ? 0 : 0) + (i > 2 ? 0 : 0)); }
    t.needsUpdate = true; };
  m.write(4); return m;
}
// a squat steel bin (the reference's trash can)
export function bin() { return wrap((m) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.42, 24, 1, true), std('#8a9096', { metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); b.position.y = 0.21; m.add(b); const f = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), std('#5a6066')); f.rotation.x = -Math.PI / 2; f.position.y = 0.01; m.add(f); }); }
// the cave-in: a heap of loose earth (radius r, height h) that grows with k
export function heap(r = 0.6, h = 0.45, seed = 3) {
  const g = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.18 * Math.sin(x * 9 + seed) * Math.cos(z * 7 + seed) + 0.1 * (hash(i + seed) - 0.5); p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, soilMat(2, 0.6)); mesh.castShadow = true; mesh.receiveShadow = true;
  const o = new THREE.Group(); o.add(mesh); o.set = (k) => { mesh.visible = k > 0.001; mesh.scale.set(r * S * (0.4 + 0.6 * k), h * S * k, r * S * (0.4 + 0.6 * k)); }; o.set(1);
  return o;
}
