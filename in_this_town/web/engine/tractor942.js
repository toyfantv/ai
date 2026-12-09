// ep942's kit: a red utility tractor (T-25 style, built in metres, its own group scaled to the world), the muddy field track with
// crops either side, the burlap sack, the rope (rebuilt per frame along a path), mud clods. All procedural.
import * as THREE from 'three';
import { v3 } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const H = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
export const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
export const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
export function tex(w, h, draw, rep, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const HP = Math.PI / 2;

// ---- dimensions (metres). The tractor faces -z; the rear axle is at z = 0
export const M = 3.3;                  // world units per metre
export const RR = 0.72, RW = 0.36, RX = 0.86;   // rear tyre radius, width, half track
export const FR = 0.4, FX = 0.74, FZ = -1.85;   // front tyre radius, half track, axle z
export const SINK = 0.13;              // the hero (left, -x) rear tyre sits this deep in the mud

// ---- textures
function noiseBlot(x, w, h, n, cols, rmin, rmax, a = 0.5) { for (let i = 0; i < n; i++) { x.globalAlpha = a * (0.4 + 0.6 * H(i * 1.7)); x.fillStyle = cols[i % cols.length]; x.beginPath(); x.ellipse(H(i) * w, H(i + 0.3) * h, rmin + H(i + 0.6) * (rmax - rmin), (rmin + H(i + 0.9) * (rmax - rmin)) * (0.5 + H(i * 3)), H(i * 5) * 3, 0, 7); x.fill(); } x.globalAlpha = 1; }
export const mudTex = () => tex(512, 512, (x, w, h) => { x.fillStyle = '#6b5446'; x.fillRect(0, 0, w, h); noiseBlot(x, w, h, 900, ['#5a4538', '#7d6352', '#8a705c', '#4a382d', '#6f5a4a'], 2, 14, 0.6); noiseBlot(x, w, h, 300, ['#a08670', '#3d2e24'], 1, 4, 0.8); }, [1, 1]);
export const dirtTex = () => tex(1024, 1024, (x, w, h) => { x.fillStyle = '#8a6a50'; x.fillRect(0, 0, w, h); noiseBlot(x, w, h, 2600, ['#7a5c44', '#9a7a5e', '#a8896c', '#6a4e3a', '#8f7258', '#b39878'], 2, 18, 0.5); noiseBlot(x, w, h, 1400, ['#5a412f', '#c4a888', '#4d3828'], 1, 5, 0.75); }, [1, 1]);
export const burlapTex = () => tex(512, 512, (x, w, h) => { x.fillStyle = '#b9c2c6'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 4) { x.fillStyle = i % 8 ? 'rgba(90,100,108,.16)' : 'rgba(255,255,255,.12)'; x.fillRect(0, i, w, 2); } for (let i = 0; i < w; i += 4) { x.fillStyle = i % 8 ? 'rgba(80,90,98,.14)' : 'rgba(255,255,255,.1)'; x.fillRect(i, 0, 2, h); } noiseBlot(x, w, h, 120, ['#8e8f86', '#a7b0b2', '#7a6e60'], 8, 40, 0.18); }, [2, 2]);
export const ropeTex = () => tex(256, 64, (x, w, h) => { x.fillStyle = '#e2c27a'; x.fillRect(0, 0, w, h); for (let i = -64; i < w + 64; i += 22) { x.strokeStyle = '#b08a44'; x.lineWidth = 5; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 40, h); x.stroke(); x.strokeStyle = '#f6e0a6'; x.lineWidth = 3; x.beginPath(); x.moveTo(i + 9, 0); x.lineTo(i + 49, h); x.stroke(); } }, [1, 1]);
export const tyreTex = () => tex(512, 512, (x, w, h) => { x.fillStyle = '#4a4440'; x.fillRect(0, 0, w, h); noiseBlot(x, w, h, 1400, ['#6b5a4a', '#33302c', '#7a6656', '#5c4c3e', '#857262'], 2, 9, 0.55); }, [3, 3]);

// ---- a rear / front tyre with chevron lugs + the red dished rim. Spins about local x. Outer face toward -x (sd = -1) or +x
export function wheel(r, w, sd, mats, o = {}) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const prof = [], n = 14; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; prof.push(new THREE.Vector2(r * 0.66 + Math.sin(a) * (r * 0.28), (-Math.cos(a)) * w / 2)); }
  const body = new THREE.LatheGeometry(prof, 64); body.rotateZ(HP); add(spin, body, mats.tyre);
  // lugs: chevrons, two bars a pitch, alternate sides
  const lugs = [], N = o.lugs || 22, bw = w * 0.56, lh = r * 0.075;
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(bw, lh, r * 0.12); b.translate(s * bw / 2 * 0.9, 0, 0); b.rotateY(s * 0.55); b.translate(0, r * 0.94 - lh / 2 + 0.01, s * r * 0.05); b.rotateX(a + (s > 0 ? 0.13 : 0)); lugs.push(b); } }
  add(spin, mergeGeometries(lugs), mats.lug);
  // rim: dish with oval holes, the outer ring, hub, nuts
  const rr = r * 0.6, sh = new THREE.Shape(); sh.absarc(0, 0, rr, 0, Math.PI * 2, false);
  const holes = o.holes ?? 8; for (let i = 0; i < holes; i++) { const a = (i / holes) * Math.PI * 2, hp = new THREE.Path(), cx = Math.cos(a) * rr * 0.62, cy = Math.sin(a) * rr * 0.62; hp.absellipse(cx, cy, rr * 0.17, rr * 0.11, 0, Math.PI * 2, true, a); sh.holes.push(hp); }
  const dish = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 48 }); dish.rotateY(-HP * sd); dish.translate(sd * w * 0.1, 0, 0); add(spin, dish, mats.rim);
  const ring = new THREE.CylinderGeometry(rr * 1.06, rr * 1.06, w * 0.86, 64, 1, true); ring.rotateZ(HP); const rm = add(spin, ring, mats.rimIn); void rm;
  for (const k of [-1, 1]) { const lip = new THREE.TorusGeometry(rr * 1.08, 0.018, 8, 64); lip.rotateY(HP); lip.translate(k * w * 0.43, 0, 0); add(spin, lip, mats.rim); }
  const hub = cyl(rr * 0.3, rr * 0.34, w * 0.36, 32); hub.rotateZ(HP); hub.translate(sd * w * 0.22, 0, 0); add(spin, hub, mats.rim);
  const cap = cyl(rr * 0.17, rr * 0.2, 0.08, 24); cap.rotateZ(HP); cap.translate(sd * w * 0.42, 0, 0); add(spin, cap, mats.dark);
  const nuts = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = cyl(0.018, 0.018, 0.04, 6); b.rotateZ(HP); b.translate(sd * (w * 0.1 + 0.03), Math.sin(a) * rr * 0.86, Math.cos(a) * rr * 0.86); nuts.push(b); const c = cyl(0.016, 0.016, 0.03, 6); c.rotateZ(HP); c.translate(sd * (w * 0.41), Math.sin(a + 0.4) * rr * 0.24, Math.cos(a + 0.4) * rr * 0.24); nuts.push(c); }
  add(spin, mergeGeometries(nuts), mats.steel);
  g.userData = { spin, r, w, sd, rr }; return g;
}

// ---- the tractor
export function tractor(scene) {
  const red = std('#d8301c', { roughness: 0.42, metalness: 0.15 }), red2 = std('#c22a18', { roughness: 0.55, metalness: 0.1 });
  const mats = { tyre: std('#fff', { map: tyreTex(), roughness: 0.95 }), lug: std('#4a4038', { map: tyreTex(), roughness: 0.95 }), rim: std('#c8402e', { roughness: 0.6, metalness: 0.2 }), rimIn: std('#a83a2c', { roughness: 0.7, side: THREE.DoubleSide }), dark: std('#2a2a2c', { roughness: 0.5, metalness: 0.4 }), steel: std('#8a8a86', { roughness: 0.4, metalness: 0.7 }) };
  const blue = std('#2a3f7a', { roughness: 0.5, metalness: 0.35 }), blk = std('#1c1d20', { roughness: 0.5, metalness: 0.3 }), glass = std('#2c3a40', { roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.32, depthWrite: false }), chrome = std('#e0e0dc', { roughness: 0.18, metalness: 0.9 });
  const lamp = std('#fff6dc', { roughness: 0.15, emissive: '#fff0c0', emissiveIntensity: 0.25 }), amber = std('#ff9a2a', { roughness: 0.3, emissive: '#ff7a10', emissiveIntensity: 0.3 }), redL = std('#c01010', { roughness: 0.3, emissive: '#900', emissiveIntensity: 0.2 }), seatM = std('#2a2a2a', { roughness: 0.85 });
  const T = new THREE.Group(), body = new THREE.Group(); T.add(body); T.scale.setScalar(M); scene.add(T);
  const W = {};
  // wheels: rear left (hero) / right, front left / right
  W.rl = wheel(RR, RW, -1, mats); W.rl.position.set(-RX, RR, 0); T.add(W.rl);
  W.rr = wheel(RR, RW, 1, mats); W.rr.position.set(RX, RR, 0); T.add(W.rr);
  W.fl = wheel(FR, 0.2, -1, mats, { lugs: 16, holes: 6 }); W.fl.position.set(-FX, FR, FZ); T.add(W.fl);
  W.fr = wheel(FR, 0.2, 1, mats, { lugs: 16, holes: 6 }); W.fr.position.set(FX, FR, FZ); T.add(W.fr);
  // drivetrain (blue) and axles
  add(body, rb(0.5, 0.42, 1.9, 0.05), blue, 0, 0.62, -1.0); add(body, rb(0.62, 0.5, 0.6, 0.05), blue, 0, 0.72, -0.05);
  for (let i = 0; i < 6; i++) add(body, rb(0.56, 0.05, 0.08, 0.02), blk, 0, 0.5 + i * 0.07, -1.6 + i * 0.03);
  const ax = cyl(0.09, 0.09, RX * 2 - 0.3, 16); ax.rotateZ(HP); add(body, ax, blue, 0, RR, 0); const fax = cyl(0.06, 0.06, FX * 2 - 0.15, 12); fax.rotateZ(HP); add(body, fax, blk, 0, FR, FZ);
  for (const s of [-1, 1]) { const hs = cyl(0.16, 0.12, 0.3, 20); hs.rotateZ(HP); add(body, hs, blue, s * (RX - 0.34), RR, 0); }
  // hood + grille + lights
  add(body, rb(0.72, 0.56, 1.52, 0.08), red, 0, 1.08, -1.72); add(body, rb(0.76, 0.06, 1.5, 0.03), red2, 0, 1.38, -1.72);
  add(body, rb(0.6, 0.42, 0.05, 0.02), blk, 0, 1.06, -2.48); for (let i = 0; i < 7; i++) add(body, new THREE.BoxGeometry(0.56, 0.018, 0.02), chrome, 0, 0.9 + i * 0.055, -2.505);
  for (const s of [-1, 1]) { const h = cyl(0.075, 0.075, 0.08, 24); h.rotateX(HP); add(body, h, red, s * 0.27, 1.27, -2.5); const l = cyl(0.06, 0.06, 0.02, 24); l.rotateX(HP); add(body, l, lamp, s * 0.27, 1.27, -2.545); }
  for (let i = 0; i < 5; i++) add(body, new THREE.BoxGeometry(0.01, 0.2, 0.6), blk, -0.361, 1.1, -1.35 - i * 0.14); for (let i = 0; i < 5; i++) add(body, new THREE.BoxGeometry(0.01, 0.2, 0.6), blk, 0.361, 1.1, -1.35 - i * 0.14);
  const ex = cyl(0.045, 0.045, 0.9, 12); add(body, ex, blk, 0.26, 1.75, -1.4); add(body, cyl(0.055, 0.045, 0.12, 12), blk, 0.26, 2.22, -1.4);
  // front weight frame + front axle bracket
  add(body, rb(0.7, 0.18, 0.2, 0.03), blk, 0, 0.62, -2.5);
  // fenders over the rear wheels: a curved shell + a flat top, a lamp cluster at the rear corner
  for (const s of [-1, 1]) {
    const sh = new THREE.CylinderGeometry(RR + 0.12, RR + 0.12, RW + 0.16, 40, 1, true, 0.2, 2.4); sh.rotateZ(HP);
    add(body, sh, std('#d8301c', { roughness: 0.42, metalness: 0.15, side: THREE.DoubleSide }), s * RX, RR, 0);
    add(body, rb(RW + 0.18, 0.06, 0.9, 0.02), red, s * RX, RR + 0.76, -0.25);
    add(body, rb(0.05, 0.6, 1.05, 0.02), red2, s * (RX - RW / 2 - 0.1), RR + 0.42, -0.2);
    const lc = rb(0.14, 0.2, 0.12, 0.02); add(body, lc, red, s * (RX + 0.06), RR + 0.62, 0.5); const ll = cyl(0.045, 0.045, 0.02, 20); ll.rotateX(HP); add(body, ll, lamp, s * (RX + 0.06), RR + 0.66, 0.57); const lr = cyl(0.035, 0.035, 0.02, 20); lr.rotateX(HP); add(body, lr, s < 0 ? redL : amber, s * (RX + 0.06), RR + 0.56, 0.57);
    const hl = cyl(0.06, 0.06, 0.08, 24); hl.rotateX(HP); add(body, hl, red, s * (RX + 0.04), RR + 0.62, -0.62); const hll = cyl(0.05, 0.05, 0.02, 24); hll.rotateX(HP); add(body, hll, lamp, s * (RX + 0.04), RR + 0.62, -0.665);
  }
  // cab: floor, lower panels, posts, roof, glass
  const CB = { x: 0.68, z0: -0.95, z1: 0.42, y0: 0.98, y1: 2.62 };
  add(body, rb(1.2, 0.06, 1.4, 0.02), red2, 0, CB.y0, -0.27);
  add(body, rb(1.4, 0.12, 1.5, 0.05), red, 0, CB.y1, -0.27); add(body, rb(1.3, 0.05, 1.4, 0.04), red2, 0, CB.y1 + 0.08, -0.27);
  for (const [x, z] of [[-CB.x, CB.z0], [CB.x, CB.z0], [-CB.x, CB.z1], [CB.x, CB.z1]]) add(body, rb(0.07, CB.y1 - CB.y0 - 0.32, 0.07, 0.02), red, x, (CB.y0 + 0.32 + CB.y1) / 2, z);
  add(body, rb(1.36, 0.34, 0.06, 0.02), red, 0, CB.y0 + 0.17, CB.z0); add(body, rb(1.36, 0.06, 0.06, 0.02), red, 0, CB.y0 + 0.36, CB.z1); add(body, rb(1.36, 0.08, 0.06, 0.02), red, 0, CB.y1 - 0.08, CB.z0); add(body, rb(1.36, 0.08, 0.06, 0.02), red, 0, CB.y1 - 0.08, CB.z1);
  for (const s of [-1, 1]) { add(body, rb(0.06, 0.08, CB.z1 - CB.z0, 0.02), red, s * CB.x, CB.y1 - 0.08, (CB.z0 + CB.z1) / 2); add(body, rb(0.05, 0.05, CB.z1 - CB.z0, 0.02), red, s * CB.x, CB.y0 + 0.68, (CB.z0 + CB.z1) / 2); }
  const gl = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 6; body.add(m); return m; };
  gl(1.26, 1.0, 0, CB.y0 + 0.86, CB.z0 - 0.01, 0); gl(1.26, 0.95, 0, CB.y0 + 0.86, CB.z1 + 0.01, 0); W.sideGlass = [gl(1.3, 0.62, -CB.x - 0.005, CB.y1 - 0.42, (CB.z0 + CB.z1) / 2, HP), gl(1.3, 0.62, CB.x + 0.005, CB.y1 - 0.42, (CB.z0 + CB.z1) / 2, HP)];
  // inside: seat, wheel, dash, levers
  add(body, rb(0.46, 0.1, 0.42, 0.04), seatM, 0, CB.y0 + 0.42, 0.05); add(body, rb(0.44, 0.5, 0.1, 0.04), seatM, 0, CB.y0 + 0.7, 0.28); add(body, cyl(0.05, 0.05, 0.36, 10), blk, 0, CB.y0 + 0.2, 0.05);
  add(body, rb(0.8, 0.5, 0.25, 0.04), red2, 0, CB.y0 + 0.4, CB.z0 + 0.14); add(body, rb(0.5, 0.18, 0.12, 0.03), blk, 0, CB.y0 + 0.7, CB.z0 + 0.12);
  const col = cyl(0.03, 0.04, 0.6, 12); col.rotateX(0.75); add(body, col, blk, 0, CB.y0 + 0.86, CB.z0 + 0.34);
  W.steer = new THREE.Group(); W.steer.position.set(0, CB.y0 + 1.08, CB.z0 + 0.53); W.steer.rotation.x = -0.82; body.add(W.steer); add(W.steer, new THREE.TorusGeometry(0.19, 0.016, 10, 40).rotateX(HP), blk); for (let i = 0; i < 3; i++) { const sp = new THREE.BoxGeometry(0.17, 0.012, 0.02); sp.translate(0.09, 0, 0); sp.rotateY(i * 2.094 + 0.5); add(W.steer, sp, blk); } add(W.steer, cyl(0.035, 0.035, 0.04, 16), blk);
  W.lever = new THREE.Group(); W.lever.position.set(0.22, CB.y0 + 0.08, CB.z0 + 0.62); body.add(W.lever); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 10, 0, Math.PI * 2, 0, HP), std('#3a3a3c', { roughness: 0.6 })); W.lever.add(b); const st = cyl(0.012, 0.014, 0.62, 10); st.translate(0, 0.31, 0); add(W.lever, st, chrome); add(W.lever, new THREE.SphereGeometry(0.038, 18, 12), blk, 0, 0.63, 0); }
  W.lever2 = add(body, cyl(0.01, 0.012, 0.42, 8), chrome, 0.32, CB.y0 + 0.2, CB.z0 + 0.5, -0.3, 0, -0.2);
  // three-point hitch (rear), drawbar, PTO
  for (const s of [-1, 1]) { const a = rb(0.06, 0.06, 0.75, 0.02); add(body, a, blk, s * 0.32, 0.46, 0.62, 0.35); add(body, rb(0.04, 0.4, 0.04, 0.01), blk, s * 0.3, 0.72, 0.52, -0.2); }
  add(body, rb(0.06, 0.06, 0.6, 0.02), blk, 0, 0.92, 0.55, -0.2); add(body, rb(0.5, 0.08, 0.12, 0.02), blk, 0, 0.42, 0.42); const pto = cyl(0.03, 0.03, 0.15, 10); pto.rotateX(HP); add(body, pto, chrome, 0, 0.62, 0.4);
  add(body, rb(0.7, 0.3, 0.3, 0.05), blue, 0, 0.74, 0.33);
  // the cab's steps
  for (const s of [-1, 1]) add(body, rb(0.3, 0.03, 0.2, 0.01), blk, s * (CB.x + 0.04), 0.62, -0.75);
  T.traverse((o) => { if (o.isMesh && o.material === glass) o.castShadow = false; });
  W.T = T; W.body = body; W.CB = CB; W.mats = mats; return W;
}

// ---- the field: a dirt track (z along the track), crops either side to the horizon, the mud hole round the hero wheel
export function field(scene, mudC) {
  const G = new THREE.Group(); scene.add(G);
  const dt = dirtTex(); dt.repeat.set(70, 70);
  const gg = new THREE.PlaneGeometry(1400, 1400, 160, 160); gg.rotateX(-HP); { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x - mudC.x, z - mudC.z); let y = 0.06 * Math.sin(x * 0.9) * Math.sin(z * 0.7) + 0.05 * Math.sin(x * 2.3 + z * 1.7); if (Math.abs(x) > 16) y += 0.25 + 0.1 * Math.sin(z * 0.3); y += -0.12 * Math.exp(-(d * d) / 18); p.setY(i, y); } gg.computeVertexNormals(); }
  const ground = new THREE.Mesh(gg, std('#fff', { map: dt, roughness: 0.95 })); ground.receiveShadow = true; G.add(ground);
  // tyre ruts along the track
  const rutM = std('#6e5440', { map: dt, roughness: 0.9 }); for (const x of [-RX * M, RX * M]) for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 400), rutM); r.rotation.x = -HP; r.position.set(x + (i ? 0.25 : -0.25), 0.03, -100); r.receiveShadow = true; void r; }
  // the mud hole: a wet dark disc, slightly raised rim of thrown mud, and clods
  const mt = mudTex(); mt.repeat.set(4, 4);
  const mg = new THREE.CircleGeometry(1, 80, 0, Math.PI * 2); { const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), r = Math.hypot(x, y), k = 1 + 0.22 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 7); p.setXY(i, x * k * 5.2, y * k * 3.6); p.setZ(i, 0.05 * Math.sin(x * 9) * Math.sin(y * 8) * r); } mg.computeVertexNormals(); } mg.rotateX(-HP);
  const mud = new THREE.Mesh(mg, std('#fff', { map: mt, roughness: 0.28, metalness: 0.05, color: '#6e5646' })); mud.position.set(mudC.x, -0.02, mudC.z); mud.receiveShadow = true; G.add(mud);
  // crops: rows of leafy plants on both sides
  const leaf = []; for (let i = 0; i < 7; i++) { const p = new THREE.PlaneGeometry(0.22, 0.6); p.translate(0, 0.3, 0); p.rotateX(-0.5 - H(i) * 0.4); p.rotateY((i / 7) * Math.PI * 2); leaf.push(p); } const lg = mergeGeometries(leaf);
  const cm = std('#fff', { side: THREE.DoubleSide, roughness: 0.8 }); const n = 9000, I = new THREE.InstancedMesh(lg, cm, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let k = 0;
  for (let s of [-1, 1]) for (let row = 0; row < 30 && k < n; row++) for (let j = 0; j < 150 && k < n; j++) { const x = s * (9.5 + row * 1.25 + (H(j + row) - 0.5) * 0.3), z = 40 - j * 1.6 + H(j * 3 + row) * 0.6, sc = 1.2 + H(k * 1.3) * 0.9; m4.compose(v3(x, 0.05, z), q.setFromEuler(new THREE.Euler(0, H(k) * 6.3, 0)), v3(sc, sc * (0.9 + H(k * 2) * 0.5), sc)); I.setMatrixAt(k, m4); I.setColorAt(k, c.set(['#4f9a2c', '#6aae34', '#3f8a28', '#7fbe40', '#5aa02e'][k % 5])); k++; }
  I.count = k; I.castShadow = true; I.receiveShadow = true; I.frustumCulled = false; G.add(I);
  // far field bands (green / yellow) and a tree line
  const band = (x0, x1, col, y = 0.35) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1200), std(col, { roughness: 1 })); b.rotation.x = -HP; b.position.set((x0 + x1) / 2, y, -300); G.add(b); };
  band(44, 700, '#7fae3e'); band(-700, -44, '#86b444');
  const tl = []; for (let i = 0; i < 140; i++) { const s = new THREE.IcosahedronGeometry(1, 1); s.scale(5 + H(i) * 6, 4 + H(i + 1) * 5, 5); s.translate(-500 + i * 7.5, 3, -560 - H(i * 2) * 40); tl.push(s); } G.add(new THREE.Mesh(mergeGeometries(tl), std('#5f8a44', { roughness: 1, flatShading: true })));
  return { G, ground, mud, crops: I };
}

// ---- the sack: a lumpy burlap bag (lying, long axis along x), the tied neck at -x, a rope band round it
export function sack(scene) {
  const g = new THREE.Group(), sq = new THREE.Group(); g.add(sq); const bt = burlapTex(); const m = std('#fff', { map: bt, roughness: 0.95 });
  const geo = new THREE.SphereGeometry(1, 48, 32); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const bump = 1 + 0.06 * Math.sin(x * 5 + z * 3) + 0.05 * Math.sin(y * 7 - x * 4) + 0.04 * Math.sin(z * 9); x *= 1.0; y = y < 0 ? y * 0.55 : y * 0.85; if (x < -0.55) { const k = (x + 0.55) / -0.45; y *= 1 - 0.5 * k; z *= 1 - 0.55 * k; } p.setXYZ(i, x * bump * 0.95, (y * bump) + 0.47, z * bump * 0.78); } geo.computeVertexNormals(); }
  const bag = add(sq, geo, m); const neck = new THREE.ConeGeometry(0.2, 0.45, 20, 1, true); neck.rotateZ(HP); add(sq, neck, std('#fff', { map: bt, roughness: 0.95, side: 2 }), -1.15, 0.42, 0);
  const ear = new THREE.SphereGeometry(0.2, 16, 10); ear.scale(1.2, 0.7, 1.4); add(sq, ear, m, -1.42, 0.42, 0); add(sq, new THREE.TorusGeometry(0.11, 0.035, 8, 20).rotateY(HP), std('#c8a86a'), -1.02, 0.43, 0);
  scene.add(g); g.scale.setScalar(M * 0.42); g.userData = { sq, bag, mat: m }; return g;
}

// ---- rope: a tube along a polyline, rebuilt per frame
export function rope(scene, rad = 0.035 * M) {
  const t = ropeTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; const mesh = new THREE.Mesh(new THREE.BufferGeometry(), std('#fff', { map: t, roughness: 0.85 })); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, set(pts) { if (!pts || pts.length < 2) { mesh.visible = false; return; } mesh.visible = true; const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); const L = c.getLength(); mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(c, Math.min(600, Math.max(24, Math.round(L * 6))), rad, 10); t.repeat.set(L / (rad * 9), 1); } };
}

// ---- mud clods (instanced lumps): set(list of [x, y, z, s])
export function clods(scene, n, col = '#4a3a2e') {
  const g = new THREE.IcosahedronGeometry(1, 1); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + 0.25 * H(i)), p.getY(i) * 0.7, p.getZ(i) * (1 + 0.2 * H(i + 5))); g.computeVertexNormals(); }
  const I = new THREE.InstancedMesh(g, std(col, { roughness: 0.45, map: mudTex() }), n); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; scene.add(I); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  return { I, set(L) { let k = 0; for (const [x, y, z, s, r = 0] of L) { if (k >= n) break; m4.compose(v3(x, y, z), q.setFromEuler(new THREE.Euler(r, r * 2.3, r * 1.7)), v3(s, s, s)); I.setMatrixAt(k++, m4); } I.count = k; I.instanceMatrix.needsUpdate = true; } };
}

// ---- the cyan arrow of the gear shot: a flat arrow mesh in screen-ish space (drawn without depth test)
export function arrowMesh(scene) {
  const s = new THREE.Shape(); s.moveTo(0, -0.12); s.lineTo(0.75, -0.12); s.lineTo(0.75, -0.3); s.lineTo(1.15, 0); s.lineTo(0.75, 0.3); s.lineTo(0.75, 0.12); s.lineTo(0, 0.12); s.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#2ff2e0', depthTest: false, transparent: true, toneMapped: false })); m.renderOrder = 40; m.userData.noAO = true; scene.add(m); m.visible = false; return m;
}

// ---- clouds: a few soft billboard puffs high in the sky
export function clouds(scene) {
  const t = tex(256, 128, (x) => { for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); void g; const cx = 40 + H(i) * 176, cy = 70 + (H(i + 1) - 0.6) * 40, r = 18 + H(i + 2) * 26, rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } });
  const L = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: '#fff8ee' })); s.position.set(-900 + H(i * 3) * 1800, 140 + H(i * 5) * 120, -1100 - H(i * 7) * 300); s.scale.set(260 + H(i) * 200, 120 + H(i + 9) * 60, 1); scene.add(s); L.push(s); } return L;
}
