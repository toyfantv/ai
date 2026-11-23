// Episode 301 (TWIST-001, "Everyone Forgot the Color Blue"): a whitewashed island village on a cliff above the sea.
// The houses, chapel, church, bell tower, stairs, walls, plants, furniture and boats are Polyfork's Mediterranean Island
// Village kit (web/assets/polyfork/, credits in its LICENCE.md: CC BY 4.0 for re-hosted meshes). Built here in code: the
// hero door (hinged, with a lever handle and the light behind it), the terraces, the flagstone lane, the island's rock,
// the sea, the far islands, the forget-me-not, petals, and Charlotte's coat.
//   await loadPF(KIT_IDS); const V = village(scene);   V.door (.open(a), .lever(k), .glow(k), .keep), V.sea.u, V.update(t)
// Everything is laid out in metres (the kit's 4 m grid) and scaled by S (3.4 scene units a metre, a 6 unit avatar).
// The village faces +z (south, the sea); the lane runs along x at y = 0; the hero house stands at x = 0, its front at z = 0.
import * as THREE from 'three';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp, smooth, lerp } from './core.js';
import { pf, pfMany, S } from './shadowtown.js';

export const KIT_IDS = ['cube-house-module-a9b8e8', 'cave-house-front-ed6b36', 'blue-domed-chapel-297391', 'domed-church-dcbe85', 'tiered-bell-tower-e1b706',
  'exterior-staircase-run-4e34ea', 'arched-passage-56393e', 'low-garden-wall-run-a34d05', 'bougainvillea-cb4728', 'geraniums-in-olive-oil-70e682',
  'basil-pot-125949', 'flowering-agave-84b67c', 'prickly-pear-cactus-57e065', 'olive-tree-3cb4a4', 'harbour-lamp-post-3d8032', 'wall-lantern-abf2b1',
  'laundry-line-run-dcbc64', 'taverna-table-set-6b4bc1', 'painted-taverna-chair-f4e97e', 'kafeneio-table-6d2b91', 'caique-fishing-boat-262c24',
  'fish-crate-3c3f7b', 'flower-planter-550bfb', 'pante-n-cypress-a667ad'];
export const M = (x) => x * S;                       // metres -> scene units
export const SEA_Y = -34;                             // metres
// the hero door, in metres: the cube house's own leaf (hinge at x = -1.22, 0.94 wide, 0.05 .. 2.04 high, set back 0.25)
export const DOOR = { hx: -1.22, w: 0.94, y0: 0.05, y1: 2.04, z: -0.25, t: 0.1 };
export const DOOR_C = v3(M(DOOR.hx + DOOR.w / 2), M((DOOR.y0 + DOOR.y1) / 2), M(DOOR.z));   // its centre, scene units
export const WHITE = '#efe9dd', BLUE = '#1c5fe0';
export const PLAZA = { x0: -9, x1: 3, z1: 8.7 };                 // the square in front of the door: the lane widens to z1 between x0 and x1 (metres)

const col = (c) => new THREE.Color(c);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), w); };
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1 - 3) * 0.3 + vnoise(x * 4.3 - 11, y * 4.3 + 5) * 0.15;

// a kit model at a place given in metres; o.mirror flips it in x, o.hide = node-name prefixes to switch off
export function put(parent, id, xm, ym, zm, ry = 0, o = {}) {
  const m = pf(id, { x: M(xm), y: M(ym), z: M(zm), ry, s: o.s || 1, parent });
  if (o.mirror) m.scale.x *= -1;
  if (o.hide) m.traverse((n) => { if (o.hide.some((h) => n.name.startsWith(h))) n.visible = false; });
  return m;
}
// change the vertex colours of the meshes under the nodes whose name starts with `prefix` (the geometry is cloned first)
export function recolour(obj, prefix, fn) {
  const c = new THREE.Color();
  obj.traverse((n) => {
    if (!n.isMesh || !(n.name.startsWith(prefix) || (n.parent && n.parent.name.startsWith(prefix)))) return;
    n.geometry = n.geometry.clone(); const a = n.geometry.attributes.color; if (!a) return;
    for (let i = 0; i < a.count; i++) { c.fromBufferAttribute(a, i); fn(c); a.setXYZ(i, c.r, c.g, c.b); }
    a.needsUpdate = true;
  });
}
const HSL = { h: 0, s: 0, l: 0 };
// pink and red blossom -> forget-me-not blue (greens stay)
const toBlue = (c) => { c.getHSL(HSL); if ((HSL.h > 0.78 || HSL.h < 0.06) && HSL.s > 0.25) c.setHSL(0.615 + (HSL.l - 0.5) * 0.03, Math.max(0.82, HSL.s), clamp(HSL.l * 0.95, 0.2, 0.62)); };

// ---- surfaces ----
// the lane: grey volcanic flagstones with whitewashed joints (a tiling Voronoi pattern)
function flagTex() {
  const N = 1024, G = 7, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), r = rng(77);
  const pts = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([i + 0.18 + r() * 0.64, j + 0.18 + r() * 0.64, 0.42 + r() * 0.2, (r() - 0.5) * 0.05]);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const u = px / N * G, v = py / N * G, ci = Math.floor(u), cj = Math.floor(v); let d1 = 9, d2 = 9, id = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const ii = (ci + a + G) % G, jj = (cj + b + G) % G, p = pts[jj * G + ii], dx = p[0] + (ci + a - ii) - u, dy = p[1] + (cj + b - jj) - v, d = Math.hypot(dx, dy);
      if (d < d1) { d2 = d1; d1 = d; id = jj * G + ii; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1, k = (py * N + px) * 4, n = (hash(px * 0.37, py * 0.41) - 0.5) * 0.06, p = pts[id];
    let g0 = p[2] + n + vnoise(u * 3.1, v * 3.1) * 0.08, wm = p[3];
    if (edge < 0.085) { g0 = 0.93 + n * 0.6; wm = 0.01; } else if (edge < 0.12) g0 = lerp(0.93, g0, (edge - 0.085) / 0.035);
    im.data[k] = clamp((g0 + wm) * 255, 0, 255); im.data[k + 1] = clamp((g0 + wm * 0.3) * 255, 0, 255); im.data[k + 2] = clamp((g0 - wm) * 255, 0, 255); im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const white = () => surf('stucco', WHITE, { roughness: 0.93 });

// ---- the hero door ----
// A plank door on its hinge (the group sits at the hinge, on the ground line; the leaf runs along +x and opens inward, to -z).
//   .open(a) radians, .lever(k) 0..1 pressed, .glow(k) the light behind it (0 = dark), .keep = the unit-cube box of the leaf
//   .handleTip() world point of the lever's grip, .gap() world point of the free edge at handle height
export function heroDoor(o = {}) {
  const W = M(DOOR.w), H = M(DOOR.y1 - DOOR.y0), T = M(DOOR.t) * 0.72, y0 = M(DOOR.y0);
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const shades = [0, 0.035, -0.03, 0.02, -0.015, 0.03].map((d) => paint('#' + col(o.color || BLUE).offsetHSL(0, 0, d).getHexString(), { roughness: 0.58 }));
  const b = new Batch(), nB = 6, bw = W / nB;
  for (let i = 0; i < nB; i++) b.box(shades[i], bw - 0.035, H, T, bw * (i + 0.5), y0 + H / 2, 0, { r: 0.035 });       // the boards
  const rail = paint('#' + col(o.color || BLUE).offsetHSL(0, 0.02, -0.045).getHexString(), { roughness: 0.55 });
  for (const [yy, hh] of [[0.36, 0.5], [H * 0.47, 0.42], [H - 0.34, 0.46]]) b.box(rail, W - 0.1, hh, 0.09, W / 2, y0 + yy, T / 2 + 0.03, { r: 0.03 });   // ledges
  for (const sx of [0.14, W - 0.14]) b.box(rail, 0.24, H - 0.12, 0.08, sx, y0 + H / 2, T / 2 + 0.025, { r: 0.03 });   // stiles
  const iron = paint('#26272b', { roughness: 0.45, metalness: 0.7 });
  for (const yy of [0.85, H - 0.85]) { b.box(iron, 1.05, 0.13, 0.05, 0.5, y0 + yy, T / 2 + 0.085, { r: 0.02 }); b.cyl(iron, 0.07, 0.07, 0.36, 0.02, y0 + yy, T / 2 + 0.05, { seg: 8 }); }   // strap hinges
  for (let i = 0; i < 5; i++) b.cyl(iron, 0.035, 0.035, 0.05, W * (0.17 + i * 0.165), y0 + H * 0.47, T / 2 + 0.085, { seg: 6, rx: Math.PI / 2 });   // studs on the lock rail
  // the escutcheon, keyhole and a ring knocker
  const hx = W - 0.52, hy = M(1.0);
  b.box(iron, 0.3, 0.86, 0.045, hx, hy - 0.05, T / 2 + 0.09, { r: 0.02 });
  b.box(paint('#0b0b0d'), 0.06, 0.13, 0.02, hx, hy - 0.3, T / 2 + 0.115, { r: 0.01 });
  b.add(iron, new THREE.TorusGeometry(0.2, 0.03, 6, 16), W / 2, y0 + H * 0.69, T / 2 + 0.1);
  b.cyl(iron, 0.05, 0.05, 0.08, W / 2, y0 + H * 0.69 + 0.2, T / 2 + 0.08, { seg: 8, rx: Math.PI / 2 });
  b.done(g);
  // the lever: a spindle out of the plate and a bar toward the hinge; pressed, its end drops
  const lever = new THREE.Group(); lever.position.set(hx, hy, T / 2 + 0.1); g.add(lever);
  { const lb = new Batch(); lb.cyl(iron, 0.055, 0.055, 0.2, 0, 0, 0.09, { seg: 8, rx: Math.PI / 2 }); lb.box(iron, 0.92, 0.11, 0.1, -0.41, 0, 0.2, { r: 0.04 }); lb.done(lever); }
  // the kept box (engine/colorfront.js): the painted leaf, not its iron
  const keep = new THREE.Object3D(); keep.position.set(W / 2, y0 + H / 2, 0.02); keep.scale.set(W + 0.05, H + 0.05, T + 0.26); g.add(keep);
  // behind the leaf: a shallow room of light (it shows through the gap), dark until .glow(k)
  const lightMat = new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.DoubleSide });
  const room = new THREE.Group(); root.add(room);
  { const d = 2.6, add = (w, h, x, y, z, ry, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lightMat); p.position.set(x, y, z); p.rotation.set(rx || 0, ry || 0, 0); room.add(p); };
    add(W + 0.5, H + 0.6, W / 2, y0 + H / 2, -d, 0); add(d, H + 0.6, -0.2, y0 + H / 2, -d / 2, Math.PI / 2); add(d, H + 0.6, W + 0.2, y0 + H / 2, -d / 2, -Math.PI / 2);
    add(W + 0.5, d, W / 2, y0 + H + 0.25, -d / 2, 0, Math.PI / 2); add(W + 0.5, d, W / 2, y0 - 0.1, -d / 2, 0, -Math.PI / 2); }
  // the house wall as seen from inside (the kit's walls face outward only): dark, round the doorway, for a camera in the room
  { const dk = new THREE.MeshBasicMaterial({ color: '#04060b' }), pan = (w, h, x, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dk); p.rotation.y = Math.PI; p.position.set(x, y, -0.03); room.add(p); };
    pan(9, H + 6, W + 4.5, y0 + (H + 6) / 2 - 0.5); pan(9, H + 6, -4.5, y0 + (H + 6) / 2 - 0.5); pan(W, 5, W / 2, y0 + H + 2.5); }
  const base = col(o.light || '#4f9bff');
  root.leaf = g; root.keep = keep; root.leverG = lever; root.W = W; root.H = H;
  root.open = (a) => { g.rotation.y = a; };
  root.lever = (k) => { lever.rotation.z = 0.62 * k; };
  root.glow = (k) => { lightMat.color.copy(base).multiplyScalar(k); };
  root.handleTip = (x = -0.2) => lever.localToWorld(v3(x, 0.02, 0.27));
  root.gap = (y = hy) => root.localToWorld(v3(W + 0.02, y, 0.15));
  root.open(0); root.lever(0); root.glow(0);
  return root;
}

// ---- the forget-me-not in her hand: blue petals round a yellow eye (the grip is the origin; it grows along +y) ----
export function forgetMeNot(o = {}) {
  const g = new THREE.Group(), b = new Batch(), green = paint('#3f8a3c', { roughness: 0.8 }), s = o.size || 1;
  b.cyl(green, 0.035 * s, 0.045 * s, 1.5 * s, 0, 0.3 * s, 0, { seg: 6 });
  for (const [yy, rz] of [[0.25, 0.9], [0.55, -0.9]]) b.add(green, new THREE.SphereGeometry(0.2 * s, 8, 5).scale(1, 0.16, 0.42), Math.sin(rz) * 0.17 * s, yy * s, 0, 0, 0, rz * 0.5);
  b.done(g);
  const head = new THREE.Group(); head.position.y = 1.07 * s; head.rotation.x = 0.5; g.add(head);
  const hb = new Batch(), n = 5;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, pm = paint(i % 2 ? '#2f74f2' : '#3b82f6', { roughness: 0.55 });
    const pg = new THREE.SphereGeometry(0.25 * s, 10, 6).scale(0.86, 0.2, 1.0); pg.translate(0, 0, 0.27 * s); pg.rotateX(-0.22); pg.rotateY(a); hb.add(pm, pg, 0, 0, 0); }
  hb.add(paint('#ffd43a', { roughness: 0.5 }), new THREE.SphereGeometry(0.12 * s, 10, 8).scale(1, 0.55, 1), 0, 0.03 * s, 0);
  hb.add(paint('#ffffff', { roughness: 0.6 }), new THREE.CylinderGeometry(0.15 * s, 0.17 * s, 0.03 * s, 10), 0, 0.01 * s, 0);
  hb.done(head);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
  g.head = head; return g;
}

// ---- Charlotte's white coat over the avatar's torso: skirt to mid-thigh, lapels, collar, placket, buttons, belt ----
// (the avatar's own hoodie is recoloured ivory by tools/ep301_avatar.py; these parts are sized from the torso's own box and ride it)
export function wearCoat(c, o = {}) {
  const ivory = paint(o.color || '#f4f1e9', { roughness: 0.86 }), shade = paint('#e2ddd1', { roughness: 0.86 }), dark = paint('#2a2b30', { roughness: 0.5, metalness: 0.2 });
  c.root.updateMatrixWorld(true);
  const bx = new THREE.Box3(); c.torso.children.forEach((m) => { if (m.isMesh) bx.expandByObject(m); });
  const inv = c.torso.matrixWorld.clone().invert(), mn = bx.min.clone().applyMatrix4(inv), mx = bx.max.clone().applyMatrix4(inv);
  const w = mx.x - mn.x, d = mx.z - mn.z, ty = mx.y, by = mn.y, hT = ty - by, cx = (mn.x + mx.x) / 2, cz = (mn.z + mx.z) / 2, fz = mx.z + 0.02, belt = by + hT * 0.36;
  // the skirt: a flared open box from the belt to mid-thigh
  { const top = [w / 2 + 0.03, d / 2 + 0.04], bot = [w / 2 + 0.2, d / 2 + 0.24], y0 = belt + 0.04, y1 = by - hT * (o.len ?? 0.46);
    const P = [[-top[0], y0, top[1]], [top[0], y0, top[1]], [top[0], y0, -top[1]], [-top[0], y0, -top[1]], [-bot[0], y1, bot[1]], [bot[0], y1, bot[1]], [bot[0], y1, -bot[1]], [-bot[0], y1, -bot[1]]];
    const idx = [0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0], pos = []; idx.forEach((k) => pos.push(P[k][0] + cx, P[k][1], P[k][2] + cz));
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals();
    const skirt = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: o.color || '#f4f1e9', roughness: 0.86, side: THREE.DoubleSide })); skirt.castShadow = true; skirt.receiveShadow = true; c.torso.add(skirt); c.coatSkirt = skirt; }
  const b = new Batch(), px = cx + w * 0.07;
  b.box(shade, w * 0.075, ty - by + hT * 0.3, 0.04, px, (ty + by) / 2 - hT * 0.2, fz + 0.012, { r: 0.015 });                         // the placket
  for (const yy of [ty - hT * 0.3, ty - hT * 0.49, belt - hT * 0.2, belt - hT * 0.4]) b.cyl(dark, w * 0.036, w * 0.036, 0.045, px, yy, fz + 0.04, { seg: 10, rx: Math.PI / 2 });   // buttons
  b.box(shade, w + 0.1, hT * 0.1, d + 0.12, cx, belt, cz, { r: 0.04 });                                                              // the belt
  b.box(dark, w * 0.13, hT * 0.12, 0.05, cx - w * 0.1, belt, fz + 0.06, { r: 0.02 });                                                 // its buckle
  for (const sx of [-1, 1]) b.box(ivory, w * 0.27, hT * 0.36, 0.035, cx + sx * w * 0.17, ty - hT * 0.21, fz + 0.02, { r: 0.015, rz: sx * 0.42 });   // lapels
  const grp = b.done(); c.torso.add(grp); c.coat = grp;
  return c;
}

// ---- petals on the wind: instanced, a pure function of t ----
// o: { count, box: [x, y, z] half sizes, centre, wind: Vector3 (units a second), colours: [...], size }
export function petals(scene, o = {}) {
  const n = o.count ?? 90, r = rng(o.seed || 31), bx = o.box || [40, 9, 9], c = o.centre || v3(0, 8, 6), wind = o.wind || v3(2.2, 0, 0.3), sz = o.size ?? 0.2;
  const geo = new THREE.PlaneGeometry(1, 0.62, 2, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.35); geo.computeVertexNormals(); }
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), n);
  const cols = (o.colours || ['#d6338a', '#e24c9d', '#c72a7a']).map(col), seeds = [];
  for (let i = 0; i < n; i++) { seeds.push([r(), r(), r(), r(), r(), 0.6 + r() * 0.9]); im.setColorAt(i, cols[i % cols.length]); }
  im.instanceColor.needsUpdate = true; im.castShadow = false; im.frustumCulled = false; if (o.parent || scene) (o.parent || scene).add(im);
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = v3(), s3 = v3();
  const wrap = (v, h) => ((v + h) % (2 * h) + 2 * h) % (2 * h) - h;
  im.update = (t) => {
    for (let i = 0; i < n; i++) { const sd = seeds[i], k = sd[5];
      p.set(wrap((sd[0] * 2 - 1) * bx[0] + wind.x * t * k + Math.sin(t * 0.9 + sd[3] * 30) * 0.8, bx[0]),
        wrap((sd[1] * 2 - 1) * bx[1] - t * 0.55 * k + Math.sin(t * 1.3 + sd[4] * 40) * 0.5, bx[1]),
        wrap((sd[2] * 2 - 1) * bx[2] + wind.z * t * k + Math.cos(t * 0.7 + sd[3] * 20) * 0.7, bx[2])).add(c);
      e.set(t * (1.3 + sd[3] * 2) + sd[4] * 6, t * (0.8 + sd[4]) + sd[3] * 6, sd[0] * 6); q.setFromEuler(e);
      im.setMatrixAt(i, Mx.compose(p, q, s3.setScalar(sz * (0.7 + sd[2] * 0.7)))); }
    im.instanceMatrix.needsUpdate = true;
  };
  im.update(0); return im;
}
// petals thrown out of a point at t0 (the colour leaving the door): .set(t, t0)
export function petalBurst(scene, o = {}) {
  const n = o.count ?? 140, r = rng(o.seed || 57), origin = o.origin || v3(), sz = o.size ?? 0.2;
  const geo = new THREE.PlaneGeometry(1, 0.62, 2, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.35); geo.computeVertexNormals(); }
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, emissive: '#1b4fd0', emissiveIntensity: 0.35 }), n);
  const cols = (o.colours || ['#2f74f2', '#4a8cff', '#1f5fe0', '#7fb2ff']).map(col), seeds = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, el = (r() - 0.25) * 1.5, sp = 5 + r() * 16;
    seeds.push({ d: v3(Math.cos(a) * Math.cos(el) * 0.9, Math.sin(el) * 0.8 + 0.25, Math.abs(Math.sin(a) * Math.cos(el)) + 0.25).normalize().multiplyScalar(sp), a: r() * 6, b: r() * 6, k: 0.6 + r() * 0.8, dl: r() * 0.35 });
    im.setColorAt(i, cols[i % cols.length]); }
  im.instanceColor.needsUpdate = true; im.frustumCulled = false; if (o.parent || scene) (o.parent || scene).add(im);
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = v3(), s3 = v3();
  im.set = (t, t0) => {
    for (let i = 0; i < n; i++) { const sd = seeds[i], u = t - t0 - sd.dl;
      if (u <= 0) { im.setMatrixAt(i, Mx.makeScale(0, 0, 0)); continue; }
      const k = (1 - Math.exp(-1.5 * u)) / 1.5;   // drag
      p.copy(sd.d).multiplyScalar(k).add(origin); p.y += -0.5 * u * u * 0.5 + Math.sin(u * 2 + sd.a) * 0.3; p.x += u * 1.6 + Math.sin(u * 1.7 + sd.b) * 0.4;
      if (p.y < 0.08) p.y = 0.08;
      e.set(u * 3 * sd.k + sd.a, u * 2.2 * sd.k + sd.b, sd.a); q.setFromEuler(e);
      im.setMatrixAt(i, Mx.compose(p, q, s3.setScalar(sz * sd.k * smooth(0, 0.25, u) * (1 - smooth(3.5, 6.5, u))))); }
    im.instanceMatrix.needsUpdate = true;
  };
  im.set(0, 1e9); return im;
}

// ---- the sea: an opaque lit plane (value-noise swell, sky reflection, a sun glitter path, shallows under the cliff) ----
export function seaPlane(scene, o = {}) {
  const u = { uT: { value: 0 }, uSun: { value: v3(0.4, 0.8, 0.5) }, uSunC: { value: col('#fff3d8') }, uTop: { value: col('#2f7fe0') }, uHor: { value: col('#bfe0f7') },
    uDeep: { value: col('#0a3f96') }, uMid: { value: col('#1466c4') }, uShal: { value: col('#22a5cf') }, uFogC: { value: col('#cfe6f7') }, uFog: { value: new THREE.Vector2(1500, 7500) },
    uShoreZ: { value: M(57) } };
  const g = new THREE.PlaneGeometry(22000, 22000, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; varying vec3 vP;
      uniform float uT, uShoreZ; uniform vec3 uSun, uSunC, uTop, uHor, uDeep, uMid, uShal, uFogC; uniform vec2 uFog;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float hgt(vec2 p){ float t = uT; return vn(p * 0.035 + vec2(t * 0.16, t * 0.07)) + vn(p * 0.09 - vec2(t * 0.22, -t * 0.15)) * 0.5 + vn(p * 0.24 + vec2(-t * 0.36, t * 0.3)) * 0.25 + vn(p * 0.62 + vec2(t * 0.6, t * 0.5)) * 0.1; }
      void main(){
        vec2 p = vP.xz; float dist = length(cameraPosition - vP), e = 0.7 + dist * 0.0035;
        float h0 = hgt(p), hx = hgt(p + vec2(e, 0.0)), hz = hgt(p + vec2(0.0, e));
        float amp = 1.9 * mix(1.0, 0.16, smoothstep(300.0, 3800.0, dist));
        vec3 n = normalize(vec3((h0 - hx) / e * amp, 1.0, (h0 - hz) / e * amp));
        vec3 V = normalize(cameraPosition - vP);
        float shore = 1.0 - smoothstep(0.0, 620.0, vP.z - uShoreZ + (vn(p * 0.004) - 0.5) * 260.0);
        vec3 body = mix(uDeep, uMid, clamp(shore * 0.75 + 0.3 * vn(p * 0.0022 + 3.0), 0.0, 1.0));
        body = mix(body, uShal, smoothstep(0.72, 1.0, shore));
        float fres = pow(1.0 - max(dot(n, V), 0.0), 4.0);
        vec3 Rf = reflect(-V, n); vec3 skyc = mix(uHor, uTop, pow(clamp(Rf.y, 0.0, 1.0), 0.5));
        vec3 c = mix(body, skyc, 0.05 + 0.62 * fres);
        float sd = max(dot(Rf, normalize(uSun)), 0.0);
        c += uSunC * (pow(sd, 520.0) * 5.0 + pow(sd, 46.0) * 0.4) * (0.45 + 0.55 * step(0.5, vn(p * 1.2 + uT * 1.1)));
        float foam = smoothstep(0.965, 1.0, shore) * smoothstep(0.5, 0.8, vn(p * 0.3 + uT * 0.25) + vn(p * 0.9 - uT * 0.3) * 0.5);
        c = mix(c, vec3(0.95), foam * 0.6);
        c = mix(c, uFogC, smoothstep(uFog.x, uFog.y, dist) * 0.92);
        gl_FragColor = vec4(c, 1.0);
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = M(SEA_Y); mesh.frustumCulled = false; if (scene) scene.add(mesh);
  mesh.u = u; return mesh;
}

// ---- the island under the village and to either side: terraced under the houses, a rocky hillside beyond ----
const tierY = (z) => (z < -12 ? 9 : z < -8 ? 6 : z < -4 ? 3 : z < 4.4 ? 0 : z < 9 ? -3 : z < 13.5 ? -6 : -9);
const cliffY = (z, x) => { const u = clamp((z - 16 - Math.abs(x) * 0.05) / 46); return lerp(-10, SEA_Y - 5, u * u * (3 - 2 * u)) + (fbm(x * 0.06, z * 0.09) - 0.5) * 7 * Math.sin(Math.PI * clamp(u * 1.2)); };
export function islandH(x, z) {   // metres
  const vill = z > 15.5 ? cliffY(z, x) : tierY(z + 2.6) - 1.1;
  // the natural slope: the same fall, smoothed, with a ridge behind and bumps
  const base = z < -12 ? 9 + (-12 - z) * 0.28 : z < 4 ? lerp(9, 0, (z + 12) / 16) : z < 18 ? lerp(0, -10, (z - 4) / 14) : cliffY(z, x);
  const nat = base + (fbm(x * 0.045 + 9, z * 0.05) - 0.45) * 6 * smooth(40, 70, Math.abs(x)) + (z < 16 ? (fbm(x * 0.15, z * 0.15) - 0.5) * 1.6 : 0);
  const k = smooth(40.5, 47, Math.abs(x));
  const north = z < -24 ? (-24 - z) * 0.22 : 0;
  return lerp(vill + north, nat, k);
}
function island(parent) {
  const X0 = -260, X1 = 260, Z0 = -90, Z1 = 78, nx = 208, nz = 84, pos = [], colr = [];
  const P = (i, j) => { const x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz); return [x, islandH(x, z), z]; };
  const rock = [col('#5d4034'), col('#3a3230'), col('#7d6652'), col('#8f4a34')], scrub = [col('#8d8a5c'), col('#70804b'), col('#a39a6e')], c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
    for (const tri of [[a, d, b], [b, d, e]]) {
      const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
      const steep = Math.max(Math.abs(tri[0][1] - tri[1][1]), Math.abs(tri[1][1] - tri[2][1]), Math.abs(tri[0][1] - tri[2][1]));
      const band = Math.floor((cy + fbm(cx * 0.05, cz * 0.05) * 5) / 3.1), hh = hash(band, 3.3);
      if (steep < 1.3 && cy > -11) c.copy(scrub[Math.floor(hash(Math.floor(cx / 5), Math.floor(cz / 5)) * 3)]); else c.copy(rock[Math.floor(hh * 4) % 4]);
      c.offsetHSL(0, 0, (hash(cx * 1.7, cz * 1.3) - 0.5) * 0.06);
      for (const p of tri) { pos.push(M(p[0]), M(p[1]), M(p[2])); colr.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, flatShading: true })); m.receiveShadow = true; m.castShadow = true; parent.add(m);
  return m;
}
// far islands and the caldera's other arm: low rock with a pale cap, out in the haze
function farIsles(parent) {
  const r = rng(404), g = new THREE.Group();
  const isle = (x, z, w, h, d, seed) => {
    const geo = new THREE.IcosahedronGeometry(1, 3).toNonIndexed(), p = geo.attributes.position, cl = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), n = 0.78 + fbm(vx * 1.7 + seed, vz * 1.7 - seed) * 0.5, top = vy > 0.28 ? 0.34 + (fbm(vx * 3 + seed, vz * 3) - 0.5) * 0.12 : vy;
      p.setXYZ(i, vx * n, Math.max(top, -0.2), vz * n); }
    for (let i = 0; i < p.count; i += 3) { const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; c.set(cy > 0.3 ? '#9a8f73' : hash(i, seed) < 0.5 ? '#5a4136' : '#44393a').offsetHSL(0, 0, (hash(i * 0.7, seed) - 0.5) * 0.07); for (let k = 0; k < 3; k++) cl.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.scale.set(M(w), M(h), M(d)); m.position.set(M(x), M(SEA_Y), M(z)); m.rotation.y = r() * 6; g.add(m);
    // a white village on the cap
    const n = 26, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.9 }), n), Mx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = r() * 6.28, rr = r() * 0.45; Mx.compose(v3(M(x + Math.cos(a) * rr * w), M(SEA_Y + h * 0.335 + 1.5), M(z + Math.sin(a) * rr * d)), new THREE.Quaternion(), v3(M(5 + r() * 5), M(3 + r() * 3), M(5 + r() * 5))); im.setMatrixAt(i, Mx); }
    g.add(im);
  };
  isle(-420, 760, 300, 260, 220, 1); isle(260, 1150, 420, 240, 260, 2); isle(900, 820, 380, 330, 300, 3); isle(-1100, 1300, 520, 300, 320, 4); isle(40, 1900, 700, 220, 300, 5);
  parent.add(g); return g;
}

// ---- gulls: a few wheeling over the cliff edge (a pure function of t) ----
export function gulls(parent, n = 9, seed = 4) {
  const g = new THREE.Group(), r = rng(seed), m = paint('#f6f6f0', { roughness: 0.7, side: THREE.DoubleSide }), list = [];
  for (let i = 0; i < n; i++) { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 8), m); body.rotation.x = Math.PI / 2;
    const wing = (s) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.5), m); w.geometry.rotateX(-Math.PI / 2); w.geometry.translate(s * 0.85, 0, 0); return w; };
    const a = wing(1), c = wing(-1); b.add(body, a, c); g.add(b); list.push({ b, a, c, R: 14 + r() * 40, y: r() * 16, w: (0.18 + r() * 0.22) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, f: 4.5 + r() * 3, cx: (r() - 0.5) * 70, cz: r() * 50 }); }
  g.update = (t) => { for (const q of list) { const an = q.ph + t * q.w; q.b.position.set(q.cx + Math.cos(an) * q.R, q.y + Math.sin(t * 0.7 + q.ph) * 1.4, q.cz + Math.sin(an) * q.R); q.b.rotation.y = -an + (q.w > 0 ? 0 : Math.PI); const fl = Math.sin(t * q.f + q.ph) * 0.5; q.a.rotation.z = fl; q.c.rotation.z = -fl; } };
  parent.add(g); g.update(0); return g;
}

// ---- the village ----
export function village(scene) {
  const g = new THREE.Group(); if (scene) scene.add(g);
  const V = { group: g }, R = rng(301), W = white(), b = new Batch();
  // terraces: the lane's slab, three tiers above it, three below (all whitewashed), with low parapets
  const slab = (x0, x1, z0, z1, yTop, depth) => b.box(W, M(x1 - x0), M(depth), M(z1 - z0), M((x0 + x1) / 2), M(yTop - depth / 2), M((z0 + z1) / 2), { r: 0.12 });
  slab(-42, 42, -4, 4.42, -0.02, 7); slab(-42, 42, -8, -4, 3, 6); slab(-42, 42, -12, -8, 6, 9); slab(-42, 42, -26, -12, 9, 12);
  slab(-42, 42, 4.4, 9, -3, 9); slab(-42, 42, 9, 13.5, -6, 9); slab(-42, 42, 13.5, 18, -9, 9);
  slab(PLAZA.x0, PLAZA.x1, 4.3, PLAZA.z1 + 0.2, -0.02, 9.5);                       // the little square in front of the door
  for (const [z, y] of [[9, -3], [13.5, -6], [18, -9]]) b.box(W, M(84), M(0.7), M(0.32), 0, M(y + 0.35), M(z - 0.16), { r: 0.1 });   // parapets on the lower tiers
  b.done(g);
  // the lane: flagstones with whitewashed joints
  { const t = flagTex(); t.repeat.set(84 / 3.2, 4.4 / 3.2); const lane = new THREE.Mesh(new THREE.PlaneGeometry(M(84), M(4.4)), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }));
    lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.02, M(2.2)); lane.receiveShadow = true; g.add(lane);
    { const pw = PLAZA.x1 - PLAZA.x0, pd = PLAZA.z1 + 0.2 - 4.4, tp = t.clone(); tp.needsUpdate = true; tp.repeat.set(pw / 3.2, pd / 3.2); tp.offset.set(0.37, 0.21);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(M(pw), M(pd)), new THREE.MeshStandardMaterial({ map: tp, roughness: 0.92 })); pm.rotation.x = -Math.PI / 2; pm.position.set(M((PLAZA.x0 + PLAZA.x1) / 2), 0.02, M(4.4 + pd / 2)); pm.receiveShadow = true; g.add(pm); }
    const t2 = t.clone(); t2.needsUpdate = true; t2.repeat.set(84 / 3.2, 4 / 3.2);
    for (const [z, y] of [[-6, 3], [-10, 6]]) { const tm = new THREE.Mesh(new THREE.PlaneGeometry(M(84), M(4)), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.92 })); tm.rotation.x = -Math.PI / 2; tm.position.set(0, M(y) + 0.02, M(z)); tm.receiveShadow = true; g.add(tm); } }
  V.island = island(g); V.far = farIsles(g);

  const CUBE = 'cube-house-module-a9b8e8', CAVE = 'cave-house-front-ed6b36', STAIR = 'exterior-staircase-run-4e34ea', ARCH = 'arched-passage-56393e';
  // row A, on the lane (fronts at z = 0): the hero house, the stairs to its left, neighbours
  V.hero = put(g, CUBE, 0, 0, -2, 0, { hide: ['door'] });
  put(g, STAIR, -2.63, 0, -2);
  put(g, CAVE, -5.27, 0, -2); put(g, CUBE, -9.27, 0, -2, 0, { mirror: true }); put(g, ARCH, -13.27, 0, -2); put(g, CUBE, -17.27, 0, -2); put(g, CAVE, -21.27, 0, -2); put(g, CUBE, -25.27, 0, -2, 0, { mirror: true });
  put(g, CUBE, 4, 0, -2, 0, { mirror: true }); put(g, CAVE, 8, 0, -2); put(g, ARCH, 12, 0, -2); put(g, CUBE, 16, 0, -2); put(g, CUBE, 16, 3, -2, 0, { mirror: true }); put(g, CAVE, 20, 0, -2); put(g, CUBE, 24, 0, -2, 0, { mirror: true });
  // row B (y = 3, fronts at z = -4)
  put(g, CAVE, 0, 3, -6); put(g, STAIR, -2.63, 3, -6);
  put(g, CUBE, -5.27, 3, -6, 0, { mirror: true }); put(g, CUBE, -9.27, 3, -6); put(g, CAVE, -13.27, 3, -6); put(g, CUBE, -17.27, 3, -6, 0, { mirror: true }); put(g, CUBE, -21.27, 3, -6);
  put(g, CUBE, 8, 3, -6); put(g, CUBE, 12, 3, -6, 0, { mirror: true }); put(g, CAVE, 20, 3, -6); put(g, CUBE, 24, 3, -6);
  // row C (y = 6, fronts at z = -8): the bell tower over the door, the blue-domed chapel to its left, the church to the right
  V.tower = put(g, 'tiered-bell-tower-e1b706', 0.1, 6, -10); put(g, STAIR, -2.63, 6, -10);
  V.chapelTop = put(g, 'blue-domed-chapel-297391', -5.27, 6, -12);
  put(g, CUBE, -9.27, 6, -10); put(g, CUBE, -13.27, 6, -10, 0, { mirror: true }); put(g, CAVE, -17.27, 6, -10); put(g, CUBE, -21.27, 6, -10);
  put(g, CUBE, 4.1, 6, -10, 0, { mirror: true }); V.church = put(g, 'domed-church-dcbe85', 11, 9, -19); put(g, CUBE, 17.5, 6, -10); put(g, CAVE, 21.5, 6, -10);
  // row D (y = 9)
  for (const [x, mir] of [[-14, 0], [-10, 1], [0, 0], [4, 1], [18, 0], [22, 1], [-22, 0]]) put(g, R() < 0.35 ? CAVE : CUBE, x + 0.2, 9, -14, 0, { mirror: !!mir });
  put(g, CUBE, -17, 9, -18); put(g, CUBE, -4, 9, -18, 0, { mirror: true }); put(g, CUBE, 22, 9, -18);
  // below the lane: roofs level with it (y = -3), the chapel whose dome rises over the wall, two more tiers
  V.chapel = put(g, 'blue-domed-chapel-297391', 7.5, -3, 6.6, Math.PI / 2);
  for (const [x, id, mir] of [[-23.2, CUBE, 0], [-19.2, CAVE, 0], [-15.2, CUBE, 1], [-11.15, CUBE, 0], [13.6, CUBE, 1], [17.6, CAVE, 0], [21.6, CUBE, 0], [25.6, CUBE, 1]]) put(g, id, x, -3, 6.42, 0, { mirror: !!mir });
  for (const [x, id, mir] of [[-20, CUBE, 1], [-16, CUBE, 0], [-11, CAVE, 0], [-7, CUBE, 1], [-2, CUBE, 0], [3, CAVE, 0], [8, CUBE, 0], [12, CUBE, 1], [17, CAVE, 0], [21, CUBE, 0]]) put(g, id, x, -6, 11.1, 0, { mirror: !!mir });
  for (const [x, id, mir] of [[-18, CUBE, 0], [-13, CUBE, 1], [-6, CAVE, 0], [0, CUBE, 0], [6, CUBE, 1], [13, CUBE, 0], [19, CAVE, 0]]) put(g, id, x, -9, 15.6, 0, { mirror: !!mir });
  // the low wall along the lane's sea side (a break opposite the arch for steps down), and parapets up the stairs
  { const list = []; for (let x = PLAZA.x0 - 2; x >= -40; x -= 4) list.push({ x: M(x), z: M(4.2), ry: 0 }); for (let x = PLAZA.x1 + 2; x <= 40; x += 4) list.push({ x: M(x), z: M(4.2), ry: 0 });
    for (let x = PLAZA.x0 + 2; x < PLAZA.x1; x += 4) list.push({ x: M(x), z: M(PLAZA.z1), ry: 0 });
    for (const x of [PLAZA.x0, PLAZA.x1]) list.push({ x: M(x), z: M(6.45), ry: Math.PI / 2 });
    pfMany('low-garden-wall-run-a34d05', list, g); }
  // cypresses (the kit's, garland off) standing up from the lower tiers and the hilltop; olives; cactus and agave on the rock
  const CYP = 'pante-n-cypress-a667ad', cyHide = ['garland', 'papel', 'veladora', 'flame'];
  for (const [x, y, z, s] of [[-8.3, -6, 9.7, 1.3], [2.3, -6, 9.8, 1.22], [12.5, -3, 8.6, 1.15], [-13.5, -6, 12.9, 1.25], [14.5, -6, 13, 1.3], [-26, -3, 8, 1.2], [26, -3, 8, 1.15], [-8, 9, -15.5, 1.1], [8.6, 9, -13, 1.2], [-25, 9, -14, 1.3], [15, 9, -20, 1.25]])
    put(g, CYP, x, y, z, R() * 6, { s, hide: cyHide });
  for (const [x, y, z, s] of [[-29, 0, 2.6, 1.1], [29.5, 0, 2.4, 1], [-31, -9, 16, 1.2], [26, -9, 16.5, 1.1], [-33, 9, -15, 1.2]]) put(g, 'olive-tree-3cb4a4', x, y, z, R() * 6, { s });
  for (const [x, y, z] of [[-6, -9, 17.2], [9.5, -9, 17.4], [24, -6, 12.9], [-16, -6, 12.9], [30, 0, 3.6]]) put(g, 'prickly-pear-cactus-57e065', x, y, z, R() * 6, { s: 1.1 });
  for (const [x, y, z] of [[3, -9, 17.3], [-11, -9, 17.3], [16, -9, 17.2], [-27, 0, 3.7], [-8.3, 0, 5.2], [6.6, 6, -8.5]]) put(g, 'flowering-agave-84b67c', x, y, z, R() * 6);
  // the lane's dressing
  V.lantern = put(g, 'wall-lantern-abf2b1', 0.0, 0, 0.0);
  put(g, 'wall-lantern-abf2b1', -6.2, 0, 0.0); put(g, 'wall-lantern-abf2b1', 9.3, 0, 0.0);
  V.boug = [put(g, 'bougainvillea-cb4728', -4.35, 0, 0.02, 0, { s: 1.12 }), put(g, 'bougainvillea-cb4728', 6.9, 0, 0.02, 0, { mirror: true }), put(g, 'bougainvillea-cb4728', -10.9, 0, 0.02), put(g, 'bougainvillea-cb4728', 3.0, 3, -3.98, 0, { s: 0.95, mirror: true }), put(g, 'bougainvillea-cb4728', -7.2, 6, -7.98)];
  put(g, 'geraniums-in-olive-oil-70e682', -1.62, 0, 0.28, 0.3, { s: 1.15 }); put(g, 'geraniums-in-olive-oil-70e682', -3.5, 0, 0.3, -0.4); put(g, 'geraniums-in-olive-oil-70e682', 6.2, 0, 0.3, 0.2);
  put(g, 'basil-pot-125949', 0.22, 0, 0.28, 0.5, { s: 1.2 }); put(g, 'basil-pot-125949', -1.85, 0, 0.55, 1);
  // forget-me-nots: the kit's planter with its blossom turned blue; under the window, along the wall top, on the terraces
  V.planters = [];
  for (const [x, y, z, ry, s] of [[1.1, 0, 0.3, 0, 1.25], [-6.6, 1.0, PLAZA.z1, 0, 1.2], [-2.6, 1.0, PLAZA.z1, 0, 1.2], [1.3, 1.0, PLAZA.z1, 0, 1.2], [3, 1.0, 5.6, Math.PI / 2, 1.15], [-9, 1.0, 6.9, Math.PI / 2, 1.15], [8.6, 1.0, 4.2, 0, 1.1], [-13.2, 1.0, 4.2, 0, 1.1], [-5.2, 0, 0.3, 0, 1.1], [8.1, 0, 0.3, 0, 1.1], [1.0, 3, -0.4, 0, 1.2], [-1.0, 3, -0.4, 0, 1.2], [-5.3, 3, -3.7, 0, 1.1], [0.2, 6, -7.6, 0, 1.2]]) {
    const p = put(g, 'flower-planter-550bfb', x, y, z, ry, { s }); recolour(p, 'blooms', toBlue); V.planters.push(p); }
  put(g, 'harbour-lamp-post-3d8032', -8.45, 0, 8.15, -Math.PI * 0.8); put(g, 'harbour-lamp-post-3d8032', 17.2, 0, 3.75, Math.PI); put(g, 'harbour-lamp-post-3d8032', -15.5, 0, 3.75, Math.PI); put(g, 'harbour-lamp-post-3d8032', 15, 0, 3.75, Math.PI);
  put(g, 'taverna-table-set-6b4bc1', 6.3, 0, 1.25, Math.PI / 2); put(g, 'kafeneio-table-6d2b91', 9.2, 0, 1.0, 0.3); put(g, 'painted-taverna-chair-f4e97e', 8.5, 0, 0.8, 1.4); put(g, 'painted-taverna-chair-f4e97e', 9.95, 0, 1.2, -1.9);
  put(g, 'painted-taverna-chair-f4e97e', 2.55, 0, 0.5, 0.25); put(g, 'fish-crate-3c3f7b', -7.2, 0, 0.5, 0.4, { s: 1.2 });
  V.laundry = [put(g, 'laundry-line-run-dcbc64', 4, 3, -1.2, 0), put(g, 'laundry-line-run-dcbc64', -9.3, 3, -1.4, 0), put(g, 'laundry-line-run-dcbc64', 8, 6, -5.2, 0)];
  // boats far below
  V.boats = [put(g, 'caique-fishing-boat-262c24', 14, SEA_Y + 0.45, 96, 0.9, { s: 1.6 }), put(g, 'caique-fishing-boat-262c24', -30, SEA_Y + 0.45, 150, -0.6, { s: 1.6 }), put(g, 'caique-fishing-boat-262c24', 62, SEA_Y + 0.45, 210, 2.2, { s: 1.6 })];
  // the hero door, in the hero house's own doorway, on a marble sill
  V.door = heroDoor(); V.door.position.set(M(DOOR.hx), 0, M(DOOR.z)); g.add(V.door);
  { const sb = new Batch(); sb.box(paint('#d9d6cf', { roughness: 0.5 }), M(1.1), 0.2, M(0.42), M(DOOR.hx + DOOR.w / 2), 0.1, M(-0.06), { r: 0.05 }); sb.done(g); }
  V.gulls = gulls(g); V.gulls.position.set(M(4), M(6), M(22));
  V.update = (t) => {
    V.gulls.update(t);
    V.boats.forEach((bt, i) => { bt.position.y = M(SEA_Y + 0.45) + Math.sin(t * 0.9 + i * 2) * 0.5; bt.rotation.z = Math.sin(t * 0.7 + i) * 0.03; });
    // washing and bougainvillea in the wind
    V.laundry.forEach((l, i) => l.traverse((n) => { if (n.name.startsWith('garment')) n.rotation.x = Math.sin(t * 2.1 + i + n.position.x * 3) * 0.16 + 0.08; }));
    V.boug.forEach((bg, i) => bg.traverse((n) => { if (n.name.startsWith('sway') && !n.isMesh) n.rotation.z = Math.sin(t * 1.6 + i * 1.3 + n.position.y * 2) * 0.05; }));
  };
  return V;
}

// the two song covers beside the hero door and a TOY FAN TV tile over it (the channel's easter eggs: small, in the background)
export async function eggs(parent) {
  const load = (u) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [ll, so] = await Promise.all([load('/web/assets/eggs/llamacorn.jpg'), load('/web/assets/eggs/roblox_song.jpg')]);
  const frame = (tex, x, y, z, w) => { const gr = new THREE.Group(), b = new Batch(); b.box(paint('#2a4f9a', { roughness: 0.6 }), w + 0.14, w + 0.14, 0.08, 0, 0, 0, { r: 0.02 }); b.done(gr);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); p.position.z = 0.05; gr.add(p); gr.position.set(M(x), M(y), M(z)); parent.add(gr); return gr; };
  frame(ll, -1.63, 1.62, 0.02, 0.7); frame(so, -1.63, 1.3, 0.02, 0.7);
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d');
  x.fillStyle = '#f7f4ea'; x.fillRect(0, 0, 512, 192); x.strokeStyle = '#1f55c8'; x.lineWidth = 12; x.strokeRect(12, 12, 488, 168); x.fillStyle = '#1f55c8'; x.font = '900 70px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TOY FAN TV', 256, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(M(0.5), M(0.1875)), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })); tile.position.set(M(DOOR.hx + DOOR.w / 2), M(2.4), M(0.012)); parent.add(tile);
}

// ---- episode 351: the paint shop that sells forty shades of grey ----
// A stall against a house front: a stepped wooden display of 40 tins (8 x 5, every one a different grey, labelled 1 to 40),
// a striped awning on two posts, a hanging PAINT sign and a fan deck of grey swatches. The group's origin is the stall's
// front middle on the ground; it faces +z. Built in metres (times S).
export function paintStall() {
  const g = new THREE.Group(), b = new Batch(), wood = surf('wood', '#a98258', { roughness: 0.85 }), dark = paint('#5d4632', { roughness: 0.8 });
  const W = 2.6, D = 1.0;
  // the stepped display: three steps rising to the back
  for (let i = 0; i < 3; i++) b.box(wood, M(W), M(0.62 + i * 0.26), M(D / 3), 0, M((0.62 + i * 0.26) / 2), M(-D / 6 - i * D / 3), { r: 0.04 });
  b.box(dark, M(W + 0.1), M(0.06), M(D / 3 + 0.04), 0, M(0.63), M(-D / 6), { r: 0.02 });
  // the awning: posts and a striped canvas (white and grey stripes: it was blue and white once)
  for (const sx of [-1, 1]) b.cyl(dark, M(0.045), M(0.05), M(2.35), M(sx * (W / 2 + 0.05)), M(1.175), M(0.25), { seg: 8 });
  for (let i = 0; i < 8; i++) b.box(paint(i % 2 ? '#2f63d0' : '#f3efe6', { roughness: 0.85, side: THREE.DoubleSide }), M((W + 0.4) / 8), M(0.03), M(1.55), M(-(W + 0.4) / 2 + (i + 0.5) * (W + 0.4) / 8), M(2.28), M(-0.45), { rx: -0.32 });
  for (let i = 0; i < 8; i++) b.box(paint(i % 2 ? '#2f63d0' : '#f3efe6', { roughness: 0.85 }), M((W + 0.4) / 8), M(0.22), M(0.02), M(-(W + 0.4) / 2 + (i + 0.5) * (W + 0.4) / 8), M(2.04), M(0.3));
  b.done(g);
  // the tins: 8 to a row, the greys running dark to light across the steps
  const tb = new Batch(), tin = paint('#b9bbbe', { roughness: 0.35, metalness: 0.75 }), r = M(0.085), h = M(0.16);
  const label = (n) => { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#222'; x.font = '900 22px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 32, 17); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  let n = 0;
  for (let row = 0; row < 5; row++) {
    const step = Math.min(2, Math.floor(row * 3 / 5 + 0.2)), y = M(0.62 + step * 0.26), z = M(-D / 6 - step * D / 3) + (row % 2 ? -M(0.12) : M(0.1));
    for (let i = 0; i < 8; i++, n++) {
      const v = 0.14 + 0.82 * n / 39, x = M(-W / 2 + 0.2 + i * (W - 0.4) / 7), yy = y;
      tb.cyl(tin, r, r, h, x, yy + h / 2, z, { seg: 14 });
      tb.cyl(paint('#' + new THREE.Color().setRGB(v, v, v, THREE.SRGBColorSpace).getHexString(), { roughness: 0.4 }), r * 1.02, r * 1.02, h * 0.45, x, yy + h * 0.5, z, { seg: 14 });   // the paint band
      tb.cyl(paint('#' + new THREE.Color().setRGB(v, v, v, THREE.SRGBColorSpace).getHexString(), { roughness: 0.25 }), r * 0.96, r * 0.96, M(0.012), x, yy + h + M(0.006), z, { seg: 14 });   // a drip of it on the lid
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.1, r * 0.55), new THREE.MeshStandardMaterial({ map: label(n + 1), roughness: 0.6 })); lp.position.set(x, yy + h * 0.5, z + r * 1.03); g.add(lp);
    }
  }
  tb.done(g);
  // the sign on the awning and the fan of swatches on a stand at the front corner
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 160; const sx = sc.getContext('2d');
  sx.fillStyle = '#f6f2e7'; sx.fillRect(0, 0, 512, 160); sx.strokeStyle = '#333'; sx.lineWidth = 10; sx.strokeRect(8, 8, 496, 144);
  sx.fillStyle = '#2b2b2b'; sx.font = '900 64px ITTInter, sans-serif'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillText('PAINT', 256, 62); sx.font = '700 30px ITTInter, sans-serif'; sx.fillText('40 SHADES IN STOCK', 256, 118);
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(M(1.3), M(0.4)), new THREE.MeshStandardMaterial({ map: st, roughness: 0.7 })); sign.position.set(0, M(2.42), M(0.33)); g.add(sign);
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512; const fx = fc.getContext('2d');
  for (let i = 0; i < 10; i++) { const v = Math.round(40 + i * 21); fx.fillStyle = `rgb(${v},${v},${v})`; fx.fillRect(0, i * 51, 256, 51); fx.fillStyle = i < 5 ? '#eee' : '#222'; fx.font = '700 22px ITTInter, sans-serif'; fx.fillText(`GRAY NO. ${i * 4 + 3}`, 16, i * 51 + 32); }
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const fan = new THREE.Group(); fan.position.set(M(W / 2 - 0.25), M(0.66), M(0.02)); g.add(fan);
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(M(0.12), M(0.42)), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6, side: THREE.DoubleSide })); p.geometry.translate(0, M(0.2), 0); p.rotation.set(-0.25, 0, -0.55 + i * 0.26); p.position.z = i * 0.01; fan.add(p); }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
