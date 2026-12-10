// ep1014 (remake of BMuMAnimation's "Nurse, Wake Up! Something's at the Door!", YouTube Short RMRcyMHJSRM): the hospital ward.
// Metres, under one group scaled by S = 3.4 (ep947's room plan, so its poses carry over). Floor y = 0. Back wall (TV + headwall) z = -2.75,
// the door wall x = +3.6 (the door: z -1.15..-0.05, hinged at -1.15, opens into the room), the corridor opening in the z = +3.6 wall
// (x -2.7..1.9), the left wall x = -3.6. Two hospital beds along x, heads at x = -2: the nurse's (BED1) under the TV, the POV's (BED2).
// The corridor wraps round outside: x 3.6..5.6 and z 3.6..6.
//   room(R, { eggs }) -> O { door (.open(k)), downlights, corridorLights, bed1, bed2 }
import * as THREE from 'three';
import { std, mesh, box, rbox, cyl, ctex, CHROME, hash } from './fridge993.js';

const PI = Math.PI;
export const ROOM = { x0: -3.6, x1: 3.6, z0: -2.75, z1: 3.6, H: 2.8 };
export const BED1 = { x: -1.0, z: -1.95 }, BED2 = { x: -1.0, z: 0.95 }, BEDL = 2.0, BEDW = 1.05, MATT = 0.56, RAIL = 0.27;
export const DOOR = { x: 3.6, z0: -1.15, z1: -0.05, H: 2.12, OPEN: 1.6, HANDLE: 0.78 };
export const COR = { x1: 5.6, z1: 6.0, zS: -4.0 };
const noCast = (m) => { m.castShadow = false; return m; };
const fuzz = (c, w, h, n, a = 0.12) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; c.fillRect(hash(i * 1.7) * w, hash(i * 2.9) * h, 1 + 2 * hash(i * 4.1), 1 + 2 * hash(i * 5.3)); } };

// ---- textures
const tiles = (base, line, n = 4) => ctex(1024, 1024, (c, w, h) => {
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = hash(i * 13 + j * 7); c.fillStyle = base(s); c.fillRect(i * w / n, j * h / n, w / n, h / n); }
  fuzz(c, w, h, 40000, 0.05); c.strokeStyle = line; c.lineWidth = 5; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * w / n, 0); c.lineTo(i * w / n, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / n); c.lineTo(w, i * h / n); c.stroke(); }
  for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(255,255,255,${0.05 + 0.06 * hash(i)})`; c.lineWidth = 2 + 4 * hash(i * 3); c.beginPath(); const x = hash(i * 5) * w, y = hash(i * 7) * h; c.moveTo(x, y); c.lineTo(x + 120 * hash(i * 9), y + 60); c.stroke(); }
}, [1, 1]);
const plaster = (col, rough = 0.85) => { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.25)'; c.fillRect(hash(i) * w, hash(i * 2.3) * h, 2, 2); } }, [3, 3]); return std(col, { map: t, bumpMap: t, bumpScale: 0.5, roughness: rough }); };
const text = (s, w, h, bg, fg, px) => ctex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); });
const pic = (w, h, t, x, y, z, ry, par, fr = '#e8e8ea', mat = 0.06) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); rbox(w + 2 * mat + 0.06, h + 2 * mat + 0.06, 0.04, 0.008, std(fr, { roughness: 0.4 }), 0, 0, 0.02, g); box(w + 2 * mat, h + 2 * mat, 0.01, std('#fbfbf8'), 0, 0, 0.042, g); mesh(new THREE.PlaneGeometry(w, h), std('#fff', { map: t, roughness: 0.55 }), 0, 0, 0.048, g); return g; };
const nightCity = () => ctex(512, 512, (c, w, h) => {   // the window's night: a deep blue sky, warm lit windows in far towers
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c1a3a'); g.addColorStop(0.65, '#2a3c6a'); g.addColorStop(1, '#6a4a5a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * hash(i)})`; c.fillRect(hash(i * 3) * w, hash(i * 5) * h * 0.5, 2, 2); }
  c.fillStyle = '#f4ecd0'; c.beginPath(); c.arc(390, 90, 30, 0, 7); c.fill();
  for (let b = 0; b < 9; b++) { const x = b * 60 - 10 + 20 * hash(b), bw = 50 + 30 * hash(b * 3), top = h * (0.45 + 0.35 * hash(b * 7)); c.fillStyle = ['#141a2c', '#1c2238', '#101626'][b % 3]; c.fillRect(x, top, bw, h - top);
    for (let y = top + 10; y < h - 8; y += 16) for (let xx = x + 6; xx < x + bw - 8; xx += 12) if (hash(xx * 1.3 + y * 0.7) > 0.55) { c.fillStyle = hash(xx + y) > 0.3 ? '#ffc870' : '#fff0c0'; c.fillRect(xx, y, 6, 8); } }
});

// ---- furniture
// a hospital bed along +x (head at x = -l/2), w along z: a white steel frame on castors, a raised head panel, a perforated deck,
// side rails, a blue blanket and a white pillow. Same heights as ep947's bed (mattress top MATT, deck at RAIL).
export function bed(w = BEDW, l = BEDL, railSide = 0) {
  const g = new THREE.Group(), fr = std('#e8ecef', { metalness: 0.55, roughness: 0.3 }), pan = std('#d4dbe0', { roughness: 0.45 }), dk = std('#545a62', { metalness: 0.4, roughness: 0.6 }), blk = std('#202226', { roughness: 0.7 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // legs + castors
    const x = sx * (l / 2 - 0.08), z = sz * (w / 2 - 0.08); cyl(0.022, 0.022, RAIL - 0.09, fr, x, 0.09 + (RAIL - 0.09) / 2, z, g, 12);
    cyl(0.03, 0.03, 0.03, dk, x, 0.105, z, g, 12); const wh = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 18), blk, x + 0.03, 0.05, z, g); wh.rotation.x = PI / 2; mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 10), CHROME, x + 0.03, 0.05, z, g).rotation.x = PI / 2; }
  for (const sz of [-1, 1]) { const b = cyl(0.025, 0.025, l - 0.1, fr, 0, RAIL, sz * (w / 2 - 0.05), g, 12); b.rotation.z = PI / 2; }   // side tubes
  for (const sx of [-1, 1]) { const b = cyl(0.025, 0.025, w - 0.1, fr, sx * (l / 2 - 0.05), RAIL, 0, g, 12); b.rotation.x = PI / 2; }
  { const b = cyl(0.03, 0.03, l - 0.3, dk, 0, 0.16, 0, g, 12); b.rotation.z = PI / 2; } { const b = box(0.06, 0.08, 0.06, dk, 0, 0.21, 0, g); }   // the centre beam + lift
  // the deck: a perforated steel plate (what the POV sees from under the bed)
  const perf = ctex(256, 256, (c, W, H) => { c.fillStyle = '#9aa2aa'; c.fillRect(0, 0, W, H); c.fillStyle = '#3a3e44'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { c.beginPath(); c.arc(8 + i * 16, 8 + j * 16, 4, 0, 7); c.fill(); } }, [6, 3]);
  box(l - 0.12, 0.02, w - 0.1, std('#fff', { map: perf, metalness: 0.5, roughness: 0.5 }), 0, RAIL + 0.03, 0, g);
  // head + foot panels (white boards in steel frames)
  rbox(0.05, 0.62, w - 0.04, 0.02, pan, -l / 2 + 0.03, RAIL + 0.42, 0, g); rbox(0.05, 0.34, w - 0.04, 0.02, pan, l / 2 - 0.03, RAIL + 0.26, 0, g);
  for (const [x, h] of [[-l / 2 + 0.03, 0.66], [l / 2 - 0.03, 0.38]]) { const t = cyl(0.022, 0.022, w, fr, x, RAIL + h + 0.08, 0, g, 12); t.rotation.x = PI / 2; }
  // the mattress, a blue blanket with stripes, a white pillow
  const sheet = ctex(256, 256, (c) => { c.fillStyle = '#f0f0f0'; c.fillRect(0, 0, 256, 256); fuzz(c, 256, 256, 20000, 0.08); }, [3, 3]);
  rbox(l - 0.12, 0.2, w - 0.1, 0.05, std('#eceae4', { map: sheet, roughness: 0.9 }), 0, RAIL + 0.15, 0, g);
  const stripe = ctex(512, 256, (c, W, H) => { c.fillStyle = '#5c8fd0'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(20,40,90,.12)'; c.fillRect(0, i * H / 40, W, H / 80); } fuzz(c, W, H, 30000, 0.07); }, [2, 2]);
  const bl = std('#fff', { map: stripe, bumpMap: sheet, bumpScale: 1.2, roughness: 0.95 });
  g.blanket = rbox(l * 0.72, 0.07, w + 0.03, 0.03, bl, l * 0.12, MATT - 0.02, 0, g);
  for (const sz of [-1, 1]) rbox(l * 0.72, 0.2, 0.025, 0.01, bl, l * 0.12, MATT - 0.12, sz * (w / 2 + 0.02), g);
  g.pillow = mesh(new THREE.SphereGeometry(0.5, 28, 16), std('#f4f4f2', { roughness: 0.95 }), -l / 2 + 0.3, MATT + 0.04, 0, g); g.pillow.scale.set(0.38, 0.13, w * 0.8);
  // a folding side rail (on the railSide: +1 the +z side, -1 the -z side)
  if (railSide) { const z = railSide * (w / 2 + 0.05); for (const x of [-0.55, -0.05]) cyl(0.015, 0.015, 0.3, fr, x, RAIL + 0.32, z, g, 10); const t = cyl(0.02, 0.02, 0.7, fr, -0.3, RAIL + 0.47, z, g, 12); t.rotation.z = PI / 2; const t2 = cyl(0.015, 0.015, 0.6, fr, -0.3, RAIL + 0.32, z, g, 10); t2.rotation.z = PI / 2; }
  return g;
}
// a bedside cabinet with a jug, a cup and a get-well card
export function cabinet() {
  const g = new THREE.Group(), m = std('#e6dccb', { roughness: 0.5 }); rbox(0.46, 0.7, 0.42, 0.02, m, 0, 0.36, 0, g); rbox(0.42, 0.24, 0.01, 0.005, std('#c87a4a'), 0, 0.55, 0.21, g); rbox(0.12, 0.02, 0.02, 0.006, CHROME, 0, 0.55, 0.225, g); rbox(0.42, 0.3, 0.01, 0.005, std('#d8cdb8'), 0, 0.2, 0.21, g);
  cyl(0.05, 0.045, 0.16, std('#9fd0f0', { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75 }), -0.1, 0.8, 0, g, 16); cyl(0.035, 0.03, 0.08, std('#f2f2ee'), 0.06, 0.76, 0.05, g, 14);
  const card = box(0.12, 0.16, 0.005, std('#fff', { map: text('GET WELL', 256, 340, '#ffb6c8', '#c8264a', 44) }), 0.12, 0.8, -0.08, g); card.rotation.y = -0.4; card.rotation.x = -0.15;
  return g;
}
export function ivPole() {
  const g = new THREE.Group(), m = CHROME; cyl(0.012, 0.012, 1.9, m, 0, 0.98, 0, g, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, l = cyl(0.01, 0.01, 0.3, m, Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14, g, 8); l.rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3); mesh(new THREE.SphereGeometry(0.025, 10, 8), std('#222'), Math.cos(a) * 0.28, 0.025, Math.sin(a) * 0.28, g); }
  const hk = cyl(0.008, 0.008, 0.3, m, 0, 1.92, 0, g, 8); hk.rotation.z = PI / 2;
  const bag = rbox(0.13, 0.22, 0.04, 0.03, std('#e8f4ff', { roughness: 0.15, transparent: true, opacity: 0.8 }), 0.12, 1.72, 0, g); rbox(0.1, 0.12, 0.03, 0.02, std('#ffd27a', { roughness: 0.3, emissive: '#7a4a10', emissiveIntensity: 0.3 }), 0.12, 1.68, 0, g);
  cyl(0.004, 0.004, 0.9, std('#f0f0f0', { transparent: true, opacity: 0.7 }), 0.12, 1.15, 0, g, 6);
  return g;
}
// the headwall unit under the TV: a long console with outlets, gas valves, a small screen and a reading light
function headwall(par, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); const m = std('#cfd6dc', { roughness: 0.4, metalness: 0.2 }), dk = std('#32363c', { roughness: 0.5 });
  rbox(2.2, 0.32, 0.12, 0.02, m, 0, 1.18, 0.06, g); box(2.2, 0.02, 0.02, std('#6aa8c8', { emissive: '#3a7aa0', emissiveIntensity: 0.6 }), 0, 1.02, 0.12, g);
  for (let i = 0; i < 4; i++) { rbox(0.09, 0.12, 0.02, 0.01, std('#f4f4f0'), -0.85 + i * 0.13, 1.18, 0.13, g); for (const dx of [-0.02, 0.02]) box(0.008, 0.03, 0.005, dk, -0.85 + i * 0.13 + dx, 1.2, 0.142, g); }
  [['#2a8a4a', 0.0], ['#2a5ad8', 0.14], ['#e8e8e8', 0.28]].forEach(([c, dx]) => { cyl(0.035, 0.035, 0.03, std(c, { roughness: 0.4 }), 0.05 + dx, 1.18, 0.14, g, 16).rotation.x = PI / 2; cyl(0.012, 0.012, 0.05, CHROME, 0.05 + dx, 1.18, 0.16, g, 8).rotation.x = PI / 2; });
  const scr = ctex(256, 128, (c, w, h) => { c.fillStyle = '#0a1418'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4af0a0'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < w; i += 2) { const k = (i % 64) / 64; c.lineTo(i, h * 0.45 - (k > 0.4 && k < 0.48 ? 40 : k > 0.48 && k < 0.53 ? -18 : 0)); } c.stroke(); c.fillStyle = '#ffd040'; c.font = 'bold 34px Arial'; c.fillText('72', 190, 110); });
  box(0.42, 0.22, 0.02, std('#111', { map: scr, emissive: '#ffffff', emissiveMap: scr, emissiveIntensity: 0.9 }), 0.68, 1.18, 0.13, g);
  return g;
}
function tv(par, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); par.add(g);
  rbox(1.3, 0.76, 0.06, 0.015, std('#141518', { roughness: 0.35 }), 0, 0, 0.08, g); box(1.24, 0.7, 0.005, std('#06070a', { roughness: 0.08, metalness: 0.4 }), 0, 0, 0.113, g); box(0.3, 0.2, 0.06, std('#2a2c30'), 0, 0, 0.03, g);
  mesh(new THREE.SphereGeometry(0.012, 8, 6), std('#ff3a2a', { emissive: '#ff3a2a', emissiveIntensity: 2 }), 0.58, -0.34, 0.115, g);
  return g;
}
// the work desk on the back wall, right of the nurse's bed: green supply boxes, a coffee machine, a keyboard and a monitor
function desk(par, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); const top = std('#3c4a56', { roughness: 0.5 }), leg = std('#2a323a', { metalness: 0.4, roughness: 0.4 });
  rbox(1.7, 0.05, 0.62, 0.01, top, 0, 0.78, 0, g); for (const sx of [-0.8, 0.8]) for (const sz of [-0.26, 0.26]) cyl(0.022, 0.022, 0.76, leg, sx, 0.38, sz, g, 10); rbox(0.5, 0.6, 0.56, 0.01, top, 0.55, 0.46, 0, g);
  for (const [dx, dz, s] of [[-0.62, -0.05, 1], [-0.3, 0.02, 0.9]]) { const b = new THREE.Group(); b.position.set(dx, 0.805, dz); b.scale.setScalar(s); g.add(b); rbox(0.28, 0.22, 0.28, 0.01, std('#2f7a3e', { roughness: 0.7 }), 0, 0.11, 0, b); box(0.28, 0.015, 0.29, std('#1e5a2c'), 0, 0.2, 0, b); box(0.1, 0.1, 0.005, std('#f2f2f2'), 0, 0.11, 0.142, b); box(0.06, 0.015, 0.006, std('#c82a2a'), 0, 0.11, 0.145, b); box(0.015, 0.06, 0.006, std('#c82a2a'), 0, 0.11, 0.145, b); }
  const cm = new THREE.Group(); cm.position.set(0.15, 0.805, -0.08); g.add(cm); rbox(0.2, 0.32, 0.24, 0.02, std('#2c2e32', { roughness: 0.35, metalness: 0.3 }), 0, 0.16, 0, cm); rbox(0.16, 0.04, 0.2, 0.01, CHROME, 0, 0.33, 0, cm); cyl(0.04, 0.035, 0.08, std('#f4f0e8'), 0, 0.06, 0.06, cm, 14); mesh(new THREE.SphereGeometry(0.01, 8, 6), std('#4aff7a', { emissive: '#4aff7a', emissiveIntensity: 2 }), 0.06, 0.26, 0.121, cm);
  rbox(0.42, 0.015, 0.14, 0.005, std('#1e2024'), 0.45, 0.81, 0.12, g); const mon = new THREE.Group(); mon.position.set(0.5, 0.8, -0.15); g.add(mon); box(0.05, 0.2, 0.05, leg, 0, 0.1, 0, mon); rbox(0.62, 0.38, 0.03, 0.01, std('#141518'), 0, 0.38, 0.02, mon);
  box(0.58, 0.34, 0.005, std('#fff', { map: ctex(320, 190, (c, w, h) => { c.fillStyle = '#e9f2f8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a6aa8'; c.fillRect(0, 0, w, 26); c.fillStyle = '#fff'; c.font = 'bold 18px Arial'; c.fillText('WARD 3 - PATIENTS', 10, 19); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#d4e4f0' : '#f4f8fb'; c.fillRect(0, 30 + i * 26, w, 26); c.fillStyle = '#334'; c.font = '15px Arial'; c.fillText(['Bed 1  Rumi', 'Bed 2  ???', 'Bed 3  Harlow', 'Bed 4  -', 'Bed 5  -', 'Bed 6  -'][i], 10, 48 + i * 26); } }), emissive: '#ffffff', emissiveIntensity: 0.35 }), 0, 0.38, 0.037, mon).material.emissiveMap = null;
  return g;
}
// the recycling bin by the door
function bin(par, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); const m = std('#2f8a3a', { roughness: 0.55 }); mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.52, 4, 1), m, 0, 0.26, 0, g).rotation.y = PI / 4; const l = mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.04, 4, 1), std('#246e2e'), 0, 0.54, 0, g); l.rotation.y = PI / 4;
  const sym = ctex(128, 128, (c, w) => { c.fillStyle = '#2f8a3a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#ffffff'; c.lineWidth = 9; for (let i = 0; i < 3; i++) { const a = i * 2.09; c.beginPath(); c.arc(64, 64, 34, a + 0.3, a + 1.7); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); const ex = 64 + 34 * Math.cos(a + 1.8), ey = 64 + 34 * Math.sin(a + 1.8); c.moveTo(ex + 12 * Math.cos(a + 1.8), ey + 12 * Math.sin(a + 1.8)); c.lineTo(ex - 12 * Math.cos(a + 1.8), ey - 12 * Math.sin(a + 1.8)); c.lineTo(ex + 16 * Math.cos(a + 3.37), ey + 16 * Math.sin(a + 3.37)); c.fill(); } });
  for (const r of [0, PI / 2, PI, -PI / 2]) { const p = mesh(new THREE.PlaneGeometry(0.18, 0.18), std('#fff', { map: sym }), Math.sin(r) * 0.172, 0.3, Math.cos(r) * 0.172, g); p.rotation.y = r; p.rotation.x = Math.sin(0.06) * 0; } return g; }
// hazard stripes (green-black, the source's) on the floor along the door wall
const hazard = () => ctex(512, 64, (c, w, h) => { c.fillStyle = '#16181a'; c.fillRect(0, 0, w, h); c.fillStyle = '#4ac83a'; for (let x = -64; x < w + 64; x += 64) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 32, h); c.lineTo(x + 64, 0); c.lineTo(x + 32, 0); c.fill(); } }, [1, 1]);

// the door: a teal panel with a window and a steel kick plate, in a dark frame. local: the hinge at the origin, the panel along +z
export function door() {
  const g = new THREE.Group(), w = DOOR.z1 - DOOR.z0, H = DOOR.H, m = std('#3f8a7e', { roughness: 0.45 }), fr = std('#2a3238', { roughness: 0.4, metalness: 0.3 });
  const p = new THREE.Group(); g.add(p);
  rbox(0.05, H - 0.02, w - 0.02, 0.01, m, 0, H / 2, w / 2, p);
  for (const s of [-1, 1]) box(0.01, 0.48, 0.38, std('#bfe4f2', { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 }), s * 0.02, 1.48, w / 2 + 0.08, p);
  for (const s of [-1, 1]) { rbox(0.012, 0.56, 0.05, 0.005, fr, s * 0.028, 1.48, w / 2 - 0.15, p); rbox(0.012, 0.56, 0.05, 0.005, fr, s * 0.028, 1.48, w / 2 + 0.31, p); rbox(0.012, 0.05, 0.46, 0.005, fr, s * 0.028, 1.74, w / 2 + 0.08, p); rbox(0.012, 0.05, 0.46, 0.005, fr, s * 0.028, 1.22, w / 2 + 0.08, p); }
  for (const s of [-1, 1]) box(0.006, 0.24, w - 0.08, CHROME, s * 0.028, 0.14, w / 2, p);
  for (const s of [-1, 1]) { const hd = cyl(0.014, 0.014, 0.16, CHROME, s * 0.06, DOOR.HANDLE, w - 0.1, p, 10); const st = cyl(0.01, 0.01, 0.05, CHROME, s * 0.04, DOOR.HANDLE, w - 0.06, p, 8); st.rotation.z = PI / 2; hd.rotation.x = PI / 2; hd.position.z = w - 0.15; }
  box(0.06, 0.12, 0.06, CHROME, 0, H - 0.12, w * 0.6, p);   // the closer arm block
  g.panel = p; g.open = (k) => { p.rotation.y = -DOOR.OPEN * k; };
  return g;
}

export function room(R, { eggs = [] } = {}) {
  const O = {}, { x0, x1, z0, z1, H } = ROOM, up = new THREE.Group(); R.add(up); O.up = up;
  const mint = plaster('#62c4b4'), cream = plaster('#f0e2c8'), trim = std('#e4e6e8', { roughness: 0.4 }), dado = std('#4f8f86', { roughness: 0.5 });
  const floorMat = (base, line, sx, sz) => { const t = tiles(base, line); t.repeat.set(sx, sz); return std('#fff', { map: t, roughness: 0.32, metalness: 0.02 }); };
  const plane = (w, d, m, x, z, y = 0) => { const g = new THREE.PlaneGeometry(w, d), p = noCast(mesh(g, m, x, y, z, up)); p.rotation.x = -PI / 2; return p; };
  // floors: the ward's pale-blue tiles, the corridor's warm cream vinyl
  plane(x1 - x0, z1 - z0, floorMat((s) => `hsl(${198 + 6 * s},${42 + 8 * s}%,${76 + 5 * (s - 0.5)}%)`, 'rgba(70,110,130,.55)', (x1 - x0) / 2.4, (z1 - z0) / 2.4), (x0 + x1) / 2, (z0 + z1) / 2);
  const corF = floorMat((s) => `hsl(${36 + 4 * s},${40 + 8 * s}%,${80 + 4 * (s - 0.5)}%)`, 'rgba(150,120,80,.4)', 1, 1);
  { const m = corF.clone(); m.map = corF.map.clone(); m.map.repeat.set((COR.x1 - x1) / 2, (COR.z1 - COR.zS) / 2); m.map.needsUpdate = true; plane(COR.x1 - x1, COR.z1 - COR.zS, m, (x1 + COR.x1) / 2, (COR.zS + COR.z1) / 2); }
  { const m = corF.clone(); m.map = corF.map.clone(); m.map.repeat.set((x1 - x0) / 2, (COR.z1 - z1) / 2); m.map.needsUpdate = true; plane(x1 - x0, COR.z1 - z1, m, (x0 + x1) / 2, (z1 + COR.z1) / 2); }
  { const s = std('#e8a03a', { roughness: 0.5 }); plane(0.12, COR.z1 - COR.zS - 0.4, s, x1 + 1.6, (COR.zS + COR.z1) / 2 - 0.1, 0.004); plane(x1 - x0 + 1.6, 0.12, s, (x0 + x1) / 2 + 0.8, COR.z1 - 0.4, 0.004); }   // the wayfinding stripe
  // walls: a two-tone wall piece (mint below the dado rail, cream above) in local x along its width, facing local +z
  const wallPiece = (w, h, y0, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; up.add(g); const lo = Math.max(0, Math.min(1.1, y0 + h) - y0);
    if (y0 < 1.1 && lo > 0) noCast(mesh(new THREE.PlaneGeometry(w, lo), mint, 0, y0 + lo / 2, 0, g)); const hi0 = Math.max(y0, 1.1), hi = y0 + h - hi0; if (hi > 0) noCast(mesh(new THREE.PlaneGeometry(w, hi), cream, 0, hi0 + hi / 2, 0, g));
    if (y0 < 1.1 && y0 + h > 1.1) noCast(box(w, 0.06, 0.03, dado, 0, 1.1, 0.015, g)); if (y0 === 0) noCast(box(w, 0.12, 0.025, trim, 0, 0.06, 0.012, g)); if (y0 + h >= H - 0.01) noCast(box(w, 0.1, 0.025, trim, 0, H - 0.05, 0.012, g)); return g; };
  // the back wall, the left wall
  wallPiece(x1 - x0, H, 0, (x0 + x1) / 2, z0, 0); wallPiece(z1 - z0, H, 0, x0, (z0 + z1) / 2, PI / 2);
  // the door wall x = x1 (facing -x): pieces round the door (z -1.2..0) and the window (z 1.2..3.0, y 0.9..2.2)
  { const ry = -PI / 2, piece = (za, zb, y0, h) => wallPiece(zb - za, h, y0, x1, (za + zb) / 2, ry);
    piece(z0, -1.2, 0, H); piece(-1.2, 0.0, 2.2, H - 2.2); piece(0.0, 1.2, 0, H); piece(1.2, 3.0, 0, 0.9); piece(1.2, 3.0, 2.2, H - 2.2); piece(3.0, z1, 0, H); }
  // the corridor wall z = z1 (facing -z): an opening x -2.7..1.9 up to 2.3
  { const piece = (xa, xb, y0, h) => wallPiece(xb - xa, h, y0, (xa + xb) / 2, z1, PI); piece(x0, -2.7, 0, H); piece(1.9, x1, 0, H); piece(-2.7, 1.9, 2.3, H - 2.3); }
  // reveals (the wall thickness) and frames for the door, the window and the opening
  const fr = std('#2a3238', { roughness: 0.4, metalness: 0.3 }), wallT = 0.16;
  for (const z of [-1.2, 0.0]) box(wallT, 2.2, 0.06, fr, x1 + wallT / 2, 1.1, z, up); box(wallT, 0.06, 1.26, fr, x1 + wallT / 2, 2.2, -0.6, up);
  for (const z of [1.2, 3.0]) box(wallT, 1.3, 0.05, trim, x1 + wallT / 2, 1.55, z, up); for (const y of [0.9, 2.2]) box(wallT + 0.04, 0.05, 1.85, trim, x1 + wallT / 2, y, 2.1, up); box(0.05, 1.3, 0.04, trim, x1 + wallT / 2, 1.55, 2.1, up);
  noCast(mesh(new THREE.PlaneGeometry(1.8, 1.3), new THREE.MeshBasicMaterial({ map: nightCity(), toneMapped: true }), x1 + wallT + 0.6, 1.55, 2.1, up)).rotation.y = -PI / 2;
  box(0.32, 0.04, 1.9, trim, x1 - 0.12, 0.89, 2.1, up);   // the sill
  for (const x of [-2.7, 1.9]) box(0.06, 2.3, wallT, trim, x, 1.15, z1 + wallT / 2, up); box(4.66, 0.06, wallT, trim, -0.4, 2.3, z1 + wallT / 2, up);
  // the hazard strip on the floor in front of the door wall (the source's green-and-black), and a floor mat in the doorway
  { const p = plane(0.18, 1.2, std('#fff', { map: hazard(), roughness: 0.6 }), x1 - 0.09, -1.85, 0.004); p.rotation.z = PI / 2; p.material.map.repeat.set(1, 1); }
  { const p = plane(0.18, 1.6, std('#fff', { map: hazard(), roughness: 0.6 }), x1 - 0.09, 0.85, 0.004); p.rotation.z = PI / 2; }
  // ceilings: the ward's dark tiles with warm panel lights, the corridor's
  noCast(box(x1 - x0, 0.04, z1 - z0, std('#2c2e33', { roughness: 0.9 }), (x0 + x1) / 2, H + 0.02, (z0 + z1) / 2, up)).receiveShadow = false;
  noCast(box(COR.x1 - x1 + 0.2, 0.04, COR.z1 - COR.zS, std('#3a3a3c', { roughness: 0.9 }), (x1 + COR.x1) / 2, H + 0.02, (COR.zS + COR.z1) / 2, up));
  noCast(box(x1 - x0, 0.04, COR.z1 - z1, std('#3a3a3c', { roughness: 0.9 }), (x0 + x1) / 2, H + 0.02, (z1 + COR.z1) / 2, up));
  const panelLight = (x, z, w = 0.9, d = 0.5) => { noCast(box(w, 0.02, d, std('#fff2dc', { emissive: '#ffd9a0', emissiveIntensity: 2.0 }), x, H - 0.005, z, up)); noCast(box(w + 0.05, 0.025, d + 0.05, std('#d8d8d8'), x, H + 0.004, z, up)); };
  O.downlights = []; for (const [x, z] of [[-1.0, -1.6], [1.6, -1.2], [-1.0, 1.8], [1.6, 1.9]]) { panelLight(x, z); O.downlights.push([x, z]); }
  O.corridorLights = []; for (const [x, z] of [[4.6, -2.6], [4.6, -0.6], [4.6, 1.8], [4.6, 4.8], [1.6, 4.8], [-1.4, 4.8]]) { panelLight(x, z, 0.5, 0.5); O.corridorLights.push([x, z]); }
  // corridor walls: x = COR.x1 (facing -x), z = COR.z1 (facing -z), the far ends
  const cwall = (w, x, z, ry) => wallPiece(w, H, 0, x, z, ry);
  cwall(COR.z1 - COR.zS, COR.x1, (COR.zS + COR.z1) / 2, -PI / 2); cwall(COR.x1 - x0, (x0 + COR.x1) / 2, COR.z1, PI); cwall(COR.x1 - x1, (x1 + COR.x1) / 2, COR.zS, 0); cwall(COR.z1 - z1, x0, (z1 + COR.z1) / 2, PI / 2);
  // the corridor's doors and signs (what the open door shows)
  for (const z of [-2.6, 2.4]) { const d = door(); d.position.set(COR.x1 - 0.01, 0, z - 0.55); d.rotation.y = PI; up.add(d); }
  for (const x of [-1.4, 3.0]) { const d = door(); d.position.set(x - 0.55, 0, COR.z1 - 0.01); d.rotation.y = PI / 2; up.add(d); }
  { const s = pic(0.5, 0.2, text('<  WARD 3', 320, 128, '#2a6aa8', '#ffffff', 64), COR.x1 - 0.01, 1.9, -0.6, -PI / 2, up, '#1a2a3a', 0.01); }
  { const s = pic(0.6, 0.2, text('EXIT  >', 320, 108, '#2a9a4a', '#ffffff', 64), 0.2, 2.1, COR.z1 - 0.01, PI, up, '#1a2a1a', 0.01); }
  // the ward: the TV over the nurse's bed, the headwall, the beds, cabinets, an IV pole, the desk, the bin
  tv(up, -1.0, 1.85, z0); headwall(up, -1.0, z0);
  O.bed1 = bed(BEDW, BEDL, 0); O.bed1.position.set(BED1.x, 0, BED1.z); up.add(O.bed1);
  O.bed2 = bed(BEDW, BEDL, 0); O.bed2.position.set(BED2.x, 0, BED2.z); up.add(O.bed2);
  { const c = cabinet(); c.position.set(-2.55, 0, -2.3); c.rotation.y = PI / 2; up.add(c); } { const c = cabinet(); c.position.set(-2.6, 0, 1.55); c.rotation.y = PI / 2; up.add(c); }
  { const p = ivPole(); p.position.set(-2.4, 0, -1.25); up.add(p); }
  O.desk = desk(up, 1.55, z0 + 0.36); bin(up, x1 - 0.3, -1.75);
  // posters: the song-cover easter eggs, a TOY FAN TV card, a wash-your-hands sign, a cartoon heart
  O.eggs = eggs.map((t, i) => pic(0.42, 0.42, t, x0 + 0.01, 1.62, 2.3 - i * 0.6, PI / 2, up, '#222', 0.03)); pic(0.5, 0.16, text('TOY FAN TV', 300, 96, '#ffcf2e', '#1a1420', 46), x0 + 0.01, 2.14, 2.0, PI / 2, up, '#222', 0.02);
  pic(0.42, 0.56, ctex(240, 320, (c, w, h) => { c.fillStyle = '#fff8e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a8ac8'; c.font = '900 34px Arial'; c.textAlign = 'center'; c.fillText('WASH', w / 2, 52); c.fillText('YOUR HANDS', w / 2, 92); for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(80,170,240,${0.4 + 0.3 * hash(i)})`; c.beginPath(); c.arc(60 + 120 * hash(i * 3), 150 + 130 * hash(i * 5), 10 + 14 * hash(i * 7), 0, 7); c.fill(); } c.fillStyle = '#f4b38a'; c.beginPath(); c.ellipse(w / 2, 220, 56, 40, 0, 0, 7); c.fill(); }), x1 - 0.01, 1.6, 0.65, -PI / 2, up, '#2a6aa8', 0.02);
  pic(0.48, 0.48, ctex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff8fb0'); g.addColorStop(1, '#ffc870'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#e8263a'; c.beginPath(); c.moveTo(128, 210); c.bezierCurveTo(20, 140, 40, 50, 128, 90); c.bezierCurveTo(216, 50, 236, 140, 128, 210); c.fill(); c.fillStyle = '#fff'; c.fillRect(116, 100, 24, 76); c.fillRect(90, 126, 76, 24); }), 0.3, 1.75, z0 + 0.01, 0, up, '#e8e8ea', 0.04);
  O.door = door(); O.door.position.set(x1 + 0.02, 0, DOOR.z0); up.add(O.door);
  return O;
}
