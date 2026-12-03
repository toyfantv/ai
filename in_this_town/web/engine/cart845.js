// ep845 (INV-045 "How You Invented the Shopping Cart"): the props and sets built in code. Units are studs (3.4 a metre, a
// person ~5.6). The telescoping wire cart (a tapered basket that really nests: every cross-section of a cart shifted back by
// NEST lies inside the one in front, with wire clearance, and the rear gate swings up over the next cart's rim), its swivel
// casters (pivot + wheel), the hinged gate with the red kid seat, the quarter lock, twin NOS bottles; Goldman's 1937 folding
// chair on casters with two wire baskets; the red plastic hand basket whose handle snaps; milk jugs and cereal boxes; the
// supermarket (gloss floor, gondola shelves of instanced products, fluorescent strips, aisle signs, the entrance, the
// self-checkout with the TOY FAN TV banner); the parking lot (lines, speed bump) and the cart corral with its ad panel.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, v3 } from './core.js';

export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
export const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const Y = v3(0, 1, 0);

// a cylinder from a to b (geometry, for merging)
function segGeo(a, b, r, seg = 6) {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, v3(1, 1, 1)));
  return g;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------------------------------------------------------------- the telescoping cart
// u: 0 at the rear wall .. L at the front; the basket tapers in width, its floor rises and its rim drops toward the front, so a
// cart NEST behind another fits inside it with clearance (see the header).
export const CART = { L: 3.0, W1: 2.1, W0: 1.5, F1: 1.3, F0: 1.56, H1: 3.05, H0: 2.78, NEST: 0.82, r: 0.028, handleY: 3.38, handleU: -0.32 };
const wAt = (u) => lerp(CART.W1, CART.W0, u / CART.L), fAt = (u) => lerp(CART.F1, CART.F0, u / CART.L), hAt = (u) => lerp(CART.H1, CART.H0, u / CART.L);
const railY = (u) => lerp(0.62, 0.86, u / CART.L);   // the chassis rails rise toward the front too

// cart parts are laid out with +z = forward (the front at z = L), x across, y up; the rear wall at z = 0
const P3 = (u, x, y) => v3(x, y, u);
export function makeCart({ nos = false, color = '#d8dde2', seat = '#d8302a', plastic = '#d8302a' } = {}) {
  const g = new THREE.Group(); g.name = 'cart';
  const r = CART.r, L = CART.L;
  const wire = std(color, { metalness: 0.85, roughness: 0.28 });
  const geos = [];
  const seg = (a, b, rr = r) => geos.push(segGeo(a, b, rr));
  // the basket: side walls (horizontal wires at 5 heights, verticals every 0.25), the floor grid, the front wall
  const NU = 12;
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 4; k++) { const f = k / 4; for (let i = 0; i < NU; i++) { const u0 = (i / NU) * L, u1 = ((i + 1) / NU) * L;
      seg(P3(u0, s * wAt(u0) / 2, lerp(fAt(u0), hAt(u0), f)), P3(u1, s * wAt(u1) / 2, lerp(fAt(u1), hAt(u1), f)), k === 4 ? r * 1.6 : r); } }
    for (let i = 0; i <= NU; i++) { const u = (i / NU) * L; seg(P3(u, s * wAt(u) / 2, fAt(u)), P3(u, s * wAt(u) / 2, hAt(u)), r * 0.9); }
  }
  for (let j = 0; j <= 8; j++) { const x = (j / 8 - 0.5); for (let i = 0; i < NU; i++) { const u0 = (i / NU) * L, u1 = ((i + 1) / NU) * L;
    seg(P3(u0, x * wAt(u0), fAt(u0)), P3(u1, x * wAt(u1), fAt(u1)), r * 0.9); } }
  for (let i = 0; i <= NU; i++) { const u = (i / NU) * L; seg(P3(u, -wAt(u) / 2, fAt(u)), P3(u, wAt(u) / 2, fAt(u)), r * 0.8); }
  // the front wall
  for (let k = 0; k <= 4; k++) { const y = lerp(fAt(L), hAt(L), k / 4); seg(P3(L, -CART.W0 / 2, y), P3(L, CART.W0 / 2, y), k === 4 ? r * 1.6 : r); }
  for (let j = 0; j <= 8; j++) { const x = (j / 8 - 0.5) * CART.W0; seg(P3(L, x, fAt(L)), P3(L, x, hAt(L)), r * 0.9); }
  // the chassis: two side rails (narrowing, rising), cross bars, the bottom rack, legs up to the basket, the handle posts
  const rx = (u) => wAt(u) / 2 - 0.12;
  for (const s of [-1, 1]) {
    seg(P3(-0.05, s * rx(0), railY(0)), P3(L + 0.05, s * rx(L), railY(L)), 0.05);
    seg(P3(0.05, s * rx(0), railY(0)), P3(0.18, s * (wAt(0.18) / 2), fAt(0.18)), 0.04);          // rear leg
    seg(P3(L - 0.15, s * rx(L), railY(L)), P3(L - 0.1, s * (wAt(L - 0.1) / 2), fAt(L - 0.1)), 0.04);   // front leg
    // the handle posts: from the rail's rear end up outside the basket's rear corner, to the handle
    const top = P3(CART.handleU, s * (CART.W1 / 2 + 0.12), CART.handleY);
    seg(P3(-0.05, s * rx(0), railY(0)), P3(0.0, s * (CART.W1 / 2 + 0.1), hAt(0) - 0.4), 0.05);
    seg(P3(0.0, s * (CART.W1 / 2 + 0.1), hAt(0) - 0.4), top, 0.05);
  }
  seg(P3(-0.05, -rx(0), railY(0)), P3(-0.05, rx(0), railY(0)), 0.045); seg(P3(L + 0.05, -rx(L), railY(L)), P3(L + 0.05, rx(L), railY(L)), 0.045);
  for (let i = 1; i < 8; i++) { const u = (i / 8) * L; seg(P3(u, -rx(u), railY(u) + 0.02), P3(u, rx(u), railY(u) + 0.02), 0.022); }
  for (let j = 1; j < 6; j++) { const x = j / 6 - 0.5; seg(P3(0, x * rx(0) * 2, railY(0) + 0.02), P3(L, x * rx(L) * 2, railY(L) + 0.02), 0.022); }
  const basket = new THREE.Mesh(mergeGeometries(geos), wire); g.add(basket); g.wire = wire;
  // the handle: a bar with the red plastic grip
  const hw = CART.W1 + 0.24;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, hw - 0.1, 14), std(plastic, { roughness: 0.4 }));
  grip.rotation.z = Math.PI / 2; grip.position.copy(P3(CART.handleU, 0, CART.handleY)); g.add(grip);
  g.handle = P3(CART.handleU, 0, CART.handleY); g.handleHalf = hw / 2 - 0.25;
  // the quarter lock on the handle (left of centre) with its chain
  const lock = new THREE.Group(); lock.position.copy(P3(CART.handleU + 0.02, -0.55, CART.handleY - 0.02));
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.22), std('#e7c13a', { roughness: 0.35 })); lb.position.y = -0.16; lock.add(lb);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.02), std('#222')); slot.position.set(0, -0.12, -0.12); lock.add(slot);
  g.add(lock); g.lock = lock;
  // the hinged rear gate (pivot at the top of the rear wall) with the kid seat
  const gate = new THREE.Group(); gate.position.copy(P3(0, 0, hAt(0) - 0.02)); g.add(gate);
  const gg = []; const gh = hAt(0) - fAt(0) - 0.08, gw = CART.W1 - 0.16;
  for (let k = 0; k <= 4; k++) { const y = -gh * k / 4; gg.push(segGeo(v3(-gw / 2, y, 0), v3(gw / 2, y, 0), k === 0 ? r * 1.6 : r)); }
  for (let j = 0; j <= 8; j++) { const x = (j / 8 - 0.5) * gw; gg.push(segGeo(v3(x, 0, 0), v3(x, -gh, 0), r * 0.9)); }
  gate.add(new THREE.Mesh(mergeGeometries(gg), wire));
  const seatM = std(seat, { roughness: 0.45 });
  const seatG = new THREE.Group(); gate.add(seatG);   // the kid seat: a red plastic flap on the gate's lower half, folds out toward the rear
  const flap = new THREE.Mesh(new THREE.BoxGeometry(gw * 0.7, 0.05, gh * 0.48), seatM); flap.position.set(0, 0, -gh * 0.24); seatG.add(flap);
  seatG.position.set(0, -gh * 0.92, 0.02);   // hinged at the gate's bottom; rotation.x 0 = flat against the gate (seatK sets it)
  flap.rotation.x = Math.PI / 2; flap.position.set(0, gh * 0.24, 0);
  const legsG = new THREE.Group(); seatG.add(legsG);
  for (const s of [-1, 1]) { const lh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.5), seatM); lh.position.set(s * gw * 0.22, 0.5, -0.04); legsG.add(lh); }
  g.gate = gate; g.seat = seatG;
  g.gateK = (k) => { gate.rotation.x = -k * (Math.PI / 2 - 0.02); };      // 0 hanging .. 1 swung up level over the basket (toward +z)
  g.seatK = (k) => { seatG.rotation.x = -k * 1.45; };                         // 0 folded flat .. 1 folded out toward the rear
  // casters: a fork on a swivel at each corner, a grey wheel; .spin(angle), .swivel(i, yaw)
  g.casters = [];
  const fork = std('#9aa0a6', { metalness: 0.8, roughness: 0.3 }), tyre = std('#2b2d31', { roughness: 0.55 }), hub = std('#c9ccd1', { metalness: 0.6, roughness: 0.3 });
  for (const [u, s] of [[L - 0.12, -1], [L - 0.12, 1], [0.02, -1], [0.02, 1]]) {
    const piv = new THREE.Group(); piv.position.copy(P3(u, s * rx(u), railY(u) - 0.05)); g.add(piv);
    const fk = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.05), fork); fk.position.set(0, -0.2, -0.12); piv.add(fk);
    const fk2 = fk.clone(); piv.add(fk2); fk2.position.x = 0;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12), fork); piv.add(plate);
    const wh = new THREE.Group(); wh.position.set(0, -0.36 + 0.0, -0.12); piv.add(wh);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.13, 18), tyre); t.rotation.z = Math.PI / 2; wh.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.15, 10), hub); h.rotation.z = Math.PI / 2; wh.add(h);
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), hub); sp.rotation.x = k * 1.05; wh.add(sp); }
    g.casters.push({ piv, wh, front: u > L / 2 });
  }
  g.wheelR = 0.22; g.ground = railY(0) - 0.05 - 0.36 - 0.22;   // the wheel bottoms' y relative to the cart origin (negative): lift by -ground
  // the NOS rig: twin blue bottles strapped under the bottom rack, chrome nozzles out the back, a V8 axle bar, the flames
  if (nos) {
    const ng = new THREE.Group(); g.add(ng); g.nos = ng;
    const bm = std('#1f5ad8', { metalness: 0.55, roughness: 0.25 }), cm = std('#d9dde2', { metalness: 0.95, roughness: 0.15 });
    const lab = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#1f5ad8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 64px Arial'; c.textAlign = 'center'; c.fillText('NOS', w / 2, 86); });
    const lm = std('#ffffff', { map: lab, metalness: 0.4, roughness: 0.3 });
    g.nozzles = [];
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 2.0, 20), [bm, bm, bm]); b.rotation.x = Math.PI / 2; b.position.copy(P3(1.25, s * 0.36, railY(1.25) - 0.25)); ng.add(b);
      const lbm = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.7, 20, 1, true), lm); lbm.rotation.copy(b.rotation); lbm.position.copy(b.position); ng.add(lbm);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 10, 0, 6.29, 0, 1.57), bm); cap.rotation.x = Math.PI / 2; cap.position.copy(b.position).add(v3(0, 0, 1.0)); ng.add(cap);
      const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.5, 12), cm); nz.rotation.x = Math.PI / 2; nz.position.copy(b.position).add(v3(0, 0, -1.2)); ng.add(nz);
      const valve = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), cm); valve.position.copy(b.position).add(v3(0, 0.22, -0.7)); ng.add(valve);
      for (const z of [-0.5, 0.5]) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 20), cm); st.position.copy(b.position).add(v3(0, 0, z)); ng.add(st); }
      g.nozzles.push(b.position.clone().add(v3(0, 0, -1.45)));
    }
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, CART.W1, 10), cm); ax.rotation.z = Math.PI / 2; ax.position.copy(P3(0.4, 0, railY(0.4) - 0.15)); ng.add(ax);
    // the twin flames: additive cones, an inner white core
    const fl = [];
    for (const p of g.nozzles) {
      const f = new THREE.Group(); f.position.copy(p); g.add(f);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2a7bff').multiplyScalar(2.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      outer.rotation.x = -Math.PI / 2; outer.position.z = -1.2; f.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.3, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff3ff').multiplyScalar(3.0), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      inner.rotation.x = -Math.PI / 2; inner.position.z = -0.65; f.add(inner);
      f.userData.noAO = true; outer.userData.noAO = true; inner.userData.noAO = true;
      f.visible = false; fl.push(f);
    }
    g.flames = fl;
    g.flame = (k, t) => { fl.forEach((f, i) => { f.visible = k > 0.01; const w = 1 + 0.12 * Math.sin(t * 90 + i * 2) + 0.08 * Math.sin(t * 57 + i); f.scale.set(lerp(0.4, 1.05, k) * w, lerp(0.4, 1.05, k) * w, lerp(0.2, 1.6, k) * w); }); };
  }
  return shadow(g);
}

// ---------------------------------------------------------------- the 1937 folding chair with casters and two baskets
export function chairCart({ wheels = 1, baskets = 2 } = {}) {
  const g = new THREE.Group();
  const wood = std('#b07a46', { roughness: 0.7 }), dark = std('#5d3d22', { roughness: 0.7 });
  const bx = (w, h, d, m, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); return b; };
  // legs (an X seen from the side), the seat, the back
  for (const s of [-1, 1]) { bx(0.14, 3.0, 0.14, wood, s * 0.85, 1.35, 0.15, 0.32); bx(0.14, 3.0, 0.14, wood, s * 0.85, 1.35, -0.15, -0.32); bx(0.14, 4.4, 0.14, wood, s * 0.85, 2.6, -0.85, -0.08); }
  bx(1.9, 0.12, 1.4, wood, 0, 2.2, 0.0); for (let i = 0; i < 4; i++) bx(1.9, 0.03, 0.06, dark, 0, 2.27, -0.5 + i * 0.33);
  bx(1.86, 0.5, 0.1, wood, 0, 4.1, -0.95, -0.08); bx(1.86, 0.08, 0.1, dark, 0, 2.9, -0.92, -0.08);
  bx(1.8, 0.1, 0.1, dark, 0, 0.6, 0.55); bx(1.8, 0.1, 0.1, dark, 0, 0.6, -0.55);
  g.wheels = [];
  const fork = std('#8e959c', { metalness: 0.8, roughness: 0.3 }), tyre = std('#2b2d31', { roughness: 0.55 });
  for (const [x, z] of [[-0.85, 0.78], [0.85, 0.78], [-0.85, -0.78], [0.85, -0.78]]) {
    const w = new THREE.Group(); w.position.set(x, 0.0, z); g.add(w);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.05), fork); f.position.y = -0.1; w.add(f);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 14), tyre); t.rotation.z = Math.PI / 2; t.position.y = -0.24; w.add(t);
    g.wheels.push(w);
  }
  g.lift = 0.44;   // with wheels on, the chair rides this much higher (feet at y = -0.44 + ... )
  // two wire baskets: on the seat and on a rack between the front legs
  const wire = std('#c9ced4', { metalness: 0.85, roughness: 0.3 });
  const wb = (w, h, d) => { const gs = []; const r = 0.025;
    for (let k = 0; k <= 3; k++) { const y = (h * k) / 3; for (const [a, b] of [[[-w / 2, y, -d / 2], [w / 2, y, -d / 2]], [[-w / 2, y, d / 2], [w / 2, y, d / 2]], [[-w / 2, y, -d / 2], [-w / 2, y, d / 2]], [[w / 2, y, -d / 2], [w / 2, y, d / 2]]]) gs.push(segGeo(v3(...a), v3(...b), k === 3 ? r * 1.5 : r)); }
    for (let i = 0; i <= 6; i++) { const x = (i / 6 - 0.5) * w; gs.push(segGeo(v3(x, 0, -d / 2), v3(x, h, -d / 2), r), segGeo(v3(x, 0, d / 2), v3(x, h, d / 2), r), segGeo(v3(x, 0, -d / 2), v3(x, 0, d / 2), r)); }
    for (let i = 0; i <= 4; i++) { const z = (i / 4 - 0.5) * d; gs.push(segGeo(v3(-w / 2, 0, z), v3(-w / 2, h, z), r), segGeo(v3(w / 2, 0, z), v3(w / 2, h, z), r)); }
    return new THREE.Mesh(mergeGeometries(gs), wire); };
  g.baskets = [wb(1.7, 0.9, 1.2), wb(1.6, 0.8, 1.1)];
  g.baskets[0].position.set(0, 2.29, 0.05); g.baskets[1].position.set(0, 0.68, 0.0);
  g.baskets.forEach((b) => g.add(b));
  return shadow(g);
}

// ---------------------------------------------------------------- the red plastic hand basket (handle snaps at the left pivot)
export function handBasket() {
  const g = new THREE.Group();
  const red = std('#d62b2b', { roughness: 0.42 });
  const W = 2.0, D = 1.3, H = 1.15, t = 0.06;
  const slotTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) c.fillRect(14 + i * 34, 20 + j * 52, 22, 34); });
  const wallM = std('#d62b2b', { roughness: 0.42, alphaMap: slotTex, alphaTest: 0.5, side: THREE.DoubleSide });
  const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, t), wallM); m.position.set(x, H / 2, z); m.rotation.y = ry; g.add(m); };
  wall(W, 0, D / 2, 0); wall(W, 0, -D / 2, 0); wall(D, W / 2, 0, Math.PI / 2); wall(D, -W / 2, 0, Math.PI / 2);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(W, t, D), red); fl.position.y = t / 2; g.add(fl);
  const rim = std('#b51f22', { roughness: 0.4 });
  for (const [w, x, z, ry] of [[W, 0, D / 2, 0], [W, 0, -D / 2, 0], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.1, 0.12), rim); m.position.set(x, H, z); m.rotation.y = ry; g.add(m); }
  // two black handles arching over; each a pivot at its left end (x = -W/2 + 0.2) so the snap can swing it
  g.handles = [];
  for (const z of [-0.18, 0.18]) {
    const piv = new THREE.Group(); piv.position.set(-W / 2 + 0.25, H, z); g.add(piv);
    const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0.2, 0.9, 0), v3(W / 2 - 0.25, 1.2, 0), v3(W - 0.7, 0.9, 0), v3(W - 0.5, 0, 0)]);
    const h = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.06, 8), std('#26282c', { roughness: 0.5 })); piv.add(h);
    g.handles.push(piv);
  }
  g.top = v3(0, H + 1.2, 0);
  return shadow(g);
}

// ---------------------------------------------------------------- groceries
let _milkLab;
export function milkJug(cap = '#d8302a') {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 14; i++) { const y = (i / 14) * 1.4; const r = y < 0.95 ? 0.42 - 0.03 * Math.pow(y / 0.95, 4) : lerp(0.39, 0.13, smooth(0.95, 1.32, y)); pts.push(new THREE.Vector2(Math.max(0.12, r), y)); }
  pts.unshift(new THREE.Vector2(0, 0)); pts.push(new THREE.Vector2(0, 1.4));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), std('#f4f6f2', { roughness: 0.35 })); body.scale.set(1, 1, 0.92); g.add(body);
  _milkLab = _milkLab || canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f62c8'; c.fillRect(0, 0, w, 36); c.fillStyle = '#1f62c8'; c.font = '900 52px Arial'; c.textAlign = 'center'; c.fillText('MILK', w / 2, 96); c.fillStyle = '#fff'; c.font = '700 22px Arial'; c.fillText('WHOLE  1 GAL', w / 2, 26); });
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.5, 20, 1, true, -0.9, 1.8), std('#fff', { map: _milkLab, roughness: 0.5 })); lab.position.y = 0.5; lab.scale.set(1, 1, 0.92); g.add(lab);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 14), std(cap, { roughness: 0.4 })); c.position.y = 1.43; g.add(c);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16, Math.PI), std('#f4f6f2', { roughness: 0.35 })); hd.position.set(0, 1.0, -0.22); hd.rotation.set(0, Math.PI / 2, Math.PI / 2 + 0.3); g.add(hd);
  g.h = 1.49; g.r = 0.42;
  return shadow(g);
}
const BOXES = [['CRUNCH O\'S', '#e8492f', '#ffd23f'], ['CHOCO PUFFS', '#6b3a20', '#ffcf6a'], ['FROSTY FLAKES', '#1f7ad8', '#ffffff'], ['FRUITY RINGS', '#7a2fc8', '#ffe14a'], ['OAT BITES', '#2f9a4a', '#fff4c4']];
export function cerealBox(i = 0) {
  const [name, bg, fg] = BOXES[i % BOXES.length];
  const tex = canvasTex(256, 384, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = '900 40px Arial'; c.textAlign = 'center'; name.split(' ').forEach((s, k) => c.fillText(s, w / 2, 70 + k * 46));
    c.beginPath(); c.fillStyle = '#ffffff'; c.ellipse(w / 2, 260, 80, 60, 0, 0, 7); c.fill(); for (let k = 0; k < 9; k++) { c.fillStyle = ['#ffb020', '#ff5a5a', '#8ad04a'][k % 3]; c.beginPath(); c.arc(w / 2 - 50 + (k % 3) * 50, 240 + Math.floor(k / 3) * 22, 13, 0, 7); c.fill(); } });
  const side = std(bg, { roughness: 0.6 }), front = std('#fff', { map: tex, roughness: 0.6 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 0.36), [side, side, side, side, front, front]); m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); m.position.y = 0.75; g.add(m); g.h = 1.5; return g;
}

// ---------------------------------------------------------------- the supermarket
// The store is a box along z: aisles run along z, x across. Floor y = 0. Origin: the middle of aisle 9.
export function floorTex() {
  return canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = R(i * 7 + j * 13); c.fillStyle = `rgba(${200 + k * 30},${198 + k * 28},${190 + k * 26},1)`; c.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    c.strokeStyle = 'rgba(150,145,135,0.6)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke(); } });
}
// a gondola shelf run along z: length len, both faces stocked (instanced products), facing ±x; returns a group
export function gondola(len = 24, H = 7.2, seed = 1) {
  const g = new THREE.Group();
  const metal = std('#e9ecef', { metalness: 0.35, roughness: 0.4 }), edge = std('#2d66c4', { roughness: 0.4 }), back = std('#cfd5db', { roughness: 0.5 });
  const D = 2.6;
  const bb = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, len), back); bb.position.y = H / 2; g.add(bb);
  const base = new THREE.Mesh(new THREE.BoxGeometry(D * 2, 0.6, len), metal); base.position.y = 0.3; g.add(base);
  const levels = [0.6, 2.0, 3.4, 4.8, 6.2];
  const prods = [];
  for (const s of [-1, 1]) for (const y of levels) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(D, 0.1, len), metal); sh.position.set(s * D / 2, y, 0); g.add(sh);
    const ed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, len), edge); ed.position.set(s * (D - 0.02), y - 0.05, 0); g.add(ed);
    let z = -len / 2 + 0.2, k = 0;
    while (z < len / 2 - 0.4) { const r = R(seed * 101 + k * 3.3 + y * 7 + s); const w = 0.45 + r * 0.6, h = 0.7 + R(r * 50) * 0.55, d = 0.7 + R(r * 70) * 1.2;
      prods.push({ x: s * (D - 0.25 - d / 2 + 0.02), y: y + 0.05 + h / 2, z: z + w / 2, w, h, d, c: Math.floor(R(r * 90 + seed) * 12) }); z += w + 0.05; k++; }
  }
  const PAL = ['#e8492f', '#ffd23f', '#1f7ad8', '#2f9a4a', '#ff8a2a', '#7a2fc8', '#f4f4f0', '#d62b6a', '#29b6c8', '#8a5a2b', '#c8e04a', '#24324a'];
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', { roughness: 0.5 }), prods.length);
  const M = new THREE.Matrix4(), C = new THREE.Color();
  prods.forEach((p, i) => { M.compose(v3(p.x, p.y, p.z), new THREE.Quaternion(), v3(p.d, p.h, p.w)); im.setMatrixAt(i, M); im.setColorAt(i, C.set(PAL[p.c])); });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  // price tags on the shelf edges
  const tagTex = canvasTex(64, 32, (c, w, h) => { c.fillStyle = '#ffe93a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0182a'; c.font = '900 20px Arial'; c.fillText('$2.99', 4, 23); });
  const tags = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.6 }), levels.length * 2 * Math.ceil(len / 2));
  let n = 0; const Q = new THREE.Quaternion();
  for (const s of [-1, 1]) for (const y of levels) for (let z = -len / 2 + 1; z < len / 2; z += 2) { Q.setFromEuler(new THREE.Euler(0, s * Math.PI / 2, 0)); M.compose(v3(s * (D + 0.02), y - 0.05, z), Q, v3(1, 1, 1)); tags.setMatrixAt(n++, M); }
  tags.count = n; g.add(tags);
  return shadow(g);
}
// a hanging aisle sign
export function aisleSign(num, words, col = '#1f62c8') {
  const tex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 120px Arial'; c.textAlign = 'left'; c.fillText(String(num), 22, 150);
    c.font = '800 44px Arial'; words.forEach((s, k) => c.fillText(s, 190, 80 + k * 56)); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.12), [std(col), std(col), std(col), std(col), std('#fff', { map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }), std('#fff', { map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 })]);
  const g = new THREE.Group(); g.add(m);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3, 4), std('#555')); w.position.set(s * 1.8, 2.6, 0); g.add(w); }
  return g;
}
export function banner(text, sub, bg = '#ffd23f', fg = '#1b1b1f') {
  const tex = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = fg; c.textAlign = 'center'; c.font = '900 110px Arial'; c.fillText(text, w / 2, sub ? 130 : 160); if (sub) { c.font = '800 56px Arial'; c.fillText(sub, w / 2, 210); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 }));
  return m;
}
// the self-checkout kiosk (screen, scanner glass, bagging shelf); .scanAt: the scanner's top
export function kiosk() {
  const g = new THREE.Group();
  const body = std('#e9ecef', { roughness: 0.4 }), dark = std('#2a2e35', { roughness: 0.4 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 1.8), body); b.position.y = 1.5; g.add(b);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 1.9), dark); top.position.y = 3.06; g.add(top);
  const scan = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.8), new THREE.MeshStandardMaterial({ color: '#ff3040', emissive: '#ff2030', emissiveIntensity: 1.2 })); scan.position.set(0, 3.13, 0.2); g.add(scan);
  const scr = canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#0d5ad8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 30px Arial'; c.textAlign = 'center'; c.fillText('SCAN ITEM', w / 2, 70); c.font = '700 24px Arial'; c.fillText('VINYL LP  $24.99', w / 2, 120); });
  const s = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.1), [dark, dark, dark, dark, new THREE.MeshStandardMaterial({ map: scr, emissive: '#ffffff', emissiveMap: scr, emissiveIntensity: 0.9 }), dark]);
  s.position.set(0, 4.0, -0.6); s.rotation.x = -0.25; g.add(s);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), dark); pole.position.set(0.95, 4.6, -0.7); g.add(pole);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12), new THREE.MeshStandardMaterial({ color: '#2fd06a', emissive: '#2fd06a', emissiveIntensity: 1.5 })); lamp.position.set(0.95, 6.3, -0.7); g.add(lamp);
  g.scanAt = v3(0, 3.2, 0.2);
  return shadow(g);
}
// a vinyl record in its sleeve (the cameo's item)
export function vinyl() {
  const g = new THREE.Group();
  const cov = canvasTex(256, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff3d7f'); gr.addColorStop(1, '#3d7fff'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 40px Arial'; c.textAlign = 'center'; c.fillText('TOY FAN', w / 2, 120); c.fillText('TV', w / 2, 168); });
  const sl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.03), [std('#222'), std('#222'), std('#222'), std('#222'), std('#fff', { map: cov }), std('#fff', { map: cov })]); g.add(sl);
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.012, 32), std('#111', { roughness: 0.25, metalness: 0.2 })); d.rotation.x = Math.PI / 2; d.position.set(0.32, 0, 0); g.add(d);
  return g;
}

// ---------------------------------------------------------------- the parking lot
export function lotTex() {
  return canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#4a4d52'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const k = R(i); c.fillStyle = `rgba(${k > 0.5 ? 255 : 0},${k > 0.5 ? 255 : 0},${k > 0.5 ? 255 : 0},${0.03 + R(i + 7) * 0.05})`; c.fillRect(R(i + 1) * w, R(i + 2) * h, 2, 2); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(20,20,20,0.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(R(i + 30) * w, 0); c.bezierCurveTo(R(i + 31) * w, h * 0.3, R(i + 32) * w, h * 0.7, R(i + 33) * w, h); c.stroke(); } });
}
// white bay lines: n bays of width bw along x, bay depth bd (toward +z), as thin boxes
export function bayLines(n, bw, bd) {
  const g = new THREE.Group(), m = std('#f2f2ee', { roughness: 0.7 });
  for (let i = 0; i <= n; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, bd), m); b.position.set(-n * bw / 2 + i * bw, 0.02, bd / 2); g.add(b); }
  const b = new THREE.Mesh(new THREE.BoxGeometry(n * bw, 0.03, 0.3), m); b.position.set(0, 0.02, 0); g.add(b);
  b.receiveShadow = true; return g;
}
export function speedBump(len = 16) {
  const shape = new THREE.Shape(); shape.moveTo(-1.1, 0); shape.quadraticCurveTo(0, 1.25, 1.1, 0); shape.lineTo(-1.1, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments: 16 }); geo.translate(0, 0, -len / 2);
  const tex = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#1b1b1f' : '#ffcf1a'; c.fillRect(i * 32, 0, 32, h); } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(0.05, 0.25); tex.rotation = 0;
  const m = new THREE.Mesh(geo, std('#ffcf1a', { map: tex, roughness: 0.6 })); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// the cart corral: two rails along z (length len), posts, a curved front, the TOY FAN TV ad panel on its side; rails at
// y = 1.6 and topY; inner width iw. Carts slide in along -z from the open end at z = +len/2.
export function corral(len = 16, iw = 2.9, topY = 4.4) {
  const g = new THREE.Group(); const m = std('#c9ced4', { metalness: 0.85, roughness: 0.25 }), geos = [];
  const seg = (a, b, r = 0.1) => geos.push(segGeo(a, b, r, 10));
  for (const s of [-1, 1]) { const x = s * iw / 2;
    for (const y of [1.6, topY]) seg(v3(x, y, -len / 2), v3(x, y, len / 2));
    for (let z = -len / 2; z <= len / 2 + 0.01; z += len / 4) seg(v3(x, 0, z), v3(x, topY, z), 0.12); }
  for (const y of [1.6, topY]) { const pts = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; pts.push(v3(-Math.cos(a) * iw / 2, y, -len / 2 - Math.sin(a) * 1.2)); } for (let i = 0; i < 10; i++) seg(pts[i], pts[i + 1]); }
  g.add(new THREE.Mesh(mergeGeometries(geos), m));
  const ad = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#ffcb2e'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1f'; c.textAlign = 'center'; c.font = '900 170px Arial'; c.fillText('TOY FAN TV', w / 2, 230); c.font = '800 70px Arial'; c.fillText('NEW VIDEOS EVERY WEEK', w / 2, 340); c.font = '700 54px Arial'; c.fillText('PLEASE RETURN CARTS HERE', w / 2, 440); });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 5.0), [std('#fff', { map: ad }), std('#fff', { map: ad }), m, m, m, m]);
  panel.position.set(iw / 2 + 0.08, 3.0, len / 2 - 3.2); g.add(panel); g.panel = panel;
  g.topY = topY; g.iw = iw; g.len = len;
  return shadow(g);
}
// a store front (the exterior): a long block with a glass-free entrance opening, a canopy, the sign
export function storeFront(w = 90, h = 16) {
  const g = new THREE.Group();
  const wall = std('#e8e2d6', { roughness: 0.85 }), trim = std('#2d66c4', { roughness: 0.5 }), dark = std('#2b3038', { roughness: 0.4 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), wall); b.position.set(0, h / 2, -2); g.add(b);
  const band = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, 4.4), trim); band.position.set(0, h - 1.4, -2); g.add(band);
  const sign = canvasTex(1024, 256, (c, ww, hh) => { c.fillStyle = '#2d66c4'; c.fillRect(0, 0, ww, hh); c.fillStyle = '#fff'; c.font = '900 150px Arial'; c.textAlign = 'center'; c.fillText('FRESHMART', ww / 2, 185); });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(26, 6.5), new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.3 })); s.position.set(0, h + 2.5, 0.2); g.add(s);
  // the entrance: two dark door frames (open) under a canopy; windows as dark panes with a light gradient (opaque: no sorting)
  const win = canvasTex(256, 256, (c, ww, hh) => { const gr = c.createLinearGradient(0, 0, ww, hh); gr.addColorStop(0, '#5f7a92'); gr.addColorStop(0.5, '#2b3a4a'); gr.addColorStop(1, '#4a6378'); c.fillStyle = gr; c.fillRect(0, 0, ww, hh); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(30, 0, 22, hh); });
  for (const x of [-30, -18, 18, 30]) { const p = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 0.2), std('#fff', { map: win, roughness: 0.15, metalness: 0.2 })); p.position.set(x, 5, 0.05); g.add(p); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 0.3), dark); door.position.set(0, 4.5, 0.02); g.add(door);
  const can = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 5), trim); can.position.set(0, 9.6, 2.5); g.add(can);
  return shadow(g);
}
