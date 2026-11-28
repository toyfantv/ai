// FIGHT-001 "One Inch Short" (ep801): the city street and everything that breaks in it. Every piece is a pure function of
// the world's time (parallel render workers agree). Polyfork NYC City kit buildings line the street (CC BY 4.0, credits in
// web/assets/polyfork/LICENCE_ep801.md); the pieces that break are built here in code: the H1 shopfront, the street's
// windows, the brick corner shop (H4), the glass office block and its floors (H7-H9), cars that are cut in two (H5, H11
// facades), the wreck ball (H6), the craters (H10, H12).
//
// World: units are the renderer's (a fighter is ~5.4 tall; Polyfork metres x S = 3.4). The street runs along z, north =
// -z. Road |x| < 20, pavements 20..34, facades from |x| = 34. The H1 shop: west, z ~ 80. The brick shop: east, z 26..54.
// The office block closes the street's north end (front at z = OFZ), the art-deco tower right behind it.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeOut, easeIn, v3, rng } from './core.js';
import { loadPF, pf, pfBox, S } from './shadowtown.js';

export const ROAD = 20, WALK = 34, OFZ = -300, Z_N = -420, Z_S = 240;
export const PF801 = ['office-tower-1538cc', 'cast-iron-loft-b04b5a', 'brick-tenement-7d2014', 'corner-shop-5aec8c', 'brownstone-row-house-1b84fd',
  'movie-theater-40eeef', 'fire-station-e2b756', 'department-store-ffbd58', 'prewar-apartment-house-1081a6', 'art-deco-setback-tower-b3a788',
  'postwar-apartment-slab-cee5f9', 'one-storey-shop-row-83c958', 'corner-tenement-92fb62', 'classical-bank-04954e', 'parking-garage-6e4f2c',
  'narrow-walk-up-41f10c', 'street-lamp-136745', 'traffic-light-b217a2', 'yellow-cab-8df4a0', 'compact-hatchback-386417', 'town-car-56eeb6',
  'police-cruiser-a2d25e', 'delivery-truck-a9537e', 'fire-hydrant-b68b17', 'street-tree-0d33f3', 'newsstand-6dfd65', 'wire-trash-basket-269c1c',
  'rooftop-water-tower-b38362', 'mailbox-8e36e8', 'parking-meter-e9cf71', 'office-desk-021eb3', 'desk-monitor-32cfce', 'city-bus-49fd97', 'brick-church-322885'];
export { loadPF };

const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const noAO = (o) => o.traverse((m) => { m.userData.noAO = true; });
export const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = null) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; };

// ---- materials ----
const asphaltTex = canvasTex(512, 512, (x, w, h) => { const r = rng(4); x.fillStyle = '#3d3f44'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const g = 50 + r() * 40 | 0; x.fillStyle = `rgba(${g},${g},${g + 4},${0.25 + r() * 0.3})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(25,25,28,0.5)'; x.lineWidth = 1.5; x.beginPath(); let px = r() * w, py = r() * h; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (r() - 0.5) * 60; py += (r() - 0.5) * 60; x.lineTo(px, py); } x.stroke(); } }, [6, 40]);
const walkTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b9b2a6'; x.fillRect(0, 0, w, h); const r = rng(7);
  for (let i = 0; i < 2500; i++) { const g = 160 + r() * 50 | 0; x.fillStyle = `rgba(${g},${g - 6},${g - 14},0.35)`; x.fillRect(r() * w, r() * h, 2, 2); }
  x.strokeStyle = 'rgba(90,86,80,0.7)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); }, [1, 1]);
export const M = {
  asphalt: new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92, color: '#ffffff' }),
  walk: new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.85 }),
  curb: new THREE.MeshStandardMaterial({ color: '#a39d93', roughness: 0.8 }),
  line: new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }),
  yline: new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }),
  brick: new THREE.MeshStandardMaterial({ color: '#9a4a36', roughness: 0.88 }),
  stone: new THREE.MeshStandardMaterial({ color: '#c8bfae', roughness: 0.8 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.95 }),
  interior: new THREE.MeshStandardMaterial({ color: '#4a4540', roughness: 0.9 }),
  frame: new THREE.MeshStandardMaterial({ color: '#2b2f35', roughness: 0.45, metalness: 0.6 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#9fc4d6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false }),
  shard: new THREE.MeshStandardMaterial({ color: '#cfe6f2', roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  concrete: new THREE.MeshStandardMaterial({ color: '#b3ada4', roughness: 0.9 }),
  rubble: new THREE.MeshStandardMaterial({ color: '#8e877c', roughness: 0.95 }),
  scorch: new THREE.MeshStandardMaterial({ color: '#2c2824', roughness: 1.0 }),
};

// ---- the street: road, pavements, curbs, lane lines ----
export function street(scene) {
  const g = new THREE.Group(); scene.add(g);
  const L = Z_S - Z_N, zc = (Z_S + Z_N) / 2;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2, L), M.asphalt); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, zc); road.receiveShadow = true; g.add(road);
  for (const sd of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(WALK - ROAD, 0.5, L), M.walk); w.position.set(sd * (ROAD + WALK) / 2, 0.25, zc); w.receiveShadow = true; g.add(w);
    walkTex.repeat.set(1, 1);
    const c = box(0.6, 0.55, L, M.curb, sd * (ROAD + 0.3), 0.27, zc, g); c.castShadow = false;
    // lane edge lines
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.35, L), M.line); ln.rotation.x = -Math.PI / 2; ln.position.set(sd * (ROAD - 2.2), 0.02, zc); g.add(ln);
  }
  // the double yellow centre line
  for (const o of [-0.35, 0.35]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.28, L), M.yline); ln.rotation.x = -Math.PI / 2; ln.position.set(o, 0.021, zc); g.add(ln); }
  // the cross street ground beyond the facades (seen through the brick shop's holes and in the wides)
  const far = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: '#77736c', roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.05; far.receiveShadow = true; g.add(far);
  return g;
}

// ---- the buildings: Polyfork NYC facades either side, fronts to the street ----
// a building is placed by its native box: front edge on |x| = WALK, its width along the street (native x) from z0
const fronts = {};   // native front direction per model: +z (Polyfork convention)
export function placeBuilding(scene, id, side, z0, o = {}) {
  const b = pfBox(id), wx = (b.max.x - b.min.x) * S, dz = (b.max.z - b.min.z) * S;
  // native front = +z; turn so the front faces the street: west side (side -1) faces +x, east faces -x
  const ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const m = pf(id, { ry, s: o.s ?? 1, parent: scene });
  // after the turn, native z runs along world x (depth), native x along world z (width)
  const cxN = (b.max.x + b.min.x) / 2 * S, czN = (b.max.z + b.min.z) / 2 * S;
  const xc = side * (WALK + dz / 2 + (o.setback || 0)), zc = z0 - wx / 2;
  // centre the native box on (xc, zc)
  const off = new THREE.Vector3(cxN, 0, czN).applyAxisAngle(v3(0, 1, 0), ry);
  m.position.set(xc - off.x, 0, zc - off.z);
  m.userData.bb = { x0: Math.min(xc - dz / 2, xc + dz / 2), x1: Math.max(xc - dz / 2, xc + dz / 2), z0: zc - wx / 2, z1: zc + wx / 2, h: (b.max.y - b.min.y) * S, id };
  return m;
}
// both sides from z = zFrom going north until z = zTo, skipping reserved stretches [{ side, z0, z1 }]
export function facades(scene, { zFrom = Z_S, zTo = OFZ + 10, reserve = [], seed = 3 } = {}) {
  const r = rng(seed), pick = ['brick-tenement-7d2014', 'brownstone-row-house-1b84fd', 'cast-iron-loft-b04b5a', 'corner-tenement-92fb62', 'narrow-walk-up-41f10c',
    'department-store-ffbd58', 'prewar-apartment-house-1081a6', 'classical-bank-04954e', 'movie-theater-40eeef', 'office-tower-1538cc', 'fire-station-e2b756', 'parking-garage-6e4f2c'];
  const list = [];
  for (const side of [-1, 1]) {
    let z = zFrom, k = side < 0 ? 0 : 5;
    while (z > zTo) {
      const res = reserve.find((q) => q.side === side && z <= q.z1 + 0.01 && z > q.z0);
      if (res) { z = res.z0; continue; }
      const id = pick[(k + Math.floor(r() * 3)) % pick.length]; k++;
      const b = pfBox(id), wx = (b.max.x - b.min.x) * S;
      const nxt = reserve.find((q) => q.side === side && q.z1 < z && q.z1 > z - wx);
      if (nxt) { z = nxt.z0; continue; }
      if (z - wx < zTo) break;
      list.push(placeBuilding(scene, id, side, z)); z -= wx + 0.4;
    }
  }
  return list;
}

// ======================================================================================================================
// Breakables. Each exposes .set(tw) where tw is the WORLD clock (it keeps running through the fighters' hit-stops).
// ======================================================================================================================

// ballistic motion with a floor: position at age a of a piece thrown from p0 with velocity v (gravity g), bouncing once,
// then sliding to rest; returns [x, y, z, settled 0..1]
export function ballistic(p0, v, a, { g = 32, floor = 0, rest = 0.2, bounce = 0.28, drag = 0.6 } = {}) {
  if (a <= 0) return [p0.x, p0.y, p0.z, 0];
  const h = Math.max(0, p0.y - floor - rest), tl = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * g * h))) / g;
  if (a < tl) return [p0.x + v.x * a, p0.y + v.y * a - 0.5 * g * a * a, p0.z + v.z * a, 0];
  const x1 = p0.x + v.x * tl, z1 = p0.z + v.z * tl, vy2 = Math.abs(v.y - g * tl) * bounce, t2 = 2 * vy2 / g, b = a - tl;
  if (b < t2) return [x1 + v.x * 0.45 * b, floor + rest + vy2 * b - 0.5 * g * b * b, z1 + v.z * 0.45 * b, 0];
  const c = b - t2, k = (1 - Math.exp(-c * 3 * drag)) / (3 * drag);
  return [x1 + v.x * 0.45 * t2 + v.x * 0.3 * k, floor + rest, z1 + v.z * 0.45 * t2 + v.z * 0.3 * k, clamp(c / 1.2)];
}

// a glass shopfront: a frame of panes in the plane x = x0 (facing +x if dir = 1), each pane a set of triangle shards that
// fly on .shatter(t0, hit point, push direction, power); falls in slow arcs, stays broken
export function glassFront(scene, { x0, z0, z1, y0 = 0.5, y1 = 14, cols = 4, rows = 2, seed = 9, face = 1, n = 10, tint } = {}) {
  const g = new THREE.Group(); scene.add(g); const r = rng(seed);
  const W = Math.abs(z1 - z0), H = y1 - y0, zc = (z0 + z1) / 2;
  // the frame: mullions and transoms
  for (let i = 0; i <= cols; i++) box(0.45, H, 0.45, M.frame, x0, y0 + H / 2, z0 + (z1 - z0) * i / cols, g);
  for (let j = 0; j <= rows; j++) box(0.45, 0.45, W, M.frame, x0, y0 + H * j / rows, zc, g);
  // shards: each pane cut into n triangles (a fan from a random point)
  const tris = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const za = z0 + (z1 - z0) * i / cols, zb = z0 + (z1 - z0) * (i + 1) / cols, ya = y0 + H * j / rows, yb = y0 + H * (j + 1) / rows;
    const c = [lerp(za, zb, 0.3 + 0.4 * r()), lerp(ya, yb, 0.3 + 0.4 * r())];
    const ring = []; for (let k = 0; k < n; k++) { const u = k / n; const per = u * 4, s = per % 1; const side = Math.floor(per);
      ring.push(side === 0 ? [lerp(za, zb, s), ya] : side === 1 ? [zb, lerp(ya, yb, s)] : side === 2 ? [lerp(zb, za, s), yb] : [za, lerp(yb, ya, s)]); }
    for (let k = 0; k < n; k++) { const a = ring[k], b = ring[(k + 1) % n]; tris.push({ pts: [c, a, b], spin: v3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(10), rr: r() }); }
  }
  const pos = new Float32Array(tris.length * 9), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = tint ? M.shard.clone() : M.shard; if (tint) mat.color.set(tint);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = false; g.add(mesh);
  // the intact panes (one quad per pane) until the break
  const intact = new THREE.Mesh(new THREE.PlaneGeometry(W, H), M.glass); intact.rotation.y = Math.PI / 2; intact.position.set(x0, y0 + H / 2, zc); g.add(intact);
  let T0 = 1e9, HIT = v3(x0, 6, zc), DIR = v3(-face, 0, 0), PW = 1;
  const cen = tris.map((q) => [(q.pts[0][0] + q.pts[1][0] + q.pts[2][0]) / 3, (q.pts[0][1] + q.pts[1][1] + q.pts[2][1]) / 3]);
  const qq = new THREE.Quaternion(), e = new THREE.Euler(), tmp = v3();
  g.shatter = (t0, hit, dir, power = 1) => { T0 = t0; if (hit) HIT = hit.clone(); if (dir) DIR = dir.clone().normalize(); PW = power; return g; };
  g.set = (tw) => {
    const a = tw - T0; intact.visible = a < 0; mesh.visible = true;
    tris.forEach((q, i) => {
      const [cz, cy] = cen[i], d = Math.hypot(cz - HIT.z, cy - HIT.y), delay = d / 260, ai = a - delay;
      const sp = PW * (14 + 22 * q.rr) * (1 / (1 + d * 0.05));
      const v = v3(DIR.x * sp + (r0(i) - 0.5) * 6, 2 + 6 * r0(i + 7) + DIR.y * sp, DIR.z * sp + (cz - HIT.z) * 0.6 + (r0(i + 3) - 0.5) * 6);
      const [x, y, z, st] = ballistic(v3(x0, cy, cz), v, ai, { g: 26, floor: 0.5, rest: 0.05, bounce: 0.2 });
      const sa = ai > 0 ? Math.min(ai, 1.6) * (1 - st * 0.5) : 0;
      qq.setFromEuler(e.set(q.spin.x * sa, q.spin.y * sa, q.spin.z * sa));
      for (let k = 0; k < 3; k++) {
        tmp.set(0, q.pts[k][1] - cy, q.pts[k][0] - cz).applyQuaternion(qq);
        if (ai > 0 && st > 0.99) tmp.y *= 0.02;   // lying flat
        pos.set([x + tmp.x, y + tmp.y, z + tmp.z], i * 9 + k * 3);
      }
    });
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  const r0 = (i) => { const s = Math.sin(i * 91.7 + seed * 13.1) * 43758.5; return s - Math.floor(s); };
  g.set(-1); return g;
}

// glass bursts at many windows at once, triggered in a wave from a point (the H2 clap): instanced shards
export function windowWave(scene, windows, { seed = 4, per = 14 } = {}) {
  const r = rng(seed), list = [];
  windows.forEach((w) => { for (let k = 0; k < per; k++) list.push({ w, off: v3(0, (r() - 0.5) * w.h, (r() - 0.5) * w.wz), v: v3(r(), r(), r()), s: 0.8 + r() * 0.9, spin: r() * 14 }); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.3, 0, 0.1, 0.6, 0], 3)); geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, M.shard, list.length); im.frustumCulled = false; scene.add(im);
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let T0 = 1e9, C = v3(), SPD = 220;
  im.fire = (t0, centre, speed = 220) => { T0 = t0; C = centre.clone(); SPD = speed; return im; };
  im.set = (tw) => {
    list.forEach((L, i) => {
      const w = L.w, d = Math.hypot(w.p.x - C.x, w.p.z - C.z), a = tw - T0 - d / SPD;
      if (a <= 0) { Mx.makeScale(0, 0, 0); im.setMatrixAt(i, Mx); return; }
      const out = w.n.clone().multiplyScalar(4 + 7 * L.v.x);
      const v = v3(out.x + (L.v.z - 0.5) * 3, 1 + 4 * L.v.y, out.z + (L.v.z - 0.5) * 3 + (w.p.z - C.z) * 0.02);
      const p0 = w.p.clone().add(v3(0, L.off.y, L.off.z));
      const [x, y, z, st] = ballistic(p0, v, a, { g: 28, floor: 0.5, rest: 0.05, bounce: 0.15 });
      const sa = Math.min(a, 1.5) * L.spin * (1 - st * 0.6);
      Mx.compose(v3(x, y, z), q.setFromEuler(e.set(st > 0.99 ? Math.PI / 2 : sa, sa * 0.7, 0)), v3(L.s, L.s, L.s)); im.setMatrixAt(i, Mx);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// rubble chunks thrown from a point: instanced irregular stones; fire(t0, at, dir, o) then set(tw)
export function chunks(scene, { count = 60, seed = 6, size = 0.6, mat = M.rubble, floor = 0 } = {}) {
  const r = rng(seed), L = [];
  for (let i = 0; i < count; i++) L.push({ v: v3(r() - 0.5, r(), r() - 0.5), s: size * (0.4 + r() * 1.1), spin: v3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(12), o: v3(r() - 0.5, r() - 0.5, r() - 0.5) });
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat, count); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let T0 = 1e9, AT = v3(), DIR = v3(0, 1, 0), O = { speed: 10, spread: 6, up: 6, radius: 1, floor };
  im.fire = (t0, at, dir, o = {}) => { T0 = t0; AT = at.clone(); DIR = (dir || v3(0, 1, 0)).clone(); O = { ...O, ...o }; return im; };
  im.set = (tw) => {
    const a = tw - T0;
    L.forEach((c, i) => {
      if (a <= 0) { Mx.makeScale(0, 0, 0); im.setMatrixAt(i, Mx); return; }
      const v = DIR.clone().multiplyScalar(O.speed * (0.5 + c.v.y)).add(v3((c.v.x) * O.spread, O.up * c.v.y, (c.v.z) * O.spread));
      const p0 = AT.clone().addScaledVector(c.o, O.radius);
      let fl = O.floor;
      if (typeof fl === 'function') { // a floor that varies (a crater bowl): find where it lands, twice for the slope
        let f = fl(p0.x, p0.z); for (let k = 0; k < 2; k++) { const h = Math.max(0, p0.y - f), t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 64 * h))) / 32; f = fl(p0.x + v.x * t, p0.z + v.z * t); } fl = f; }
      const [x, y, z, st] = ballistic(p0, v, a, { g: 32, floor: fl, rest: c.s * 0.6, bounce: 0.25 });
      const sa = Math.min(a, 2) * (1 - st * 0.7);
      Mx.compose(v3(x, y, z), q.setFromEuler(e.set(c.spin.x * sa, c.spin.y * sa, c.spin.z * sa)), v3(c.s, c.s * 0.8, c.s)); im.setMatrixAt(i, Mx);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// billowing dust: soft camera-facing puffs that grow, drift and hang for seconds (never pop: they fade over ~2 s at the end)
const puffTex = canvasTex(256, 256, (x, w, h) => {
  const r = rng(12); x.clearRect(0, 0, w, h);
  for (let i = 0; i < 36; i++) { const px = w / 2 + (r() - 0.5) * w * 0.5, py = h / 2 + (r() - 0.5) * h * 0.5, rad = w * (0.12 + r() * 0.2);
    const gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
});
export function dustCloud(scene, { count = 40, seed = 3, color = '#c9bba5', size = 6, life = 8, opacity = 1 } = {}) {
  const r = rng(seed), L = [];
  for (let i = 0; i < count; i++) L.push({ v: v3(r() - 0.5, r(), r() - 0.5), s: size * (0.6 + r() * 0.9), rot: r() * 6.28, rs: (r() - 0.5) * 0.6, d: r() });
  const mat = new THREE.MeshLambertMaterial({ map: puffTex, color, transparent: true, depthWrite: false, opacity: 1, side: THREE.DoubleSide });
  const g = new THREE.Group(); scene.add(g);
  const meshes = L.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat.clone()); m.userData.noAO = true; m.renderOrder = 3; g.add(m); return m; });
  let T0 = 1e9, AT = v3(), DIR = v3(), O = { spread: 10, up: 3, speed: 8, life };
  g.fire = (t0, at, dir, o = {}) => { T0 = t0; AT = at.clone(); DIR = (dir || v3()).clone(); O = { ...O, ...o }; return g; };
  g.set = (tw, cam) => {
    const a = tw - T0; g.visible = a > 0 && a < O.life + 2.5;
    if (!g.visible) return;
    meshes.forEach((m, i) => {
      const c = L[i], k = 1 - Math.exp(-a * 1.6);
      const p = AT.clone().add(DIR.clone().multiplyScalar(O.speed * k * (0.5 + c.d))).add(v3(c.v.x * O.spread * k, O.up * c.v.y * k + c.s * 0.3, c.v.z * O.spread * k));
      p.y += a * 0.25;
      m.position.copy(p); if (cam) m.quaternion.copy(cam.quaternion); m.rotateZ(c.rot + c.rs * a);
      m.scale.setScalar(c.s * (0.5 + 1.2 * k + a * 0.06));
      m.material.opacity = clamp(a / 0.15) * (1 - smooth(O.life, O.life + 2.5, a)) * (0.85 - 0.3 * c.d) * opacity;
    });
  };
  return g;
}

// ---- cut in two: two clones of an object, each clipped to one side of a plane (world space at build time). A half can then be
// moved anywhere: .set(offA, offB, rotA, rotB) slides them from their places, .place(i, pos, quat) puts half i at a world pose
// (its clip plane goes with it).
export function cutInTwo(obj, normal, point) {
  obj.updateMatrixWorld(true);
  const n = normal.clone().normalize(), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, point);
  const halves = [pl, pl.clone().negate()].map((p) => {
    const h = obj.clone(true); h.traverse((m) => { if (m.isMesh) { const one = !Array.isArray(m.material); const ms = (one ? [m.material] : m.material).map((x) => { const c = x.clone(); c.clippingPlanes = [p.clone()]; c.clipShadows = true; c.side = THREE.DoubleSide; return c; }); m.material = one ? ms[0] : ms; } });
    obj.parent.add(h); h.updateMatrixWorld(true);
    return { obj: h, plane: p, base: h.position.clone(), baseQ: h.quaternion.clone(), inv: h.matrixWorld.clone().invert() };
  });
  obj.visible = false;
  const apply = (h) => { h.obj.updateMatrixWorld(true); const m = h.obj.matrixWorld.clone().multiply(h.inv); const pl2 = h.plane.clone().applyMatrix4(m);
    h.obj.traverse((mm) => { if (mm.isMesh) (Array.isArray(mm.material) ? mm.material : [mm.material]).forEach((x) => x.clippingPlanes[0].copy(pl2)); }); };
  const res = {
    halves, src: obj,
    set(offA = v3(), offB = v3(), rotA = null, rotB = null) {
      [[offA, rotA], [offB, rotB]].forEach(([off, rot], i) => { const h = halves[i]; h.obj.position.copy(h.base).add(off); h.obj.quaternion.copy(h.baseQ);
        if (rot) h.obj.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rot.x, rot.y, rot.z))); apply(h); });
    },
    // world pose of half i's origin; centre(i): its centre of mass at rest (for packing into the ball)
    place(i, pos, quat) { const h = halves[i]; h.obj.position.copy(pos); h.obj.quaternion.copy(quat); apply(h); },
    rest(i) { const h = halves[i]; return { pos: h.base.clone(), quat: h.baseQ.clone() }; },
  };
  res.set(); return res;
}

// ---- holes in the ground: materials patched to discard inside up to 3 circles (the craters), so the bowls show through
export const HOLES = { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] };
export function holeMat(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.uniforms.uHoles = HOLES;
    sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vHW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vHW; uniform vec4 uHoles[3];\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n for (int i = 0; i < 3; i++) { if (uHoles[i].w > 0.5 && length(vHW.xz - uHoles[i].xy) < uHoles[i].z) discard; }');
  };
  mat.customProgramCacheKey = () => 'holes' + (prev ? 'p' : '');
  mat.needsUpdate = true; return mat;
}

// ---- broken windows: dark jagged panes that appear where a window's glass went (continuity after H2)
const brokenTex = canvasTex(128, 128, (x, w, h) => { const r = rng(3); x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(14,14,18,0.92)'; x.beginPath();
  const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.28, rr = 0.36 + r() * 0.12; const px = w / 2 + Math.cos(a) * w * rr, py = h / 2 + Math.sin(a) * h * rr; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill(); });
export function brokenPanes(scene, windows) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: brokenTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, color: '#ffffff' }), windows.length);
  im.frustumCulled = false; scene.add(im); const Mx = new THREE.Matrix4(), q = new THREE.Quaternion();
  im.set = (tw, T0, C, SPD) => { windows.forEach((w, i) => { const d = Math.hypot(w.p.x - C.x, w.p.z - C.z), on = tw - T0 - d / SPD > 0;
    q.setFromUnitVectors(v3(0, 0, 1), w.n); Mx.compose(w.p.clone().addScaledVector(w.n, 0.35), q, on ? v3(w.wz, w.h, 1) : v3(0, 0, 0)); im.setMatrixAt(i, Mx); }); im.instanceMatrix.needsUpdate = true; };
  return im;
}

// ---- the slash net: thin white blades of light racing out from a point along given directions; .set(tw)
// lines: [{ dir (Vector3, flat), len, y, gapAt (Vector3|null), tilt }]
export function slashNet(scene, lines, { color = '#ffffff', speed = 420, width = 0.22, life = 1.4 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide });
  const ms = lines.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat.clone()); m.geometry.translate(0.5, 0, 0); g.add(m); m.userData.noAO = true; return m; });
  let T0 = 1e9, O = v3();
  g.fire = (t0, origin) => { T0 = t0; O = origin.clone(); return g; };
  g.set = (tw, cam) => {
    const a = tw - T0; g.visible = a > 0 && a < life;
    ms.forEach((m, i) => {
      const L = lines[i], head = Math.min(L.len, a * speed), tail = Math.max(0, a * speed - (L.trail ?? 160));
      m.visible = g.visible && head > tail;
      if (!m.visible) return;
      const d = L.dir.clone().normalize(), p0 = O.clone().addScaledVector(d, tail); p0.y = L.y;
      m.position.copy(p0); m.scale.set(head - tail, width * (1 + 2 * (1 - clamp(a / 0.4))), 1);
      m.rotation.set(0, -Math.atan2(d.z, d.x), L.tilt || 0);
      if (cam) { m.rotateX(Math.atan2(cam.position.y - p0.y, 1) * 0 + Math.PI / 2 * (L.flat ? 1 : 0)); }
      m.material.opacity = 1 - smooth(life * 0.64, life, a);
    });
  };
  return g;
}

// ---- a brick building (the H4 corner shop): two brick walls (front at x = xf, back at x = xb) that each take a body-shaped
// hole, a roof slab and side walls; walls[i].set(tw, tHit, hitPoint, dir)
import { brickWall } from './ruins.js';
export function brickShop(scene, { xf = 34, xb = 64, z0 = 26, z1 = 54, h = 16 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const mkWall = (x, seed) => { const w = brickWall({ x0: -(z1 - z0) / 2, x1: (z1 - z0) / 2, z: 0, y0: 0, h, seed }); const holder = new THREE.Group(); holder.add(w); holder.position.set(x, 0, (z0 + z1) / 2); holder.rotation.y = Math.PI / 2; g.add(holder); w.holder = holder; return w; };
  const front = mkWall(xf, 31), back = mkWall(xb, 37);
  // side walls and a roof (solid), a dark interior floor
  box(xb - xf, h, 0.8, M.brick, (xf + xb) / 2, h / 2, z0, g); box(xb - xf, h, 0.8, M.brick, (xf + xb) / 2, h / 2, z1, g);
  box(xb - xf + 1.6, 0.9, z1 - z0 + 1.6, M.stone, (xf + xb) / 2, h + 0.4, (z0 + z1) / 2, g);
  box(xb - xf, 0.3, z1 - z0, M.interior, (xf + xb) / 2, 0.15, (z0 + z1) / 2, g);
  const shelf = M.frame; for (let i = 0; i < 3; i++) box(1.2, 6, 10, shelf, xf + 8 + i * 9, 3, z1 - 7, g);
  // a shop sign and an awning over the front
  const sign = canvasTex(512, 128, (x, w, hh) => { x.fillStyle = '#1d3b2a'; x.fillRect(0, 0, w, hh); x.fillStyle = '#f3e6c0'; x.font = '900 72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DELI  &  GROCERY', w / 2, hh / 2 + 4); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.4), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 })); sg.position.set(xf - 0.5, h - 3.5, (z0 + z1) / 2); sg.rotation.y = -Math.PI / 2; g.add(sg);
  // the wall world-space conversion: brickWall's own frame is x along the wall, z the wall's normal; the holder turns it
  const toLocal = (holder, p) => holder.worldToLocal(p.clone());
  const wrap = (w) => ({ w, set: (tw, tHit, hitW, dirW, radius = 3.2) => { w.holder.updateMatrixWorld(true); const hl = toLocal(w.holder, hitW); const dl = dirW.clone().applyQuaternion(w.holder.quaternion.clone().invert()); w.set(tw, tHit, hl, dl, radius, 0); } });
  return { g, front: wrap(front), back: wrap(back), sign: sg };
}

// ---- the glass office block at the street's north end: lobby + three floors + roof, front glass at z = zf (facing +z);
// each ceiling slab takes a hole when Gojo goes up through it; desks + a concrete column inside the ground floor
export function officeBlock(scene, { zf = OFZ, w = 70, d = 120, fh = 11, floors = 4 } = {}) {
  const g = new THREE.Group(); scene.add(g); const zb = zf - d, zc = zf - d / 2, H = fh * floors;
  // side and back walls (stone piers with glass between, from outside), the floor slabs with a hole each
  box(1.2, H, d, M.stone, -w / 2, H / 2, zc, g); box(1.2, H, d, M.stone, w / 2, H / 2, zc, g); box(w, H, 1.2, M.stone, 0, H / 2, zb, g);
  for (let k = 0; k <= floors; k++) for (const sx of [-1, 1]) box(1.6, 1.4, d, M.frame, sx * (w / 2 + 0.6), k * fh, zc, g);
  box(w, 0.4, d, M.concrete, 0, 0.2, zc, g);   // the ground floor
  // ceilings: slabs with a breakable square in the middle (the hole Gojo goes through), at x 0, z = zf - 30
  const HZ = zf - 30, HS = 9, slabs = [];
  for (let k = 1; k <= floors; k++) {
    const y = k * fh, parts = [];
    parts.push(box(w, 1.0, HZ - HS / 2 - zb, M.concrete, 0, y, (zb + HZ - HS / 2) / 2, g));
    parts.push(box(w, 1.0, zf - (HZ + HS / 2), M.concrete, 0, y, (zf + HZ + HS / 2) / 2, g));
    parts.push(box(w / 2 - HS / 2, 1.0, HS, M.concrete, -(w / 4 + HS / 4), y, HZ, g));
    parts.push(box(w / 2 - HS / 2, 1.0, HS, M.concrete, (w / 4 + HS / 4), y, HZ, g));
    const plug = box(HS, 1.0, HS, M.concrete, 0, y, HZ, g);
    const ch = chunks(scene, { count: 40, seed: 70 + k, size: 0.9, mat: M.concrete, floor: y - fh + 0.4 });
    slabs.push({ y, plug, ch });
  }
  // interior lights (strip lights under each ceiling), the office: desks in rows, monitors, a column
  const lightM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4e0', emissiveIntensity: 1.2 });
  for (let k = 1; k <= floors; k++) for (let z = zf - 10; z > zb + 5; z -= 16) for (const x of [-20, 0, 20]) box(8, 0.2, 1.2, lightM, x, k * fh - 0.65, z, g).castShadow = false;
  const desks = [];
  for (const x of [-18, -8, 8, 18]) for (let z = zf - 38; z > zf - 78; z -= 10) {
    const dk = pf('office-desk-021eb3', { x, z, ry: 0, parent: g }); const mo = pf('desk-monitor-32cfce', { x, y: 2.55, z: z - 0.6, parent: g });
    desks.push({ dk, mo, p: v3(x, 0, z) });
  }
  const column = box(5, fh, 5, M.concrete, 0, fh / 2, zf - 72, g);
  // the lobby's front glass (two storeys tall) and the floors above (glass curtain)
  const front = glassFront(scene, { x0: 0, z0: -w / 2 + 1, z1: w / 2 - 1, y0: 0.4, y1: fh * 2 - 0.5, cols: 7, rows: 2, seed: 41, n: 9 });
  front.rotation.y = -Math.PI / 2; front.position.set(0, 0, zf); // the pane plane x = 0 turned to face +z
  for (let k = 2; k < floors; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, fh), M.glass); p.position.set(0, k * fh + fh / 2, zf); g.add(p); }
  box(w + 2, 1.4, 2, M.frame, 0, H + 0.7, zf, g);
  const roofDeck = box(w, 1, d, M.concrete, 0, H, zc, g);
  return { g, slabs, desks, column, front, HZ, H, fh, zb, roofDeck };
}

// ---- a bowl crater: a depressed disc of torn asphalt with a raised broken rim (radius R, depth D); grows in .set(tw, tHit)
const craterTex = canvasTex(1024, 1024, (x, w, h) => {
  const r = rng(17); x.fillStyle = '#3b3835'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 20000; i++) { const g = 40 + r() * 70 | 0; x.fillStyle = `rgba(${g + 8},${g + 2},${g - 4},0.35)`; x.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  x.strokeStyle = 'rgba(12,10,9,0.85)'; x.lineCap = 'round';
  for (let i = 0; i < 40; i++) { let a = r() * 6.28, d = r() * 60, px = w / 2 + Math.cos(a) * d, py = h / 2 + Math.sin(a) * d; x.lineWidth = 6; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 12; k++) { a += (r() - 0.5) * 0.5; d += 25 + r() * 15; px = w / 2 + Math.cos(a) * d; py = h / 2 + Math.sin(a) * d; x.lineWidth = Math.max(1.5, 6 - k * 0.4); x.lineTo(px, py); } x.stroke(); }
});
export function bowlCrater(scene, { R = 24, D = 7, at = v3(), seed = 5, rimH = 2.2, grow = 0.35, slabs: NS = 34 } = {}) {
  const g = new THREE.Group(); g.position.copy(at); scene.add(g);
  const N = 96, geo = new THREE.RingGeometry(0.01, R * 1.35, N, 40); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, base = p.array.slice(), r = rng(seed);
  const jit = Array.from({ length: N + 2 }, () => r());
  const mat = new THREE.MeshStandardMaterial({ map: craterTex, roughness: 0.96 });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = false; g.add(mesh);
  // rim slabs: tipped-up chunks of road
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#45464b', roughness: 0.95 }), NS); slabs.castShadow = slabs.receiveShadow = true; g.add(slabs);
  const SL = Array.from({ length: NS }, (_, i) => ({ a: i / NS * 6.28 + r() * 0.15, w: 4 + r() * 5, l: 3 + r() * 4, tilt: 0.4 + r() * 0.6, d: 0.92 + r() * 0.12 }));
  const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let T0 = 1e9;
  g.fire = (t0) => { T0 = t0; return g; };
  g.set = (tw) => {
    const a = tw - T0, k = a <= 0 ? 0 : easeOut(clamp(a / grow));
    g.visible = a > 0;
    if (!g.visible) return;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2], rr = Math.hypot(x, z) / R, ang = Math.atan2(z, x);
      const wob = 1 + 0.08 * (jit[Math.floor((ang + Math.PI) / 6.2832 * N)] - 0.5);
      const u = rr / wob;
      const y = u < 1 ? -D * (1 - u * u) : u < 1.2 ? rimH * Math.sin((u - 1) / 0.2 * Math.PI) * 0.6 : 0;
      p.setY(i, y * k + 0.04);
    }
    p.needsUpdate = true; geo.computeVertexNormals();
    SL.forEach((s, i) => { Mx.compose(v3(Math.cos(s.a) * R * s.d, rimH * 0.5 * k, Math.sin(s.a) * R * s.d), q.setFromEuler(e.set(0, -s.a, 0)).multiply(new THREE.Quaternion().setFromEuler(e.set(0, 0, s.tilt * k))), v3(s.l, 0.9, s.w).multiplyScalar((k > 0 ? 1 : 0.001) * R / 24)); slabs.setMatrixAt(i, Mx); });
    slabs.instanceMatrix.needsUpdate = true;
  };
  return g;
}

// ---- glows and orbs ----
const glowTex = canvasTex(128, 128, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
export function glowSprite(color, size = 2) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  s.scale.setScalar(size); s.userData.noAO = true; return s;
}
export function orb(color, r = 0.5) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff'), fog: false, toneMapped: false }));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(r * 1.5, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  const halo = glowSprite(color, r * 9); g.add(core, shell, halo); g.halo = halo; g.shell = shell; g.core = core;
  const light = new THREE.PointLight(color, 0, 30, 1.6); g.add(light); g.light = light;
  g.userData.noAO = true; g.traverse((m) => { m.userData.noAO = true; });
  g.set = (k, t) => { g.visible = k > 0.01; const pu = 1 + 0.12 * Math.sin(t * 37); core.scale.setScalar(k); shell.scale.setScalar(k * pu); halo.material.opacity = 0.8 * k; light.intensity = 60 * k; };
  g.set(0, 0); return g;
}

// ---- the H12 dome: a hemisphere of force (refracting rim, bright edge) that swallows the street, and the condensation disc
export function forceDome(scene) {
  const g = new THREE.Group(); scene.add(g);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color('#cfd9ff') }, uT: { value: 0 } },
    vertexShader: `varying vec3 n, v, wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; vec4 mv = viewMatrix * w; n = normalize(normalMatrix * normal); v = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 n, v, wp; uniform float uA, uT; uniform vec3 uC; void main(){ float e = 1.0 - abs(dot(normalize(n), normalize(v)));
      float bands = 0.75 + 0.25 * sin(wp.y * 0.35 - uT * 30.0); gl_FragColor = vec4(uC * (0.6 + 1.6 * pow(e, 3.0)), (0.12 + pow(e, 2.2)) * uA * bands); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), m); g.add(dome);
  const discM = new THREE.MeshBasicMaterial({ map: puffTex, color: new THREE.Color('#ffffff'), transparent: true, opacity: 0, depthWrite: false, fog: false });
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.55, 1, 96, 1), discM); disc.rotation.x = -Math.PI / 2; g.add(disc);
  noAO(g);
  g.set = (a, R = 220) => {
    g.visible = a > 0 && a < 9;
    const k = 1 - Math.pow(1 - clamp(a / 1.6), 2.2);
    dome.scale.set(R * k, R * k * 0.85, R * k); m.uniforms.uA.value = 1.3 * (1 - smooth(0.6, 2.2, a)); m.uniforms.uT.value = a;
    const dk = 1 - Math.pow(1 - clamp((a - 0.25) / 2.5), 2); disc.scale.setScalar(R * (0.4 + 1.5 * dk)); disc.position.y = R * 0.45 + a * 3;
    discM.opacity = 0.85 * smooth(0.25, 0.6, a) * (1 - smooth(3, 8.5, a));
  };
  g.set(0); return g;
}

// ---- distortion rings: a screen-space warp of the image behind an expanding ring (the inch's shock), up to 4 at once.
// rings.set([{ x, y (0..1 of the frame, y down), r (0..1.5 of the frame height), w, k (strength) }])
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export function installRings(ctx) {
  const sh = {
    uniforms: { tDiffuse: { value: null }, R: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, Wk: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] }, aspect: { value: 1080 / 1920 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec4 R[4]; uniform vec2 Wk[4]; uniform float aspect; varying vec2 vUv;
      void main(){ vec2 uv = vUv; vec3 add = vec3(0.0);
        for (int i = 0; i < 4; i++) { if (R[i].w < 0.001) continue;
          vec2 c = vec2(R[i].x, 1.0 - R[i].y); vec2 d = uv - c; d.x /= aspect; float dist = length(d);
          float band = (dist - R[i].z) / max(Wk[i].x, 1e-4); float prof = exp(-band * band * 2.0);
          vec2 dir = dist > 1e-5 ? normalize(d) : vec2(0.0); dir.x *= aspect;
          uv -= dir * prof * R[i].w * 0.045 * sign(band + 1e-4) * (1.0 - abs(band) * 0.2);
          add += vec3(0.7, 0.8, 1.0) * prof * R[i].w * 0.10; }
        vec4 col = texture2D(tDiffuse, uv); gl_FragColor = vec4(col.rgb + add, col.a); }` };
  const pass = new ShaderPass(sh);
  const comp = ctx.composer, outIdx = comp.passes.findIndex((p) => p.constructor && p.constructor.name === 'OutputPass');
  comp.insertPass(pass, outIdx >= 0 ? outIdx : comp.passes.length - 1);
  pass.set = (list) => { for (let i = 0; i < 4; i++) { const r = list[i]; pass.uniforms.R.value[i].set(r ? r.x : 0, r ? r.y : 0, r ? r.r : 0, r ? r.k : 0); pass.uniforms.Wk.value[i].set(r ? r.w || 0.03 : 0.03, 0); } };
  pass.set([]); return pass;
}

// ---- the cracked-glass overlay (H12's third impact frame): white crack lines from a point, drawn on its own canvas
export function crackOverlay() {
  const stage = document.getElementById('stage'), cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' });
  stage.insertBefore(cv, document.getElementById('cap')); const g = cv.getContext('2d'); let on = false;
  return { set(k, cx = 0.5, cy = 0.45, seed = 3) {
    if (!k) { if (on) { g.clearRect(0, 0, 1080, 1920); on = false; } return; }
    on = true; g.clearRect(0, 0, 1080, 1920); const r = rng(seed), X = cx * 1080, Y = cy * 1920;
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { let a = i / 26 * 6.28 + r() * 0.2, d = 20, px = X, py = Y; g.lineWidth = 5; g.beginPath(); g.moveTo(px, py);
      for (let s = 0; s < 14; s++) { a += (r() - 0.5) * 0.35; d = 50 + r() * 90; px += Math.cos(a) * d; py += Math.sin(a) * d; g.lineTo(px, py); g.lineWidth = Math.max(1.2, 5 - s * 0.3); } g.stroke(); }
    for (let ring = 1; ring <= 4; ring++) { g.lineWidth = 2; g.beginPath(); const R = ring * 150 + r() * 40; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.28, rr = R * (0.85 + r() * 0.3); const px = X + Math.cos(a) * rr, py = Y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  } };
}
