// ep943 (remake of MindFlip Stories' upside-down umbrella gag, YouTube 2UnkUY28ySw): sets and props.
// The road runs along x (riders go +x), the camera sits on +z. Two sets on the same road, shown one at a time:
// rainSet (a wet country road: fence, pines, oaks, a red barn and silo, dark clouds) and desertSet (sand, saguaros, mesas, sun).
// Props: an electric kick scooter with a battery display, a scalloped umbrella (upright or upside down, with water), spiky hair.
import * as THREE from 'three';
import { v3, lerp, clamp } from './core.js';
import { pf, pfMany } from './shadowtown.js';

export const HP = Math.PI / 2;
export const R1 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const MS = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
export function add(par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; par.add(m); return m; }
export function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const speck = (g, w, h, n, cols, s0, s1, seed = 0) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const s = lerp(s0, s1, R1(i + seed)); g.fillRect(R1(i * 3 + seed) * w, R1(i * 7 + 1 + seed) * h, s, s * (0.5 + R1(i + 9))); } };

export const X0 = -30, X1 = 130;           // the road's extent
// ---------------------------------------------------------------- the rain set
export function rainSet(scene) {
  const G = new THREE.Group(); scene.add(G);
  // the wet road: dark asphalt, a dashed centre line, puddles
  const road = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#3c3d42'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#34353a', '#45464c', '#2e2f33', '#50525a'], 1, 3); g.fillStyle = '#d8c070'; for (let x = 0; x < w; x += 128) g.fillRect(x + 10, h / 2 - 5, 70, 10); g.fillStyle = '#c8c8c4'; g.fillRect(0, 14, w, 7); g.fillRect(0, h - 21, w, 7); }, [16, 1]);
  add(G, new THREE.PlaneGeometry(X1 - X0, 9).rotateX(-HP), MS({ map: road, roughness: 0.32, metalness: 0.08, color: '#c8c8cc' }), (X0 + X1) / 2, 0, 0);
  const pud = MS({ color: '#5a6478', roughness: 0.05, metalness: 0.35 });
  for (let i = 0; i < 26; i++) { const m = add(G, new THREE.CircleGeometry(1, 28).rotateX(-HP), pud, X0 + 4 + i * 6.1 + R1(i) * 3, 0.012, -3.4 + R1(i + 3) * 6.6); m.scale.set(0.9 + R1(i + 5) * 1.6, 1, 0.35 + R1(i + 7) * 0.5); }
  // kerbs and verges
  add(G, new THREE.BoxGeometry(X1 - X0, 0.28, 0.5), MS({ color: '#9a9a94' }), (X0 + X1) / 2, 0.1, 4.7); add(G, new THREE.BoxGeometry(X1 - X0, 0.28, 0.5), MS({ color: '#9a9a94' }), (X0 + X1) / 2, 0.1, -4.7);
  const grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3f7a2c'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#4c8a34', '#356a26', '#5a9a3c', '#2f5e22'], 2, 7); for (let i = 0; i < 70; i++) { g.fillStyle = ['#f2e05a', '#ffffff', '#f0c040'][i % 3]; g.beginPath(); g.arc(R1(i + 40) * w, R1(i + 90) * h, 2.6, 0, 7); g.fill(); } }, [30, 6]);
  add(G, new THREE.PlaneGeometry(X1 - X0, 40).rotateX(-HP), MS({ map: grass, roughness: 0.75 }), (X0 + X1) / 2, -0.02, 24.9);
  add(G, new THREE.PlaneGeometry(X1 - X0 + 200, 160).rotateX(-HP), MS({ map: grass, roughness: 0.75 }), (X0 + X1) / 2, -0.02, -84.9);
  // grass tufts, wet stones and wildflowers on the near verge
  pfMany('grass-tuft-62e90c', Array.from({ length: 70 }, (_, i) => ({ x: X0 + R1(i) * (X1 - X0), z: 5.6 + R1(i + 2) * 9, ry: R1(i + 3) * 6, s: 1.2 + R1(i + 4) * 1.0 })), G);
  pfMany('medium-rock-e08405', Array.from({ length: 22 }, (_, i) => ({ x: X0 + R1(i + 50) * (X1 - X0), z: 6 + R1(i + 52) * 8, ry: R1(i + 53) * 6, s: 0.35 + R1(i + 54) * 0.4 })), G);
  // the far verge: a wooden fence, pines and oaks, a red barn with its silo, hills
  const wood = MS({ color: '#7a5434', roughness: 0.9 }), fence = new THREE.Group(); G.add(fence);
  for (let x = X0; x < X1; x += 3.2) add(fence, new THREE.BoxGeometry(0.28, 2.3, 0.28), wood, x, 1.15, -7.2);
  for (const y of [0.85, 1.75]) add(fence, new THREE.BoxGeometry(X1 - X0, 0.22, 0.12), wood, (X0 + X1) / 2, y, -7.05);
  pfMany('pine-tree-3ea075', Array.from({ length: 26 }, (_, i) => ({ x: X0 + i * 6.2 + R1(i + 70) * 3, z: -14 - R1(i + 71) * 18, ry: R1(i + 72) * 6, s: 1.0 + R1(i + 73) * 0.6 })), G);
  pfMany('oak-tree-50ee7c', Array.from({ length: 14 }, (_, i) => ({ x: X0 + 5 + i * 11.4 + R1(i + 90) * 4, z: -15 - R1(i + 91) * 8, ry: R1(i + 92) * 6, s: 1.0 + R1(i + 93) * 0.4 })), G);
  for (const bx of [22, 88]) { pf('red-barn-d41683', { x: bx, z: -26, ry: 0.25, s: 1.0, parent: G }); const silo = new THREE.Group(); silo.position.set(bx + 13, 0, -30); G.add(silo); add(silo, new THREE.CylinderGeometry(2.6, 2.6, 15, 28), MS({ color: '#b8bcc0', metalness: 0.4, roughness: 0.45 }), 0, 7.5, 0); add(silo, new THREE.SphereGeometry(2.7, 28, 12, 0, 7, 0, HP), MS({ color: '#8e9296', metalness: 0.5, roughness: 0.4 }), 0, 15, 0); for (let i = 1; i < 6; i++) add(silo, new THREE.TorusGeometry(2.62, 0.06, 6, 32).rotateX(HP), MS({ color: '#7e8286' }), 0, i * 2.5, 0); }
  const hill = MS({ color: '#2f5a2c', roughness: 1 });
  for (let i = 0; i < 9; i++) { const m = add(G, new THREE.SphereGeometry(1, 32, 16), hill, X0 + i * 22, -6, -90 - R1(i) * 20); m.scale.set(30 + R1(i + 1) * 20, 22 + R1(i + 2) * 12, 18); }
  // dark storm clouds
  const cl = MS({ color: '#4d5260', roughness: 1 }), cl2 = MS({ color: '#626876', roughness: 1 }); G.clouds = new THREE.Group(); G.add(G.clouds);
  for (let i = 0; i < 46; i++) { const m = add(G.clouds, new THREE.SphereGeometry(1, 18, 12), i % 3 ? cl : cl2, X0 + R1(i) * (X1 - X0 + 40), 30 + R1(i + 1) * 9, -40 - R1(i + 2) * 30); m.scale.set(8 + R1(i + 3) * 8, 4 + R1(i + 4) * 3, 6); m.castShadow = false; }
  return G;
}

// ---------------------------------------------------------------- the desert set
export function desertSet(scene) {
  const G = new THREE.Group(); scene.add(G);
  const road = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#8a7d6c'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#7e7262', '#968a78', '#a69680', '#756a5c'], 1, 3); g.fillStyle = '#e8c860'; for (let x = 0; x < w; x += 128) g.fillRect(x + 10, h / 2 - 5, 70, 10); g.fillStyle = '#d8c8a8'; g.fillRect(0, 16, w, 5); g.fillRect(0, h - 21, w, 5); g.strokeStyle = 'rgba(60,40,30,.35)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); let x = R1(i) * w, y = R1(i + 4) * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R1(i * 9 + k) - 0.3) * 40; y += (R1(i * 5 + k) - 0.5) * 30; g.lineTo(x, y); } g.stroke(); } }, [16, 1]);
  add(G, new THREE.PlaneGeometry(X1 - X0, 9).rotateX(-HP), MS({ map: road, roughness: 0.9 }), (X0 + X1) / 2, 0, 0);
  const sand = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8c07a'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#efca88', '#dcb06a', '#f4d498', '#d0a060'], 1, 4); g.strokeStyle = 'rgba(170,110,50,.28)'; g.lineWidth = 3; for (let i = 0; i < 30; i++) { g.beginPath(); const y = R1(i + 7) * h, x = R1(i + 8) * w; g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 12, x + 90, y); g.stroke(); } }, [24, 6]);
  add(G, new THREE.PlaneGeometry(X1 - X0, 40).rotateX(-HP), MS({ map: sand, roughness: 0.95 }), (X0 + X1) / 2, -0.02, 24.9);
  add(G, new THREE.PlaneGeometry(X1 - X0 + 300, 200).rotateX(-HP), MS({ map: sand, roughness: 0.95 }), (X0 + X1) / 2, -0.02, -104.9);
  const pebble = MS({ color: '#b07a4c', roughness: 0.95 });
  for (let i = 0; i < 60; i++) { const m = add(G, new THREE.IcosahedronGeometry(0.3, 0), pebble, X0 + R1(i + 3) * (X1 - X0), 0.05, 5.5 + R1(i + 5) * 9); m.scale.set(1 + R1(i), 0.5, 1 + R1(i + 1)); }
  // cacti: saguaros near and far, prickly pears, dry bushes, red rocks
  const SG = ['saguaro-cactus-6b27eb', 'saguaro-cactus-8b588d'];
  for (let i = 0; i < 11; i++) pf(SG[i % 2], { x: X0 + 4 + i * 14.6 + R1(i + 11) * 4, z: -7 - R1(i + 12) * 14, ry: R1(i + 13) * 6, s: 0.9 + R1(i + 14) * 0.5, parent: G });
  pfMany('prickly-pear-cactus-57e065', Array.from({ length: 16 }, (_, i) => ({ x: X0 + R1(i + 31) * (X1 - X0), z: -6.5 - R1(i + 32) * 8, ry: R1(i + 33) * 6, s: 0.9 + R1(i + 34) * 0.5 })), G);
  pfMany('tamarisk-bush-ba4337', Array.from({ length: 14 }, (_, i) => ({ x: X0 + R1(i + 41) * (X1 - X0), z: -8 - R1(i + 42) * 20, ry: R1(i + 43) * 6, s: 0.8 + R1(i + 44) * 0.4 })), G);
  if (0) pfMany('red-scoria-rock-35bb9c', Array.from({ length: 16 }, (_, i) => ({ x: X0 + R1(i + 51) * (X1 - X0), z: -6 - R1(i + 52) * 14, ry: R1(i + 53) * 6, s: 0.5 + R1(i + 54) * 0.7 })), G);
  // mesas and buttes: terraced terracotta blocks in the distance
  const MESA = [MS({ color: '#c8683a', roughness: 0.95 }), MS({ color: '#b25a32', roughness: 0.95 }), MS({ color: '#d8844a', roughness: 0.95 })];
  for (let i = 0; i < 11; i++) { const g = new THREE.Group(); g.position.set(X0 - 20 + i * 19 + R1(i + 61) * 8, 0, -55 - R1(i + 62) * 40); G.add(g); const w = 10 + R1(i + 63) * 16, h = 7 + R1(i + 64) * 12, d = 8 + R1(i + 65) * 6;
    add(g, new THREE.CylinderGeometry(w * 0.55, w * 0.62, h * 0.55, 7), MESA[i % 3], 0, h * 0.27, 0, 0, R1(i) * 3); add(g, new THREE.CylinderGeometry(w * 0.42, w * 0.5, h * 0.48, 7), MESA[(i + 1) % 3], 0, h * 0.78, 0, 0, R1(i + 1) * 3); add(g, new THREE.CylinderGeometry(w * 0.44, w * 0.42, 0.6, 7), MESA[2], 0, h * 1.04, 0, 0, R1(i + 1) * 3); g.scale.z = d / w; }
  // the sun, its rays, a few birds (in the sky, sprites that face the camera)
  G.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(512, 512, (g, w) => { const c = w / 2; g.translate(c, c); for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.fillStyle = i % 2 ? 'rgba(255,214,90,.85)' : 'rgba(255,236,140,.9)'; g.beginPath(); g.moveTo(-14, 130); g.lineTo(0, i % 2 ? 210 : 245); g.lineTo(14, 130); g.fill(); g.restore(); } const r = g.createRadialGradient(0, 0, 40, 0, 0, 125); r.addColorStop(0, '#fffbe0'); r.addColorStop(0.7, '#ffe680'); r.addColorStop(1, '#ffd24a'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); }), depthWrite: false, fog: false, toneMapped: false }));
  G.sun.scale.setScalar(26); G.add(G.sun);
  G.birds = [0, 1, 2, 3].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 64, (g) => { g.strokeStyle = '#3a2a24'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, 22); g.quadraticCurveTo(36, 6, 64, 36); g.quadraticCurveTo(92, 6, 120, 22); g.stroke(); }), depthWrite: false })); s.scale.set(2.4, 1.2, 1); G.add(s); return s; });
  return G;
}

// ---------------------------------------------------------------- props
// a battery display: draw(level 0..1, blink) only redraws when the picture changes
export function batteryTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; let last = '';
  t.draw = (lv, on = true) => { const n = Math.ceil(clamp(lv) * 5), key = n + ':' + on; if (key === last) return; last = key; g.fillStyle = '#10141a'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#e8eef4'; g.lineWidth = 9; g.strokeRect(30, 26, 172, 76); g.fillStyle = '#e8eef4'; g.fillRect(204, 48, 18, 32); const col = n >= 4 ? '#36e05a' : n >= 2 ? '#ffc830' : '#ff3a30'; if (on) { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(40 + i * 32, 36, 26, 56); if (n === 0) { g.fillStyle = '#ff3a30'; g.fillRect(40, 36, 10, 56); } } t.needsUpdate = true; };
  return t;
}
// the electric kick scooter, nose toward +x, the deck's top at y = D.deckY; a pole socket at the deck's tail for the umbrella
export function scooter(col = '#2a2c32', trim = '#ffcc22') {
  const g = new THREE.Group(), body = MS({ color: col, metalness: 0.55, roughness: 0.35 }), dark = MS({ color: '#16171b', roughness: 0.6 }), tyre = MS({ color: '#1a1a1c', roughness: 0.9 }), hub = MS({ color: '#b8bec6', metalness: 0.8, roughness: 0.25 }), tr = MS({ color: trim, roughness: 0.45 });
  const R = 0.62, deckY = 0.62;
  add(g, new THREE.BoxGeometry(3.4, 0.22, 0.86), body, 0, deckY - 0.11, 0); add(g, new THREE.BoxGeometry(3.1, 0.03, 0.72), MS({ color: '#202124', roughness: 1 }), -0.05, deckY + 0.01, 0); add(g, new THREE.BoxGeometry(3.42, 0.06, 0.9), tr, 0, deckY - 0.26, 0);
  for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * 2.05, R, 0); g.add(w); add(w, new THREE.TorusGeometry(R * 0.76, R * 0.24, 14, 36), tyre); add(w, new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.3, 24).rotateX(HP), hub); for (let k = 0; k < 5; k++) add(w, new THREE.BoxGeometry(0.08, R * 1.0, 0.06), dark, 0, 0, 0.16, 0, 0, k * Math.PI / 5); (sx > 0 ? (g.wF = w) : (g.wB = w)); }
  add(g, new THREE.BoxGeometry(1.1, 0.1, 0.5), body, -2.0, R * 1.62, 0, 0, 0, -0.1);   // rear fender
  add(g, new THREE.BoxGeometry(0.5, 0.18, 0.4), body, -1.8, deckY - 0.08, 0, 0, 0, -0.5);
  add(g, new THREE.BoxGeometry(0.8, 0.18, 0.4), body, 1.85, deckY - 0.05, 0, 0, 0, 0.62);   // neck to the fork
  // stem, handlebar, grips, the display
  const sH = 3.15, sx0 = 2.05, lean = 0.12; const stem = new THREE.Group(); stem.position.set(sx0, R, 0); stem.rotation.z = lean; g.add(stem);
  add(stem, new THREE.CylinderGeometry(0.11, 0.13, sH, 16), body, 0, sH / 2, 0); add(stem, new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), dark, 0, 0.55, 0);
  add(stem, new THREE.CylinderGeometry(0.075, 0.075, 2.0, 14).rotateX(HP), body, 0, sH, 0); for (const s of [-1, 1]) add(stem, new THREE.CylinderGeometry(0.11, 0.11, 0.5, 14).rotateX(HP), dark, 0, sH, s * 0.78);
  const bt = batteryTex(); add(stem, new THREE.BoxGeometry(0.22, 0.34, 0.62), dark, 0.05, sH - 0.05, 0); const scr = add(stem, new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false }), 0.165, sH - 0.05, 0, 0, HP, 0); scr.castShadow = false;
  add(stem, new THREE.SphereGeometry(0.1, 12, 8), MS({ color: '#fff6d8', emissive: '#ffe6a0', emissiveIntensity: 0.8 }), 0.15, sH - 0.5, 0);
  stem.updateMatrixWorld(true);
  const S = { g, deckY, R, bt, grip: (s) => { g.updateMatrixWorld(true); return stem.localToWorld(v3(0, sH, s * 0.78)); }, sock: v3(-1.45, deckY, 0) };
  // the umbrella's clamp at the tail
  add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.5, 14), dark, S.sock.x, deckY + 0.2, 0);
  g.traverse((o) => { if (o.isMesh && o !== scr) o.castShadow = true; }); return S;
}
// a scalloped 8-panel umbrella on a long pole; up: dome up (normal), else the bowl (upside down) with water in it.
// The pole's foot is the group origin; the canopy's rim is at height H.
export function umbrella(up, H = 9.2, Rr = 2.7, col = '#22242c') {
  const g = new THREE.Group(), cloth = MS({ color: col, roughness: 0.55, side: THREE.DoubleSide }), metal = MS({ color: '#8a9098', metalness: 0.7, roughness: 0.3 }), N = 8, depth = 1.35;
  // the canopy: a lathe-like dome whose rim dips between ribs (scallops)
  const segA = 96, segR = 14, pos = [], idx = [];
  for (let j = 0; j <= segR; j++) for (let i = 0; i <= segA; i++) { const a = (i / segA) * Math.PI * 2, u = j / segR, sc = 1 - 0.1 * Math.pow(Math.abs(Math.sin(a * N / 2)), 0.7) * u * u, r = Rr * Math.sin(u * HP) * (0.96 + 0.04 * Math.abs(Math.cos(a * N / 2))), y = depth * Math.cos(u * HP) - (1 - sc) * 3.2 * 0 - 0.22 * u * u * (1 - Math.abs(Math.cos(a * N / 2))); pos.push(Math.cos(a) * r * sc, y, Math.sin(a) * r * sc); }
  for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) { const a = j * (segA + 1) + i, b = a + segA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const can = new THREE.Group(); g.add(can); const cm = add(can, geo, cloth); void cm;
  for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10, r = Rr * Math.sin(u * HP) * 1.0, y = depth * Math.cos(u * HP) + 0.03; pts.push(v3(Math.cos(a) * r, y, Math.sin(a) * r)); } add(can, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.035, 6), metal); add(can, new THREE.SphereGeometry(0.075, 10, 8), metal, Math.cos(a) * Rr * 1.0, 0.03, Math.sin(a) * Rr * 1.0); }
  add(can, new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), metal, 0, depth + 0.35, 0);
  add(g, new THREE.CylinderGeometry(0.075, 0.075, H, 12), metal, 0, H / 2, 0);   // the pole
  if (up) { can.position.y = H - 0.2; g.top = H + depth + 0.7; }
  else {
    can.rotation.x = Math.PI; can.position.y = H + depth - 0.15;
    // the crook handle sticks up out of the bowl
    const hk = []; for (let j = 0; j <= 16; j++) { const u = j / 16, a = u * Math.PI * 1.1; hk.push(v3(u < 0.5 ? 0 : -0.35 + 0.35 * Math.cos(a * 1.8), u < 0.5 ? u * 4.2 : 2.1 + 0.35 * Math.sin(a * 1.8), 0)); }
    const hd = new THREE.Group(); hd.position.y = H; g.add(hd); add(hd, new THREE.CylinderGeometry(0.07, 0.07, 2.6, 10), metal, 0, 1.3, 0); const crook = add(hd, new THREE.TorusGeometry(0.42, 0.11, 10, 24, Math.PI), MS({ color: '#7a4a28', roughness: 0.5 }), -0.42, 2.6, 0); crook.rotation.z = 0; add(hd, new THREE.CylinderGeometry(0.11, 0.11, 0.6, 10), crook.material, 0, 2.3, 0);
    // the water: a disc at the bowl's fill level (set per frame)
    g.water = add(g, new THREE.SphereGeometry(1, 48, 12, 0, Math.PI * 2, 0, 0.5).scale(1, 2.2, 1).translate(0, -0.88 * 2.2 + 0.0, 0), new THREE.MeshPhysicalMaterial({ color: '#5cc8f0', roughness: 0.06, metalness: 0, transmission: 0, transparent: true, opacity: 0.82, emissive: '#1f8ab8', emissiveIntensity: 0.25 }), 0, H + 0.6, 0); g.water.castShadow = false;
    g.fill = (k) => { const y = depth * (1 - k), u = Math.acos(clamp(y / depth)) / HP; g.water.visible = k > 0.02; g.water.position.y = H + depth - 0.15 - y + 0.02; const r = Math.max(0.01, Rr * Math.sin(u * HP) * 0.985) / 0.4794; g.water.scale.set(r, 0.25 + 0.95 * clamp((k - 0.82) / 0.14), r); };
    g.top = H + depth;
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
// spiky anime hair: a crown of black cones on the head (head-local, fitted by the caller)
export function spikes(r = 0.78, col = '#121216') {
  const g = new THREE.Group(), m = MS({ color: col, roughness: 0.55 }); add(g, new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, 1.35), m, 0, 0, 0);
  const L = [[0, 1.15, 0.0, 0.0, 0.55], [0.45, 1.0, 0, -0.55, 0.5], [-0.45, 1.0, 0, 0.55, 0.5], [0.2, 0.98, -0.4, 0.3, 0.5], [-0.2, 0.98, -0.4, -0.3, 0.5], [0.75, 0.7, -0.15, -1.0, 0.45], [-0.75, 0.7, -0.15, 1.0, 0.45], [0.3, 0.9, 0.35, -0.35, 0.45], [-0.3, 0.9, 0.35, 0.35, 0.45], [0, 0.75, -0.75, 0, 0.5], [0.55, 0.6, -0.6, -0.7, 0.42], [-0.55, 0.6, -0.6, 0.7, 0.42]];
  for (const [x, y, z, rz, h] of L) { const c = add(g, new THREE.ConeGeometry(0.26, h * 1.9, 8), m, x * r, y * r, z * r, z * -1.6, 0, rz); c.translateY(h * 0.6); }
  return g;
}
// a rolling tumbleweed: a ball of thin tangled branches
export function tumbleweed() {
  const g = new THREE.Group(), m = MS({ color: '#a8804a', roughness: 1 });
  for (let i = 0; i < 26; i++) { const pts = []; const a0 = R1(i) * 6.28, b0 = R1(i + 1) * 3.14; for (let k = 0; k < 7; k++) { const a = a0 + k * 0.9, b = b0 + Math.sin(k + i) * 0.8; pts.push(v3(Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(0.8 + 0.2 * R1(i * 7 + k))); } add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 30, 0.03, 4, true), m); }
  return g;
}
