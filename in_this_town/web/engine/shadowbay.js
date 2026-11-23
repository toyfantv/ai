// Episode 122 (LORE-002, "Our Shadows Leave Before We Do"): a seaside town at golden hour, an old stone bridge over
// the inlet and the headland road home on its far side.
// The houses, lamp posts, benches, boats, lobster pots, the lighthouse and the cottages are Polyfork low-poly models
// (web/assets/polyfork/, credits in its LICENCE.md: CC BY 4.0 for re-hosted meshes). Built here in code: the promenade,
// the sea wall, the shop fronts' dressing (the clock board, the bakery's awning and loaves), the bridge (every stone an
// instance, so it can crack and fall), the headland and its road, the water, the spray, and the sky dome that carries a
// Ponlai panorama (video-farm tools/ponlai_pano.py) round the camera.
//   await loadPF(PF_IDS); const B = bay(scene);   B.bridge.set(t, fall), B.crack.set(a, b), B.spray.set(t, fall), B.update(t)
//   ponDome(ctx, tex, meta) -> the sky / far sea; water(scene, dome) -> the near sea, reflecting the dome
//   ghost(c) turns a character into an invisible shadow caster: the independent shadow is a real cast shadow.
// World frame: the bridge runs along +x from the town (x = 0) to the headland (x = BR.x1); the sun stands low in -x, so
// every shadow lies along +x, down the deck. The town's street is turned PHI about the bridge mouth, so its house
// fronts catch the sun. Units: 3.4 a metre (S), a 6 unit avatar.
import * as THREE from 'three';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp, smooth, lerp } from './core.js';
import { loadPF, pf, pfMany, S } from './shadowtown.js';
import { gulls, recolour } from './bluetown.js';
export { loadPF };

export const PF_IDS = ['townhouse-row-unit-b9544b', 'seafront-lamp-post-28bada', 'back-to-back-promenade-8c153b', 'lifebuoy-on-a-post-57421b',
  'bunting-run-2ac207', 'lobster-pot-stack-d870f0', 'net-pile-0bd489', 'mooring-bollard-2d4bc9', 'small-fishing-boat-4ac0e3', 'rowing-dinghy-022673',
  'rock-armour-revetment-aea1ca', 'tamarisk-bush-ba4337', 'old-lighthouse-48ca6c', 'marram-grass-tuft-8c7a99', 'porch-front-cottage-620c29',
  'seafront-litter-bin-2e001f', 'beach-flag-pole-2bf334', 'boat-shed-74c94f', 'harbour-master-s-hut-226f34', 'caique-fishing-boat-262c24',
  'fish-crate-3c3f7b', 'barrel-aadc94', 'garden-rock-7f5d60', 'flower-planter-550bfb'];
export const M = (m) => m * S;
export let EL = 12.35 * Math.PI / 180;                            // the sun's elevation: the Ponlai panorama's (setSun)
export const SD = v3(-Math.cos(EL), Math.sin(EL), 0);             // toward the sun
export let SHL = 1 / Math.tan(EL);                                // shadow length per unit of height
export function setSun(deg) { EL = deg * Math.PI / 180; SD.set(-Math.cos(EL), Math.sin(EL), 0); SHL = 1 / Math.tan(EL); }
export const SEA_Y = -11;
export const PHI = -22 * Math.PI / 180;
const CP = Math.cos(PHI), SP = Math.sin(PHI);
// town-local (street along +x toward the bridge, house fronts at z = -14 facing +z, the sea wall at z = +15) -> world
export const TW = (x, z, y = 0) => v3(x * CP + z * SP, y, -x * SP + z * CP);
export const STREET_YAW = Math.atan2(CP, -SP);                    // a character walking down the street toward the bridge
export const FACE_SEA = Math.atan2(SP, CP);                       // facing out of a house front, toward the sea
export const BR = { x0: 8, x1: 120, w: 13, parH: 1.45, fallA: 9, fallB: 81 };   // the bridge; the stones between fallA and fallB can fall
export const HOUSE_W = 13.6, HOUSE_Z = -14;
export const houseX = (k) => -16 - HOUSE_W * k;                   // the k-th house from the bridge (its centre, town-local x)
export const SLOT = { bakery: 1, clocks: 5, fisher: 9 };

const col = (c) => new THREE.Color(c);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), w); };
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1 - 3) * 0.3 + vnoise(x * 4.3 - 11, y * 4.3 + 5) * 0.15;
const HSL = { h: 0, s: 0, l: 0 };

// ---------------- the far headland: a landing at the bridge's end, a road climbing east ----------------
export const roadY = (x) => 34 * smooth(150, 430, x);
export function headH(x, z) {
  const road = roadY(x), az = Math.abs(z), edge = 46 + (x - 112) * 0.3 + (fbm(x * 0.02, 3.1) - 0.5) * 30;
  const bump = az > 9 ? (fbm(x * 0.045, z * 0.045) - 0.42) * 7 * smooth(9, 30, az) + smooth(14, 60, az) * 5 * smooth(150, 300, x) : 0;
  const k = smooth(edge, edge + 16, az), west = smooth(120, 110, x);          // the cliff to either side, and at the bridge end
  const h = lerp(road + bump, SEA_Y - 8, Math.max(k, 0));
  return az < 7.5 ? h - 2.2 * smooth(124, 119, x) : lerp(h, SEA_Y - 8, west * smooth(7.5, 12, az));
}
function headland(parent) {
  const X0 = 110, X1 = 560, Z0 = -230, Z1 = 230, nx = 96, nz = 100, pos = [], colr = [], c = new THREE.Color();
  const P = (i, j) => { const x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz); return [x, headH(x, z), z]; };
  const grass = [col('#93a85a'), col('#a6ae5c'), col('#84a04f')], rock = [col('#8d8272'), col('#7a6f62'), col('#a39683')], sand = col('#cdbb92');
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
    for (const tri of [[a, d, b], [b, d, e]]) {
      const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
      const steep = Math.max(Math.abs(tri[0][1] - tri[1][1]), Math.abs(tri[1][1] - tri[2][1]), Math.abs(tri[0][1] - tri[2][1]));
      if (cy < SEA_Y - 7.5) continue;
      if (steep > 2.4) c.copy(rock[Math.floor(hash(Math.floor(cy / 2.4), 5.5) * 3)]); else if (cy < SEA_Y + 3) c.copy(sand); else c.copy(grass[Math.floor(hash(Math.floor(cx / 9), Math.floor(cz / 9)) * 3)]);
      c.offsetHSL(0, 0, (hash(cx * 1.7, cz * 1.3) - 0.5) * 0.05);
      for (const p of tri) { pos.push(p[0], p[1], p[2]); colr.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); m.receiveShadow = true; m.castShadow = true; parent.add(m);
  // the road: a pale gravel ribbon up the middle (long shadows read on it), a stone kerb either side
  { const rp = [], ru = [], idx = [], W = 6.2, n = 150; for (let i = 0; i <= n; i++) { const x = lerp(119.6, 520, i / n), y = roadY(x) + 0.12; rp.push(x, y, -W, x, y, W); ru.push(x / 14, 0, x / 14, 1); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const rm = surf('sand', '#dccfb0', { roughness: 0.95 }); const road = new THREE.Mesh(rg, rm); road.receiveShadow = true; parent.add(road);
    const kb = new Batch(), stone = surf('stucco', '#b5a892', { roughness: 0.9 }), R = rng(8);
    for (let x = 124; x < 520; x += 5.2) for (const sz of [-1, 1]) { if (R() < 0.12) continue; const y = roadY(x + 2.6); kb.box(stone, 4.4 + R() * 0.6, 0.9 + R() * 0.3, 1.1, x + 2.6, y + 0.4, sz * 7.0, { r: 0.12, rz: Math.atan2(roadY(x + 5.2) - roadY(x), 5.2), ry: (R() - 0.5) * 0.08 }); }
    kb.done(parent); }
  return m;
}

// ---------------- the bridge: every stone an instance ----------------
// spans: three segmental arches between the abutments and two piers; deck top at y = 0, the sea at SEA_Y
const ARCH = [[10, 42], [48, 78], [84, 116]], CROWN = -2.7, RISE = 6.4, RING = 1.15;
const archR = (a, b) => { const h = (b - a) / 2; return (h * h + RISE * RISE) / (2 * RISE); };
const intrados = (x) => { for (const [a, b] of ARCH) if (x > a && x < b) { const R = archR(a, b), c = (a + b) / 2, dx = x - c; return CROWN - R + Math.sqrt(Math.max(0, R * R - dx * dx)); } return -1e9; };
export function bridge(parent) {
  const blocks = [], R = rng(122), W = BR.w, hw = W / 2;
  const add = (x, y, z, sx, sy, sz, kind, rz = 0) => blocks.push({ p: v3(x, y, z), s: v3(sx, sy, sz), rz, kind });
  // the deck: pavers on a core
  for (let x = BR.x0; x < BR.x1 - 0.1; x += 2.8) { const off = (Math.round(x / 2.8) % 2) * 1.5; for (let j = 0; j < 4; j++) { const z0 = -hw + 1.1 + j * (W - 2.2) / 4; add(x + 1.4, -0.25, z0 + (W - 2.2) / 8 + (j === 0 || j === 3 ? 0 : (off - 0.75) * 0.0), 2.74, 0.5, (W - 2.2) / 4 - 0.06, 'paver'); }
    add(x + 1.4, -1.0, 0, 2.8, 1.0, W - 2.4, 'core'); }
  // parapets and their coping
  for (const sz of [-1, 1]) for (let x = BR.x0; x < BR.x1 - 0.1; x += 2.6) { add(x + 1.3, 0.5, sz * (hw - 0.55), 2.54, 1.0, 1.1, 'par'); add(x + 1.3 + (sz > 0 ? 0.6 : 0), 1.2, sz * (hw - 0.55), 2.56, 0.42, 1.4, 'cope'); }
  // the arch rings (one stone across the vault) and the spandrel walls over them
  for (const [a, b] of ARCH) { const Rr = archR(a, b), c = (a + b) / 2, half = Math.asin((b - a) / 2 / Rr), n = Math.round(2 * half * Rr / 2.0);
    for (let i = 0; i < n; i++) { const an = -half + (i + 0.5) / n * 2 * half, rr = Rr + RING / 2; add(c + Math.sin(an) * rr, CROWN - Rr + Math.cos(an) * rr, 0, 2 * half * Rr / n * 1.03, RING, W + 0.36, 'ring', -an); } }
  for (const sz of [-1, 1]) for (let y = -1.5 - 0.65; y > SEA_Y - 3; y -= 1.3) { const off = Math.round(-y / 1.3) % 2 ? 1.3 : 0;
    for (let x = BR.x0 - off; x < BR.x1; x += 2.6) { const cx = x + 1.3; if (cx < BR.x0 || cx > BR.x1) continue; if (y - 0.4 < intrados(cx) + RING) continue; add(cx, y, sz * (hw - 0.6), 2.56, 1.26, 1.2, 'wall'); } }
  // the piers' cores and cutwaters (the abutments are part of the land)
  for (const [a, b] of [[42, 48], [78, 84]]) for (let y = CROWN - RISE - 0.8; y > SEA_Y - 4; y -= 1.6) { add((a + b) / 2, y, 0, b - a + 0.5, 1.56, W - 2.2, 'pier'); for (const sz of [-1, 1]) add((a + b) / 2, y, sz * (hw + 0.9), b - a - 1.6, 1.56, 2.6, 'pier'); }
  const n = blocks.length, geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = surf('stucco', '#ffffff', { roughness: 0.9 }).clone();
  const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  const tone = { paver: ['#cfc3ab', 0.06], core: ['#8f8475', 0.03], par: ['#b9ad97', 0.07], cope: ['#d2c7b0', 0.04], ring: ['#a99d88', 0.06], wall: ['#b3a78f', 0.09], pier: ['#a89c87', 0.06] };
  const c = new THREE.Color();
  blocks.forEach((bk, i) => { const [hex, v] = tone[bk.kind]; c.set(hex).offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * v * 2); im.setColorAt(i, c);
    bk.q = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), bk.rz); bk.j = R(); bk.ax = v3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); bk.w = 1.2 + R() * 2.6; bk.v = v3((R() - 0.5) * 3, -R() * 1.5, (R() - 0.5) * 5);
    bk.falls = bk.p.x > BR.fallA && bk.p.x < BR.fallB && !(bk.kind === 'pier' && bk.p.y < -12.5); });
  im.instanceColor.needsUpdate = true; parent.add(im);
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = v3(), Z = v3(0, 0, 0), G = 34;
  // fall: null (whole), or { at: (x) => the time the stones at x let go, loose: [[x, z, t]...] single stones that go early }
  im.blocks = blocks;
  im.releaseOf = (bk, fall) => { let tr = fall.at(bk.p.x) + bk.j * 0.16 + (0.5 - bk.p.y) * 0.012; if (bk.kind === 'paver') tr -= 0.05; return tr; };
  im.set = (t, fall) => {
    for (let i = 0; i < n; i++) { const bk = blocks[i]; let tr = 1e9;
      if (fall && bk.falls) tr = im.releaseOf(bk, fall);
      if (fall && fall.loose) for (const [lx, lz, lt] of fall.loose) if (bk.kind !== 'paver' && bk.kind !== 'core' && Math.abs(bk.p.x - lx) < 1.4 && Math.abs(bk.p.z - lz) < 1.2 && bk.p.y > 0) tr = Math.min(tr, lt + (bk.kind === 'cope' ? 0 : 0.12));
      const tau = t - tr;
      if (tau <= -0.6) { Mx.compose(bk.p, bk.q, bk.s); }
      else if (tau <= 0) { const k = smooth(-0.6, 0, tau); p.copy(bk.p); p.y -= 0.22 * k * (0.5 + bk.j); p.x += Math.sin(t * 47 + i) * 0.02 * k; Mx.compose(p, bk.q, bk.s); }
      else { p.copy(bk.p).addScaledVector(bk.v, tau); p.y -= 0.22 * (0.5 + bk.j) + 0.5 * G * tau * tau;
        if (p.y < SEA_Y - 2.5) Mx.compose(p, bk.q, Z); else { q.setFromAxisAngle(bk.ax, bk.w * tau).multiply(bk.q); Mx.compose(p, q, bk.s); } }
      im.setMatrixAt(i, Mx); }
    im.instanceMatrix.needsUpdate = true;
  };
  im.set(0, null); return im;
}
// the crack: a jagged dark line along the deck from x = a to x = b (branches on the way)
export function crackLine(parent) {
  const R = rng(55), pts = []; let z = 0.4;
  for (let x = 12; x < 78; x += 0.9) { z = clamp(z + (R() - 0.5) * 1.5, -3.6, 3.6); pts.push([x, z, 0.16 + R() * 0.2]); }
  const pos = [], xs = [];
  const seg = (x0, z0, x1, z1, w) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w; pos.push(x0 + nx, 0.035, z0 + nz, x0 - nx, 0.035, z0 - nz, x1 + nx, 0.035, z1 + nz, x1 + nx, 0.035, z1 + nz, x0 - nx, 0.035, z0 - nz, x1 - nx, 0.035, z1 - nz); xs.push(x0); };
  for (let i = 0; i < pts.length - 1; i++) { seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2]);
    if (R() < 0.3) { const s = R() < 0.5 ? -1 : 1, l = 1 + R() * 2.4; seg(pts[i][0], pts[i][1], pts[i][0] + 0.6 + R(), pts[i][1] + s * l, 0.09); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#17120d', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); m.frustumCulled = false; m.userData.noAO = true; parent.add(m);
  m.set = (a, b) => { let i0 = 0, i1 = 0; for (let i = 0; i < xs.length; i++) { if (xs[i] < a) i0 = i + 1; if (xs[i] < b) i1 = i + 1; } g.setDrawRange(i0 * 6, Math.max(0, i1 - i0) * 6); m.visible = i1 > i0; };
  m.set(0, 0); return m;
}
// spray where the stones meet the sea: droplets (instanced) and soft sprites; fall.at(x) as for the bridge
export function spray(parent) {
  const N = 620, R = rng(77), g = new THREE.Group(); parent.add(g);
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#ffd9a0', emissiveIntensity: 0.25 }), N); im.frustumCulled = false; im.castShadow = false; im.userData.noAO = true; g.add(im);
  const d = []; for (let i = 0; i < N; i++) d.push({ x: lerp(BR.fallA + 1, BR.fallB - 1, R()), z: (R() - 0.5) * 16, dl: R() * 0.5, v: v3((R() - 0.5) * 9, 16 + R() * 26, (R() - 0.5) * 12), s: 0.16 + R() * 0.34, life: 1.3 + R() * 1.2 });
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; { const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,246,228,0.4)'); gr.addColorStop(1, 'rgba(255,240,215,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const tex = new THREE.CanvasTexture(cv), puffs = [];
  for (let i = 0; i < 30; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: '#fff2dc' })); sp.renderOrder = 4; g.add(sp);
    puffs.push({ sp, x: lerp(BR.fallA + 3, BR.fallB - 3, (i + R() * 0.8) / 30), z: (R() - 0.5) * 10, dl: R() * 0.3, h: 12 + R() * 16, s: 9 + R() * 9 }); }
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = v3(), sc = v3(), HIT = 0.72;
  g.set = (t, fall) => {
    for (let i = 0; i < N; i++) { const o = d[i], u = fall ? t - fall.at(o.x) - HIT - o.dl : -1;
      if (u <= 0 || u > o.life) { Mx.makeScale(0, 0, 0); } else { p.set(o.x + o.v.x * u, SEA_Y + o.v.y * u - 17 * u * u, o.z + o.v.z * u); if (p.y < SEA_Y) Mx.makeScale(0, 0, 0); else Mx.compose(p, q, sc.setScalar(o.s * (1 - u / o.life * 0.6))); }
      im.setMatrixAt(i, Mx); }
    im.instanceMatrix.needsUpdate = true;
    for (const o of puffs) { const u = fall ? t - fall.at(o.x) - HIT - o.dl : -1; if (u <= 0 || u > 3.4) { o.sp.material.opacity = 0; o.sp.visible = false; continue; }
      o.sp.visible = true; const k = 1 - Math.exp(-u * 2.6); o.sp.position.set(o.x, SEA_Y + 1 + o.h * k - u * 1.2, o.z); o.sp.scale.setScalar(o.s * (0.5 + k * 1.2)); o.sp.material.opacity = 0.6 * smooth(0, 0.18, u) * (1 - smooth(1.0, 3.4, u)); }
  };
  g.set(0, null); return g;
}

// ---------------- the sky and far sea: a Ponlai panorama (an equirectangular strip) on a sphere round the camera ----------------
// tex: the strip (heading u: 0 = +x, turning toward -z; elevation v: -elMax .. +elMax); without one, a painted golden sky
export function ponDome(ctx, tex, meta = {}) {
  const u = { map: { value: tex || null }, has: { value: tex ? 1 : 0 }, elMax: { value: (meta.el_max ?? 25) * Math.PI / 180 }, elMin: { value: (meta.el_min ?? -(meta.el_max ?? 25)) * Math.PI / 180 }, gain: { value: 1 }, boost: { value: 1.6 }, warm: { value: new THREE.Vector3(1, 1, 1) },
    zen: { value: col('#5d86c4') }, hor: { value: col('#ffd3a0') }, sea: { value: col('#3a6a78') }, sun: { value: SD.clone() }, yaw: { value: 0 } };
  if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; }
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D map; uniform float has, elMax, elMin, gain, boost, yaw; uniform vec3 zen, hor, sea, sun, warm;
      void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(-d.z, d.x) + yaw; vec3 c;
        if (has > 0.5) { float v = clamp((el - elMin) / (elMax - elMin), 0.002, 0.998); c = texture2D(map, vec2(az / 6.2831853, v)).rgb;
          vec3 top = texture2D(map, vec2(az / 6.2831853, 0.995)).rgb; c = mix(c, mix(top, zen, smoothstep(elMax, 1.3, el)), smoothstep(elMax * 0.9, elMax, el));
          float mx = max(c.r, max(c.g, c.b)); c *= 1.0 + boost * smoothstep(0.82, 1.0, mx); }
        else { float sd = max(dot(d, normalize(sun)), 0.0); c = mix(hor, zen, pow(clamp(d.y, 0.0, 1.0), 0.45)) + vec3(1.0, 0.75, 0.45) * (pow(sd, 6.0) * 0.5 + pow(sd, 600.0) * 12.0); if (d.y < 0.0) c = mix(sea * 1.4, sea, clamp(-d.y * 6.0, 0.0, 1.0)); }
        gl_FragColor = vec4(c * gain * warm, 1.0); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 32), m); mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.noAO = true; ctx.scene.add(mesh);
  mesh.u = u; mesh.follow = (cam) => { mesh.position.copy(cam.position); };
  return mesh;
}
// the near sea: a lit plane that reflects the dome (so its colour is the Ponlai sky's), with a moving swell, the sun's
// glitter and the set's own cast shadows; it fades out with distance into the panorama's sea
export function water(scene, dome, o = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: o.color || '#2d6470', roughness: 0.32, metalness: 0, transparent: true });
  const uT = { value: 0 }, uFade = { value: new THREE.Vector2(o.near ?? 500, o.far ?? 1500) }, uRefl = { value: o.refl ?? 0.9 };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT, uFade, uRefl, uPano: dome.u.map, uHas: dome.u.has, uElMax: dome.u.elMax, uElMin: dome.u.elMin, uZen: dome.u.zen, uHor: dome.u.hor });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float uT, uRefl, uHas, uElMax, uElMin; uniform vec2 uFade; uniform sampler2D uPano; uniform vec3 uZen, uHor;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float hgt(vec2 p){ float t = uT; return vn(p * 0.05 + vec2(t * 0.22, t * 0.09)) + vn(p * 0.13 - vec2(t * 0.3, -t * 0.2)) * 0.5 + vn(p * 0.34 + vec2(-t * 0.5, t * 0.4)) * 0.25 + vn(p * 0.9 + vec2(t * 0.8, t * 0.7)) * 0.1; }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      float wd = length(cameraPosition - vWP), we = 0.5 + wd * 0.004; vec2 wp = vWP.xz;
      float w0 = hgt(wp), wx = hgt(wp + vec2(we, 0.0)), wz = hgt(wp + vec2(0.0, we)), amp = 1.5 * mix(1.0, 0.25, smoothstep(200.0, 1400.0, wd));
      vec3 nW = normalize(vec3((w0 - wx) / we * amp, 1.0, (w0 - wz) / we * amp));
      normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 Vw = normalize(cameraPosition - vWP); vec3 Rw = reflect(-Vw, nW); Rw.y = abs(Rw.y);
        float rel = asin(clamp(Rw.y, 0.0, 1.0)), raz = atan(-Rw.z, Rw.x); vec3 sky;
        if (uHas > 0.5) sky = texture2D(uPano, vec2(raz / 6.2831853, clamp((max(rel, 0.012) - uElMin) / (uElMax - uElMin), 0.0, 0.995))).rgb; else sky = mix(uHor, uZen, pow(Rw.y, 0.45));
        float fr = 0.04 + 0.96 * pow(1.0 - max(dot(nW, Vw), 0.0), 4.0);
        totalEmissiveRadiance += sky * fr * uRefl; diffuseColor.rgb *= 1.0 - fr * 0.8;
        diffuseColor.a *= 1.0 - smoothstep(uFade.x, uFade.y, wd); }`);
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), mat); mesh.position.y = SEA_Y; mesh.receiveShadow = true; mesh.renderOrder = -6; mesh.frustumCulled = false; mesh.userData.noAO = true; scene.add(mesh);
  mesh.uT = uT; mesh.uFade = uFade; mesh.follow = (cam) => { mesh.position.x = cam.position.x; mesh.position.z = cam.position.z; };
  return mesh;
}

// ---------------- the shadow rig ----------------
// A character that is drawn nowhere but still casts: its shadow is the "shadow that left". (A colorWrite-off material
// still renders into the shadow map; noAO keeps it out of the occlusion pass.)
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function ghost(c) {
  c.root.traverse((o) => { if (!o.isMesh) return; if (o.userData.noAO && !o.userData.worn) { o.visible = false; return; } o.material = GHOST; o.castShadow = true; o.receiveShadow = false; o.userData.noAO = true; o.renderOrder = -30; });
  c.isGhost = true; return c;
}
export const castOn = (c, on) => { if (c._cast === on) return; c._cast = on; c.root.traverse((o) => { if (o.isMesh && !(o.userData.noAO && !o.userData.worn)) o.castShadow = on; }); };

// ---------------- props ----------------
// a wall of small clocks, each with a paper name tag: .set(t, stopped: {index: stopTime}) (a stopped clock gets a black ribbon)
export function clockBoard(names) {
  const g = new THREE.Group(), b = new Batch(), wood = surf('plank', '#6b4a33', { roughness: 0.8 }), cols = 4, rows = 5, dx = 2.15, dy = 2.25;
  b.box(wood, cols * dx + 0.9, rows * dy + 1.0, 0.5, 0, rows * dy / 2 + 2.2, -0.3, { r: 0.08 });
  b.box(paint('#3d2a1c', { roughness: 0.7 }), cols * dx + 1.5, 0.5, 1.0, 0, rows * dy + 2.95, -0.1, { r: 0.08 });
  for (const sx of [-1, 1]) b.box(paint('#3d2a1c', { roughness: 0.7 }), 0.45, rows * dy + 3.0, 0.6, sx * (cols * dx / 2 + 0.55), (rows * dy + 3.0) / 2, -0.25, { r: 0.06 });
  b.done(g);
  const face = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f7f1e2'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#2a2018'; x.lineWidth = 5; x.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = i % 3 ? 2 : 5; x.beginPath(); x.moveTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); x.lineTo(64 + Math.sin(a) * 57, 64 - Math.cos(a) * 57); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tag = (txt) => { const c = document.createElement('canvas'); c.width = 128; c.height = 56; const x = c.getContext('2d'); x.fillStyle = '#fbf3d9'; x.fillRect(0, 0, 128, 56); x.fillStyle = '#2b2118'; x.font = '900 30px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 30); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const fm = new THREE.MeshStandardMaterial({ map: face(), roughness: 0.5 }), hand = paint('#1c1612', { roughness: 0.5 }), rimC = ['#b8862e', '#7d5a3c', '#2f5d7c', '#8c2f2a', '#3d6b4a'];
  const clocks = [], R = rng(12);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i, c = new THREE.Group(); c.position.set((i - (cols - 1) / 2) * dx, 2.2 + (rows - 1 - j) * dy + 1.3, 0);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.22, 20).rotateX(Math.PI / 2), paint(rimC[k % 5], { roughness: 0.45, metalness: 0.3 })); c.add(rim);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), fm); f.position.z = 0.12; c.add(f);
    const mk = (l, w) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.03).translate(0, l / 2 - 0.05, 0), hand); h.position.z = 0.14; c.add(h); return h; };
    const hh = mk(0.36, 0.09), mh = mk(0.56, 0.06), sh = mk(0.62, 0.03); sh.material = paint('#b3261e'); sh.position.z = 0.16;
    const tg = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.46), new THREE.MeshStandardMaterial({ map: tag(names[k % names.length]), roughness: 0.8 })); tg.position.set(0, -1.12, 0.06); tg.rotation.z = (R() - 0.5) * 0.14; c.add(tg);
    const rb = new THREE.Group(); { const rbm = paint('#0c0b0d', { roughness: 0.7 }); const a = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.04), rbm); a.rotation.z = 0.5; a.position.set(0.3, 0.1, 0.2); const a2 = a.clone(); a2.rotation.z = -0.5; a2.position.x = -0.3; const kn = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.08), rbm); kn.position.set(0, 0.74, 0.2); rb.add(a, a2, kn); } rb.visible = false; c.add(rb);
    c.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    g.add(c); clocks.push({ c, hh, mh, sh, rb, off: R() * 43200 }); }
  g.clocks = clocks;
  g.set = (t, stopped = {}) => clocks.forEach((k, i) => { const st = stopped[i], tt = (st !== undefined ? Math.min(t, st) : t) + k.off, s = Math.floor(tt); k.sh.rotation.z = -s / 60 * Math.PI * 2; k.mh.rotation.z = -tt / 3600 * Math.PI * 2; k.hh.rotation.z = -tt / 43200 * Math.PI * 2; k.rb.visible = st !== undefined && t > st + (st < 0 ? 0 : 0.45); });
  g.at = (i) => clocks[i].c.getWorldPosition(v3());
  g.set(0); return g;
}
// rubber boots (a pair), a loaf, an ice lolly, a knit cap with a bobble, a string bag
export function boots(color = '#3f5a36') {
  const g = new THREE.Group(), b = new Batch(), m = paint(color, { roughness: 0.45 }), sole = paint('#22201d', { roughness: 0.8 });
  for (const sx of [-1, 1]) { b.cyl(m, 0.42, 0.36, 1.5, sx * 0.55, 0.95, 0, { seg: 12 }); b.box(m, 0.72, 0.5, 1.25, sx * 0.55, 0.3, 0.3, { r: 0.2 }); b.box(sole, 0.76, 0.12, 1.3, sx * 0.55, 0.06, 0.3, { r: 0.04 }); b.add(sole, new THREE.TorusGeometry(0.41, 0.05, 6, 14).rotateX(Math.PI / 2), sx * 0.55, 1.7, 0); }
  b.done(g); return g;
}
export function loaf() { const g = new THREE.Group(), b = new Batch(), m = paint('#c98a45', { roughness: 0.75 }); b.add(m, new THREE.CapsuleGeometry(0.34, 1.0, 5, 10).rotateZ(Math.PI / 2), 0, 0, 0); for (let i = -1; i <= 1; i++) b.box(paint('#e8c487', { roughness: 0.8 }), 0.07, 0.06, 0.5, i * 0.34, 0.33, 0, { r: 0.02, ry: 0.5 }); b.done(g); return g; }
export function lolly() { const g = new THREE.Group(), b = new Batch(); b.box(paint('#ff5a78', { roughness: 0.35 }), 0.34, 0.62, 0.16, 0, 0.52, 0, { r: 0.07 }); b.box(paint('#ffe27a', { roughness: 0.35 }), 0.345, 0.2, 0.165, 0, 0.32, 0, { r: 0.05 }); b.cyl(paint('#e9d2a6', { roughness: 0.7 }), 0.035, 0.035, 0.42, 0, 0.02, 0, { seg: 6 }); b.done(g); return g; }
export function knitCap(color = '#28507a') { const g = new THREE.Group(), b = new Batch(), m = paint(color, { roughness: 0.95 }); b.add(m, new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1), 0, 0, 0); b.cyl(paint('#e9e2d0', { roughness: 0.95 }), 1.04, 1.04, 0.34, 0, 0.1, 0, { seg: 16 }); b.add(paint('#e9e2d0', { roughness: 1 }), new THREE.SphereGeometry(0.3, 8, 6), 0, 1.05, 0); b.done(g); return g; }
export function stringBag() { const g = new THREE.Group(), b = new Batch(), m = paint('#d8c79a', { roughness: 0.9 }); b.add(m, new THREE.SphereGeometry(0.6, 10, 8).scale(1, 1.15, 0.7), 0, -1.1, 0); b.add(paint('#c98a45', { roughness: 0.75 }), new THREE.CapsuleGeometry(0.2, 0.9, 4, 8), 0.12, -0.55, 0, 0, 0, 0.3); b.cyl(m, 0.03, 0.03, 0.7, -0.2, -0.3, 0, { seg: 5, rz: 0.35 }); b.cyl(m, 0.03, 0.03, 0.7, 0.2, -0.3, 0, { seg: 5, rz: -0.35 }); b.done(g); return g; }
function striped(w, d, c1, c2, n = 8) { const g = new THREE.Group(), b = new Batch(); for (let i = 0; i < n; i++) { const m = paint(i % 2 ? c1 : c2, { roughness: 0.85, side: THREE.DoubleSide }); b.box(m, w / n, 0.08, d, -w / 2 + (i + 0.5) * w / n, 0, 0, { r: 0.02 }); b.box(m, w / n, 0.6, 0.06, -w / 2 + (i + 0.5) * w / n, -0.3 - d * 0.19, d / 2 - 0.05, { r: 0.02 }); } b.done(g); return g; }
function shopSign(text, w, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 128); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(8, 8, 496, 112); x.fillStyle = fg; x.font = '900 76px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.Group(), b = new Batch(); b.box(paint('#3a2b20', { roughness: 0.7 }), w + 0.3, w / 4 + 0.3, 0.2, 0, 0, -0.06, { r: 0.05 }); b.done(g);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); p.position.z = 0.06; g.add(p); return g; }

// ---------------- the bay ----------------
export function bay(scene) {
  const g = new THREE.Group(); scene.add(g);
  const T = new THREE.Group(); T.rotation.y = PHI; g.add(T);            // the town, in its own frame
  const B = { group: g, town: T }, R = rng(1220);
  // --- the land: the promenade's paving, the quay's faces, the ground behind the houses
  { const b = new Batch(), pave = surf('cobble', '#f3e9d6', { roughness: 0.92, normalScale: new THREE.Vector2(0.35, 0.35) }), stone = surf('stucco', '#b3a691', { roughness: 0.92 }), grass = surf('grass', '#93a85a', { roughness: 0.95 });
    b.box(pave, 330, 14, 31, -155, -7, 0.5, { r: 0.1 });                                  // x -320 .. 10, z -15 .. 16, top at 0
    b.box(stone, 330, 1.7, 1.7, -155, 0.85, 15.9, { r: 0.18 });                           // the sea wall's kerb
    for (let x = -318; x < 8; x += 6.8) b.box(stone, 6.6, 0.45, 2.1, x + 3.4, 1.85, 15.9, { r: 0.12 });   // its coping stones
    b.box(stone, 2.2, 3, 118, 9.6, 0.2, -75, { r: 0.2 });                                 // the inlet's quay edge, north of the bridge
    b.box(grass, 344, 30, 300, -162, -15.2, -164, { r: 0.1 });                            // the ground behind the row (top at -0.2)
    b.done(T);
    const wb = new Batch(); wb.box(surf('stucco', '#a89b86', { roughness: 0.92 }), 26, 16, 19, 3, -8, 0, { r: 0.2 });   // the town abutment, on the bridge's own axis
    wb.box(surf('cobble', '#f3e9d6', { roughness: 0.92, normalScale: new THREE.Vector2(0.35, 0.35) }), 24, 0.3, 17, 0, -0.12, 0, { r: 0.05 });
    wb.done(g); }
  // --- the hill behind: a second terrace of houses and a green rise (keeps the horizon closed behind the fronts)
  { const pos = [], colr = [], c = new THREE.Color(), nx = 60, nz = 26, H = (x, z) => 0.2 + 46 * smooth(-44, -300, z) + (fbm(x * 0.02, z * 0.02) - 0.5) * 10 * smooth(-50, -120, z);
    const P = (i, j) => { const x = lerp(-380, 12, i / nx), z = lerp(-44, -320, j / nz); return [x, H(x, z), z]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = P(i, j), bq = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
      for (const tri of [[a, bq, d], [bq, e, d]]) { c.set(['#93a85a', '#a6ae5c', '#84a04f'][Math.floor(hash(Math.floor(tri[0][0] / 11), Math.floor(tri[0][2] / 11)) * 3)]).offsetHSL(0, 0, (hash(tri[0][0], tri[0][2]) - 0.5) * 0.05); for (const p of tri) { pos.push(p[0], p[1], p[2]); colr.push(c.r, c.g, c.b); } } }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); hg.computeVertexNormals();
    const hm = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); hm.receiveShadow = true; T.add(hm); B.hillH = H; }
  // --- the row: Polyfork townhouses, each a different wash of paint
  const TH = 'townhouse-row-unit-b9544b', washes = [[0.0, 0.0, 0.0], [0.08, -0.1, 0.04], [-0.05, 0.05, 0.06], [0.52, -0.25, 0.08], [0.1, -0.3, 0.1], [-0.42, -0.1, 0.03], [0.3, -0.35, 0.09]];
  B.houses = [];
  for (let k = 0; k < 22; k++) { const h = pf(TH, { x: houseX(k), y: 0, z: HOUSE_Z - 13.6, ry: 0, parent: T }); const w = washes[(k * 3 + (k > 9 ? 1 : 0)) % washes.length];
    recolour(h, 'townhouse-shell', (c) => { c.getHSL(HSL); if (HSL.s > 0.18 && HSL.l > 0.25) c.setHSL((HSL.h + w[0] + 1) % 1, clamp(HSL.s + w[1], 0.05, 1), clamp(HSL.l + w[2], 0, 1)); });
    if (k % 2) h.scale.x *= -1; B.houses.push(h); }
  for (let k = 0; k < 16; k++) { const x = -40 - k * 21 + (R() - 0.5) * 6, z = -86 - (k % 3) * 34 - R() * 10; pf(k % 4 === 1 ? 'porch-front-cottage-620c29' : TH, { x, y: B.hillH(x, z) - 0.3, z, ry: (R() - 0.5) * 0.3, parent: T }); }
  for (let i = 0; i < 26; i++) { const x = -360 + R() * 360, z = -70 - R() * 220; pf('tamarisk-bush-ba4337', { x, y: B.hillH(x, z) - 0.2, z, ry: R() * 6, s: 1.4 + R() * 1.6, parent: T }); }
  pf('boat-shed-74c94f', { x: -322, y: 0, z: -2, ry: Math.PI / 2, parent: T }); pf('harbour-master-s-hut-226f34', { x: -300, y: 0, z: 8, ry: Math.PI / 2, parent: T });
  // --- the promenade's furniture: lamps and bunting along the wall, benches, lifebuoys, bins, the fishermen's corner
  { const lamps = [], bunt = [], bench = [], buoy = [], bin = [], armour = [];
    for (let x = -308.2; x <= -9; x += 27.2) { if (Math.abs(x - (houseX(SLOT.clocks) - 1.2)) > 8) lamps.push({ x, z: HOUSE_Z + 2.3 });   // (none in front of the clock wall)
      if (x < -10) for (let i = 0; i < 2; i++) bunt.push({ x: x + 0.4 + i * 13.6, y: M(3.72), z: HOUSE_Z + 2.3 }); }
    for (let x = -282.4; x < -10; x += 54.4) bench.push({ x, z: 10.2, ry: 0 });
    for (let x = -255.2; x < -10; x += 54.4) { if (x < -200) buoy.push({ x: x + 5, z: 13.4, ry: Math.PI }); bin.push({ x: x - 6, z: 12.8 }); }
    for (let x = -316; x < 10; x += 13.6) armour.push({ x: x + 6.8, y: SEA_Y - 0.6, z: 19.6, ry: Math.PI, s: 1.5 });
    B.lamps = pfMany('seafront-lamp-post-28bada', lamps, T); B.bunting = pfMany('bunting-run-2ac207', bunt, T); pfMany('back-to-back-promenade-8c153b', bench, T);
    pfMany('lifebuoy-on-a-post-57421b', buoy, T); pfMany('seafront-litter-bin-2e001f', bin, T); pfMany('rock-armour-revetment-aea1ca', armour, T);
    for (const [x, z, ry] of [[-58, 11.5, 0.3], [-61.5, 12.4, 1.2], [-180, 11.8, 0.8]]) pf('lobster-pot-stack-d870f0', { x, z, ry, parent: T });
    pf('net-pile-0bd489', { x: -66, z: 11.6, ry: 0.4, parent: T }); pf('net-pile-0bd489', { x: -186, z: 11.2, ry: -0.3, parent: T });
    for (const x of [-52, -92, -160, -214]) pf('mooring-bollard-2d4bc9', { x, z: 13.6, parent: T });
    pf('fish-crate-3c3f7b', { x: -70, z: 9.6, ry: 0.5, s: 1.2, parent: T }); pf('fish-crate-3c3f7b', { x: -71.6, z: 11.3, ry: -0.2, s: 1.2, parent: T }); pf('barrel-aadc94', { x: -175, z: 12, parent: T });
    B.flag = pf('beach-flag-pole-2bf334', { x: -312, z: 11, ry: Math.PI / 2, parent: T });
    for (const k of [1, 4, 8, 12, 15]) pf('flower-planter-550bfb', { x: houseX(k) + 4.6, z: HOUSE_Z + 1.3, parent: T }); }
  // --- boats on the water below the wall
  B.boats = [];
  for (const [id, x, z, ry, s] of [['small-fishing-boat-4ac0e3', -44, 34, 1.3, 1], ['rowing-dinghy-022673', -78, 27, 1.8, 1], ['caique-fishing-boat-262c24', -150, 44, 1.45, 1], ['small-fishing-boat-4ac0e3', -212, 31, 1.7, 1], ['rowing-dinghy-022673', -20, 60, 0.4, 1], ['caique-fishing-boat-262c24', 30, 120, 2.6, 1]])
    B.boats.push(pf(id, { x, y: SEA_Y + (id.startsWith('caique') ? M(0.45) : id.startsWith('small') ? M(0.35) : M(0.12)), z, ry, s, parent: T }));
  // --- the shops: a clock wall under an awning, the bakery's awning, loaves and sign (both on a townhouse's front)
  { const kx = houseX(SLOT.clocks); B.clocks = clockBoard(['DUNN', 'ABE', 'MAY', 'OTIS', 'PIP', 'ROSA', 'FINN', 'IDA', 'SAM', 'NELL', 'TOM', 'EVA', 'GUS', 'LOU', 'KIT', 'JOAN', 'WES', 'ANA', 'BEN', 'UNA']);
    B.clocks.position.set(kx - 1.2, 0, HOUSE_Z + 0.9); T.add(B.clocks);
    const aw = striped(11.5, 5, '#2f5d7c', '#f3ecdc'); aw.position.set(kx - 1.2, 16.4, HOUSE_Z + 2.6); aw.rotation.x = 0.22; T.add(aw);
    const sg = shopSign('CLOCKS', 8.4, '#f3ecdc', '#2a2018'); sg.position.set(kx - 1.2, 18.6, HOUSE_Z + 0.35); T.add(sg);
    const bx = houseX(SLOT.bakery); const aw2 = striped(12.4, 5.4, '#c0392b', '#f6eede'); aw2.position.set(bx, 10.6, HOUSE_Z + 2.8); aw2.rotation.x = 0.24; T.add(aw2);
    const sg2 = shopSign('BAKERY', 8.4, '#f6eede', '#8c2f2a'); sg2.position.set(bx, 12.9, HOUSE_Z + 0.35); T.add(sg2);
    const st = new Batch(), wood = surf('plank', '#b58a5c', { roughness: 0.8 }); st.box(wood, 5.2, 0.3, 2.2, bx + 3.9, 3.0, HOUSE_Z + 1.8, { r: 0.06 }); st.box(wood, 5.2, 0.3, 2.0, bx + 3.9, 1.4, HOUSE_Z + 1.8, { r: 0.06 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.box(wood, 0.3, 3.0, 0.3, bx + 3.9 + sx * 2.3, 1.5, HOUSE_Z + 1.8 + sz * 0.85, { r: 0.04 });
    st.done(T); for (let i = 0; i < 7; i++) { const l = loaf(); l.position.set(bx + 2.0 + (i % 4) * 1.25, i < 4 ? 3.5 : 1.9, HOUSE_Z + 1.8 + (i % 2) * 0.3); l.rotation.y = 1.2 + (i % 3) * 0.3; l.traverse((m) => { if (m.isMesh) m.castShadow = true; }); T.add(l); } }
  // --- the fisherman's doorstep: his boots, toes to the street
  B.boots = boots('#e0b020'); B.boots.position.set(houseX(SLOT.fisher) + 3.4, 0.02, HOUSE_Z + 1.6); B.boots.traverse((m) => { if (m.isMesh) m.castShadow = true; }); T.add(B.boots);
  // --- the bridge, the crack, the spray; the headland with its cottages, lighthouse and scrub
  B.bridge = bridge(g); B.crack = crackLine(g); B.spray = spray(g);
  B.head = headland(g);
  for (const [id, x, z, ry, s] of [['porch-front-cottage-620c29', 300, -44, 0.2, 1], ['porch-front-cottage-620c29', 372, 50, Math.PI + 0.3, 1], [TH, 430, -52, 0.1, 1], ['old-lighthouse-48ca6c', 470, 96, -0.8, 1.25], ['porch-front-cottage-620c29', 500, -70, -0.4, 1]])
    pf(id, { x, y: headH(x, z) - 0.4, z, ry, s, parent: g });
  { const tufts = [], rocks = [], RR = rng(9); for (let i = 0; i < 150; i++) { const x = 122 + RR() * 400, z = (RR() < 0.5 ? -1 : 1) * (9.5 + RR() * 46); if (headH(x, z) < SEA_Y + 4) continue; tufts.push({ x, y: headH(x, z) - 0.05, z, ry: RR() * 6, s: 0.8 + RR() * 0.9 }); }
    for (let i = 0; i < 26; i++) { const x = 122 + RR() * 380, z = (RR() < 0.5 ? -1 : 1) * (11 + RR() * 40); if (headH(x, z) < SEA_Y + 4) continue; rocks.push({ x, y: headH(x, z) - 0.2, z, ry: RR() * 6, s: 0.8 + RR() * 1.6 }); }
    pfMany('marram-grass-tuft-8c7a99', tufts, g); pfMany('garden-rock-7f5d60', rocks, g);
    for (let i = 0; i < 12; i++) { const x = 170 + RR() * 330, z = (RR() < 0.5 ? -1 : 1) * (16 + RR() * 40); if (headH(x, z) > SEA_Y + 4) pf('tamarisk-bush-ba4337', { x, y: headH(x, z) - 0.2, z, ry: RR() * 6, s: 1.2 + RR() * 1.2, parent: g }); } }
  // --- gulls
  B.gulls = gulls(g, 11, 5); B.gulls.position.set(40, 22, 40); B.gulls.scale.setScalar(1.6);
  B.update = (t) => {
    B.gulls.update(t);
    B.boats.forEach((bt, i) => { bt.position.y += 0; bt.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.035; bt.rotation.x = Math.sin(t * 0.6 + i) * 0.02; });
    B.bunting.children.forEach((im) => { im.rotation.x = 0; });
  };
  return B;
}
