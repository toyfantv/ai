// ep877 (OddTilt remake "How you invented the massage gun!"): the backyard and the props, built here in code.
// The set: a mown lawn (stripes), a tall brown plank fence, the white clapboard side of a house with two windows, a downpipe and
// an AC unit, two cooling towers steaming beyond the fence (the reference's gag), a Polyfork garden shed, fir trees, flower beds
// and a wheelie bin, Animal Crossing yard furniture (episode-side: loadProp). The props: a tufted black leather ottoman, the
// broom-stick + softball, the board with its red off-centre wheel, guide ring, crank and the electric motor, and the
// attachment heads (fork, flat disc, bullet). Every part is an opaque mesh; nothing fades.
//   const set = backyard(scene); const rig = rig877(); scene.add(rig.root); rig.pose({ ... })
import * as THREE from 'three';
import { v3, rng } from './core.js';

const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const cvData = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o });
const mesh = (g, m, parent, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; };

// ---- textures ----
function lawnTex() {
  const r = rng(7);
  return cv(1024, 1024, (x, w, h) => {
    // mown stripes (light / dark bands), then blade speckle
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3f8a2a' : '#4c9c31'; x.fillRect(0, i * h / 8, w, h / 8); }
    for (let i = 0; i < 52000; i++) { const g = 90 + r() * 90; x.fillStyle = `rgba(${30 + r() * 40},${g},${20 + r() * 25},${0.35 + r() * 0.4})`; x.fillRect(r() * w, r() * h, 1 + r() * 1.5, 2 + r() * 4); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(20,55,12,${0.2 + r() * 0.25})`; x.fillRect(r() * w, r() * h, 2, 3 + r() * 5); }
  });
}
function woodTex(seed, base = [150, 92, 52]) {
  const r = rng(seed);
  return cv(256, 1024, (x, w, h) => {
    x.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const xx = r() * w, d = (r() - 0.5) * 50; x.strokeStyle = `rgba(${60 + r() * 40},${30 + r() * 20},${10 + r() * 10},${0.12 + r() * 0.22})`; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(xx, 0); x.bezierCurveTo(xx + d, h * 0.3, xx - d, h * 0.7, xx + d * 0.5, h); x.stroke(); }
    for (let i = 0; i < 4; i++) { const kx = r() * w, ky = r() * h; const g = x.createRadialGradient(kx, ky, 1, kx, ky, 12 + r() * 10); g.addColorStop(0, 'rgba(60,30,12,0.7)'); g.addColorStop(1, 'rgba(60,30,12,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(kx, ky, 9, 22, 0, 0, 6.28); x.fill(); }
  });
}
function sidingTex() {
  const r = rng(11);
  return cv(512, 512, (x, w, h) => {
    const n = 8, bh = h / n;
    for (let i = 0; i < n; i++) {
      const y = i * bh, g = x.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, '#d9dde0'); g.addColorStop(0.12, '#f4f6f6'); g.addColorStop(0.85, '#eceff0'); g.addColorStop(1, '#b9bfc4');
      x.fillStyle = g; x.fillRect(0, y, w, bh);
      x.fillStyle = 'rgba(70,80,90,0.55)'; x.fillRect(0, y + bh - 3, w, 3);
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,130,140,${r() * 0.06})`; x.fillRect(r() * w, r() * h, 6 + r() * 30, 1); }
  });
}
function sidingBump() {
  return cvData(512, 512, (x, w, h) => { const n = 8, bh = h / n; for (let i = 0; i < n; i++) { const g = x.createLinearGradient(0, i * bh, 0, i * bh + bh); g.addColorStop(0, '#202020'); g.addColorStop(0.08, '#fff'); g.addColorStop(1, '#6a6a6a'); x.fillStyle = g; x.fillRect(0, i * bh, w, bh); } });
}
function leatherBump() {
  const r = rng(5);
  return cvData(512, 512, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)'; x.beginPath(); x.arc(r() * w, r() * h, 1 + r() * 2.2, 0, 6.28); x.fill(); } for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1.5; x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.quadraticCurveTo(a + (r() - 0.5) * 80, b + (r() - 0.5) * 80, a + (r() - 0.5) * 140, b + (r() - 0.5) * 140); x.stroke(); } });
}
function concreteTex() {
  const r = rng(3);
  return cv(512, 512, (x, w, h) => { x.fillStyle = '#dcdad6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 20000; i++) { const g = 190 + r() * 50; x.fillStyle = `rgba(${g},${g - 2},${g - 6},0.5)`; x.fillRect(r() * w, r() * h, 2, 2); } for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(150,145,140,0.18)'; x.fillRect(0, r() * h, w, 3 + r() * 6); } });
}
function softballTex() {
  return cv(512, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb347'); g.addColorStop(0.5, '#ff9a2e'); g.addColorStop(1, '#f08a22'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    // the baseball-style seam: two lobes, red stitches
    x.strokeStyle = '#c0392b'; x.lineWidth = 5;
    for (const ph of [0, Math.PI]) { x.beginPath(); for (let i = 0; i <= 200; i++) { const u = i / 200 * w, v = h / 2 + Math.sin(u / w * Math.PI * 2 * 2 + ph) * h * 0.22; if (i) x.lineTo(u, v); else x.moveTo(u, v); } x.stroke(); }
    x.strokeStyle = '#e74c3c'; x.lineWidth = 2;
    for (let i = 0; i < 120; i++) { const u = i / 120 * w, v = h / 2 + Math.sin(u / w * Math.PI * 4) * h * 0.22; x.beginPath(); x.moveTo(u - 4, v - 6); x.lineTo(u + 4, v + 6); x.stroke(); }
  });
}

// ---- the yard ----
export const FENCE_Z = -17, HOUSE_X = -13;
export function backyard(scene) {
  const out = {};
  const g = new THREE.Group(); scene.add(g); out.group = g;
  // the lawn (mown stripes), a darker rough beyond
  const lt = rep(lawnTex(), 10, 10);
  const lawn = mesh(new THREE.PlaneGeometry(240, 240), std({ map: lt, roughness: 0.95 }), g, [0, 0, 0], [-Math.PI / 2, 0, 0]); lawn.castShadow = false;
  // the fence: vertical planks with two rails behind, along the back (z = FENCE_Z) and the left side
  const plankG = new THREE.BoxGeometry(0.62, 6.4, 0.14);
  const woods = [woodTex(21), woodTex(22, [140, 84, 46]), woodTex(23, [158, 98, 56]), woodTex(24, [132, 80, 44])].map((t) => std({ map: t, roughness: 0.85 }));
  const planks = (x0, x1, z, along = 'x') => {
    const n = Math.ceil((x1 - x0) / 0.66); const r = rng(Math.round(x0 * 7 + z));
    for (let i = 0; i < n; i++) {
      const u = x0 + i * 0.66 + 0.33, hh = 6.4 + (r() - 0.5) * 0.12, m = woods[i % 4];
      const p = mesh(plankG, m, g); p.scale.y = hh / 6.4;
      if (along === 'x') p.position.set(u, hh / 2, z + (i % 2) * 0.03); else { p.position.set(z + (i % 2) * 0.03, hh / 2, u); p.rotation.y = Math.PI / 2; }
      // a pointed top
      const cap = mesh(new THREE.ConeGeometry(0.44, 0.3, 4, 1), m, g); cap.rotation.y = Math.PI / 4; cap.scale.set(1, 1, 0.22);
      if (along === 'x') cap.position.set(u, hh + 0.15, z + (i % 2) * 0.03); else { cap.position.set(z + (i % 2) * 0.03, hh + 0.15, u); cap.rotation.y += Math.PI / 2; }
    }
    const railM = std({ map: woodTex(29, [120, 72, 40]), roughness: 0.9 });
    for (const y of [1.2, 5.1]) { const L = x1 - x0; const rl = mesh(new THREE.BoxGeometry(L, 0.34, 0.2), railM, g); if (along === 'x') rl.position.set((x0 + x1) / 2, y, z - 0.18); else { rl.position.set(z - 0.18 * Math.sign(-z || 1), y, (x0 + x1) / 2); rl.rotation.y = Math.PI / 2; } }
    for (let u = x0; u <= x1; u += 7.9) { const post = mesh(new THREE.BoxGeometry(0.5, 6.6, 0.5), railM, g); if (along === 'x') post.position.set(u, 3.3, z - 0.3); else post.position.set(z - 0.3 * Math.sign(-z || 1), 3.3, u); }
  };
  planks(HOUSE_X, 60, FENCE_Z, 'x');
  planks(FENCE_Z, 26, 30, 'z');
  // the house: the white clapboard side wall (facing -x), a roof edge, two windows, a downpipe, an AC unit, a hose reel
  { const hg = new THREE.Group(); hg.position.x = HOUSE_X; hg.rotation.y = Math.PI; g.add(hg);   // built facing -x, turned to face +x (z mirrored)
    const H = 13, Z0 = -30, Z1 = -FENCE_Z + 2;
    const sMat = std({ map: rep(sidingTex(), (Z1 - Z0) / 7, H / 7), bumpMap: rep(sidingBump(), (Z1 - Z0) / 7, H / 7), bumpScale: 2.2, roughness: 0.6 });
    const wall = mesh(new THREE.BoxGeometry(1.0, H, Z1 - Z0), sMat, hg, [0.5, H / 2, (Z0 + Z1) / 2]);
    out.wall = wall;
    const trim = std({ color: '#f7f7f5', roughness: 0.5 });
    mesh(new THREE.BoxGeometry(1.6, 0.6, Z1 - Z0 + 1), trim, hg, [0.2, H + 0.3, (Z0 + Z1) / 2]);
    const roofM = std({ color: '#3b3f46', roughness: 0.8 });
    const roof = mesh(new THREE.BoxGeometry(9, 0.5, Z1 - Z0 + 2), roofM, hg, [3.5, H + 1.8, (Z0 + Z1) / 2]); roof.rotation.z = 0.38;
    mesh(new THREE.BoxGeometry(1.0, 0.8, Z1 - Z0), std({ color: '#5d646c', roughness: 0.9 }), hg, [0.45, 0.4, (Z0 + Z1) / 2]);   // the foundation strip
    const glass = std({ color: '#26364a', roughness: 0.08, metalness: 0.6, envMapIntensity: 1.4 });
    const frameM = std({ color: '#ffffff', roughness: 0.45 });
    out.windows = [];
    for (const [z, y] of [[9.5, 6.2], [-2.5, 6.2], [-16, 6.2]]) {
      const w = new THREE.Group(); w.position.set(-0.05, y, z); hg.add(w);
      mesh(new THREE.BoxGeometry(0.3, 4.2, 3.6), frameM, w); mesh(new THREE.BoxGeometry(0.32, 3.8, 3.2), glass, w, [-0.02, 0, 0]);
      mesh(new THREE.BoxGeometry(0.36, 0.18, 3.2), frameM, w, [-0.04, 0, 0]); mesh(new THREE.BoxGeometry(0.36, 3.8, 0.16), frameM, w, [-0.04, 0, 0]);
      mesh(new THREE.BoxGeometry(0.7, 0.24, 4.0), frameM, w, [-0.2, -2.15, 0]);   // the sill
      out.windows.push(w);
    }
    const pipeM = std({ color: '#e8e8e6', roughness: 0.4, metalness: 0.2 });
    mesh(new THREE.CylinderGeometry(0.16, 0.16, H, 12), pipeM, hg, [-0.25, H / 2, 14.2]);
    mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 12), pipeM, hg, [-0.6, 0.35, 14.2], [0, 0, Math.PI / 2 - 0.3]);
    // the AC unit (grille, fan)
    const ac = new THREE.Group(); ac.position.set(-1.3, 0, 3.2); hg.add(ac);
    mesh(new THREE.BoxGeometry(2.0, 2.2, 2.4), std({ color: '#c9ccce', roughness: 0.5, metalness: 0.3 }), ac, [0, 1.25, 0]);
    mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 28), std({ color: '#2e3236', roughness: 0.6 }), ac, [0, 2.38, 0]);
    mesh(new THREE.BoxGeometry(2.2, 0.15, 2.6), std({ color: '#8f9396' }), ac, [0, 0.08, 0]);
    out.ac = ac;
    // the hose reel
    const hr = new THREE.Group(); hr.position.set(-0.9, 0, -8.5); hg.add(hr);
    mesh(new THREE.TorusGeometry(0.7, 0.32, 12, 28), std({ color: '#2f8f3a', roughness: 0.55 }), hr, [0, 1.3, 0], [0, Math.PI / 2, 0]);
    mesh(new THREE.BoxGeometry(0.2, 2.2, 1.6), std({ color: '#5a6066', metalness: 0.4, roughness: 0.4 }), hr, [0.3, 1.1, 0]);
  }
  // the cooling towers beyond the fence (hyperbolic, concrete), a far tree line
  {
    const prof = []; for (let i = 0; i <= 24; i++) { const u = i / 24, y = u * 90, rr = 24 + 34 * ((u - 0.7) ** 2) / 0.49; prof.push(new THREE.Vector2(rr, y)); }
    const tg = new THREE.LatheGeometry(prof, 72), tm = std({ map: rep(concreteTex(), 3, 1), roughness: 0.85, side: THREE.DoubleSide });
    out.towers = [];
    for (const [x, z] of [[-120, -330], [-60, -380], [40, -420]]) { const t = mesh(tg, tm, g, [x, -2, z]); out.towers.push(v3(x, 88, z)); void t; }
    const treeM = std({ color: '#2f5a2a', roughness: 1, flatShading: true }), r = rng(9);
    for (let i = 0; i < 46; i++) { const x = -160 + i * 7 + r() * 4, z = -48 - r() * 30, h = 10 + r() * 12; const t = mesh(new THREE.ConeGeometry(3 + r() * 2, h, 7), treeM, g, [x, h / 2 - 0.5, z]); t.rotation.y = r() * 6; }
  }
  return out;
}

// ---- the ottoman: a tufted black leather pouf, buttons, piped seams, short black legs ----
export const OTT = { w: 3.3, d: 2.0, h: 0.98 };
export function ottoman() {
  const g = new THREE.Group();
  const bump = rep(leatherBump(), 2, 2);
  const leather = std({ color: '#1b1b1e', roughness: 0.36, metalness: 0.05, bumpMap: bump, bumpScale: 1.4 });
  // body: a rounded box whose top dips at the tufts
  const W = OTT.w, D = OTT.d, H = OTT.h - 0.12;
  const geo = new THREE.BoxGeometry(W, H, D, 36, 14, 36), p = geo.attributes.position, v = v3();
  const tufts = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) tufts.push([a * W * 0.28, b * D * 0.28]);
  const R = 0.32;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // round the edges (a superellipse squash of the box corners)
    const hx = W / 2, hz = D / 2, hy = H / 2;
    const ex = Math.max(0, Math.abs(v.x) - (hx - R)), ez = Math.max(0, Math.abs(v.z) - (hz - R)), ey = Math.max(0, Math.abs(v.y) - (hy - R));
    const e = Math.hypot(ex, ey, ez);
    if (e > 0) { const k = R / e; v.x = Math.sign(v.x) * (hx - R + ex * k); v.y = Math.sign(v.y) * (hy - R + ey * k); v.z = Math.sign(v.z) * (hz - R + ez * k); }
    // the top: puffy cushions between the tufts
    if (v.y > hy - R * 0.5) { let dip = 0; for (const [tx, tz] of tufts) { const d2 = (v.x - tx) ** 2 + (v.z - tz) ** 2; dip += 0.16 * Math.exp(-d2 / 0.05); } const puff = 0.06 * Math.cos(v.x / W * Math.PI) * Math.cos(v.z / D * Math.PI); v.y += puff - dip; }
    // the sides: vertical pleats
    if (Math.abs(v.y) < hy - 0.1) { const s = Math.abs(v.x) > Math.abs(v.z) ? v.z : v.x; const pl = 0.025 * Math.cos(s * 9); if (Math.abs(v.x) > hx - 0.05) v.x += Math.sign(v.x) * pl; if (Math.abs(v.z) > hz - 0.05) v.z += Math.sign(v.z) * pl; }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const body = mesh(geo, leather, g, [0, H / 2 + 0.12, 0]);
  const btn = std({ color: '#0e0e10', roughness: 0.3, metalness: 0.2 });
  for (const [tx, tz] of tufts) mesh(new THREE.SphereGeometry(0.06, 10, 8), btn, g, [tx, H + 0.12 - 0.11, tz]);
  // piping round the top edge
  const pipe = std({ color: '#141416', roughness: 0.3 });
  const curve = new THREE.CatmullRomCurve3([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => v3(a * (W / 2 - 0.12), H + 0.12 - 0.12, b * (D / 2 - 0.12))), true, 'catmullrom', 0.1);
  mesh(new THREE.TubeGeometry(curve, 160, 0.045, 8, true), pipe, g);
  const legM = std({ color: '#2a1a12', roughness: 0.5 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 10), legM, g, [a * (W / 2 - 0.35), 0.07, b * (D / 2 - 0.35)]);
  g.userData.top = H + 0.12 - 0.1;   // the seat surface (between the tufts)
  return g;
}

// ---- the rig: stick + ball, the board with the off-centre wheel, guide ring, crank, motor; the heads ----
// The rig's frame D: origin at the contact point on the thigh, +y up, +z forward (toward the camera), +x your right.
// pose({ phase, theta, motor, head, ... }) places everything for that frame (pure).
export const RIG = { BW: 0.62, BH: 1.64, BT: 0.13, AX: 1.14, WR: 0.46, PIN: 0.12, SZ: 0.4, GY: 0.88, L: 0.5, BR: 0.27, STICK: 1.05 };
export function rig877() {
  const root = new THREE.Group();
  const woodM = std({ map: woodTex(41, [196, 150, 98]), roughness: 0.6 });
  const stickM = std({ map: woodTex(42, [205, 168, 118]), roughness: 0.55 });
  const brass = std({ color: '#c9a227', roughness: 0.28, metalness: 0.9 });
  const steel = std({ color: '#c8ccd2', roughness: 0.22, metalness: 0.95 });
  const red = std({ color: '#e5463a', roughness: 0.4 });
  const tyre = std({ color: '#151515', roughness: 0.8 });
  const out = { root };
  // the board (with its edges eased) and the guide-ring bracket
  out.board = new THREE.Group(); root.add(out.board);
  { const { BW, BH, BT } = RIG; mesh(new THREE.BoxGeometry(BW, BH, BT), woodM, out.board, [0, BH / 2, 0]);
    mesh(new THREE.BoxGeometry(0.12, 0.12, RIG.SZ - BT / 2 + 0.06), woodM, out.board, [0, RIG.GY, (RIG.SZ + BT / 2) / 2]);
    out.ring = mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 24), brass, out.board, [0, RIG.GY, RIG.SZ], [Math.PI / 2, 0, 0]);
    for (const sx of [-1, 1]) for (const sy of [0.2, BH - 0.2]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), steel, out.board, [sx * (BW / 2 - 0.1), sy, BT / 2 + 0.005], [Math.PI / 2, 0, 0]);   // screw heads
  }
  // the wheel on the board's front face (spins about z), the axle through to the back, the crank on the back
  out.wheel = new THREE.Group(); out.wheel.position.set(0, RIG.AX, RIG.BT / 2 + 0.07); out.board.add(out.wheel);
  { const g = out.wheel, R = RIG.WR;
    mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.08, 40), red, g, [0, 0, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.TorusGeometry(R * 0.93, 0.055, 12, 48), tyre, g);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.04, R * 0.62, 0.02), std({ color: '#b83228', roughness: 0.5 }), g, [Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, 0.045], [0, 0, a + Math.PI / 2]); }
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16), steel, g, [0, 0, 0.04], [Math.PI / 2, 0, 0]);
    out.pin = mesh(new THREE.CylinderGeometry(0.045, 0.045, RIG.SZ - RIG.BT / 2 - 0.02, 12), steel, g, [RIG.PIN, 0, (RIG.SZ - RIG.BT / 2 - 0.07) / 2], [Math.PI / 2, 0, 0]);
    mesh(new THREE.TorusGeometry(0.07, 0.03, 8, 18), brass, g, [RIG.PIN, 0, RIG.SZ - RIG.BT / 2 - 0.07]);   // the stick's eye on the pin
  }
  out.axle = mesh(new THREE.CylinderGeometry(0.05, 0.05, RIG.BT + 0.4, 12), steel, out.board, [0, RIG.AX, -0.05], [Math.PI / 2, 0, 0]);
  out.crank = new THREE.Group(); out.crank.position.set(0, RIG.AX, -RIG.BT / 2 - 0.14); out.board.add(out.crank);
  { mesh(new THREE.BoxGeometry(0.1, 0.38, 0.06), steel, out.crank, [0, 0.16, 0]); out.knob = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.34, 14), std({ color: '#2b2b2b', roughness: 0.4 }), out.crank, [0, 0.32, -0.19], [Math.PI / 2, 0, 0]); }
  // the motor: a brushed steel can with a yellow end cap, a vent band, a cable
  out.motor = new THREE.Group(); out.board.add(out.motor);
  { const g = out.motor; mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.62, 28), steel, g, [0, 0, -0.31], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.1, 28), std({ color: '#3b3e42', roughness: 0.5, metalness: 0.6 }), g, [0, 0, -0.2], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.1, 28), std({ color: '#f2c230', roughness: 0.35 }), g, [0, 0, -0.66], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), std({ color: '#c0392b' }), g, [0.1, 0.12, -0.72], [Math.PI / 2, 0, 0]);
    out.motorFan = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.02), std({ color: '#1e1e1e' }), g, [0, 0, -0.72]); }
  // the stick (its eye at the top) and the heads at the bottom
  out.stick = new THREE.Group(); root.add(out.stick);
  { mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 14), stickM, out.stick, [0, -0.5, 0]); out.stickMesh = out.stick.children[0];
    out.ferrule = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 14), brass, out.stick, [0, -1, 0]); }
  out.heads = {};
  { const H = (k, build) => { const h = new THREE.Group(); build(h); out.stick.add(h); out.heads[k] = h; };
    H('ball', (h) => { mesh(new THREE.SphereGeometry(RIG.BR, 36, 24), std({ map: softballTex(), roughness: 0.55 }), h); });
    H('fork', (h) => { const m = std({ color: '#f4c20d', roughness: 0.35 }); mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 14), m, h, [0, 0.06, 0]); mesh(new THREE.BoxGeometry(0.34, 0.07, 0.12), m, h, [0, 0, 0]);
      for (const sx of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), m, h, [sx * 0.14, -0.12, 0]); mesh(new THREE.SphereGeometry(0.07, 14, 10), m, h, [sx * 0.14, -0.24, 0]); } });
    H('disc', (h) => { const m = std({ color: '#2ecc71', roughness: 0.4 }); mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 14), m, h, [0, 0.03, 0]); mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.09, 30), m, h, [0, -0.06, 0]); });
    H('bullet', (h) => { const m = std({ color: '#2f7bf0', roughness: 0.3 }); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 18), m, h, [0, -0.02, 0]); mesh(new THREE.SphereGeometry(0.1, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m, h, [0, -0.1, 0]); mesh(new THREE.ConeGeometry(0.1, 0.2, 18), m, h, [0, -0.2, 0], [Math.PI, 0, 0]); });
  }
  // a little tray of spare heads (shown on the ottoman for the attachments)
  out.tray = new THREE.Group();
  { mesh(new THREE.BoxGeometry(1.1, 0.12, 0.7), woodM, out.tray, [0, 0.06, 0]); for (const [sx, sz, w, d] of [[0, -0.32, 1.1, 0.06], [0, 0.32, 1.1, 0.06], [-0.52, 0, 0.06, 0.7], [0.52, 0, 0.06, 0.7]]) mesh(new THREE.BoxGeometry(w, 0.16, d), woodM, out.tray, [sx, 0.16, sz]); }
  // points in the board's frame (for hands, VFX)
  out.knobLocal = () => out.knob.getWorldPosition(v3());
  return out;
}
// where the stick's head is, given the pin's angle (crank-slider through the guide ring); board frame
export function slider(theta) {
  const P = v3(Math.cos(theta) * RIG.PIN, RIG.AX + Math.sin(theta) * RIG.PIN, RIG.SZ), G = v3(0, RIG.GY, RIG.SZ);
  const d = G.clone().sub(P).normalize();
  return { P, d, end: P.clone().addScaledVector(d, RIG.L + 0.0) };
}
export { rep, woodTex };
