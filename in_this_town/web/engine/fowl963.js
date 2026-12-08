// ep963 ("Who actually says yes?" remake): the birds and the other passengers. Code-built, no downloads.
//   makeChicken(o)  a rigged 3D chicken: skinned pear body (root / neck / head bones), real eyelids, a hinged beak, wings, two-joint
//                   legs, comb, wattles, feather-scale plumage; o.seated leaves the tail off (it would go through the seat back)
//   makeAnimal(kind) passengers: 'horse' 'pig' 'cow' 'sheep' 'duck' (body + head that turns), sitting
// Units: about 1 unit = 0.25 m (a standing chicken is ~4.7 tall). +z is forward.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, v3, rng } from './core.js';

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
export const shadow = (o, c = true, r = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = c; m.receiveShadow = r; } }); return o; };
export const add = (p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
const SPH = new Map();
export const ell = (p, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0, seg = 24) => { if (!SPH.has(seg)) SPH.set(seg, new THREE.SphereGeometry(1, seg, Math.max(8, (seg * 0.66) | 0))); const m = add(p, SPH.get(seg), mat, x, y, z, rx, ry, rz); m.scale.set(sx, sy, sz); return m; };
export const rb = (w, h, d, r = 0.1, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
export function canvasTex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } return t; }

// ---------------------------------------------------------------- plumage
const FT = new Map();
function featherTex(base, dark, light, barred) {
  const k = [base, dark, light, barred].join(); if (FT.has(k)) return FT.get(k);
  const A = new THREE.Color(base), D = new THREE.Color(dark), Li = new THREE.Color(light), N = 1024, cols = 30, rows = 34;
  const hex = (c) => '#' + c.getHexString();
  const draw = (bump) => (x) => {
    const R = rng(91);
    x.fillStyle = bump ? '#808080' : base; x.fillRect(0, 0, N, N);
    const w = N / cols, h = N / rows;
    // canvas top = the crown (v = 1). From the belly up, so each row of feathers overlaps the one below it
    for (let j = rows + 1; j >= -2; j--) { const tones = Array.from({ length: cols }, () => R()); for (let i = -1; i <= cols; i++) {
      const cx = (i + (j % 2 ? 0.5 : 0)) * w + w / 2, y0 = j * h, L = h * 2.0, tone = tones[(i + cols) % cols];
      x.beginPath(); x.moveTo(cx - w * 0.56, y0); x.lineTo(cx + w * 0.56, y0); x.bezierCurveTo(cx + w * 0.62, y0 + L * 0.7, cx + w * 0.3, y0 + L, cx, y0 + L); x.bezierCurveTo(cx - w * 0.3, y0 + L, cx - w * 0.62, y0 + L * 0.7, cx - w * 0.56, y0); x.closePath();
      const g = x.createLinearGradient(0, y0, 0, y0 + L);
      if (bump) { g.addColorStop(0, '#585858'); g.addColorStop(0.85, '#e0e0e0'); g.addColorStop(1, '#303030'); x.fillStyle = g; x.fill(); } else {
        const c = A.clone().lerp(tone < 0.5 ? D : Li, Math.abs(tone - 0.5) * 0.34), c2 = c.clone().lerp(Li, 0.16), c3 = c.clone().lerp(D, 0.34);
        if (barred) { g.addColorStop(0, hex(D)); g.addColorStop(0.49, hex(D)); g.addColorStop(0.53, hex(Li)); g.addColorStop(0.74, hex(Li)); g.addColorStop(0.78, hex(A)); g.addColorStop(1, hex(A)); }
        else { g.addColorStop(0, hex(c3)); g.addColorStop(0.5, hex(c)); g.addColorStop(0.88, hex(c2)); g.addColorStop(1, hex(c3)); }
        x.fillStyle = g; x.fill();
        x.strokeStyle = hex(c3); x.globalAlpha = 0.35; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, y0 + L * 0.4); x.lineTo(cx, y0 + L * 0.95); x.stroke(); x.globalAlpha = 1;
      }
    } }
  };
  const t = { map: canvasTex(N, N, draw(false), { rep: [1, 1] }), bump: canvasTex(N, N, draw(true), { linear: true, rep: [1, 1] }) };
  FT.set(k, t); return t;
}
export const BREEDS = {
  larry: { base: '#f3efe8', dark: '#b3a898', light: '#ffffff', lid: '#c79f66', brow: '#8a6438' },
  lady: { base: '#9c5a28', dark: '#5c2e12', light: '#cf8a4a', lid: '#8a4a20', brow: '#4e1f08' },
  homie: { base: '#5a6070', dark: '#3c414e', light: '#8b90a2', lid: '#464b59', brow: '#15171c', barred: true },
  husband: { base: '#e0b25a', dark: '#a2742a', light: '#f6dc98', lid: '#cf9f48', brow: '#7a5216' },
  grey: { base: '#9c9488', dark: '#655d52', light: '#d0c8ba', lid: '#8c8478', brow: '#4a443c' },
  red: { base: '#8a2f1c', dark: '#4f160c', light: '#bd5634', lid: '#74251a', brow: '#34100a' },
};

const PROF = [[0, 0.0], [0.42, 0.03], [0.78, 0.15], [1.04, 0.38], [1.17, 0.68], [1.17, 0.98], [1.06, 1.3], [0.9, 1.6], [0.76, 1.9], [0.66, 2.2], [0.6, 2.5], [0.565, 2.8], [0.5, 3.06], [0.37, 3.25], [0.18, 3.35], [0, 3.38]];
const YN = 1.75, YH = 2.5;    // neck and head joints (body space)
let BODYGEO = null;
function bodyGeo() {
  if (BODYGEO) return BODYGEO;
  const c = new THREE.SplineCurve(PROF.map(([r, y]) => new THREE.Vector2(r, y))), pts = c.getPoints(72).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)); pts[0].x = pts[pts.length - 1].x = 0;
  const g = new THREE.LatheGeometry(pts, 56, Math.PI), P = g.attributes.position, uv = g.attributes.uv, n = P.count, si = [], sw = [];
  for (let i = 0; i < n; i++) {
    const y = P.getY(i); let z = P.getZ(i);
    if (z < 0) z *= 1 + 0.2 * clamp(1 - Math.abs(y - 0.8) / 1.2);         // a rump
    else z *= 1 + 0.1 * Math.exp(-((y - 1.15) ** 2) / 0.4);               // a chest
    P.setZ(i, z); uv.setY(i, y / 3.38);
    const a = THREE.MathUtils.smoothstep(y, 1.15, 2.15), b = THREE.MathUtils.smoothstep(y, 2.1, 2.75);
    si.push(0, 1, 2, 0); sw.push(1 - a, a * (1 - b), a * b, 0);
  }
  g.computeVertexNormals();
  // the lathe's seam: the first and last columns share their normals (no line down the back)
  const N = g.attributes.normal, rows = pts.length, v = v3(), w = v3(), q = 56 * rows;
  for (let j = 0; j < rows; j++) { v.fromBufferAttribute(N, j); w.fromBufferAttribute(N, q + j); v.add(w).normalize(); N.setXYZ(j, v.x, v.y, v.z); N.setXYZ(q + j, v.x, v.y, v.z); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return (BODYGEO = g);
}
// half a beak along +z: side +1 the upper, -1 the lower
function beakGeo(len, w, h, side, droop) {
  const A = 20, B = 14, pos = [], idx = [];
  for (let j = 0; j <= B; j++) { const s = j / B, r = Math.pow(1 - Math.pow(s, 1.7), 0.72); for (let i = 0; i <= A; i++) { const a = (i / A) * Math.PI * 2, q = Math.sin(a) * side, yy = q * side > 0 ? q * h * r : q * h * 0.1 * r; pos.push(Math.cos(a) * w * r, yy - droop * s * s, s * len); } }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; if (side > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a feather / teardrop hanging from 0 down -y: len long, half-width w (x) and th (z)
const leaf = (len, w, th) => { const g = new THREE.SphereGeometry(1, 18, 14); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y < 0 ? 1 : 1 - 0.35 * y * y; P.setXYZ(i, P.getX(i) * w * k, (y - 1) * len / 2, P.getZ(i) * th); } g.computeVertexNormals(); return g; };

export function makeChicken(o = {}) {
  const b = BREEDS[o.breed || 'larry'], ft = featherTex(b.base, b.dark, b.light, b.barred), hen = !!o.hen, R = rng(o.seed || 7);
  const skin = new THREE.MeshStandardMaterial({ map: ft.map, bumpMap: ft.bump, bumpScale: 1.6, roughness: 0.88 });
  const fMat = std(b.base, { roughness: 0.85 }), fDark = std(b.dark, { roughness: 0.85 }), fLight = std(b.light, { roughness: 0.85 }), fHack = std(new THREE.Color(b.base).lerp(new THREE.Color(b.dark), 0.3), { roughness: 0.85 });
  const orange = std('#f08a1c', { roughness: 0.5 }), beakM = std('#f2a01e', { roughness: 0.38, side: THREE.DoubleSide }), red = std(hen ? '#d42a1e' : '#e02418', { roughness: 0.45 });
  const mouth = std('#5a0f12', { roughness: 0.8, side: THREE.DoubleSide }), tongueM = std('#e0606a', { roughness: 0.6 });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const B0 = new THREE.Bone(), BN = new THREE.Bone(), BH = new THREE.Bone(); BN.position.y = YN; BH.position.y = YH - YN; B0.add(BN); BN.add(BH);
  const mesh = new THREE.SkinnedMesh(bodyGeo(), skin); mesh.add(B0); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; body.add(mesh); root.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([B0, BN, BH]));
  const head = new THREE.Group(); head.position.y = -YH; BH.add(head);    // children of head are in body space (rest pose)
  const neckG = new THREE.Group(); neckG.position.y = -YN; BN.add(neckG);
  // hackle feathers: two rings of small feathers round the neck
  { const g = leaf(0.46, 0.15, 0.045); for (const [y, r, n, t] of [[2.2, 0.655, 19, 0.5], [1.96, 0.735, 22, 0.56]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (y > 2 ? 0 : 0.16), p = new THREE.Group(); p.position.set(Math.sin(a) * r, y, Math.cos(a) * r); p.rotation.y = a; const m = add(p, g, i % 3 === 0 ? fHack : fMat, 0, 0, 0, -t, 0, 0); m.castShadow = false; neckG.add(p); } }
  // eyes
  const eyes = [], EX = 0.265, EY = 2.9, EZ = 0.41, ER = 0.2;
  const white = std('#fffdf6', { roughness: 0.22 }), black = std('#120c0a', { roughness: 0.12 }), glint = new THREE.MeshBasicMaterial({ color: '#ffffff' }), lidM = std(b.lid, { roughness: 0.8, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * EX, EY, EZ); e.rotation.y = s * 0.3; head.add(e);
    ell(e, white, ER, ER * 1.12, ER, 0, 0, 0, 0, 0, 0, 28);
    const gz = new THREE.Group(); e.add(gz); ell(gz, black, 0.112, 0.135, 0.064, 0, 0, ER * 0.74).castShadow = false; const gl = ell(gz, glint, 0.034, 0.034, 0.02, 0.04, 0.055, ER * 0.74 + 0.05, 0, 0, 0, 10); gl.castShadow = false;
    const lg = new THREE.SphereGeometry(ER * 1.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const tilt = new THREE.Group(); e.add(tilt); const lid = new THREE.Group(); tilt.add(lid); add(lid, lg, lidM).scale.y = 1.12;
    const low = new THREE.Group(); e.add(low); const lo = add(low, lg, lidM, 0, 0, 0, Math.PI, 0, 0); lo.scale.set(0.97, 1.1, 0.97);
    const brow = new THREE.Group(); e.add(brow); add(brow, new THREE.CapsuleGeometry(0.036, 0.25, 4, 10), std(b.brow, { roughness: 0.9 }), 0, 0, 0, 0, 0, Math.PI / 2).castShadow = false;
    eyes.push({ s, e, gz, gl, tilt, lid, low, brow });
  }
  // beak
  const beak = new THREE.Group(); beak.position.set(0, 2.63, 0.47); head.add(beak);
  add(beak, beakGeo(0.64, 0.25, 0.23, 1, 0.13), beakM);
  for (const s of [-1, 1]) ell(beak, std('#8a4a08'), 0.016, 0.02, 0.04, s * 0.095, 0.17, 0.21, 0, s * 0.3, 0, 10).castShadow = false;
  const jaw = new THREE.Group(); jaw.position.set(0, -0.01, 0.02); beak.add(jaw); add(jaw, beakGeo(0.47, 0.205, 0.15, -1, 0.0), beakM);
  ell(jaw, mouth, 0.15, 0.02, 0.33, 0, 0.012, 0.05); ell(jaw, tongueM, 0.08, 0.045, 0.2, 0, 0.03, 0.14);
  ell(beak, mouth, 0.19, 0.15, 0.1, 0, -0.07, -0.03);
  // comb + wattles
  const comb = new THREE.Group(); head.add(comb); const ck = hen ? 0.72 : 1;
  for (const [z, y, h, a] of [[0.36, 3.2, 0.24, 0.55], [0.17, 3.36, 0.33, 0.28], [-0.06, 3.42, 0.37, 0], [-0.29, 3.34, 0.33, -0.32], [-0.46, 3.14, 0.25, -0.75]]) ell(comb, red, 0.105 * (hen ? 0.9 : 1), h * ck, 0.145, (R() - 0.5) * 0.03, y + (ck - 1) * 0.16, z, a, 0, (R() - 0.5) * 0.12);
  ell(comb, red, 0.1, 0.14, 0.42, 0, 3.27, -0.05);
  const wat = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.095, 2.5, 0.56); head.add(p); ell(p, red, 0.085, 0.2 * (hen ? 0.75 : 1), 0.06, 0, -0.17, 0, 0, 0, s * 0.1); wat.push(p); }
  // wings
  const wings = []; for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.82, 1.62, 0.02); body.add(p); const w = new THREE.Group(); p.add(w);
    add(w, leaf(1.3, 0.2, 0.46), skin, s * 0.03, 0.22, 0);
    for (const [k, ln] of [[-0.24, 0.62], [0, 0.72], [0.22, 0.6]]) add(w, leaf(ln, 0.1, 0.155), k === 0 ? fMat : fDark, s * 0.02, -0.62, k * 0.6, -k * 0.7, 0, 0);
    wings.push({ s, p, w });
  }
  // legs
  const legs = []; for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.46, 0.22, o.seated ? 0.8 : 0.12); body.add(hip); ell(hip, skin, o.seated ? 0.29 : 0.34, o.seated ? 0.3 : 0.4, 0.36, 0, 0.02, 0);
    add(hip, new THREE.CylinderGeometry(0.085, 0.085, 0.75, 12), orange, 0, -0.4, 0);
    const knee = new THREE.Group(); knee.position.y = -0.77; hip.add(knee); ell(knee, orange, 0.105, 0.105, 0.105, 0, 0, 0, 0, 0, 0, 14); add(knee, new THREE.CylinderGeometry(0.08, 0.075, 0.7, 12), orange, 0, -0.36, 0);
    for (let i = 0; i < 4; i++) add(knee, new THREE.TorusGeometry(0.076, 0.012, 6, 14), orange, 0, -0.14 - i * 0.13, 0, Math.PI / 2, 0, 0);
    const foot = new THREE.Group(); foot.position.y = -0.74; knee.add(foot); for (const a of [-0.5, 0, 0.5, Math.PI]) { const L = a > 3 ? 0.22 : 0.44, q = new THREE.Group(); q.rotation.y = a; foot.add(q); add(q, new THREE.CapsuleGeometry(0.066, L, 4, 10), orange, 0, 0.0, L / 2, Math.PI / 2, 0, 0); add(q, new THREE.ConeGeometry(0.05, 0.14, 8), std('#6b3a10'), 0, -0.012, L + 0.1, Math.PI / 2, 0, 0); }
    legs.push({ s, hip, knee, foot });
  }
  // tail: a fan rising off the rump
  const tail = new THREE.Group(); tail.position.set(0, 0.95, -1.15); body.add(tail);
  { const n = hen ? 5 : 7, tm = o.tail ? std(o.tail, { roughness: 0.8 }) : null; for (let i = 0; i < n; i++) { const a = i / (n - 1) - 0.5, q = new THREE.Group(); q.rotation.set(2.45, 0, 0); q.rotation.order = 'YXZ'; q.rotation.y = a * 1.1; tail.add(q); add(q, leaf(hen ? 1.0 : 1.5 - Math.abs(a) * 0.5, 0.17, 0.06), tm || (i % 2 ? fLight : fDark), 0, 0.15, 0); } }
  if (o.seated) tail.visible = false;
  // accessories
  if (o.cap) { // a ball cap over the crown (the comb tucked away), the bill turned to one side
    comb.visible = false; const cm = std(o.cap, { roughness: 0.8, side: THREE.DoubleSide }), cd = std(o.cap2 || '#0f5a2c', { roughness: 0.85 }); const cp = new THREE.Group(); eyes.forEach((e) => { e.brow.visible = false; }); cp.position.set(0, 3.1, -0.05); cp.rotation.set(-0.2, o.capYaw ?? -0.5, 0.06); head.add(cp);
    add(cp, new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), cm).scale.set(1.0, 0.84, 1.03);
    add(cp, new THREE.CylinderGeometry(0.604, 0.608, 0.1, 32, 1, true), cd, 0, 0.02, 0).scale.set(1, 1, 1.03);
    const bill = add(cp, new THREE.SphereGeometry(1, 28, 12), cd, 0, 0.02, 0.62, 0.1, 0, 0); bill.scale.set(0.46, 0.045, 0.5); ell(cp, cd, 0.06, 0.045, 0.06, 0, 0.51, 0);
    for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.603, 0.011, 5, 24, Math.PI / 2), cd); t.rotation.y = i * Math.PI / 3; t.scale.set(1, 0.84, 1); cp.add(t); }
  }
  if (o.chain) { // a gold rope chain lying on the chest, with a medallion
    const gm = std('#f7c02a', { metalness: 0.8, roughness: 0.25, emissive: '#6a4a00', emissiveIntensity: 0.4 }), ray = new THREE.Raycaster(), N = 48, pts = [];
    const probe = new THREE.Mesh(bodyGeo(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); probe.updateMatrixWorld(true);
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, f = (1 + Math.cos(a)) / 2, y = 2.05 - 0.78 * f * f, d = v3(Math.sin(a), 0, Math.cos(a)); ray.set(d.clone().multiplyScalar(4).setY(y), d.clone().negate()); const h = ray.intersectObject(probe)[0]; const r = h ? Math.hypot(h.point.x, h.point.z) : 0.9; pts.push(v3(d.x * (r + 0.075), y, d.z * (r + 0.075))); }
    const c = new THREE.CatmullRomCurve3(pts, true), n = 84, tg = new THREE.TorusGeometry(0.062, 0.024, 6, 12); for (let i = 0; i < n; i++) { const p = c.getPointAt(i / n), m = add(body, tg, gm, p.x, p.y, p.z); m.lookAt(p.clone().add(c.getTangentAt(i / n))); m.rotateX(Math.PI / 2 * (i % 2)); m.rotateY(Math.PI / 2); }
    const p = pts[0]; const md = new THREE.Group(); md.position.set(0, p.y - 0.24, p.z + 0.09); md.rotation.x = 0.04; body.add(md); add(md, new THREE.CylinderGeometry(0.21, 0.21, 0.06, 28), gm, 0, 0, 0, Math.PI / 2, 0, 0); const t = canvasTex(128, 128, (x) => { x.fillStyle = '#ffd860'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#7a4e00'; x.font = '900 70px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('\u2605', 64, 70); }); add(md, new THREE.CircleGeometry(0.175, 24), std('#ffffff', { map: t, metalness: 0.3, roughness: 0.4 }), 0, 0, 0.034);
  }
  if (o.pearls) { const pm = std('#fff6ea', { roughness: 0.18, metalness: 0.05 }); for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; ell(neckG, pm, 0.075, 0.075, 0.075, Math.sin(a) * 0.765, 2.02 - 0.12 * (1 + Math.cos(a)) / 2, Math.cos(a) * 0.8 + 0.06, 0, 0, 0, 12); } }
  if (o.glasses) { const gm = std('#2a1c14', { roughness: 0.4 }); for (const s of [-1, 1]) { add(head, new THREE.TorusGeometry(0.25, 0.028, 8, 28), gm, s * 0.29, EY, 0.655, 0, s * 0.3, 0).castShadow = false; add(head, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), gm, s * 0.56, EY, 0.33, Math.PI / 2, 0, 0); } add(head, new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), gm, 0, EY, 0.69, 0, 0, Math.PI / 2); }
  const ch = { root, body, head, BN, BH, B0, eyes, jaw, beak, comb, wat, wings, legs, tail, mesh, seated: !!o.seated, legH: 1.36, hen };
  ch.rest = () => { body.position.set(0, ch.seated ? 0 : ch.legH, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1); B0.rotation.set(0, 0, 0); ch.look(0); legs.forEach((l) => { l.hip.rotation.set(ch.seated ? -1.5 : 0, ch.seated ? l.s * 0.14 : 0, 0); l.knee.rotation.set(ch.seated ? 1.1 : 0, 0, 0); l.foot.rotation.set(ch.seated ? 0.3 : 0, ch.seated ? 0 : l.s * 0.2, 0); }); wings.forEach((w) => { w.w.rotation.set(0, 0, w.s * (ch.seated ? 0.22 : 0.4)); }); };
  // the yaw / pitch / roll of a look, shared by the neck and the head
  ch.look = (yaw, pitch = 0, roll = 0) => { BN.rotation.set(pitch * 0.35, yaw * 0.5, roll * 0.5, 'YXZ'); BH.rotation.set(pitch * 0.65, yaw * 0.5, roll * 0.5, 'YXZ'); };
  // { lid: 0 open .. 1 shut, low, tilt: + angry / - worried, brow: height, browS: one brow up, gx, gy: gaze, jaw: 0..1 }
  ch.face = (f) => { for (const e of eyes) { e.gl.visible = (f.lid ?? 0.25) < 0.46; e.lid.rotation.x = lerp(-1.05, 1.15, clamp(f.lid ?? 0.25)); e.low.rotation.x = lerp(1.1, 0.0, clamp(f.low ?? 0)); e.tilt.rotation.z = e.s * (f.tilt ?? 0) * 0.42; e.brow.position.set(0, 0.275 + (f.brow ?? 0) * 0.11 - Math.max(0, f.tilt ?? 0) * 0.05 + (f.browS ? f.browS * e.s * 0.07 : 0), 0.17); e.brow.rotation.z = e.s * (f.tilt ?? 0) * 0.5; e.gz.rotation.set(-(f.gy ?? 0) * 0.45, (f.gx ?? 0) * 0.6 - e.s * 0.44, 0); } jaw.rotation.x = clamp(f.jaw ?? 0) * 0.62; };
  // wing(side -1 | 1, out: lift from the side, fwd: swing forward)
  ch.wing = (s, out, fwd = 0, tw = 0) => { if (ch.seated && out > 0.3 && fwd < 0.9) out = out < 0.5 ? 0.22 : Math.max(out, 1.36); const w = wings[s < 0 ? 0 : 1].w; w.rotation.set(-fwd, s * tw, s * out, 'XYZ'); };
  ch.rest(); ch.face({}); return ch;
}

// ---------------------------------------------------------------- the other passengers
export function makeAnimal(kind, o = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); const c = {
    horse: ['#7a3d1e', '#5a2a12', '#2a1710'], pig: ['#f0a59a', '#e0857c', '#d86f6c'], cow: ['#f2ece0', '#2c2622', '#e8a79a'], sheep: ['#f3ead8', '#3a3230', '#f3ead8'], duck: ['#f6cf4a', '#e6b52e', '#f2841e'] }[kind];
  const A = std(o.color || c[0], { roughness: 0.85 }), B = std(c[1], { roughness: 0.85 }), C = std(c[2], { roughness: 0.8 }), white = std('#fffdf6', { roughness: 0.25 }), black = std('#120c0a', { roughness: 0.15 });
  const shirt = std(o.shirt || '#b5543a', { roughness: 0.9 }), wool = kind === 'sheep', pants = std(o.pants || '#39415a', { roughness: 0.9 });
  const tall = kind === 'horse' ? 1.2 : 1;
  ell(body, wool ? A : shirt, 0.92, 1.3 * tall, 0.8, 0, 1.15, 0); ell(body, A, 0.5, 0.4, 0.45, 0, 2.2 * tall, 0);
  for (const s of [-1, 1]) { add(body, new THREE.CapsuleGeometry(0.2, 0.9, 6, 14), wool ? A : shirt, s * 0.74, 1.3, 0.32, -0.75, 0, s * -0.1); ell(body, wool ? B : A, 0.2, 0.2, 0.22, s * 0.66, 0.9, 0.82); add(body, new THREE.CapsuleGeometry(0.3, 0.9, 6, 14), pants, s * 0.4, 0.25, 0.85, Math.PI / 2, 0, 0); add(body, new THREE.CapsuleGeometry(0.24, 0.8, 6, 14), pants, s * 0.4, -0.35, 1.5); }
  if (wool) { const R = rng(5); for (let i = 0; i < 46; i++) { const u = R() * 6.28, v = R(), k = Math.sqrt(Math.max(0.05, 1 - (v - 0.5) ** 2 * 3.4)); ell(body, A, 0.26, 0.26, 0.26, Math.sin(u) * 0.74 * k, 0.25 + v * 1.9, Math.cos(u) * 0.66 * k, 0, 0, 0, 10); } }
  head.position.y = 2.35 * tall; body.add(head);
  const eye = (x, y, z, r = 0.16, ry = 0.3, lid = 0.5) => { for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * x, y, z); e.rotation.y = s * ry; head.add(e); ell(e, white, r, r * 1.1, r, 0, 0, 0); ell(e, black, r * 0.6, r * 0.7, r * 0.4, -s * 0.02, 0, r * 0.82); add(e, new THREE.SphereGeometry(r * 1.12, 16, 8, 0, 6.2832, 0, Math.PI / 2), wool ? B : A, 0, 0, 0, lerp(-1, 1.1, lid)); } };
  if (kind === 'horse') {
    add(head, new THREE.CapsuleGeometry(0.5, 1.2, 8, 20), A, 0, 0.15, -0.12, 0.25, 0, 0);                                        // the neck
    ell(head, A, 0.48, 0.6, 0.62, 0, 1.18, 0.15); add(head, new THREE.CapsuleGeometry(0.34, 0.85, 8, 20), A, 0, 0.84, 0.66, 2.3, 0, 0); ell(head, B, 0.36, 0.33, 0.36, 0, 0.5, 1.08);
    for (const s of [-1, 1]) { ell(head, black, 0.05, 0.07, 0.05, s * 0.2, 0.55, 1.4); add(head, leaf(0.62, 0.16, 0.1), A, s * 0.28, 2.2, 0.05, 0, 0, s * -0.12); }
    ell(head, std('#f3e2c8', { roughness: 0.85 }), 0.11, 0.5, 0.06, 0, 1.12, 0.79, -0.72, 0, 0);
    for (let i = 0; i < 9; i++) { const u = i / 8; ell(head, C, 0.15, 0.3, 0.22, i % 2 ? 0.05 : -0.05, 1.85 - u * 2.0, 0.12 - 0.66 * Math.sin(Math.min(1, u * 1.5) * 1.3), 0.4, 0, 0, 12); } ell(head, C, 0.16, 0.3, 0.14, 0, 1.68, 0.52, -0.5, 0, 0);
    eye(0.36, 1.28, 0.5, 0.15, 0.55, 0.52);
  } else if (kind === 'pig') {
    ell(head, A, 0.78, 0.7, 0.68, 0, 0.45, 0.08); add(head, new THREE.CylinderGeometry(0.28, 0.3, 0.3, 24), C, 0, 0.36, 0.78, Math.PI / 2, 0, 0); for (const s of [-1, 1]) { ell(head, std('#7a2f30'), 0.06, 0.09, 0.04, s * 0.11, 0.37, 0.925); ell(head, B, 0.2, 0.32, 0.1, s * 0.52, 1.02, 0.05, 0.35, 0, s * -0.35); } eye(0.3, 0.68, 0.6, 0.13, 0.25, 0.45); ell(head, A, 0.6, 0.3, 0.5, 0, -0.1, 0.15);
  } else if (kind === 'cow') {
    ell(head, A, 0.64, 0.72, 0.6, 0, 0.55, 0.08); ell(head, B, 0.34, 0.4, 0.3, 0.32, 0.78, 0.35); ell(head, C, 0.48, 0.32, 0.4, 0, 0.22, 0.5); for (const s of [-1, 1]) { ell(head, std('#7a3a34'), 0.06, 0.07, 0.04, s * 0.18, 0.28, 0.87); ell(head, s > 0 ? B : A, 0.34, 0.14, 0.1, s * 0.78, 0.82, 0, 0, 0, s * -0.3); add(head, new THREE.ConeGeometry(0.1, 0.4, 12), std('#e8d6b0'), s * 0.38, 1.28, 0, 0, 0, s * -0.4); } eye(0.27, 0.74, 0.52, 0.14, 0.3, 0.35);
  } else if (kind === 'sheep') {
    ell(head, B, 0.46, 0.6, 0.5, 0, 0.5, 0.2); const R = rng(9); for (let i = 0; i < 26; i++) { const u = R() * 6.28, r = 0.48 * Math.sqrt(R()); ell(head, A, 0.2, 0.2, 0.2, Math.sin(u) * r, 0.98 + R() * 0.2 - r * 0.4, -0.05 + Math.cos(u) * r, 0, 0, 0, 10); } for (const s of [-1, 1]) ell(head, B, 0.3, 0.12, 0.09, s * 0.6, 0.6, 0.1, 0, 0, s * -0.35); eye(0.22, 0.62, 0.58, 0.13, 0.3, 0.6);
  } else {
    ell(head, A, 0.56, 0.6, 0.56, 0, 0.6, 0.05); ell(head, A, 0.36, 0.5, 0.36, 0, 0.05, 0); ell(head, C, 0.34, 0.07, 0.42, 0, 0.47, 0.66); ell(head, C, 0.29, 0.06, 0.34, 0, 0.36, 0.6); eye(0.24, 0.78, 0.46, 0.14, 0.3, 0.2); ell(head, A, 0.08, 0.2, 0.1, 0, 1.22, -0.1, -0.5, 0, 0);
  }
  if (o.hat) { const hm = std(o.hat, { roughness: 0.9 }), y = { pig: 1.06, cow: 1.2, sheep: 1.2, duck: 1.1, horse: 1.78 }[kind]; add(head, new THREE.CylinderGeometry(0.44, 0.52, 0.4, 28), hm, 0, y + 0.12, 0); add(head, new THREE.CylinderGeometry(0.85, 0.85, 0.06, 32), hm, 0, y - 0.07, 0); add(head, new THREE.CylinderGeometry(0.525, 0.53, 0.1, 28), std('#2a1c14'), 0, y, 0); }
  if (o.phones) { const pm = std('#22242c', { roughness: 0.4 }), y = { pig: 0.5, cow: 0.6, sheep: 0.55, duck: 0.6, horse: 1.2 }[kind], w = { pig: 0.8, cow: 0.66, sheep: 0.56, duck: 0.59, horse: 0.52 }[kind]; for (const s of [-1, 1]) add(head, new THREE.CylinderGeometry(0.24, 0.24, 0.16, 20), pm, s * w, y, 0, 0, 0, Math.PI / 2); add(head, new THREE.TorusGeometry(w + 0.02, 0.05, 8, 24, Math.PI), pm, 0, y, 0).scale.y = 1.15; }
  return { root, body, head, kind, look: (yaw, pitch = 0) => head.rotation.set(pitch, yaw, 0, 'YXZ') };
}
