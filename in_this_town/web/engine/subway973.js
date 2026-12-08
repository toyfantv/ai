// ep973: a New York subway station in warm lamp light, built in code. +z runs along the track (the train comes from -z), the platform is on +x,
// the third rail and the tiled advert wall on -x. Units: avatars are ~6 tall. One R62A car model (Subin, CC BY 4.0), repeated as a train.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Batch, surf, paint } from './kit.js';
import { v3 } from './core.js';
import { loadPF, pf } from './shadowtown.js';

export const D = { RT: 0.7, RX: 2.8, TR: 2.4, TY: -0.65, PE: 6.2, PT: 4.6, SLAB: 0.75, WX: 11.6, BACK: 31, LW: -11, CEIL: 19.5, Z0: -170, Z1: 92, TZ0: -520, TZ1: 260, R3: -6.5, STOP: 52 };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

export async function station973(scene) {
  const g = new THREE.Group(); scene.add(g);
  const roof = new THREE.Group(); g.add(roof);       // hidden in the top-down shots
  const gapWall = new THREE.Group(); g.add(gapWall); // a solid wall flush under the edge: only in "No gap?"
  const len = D.TZ1 - D.TZ0, mz = (D.TZ0 + D.TZ1) / 2, pl = D.Z1 - D.Z0, pz = (D.Z0 + D.Z1) / 2;
  const conc = surf('concrete', '#9b9186', { roughness: 0.92 }), concD = surf('concrete', '#6f665e', { roughness: 0.95 }), wallC = surf('concrete', '#82766a', { roughness: 0.9 });
  const tile = surf('tile', '#f0e8da', { roughness: 0.35 }), floor = surf('tile', '#ada193', { roughness: 0.55 });
  const teal = paint('#128a78', { roughness: 0.35 }), green = paint('#1c7a4c', { roughness: 0.45, metalness: 0.1 }), tie = surf('plank', '#6b3f24', { roughness: 0.9 }), steel = paint('#c3b7a6', { roughness: 0.28, metalness: 0.8 }), rust = paint('#6a3a22', { roughness: 0.7, metalness: 0.4 });
  const yel = paint('#d08600', { roughness: 0.5 }), dark = paint('#3a2d25', { roughness: 0.9 }), black = paint('#191310', { roughness: 0.9 }), beam = paint('#5c544d', { roughness: 0.8 });
  const b = new Batch();
  // track bed, the trough between the rails
  const bw = D.WX - D.TR + 0.2, lw = D.LW + D.TR;
  b.box(conc, bw, 1, len, D.TR + bw / 2, -0.5, mz, { r: 0.02 });
  b.box(conc, -lw, 1, len, (D.LW - D.TR) / 2, -0.5, mz, { r: 0.02 });
  b.box(concD, D.TR * 2 + 0.2, 0.5, len, 0, D.TY - 0.25, mz, { r: 0.01 });
  // puddles and grates in the trough, oil stains on the bed
  const wet = new THREE.MeshStandardMaterial({ color: '#2a1d14', roughness: 0.06, metalness: 0.2 });
  for (let i = 0; i < 26; i++) { const z = -160 + i * 11 + R1(i) * 6; if (Math.abs(z - 2) < 8) continue; const m = new THREE.Mesh(new THREE.CircleGeometry(0.7 + R1(i + 5) * 0.7, 24), wet); m.rotation.x = -Math.PI / 2; m.scale.y = 1.6 + R1(i + 9); m.position.set((R1(i + 3) - 0.5) * 1.2, D.TY + 0.012, z); m.receiveShadow = true; g.add(m); }
  const stain = new THREE.MeshStandardMaterial({ color: '#4b3a2c', roughness: 0.8, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.3 + R1(i + 50) * 0.5, 14), stain); m.rotation.x = -Math.PI / 2; m.rotation.z = R1(i) * 6; m.scale.x = 0.5; m.position.set(R1(i + 70) < 0.5 ? 4 + R1(i + 8) * 6.5 : -10 + R1(i + 8) * 6, 0.012 + i * 0.0001, -120 + R1(i + 30) * 210); m.userData.noAO = true; g.add(m); }
  // litter on the bed (cups, papers, a newspaper): a lived-in station
  for (let i = 0; i < 46; i++) { const x = R1(i + 12) < 0.6 ? 7 + R1(i) * 4 : -10 + R1(i) * 2.5, z = -110 + R1(i + 21) * 190; if (Math.abs(z - 2) < 9 && x > 0) continue; if (i % 3 === 0) b.cyl(paint(['#d8452f', '#f2e6d0', '#3f7fbf'][i % 9 / 3 | 0]), 0.22, 0.16, 0.5, x, 0.18, z, { rx: Math.PI / 2, ry: R1(i + 3) * 6 }); else b.box(paint(['#f0e3c8', '#d9c39a', '#c9553a'][i % 3]), 0.7, 0.03, 0.5, x, 0.03, z, { ry: R1(i + 4) * 6, r: 0.01 }); }
  // rails: foot, web, head; short ties under each; clips
  for (const s of [-1, 1]) { const x = s * D.RX;
    b.box(rust, 0.62, 0.1, len, x, 0.36, mz, { r: 0.02 }); b.box(rust, 0.14, 0.26, len, x, 0.48, mz, { r: 0.02 }); b.box(steel, 0.32, 0.16, len, x, D.RT - 0.08, mz, { r: 0.05 });
    for (let z = -238.7; z < 130; z += 2.6) b.box(tie, 1.04, 0.36, 1.1, s * (D.TR + 0.49), 0.16, z, { r: 0.05 }); }
  // platform slab, the under-platform wall and fill, end walls
  const PM = D.PT - D.SLAB / 2;
  b.box(conc, D.BACK - D.PE, D.SLAB - 0.06, pl, (D.PE + D.BACK) / 2, PM - 0.03, pz, { r: 0.04 });
  b.box(floor, D.BACK - D.PE - 2.2, 0.06, pl, (D.PE + 2.2 + D.BACK) / 2, D.PT - 0.03, pz, { r: 0.01 });
  b.box(paint('#e9dcc4', { roughness: 0.7 }), 0.5, 0.07, pl, D.PE + 0.25, D.PT - 0.035, pz, { r: 0.02 });
  b.box(yel, 1.7, 0.09, pl, D.PE + 1.35, D.PT - 0.02, pz, { r: 0.02 });
  b.box(wallC, 1, D.PT - D.SLAB, len, D.WX + 0.5, (D.PT - D.SLAB) / 2, mz, { r: 0.02 });
  for (let z = D.Z0 + 6; z < D.Z1; z += 13) b.box(concD, 0.5, D.PT - D.SLAB, 0.9, D.WX - 0.1, (D.PT - D.SLAB) / 2, z, { r: 0.05 });
  // yellow tactile domes
  { const n = Math.floor(110 / 0.42), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 0.07, 8), yel, n * 4), M = new THREE.Matrix4(); let k = 0; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) im.setMatrixAt(k++, M.makeTranslation(D.PE + 0.75 + j * 0.4, D.PT + 0.05, -35 + i * 0.42)); im.receiveShadow = true; im.frustumCulled = false; g.add(im); }
  // walls: the back wall and the advert wall, with a teal mosaic band
  const H = D.CEIL - D.PT;
  const bx = new Batch();
  bx.box(tile, 1, H, pl, D.BACK + 0.5, D.PT + H / 2, pz, { r: 0.02 }); bx.box(teal, 1.1, 1.0, pl, D.BACK + 0.45, D.PT + H * 0.72, pz, { r: 0.03 }); bx.box(teal, 1.1, 0.6, pl, D.BACK + 0.45, D.PT + 0.3, pz, { r: 0.03 });
  bx.box(tile, 1, D.CEIL, pl, D.LW - 0.5, D.CEIL / 2, pz, { r: 0.02 }); bx.box(teal, 1.1, 1.0, pl, D.LW - 0.45, 13.5, pz, { r: 0.03 }); bx.box(wallC, 1.1, 2.8, pl, D.LW - 0.42, 1.4, pz, { r: 0.03 });
  bx.box(tile, D.BACK - D.PE - 2, H, 1, (D.PE + 2 + D.BACK) / 2, D.PT + H / 2, D.Z1 + 0.5, { r: 0.02 }); bx.box(tile, D.BACK - D.PE - 2, H, 1, (D.PE + 2 + D.BACK) / 2, D.PT + H / 2, D.Z0 - 0.5, { r: 0.02 });
  // tunnels beyond both ends: brown walls and ribs
  for (const [a, c] of [[D.TZ0, D.Z0], [D.Z1, D.TZ1]]) { const l = c - a, m = (a + c) / 2; bx.box(wallC, 1, D.CEIL, l, D.LW - 0.5, D.CEIL / 2, m, { r: 0.02 }); bx.box(wallC, 1, D.CEIL, l, D.PE + 2, D.CEIL / 2, m, { r: 0.02 });
    for (let z = a + 6; z < c; z += 14) { bx.box(concD, 0.9, D.CEIL, 1.2, D.LW + 0.3, D.CEIL / 2, z); bx.box(concD, 0.9, D.CEIL, 1.2, D.PE + 1.4, D.CEIL / 2, z); } }
  const wg = bx.done(); wg.traverse((o) => { o.castShadow = false; }); g.add(wg);
  // columns: green I-beams with riveted bases
  for (let z = D.Z0 + 10; z < D.Z1 - 4; z += 15) { const x = 13.2; b.box(green, 1.5, H, 0.28, x, D.PT + H / 2, z - 0.62); b.box(green, 1.5, H, 0.28, x, D.PT + H / 2, z + 0.62); b.box(green, 0.3, H, 1.2, x, D.PT + H / 2, z); b.box(green, 2.2, 0.5, 2.0, x, D.PT + 0.25, z); b.box(green, 1.9, 0.3, 1.7, x, D.PT + 3.6, z); b.box(green, 2.6, 0.7, 2.2, x, D.CEIL - 0.6, z); }
  // third rail: insulators, the rail, brackets, the wooden cover board
  const r3m = new THREE.MeshStandardMaterial({ color: '#8d7c6c', roughness: 0.35, metalness: 0.6, emissive: new THREE.Color('#ff1a04'), emissiveIntensity: 0 });
  const r3b = new Batch(); r3b.box(r3m, 0.62, 0.16, len, D.R3, 1.52, mz, { r: 0.05 }); r3b.box(r3m, 0.2, 0.5, len, D.R3, 1.22, mz, { r: 0.03 }); r3b.box(r3m, 0.7, 0.14, len, D.R3, 0.95, mz, { r: 0.04 });
  const r3 = r3b.done(new THREE.Group()); g.add(r3);
  const cover = new THREE.Group(); { const c = new Batch(), wd = surf('plank', '#d79a50', { roughness: 0.7 }); for (let z = -230; z < 130; z += 10) c.box(wd, 1.9, 0.24, 9.9, D.R3 + 0.1, 2.35, z, { r: 0.05 }); for (let z = -230; z < 130; z += 10) c.box(wd, 0.2, 0.55, 9.9, D.R3 + 1.0, 2.1, z, { r: 0.04 }); c.done(cover); g.add(cover); }
  const porc = paint('#eadfc8', { roughness: 0.3 });
  for (let z = -230; z < 130; z += 10) { b.box(porc, 0.5, 1.8, 0.55, D.R3 - 1.15, 0.9, z + 5, { r: 0.15 }); b.box(dark, 1.3, 0.16, 0.4, D.R3 - 0.6, 2.18, z + 5); b.cyl(porc, 0.28, 0.4, 0.9, D.R3, 0.45, z + 5); }
  b.done(g);
  // the solid wall right under the edge (no gap)
  { const c = new Batch(); c.box(wallC, 0.5, D.PT - D.SLAB, 120, D.PE + 0.75, (D.PT - D.SLAB) / 2, 0, { r: 0.02 }); for (let z = -56; z < 60; z += 7) c.box(concD, 0.3, D.PT - D.SLAB - 0.2, 1, D.PE + 0.5, (D.PT - D.SLAB) / 2, z, { r: 0.05 }); c.done(gapWall); gapWall.visible = false; }
  // the ceiling: slab, beams, warm tubes, pipes
  const tube = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: new THREE.Color('#ffd9a4'), emissiveIntensity: 3.0 });
  { const c = new Batch(); c.box(beam, D.BACK - D.LW + 2, 1, len, (D.BACK + D.LW) / 2, D.CEIL + 0.5, mz); for (let z = D.TZ0; z < D.TZ1; z += 7.5) c.box(beam, D.BACK - D.LW, 1.3, 0.9, (D.BACK + D.LW) / 2, D.CEIL - 0.6, z);
    for (const x of [8.2, 20, -8.5]) for (let z = D.Z0 + 4; z < D.Z1; z += 11) { c.box(beam, 1.1, 0.3, 7.4, x, D.CEIL - 1.75, z); c.cyl(tube, 0.2, 0.2, 7, x, D.CEIL - 2.05, z, { rx: Math.PI / 2 }); }
    for (const [x, y, r] of [[-9.8, 16.5, 0.28], [-9.8, 15.5, 0.2], [24, 18.2, 0.35]]) c.cyl(rust, r, r, len, x, y, mz, { rx: Math.PI / 2 });
    // tunnel bulbs
    for (let z = D.TZ0 + 10; z < D.Z0; z += 24) c.cyl(tube, 0.35, 0.35, 0.6, D.LW + 0.9, 13, z); for (let z = D.Z1 + 14; z < D.TZ1; z += 24) c.cyl(tube, 0.35, 0.35, 0.6, D.LW + 0.9, 13, z);
    c.done(roof); roof.traverse((o) => { o.castShadow = false; }); }
  // adverts, name signs, easter eggs on the -x wall; name tablets on the back wall
  const plane = (tx, w, h, x, y, z, ry, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, emissive: o.glow ? new THREE.Color('#ffffff') : new THREE.Color(0), emissiveMap: o.glow ? tx : null, emissiveIntensity: o.glow || 0 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m; };
  const frame = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, h + 0.5, w + 0.5), black); m.position.set(x, y, z); g.add(m); };
  const ad = (bg, fg, t1, t2, f) => cv(512, 768, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); f && f(x, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.font = '900 84px ITTInter,sans-serif'; x.fillText(t1, w / 2, 130); x.font = '900 44px ITTInter,sans-serif'; x.fillText(t2, w / 2, h - 60); });
  const ads = [
    ad('#e2472f', '#fff3d8', 'FIZZ!', 'NEW ORANGE SODA', (x) => { x.fillStyle = '#ffb62e'; x.beginPath(); x.roundRect(176, 220, 160, 380, 40); x.fill(); x.fillStyle = '#fff3d8'; x.beginPath(); x.arc(256, 400, 60, 0, 7); x.fill(); }),
    ad('#1f5f8b', '#ffe0a0', 'SUNSET', 'TAKE THE BEACH LINE', (x) => { x.fillStyle = '#ff9d3c'; x.beginPath(); x.arc(256, 440, 130, 0, 7); x.fill(); x.fillStyle = '#123c5c'; x.fillRect(0, 470, 512, 110); x.fillStyle = '#ffcf7a'; for (let i = 0; i < 5; i++) x.fillRect(156 + i * 14, 486 + i * 18, 200 - i * 28, 7); }),
    ad('#f3b53a', '#4a2410', 'PIZZA', 'ONE SLICE  $1', (x) => { x.fillStyle = '#c9752b'; x.beginPath(); x.moveTo(256, 620); x.lineTo(110, 250); x.lineTo(402, 250); x.fill(); x.fillStyle = '#ffdf7a'; x.beginPath(); x.moveTo(256, 590); x.lineTo(140, 285); x.lineTo(372, 285); x.fill(); x.fillStyle = '#c73a22'; for (const [a, c] of [[220, 340], [300, 350], [256, 440], [262, 520]]) { x.beginPath(); x.arc(a, c, 30, 0, 7); x.fill(); } }),
    ad('#2c7a58', '#fff3d8', 'MIND', 'THE GAP YEAR', (x) => { x.fillStyle = '#ffd166'; x.fillRect(120, 250, 272, 340); x.fillStyle = '#d9532c'; x.fillRect(150, 300, 212, 40); x.fillRect(150, 370, 150, 28); x.fillRect(150, 420, 180, 28); }),
  ];
  const tl = new THREE.TextureLoader(); const egg = await Promise.all(['llamacorn', 'roblox_song'].map((n) => tl.loadAsync(`/web/assets/eggs/${n}.jpg`))); egg.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; });
  const tftv = cv(512, 512, (x) => { x.fillStyle = '#ff3b5c'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff'; x.font = '900 104px ITTInter,sans-serif'; x.textAlign = 'center'; x.fillText('TOY FAN', 256, 240); x.fillText('TV', 256, 360); });
  let k = 0; for (let z = -160; z < D.Z1 - 4; z += 8.5) { const q = k % 7, sq = q === 2 || q === 5 || q === 6, w = sq ? 5 : 4.6, h = sq ? 5 : 6.9; frame(w, h, D.LW + 0.14, 8.6, z); plane(q === 2 ? egg[0] : q === 5 ? egg[1] : q === 6 ? tftv : ads[[0, 1, 0, 2, 3][q]], w, h, D.LW + 0.29, 8.6, z, Math.PI / 2, { glow: 0.25 }); k++; }
  const name = cv(1024, 256, (x) => { x.fillStyle = '#17110d'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#fff0d8'; x.fillRect(0, 16, 1024, 8); x.font = '900 120px ITTInter,sans-serif'; x.textAlign = 'center'; x.fillText('Toy Fan St', 512, 175); });
  for (let z = -140; z < D.Z1; z += 34) { plane(name, 11, 2.75, D.BACK - 0.2, D.PT + 7, z, -Math.PI / 2, { glow: 0.15 }); plane(ads[(Math.abs(z) / 34 | 0) % 4], 4.4, 6.6, D.BACK - 0.2, D.PT + 4.6, z + 14, -Math.PI / 2, { glow: 0.2 }); }
  for (const z of [-62, -2, 58]) { const s = cv(1024, 256, (x) => { x.fillStyle = '#15110e'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#e0413a'; x.beginPath(); x.arc(140, 128, 84, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 120px ITTInter,sans-serif'; x.textAlign = 'center'; x.fillText('6', 140, 172); x.textAlign = 'left'; x.font = '900 88px ITTInter,sans-serif'; x.fillText('Uptown & Sunset', 260, 158); });
    for (const ry of [0, Math.PI]) { const m = plane(s, 9, 2.25, 20, 14.6, z + (ry ? -0.16 : 0.16), ry, { glow: 0.3 }); roof.add(m); } const bk = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.45, 0.28), black); bk.position.set(20, 14.6, z); roof.add(bk); }
  // platform furniture
  await loadPF(['station-bench-5f56b4', 'metal-trash-can-f57043', 'fire-extinguisher-74d502', 'soda-vending-machine-4a5347']).catch((e) => console.warn('ep973 pf', String(e)));
  const P = (id, x, z, ry, s = 1) => { try { const m = pf(id, { x, y: D.PT, z, ry, s }); g.add(m); return m; } catch (e) { console.warn('pf', id); } };
  for (let z = -128; z < 90; z += 30) { P('station-bench-5f56b4', 28.6, z, -Math.PI / 2, 1.25); P('metal-trash-can-f57043', 15.6, z + 13, 0.3, 1.05); P('soda-vending-machine-4a5347', 28.4, z + 8.5, -Math.PI / 2, 1.0); }
  // lamps that light: warm, no shadows
  const lamps = []; for (const [x, z] of [[14, -70], [14, -34], [14, 0], [14, 34], [12, 68], [-5, -50], [-5, -10], [-5, 30], [0, 66]]) { const l = new THREE.PointLight('#ffcc94', 150, 60, 1.5); l.position.set(x, 14.5, z); scene.add(l); lamps.push(l); }
  return { g, roof, gapWall, r3, r3m, cover, lamps, tube, D };
}

// hatched section faces at a z plane: the ground + platform (amber), the car floor and walls (blue)
export function sections973(scene) {
  const hatch = (bg, fg, slope, step = 64, lw = 7) => { const t = cv(128, 128, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 128, 128); x.strokeStyle = fg; x.lineWidth = lw; for (let i = -2; i < 5; i++) { x.beginPath(); if (slope > 0) { x.moveTo(i * step, 128); x.lineTo(i * step + 128, 0); } else { x.moveTo(i * step, 0); x.lineTo(i * step + 128, 128); } x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.45, 0.45); return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: true }); };
  const amber = hatch('#e3b273', '#b8702c', 1), blue = hatch('#9fc3d6', '#4d8fb5', -1);
  const G = new THREE.Group(); G.visible = false; scene.add(G);
  const sh = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const add = (pts, m, par) => { const me = new THREE.Mesh(new THREE.ShapeGeometry(sh(pts)), m); me.userData.noAO = par === G; par.add(me); return me; };
  add([[-60, -50], [60, -50], [60, D.PT], [D.PE, D.PT], [D.PE, D.PT - D.SLAB], [D.WX, D.PT - D.SLAB], [D.WX, 0], [D.TR, 0], [D.TR, D.TY], [-D.TR, D.TY], [-D.TR, 0], [D.LW, 0], [D.LW, D.CEIL], [-60, D.CEIL]], amber, G);
  const C = new THREE.Group(); G.add(C); const w = 5.15;
  add([[-w, 4.1], [w, 4.1], [w, 11.5], [w - 0.4, 11.5], [w - 0.4, 5.1], [-w + 0.4, 5.1], [-w + 0.4, 11.5], [-w, 11.5]], blue, C);
  const U = new THREE.Group(); G.add(U); add([[-2.0, 1.42], [2.0, 1.42], [2.0, 4.1], [-2.0, 4.1]], blue, U);
  return { G, C, U };
}

export async function train973(scene, n = 4) {
  const gl = await new GLTFLoader().loadAsync('/web/assets/models/sf973_r62a/model.glb');
  const m = gl.scene; m.updateMatrixWorld(true);
  const warm = { SubwayBody_Rough: '#cdbfae', SubwayBody_Refl: '#d8cab8', metal_rough: '#c9bba8', Metal_refl: '#bfae9a', Subway_Roof: '#8e8274' };
  m.traverse((o) => { if (!o.isMesh) return; const nm = o.material.name; o.castShadow = /Body|Roof|Undercarriage|Wheel|DarkMetal/.test(nm); o.receiveShadow = true; const M = o.material;
    if (warm[nm]) { M.color.set(warm[nm]); M.metalness = 0.55; M.roughness = Math.max(0.32, M.roughness); M.side = THREE.DoubleSide; }
    if (nm === 'Undercarriage' || nm === 'Wheel' || nm === 'DarkMetal') { M.color.set(nm === 'Wheel' ? '#5c4a3c' : '#3c3029'); M.metalness = 0.5; M.roughness = 0.6; }
    if (nm === 'Light') { M.emissive = new THREE.Color('#ffc887'); M.emissiveIntensity = 2.2; }
    if (nm === 'WhiteLgt') { M.emissive = new THREE.Color('#ffd9a0'); M.emissiveIntensity = 6; }
    if (nm === 'RedLgt') { M.color.set('#a01510'); M.emissive = new THREE.Color('#ff2410'); M.emissiveIntensity = 0.8; }
    if (nm === 'GreyBox') { M.metalness = 0.3; M.roughness = 0.6; M.color.set('#6b5a4c'); }
    if (nm === 'Glass') { M.color.set('#4a3018'); M.opacity = 0.35; M.depthWrite = false; } });
  const box = new THREE.Box3().setFromObject(m), sz = box.getSize(v3()), c = box.getCenter(v3());
  const holder = new THREE.Group(); const s = 10.55 / Math.min(sz.x, sz.z); // body width
  const inner = new THREE.Group(); inner.add(m); m.position.sub(v3(c.x, box.min.y, c.z)); inner.scale.setScalar(s); if (sz.x > sz.z) inner.rotation.y = Math.PI / 2; holder.add(inner);
  const L = Math.max(sz.x, sz.z) * s;
  const T = new THREE.Group(); scene.add(T);
  for (let i = 0; i < n; i++) { const car = holder.clone(true); car.position.set(0, D.RT - 0.02, -L / 2 - i * L); T.add(car); }
  // the cab front: the route bullet, headlight glows, two warm spots
  const bt = cv(256, 256, (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = '#d8342a'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 190px ITTInter,sans-serif'; x.textAlign = 'center'; x.fillText('6', 128, 196); });
  const glowT = cv(256, 256, (x) => { const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.12, 'rgba(255,214,140,0.75)'); gr.addColorStop(0.4, 'rgba(255,170,70,0.2)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); });
  const glows = [-1, 1].map((k) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color(1.4, 1.2, 0.95) })); sp.userData.noAO = true; sp.position.set(k * 3.0, 6.0, 0.6); sp.scale.set(5, 5, 1); T.add(sp); return sp; });
  const spot = new THREE.SpotLight('#ffcf8c', 0, 190, 0.42, 0.7, 1.3); spot.position.set(0, 6, -1); spot.target.position.set(0, 0, 40); T.add(spot, spot.target);
  // a plain roof plate for the top-down shot (the corrugated roof aliases from that height)
  const plate = new THREE.Group(); for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.5, L - 3), new THREE.MeshStandardMaterial({ color: '#b9ad9e', roughness: 0.75 })); p.position.set(0, sz.y * s + D.RT + 0.1, -L / 2 - i * L); p.castShadow = true; plate.add(p); for (let k = -2; k <= 2; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 5), new THREE.MeshStandardMaterial({ color: '#8c8072', roughness: 0.8 })); v.position.set(0, sz.y * s + D.RT + 0.5, -L / 2 - i * L + k * 11); v.castShadow = true; plate.add(v); } } plate.visible = false; T.add(plate);
  return { plate, T, L, s, glows, spot, bt, sz, height: sz.y * s };
}
