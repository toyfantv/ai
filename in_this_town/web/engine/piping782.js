// ep782 (OddTilt remake "How you invented the piping bag!"): the bakery, the pastries, the piping bag in stages, the cream.
//   loadBakery()        the Animal Crossing furniture (acnh.js props: git-ignored, exported by video-farm tools/acvillager.py) + Bob
//   bakery(scene)       a pastel bakery kitchen: tiled floor, teal wainscot, a window on the sky plates, the ACNH kitchen unit,
//                       counters with a stand mixer, cakes, cupcakes, bread; the work island (code-built, its top at CT)
//   trays(scene)        the donut tray (holes to fill) and the bun tray; hole(i) / bun(i) world points
//   bag()               the piping bag: cloth cone, metal tip, ridged star tip, the burst (torn), the stronger blue fabric,
//                       the orange screw-on coupler, the gold tip.  bag.set({ fabric, tip, coupler, squeeze, bulge, torn, spin })
//                       local frame: the grip at the origin, the tip down -y; bag.nozzle() = the opening in world space
//   cream(scene)        fills (domes in the donut holes), blobs (ballistic, then splats), the stream, ridged swirls on the buns
// Everything is a pure function of t (set per frame).
import * as THREE from 'three';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp, lerp, smooth } from './core.js';
import { loadProp, loadVillagers } from './acnh.js';

export const CT = 3.0;            // the island's top
export const UNIT = 4.4;          // scene units per ACNH villager height (the ACNH counter is then 3.07 tall: counter height)
export const WALL = -9.6;         // the back wall
export const ISL = { x0: -5.2, x1: 6.6, z0: -1.55, z1: 1.55 };

const AC = ['ftr_kitchen_system', 'ftr_counter', 'ftr_standmixer', 'ftr_breadbasket_sweet', 'ftr_cupcake_plain', 'ftr_cupcake_fruits',
  'ftr_birthday_cake', 'ftr_kitchenware', 'ftr_mom_cake', 'ftr_kitchen_oven', 'ftr_hanging_shelf_ceiling'];
const P = {};
export async function loadBakery() {
  for (const id of AC) P[id] = id;
  await loadVillagers(['bob']);
}
async function prop(id, x, y, z, ry = 0, unit = UNIT) {
  const m = await loadProp(id, { unit }); m.position.set(x, y, z); m.rotation.y = ry;
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}
const tex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };

// ---------------- the room ----------------
export async function bakery(scene) {
  const g = new THREE.Group(); scene.add(g);
  const R = rng(11);
  // floor: cream and mint checker tiles
  const ft = tex(512, 512, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#f4ead8' : '#bfe3d6'; x.fillRect(i * 128, j * 128, 128, 128);
    for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(120,100,80,${0.03 + R() * 0.04})`; x.fillRect(i * 128 + R() * 126, j * 128 + R() * 126, 2, 2); } }
    x.fillStyle = '#d9cdb8'; for (let p = 0; p <= 512; p += 128) { x.fillRect(p - 1, 0, 3, 512); x.fillRect(0, p - 1, 512, 3); } }, [12, 12]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  // back wall: teal wainscot with a white rail, cream plaster above, a window (x -1..4.4, y 6.4..11.4) onto the sky plates
  const plaster = surf('stucco', '#f6eee0'), teal = paint('#79bdb4', { roughness: 0.55 }), rail = paint('#ffffff', { roughness: 0.4 }), frame = paint('#ffffff', { roughness: 0.35 });
  const wb = new Batch();
  const WX0 = -1.0, WX1 = 4.4, WY0 = 6.4, WY1 = 11.4, TOP = 16;
  wb.box(plaster, 32, TOP - WY1, 0.6, 0, (TOP + WY1) / 2, WALL, { r: 0.02 });          // above the window
  wb.box(plaster, WX0 + 16, WY1 - 4.4, 0.6, (-16 + WX0) / 2, (WY1 + 4.4) / 2, WALL, { r: 0.02 });
  wb.box(plaster, 16 - WX1, WY1 - 4.4, 0.6, (16 + WX1) / 2, (WY1 + 4.4) / 2, WALL, { r: 0.02 });
  wb.box(plaster, WX1 - WX0, WY0 - 4.4, 0.6, (WX0 + WX1) / 2, (WY0 + 4.4) / 2, WALL, { r: 0.02 });
  wb.box(teal, 32, 4.4, 0.7, 0, 2.2, WALL + 0.05, { r: 0.04 });
  wb.box(rail, 32, 0.25, 0.9, 0, 4.45, WALL + 0.05, { r: 0.08 });
  // the window frame, mullions, a sill with a pot
  wb.box(frame, WX1 - WX0 + 0.5, 0.3, 0.9, (WX0 + WX1) / 2, WY0 - 0.1, WALL + 0.25, { r: 0.08 });
  wb.box(frame, WX1 - WX0 + 0.5, 0.3, 0.8, (WX0 + WX1) / 2, WY1 + 0.1, WALL + 0.2, { r: 0.08 });
  for (const x of [WX0 - 0.1, (WX0 + WX1) / 2, WX1 + 0.1]) wb.box(frame, 0.26, WY1 - WY0, 0.7, x, (WY0 + WY1) / 2, WALL + 0.15, { r: 0.06 });
  wb.box(frame, WX1 - WX0, 0.18, 0.5, (WX0 + WX1) / 2, (WY0 + WY1) / 2 + 0.6, WALL + 0.1, { r: 0.05 });
  // side walls (left plaster with teal wainscot; right is off camera, a short return)
  wb.box(plaster, 0.6, TOP, 26, -16, TOP / 2, WALL + 13, { r: 0.02 }); wb.box(teal, 0.7, 4.4, 26, -15.95, 2.2, WALL + 13, { r: 0.04 });
  wb.box(rail, 0.9, 0.25, 26, -15.95, 4.45, WALL + 13, { r: 0.08 });
  wb.box(plaster, 0.6, TOP, 26, 16, TOP / 2, WALL + 13, { r: 0.02 }); wb.box(teal, 0.7, 4.4, 26, 15.95, 2.2, WALL + 13, { r: 0.04 });
  // open shelves on the left of the back wall with white jars (the reference's shelves)
  const wood = paint('#e8dccb', { roughness: 0.6 }), jar = paint('#fbfaf7', { roughness: 0.3 }), lid = paint('#d7c7b0', { roughness: 0.5 });
  for (const y of [7.0, 9.6]) { wb.box(wood, 7.4, 0.22, 1.4, -10.4, y, WALL + 0.85, { r: 0.05 });
    for (let k = 0; k < 5; k++) { const h = 0.9 + R() * 0.8, r = 0.32 + R() * 0.15, x = -13.4 + k * 1.5; wb.cyl(jar, r * 0.85, r, h, x, y + 0.11 + h / 2, WALL + 0.85, { seg: 20 }); wb.cyl(lid, r * 0.55, r * 0.6, 0.18, x, y + 0.11 + h + 0.09, WALL + 0.85, { seg: 16 }); } }
  // a pendant lamp over the island
  wb.cyl(paint('#333333'), 0.03, 0.03, 4, 0.6, 14, 0, { seg: 6 });
  wb.done(g);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.9, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#f1c64a', roughness: 0.45, side: THREE.DoubleSide }));
  shade.position.set(0.6, 11.8, 0); shade.castShadow = true; g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffe2a0', emissiveIntensity: 2.2 }));
  bulb.position.set(0.6, 11.45, 0); g.add(bulb);
  // the work island: a butcher-block top on a mint cabinet with a white toe kick
  const ib = new Batch(), block = paint('#d9a86c', { roughness: 0.55 }), cab = paint('#9fd3c7', { roughness: 0.5 }), toe = paint('#ffffff', { roughness: 0.5 }), knob = paint('#c9a24a', { metalness: 0.8, roughness: 0.3 });
  const { x0, x1, z0, z1 } = ISL, cx = (x0 + x1) / 2, w = x1 - x0, d = z1 - z0;
  ib.box(block, w, 0.34, d, cx, CT - 0.17, 0, { r: 0.08 });
  ib.box(cab, w - 0.5, CT - 0.74, d - 0.5, cx, 0.2 + (CT - 0.74) / 2 + 0.2, 0, { r: 0.06 });
  ib.box(toe, w - 0.8, 0.4, d - 0.8, cx, 0.2, 0, { r: 0.04 });
  for (let k = 0; k < 4; k++) { const x = x0 + 0.6 + (w - 1.2) * (k + 0.5) / 4; ib.box(paint('#8cc6b9', { roughness: 0.5 }), (w - 1.6) / 4, CT - 1.4, 0.08, x, 0.6 + (CT - 1.4) / 2 + 0.1, z1 - 0.24, { r: 0.04 }); ib.box(knob, 0.5, 0.1, 0.12, x, CT - 0.75, z1 - 0.16, { r: 0.04 }); }
  const island = ib.done(); g.add(island);
  // the Animal Crossing furniture: the kitchen unit (sink, hob, cupboards) left of the window, counters right of it
  const ks = await prop('ftr_kitchen_system', -4.2, 0, WALL + 0.3 + 0.711 * UNIT / 2); g.add(ks);
  const c1 = await prop('ftr_counter', 2.0, 0, WALL + 0.3 + 0.635 * UNIT / 2); g.add(c1);
  const c2 = await prop('ftr_counter', 9.2, 0, WALL + 0.3 + 0.635 * UNIT / 2); g.add(c2);
  const ov = await prop('ftr_kitchen_oven', 14.4 - 0.745 * UNIT / 2, 0, WALL + 0.3 + 0.715 * UNIT / 2); g.add(ov);
  const top = 0.698 * UNIT, cz = WALL + 0.3 + 0.635 * UNIT / 2;
  g.add(await prop('ftr_standmixer', 0.2, top, cz - 0.1, 0.3));
  g.add(await prop('ftr_birthday_cake', 3.5, top, cz, 0.4));
  g.add(await prop('ftr_cupcake_fruits', 7.4, top, cz + 0.2, 0));
  g.add(await prop('ftr_mom_cake', 9.4, top, cz, -0.3));
  g.add(await prop('ftr_breadbasket_sweet', 11.5, top, cz - 0.1, 0.2));
  g.add(await prop('ftr_hanging_shelf_ceiling', -10.4, 11.3, WALL + 1.2, 0, 3.4));
  // on the island's far end: kitchenware and plain cupcakes (props, out of the hands' way)
  g.add(await prop('ftr_kitchenware', 5.6, CT, -0.6, -0.4, 3.4));
  g.add(await prop('ftr_cupcake_plain', -4.3, CT, -0.8, 0.3, 3.4));
  return { group: g, island, window: { x0: WX0, x1: WX1, y0: WY0, y1: WY1 } };
}

// ---------------- pastries ----------------
const doughMat = () => new THREE.MeshStandardMaterial({ color: '#e0a868', roughness: 0.62 });
export const DONUT = { R: 0.44, r: 0.2 };
export function trays(scene) {
  const g = new THREE.Group(); scene.add(g);
  const tb = new Batch(), steel = paint('#5b6068', { metalness: 0.55, roughness: 0.45 }), rim = paint('#6c727b', { metalness: 0.6, roughness: 0.4 });
  const mk = (cx, cz, w, d) => { tb.box(steel, w, 0.08, d, cx, CT + 0.04, cz, { r: 0.03 }); for (const s of [-1, 1]) { tb.box(rim, w, 0.14, 0.08, cx, CT + 0.1, cz + s * (d / 2 - 0.04), { r: 0.03 }); tb.box(rim, 0.08, 0.14, d, cx + s * (w / 2 - 0.04), CT + 0.1, cz, { r: 0.03 }); } };
  const DT = { x: -1.55, z: 0.1 }, BT = { x: 3.15, z: 0.1 };
  mk(DT.x, DT.z, 4.3, 2.9); mk(BT.x, BT.z, 4.3, 2.9);
  tb.done(g);
  const TOPY = CT + 0.08;
  // donuts: glazed rings (a lighter top crust ring)
  const dm = doughMat(), glaze = new THREE.MeshStandardMaterial({ color: '#f0c182', roughness: 0.35 });
  const holes = [], buns = [];
  const dg = new THREE.TorusGeometry(DONUT.R, DONUT.r, 18, 40); dg.rotateX(Math.PI / 2);
  { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) p.setY(i, y * 0.75); } dg.computeVertexNormals(); }
  const xs = [-1.32, 0, 1.32], zs = [0.66, -0.64];
  for (const z of zs) for (const x of xs) {
    const m = new THREE.Mesh(dg, dm); m.position.set(DT.x + x, TOPY + DONUT.r * 0.75, DT.z + z); m.castShadow = m.receiveShadow = true; m.rotation.y = holes.length * 1.3; g.add(m);
    holes.push(v3(DT.x + x, TOPY, DT.z + z));
  }
  // buns: soft domes
  const bp = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI / 2; bp.push(new THREE.Vector2(Math.cos(a) * 0.58 + 0.0001, Math.sin(a) * 0.42 * (1 + 0.1 * Math.cos(a)))); }
  bp.unshift(new THREE.Vector2(0.0001, 0)); bp[1] = new THREE.Vector2(0.56, 0);
  const bg = new THREE.LatheGeometry(bp.slice().sort((a, b) => a.y - b.y || b.x - a.x), 36);
  const bm = new THREE.MeshStandardMaterial({ color: '#dc9a55', roughness: 0.55 });
  for (const z of zs) for (const x of xs) {
    const m = new THREE.Mesh(bg, bm); m.position.set(BT.x + x, TOPY, BT.z + z); m.castShadow = m.receiveShadow = true; g.add(m);
    buns.push(v3(BT.x + x, TOPY + 0.44, BT.z + z));
  }
  // a mixing bowl of cream (the left end of the island)
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.0001, 0], [0.5, 0], [0.75, 0.15], [0.9, 0.55], [0.95, 0.62], [0.88, 0.62], [0.82, 0.55], [0.68, 0.2], [0.0001, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 36),
    new THREE.MeshStandardMaterial({ color: '#f2a7b8', roughness: 0.3, side: THREE.DoubleSide }));
  bowl.position.set(-4.35, CT, 0.55); bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
  const cr = new THREE.Mesh(new THREE.SphereGeometry(0.8, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), creamMat()); cr.scale.set(1, 0.38, 1); cr.position.set(-4.35, CT + 0.42, 0.55); g.add(cr);
  return { group: g, holes, buns, topY: TOPY, donutTop: TOPY + DONUT.r * 1.75, bowl: v3(-4.35, CT + 0.6, 0.55), DT, BT };
}

let _cream;
export function creamMat() {
  return _cream || (_cream = new THREE.MeshPhysicalMaterial({ color: '#fff8ee', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.3, sheenColor: new THREE.Color('#ffffff'), emissive: '#fff4e2', emissiveIntensity: 0.06 }));
}

// ---------------- the piping bag ----------------
const BAGLEN = 1.55, BAGR = 0.5;
export function bag() {
  const g = new THREE.Group();
  // cloth: a canvas weave; nylon: blue, glossy
  const cloth = new THREE.MeshStandardMaterial({ map: tex(256, 256, (x) => { x.fillStyle = '#f3ede2'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 4) { x.fillStyle = 'rgba(160,140,110,0.18)'; x.fillRect(i, 0, 1, 256); x.fillRect(0, i, 256, 1); } x.fillStyle = 'rgba(150,120,90,0.35)'; x.fillRect(0, 120, 256, 3); }, [3, 2]), roughness: 0.92, side: THREE.DoubleSide });
  const nylon = new THREE.MeshPhysicalMaterial({ color: '#3d86e8', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const seam = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ff3010', emissiveIntensity: 0 });
  // the cone (lathe about y): top cuff at y 0.35, the open end at y -BAGLEN; the twisted tail above the cuff
  const prof = []; for (let i = 0; i <= 24; i++) { const u = i / 24, y = 0.35 - u * (BAGLEN + 0.35); prof.push(new THREE.Vector2(lerp(BAGR, 0.085, Math.pow(u, 0.85)), y)); }
  const mkCone = (mat) => { const geo = new THREE.LatheGeometry(prof, 40); geo.userData.base = geo.attributes.position.array.slice(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; };
  const cone = mkCone(cloth), coneB = mkCone(nylon); g.add(cone); g.add(coneB);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.75, 24, 4, true), cloth); tail.position.y = 0.72; tail.castShadow = true; g.add(tail);
  const tailB = new THREE.Mesh(tail.geometry, nylon); tailB.position.y = 0.72; g.add(tailB);
  const twist = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 8, 16), paint('#c9b9a2', { roughness: 0.8 })); twist.position.y = 1.08; twist.rotation.x = Math.PI / 2; g.add(twist);
  // the torn bag: the cone split into six petals splayed out, with frayed ends
  const torn = new THREE.Group(); g.add(torn);
  for (let k = 0; k < 6; k++) { const pg = new THREE.LatheGeometry(prof.slice(0, 13), 6, k * Math.PI / 3 + 0.12, Math.PI / 3 - 0.24); const p = new THREE.Mesh(pg, cloth); p.castShadow = true; const piv = new THREE.Group(); piv.add(p); piv.userData.a = k * Math.PI / 3 + Math.PI / 6; torn.add(piv); }
  // tips (all at the cone's end, pointing -y)
  const steel = new THREE.MeshPhysicalMaterial({ color: '#c9ced6', metalness: 1, roughness: 0.22 });
  const gold = new THREE.MeshPhysicalMaterial({ color: '#f2c14e', metalness: 1, roughness: 0.25 });
  const END = -BAGLEN;
  const metal = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.06, 0.42, 28, 1, true), steel); metal.position.y = END - 0.08; metal.castShadow = true; g.add(metal);
  const starGeo = (teeth, r0, r1, h, depth) => { const geo = new THREE.CylinderGeometry(r0, r1, h, teeth * 4, 6, true); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), k = clamp((h / 2 - y) / h); const r = Math.hypot(x, z) * (1 - depth * k * (0.5 + 0.5 * Math.cos(a * teeth))); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); }
    geo.computeVertexNormals(); return geo; };
  const star = new THREE.Mesh(starGeo(8, 0.16, 0.09, 0.46, 0.35), steel); star.position.y = END - 0.1; star.castShadow = true; g.add(star);
  const goldTip = new THREE.Mesh(starGeo(6, 0.17, 0.11, 0.4, 0.45), gold); goldTip.castShadow = true; g.add(goldTip);
  // the coupler: an orange threaded ring (screws on over the tip)
  const coupler = new THREE.Group(); g.add(coupler);
  { const cb = new Batch(), org = paint('#ff7a3d', { roughness: 0.35 }), org2 = paint('#e65a24', { roughness: 0.4 });
    cb.cyl(org, 0.21, 0.21, 0.24, 0, 0, 0, { seg: 28 }); for (let k = 0; k < 3; k++) cb.add(org2, new THREE.TorusGeometry(0.215, 0.025, 6, 28), 0, -0.08 + k * 0.08, 0, 0, Math.PI / 2);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; cb.box(org2, 0.05, 0.2, 0.06, Math.cos(a) * 0.215, 0, Math.sin(a) * 0.215, { ry: -a, r: 0.015 }); }
    cb.done(coupler); }
  const base = cone.geometry.userData.base;
  g.parts = { cone, coneB, tail, tailB, torn, metal, star, goldTip, coupler, seam };
  let st = {};
  g.set = (o = {}) => {
    st = o;
    const blue = o.fabric === 'blue', isTorn = !!o.torn;
    cone.visible = !blue && !isTorn; tail.visible = !blue && !isTorn; coneB.visible = blue && !isTorn; tailB.visible = blue && !isTorn; torn.visible = isTorn;
    twist.visible = !isTorn;
    // squeeze: the top pinched, the middle bulging (bulge > 1 = too hard)
    for (const m of [cone, coneB]) { if (!m.visible) continue; const p = m.geometry.attributes.position, b = m.geometry.userData.base;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], u = clamp((0.35 - y) / (BAGLEN + 0.35));
        const k = 1 - (o.squeeze || 0) * 0.22 * Math.exp(-((u - 0.12) ** 2) / 0.01) + (o.bulge || 0) * 0.95 * Math.sin(Math.PI * clamp((u - 0.08) / 0.75)) ** 1.5 * (u < 0.83 ? 1 : 0);
        const wob = o.wobble ? 1 + o.wobble * 0.04 * Math.sin(y * 9 + (o.t || 0) * 30) : 1;
        p.setXYZ(i, x * k * wob, y, z * k * wob); }
      p.needsUpdate = true; m.geometry.computeVertexNormals(); }
    void base;
    if (isTorn) torn.children.forEach((piv, k) => { const a = piv.userData.a, s = o.tornOpen ?? 1; piv.rotation.set(0, 0, 0); piv.rotateOnAxis(v3(Math.cos(a), 0, -Math.sin(a)), -(0.5 + 0.18 * (k % 2)) * s); });
    const tip = o.tip || 'none';
    metal.visible = tip === 'metal' && !isTorn; star.visible = tip === 'star' && !isTorn; goldTip.visible = tip === 'gold' && !isTorn;
    coupler.visible = !!o.coupler && !isTorn;
    // tips slide on (in: 0..1)
    const slide = (m, home, k) => { m.position.y = home - 1.1 * (1 - clamp(k ?? 1)) ** 2; m.rotation.y = (o.spin || 0); };
    slide(metal, END - 0.08, o.tipIn); slide(star, END - 0.1, o.tipIn);
    coupler.position.y = END + 0.06 - 0.9 * (1 - clamp(o.couplerIn ?? 1)) ** 2; coupler.rotation.y = o.couplerSpin || 0;
    goldTip.position.y = (o.coupler ? END - 0.2 : END - 0.1) - 1.1 * (1 - clamp(o.tipIn ?? 1)) ** 2; goldTip.rotation.y = o.spin || 0;
    if (tip === 'star' && o.coupler) star.position.y -= 0.12;
  };
  // the opening, world space (the end of whichever tip is on)
  g.nozzle = () => { const tip = st.tip || 'none'; const y = tip === 'metal' ? END - 0.3 : tip === 'star' ? END - 0.33 - (st.coupler ? 0.12 : 0) : tip === 'gold' ? (st.coupler ? END - 0.4 : END - 0.3) : END; return g.localToWorld(v3(0, y, 0)); };
  g.axis = () => g.localToWorld(v3(0, -1, 0)).sub(g.localToWorld(v3(0, 0, 0))).normalize();
  g.END = END;
  return g;
}

// ---------------- cream ----------------
// fills: [{ at: hole point, k: 0..1 }]  (a dome rising out of the hole, overflowing a little at k 1)
// blobs: [{ t0, from, to, dur, size, up (arc height), n (surface normal) }]  in flight: a stretched drop; landed: a splat
// stream: { from, to, r, ridged } or null
// swirls: [{ at: bun top, k: 0..1, ridged, turns, h, r, seed }]
export function cream(scene, nFill = 6, nBlob = 90, nSwirl = 8) {
  const g = new THREE.Group(); scene.add(g);
  const M = creamMat();
  // a fill: lathe dome, base radius 1 at y 0, height 1 (scaled per hole)
  const fp = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; fp.push(new THREE.Vector2(Math.cos(a) + 0.0001, Math.sin(a))); }
  const fillGeo = new THREE.LatheGeometry(fp.reverse().map((p) => new THREE.Vector2(p.x, p.y)), 28);
  const fills = Array.from({ length: nFill }, () => { const m = new THREE.Mesh(fillGeo, M); m.castShadow = true; m.visible = false; g.add(m); return m; });
  // blobs: a sphere (flight: stretched along the velocity; landed: a flat splat with a lumpy rim)
  const bgeo = new THREE.SphereGeometry(1, 20, 14);
  const sgeo = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  { const p = sgeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), r = 1 + 0.16 * Math.sin(a * 5) + 0.08 * Math.sin(a * 9 + 1); p.setXYZ(i, x * r, y, z * r); } sgeo.computeVertexNormals(); }
  const blobs = Array.from({ length: nBlob }, () => { const fly = new THREE.Mesh(bgeo, M), splat = new THREE.Mesh(sgeo, M); fly.castShadow = splat.castShadow = true; fly.visible = splat.visible = false; g.add(fly); g.add(splat); return { fly, splat }; });
  // the stream: a cylinder (ridged or round)
  const strR = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), strS = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true);
  { const p = strS.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = 1 - 0.28 * (0.5 + 0.5 * Math.cos(a * 8)); p.setXYZ(i, Math.cos(a) * r, p.getY(i), Math.sin(a) * r); } strS.computeVertexNormals(); }
  const stream = new THREE.Mesh(strR, M); stream.castShadow = true; stream.visible = false; g.add(stream);
  // swirls: a ridged tube along a conical helix, revealed segment by segment
  const swirlGeo = (ridged, turns, h, r0, seed) => {
    const N = 220, RS = 24, pos = [], nor = [], idx = [];
    const path = (u) => { const a = u * turns * Math.PI * 2 + seed, rr = r0 * (1 - u) ** 0.7 + 0.015, y = h * u; return v3(Math.cos(a) * rr, y + 0.12 * (1 - u) * 0, Math.sin(a) * rr); };
    const tr = (u) => lerp(0.27, 0.06, u ** 1.2) * (r0 / 0.4);
    for (let i = 0; i <= N; i++) {
      const u = i / N, c = path(u), d = path(Math.min(1, u + 1 / N)).sub(path(Math.max(0, u - 1 / N))).normalize();
      const up = v3(0, 1, 0), nx = up.clone().cross(d).normalize(); if (nx.lengthSq() < 1e-6) nx.set(1, 0, 0); const ny = d.clone().cross(nx).normalize();
      for (let j = 0; j <= RS; j++) { const a = j / RS * Math.PI * 2, rr = tr(u) * (ridged ? 1 - 0.22 * (0.5 + 0.5 * Math.cos(a * 8)) : 1) * (u > 0.97 ? Math.max(0.05, (1 - u) / 0.03) : 1);
        const o = nx.clone().multiplyScalar(Math.cos(a)).addScaledVector(ny, Math.sin(a));
        pos.push(c.x + o.x * rr, Math.max(c.y + o.y * rr, 0.0), c.z + o.z * rr); nor.push(o.x, o.y, o.z); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < RS; j++) { const a = i * (RS + 1) + j, b = a + RS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    geo.computeVertexNormals(); geo.userData = { N, RS, end: (k) => path(k) }; return geo;
  };
  const swirls = Array.from({ length: nSwirl }, () => { const m = new THREE.Mesh(undefined, M); m.castShadow = true; m.visible = false; g.add(m); return m; });
  const geoCache = new Map();
  const Q = new THREE.Quaternion(), Y = v3(0, 1, 0);
  return {
    group: g,
    set(t, { fill = [], blob = [], str = null, swirl = [] }) {
      fills.forEach((m, i) => { const f = fill[i]; m.visible = !!f && f.k > 0.01; if (!m.visible) return; const k = clamp(f.k, 0, 1.3);
        m.position.copy(f.at); m.scale.set(0.24 + 0.1 * smooth(0.7, 1.2, k), 0.04 + (f.h || 0.46) * k, 0.24 + 0.1 * smooth(0.7, 1.2, k)); });
      let bi = 0;
      for (const b of blob) {
        if (bi >= blobs.length) break; const a = t - b.t0; if (a < 0) continue;
        const B = blobs[bi++], u = clamp(a / b.dur), s = b.size || 0.18;
        B.fly.visible = u < 1; B.splat.visible = u >= 1;
        if (u < 1) { const p = b.from.clone().lerp(b.to, u); p.y += (b.up ?? 0.8) * 4 * u * (1 - u); const p2 = b.from.clone().lerp(b.to, Math.min(1, u + 0.02)); p2.y += (b.up ?? 0.8) * 4 * Math.min(1, u + 0.02) * (1 - Math.min(1, u + 0.02));
          const d = p2.sub(p); const L = d.length(); B.fly.position.copy(p); if (L > 1e-5) B.fly.quaternion.setFromUnitVectors(Y, d.normalize()); B.fly.scale.set(s * 0.8, s * (1.2 + Math.min(1.4, L * 30)), s * 0.8); }
        else { const land = clamp((a - b.dur) / 0.12), n = b.n || Y; B.splat.position.copy(b.to); B.splat.quaternion.setFromUnitVectors(Y, n); if (b.spin) B.splat.rotateY(b.spin);
          const sq = 1 + 0.35 * Math.sin(land * Math.PI) * (1 - land); B.splat.scale.set(s * 1.5 * sq, s * lerp(0.9, 0.45, land), s * 1.5 * sq); }
        if (b.parent) { /* splats that ride a body part: b.to / b.n are given in world space each frame by the caller */ }
      }
      for (; bi < blobs.length; bi++) { blobs[bi].fly.visible = false; blobs[bi].splat.visible = false; }
      stream.visible = !!str;
      if (str) { stream.geometry = str.ridged ? strS : strR; const d = str.to.clone().sub(str.from), L = d.length(); stream.position.copy(str.from).addScaledVector(d, 0.5); stream.quaternion.setFromUnitVectors(Y, d.normalize()); stream.scale.set(str.r || 0.07, L, str.r || 0.07); }
      swirls.forEach((m, i) => { const s = swirl[i]; m.visible = !!s && s.k > 0.005; if (!m.visible) return;
        const key = `${s.ridged ? 1 : 0}|${s.turns}|${s.h}|${s.r}|${s.seed}`; if (!geoCache.has(key)) geoCache.set(key, swirlGeo(s.ridged, s.turns, s.h, s.r, s.seed));
        const geo = geoCache.get(key); m.geometry = geo; const { N, RS } = geo.userData; geo.setDrawRange(0, Math.ceil(clamp(s.k) * N) * RS * 6); m.position.copy(s.at); });
    },
    swirlEnd(s) { const key = `${s.ridged ? 1 : 0}|${s.turns}|${s.h}|${s.r}|${s.seed}`; if (!geoCache.has(key)) geoCache.set(key, swirlGeo(s.ridged, s.turns, s.h, s.r, s.seed)); return geoCache.get(key).userData.end(clamp(s.k)).add(s.at); },
  };
}

