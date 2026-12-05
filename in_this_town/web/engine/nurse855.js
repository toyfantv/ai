// Episode 855 (INV-055 "The School Nurse's Ice Pack", video-farm stories/oddtilt-originals/INV-055_school_nurses_ice_pack.md):
// props built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   icePack()          a soggy blue gel ice pack (sagging, wet sheen)
//   nurseCap()         a white nurse's cap with a red cross
//   freezerWall(w, h)  the clinic's walk-in freezer: a steel wall with a heavy door (.door pivots on its hinge), a frost glow inside
//   saucer(R)          the alien saucer: a hull, a glass dome, a rim of lights; .beam (a green tractor-beam cone, hidden by default)
//   shipWheel()        the saucer's steering wheel on a column (.wheel turns)
//   screen(w, h, seed) an emissive alien control screen (graphs, glyphs); .crack(k) shows a cracked face
//   bandAid()          a Band-Aid (for the shout and the end)
//   antennae()         a pair of bobbing Martian antennae (for the guards' heads)
//   crater(r)          a moon crater: a raised rim ring and a dark bowl
//   rocket()           the bazooka's rocket (body, fins, a nose)
//   iceShard(h, seed)  a jagged ice spike (glacier dressing)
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

export function icePack() {
  return wrap((m) => {
    const g = new RoundedBoxGeometry(0.2, 0.035, 0.14, 4, 0.016); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) - 0.5 * (x * x + z * z) * 1.2); }   // it sags
    g.computeVertexNormals();
    mesh(g, std('#3aa8ff', { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.92, emissive: '#0a3a70', emissiveIntensity: 0.25 }), 0, 0, 0, m);
    const lab = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a5ad8'; c.font = FONT(900, 54); c.textAlign = 'center'; c.fillText('ICE', w / 2, 62); c.font = FONT(700, 26); c.fillText('COLD PACK', w / 2, 104); });
    const l = mesh(new THREE.PlaneGeometry(0.09, 0.045), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 }), 0, 0.019, 0, m); l.rotation.x = -Math.PI / 2;
  });
}
export function nurseCap() {
  return wrap((m) => {
    const w = std('#ffffff', { roughness: 0.55 });
    const c = mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 4, 1, false, Math.PI / 4), w, 0, 0.04, 0, m); c.scale.set(1.25, 1, 0.75);
    const f = box(0.22, 0.07, 0.012, w, 0, 0.075, 0.07, m); f.rotation.x = -0.25;
    const red = std('#e02424', { roughness: 0.5 });
    box(0.05, 0.016, 0.004, red, 0, 0.08, 0.078, m).rotation.x = -0.25; box(0.016, 0.05, 0.004, red, 0, 0.08, 0.078, m).rotation.x = -0.25;
  });
}
// the walk-in freezer: a steel front (w x h) facing +z, the door (0.95 x 2.0) on the left of centre, hinged on its left edge
export function freezerWall(w = 3.2, h = 2.8) {
  return wrap((m, g) => {
    const steel = std('#c9d0d8', { metalness: 0.6, roughness: 0.32 }), dark = std('#8a939e', { metalness: 0.6, roughness: 0.4 });
    const DW = 0.95, DH = 2.0, dx = -0.2;
    box((w / 2 + dx) - DW / 2, h, 0.12, steel, (-w / 2 + (dx - DW / 2)) / 2, h / 2, 0, m);
    box(w / 2 - (dx + DW / 2), h, 0.12, steel, (w / 2 + dx + DW / 2) / 2, h / 2, 0, m);
    box(DW, h - DH, 0.12, steel, dx, DH + (h - DH) / 2, 0, m);
    for (let i = 0; i < 7; i++) { const x = -w / 2 + 0.2 + i * (w - 0.4) / 6; if (Math.abs(x - dx) > DW / 2 + 0.06) box(0.02, h, 0.01, dark, x, h / 2, 0.065, m); }
    // inside: frosty blue-white glow and a back wall of ice
    const ins = mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ color: '#cfeeff', toneMapped: true }), dx, DH / 2, -0.3, m);
    box(DW + 0.02, 0.02, 0.6, std('#e8f6ff', { roughness: 0.2 }), dx, 0.01, -0.3, m); void ins;
    const sign = canvasTex(512, 160, (c, W, H) => { c.fillStyle = '#1d4fd0'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = FONT(900, 70); c.textAlign = 'center'; c.fillText('FREEZER', W / 2, 78); c.font = FONT(700, 36); c.fillText('NURSE ONLY ❄ -40°', W / 2, 134); });
    mesh(new THREE.PlaneGeometry(0.8, 0.25), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 }), dx, DH + 0.25, 0.07, m);
    // the door: a pivot at its hinge (left edge), swinging outward (+z) by -rotation.y
    const piv = new THREE.Group(); piv.position.set(dx - DW / 2, 0, 0.06); m.add(piv);
    rbox(DW, DH, 0.14, 0.02, steel, DW / 2, DH / 2, 0.02, piv);
    const hd = cyl(0.025, 0.025, 0.5, std('#3a3f48', { metalness: 0.8, roughness: 0.3 }), DW - 0.12, 1.05, 0.13, piv); void hd;
    box(0.05, 0.08, 0.08, dark, DW - 0.12, 1.32, 0.1, piv); box(0.05, 0.08, 0.08, dark, DW - 0.12, 0.78, 0.1, piv);
    for (const y of [0.3, 1.7]) box(0.12, 0.14, 0.06, dark, 0.02, y, 0.1, piv);
    const fr = mesh(new THREE.PlaneGeometry(DW * 0.8, 0.5), new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (c, W, H) => { for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(240,250,255,${0.2 + 0.4 * hash(i)})`; c.fillRect(hash(i + 1) * W, H - hash(i + 2) * hash(i + 3) * H, 2 + 3 * hash(i + 4), 2); } }), transparent: true, roughness: 0.4 }), DW / 2, 0.25, 0.095, piv); void fr;
    g.userData.door = piv; g.userData.doorX = dx; g.userData.DW = DW;
  });
}
export function saucer(R = 4) {
  return wrap((m, g) => {
    const hull = std('#b8c2cc', { metalness: 0.85, roughness: 0.22 }), band = std('#5a6470', { metalness: 0.8, roughness: 0.3 });
    const pts = [[0, -0.55], [0.35, -0.55], [0.7, -0.4], [1, -0.05], [1.02, 0], [0.9, 0.12], [0.55, 0.28], [0.35, 0.32], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x * R, y * R * 0.6));
    mesh(new THREE.LatheGeometry(pts, 64), hull, 0, 0, 0, m);
    mesh(new THREE.TorusGeometry(R * 1.0, R * 0.035, 10, 80), band, 0, 0, 0, m).rotation.x = Math.PI / 2;
    const dome = mesh(new THREE.SphereGeometry(R * 0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9ff0c8', emissive: '#30c890', emissiveIntensity: 0.6, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.2 }), 0, R * 0.18, 0, m); void dome;
    const lights = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const l = mesh(new THREE.SphereGeometry(R * 0.05, 10, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffe14a' : '#ff4fd8', toneMapped: false }), Math.cos(a) * R * 0.93, R * 0.02, Math.sin(a) * R * 0.93, m); l.castShadow = false; lights.push(l); }
    const port = mesh(new THREE.CircleGeometry(R * 0.2, 32), new THREE.MeshBasicMaterial({ color: '#b6ffd9', toneMapped: false }), 0, -R * 0.335, 0, m); port.rotation.x = Math.PI / 2;
    // the tractor beam: an open cone from the belly down (length 1 m, scaled by the episode), additive green
    const bt = canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.25)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, h * i / 12, w, 4); } });
    const bm = new THREE.MeshBasicMaterial({ color: '#6dff9a', map: bt, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.2, R * 0.55, 1, 40, 1, true), bm); beam.geometry.translate(0, -0.5, 0); beam.position.y = -R * 0.33; beam.visible = false; beam.userData.noAO = true; m.add(beam);
    g.userData.beam = beam; g.userData.lights = lights; g.userData.R = R;
    g.spin = (t) => { lights.forEach((l, i) => { l.material.color.set((i + Math.floor(t * 12)) % 2 ? '#ffe14a' : '#ff4fd8'); }); bt.offset.y = -t * 1.5; bt.wrapT = THREE.RepeatWrapping; bt.needsUpdate = false; };
  });
}
export function shipWheel() {
  return wrap((m, g) => {
    const metal = std('#6a7682', { metalness: 0.8, roughness: 0.3 }), grip = std('#2a2f36', { roughness: 0.6 });
    cyl(0.09, 0.14, 1.0, metal, 0, 0.5, 0, m);
    const w = new THREE.Group(); w.position.set(0, 1.08, 0.05); w.rotation.x = -0.5; m.add(w);
    mesh(new THREE.TorusGeometry(0.28, 0.035, 12, 40), grip, 0, 0, 0, w);
    for (let i = 0; i < 3; i++) { const s = box(0.56, 0.035, 0.035, metal, 0, 0, 0, w); s.rotation.z = i * Math.PI / 3; }
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20), new THREE.MeshBasicMaterial({ color: '#5dffa0', toneMapped: false }), 0, 0, 0.02, w).rotation.x = Math.PI / 2;
    g.userData.wheel = w;
  });
}
export function screen(w = 0.6, h = 0.4, seed = 1) {
  const draw = (c, W, H, cracked) => { c.fillStyle = '#04261c'; c.fillRect(0, 0, W, H); c.strokeStyle = '#4dffa6'; c.lineWidth = 4;
    c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = H * 0.35 + Math.sin(x * 0.05 + seed) * H * 0.12 + Math.sin(x * 0.13 + seed * 3) * H * 0.05; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 ? '#ff4fd8' : '#ffe14a'; c.fillRect(20 + i * (W - 40) / 9, H * 0.92 - hash(i + seed) * H * 0.35, (W - 40) / 12, hash(i + seed) * H * 0.35); }
    c.fillStyle = '#9bffd0'; c.font = FONT(900, 30); for (let i = 0; i < 5; i++) c.fillText('△○⌂□✦'.slice(i, i + 1).repeat(3), 16 + i * 46, 36);
    if (cracked) { c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3; const cx = W * 0.5, cy = H * 0.5; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + hash(i) * 0.4; c.beginPath(); c.moveTo(cx, cy); let x = cx, y = cy; for (let k = 0; k < 4; k++) { x += Math.cos(a + (hash(i * 7 + k) - 0.5) * 0.6) * W * 0.12; y += Math.sin(a + (hash(i * 5 + k) - 0.5) * 0.6) * H * 0.18; c.lineTo(x, y); } c.stroke(); } c.beginPath(); c.arc(cx, cy, 18, 0, 6.283); c.stroke(); } };
  const a = canvasTex(512, 340, (c, W, H) => draw(c, W, H, false)), b = canvasTex(512, 340, (c, W, H) => draw(c, W, H, true));
  const mat = new THREE.MeshBasicMaterial({ map: a, toneMapped: false, color: '#c8c8c8' });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), mat);
  p.crack = (k) => { mat.map = k ? b : a; };
  return p;
}
export function bandAid() {
  return wrap((m) => {
    const tan = std('#e8b48a', { roughness: 0.6 });
    rbox(0.075, 0.004, 0.022, 0.008, tan, 0, 0, 0, m); box(0.026, 0.005, 0.016, std('#f6e2cc', { roughness: 0.7 }), 0, 0.0005, 0, m);
  });
}
export function antennae() {
  return wrap((m, g) => {
    const st = std('#3aa040', { roughness: 0.5 }), ball = new THREE.MeshStandardMaterial({ color: '#d6ff4a', emissive: '#b6ff2a', emissiveIntensity: 1.2, roughness: 0.3 });
    const arms = [];
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.09, 0, 0); a.rotation.z = -s * 0.35; m.add(a); cyl(0.008, 0.01, 0.22, st, 0, 0.11, 0, a, 8); mesh(new THREE.SphereGeometry(0.03, 12, 10), ball, 0, 0.23, 0, a); arms.push(a); }
    g.bob = (t, k = 1) => arms.forEach((a, i) => { a.rotation.z = -(i ? 1 : -1) * (0.35 + 0.15 * Math.sin(t * 9 + i) * k); });
  });
}
export function crater(r = 2.2) {
  return wrap((m) => {
    const rim = mesh(new THREE.TorusGeometry(r, r * 0.16, 10, 48), std('#a29e98', { roughness: 0.95 }), 0, 0, 0, m); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.55;
    const bowl = mesh(new THREE.CircleGeometry(r * 0.98, 40), std('#4c4945', { roughness: 1 }), 0, 0.012, 0, m); bowl.rotation.x = -Math.PI / 2; bowl.castShadow = false;
  });
}
export function rocket() {
  return wrap((m) => {
    const g = std('#5c7a2e', { roughness: 0.5 }), dk = std('#2a2f26', { roughness: 0.6 });
    cyl(0.035, 0.035, 0.32, g, 0, 0, 0, m).rotation.x = Math.PI / 2;
    const n = cyl(0.0, 0.06, 0.16, g, 0, 0, 0.24, m); n.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const f = box(0.004, 0.08, 0.06, dk, 0, 0, -0.16, m); f.rotation.z = i * Math.PI / 4; }
  });
}
export function iceShard(h = 2, seed = 1) {
  const geo = new THREE.ConeGeometry(0.35 * h, h, 5, 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (hash(i + seed * 13) - 0.5) * 0.35; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.translate(0, h / 2, 0); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#cfefff', roughness: 0.15, metalness: 0.05, emissive: '#3a8cc8', emissiveIntensity: 0.12, flatShading: true }));
  m.scale.setScalar(S); m.castShadow = true; m.receiveShadow = true; return m;
}
export { hash, v3 };
