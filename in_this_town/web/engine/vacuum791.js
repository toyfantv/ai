// ep791 "What to do if your vacuum walks your neighbour on a leash" (remake of RelatableDZack's Short Ds4CD-SdTxk): the prop kit.
// Code-built: spaghetti (a basket heap and strand bundles draped over a line), the laundry basket, the big suitcase (a hinged lid),
// the Egyptian sarcophagus (open, a hinged lid), the tickling feather, the ring box (a hinged lid, ring, diamond), the collar and a
// sagging leash (a tube rebuilt per frame), googly eyes, the desert (dunes, pyramids), the studio's red carpet.
// Animal Crossing props (the vacuum, the clothesline, the sink) and the villagers load through engine/acnh.js; the horse and the
// traffic light are Polyfork models (engine/shadowtown.js loadPF; the horse is skinned: cloned with SkeletonUtils here).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3 } from './core.js';
import { buildKit } from '/web/assets/pfkits/neighborhood/kit.mjs';

// ---------------- the suburb: Polyfork's Neighborhood Pathways kit (as engine/door741.js suburb()), without the power poles and
// their wires, the mailboxes, bins, storm drains and the parked school bus (they cut across the vertical frames) ----------------
export async function suburb791(scene, PFS = 3.4) {
  const place = await buildKit({ folder: '/web/assets/pfkits/neighborhood/', skip: ['timber-utility-pole', 'curbside-mailbox', 'roll-out-wheelie-bin', 'yellow-school-bus', 'kerb-storm-drain-inlet'], people: 'none', terrainParams: { edges: 'tile' } });
  const g = new THREE.Group(); g.scale.setScalar(PFS); g.add(place.group); scene.add(g);
  shadowAll(place.group);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std('#5f9a4f', { roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.25; lawn.receiveShadow = true; scene.add(lawn);
  try { await place.surround(); } catch (e) { console.warn('surround', e.message); }
  return { group: g, place };
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
const shadowAll = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const rnd = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
export const PASTA = '#efcf7a';

// ---------------- spaghetti ----------------
// one bundle draped over a line at the origin (the line runs along x): strands hang down both sides (front +z, back -z)
export function spaghettiBundle(seed = 1, { n = 26, len = 3.2, width = 0.8, r = 0.045 } = {}) {
  const R = rnd(seed), geos = [];
  for (let i = 0; i < n; i++) {
    const x = (R() - 0.5) * width, side = R() < 0.5 ? 1 : -1, l = len * (0.7 + 0.45 * R()), sw = (R() - 0.5) * 0.35, ph = R() * 6;
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      // over the top (a half-loop round the line), then down with a little wave
      if (u < 0.2) { const a = Math.PI * (u / 0.2); pts.push(v3(x, 0.07 * Math.sin(a) + 0.02, -side * 0.07 * Math.cos(a))); }
      else { const d = (u - 0.2) / 0.8; pts.push(v3(x + sw * d + 0.06 * Math.sin(ph + d * 9), -d * l, side * (0.08 + 0.12 * d + 0.05 * Math.sin(ph * 2 + d * 7)))); }
    }
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 4, false));
  }
  const m = new THREE.Mesh(mergeGeos(geos), std(PASTA, { roughness: 0.42 }));
  m.castShadow = true; return m;
}
// a heap of noodles (in the basket): random curls in a flattened dome of radius rx, rz, height h
export function spaghettiHeap(seed = 3, { rx = 1.25, rz = 0.85, h = 0.55, n = 90, r = 0.045 } = {}) {
  const R = rnd(seed), geos = [];
  for (let i = 0; i < n; i++) {
    const pts = []; let a = R() * 6.28, rr = Math.sqrt(R()), y0 = R();
    for (let k = 0; k < 7; k++) {
      a += 0.6 + R() * 0.8; rr = Math.min(1, Math.max(0, rr + (R() - 0.5) * 0.4));
      const top = Math.sqrt(Math.max(0, 1 - rr * rr)) * h;
      pts.push(v3(Math.cos(a) * rr * rx, Math.max(0.02, top * (0.55 + 0.45 * y0) + (R() - 0.5) * 0.08), Math.sin(a) * rr * rz));
    }
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, r, 4, false));
  }
  const m = new THREE.Mesh(mergeGeos(geos), std(PASTA, { roughness: 0.42 })); m.castShadow = true; return m;
}
function mergeGeos(geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + o);
    o += g.attributes.position.count; g.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setIndex(idx); return out;
}

// ---------------- the laundry basket (white plastic, slotted), the opening up; w x h x d, standing on y=0 ----------------
export function laundryBasket(w = 3.0, h = 1.15, d = 2.0) {
  const g = new THREE.Group(), m = std('#f4f4f2', { roughness: 0.45 }), t = 0.09;
  const box = (x, y, z, sx, sy, sz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); g.add(b); return b; };
  box(0, t / 2, 0, w, t, d);
  // walls of slats (gaps read as the basket's weave)
  const slats = 5;
  for (let i = 0; i < slats; i++) { const y = t + (i + 0.5) * (h - t) / slats, s = (h - t) / slats * 0.62;
    box(0, y, d / 2 - t / 2, w, s, t); box(0, y, -d / 2 + t / 2, w, s, t); box(w / 2 - t / 2, y, 0, t, s, d); box(-w / 2 + t / 2, y, 0, t, s, d); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * (w / 2 - t / 2), h / 2, sz * (d / 2 - t / 2), t * 1.3, h, t * 1.3);
  box(0, h - 0.05, d / 2 - t / 2, w + 0.06, 0.14, t * 1.6); box(0, h - 0.05, -d / 2 + t / 2, w + 0.06, 0.14, t * 1.6);
  box(w / 2 - t / 2, h - 0.05, 0, t * 1.6, 0.14, d); box(-w / 2 + t / 2, h - 0.05, 0, t * 1.6, 0.14, d);
  // the handles (cut-outs read as bars at the ends)
  for (const sx of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 14, Math.PI), m); hd.position.set(sx * (w / 2 + 0.02), h - 0.25, 0); hd.rotation.y = Math.PI / 2; g.add(hd); }
  g.userData.size = { w, h, d }; return shadowAll(g);
}

// ---------------- the suitcase: a big brown case, the lid hinged at the back edge (open(u): 0 shut, 1 open ~110 deg) ----------------
export function suitcase(w = 4.4, h = 1.5, d = 3.0) {
  const g = new THREE.Group(), lea = std('#8a4f2a', { roughness: 0.55 }), dark = std('#5a3017', { roughness: 0.6 }), gold = std('#d8b04a', { roughness: 0.3, metalness: 0.7 }), lin = std('#c9a77a', { roughness: 0.9 });
  const t = 0.12, hb = h * 0.62, hl = h - hb;
  const shell = (H, parent, y0) => {
    const s = new THREE.Group(); parent.add(s);
    const b = (x, y, z, sx, sy, sz, mm = lea) => { const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mm); k.position.set(x, y0 + y, z); s.add(k); return k; };
    b(0, t / 2, 0, w, t, d); b(0, H / 2, d / 2 - t / 2, w, H, t); b(0, H / 2, -d / 2 + t / 2, w, H, t); b(w / 2 - t / 2, H / 2, 0, t, H, d); b(-w / 2 + t / 2, H / 2, 0, t, H, d);
    b(0, t + 0.01, 0, w - 2 * t, 0.02, d - 2 * t, lin);
    for (const sx of [-1, 1]) b(sx * w * 0.3, H / 2, d / 2 + 0.01, 0.42, H + 0.02, 0.05, dark);   // straps
    return s;
  };
  shell(hb, g, 0);
  const hinge = new THREE.Group(); hinge.position.set(0, hb, -d / 2); g.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, d / 2); hinge.add(lid);
  { const s = shell(hl, lid, 0); s.rotation.x = Math.PI; s.position.y = hl; }   // the lid: a shallow shell, its opening down
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 16, Math.PI), dark); handle.position.set(0, hb * 0.6, d / 2 + 0.12); handle.rotation.x = Math.PI / 2; handle.rotation.z = Math.PI; g.add(handle);
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.08), gold); l.position.set(sx * w * 0.36, hb - 0.02, d / 2 + 0.03); g.add(l); }
  g.open = (u) => { hinge.rotation.x = -1.95 * u; };
  g.inner = { w: w - 2 * t, h: hb - t, d: d - 2 * t }; g.userData.size = { w, h, d };
  g.open(1); return shadowAll(g);
}

// ---------------- the Egyptian sarcophagus, standing: a tapered gold case with blue bands; the lid hinged on its left edge ----------------
function bandTexture(top = '#e9c25a', band = '#2f5fb8') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = top; x.fillRect(0, 0, 64, 512);
  for (let y = 30; y < 512; y += 46) { x.fillStyle = band; x.fillRect(0, y, 64, 16); x.fillStyle = '#7a4a12'; x.fillRect(0, y + 16, 64, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function sarcophagus(H = 8.2) {
  const g = new THREE.Group(), W = H * 0.36, D = H * 0.22;
  const bt = bandTexture(); bt.repeat.set(1 / W, 1 / H);   // extruded faces carry shape-unit uvs
  const gold = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.35, metalness: 0.45 }), plain = std('#e9c25a', { roughness: 0.35, metalness: 0.45 }), inner = std('#3a2a1c', { roughness: 0.95 }), blue = std('#2f5fb8', { roughness: 0.4 });
  // the case: an open box, back + sides, tapered at the feet (a shape extruded)
  const shape = new THREE.Shape(); const hw = W / 2;
  shape.moveTo(-hw * 0.7, 0); shape.lineTo(hw * 0.7, 0); shape.lineTo(hw, H * 0.72); shape.quadraticCurveTo(hw, H, 0, H); shape.quadraticCurveTo(-hw, H, -hw, H * 0.72); shape.closePath();
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }), gold); back.position.z = -D / 2; g.add(back);
  const inside = new THREE.Mesh(new THREE.ShapeGeometry(shape), inner); inside.position.z = -D / 2 + 0.27; inside.scale.set(0.9, 0.97, 1); inside.position.y = 0.1; g.add(inside);
  // side walls: a ring of thin boxes following the outline
  const pts = shape.getPoints(24);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 1e-3) continue;
    const wl = new THREE.Mesh(new THREE.BoxGeometry(L + 0.04, 0.22, D), plain); wl.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); wl.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(wl);
  }
  // the lid: the same outline, a face painted on it; hinged on the case's left (-x) edge
  const hinge = new THREE.Group(); hinge.position.set(-hw, 0, D / 2); g.add(hinge);
  const lid = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }), gold); lid.position.x = hw; hinge.add(lid);
  const faceM = std('#e2a45e', { roughness: 0.5 }); const fc = new THREE.Mesh(new THREE.CircleGeometry(W * 0.2, 24), faceM); fc.position.set(hw, H * 0.82, 0.42); fc.scale.y = 1.3; hinge.add(fc);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), std('#111111')); e.position.set(hw + sx * W * 0.08, H * 0.85, 0.44); e.scale.x = 1.6; hinge.add(e); }
  const nem = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, H * 0.16, 0.1), blue); nem.position.set(hw, H * 0.68, 0.4); hinge.add(nem);
  g.open = (u) => { hinge.rotation.y = -1.9 * u; };
  g.open(1); g.userData = { W, D, H }; return shadowAll(g);
}

// ---------------- the feather (pink plume): quill along +y from the grip at the origin ----------------
export function feather(L = 2.6) {
  const g = new THREE.Group(), quill = std('#f6efe6', { roughness: 0.5 });
  const q = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, L, 6), quill); q.position.y = L / 2; g.add(q);
  const vane = std('#ff7fbf', { roughness: 0.85, side: THREE.DoubleSide, emissive: '#ff4fa0', emissiveIntensity: 0.12 });
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.42, L * 0.25, 0.3, L * 0.62); sh.quadraticCurveTo(0.18, L * 0.86, 0, L); sh.quadraticCurveTo(-0.2, L * 0.82, -0.32, L * 0.6); sh.quadraticCurveTo(-0.4, L * 0.25, 0, 0);
  const v = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), vane); v.position.y = L * 0.28; v.scale.set(1, 0.72, 1); g.add(v);
  // fluffy barbs: a few short fins either side
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.06), vane); b.position.set(s * 0.28, L * (0.35 + i * 0.065), 0.01); b.rotation.z = s * 0.55; g.add(b); }
  return shadowAll(g);
}

// ---------------- the ring box: navy velvet, the lid hinged at the back; open(u) ----------------
export function ringBox(s = 0.55) {
  const g = new THREE.Group(), vel = std('#1d2f7a', { roughness: 0.85 }), white = std('#f2efe8', { roughness: 0.8 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.5, s), vel); base.position.y = s * 0.25; g.add(base);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(s * 0.86, 0.02, s * 0.86), white); pad.position.y = s * 0.5 + 0.01; g.add(pad);
  const hinge = new THREE.Group(); hinge.position.set(0, s * 0.5, -s / 2); g.add(hinge);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.32, s), vel); lid.position.set(0, s * 0.16, s / 2); hinge.add(lid);
  const ring = new THREE.Group(); ring.position.set(0, s * 0.5 + s * 0.2, 0); g.add(ring);
  const gold = std('#f1c64e', { roughness: 0.22, metalness: 0.9 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(s * 0.2, s * 0.045, 8, 24), gold); ring.add(band);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(s * 0.12), new THREE.MeshStandardMaterial({ color: '#e8f6ff', roughness: 0.05, metalness: 0.2, emissive: '#bfe8ff', emissiveIntensity: 0.6 }));
  gem.position.y = s * 0.27; gem.scale.y = 1.25; ring.add(gem);
  g.gem = gem; g.open = (u) => { hinge.rotation.x = -1.9 * u; ring.visible = u > 0.05; };
  g.open(0); return shadowAll(g);
}

// ---------------- collar (a red band with a gold tag) and the leash ----------------
export function collar(r = 0.62, tube = 0.13) {
  const g = new THREE.Group(), red = std('#d11f2c', { roughness: 0.45 }), gold = std('#f1c64e', { roughness: 0.25, metalness: 0.85 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 28), red); band.rotation.x = Math.PI / 2; g.add(band);
  const ringO = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 14), gold); ringO.position.set(0, -0.08, r + tube * 0.6); g.add(ringO);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), gold); tag.rotation.x = Math.PI / 2; tag.position.set(0, -0.3, r + tube * 0.7); g.add(tag);
  g.ringO = ringO; return shadowAll(g);
}
// a leash: set(a, b, sag) rebuilds a tube from a to b with a downward sag (a quadratic curve)
export function leash(color = '#d11f2c', r = 0.07) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), std(color, { roughness: 0.5 })); m.castShadow = true; m.frustumCulled = false;
  m.set = (a, b, sag = 0.6, floor = 0.06) => {
    const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
    const c = new THREE.QuadraticBezierCurve3(a, mid, b), pts = c.getPoints(24).map((p) => { p.y = Math.max(floor + r, p.y); return p; });
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, r, 6, false);
  };
  return m;
}

// ---------------- googly eyes (white spheres, black pupils that look toward a local direction) ----------------
export function googlyEyes(r = 0.32, gap = 0.75) {
  const g = new THREE.Group(), white = std('#ffffff', { roughness: 0.3 }), black = std('#111111', { roughness: 0.3 });
  g.eyes = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.x = s * gap / 2; g.add(e);
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), white); w.scale.z = 0.55; e.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.48, 14, 10), black); p.scale.z = 0.5; p.position.z = r * 0.42; e.add(p); e.p = p; return e;
  });
  // a happy mouth under them
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(gap * 0.38, 0.05, 6, 16, Math.PI), black); mouth.position.set(0, -r * 1.25, r * 0.15); mouth.rotation.z = Math.PI; g.add(mouth);
  g.look = (dx, dy) => g.eyes.forEach((e, i) => { e.p.position.set(dx * r * 0.38 + Math.sin(i * 3 + dx * 7) * 0.02, dy * r * 0.38, r * 0.42); });
  return shadowAll(g);
}

// ---------------- the desert: sand to the horizon, dunes, three pyramids ----------------
export function desert(at) {
  const g = new THREE.Group(); g.position.copy(at);
  const sand = std('#e2c287', { roughness: 0.95 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), sand); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const R = rnd(7);
  for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), sand); const a = R() * 6.28, rr = 70 + R() * 260; d.position.set(Math.cos(a) * rr, -0.2, -Math.abs(Math.sin(a)) * rr - 40); d.scale.set(20 + R() * 40, 3 + R() * 7, 14 + R() * 20); d.receiveShadow = true; g.add(d); }
  const pyr = std('#d8b16e', { roughness: 0.9 }), cap = std('#f3d27a', { roughness: 0.3, metalness: 0.5 });
  for (const [x, z, s] of [[-160, -720, 170], [90, -860, 230], [330, -760, 130]]) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(s * 0.78, s, 4, 1), pyr); p.position.set(x, s / 2, z); p.rotation.y = Math.PI / 4; p.castShadow = true; p.receiveShadow = true; g.add(p);
    const c = new THREE.Mesh(new THREE.ConeGeometry(s * 0.78 * 0.08, s * 0.08, 4, 1), cap); c.position.set(x, s * 0.96, z); c.rotation.y = Math.PI / 4; g.add(c);
  }
  return g;
}

// ---------------- the studio's red carpet and candle stands ----------------
export function redCarpet(w = 9, l = 60) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, l), std('#b3121c', { roughness: 0.9 })); m.receiveShadow = true; m.position.y = 0.03; return m;
}

// ---------------- the Polyfork horse (skinned: SkeletonUtils.clone) ----------------
export function cloneSkinned(src) { const m = SkeletonUtils.clone(src); shadowAll(m); return m; }
