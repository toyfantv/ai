// Episode 850 (INV-050 "High School Cafeteria Pizza", video-farm stories/oddtilt-originals/INV-050_high_school_cafeteria_pizza.md):
// the props, built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
// The school pizza rectangle (bendable: set(curvature)), a cafeteria table with two benches, a concrete pillar, a milk carton,
// a fork that bends, a welding torch, the pepperoni body armour (forty slices on a torso), a football helmet and shoulder pads,
// the frozen calzone cannon (scope, frost, icicles), the frozen calzone, a NO REFUNDS sign.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;

// ---------------------------------------------------------------- the pizza rectangle
export const PZ = { w: 0.27, d: 0.18, h: 0.02 };
const cheeseTex = canvasTex(256, 192, (c, w, h) => {
  c.fillStyle = '#c98a3a'; c.fillRect(0, 0, w, h);                                    // the crust rim
  c.fillStyle = '#ffc13a'; c.fillRect(10, 10, w - 20, h - 20);                         // the cheese
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${200 + 50 * hash(i)},${120 + 60 * hash(i + 1)},20,${0.25 + 0.3 * hash(i + 2)})`; c.beginPath(); c.ellipse(12 + hash(i + 3) * (w - 24), 12 + hash(i + 4) * (h - 24), 3 + 6 * hash(i + 5), 2 + 4 * hash(i + 6), hash(i) * 3, 0, 7); c.fill(); }
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,150,40,0.35)'; c.beginPath(); c.arc(14 + hash(i + 50) * (w - 28), 14 + hash(i + 60) * (h - 28), 6 + 8 * hash(i + 70), 0, 7); c.fill(); }   // grease
  for (let i = 0; i < 34; i++) { const x = 18 + hash(i + 90) * (w - 36), y = 18 + hash(i + 95) * (h - 36), s = 7 + 3 * hash(i + 99); c.fillStyle = '#b3261e'; c.fillRect(x - s / 2, y - s / 2, s, s); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - s / 2 + 1, y - s / 2 + 1, s * 0.4, s * 0.3); }  // the cubed pepperoni
});
// a slice lying flat (top +y), origin at its centre; set(k): curvature along x in 1/metres (+ ends up / a U fold, - ends droop)
export function pizza() {
  const geo = new THREE.BoxGeometry(PZ.w, PZ.h, PZ.d, 16, 1, 4);
  const p0 = geo.attributes.position.array.slice();
  const top = new THREE.MeshStandardMaterial({ map: cheeseTex, roughness: 0.45 }), crust = std('#c98a3a', { roughness: 0.85 });
  const g = wrap((m) => { const s = mesh(geo, [crust, crust, top, crust, crust, crust], 0, 0, 0, m); s.castShadow = true; });
  let last = 0, lastA = 0;
  // anchor -1 / 0 / +1: the end (or the middle) that stays put and level (where the hand holds it)
  g.set = (k = 0, anchor = 0) => {
    if (Math.abs(k - last) < 1e-4 && anchor === lastA) return; last = k; lastA = anchor;
    const a = geo.attributes.position.array, ax = anchor * PZ.w / 2;
    for (let i = 0; i < a.length; i += 3) {
      const x = p0[i] - ax, y = p0[i + 1];
      if (Math.abs(k) < 1e-3) { a[i] = x + ax; a[i + 1] = y; continue; }
      const R = 1 / k, th = x * k; a[i] = ax + (R - y) * Math.sin(th); a[i + 1] = R - (R - y) * Math.cos(th);
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return g;
}
// a milk carton (gable top), origin at its base
const cartonTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2c7be5'; c.fillRect(0, 70, w, 58); c.fillStyle = '#ffffff'; c.font = FONT(900, 30); c.textAlign = 'center'; c.fillText('MILK', w / 2, 108); c.fillStyle = '#e53935'; c.fillRect(0, 60, w, 8); });
export function carton(col = '#2c7be5') {
  return wrap((m) => {
    const mat = new THREE.MeshStandardMaterial({ map: cartonTex, roughness: 0.6, color: '#ffffff' }); if (col !== '#2c7be5') mat.color.set(col).lerp(new THREE.Color('#ffffff'), 0.5);
    box(0.06, 0.08, 0.06, mat, 0, 0.04, 0, m);
    const roof = mesh(new THREE.CylinderGeometry(0.0425, 0.0425, 0.06, 4, 1), std('#f4f4f4', { roughness: 0.6 }), 0, 0.08, 0, m); roof.rotation.set(0, Math.PI / 4, Math.PI / 2); roof.scale.set(0.5, 1, 1);
  });
}
// a fork along +x (handle at x 0), bend(k 0..1): the tines fold up
export function fork() {
  const steel = std('#d6dae0', { metalness: 1, roughness: 0.25 });
  const g = wrap((m, G) => {
    box(0.12, 0.004, 0.016, steel, 0.06, 0, 0, m);
    const head = new THREE.Group(); head.position.set(0.12, 0, 0); m.add(head); G.head = head;
    box(0.025, 0.004, 0.024, steel, 0.0125, 0, 0, head);
    for (let i = 0; i < 4; i++) box(0.045, 0.003, 0.004, steel, 0.025 + 0.0225, 0, -0.0095 + i * 0.0063, head);
  });
  g.bend = (k) => { g.head && (g.head.rotation.z = clamp(k) * 2.2); };
  return g;
}
// a welding torch (handle along +x, the nozzle at x 0.2); flame(k) a blue cone
export function torch() {
  const g = wrap((m, G) => {
    const h = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 12), std('#2a2a2e', { roughness: 0.5 }), 0.07, 0, 0, m); h.rotation.z = Math.PI / 2;
    const n = mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.08, 10), std('#c8a040', { metalness: 0.9, roughness: 0.3 }), 0.175, -0.01, 0, m); n.rotation.z = Math.PI / 2 + 0.25;
    const fl = mesh(new THREE.ConeGeometry(0.012, 0.07, 12), new THREE.MeshBasicMaterial({ color: '#7fc8ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), 0.245, -0.022, 0, m);
    fl.rotation.z = -Math.PI / 2 + 0.25; fl.castShadow = false; G.flameM = fl;
  });
  g.flame = (k) => { g.flameM.visible = k > 0.01; g.flameM.scale.set(1, 0.6 + 0.5 * k, 1); };
  g.tip = () => { g.updateMatrixWorld(true); return g.localToWorld(v3(0.27 * S, -0.03 * S, 0)); };
  return g;
}

// ---------------------------------------------------------------- the cafeteria
// a cafeteria table: the long axis along z (2.6 m), 0.8 m wide, top 0.76; a bench each side at x +-0.62 (seat 0.45)
export const TB = { L: 2.6, W: 0.8, top: 0.76, seat: 0.45, bx: 0.62, bw: 0.3 };
export function table(bench = '#2f7fe0') {
  const lam = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(120,110,100,${0.05 + 0.08 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 2); } });
  return wrap((m) => {
    const steel = std('#b9bec6', { metalness: 0.8, roughness: 0.35 });
    rbox(TB.W, 0.04, TB.L, 0.012, new THREE.MeshStandardMaterial({ map: lam, roughness: 0.35 }), 0, TB.top - 0.02, 0, m);
    box(TB.W + 0.01, 0.025, TB.L + 0.01, std('#6a6e76', { roughness: 0.5 }), 0, TB.top - 0.045, 0, m);
    const bm = std(bench, { roughness: 0.45 });
    for (const s of [-1, 1]) {
      rbox(TB.bw, 0.05, TB.L - 0.1, 0.015, bm, s * TB.bx, TB.seat - 0.025, 0, m);
      for (const z of [-1.0, 1.0]) { const st = box(0.04, TB.seat - 0.05, 0.04, steel, s * TB.bx, (TB.seat - 0.05) / 2, z, m); void st; }
    }
    for (const z of [-1.0, 1.0]) {   // the folding frame: a cross brace from the top down to the bench rails
      box(0.05, TB.top - 0.06, 0.05, steel, 0, (TB.top - 0.06) / 2, z, m);
      box(2 * TB.bx, 0.035, 0.05, steel, 0, 0.12, z, m);
      for (const s of [-1, 1]) { const b = box(0.035, 0.6, 0.035, steel, s * TB.bx * 0.5, 0.36, z, m); b.rotation.z = s * 0.75; }
    }
  });
}
// a square concrete pillar (0.7 m) up to the ceiling, board-formed; origin at its base
export function pillar(h = 3.6, w = 0.7) {
  const tex = canvasTex(256, 512, (c, W, H) => { c.fillStyle = '#b8b6b0'; c.fillRect(0, 0, W, H); for (let i = 0; i < 2500; i++) { const k = hash(i); c.fillStyle = k > 0.5 ? `rgba(255,255,255,${0.08 * hash(i + 3)})` : `rgba(40,40,40,${0.1 * hash(i + 4)})`; c.fillRect(hash(i + 1) * W, hash(i + 2) * H, 2 + 3 * hash(i + 5), 2); }
    c.strokeStyle = 'rgba(60,60,60,0.18)'; c.lineWidth = 2; for (let y = 0; y < H; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = '#f2c230'; c.fillRect(0, H - 40, W, 40); c.fillStyle = '#1c1c1c'; for (let x = -40; x < W; x += 40) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 20, H); c.lineTo(x + 40, H - 40); c.lineTo(x + 20, H - 40); c.fill(); } });
  return wrap((m) => { box(w, h, w, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), 0, h / 2, 0, m); box(w + 0.06, 0.12, w + 0.06, std('#9c9a94', { roughness: 0.9 }), 0, h - 0.06, 0, m); });
}
// a menu / NO REFUNDS sign over the servery
export function sign(text = 'NO REFUNDS', w = 1.6, h = 0.42, bg = '#e53935', fg = '#ffffff') {
  const t = canvasTex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(12, 12, W - 24, H - 24); c.fillStyle = fg; c.font = FONT(900, Math.round(H * 0.5)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 4); });
  return wrap((m) => { box(w, h, 0.03, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), 0, 0, 0, m); });
}
// a menu board (chalk on dark green)
export function menuBoard(lines = ['TODAY', 'PIZZA  $2', 'CORN  $1', 'MILK  50c']) {
  const t = canvasTex(512, 384, (c, W, H) => { c.fillStyle = '#1f4a34'; c.fillRect(0, 0, W, H); c.strokeStyle = '#a87a4a'; c.lineWidth = 22; c.strokeRect(0, 0, W, H); c.fillStyle = '#f4f1e6'; c.textAlign = 'center'; lines.forEach((l, i) => { c.font = FONT(i ? 700 : 900, i ? 48 : 60); c.fillText(l, W / 2, 80 + i * 82); }); });
  return wrap((m) => { box(1.1, 0.82, 0.03, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, 0, 0, m); });
}

// ---------------------------------------------------------------- the pepperoni body armour: forty slices on the torso
// armour(c): a group to parent to c.torso (the torso's local frame, units); it reads the torso's mesh bounds
export function armour(c) {
  const bb = new THREE.Box3(); c.torso.updateMatrixWorld(true);
  const inv = c.torso.matrixWorld.clone().invert();
  c.torso.traverse((o) => { if (o.isMesh && o.parent === c.torso) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv); bb.union(b); } });
  if (bb.isEmpty()) bb.set(v3(-1, 0, -0.5), v3(1, 2, 0.5));
  const g = new THREE.Group(); const sz = bb.getSize(v3()), ctr = bb.getCenter(v3());
  const top = new THREE.MeshStandardMaterial({ map: cheeseTex, roughness: 0.4 }), crust = std('#c98a3a', { roughness: 0.8 });
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
  const scale = (w, h) => v3(w, h, sz.z * 0.12);
  let n = 0;
  const put = (x, y, z, w, h, ry, rx) => { const s = new THREE.Mesh(geo, [crust, crust, crust, crust, top, crust]); s.scale.copy(scale(w, h)); s.position.set(x, y, z); s.rotation.set(rx, ry, 0); s.castShadow = true; g.add(s); n++; return s; };
  // front and back: 4 rows x 4 columns, each row overlapping the one below (scale mail)
  const cols = 4, rows = 4, w = sz.x * 1.12 / cols * 1.15, h = sz.y * 0.98 / rows * 1.3;
  for (const side of [1, -1]) for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = ctr.x + (k - (cols - 1) / 2) * (sz.x * 1.1 / cols), y = bb.max.y - h * 0.45 - r * (sz.y * 0.92 / rows);
    const s = put(x, y, ctr.z + side * (sz.z * 0.5 + 0.03 * S + r * 0.004 * S), w, h, side > 0 ? 0 : Math.PI, -0.12 * side);
    s.position.z += side * (k % 2) * 0.004 * S;
  }
  // shoulders: four a side, flat on top
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const s = put(ctr.x + sx * (sz.x * 0.32 + (k % 2) * sz.x * 0.16), bb.max.y + 0.012 * S, ctr.z + (k < 2 ? -1 : 1) * sz.z * 0.24, sz.x * 0.2, sz.z * 0.55, 0, -Math.PI / 2); s.scale.z = sz.y * 0.03; }
  // pepperoni rivets on the front (bigger discs)
  const pep = std('#a8231a', { roughness: 0.5 }), dg = new THREE.CylinderGeometry(1, 1, 0.2, 16);
  for (let i = 0; i < 10; i++) { const d = new THREE.Mesh(dg, pep); const r = 0.022 * S; d.scale.set(r, r, r); d.rotation.x = Math.PI / 2; d.position.set(ctr.x + (hash(i) - 0.5) * sz.x * 0.85, bb.min.y + sz.y * (0.15 + 0.75 * hash(i + 4)), ctr.z + sz.z * 0.5 + 0.05 * S); g.add(d); }
  g.userData.n = n;   // 32 + 8 = 40 slices
  g.userData.front = v3(ctr.x, ctr.y, bb.max.z + 0.05 * S);
  return g;
}
// a football helmet (red, a grey face mask) for a head of size hs (units); origin at the head's centre, facing +z
export function helmet(hs) {
  // a dome over the crown and the back of the head, open at the face (the face shows), a white stripe, two face bars
  const g = new THREE.Group(); const R = Math.max(hs.x, hs.z) * 0.58;
  const shell = mesh(new THREE.SphereGeometry(R, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), std('#d81e1e', { roughness: 0.22, metalness: 0.1 }), 0, hs.y * 0.02, -hs.z * 0.04, g);
  shell.scale.set(1, (hs.y * 0.62) / R, 1); shell.material.side = THREE.DoubleSide;
  // the ear flaps / back of the helmet down to the jaw (a part cylinder behind the face)
  const back = mesh(new THREE.CylinderGeometry(R, R * 0.96, hs.y * 0.42, 28, 1, true, Math.PI * 0.62, Math.PI * 1.76), shell.material, 0, -hs.y * 0.19, -hs.z * 0.04, g); void back;
  const stripe = mesh(new THREE.BoxGeometry(R * 0.22, R * 0.05, R * 1.9), std('#ffffff', { roughness: 0.3 }), 0, hs.y * 0.02 + hs.y * 0.62 * 0.99, -hs.z * 0.04, g); stripe.castShadow = false;
  const bar = std('#9aa0a8', { metalness: 0.7, roughness: 0.35 });
  for (const y of [-0.2, -0.36]) { const b = mesh(new THREE.TorusGeometry(R * 0.9, R * 0.04, 8, 24, Math.PI), bar, 0, hs.y * y, -hs.z * 0.04, g); b.rotation.set(Math.PI / 2, 0, Math.PI); b.scale.set(1, 1.12, 1); }
  return g;
}
// a welding mask sized to a head of size hs (head-local units): a dark shell over the face, a green lens, a headband; origin at the head centre
export function weldMask(hs) {
  const g = new THREE.Group(); const m = std('#2a2c30', { roughness: 0.45, metalness: 0.2 });
  const plate = mesh(new THREE.BoxGeometry(hs.x * 1.08, hs.y * 0.92, hs.z * 0.08), m, 0, -hs.y * 0.04, hs.z * 0.56, g); plate.rotation.x = 0.06;
  for (const sx of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(hs.x * 0.06, hs.y * 0.86, hs.z * 0.5), m, sx * hs.x * 0.53, -hs.y * 0.04, hs.z * 0.33, g); void w; }
  const lens = mesh(new THREE.PlaneGeometry(hs.x * 0.62, hs.y * 0.2), new THREE.MeshStandardMaterial({ color: '#0d2a10', emissive: '#2aff6a', emissiveIntensity: 0.3, roughness: 0.1, metalness: 0.5 }), 0, hs.y * 0.1, hs.z * 0.605, g); lens.castShadow = false;
  const band = mesh(new THREE.TorusGeometry(hs.x * 0.56, hs.x * 0.03, 6, 24), m, 0, hs.y * 0.18, 0, g); band.rotation.x = Math.PI / 2; band.scale.set(1, hs.z / hs.x, 1);
  return g;
}
// shoulder pads over a torso of size ts (units), origin at the torso's top centre; a jersey number on the front
export function pads(ts, num = '54') {
  const g = new THREE.Group(); const red = std('#d81e1e', { roughness: 0.4 });
  for (const s of [-1, 1]) { const p = mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), red, s * ts.x * 0.3, -ts.y * 0.04, 0, g); p.scale.set(ts.x * 0.24, ts.y * 0.08, ts.z * 0.58); p.rotation.z = -s * 0.25; }
  const t = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#d81e1e'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.font = FONT(900, 170); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, W / 2, H / 2 + 8); });
  const jf = mesh(new THREE.PlaneGeometry(ts.x * 0.62, ts.y * 0.46), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -ts.y * 0.42, ts.z * 0.53, g); jf.castShadow = false;
  const jb = jf.clone(); jb.position.z = -ts.z * 0.53; jb.rotation.y = Math.PI; g.add(jb);
  return g;
}

// ---------------------------------------------------------------- the frozen calzone cannon and its ammunition
// the cannon on a short tripod; the barrel along +z, pivot at the trunnion (origin); muzzle() in world units; frost on everything
export function cannon() {
  const frost = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#9fc6e6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + 0.6 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 1 + 4 * hash(i + 3), 1 + 3 * hash(i + 4)); } });
  frost.wrapS = frost.wrapT = THREE.RepeatWrapping;
  const g = new THREE.Group(); let barrel;
  const base = wrap((m) => {
    const steel = std('#5d6b78', { metalness: 0.7, roughness: 0.35 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; const l = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 8), steel, Math.sin(a) * 0.16, -0.25, Math.cos(a) * 0.16, m); l.rotation.set(Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55); }
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 12), steel, 0, -0.03, 0, m);
  });
  g.add(base);
  barrel = wrap((m) => {
    const ice = new THREE.MeshStandardMaterial({ map: frost, color: '#e6f4ff', roughness: 0.3, metalness: 0.3 });
    const b = mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.95, 24), ice, 0, 0, 0.2, m); b.rotation.x = Math.PI / 2;
    const mz = mesh(new THREE.TorusGeometry(0.115, 0.03, 10, 24), std('#4a5866', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0.67, m); void mz;
    const hole = mesh(new THREE.CircleGeometry(0.1, 24), std('#0a1422', { roughness: 1 }), 0, 0, 0.675, m); hole.castShadow = false;
    // a liquid-nitrogen tank on the side, hoses, a snow-cone of frost at the breech
    const tk = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 16), std('#3d7fd6', { roughness: 0.35, metalness: 0.4 }), 0.2, -0.02, 0.05, m); tk.rotation.x = Math.PI / 2;
    const lab = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b3a6b'; c.font = FONT(900, 34); c.textAlign = 'center'; c.fillText('LN2', w / 2, 44); });
    const lb = mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshStandardMaterial({ map: lab }), 0.272, -0.02, 0.05, m); lb.rotation.y = Math.PI / 2; lb.castShadow = false;
    // the scope (she snipes)
    const sc = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), std('#1c1f24', { roughness: 0.4, metalness: 0.5 }), 0, 0.2, 0.15, m); sc.rotation.x = Math.PI / 2;
    for (const z of [0.0, 0.3]) mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 12), std('#1c1f24'), 0, 0.2, z, m).rotation.x = Math.PI / 2;
    box(0.03, 0.08, 0.03, std('#1c1f24'), 0, 0.15, 0.08, m); box(0.03, 0.08, 0.03, std('#1c1f24'), 0, 0.15, 0.24, m);
    const lens = mesh(new THREE.CircleGeometry(0.026, 16), new THREE.MeshStandardMaterial({ color: '#ff4040', emissive: '#ff2020', emissiveIntensity: 0.6, roughness: 0.1 }), 0, 0.2, 0.322, m); lens.castShadow = false;
    // icicles under the barrel
    for (let i = 0; i < 9; i++) { const ic = mesh(new THREE.ConeGeometry(0.012, 0.05 + 0.08 * hash(i), 6), new THREE.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.05, transparent: true, opacity: 0.85 }), (hash(i + 3) - 0.5) * 0.12, -0.13 - 0.03 * hash(i), -0.2 + i * 0.1, m); ic.rotation.x = Math.PI; }
    // the handles at the breech
    for (const s of [-1, 1]) { const h = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), std('#1c1f24'), s * 0.16, 0, -0.22, m); h.rotation.z = Math.PI / 2; }
  });
  g.add(barrel); g.userData.barrel = barrel;
  g.aim = (yaw, pitch) => { barrel.rotation.set(-pitch, yaw, 0, 'YXZ'); };
  g.muzzle = () => { barrel.updateMatrixWorld(true); return barrel.localToWorld(v3(0, 0, 0.7 * S)); };
  g.dir = () => { barrel.updateMatrixWorld(true); return v3(0, 0, 1).transformDirection(barrel.matrixWorld); };
  g.grip = (s) => { barrel.updateMatrixWorld(true); return barrel.localToWorld(v3(s * 0.24 * S, 0, -0.22 * S)); };
  return g;
}
// the frozen calzone: a half-moon turnover along x, crimped edge, white frost; origin at its centre
export function calzone() {
  return wrap((m) => {
    const frost = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#d9a45a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(240,250,255,${0.3 + 0.6 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2 + 5 * hash(i + 3), 1 + 3 * hash(i + 4)); } });
    const half = new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI); half.scale(1, 0.45, 0.8);
    const b = mesh(half, new THREE.MeshStandardMaterial({ map: frost, roughness: 0.55 }), 0, 0, 0, m); b.rotation.x = -Math.PI / 2;
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; mesh(new THREE.SphereGeometry(0.014, 6, 5), std('#c98e48', { roughness: 0.7 }), Math.cos(a) * 0.11, 0, 0, m).position.set(-0.11 + i * 0.22 / 12, 0, 0.0); }
  });
}
// a stack of slices on a tray, being welded (n slices, offset a little each)
export function stack(n = 6) {
  const g = new THREE.Group(); g.slices = [];
  for (let i = 0; i < n; i++) { const s = pizza(); s.position.set((hash(i) - 0.5) * 0.02 * S, (i * 0.017 + 0.008) * S, (hash(i + 5) - 0.5) * 0.02 * S); s.rotation.y = (hash(i + 9) - 0.5) * 0.2; g.add(s); g.slices.push(s); }
  return g;
}
