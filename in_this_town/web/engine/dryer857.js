// Episode 857 (INV-057 "The Bathroom Hand Dryer", video-farm stories/oddtilt-originals/INV-057_bathroom_hand_dryer.md):
// props built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   handDryer()        a chrome wall hand dryer: a body, a downward nozzle, the big silver button (.button pushes in along +z)
//   stall(w, d, h)     one toilet stall's front: a partition panel (along z) and its door (.door pivots on its hinge, opens by +rotation.y)
//   mirror(w, h)       a bathroom mirror with a steel frame
//   paperDispenser()   an EMPTY paper towel dispenser (the gag: "OUT OF ORDER" tape)
//   funnel(h, r0, r1)  the tornado: layered spinning lathe shells (.spin(t))
//   cloudDeck(r)       the dark rotating storm cloud over the funnel (.spin(t))
//   turret16()         a battleship's sixteen-inch triple turret (.barrels[i] groups pitch about x; .muzzle(i) local muzzle point)
//   shipHull(L, B)     a battleship's hull + deck + superstructure, bow toward +z, deck at y = DECK
//   sign(txt, sub, w, h, bg, fg) a flat sign
//   reserved()         the RESERVED PRINCIPAL parking sign on a post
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
export const DECK = 2.0;   // the battleship's deck height above the water (m; the set's ground is the sea)

// the hand dryer, mounted on a wall facing +z; its origin on the wall at the body's centre
export function handDryer() {
  return wrap((m, g) => {
    const chrome = std('#e4e8ee', { metalness: 0.92, roughness: 0.16 }), dark = std('#2a2e34', { metalness: 0.5, roughness: 0.4 });
    rbox(0.3, 0.26, 0.2, 0.05, chrome, 0, 0, 0.1, m);
    // the nozzle under the front, pointing down and slightly out
    const nz = cyl(0.045, 0.06, 0.12, chrome, 0, -0.16, 0.14, m); nz.rotation.x = 0.25;
    cyl(0.04, 0.04, 0.005, dark, 0, -0.222, 0.155, m).rotation.x = 0.25;
    // grille slots on the top front
    for (let i = 0; i < 5; i++) box(0.18, 0.008, 0.004, dark, 0, 0.07 - i * 0.018, 0.2, m);
    // the big silver push button (a raised chrome dome on a dark bezel)
    cyl(0.062, 0.062, 0.012, dark, 0, -0.05, 0.204, m, 32).rotation.x = Math.PI / 2;
    const b = new THREE.Group(); b.position.set(0, -0.05, 0.21); m.add(b);
    const dome = mesh(new THREE.SphereGeometry(0.05, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#f4f6fa', { metalness: 1, roughness: 0.08 }), 0, 0, 0, b); dome.rotation.x = Math.PI / 2; dome.scale.set(1, 0.45, 1);
    const lab = canvasTex(256, 96, (c, W, H) => { c.fillStyle = '#1a1d22'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = FONT(900, 52); c.textAlign = 'center'; c.fillText('PUSH', W / 2, 66); });
    mesh(new THREE.PlaneGeometry(0.12, 0.045), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 }), 0, 0.055, 0.201, m);
    g.userData.button = b; g.userData.nozzle = v3(0, -0.24, 0.17);
  });
}
// a stall's front unit at the origin: the partition along -z (depth d) on the left, the door (width w) closing along x, hinged at x = 0
export function stall(w = 0.95, d = 1.5, h = 1.85, col = '#3f8fd8') {
  return wrap((m, g) => {
    const pan = std(col, { roughness: 0.35, metalness: 0.15 }), steel = std('#cfd6de', { metalness: 0.8, roughness: 0.25 });
    box(0.03, h, d, pan, 0, 0.15 + h / 2, -d / 2, m);
    cyl(0.025, 0.025, 2.2, steel, 0, 1.1, 0, m, 12);
    const piv = new THREE.Group(); piv.position.set(0.02, 0, 0); m.add(piv);
    const door = box(w - 0.04, h, 0.03, pan, (w - 0.04) / 2, 0.15 + h / 2, 0, piv);
    box(0.04, 0.04, 0.06, steel, w - 0.12, 1.0, 0.03, piv); box(0.04, 0.04, 0.06, steel, w - 0.12, 1.0, -0.03, piv);
    const tag = canvasTex(128, 64, (c, W, H) => { c.fillStyle = '#e8332a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = FONT(900, 30); c.textAlign = 'center'; c.fillText('OCCUPIED', W / 2, 42); });
    mesh(new THREE.PlaneGeometry(0.1, 0.05), new THREE.MeshStandardMaterial({ map: tag }), w - 0.12, 1.08, 0.017, piv);
    g.userData.door = piv; g.userData.doorMesh = door; g.userData.w = w;
  });
}
export function mirror(w = 2.4, h = 0.9) {
  return wrap((m) => {
    box(w + 0.06, h + 0.06, 0.03, std('#b8c0ca', { metalness: 0.85, roughness: 0.25 }), 0, 0, 0, m);
    box(w, h, 0.01, std('#bcd8e8', { metalness: 1, roughness: 0.04, envMapIntensity: 1.2 }), 0, 0, 0.02, m);
  });
}
export function paperDispenser() {
  return wrap((m) => {
    rbox(0.32, 0.36, 0.12, 0.03, std('#f2f4f6', { roughness: 0.3, metalness: 0.2 }), 0, 0, 0.06, m);
    box(0.24, 0.02, 0.04, std('#1a1d22'), 0, -0.17, 0.11, m);
    const tape = canvasTex(512, 64, (c, W, H) => { c.fillStyle = '#ffd21a'; c.fillRect(0, 0, W, H); c.fillStyle = '#111'; c.font = FONT(900, 40); c.textAlign = 'center'; c.fillText('EMPTY  ·  EMPTY', W / 2, 46); });
    const t = mesh(new THREE.PlaneGeometry(0.42, 0.06), new THREE.MeshStandardMaterial({ map: tape, roughness: 0.6 }), 0, 0.02, 0.125, m); t.rotation.z = -0.35;
  });
}
// the tornado: three lathe shells, each a spinning streak texture (alpha), narrow at the ground (r0) and wide at the cloud (r1)
export function funnel(h = 70, r0 = 2.5, r1 = 26) {
  return wrap((m, g) => {
    const shells = [];
    [[1.0, '#a8a6a0', 0.95, 1.6], [0.86, '#c4c0b4', 0.85, -1.1], [1.12, '#8a8a86', 0.6, 2.3]].forEach(([k, col, op, sp], j) => {
      const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; const r = (r0 + (r1 - r0) * Math.pow(u, 1.5)) * k * (1 + 0.06 * Math.sin(u * 17 + j)); pts.push(new THREE.Vector2(r, u * h)); }
      const tex = canvasTex(512, 512, (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 420; i++) { const y = hash(i + j * 999) * H, x = hash(i + 3 + j * 999) * W, l = 80 + 260 * hash(i + 5); const a = 0.12 + 0.4 * hash(i + 7); c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 2 + 9 * hash(i + 9); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * 0.18); c.stroke(); } });
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 3);
      const mat = new THREE.MeshStandardMaterial({ color: col, alphaMap: tex, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, roughness: 1, emissive: '#4a4a48', emissiveIntensity: 0.5 });
      const s = mesh(new THREE.LatheGeometry(pts, 48), mat, 0, 0, 0, m); s.castShadow = false; s.receiveShadow = false; s.userData.sp = sp; shells.push(s);
    });
    g.userData.spin = (t) => shells.forEach((s, i) => { s.rotation.y = t * s.userData.sp; s.material.alphaMap.offset.set(t * 0.15 * (i + 1), -t * 0.4); });
    g.spin = g.userData.spin;
  });
}
export function cloudDeck(r = 160) {
  return wrap((m, g) => {
    const tex = canvasTex(1024, 1024, (c, W, H) => { c.fillStyle = '#6a7078'; c.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const a = hash(i) * 6.283, rr = hash(i + 1) * W * 0.5; c.fillStyle = `rgba(${hash(i + 2) > 0.5 ? '200,200,190' : '40,44,48'},${0.05 + 0.12 * hash(i + 3)})`; c.beginPath(); c.ellipse(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr, 30 + 60 * hash(i + 4), 10 + 20 * hash(i + 5), a + 1.57, 0, 6.283); c.fill(); } });
    const d = mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide }), 0, 0, 0, m); d.rotation.x = Math.PI / 2; d.castShadow = false;
    g.spin = (t) => { d.rotation.z = t * 0.12; };
  });
}
// the turret: a sloped armoured house on a barbette, three long barrels (bore ~0.42 m); the origin on the deck at the turret's centre,
// the barrels pointing +z; .barrels[i] pitch with rotation.x (negative = up); .muzzle(i) gives a local point (wrapper's space)
export function turret16() {
  return wrap((m, g) => {
    const grey = std('#8f99a4', { roughness: 0.55, metalness: 0.35 }), dark = std('#5a636e', { roughness: 0.5, metalness: 0.4 });
    cyl(4.4, 4.6, 1.2, dark, 0, 0.6, 0, m, 40);
    const house = new THREE.Shape(); house.moveTo(-3.8, -4.2); house.lineTo(3.8, -4.2); house.lineTo(3.4, 3.4); house.lineTo(-3.4, 3.4); house.closePath();
    const hg = new THREE.ExtrudeGeometry(house, { depth: 2.6, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2 }); hg.rotateX(-Math.PI / 2);
    mesh(hg, grey, 0, 1.2, 0, m);
    box(5.6, 0.1, 0.4, dark, 0, 3.95, 3.0, m);
    // rangefinder ears
    for (const s of [-1, 1]) { const e = cyl(0.35, 0.35, 1.6, dark, s * 3.9, 2.8, -2.2, m, 16); e.rotation.z = Math.PI / 2; }
    const barrels = [];
    for (const x of [-2.1, 0, 2.1]) {
      const piv = new THREE.Group(); piv.position.set(x, 2.5, 3.0); m.add(piv);
      box(1.1, 1.3, 0.8, dark, 0, 0, 0.2, piv);
      const b = cyl(0.42, 0.62, 18, grey, 0, 0, 9.4, piv, 28); b.rotation.x = Math.PI / 2;
      const lip = cyl(0.6, 0.6, 0.5, grey, 0, 0, 18.2, piv, 28); lip.rotation.x = Math.PI / 2;
      const bore = mesh(new THREE.CircleGeometry(0.4, 28), new THREE.MeshBasicMaterial({ color: '#050506' }), 0, 0, 18.46, piv); void bore;
      barrels.push(piv);
    }
    g.userData.barrels = barrels; g.barrels = barrels;
    g.muzzle = (i, ext = 18.5) => { g.updateMatrixWorld(true); return barrels[i].localToWorld(v3(0, 0, ext)); };
  });
}
// a battleship: hull (a tapered extrude, bow +z), the wooden deck at DECK, a superstructure with a mast, two funnels, rails
export function shipHull(L = 160, B = 24) {
  return wrap((m) => {
    const grey = std('#8a949f', { roughness: 0.6, metalness: 0.3 }), dark = std('#5c6570', { roughness: 0.55, metalness: 0.35 }), red = std('#9a2a24', { roughness: 0.7 });
    const sh = new THREE.Shape(); sh.moveTo(-B / 2, -L / 2); sh.lineTo(B / 2, -L / 2); sh.lineTo(B / 2, L * 0.2); sh.quadraticCurveTo(B / 2, L * 0.42, 0, L / 2); sh.quadraticCurveTo(-B / 2, L * 0.42, -B / 2, L * 0.2); sh.closePath();
    const hull = new THREE.ExtrudeGeometry(sh, { depth: DECK + 4, bevelEnabled: false }); hull.rotateX(-Math.PI / 2); hull.rotateY(Math.PI); hull.translate(0, -4, 0);
    mesh(hull, grey, 0, 0, 0, m);
    const hb = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }); hb.rotateX(-Math.PI / 2); hb.rotateY(Math.PI); mesh(hb, red, 0, -0.8, 0, m).scale.set(1.01, 1, 1.004);
    const dt = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#b89a72'; c.fillRect(0, 0, W, H); for (let i = 0; i < 32; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '90,60,30' : '255,235,200'},${0.08 + 0.1 * hash(i + 1)})`; c.fillRect(i * 16, 0, 15, H); c.fillStyle = 'rgba(60,40,20,0.5)'; c.fillRect(i * 16 + 15, 0, 1, H); } for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(60,40,20,0.35)'; c.fillRect(Math.floor(hash(i + 7) * 32) * 16, hash(i + 9) * H, 15, 1); } });
    dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.repeat.set(B / 4, L / 4);
    const deckG = new THREE.ShapeGeometry(sh); deckG.rotateX(-Math.PI / 2); deckG.rotateY(Math.PI);
    { const p = deckG.attributes.position, uv = deckG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + B / 2) / B, (p.getZ(i) + L / 2) / L); }
    const deck = mesh(deckG, std('#d6bc94', { map: dt, roughness: 0.75 }), 0, DECK + 0.01, 0, m); deck.castShadow = false;
    // superstructure aft of the turret
    box(14, 8, 22, grey, 0, DECK + 4, -26, m); box(10, 6, 14, grey, 0, DECK + 11, -28, m); box(6, 5, 8, dark, 0, DECK + 16.5, -29, m);
    for (let i = 0; i < 8; i++) box(13.9, 0.5, 0.6, dark, 0, DECK + 2 + i * 0.9 * (i < 4 ? 1 : 1), -15.2 + 0, m).visible = i < 1;
    cyl(0.35, 0.35, 16, dark, 0, DECK + 27, -30, m, 10); box(8, 0.3, 0.3, dark, 0, DECK + 30, -30, m);
    for (const z of [-44, -54]) { const f = cyl(2.4, 2.8, 12, grey, 0, DECK + 6, z, m, 24); f.rotation.x = -0.12; cyl(2.45, 2.45, 1.2, std('#22262c'), 0, DECK + 11.6, z - 0.7, m, 24); }
    // rails along the deck edges (posts + two wires)
    const rm = std('#d8dde2', { metalness: 0.6, roughness: 0.4 });
    for (const s of [-1, 1]) { for (let z = -L / 2 + 4; z < L * 0.2; z += 2.4) cyl(0.03, 0.03, 1.1, rm, s * (B / 2 - 0.3), DECK + 0.55, z, m, 6);
      for (const y of [0.6, 1.08]) box(0.03, 0.03, L * 0.7, rm, s * (B / 2 - 0.3), DECK + y, -L / 2 + 4 + L * 0.35 - 2, m); }
    // a hull number
    const num = canvasTex(256, 256, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.font = FONT(900, 200); c.textAlign = 'center'; c.fillText('64', W / 2, 200); });
    for (const s of [-1, 1]) { const n = mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ map: num, transparent: true, roughness: 0.6 }), s * (B / 2 + 0.02), DECK - 3, L * 0.3, m); n.rotation.y = s * Math.PI / 2; n.scale.x = s; }
  });
}
export function sign(txt, sub, w, h, bg = '#1d8a5a', fg = '#fff') {
  return wrap((m) => {
    const tx = canvasTex(1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.font = FONT(900, Math.round(H * (sub ? 0.42 : 0.6))); c.fillText(txt, W / 2, sub ? H * 0.5 : H * 0.7); if (sub) { c.font = FONT(700, Math.round(H * 0.22)); c.fillText(sub, W / 2, H * 0.84); } });
    mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }), 0, 0, 0, m);
  });
}
export function reserved() {
  return wrap((m) => {
    cyl(0.03, 0.03, 1.6, std('#7a7f86', { metalness: 0.7, roughness: 0.4 }), 0, 0.8, 0, m, 8);
    const tx = canvasTex(256, 320, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1a4fd0'; c.lineWidth = 12; c.strokeRect(8, 8, W - 16, H - 16); c.fillStyle = '#1a4fd0'; c.textAlign = 'center'; c.font = FONT(900, 46); c.fillText('RESERVED', W / 2, 90); c.font = FONT(900, 38); c.fillText('PRINCIPAL', W / 2, 160); c.fillStyle = '#e8332a'; c.font = FONT(700, 26); c.fillText('VIOLATORS', W / 2, 230); c.fillText('WILL BE TOWED', W / 2, 268); });
    mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, side: THREE.DoubleSide }), 0, 1.4, 0.04, m);
  });
}
export { hash, v3 };
