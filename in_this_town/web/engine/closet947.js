// ep947 (remake of Skit Happens 3D's "Wake up, someone's in the closet!", YouTube Short 8uU4t4WPFRU): the kids' bedroom.
// Metres, under one group scaled by S = 3.4. Floor y = 0. Back wall (the picture wall) z = -2.75, the wardrobe wall x = +3.6,
// the shelf wall z = +3.6, the left wall x = -3.6. Two beds along x, heads at x = -2: the kid's bed (BED1) against the picture
// wall, the sibling's bed (BED2, the POV) across the rainbow rug. The wardrobe faces -x; its +z door (hinge at z = 0.4) opens.
//   room(R, { eggs }) -> O { ward (.open(k)), bed1, bed2, ... }
import * as THREE from 'three';
import { std, mesh, box, rbox, cyl, ctex, CHROME, hash } from './fridge993.js';

const PI = Math.PI;
export const ROOM = { x0: -3.6, x1: 3.6, z0: -2.75, z1: 3.6, H: 2.8 };
export const BED1 = { x: -1.0, z: -1.95 }, BED2 = { x: -1.0, z: 0.95 }, BEDL = 2.0, BEDW = 1.05, MATT = 0.56, RAIL = 0.27;
export const WARD = { x: 2.95, z0: -2.0, z1: 0.4, H: 2.5, D: 0.62 };
const noCast = (m) => { m.castShadow = false; return m; };

// ---- textures
const greyPlanks = () => ctex(1024, 1024, (c, w, h) => {
  const n = 8;
  for (let r = 0; r < n; r++) {
    const y = r * h / n, off = hash(r * 7) * w;
    for (let k = 0; k < 3; k++) { const x = (off + k * w / 3) % w, s = hash(r * 11 + k); for (const q of [0, -w]) { c.fillStyle = `hsl(${28 + 6 * s},${6 + 4 * s}%,${44 + 9 * (s - 0.5)}%)`; c.fillRect(x + q, y, w / 3, h / n); c.fillStyle = 'rgba(30,26,22,.55)'; c.fillRect(x + q, y, 3, h / n); } }
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${hash(i) > 0.5 ? '235,228,220' : '40,34,30'},${0.06 + 0.1 * hash(i + r)})`; c.lineWidth = 1.5 + 2 * hash(i * 3); c.beginPath(); const yy = y + hash(i * 3 + r) * h / n, x = hash(i * 5 + r) * w; c.moveTo(x, yy); c.bezierCurveTo(x + 80, yy + 5, x + 160, yy - 5, x + 260, yy); c.stroke(); }
    c.fillStyle = 'rgba(28,24,20,.6)'; c.fillRect(0, y, w, 3);
  }
}, [1, 1]);
const plaster = (col, rough = 0.85) => { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.25)'; c.fillRect(hash(i) * w, hash(i * 2.3) * h, 2, 2); } }, [3, 3]); return std(col, { map: t, bumpMap: t, bumpScale: 0.6, roughness: rough }); };
export const RAINBOW = ['#e8262a', '#f2672a', '#f7b733', '#f5e04a', '#2c2c38', '#3ab04a', '#f2f2ec', '#2a7de0', '#1e3ea8', '#7a3cc8', '#d63a8e', '#9aa0a8', '#e8262a', '#f2f2ec', '#f2672a', '#2a7de0', '#f7b733', '#3a3a44', '#d63a8e', '#5ec0f0'];
const fuzz = (c, w, h, n, a = 0.12) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; const x = hash(i * 1.7) * w, y = hash(i * 2.9) * h; c.fillRect(x, y, 1 + 2 * hash(i * 4.1), 1 + 3 * hash(i * 5.3)); } };
// stripes run along v (the rug's long side); the canvas is the rug's top face
const rainbowTex = () => ctex(1024, 1024, (c, w, h) => { const n = 42; for (let i = 0; i < n; i++) { c.fillStyle = RAINBOW[(i * 7) % RAINBOW.length]; c.fillRect(i * w / n, 0, w / n + 1, h); } fuzz(c, w, h, 90000, 0.16); });
const chevronTex = () => ctex(512, 512, (c, w, h) => { c.fillStyle = '#d8dadc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2b30'; c.lineWidth = 16; for (let y = -64; y < h + 64; y += 64) { c.beginPath(); for (let x = 0; x <= w; x += 64) c.lineTo(x, y + ((x / 64) % 2 ? 32 : 0)); c.stroke(); } c.strokeStyle = '#8c8f96'; c.lineWidth = 6; for (let y = -32; y < h + 64; y += 64) { c.beginPath(); for (let x = 0; x <= w; x += 64) c.lineTo(x, y + ((x / 64) % 2 ? 32 : 0)); c.stroke(); } fuzz(c, w, h, 30000, 0.1); }, [2, 2]);
const cityTex = () => ctex(640, 420, (c, w, h) => {   // a black-and-white photo looking up between towers
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 300); g.addColorStop(0, '#f4f4f4'); g.addColorStop(1, '#b8b8b8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.2, b = a + 0.32 + 0.1 * hash(i); c.fillStyle = ['#1a1a1a', '#3a3a3a', '#2a2a2a', '#555'][i % 4]; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 60, h / 2 + Math.sin(a) * 60); c.lineTo(w / 2 + Math.cos(a) * 520, h / 2 + Math.sin(a) * 520); c.lineTo(w / 2 + Math.cos(b) * 520, h / 2 + Math.sin(b) * 520); c.lineTo(w / 2 + Math.cos(b) * 70, h / 2 + Math.sin(b) * 70); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let k = 1; k < 12; k++) { const r = 70 + k * 38; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); c.lineTo(w / 2 + Math.cos(b) * r, h / 2 + Math.sin(b) * r); c.stroke(); } }
  c.fillStyle = '#222'; c.beginPath(); c.moveTo(250, 200); c.lineTo(300, 190); c.lineTo(310, 196); c.lineTo(262, 208); c.fill();
});
const text = (s, w, h, bg, fg, px) => ctex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); });
const pic = (w, h, t, x, y, z, ry, par, fr = '#e8e8ea', mat = 0.06) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); rbox(w + 2 * mat + 0.06, h + 2 * mat + 0.06, 0.04, 0.008, std(fr, { roughness: 0.4 }), 0, 0, 0.02, g); box(w + 2 * mat, h + 2 * mat, 0.01, std('#fbfbf8'), 0, 0, 0.042, g); mesh(new THREE.PlaneGeometry(w, h), std('#fff', { map: t, roughness: 0.55 }), 0, 0, 0.048, g); return g; };

// ---- furniture
// a dark-wood bed along +x (head at x = -l/2), w along z; square posts with knob caps, a blue blanket, a grey pillow
export function bed(w = BEDW, l = BEDL) {
  const g = new THREE.Group(), grain = ctex(256, 256, (c, W, H) => { c.fillStyle = '#4a2c1c'; c.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { c.strokeStyle = `rgba(${hash(i) > 0.5 ? '120,80,50' : '20,10,6'},${0.15 + 0.2 * hash(i * 3)})`; c.lineWidth = 1 + 2 * hash(i * 7); c.beginPath(); const y = hash(i * 5) * H; c.moveTo(0, y); c.bezierCurveTo(80, y + 6, 160, y - 6, 256, y + 2); c.stroke(); } }, [1, 1]);
  const wm = std('#fff', { map: grain, roughness: 0.55 }), dk = std('#2a1a10', { roughness: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const hh = sx < 0 ? 1.05 : 0.78; rbox(0.11, hh, 0.11, 0.015, wm, sx * (l / 2 - 0.055), hh / 2, sz * (w / 2 - 0.055), g); rbox(0.14, 0.06, 0.14, 0.02, wm, sx * (l / 2 - 0.055), hh + 0.03, sz * (w / 2 - 0.055), g); mesh(new THREE.SphereGeometry(0.06, 16, 10), wm, sx * (l / 2 - 0.055), hh + 0.08, sz * (w / 2 - 0.055), g).scale.y = 0.8; }
  for (const sz of [-1, 1]) rbox(l - 0.1, 0.16, 0.06, 0.01, wm, 0, RAIL + 0.08, sz * (w / 2 - 0.04), g);
  for (const sx of [-1, 1]) rbox(0.06, 0.16, w - 0.1, 0.01, wm, sx * (l / 2 - 0.04), RAIL + 0.08, 0, g);
  rbox(0.05, 0.5, w - 0.12, 0.01, wm, -l / 2 + 0.04, 0.72, 0, g); rbox(0.05, 0.24, w - 0.12, 0.01, wm, l / 2 - 0.04, 0.5, 0, g);
  for (let i = 0; i < 9; i++) box(0.09, 0.025, w - 0.14, dk, -l / 2 + 0.15 + i * (l - 0.3) / 8, RAIL + 0.03, 0, g);   // slats (seen from under the bed)
  box(l - 0.14, 0.05, 0.08, dk, 0, RAIL - 0.005, 0, g);
  const sheet = ctex(256, 256, (c) => { c.fillStyle = '#f0f0f0'; c.fillRect(0, 0, 256, 256); fuzz(c, 256, 256, 20000, 0.08); }, [3, 3]);
  rbox(l - 0.12, 0.2, w - 0.1, 0.05, std('#e8e4dc', { map: sheet, roughness: 0.9 }), 0, RAIL + 0.2, 0, g);
  const bl = std('#3f6f8c', { map: sheet, bumpMap: sheet, bumpScale: 1.5, roughness: 0.95 });
  g.blanket = rbox(l * 0.72, 0.07, w + 0.03, 0.03, bl, l * 0.12, MATT - 0.02, 0, g);
  for (const sz of [-1, 1]) rbox(l * 0.72, 0.2, 0.025, 0.01, bl, l * 0.12, MATT - 0.12, sz * (w / 2 + 0.02), g);
  g.pillow = mesh(new THREE.SphereGeometry(0.5, 28, 16), std('#8a8e96', { roughness: 0.95 }), -l / 2 + 0.3, MATT + 0.04, 0, g); g.pillow.scale.set(0.38, 0.13, w * 0.8);
  return g;
}
export function nightstand() {
  const g = new THREE.Group(), m = std('#5a3a26', { roughness: 0.6 }); rbox(0.46, 0.55, 0.42, 0.02, m, 0, 0.3, 0, g); for (const y of [0.18, 0.42]) { box(0.42, 0.2, 0.01, std('#6e4a32'), 0.0, y, 0.21, g); rbox(0.12, 0.02, 0.02, 0.006, CHROME, 0, y, 0.225, g); }
  for (const y of [0, 1]) rbox(0.04, 0.04, 0.04, 0.01, m, 0, 0.02, 0, g);
  [['#d8261e', 0.06], ['#2a6ed8', 0.04], ['#f2c12e', 0.035]].reduce((y, [c, h]) => { rbox(0.24, h, 0.18, 0.006, std(c), -0.06, y + h / 2, 0, g); return y + h; }, 0.575);
  cyl(0.06, 0.05, 0.1, std('#f4efe6'), 0.12, 0.63, 0, g, 16); for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#3e9a36'), 0.12 + 0.04 * Math.cos(i), 0.72 + 0.03 * hash(i), 0.04 * Math.sin(i * 2), g); l.scale.set(0.4, 1.4, 0.2); l.rotation.set(0.5 * Math.sin(i), i, 0.6 * Math.cos(i)); }
  return g;
}
// the wardrobe: light blue, three panels; local x = out of the wall (front at x = 0 facing -x), z across. door(k) opens the +z panel
export function wardrobe() {
  const g = new THREE.Group(), b = std('#9fbcd2', { roughness: 0.5 }), fr = std('#e9eef2', { roughness: 0.45 }), inn = std('#3c4048', { roughness: 0.8 }), W = WARD.z1 - WARD.z0, D = WARD.D, H = WARD.H, zc = (WARD.z0 + WARD.z1) / 2;
  box(D, 0.08, W, fr, D / 2, 0.04, zc, g); box(D, 0.08, W, fr, D / 2, H, zc, g); for (const z of [WARD.z0, WARD.z1]) box(D, H, 0.04, fr, D / 2, H / 2, z, g); box(0.04, H, W, inn, D - 0.02, H / 2, zc, g);
  noCast(box(D - 0.05, 0.03, W - 0.1, inn, D / 2, 1.85, zc, g)); cyl(0.015, 0.015, 0.78, CHROME, D / 2, 1.75, 0.0, g, 10).rotation.x = PI / 2;
  ['#d84a3a', '#3a74c8', '#f0c23a', '#2e9a5a'].forEach((c, i) => { const h = new THREE.Group(); h.position.set(D / 2, 1.75, -0.28 + i * 0.17); g.add(h); mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 16, PI), CHROME, 0, 0.0, 0, h).rotation.y = PI / 2; rbox(0.36, 0.55, 0.05, 0.02, std(c, { roughness: 0.9 }), 0, -0.3, 0, h).rotation.y = PI / 2; });
  rbox(0.4, 0.22, 0.3, 0.03, std('#b8743a'), D / 2, 0.15, 0.0, g);
  g.panels = [];
  for (let i = 0; i < 3; i++) { const z0 = WARD.z0 + i * W / 3, z1 = z0 + W / 3; if (i < 2) { rbox(0.04, H - 0.1, W / 3 - 0.012, 0.008, b, -0.02, H / 2, (z0 + z1) / 2, g); rbox(0.02, 0.4, 0.02, 0.006, CHROME, -0.045, 1.2, i ? z0 + 0.06 : z1 - 0.06, g); } }
  const p = new THREE.Group(); p.position.set(-0.02, 0, WARD.z1); g.add(p); const zl = -W / 3;
  rbox(0.04, H - 0.1, W / 3 - 0.012, 0.008, b, 0, H / 2, zl / 2, p); rbox(0.02, 0.4, 0.02, 0.006, CHROME, -0.025, 1.2, zl + 0.06, p); rbox(0.02, 0.4, 0.02, 0.006, CHROME, 0.025, 1.2, zl + 0.06, p);
  g.door = p; g.open = (k) => { p.rotation.y = 1.75 * k; };
  return g;
}
function partition(par) {   // the slatted screen at the foot of the kid's bed: x = 0.95, z -2.75..-1.2
  const g = new THREE.Group(); g.position.set(0.95, 0, 0); par.add(g); const fr = std('#cdd2d8', { roughness: 0.4, metalness: 0.2 }), sl = std('#1a1b1f', { roughness: 0.5 }), z0 = -2.72, z1 = -1.2, h = 2.62;
  for (const z of [z0, z1]) rbox(0.09, h, 0.09, 0.01, fr, 0, h / 2, z, g); rbox(0.09, 0.09, z1 - z0, 0.01, fr, 0, h, (z0 + z1) / 2, g); rbox(0.09, 0.06, z1 - z0, 0.01, fr, 0, 0.03, (z0 + z1) / 2, g);
  for (let z = z0 + 0.14; z < z1 - 0.05; z += 0.15) rbox(0.05, h - 0.1, 0.05, 0.008, sl, 0, h / 2, z, g);
  return g;
}
function blinds(par, x0, x1, y0, y1, z) {   // red vertical blinds in a white frame
  const fr = std('#eef0f2'); box(x1 - x0 + 0.12, 0.08, 0.06, fr, (x0 + x1) / 2, y1 + 0.04, z, par); box(x1 - x0 + 0.12, 0.05, 0.08, fr, (x0 + x1) / 2, y0 - 0.02, z, par);
  const sky = std('#fff4dc', { emissive: '#ffe2b0', emissiveIntensity: 0.9 }); noCast(box(x1 - x0, y1 - y0, 0.01, sky, (x0 + x1) / 2, (y0 + y1) / 2, z - 0.03, par));
  const rm = std('#c8221e', { roughness: 0.7 }); for (let x = x0 + 0.05; x < x1; x += 0.1) { const s = box(0.085, y1 - y0 - 0.06, 0.01, rm, x, (y0 + y1) / 2, z + 0.04, par); s.rotation.y = 0.5; }
}
function shelves(par, x, z, ry) {   // white wall shelving with books and toys, the source's background
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g); const w = std('#f2f2f0', { roughness: 0.45 });
  for (const sx of [-0.6, 0.6]) rbox(0.03, 2.0, 0.03, 0.005, w, sx, 1.0, 0.0, g);
  for (let i = 0; i < 5; i++) { const y = 0.45 + i * 0.36; rbox(1.25, 0.03, 0.26, 0.006, w, 0, y, 0.13, g); let xx = -0.56; for (let k = 0; k < 7 && xx < 0.5; k++) { const bw = 0.04 + 0.05 * hash(i * 9 + k), bh = 0.16 + 0.09 * hash(i * 5 + k); if (hash(i * 3 + k * 7) > 0.78) { xx += bw + 0.06; continue; } rbox(bw, bh, 0.17, 0.006, std(['#d8261e', '#2a6ed8', '#f2c12e', '#3e9a36', '#f2f2ec', '#e86a2a', '#7a3cc8'][(i * 3 + k) % 7]), xx + bw / 2, y + bh / 2 + 0.015, 0.14, g); xx += bw + 0.01; } }
  return g;
}

export function room(R, { eggs = [] } = {}) {
  const O = {}, { x0, x1, z0, z1, H } = ROOM, up = new THREE.Group(); R.add(up); O.up = up;
  const terra = plaster('#b4613e'), sage = plaster('#7f8c86'), trim = std('#d8dadc', { roughness: 0.4 });
  { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 2.4, uv.getY(i) * (z1 - z0) / 2.4); const m = noCast(mesh(g, std('#fff', { map: greyPlanks(), roughness: 0.55 }), (x0 + x1) / 2, 0, (z0 + z1) / 2, up)); m.rotation.x = -PI / 2; }
  // walls (inner faces) + trims
  const wall = (w, h, m, x, y, z, ry) => { const p = noCast(mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, up)); p.rotation.y = ry; return p; };
  wall(x1 - x0, H, terra, (x0 + x1) / 2, H / 2, z0, 0); wall(z1 - z0, H, terra, x1, H / 2, (z0 + z1) / 2, -PI / 2); wall(z1 - z0, H, terra, x0, H / 2, (z0 + z1) / 2, PI / 2); wall(x1 - x0, H, sage, (x0 + x1) / 2, H / 2, z1, PI);
  for (const [w, x, z, ry] of [[x1 - x0, (x0 + x1) / 2, z0, 0], [z1 - z0, x1, (z0 + z1) / 2, -PI / 2], [z1 - z0, x0, (z0 + z1) / 2, PI / 2], [x1 - x0, (x0 + x1) / 2, z1, PI]]) {
    const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; up.add(f); noCast(box(w, 0.1, 0.03, trim, 0, 0.05, 0.015, f)); noCast(box(w, 0.14, 0.03, trim, 0, H - 0.07, 0.015, f)); }
  // the ceiling: dark, with warm round downlights
  noCast(box(x1 - x0, 0.04, z1 - z0, std('#26262b', { roughness: 0.9 }), (x0 + x1) / 2, H + 0.02, (z0 + z1) / 2, up)).receiveShadow = false;
  O.downlights = []; for (const [x, z] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.9], [1.6, 1.9], [0, 0.4]]) { noCast(cyl(0.09, 0.09, 0.02, std('#fff3dc', { emissive: '#ffd9a0', emissiveIntensity: 2.2 }), x, H - 0.005, z, up, 24)); noCast(mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24), CHROME, x, H - 0.01, z, up)).rotation.x = PI / 2; O.downlights.push([x, z]); }
  // rugs
  { const g = new THREE.PlaneGeometry(4.0, 3.0), m = noCast(mesh(g, std('#fff', { map: rainbowTex(), roughness: 1 }), -0.8, 0.026, 0.4, up)); m.rotation.x = -PI / 2; m.rotation.z = PI / 2; noCast(rbox(3.04, 0.02, 4.04, 0.008, std('#2a2a30'), -0.8, 0.008, 0.4, up)); }
  { const m = noCast(mesh(new THREE.PlaneGeometry(1.1, 2.4), std('#fff', { map: chevronTex(), roughness: 1 }), 2.35, 0.012, -0.75, up)); m.rotation.x = -PI / 2; }
  // the beds, nightstands, the photo
  O.bed1 = bed(); O.bed1.position.set(BED1.x, 0, BED1.z); up.add(O.bed1);
  O.bed2 = bed(); O.bed2.position.set(BED2.x, 0, BED2.z); up.add(O.bed2);
  for (const z of [-2.3, 1.2]) { const n = nightstand(); n.position.set(-2.55, 0, z); n.rotation.y = PI / 2; up.add(n); }
  pic(1.0, 0.66, cityTex(), -1.0, 1.7, z0 + 0.005, 0, up, '#dcdde0');
  partition(up);
  blinds(up, 1.35, 3.25, 0.75, 2.35, z0 + 0.02);
  O.ward = wardrobe(); O.ward.position.set(WARD.x, 0, 0); up.add(O.ward);
  // the shelf wall (z = 3.6) and the left wall: what the POV sees from under the bed
  shelves(up, 1.15, z1 - 0.02, PI); shelves(up, -2.4, z1 - 0.02, PI);
  for (let i = 0; i < 9; i++) cyl(0.018, 0.018, 0.95, std('#f2f2f0'), -0.9 + i * 0.13, 0.48, z1 - 0.35, up, 8); rbox(1.2, 0.05, 0.06, 0.01, std('#f2f2f0'), -0.38, 0.97, z1 - 0.35, up);   // a low white rail (the source's stair rail)
  O.eggs = eggs.map((t, i) => pic(0.42, 0.42, t, -3.59, 1.6, 2.3 - i * 0.6, PI / 2, up, '#222', 0.03)); pic(0.5, 0.16, text('TOY FAN TV', 300, 96, '#ffcf2e', '#1a1420', 46), -3.59, 2.12, 2.0, PI / 2, up, '#222', 0.02);
  pic(0.6, 0.42, ctex(300, 210, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5ab4f0'); g.addColorStop(1, '#ffd08a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#f7a21e'; c.beginPath(); c.arc(220, 70, 30, 0, 7); c.fill(); for (const [x, r, k] of [[70, 110, '#4aa05a'], [220, 120, '#2e8a4a']]) { c.fillStyle = k; c.beginPath(); c.arc(x, h + 50, r, 0, 7); c.fill(); } }), x1 - 0.005, 1.65, -2.35, -PI / 2, up, '#222', 0.03);
  return O;
}
