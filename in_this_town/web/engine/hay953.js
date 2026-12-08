// ep953 (remake of From The Ground Up's "How a Haystack Becomes a Secret Hideout", YouTube lmtVIUVHsBc): the set kit.
// One farm. Cut-away shots cut it along z = 0 (soil section, half a haystack); exterior shots switch the front half on (W.front).
// Units: studs (S = 3.4 a metre). Polyfork models: web/assets/polyfork, credits in LICENCE_ep953.md.
import * as THREE from 'three';
import { v3, rng, lerp, clamp, smooth } from './core.js';
import { canvasTex } from './props.js';
import { cutMat } from './igloo915.js';
import { plankTex, soilTex } from './tree927.js';

export const S = 3.4;
export const ST = { R: 13, H: 15.5 };                       // the haystack (centre x = z = 0)
export const BX = { w: 5.5, h: 8.4, d: 8 };                 // the box inside: x +-w, y 0..h, z -d..0
export const TN = { a0: -28, a1: -23.4, b0: -4.2, b1: 0.2, floor: -10.5, ceil: -3.6, d: 6 };   // the tunnel: pen shaft a, box shaft b
export const PEN = { x0: -40, x1: -18, z0: -17, z1: -0.4 };
export const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
const V2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
const rAt = (y, k = 1) => { const u = clamp(y / (ST.H * k)); const a = Math.asin(Math.pow(u, 1 / 0.95)); return ST.R * k * Math.pow(Math.max(0, Math.cos(a)), 0.72); };
export const surfZ = (x, y) => Math.sqrt(Math.max(0, rAt(y) ** 2 - x * x));
export const topY = (x) => { let y = ST.H; while (y > 0 && rAt(y) < Math.abs(x)) y -= 0.05; return y; };
function profile(k = 1, y0 = 0, n = 40) { const p = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, ST.H * k, Math.sin((i / n) * Math.PI / 2)); p.push(new THREE.Vector2(Math.max(0.001, rAt(y, k)), y)); } return p; }

let HT, PT, CT;
export function hayTex() {
  if (HT) return HT;
  HT = canvasTex(1024, 1024, (g, W, H) => { const R = rng(11); g.fillStyle = '#b98f3a'; g.fillRect(0, 0, W, H);
    const cols = ['#e8c163', '#d9ac48', '#f3d680', '#a87c2c', '#c99a3c', '#8d6522', '#f7e19a'];
    for (let i = 0; i < 9000; i++) { const x = R() * W, y = R() * H, a = (R() - 0.5) * 2.2 + (R() < 0.5 ? 0 : Math.PI / 2), l = 14 + R() * 46; g.strokeStyle = cols[Math.floor(R() * cols.length)]; g.globalAlpha = 0.5 + R() * 0.5; g.lineWidth = 1.2 + R() * 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1; });
  HT.wrapS = HT.wrapT = THREE.RepeatWrapping; return HT;
}
export const strawGeo = new THREE.CylinderGeometry(0.045, 0.055, 1, 4, 1);
export const HAY = { mat: null, straw: null };
export function hayMats() {
  if (HAY.mat) return HAY;
  HAY.mat = std({ map: hayTex(), roughness: 0.9, side: THREE.DoubleSide, emissive: '#ff5a10', emissiveIntensity: 0 });
  HAY.straw = std({ color: '#ffffff', roughness: 0.75, emissive: '#ff5a10', emissiveIntensity: 0 });
  return HAY;
}
const SC = ['#f0c85e', '#d8a53c', '#ffdf86', '#b98a30', '#e6b84c'];
// straws from fn(R) -> { p, n (normal), l }
function straws(n, fn, seed = 1) {
  const im = new THREE.InstancedMesh(strawGeo, hayMats().straw, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  let k = 0; const R = rng(seed);
  for (let i = 0; i < n * 4 && k < n; i++) { const s = fn(R); if (!s) continue; const d = s.n.clone().multiplyScalar(0.25 + R() * 0.55).add(v3(R() - 0.5, (R() - 0.65) * 1.3, R() - 0.5).multiplyScalar(s.flat ? 0.2 : 1.5)); if (s.flat) d.add(v3(R() - 0.5, 0, R() - 0.5).multiplyScalar(3)); d.normalize(); const l = (0.7 + R() * 1.5) * (s.l || 1);
    Q.setFromUnitVectors(v3(0, 1, 0), d); M.compose(s.p.clone().addScaledVector(d, l * 0.25), Q, v3(1, l, 1)); im.setMatrixAt(k, M); im.setColorAt(k, C.set(SC[Math.floor(R() * SC.length)])); k++; }
  im.count = k; return im;
}
function domeStraw(n, half, k, seed, ok) { return straws(n, (R) => { const y = ST.H * k * Math.pow(R(), 0.95); if (ok && !ok(y)) return null; const r = rAt(y, k), a = R() * Math.PI, x = r * Math.cos(a), z = half * r * Math.sin(a); const e = 0.05, dr = (rAt(Math.min(ST.H * k, y + e), k) - r) / e; return { p: v3(x, y, z), n: v3(Math.cos(a), clamp(-dr, 0, 4), half * Math.sin(a)).normalize() }; }, seed); }
function lathe(k, half, mat, y0 = 0) { const g = new THREE.LatheGeometry(profile(k, y0), 48, half < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI); const uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, P.getY(i) / 9); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
function outline() { const p = []; const pr = profile(); for (const q of pr) p.push([q.x, q.y]); for (let i = pr.length - 2; i >= 0; i--) p.push([-pr[i].x, pr[i].y]); return p; }

export function stack(scene) {
  const H = hayMats(), g = new THREE.Group(); scene.add(g);
  const back = new THREE.Group(), front = new THREE.Group(); g.add(back, front);
  const split = 8.2, sU = [], sL = []; for (const [g2, hf, sd] of [[back, -1, 5], [front, 1, 6]]) { g2.add(lathe(1, hf, H.mat)); const lo = domeStraw(2900, hf, 1, sd, (y) => y < split), hi = domeStraw(2500, hf, 1, sd + 20, (y) => y >= split); g2.add(lo, hi); sU.push(hi); sL.push(lo); }
  const cU = new THREE.Plane(v3(0, 1, 0), 1e6), cL = new THREE.Plane(v3(0, 1, 0), 1e6); for (const [a, pl] of [[sU, cU], [sL, cL]]) for (const m of a) { m.material = m.material.clone(); m.material.clippingPlanes = [pl]; }   // straw shows only where a cover (tarp, quilt) hasn't reached
  const face = (hole) => { const sh = new THREE.Shape(V2(outline())); if (hole) sh.holes.push(new THREE.Path(V2(hole))); const ge = new THREE.ShapeGeometry(sh, 8), P = ge.attributes.position, uv = ge.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 11, P.getY(i) / 11); const m = new THREE.Mesh(ge, H.mat); m.receiveShadow = true; g.add(m); return m; };
  const eps = 0.001, cv = [[-5.2, eps]]; for (let i = 1; i < 24; i++) { const a = Math.PI - (i / 24) * Math.PI; cv.push([5.2 * Math.cos(a), 7.6 * Math.sin(a)]); } cv.push([5.2, eps]);
  const F = { solid: face(null), cave: face(cv), box: face([[-BX.w, eps], [-BX.w, BX.h], [BX.w, BX.h], [BX.w, eps]]) };
  // straw on the cut (outside the box's rectangle), and over the rectangle for the solid face
  const inBox = (x, y) => Math.abs(x) < BX.w + 0.5 && y < BX.h + 0.5;
  const fs = straws(3600, (R) => { const y = R() * ST.H * 0.98, x = (R() * 2 - 1) * rAt(y) * 0.985; return inBox(x, y) ? null : { p: v3(x, y, 0), n: v3(0, 0, 0.35), l: 0.85 }; }, 21);
  const fb = straws(900, (R) => ({ p: v3((R() * 2 - 1) * BX.w, R() * BX.h, 0), n: v3(0, 0, 0.35), l: 0.85 }), 22); g.add(fs, fb);
  const cave = new THREE.Group(); g.add(cave);
  { const s = new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2); s.scale(5.2, 7.6, 6); const uv = s.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 2); const cm = std({ map: hayTex(), color: '#fff0cc', side: THREE.DoubleSide, clippingPlanes: [new THREE.Plane(v3(0, 0, -1), 0)] }); const pl = new THREE.Mesh(s, cm); pl.receiveShadow = true; cave.add(pl);
    { const fl = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32, 0, Math.PI).rotateX(-Math.PI / 2), H.mat); fl.scale.z = 1.15; fl.position.y = 0.08; fl.receiveShadow = true; cave.add(fl); cave.add(straws(260, (R) => { const a = R() * Math.PI, r = 5 * Math.sqrt(R()); return { p: v3(Math.cos(a) * r, 0.12, -Math.sin(a) * r * 1.1), n: v3(0, 0.1, 0), flat: true, l: 0.7 }; }, 29)); }
    cave.add(straws(2200, (R) => { const a = R() * Math.PI, e = R() * Math.PI / 2, p = v3(5.2 * Math.cos(e) * Math.cos(a), 7.6 * Math.sin(e), -6 * Math.cos(e) * Math.sin(a)); return { p, n: p.clone().multiplyScalar(-0.15), l: 0.8 }; }, 23)); }
  return { g, back, front, F, bare(hi, pU, pL) { sU.forEach((m) => { m.visible = !hi; }); for (const [c, p] of [[cU, pU], [cL, pL]]) if (p) c.copy(p).negate(); else { c.normal.set(0, 1, 0); c.constant = 1e6; } }, set(mode, ext) { front.visible = ext; F.solid.visible = !ext && mode === 'solid'; F.cave.visible = !ext && mode === 'cave'; F.box.visible = !ext && mode === 'box'; fs.visible = !ext; fb.visible = !ext && mode === 'solid'; cave.visible = !ext && mode === 'cave'; },
    heat(rot, burn) { const c = new THREE.Color('#ffffff').lerp(new THREE.Color('#6b5a34'), rot); H.mat.color.copy(c); H.straw.color.copy(c); H.mat.emissiveIntensity = burn * 0.28; H.straw.emissiveIntensity = burn * 0.35; for (const m of [...sU, ...sL]) { m.material.color.copy(c); m.material.emissiveIntensity = burn * 0.35; } } };
}
// a covering dome (tarp / quilt): half back + half front, revealed by a clip plane
export function cover(scene, k, y0, mat) { const pl = new THREE.Plane(v3(-1, 0, 0), 0); mat.clippingPlanes = [pl]; mat.clipShadows = true; mat.side = THREE.DoubleSide; const g = new THREE.Group(), b = lathe(k, -1, mat, y0 * k), f = lathe(k, 1, mat, y0 * k); g.add(b, f); if (y0 > 0) { const pr = profile(k, y0 * k), pts = [...pr.map((q) => v3(q.x, q.y, 0)), ...pr.slice(0, -1).reverse().map((q) => v3(-q.x, q.y, 0))]; const rimM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.32, 8), mat.clone()); rimM.material.clippingPlanes = [pl]; rimM.material.map = null; rimM.material.color.set('#2f7fe0'); g.add(rimM); } scene.add(g); g.visible = false; return { g, b, f, plane: pl }; }
export function quiltTex() { const cs = ['#d8483a', '#f2c14e', '#3f7fb8', '#f4e9d2', '#5a9a4a', '#e88a3a']; const t = canvasTex(512, 512, (g, W) => { const n = 8, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cs[(i * 5 + j * 3 + i * j) % 6]; g.fillRect(i * s, j * s, s, s); g.strokeStyle = 'rgba(255,255,255,.75)'; g.setLineDash([7, 6]); g.lineWidth = 3; g.strokeRect(i * s + 6, j * s + 6, s - 12, s - 12); if ((i + j) % 2) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(i * s + s / 2, j * s + s / 2, 13, 0, 7); g.fill(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
export function tarpTex() { const t = canvasTex(512, 512, (g, W) => { g.fillStyle = '#2f7fe0'; g.fillRect(0, 0, W, W); for (let i = 0; i < W; i += 8) { g.fillStyle = i % 16 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,30,.10)'; g.fillRect(i, 0, 4, W); g.fillRect(0, i, W, 4); } const R = rng(8); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,10,60'},.18)`; g.lineWidth = 3 + R() * 6; g.beginPath(); const x = R() * W; g.moveTo(x, 0); g.lineTo(x + (R() - 0.5) * 120, W); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

export function box(scene) {
  PT = PT || plankTex('#c08a50', 4); const g = new THREE.Group(); scene.add(g); const pl = [], mat = [0, 1, 2].map((i) => std({ map: PT, color: ['#ffffff', '#f0dcc0', '#e0c49c'][i], roughness: 0.8 }));
  const add = (w, h, d, x, y, z, from, ord, tag) => { const ge = new THREE.BoxGeometry(w, h, d); const uv = ge.attributes.uv; const L = Math.max(w, d) / 10; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * 0.11 + 0.012 + 0.125 * (ord % 8)); const m = new THREE.Mesh(ge, mat[ord % 3]); m.castShadow = m.receiveShadow = true; m.userData = { to: v3(x, y, z), from, ord, tag }; m.position.set(x, y, z); g.add(m); pl.push(m); };
  const t = 0.35, n = 6, ph = BX.h / n;
  add(BX.w + TN.b0, 0.2, BX.d, (-BX.w + TN.b0) / 2, 0.1, -BX.d / 2, v3(-12, 3, 0), 0); add(TN.b1 - TN.b0, 0.2, TN.d, (TN.b0 + TN.b1) / 2, 0.1, -TN.d / 2, v3(0, 10, 4), 1, 'trap'); add(TN.b1 - TN.b0, 0.2, BX.d - TN.d, (TN.b0 + TN.b1) / 2, 0.1, -(BX.d + TN.d) / 2, v3(0, 10, 0), 1); add(BX.w - TN.b1, 0.2, BX.d, (BX.w + TN.b1) / 2, 0.1, -BX.d / 2, v3(12, 3, 0), 2);
  for (let i = 0; i < n; i++) { const y = ph * (i + 0.5); add(BX.w * 2, ph * 0.96, t, 0, y, -BX.d + t / 2, v3(0, 14, -4), 3 + i * 3); add(t, ph * 0.96, BX.d, -BX.w + t / 2, y, -BX.d / 2, v3(-14, 5, 0), 4 + i * 3); add(t, ph * 0.96, BX.d, BX.w - t / 2, y, -BX.d / 2, v3(14, 5, 0), 5 + i * 3); }
  for (let i = 0; i < 4; i++) add(BX.w * 2, t, BX.d / 4 * 0.97, 0, BX.h - t / 2, -BX.d * (i + 0.5) / 4, v3(0, 12, 6), 21 + i);
  // the metal lining: corrugated sheets
  CT = canvasTex(512, 512, (c, W, H) => { const R = rng(31); c.fillStyle = '#aab2b8'; c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const x = R() * W, y = R() * H, r = 12 + R() * 50, gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(150,74,30,${0.25 + R() * 0.4})`); gr.addColorStop(1, 'rgba(150,74,30,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '50,55,60'},.12)`; c.fillRect(R() * W, R() * H, 2, 10 + R() * 30); } });
  const mm = std({ map: CT, metalness: 0.75, roughness: 0.38, side: THREE.DoubleSide, envMapIntensity: 1.3 }), metal = [];
  const sheet = (w, h, f, from) => { const ge = new THREE.PlaneGeometry(w, h, Math.round(w * 10), 1), P = ge.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.13 * Math.sin(P.getX(i) * 6.5)); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, mm); m.receiveShadow = true; m.castShadow = true; f(m); m.userData = { to: m.position.clone(), from }; g.add(m); metal.push(m); };
  const q = t + 0.18;
  sheet(BX.w * 2 - 0.8, BX.h - 0.7, (m) => m.position.set(0, BX.h / 2, -BX.d + q), v3(0, 0, 14));
  sheet(BX.d - 0.1, BX.h - 0.7, (m) => { m.rotation.y = Math.PI / 2; m.position.set(-BX.w + q, BX.h / 2, -BX.d / 2); }, v3(0, 0, 12));
  sheet(BX.d - 0.1, BX.h - 0.7, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(BX.w - q, BX.h / 2, -BX.d / 2); }, v3(0, 0, 12));
  sheet(BX.w * 2 - 0.8, BX.d - 0.1, (m) => { m.rotation.x = Math.PI / 2; m.position.set(0, BX.h - q, -BX.d / 2); }, v3(0, 0, 12));
  return { g, metal, build(k) { for (const m of pl) { const o = m.userData, u = clamp((k * 27 - o.ord) / 3), e = 1 - (1 - u) ** 3; m.visible = u > 0.01; m.position.copy(o.to).addScaledVector(o.from, 1 - e); m.rotation.set(0, 0, (1 - e) * 1.5); } },
    trap(open) { for (const m of pl) if (m.userData.tag) m.visible = m.visible && !open; },
    line(us) { metal.forEach((m, i) => { const u = us[i]; m.visible = u > 0; m.position.copy(m.userData.to).addScaledVector(m.userData.from, (1 - u) ** 2); }); } };
}

// ---------------- the farm ----------------
export const PF953 = ['red-barn-d41683', 'porch-front-cottage-620c29', 'wooden-fence-section-d72055', 'apple-tree-ef0ba0', 'oak-tree-50ee7c', 'windpump-tower-1633a9', 'scarecrow-334079', 'water-trough-df3ced', 'shovel-997c4d', 'hammer-fa3e51', 'barrel-aadc94', 'wheat-crop-7e08e6', 'sunflower-80ce15', 'compact-tractor-35b84b', 'wooden-hand-cart-3ae5b5', 'rustic-wooden-ladder-a40b5f', 'wildflower-68d3a1', 'grass-tuft-62e90c', 'berry-bush-ee4812', 'mushroom-cluster-18dc1d', 'painted-taverna-chair-f4e97e', 'table-lamp-e25998', 'suitcase-6c392f', 'hay-bale-079e8c', 'garden-rock-7f5d60', 'pig-base', 'cow-base', 'farm-dog-723730', 'flower-bed-708e73', 'stone-well-b2dfcd'];
export function grassTex() { const t = canvasTex(1024, 1024, (g, W, H) => { const R = rng(3); g.fillStyle = '#5c9a35'; g.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * H, r = 60 + R() * 160, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, R() < 0.5 ? 'rgba(130,180,60,.35)' : 'rgba(50,110,35,.35)'); gr.addColorStop(1, 'rgba(90,150,50,0)'); g.fillStyle = gr; for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } } for (let i = 0; i < 26000; i++) { const x = R() * W, y = R() * H; g.strokeStyle = ['#4d8a2b', '#7ab845', '#69a83a', '#3d7422', '#93c557'][i % 5]; g.globalAlpha = 0.7; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 * (R() - 0.5), y - 5 - 9 * R()); g.stroke(); } g.globalAlpha = 1; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
export const tunnelPoly = () => [[TN.a0, 0], [TN.a0, TN.floor], [TN.b1, TN.floor], [TN.b1, 0], [TN.b0, 0], [TN.b0, TN.ceil], [TN.a1, TN.ceil], [TN.a1, 0]];

export function farm(scene, pf, pfMany) {
  const w = {}, back = new THREE.Group(), front = new THREE.Group(); scene.add(back, front); w.back = back; w.front = front; w.ffence = new THREE.Group(); scene.add(w.ffence);
  const gm = std({ map: grassTex(), roughness: 0.95, side: THREE.DoubleSide });
  const surf = (poly, holes = []) => { const sh = new THREE.Shape(V2(poly)); holes.forEach((h) => sh.holes.push(new THREE.Path(V2(h)))); const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(-Math.PI / 2); const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 26, P.getZ(i) / 26); const m = new THREE.Mesh(g, gm); m.receiveShadow = true; return m; };
  const big = [[-500, 0], [500, 0], [500, 420], [-500, 420]], e = 0.001;
  w.surf0 = surf(big); w.surf1 = surf(big, [[[TN.a0, e], [TN.a0, TN.d], [TN.a1, TN.d], [TN.a1, e]], [[TN.b0, e], [TN.b0, TN.d], [TN.b1, TN.d], [TN.b1, e]]]); back.add(w.surf0, w.surf1);
  front.add(surf([[-500, -400], [500, -400], [500, 0], [-500, 0]]));
  // the cut: brown soil, carved
  const soil = cutMat({ color: '#ffd9b0', roughness: 0.95 }); soil.map = soilTex(); soil.normalScale.set(0.9, 0.9);
  const uvw = (g, s = 34) => { const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + 600) / s, (P.getY(i) + 600) / s); return g; };
  const cutG = new THREE.Group(); scene.add(cutG); w.cut = cutG;
  const face = (hole) => { const sh = new THREE.Shape(V2([[-220, -120], [220, -120], [220, 0], [-220, 0]])); if (hole) { const tp = tunnelPoly().map(([x, y]) => [x, y === 0 ? -e : y]); sh.holes.push(new THREE.Path(V2(tp))); } const m = new THREE.Mesh(uvw(new THREE.ShapeGeometry(sh, 2)), soil); m.receiveShadow = true; cutG.add(m); return m; };
  w.face0 = face(false); w.face1 = face(true);
  w.plugP = new THREE.Plane(v3(1, 0, 0), 0); { const pm = soil.clone(); pm.clippingPlanes = [w.plugP]; w.plug = new THREE.Mesh(uvw(new THREE.ShapeGeometry(new THREE.Shape(V2(tunnelPoly())), 2)), pm); w.plug.position.z = -0.01; w.plug.receiveShadow = true; cutG.add(w.plug); }
  { const g0 = new THREE.ExtrudeGeometry(new THREE.Shape(V2(tunnelPoly())), { depth: TN.d, bevelEnabled: false }); const g = g0.index ? g0.toNonIndexed() : g0; g.translate(0, 0, -TN.d); const P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { if (Math.abs(N.getZ(i)) > 0.5) uv.setXY(i, P.getX(i) / 20, P.getY(i) / 20); else uv.setXY(i, (P.getX(i) + P.getY(i)) / 20, P.getZ(i) / 20); }
    // drop the front cap (z = 0) and the shafts' tops: keep the walls + the back, faces turned inward
    const np = [], nn = [], nu = []; for (let i = 0; i < P.count; i += 3) { if ((Math.abs(N.getZ(i)) > 0.5 && P.getZ(i) > -0.01) || (Math.abs(N.getY(i)) > 0.5 && P.getY(i) > -0.01)) continue; for (const j of [0, 2, 1]) { np.push(P.getX(i + j), P.getY(i + j), P.getZ(i + j)); nn.push(-N.getX(i + j), -N.getY(i + j), -N.getZ(i + j)); nu.push(uv.getX(i + j), uv.getY(i + j)); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(np, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(nu, 2)); const tm = soil.clone(); tm.color.set('#8a5530'); tm.normalMap = null; w.trench = new THREE.Mesh(bg, tm); w.trench.receiveShadow = true; cutG.add(w.trench); }
  // timbers + ladders in the tunnel
  w.timber = new THREE.Group(); cutG.add(w.timber); const tw = std({ color: '#8a5a30' }); w.tim = [];
  for (const x of [-20, -14, -8]) { const g = new THREE.Group(); const b = (a, b2, c, X, Y, Z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b2, c), tw); m.position.set(X, Y, Z); m.castShadow = m.receiveShadow = true; g.add(m); }; b(0.7, 6.9, 0.7, x, TN.floor + 3.45, -5.4); b(0.8, 0.6, 5.8, x, TN.ceil - 0.3, -3); g.userData.x = x; w.timber.add(g); w.tim.push(g); }
  for (const x of [TN.a0 + 1.3, TN.b0 + 1.4]) { const l = pf('rustic-wooden-ladder-a40b5f', { x, y: TN.floor, z: -5.4, s: 1.02 }); l.userData.x = x; w.timber.add(l); w.tim.push(l); }
  // embedded stones + a grass fringe on the cut's edge
  { const R = rng(9); for (let i = 0; i < 46; i++) { const x = -90 + R() * 180, y = -3 - R() * 46; if (x > TN.a0 - 3 && x < TN.b1 + 3 && y > TN.floor - 3) continue; cutG.add(pf('garden-rock-7f5d60', { x, y, z: -0.8, s: 0.5 + R() * 1.2, ry: R() * 6, rx: R() * 3 })); }
    const list = []; for (let i = 0; i < 620; i++) { const x = -110 + i * 0.36 + R(); if ((x > PEN.x0 - 0.4 && x < PEN.x1 + 0.4) || Math.abs(x) < ST.R + 0.4) continue; list.push({ x, z: -0.25 - R() * 0.6, s: 0.5 + R() * 0.6, ry: R() * 6 }); } const gt = pfMany('grass-tuft-62e90c', list); gt.traverse((o) => { if (o.isMesh) o.material = std({ color: '#5f9e38' }); }); back.add(gt); }
  const green = (g, c) => { g.traverse((o) => { if (o.isMesh) { o.material = std({ color: c, roughness: 0.9 }); } }); return g; };
  // the house, the barn, the yard
  const put = (id, x, z, s = 1, ry = 0, y = 0, par = back) => { const m = pf(id, { x, y, z, s, ry }); par.add(m); return m; };
  w.barn = put('red-barn-d41683', 32, -46, 1.15, -0.25); w.house = put('porch-front-cottage-620c29', -46, -52, 1.05, 0.3);
  put('windpump-tower-1633a9', 8, -78, 1.5); put('compact-tractor-35b84b', 52, -24, 1.1, 2.2, 2.0); put('wooden-hand-cart-3ae5b5', 22, -20, 1, 0.7, 1.35); put('scarecrow-334079', 66, -62, 1.5, -0.4); put('stone-well-b2dfcd', -14, -40, 1.0);
  for (const [x, z] of [[14, -38], [17, -39], [15.5, -41]]) put('barrel-aadc94', x, z, 1, x); for (const [x, z, y] of [[40, -18, 0], [43.5, -18.5, 0], [41.8, -18.2, 1.75]]) put('hay-bale-079e8c', x, z, 1, 0.1, y);
  put('flower-bed-708e73', -36, -33, 1.2); put('berry-bush-ee4812', -62, -36, 1.5); put('berry-bush-ee4812', 50, -34, 1.6);
  { const R = rng(17); for (let i = 0; i < 64; i++) { const x = -230 + i * 7.3 + R() * 5, z = -95 - R() * 95; put(i % 3 ? 'oak-tree-50ee7c' : 'apple-tree-ef0ba0', x, z, i % 3 ? 1.1 + R() * 0.7 : 1.7 + R() * 0.8, R() * 6); }
    for (const [x, z] of [[-70, -34], [70, -40], [-78, -60], [84, -70], [-26, -70], [56, -76]]) put('apple-tree-ef0ba0', x, z, 2.1, R() * 6);
    const wl = []; for (let r = 0; r < 12; r++) for (let i = 0; i < 46; i++) wl.push({ x: 60 + i * 2.3 + R(), z: -66 - r * 2.4, s: 1.1 + R() * 0.5, ry: R() * 6 }); back.add(pfMany('wheat-crop-7e08e6', wl)); back.add(pfMany('wheat-crop-7e08e6', wl.map((p) => ({ ...p, x: -p.x - 14 }))));
    const sf = []; for (let i = 0; i < 16; i++) sf.push({ x: 8 + i * 2.1, z: -66 - R() * 3, s: 1.3 + R() * 0.4, ry: R() * 0.6 }); back.add(pfMany('sunflower-80ce15', sf));
    const scat = (n, x0, x1, z0, z1, par) => { const gl = [], fl = []; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); if ([[-19, 9], [22, 14], [17.8, 12], [26.2, 12], [17, 10], [-2.6, 20.5], [4.6, 16.5]].some(([a, b]) => Math.hypot(x - a, z - b) < 2.2) || (x > -30 && x < -21 && z > -1 && z < 16) || Math.hypot(x, z) < ST.R + 1 || (x > PEN.x0 - 1 && x < PEN.x1 + 1 && z > PEN.z0 - 1 && z < 1)) continue; (i % 5 ? gl : fl).push({ x, z, s: 0.7 + R() * 0.9, ry: R() * 6 }); } par.add(green(pfMany('grass-tuft-62e90c', gl), '#69a83c')); par.add(pfMany('wildflower-68d3a1', fl)); };
    scat(1100, -90, 120, -90, -1.5, back); scat(800, -70, 120, 1, 46, front);
    // scattered straw round the stack
    const lit = (z0, z1) => straws(600, (R2) => { const a = R2() * Math.PI * 2, r = ST.R + R2() * R2() * 9, x = Math.cos(a) * r, z = Math.sin(a) * r; return z > z0 && z < z1 ? { p: v3(x, 0.08, z), n: v3(0, 0.1, 0), flat: true } : null; }, 77);
    back.add(lit(-40, -0.3)); front.add(lit(0.3, 40)); }
  // hills + clouds
  { const g = new THREE.PlaneGeometry(1600, 500, 120, 40); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) - 440, d = -z - 190; P.setXYZ(i, x, (d > 0 ? Math.min(1, d / 160) * (34 + 20 * Math.sin(x * 0.009 + 1) + 10 * Math.sin(x * 0.023)) : 0) - 0.5, z); } g.computeVertexNormals(); back.add(new THREE.Mesh(g, std({ color: '#6f9c48', roughness: 1 })));
    const cm = std({ color: '#ffffff', roughness: 1, emissive: '#fff0dc', emissiveIntensity: 0.45 }), R = rng(5), geo = new THREE.IcosahedronGeometry(1, 2); for (const [x, y, z, s] of [[-120, 150, -420, 26], [40, 185, -460, 32], [190, 140, -430, 24], [-260, 120, -440, 28], [100, 110, -480, 18], [-20, 120, -470, 16], [300, 170, -440, 26]]) for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(geo, cm); const q = 1 - Math.abs(k - 4) / 5.2, sz = s * (0.25 + q * (0.4 + R() * 0.35)); b.position.set(x + (k - 4) * s * 0.42, y + sz * 0.55 * (0.7 + R() * 0.4), z + R() * 12); b.scale.set(sz, sz * 0.85, sz); back.add(b); } }
  // the pig pen: mud, a fence on three sides (and the front, in exteriors), a trough, poo
  { const pen = new THREE.Group(); back.add(pen); const mt = canvasTex(256, 256, (g, W) => { const R = rng(12); g.fillStyle = '#5f3f26'; g.fillRect(0, 0, W, W); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,24,12' : '130,92,58'},.3)`; g.beginPath(); g.ellipse(R() * W, R() * W, 3 + R() * 12, 2 + R() * 6, 0, 0, 7); g.fill(); } }); mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
    const mudM = std({ map: mt, roughness: 0.45 }); const mud = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 10, uv.getY(i) * (z1 - z0) / 10); const m = new THREE.Mesh(g, mudM); m.position.set((x0 + x1) / 2, 0.06, (z0 + z1) / 2); m.receiveShadow = true; pen.add(m); };
    mud(PEN.x0, TN.a0, PEN.z0, 0); mud(TN.a1, PEN.x1, PEN.z0, 0); mud(TN.a0, TN.a1, PEN.z0, -TN.d);
    w.lid = new THREE.Mesh(new THREE.BoxGeometry(TN.a1 - TN.a0, 0.3, TN.d), mudM); w.lid.position.set((TN.a0 + TN.a1) / 2, 0, -TN.d / 2); w.lid.receiveShadow = true; pen.add(w.lid);
    const fx = (x, z, ry, par) => put('wooden-fence-section-d72055', x, z, 1, ry, 0, par);
    for (let x = PEN.x0 + 3.4; x <= PEN.x1; x += 6.3) { fx(x, PEN.z0, 0, pen); fx(x, 0.5, 0, w.ffence); } for (let z = PEN.z0 + 3; z < -2; z += 6) { fx(PEN.x0, z, Math.PI / 2, pen); fx(PEN.x1, z, Math.PI / 2, pen); }
    put('water-trough-df3ced', PEN.x0 + 5, PEN.z0 + 3.5, 1, 0.1, 0, pen);
    for (const [x, z, s] of [[-20.5, -4, 0.9], [-35.5, -2.6, 1.1], [-31, -13, 1.0], [-21.5, -13, 0.9]]) { const p = poo(s); p.position.set(x, 0.05, z); pen.add(p); } }
  return w;
}
export function poo(s = 1) { const g = new THREE.Group(), m = std({ color: '#5b3416', roughness: 0.4 }); const prof = [[0, 0], [1.15, 0.05], [1.3, 0.35], [1.0, 0.65], [1.02, 0.8], [0.95, 1.0], [0.68, 1.2], [0.7, 1.35], [0.5, 1.6], [0.2, 1.9], [0, 2.1]].map(([x, y]) => new THREE.Vector2(x, y)); const b = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), m); b.castShadow = b.receiveShadow = true; g.add(b); g.scale.setScalar(s); return g; }
// small background haystacks (full domes)
export function smallStack(k = 0.45) { const g = new THREE.Group(); const m = hayMats(); g.add(lathe(1, -1, m.mat), lathe(1, 1, m.mat), domeStraw(1300, -1, 1, 41), domeStraw(1300, 1, 1, 42)); g.scale.setScalar(k); return g; }
export function pitchfork(L = 11) {
  const g = new THREE.Group(), wd = std({ color: '#9a6434', roughness: 0.7 }), st = std({ color: '#c9ced4', metalness: 0.9, roughness: 0.25, envMapIntensity: 1.4 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, L - 2.6, 10), wd); h.position.y = (L - 2.6) / 2; g.add(h);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.18), st); bar.position.y = L - 2.5; g.add(bar); const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 10), st); fr.position.y = L - 2.8; g.add(fr);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.085, 2.5, 8), st); t.position.set(-0.75 + i * 0.5, L - 1.25, 0); g.add(t); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.userData.L = L; return g;
}
const _M = new THREE.Matrix4();
// point an object's +y from -> to; its x (the tines' spread) lies vertical when the shaft is level
export function aim(o, from, to) { const y = to.clone().sub(from).normalize(); let x = v3(0, 1, 0).addScaledVector(y, -y.y); if (x.lengthSq() < 0.05) x = v3(1, 0, 0).addScaledVector(y, -y.x); x.normalize(); const z = new THREE.Vector3().crossVectors(x, y); o.position.copy(from); o.quaternion.setFromRotationMatrix(_M.makeBasis(x, y, z)); }
export function rainFX(scene, n = 1400) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 2.0, 0.07), new THREE.MeshBasicMaterial({ color: '#d6e8ff', transparent: true, opacity: 0.6, depthWrite: false }), n); im.frustumCulled = false; scene.add(im); im.userData.noAO = true; const M = new THREE.Matrix4();
  return { set(t, k, cov) { im.visible = k > 0; if (!(k > 0)) return; let j = 0; for (let i = 0; i < n * k; i++) { const x = (R1(i) - 0.5) * 60, z = -20 + R1(i + 0.3) * 24, y = 36 - ((t * 62 + R1(i + 0.7) * 36) % 36); if (cov && Math.hypot(x, z) < ST.R && y < topY(Math.hypot(x, z)) + 1) continue; M.makeTranslation(x, y, z); im.setMatrixAt(j++, M); } im.count = j; im.instanceMatrix.needsUpdate = true; } }; }
export function flamesFX(scene, n = 150) { const g = new THREE.LatheGeometry([[0, -1], [0.5, -0.85], [0.9, -0.4], [1, 0], [0.85, 0.6], [0.55, 1.3], [0.22, 2.1], [0, 2.8]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  const mk = (c) => { const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: c }), n); im.frustumCulled = false; im.userData.noAO = true; scene.add(im); return im; }; const A = mk('#ff5a0c'), B = mk('#ffc62e'); const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  return { set(t, k) { A.visible = B.visible = k > 0; if (!(k > 0)) return; let j = 0; for (let i = 0; i < n; i++) { const g0 = clamp(k * 1.6 - R1(i + 50) * 0.6); if (g0 <= 0) continue; const y = ST.H * Math.pow(R1(i), 0.8) * 0.97, r = rAt(y), a = R1(i + 9) * Math.PI, x = Math.cos(a) * r, z = -Math.sin(a) * r * 0.9 + 0.3; if (Math.abs(x) < BX.w && y < BX.h) continue; const f = 0.6 + 0.4 * Math.sin(t * (9 + R1(i) * 8) + i), s = (0.8 + R1(i + 3) * 0.9) * g0; q.setFromAxisAngle(v3(0, 0, 1), 0.25 * Math.sin(t * 7 + i)); M.compose(v3(x, y, z), q, v3(s, s * (0.9 + f), s)); A.setMatrixAt(j, M); M.compose(v3(x, y, z + s * 0.75), q, v3(s * 0.5, s * (0.5 + f * 0.6), s * 0.5)); B.setMatrixAt(j, M); j++; } A.count = B.count = j; A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; } }; }
// flying straw, pure in t: list [{ t0, at, n, sp, up, dur, vz }]
export function strawFX(scene, n = 700) { const im = new THREE.InstancedMesh(strawGeo, std({ color: '#f0c85e', roughness: 0.7 }), n); im.frustumCulled = false; im.castShadow = true; scene.add(im); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return { set(t, list) { let k = 0; for (const s of list) { const a = t - s.t0; if (a < 0 || a > (s.dur || 1.4)) continue; for (let i = 0; i < (s.n || 40) && k < n; i++) { const h = i + s.t0 * 13.7, an = R1(h) * 6.283, sp = (s.sp || 6) * (0.3 + R1(h + 1)), up = (s.up || 9) * (0.3 + R1(h + 2)); const y = s.at.y + up * a - 13 * a * a; if (y < 0.05) continue; q.setFromEuler(e.set(R1(h + 3) * 6 + a * 7, R1(h + 4) * 6, R1(h + 5) * 6 + a * 5)); M.compose(v3(s.at.x + Math.cos(an) * sp * a, y, s.at.z + Math.sin(an) * sp * a + (s.vz || 0) * a), q, v3(1.3, 1.1 + R1(h + 6), 1.3)); im.setMatrixAt(k++, M); } } im.count = k; im.instanceMatrix.needsUpdate = true; } }; }
// the person-shaped hole in the stack's front
export function personHole(scene, x0 = 4) { const t = canvasTex(256, 360, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#23150a'; const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }; rr(96, 8, 64, 78, 20); rr(80, 82, 96, 130, 8); rr(82, 200, 42, 155, 8); rr(132, 200, 42, 155, 8); g.save(); g.translate(86, 104); g.rotate(0.75); rr(-20, 0, 40, 112, 10); g.restore(); g.save(); g.translate(170, 104); g.rotate(-2.3); rr(-20, -6, 40, 112, 10); g.restore(); });
  const ge = new THREE.PlaneGeometry(5.6, 7.4, 30, 40), P = ge.attributes.position; for (let i = 0; i < P.count; i++) { const x = x0 + P.getX(i), y = 3.9 + P.getY(i); P.setXYZ(i, x, y, surfZ(x, y) + 0.75); } const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5 })); m.visible = false; scene.add(m); return m; }
export { smooth };
