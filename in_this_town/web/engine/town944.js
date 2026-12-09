// ep944: the town for "Good Always Comes Back" (remake of MiAnimation's YouTube Short 1hBaDWGw49Y). Roblox roleplay town, in units of
// ~3.4 per metre. Zones: A the kid's brick ramp wall (0, 0, 0); B the toy-plane SHOP stall (70, 0, 0); C the car wash corner (-70, 0, 0).
import * as THREE from 'three';
import { v3 } from './core.js';
import { pf } from './shadowtown.js';

export const PF944 = ['pump-island-canopy-c3aa62', 'gas-pump-5014a8', 'single-engine-light-aircraft-24478f', 'twin-engine-piston-light-f417c7', 'palm-tree-a307da', 'palm-sapling-ef7ae4', 'banana-plant-978d7f', 'tropical-fern-bush-c70147', 'oak-tree-50ee7c', 'pine-tree-3ea075', 'street-tree-0d33f3', 'street-lamp-136745', 'fire-hydrant-b68b17', 'convenience-store-c30e1d', 'one-storey-shop-row-83c958', 'skate-shop-bce146', 'wooden-crate-e46521', 'station-bench-5f56b4', 'berry-bush-ee4812'];
export const HP = Math.PI / 2;
const R1 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const MS = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
export function tex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const box = (par, w, h, d, m, x, y, z, o = {}) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (o.ry) b.rotation.y = o.ry; b.castShadow = o.cs ?? true; b.receiveShadow = true; par.add(b); return b; };

// concrete with cracks and slab joints, as the Roblox plaza
function concreteTex() {
  return tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#b9b4ab'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 150 + R1(i) * 70 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.25)`; g.fillRect(R1(i + 1) * w, R1(i + 2) * h, 2 + R1(i + 3) * 5, 2 + R1(i + 4) * 5); }
    g.strokeStyle = 'rgba(70,64,58,0.55)'; g.lineWidth = 3; for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * 512, 0); g.lineTo(k * 512, h); g.moveTo(0, k * 512); g.lineTo(w, k * 512); g.stroke(); }
    g.strokeStyle = 'rgba(60,55,50,0.6)'; g.lineWidth = 2; for (let c = 0; c < 14; c++) { let x = R1(c * 7) * w, y = R1(c * 7 + 1) * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 9; s++) { x += (R1(c * 31 + s) - 0.5) * 70; y += (R1(c * 37 + s) - 0.3) * 60; g.lineTo(x, y); } g.stroke(); }
  }, [14, 14]);
}
function brickTex() {
  return tex(512, 512, (g, w, h) => { g.fillStyle = '#8b4a35'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) { const x = c * 64 - (r % 2) * 32, y = r * 32, v = R1(r * 13 + c); g.fillStyle = `rgb(${142 + v * 26 | 0},${72 + v * 14 | 0},${52 + v * 10 | 0})`; g.fillRect(x + 2, y + 2, 60, 28); } }, [8, 2]);
}
function woodTex(base = '#a8703e') {
  return tex(512, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${R1(i) > 0.5 ? '255,220,170' : '80,40,15'},0.18)`; g.lineWidth = 1 + R1(i + 1) * 3; g.beginPath(); const y = R1(i + 2) * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 8, w * 0.6, y - 8, w, y + 3); g.stroke(); } for (let p = 1; p < 4; p++) { g.fillStyle = 'rgba(60,30,10,0.4)'; g.fillRect(0, p * h / 4 - 2, w, 3); } });
}
function stripeTex() { return tex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ffc61a'; g.fillRect(i * 32, 0, 32, h); } }); }
function signTex(text, o = {}) {
  return tex(o.w || 512, o.h || 160, (g, w, h) => { g.fillStyle = o.bg || '#9a6234'; g.fillRect(0, 0, w, h); if (o.wood) { for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(60,30,10,0.22)'; g.lineWidth = 2; g.beginPath(); const y = R1(i) * h; g.moveTo(0, y); g.lineTo(w, y + 4); g.stroke(); } } g.font = `900 ${o.fs || 110}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = o.lw ?? 14; g.strokeStyle = o.stroke || '#3a1e0c'; g.strokeText(text, w / 2, h / 2 + 4); g.fillStyle = o.fg || '#ffffff'; g.fillText(text, w / 2, h / 2 + 4); });
}

// the toy planes: the light aircraft model, recoloured, at toy size
export function toyPlane(body, trim, s = 0.105) {
  const o = pf('single-engine-light-aircraft-24478f', { s }); const bm = MS({ color: body, roughness: 0.35, metalness: 0.05 }), tm = MS({ color: trim, roughness: 0.35 });
  o.traverse((m) => { if (!m.isMesh) return; const c = m.material.color; const l = (c.r + c.g + c.b) / 3; m.material = l > 0.62 ? bm : l > 0.2 ? tm : m.material; m.castShadow = true; });
  const g = new THREE.Group(); g.add(o); return g;
}
// the paper plane, folded: nose along +z
export function paperPlane(s = 1) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#fbfbf6', roughness: 0.7, side: THREE.DoubleSide }), m2 = new THREE.MeshStandardMaterial({ color: '#e2e2da', roughness: 0.7, side: THREE.DoubleSide });
  const tri = (a, b, c, mm) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); ge.computeVertexNormals(); const me = new THREE.Mesh(ge, mm); me.castShadow = true; g.add(me); };
  const N = [0, 0, 1.25], T = -0.95;
  tri(N, [0, 0, T], [0.95, 0.12, T], m); tri(N, [0, 0, T], [-0.95, 0.12, T], m); tri(N, [0, 0, T], [0, -0.32, T + 0.05], m2); tri(N, [0.02, 0, T], [0.02, -0.32, T + 0.05], m2);
  g.scale.setScalar(s); return g;
}
// a palm we can fell: a ringed, gently curved trunk along local +y (pivot at the base) and a crown of fronds
export function palm(L = 21) {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(v3(0.9 * Math.sin(u * 1.4), u * L, 0)); }
  const cur = new THREE.CatmullRomCurve3(pts), tt = tex(128, 512, (x, w, h) => { x.fillStyle = '#8a5a30'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#6e4424' : '#a2703e'; x.fillRect(0, i * h / 26, w, h / 52); } }, [2, 4]);
  const tube = new THREE.TubeGeometry(cur, 40, 0.62, 12); const pa = tube.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = 1 - 0.35 * y / L, c = cur.getPoint(Math.min(1, Math.max(0, y / L))); pa.setX(i, c.x + (pa.getX(i) - c.x) * k); pa.setZ(i, pa.getZ(i) * k); } tube.computeVertexNormals();
  const tr = new THREE.Mesh(tube, MS({ map: tt, roughness: 0.9 })); tr.castShadow = tr.receiveShadow = true; g.add(tr);
  const top = cur.getPoint(1), fm = [MS({ color: '#3f9a2c', side: THREE.DoubleSide, roughness: 0.7 }), MS({ color: '#58b636', side: THREE.DoubleSide, roughness: 0.7 })];
  const crown = new THREE.Group(); crown.position.copy(top); g.add(crown);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3, len = 7 + R1(i) * 2.2, ge = new THREE.PlaneGeometry(len, 2.1, 10, 2); const p = ge.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j) + len / 2, yy = p.getY(j); p.setX(j, x); p.setY(j, -0.055 * x * x + 0.6 * x * 0.2); p.setZ(j, yy * (1 - x / len * 0.85)); } ge.computeVertexNormals(); const f = new THREE.Mesh(ge, fm[i % 2]); f.rotation.y = a; f.rotation.x = 0.25 * (R1(i + 3) - 0.5); f.castShadow = true; crown.add(f); }
  const nut = MS({ color: '#5a3a18' }); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), nut); b.position.set(Math.cos(i * 1.6) * 0.7, -0.6, Math.sin(i * 1.6) * 0.7); crown.add(b); }
  g.userData = { L, cur }; return g;
}

export function town(scene) {
  const T = {}, G = new THREE.Group(); scene.add(G); T.G = G;
  // ground: concrete plaza, grass margins
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-HP), MS({ map: concreteTex(), roughness: 0.95 })); gr.receiveShadow = true; G.add(gr);
  const grass = MS({ color: '#3fa632', roughness: 1 }), gTex = MS({ color: '#4cb83a', roughness: 1 });
  for (const [x, z, w, d] of [[0, -95, 700, 60], [-150, 60, 120, 200], [170, 80, 120, 200]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), grass); p.position.set(x, 0.15, z); p.receiveShadow = true; G.add(p); }
  // zone A: the brick ramp wall, rising to the right, a grass lip on top, the overpass deck behind
  { const L = 75, H0 = 2, H1 = 13, x0 = -48, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, H1); sh.lineTo(0, H0); sh.closePath(); const ge = new THREE.ExtrudeGeometry(sh, { depth: 18, bevelEnabled: false }); const uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7, uv.getY(i) / 7); const w = new THREE.Mesh(ge, MS({ map: brickTex(), roughness: 0.9 })); w.material.map.repeat.set(1, 1); w.position.set(x0, 0, -26); w.castShadow = w.receiveShadow = true; G.add(w); T.wall = w;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(L, H1 - H0) + 0.5, 1.4, 4), gTex); lip.position.set(x0 + L / 2, (H0 + H1) / 2 + 0.6, -8.5); lip.rotation.z = Math.atan2(H1 - H0, L); lip.castShadow = true; G.add(lip);
    const cm = MS({ color: '#9c9890', roughness: 0.85 }), dk = MS({ color: '#6e6a64' }); box(G, 260, 3, 22, cm, 0, 31, -40); box(G, 260, 2.2, 0.8, dk, 0, 33.6, -29.4); for (const x of [-100, -40, 60, 120]) box(G, 4, 31, 4, cm, x, 15.5, -40); }
  // zone B: the toy-plane SHOP stall (counter front at z = 0, from x 63 to 77), its jet on the roof, under the overpass's shade
  { const B = new THREE.Group(); B.position.set(70, 0, 0); G.add(B); T.stall = B; const wd = MS({ map: woodTex(), roughness: 0.85 }), wd2 = MS({ map: woodTex('#8e5a30'), roughness: 0.85 });
    box(B, 14, 3.4, 3.2, wd, 0, 1.7, -1.6); box(B, 15, 0.35, 3.8, wd2, 0, 3.55, -1.6); for (const x of [-7, 7]) for (const z of [-0.2, -6]) box(B, 0.5, 10.5, 0.5, wd2, x, 5.25, z);
    box(B, 14, 3.4, 0.6, wd, 0, 1.7, -6.4); box(B, 13.4, 1.2, 3.0, wd2, 0, 0.6, -4.7); box(B, 0.6, 3.4, 6.2, wd, -7, 1.7, -3.3); box(B, 0.6, 3.4, 6.2, wd, 7, 1.7, -3.3);
    const aw = MS({ map: stripeTex(), roughness: 0.7 }); aw.map.wrapS = THREE.RepeatWrapping; aw.map.repeat.set(5, 1); const a1 = box(B, 16.5, 0.35, 8.5, aw, 0, 10.6, -2.8); a1.rotation.x = -0.18; const v = box(B, 16.5, 1.6, 0.2, aw, 0, 9.75, 1.25);
    const sg = new THREE.Mesh(new THREE.BoxGeometry(9, 2.9, 0.5), [wd2, wd2, wd2, wd2, MS({ map: signTex('SHOP', { wood: 1, bg: '#a46a38' }) }), wd2]); sg.position.set(0, 13, 0.6); sg.castShadow = true; B.add(sg); T.sign = sg;
    const jet = pf('twin-engine-piston-light-f417c7', { s: 0.5 }); jet.position.set(1, 11.8, -3.5); jet.rotation.y = -0.5; jet.traverse((m) => { if (m.isMesh) { const c = m.material.color, l = (c.r + c.g + c.b) / 3; if (l > 0.55) { m.material = m.material.clone(); m.material.color.set('#f4f4f6'); } } }); B.add(jet);
    T.toys = []; [['#ff5fae', '#ffffff', -5.4], ['#e83a3a', '#ffe14a', -3.2], ['#2aa8e8', '#ffffff', 3.0], ['#ffd23a', '#e84a3a', 5.4]].forEach(([b, t, x], i) => { const p = toyPlane(b, t, 0.085); p.position.set(x, 3.75 + 0.55, -1.4 + (i % 2) * 0.4); p.rotation.y = 0.5 * (R1(i) - 0.5) + Math.PI; B.add(p); T.toys.push(p); });
    for (let i = 0; i < 3; i++) { const c = pf('wooden-crate-e46521', { s: 0.6 }); c.position.set(-10.5 + i * 2.6 * 0 + (i === 2 ? 2.4 : 0), i === 1 ? 2.1 : 0, -3 + (i === 2 ? 2 : 0)); B.add(c); }
    // a second toy shelf behind the keeper
    box(B, 13, 0.3, 1.4, wd2, 0, 6.2, -6); [['#38c46a', '#ffffff', -4], ['#ff8a2a', '#ffffff', 0], ['#2a6ae8', '#ffe14a', 4]].forEach(([b, t, x]) => { const p = toyPlane(b, t, 0.085); p.position.set(x, 6.4, -6); p.rotation.y = 0.3; B.add(p); }); }
  // zone C: the car wash (teal, CAR WASH sign), the gas canopy with blue fascia, the blue "Obbie" store; palms and plants
  { const C = new THREE.Group(); C.position.set(-70, 0, 0); G.add(C); T.cw = C; const teal = MS({ color: '#2b8fb4', roughness: 0.6 }), blu = MS({ color: '#1f5fd0', roughness: 0.5 }), wh = MS({ color: '#eef2f4' }), dark = MS({ color: '#25303a', roughness: 0.4 });
    box(C, 44, 16, 14, teal, 2, 8, -34); box(C, 45, 1.6, 15, blu, 2, 16.8, -34); for (const x of [-12, 2, 16]) { box(C, 10, 9, 0.4, dark, x, 4.5, -26.8); for (let k = 0; k < 6; k++) box(C, 10.2, 0.25, 0.5, MS({ color: '#4fa6c8' }), x, 1 + k * 1.5, -26.6, { cs: false }); }
    const sg = new THREE.Mesh(new THREE.BoxGeometry(12, 2.6, 0.5), [blu, blu, blu, blu, MS({ map: signTex('CAR WASH', { bg: '#1f5fd0', fg: '#ffffff', stroke: '#0a2a6a', fs: 96, w: 640 }) }), blu]); sg.position.set(-14, 13.2, -26.4); C.add(sg);
    for (const x of [-20, -16, -12, 20]) { const b = box(C, 0.6, 2.6, 0.6, MS({ color: '#ffd21a' }), x, 1.3, -22); void b; }
    const can = pf('pump-island-canopy-c3aa62', { s: 1.05 }); can.position.set(-40, 0, -14); can.traverse((m) => { if (m.isMesh) { const c = m.material.color; if (c.b > c.r && c.b > 0.35) { m.material = blu; } } }); C.add(can); for (const x of [-48, -40, -32]) { const p = pf('gas-pump-5014a8', { s: 1.2 }); p.position.set(x, 0, -14); C.add(p); }
    const st = pf('convenience-store-c30e1d', { s: 1.0 }); st.position.set(78, 0, -44); C.add(st);
    const ob = new THREE.Group(); box(ob, 30, 14, 14, MS({ color: '#3a6ee8' }), 0, 7, 0); box(ob, 31, 1.4, 15, MS({ color: '#1f3fa0' }), 0, 14.6, 0); for (let i = 0; i < 5; i++) box(ob, 4, 5, 0.3, MS({ color: '#9fd6ff', roughness: 0.15, metalness: 0.2 }), -12 + i * 6, 8, 7.1, { cs: false }); const os = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 0.4), [wh, wh, wh, wh, MS({ map: signTex('Obbie', { bg: '#ffffff', fg: '#1a1a2a', stroke: '#ffffff', lw: 0, fs: 100 }) }), wh]); os.position.set(-6, 12, 7.3); ob.add(os); ob.position.set(-40, 0, -60); C.add(ob);
    for (const [k, x, z, s, ry] of [['banana-plant-978d7f', 14, 4, 1.3, 0.4], ['tropical-fern-bush-c70147', -8, -18, 1.6, 0], ['tropical-fern-bush-c70147', 24, -18, 1.5, 1], ['palm-sapling-ef7ae4', 30, -14, 1.6, 0], ['banana-plant-978d7f', -28, -6, 1.4, 2], ['oak-tree-50ee7c', -40, -30, 1.3, 0], ['oak-tree-50ee7c', 60, -60, 1.5, 1], ['pine-tree-3ea075', -60, -40, 1.4, 0], ['berry-bush-ee4812', 6, -20, 1.4, 0], ['street-lamp-136745', 30, 6, 1.1, -HP], ['fire-hydrant-b68b17', 22, 2, 1, 0]]) { const o = pf(k, { s }); o.position.set(x, 0, z); o.rotation.y = ry; C.add(o); }
    for (const [x, z, s, ry] of [[-30, 14, 1.4, 0.3], [70, -14, 1.5, 2]]) { const o = pf('palm-tree-a307da', { s }); o.position.set(x, 0, z); o.rotation.y = ry; C.add(o); } }
  // zone A dressing and the far town: trees on the grass, the shop row and the skate shop behind
  for (const [k, x, z, s, ry] of [['palm-tree-a307da', -38, 18, 1.6, 0.5], ['palm-tree-a307da', 150, 30, 1.7, 1.5], ['oak-tree-50ee7c', -120, -80, 1.6, 0], ['pine-tree-3ea075', -90, -85, 1.5, 0], ['oak-tree-50ee7c', 30, -85, 1.6, 2], ['pine-tree-3ea075', 100, -85, 1.6, 0], ['street-tree-0d33f3', 140, -60, 1.8, 0], ['oak-tree-50ee7c', 200, -40, 1.8, 0], ['oak-tree-50ee7c', -200, -30, 1.8, 0], ['one-storey-shop-row-83c958', 150, -110, 1.3, 0], ['skate-shop-bce146', -150, -110, 1.3, 0], ['station-bench-5f56b4', 22, -4, 1, 0], ['berry-bush-ee4812', 32, -6, 1.5, 0], ['berry-bush-ee4812', -30, -6, 1.3, 0]]) { const o = pf(k, { s }); o.position.set(x, 0, z); o.rotation.y = ry; G.add(o); }
  // the hero palm by the car wash (felled at 5.3 s): pivot at its base
  T.palm = palm(21); T.palm.position.set(-84, 0, -0.6); scene.add(T.palm);
  return T;
}
