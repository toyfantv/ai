// ep931 (remake of The Gmod Player's "How a Chimney Becomes a Secret Hideout Room", YouTube Short sMmlL0QxFRw): the set kit.
// METRES (the episode's R group is scaled by S = 3.4). One house, its south side open toward the camera (+z):
//   living room x -6.2..0, z -7..0, y 0..3.3 | its east wall x 0..0.15 | the hideout x 0.15..4.2, z -5..0, y 0..2.6
//   the fireplace: breast x -1.3..0, z -4.5..-1.9; under the mantel (y 1.5) it is one unit that turns round (CX, CZ)
import * as THREE from 'three';
import { v3, rng } from './core.js';
import { std, mesh, box, rbox, cyl, ctex, hash, CHROME } from './fridge993.js';

export const CX = -0.65, CZ = -3.2, H = 3.3, HX = 4.2, HZ = -5, HH = 2.6, MY = 1.5;
export const FZ0 = -4.5, FZ1 = -1.9;
// ---- textures, mapped in metres
const BW = 1.28, BH = 1.12;
let BT, BB;
function bricks() {
  if (BT) return;
  const draw = (bump) => (c, w, h) => { const R = rng(4); c.fillStyle = bump ? '#303030' : '#e6d6bc'; c.fillRect(0, 0, w, h);
    if (!bump) for (let i = 0; i < 9000; i++) { c.fillStyle = R() < 0.5 ? 'rgba(120,90,60,.18)' : 'rgba(255,250,235,.25)'; c.fillRect(R() * w, R() * h, 2, 2); }
    const nx = 4, ny = 8, bw = w / nx, bh = h / ny, m = 7; const cols = ['#c9502c', '#d65e34', '#b94426', '#cc5a36', '#a93c22', '#d96a3e'];
    for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) { const x = i * bw + (j % 2 ? bw / 2 : 0) + m, y = j * bh + m, k = ((i + nx) % nx) * 7 + j * 13; c.save(); c.beginPath(); c.roundRect(x, y, bw - 2 * m, bh - 2 * m, 9); c.clip();
      c.fillStyle = bump ? '#c8c8c8' : cols[k % 6]; c.fillRect(x, y, bw, bh); const R2 = rng(k + 2);
      for (let q = 0; q < 170; q++) { const a = R2(); c.fillStyle = a < 0.5 ? `rgba(60,14,4,${0.05 + 0.16 * R2()})` : `rgba(255,170,110,${0.04 + 0.14 * R2()})`; c.beginPath(); c.ellipse(x + R2() * bw, y + R2() * bh, 2 + 9 * R2(), 1 + 4 * R2(), R2() * 3, 0, 7); c.fill(); }
      if (!bump) { c.fillStyle = 'rgba(255,190,130,.28)'; c.fillRect(x, y, bw, 5); c.fillStyle = 'rgba(50,8,0,.35)'; c.fillRect(x, y + bh - 2 * m - 6, bw, 6); } c.restore(); } };
  BT = ctex(1024, 1024, draw(false), [1, 1]); BB = ctex(1024, 1024, draw(true), [1, 1]); BB.colorSpace = THREE.NoColorSpace;
}
export function brickMat(o = {}) { bricks(); return std(o.color || '#ffffff', { map: BT, bumpMap: BB, bumpScale: 2.2, roughness: 0.85, ...o }); }
// a box with its UVs in metres (set-aligned): tw, th = the texture tile's size
export function mbox(w, h, d, mat, x, y, z, par, tw = BW, th = BH) {
  const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const px = P.getX(i) + x, py = P.getY(i) + y, pz = P.getZ(i) + z; if (Math.abs(N.getX(i)) > 0.5) U.setXY(i, pz / tw, py / th); else if (Math.abs(N.getY(i)) > 0.5) U.setXY(i, px / tw, pz / th); else U.setXY(i, px / tw, py / th); }
  return mesh(g, mat, x, y, z, par);
}
export function woodTex(base = [196, 128, 66], n = 6, seed = 3) {
  return ctex(1024, 1024, (c, w, h) => { const R = rng(seed), ph = h / n;
    for (let j = 0; j < n; j++) { const off = R() * w;
      for (let i = 0; i < 2; i++) { const k = 0.84 + 0.3 * R(), x = (i * w / 2 + off) % w;
        for (const xx of [x, x - w]) { c.save(); c.beginPath(); c.rect(xx, j * ph, w / 2, ph); c.clip(); c.fillStyle = `rgb(${base.map((b) => Math.round(b * k)).join()})`; c.fillRect(xx, j * ph, w / 2, ph); const R2 = rng(j * 7 + i + seed);
          for (let q = 0; q < 44; q++) { c.strokeStyle = R2() < 0.6 ? `rgba(80,38,10,${0.06 + 0.14 * R2()})` : `rgba(255,214,150,${0.05 + 0.12 * R2()})`; c.lineWidth = 1 + 3 * R2(); const y = j * ph + R2() * ph; c.beginPath(); c.moveTo(xx, y); c.bezierCurveTo(xx + w * 0.16, y + 10 * (R2() - 0.5), xx + w * 0.33, y + 14 * (R2() - 0.5), xx + w / 2, y + 6 * (R2() - 0.5)); c.stroke(); }
          c.fillStyle = 'rgba(50,22,4,.75)'; c.fillRect(xx, j * ph, 4, ph); c.restore(); } }
      c.fillStyle = 'rgba(50,22,4,.8)'; c.fillRect(0, j * ph, w, 5); c.fillStyle = 'rgba(255,220,160,.25)'; c.fillRect(0, j * ph + 5, w, 3); } }, [1, 1]);
}
function sidingTex() { return ctex(256, 512, (c, w, h) => { for (let j = 0; j < 8; j++) { const y = j * 64, g = c.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, '#efe0c4'); g.addColorStop(0.85, '#e2cfac'); g.addColorStop(0.9, '#9c8562'); g.addColorStop(1, '#8d7756'); c.fillStyle = g; c.fillRect(0, y, w, 64); } for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(110,80,40,.06)'; c.fillRect(hash(i) * w, hash(i * 2) * h, 30, 1); } }, [1, 1]); }
function shingleTex() { return ctex(512, 512, (c, w, h) => { c.fillStyle = '#2c5482'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const k = hash(i * 3 + j * 11); c.fillStyle = `rgb(${46 + 34 * k},${88 + 36 * k},${140 + 34 * k})`; c.beginPath(); c.roundRect(i * 64 + (j % 2) * 32 + 2, j * 64 - 8, 60, 70, [0, 0, 12, 12]); c.fill(); c.fillStyle = 'rgba(8,18,40,.5)'; c.fillRect(i * 64 + (j % 2) * 32 + 4, j * 64 + 56, 56, 6); } }, [1, 1]); }

// ---- the house
export function house(R) {
  const o = {}, wallM = std('#f3dfc2', { roughness: 0.92 }), white = std('#fbf3e4', { roughness: 0.6 }), dado = std('#e8c9a0', { roughness: 0.85 });
  const floorM = std('#ffffff', { map: woodTex([206, 136, 72], 7), roughness: 0.5 });
  o.living = new THREE.Group(); R.add(o.living); const L = o.living;
  mbox(6.4, 0.12, 7.4, floorM, -3.1, -0.06, -3.4, L, 1.9, 1.9);
  o.apron = mbox(16, 0.12, 6, floorM, -1, -0.061, 3.29, R, 1.9, 1.9);
  // north wall with the glass door; west wall with the front door and a window (they cast no shadow: the sun is the key)
  const wl = (w, h, d, x, y, z) => { const b = box(w, h, d, wallM, x, y, z, L); b.castShadow = false; return b; };
  wl(2.4, H, 0.15, -5.1, H / 2, -7.08); wl(2.4, H, 0.15, -1.2, H / 2, -7.08); wl(1.5, H - 2.35, 0.15, -3.15, (H + 2.35) / 2, -7.08);
  wl(0.15, H, 1.7, -6.28, H / 2, -0.85); wl(0.15, H - 2.3, 1.3, -6.28, (H + 2.3) / 2, -2.35); wl(0.15, H, 1.2, -6.28, H / 2, -3.6); wl(0.15, 0.95, 1.6, -6.28, 0.475, -5.0); wl(0.15, H - 2.35, 1.6, -6.28, (H + 2.35) / 2, -5.0); wl(0.15, H, 1.2, -6.28, H / 2, -6.4);
  // frames: the glass door, the window, the front door
  for (const x of [-3.9, -3.15, -2.4]) box(0.09, 2.35, 0.2, white, x, 1.175, -7.06, L);
  for (const y of [0.04, 2.35]) box(1.6, 0.1, 0.2, white, -3.15, y, -7.06, L);
  box(0.04, 0.24, 0.05, CHROME, -3.25, 1.05, -6.92, L);
  for (const z of [-5.8, -5, -4.2]) box(0.2, 1.45, 0.09, white, -6.26, 1.65, z, L);
  for (const y of [0.95, 1.65, 2.35]) box(0.2, 0.09, 1.68, white, -6.26, y, -5, L);
  box(0.34, 0.06, 1.8, white, -6.16, 0.93, -5, L);
  for (const z of [-3.02, -1.68]) box(0.22, 2.36, 0.11, white, -6.25, 1.18, z, L);
  box(0.22, 0.11, 1.45, white, -6.25, 2.36, -2.35, L);
  o.door = new THREE.Group(); o.door.position.set(-6.25, 0, -2.97); L.add(o.door);
  rbox(0.07, 2.26, 1.24, 0.015, std('#c8452c', { roughness: 0.45 }), 0, 1.15, 0.62, o.door); for (const y of [0.65, 1.65]) rbox(0.09, 0.72, 0.8, 0.02, std('#b23a24', { roughness: 0.45 }), 0, y, 0.62, o.door); mesh(new THREE.SphereGeometry(0.045, 16, 12), CHROME, 0.07, 1.08, 1.12, o.door);
  // curtains
  const cm = std('#e8903c', { roughness: 0.9, side: THREE.DoubleSide });
  const curtain = (x, z, ry, w, h, y) => { const g = new THREE.PlaneGeometry(w, h, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 34)); g.computeVertexNormals(); const m = mesh(g, cm, x, y, z, L); m.rotation.y = ry; m.castShadow = false; };
  curtain(-4.18, -6.9, 0, 0.46, 2.5, 1.35); curtain(-2.12, -6.9, 0, 0.46, 2.5, 1.35); cyl(0.025, 0.025, 2.7, std('#7a4a24'), -3.15, 2.62, -6.88, L).rotation.z = Math.PI / 2;
  curtain(-6.12, -5.95, Math.PI / 2, 0.36, 1.7, 1.7); curtain(-6.12, -4.05, Math.PI / 2, 0.36, 1.7, 1.7);
  // skirting, rail, crown, dado
  for (const [y, h, d] of [[0.07, 0.14, 0.05], [1.0, 0.06, 0.045], [H - 0.05, 0.1, 0.07]]) {
    for (const [x, w] of [[-5.1, 2.4], [-1.2, 2.4]]) box(w, h, d, white, x, y, -6.98, L).castShadow = false;
    for (const [z, w] of [[-0.85, 1.6], [-3.6, 1.1], [-6.4, 1.2]]) box(d, h, w, white, -6.18, y, z, L).castShadow = false;
    box(d, h, 1.86, white, -0.02, y === 1.0 ? 0.93 : y, -0.95, L).castShadow = false; box(d, h, 2.4, white, -0.02, y, -5.75, L).castShadow = false; }
  for (const [x, w] of [[-5.1, 2.4], [-1.2, 2.4]]) box(w, 0.86, 0.012, dado, x, 0.55, -7, L).castShadow = false;
  box(0.012, 0.8, 1.88, dado, -0.004, 0.52, -0.95, L).castShadow = false;
  // ceiling: plaster + beams, with the flue's hole over the chimney
  const cl = (w, d, x, z) => { const b = box(w, 0.12, d, std('#fff0d8', { roughness: 0.95 }), x, H + 0.06, z, L); b.castShadow = false; }; cl(5.0, 7.2, -3.8, -3.5); cl(1.3, 1.9, -0.65, -0.95); cl(1.3, 2.6, -0.65, -5.8);
  const bm = std('#ffffff', { map: woodTex([146, 88, 44], 3, 9), roughness: 0.7 });
  for (const z of [-0.5, -2.6, -4.7, -6.6]) { const s = z === -2.6; const b = mbox(s ? 4.9 : 6.2, 0.2, 0.2, bm, s ? -3.75 : -3.1, H - 0.1, z, L, 1.5, 0.6); b.castShadow = false; }
  // the shared wall (x 0..0.15), holed behind the fireplace
  o.east = new THREE.Group(); R.add(o.east); const sidM = std('#ffffff', { map: sidingTex(), roughness: 0.85 });
  const ew = (d, h, y, z) => { const b = box(0.1, h, d, wallM, 0.05, y, z, o.east); b.castShadow = false; const s = mbox(0.05, h, d, sidM, 0.125, y, z, o.east, 1, 1.2); s.castShadow = false; };
  ew(2.5, H, H / 2, -5.75); ew(1.9, H, H / 2, -0.95); ew(2.6, H - MY - 0.15, (H + MY + 0.15) / 2, CZ);
  box(0.16, H, 0.02, white, 0.075, H / 2, 0.01, o.east);
  // outside skin: south wall + roof (exterior shots only)
  o.ext = new THREE.Group(); R.add(o.ext);
  { mbox(6.4, H, 0.12, sidM, -3.1, H / 2, 0.06, o.ext, 1, 1.2); const [x, y, w, h] = [-1.6, 1.5, 1.3, 1.4]; box(w + 0.2, h + 0.2, 0.1, white, x, y, 0.1, o.ext); box(w, h, 0.1, std('#7fb4dc', { roughness: 0.1, metalness: 0.2 }), x, y, 0.12, o.ext); box(0.06, h, 0.12, white, x, y, 0.13, o.ext); box(w, 0.06, 0.12, white, x, y, 0.13, o.ext); }
  o.roof = new THREE.Group(); R.add(o.roof);
  { const rm = std('#ffffff', { map: shingleTex(), roughness: 0.75 }), len = 3.7, a = 0.42;
    for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(-3.1, H + 1.55, -3.5); p.rotation.z = -s * a; o.roof.add(p); const g = new THREE.BoxGeometry(len, 0.14, 8.2), uv = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getZ(i) / 1.3, -s * ps.getX(i) / 1.3); const m = mesh(g, rm, s * len / 2, 0, 0, p); m.castShadow = false; box(0.1, 0.22, 8.3, white, s * (len - 0.02), -0.02, 0, p); }
    const t = new THREE.Shape([new THREE.Vector2(-6.3, H), new THREE.Vector2(0.15, H), new THREE.Vector2(-3.1, H + 1.5)]); mesh(new THREE.ShapeGeometry(t), sidM, 0, 0, 0.05, o.roof).castShadow = false; }
  // the chimney stack
  o.stack = new THREE.Group(); R.add(o.stack);
  { const B = brickMat(), x0 = -1.05, x1 = -0.05, z0 = -3.75, z1 = -2.65, y0 = 3.0, y1 = 4.25, w = 0.16; mbox(w, y1 - y0, z1 - z0, B, x0 + w / 2, (y0 + y1) / 2, CZ, o.stack); mbox(w, y1 - y0, z1 - z0, B, x1 - w / 2, (y0 + y1) / 2, CZ, o.stack); for (const z of [z0 + w / 2, z1 - w / 2]) mbox(x1 - x0 - 2 * w, y1 - y0, w, B, (x0 + x1) / 2, (y0 + y1) / 2, z, o.stack);
    const cap = std('#d8c6a8', { roughness: 0.9 }); for (const [cw, cd, cx, cz] of [[0.24, 1.26, x0 + 0.06, CZ], [0.24, 1.26, x1 - 0.06, CZ], [1.1, 0.24, -0.55, z0 + 0.06], [1.1, 0.24, -0.55, z1 - 0.06]]) rbox(cw, 0.12, cd, 0.02, cap, cx, y1 + 0.06, cz, o.stack); box(0.66, 0.02, 0.76, std('#14100c'), -0.55, y1 - 0.5, CZ, o.stack); }
  return o;
}
// ---- the fireplace
export function fireplace(R) {
  const f = {}, B = brickMat(), soot = std('#2a211c', { roughness: 1 }), stone = std('#a89a88', { roughness: 0.8 });
  // the turning unit (its own frame: origin at CX, CZ)
  const u = f.unit = new THREE.Group(); u.position.set(CX, 0, CZ); R.add(u); const bx = (w, h, d, m, x, y, z, p = u) => mbox(w, h, d, m, x, y, z, p);
  bx(1.3, MY, 0.45, B, 0, MY / 2, -1.075); bx(1.3, MY, 0.45, B, 0, MY / 2, 1.075); f.lid = new THREE.Group(); u.add(f.lid); bx(1.3, 0.2, 1.7, B, 0, MY - 0.1, 0, f.lid); box(1.28, 0.09, 1.7, stone, 0, 0.045, 0, u);
  for (const z of [-0.845, 0.845]) box(1.2, MY - 0.2, 0.012, soot, 0.03, (MY - 0.2) / 2, z, u);
  box(1.2, 0.012, 1.7, soot, 0.03, MY - 0.206, 0, f.lid);
  f.back = new THREE.Group(); u.add(f.back); bx(0.08, MY - 0.29, 1.68, B, 0.6, (MY - 0.2) / 2 + 0.045, 0, f.back); bx(0.02, MY - 0.29, 1.68, brickMat({ color: '#7c5c4c' }), 0.55, (MY - 0.2) / 2 + 0.045, 0, f.back);
  // the breast over the mantel; walls apart so a shot can cut it open
  f.W = bx(0.16, H - MY - 0.15, 2.6, B, -1.22, (H + MY + 0.15) / 2, CZ, R); f.N = bx(1.14, H - MY - 0.15, 0.16, B, -0.57, (H + MY + 0.15) / 2, FZ0 + 0.08, R); f.S = bx(1.14, H - MY - 0.15, 0.16, B, -0.57, (H + MY + 0.15) / 2, FZ1 - 0.08, R);
  f.inner = new THREE.Group(); R.add(f.inner); box(0.02, 3.3, 2.75, soot, -0.02, 2.9, CZ, f.inner); mbox(1.3, 1.4, 0.16, B, -0.6, 3.95, FZ0 + 0.08, f.inner); mbox(0.16, 1.4, 2.6, B, -1.22, 3.95, CZ, f.inner); box(1.4, 0.04, 2.8, soot, -0.6, 4.6, CZ, f.inner); const rg = std('#8d8478', { metalness: 0.7, roughness: 0.4 });
  f.rungs = []; for (let i = 0; i < 8; i++) { const y = 1.75 + i * 0.22; f.rungs.push(y); rbox(0.05, 0.04, 0.62, 0.015, rg, -0.17, y, CZ + 0.5, f.inner); for (const z of [0.22, 0.78]) rbox(0.17, 0.035, 0.035, 0.01, rg, -0.09, y, CZ + z, f.inner); }
  // the mantel: a wooden ring round the flue
  f.mantel = new THREE.Group(); R.add(f.mantel); const wm = std('#ffffff', { map: woodTex([128, 70, 34], 3, 5), roughness: 0.55 }); mbox(0.42, 0.15, 3.1, wm, -1.35, MY + 0.075, CZ, f.mantel, 1.4, 0.6); for (const z of [FZ0 - 0.04, FZ1 + 0.04]) mbox(1.14, 0.15, 0.42, wm, -0.57, MY + 0.075, z, f.mantel, 1.4, 0.6); rbox(0.1, 0.07, 2.9, 0.02, wm, -1.42, MY - 0.03, CZ, f.mantel);
  // on the mantel: clock, candlesticks
  const g = std('#d8a23c', { metalness: 0.9, roughness: 0.28 });
  { const k = new THREE.Group(); k.position.set(-1.42, MY + 0.15, -4.05); k.rotation.y = -Math.PI / 2; f.mantel.add(k); rbox(0.3, 0.2, 0.12, 0.06, wm, 0, 0.1, 0, k); const d = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 28), std('#fff6e0'), 0, 0.115, 0.062, k); d.rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(0.078, 0.01, 8, 28), g, 0, 0.115, 0.068, k); box(0.008, 0.055, 0.006, std('#222'), 0, 0.135, 0.076, k); box(0.04, 0.008, 0.006, std('#222'), 0.018, 0.115, 0.076, k); }
  const cd = f.candles = new THREE.Group(); cd.position.set(-1.42, MY + 0.15, -2.3); f.mantel.add(cd); cyl(0.05, 0.07, 0.03, g, 0, 0.015, 0, cd); cyl(0.012, 0.016, 0.24, g, 0, 0.14, 0, cd); box(0.02, 0.016, 0.28, g, 0, 0.2, 0, cd);
  for (const z of [-0.13, 0, 0.13]) { const e = z ? 0 : 0.04; cyl(0.02, 0.014, 0.04, g, 0, 0.23 + e, z, cd); cyl(0.014, 0.014, 0.16, std('#fff4dc'), 0, 0.32 + e, z, cd); const fl = mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffc45a' }), 0, 0.43 + e, z, cd); fl.scale.y = 2; }
  // logs (with the fire)
  f.logs = new THREE.Group(); f.logs.position.set(-0.05, 0.09, 0); u.add(f.logs); const lm = std('#6b4020', { roughness: 0.9 }); for (const [x, z, a, y] of [[-0.1, 0, 0.3, 0.07], [0.12, 0.02, -0.35, 0.07], [0, 0, 1.4, 0.18]]) { const l = cyl(0.07, 0.075, 0.72, lm, x, y, z, f.logs, 12); l.rotation.set(Math.PI / 2, 0, a); }
  // the turntable
  f.table = new THREE.Group(); f.table.position.set(CX, 0, CZ); R.add(f.table); const steel = new THREE.MeshStandardMaterial({ color: '#c3ccd2', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.2 }); const disc = f.disc = new THREE.Group(); f.table.add(disc); cyl(1.56, 1.56, 0.03, steel, 0, 0.015, 0, disc, 72);
  for (const r of [1.5, 1.2]) { const t = mesh(new THREE.TorusGeometry(r, 0.012, 6, 72), std('#6d757c', { metalness: 0.8, roughness: 0.3 }), 0, 0.032, 0, disc); t.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; cyl(0.025, 0.025, 0.02, CHROME, Math.cos(a) * 1.36, 0.035, Math.sin(a) * 1.36, disc, 8); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; const t = box(0.11, 0.02, 0.15, std('#f2b822', { roughness: 0.5 }), Math.cos(a) * 1.66, 0.01, Math.sin(a) * 1.66, f.table); t.rotation.y = -a; }
  return f;
}
// ---- flames: noise-shaded cards that turn to the camera
export function flames(par, n = 3, w = 0.8, h = 0.95) {
  const g = new THREE.Group(); par.add(g); g.L = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vU; uniform float uT; float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=vec2(vU.x*2.-1.,vU.y); float s=${(i * 3.7).toFixed(1)}; float n=n2(vec2(p.x*2.6+s,p.y*2.6-uT*2.6))*.65+n2(vec2(p.x*6.+s,p.y*5.-uT*4.4))*.35; p.x+=(n-.5)*.55*p.y; float tip=.62+.38*n2(vec2(uT*2.3+s,s)); float wd=.78*pow(max(0.,1.-p.y/max(tip,.05)),.75)*(.45+min(p.y*6.,1.)*.55)*(.7+.6*n); float d=wd-abs(p.x); float a=smoothstep(0.,.09,d)*step(p.y,tip); float c=clamp(d*2.1+(.35-p.y)*.55,0.,1.); vec3 col=mix(vec3(.95,.16,.02),vec3(1.,.5,.06),smoothstep(.05,.3,c)); col=mix(col,vec3(1.,.86,.35),smoothstep(.3,.65,c)); col=mix(col,vec3(1.,.97,.8),smoothstep(.7,1.,c)); gl_FragColor=vec4(col*1.15,a); }` });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m); b.userData.noAO = true; b.position.set([0, -0.12, 0.1][i % 3], 0, [0, 0.26, -0.28][i % 3]); b.scale.setScalar([1, 0.72, 0.66][i % 3]); b.renderOrder = 3; g.add(b); g.L.push(b); }
  g.set = (t, k, cam) => { g.visible = k > 0.01; if (!g.visible) return; g.scale.set(1, Math.max(0.01, k), 1); const p = new THREE.Vector3(), q = new THREE.Quaternion(); g.getWorldPosition(p); g.parent.getWorldQuaternion(q); const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); for (const b of g.L) { b.rotation.y = Math.atan2(cam.x - p.x, cam.z - p.z) - e.y; b.material.uniforms.uT.value = t; } };
  return g;
}
// ---- the hideout
export function hideout(R) {
  const o = { rows: [] }, B = brickMat(); const g = o.g = new THREE.Group(); R.add(g);
  const n = 12, rh = HH / n; for (let j = 0; j < n; j++) { const y = rh * (j + 0.5); o.rows.push({ m: [mbox(HX + 0.05, rh, 0.2, B, (HX + 0.15) / 2 + 0.1, y, HZ - 0.1, g), mbox(0.2, rh, -HZ, B, HX + 0.1, y, HZ / 2, g)], y }); }
  o.floor = mbox(HX + 0.2, 0.1, -HZ + 0.4, std('#ffffff', { map: woodTex([196, 132, 78], 7, 12), roughness: 0.6 }), HX / 2 + 0.15, -0.045, HZ / 2, g, 1.9, 1.9);
  const bm = std('#ffffff', { map: woodTex([206, 140, 76], 2, 14), roughness: 0.7 }); o.boards = []; const bd = (-HZ + 0.4) / 9;
  for (let i = 0; i < 9; i++) { const b = mbox(HX + 0.2, 0.1, bd - 0.01, bm, HX / 2 + 0.25, HH + 0.05, 0.1 - (i + 0.5) * bd, g, 1.9, 0.8); b.castShadow = false; o.boards.push(b); }
  o.beams = []; for (const z of [-0.06, -2.4, -4.6]) { const b = mbox(HX, 0.16, 0.16, bm, HX / 2 + 0.15, HH - 0.08, z, g, 1.5, 0.6); b.castShadow = false; o.beams.push(b); }
  // dressing
  const d = o.dress = new THREE.Group(); g.add(d); const rug = (r, c, y) => { const m = mesh(new THREE.CylinderGeometry(r, r, 0.02, 48), std(c, { roughness: 1 }), 1.75, y, -2.5, d); m.castShadow = false; }; rug(1.15, '#b8321e', 0.012); rug(0.95, '#f0d29a', 0.017); rug(0.6, '#d8692e', 0.022); rug(0.48, '#f0d29a', 0.026);
  // string lights along the back and right walls
  const bw = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffb84a', emissiveIntensity: 1.6 }), wire = std('#3a2a1c');
  for (const [a, b] of [[v3(0.3, 2.3, HZ + 0.22), v3(2.2, 2.3, HZ + 0.22)], [v3(2.2, 2.3, HZ + 0.22), v3(4.0, 2.3, HZ + 0.22)], [v3(4.0, 2.3, HZ + 0.22), v3(4.0, 2.3, -2.5)], [v3(4.0, 2.3, -2.5), v3(4.0, 2.3, -0.2)]]) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, p = a.clone().lerp(b, u); p.y -= 0.2 * 4 * u * (1 - u); pts.push(p); if (i % 2) mesh(new THREE.SphereGeometry(0.035, 12, 10), bw, p.x, p.y - 0.04, p.z, d).castShadow = false; } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.007, 5), wire, 0, 0, 0, d).castShadow = false; }
  // the foam pads: back wall, right wall, left wall (round the fireplace)
  const pm = std('#2b3f78', { roughness: 0.95 }), pm2 = std('#22335f', { roughness: 0.95 }); o.pads = [];
  const pad = (x, y, z, ry, w, k) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); const m = k % 2 ? pm : pm2; rbox(w - 0.03, 0.6, 0.08, 0.03, m, 0, 0, 0.04, p); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const c = mesh(new THREE.ConeGeometry(0.1, 0.08, 4), m, a * w * 0.29, b * 0.18, 0.11, p); c.rotation.set(Math.PI / 2, Math.PI / 4, 0); } o.pads.push({ g: p, to: p.position.clone() }); };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) pad(0.2 + 0.66 * (i + 0.5), 0.33 + 0.62 * j, HZ + 0.01, 0, 0.64, i + j);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) pad(HX - 0.01, 0.33 + 0.62 * j, -0.38 - 0.66 * i, -Math.PI / 2, 0.64, i + j);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) if (j !== 2) pad(0.16, 0.33 + 0.62 * j, -0.5 - 0.62 * i, Math.PI / 2, 0.6, i + j);
  return o;
}
// ---- the roof fan
export function fan(R) {
  const g = new THREE.Group(); R.add(g); const al = new THREE.MeshStandardMaterial({ color: '#dfe4e6', metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3, side: THREE.DoubleSide }), dk = std('#3a3632', { metalness: 0.5, roughness: 0.5 }); rbox(1.3, 0.08, 1.4, 0.02, dk, 0, 0.04, 0, g); mesh(new THREE.CylinderGeometry(0.56, 0.5, 0.5, 48, 1, true), al, 0, 0.33, 0, g); cyl(0.6, 0.6, 0.05, al, 0, 0.11, 0, g, 48); const rim = mesh(new THREE.TorusGeometry(0.57, 0.035, 10, 48), al, 0, 0.58, 0, g); rim.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; rbox(0.05, 0.46, 0.05, 0.015, al, Math.cos(a) * 0.565, 0.34, Math.sin(a) * 0.565, g); } cyl(0.5, 0.5, 0.02, std('#1a1612'), 0, 0.2, 0, g, 40);
  const b = g.blades = new THREE.Group(); b.position.y = 0.46; g.add(b); for (let i = 0; i < 5; i++) { const h = new THREE.Group(); b.add(h); const s = rbox(0.42, 0.015, 0.2, 0.006, std('#e0852c', { metalness: 0.4, roughness: 0.4 }), 0.27, 0, 0, h); s.rotation.x = 0.5; h.rotation.y = i / 5 * 6.283; } cyl(0.1, 0.12, 0.12, std('#d84a2a', { roughness: 0.35 }), 0, 0.02, 0, b);
  for (const r of [0.18, 0.31, 0.44, 0.55]) { const t = mesh(new THREE.TorusGeometry(r, 0.008, 6, 40), dk, 0, 0.61, 0, g); t.rotation.x = Math.PI / 2; } for (let i = 0; i < 4; i++) { const q = box(1.12, 0.012, 0.016, dk, 0, 0.615, 0, g); q.rotation.y = i * Math.PI / 4; } rbox(0.34, 0.2, 0.02, 0.01, std('#f4c22a'), 0.2, 0.34, 0.56, g).rotation.y = 0.36; return g;
}
// ---- the portrait: an oil painting; its eyes are cut out later (holes at EYES, in painting metres)
export const PT = { w: 0.95, h: 1.2, x: -0.03, y: 1.62, z: -0.98 }, EYES = [[-0.085, 0.16], [0.085, 0.16]];
export function portrait(R) {
  const g = new THREE.Group(); g.position.set(PT.x, PT.y, PT.z); g.rotation.y = -Math.PI / 2; R.add(g);
  const paint = (eyes) => ctex(950, 1200, (c, w, h) => { const X = (x) => w / 2 + x * 1000, Y = (y) => h / 2 - y * 1000; const bg = c.createRadialGradient(w / 2, h * 0.36, 60, w / 2, h / 2, 760); bg.addColorStop(0, '#4f8f5c'); bg.addColorStop(0.6, '#2e6a48'); bg.addColorStop(1, '#153c2c'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { c.strokeStyle = `rgba(${hash(i) < 0.5 ? '160,210,130' : '10,40,24'},${0.05 + 0.1 * hash(i * 3)})`; c.lineWidth = 3 + 6 * hash(i * 5); const x = hash(i * 7) * w, y = hash(i * 11) * h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20, y - 14, x + 34, y + 12 * hash(i)); c.stroke(); }
    const el = (x, y, rx, ry, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(X(x), Y(y), rx * 1000, ry * 1000, rot, 0, 7); c.fill(); };
    el(0, 0.17, 0.235, 0.3, '#3a1c0c'); el(0, 0.05, 0.25, 0.24, '#3a1c0c');
    c.fillStyle = '#b8241c'; c.beginPath(); c.moveTo(X(-0.475), Y(-0.6)); c.quadraticCurveTo(X(-0.42), Y(-0.25), X(-0.12), Y(-0.2)); c.lineTo(X(0.12), Y(-0.2)); c.quadraticCurveTo(X(0.42), Y(-0.25), X(0.475), Y(-0.6)); c.fill();
    for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${hash(i) < 0.5 ? '255,120,80' : '70,6,10'},.22)`; c.lineWidth = 4 + 5 * hash(i); const x = X(-0.4 + 0.8 * hash(i * 3)), y = Y(-0.3 - 0.3 * hash(i * 5)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30 * (hash(i * 9) - 0.5), y + 60); c.stroke(); }
    const sk = c.createRadialGradient(X(-0.05), Y(0.2), 20, X(0), Y(0.1), 260); sk.addColorStop(0, '#ffe4c0'); sk.addColorStop(0.6, '#f2c596'); sk.addColorStop(1, '#cf8f5e'); c.fillStyle = sk; c.beginPath(); c.moveTo(X(-0.085), Y(-0.05)); c.lineTo(X(-0.13), Y(-0.26)); c.quadraticCurveTo(X(0), Y(-0.4), X(0.13), Y(-0.26)); c.lineTo(X(0.085), Y(-0.05)); c.fill(); c.beginPath(); c.ellipse(X(0), Y(0.12), 165, 215, 0, 0, 7); c.fill();
    el(0, 0.335, 0.155, 0.07, '#3a1c0c'); el(-0.15, 0.2, 0.035, 0.15, '#3a1c0c', 0.15); el(0.15, 0.2, 0.035, 0.15, '#3a1c0c', -0.15); el(-0.07, 0.34, 0.06, 0.012, 'rgba(160,90,40,.6)', -0.3);
    for (const s of [-1, 1]) { el(s * 0.1, 0.03, 0.045, 0.032, 'rgba(232,110,80,.4)'); c.strokeStyle = '#4a240e'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(s * 0.035), Y(0.225)); c.quadraticCurveTo(X(s * 0.09), Y(0.262), X(s * 0.14), Y(0.222)); c.stroke(); }
    c.strokeStyle = 'rgba(150,80,40,.8)'; c.lineWidth = 7; c.beginPath(); c.moveTo(X(0.012), Y(0.15)); c.quadraticCurveTo(X(0.035), Y(0.07), X(-0.005), Y(0.062)); c.stroke(); c.fillStyle = '#b8342a'; c.beginPath(); c.moveTo(X(-0.06), Y(-0.012)); c.quadraticCurveTo(X(0), Y(0.012), X(0.06), Y(-0.008)); c.quadraticCurveTo(X(0), Y(-0.045), X(-0.06), Y(-0.012)); c.fill();
    for (let i = 0; i < 15; i++) { const a = -0.5 + i / 14; el(a * 0.24, -0.2 - 0.07 * Math.cos(a * 3), 0.015, 0.015, '#fff4dc'); }
    for (const [x, y] of EYES) { el(x, y, 0.052, 0.034, eyes === 'hole' ? '#0a0604' : '#fff8ec'); if (eyes === 'eye') { el(x, y, 0.028, 0.03, '#4a7a3a'); el(x, y, 0.014, 0.016, '#120a06'); el(x - 0.008, y + 0.01, 0.006, 0.006, '#fff'); } c.strokeStyle = '#2a1206'; c.lineWidth = 7; c.beginPath(); c.ellipse(X(x), Y(y), 54, 36, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); }
    for (let i = 0; i < 700; i++) { c.strokeStyle = `rgba(${hash(i) < 0.5 ? '255,240,200' : '40,20,0'},.05)`; c.lineWidth = 2 + 3 * hash(i * 2); const x = hash(i * 5) * w, y = hash(i * 3) * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26, y + 10); c.stroke(); } });
  const full = std('#fff', { map: paint('eye'), roughness: 0.55 }), cut = std('#fff', { map: paint('hole'), roughness: 0.55 }), cv = mesh(new THREE.PlaneGeometry(PT.w, PT.h), full, 0, 0, 0.03, g); cv.castShadow = false;
  const gm = std('#e0a93a', { metalness: 0.8, roughness: 0.32 }); const fr = (w, h, x, y) => { rbox(w, h, 0.08, 0.03, gm, x, y, 0.03, g); }; fr(PT.w + 0.2, 0.1, 0, PT.h / 2 + 0.05); fr(PT.w + 0.2, 0.1, 0, -PT.h / 2 - 0.05); fr(0.1, PT.h + 0.2, PT.w / 2 + 0.05, 0); fr(0.1, PT.h + 0.2, -PT.w / 2 - 0.05, 0); for (const x of [-1, 1]) for (const y of [-1, 1]) mesh(new THREE.SphereGeometry(0.07, 16, 12), gm, x * (PT.w / 2 + 0.05), y * (PT.h / 2 + 0.05), 0.05, g).scale.z = 0.6;
  g.cut = (k) => { cv.material = k ? cut : full; };
  // the peeping eyes: whites, pupils, lids
  g.eyes = EYES.map(([x, y]) => { const e = new THREE.Group(); e.position.set(x, y, 0.033); g.add(e); const wh = mesh(new THREE.CircleGeometry(0.05, 32), std('#fffaf0', { roughness: 0.3, emissive: '#fff4e0', emissiveIntensity: 0.12 }), 0, 0, 0, e); wh.scale.y = 0.66; wh.castShadow = false; const p = new THREE.Group(); e.add(p); for (const [r, c, z] of [[0.026, '#4a86c8', 0.0015], [0.014, '#0c0806', 0.003]]) mesh(new THREE.CircleGeometry(r, 24), std(c, { roughness: 0.2 }), 0, 0, z, p).castShadow = false; mesh(new THREE.CircleGeometry(0.006, 12), new THREE.MeshBasicMaterial({ color: '#fff' }), -0.008, 0.009, 0.0045, p).castShadow = false; const l = mesh(new THREE.CircleGeometry(0.053, 32), std('#f0c8a0'), 0, 0, 0.007, e); l.scale.y = 0.68; l.castShadow = false; const ls = mesh(new THREE.PlaneGeometry(0.1, 0.007), std('#2a1206'), 0, -0.012, 0.009, e); ls.castShadow = false; e.p = p; e.l = l; e.ls = ls; return e; });
  g.peep = (on, gx = 0, blink = false) => g.eyes.forEach((e) => { e.visible = on; e.p.position.x = gx * 0.02; e.l.visible = e.ls.visible = blink; });
  // the one-way glass: mirrored lenses
  g.glass = EYES.map(([x, y]) => { const m = mesh(new THREE.CircleGeometry(0.052, 32), new THREE.MeshStandardMaterial({ color: '#9fd4ff', metalness: 0.9, roughness: 0.08, envMapIntensity: 1.8, emissive: '#3a78b8', emissiveIntensity: 0.35 }), x, y, 0.036, g); m.scale.y = 0.68; m.castShadow = false; const s = mesh(new THREE.PlaneGeometry(0.012, 0.05), new THREE.MeshBasicMaterial({ color: '#fff' }), -0.015, 0, 0.002, m); s.rotation.z = -0.5; s.castShadow = false; return m; });
  // the cut-out eyes that drop
  g.chips = EYES.map(([x, y]) => { const e = new THREE.Group(); g.add(e); const a = mesh(new THREE.CircleGeometry(0.052, 24), std('#fff8ec', { side: THREE.DoubleSide }), 0, 0, 0, e); a.scale.y = 0.66; mesh(new THREE.CircleGeometry(0.026, 20), std('#4a7a3a'), 0, 0, 0.002, e); mesh(new THREE.CircleGeometry(0.013, 20), std('#120a06'), 0, 0, 0.004, e); e.home = v3(x, y, 0.045); return e; });
  return g;
}
// the kindergarten photo
export function photo(R) {
  const g = new THREE.Group(); R.add(g); const t = ctex(800, 560, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#8fd0ff'); s.addColorStop(1, '#ffe9bc'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.fillStyle = '#6ab84a'; c.fillRect(0, 400, w, 160); c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(700, 90, 54, 0, 7); c.fill(); c.fillStyle = '#d8502c'; c.fillRect(60, 190, 190, 215); c.fillStyle = '#8a3a20'; c.beginPath(); c.moveTo(36, 190); c.lineTo(155, 90); c.lineTo(274, 190); c.fill(); c.fillStyle = '#fff4d8'; c.fillRect(125, 300, 60, 105); c.font = '900 34px ITTInter, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('ABC', 155, 250);
    for (const [x, hair, dress, long] of [[360, '#f2c23a', '#d8302a', 0], [560, '#4a2a16', '#7a3cc8', 1]]) { c.fillStyle = dress; c.beginPath(); c.moveTo(x - 34, 300); c.lineTo(x + 34, 300); c.lineTo(x + 70, 440); c.lineTo(x - 70, 440); c.fill(); c.fillStyle = '#f2c79a'; c.fillRect(x - 34, 440, 22, 60); c.fillRect(x + 12, 440, 22, 60); c.fillStyle = hair; if (long) c.fillRect(x - 82, 200, 164, 150); else for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * 92, 230, 28, 56, q * -0.4, 0, 7); c.fill(); } c.beginPath(); c.arc(x, 205, 82, 0, 7); c.fill(); c.fillStyle = '#f2c79a'; c.beginPath(); c.arc(x, 225, 66, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.arc(x, 190, 64, Math.PI, 0); c.fill(); c.fillStyle = '#1a0d06'; for (const q of [-24, 24]) { c.beginPath(); c.arc(x + q, 224, 8, 0, 7); c.fill(); } c.strokeStyle = '#8a2a1c'; c.lineWidth = 7; c.beginPath(); c.arc(x, 236, 30, 0.3, Math.PI - 0.3); c.stroke(); c.fillStyle = 'rgba(255,110,90,.5)'; for (const q of [-40, 40]) { c.beginPath(); c.arc(x + q, 246, 12, 0, 7); c.fill(); } }
    c.strokeStyle = '#f2c79a'; c.lineWidth = 22; c.lineCap = 'round'; c.beginPath(); c.moveTo(398, 330); c.lineTo(460, 378); c.lineTo(522, 330); c.stroke(); c.fillStyle = '#ff4a6a'; c.beginPath(); c.moveTo(460, 150); c.bezierCurveTo(400, 100, 420, 50, 460, 80); c.bezierCurveTo(500, 50, 520, 100, 460, 150); c.fill(); c.font = '900 56px ITTInter, sans-serif'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.strokeText('BFFs  KINDERGARTEN', w / 2, 546); c.fillStyle = '#b8324a'; c.fillText('BFFs  KINDERGARTEN', w / 2, 546); });
  mesh(new THREE.PlaneGeometry(0.8, 0.56), std('#fff', { map: t, roughness: 0.5 }), 0, 0, 0.03, g).castShadow = false; const gm = std('#e0a93a', { metalness: 0.8, roughness: 0.32 }); for (const [w, h, x, y] of [[0.94, 0.07, 0, 0.315], [0.94, 0.07, 0, -0.315], [0.07, 0.7, 0.435, 0], [0.07, 0.7, -0.435, 0]]) rbox(w, h, 0.06, 0.02, gm, x, y, 0.025, g); return g;
}
export function phone(R) { const g = new THREE.Group(); R.add(g); rbox(0.13, 0.26, 0.018, 0.008, std('#ff6aa0', { roughness: 0.3 }), 0, 0, 0, g); box(0.115, 0.24, 0.002, std('#14100e', { roughness: 0.1 }), 0, 0, 0.01, g); for (const y of [0.09, 0.05]) { const l = cyl(0.016, 0.016, 0.01, std('#111'), -0.035, y, -0.012, g); l.rotation.x = Math.PI / 2; } const r = cyl(0.012, 0.012, 0.008, new THREE.MeshBasicMaterial({ color: '#ff2a1e' }), 0.03, 0.09, -0.012, g); r.rotation.x = Math.PI / 2; return g; }
export function sledge(R) { const g = new THREE.Group(); R.add(g); cyl(0.022, 0.026, 0.8, std('#a86c34'), 0, 0.15, 0, g, 12); rbox(0.13, 0.13, 0.32, 0.02, std('#5a5e64', { metalness: 0.75, roughness: 0.35 }), 0, 0.55, 0, g); return g; }
export function drill(R) { const g = new THREE.Group(); R.add(g); rbox(0.09, 0.1, 0.22, 0.03, std('#f2b822', { roughness: 0.4 }), 0, 0, 0, g); rbox(0.06, 0.17, 0.08, 0.02, std('#2a2622'), 0, -0.12, -0.05, g); rbox(0.09, 0.05, 0.13, 0.015, std('#f2b822'), 0, -0.22, -0.04, g); cyl(0.012, 0.03, 0.08, std('#444'), 0, 0, 0.14, g).rotation.x = Math.PI / 2; cyl(0.006, 0.008, 0.12, CHROME, 0, 0, 0.22, g).rotation.x = Math.PI / 2; return g; }
export function knife(R) { const g = new THREE.Group(); R.add(g); rbox(0.045, 0.045, 0.17, 0.015, std('#f2b822'), 0, 0, -0.05, g); box(0.03, 0.006, 0.09, CHROME, 0, 0, 0.07, g); return g; }
