// ep774 (UNH-014 "Your Locker Starts Ringing"): props, costumes and effects built in code. Everything is a pure function of t.
// Sizes in metres inside wrap() (scaled by S). Hero models come from Sketchfab / Polyfork (LICENCE_ep774.md); these are the
// pieces no library had: the springboard, the fur cloak (shell fur), the Viking beard, the chef's toque, the rubber stamp and the
// complaint form, the marked exercise book, the trophy, the medal and sweatbands, the lava shader, the flour / flakes / glass /
// ice / sparks particles, the floor that opens into a crater, the starfield.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, clamp, lerp } from './core.js';
import { S, wrap, canvasTex, hash, softTex } from './toaster769.js';
import * as K from './vfxkit/index.js';
import { vfxTex } from './unh770.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- a glTF with its skinned meshes baked to static meshes
// (the shark and the trout ship as rigs; posed with one of their clips at `time`, every vertex skinned once, then frozen)
const _g = new Map();
export async function loadBaked(name, { clip = null, time = 0, keep = null } = {}) {
  if (!_g.has(name)) _g.set(name, new GLTFLoader().loadAsync(`/web/assets/models/${name}/model.glb`));
  const gl = await _g.get(name); const root = gl.scene.clone(true);
  // SkeletonUtils-free: re-bind the cloned skinned meshes to the cloned bones by name
  const bones = {}; root.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  root.traverse((o) => { if (o.isSkinnedMesh) { const sk = o.skeleton; o.bind(new THREE.Skeleton(sk.bones.map((b) => bones[b.name] || b), sk.boneInverses), o.bindMatrix); } });
  if (clip !== null && gl.animations.length) { const mx = new THREE.AnimationMixer(root); const a = mx.clipAction(gl.animations[Math.min(clip, gl.animations.length - 1)]); a.play(); mx.setTime(time); }
  root.updateMatrixWorld(true);
  const out = new THREE.Group(); const v = v3();
  root.traverse((o) => {
    if (!o.isMesh || (keep && !keep(o))) return;
    const g = o.geometry.clone(), P = g.attributes.position;
    if (o.isSkinnedMesh) o.skeleton.update();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); P.setXYZ(i, v.x, v.y, v.z); }
    ['skinIndex', 'skinWeight'].forEach((k) => g.deleteAttribute(k)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    const mat = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    const m = new THREE.Mesh(g, mat); m.name = o.name; m.castShadow = m.receiveShadow = true; out.add(m);
  });
  return out;
}

// ---------------------------------------------------------------- the springboard: a sprung wooden wedge, carpeted top, coil springs
export function springboard() {
  return wrap((m) => {
    const wood = std('#b9874f', { roughness: 0.55 }), dark = std('#6b4a2a', { roughness: 0.6 }), carpet = std('#c8392f', { roughness: 0.95 }), steel = std('#cfd5dc', { metalness: 1, roughness: 0.25 });
    rbox(0.62, 0.05, 1.2, 0.015, dark, 0, 0.025, 0, m);   // base frame
    for (const x of [-0.27, 0.27]) rbox(0.05, 0.08, 1.2, 0.01, wood, x, 0.06, 0, m);
    const top = new THREE.Group(); top.position.set(0, 0.06, 0.6); top.rotation.x = -0.2; m.add(top);   // hinged at the back, rising to the front (-z)
    rbox(0.62, 0.05, 1.2, 0.015, wood, 0, 0.12, -0.6, top); rbox(0.6, 0.012, 1.18, 0.005, carpet, 0, 0.152, -0.6, top);
    const helix = new THREE.Curve(); helix.getPoint = (u) => v3(0.04 * Math.cos(u * Math.PI * 12), u * 0.16, 0.04 * Math.sin(u * Math.PI * 12));
    for (const [x, z] of [[-0.18, -0.85], [0.18, -0.85], [-0.18, -0.55], [0.18, -0.55]]) { const s = mesh(new THREE.TubeGeometry(helix, 120, 0.006, 6), steel, x, 0.05, z + 0.6, m); s.scale.y = 1 + (z < -0.7 ? 0.35 : 0.1); }
    rbox(0.62, 0.03, 0.08, 0.01, std('#e8e2d0', { roughness: 0.6 }), 0, 0.03, -0.62, m);
  });
}

// ---------------------------------------------------------------- shell fur on a geometry (alpha-tested layers along the normals)
const furTex = (() => { const t = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const x = hash(i * 1.3) * w, y = hash(i * 2.7) * h, k = hash(i * 5.1); c.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${255 * k | 0})`; c.beginPath(); c.arc(x, y, 1.1 + 1.4 * hash(i * 3.3), 0, 7); c.fill(); } });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const furCol = (a, b) => canvasTex(256, 256, (c, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(y * 0.05) * 3) * Math.sin(y * 0.07); c.fillStyle = k > 0.5 ? a : b; c.fillRect(x, y, 2, 2); } });
export function furShells(geo, { layers = 14, len = 0.05, a = '#6b5542', b = '#3d2f24', rep = 6 } = {}) {
  const g = new THREE.Group(); const col = furCol(a, b); col.wrapS = col.wrapT = THREE.RepeatWrapping; col.repeat.set(rep / 3, rep / 3);
  const N = geo.attributes.normal, P = geo.attributes.position;
  for (let i = 0; i <= layers; i++) {
    const k = i / layers, gg = geo.clone(), Q = gg.attributes.position;
    for (let j = 0; j < Q.count; j++) Q.setXYZ(j, P.getX(j) + N.getX(j) * len * k, P.getY(j) + N.getY(j) * len * k - 0.25 * len * k * k, P.getZ(j) + N.getZ(j) * len * k);
    const at = furTex.clone(); at.repeat.set(rep, rep); at.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: col, alphaMap: i === 0 ? null : at, alphaTest: i === 0 ? 0 : 0.12 + 0.8 * k, color: new THREE.Color().setScalar(0.55 + 0.45 * k), roughness: 0.95, side: THREE.DoubleSide });
    const m = new THREE.Mesh(gg, mat); m.castShadow = i < 2; m.receiveShadow = true; g.add(m);
  }
  return g;
}
// the fur cloak: a half-cylinder hanging from the shoulders (back and sides), a fur collar; local origin at the neck base, +z = front
export function furCloak({ r0 = 0.2, r1 = 0.34, h = 0.95, a = '#7a6450', b = '#3f3127' } = {}) {
  return wrap((m) => {
    const geo = new THREE.CylinderGeometry(r0, r1, h, 40, 16, true, Math.PI * 0.5 - 0.15, Math.PI + 0.3); geo.translate(0, -h / 2, -0.02);
    const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i); P.setX(i, x * (1 + 0.04 * Math.sin(y * 20 + x * 9))); if (y < -h + 0.02) P.setY(i, y - 0.04 * hash(Math.round(x * 50))); } geo.computeVertexNormals();
    // the cloak's leather inside, then the fur outside
    const inner = new THREE.Mesh(geo.clone(), std('#4a3424', { roughness: 0.8, side: THREE.BackSide })); inner.castShadow = true; m.add(inner);
    m.add(furShells(geo, { layers: 12, len: 0.045, a, b, rep: 7 }));
    const col = new THREE.TorusGeometry(r0 * 0.95, 0.06, 14, 40); col.rotateX(Math.PI / 2); col.translate(0, -0.02, -0.01);
    m.add(furShells(col, { layers: 10, len: 0.04, a, b, rep: 5 }));
    // two bronze brooches holding it at the collarbones
    for (const x of [-0.13, 0.13]) { const br = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24), std('#b8863b', { metalness: 1, roughness: 0.3 }), x, -0.05, r0 * 0.85, m); br.rotation.x = Math.PI / 2; }
  });
}
// the Viking beard: tapered clumps of ginger hair from the jaw, two braids with bronze beads; origin at the chin, +z = front
export function beard(col = '#b8572a') {
  return wrap((m) => {
    const hairM = std(col, { roughness: 0.8 }), dk = std('#8a3c1c', { roughness: 0.85 });
    for (let i = 0; i < 26; i++) { const a = (i / 25 - 0.5) * 2.6, r = 0.1, len = 0.16 + 0.1 * Math.cos(a) + 0.04 * hash(i); const c = mesh(new THREE.ConeGeometry(0.03 + 0.01 * hash(i + 3), len, 7), i % 3 ? hairM : dk, Math.sin(a) * r * 0.9, -len / 2 + 0.03, Math.cos(a) * r * 0.55 - 0.02, m); c.rotation.set(Math.PI + 0.25 * Math.cos(a), 0, -0.3 * Math.sin(a)); }
    for (const x of [-0.04, 0.04]) { for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.022 - 0.002 * k, 10, 8), k === 2 ? std('#c99a45', { metalness: 1, roughness: 0.3 }) : hairM, x, -0.24 - k * 0.035, 0.03, m); }
    const mo = mesh(new THREE.TorusGeometry(0.06, 0.017, 8, 20, Math.PI), hairM, 0, 0.06, 0.06, m); mo.rotation.set(0, 0, Math.PI);   // the moustache
  });
}
// the chef's toque: a pleated white crown on a band; origin at the band's bottom
export function toque() {
  return wrap((m) => {
    const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(0.1 + 0.05 * Math.sin(u * Math.PI) + 0.02 * u, 0.06 + u * 0.24)); }
    const g = new THREE.LatheGeometry(pts, 64); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.abs(Math.sin(a * 8)); P.setX(i, x * k); P.setZ(i, z * k); } g.computeVertexNormals();
    const w = std('#fbfaf6', { roughness: 0.85 }); mesh(g, w, 0, 0, 0, m);
    const top = mesh(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), w, 0, 0.3, 0, m); top.scale.y = 0.45;
    mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 48, 1, true), std('#f2f0ea', { roughness: 0.7, side: THREE.DoubleSide }), 0, 0.035, 0, m);
  });
}

// ---------------------------------------------------------------- the moon's office: rubber stamp, complaint form, trophy
export function rubberStamp() {
  return wrap((m) => {
    const pts = [[0, 0.16], [0.03, 0.158], [0.04, 0.14], [0.033, 0.12], [0.017, 0.09], [0.016, 0.06], [0.03, 0.04], [0.03, 0.03], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(pts, 32), std('#7a4a26', { roughness: 0.45 }), 0, 0, 0, m);
    rbox(0.11, 0.018, 0.07, 0.004, std('#c9ced6', { metalness: 1, roughness: 0.3 }), 0, 0.022, 0, m);
    const t = canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#b81f2a'; c.fillRect(0, 0, w, h); });
    rbox(0.104, 0.014, 0.064, 0.003, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 0.007, 0, m);
  });
}
export function complaintForm() {
  const base = (c, w, h, ink) => {
    c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#20304a'; c.font = FONT(900, 46); c.textAlign = 'center'; c.fillText('OFFICIAL FORM 7B', w / 2, 70);
    c.font = FONT(700, 24); c.textAlign = 'left'; const L = ['NAME OF CELESTIAL BODY:', 'NATURE OF GRIEVANCE:', 'TROUT INVOLVED?  YES / NO', 'SIGNED:'];
    L.forEach((s, i) => { c.fillText(s, 40, 140 + i * 86); c.fillStyle = '#9aa3b0'; c.fillRect(40, 160 + i * 86, w - 80, 3); c.fillStyle = '#20304a'; });
    c.font = 'italic 700 30px Georgia, serif'; c.fillStyle = '#2b4a8a'; c.fillText('The Moon', 380, 140); c.fillText('loud fish noises', 330, 226); c.fillText('YES', 470, 312);
    if (ink) { c.save(); c.translate(w / 2, h * 0.68); c.rotate(-0.18); c.strokeStyle = 'rgba(200,24,36,0.88)'; c.lineWidth = 12; c.strokeRect(-230, -62, 460, 124); c.fillStyle = 'rgba(200,24,36,0.88)'; c.font = FONT(900, 86); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('COMPLAINT', 0, 6);
      c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) c.fillRect((hash(i) - 0.5) * 470, (hash(i + 7) - 0.5) * 130, 3, 3); c.restore(); }
  };
  const t0 = canvasTex(640, 820, (c, w, h) => base(c, w, h, false)), t1 = canvasTex(640, 820, (c, w, h) => base(c, w, h, true));
  const mat = new THREE.MeshStandardMaterial({ map: t0, roughness: 0.9 });
  const g = wrap((m) => { const p = mesh(new THREE.PlaneGeometry(0.32, 0.41), mat, 0, 0.002, 0, m); p.rotation.x = -Math.PI / 2; p.castShadow = false; });
  g.userData.setInk = (on) => { const want = on ? t1 : t0; if (mat.map !== want) { mat.map = want; mat.needsUpdate = true; } };
  return g;
}
export function trophy() {
  return wrap((m) => {
    const gold = std('#e8b84a', { metalness: 1, roughness: 0.18, envMapIntensity: 1.5 });
    const pts = [[0, 0.12], [0.045, 0.12], [0.05, 0.2], [0.07, 0.27], [0.085, 0.33], [0.088, 0.34], [0.08, 0.34], [0.07, 0.29], [0.05, 0.22], [0.012, 0.15], [0.012, 0.12]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(pts, 48), gold, 0, 0, 0, m);
    mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.05, 16), gold, 0, 0.1, 0, m);
    mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.02, 32), gold, 0, 0.075, 0, m);
    for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(0.035, 0.006, 8, 24, Math.PI * 1.2), gold, s * 0.085, 0.28, 0, m); h.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; }
    rbox(0.11, 0.065, 0.11, 0.006, std('#2a2420', { roughness: 0.4 }), 0, 0.0325, 0, m);
    const pt = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#d9b24c'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a10'; c.font = FONT(900, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1ST', w / 2, h / 2 + 2); });
    mesh(new THREE.PlaneGeometry(0.07, 0.035), new THREE.MeshStandardMaterial({ map: pt, metalness: 0.8, roughness: 0.3 }), 0, 0.033, 0.0565, m);
  });
}
// the exercise book, open, marked in red; origin at its spine, pages in the xz plane, the text facing +y
export function exerciseBook() {
  const page = (left) => canvasTex(384, 512, (c, w, h) => {
    c.fillStyle = '#fbfaf3'; c.fillRect(0, 0, w, h); c.fillStyle = '#9cc0e6'; for (let y = 60; y < h; y += 28) c.fillRect(0, y, w, 2); c.fillStyle = '#e88'; c.fillRect(left ? w - 30 : 30, 0, 2, h);
    c.fillStyle = '#2a3550'; c.font = 'italic 22px Georgia, serif';
    for (let i = 0; i < 14; i++) { const y = 82 + i * 28; let x = 44; for (let k = 0; k < 6; k++) { const wl = 22 + 40 * hash(i * 9 + k + (left ? 0 : 77)); c.fillRect(x, y - 8, wl, 3); x += wl + 10; if (x > w - 60) break; } }
    c.strokeStyle = '#d0141e'; c.lineWidth = 7; c.lineCap = 'round';
    if (left) { for (const [x, y] of [[300, 120], [280, 260], [310, 400]]) { c.beginPath(); c.moveTo(x - 22, y - 22); c.lineTo(x + 22, y + 22); c.moveTo(x + 22, y - 22); c.lineTo(x - 22, y + 22); c.stroke(); } c.beginPath(); c.ellipse(150, 192, 110, 26, -0.05, 0, 7); c.stroke(); }
    else { c.fillStyle = '#d0141e'; c.font = FONT(900, 150); c.textAlign = 'center'; c.fillText('F', w / 2, 330); c.font = 'italic 700 34px Georgia, serif'; c.fillText('see me', w / 2, 400); c.beginPath(); c.arc(w / 2, 280, 110, 0, 7); c.stroke(); }
  });
  return wrap((m) => {
    const cover = std('#2f5fa8', { roughness: 0.7 });
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.rotation.z = s * 0.12; m.add(p);
      rbox(0.21, 0.006, 0.29, 0.003, cover, s * 0.105, -0.004, 0, p);
      const pg = mesh(new THREE.PlaneGeometry(0.2, 0.28, 8, 1), new THREE.MeshStandardMaterial({ map: page(s < 0), roughness: 0.9 }), s * 0.103, 0.0015, 0, p); pg.rotation.x = -Math.PI / 2;
      const P = pg.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, 0.012 * Math.sin((x / 0.2 + 0.5) * Math.PI) * (s > 0 ? 1 : 1)); } pg.geometry.computeVertexNormals();
    }
  });
}
// the medal on its ribbon (origin at the ribbon's top, hanging down -y, face +z) and a terry sweatband ring (radius r)
export function medal() {
  return wrap((m) => {
    const rb = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#1f4fa8'; c.fillRect(0, 0, w, h); c.fillStyle = '#e83a3a'; c.fillRect(w * 0.35, 0, w * 0.3, h); });
    for (const s of [-1, 1]) { const r = mesh(new THREE.PlaneGeometry(0.05, 0.3), new THREE.MeshStandardMaterial({ map: rb, roughness: 0.8, side: THREE.DoubleSide }), s * 0.035, -0.13, 0, m); r.rotation.z = s * 0.22; }
    const face = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 128); g.addColorStop(0, '#ffe28a'); g.addColorStop(1, '#c8902a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#9a6a18'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 40 : 92; c.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); } c.fill(); c.fillStyle = '#ffe9a0'; c.font = FONT(900, 34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GYM', w / 2, h / 2 + 6); });
    const goldM = std('#e0aa3e', { metalness: 1, roughness: 0.22, envMapIntensity: 1.5 });
    const d = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 48), [goldM, new THREE.MeshStandardMaterial({ map: face, metalness: 0.9, roughness: 0.25, envMapIntensity: 1.5 }), goldM], 0, -0.33, 0, m); d.rotation.x = Math.PI / 2;
  });
}
export function sweatband(r = 0.1, tube = 0.035, col = '#d8312c') {
  const t = canvasTex(256, 64, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 900; i++) c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 2); c.fillStyle = '#fff'; c.fillRect(0, h * 0.42, w, h * 0.16); });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1);
  return wrap((m) => { mesh(new THREE.TorusGeometry(r, tube, 16, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), 0, 0, 0, m); });
}

// ---------------------------------------------------------------- lava: a procedural flowing crust / glowing crack shader (HDR)
const LAVA_GLSL = `
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
  vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 o = vec2(x,y); vec2 r = o + vec2(h21(i+o), h21(i+o+17.0)) - f; float d = dot(r,r); if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return vec2(sqrt(d1), sqrt(d2)); }
`;
export function lavaMaterial({ scale = 0.35, flow = [0.02, 0.05], hot = 5.0, crust = 1.0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: scale }, uFlow: { value: new THREE.Vector2(...flow) }, uHot: { value: hot }, uCrust: { value: crust } },
    vertexShader: `varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: LAVA_GLSL + `
      uniform float uTime, uScale, uHot, uCrust; uniform vec2 uFlow; varying vec3 vW; varying vec2 vUv;
      void main(){
        vec2 p = vW.xz * uScale / ${S.toFixed(2)} + uFlow * uTime;
        vec2 q = p + 0.6 * vec2(fbm(p * 0.7 + uTime * 0.05), fbm(p * 0.7 - uTime * 0.04 + 3.1));
        vec2 c = cell(q * 1.3); float crack = smoothstep(0.0, 0.16, c.y - c.x);
        float heat = fbm(q * 2.0 + uTime * 0.2);
        float glow = (1.0 - crack) * 1.0 + 0.35 * smoothstep(0.55, 0.85, heat);
        glow *= mix(1.0, 0.75 + 0.25 * sin(uTime * 2.3 + heat * 9.0), 0.5);
        vec3 crustC = mix(vec3(0.035, 0.016, 0.012), vec3(0.11, 0.045, 0.03), heat) * uCrust;
        vec3 hotC = mix(vec3(1.0, 0.22, 0.03), vec3(1.0, 0.75, 0.25), smoothstep(0.6, 1.0, glow)) * uHot;
        gl_FragColor = vec4(mix(crustC, hotC, clamp(glow, 0.0, 1.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    toneMapped: true,
  });
}

// ---------------------------------------------------------------- the gym floor that opens: an alpha mask with a growing jagged hole
// (a canvas the size of the court; r(t) in metres; the hole's rim drawn as splintered boards); returns { tex, draw(rMetres) }
export function holeMask(w = 20, d = 14, cx = 0, cz = 0, px = 1024) {
  const H = Math.round(px * d / w), cv = document.createElement('canvas'); cv.width = px; cv.height = H; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
  let last = -1;
  const draw = (r) => {
    const q = Math.round(r * 40) / 40; if (q === last) return; last = q;
    c.fillStyle = '#fff'; c.fillRect(0, 0, px, H); if (q <= 0) { tex.needsUpdate = true; return; }
    const X = (cx / w + 0.5) * px, Y = (cz / d + 0.5) * H, k = px / w;
    c.fillStyle = '#000'; c.beginPath();
    for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, rr = q * k * (0.82 + 0.3 * hash(i * 3.1) + 0.12 * Math.sin(a * 5)); c.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.9); }
    c.fill(); tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}

// ---------------------------------------------------------------- particles
// flour: soft white clouds that bloom out from a point and hang (a: start time, c: world centre, R metres)
export function flourCloud(n = 26) {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 2 ? tx.smokePuff : softTex, color: '#fbf6ec', depthWrite: false, transparent: true, fog: false })); s.userData.noAO = true; g.add(s); return s; });
  g.update = (t, a, c, R = 1.2, life = 1.6) => { const r = t - a; g.visible = r > 0 && r < life; if (!g.visible) return;
    ss.forEach((s, i) => { const d0 = hash(i * 1.7) * 0.15, k = clamp((r - d0) / (life - d0)); s.visible = k > 0; if (!s.visible) return;
      const ang = hash(i * 2.3) * 6.283, el = (hash(i * 3.9) - 0.3) * 1.3, rr = R * (0.2 + 0.9 * K.easeOutExpo(k)) * (0.5 + 0.6 * hash(i + 5));
      s.position.set(c.x + Math.cos(ang) * Math.cos(el) * rr * S, c.y + (Math.sin(el) * rr + 0.25 * k) * S, c.z + Math.sin(ang) * Math.cos(el) * rr * S);
      s.scale.setScalar(S * R * (0.35 + 0.7 * K.easeOutExpo(k)) * (0.6 + 0.6 * hash(i + 9))); s.material.rotation = hash(i) * 6 + k; s.material.opacity = 0.85 * (1 - k) * sm(0, 0.08, k); }); };
  return g;
}
// pieces flying out ballistically from a point: an InstancedMesh of `geo` (flakes, glass shards, ice chips, bread crumbs)
export function burst(geo, mat, n = 60, { speed = [2, 6], up = 1.5, grav = 9.8, spin = 14, size = [0.03, 0.08], cone = null, floorY = null } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.castShadow = true; im.userData.noAO = true;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = v3(), Sc = v3();
  im.update = (t, a, c, dir = v3(0, 1, 0), life = 1.6, seed = 0) => { const r = t - a; im.visible = r > 0 && r < life; if (!im.visible) return;
    const d = dir.clone().normalize(), b1 = v3(1, 0, 0).cross(d).lengthSq() > 0.01 ? v3(1, 0, 0).cross(d).normalize() : v3(0, 0, 1), b2 = d.clone().cross(b1);
    for (let i = 0; i < n; i++) { const h = (k) => hash(i * 7.31 + k + seed * 13.1);
      const sp = lerp(speed[0], speed[1], h(1)), cs = cone ?? 0.9, ang = h(2) * 6.283, off = cs * Math.sqrt(h(3));
      const vel = d.clone().addScaledVector(b1, Math.cos(ang) * off).addScaledVector(b2, Math.sin(ang) * off).normalize().multiplyScalar(sp).add(v3(0, up * h(4), 0));
      let y = vel.y * r - 0.5 * grav * r * r; const x = vel.x * r, z = vel.z * r;
      if (floorY !== null && c.y / S + y < floorY) y = floorY - c.y / S;
      P.set(c.x + x * S, c.y + y * S, c.z + z * S);
      E.set(h(5) * 6 + r * spin * (h(6) - 0.5), h(7) * 6 + r * spin * (h(8) - 0.5), h(9) * 6); Q.setFromEuler(E);
      const s = lerp(size[0], size[1], h(10)) * S * (r > life - 0.25 ? (life - r) / 0.25 : 1); Sc.set(s, s, s);
      M4.compose(P, Q, Sc); im.setMatrixAt(i, M4); }
    im.instanceMatrix.needsUpdate = true; };
  im.visible = false; return im;
}
// a pastry flake: a thin curled sliver (golden with a darker baked edge)
export function flakeGeo() { const g = new THREE.CylinderGeometry(1, 1, 0.12, 10, 1, true, 0, 1.6); g.scale(0.9, 1, 0.6); return g; }
export const flakeMat = () => new THREE.MeshStandardMaterial({ color: '#e0a24f', roughness: 0.6, side: THREE.DoubleSide });
export const glassMat = () => new THREE.MeshPhysicalMaterial({ color: '#dff0ff', roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, envMapIntensity: 2.0 });
export const iceMat = () => new THREE.MeshPhysicalMaterial({ color: '#cfeaff', roughness: 0.15, transparent: true, opacity: 0.8, emissive: '#5aa0d0', emissiveIntensity: 0.25, envMapIntensity: 1.8 });
// sparks: additive streaks flung from a point, stretched along their velocity (camera-facing quads)
export function sparks(n = 40, col = '#ffc46a') {
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = new THREE.MeshBasicMaterial({ map: softTex, color: hdr(col, 4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false });
  const qs = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.userData.noAO = true; g.add(m); return m; });
  g.update = (t, a, c, cam, dir = v3(0, 1, 0), life = 0.5, seed = 0) => { const r = t - a; g.visible = r > 0 && r < life; if (!g.visible) return;
    const fw = v3(); cam.getWorldDirection(fw);
    qs.forEach((m, i) => { const h = (k) => hash(i * 5.17 + k + seed * 3.3); const sp = (3 + 8 * h(1)) * S, ang = h(2) * 6.283, el = (h(3) - 0.2) * 2.2;
      const vel = v3(Math.cos(ang) * Math.cos(el), Math.sin(el), Math.sin(ang) * Math.cos(el)).addScaledVector(dir, 0.8).normalize().multiplyScalar(sp); vel.y -= 9.8 * S * r * 0.6;
      const p = c.clone().addScaledVector(vel, r * (1 - 0.4 * r)); m.position.copy(p);
      const vs = vel.clone().projectOnPlane(fw); const len = Math.max(0.02 * S, vs.length() * 0.025) * (1 - r / life), wdt = 0.012 * S;
      m.quaternion.copy(cam.quaternion); m.rotateZ(Math.atan2(vs.clone().applyQuaternion(cam.quaternion.clone().invert()).y, vs.clone().applyQuaternion(cam.quaternion.clone().invert()).x));
      m.scale.set(len, wdt, 1); m.visible = h(4) < 0.9 || r < life * 0.5; }); };
  g.visible = false; return g;
}
// cartoon ringing arcs either side of a point (three nested arcs per side, wobbling, camera-facing)
export function ringArcs() {
  const t = canvasTex(256, 256, (c, w, h) => { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.lineWidth = 14 - 3 * k; c.beginPath(); c.arc(40, h / 2, 60 + 50 * k, -0.6, 0.6); c.stroke(); } });
  const g = new THREE.Group(); g.userData.noAO = true;
  const mk = (s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: hdr('#fff6c8', 1.6), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false })); m.scale.x = s; g.add(m); return m; };
  const L = mk(-1), R = mk(1);
  g.update = (t2, c, cam, size = 0.7, on = 1) => { g.visible = on > 0.01; if (!g.visible) return; g.position.copy(c); g.quaternion.copy(cam.quaternion);
    const w = 0.5 + 0.5 * Math.sin(t2 * 40), sz = size * S * (0.9 + 0.15 * w);
    L.position.set(-0.55 * sz, 0, 0); R.position.set(0.55 * sz, 0, 0); for (const m of [L, R]) { m.scale.y = sz; m.scale.x = Math.sign(m.scale.x) * sz; m.material.opacity = on * (0.55 + 0.45 * w); } };
  return g;
}
// a starfield dome with a faint violet nebula (the moon's office backdrop)
export function starDome(R = 400) {
  const t = canvasTex(2048, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05040f'); g.addColorStop(0.5, '#141039'); g.addColorStop(1, '#05040f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = hash(i * 3.1) * w, y = (0.3 + 0.4 * hash(i * 5.3)) * h, r = 60 + 160 * hash(i); const gg = c.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(${120 + 80 * hash(i + 1) | 0},70,${170 + 60 * hash(i + 2) | 0},0.16)`); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 2600; i++) { const k = hash(i * 1.9); c.fillStyle = `rgba(255,${235 + 20 * hash(i) | 0},${210 + 45 * hash(i + 4) | 0},${0.35 + 0.65 * k})`; const s = k > 0.97 ? 3 : k > 0.85 ? 2 : 1; c.fillRect(hash(i * 2.7) * w, hash(i * 4.3) * h, s, s); } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R * S, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, color: new THREE.Color(1.2, 1.2, 1.3) }));
  m.userData.noAO = true; return m;
}
// a vent glow: a strip of slots (the locker's door vents) lit from inside; set(k) strobes it
export function ventGlow(w = 0.28, h = 0.12, n = 5) {
  const t = canvasTex(128, 64, (c, W, H) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (let i = 0; i < n; i++) c.fillRect(8, 6 + i * (H - 8) / n, W - 16, (H - 8) / n * 0.45); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshBasicMaterial({ map: t, color: hdr('#bfe8ff', 3), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  m.userData.noAO = true; m.set = (k) => { m.visible = k > 0.01; m.material.color.copy(hdr('#cfeeff', 3.2 * k)); }; return m;
}
