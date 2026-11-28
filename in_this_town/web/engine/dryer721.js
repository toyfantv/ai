// ep721 (OddTilt remake "How you invented the hair dryer!"): the pool set and the invention.
//   poolSet(scene)  a sunny pool deck: Polyfork kidney pool, loungers, parasols, flamingo float, towel stand, olive trees
//                   (web/assets/polyfork, credits in LICENCE_ep721.md) + code-built paver deck, slatted fence, water
//   device()        the hair dryer in stages, built in code: a folding hand fan, then a motor + blades on a wooden
//                   handle, a heating coil, a pink shell with a nozzle (whole or cut away), a thermal cut-off.
//                   dev.set({ fan, motor, blades, coil, shell, cut, cutoff, spin, heat, led, fanFold })
//   streaks(scene)  wind / hot-air streaks: thin camera-facing slivers flying along a direction (pure in t)
//   drips(scene)    water drops falling off a wet body (instanced, pure in t)
//   flames(scene)   a small cartoon fire (additive cones + a light): .set(t, amount, pos)
import * as THREE from 'three';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp, lerp, smooth, noise1 } from './core.js';
import { S } from './shadowtown.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Polyfork models (own loader: the parasols carry skinned valances, which only SkeletonUtils.clone places right)
const PFM = new Map();
export async function loadPF721(ids = PF721) {
  await Promise.all(ids.map(async (id) => { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); PFM.set(id, g.scene); }));
}
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}) {
  const m = SkeletonUtils.clone(PFM.get(id)); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  return m;
}
export const PF721 = ['kidney-pool-605197', 'pool-lounger-9c6e46', 'padded-pool-chaise-5b08a9', 'flamingo-pool-float-be0902', 'beach-parasol-fd4530',
  'cafe-parasol-61a313', 'pool-towel-stand-53865f', 'beach-ball-4b2a9b', 'potted-olive-tree-7eee05', 'olive-tree-3cb4a4'];
export const POOL = v3(4, 0, -26);       // the pool's centre (its coping at deck level)
export const FENCE = 58;                 // the fence square's half size

// ---------------- the set ----------------
export function poolSet(scene) {
  const g = new THREE.Group(); scene.add(g);
  // deck: big light pavers with grout lines (a canvas texture, tiled)
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  x.fillStyle = '#e9e1d4'; x.fillRect(0, 0, 512, 512);
  const R = rng(7);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 228 + R() * 14 | 0; x.fillStyle = `rgb(${v},${v - 7},${v - 18})`; x.fillRect(i * 256 + 3, j * 256 + 3, 250, 250);
    for (let k = 0; k < 220; k++) { const s = 0.5 + R() * 1.6; x.fillStyle = `rgba(${R() < 0.5 ? '120,105,90' : '255,255,250'},${0.05 + R() * 0.08})`; x.fillRect(i * 256 + R() * 250, j * 256 + R() * 250, s, s); } }
  x.fillStyle = '#c9bfae'; for (const p of [0, 253, 509]) { x.fillRect(p, 0, 3, 512); x.fillRect(0, p, 512, 3); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(40, 40); tx.anisotropy = 8;
  // the pool: Polyfork's kidney pool sunk so its coping sits at deck level; our own water on top
  const pool = pf('kidney-pool-605197', { x: POOL.x, z: POOL.z, s: 1.0 }); g.add(pool);
  const bb = new THREE.Box3().setFromObject(pool);
  { pool.updateMatrixWorld(true); const rc = new THREE.Raycaster(), hits = new Map();
    pool.traverse((o) => { if (o.userData.water) o.visible = false; });
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 20; j++) { rc.set(v3(lerp(bb.min.x, bb.max.x, i / 30), 50, lerp(bb.min.z, bb.max.z, j / 20)), v3(0, -1, 0)); const h = rc.intersectObject(pool, true)[0]; if (h) { const k = Math.round(h.point.y * 10); hits.set(k, (hits.get(k) || 0) + 1); } }
    let best = 0, top = 0; for (const [k, n] of hits) if (n > best) { best = n; top = k / 10; }
    pool.position.y -= top; pool.userData.top = top; pool.traverse((o) => { if (o.userData.water) o.visible = true; }); }
  pool.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; const m = o.material; if (m && m.color) { const h = {}; m.color.getHSL(h); if (h.h > 0.4 && h.h < 0.6 && h.s > 0.2) o.userData.water = true; } } });
  // the deck: big pavers round the pool's slab (a hole where the slab is)
  const pb0 = new THREE.Box3().setFromObject(pool), BIG = 400;
  const dshape = new THREE.Shape([v3(-BIG, -BIG), v3(BIG, -BIG), v3(BIG, BIG), v3(-BIG, BIG)].map((p) => new THREE.Vector2(p.x, p.y)));
  const hole = new THREE.Path([[pb0.min.x + 0.3, pb0.min.z + 0.3], [pb0.max.x - 0.3, pb0.min.z + 0.3], [pb0.max.x - 0.3, pb0.max.z - 0.3], [pb0.min.x + 0.3, pb0.max.z - 0.3]].map(([a, b]) => new THREE.Vector2(a, -b)));
  dshape.holes.push(hole);
  const dg = new THREE.ShapeGeometry(dshape); dg.rotateX(-Math.PI / 2);
  { const p = dg.attributes.position, uv = dg.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 13.6, p.getZ(k) / 13.6); }
  tx.repeat.set(1, 1);
  const deck = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.62 })); deck.receiveShadow = true; g.add(deck);
  // its water: glossy, a touch of sparkle
  let water = null;
  pool.traverse((o) => { if (o.isMesh && o.userData.water) { o.material = new THREE.MeshPhysicalMaterial({ color: '#27c2dc', roughness: 0.05, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#0b6f86', emissiveIntensity: 0.25 }); water = o; } });
  const waterY = water ? new THREE.Box3().setFromObject(water).max.y : -1;
  // the fence: horizontal cedar slats on posts, all round
  const fb = new Batch(), slat = paint('#c89a6c', { roughness: 0.75 }), slat2 = paint('#b9875a', { roughness: 0.78 }), post = paint('#8f6a48', { roughness: 0.8 });
  const H = 7.4;
  for (const side of [0, 1, 2, 3]) {
    const along = side < 2, sgn = side % 2 ? 1 : -1;
    for (let k = 0; k < 13; k++) {
      const y = 0.55 + k * 0.53;
      if (along) fb.box(k % 2 ? slat : slat2, FENCE * 2, 0.4, 0.22, 0, y, sgn * FENCE, { r: 0.05 }); else fb.box(k % 2 ? slat : slat2, 0.22, 0.4, FENCE * 2, sgn * FENCE, y, 0, { r: 0.05 });
    }
    for (let p = -FENCE; p <= FENCE; p += 9.7) { if (along) fb.box(post, 0.5, H + 0.3, 0.5, p, (H + 0.3) / 2, sgn * (FENCE - 0.3)); else fb.box(post, 0.5, H + 0.3, 0.5, sgn * (FENCE - 0.3), (H + 0.3) / 2, p); }
  }
  fb.done(g);
  // a low white wall + planter strip just inside the back fence
  const pb = new Batch(), wall = surf('stucco', '#f3efe8'), soil = paint('#6b5038', { roughness: 1 });
  pb.box(wall, FENCE * 2 - 4, 1.6, 2.4, 0, 0.8, -FENCE + 2.2, { r: 0.1 }); pb.box(soil, FENCE * 2 - 4.6, 0.2, 1.9, 0, 1.62, -FENCE + 2.2);
  pb.done(g);
  // trees: olive trees over the fence, potted olives on the deck
  const R2 = rng(21);
  for (let i = 0; i < 9; i++) { const sx = -FENCE + 6 + i * 13.5 + R2() * 4; g.add(pf('olive-tree-3cb4a4', { x: sx, z: -FENCE - 7 - R2() * 6, ry: R2() * 6.3, s: 1.5 + R2() * 0.5 })); }
  for (let i = 0; i < 6; i++) { const sz = -FENCE + 12 + i * 18; g.add(pf('olive-tree-3cb4a4', { x: FENCE + 8 + R2() * 4, z: sz, ry: R2() * 6.3, s: 1.5 + R2() * 0.4 })); g.add(pf('olive-tree-3cb4a4', { x: -FENCE - 8 - R2() * 4, z: sz, ry: R2() * 6.3, s: 1.5 + R2() * 0.4 })); }
  for (let i = 0; i < 7; i++) { const sx = -FENCE + 8 + i * 17 + R2() * 3; g.add(pf('olive-tree-3cb4a4', { x: sx, z: FENCE + 8 + R2() * 5, ry: R2() * 6.3, s: 1.5 + R2() * 0.5 })); }
  for (const [px, pz] of [[-30, -52], [-12, -52.5], [14, -52], [34, -52.5], [-52, -20], [52, 12], [-52, 30], [30, 52], [-20, 52]]) g.add(pf('potted-olive-tree-7eee05', { x: px, z: pz, ry: px * 0.3, s: 1.2 }));
  // loungers + parasols in a row behind the pool and down the sides
  const items = [];
  for (const [i, px] of [-34, -24, 28, 38].entries()) { items.push(pf('pool-lounger-9c6e46', { x: px, z: -44, ry: Math.PI, s: 1.15 })); if (i % 2 === 0) items.push(pf('cafe-parasol-61a313', { x: px + 5, z: -45, s: 1.25 })); }
  for (const [px, pz] of [[-40, -14], [-40, -2], [44, -12]]) items.push(pf('padded-pool-chaise-5b08a9', { x: px, z: pz, ry: Math.PI / 2, s: 1.15 }));
  items.push(pf('cafe-parasol-61a313', { x: -42, z: -8, s: 1.25 }));
  items.push(pf('pool-towel-stand-53865f', { x: -44, z: 14, ry: Math.PI / 2, s: 1.2 }));
  // a parasol and a lounger near the two of them (they react to the hot air)
  const nearPar = pf('beach-parasol-fd4530', { x: 17, z: -9, s: 1.35 }); items.push(nearPar);
  const nearLounger = pf('pool-lounger-9c6e46', { x: 22, z: -6, ry: -0.9, s: 1.15 }); items.push(nearLounger);
  items.forEach((m) => g.add(m));
  const flamingo = pf('flamingo-pool-float-be0902', { x: POOL.x - 6, y: waterY - 0.3, z: POOL.z + 2, ry: 0.6, s: 1.2 }); g.add(flamingo);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.55, 12, 28), paint('#ff9ec4', { roughness: 0.35 })); ring.rotation.x = Math.PI / 2; ring.position.set(POOL.x + 9, waterY, POOL.z - 3); g.add(ring);
  const ball = pf('beach-ball-4b2a9b', { s: 2.4 }); g.add(ball);
  return { group: g, waterY, water, flamingo, ring, ball, nearPar, nearLounger, deck };
}

// ---------------- the invention ----------------
// local frame: +z = where it blows, +y = up; the origin is the top of the handle (the hand grips 0.45 below)
export function device() {
  const g = new THREE.Group();
  const wood = paint('#c79a62', { roughness: 0.55 }), steel = paint('#aeb6c2', { metalness: 0.85, roughness: 0.28 }), dark = paint('#2a3038', { metalness: 0.6, roughness: 0.4 });
  const copper = paint('#c8743a', { metalness: 0.9, roughness: 0.3 }), red = paint('#e5362f', { roughness: 0.45 });
  // handle (always)
  const hb = new Batch(); hb.cyl(wood, 0.17, 0.2, 1.15, 0, -0.56, 0, { seg: 20 }); hb.cyl(dark, 0.21, 0.21, 0.12, 0, -1.16, 0, { seg: 20 });
  const handle = hb.done(); g.add(handle);
  // the cord: a sagging tube from the handle's end
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, -1.2, 0), v3(0.05, -1.9, -0.3), v3(0.15, -2.6, -0.9), v3(0.4, -3.0, -1.8), v3(0.9, -3.2, -3.2)]), 40, 0.06, 8), paint('#151515', { roughness: 0.5 }));
  cord.castShadow = true; g.add(cord);
  // 0: the folding fan (pleats on a semicircle above the handle, its face toward +z)
  const fan = new THREE.Group(); g.add(fan);
  {
    const N = 14, Rr = 1.25, pos = [], col = [];
    const ca = new THREE.Color('#ee4b3f'), cb = new THREE.Color('#ff8a6e');
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI * (0.08 + 0.84 * i / N), a1 = Math.PI * (0.08 + 0.84 * (i + 1) / N), am = (a0 + a1) / 2;
      const p0 = [0, 0.05, 0], p1 = [Math.cos(a0) * Rr, Math.sin(a0) * Rr + 0.05, 0], pm = [Math.cos(am) * Rr * 1.02, Math.sin(am) * Rr * 1.02 + 0.05, (i % 2 ? 1 : -1) * 0.09], p2 = [Math.cos(a1) * Rr, Math.sin(a1) * Rr + 0.05, 0];
      pos.push(...p0, ...p1, ...pm, ...p0, ...pm, ...p2);
      for (let k = 0; k < 6; k++) { const c = k < 3 ? ca : cb; col.push(c.r, c.g, c.b); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.computeVertexNormals();
    const leaf = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); leaf.castShadow = true; fan.add(leaf);
    const ribs = new Batch(); for (let i = 0; i <= N; i++) { const a = Math.PI * (0.08 + 0.84 * i / N); ribs.box(wood, 0.05, Rr * 0.9, 0.05, Math.cos(a) * Rr * 0.45, Math.sin(a) * Rr * 0.45 + 0.05, 0.02, { rz: a - Math.PI / 2, r: 0.01 }); }
    ribs.cyl(wood, 0.1, 0.1, 0.12, 0, 0.05, 0, { rx: Math.PI / 2, seg: 12 }); ribs.done(fan);
  }
  // 1: the motor (axis +z) and 2: the blades
  const motor = new THREE.Group(); g.add(motor);
  { const mb = new Batch(); mb.cyl(steel, 0.42, 0.42, 0.85, 0, 0, 0, { rx: Math.PI / 2, seg: 28 }); mb.cyl(dark, 0.3, 0.42, 0.14, 0, 0, -0.49, { rx: Math.PI / 2, seg: 28 });
    for (const z of [-0.26, 0, 0.26]) mb.add(copper, new THREE.TorusGeometry(0.43, 0.06, 8, 28), 0, 0, z);
    mb.cyl(steel, 0.06, 0.06, 0.4, 0, 0, 0.6, { rx: Math.PI / 2, seg: 10 }); mb.cyl(dark, 0.12, 0.17, 0.5, 0, -0.48, 0, { seg: 14 });
    mb.done(motor); motor.position.set(0, 0.62, -0.15); }
  const blades = new THREE.Group(); g.add(blades); blades.position.set(0, 0.62, 0.62);
  { const bb = new Batch(); bb.cyl(steel, 0.13, 0.13, 0.16, 0, 0, 0, { rx: Math.PI / 2, seg: 16 });
    const bladeGeo = () => { const sh = new THREE.Shape(); sh.moveTo(0.08, -0.06); sh.quadraticCurveTo(0.45, -0.28, 0.78, -0.12); sh.quadraticCurveTo(0.86, 0.05, 0.7, 0.14); sh.quadraticCurveTo(0.4, 0.16, 0.08, 0.06); return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 }); };
    for (let i = 0; i < 3; i++) bb.add(red, bladeGeo(), 0, 0, -0.025, 0, 0.35, i * Math.PI * 2 / 3);
    bb.done(blades); }
  // 3: the heating coil (a helix of nichrome wire in a ring cage), glows with heat
  const coil = new THREE.Group(); g.add(coil); coil.position.set(0, 0.62, 1.0);
  const hot = new THREE.MeshStandardMaterial({ color: '#6b4a3a', metalness: 0.6, roughness: 0.35, emissive: '#ff5a10', emissiveIntensity: 0 });
  { const pts = []; for (let i = 0; i <= 260; i++) { const a = i / 260 * Math.PI * 2 * 9; pts.push(v3(Math.cos(a) * 0.48, Math.sin(a) * 0.48, -0.32 + 0.64 * i / 260)); }
    const helix = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 520, 0.035, 6), hot); helix.castShadow = true; coil.add(helix);
    const cb = new Batch(); for (const z of [-0.36, 0.36]) cb.add(dark, new THREE.TorusGeometry(0.55, 0.04, 6, 30), 0, 0, z);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; cb.box(dark, 0.05, 0.05, 0.76, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0, { r: 0.01 }); }
    cb.done(coil); }
  // 4: the shell (a lathe round the +z axis: body, a taper, the nozzle) whole, or cut away (half, seen inside)
  const prof = [[0.0, -0.95], [0.5, -0.92], [0.78, -0.75], [0.86, -0.4], [0.88, 0.2], [0.86, 0.9], [0.8, 1.35], [0.56, 1.75], [0.5, 2.05]].map(([r, z]) => new THREE.Vector2(r, z));
  const shellMat = new THREE.MeshPhysicalMaterial({ color: '#ff3f8e', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
  const mkShell = (phi) => { const lg = new THREE.LatheGeometry(prof, 48, Math.PI / 2, phi); lg.rotateX(Math.PI / 2); const m = new THREE.Mesh(lg, shellMat); m.castShadow = true; m.position.set(0, 0.62, 0); return m; };
  const shell = mkShell(Math.PI * 2), shellCut = mkShell(Math.PI * 1.1); g.add(shell); g.add(shellCut);
  shellCut.rotation.z = Math.PI * 1.45;   // the open side toward the camera's side (set per shot)
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.75, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#25d1c4', roughness: 0.28, clearcoat: 0.8, side: THREE.DoubleSide }));
  nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, 0.62, 2.35); nozzle.castShadow = true; g.add(nozzle);
  const grill = new THREE.Mesh(new THREE.CircleGeometry(0.86, 32), new THREE.MeshStandardMaterial({ color: '#1c1f24', metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide })); grill.position.set(0, 0.62, -0.93); g.add(grill);
  // 5: the thermal cut-off: a green disc with a lamp, behind the coil on the top
  const cutoff = new THREE.Group(); g.add(cutoff); cutoff.position.set(0, 0.62, 1.5);
  const led = new THREE.MeshStandardMaterial({ color: '#30ff60', emissive: '#30ff60', emissiveIntensity: 1.2 });
  { const cb = new Batch(); cb.cyl(paint('#3fcf6a', { roughness: 0.4 }), 0.4, 0.4, 0.16, 0, 0, 0, { rx: Math.PI / 2, seg: 28 }); cb.cyl(paint('#f2f2f2', { roughness: 0.3 }), 0.25, 0.25, 0.18, 0, 0, 0.02, { rx: Math.PI / 2, seg: 20 }); cb.done(cutoff);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), led); l.position.set(0, 0.28, 0.1); cutoff.add(l); }
  const glow = new THREE.PointLight('#ff6a20', 0, 9, 2); glow.position.set(0, 0.62, 1.0); g.add(glow);
  g.parts = { handle, fan, motor, blades, coil, shell, shellCut, nozzle, grill, cutoff, cord };
  g.set = (o = {}) => {
    fan.visible = !!o.fan; motor.visible = !!o.motor; blades.visible = !!o.blades; coil.visible = !!o.coil;
    shell.visible = !!o.shell && !o.cut; shellCut.visible = !!o.shell && !!o.cut; grill.visible = !!o.shell; nozzle.visible = !!o.nozzle; cutoff.visible = !!o.cutoff;
    cord.visible = !!(o.motor || o.cord);
    blades.rotation.z = o.spin || 0;
    const h = clamp(o.heat || 0, 0, 2);
    hot.emissiveIntensity = h * 2.2; hot.emissive.setHSL(lerp(0.0, 0.08, clamp(h)), 1, 0.5);
    glow.intensity = coil.visible ? h * 6 : 0;
    led.emissive.set(o.led === 'red' ? '#ff2020' : '#30ff60'); led.color.copy(led.emissive); led.emissiveIntensity = o.led === 'off' ? 0 : 1.6;
      // pieces sliding on (0..1: 1 = home)
    const sl = (obj, home, k, from) => { obj.position.copy(home).addScaledVector(from, (1 - clamp(k)) ** 2); obj.scale.setScalar(lerp(0.85, 1, clamp(k))); };
    if (o.motorIn !== undefined) sl(motor, v3(0, 0.62, -0.15), o.motorIn, v3(0, 2.2, 0));
    if (o.bladesIn !== undefined) sl(blades, v3(0, 0.62, 0.62), o.bladesIn, v3(0, 0, 2.2));
    if (o.coilIn !== undefined) sl(coil, v3(0, 0.62, 1.0), o.coilIn, v3(0, 2.0, 0.6));
    if (o.shellIn !== undefined) { const k = clamp(o.shellIn); for (const s of [shell, shellCut, grill]) s.scale.setScalar(lerp(1.35, 1, k)); shellMat.opacity = k; shellMat.transparent = k < 0.999; shellMat.depthWrite = k > 0.5; }
    if (o.nozzleIn !== undefined) sl(nozzle, v3(0, 0.62, 2.35), o.nozzleIn, v3(0, 0, 2.5));
    if (o.cutoffIn !== undefined) sl(cutoff, v3(0, 0.62, 1.5), o.cutoffIn, v3(0, 2.0, 0));
  };
  g.tip = () => g.localToWorld(v3(0, 0.62, nozzle.visible ? 2.75 : coil.visible ? 1.4 : blades.visible ? 0.8 : 0.3));
  g.coilWorld = () => g.localToWorld(v3(0, 0.62, 1.0));
  return g;
}

// ---------------- streaks: wind / hot air ----------------
// list: [{ t0, from: Vector3, dir: Vector3 (unit), speed, len, width, dur, color, alpha, wob }]
export function streaks(scene, n = 160) {
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0.5, 0, 0);
  // a soft tapered sliver: bright head, fading tail
  const mat = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uC: { value: new THREE.Color(c) }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vUv; void main(){ float across = 1.0 - pow(max(0.0001, abs(vUv.y - 0.5) * 2.0), 1.6); float along = pow(max(0.0001, vUv.x), 1.4) * smoothstep(1.0, 0.86, vUv.x); gl_FragColor = vec4(uC * uA * across * along, 1.0); }' });
  const pool = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, mat('#ffffff')); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; m.userData.noAO = true; scene.add(m); return m; });
  const X = v3(), Y = v3(), Z = v3(), P = v3(), M = new THREE.Matrix4();
  return {
    pool,
    set(t, list, cam) {
      let k = 0;
      for (const s of list) {
        const age = t - s.t0, u = age / s.dur; if (u < 0 || u > 1 || k >= n) continue;
        const m = pool[k++]; m.visible = true;
        P.copy(s.from).addScaledVector(s.dir, (s.speed || 12) * age);
        if (s.wob) P.y += Math.sin(age * 9 + s.t0 * 13) * s.wob;
        X.copy(s.dir).normalize(); Z.copy(cam).sub(P); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X).normalize();
        const len = (s.len || 2) * Math.min(1, age * 6), w = s.width || 0.06;
        M.makeBasis(X.clone().multiplyScalar(len), Y.clone().multiplyScalar(w), Z); M.setPosition(P.x - X.x * len, P.y - X.y * len, P.z - X.z * len);
        m.matrixAutoUpdate = false; m.matrix.copy(M); m.matrixWorldNeedsUpdate = true;
        m.material.uniforms.uC.value.set(s.color || '#ffffff');
        m.material.uniforms.uA.value = (s.alpha ?? 1) * Math.min(1, u * 8) * (1 - smooth(0.6, 1, u));
      }
      for (; k < n; k++) pool[k].visible = false;
    },
  };
}

// ---------------- drips: water drops ----------------
// list: [{ t0, pos, vel, dur }] (gravity applies)
export function drips(scene, n = 120) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', roughness: 0.05, transmission: 0.0, clearcoat: 1, emissive: '#3aa0d0', emissiveIntensity: 0.25 }), n);
  im.frustumCulled = false; scene.add(im); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sx = v3(), P = v3();
  return {
    im,
    set(t, list) {
      let k = 0;
      for (const d of list) {
        const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
        P.copy(d.pos).addScaledVector(d.vel || v3(0, 0, 0), a); P.y -= 0.5 * 32 * a * a;
        if (P.y < 0.05) continue;
        const st = 1 + Math.min(2.2, 32 * a * 0.05); Sx.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
        M.compose(P, Q, Sx); im.setMatrixAt(k++, M);
      }
      im.count = k; im.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------------- flames: a small cartoon fire ----------------
export function flames(scene, o = {}) {
  const g = new THREE.Group(); scene.add(g); const r = rng(o.seed || 5), tongues = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.03 + r() * 0.08, 1, 0.55).multiplyScalar(2.4), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.2, 10, 1, true), m); c.userData = { a: r() * 6.3, rr: r() * 0.3, h: 0.7 + r() * 0.8, ph: r() * 10 }; c.userData.noAO = true; g.add(c); tongues.push(c);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2a0').multiplyScalar(2.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(core);
  const light = new THREE.PointLight('#ff7a2a', 0, 14, 2); g.add(light);
  g.set = (t, amt, pos, size = 1) => {
    g.visible = amt > 0.01; if (!g.visible) { light.intensity = 0; return; }
    g.position.copy(pos); g.scale.setScalar(size * (0.4 + 0.6 * amt));
    for (const c of tongues) { const d = c.userData, f = 0.75 + 0.35 * noise1(t * 7 + d.ph); c.position.set(Math.cos(d.a) * d.rr, 0.45 * d.h * f, Math.sin(d.a) * d.rr); c.scale.set(1, d.h * f, 1); c.rotation.z = 0.15 * noise1(t * 5 + d.ph * 3); c.material.opacity = 0.85 * amt; }
    core.scale.setScalar(0.8 + 0.25 * noise1(t * 11)); core.material.opacity = amt;
    light.intensity = 40 * amt * (0.8 + 0.3 * noise1(t * 9)); light.position.set(0, 0.6, 0);
  };
  return g;
}
