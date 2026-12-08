// croc997: the models of "The Soldier Inside the Crocodile" (ep997): the crocodile (jaw, head, sway, the cut-away hole, the wet paint),
// the M3 and the Type 56, paint cans, the glass eye, bamboo, lotus, the raft, helmets, muddy banks.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, v3 } from './core.js';
import * as T7 from './toaster769.js';
import * as TR from './tree927.js';
import { pf } from './shadowtown.js';
const { S, hash } = T7;
export const K = 0.095;                                   // metres a croc unit (75 units: 7.1 m nose to tail)
const D = '/web/assets/models/';
const SRC = {};
export async function loadCroc() {
  const L = new GLTFLoader(), [c, m, a, rig] = await Promise.all([L.loadAsync(D + 'sf997_croc/model.glb'), L.loadAsync(D + 'sf997_m3/model.glb'), L.loadAsync(D + 'sf997_type56/model.glb'), fetch(D + 'sf997_croc/rig.json').then((r) => r.json())]);
  const by = (s) => Float32Array.from(atob(s), (x) => x.charCodeAt(0) / 255);
  let mesh; c.scene.traverse((o) => { if (o.isMesh) mesh = o; });
  // into the frame x side, y up, z snout (units; K metres each)
  const g = mesh.geometry.clone(), swap = (at, k) => { const n = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { n[i * 3] = at.getX(i) * k; n[i * 3 + 1] = at.getZ(i) * k; n[i * 3 + 2] = -at.getY(i) * k; } return new THREE.BufferAttribute(n, 3); };
  const pos = swap(g.attributes.position, 0.01), nor = swap(g.attributes.normal, 1);
  g.setAttribute('position', pos); g.setAttribute('normal', nor); g.deleteAttribute('tangent'); g.deleteAttribute('uv1');
  Object.assign(SRC, { geo: g, mat: mesh.material, jaw: by(rig.jaw), head: by(rig.head), eye: new Set(rig.eye), m3: m.scene, ak: a.scene });
}
// a crocodile; .pose({ jaw, head, sway, t, bend }) in radians: jaw + opens the lower jaw (rest is already a 13 degree gape), head + lifts the upper
export function croc({ fake = false, tint = '#ffffff' } = {}) {
  const g = new THREE.Group(), geo = new THREE.BufferGeometry(); const P0 = SRC.geo.attributes.position.array, N0 = SRC.geo.attributes.normal.array;
  geo.setAttribute('position', new THREE.BufferAttribute(P0.slice(), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N0.slice(), 3)); geo.setAttribute('uv', SRC.geo.attributes.uv);
  geo.setAttribute('rest', new THREE.BufferAttribute(P0, 3));
  const idx = SRC.geo.index.array; geo.setIndex(fake ? Array.from(idx).filter((_, i) => !SRC.eye.has((i / 3) | 0)) : Array.from(idx));
  const U = { uHole: { value: new THREE.Vector4(0, 5, 0, 0) }, uPaint: { value: 0 }, uPaintOn: { value: 0 } };   // uHole: z, y, rz, ry (croc units)
  const mat = SRC.mat.clone(); mat.side = THREE.DoubleSide; mat.color.set(tint); mat.metalness = 0; mat.metalnessMap = null; mat.roughness = 0.75;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR; uniform vec4 uHole; uniform float uPaint, uPaintOn;
      float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.62)) * vec3(0.92, 0.9, 0.62);
      float hd = 9.0;
      if (uHole.z > 0.01 && vR.x > -0.6 && vR.x < 6.2) { vec2 q = (vR.zy - uHole.xy) / uHole.zw; hd = length(q) + 0.05 * sin(atan(q.y, q.x) * 9.0); if (hd < 1.0) discard; }
      if (hd < 1.1) diffuseColor.rgb *= 0.35;
      if (!gl_FrontFacing && vR.z < 15.5) diffuseColor.rgb = vec3(0.10, 0.055, 0.035);
      float wet = 0.0;
      if (uPaintOn > 0.5) { float m = nn(vR.xz * 0.55) * 0.6 + nn(vR.xz * 1.6) * 0.4; float ell = length((vR.xz - vec2(0.3, -2.5)) / vec2(5.2, 7.0));
        float w = smoothstep(0.02, 0.06, 0.94 - ell - m * 0.55) * step(6.0, vR.y); float edge = vR.z + 2.0 * (nn(vR.xz * 1.3) - 0.5) - mix(-10.0, 3.4, uPaint);
        float left = smoothstep(-0.15, 0.15, edge); wet = w * (1.0 - left) * smoothstep(-4.0, 0.0, edge);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.83, 0.74) * (0.9 + 0.1 * nn(vR.xz * 6.0)), w * left); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.2, 0.06), wet * 0.6); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(clamp(roughnessFactor, 0.42, 1.0), 0.15, wet);');
  };
  mat.customProgramCacheKey = () => 'croc997';
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.scale.setScalar(K * S); g.add(m); g.mesh = m; g.U = U;
  const p = geo.attributes.position, nA = geo.attributes.normal, n = p.count; let key = '';
  const warp = (x, y, z, o, out) => { const bx = o.bend * Math.max(0, z - 2) ** 2 * 0.01 + (z < 2 ? o.sway * Math.sin(o.ph + z * 0.13) * Math.min(1, (2 - z) / 40) * 6 : 0) + (z > 8 ? o.sway * Math.sin(o.ph + 1.0) * (z - 8) * 0.04 : 0); out[0] = x + bx; out[1] = y + o.lift * Math.max(0, z - 3) ** 1.5 * 0.02; out[2] = z; return out; };
  const o3 = [0, 0, 0];
  g.pose = ({ jaw = -0.2, head = 0, sway = 0, ph = 0, bend = 0, lift = 0 } = {}) => {
    const k = [jaw, head, sway, ph, bend, lift].map((x) => x.toFixed(4)).join(); if (k === key) return; key = k; const o = { sway, ph, bend, lift }; g.st = { jaw, head, ...o };
    for (let i = 0; i < n; i++) { let x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2], ny = N0[i * 3 + 1], nz = N0[i * 3 + 2]; const a = jaw * SRC.jaw[i] - head * SRC.head[i];   // + : the snout end goes down
      if (a) { const c = Math.cos(a), s = Math.sin(a), dy = y - 5.6, dz = z - 13; y = 5.6 + dy * c - dz * s; z = 13 + dz * c + dy * s; const t = ny * c - nz * s; nz = nz * c + ny * s; ny = t; }
      warp(x, y, z, o, o3); p.array[i * 3] = o3[0]; p.array[i * 3 + 1] = o3[1]; p.array[i * 3 + 2] = o3[2]; nA.array[i * 3 + 1] = ny; nA.array[i * 3 + 2] = nz; }
    p.needsUpdate = nA.needsUpdate = true; };
  // a rest point (croc units) -> world, following the head / jaw
  g.at = (x, y, z, hw = 0) => { const s0 = g.st || { jaw: 0, head: 0, sway: 0, ph: 0, bend: 0, lift: 0 }, a = -s0.head * hw, c = Math.cos(a), s = Math.sin(a), dy = y - 5.6, dz = z - 13; if (a) { y = 5.6 + dy * c - dz * s; z = 13 + dz * c + dy * s; } warp(x, y, z, s0, o3); g.updateMatrixWorld(true); return m.localToWorld(v3(...o3)); };
  g.pose({}); return g;
}
// the M3: muzzle toward +z, the origin at its pistol grip; metres x S
// the model is skinned (a clone would stay at the origin): its rest pose baked into plain meshes
function bakeSkin(src) { src.updateMatrixWorld(true); const g = new THREE.Group(), v = new THREE.Vector3(); src.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.clone(), p = q.attributes.position; if (m.isSkinnedMesh) m.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(m.geometry.attributes.position, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); p.setXYZ(i, v.x, v.y, v.z); } q.deleteAttribute('skinIndex'); q.deleteAttribute('skinWeight'); q.computeVertexNormals(); g.add(new THREE.Mesh(q, m.material)); }); return g; }
export function m3() { const g = new THREE.Group(), o = bakeSkin(SRC.m3), k = 0.041; o.scale.multiplyScalar(k * S); o.position.set(-0.8 * k * S * 0, -0.1 * k * S, 2.7 * k * S); g.add(o);
  o.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; m.material = new THREE.MeshStandardMaterial({ color: /001/.test(m.material.name) ? '#3a3c40' : '#4c4f52', metalness: 0.65, roughness: 0.42 }); } });
  g.muzzle = v3(0, 0.95 * k * S, 11.8 * k * S); g.fore = v3(0, -0.9 * k * S, 6.1 * k * S); return g; }
export function ak() { const g = new THREE.Group(), q = new THREE.Group(), o = SRC.ak.clone(true), k = 0.0444; q.add(o); q.rotation.y = -Math.PI / 2; o.scale.multiplyScalar(k * S); o.position.set(3.7 * k * S, -0.4 * k * S, 0.1 * k * S); g.add(q);
  o.traverse((m) => { if (m.isMesh) { m.castShadow = true; const c = m.material.color; m.material = new THREE.MeshStandardMaterial({ color: c.r > c.b * 1.6 ? '#9a5626' : '#33353a', metalness: c.r > c.b * 1.6 ? 0 : 0.6, roughness: 0.5 }); } });
  g.fore = v3(0, 1.4 * k * S, 7.1 * k * S); return g; }
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
// a paint can: an open tin, paint inside and dripping over the lip, a handle, a label
export function paintCan(col, drip = false) {
  const g = new THREE.Group(), tin = std('#c8ccd2', { metalness: 0.9, roughness: 0.28 }), pm = std(col, { roughness: 0.25, emissive: col, emissiveIntensity: 0.12 });
  TR.cylM(0.13, 0.13, 0.3, tin, 0, 0.15, 0, g, 36); TR.cylM(0.118, 0.118, 0.012, pm, 0, 0.301, 0, g, 36);
  for (const y of [0.005, 0.295]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.13 * S, 0.008 * S, 8, 40), tin); r.rotation.x = Math.PI / 2; r.position.y = y * S; g.add(r); }
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.135 * S, 0.005 * S, 6, 30, Math.PI), tin); h.position.y = 0.24 * S; h.rotation.x = 2.3; g.add(h);
  const tx = T7.canvasTex(512, 160, (c, w, hh) => { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, w, hh); c.fillStyle = col; c.fillRect(0, 0, w, 26); c.fillRect(0, hh - 26, w, 26); c.fillStyle = '#2a2018'; c.textAlign = 'center'; c.font = '900 58px ITTInter, Arial'; for (const x of [w / 4, w * 3 / 4]) c.fillText('TOY FAN TV', x, 98, 230); });
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.1315 * S, 0.1315 * S, 0.16 * S, 40, 1, true), std('#ffffff', { map: tx, roughness: 0.6 })); lb.position.y = 0.145 * S; lb.rotation.y = -0.8; g.add(lb);
  if (drip) for (let i = 0; i < 7; i++) { const a = 0.2 + i * 0.42, l = 0.08 + 0.17 * hash(i * 3.1), d = new THREE.Mesh(new THREE.CapsuleGeometry(0.017 * S, l * S, 4, 8), pm); d.position.set(Math.sin(a) * 0.134 * S, (0.3 - l / 2) * S, Math.cos(a) * 0.134 * S); g.add(d); }
  g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g;
}
export function eyeball() {
  const g = new THREE.Group(), tx = T7.canvasTex(512, 256, (c, w, h) => { const cx = w / 2, cy = h / 2; c.fillStyle = '#e8909a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff2dc'; c.fillRect(w * 0.27, 0, w * 0.46, h);
    const gr = c.createRadialGradient(cx, cy, 4, cx, cy, 62); gr.addColorStop(0, '#fff08a'); gr.addColorStop(0.55, '#e8b020'); gr.addColorStop(0.9, '#6a4a08'); gr.addColorStop(1, '#181004'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 62, 0, 6.3); c.fill();
    c.strokeStyle = 'rgba(90,50,0,0.6)'; for (let i = 0; i < 50; i++) { const a = i * 0.1257; c.beginPath(); c.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18); c.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56); c.stroke(); } c.fillStyle = '#080604'; c.beginPath(); c.ellipse(cx, cy, 8, 54, 0, 0, 6.3); c.fill(); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 * S, 48, 32), new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })); m.rotation.y = -Math.PI / 2; g.add(m); m.castShadow = true; return g;   // the pupil looks along +z
}
export function bamboo(n = 14, R = 0.9, H = 7, seed = 1) {
  const g = new THREE.Group(), st = std('#8fae3c', { roughness: 0.4 }), nd = std('#c9c070', { roughness: 0.5 }), lf = std('#6fae2c', { side: THREE.DoubleSide, roughness: 0.6 });
  const L = new THREE.PlaneGeometry(0.06 * S, 0.5 * S, 1, 3); L.translate(0, 0.25 * S, 0); { const p = L.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / (0.5 * S); p.setX(i, p.getX(i) * Math.sin(Math.PI * clamp(0.08 + k * 0.92))); p.setZ(i, -0.18 * S * k * k); } L.computeVertexNormals(); }
  const leaves = [], o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const a = hash(i * 3.3 + seed) * 6.28, r = R * Math.sqrt(hash(i * 5.1 + seed)), q = new THREE.Group(), rr = 0.04 + 0.025 * hash(i + seed), h = H * (0.75 + 0.35 * hash(i * 7 + seed)); q.position.set(Math.cos(a) * r * S, 0, Math.sin(a) * r * S); q.rotation.set(0.1 * (hash(i * 2 + seed) - 0.5), 0, 0.14 * (hash(i * 4 + seed) - 0.5)); g.add(q);
    TR.cylM(rr * 0.75, rr, h, st, 0, h / 2, 0, q, 12); for (let y = 0.35; y < h; y += 0.42) TR.cylM(rr * 1.12, rr * 1.12, 0.025, nd, 0, y, 0, q, 12);
    for (let j = 0; j < 46; j++) { const y = 0.5 + (h - 0.4) * hash(i * 31 + j * 7.7 + seed), b = hash(j * 5 + i) * 6.28; o.position.set(q.position.x + Math.cos(b) * 0.12 * S, y * S, q.position.z + Math.sin(b) * 0.12 * S); o.rotation.set(0, b, 0); o.rotateX(1.0 + 1.2 * hash(j + i * 3)); o.scale.setScalar(0.7 + 0.9 * hash(j * 3 + i)); o.updateMatrix(); leaves.push(o.matrix.clone()); } }
  const im = new THREE.InstancedMesh(L, lf, leaves.length); leaves.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.frustumCulled = false; g.add(im); return g;
}
export function lotus(col = '#ff8fb0', open = 1) {
  const g = new THREE.Group(), pt = new THREE.SphereGeometry(0.1 * S, 12, 8); pt.scale(0.42, 1, 0.14); pt.translate(0, 0.09 * S, 0);
  const pm = std(col, { roughness: 0.5, emissive: col, emissiveIntensity: 0.15, side: THREE.DoubleSide });
  for (const [n, ti, s] of [[9, 1.15, 1], [8, 0.75, 0.95], [6, 0.35, 0.8]]) for (let i = 0; i < n; i++) { const q = new THREE.Group(); q.rotation.y = i / n * 6.283 + ti; const m = new THREE.Mesh(pt, pm); m.rotation.x = ti * open; m.scale.setScalar(s); m.castShadow = true; q.add(m); g.add(q); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.032 * S, 12, 8), std('#ffd84a')); c.position.y = 0.05 * S; g.add(c); return g;
}
export function lilyPad(r = 0.3) { const g = new THREE.CircleGeometry(r * S, 40, 0.18, 5.95); g.rotateX(-Math.PI / 2); const t = T7.canvasTex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, '#b8e05a'); gr.addColorStop(0.3, '#5fae2e'); gr.addColorStop(1, '#3c8a24'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(210,240,130,0.6)'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 128 * Math.cos(i * 0.449), 128 + 128 * Math.sin(i * 0.449)); c.stroke(); } });
  const m = new THREE.Mesh(g, std('#ffffff', { map: t, roughness: 0.45, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; }
// helmets on the brim plane (y 0): the same base radii as tree927.helmet so the ep927 head fit scales them
export function m1() { const g = new THREE.Group(), hm = std('#5c6238', { roughness: 0.62 }), pr = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pr.push(new THREE.Vector2(0.152 * S * Math.sin(a), 0.125 * S * Math.cos(a))); } pr.push(new THREE.Vector2(0.154 * S, -0.03 * S), new THREE.Vector2(0.17 * S, -0.042 * S), new THREE.Vector2(0.168 * S, -0.047 * S), new THREE.Vector2(0.15 * S, -0.034 * S));
  const l = new THREE.Mesh(new THREE.LatheGeometry(pr, 40), hm); hm.side = THREE.DoubleSide; l.scale.z = 1.12; g.add(l);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1545 * S, 0.157 * S, 0.022 * S, 40, 1, true), std('#3a3c22', { side: THREE.DoubleSide })); b.scale.z = 1.12; b.position.y = -0.008 * S; g.add(b); g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }
export function pith() { const g = new THREE.Group(), hm = std('#a89a58', { roughness: 0.85, side: THREE.DoubleSide }), pr = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pr.push(new THREE.Vector2(0.152 * S * Math.sin(a), 0.128 * S * Math.cos(a))); } pr.push(new THREE.Vector2(0.16 * S, -0.005 * S), new THREE.Vector2(0.205 * S, -0.035 * S), new THREE.Vector2(0.245 * S, -0.05 * S), new THREE.Vector2(0.24 * S, -0.056 * S), new THREE.Vector2(0.16 * S, -0.02 * S));
  const l = new THREE.Mesh(new THREE.LatheGeometry(pr, 40), hm); l.scale.z = 1.12; g.add(l); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.154 * S, 0.158 * S, 0.026 * S, 40, 1, true), std('#6a5a2c', { side: THREE.DoubleSide })); b.scale.z = 1.12; b.position.y = 0.012 * S; g.add(b); g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }
// the raft: bamboo logs lashed with rope, a plank deck, ammunition crates, rifles on them, a blue tarp, a lantern. x = length; the deck's top at RAFT_Y
export const RAFT = { L: 4.6, W: 2.2, Y: 0.36 };
export function raft(eggs = {}) {
  const g = new THREE.Group(), lg = [std('#a8944a', { roughness: 0.5 }), std('#94803c', { roughness: 0.55 }), std('#b8a458', { roughness: 0.5 })], rope = std('#d8bc84', { roughness: 0.95 });
  const n = 12; for (let i = 0; i < n; i++) { const z = (i / (n - 1) - 0.5) * RAFT.W, l = RAFT.L + 0.5 * hash(i * 3.7), c = TR.cylM(0.1, 0.1, l, lg[i % 3], (hash(i) - 0.5) * 0.2, 0.1, z, g, 16); c.rotation.z = Math.PI / 2;
    for (let x = -2; x <= 2; x += 0.55) { const r = TR.cylM(0.108, 0.108, 0.03, lg[(i + 1) % 3], x + 0.2 * hash(i), 0.1, z, g, 16); r.rotation.z = Math.PI / 2; } }
  for (const x of [-1.8, 0, 1.8]) { const c = TR.cylM(0.06, 0.06, RAFT.W + 0.3, lg[1], x, 0.24, 0, g, 12); c.rotation.x = Math.PI / 2; for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.075 * S, 0.02 * S, 6, 14), rope); t.position.set(x * S, 0.235 * S, (i / (n - 1) - 0.5) * RAFT.W * S); g.add(t); } }
  const pt = TR.plankTex('#b07a42', 4), pm = std('#ffffff', { map: pt, roughness: 0.8 }); for (let i = 0; i < 9; i++) { const b = TR.boxM(4.1 + 0.2 * hash(i), 0.05, 0.2, pm, 0.1 * (hash(i * 2) - 0.5), RAFT.Y - 0.025, (i - 4) * 0.215, g); b.rotation.y = 0.006 * (hash(i) - 0.5); }
  const cr = [[-0.05, 0, -0.35], [0.0, 0.56, -0.38], [-0.65, 0, -0.42]]; const cm = std('#ffffff', { map: TR.plankTex('#8f8a4a', 7), roughness: 0.85 }), dk = std('#5a5628', { roughness: 0.8 });
  for (const [x, y, z] of cr) { const b = new THREE.Group(); b.position.set(x * S, (RAFT.Y + y) * S, z * S); g.add(b); TR.boxM(0.9 - (y ? 0.25 : 0), 0.55, 0.6, cm, 0, 0.275, 0, b); const w = (0.9 - (y ? 0.25 : 0)) / 2; for (const sx of [-1, 1]) TR.boxM(0.07, 0.57, 0.64, dk, sx * (w - 0.06), 0.275, 0, b); TR.boxM(w * 2 + 0.02, 0.05, 0.63, dk, 0, 0.53, 0, b); if (x < -0.5) b.position.x -= 0.28 * S; }
  const stn = (txt, x, y, z, w) => { const t = T7.canvasTex(512, 128, (c) => { c.clearRect(0, 0, 512, 128); c.fillStyle = 'rgba(250,236,190,0.92)'; c.textAlign = 'center'; c.font = '900 84px ITTInter, Arial'; c.fillText(txt, 256, 94, 500); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, w / 4 * S), std('#ffffff', { map: t, transparent: true, roughness: 0.9 })); m.position.set(x * S, y * S, z * S); g.add(m); };
  stn('TOY FAN TV', 0.02, RAFT.Y + 0.84, -0.06, 0.5);
  Object.values(eggs).slice(0, 1).forEach((t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34 * S, 0.34 * S), std('#f0e6d4', { map: t })); m.position.set(-1.0 * S, (RAFT.Y + 0.3) * S, -0.105 * S); g.add(m); });
  for (let i = 0; i < 4; i++) { const r = ak(); r.position.set((-0.28 + i * 0.17) * S, (RAFT.Y + 0.2) * S, 0.07 * S); r.rotation.set(-Math.PI / 2 + 0.16, 0, 0); g.add(r); }
  { const tg = new THREE.PlaneGeometry(0.95 * S, 0.75 * S, 20, 16), p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / S, y = p.getY(i) / S, over = Math.max(0, -y - 0.05); p.setXYZ(i, x * S, (RAFT.Y + 0.012 + 0.025 * (Math.sin(x * 13) + 1) * (1 - Math.min(1, over * 4)) - over * 0.95) * S, (0.75 + Math.min(0.3, -y) + 0.09 + (over > 0 ? Math.min(0.17, over * 2) + 0.025 * Math.sin(x * 17) : 0)) * S); } tg.computeVertexNormals(); const m = new THREE.Mesh(tg, std('#2a62b8', { side: THREE.DoubleSide })); m.position.x = 0.75 * S; m.castShadow = true; g.add(m); }
  { const l = new THREE.Group(); l.position.set(0.72 * S, RAFT.Y * S, -0.6 * S); g.add(l); TR.cylM(0.03, 0.035, 1.15, lg[0], 0, 0.575, 0, l, 10); TR.boxM(0.3, 0.03, 0.03, lg[1], 0.12, 1.12, 0, l); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.075 * S, 18, 12), new THREE.MeshBasicMaterial({ color: '#ffc860', toneMapped: false })); gl.position.set(0.25 * S, 0.94 * S, 0); l.add(gl); for (const y of [0.85, 1.03]) TR.cylM(0.06, 0.08, 0.03, std('#4a4038', { metalness: 0.6 }), 0.25, y, 0, l, 14); g.lamp = v3(0.97 * S, (RAFT.Y + 0.94) * S, -0.6 * S); }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g;
}
// the mud texture: warm brown, pale dried flakes, pebbles, leaf litter
export function mudTex(seed = 3, base = '#8a5c36', leaf = true) {
  return TR.canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); let k = seed * 17; const r = () => hash(k++ * 1.37);
    const dot = (x, y, a, b, rot) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -60 || x + dx > w + 60 || y + dy < -60 || y + dy > h + 60) continue; c.beginPath(); c.ellipse(x + dx, y + dy, a, b, rot, 0, 6.3); c.fill(); } };
    for (let i = 0; i < 2600; i++) { const v = r(); c.fillStyle = v < 0.5 ? `rgba(60,34,16,${0.05 + 0.1 * r()})` : `rgba(214,164,104,${0.04 + 0.09 * r()})`; dot(r() * w, r() * h, 6 + 34 * r() * r(), 4 + 18 * r() * r(), r() * 3); }
    for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, s = 2 + 7 * r() * r(); c.fillStyle = 'rgba(40,22,10,0.5)'; dot(x + 1.5, y + 2, s, s * 0.8, 0); c.fillStyle = ['#a67c50', '#b98d5e', '#7a5a3c'][i % 3]; dot(x, y, s, s * 0.8, 0); }
    if (leaf) for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, s = 7 + 12 * r(), a = r() * 3; c.fillStyle = 'rgba(40,22,10,0.35)'; dot(x + 2, y + 3, s, s * 0.35, a); c.fillStyle = ['#b8702c', '#8f9a34', '#c99436', '#6e7a2a', '#9c4f22'][i % 5]; dot(x, y, s, s * 0.35, a); } });
}
export function terrain(w, d, seg, hf, mat, uvS = 4) { const g = new THREE.PlaneGeometry(w * S, d * S, seg, Math.round(seg * d / w)); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / S, z = p.getZ(i) / S; p.setY(i, hf(x, z) * S); uv.setXY(i, x / uvS, z / uvS); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }
// a big jungle trunk with buttress roots and a vine
export function trunk(R = 0.45, H = 9, seed = 1) { const t = TR.barkTex(seed); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); const g = new THREE.CylinderGeometry(R * 0.8 * S, R * S, H * S, 28, 30, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / S + H / 2, z = p.getZ(i), a = Math.atan2(z, x), b = 1 + Math.exp(-y * 1.6) * (0.6 + 0.8 * Math.max(0, Math.sin(a * 5 + seed)) ** 2) + 0.05 * Math.sin(a * 11 + y * 2) + 0.04 * Math.sin(y * 1.3 + seed); p.setX(i, x * b); p.setZ(i, z * b); } g.computeVertexNormals(); const m = new THREE.Mesh(g, std('#ffffff', { map: t, bumpMap: t, bumpScale: 3, roughness: 0.9 })); m.position.y = H / 2 * S; m.castShadow = m.receiveShadow = true; const q = new THREE.Group(); q.add(m); return q; }
