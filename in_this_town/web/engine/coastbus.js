// HEART-001 "The Last Empty Seat" (episode 501): a coast bus, its road above the sea, the Gull Point stop, a small dog.
//   const bus = coastBus(art);            the interior (and outer skin) of a 2+1 coast bus on the origin, front toward -z,
//                                         the sea on +x: .door(k), .update(t, sway), .cull(camPos), .lights(k), .seat(row, col)
//   const road = coastRoad();             what passes the windows: .set(scroll, stopZ) (the roadside repeats; the stop does not)
//   const sky = seaBackdrop(scene);       Ponlai stills (tools/ponlai.py) on a far cylinder: .use(name, { yaw, gain }), .tex
//   blanket(), photoPrint(tex), trolleyBag(), lunchbox(), newspaper(), earbuds()
//   const dog = peanut();                 .set({ ... })  a tiny tan terrier: run, jump, sit, curl up, sleep
// Units: the series' avatar scale (a person is about 6 tall), so the bus is chunky: a seat is 4.1 wide, a row every 4.8.
// Polyfork models (bus for the far shot, shelter, gull, bin, boulder, pine, lighthouse): web/assets/polyfork, LICENCE.md.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp, lerp, smooth } from './core.js';
import { pf, S as PFS } from './shadowtown.js';

export const BUS = { x0: -8.5, x1: 8.5, zF: -24, zR: 17, H: 8.2, sill: 3.0, winTop: 6.7, rows: 6, row0: -11.5, pitch: 4.2,
  seatY: 0.62, seatFront: -0.85, seatBack: 0.78, xWin: 6.4, xAisle: 2.5, xSingle: -6.3, aisleX: -1.85, benchZ: 14.6, door: { z0: -21.4, z1: -16.2 }, roadY: -3.4, paveY: -2.9,
  stepX: [4.6, 6.5, 8.5], stepY: [-1.0, -2.0] };
export const rowZ = (i) => BUS.row0 + BUS.pitch * i;
export const PF_BUS = ['city-bus-49fd97', 'bus-shelter-f786b4', 'herring-gull-base', 'seafront-litter-bin-2e001f', 'large-coastal-boulder-a2cab1',
  'twisted-pine-on-a-525dc7', 'old-lighthouse-48ca6c'];

const canvasTex = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; return k; };
const rbox = (w, h, d, m, x, y, z, r = 0.08) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m, x, y, z);

// ---- materials ----
// the seat cloth: a teal moquette with small flecks, as coast buses have
function moquette() {
  const t = canvasTex(256, 256, (x, W, H) => {
    x.fillStyle = '#2f7f8c'; x.fillRect(0, 0, W, H); const r = rng(41);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const cx = i * 32 + (j % 2) * 16, cy = j * 32;
      x.fillStyle = ['#f0b64a', '#e9e2cf', '#1f5964', '#e9785a'][(i * 3 + j * 5) % 4]; x.fillRect(cx + 6, cy + 10, 14, 5); x.fillRect(cx + 20, cy + 22, 5, 5); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'; x.fillRect(r() * W, r() * H, 2, 2); }
  }, { repeat: true });
  const m = std({ map: t, roughness: 0.95 }); m.userData.span = 2.6; return m;
}
function rubberFloor() {
  const t = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#4a5157'; x.fillRect(0, 0, W, H); const r = rng(7);
    for (let i = 0; i < 5200; i++) { x.fillStyle = ['rgba(255,255,255,0.10)', 'rgba(0,0,0,0.16)', 'rgba(120,170,190,0.14)'][i % 3]; x.fillRect(r() * W, r() * H, 2 + r() * 2, 2 + r() * 2); } }, { repeat: true });
  const m = std({ map: t, roughness: 0.75 }); m.userData.span = 5; return m;
}

// ---- the bus ----
export function coastBus(art) {
  const G = new THREE.Group(); G.name = 'coastBus';
  const { x0, x1, zF, zR, H, sill, winTop } = BUS;
  const M = { cloth: moquette(), floor: rubberFloor(), shell: paint('#3a4046', { roughness: 0.55 }), lam: paint('#e9e4d6', { roughness: 0.62 }), lamD: paint('#c9c6b8', { roughness: 0.6 }),
    cove: paint('#f2efe4', { roughness: 0.55 }), yellow: paint('#f4c21f', { roughness: 0.35, metalness: 0.1 }), steel: paint('#aab1b5', { roughness: 0.35, metalness: 0.7 }),
    dark: paint('#23272b', { roughness: 0.6 }), teal: paint('#2f7c8b', { roughness: 0.42, metalness: 0.15 }), cream: paint('#f1e8d0', { roughness: 0.45, metalness: 0.1 }),
    rubber: paint('#16181a', { roughness: 0.9 }), stepEdge: paint('#f2c81c', { roughness: 0.5 }), kick: paint('#7d8489', { roughness: 0.4, metalness: 0.5 }) };
  M.glass = new THREE.MeshPhysicalMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  M.light = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0d0', emissiveIntensity: 0.6, roughness: 0.5 });
  const parts = {}; const grp = (n) => { const g = new THREE.Group(); g.name = n; G.add(g); parts[n] = g; return g; };
  const floorG = grp('floor'), seatsG = grp('seats'), wallL = grp('wallL'), wallR = grp('wallR'), roofG = grp('roof'), frontG = grp('front'), rearG = grp('rear'), railsG = grp('rails'), cabG = grp('cab');

  // floor: the deck, the step well at the door, a yellow line behind the cab
  { const b = new Batch(); const d = BUS.door, sx = BUS.stepX;
    b.box(M.floor, sx[0] - x0, 0.4, zR - zF, (x0 + sx[0]) / 2, -0.2, (zF + zR) / 2, { r: 0.02 });
    b.box(M.floor, x1 - sx[0], 0.4, zR - d.z1, (sx[0] + x1) / 2, -0.2, (d.z1 + zR) / 2, { r: 0.02 });
    b.box(M.floor, x1 - sx[0], 0.4, d.z0 - zF, (sx[0] + x1) / 2, -0.2, (zF + d.z0) / 2, { r: 0.02 });
    // the two steps and the well's sides
    BUS.stepY.forEach((y, i) => { b.box(M.floor, sx[i + 1] - sx[i], 0.3, d.z1 - d.z0, (sx[i] + sx[i + 1]) / 2, y - 0.15, (d.z0 + d.z1) / 2, { r: 0.02 });
      b.box(M.stepEdge, 0.22, 0.32, d.z1 - d.z0 - 0.1, sx[i + 1] - 0.11, y - 0.15, (d.z0 + d.z1) / 2, { r: 0.03 });
      b.box(M.dark, 0.1, 1.0, d.z1 - d.z0, sx[i] + 0.05, y + 0.5, (d.z0 + d.z1) / 2, { r: 0.02 }); });
    b.box(M.stepEdge, 0.22, 0.42, d.z1 - d.z0 - 0.1, sx[0] + 0.11, -0.2, (d.z0 + d.z1) / 2, { r: 0.03 });
    for (const z of [d.z0, d.z1]) b.box(M.dark, x1 - sx[0], 2.4, 0.12, (sx[0] + x1) / 2, -1.4, z, { r: 0.02 });
    b.box(M.dark, x1 - x0, 0.5, zR - zF, 0, -0.65, (zF + zR) / 2, { r: 0.02 });                 // the underfloor (seen through the door well's edge)
    b.box(M.stepEdge, 4.3, 0.03, 0.22, BUS.aisleX - 0.05, 0.015, -15.4, { r: 0.01 });        // "stand behind the line"
    b.done(floorG); }

  // seats: sea side pairs, land side singles, a rear bench of five
  const seatList = [];
  // a seat for a blocky body: the cushion is low (short legs) and shallow (the thighs overhang it), the back reaches the shoulders
  const seat = (b, x, z, aisle) => {
    b.box(M.cloth, 3.55, 0.5, 1.6, x, BUS.seatY - 0.25, z - 0.05, { r: 0.2 });
    b.box(M.cloth, 3.55, 2.9, 0.5, x, 1.95, z + 1.03, { r: 0.22, rx: 0.1 });
    b.box(M.shell, 3.7, 3.05, 0.2, x, 1.92, z + 1.36, { r: 0.1, rx: 0.1 });
    b.box(M.shell, 3.5, 0.24, 1.7, x, 0.2, z, { r: 0.08 });
    b.box(M.steel, 0.3, 0.3, 1.2, x - aisle * 1.3, 0.1, z + 0.2, { r: 0.05 });
    if (aisle) { b.box(M.yellow, 0.2, 0.26, 0.2, x + aisle * 1.55, 3.5, z + 1.36, { r: 0.08 }); b.box(M.yellow, 0.95, 0.2, 0.22, x + aisle * 1.2, 3.62, z + 1.37, { r: 0.09 }); b.box(M.yellow, 0.2, 0.26, 0.2, x + aisle * 0.85, 3.5, z + 1.36, { r: 0.08 }); }
  };
  { const b = new Batch();
    for (let i = 0; i < BUS.rows; i++) { const z = rowZ(i);
      seat(b, BUS.xWin, z, 0); seat(b, BUS.xAisle, z, -1); seat(b, BUS.xSingle, z, 1);
      seatList.push({ row: i, col: 'win', x: BUS.xWin, z }, { row: i, col: 'aisle', x: BUS.xAisle, z }, { row: i, col: 'single', x: BUS.xSingle, z }); }
    [-6.6, -3.3, 0, 3.3, 6.6].forEach((x, k) => { b.box(M.cloth, 3.2, 0.5, 1.6, x, BUS.seatY - 0.25, BUS.benchZ - 0.05, { r: 0.2 }); b.box(M.cloth, 3.2, 2.9, 0.5, x, 1.95, BUS.benchZ + 1.03, { r: 0.22, rx: 0.08 }); seatList.push({ row: 6, col: 'r' + k, x, z: BUS.benchZ }); });
    b.box(M.shell, 16.6, 0.3, 2.6, 0, 0.2, BUS.benchZ + 0.5, { r: 0.08 });
    b.done(seatsG); }

  // walls: an inner laminate skin and an outer livery skin (cream over teal), window bays between pillars
  const side = (g, sgn, door) => {
    const b = new Batch(), xi = sgn * 8.5, xo = sgn * 8.72, bays = [];
    const zA = door ? BUS.door.z1 : zF + 0.2;
    // bays: one per row, a front one, a rear one
    const edges = []; for (let i = -1; i <= BUS.rows + 1; i++) edges.push(rowZ(i) - 2.4);
    const solid = (za, zb, y0, y1, mi, mo) => { if (zb - za < 0.02) return; b.box(mi, 0.2, y1 - y0, zb - za, xi + sgn * 0.1, (y0 + y1) / 2, (za + zb) / 2, { r: 0.02 }); b.box(mo, 0.2, y1 - y0, zb - za, xo + sgn * 0.08, (y0 + y1) / 2, (za + zb) / 2, { r: 0.02 }); };
    const zStart = door ? BUS.door.z1 : zF, zEnd = zR;
    solid(zStart, zEnd, -0.6, sill, M.lam, M.teal);                           // lower panel
    b.box(M.kick, 0.08, 0.5, zEnd - zStart, xi - sgn * 0.02, 0.25, (zStart + zEnd) / 2, { r: 0.02 });
    b.box(M.cream, 0.1, 0.5, zEnd - zStart, xo + sgn * 0.2, sill - 0.55, (zStart + zEnd) / 2, { r: 0.04 });   // the livery's cream waist line
    solid(door ? BUS.door.z0 - 0 : zF, zEnd, winTop, H + 0.3, M.cove, M.cream);    // header
    if (door) { solid(zF, BUS.door.z0, -0.6, H + 0.3, M.lam, M.teal); }
    // pillars
    const ps = edges.filter((z) => z > zA + 0.6 && z < zEnd - 2.5); if (door) ps.unshift(BUS.door.z1 + 0.3); else ps.unshift(zF + 0.6);
    ps.push(zEnd - 0.3);
    ps.forEach((z) => { solid(z - 0.3, z + 0.3, sill, winTop, M.lamD, M.dark); });
    for (let i = 0; i < ps.length - 1; i++) bays.push([ps[i] + 0.3, ps[i + 1] - 0.3]);
    // the sill ledge and the rubber gasket lines
    b.box(M.lamD, 0.5, 0.14, zEnd - zA, xi - sgn * 0.16, sill + 0.02, (zA + zEnd) / 2, { r: 0.05 });
    b.done(g);
    bays.forEach(([za, zb]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(zb - za, winTop - sill), M.glass); p.rotation.y = Math.PI / 2; p.position.set(xi + sgn * 0.2, (sill + winTop) / 2, (za + zb) / 2); p.userData.noAO = true; g.add(p); });
    return bays;
  };
  const baysL = side(wallL, -1, false), baysR = side(wallR, 1, true);

  // roof: ceiling, two light strips, the ad coves over the windows
  { const b = new Batch();
    b.box(M.cove, x1 - x0 + 0.5, 0.3, zR - zF, 0, H + 0.15, (zF + zR) / 2, { r: 0.05 });
    b.box(M.cream, x1 - x0 + 0.9, 0.5, zR - zF + 0.6, 0, H + 0.55, (zF + zR) / 2, { r: 0.2 });
    for (const sx of [-1, 1]) b.box(M.cove, 1.9, 0.16, zR - zF - 1, sx * 7.55, 7.45, (zF + zR) / 2, { r: 0.05, rz: sx * 0.62 });   // the cove panels the ad cards sit on
    b.done(roofG);
    for (const x of [-4.4, 0.4]) { const s = rbox(0.8, 0.12, zR - zF - 8, M.light, x, H - 0.05, (zF + zR) / 2 + 1, 0.04); s.castShadow = false; roofG.add(s); }
    // air vents and two roof hatches
    const hb = new Batch(); for (const z of [-9, 5]) hb.box(M.lamD, 4.4, 0.12, 3.4, -2, H - 0.05, z, { r: 0.05 }); hb.done(roofG); }

  // rails: two overhead bars, stanchions, hanging straps (instanced: they swing)
  { const b = new Batch();
    for (const x of [-4.35, 0.6]) { b.cyl(M.yellow, 0.11, 0.11, zR - zF - 9, x, 7.05, (zF + zR) / 2 + 1.6, { rx: Math.PI / 2, seg: 10 });
      for (const z of [-12.5, -4.5, 3.5, 11.5]) b.cyl(M.yellow, 0.07, 0.07, H - 7.05, x, (H + 7.05) / 2, z, { seg: 8 }); }
    // stanchions: seat-back corner to ceiling, rows 0, 2, 4 on the pair side; rows 1, 4 on the singles
    for (const i of [0, 3, 5]) b.cyl(M.yellow, 0.1, 0.1, H - 3.5, 0.75, (H + 3.5) / 2, rowZ(i) + 1.4, { seg: 10 });
    for (const i of [0, 4]) b.cyl(M.yellow, 0.1, 0.1, H - 3.5, -4.45, (H + 3.5) / 2, rowZ(i) + 1.4, { seg: 10 });
    // the door poles
    for (const z of [BUS.door.z0 + 0.25, BUS.door.z1 - 0.25]) b.cyl(M.yellow, 0.1, 0.1, H, BUS.stepX[0] - 0.2, H / 2, z, { seg: 10 });
    b.done(railsG);
    const strapG = new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6); strapG.translate(0, -0.375, 0);
    const ringG = new THREE.TorusGeometry(0.2, 0.05, 6, 14); ringG.translate(0, -0.93, 0);
    const list = []; for (const x of [-4.35, 0.6]) for (let z = -11; z <= 11.5; z += 2.5) list.push([x, z]);
    const im1 = new THREE.InstancedMesh(strapG, M.dark, list.length), im2 = new THREE.InstancedMesh(ringG, M.lamD, list.length);
    im1.castShadow = im2.castShadow = false; im1.frustumCulled = im2.frustumCulled = false; railsG.add(im1, im2);
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    G.straps = (t, sway) => { list.forEach(([x, z], i) => { e.set(Math.sin(t * 2.3 + i * 0.9) * 0.05 * sway, 0, Math.sin(t * 1.7 + i * 0.6) * 0.16 * sway + sway * 0.03 * Math.sin(t * 0.6)); q.setFromEuler(e); mm.compose(v3(x, 6.95, z), q, v3(1, 1, 1)); im1.setMatrixAt(i, mm); im2.setMatrixAt(i, mm); }); im1.instanceMatrix.needsUpdate = true; im2.instanceMatrix.needsUpdate = true; };
    G.straps(0, 0); }

  // front: dash, windscreen pillars and header, the destination box; rear: a wall with one wide window
  { const b = new Batch();
    b.box(M.dark, x1 - x0, 2.9, 1.5, 0, 1.2, zF + 0.6, { r: 0.2 });                                   // the dash
    b.box(M.lamD, x1 - x0, 0.2, 1.7, 0, 2.7, zF + 0.7, { r: 0.08 });
    b.box(M.cove, x1 - x0 + 0.4, H + 0.3 - 6.9, 0.3, 0, (6.9 + H + 0.3) / 2, zF - 0.1, { r: 0.05 });
    b.box(M.cream, x1 - x0 + 0.5, H + 0.5 - 6.9, 0.2, 0, (6.9 + H + 0.5) / 2, zF - 0.35, { r: 0.05 });
    b.box(M.teal, x1 - x0 + 0.5, 3.6, 0.2, 0, 0.9, zF - 0.35, { r: 0.08 });
    for (const sx of [-1, 0, 1]) b.box(M.dark, sx ? 0.5 : 0.22, 6.9 - 2.7, 0.3, sx * 8.4, (2.7 + 6.9) / 2, zF - 0.1, { r: 0.05 });
    b.done(frontG);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 4.2), M.glass); g.position.set(0, 4.8, zF - 0.05); g.userData.noAO = true; frontG.add(g);
    const r = new Batch();
    r.box(M.lam, x1 - x0, sill + 1.2, 0.2, 0, (sill + 1.2) / 2 - 0.3, zR + 0.1, { r: 0.02 }); r.box(M.teal, x1 - x0 + 0.5, sill + 1.8, 0.2, 0, (sill + 1.8) / 2 - 0.6, zR + 0.32, { r: 0.05 });
    r.box(M.cove, x1 - x0, H + 0.3 - winTop, 0.2, 0, (winTop + H + 0.3) / 2, zR + 0.1, { r: 0.02 }); r.box(M.cream, x1 - x0 + 0.5, H + 0.5 - winTop, 0.2, 0, (winTop + H + 0.5) / 2, zR + 0.32, { r: 0.05 });
    for (const sx of [-1, 1]) r.box(M.lamD, 1.4, winTop - sill - 1.2, 0.3, sx * 7.9, (sill + 1.2 + winTop) / 2, zR + 0.15, { r: 0.04 });
    r.done(rearG);
    const rg = new THREE.Mesh(new THREE.PlaneGeometry(14.4, winTop - sill - 1.2), M.glass); rg.position.set(0, (sill + 1.2 + winTop) / 2, zR + 0.2); rg.userData.noAO = true; rearG.add(rg); }

  // the cab: the driver's seat, wheel, a low partition behind him, the fare box by the door
  { const b = new Batch(); const cx = -5.4, cz = -19.3;
    b.box(M.dark, 3.3, 0.5, 1.6, cx, BUS.seatY - 0.25, cz - 0.05, { r: 0.2 }); b.box(M.dark, 3.3, 3.4, 0.55, cx, 2.2, cz + 1.05, { r: 0.25, rx: 0.08 });
    b.box(M.shell, 0.8, 0.3, 0.8, cx, 0.15, cz, { r: 0.1 });
    b.cyl(M.dark, 0.14, 0.18, 1.9, cx, 2.3, cz - 2.75, { rx: -0.5, seg: 10 });
    b.box(M.shell, 6.2, 4.2, 0.25, -5.6, 2.1, -16.5, { r: 0.08 });                                         // partition
    b.cyl(M.yellow, 0.09, 0.09, H - 4.2, -2.6, (H + 4.2) / 2, -16.5, { seg: 8 });
    b.box(M.steel, 1.5, 3.4, 1.3, 1.9, 1.7, -22.2, { r: 0.12 }); b.box(M.dark, 1.1, 0.5, 0.2, 1.9, 3.1, -21.5, { r: 0.05 });   // fare box
    b.done(cabG);
    const wheel = mesh(new THREE.TorusGeometry(0.95, 0.13, 8, 24), M.dark, cx, 3.1, cz - 3.15); wheel.rotation.x = -1.05; cabG.add(wheel); G.wheel = wheel;
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.6), M.glass); pg.position.set(-5.6, 5.5, -16.5); pg.userData.noAO = true; cabG.add(pg);
    G.driverSeat = { x: cx, z: cz }; }

  // the folding doors: two leaves that swing in and fold to the sides
  const leaves = [];
  { const d = BUS.door, w = (d.z1 - d.z0) / 2;
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(x1 + 0.1, 0, s < 0 ? d.z0 : d.z1); wallR.add(pivot);
      const b = new Batch(); const zc = -s * w / 2;
      b.box(M.teal, 0.16, 2.6, w - 0.08, 0, -1.6, zc, { r: 0.03 }); b.box(M.dark, 0.2, 0.3, w - 0.02, 0, 2.5 - 2.9 + 0.2, zc, { r: 0.03 });
      b.box(M.dark, 0.2, 6.66 + 2.9, 0.22, 0, (6.66 - 2.9) / 2, -s * 0.11, { r: 0.03 }); b.box(M.dark, 0.2, 6.66 + 2.9, 0.22, 0, (6.66 - 2.9) / 2, -s * (w - 0.11), { r: 0.03 });
      b.box(M.dark, 0.2, 0.3, w, 0, 6.5, zc, { r: 0.03 }); b.box(M.rubber, 0.22, 6.66 + 2.9, 0.1, 0, (6.66 - 2.9) / 2, -s * (w - 0.02), { r: 0.02 });
      b.done(pivot);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 6.6), M.glass); gl.rotation.y = Math.PI / 2; gl.position.set(0, 3.05, zc); gl.userData.noAO = true; pivot.add(gl);
      leaves.push([pivot, s]); }
    G.door = (k) => { leaves.forEach(([p, s]) => { p.rotation.y = s * k * 1.48; p.position.x = x1 + 0.1 - 0.12 * k; }); G.doorK = k; };
    G.door(0); }

  // ad cards in the coves: the series' two song covers and the TOY FAN TV card among made-up coast adverts
  { const card = (tex, w, h, x, z, sgn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.7 })); m.position.set(x, 7.44, z); m.rotation.set(0, -sgn * Math.PI / 2, 0); m.rotateX(-0.62); m.receiveShadow = true; roofG.add(m); return m; };
    const ad = (lines, bg, fg, sub) => canvasTex(512, 256, (g, W, Hh) => { g.fillStyle = bg; g.fillRect(0, 0, W, Hh); g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 64px ITTInter, Arial'; lines.forEach((l, i) => g.fillText(l, W / 2, 96 + i * 70 - (lines.length - 1) * 30));
      if (sub) { g.font = '900 26px ITTInter, Arial'; g.globalAlpha = 0.8; g.fillText(sub, W / 2, 226); } });
    const cards = [ad(['GULL POINT', 'FERRY'], '#1f5d8c', '#fff4d6', 'DAILY FROM THE HARBOUR'), ad(['FISH & CHIPS'], '#f0c23a', '#3a2a12', 'HARBOUR ROAD'), ad(['ROUTE 9', 'COAST LINE'], '#2f7c8b', '#f6efd9', 'CLIFF ROAD - GULL POINT - HARBOUR'),
      ad(['TOY FAN TV'], '#f6efd9', '#c8342a', 'NEW VIDEOS EVERY WEEK'), ad(['LOST DOG?', 'CALL THE', 'SHELTER'], '#e9e4d6', '#3d4852')];
    const zs = [-10.6, -6.4, -2.2, 2.0, 6.2, 10.4];
    zs.forEach((z, i) => { card(cards[i % cards.length], 3.6, 1.6, 7.52, z, 1); });
    [cards[2], cards[0], cards[4], cards[1], cards[3], cards[2]].forEach((c, i) => { card(c, 3.6, 1.6, -7.52, zs[i] + 1.2, -1); });
    if (art) { card(art.llama, 1.6, 1.6, 7.52, -13.9, 1); card(art.song, 1.5, 1.6, -7.52, 14.6, -1); } }

  // interior lamps (warm, for dawn and dusk): three along the aisle
  G.lamps = [-11, 0, 11].map((z) => { const l = new THREE.PointLight('#ffe2b8', 0, 30, 1.7); l.position.set(-2, 7.4, z); G.add(l); return l; });
  G.setLights = (k) => { M.light.emissiveIntensity = 0.25 + 2.2 * k; G.lamps.forEach((l) => { l.intensity = 34 * k; }); };
  G.update = (t, sway = 1) => { G.straps(t, sway); };
  // hide what the camera is behind (a camera may sit outside a wall or above the roof)
  G.cull = (p) => { wallL.visible = p.x > x0 + 0.05; wallR.visible = p.x < x1 - 0.05; roofG.visible = p.y < H - 0.05; frontG.visible = p.z > zF + 0.3; rearG.visible = p.z < zR - 0.05; };
  G.parts = parts; G.M = M; G.bays = { L: baysL, R: baysR };
  G.seat = (row, col) => seatList.find((s) => s.row === row && s.col === col);
  G.seats = seatList;
  return G;
}

// ---- the road outside: repeating roadside (rail posts, lane dashes, poles, pines), the land-side cutting, and Gull Point ----
export function coastRoad() {
  const G = new THREE.Group(); G.name = 'coastRoad';
  const y0 = BUS.roadY, P = 240;   // the roadside's period
  const asphalt = surf('concrete', '#5b6066', { roughness: 0.9 }), grass = surf('grass', '#7fae52', { roughness: 0.95 }), rock = surf('stucco', '#a7957c', { roughness: 0.95 }),
    white = paint('#ecebe4', { roughness: 0.7 }), steel = paint('#b9c0c4', { roughness: 0.4, metalness: 0.6 }), wood = paint('#8a6a48', { roughness: 0.85 }), pave = surf('concrete', '#c9c4b6', { roughness: 0.85 });
  { const b = new Batch();
    b.box(asphalt, 38, 0.4, 2400, -9.5, y0 - 0.2, 0, { r: 0.02 });                   // two lanes: the bus is in the sea-side one
    b.box(grass, 14, 0.5, 2400, 16.5, y0 - 0.02, 0, { r: 0.05 });                    // the sea-side verge, to the cliff edge
    b.box(rock, 3, 60, 2400, 24.9, y0 - 30.2, 0, { r: 0.3 });                        // the cliff's lip
    b.box(white, 0.5, 0.05, 2400, 8.9, y0 + 0.03, 0, { r: 0.01 });                   // the edge line
    b.done(G);
    // the land side: a cut-rock bank, then a green slope going up out of sight
    const lb = new Batch();
    lb.box(rock, 0.8, 9.4, 2400, -29.0, y0 + 4.3, 0, { r: 0.2 });
    lb.box(grass, 148.2, 0.8, 2400, -89.3, y0 + 8.4 + 42.5 - 0.3, 0, { r: 0.1, rz: -0.611 });
    lb.done(G); }
  const R = new THREE.Group(); G.add(R);   // what repeats and scrolls
  const inst = (geo, mat, list) => { const im = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    list.forEach((p, i) => { q.setFromEuler(new THREE.Euler(p.rx || 0, p.ry || 0, p.rz || 0)); m.compose(v3(p.x, p.y, p.z), q, v3(p.sx || p.s || 1, p.sy || p.s || 1, p.sz || p.s || 1)); im.setMatrixAt(i, m); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; R.add(im); return im; };
  const span = 3, zs = (step, off = 0) => { const a = []; for (let z = -P * span / 2 + off; z < P * span / 2; z += step) a.push(z); return a; };
  inst(new THREE.BoxGeometry(0.5, 0.06, 9), white, zs(24).map((z) => ({ x: -9.5, y: y0 + 0.04, z })));                       // centre dashes
  inst(new THREE.BoxGeometry(0.5, 3.0, 0.5), wood, zs(12).map((z) => ({ x: 22.6, y: y0 + 1.5, z })));                        // the cliff rail's posts
  inst(new THREE.BoxGeometry(0.22, 0.45, 12), wood, zs(12, 6).flatMap((z) => [{ x: 22.6, y: y0 + 2.6, z }, { x: 22.6, y: y0 + 1.5, z }]));   // its two rails
  // telegraph poles on the verge (their shadows cross the seats), with a crossarm
  const poleZ = zs(120, 37);
  inst(new THREE.CylinderGeometry(0.28, 0.36, 30, 8), wood, poleZ.map((z) => ({ x: 13.2, y: y0 + 15, z })));
  inst(new THREE.BoxGeometry(5.5, 0.4, 0.4), wood, poleZ.map((z) => ({ x: 13.2, y: y0 + 27.5, z })));
  // tufts and low bushes on the verge; bushes and rocks on the land bank
  const r = rng(91), tuft = new THREE.IcosahedronGeometry(1.0, 1), bush = new THREE.IcosahedronGeometry(2.6, 1);
  inst(tuft, paint('#6f9f48', { roughness: 0.95 }), Array.from({ length: 110 }, () => ({ x: 17.6 + r() * 4.4, y: y0 + 0.3, z: (r() - 0.5) * P * span, sx: 0.8 + r() * 1.2, sy: 0.35 + r() * 0.4, sz: 0.8 + r() * 1.2, ry: r() * 6 })));
  inst(tuft, paint('#8fb65a', { roughness: 0.95 }), Array.from({ length: 70 }, () => ({ x: 17.4 + r() * 4.8, y: y0 + 0.25, z: (r() - 0.5) * P * span, sx: 0.5 + r() * 0.8, sy: 0.3 + r() * 0.3, sz: 0.5 + r() * 0.8, ry: r() * 6 })));
  inst(bush, paint('#5f8f47', { roughness: 0.95 }), Array.from({ length: 46 }, () => ({ x: -31 - r() * 34, y: 0, z: (r() - 0.5) * P * span, sx: 1 + r() * 1.6, sy: 0.7 + r() * 0.8, sz: 1 + r() * 1.6 })).map((p) => ({ ...p, y: y0 + 8.4 + (-28.6 - p.x) * 0.70 + 0.9 })));
  inst(new THREE.IcosahedronGeometry(1.8, 0), rock, Array.from({ length: 26 }, () => ({ x: -29.5 - r() * 3, y: y0 + 0.8 + r() * 6, z: (r() - 0.5) * P * span, s: 0.6 + r() * 1.2, ry: r() * 6, rx: r() * 3 })));
  // sea-side pines and boulders (Polyfork), two of each per period
  const pinesAt = [[-70, 17.5, 1.0, 0.4], [44, 18.5, 0.85, 2.2]], rocksAt = [[-20, 19.8, 1.0, 0.5], [86, 16.2, 0.8, 2.0]];
  for (let k = -1; k <= 1; k++) { pinesAt.forEach(([z, x, s, ry]) => pf('twisted-pine-on-a-525dc7', { x, y: y0 + 0.2, z: z + k * P, s, ry, parent: R })); rocksAt.forEach(([z, x, s, ry]) => pf('large-coastal-boulder-a2cab1', { x, y: y0 + 0.1, z: z + k * P, s, ry, parent: R })); }
  // ---- Gull Point: the pavement, the shelter, the sign, the bin, the gull, the gap in the rail where the cliff path starts ----
  const stop = new THREE.Group(); G.add(stop);
  { const b = new Batch();
    b.box(pave, 8.0, 0.5, 64, 13.0, BUS.paveY - 0.25, -8, { r: 0.06 }); b.box(white, 0.6, 0.52, 64, 8.95, BUS.paveY - 0.25, -8, { r: 0.05 });       // pavement and kerb
    b.cyl(steel, 0.16, 0.16, 10, 10.2, BUS.paveY + 5, -24.6, { seg: 10 });                                                                    // the stop pole
    b.box(wood, 0.5, 3.6, 0.5, 22.6, BUS.paveY + 1.4, -30.5, { r: 0.05 }); b.box(wood, 0.5, 3.6, 0.5, 22.6, BUS.paveY + 1.4, -35.5, { r: 0.05 });   // the path's two gate posts
    b.box(paint('#b89a6c', { roughness: 0.95 }), 6.6, 0.12, 4.4, 20.0, y0 + 0.28, -33, { r: 0.02 });                                      // the trodden path
    b.done(stop);
    const flag = canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#1f5d8c'; g.beginPath(); g.arc(W / 2, H / 2, 122, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(W / 2, H / 2, 112, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(52, 78, 152, 92, 16); g.fill(); g.fillStyle = '#1f5d8c'; for (let i = 0; i < 3; i++) g.fillRect(64 + i * 46, 92, 36, 30); g.fillRect(52, 138, 152, 8);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(88, 176, 15, 0, 7); g.arc(168, 176, 15, 0, 7); g.fill(); });
    const fm = std({ map: flag, roughness: 0.5, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), fm); f.position.set(10.2, BUS.paveY + 9.2, -24.6); f.rotation.y = -Math.PI / 2; f.castShadow = true; stop.add(f);
    const sh = pf('bus-shelter-f786b4', { x: 13.6, y: BUS.paveY, z: -6, ry: Math.PI / 2, s: 1.0, parent: stop }); stop.shelter = sh;
    pf('seafront-litter-bin-2e001f', { x: 11.4, y: BUS.paveY, z: -27.8, ry: 0.3, s: 1.0, parent: stop });
    stop.gull = pf('herring-gull-base', { x: 13.4, y: BUS.paveY + 8.75, z: -9.5, ry: -1.9, s: 1.15, parent: stop });
    pf('large-coastal-boulder-a2cab1', { x: 19.6, y: y0 - 0.1, z: 9.5, ry: 1.1, s: 0.8, parent: stop });
    pf('twisted-pine-on-a-525dc7', { x: 20.2, y: BUS.paveY - 0.2, z: -44, ry: 2.4, s: 1.15, parent: stop });
    pf('old-lighthouse-48ca6c', { x: 150, y: y0 - 6, z: -330, ry: 0.6, s: 1.5, parent: stop }); }
  G.stop = stop; G.R = R;
  // scroll: how far the bus has driven (the roadside wraps every P); stopZ: where Gull Point's door mark is, in the bus's z
  G.set = (scroll, stopZ = null) => { R.position.z = ((scroll % P) + P) % P - P / 2; stop.visible = stopZ !== null && Math.abs(stopZ) < 700; if (stop.visible) stop.position.z = stopZ + 1.6; };
  G.set(0, null);
  return G;
}
// with stopZ = 0 the bus has pulled up: its door (z -18.8) is just behind the stop pole (z -23), the shelter beside rows 1 and 2

// ---- the sea and sky: Ponlai stills on a far cylinder, one per time of day ----
export function seaBackdrop(scene, { radius = 2600 } = {}) {
  const G = new THREE.Group(); G.name = 'seaBackdrop'; scene.add(G);
  const uni = { map: { value: null }, gain: { value: 1.0 }, yaw: { value: 0 }, arc: { value: 72 * Math.PI / 180 }, e0: { value: -0.5 }, e1: { value: 0.3 }, time: { value: 0 }, hv: { value: 0.6 },
    sky: { value: new THREE.Color('#9cc4e8') }, deep: { value: new THREE.Color('#2a5f7a') }, glit: { value: 0.0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform sampler2D map; uniform float gain, yaw, arc, e0, e1, time, hv, glit; uniform vec3 sky, deep;
      void main(){
        float az = atan(vP.z, vP.x) - yaw; az = atan(sin(az), cos(az));             // 0 = straight out to sea
        float el = atan(vP.y, length(vP.xz));
        float u = az / arc + 0.5; float k = floor(u); u = mod(k, 2.0) < 0.5 ? fract(u) : 1.0 - fract(u);   // mirrored round the rest
        float v = (el - e0) / (e1 - e0);
        vec3 c = texture2D(map, vec2(u, clamp(v, 0.002, 0.998))).rgb;
        // a little life on the water: glitter that drifts (far swell cannot be seen moving, the light on it can)
        if (v < hv && glit > 0.0) { float d = hv - v; float n = sin(u * 900.0 + time * 1.7 + sin(v * 400.0 + time)) * sin(v * 1300.0 - time * 2.3); c += glit * smoothstep(0.82, 1.0, n) * smoothstep(0.0, 0.05, d) * c * 1.6; }
        c = mix(c, sky, smoothstep(0.93, 1.0, v));                                    // into the dome above the plate
        c = mix(c, deep, smoothstep(0.07, 0.0, v));                                   // into the water below it
        gl_FragColor = vec4(c * gain, 1.0);
        #include <colorspace_fragment>
      }` });
  mat.toneMapped = false;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, radius * 3.2, 96, 1, true), mat); cyl.frustumCulled = false; cyl.renderOrder = -10; cyl.userData.noAO = true; G.add(cyl);
  // the water below the plate's lower edge, and the dome above its upper edge
  const skirtM = new THREE.MeshBasicMaterial({ color: '#2a5f7a', fog: false }); const skirt = new THREE.Mesh(new THREE.CircleGeometry(radius * 1.02, 48), skirtM); skirt.rotation.x = -Math.PI / 2; skirt.userData.noAO = true; G.add(skirt);
  const capM = new THREE.MeshBasicMaterial({ color: '#9cc4e8', fog: false, side: THREE.BackSide }); const cap = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), capM); cap.userData.noAO = true; cap.renderOrder = -11; G.add(cap);
  const plates = new Map();
  // a plate: { tex, fovV (degrees, as Ponlai drew it), pitch (degrees below the horizon its camera looked), aspect }
  G.add_ = (name, tex, { fovV = 46, pitch = 8, aspect = 1.6875 } = {}) => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 8;
    // edge colours, for the dome above and the water below
    const im = tex.image, c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 64, 64);
    const avg = (y) => { const d = g.getImageData(0, y, 64, 2).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace); };
    const fv = fovV * Math.PI / 180, fh = 2 * Math.atan(Math.tan(fv / 2) * aspect);
    plates.set(name, { tex, fv, fh, pitch: pitch * Math.PI / 180, top: avg(1), bottom: avg(61) });
  };
  G.use = (name, { yaw = 0, gain = 1, glit = 0, time = 0, y = 0 } = {}) => {
    const p = plates.get(name); if (!p) return;
    uni.map.value = p.tex; uni.gain.value = gain; uni.yaw.value = yaw; uni.arc.value = p.fh; uni.e0.value = -p.pitch - p.fv / 2; uni.e1.value = -p.pitch + p.fv / 2;
    uni.hv.value = (p.pitch + p.fv / 2) / p.fv; uni.glit.value = glit; uni.time.value = time;
    uni.sky.value.copy(p.top); uni.deep.value.copy(p.bottom);
    skirtM.color.copy(p.bottom).multiplyScalar(gain); capM.color.copy(p.top).multiplyScalar(gain);
    skirt.position.y = Math.tan(-p.pitch - p.fv / 2 + 0.02) * radius + y; cap.position.y = y; cyl.position.y = y; G.cur = name;
  };
  G.plates = plates; G.uni = uni; G.cyl = cyl;
  return G;
}

// ---- the blanket: cream, small brown paw prints, folded square, one corner chewed ragged ----
export function pawTexture(size = 512) {
  return canvasTex(size, size, (x, W, H) => {
    x.fillStyle = '#f2e7cf'; x.fillRect(0, 0, W, H); const r = rng(5);
    for (let i = 0; i < 2600; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(120,90,50,0.07)'; x.fillRect(r() * W, r() * H, 3, 2); }
    const paw = (cx, cy, s, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#8a5a34';
      x.beginPath(); x.ellipse(0, s * 0.25, s * 0.52, s * 0.42, 0, 0, 7); x.fill();
      [[-0.55, -0.3], [-0.2, -0.62], [0.2, -0.62], [0.55, -0.3]].forEach(([u, v]) => { x.beginPath(); x.ellipse(u * s, v * s, s * 0.2, s * 0.25, u * 0.6, 0, 7); x.fill(); }); x.restore(); };
    const n = 5, st = W / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) paw((i + 0.5 + (j % 2) * 0.5) * st % W, (j + 0.5) * st, st * 0.2, ((i + j) % 2 ? 0.5 : -0.4));
    x.strokeStyle = 'rgba(138,90,52,0.55)'; x.lineWidth = 6; x.setLineDash([14, 10]); x.strokeRect(10, 10, W - 20, H - 20);   // a stitched hem
  }, { repeat: true });
}
export function blanket({ w = 2.8, d = 1.5, layers = 3, tex = pawTexture() } = {}) {
  const G = new THREE.Group(); G.name = 'blanket';
  const top = std({ map: tex, roughness: 0.96 });
  const r = rng(12);
  for (let k = 0; k < layers; k++) {
    // a rounded rectangle whose +x, -z corner (toward the aisle and the front) is chewed ragged on the upper layers
    const s = new THREE.Shape(), hw = w / 2 - (k === layers - 1 ? 0.03 : 0), hd = d / 2 - (k === layers - 1 ? 0.02 : 0), rr = 0.2;
    s.moveTo(-hw + rr, -hd); s.lineTo(hw - rr, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + rr); s.lineTo(hw, hd - rr); s.quadraticCurveTo(hw, hd, hw - rr, hd);
    if (k >= layers - 2) { const n = 6, cut = k === layers - 1 ? 0.5 : 0.36, bx = -hw + cut, by = hd - cut * 0.9; s.lineTo(bx, hd); for (let i = 1; i < n; i++) { const u = i / n, px = lerp(bx, -hw, u), py = lerp(hd, by, u), bite = (i % 2 ? 0.1 : 0.0) + r() * 0.05; s.lineTo(px + bite * 0.7, py - bite * 0.7); } s.lineTo(-hw, by); }
    else { s.lineTo(-hw + rr, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - rr); }
    s.lineTo(-hw, -hd + rr); s.quadraticCurveTo(-hw, -hd, -hw + rr, -hd);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);   // shape +y -> world -z: the ragged corner is toward -x (the aisle) and -z (the front)
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / 2.4 + k * 0.37, (p.getZ(i) + d / 2) / 2.4 + k * 0.21);
    const m = new THREE.Mesh(g, top); m.position.set((r() - 0.5) * 0.05, k * 0.165 + 0.03, (r() - 0.5) * 0.04); m.castShadow = true; m.receiveShadow = true; G.add(m);
  }
  G.H = layers * 0.165 + 0.06; G.W = w; G.D = d;
  return G;
}
// the blanket spread out a little (in the photo): one layer, bigger
export function blanketOpen() { return blanket({ w: 3.6, d: 3.0, layers: 1 }); }

// ---- the photo: a creased print with a white border; its picture is a render target the episode fills ----
export function photoPrint(tex, { w = 1.5, h = 1.15 } = {}) {
  const G = new THREE.Group(); G.name = 'photo';
  const paper = std({ color: '#f4efe2', roughness: 0.8, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), paper); b.castShadow = true; G.add(b);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, h - 0.2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); pic.position.z = 0.008; G.add(pic);
  // a crease across it and a dog-eared corner
  const cr = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.012), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32 })); cr.position.set(0, -0.36, 0.0095); cr.rotation.z = 0.05; G.add(cr);
  const cr2 = new THREE.Mesh(new THREE.PlaneGeometry(0.012, h), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.12 })); cr2.position.set(0.18, 0, 0.0096); G.add(cr2);
  G.pic = pic; G.W = w; G.Hh = h; return G;
}

// ---- small things people carry ----
export function trolleyBag() {
  const G = new THREE.Group(); const b = new Batch();
  const tartan = canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#9a2f35'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(20,40,70,0.55)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 4, 0, 10, H); x.fillRect(0, i * 32 + 4, W, 10); } x.fillStyle = 'rgba(240,220,150,0.7)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 22, 0, 2, H); x.fillRect(0, i * 32 + 22, W, 2); } }, { repeat: true });
  const tm = std({ map: tartan, roughness: 0.9 }); tm.userData.span = 1.4;
  b.box(tm, 1.5, 2.4, 1.1, 0, 1.75, 0, { r: 0.25 }); b.box(tm, 1.56, 0.5, 1.16, 0, 2.95, 0, { r: 0.2 });
  b.cyl(paint('#2a2d30'), 0.05, 0.05, 3.9, -0.55, 2.3, -0.62, { seg: 6 }); b.cyl(paint('#2a2d30'), 0.05, 0.05, 3.9, 0.55, 2.3, -0.62, { seg: 6 }); b.cyl(paint('#2a2d30'), 0.06, 0.06, 1.2, 0, 4.25, -0.62, { rz: Math.PI / 2, seg: 6 });
  b.cyl(paint('#1a1c1e'), 0.32, 0.32, 0.18, -0.7, 0.32, -0.45, { rz: Math.PI / 2, seg: 12 }); b.cyl(paint('#1a1c1e'), 0.32, 0.32, 0.18, 0.7, 0.32, -0.45, { rz: Math.PI / 2, seg: 12 });
  b.done(G); G.handle = v3(0, 4.25, -0.62); return G;
}
export function lunchbox() { const G = new THREE.Group(); const b = new Batch(); b.box(paint('#3e6e9c', { roughness: 0.5, metalness: 0.2 }), 1.3, 0.8, 0.7, 0, 0.4, 0, { r: 0.12 }); b.box(paint('#d9dde0', { metalness: 0.6, roughness: 0.35 }), 0.5, 0.1, 0.12, 0, 0.92, 0, { r: 0.04 }); b.box(paint('#d9dde0', { metalness: 0.6, roughness: 0.35 }), 0.2, 0.12, 0.74, 0, 0.5, 0, { r: 0.03 }); b.done(G); return G; }
export function newspaper() { const t = canvasTex(256, 320, (x, W, H) => { x.fillStyle = '#ece7da'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2b2b'; x.font = '900 30px ITTInter, Arial'; x.textAlign = 'center'; x.fillText('THE COAST POST', W / 2, 40); x.fillRect(16, 52, W - 32, 3);
    x.fillStyle = 'rgba(40,40,40,0.55)'; for (let c = 0; c < 2; c++) for (let k = 0; k < 20; k++) x.fillRect(18 + c * 116, 70 + k * 12, 100 - (k % 4) * 9, 4); x.fillStyle = 'rgba(40,60,80,0.4)'; x.fillRect(134, 70, 104, 70); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9), std({ map: t, roughness: 0.9, side: THREE.DoubleSide })); m.castShadow = true; return m; }

// ---- Peanut: a tiny tan terrier mix. Left ear white (standing), right ear tan (folded), white chest blaze, red collar, brass tag ----
// Faces +z, feet on y = 0, about 1.7 tall and 2.2 long. dog.set({ ... }) poses her from numbers (a frame is a function of t).
export function peanut() {
  const root = new THREE.Group(); root.name = 'peanut';
  const TAN = '#c98b4e', TAN_D = '#a86f3a', WHITE = '#f6f1e6', NOSE = '#1d1512', RED = '#c8342a', BRASS = '#d8a83a';
  const m = (c, o = {}) => std({ color: c, roughness: 0.92, ...o });
  const tan = m(TAN), tanD = m(TAN_D), white = m(WHITE), black = m(NOSE, { roughness: 0.35 }), red = m(RED, { roughness: 0.6 }), brass = m(BRASS, { roughness: 0.3, metalness: 0.8 }), pink = m('#e58a8f', { roughness: 0.6 });
  const part = (w, h, d, mat, x, y, z, parent, r = 0.12) => { const k = rbox(w, h, d, mat, x, y, z, r); parent.add(k); return k; };
  const pose = new THREE.Group(); root.add(pose);                 // lift, pitch, roll
  const hip = new THREE.Group(); hip.position.set(0, 0.78, -0.42); pose.add(hip);          // the rear half turns about the hips
  const rear = new THREE.Group(); hip.add(rear);
  part(0.86, 0.74, 0.86, tan, 0, 0, 0, rear, 0.28);
  const mid = new THREE.Group(); mid.position.set(0, 0, 0.42); hip.add(mid);                // the chest turns about the waist
  const chest = new THREE.Group(); mid.add(chest);
  part(0.9, 0.8, 0.9, tan, 0, 0.02, 0.36, chest, 0.3);
  part(0.5, 0.56, 0.2, white, 0, -0.06, 0.78, chest, 0.1);                                   // the chest blaze
  part(0.62, 0.4, 0.5, white, 0, -0.28, 0.4, chest, 0.14);                                   // a white belly
  // neck and head
  const neck = new THREE.Group(); neck.position.set(0, 0.36, 0.66); chest.add(neck);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 20), red); collar.rotation.x = Math.PI / 2 - 0.5; collar.position.set(0, 0.02, 0.02); collar.castShadow = true; neck.add(collar);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14), brass); tag.rotation.x = Math.PI / 2 - 0.3; tag.position.set(0, -0.22, 0.36); tag.castShadow = true; neck.add(tag);
  const head = new THREE.Group(); head.position.set(0, 0.34, 0.14); neck.add(head);
  part(1.06, 0.92, 0.94, tan, 0, 0.22, 0.12, head, 0.3);
  part(0.16, 0.46, 0.5, white, 0, 0.4, 0.38, head, 0.06);                                     // a thin white stripe up the forehead
  const snout = new THREE.Group(); snout.position.set(0, 0.02, 0.6); head.add(snout);
  part(0.5, 0.38, 0.46, white, 0, 0, 0.08, snout, 0.15);
  part(0.24, 0.18, 0.16, black, 0, 0.14, 0.36, snout, 0.07);                                  // nose
  const jaw = new THREE.Group(); jaw.position.set(0, -0.16, 0.0); snout.add(jaw);
  part(0.42, 0.14, 0.42, white, 0, -0.05, 0.1, jaw, 0.06);
  const tongue = part(0.2, 0.05, 0.3, pink, 0, 0.02, 0.24, jaw, 0.02);
  // eyes: big, dark, with a highlight; closed = a thin dark arc (a flattened box)
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.3, 0.3, 0.58); head.add(e);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), black); ball.scale.set(1, 1.15, 0.5); e.add(ball);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hi.position.set(-0.04, 0.06, 0.07); e.add(hi);
    const lid = part(0.34, 0.07, 0.06, tanD, 0, 0, 0.05, e, 0.02); lid.visible = false;
    const brow = part(0.2, 0.07, 0.06, tanD, s * 0.02, 0.26, 0.0, e, 0.02);
    eyes.push({ e, ball, hi, lid, brow });
  }
  // ears: the left (+x, her left) white and up; the right tan and folded over
  const earL = new THREE.Group(); earL.position.set(0.36, 0.66, -0.02); head.add(earL); part(0.34, 0.52, 0.14, white, 0, 0.22, 0, earL, 0.07);
  const earR = new THREE.Group(); earR.position.set(-0.36, 0.66, -0.02); head.add(earR); part(0.34, 0.3, 0.14, tan, 0, 0.13, 0, earR, 0.07);
  const earTip = new THREE.Group(); earTip.position.set(0, 0.27, 0.04); earR.add(earTip); part(0.32, 0.28, 0.12, tanD, 0, -0.1, 0.1, earTip, 0.06); earTip.rotation.x = 0.9;
  // legs: a pivot at the shoulder / hip, a white sock on each
  const legs = [];
  const leg = (parent, x, z) => { const p = new THREE.Group(); p.position.set(x, -0.3, z); parent.add(p); part(0.26, 0.5, 0.28, tan, 0, -0.2, 0, p, 0.09); const paw = part(0.3, 0.2, 0.36, white, 0, -0.42, 0.04, p, 0.09); legs.push(p); return { p, paw }; };
  leg(chest, 0.27, 0.52); leg(chest, -0.27, 0.52); leg(rear, 0.27, -0.12); leg(rear, -0.27, -0.12);
  // tail: two segments, a white tip
  const tail = new THREE.Group(); tail.position.set(0, 0.26, -0.4); rear.add(tail); part(0.16, 0.42, 0.16, tan, 0, 0.2, 0, tail, 0.07);
  const tail2 = new THREE.Group(); tail2.position.set(0, 0.4, 0); tail.add(tail2); part(0.14, 0.3, 0.14, white, 0, 0.13, 0, tail2, 0.06);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const D = { root, pose, hip, rear, mid, chest, neck, head, snout, jaw, tongue, eyes, earL, earR, earTip, legs, tail, tail2 };
  // set(): every number optional. gait: 0 = stand, phase advances a bounding run; lie: 0..1 belly down; curl: 0..1 nose to tail
  D.set = (o = {}) => {
    const { x = 0, y = 0, z = 0, yaw = 0, scale = 1, phase = 0, run = 0, lie = 0, curl = 0, sit = 0, pitch = 0, roll = 0, headYaw = 0, headPitch = 0, tilt = 0,
      wag = 0, t = 0, eyes: ey = 'open', mouth = 0, ears = 0, breathe = 0, tuck = 0, stretch = 0 } = o;
    root.position.set(x, y, z); root.rotation.set(0, yaw, 0); root.scale.setScalar(scale);
    const bound = Math.sin(phase), lift = run * Math.max(0, Math.sin(phase + 0.6)) * 0.22;
    const down = lie * 0.44 + sit * 0.0;
    pose.position.y = lift - down; pose.rotation.set(pitch + run * bound * 0.1, 0, roll);
    hip.rotation.set(-sit * 0.75, 0, 0); hip.position.y = 0.78 - sit * 0.2;
    // curl: the rear swings round one way, the chest and head the other, until nose meets tail
    rear.rotation.y = -curl * 0.75; mid.rotation.set(sit * 0.5, curl * 0.85, 0); neck.position.y = 0.36 - lie * 0.3; neck.rotation.set(-0.25 + headPitch * 0.5 + lie * 0.55, headYaw * 0.5 + curl * 0.6, tilt * 0.5);
    head.rotation.set(headPitch * 0.5 + lie * 0.2, headYaw * 0.5 + curl * 0.45, tilt * 0.5 + curl * 0.12);
    const br = 1 + breathe * 0.035; chest.scale.set(br, br, 1); rear.scale.set(1 + breathe * 0.02, 1 + breathe * 0.025, 1);
    // legs: a bound (front pair together, back pair together, a beat apart); lying, they fold forward and flat
    const fr = run * Math.sin(phase) * 0.95, bk = run * Math.sin(phase + 2.3) * 0.95;
    const fold = lie;
    legs[0].rotation.x = fr - fold * 1.35 - tuck * 0.9 + stretch * -0.9; legs[1].rotation.x = fr * 0.92 + run * 0.12 - fold * 1.35 - tuck * 0.9 + stretch * -0.9;
    legs[2].rotation.x = bk + fold * 1.35 + sit * 1.3 + tuck * 0.9 + stretch * 0.9; legs[3].rotation.x = bk * 0.92 - run * 0.12 + fold * 1.35 + sit * 1.3 + tuck * 0.9 + stretch * 0.9;
    legs.forEach((l, i) => { l.scale.y = 1 - fold * 0.35; l.rotation.z = (i % 2 ? -1 : 1) * fold * 0.25; });
    tail.rotation.set(-0.5 - run * 0.4 + lie * 0.9 + curl * 0.3, 0, Math.sin(t * 17) * 0.75 * wag + curl * 0.9); tail2.rotation.set(-0.3 + lie * 0.4, 0, Math.sin(t * 17 - 0.7) * 0.5 * wag + curl * 0.8);
    earL.rotation.set(-0.12 - run * 0.5 * Math.max(0, bound) - ears * 0.7, 0, -0.12 - ears * 0.2); earR.rotation.set(-0.1 - run * 0.4 * Math.max(0, bound), 0, 0.14); earTip.rotation.x = 0.9 + run * 0.5 * Math.max(0, -bound);
    jaw.rotation.x = mouth * 0.5; tongue.visible = mouth > 0.25; tongue.position.z = 0.24 + mouth * 0.06;
    const closed = ey === 'closed', happy = ey === 'happy';
    eyes.forEach(({ ball, hi, lid }) => { ball.visible = !closed; hi.visible = !closed; lid.visible = closed; ball.scale.set(1, happy ? 0.75 : 1.15, 0.5); });
    return D;
  };
  D.set({});
  return D;
}

// re-exports for the director
export { PFS };
