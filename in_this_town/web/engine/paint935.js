// ep935 (remake of From The Ground Up's "How a Painting Becomes a Secret Door", YouTube XAdS09m5Rjk): the set kit.
// A two-storey house cut open along z = 0 (interior z -18..0). The painting hangs on the wall x = 0 (living room side, x < 0);
// behind it the cupboard under the stairs (x 0.8.., z -8..0). Units: studs, S = 3.4 a metre.
import * as THREE from 'three';
import { v3, rng, lerp } from './core.js';
import { canvasTex } from './props.js';
import { cutMat } from './igloo915.js';
import { plankTex, soilTex } from './tree927.js';

export const S = 3.4;
export const PF935 = ['lounge-sofa-c34b3e', 'floor-lamp-f0ba3f', 'lounge-drum-table-13d029', 'table-lamp-e25998', 'alcove-bookcase-83894d', 'floor-houseplant-8fad17', 'coat-peg-rail-5e07ae', 'upright-piano-c0b0ef', 'potted-shrub-43bd21', 'bed-6e10e8', 'velvet-tub-chair-b0b5f8', 'armchair-980c7c', 'wooden-crate-e46521', 'suitcase-6c392f', 'woven-storage-basket-983d80', 'wooden-fence-section-d72055', 'oak-tree-50ee7c', 'flower-bed-708e73', 'grass-tuft-62e90c'];
export const HX = { x0: -22, x1: 27, d: -18, c1: 10.6, f2: 11.4, c2: 21.2 };
export const PC = v3(-0.02, 5.6, -4.2), PW = 4.6, PH = 5.6;                  // the painting: centre, size
export const HOLE = { z0: -5.95, z1: -2.45, y0: 3.4, y1: 7.8 };
export const DOOR = { x0: -14, x1: -10.2, h: 7.8 }, CD = { x0: 4.7, x1: 7.6, h: 6.2 };
export const soffY = (x) => 10.4 - (x - 0.8) * (10.4 / 20.7);
export const EYE = { x: 0.5, y: 0.42, rx: 0.36, ry: 0.27 };
export const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
const V2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const shape = (poly, holes = []) => { const s = new THREE.Shape(V2(poly)); holes.forEach((h) => s.holes.push(new THREE.Path(V2(h)))); return s; };
const uvS = (g, k) => { const u = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, P.getX(i) / k, P.getY(i) / k); return g; };
const rep = (t, x = 1, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
const shadow = (m) => { m.castShadow = m.receiveShadow = true; return m; };
export const box = (w, h, d, m, x, y, z, par) => { const b = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); if (par) par.add(b); return b; };

// ---- textures
function damask(bg, fg, hi) {
  return rep(canvasTex(256, 384, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const leaf = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); for (const [c, o] of [[hi, 2], [fg, 0]]) { g.fillStyle = c; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(o, -70); g.bezierCurveTo(k * 45, -50, k * 50, 0, o, 40); g.bezierCurveTo(k * 14, 0, k * 10, -30, o, -70); g.fill(); g.beginPath(); g.moveTo(o, 30); g.bezierCurveTo(k * 60, 10, k * 70, 60, k * 30, 72); g.bezierCurveTo(k * 48, 50, k * 20, 40, o, 66); g.fill(); } g.beginPath(); g.arc(o, -8, 8, 0, 7); g.fill(); } g.restore(); };
    for (const [x, y] of [[0, 96], [256, 96], [128, 288]]) leaf(x, y, 1.05);
  }));
}
function stripes(a, b, dot) { return rep(canvasTex(256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let i = 0; i < 2; i++) g.fillRect(i * 128, 0, 60, 256); g.fillStyle = dot; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(i * 128 + 94, j * 128 + 64, 9, 0, 7); g.fill(); } })); }
function plasterTex() { return rep(canvasTex(512, 512, (g, W) => { g.fillStyle = '#ead9bd'; g.fillRect(0, 0, W, W); const R = rng(4); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '255,248,230' : '160,130,95'},${0.06 + R() * 0.12})`; g.lineWidth = 3 + R() * 18; g.beginPath(); g.arc(R() * W, R() * W, 30 + R() * 80, R() * 6, R() * 6 + 1); g.stroke(); } })); }
export function duvetTex(bump) {
  const cs = ['#e0523f', '#f6c95a', '#3f86c6', '#fbeed6', '#f08a3c', '#5aa36a'];
  return rep(canvasTex(512, 512, (g, W) => { const n = 4, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * s, y = j * s;
    if (bump) { const r = g.createRadialGradient(x + s / 2, y + s / 2, 4, x + s / 2, y + s / 2, s * 0.68); r.addColorStop(0, '#fff'); r.addColorStop(0.6, '#b0b0b0'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(x, y, s, s); continue; }
    g.fillStyle = cs[(i * 2 + j * 3 + (i * j) % 2) % 6]; g.fillRect(x, y, s, s); const k = (i + j * 2) % 3; g.fillStyle = 'rgba(255,255,255,.55)';
    if (k === 0) for (let q = 0; q < 9; q++) { g.beginPath(); g.arc(x + 24 + (q % 3) * 40, y + 24 + Math.floor(q / 3) * 40, 8, 0, 7); g.fill(); } else if (k === 1) for (let q = 0; q < 4; q++) g.fillRect(x, y + q * 32 + 8, s, 9);
    g.strokeStyle = 'rgba(90,40,20,.55)'; g.lineWidth = 4; g.setLineDash([10, 7]); g.strokeRect(x + 5, y + 5, s - 10, s - 10); g.setLineDash([]); g.strokeStyle = 'rgba(60,25,15,.5)'; g.strokeRect(x, y, s, s); } }));
}
function rugTex() { return canvasTex(512, 384, (g, W, H) => { g.fillStyle = '#a8352c'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f0cd84'; g.lineWidth = 14; g.strokeRect(22, 22, W - 44, H - 44); g.lineWidth = 5; g.strokeRect(46, 46, W - 92, H - 92); for (let i = 0; i < 9; i++) for (const y of [34, H - 34]) { g.fillStyle = '#2f5f7c'; g.beginPath(); g.arc(50 + i * 51, y, 8, 0, 7); g.fill(); } g.translate(W / 2, H / 2); for (const [r, c] of [[120, '#2f5f7c'], [96, '#f0cd84'], [80, '#a8352c'], [48, '#f0cd84'], [34, '#2f5f7c']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = r * (i % 2 ? 0.86 : 1.1); g.lineTo(Math.cos(a) * q * 1.4, Math.sin(a) * q); } g.fill(); } }); }
function brickT() { return rep(canvasTex(256, 256, (g) => { g.fillStyle = '#d8c3a4'; g.fillRect(0, 0, 256, 256); const R = rng(6); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { g.fillStyle = ['#b5553a', '#a8482f', '#c26446', '#9c432e'][Math.floor(R() * 4)]; g.fillRect(i * 64 + (j % 2 ? 32 : 0) + 3, j * 32 + 3, 58, 26); } }), 1); }

// the portrait: the old man, oil on canvas. W x H = 3.8 x 4.8 units at 256 px a unit; eyes at EYE
const QW = 3.8, QH = 4.8;
function portraitTex() {
  const k = 256, t = canvasTex(Math.round(QW * k), Math.round(QH * k), (g, W, H) => {
    const R = rng(5); g.fillStyle = '#2a1c12'; g.fillRect(0, 0, W, H);
    { const r = g.createRadialGradient(W * 0.58, H * 0.34, 40, W / 2, H * 0.42, W * 0.85); r.addColorStop(0, '#b98a3c'); r.addColorStop(0.45, '#6d4a22'); r.addColorStop(1, '#1d120b'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
    for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '240,190,100' : '20,10,4'},${R() * 0.1})`; g.lineWidth = 6 + R() * 26; g.beginPath(); const x = R() * W, y = R() * H; g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 60 * R(), x + 120 * (R() - 0.2), y - 90 * R()); g.stroke(); }
    const cx = W / 2, Y = (u) => H / 2 - u * k, X = (u) => cx + u * k, ell = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), a * k, b * k, 0, 0, 7); g.fill(); };
    const path = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); };
    // the suit
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 60; path([[-1.9, -2.4], [-1.85, -1.5], [-1.3, -1.02], [-0.5, -0.85], [0.5, -0.85], [1.3, -1.02], [1.85, -1.5], [1.9, -2.4]], '#3b2a2a'); g.restore();
    path([[-0.75, -2.4], [-0.5, -0.8], [0.5, -0.8], [0.75, -2.4]], '#f3ead6'); path([[-1.2, -2.4], [-0.95, -1.1], [-0.55, -0.82], [-0.1, -2.4]], '#54383a'); path([[1.2, -2.4], [0.95, -1.1], [0.55, -0.82], [0.1, -2.4]], '#4b3133'); path([[-0.95, -1.0], [-0.5, -0.75], [-0.3, -1.6], [-0.7, -1.35]], '#64474a'); path([[0.95, -1.0], [0.5, -0.75], [0.3, -1.6], [0.7, -1.35]], '#5a3f42');
    for (let i = 0; i < 2; i++) ell(0.02, -1.95 - i * 0.3, 0.05, 0.05, '#e0b04a');
    g.strokeStyle = '#e8bb55'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(0.05), Y(-2.1)); g.quadraticCurveTo(X(0.5), Y(-2.4), X(0.85), Y(-2.0)); g.stroke();
    // neck, ears, head
    path([[-0.45, -0.4], [0.45, -0.4], [0.5, -1.05], [-0.5, -1.05]], '#c98d68'); for (const s of [-1, 1]) { ell(s * 1.1, 0.28, 0.2, 0.3, '#d99b76'); ell(s * 1.12, 0.28, 0.1, 0.18, '#b9775a'); }
    { const r = g.createLinearGradient(X(-1.1), 0, X(1.1), 0); r.addColorStop(0, '#f3c29a'); r.addColorStop(0.55, '#e7ae84'); r.addColorStop(1, '#b87a56'); g.fillStyle = r; g.beginPath(); g.roundRect(X(-1.08), Y(1.35), 2.16 * k, 2.2 * k, 0.75 * k); g.fill(); }
    // hair
    g.fillStyle = '#e6dfd2'; g.beginPath(); g.moveTo(X(-1.12), Y(0.4)); g.bezierCurveTo(X(-1.4), Y(1.9), X(1.4), Y(1.9), X(1.12), Y(0.4)); g.bezierCurveTo(X(1.02), Y(0.95), X(0.6), Y(1.18), X(0.1), Y(1.12)); g.bezierCurveTo(X(-0.5), Y(1.1), X(-1), Y(0.95), X(-1.12), Y(0.4)); g.fill();
    g.lineWidth = 4; for (let i = 0; i < 90; i++) { const u = R() * 2 - 1; g.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,.6)' : 'rgba(150,140,125,.5)'; g.beginPath(); g.moveTo(X(u * 0.9), Y(1.15 + 0.1 * R())); g.quadraticCurveTo(X(u * 1.0), Y(1.32), X(u * 0.7 + 0.1), Y(1.42 - 0.3 * u * u)); g.stroke(); }
    g.strokeStyle = 'rgba(150,90,60,.6)'; g.lineWidth = 5; for (const y of [0.92, 1.0]) { g.beginPath(); g.moveTo(X(-0.5), Y(y)); g.quadraticCurveTo(X(0), Y(y + 0.07), X(0.5), Y(y)); g.stroke(); }
    for (const s of [-1, 1]) {
      ell(s * EYE.x, EYE.y - 0.02, 0.45, 0.36, 'rgba(150,88,62,.5)'); ell(s * 0.68, -0.05, 0.26, 0.2, 'rgba(225,110,85,.5)');
      ell(s * EYE.x, EYE.y, EYE.rx, EYE.ry, '#fbf3e2'); ell(s * EYE.x, EYE.y - 0.03, 0.2, 0.2, '#5a7a94'); ell(s * EYE.x, EYE.y - 0.03, 0.11, 0.11, '#141010'); ell(s * EYE.x - 0.07, EYE.y + 0.05, 0.05, 0.05, '#fff');
      g.fillStyle = '#dba27a'; g.beginPath(); g.ellipse(X(s * EYE.x), Y(EYE.y), EYE.rx * k * 1.03, EYE.ry * k * 1.06, 0, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill(); g.strokeStyle = '#5c3424'; g.lineWidth = 8; g.beginPath(); g.moveTo(X(s * EYE.x - 0.34), Y(EYE.y + 0.08)); g.lineTo(X(s * EYE.x + 0.34), Y(EYE.y + 0.08)); g.stroke();
      g.strokeStyle = 'rgba(130,75,50,.6)'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(s * 0.25), Y(EYE.y - 0.34)); g.quadraticCurveTo(X(s * 0.5), Y(EYE.y - 0.44), X(s * 0.8), Y(EYE.y - 0.3)); g.stroke();
      for (let i = 0; i < 60; i++) { const u = R(); g.strokeStyle = R() < 0.5 ? '#f4eee2' : '#b8ae9c'; g.lineWidth = 6; g.beginPath(); const x = s * (0.14 + u * 0.7), y = EYE.y + 0.38 + 0.1 * Math.sin(u * 3); g.moveTo(X(x), Y(y - 0.05)); g.lineTo(X(x + s * 0.12), Y(y + 0.08 + R() * 0.05)); g.stroke(); }
    }
    path([[-0.1, 0.35], [0.1, 0.35], [0.24, -0.16], [-0.24, -0.16]], '#e0a078'); ell(0, -0.14, 0.27, 0.17, '#dd9470'); ell(-0.06, -0.08, 0.09, 0.06, 'rgba(255,225,200,.7)'); for (const s of [-1, 1]) ell(s * 0.11, -0.22, 0.06, 0.04, '#8a4a34');
    // beard, moustache
    g.fillStyle = '#ddd5c6'; g.beginPath(); g.moveTo(X(-1.1), Y(0.15)); g.bezierCurveTo(X(-1.2), Y(-1.2), X(-0.5), Y(-1.5), X(0), Y(-1.55)); g.bezierCurveTo(X(0.5), Y(-1.5), X(1.2), Y(-1.2), X(1.1), Y(0.15)); g.bezierCurveTo(X(0.9), Y(-0.3), X(0.5), Y(-0.32), X(0), Y(-0.3)); g.bezierCurveTo(X(-0.5), Y(-0.32), X(-0.9), Y(-0.3), X(-1.1), Y(0.15)); g.fill();
    for (let i = 0; i < 420; i++) { const a = R() * 2 - 1, d = R(), x0 = a * 1.0, y0 = -0.4 - 0.1 * (1 - a * a) + 0.35 * a * a; g.strokeStyle = ['rgba(255,252,244,.75)', 'rgba(160,150,134,.6)', 'rgba(205,196,180,.8)'][i % 3]; g.lineWidth = 3 + R() * 4; const y1 = y0 - d * (0.95 - 0.7 * a * a), x1 = x0 * (1 - 0.25 * d); g.beginPath(); g.moveTo(X(x1), Y(y1)); g.quadraticCurveTo(X(x1 * 1.04), Y(y1 - 0.06), X(x1 * 0.94), Y(y1 - 0.16)); g.stroke(); }
    ell(0, -0.6, 0.32, 0.08, '#7a3a30'); for (const s of [-1, 1]) { g.fillStyle = '#f1ebde'; g.beginPath(); g.moveTo(X(0), Y(-0.3)); g.bezierCurveTo(X(s * 0.5), Y(-0.2), X(s * 0.8), Y(-0.5), X(s * 0.9), Y(-0.32)); g.bezierCurveTo(X(s * 0.85), Y(-0.72), X(s * 0.3), Y(-0.65), X(0), Y(-0.48)); g.fill(); }
    path([[-0.42, -1.5], [0, -1.68], [-0.44, -1.9]], '#a52420'); path([[0.42, -1.5], [0, -1.68], [0.44, -1.9]], '#8e1c1a'); ell(0, -1.69, 0.1, 0.11, '#c23a30');
    // varnish cracks, a warm glaze
    g.strokeStyle = 'rgba(20,8,0,.16)'; g.lineWidth = 1.2; for (let i = 0; i < 260; i++) { let x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 40; y += (R() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    const gl = g.createLinearGradient(0, 0, W, H); gl.addColorStop(0, 'rgba(255,220,140,.12)'); gl.addColorStop(0.6, 'rgba(60,25,5,.05)'); gl.addColorStop(1, 'rgba(20,6,0,.35)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  }); t.anisotropy = 8; return t;
}

export function painting(scene) {
  const root = new THREE.Group(), hinge = new THREE.Group(), tilt = new THREE.Group(), g = new THREE.Group(); scene.add(root); root.rotation.y = -Math.PI / 2;
  root.position.copy(PC); hinge.position.x = -PW / 2; root.add(hinge); tilt.position.set(PW / 2, -PH / 2, 0); hinge.add(tilt); g.position.y = PH / 2; tilt.add(g);   // g: the painting's centre, +z out of the wall
  const gold = std({ color: '#e8ae3c', metalness: 0.75, roughness: 0.32, emissive: '#6a3c08', emissiveIntensity: 0.25 }), gold2 = std({ color: '#b87c22', metalness: 0.75, roughness: 0.42 }), dark = std({ color: '#3a2413' });
  const bar = (w, h, d, m, x, y, z) => box(w, h, d, m, x, y, z, g);
  bar(PW - 0.2, PH - 0.2, 0.1, dark, 0, 0, 0.08);
  const fw = (PW - QW) / 2 + 0.06;
  for (const s of [-1, 1]) { bar(fw, PH, 0.42, gold, s * (PW / 2 - fw / 2), 0, 0.24); bar(PW, fw, 0.42, gold, 0, s * (PH / 2 - fw / 2), 0.245); bar(0.1, PH - 0.1, 0.5, gold2, s * (PW / 2 - 0.1), 0, 0.26); bar(PW - 0.1, 0.1, 0.5, gold2, 0, s * (PH / 2 - 0.1), 0.265); bar(0.07, QH - 0.02, 0.36, gold2, s * (QW / 2 - 0.02), 0, 0.22); bar(QW, 0.07, 0.36, gold2, 0, s * (QH / 2 - 0.02), 0.225); }
  { const n = [], st = 0.2; for (let x = -QW / 2; x <= QW / 2 + 0.01; x += st) for (const s of [-1, 1]) n.push([x, s * (QH / 2 + 0.12)]); for (let y = -QH / 2; y <= QH / 2 + 0.01; y += st) for (const s of [-1, 1]) n.push([s * (QW / 2 + 0.12), y]); const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 10, 8), gold, n.length), M = new THREE.Matrix4(); n.forEach(([x, y], i) => im.setMatrixAt(i, M.makeTranslation(x, y, 0.46))); im.castShadow = true; im.frustumCulled = false; g.add(im); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (let i = 0; i < 6; i++) { const p = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), gold)), q = i * Math.PI / 3; p.scale.z = 0.6; p.position.set(a * (PW / 2 - 0.2) + Math.cos(q) * 0.17, b * (PH / 2 - 0.2) + Math.sin(q) * 0.17, 0.5); g.add(p); } const c = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), gold2)); c.position.set(a * (PW / 2 - 0.2), b * (PH / 2 - 0.2), 0.56); g.add(c); }
  { const t = canvasTex(512, 96, (c) => { c.fillStyle = '#e9b84c'; c.fillRect(0, 0, 512, 96); c.strokeStyle = '#7a4a10'; c.lineWidth = 5; c.strokeRect(8, 8, 496, 80); c.fillStyle = '#4a2a08'; c.font = '900 46px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GREAT GRANDPA', 256, 50); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), std({ map: t, metalness: 0.4, roughness: 0.4 })); m.position.set(0, -PH / 2 + 0.24, 0.54); g.add(m); }
  const map = portraitTex(), mat = std({ map, roughness: 0.6 }), uv = (ge, ox = 0, oy = 0) => { const P = ge.attributes.position, u = ge.attributes.uv; for (let i = 0; i < P.count; i++) u.setXY(i, (P.getX(i) + ox + QW / 2) / QW, (P.getY(i) + oy + QH / 2) / QH); return ge; };
  const sh = shape(rect(-QW / 2, -QH / 2, QW / 2, QH / 2)); for (const s of [-1, 1]) { const h = new THREE.Path(); h.absellipse(s * EYE.x, EYE.y, EYE.rx, EYE.ry, 0, Math.PI * 2); sh.holes.push(h); }
  const cv = new THREE.Mesh(uv(new THREE.ShapeGeometry(sh, 32)), mat); cv.position.z = 0.3; cv.receiveShadow = true; g.add(cv);
  const hol = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshBasicMaterial({ color: '#050302' })); hol.position.set(0, EYE.y, 0.15); g.add(hol);
  const mk = (s) => { const e = new THREE.Shape(); e.absellipse(0, -EYE.ry, EYE.rx + 0.015, EYE.ry + 0.015, 0, Math.PI * 2); const ge = uv(new THREE.ShapeGeometry(e, 32), s * EYE.x, EYE.y + EYE.ry), gr = new THREE.Group(); gr.position.set(s * EYE.x, EYE.y + EYE.ry, 0.31); gr.add(new THREE.Mesh(ge, mat), new THREE.Mesh(ge, std({ color: '#ecd2a0', emissive: '#ecd2a0', emissiveIntensity: 0.15, side: THREE.BackSide }))); g.add(gr); return gr; };
  const plug = [mk(-1), mk(1)], flap = [mk(-1), mk(1)];
  flap.forEach((f) => { f.position.z = 0.325; f.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8).rotateZ(Math.PI / 2), gold2)); });
  const eye = [-1, 1].map((s) => { const e = new THREE.Group(), r = new THREE.Group(); const w = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), std({ color: '#ffffff', roughness: 0.25, emissive: '#fff2dc', emissiveIntensity: 0.3 })), ir = new THREE.Mesh(new THREE.SphereGeometry(0.404, 28, 20, 0, 6.3, 0, 0.55).rotateX(Math.PI / 2), std({ color: '#6b3f1c', roughness: 0.3 })), pu = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 16, 0, 6.3, 0, 0.3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#080505' })), hl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(-0.1, 0.12, 0.39); r.add(w, ir, pu, hl); e.add(r); e.position.set(s * EYE.x, EYE.y, 0.165); e.scale.set(0.95, 0.75, 0.28); e.userData.r = r; g.add(e); return e; });
  const iron = std({ color: '#2b2b30', metalness: 0.6, roughness: 0.45 });
  const hg = [1.7, -1.7].map((y) => { const q = new THREE.Group(); box(0.7, 0.55, 0.08, iron, 0.15, 0, 0.5, q); const c = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.8, 14), iron)); c.position.set(-0.2, 0, 0.44); q.add(c); for (const b of [-0.15, 0.15]) box(0.1, 0.1, 0.06, std({ color: '#c9c9d0', metalness: 0.8, roughness: 0.3 }), 0.28, b, 0.55, q); q.position.set(-PW / 2 - 0.02, y, 0); g.add(q); return q; });
  const mag = new THREE.Group(); { const red = std({ color: '#e02a20', roughness: 0.3 }), sil = std({ color: '#d8dde2', metalness: 0.9, roughness: 0.2 }); const a = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.17, 12, 24, Math.PI).rotateZ(-Math.PI / 2), red)); a.position.x = 0.38; mag.add(a); for (const s of [-1, 1]) { box(0.36, 0.34, 0.34, red, 0.2, s * 0.42, 0, mag); box(0.24, 0.34, 0.34, sil, -0.08, s * 0.42, 0, mag); } mag.position.set(PW / 2 + 0.25, -0.1, 0.25); root.add(mag); }
  return { root, hinge, tilt, g, plug, flap, eye, hg, mag, mat,
    set(o) {
      const s = { open: 0, crook: 0, lean: 0, swing: 0, pos: null, cut: [0, 0], flap: null, peek: 0, look: [0, 0], hinges: false, magnet: 0, hgk: [1, 1], ...o };
      root.position.copy(s.pos || PC); root.rotation.set(0, -Math.PI / 2, 0); hinge.rotation.y = -s.open; tilt.rotation.set(s.lean, 0, 0); g.rotation.set(0, 0, s.crook);
      g.position.set(Math.sin(s.crook) * (PH / 2), PH / 2 + (PH / 2) * (1 - Math.cos(s.crook)), 0);                                                              // crooked: about the nail at the top
      if (s.swing) { g.rotation.x = -s.swing; g.position.y = PH / 2 + (PH / 2) * (1 - Math.cos(s.swing)); g.position.z = (PH / 2) * Math.sin(s.swing); }                  // the bottom lifted off the wall
      plug.forEach((p, i) => { p.visible = !s.cut[i]; }); flap.forEach((f, i) => { f.visible = !!s.flap; if (s.flap) f.rotation.x = -s.flap[i]; });
      eye.forEach((e) => { e.visible = s.peek > 0; e.userData.r.rotation.set(s.look[1], s.look[0], 0); e.scale.y = 0.75 * s.peek + 0.001; });
      hg.forEach((h, i) => { h.visible = s.hinges && s.hgk[i] > 0; h.scale.setScalar(Math.max(0.001, s.hgk[i])); }); mag.visible = s.magnet > 0; mag.scale.setScalar(Math.max(0.001, s.magnet));
    } };
}

// the duvet lining: puffy quilts on the cupboard's walls, revealed wall by wall
function duvets(hs) {
  const map = duvetTex(), bump = duvetTex(true), P = {};
  const mk = (key, sh, place) => { const pl = new THREE.Plane(v3(0, -1, 0), -1e3), m = std({ map, bumpMap: bump, bumpScale: 6, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: [pl] }), g = uvS(new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 3 }), 5.2), o = new THREE.Mesh(g, m); o.receiveShadow = true; place(o); hs.add(o); P[key] = { o, pl }; };
  mk('back', shape([[0.95, 0.35], [19.9, 0.35], [0.95, 9.75]]), (o) => { o.position.z = -7.7; });
  mk('left', shape([[-7.6, 0.35], [-0.12, 0.35], [-0.12, 9.6], [-7.6, 9.6]], [rect(HOLE.z0 - 0.1, HOLE.y0 - 0.1, HOLE.z1 + 0.1, HOLE.y1 + 0.1)]), (o) => { o.rotation.y = -Math.PI / 2; o.position.x = 1.15; });
  mk('floor', shape(rect(1.2, 0.15, 19.6, 7.5)), (o) => { o.rotation.x = -Math.PI / 2; o.position.y = 0.06; });
  { const x0 = 1.25, x1 = 19.6, L = Math.hypot(x1 - x0, soffY(x0) - soffY(x1)), a = Math.atan2(soffY(x1) - soffY(x0), x1 - x0); mk('top', shape(rect(0, 0.2, L, 7.6)), (o) => { const w = new THREE.Group(); w.position.set(x0, soffY(x0) - 0.45, -7.7); w.rotation.z = a; hs.add(w); o.userData.w = w; o.rotation.x = Math.PI / 2; }); P.top.o.userData.w.add(P.top.o); }
  return { P, set(k) { for (const key of ['back', 'left', 'floor', 'top']) { const q = P[key], v = k[key] ?? 0; q.o.visible = v > 0.01; if (key === 'back' || key === 'left') { q.pl.normal.set(0, -1, 0); q.pl.constant = lerp(0, 10.5, v); } else { q.pl.normal.set(-1, 0, 0); q.pl.constant = lerp(0.8, 22, v); } } } };
}

export function house(scene, pf, pfMany) {
  const hs = new THREE.Group(); scene.add(hs); const w = { hs };
  const cream = std({ map: plasterTex(), roughness: 0.92 }); cream.map.repeat.set(0.12, 0.12);
  const green = damask('#6f9a80', '#86ae92', '#587f68'); green.repeat.set(0.4, 0.267); const gM = std({ map: green, roughness: 0.75 });
  const pk = stripes('#f2cfa4', '#eabf8e', '#d8905c'); pk.repeat.set(0.28, 0.28); const pM = std({ map: pk }), bl = stripes('#9cc0d6', '#8ab2cc', '#f7e6b4'); bl.repeat.set(0.28, 0.28); const bM = std({ map: bl });
  const white = std({ color: '#f4e8d4', roughness: 0.6 }), brick = std({ map: brickT() }), oak = std({ map: rep(plankTex('#c9a070', 2), 0.12), roughness: 0.42 }), dk = std({ map: rep(plankTex('#8a5630', 4), 0.15), roughness: 0.6 }), dkp = std({ color: '#7a4a28', roughness: 0.55 }), conc = std({ color: '#b5a894', roughness: 0.95 }), ceil = std({ color: '#f3e6d0' });
  const { x0, x1, d, c1, f2, c2 } = HX, gold = std({ color: '#e8b84c', metalness: 0.8, roughness: 0.28 });
  const wallZ = (poly, holes, m, z, th = 0.5) => { const o = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(shape(poly, holes), { depth: th, bevelEnabled: false }), [m, white])); o.position.z = z - th; hs.add(o); return o; };
  const flat = (sx, sz, m, x, y, z, ry = 0, up = false) => { const g = new THREE.PlaneGeometry(sx, sz), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * sx, u.getY(i) * sz); const o = new THREE.Mesh(g, m); o.rotation.set(up ? -Math.PI / 2 : 0, ry, 0); o.position.set(x, y, z); o.receiveShadow = true; hs.add(o); return o; };
  const bx = (W, H, D, m, x, y, z) => { const b = box(W, H, D, m, x, y, z, hs), u = b.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (i < 8 ? D : W) / 5, u.getY(i) * (i >= 8 && i < 16 ? D : H) / 5); return b; };
  // floors, slabs
  flat(x1 - x0, -d, oak, (x0 + x1) / 2, 0.02, d / 2, 0, true); box(x1 - x0 + 2, 1.2, -d + 0.7, conc, (x0 + x1) / 2, -0.62, d / 2 - 0.1, hs);
  box(-x0 + 0.8, 0.7, -d, ceil, x0 / 2 + 0.4, (c1 + f2) / 2 - 0.05, d / 2, hs); flat(-x0 + 0.8, -d, dk, x0 / 2 + 0.4, f2 + 0.02, d / 2, 0, true); box(x1 - 0.8, 0.7, 10, ceil, (x1 + 0.8) / 2, (c1 + f2) / 2 - 0.05, -13, hs); flat(x1 - 0.8, 10, dk, (x1 + 0.8) / 2, f2 + 0.02, -13, 0, true);
  box(-x0 + 0.8, 0.16, 0.12, dkp, x0 / 2 + 0.4, f2 - 0.06, 0.05, hs); box(x1 - x0 + 2, 0.8, -d + 0.4, ceil, (x0 + x1) / 2, c2 + 0.4, d / 2 - 0.2, hs);
  // back walls, windows with curtains
  const wG = rect(-7.6, 3.0, -3.0, 7.4), wU = rect(-19, 14.6, -14.8, 18.8), wL = rect(11, 14.4, 16, 19);
  wallZ(rect(x0, 0, 0, c1), [rect(DOOR.x0, 0.001, DOOR.x1, DOOR.h), wG], gM, d); wallZ(rect(0, 0, x1, c1), [], pM, d); wallZ(rect(x0, f2, 0, c2), [wU], bM, d); wallZ(rect(0, f2, x1, c2), [wL], pM, d);
  for (const r of [wG, wU, wL]) {
    const a = r[0], b = r[2], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, W = b[0] - a[0], H = b[1] - a[1];
    for (const s of [-1, 1]) { box(0.3, H + 0.6, 0.35, white, cx + s * W / 2, cy, d + 0.1, hs); box(W + 0.6, 0.3, 0.35, white, cx, cy + s * H / 2, d + 0.1, hs); } box(0.14, H, 0.2, white, cx, cy, d, hs); box(W, 0.14, 0.2, white, cx, cy, d, hs); box(W + 1.2, 0.2, 0.9, white, cx, a[1] - 0.2, d + 0.35, hs);
    const cu = std({ color: r === wG ? '#c8503a' : r === wU ? '#f0c060' : '#c8705a', roughness: 0.95 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, H + 1.4, 10), cu)); q.position.set(cx + s * (W / 2 + 0.2 + i * 0.24), cy - 0.2, d + 0.5 + (i % 2) * 0.14); hs.add(q); } const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, W + 3.4, 10).rotateZ(Math.PI / 2), gold); rod.position.set(cx, b[1] + 0.6, d + 0.6); hs.add(rod);
  }
  // the front door
  w.door = new THREE.Group(); { const m = std({ color: '#2f6f9e', roughness: 0.45 }), W = DOOR.x1 - DOOR.x0; w.door.position.set(DOOR.x0, 0, d - 0.15); box(W, DOOR.h, 0.3, m, W / 2, DOOR.h / 2, 0, w.door); for (const y of [1.7, 4, 6.2]) for (const x of [0.27, 0.73]) box(W * 0.34, 1.6, 0.4, std({ color: '#3b82b4', roughness: 0.45 }), W * x, y, 0, w.door); const k = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), gold)); k.position.set(W - 0.4, 3.7, 0.35); w.door.add(k); hs.add(w.door); for (const x of [DOOR.x0 - 0.2, DOOR.x1 + 0.2]) box(0.4, DOOR.h + 0.4, 0.3, white, x, DOOR.h / 2, d + 0.1, hs); box(W + 0.8, 0.4, 0.3, white, (DOOR.x0 + DOOR.x1) / 2, DOOR.h + 0.2, d + 0.1, hs); }
  // outer walls in brick, the gable roof and its attic
  for (const [x, s] of [[x0 - 0.5, 1], [x1 + 0.5, -1]]) { bx(1, c2 + 0.8, -d + 0.4, brick, x, (c2 + 0.8) / 2, d / 2 - 0.2); flat(-d, c1, s > 0 ? gM : pM, x + s * 0.52, c1 / 2, d / 2, s * Math.PI / 2); flat(-d, c2 - f2, s > 0 ? bM : pM, x + s * 0.52, (f2 + c2) / 2, d / 2, s * Math.PI / 2); }
  { const ap = v3((x0 + x1) / 2, c2 + 11.5, 0); for (const s of [-1, 1]) { const ex = s < 0 ? x0 - 3 : x1 + 3, a = v3(ex, c2 + 0.2, 0), L = a.distanceTo(ap), an = Math.atan2(ap.y - a.y, ap.x - a.x), g = new THREE.Group(); g.position.copy(a); g.rotation.z = an; hs.add(g); const q = s < 0 ? 1 : -1; box(L, 0.7, -d + 2, dkp, L / 2, q * 0.6, d / 2, g); for (let i = 0; i <= 18; i++) { const t = box(2.0, 0.3, -d + 2.6, std({ color: ['#c25a3a', '#b24c30', '#cf6a46'][i % 3] }), i * (L / 18), q * 1.1, d / 2, g); t.rotation.z = q * 0.08; } }
    const gb = new THREE.Mesh(uvS(new THREE.ShapeGeometry(shape([[x0 - 3, c2 + 0.7], [x1 + 3, c2 + 0.7], [ap.x, ap.y + 0.5]])), 1), dk); gb.position.z = d + 0.1; hs.add(gb); box(2.4, 1.4, -d + 3, std({ color: '#b24c30' }), ap.x, ap.y + 0.95, d / 2, hs); bx(3, 10, 3, brick, 17, c2 + 8, -9); box(3.6, 0.6, 3.6, conc, 17, c2 + 13, -9, hs); flat(x1 - x0, -d, dk, (x0 + x1) / 2, c2 + 0.84, d / 2, 0, true); }
  // the painting wall: x 0..0.8, solid and with the hole
  const doorway = rect(-16.8, 0.001, -13, 7.4), hole = rect(HOLE.z0, HOLE.y0, HOLE.z1, HOLE.y1);
  const pWall = (holes) => { const g = new THREE.Group(), o = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(shape(rect(d, 0, 0, c1), holes), { depth: 0.8, bevelEnabled: false }), [cream, white])); o.rotation.y = -Math.PI / 2; o.position.x = 0.8; const f = new THREE.Mesh(new THREE.ShapeGeometry(shape(rect(d, 2.75, 0, c1), holes.map((h) => h.map(([a, b]) => [a, Math.max(b, 2.751)])))), gM); f.rotation.y = -Math.PI / 2; f.position.x = -0.015; f.receiveShadow = true; g.add(o, f); hs.add(g); return g; };
  w.wall0 = pWall([doorway]); w.wall1 = pWall([doorway, hole]);
  { w.slab = new THREE.Group(); const f = new THREE.Mesh(uvS(new THREE.PlaneGeometry(3.5, 4.4), 1), gM); f.rotation.y = -Math.PI / 2; f.position.x = -0.4; w.slab.add(box(0.78, 4.4, 3.5, cream, 0, 0, 0), f); scene.add(w.slab); w.slab.visible = false; }
  // wainscot, cornice
  const wains = (len, place) => { const g = new THREE.Group(); box(len, 2.5, 0.12, white, len / 2, 1.4, 0, g); box(len, 0.22, 0.3, white, len / 2, 2.7, 0.06, g); box(len, 0.5, 0.24, white, len / 2, 0.25, 0.04, g); const n = Math.max(1, Math.round(len / 2)); for (let i = 0; i < n; i++) { const x = (i + 0.5) * len / n, W = len / n - 0.5; for (const s of [-1, 1]) { box(W, 0.1, 0.2, white, x, 1.55 + s * 0.75, 0.02, g); box(0.1, 1.5, 0.2, white, x + s * W / 2, 1.55, 0.02, g); } } place(g); hs.add(g); };
  wains(12.98, (g) => { g.rotation.y = -Math.PI / 2; g.position.set(-0.06, 0, -13); }); wains(DOOR.x0 - x0 - 0.5, (g) => g.position.set(x0, 0, d + 0.08)); wains(9.8, (g) => g.position.set(DOOR.x1 + 0.4, 0, d + 0.08)); wains(-d, (g) => { g.rotation.y = Math.PI / 2; g.position.set(x0 + 0.08, 0, 0); });
  box(0.4, 0.5, -d, white, -0.2, c1 - 0.2, d / 2, hs); box(-x0, 0.5, 0.4, white, x0 / 2, c1 - 0.2, d + 0.2, hs); box(0.82, c1, 0.06, std({ color: '#fff1d6' }), 0.4, c1 / 2, 0.03, hs);
  // upstairs: the bedroom wall
  box(0.6, c2 - f2, 9.6, cream, 0.4, (c2 + f2) / 2, -13.2, hs); flat(9.6, c2 - f2, bM, 0.08, (c2 + f2) / 2, -13.2, -Math.PI / 2); flat(9.6, c2 - f2, pM, 0.72, (c2 + f2) / 2, -13.2, Math.PI / 2);
  // the stairs
  { const N = 14, xs = 24, xe = 2.2, dx = (xs - xe) / N, dy = f2 / N, pts = [[xs, 0]]; for (let i = 0; i < N; i++) pts.push([xs - i * dx, (i + 1) * dy], [xs - (i + 1) * dx, (i + 1) * dy]); pts.push([0.8, f2], [0.8, 10.4], [21.5, 0]);
    const st = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(shape(pts), { depth: 8, bevelEnabled: false }), [std({ map: rep(plankTex('#b87842', 7), 0.16), roughness: 0.6 }), white])); st.position.z = -8; hs.add(st);
    const run = std({ color: '#b23a30', roughness: 0.95 }), rail = [];
    for (let i = 0; i < N; i++) { const x = xs - (i + 0.5) * dx, y = (i + 1) * dy; box(dx + 0.22, 0.16, 8.1, oak, x + 0.08, y + 0.02, -3.98, hs); box(dx + 0.24, 0.06, 4.6, run, x + 0.08, y + 0.13, -4, hs); box(0.06, dy, 4.6, run, x + dx / 2 + 0.03, y - dy / 2 + 0.05, -4, hs); for (const z of [-0.35, -7.7]) { const b = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.1, 8), white)); b.position.set(x, y + 1.6, z); hs.add(b); } rail.push([x, y + 3.2]); }
    for (const z of [-0.35, -7.7]) { const a = rail[0], b = rail[N - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) + 1.2, r = box(L, 0.28, 0.36, dkp, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, hs); r.rotation.z = Math.atan2(a[1] - b[1], a[0] - b[0]); box(0.5, 4.4, 0.5, dkp, xs - 0.3, 2.2, z, hs); const k = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), dkp)); k.position.set(xs - 0.3, 4.6, z); hs.add(k); }
    for (let x = 3; x < x1; x += 1.2) { const b = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3, 8), white)); b.position.set(x, f2 + 1.5, -8.1); hs.add(b); } box(x1 - 2.4, 0.28, 0.36, dkp, (x1 + 2.4) / 2, f2 + 3.1, -8.1, hs); }
  // the cupboard, its door, the plaster over it, the box to stand on
  { wallZ([[0.8, 0], [21.2, 0], [0.8, 10.25]], [rect(CD.x0, 0.001, CD.x1, CD.h)], cream, -8, 0.3); w.cdoor = new THREE.Group(); const W = CD.x1 - CD.x0, cx = (CD.x0 + CD.x1) / 2, m = std({ color: '#2f6f9e', roughness: 0.5 }); box(W, CD.h, 0.25, m, cx, CD.h / 2, -8.15, w.cdoor); for (const y of [1.6, 4.3]) box(W * 0.66, y < 3 ? 2 : 2.4, 0.3, std({ color: '#3b82b4' }), cx, y, -8.13, w.cdoor); const k = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), gold); k.position.set(CD.x1 - 0.4, 3.1, -7.95); w.cdoor.add(k); for (const x of [CD.x0 - 0.15, CD.x1 + 0.15]) box(0.3, CD.h + 0.3, 0.14, white, x, CD.h / 2 + 0.15, -7.96, w.cdoor); box(W + 0.6, 0.3, 0.14, white, cx, CD.h + 0.15, -7.96, w.cdoor); hs.add(w.cdoor);
    w.plP = new THREE.Plane(v3(0, -1, 0), 0); const pm = cream.clone(); pm.clippingPlanes = [w.plP]; w.plaster = box(W + 0.9, CD.h + 0.45, 0.16, pm, cx, CD.h / 2 + 0.2, -7.9, hs);
    w.step = new THREE.Group(); const cr = std({ map: plankTex('#b98248', 9), roughness: 0.7 }); box(2.6, 1, 2.8, cr, 0, 0.5, 0, w.step); for (const x of [-1.2, 1.2]) box(0.24, 1.04, 2.9, dkp, x, 0.5, 0, w.step); w.step.position.set(2.7, 0, -4.2); hs.add(w.step); }
  w.duvet = duvets(hs);
  w.junk = new THREE.Group(); hs.add(w.junk); const J = (id, o) => w.junk.add(pf(id, o)); J('suitcase-6c392f', { x: 11.4, z: -6, ry: 0.2 }); J('woven-storage-basket-983d80', { x: 13.6, z: -4.6, s: 1.3 }); J('wooden-crate-e46521', { x: 11, z: -2.4, s: 0.8, ry: 0.4 });
  // furniture
  const F = (id, o) => { const m = pf(id, o); hs.add(m); return m; };
  w.sofa = F('lounge-sofa-c34b3e', { x: x0 + 2.4, z: -7, ry: Math.PI / 2, s: 1.1 }); F('floor-lamp-f0ba3f', { x: x0 + 1.6, z: -13.4, s: 1.15 }); F('lounge-drum-table-13d029', { x: x0 + 1.9, z: -1.6 }); F('table-lamp-e25998', { x: x0 + 1.9, y: 0.55 * S, z: -1.6, s: 1.2 }); F('alcove-bookcase-83894d', { x: x0 + 3.4, z: d + 0.7, s: 1.1 }); F('floor-houseplant-8fad17', { x: -1.7, z: d + 1.8, s: 1.1 }); F('coat-peg-rail-5e07ae', { x: -8.9, y: 1.5, z: d + 0.2, s: 0.7 }); F('upright-piano-c0b0ef', { x: 12, z: d + 1.6 }); F('potted-shrub-43bd21', { x: x1 - 2.2, z: -15.5 });
  F('bed-6e10e8', { x: -8.5, y: f2, z: -12.8, s: 1.25 }); F('lounge-drum-table-13d029', { x: -13, y: f2, z: -16 }); F('table-lamp-e25998', { x: -13, y: f2 + 0.55 * S, z: -16 }); F('alcove-bookcase-83894d', { x: -3, y: f2, z: d + 0.7, s: 1.05 }); F('velvet-tub-chair-b0b5f8', { x: x0 + 3, y: f2, z: -5, ry: 1.1, s: 1.15 }); F('floor-houseplant-8fad17', { x: x0 + 2.4, y: f2, z: -15.5 }); F('potted-shrub-43bd21', { x: 20, y: f2, z: -16 }); F('armchair-980c7c', { x: 6, y: f2, z: -14, ry: 0.4 });
  for (const [x, z, id, r] of [[-12, -8, 'wooden-crate-e46521', 0.3], [-8.5, -10, 'suitcase-6c392f', 1], [0, -8, 'wooden-crate-e46521', 0.8], [9, -6, 'suitcase-6c392f', 0.2], [4, -9, 'woven-storage-basket-983d80', 0]]) F(id, { x, y: c2 + 0.85, z, ry: r, s: 1.3 });
  { const r = new THREE.Mesh(new THREE.BoxGeometry(11, 0.1, 8), [white, white, std({ map: rugTex(), roughness: 0.95 }), white, white, white]); r.position.set(-9.5, 0.05, -6.6); r.receiveShadow = true; hs.add(r); }
  // the soil section, the lawn, the garden
  const soil = cutMat({ color: '#fff2e0', roughness: 0.95 }); soil.map = soilTex(); soil.map.wrapS = soil.map.wrapT = THREE.RepeatWrapping; soil.normalScale.set(0.9, 0.9);
  { const o = new THREE.Mesh(uvS(new THREE.PlaneGeometry(440, 120), 26), soil); o.position.set(0, -60.2, 0.15); o.receiveShadow = true; scene.add(o); for (const s of [-1, 1]) box(200, 0.9, 0.5, std({ color: '#5a9a3c' }), s > 0 ? x1 + 101 : x0 - 101, -0.5, 0.15, scene);
    const lg = rep(canvasTex(512, 512, (c) => { c.fillStyle = '#6ea544'; c.fillRect(0, 0, 512, 512); const R = rng(8); for (let i = 0; i < 9000; i++) { c.strokeStyle = ['#83bb54', '#5b9139', '#94c862', '#4f8433'][i % 4]; c.lineWidth = 1.6; const x = R() * 512, y = R() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 8, y - 6 - R() * 10); c.stroke(); } }), 34, 17), lgeo = new THREE.ShapeGeometry(shape([[-450, -220], [x0 - 0.9, -220], [x0 - 0.9, -220.2 - d], [x1 + 0.9, -220.2 - d], [x1 + 0.9, -220], [450, -220], [450, 220], [-450, 220]])), lu = lgeo.attributes.uv; for (let i = 0; i < lu.count; i++) lu.setXY(i, lu.getX(i) / 900 + 0.5, lu.getY(i) / 440 + 0.5);
    const l = new THREE.Mesh(lgeo.rotateX(-Math.PI / 2), std({ map: lg, roughness: 1 })); l.position.set(0, -0.12, -219.9); l.receiveShadow = true; scene.add(l);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 27).rotateX(-Math.PI / 2), std({ color: '#d9b98a' })); p.position.set(-12.1, -0.05, d - 14); p.receiveShadow = true; scene.add(p);
    for (let i = 0; i < 46; i++) { const m = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + R1(i) * 1.3, 1), std({ color: ['#a89a86', '#8c7c6a', '#c2b39a'][i % 3], flatShading: true }))); m.position.set(-60 + R1(i + 7) * 125, -3 - R1(i + 3) * 24, 0.1); m.rotation.set(i, i * 2, 0); m.scale.z = 0.5; scene.add(m); }
    const pipe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 260, 16).rotateZ(Math.PI / 2), std({ color: '#b5653a', roughness: 0.5 }))); pipe.position.set(0, -13, 0.2); scene.add(pipe); for (let x = -120; x < 120; x += 14) { const c = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.2, 16).rotateZ(Math.PI / 2), std({ color: '#94502c' }))); c.position.set(x, -13, 0.2); scene.add(c); } }
  const fence = []; for (let i = -16; i < 18; i++) fence.push({ x: i * 6.8, z: -46, s: 1.05 }); pfMany('wooden-fence-section-d72055', fence, scene);
  pfMany('oak-tree-50ee7c', [[-44, -34, 1], [-60, -58, 1.3], [-30, -62, 1.1], [-8, -60, 1], [16, -64, 1.2], [44, -36, 1.1], [62, -56, 1.3], [36, -66, 1]].map(([x, z, s], i) => ({ x, z, s, ry: i })), scene);
  pfMany('flower-bed-708e73', [[-18, -30], [-6.5, -30], [-3, -30], [-34, -12], [-38, -12], [36, -10], [40, -10], [36, -20], [-34, -22]].map(([x, z], i) => ({ x, z, ry: i })), scene);
  pfMany('grass-tuft-62e90c', Array.from({ length: 240 }, (_, i) => { const l = i % 2; return { x: l ? x0 - 3 - R1(i) * 60 : x1 + 3 + R1(i) * 60, z: -0.8 - R1(i + 5) * 36, ry: i, s: 0.9 + R1(i + 2) }; }), scene);
  return w;
}

// highlight / sound rings: a quad with an arc. list: { c, r, w, k (0..1 of the circle drawn), a }
export function rings(scene, n = 14) {
  const g = new THREE.PlaneGeometry(2, 2), P = [];
  for (let i = 0; i < n; i++) { const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 1 }, w: { value: 0.1 }, a: { value: 1 }, col: { value: new THREE.Color('#fff4dc') } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k, w, a; uniform vec3 col; varying vec2 p; void main(){ float r = length(p), f = fwidth(r); float ring = smoothstep(1.0 - w - f, 1.0 - w + f, r) * (1.0 - smoothstep(1.0 - 2.0 * f, 1.0, r)); float an = fract(atan(p.x, p.y) / 6.28318 + 1.0); float al = ring * a * step(an, k); if (al < 0.01) discard; gl_FragColor = vec4(col, al); }' }); const o = new THREE.Mesh(g, m); o.renderOrder = 40; o.frustumCulled = false; o.userData.noAO = true; o.visible = false; scene.add(o); P.push(o); }
  return { set(list, cam) { P.forEach((o, i) => { const q = list[i]; o.visible = !!q && q.r > 0.01 && (q.a ?? 1) > 0.01; if (!o.visible) return; o.position.copy(q.c); o.quaternion.copy(cam.quaternion); o.scale.setScalar(q.r); const u = o.material.uniforms; u.k.value = q.k ?? 1.01; u.w.value = q.w ?? 0.08; u.a.value = q.a ?? 1; }); } };
}

// ---- props
export function sleepingBag() { const g = new THREE.Group(), m = std({ color: '#e2572e', roughness: 0.75 }), m2 = std({ color: '#f5a23c', roughness: 0.75 }); for (let i = 0; i < 8; i++) { const y = 0.3 + i * 0.48, r = 1.16 + 0.22 * Math.sin((i + 0.6) / 8 * 2.6), t = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 16), i % 2 ? m : m2)); t.scale.set(1.12, 0.5 / r, 0.96); t.position.y = y; g.add(t); } const c = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.0, 3.6, 28), m)); c.scale.z = 0.85; c.position.y = 2; g.add(c); box(0.12, 3.5, 0.1, std({ color: '#f4e4b0', metalness: 0.6, roughness: 0.3 }), 0.4, 2.1, 1.34, g); return g; }
export function sock() { const g = new THREE.Group(), w = std({ color: '#f3ead2', roughness: 1, side: THREE.DoubleSide }), rd = std({ color: '#cf3527', roughness: 1 }), bl = std({ color: '#2f6fb0', roughness: 1 }), gr = std({ color: '#b5ad6a', roughness: 1 }); g.add(shadow(new THREE.Mesh(new THREE.LatheGeometry(V2([[1.05, 0.9], [1.3, 1.8], [1.5, 3.0], [1.62, 3.7], [1.66, 3.9], [1.46, 3.95], [1.4, 3.7]]), 32), w))); for (const [y, m, r] of [[3.5, rd, 1.6], [3.1, bl, 1.52], [2.7, rd, 1.45]]) { const t = shadow(new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 10, 36).rotateX(Math.PI / 2), m)); t.scale.y = 1.4; t.position.y = y; g.add(t); } const heel = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.14, 28, 20), gr)); heel.position.set(0, 0.97, -0.15); heel.scale.set(1, 0.85, 1.05); g.add(heel); const ft = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 1.2, 10, 24).rotateX(Math.PI / 2), w)); ft.position.set(0, 0.8, 1.0); ft.scale.y = 0.88; g.add(ft); const toe = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.87, 28, 18), rd)); toe.position.set(0, 0.8, 1.68); toe.scale.y = 0.87; g.add(toe); return g; }
export function saw() { const g = new THREE.Group(); g.add(shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(shape([[0, 0.5], [0, -0.35], ...Array.from({ length: 18 }, (_, i) => [0.2 + i * 0.16, -0.35 + i * 0.008 - (i % 2 ? 0.12 : 0)]), [3.2, -0.2], [3.2, 0.1]]), { depth: 0.05, bevelEnabled: false }), std({ color: '#d5dbe2', metalness: 0.85, roughness: 0.25 })))); box(0.9, 0.85, 0.2, std({ color: '#c0492a' }), -0.4, 0.1, 0.02, g); return g; }
export function trowel() { const g = new THREE.Group(); box(1.5, 1.0, 0.07, std({ color: '#c9d0d6', metalness: 0.8, roughness: 0.3 }), 0, 0, 0, g); const h = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1, 12).rotateZ(Math.PI / 2), std({ color: '#a8662e' }))); h.position.z = 0.35; g.add(h); return g; }
export function knife() { const g = new THREE.Group(), b = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(shape([[-0.6, -0.1], [0.55, 0.0], [-0.6, 0.1]]), { depth: 0.03, bevelEnabled: false }), std({ color: '#e6ebf0', metalness: 0.9, roughness: 0.15, emissive: '#8a98a4', emissiveIntensity: 0.3 }))); b.rotation.y = -Math.PI / 2; g.add(b); return g; }
export function stapler() { const g = new THREE.Group(); box(0.5, 0.4, 1.5, std({ color: '#e0372a', roughness: 0.35 }), 0, 0.2, 0, g); box(0.44, 0.2, 1.5, std({ color: '#c9ced4', metalness: 0.8, roughness: 0.3 }), 0, -0.14, 0.02, g); return g; }
export function level() { const g = new THREE.Group(); box(3.2, 0.34, 0.36, std({ color: '#f5bf2a', roughness: 0.4 }), 0, 0, 0, g); box(0.9, 0.24, 0.4, std({ color: '#b6f05a', emissive: '#7ac020', emissiveIntensity: 0.4, roughness: 0.15 }), 0, 0.02, 0, g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), std({ color: '#f7ffe0', emissive: '#e8ffb0', emissiveIntensity: 0.5 })); b.position.set(0, 0.06, 0.17); b.scale.x = 1.5; g.add(b); for (const x of [-0.28, 0.28]) box(0.04, 0.26, 0.42, std({ color: '#222' }), x, 0.02, 0, g); return g; }
