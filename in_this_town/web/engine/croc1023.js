// croc1023: the models of "Can a Bullet Kill a Crocodile?" (ep1023): the crocodile (ep997's Sketchfab model, here with a
// walking gait for its four legs, a breathing body and a steel-plate "armour" overlay), the gorilla (an arm rig on a static
// mesh), the crocodile skull, the Makarov pistol, the body cross-section (scutes, skin, muscle, spine) and the bullet.
// Units: world = metres x S (S 3.4). The crocodile is built in croc units (75 a crocodile, nose to tail) then scaled by CK.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, v3 } from './core.js';
import * as T7 from './toaster769.js';
const { S, hash } = T7;
export const CK = 0.062;                                   // metres a croc unit: 4.65 m nose to tail
const D = '/web/assets/models/';
const SRC = {};
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export async function load() {
  const L = new GLTFLoader();
  const [c, rig, go, sk, pi] = await Promise.all([L.loadAsync(D + 'sf997_croc/model.glb'), fetch(D + 'sf997_croc/rig.json').then((r) => r.json()),
    L.loadAsync(D + 'sf1023_gorilla/model.glb'), L.loadAsync(D + 'sf1023_skull/model.glb'), L.loadAsync(D + 'sf1023_pistol/model.glb')]);
  const by = (s) => Float32Array.from(atob(s), (x) => x.charCodeAt(0) / 255);
  let mesh; c.scene.traverse((o) => { if (o.isMesh) mesh = o; });
  const g = mesh.geometry.clone(), swap = (at, k) => { const n = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { n[i * 3] = at.getX(i) * k; n[i * 3 + 1] = at.getZ(i) * k; n[i * 3 + 2] = -at.getY(i) * k; } return new THREE.BufferAttribute(n, 3); };
  g.setAttribute('position', swap(g.attributes.position, 0.01)); g.setAttribute('normal', swap(g.attributes.normal, 1)); g.deleteAttribute('tangent'); g.deleteAttribute('uv1');
  // the legs: which leg a vertex belongs to and how much (out from the body, low down)
  const P = g.attributes.position.array, n = P.length / 3, legW = new Float32Array(n), legI = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const front = z > -2;
    const w = sm(4.0, 6.8, Math.abs(x)) * (front ? sm(-1, 2.5, z) * (1 - sm(14, 17, z)) : sm(-19, -16, z) * (1 - sm(-4, -1.5, z))) * (1 - sm(7.5, 9.5, y));
    legW[i] = w; legI[i] = (front ? 0 : 2) + (x > 0 ? 0 : 1); }
  Object.assign(SRC, { geo: g, mat: mesh.material, jaw: by(rig.jaw), head: by(rig.head), legW, legI, gor: go.scene, skull: sk.scene, pistol: pi.scene });
}
// ---------------------------------------------------------------- the crocodile
// .pose({ jaw, head, sway, ph, gait, stride, lift }) : jaw + opens the lower jaw; gait = the walk cycle's phase (radians), stride its size
export function croc() {
  const g = new THREE.Group(), geo = new THREE.BufferGeometry(); const P0 = SRC.geo.attributes.position.array, N0 = SRC.geo.attributes.normal.array;
  geo.setAttribute('position', new THREE.BufferAttribute(P0.slice(), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N0.slice(), 3)); geo.setAttribute('uv', SRC.geo.attributes.uv);
  geo.setAttribute('rest', new THREE.BufferAttribute(P0, 3)); geo.setIndex(Array.from(SRC.geo.index.array));
  const U = { uArmor: { value: 0 }, uGlow: { value: 0 } };
  const mat = SRC.mat.clone(); mat.side = THREE.DoubleSide; mat.metalness = 0; mat.metalnessMap = null; mat.roughness = 0.62;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform float uArmor, uGlow;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.7)) * vec3(0.9, 0.92, 0.7);
      if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.45, 0.12, 0.1);
      float arm = 0.0;
      if (uArmor > 0.001) { vec2 q = vec2(vR.z * 0.55 + vR.y * 0.2, vR.x * 0.9 + vR.y * 0.55); vec2 f = abs(fract(q) - 0.5);
        float edge = smoothstep(0.43, 0.48, max(f.x, f.y)); float top = smoothstep(2.0, 6.0, vR.y);
        arm = uArmor * top; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.1, 0.11, 0.12), vec3(0.95, 0.68, 0.32), edge), arm * 0.85); }
      diffuseColor.rgb += uGlow * vec3(0.55, 0.12, 0.06);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(clamp(roughnessFactor, 0.4, 1.0), 0.3, arm);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.7, arm);');
  };
  mat.customProgramCacheKey = () => 'croc1023';
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.scale.setScalar(CK * S); g.add(m); g.mesh = m; g.U = U;
  const p = geo.attributes.position, nA = geo.attributes.normal, n = p.count, LW = SRC.legW, LI = SRC.legI; let key = '';
  const PIV = [[5.2, 8.5], [-5.2, 8.5], [5.0, -10.5], [-5.0, -10.5]], PH = [0, Math.PI, Math.PI, 0];   // diagonal pairs move together
  const warp = (x, y, z, o, out) => { const bx = (z < 2 ? o.sway * Math.sin(o.ph + z * 0.13) * Math.min(1, (2 - z) / 40) * 6 : 0) + (z > 8 ? o.sway * Math.sin(o.ph + 1.0) * (z - 8) * 0.04 : 0); out[0] = x + bx; out[1] = y + o.lift * Math.max(0, z - 3) ** 1.5 * 0.02 + o.bob; out[2] = z; return out; };
  const o3 = [0, 0, 0];
  g.pose = ({ jaw = -0.2, head = 0, sway = 0, ph = 0, lift = 0, gait = 0, stride = 0 } = {}) => {
    const k = [jaw, head, sway, ph, lift, gait, stride].map((x) => x.toFixed(4)).join(); if (k === key) return; key = k;
    const o = { sway, ph, lift, bob: stride * 0.45 * Math.abs(Math.sin(gait)) }; g.st = { jaw, head, ...o };
    const sw = PIV.map((_, l) => stride * 0.55 * Math.sin(gait + PH[l])), up = PIV.map((_, l) => stride * 2.4 * Math.max(0, Math.cos(gait + PH[l])));
    for (let i = 0; i < n; i++) { let x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2], nx = N0[i * 3], ny = N0[i * 3 + 1], nz = N0[i * 3 + 2]; const a = jaw * SRC.jaw[i] - head * SRC.head[i];
      if (a) { const c = Math.cos(a), s = Math.sin(a), dy = y - 5.6, dz = z - 13; y = 5.6 + dy * c - dz * s; z = 13 + dz * c + dy * s; const t = ny * c - nz * s; nz = nz * c + ny * s; ny = t; }
      const w = LW[i]; if (w > 0 && stride) { const l = LI[i], [px, pz] = PIV[l], b = sw[l] * w, c = Math.cos(b), s = Math.sin(b), dx = x - px, dz = z - pz;
        x = px + dx * c + dz * s; z = pz - dx * s + dz * c; const t = nx * c + nz * s; nz = -nx * s + nz * c; nx = t; y += up[l] * w * sm(0, 3, Math.abs(x) - 4); y -= o.bob * w; }
      warp(x, y, z, o, o3); p.array[i * 3] = o3[0]; p.array[i * 3 + 1] = o3[1]; p.array[i * 3 + 2] = o3[2]; nA.array[i * 3] = nx; nA.array[i * 3 + 1] = ny; nA.array[i * 3 + 2] = nz; }
    p.needsUpdate = nA.needsUpdate = true; };
  // a rest point (croc units) -> world, following the head
  g.at = (x, y, z, hw = 0) => { const s0 = g.st || { jaw: 0, head: 0, sway: 0, ph: 0, lift: 0, bob: 0 }, a = -s0.head * hw, c = Math.cos(a), s = Math.sin(a), dy = y - 5.6, dz = z - 13; if (a) { y = 5.6 + dy * c - dz * s; z = 13 + dz * c + dy * s; } warp(x, y, z, s0, o3); g.updateMatrixWorld(true); return m.localToWorld(v3(...o3)); };
  g.pose({}); return g;
}
// ---------------------------------------------------------------- normalise a glTF scene: bake it into plain meshes, scaled to `size` metres on `axis`, the base on y 0, centred on x / z
function bake(src) { src.updateMatrixWorld(true); const g = new THREE.Group(), v = new THREE.Vector3(); src.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.clone(), pa = q.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(m.geometry.attributes.position, i); v.applyMatrix4(m.matrixWorld); pa.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); q.computeBoundingBox(); q.computeBoundingSphere(); const o = new THREE.Mesh(q, m.material); o.castShadow = o.receiveShadow = true; g.add(o); }); return g; }
function norm(g, size, axis = 'y') { const b = new THREE.Box3().setFromObject(g), sz = b.getSize(v3()), k = size * S / sz[axis], c = b.getCenter(v3());
  g.children.forEach((m) => { m.geometry.translate(-c.x, -b.min.y, -c.z); m.geometry.scale(k, k, k); m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); }); return g; }
// the gorilla: 1.75 m standing, facing +z. .pose({ armL, armR, lean }) lifts each arm (radians, about the shoulder's x axis), lean bows the body
export function gorilla() {
  const HG = 1.35, g = new THREE.Group(), body = norm(bake(SRC.gor), HG); g.add(body);
  const parts = body.children.map((m) => { m.material = m.material.clone(); m.material.roughness = 0.85; m.material.metalness = 0; const pa = m.geometry.attributes.position; return { m, rest: pa.array.slice(), nrest: m.geometry.attributes.normal.array.slice() }; });
  let b = new THREE.Box3().setFromObject(body); const H = b.max.y, Wd = b.max.x;
  g.info = { H: H / S, W: Wd / S, D: (b.max.z - b.min.z) / S };
  const f = HG / 1.75, sh = [v3(0.2 * f * S, 1.24 * f * S, 0.11 * f * S), v3(-0.2 * f * S, 1.24 * f * S, 0.11 * f * S)];   // shoulders (left = +x); the arm runs down to the knuckles at y 0.05, z 0.38 (x1.75 m)
  const A0 = [0.11 * f, 1.24 * f], A1 = [0.38 * f, 0.05 * f], AL = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]);
  const armW = (x, y, z) => { if (Math.abs(x) < 0.12 * f) return 0; if (y < 0.2 * f && z < 0.26 * f) return 0; const u = clamp(((z - A0[0]) * (A1[0] - A0[0]) + (y - A0[1]) * (A1[1] - A0[1])) / (AL * AL), -0.2, 1.35), dz = z - lerp(A0[0], A1[0], u), dy = y - lerp(A0[1], A1[1], u); const rr = lerp(1, 1.9, sm(0.7, 0.95, u)); return (1 - sm(0.13 * f * rr, 0.2 * f * rr, Math.hypot(dz, dy))) * sm(-0.15, 0.05, u); };
  let key = '';
  g.pose = ({ armL = 0, armR = 0, lean = 0, twist = 0 } = {}) => { const k = [armL, armR, lean, twist].map((x) => x.toFixed(3)).join(); if (k === key) return; key = k;
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = v3(), nn = v3();
    for (const { m, rest, nrest } of parts) { const pa = m.geometry.attributes.position, na = m.geometry.attributes.normal;
      for (let i = 0; i < pa.count; i++) { v.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]); nn.set(nrest[i * 3], nrest[i * 3 + 1], nrest[i * 3 + 2]);
        const side = v.x > 0 ? 0 : 1, w = armW(v.x / S, v.y / S, v.z / S);
        if (w > 0) { const a = (side ? armR : armL) * w; e.set(-a, 0, (side ? 1 : -1) * 0.25 * a); q.setFromEuler(e); v.sub(sh[side]).applyQuaternion(q).add(sh[side]); nn.applyQuaternion(q); }
        const wb = sm(0.35 * f, 1.05 * f, v.y / S) * (1 - 0.8 * w); if (wb > 0 && (lean || twist)) { e.set(lean * wb, twist * wb, 0); q.setFromEuler(e); v.y -= 0.6 * f * S; v.applyQuaternion(q); v.y += 0.6 * f * S; nn.applyQuaternion(q); }
        pa.setXYZ(i, v.x, v.y, v.z); na.setXYZ(i, nn.x, nn.y, nn.z); }
      pa.needsUpdate = na.needsUpdate = true; m.geometry.computeBoundingSphere(); } };
  g.pose({}); return g;
}
// the skull: 0.62 m long, the snout toward +z (set by `rot`)
function pca(g) { const P = []; const v = v3(); g.children.forEach((m) => { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) P.push(v.fromBufferAttribute(pa, i).clone()); });
  const c = P.reduce((a, p) => a.add(p), v3()).multiplyScalar(1 / P.length), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const p of P) { const d = [p.x - c.x, p.y - c.y, p.z - c.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; }
  const pow = (Mx, skip) => { let x = [1, 0.7, 0.3]; for (let k = 0; k < 60; k++) { let y = [0, 1, 2].map((i) => Mx[i][0] * x[0] + Mx[i][1] * x[1] + Mx[i][2] * x[2]); for (const s0 of skip) { const dd = y[0] * s0[0] + y[1] * s0[1] + y[2] * s0[2]; y = y.map((q, i) => q - dd * s0[i]); } const n = Math.hypot(...y); x = y.map((q) => q / n); } return x; };
  const e1 = pow(C, []), e2 = pow(C, [e1]); const a = v3(...e1), b = v3(...e2), n = new THREE.Vector3().crossVectors(a, b);   // a long, b middle (side to side), n thin (up)
  const R = new THREE.Matrix4().makeBasis(b, n, a).transpose(); g.children.forEach((m) => { m.geometry.translate(-c.x, -c.y, -c.z); m.geometry.applyMatrix4(R); m.geometry.computeVertexNormals(); m.geometry.computeBoundingBox(); }); return g; }
export function skull() { const g = new THREE.Group(), o = norm(pca(bake(SRC.skull)), 0.62, 'z'); o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.roughness = 0.5; m.material.map = null; m.material.color.set('#efe3cc'); } }); g.add(o); g.body = o; return g; }
// the pistol: 0.18 m long; g.inner is turned by the episode so the barrel points +z
export function pistol() { const g = new THREE.Group(), o = norm(bake(SRC.pistol), 0.18, 'x'); o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.metalness = 0.6; m.material.roughness = 0.4; } }); const q = new THREE.Group(); q.add(o); g.add(q); g.inner = q; g.body = o;
  // which end is the muzzle: the grip hangs below the back end
  const bb = new THREE.Box3().setFromObject(o), h = bb.max.y - bb.min.y; let sx = 0, nx = 0; const v = v3();
  o.children.forEach((m) => { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { v.fromBufferAttribute(pa, i); if (v.y < bb.min.y + 0.3 * h) { sx += v.x; nx++; } } });
  const gx = nx ? sx / nx : 0, dir = gx > 0 ? -1 : 1; q.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  const L = (bb.max.x - bb.min.x) / 2; g.muzzle = v3(0, bb.max.y - 0.018 * S, L); g.grip = v3(0, bb.min.y + 0.35 * h, -Math.abs(gx) * 0.9); g.info = { gx: gx / S, h: h / S, L: 2 * L / S, dir };
  return g; }
// the bullet: a 9 mm round nose, its tip toward +z
export function bullet() { const g = new THREE.Group(), pr = []; const r = 0.0045, L = 0.016; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pr.push(new THREE.Vector2(r * Math.sin(a) * S, (L - r + r * Math.cos(a)) * S)); } pr.reverse(); pr.push(new THREE.Vector2(r * S, 0), new THREE.Vector2(0, 0));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pr.reverse(), 24), new THREE.MeshStandardMaterial({ color: '#d88a48', metalness: 0.9, roughness: 0.25, envMapIntensity: 1.5 })); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); g.m = m; return g; }
// ---------------------------------------------------------------- the cross-section: a slice through the body, facing +z. Layers (metres): scutes, skin, muscle, the spine
const tex = (w, h, f) => T7.canvasTex(w, h, f);
export function section() {
  const g = new THREE.Group(), A = 0.62, B = 0.4, Dp = 0.22;
  const ell = (k, dy = 0, top = 1) => { const s = new THREE.Path(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.2832, y = Math.sin(a) * B * k; s.lineTo(Math.cos(a) * A * k * S, (y * (y > 0 ? top : 1) + dy) * S); } return s; };
  const ring = (k0, k1, mat, depth, o = {}) => { const sh = new THREE.Shape(ell(k1, 0, o.top ?? 1).getPoints()); if (k0 > 0) sh.holes.push(ell(k0, 0, o.top ?? 1)); const geo = new THREE.ExtrudeGeometry(sh, { depth: depth * S, bevelEnabled: true, bevelSize: 0.006 * S, bevelThickness: 0.006 * S, bevelSegments: 2, curveSegments: 64 }); geo.translate(0, 0, -depth * S); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const muscleT = tex(512, 512, (c) => { c.fillStyle = '#b8323a'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${200 + 50 * hash(i)},${70 + 60 * hash(i * 3)},${80 + 50 * hash(i * 5)},${0.25 + 0.3 * hash(i * 7)})`; c.lineWidth = 1 + 3 * hash(i * 9); const x = 512 * hash(i * 11), y = 512 * hash(i * 13); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 40, y + 10, x + 80, y - 10, x + 140, y + 4); c.stroke(); } for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(255,225,215,0.55)'; c.lineWidth = 3; c.beginPath(); const x = 512 * hash(i * 17); c.moveTo(x, 0); c.bezierCurveTo(x + 60, 170, x - 60, 340, x + 20, 512); c.stroke(); } });
  muscleT.wrapS = muscleT.wrapT = THREE.RepeatWrapping; muscleT.repeat.set(0.35, 0.35);
  const skinT = tex(256, 256, (c) => { c.fillStyle = '#f2d2b8'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(230,170,150,${0.3 * hash(i)})`; c.fillRect(256 * hash(i * 3), 256 * hash(i * 5), 3, 3); } }); skinT.wrapS = skinT.wrapT = THREE.RepeatWrapping;
  const scuteT = tex(512, 512, (c) => { c.fillStyle = '#2e3220'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const ox = x * 64 + (y % 2) * 32; const gr = c.createRadialGradient(ox + 32, y * 64 + 26, 4, ox + 32, y * 64 + 32, 34); gr.addColorStop(0, '#6a6e48'); gr.addColorStop(0.7, '#454a2e'); gr.addColorStop(1, '#1c1e12'); c.fillStyle = gr; c.beginPath(); c.roundRect(ox + 4, y * 64 + 4, 56, 56, 10); c.fill(); } });
  scuteT.wrapS = scuteT.wrapT = THREE.RepeatWrapping; scuteT.repeat.set(0.6, 0.6);
  const M = {
    scute: new THREE.MeshStandardMaterial({ map: scuteT, bumpMap: scuteT, bumpScale: 4, roughness: 0.7, color: '#ffffff' }),
    skin: new THREE.MeshStandardMaterial({ map: skinT, roughness: 0.55, color: '#ffffff' }),
    muscle: new THREE.MeshStandardMaterial({ map: muscleT, bumpMap: muscleT, bumpScale: 2, roughness: 0.38, color: '#ffffff' }),
    bone: new THREE.MeshStandardMaterial({ color: '#f4ead6', roughness: 0.5 }),
    cord: new THREE.MeshStandardMaterial({ color: '#f0c4a8', roughness: 0.5 }),
  };
  g.lay = { scute: ring(0.9, 1.0, M.scute, Dp + 0.03), skin: ring(0.82, 0.9, M.skin, Dp + 0.015), muscle: ring(0, 0.82, M.muscle, Dp) };
  // bumps of the scutes along the back
  for (let i = 0; i < 9; i++) { const a = 0.35 + i / 8 * 2.44, x = Math.cos(a) * A * 1.0, y = Math.sin(a) * B * 1.0; for (let j = 0; j < 3; j++) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.045 * S, 0.06 * S, 6), M.scute); k.position.set(x * S, y * S, (-0.04 - j * 0.08) * S); k.lookAt(k.position.clone().add(v3(x, y * 2, 0))); k.rotateX(Math.PI / 2); k.castShadow = true; g.add(k); } }
  // the spine: a vertebra (body, arch, spine and two side processes) in the upper middle
  const ver = new THREE.Group(); ver.position.set(0, 0.12 * S, 0.012 * S); g.add(ver);
  const b0 = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * S, 0.075 * S, 0.24 * S, 28), M.bone); b0.rotation.x = Math.PI / 2; b0.position.z = -0.11 * S; ver.add(b0);
  const ar = new THREE.Mesh(new THREE.TorusGeometry(0.06 * S, 0.022 * S, 12, 28, Math.PI), M.bone); ar.position.set(0, 0.075 * S, 0); ver.add(ar);
  const cd = new THREE.Mesh(new THREE.CircleGeometry(0.035 * S, 24), M.cord); cd.position.set(0, 0.075 * S, 0.003 * S); ver.add(cd);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035 * S, 0.12 * S, 0.24 * S), M.bone); sp.position.set(0, 0.19 * S, -0.11 * S); ver.add(sp);
  for (const s of [-1, 1]) { const tp = new THREE.Mesh(new THREE.CapsuleGeometry(0.022 * S, 0.17 * S, 6, 12), M.bone); tp.rotation.z = Math.PI / 2 + s * 0.15; tp.position.set(s * 0.14 * S, 0.01 * S, -0.06 * S); ver.add(tp); }
  ver.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.mats = M; return g;
}
export function mudTex(seed = 3, base = '#8a5c36') { return T7.canvasTex(512, 512, (c) => { c.fillStyle = base; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const h = hash(i * 1.3 + seed), l = 0.75 + 0.5 * hash(i * 2.1 + seed); c.fillStyle = `rgba(${(120 * l) | 0},${(84 * l) | 0},${(52 * l) | 0},${0.15 + 0.25 * h})`; const r = 2 + 10 * hash(i * 3.7 + seed); c.beginPath(); c.ellipse(512 * hash(i * 5.1 + seed), 512 * hash(i * 7.3 + seed), r, r * 0.7, 6 * h, 0, 6.3); c.fill(); } for (let i = 0; i < 90; i++) { c.strokeStyle = 'rgba(60,40,22,0.35)'; c.lineWidth = 1.5; c.beginPath(); const x = 512 * hash(i * 9 + seed), y = 512 * hash(i * 11 + seed); c.moveTo(x, y); c.lineTo(x + 30 * (hash(i) - 0.5), y + 30 * (hash(i * 2) - 0.5)); c.stroke(); } }); }
