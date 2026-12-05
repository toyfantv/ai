// Episode 858 (INV-053 "The Lost & Found Bin", video-farm stories/oddtilt-originals/INV-053_lost_and_found_bin.md): props,
// built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   lfBin()          the middle school's Lost & Found bin: a big grey rolling tub heaped with jackets, a LOST & FOUND sign;
//                    .mouth (an Object3D at the opening's centre), .H (rim height)
//   jacket(col)      one crumpled jacket (a lumpy body, two sleeves, a collar); for the heap and the shaft
//   hoodie(col)      your missing hoodie, laid flat as a cloth (body, hood, sleeves) to hold or hang
//   cactusHoodie(h)  the same hoodie WORN by toaster769's articulated cactus (h = the cactus's height): a tube round the trunk, sleeves
//                    along the arms, the hood round the trunk above the shoulders
//   breastplate()    a steel cuirass (front + back) for the knight; lance(): a striped jousting lance (tip at +z)
//   stealth()        a faceted black stealth fighter (nose at +z), .bay (the bomb bay), .glow (the exhausts)
//   bomb()           a 500 lb bomb (olive, yellow bands, fins; nose at -y)
//   sign(lines, o)   a post sign with painted text lines [[text, colour, px], ...]
//   drips / dust use toast847's pools.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3 } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
export const JACKET_COLS = ['#2f5fb8', '#d8383a', '#2e8a4a', '#f2b21c', '#6a3fb0', '#1e2228', '#e86fa8', '#3cb6c8', '#8a5a34', '#f4f0e6'];

// ---------------------------------------------------------------- a crumpled jacket (about 0.55 x 0.18 x 0.45 m)
export function jacket(col = '#2f5fb8', seed = 0) {
  return wrap((m) => {
    const c = std(col, { roughness: 0.85 }), d = std(new THREE.Color(col).multiplyScalar(0.6), { roughness: 0.9 });
    const b = rbox(0.46, 0.12, 0.42, 0.05, c, 0, 0.06, 0, m); b.rotation.y = (hash(seed) - 0.5) * 0.4;
    for (const s of [-1, 1]) { const sl = mesh(new THREE.CapsuleGeometry(0.06, 0.34, 4, 10), c, s * 0.27, 0.06, 0.04 * s, m); sl.rotation.set(Math.PI / 2, 0, s * (0.5 + 0.5 * hash(seed + s))); }
    const col2 = mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI), d, 0, 0.11, -0.19, m); col2.rotation.x = -Math.PI / 2;
    box(0.02, 0.005, 0.36, std('#c9ccd2', { metalness: 0.8, roughness: 0.3 }), 0.02, 0.125, 0.02, m);   // the zip
  });
}

// ---------------------------------------------------------------- the Lost & Found bin (1.3 x 0.95 x 0.9 m tub on casters)
export function lfBin() {
  const signTx = canvasTex(512, 160, (c, W, H) => { c.fillStyle = '#fff6dc'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1b1d22'; c.lineWidth = 10; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#d8283a'; c.font = FONT(900, 92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LOST & FOUND', W / 2, H / 2 + 4); });
  const g = wrap((m, G) => {
    const W0 = 1.3, D0 = 0.95, H = 0.9, t = 0.05, grey = std('#8c96a4', { roughness: 0.55 }), rim = std('#5f6874', { roughness: 0.5 });
    box(W0, t, D0, grey, 0, 0.12, 0, m);
    for (const s of [-1, 1]) { box(t, H - 0.12, D0, grey, s * (W0 / 2 - t / 2), 0.12 + (H - 0.12) / 2, 0, m); box(W0, H - 0.12, t, grey, 0, 0.12 + (H - 0.12) / 2, s * (D0 / 2 - t / 2), m); }
    for (const s of [-1, 1]) { rbox(W0 + 0.06, 0.06, 0.08, 0.02, rim, 0, H, s * (D0 / 2), m); rbox(0.08, 0.06, D0 + 0.06, 0.02, rim, s * (W0 / 2), H, 0, m); }
    for (const [x, z] of [[-0.55, -0.38], [0.55, -0.38], [-0.55, 0.38], [0.55, 0.38]]) { cyl(0.05, 0.05, 0.04, std('#1b1d22'), x, 0.05, z, m); const w = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14), std('#1b1d22'), x, 0.05, z, m); w.rotation.z = Math.PI / 2; }
    // the heap of jackets above the rim (a mound), the dark gap where your arm goes in
    const inner = box(W0 - 0.12, 0.02, D0 - 0.12, std('#0c0d10', { roughness: 1 }), 0, H - 0.2, 0, m); inner.castShadow = false;
    for (let i = 0; i < 16; i++) { const j = jacket(JACKET_COLS[i % JACKET_COLS.length], i); j.scale.multiplyScalar(0.85 + 0.3 * hash(i + 2)); const a = hash(i + 5) * 6.28, r = 0.15 + 0.3 * hash(i + 6);
      const x = Math.cos(a) * r * 1.4, z = Math.sin(a) * r; if (Math.hypot(x, z + 0.18) < 0.24) continue;
      j.position.set(x * S, (H - 0.18 + 0.12 * hash(i + 7) + (0.45 - r) * 0.25) * S, z * S); j.rotation.set((hash(i + 8) - 0.5) * 0.5, a, (hash(i + 9) - 0.5) * 0.5); j.scale.y *= 1; G.add(j); }
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ map: signTx, roughness: 0.6 })); sp.position.set(0, 0.55, D0 / 2 + 0.03); m.add(sp);
    const mouth = new THREE.Object3D(); mouth.position.set(0, H - 0.1, -0.18); m.add(mouth); G.userData.mouth = mouth;
  });
  g.userData.H = 0.9; return g;
}

// ---------------------------------------------------------------- your hoodie, held as a cloth (origin at the hood's top)
export function hoodie(col = '#ff4fa3') {
  return wrap((m) => { const c = std(col, { roughness: 0.9 }), d = std(new THREE.Color(col).multiplyScalar(0.55), { roughness: 0.9 });
    rbox(0.5, 0.6, 0.06, 0.03, c, 0, -0.5, 0, m);
    const hood = mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), c, 0, -0.14, 0, m); hood.scale.set(1, 1.1, 0.6); hood.rotation.x = Math.PI;
    for (const s of [-1, 1]) { const sl = mesh(new THREE.CapsuleGeometry(0.06, 0.48, 4, 10), c, s * 0.3, -0.52, 0, m); sl.rotation.z = s * 0.25; }
    box(0.26, 0.11, 0.07, d, 0, -0.65, 0.005, m);   // the pocket
    box(0.5, 0.05, 0.065, d, 0, -0.78, 0, m);
    // a white 'X' print on the front
    const pr = std('#ffffff', { roughness: 0.8 }); for (const s of [-1, 1]) { const b = box(0.2, 0.035, 0.065, pr, 0, -0.4, 0.004, m); b.rotation.z = s * 0.75; }
  });
}

// ---------------------------------------------------------------- the hoodie worn by toaster769.cactus(h): trunk r 0.34, arms at 0.48 h
export function cactusHoodie(h = 2.3, col = '#ff4fa3') {
  return wrap((m) => { const c = std(col, { roughness: 0.9, side: THREE.DoubleSide }), d = std(new THREE.Color(col).multiplyScalar(0.55), { roughness: 0.9 });
    const yS = h * 0.48, y0 = yS - 0.62, y1 = yS + 0.14;
    // the body: a tube round the trunk (ribs reach 0.34 * 1.07)
    cyl(0.43, 0.45, y1 - y0, c, 0, (y0 + y1) / 2, 0, m, 24);
    cyl(0.455, 0.455, 0.08, d, 0, y0 + 0.04, 0, m, 24);   // the waistband
    cyl(0.25, 0.43, 0.14, c, 0, y1 + 0.06, 0, m, 24);     // shoulders sloping in to the neck
    // the hood: a cowl round the trunk just above the shoulders, bunched at the back
    const hood = mesh(new THREE.TorusGeometry(0.4, 0.11, 10, 24), c, 0, y1 + 0.16, -0.03, m); hood.rotation.x = Math.PI / 2; hood.scale.set(1, 1.15, 1);
    const back = mesh(new THREE.SphereGeometry(0.24, 12, 10), c, 0, y1 + 0.28, -0.36, m); back.scale.set(1.2, 1.1, 0.6);
    // sleeves: along the arm (out 0.52 m from x = 0.32), then up the forearm to about half its length
    for (const s of [-1, 1]) {
      const up = cyl(0.23, 0.24, 0.6, c, s * 0.6, yS + 0.06, 0, m, 16); up.rotation.z = Math.PI / 2;
      const fe = cyl(0.225, 0.23, 0.5, c, s * 0.84, yS + 0.33, 0, m, 16); void fe;
      cyl(0.235, 0.235, 0.07, d, s * 0.84, yS + 0.59, 0, m, 16);   // the cuff
    }
    box(0.36, 0.17, 0.03, d, 0, y0 + 0.26, 0.455, m);   // the pocket
    const pr = std('#ffffff', { roughness: 0.8 }); for (const s of [-1, 1]) { const b = box(0.24, 0.04, 0.02, pr, 0, y0 + 0.52, 0.46, m); b.rotation.z = s * 0.75; }
  });
}

// ---------------------------------------------------------------- knight kit
export function breastplate(w = 0.52, h = 0.58, d = 0.36) {
  return wrap((m) => { const steel = std('#c3c9d0', { metalness: 0.9, roughness: 0.28 }), trim = std('#d8b04a', { metalness: 0.9, roughness: 0.3 });
    const f = rbox(w, h, 0.05, 0.03, steel, 0, 0, d / 2, m); f.scale.z = 1; rbox(w, h, 0.05, 0.03, steel, 0, 0, -d / 2, m);
    for (const s of [-1, 1]) rbox(0.05, h * 0.9, d, 0.02, steel, s * w / 2, 0, 0, m);
    box(w * 0.9, 0.04, 0.02, trim, 0, h * 0.44, d / 2 + 0.03, m); box(0.04, h * 0.8, 0.02, trim, 0, 0, d / 2 + 0.03, m);
    for (const s of [-1, 1]) { const p = mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, s * (w / 2 + 0.02), h / 2 - 0.04, 0, m); p.scale.set(1, 0.7, 1.2); }   // pauldrons
    // a tabard: blue with a gold cross
    const tb = std('#2a4fb8', { roughness: 0.85 }); box(w * 0.7, h * 0.7, 0.02, tb, 0, -h * 0.55, d / 2 + 0.02, m); box(0.06, h * 0.5, 0.01, trim, 0, -h * 0.55, d / 2 + 0.035, m); box(w * 0.4, 0.06, 0.01, trim, 0, -h * 0.45, d / 2 + 0.035, m);
  });
}
export function lance(len = 3.6) {
  return wrap((m) => { const a = std('#f2f0ea', { roughness: 0.5 }), b = std('#d8283a', { roughness: 0.5 });
    const n = 8; for (let i = 0; i < n; i++) { const r0 = 0.07 - 0.055 * (i + 1) / n, r1 = 0.07 - 0.055 * i / n; const s = mesh(new THREE.CylinderGeometry(r0, r1, len / n, 14), i % 2 ? b : a, 0, 0, (i + 0.5) * len / n - 0.4, m); s.rotation.x = Math.PI / 2; }
    const v = mesh(new THREE.ConeGeometry(0.2, 0.4, 16, 1, true), std('#c3c9d0', { metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }), 0, 0, -0.25, m); v.rotation.x = Math.PI / 2;   // the vamplate (hand guard)
    cyl(0.04, 0.04, 0.5, std('#3a2a1c'), 0, 0, -0.6, m).rotation.x = Math.PI / 2;
  });
}

// ---------------------------------------------------------------- the stealth fighter (about 13 m span, 20 m long, nose at +z)
export function stealth() {
  const g = wrap((m, G) => {
    const skin = new THREE.MeshStandardMaterial({ color: '#1e2126', roughness: 0.42, metalness: 0.55, flatShading: true });
    // a faceted arrowhead: nose, swept wing tips, a sawtooth tail; top ridge and a flat belly
    const P = { nose: [0, 0, 10], lt: [-6.6, 0, -4.5], rt: [6.6, 0, -4.5], lb: [-2.4, 0, -6.6], cb: [0, 0, -5.2], rb: [2.4, 0, -6.6], top: [0, 1.5, 0.5], cock: [0, 1.0, 5.6], bel: [0, -0.55, 0.5] };
    const tri = []; const T = (a, b, c) => tri.push(...P[a], ...P[b], ...P[c]);
    T('nose', 'cock', 'lt'); T('cock', 'top', 'lt'); T('nose', 'rt', 'cock'); T('cock', 'rt', 'top');
    T('top', 'lb', 'lt'); T('top', 'cb', 'lb'); T('top', 'rb', 'cb'); T('top', 'rt', 'rb');
    T('nose', 'lt', 'bel'); T('nose', 'bel', 'rt'); T('bel', 'lt', 'lb'); T('bel', 'lb', 'cb'); T('bel', 'cb', 'rb'); T('bel', 'rb', 'rt');
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); geo.computeVertexNormals();
    const body = mesh(geo, skin, 0, 0, 0, m); body.material.side = THREE.DoubleSide;
    // the canopy (dark gold glass) and two canted tail fins
    const can = mesh(new THREE.SphereGeometry(0.7, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3a3018', metalness: 0.9, roughness: 0.15, flatShading: true }), 0, 1.05, 4.6, m); can.scale.set(0.9, 0.6, 2.0);
    for (const s of [-1, 1]) { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, -2.6, 0, 2.4, -3.4], 3)); f.computeVertexNormals(); const fin = mesh(f, skin, s * 1.5, 0.8, -2.6, m); fin.rotation.z = -s * 0.55; fin.material = skin; }
    // exhaust glow slots at the tail
    const glow = new THREE.MeshBasicMaterial({ color: '#ffb070', toneMapped: false }); for (const s of [-1, 1]) box(1.2, 0.12, 0.05, glow, s * 1.2, 0.35, -5.6, m);
    // the bomb bay: open doors under the belly
    const bay = new THREE.Object3D(); bay.position.set(0, -0.7, 0.8); m.add(bay); G.userData.bay = bay;
    for (const s of [-1, 1]) { const dr = box(0.05, 0.9, 3.0, skin, s * 0.6, -0.95, 0.8, m); dr.rotation.z = s * 0.25; }
    // nav lights
    mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3030', toneMapped: false }), -6.5, 0.02, -4.4, m); mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#30ff60', toneMapped: false }), 6.5, 0.02, -4.4, m);
  });
  return g;
}

// ---------------------------------------------------------------- the 500 lb bomb (2.2 m long, nose down at -y; origin at its middle)
export function bomb() {
  const tx = canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#4a5434'; c.fillRect(0, 0, W, H); c.fillStyle = '#f4e7a0'; c.font = FONT(900, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('500 LB', W / 2, H / 2 + 2); });
  return wrap((m) => { const ol = std('#4a5434', { roughness: 0.55, metalness: 0.2 }), yl = std('#f2c81a', { roughness: 0.5 });
    const b = mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.2, 20), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55, metalness: 0.2 }), 0, 0, 0, m); b.material.map.rotation = 0;
    const nose = mesh(new THREE.SphereGeometry(0.17, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), ol, 0, -0.6, 0, m); nose.scale.y = 2.2;
    cyl(0.17, 0.06, 0.5, ol, 0, 0.85, 0, m);
    cyl(0.175, 0.175, 0.06, yl, 0, -0.45, 0, m); cyl(0.175, 0.175, 0.06, yl, 0, 0.45, 0, m);
    for (let i = 0; i < 4; i++) { const f = box(0.02, 0.4, 0.34, ol, 0, 1.0, 0, m); f.rotation.y = i * Math.PI / 4 * 2 + Math.PI / 4; f.position.set(Math.cos(i * Math.PI / 2 + Math.PI / 4) * 0.12, 1.0, Math.sin(i * Math.PI / 2 + Math.PI / 4) * 0.12); f.rotation.y = -(i * Math.PI / 2 + Math.PI / 4); }
    const ring = mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 20), ol, 0, 1.15, 0, m); ring.rotation.x = Math.PI / 2;
  });
}

// ---------------------------------------------------------------- a post sign; lines = [[text, colour, px], ...]
export function sign(lines, { w = 1.6, h = 0.9, bg = '#fff4d8', border = '#1b1d22', post = 1.4, posts = 2 } = {}) {
  const tx = canvasTex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = border; c.lineWidth = 12; c.strokeRect(8, 8, W - 16, H - 16);
    c.textAlign = 'center'; c.textBaseline = 'middle'; const n = lines.length; lines.forEach(([t, col, px], i) => { c.fillStyle = col; c.font = FONT(900, px); c.fillText(t, W / 2, H * (i + 0.5) / n + 4); }); });
  return wrap((m) => { const wood = std('#7a5a3a', { roughness: 0.85 });
    box(w + 0.06, h + 0.06, 0.05, std('#e8e0cc'), 0, post + h / 2, 0, m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); p.position.set(0, post + h / 2, 0.027); m.add(p);
    const xs = posts === 2 ? [-w * 0.35, w * 0.35] : [0]; for (const x of xs) box(0.08, post + h * 0.5, 0.08, wood, x, (post + h * 0.5) / 2, -0.06, m);
  });
}
export { hash, v3 };
