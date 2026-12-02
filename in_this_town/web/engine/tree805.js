// ep805 (INV-014 "How You Invented the Treehouse"): the props built in code. Units are studs (3.4 a metre, a person ~5.6).
// The tiny crate treehouse, the timber deck with two knee braces, the treehouse attachment bolt (lathe) and its ghost pile of
// nails, the redwood / sequoia trunk (tapered, bark-textured, roots), helipads with an H, a cloud deck of soft sprites, a star
// field, the wicker basket of dynamite with sparking fuses, a plunger detonator, a fertilizer heap, a seed, a hard hat, a
// cocktail, and an instanced splinter / debris system (pure in t).
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';

export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

// a plank texture (grain lines, knots) drawn once; tinted per material
let _wood;
export function woodTex() {
  if (_wood) return _wood;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#b58a5c'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 140; i++) { const x = R(i) * 256, w = 1 + R(i + 1) * 3; g.fillStyle = `rgba(${90 + R(i + 2) * 40},${55 + R(i + 3) * 25},${30},${0.18 + R(i + 4) * 0.25})`; g.fillRect(x, 0, w, 512); }
  for (let k = 0; k < 6; k++) { const x = R(k + 50) * 256, y = R(k + 60) * 512; g.fillStyle = 'rgba(70,40,20,0.5)'; g.beginPath(); g.ellipse(x, y, 5, 11, 0, 0, 7); g.fill(); }
  for (let y = 0; y < 512; y += 128) { g.fillStyle = 'rgba(40,24,12,0.55)'; g.fillRect(0, y, 256, 2); }
  _wood = new THREE.CanvasTexture(c); _wood.colorSpace = THREE.SRGBColorSpace; _wood.wrapS = _wood.wrapT = THREE.RepeatWrapping; _wood.anisotropy = 8;
  return _wood;
}
export const woodMat = (c = '#c99a68', rep = [1, 1]) => { const t = woodTex().clone(); t.needsUpdate = true; t.repeat.set(...rep); return std(c, { map: t, roughness: 0.85 }); };

// a timber box along y (length L), w x d section
export function timber(w, L, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, d), mat); m.castShadow = m.receiveShadow = true; return m; }

// ---------------- the tiny crate treehouse on one plank ----------------
export function crate(Wd = 4.6, H = 4.4) {
  const g = new THREE.Group(), m = woodMat('#b98a58', [1, 1]), dk = woodMat('#8a6240');
  const t = 0.28;
  const wall = (w, h, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), m); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); return b; };
  wall(Wd, H, 0, H / 2, -Wd / 2 + t / 2);                       // back
  wall(Wd, H, -Wd / 2 + t / 2, H / 2, 0, Math.PI / 2); wall(Wd, H, Wd / 2 - t / 2, H / 2, 0, Math.PI / 2);
  // the front with a small door hole (two jambs and a lintel)
  const dw = 2.4, dh = 2.2;
  wall((Wd - dw) / 2, H, -(Wd + dw) / 4, H / 2, Wd / 2 - t / 2); wall((Wd - dw) / 2, H, (Wd + dw) / 4, H / 2, Wd / 2 - t / 2);
  wall(dw, H - dh, 0, dh + (H - dh) / 2, Wd / 2 - t / 2);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(Wd, t, Wd), dk); floor.position.y = t / 2; g.add(floor);
  // a pitched roof
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(Wd * 0.62, 0.22, Wd + 0.6), std('#7a3b2a', { roughness: 0.7 })); r.position.set(s * Wd * 0.26, H + 0.75, 0); r.rotation.z = -s * 0.55; g.add(r); }
  const gab = new THREE.Shape([new THREE.Vector2(-Wd / 2, 0), new THREE.Vector2(Wd / 2, 0), new THREE.Vector2(0, 1.5)]);
  for (const z of [-Wd / 2 + 0.1, Wd / 2 - 0.1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), m); gm.position.set(0, H, z); g.add(gm); gm.material.side = THREE.DoubleSide; }
  // the one plank it sits on
  const pl = timber(9, 0.35, 1.3, dk); pl.rotation.z = Math.PI / 2; pl.position.set(0, -0.18, 0); g.add(pl);
  g.userData = { W: Wd, H, t, door: v3(0, 0.3, Wd / 2) };
  return shadow(g);
}

// ---------------- the deck: beams, joists, boards, a rail, two knee braces ----------------
// around a trunk at the origin (the deck's top at y = 0), size X x Z, the trunk's radius r. Parts in build order (.parts).
export function deck(X = 18, Z = 13, r = 2.2, braceDrop = 7) {
  const g = new THREE.Group(), beam = woodMat('#a77a4c', [1, 3]), board = woodMat('#c79a66', [1, 2]), rail = woodMat('#b0844f');
  const parts = [];
  const add = (o, k) => { g.add(o); o.userData.k = k; parts.push(o); return o; };
  // two main beams along x (either side of the trunk)
  for (const z of [-r - 0.5, r + 0.5]) { const b = timber(0.7, X, 1.5, beam); b.rotation.z = Math.PI / 2; b.position.set(0, -1.2, z); add(b, 0); }
  // joists along z
  for (let i = 0; i < 7; i++) { const x = -X / 2 + 0.6 + i * (X - 1.2) / 6; const j = timber(0.45, Z, 0.9, beam); j.rotation.x = Math.PI / 2; j.position.set(x, -0.55, 0); add(j, 1); }
  // the boards (a hole round the trunk)
  const nb = Math.round(X / 1.05);
  for (let i = 0; i < nb; i++) { const x = -X / 2 + 0.52 + i * (X - 1.04) / (nb - 1);
    if (Math.abs(x) < r + 0.3) { for (const s of [-1, 1]) { const L = Z / 2 - (r + 0.35); const b = timber(0.95, L, 0.2, board); b.rotation.x = Math.PI / 2; b.position.set(x, -0.1, s * (r + 0.35 + L / 2)); add(b, 2); } }
    else { const b = timber(0.95, Z, 0.2, board); b.rotation.x = Math.PI / 2; b.position.set(x, -0.1, 0); add(b, 2); } }
  // the rail: posts and a top rail on three sides (the front, +z, open)
  const posts = [[-X / 2 + 0.3, -Z / 2 + 0.3], [X / 2 - 0.3, -Z / 2 + 0.3], [-X / 2 + 0.3, Z / 2 - 0.3], [X / 2 - 0.3, Z / 2 - 0.3], [0, -Z / 2 + 0.3], [-X / 2 + 0.3, 0], [X / 2 - 0.3, 0]];
  for (const [x, z] of posts) { const p = timber(0.4, 3.4, 0.4, rail); p.position.set(x, 1.7, z); add(p, 3); }
  { const a = timber(0.35, X - 0.2, 0.35, rail); a.rotation.z = Math.PI / 2; a.position.set(0, 3.3, -Z / 2 + 0.3); add(a, 3);
    for (const s of [-1, 1]) { const b = timber(0.35, Z - 0.6, 0.35, rail); b.rotation.x = Math.PI / 2; b.position.set(s * (X / 2 - 0.3), 3.3, 0); add(b, 3); } }
  // the two knee braces: from the trunk (braceDrop below) up to each beam end's underside: triangles in x-y
  g.braces = [];
  for (const s of [-1, 1]) {
    const a = v3(s * r * 0.95, -braceDrop, r + 0.5), b = v3(s * (X / 2 - 1.0), -1.9, r + 0.5); const L = a.distanceTo(b);
    for (const z of [-r - 0.5, r + 0.5]) {
      const br = timber(0.6, L, 0.6, beam); br.position.copy(a.clone().lerp(b, 0.5)).setZ(z);
      br.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); add(br, 4); g.braces.push(br);
    }
  }
  g.parts = parts; g.userData = { X, Z };
  return shadow(g);
}

// ---------------- the treehouse attachment bolt ----------------
export function tabBolt(s = 1) {
  const g = new THREE.Group(), steel = std('#b9bec6', { metalness: 0.9, roughness: 0.28 }), dark = std('#5c6068', { metalness: 0.8, roughness: 0.4 });
  // the shaft with threads (along -z into the trunk), the collar boss, a hex head
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 6, 24), steel); shaft.rotation.x = Math.PI / 2; shaft.position.z = -3; g.add(shaft);
  for (let i = 0; i < 18; i++) { const th = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 6, 24), dark); th.position.z = -2.2 - i * 0.2; g.add(th); }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 24), steel); tip.rotation.x = -Math.PI / 2; tip.position.z = -6.4; g.add(tip);
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.0, 32), steel); boss.rotation.x = Math.PI / 2; boss.position.z = -0.6; g.add(boss);
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.18, 32), dark); washer.rotation.x = Math.PI / 2; washer.position.z = 0.45; g.add(washer);
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.7, 6), steel); hex.rotation.x = Math.PI / 2; hex.position.z = 0.9; g.add(hex);
  g.scale.setScalar(s);
  return shadow(g);
}
// a ghost pile of a hundred nails (one instanced mesh)
export function nailPile(n = 100) {
  const geo = new THREE.CylinderGeometry(0.035, 0.035, 1.2, 6); geo.translate(0, 0.6, 0);
  const head = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10); head.translate(0, 1.2, 0);
  const merged = mergeGeos([geo, head]);
  const im = new THREE.InstancedMesh(merged, std('#9aa1ab', { metalness: 0.8, roughness: 0.35, transparent: true, opacity: 1 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { E.set(Math.PI / 2 + (R(i) - 0.5) * 0.8, R(i + 1) * 6.28, (R(i + 2) - 0.5) * 1.2); Q.setFromEuler(E);
    M.compose(v3((R(i + 3) - 0.5) * 2.2, R(i + 4) * 0.9 * (1 - Math.abs(R(i + 3) - 0.5)), (R(i + 5) - 0.5) * 2.2), Q, v3(1, 1, 1)); im.setMatrixAt(i, M); }
  im.castShadow = true;
  return im;
}
function mergeGeos(gs) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g0 of gs) { const g = g0.index ? g0 : g0; const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    const ix = g.index ? g.index.array : [...Array(p.count).keys()]; for (const i of ix) idx.push(i + off); off += p.count; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(idx); return o;
}

// ---------------- bark ----------------
let _bark;
export function barkTex() {
  if (_bark) return _bark;
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#7a3e24'; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 260; i++) { const x = R(i) * 512, w = 4 + R(i + 1) * 18; const l = 25 + R(i + 2) * 30;
    g.fillStyle = `hsl(${14 + R(i + 3) * 10},${45 + R(i + 4) * 20}%,${l}%)`; g.globalAlpha = 0.55; g.fillRect(x, 0, w, 1024); }
  g.globalAlpha = 1;
  for (let i = 0; i < 90; i++) { const x = R(i + 400) * 512; g.strokeStyle = 'rgba(30,12,6,0.7)'; g.lineWidth = 2 + R(i + 401) * 4; g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 1024; y += 64) g.lineTo(x + Math.sin(y * 0.01 + i) * 10 + (R(i + y) - 0.5) * 8, y); g.stroke(); }
  _bark = new THREE.CanvasTexture(c); _bark.colorSpace = THREE.SRGBColorSpace; _bark.wrapS = _bark.wrapT = THREE.RepeatWrapping; _bark.anisotropy = 8;
  return _bark;
}
// a tapered trunk along y (0..H), base radius r0, top radius r1, flared roots; .setGrow(h, r) rescales
export function trunk(H = 100, r0 = 6, r1 = 2.5, o = {}) {
  const g = new THREE.Group();
  const tex = barkTex().clone(); tex.needsUpdate = true; tex.repeat.set(o.rx ?? 3, o.ry ?? H / 40);
  const mat = std(o.color || '#c08a6a', { map: tex, roughness: 0.95 });
  const geo = new THREE.CylinderGeometry(r1, r0, H, 40, 24, true); geo.translate(0, H / 2, 0);
  const p = geo.attributes.position;   // fluting: ridges round the trunk
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.sin(a * 9 + y * 0.02) + 0.03 * Math.sin(a * 23);
    const flare = 1 + 0.45 * Math.exp(-y / (H * 0.035)); p.setX(i, x * k * flare); p.setZ(i, z * k * flare); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); g.add(m); g.mesh = m; g.mat = mat;
  // root buttresses
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3, L = r0 * (1.6 + R(i) * 0.8);
    const rg = new THREE.ConeGeometry(r0 * 0.38, L, 10, 1); rg.translate(0, L / 2, 0); const rm = new THREE.Mesh(rg, mat);
    rm.position.set(Math.cos(a) * r0 * 0.7, 0, Math.sin(a) * r0 * 0.7); rm.rotation.set(0, 0, 0);
    rm.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(Math.cos(a), 0.35, Math.sin(a)).normalize()); rm.scale.set(1, 1, 0.55); g.add(rm); }
  g.H = H; g.r0 = r0;
  return shadow(g);
}
// canopy clumps (soft green blobs) for the trunk's top
export function canopy(R0 = 20, n = 14, col = '#3f7a32', seed = 1) {
  const g = new THREE.Group(), mat = std(col, { roughness: 0.9, flatShading: true });
  for (let i = 0; i < n; i++) { const a = R(i + seed) * 6.28, d = R(i + seed + 1) * R0 * 0.7, s = R0 * (0.35 + R(i + seed + 2) * 0.3);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), mat); b.position.set(Math.cos(a) * d, (R(i + seed + 3) - 0.3) * R0 * 0.5, Math.sin(a) * d); b.scale.y = 0.7; g.add(b); }
  return shadow(g);
}

// ---------------- helipad ----------------
export function helipad(r = 11) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#3b4048'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#f2f2f2'; x.lineWidth = 18; x.beginPath(); x.arc(256, 256, 200, 0, 7); x.stroke();
  x.fillStyle = '#ffd23a'; x.font = 'bold 300px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', 256, 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 48), [std('#5a5f68'), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), std('#5a5f68')]);
  g.add(top);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; const s = timber(0.8, r * 1.6, 0.8, std('#6b4a30')); s.position.set(Math.cos(a) * r * 0.45, -r * 0.55, Math.sin(a) * r * 0.45); s.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); g.add(s); }
  return shadow(g);
}

// ---------------- the cloud deck: soft sprites ----------------
let _puff;
function puffTex() {
  if (_puff) return _puff;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const x = 70 + R(i) * 116, y = 80 + R(i + 1) * 90, rr = 30 + R(i + 2) * 50; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  _puff = new THREE.CanvasTexture(c); _puff.colorSpace = THREE.SRGBColorSpace; return _puff;
}
export function cloudDeck(y = 1400, R0 = 2600, n = 420, seed = 7) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const a = R(i + seed) * 6.283, d = Math.sqrt(R(i + seed + 1)) * R0, s = 180 + R(i + seed + 2) * 260;
    const m = new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color().setHSL(0.6, 0.2, 0.92 + R(i) * 0.08), transparent: true, depthWrite: false, fog: false, opacity: 0.95 });
    const sp = new THREE.Sprite(m); sp.position.set(Math.cos(a) * d, y + (R(i + seed + 3) - 0.5) * 80, Math.sin(a) * d); sp.scale.set(s * 1.7, s, 1); g.add(sp); }
  return g;
}
// a star field on a big sphere
export function stars(n = 2400, r = 30000) {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = R(i) * 2 - 1, a = R(i + 7) * 6.283, s = Math.sqrt(1 - u * u); p.set([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r], i * 3);
    const b = 0.5 + R(i + 9) * 0.9; c.set([b, b, b * (0.9 + R(i + 11) * 0.2)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, toneMapped: false }));
}

// ---------------- dynamite, the basket, the plunger ----------------
export function dynamiteBundle(n = 9) {
  const g = new THREE.Group(), red = std('#c4241c', { roughness: 0.55 }), paper = std('#e8d8b0'), tape = std('#222', { roughness: 0.6 });
  g.fuses = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 * 1.0 + (i % 3) * 0.4, d = i === 0 ? 0 : 0.55 + (i % 2) * 0.32;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.4, 14), red); s.position.set(Math.cos(a) * d, 1.2 + (R(i) - 0.5) * 0.25, Math.sin(a) * d); s.rotation.set((R(i + 1) - 0.5) * 0.25, 0, (R(i + 2) - 0.5) * 0.25); g.add(s);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 14), paper); cap.position.y = 1.2; s.add(cap);
    const fz = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), std('#d9cfae')); fz.position.y = 1.55; fz.rotation.z = (R(i + 3) - 0.5) * 0.6; s.add(fz);
    g.fuses.push(fz); }
  for (const y of [0.6, 1.8]) { const b = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 6, 30), tape); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
  return shadow(g);
}
export function bow(col = '#e0306a') {
  const g = new THREE.Group(), m = std(col, { roughness: 0.45 });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 8, 20), m); l.scale.set(1, 0.6, 1); l.position.x = s * 0.55; l.rotation.y = s * 0.3; g.add(l);
    const tail = timber(0.32, 1.1, 0.08, m); tail.position.set(s * 0.35, -0.6, 0); tail.rotation.z = s * 0.4; g.add(tail); }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), m));
  return shadow(g);
}
export function plungerBox() {
  const g = new THREE.Group(), wood = woodMat('#9b6a3e'), metal = std('#444a52', { metalness: 0.7, roughness: 0.4 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), wood); box.position.y = 0.6; g.add(box);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#d42'; x.fillRect(0, 0, 256, 100); x.fillStyle = '#fff'; x.font = 'bold 56px Arial'; x.textAlign = 'center'; x.fillText('TNT', 128, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); })());
  lbl.position.set(0, 0.62, 0.61); g.add(lbl);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 10), metal); rod.position.y = 1.7; g.add(rod);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 10), metal); bar.rotation.z = Math.PI / 2; bar.position.y = 2.4; g.add(bar);
  g.handle = [rod, bar];
  g.press = (k) => { rod.position.y = 1.7 - 0.9 * k; bar.position.y = 2.4 - 0.9 * k; };
  return shadow(g);
}
export function hardHat(col = '#ffcc1a') {
  const g = new THREE.Group(), m = std(col, { roughness: 0.4 });
  const d = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, 6.283, 0, Math.PI / 2), m); d.scale.set(1.05, 0.85, 1.15); g.add(d);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 24), m); brim.scale.z = 1.15; g.add(brim);
  return shadow(g);
}
export function cocktail() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.6, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.45, roughness: 0.05, side: THREE.DoubleSide }));
  glass.rotation.x = Math.PI; glass.position.y = 0.75; g.add(glass);
  const drink = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.45, 16), std('#ff5a8a', { emissive: '#ff2a60', emissiveIntensity: 0.15 })); drink.rotation.x = Math.PI; drink.position.y = 0.78; g.add(drink);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), glass.material); stem.position.y = 0.23; g.add(stem);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.12, 10), std('#ffd23a')); umb.position.set(0.2, 1.25, 0); umb.rotation.z = -0.4; g.add(umb);
  return g;
}
export function heap(r = 6, h = 4, col = '#3a2a1a') {
  const geo = new THREE.ConeGeometry(r, h, 28, 6); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const k = 1 + (R(i * 3.1) - 0.5) * 0.18 * (y < h / 2 - 0.1 ? 1 : 0); p.setX(i, x * k); p.setZ(i, z * k); }
  geo.translate(0, h / 2, 0); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std(col, { roughness: 1, flatShading: true })); m.castShadow = m.receiveShadow = true; return m;
}
export function sack(col = '#d9c48c') {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 1.3, 6, 12), std(col, { roughness: 0.95 })); b.scale.z = 0.55; g.add(b);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2e7d32'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.fillText('GRO-MAX', 128, 60); x.font = 'bold 30px Arial'; x.fillText('EXTREME', 128, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const l = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshStandardMaterial({ map: t, transparent: true })); l.position.set(0, 0.1, 0.5); g.add(l);
  return shadow(g);
}

// ---------------- instanced splinters / chunks (pure in t) ----------------
// list: [{ t0, pos, vel, dur, size, color, g, floor, spin, len }]
export function splinters(scene, n = 600, geo = new THREE.BoxGeometry(0.12, 0.12, 1)) {
  const im = new THREE.InstancedMesh(geo, std('#ffffff', { roughness: 0.8 }), n); im.frustumCulled = false; im.castShadow = true; scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Sx = v3(), P = v3(), C = new THREE.Color();
  im.setColorAt(0, C.set('#ffffff'));
  return { im, set(t, list) {
    let k = 0;
    for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
      P.copy(d.pos).addScaledVector(d.vel, a); P.y -= 0.5 * (d.g ?? 40) * a * a; if (d.floor != null && P.y < d.floor) P.y = d.floor;
      const sp = d.spin ?? 8; E.set(a * sp + d.t0 * 5, a * sp * 0.7 + d.t0, a * sp * 0.4); Q.setFromEuler(E);
      const s = (d.size || 1) * (1 - smooth(0.8, 1, a / d.dur)); Sx.set(s, s, s * (d.len ?? 1));
      M.compose(P, Q, Sx); im.setMatrixAt(k, M); im.setColorAt(k, C.set(d.color || '#c49a6c')); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  } };
}
export { R as rnd };
