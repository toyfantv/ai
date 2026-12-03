// ep820 (Pile To Palace remake "How a Fridge Becomes a Secret Door", Ef3YVL6swSs): the set and the fridge, built in code.
//   house(scene)    a cutaway house: the kitchen (teal walls, pink/white tiles, a back door, no ceiling: the sun is the key) and the
//                   secret room (cork walls, plank floor, its own ceiling: dark until the fairy lights), the partition wall between them
//                   with a doorway (the cut-out panel fills it at first), white wall caps, the floor slab's cut face (joists, dirt),
//                   grass around. Returns { panel, cut (the outline strips), doorway, ... }.
//   fridge()        pivoted at its hinge corner (local x in [-D, 0], z in [-WF, 0]; front at x = -D - DT). Parts: body (hollow, a liner),
//                   door (pivot at local (-D, 0)), handle, shelves, rails (pop in), food (homes in local), door bins, interior light,
//                   back coil grille, hinges (leaves on the fridge; the wall leaves are separate), strike plate, sensor puck + LED,
//                   magnets, the star magnet.
//   lockBox()       the wall lock with a sliding bolt (bolt.position.z)
//   fairyLights(spans) catenary strings of bulbs: set(t0, t) pops them on in order
//   saw(), drill(), shoppingList(), rug(), crate(), poster()
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, rng, clamp } from './core.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------------------------------------------------------ dims
export const H = 9.5;                       // wall height
export const KX0 = -16, RX1 = 12, ZB = -8, ZF = 6;   // kitchen left wall, room right wall, back walls, the front cut
export const PW = 0.5;                      // the partition: x in [0, PW]
export const DOOR = { z0: -3.75, z1: -1.25, h: 6.0 };    // the doorway behind the fridge
export const BACKDOOR = { x: -9.4, w: 2.6, h: 6.8 };    // the kitchen's back door
export const FH = 6.6, FD = 2.6, FW = 2.9, DT = 0.32;  // the fridge: height, body depth, width, door thickness
export const PIVOT = v3(-0.05, 0, -3.95);   // the hinge corner (world): the back -z corner; the fridge group is mirrored in z (local z=0 -> world -3.95)

// ------------------------------------------------------------------------------------------------------------------ house
export function house(scene) {
  const g = new THREE.Group(); scene.add(g);
  // kitchen tiles: pink and white, a little worn
  const tiles = canvasTex(1024, 1024, (x, W) => {
    const n = 8, s = W / n, R = rng(3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = new THREE.Color((i + j) % 2 ? '#f6f1ea' : '#efb3a2').offsetHSL(0, 0, (R() - 0.5) * 0.04);
      x.fillStyle = '#' + c.getHexString(); x.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '90,60,50'},0.04)`; x.fillRect(i * s + R() * s, j * s + R() * s, 3 + R() * 8, 3 + R() * 8); }
    }
    x.strokeStyle = 'rgba(170,150,140,0.9)'; x.lineWidth = 4;
    for (let k = 0; k <= n; k++) { x.beginPath(); x.moveTo(k * s, 0); x.lineTo(k * s, W); x.stroke(); x.beginPath(); x.moveTo(0, k * s); x.lineTo(W, k * s); x.stroke(); }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set((0 - KX0) / 13, (ZF - ZB) / 13);
  const kf = new THREE.Mesh(new THREE.BoxGeometry(-KX0, 0.25, ZF - ZB), [std('#d8cfc4'), std('#d8cfc4'), std('#ffffff', { map: tiles, roughness: 0.32 }), std('#d8cfc4'), std('#e9e2da'), std('#e9e2da')]);
  kf.position.set(KX0 / 2, -0.125, (ZB + ZF) / 2); kf.receiveShadow = true; g.add(kf);
  // the secret room's planks
  const planks = canvasTex(1024, 1024, (x, W) => {
    const R = rng(21), pw = 96;
    for (let i = 0; i < W / pw; i++) { let y = -R() * 300; while (y < W) { const L = 260 + R() * 360, c = new THREE.Color('#9a6a45').offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.08);
      x.fillStyle = '#' + c.getHexString(); x.fillRect(i * pw + 1, y + 1, pw - 2, L - 2);
      for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(40,22,10,${0.06 + R() * 0.08})`; x.lineWidth = 1 + R() * 2; x.beginPath(); const xx = i * pw + 6 + R() * (pw - 12); x.moveTo(xx, y + 4); x.bezierCurveTo(xx + (R() - 0.5) * 10, y + L * 0.3, xx + (R() - 0.5) * 10, y + L * 0.7, xx, y + L - 4); x.stroke(); }
      x.fillStyle = 'rgba(30,15,5,0.55)'; x.fillRect(i * pw, y, pw, 2); y += L; } }
  });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set((RX1 - PW) / 10, (ZF - ZB) / 10);
  const rf = new THREE.Mesh(new THREE.BoxGeometry(RX1 - PW, 0.25, ZF - ZB), [std('#8a6040'), std('#8a6040'), std('#ffffff', { map: planks, roughness: 0.45 }), std('#8a6040'), std('#7d583c'), std('#7d583c')]);
  rf.position.set((RX1 + PW) / 2, -0.125, (ZB + ZF) / 2); rf.receiveShadow = true; g.add(rf);
  // a strip of floor under the partition
  box(PW, 0.25, ZF - ZB, std('#d8cfc4'), PW / 2, -0.125, (ZB + ZF) / 2, g);
  // walls
  const paint = (col, seed) => { const t = canvasTex(512, 512, (x, W) => { x.fillStyle = col; x.fillRect(0, 0, W, W); const R = rng(seed); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '40,60,60'},${0.02 + R() * 0.03})`; x.fillRect(R() * W, R() * W, 2 + R() * 3, 2 + R() * 3); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.88 }); };
  const teal = paint('#5fb8bf', 4);
  const cork = (() => { const t = canvasTex(512, 512, (x, W) => { x.fillStyle = '#c99e6e'; x.fillRect(0, 0, W, W); const R = rng(8); for (let i = 0; i < 9000; i++) { const c = R(); x.fillStyle = c < 0.4 ? 'rgba(120,80,45,0.35)' : c < 0.7 ? 'rgba(235,200,150,0.35)' : 'rgba(90,60,30,0.25)'; x.fillRect(R() * W, R() * W, 1 + R() * 4, 1 + R() * 4); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); })();
  const cap = std('#f7f5f1', { roughness: 0.55 }), skirt = std('#f3efe8', { roughness: 0.5 });
  const T = 0.5;
  // kitchen back wall with the back door opening
  const bd = BACKDOOR, bx0 = bd.x - bd.w / 2, bx1 = bd.x + bd.w / 2;
  box(bx0 - KX0, H, T, teal, (KX0 + bx0) / 2, H / 2, ZB - T / 2, g);
  box(0 - bx1, H, T, teal, (bx1 + 0) / 2, H / 2, ZB - T / 2, g);
  box(bd.w, H - bd.h, T, teal, bd.x, (H + bd.h) / 2, ZB - T / 2, g);
  // the back door: a white panel door, ajar a crack (closed), frame
  { const dm = std('#f3f1ec', { roughness: 0.45 }); const dg = new THREE.Group(); dg.position.set(bx0 + 0.08, 0, ZB - T / 2); g.add(dg);
    const slab = box(bd.w - 0.16, bd.h - 0.08, 0.18, dm, (bd.w - 0.16) / 2, (bd.h - 0.08) / 2, 0, dg);
    for (const [y0, h0] of [[0.6, 2.6], [3.7, 2.6]]) for (const xx of [0.35, 1.45]) box(0.95, h0, 0.06, std('#e8e5df', { roughness: 0.5 }), xx + 0.47, y0 + h0 / 2, 0.11, dg);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), std('#c9a24a', { metalness: 0.8, roughness: 0.3 })); knob.position.set(bd.w - 0.45, 3.2, 0.22); dg.add(knob);
    for (const [w, h, x, y] of [[0.16, bd.h, bx0, bd.h / 2], [0.16, bd.h, bx1, bd.h / 2], [bd.w + 0.32, 0.16, bd.x, bd.h]]) box(w, h, 0.62, cap, x, y, ZB - T / 2, g);
    g.userData.backDoor = dg; void slab; }
  // kitchen left wall
  box(T, H, ZF - ZB + T, teal, KX0 - T / 2, H / 2, (ZB + ZF) / 2 - T / 2, g);
  // the partition (x 0..PW) with the doorway, cork on the room side
  const pmat = [cork, teal, teal, teal, teal, teal];   // +x face: cork
  const pz = (z0, z1, y0, y1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(PW, y1 - y0, z1 - z0), pmat); b.position.set(PW / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  pz(ZB - T, DOOR.z0, 0, H); pz(DOOR.z1, ZF, 0, H); pz(DOOR.z0, DOOR.z1, DOOR.h, H);
  // the cut-out panel (fills the doorway; it falls into the room)
  const panel = new THREE.Group(); panel.position.set(PW, 0, DOOR.z0); g.add(panel);   // pivot: its bottom edge on the room side
  { const b = new THREE.Mesh(new THREE.BoxGeometry(PW, DOOR.h, DOOR.z1 - DOOR.z0), pmat); b.position.set(-PW / 2, DOOR.h / 2, (DOOR.z1 - DOOR.z0) / 2); b.castShadow = b.receiveShadow = true; panel.add(b); }
  // the saw cut: dark strips on the kitchen face along the outline (scale.y / scale.z grow)
  const cutM = new THREE.MeshBasicMaterial({ color: '#1d1510' });
  const cut = [
    (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.07), cutM); m.position.set(-0.012, 0, DOOR.z1); g.add(m); return m; })(),   // right edge (z1)
    (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 1), cutM); m.position.set(-0.012, DOOR.h, 0); g.add(m); return m; })(),     // top
    (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.07), cutM); m.position.set(-0.012, 0, DOOR.z0); g.add(m); return m; })(),   // left edge (z0)
  ];
  // the doorway's dark inside edges (a reveal) and a sill
  // secret room back + right walls (cork)
  box(RX1 - PW, H, T, cork, (RX1 + PW) / 2, H / 2, ZB - T / 2, g);
  box(T, H, ZF - ZB + T, cork, RX1 + T / 2, H / 2, (ZB + ZF) / 2 - T / 2, g);
  // the secret room's ceiling (dark until the lights)
  const ceil = box(RX1 - PW + T, 0.35, ZF - ZB + T, std('#e8dccb', { roughness: 0.95 }), (RX1 + PW + T) / 2, H + 0.175, (ZB + ZF) / 2 - T / 2, g); ceil.castShadow = true;
  // caps on every wall top (the cutaway's white edge)
  for (const [w, d, x, z] of [[0 - KX0 + T, T + 0.1, KX0 / 2 - T / 2, ZB - T / 2], [T + 0.1, ZF - ZB + T, KX0 - T / 2, (ZB + ZF) / 2 - T / 2], [PW + 0.1, ZF - ZB + T, PW / 2, (ZB + ZF) / 2 - T / 2]]) box(w, 0.22, d, cap, x, H + 0.11, z, g);
  // front cut edges: white caps on the wall ends
  for (const x of [KX0 - T / 2, PW / 2, RX1 + T / 2]) box(x === PW / 2 ? PW + 0.06 : T + 0.06, H, 0.08, cap, x, H / 2, ZF + 0.02, g);
  box(RX1 - PW + T, 0.5, 0.08, cap, (RX1 + PW + T) / 2, H + 0.1, ZF + 0.02, g);
  // skirting
  for (const [w, d, x, z] of [[bx0 - KX0, 0.1, (KX0 + bx0) / 2, ZB + 0.05], [-bx1, 0.1, bx1 / 2, ZB + 0.05], [0.1, ZF - ZB, KX0 + 0.05, (ZB + ZF) / 2], [0.1, DOOR.z0 - ZB, -0.05, (ZB + DOOR.z0) / 2], [0.1, ZF - DOOR.z1, -0.05, (DOOR.z1 + ZF) / 2],
    [RX1 - PW, 0.1, (RX1 + PW) / 2, ZB + 0.05], [0.1, ZF - ZB, RX1 - 0.05, (ZB + ZF) / 2]]) box(w, 0.45, d, skirt, x, 0.225, z, g);
  // the slab's cut face: rim, joists, dirt
  const wood = std('#d8b37a', { roughness: 0.8 }), woodD = std('#b38a55', { roughness: 0.85 });
  box(RX1 - KX0 + 1, 0.35, 0.4, wood, (RX1 + KX0) / 2, -0.42, ZF - 0.2, g);   // a sill plate under the floor's edge
  for (let x = KX0 + 0.4; x < RX1; x += 1.7) box(0.55, 1.1, ZF - ZB, x % 2 ? wood : woodD, x, -1.15, (ZB + ZF) / 2, g);
  const dirt = canvasTex(1024, 512, (x, W, Hh) => { const gr = x.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#7a4f2c'); gr.addColorStop(1, '#4c2f1a'); x.fillStyle = gr; x.fillRect(0, 0, W, Hh); const R = rng(9); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '40,24,12' : '150,110,70'},${0.15 + R() * 0.3})`; const r = 1 + R() * 5; x.beginPath(); x.arc(R() * W, R() * Hh, r, 0, 6.28); x.fill(); } });
  dirt.wrapS = THREE.RepeatWrapping; dirt.repeat.set(3, 1);
  const dirtM = std('#ffffff', { map: dirt, roughness: 1 });
  box(RX1 - KX0 + 30, 3.4, ZF - ZB + 2, dirtM, (RX1 + KX0) / 2, -3.4, (ZB + ZF) / 2 - 1, g);
  // a dark gap behind the joists (the crawl space)
  box(RX1 - KX0, 1.1, 0.1, std('#2a1d12', { roughness: 1 }), (RX1 + KX0) / 2, -1.15, ZB + 0.3, g);
  // grass round the house (the cut face drops into the dirt in front)
  const grassT = canvasTex(512, 512, (x, W) => { x.fillStyle = '#5f9a3e'; x.fillRect(0, 0, W, W); const R = rng(11); for (let i = 0; i < 14000; i++) { x.strokeStyle = `rgba(${R() < 0.5 ? '120,180,80' : '50,95,35'},0.5)`; x.lineWidth = 1; const a = R() * W, b = R() * W; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (R() - 0.5) * 3, b - 4 - R() * 5); x.stroke(); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(40, 40);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), std('#ffffff', { map: grassT, roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -1.7, -240); grass.receiveShadow = true; g.add(grass);
  // a soft grass skirt (green top on the dirt block, behind / beside the house)
  box(RX1 - KX0 + 30, 0.1, 1.2, std('#5f9a3e', { roughness: 0.95 }), (RX1 + KX0) / 2, -1.65, ZB - 1.4, g);
  g.userData = { panel, cut, ceil };
  return g;
}

// ------------------------------------------------------------------------------------------------------------------ fridge
const WHITE = () => std('#f4f6f7', { roughness: 0.22, metalness: 0.05 });
export function fridge() {
  const f = new THREE.Group(); f.name = 'fridge';
  const shell = WHITE(), liner = std('#e9eef0', { roughness: 0.4 }), dark = std('#2b2f33', { roughness: 0.6 });
  // the body: hollow (the front open), rounded outer corners
  const body = new THREE.Group(); f.add(body);
  const T = 0.14;
  const rb = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.07), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; body.add(b); return b; };
  rb(T, FH, FW, shell, -T / 2, FH / 2, -FW / 2);                       // back
  rb(FD, FH, T, shell, -FD / 2, FH / 2, -T / 2);                       // +z side (the hinge side)
  rb(FD, FH, T, shell, -FD / 2, FH / 2, -FW + T / 2);                  // -z side
  rb(FD, T, FW, shell, -FD / 2, FH - T / 2, -FW / 2);                  // top
  rb(FD, 0.36, FW, dark, -FD / 2, 0.18, -FW / 2);                     // kick plate + base
  box(FD - 0.1, T, FW - 0.2, liner, -FD / 2, 0.36 + T / 2, -FW / 2, body);   // floor of the cavity
  // the liner (inner faces, light grey) + an interior light panel at the top
  box(0.04, FH - 0.6, FW - 2 * T, liner, -T - 0.02, FH / 2, -FW / 2, body);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(FD * 0.5, 0.05, FW * 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.4), toneMapped: false })); lamp.position.set(-FD * 0.45, FH - T - 0.03, -FW / 2); body.add(lamp);
  const lampL = new THREE.PointLight('#eef6ff', 0, 7, 1.5); lampL.position.set(-FD * 0.55, FH - 0.7, -FW / 2); body.add(lampL);
  // the back coil grille (black rods)
  const coil = std('#1c1d1f', { roughness: 0.5, metalness: 0.4 });
  for (let i = 0; i < 9; i++) box(0.04, FH - 1.6, 0.04, coil, 0.03, FH / 2, -0.35 - i * (FW - 0.7) / 8, body);
  for (let j = 0; j < 14; j++) box(0.04, 0.035, FW - 0.6, coil, 0.05, 0.9 + j * (FH - 1.8) / 13, -FW / 2, body);
  // shelves (glass with a white front lip), a crisper drawer
  const glass = std('#dff1f4', { roughness: 0.08, transparent: true, opacity: 0.45 }), lip = std('#f7f9fa', { roughness: 0.3 });
  const SHY = [1.75, 2.95, 4.1, 5.2];
  const shelves = SHY.map((y) => { const s = new THREE.Group(); box(FD - 0.25, 0.05, FW - 2 * T - 0.02, glass, -FD / 2 - 0.05, y, -FW / 2, s).castShadow = false; box(0.08, 0.12, FW - 2 * T - 0.02, lip, -FD + 0.12, y, -FW / 2, s); body.add(s); return s; });
  const crisp = new THREE.Group(); body.add(crisp);
  box(FD - 0.3, 0.9, FW - 2 * T - 0.1, std('#e3f1ee', { roughness: 0.15, transparent: true, opacity: 0.7 }), -FD / 2 - 0.05, 0.36 + T + 0.45, -FW / 2, crisp);
  // the rails: a chrome bar across each shelf's front + two posts (scale.y pops)
  const chrome = std('#d9dde0', { roughness: 0.18, metalness: 0.9 });
  const rails = SHY.map((y) => { const r = new THREE.Group(); r.position.set(-FD + 0.14, y, -FW / 2); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, FW - 2 * T - 0.06, 10), chrome); bar.rotation.x = Math.PI / 2; bar.position.y = 0.38; r.add(bar);
    for (const z of [-(FW - 2 * T) / 2 + 0.06, 0, (FW - 2 * T) / 2 - 0.06]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), chrome); p.position.set(0, 0.2, z); r.add(p); }
    r.traverse((o) => { if (o.isMesh) o.castShadow = true; }); r.visible = false; body.add(r); return r; });
  // food: homes in fridge-local, each { mesh, home, r (rest half-height), roll }
  const food = [];
  const add = (mesh, x, y, z, r, roll = false) => { mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); mesh.position.set(x, y, z); body.add(mesh); food.push({ mesh, home: v3(x, y, z), r, roll }); };
  const cyl = (r, h, c, label) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), std(c, { roughness: 0.35, metalness: label ? 0.4 : 0 })); m.position.y = h / 2; g.add(m); if (label) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, h * 0.45, 18), std(label, { roughness: 0.5 })); l.position.y = h / 2; g.add(l); } return g; };
  const bottle = (c) => { const g = new THREE.Group(); const m = std(c, { roughness: 0.12, transparent: true, opacity: 0.85 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.7, 16), m); b.position.y = 0.35; g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.15, 0.3, 14), m); n.position.y = 0.85; g.add(n); const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12), std('#f2f2f2')); cp.position.y = 1.03; g.add(cp); return g; };
  const carton = () => { const g = new THREE.Group(); const tex = canvasTex(128, 256, (x, W, Hh) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#3a7bd5'; x.fillRect(0, Hh * 0.35, W, Hh * 0.3); x.fillStyle = '#ffffff'; x.font = 'bold 40px sans-serif'; x.fillText('MILK', 14, Hh * 0.55); }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.42), std('#ffffff', { map: tex, roughness: 0.6 })); b.position.y = 0.425; g.add(b); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 0.3, 0.22, 4), std('#ffffff', { roughness: 0.6 })); t.rotation.y = Math.PI / 4; t.position.y = 0.96; g.add(t); return g; };
  const melon = () => { const tex = canvasTex(256, 128, (x, W, Hh) => { x.fillStyle = '#2f8f3a'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#1b5c22'; for (let i = 0; i < 12; i++) { x.beginPath(); for (let y = 0; y <= Hh; y += 4) x.lineTo(i * W / 12 + Math.sin(y * 0.2 + i) * 4, y); x.lineTo(i * W / 12 + 8, Hh); x.lineTo(i * W / 12 + 8, 0); x.fill(); } }); const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.48, 28, 18), std('#ffffff', { map: tex, roughness: 0.4 })); m.position.y = 0.48; g.add(m); return g; };
  const apple = (c) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), std(c, { roughness: 0.3 })); m.scale.y = 0.9; m.position.y = 0.18; g.add(m); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), std('#5a3b1c')); s.position.y = 0.4; g.add(s); return g; };
  const cheese = () => { const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.6, 0); sh.lineTo(0, 0.4); sh.lineTo(0, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), std('#f5c842', { roughness: 0.5 })); m.rotation.x = -Math.PI / 2; m.position.set(-0.3, 0, 0.2); g.add(m); return g; };
  const jar = (c) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 16), std(c, { roughness: 0.15, transparent: true, opacity: 0.9 })); b.position.y = 0.21; g.add(b); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16), std('#e0b030', { metalness: 0.6, roughness: 0.3 })); l.position.y = 0.46; g.add(l); return g; };
  const cup = (c) => cyl(0.18, 0.3, '#ffffff', c);
  const xs = (k) => -FD + 0.55 + k * 0.55, zs = (k) => -T - 0.35 - k * ((FW - 2 * T - 0.7) / 3);
  // shelf 1 (y 1.75): the melon, apples
  add(melon(), xs(0.6), SHY[0] + 0.03, zs(0.8), 0.48, true); add(apple('#d63a2f'), xs(0.2), SHY[0] + 0.03, zs(2.6), 0.2, true); add(apple('#e94a2a'), xs(1.2), SHY[0] + 0.03, zs(2.9), 0.2, true); add(apple('#86c23a'), xs(0.4), SHY[0] + 0.03, zs(2.0), 0.2, true);
  // shelf 2: cans, cheese
  add(cyl(0.2, 0.45, '#c9ccd0', '#d6262c'), xs(0.3), SHY[1] + 0.03, zs(0.3), 0.2, true); add(cyl(0.2, 0.45, '#c9ccd0', '#d6262c'), xs(0.3), SHY[1] + 0.03, zs(1.0), 0.2, true); add(cyl(0.2, 0.45, '#c9ccd0', '#2f6fd1'), xs(1.1), SHY[1] + 0.03, zs(0.6), 0.2, true); add(cheese(), xs(0.4), SHY[1] + 0.03, zs(2.5), 0.15);
  // shelf 3: milk, jars, yoghurt
  add(carton(), xs(0.5), SHY[2] + 0.03, zs(0.4), 0.21); add(jar('#c2443a'), xs(0.3), SHY[2] + 0.03, zs(1.6), 0.2, true); add(jar('#e7a62b'), xs(1.1), SHY[2] + 0.03, zs(1.8), 0.2, true); add(cup('#ec6fa0'), xs(0.4), SHY[2] + 0.03, zs(2.7), 0.18, true);
  // shelf 4: bottles, cups
  add(bottle('#3e9a4a'), xs(0.5), SHY[3] + 0.03, zs(0.5), 0.17, true); add(bottle('#e8a23a'), xs(0.5), SHY[3] + 0.03, zs(1.2), 0.17, true); add(cup('#7ac0e8'), xs(0.3), SHY[3] + 0.03, zs(2.2), 0.18, true); add(cup('#ec6fa0'), xs(0.9), SHY[3] + 0.03, zs(2.7), 0.18, true);
  // the door: pivot at the front +z edge (local (-FD, 0)); its panel spans z in [-FW, 0], x in [-DT, 0] of the pivot
  const door = new THREE.Group(); door.position.set(-FD, 0, 0); f.add(door);
  { const d = new THREE.Mesh(new RoundedBoxGeometry(DT, FH - 0.42, FW, 3, 0.08), shell); d.position.set(-DT / 2, 0.36 + (FH - 0.42) / 2, -FW / 2); d.castShadow = d.receiveShadow = true; door.add(d);
    // a gasket line round the inside, the inner liner, door bins with bottles
    const inn = box(0.06, FH - 1.0, FW - 0.5, liner, 0.03, FH / 2 + 0.1, -FW / 2, door); inn.castShadow = false;
    for (const y of [1.4, 2.7, 4.0, 5.2]) { box(0.38, 0.06, FW - 0.6, std('#f2f6f7', { roughness: 0.3 }), 0.25, y, -FW / 2, door); box(0.05, 0.35, FW - 0.6, std('#dbe9ee', { roughness: 0.1, transparent: true, opacity: 0.6 }), 0.42, y + 0.16, -FW / 2, door).castShadow = false; }
    const bins = [];
    for (const [y, c, z] of [[1.43, '#7bc7e5', -0.6], [1.43, '#f0d24a', -1.1], [2.73, '#e25a5a', -2.0], [4.03, '#ffffff', -0.7], [4.03, '#8ad06a', -2.2]]) { const b = bottle(c); b.scale.setScalar(0.8); b.position.set(0.22, y, z); door.add(b); bins.push(b); }
    // the handle: a long vertical bar near the free edge
    const hm = std('#c8ccd0', { roughness: 0.2, metalness: 0.85 });
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 12), hm); hb.position.set(-DT - 0.24, 3.9, -FW + 0.32); door.add(hb);
    for (const y of [2.7, 5.1]) box(0.26, 0.1, 0.1, hm, -DT - 0.12, y, -FW + 0.32, door);
    // fridge magnets: letters / shapes in colours
    const R = rng(5); const cols = ['#e2453c', '#2f8fe0', '#f2c230', '#46b05a', '#a45ad8', '#f0812e'];
    for (let i = 0; i < 12; i++) { const c = cols[i % cols.length]; const m = new THREE.Mesh(i % 3 ? new THREE.BoxGeometry(0.05, 0.18 + R() * 0.12, 0.16 + R() * 0.1) : new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), std(c, { roughness: 0.35 })); if (!(i % 3)) m.rotation.z = Math.PI / 2; m.position.set(-DT - 0.03, 1.1 + R() * 2.0, -0.5 - R() * 1.9); m.rotation.x = (R() - 0.5) * 0.6; door.add(m); }
    // a kid's drawing held by a magnet
    const draw = canvasTex(256, 200, (x, W, Hh) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, Hh); x.lineWidth = 6; x.strokeStyle = '#2f8fe0'; x.beginPath(); x.arc(70, 120, 35, 0, 6.28); x.stroke(); x.strokeStyle = '#e2453c'; x.strokeRect(130, 70, 90, 90); x.fillStyle = '#f2c230'; x.beginPath(); x.arc(210, 40, 22, 0, 6.28); x.fill(); x.strokeStyle = '#46b05a'; x.beginPath(); x.moveTo(0, 180); x.lineTo(W, 175); x.stroke(); });
    const dp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), std('#ffffff', { map: draw, roughness: 0.8 })); dp.rotation.y = -Math.PI / 2; dp.position.set(-DT - 0.012, 3.4, -0.9); door.add(dp);
    const dm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 14), std('#46b05a')); dm.rotation.z = Math.PI / 2; dm.position.set(-DT - 0.035, 3.68, -0.9); door.add(dm);
    door.userData.bins = bins; }
  // the sensor puck (on the door's outer face near the free edge, up high) + its LED
  const sensor = new THREE.Group(); sensor.position.set(-DT - 0.02, 4.75, -FW + 0.85); door.add(sensor);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24), std('#8d939a', { roughness: 0.35, metalness: 0.5 })); p.rotation.z = Math.PI / 2; sensor.add(p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 32), std('#5b6168', { metalness: 0.6, roughness: 0.3 })); ring.rotation.y = Math.PI / 2; ring.position.x = -0.03; sensor.add(ring); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.25, 0.2), toneMapped: false })); led.position.set(-0.05, -0.28, 0); sensor.add(led);
  sensor.visible = false;
  // the red star magnet (a separate group on the door; moved by hands)
  const star = new THREE.Group();
  { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.1 : 0.24; const p = [Math.cos(a) * r, Math.sin(a) * r]; if (i) sh.lineTo(...p); else sh.moveTo(...p); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), std('#e0262c', { roughness: 0.3, emissive: '#5a0000', emissiveIntensity: 0.3 })); m.rotation.y = -Math.PI / 2; m.castShadow = true; star.add(m); }
  door.add(star);
  // hinges: the leaves on the fridge's +z side (the wall leaves are lockBox's sibling: hingeWall())
  const brass = std('#c99a3c', { roughness: 0.3, metalness: 0.85 });
  const hinges = [1.0, 3.3, 5.6].map((y) => { const h = new THREE.Group(); h.position.set(0, y, 0); const leaf = box(0.5, 0.8, 0.05, brass, -0.3, 0, 0.03, h); const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.86, 12), brass); barrel.position.set(0.02, 0, 0.04); barrel.castShadow = true; h.add(barrel);
    for (const yy of [-0.25, 0.25]) for (const xx of [-0.45, -0.18]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), std('#8a6a2a', { metalness: 0.8 })); s.rotation.x = Math.PI / 2; s.position.set(xx, yy, 0.065); h.add(s); }
    void leaf; h.visible = false; f.add(h); return h; });
  // the strike plate on the -z side, near the back (the bolt goes in here)
  const strike = box(0.5, 0.3, 0.04, std('#b9bec4', { metalness: 0.8, roughness: 0.3 }), -0.35, 3.4, -FW - 0.02, f); strike.visible = false;
  f.userData = { body, door, shelves, crisp, rails, food, lamp, lampL, sensor, led, star, hinges, strike, SHY };
  f.traverse((o) => { if (o.isMesh && o.castShadow === undefined) o.castShadow = true; });
  return f;
}

// the hinges' wall leaves (world)
export function hingeWall() {
  const g = new THREE.Group(); const brass = std('#c99a3c', { roughness: 0.3, metalness: 0.85 });
  const ls = [1.0, 3.3, 5.6].map((y) => { const h = new THREE.Group(); h.position.set(PIVOT.x, y, PIVOT.z); box(0.05, 0.8, 0.5, brass, -0.02, 0, -0.3, h); h.visible = false; g.add(h); return h; });
  g.userData.leaves = ls; return g;
}

// the wall lock: a grey box with a slot and a status LED; the bolt slides along z (out = locked)
export function lockBox() {
  const g = new THREE.Group(); g.position.set(-0.22, 3.4, -0.62);
  const m = std('#59616b', { roughness: 0.35, metalness: 0.6 });
  const b = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.8, 0.6, 3, 0.05), m); b.castShadow = true; g.add(b);
  for (const y of [-0.28, 0.28]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8), std('#2c3036', { metalness: 0.8 })); s.rotation.z = Math.PI / 2; s.position.set(-0.22, y, 0.18); g.add(s); }
  const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), std('#111')); keyhole.rotation.y = -Math.PI / 2; keyhole.position.set(-0.215, 0.05, 0.05); g.add(keyhole);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.2, 0.15), toneMapped: false })); led.position.set(-0.22, 0.3, 0.12); g.add(led);
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 14), std('#d2d6da', { metalness: 0.9, roughness: 0.2 })); bolt.rotation.x = Math.PI / 2; bolt.position.set(-0.05, 0, -0.3); bolt.castShadow = true; g.add(bolt);
  g.userData = { bolt, led }; return g;
}

// ------------------------------------------------------------------------------------------------------------------ fairy lights
// spans: [[a, b, sag], ...] (world points); bulbs every ~0.5
const BULB_COLS = ['#fff1c8', '#ffd58a', '#ffb3c8', '#bfe3ff', '#d9ffc0', '#fff1c8'];
export function fairyLights(spans) {
  const g = new THREE.Group(); const wire = new THREE.LineBasicMaterial({ color: '#3a3a2a' });
  const bulbs = [];
  spans.forEach(([a, b, sag]) => {
    const n = Math.max(6, Math.round(a.distanceTo(b) / 0.5)), pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u) + 0.15 * Math.sin(u * Math.PI * Math.max(1, Math.round(n / 6))) ** 2; pts.push(p); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    pts.forEach((p, i) => { if (i === 0 || i === n) return; bulbs.push({ p: p.clone().add(v3(0, -0.12, 0)), c: new THREE.Color(BULB_COLS[(bulbs.length * 7) % BULB_COLS.length]) }); });
  });
  const geo = new THREE.SphereGeometry(0.075, 10, 8); geo.scale(1, 1.35, 1);
  const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const im = new THREE.InstancedMesh(geo, mat, bulbs.length); im.frustumCulled = false; im.userData.noAO = true;
  const M = new THREE.Matrix4(), col = new THREE.Color();
  bulbs.forEach((b, i) => { M.makeTranslation(b.p.x, b.p.y, b.p.z); im.setMatrixAt(i, M); im.setColorAt(i, col.setRGB(0.15, 0.14, 0.12)); });
  g.add(im);
  // halo sprites (soft glow) per bulb
  const ht = canvasTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const halos = bulbs.map((b) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, color: b.c.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.position.copy(b.p); s.scale.setScalar(0.7); s.userData.noAO = true; g.add(s); return s; });
  // u in 0..1: how far along the strings the lights have come on; each bulb pops (a flash then steady) and twinkles
  g.set = (t, on) => {
    bulbs.forEach((b, i) => {
      const k = clamp(on * (bulbs.length + 6) - i, 0, 1), tw = 0.85 + 0.15 * Math.sin(t * 3 + i * 1.7);
      const pop = k > 0 && k < 1 ? 1.6 : 1;
      col.copy(b.c).multiplyScalar(k > 0 ? 2.6 * tw * pop : 0).add(new THREE.Color(0.12, 0.11, 0.1)); im.setColorAt(i, col);
      halos[i].material.opacity = k * 0.55 * tw; halos[i].visible = k > 0;
    });
    im.instanceColor.needsUpdate = true;
  };
  g.userData.bulbs = bulbs; return g;
}

// ------------------------------------------------------------------------------------------------------------------ props
export function saw() {
  const g = new THREE.Group();
  const bl = new THREE.Shape(); bl.moveTo(0, 0); bl.lineTo(1.5, 0.05); bl.lineTo(1.5, 0.22); bl.lineTo(0, 0.42); bl.lineTo(0, 0);
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bl, { depth: 0.02, bevelEnabled: false }), std('#cfd4d8', { metalness: 0.9, roughness: 0.25 })); blade.position.set(0.25, -0.2, -0.01); g.add(blade);
  const hd = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.55, 0.12, 3, 0.05), std('#c0392b', { roughness: 0.45 })); hd.position.set(0.05, 0.02, 0); g.add(hd);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.grip = v3(0.02, 0.05, 0); return g;   // local x: along the blade
}
export function drill() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.3, 0.25, 3, 0.08), std('#f2b230', { roughness: 0.4 })); b.position.set(0.25, 0, 0); g.add(b);
  const hd = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.55, 0.22, 3, 0.07), std('#2b2b2b', { roughness: 0.6 })); hd.position.set(0.05, -0.35, 0); g.add(hd);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 12), std('#333', { metalness: 0.6 })); ch.rotation.z = Math.PI / 2; ch.position.set(0.7, 0, 0); g.add(ch);
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), std('#c9ccd0', { metalness: 0.9, roughness: 0.2 })); bit.rotation.z = Math.PI / 2; bit.position.set(0.95, 0, 0); g.add(bit);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.tip = v3(1.12, 0, 0); g.userData.grip = v3(0.05, -0.3, 0); return g;
}
export function shoppingList() {
  const tex = canvasTex(256, 360, (x, W, Hh) => { x.fillStyle = '#fffef4'; x.fillRect(0, 0, W, Hh); x.strokeStyle = 'rgba(90,140,220,0.5)'; x.lineWidth = 2; for (let y = 70; y < Hh; y += 34) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.strokeStyle = 'rgba(220,80,80,0.6)'; x.beginPath(); x.moveTo(36, 0); x.lineTo(36, Hh); x.stroke();
    x.fillStyle = '#26314a'; x.font = 'bold 34px Comic Sans MS, sans-serif'; x.fillText('Shopping', 48, 50); x.font = '26px Comic Sans MS, sans-serif';
    ['milk', 'eggs', 'apples', 'bread', 'COOKIES!!'].forEach((s, i) => x.fillText('- ' + s, 48, 98 + i * 34)); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.05), std('#ffffff', { map: tex, roughness: 0.85, side: THREE.DoubleSide })); m.castShadow = true; return m;
}
export function rug(r = 2.2) {
  const tex = canvasTex(512, 512, (x, W) => { const c = W / 2; [['#3f6fd0', 1], ['#f4efe2', 0.82], ['#3f6fd0', 0.66], ['#f4efe2', 0.5], ['#5f8de0', 0.34]].forEach(([col, k]) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, c * k, 0, 6.28); x.fill(); }); const R = rng(2); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(255,255,255,${R() * 0.06})`; x.fillRect(R() * W, R() * W, 2, 2); } });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), std('#ffffff', { map: tex, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; return m;
}
export function crate(w = 1.6, h = 1.5) {
  const g = new THREE.Group(); const m = std('#c9a26b', { roughness: 0.8 }), d = std('#a8834f', { roughness: 0.85 });
  for (let i = 0; i < 4; i++) box(w, h / 4 - 0.05, w, i % 2 ? m : d, 0, h / 8 + i * h / 4, 0, g);
  box(w + 0.05, 0.08, w + 0.05, m, 0, h, 0, g);
  return g;
}
export function poster(draw, w = 1.6, h = 2.1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: canvasTex(256, Math.round(256 * h / w), draw), roughness: 0.8 })); m.receiveShadow = true; return m;
}
export { hash };
