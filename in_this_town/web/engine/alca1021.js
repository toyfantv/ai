// ep1021 "How a Shed Becomes Alcatraz" sets (remake of Liam3d's 8h033m3Wfr4). Metres inside groups scaled by S (3.4 studs a metre).
//   FIELD (origin): grass, trees, the plank shed (its side wall bursts out), the stone cell (built block by block, iron then steel bars,
//     two back blocks pushed out), a perimeter wall to climb.
//   BLOCK (BX, 0, 0): two tiers of cells back to back (each cell drops in), the hall rising round them, a gun-gallery cage that lifts.
//   DINER (DX, 0, 0): long tables, benches, ceiling hatches with tear-gas canisters, the green spoon board.
//   ISLAND (IX, 0, IZ): a rock in a cold bay (ice floes), the prison on top, a watchtower, a searchlight, the metal detector, a city across
//     the water. The sea's surface is at SEA_Y (the island top is y = 0).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3 } from './core.js';
import { S, hash, canvasTex } from './toaster769.js';

export const BX = 70, DX = 140, IX = -420, IZ = 0, SEA_Y = -11;
export const SHED = { w: 2.0, d: 1.8, h: 2.25 };
export const CELL = { w: 2.6, d: 2.6, h: 2.6, t: 0.32, win: { y0: 1.2, y1: 1.92, w: 0.8 } };
export const BLK = { n: 6, cw: 2.2, cd: 2.5, ch: 2.7, walk: 1.1 };
export const HALL = { x0: -14, x1: 14, z0: -10, z1: 10, h: 10.5 };
export const GAL = { x: 12.4, y: 6.2, d: 2.2, z0: -3.6, z1: 3.6 };
export const DIN = { x0: -9, x1: 9, z0: -7, z1: 7, h: 6.2 };
export const WALLZ = -22;   // the perimeter wall the escapee climbs (near the block, field side)

// ---------------- materials ----------------
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
function noiseFill(g, w, h, base, n, a = 0.08, sz = 3) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = hash(i * 1.7) > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${a * hash(i * 3.1)})`; g.fillRect(hash(i * 5.3) * w, hash(i * 7.9) * h, sz * (0.5 + hash(i)), sz * (0.5 + hash(i * 2))); } }
export const TX = {};
function makeTextures() {
  TX.plank = canvasTex(256, 512, (g, w, h) => { noiseFill(g, w, h, '#9a6436', 900, 0.1, 4); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(70,38,16,${0.18 + 0.2 * hash(i)})`; g.lineWidth = 1 + 2 * hash(i * 3); g.beginPath(); const x = hash(i * 9) * w; g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.7, x + 4, h); g.stroke(); } g.fillStyle = 'rgba(40,20,8,0.5)'; g.fillRect(0, 0, 4, h); g.fillRect(w - 4, 0, 4, h); });
  TX.stone = canvasTex(256, 256, (g, w, h) => { noiseFill(g, w, h, '#b8b7b3', 2600, 0.12, 3); g.strokeStyle = 'rgba(60,55,48,0.45)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(80,72,60,0.18)'; g.beginPath(); g.moveTo(hash(i) * w, hash(i * 2) * h); g.lineTo(hash(i * 3) * w, hash(i * 4) * h); g.stroke(); } });
  TX.concrete = rep(canvasTex(256, 256, (g, w, h) => { noiseFill(g, w, h, '#e6dfd2', 3000, 0.06, 2); }), 2, 2);
  TX.floor = rep(canvasTex(512, 512, (g, w, h) => { noiseFill(g, w, h, '#cfc7b8', 5000, 0.07, 2); g.strokeStyle = 'rgba(90,80,64,0.25)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }), 10, 10);
  TX.grass = rep(canvasTex(512, 512, (g, w, h) => { noiseFill(g, w, h, '#6fae3e', 9000, 0.12, 3); for (let i = 0; i < 1600; i++) { g.strokeStyle = hash(i) > 0.5 ? 'rgba(150,210,80,0.35)' : 'rgba(40,90,20,0.3)'; g.lineWidth = 1; const x = hash(i * 3.3) * w, y = hash(i * 7.7) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 * (hash(i * 9) - 0.5), y - 5); g.stroke(); } }), 60, 60);
  TX.rock = rep(canvasTex(256, 256, (g, w, h) => { noiseFill(g, w, h, '#4a4640', 3500, 0.16, 4); for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(20,18,16,0.35)'; g.lineWidth = 2; g.beginPath(); const x = hash(i * 5) * w; g.moveTo(x, 0); g.lineTo(x + 30 * (hash(i) - 0.5), h); g.stroke(); } }), 6, 2);
  TX.brick = rep(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9c6a6'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 32; g.fillStyle = `hsl(35, 35%, ${68 + 10 * hash(r * 9 + c)}%)`; g.fillRect(x + 2, y + 2, 60, 28); } }), 6, 3);
}

function bx(p, w, h, d, m, x, y, z, o = {}) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (o.ry) b.rotation.y = o.ry; if (o.rx) b.rotation.x = o.rx; if (o.rz) b.rotation.z = o.rz; b.castShadow = o.cast !== false; b.receiveShadow = true; p.add(b); return b; }
function cy(p, r, h, m, x, y, z, o = {}) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, o.r1 ?? r, h, o.seg ?? 12), m); c.position.set(x, y, z); if (o.rx) c.rotation.x = o.rx; if (o.rz) c.rotation.z = o.rz; c.castShadow = true; c.receiveShadow = true; p.add(c); return c; }
// a set of vertical bars as one mesh: xs (centres), y0..y1, at z; plus horizontal bands at ys
function barsGeo(xs, y0, y1, z, r, bands = [], bx0, bx1) {
  const gs = xs.map((x) => new THREE.CylinderGeometry(r, r, y1 - y0, 10).translate(x, (y0 + y1) / 2, z));
  for (const y of bands) gs.push(new THREE.BoxGeometry(bx1 - bx0, r * 2.2, r * 1.6).translate((bx0 + bx1) / 2, y, z));
  return mergeGeometries(gs);
}

export const IRON = () => std('#3a3430', { roughness: 0.55, metalness: 0.6 });
export const STEEL = () => new THREE.MeshStandardMaterial({ color: '#eef2f6', metalness: 1, roughness: 0.12, envMapIntensity: 1.6 });

// ---------------- the field ----------------
export function field(R) {
  makeTextures();
  const O = {};
  const gm = std('#ffffff', { map: TX.grass, roughness: 0.95 });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), gm); gr.position.set(60, 0, 0); gr.receiveShadow = true; R.add(gr); O.grass = gr;
  // the shed: vertical boards on a frame, a gable roof, a door with a padlock. The +x side wall's boards burst out.
  { const g = new THREE.Group(); R.add(g); O.shed = g; const { w, d, h } = SHED;
    const wood = std('#ffffff', { map: TX.plank, roughness: 0.85 }), dark = std('#5e3a1c', { roughness: 0.85 }), metal = std('#8a8a86', { metalness: 0.8, roughness: 0.35 }), brass = std('#c9a23a', { metalness: 0.9, roughness: 0.3 });
    const nb = (len) => Math.round(len / 0.2);
    const board = (gx, x, z, ry, len) => { const b = bx(gx, 0.19, h, 0.04, wood, x, h / 2, z, { ry }); return b; };
    // back (-z), left (-x) walls: static
    for (let i = 0; i < nb(w); i++) board(g, -w / 2 + 0.1 + i * 0.2, -d / 2, 0);
    for (let i = 0; i < nb(d); i++) board(g, -w / 2, -d / 2 + 0.1 + i * 0.2, Math.PI / 2);
    // front (+z): boards round the door
    for (let i = 0; i < nb(w); i++) { const x = -w / 2 + 0.1 + i * 0.2; if (x > -0.45 && x < 0.55) continue; board(g, x, d / 2, 0); }
    bx(g, w + 0.06, 0.08, 0.06, dark, 0, h - 0.04, d / 2 + 0.02); bx(g, w + 0.06, 0.08, 0.06, dark, 0, 0.04, d / 2 + 0.02);
    // the door (hinged on its left), a hasp and a padlock
    const door = new THREE.Group(); door.position.set(-0.4, 0, d / 2 + 0.02); g.add(door); O.door = door;
    for (let i = 0; i < 5; i++) bx(door, 0.195, h - 0.12, 0.04, wood, 0.1 + i * 0.2, (h - 0.12) / 2 + 0.04, 0);
    bx(door, 0.98, 0.1, 0.05, dark, 0.5, 0.6, 0.03); bx(door, 0.98, 0.1, 0.05, dark, 0.5, 1.7, 0.03); bx(door, 0.1, 1.45, 0.05, dark, 0.5, 1.15, 0.03, { rz: 0.75 });
    bx(door, 0.16, 0.05, 0.04, metal, 0.92, 1.1, 0.06); bx(door, 0.04, 0.12, 0.04, std('#2a2a2a', { metalness: 0.5, roughness: 0.4 }), 0.8, 1.05, 0.08);
    bx(g, 0.07, 0.12, 0.05, metal, 0.66, 1.1, d / 2 + 0.06);
    const lock = new THREE.Group(); lock.position.set(0.66, 1.02, d / 2 + 0.1); g.add(lock); O.lock = lock;
    bx(lock, 0.09, 0.1, 0.035, brass, 0, -0.04, 0); const sh = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16, Math.PI), metal); sh.position.y = 0.01; lock.add(sh); O.shackle = sh;
    // the +x wall: boards that fly
    O.flyB = [];
    for (let i = 0; i < nb(d); i++) { const z = -d / 2 + 0.1 + i * 0.2; const bb = new THREE.Group(); bb.position.set(w / 2, h / 2, z); g.add(bb); bx(bb, 0.04, h, 0.19, wood, 0, 0, 0); O.flyB.push({ g: bb, z, s: hash(i * 4.1 + 1) }); }
    // roof: two slopes and a ridge; corner posts
    const rf = std('#4a3424', { roughness: 0.8 });
    for (const s of [-1, 1]) { const p = bx(g, w + 0.36, 0.06, d / 2 + 0.24, rf, 0, h + 0.27, s * (d / 4 + 0.06), { rx: s * 0.52 }); void p; }
    bx(g, w + 0.36, 0.08, 0.1, dark, 0, h + 0.52, 0);
    for (const sx of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, 0.55); tri.lineTo(-d / 2, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), std('#ffffff', { map: TX.plank, side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; m.position.set(sx * w / 2, h, 0); m.castShadow = true; g.add(m); }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, 0.08, h, 0.08, dark, x * (w / 2 + 0.02), h / 2, z * (d / 2 + 0.02));
    O.shedRoofGroup = g;
  }
  // the stone cell: courses of blocks, a window in the front (+z), a roof slab. Every block knows its build order.
  { const g = new THREE.Group(); R.add(g); O.cell = g; const { w, d, h, t } = CELL, W0 = CELL.win;
    const tints = ['#c8c8c6', '#bcbcb9', '#d2d2cf', '#b2b2ae'].map((c) => std(c, { map: TX.stone, roughness: 0.9 }));
    O.blocks = []; const BH = 0.4, BL = 0.65;
    const courses = Math.round(h / BH);
    for (let r = 0; r < courses; r++) {
      const y = r * BH + BH / 2;
      // four walls as runs of blocks; corners overlap by course parity
      const runs = [[-w / 2, w / 2, d / 2 - t / 2, 0, 'f'], [-w / 2, w / 2, -d / 2 + t / 2, 0, 'b'], [-d / 2 + t, d / 2 - t, -w / 2 + t / 2, 1, 'l'], [-d / 2 + t, d / 2 - t, w / 2 - t / 2, 1, 'r']];
      for (const [a0, a1, c, side, nm] of runs) {
        const L = a1 - a0, n = Math.max(1, Math.round(L / BL)), bl = L / n, off = (r % 2) * bl * 0.5;
        let cuts = []; for (let i = 0; i <= n; i++) cuts.push(a0 + Math.min(L, Math.max(0, i * bl - off)));
        if (r % 2) cuts.push(a1); cuts = [...new Set(cuts.map((v) => +v.toFixed(4)))].sort((p, q) => p - q);
        for (let i = 0; i < cuts.length - 1; i++) {
          const p0 = cuts[i], p1 = cuts[i + 1], len = p1 - p0 - 0.012, mid = (p0 + p1) / 2; if (len < 0.05) continue;
          if (nm === 'f' && y > W0.y0 && y < W0.y1 && Math.abs(mid) < W0.w / 2 + len / 2 - 0.01) {   // the window opening: trim around it
            const L0 = p0, L1 = Math.min(p1, -W0.w / 2), Rr0 = Math.max(p0, W0.w / 2), Rr1 = p1;
            for (const [q0, q1] of [[L0, L1], [Rr0, Rr1]]) if (q1 - q0 > 0.05) { const m = bx(g, q1 - q0 - 0.012, BH - 0.012, t, tints[(r * 7 + i) % 4], (q0 + q1) / 2, y, c); O.blocks.push({ m, r, side: nm, a: (q0 + q1) / 2, y }); }
            continue;
          }
          const m = side ? bx(g, t, BH - 0.012, len, tints[(r * 5 + i) % 4], c, y, mid) : bx(g, len, BH - 0.012, t, tints[(r * 3 + i) % 4], mid, y, c);
          O.blocks.push({ m, r, side: nm, a: mid, y });
        }
      }
    }
    for (const b of O.blocks) { b.p0 = b.m.position.clone(); const ang = b.side === 'f' ? b.a : b.side === 'r' ? w / 2 + d / 2 - b.a : b.side === 'b' ? w + d - b.a : 2 * w + d + b.a; b.order = b.r + ((ang + 6) % 10) / 10; }
    // the two blocks low in the back wall that get pushed out
    O.backOut = O.blocks.filter((b) => b.side === 'b' && b.r === 0 && Math.abs(b.a) < 0.7).slice(0, 2);
    if (O.backOut.length < 2) O.backOut = O.blocks.filter((b) => b.side === 'b' && b.r <= 1 && Math.abs(b.a) < 0.7).slice(0, 2);
    O.roof = bx(g, w + 0.2, 0.22, d + 0.2, std('#aeaeab', { map: TX.stone, roughness: 0.9 }), 0, h + 0.11, 0);
    // a sill and lintel
    bx(g, W0.w + 0.2, 0.08, t + 0.1, std('#a39b8a', { map: TX.stone }), 0, W0.y0 - 0.0, d / 2 - t / 2);
    // iron bars (dull) and the super-hard steel bars (chrome)
    const xs = [-0.27, -0.09, 0.09, 0.27];
    O.iron = new THREE.Mesh(mergeGeometries([barsGeo([-0.27, 0.09, 0.27], W0.y0 - 0.02, W0.y1 + 0.02, d / 2 - t / 2, 0.022, [W0.y0 + 0.36], -W0.w / 2, W0.w / 2), barsGeo([-0.09], W0.y0 + 0.34, W0.y1 + 0.02, d / 2 - t / 2, 0.022)]), IRON()); O.iron.castShadow = true; g.add(O.iron);
    O.ironCut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 10), O.iron.material); O.ironCut.position.set(-0.09, W0.y0 + 0.17, d / 2 - t / 2); g.add(O.ironCut); O.ironCut.visible = false;
    O.steel = new THREE.Mesh(barsGeo([-0.3, -0.18, -0.06, 0.06, 0.18, 0.3], W0.y0 - 0.02, W0.y1 + 0.02, d / 2 - t / 2, 0.03, [W0.y0 + 0.24, W0.y0 + 0.5], -W0.w / 2, W0.w / 2), STEEL()); O.steel.castShadow = true; g.add(O.steel);
    // inside: a cot and a bucket
    const cot = new THREE.Group(); cot.position.set(-0.75, 0, -0.4); g.add(cot); bx(cot, 0.75, 0.08, 1.8, std('#6b6f78'), 0, 0.42, 0); bx(cot, 0.7, 0.1, 1.7, std('#8a96a8'), 0, 0.5, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(cot, 0.05, 0.42, 0.05, std('#3a3a3a', { metalness: 0.6 }), x * 0.33, 0.21, z * 0.85);
    cy(g, 0.14, 0.3, std('#7a7f86', { metalness: 0.7, roughness: 0.4 }), 0.8, 0.15, -0.8, { r1: 0.12 });
  }
  // the perimeter wall (the climb, 37.4 s): a tall concrete wall with a lip
  { const g = new THREE.Group(); g.position.set(BX, 0, WALLZ); R.add(g); O.pwall = g;
    const cm = std('#ffffff', { map: TX.concrete, roughness: 0.9 });
    bx(g, 40, 3.4, 0.4, cm, 0, 1.7, 0); bx(g, 40, 0.14, 0.6, std('#cfc8ba'), 0, 3.45, 0);
    for (let i = -10; i <= 10; i++) bx(g, 0.5, 3.6, 0.55, std('#ddd6c8', { map: TX.concrete }), i * 2, 1.8, 0.05);
  }
  return O;
}

// ---------------- the cell block in its hall ----------------
export function block(R) {
  const O = {}; const g = new THREE.Group(); g.position.set(BX, 0, 0); R.add(g); O.g = g;
  const { n, cw, cd, ch, walk } = BLK, L = n * cw;
  const wallM = std('#ffffff', { map: TX.concrete, roughness: 0.85 }), slabM = std('#d8d0c0', { roughness: 0.8 }), barM = IRON();
  O.cells = [];
  for (let tier = 0; tier < 2; tier++) for (let side = -1; side <= 1; side += 2) for (let i = 0; i < n; i++) {
    const c = new THREE.Group(); const x = -L / 2 + cw / 2 + i * cw, y = tier * ch, z = side * cd / 2;
    c.position.set(x, y, z); g.add(c);
    // walls: the back (z = 0 side), two sides, floor/ceiling slabs; the front is bars with a door
    bx(c, cw, ch, 0.16, wallM, 0, ch / 2, -side * (cd / 2 - 0.08));
    for (const sx of [-1, 1]) bx(c, 0.14, ch, cd, wallM, sx * (cw / 2 - 0.07), ch / 2, 0);
    bx(c, cw, 0.14, cd, slabM, 0, 0.07, 0); bx(c, cw, 0.14, cd, slabM, 0, ch - 0.07, 0);
    const xs = []; for (let k = 0; k < 11; k++) xs.push(-cw / 2 + 0.17 + k * (cw - 0.34) / 10);
    const bars = new THREE.Mesh(barsGeo(xs, 0.14, ch - 0.14, side * (cd / 2 - 0.03), 0.018, [0.9, ch - 0.3], -cw / 2 + 0.1, cw / 2 - 0.1), barM); bars.castShadow = true; c.add(bars);
    // a bunk and a sink inside
    bx(c, 0.7, 0.1, 1.6, std('#7c8794'), cw / 2 - 0.5, 0.55, -side * 0.35); bx(c, 0.66, 0.1, 1.5, std('#9fb1c6'), cw / 2 - 0.5, 0.63, -side * 0.35);
    bx(c, 0.05, 0.55, 0.05, std('#3a3a3a'), cw / 2 - 0.18, 0.3, -side * 0.35 + 0.7); bx(c, 0.05, 0.55, 0.05, std('#3a3a3a'), cw / 2 - 0.18, 0.3, -side * 0.35 - 0.7);
    bx(c, 0.4, 0.3, 0.3, std('#e8eef2', { roughness: 0.3 }), -cw / 2 + 0.4, 0.75, -side * (cd / 2 - 0.3));
    O.cells.push({ g: c, tier, side, i, p0: c.position.clone(), order: tier * 1.2 + i * 0.16 + (side > 0 ? 0 : 0.08) });
  }
  // the upper walkway with railings on both sides
  O.walkway = new THREE.Group(); g.add(O.walkway);
  for (const side of [-1, 1]) {
    bx(O.walkway, L + 0.4, 0.12, walk, slabM, 0, ch - 0.06, side * (cd + walk / 2));
    const xs = []; for (let k = 0; k <= 48; k++) xs.push(-L / 2 - 0.15 + k * (L + 0.3) / 48);
    const r = new THREE.Mesh(barsGeo(xs, ch, ch + 1.0, side * (cd + walk - 0.05), 0.016, [ch + 0.98, ch + 0.5], -L / 2 - 0.2, L / 2 + 0.2), barM); r.castShadow = true; O.walkway.add(r);
  }
  // stairs at the -x end
  { const st = new THREE.Group(); st.position.set(-L / 2 - 0.9, 0, cd + walk / 2); O.walkway.add(st); for (let k = 0; k < 9; k++) bx(st, 1.0, 0.12, 0.28, slabM, 0, 0.3 * (k + 1) - 0.06, -0.3 * k + 1.2, { ry: 0 }); }
  // the hall: floor, walls with tall barred windows, a roof with skylights
  O.hall = new THREE.Group(); g.add(O.hall);
  const H = HALL, hw = std('#ffffff', { map: TX.concrete, roughness: 0.9 });
  O.floor = bx(g, H.x1 - H.x0 + 2, 0.1, H.z1 - H.z0 + 2, std('#ffffff', { map: TX.floor, roughness: 0.7 }), 0, -0.035, 0, { cast: false });
  O.walls = [];
  const win = (wallG, len, axis) => {   // a wall split around tall window openings (2 m wide, 1.2..7.4 high), bars in each
    const n = Math.floor(len / 4.5), step = len / n, parts = [];
    for (let k = 0; k < n; k++) { const c = -len / 2 + step * (k + 0.5); parts.push(c); }
    let prev = -len / 2;
    for (const c of parts) { const a = c - 1.0, b = c + 1.0; bx(wallG, a - prev, H.h, 0.4, hw, (prev + a) / 2, H.h / 2, 0); bx(wallG, 2.0, 1.2, 0.4, hw, c, 0.6, 0); bx(wallG, 2.0, H.h - 7.4, 0.4, hw, c, (7.4 + H.h) / 2, 0); prev = b;
      const xs = []; for (let k = 0; k < 7; k++) xs.push(c - 0.9 + k * 0.3); const bb = new THREE.Mesh(barsGeo(xs, 1.2, 7.4, 0, 0.03, [2.8, 4.4, 6.0], c - 1, c + 1), barM); bb.castShadow = true; wallG.add(bb);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(2, 6.2), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, depthWrite: false })); gl.position.set(c, 4.3, -0.12); gl.castShadow = false; gl.userData.noAO = true; wallG.add(gl); }
    bx(wallG, len / 2 - prev, H.h, 0.4, hw, (prev + len / 2) / 2, H.h / 2, 0);
  };
  for (const zs of [H.z0, H.z1]) { const w = new THREE.Group(); w.position.set(0, 0, zs); if (zs > 0) w.rotation.y = Math.PI; O.hall.add(w); win(w, H.x1 - H.x0, 'x'); O.walls.push(w); }
  for (const xs of [H.x0, H.x1]) { const w = new THREE.Group(); w.position.set(xs, 0, 0); w.rotation.y = xs < 0 ? Math.PI / 2 : -Math.PI / 2; O.hall.add(w); bx(w, H.z1 - H.z0 + 0.4, H.h, 0.4, hw, 0, H.h / 2, 0); O.walls.push(w);
    for (const zz of [-6, 0, 6]) { const xsb = []; for (let k = 0; k < 4; k++) xsb.push(zz - 0.45 + k * 0.3); }
  }
  // roof: a slab with skylight openings (glass), steel trusses under it
  O.roof = new THREE.Group(); g.add(O.roof);
  { const rm = std('#9a948a', { roughness: 0.85 }); const len = H.x1 - H.x0 + 0.8, dep = H.z1 - H.z0 + 0.8;
    bx(O.roof, len, 0.3, dep * 0.3, rm, 0, H.h + 0.15, -dep * 0.35); bx(O.roof, len, 0.3, dep * 0.3, rm, 0, H.h + 0.15, dep * 0.35);
    for (let k = 0; k < 7; k++) { const x = -len / 2 + len / 14 + k * len / 7; bx(O.roof, len / 7 * 0.45, 0.3, dep * 0.4 + 0.02, rm, x - len / 28 - len / 7 * 0.275, H.h + 0.15, 0); }
    bx(O.roof, len, 0.3, dep * 0.4, std('#a8d0ee', { transparent: true, opacity: 0.25, roughness: 0.05 }), 0, H.h + 0.12, 0, { cast: false });
    for (let k = -6; k <= 6; k += 2) bx(O.roof, 0.18, 0.5, dep, std('#5a5c60', { metalness: 0.6, roughness: 0.4 }), k * 2, H.h - 0.25, 0);
    for (const x of [-9, -3, 3, 9]) { bx(O.roof, 0.6, 0.06, 2.4, std('#fff6e0', { emissive: '#ffd8a0', emissiveIntensity: 1.2 }), x, H.h - 0.55, -4.5, { cast: false }); bx(O.roof, 0.6, 0.06, 2.4, std('#fff6e0', { emissive: '#ffd8a0', emissiveIntensity: 1.2 }), x, H.h - 0.55, 4.5, { cast: false }); }
  }
  // the key cabinet on the end wall (green), the gun gallery cage
  { const kc = new THREE.Group(); kc.position.set(H.x1 - 0.25, 0, -6.2); kc.rotation.y = -Math.PI / 2; g.add(kc); O.keys = kc;
    const gm = std('#2f5a3a', { roughness: 0.6 }); for (let k = 0; k < 4; k++) { bx(kc, 0.8, 1.2, 0.08, gm, -1.2 + k * 0.82, 1.8, 0); for (let j = 0; j < 4; j++) bx(kc, 0.06, 0.18, 0.03, std('#d8d0b8', { metalness: 0.7, roughness: 0.3 }), -1.45 + k * 0.82 + j * 0.15, 1.85, 0.06); } }
  { const cg = new THREE.Group(); g.add(cg); O.gallery = cg; const G = GAL, len = G.z1 - G.z0;
    const plate = std('#3d4046', { metalness: 0.7, roughness: 0.45 });
    bx(cg, G.d, 0.12, len, plate, 0, 0, 0);
    const xsF = []; for (let k = 0; k <= 22; k++) xsF.push(-len / 2 + k * len / 22);
    const front = new THREE.Mesh(barsGeo(xsF, 0, 2.4, 0, 0.022, [1.05, 2.38], -len / 2, len / 2), IRON()); front.rotation.y = Math.PI / 2; front.position.x = -G.d / 2; front.castShadow = true; cg.add(front);
    for (const s of [-1, 1]) { const xs = []; for (let k = 0; k <= 5; k++) xs.push(-G.d / 2 + k * G.d / 5); const sd = new THREE.Mesh(barsGeo(xs, 0, 2.4, s * len / 2, 0.022, [1.05, 2.38], -G.d / 2, G.d / 2), IRON()); sd.castShadow = true; cg.add(sd); }
    const top = new THREE.Mesh(barsGeo(xsF, 0, G.d, 0, 0.018, [], 0, 0), IRON()); top.rotation.set(Math.PI / 2, 0, Math.PI / 2); top.position.set(-G.d / 2, 2.4, 0); cg.add(top);
    for (const s of [-1, 1]) bx(cg, 0.12, 0.12, 0.6, plate, G.d / 2 - 0.06, -0.1, s * len * 0.35);   // brackets to the wall
    O.galleryRig = cg;
  }
  return O;
}

// ---------------- the dining hall ----------------
export function diner(R) {
  const O = {}; const g = new THREE.Group(); g.position.set(DX, 0, 0); R.add(g); O.g = g; const D = DIN;
  const wm = std('#ffffff', { map: TX.concrete, roughness: 0.9 });
  bx(g, D.x1 - D.x0, 0.1, D.z1 - D.z0, std('#ffffff', { map: TX.floor, roughness: 0.7 }), 0, -0.035, 0, { cast: false });
  bx(g, D.x1 - D.x0, D.h, 0.3, wm, 0, D.h / 2, D.z0);
  bx(g, 0.3, D.h, D.z1 - D.z0, wm, D.x0, D.h / 2, 0);
  bx(g, 0.3, D.h, D.z1 - D.z0, wm, D.x1, D.h / 2, 0);
  // the +z wall with tall barred windows (the key light comes through them)
  { const w = new THREE.Group(); w.position.set(0, 0, D.z1); g.add(w); const len = D.x1 - D.x0; let prev = -len / 2;
    for (const c of [-6, -2, 2, 6]) { bx(w, c - 0.8 - prev, D.h, 0.3, wm, (prev + c - 0.8) / 2, D.h / 2, 0); bx(w, 1.6, 1.0, 0.3, wm, c, 0.5, 0); bx(w, 1.6, D.h - 5.0, 0.3, wm, c, (5.0 + D.h) / 2, 0); prev = c + 0.8;
      const xs = []; for (let k = 0; k < 6; k++) xs.push(c - 0.7 + k * 0.28); const bb = new THREE.Mesh(barsGeo(xs, 1.0, 5.0, 0, 0.025, [2.4, 3.8], c - 0.8, c + 0.8), IRON()); bb.castShadow = true; w.add(bb); }
    bx(w, len / 2 - prev, D.h, 0.3, wm, (prev + len / 2) / 2, D.h / 2, 0); }
  // ceiling: a slab with skylights and two hatches the canisters drop from
  const cm = std('#4a4c52', { roughness: 0.8 });
  O.hatches = [[-3.2, -0.5], [3.2, -0.5]];
  bx(g, D.x1 - D.x0, 0.25, 3.2, cm, 0, D.h + 0.12, D.z0 + 1.6); bx(g, D.x1 - D.x0, 0.25, 3.2, cm, 0, D.h + 0.12, D.z1 - 1.6);
  { const zc = 0, dep = D.z1 - D.z0 - 6.4; for (const [x0, x1] of [[D.x0, -6], [-5, -4.2], [-2.2, 2.2], [4.2, 5], [6, D.x1]]) bx(g, x1 - x0, 0.25, dep, cm, (x0 + x1) / 2, D.h + 0.12, zc); }
  for (const x of [-5.5, 5.5]) bx(g, 1.0, 0.25, dep(D), std('#bfe4ff', { transparent: true, opacity: 0.3, roughness: 0.05 }), x, D.h + 0.1, 0, { cast: false });
  function dep(D) { return D.z1 - D.z0 - 6.4; }
  for (const [x, z] of O.hatches) { bx(g, 1.4, 0.06, 1.4, std('#2a2c30', { metalness: 0.6 }), x, D.h - 0.02, z, { cast: false }); }
  for (const x of [-6, 0, 6]) bx(g, 2.6, 0.06, 0.4, std('#fff6e0', { emissive: '#ffd8a0', emissiveIntensity: 1.3 }), x, D.h - 0.05, 3.2, { cast: false });
  // the tear-gas canisters (brass), hanging on wires
  O.cans = O.hatches.map(([x, z]) => { const c = new THREE.Group(); c.position.set(x, D.h, z); g.add(c); const body = cy(c, 0.18, 0.55, std('#c9902e', { metalness: 0.8, roughness: 0.35 }), 0, -0.3, 0); cy(c, 0.19, 0.06, std('#3a3a3a', { metalness: 0.6 }), 0, -0.04, 0); cy(c, 0.19, 0.06, std('#3a3a3a', { metalness: 0.6 }), 0, -0.56, 0); cy(c, 0.06, 0.1, std('#2a2a2a'), 0, -0.63, 0); const wire = cy(c, 0.006, 1, std('#222'), 0, 0.5, 0); c.userData = { body, wire }; return c; });
  // tables: three long steel tables in two rows
  O.tables = []; const tm = std('#6e7682', { metalness: 0.6, roughness: 0.35 }), tl = std('#3c4048', { metalness: 0.5 });
  for (const z of [-2.6, 1.6]) for (const x of [-5, 0, 5]) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); bx(t, 3.6, 0.06, 0.9, tm, 0, 0.76, 0); for (const sx of [-1.5, 1.5]) bx(t, 0.08, 0.74, 0.7, tl, sx, 0.37, 0); O.tables.push(t);
    for (const s of [-1, 1]) { bx(t, 3.6, 0.06, 0.32, tm, 0, 0.45, s * 0.75); for (const sx of [-1.5, 1.5]) bx(t, 0.06, 0.44, 0.06, tl, sx, 0.22, s * 0.75); }
    for (let k = 0; k < 4; k++) { const tr = bx(t, 0.4, 0.03, 0.3, std('#b8c0c8', { metalness: 0.6, roughness: 0.3 }), -1.3 + k * 0.86, 0.8, 0.2); void tr; bx(t, 0.4, 0.03, 0.3, std('#b8c0c8', { metalness: 0.6, roughness: 0.3 }), -1.3 + k * 0.86, 0.8, -0.2); } }
  // the spoon board (green, a white spoon outline in each slot)
  { const b = new THREE.Group(); b.position.set(D.x0 + 0.2, 0, -3.6); b.rotation.y = Math.PI / 2; g.add(b); O.board = b;
    const tex = canvasTex(512, 384, (x, w, h) => { x.fillStyle = '#2f5d3e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1d3a26'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const cx = 40 + c * 61, cy0 = 30 + r * 118; x.strokeStyle = '#f2f2ea'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy0 + 22, 13, 20, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx, cy0 + 42); x.lineTo(cx, cy0 + 100); x.stroke(); } });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); pm.position.set(0, 1.7, 0.03); pm.receiveShadow = true; b.add(pm);
    bx(b, 2.5, 1.9, 0.05, std('#25402c'), 0, 1.7, 0);
    O.spoons = []; const sm = std('#dfe4e8', { metalness: 0.9, roughness: 0.25 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const s = new THREE.Group(); s.position.set(-1.2 + (40 + c * 61) / 512 * 2.4, 1.7 + 0.9 - (30 + r * 118 + 60) / 384 * 1.8, 0.06); b.add(s);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), sm); bowl.scale.set(0.8, 1.2, 0.35); bowl.position.y = 0.07; s.add(bowl); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.008), sm); hd.position.y = -0.04; s.add(hd); s.castShadow = true; O.spoons.push(s); }
    O.missing = O.spoons[13]; O.missing.visible = false;
    O.redSlot = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.42), new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: 0, toneMapped: false })); O.redSlot.position.copy(O.missing.position).add(v3(0, 0.0, -0.025)); b.add(O.redSlot);
  }
  return O;
}

// a prison knife (a shiv): a blade and a taped handle; a carving knife for the table
export function knife() { const g = new THREE.Group(); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.17, 0.005), std('#e8ecf0', { metalness: 1, roughness: 0.15 })); bl.position.y = 0.11; g.add(bl); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0105, 0.04, 4), bl.material); tip.position.y = 0.215; tip.scale.z = 0.25; g.add(tip); const h = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.09, 0.022), std('#3a2a1c')); g.add(h); g.traverse((o) => { o.castShadow = true; }); return g; }
export function blade() { const g = new THREE.Group(); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.004), std('#dfe6ec', { metalness: 1, roughness: 0.2 })); bl.position.x = 0.1; g.add(bl); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.004), bl.material); tip.position.x = 0.25; g.add(tip); const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.02), std('#c23a2a')); h.position.x = -0.03; g.add(h); g.userData.tip = tip; g.traverse((o) => { o.castShadow = true; }); return g; }
export function rifle() { const g = new THREE.Group(); const dk = std('#1e1e20', { metalness: 0.6, roughness: 0.4 }), wd = std('#6a3c1e', { roughness: 0.6 });
  bx(g, 0.05, 0.07, 0.45, wd, 0, -0.02, -0.25); bx(g, 0.045, 0.06, 0.3, dk, 0, 0.0, 0.1); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), dk); b.rotation.x = Math.PI / 2; b.position.set(0, 0.015, 0.48); g.add(b); bx(g, 0.04, 0.1, 0.05, dk, 0, -0.07, 0.04); bx(g, 0.04, 0.04, 0.2, wd, 0, -0.03, 0.3); return g; }
export function plank() { const g = new THREE.Group(); bx(g, 1.6, 0.06, 0.26, std('#ffffff', { map: TX.plank, roughness: 0.85 }), 0, 0, 0); return g; }

// ---------------- the island ----------------
export function island(R) {
  const O = {}; const g = new THREE.Group(); g.position.set(IX, 0, IZ); R.add(g); O.g = g;
  // the rock: a noisy prism, grass on top, dark rock cliffs to the sea
  const pts = [], N = 64; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = 46 + 7 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 7) + 2.5 * hash(i); pts.push([Math.cos(a) * r * 1.25, Math.sin(a) * r]); }
  const shp = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const top = new THREE.Mesh(new THREE.ShapeGeometry(shp, 8).rotateX(Math.PI / 2), std('#ffffff', { map: TX.grass, roughness: 0.95, side: THREE.DoubleSide })); top.receiveShadow = true; g.add(top);
  // cliff: a band from the top edge down past the sea, pushed out at the bottom, noisy
  { const pos = [], uv = [], idx = [], rows = 8;
    for (let i = 0; i <= N; i++) { const [x, z] = pts[i % N], a = Math.atan2(z, x); for (let r = 0; r <= rows; r++) { const k = r / rows, y = -k * (Math.abs(SEA_Y) + 4), out = 1 + 0.12 * k + 0.05 * Math.sin(i * 1.7 + r * 2.3) + 0.03 * hash(i * 13 + r); pos.push(x * out, y + 0.3 * Math.sin(i * 3 + r), z * out); uv.push(i / N * 8, k * 2); void a; } }
    for (let i = 0; i < N; i++) for (let r = 0; r < rows; r++) { const a = i * (rows + 1) + r, b = a + rows + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const cl = new THREE.Mesh(geo, std('#ffffff', { map: TX.rock, roughness: 0.95, side: THREE.DoubleSide })); cl.castShadow = true; cl.receiveShadow = true; g.add(cl); O.cliff = cl; }
  O.pts = pts;
  // the prison: a long three-storey cell house, an annex, a water tower; flat roofs
  { const p = new THREE.Group(); p.position.set(-6, 0, -4); g.add(p); O.prison = p; const br = std('#ffffff', { map: TX.brick, roughness: 0.85 });
    bx(p, 34, 9, 14, br, 0, 4.5, 0); bx(p, 34.6, 0.5, 14.6, std('#6a6058'), 0, 9.25, 0); bx(p, 30, 1.0, 1.6, std('#8a8a84'), 0, 9.9, 0);
    for (let k = 0; k < 6; k++) bx(p, 3.5, 0.4, 2.2, std('#b8b0a0'), -12 + k * 4.8, 9.8, 3.5);
    O.winMat = new THREE.MeshStandardMaterial({ color: '#2a3442', roughness: 0.3, emissive: '#ffb860', emissiveIntensity: 0 });
    for (const zs of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.7), O.winMat); w.position.set(-15.6 + k * 2.4, 1.6 + r * 2.8, zs * 7.02); if (zs < 0) w.rotation.y = Math.PI; p.add(w); }
    bx(p, 12, 6, 10, br, 24, 3, -1); bx(p, 12.4, 0.4, 10.4, std('#6a6058'), 24, 6.2, -1);
    for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), O.winMat); w.position.set(19.5 + k * 3, 2.2, 4.02); p.add(w); }
    const wt = new THREE.Group(); wt.position.set(-22, 0, 10); p.add(wt); cy(wt, 2.0, 3.0, std('#8c8a86', { metalness: 0.4 }), 0, 11.5, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(wt, 0.12, 10, std('#4a4a4a', { metalness: 0.5 }), x * 1.4, 5, z * 1.4);
    // a fence along the cliff walk with a gate, the metal detector by the door
    O.fence = new THREE.Group(); g.add(O.fence);
  }
  // the metal detector: a walk-through arch with red light strips
  { const d = new THREE.Group(); d.position.set(12, 0, 6); g.add(d); O.detector = d; const fr = std('#d8d6d0', { roughness: 0.4, metalness: 0.2 });
    bx(d, 0.18, 2.3, 0.6, fr, -0.55, 1.15, 0); bx(d, 0.18, 2.3, 0.6, fr, 0.55, 1.15, 0); bx(d, 1.3, 0.22, 0.62, fr, 0, 2.36, 0);
    O.detStrips = []; for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.9, 0.05), new THREE.MeshBasicMaterial({ color: '#ff3030', toneMapped: false })); s.position.set(sx * 0.45, 1.1, 0.0); d.add(s); O.detStrips.push(s); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3a2a', toneMapped: false })); lamp.position.set(0, 2.55, 0); d.add(lamp); O.detLamp = lamp; }
  return O;
}

// ---------------- the sea ----------------
export function sea(scene, o = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: o.color || '#1d4f73', roughness: 0.25, metalness: 0 });
  const uT = { value: 0 }, uZen = { value: new THREE.Color('#5d8fd0') }, uHor = { value: new THREE.Color('#c9def0') }, uRefl = { value: 0.85 }, uCur = { value: new THREE.Vector2(0, 0) };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT, uZen, uHor, uRefl, uCur });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float uT, uRefl; uniform vec3 uZen, uHor; uniform vec2 uCur;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float hgt(vec2 p){ float t = uT; p -= uCur * t; return vn(p * 0.06 + vec2(t * 0.2, t * 0.08)) + vn(p * 0.15 - vec2(t * 0.28, -t * 0.2)) * 0.5 + vn(p * 0.4 + vec2(-t * 0.5, t * 0.4)) * 0.25 + vn(p * 1.1 + vec2(t * 0.9, t * 0.7)) * 0.12; }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      float wd = length(cameraPosition - vWP), we = 0.4 + wd * 0.004; vec2 wp = vWP.xz;
      float w0 = hgt(wp), wx = hgt(wp + vec2(we, 0.0)), wz = hgt(wp + vec2(0.0, we)), amp = 1.3 * mix(1.0, 0.25, smoothstep(150.0, 1400.0, wd));
      vec3 nW = normalize(vec3((w0 - wx) / we * amp, 1.0, (w0 - wz) / we * amp));
      normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 Vw = normalize(cameraPosition - vWP); vec3 Rw = reflect(-Vw, nW); Rw.y = abs(Rw.y);
        vec3 sky = mix(uHor, uZen, pow(Rw.y, 0.45));
        float fr = 0.04 + 0.96 * pow(1.0 - max(dot(nW, Vw), 0.0), 4.0);
        totalEmissiveRadiance += sky * fr * uRefl; diffuseColor.rgb *= 1.0 - fr * 0.7; }`);
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), mat); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.noAO = true; scene.add(mesh);
  mesh.u = { uT, uZen, uHor, uRefl, uCur };
  return mesh;
}
