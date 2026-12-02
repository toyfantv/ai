// ep806 (UNH-017 "A Pigeon Owes Me Twelve Dollars"): the props and sets built in code. Units are studs (3.4 a metre, a person
// ~5.1). The glass office tower in a cloud (curtain-wall shader-free canvas facade, a stone plinth on the sea, the brass
// PIGEON & SONS plaque), the lobby (marble floor, the letters, the desk is Polyfork), the boardroom on the top floor (a long
// walnut table, a window wall of breakable panes, double doors that burst), the IOU, the pigeon's tie, reading glasses on a
// chain, a diary, breadcrumbs, a white flag, banknotes, a sprite cloud, flying paper, and instanced sparks / shards (pure in t).
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';

export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const ctex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
export const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = null) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; };

// ---------------- textures ----------------
// one floor of curtain wall: 4 panes wide, blue sky glass with a gradient, dark mullions, a spandrel band
export const facadeTex = (cols = 4) => ctex(512, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9cc8e6'); g.addColorStop(0.55, '#5f93bd'); g.addColorStop(1, '#3e6f98');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.04 + R(i) * 0.08})`; x.beginPath(); const a = R(i + 3) * w; x.moveTo(a, 0); x.lineTo(a + 60, 0); x.lineTo(a - 40, h); x.lineTo(a - 100, h); x.fill(); }
  x.fillStyle = '#2b3440'; x.fillRect(0, h * 0.82, w, h * 0.18);           // the spandrel (floor slab)
  x.fillStyle = '#c9d3dc'; x.fillRect(0, h * 0.82, w, 6);
  x.fillStyle = '#26303a'; for (let i = 0; i <= cols; i++) x.fillRect(i * w / cols - 5, 0, 10, h);
}, [1, 1]);
export const marbleTex = () => ctex(512, 512, (x, w, h) => { x.fillStyle = '#ece6dc'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${150 + R(i) * 40 | 0},${140 + R(i) * 40 | 0},${130 + R(i) * 30 | 0},${0.25 + R(i + 1) * 0.3})`; x.lineWidth = 1 + R(i + 2) * 2.5;
    x.beginPath(); let px = R(i + 3) * w, py = 0; x.moveTo(px, py); for (let k = 0; k < 12; k++) { px += (R(i * 13 + k) - 0.5) * 70; py += h / 12; x.lineTo(px, py); } x.stroke(); }
  x.strokeStyle = 'rgba(120,110,100,0.5)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); }, [6, 6]);
export const walnutTex = () => ctex(1024, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a3420'); g.addColorStop(1, '#3d2214'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${30 + R(i) * 40 | 0},${15 + R(i) * 20 | 0},8,${0.2 + R(i + 1) * 0.3})`; x.lineWidth = 1 + R(i + 2) * 3; x.beginPath(); const y = R(i + 3) * h; x.moveTo(0, y);
    for (let k = 1; k <= 16; k++) x.lineTo(k * w / 16, y + Math.sin(k * 0.7 + i) * 6 * R(i + 5)); x.stroke(); } }, [1, 1]);
export const carpetTex = () => ctex(256, 256, (x, w, h) => { x.fillStyle = '#3a4656'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const g = R(i) * 30 | 0; x.fillStyle = `rgba(${50 + g},${60 + g},${75 + g},0.5)`; x.fillRect(R(i + 1) * w, R(i + 2) * h, 2, 2); } }, [10, 10]);
export function textTex(lines, { w = 1024, h = 256, bg = '#c99a3a', ink = '#3b2608', font = 'ITTInter', weight = 900, size = 120, border = null, sub = null } = {}) {
  return ctex(w, h, (x) => {
    if (bg) { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, bg); g.addColorStop(0.5, '#f1d58a'); g.addColorStop(1, bg); x.fillStyle = typeof bg === 'string' && bg.startsWith('#c9') ? g : bg; x.fillRect(0, 0, w, h); }
    if (border) { x.strokeStyle = border; x.lineWidth = 14; x.strokeRect(14, 14, w - 28, h - 28); }
    x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = Array.isArray(lines) ? lines : [lines];
    L.forEach((s, i) => { x.font = `${weight} ${i && sub ? sub : size}px ${font}`; x.fillText(s, w / 2, h / 2 + (i - (L.length - 1) / 2) * size * 1.1); });
  });
}

// ---------------- the tower ----------------
// a glass box tower on a stone plinth; .floorY(i), .H; the boardroom's window wall is left open at the top floor on +x
export function tower({ W = 64, floors = 40, fh = 12, plinthR = 74, plinthH = 6 } = {}) {
  const g = new THREE.Group(); const H = floors * fh;
  const ft = facadeTex(4); ft.repeat.set(W / 16, floors);
  const glass = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.12, metalness: 0.55, envMapIntensity: 1.3, color: '#ffffff' });
  const shell = new THREE.Group(); g.add(shell); g.shell = shell;
  // four faces as planes so the +x face can skip the top floor (the boardroom's own window wall stands there)
  const face = (ax, s, h0, h1) => { const pg = new THREE.PlaneGeometry(W, h1 - h0); const t2 = ft.clone(); t2.needsUpdate = true; t2.repeat.set(W / 16, (h1 - h0) / fh);
    const m = new THREE.Mesh(pg, glass.clone()); m.material.map = t2; const y = plinthH + (h0 + h1) / 2;
    if (ax === 'x') { m.position.set(s * W / 2, y, 0); m.rotation.y = s * Math.PI / 2; } else { m.position.set(0, y, s * W / 2); m.rotation.y = s > 0 ? 0 : Math.PI; }
    m.castShadow = m.receiveShadow = true; shell.add(m); return m; };
  face('x', 1, 0, H - fh); face('x', -1, 0, H); face('z', 1, fh * 1.6, H); face('z', -1, 0, H);
  g.boardFace = face('x', 1, H - fh, H);     // hidden while the boardroom set is in use
  // the lobby storey on +z: a tall glazed entrance under a stone canopy
  const stone = std('#d8d0c2', { roughness: 0.7 }), dark = std('#20262d', { roughness: 0.4, metalness: 0.5 });
  const lob = new THREE.Mesh(new THREE.PlaneGeometry(W, fh * 1.6), new THREE.MeshStandardMaterial({ color: '#9fc0d4', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.55 }));
  lob.position.set(0, plinthH + fh * 0.8, W / 2); shell.add(lob); g.lobbyGlass = lob;
  for (let i = 0; i <= 6; i++) box(0.7, fh * 1.6, 0.7, dark, -W / 2 + i * W / 6, plinthH + fh * 0.8, W / 2 + 0.2, shell);
  box(W + 8, 1.6, 12, stone, 0, plinthH + fh * 1.6 + 0.8, W / 2 + 5, shell);            // the canopy
  box(W + 2, 1.2, W + 2, std('#cfd6dc', { metalness: 0.4, roughness: 0.4 }), 0, plinthH + H + 0.6, 0, g);   // the roof cap
  for (const [x, z] of [[-18, -14], [14, 10], [-4, 18]]) box(8, 5, 8, std('#9aa4ad'), x, plinthH + H + 3.6, z, g);   // plant boxes on the roof
  box(1, 30, 1, std('#c8cdd2', { metalness: 0.7, roughness: 0.3 }), 10, plinthH + H + 15, -6, g);                   // the mast
  // the plinth: a round stone island with steps down to the sea
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(plinthR, plinthR + 6, plinthH + 20, 64), std('#bfb5a4', { roughness: 0.85 })); pl.position.y = (plinthH - 20) / 2; pl.receiveShadow = true; g.add(pl);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(plinthR - 0.5, plinthR - 0.5, 0.4, 64), new THREE.MeshStandardMaterial({ map: marbleTex(), roughness: 0.5 })); top.position.y = plinthH; top.receiveShadow = true; g.add(top);
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(plinthR + 2 + k * 3, plinthR + 2 + k * 3, 1.5, 64, 1, true), stone); s.position.y = plinthH - 1.5 * (k + 1) + 0.75; g.add(s); }
  // the brass plaque beside the door
  const pq = new THREE.Mesh(new THREE.BoxGeometry(9, 4.2, 0.4), [dark, dark, dark, dark, new THREE.MeshStandardMaterial({ map: textTex(['PIGEON & SONS', 'HOLDINGS  ·  EST. 1997'], { w: 1024, h: 480, size: 132, sub: 54, border: '#7a5a1c' }), metalness: 0.75, roughness: 0.3 }), dark]);
  pq.position.set(-W / 2 + 14, plinthH + 6.2, W / 2 + 0.6); shell.add(pq); g.plaque = pq;
  g.H = H; g.W = W; g.fh = fh; g.base = plinthH;
  return shadow(g);
}

// a cloud of soft sprites round a column (the tower's upper storeys), and a cap
const puffTex = (() => { let T = null; return () => T || (T = ctex(256, 256, (c, w) => { c.clearRect(0, 0, w, w);
  for (let i = 0; i < 24; i++) { const x = w * (0.32 + 0.36 * R(i)), y = w * (0.36 + 0.3 * R(i + 9)), r = w * (0.1 + 0.13 * R(i + 3)), gr = c.createRadialGradient(x, y - r * 0.2, 0, x, y, r), v = Math.round(232 + 23 * R(i + 5));
    gr.addColorStop(0, `rgba(${v},${v},${v + 2 > 255 ? 255 : v + 2},0.9)`); gr.addColorStop(0.65, `rgba(${v - 18},${v - 12},${v},0.45)`); gr.addColorStop(1, 'rgba(200,210,225,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } })); })();
export function cloudMass({ y0 = 300, y1 = 560, r0 = 40, r1 = 260, n = 260, seed = 3, size = [60, 160] } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const a = R(i + seed) * 6.283, u = R(i + seed + 1), y = lerp(y0, y1, u), bulge = Math.sin(u * Math.PI);
    const d = lerp(r0, r1, Math.pow(R(i + seed + 2), 0.7)) * (0.55 + 0.45 * bulge), s = lerp(size[0], size[1], R(i + seed + 3)) * (0.7 + 0.5 * bulge);
    const m = new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color().setHSL(0.58, 0.18, 0.9 + R(i) * 0.1), transparent: true, depthWrite: false, fog: true, opacity: 0.92 });
    const sp = new THREE.Sprite(m); sp.position.set(Math.cos(a) * d, y, Math.sin(a) * d); sp.scale.set(s * 1.5, s, 1); sp.userData.noAO = true; g.add(sp); }
  return g;
}

// ---------------- the lobby (inside the tower's base), origin = the floor centre ----------------
export function lobby(W = 62, H = 19) {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({ map: marbleTex(), roughness: 0.25, metalness: 0.05 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const wall = std('#e9e3d8', { roughness: 0.75 }), wood = new THREE.MeshStandardMaterial({ map: walnutTex(), roughness: 0.5 });
  box(W, H, 1, wall, 0, H / 2, -W / 2, g); box(1, H, W, wall, -W / 2, H / 2, 0, g); box(1, H, W, wall, W / 2, H / 2, 0, g);
  box(W, 1, W, std('#f4f1ea'), 0, H + 0.5, 0, g).castShadow = false;
  // the feature wall behind the desk: walnut slats and the gold letters
  const fw = box(36, 13, 0.6, wood, 0, 8, -W / 2 + 0.8, g);
  const lt = new THREE.Mesh(new THREE.PlaneGeometry(28, 4.2), new THREE.MeshStandardMaterial({ map: textTex('PIGEON & SONS', { w: 1400, h: 210, bg: null, ink: '#e6c068', size: 150 }), transparent: true, metalness: 0.8, roughness: 0.25, emissive: '#5a4210', emissiveIntensity: 0.4 }));
  lt.position.set(0, 11, -W / 2 + 1.2); g.add(lt);
  // a pigeon emblem (a white bird silhouette) under the letters
  const em = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), std('#e6c068', { metalness: 0.8, roughness: 0.3 })); em.position.set(0, 6.4, -W / 2 + 1.15); g.add(em);
  // pendant lights
  for (const x of [-9, 0, 9]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 12), new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffe2a8', emissiveIntensity: 2.2 })); l.position.set(x, H - 4, -14); g.add(l); box(0.08, 3.4, 0.08, std('#333'), x, H - 1.9, -14, g); }
  return shadow(g);
}

// ---------------- the boardroom (top floor), origin = the floor centre, window wall at +x ----------------
export function boardroom({ W = 64, D = 44, H = 12, tableL = 40, tableW = 9, tableH = 2.7, cols = 4 } = {}) {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const wall = std('#d9d3c9', { roughness: 0.8 }), wood = new THREE.MeshStandardMaterial({ map: walnutTex(), roughness: 0.35, metalness: 0.05 });
  box(W, H, 1, wall, 0, H / 2, -D / 2, g); box(W, H, 1, wall, 0, H / 2, D / 2, g);
  // the back wall at -x with the double doorway (6 wide, 9 high)
  box(1, H, (D - 6) / 2, wall, -W / 2, H / 2, -(D + 6) / 4, g); box(1, H, (D - 6) / 2, wall, -W / 2, H / 2, (D + 6) / 4, g); box(1, H - 9, 6, wall, -W / 2, 9 + (H - 9) / 2, 0, g);
  const ceil = box(W, 0.6, D, std('#efece6'), 0, H + 0.3, 0, g); ceil.castShadow = false;
  // the doors: two leaves hinged at the jambs (pivot groups), .leaves[i].rotation.y opens them
  g.leaves = [];
  for (const s of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(-W / 2, 0, s * 3); g.add(pv); const lf = box(0.5, 9, 3, wood, 0, 4.5, -s * 1.5, pv); lf.userData.s = s;
    const kn = box(0.5, 0.25, 0.25, std('#c9a24a', { metalness: 0.9, roughness: 0.25 }), 0.4, 4.4, -s * 2.6, pv); pv.leaf = lf; g.leaves.push(pv); }
  // the window wall: panes in a grid (each a box), mullions; .panes for the break
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.04, metalness: 0.0, transmission: 0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  const frame = std('#2a3038', { metalness: 0.6, roughness: 0.4 });
  g.panes = []; const pw = D / cols;
  for (let i = 0; i < cols; i++) { const z = -D / 2 + pw * (i + 0.5); const p = box(0.15, H - 1.2, pw - 0.4, glass, W / 2, H / 2 + 0.2, z, g); p.castShadow = false; p.userData.noAO = true; p.userData.z = z; g.panes.push(p); }
  for (let i = 0; i <= cols; i++) box(0.4, H, 0.4, frame, W / 2, H / 2, -D / 2 + pw * i, g);
  box(0.6, 0.8, D, frame, W / 2, 0.4, 0, g); box(0.6, 0.8, D, frame, W / 2, H - 0.2, 0, g);
  // the table: a long walnut slab on two pedestals
  const top = box(tableL, 0.35, tableW, wood, 0, tableH - 0.17, 0, g); top.name = 'tableTop';
  for (const x of [-tableL * 0.3, tableL * 0.3]) box(2.2, tableH - 0.35, tableW * 0.55, std('#2a2420', { roughness: 0.6 }), x, (tableH - 0.35) / 2, 0, g);
  // a long display on the -z wall and a plant
  const scr = box(16, 7, 0.3, std('#0d1014', { roughness: 0.2, metalness: 0.4 }), 0, 6.5, -D / 2 + 0.7, g);
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(15, 6.2), new THREE.MeshBasicMaterial({ map: chartTex(), toneMapped: true })); chart.position.set(0, 6.5, -D / 2 + 0.9); g.add(chart);
  g.H = H; g.W = W; g.D = D; g.tableH = tableH; g.tableL = tableL; g.tableW = tableW;
  return shadow(g);
}
// the bar chart on the boardroom screen: BREADCRUMB REVENUE going up
const chartTex = () => ctex(1024, 420, (x, w, h) => { x.fillStyle = '#10161e'; x.fillRect(0, 0, w, h); x.fillStyle = '#e6edf5'; x.font = '900 46px ITTInter'; x.fillText('BREADCRUMB REVENUE', 40, 70);
  const vals = [0.2, 0.28, 0.35, 0.33, 0.5, 0.62, 0.8, 0.95]; vals.forEach((v, i) => { x.fillStyle = i === vals.length - 1 ? '#5be37a' : '#3c8fe0'; x.fillRect(60 + i * 115, h - 30 - v * 280, 80, v * 280); });
  x.strokeStyle = '#5be37a'; x.lineWidth = 8; x.beginPath(); vals.forEach((v, i) => { const px = 100 + i * 115, py = h - 50 - v * 280; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); });

// ---------------- small props ----------------
// the IOU: a torn notepad sheet, "IOU $12" and a bird's footprint for a signature; origin at its centre, facing +z
export function iou(w = 1.5) {
  const t = ctex(600, 420, (x, W, H) => { x.fillStyle = '#fbf7e8'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(80,140,220,0.5)'; x.lineWidth = 3; for (let y = 90; y < H; y += 52) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.strokeStyle = 'rgba(220,80,80,0.6)'; x.beginPath(); x.moveTo(70, 0); x.lineTo(70, H); x.stroke();
    x.fillStyle = '#1b2a6b'; x.font = '900 150px ITTInter'; x.textAlign = 'center'; x.fillText('IOU', W / 2 + 20, 175); x.fillStyle = '#c0161b'; x.font = '900 160px ITTInter'; x.fillText('$12', W / 2 + 20, 345);
    x.strokeStyle = '#1b2a6b'; x.lineWidth = 7; x.lineCap = 'round'; const fx = W - 90, fy = H - 60; for (const a of [-0.6, 0, 0.6]) { x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + Math.sin(a) * 40, fy - Math.cos(a) * 40); x.stroke(); } x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx, fy + 22); x.stroke();
    for (let i = 0; i < 18; i++) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(i * W / 17, 0, 10, 0, 7); x.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
  m.castShadow = true; return m;
}
// a tie (knot + blade) pointing down -y from the origin, its face to +z
export function tie(len = 0.9, colour = '#c3162b') {
  const g = new THREE.Group(), m = std(colour, { roughness: 0.55 });
  const sh = new THREE.Shape(); sh.moveTo(-0.07, 0); sh.lineTo(0.07, 0); sh.lineTo(0.15, -len * 0.85); sh.lineTo(0, -len); sh.lineTo(-0.15, -len * 0.85); sh.closePath();
  const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), m); bl.position.z = -0.02; g.add(bl);
  const kn = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), m); kn.scale.set(1.1, 0.9, 0.7); kn.position.y = 0.02; g.add(kn);
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.05), std('#ffd34d', { side: THREE.DoubleSide })); st.position.set(0, -len * (0.3 + i * 0.18), 0.025); st.rotation.z = 0.6; g.add(st); }
  return shadow(g);
}
// reading glasses with a chain round the neck (the goose's): lenses at the origin, the chain hangs below
export function glassesChain(span = 0.5) {
  const g = new THREE.Group(), gold = std('#d4ad4a', { metalness: 0.9, roughness: 0.25 });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(span * 0.22, span * 0.025, 8, 24), gold); r.position.x = s * span * 0.26; g.add(r);
    const l = new THREE.Mesh(new THREE.CircleGeometry(span * 0.21, 24), new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.35, roughness: 0.05 })); l.position.x = s * span * 0.26; g.add(l); }
  const br = new THREE.Mesh(new THREE.TorusGeometry(span * 0.06, span * 0.02, 6, 12, Math.PI), gold); br.position.y = 0.02; g.add(br);
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * Math.PI; pts.push(v3(Math.cos(a) * span * 0.55, -Math.sin(a) * span * 1.4, -Math.sin(a) * span * 0.35)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, span * 0.012, 5, false), gold));
  return g;
}
// an open diary on the desk: "3:00 PIGEON" circled
export function diary(w = 2.4) {
  const t = ctex(800, 560, (x, W, H) => { x.fillStyle = '#f6f0dc'; x.fillRect(0, 0, W, H); x.fillStyle = '#c9b48a'; x.fillRect(W / 2 - 4, 0, 8, H);
    x.strokeStyle = 'rgba(90,120,170,0.4)'; x.lineWidth = 2; for (let y = 60; y < H; y += 48) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.fillStyle = '#334'; x.font = '700 34px ITTInter'; ['9:00', '10:00', '11:00', '12:00', '1:00', '2:00'].forEach((s, i) => x.fillText(s, W / 2 + 20, 92 + i * 48));
    x.fillStyle = '#c0161b'; x.font = '900 52px ITTInter'; x.fillText('3:00', W / 2 + 20, 92 + 6 * 48 + 6); x.strokeStyle = '#c0161b'; x.lineWidth = 5; x.beginPath(); x.ellipse(W / 2 + 75, 92 + 6 * 48 - 10, 80, 40, 0, 0, 7); x.stroke();
    x.fillStyle = '#556'; x.font = '700 30px ITTInter'; ['board mtg', 'seed audit', 'lunch (bread)', 'nap'].forEach((s, i) => x.fillText(s, 30, 92 + i * 96)); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, w * 0.7), [std('#7a1f2a'), std('#7a1f2a'), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), std('#7a1f2a'), std('#7a1f2a'), std('#7a1f2a')]);
  m.castShadow = true; return m;
}
// a banknote (green), origin at its centre, flat in xz
export function note(w = 0.9) {
  const t = ctex(400, 180, (x, W, H) => { x.fillStyle = '#9bc79a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2f6b3a'; x.lineWidth = 10; x.strokeRect(10, 10, W - 20, H - 20);
    x.fillStyle = '#2f6b3a'; x.font = '900 90px ITTInter'; x.textAlign = 'center'; x.fillText('$1', W / 2, H / 2 + 30); x.beginPath(); x.arc(70, H / 2, 34, 0, 7); x.fill(); x.beginPath(); x.arc(W - 70, H / 2, 34, 0, 7); x.fill(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.45), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 })); m.castShadow = true; return m;
}
// a breadcrumb (golden crust, pale inside)
const _crumbGeo = new THREE.IcosahedronGeometry(1, 1); { const p = _crumbGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + R(i) * 0.4), p.getY(i) * (0.7 + R(i + 3) * 0.4), p.getZ(i) * (0.8 + R(i + 5) * 0.4)); _crumbGeo.computeVertexNormals(); }
export function crumb(s = 0.13, i = 0) { const m = new THREE.Mesh(_crumbGeo, std(i % 3 ? '#d79a4e' : '#e9c98d', { roughness: 0.95, flatShading: true })); m.scale.setScalar(s); m.rotation.set(i, i * 2, i * 3); m.castShadow = true; return m; }
// a tiny white flag on a stick; .wave(t)
export function whiteFlag(h = 0.9) {
  const g = new THREE.Group(); box(0.035, h, 0.035, std('#b48a56'), 0, h / 2, 0, g);
  const cg = new THREE.PlaneGeometry(0.55, 0.36, 12, 4); cg.translate(0.275, 0, 0);
  const cl = new THREE.Mesh(cg, std('#ffffff', { side: THREE.DoubleSide, roughness: 0.9 })); cl.position.y = h - 0.2; g.add(cl); const p0 = cg.attributes.position.array.slice();
  g.wave = (t) => { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p0[i * 3]; p.setZ(i, Math.sin(x * 9 - t * 14) * 0.06 * x * 2.5); } p.needsUpdate = true; cg.computeVertexNormals(); };
  return shadow(g);
}
// paper sheets flying (instanced, pure in t): list [{ t0, pos, vel, dur, spin }]
export function papers(scene, n = 120) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 0.9), std('#fbfbf6', { side: THREE.DoubleSide, roughness: 0.9 }), n); im.frustumCulled = false; im.castShadow = true; scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = v3(), Sx = v3(1, 1, 1);
  return { im, set(t, list) { let k = 0;
    for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
      const drag = 1 - Math.exp(-a * 1.6); P.copy(d.pos).addScaledVector(d.vel, drag / 1.6); P.y -= (d.g ?? 2.5) * a * a * 0.5; P.x += Math.sin(a * 3 + d.t0 * 9) * 0.4; if (d.floor != null && P.y < d.floor) P.y = d.floor;
      const sp = d.spin ?? 5; E.set(a * sp + d.t0 * 3, a * sp * 0.6 + d.t0, a * sp * 0.3); Q.setFromEuler(E); M.compose(P, Q, Sx); im.setMatrixAt(k++, M); }
    im.count = k; im.instanceMatrix.needsUpdate = true; } };
}
// glowing sparks (additive, HDR): list [{ t0, pos, vel, dur, size, len, color, g }] streaked along their velocity
export function sparks(scene, n = 400) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }), n);
  im.frustumCulled = false; im.userData.noAO = true; scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = v3(), V = v3(), Sx = v3(), C = new THREE.Color(), Z = v3(0, 0, 1);
  im.setColorAt(0, C.set('#fff'));
  return { im, set(t, list) { let k = 0;
    for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
      const g = d.g ?? 30; P.copy(d.pos).addScaledVector(d.vel, a); P.y -= 0.5 * g * a * a; V.copy(d.vel); V.y -= g * a; const sp = V.length();
      Q.setFromUnitVectors(Z, V.clone().normalize()); const f = 1 - a / d.dur; Sx.set((d.size || 1) * f, (d.size || 1) * f, Math.max(0.05, (d.len ?? 0.04) * sp));
      M.compose(P, Q, Sx); im.setMatrixAt(k, M); im.setColorAt(k, C.set(d.color || '#ffd27a').multiplyScalar(2.2 * f + 0.4)); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
}
