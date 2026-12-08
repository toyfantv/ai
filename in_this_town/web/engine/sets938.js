// ep938's sets, built from engine/drive938.js into X[...] = mkset(scene) pairs ({u} scene units, {m} metres); fills W.
// E the house front, B the boy's room, B2 its bed / closet door, P the parents, R the brother's bed, R2 his window,
// H the landing, T the stairs, Y the dog flap, K the kitchen, C the closet, DD the doorway.
import * as THREE from 'three';
import { v3 } from './core.js';
import { pfMany } from './shadowtown.js';
import * as T7 from './toaster769.js';
import * as TR from './tree927.js';
import * as D from './drive938.js';
const { S, M, hash } = T7, { box, rbox, cyl, mesh, std, put } = D, PI = Math.PI, V2 = THREE.Vector2;
// the windows: x, sill y, w, h
export const BW = { x: 2.1, y: 4.0, w: 1.9, h: 1.75 }, RW = { x: -2.1, y: 4.0, w: 1.7, h: 1.55 }, DW = { x: -3.3, y: 1.0, w: 1.6, h: 1.5 }, MW = { x: -1.1, y: 1.0, w: 1.9, h: 1.5 }, XW = { x: 3.1, y: 1.0, w: 1.7, h: 1.4 };
export const PX = 1.6, PY = 5.35, PZ = 0.62;
const TRIM = '#f6ead4', nc = (o) => { o.traverse((x) => { x.castShadow = false; }); return o; };
function room(m, { x0, x1, z0, z1, h = 2.9, wall, floor, holes = [], side = wall, ceil = null, rug }) {
  const wm = std(wall, { roughness: 0.9 }), sm = std(side, { roughness: 0.9 });
  const s = new THREE.Shape([[x0, -0.02], [x1, -0.02], [x1, h], [x0, h]].map((p) => new V2(...p)));
  for (const [x, y, w, hh] of holes) s.holes.push(new THREE.Path([[x - w / 2, y], [x - w / 2, y + hh], [x + w / 2, y + hh], [x + w / 2, y]].map((p) => new V2(...p))));
  nc(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }), wm, 0, 0, z0 - 0.14, m));
  for (const x of [x0 - 0.05, x1 + 0.05]) nc(box(0.1, h, z1 - z0, sm, x, h / 2, (z0 + z1) / 2, m));
  nc(box(x1 - x0, 0.06, z1 - z0, floor, (x0 + x1) / 2, -0.03, (z0 + z1) / 2, m));
  const sk = std(TRIM); const low = holes.filter((q) => q[1] < 0.2); let a = x0; for (const q of low) { nc(box(q[0] - q[2] / 2 - a, 0.14, 0.03, sk, (a + q[0] - q[2] / 2) / 2, 0.07, z0 + 0.016, m)); a = q[0] + q[2] / 2; } nc(box(x1 - a, 0.14, 0.03, sk, (x1 + a) / 2, 0.07, z0 + 0.016, m));
  for (const x of [x0 + 0.016, x1 - 0.016]) nc(box(0.03, 0.14, z1 - z0, sk, x, 0.07, (z0 + z1) / 2, m));
  nc(box(x1 - x0, 0.1, 0.05, sk, (x0 + x1) / 2, h - 0.05, z0 + 0.03, m)); nc(box(x1 - x0, 0.05, z1 - z0, std(ceil || '#f4e6cc'), (x0 + x1) / 2, h + 0.02, (z0 + z1) / 2, m));
  if (rug) { const [x, z, w, d, c, c2] = rug; rbox(w, 0.02, d, 0.01, std(c, { roughness: 1 }), x, 0.008, z, m); rbox(w - 0.16, 0.022, d - 0.16, 0.01, std(c2, { roughness: 1 }), x, 0.0085, z, m); rbox(w - 0.24, 0.024, d - 0.24, 0.01, std(c, { roughness: 1 }), x, 0.009, z, m); }
}
function innerWin(m, x, y, w, h, z, col) {
  const t = std(TRIM, { roughness: 0.5 }); for (const s of [-1, 1]) rbox(0.09, h + 0.18, 0.2, 0.01, t, x + s * (w / 2 + 0.03), y + h / 2, z, m); rbox(w + 0.18, 0.09, 0.2, 0.01, t, x, y + h + 0.03, z, m); rbox(w + 0.36, 0.07, 0.36, 0.015, t, x, y - 0.03, z + 0.06, m);
  if (col) { for (const s of [-1, 1]) { const c = D.curtain(0.46, h + 0.7, col); c.position.set(x + s * (w / 2 + 0.2), y + h / 2 - 0.1, z + 0.17); m.add(c); } const r = cyl(0.02, 0.02, w + 1.1, std('#d8a848', { metalness: 0.8, roughness: 0.3 }), x, y + h + 0.26, z + 0.17, m); r.rotation.z = PI / 2; }
}
const doorFrame = (m, x, w, z, d = 0.24) => { for (const s of [-1, 1]) rbox(0.11, 2.3, d, 0.01, std(TRIM), x + s * (w / 2 + 0.045), 1.15, z, m); rbox(w + 0.2, 0.11, d, 0.01, std(TRIM), x, 2.26, z, m); };
const toyBlocks = (m, n, x, z, dz) => { for (let i = 0; i < n; i++) rbox(0.13, 0.13, 0.13, 0.015, std(['#e8472a', '#ffc93c', '#4ac06a', '#4a90e8', '#ff8ac0'][i % 5]), x + 0.2 * Math.sin(i * 3), 0.07, z + i * dz, m); };
const lampAt = (m, x, y, z) => { put('table-lamp-e25998', m, x, y, z); };

export async function buildSets(W, scene) {
  const X = W.sets = {}; for (const k of ['E', 'B', 'B2', 'P', 'R', 'R2', 'H', 'T', 'Y', 'K', 'C', 'DD']) X[k] = D.mkset(scene);
  const gt = TR.grassTex(7); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(70, 70); const grassM = new THREE.MeshStandardMaterial({ map: gt, color: '#f2eeaa', roughness: 0.95 });
  const lawn = (m, y = 0, z = 0) => { const g = mesh(new THREE.PlaneGeometry(180, 180), grassM, 0, y, z, m); g.rotation.x = -PI / 2; g.castShadow = false; return g; };
  const tuftM = new THREE.MeshStandardMaterial({ color: '#5f9a34', roughness: 0.85 });
  const tufts = (n, u, f) => { const l = []; for (let i = 0; i < n; i++) { const p = f(i); if (p) l.push({ x: p[0] * S, z: p[1] * S, ry: hash(i) * 6, s: 0.4 + 0.4 * hash(i + 9) }); } const g = pfMany('grass-tuft-62e90c', l, u); (g || u).traverse((o) => { if (g && o.isInstancedMesh) o.material = tuftM; }); };
  const sw = D.woodFloor('#c98a52', [2, 2]), dk = D.woodFloor('#a06838', [2, 2]);
  const outside = (m, x, z, y = -3.2) => { for (const [dx, dz, s] of [[-1.6, -7, 0.8], [2.4, -9, 0.9], [0.4, -12, 1]]) put('broadleaf-oak-997c22', m, x + dx, y, z + dz, dx, s); lawn(m, y, z - 91); };
  { // ---- E
    const m = X.E.m, u = X.E.u; lawn(m); const holes = [BW, RW, DW, MW, XW].map((w) => [w.x, w.y, w.w, w.h]), HW = 4.7, gab = (y) => HW * (1 - (y - 6.5) / 2.5);
    D.siding(m, { x0: -HW, x1: HW, y0: 0.3, y1: 6.5, holes, col: '#4f9cc4' }); D.siding(m, { x0: -HW, x1: HW, y0: 6.5, y1: 8.95, col: '#d9c9ac', top: gab });
    box(HW * 2 + 0.06, 0.34, 0.16, std('#8a7560'), 0, 0.16, -0.02, m); rbox(HW * 2 + 0.1, 0.3, 0.12, 0.02, std('#f0dcb8'), 0, 3.15, 0.02, m); rbox(HW * 2 + 0.3, 0.24, 0.16, 0.02, std(TRIM), 0, 6.5, 0.04, m); for (const s of [-1, 1]) rbox(0.2, 6.4, 0.2, 0.02, std(TRIM), s * HW, 3.3, 0, m);
    const ex = HW + 0.5, dr = 2.5 * ex / HW, L = Math.hypot(ex, dr), a = Math.atan2(2.5, HW);
    for (const s of [-1, 1]) { const r = rbox(L, 0.18, 1.6, 0.03, std('#5a2f26', { roughness: 0.9 }), s * ex / 2, 9.05 - dr / 2 + 0.12, -0.2, m); r.rotation.z = -s * a; const f = rbox(L, 0.2, 0.08, 0.02, std(TRIM), s * ex / 2, 9.05 - dr / 2 + 0.02, 0.6, m); f.rotation.z = -s * a; }
    const at = cyl(0.42, 0.42, 0.1, std(TRIM), 0, 7.6, 0.03, m, 32); at.rotation.x = PI / 2; const at2 = cyl(0.33, 0.33, 0.12, new THREE.MeshBasicMaterial({ color: '#e8a850' }), 0, 7.6, 0.03, m, 32); at2.rotation.x = PI / 2; box(0.66, 0.04, 0.16, std(TRIM), 0, 7.6, 0.04, m); box(0.04, 0.66, 0.16, std(TRIM), 0, 7.6, 0.04, m);
    for (const w of [BW, RW, DW, MW, XW]) D.frameTrim(m, w.x, w.y, w.w, w.h);
    D.nook(m, BW.x, BW.y, BW.w, BW.h, 2.6, '#4a7ed0', 3.2, { lx: 0.8 }); const np = D.nightRide(); np.position.set(BW.x - 0.5, 5.1, -2.56); m.add(np);
    D.nook(m, RW.x, RW.y, RW.w, RW.h, 2.4, '#c9a648', 3.2, { lx: -0.9 }); const dp = D.dino(); dp.position.set(RW.x + 0.55, 5.0, -2.36); m.add(dp);
    D.nook(m, DW.x, DW.y, DW.w, DW.h, 2.2, '#b98a5c', 0.25, { lx: -0.8 }); D.nook(m, MW.x, MW.y, MW.w, MW.h, 2.0, '#c88a6a', 0.25, { lx: 0.8 }); D.nook(m, XW.x, XW.y, XW.w, XW.h, 1.6, '#c89a62', 0.25);
    for (const s of [-1, 1]) { const c = D.curtain(0.5, 1.5, '#e8d0a0'); c.position.set(XW.x + s * 0.62, XW.y + 0.7, -0.3); m.add(c); } const xs = D.sash(XW.w, XW.h); xs.position.set(XW.x - XW.w / 2, XW.y, -0.1); m.add(xs);
    for (const s of [-1, 1]) { const c = D.curtain(0.3, BW.h + 0.1, '#e03a22'); c.position.set(BW.x + s * (BW.w / 2 - 0.1), BW.y + BW.h / 2, -0.3); m.add(c); }
    W.sashL = D.sash(0.9, BW.h); W.sashL.position.set(BW.x - BW.w / 2 - 0.02, BW.y, 0.14); W.sashL.rotation.y = -PI + 0.35; m.add(W.sashL); W.sashR = D.sash(0.9, BW.h); W.sashR.position.set(BW.x + BW.w / 2 + 0.02, BW.y, 0.14); W.sashR.rotation.y = -0.4; m.add(W.sashR);
    W.rig = D.pulleyRig(m, PX, 6.1, PY, PZ); W.rigs = [[RW, 6.0, 5.2], [MW, 2.9, 2.55], [DW, 2.9, 2.55]].map(([w, y, b]) => { W.lastG = m.children.length; const r = D.pulleyRig(m, w.x - 0.35, y, b, 0.62); return r; });
    const warm = ['#ff4a3a', '#ffd23a', '#4ad05a', '#4a90ff', '#ff9a2a'];
    W.arr = [D.lights(m, D.arrowUpDrop(v3(2.75, 3.72, 0.12), 1.35), warm, { r: 0.07 }), D.lights(m, D.arrowPts(v3(-3.2, 4.75, 0.12), v3(1, 0, 0), 1.2), ['#7affb0', '#b8ffd0']), D.lights(m, D.arrowPts(v3(-3.3, 2.75, 0.2), v3(0, -1, 0), 1.0, 0.5), ['#ffd86a', '#fff0b0']), D.lights(m, D.arrowPts(v3(0.15, 1.75, 0.12), v3(-1, 0, 0), 1.35), ['#ff8ac8', '#ffc0e0'])];
    const fx = BW.x + 0.58; W.fanE = D.fan(); W.fanE.position.set(fx, BW.y + 0.35, -0.02); m.add(W.fanE);
    W.ductE = D.duct(m, [v3(fx, 4.35, 0.1), v3(fx, 4.38, 0.34), v3(fx, 4.7, 0.44), v3(fx, 5.8, 0.44), v3(fx - 0.08, 6.6, 0.6), v3(fx - 0.43, 7.3, 0.95), v3(fx - 0.48, 8.2, 0.98), v3(fx - 0.48, 9.6, 0.98)]); W.ductTop = M(fx - 0.48, 9.6, 0.98);
    nc(rbox(40, 0.05, 2.6, 0.02, std('#b8a690', { roughness: 0.95 }), 0, 0.0, 4.6, m)); for (let i = -12; i < 13; i++) nc(box(0.03, 0.052, 2.6, std('#8a7a68'), i * 1.6, 0.001, 4.6, m));
    put('rental-scooter-031ee2', m, 1.45, 0.02, 5.0, -PI / 2, 1.0);
    put('wall-lantern-abf2b1', m, 1.2, 0, 0.06); for (const x of [-4.3, 0.75, 2.2, 4.2]) put('berry-bush-ee4812', m, x, 0, 0.75, x, 0.85); for (const x of [1.4, 3.2]) put('flower-bed-708e73', m, x, 0, 0.8, 0, 0.8);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) put('wooden-fence-section-d72055', m, s * (5.8 + i * 2), 0, -0.8); for (let i = -10; i < 11; i++) put('wooden-fence-section-d72055', m, i * 2, 0, 21.5);
    const tr = []; for (let i = 0; i < 26; i++) tr.push({ x: (i % 2 ? 1 : -1) * (7.5 + 22 * hash(i * 3)) * S, z: (-5 - 16 * hash(i * 7)) * S, ry: i, s: 0.75 + 0.4 * hash(i) }); for (let i = 0; i < 16; i++) tr.push({ x: (-18 + 2.4 * i + 1.5 * hash(i)) * S, z: (24 + 5 * hash(i * 5)) * S, ry: i, s: 0.6 + 0.35 * hash(i) });
    pfMany('broadleaf-oak-997c22', tr.filter((_, i) => i % 3), u); pfMany('oak-tree-50ee7c', tr.filter((_, i) => i % 3 === 0), u);
    tufts(2400, u, (i) => { const x = -9 + 18 * hash(i * 1.91), z = 0.5 + 16 * hash(i * 2.73); return z > 3.1 && z < 6.1 ? null : [x, z]; }); pfMany('wildflower-68d3a1', Array.from({ length: 70 }, (_, i) => ({ x: (-8 + 16 * hash(i * 3.3)) * S, z: (7 + 6 * hash(i * 4.1)) * S, ry: i, s: 0.9 })), u);
  }
  { // ---- B
    const m = X.B.m; room(m, { x0: -2.7, x1: 2.7, z0: -1.6, z1: 2.4, h: 3.0, wall: '#5c98e4', floor: sw, holes: [[0, 0.95, 1.8, 1.5]], rug: [0, 0.5, 2.6, 1.7, '#7a2f5c', '#e8a860'] }); innerWin(m, 0, 0.95, 1.8, 1.5, -1.6, '#e2391f'); outside(m, 0, -2); const ck = D.clock12(); ck.position.set(0, 2.84, -1.5); m.add(ck); const nr = D.nightRide(); nr.position.set(1.75, 2.15, -1.57); m.add(nr);
    const tl = new THREE.TextureLoader(); for (const [f, y] of [['llamacorn', 2.3], ['roblox_song', 1.75]]) { const tx = await tl.loadAsync(`/web/assets/eggs/${f}.jpg`).catch(() => null); const p = D.song('#b0386a', '#ff9a3a', 'SONG'); if (tx) { tx.colorSpace = THREE.SRGBColorSpace; p.children[1].material = std('#fff', { map: tx }); } p.position.set(-1.85, y, -1.57); m.add(p); }
    put('chest-of-drawers-cbe3e7', m, 1.85, 0, -1.3); put('flat-screen-television-97b1f3', m, 1.85, 0.85, -1.35, 0, 0.8); put('floor-houseplant-8fad17', m, -1.75, 0, -1.2); put('floor-lamp-f0ba3f', m, -2.4, 0, -0.3); put('pupil-backpack-d9b5fb', m, 2.35, 0, -0.2, -0.6);
    const tc = D.poster(0.36, 0.18, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8281c'; c.font = '900 76px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('TOY FAN TV', w / 2, h * 0.64); }); tc.position.set(1.75, 1.55, -1.57); m.add(tc);
    W.fanB = D.fan(); W.fanB.position.set(-0.5, 1.31, -1.52); m.add(W.fanB); W.ductB = D.duct(m, [v3(-0.5, 1.3, -1.72), v3(-0.5, 1.35, -1.95), v3(-0.5, 1.8, -2.05), v3(-0.5, 4.5, -2.05)]);
    W.chair = put('office-chair-7c9874', m, 1.4, 0, 0.6, -2.4, 1.1); W.chair.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#ff5a3a'); } });
    const dw = W.doorWall = new THREE.Group(); m.add(dw); const wm = std('#5c98e4', { roughness: 0.9 }); for (const [w, y, h, z] of [[1.0, 1.5, 3, -1.12], [1.0, 2.6, 0.9, -0.12], [2.0, 1.5, 3, 1.4]]) box(0.12, h, w, wm, -1.06, y, z, dw); for (const z of [-0.62, 0.4]) rbox(0.18, 2.2, 0.08, 0.01, std(TRIM), -1.05, 1.1, z, dw); rbox(0.18, 0.1, 1.1, 0.01, std(TRIM), -1.05, 2.18, -0.1, dw); nc(dw); W.boyDoor = new THREE.Group(); W.boyDoor.position.set(-1.04, 0, -0.58); dw.add(W.boyDoor); const bd = D.door(0.94, 2.1, '#f0dcb8'); bd.rotation.y = -PI / 2; W.boyDoor.add(bd);
    W.slab = new THREE.Group(); m.add(W.slab); rbox(5.6, 0.4, 0.12, 0.02, std(TRIM), 0, -0.21, 2.42, W.slab); box(5.6, 0.36, 4, std('#c9a070'), 0, -0.24, 0.4, W.slab); for (const s of [-1, 1]) rbox(0.16, 8, 0.12, 0.02, std(TRIM), s * 2.78, -0.4, 2.42, W.slab); rbox(5.6, 1.6, 0.12, 0.02, std(TRIM), 0, -4.2, 2.42, W.slab); nc(W.slab);
  }
  { // ---- P
    const m = X.P.m; room(m, { x0: -2.4, x1: 2.7, z0: -1.9, z1: 2.4, h: 2.95, wall: '#d8b088', floor: dk, rug: [0.8, 1.5, 2.6, 1.2, '#9a4a34', '#f0c890'] }); const b = W.bedP = D.bed(2.6, { two: 1 }); b.position.set(-1.2, 0, -0.05); b.rotation.y = PI / 2; m.add(b); b.add(D.blanket(2.6, '#e0c49a', { bodies: [-0.62, 0.62], bw: 0.7, h: 0.3, z0: -0.2 }));
    put('bedside-table-3f2b80', m, -2.05, 0, 1.75, PI / 2); lampAt(m, -2.05, 0.55, 1.75); const l = D.landscape(); l.position.set(-0.2, 1.95, -1.87); m.add(l); put('floor-houseplant-8fad17', m, 1.3, 0, -1.4); put('chest-of-drawers-cbe3e7', m, 2.35, 0, -0.4, -PI / 2); const so = D.song('#2a5a8a', '#ffb04a', 'WE'); so.position.set(1.0, 2.1, -1.87); m.add(so);
  }
  { // ---- R, R2
    let m = X.R.m; room(m, { x0: -2.0, x1: 2.0, z0: -1.75, z1: 2.4, h: 3.0, wall: '#d2b04c', floor: sw, rug: [0.2, 0.6, 3.3, 2.4, '#3a8ac8', '#ffe0a0'] }); const b = W.bedR = D.bed(1.5); b.position.set(0, 0, -0.5); m.add(b); W.duvetR = D.blanket(1.5, '#e8331c', { bw: 0.6, h: 0.24, z0: -0.38 }); b.add(W.duvetR); W.duvetR2 = D.blanket(1.5, '#e8331c', { bw: 0.6, h: 0.3, z0: -0.3 }); b.add(W.duvetR2);
    put('wardrobe-f3b2f2', m, -1.4, 0, -1.4, 0, 1.0); put('bedside-table-3f2b80', m, 1.2, 0, -1.4); lampAt(m, 1.2, 0.55, -1.4); const d = D.dino(); d.position.set(1.3, 2.0, -1.72); m.add(d); toyBlocks(m, 5, 1.3, 0.2, 0.16);
    m = X.R2.m; room(m, { x0: -2.2, x1: 2.2, z0: -1.5, z1: 2.4, h: 3.0, wall: '#d2b04c', floor: dk, holes: [[-0.55, 1.05, 1.3, 1.3]] }); innerWin(m, -0.55, 1.05, 1.3, 1.3, -1.5, '#3a8ac8'); outside(m, 0, -2); const d2 = D.dino(); d2.position.set(0.95, 1.85, -1.47); m.add(d2); put('wardrobe-f3b2f2', m, 1.85, 0, -0.9, -PI / 2); put('floor-lamp-f0ba3f', m, -1.9, 0, -1.1); put('pupil-backpack-d9b5fb', m, -1.6, 0, -0.5); toyBlocks(m, 7, 1.05, -0.4, 0.2);
  }
  { // ---- H
    const m = X.H.m; room(m, { x0: -1.5, x1: 1.1, z0: -3.6, z1: 3.2, h: 2.75, wall: '#e2c8a0', side: '#dcc09a', floor: dk, ceil: '#f2e2c6' }); nc(rbox(1.1, 0.02, 6.6, 0.01, std('#b8281a', { roughness: 1 }), -0.1, 0.01, -0.2, m)); for (const x of [-0.6, 0.4]) nc(rbox(0.05, 0.022, 6.6, 0.01, std('#f0b850'), x, 0.011, -0.2, m)); nc(cyl(0.34, 0.4, 0.09, new THREE.MeshBasicMaterial({ color: '#ffe8b8' }), -0.1, 2.7, -1.6, m, 36)); const l = D.landscape(); l.position.set(-0.75, 1.7, -3.57); m.add(l); const so = D.song('#c8462a', '#ffc24a', 'GOLD'); so.position.set(0.35, 1.75, -3.57); m.add(so);
    const rail = std(TRIM); for (let i = 0; i < 16; i++) cyl(0.022, 0.022, 0.85, rail, -1.15, 0.43, -3.2 + i * 0.26, m, 10); rbox(0.07, 0.07, 4.2, 0.02, D.WOOD(), -1.15, 0.88, -1.25, m); rbox(0.12, 1.05, 0.12, 0.02, rail, -1.15, 0.52, 0.85, m);
    const hd = D.door(0.96, 2.1, '#3f86d8'); hd.rotation.y = PI / 2; hd.position.set(1.06, 0, -1.62); m.add(hd); for (const z of [-1.58, -2.64]) rbox(0.12, 2.2, 0.09, 0.01, rail, 1.06, 1.1, z, m); rbox(0.12, 0.1, 1.16, 0.01, rail, 1.06, 2.18, -2.1, m); W.dogBed = D.dogBed(); W.dogBed.position.set(0, 0.02, -0.1); m.add(W.dogBed); put('floor-houseplant-8fad17', m, 0.75, 0, -3.2, 0, 0.8);
  }
  { // ---- T
    const m = X.T.m, st = D.WOOD(), wr = std(TRIM); nc(box(6, 0.05, 5, sw, 0, -0.03, 2.5, m)); for (let i = 0; i < 12; i++) { box(1.7, 0.18 * (i + 1), 0.28, wr, 0, 0.09 * (i + 1), -0.14 - i * 0.28, m); rbox(1.76, 0.045, 0.33, 0.015, st, 0, 0.18 + i * 0.18, -0.14 - i * 0.28, m); box(0.75, 0.15, 0.012, std('#b8281a'), 0, 0.09 + i * 0.18, 0.005 - i * 0.28, m); rbox(0.75, 0.012, 0.3, 0.004, std('#b8281a'), 0, 0.209 + i * 0.18, -0.13 - i * 0.28, m); cyl(0.02, 0.02, 0.85, wr, 0.82, 0.62 + i * 0.18, -0.14 - i * 0.28, m, 10); }
    const r = rbox(0.07, 0.07, 4.1, 0.02, st, 0.82, 2.06, -1.68, m); r.rotation.x = Math.atan2(0.18, 0.28); rbox(0.12, 1.1, 0.12, 0.02, wr, 0.82, 0.55, 0.06, m); nc(box(0.1, 7, 9, std('#e2c8a0'), -0.95, 3.4, -1.5, m)); nc(box(0.1, 7, 8, std('#58aeb0'), 2.6, 3.4, -1, m)); nc(box(6, 8, 0.1, std('#dcc09a'), 0, 4, -3.6, m)); const l = D.landscape(); l.position.set(0.2, 3.6, -3.54); m.add(l); put('floor-houseplant-8fad17', m, 1.8, 0, -1.2); for (let i = 0; i < 3; i++) { const p = [D.song('#b0386a', '#ff9a3a', 'A'), D.landscape(), D.song('#2a7a5a', '#ffd24a', 'B')][i]; p.position.set(-0.88, 1.9 + i * 0.55, 0.2 - i * 0.9); p.rotation.y = PI / 2; m.add(p); }
  }
  { // ---- Y
    const m = X.Y.m, u = X.Y.u; lawn(m); D.siding(m, { x0: -2.6, x1: 6, y0: 0.02, y1: 4.4, holes: [[0.7, 0.12, 0.8, 0.93]], col: '#4f9cc4' }); rbox(0.2, 4.4, 0.2, 0.02, std(TRIM), -2.6, 2.2, 0, m); nc(box(0.8, 0.95, 0.9, std('#5a3a20', { side: THREE.BackSide }), 0.7, 0.55, -0.5, m)); for (const x of [0.26, 1.14]) rbox(0.1, 1.1, 0.14, 0.01, std(TRIM), x, 0.55, 0.05, m); W.flap = new THREE.Group(); W.flap.position.set(0.7, 1.04, 0.08); m.add(W.flap); rbox(0.78, 0.85, 0.03, 0.02, std('#8a5a34', { roughness: 0.6 }), 0, -0.43, 0, W.flap); rbox(1.1, 0.06, 0.4, 0.02, std('#5a2f26'), 0.7, 1.14, 0.2, m);
    put('wall-lantern-abf2b1', m, 1.9, -0.1, 0.06); for (let i = 0; i < 8; i++) put('wooden-fence-section-d72055', m, -3.7 - i * 2, 0, -5); put('berry-bush-ee4812', m, 2.3, 0, 0.6); put('flower-bed-708e73', m, -1.6, 0, 0.6, 0, 0.8); pfMany('broadleaf-oak-997c22', Array.from({ length: 10 }, (_, i) => ({ x: (-4 - i * 2.2) * S, z: (-7 - 5 * hash(i)) * S, ry: i, s: 0.7 })), u); tufts(900, u, (i) => [-6 + 10 * hash(i * 1.9), 0.3 + 4 * hash(i * 2.7)]);
  }
  { // ---- K
    const m = X.K.m; room(m, { x0: -2.6, x1: 2.6, z0: -1.9, z1: 3.2, h: 3.0, wall: '#4fb0ac', floor: sw, holes: [[1.35, 1.15, 1.2, 1.2]] }); innerWin(m, 1.35, 1.15, 1.2, 1.2, -1.9, '#f0c860'); outside(m, 1, -2, 0); for (let i = -4; i < 6; i++) put('wooden-fence-section-d72055', m, i * 2, 0, -6); for (let i = 1; i < 5; i++) put('base-cabinet-run-71d050', m, -2.1 + i, 0, -1.58); rbox(4.1, 0.05, 0.66, 0.015, D.WOOD(), 0.45, 0.875, -1.56, m); put('fridge-freezer-fb9b5a', m, -2.15, 0, -1.5, 0, 1.1); put('microwave-oven-7f60d4', m, 0.45, 0.9, -1.6); put('toaster-0d6c5c', m, -1.25, 0.9, -1.55); put('basil-pot-125949', m, 1.2, 0.9, -1.6); for (const x of [-1.3, -0.3]) put('open-kitchen-shelf-f751de', m, x, 0.35, -1.9); const ck = D.clock12(); ck.position.set(0.4, 2.2, -1.86); m.add(ck);
    rbox(3.4, 0.07, 0.95, 0.02, D.WOOD(), 0, 0.92, 0.9, m); rbox(3.2, 0.88, 0.7, 0.02, std('#f0dcb8', { roughness: 0.5 }), 0, 0.44, 0.95, m); for (const x of [-1.1, 0, 1.1]) rbox(0.95, 0.7, 0.03, 0.01, std('#e4cba2'), x, 0.45, 1.31, m); cyl(0.2, 0.12, 0.09, std(TRIM, { roughness: 0.4 }), -1.08, 1.0, 0.83, m); for (const [x, z, c] of [[-1.17, 0.8, '#e0301c'], [-1.0, 0.8, '#ffb52a'], [-1.08, 0.93, '#6ab03a']]) mesh(new THREE.SphereGeometry(0.075, 18, 14), std(c, { roughness: 0.35 }), x, 1.07, z, m);
    for (const x of [-0.85, 0.85]) { cyl(0.006, 0.006, 1.0, std('#3a2a1c'), x, 2.6, 0.2, m, 6); nc(cyl(0.04, 0.2, 0.2, std('#e8472a', { side: THREE.DoubleSide, roughness: 0.4 }), x, 2.15, 0.2, m, 28)); nc(mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe6ac' }), x, 2.05, 0.2, m)); }
  }
  { // ---- C
    const m = X.C.m, bl = std('#4a86d0', { roughness: 0.9 }); room(m, { x0: -0.95, x1: 0.95, z0: -1.1, z1: 0.75, h: 2.7, wall: '#e0caa4', side: '#d6bc92', floor: dk, ceil: '#f2e2c6' }); nc(box(8, 4, 0.1, bl, -5.05, 2, 0.72, m)); nc(box(8, 4, 0.1, bl, 5.05, 2, 0.72, m)); nc(box(3, 1.6, 0.1, bl, 0, 3.5, 0.72, m)); for (const s of [-1, 1]) nc(rbox(0.14, 2.75, 0.2, 0.01, std(TRIM), s * 0.98, 1.37, 0.75, m)); nc(rbox(2.1, 0.14, 0.2, 0.01, std(TRIM), 0, 2.74, 0.75, m)); nc(box(10, 0.06, 5, sw, 0, -0.04, 3.2, m)); rbox(1.88, 0.05, 0.5, 0.01, D.WOOD(), 0, 2.15, -0.82, m); ['#e8472a', '#ffd08a', '#4a90e8', '#fff0d8'].forEach((c, i) => rbox(0.5 - i * 0.03, 0.07, 0.34, 0.03, std(c, { roughness: 1 }), 0.35, 2.21 + i * 0.072, -0.8, m));
    const e = W.egg = [D.eggPanel(1.6, 2.0), D.eggPanel(1.6, 2.0), D.eggPanel(1.8, 2.0), D.eggPanel(1.8, 0.4)]; e[0].position.set(-0.94, 1.1, -0.25); e[0].rotation.y = PI / 2; e[1].position.set(0.94, 1.1, -0.25); e[1].rotation.y = -PI / 2; e[2].position.set(0, 1.1, -1.09); e[3].position.set(0, 2.46, -1.09); e.forEach((x) => m.add(nc(x)));
  }
  { // ---- B2
    const m = X.B2.m; room(m, { x0: -2.0, x1: 2.4, z0: -1.75, z1: 2.8, h: 3.0, wall: '#5c98e4', floor: sw, holes: [[1.4, 0, 1.1, 2.2]], rug: [1.0, 0.9, 1.7, 2.2, '#7a2f5c', '#e8a860'] }); doorFrame(m, 1.4, 1.1, -1.75); const ep = D.eggPanel(1.7, 2.3); ep.position.set(1.4, 1.15, -2.9); m.add(nc(ep)); nc(box(1.7, 0.05, 1.2, dk, 1.4, -0.03, -2.4, m)); for (const s of [-1, 1]) nc(box(0.06, 2.4, 1.1, std('#e0caa4'), 1.4 + s * 0.85, 1.2, -2.4, m)); W.b2door = new THREE.Group(); W.b2door.position.set(0.86, 0, -1.66); m.add(W.b2door); W.b2door.add(D.door(1.08, 2.18, '#f0dcb8')); const b = D.bed(1.5); b.position.set(-0.7, 0, -0.5); m.add(b); b.add(D.blanket(1.5, '#2f6fd8', { bw: 0.5, h: 0.24, z0: -0.05 }));
    const h = W.hood = new THREE.Group(); b.add(h); const hb = std('#2f9ae8', { roughness: 0.95 }), wh = std('#fff3e0', { roughness: 0.95 }); mesh(new THREE.SphereGeometry(0.5, 28, 18), hb, 0, 0.66, -0.12, h).scale.set(0.66, 0.34, 0.8); for (const s of [-1, 1]) { const a = mesh(new THREE.CapsuleGeometry(0.11, 0.42, 8, 18), hb, s * 0.43, 0.7, -0.14, h); a.rotation.set(PI / 2 - 0.1, 0, s * 0.25); mesh(new THREE.SphereGeometry(0.1, 16, 12), wh, s * 0.5, 0.68, 0.14, h).scale.z = 0.7; } mesh(new THREE.SphereGeometry(0.3, 26, 18), hb, 0, 0.72, -0.68, h).scale.set(1, 0.72, 0.95); mesh(new THREE.SphereGeometry(0.23, 24, 16), wh, 0, 0.84, -0.64, h).scale.set(1, 0.72, 0.95); for (const s of [-1, 1]) cyl(0.009, 0.009, 0.24, wh, s * 0.07, 0.83, -0.3, h, 6).rotation.x = PI / 2 - 0.15;
    const mp = D.moonP(); mp.position.set(-0.7, 2.1, -1.72); m.add(mp); put('bedside-table-3f2b80', m, 0.42, 0, -1.45); lampAt(m, 0.42, 0.55, -1.45);
  }
  { // ---- DD
    const m = X.DD.m; room(m, { x0: -2.2, x1: 2.2, z0: 0, z1: 3, h: 3.0, wall: '#5a96d8', floor: sw, holes: [[0.1, 0, 1.3, 2.2]] }); doorFrame(m, 0.1, 1.3, -0.04); nc(box(1.35, 0.03, 0.3, dk, 0.1, 0.0, -0.08, m)); nc(box(6, 3, 0.1, std('#e2c8a0'), 0, 1.5, -2.2, m)); nc(box(6, 0.05, 2.2, dk, 0, -0.03, -1.2, m)); nc(rbox(6, 0.02, 0.9, 0.01, std('#b8281a'), 0, 0.005, -1.1, m)); const l = D.landscape(); l.position.set(0.1, 1.95, -2.13); m.add(l); const d = D.door(1.25, 2.15, '#f0dcb8'); d.position.set(0.74, 0, 0.1); d.rotation.y = -0.6; m.add(d); const s = D.nightRide(); s.position.set(-1.2, 1.8, 0.03); m.add(s);
  }
  return X;
}
