// ep963: the plane. buildCabin() a lit airliner cabin (seats, bins, windows, row placards, carpet with path lights); apron() the
// golden-hour airport outside; airliner() a jet; suitcase(); cargoHold(). Code-built. +z is the nose, seats face +z, D is at +x.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng } from './core.js';
import { std, add, ell, rb, canvasTex, shadow } from './fowl963.js';

export const PITCH = 4.3, SEATY = 1.55, WALLX = 5.95;
function seatParts(w) {
  const G = { leather: [], trim: [], cloth: [], metal: [], screen: [], paper: [] };
  const put = (k, g, x, y, z, rx = 0) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), v3(1, 1, 1))); G[k].push(g); };
  // cushion (its top at SEATY), the backrest leaning back, side bolsters, headrest, antimacassar
  put('leather', rb(w - 0.1, 0.42, 2.1, 0.17, 4), 0, SEATY - 0.21, 0.1); put('leather', rb(w - 0.06, 0.34, 0.4, 0.15, 4), 0, SEATY - 0.24, 1.1);
  put('leather', rb(w - 0.12, 2.5, 0.42, 0.17, 4), 0, SEATY + 1.1, -1.2, -0.13); for (const s of [-1, 1]) put('leather', rb(0.24, 2.2, 0.46, 0.11, 4), s * (w / 2 - 0.17), SEATY + 1.12, -1.1, -0.13);
  put('leather', rb(w - 0.24, 0.95, 0.44, 0.19, 4), 0, SEATY + 2.62, -1.4, -0.13); put('cloth', rb(w - 0.5, 0.62, 0.05, 0.02, 2), 0, SEATY + 2.72, -1.18, -0.13);
  // the back shell, tray table, screen, pocket with a magazine
  put('trim', rb(w - 0.2, 2.9, 0.12, 0.05, 3), 0, SEATY + 1.2, -1.47, -0.13); put('metal', rb(w - 0.55, 0.85, 0.06, 0.03, 2), 0, SEATY + 0.95, -1.54, -0.13); put('metal', rb(w * 0.62, 0.72, 0.06, 0.03, 2), 0, SEATY + 2.2, -1.71, -0.13); put('screen', rb(w * 0.54, 0.6, 0.03, 0.01, 1), 0, SEATY + 2.2, -1.745, -0.13); put('cloth', rb(w - 0.5, 0.6, 0.09, 0.03, 2), 0, SEATY + 0.1, -1.5, -0.1); put('paper', rb(0.6, 0.45, 0.03, 0.01, 1), 0.1, SEATY + 0.42, -1.5, -0.1);
  for (const s of [-1, 1]) { put('metal', rb(0.1, SEATY - 0.4, 0.1, 0.03, 2), s * (w / 2 - 0.3), (SEATY - 0.4) / 2, 0.8); put('metal', rb(0.1, SEATY - 0.4, 0.1, 0.03, 2), s * (w / 2 - 0.3), (SEATY - 0.4) / 2, -0.9); put('metal', rb(0.09, 0.09, 1.9, 0.03, 2), s * (w / 2 - 0.3), 0.06, -0.05); }
  return Object.fromEntries(Object.entries(G).map(([k, a]) => [k, mergeGeometries(a)]));
}
export function makeMats(o = {}) {
  return { leather: std(o.leather || '#2d4a86', { roughness: 0.42 }), trim: std('#1b2846', { roughness: 0.55 }), cloth: std(o.cloth || '#f0dfbe', { roughness: 0.95 }), metal: std('#8d8f96', { roughness: 0.35, metalness: 0.55 }), screen: std('#0c1420', { roughness: 0.2, emissive: '#2c5f8a', emissiveIntensity: 0.5 }), paper: std('#e0563a', { roughness: 0.7 }), arm: std('#4a4f5c', { roughness: 0.5 }),
    wall: std('#c6ac86', { roughness: 0.75 }), panel: std('#f3e6cf', { roughness: 0.6, side: THREE.DoubleSide, emissive: '#f0c890', emissiveIntensity: 0.22 }), frame: std('#fff3dc', { roughness: 0.5 }), bin: std('#f1e3ca', { roughness: 0.45 }), seam: std('#b9a88c', { roughness: 0.8 }), shade: std('#f7ead2', { roughness: 0.7 }) };
}
const rr = (p, x, y, w, h, r) => { p.moveTo(x - w / 2 + r, y - h / 2); p.lineTo(x + w / 2 - r, y - h / 2); p.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r); p.lineTo(x + w / 2, y + h / 2 - r); p.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2); p.lineTo(x - w / 2 + r, y + h / 2); p.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r); p.lineTo(x - w / 2, y - h / 2 + r); p.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2); return p; };
// cols: [[letter, x, width]...]; row r sits at z = (zero - r) * PITCH. No mesh of the shell casts a shadow (the key lights shine in).
export function buildCabin({ cols, first, last, zero, mats: M = makeMats() }) {
  const g = new THREE.Group(), seats = {}, rz = (r) => (zero - r) * PITCH, z0 = rz(last) - 3.2, z1 = rz(first) + 3.6, L = z1 - z0, zc = (z0 + z1) / 2;
  const parts = new Map(), ag = rb(0.2, 0.16, 1.75, 0.07, 3), ap = rb(0.12, 0.85, 0.22, 0.04, 2); ag.translate(0, SEATY + 0.82, 0); ap.translate(0, SEATY + 0.42, -0.65);
  const ns = (m) => { m.castShadow = false; return m; };
  for (let r = first; r <= last; r++) for (const [c, x, w] of cols) {
    if (!parts.has(w)) parts.set(w, seatParts(w)); const s = new THREE.Group(); s.position.set(x, 0, rz(r)); g.add(s); seats[r + c] = s;
    for (const [k, geo] of Object.entries(parts.get(w))) add(s, geo, M[k]);
    for (const q of [-1, 1]) { add(s, ag, M.arm, q * (w / 2 - 0.02), 0, 0); add(s, ap, M.trim, q * (w / 2 - 0.02), 0, 0); }
  }
  const carpet = canvasTex(512, 512, (x) => { x.fillStyle = '#2b3350'; x.fillRect(0, 0, 512, 512); const R = rng(17); for (let i = 0; i < 9000; i++) { x.fillStyle = R() < 0.5 ? 'rgba(12,16,32,0.35)' : 'rgba(120,130,170,0.22)'; x.fillRect(R() * 512, R() * 512, 2, 2); } x.strokeStyle = 'rgba(214,160,92,0.5)'; x.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = 64 + i * 128, cy = 64 + j * 128; x.beginPath(); x.moveTo(cx, cy - 26); x.lineTo(cx + 26, cy); x.lineTo(cx, cy + 26); x.lineTo(cx - 26, cy); x.closePath(); x.stroke(); } }, { rep: [4, L / 3] });
  ns(add(g, new THREE.BoxGeometry(WALLX * 2, 0.2, L), std('#ffffff', { map: carpet, roughness: 0.95 }), 0, -0.1, zc));
  const ax = Math.min(...cols.map(([, x, w]) => Math.abs(x) - w / 2)) - 0.12, pl = std('#ffd98a', { emissive: '#ffb64a', emissiveIntensity: 1.1 });
  for (const s of [-1, 1]) ns(add(g, new THREE.BoxGeometry(0.09, 0.03, L), pl, s * ax, 0.015, zc));
  // walls with window holes
  const WP = 2.15, wy = 4.0, ww = 1.12, wh = 1.62, top = 5.5, sh = new THREE.Shape(), wz = []; sh.moveTo(z0, 0); sh.lineTo(z1, 0); sh.lineTo(z1, top); sh.lineTo(z0, top); sh.closePath();
  for (let z = z0 + WP * 0.6; z < z1 - 0.8; z += WP) { wz.push(z); sh.holes.push(rr(new THREE.Path(), z, wy, ww, wh, 0.48)); }
  const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: false, curveSegments: 8 }); wg.rotateY(-Math.PI / 2);   // shape x -> z, extrusion -> -x
  const fs = rr(new THREE.Shape(), 0, 0, ww + 0.36, wh + 0.36, 0.62); fs.holes.push(rr(new THREE.Path(), 0, 0, ww - 0.02, wh - 0.02, 0.47)); const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.06, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 8 });
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(wg, M.wall); w.position.x = s > 0 ? WALLX + 0.28 : -WALLX; w.receiveShadow = true; g.add(w);
    wz.forEach((z, i) => { const f = new THREE.Mesh(fg, M.frame); f.rotation.y = s * -Math.PI / 2; f.position.set(s * (WALLX - 0.02), wy, z); f.receiveShadow = true; g.add(f); if ((i * 7 + (s > 0 ? 0 : 3)) % 5 === 1) ns(add(g, rb(0.05, wh * 0.45, ww, 0.02), M.shade, s * (WALLX + 0.08), wy + wh * 0.3, z)); });
    ns(add(g, rb(0.16, 1.5, L, 0.06), M.panel, s * (WALLX - 0.04), 0.75, zc)); ns(add(g, rb(0.2, 0.1, L, 0.04), M.seam, s * (WALLX - 0.06), 1.55, zc));
    for (const z of wz) ns(add(g, new THREE.BoxGeometry(0.02, top - 1.6, 0.035), M.seam, s * (WALLX - 0.005), 1.6 + (top - 1.6) / 2, z + WP / 2));
    // the curved shoulder, the bins, the cove lights
    const prof = new THREE.Shape(); prof.moveTo(s * (WALLX + 0.1), 5.4); prof.quadraticCurveTo(s * (WALLX - 0.2), 6.0, s * (WALLX - 0.95), 6.35); prof.lineTo(s * (WALLX - 0.85), 6.6); prof.lineTo(s * (WALLX + 0.4), 6.2); prof.closePath(); const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: L, bevelEnabled: false, curveSegments: 8 }), M.panel); pm.position.z = z0; pm.receiveShadow = true; g.add(pm);
    const bs = new THREE.Shape(); bs.moveTo(s * 5.0, 6.2); bs.lineTo(s * 2.75, 6.2); bs.quadraticCurveTo(s * 2.1, 6.3, s * 2.2, 7.0); bs.quadraticCurveTo(s * 2.4, 7.9, s * 3.1, 8.1); bs.lineTo(s * 5.4, 8.1); bs.lineTo(s * 5.4, 6.4); bs.closePath();
    const bg = new THREE.ExtrudeGeometry(bs, { depth: PITCH - 0.15, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 28 });
    for (let z = z0; z < z1 - 0.5; z += PITCH) { const b = new THREE.Mesh(bg, M.bin); b.position.z = z + 0.05; g.add(b); ns(add(g, rb(0.08, 0.12, 0.5, 0.04), M.metal, s * 2.16, 6.75, z + PITCH / 2)); }
    const cove = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, L), new THREE.MeshBasicMaterial({ color: '#ffc27a' })); cove.position.set(s * 2.75, 8.16, zc); g.add(cove);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, L), new THREE.MeshBasicMaterial({ color: '#ffd9a4' })); c2.position.set(s * 5.15, 6.17, zc); g.add(c2);
  }
  const cs = new THREE.Shape(); cs.moveTo(-3.2, 8.2); cs.quadraticCurveTo(0, 9.7, 3.2, 8.2); cs.lineTo(3.2, 8.5); cs.quadraticCurveTo(0, 10, -3.2, 8.5); cs.closePath(); const cg = new THREE.Mesh(new THREE.ExtrudeGeometry(cs, { depth: L, bevelEnabled: false, curveSegments: 16 }), M.panel); cg.position.z = z0; g.add(cg);
  for (let z = z0 + 2; z < z1; z += PITCH) { const l = new THREE.Mesh(rb(1.5, 0.06, 0.5, 0.02), new THREE.MeshBasicMaterial({ color: '#ffe3b4' })); l.position.set(0, 8.86, z); g.add(l); }
  // service units: reading lights, the row placard
  const rl = new THREE.MeshBasicMaterial({ color: '#ffe6b8' });
  for (let r = first; r <= last; r++) for (const s of [-1, 1]) { const cc = cols.filter(([, x]) => Math.sign(x) === s).map(([c]) => c), z = rz(r) + 1.0; ns(add(g, rb(1.9, 0.1, 0.9, 0.04), M.frame, s * 3.75, 6.15, z)); for (const d of [-0.5, 0, 0.5]) ns(ell(g, rl, 0.11, 0.045, 0.11, s * 3.75 + d, 6.09, z, 0, 0, 0, 12));
    const t = canvasTex(256, 96, (x) => { x.fillStyle = '#1b2846'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#ffe3a8'; x.font = '900 60px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${r} ${cc.join(' ')}`, 128, 52); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.41), new THREE.MeshBasicMaterial({ map: t })); p.position.set(s * 2.05, 6.5, z); p.rotation.y = s * -Math.PI / 2; g.add(p);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.41), p.material); p2.position.set(s * 3.75, 6.35, z + 0.47); g.add(p2); }
  for (const [z, f] of [[z0, 1], [z1, -1]]) { ns(add(g, new THREE.BoxGeometry(WALLX * 2 + 0.4, 10, 0.3), M.wall, 0, 5, z - f * 0.15)); ns(add(g, rb(2.4, 5.4, 0.1, 0.04), M.panel, 0, 2.7, z + f * 0.05)); }
  return { g, seats, rz, z0, z1, mats: M, cols };
}

// ---------------------------------------------------------------- outside
export function airliner(o = {}) {
  const g = new THREE.Group(), w = std('#fff4e2', { roughness: 0.35, side: THREE.DoubleSide }), a = std(o.accent || '#e8742a', { roughness: 0.4, side: THREE.DoubleSide }), n = std('#2a3a66', { roughness: 0.4 }), dk = std('#20242e', { roughness: 0.3 });
  const prof = [[0, -24], [0.5, -23], [1.3, -19], [2.1, -14], [2.5, -9], [2.5, 12], [2.35, 14], [1.9, 16], [1.2, 17.4], [0.5, 18], [0, 18.15]], lg = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map((p) => new THREE.Vector2(...p))).getPoints(60).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 32); lg.rotateX(Math.PI / 2); { const P = lg.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z < -9) P.setY(i, P.getY(i) + (-9 - z) * 0.11); } lg.computeVertexNormals(); } add(g, lg, w);
  const V = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  for (const s of [-1, 1]) { const wg = new THREE.ExtrudeGeometry(V([[0, 5], [s * 18, -6], [s * 18, -8], [0, -4]]), { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1 }); wg.rotateX(Math.PI / 2); add(g, wg, w, s * 1.5, -0.8, 0, 0, 0, s * 0.07); add(g, rb(0.15, 2.0, 1.6, 0.06), a, s * 19.4, 1.4, -7);
    add(g, new THREE.CylinderGeometry(1.15, 0.85, 4, 24), n, s * 6.4, -1.9, 2.2, Math.PI / 2, 0, 0); add(g, new THREE.CylinderGeometry(1.0, 1.0, 0.1, 24), dk, s * 6.4, -1.9, 4.2, Math.PI / 2, 0, 0); add(g, rb(0.3, 1.2, 2.4, 0.1), w, s * 6.4, -0.9, 1.4); const tg = new THREE.ExtrudeGeometry(V([[0, 0], [s * 6.5, -4], [s * 6.5, -5.2], [0, -4]]), { depth: 0.2, bevelEnabled: false }); tg.rotateX(Math.PI / 2); add(g, tg, w, s * 0.5, 2.0, -18.5);
    for (let i = 0; i < 26; i++) ell(g, dk, 0.06, 0.24, 0.17, s * 2.44, 0.5, 11.5 - i * 0.85, 0, 0, 0, 8); }
  const vg = new THREE.ExtrudeGeometry(V([[-16, 1.2], [-22.5, 8.5], [-25, 8.5], [-23.5, 1.8]]), { depth: 0.3, bevelEnabled: false }); vg.rotateY(-Math.PI / 2); add(g, vg, a, 0.15, 0.6, 0);
  add(g, rb(2.2, 0.6, 0.8, 0.25), dk, 0, 1.35, 15.75, 0.75, 0, 0); for (const s of [-1, 1]) add(g, rb(0.04, 0.4, 20, 0.02), a, s * 2.5, -0.3, 1.5);
  const gear = new THREE.Group(); for (const [x, z] of [[-2, -1], [2, -1], [0, 13]]) { add(gear, new THREE.CylinderGeometry(0.15, 0.15, 2.6, 8), dk, x, -3, z); for (const d of [-0.35, 0.35]) add(gear, new THREE.CylinderGeometry(0.75, 0.75, 0.4, 20), dk, x + d, -4.0, z, 0, 0, Math.PI / 2); } g.add(gear); g.userData.gear = gear;
  return g;
}
export function apron() {
  const g = new THREE.Group(), gy = -9, ns = (m) => { m.castShadow = false; return m; }; const tar = canvasTex(1024, 1024, (x) => { x.fillStyle = '#9a8c7c'; x.fillRect(0, 0, 1024, 1024); const R = rng(8); for (let i = 0; i < 16000; i++) { x.fillStyle = R() < 0.5 ? 'rgba(60,50,45,0.18)' : 'rgba(255,230,190,0.12)'; x.fillRect(R() * 1024, R() * 1024, 2 + R() * 3, 2); } x.strokeStyle = 'rgba(70,60,52,0.5)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, 1024); x.moveTo(0, i * 256); x.lineTo(1024, i * 256); x.stroke(); } }, { rep: [30, 30] });
  ns(add(g, new THREE.PlaneGeometry(1600, 1600), std('#ffffff', { map: tar, roughness: 0.9 }), 0, gy, 0, -Math.PI / 2, 0, 0));
  const yl = std('#f2b92e', { roughness: 0.8 }); for (const s of [-1, 1]) { ns(add(g, new THREE.PlaneGeometry(0.8, 900), yl, s * 60, gy + 0.03, 0, -Math.PI / 2, 0, 0)); ns(add(g, new THREE.PlaneGeometry(900, 0.8), yl, 0, gy + 0.05, s * 70, -Math.PI / 2, 0, 0)); }
  for (const s of [-1, 1]) {
    ns(add(g, new THREE.PlaneGeometry(420, 1200), std('#7da046', { roughness: 0.95 }), s * 330, gy + 0.05, 0, -Math.PI / 2, 0, 0));
    for (const [x, z, ry, ac] of [[44, 2, 1.9, '#e8742a'], [52, -44, 1.5, '#1f9a8a'], [48, 46, 2.2, '#c8352c']]) { const p = airliner({ accent: ac }); p.position.set(s * x, gy + 4.75, z); p.rotation.y = s * ry; p.traverse((m) => { m.castShadow = false; }); g.add(p); }
    const R = rng(s > 0 ? 4 : 11); for (let i = 0; i < 14; i++) { const h = ns(add(g, new THREE.SphereGeometry(1, 20, 10), std(['#6a8a4a', '#7f9a52', '#5f7d55'][i % 3], { roughness: 1 }), s * (420 + R() * 120), gy - 8, -420 + i * 64)); h.scale.set(60 + R() * 40, 34 + R() * 40, 60); }
    for (let i = 0; i < 46; i++) { const t = new THREE.Group(); t.position.set(s * (150 + R() * 60), gy - 3, -240 + R() * 480); add(t, new THREE.CylinderGeometry(0.6, 0.8, 5, 8), std('#6b4a2e'), 0, 2.5, 0); ell(t, std(['#5f8f3a', '#76a544', '#4c7f3a'][i % 3], { roughness: 0.95 }), 4 + R() * 2, 5 + R() * 2, 4 + R() * 2, 0, 8, 0, 0, 0, 0, 12); shadow(t, false); g.add(t); }
    const tw = new THREE.Group(); tw.position.set(s * 104, gy, s * -26 - 8); add(tw, new THREE.CylinderGeometry(3, 3.8, 30, 20), std('#f0e2c8'), 0, 15, 0); add(tw, new THREE.CylinderGeometry(6.2, 4.4, 5, 20), std('#3f6d8c', { roughness: 0.2, emissive: '#ffb060', emissiveIntensity: 0.25 }), 0, 32, 0); add(tw, new THREE.CylinderGeometry(6.6, 6.6, 1, 20), std('#c8502e'), 0, 35, 0); g.add(shadow(tw, false));
    ns(add(g, rb(16, 12, 130, 1), std('#e8d6b8'), s * 118, gy + 6, 60)); ns(add(g, rb(16.4, 4, 126, 0.4), std('#4f86a0', { roughness: 0.15, emissive: '#ff9c4a', emissiveIntensity: 0.2 }), s * 118, gy + 7, 60));
    for (let i = 0; i < 4; i++) ns(add(g, rb(3, 2.2, 4, 0.2), std(['#d8542e', '#e8b02a', '#2f7f8a', '#b83a4a'][i]), s * 24, gy + 2, -8 - i * 5));
  }
  g.traverse((m) => { if (m.isMesh && !m.material.emissiveMap && m.material.emissive.getHex() === 0) { m.material.emissive = m.material.color.clone(); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0.32; } });
  return { g, gy };
}
export function suitcase(color, o = {}) {
  const g = new THREE.Group(), m = std(color, { roughness: 0.45 }), d = std('#2a2622', { roughness: 0.6 }), w = o.w ?? 1.5, h = o.h ?? 2.1, dp = o.d ?? 0.75;
  add(g, rb(w, h, dp, 0.16, 4), m, 0, h / 2 + 0.12, 0); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) add(g, rb(0.08, h - 0.4, 0.06, 0.02), m, i * w * 0.18, h / 2 + 0.12, s * (dp / 2 + 0.02)); add(g, rb(w + 0.02, h + 0.02, 0.05, 0.02), d, 0, h / 2 + 0.12, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), d, x * (w / 2 - 0.2), 0.11, z * (dp / 2 - 0.15), 0, 0, Math.PI / 2); add(g, rb(0.6, 0.1, 0.12, 0.04), d, 0, h + 0.28, 0); for (const x of [-1, 1]) add(g, rb(0.08, 0.16, 0.1, 0.02), d, x * 0.25, h + 0.2, 0); add(g, rb(0.34, 0.5, 0.02, 0.01), std('#fff4dc'), w * 0.2, h - 0.15, dp / 2 + 0.07, 0, 0, 0.2); return g;
}
export function cargoHold() {
  const g = new THREE.Group(), met = std('#8d8880', { roughness: 0.45, metalness: 0.35 }), dk = std('#5c5750', { roughness: 0.6, metalness: 0.3 });
  add(g, new THREE.BoxGeometry(14, 0.3, 18), dk, 0, -0.15, 0); for (let i = -4; i <= 4; i++) for (let j = 0; j < 12; j++) add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10), met, i * 1.4, 0.02, -8 + j * 1.45).castShadow = false;
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 18, 40, 1, true), std('#a39a8c', { roughness: 0.5, metalness: 0.25, side: THREE.BackSide })); sh.rotation.x = Math.PI / 2; sh.position.y = 2.2; sh.receiveShadow = true; g.add(sh); for (let i = 0; i < 9; i++) add(g, new THREE.TorusGeometry(6.9, 0.16, 8, 48), dk, 0, 2.2, -8 + i * 2).castShadow = false; add(g, new THREE.BoxGeometry(16, 12, 0.3), std('#98907f', { roughness: 0.6 }), 0, 4, -8.6).castShadow = false;
  const R = rng(23), cols = ['#c8352c', '#e0a02a', '#2f8a86', '#3f62b0', '#7a4a9a', '#d8703a', '#4f8a3a', '#b84a72'];
  let k = 0; for (let j = 0; j < 3; j++) for (let i = -3; i <= 3; i++) { const s = suitcase(cols[k++ % 8], { w: 1.45 + R() * 0.25, h: 1.9 + R() * 0.4, d: 0.9 }); s.position.set(i * 1.78, j * 2.62, -6.3 + (R() - 0.5) * 0.3); s.rotation.y = (R() - 0.5) * 0.1; g.add(s); }
  for (const [x, y, z, ry, c, lay] of [[-2.9, 0, -2.6, 0.3, 1, 0], [2.95, 0, -2.4, -0.4, 3, 0], [-3.5, 0, 0.2, 0.9, 5, 0], [3.5, 0, 0.5, -0.7, 0, 0], [-2.9, 2.6, -2.6, 0.1, 6, 0], [2.95, 2.6, -2.4, -0.2, 7, 0], [-2.5, 0, 2.9, 0.5, 2, 1], [2.5, 0, 3.0, -0.4, 4, 1]]) { const s = suitcase(cols[c], lay ? { h: 1.6 } : {}); s.position.set(x, y, z); s.rotation.order = 'YXZ'; s.rotation.y = ry; if (lay) { s.rotation.x = -Math.PI / 2; s.position.y = 0.46; } g.add(s); }
  add(g, rb(2.2, 1.3, 1.8, 0.04), std('#c89a5e', { roughness: 0.95 }), 0, 0.65, -2.9); add(g, rb(0.3, 1.32, 1.82, 0.02), std('#e8d2a0'), 0, 0.655, -2.9).castShadow = false;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffe0a0' })); lamp.position.set(1.4, 7.6, -0.4); g.add(lamp);
  return g;
}
