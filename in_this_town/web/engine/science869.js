// Episode 869 (INV-060 "The High School Science Fair", video-farm stories/oddtilt-originals/INV-060_high_school_science_fair.md):
// props built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   fairTable(cloth)        a folding table with a cloth skirt (top at 0.76 m)
//   trifold(title, sub, bg) a tri-fold poster board standing on a table (0.9 m tall)
//   reactor()               the NASA kid's fusion reactor: a glowing torus on a stand, coils, a core (.glow(k, t), .core)
//   trophy(h)               a cheap gold plastic trophy (cup, handles, a column, a base with a plaque)
//   rosette(col, txt)       a prize ribbon rosette
//   sodaVolcano()           your baking-soda volcano on a tray
//   volcano(r, h)           the Icelandic volcano: a jagged cone with a crater and a lava lake (.lava)
//   icebreaker()            a red Russian icebreaker, the deck at y = DECK (m), bow to +z: a white bridge, a funnel, rails, a flag
//   iceChunk(w, h, seed)    a glacier chunk (faceted blue ice)
//   nasaCap()               a navy cap with a NASA-ish patch
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3 } from './core.js';
import { wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
export const DECK = 4.0;

export function fairTable(cloth = '#2a5fd0', w = 1.8, d = 0.75) {
  return wrap((m) => {
    box(w, 0.04, d, std('#e8e2d4', { roughness: 0.6 }), 0, 0.74, 0, m);
    box(w + 0.02, 0.62, 0.01, std(cloth, { roughness: 0.85 }), 0, 0.42, d / 2 + 0.005, m);
    for (const s of [-1, 1]) box(0.01, 0.62, d, std(cloth, { roughness: 0.85 }), s * (w / 2 + 0.005), 0.42, 0, m);
    for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) for (const z of [-d / 2 + 0.08]) cyl(0.015, 0.015, 0.72, std('#888', { metalness: 0.7, roughness: 0.3 }), x, 0.36, z, m, 8);
  });
}
export function trifold(title, sub, bg = '#ffffff', ink = '#1a3fa8') {
  return wrap((m) => {
    const tx = canvasTex(768, 384, (c, W, H) => {
      c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = ink; c.textAlign = 'center';
      c.font = FONT(900, 52); c.fillText(title, W / 2, 70); c.font = FONT(700, 26); c.fillText(sub, W / 2, 110);
      for (let i = 0; i < 4; i++) { c.fillStyle = ['#ffd84a', '#7ad0ff', '#ff8ab4', '#9be87a'][i]; c.fillRect(40 + i * 180, 150, 150, 110); c.fillStyle = '#333'; for (let j = 0; j < 4; j++) c.fillRect(50 + i * 180, 280 + j * 20, 130 - 20 * (j % 2), 8); }
    });
    const mat = (u0, u1) => { const t2 = tx.clone(); t2.needsUpdate = true; t2.repeat.set(u1 - u0, 1); t2.offset.set(u0, 0); return new THREE.MeshStandardMaterial({ map: t2, roughness: 0.8 }); };
    const H = 0.9, Wc = 0.8, Ws = 0.4;
    const c = mesh(new THREE.PlaneGeometry(Wc, H), mat(0.25, 0.75), 0, H / 2, 0, m); c.material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * Wc / 2, 0, 0); g.rotation.y = -s * 0.65; m.add(g);
      const p = mesh(new THREE.PlaneGeometry(Ws, H), mat(s < 0 ? 0 : 0.75, s < 0 ? 0.25 : 1), s * Ws / 2, H / 2, 0, g); p.material.side = THREE.DoubleSide; }
  });
}
export function reactor() {
  const core = new THREE.MeshStandardMaterial({ color: '#bff6ff', emissive: '#38d8ff', emissiveIntensity: 2.0, roughness: 0.2 });
  const ring = new THREE.MeshStandardMaterial({ color: '#d0d8e4', metalness: 0.85, roughness: 0.25 });
  const glowRing = new THREE.MeshBasicMaterial({ color: '#6ff0ff', transparent: true, opacity: 0.85, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
  const g = wrap((m) => {
    cyl(0.32, 0.38, 0.12, std('#2a3040', { metalness: 0.6, roughness: 0.4 }), 0, 0.06, 0, m, 32);
    cyl(0.05, 0.05, 0.35, ring, 0, 0.26, 0, m, 12);
    const tor = mesh(new THREE.TorusGeometry(0.3, 0.06, 16, 48), ring, 0, 0.62, 0, m); tor.rotation.x = Math.PI / 2 - 0.25;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const c = mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16), std('#c8782a', { metalness: 0.9, roughness: 0.3 }), 0, 0, 0, tor); c.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0); c.rotation.set(0, 0, a); c.rotation.x = Math.PI / 2; c.lookAt(0, 0, 0); }
    const gr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 12, 48), glowRing); gr.position.copy(tor.position); gr.rotation.copy(tor.rotation); m.add(gr); m.userData.gr = gr;
    const cs = mesh(new THREE.SphereGeometry(0.11, 24, 16), core, 0, 0.62, 0, m); m.userData.core = cs;
    for (const s of [-1, 1]) { cyl(0.025, 0.025, 0.5, ring, s * 0.36, 0.36, 0, m, 10); mesh(new THREE.SphereGeometry(0.05, 12, 8), std('#ff4fd8', { emissive: '#ff2ab8', emissiveIntensity: 1.2 }), s * 0.36, 0.62, 0, m); }
    const lab = canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#10204a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = FONT(900, 36); c.textAlign = 'center'; c.fillText('FUSION v9', W / 2, 46); });
    const pl = mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 }), 0, 0.06, 0.385, m); void pl;
  });
  g.glow = (k, t) => { core.emissiveIntensity = 2 + 6 * k + 0.6 * Math.sin(t * 20); glowRing.opacity = Math.min(1, 0.6 + 0.4 * k); glowRing.color.set(k > 0.5 ? '#ffd28a' : '#6ff0ff'); };
  return g;
}
export function trophy(h = 0.7) {
  return wrap((m) => {
    const gold = new THREE.MeshStandardMaterial({ color: '#ffc83a', metalness: 0.55, roughness: 0.32, emissive: '#3a2400', emissiveIntensity: 0.15 });
    const k = h / 0.7;
    box(0.28 * k, 0.1 * k, 0.2 * k, std('#3a2a24', { roughness: 0.5 }), 0, 0.05 * k, 0, m);
    box(0.2 * k, 0.08 * k, 0.15 * k, std('#f4f0e8', { roughness: 0.5 }), 0, 0.14 * k, 0, m);
    cyl(0.025 * k, 0.04 * k, 0.18 * k, gold, 0, 0.27 * k, 0, m, 16);
    const pts = [[0.03, 0], [0.06, 0.02], [0.13, 0.12], [0.16, 0.25], [0.155, 0.27]].map(([r, y]) => new THREE.Vector2(r * k, y * k));
    const cup = mesh(new THREE.LatheGeometry(pts, 32), gold, 0, 0.36 * k, 0, m); cup.material = gold.clone(); cup.material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(0.06 * k, 0.012 * k, 8, 20, Math.PI * 1.2), gold, s * 0.15 * k, 0.52 * k, 0, m); hd.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 0.4 + Math.PI; }
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.035 : 0.08) * k, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    mesh(new THREE.ExtrudeGeometry(star, { depth: 0.015 * k, bevelEnabled: false }), gold, 0, 0.72 * k, -0.007 * k, m);
    const lab = canvasTex(256, 96, (c, W, H) => { c.fillStyle = '#d9b44a'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a1a08'; c.font = FONT(900, 40); c.textAlign = 'center'; c.fillText('1ST PLACE', W / 2, 58); });
    mesh(new THREE.PlaneGeometry(0.2 * k, 0.07 * k), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.4, metalness: 0.4 }), 0, 0.05 * k, 0.101 * k, m);
  });
}
export function rosette(col = '#1f5ae0', txt = '1ST') {
  return wrap((m) => {
    const tx = canvasTex(128, 128, (c, W, H) => { c.fillStyle = col; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill(); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(64, 64, 40, 0, 7); c.fill(); c.fillStyle = '#10204a'; c.font = FONT(900, 34); c.textAlign = 'center'; c.fillText(txt, 64, 76); });
    const d = mesh(new THREE.CircleGeometry(0.09, 32), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0.01, m); void d;
    for (const s of [-1, 1]) { const t = box(0.045, 0.16, 0.004, std(col), s * 0.03, -0.12, 0, m); t.rotation.z = s * 0.2; }
  });
}
export function sodaVolcano() {
  return wrap((m) => {
    box(0.5, 0.02, 0.4, std('#b8b0a0', { metalness: 0.4, roughness: 0.4 }), 0, 0.01, 0, m);
    const pts = [[0.2, 0], [0.16, 0.08], [0.08, 0.2], [0.05, 0.22], [0.035, 0.2]].map(([r, y]) => new THREE.Vector2(r, y));
    const c = mesh(new THREE.LatheGeometry(pts, 9), std('#8a5a34', { roughness: 0.95, flatShading: true }), 0, 0.02, 0, m); c.material.side = THREE.DoubleSide;
    mesh(new THREE.SphereGeometry(0.045, 10, 6), std('#ff6a3a', { emissive: '#a02a00', emissiveIntensity: 0.4 }), 0, 0.22, 0, m).scale.y = 0.4;
    const lab = canvasTex(256, 64, (c2, W, H) => { c2.fillStyle = '#fff'; c2.fillRect(0, 0, W, H); c2.fillStyle = '#333'; c2.font = FONT(700, 30); c2.textAlign = 'center'; c2.fillText('my volcano :)', W / 2, 42); });
    mesh(new THREE.PlaneGeometry(0.2, 0.05), new THREE.MeshStandardMaterial({ map: lab }), 0.13, 0.03, 0.201, m);
  });
}
export function volcano(r = 40, h = 22) {
  const lava = new THREE.MeshStandardMaterial({ color: '#ff8a1a', emissive: '#ff5000', emissiveIntensity: 1.6, roughness: 0.5 });
  const g = wrap((m) => {
    const N = 64, pts = [[r, 0], [r * 0.7, h * 0.25], [r * 0.42, h * 0.65], [r * 0.24, h * 0.95], [r * 0.2, h], [r * 0.16, h * 0.9], [r * 0.12, h * 0.72]].map(([a, b]) => new THREE.Vector2(a, b));
    const geo = new THREE.LatheGeometry(pts, N); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const a = Math.atan2(z, x); const n = 1 + 0.07 * Math.sin(a * 7 + y * 0.3) + 0.05 * Math.sin(a * 13 + 1.7) + 0.04 * (hash(Math.round(a * 30) + Math.round(y)) - 0.5); p.setX(i, x * n); p.setZ(i, z * n); }
    geo.computeVertexNormals();
    const rock = new THREE.MeshStandardMaterial({ color: '#6a5a52', roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
    mesh(geo, rock, 0, 0, 0, m);
    const lk = mesh(new THREE.CircleGeometry(r * 0.13, 40), lava, 0, h * 0.74, 0, m); lk.rotation.x = -Math.PI / 2; lk.castShadow = false; m.userData.lava = lk;
    // lava streaks down the flank
    for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.32; const s = mesh(new THREE.PlaneGeometry(1.1 + 0.6 * hash(i), h * 1.0), lava, Math.cos(a) * r * 0.42, h * 0.5, Math.sin(a) * r * 0.42, m); s.lookAt(Math.cos(a) * r * 2, h * 0.2, Math.sin(a) * r * 2); s.rotateX(-0.95); s.castShadow = false; }
  });
  g.lava = lava;
  return g;
}
export function icebreaker() {
  return wrap((m) => {
    const red = std('#c8202a', { roughness: 0.55 }), white = std('#f2efe8', { roughness: 0.6 }), deckM = std('#6a7078', { roughness: 0.8 }), dark = std('#2a2c30');
    const L = 60, B = 13;
    // the hull: a box with a pointed bow (an extruded outline), red with a black boot line
    const sh = new THREE.Shape(); sh.moveTo(-B / 2, -L / 2); sh.lineTo(B / 2, -L / 2); sh.lineTo(B / 2, L / 2 - 14); sh.quadraticCurveTo(B / 2, L / 2 - 3, 0, L / 2); sh.quadraticCurveTo(-B / 2, L / 2 - 3, -B / 2, L / 2 - 14); sh.closePath();
    const hull = mesh(new THREE.ExtrudeGeometry(sh, { depth: DECK + 3, bevelEnabled: false }), red, 0, DECK, 0, m); hull.rotation.x = Math.PI / 2;
    const boot = mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }), dark, 0, 0.6, 0, m); boot.rotation.x = Math.PI / 2; boot.scale.set(1.004, 1.004, 1);
    const dk = mesh(new THREE.ShapeGeometry(sh), deckM, 0, DECK + 0.01, 0, m); dk.rotation.x = Math.PI / 2; dk.scale.set(0.985, 0.985, 1);
    // deck planks / non-slip texture
    dk.material = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, map: canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#5a9a6a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 4000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; c.fillRect(hash(i) * W, hash(i + 3) * H, 3, 3); } c.fillStyle = '#e8c23a'; for (let k = 0; k < 6; k++) c.fillRect(0, k * 86, W, 6); }) });
    dk.material.map.wrapS = dk.material.map.wrapT = THREE.RepeatWrapping; dk.material.map.repeat.set(2, 4);
    // the bulwark rail round the deck edge (white)
    for (const s of [-1, 1]) { box(0.12, 1.0, L - 14, white, s * (B / 2 - 0.06), DECK + 0.5, -7, m); }
    box(B, 1.0, 0.12, white, 0, DECK + 0.5, -L / 2 + 0.06, m);
    // the superstructure aft: white blocks, the bridge with dark windows, the funnel
    box(11, 5, 14, white, 0, DECK + 2.5, -18, m); box(12, 3.2, 8, white, 0, DECK + 6.6, -16, m);
    const win = new THREE.MeshStandardMaterial({ color: '#1a2838', roughness: 0.1, metalness: 0.4, emissive: '#2a4058', emissiveIntensity: 0.2 });
    box(11.2, 1.4, 0.1, win, 0, DECK + 7.0, -11.95, m);
    for (let i = 0; i < 6; i++) box(1.0, 0.8, 0.1, win, -4.2 + i * 1.7, DECK + 3.2, -10.95, m);
    const fun = rbox(3.6, 6, 5, 0.6, red, 0, DECK + 10, -21, m); void fun; box(3.62, 1.2, 5.02, dark, 0, DECK + 12.6, -21, m);
    cyl(0.12, 0.12, 9, white, 0, DECK + 12.5, -14, m, 8); box(4, 0.15, 0.15, white, 0, DECK + 15, -14, m);
    // the flag (white / blue / red stripes) on the mast
    const fl = canvasTex(96, 64, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H / 3); c.fillStyle = '#1c3fb0'; c.fillRect(0, H / 3, W, H / 3); c.fillStyle = '#d8262a'; c.fillRect(0, 2 * H / 3, W, H / 3); });
    const f = mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ map: fl, side: THREE.DoubleSide, roughness: 0.8 }), 1.2, DECK + 16.2, -14, m); m.userData.flag = f;
    // the name on the bow
    const nm = canvasTex(512, 96, (c, W, H) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.font = FONT(900, 70); c.textAlign = 'center'; c.fillText('ЛЕДОКОЛ-9', W / 2, 72); });
    for (const s of [-1, 1]) { const n = mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshStandardMaterial({ map: nm, transparent: true, roughness: 0.6 }), s * (B / 2 + 0.02), DECK - 1.2, 12, m); n.rotation.y = s * Math.PI / 2; n.castShadow = false; }
    // deck dressing: bollards, a winch, coiled hawsers, lifebuoys on the rail
    for (const [x, z] of [[-4.5, 6], [4.5, 6], [-4.5, 14], [4.5, 14], [-4.5, -2], [4.5, -2]]) { cyl(0.3, 0.35, 0.7, dark, x, DECK + 0.35, z, m, 12); cyl(0.42, 0.42, 0.1, dark, x, DECK + 0.72, z, m, 12); }
    rbox(2.0, 1.2, 1.6, 0.15, std("#2f6a3a", { roughness: 0.6 }), -3.6, DECK + 0.6, 21, m);
    for (const z of [0, 10]) for (const s of [-1, 1]) { const lb = mesh(new THREE.TorusGeometry(0.38, 0.11, 10, 24), std('#ff6a1a', { roughness: 0.6 }), s * (B / 2 - 0.2), DECK + 0.75, z, m); lb.rotation.y = Math.PI / 2; }
  });
}
export function iceChunk(w = 3, h = 2.4, seed = 1) {
  return wrap((m) => {
    const geo = new THREE.IcosahedronGeometry(1, 1); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * hash(seed * 31 + Math.round((p.getX(i) + 2) * 7) * 13 + Math.round((p.getY(i) + 2) * 7) * 5 + Math.round((p.getZ(i) + 2) * 7)); p.setXYZ(i, p.getX(i) * k * w / 2, p.getY(i) * k * h / 2, p.getZ(i) * k * w / 2.2); }
    geo.computeVertexNormals();
    const ice = new THREE.MeshStandardMaterial({ color: '#bfe8ff', roughness: 0.12, metalness: 0.05, flatShading: true, emissive: '#1a5a90', emissiveIntensity: 0.18 });
    mesh(geo, ice, 0, 0, 0, m);
    const snow = mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3.2), std('#f6fbff', { roughness: 0.6, flatShading: true }), 0, h * 0.18, 0, m); snow.scale.set(w * 0.46, h * 0.36, w * 0.42);
  });
}
export function nasaCap() {
  return wrap((m) => {
    const navy = std('#14245a', { roughness: 0.7 });
    const c = mesh(new THREE.SphereGeometry(0.115, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), navy, 0, 0, 0, m); c.scale.set(1, 0.8, 1.05);
    const b = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 20, 1, false, -Math.PI / 2, Math.PI), navy, 0, 0.005, 0.1, m); b.scale.set(1, 1, 0.8);
    const tx = canvasTex(128, 128, (c2, W, H) => { c2.fillStyle = '#0b3d91'; c2.beginPath(); c2.arc(64, 64, 62, 0, 7); c2.fill(); c2.fillStyle = '#fff'; c2.font = FONT(900, 34); c2.textAlign = 'center'; c2.fillText('NASA', 64, 76); c2.strokeStyle = '#fc3d21'; c2.lineWidth = 8; c2.beginPath(); c2.moveTo(14, 90); c2.quadraticCurveTo(64, 40, 116, 44); c2.stroke(); });
    const p = mesh(new THREE.CircleGeometry(0.045, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }), 0, 0.055, 0.1, m); p.rotation.x = -0.45;
  });
}
export function badge() {
  return wrap((m) => {
    const tx = canvasTex(128, 128, (c2) => { c2.fillStyle = '#0b3d91'; c2.beginPath(); c2.arc(64, 64, 62, 0, 7); c2.fill(); c2.fillStyle = '#fff'; c2.font = FONT(900, 34); c2.textAlign = 'center'; c2.fillText('NASA', 64, 76); });
    mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, m);
  });
}
void v3;
