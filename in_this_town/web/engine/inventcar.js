// OddTilt remake "How did you invent the car?" (ep711): a stone-age meadow and everything the caveman builds.
//   meadow(scene)            grass ground with a dirt path (x axis, bends toward -z at the far end), cave rock, hills, trees, tufts
//   boulder(r, seed)         a grey low-poly rock (flat shaded), origin at its centre
//   cart()                   the wooden platform with a push rail; .top (deck height above its origin), .deck (plank group)
//   logRoll(len, r)          a log lying along z with bark and sawn ends
//   disc(r, th)              a log disc lying on its face; .hole(k) bores the centre (0..1)
//   axle(len)                a peeled wooden axle along z; .glow(k)
//   hammer()                 a stone hammer, handle along +y from the grip at the origin
//   engine()                 the big red engine (block, headers, intake, two exhaust stacks); .update(t, { run, fire })
//   smoke(scene, n)          deterministic puffs: .emit(list of { t0, pos, vel, size, dur, color })
//   fireball(scene)          the crash: .set(t, t0, pos)
//   confetti(scene, n)       .set(t, t0, centre)
//   phone()                  a small black phone with a lit screen
// Everything that moves is a pure function of t.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, clamp, smooth, lerp } from './core.js';
import { barkMat, treeShape, treeSet } from './forest.js';
import { canvasTex } from './props.js';
import { clouds } from './atmos.js';

export const PATH = { w: 11, bendX: 50 };   // the dirt path: along x at z = 0, width w; bends to -z after bendX

// ---- textures ----
function noiseCanvas(w, h, base, specks, seed = 1) {
  return canvasTex(w, h, (c) => {
    const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [col, n, s0, s1, a] of specks) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()); c.globalAlpha = a * (0.5 + r() * 0.5); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
  });
}
const grassTex = () => { const t = noiseCanvas(512, 512, '#4f8f34', [['#3d7a28', 900, 2, 9, 0.6], ['#6aa845', 900, 1.5, 6, 0.6], ['#2f6420', 300, 1, 3, 0.7], ['#86bb52', 250, 1, 2.5, 0.6]], 3); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 8; return t; };
const dirtTex = () => { const t = noiseCanvas(512, 512, '#8a6747', [['#76563a', 900, 2, 10, 0.55], ['#a07a55', 700, 1.5, 7, 0.55], ['#5e4430', 500, 1, 3, 0.8], ['#b39a80', 500, 1, 2.6, 0.9], ['#9a9590', 160, 2, 4, 0.9]], 5); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

// the path's centre line: straight along x, then an arc into -z
export function pathAt(s) {   // s: distance from x = -200
  const x = -200 + s;
  if (x <= PATH.bendX) return { p: v3(x, 0, 0), dir: v3(1, 0, 0) };
  const R = 40, a = Math.min((x - PATH.bendX) / R, Math.PI / 2), rest = Math.max(0, (x - PATH.bendX) - R * Math.PI / 2);
  const p = v3(PATH.bendX + R * Math.sin(a), 0, -R * (1 - Math.cos(a)) - rest);
  return { p, dir: v3(Math.cos(a), 0, -Math.sin(a)) };
}

function pathMesh() {
  const pts = [], uvs = [], idx = [], N = 220, L = 360, W = PATH.w;
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * L, { p, dir } = pathAt(s), nx = -dir.z, nz = dir.x;
    for (const k of [-1, 1]) { const wob = 1 + 0.08 * Math.sin(s * 0.21 + k * 2) + 0.05 * Math.sin(s * 0.53 + k); pts.push(p.x + nx * k * W / 2 * wob, 0.03, p.z + nz * k * W / 2 * wob); uvs.push(k < 0 ? 0 : 1, s / W); }
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  // a soft grass edge: alpha from the uv's x
  const tex = dirtTex(); tex.repeat.set(1.6, 1);
  const edge = canvasTex(256, 8, (c) => { const gr = c.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.12, 'rgba(255,255,255,1)'); gr.addColorStop(0.88, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 8); });
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaMap: edge, transparent: true, roughness: 0.95, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; return mesh;
}

// ---- rocks ----
const rockMats = {};
const rockMat = (c = '#9a9895') => rockMats[c] || (rockMats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true }));
export function rockGeo(r, seed = 1, sq = 0.8, detail = 2) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, rr = rng(seed);
  const bumps = Array.from({ length: 7 }, () => [v3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), 0.1 + rr() * 0.18]);
  for (let i = 0; i < p.count; i++) {
    const v = v3(p.getX(i), p.getY(i), p.getZ(i)), n = v.clone().normalize();
    let k = 1; for (const [d, a] of bumps) k += a * Math.max(0, n.dot(d)) ** 3;
    k *= 0.92 + 0.08 * Math.sin(n.x * 9 + seed) * Math.sin(n.z * 7 + seed * 2);
    v.multiplyScalar(k); v.y *= sq; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
export function boulder(r = 2, seed = 1, o = {}) {
  const m = new THREE.Mesh(rockGeo(r, seed, o.sq ?? 0.82, o.detail ?? 2), rockMat(o.color || '#a3a19c')); m.castShadow = m.receiveShadow = true; return m;
}

// the cave rock: a big flat-shaded outcrop with a dark mouth facing +z
function caveRock() {
  const g = new THREE.Group();
  const main = new THREE.Mesh(rockGeo(26, 11, 0.62, 3), rockMat('#a29f9a')); main.scale.set(1.5, 1, 0.75); main.position.y = 6; main.castShadow = main.receiveShadow = true; g.add(main);
  const side = new THREE.Mesh(rockGeo(17, 12, 0.7, 3), rockMat('#97948f')); side.position.set(30, 3, 4); side.castShadow = side.receiveShadow = true; g.add(side);
  // the mouth: a dark arch on the face, a little sunk, with a darker inside
  const sh = new THREE.Shape(); sh.moveTo(-6, 0); sh.lineTo(-6, 5.5); sh.absarc(0, 5.5, 6, Math.PI, 0, true); sh.lineTo(6, 0); sh.lineTo(-6, 0);
  const mouth = new THREE.Mesh(new THREE.ShapeGeometry(sh, 20), new THREE.MeshBasicMaterial({ color: '#0d0b0a' }));
  mouth.position.set(-4, 0.05, 18.4); mouth.rotation.y = 0.05; g.add(mouth);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.9, 6, 20, Math.PI), rockMat('#8a8782')); lip.position.set(-4, 5.5, 18.3); lip.castShadow = true; g.add(lip);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 5.6, 1.6), rockMat('#8a8782')); b.position.set(-4 + s * 6.4, 2.8, 18.3); g.add(b); }
  return g;
}

// grass tufts: crossed blades, instanced
function tufts(scene, list) {
  const blade = new THREE.PlaneGeometry(0.22, 0.5); blade.translate(0, 0.25, 0);
  const parts = []; for (let i = 0; i < 5; i++) { const b = blade.clone(); b.rotateZ((i - 2) * 0.22); b.rotateY(i * 1.1); b.translate((i - 2) * 0.12, 0, 0); parts.push(b); }
  const g = mergeGeometries(parts);
  const m = new THREE.MeshStandardMaterial({ color: '#4f9a34', roughness: 0.9, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(g, m, list.length); im.receiveShadow = true;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  list.forEach((t, i) => { M.compose(v3(t.x, 0, t.z), q.setFromAxisAngle(v3(0, 1, 0), t.yaw), v3(t.s, t.s * (0.8 + t.h), t.s)); im.setMatrixAt(i, M); im.setColorAt(i, c.setHSL(0.27 + t.h * 0.05, 0.55, 0.32 + t.h * 0.14)); });
  scene.add(im); return im;
}

export function meadow(scene) {
  const W = {};
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95, color: '#ffffff' }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  scene.add(pathMesh());
  W.cave = caveRock(); W.cave.position.set(-14, 0, -58); scene.add(W.cave);
  // far hills
  const hm = new THREE.MeshStandardMaterial({ color: '#7fa86a', roughness: 1, flatShading: true });
  const r = rng(9);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, d = 520 + r() * 160; const h = new THREE.Mesh(rockGeo(120 + r() * 90, 40 + i, 0.32, 2), hm); h.position.set(Math.cos(a) * d, -10, Math.sin(a) * d); scene.add(h); }
  // trees: two shapes, scattered off the path (none on it, none in the cave's mouth)
  const shapes = [treeShape({ seed: 3, h: 22, r0: 1.6, r1: 0.8, spread: 12, clumps: 14, cols: ['#1f4d22', '#3b7f33', '#78b84c'] }),
    treeShape({ seed: 7, h: 26, r0: 1.8, r1: 0.9, spread: 14, clumps: 15, cols: ['#21502a', '#40873a', '#7fc052'] })];
  const list = [], rt = rng(21);
  const onPath = []; for (let s = 0; s < 360; s += 3) onPath.push(pathAt(s).p);
  const clear = (x, z) => onPath.some((p) => Math.hypot(p.x - x, p.z - z) < PATH.w / 2 + 9);
  const place = (x, z, s) => { if (!clear(x, z)) list.push({ x, z, s, yaw: rt() * 6.28, shape: list.length % 2 }); };
  for (let i = 0; i < 70; i++) { const x = -150 + rt() * 300, z = (rt() < 0.5 ? -1 : 1) * (14 + rt() * 110); if (z < -25 && z > -95 && x > -60 && x < 40) continue; if (z > 8 && z < 52 && x > -45 && x < 60) continue; place(x, z, 0.75 + rt() * 0.45); }
  // a row behind the path in the wide shots, and the tree at the bend (the crash)
  for (const [x, z] of [[-34, -16], [-22, -21], [16, -18], [27, -24], [40, -15], [50, -26], [-48, -22], [-30, 60], [10, 66], [40, 58], [58, 16], [80, 18], [62, -48], [104, 8]]) place(x, z, 0.85 + rt() * 0.3);
  W.crashTree = v3(77, 0, 0); list.push({ x: W.crashTree.x, z: W.crashTree.z, s: 1.0, yaw: 1.2, shape: 1 });
  W.trees = treeSet(scene, shapes, list); W.treeList = list;
  // tufts along the path edges and around
  const tl = [], tr = rng(33);
  for (let i = 0; i < 2600; i++) { const x = -110 + tr() * 210, side = tr() < 0.5 ? -1 : 1, z = side * (PATH.w / 2 + 0.5 + Math.pow(tr(), 1.8) * 30); if (x > PATH.bendX) continue; tl.push({ x, z, yaw: tr() * 6.3, s: 0.8 + tr() * 0.9, h: tr() }); }
  tufts(scene, tl);
  // pebbles on the path
  const pg = rockGeo(0.25, 5, 0.6, 0), pm = new THREE.InstancedMesh(pg, rockMat('#8e8a86'), 260), M = new THREE.Matrix4(), q = new THREE.Quaternion(), pr = rng(44);
  for (let i = 0; i < 260; i++) { M.compose(v3(-90 + pr() * 160, 0.05, (pr() - 0.5) * PATH.w * 0.9), q.setFromEuler(new THREE.Euler(pr() * 3, pr() * 3, 0)), v3(1, 1, 1).multiplyScalar(0.5 + pr() * 1.4)); pm.setMatrixAt(i, M); }
  pm.receiveShadow = true; scene.add(pm);
  W.clouds = clouds(scene, { count: 9, y: 230, spread: 900, size: 34, seed: 4 });
  return W;
}

// ---- wood ----
const woodMat = (() => { let m; return () => m || (m = new THREE.MeshStandardMaterial({ map: (() => { const t = canvasTex(256, 64, (c) => { c.fillStyle = '#9a6a3e'; c.fillRect(0, 0, 256, 64); const r = rng(2); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${90 + r() * 40},${55 + r() * 25},${30 + r() * 15},0.5)`; c.lineWidth = 1 + r() * 1.5; c.beginPath(); const y = r() * 64; c.moveTo(0, y); c.bezierCurveTo(80, y + (r() - 0.5) * 6, 170, y + (r() - 0.5) * 6, 256, y + (r() - 0.5) * 4); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })(), roughness: 0.82 })); })();
let RING = null;
export function ringMat() {
  if (RING) return RING;
  const t = canvasTex(256, 256, (x) => {
    x.fillStyle = '#d9ad72'; x.fillRect(0, 0, 256, 256);
    for (let r = 6; r < 122; r += 7) { x.strokeStyle = `rgba(140,92,48,${0.3 + (r % 14) * 0.02})`; x.lineWidth = 2; x.beginPath(); x.arc(128 + Math.sin(r) * 2, 128, r, 0, 7); x.stroke(); }
    x.strokeStyle = '#6b4526'; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.stroke();
  });
  RING = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); return RING;
}
let BARK = null;   // the forest bark without its vertex colours (these cylinders have none)
const bark = () => BARK || (BARK = (() => { const m = barkMat('#6e4e33').clone(); m.vertexColors = false; m.color.set('#7a5638'); return m; })());

export function logRoll(len = 6, r = 0.9) {
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18, 1, true), bark()); side.rotation.x = Math.PI / 2; g.add(side);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(r, 18), ringMat()); e.position.z = s * len / 2; e.rotation.y = s > 0 ? 0 : Math.PI; g.add(e); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  g.r = r; g.len = len; return g;
}

export function disc(r = 1.25, th = 0.5) {
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r, th, 22, 1, true), bark()); g.add(side);
  const faces = [];
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(r, 22), ringMat()); f.rotation.x = -s * Math.PI / 2; f.position.y = s * th / 2; g.add(f); faces.push(f); }
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, th + 0.02, 14), new THREE.MeshStandardMaterial({ color: '#2a1a0e', roughness: 1 })); hole.scale.setScalar(0.001); g.add(hole);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  g.hole = (k) => { hole.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k)); };
  g.r = r; g.th = th; return g;
}

export function axle(len = 6.4) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#b8875a', roughness: 0.8, emissive: '#55ff6a', emissiveIntensity: 0 });
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 12), m); a.rotation.x = Math.PI / 2; a.castShadow = true; g.add(a);
  g.glow = (k) => { m.emissiveIntensity = k * 0.9; };
  g.len = len; return g;
}

export function cart() {
  const g = new THREE.Group(), deck = new THREE.Group(); g.add(deck);
  const L = 8.6, D = 5.2, top = 0.55;
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(L, 0.32, D / 7 - 0.06), woodMat()); p.position.set(0, top - 0.16, -D / 2 + (i + 0.5) * D / 7); p.rotation.x = (i % 2 ? 0.006 : -0.004); deck.add(p); }
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(L + 0.2, 0.34, 0.4), woodMat()); b.position.set(0, top - 0.48, s * (D / 2 - 0.5)); deck.add(b); }
  for (const x of [-L / 2 + 0.6, 0, L / 2 - 0.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, D), woodMat()); b.position.set(x, top - 0.46, 0); deck.add(b); }
  // the push rail at the back (-x end)
  const rail = new THREE.Group(); rail.position.set(-L / 2 + 0.35, top, 0); deck.add(rail);
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.5, 0.38), woodMat()); post.position.set(0, 1.25, s * (D / 2 - 0.5)); rail.add(post);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), woodMat()); knob.position.set(0, 2.6, s * (D / 2 - 0.5)); rail.add(knob); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, D - 0.6, 10), woodMat()); bar.rotation.x = Math.PI / 2; bar.position.y = 2.15; rail.add(bar);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, D - 1.1), woodMat()); mid.position.y = 1.0; rail.add(mid);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  g.top = top; g.L = L; g.D = D; g.deck = deck; g.railBar = v3(-L / 2 + 0.35, top + 2.15, 0); return g;
}

export function hammer() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.0, 8), new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.8 })); h.position.y = 1.1; g.add(h);
  const head = new THREE.Mesh(rockGeo(0.55, 17, 0.75, 1), rockMat('#8f8c88')); head.scale.set(1.5, 0.9, 0.9); head.position.y = 2.5; g.add(head);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 1 })); wrap.position.y = 2.2; g.add(wrap);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  g.head = v3(0, 2.5, 0); return g;
}

// ---- the engine ----
export function engine() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#c3141c', roughness: 0.32, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1c1d22', roughness: 0.6, metalness: 0.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d7dbe2', roughness: 0.2, metalness: 0.95 });
  const steel = new THREE.MeshStandardMaterial({ color: '#8e96a3', roughness: 0.35, metalness: 0.8 });
  const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const body = new THREE.Group(); g.add(body);
  add(new THREE.BoxGeometry(3.6, 2.3, 3.4), red, 0, 1.25, 0, body);                // the block
  add(new THREE.BoxGeometry(3.8, 0.3, 3.6), dark, 0, 0.15, 0, body);               // the pan
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.12, 1.8, 3.42), dark, -1.5 + i * 0.6, 1.25, 0, body).scale.z = 1.001;   // fins
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(3.3, 0.7, 1.35), steel, 0, 2.7, s * 0.85, body);   // valve covers
  add(new THREE.BoxGeometry(3.0, 0.6, 1.0), dark, 0, 3.2, 0, body);                // manifold
  add(new THREE.BoxGeometry(2.6, 1.0, 1.7), red, 0, 3.9, 0, body);                 // the air box
  add(new THREE.BoxGeometry(2.7, 0.18, 1.8), chrome, 0, 4.42, 0, body);
  // headers: chrome tubes out of each side, curving down and back
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = -1.2 + i * 0.8, c = new THREE.CatmullRomCurve3([v3(x, 1.9, s * 1.7), v3(x, 1.8, s * 2.4), v3(x - 0.2, 1.1, s * 2.55), v3(x - 0.6, 0.7, s * 2.3)]);
    add(new THREE.TubeGeometry(c, 16, 0.15, 8), chrome, 0, 0, 0, body);
  }
  // pulleys at the front (+x)
  for (const [y, r] of [[1.0, 0.55], [2.0, 0.4]]) { const p = add(new THREE.CylinderGeometry(r, r, 0.25, 18), steel, 1.92, y, 0.3, body); p.rotation.z = Math.PI / 2; }
  // the two exhaust stacks at the back corners
  g.stackTops = [];
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.3, 0.32, 6.5, 12), steel, -1.5, 4.6, s * 1.25, body);
    add(new THREE.CylinderGeometry(0.48, 0.3, 0.6, 12), steel, -1.5, 8.0, s * 1.25, body);
    g.stackTops.push(v3(-1.5, 8.35, s * 1.25));
  }
  // flames on the stacks
  const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb02e').multiplyScalar(2.2), transparent: true, opacity: 0.95 });
  const fi = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1a8').multiplyScalar(2.6), transparent: true, opacity: 0.95 });
  const drop = new THREE.LatheGeometry([[0, 0], [0.42, 0.25], [0.5, 0.7], [0.3, 1.35], [0, 2.2]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  g.flames = g.stackTops.map((p) => { const f = new THREE.Group(); f.position.copy(p); const o = new THREE.Mesh(drop, fm), i = new THREE.Mesh(drop, fi); i.scale.setScalar(0.55); f.add(o, i); o.userData.noAO = i.userData.noAO = true; body.add(f); f.scale.setScalar(0.001); return f; });
  g.fireLight = new THREE.PointLight('#ffa040', 0, 30, 1.8); g.fireLight.position.set(-1.5, 9, 0); body.add(g.fireLight);
  g.body = body;
  g.update = (t, o = {}) => {
    const run = o.run || 0;
    body.position.y = run * 0.05 * Math.sin(t * 61) ; body.rotation.x = run * 0.012 * Math.sin(t * 47); body.rotation.z = run * 0.01 * Math.sin(t * 53);
    const fk = o.fire || 0;
    g.flames.forEach((f, i) => { const w = 1 + 0.18 * Math.sin(t * 31 + i * 2) + 0.1 * Math.sin(t * 57 + i); f.scale.set(fk * (0.9 + 0.1 * i) / w, fk * w * 1.2, fk / w); f.visible = fk > 0.01; });
    g.fireLight.intensity = 60 * fk;
  };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---- smoke and dust: soft sprites, every puff a pure function of t ----
let PUFF = null;
const puffTex = () => PUFF || (PUFF = canvasTex(128, 128, (c) => { const r = rng(5); for (let i = 0; i < 9; i++) { const x = 40 + r() * 48, y = 40 + r() * 48, rad = 22 + r() * 18; const gr = c.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); } }));
export function smoke(scene, n = 160) {
  const pool = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), transparent: true, depthWrite: false, color: '#ffffff' })); s.visible = false; scene.add(s); return s; });
  return {
    // list: [{ t0, pos, vel, size, grow, dur, color, alpha }]
    set(t, list) {
      let k = 0;
      for (const p of list) {
        const u = (t - p.t0) / p.dur; if (u < 0 || u > 1 || k >= n) continue;
        const s = pool[k++]; s.visible = true;
        const age = t - p.t0, drag = (1 - Math.exp(-age * 2.2)) / 2.2;
        s.position.set(p.pos.x + p.vel.x * drag, p.pos.y + p.vel.y * drag + (p.rise || 0) * age, p.pos.z + p.vel.z * drag);
        s.scale.setScalar(p.size * (0.5 + (p.grow ?? 1.4) * u));
        s.material.color.set(p.color || '#ffffff'); s.material.opacity = (p.alpha ?? 0.7) * Math.min(1, u * 6) * (1 - u) ** 1.3;
        s.material.rotation = (p.spin || 0) * age + (p.rot || 0);
      }
      for (; k < n; k++) pool[k].visible = false;
    },
  };
}

// the crash: a fireball of hot emissive blobs, a flash light, then smoke (smoke is the caller's list)
export function fireball(scene) {
  const g = new THREE.Group(); scene.add(g);
  const blobs = [], r = rng(77);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.07 + r() * 0.06, 1, 0.55).multiplyScalar(2.2), transparent: true });
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), m); b.userData = { dir: v3(r() - 0.5, r() * 0.9 + 0.2, r() - 0.5).normalize(), sp: 4 + r() * 7, s: 2 + r() * 3.2, d: r() * 0.12 }; b.userData.noAO = true; g.add(b); blobs.push(b);
  }
  const light = new THREE.PointLight('#ffa050', 0, 120, 1.6); g.add(light);
  g.visible = false;
  g.set = (t, t0, pos) => {
    const age = t - t0; g.visible = age >= 0 && age < 2.4; if (!g.visible) { light.intensity = 0; return; }
    g.position.copy(pos);
    for (const b of blobs) {
      const a = Math.max(0, age - b.userData.d), k = 1 - Math.exp(-a * 3.2);
      b.position.copy(b.userData.dir).multiplyScalar(b.userData.sp * k * 1.4).add(v3(0, 3 + a * 2.5, 0));
      b.scale.setScalar(b.userData.s * (0.3 + 1.4 * k) * (1 - smooth(1.1, 2.3, a) * 0.6));
      b.material.opacity = 1 - smooth(0.7, 2.2, a);
      b.material.color.setHSL(lerp(0.09, 0.015, smooth(0, 1.0, a)), 1, lerp(0.5, 0.22, smooth(0.2, 1.6, a))).multiplyScalar(lerp(1.5, 0.5, smooth(0, 1.6, a)));
    }
    light.intensity = 500 * (1 - smooth(0, 1.6, age)); light.position.set(0, 5, 0);
  };
  return g;
}

export function confetti(scene, n = 420) {
  const cols = ['#ff3b5c', '#ffd23a', '#38c6ff', '#6be36b', '#c46bff', '#ff8a2a', '#ffffff'];
  const geo = new THREE.PlaneGeometry(0.28, 0.16), m = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 });
  const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; scene.add(im);
  const r = rng(91), P = Array.from({ length: n }, () => ({ x: (r() - 0.5) * 34, z: (r() - 0.5) * 22, y: 18 + r() * 14, vy: 2.2 + r() * 1.6, d: r() * 0.9, ph: r() * 6.3, sp: 3 + r() * 5, sw: 0.6 + r() * 1.2 }));
  const c = new THREE.Color(); P.forEach((p, i) => im.setColorAt(i, c.set(cols[i % cols.length])));
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  im.visible = false;
  im.set = (t, t0, centre) => {
    const age = t - t0; im.visible = age > 0;
    if (!im.visible) return;
    P.forEach((p, i) => {
      const a = Math.max(0, age - p.d), y = p.y - p.vy * a;
      e.set(p.ph + a * p.sp, p.ph * 2 + a * p.sp * 0.7, a * 2);
      M.compose(v3(centre.x + p.x + Math.sin(a * 2 + p.ph) * p.sw, Math.max(0.05, y), centre.z + p.z + Math.cos(a * 1.7 + p.ph) * p.sw * 0.6), q.setFromEuler(e), v3(1, 1, 1).multiplyScalar(age < p.d ? 0.0001 : 1));
      im.setMatrixAt(i, M);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

export function phone() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.08), new THREE.MeshStandardMaterial({ color: '#16171b', roughness: 0.3, metalness: 0.5 })); g.add(b);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.84), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fd2ff').multiplyScalar(1.1) })); scr.position.z = 0.045; g.add(scr);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
