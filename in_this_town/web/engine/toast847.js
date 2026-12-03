// Episode 847 (INV-047 "How You Invented the Pop-Up Toaster", video-farm stories/oddtilt-originals/INV-047_popup_toaster.md):
// the props and effects, built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
// The buttered slice (toast 0..1), the toasting stick, a gas ring with its flame crown, the iron wire wound on a mica board
// (glow, snap), the nichrome rig (two slots, flat ribbons both sides), the cutaway chrome toaster (carriage, tension spring,
// bimetallic strip, latch), the hero toaster (a 1..10 dial, glowing slots), the freight-train spring, the arc welder with its
// cables, the twin railgun beams, the gold record plaque, a welding mask, a plate, a butter splat, plaster and splinter pieces.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, wrap, canvasTex, CHROME, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const glowCol = (k) => { // 0 cold steel .. 0.35 dull red .. 0.6 orange .. 0.85 yellow .. 1 white
  const c = new THREE.Color(); const stops = [[0, '#3a3a3e'], [0.3, '#7a1a08'], [0.55, '#ff4a10'], [0.78, '#ffb030'], [1, '#fff6e0']];
  for (let i = 0; i < stops.length - 1; i++) { const [a, ca] = stops[i], [b, cb] = stops[i + 1]; if (k <= b || i === stops.length - 2) { return c.set(ca).lerp(new THREE.Color(cb), clamp((k - a) / (b - a))); } }
  return c;
};
export { glowCol };

// ---------------------------------------------------------------- bread
// a sandwich slice standing upright (faces +-z), 0.11 wide, 0.13 tall, 0.014 thick; origin at the slice's centre.
// set(toast 0..1, burnt 0..1); butter on the +z face (a flat glossy yellow layer) when butter.
const _slShape = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.055, 0); sh.lineTo(0.055, 0); sh.lineTo(0.058, 0.085); sh.bezierCurveTo(0.075, 0.13, 0.02, 0.14, 0, 0.128); sh.bezierCurveTo(-0.02, 0.14, -0.075, 0.13, -0.058, 0.085); sh.lineTo(-0.055, 0); return sh; })();
export function slice({ butter = false, scale = 1 } = {}) {
  const crumb = std('#f1d9a6', { roughness: 0.95 }), crust = std('#b9772f', { roughness: 0.85 });
  const g = wrap((m) => {
    const geo = new THREE.ExtrudeGeometry(_slShape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }); geo.translate(0, -0.064, -0.007);
    const s = new THREE.Mesh(geo, [crumb, crust]); s.castShadow = true; m.add(s); m.scale.multiplyScalar(scale);
    if (butter) { const bg = new THREE.ShapeGeometry(_slShape, 6); bg.translate(0, -0.064, 0); const b = new THREE.Mesh(bg, std('#ffd84a', { roughness: 0.25, emissive: '#5a3a00', emissiveIntensity: 0.1 })); b.scale.set(0.82, 0.82, 1); b.position.set(0, -0.006, 0.0115); m.add(b); }
  });
  const c0 = new THREE.Color('#f1d9a6'), c1 = new THREE.Color('#d1903c'), c2 = new THREE.Color('#2a1a10'), k0 = new THREE.Color('#b9772f'), k1 = new THREE.Color('#7a4418');
  g.set = (toast = 0, burnt = 0) => { crumb.color.copy(c0).lerp(c1, clamp(toast)).lerp(c2, clamp(burnt)); crust.color.copy(k0).lerp(k1, clamp(toast)).lerp(c2, clamp(burnt) * 0.8); };
  return g;
}
// the toasting stick: a peeled branch along +x (the grip at x 0..0.18), the slice skewered upright near the tip (x ~0.62)
export function toastStick() {
  const g = wrap((m, G) => {
    const wood = std('#8a5a32', { roughness: 0.85 });
    const st = mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.75, 8), wood, 0.375, 0, 0, m); st.rotation.z = Math.PI / 2;
    for (const [x, a] of [[0.28, 0.6], [0.47, -0.8]]) { const tw = mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.05, 5), wood, x, 0.012, 0, m); tw.rotation.z = a; }
    const sl = slice({ butter: true }); sl.position.set(0.64 * S, 0.035 * S, 0); sl.rotation.y = Math.PI / 2; G.userData.slice = sl; G.add(sl);
  });
  g.tip = () => { g.updateMatrixWorld(true); return g.localToWorld(v3(0.64 * S, 0, 0)); };
  return g;
}
// a butter splat on the floor (a flat irregular blob) and the slice face-down on it
export function splat() {
  return wrap((m) => {
    const sh = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 0.07 + 0.025 * Math.sin(a * 5 + 1) + 0.012 * Math.sin(a * 11); const x = Math.cos(a) * r * 1.3, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    const s = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), std('#ffd84a', { roughness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 })); s.rotation.x = -Math.PI / 2; s.position.y = 0.0015; s.receiveShadow = true; m.add(s);
  });
}

// ---------------------------------------------------------------- the gas ring (sits on the hob; origin at its base)
// flames(k, t): k 0 off, 1 normal crown, 2+ the flare (taller, wider, more orange)
export function gasRing(r = 0.06) {
  const coreM = new THREE.MeshBasicMaterial({ color: '#4a8dff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const tipM = new THREE.MeshBasicMaterial({ color: '#ff9a2a', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const N = 18; const cores = [], tips = [];
  const g = wrap((m) => {
    mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.35, 0.014, 24), std('#1d1d20', { roughness: 0.5, metalness: 0.4 }), 0, 0.007, 0, m);
    mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.8, 0.012, 24), std('#2b2b2e', { roughness: 0.4, metalness: 0.6 }), 0, 0.02, 0, m);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const b = box(0.012, 0.012, r * 1.5, std('#151517', { roughness: 0.6 }), Math.cos(a) * r * 1.4, 0.03, Math.sin(a) * r * 1.4, m); b.rotation.y = -a; }
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.03, 6, 1, true), coreM); c.position.set(Math.cos(a) * r * 0.82, 0.04, Math.sin(a) * r * 0.82); c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); m.add(c); cores.push(c);
      const tp = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.05, 6, 1, true), tipM); tp.position.copy(c.position); tp.rotation.copy(c.rotation); m.add(tp); tips.push(tp);
    }
  });
  g.flames = (k, t) => {
    cores.forEach((c, i) => { const f = 0.85 + 0.25 * Math.sin(t * 31 + i * 2.1); c.visible = k > 0.01; c.scale.set(1, Math.max(0.01, Math.min(k, 1.3)) * f, 1); c.position.y = 0.04 + 0.012 * (c.scale.y - 1); });
    tips.forEach((c, i) => { const f = 0.8 + 0.35 * Math.sin(t * 23 + i * 1.3); c.visible = k > 0.01; const s = k > 1 ? 1 + (k - 1) * 3.5 : k; c.scale.set(1 + Math.max(0, k - 1) * 1.6, Math.max(0.01, s) * f, 1 + Math.max(0, k - 1) * 1.6); c.position.y = 0.045 + 0.025 * (c.scale.y - 1); });
    tipM.color.set(k > 1.2 ? '#ffb24a' : '#ff8a2a');
  };
  g.flames(1, 0);
  return g;
}

// ---------------------------------------------------------------- the iron wire on a mica board (the naive fix)
// a board 0.2 wide x 0.13 tall, standing on its long edge in a little wooden stand (origin at the stand's base);
// the wire wound round it in 12 turns, split in two halves at the middle (`snap` hides the gap and throws the halves apart).
// glow(k 0..1), snap(k 0..1)
export function micaCoil() {
  const micaM = new THREE.MeshStandardMaterial({ color: '#e0b878', roughness: 0.35, transparent: true, opacity: 0.72, emissive: '#3a2000', emissiveIntensity: 0.2 });
  const wireM = new THREE.MeshStandardMaterial({ color: '#56565c', metalness: 0.8, roughness: 0.35, emissive: '#000000' });
  const halves = [];
  const g = wrap((m) => {
    const wood = std('#a8784a', { roughness: 0.8 });
    box(0.28, 0.02, 0.09, wood, 0, 0.01, 0, m);
    for (const x of [-0.12, 0.12]) box(0.02, 0.05, 0.05, wood, x, 0.045, 0, m);
    box(0.24, 0.13, 0.004, micaM, 0, 0.13, 0, m);
    // the wire: two helices round the board (x from -0.1 to 0 and from 0 to 0.1)
    for (const [x0, x1] of [[-0.105, -0.005], [0.005, 0.105]]) {
      const pts = []; const turns = 6, n = turns * 16;
      for (let i = 0; i <= n; i++) { const u = i / n, a = u * turns * Math.PI * 2; pts.push(v3(lerp(x0, x1, u), 0.13 + Math.sin(a) * 0.072, Math.cos(a) * 0.009)); }
      const h = new THREE.Group(); m.add(h); const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.0022, 6, false);
      mesh(tg, wireM, 0, 0, 0, h); halves.push(h);
    }
  });
  const c = new THREE.Color();
  g.glow = (k) => { wireM.emissive.copy(glowCol(k)); wireM.emissiveIntensity = k < 0.05 ? 0 : 1.2 + 2.5 * k; micaM.emissiveIntensity = 0.2 + 0.6 * k; c.copy(glowCol(k)); wireM.color.copy(k > 0.3 ? c : new THREE.Color('#56565c')); };
  g.snap = (k) => { halves[0].position.set(-0.012 * k, 0.01 * k, 0.004 * k); halves[0].rotation.z = 0.12 * k; halves[1].position.set(0.012 * k, -0.006 * k, -0.004 * k); halves[1].rotation.z = -0.1 * k; };
  g.mid = () => { g.updateMatrixWorld(true); return g.localToWorld(v3(0, 0.13 * S, 0.012 * S)); };
  g.glow(0); g.snap(0);
  return g;
}
// a mains plug on a lead (the plug at the end of a cord drawn from a to b)
export function cord(a, b, sag = 0.25, colour = '#e8e4dc') {
  const mid = a.clone().lerp(b, 0.5).add(v3(0, -sag * S, 0));
  const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 30, 0.005 * S, 6, false), std(colour, { roughness: 0.6 }));
  c.castShadow = true; return c;
}
export function plug() { return wrap((m) => { rbox(0.045, 0.03, 0.04, 0.006, std('#f4f2ee', { roughness: 0.5 }), 0, 0, 0, m); for (const x of [-0.01, 0.01]) box(0.004, 0.018, 0.002, std('#c9b26a', { metalness: 0.9, roughness: 0.3 }), x, 0, -0.028, m); }); }
export function socket() { return wrap((m) => { rbox(0.085, 0.085, 0.012, 0.006, std('#f6f4ef', { roughness: 0.5 }), 0, 0, 0, m); for (const x of [-0.012, 0.012]) box(0.005, 0.012, 0.004, std('#2a2a2a'), x, 0.006, 0.006, m); box(0.004, 0.009, 0.004, std('#2a2a2a'), 0, -0.014, 0.006, m); }); }

// ---------------------------------------------------------------- the nichrome rig (the real fix): two slots, ribbons both sides
// origin at the base's centre; slots along x, at z = +-0.05; each slot has a mica wall each side with a zigzag ribbon facing in.
// set(glow 0..1); slices in the slots are the episode's (slotAt(i) gives a slot's centre in world space)
export function nichromeRig() {
  const ribM = new THREE.MeshStandardMaterial({ color: '#8a8a90', metalness: 0.7, roughness: 0.35, emissive: '#000000', side: THREE.DoubleSide });
  const g = wrap((m) => {
    const base = std('#3a3a40', { roughness: 0.5, metalness: 0.3 });
    rbox(0.3, 0.03, 0.2, 0.01, base, 0, 0.015, 0, m);
    const mica = new THREE.MeshStandardMaterial({ color: '#d8b072', roughness: 0.35, transparent: true, opacity: 0.55, emissive: '#2a1500', emissiveIntensity: 0.3 });
    for (const z of [-0.05, 0.05]) for (const s of [-1, 1]) {
      const wz = z + s * 0.035; box(0.22, 0.15, 0.003, mica, 0, 0.105, wz, m);
      // a flat ribbon zigzag on the wall's inner face (11 vertical runs joined top and bottom)
      const pts = []; for (let i = 0; i <= 11; i++) { const x = -0.095 + i * 0.019; const up = i % 2 === 0; pts.push(v3(x, up ? 0.045 : 0.165, 0), v3(x, up ? 0.165 : 0.045, 0)); }
      const shp = new THREE.Shape(); shp.moveTo(-0.0035, -0.0007); shp.lineTo(0.0035, -0.0007); shp.lineTo(0.0035, 0.0007); shp.lineTo(-0.0035, 0.0007);
      const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
      const r = mesh(new THREE.TubeGeometry(path, 220, 0.0024, 4, false), ribM, 0, 0, wz - s * 0.004, m); r.scale.z = 0.4; r.castShadow = false;
    }
    // end posts, terminals
    for (const x of [-0.13, 0.13]) box(0.015, 0.17, 0.17, std('#c9c9cf', { metalness: 0.8, roughness: 0.3 }), x, 0.115, 0, m);
  });
  g.set = (k) => { ribM.emissive.copy(glowCol(0.25 + 0.35 * k)); ribM.emissiveIntensity = k < 0.02 ? 0 : 1.5 + 2.2 * k; ribM.color.copy(k > 0.1 ? glowCol(0.25 + 0.35 * k) : new THREE.Color('#8a8a90')); };
  g.slotAt = (i, y = 0.105) => { g.updateMatrixWorld(true); return g.localToWorld(v3(0, y * S, (i ? 0.05 : -0.05) * S)); };
  g.set(0);
  return g;
}

// ---------------------------------------------------------------- the cutaway toaster (the pop-up: carriage, spring, strip, latch)
// 0.36 long (x) x 0.22 deep x 0.24 tall chrome housing with its front (+z) half cut away; inside: the bread carriage on a rod
// at the right end, a tension spring pulling it up, a bimetallic strip (brass over steel) beside the slots that bends with heat
// and pushes the latch hook off the carriage's catch. set({ carriage 0 down..1 up, bend 0..1, latch 0..1, glow 0..1, toast })
export function cutawayToaster() {
  const ribM = new THREE.MeshStandardMaterial({ color: '#8a8a90', metalness: 0.7, roughness: 0.35, emissive: '#000000' });
  const P = {};
  const g = wrap((m, G) => {
    const L = 0.36, D = 0.22, H = 0.24;
    // the back half of the shell (back wall, ends, base, the top plate's back half) and the cut faces in red (a cutaway drawing)
    box(L, H, 0.006, CHROME, 0, H / 2, -D / 2 + 0.003, m);
    for (const x of [-L / 2, L / 2]) { box(0.006, H, D, CHROME, x, H / 2, 0, m); }
    box(L, 0.012, D, std('#2a2a2e', { roughness: 0.6 }), 0, 0.006, 0, m);
    box(L, 0.01, D / 2, CHROME, 0, H - 0.005, -D / 4, m);
    const cutM = std('#e0302a', { roughness: 0.5 });
    box(L, 0.006, 0.004, cutM, 0, H - 0.004, 0.002, m); box(0.004, H, 0.006, cutM, -L / 2, H / 2, D / 2, m); box(0.004, H, 0.006, cutM, L / 2, H / 2, D / 2, m);
    // the element walls (mica + ribbon) either side of the slot (one slot shown in the cut)
    const mica = new THREE.MeshStandardMaterial({ color: '#d8b072', roughness: 0.35, transparent: true, opacity: 0.5 });
    for (const z of [-0.07, 0.01]) { box(0.26, 0.17, 0.003, mica, -0.02, 0.11, z, m);
      for (let i = 0; i < 10; i++) { const b = box(0.004, 0.15, 0.002, ribM, -0.13 + i * 0.024, 0.11, z + 0.004, m); b.castShadow = false; } }
    // the carriage: a rack under the slot + the lever sliding on a rod at the right end
    const car = new THREE.Group(); m.add(car); P.car = car;
    box(0.24, 0.006, 0.05, std('#a7a9ae', { metalness: 0.8, roughness: 0.3 }), -0.02, 0, -0.03, car);
    box(0.03, 0.012, 0.06, std('#a7a9ae', { metalness: 0.8, roughness: 0.3 }), 0.125, 0, -0.03, car);
    const lev = rbox(0.06, 0.025, 0.03, 0.008, std('#1c1c1f', { roughness: 0.5 }), L / 2 + 0.03, 0, -0.03, car); void lev;
    box(0.03, 0.006, 0.006, std('#ffc63a', { metalness: 0.8, roughness: 0.3 }), 0.125, -0.012, 0.0, car); P.catchY = -0.012;   // the catch (brass)
    mesh(new THREE.CylinderGeometry(0.004, 0.004, H - 0.02, 8), std('#c9c9cf', { metalness: 0.9, roughness: 0.2 }), 0.15, H / 2, -0.03, m);   // the rod
    // the spring: a helix from the carriage's end down to the base, rebuilt as its length changes (`spring(top)`)
    P.springM = std('#d8dde3', { metalness: 0.9, roughness: 0.25 });
    P.spring = mesh(new THREE.BufferGeometry(), P.springM, 0.15, 0, -0.03, m);
    // the latch hook: a hinged bar under the carriage's catch (pivot at its foot)
    const lat = new THREE.Group(); lat.position.set(0.125, 0.04, 0.0); m.add(lat); P.latch = lat;
    box(0.008, 0.035, 0.008, std('#3a3d44', { metalness: 0.6, roughness: 0.4 }), 0, 0.0175, 0, lat);
    box(0.018, 0.006, 0.008, std('#3a3d44', { metalness: 0.6, roughness: 0.4 }), -0.006, 0.035, 0, lat);
    // the bimetallic strip: 8 hinged segments (brass on top of steel), anchored at x = 0.02, reaching toward the latch
    const strip = new THREE.Group(); strip.position.set(0.02, 0.055, 0.0); m.add(strip); P.seg = [];
    let par = strip; const brass = std('#e0a83a', { metalness: 0.8, roughness: 0.3 }), steel = std('#9aa0a8', { metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 8; i++) { const s = new THREE.Group(); s.position.x = i ? 0.0115 : 0; par.add(s); box(0.0115, 0.0025, 0.012, brass, 0.0057, 0.0012, 0, s); box(0.0115, 0.0025, 0.012, steel, 0.0057, -0.0012, 0, s); P.seg.push(s); par = s; }
    box(0.012, 0.03, 0.016, std('#3a3d44'), 0.01, 0.045, 0, m);
    // the dial (the timer knob) on the right end and a little 'tick' pointer
    const kn = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 20), std('#1c1c1f', { roughness: 0.4 }), L / 2 + 0.008, 0.07, 0.04, m); kn.rotation.z = Math.PI / 2; P.knob = kn;
  });
  G_slices(g, P);
  g.userData.P = P;
  g.set = ({ carriage = 0, bend = 0, latch = 0, glow = 0 } = {}) => {
    const y = lerp(0.03, 0.115, carriage); P.car.position.y = y;
    const top = y + P.catchY, bot = 0.012, len = Math.max(0.01, top - bot);
    // a helix 0.012 radius, 14 turns, rebuilt each call (cheap)
    const pts = [], n = 14 * 10; for (let i = 0; i <= n; i++) { const u = i / n, a = u * 14 * Math.PI * 2; pts.push(v3(Math.cos(a) * 0.012, bot + u * len, Math.sin(a) * 0.012)); }
    P.spring.geometry.dispose(); P.spring.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.0016, 5, false);
    P.seg.forEach((s, i) => { s.rotation.z = i ? 0.09 * bend : 0.02 * bend; });
    P.latch.rotation.z = -0.55 * latch;
    ribM.emissive.copy(glowCol(0.25 + 0.35 * glow)); ribM.emissiveIntensity = glow < 0.02 ? 0 : 1.4 + 2 * glow;
  };
  g.set({});
  return g;
}
function G_slices(g, P) { // two slices on the carriage (in the slot: one in the cut, one behind)
  P.slices = [slice(), slice()];
  // the slice stands on the carriage rack in the slot (between the element walls at z -0.07 .. 0.01), in the inner group's metres
  P.slices.forEach((s, i) => { s.scale.setScalar(1.35 / S); s.position.set(-0.02, 0.003 + 0.064 * 1.35, -0.03); s.visible = i === 0; P.car.add(s); });
}

// ---------------------------------------------------------------- the hero toaster: toaster769's chrome body + a big 1..10 dial
// on the front (+z), a pointer that turns (dial(level 1..11+)), slot glow (glow(k)), the lever; slices are the episode's.
function dialTex() {
  return canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#f4efe4'; c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill(); c.lineWidth = 6; c.strokeStyle = '#2a2a2e'; c.stroke();
    c.fillStyle = '#1c1c1f'; c.font = FONT(900, 30); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 10; i++) { const a = dialAngle(i) - Math.PI / 2; c.fillStyle = i >= 9 ? '#e0242f' : '#1c1c1f'; c.fillText(String(i), 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); }
    c.fillStyle = '#e0242f'; c.font = FONT(900, 22); c.fillText('MAX', 128, 196);
  });
}
const dialAngle = (lv) => -2.4 + (lv - 1) * (4.8 / 9);   // level 1 at -2.4 rad .. 10 at +2.4 (clockwise on the face)
export function heroToaster() {
  const glowM = new THREE.MeshBasicMaterial({ color: '#ff6a2a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const g = wrap((m, G) => {
    const L = 0.34, D = 0.22, H = 0.21;
    rbox(L, H - 0.012, D, 0.035, CHROME, 0, (H - 0.012) / 2, 0, m);
    const sh = new THREE.Shape(), w = L / 2 - 0.004, d = D / 2 - 0.004, r = 0.03;
    sh.moveTo(-w + r, -d); sh.lineTo(w - r, -d); sh.quadraticCurveTo(w, -d, w, -d + r); sh.lineTo(w, d - r); sh.quadraticCurveTo(w, d, w - r, d); sh.lineTo(-w + r, d); sh.quadraticCurveTo(-w, d, -w, d - r); sh.lineTo(-w, -d + r); sh.quadraticCurveTo(-w, -d, -w + r, -d);
    for (const z of [-0.05, 0.05]) { const h = new THREE.Path(); h.moveTo(-0.08, z - 0.0425); h.lineTo(-0.08, z + 0.0425); h.lineTo(0.08, z + 0.0425); h.lineTo(0.08, z - 0.0425); h.lineTo(-0.08, z - 0.0425); sh.holes.push(h); }
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), CHROME); top.rotation.x = Math.PI / 2; top.position.y = H; m.add(top);
    const dark = std('#140f0c', { roughness: 0.9 });
    for (const z of [-0.05, 0.05]) { box(0.156, 0.08, 0.081, dark, 0, H - 0.035, z, m); const gl = box(0.15, 0.004, 0.075, new THREE.MeshBasicMaterial({ color: '#ff6a2a' }), 0, H - 0.072, z, m); gl.castShadow = false;
      // a glowing slab filling the slot (leaks light out of the top at full power)
      const gs = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.07), glowM); gs.position.set(0, H - 0.03, z); m.add(gs); }
    const lev = rbox(0.05, 0.025, 0.03, 0.008, std('#1c1c1f', { roughness: 0.5 }), L / 2 + 0.018, H * 0.72, 0, m); G.userData.lever = lev;
    box(L - 0.04, 0.012, D - 0.04, std('#2a2a2e', { roughness: 0.6 }), 0, 0.006, 0, m);
    // the dial on the front face
    const face = mesh(new THREE.CircleGeometry(0.045, 48), new THREE.MeshStandardMaterial({ map: dialTex(), roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }), 0.07, H * 0.46, D / 2 + 0.002, m); face.castShadow = false;
    const knob = new THREE.Group(); knob.position.set(0.07, H * 0.46, D / 2 + 0.004); m.add(knob); G.userData.knob = knob;
    mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.018, 24), std('#1c1c1f', { roughness: 0.35 }), 0, 0, 0.009, knob).rotation.x = Math.PI / 2;
    box(0.006, 0.03, 0.006, std('#e0242f', { roughness: 0.4 }), 0, 0.012, 0.02, knob);   // the pointer ridge
    // a brand plate
    const bp = mesh(new THREE.PlaneGeometry(0.11, 0.022), new THREE.MeshStandardMaterial({ map: canvasTex(256, 52, (c, w, h) => { c.fillStyle = '#1c1c1f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2d27a'; c.font = FONT(900, 34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POP-O-MATIC', w / 2, h / 2 + 2); }), roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }), -0.07, H * 0.46, D / 2 + 0.002, m); bp.castShadow = false;
  });
  g.dial = (lv) => { g.userData.knob.rotation.z = -dialAngle(lv); };
  g.glow = (k) => { glowM.opacity = clamp(k); };
  g.slotTop = (i) => { g.updateMatrixWorld(true); return g.localToWorld(v3(0, 0.222 * S, (i ? 0.05 : -0.05) * S)); };
  g.knobAt = () => { g.updateMatrixWorld(true); return g.userData.knob.localToWorld(v3(0, 0, 0.02 * 1)); };
  g.dial(3); g.glow(0);
  return g;
}

// ---------------------------------------------------------------- the freight-train spring and the arc welder
export function freightSpring(r = 0.13, h = 0.42, turns = 6, wire = 0.028) {
  return wrap((m) => {
    const pts = [], n = turns * 24; for (let i = 0; i <= n; i++) { const u = i / n, a = u * turns * Math.PI * 2; pts.push(v3(Math.cos(a) * r, wire + u * (h - 2 * wire), Math.sin(a) * r)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, wire, 10, false), std('#c4542a', { metalness: 0.55, roughness: 0.45 }), 0, 0, 0, m);
    for (const y of [wire * 0.5, h - wire * 0.5]) mesh(new THREE.CylinderGeometry(r + wire, r + wire, 0.012, 28), std('#3a3d44', { metalness: 0.7, roughness: 0.4 }), 0, y, 0, m);
    // stencil: a yellow tag
    const tag = mesh(new THREE.PlaneGeometry(0.1, 0.05), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: canvasTex(200, 100, (c, w, h2) => { c.fillStyle = '#ffd21a'; c.fillRect(0, 0, w, h2); c.fillStyle = '#1c1c1f'; c.font = FONT(900, 30); c.textAlign = 'center'; c.fillText('RAIL', w / 2, 42); c.font = FONT(800, 22); c.fillText('40 TON', w / 2, 76); }), roughness: 0.6 }), r + wire + 0.01, h * 0.5, 0, m);
    tag.rotation.y = Math.PI / 2;
  });
}
// the welder: a 0.5 x 0.42 x 0.34 cabinet on wheels (origin at the floor), its front +z; cables(toA, toB) lay two cables to clamps
export function arcWelder() {
  const cables = new THREE.Group();
  const g = wrap((m, G) => {
    rbox(0.5, 0.42, 0.34, 0.02, std('#e8632a', { roughness: 0.5, metalness: 0.2 }), 0, 0.26, 0, m);
    box(0.44, 0.2, 0.005, std('#2a2a2e', { roughness: 0.5 }), 0, 0.29, 0.172, m);
    for (const [x, c] of [[-0.12, '#f2f2f2'], [0.12, '#f2f2f2']]) { const k = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 20), std('#1c1c1f', { roughness: 0.4 }), x, 0.32, 0.19, m); k.rotation.x = Math.PI / 2; box(0.006, 0.03, 0.006, std(c), x, 0.335, 0.206, m); }
    const meter = mesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshStandardMaterial({ map: canvasTex(160, 96, (c, w, h) => { c.fillStyle = '#f4f0e2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c1c1f'; c.lineWidth = 3; c.beginPath(); c.arc(80, 90, 70, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.fillStyle = '#e0242f'; c.fillRect(118, 20, 30, 10); c.fillStyle = '#1c1c1f'; c.font = FONT(900, 18); c.fillText('AMPS', 56, 80); }), emissive: '#ffffff', emissiveIntensity: 0.15, roughness: 0.5 }), 0, 0.24, 0.176, m);
    G.userData.meter = meter;
    const needle = new THREE.Group(); needle.position.set(0, 0.208, 0.178); m.add(needle); box(0.003, 0.055, 0.002, std('#e0242f'), 0, 0.027, 0, needle); G.userData.needle = needle;
    for (const x of [-0.08, 0.08]) { const s = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), std(x < 0 ? '#c02020' : '#1c1c1f'), x, 0.12, 0.18, m); s.rotation.x = Math.PI / 2; }
    const bar = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 10), std('#2a2a2e', { metalness: 0.6 }), 0, 0.5, 0, m); bar.rotation.z = Math.PI / 2;
    for (const x of [-0.17, 0.17]) for (const z of [-0.12, 0.12]) { const w = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 16), std('#141416', { roughness: 0.8 }), x, 0.035, z, m); w.rotation.z = Math.PI / 2; }
    const stamp = mesh(new THREE.PlaneGeometry(0.3, 0.06), new THREE.MeshStandardMaterial({ map: canvasTex(300, 60, (c, w, h) => { c.fillStyle = '#e8632a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1c1f'; c.font = FONT(900, 40); c.textAlign = 'center'; c.fillText('ARC 9000', w / 2, 44); }), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.44, 0.171, m); stamp.castShadow = false;
  });
  g.add(cables);
  g.cables = (toA, toB) => {
    while (cables.children.length) { const c = cables.children.pop(); c.geometry.dispose(); }
    g.updateMatrixWorld(true);
    [[toA, -0.08, '#c02020'], [toB, 0.08, '#1c1c1f']].forEach(([to, x, col]) => { if (!to) return;
      const a = g.localToWorld(v3(x * S, 0.12 * S, 0.2 * S)), b = to.clone(), loc = (p) => g.worldToLocal(p.clone());
      const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y) - 0.15 * S;
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([loc(a), loc(a.clone().add(v3(0, -0.05 * S, 0.1 * S))), loc(mid), loc(b)]), 40, 0.009 * S, 6, false), std(col, { roughness: 0.6 }));
      t.castShadow = true; cables.add(t);
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.03 * S, 0.02 * S, 0.05 * S), std('#c8ccd2', { metalness: 0.9, roughness: 0.3 })); cl.position.copy(loc(b)); cables.add(cl); });
  };
  return g;
}

// ---------------------------------------------------------------- the twin railgun beams (additive: a white core, a coloured sheath)
export function beam(colour = '#ff3399', len = 6, r = 0.05) {
  const g = new THREE.Group();
  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.4 * S, r * 2.4 * S, len * S, 18, 1, true), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8 * S, r * 0.8 * S, len * S, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  for (const m of [sheath, core]) { m.position.y = len * S / 2; m.frustumCulled = false; g.add(m); }
  g.set = (k, t = 0) => { g.visible = k > 0.01; sheath.material.opacity = 0.55 * k; core.material.opacity = 0.95 * k; const w = 0.6 + 0.4 * k + 0.08 * Math.sin(t * 90); sheath.scale.set(w, 1, w); core.scale.set(0.7 + 0.3 * k, 1, 0.7 + 0.3 * k); };
  return g;
}

// ---------------------------------------------------------------- the gold record plaque, the welding mask, a plate, a mug
export function plaque() {
  return wrap((m) => {
    box(0.42, 0.52, 0.03, std('#1c1c1f', { roughness: 0.5 }), 0, 0, 0, m);
    box(0.38, 0.48, 0.004, std('#2a2a30', { roughness: 0.9 }), 0, 0, 0.016, m);
    const rec = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.004, 48), std('#f2c34a', { metalness: 1, roughness: 0.18 }), 0, 0.06, 0.02, m); rec.rotation.x = Math.PI / 2;
    const lab = mesh(new THREE.CircleGeometry(0.045, 32), std('#e0242f', { roughness: 0.5 }), 0, 0.06, 0.0225, m); lab.castShadow = false;
    const pl = mesh(new THREE.PlaneGeometry(0.3, 0.09), new THREE.MeshStandardMaterial({ map: canvasTex(400, 120, (c, w, h) => { c.fillStyle = '#d9b24a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1e08'; c.textAlign = 'center'; c.font = FONT(900, 46); c.fillText('TOY FAN TV', w / 2, 52); c.font = FONT(800, 28); c.fillText('MORNING LO-FI', w / 2, 96); }), metalness: 0.6, roughness: 0.35 }), 0, -0.165, 0.02, m); pl.castShadow = false;
  });
}
export function weldMask() {
  return wrap((m) => {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), std('#2f5a3a', { roughness: 0.45 }));
    shell.scale.set(1, 1.15, 0.7); shell.rotation.x = Math.PI / 2; m.add(shell);
    const vis = box(0.11, 0.045, 0.01, std('#0c0f10', { roughness: 0.1, metalness: 0.4 }), 0, 0.0, 0.118, m); vis.castShadow = false;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 30, Math.PI), std('#1c1c1f')); band.rotation.set(0, 0, 0); band.position.set(0, 0, -0.02); m.add(band);
  });
}
export function plate(r = 0.12) {
  return wrap((m) => { const pts = [v3(0, 0, 0), v3(r * 0.62, 0, 0), v3(r * 0.7, 0.006, 0), v3(r * 0.95, 0.016, 0), v3(r, 0.02, 0), v3(r * 0.98, 0.022, 0), v3(r * 0.66, 0.009, 0), v3(0, 0.009, 0)].map((p) => new THREE.Vector2(p.x, p.y));
    mesh(new THREE.LatheGeometry(pts, 48), std('#fbf8f2', { roughness: 0.25 }), 0, 0, 0, m); });
}
export function mug(col = '#e0242f') {
  return wrap((m) => { mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.095, 24), std(col, { roughness: 0.35 }), 0, 0.0475, 0, m); mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.002, 24), std('#3a2414', { roughness: 0.2 }), 0, 0.088, 0, m);
    const h = mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI), std(col, { roughness: 0.35 }), 0.04, 0.05, 0, m); h.rotation.z = -Math.PI / 2; });
}
export function coffeePot() {
  return wrap((m) => { mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.13, 24), new THREE.MeshPhysicalMaterial({ color: '#2a160a', roughness: 0.1, transparent: true, opacity: 0.85, clearcoat: 1 }), 0, 0.065, 0, m);
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.04, 20), std('#1c1c1f', { roughness: 0.4 }), 0, 0.15, 0, m); const hd = box(0.02, 0.1, 0.03, std('#1c1c1f'), 0.085, 0.09, 0, m); void hd;
    const sp = mesh(new THREE.ConeGeometry(0.014, 0.04, 8), std('#1c1c1f'), -0.07, 0.15, 0, m); sp.rotation.z = Math.PI / 2 + 0.4; });
}
// a stream of coffee from a to b (a thin tube with a wobble); set(t) animates the wobble
export function pourStream() {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: '#3a1e0c', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.9 }));
  m.setAB = (a, b, t) => { const mid = a.clone().lerp(b, 0.4).add(v3(Math.sin(t * 17) * 0.004 * S, 0, 0)); m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 16, 0.004 * S, 6, false); };
  return m;
}

// ---------------------------------------------------------------- pieces for the ceiling burst: splinters and plaster chunks (instanced)
// set(t, list): list of { t0, pos, vel, dur, size, color, g, spin, floor } ballistic in world units; colours are per instance
export function debris(scene, n = 400, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), n); im.castShadow = true; im.frustumCulled = false; scene.add(im);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = v3(), Sc = v3(), C = new THREE.Color();
  im.count = 0;
  im.set = (t, list) => { let k = 0;
    for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
      const g = d.g ?? 9.8 * S; P.copy(d.pos).addScaledVector(d.vel, a); P.y -= 0.5 * g * a * a; if (d.floor != null && P.y < d.floor) P.y = d.floor;
      E.set(a * (d.spin ?? 6) + k, a * (d.spin ?? 6) * 0.7, k * 0.3); Q.setFromEuler(E); const s = d.size; Sc.set(s * (d.sx ?? 1), s * (d.sy ?? 1), s * (d.sz ?? 1));
      M4.compose(P, Q, Sc); im.setMatrixAt(k, M4); im.setColorAt(k, C.set(d.color || '#d8c8a8')); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  return im;
}
// soft dust sprites (plaster dust raining, a puff): set(t, list) of { t0, pos, vel, dur, size, grow, alpha, color, fall }
export function dustSprites(scene, n = 200) {
  const tex = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const sp = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); s.visible = false; scene.add(s); sp.push(s); }
  return { set(t, list) { let k = 0; for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue; const s = sp[k++], u = a / d.dur;
      s.visible = true; s.position.copy(d.pos).addScaledVector(d.vel, a); s.position.y -= (d.fall ?? 0) * a * a; s.scale.setScalar(d.size * (1 + (d.grow ?? 1) * u)); s.material.color.set(d.color || '#f0ebe2'); s.material.opacity = (d.alpha ?? 0.6) * Math.sin(Math.PI * Math.min(1, u * 1.4 + 0.05)) ; }
    for (; k < n; k++) sp[k].visible = false; } };
}
// sparks: additive streaks (an instanced stretched box) from a point list
export function sparks(scene, n = 300) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n);
  im.frustumCulled = false; scene.add(im); im.count = 0;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = v3(), V = v3(), Sc = v3(), C = new THREE.Color(), up = v3(0, 1, 0);
  im.set = (t, list) => { let k = 0;
    for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue; const g = d.g ?? 9.8 * S;
      V.copy(d.vel); V.y -= g * a; P.copy(d.pos).addScaledVector(d.vel, a); P.y -= 0.5 * g * a * a;
      const sp = V.length(); Q.setFromUnitVectors(up, V.clone().normalize()); const L = Math.max(d.size, sp * (d.streak ?? 0.012)); Sc.set(d.size, L, d.size);
      M4.compose(P, Q, Sc); im.setMatrixAt(k, M4); im.setColorAt(k, C.set(d.color || '#ffd27a').multiplyScalar(1 - 0.6 * a / d.dur)); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  return im;
}
export { hash };
