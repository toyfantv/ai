// ep772 UNH-013 "Your Crush Sits Next to You at Lunch": the props, costumes and room shells built in code (everything named in
// the narration that is not a library model). Every animated value is a pure function of t (render workers run frame ranges in
// parallel). Units: built in metres inside wrap() (toaster769.js: an inner group scaled by S), positioned in scene units.
//   rooms: the lunch hall (high windows on the left wall), the corridor (lockers, clerestory windows), the gym dressed for prom
//   food: the lunch tray, crisp packets, a chip, a coin; the vending machine's interior (coils, shelf fronts, slot labels, LEDs)
//   costumes fitted to an avatar's own limbs: the wizard's robe and sleeves (+ hat, staff from Sketchfab), the plush bird mascot
//     suit and its separate head (a fixed grin), the marching band's shako; the prom gown
//   machines: the floor polisher (motor housing, pad, skirt, handle, grips, cable) and its wet mirror stripe
//   VFX helpers (vfxkit textures): light shafts, dust motes, confetti, mirror-ball light spots, fairy lights, staff sparkles
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, hash, wrap, canvasTex, softTex } from './toaster769.js';
import { vfxTex } from './unh770.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
const rbox = (w, h, d, r, mat, x, y, z, p) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, p);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };
function partBox(G) { const b = new THREE.Box3(); G.children.forEach((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); }); return b; }

// ---------------------------------------------------------------- textures
const noiseTex = (seed, base, amp, n = 2200, sz = 3) => canvasTex(256, 256, (c, w) => { c.fillStyle = base; c.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${hash(i + seed) > 0.5 ? '255,255,255' : '0,0,0'},${amp})`; c.fillRect(hash(i * 1.3 + seed) * w, hash(i * 2.7 + seed) * w, sz, sz); } });
// school vinyl floor: off-white and grey squares with a few accent ones, a faint scuffed sheen
export const vinylTex = () => rep(canvasTex(512, 512, (c, w) => { const n = 8, q = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + j) % 2, acc = hash(i * 7 + j * 13) > 0.9; c.fillStyle = acc ? '#7f9fb8' : a ? '#d8d4cb' : '#bdb8ad'; c.fillRect(i * q, j * q, q, q);
    for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${hash(k + i * 3 + j) > 0.5 ? 255 : 0},${hash(k + i * 3 + j) > 0.5 ? 255 : 0},${hash(k + i * 3 + j) > 0.5 ? 255 : 0},0.06)`; c.fillRect(i * q + hash(k * 3.1 + i) * q, j * q + hash(k * 5.3 + j) * q, 4, 4); } }
  c.strokeStyle = 'rgba(90,84,76,0.5)'; c.lineWidth = 2; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * q, 0); c.lineTo(i * q, w); c.stroke(); c.beginPath(); c.moveTo(0, i * q); c.lineTo(w, i * q); c.stroke(); } }), 1, 1);
// gym hardwood: maple strips with court lines in the director's own layout
export const mapleTex = () => canvasTex(1024, 1024, (c, w) => { const n = 32, q = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const o = (hash(i * 3.3) * 0.6 + j) * (w / 5); c.fillStyle = `hsl(${32 + hash(i + j * 7) * 6}, ${46 + hash(i * 2 + j) * 10}%, ${55 + hash(i * 5 + j * 3) * 12}%)`; c.fillRect(i * q, o, q - 1.5, w / 5 - 1.5);
    for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(90,50,20,0.07)'; c.fillRect(i * q + hash(k + i * 9 + j) * q, o + hash(k * 2.3 + j + i) * (w / 5), 1.5, 10 + hash(k) * 40); } } });
const plaster = (col) => noiseTex(3, col, 0.035, 3000, 2);

// ---------------------------------------------------------------- room shells (walls as boxes, so the sun casts real shadows)
// a room w x d x h metres, origin at floor centre; opening list per wall: { wall: 'L'|'R'|'B'|'F', a0, a1, y0, y1 } (a along the wall)
export function roomBoxes({ w, d, h, t = 0.25, wallMat, dadoMat, dadoH = 1.2, openings = [], ceilingMat, floorMat, floorRepeat = 1 }) {
  return wrap((m) => {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; m.add(fl);
    if (floorMat.map) { floorMat.map.repeat.set(w / floorRepeat, d / floorRepeat); }
    if (ceilingMat) { const ce = box(w + 2 * t, t, d + 2 * t, ceilingMat, 0, h + t / 2, 0, m); ce.receiveShadow = true; }
    const walls = { B: { len: w, pos: (a, y) => [a, y, -d / 2 - t / 2], rot: 0 }, F: { len: w, pos: (a, y) => [a, y, d / 2 + t / 2], rot: 0 },
      L: { len: d, pos: (a, y) => [-w / 2 - t / 2, y, a], rot: 1 }, R: { len: d, pos: (a, y) => [w / 2 + t / 2, y, a], rot: 1 } };
    for (const [k, W] of Object.entries(walls)) {
      const ops = openings.filter((o) => o.wall === k).sort((a, b) => a.a0 - b.a0);
      // split the wall into vertical strips between openings; each opening leaves a sill and a lintel
      const piece = (a0, a1, y0, y1) => { if (a1 - a0 < 1e-3 || y1 - y0 < 1e-3) return; const [x, y, z] = W.pos((a0 + a1) / 2, (y0 + y1) / 2);
        const sx = W.rot ? t : a1 - a0, sz = W.rot ? a1 - a0 : t;
        // lower dado and upper paint as separate boxes
        if (dadoMat && y0 < dadoH) { const yy = Math.min(y1, dadoH); const [x2, y2, z2] = W.pos((a0 + a1) / 2, (y0 + yy) / 2); box(sx, yy - y0, sz, dadoMat, x2, y2, z2, m); if (y1 > dadoH) { const [x3, y3, z3] = W.pos((a0 + a1) / 2, (dadoH + y1) / 2); box(sx, y1 - dadoH, sz, wallMat, x3, y3, z3, m); } }
        else box(sx, y1 - y0, sz, wallMat, x, y, z, m); };
      let a = -W.len / 2 - (W.rot ? 0 : t);
      for (const o of ops) { piece(a, o.a0, 0, h); piece(o.a0, o.a1, 0, o.y0); piece(o.a0, o.a1, o.y1, h); a = o.a1; }
      piece(a, W.len / 2 + (W.rot ? 0 : t), 0, h);
    }
  });
}
// a window frame (mullions, transoms, sill) in an opening; glass that does not cast shadows, faintly reflective
export function windowFrame(W, H, { cols = 3, rows = 2, depth = 0.12, frame = '#f2f2ee' } = {}) {
  return wrap((m) => { const f = std(frame, { roughness: 0.45 }), fw = 0.07;
    for (const y of [0, H]) box(W + fw, fw, depth, f, 0, y, 0, m);
    for (let i = 0; i <= cols; i++) box(fw * (i % cols ? 0.7 : 1), H, depth, f, -W / 2 + i * W / cols, H / 2, 0, m);
    for (let j = 1; j < rows; j++) box(W, fw * 0.7, depth * 0.8, f, 0, j * H / rows, 0, m);
    box(W + 0.16, 0.04, depth + 0.16, f, 0, -0.02, 0.06, m);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ color: '#dfeef6', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.2 }));
    gl.position.set(0, H / 2, 0); gl.castShadow = false; gl.receiveShadow = false; gl.userData.noAO = true; m.add(gl); });
}

// ---------------------------------------------------------------- the lunch tray
export function lunchTray({ tint = '#e8d9a8' } = {}) {
  return wrap((m) => {
    const tr = std(tint, { roughness: 0.42 }), W = 0.44, D = 0.32;
    rbox(W, 0.018, D, 0.008, tr, 0, 0.009, 0, m);
    for (const [x, z, w, d] of [[0, -D / 2 + 0.008, W, 0.016], [0, D / 2 - 0.008, W, 0.016], [-W / 2 + 0.008, 0, 0.016, D], [W / 2 - 0.008, 0, 0.016, D], [0.06, -0.035, 0.012, 0.22], [0.06, 0.06, 0.2, 0.012]]) rbox(w, 0.03, d, 0.004, tr, x, 0.022, z, m);
    // pizza slice, apple, milk carton, fries in a paper boat
    const crust = std('#d79a52', { roughness: 0.8 }), cheese = std('#ffcf4a', { roughness: 0.55 }), pep = std('#b5322a', { roughness: 0.6 });
    const sl = new THREE.Shape(); sl.moveTo(-0.075, -0.05); sl.lineTo(0.075, -0.05); sl.lineTo(0, 0.09); sl.closePath();
    const pz = mesh(new THREE.ExtrudeGeometry(sl, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), cheese, -0.11, 0.022, 0.0, m); pz.rotation.x = -Math.PI / 2;
    box(0.16, 0.02, 0.026, crust, -0.11, 0.032, 0.05, m);
    for (let i = 0; i < 3; i++) { const p = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 14), pep, -0.11 + (i - 1) * 0.03, 0.04, -0.01 - (i % 2) * 0.02, m); void p; }
    const ap = mesh(new THREE.SphereGeometry(0.038, 18, 14), std('#c8262e', { roughness: 0.3 }), 0.14, 0.056, 0.1, m); ap.scale.y = 0.92;
    mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 6), std('#5a3a1e'), 0.14, 0.098, 0.1, m);
    const mk = new THREE.Group(); mk.position.set(0.14, 0.018, -0.07); m.add(mk);
    const milkTex = canvasTex(128, 128, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.fillStyle = '#2b6fd6'; c.fillRect(0, w * 0.55, w, w * 0.45); c.fillStyle = '#fff'; c.font = FONT(900, 26); c.textAlign = 'center'; c.fillText('MILK', w / 2, w * 0.82); });
    box(0.06, 0.08, 0.06, std('#ffffff', { map: milkTex, roughness: 0.6 }), 0, 0.04, 0, mk);
    const roof = mesh(new THREE.CylinderGeometry(0.0, 0.043, 0.03, 4, 1), std('#2b6fd6', { roughness: 0.6 }), 0, 0.095, 0, mk); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.45);
    const fr = std('#f2c14e', { roughness: 0.7 });
    for (let i = 0; i < 9; i++) { const f = box(0.008, 0.008, 0.07, fr, 0.04 + (hash(i) - 0.5) * 0.04, 0.03 + hash(i + 2) * 0.012, 0.1 + (hash(i + 4) - 0.5) * 0.03, m); f.rotation.set(hash(i + 5) * 0.6, hash(i + 6) * 2, 0); }
  });
}

// ---------------------------------------------------------------- crisp packets (pillow bags with crimped ends and a printed face)
const BRANDS = [['#e83a3a', '#ffd23a', 'CRUNCH'], ['#2a8de8', '#ffffff', 'SALTY'], ['#21a35a', '#ffe9a8', 'CHIVE'], ['#7a3ae8', '#ffd23a', 'BBQ'], ['#ff8a1f', '#fff4dc', 'CHEESE'], ['#e8c21f', '#c2261f', 'PLAIN']];
const _ptex = new Map();
function packetTex(i) { if (!_ptex.has(i)) { const [bg, fg, word] = BRANDS[i % BRANDS.length]; _ptex.set(i, canvasTex(256, 320, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, bg); g.addColorStop(1, new THREE.Color(bg).multiplyScalar(0.7).getStyle()); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = fg; c.beginPath(); c.ellipse(w / 2, h * 0.62, w * 0.36, h * 0.2, -0.2, 0, 7); c.fill();
  c.fillStyle = '#f5d27a'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(w * (0.32 + 0.09 * k), h * (0.6 + 0.03 * Math.sin(k)), 26, 16, k, 0, 7); c.fill(); }
  c.fillStyle = fg; c.font = FONT(900, 50); c.textAlign = 'center'; c.fillText(word, w / 2, h * 0.3); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); })); }
  return _ptex.get(i); }
const _pgeo = (() => { let g = null; return () => { if (g) return g; g = new THREE.BoxGeometry(0.15, 0.2, 0.06, 10, 12, 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.075, y = p.getY(i) / 0.1, z = p.getZ(i); const k = (1 - Math.pow(Math.abs(y), 5)) * (1 - Math.pow(Math.abs(x), 8)); p.setZ(i, z * Math.max(0.05, k)); p.setX(i, p.getX(i) * (1 - 0.06 * Math.pow(Math.abs(y), 3))); }
  g.computeVertexNormals(); return g; }; })();
export function crispPacket(i = 0, s = 1) {
  return wrap((m) => { const mat = new THREE.MeshPhysicalMaterial({ map: packetTex(i), roughness: 0.28, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const b = mesh(_pgeo(), mat, 0, 0.1 * s, 0, m); b.scale.setScalar(s);
    const cr = std(BRANDS[i % BRANDS.length][0], { roughness: 0.35, metalness: 0.3 }); for (const y of [-1, 1]) box(0.15 * s, 0.014 * s, 0.006 * s, cr, 0, 0.1 * s + y * 0.1 * s, 0, m); });
}
export function chip() { return wrap((m) => { const g = new THREE.SphereGeometry(0.028, 16, 8, 0, Math.PI * 2, 0, 0.5); const c = mesh(g, std('#f0c45a', { roughness: 0.6, side: THREE.DoubleSide }), 0, -0.024, 0, m); c.scale.set(1, 0.5, 0.8); }); }
export function coin() { return wrap((m) => { const c = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.0025, 24), std('#e8c25a', { metalness: 1, roughness: 0.25 }), 0, 0, 0, m); c.rotation.x = Math.PI / 2; }); }

// ---------------------------------------------------------------- the vending machine's interior (fills the Sketchfab cabinet)
// a grid of shelves (rows A..E from the top), each with spiral coils and packets in front; row B, columns 3-5 left empty for the
// lead (slot B4 between crisps). The interior box is ix0..ix1, iy0..iy1, iz0..iz1 in metres (the cabinet's own frame).
export function vendInterior({ x0, x1, y0, y1, z0, z1, rows = 5, cols = 6, gap = [] }) {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
  const back = std('#20242c', { roughness: 0.5, metalness: 0.4 }), shelf = std('#c9ced6', { roughness: 0.35, metalness: 0.8 }), coilM = std('#d8dde4', { roughness: 0.25, metalness: 1 });
  box(x1 - x0, y1 - y0, 0.01, back, (x0 + x1) / 2, (y0 + y1) / 2, z0 + 0.005, inner);
  for (const x of [x0, x1]) box(0.01, y1 - y0, z1 - z0, back, x, (y0 + y1) / 2, (z0 + z1) / 2, inner);
  const rh = (y1 - y0) / rows, cw = (x1 - x0) / cols, labelM = std('#101418', { roughness: 0.5 });
  const coils = [], slots = {};
  for (let r = 0; r < rows; r++) {
    const yb = y1 - (r + 1) * rh, row = 'ABCDE'[r];
    box(x1 - x0, 0.012, z1 - z0, shelf, (x0 + x1) / 2, yb + 0.006, (z0 + z1) / 2, inner);
    // price rail across the shelf front with slot labels
    const rail = box(x1 - x0, 0.035, 0.01, labelM, (x0 + x1) / 2, yb - 0.012, z1 - 0.005, inner);
    void rail;
    for (let c = 0; c < cols; c++) {
      const id = row + (c + 1), x = x0 + (c + 0.5) * cw; slots[id] = { p: v3(x, yb + 0.012, (z0 + z1) / 2), coil: null };
      const lt = canvasTex(64, 32, (cx, w, h) => { cx.fillStyle = '#101418'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#ffe36a'; cx.font = FONT(900, 22); cx.textAlign = 'center'; cx.fillText(id, w / 2, 24); });
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.03), new THREE.MeshBasicMaterial({ map: lt, toneMapped: false })); lab.position.set(x, yb - 0.012, z1 + 0.001); inner.add(lab);
      // the coil: a helix from the back to the front, centred on its own axis (rotation.z turns it)
      const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 7; pts.push(v3(Math.cos(a) * cw * 0.32, Math.sin(a) * cw * 0.32, lerp(z0 + 0.02, z1 - 0.02, i / 120))); }
      const coil = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.004, 6), coilM, x, yb + 0.012 + cw * 0.32, 0, inner); coil.castShadow = false; coils.push(coil); slots[id].coil = coil;
      if (gap.includes(id)) continue;
      for (let k = 0; k < 3; k++) { const p = crispPacket(c + r * 2, Math.min(0.9, cw / 0.17)); p.scale.setScalar(1 / S); p.position.set(x, yb + 0.014, z1 - 0.06 - k * (z1 - z0) / 3.4); p.rotation.set(-0.12, (hash(r * 9 + c + k) - 0.5) * 0.15, 0); inner.add(p); }
    }
    // an LED strip under each shelf (lights the row below)
    const led = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.02, 0.006, 0.012), new THREE.MeshBasicMaterial({ color: hdr('#eaf6ff', 2.2), toneMapped: false })); led.position.set((x0 + x1) / 2, yb - 0.006, z1 - 0.03); inner.add(led);
  }
  g.userData = { coils, slots, rh, cw };
  return g;
}

// ---------------------------------------------------------------- costumes on an avatar's own limbs
const add = (G, o, list) => { G.add(o); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); list.push(o); return o; };
const starTex = (bg, fg) => canvasTex(512, 512, (c, w) => { c.fillStyle = bg; c.fillRect(0, 0, w, w); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,0.03)`; c.fillRect(hash(i) * w, hash(i + 1) * w, 3, 3); }
  c.fillStyle = fg; for (let i = 0; i < 26; i++) { const x = hash(i * 3.3) * w, y = hash(i * 7.1) * w, R = 10 + hash(i) * 12; if (i % 5 === 0) { c.beginPath(); c.arc(x, y, R * 1.2, 0, 7); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(x + R * 0.6, y - R * 0.3, R * 1.1, 0, 7); c.fill(); c.fillStyle = fg; }
    else { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? R * 0.42 : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } } });
export const WIZ_CLOTH = () => { const t = rep(starTex('#2b1f6b', '#f2c94c'), 2, 2); return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.62, sheen: 0.8, sheenColor: new THREE.Color('#8a7ae0'), sheenRoughness: 0.5, side: THREE.DoubleSide }); };
// the wizard's robe: a floor-length bell from the shoulders, a gold-trimmed collar, wide sleeves over the arms, a rope belt, a
// leather coin purse on the hip. The avatar's legs are hidden (the robe reaches the floor); its torso shows only at the collar.
export function wizardRobe(c) {
  const cloth = WIZ_CLOTH(), gold = std('#e2b448', { metalness: 0.9, roughness: 0.3 }), rope = std('#c9a25a', { roughness: 0.8 }), leather = std('#6b3f22', { roughness: 0.6 });
  const out = [];
  { const G = c.torso, b = partBox(G), hgt = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hw = (b.max.x - b.min.x) / 2, hd = (b.max.z - b.min.z) / 2;
    const floor = -c.root.userData.torsoY;   // torso-local y of the floor (set by the director)
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24, y = lerp(b.max.y + hgt * 0.02, floor + 0.01, k); pts.push(new THREE.Vector2(lerp(1.02, 1.75, Math.pow(k, 1.6)) + 0.05 * Math.sin(k * 9), y)); }
    pts.reverse();
    const robe = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), cloth); robe.scale.set(hw * 1.08, 1, hd * 1.25); robe.position.set(cx, 0, cz); add(G, robe, out);
    const col = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 10, 36), gold); col.rotation.x = Math.PI / 2; col.scale.set(hw * 0.82, hd * 1.02, hw * 0.6); col.position.set(cx, b.max.y + hgt * 0.01, cz); add(G, col, out);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 48), gold); hem.rotation.x = Math.PI / 2; hem.scale.set(hw * 1.08 * 1.78, hd * 1.25 * 1.78, 1); hem.position.set(cx, floor + 0.05 * hgt, cz); add(G, hem, out);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 36), rope); belt.rotation.x = Math.PI / 2; belt.scale.set(hw * 1.14, hd * 1.36, hw); belt.position.set(cx, b.min.y + hgt * 0.38, cz); add(G, belt, out);
    // the coin purse on the belt (a drawstring pouch with a gold coin peeking out)
    const pu = new THREE.Group(); pu.position.set(cx + hw * 0.95 * (c.sx || 1), b.min.y + hgt * 0.26, cz + hd * 0.55); add(G, pu, out);
    const pg = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pg.push(new THREE.Vector2(Math.sin(Math.PI * Math.min(1, k * 1.15)) * hgt * 0.13 + 0.002, -k * hgt * 0.28)); }
    mesh(new THREE.LatheGeometry(pg, 18), leather, 0, 0, 0, pu);
    mesh(new THREE.TorusGeometry(hgt * 0.035, hgt * 0.01, 6, 14), rope, 0, -hgt * 0.02, 0, pu).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(hgt * 0.04, hgt * 0.04, hgt * 0.01, 16), gold, hgt * 0.01, hgt * 0.01, 0, pu).rotation.z = 0.5;
  }
  c.arms.forEach((G, i) => { const b = partBox(G), hgt = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.6, hgt * 1.02, 18, 1, true), cloth); sl.position.set(cx, (b.min.y + b.max.y) / 2, cz); add(G, sl, out);
    const F = c.elbow[i], fb = partBox(F), fh = fb.max.y - fb.min.y, fw = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(fw * 0.56, fw * 0.74, fh * 1.22, 20, 1, true), cloth); bell.position.set((fb.min.x + fb.max.x) / 2, fb.max.y - fh * 0.6, (fb.min.z + fb.max.z) / 2); add(F, bell, out);
    // (no cuff ring: seen end-on it reads as a hoop)
  });
  return out;
}
// the plush bird mascot suit: a round yellow body (a cream belly patch), fluffy wing sleeves with a fringe of feathers, orange
// tights and big three-toed feet. Fur: a noise bump and sheen. The head is separate (birdHead).
const furTex = noiseTex(11, '#808080', 0.22, 9000, 2);
export function mascotSuit(c) {
  const fur = new THREE.MeshPhysicalMaterial({ color: '#ffcf2e', roughness: 0.95, bumpMap: furTex, bumpScale: 2.5, sheen: 1, sheenColor: new THREE.Color('#fff2a8'), sheenRoughness: 0.4 });
  const belly = new THREE.MeshPhysicalMaterial({ color: '#fff3cf', roughness: 0.95, bumpMap: furTex, bumpScale: 2, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5 });
  const orange = std('#ff7a1a', { roughness: 0.55 }), feather = new THREE.MeshPhysicalMaterial({ color: '#ffb81e', roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#ffe08a'), side: THREE.DoubleSide });
  const out = [];
  { const G = c.torso, b = partBox(G), hgt = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hw = (b.max.x - b.min.x) / 2, hd = (b.max.z - b.min.z) / 2;
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), fur); body.scale.set(hw * 1.5, hgt * 0.78, hd * 2.0); body.position.set(cx, b.min.y + hgt * 0.45, cz); add(G, body, out);
    const bel = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20, -0.9, 1.8, 0.5, 2.1), belly); bel.scale.set(hw * 1.53, hgt * 0.78 * 1.01, hd * 2.04); bel.rotation.y = Math.PI / 2; bel.position.copy(body.position); add(G, bel, out);
    const tail = new THREE.Group(); tail.position.set(cx, b.min.y + hgt * 0.15, cz - hd * 1.9); add(G, tail, out);
    for (let i = 0; i < 5; i++) { const f = mesh(new THREE.ConeGeometry(hgt * 0.06, hgt * 0.36, 8), feather, (i - 2) * hgt * 0.05, 0, 0, tail); f.rotation.set(-1.9, 0, (i - 2) * 0.3); }
    c.root.userData.suitBody = body; }
  c.arms.forEach((G, i) => { const b = partBox(G), hgt = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.78, w * 0.72, hgt * 1.02, 18), fur); sl.position.set(cx, (b.min.y + b.max.y) / 2, cz); add(G, sl, out);
    const F = c.elbow[i], fb = partBox(F), fh = fb.max.y - fb.min.y, fw = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z), fx = (fb.min.x + fb.max.x) / 2, fz = (fb.min.z + fb.max.z) / 2;
    const fs = new THREE.Mesh(new THREE.CylinderGeometry(fw * 0.74, fw * 0.66, fh * 0.98, 18), fur); fs.position.set(fx, (fb.min.y + fb.max.y) / 2, fz); add(F, fs, out);
    // the wing fringe: feathers hanging off the back edge of the sleeve
    const out1 = Math.sign(G.position.x) || (i ? -1 : 1);
    for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(fw * 0.22, fh * 0.55, 6), feather); f.position.set(fx + out1 * fw * 0.5, fb.max.y - fh * (0.15 + k * 0.15), fz - fw * 0.25); f.rotation.set(Math.PI, 0, out1 * 0.5); add(F, f, out); }
    const mit = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), fur); mit.scale.set(fw * 0.62, fh * 0.2, fw * 0.62); mit.position.set(fx, fb.min.y + fh * 0.08, fz); add(F, mit, out);
  });
  c.legs.forEach((G, i) => { const b = partBox(G), hgt = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.56, hgt * 1.0, 16), orange); th.position.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2); add(G, th, out);
    const F = c.knee[i], fb = partBox(F), fh = fb.max.y - fb.min.y, fw = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z), fx = (fb.min.x + fb.max.x) / 2, fz = (fb.min.z + fb.max.z) / 2;
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(fw * 0.58, fw * 0.6, fh * 0.9, 16), orange); sh.position.set(fx, (fb.min.y + fb.max.y) / 2 + fh * 0.05, fz); add(F, sh, out);
    const foot = new THREE.Group(); foot.position.set(fx, fb.min.y + fh * 0.03, fz + fw * 0.25); add(F, foot, out);
    for (let k = -1; k <= 1; k++) { const toe = new THREE.Mesh(new THREE.CapsuleGeometry(fw * 0.16, fw * 1.0, 6, 10), orange); toe.rotation.set(Math.PI / 2, 0, 0); toe.rotation.y = k * 0.45; toe.position.set(k * fw * 0.32, fw * 0.12, fw * 0.6); foot.add(toe); toe.castShadow = true; }
    const pad = new THREE.Mesh(new THREE.SphereGeometry(fw * 0.55, 14, 10), orange); pad.scale.set(1, 0.5, 1.1); pad.position.set(0, fw * 0.15, 0); foot.add(pad); pad.castShadow = true;
  });
  return out;
}
// the bird head: a big round plush head (open at the neck), huge glossy eyes, an orange beak set in a fixed wide grin with a pink
// tongue, a crest of three feathers. r = head radius in metres. The group's origin is the neck opening; +z is its front.
export function birdHead(r = 0.36) {
  return wrap((m) => {
    const fur = new THREE.MeshPhysicalMaterial({ color: '#ffcf2e', roughness: 0.95, bumpMap: furTex, bumpScale: 2.5, sheen: 1, sheenColor: new THREE.Color('#fff2a8'), sheenRoughness: 0.4, side: THREE.DoubleSide });
    const head = mesh(new THREE.SphereGeometry(r, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.86), fur, 0, r * 0.92, 0, m);
    const inside = mesh(new THREE.CircleGeometry(r * 0.48, 24), std('#1a1410', { roughness: 1 }), 0, r * 0.92 - r * Math.cos(Math.PI * 0.86) * 0.98, 0, m); inside.rotation.x = Math.PI / 2; inside.position.y = r * 0.92 + r * Math.cos(Math.PI * 0.86) + 0.004;
    const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, clearcoat: 1 }), black = new THREE.MeshPhysicalMaterial({ color: '#111216', roughness: 0.05, clearcoat: 1 });
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(r * 0.3, 28, 20), white, s * r * 0.34, r * 1.12, r * 0.76, m); e.scale.set(1, 1.15, 0.6);
      const p = mesh(new THREE.SphereGeometry(r * 0.15, 20, 14), black, s * r * 0.3, r * 1.1, r * 0.92, m); p.scale.set(1, 1.15, 0.5);
      mesh(new THREE.SphereGeometry(r * 0.045, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), s * r * 0.26, r * 1.17, r * 0.98, m);
      const brow = mesh(new THREE.CapsuleGeometry(r * 0.03, r * 0.2, 4, 8), std('#5a3a10'), s * r * 0.34, r * 1.5, r * 0.8, m); brow.rotation.z = Math.PI / 2 + s * 0.25; }
    // the beak: upper and lower halves of a flattened cone, open in a grin; the mouth inside, a tongue
    const beakM = std('#ff8a1a', { roughness: 0.35 }), mouth = std('#5a1622', { roughness: 0.8 }), tongue = std('#ff6f8e', { roughness: 0.5 });
    const up = mesh(new THREE.ConeGeometry(r * 0.32, r * 0.55, 32, 1, false, -Math.PI / 2, Math.PI), beakM, 0, r * 0.84, r * 0.95, m); up.rotation.set(Math.PI / 2, 0, Math.PI); up.scale.set(1.5, 1, 0.55);
    const lo = mesh(new THREE.ConeGeometry(r * 0.28, r * 0.45, 32, 1, false, Math.PI / 2, Math.PI), beakM, 0, r * 0.74, r * 0.92, m); lo.rotation.set(Math.PI / 2 - 0.35, 0, Math.PI); lo.scale.set(1.5, 1, 0.5);
    const mo = mesh(new THREE.SphereGeometry(r * 0.3, 20, 12), mouth, 0, r * 0.79, r * 0.82, m); mo.scale.set(1.35, 0.35, 0.4);
    mesh(new THREE.SphereGeometry(r * 0.12, 16, 10), tongue, 0, r * 0.76, r * 0.98, m).scale.set(1.3, 0.4, 0.7);
    // grin corners: the beak's edges curl up at the sides
    for (const s of [-1, 1]) { const cn = mesh(new THREE.TorusGeometry(r * 0.08, r * 0.03, 8, 16, Math.PI * 0.7), beakM, s * r * 0.43, r * 0.86, r * 0.75, m); cn.rotation.set(0, s * 0.6, s > 0 ? 0.4 : Math.PI - 0.4); }
    // cheeks and the crest
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(r * 0.1, 12, 10), std('#ff8fa0', { roughness: 0.9 }), s * r * 0.62, r * 0.88, r * 0.62, m).scale.set(1, 0.6, 0.4);
    const fea = new THREE.MeshPhysicalMaterial({ color: '#ff9b1e', roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#ffe08a') });
    for (let k = -1; k <= 1; k++) { const f = mesh(new THREE.ConeGeometry(r * 0.09, r * 0.6, 10), fea, k * r * 0.12, r * 1.95, -r * 0.05, m); f.rotation.set(-0.25, 0, k * 0.4); }
  });
}
// the marching band's shako: a tall cylinder with a gloss visor, a gold plate, chin strap and a white plume
export function shako(r = 0.15, h = 0.24, col = '#1b2550') {
  return wrap((m) => { const hat = std(col, { roughness: 0.5 }), gold = std('#e8c04a', { metalness: 1, roughness: 0.25 }), vis = new THREE.MeshPhysicalMaterial({ color: '#0c0c10', roughness: 0.1, clearcoat: 1 });
    mesh(new THREE.CylinderGeometry(r * 1.06, r, h, 28), hat, 0, h / 2, 0, m);
    mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.012, 28), gold, 0, h, 0, m); mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.02, 28), gold, 0, 0.012, 0, m);
    const v = mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.008, 28, 1, false, -Math.PI / 2, Math.PI), vis, 0, 0.005, r * 0.4, m); v.rotation.x = 0.2; v.scale.z = 1.2;
    const pl = mesh(new THREE.CircleGeometry(r * 0.42, 6), gold, 0, h * 0.55, r * 1.04, m); pl.rotation.z = Math.PI / 6;
    const plume = mesh(new THREE.SphereGeometry(r * 0.38, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), 0, h + r * 0.75, r * 0.2, m); plume.scale.set(0.6, 1.6, 0.6);
    mesh(new THREE.TorusGeometry(r * 1.0, 0.006, 6, 24, Math.PI), gold, 0, -0.02, 0, m).rotation.set(Math.PI / 2 + 0.6, 0, 0); });
}
// the prom gown: a fitted satin bodice over the avatar's own top, a full floor-length skirt with a sash and a bow; sleeves stay
// the avatar's own (modest). waistY, floor are torso-local.
export function promGown(c, { col = '#d98ac8', sash = '#f6e7a2' } = {}) {
  const satin = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color('#ffe8f6'), sheenRoughness: 0.3, clearcoat: 0.2, side: THREE.DoubleSide });
  const out = [], G = c.torso, b = partBox(G), hgt = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hw = (b.max.x - b.min.x) / 2, hd = (b.max.z - b.min.z) / 2;
  const floor = -c.root.userData.torsoY, waist = b.min.y + hgt * 0.42;
  const pts = []; for (let i = 0; i <= 28; i++) { const k = i / 28, y = lerp(waist, floor + 0.012, k); pts.push(new THREE.Vector2(lerp(1.06, 2.5, Math.pow(k, 1.35)) + 0.04 * Math.sin(k * 14), y)); } pts.reverse();
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), satin); skirt.scale.set(hw * 1.05, 1, hd * 1.3); skirt.position.set(cx, 0, cz); add(G, skirt, out);
  const bod = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.0, 1, 32, 1, true), satin); bod.scale.set(hw * 1.07, hgt * 0.5, hd * 1.22); bod.position.set(cx, waist + hgt * 0.25, cz); add(G, bod, out);
  const sa = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 40), std(sash, { roughness: 0.4 })); sa.rotation.x = Math.PI / 2; sa.scale.set(hw * 1.12, hd * 1.32, hw); sa.position.set(cx, waist + hgt * 0.02, cz); add(G, sa, out);
  const bow = new THREE.Group(); bow.position.set(cx, waist + hgt * 0.02, cz - hd * 1.35); add(G, bow, out);
  for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(hgt * 0.09, 14, 10), std(sash, { roughness: 0.4 }), s * hgt * 0.1, 0, 0, bow); l.scale.set(1.4, 0.8, 0.35); }
  return out;
}

// ---------------------------------------------------------------- the conductor's podium, the polisher, balloons, lights
export function podium() { return wrap((m) => { const wood = std('#7a4a26', { roughness: 0.55 }), trim = std('#e8c04a', { metalness: 0.9, roughness: 0.3 }), red = std('#b3202c', { roughness: 0.8 });
  rbox(1.1, 0.4, 1.1, 0.02, wood, 0, 0.2, 0, m); box(1.12, 0.03, 1.12, red, 0, 0.415, 0, m); box(0.7, 0.2, 0.4, wood, 0, 0.1, 0.72, m);
  for (const x of [-0.5, 0.5]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 10), trim, x, 0.85, -0.5, m);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 10), trim, 0, 1.3, -0.5, m).rotation.z = Math.PI / 2;
  box(1.1, 0.06, 0.01, trim, 0, 0.36, 0.556, m); }); }
export function polisher() {
  return wrap((m) => {
    const body = std('#2f5fa8', { roughness: 0.32, metalness: 0.2 }), dark = std('#22262c', { roughness: 0.6 }), chrome = std('#dfe4ea', { metalness: 1, roughness: 0.18 }), rubber = std('#141518', { roughness: 0.9 }), red = std('#d23a2a', { roughness: 0.4 });
    // the head: a skirt over the pad driver, the motor housing on top, a badge
    mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.06, 40), rubber, 0, 0.05, 0, m);
    mesh(new THREE.CylinderGeometry(0.255, 0.27, 0.1, 40), body, 0, 0.12, 0, m);
    mesh(new THREE.TorusGeometry(0.262, 0.012, 8, 40), chrome, 0, 0.17, 0, m).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.18, 32), body, -0.02, 0.26, 0, m);
    mesh(new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), body, -0.02, 0.35, 0, m);
    for (let i = 0; i < 8; i++) { const v = box(0.012, 0.11, 0.04, dark, -0.02 + Math.cos(i * 0.8) * 0.165, 0.26, Math.sin(i * 0.8) * 0.165, m); v.rotation.y = -i * 0.8; }
    const pad = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 40), std('#c23a3a', { roughness: 0.95 }), 0, 0.012, 0, m); m.userData.pad = pad;
    // the yoke and the handle tube rising back toward the rider (who stands on a deck behind the head, facing +x), the bar with
    // two grips and levers, the switch box; the deck on two small wheels
    const yoke = new THREE.Group(); yoke.position.set(-0.1, 0.2, 0); m.add(yoke);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 10), chrome, -0.05, 0.05, s * 0.12, yoke).rotation.z = 0.8;
    const hp = [v3(-0.1, 0.26, 0), v3(-0.22, 0.6, 0), v3(-0.36, 0.98, 0)];
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 20, 0.02, 10), chrome, 0, 0, 0, m);
    const bar = new THREE.Group(); bar.position.set(-0.37, 1.0, 0); m.add(bar); m.userData.bar = bar;
    mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 12), chrome, 0, 0, 0, bar).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 14), rubber, 0, 0, s * 0.24, bar).rotation.x = Math.PI / 2; const lv = box(0.012, 0.09, 0.012, red, -0.045, -0.04, s * 0.22, bar); lv.rotation.z = 0.3; }
    rbox(0.1, 0.07, 0.12, 0.01, dark, 0.02, 0.02, 0, bar);
    rbox(0.46, 0.04, 0.38, 0.012, std('#2a2d33', { roughness: 0.8 }), -0.66, 0.1, 0, m);
    box(0.36, 0.012, 0.3, std('#111214', { roughness: 1 }), -0.66, 0.124, 0, m);
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), chrome, -0.32, 0.12, 0, m).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 18), rubber, -0.82, 0.05, s * 0.16, m); w.rotation.x = Math.PI / 2; }
    m.userData.deckY = 0.126;
    const cab = []; for (let i = 0; i <= 16; i++) { const k = i / 16; cab.push(v3(-0.2 - 0.1 * k + 0.07 * Math.sin(k * 6.283), 0.36 + 0.5 * k, 0.07 * Math.cos(k * 6.283))); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cab), 40, 0.008, 6), std('#e8a21a', { roughness: 0.5 }), 0, 0, 0, m);
    const badge = canvasTex(128, 48, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5fa8'; c.font = FONT(900, 28); c.textAlign = 'center'; c.fillText('SHINE', w / 2, 34); });
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), std('#ffffff', { map: badge, roughness: 0.4 })); bd.position.set(0.135, 0.27, 0); bd.rotation.y = Math.PI / 2; m.add(bd);
  });
}
// the wet mirror stripe the polisher leaves: a long strip on the floor, glossy, its length set per frame (metres)
export function wetStripe(width = 0.55) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#cfd8e0', roughness: 0.02, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.0, transparent: true, opacity: 0.55, envMapIntensity: 2.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat); m.rotation.x = -Math.PI / 2; m.userData.noAO = true; m.castShadow = false; m.receiveShadow = true; g.add(m); g.userData.noAO = true;
  // from, to: world points on the floor; the stripe runs from -> to
  g.userData.set = (from, to) => { const d = to.clone().sub(from), len = Math.max(0.001, Math.hypot(d.x, d.z)); g.position.copy(from); g.position.y += 0.004 * S; g.rotation.set(0, Math.atan2(-d.x, -d.z), 0); m.scale.set(width * S, len, 1); };
  return g;
}
const BAL = ['#ff6fae', '#c58cff', '#ffd86a', '#ffffff', '#7fd6ff'];
export function balloon(col, s = 1) { return wrap((m) => { const mat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3 });
  const b = mesh(new THREE.SphereGeometry(0.15 * s, 24, 18), mat, 0, 0, 0, m); b.scale.set(1, 1.18, 1); mesh(new THREE.ConeGeometry(0.02 * s, 0.03 * s, 8), mat, 0, -0.18 * s, 0, m).rotation.x = Math.PI; }); }
// a balloon arch: n balloons on a semicircle of radius R metres, colours cycling, in clusters of three
export function balloonArch(R = 2.2, n = 40) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = Math.PI * i / (n - 1); for (let k = 0; k < 3; k++) { const b = balloon(BAL[(i + k) % BAL.length], 0.9 + 0.25 * hash(i * 3 + k)); b.position.set(Math.cos(a) * R * S + (k - 1) * 0.12 * S * Math.sin(a), Math.sin(a) * R * S + (hash(i + k * 7) - 0.5) * 0.15 * S, (k - 1) * 0.12 * S); g.add(b); } } return g; }
// fairy lights: warm bulbs along catenary strings between pairs of points (world), instanced, twinkling per bulb
export function fairyLights(spans, per = 40) {
  const n = spans.length * per, geo = new THREE.SphereGeometry(0.025 * S, 8, 6), mat = new THREE.MeshBasicMaterial({ color: hdr('#ffd9a0', 3.0), toneMapped: false });
  const inst = new THREE.InstancedMesh(geo, mat, n), wireM = new THREE.LineBasicMaterial({ color: '#2a2018' }), g = new THREE.Group(); g.add(inst); inst.userData.noAO = true; inst.castShadow = false;
  const M = new THREE.Matrix4(), cols = [];
  spans.forEach(([a, b, sag], j) => { const pts = []; for (let i = 0; i < per; i++) { const k = (i + 0.5) / per, p = a.clone().lerp(b, k); p.y -= Math.sin(Math.PI * k) * sag * S; pts.push(p); M.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(j * per + i, M); cols.push(j * per + i); }
    const lp = []; for (let i = 0; i <= 30; i++) { const k = i / 30, p = a.clone().lerp(b, k); p.y -= Math.sin(Math.PI * k) * sag * S; lp.push(p); } g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lp), wireM)); });
  inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  g.update = (t) => { const c = new THREE.Color(); for (let i = 0; i < n; i++) { const k = 0.6 + 0.4 * Math.sin(t * (1.5 + hash(i) * 3) + hash(i + 3) * 6); c.setRGB(k, k * (0.85 + 0.15 * hash(i + 1)), k * 0.75); inst.setColorAt(i, c); } inst.instanceColor.needsUpdate = true; };
  return g;
}
// light shafts: a soft additive slab along a direction (sun through a window, a floodlight cone); noise-broken, fading along its length
export function shaft({ w = 1, h = 2, len = 8, col = '#fff1d6', k = 0.25, cone = 0 } = {}) {
  const geo = cone ? new THREE.CylinderGeometry(w * 0.05, w, len, 32, 1, true).translate(0, -len / 2, 0) : new THREE.BoxGeometry(w, h, len).translate(0, 0, -len / 2);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uCol: { value: hdr(col, 1) }, uK: { value: k }, uT: { value: 0 }, uLen: { value: len }, uCone: { value: cone } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uK, uT, uLen, uCone;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float along = uCone > 0.5 ? clamp(-vP.y / uLen, 0.0, 1.0) : clamp(-vP.z / uLen, 0.0, 1.0);
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);
        float n = vn(vec2(vP.x * 0.9 + uT * 0.15, (uCone > 0.5 ? vP.y : vP.z) * 0.25)) * 0.6 + vn(vec2(vP.x * 3.1, vP.y * 2.7 + uT * 0.3)) * 0.4;
        float a = uK * edge * (1.0 - along) * (0.55 + 0.6 * n) * smoothstep(0.0, 0.08, along);
        gl_FragColor = vec4(uCol * a, a); }` });
  const m = new THREE.Mesh(geo, mat); m.userData.noAO = true; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 5; return m;
}
// dust motes drifting in a box (world centre, size metres), lit only where a shaft is (the caller sets the box on the shaft)
export function motes(n = 120, col = '#fff4dc') {
  const g = new THREE.Group(); g.userData.noAO = true; const tx = vfxTex();
  const ss = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr(col, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); g.add(s); return s; }); void tx;
  g.update = (t, c, size, k = 1) => { ss.forEach((s, i) => { const x = (hash(i) - 0.5) * size.x + Math.sin(t * 0.3 + i) * 0.1, y = ((hash(i + 1) + t * 0.02 * (0.5 + hash(i + 2))) % 1 - 0.5) * size.y, z = (hash(i + 3) - 0.5) * size.z + Math.cos(t * 0.27 + i * 1.3) * 0.1;
    s.position.set(c.x + x * S, c.y + y * S, c.z + z * S); s.scale.setScalar((0.012 + 0.018 * hash(i + 4)) * S); s.material.opacity = k * (0.35 + 0.65 * Math.abs(Math.sin(t * (0.7 + hash(i + 5)) + i))); }); };
  return g;
}
// confetti: tumbling paper squares falling from a disc of radius R metres above c, from t0 (instanced, pure in t)
export function confetti(n = 360) {
  const cols = ['#ff4f8a', '#ffd23a', '#3ad0ff', '#7dff8a', '#c58cff', '#ffffff', '#ff8a3a'];
  const geo = new THREE.PlaneGeometry(0.03 * S, 0.045 * S), mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 });
  const inst = new THREE.InstancedMesh(geo, mat, n); inst.userData.noAO = true; inst.castShadow = false; inst.frustumCulled = false;
  const c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(cols[i % cols.length]); inst.setColorAt(i, c); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = v3(), one = v3(1, 1, 1);
  inst.update = (t, t0, ctr, R = 4, H = 5, floorY = 0) => { const r = t - t0; inst.visible = r > 0; if (!inst.visible) return;
    for (let i = 0; i < n; i++) { const a = hash(i) * 6.283, rr = Math.sqrt(hash(i + 1)) * R, start = hash(i + 2) * 1.2, rt = Math.max(0, r - start * 0.6), fall = 0.9 + 0.5 * hash(i + 3);
      const y = Math.max(floorY + 0.003, H + hash(i + 4) * 1.5 - rt * fall), sway = Math.sin(rt * (2 + hash(i + 5) * 2) + i) * 0.25;
      p.set(ctr.x + (Math.cos(a) * rr + sway) * S, ctr.y + y * S, ctr.z + (Math.sin(a) * rr + sway * 0.6) * S);
      e.set(rt * (3 + hash(i + 6) * 6) + i, rt * (2 + hash(i + 7) * 4), rt * 5 * hash(i + 8)); if (y <= floorY + 0.004) e.set(-Math.PI / 2, hash(i) * 6, 0);
      M.compose(p, q.setFromEuler(e), one); inst.setMatrixAt(i, M); }
    inst.instanceMatrix.needsUpdate = true; };
  return inst;
}
// mirror-ball light spots: n rays from the ball, turning; each ray meets the room box (half-sizes hw, hd, height h, floor 0) and
// leaves a soft coloured spot facing back along the ray. ballW (world), roomC (world floor centre).
export function ballSpots(n = 140) {
  const geo = new THREE.CircleGeometry(0.06 * S, 16), cols = ['#ffffff', '#ffd6f2', '#d6ecff', '#fff2c8'];
  const ms = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: softTex, color: hdr(cols[i % 4], 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.userData.noAO = true; return m; });
  const g = new THREE.Group(); ms.forEach((m) => g.add(m)); g.userData.noAO = true;
  g.update = (t, ballW, roomC, hw, hd, h, k = 1) => { const rot = t * 0.35;
    ms.forEach((m, i) => { const yv = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - yv * yv), ph = i * 2.39996 + rot; let d = v3(Math.cos(ph) * rr, yv, Math.sin(ph) * rr);
      if (d.y > 0.25) d.y = -d.y * 0.6;   // the ball's top half lights the ceiling little; fold those rays down
      d.normalize(); const o = ballW.clone().sub(roomC).divideScalar(S);
      let best = 1e9, nrm = v3(); const tryP = (tt, nn) => { if (tt > 0.01 && tt < best) { const q = o.clone().addScaledVector(d, tt); if (Math.abs(q.x) <= hw + 1e-3 && Math.abs(q.z) <= hd + 1e-3 && q.y >= -1e-3 && q.y <= h + 1e-3) { best = tt; nrm = nn; } } };
      if (d.x) { tryP((hw - o.x) / d.x, v3(-1, 0, 0)); tryP((-hw - o.x) / d.x, v3(1, 0, 0)); } if (d.z) { tryP((hd - o.z) / d.z, v3(0, 0, -1)); tryP((-hd - o.z) / d.z, v3(0, 0, 1)); } if (d.y) tryP((0 - o.y) / d.y, v3(0, 1, 0));
      m.visible = best < 1e8; if (!m.visible) return; const q = o.clone().addScaledVector(d, best).addScaledVector(nrm, 0.01);
      m.position.copy(roomC).addScaledVector(q, S); m.lookAt(m.position.clone().add(nrm)); const sc = (0.6 + best * 0.06) * (0.8 + 0.4 * hash(i)); m.scale.set(sc, sc * (1 + 0.6 * (1 - Math.abs(d.dot(nrm)))), 1); m.material.opacity = k * (0.5 + 0.5 * hash(i + 2)); }); };
  return g;
}
// the staff's orb: a glowing crystal sphere with a hot core and a halo sprite (k: glow 0..1)
export function staffOrb(r = 0.05) {
  const g = new THREE.Group(), tx = vfxTex();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(r * S, 24, 18), new THREE.MeshPhysicalMaterial({ color: '#b9a0ff', emissive: '#7a4dff', emissiveIntensity: 1.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.92 })); g.add(orb);
  const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45 * S, 16, 12), new THREE.MeshBasicMaterial({ color: hdr('#fff2ff', 3.2), toneMapped: false })); g.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx.starGlint, color: hdr('#c9a8ff', 1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); halo.scale.setScalar(r * 7 * S); g.add(halo);
  const soft = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr('#9a7aff', 1.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); soft.scale.setScalar(r * 9 * S); g.add(soft);
  g.traverse((o) => { o.userData.noAO = true; o.castShadow = false; });
  g.update = (t, k = 1) => { const p = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1); orb.material.emissiveIntensity = 0.6 + 1.2 * k * p; core.scale.setScalar(0.8 + 0.3 * k * p); halo.material.opacity = 0.5 * k * p; halo.material.rotation = t * 0.8; soft.material.opacity = 0.55 * k; };
  return g;
}
// the polisher's mist: fine droplets thrown off the pad's rim behind it, rising a little and fading (pure in t)
export function padMist(n = 60) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#eef6ff', depthWrite: false, transparent: true, fog: false })); s.userData.noAO = true; g.add(s); return s; });
  // c: the pad centre (world); back: the unit direction behind the machine; k: 0..1 strength
  g.update = (t, c, back, k = 1) => { const side = v3(-back.z, 0, back.x);
    ss.forEach((s, i) => { const P = 0.5 + 0.4 * hash(i), age = (t + hash(i + 1) * P) % P, q = age / P, sd = (hash(i + 2) - 0.5) * 2;
      s.position.copy(c).addScaledVector(side, sd * 0.3 * S).addScaledVector(back, (0.2 + q * (0.4 + 0.5 * hash(i + 3))) * S); s.position.y += (0.03 + q * 0.25 * hash(i + 4) - q * q * 0.15) * S;
      s.scale.setScalar((0.03 + 0.08 * q) * S); s.material.opacity = k * 0.5 * Math.sin(Math.PI * q); }); };
  return g;
}
export { BRANDS, partBox };
