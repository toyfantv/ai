// ep1002 (remake of Black Bacon Motion's "Real Life vs Roblox: Don't Steal a Toddler's Chair", YouTube Short XnTBXfpcrtQ): the two sets.
// Metres, each set under its own group scaled by S = 3.4 (the caller scales and places it). Floor y = 0.
//   living(G, { eggs })  -> the "real life" family room: carpet, beige walls, a brown sofa against the back wall (z = -2.9), a recliner,
//                           a dark coffee table with a bassinet, the toddler's pink plastic chair (CHAIR_RL), a toy ring
//   nursery(G, { eggs }) -> the Roblox playroom: white walls, wood floor, a big lilac rug, a green armchair (ARM), little pink chairs,
//                           the toy box (TOYBOX), shelves, a window, a picture frame
//   pinkChair(o)         -> a toddler's chair (local: seat front faces +z), .seatH
import * as THREE from 'three';
import { std, mesh, box, rbox, cyl, ctex, CHROME, hash } from './fridge993.js';

const PI = Math.PI;
const noCast = (m) => { m.castShadow = false; return m; };
export const CHAIR_RL = { x: 0.55, z: 0.05, ry: PI };            // faces -z (the sofa); the man sits on it with his back to the camera's right
export const CHAIR_RB = { x: 0.0, z: -0.55, ry: 0 };              // faces +z (the camera)
export const ARM = { x: -2.25, z: -1.95, ry: 0.55 };
export const TOYBOX = { x: 2.05, z: -1.45 };
export const RING = { x: -0.55, z: -0.35 };

const fuzz = (c, w, h, n, a = 0.12) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; c.fillRect(hash(i * 1.7) * w, hash(i * 2.9) * h, 1 + 2 * hash(i * 4.1), 1 + 3 * hash(i * 5.3)); } };
const plaster = (col, rep = 3) => { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.25)'; c.fillRect(hash(i) * w, hash(i * 2.3) * h, 2, 2); } }, [rep, rep]); return std(col, { map: t, bumpMap: t, bumpScale: 0.5, roughness: 0.9 }); };
const pic = (w, h, t, x, y, z, ry, par, fr = '#3a2a1e', mat = 0.05) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); rbox(w + 2 * mat + 0.05, h + 2 * mat + 0.05, 0.035, 0.006, std(fr, { roughness: 0.45 }), 0, 0, 0.018, g); box(w + 2 * mat, h + 2 * mat, 0.01, std('#fbfbf8'), 0, 0, 0.038, g); mesh(new THREE.PlaneGeometry(w, h), std('#fff', { map: t, roughness: 0.5 }), 0, 0, 0.044, g); return g; };
const text = (s, w, h, bg, fg, px) => ctex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); });
const wallP = (up, w, h, m, x, y, z, ry) => { const p = noCast(mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, up)); p.rotation.y = ry; return p; };
const floorP = (up, w, d, m, x, z, y = 0) => { const p = noCast(mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, up)); p.rotation.x = -PI / 2; return p; };
const uvRep = (g, rx, ry) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry); return g; };

// ---- the toddler's pink chair: moulded plastic, a curved back with arms, a slot handle, splayed legs. Local: seat front +z
export function pinkChair({ col = '#f27a9a', s = 1 } = {}) {
  const g = new THREE.Group(), m = std(col, { roughness: 0.32, metalness: 0.0 }), seatH = 0.26 * s;
  rbox(0.36 * s, 0.05 * s, 0.32 * s, 0.02 * s, m, 0, seatH - 0.025 * s, 0.01 * s, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = rbox(0.05 * s, seatH, 0.05 * s, 0.015 * s, m, sx * 0.15 * s, seatH / 2 - 0.02 * s, sz * 0.13 * s, g); l.rotation.z = sx * 0.05; l.rotation.x = -sz * 0.05; }
  for (const sx of [-1, 1]) rbox(0.04 * s, 0.03 * s, 0.26 * s, 0.012 * s, m, sx * 0.15 * s, 0.08 * s, 0, g);
  const back = rbox(0.38 * s, 0.26 * s, 0.045 * s, 0.02 * s, m, 0, seatH + 0.13 * s, -0.15 * s, g); back.rotation.x = -0.1;
  box(0.16 * s, 0.035 * s, 0.05 * s, std('#2a1a20'), 0, seatH + 0.2 * s, -0.155 * s, g).visible = s > 0.9;   // the slot handle (a dark slot)
  for (const sx of [-1, 1]) { rbox(0.045 * s, 0.17 * s, 0.25 * s, 0.018 * s, m, sx * 0.175 * s, seatH + 0.085 * s, -0.035 * s, g); rbox(0.05 * s, 0.035 * s, 0.27 * s, 0.015 * s, m, sx * 0.175 * s, seatH + 0.17 * s, -0.03 * s, g); }
  g.seatH = seatH; return g;
}

// ---- REAL LIFE: the family room
const carpetTex = () => ctex(1024, 1024, (c, w, h) => { c.fillStyle = '#6e5a48'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260000; i++) { const k = hash(i * 1.37); c.fillStyle = k > 0.66 ? 'rgba(170,150,128,.35)' : k > 0.33 ? 'rgba(40,30,22,.35)' : 'rgba(120,100,80,.4)'; const x = hash(i * 2.1) * w, y = hash(i * 3.3) * h; c.fillRect(x, y, 1.5, 2.5); } }, [4, 4]);
const darkWood = () => ctex(512, 256, (c, w, h) => { c.fillStyle = '#3a2216'; c.fillRect(0, 0, w, h); for (let i = 0; i < 180; i++) { c.strokeStyle = `rgba(${hash(i) > 0.5 ? '110,66,40' : '18,8,4'},${0.18 + 0.2 * hash(i * 3)})`; c.lineWidth = 1 + 2 * hash(i * 7); c.beginPath(); const y = hash(i * 5) * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y + 2); c.stroke(); } }, [1, 1]);
function sofa(par, x, z, ry, w = 2.3, col = '#6a5646') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g);
  const t = ctex(256, 256, (c, W, H) => { c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, W, H); fuzz(c, W, H, 30000, 0.1); }, [3, 3]), m = std(col, { map: t, bumpMap: t, bumpScale: 1.2, roughness: 0.95 });
  rbox(w, 0.3, 0.92, 0.08, m, 0, 0.2, 0, g);
  rbox(w - 0.1, 0.62, 0.32, 0.12, m, 0, 0.66, -0.34, g);
  for (const sx of [-1, 1]) rbox(0.24, 0.62, 0.95, 0.1, m, sx * (w / 2 - 0.08), 0.36, 0, g);
  for (const sx of [-1, 1]) rbox(w / 2 - 0.2, 0.16, 0.66, 0.07, m, sx * (w / 4 - 0.05), 0.42, 0.08, g);
  for (const sx of [-1, 1]) { const p = rbox(w / 2 - 0.26, 0.42, 0.2, 0.09, m, sx * (w / 4 - 0.07), 0.72, -0.16, g); p.rotation.x = -0.18; }
  const th = rbox(0.4, 0.36, 0.12, 0.06, std('#c8a070', { roughness: 0.95 }), w / 2 - 0.4, 0.64, -0.06, g); th.rotation.set(-0.2, 0.3, 0.1);   // a throw pillow
  return g;
}
function recliner(par, x, z, ry, col = '#4a3a30') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g);
  const m = std(col, { roughness: 0.6 });
  rbox(0.95, 0.32, 0.9, 0.09, m, 0, 0.22, 0, g); rbox(0.8, 0.16, 0.62, 0.07, m, 0, 0.44, 0.08, g);
  rbox(0.85, 0.72, 0.3, 0.13, m, 0, 0.74, -0.34, g); for (const sx of [-1, 1]) rbox(0.2, 0.36, 0.9, 0.09, m, sx * 0.42, 0.52, 0, g);
  return g;
}
function coffeeTable(par, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); const m = std('#fff', { map: darkWood(), roughness: 0.4 });
  rbox(1.5, 0.06, 0.72, 0.015, m, 0, 0.44, 0, g); box(1.38, 0.1, 0.6, m, 0, 0.36, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sx * 0.66, 0, sz * 0.28); g.add(lg); cyl(0.035, 0.03, 0.34, m, 0, 0.17, 0, lg, 14); cyl(0.05, 0.05, 0.05, m, 0, 0.12, 0, lg, 14); mesh(new THREE.SphereGeometry(0.045, 14, 10), m, 0, 0.24, 0, lg); }
  box(1.3, 0.025, 0.55, m, 0, 0.08, 0, g);   // the lower shelf
  return g;
}
function bassinet(par, x, y, z, ry) {   // a clear plastic tub with a swaddled newborn
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g);
  const clear = new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const tub = mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.24, 32, 1, true), clear, 0, 0.12, 0, g); tub.scale.set(1, 1, 0.52); tub.castShadow = false;
  const bot = mesh(new THREE.CircleGeometry(0.44, 32), clear, 0, 0.005, 0, g); bot.rotation.x = -PI / 2; bot.scale.set(1, 0.52, 1);
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.012, 8, 40), clear, 0, 0.24, 0, g); rim.rotation.x = PI / 2; rim.scale.set(1, 0.52, 1);
  rbox(0.82, 0.05, 0.4, 0.02, std('#f4f4f2', { roughness: 0.9 }), 0, 0.03, 0, g);
  const sw = mesh(new THREE.CapsuleGeometry(0.075, 0.26, 8, 16), std('#f6f4f0', { roughness: 0.95 }), 0.04, 0.12, 0, g); sw.rotation.z = PI / 2;
  const hd = mesh(new THREE.SphereGeometry(0.07, 20, 14), std('#f1c7a8', { roughness: 0.7 }), -0.2, 0.13, 0, g); hd.scale.set(1, 0.95, 1.05);
  const cap = mesh(new THREE.SphereGeometry(0.074, 20, 14, 0, PI * 2, 0, PI * 0.45), std('#f8f2ea'), -0.22, 0.135, 0, g); cap.rotation.z = PI / 2 + 0.3;
  return g;
}
export function toyRing(par, x, y, z) {   // a stacking-ring toy on its side and a few loose rings
  const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); const cols = ['#e8262a', '#f2902a', '#f7d733', '#3ab04a', '#2a7de0', '#9a4ad8'];
  cols.forEach((c, i) => { const r = mesh(new THREE.TorusGeometry(0.07 - i * 0.006, 0.022, 12, 24), std(c, { roughness: 0.3 }), (i - 2.5) * 0.045, 0.06, 0, g); r.rotation.y = PI / 2; });
  cyl(0.012, 0.012, 0.3, std('#f2c22a'), 0, 0.06, 0, g, 10).rotation.z = PI / 2;
  return g;
}
export function living(R, { eggs = [] } = {}) {
  const O = {}, up = new THREE.Group(); R.add(up); O.up = up;
  const X0 = -3.4, X1 = 3.2, Z0 = -3.0, Z1 = 3.0, H = 2.6;
  floorP(up, X1 - X0, Z1 - Z0, std('#fff', { map: carpetTex(), roughness: 1, bumpMap: carpetTex(), bumpScale: 2 }), (X0 + X1) / 2, (Z0 + Z1) / 2);
  const beige = plaster('#d6ccbc'), trim = std('#efe6d8', { roughness: 0.5 });
  wallP(up, X1 - X0, H, beige, (X0 + X1) / 2, H / 2, Z0, 0); wallP(up, Z1 - Z0, H, beige, X0, H / 2, 0, PI / 2); wallP(up, Z1 - Z0, H, beige, X1, H / 2, 0, -PI / 2); wallP(up, X1 - X0, H, beige, (X0 + X1) / 2, H / 2, Z1, PI);
  noCast(box(X1 - X0, 0.1, 0.02, trim, (X0 + X1) / 2, 0.05, Z0 + 0.01, up)); noCast(box(0.02, 0.1, Z1 - Z0, trim, X0 + 0.01, 0.05, 0, up));
  noCast(box(X1 - X0, 0.04, Z1 - Z0, std('#ece4d6', { roughness: 0.95 }), (X0 + X1) / 2, H + 0.02, 0, up));
  O.sofa = sofa(up, 0.35, Z0 + 0.5, 0);
  O.recl = recliner(up, -2.3, -2.35, 0.75);
  sofa(up, 2.7, -0.9, -PI / 2, 1.9, '#5c4a3c');
  O.table = coffeeTable(up, 0.3, -1.25);
  O.bass = bassinet(up, -0.05, 0.47, -1.3, 0.05);
  { const mug = cyl(0.04, 0.035, 0.1, std('#d84a3a', { roughness: 0.4 }), 0.75, 0.52, -1.15, up, 16); }
  O.chair = pinkChair(); O.chair.position.set(CHAIR_RL.x, 0, CHAIR_RL.z); O.chair.rotation.y = CHAIR_RL.ry; up.add(O.chair);
  O.ring = toyRing(up, RING.x, 0, RING.z);
  { const loose = ['#e8262a', '#3ab04a', '#2a7de0', '#f7d733']; loose.forEach((c, i) => { const r = mesh(new THREE.TorusGeometry(0.055, 0.02, 10, 22), std(c, { roughness: 0.3 }), -0.95 + 0.14 * i, 0.02, 0.25 + 0.08 * Math.sin(i * 2), up); r.rotation.x = PI / 2; }); }
  // a lamp on an end table (the warm key's source), curtains, framed photos, the easter eggs
  { const et = rbox(0.5, 0.55, 0.5, 0.02, std('#fff', { map: darkWood(), roughness: 0.45 }), -1.25, 0.275, Z0 + 0.35, up); cyl(0.09, 0.12, 0.32, std('#d8c4a0', { roughness: 0.4 }), -1.25, 0.71, Z0 + 0.35, up, 20);
    O.shade = noCast(cyl(0.16, 0.24, 0.28, std('#fff2d8', { emissive: '#ffcf8a', emissiveIntensity: 1.4, side: THREE.DoubleSide, roughness: 0.9 }), -1.25, 1.0, Z0 + 0.35, up, 28)); O.lampAt = [-1.25, 1.0, Z0 + 0.35]; }
  for (const x of [1.95, 2.85]) { const c = noCast(mesh(new THREE.PlaneGeometry(0.55, 2.2), std('#b88a5a', { roughness: 0.95, side: THREE.DoubleSide }), x, 1.2, Z0 + 0.06, up)); c.scale.x = 1; }
  noCast(mesh(new THREE.PlaneGeometry(0.9, 1.4), std('#3a4660', { emissive: '#2a3a5a', emissiveIntensity: 0.5 }), 2.4, 1.35, Z0 + 0.02, up));
  pic(0.7, 0.5, ctex(280, 200, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8ab8d8'); g.addColorStop(1, '#e8d0a0'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#5a7a4a'; c.beginPath(); c.moveTo(0, h); c.lineTo(80, 110); c.lineTo(150, 150); c.lineTo(220, 90); c.lineTo(w, h); c.fill(); }), 0.35, 1.75, Z0 + 0.005, 0, up);
  O.eggs = eggs.map((t, i) => pic(0.34, 0.34, t, -0.5 + i * 1.6, 1.8, Z0 + 0.005, 0, up, '#2a1a10', 0.03));
  pic(0.5, 0.16, text('TOY FAN TV', 300, 96, '#ffcf2e', '#1a1420', 46), X0 + 0.005, 1.7, -1.2, PI / 2, up, '#2a1a10', 0.02);
  return O;
}

// ---- ROBLOX: the playroom
const lightWood = () => ctex(1024, 1024, (c, w, h) => { const n = 10; for (let r = 0; r < n; r++) { const y = r * h / n, off = hash(r * 7) * w; for (let k = 0; k < 3; k++) { const x = (off + k * w / 3) % w, s = hash(r * 11 + k); for (const q of [0, -w]) { c.fillStyle = `hsl(${32 + 5 * s},${42 + 8 * s}%,${70 + 8 * (s - 0.5)}%)`; c.fillRect(x + q, y, w / 3, h / n); c.fillStyle = 'rgba(120,80,40,.45)'; c.fillRect(x + q, y, 2, h / n); } } for (let i = 0; i < 50; i++) { c.strokeStyle = `rgba(150,100,60,${0.06 + 0.08 * hash(i + r)})`; c.lineWidth = 1 + 2 * hash(i * 3); c.beginPath(); const yy = y + hash(i * 3 + r) * h / n, x = hash(i * 5 + r) * w; c.moveTo(x, yy); c.bezierCurveTo(x + 80, yy + 4, x + 160, yy - 4, x + 260, yy); c.stroke(); } c.fillStyle = 'rgba(120,80,40,.5)'; c.fillRect(0, y, w, 2); } }, [1, 1]);
function armchair(par, x, z, ry, col = '#5cb89a') {   // the chunky mint armchair
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g); const m = std(col, { roughness: 0.75 });
  rbox(1.05, 0.42, 0.95, 0.1, m, 0, 0.21, 0, g); rbox(0.78, 0.14, 0.7, 0.06, m, 0, 0.47, 0.1, g);
  rbox(1.05, 0.78, 0.28, 0.12, m, 0, 0.8, -0.34, g); for (const sx of [-1, 1]) rbox(0.22, 0.4, 0.95, 0.1, m, sx * 0.42, 0.6, 0, g);
  g.seatH = 0.54; return g;
}
function toyBox(par, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g);
  rbox(0.62, 0.42, 0.44, 0.04, std('#6aaee0', { roughness: 0.5 }), 0, 0.21, 0, g); rbox(0.66, 0.06, 0.48, 0.025, std('#f7d24a', { roughness: 0.45 }), 0, 0.45, 0, g);
  return g;
}
export function ball(par, r = 0.09) {   // pink with a yellow band
  const t = ctex(256, 128, (c, w, h) => { c.fillStyle = '#f2648a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7d84a'; c.fillRect(0, h * 0.42, w, h * 0.16); c.fillStyle = '#f2f0ea'; c.fillRect(0, h * 0.4, w, h * 0.02); c.fillRect(0, h * 0.58, w, h * 0.02); });
  const b = mesh(new THREE.SphereGeometry(r, 28, 18), std('#fff', { map: t, roughness: 0.35 }), 0, r, 0, par); b.r = r; return b;
}
function shelf(par, x, y, z, w = 0.9) {
  const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); rbox(w, 0.04, 0.22, 0.01, std('#b88454', { roughness: 0.5 }), 0, 0, 0.11, g);
  let xx = -w / 2 + 0.06; ['#e8607a', '#5aa0e0', '#f2c84a', '#6ac08a', '#a07ad8', '#f2905a'].forEach((c, i) => { const bw = 0.05 + 0.03 * hash(i), bh = 0.18 + 0.06 * hash(i * 3); rbox(bw, bh, 0.15, 0.006, std(c), xx + bw / 2, bh / 2 + 0.02, 0.1, g); xx += bw + 0.012; });
  return g;
}
export function nursery(R, { eggs = [] } = {}) {
  const O = {}, up = new THREE.Group(); R.add(up); O.up = up;
  const X0 = -3.2, X1 = 3.4, Z0 = -2.9, Z1 = 4.6, H = 2.7;
  { const g = uvRep(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), (X1 - X0) / 2.2, (Z1 - Z0) / 2.2); floorP(up, 1, 1, std('#fff', { map: lightWood(), roughness: 0.45 }), (X0 + X1) / 2, (Z0 + Z1) / 2).geometry = g; }
  { const t = ctex(256, 256, (c, w, h) => { c.fillStyle = '#d8d4f6'; c.fillRect(0, 0, w, h); fuzz(c, w, h, 22000, 0.06); }, [4, 4]); floorP(up, 4.6, 4.2, std('#fff', { map: t, roughness: 1 }), 0.1, -0.6, 0.012); noCast(rbox(4.66, 0.014, 4.26, 0.006, std('#d8cce8'), 0.1, 0.006, -0.6, up)); }
  const white = plaster('#f4f1ec'), trim = std('#ffffff', { roughness: 0.4 });
  wallP(up, X1 - X0, H, white, (X0 + X1) / 2, H / 2, Z0, 0); wallP(up, Z1 - Z0, H, white, X0, H / 2, (Z0 + Z1) / 2, PI / 2); wallP(up, Z1 - Z0, H, white, X1, H / 2, (Z0 + Z1) / 2, -PI / 2); wallP(up, X1 - X0, H, white, (X0 + X1) / 2, H / 2, Z1, PI);
  noCast(box(X1 - X0, 0.12, 0.03, trim, (X0 + X1) / 2, 0.06, Z0 + 0.015, up)); noCast(box(0.03, 0.12, Z1 - Z0, trim, X0 + 0.015, 0.06, (Z0 + Z1) / 2, up)); noCast(box(0.03, 0.12, Z1 - Z0, trim, X1 - 0.015, 0.06, (Z0 + Z1) / 2, up));
  noCast(box(X1 - X0, 0.04, Z1 - Z0, std('#f6f4f0', { roughness: 0.95 }), (X0 + X1) / 2, H + 0.02, (Z0 + Z1) / 2, up));
  // the window (late sun outside), the picture frame, shelves
  { const wx = 1.6, wy = 1.5; noCast(mesh(new THREE.PlaneGeometry(1.5, 1.1), std('#fff0d0', { emissive: '#ffd89a', emissiveIntensity: 1.1 }), wx, wy, Z0 + 0.01, up)); const fr = std('#ffffff', { roughness: 0.35 });
    for (const dy of [-0.57, 0.57]) noCast(rbox(1.62, 0.07, 0.08, 0.01, fr, wx, wy + dy, Z0 + 0.04, up)); for (const dx of [-0.78, 0, 0.78]) noCast(rbox(0.06, 1.18, 0.08, 0.01, fr, wx + dx, wy, Z0 + 0.04, up)); rbox(1.75, 0.05, 0.18, 0.01, fr, wx, wy - 0.62, Z0 + 0.09, up); O.win = [wx, wy, Z0]; }
  pic(1.0, 0.68, ctex(300, 204, (c, w, h) => { c.fillStyle = '#f2ece2'; c.fillRect(0, 0, w, h); }), -0.3, 1.65, Z0 + 0.005, 0, up, '#7a5a40', 0.04);
  shelf(up, -2.2, 1.5, Z0); shelf(up, -2.2, 1.0, Z0);
  O.eggs = eggs.map((t, i) => pic(0.36, 0.36, t, X0 + 0.005, 1.6, -1.2 + i * 0.6, PI / 2, up, '#7a5a40', 0.03));
  pic(0.5, 0.16, text('TOY FAN TV', 300, 96, '#ffcf2e', '#1a1420', 46), X0 + 0.005, 2.12, -0.9, PI / 2, up, '#7a5a40', 0.02);
  // furniture
  O.arm = armchair(up, ARM.x, ARM.z, ARM.ry);
  O.chair = pinkChair({ col: '#f4a6c4' }); O.chair.position.set(CHAIR_RB.x, 0, CHAIR_RB.z); up.add(O.chair);
  { const c2 = pinkChair({ col: '#f4a6c4' }); c2.position.set(1.15, 0, -1.85); c2.rotation.y = -0.5; up.add(c2); }
  { const tb = new THREE.Group(); tb.position.set(2.6, 0, -0.4); up.add(tb); rbox(0.6, 0.04, 0.6, 0.015, std('#f7d24a'), 0, 0.42, 0, tb); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.025, 0.025, 0.4, std('#6aaee0'), sx * 0.25, 0.2, sz * 0.25, tb, 12);
    rbox(0.12, 0.12, 0.12, 0.02, std('#e8607a'), -0.1, 0.5, 0.05, tb); rbox(0.1, 0.1, 0.1, 0.02, std('#6ac08a'), 0.08, 0.49, -0.1, tb); rbox(0.09, 0.09, 0.09, 0.02, std('#5aa0e0'), 0.1, 0.485, 0.12, tb); }
  O.toybox = toyBox(up, TOYBOX.x, TOYBOX.z, -0.3);
  { const pl = new THREE.Group(); pl.position.set(-2.85, 0, 2.2); up.add(pl); cyl(0.16, 0.12, 0.32, std('#f4f1ec', { roughness: 0.4 }), 0, 0.16, 0, pl, 24); for (let i = 0; i < 9; i++) { const l = mesh(new THREE.SphereGeometry(0.16, 12, 8), std('#4aa06a', { roughness: 0.7 }), 0.12 * Math.cos(i * 2.4), 0.45 + 0.25 * hash(i), 0.12 * Math.sin(i * 2.4), pl); l.scale.set(0.5, 1.3, 0.25); l.rotation.set(0.5 * Math.sin(i), i, 0.5 * Math.cos(i)); } }
  return O;
}
