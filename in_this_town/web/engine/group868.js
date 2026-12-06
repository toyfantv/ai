// Episode 868 (INV-058 "High School Group Projects", video-farm stories/oddtilt-originals/INV-058_high_school_group_projects.md):
// props built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   glueBottle()        a white school-glue bottle with an orange twist cap (Kyle's snack)
//   marker()            a dry-erase marker (the one sentence)
//   slideTex(kind)      canvas textures: 'laptop' (the slideshow at 90%), 'credit' (the projector: OUR SLIDESHOW by KYLE)
//   cartFrame(w, h)     a rolling whiteboard's steel stand on four casters (the Polyfork board sits on it)
//   elevator(w, h)      a school elevator in a wall: steel frame, the doors slid open, a black shaft and a cable, the sign
//   shaftWalls(h)       the shaft (2 x 2 m) going up h metres: concrete walls, painted floor numbers, rails, a cable
//   bulletTrain(cars)   a white bullet train (nose car + cars), a blue stripe, a window band, headlights; length in .userData.len
//   lantern(col)        a red paper lantern (an emissive glow inside, gold caps, a tassel)
//   paifang()           a red Chinese gate with a green-tiled roof (the station's entrance)
//   track(len)          two rails on sleepers along +x
//   peak(r, h, seed)    a snowy mountain (noise-displaced cone, rock faces where it is steep)
//   prayerFlags(len, n) a string of five-colour prayer flags
//   portal()            a rock cliff with the tunnel's dark arch at its foot, facing +x
//   snowWave(w)         the avalanche's front: a rolling white billow (a lumpy half cylinder), moved by the episode
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3 } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;

export function glueBottle() {
  return wrap((m) => {
    const body = std('#f6f4ee', { roughness: 0.35 });
    cyl(0.032, 0.034, 0.12, body, 0, 0.06, 0, m, 24);
    cyl(0.032, 0.018, 0.03, body, 0, 0.135, 0, m, 24);
    cyl(0.014, 0.004, 0.04, std('#ff8a1e', { roughness: 0.4 }), 0, 0.17, 0, m, 16);
    const lab = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ff8a1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = FONT(900, 60); c.textAlign = 'center'; c.fillText('GLUE', w / 2, 78); c.font = FONT(700, 22); c.fillText('SCHOOL • WASHABLE', w / 2, 112); });
    const l = mesh(new THREE.CylinderGeometry(0.0345, 0.0345, 0.06, 24, 1, true, -1.2, 2.4), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 }), 0, 0.06, 0, m); void l;
  });
}
export function marker() {
  return wrap((m) => { const b = cyl(0.009, 0.009, 0.13, std('#f4f4f4', { roughness: 0.4 }), 0, 0, 0, m, 12); b.rotation.z = Math.PI / 2;
    const c = cyl(0.0105, 0.0105, 0.045, std('#1f5fe0', { roughness: 0.4 }), 0.075, 0, 0, m, 12); c.rotation.z = Math.PI / 2; });
}
export function slideTex(kind) {
  if (kind === 'laptop') return canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#16213a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34a'; c.font = FONT(900, 44); c.fillText('THE ROMAN EMPIRE', 24, 62);
    c.fillStyle = '#fff'; c.font = FONT(700, 24); ['Slide 37 of 41', '• timeline (done)', '• sources (done)', '• 412 citations (done)'].forEach((s, i) => c.fillText(s, 28, 110 + i * 34));
    c.fillStyle = '#2a3550'; c.fillRect(24, 262, w - 48, 30); c.fillStyle = '#3ce07a'; c.fillRect(24, 262, (w - 48) * 0.9, 30); c.fillStyle = '#fff'; c.font = FONT(900, 22); c.fillText('90%', w - 90, 285); });
  return canvasTex(1024, 576, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a46c8'); g.addColorStop(1, '#7a2ad8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd34a'; c.textAlign = 'center'; c.font = FONT(900, 92); c.fillText('THE ROMAN EMPIRE', w / 2, 210); c.fillStyle = '#fff'; c.font = FONT(900, 64); c.fillText('a group project', w / 2, 300);
    c.fillStyle = '#ff5a8a'; c.font = FONT(900, 84); c.fillText('by KYLE', w / 2, 440); });
}
// a rolling whiteboard's stand: two uprights on splayed feet with casters; the board's centre goes at (0, h, 0)
export function cartFrame(w = 1.7, h = 1.35) {
  return wrap((m) => { const st = std('#c9ced6', { metalness: 0.75, roughness: 0.3 }), blk = std('#26282c', { roughness: 0.6 });
    for (const s of [-1, 1]) { const x = s * w / 2; cyl(0.022, 0.022, h + 0.55, st, x, (h + 0.55) / 2 + 0.08, 0, m, 12); box(0.05, 0.05, 0.62, st, x, 0.1, 0, m);
      for (const z of [-0.28, 0.28]) { cyl(0.004, 0.004, 0.05, st, x, 0.06, z, m, 6); const wh = cyl(0.035, 0.035, 0.03, blk, x, 0.035, z, m, 16); wh.rotation.z = Math.PI / 2; } }
    box(w, 0.03, 0.03, st, 0, 0.42, 0, m); });
}
// a school elevator in a wall (the wall plane at z=0, facing +z): the doors slid open onto a black shaft with a cable
export function elevator(w = 1.3, h = 2.2) {
  return wrap((m) => { const st = std('#bfc6cf', { metalness: 0.75, roughness: 0.28 }), dark = std('#050506', { roughness: 1 });
    box(0.16, h + 0.16, 0.08, st, -w / 2 - 0.08, (h + 0.16) / 2, 0.02, m); box(0.16, h + 0.16, 0.08, st, w / 2 + 0.08, (h + 0.16) / 2, 0.02, m); box(w + 0.32, 0.16, 0.08, st, 0, h + 0.08, 0.02, m);
    // the doors, slid aside into the wall's thickness (their edges show)
    for (const s of [-1, 1]) box(0.06, h, 0.04, std('#d4dae2', { metalness: 0.7, roughness: 0.25 }), s * (w / 2 - 0.03), h / 2, -0.02, m);
    box(w - 0.12, h, 0.02, dark, 0, h / 2, -0.4, m);   // the void
    box(w, 0.02, 0.6, dark, 0, -0.6, -0.3, m);
    cyl(0.012, 0.012, h, std('#40444a', { metalness: 0.8, roughness: 0.4 }), 0.25, h / 2, -0.3, m, 8);
    box(0.06, 0.04, 0.01, std('#e0242a', { roughness: 0.5 }), 0, h * 0.5, -0.25, m);
    const sign = canvasTex(512, 128, (c, W, H) => { c.fillStyle = '#1b1d22'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd34a'; c.font = FONT(900, 58); c.textAlign = 'center'; c.fillText('ELEVATOR', W / 2, 62); c.fillStyle = '#fff'; c.font = FONT(700, 30); c.fillText('STAFF ONLY • OUT OF ORDER', W / 2, 108); });
    mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 }), 0, h + 0.34, 0.07, m);
    const pan = box(0.12, 0.3, 0.03, st, w / 2 + 0.3, 1.1, 0.03, m); void pan;
    for (const y of [1.17, 1.05]) { const b = cyl(0.025, 0.025, 0.02, new THREE.MeshBasicMaterial({ color: '#ffb84a', toneMapped: false }), w / 2 + 0.3, y, 0.05, m, 12); b.rotation.x = Math.PI / 2; }
  });
}
// the shaft: 2 x 2 m inside, from y=0 up h metres; floor numbers going down (B1, B2 ... B99) every 3 m
export function shaftWalls(h = 60) {
  return wrap((m) => {
    const ct = canvasTex(256, 1024, (c, w, H) => { c.fillStyle = '#7a7670'; c.fillRect(0, 0, w, H); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.07)'; c.fillRect(hash(i) * w, hash(i + 3) * H, 3, 3); } c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < H; y += 256) c.fillRect(0, y, w, 6); });
    ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1, h / 6);
    const wall = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.95 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const p = mesh(new THREE.PlaneGeometry(2, h), wall, Math.sin(a) * 1, h / 2, Math.cos(a) * 1, m); p.rotation.y = a + Math.PI; p.castShadow = false; }
    for (let f = 0; f * 3 < h; f++) { const tx = canvasTex(256, 128, (c, W, H) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, W, H); c.fillStyle = '#ffd34a'; c.font = FONT(900, 96); c.textAlign = 'center'; c.fillText('B' + (Math.round(h / 3) - f), W / 2, 100); });
      for (const k of [0, 2]) { const a = k * Math.PI / 2; const p = mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.8 }), Math.sin(a) * 0.99, f * 3 + 1.5, Math.cos(a) * 0.99, m); p.rotation.y = a + Math.PI; p.castShadow = false; }
      box(2, 0.12, 0.08, std('#3a3a3a', { roughness: 0.8 }), 0, f * 3, -0.96, m); }
    for (const x of [-0.7, 0.7]) box(0.08, h, 0.08, std('#5a5e66', { metalness: 0.7, roughness: 0.4 }), x, h / 2, 0.94, m);
    cyl(0.015, 0.015, h, std('#30343a', { metalness: 0.8, roughness: 0.4 }), 0.3, h / 2, -0.3, m, 8);
  });
}
// the bullet train along +x (its nose at +x), the floor at y=0 (on the rails' tops)
export function bulletTrain(cars = 3) {
  const CAR = 20;
  const g = wrap((m) => {
    const white = std('#f4f5f7', { roughness: 0.25, metalness: 0.15 }), blue = std('#1f4fd8', { roughness: 0.3, metalness: 0.15 }), glass = std('#0e1622', { roughness: 0.08, metalness: 0.5 }), under = std('#3a3e44', { roughness: 0.6, metalness: 0.4 });
    for (let i = 0; i < cars; i++) { const x0 = -i * (CAR + 0.6);
      const len = i === 0 ? CAR - 7 : CAR; void x0;
      const bx = i === 0 ? -(CAR - 7) / 2 : -(CAR - 7) - 0.6 - (i - 1) * (CAR + 0.6) - CAR / 2;   // body centre
      rbox(len, 3.4, 3.3, 0.6, white, bx, 0.6 + 1.7, 0, m);
      box(len - 0.4, 0.35, 3.34, blue, bx, 1.35, 0, m);
      box(len - 1.4, 0.7, 3.34, glass, bx, 3.05, 0, m);
      box(len - 0.6, 0.6, 2.8, under, bx, 0.35, 0, m);
      for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 2; j++) { const wx = bx + k * (len / 2 - 2.2) + (j - 0.5) * 2.2; for (const z of [-1, 1]) { const wh = cyl(0.42, 0.42, 0.15, under, wx, 0.42, z * 0.75, m, 16); wh.rotation.x = Math.PI / 2; } }
    }
    // the nose: a long tapered capsule ahead of the first car
    const nose = mesh(new THREE.SphereGeometry(1, 32, 20), white, 0, 2.15, 0, m); nose.scale.set(7.2, 1.62, 1.64);
    nose.position.x = 0; // centred on the cab's front face
    const nb = mesh(new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), blue, 0, 1.6, 0, m); nb.scale.set(7.25, 0.7, 1.66);
    const wind = mesh(new THREE.SphereGeometry(1, 24, 12), glass, 2.4, 2.95, 0, m); wind.scale.set(3.6, 0.85, 1.25);
    for (const z of [-0.7, 0.7]) { const hl = mesh(new THREE.SphereGeometry(0.22, 16, 10), new THREE.MeshBasicMaterial({ color: '#fff6d8', toneMapped: false }), 6.05, 1.55, z, m); hl.scale.set(0.6, 1, 1.6); }
    const lab = canvasTex(512, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1f4fd8'; c.font = FONT(900, 70); c.fillText('CR400 EXPRESS', 10, 74); });
    for (const z of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(4.6, 0.86), new THREE.MeshStandardMaterial({ map: lab, transparent: true, roughness: 0.4 }), -8, 2.3, z * 1.66, m); p.rotation.y = z > 0 ? 0 : Math.PI; p.castShadow = false; }
  });
  g.userData.len = cars * (CAR + 0.6) + 7;
  return g;
}
export function lantern(col = '#e8242a') {
  return wrap((m) => { const glow = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6, roughness: 0.6 });
    const b = mesh(new THREE.SphereGeometry(0.32, 20, 14), glow, 0, 0, 0, m); b.scale.set(1, 0.85, 1); b.castShadow = false;
    const gold = std('#e0b040', { metalness: 0.8, roughness: 0.3 }); cyl(0.14, 0.16, 0.06, gold, 0, 0.28, 0, m, 16); cyl(0.16, 0.14, 0.06, gold, 0, -0.28, 0, m, 16);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const r = mesh(new THREE.TorusGeometry(0.32, 0.006, 6, 24, Math.PI), std('#8a1010'), 0, 0, 0, m); r.rotation.set(0, a, Math.PI / 2); r.scale.set(0.85, 1, 1); }
    cyl(0.01, 0.01, 0.3, std('#c81a1a'), 0, -0.46, 0, m, 6); cyl(0.004, 0.004, 0.6, std('#2a2a2a'), 0, 0.6, 0, m, 6);
  });
}
export function paifang() {
  return wrap((m) => { const red = std('#c81e1e', { roughness: 0.5 }), gold = std('#e0b040', { metalness: 0.7, roughness: 0.3 }), tile = std('#1e7a5a', { roughness: 0.5 });
    for (const x of [-3, -1.1, 1.1, 3]) { cyl(0.22, 0.24, 5.2, red, x, 2.6, 0, m, 16); cyl(0.36, 0.36, 0.3, std('#9a9a92', { roughness: 0.9 }), x, 0.15, 0, m, 16); }
    box(7.2, 0.5, 0.5, red, 0, 4.6, 0, m); box(7.8, 0.35, 0.6, red, 0, 5.4, 0, m); box(2.2, 0.9, 0.12, gold, 0, 4.9 + 0.1, 0.32, m);
    for (const [w, y] of [[8.6, 5.85], [3.4, 6.7]]) { const r = mesh(new THREE.CylinderGeometry(0.2, 1.1, w, 4, 1), tile, 0, y, 0, m); r.rotation.z = Math.PI / 2; r.rotation.x = Math.PI / 4; r.scale.set(1, 1, 0.7);
      for (const s of [-1, 1]) { const tip = mesh(new THREE.ConeGeometry(0.16, 0.7, 6), tile, s * w / 2, y + 0.25, 0, m); tip.rotation.z = -s * 0.9; } }
    const sg = canvasTex(512, 200, (c, W, H) => { c.fillStyle = '#1e1a10'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd34a'; c.textAlign = 'center'; c.font = FONT(900, 70); c.fillText('UNDERGROUND', W / 2, 90); c.font = FONT(900, 60); c.fillText('CHINA', W / 2, 170); });
    mesh(new THREE.PlaneGeometry(2.0, 0.78), new THREE.MeshStandardMaterial({ map: sg, roughness: 0.5 }), 0, 5.0, 0.39, m);
  });
}
export function track(len = 200) {
  return wrap((m) => { const rail = std('#b8bec6', { metalness: 0.9, roughness: 0.3 }), sl = std('#5a4632', { roughness: 0.9 }), bal = std('#6e6a64', { roughness: 1 });
    for (const z of [-0.72, 0.72]) box(len, 0.16, 0.08, rail, 0, 0.26, z, m);
    box(len, 0.16, 3.0, bal, 0, 0.06, 0, m);
    const n = Math.floor(len / 0.7); const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.12, 2.4), sl, n); const M4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { M4.makeTranslation(-len / 2 + i * 0.7, 0.16, 0); im.setMatrixAt(i, M4); } im.receiveShadow = true; m.add(im);
  });
}
// a snowy mountain: a cone displaced by noise; vertex colours: white snow, grey rock on the steep faces and low down
export function peak(r = 60, h = 70, seed = 1) {
  const geo = new THREE.ConeGeometry(r, h, 64, 24, true); const p = geo.attributes.position; const col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), u = (y + h / 2) / h;
    const n = Math.sin(a * 5 + seed) * 0.5 + Math.sin(a * 11 + seed * 3) * 0.3 + Math.sin(a * 23 + u * 9 + seed) * 0.2 + (hash(i % 977 + seed) - 0.5) * 0.25;
    const k = 1 + 0.16 * n * (1 - u * 0.4); p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y + n * h * 0.03 * (1 - u));
    const rock = (n > 0.35 && u > 0.25 && u < 0.85) || u < 0.05; const c = rock ? new THREE.Color('#6a6e78') : new THREE.Color('#f4f7fb'); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const g = wrap((m) => { const me = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true }), 0, h / 2, 0, m); me.castShadow = false; });
  return g;
}
export function prayerFlags(len = 8, n = 14) {
  const C = ['#2a5fd8', '#f4f4f4', '#d82a2a', '#2aa84a', '#f2c21c'];
  return wrap((m) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(v3(-len / 2 + u * len, -0.6 * 4 * u * (1 - u), 0)); }
    const cu = new THREE.CatmullRomCurve3(pts); const line = mesh(new THREE.TubeGeometry(cu, 40, 0.008, 4), std('#2a2a2a'), 0, 0, 0, m); line.castShadow = false;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, q = cu.getPoint(u); const f = mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ color: C[i % 5], roughness: 0.8, side: THREE.DoubleSide }), q.x, q.y - 0.21, q.z, m); f.rotation.y = 0.15 * Math.sin(i * 2.1); f.userData.flag = i; } });
}
// the tunnel portal: a rock cliff (x -20..0, facing +x) with the dark arch (w 5.2, h 6) at its foot, at the origin
export function portal() {
  return wrap((m) => { const rock = std('#6a6660', { roughness: 0.95, flatShading: true }), conc = std('#9a968e', { roughness: 0.9 });
    for (let i = 0; i < 14; i++) { const r = 4 + 5 * hash(i + 3); const d = mesh(new THREE.DodecahedronGeometry(r, 0), rock, -r - 1.5, r * 0.4 + 9 * hash(i + 1), (hash(i + 2) - 0.5) * 34, m); if (Math.abs(d.position.z) < r + 3.5) d.position.y = Math.max(d.position.y, 8.4 + r); d.rotation.set(hash(i) * 3, hash(i + 5) * 3, 0); }
    // the concrete arch: two walls and a vault, with a black void behind
    for (const s of [-1, 1]) box(1.2, 7.4, 1.0, conc, 0.3, 3.7, s * 3.2, m);
    box(1.2, 1.4, 7.6, conc, 0.3, 7.7, 0, m);
    const voidM = new THREE.MeshBasicMaterial({ color: '#030304' }); const vv = mesh(new THREE.PlaneGeometry(5.2, 7.2), voidM, -0.4, 3.6, 0, m); vv.rotation.y = Math.PI / 2; vv.castShadow = false;
  });
}
// the avalanche's billow: a lumpy half cylinder lying along z (width w), its front facing +x; scale.x stretches it back
export function snowWave(w = 40) {
  const geo = new THREE.CylinderGeometry(1, 1, w, 48, 16, false, -Math.PI / 2, Math.PI); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.18 * Math.sin(y * 0.9) * Math.sin(Math.atan2(z, x) * 6) + 0.12 * (hash(i % 613) - 0.5); p.setX(i, x * n); p.setZ(i, z * n); }
  geo.computeVertexNormals();
  return wrap((m) => { const me = mesh(geo, std('#f6f9fd', { roughness: 0.9, emissive: '#9ab0d0', emissiveIntensity: 0.08 }), 0, 0, 0, m); me.rotation.z = Math.PI / 2; });
}
export { hash };
