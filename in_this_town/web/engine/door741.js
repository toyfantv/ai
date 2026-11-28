// ep741 "What to do if your door ends up on your roof" (remake of RelatableDZack's Short sb9abtWr0H4): the set kit.
// suburb(): Polyfork's Neighborhood Pathways kit built whole (buildKit, web/assets/pfkits/neighborhood, CC BY 4.0), scaled to the
// renderer's studs (PFS units a metre). kitchen(): the Open Plan kit (web/assets/pfkits/openplan) with its fridge swapped for ours.
// Code-built: the Eiffel Tower (a lattice of instanced beams on four curved legs), the roof door, the shopping cart, the red
// fridge (a hinged door, a lit inside), the glass of milk and its pour, the plunger, the studio cyc, the pilot's cap.
import * as THREE from 'three';
import { v3, clamp, lerp, smooth } from './core.js';
import { buildKit } from '/web/assets/pfkits/neighborhood/kit.mjs';
import { buildKit as buildKitOP } from '/web/assets/pfkits/openplan/kit.mjs';

export const PFS = 3.4;   // studs a metre (the shadowtown / Polyfork convention)
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
const shadowAll = (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// ---------------- the suburb ----------------
export async function suburb(scene) {
  const place = await buildKit({ folder: '/web/assets/pfkits/neighborhood/', keep: ['two-storey-family-house', 'front-porch-bay-module', 'yellow-school-bus', 'family-minivan', 'family-crossover-suv'], people: 'none', terrainParams: { edges: 'tile' } });
  const g = new THREE.Group(); g.scale.setScalar(PFS); g.add(place.group); scene.add(g);
  shadowAll(place.group);
  // a lawn out to the horizon under the kit's ground (the tower stands past the kit's east edge)
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std('#5f9a4f', { roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.25; lawn.receiveShadow = true; scene.add(lawn);
  try { await place.surround(); } catch (e) { console.warn('surround', e.message); }
  // kit metres -> world studs
  const W = (x, y, z) => v3(x * PFS, y * PFS, z * PFS);
  return { group: g, place, W };
}

// ---------------- the kitchen (Open Plan), placed far from the street ----------------
export async function kitchen(scene, at) {
  const place = await buildKitOP({ folder: '/web/assets/pfkits/openplan/', skip: ['fridge-freezer', 'ceiling-panel', 'cornice-run', 'pendant-light', 'dining-table', 'dining-chair', 'sideboard'], people: 'none' });
  const g = new THREE.Group(); g.scale.setScalar(PFS); g.position.copy(at); g.add(place.group); scene.add(g);
  shadowAll(place.group);
  // a ceiling (the kit's panels cover a strip only)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), std('#f4f1ea', { roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.6, 0); g.add(ceil);
  return { group: g, place };
}

// ---------------- the Eiffel Tower ----------------
// H studs tall, the base half-width B. Four corner legs curve in (w(y)), braced by a lattice on each face; two platforms;
// arches between the legs at the base; the top: a slim mast. Instanced beams (one draw call) + a few solids.
export function eiffel(H = 300, B = 52) {
  const g = new THREE.Group();
  const iron = std('#7a5236', { roughness: 0.55, metalness: 0.35 });
  const dark = std('#4e3424', { roughness: 0.6, metalness: 0.3 });
  const w = (y) => { const u = y / H; return B * Math.pow(1 - u, 2.15) * 0.98 + 1.6 + (u > 0.9 ? 0 : 0); };
  const beams = [];
  const add = (a, b, r) => beams.push([a, b, r]);
  const P1 = 0.19 * H, P2 = 0.38 * H, P3 = 0.9 * H;
  // legs: each corner a bundle of 4 rails (a hollow pier), the piers' own lattice
  const NY = 64;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < NY; i++) {
      const y0 = (i / NY) * P3, y1 = ((i + 1) / NY) * P3, w0 = w(y0), w1 = w(y1);
      const pier = (y) => (y < P2 ? lerp(9, 3.2, y / P2) : lerp(3.2, 0.4, (y - P2) / (P3 - P2)));
      const p0 = pier(y0), p1 = pier(y1);
      for (const [ox, oz] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
        const a = v3(sx * (w0 + ox * p0), y0, sz * (w0 + oz * p0)), b = v3(sx * (w1 + ox * p1), y1, sz * (w1 + oz * p1));
        add(a, b, 0.55);
      }
      // the pier's cross-bracing (zigzag on its two outer faces)
      if (i % 1 === 0) {
        const zig = i % 2 ? 1 : 0;
        add(v3(sx * w0, y0, sz * (w0 - zig * p0)), v3(sx * w1, y1, sz * (w1 - (1 - zig) * p1)), 0.28);
        add(v3(sx * (w0 - zig * p0), y0, sz * w0), v3(sx * (w1 - (1 - zig) * p1), y1, sz * w1), 0.28);
      }
    }
  }
  // the faces between the piers above the first platform: X lattice
  const NF = 30;
  for (let i = 0; i < NF; i++) {
    const y0 = P1 + (i / NF) * (P3 - P1), y1 = P1 + ((i + 1) / NF) * (P3 - P1), w0 = w(y0), w1 = w(y1);
    for (const f of [0, 1, 2, 3]) {
      const c = (s, ww, y) => (f === 0 ? v3(s * ww, y, ww) : f === 1 ? v3(s * ww, y, -ww) : f === 2 ? v3(ww, y, s * ww) : v3(-ww, y, s * ww));
      add(c(-1, w0, y0), c(1, w1, y1), 0.3); add(c(1, w0, y0), c(-1, w1, y1), 0.3);
    }
  }
  // the base arches: a ring of segments on each face between the piers
  for (const f of [0, 1, 2, 3]) {
    const N = 18, span = w(0) - 8;
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N, x0 = lerp(-1, 1, u0), x1 = lerp(-1, 1, u1);
      const yA = (x) => P1 * 0.82 - P1 * 0.55 * x * x;
      const pt = (x) => { const y = yA(x), ww = w(y) - 1; return f === 0 ? v3(x * span * (ww / w(0)) , y, ww) : f === 1 ? v3(x * span * (ww / w(0)), y, -ww) : f === 2 ? v3(ww, y, x * span * (ww / w(0))) : v3(-ww, y, x * span * (ww / w(0))); };
      add(pt(x0), pt(x1), 0.9);
    }
  }
  // platform rails (the girders round each deck)
  for (const [y, d] of [[P1, 3.2], [P2, 2.2], [P3, 1.2]]) {
    const ww = w(y) + 1.5;
    for (const yy of [y - d, y, y + d * 0.8]) {
      add(v3(-ww, yy, ww), v3(ww, yy, ww), 0.45); add(v3(-ww, yy, -ww), v3(ww, yy, -ww), 0.45);
      add(v3(ww, yy, -ww), v3(ww, yy, ww), 0.45); add(v3(-ww, yy, -ww), v3(-ww, yy, ww), 0.45);
    }
    for (let k = -6; k <= 6; k++) { const x = (k / 6) * ww; for (const z of [-ww, ww]) { add(v3(x, y - d, z), v3(x + ww / 6, y, z), 0.25); add(v3(z, y - d, x), v3(z, y, x + ww / 6), 0.25); } }
  }
  // instanced beams
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0, 0.5);
  const im = new THREE.InstancedMesh(geo, iron, beams.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = v3(0, 0, 1);
  beams.forEach(([a, b, r], i) => { const d = b.clone().sub(a), L = d.length(); q.setFromUnitVectors(Z, d.normalize()); M.compose(a, q, v3(r * 2, r * 2, L + r)); im.setMatrixAt(i, M); });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  // decks (solid slabs) and the top cabin
  for (const [y, th, d] of [[P1, 2.6, 7], [P2, 1.8, 4.5]]) { const ww = w(y) + 1.2;   // a deck: a square ring (the middle open), not a slab
    for (const [x, z, sx, sz] of [[0, ww - d / 2, ww * 2, d], [0, -ww + d / 2, ww * 2, d], [ww - d / 2, 0, d, ww * 2 - d * 2], [-ww + d / 2, 0, d, ww * 2 - d * 2]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(sx, th, sz), dark); s.position.set(x, y, z); s.castShadow = s.receiveShadow = true; g.add(s); } }
  const cab = new THREE.Mesh(new THREE.BoxGeometry(w(P3) * 2 + 2, 6, w(P3) * 2 + 2), dark); cab.position.y = P3 + 2.4; cab.castShadow = true; g.add(cab);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.0, H - P3 - 5, 8), iron); mast.position.y = P3 + 5 + (H - P3 - 5) / 2; g.add(mast);
  g.H = H; g.P = [P1, P2, P3]; g.w = w; g.mast = mast; g.cab = cab;
  console.warn('eiffel beams', beams.length);
  return g;
}

// ---------------- the door (frame + leaf + knob), on the origin, the leaf in +z, hinge on -x ----------------
export function door(s = 1) {
  const g = new THREE.Group();
  const white = std('#f3f1ea', { roughness: 0.5 }), wood = std('#7e3d22', { roughness: 0.45 }), brass = std('#d9a441', { metalness: 0.8, roughness: 0.3 });
  const W = 3.4 * s, H = 7.0 * s, F = 0.45 * s;
  const fr = [[-W / 2 - F / 2, H / 2, F, H + F, 1.0], [W / 2 + F / 2, H / 2, F, H + F, 1.0], [0, H + F / 2, W + F * 2, F, 1.0]];
  fr.forEach(([x, y, w, h, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * s), white); m.position.set(x, y, 0); g.add(m); });
  const hinge = new THREE.Group(); hinge.position.set(-W / 2, 0, 0.1 * s); g.add(hinge);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.3 * s), wood); leaf.position.set(W / 2, H / 2, 0); hinge.add(leaf);
  for (const [y, h] of [[H * 0.72, H * 0.38], [H * 0.27, H * 0.38]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7, h * 0.86, 0.12 * s), std('#6b331c', { roughness: 0.5 })); p.position.set(W / 2, y, 0.17 * s); hinge.add(p); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 12, 8), brass); knob.position.set(W * 0.88, H * 0.47, 0.32 * s); hinge.add(knob);
  const step = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6 * s, 0.25 * s, 1.4 * s), white); step.position.set(0, 0.12 * s, 0.4 * s); g.add(step);
  g.hinge = hinge; g.leaf = leaf; g.W = W; g.H = H;
  shadowAll(g); return g;
}

// ---------------- the shopping cart: +z forward (the handle at -z), wheels on y = 0 ----------------
export function shoppingCart() {
  const g = new THREE.Group();
  const chrome = std('#c9ced4', { metalness: 0.85, roughness: 0.28 }), red = std('#d8202a', { roughness: 0.4 }), black = std('#1d1d1f', { roughness: 0.7 });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 6); geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5);
  const rods = [];
  const rod = (a, b, r = 0.07) => rods.push([a, b, r]);
  // the basket: a tapered box (front narrower, lower), 4.4 long
  const L = 4.4, y0 = 2.0, y1 = 4.4, wb = 1.35, wf = 1.05;
  const c = (z, y, s) => { const u = (z + L / 2) / L, half = lerp(wb, wf, u), yb = lerp(y0, y0 + 0.25, u); return v3(s * half, y === 'top' ? y1 : yb, z); };
  const NZ = 12, NY = 6;
  for (let i = 0; i <= NZ; i++) { const z = -L / 2 + (i / NZ) * L; for (const s of [-1, 1]) rod(c(z, 'bot', s), c(z, 'top', s)); rod(c(z, 'bot', -1), c(z, 'bot', 1)); }
  for (let j = 0; j <= NY; j++) { const k = j / NY; for (const s of [-1, 1]) { const a = c(-L / 2, 'bot', s), b = c(L / 2, 'bot', s); a.y = lerp(a.y, y1, k); b.y = lerp(b.y, y1, k); rod(a, b); } }
  for (const z of [-L / 2, L / 2]) for (let j = 0; j <= NY; j++) { const k = j / NY; const a = c(z, 'bot', -1), b = c(z, 'bot', 1); a.y = b.y = lerp(a.y, y1, k); rod(a, b); }
  for (let i = -4; i <= 4; i++) { const x = (i / 4) * wb; rod(v3(x, y0 + 0.02, -L / 2), v3(x * wf / wb, y0 + 0.27, L / 2)); for (const z of [-L / 2, L / 2]) { const ww = z < 0 ? wb : wf; rod(v3((i / 4) * ww, z < 0 ? y0 : y0 + 0.25, z), v3((i / 4) * ww, y1, z)); } }
  // chassis: base frame, legs to the casters
  const cy = 0.75;
  for (const s of [-1, 1]) { rod(v3(s * 1.2, cy, -L / 2 - 0.2), v3(s * 0.9, cy, L / 2 - 0.1), 0.1); rod(v3(s * 1.2, cy, -L / 2), v3(s * wb, y0, -L / 2), 0.1); rod(v3(s * 0.9, cy, L / 2 - 0.2), v3(s * wf, y0 + 0.25, L / 2 - 0.2), 0.1); }
  rod(v3(-1.2, cy, -L / 2 - 0.1), v3(1.2, cy, -L / 2 - 0.1), 0.1); rod(v3(-0.9, cy, L / 2 - 0.15), v3(0.9, cy, L / 2 - 0.15), 0.1);
  // the handle uprights
  for (const s of [-1, 1]) rod(v3(s * wb, y1, -L / 2), v3(s * wb, y1 + 0.6, -L / 2 - 0.7), 0.09);
  const im = new THREE.InstancedMesh(geo, chrome, rods.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = v3(0, 0, 1);
  rods.forEach(([a, b, r], i) => { const d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(Z, d.normalize()); M.compose(a, q, v3(r, r, l)); im.setMatrixAt(i, M); });
  g.add(im);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, wb * 2 + 0.3, 12), red); handle.rotation.z = Math.PI / 2; handle.position.set(0, y1 + 0.6, -L / 2 - 0.7); g.add(handle);
  // a red plastic child seat flap at the back
  const flap = new THREE.Mesh(new THREE.BoxGeometry(wb * 1.9, 0.12, 1.0), red); flap.position.set(0, y1 - 0.05, -L / 2 + 0.6); g.add(flap);
  // casters
  g.wheels = [];
  for (const [x, z] of [[-1.2, -L / 2 - 0.05], [1.2, -L / 2 - 0.05], [-0.9, L / 2 - 0.15], [0.9, L / 2 - 0.15]]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.35), chrome); fork.position.set(x, 0.55, z); g.add(fork);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), black); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.34, z); g.add(wh); g.wheels.push(wh);
  }
  g.seatY = y0 + 0.3; g.handleP = v3(0, y1 + 0.6, -L / 2 - 0.7); g.L = L;
  shadowAll(g); return g;
}

// ---------------- the red fridge: a single door hinged on +x; the inside open to +z ----------------
export function redFridge(W = 5.2, H = 9.4, D = 3.6) {
  const g = new THREE.Group();
  const red = std('#e8443a', { roughness: 0.35, metalness: 0.05 }), inner = std('#fde8e4', { roughness: 0.6, emissive: '#fff3e6', emissiveIntensity: 0 });
  const th = 0.3;
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  box(W, th, D, 0, th / 2, 0, red); box(W, th, D, 0, H - th / 2, 0, red);
  box(th, H, D, -W / 2 + th / 2, H / 2, 0, red); box(th, H, D, W / 2 - th / 2, H / 2, 0, red); box(W, H, th, 0, H / 2, -D / 2 + th / 2, red);
  // the lining (lit when the door opens), shelves, things on them
  g.lining = [box(W - th * 2 - 0.02, H - th * 2 - 0.02, 0.05, 0, H / 2, -D / 2 + th + 0.03, inner)];
  const glass = std('#dfeff5', { roughness: 0.15, transparent: true, opacity: 0.55 });
  for (const y of [H * 0.62, H * 0.8]) box(W - th * 2, 0.08, D - th * 2, 0, y, 0, glass);
  const items = [['#ffffff', 0.55, 1.2, -1.2, H * 0.62], ['#ffd23f', 0.5, 0.9, 0.0, H * 0.62], ['#3aa0ff', 0.45, 1.1, 1.1, H * 0.8], ['#7bd36a', 0.6, 0.6, -0.8, H * 0.8]];
  for (const [c, r, h, x, y] of items) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), std(c, { roughness: 0.4 })); m.position.set(x, y + h / 2 + 0.05, -0.4); g.add(m); }
  const light = new THREE.PointLight('#fff0dc', 0, 26, 1.6); light.position.set(0, H * 0.9, 0.2); g.add(light); g.light = light;
  // the door: hinge on +x front edge
  const hinge = new THREE.Group(); hinge.position.set(W / 2, 0, D / 2); g.add(hinge);
  const dm = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.45), red); dm.position.set(-W / 2, H / 2, 0.22); hinge.add(dm);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.25, H * 0.45, 0.25), std('#f3f3f3', { metalness: 0.6, roughness: 0.3 })); handle.position.set(-W + 0.55, H * 0.55, 0.6); hinge.add(handle);
  const inDoor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, H - 0.6, 0.05), inner); inDoor.position.set(-W / 2, H / 2, -0.03); hinge.add(inDoor); g.lining.push(inDoor);
  g.hinge = hinge; g.W = W; g.H = H; g.D = D;
  g.open = (k) => { hinge.rotation.y = k * 1.9; light.intensity = 60 * clamp(k * 2); g.lining.forEach((m) => { m.material.emissiveIntensity = 0.5 * clamp(k * 2); }); };
  shadowAll(g); g.lining.forEach((m) => { m.castShadow = false; });
  return g;
}

// ---------------- the glass of milk; .pour(k) tilts nothing (the hand does), .level(k) empties it ----------------
export function milkGlass() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 1.9, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#eaf6ff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 0.95; g.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 24), new THREE.MeshStandardMaterial({ color: '#dfeff8', transparent: true, opacity: 0.6, roughness: 0.1 })); base.position.y = 0.06; g.add(base);
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.5, 1, 24), std('#fbfbf6', { roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.08 }));
  g.add(milk);
  g.level = (k) => { const h = Math.max(0.02, 1.6 * k); milk.scale.y = h; milk.position.y = 0.12 + h / 2; milk.visible = k > 0.01; };
  g.level(1); g.glass = glass; g.milk = milk; g.mouth = v3(0, 1.9, 0);
  return g;
}

// the milk stream: a tube along a falling arc from a point; .set(from, vel, k) - pure in its inputs
export function milkStream() {
  const mat = std('#fbfbf6', { roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.1 });
  const N = 28;
  const pts = Array.from({ length: N }, () => v3());
  const curve = new THREE.CatmullRomCurve3(pts);
  let mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, N * 2, 0.18, 8), mat); mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  g.set = (from, vel, len, ground = 0.05) => {
    g.visible = len > 0.01; if (!g.visible) return;
    for (let i = 0; i < N; i++) { const s = (i / (N - 1)) * len; const p = from.clone().addScaledVector(vel, s); p.y -= 0.5 * 32 * s * s; if (p.y < ground) p.y = ground; pts[i].copy(p); }
    curve.updateArcLengths();   // the arc-length cache is stale otherwise (the tube collapses to one point)
    mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(curve, N * 2, 0.16, 8);
  };
  return g;
}

// the plunger: a stick on +y, the red cup at y = 0
export function plunger() {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#c8141c', { roughness: 0.35 })); cup.rotation.x = Math.PI; cup.position.y = 0.6; g.add(cup);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.2, 10), std('#b07a45', { roughness: 0.6 })); stick.position.y = 2.6; g.add(stick);
  shadowAll(g); return g;
}

// the pilot's cap
export function pilotCap() {
  const g = new THREE.Group();
  const navy = std('#1b2440', { roughness: 0.55 }), gold = std('#d8a93a', { metalness: 0.8, roughness: 0.3 }), black = std('#0e0f14', { roughness: 0.3 });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.05, 0.75, 24), navy); crown.position.y = 0.38; g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, 0.3, 24), black); band.position.y = 0.16; g.add(band);
  const peak = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 24, 1, false, -Math.PI / 2.6, Math.PI / 1.3), black); peak.position.set(0, 0.04, 0.25); peak.rotation.x = 0.15; g.add(peak);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.08), gold); badge.position.set(0, 0.45, 1.13); g.add(badge);
  shadowAll(g); return g;
}

// the studio cyc for the "mistake" beat: a curved backdrop (floor sweeping up into a wall), soft teal
export function cyc(color = '#79b9c4') {
  const g = new THREE.Group();
  const m = std(color, { roughness: 0.95 });
  const shape = []; const R = 14, Wd = 140, D = 90, Hh = 120;
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; shape.push([-D + 0, 0]); }
  // floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D), m); floor.rotation.x = -Math.PI / 2; floor.position.z = D / 2 - R; floor.receiveShadow = true; g.add(floor);
  // the curve
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(R, R, Wd, 24, 1, true, Math.PI, Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.BackSide }));
  curve.rotation.z = Math.PI / 2; curve.position.set(0, R, -R); curve.receiveShadow = true; g.add(curve);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Hh), m); wall.position.set(0, R + Hh / 2, -2 * R); wall.receiveShadow = true; g.add(wall);
  void shape; return g;
}
