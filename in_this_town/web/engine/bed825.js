// ep825 (OddTilt remake "How you invented the bed", YouTube Short QMS3slFWc20): the set kit.
//   loadSet825()     the Polyfork models (web/assets/polyfork, credits in LICENCE_ep825.md)
//   cave(scene)      the cave: a layered sandstone shell (strata bands, noise relief) with its mouth to +z, the rocky floor (pebbles),
//                    stalactites, mushrooms, boulders, a stone-ring campfire; outside the mouth: grass, oaks, two cooling towers
//                    far off (the reference's gag). Returns { fire, steamAt, mouth }
//   bed()            the bed's stages, all at the origin (long axis x, head at +x): .grass (instanced tufts), .pad (the leather
//                    mattress, .setPad(thick, y0)), .frame (log bed frame), .springs (instanced coils), .pockets (instanced
//                    fabric pockets), .tiles (instanced quilted leather tiles); .setSprings(fn) where fn(i, x, z) -> { c, p, show }
//   beetle()         one stag beetle (Polyfork), ~0.75 studs long, facing +z; .walk(t) wiggles it
// Units: studs (S = 3.4 a metre; a person ~5.6 tall at QS 0.93).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, lerp } from './core.js';
import { canvasTex } from './props.js';
import { barkMat } from './forest.js';
import { rockGeo } from './inventcar.js';

export const S = 3.4;
export const BL = 8.4, BW = 8.4;          // the bed: length (x), width (z)
export const MT = 0.95;                   // the leather pad's thickness (full)
export const FH = 2.6;                    // the frame's slat tops
export const SH = 1.5, QH = 0.46;         // the coils' height, the quilted tiles' thickness
export const NX = 9, NZ = 9;              // the spring grid
export const MOUTH = { x: 5, z: 21.5, w: 21, h: 15.5 };

const PF = new Map();
export const PF825 = ['stalactite-cluster-6cca9a', 'mushroom-cluster-18dc1d', 'stag-beetle-base', 'stone-ring-campfire-8a0c6f',
  'broadleaf-oak-997c22', 'fern-clump-90ff4b', 'rock-outcrop-158ac3', 'moss-covered-stump-7253ab', 'berry-bush-ee4812', 'large-boulder-a29b99', 'fern-covered-boulder-2e0375'];
export async function loadSet825() {
  const ldr = new GLTFLoader();
  await Promise.all(PF825.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}
const white = (g) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; };

// ---------------- textures ----------------
function specks(w, h, base, list, seed = 1) {
  return canvasTex(w, h, (c) => {
    const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [col, n, s0, s1, a] of list) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()); c.globalAlpha = a * (0.5 + r() * 0.5); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
  });
}
const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); return t; };
// the cave floor: packed dirt with gravel
const floorTex = () => specks(1024, 1024, '#8d7458', [['#7a624a', 1600, 2, 12, 0.5], ['#a68b6c', 1400, 1.5, 8, 0.55], ['#5f4c3b', 1400, 1, 3.5, 0.85],
  ['#c2ab8c', 900, 1, 3, 0.8], ['#9b968e', 500, 2, 5, 0.9], ['#6b6560', 300, 2, 6, 0.9]], 5);
const grassTex = () => specks(512, 512, '#5f8f3e', [['#4b7a2f', 900, 2, 9, 0.55], ['#78a84e', 900, 1.5, 6, 0.55], ['#3a6524', 260, 1, 3, 0.6], ['#8f8458', 200, 2, 6, 0.4]], 3);
// the cave wall: sandstone strata (bands in v), streaks and pits
function strataTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const r = rng(17), cols = ['#8b6246', '#94694a', '#83593f', '#9b7152', '#7c5640', '#8f6a50', '#a0785a', '#866048'];
    let y = 0; while (y < h) { const bh = 14 + r() * 70, col = cols[Math.floor(r() * cols.length)], ph = r() * 6, amp = 3 + r() * 8;
      c.fillStyle = col; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + amp * Math.sin(x / 90 + ph)); c.lineTo(w, y + bh + 20); c.lineTo(0, y + bh + 20); c.fill();
      c.globalAlpha = 0.35; c.strokeStyle = '#4a3122'; c.lineWidth = 1.5 + r() * 2; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + amp * Math.sin(x / 90 + ph)); c.stroke(); c.globalAlpha = 1;
      y += bh; }
    for (let i = 0; i < 70; i++) { const x = r() * w, yy = r() * h, rr = 40 + r() * 160, g = c.createRadialGradient(x, yy, 4, x, yy, rr); g.addColorStop(0, r() < 0.5 ? 'rgba(50,34,24,0.3)' : 'rgba(190,160,130,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - rr, yy - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 9000; i++) { c.globalAlpha = 0.2 + r() * 0.3; c.fillStyle = r() < 0.55 ? '#3d2a1e' : '#c4a184'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
    for (let i = 0; i < 45; i++) { c.globalAlpha = 0.3; c.strokeStyle = '#33231a'; c.lineWidth = 1 + r() * 2.5; let x = r() * w, yy = r() * h; c.beginPath(); c.moveTo(x, yy); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; yy += 10 + r() * 30; c.lineTo(x, yy); } c.stroke(); }
    c.globalAlpha = 1;
  });
}
// leather: a warm brown hide, grain, creases, a few darker patches
export function leatherTex(seed = 4) {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(seed); c.fillStyle = '#7d4526'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const g = c.createRadialGradient(r() * w, r() * h, 2, r() * w, r() * h, 40 + r() * 120); g.addColorStop(0, r() < 0.5 ? 'rgba(60,28,12,0.35)' : 'rgba(160,90,50,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    for (let i = 0; i < 9000; i++) { c.globalAlpha = 0.18; c.fillStyle = r() < 0.5 ? '#4a240f' : '#a3623a'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 60; i++) { c.globalAlpha = 0.22; c.strokeStyle = '#3e1e0c'; c.lineWidth = 1 + r() * 1.5; c.beginPath(); const x = r() * w, y = r() * h; c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60, x + (r() - 0.5) * 120, y + (r() - 0.5) * 40); c.stroke(); }
    c.globalAlpha = 1;
  });
}
function bumpOf(seed) {
  return canvasTex(256, 256, (c, w, h) => { const r = rng(seed); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { c.fillStyle = r() < 0.5 ? '#6a6a6a' : '#9a9a9a'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } });
}
function fabricTex() {
  return canvasTex(256, 256, (c, w, h) => { const r = rng(9); c.fillStyle = '#e7dcc4'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(150,130,100,${0.12 + r() * 0.08})`; c.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(255,250,235,${0.1 + r() * 0.08})`; c.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(170,140,100,0.12)'; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 20, 4 + r() * 10, r() * 3, 0, 7); c.fill(); } });
}
function concreteTex() {
  return canvasTex(512, 512, (c, w, h) => { const r = rng(21); c.fillStyle = '#b9b5ad'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { c.fillStyle = 'rgba(90,85,80,0.18)'; c.fillRect(0, y, w, 1.5); }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(80,72,64,0.13)'; const x = r() * w; c.fillRect(x, r() * h * 0.4, 3 + r() * 10, h * (0.3 + r() * 0.6)); }
    for (let i = 0; i < 4000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(120,115,108,0.25)' : 'rgba(215,210,200,0.25)'; c.fillRect(r() * w, r() * h, 2, 2); } });
}

// ---------------- the cave ----------------
export function cave(scene) {
  const out = {};
  // the shell: the top of an ellipsoid (radii 36 x 17 x 25, centre z -2), normals inward, relief from noise; the mouth cut out at +z
  { const R = v3(36, 17, 25), cz = -2, g = new THREE.SphereGeometry(1, 220, 140, 0, Math.PI * 2, 0, Math.PI * 0.56).toNonIndexed();
    const p = g.attributes.position, r = rng(5), bumps = Array.from({ length: 40 }, () => [v3(r() - 0.5, r() * 0.8, r() - 0.5).normalize(), 0.04 + r() * 0.12, 4 + r() * 10]);
    for (let i = 0; i < p.count; i++) {
      const n = v3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      let k = 1; for (const [d, a, sh] of bumps) k += a * Math.max(0, n.dot(d)) ** sh;
      k += 0.035 * Math.sin(n.y * 60 + Math.sin(n.x * 9) * 2) + 0.02 * Math.sin(n.x * 31 + n.z * 17);     // ledges along the strata
      const y = Math.max(-1.2, n.y * R.y * k - (n.y < 0.12 ? 1.2 : 0));
      p.setXYZ(i, n.x * R.x * k, y, cz + n.z * R.z * k);
    }
    // the mouth: drop the triangles in the opening (a rough arch)
    const keep = [], tri = (j) => v3(p.getX(j), p.getY(j), p.getZ(j));
    for (let j = 0; j < p.count; j += 3) {
      const inside = (c) => { const ax = (c.x - MOUTH.x) / (MOUTH.w / 2), edge = MOUTH.h * Math.sqrt(Math.max(0, 1 - ax * ax)) * (1 + 0.12 * Math.sin(c.x * 1.7)); return c.z > 8 && Math.abs(ax) < 1 && c.y < edge - 0.6; };
      if (inside(tri(j)) && inside(tri(j + 1)) && inside(tri(j + 2))) continue;
      keep.push(j);
    }
    const pos = new Float32Array(keep.length * 9), uv = new Float32Array(keep.length * 6), uvs = g.attributes.uv;
    keep.forEach((j, k) => { for (let m = 0; m < 3; m++) { pos.set([p.getX(j + m), p.getY(j + m), p.getZ(j + m)], (k * 3 + m) * 3); uv.set([uvs.getX(j + m) * 7, p.getY(j + m) / 17], (k * 3 + m) * 2); } });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); sg.computeVertexNormals();
    const tex = rep(strataTex(), 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2.2, roughness: 0.93, side: THREE.DoubleSide });
    // the exact mouth edge, per fragment (a rough rock rim, no sliver triangles)
    const cut = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMW;').replace('void main() {', `void main() {
        float ax = (vMW.x - ${MOUTH.x.toFixed(2)}) / ${(MOUTH.w / 2).toFixed(2)};
        float edge = ${MOUTH.h.toFixed(2)} * sqrt(max(0.0, 1.0 - ax * ax)) * (1.0 + 0.12 * sin(vMW.x * 1.7)) + 0.45 * sin(vMW.x * 4.3 + vMW.y * 2.1) + 0.25 * sin(vMW.x * 9.1);
        if (vMW.z > 8.0 && abs(ax) < 1.0 && vMW.y < edge) discard;`);
    };
    mat.onBeforeCompile = cut;
    const m = new THREE.Mesh(sg, mat);
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customDepthMaterial.onBeforeCompile = cut;
    m.castShadow = m.receiveShadow = true; scene.add(m); out.shell = m;
  }
  // the floor: dirt inside, grass beyond the mouth
  { const f = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ map: rep(floorTex(), 9, 9), bumpMap: rep(bumpOf(3), 14, 14), bumpScale: 0.6, roughness: 0.97 }));
    f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshStandardMaterial({ map: rep(grassTex(), 70, 55), roughness: 1 }));
    gr.rotation.x = -Math.PI / 2; gr.position.set(0, -0.03, 24 + 350); gr.receiveShadow = true; scene.add(gr);
    // the threshold: dirt fading out over the grass (a canvas alpha strip)
    const th = new THREE.Mesh(new THREE.PlaneGeometry(60, 16), new THREE.MeshStandardMaterial({ map: rep(floorTex(), 6, 2), roughness: 1, transparent: true, depthWrite: false,
      alphaMap: canvasTex(64, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }));
    th.rotation.x = -Math.PI / 2; th.position.set(MOUTH.x, 0.01, 28); th.receiveShadow = true; scene.add(th);
  }
  // pebbles and stones on the floor (none where the bed and the rolling are)
  { const r = rng(31), n = 520, im = new THREE.InstancedMesh(white(rockGeo(1, 4, 0.55, 1)), new THREE.MeshStandardMaterial({ color: '#8c7c6c', roughness: 0.9, vertexColors: true, flatShading: true }), n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const x = (r() - 0.5) * 66, z = -24 + r() * 46;
      if (Math.abs(x) < 7 && Math.abs(z) < 5.5) continue;
      if ((x / 34) ** 2 + ((z + 2) / 23.5) ** 2 > 0.97) continue;
      const s = 0.12 + r() ** 3 * 0.9; q.setFromEuler(new THREE.Euler(r(), r() * 6, r()));
      M.compose(v3(x, s * 0.2, z), q, v3(s, s, s)); im.setMatrixAt(k, M); im.setColorAt(k, c.setHSL(0.07 + r() * 0.04, 0.12 + r() * 0.12, 0.38 + r() * 0.25)); k++;
    }
    im.count = k; im.castShadow = im.receiveShadow = true; scene.add(im);
  }
  // boulders along the walls and round the mouth
  { const r = rng(7), mat = new THREE.MeshStandardMaterial({ color: '#8a6648', roughness: 0.92, flatShading: true });
    const add = (x, z, s, seed, sq = 0.7) => { const b = new THREE.Mesh(rockGeo(s, seed, sq, 2), mat); b.position.set(x, s * sq * 0.35, z); b.rotation.y = r() * 6; b.castShadow = b.receiveShadow = true; scene.add(b); };
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2; const x = Math.cos(a) * 32, z = -2 + Math.sin(a) * 22; if (z > 12 && Math.abs(x - MOUTH.x) < 13) continue; add(x, z, 2 + r() * 3.5, i + 3); }
    for (const [x, z, s] of [[MOUTH.x - 10.5, 20.5, 3.6], [MOUTH.x + 10.8, 20.2, 3.9], [MOUTH.x - 8.6, 22.5, 2.2], [MOUTH.x + 9.2, 23, 2.4], [-14, -8, 2.0], [16, -9, 2.4]]) add(x, z, s, Math.round(x * 3 + z));
  }
  // stalactites, mushrooms, a campfire, ferns and a stump at the mouth
  {   // (a Polyfork overhang arch closed the mouth: boulders frame it instead)
    const r = rng(12);
    for (let i = 0, k = 0; i < 80 && k < 16; i++) { const x = (r() - 0.5) * 56, z = -22 + r() * 30; if (Math.hypot(x, z * 1.3) < 15) continue; k++;
      const st = pf('stalactite-cluster-6cca9a', { x, y: 0, z, s: 0.32 + r() * 0.3, ry: r() * 6 });
      st.rotation.z = Math.PI; st.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(st);
      const hit = new THREE.Raycaster(v3(x, 0.5, z), v3(0, 1, 0)).intersectObject(out.shell, false)[0]; if (!hit) { k--; continue; } const top = hit.point.y;
      st.position.y += top - b.max.y + 0.9; scene.add(st); }
    for (const [x, z, s, ry] of [[-21, -10, 2.6, 0.3], [-24, 2, 2.0, 2], [22, -11, 2.3, 1], [-9, -17, 1.8, 2.5], [13, -17, 2.2, 4]]) scene.add(pf('mushroom-cluster-18dc1d', { x, z, s, ry }));
    out.campfire = pf('stone-ring-campfire-8a0c6f', { x: -15, z: -6.5, s: 0.85, ry: 0.4 }); scene.add(out.campfire);
    for (const [x, z, s, ry] of [[MOUTH.x - 8, 25, 1.1, 0.4], [MOUTH.x + 8.5, 26, 1.2, 2.1], [MOUTH.x - 12, 27, 1.0, 1], [MOUTH.x + 13, 28, 1.0, 3]]) scene.add(pf('fern-clump-90ff4b', { x, z, s, ry }));
    scene.add(pf('moss-covered-stump-7253ab', { x: MOUTH.x + 12, z: 31, s: 1.0, ry: 1 }));
    scene.add(pf('berry-bush-ee4812', { x: MOUTH.x - 14, z: 33, s: 1.1, ry: 2 }));
    scene.add(pf('fern-covered-boulder-2e0375', { x: MOUTH.x - 17, z: 29, s: 0.9, ry: 0.6 }));
    scene.add(pf('rock-outcrop-158ac3', { x: 21, z: -4, s: 0.7, ry: 2.2 }));
    scene.add(pf('large-boulder-a29b99', { x: -26, z: -6, s: 0.8, ry: 0.4 }));
  }
  // outside: an orchard of oaks, far hills, the two cooling towers with steam
  { const r = rng(44);
    for (let i = 0; i < 34; i++) { const x = MOUTH.x + (r() - 0.5) * 180, z = 40 + r() * 140; if (Math.abs(x - (-6 + 0.37 * (z + 9.5))) < 16 + z * 0.05) continue; scene.add(pf('broadleaf-oak-997c22', { x, z, s: 0.8 + r() * 0.5, ry: r() * 6 })); }
    const hm = new THREE.MeshStandardMaterial({ color: '#6f8a58', roughness: 1, flatShading: true });
    for (let i = 0; i < 7; i++) { const h = new THREE.Mesh(rockGeo(60 + r() * 50, 50 + i, 0.32, 2), hm); h.position.set(MOUTH.x - 260 + i * 90, -6, 380 + r() * 80); scene.add(h); }
    const prof = []; for (let i = 0; i <= 24; i++) { const u = i / 24, y = u * 62, rr = 15 + 22 * ((u - 0.68) ** 2) / 0.46; prof.push(new THREE.Vector2(rr, y)); }
    const tg = new THREE.LatheGeometry(prof, 64), tm = new THREE.MeshStandardMaterial({ map: rep(concreteTex(), 3, 1), roughness: 0.85, side: THREE.DoubleSide });
    out.towers = [];
    for (const [x, z] of [[96, 300], [128, 335]]) { const t = new THREE.Mesh(tg, tm); t.position.set(x, -1, z); t.castShadow = true; t.receiveShadow = true; scene.add(t); out.towers.push(v3(x, 61, z)); }
  }
  return out;
}

// ---------------- the bed ----------------
// grass tuft: seven bent blades in a fan
function tuftGeo() {
  const parts = [], r = rng(3);
  for (let b = 0; b < 9; b++) {
    const a = b / 9 * Math.PI * 2 + r() * 0.4, h = 0.55 + r() * 0.4, lean = 0.25 + r() * 0.35, w = 0.07;
    const pos = [], col = [], idx = [], N = 4;
    for (let k = 0; k <= N; k++) { const u = k / N, ww = w * (1 - u), x = Math.cos(a) * lean * u * u, z = Math.sin(a) * lean * u * u, y = h * u;
      pos.push(x - Math.sin(a) * ww, y, z + Math.cos(a) * ww, x + Math.sin(a) * ww, y, z - Math.cos(a) * ww);
      const c = new THREE.Color('#3f6b25').lerp(new THREE.Color('#9cc35d'), u); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
    for (let k = 0; k < N; k++) { const i = k * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g);
  }
  return mergeGeometries(parts);
}
function helixGeo(r = 0.36, h = 1, turns = 5.5, wire = 0.045) {
  class Helix extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { const a = u * turns * Math.PI * 2; return o.set(Math.cos(a) * r, u * h, Math.sin(a) * r); } }
  return new THREE.TubeGeometry(new Helix(), 220, wire, 6, false);
}
// a rough log along x (bark), length L, radius R
function logGeo(L, R, seed) {
  const g = new THREE.CylinderGeometry(R, R * 1.04, L, 14, 6, false), p = g.attributes.position, r = rng(seed);
  const ph = r() * 6; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.06 * Math.sin(a * 5 + ph) + 0.04 * Math.sin(y * 2.3 + ph); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); g.rotateZ(Math.PI / 2); return white(g);
}
export function bed() {
  const g = new THREE.Group();
  const leather = leatherTex(4); leather.wrapS = leather.wrapT = THREE.RepeatWrapping;
  const lm = new THREE.MeshStandardMaterial({ map: leather, bumpMap: bumpOf(6), bumpScale: 0.5, roughness: 0.82, color: '#ffffff' });
  // grass tufts (instanced; placed by the episode)
  { const n = 230, im = new THREE.InstancedMesh(tuftGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), n);
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; const M = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, M);
    g.add(im); g.grass = im; }
  // the leather pad (y-scaled for its thickness)
  { const pad = new THREE.Mesh(new RoundedBoxGeometry(BL, 1, BW, 5, 0.34), lm); pad.castShadow = pad.receiveShadow = true; g.add(pad); g.pad = pad;
    // stitching: a darker seam round the top edge
    const seam = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 4), new THREE.MeshStandardMaterial({ color: '#3a1d0c', roughness: 0.8 }));
    seam.rotation.set(Math.PI / 2, 0, Math.PI / 4); seam.scale.set(BL / 2 * 1.28, BW / 2 * 1.28, 1); seam.visible = false; g.add(seam);
    g.setPad = (thick, y0 = 0) => { pad.visible = thick > 0.01; pad.scale.set(1, Math.max(0.01, thick), 1); pad.position.y = y0 + thick / 2; }; }
  // the frame: four corner posts, side and end rails, slats, rope lashings
  { const fr = new THREE.Group(), bm = barkMat('#7a5a40');
    const post = (x, z) => { const m = new THREE.Mesh(logGeo(FH + 0.25, 0.34, Math.round(x * 7 + z * 3)), bm); m.rotation.z = Math.PI / 2; m.position.set(x, (FH + 0.25) / 2, z); return m; };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) fr.add(post(sx * (BL / 2 - 0.1), sz * (BW / 2 - 0.1)));
    for (const sz of [-1, 1]) { const m = new THREE.Mesh(logGeo(BL + 0.9, 0.3, 11 + sz), bm); m.position.set(0, FH - 0.34, sz * (BW / 2 - 0.1)); fr.add(m); }
    for (const sx of [-1, 1]) { const m = new THREE.Mesh(logGeo(BW + 0.7, 0.28, 21 + sx), bm); m.rotation.y = Math.PI / 2; m.position.set(sx * (BL / 2 - 0.1), FH - 0.36, 0); fr.add(m); }
    const nS = 10; for (let i = 0; i < nS; i++) { const x = -BL / 2 + 0.45 + i * (BL - 0.9) / (nS - 1), m = new THREE.Mesh(logGeo(BW - 0.2, 0.17, 40 + i), bm); m.rotation.y = Math.PI / 2; m.position.set(x, FH - 0.17, 0); fr.add(m); }
    const rope = new THREE.MeshStandardMaterial({ color: '#b59a6a', roughness: 0.95 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.05, 6, 18), rope); t.rotation.x = Math.PI / 2; t.position.set(sx * (BL / 2 - 0.1), FH - 0.55 + k * 0.13, sz * (BW / 2 - 0.1)); fr.add(t); }
    fr.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    g.add(fr); g.frame = fr; }
  // the springs, the pockets, the tiles: one grid of NX x NZ
  { const n = NX * NZ, cell = v3(BL / NX, 0, BW / NZ);
    g.cells = []; for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) g.cells.push(v3(-BL / 2 + cell.x * (i + 0.5), 0, -BW / 2 + cell.z * (k + 0.5)));
    const steel = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.92, roughness: 0.28 });
    g.springs = new THREE.InstancedMesh(helixGeo(0.36, 1, 5.5, 0.05), steel, n);
    const prof = []; for (let j = 0; j <= 12; j++) { const u = j / 12; prof.push(new THREE.Vector2(0.44 + 0.05 * Math.sin(Math.PI * u) - (u < 0.06 ? (0.06 - u) * 2 : 0) - (u > 0.94 ? (u - 0.94) * 2 : 0), u)); }
    g.pockets = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 24), new THREE.MeshStandardMaterial({ map: fabricTex(), roughness: 0.9, color: '#fffaf0' }), n);
    g.tiles = new THREE.InstancedMesh(new RoundedBoxGeometry(cell.x - 0.05, QH, cell.z - 0.05, 4, 0.17), lm, n);
    for (const im of [g.springs, g.pockets, g.tiles]) { im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    // fn(i, cellPos) -> { c: compression (0 = full height SH), p: the pocket's grow (0..1), show: springs shown, y: the frame's top }
    g.setSprings = (fn) => {
      g.cells.forEach((cp, i) => {
        const o = fn(i, cp), h = SH * (1 - o.c), y0 = o.y ?? FH;
        M.compose(v3(cp.x, y0, cp.z), Q, o.show ? v3(1, h, 1) : v3(0, 0, 0)); g.springs.setMatrixAt(i, M);
        const ps = o.show ? o.p : 0; M.compose(v3(cp.x, y0 + h * (1 - ps) * 0.5 * 0, cp.z), Q, ps > 0.001 ? v3(Math.min(1, 0.6 + 0.4 * ps), h * ps, Math.min(1, 0.6 + 0.4 * ps)) : v3(0, 0, 0)); g.pockets.setMatrixAt(i, M);
        M.compose(v3(cp.x, y0 + h + QH / 2, cp.z), Q, o.show ? v3(1, 1, 1) : v3(0, 0, 0)); g.tiles.setMatrixAt(i, M);
      });
      for (const im of [g.springs, g.pockets, g.tiles]) im.instanceMatrix.needsUpdate = true;
    };
  }
  return g;
}

// ---------------- a stag beetle ----------------
export function beetle(seed = 1) {
  const src = PF.get('stag-beetle-base'), m = SkeletonUtils.clone(src.scene), g = new THREE.Group();
  m.scale.setScalar(0.034 * S); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  g.add(m);
  const clip = src.animations?.find((a) => /walk|crawl|run/i.test(a.name)) || src.animations?.[0];
  const mix = clip ? new THREE.AnimationMixer(m) : null; if (mix) mix.clipAction(clip).play();
  g.walk = (t) => { if (mix) mix.setTime((t + seed * 0.37) % (clip.duration || 1)); else m.position.y = 0.02 * Math.abs(Math.sin(t * 30 + seed)); };
  g.hasAnim = !!mix; g.clipNames = (src.animations || []).map((a) => a.name);
  return g;
}
