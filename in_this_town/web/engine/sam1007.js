// ep1007 (remake of ARUmotion's "Lil Bro Sam is Home Alone!", YouTube Short tX0nhDCQs0c): the purple bedroom and its big wardrobe.
// Metres, under one group scaled by S = 3.4. Floor y = 0. Back wall z = -3 (the wardrobe wall), left wall x = -3.5, right wall x = +3.5,
// front wall z = +3.5. The wardrobe stands against the back wall, front face at z = WARD.zf, four doors across x; door 0 (the left one,
// hinge on its left edge) opens towards +z. Inside door 0: hanging clothes and a low shoe shelf (Mom's red heels, red high-tops).
//   room(R, { eggs }) -> O { ward (.open(k)), shoes {heels, kicks}, lamps, ... }
//   mannequinLeg(shoe) / mannequinArm(): the prank props the kid waves out of the gap
import * as THREE from 'three';
import { std, mesh, box, rbox, cyl, ctex, CHROME, hash } from './fridge993.js';

const PI = Math.PI;
export const ROOM = { x0: -3.5, x1: 3.5, z0: -3.0, z1: 3.5, H: 2.8 };
export const WARD = { x0: -1.1, x1: 1.3, H: 2.3, D: 1.05, zb: -3.0 };
WARD.zf = WARD.zb + WARD.D; export const SHELF = 1.24; WARD.DW = (WARD.x1 - WARD.x0) / 4;
const noCast = (m) => { m.castShadow = false; return m; };

const planks = (hue = 24) => ctex(1024, 1024, (c, w, h) => {
  const n = 10;
  for (let r = 0; r < n; r++) {
    const y = r * h / n, off = hash(r * 7) * w;
    for (let k = 0; k < 3; k++) { const x = (off + k * w / 3) % w, s = hash(r * 11 + k); for (const q of [0, -w]) { c.fillStyle = `hsl(${hue + 6 * s},${42 + 10 * s}%,${46 + 10 * (s - 0.5)}%)`; c.fillRect(x + q, y, w / 3, h / n); c.fillStyle = 'rgba(40,20,10,.5)'; c.fillRect(x + q, y, 3, h / n); } }
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${hash(i) > 0.5 ? '255,220,180' : '60,30,14'},${0.06 + 0.1 * hash(i + r)})`; c.lineWidth = 1.5 + 2 * hash(i * 3); c.beginPath(); const yy = y + hash(i * 3 + r) * h / n, x = hash(i * 5 + r) * w; c.moveTo(x, yy); c.bezierCurveTo(x + 80, yy + 5, x + 160, yy - 5, x + 260, yy); c.stroke(); }
    c.fillStyle = 'rgba(40,20,10,.55)'; c.fillRect(0, y, w, 3);
  }
}, [1, 1]);
const grainTex = (base = '#9a5a2e') => ctex(256, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { c.strokeStyle = `rgba(${hash(i) > 0.5 ? '200,140,90' : '50,24,10'},${0.08 + 0.16 * hash(i * 3)})`; c.lineWidth = 1 + 2.5 * hash(i * 7); c.beginPath(); const x = hash(i * 5) * w; c.moveTo(x, 0); c.bezierCurveTo(x + 8 * Math.sin(i), h * 0.3, x - 8 * Math.cos(i), h * 0.6, x + 4, h); c.stroke(); } }, [1, 1]);
const plaster = (col) => { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.25)'; c.fillRect(hash(i) * w, hash(i * 2.3) * h, 2, 2); } }, [3, 3]); return std(col, { map: t, bumpMap: t, bumpScale: 0.5, roughness: 0.85 }); };
const text = (s, w, h, bg, fg, px) => ctex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); });
const pic = (w, h, t, x, y, z, ry, par, fr = '#f4f0e8', mat = 0.05) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); rbox(w + 2 * mat + 0.05, h + 2 * mat + 0.05, 0.04, 0.008, std(fr, { roughness: 0.4 }), 0, 0, 0.02, g); box(w + 2 * mat, h + 2 * mat, 0.01, std('#fbfbf8'), 0, 0, 0.042, g); mesh(new THREE.PlaneGeometry(w, h), std('#fff', { map: t, roughness: 0.55 }), 0, 0, 0.048, g); return g; };

// ---- shoes (metres; the toe points +z, heel at z = 0)
export function heel(col = '#d8141c') {   // a red patent stiletto pump, ~0.24 long: arched sole, a swept upper with a closed toe, a spike heel
  const g = new THREE.Group(), m = std(col, { roughness: 0.16, metalness: 0.05, envMapIntensity: 1.5, side: THREE.DoubleSide }), sole = std('#1a0a0a', { roughness: 0.5 }), lin = std('#5a1416', { roughness: 0.7 });
  const L = 0.245, ya = (z) => { const u = clamp01(z / L); return u < 0.62 ? 0.085 * (1 - Math.pow(u / 0.62, 1.6) * 0.92) : 0.0068 * (1 - (u - 0.62) / 0.38); };
  const half = (z) => { const u = clamp01(z / L); return 0.026 + 0.012 * Math.sin(Math.PI * Math.min(1, u * 1.2)) - (u > 0.85 ? (u - 0.85) * 0.12 : 0); };
  // the sole (a closed slab following the arch)
  { const n = 28, pos = [], idx = []; for (let i = 0; i <= n; i++) { const z = (i / n) * L, y = ya(z), w = half(z); pos.push(-w, y, z, w, y, z, -w, y + 0.007, z, w, y + 0.007, z); if (i) { const b = (i - 1) * 4, c = i * 4; idx.push(b, c, b + 1, c, c + 1, b + 1, b + 2, b + 3, c + 2, c + 2, b + 3, c + 3, b, b + 2, c, c, b + 2, c + 2, b + 1, c + 1, b + 3, c + 1, c + 3, b + 3); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals(); mesh(sg, sole, 0, 0, 0, g); const l2 = mesh(sg.clone(), lin, 0, 0.002, 0, g); l2.scale.set(0.9, 1, 0.97); }
  // the upper: a ribbon swept round the outline; tall at the heel counter and the toe box, low at the waist; the toe box closes over
  { const n = 64, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, z = L / 2 - (L / 2 - 0.004) * Math.cos(a), sx = Math.sin(a), x = half(z) * sx, y = ya(z) + 0.006, u = z / L;
      const h = u < 0.25 ? 0.045 - 0.1 * u : u > 0.62 ? 0.02 + 0.06 * (u - 0.62) : 0.02;
      const cl = u > 0.66 ? Math.min(1, (u - 0.66) / 0.2) : 0; const tx = x * (1 - 0.85 * cl), ty = y + h + 0.012 * cl;
      pos.push(x, y, z, tx, ty, z - 0.012 * cl); if (i) { const b = (i - 1) * 2, c = i * 2; idx.push(b, c, b + 1, c, c + 1, b + 1); } }
    const ug = new THREE.BufferGeometry(); ug.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ug.setIndex(idx); ug.computeVertexNormals(); mesh(ug, m, 0, 0, 0, g); }
  mesh(new THREE.CylinderGeometry(0.009, 0.005, 0.085, 12), m, 0, 0.0425, 0.016, g);   // the spike
  return g;
}
export function kick(col = '#d8202a') {   // a red-and-white high-top, ~0.27 long
  const g = new THREE.Group(), red = std(col, { roughness: 0.5 }), wh = std('#f4f2ee', { roughness: 0.6 }), bk = std('#1a1a1e', { roughness: 0.6 });
  rbox(0.1, 0.035, 0.28, 0.015, wh, 0, 0.018, 0.1, g);
  rbox(0.095, 0.07, 0.26, 0.03, wh, 0, 0.065, 0.1, g);
  rbox(0.1, 0.06, 0.12, 0.025, red, 0, 0.07, 0.19, g);
  rbox(0.1, 0.14, 0.12, 0.03, red, 0, 0.12, 0.02, g);
  rbox(0.104, 0.04, 0.05, 0.01, bk, 0, 0.16, 0.0, g);
  const sw = mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 20, PI * 0.8), bk, 0.052, 0.07, 0.1, g); sw.rotation.y = PI / 2; sw.rotation.z = -0.3;
  const sw2 = sw.clone(); sw2.position.x = -0.052; g.add(sw2);
  for (let i = 0; i < 4; i++) box(0.07, 0.006, 0.012, wh, 0, 0.105 + i * 0.022, 0.1 - i * 0.02, g).rotation.x = -0.6;
  return g;
}

// ---- the mannequin props: smooth glossy peach "doll" limbs with ball joints, so it reads as a prop, not a person
const DOLL = () => std('#f2c8a6', { roughness: 0.32, metalness: 0.0, envMapIntensity: 1.2 });
function seg(len, r0, r1, m, par) { const g = new THREE.Group(); par.add(g); const c = mesh(new THREE.CapsuleGeometry((r0 + r1) / 2, len - (r0 + r1), 6, 16), m, 0, -len / 2, 0, g); c.scale.x = c.scale.z = 1; const geo = c.geometry, p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = clamp01(0.5 - y / len); const s = (r0 + (r1 - r0) * k) / ((r0 + r1) / 2); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } geo.computeVertexNormals(); return g; }
const clamp01 = (x) => Math.max(0, Math.min(1, x));
// the leg hangs down -y from the hip pivot; knee and ankle groups; shoe on the foot (toe +z)
export function mannequinLeg() {
  const m = DOLL(), root = new THREE.Group(), hip = new THREE.Group(); root.add(hip);
  const sock = std('#e4b494', { roughness: 0.35 });
  mesh(new THREE.SphereGeometry(0.075, 18, 12), m, 0, 0, 0, hip);
  const th = seg(0.44, 0.075, 0.05, m, hip), knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee); mesh(new THREE.SphereGeometry(0.05, 16, 10), sock, 0, 0, 0, knee);
  seg(0.42, 0.048, 0.032, m, knee); const ank = new THREE.Group(); ank.position.y = -0.42; knee.add(ank); mesh(new THREE.SphereGeometry(0.032, 14, 10), sock, 0, 0, 0, ank);
  const foot = new THREE.Group(); ank.add(foot); const fm = mesh(new THREE.CapsuleGeometry(0.03, 0.13, 6, 12), m, 0, -0.04, 0.06, foot); fm.rotation.x = PI / 2;
  const H = heel(), K = kick(); H.position.set(0, -0.11, -0.035); K.position.set(0, -0.09, -0.06); K.scale.setScalar(0.92); foot.add(H, K);
  // the heel rides en pointe: the foot pitched down
  return { root, hip, knee, ank, foot, heel: H, kick: K, th, set(shoe) { H.visible = shoe === 'heel'; K.visible = shoe === 'kick'; fm.visible = shoe === 'none'; } };
}
export function mannequinArm() {
  const m = DOLL(), root = new THREE.Group(), sh = new THREE.Group(); root.add(sh);
  const sleeve = std('#8a4ac8', { roughness: 0.8 });
  const sl = mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 16), sleeve, 0, -0.04, 0, sh);
  seg(0.28, 0.045, 0.036, m, sh); const el = new THREE.Group(); el.position.y = -0.28; sh.add(el); mesh(new THREE.SphereGeometry(0.037, 14, 10), m, 0, 0, 0, el);
  seg(0.25, 0.036, 0.028, m, el); const wr = new THREE.Group(); wr.position.y = -0.25; el.add(wr);
  const palm = rbox(0.07, 0.08, 0.025, 0.012, m, 0, -0.045, 0, wr);
  const fingers = []; for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-0.025 + i * 0.017, -0.085, 0); wr.add(f); const a = rbox(0.014, 0.04, 0.016, 0.007, m, 0, -0.02, 0, f); const f2 = new THREE.Group(); f2.position.y = -0.04; f.add(f2); rbox(0.013, 0.035, 0.015, 0.006, m, 0, -0.017, 0, f2); fingers.push([f, f2]); }
  const th = new THREE.Group(); th.position.set(0.04, -0.03, 0); wr.add(th); rbox(0.016, 0.045, 0.017, 0.007, m, 0, -0.022, 0, th); th.rotation.z = 0.6;
  void sl; void palm;
  return { root, sh, el, wr, fingers, thumb: th, curl(k) { fingers.forEach(([a, b]) => { a.rotation.x = 1.0 * k; b.rotation.x = 1.3 * k; }); } };
}

// ---- the wardrobe: four warm-wood doors with tall light-grey bar handles; door 0 (left) opens on its left hinge towards +z
export function wardrobe() {
  const g = new THREE.Group(), W = WARD.x1 - WARD.x0, D = WARD.D, H = WARD.H, xc = (WARD.x0 + WARD.x1) / 2, zc = WARD.zb + D / 2;
  const wood = std('#fff', { map: grainTex('#9e5a2c'), roughness: 0.42, envMapIntensity: 0.8 }), side = std('#fff', { map: grainTex('#8a4c24'), roughness: 0.5 }), inn = std('#5a3a24', { roughness: 0.85 });
  const handle = std('#d8d4cc', { roughness: 0.3, metalness: 0.4 });
  for (const x of [WARD.x0, WARD.x1]) rbox(0.03, H, D, 0.008, side, x, H / 2, zc, g);
  rbox(W + 0.03, 0.04, D, 0.008, side, xc, H - 0.02, zc, g); box(W, 0.06, D - 0.04, inn, xc, 0.03, zc, g); box(W, H, 0.03, inn, xc, H / 2, WARD.zb + 0.015, g);
  box(0.025, H - 0.08, D - 0.06, inn, WARD.x0 + WARD.DW, H / 2, zc - 0.01, g);   // the divider behind door 0: its own compartment
  // inside door 0: a rail with hanging clothes, a low shoe shelf
  const cx = WARD.x0 + WARD.DW / 2;
  cyl(0.012, 0.012, WARD.DW - 0.04, CHROME, cx, 2.05, zc, g, 10).rotation.z = PI / 2;
  ['#c83a5a', '#3a6ac8', '#f0c23a', '#e8e4dc'].forEach((c, i) => { const h = new THREE.Group(); h.position.set(cx - 0.17 + i * 0.11, 2.05, zc + 0.02); g.add(h); const hk = mesh(new THREE.TorusGeometry(0.035, 0.005, 6, 14, PI), CHROME, 0, 0.0, 0, h); hk.rotation.y = 0; rbox(0.06, 0.46, 0.38, 0.025, std(c, { roughness: 0.95 }), 0, -0.27, 0, h); });
  const shelf = std('#fff', { map: grainTex('#b86c38'), roughness: 0.5 });
  rbox(WARD.DW - 0.04, 0.03, D - 0.08, 0.006, shelf, cx, SHELF - 0.015, zc + 0.01, g);
  // the shelf's dark rubber shoe mats (the source's black stripes)
  for (let i = 0; i < 3; i++) noCast(box(WARD.DW - 0.08, 0.004, 0.035, std('#1a1a1c', { roughness: 0.9 }), cx, SHELF + 0.002, zc - 0.2 + i * 0.16, g));
  const heels = new THREE.Group(); heels.position.set(cx - 0.11, SHELF, zc - 0.12); g.add(heels); for (const dx of [-0.045, 0.045]) { const h = heel(); h.position.x = dx; heels.add(h); }
  const kicks = new THREE.Group(); kicks.position.set(cx + 0.11, SHELF, zc - 0.13); g.add(kicks); for (const dx of [-0.055, 0.055]) { const k = kick(); k.position.x = dx; k.scale.setScalar(0.92); kicks.add(k); }
  g.shoes = { heels, kicks };
  // the doors (a 1 cm gap between them), with the long bar handles by the middle pairs
  const doors = [];
  for (let i = 0; i < 4; i++) {
    const x0 = WARD.x0 + i * WARD.DW + 0.006, x1 = x0 + WARD.DW - 0.012, p = new THREE.Group(); g.add(p);
    if (i === 0) { p.position.set(x0, 0, WARD.zf + 0.012); } else p.position.set(0, 0, 0);
    const lx = (i === 0 ? 0 : x0), cxd = lx + (x1 - x0) / 2, z = i === 0 ? 0 : WARD.zf + 0.012;
    rbox(x1 - x0, H - 0.1, 0.03, 0.006, wood, cxd, H / 2, z, p);
    const hx = (i % 2 === 0) ? lx + (x1 - x0) - 0.05 : lx + 0.05;
    rbox(0.025, 0.22, 0.03, 0.008, handle, hx, 1.12, z + 0.03, p);
    doors.push(p);
  }
  // a little peg hole ventilation strip at the top of each door (the source's dark slots, seen from inside)
  g.door = doors[0]; g.open = (k) => { doors[0].rotation.y = -1.5 * k; };
  return g;
}

function bedKid(par, x, z) {   // a low kid's bed by the left wall, out of the way of the shots: a blue duvet, a pillow, a plush
  const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); const w = std('#fff', { map: grainTex('#c88a52'), roughness: 0.5 });
  rbox(1.0, 0.3, 1.9, 0.03, w, 0, 0.15, 0, g); rbox(1.0, 0.75, 0.06, 0.02, w, 0, 0.38, -0.95, g);
  rbox(0.94, 0.14, 1.82, 0.05, std('#f0ece4', { roughness: 0.9 }), 0, 0.37, 0, g); rbox(0.98, 0.08, 1.3, 0.04, std('#4a86d8', { roughness: 0.95 }), 0, 0.46, 0.25, g);
  const pil = mesh(new THREE.SphereGeometry(0.5, 24, 14), std('#f6f2ec', { roughness: 0.95 }), 0, 0.5, -0.7, g); pil.scale.set(0.75, 0.12, 0.3);
  const bear = new THREE.Group(); bear.position.set(0.2, 0.52, -0.45); g.add(bear); const fur = std('#b8743a', { roughness: 1 }); mesh(new THREE.SphereGeometry(0.1, 16, 12), fur, 0, 0.08, 0, bear); mesh(new THREE.SphereGeometry(0.075, 16, 12), fur, 0, 0.22, 0, bear); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.03, 10, 8), fur, s * 0.055, 0.28, 0, bear);
  return g;
}
function toyShelf(par, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g); const w = std('#f4f2ee', { roughness: 0.45 });
  rbox(1.1, 0.9, 0.36, 0.02, w, 0, 0.45, 0, g);
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const c = ['#e8402a', '#2a7de0', '#f2c12e', '#3ab04a', '#d63a8e', '#7a3cc8'][(i * 3 + k) % 6]; rbox(0.32, 0.36, 0.3, 0.03, std(c, { roughness: 0.7 }), -0.36 + k * 0.36, 0.24 + i * 0.42, 0.03, g); }
  // toys on top: a toy car, blocks, a ball
  rbox(0.22, 0.08, 0.12, 0.03, std('#e8262a', { roughness: 0.3 }), -0.3, 0.95, 0, g); for (const dx of [-0.07, 0.07]) for (const dz of [-0.06, 0.06]) cyl(0.03, 0.03, 0.02, std('#222'), -0.3 + dx, 0.92, dz, g, 12).rotation.x = PI / 2;
  [['#f2c12e', 0], ['#2a7de0', 0.09], ['#3ab04a', 0.045]].forEach(([c, dx], i) => rbox(0.08, 0.08, 0.08, 0.01, std(c), 0.08 + dx, 0.94 + (i === 2 ? 0.08 : 0), 0, g));
  mesh(new THREE.SphereGeometry(0.08, 20, 14), std('#ff7a2a', { roughness: 0.4 }), 0.38, 0.98, 0, g);
  return g;
}

export function room(R, { eggs = [] } = {}) {
  const O = {}, { x0, x1, z0, z1, H } = ROOM, up = new THREE.Group(); R.add(up); O.up = up;
  const purple = plaster('#7a42d0'), trim = std('#f4efe2', { roughness: 0.4 }), mint = std('#bfe8d8', { roughness: 0.5 });
  { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 2.2, uv.getY(i) * (z1 - z0) / 2.2); const m = noCast(mesh(g, std('#fff', { map: planks(), roughness: 0.45, envMapIntensity: 0.7 }), (x0 + x1) / 2, 0, (z0 + z1) / 2, up)); m.rotation.x = -PI / 2; }
  const wall = (w, h, m, x, y, z, ry) => { const p = noCast(mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, up)); p.rotation.y = ry; return p; };
  wall(x1 - x0, H, purple, (x0 + x1) / 2, H / 2, z0, 0); wall(z1 - z0, H, purple, x1, H / 2, (z0 + z1) / 2, -PI / 2); wall(z1 - z0, H, purple, x0, H / 2, (z0 + z1) / 2, PI / 2); wall(x1 - x0, H, purple, (x0 + x1) / 2, H / 2, z1, PI);
  for (const [w, x, z, ry] of [[x1 - x0, (x0 + x1) / 2, z0, 0], [z1 - z0, x1, (z0 + z1) / 2, -PI / 2], [z1 - z0, x0, (z0 + z1) / 2, PI / 2], [x1 - x0, (x0 + x1) / 2, z1, PI]]) {
    const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; up.add(f); noCast(box(w, 0.13, 0.025, mint, 0, 0.065, 0.013, f)); noCast(box(w, 0.2, 0.05, trim, 0, H - 0.1, 0.025, f)); noCast(box(w, 0.04, 0.07, trim, 0, H - 0.21, 0.035, f));
    noCast(box(w, 0.55, 0.004, std('#ece6da', { roughness: 0.8 }), 0, H - 0.47, 0.002, f));   // the pale band under the crown (the source's grey frieze)
  }
  noCast(box(x1 - x0, 0.04, z1 - z0, std('#f2ede4', { roughness: 0.9 }), (x0 + x1) / 2, H + 0.02, (z0 + z1) / 2, up)).receiveShadow = false;
  O.lamps = [[-1.4, -0.6], [1.6, -0.4], [0.2, 1.8]]; for (const [x, z] of O.lamps) { noCast(cyl(0.16, 0.2, 0.08, std('#fff1d6', { emissive: '#ffcf8a', emissiveIntensity: 1.6 }), x, H - 0.04, z, up, 28)); }
  O.ward = wardrobe(); up.add(O.ward); O.shoes = O.ward.shoes;
  bedKid(up, -2.9, 1.6);
  toyShelf(up, 2.95, -1.2, -PI / 2);
  // a round rug in the middle
  { const t = ctex(512, 512, (c, w, h) => { for (let r = 8; r > 0; r--) { c.fillStyle = ['#f2c12e', '#e8402a', '#2a7de0', '#f4efe2'][r % 4]; c.beginPath(); c.arc(w / 2, h / 2, r * w / 16, 0, 7); c.fill(); } for (let i = 0; i < 40000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.1)'; c.fillRect(hash(i) * w, hash(i * 2.9) * h, 2, 2); } }); const m = noCast(mesh(new THREE.CircleGeometry(1.0, 48), std('#fff', { map: t, roughness: 1 }), 0.6, 0.008, 0.6, up)); m.rotation.x = -PI / 2; }
  // the easter eggs on the right of the back wall, and the TOY FAN TV card
  O.eggs = eggs.map((t, i) => pic(0.4, 0.4, t, 1.85 + i * 0.6, 1.62, z0 + 0.005, 0, up, '#1a1a1e', 0.03));
  pic(0.5, 0.16, text('TOY FAN TV', 300, 96, '#ffcf2e', '#1a1420', 46), -1.6, 1.85, z0 + 0.005, 0, up, '#1a1a1e', 0.02);
  pic(0.55, 0.4, ctex(300, 220, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5ab4f0'); g.addColorStop(1, '#ffd08a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#f7a21e'; c.beginPath(); c.arc(220, 70, 30, 0, 7); c.fill(); for (const [x, r, k] of [[70, 110, '#4aa05a'], [220, 120, '#2e8a4a']]) { c.fillStyle = k; c.beginPath(); c.arc(x, h + 50, r, 0, 7); c.fill(); } }), -1.6, 1.38, z0 + 0.005, 0, up, '#f4f0e8', 0.03);
  return O;
}
