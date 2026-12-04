// ep838 (OddTilt-style remake of "How a Shirt Became a Suit of Armor", YouTube Short 8c0mgXiBZrA): the set kit and the armour.
//   loadSet838()            the Polyfork models (web/assets/polyfork, credits in LICENCE_ep838.md)
//   field(scene)            the battlefield: a flat meadow round the hero rising into rolling hills, instanced oaks and grass tufts,
//                           two armies on the far slope (rigged Polyfork soldiers on Idle), banners, tents, a far castle, clouds
//   makeSuit(c)             the armour, fitted to an avatar's own parts (torso, upper / lower arms, thighs / shins, head) and parented
//                           to them, as layers the episode switches on: shirt, gambeson (puff 0..1), mail, breastplate + faulds, limb
//                           tubes (stiff) and jointed plates (lames that slide like a lobster's tail), rondels, the pig-face bascinet,
//                           the surcoat (its painted sun drawn as the brush goes)
// Props: the mattress, the arrow, the 3000 rings, the hammer, the glowing sheet, the lobster, the egg, the paper, the X-ray ribs.
// Units: studs (S = 3.4 a metre). The hero stands at the origin facing +z; the armies are at z < -70.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3, rng, lerp, clamp, smooth } from './core.js';
import { canvasTex } from './props.js';
import { clouds } from './atmos.js';

export const S = 3.4;
const PF = new Map();
export const PF838 = ['saddled-horse-da86d3', 'pig-base', 'anvil-1286cb', 'arming-sword-ab8738', 'club-and-mace-34b88c', 'spear-soldier-base',
  'village-guard-5f0f6f', 'kite-shield-343e62', 'faction-banner-pole-39835b', 'wooden-crate-e46521', 'oak-tree-50ee7c', 'broadleaf-oak-997c22',
  'soldiers-tent-4bd5b9', 'commander-s-tent-c8b8b5', 'hay-bale-079e8c', 'barrel-aadc94', 'garden-rock-7f5d60'];
export async function loadSet838() {
  const ldr = new GLTFLoader();
  await Promise.all(PF838.map(async (id) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`); PF.set(id, g); }));
}
export const pfClips = (id) => PF.get(id).animations;
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}
// a rigged clone playing one clip, pure in t (mixer.setTime)
export function pfAnim(id, clip, o = {}) {
  const m = pf(id, o), mx = new THREE.AnimationMixer(m), cl = PF.get(id).animations.find((a) => a.name === clip) || PF.get(id).animations[0];
  if (cl) { const a = mx.clipAction(cl); a.play(); }
  m.userData.mixer = mx; m.userData.ph = o.ph || 0; m.userData.speed = o.speed || 1;
  m.update = (t) => mx.setTime(Math.max(0, t * m.userData.speed + m.userData.ph));
  return m;
}
// every mesh of a static model as InstancedMesh (one draw per material) at the given matrices
function instanced(id, mats, parent) {
  const src = PF.get(id).scene; src.updateMatrixWorld(true);
  const out = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length), L = o.matrixWorld.clone(), M = new THREE.Matrix4();
    mats.forEach((m, i) => { M.multiplyMatrices(m, L); im.setMatrixAt(i, M); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); out.push(im);
  });
  return out;
}

// ---------------- the land ----------------
const hash2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), w = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), w);
}
// ground height: flat round the hero (r < 45), the far slope rising behind (z < 0) and gentle hills to the sides
export function groundY(x, z) {
  const r = Math.hypot(x * 0.8, z), k = smooth(45, 140, r);
  const hills = 26 * vnoise(x * 0.007 + 3.1, z * 0.007 + 1.7) + 12 * vnoise(x * 0.019, z * 0.019 + 5) - 14;
  const back = z < 0 ? smooth(40, 220, -z) * 22 : 0;
  return k * Math.max(-3, hills) + back;
}
function grassTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(5); c.fillStyle = '#6aa848'; c.fillRect(0, 0, w, h);
    for (const [col, n, s0, s1, a] of [['#5a9a3e', 1600, 2, 9, 0.5], ['#80bd58', 1400, 1.5, 6, 0.55], ['#4a8233', 500, 1, 3, 0.6], ['#a8cf78', 380, 1, 2.5, 0.5]]) {
      c.fillStyle = col; for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()); c.globalAlpha = a * (0.5 + r() * 0.5); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * 0.6, r() * 3, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
  });
}
export function field(scene) {
  const W = { g: new THREE.Group() }; scene.add(W.g);
  // the ground: a 2400-stud plane, finer near the middle (a radial grid)
  const geo = new THREE.PlaneGeometry(2400, 2400, 300, 300); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color('#79b85a'), c1 = new THREE.Color('#a2cf70'), c2 = new THREE.Color('#4f9447');
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), z = P.getZ(i);
    const f = Math.sign(x) * Math.pow(Math.abs(x) / 1200, 1.6) * 1200, g = Math.sign(z) * Math.pow(Math.abs(z) / 1200, 1.6) * 1200; x = f; z = g;   // denser in the middle
    const y = groundY(x, z); P.setXYZ(i, x, y, z);
    const n = vnoise(x * 0.03, z * 0.03), cc = c0.clone().lerp(c1, clamp(y / 30) * 0.6 + n * 0.25).lerp(c2, clamp(0.35 - n) * 0.6);
    col.set([cc.r, cc.g, cc.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const gt = grassTex(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(160, 160);
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 0.95 }));
  ground.receiveShadow = true; W.g.add(ground); W.ground = ground;
  // trees on the hills (instanced oaks), none in the middle meadow
  const r = rng(11), M = new THREE.Matrix4(), q = new THREE.Quaternion(), oaks = [[], []];
  for (let i = 0; i < 420; i++) {
    const a = r() * Math.PI * 2, d = 60 + Math.pow(r(), 0.7) * 700, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d - 40;
    if (z > 30 && Math.abs(x) < 120) continue;   // keep the camera's side open
    if (z < -60 && z > -150 && Math.abs(x) < 110) continue;   // the armies' ground
    const s = (0.8 + r() * 0.6) * S, y = groundY(x, z) - 0.3;
    q.setFromAxisAngle(v3(0, 1, 0), r() * 6.28); M.compose(v3(x, y, z), q, v3(s, s * (0.9 + r() * 0.3), s)); oaks[i % 2].push(M.clone());
  }
  // a few big hero trees framing the meadow (the reference's foreground oaks)
  for (const [x, z, s] of [[-26, -12, 1.5], [31, -22, 1.35], [-44, 20, 1.6], [48, 12, 1.4], [-18, -48, 1.3]]) { q.identity(); M.compose(v3(x, groundY(x, z), z), q, v3(s * S, s * S, s * S)); oaks[0].push(M.clone()); }
  instanced('oak-tree-50ee7c', oaks[0], W.g); instanced('broadleaf-oak-997c22', oaks[1], W.g);
  // grass tufts round the hero (instanced blades, three shades)
  { const blade = new THREE.ConeGeometry(0.06, 0.5, 3); blade.translate(0, 0.25, 0);
    const n = 9000, mats = ['#55943a', '#73b04f', '#90c464'].map((cc) => new THREE.MeshStandardMaterial({ color: cc, roughness: 0.9 }));
    mats.forEach((m, j) => { const im = new THREE.InstancedMesh(blade, m, n / 3); const rr = rng(40 + j);
      for (let i = 0; i < n / 3; i++) { const a = rr() * 6.28, d = 3 + Math.sqrt(rr()) * 70, x = Math.cos(a) * d, z = Math.sin(a) * d; const s = 0.6 + rr() * 0.9;
        q.setFromEuler(new THREE.Euler((rr() - 0.5) * 0.5, rr() * 6.28, (rr() - 0.5) * 0.5)); M.compose(v3(x, groundY(x, z), z), q, v3(s, s * (0.7 + rr()), s)); im.setMatrixAt(i, M); }
      im.receiveShadow = true; im.frustumCulled = false; W.g.add(im); }); }
  // wild flowers dotted in the meadow
  { const fl = new THREE.IcosahedronGeometry(0.16, 0), rr = rng(77);
    ['#ffffff', '#ffe04a', '#ff6fa8', '#b58cff'].forEach((cc, j) => { const im = new THREE.InstancedMesh(fl, new THREE.MeshStandardMaterial({ color: cc, roughness: 0.6, emissive: cc, emissiveIntensity: 0.06 }), 220);
      for (let i = 0; i < 220; i++) { const a = rr() * 6.28, d = 6 + Math.sqrt(rr()) * 60, x = Math.cos(a) * d, z = Math.sin(a) * d; M.compose(v3(x, groundY(x, z) + 0.35 + rr() * 0.3, z), q.identity(), v3(1, 0.6, 1)); im.setMatrixAt(i, M); }
      im.frustumCulled = false; W.g.add(im); }); }
  // the two armies on the far slope: rows of soldiers, banners, tents
  W.anim = [];
  const army = (cx, cz, rows, cols, id, banner, ph) => {
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const x = cx + (j - cols / 2) * 4.6 + (hash2(i, j) - 0.5) * 1.6, z = cz - i * 5 + (hash2(j, i) - 0.5) * 1.2;
      const m = pfAnim(j % 3 === 1 ? 'village-guard-5f0f6f' : id, 'Idle', { x, y: groundY(x, z), z, ry: (hash2(i * 3, j) - 0.5) * 0.4, ph: ph + hash2(i, j * 7) * 3 });
      W.g.add(m); W.anim.push(m);
    }
    for (let k = 0; k < 4; k++) { const x = cx + (k - 1.5) * 13, z = cz + 4; const b = pfAnim('faction-banner-pole-39835b', 'tick', { x, y: groundY(x, z), z, s: 1.25, ph: k * 0.7 }); W.g.add(b); W.anim.push(b);
      b.traverse((o) => { if (o.isMesh && /banner|tail/.test(o.name)) { o.material = o.material.clone(); o.material.color.set(banner[k % banner.length]); } }); }
  };
  army(-38, -78, 3, 9, 'spear-soldier-base', ['#2f5bd8', '#f2c230'], 0);
  army(40, -84, 3, 9, 'spear-soldier-base', ['#d8352f', '#2f5bd8'], 1.3);
  for (const [x, z, id, ry] of [[-70, -105, 'soldiers-tent-4bd5b9', 0.4], [-52, -118, 'commander-s-tent-c8b8b5', -0.2], [66, -110, 'soldiers-tent-4bd5b9', -0.5], [86, -98, 'soldiers-tent-4bd5b9', 0.9]]) W.g.add(pf(id, { x, y: groundY(x, z), z, ry }));
  for (const [x, z, id, ry] of [[-16, -30, 'hay-bale-079e8c', 0.3], [-19, -33, 'hay-bale-079e8c', 1.1], [22, -36, 'barrel-aadc94', 0], [23.5, -34, 'barrel-aadc94', 0], [-30, 6, 'garden-rock-7f5d60', 0.5], [36, -2, 'garden-rock-7f5d60', 2]]) W.g.add(pf(id, { x, y: groundY(x, z), z, ry }));
  // a far castle on the ridge (code-built stone)
  { const stone = new THREE.MeshStandardMaterial({ color: '#b9b4aa', roughness: 0.9 }), roof = new THREE.MeshStandardMaterial({ color: '#4a5fa8', roughness: 0.7 });
    const C = new THREE.Group(), cx = 90, cz = -330; C.position.set(cx, groundY(cx, cz) - 1, cz); W.g.add(C);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 16, 34), stone); wall.position.y = 8; C.add(wall);
    for (const [x, z] of [[-30, -17], [30, -17], [-30, 17], [30, 17], [0, 0]]) { const h = x === 0 ? 40 : 26, tw = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, h, 16), stone); tw.position.set(x, h / 2, z); C.add(tw);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(7.4, 13, 16), roof); cone.position.set(x, h + 6.5, z); C.add(cone); }
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), stone); m.position.set(-27 + i * 4.2, 17, 17); C.add(m); }
    C.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  W.clouds = clouds(scene, { count: 14, y: 220, spread: 1500, size: 34, seed: 8, drift: 0.8 });
  W.update = (t) => { W.anim.forEach((m) => m.update(t)); W.clouds.update(t); };
  return W;
}

// ---------------- materials ----------------
function ringTex() {   // chainmail: rows of interlocking rings (colour + a matching bump)
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#3c4048'; c.fillRect(0, 0, w, h);
    const R = 11, dx = 16, dy = 12;
    for (let row = -1; row < h / dy + 1; row++) for (let k = -1; k < w / dx + 1; k++) {
      const x = k * dx + (row % 2) * dx / 2, y = row * dy;
      c.lineWidth = 4.2; c.strokeStyle = '#1c1f24'; c.beginPath(); c.ellipse(x, y, R * 0.75, R * 0.55, 0, 0, 7); c.stroke();
      c.lineWidth = 2.6; c.strokeStyle = '#d7dce4'; c.beginPath(); c.ellipse(x, y, R * 0.75, R * 0.55, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.strokeStyle = '#a3a9b3'; c.beginPath(); c.ellipse(x, y, R * 0.75, R * 0.55, 0, 0.1, Math.PI * 0.95); c.stroke();
    }
  });
}
function quiltTex(col) {   // gambeson: cloth weave with a stitch line down each rib
  return canvasTex(256, 256, (c, w, h) => {
    const r = rng(3); c.fillStyle = col; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) { c.globalAlpha = 0.08 + r() * 0.08; c.fillStyle = r() < 0.5 ? '#ffffff' : '#5a4630'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
    c.globalAlpha = 0.5; c.strokeStyle = '#6b5638'; c.setLineDash([6, 5]); c.lineWidth = 2;
    for (let y = 8; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.globalAlpha = 1;
  });
}
function knitTex() {   // the thick shirt: a cable knit
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#ece6da'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 10) { c.fillStyle = (x / 16 + y / 10) % 2 ? '#dcd4c5' : '#f6f1e7'; c.beginPath(); c.ellipse(x + 8, y + 5, 6, 4.4, 0.5, 0, 7); c.fill(); }
  });
}
export const MAT = {};
function mats() {
  if (MAT.steel) return MAT;
  MAT.steel = new THREE.MeshStandardMaterial({ color: '#d9dee6', metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });
  MAT.steelDark = new THREE.MeshStandardMaterial({ color: '#8d949e', metalness: 1, roughness: 0.32 });
  const rt = ringTex(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(5, 5);
  const rb = ringTex(); rb.colorSpace = THREE.NoColorSpace; rb.wrapS = rb.wrapT = THREE.RepeatWrapping; rb.repeat.set(5, 5);
  MAT.mail = new THREE.MeshStandardMaterial({ map: rt, bumpMap: rb, bumpScale: 2.2, metalness: 0.85, roughness: 0.38, color: '#ffffff' });
  const qt = quiltTex('#cdb48a'); qt.wrapS = qt.wrapT = THREE.RepeatWrapping; qt.repeat.set(1, 3);
  MAT.quilt = new THREE.MeshStandardMaterial({ map: qt, roughness: 0.92, color: '#ffffff' });
  const kt = knitTex(); kt.wrapS = kt.wrapT = THREE.RepeatWrapping; kt.repeat.set(3, 3);
  MAT.knit = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.95 });
  MAT.slit = new THREE.MeshStandardMaterial({ color: '#0d0d10', roughness: 1 });
  MAT.leather = new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.8 });
  return MAT;
}

// ---------------- geometry ----------------
// a tube with a squircle cross-section (p: 2 = ellipse, 4 = a rounded box), y from 0 up to h; optional ribs and a front bulge
export function tube({ rx, rz, h, p = 2, ribs = 0, rd = 0, seg = 64, hs = 12, bot = 1, top = 1, bulge = 0, keel = 0, open = true, puffY = 0 }) {
  const g = new THREE.CylinderGeometry(1, 1, h, seg, hs, open); g.translate(0, h / 2, 0); g.rotateY(Math.PI);   // the uv seam at the back
  const Pp = g.attributes.position, e = 2 / p;
  for (let i = 0; i < Pp.count; i++) {
    const x = Pp.getX(i), y = Pp.getY(i), z = Pp.getZ(i), a = Math.atan2(z, x), u = clamp(y / h);
    const cx = Math.cos(a), sz = Math.sin(a);
    let k = lerp(bot, top, u) * (1 + (ribs ? rd * (0.5 + 0.5 * Math.cos(a * ribs)) : 0)) * (1 + puffY * Math.sin(Math.PI * ((u * 6) % 1)));
    k *= 1 + bulge * Math.max(0, sz) ** 1.5 * Math.sin(Math.PI * clamp(u * 1.1)) + keel * Math.exp(-((a - Math.PI / 2) ** 2) * 60) * Math.sin(Math.PI * u);
    if (Math.abs(x) + Math.abs(z) < 1e-6) { Pp.setXYZ(i, 0, y, 0); continue; }   // the cap's centre
    const rr = Math.hypot(x, z);
    Pp.setXYZ(i, Math.sign(cx) * Math.abs(cx) ** e * rx * k * rr, y, Math.sign(sz) * Math.abs(sz) ** e * rz * k * rr);
  }
  g.computeVertexNormals(); return g;
}
const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; };
// the local box of the meshes directly in a group (not its child joints)
export function segBox(g) {
  const b = new THREE.Box3();
  g.children.forEach((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); } });
  return b;
}
function allBox(g) { const b = new THREE.Box3(), inv = new THREE.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
  g.traverse((m) => { if (m.isMesh && m.visible) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } }); return b; }

// ---------------- the suit ----------------
// L: { shirt, gamb, mail, plate, limbsStiff, limbs, rondel, helm, visor, surcoat } groups (all hidden at first); set the episode's knobs on it
export function makeSuit(c) {
  mats();
  const L = {}, mk = (name) => { L[name] = []; return (o) => { L[name].push(o); o.visible = false; return o; }; };
  c.root.updateMatrixWorld(true);
  const tb = segBox(c.torso), tc = tb.getCenter(v3()), th = tb.getSize(v3()).multiplyScalar(0.5);
  const TX = th.x / 0.84, TZ = th.z / 0.84;   // a squircle round the box torso
  const ua = c.arms.map(segBox), fa = c.elbow.map(segBox), th0 = c.legs.map(segBox), sh0 = c.knee.map(segBox);
  const hb = allBox(c.head), hc = hb.getCenter(v3()), hh = hb.getSize(v3()).multiplyScalar(0.5);
  L.dims = { tb, tc, th, TX, TZ, hb };
  const seg = (b, pad) => { const cc = b.getCenter(v3()), s = b.getSize(v3()).multiplyScalar(0.5); return { cc, rx: s.x / 0.84 + pad, rz: s.z / 0.84 + pad, y0: b.min.y, h: s.y * 2 }; };
  // 1) the thick shirt (a cable-knit sweater over the avatar's top) + the cut the first sword leaves
  const shirt = mk('shirt');
  shirt(mesh(tube({ rx: TX + 0.06, rz: TZ + 0.06, h: th.y * 2 + 0.05, p: 4, seg: 48, top: 0.97 }), MAT.knit, c.torso, tc.x, tb.min.y - 0.05, tc.z));
  for (const s of [0, 1]) { const a = seg(ua[s], 0.05), b = seg(fa[s], 0.05);
    shirt(mesh(tube({ rx: a.rx, rz: a.rz, h: a.h + 0.05, p: 4, seg: 32 }), MAT.knit, c.arms[s], a.cc.x, a.y0, a.cc.z));
    shirt(mesh(tube({ rx: b.rx, rz: b.rz, h: b.h * 0.75, p: 4, seg: 32 }), MAT.knit, c.elbow[s], b.cc.x, b.y0 + b.h * 0.25, b.cc.z)); }
  L.cut = new THREE.Group(); c.torso.add(L.cut); L.cut.visible = false;
  { const strip = mesh(new THREE.BoxGeometry(th.x * 2.6, 0.14, 0.08), MAT.slit, L.cut, tc.x, tc.y + 0.1, tc.z + TZ + 0.08); strip.rotation.z = -0.62;
    const lip = mesh(new THREE.BoxGeometry(th.x * 2.6, 0.06, 0.1), new THREE.MeshStandardMaterial({ color: '#c8bfae', roughness: 1 }), L.cut, tc.x, tc.y + 0.2, tc.z + TZ + 0.1); lip.rotation.z = -0.62; }
  // 2) the gambeson: quilted ribs, a skirt to mid-thigh, puffed sleeves (scale knob L.puff 0..1)
  const gamb = mk('gamb'); const GP = 0.3; L.sleeves = [];
  L.gambT = gamb(mesh(tube({ rx: TX + GP, rz: TZ + GP, h: th.y * 2 + 0.25, p: 3, ribs: 26, rd: 0.06, seg: 96, hs: 18, top: 0.93 }), MAT.quilt, c.torso, tc.x, tb.min.y - 0.1, tc.z));
  L.gambY = gamb(mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.quilt, c.torso, tc.x, tb.max.y + 0.1, tc.z)); L.gambY.scale.set(TX + GP - 0.05, 0.5, TZ + GP - 0.05);
  const skirtH = th0[0].getSize(v3()).y * 0.62;
  L.gambS = gamb(mesh(tube({ rx: TX + GP + 0.05, rz: TZ + GP + 0.15, h: skirtH, p: 3, ribs: 26, rd: 0.06, seg: 96, hs: 10, bot: 1.22, top: 1 }), MAT.quilt, c.torso, tc.x, tb.min.y - skirtH, tc.z));
  for (const s of [0, 1]) { const a = seg(ua[s], 0.24), b = seg(fa[s], 0.2);
    L.sleeves.push(gamb(mesh(tube({ rx: a.rx, rz: a.rz, h: a.h + 0.2, p: 3, ribs: 14, rd: 0.07, seg: 56, puffY: 0.05 }), MAT.quilt, c.arms[s], a.cc.x, a.y0 - 0.05, a.cc.z)));
    L.sleeves.push(gamb(mesh(tube({ rx: b.rx, rz: b.rz, h: b.h * 0.72, p: 3, ribs: 14, rd: 0.07, seg: 56, puffY: 0.05, bot: 0.92 }), MAT.quilt, c.elbow[s], b.cc.x, b.y0 + b.h * 0.28, b.cc.z))); }
  // 3) mail: a hauberk over the gambeson (shorter skirt, short sleeves)
  const mail = mk('mail'); const MP = GP + 0.11;
  mail(mesh(tube({ rx: TX + MP, rz: TZ + MP, h: th.y * 2 + 0.2, p: 3, seg: 72, top: 0.95 }), MAT.mail, c.torso, tc.x, tb.min.y - 0.08, tc.z));
  L.mailY = mail(mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.mail, c.torso, tc.x, tb.max.y + 0.1, tc.z)); L.mailY.scale.set(TX + MP - 0.05, 0.56, TZ + MP - 0.05);
  mail(mesh(tube({ rx: TX + MP + 0.08, rz: TZ + MP + 0.18, h: skirtH * 0.8, p: 3, seg: 72, bot: 1.2 }), MAT.mail, c.torso, tc.x, tb.min.y - skirtH * 0.8, tc.z));
  for (const s of [0, 1]) { const a = seg(ua[s], 0.34); L.sleeves.push(mail(mesh(tube({ rx: a.rx, rz: a.rz, h: a.h * 0.75, p: 3, seg: 48, bot: 1.06 }), MAT.mail, c.arms[s], a.cc.x, a.y0 + a.h * 0.25, a.cc.z))); }
  // 4) the breastplate (a bulge and a keel down the front, flutes) and the faulds below it
  const plate = mk('plate'); const PP = MP + 0.12;
  L.breast = plate(mesh(tube({ rx: TX + PP, rz: TZ + PP, h: th.y * 1.6, p: 2.6, seg: 96, hs: 24, bulge: 0.12, keel: 0.04, ribs: 18, rd: 0.012, top: 0.9 }), MAT.steel, c.torso, tc.x, tb.min.y + th.y * 0.5, tc.z));
  for (let k = 0; k < 3; k++) plate(mesh(tube({ rx: TX + PP + 0.02 + k * 0.05, rz: TZ + PP + 0.08 + k * 0.06, h: 0.42, p: 2.6, seg: 72, bot: 1.06 }), MAT.steel, c.torso, tc.x, tb.min.y + th.y * 0.52 - (k + 1) * 0.36, tc.z));
  L.plateHot = L.breast;
  // 5) limbs: stiff one-piece tubes (no joints yet), then jointed plates with lames at elbows and knees + pauldrons
  const stiff = mk('stiff'), limbs = mk('limbs');
  const steelTube = (b, pad, fr = 1, o = {}) => { const d = seg(b, pad); return { d, g: tube({ rx: d.rx, rz: d.rz, h: d.h * fr, p: 2.4, seg: 48, ribs: 12, rd: 0.015, ...o }) }; };
  L.lames = [];
  for (const s of [0, 1]) {
    const a = steelTube(ua[s], 0.3), b = steelTube(fa[s], 0.26);
    // stiff: one tube from the shoulder to the wrist on the upper arm (the elbow stays straight while it is on)
    const full = a.d.h + b.d.h; stiff(mesh(tube({ rx: a.d.rx, rz: a.d.rz, h: full * 0.92, p: 2.4, seg: 48, ribs: 12, rd: 0.015, bot: 0.86 }), MAT.steel, c.arms[s], a.d.cc.x, a.d.y0 - b.d.h * 0.85, a.d.cc.z));
    limbs(mesh(a.g, MAT.steel, c.arms[s], a.d.cc.x, a.d.y0 + a.d.h * 0.32, a.d.cc.z)).scale.y = 0.62;
    limbs(mesh(b.g, MAT.steel, c.elbow[s], b.d.cc.x, b.d.y0 + b.d.h * 0.14, b.d.cc.z)).scale.y = 0.62;
    // lames round the elbow joint: each turns a share of the bend (they slide over each other)
    const ej = c.elbow[s].position;
    for (let i = 0; i < 4; i++) { const pv = new THREE.Group(); pv.position.copy(ej); c.arms[s].add(pv);
      const r0 = Math.max(a.d.rx, a.d.rz) * (1.04 + i * 0.03); const l = mesh(tube({ rx: r0, rz: r0 * 1.04, h: 0.42, p: 2, seg: 40, bot: 1.04 }), MAT.steel, pv, a.d.cc.x - ej.x, 0.5 - i * 0.33, a.d.cc.z - ej.z);
      limbs(pv); void l; L.lames.push({ pv, s, k: (i + 0.5) / 4, leg: false }); }
    // the couter's wing (the round plate on the elbow's outside)
    { const pv = L.lames[L.lames.length - 2].pv, w = mesh(new THREE.SphereGeometry(0.46, 20, 10, 0, Math.PI * 2, 0, 0.9), MAT.steel, pv, a.d.cc.x - ej.x + c.sx[s] * (a.d.rx + 0.12), 0.05, a.d.cc.z - ej.z); w.rotation.z = -c.sx[s] * Math.PI / 2; }
    // the pauldron: three stacked lames over the shoulder
    for (let i = 0; i < 3; i++) { const r0 = Math.max(a.d.rx, a.d.rz) * (1.22 - i * 0.07); const p = mesh(new THREE.SphereGeometry(r0, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.steel, c.arms[s], a.d.cc.x + c.sx[s] * 0.1, a.d.y0 + a.d.h - 0.25 - i * 0.38, a.d.cc.z); p.scale.set(1, 0.62, 1); limbs(p); }
    // the gauntlet over the hand
    { const hb2 = seg(fa[s], 0.22); limbs(mesh(tube({ rx: hb2.rx, rz: hb2.rz, h: hb2.h * 0.34, p: 3, seg: 32, open: false, ribs: 8, rd: 0.03 }), MAT.steel, c.elbow[s], hb2.cc.x, hb2.y0 - 0.06, hb2.cc.z)); }
    // legs
    const t = steelTube(th0[s], 0.22), sh = steelTube(sh0[s], 0.18);
    stiff(mesh(tube({ rx: t.d.rx, rz: t.d.rz, h: t.d.h + sh.d.h * 0.9, p: 2.4, seg: 48, ribs: 12, rd: 0.015, bot: 0.85 }), MAT.steel, c.legs[s], t.d.cc.x, t.d.y0 - sh.d.h * 0.85, t.d.cc.z));
    limbs(mesh(t.g, MAT.steel, c.legs[s], t.d.cc.x, t.d.y0 + t.d.h * 0.3, t.d.cc.z)).scale.y = 0.66;
    limbs(mesh(sh.g, MAT.steel, c.knee[s], sh.d.cc.x, sh.d.y0 + sh.d.h * 0.12, sh.d.cc.z)).scale.y = 0.7;
    const kj = c.knee[s].position;
    for (let i = 0; i < 4; i++) { const pv = new THREE.Group(); pv.position.copy(kj); c.legs[s].add(pv);
      const r0 = Math.max(t.d.rx, t.d.rz) * (1.06 + i * 0.03); mesh(tube({ rx: r0, rz: r0 * 1.06, h: 0.4, p: 2, seg: 40, bot: 1.04 }), MAT.steel, pv, t.d.cc.x - kj.x, 0.45 - i * 0.3, t.d.cc.z - kj.z);
      limbs(pv); L.lames.push({ pv, s, k: (i + 0.5) / 4, leg: true }); }
    { const pv = L.lames[L.lames.length - 2].pv, w = mesh(new THREE.SphereGeometry(0.42, 20, 10, 0, Math.PI * 2, 0, 0.9), MAT.steel, pv, t.d.cc.x - kj.x, 0.05, t.d.cc.z - kj.z + t.d.rz + 0.08); w.rotation.x = Math.PI / 2; }
  }
  // 6) rondels: a round disc with a boss in front of each armpit (on the torso)
  const rondel = mk('rondel'); L.rondels = [];
  for (const s of [0, 1]) { const g = new THREE.Group(); g.position.set(tc.x + c.sx[s] * (th.x + 0.15), tb.max.y - 0.55, tc.z + TZ + PP + 0.2); g.rotation.set(Math.PI / 2, 0, 0); g.rotation.z = c.sx[s] * 0.35; c.torso.add(g);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 40), MAT.steel, g); mesh(new THREE.ConeGeometry(0.16, 0.26, 16), MAT.steelDark, g, 0, 0.16, 0); rondel(g); L.rondels.push(g); }
  // 7) the bascinet: a pointed dome, a mail aventail to the shoulders, the pig-face visor on side pivots (L.visor.rotation.x lifts it)
  const helm = mk('helm'); const HR = Math.max(hh.x, hh.z) * 1.18 + 0.12;
  L.helmG = new THREE.Group(); L.helmG.position.copy(hc); c.head.add(L.helmG); helm(L.helmG);
  { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * HR * (1 - 0.18 * u * u), -hh.y * 0.65 + (hh.y * 0.65 + HR * 1.25) * Math.sin(a) ** 0.85)); }
    pts.push(new THREE.Vector2(0.001, -hh.y * 0.65 + HR * 1.25 + 0.35));
    L.dome = mesh(new THREE.LatheGeometry(pts, 48), MAT.steel, L.helmG); L.dome.scale.z = (hh.z * 1.18 + 0.15) / HR * 1.08; }
  L.aven = mesh(tube({ rx: HR * 1.02, rz: HR * 1.0, h: hh.y * 0.9, p: 2, seg: 48, bot: 1.55 }), MAT.mail, L.helmG, 0, -hh.y * 0.65 - hh.y * 0.85, 0);
  L.visor = new THREE.Group(); L.visor.position.set(0, hh.y * 0.12, 0); L.helmG.add(L.visor);
  { const snout = new THREE.LatheGeometry([0, 0.2, 0.45, 0.7, 0.9, 1].map((u) => new THREE.Vector2(HR * 0.95 * (1 - u) ** 0.9 + 0.08, u * HR * 1.65)), 36); snout.rotateX(Math.PI / 2);
    const s = mesh(snout, MAT.steel, L.visor, 0, -hh.y * 0.1, HR * 0.28); s.scale.set(1.05, 0.95, 1);
    for (const sd of [-1, 1]) { const sl = mesh(new THREE.BoxGeometry(HR * 0.62, 0.13, 0.5), MAT.slit, L.visor, sd * HR * 0.38, hh.y * 0.28, HR * 0.95); sl.rotation.y = sd * 0.5; }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.28; mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), MAT.slit, L.visor, Math.sin(a) * HR * 0.62, -hh.y * 0.42, HR * 1.12 + Math.cos(a) * 0.2).rotation.x = Math.PI / 2; }
    for (const sd of [-1, 1]) mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), MAT.steelDark, L.visor, sd * HR * 0.99, 0, 0).rotation.z = Math.PI / 2; }
  // 8) the surcoat: blue cloth over it all, a painted sun on the front (L.paint(p) draws it to p of the way)
  const sur = mk('sur'); const SP = PP + 0.22;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const sg = cv.getContext('2d');
  const stex = new THREE.CanvasTexture(cv); stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 8;
  const smat = new THREE.MeshStandardMaterial({ map: stex, roughness: 0.85, side: THREE.DoubleSide });
  let lastP = -1;
  L.paint = (p) => {
    p = Math.round(clamp(p) * 60) / 60; if (p === lastP) return; lastP = p;
    sg.fillStyle = '#1f4fc4'; sg.fillRect(0, 0, 1024, 512);
    const r = rng(9); for (let i = 0; i < 1600; i++) { sg.globalAlpha = 0.07; sg.fillStyle = r() < 0.5 ? '#000' : '#fff'; sg.fillRect(r() * 1024, r() * 512, 2, 1); } sg.globalAlpha = 1;
    // the front faces +z: u = 0.75 on the squircle (atan2 = +pi/2 -> u = 0.25 on three's cylinder; measured below)
    const cx = L.sunU * 1024, cy = 512 * 0.58, n = 16;
    sg.fillStyle = '#f5c23a'; sg.strokeStyle = '#b8811a'; sg.lineWidth = 4;
    const rays = Math.floor(clamp(p * 1.6) * n);
    for (let i = 0; i < rays; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, L1 = i % 2 ? 120 : 150; sg.beginPath(); sg.moveTo(cx + Math.cos(a - 0.12) * 62, cy + Math.sin(a - 0.12) * 62); sg.lineTo(cx + Math.cos(a) * L1, cy + Math.sin(a) * L1); sg.lineTo(cx + Math.cos(a + 0.12) * 62, cy + Math.sin(a + 0.12) * 62); sg.closePath(); sg.fill(); }
    const dp = clamp((p - 0.55) / 0.45); if (dp > 0) { sg.beginPath(); sg.moveTo(cx, cy); sg.arc(cx, cy, 66, -Math.PI / 2, -Math.PI / 2 + dp * Math.PI * 2); sg.closePath(); sg.fill(); if (dp >= 1) sg.stroke(); }
    // a gold hem
    sg.fillStyle = '#e6b43a'; sg.fillRect(0, 496, 1024, 16); sg.fillRect(0, 0, 1024, 10);
    stex.needsUpdate = true;
  };
  const surH = th.y * 2 + skirtH * 1.05;
  L.surT = sur(mesh(tube({ rx: TX + SP, rz: TZ + SP + 0.12, h: surH, p: 3, seg: 96, hs: 16, bot: 1.24, top: 0.94, bulge: 0.12 }), smat, c.torso, tc.x, tb.max.y - 0.05 - surH, tc.z));
  { // the tube's uv: u = (theta' from the seam); find the u of the front (+z) vertex
    const g = L.surT.geometry, P = g.attributes.position, UV = g.attributes.uv; let best = -1, bu = 0.25;
    for (let i = 0; i < P.count; i++) { if (P.getZ(i) > best) { best = P.getZ(i); bu = UV.getX(i); } } L.sunU = bu; }
  L.paint(0);
  L.surY = sur(mesh(new THREE.SphereGeometry(1, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), smat, c.torso, tc.x, tb.max.y - 0.06, tc.z)); L.surY.scale.set(TX + SP - 0.02, 0.42, TZ + SP + 0.1);
  L.surMat = smat;
  // the knobs
  L.show = (name, on) => L[name].forEach((o) => { o.visible = on; });
  L.puff = (k) => { const s = lerp(0.62, 1, k); L.gamb.forEach((o) => { if (o === L.gambY) { o.scale.set((TX + GP - 0.05) * s, 0.5 * s, (TZ + GP - 0.05) * s); return; } o.scale.x = o.scale.z = s; }); };
  L.bend = () => { for (const l of L.lames) { const j = l.leg ? c.knee[l.s] : c.elbow[l.s]; l.pv.rotation.x = j.rotation.x * l.k; } };
  L.all = () => { const out = []; for (const k of ['shirt', 'gamb', 'mail', 'plate', 'stiff', 'limbs', 'rondel', 'helm', 'sur']) out.push(...L[k]); return out; };
  return L;
}

// ---------------- props ----------------
export function mattress() {   // a striped mattress stood on its end (for the size gag)
  const g = new THREE.Group();
  const t = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#f4f6fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f63c9'; for (let x = 6; x < w; x += 22) c.fillRect(x, 0, 9, h); c.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 32; y < h; y += 64) for (let x = 20; x < w; x += 44) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.6, 1.6, 4, 8, 2), m); box.position.y = 3.3; box.castShadow = true; box.receiveShadow = true;
  const P = box.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setZ(i, z * (1 - 0.15 * (Math.abs(x) / 1.6) ** 4 - 0.1 * (Math.abs(y) / 3.3) ** 6)); } box.geometry.computeVertexNormals();
  g.add(box); return g;
}
export function arrow() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 0.7 });
  const sh = mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.4, 8), wood, g, 0, 0, 0); sh.rotation.x = Math.PI / 2;
  const hd = mesh(new THREE.ConeGeometry(0.13, 0.42, 4), MAT.steelDark || new THREE.MeshStandardMaterial({ color: '#777', metalness: 1, roughness: 0.3 }), g, 0, 0, 1.9); hd.rotation.x = Math.PI / 2;
  const fm = new THREE.MeshStandardMaterial({ color: '#e44b3a', roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) { const f = mesh(new THREE.PlaneGeometry(0.22, 0.6), fm, g, 0, 0, -1.45); f.rotation.set(0, Math.PI / 2, i * Math.PI * 2 / 3); f.position.x = Math.cos(i * 2.09) * 0.1; f.position.y = Math.sin(i * 2.09) * 0.1; }
  return g;
}
export function hammer() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.0, 10), new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.75 }), g, 0, 0.6, 0);
  const h = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 14), new THREE.MeshStandardMaterial({ color: '#4c4f55', metalness: 1, roughness: 0.35 }), g, 0, 1.55, 0); h.rotation.z = Math.PI / 2;
  return g;
}
// the glowing sheet: a plane that curves from flat (k = 0) into a chest shape (k = 1); heat 0..1 drives the glow
export function hotSheet() {
  const geo = new THREE.PlaneGeometry(2.6, 2.4, 24, 20); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.MeshStandardMaterial({ color: '#c9ccd3', metalness: 0.9, roughness: 0.3, emissive: '#ff5a10', emissiveIntensity: 2.5, side: THREE.DoubleSide });
  const o = new THREE.Mesh(geo, m); o.castShadow = true;
  o.set = (k, heat) => {
    const P = geo.attributes.position;
    const R = 1.3 / Math.max(1e-4, 1.3 * k);   // the bend radius: straight at k = 0, a half-round chest at k = 1
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], a = x / R;
      P.setXYZ(i, k < 1e-3 ? x : R * Math.sin(a), (k < 1e-3 ? 0 : -R * (1 - Math.cos(a))) + 0.12 * k * Math.sin(Math.PI * (z + 1.2) / 2.4), z); }
    P.needsUpdate = true; geo.computeVertexNormals();
    m.emissiveIntensity = 2.8 * heat; m.emissive.setRGB(1, lerp(0.15, 0.45, heat), 0.04);
  };
  o.set(0, 1); return o;
}
export function lobster() {   // a code-built lobster: a segmented tail that curls (o.curl(k)), the body and two claws
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#d8301e', roughness: 0.45, metalness: 0.1 }), dark = new THREE.MeshStandardMaterial({ color: '#7a1408', roughness: 0.5 });
  const body = mesh(new THREE.CapsuleGeometry(0.7, 1.8, 8, 20), red, g, 0, 0, 0.6); body.rotation.x = Math.PI / 2; body.scale.set(1, 1, 0.85);
  for (const sd of [-1, 1]) { mesh(new THREE.SphereGeometry(0.12, 10, 8), dark, g, sd * 0.35, 0.45, 1.9);
    const arm = new THREE.Group(); arm.position.set(sd * 0.6, 0, 1.4); arm.rotation.y = sd * 0.5; g.add(arm);
    mesh(new THREE.CapsuleGeometry(0.18, 1.2, 6, 12), red, arm, 0, 0, 0.8).rotation.x = Math.PI / 2;
    const cl = mesh(new THREE.SphereGeometry(0.55, 20, 14), red, arm, 0, 0, 1.9); cl.scale.set(0.7, 0.45, 1.3);
    const p1 = mesh(new THREE.ConeGeometry(0.2, 1.0, 10), red, arm, 0.15 * sd, 0, 2.8); p1.rotation.x = Math.PI / 2;
    const p2 = mesh(new THREE.ConeGeometry(0.14, 0.8, 10), dark, arm, -0.15 * sd, 0, 2.7); p2.rotation.x = Math.PI / 2; }
  g.segs = []; let par = g;
  for (let i = 0; i < 6; i++) { const pv = new THREE.Group(); pv.position.set(0, 0, i === 0 ? -0.55 : -0.5); par.add(pv);
    const sgm = mesh(new THREE.SphereGeometry(0.66 - i * 0.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), red, pv, 0, -0.05, -0.18); sgm.scale.set(1, 0.7, 0.62);
    mesh(new THREE.TorusGeometry(0.6 - i * 0.07, 0.04, 6, 24, Math.PI), dark, pv, 0, -0.05, -0.02).rotation.y = 0;
    g.segs.push(pv); par = pv; }
  const fan = mesh(new THREE.SphereGeometry(0.5, 16, 8), red, par, 0, -0.1, -0.7); fan.scale.set(1.2, 0.15, 0.9);
  g.curl = (k) => g.segs.forEach((s) => { s.rotation.x = -0.32 * k; });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function egg() {   // shell (whole) and the fried egg (white + yolk) on a pivot
  const g = new THREE.Group();
  g.shell = mesh(new THREE.SphereGeometry(0.3, 18, 14), new THREE.MeshStandardMaterial({ color: '#f1e6d2', roughness: 0.6 }), g); g.shell.scale.y = 1.3;
  g.fried = new THREE.Group(); g.add(g.fried);
  const wg = new THREE.CircleGeometry(0.75, 40); const P = wg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), a = Math.atan2(y, x), r = Math.hypot(x, y); const k = 1 + 0.15 * Math.sin(a * 5) + 0.08 * Math.sin(a * 9 + 1); P.setXY(i, Math.cos(a) * r * k, Math.sin(a) * r * k); } wg.rotateX(-Math.PI / 2);
  g.white = mesh(wg, new THREE.MeshStandardMaterial({ color: '#fbfbf6', roughness: 0.35 }), g.fried, 0, 0.02, 0);
  g.yolk = mesh(new THREE.SphereGeometry(0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffb31a', roughness: 0.2, emissive: '#ff8a00', emissiveIntensity: 0.12 }), g.fried, 0.05, 0.02, 0.05);
  g.yolk.scale.y = 0.65;
  return g;
}
// a sheet of paper (PlaneGeometry along +x from its held edge): flat and drooping (fold 0) or pleated and stiff (fold 1)
export function paper() {
  const geo = new THREE.PlaneGeometry(3, 2, 40, 6); geo.translate(1.5, 0, 0);
  const base = geo.attributes.position.array.slice(), m = new THREE.MeshStandardMaterial({ color: '#f7f6f0', roughness: 0.8, side: THREE.DoubleSide });
  const o = new THREE.Mesh(geo, m); o.castShadow = true;
  o.set = (fold, droop) => {
    const P = geo.attributes.position, n = 10;
    // pleats shorten it (accordion) and stiffen it (droop drops to 0)
    for (let i = 0; i < P.count; i++) { const x0 = base[i * 3], y0 = base[i * 3 + 1];
      const xp = x0 * lerp(1, 0.78, fold), z = fold * 0.22 * Math.abs(((x0 / 3) * n) % 1 - 0.5) * 2 - fold * 0.11;
      const d = droop * (1 - fold) * (xp / 3) ** 2 * 2.2;
      P.setXYZ(i, xp * Math.cos(d * 0.5), y0 - d, z); }
    P.needsUpdate = true; geo.computeVertexNormals();
  };
  o.set(0, 1); return o;
}
// the X-ray panel: a dark-blue screen with glowing ribs and a spine; ribs crack (k 0..1)
export function xray() {
  const g = new THREE.Group();
  mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ color: '#0d2a6a', toneMapped: false }), g, 0, 0, 0);
  const frame = new THREE.MeshBasicMaterial({ color: '#4fb6ff', toneMapped: false });
  for (const [w, h, x, y] of [[3.7, 0.06, 0, 1.82], [3.7, 0.06, 0, -1.82], [0.06, 3.7, 1.82, 0], [0.06, 3.7, -1.82, 0]]) mesh(new THREE.PlaneGeometry(w, h), frame, g, x, y, 0.01);
  const bone = new THREE.MeshBasicMaterial({ color: '#e8f6ff', toneMapped: false });
  g.ribs = [];
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
    const y = 1.05 - i * 0.36, r = new THREE.Group(); r.position.set(sd * 0.12, y, 0.02); g.add(r);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.62 + i * 0.02, 0.055, 6, 24, Math.PI * 0.75), bone); arc.rotation.z = sd > 0 ? -Math.PI * 0.12 : Math.PI * 1.12 - Math.PI * 0.75 + Math.PI * 0.12; arc.scale.set(1.15, 0.42, 1); arc.position.set(sd * 0.55, -0.12, 0); r.add(arc);
    g.ribs.push({ r, sd, i });
  }
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.2, 0.22, 0.02), bone, g, 0, 1.3 - i * 0.3, 0.02);
  // the cracks: jagged red lines over two ribs (o.crack(k))
  const red = new THREE.MeshBasicMaterial({ color: '#ff3a2a', toneMapped: false });
  g.cracks = [[0.75, 0.36], [-0.7, 0.0], [0.65, -0.35]].map(([x, y]) => { const c = new THREE.Group(); c.position.set(x, y, 0.04); g.add(c);
    for (let k = 0; k < 3; k++) { const s = mesh(new THREE.PlaneGeometry(0.05, 0.26), red, c, (k - 1) * 0.05, (k % 2) * 0.06, 0); s.rotation.z = (k % 2 ? 0.6 : -0.5); } c.visible = false; return c; });
  g.crack = (k, t) => { g.cracks.forEach((c, i) => { c.visible = k > i * 0.25; });
    g.ribs.forEach((rb, i) => { const hit = (rb.i === 1 && rb.sd > 0) || (rb.i === 2 && rb.sd < 0) || (rb.i === 3 && rb.sd > 0); rb.r.rotation.z = hit ? -rb.sd * 0.25 * clamp(k * 2 - 0.3) : 0; rb.r.position.x = rb.sd * 0.12 + (hit ? rb.sd * 0.12 * clamp(k * 2 - 0.3) : 0) + (hit && k > 0.3 ? Math.sin(t * 60) * 0.01 : 0); }); };
  return g;
}
// a ring of steel rings (InstancedMesh): positions set per frame by the episode
export function rings(n) {
  const im = new THREE.InstancedMesh(new THREE.TorusGeometry(0.11, 0.032, 6, 14), new THREE.MeshStandardMaterial({ color: '#dfe4ec', metalness: 1, roughness: 0.25 }), n);
  im.castShadow = false; im.frustumCulled = false; return im;
}
