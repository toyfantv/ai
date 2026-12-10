// ep1009 (remake of WhyNot? ComicDubs' "The Pale Lady lost her husband", YouTube Short IwJF3NCRmEU, comic by Catarium):
// a warm-lit gothic garden hall, the pale antlered Lady (procedural, posable arms), her TINY husband lying on the ivory tiles.
// Metres, under one group scaled by S = 3.4 (the episode's M()). Floor y = 0, back wall z = -2.6, the Lady faces +z.
//   hall(R, { eggs }) -> { windows, sconces }   lady() -> { root, upper, head, crown, arms[2] (.sh, .el), setPose(p) }
//   husband(faceTex) -> { root, hand, face }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, mesh, box, rbox, cyl, ctex, hash } from './fridge993.js';

const PI = Math.PI;
export const HALL = { x0: -4.4, x1: 4.4, z0: -2.6, H: 5.2 };
export const IVORY = '#f7f3ec';

// ---- textures
export const tileTex = () => ctex(1024, 1024, (c, w, h) => {   // ivory marble squares (4 x 4 per canvas), pale grey grout, tiny diamond inlays
  const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = hash(i * 7 + j * 13); c.fillStyle = `hsl(${36 + 6 * k},${18 + 8 * k}%,${88 + 4 * (k - 0.5)}%)`; c.fillRect(i * s, j * s, s, s);
    for (let v = 0; v < 7; v++) { c.strokeStyle = `rgba(170,150,130,${0.06 + 0.08 * hash(i * 31 + j * 17 + v)})`; c.lineWidth = 1 + 2 * hash(v + i); c.beginPath(); const y0 = j * s + hash(v * 3 + i + j * 5) * s; c.moveTo(i * s, y0); c.bezierCurveTo(i * s + s * 0.3, y0 + 30 * (hash(v) - 0.5), i * s + s * 0.7, y0 - 40 * (hash(v + 9) - 0.5), i * s + s, y0 + 20 * (hash(v + 2) - 0.5)); c.stroke(); }
  }
  c.strokeStyle = '#b9ab98'; c.lineWidth = 5; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
  c.fillStyle = '#d6cbbb'; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { c.beginPath(); c.moveTo(i * s, j * s - 22); c.lineTo(i * s + 22, j * s); c.lineTo(i * s, j * s + 22); c.lineTo(i * s - 22, j * s); c.closePath(); c.fill(); }
}, [5, 5]);
const stoneTex = () => ctex(1024, 1024, (c, w, h) => {   // warm sandstone blocks
  c.fillStyle = '#cdb594'; c.fillRect(0, 0, w, h); const rows = 8;
  for (let r = 0; r < rows; r++) { const y = r * h / rows, off = (r % 2) * w / 6; for (let k = -1; k < 3; k++) { const x = off + k * w / 3, s = hash(r * 5 + k); c.fillStyle = `hsl(${32 + 5 * s},${30 + 8 * s}%,${66 + 8 * (s - 0.5)}%)`; c.fillRect(x + 3, y + 3, w / 3 - 6, h / rows - 6); } }
  for (let i = 0; i < 30000; i++) { c.fillStyle = i % 2 ? 'rgba(80,50,20,.06)' : 'rgba(255,240,210,.08)'; c.fillRect(hash(i) * w, hash(i * 2.1) * h, 2, 2); }
}, [3, 2]);
// the stained-glass window: comic tracery (two tall lancets with big ovals, a rose on top) in warm amber / rose / teal glass
const glassTex = () => ctex(512, 1024, (c, w, h) => {
  const cols = ['#f0b060', '#f6d08a', '#d98a7a', '#7fb8b0', '#f5e6c4', '#e8a050', '#b8d0a0', '#f2c470'];
  c.fillStyle = '#f6d08a'; c.fillRect(0, 0, w, h);
  let y = 0, r = 0; while (y < h) { const rh = 44 + 30 * hash(r * 3.3); let x = 0, k = 0; while (x < w) { const cw = 50 + 70 * hash(r * 7.1 + k * 1.9); c.fillStyle = cols[Math.floor(hash(r * 5.7 + k * 3.1) * cols.length)]; c.fillRect(x, y, cw, rh); x += cw; k++; } y += rh; r++; }
  for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(90,50,20,.07)'; c.fillRect(hash(i) * w, hash(i * 2.3) * h, 3, 3); }
  c.strokeStyle = '#4a3226'; c.lineWidth = 5; y = 0; r = 0; while (y < h) { const rh = 44 + 30 * hash(r * 3.3); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); let x = 0, k = 0; while (x < w) { const cw = 50 + 70 * hash(r * 7.1 + k * 1.9); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + rh); c.stroke(); x += cw; k++; } y += rh; r++; }
  c.strokeStyle = '#3a2a22'; c.lineWidth = 14;
  const lancet = (x0, x1) => { const cx = (x0 + x1) / 2, r = (x1 - x0) / 2; c.beginPath(); c.moveTo(x0, h); c.lineTo(x0, 430); c.arc(cx, 430, r, PI, 0); c.lineTo(x1, h); c.stroke();
    c.beginPath(); c.ellipse(cx, 640, r * 0.62, 120, 0, 0, 2 * PI); c.stroke(); c.beginPath(); c.ellipse(cx, 880, r * 0.55, 90, 0, 0, 2 * PI); c.stroke(); };
  lancet(30, 246); lancet(266, 482);
  c.beginPath(); c.arc(256, 240, 110, 0, 2 * PI); c.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; c.beginPath(); c.moveTo(256, 240); c.lineTo(256 + Math.cos(a) * 110, 240 + Math.sin(a) * 110); c.stroke(); }
  c.beginPath(); c.arc(256, 240, 40, 0, 2 * PI); c.stroke();
});

// an arched window: stone frame + glowing glass. w x h, centre x, sill y
function archWindow(par, x, y, w, h, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); par.add(g);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(-w / 2, h - w / 2); shape.absarc(0, h - w / 2, w / 2, PI, 0, true); shape.lineTo(w / 2, 0); shape.closePath();
  const gg = new THREE.ShapeGeometry(shape, 24), pos = gg.attributes.position, uv = gg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
  const gm = new THREE.MeshStandardMaterial({ color: '#2a1a10', emissive: '#ffffff', emissiveMap: glassTex(), emissiveIntensity: 0.85, roughness: 0.3 });
  const glass = mesh(gg, gm, 0, 0, 0.0, g); glass.castShadow = false;
  const fr = std('#bfa27c', { roughness: 0.8 }), t = 0.12;   // the frame: an extruded ring round the arch
  const outer = new THREE.Shape(); outer.moveTo(-w / 2 - t, -0.08); outer.lineTo(-w / 2 - t, h - w / 2); outer.absarc(0, h - w / 2, w / 2 + t, PI, 0, true); outer.lineTo(w / 2 + t, -0.08); outer.closePath(); outer.holes.push(shape);
  const fg = new THREE.ExtrudeGeometry(outer, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 24 }); mesh(fg, fr, 0, 0, -0.02, g);
  box(w + 0.4, 0.1, 0.32, fr, 0, -0.06, 0.1, g);   // the sill
  return { g, mat: gm };
}

// ---- the hall
export function hall(R, { eggs = [], pf } = {}) {
  const O = { windows: [], sconces: [] };
  const floor = mesh(new THREE.PlaneGeometry(14, 14), std('#ffffff', { map: tileTex(), roughness: 0.32, metalness: 0.0 }), 0, 0, 1.5, R); floor.rotation.x = -PI / 2; floor.castShadow = false;
  const wallM = std('#ffffff', { map: stoneTex(), roughness: 0.88 });
  box(9.2, HALL.H, 0.3, wallM, 0, HALL.H / 2, HALL.z0 - 0.15, R);
  for (const s of [-1, 1]) { box(0.3, HALL.H, 9, wallM, s * (HALL.x1 + 0.15), HALL.H / 2, 1.8, R); }
  box(9.2, 0.18, 0.4, std('#a88a66', { roughness: 0.7 }), 0, 0.09, HALL.z0 + 0.1, R);   // skirting plinth
  for (const x of [-2.25, 0, 2.25]) { const wdw = archWindow(R, x, 0.55, 1.5, 3.6, HALL.z0 + 0.02); O.windows.push(wdw); }
  // columns between the windows, with capitals
  const colM = std('#d8c3a2', { roughness: 0.6 });
  for (const x of [-3.4, -1.12, 1.12, 3.4]) { cyl(0.16, 0.18, 4.4, colM, x, 2.2, HALL.z0 + 0.25, R, 24); cyl(0.26, 0.2, 0.22, colM, x, 4.45, HALL.z0 + 0.25, R, 24); cyl(0.24, 0.26, 0.18, colM, x, 0.09, HALL.z0 + 0.25, R, 24); }
  box(9.2, 0.35, 0.5, colM, 0, 4.7, HALL.z0 + 0.25, R);   // the beam the vines hang from
  // a little gallery of framed paintings (the egg posters) on the side walls
  eggs.forEach((tx, i) => { const s = i ? 1 : -1, g = new THREE.Group(); g.position.set(s * (HALL.x1 - 0.02), 1.9, -0.6); g.rotation.y = -s * PI / 2; R.add(g); box(1.0, 1.3, 0.06, std('#8a6a3a', { metalness: 0.4, roughness: 0.4 }), 0, 0, 0, g); mesh(new THREE.PlaneGeometry(0.86, 1.16), std('#fff', { map: tx, roughness: 0.6 }), 0, 0, 0.035, g); });
  return O;
}

// ---- the high-backed armchair (dusty grey velvet), seat front +z
export function armchair() {
  const g = new THREE.Group(), v = std('#7d7c86', { roughness: 0.95 }), wood = std('#4a3424', { roughness: 0.5 });
  const backS = new THREE.Shape(); backS.moveTo(-0.36, 0); backS.lineTo(-0.38, 0.75); backS.bezierCurveTo(-0.4, 1.25, 0.4, 1.25, 0.38, 0.75); backS.lineTo(0.36, 0); backS.closePath();
  const bg = new THREE.ExtrudeGeometry(backS, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 24 });
  mesh(bg, v, 0, 0.42, -0.34, g);
  seat(g, v);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.03, 0.022, 0.16, wood, sx * 0.3, 0.08, sz * 0.24 - 0.04, g, 10);
  return g;
}
function seat(g, v) {
  rbox(0.76, 0.22, 0.62, 0.08, v, 0, 0.3, 0, g);           // seat base
  rbox(0.66, 0.1, 0.52, 0.05, v, 0, 0.45, 0.03, g);        // cushion
  for (const s of [-1, 1]) { rbox(0.13, 0.36, 0.62, 0.06, v, s * 0.37, 0.5, 0, g); rbox(0.16, 0.08, 0.64, 0.04, v, s * 0.37, 0.69, 0.01, g); }   // arms
}

// ---- a ruffled lace ring (collar / cuffs)
function ruffle(r, tube, n, mat) {
  const gg = new THREE.TorusGeometry(r, tube, 8, n * 4), p = gg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x), k = 1 + 0.35 * Math.sin(a * n); const rr = Math.hypot(v.x, v.y); const c = r + (rr - r) * k; v.x *= c / rr; v.y *= c / rr; v.z *= k; p.setXYZ(i, v.x, v.y, v.z); }
  gg.computeVertexNormals(); const m = new THREE.Mesh(gg, mat); m.rotation.x = PI / 2; m.castShadow = m.receiveShadow = true; return m;
}
// ribbed lathe: profile [[r, y]...], bands every `step` metres
function ribbed(prof, mat, ribMat, step, segs = 40) {
  const g = new THREE.Group(); const L = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), segs); const m = new THREE.Mesh(L, mat); m.castShadow = m.receiveShadow = true; g.add(m);
  const rAt = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const k = (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * k; } return prof[prof.length - 1][0]; };
  for (let y = prof[0][1] + step * 0.6; y < prof[prof.length - 1][1] - step * 0.3; y += step) { const r = rAt(y); const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, Math.max(0.0025, r * 0.035), 6, segs), ribMat); t.rotation.x = PI / 2; t.position.y = y; t.castShadow = true; g.add(t); }
  return g;
}
// branching antlers (merged tubes), grown from the origin upward
function antlers(mat, scale = 1, seed = 1) {
  const geos = [];
  const grow = (p, dir, len, rad, depth, s) => {
    const bend = new THREE.Vector3(hash(s * 1.3) - 0.5, 0.25, hash(s * 2.7) - 0.5).multiplyScalar(0.5 * len);
    const end = p.clone().addScaledVector(dir, len), mid = p.clone().lerp(end, 0.5).add(bend);
    const curve = new THREE.QuadraticBezierCurve3(p.clone(), mid, end);
    const tg = new THREE.TubeGeometry(curve, 10, rad, 8, false), pos = tg.attributes.position;
    // taper: shrink each ring toward the tip
    for (let i = 0; i < pos.count; i++) { const ring = Math.floor(i / 9), k = ring / 10; const c = curve.getPoint(Math.min(1, k)); const v = new THREE.Vector3().fromBufferAttribute(pos, i).sub(c).multiplyScalar(1 - 0.3 * k).add(c); pos.setXYZ(i, v.x, v.y, v.z); }
    geos.push(tg); geos.push(new THREE.SphereGeometry(rad * 0.56, 8, 6).translate(end.x, end.y, end.z));
    if (depth <= 0) return;
    const nd = curve.getTangent(1).normalize(), kids = depth > 2 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const side = new THREE.Vector3(Math.cos(s * 3 + k * 2.4), 0, Math.sin(s * 3 + k * 2.4));
      const d = nd.clone().multiplyScalar(0.7).add(side.multiplyScalar(0.75 + 0.3 * hash(s + k))).add(new THREE.Vector3(0, 0.35, 0)).normalize();
      if (k === 0) d.copy(nd).add(new THREE.Vector3(0, 0.2, 0)).normalize();
      grow(end, d, len * (0.68 + 0.15 * hash(s * 5 + k)), rad * 0.72, depth - 1, s * 3.1 + k + 1);
    }
  };
  const trunks = [[-0.9, 0.85, 0.15], [0.9, 0.85, -0.1], [-0.25, 1, -0.35], [0.3, 1, 0.3], [0, 1, 0.05]];
  trunks.forEach(([x, y, z], i) => grow(new THREE.Vector3(x * 0.03, 0, z * 0.03), new THREE.Vector3(x, y, z).normalize(), 0.3 * scale * (i < 2 ? 1.1 : 0.85), 0.05 * scale, 3, seed + i * 7.3));
  const m = new THREE.Mesh(mergeGeometries(geos.map((g) => g.index ? g.toNonIndexed() : g)), mat); m.castShadow = m.receiveShadow = true; return m;
}

// ---- the Lady (about 2.05 m to the crown of her head, antlers 0.8 m above). Root at the floor, facing +z.
export function lady() {
  const ivory = std(IVORY, { roughness: 0.5 }), rib = std('#d2c8b8', { roughness: 0.7 }), lace = std('#fbf7f0', { roughness: 0.8 }), black = std('#0c0a0a', { roughness: 0.25 });
  const L = { root: new THREE.Group() };
  const gown = ribbed([[0.0, 0.0], [0.47, 0.0], [0.48, 0.04], [0.4, 0.2], [0.31, 0.5], [0.25, 0.82], [0.2, 1.06], [0.18, 1.2], [0.0, 1.21]], ivory, rib, 0.105, 48);
  L.root.add(gown); L.gown = gown;
  const up = L.upper = new THREE.Group(); up.position.y = 1.18; L.root.add(up);
  up.add(ribbed([[0.0, 0.0], [0.19, 0.0], [0.2, 0.12], [0.18, 0.28], [0.13, 0.4], [0.07, 0.47], [0.0, 0.48]], ivory, rib, 0.09, 32));
  const col = ruffle(0.075, 0.03, 14, lace); col.position.y = 0.46; up.add(col);
  const neck = new THREE.Group(); neck.position.y = 0.47; up.add(neck); L.neck = neck;
  cyl(0.032, 0.04, 0.12, ivory, 0, 0.05, 0, neck, 12);
  const head = L.head = new THREE.Group(); head.position.y = 0.12; neck.add(head);
  const sk = mesh(new THREE.SphereGeometry(1, 28, 20), ivory, 0, 0.075, 0.005, head); sk.scale.set(0.068, 0.09, 0.075);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(1, 16, 12), black, s * 0.026, 0.062, 0.066, head); e.scale.set(0.011, 0.016, 0.006); e.rotation.y = s * 0.35; }
  const crown = L.crown = antlers(ivory, 1.0, 3); crown.position.y = 0.14; head.add(crown);
  // arms: shoulder pivot -> upper arm (0.42) -> elbow pivot -> forearm (0.38) -> cuff + hand
  L.arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.17, 0.4, 0); sh.rotation.order = 'ZXY'; up.add(sh);
    cyl(0.034, 0.03, 0.42, ivory, 0, -0.21, 0, sh, 12); mesh(new THREE.SphereGeometry(0.04, 12, 10), ivory, 0, 0, 0, sh);
    const el = new THREE.Group(); el.position.y = -0.42; el.rotation.order = 'XZY'; sh.add(el); mesh(new THREE.SphereGeometry(0.031, 10, 8), ivory, 0, 0, 0, el);
    cyl(0.03, 0.024, 0.38, ivory, 0, -0.19, 0, el, 12);
    const cuff = ruffle(0.034, 0.018, 10, lace); cuff.position.y = -0.33; el.add(cuff);
    const hand = new THREE.Group(); hand.position.y = -0.39; el.add(hand);
    const palm = mesh(new THREE.SphereGeometry(1, 12, 10), ivory, 0, -0.03, 0, hand); palm.scale.set(0.032, 0.045, 0.016);
    for (let f = 0; f < 3; f++) { const fg = cyl(0.008, 0.005, 0.07, ivory, (f - 1) * 0.017, -0.1, 0, hand, 8); fg.rotation.z = (f - 1) * 0.12; }
    const th = cyl(0.008, 0.005, 0.05, ivory, s * -0.03, -0.05, 0.012, hand, 8); th.rotation.z = s * 0.7;
    return { sh, el, hand, s };
  });
  L.setPose = (p) => {   // p: { arms: [[fwd, out, elbow], [..]], bend, headX, headY, headZ, twist }
    L.arms.forEach((a, i) => { const [f, o, e, tw = 0] = p.arms[i]; a.sh.rotation.set(-f, tw, a.s * o); a.el.rotation.set(-e, 0, 0); });
    up.rotation.set(p.bend || 0, p.twist || 0, p.lean || 0); head.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0);
  };
  L.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return L;
}

// ---- the husband: TINY (0.15 m), the same ivory as the tiles, lying face down, one clawed hand reaching out (-x)
export function husband(faceTex) {
  const ivory = std('#f2ebdf', { roughness: 0.5 }), rib = std('#d6ccbc', { roughness: 0.7 }), lace = std('#f8f3ea', { roughness: 0.8 }), claw = std('#2a2622', { roughness: 0.35 });
  const H = { root: new THREE.Group() };
  const body = ribbed([[0.0, 0.0], [0.024, 0.0], [0.03, 0.03], [0.028, 0.07], [0.02, 0.095], [0.0, 0.1]], ivory, rib, 0.012, 24);
  body.rotation.z = PI / 2; body.position.set(0.1, 0.024, 0); H.root.add(body);   // lying along x: feet at +x (0.1), shoulders at x = 0
  const col = ruffle(0.018, 0.008, 10, lace); col.rotation.set(0, 0, PI / 2); col.position.set(0.0, 0.024, 0); H.root.add(col);
  const head = H.head = new THREE.Group(); head.position.set(-0.012, 0.024, 0.012); H.root.add(head);
  const sk = mesh(new THREE.SphereGeometry(1, 24, 18), ivory, 0, 0, 0, head); sk.scale.set(0.02, 0.022, 0.021);
  // a little crown of three tines
  for (let k = -1; k <= 1; k++) { const tn = cyl(0.0035, 0.0015, 0.018, ivory, 0.0, 0.02, k * 0.008, head, 6); tn.rotation.x = k * 0.35; }
  // the face (an Alti meme face on a curved card that faces the camera side, +z)
  H.faceMat = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, toneMapped: true });
  const fc = new THREE.Mesh(new THREE.SphereGeometry(0.0212, 24, 16, PI / 2 - 0.85, 1.7, PI / 2 - 0.85, 1.7), H.faceMat); fc.renderOrder = 2; head.add(fc); H.face = fc;
  // the reaching arm and its clawed hand
  const arm = new THREE.Group(); arm.position.set(-0.004, 0.012, -0.016); arm.rotation.y = 0.12; H.root.add(arm);
  const ua = cyl(0.006, 0.0055, 0.05, ivory, -0.025, 0, 0, arm, 10); ua.rotation.z = PI / 2;
  const cuff = ruffle(0.007, 0.0035, 8, lace); cuff.rotation.set(0, 0, PI / 2); cuff.position.set(-0.048, 0, 0); arm.add(cuff);
  const hand = H.hand = new THREE.Group(); hand.position.set(-0.052, -0.004, 0); arm.add(hand);
  const palm = mesh(new THREE.SphereGeometry(1, 12, 10), ivory, -0.006, 0, 0, hand); palm.scale.set(0.01, 0.005, 0.009);
  H.claws = [];
  for (let f = 0; f < 4; f++) { const cg = new THREE.Group(); cg.position.set(-0.012, 0.0, (f - 1.5) * 0.0046); hand.add(cg); const c = cyl(0.0019, 0.0006, 0.028, claw, -0.014, 0, 0, cg, 6); c.rotation.z = PI / 2 + 0.06; H.claws.push(cg); }
  H.root.traverse((o) => { if (o.isMesh && o !== fc) { o.castShadow = o.receiveShadow = true; } });
  return H;
}
