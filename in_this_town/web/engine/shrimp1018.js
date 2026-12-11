// ep1018 ("1s vs 1h", remake of Capybluh's YouTube Short xDnToe-5KYc): the set kit. All geometry in METRES (the episode parents it
// under groups scaled by S = 3.4), the floor at y = 0.
//   table()      a warm oak kitchen table (top at TABLE.TY), its top's grain painted in code
//   shrimp()     a whole shrimp in profile (head -x, back up, the tail curled under +x... down), on a bamboo skewer:
//                .cook(k)  0 raw (wet grey-black) .. 1 one minute (dull red-brown) .. 2 ten minutes (bright orange, white bands) .. 3 charcoal
//                .ember(a) glowing cracks while it chars; .legs(t, amp) scuttles; .crumble(k) breaks it into ash (k 0..1); .skewer
//   dryer()      an orange hair dryer (nozzle +z, handle -y); .grip = the handle's grip point (local); .tip() = the nozzle mouth (world)
//   kitchen()    the room: walls, tiled splash, the window with an evening sky, pendant lamps; returns { lamps, window }
//   heat()       hot-air streaks from a nozzle to a target (instanced, pure in t), smoke() puffs, ash() falling crumbs
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp, smooth } from './core.js';

export const S = 3.4;
export const M = (x, y, z) => v3(x * S, y * S, z * S);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const TABLE = { TY: 0.8, W: 1.8, D: 2.7, Z: 0.85 };
export const SHS = 1.25, DS = 1.5;   // the shrimp's and the dryer's scale (both big beside the noob, as in the original)
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; };
const box = (w, h, d, m, x, y, z, par) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
const rbox = (w, h, d, r, m, x, y, z, par) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w * 0.49, h * 0.49, d * 0.49)), m, x, y, z, par);
const cyl = (r0, r1, h, m, x, y, z, par, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, par);
export function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }

// ---------------- the table ----------------
function grainTex(base = '#9a5f34', seed = 1) {
  return ctex(1024, 1024, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {   // long grain lines along x
      const y = hash(i * 3.1 + seed) * h, a = 0.05 + 0.12 * hash(i * 1.7 + seed), wv = 6 + 22 * hash(i * 2.3);
      c.strokeStyle = hash(i * 5.5) > 0.5 ? `rgba(60,28,10,${a})` : `rgba(255,200,140,${a * 0.6})`; c.lineWidth = 1 + 3 * hash(i * 7.1);
      c.beginPath(); for (let x = 0; x <= w; x += 16) { const yy = y + Math.sin(x / (80 + 120 * hash(i)) + i) * wv; if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke();
    }
    for (let i = 0; i < 4; i++) {   // knots
      const x = hash(i * 9 + seed) * w, y = hash(i * 13 + seed) * h; for (let r = 4; r < 46; r += 5) { c.strokeStyle = `rgba(70,32,12,${0.25 - r * 0.004})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r * 2.4, r, 0, 0, 7); c.stroke(); }
    }
    for (let x = 0; x < w; x += w / 5) { c.fillStyle = 'rgba(40,18,6,0.45)'; c.fillRect(x, 0, 3, h); }   // plank seams
  });
}
export function table() {
  const g = new THREE.Group(), T = TABLE;
  const top = new THREE.MeshPhysicalMaterial({ map: grainTex(), roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const legM = std('#7a4626', { roughness: 0.5 });
  g.position.z = T.Z;
  rbox(T.W, 0.05, T.D, 0.012, top, 0, T.TY - 0.025, 0, g);
  rbox(T.W - 0.1, 0.07, T.D - 0.1, 0.01, legM, 0, T.TY - 0.085, 0, g);
  for (const x of [-1, 1]) for (const z of [-1, 1]) cyl(0.03, 0.022, T.TY - 0.05, legM, x * (T.W / 2 - 0.08), (T.TY - 0.05) / 2, z * (T.D / 2 - 0.08), g, 14);
  return g;
}

// ---------------- the shrimp ----------------
// colours by cook stage (0 raw, 1 one minute, 2 ten minutes, 3 charcoal)
const STAGE = [
  { c: '#4b4a46', b: '#6e6c66', r: 0.3, cc: 0.9, tr: 0.0 },
  { c: '#7a2f22', b: '#9a5a44', r: 0.38, cc: 0.6, tr: 0.0 },
  { c: '#f2562a', b: '#ffd2b0', r: 0.42, cc: 0.55, tr: 0.0 },
  { c: '#5a1e0e', b: '#6a3a22', r: 0.6, cc: 0.2, tr: 0.0 },
  { c: '#0f0c0b', b: '#1a1512', r: 0.95, cc: 0.0, tr: 0.0 }];
export function shrimp() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const mats = [];
  const mk = (band = 0) => { const m = new THREE.MeshPhysicalMaterial({ color: STAGE[0].c, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2, sheen: 0.3, emissive: '#ff4010', emissiveIntensity: 0 }); m.userData.band = band; mats.push(m); return m; };
  const shell = mk(0), pale = mk(1);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.12, clearcoat: 1 });
  // the spine: carapace at the top left, the abdomen arcing round to the right and down, the fan at the bottom
  const spine = new THREE.CatmullRomCurve3([v3(-0.105, 0.075, 0), v3(-0.06, 0.088, 0), v3(-0.01, 0.084, 0), v3(0.035, 0.06, 0), v3(0.06, 0.02, 0), v3(0.064, -0.025, 0), v3(0.05, -0.065, 0), v3(0.022, -0.098, 0), v3(-0.012, -0.118, 0)]);
  const parts = [];   // every piece, for the crumble: { o, home }
  const add = (o) => { body.add(o); parts.push(o); return o; };
  // carapace: one long rounded body, a little keel on the back
  { const m = mesh(new THREE.SphereGeometry(1, 28, 18), shell); m.scale.set(0.056, 0.031, 0.028); m.position.set(-0.058, 0.083, 0); m.rotation.z = -0.08; add(m);
    const k = mesh(new THREE.SphereGeometry(1, 20, 10), pale); k.scale.set(0.05, 0.02, 0.022); k.position.set(-0.056, 0.068, 0); add(k); }
  // rostrum: a serrated spike forward and up
  { const r = mesh(new THREE.ConeGeometry(0.008, 0.07, 10), shell); r.rotation.z = Math.PI / 2 + 0.28; r.position.set(-0.132, 0.1, 0); r.scale.z = 0.5; add(r);
    for (let i = 0; i < 5; i++) { const s = mesh(new THREE.ConeGeometry(0.0028, 0.01, 6), shell); s.position.set(-0.108 - i * 0.011, 0.104 + i * 0.003, 0); s.rotation.z = 0.5; add(s); } }
  // abdomen: one smooth tapered tube along the spine (flattened a little sideways), pale bands at the segment joints, swimmerets under it
  { const NS = 140, RS = 18, tg = new THREE.TubeGeometry(spine, NS, 1, RS, false), pa = tg.attributes.position, P = v3(), Vq = v3();
    const rad = (u) => u < 0.2 ? lerp(0.026, 0.031, u / 0.2) : u < 0.3 ? 0.031 : lerp(0.031, 0.011, Math.pow((u - 0.3) / 0.7, 1.15));
    for (let i = 0; i <= NS; i++) { const u = i / NS; spine.getPointAt(u, P); const r = rad(u); for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; Vq.fromBufferAttribute(pa, k).sub(P); Vq.multiplyScalar(r); Vq.z *= 0.86; Vq.add(P); pa.setXYZ(k, Vq.x, Vq.y, Vq.z); } }
    tg.computeVertexNormals(); add(mesh(tg, shell));
    const endP = spine.getPointAt(1), cap = mesh(new THREE.SphereGeometry(0.011, 12, 8), shell); cap.position.copy(endP); add(cap);
    for (let i = 0; i < 6; i++) { const u = 0.3 + 0.105 * i, pp = spine.getPointAt(u), tt = spine.getTangentAt(u), r = rad(u);
      const j = mesh(new THREE.TorusGeometry(r * 0.985, r * 0.07, 6, 28), pale); j.position.copy(pp); j.lookAt(pp.clone().add(tt)); j.scale.set(1, 0.86, 1); add(j);
      const nrm = v3(tt.y, -tt.x, 0);   // the inside of the curl
      for (const sd of [-1, 1]) { const sw = mesh(new THREE.CylinderGeometry(0.0012, 0.003, 0.026, 5), shell); sw.position.copy(pp).addScaledVector(nrm, r * 0.95).add(v3(0, 0, sd * r * 0.4)); sw.lookAt(sw.position.clone().addScaledVector(nrm, 1).addScaledVector(tt, 0.5).add(v3(0, 0, sd * 0.3))); sw.rotateX(Math.PI / 2); add(sw); } }
  }
  // the tail fan: a telson and four uropods
  { const base = spine.getPointAt(0.97), tg = spine.getTangentAt(0.97), a0 = Math.atan2(tg.y, tg.x);
    const leaf = (len, wid, ang, zz) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(len * 0.5, wid, len, 0); sh.quadraticCurveTo(len * 0.5, -wid, 0, 0);
      const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: false, curveSegments: 10 }), pale); m.position.copy(base).add(v3(0, 0, zz)); m.rotation.z = a0 + ang; add(m); };
    leaf(0.04, 0.008, 0, -0.001); leaf(0.036, 0.011, 0.35, 0.004); leaf(0.036, 0.011, -0.35, 0.004); leaf(0.034, 0.01, 0.6, -0.005); leaf(0.034, 0.01, -0.6, -0.005); }
  // eyes on short stalks, either side of the head
  for (const sd of [-1, 1]) { const st = cyl(0.004, 0.005, 0.014, shell, -0.104, 0.094, sd * 0.012, null, 8); st.rotation.z = 1.1; add(st); const e = mesh(new THREE.SphereGeometry(0.0085, 14, 10), eyeM, -0.11, 0.098, sd * 0.016); add(e); }
  // antennae: two long whips sweeping back over the body, two short ones forward
  const whip = (pts, r) => { const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 5), shell); add(m); return m; };
  const ant = [];
  for (const sd of [-1, 1]) {
    ant.push(whip([v3(-0.11, 0.09, sd * 0.008), v3(-0.16, 0.14, sd * 0.02), v3(-0.14, 0.21, sd * 0.03), v3(-0.07, 0.24, sd * 0.03), v3(0.02, 0.22, sd * 0.035), v3(0.09, 0.17, sd * 0.04)], 0.0013));
    whip([v3(-0.112, 0.088, sd * 0.006), v3(-0.15, 0.1, sd * 0.012), v3(-0.18, 0.095, sd * 0.02)], 0.0012);
  }
  // walking legs (five pairs) under the carapace, and the third maxillipeds forward
  const legs = [];
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) {
    const x0 = -0.085 + i * 0.013, piv = new THREE.Group(); piv.position.set(x0, 0.064, sd * 0.012); body.add(piv); parts.push(piv);
    const L1 = 0.032 + 0.004 * i, L2 = 0.036 + 0.003 * i;
    const up = mesh(new THREE.CylinderGeometry(0.0013, 0.0019, L1, 5), shell); up.position.y = -L1 / 2; piv.add(up);
    const kn = new THREE.Group(); kn.position.y = -L1; piv.add(kn); const lo = mesh(new THREE.CylinderGeometry(0.0007, 0.0013, L2, 5), shell); lo.position.y = -L2 / 2; kn.add(lo);
    piv.rotation.set(sd * 0.35, 0, -0.35 + i * 0.12); kn.rotation.z = -0.7;
    legs.push({ piv, kn, i, sd, rz: piv.rotation.z });
  }
  for (const sd of [-1, 1]) whip([v3(-0.1, 0.07, sd * 0.01), v3(-0.13, 0.05, sd * 0.016), v3(-0.15, 0.03, sd * 0.016)], 0.0016);
  // the skewer: a bamboo stick through the middle, its foot on the table (local y = -SK.below)
  const SK = { below: 0.17, above: 0.035 };
  const bamboo = std('#c89a5a', { roughness: 0.7 });
  const sk = new THREE.Group(); g.add(sk);
  cyl(0.0035, 0.0035, SK.below + SK.above, bamboo, 0, (SK.above - SK.below) / 2, 0, sk, 10);
  const tip = cyl(0.0001, 0.0035, 0.018, bamboo, 0, SK.above + 0.009, 0, sk, 10);
  g.skewer = sk; g.SK = SK; g.body = body; g.legsArr = legs; g.parts = parts;
  for (const p of parts) p.userData.home = { p: p.position.clone(), r: p.rotation.clone(), s: p.scale.clone() };
  const cA = new THREE.Color(), cB = new THREE.Color();
  g.cook = (k) => {
    k = clamp(k, 0, 3); if (k > 2) k = 2 + (k - 2) * 2; const i = Math.min(3, Math.floor(k)), f = Math.min(1, k - i), a = STAGE[i], b = STAGE[Math.min(4, i + 1)];
    for (const m of mats) {
      const band = m.userData.band; cA.set(band ? a.b : a.c); cB.set(band ? b.b : b.c); m.color.copy(cA).lerp(cB, f);
      m.roughness = lerp(a.r, b.r, f); m.clearcoat = lerp(a.cc, b.cc, f); m.sheen = k > 2.5 ? 0 : 0.3;
    }
  };
  g.ember = (a, t = 0) => { for (const m of mats) { m.emissive.set('#ff3a08'); m.emissiveIntensity = Math.max(0, a) * 0.35 * (0.6 + 0.4 * Math.sin(t * 9 + m.id)); } };
  g.legs = (t, amp = 0, antAmp = 0) => {
    for (const L of legs) { const ph = t * 22 + L.i * 1.3 + (L.sd > 0 ? Math.PI : 0); L.piv.rotation.z = L.rz + Math.sin(ph) * 0.45 * amp; L.kn.rotation.z = -0.7 + Math.max(0, Math.cos(ph)) * 0.6 * amp; }
    ant.forEach((a, i) => { a.rotation.z = Math.sin(t * 5 + i) * 0.06 * antAmp; a.rotation.y = Math.sin(t * 3.7 + i * 2) * 0.12 * antAmp; });
  };
  g.crumble = (k) => {   // pieces collapse top to bottom: each shrinks and drops once its turn comes
    for (const p of parts) { const h = p.userData.home, y = h.p.y, turn = clamp((0.15 - y) / 0.4), kk = clamp((k - turn * 0.6) / 0.4); p.visible = kk < 0.999; p.position.copy(h.p); p.position.y -= 0.03 * kk * kk; p.scale.copy(h.s).multiplyScalar(1 - kk * 0.85); }
  };
  g.cook(0);
  return g;
}

// ---------------- the hair dryer ----------------
export function dryer() {
  const g = new THREE.Group();
  const orange = new THREE.MeshPhysicalMaterial({ color: '#e8541c', roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const cream = std('#f1e6d2', { roughness: 0.4 }), dark = std('#222', { roughness: 0.5, metalness: 0.3 });
  // body: a lathe round +z (back grille at -z, nozzle forward)
  const prof = [[0.0, -0.1], [0.05, -0.098], [0.066, -0.08], [0.07, -0.03], [0.068, 0.04], [0.06, 0.075], [0.044, 0.1], [0.04, 0.16], [0.043, 0.175]].map(([r, z]) => new THREE.Vector2(r, z));
  const lg = new THREE.LatheGeometry(prof, 48); lg.rotateX(Math.PI / 2); mesh(lg, orange, 0, 0, 0, g).material.side = THREE.DoubleSide;
  const mouth = mesh(new THREE.CircleGeometry(0.04, 28), dark, 0, 0, 0.172, g);
  const grille = mesh(new THREE.CircleGeometry(0.06, 32), std('#2a2a2a', { roughness: 0.6, metalness: 0.4 }), 0, 0, -0.1, g); grille.rotation.y = Math.PI;
  for (let i = 0; i < 6; i++) { const r = mesh(new THREE.TorusGeometry(0.01 + i * 0.009, 0.0016, 6, 28), orange, 0, 0, -0.098, g); }
  // the handle: down from the body, tilted back a little, with two cream switches and a cord
  const hd = new THREE.Group(); hd.position.set(0, -0.04, -0.03); hd.rotation.x = -0.18; g.add(hd);
  rbox(0.05, 0.15, 0.042, 0.016, orange, 0, -0.075, 0, hd);
  rbox(0.018, 0.03, 0.008, 0.004, cream, 0, -0.04, 0.022, hd); rbox(0.018, 0.022, 0.008, 0.004, cream, 0, -0.08, 0.022, hd);
  cyl(0.008, 0.01, 0.03, dark, 0, -0.16, 0, hd, 10);
  const cord = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, -0.17, 0), v3(0.01, -0.26, -0.03), v3(0.05, -0.36, -0.1), v3(0.12, -0.45, -0.22), v3(0.2, -0.5, -0.4)]), 30, 0.005, 6), dark); hd.add(cord);
  g.grip = v3(0, -0.13, -0.045);     // the handle's middle, in g's frame (the hand's palm)
  g.tip = () => g.localToWorld(v3(0, 0, 0.19));
  g.dir = () => v3(0, 0, 1).transformDirection(g.matrixWorld);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

// ---------------- the kitchen ----------------
export function kitchen({ w = 5.6, d = 5.2, h = 2.8 } = {}) {
  const g = new THREE.Group();
  const wall = std('#f0dcc0', { roughness: 0.85 });
  const tileT = ctex(512, 512, (c, W) => { c.fillStyle = '#e9e1d2'; c.fillRect(0, 0, W, W); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const o = (y % 2) * 64; c.fillStyle = `hsl(${32 + 6 * hash(x + y * 9)},${30 + 10 * hash(x * 3 + y)}%,${84 + 5 * hash(x + y)}%)`; c.fillRect(x * 128 + o + 3, y * 64 + 3, 122, 58); } c.fillStyle = 'rgba(200,180,150,0.6)'; }, [3, 1.2]);
  const floorT = ctex(1024, 1024, (c, W) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#c88a52' : '#b0703c'; c.fillRect(x * 128, y * 128, 128, 128); c.fillStyle = `rgba(255,220,170,${0.08 * hash(x + y * 8)})`; c.fillRect(x * 128 + 6, y * 128 + 6, 116, 116); } }, [w / 1.6, d / 1.6]);
  const fl = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.55 })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const ceil = mesh(new THREE.PlaneGeometry(w, d), std('#f6eadb', { roughness: 0.9 }), 0, h, 0, g); ceil.rotation.x = Math.PI / 2;
  // back wall with a window (x -0.7..0.7, y 1.25..2.25)
  const W0 = -0.75, W1 = 0.75, Y0 = 1.3, Y1 = 2.3, z0 = -d / 2;
  const pane = (W, H, x, y, z, ry = 0, m = wall) => { const p = mesh(new THREE.PlaneGeometry(W, H), m, x, y, z, g); p.rotation.y = ry; return p; };
  pane(w / 2 + W0, h, (-w / 2 + W0) / 2, h / 2, z0); pane(w / 2 - W1, h, (W1 + w / 2) / 2, h / 2, z0); pane(W1 - W0, Y0, 0, Y0 / 2, z0); pane(W1 - W0, h - Y1, 0, (h + Y1) / 2, z0);
  pane(d, h, -w / 2, h / 2, 0, Math.PI / 2); pane(d, h, w / 2, h / 2, 0, -Math.PI / 2); pane(w, h, 0, h / 2, d / 2, Math.PI);
  // tiled splash behind the counter (y 0.9..1.3 and round the window)
  const tm = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.3 });
  pane(w - 0.02, 0.4, 0, 1.1, z0 + 0.004, 0, tm);
  // window frame + an evening sky outside with a garden silhouette
  const fr = std('#fff7ec', { roughness: 0.5 });
  for (const y of [Y0, Y1]) box(W1 - W0 + 0.1, 0.06, 0.1, fr, 0, y, z0, g); for (const x of [W0, W1, 0]) box(0.06, Y1 - Y0, 0.08, fr, x, (Y0 + Y1) / 2, z0, g);
  box(W1 - W0 + 0.2, 0.04, 0.18, fr, 0, Y0 - 0.02, z0 + 0.06, g);
  const skyT = ctex(512, 512, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f6a86a'); gr.addColorStop(0.55, '#ffd29a'); gr.addColorStop(1, '#ffe8c0'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = '#6e5a3a'; for (let i = 0; i < 9; i++) { const x = (i + 0.5) * W / 8 + 20 * Math.sin(i * 3), r = 50 + 40 * hash(i); c.beginPath(); c.arc(x, H * 0.78, r, 0, 7); c.fill(); } c.fillRect(0, H * 0.8, W, H); });
  const sky = mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false })); sky.position.set(0, 1.75, z0 - 1.2); sky.castShadow = false; g.add(sky);
  // pendant lamps over the table: a brass cone shade, a glowing bulb
  const brass = std('#c99a4a', { metalness: 0.85, roughness: 0.3 }), bulbM = new THREE.MeshStandardMaterial({ color: '#fff2d0', emissive: '#ffc070', emissiveIntensity: 3, toneMapped: false });
  const lamps = [];
  for (const x of [-0.45, 0.45]) {
    const L = new THREE.Group(); L.position.set(x, 1.95, 0.15); g.add(L);
    cyl(0.003, 0.003, h - 1.95, std('#222'), 0, (h - 1.95) / 2, 0, L, 6);
    const sh = mesh(new THREE.ConeGeometry(0.13, 0.13, 28, 1, true), brass, 0, 0, 0, L); sh.material.side = THREE.DoubleSide;
    const b = mesh(new THREE.SphereGeometry(0.035, 16, 10), bulbM, 0, -0.05, 0, L); b.castShadow = false;
    lamps.push(L);
  }
  return { g, lamps, z0, window: { W0, W1, Y0, Y1 } };
}

// ---------------- hot air, smoke, ash ----------------
const softTex = ctex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
// heat: n thin warm slivers streaming from the nozzle toward the target; .set(t, on, from, to, color)
export function heat(n = 60) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, n); im.frustumCulled = false; im.castShadow = false; im.userData.noAO = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  im.set = (t, on, from, to, cam, color = '#ffd9a0') => {
    m.color.set(color);
    const dir = to.clone().sub(from), L = dir.length(); dir.normalize();
    const side = new THREE.Vector3().crossVectors(dir, v3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, dir);
    for (let i = 0; i < n; i++) {
      if (on <= 0) { im.setMatrixAt(i, zero); continue; }
      const sp = 1.3 + hash(i * 2.7), ph = (t * sp + hash(i * 1.9)) % 1, r = (0.15 + 0.7 * hash(i * 4.1)) * L * 0.22 * ph;
      const a = hash(i * 7.3) * Math.PI * 2, p = from.clone().addScaledVector(dir, ph * L * 1.05).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r + Math.sin(t * 9 + i) * 0.01 * L);
      const len = L * (0.12 + 0.12 * hash(i * 3.3)) * on, wid = L * 0.006 * (1 - ph * 0.5);
      // a sliver along dir, its face toward the camera
      const zAxis = cam.clone().sub(p).normalize(), xAxis = dir.clone(), yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize(); zAxis.crossVectors(xAxis, yAxis);
      m4.makeBasis(xAxis, yAxis, zAxis); q.setFromRotationMatrix(m4);
      const fade = Math.sin(Math.PI * ph);
      m4.compose(p, q, v3(len * fade + 1e-4, wid * fade + 1e-4, 1)); im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true; m.opacity = 0.32 * clamp(on);
  };
  return im;
}
// smoke / steam puffs rising from a point: .set(t, amount, at, color, rise)
export function smoke(n = 40) {
  const group = new THREE.Group(), sp = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.castShadow = false; group.add(s); sp.push(s); }
  group.set = (t, amt, at, color = '#e8e0d4', rise = 0.35, size = 0.08, op = 0.35) => {
    sp.forEach((s, i) => {
      const life = 1.6 + hash(i * 3.1), ph = ((t + hash(i * 5.7) * life) % life) / life;
      s.visible = amt > 0.001; if (!s.visible) return;
      s.position.copy(at).add(v3((hash(i * 1.3) - 0.5) * size * 0.8 + Math.sin(t * 1.3 + i) * size * 0.4 * ph, rise * ph, (hash(i * 2.9) - 0.5) * size * 0.8));
      const sc = size * (0.5 + 1.8 * ph); s.scale.set(sc, sc, sc); s.material.color.set(color); s.material.opacity = op * amt * Math.sin(Math.PI * ph) * (0.6 + 0.4 * hash(i));
    });
  };
  return group;
}
// ash: instanced dark crumbs that fall from a box of points onto a floor height and settle in a pile; .set(k, centre, floorY)
export function ash(n = 700) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#141110', roughness: 1 }), n);
  im.frustumCulled = false; im.castShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  im.set = (k, c, floorY, sc = 1) => {
    for (let i = 0; i < n; i++) {
      // each crumb starts somewhere on the shrimp's silhouette (a C), leaves at its own time, falls with gravity, lands near the skewer foot
      const a = -2.3 + 3.9 * hash(i * 1.7), r = 0.075 + 0.02 * (hash(i * 2.3) - 0.5);
      const x0 = c.x + (Math.cos(a) * r * 0.8 - 0.02) * sc, y0 = c.y + Math.sin(a) * r * sc, z0 = c.z + (hash(i * 3.9) - 0.5) * 0.04 * sc;
      const t0 = clamp((0.15 - Math.sin(a) * r) / 0.4) * 0.6, kk = clamp((k - t0) / 0.5);
      if (k <= t0 || k <= 0) { im.setMatrixAt(i, zero); continue; }
      const fall = Math.min(1, kk * 1.6), drop = y0 - floorY, y = Math.max(floorY + 0.002 * sc, y0 - drop * fall * fall);
      const px = lerp(x0, c.x + (hash(i * 5.1) - 0.5) * 0.09 * sc, fall), pz = lerp(z0, c.z + (hash(i * 6.3) - 0.5) * 0.07 * sc, fall);
      const s = (0.0012 + 0.0026 * hash(i * 7.7)) * sc; e.set(hash(i) * 6, hash(i * 2) * 6 + kk * 3, 0); q.setFromEuler(e);
      m4.compose(v3(px, y, pz), q, v3(s, s * 0.7, s)); im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}
