// ep1026 (remake of "Why Irish Monks Put Their Door 10 Feet Off the Ground", YouTube Short 2s-1caZhL9o): the set kit.
// Units: studs, M = 3.2 studs a metre. The tower stands at the origin; "the cut" is the plane z = 0 (cutaway shots keep z <= 0).
//   rubbleMat(tile)          random-rubble stone (canvas colour + normal map; Voronoi stones, mortar joints)
//   ringWall(o)              a ring of wall between y0..y1 over angles [a0, a1] minus gaps, outer/inner radius functions of y;
//                            angle a is measured from +z toward +x (p = (sin a, cos a) r); the back half is a in [PI/2, 3PI/2]
//   tower()                  the round tower: banded walls (door / window gaps + fillers), full and half (cutaway) versions,
//                            the doors, jambs, floors, ladders, the wooden roof, the stone cap rings, the bell, the foundation
//   church(), hut(), enclosure(), longship(), river(), hills(), hoop(), measure(), helmet(), shield(), spear(), chest(), ladder()
import * as THREE from 'three';
import { clamp, lerp, v3 } from './core.js';

export const M = 3.2;
export const TW = { H: 96, R0: 8.4, R1: 7.0, T0: 2.6, T1: 1.9, ST: 9.6, CAP: 22, DOORA: Math.PI / 2 + 0.45, DOORW: 3.2, DOORH: 6.2 };
export const rOut = (y) => lerp(TW.R0, TW.R1, clamp(y / TW.H));
export const rIn = (y) => rOut(y) - lerp(TW.T0, TW.T1, clamp(y / TW.H));
const R = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const shadowAll = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function canvasTex(w, h, draw, srgb = true) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

// ---------------------------------------------------------------- random rubble: Voronoi stones in mortar
const _rub = {};
function rubbleMaps(seed = 1, base = [158, 156, 150]) {
  const key = seed + ':' + base.join(','); if (_rub[key]) return _rub[key];
  const N = 512, G = 12, cell = N / G, pts = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([(i + 0.15 + 0.7 * R(i * 7 + j * 13 + seed)) * cell, (j + 0.15 + 0.7 * R(i * 3 + j * 29 + seed * 5)) * cell * 1, R(i * 11 + j * 17 + seed * 3)]);
  const col = new Uint8ClampedArray(N * N * 4), hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ci = Math.floor(x / cell), cj = Math.floor(y / cell); let d1 = 1e9, d2 = 1e9, best = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + G) % G, jj = (cj + dj + G) % G, p = pts[jj * G + ii];
      const px = p[0] + (ci + di - ii) * cell, py = p[1] + (cj + dj - jj) * cell, dx = (x - px) * 1.0, dy = (y - py) * 1.35, d = Math.hypot(dx, dy);
      if (d < d1) { d2 = d1; d1 = d; best = p[2]; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1, k = (y * N + x) * 4, n = R(x * 0.37 + y * 1.91) * 0.5 + R(Math.floor(x / 3) + Math.floor(y / 3) * 97) * 0.5;
    const mortar = edge < 3.6;
    const tone = 0.84 + best * 0.26 + (n - 0.5) * 0.14, warm = (best - 0.5) * 12;
    if (mortar) { const m = 0.55 + n * 0.08; col[k] = base[0] * m; col[k + 1] = base[1] * m; col[k + 2] = base[2] * m * 0.95; }
    else { col[k] = base[0] * tone + warm; col[k + 1] = base[1] * tone + warm * 0.4; col[k + 2] = base[2] * tone - warm * 0.2; }
    col[k + 3] = 255;
    hgt[y * N + x] = mortar ? 0 : Math.min(1, (edge - 3.6) / 12) ** 0.6 * 0.8 + n * 0.2;
  }
  const map = canvasTex(N, N, (g) => g.putImageData(new ImageData(col, N, N), 0, 0));
  const nrm = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = (a, b) => hgt[((b + N) % N) * N + ((a + N) % N)], dx = (h(x + 1, y) - h(x - 1, y)) * 3.2, dy = (h(x, y + 1) - h(x, y - 1)) * 3.2;
    const l = Math.hypot(dx, dy, 1), k = (y * N + x) * 4; nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[k + 3] = 255;
  }
  const normal = canvasTex(N, N, (g) => g.putImageData(new ImageData(nrm, N, N), 0, 0), false);
  return (_rub[key] = { map, normal });
}
// tile: studs per texture repeat (UVs are in studs / tile already, so the material just needs the maps)
export function rubbleMat(o = {}) {
  const s = rubbleMaps(o.seed ?? 1, o.base ?? [158, 156, 150]);
  return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, normalScale: new THREE.Vector2(1.3, 1.3), color: o.tint ?? '#ffffff', roughness: 0.93, side: o.side ?? THREE.FrontSide });
}
export function plankMat(base = '#7a5232', o = {}) {
  const map = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); const n = 4, bw = W / n;
    for (let i = 0; i < n; i++) { const c = new THREE.Color(base).offsetHSL(0, (R(i) - 0.5) * 0.06, (R(i + 3) - 0.5) * 0.1); g.fillStyle = '#' + c.getHexString(); g.fillRect(i * bw + 1, 0, bw - 2, H);
      for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(30,15,5,${0.1 + R(i * 40 + k) * 0.15})`; g.lineWidth = 1; const x = i * bw + 4 + R(i * 9 + k) * (bw - 8); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, H * 0.3, x - 4, H * 0.7, x, H); g.stroke(); }
      g.fillStyle = 'rgba(20,10,4,0.55)'; g.fillRect(i * bw, 0, 2, H); }
  });
  map.repeat.set(o.rx ?? 1, o.ry ?? 1);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.78, color: '#ffffff' });
}
export function earthMat() {
  const map = canvasTex(512, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8a4a2c'); gr.addColorStop(1, '#6e3520'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { const k = R(i) * 40 - 20; g.fillStyle = `rgba(${150 + k},${80 + k * 0.6},${50 + k * 0.4},0.35)`; g.fillRect(R(i + 1) * W, R(i + 2) * H, 2, 2); }
    for (let i = 0; i < 160; i++) { const s = 2 + R(i + 5) * 7; g.fillStyle = `rgba(${120 + R(i) * 60},${100 + R(i) * 40},${80 + R(i) * 30},0.85)`; g.beginPath(); g.ellipse(R(i + 3) * W, R(i + 4) * H, s, s * 0.7, R(i) * 3, 0, 7); g.fill(); }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.97 });
}
export function grassMat(rep = 1) {
  const map = canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#4f8232'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14000; i++) { const x = R(i) * W, y = R(i + 0.5) * H, l = 3 + R(i + 0.7) * 6; g.strokeStyle = i % 4 ? `rgba(${60 + R(i + 1) * 70},${115 + R(i + 2) * 60},${30 + R(i + 3) * 25},0.6)` : `rgba(28,62,22,0.55)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R(i + 4) - 0.5) * 3, y - l); g.stroke(); }
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${90 + R(i + 9) * 50},${130 + R(i + 8) * 40},40,0.16)`; g.beginPath(); g.arc(R(i + 5) * W, R(i + 6) * H, 20 + R(i + 7) * 60, 0, 7); g.fill(); }
  });
  map.repeat.set(rep, rep);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

// ---------------------------------------------------------------- a ring of wall
// o: { y0, y1, a0, a1, gaps: [[a, b]], ro: f(y), ri: f(y), seg (per full turn), tile }
export function ringWall(o) {
  const ro = o.ro ?? rOut, ri = o.ri ?? rIn, tile = o.tile ?? 7, segN = o.seg ?? 96, y0 = o.y0, y1 = o.y1;
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, gaps = (o.gaps || []).slice().sort((p, q) => p[0] - q[0]);
  // the solid angle intervals
  const ivs = []; let s = a0;
  for (const [g0, g1] of gaps) { if (g1 <= a0 || g0 >= a1) continue; if (g0 > s) ivs.push([s, g0]); s = Math.max(s, g1); }
  if (s < a1) ivs.push([s, a1]);
  const P = [], N = [], UV = [], I = [];
  const quad = (p0, p1, p2, p3, n, uv) => { const b = P.length / 3; for (const p of [p0, p1, p2, p3]) P.push(p.x, p.y, p.z); for (let k = 0; k < 4; k++) N.push(n[k].x, n[k].y, n[k].z); for (const u of uv) UV.push(u[0], u[1]); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const pt = (a, r, y) => v3(Math.sin(a) * r, y, Math.cos(a) * r);
  const radial = (a) => v3(Math.sin(a), 0, Math.cos(a));
  for (const [s0, s1] of ivs) {
    const n = Math.max(1, Math.ceil((s1 - s0) / (Math.PI * 2) * segN));
    for (let k = 0; k < n; k++) {
      const a = s0 + (s1 - s0) * k / n, b = s0 + (s1 - s0) * (k + 1) / n;
      // outer (slope normal from the taper)
      const sl = (ro(y0) - ro(y1)) / (y1 - y0), no = (x) => radial(x).add(v3(0, sl, 0)).normalize();
      quad(pt(a, ro(y0), y0), pt(b, ro(y0), y0), pt(b, ro(y1), y1), pt(a, ro(y1), y1), [no(a), no(b), no(b), no(a)],
        [[a * ro(y0) / tile, y0 / tile], [b * ro(y0) / tile, y0 / tile], [b * ro(y1) / tile, y1 / tile], [a * ro(y1) / tile, y1 / tile]]);
      // inner
      const sli = (ri(y0) - ri(y1)) / (y1 - y0), ni = (x) => radial(x).add(v3(0, sli, 0)).normalize().negate();
      quad(pt(b, ri(y0), y0), pt(a, ri(y0), y0), pt(a, ri(y1), y1), pt(b, ri(y1), y1), [ni(b), ni(a), ni(a), ni(b)],
        [[b * ri(y0) / tile, y0 / tile], [a * ri(y0) / tile, y0 / tile], [a * ri(y1) / tile, y1 / tile], [b * ri(y1) / tile, y1 / tile]]);
      // top, bottom
      const up = v3(0, 1, 0), dn = v3(0, -1, 0), tp = (p) => [p.x / tile, p.z / tile];
      { const q = [pt(a, ro(y1), y1), pt(b, ro(y1), y1), pt(b, ri(y1), y1), pt(a, ri(y1), y1)]; quad(q[0], q[1], q[2], q[3], [up, up, up, up], q.map(tp)); }
      { const q = [pt(b, ro(y0), y0), pt(a, ro(y0), y0), pt(a, ri(y0), y0), pt(b, ri(y0), y0)]; quad(q[0], q[1], q[2], q[3], [dn, dn, dn, dn], q.map(tp)); }
    }
    // the end faces (door / window jambs and the cut)
    for (const [ae, sgn] of [[s0, -1], [s1, 1]]) {
      const nrm = v3(Math.cos(ae), 0, -Math.sin(ae)).multiplyScalar(sgn);
      const q = [pt(ae, ri(y0), y0), pt(ae, ro(y0), y0), pt(ae, ro(y1), y1), pt(ae, ri(y1), y1)];
      const uv = [[ri(y0) / tile, y0 / tile], [ro(y0) / tile, y0 / tile], [ro(y1) / tile, y1 / tile], [ri(y1) / tile, y1 / tile]];
      if (sgn < 0) quad(q[0], q[1], q[2], q[3], [nrm, nrm, nrm, nrm], uv); else quad(q[1], q[0], q[3], q[2], [nrm, nrm, nrm, nrm], [uv[1], uv[0], uv[3], uv[2]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  return g;
}

// ---------------------------------------------------------------- props
export function ladder(len = 11, w = 1.5, mat) {
  const g = new THREE.Group(), m = mat ?? std('#7a5634', { roughness: 0.85 });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, len, 0.26), m); r.position.set(s * w / 2, len / 2, 0); g.add(r); }
  for (let y = 0.9; y < len - 0.3; y += 1.05) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, w, 6), m); r.rotation.z = Math.PI / 2; r.position.set(0, y, 0); g.add(r); }
  g.len = len; g.rung = 1.05; return shadowAll(g);
}
export function chest(s = 1) {
  const g = new THREE.Group(), wood = std('#6b3f22', { roughness: 0.7 }), gold = std('#d8a83a', { roughness: 0.35, metalness: 0.7 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.0), wood); b.position.y = 0.5; g.add(b);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 12, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.position.y = 1.0; g.add(lid);
  for (const x of [-0.55, 0.55]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.02, 1.04), gold); band.position.set(x, 0.5, 0); g.add(band);
    const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 12, 1, false, 0, Math.PI), gold); bl.rotation.z = Math.PI / 2; bl.position.set(x, 1.0, 0); g.add(bl); }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.08), gold); lock.position.set(0, 0.8, 0.52); g.add(lock);
  g.scale.setScalar(s); return shadowAll(g);
}
export function helmet(r = 0.95) {
  const g = new THREE.Group(), iron = std('#8b8f96', { roughness: 0.35, metalness: 0.75 }), band = std('#5e5248', { roughness: 0.5, metalness: 0.5 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), iron); g.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.09, 6, 28), band); rim.rotation.x = Math.PI / 2; rim.position.y = Math.cos(Math.PI * 0.55) * r + 0.05; g.add(rim);
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.06, 5, 24, Math.PI * 0.55), band); s.rotation.set(0, k * Math.PI / 2, Math.PI / 2 - Math.PI * 0.275 + Math.PI * 0.275); s.rotation.order = 'YXZ'; s.rotation.set(0, k * Math.PI / 2, 0); const h = new THREE.Group(); s.rotation.set(0, 0, Math.PI * 0.225); h.add(s); h.rotation.y = k * Math.PI / 2; g.add(h); }
  const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.18, r * 0.75, 0.12), band); nasal.position.set(0, rim.position.y - r * 0.32, r * 0.97); g.add(nasal);
  return shadowAll(g);
}
export function shield(r = 1.35, c1 = '#b8322a', c2 = '#e8dcc0') {
  const g = new THREE.Group();
  const tex = canvasTex(256, 256, (x, W, H) => { const n = 8; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? c1 : c2; x.beginPath(); x.moveTo(W / 2, H / 2); x.arc(W / 2, H / 2, W / 2, i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2); x.fill(); }
    for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(40,20,10,${R(i) * 0.15})`; x.fillRect(R(i + 1) * W, R(i + 2) * H, 2, 2); } });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 32), [std('#5a3a20'), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), std('#5a3a20')]);
  face.rotation.x = Math.PI / 2; g.add(face);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#9aa0a8', { metalness: 0.8, roughness: 0.3 })); boss.rotation.x = Math.PI / 2; boss.position.z = 0.07; g.add(boss);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 40), std('#6e7076', { metalness: 0.7, roughness: 0.4 })); g.add(rim);
  return shadowAll(g);
}
export function spear(len = 8) {
  const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 6), std('#6e4a2a')); sh.position.y = len / 2; g.add(sh);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 4), std('#a9aeb6', { metalness: 0.8, roughness: 0.3 })); tip.position.y = len + 0.4; g.add(tip);
  return shadowAll(g);
}
export function axe(len = 3.2) {
  const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 6), std('#6e4a2a')); sh.position.y = len / 2; g.add(sh);
  const sp = new THREE.Shape(); sp.moveTo(0, -0.25); sp.lineTo(0.7, -0.55); sp.quadraticCurveTo(0.95, 0, 0.7, 0.55); sp.lineTo(0, 0.25); sp.lineTo(0, -0.25);
  const hd = new THREE.Mesh(new THREE.ExtrudeGeometry(sp, { depth: 0.1, bevelEnabled: false }), std('#a9aeb6', { metalness: 0.8, roughness: 0.3 })); hd.position.set(0.05, len - 0.5, -0.05); g.add(hd);
  return shadowAll(g);
}
// basketball hoop (a 3 m rim at 9.6 studs)
export function hoop() {
  const g = new THREE.Group(), white = std('#f2f2f0', { roughness: 0.4 }), red = std('#d8382c', { roughness: 0.5 }), grey = std('#3a3d42', { metalness: 0.5, roughness: 0.4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 12.2, 10), grey); pole.position.set(0, 6.1, -2.6); g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 2.2), grey); arm.position.set(0, 11.0, -1.6); g.add(arm);
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 0.15), white); board.position.set(0, 11.2, -0.45); g.add(board);
  for (const [w, h, x, y] of [[2.0, 0.12, 0, 10.2], [2.0, 0.12, 0, 11.4], [0.12, 1.3, -0.94, 10.8], [0.12, 1.3, 0.94, 10.8]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), red); b.position.set(x, y, -0.36); g.add(b); }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 6, 28), std('#e0602a', { metalness: 0.4, roughness: 0.4 })); rim.rotation.x = Math.PI / 2; rim.position.set(0, 9.6, 0.55); g.add(rim);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.55, 1.3, 14, 3, true), new THREE.MeshStandardMaterial({ color: '#ffffff', wireframe: true })); net.position.set(0, 8.95, 0.55); g.add(net);
  return shadowAll(g);
}
// a yellow measuring line with end ticks (MeshBasic: no light, as the reference's overlay)
export function measure(h) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffe07a', toneMapped: false });
  const ln = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), m); g.add(ln);
  const t0 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.16), m), t1 = t0.clone(); g.add(t0, t1);
  g.set = (k) => { const hh = Math.max(0.01, h * k); ln.scale.y = hh; ln.position.y = hh / 2; t1.position.y = hh; t1.visible = k > 0.02; };
  g.set(1); g.h = h; return g;
}
// a bronze bell (lathe), its clapper; hangs from its crown at the origin
export function bell(s = 1) {
  const pts = [[0.0, 0], [0.35, -0.05], [0.5, -0.3], [0.56, -0.8], [0.62, -1.15], [0.78, -1.42], [0.86, -1.52], [0.8, -1.55], [0.6, -1.4], [0.5, -1.1], [0.44, -0.75], [0.38, -0.3], [0.0, -0.22]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  const g = new THREE.Group(), br = std('#b8803a', { metalness: 0.85, roughness: 0.3 });
  const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), br); g.add(b);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18 * s, 0.06 * s, 6, 12), br); crown.position.y = 0.12 * s; g.add(crown);
  const cl = new THREE.Group(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 1.1 * s, 6), std('#3a3530', { metalness: 0.6 })); rod.position.y = -0.6 * s; cl.add(rod);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 10, 8), std('#3a3530', { metalness: 0.6 })); ball.position.y = -1.2 * s; cl.add(ball); cl.position.y = -0.2 * s; g.add(cl); g.clapper = cl;
  return shadowAll(g);
}

// ---------------------------------------------------------------- the tower
// tw.setCut(bool), tw.groundDoor(k 0..1 open), tw.raisedDoor(k), tw.windows(k), tw.floors(n visible), tw.capRings(n), ...
export function tower() {
  const T = TW, G = new THREE.Group(), stone = rubbleMat({ seed: 3 }), stoneIn = rubbleMat({ seed: 5, tint: '#e4dccc' });
  const DA = T.DOORA, dw = T.DOORW / 2;
  const gapD = (y) => { const r = rOut(y); return [DA - dw / r, DA + dw / r]; };
  const WIN = [0, 1, 2, 3].map((k) => Math.PI / 4 + k * Math.PI / 2), winW = 1.4;
  const gapW = (a) => [a - winW / rOut(88), a + winW / rOut(88)];
  const bands = [
    { y0: 0, y1: T.DOORH, gd: 'ground' }, { y0: T.DOORH, y1: T.ST }, { y0: T.ST, y1: T.ST + T.DOORH, gd: 'raised' },
    { y0: T.ST + T.DOORH, y1: 86.6 }, { y0: 86.6, y1: 91.4, gw: true }, { y0: 91.4, y1: T.H },
  ];
  // two copies of every piece: full (a 0..2PI) and half (the back half, a PI/2..3PI/2)
  const half = [Math.PI / 2, Math.PI * 1.5];
  const mk = (geo, m = stone) => { const me = new THREE.Mesh(geo, [m, stoneIn][0]); me.castShadow = true; me.receiveShadow = true; G.add(me); return me; };
  const pieces = { full: [], half: [], fillG: [], fillR: [], fillW: [] };
  for (const b of bands) {
    const gaps = b.gd ? [gapD(b.y0)] : b.gw ? WIN.map(gapW) : [];
    pieces.full.push(mk(ringWall({ y0: b.y0, y1: b.y1, gaps })));
    pieces.half.push(mk(ringWall({ y0: b.y0, y1: b.y1, gaps, a0: half[0], a1: half[1] })));
    if (b.gd) for (const hv of [0, 1]) { const g0 = gapD(b.y0); const f = mk(ringWall({ y0: b.y0, y1: b.y1, a0: g0[0], a1: g0[1] })); (b.gd === 'ground' ? pieces.fillG : pieces.fillR).push(f); if (hv) f.visible = false; }
    if (b.gw) for (const a of WIN) { const g0 = gapW(a); const f = mk(ringWall({ y0: b.y0, y1: b.y1, a0: g0[0], a1: g0[1] })); f.userData.a = a; pieces.fillW.push(f); }
  }
  // the foundation: a footing a little wider than the wall, barely knee deep (0.6 m)
  const FD = 0.6 * M;
  const foot = { full: mk(ringWall({ y0: -FD, y1: 0, ro: () => T.R0 + 0.7, ri: () => rIn(0) - 0.4 })), half: mk(ringWall({ y0: -FD, y1: 0, ro: () => T.R0 + 0.7, ri: () => rIn(0) - 0.4, a0: half[0], a1: half[1] })) };
  // the inside walls a touch lighter (lime-washed look under the warm key): the half pieces' inner faces share the stone; fine
  // dressed stone jambs round the raised door + the window reveals
  const dressed = std('#d9d2c2', { roughness: 0.75 });
  const jambs = new THREE.Group(); G.add(jambs);
  { const r = rOut(T.ST + 3), c = v3(Math.sin(DA) * r, 0, Math.cos(DA) * r), out = v3(Math.sin(DA), 0, Math.cos(DA)), side = v3(Math.cos(DA), 0, -Math.sin(DA));
    const put = (w, h, along, y, d = 0.42) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dressed); b.position.copy(c).addScaledVector(side, along).addScaledVector(out, -0.02).setY(y); b.rotation.y = DA; b.castShadow = b.receiveShadow = true; jambs.add(b); };
    for (let k = 0; k < 4; k++) { const long = k % 2 === 0, y = T.ST + 0.75 + k * 1.45; for (const s of [-1, 1]) put(long ? 1.5 : 0.9, 1.3, s * (dw + (long ? 0.55 : 0.25)), y); }
    put(T.DOORW + 2.2, 1.1, 0, T.ST + T.DOORH + 0.55); put(T.DOORW + 1.0, 0.45, 0, T.ST - 0.2, 0.9); }
  jambs.visible = false;
  // the oak doors (ground + raised): planks with iron straps, hinged at one jamb, opening inward
  const oak = plankMat('#7a4e2c', { rx: 1, ry: 1 }), iron = std('#2e2c2a', { metalness: 0.6, roughness: 0.45 });
  const door = (y0) => { const r = rIn(y0) + (rOut(y0) - rIn(y0)) * 0.55, piv = new THREE.Group(); const h0 = new THREE.Vector3(Math.sin(DA - dw / r * 0.98) * r, y0, Math.cos(DA - dw / r * 0.98) * r);
    piv.position.copy(h0); piv.rotation.y = DA; G.add(piv);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(T.DOORW * 0.96, T.DOORH - 0.1, 0.35), oak); pl.position.set(T.DOORW * 0.48, T.DOORH / 2, 0); piv.add(pl);
    for (const y of [0.9, 3.0, 5.1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(T.DOORW * 0.92, 0.28, 0.42), iron); s.position.set(T.DOORW * 0.48, y, 0); piv.add(s);
      for (let k = 0; k < 5; k++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), iron); n.position.set(0.3 + k * 0.62, y, 0.23); piv.add(n); } }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 5, 12), iron); ring.position.set(T.DOORW * 0.82, T.DOORH * 0.5, 0.25); piv.add(ring);
    shadowAll(piv); piv.open = (k) => { piv.rotation.y = DA + k * 1.6; }; piv.open(0); return piv; };
  const doorG = door(0), doorR = door(T.ST);
  // floors (half discs, the back half) with a ladder hole each, ladders between
  const plank = plankMat('#8a5c36', { rx: 0.25, ry: 0.25 });
  const floors = [], ladders = [];
  for (let i = 1; i <= 9; i++) {
    const y = i * T.ST, r = rIn(y) - 0.05, sh = new THREE.Shape();
    sh.moveTo(r, 0); for (let k = 0; k <= 32; k++) { const a = k / 32 * Math.PI; sh.lineTo(Math.cos(a) * r, -Math.sin(a) * r); } sh.lineTo(r, 0);
    const hx = (i % 2 ? 1 : -1) * r * 0.42, hz = -r * 0.42; const hole = new THREE.Path(); hole.moveTo(hx - 1.0, hz - 0.9); hole.lineTo(hx + 1.0, hz - 0.9); hole.lineTo(hx + 1.0, hz + 0.9); hole.lineTo(hx - 1.0, hz + 0.9); hole.lineTo(hx - 1.0, hz - 0.9);
    if (i < 9) sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: false }); geo.rotateX(Math.PI / 2);
    const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 0.5, uv.getY(k) * 0.5);
    const fl = new THREE.Mesh(geo, plank); fl.position.y = y; fl.castShadow = fl.receiveShadow = true; G.add(fl);
    // joists under it
    for (const jx of [-r * 0.5, 0, r * 0.5]) { const jl = Math.sqrt(Math.max(0, r * r - jx * jx)); const j = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, jl), std('#5e3c22')); j.position.set(jx, y - 0.8, -jl / 2); j.castShadow = true; fl.add(j); j.position.y = -0.8; }
    fl.hole = v3(hx, y, hz); floors.push(fl);
    if (i < 9) { const ld = ladder(T.ST + 0.9); ld.position.set(hx, y, hz - 0.35); ld.rotation.x = -0.1; ld.rotation.y = 0; G.add(ld); ld.visible = false; ladders.push(ld); fl.ladder = ld; }
  }
  // the ground-floor ladder (inside the door, the floor of the raised door storey is floors[0]); the outside ladder is the episode's
  // the wooden roof (a shingled cone) that would burn
  const shingle = canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#6a4a30'; g.fillRect(0, 0, W, H); const rows = 10, rh = H / rows;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 8; c++) { const x = (c + (r % 2) * 0.5) * W / 8; const k = R(r * 13 + c) * 30; g.fillStyle = `rgb(${110 + k},${78 + k * 0.7},${50 + k * 0.5})`; g.fillRect(x + 1, r * rh + 1, W / 8 - 2, rh - 1); g.fillStyle = 'rgba(30,18,8,0.5)'; g.fillRect(x, r * rh + rh - 3, W / 8, 3); } });
  shingle.repeat.set(6, 4);
  const roofW = new THREE.Mesh(new THREE.ConeGeometry(T.R1 + 1.3, 20, 40, 1, true), new THREE.MeshStandardMaterial({ map: shingle, roughness: 0.85, side: THREE.DoubleSide }));
  roofW.position.y = T.H + 10; roofW.castShadow = true; G.add(roofW); roofW.visible = false;
  // the stone cap: rings stepping inward (corbelled), outer faces on the cone line; full + half copies; the capstone
  const CAPN = 9, capH = T.CAP, coneR = (y) => T.R1 * (1 - (y - T.H) / capH);
  const caps = { full: [], half: [] };
  for (let k = 0; k < CAPN; k++) {
    const y0 = T.H + k * capH / (CAPN + 1), y1 = T.H + (k + 1) * capH / (CAPN + 1), rin = Math.max(0.15, coneR(y1) - 1.8 + 0.05 * k);
    const o = { y0, y1, ro: coneR, ri: () => Math.min(rin, coneR(y1) - 0.3), seg: 64, tile: 6 };
    caps.full.push(mk(ringWall(o))); caps.half.push(mk(ringWall({ ...o, a0: half[0], a1: half[1] })));
  }
  const capstone = new THREE.Mesh(new THREE.ConeGeometry(coneR(T.H + CAPN * capH / (CAPN + 1)) + 0.02, capH / (CAPN + 1) + 0.02, 12), stone); capstone.position.y = T.H + capH * (CAPN + 0.5) / (CAPN + 1); capstone.castShadow = true; G.add(capstone);
  // the bell beam + the bell in the top storey
  const beam = new THREE.Mesh(new THREE.BoxGeometry(rIn(90) * 2 - 0.2, 0.7, 0.8), std('#5e3c22')); beam.position.set(0, 91.0, -1.2); beam.castShadow = true; G.add(beam);
  const bl = bell(1.6); bl.position.set(0, 90.6, -1.2); G.add(bl);
  // the stacking intro: ten full storey rings that drop in
  const stack = []; for (let i = 0; i < 10; i++) { const m = mk(ringWall({ y0: i * T.ST, y1: (i + 1) * T.ST - 0.02 })); stack.push(m); }
  // ghost cone (the planned cap): cyan edges
  const ghost = new THREE.Group(); { const cg = new THREE.ConeGeometry(T.R1, capH, 24, 1, true); const e = new THREE.LineSegments(new THREE.EdgesGeometry(cg, 1), new THREE.LineBasicMaterial({ color: '#7ff5ff', toneMapped: false })); ghost.add(e);
    const f = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#6fe8f2', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ghost.add(f); ghost.position.y = T.H + capH / 2; G.add(ghost); }

  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(rIn(84) - 0.06, rIn(0) - 0.06, 84, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#2a231c', side: THREE.BackSide }));
  shroud.position.y = 42; G.add(shroud);
  const tw = { group: G, shroud, pieces, foot, jambs, doorG, doorR, floors, ladders, roofW, caps, capstone, beam, bell: bl, stack, ghost, WIN, coneR, CAPN };
  // the state, set per frame
  tw.set = (s) => {
    const cut = !!s.cut, mode = s.stack != null;   // stacking intro: only the dropping rings
    pieces.full.forEach((m) => { m.visible = !cut && !mode; }); pieces.half.forEach((m) => { m.visible = cut && !mode; });
    foot.full.visible = !cut && !mode; foot.half.visible = cut && !mode;
    // fillers: ground door gap filled unless open; raised door gap filled until it exists; windows filled until they pop
    pieces.fillG.forEach((m, i) => { m.visible = !mode && !s.groundDoor && (i === 0 ? !cut : false); });
    pieces.fillR.forEach((m, i) => { m.visible = !mode && !s.raisedDoor && (i === 0 ? !cut : false); });
    // a half filler: the door gaps are inside the back half, so the half view needs fillers too: reuse the full fillers (they sit in the back half)
    if (cut && !mode) { if (!s.groundDoor) pieces.fillG[0].visible = true; if (!s.raisedDoor) pieces.fillR[0].visible = true; }
    pieces.fillW.forEach((m, i) => { const a = m.userData.a, inBack = a > Math.PI / 2 && a < Math.PI * 1.5; m.visible = !mode && !(s.windows > i) && (!cut || inBack); });
    jambs.visible = !mode && !!s.raisedDoor; jambs.scale.setScalar(Math.max(1e-3, s.jambK ?? 1));
    doorG.visible = !mode && !!s.groundDoor && (s.groundOpen ?? 0) >= 0; doorG.open(s.groundOpen ?? 0);
    doorR.visible = !mode && !!s.raisedDoor; doorR.open(s.raisedOpen ?? 0);
    floors.forEach((f, i) => { f.visible = cut && !mode && i < (s.floors ?? 9); });
    ladders.forEach((l, i) => { l.visible = cut && !mode && i < (s.ladders ?? 0); });
    roofW.visible = !mode && !!s.roofW;
    const nc = s.capRings ?? CAPN;
    caps.full.forEach((m, i) => { m.visible = !cut && !mode && i < nc; }); caps.half.forEach((m, i) => { m.visible = cut && !mode && i < nc; });
    capstone.visible = !mode && nc > CAPN;
    beam.visible = !mode && !!s.bell; bl.visible = !mode && !!s.bell;
    stack.forEach((m, i) => { m.visible = mode && s.stack > i; });
    ghost.visible = !!s.ghost; shroud.visible = !cut && !mode;
  };
  return tw;
}

// ---------------------------------------------------------------- the monastery
export function church() {
  const g = new THREE.Group(), st = rubbleMat({ seed: 7, base: [176, 166, 150] }), L = 26, Wd = 15, Hh = 12;
  const box = (w, h, d, x, y, z, m = st) => { const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 7, uv.getY(i) * dims[f][1] / 7); }
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); g.add(me); return me; };
  // the nave walls with the west door (facing -x: toward the tower)
  box(L, Hh, 1.6, 0, Hh / 2, Wd / 2 - 0.8); box(L, Hh, 1.6, 0, Hh / 2, -Wd / 2 + 0.8); box(1.6, Hh, Wd, L / 2 - 0.8, Hh / 2, 0);
  box(1.6, Hh, (Wd - 4.2) / 2, -L / 2 + 0.8, Hh / 2, Wd / 4 + 1.05); box(1.6, Hh, (Wd - 4.2) / 2, -L / 2 + 0.8, Hh / 2, -Wd / 4 - 1.05); box(1.6, Hh - 7, 4.2, -L / 2 + 0.8, 7 + (Hh - 7) / 2, 0);
  const dark = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 4.2), std('#1e1610', { roughness: 1 })); dark.position.set(-L / 2 + 1.3, 3.5, 0); g.add(dark);
  const lint = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 5.4), std('#d9d2c2')); lint.position.set(-L / 2 + 0.8, 7.45, 0); g.add(lint);
  // gables + a steep stone-slab roof
  const gab = new THREE.Shape(); gab.moveTo(-Wd / 2, 0); gab.lineTo(Wd / 2, 0); gab.lineTo(0, 9); gab.lineTo(-Wd / 2, 0);
  for (const x of [-L / 2 + 0.8, L / 2 - 0.8]) { const gg = new THREE.ExtrudeGeometry(gab, { depth: 1.6, bevelEnabled: false }); gg.translate(0, 0, -0.8); const uv = gg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 7, uv.getY(k) / 7); const m = new THREE.Mesh(gg, st); m.rotation.y = Math.PI / 2; m.position.set(x, Hh, 0); g.add(m); }
  const slate = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#5a5e62'; c.fillRect(0, 0, W, H); for (let r = 0; r < 12; r++) for (let k = -1; k < 9; k++) { const x = (k + (r % 2) * 0.5) * W / 8, q = R(r * 9 + k) * 26; c.fillStyle = `rgb(${84 + q},${88 + q},${92 + q})`; c.fillRect(x + 1, r * H / 12 + 1, W / 8 - 2, H / 12 - 1); } });
  slate.repeat.set(4, 3);
  const sl = Math.hypot(Wd / 2 + 1, 9.6);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L + 2, 0.6, sl), new THREE.MeshStandardMaterial({ map: slate, roughness: 0.7 })); r.position.set(0, Hh + 4.6, s * (Wd / 4 + 0.2)); r.rotation.x = s * Math.atan2(9.6, Wd / 2 + 1); g.add(r); }
  const cross = new THREE.Group(); { const m = std('#d9d2c2'); const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3, 0.5), m); const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.8), m); b.position.y = 0.5; const r = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.12, 6, 16), m); r.rotation.y = Math.PI / 2; r.position.y = 0.5; cross.add(a, b, r); }
  cross.position.set(-L / 2 + 0.8, Hh + 10.4, 0); g.add(cross);
  g.door = v3(-L / 2 - 0.5, 0, 0); g.L = L; g.Wd = Wd;
  return shadowAll(g);
}
export function hut(r = 5) {
  const g = new THREE.Group(), st = rubbleMat({ seed: 11, base: [160, 156, 146] });
  const geo = new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2 * Math.PI * r / 6, uv.getY(k) * r * 1.6 / 6);
  const d = new THREE.Mesh(geo, st); d.scale.y = 1.25; g.add(d);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.6, 2.0), std('#1a140e', { roughness: 1 })); door.position.set(0, 1.8, r - 0.6); g.add(door);
  const lint = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.6, 1.4), std('#cfc8b8')); lint.position.set(0, 3.9, r - 0.35); g.add(lint);
  return shadowAll(g);
}
// the low dry-stone enclosure (a ring, with gaps)
export function enclosure(rad = 74, gaps = []) {
  const st = rubbleMat({ seed: 13, base: [150, 148, 138] });
  const o = { y0: 0, y1: 2.6, ro: () => rad + 1.1, ri: () => rad - 1.1, gaps, seg: 220, tile: 5 };
  const full = new THREE.Mesh(ringWall(o), st), half = new THREE.Mesh(ringWall({ ...o, a0: Math.PI / 2, a1: Math.PI * 1.5 }), st);
  for (const m of [full, half]) { m.castShadow = m.receiveShadow = true; }
  const g = new THREE.Group(); g.add(full, half); g.setCut = (c) => { full.visible = !c; half.visible = c; }; g.setCut(false); return g;
}
// a longship: a lofted hull, a mast and a striped sail, shields on the rail, oars
export function longship(L = 34) {
  const g = new THREE.Group(), n = 28, m = 9, P = [], I = [], UV = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = (u - 0.5) * L, w = Math.sin(Math.PI * u) ** 0.7 * 3.6, sheer = 2.2 + 3.6 * Math.abs(u - 0.5) ** 2.4 * 8, keel = -1.6 * Math.sin(Math.PI * u) ** 0.5;
    for (let j = 0; j <= m; j++) { const v = j / m, a = Math.PI * v; P.push(x, lerp(keel, sheer, Math.sin(a * 0.5) ** 1.6 * (v <= 0.5 ? 1 : 1)) * 1 + (v > 0.5 ? 0 : 0), -Math.cos(a) * w); UV.push(u * 6, v * 2); } }
  // y: from the keel (v = 0.5) up to the sheer at both rails: rebuild y properly
  for (let i = 0; i <= n; i++) { const u = i / n, sheer = 2.2 + 3.6 * Math.abs(u - 0.5) ** 2.4 * 8, keel = -1.6 * Math.sin(Math.PI * u) ** 0.5;
    for (let j = 0; j <= m; j++) { const v = j / m, s = Math.abs(v - 0.5) * 2; P[(i * (m + 1) + j) * 3 + 1] = lerp(keel, sheer, s ** 1.5); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.computeVertexNormals();
  const hull = new THREE.Mesh(geo, Object.assign(plankMat('#5e3a20', { rx: 1, ry: 3 }), { side: THREE.DoubleSide })); g.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(L * 0.8, 0.3, 5.4), plankMat('#7a5232', { rx: 4, ry: 1 })); deck.position.y = 1.0; g.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 20, 8), std('#5e3c22')); mast.position.y = 11; g.add(mast);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 14, 6), std('#5e3c22')); yard.rotation.x = Math.PI / 2; yard.position.y = 19.5; g.add(yard);
  const sailT = canvasTex(256, 256, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#c8302a' : '#f0e6d2'; c.fillRect(0, i * H / 8, W, H / 8 + 1); } for (let i = 0; i < 2000; i++) { c.fillStyle = `rgba(80,40,20,${R(i) * 0.08})`; c.fillRect(R(i + 1) * W, R(i + 2) * H, 3, 3); } });
  const sg = new THREE.PlaneGeometry(13, 11, 12, 8); { const p = sg.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, 1.4 * Math.cos(x / 13 * Math.PI) * (0.6 + 0.4 * (y / 11 + 0.5))); } sg.computeVertexNormals(); }
  const sail = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: sailT, roughness: 0.85, side: THREE.DoubleSide })); sail.rotation.y = Math.PI / 2; sail.position.set(0.9, 13.8, 0); g.add(sail); g.sail = sail;
  const cols = [['#b8322a', '#e8dcc0'], ['#2f5f9a', '#e8dcc0'], ['#d9a52e', '#3a2a1a'], ['#2e6a3a', '#e8dcc0']];
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const sh = shield(1.0, ...cols[(k + (s > 0 ? 1 : 0)) % 4]); const x = (k - 3) * 3.0; const u = x / L + 0.5, w = Math.sin(Math.PI * u) ** 0.7 * 3.6; sh.position.set(x, 1.9, s * (w + 0.05)); sh.rotation.y = s > 0 ? 0 : Math.PI; g.add(sh); }
  const oars = []; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const o = new THREE.Group(), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 5), std('#8a6440')); sh.rotation.x = Math.PI / 2; sh.position.z = s * 4.5; o.add(sh); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 1.6), std('#8a6440')); bl.position.z = s * 8.6; o.add(bl);
    const x = (k - 2.5) * 3.0 + 1.5, u = x / L + 0.5, w = Math.sin(Math.PI * u) ** 0.7 * 3.6; o.position.set(x, 1.3, s * (w - 0.2)); o.rotation.order = 'YXZ'; o.userData.s = s; g.add(o); oars.push(o); }
  // carved prow and stern posts: curls
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.35, 8, 16, Math.PI * 1.3), std('#5e3a20')); c.position.set(s * (L / 2 + 0.2), 7.4, 0); c.rotation.y = s > 0 ? 0 : Math.PI; g.add(c); }
  g.row = (t, k = 1) => { for (const o of oars) { const ph = t * 4.2; o.rotation.y = o.userData.s * 0.35 * Math.sin(ph) * k; o.rotation.x = -o.userData.s * (0.25 + 0.15 * Math.cos(ph) * k); } };
  g.row(0, 0);
  return shadowAll(g);
}
// the river: a band of water along x at z = zc with gentle meanders, ripples from an animated normal map
export function river(zc = -150, hw = 13) {
  const N = 256, nrm = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = Math.sin(x / N * Math.PI * 8 + Math.sin(y / N * Math.PI * 4) * 2) * 0.5 + Math.sin((x + y) / N * Math.PI * 12) * 0.3, b = Math.cos(y / N * Math.PI * 10 + Math.sin(x / N * Math.PI * 6)) * 0.5;
    const k = (y * N + x) * 4; nrm[k] = (a * 0.18 + 0.5) * 255; nrm[k + 1] = (b * 0.18 + 0.5) * 255; nrm[k + 2] = 240; nrm[k + 3] = 255; }
  const nt = canvasTex(N, N, (g) => g.putImageData(new ImageData(nrm, N, N), 0, 0), false); nt.repeat.set(40, 2);
  const zAt = (x) => zc + Math.sin(x / 90) * 14 + Math.sin(x / 37) * 4;
  const geo = new THREE.PlaneGeometry(1600, hw * 2, 400, 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) + zAt(p.getX(k)));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#3a86b0', roughness: 0.12, metalness: 0.2, normalMap: nt, normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 1.2 }));
  m.position.y = 0.12; m.receiveShadow = true;
  const bank = new THREE.Mesh(geo.clone(), std('#6d6a4a', { roughness: 1 })); bank.scale.z = 1; bank.position.y = 0.06; { const q = bank.geometry.attributes.position; for (let k = 0; k < q.count; k++) { const z = q.getZ(k), c = zAt(q.getX(k)); q.setZ(k, c + (z - c) * 1.22); } } bank.receiveShadow = true;
  const g = new THREE.Group(); g.add(bank, m); g.zAt = zAt; g.tick = (t) => { nt.offset.set(t * 0.02, t * 0.01); }; g.water = m;
  return g;
}
export function hills() {
  const g = new THREE.Group(), m = grassMat(14); m.color.set('#cfe0b0');
  const H = [[-520, -700, 420, 60], [80, -820, 520, 85], [640, -640, 380, 55], [-820, -200, 360, 70], [900, 40, 420, 60], [-640, 520, 400, 50], [520, 760, 460, 70], [-60, 900, 520, 60]];
  for (const [x, z, r, h] of H) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); s.scale.set(r, h, r * 0.8); s.position.set(x, -2, z); s.receiveShadow = true; g.add(s); }
  return g;
}
