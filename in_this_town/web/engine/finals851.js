// Episode 851 (INV-051 "Silent High School Finals"): the sets and the props, all built in code.
//   examRoom()  the exam hall: rows of combo desks (chair + writing top in one frame), the chalkboard (FINAL EXAM / SILENCE)
//               with a crack overlay, the wall clock, windows, the teacher's desk, a tiled ceiling and the hanging fluorescent
//               light rig (two chains, three tubes) that drops onto the teacher.
//   garage()    the garage workshop: a workbench with a vise, a pegboard of tools, a sectional garage door with its torsion coil
//               on a shaft above it (the door drops when the coil is yanked off).
//   props: mechPencil (cheap / modded), helix coil, tiny spring, drill, titanium rod, bubble sheet, ceiling hole, bandage.
import * as THREE from 'three';
import { v3, clamp, smooth, lerp } from './core.js';

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export function box(w, h, d, m, x, y, z, parent, o = {}) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = o.cast ?? true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
export function cyl(r0, r1, h, m, x, y, z, parent, seg = 12) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; if (parent) parent.add(c); return c; }
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the combo desk: seat at z=0 (faces -z), writing top in front
export const DESK = { seatY: 1.25, topY: 2.95, topZ: -1.75, topW: 2.9, topD: 2.0 };
export function deskUnit(seed = 0) {
  const g = new THREE.Group(), frame = std('#3b4552', { metalness: 0.55, roughness: 0.35 }), wood = std('#c98e52', { roughness: 0.5 }), seat = std(['#e2483d', '#2f7fd8', '#f2b632', '#36a565'][seed % 4], { roughness: 0.45 });
  box(2.5, 0.2, 2.2, seat, 0, DESK.seatY, 0.15, g); box(2.5, 1.9, 0.18, seat, 0, DESK.seatY + 1.2, 1.25, g);
  box(DESK.topW, 0.16, DESK.topD, wood, 0.1, DESK.topY, DESK.topZ, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.07, 0.07, DESK.seatY, frame, sx * 1.05, DESK.seatY / 2, 0.15 + sz * 0.9, g, 6);
  cyl(0.07, 0.07, DESK.topY - DESK.seatY, frame, 1.25, (DESK.topY + DESK.seatY) / 2, -0.9, g, 6);     // the arm post (right)
  cyl(0.06, 0.06, 2.0, frame, 1.25, DESK.seatY + 1.0, 1.25, g, 6).position.x = 1.15;
  box(0.1, 0.1, 2.0, frame, 1.25, DESK.topY - 0.1, -1.4, g);
  box(2.2, 0.08, 0.08, frame, 0, 0.25, 0.15, g); box(2.2, 0.08, 0.08, frame, 0, 0.25, -0.9, g);
  box(1.8, 0.35, 1.4, std('#2d3440'), 0, 0.55, 0.15, g).visible = true;   // the book rack under the seat
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- the bubble sheet (a canvas: FINAL EXAM, 12 rows of A B C D)
export function bubbleSheet(fillUpTo = 6, seed = 1) {
  const tex = canvasTex(512, 660, (x, w, h) => {
    x.fillStyle = '#fbfbf4'; x.fillRect(0, 0, w, h); x.fillStyle = '#e7593d'; x.fillRect(0, 0, w, 74);
    x.fillStyle = '#fff'; x.font = '900 46px Arial'; x.fillText('FINAL EXAM', 24, 54); x.font = '700 22px Arial'; x.fillText('NO. 2 PENCIL ONLY', 300, 48);
    x.fillStyle = '#222'; x.font = '700 22px Arial';
    for (let r = 0; r < 12; r++) { const y = 120 + r * 44; x.fillStyle = '#333'; x.fillText(String(r + 1).padStart(2, ' '), 26, y + 8);
      for (let c = 0; c < 4; c++) { const cx = 110 + c * 92; x.strokeStyle = '#e7593d'; x.lineWidth = 3; x.beginPath(); x.arc(cx, y, 15, 0, 6.3); x.stroke();
        x.fillStyle = '#e7593d'; x.font = '700 15px Arial'; x.fillText('ABCD'[c], cx - 5, y + 5);
        if (r < fillUpTo && c === Math.floor(R(r * 7 + seed) * 4)) { x.fillStyle = '#2a2a2a'; x.beginPath(); x.arc(cx, y, 13, 0, 6.3); x.fill(); } } }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  // bubble C of row 7 (the snap) in the sheet's local plane (x right, y up the page)
  m.userData.bubbleC = v3(-0.775 + (110 + 2 * 92) / 512 * 1.55, 1.0 - (120 + 6 * 44) / 660 * 2.0, 0);
  return m;
}

// ---------------------------------------------------------------- the chalkboard texture and its crack overlay
function boardTex() {
  return canvasTex(1600, 520, (x, w, h) => {
    x.fillStyle = '#23523e'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.02 + R(i) * 0.03})`; x.fillRect(R(i + 1) * w, R(i + 2) * h, 120 + R(i + 3) * 300, 20 + R(i + 4) * 40); }
    x.fillStyle = '#f6f3e4'; x.font = '900 150px Arial'; x.fillText('FINAL EXAM', 90, 190);
    x.fillStyle = '#ff8a7a'; x.font = '900 120px Arial'; x.fillText('SILENCE!', 160, 360);
    x.fillStyle = '#ffe58f'; x.font = '700 58px Arial'; x.fillText('NO TALKING  -  NO PHONES', 110, 460);
    x.strokeStyle = '#f6f3e4'; x.lineWidth = 8; x.beginPath(); x.arc(1330, 230, 140, 0, 6.3); x.stroke();
    x.beginPath(); x.moveTo(1330, 230); x.lineTo(1330, 130); x.moveTo(1330, 230); x.lineTo(1410, 260); x.stroke();
    x.font = '700 50px Arial'; x.fillStyle = '#f6f3e4'; x.fillText('60 MIN', 1250, 440);
  });
}
function crackTex() {
  return canvasTex(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(12,20,16,0.95)'; x.lineCap = 'round';
    for (let i = 0; i < 14; i++) { let px = w / 2, py = h / 2, a = (i / 14) * 6.283 + R(i) * 0.4; x.lineWidth = 9; x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < 7; s++) { a += (R(i * 9 + s) - 0.5) * 0.9; const L = 18 + R(i * 5 + s) * 30; px += Math.cos(a) * L; py += Math.sin(a) * L; x.lineTo(px, py); x.lineWidth = Math.max(2, 9 - s * 1.2); } x.stroke(); }
    x.fillStyle = 'rgba(10,16,12,0.9)'; x.beginPath(); x.ellipse(w / 2, h / 2, 60, 110, 0, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(230,230,220,0.5)'; x.lineWidth = 3; x.beginPath(); x.ellipse(w / 2, h / 2, 66, 116, 0, 0, 6.3); x.stroke();
  });
}

// ---------------------------------------------------------------- the hanging fluorescent rig: local origin = its centre, tubes along x
export function lightRig(L = 11, Wd = 2.6) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const metal = std('#d9dde2', { metalness: 0.6, roughness: 0.3 }), dark = std('#4a5058', { metalness: 0.5, roughness: 0.4 });
  box(L, 0.35, Wd, metal, 0, 0.3, 0, body); box(L + 0.2, 0.12, 0.14, dark, 0, 0.1, Wd / 2, body); box(L + 0.2, 0.12, 0.14, dark, 0, 0.1, -Wd / 2, body);
  const tubeM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 2.4, roughness: 0.2 });
  body.tubes = [-0.75, 0, 0.75].map((z) => { const t = cyl(0.17, 0.17, L - 0.6, tubeM, 0, -0.02, z, body, 14); t.rotation.z = Math.PI / 2; t.castShadow = false; return t; });
  body.tubeM = tubeM;
  // the chains (from the rig's top up to the ceiling anchors at x = ±L*0.35): drawn as stacked links, `chainK` hides them
  const link = new THREE.TorusGeometry(0.12, 0.035, 6, 10), lm = std('#9aa1a9', { metalness: 0.8, roughness: 0.3 });
  g.chains = [-1, 1].map((s) => { const c = new THREE.Group(); c.position.set(s * L * 0.35, 0.45, 0); g.add(c);
    for (let i = 0; i < 20; i++) { const l = new THREE.Mesh(link, lm); l.position.y = 0.1 + i * 0.19; l.rotation.y = (i % 2) * Math.PI / 2; c.add(l); } return c; });
  g.anchors = [-1, 1].map((s) => { const a = box(0.9, 0.18, 0.9, dark, s * L * 0.35, 0, 0, null); g.add(a); return a; });
  g.body = body; g.L = L; g.W = Wd;
  // chain length (to y = +len above the origin)
  g.chainLen = (len) => { g.chains.forEach((c) => c.children.forEach((l, i) => { l.visible = 0.1 + i * 0.19 < len; })); g.anchors.forEach((a) => { a.position.y = len + 0.5; }); };
  g.traverse((o) => { if (o.isMesh && o !== body.tubes[0]) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- the exam room (front wall at z = -26, the board centre x = 0)
export const ROOM = { W: 46, D: 50, H: 16, front: -26, back: 24, COL: [-12, -6, 0, 6, 12], ROW: [-9, -2, 5, 12] };
export function examRoom() {
  const g = new THREE.Group(), { W, D, H, front, back } = ROOM;
  const wallM = std('#f4ead2', { roughness: 0.85 }), dado = std('#4a9bd1', { roughness: 0.6 }), trim = std('#2f3a48');
  // floor: big checker vinyl tiles
  const ft = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#e9e3d4' : '#c9d3dc'; x.fillRect(i * 64, j * 64, 64, 64); } x.strokeStyle = 'rgba(0,0,0,0.08)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 6, D / 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.32 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, (front + back) / 2); fl.receiveShadow = true; g.add(fl);
  // ceiling tiles (a grid texture) + light panels
  const ct = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b9b8b0'; x.lineWidth = 6; x.strokeRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(120,120,110,0.25)'; x.fillRect(R(i) * w, R(i + 7) * h, 3, 3); } });
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(W / 4, D / 4);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 })); ce.rotation.x = Math.PI / 2; ce.position.set(0, H, (front + back) / 2); g.add(ce); g.ceiling = ce;
  const panel = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff7e6', emissiveIntensity: 1.3 });
  for (const x of [-12, 12]) for (const z of [-14, 0, 14]) box(4, 0.12, 8, panel, x, H - 0.07, z, g, { cast: false });
  for (const z of [0, 14]) box(4, 0.12, 8, panel, 0, H - 0.07, z, g, { cast: false });
  // walls (front with the board, back, left solid, right with windows)
  const wall = (w, h, x, y, z, ry, m = wallM) => { const b = box(w, h, 0.5, m, x, y, z, g, { cast: false }); b.rotation.y = ry; return b; };
  wall(W, H, 0, H / 2, front - 0.25, 0); wall(W, H, 0, H / 2, back + 0.25, 0); wall(D, H, -W / 2 - 0.25, H / 2, (front + back) / 2, Math.PI / 2);
  for (const [x, z, ry, len] of [[0, front + 0.05, 0, W], [0, back - 0.05, 0, W], [-W / 2 + 0.05, (front + back) / 2, Math.PI / 2, D]]) { const d = box(len, 3.2, 0.12, dado, x, 1.6, z, g, { cast: false }); d.rotation.y = ry; }
  // the window wall (+x): a sill, three big windows of bright sky, mullions
  const sky = canvasTex(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5fb2ff'); gr.addColorStop(0.75, '#cfeaff'); gr.addColorStop(1, '#8fd16a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(40 + i * 50, 50 + R(i) * 50, 30, 12, 0, 0, 6.3); x.fill(); } x.fillStyle = '#4f9a48'; x.fillRect(0, h * 0.82, w, h); });
  const skyM = new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.25, 1.25, 1.25) });
  const xw = W / 2;
  box(0.5, 4.5, D, wallM, xw + 0.25, 2.25, (front + back) / 2, g, { cast: false }); box(0.5, 3.5, D, wallM, xw + 0.25, H - 1.75, (front + back) / 2, g, { cast: false });
  box(0.4, 3.2, D, dado, xw - 0.06, 1.6, (front + back) / 2, g, { cast: false });
  for (const z of [-16, 0, 16]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), skyM); p.position.set(xw + 0.6, 8.5, z); p.rotation.y = -Math.PI / 2; g.add(p);
    box(0.3, 8, 0.3, trim, xw, 8.5, z, g); box(0.3, 0.3, 12, trim, xw, 8.5, z, g); }
  for (const z of [-23, -8, 8, 23]) box(0.8, 8, 4 - (Math.abs(z) > 20 ? 1 : 0), wallM, xw + 0.2, 8.5, z, g, { cast: false });
  box(0.9, 0.3, D, std('#d8cdb3'), xw - 0.2, 4.55, (front + back) / 2, g);
  // the chalkboard and its crack
  box(30, 10, 0.3, std('#b78a55'), 0, 8.6, front + 0.1, g, { cast: false });
  const brd = new THREE.Mesh(new THREE.PlaneGeometry(29, 9.4), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.85 })); brd.position.set(0, 8.6, front + 0.28); g.add(brd); g.board = brd;
  box(29, 0.25, 0.7, std('#b78a55'), 0, 3.75, front + 0.55, g);
  for (let i = 0; i < 5; i++) box(0.5, 0.12, 0.12, std(['#ffffff', '#ffe58f', '#ff9fb0'][i % 3]), -6 + i * 1.2, 3.94, front + 0.5, g);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  crack.position.set(0, 7.8, front + 0.32); crack.visible = false; g.add(crack); g.crack = crack;
  // the wall clock over the board's right edge
  const cl = new THREE.Group(); cl.position.set(17.5, 12.2, front + 0.4); g.add(cl);
  const face = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 124, 0, 6.3); x.fill(); x.lineWidth = 14; x.strokeStyle = '#1d1d1f'; x.stroke(); x.fillStyle = '#1d1d1f'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.fillRect(128 + Math.sin(a) * 96 - 4, 128 - Math.cos(a) * 96 - 10, 8, 20); } });
  const cf = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })); cl.add(cf);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.13, 8, 40), std('#1d1d1f')); cl.add(ring);
  const hand = (len, wd, col) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.05), std(col)); m.position.set(0, len / 2 - 0.1, 0.05); p.add(m); cl.add(p); return p; };
  g.clockH = hand(0.8, 0.12, '#1d1d1f'); g.clockM = hand(1.2, 0.08, '#1d1d1f'); g.clockS = hand(1.3, 0.035, '#e23b2e');
  // the teacher's desk (front right) with an apple and a stack of papers
  const td = new THREE.Group(); td.position.set(12, 0, -18.5); g.add(td);
  box(7, 0.3, 3.2, std('#8a5a33', { roughness: 0.5 }), 0, 3.3, 0, td); box(6.8, 3.15, 3, std('#6e4527', { roughness: 0.6 }), 0, 1.6, 0, td);
  const ap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), std('#d8302a', { roughness: 0.35 })); ap.position.set(2.2, 3.75, 0.4); ap.castShadow = true; td.add(ap);
  for (let i = 0; i < 6; i++) box(1.6, 0.06, 2.1, std('#fbfbf4'), -1.5 + R(i) * 0.1, 3.5 + i * 0.065, R(i + 3) * 0.1, td).rotation.y = (R(i + 5) - 0.5) * 0.15;
  // posters on the left wall, a flag, a globe on a shelf at the back
  for (const [z, c, t] of [[-14, '#ffd23f', 'MATH'], [2, '#ff6ad5', 'READ!'], [16, '#5dff6a', 'BE KIND']]) {
    const tx = canvasTex(256, 340, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1f'; x.font = '900 60px Arial'; x.textAlign = 'center'; x.fillText(t, 128, 190); x.strokeStyle = '#1b1b1f'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.2), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); p.position.set(-W / 2 + 0.05, 8, z); p.rotation.y = Math.PI / 2; g.add(p); }
  // the hole the dart punches (hidden until then)
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  hole.rotation.x = Math.PI / 2; hole.visible = false; g.add(hole); g.hole = hole;
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}

// ---------------------------------------------------------------- the garage (centre G, the door on the -z wall, the bench in front of it)
export function garage(G) {
  const g = new THREE.Group(); g.position.copy(G);
  const conc = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#9a9a96'; x.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(${R(i) > 0.5 ? 255 : 0},${R(i) > 0.5 ? 255 : 0},${R(i) > 0.5 ? 255 : 0},0.06)`; x.fillRect(R(i + 1) * w, R(i + 2) * h, 3, 3); } x.fillStyle = 'rgba(40,40,40,0.15)'; x.beginPath(); x.ellipse(160, 130, 60, 30, 0.4, 0, 6.3); x.fill(); });
  conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(4, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: conc, roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const wm = std('#8fa9b8', { roughness: 0.85 }), wood = std('#b07a45', { roughness: 0.6 });
  // walls: the door wall (-z) with an 18-wide opening, the back (+z, behind the camera: low), the sides
  box(9, 14, 0.5, wm, -13.5, 7, -14, g, { cast: false }); box(9, 14, 0.5, wm, 13.5, 7, -14, g, { cast: false }); box(18, 4.5, 0.5, wm, 0, 11.75, -14, g, { cast: false });
  box(0.5, 14, 36, wm, -18, 7, 4, g, { cast: false }); box(0.5, 14, 36, wm, 18, 7, 4, g, { cast: false }); box(36, 0.4, 36, std('#c7c2b6'), 0, 14, 4, g, { cast: false });
  // outside the door: a bright driveway and the street
  const out = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6cc0ff'); gr.addColorStop(0.55, '#d6f0ff'); gr.addColorStop(0.56, '#6cbf55'); gr.addColorStop(1, '#3e8a3a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#c94c3a'; x.fillRect(150, 40, 70, 34); x.fillStyle = '#6b3a2a'; x.beginPath(); x.moveTo(145, 40); x.lineTo(185, 18); x.lineTo(225, 40); x.fill(); }), color: new THREE.Color(1.2, 1.2, 1.2) }));
  out.position.set(0, 7, -24); g.add(out);
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), std('#b9b6ae')); drive.rotation.x = -Math.PI / 2; drive.position.set(0, 0.01, -20); g.add(drive);
  // the sectional door: 5 panels; doorK 0 = rolled up under the ceiling, 1 = shut
  const door = new THREE.Group(); g.add(door); g.door = door;
  const pm = std('#eef0f2', { roughness: 0.5 }), groove = std('#c9ccd0');
  const panels = []; for (let i = 0; i < 5; i++) { const p = new THREE.Group(); box(17.8, 1.86, 0.2, pm, 0, 0, 0, p); box(17.4, 0.08, 0.06, groove, 0, 0.5, 0.12, p); box(17.4, 0.08, 0.06, groove, 0, -0.5, 0.12, p); door.add(p); panels.push(p); }
  g.doorK = (k) => { const off = (1 - k) * 12.4; panels.forEach((p, i) => { const y = 0.95 + i * 1.9 + off;
    if (y <= 12.4) { p.position.set(0, y, -13.6); p.rotation.x = 0; } else { p.position.set(0, 12.8, -13.6 + (y - 12.4)); p.rotation.x = -Math.PI / 2; } }); };
  // the torsion shaft and its coil over the door
  const shaft = cyl(0.12, 0.12, 17, std('#555b63', { metalness: 0.7, roughness: 0.3 }), 0, 10.6, -13.2, g, 10); shaft.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const dr = cyl(0.55, 0.55, 0.3, std('#3a3f46', { metalness: 0.6 }), s * 8.2, 10.6, -13.2, g, 16); dr.rotation.z = Math.PI / 2; }
  const cm = coil(4.2, 0.5, 26, 0.09, '#2e3338'); cm.rotation.z = -Math.PI / 2; cm.position.set(-2.1, 10.6, -13.2); g.add(cm); g.coil = cm; g.coilHome = cm.position.clone(); g.coilRot = cm.rotation.clone();
  // the workbench (x -6..6, z -6.5..-4) with a vise; pegboard on the left wall; shelves; a hanging work light
  const bench = new THREE.Group(); bench.position.set(0, 0, -5); g.add(bench); g.bench = bench;
  box(12, 0.4, 3.4, wood, 0, 3.4, 0, bench); for (const x of [-5.6, 5.6]) for (const z of [-1.4, 1.4]) box(0.35, 3.2, 0.35, std('#5a3d22'), x, 1.6, z, bench);
  box(11.4, 0.25, 3, std('#8a6038'), 0, 0.9, 0, bench);
  const vise = new THREE.Group(); vise.position.set(-2.2, 3.6, 1.0); bench.add(vise); g.vise = vise;
  const vm = std('#2e6cc2', { metalness: 0.5, roughness: 0.35 }); box(1.1, 0.5, 0.9, vm, 0, 0.25, 0, vise); box(0.25, 0.7, 0.9, vm, -0.35, 0.75, 0, vise); box(0.25, 0.7, 0.9, vm, 0.35, 0.75, 0, vise);
  const scr = cyl(0.06, 0.06, 1.4, std('#bbb', { metalness: 0.9 }), 0.9, 0.6, 0, vise, 8); scr.rotation.z = Math.PI / 2;
  g.viseJaw = v3(0, 1.05, 0);    // where the clamped pencil sits (vise local)
  // pegboard + tools on the left wall
  const peg = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c99a62'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a5530'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 2.5, 0, 6.3); x.fill(); } });
  const pb = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: peg, roughness: 0.8 })); pb.position.set(-17.7, 7, -3); pb.rotation.y = Math.PI / 2; g.add(pb);
  const toolM = [std('#d8302a'), std('#f2b632'), std('#2a6fd8'), std('#777', { metalness: 0.8 })];
  for (let i = 0; i < 9; i++) { const t = box(0.2, 1.2 + R(i) * 1.4, 0.35 + R(i + 1) * 0.5, toolM[i % 4], -17.5, 7 + (R(i + 2) - 0.5) * 3, -9 + i * 1.5, g); t.rotation.x = (R(i + 3) - 0.5) * 0.6; }
  // shelves on the right wall with paint cans and boxes
  for (const y of [3, 6.5, 10]) { box(1.6, 0.2, 10, std('#7b8794'), 17, y, 2, g); for (let i = 0; i < 4; i++) { const c = cyl(0.5, 0.5, 1.1, std(['#d8302a', '#36a565', '#2f7fd8', '#f2b632'][(i + y) % 4 | 0], { roughness: 0.4 }), 16.9, y + 0.65, -1.5 + i * 2.2, g, 14); c.castShadow = true; } }
  // a hanging work lamp over the bench
  cyl(0.03, 0.03, 3.6, std('#222'), 2.5, 12.2, -5, g, 6); const sh = cyl(0.25, 0.9, 0.8, std('#2d6a3a', { metalness: 0.3, side: THREE.DoubleSide }), 2.5, 10.2, -5, g, 16);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c8').multiplyScalar(3) })); bulb.position.set(2.5, 9.8, -5); g.add(bulb); void sh;
  // the toy car and a bike against the wall (life)
  const bike = new THREE.Group(); bike.position.set(13, 0, -10); bike.rotation.y = 0.3; g.add(bike); for (const x of [-1.3, 1.3]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 24), std('#1d1d1f')); w.position.set(x, 0.95, 0); bike.add(w); } box(2.6, 0.12, 0.12, std('#e2483d'), 0, 1.6, 0, bike).rotation.z = 0.2;
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}

// ---------------------------------------------------------------- a helix coil (axis +y), length L, radius r, n turns, wire radius w
export function coil(L = 2, r = 0.4, n = 12, w = 0.06, col = '#c9ced4') {
  class H extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { const a = u * n * Math.PI * 2; return o.set(Math.cos(a) * r, u * L, Math.sin(a) * r); } }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new H(), n * 24, w, 6, false), std(col, { metalness: 0.85, roughness: 0.28 })); m.castShadow = true; return m;
}

// ---------------------------------------------------------------- the mechanical pencil (axis: +z = the tip), cheap or modded
export function mechPencil({ mod = false } = {}) {
  const g = new THREE.Group(), L = mod ? 2.1 : 1.45, r = mod ? 0.17 : 0.075;
  const bar = mod ? new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.1, depthWrite: false })
    : std('#f5c227', { roughness: 0.35 });
  const b = cyl(r, r, L * 0.62, bar, 0, 0, 0.02, g, 16); b.rotation.x = Math.PI / 2;
  const grip = cyl(r * 1.12, r * 1.12, L * 0.2, std(mod ? '#1d1d1f' : '#2c2c30', { roughness: 0.9 }), 0, 0, L * 0.4, g, 16); grip.rotation.x = Math.PI / 2;
  const tip = cyl(r * 0.25, r * 1.05, L * 0.1, std('#c9ced4', { metalness: 0.9, roughness: 0.25 }), 0, 0, L * 0.55, g, 16); tip.rotation.x = Math.PI / 2;
  const er = cyl(r * 0.95, r * 0.95, L * 0.06, std('#c9ced4', { metalness: 0.9, roughness: 0.25 }), 0, 0, -L * 0.32, g, 16); er.rotation.x = Math.PI / 2;
  const eraser = cyl(r * 0.8, r * 0.8, L * 0.1, std('#ff8fa8', { roughness: 0.8 }), 0, 0, -L * 0.4, g, 16); eraser.rotation.x = Math.PI / 2;
  const clip = box(r * 0.35, r * 0.25, L * 0.35, std('#c9ced4', { metalness: 0.9, roughness: 0.25 }), 0, r * 1.05, -L * 0.1, g);
  // the lead (or the titanium rod): local, sticks out of the tip
  const lead = cyl(mod ? 0.055 : 0.018, mod ? 0.055 : 0.018, mod ? 0.55 : 0.12, std(mod ? '#e8edf2' : '#333338', { metalness: mod ? 1 : 0.3, roughness: mod ? 0.15 : 0.5 }), 0, 0, L * 0.6 + (mod ? 0.27 : 0.06), g, 8);
  lead.rotation.x = Math.PI / 2; g.lead = lead; g.leadZ = lead.position.z; g.tipZ = L * 0.6; g.eraser = eraser; g.eraserZ = eraser.position.z; g.L = L; g.r = r;
  if (mod) { const c = coil(L * 0.5, r * 0.72, 16, 0.025, '#4a4f56'); c.rotation.x = Math.PI / 2; c.position.z = -L * 0.27; g.add(c); g.coil = c;
    const band = cyl(r * 1.15, r * 1.15, 0.08, std('#ff3d3d', { emissive: '#ff2a2a', emissiveIntensity: 0.6 }), 0, 0, L * 0.18, g, 16); band.rotation.x = Math.PI / 2;
    // "No. 2" in red on the barrel's grip side
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- small props
export function drill() {
  const g = new THREE.Group(), body = std('#f2a62a', { roughness: 0.45 }), dark = std('#1d1d1f', { roughness: 0.7 });
  box(0.42, 0.5, 1.2, body, 0, 0.15, 0, g); box(0.34, 0.9, 0.42, dark, 0, -0.45, -0.25, g); box(0.4, 0.3, 0.5, body, 0, -0.95, -0.25, g);
  const ch = cyl(0.14, 0.18, 0.3, dark, 0, 0.15, 0.72, g, 10); ch.rotation.x = Math.PI / 2;
  const bit = cyl(0.03, 0.03, 0.9, std('#d6dade', { metalness: 1, roughness: 0.2 }), 0, 0.15, 1.3, g, 6); bit.rotation.x = Math.PI / 2; g.bit = bit;
  g.tip = v3(0, 0.15, 1.75); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function rod(len = 1.6) { const m = cyl(0.05, 0.05, len, std('#eef2f6', { metalness: 1, roughness: 0.12 }), 0, 0, 0, null, 10); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); g.L = len; return g; }
export function wrench() { const g = new THREE.Group(), m = std('#b8bec6', { metalness: 0.9, roughness: 0.3 }); box(0.16, 0.1, 3.2, m, 0, 0, 0, g); box(0.55, 0.12, 0.4, m, 0, 0, 1.65, g); box(0.3, 0.3, 0.9, std('#d8302a', { roughness: 0.6 }), 0, 0, -1.2, g); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; }
export function bandage() {
  const g = new THREE.Group(), m = std('#f8f5ee', { roughness: 0.9 });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.24, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#f8f5ee', roughness: 0.9, side: THREE.DoubleSide })); g.add(ring); g.ring = ring;
  const cross = new THREE.Group(); box(0.42, 0.13, 0.02, std('#f2c9a0'), 0, 0, 0, cross).rotation.z = 0.6; box(0.42, 0.13, 0.02, std('#f2c9a0'), 0, 0, 0, cross).rotation.z = -0.6; g.cross = cross; void m;
  return g;
}
// a ceiling tile chunk / plaster piece for debris
export function tileChunk(seed) { const s = 0.5 + R(seed) * 0.9; const m = box(s, 0.12, s * (0.6 + R(seed + 1) * 0.6), std('#ecebe5', { roughness: 0.9 }), 0, 0, 0, null); return m; }
// the clock hands from a time in seconds
export function setClock(g, sec) { g.clockS.rotation.z = -Math.floor(sec) / 60 * Math.PI * 2; g.clockM.rotation.z = -(42 + sec / 60) / 60 * Math.PI * 2; g.clockH.rotation.z = -(10.7) / 12 * Math.PI * 2; }
