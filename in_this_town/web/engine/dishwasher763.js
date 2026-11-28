// ep763 "Load the Dishwasher in Five Easy Steps" (video-farm UNH-004): the props, built in code. Everything is authored in
// metres and scaled to scene units (S = 3.4 a metre, the Polyfork convention); nothing here keeps state between frames: the
// director (web/episodes/ep763.js) sets every value from t.
//   dishwasher()   a freestanding dishwasher (white carcass, stainless door hinged at the bottom, steel tub, a sliding bottom
//                  rack and top rack with tines, a cutlery basket, a control strip on the plinth with the cycle dial
//                  ECO / QUICK / AUTO / lightning and a start button). Its root sits at the left-back-bottom corner, so a
//                  uniform scale grows it right, forward and up. .set({ k, door, bottom, top, dial, start, glow })
//   rackLine(n)    the endless bottom rack: n rack segments (instanced) with upright plates, laid along a path that slides
//   plateGeo / plateMeshes, mug(), stockPot(), fork(), moon(), fridgeNotes(), dialPanelTex()
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp } from './core.js';

export const S = 3.4;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
const shad = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
function rbox(w, h, d, r, m, x, y, z, parent) { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); b.position.set(x, y, z); if (parent) parent.add(b); return b; }

// ---------------------------------------------------------------- materials (shared)
export const MAT = {
  carcass: std('#f1f1ee', { roughness: 0.45 }),
  steel: std('#d6dbe0', { roughness: 0.28, metalness: 0.75 }),
  tub: std('#aeb6bf', { roughness: 0.3, metalness: 0.8 }),
  dark: std('#2c3036', { roughness: 0.5 }),
  rack: std('#8e99a6', { roughness: 0.4, metalness: 0.35 }),
  rackTip: std('#e9eef3', { roughness: 0.35 }),
  plate: std('#f8f6f0', { roughness: 0.25 }),
  band: std('#3e7c86', { roughness: 0.3 }),
  mug: std('#f3efe6', { roughness: 0.3 }),
  pot: std('#c9ced4', { roughness: 0.22, metalness: 0.9 }),
  fork: std('#e6e9ee', { roughness: 0.15, metalness: 1.0 }),
};

// ---------------------------------------------------------------- a rack: wire basket 0.52 x 0.5 x 0.12, front edge at z = 0,
// running back to z = -0.5, floor at y = 0. tines: rows of pins for plates (along x), every 0.05 m
export function rackGeo({ w = 0.52, d = 0.5, h = 0.12, tines = true, wire = 0.006 } = {}) {
  const g = [];
  const W = wire;
  // the top and bottom rims
  for (const y of [0.01, h]) { g.push(bx(w, W * 1.6, W * 1.6, 0, y, 0)); g.push(bx(w, W * 1.6, W * 1.6, 0, y, -d)); g.push(bx(W * 1.6, W * 1.6, d, -w / 2, y, -d / 2)); g.push(bx(W * 1.6, W * 1.6, d, w / 2, y, -d / 2)); }
  // side uprights every 0.05
  for (let x = -w / 2; x <= w / 2 + 1e-4; x += w / 10) { g.push(bx(W, h, W, x, h / 2, 0)); g.push(bx(W, h, W, x, h / 2, -d)); }
  for (let z = 0; z >= -d - 1e-4; z -= d / 10) { g.push(bx(W, h, W, -w / 2, h / 2, z)); g.push(bx(W, h, W, w / 2, h / 2, z)); }
  // floor grid
  for (let x = -w / 2; x <= w / 2 + 1e-4; x += w / 12) g.push(bx(W, W, d, x, 0.01, -d / 2));
  for (let z = 0; z >= -d - 1e-4; z -= d / 8) g.push(bx(w, W, W, 0, 0.01, z));
  // the front handle
  g.push(bx(w * 0.36, 0.012, 0.022, 0, h + 0.01, 0.012));
  // tines: rows across x at z = -0.06, -0.14 ... standing 0.085 tall
  if (tines) for (let z = -0.05; z > -d + 0.02; z -= 0.08) for (let x = -w / 2 + 0.03; x < w / 2 - 0.02; x += 0.03) g.push(bx(W * 0.9, 0.085, W * 0.9, x, 0.045, z));
  return mergeGeometries(g.map((x) => x.toNonIndexed()));
}
// small wheels under a rack (4)
function wheelsGeo(w = 0.52, d = 0.5) {
  const g = [];
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [-0.06, -d + 0.06]) g.push(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12).rotateZ(Math.PI / 2).translate(x, -0.012, z).toNonIndexed());
  return mergeGeometries(g);
}

// ---------------------------------------------------------------- a plate (dia 0.25 m) standing upright: its face looks along +z
export function plateGeos(r = 0.125) {
  const pts = [[0, 0], [r * 0.6, 0.0], [r * 0.66, 0.004], [r * 0.7, 0.012], [r * 0.98, 0.018], [r, 0.022], [r * 0.97, 0.024], [r * 0.7, 0.016], [r * 0.6, 0.01], [0, 0.01]].map(([a, b]) => new THREE.Vector2(a, b));
  const body = new THREE.LatheGeometry(pts, 40).rotateX(-Math.PI / 2);   // face (the well) looks along -z after this... flip:
  body.rotateY(Math.PI);
  const band = new THREE.TorusGeometry(r * 0.84, r * 0.035, 6, 48).translate(0, 0, 0.0155);
  return { body, band };
}
// a mug (0.08 dia, 0.095 tall), standing on its base at y = 0; handle on +x
export function mug(col = '#f3efe6', bandCol = '#c4623f') {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.036, 0], [0.04, 0.004], [0.041, 0.09], [0.043, 0.095], [0.037, 0.095], [0.035, 0.012], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), std(col, { roughness: 0.3, side: THREE.DoubleSide })); g.add(m);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0415, 0.0415, 0.014, 32, 1, true), std(bandCol, { roughness: 0.3 })); band.position.y = 0.072; g.add(band);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20, Math.PI * 1.3), std(col, { roughness: 0.3 })); h.rotation.z = -Math.PI * 0.65; h.position.set(0.045, 0.05, 0); g.add(h);
  return shad(g);
}
// coffee inside a mug (a dark disc), for Mum's
export function coffee(g) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.034, 24), std('#3b2416', { roughness: 0.15 })); c.rotation.x = -Math.PI / 2; c.position.y = 0.078; g.add(c); return g; }
// a big stock pot: 0.36 dia, 0.3 tall, two handles, a lid
export function stockPot() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#c9ced4', roughness: 0.22, metalness: 0.9, side: THREE.DoubleSide })); body.position.y = 0.15; g.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.175, 0.01, 48), MAT.pot); base.position.y = 0.005; g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.006, 8, 48), MAT.pot); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; g.add(rim);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16, Math.PI), std('#2b2b2e', { roughness: 0.5 })); h.position.set(s * 0.19, 0.25, 0); h.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); g.add(h); }
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.185, 40, 8, 0, Math.PI * 2, 0, 0.35), MAT.pot); lid.position.y = 0.3 - 0.185 * Math.cos(0.35) + 0.0; g.add(lid);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.03, 16), std('#2b2b2e')); knob.position.y = 0.3 + 0.185 * (1 - Math.cos(0.35)) + 0.012; g.add(knob);
  return shad(g);
}
// a fork, 0.19 long along +y (tines at +y), flat in the xy plane
export function fork({ handle = null } = {}) {
  const g = [];
  const hg = new THREE.BoxGeometry(0.016, 0.1, 0.006).translate(0, 0.05, 0);
  if (!handle) g.push(hg);
  g.push(new THREE.BoxGeometry(0.009, 0.03, 0.003).translate(0, 0.112, 0));
  g.push(new THREE.BoxGeometry(0.026, 0.016, 0.003).translate(0, 0.134, 0));
  for (let i = 0; i < 4; i++) g.push(new THREE.BoxGeometry(0.0042, 0.05, 0.0026).translate(-0.0105 + i * 0.007, 0.166, 0));
  const m = new THREE.Mesh(mergeGeometries(g.map((x) => x.toNonIndexed())), MAT.fork); m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  if (handle) { const h = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: handle, roughness: 0.35 })); h.castShadow = true; grp.add(h); }
  return grp;
}

// ---------------------------------------------------------------- the dial panel (a canvas): ECO / QUICK / AUTO / bolt round a dial
function bolt(g, x, y, s, fill) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  g.moveTo(8, -46); g.lineTo(-22, 6); g.lineTo(-2, 6); g.lineTo(-10, 46); g.lineTo(24, -10); g.lineTo(4, -10); g.lineTo(14, -46); g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1a1a1a'; g.stroke(); g.restore();
}
export const DIAL_ANG = { eco: -2.1, quick: -0.75, auto: 0.75, bolt: 2.1 };   // pointer angles (clockwise from up)
export function dialPanelTex() {
  return canvasTex(1024, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#e9ecef'); gr.addColorStop(1, '#c9ced4'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 120; i++) g.fillRect(0, i * 4.3, W, 1);
    const cx = W * 0.5, cy = H * 0.5, R = 150;
    g.font = '900 62px ITTInter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const at = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
    for (const [name, a] of [['ECO', DIAL_ANG.eco], ['QUICK', DIAL_ANG.quick], ['AUTO', DIAL_ANG.auto]]) {
      const [x, y] = at(a, R + 95); g.fillStyle = '#28323c'; g.fillText(name, x, y);
      const [x0, y0] = at(a, R + 12), [x1, y1] = at(a, R + 40); g.lineWidth = 9; g.strokeStyle = '#28323c'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    { const [x, y] = at(DIAL_ANG.bolt, R + 95); bolt(g, x, y, 1.25, '#ffd21f'); const [x0, y0] = at(DIAL_ANG.bolt, R + 12), [x1, y1] = at(DIAL_ANG.bolt, R + 40); g.lineWidth = 9; g.strokeStyle = '#d23a2a'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    for (let k = 0; k < 24; k++) { const a = -2.4 + k * 0.2; const [x0, y0] = at(a, R + 14), [x1, y1] = at(a, R + 26); g.lineWidth = 3; g.strokeStyle = '#6c7680'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    // the start button's label (right)
    g.fillStyle = '#28323c'; g.font = '800 40px ITTInter, Arial'; g.fillText('START', W * 0.86, H * 0.78);
  });
}
function knobTex() {
  return canvasTex(256, 256, (g, W) => {
    const gr = g.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2); gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(1, '#9aa3ad'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.44, W / 2 + Math.sin(a) * W * 0.44); g.lineTo(W / 2 + Math.cos(a) * W * 0.5, W / 2 + Math.sin(a) * W * 0.5); g.stroke(); }
    g.fillStyle = '#d23a2a'; g.fillRect(W / 2 - 9, 14, 18, 70);   // the pointer at the top
  });
}

// ---------------------------------------------------------------- the dishwasher
// model space (metres): x -0.3..0.3, y 0..0.85, z -0.6..0 (front at z = 0, facing +z). The root's origin is the left-back corner.
export function dishwasher({ plates = true } = {}) {
  const root = new THREE.Group(); root.name = 'dishwasher';
  const m = new THREE.Group(); m.position.set(0.3, 0, 0.6); root.add(m);
  const W = 0.6, H = 0.85, D = 0.6, PL = 0.1;   // plinth height
  // carcass: sides, top, back, the plinth (control strip on its front)
  rbox(0.02, H, D, 0.006, MAT.carcass, -W / 2 + 0.01, H / 2, -D / 2, m);
  rbox(0.02, H, D, 0.006, MAT.carcass, W / 2 - 0.01, H / 2, -D / 2, m);
  rbox(W, 0.03, D, 0.008, MAT.carcass, 0, H - 0.015, -D / 2, m);
  rbox(W, H, 0.02, 0.006, MAT.carcass, 0, H / 2, -D + 0.01, m);
  rbox(W - 0.04, PL, D - 0.02, 0.004, MAT.carcass, 0, PL / 2, -D / 2, m);
  // the tub inside: steel walls and floor (so an open door shows a steel cave)
  const tub = std('#b4bcc5', { roughness: 0.32, metalness: 0.75, side: THREE.DoubleSide });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.05, H - PL - 0.04, D - 0.05), tub); tb.geometry.groups = tb.geometry.groups.filter((gr, i) => i !== 4); tb.position.set(0, PL + (H - PL - 0.04) / 2, -D / 2 - 0.005); m.add(tb);
  // spray arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.012, 0.04), MAT.dark); arm.position.set(0, PL + 0.03, -D / 2); m.add(arm);
  // the control strip on the plinth front: the panel texture, the dial (rotates about z), the start button
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.06, PL - 0.012), new THREE.MeshStandardMaterial({ map: dialPanelTex(), roughness: 0.35, metalness: 0.2 }));
  panel.position.set(0, PL / 2, 0.0005); m.add(panel);
  const dial = new THREE.Group(); dial.position.set(0, PL / 2, 0.004); m.add(dial);
  const dr = 0.0265;
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr * 1.04, 0.016, 48), [std('#b7c0c9', { metalness: 0.8, roughness: 0.25 }), new THREE.MeshStandardMaterial({ map: knobTex(), metalness: 0.6, roughness: 0.3 }), std('#8d97a2', { metalness: 0.8 })]);
  knob.rotation.x = Math.PI / 2; knob.position.z = 0.008; dial.add(knob);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.008, dr * 1.7, 0.012), std('#9aa3ad', { metalness: 0.8, roughness: 0.3 })); grip.position.z = 0.02; dial.add(grip);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 24), std('#2fb36a', { emissive: '#2fb36a', emissiveIntensity: 0.3 })); btn.rotation.x = Math.PI / 2; btn.position.set(W * 0.36, PL * 0.62, 0.004); m.add(btn);
  // door: hinge at (y = PL, z = 0); closed it stands up the front. Stainless outer skin, steel inner, a handle bar along the top
  const door = new THREE.Group(); door.position.set(0, PL, 0); m.add(door);
  const DH = H - PL - 0.015;
  rbox(W - 0.004, DH, 0.03, 0.008, MAT.steel, 0, DH / 2, 0.015, door);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.06, DH - 0.05), tub); inner.position.set(0, DH / 2, -0.001); inner.rotation.y = Math.PI; door.add(inner);
  const bar = rbox(W * 0.7, 0.018, 0.02, 0.006, std('#9aa3ad', { metalness: 0.9, roughness: 0.2 }), 0, DH - 0.045, 0.045, door);
  for (const s of [-1, 1]) rbox(0.016, 0.03, 0.03, 0.005, std('#9aa3ad', { metalness: 0.9, roughness: 0.2 }), s * W * 0.33, DH - 0.045, 0.03, door);
  void bar;
  // a little display above the handle (on the door's top edge: lit in the climax)
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.016), new THREE.MeshStandardMaterial({ color: '#0d1a14', emissive: '#22ff9a', emissiveIntensity: 0.0 })); disp.position.set(W * 0.3, DH - 0.012, 0.0305); door.add(disp);
  // racks: the bottom rack rides on the door's runners at y = PL + 0.02; the top rack at y = 0.47
  const wg = wheelsGeo();
  const tineGeo = (() => { const g = []; for (let z = -0.05; z > -0.48; z -= 0.08) for (let x = -0.23; x < 0.24; x += 0.03) g.push(bx(0.0055, 0.085, 0.0055, x, 0.045, z).toNonIndexed()); return mergeGeometries(g); })();
  const mkRack = (y, h) => { const r = new THREE.Group(); r.position.set(0, y, -0.03); const a = new THREE.Mesh(rackGeo({ h: h === 'top' ? 0.1 : 0.12, tines: false }), MAT.rack); a.castShadow = true; a.receiveShadow = true; r.add(a);
    const tn = new THREE.Mesh(tineGeo, MAT.rack); tn.castShadow = true; r.add(tn); r.userData.tines = tn; const wh = new THREE.Mesh(wg, MAT.dark); r.add(wh); m.add(r); return r; };
  const bottom = mkRack(PL + 0.025, 'bottom'), top = mkRack(0.47, 'top');
  // the cutlery basket (front right of the bottom rack); its own scale group so a giant dishwasher can keep a person-sized one
  const basket = new THREE.Group(); basket.position.set(0.15, 0.0, -0.1); bottom.add(basket);
  const bk = new THREE.Group(); basket.add(bk);
  { const g = []; const bw = 0.16, bd = 0.1, bh = 0.13, Wd = 0.0045;
    for (const y of [0.005, bh]) { g.push(bx(bw, Wd, Wd, 0, y, bd / 2)); g.push(bx(bw, Wd, Wd, 0, y, -bd / 2)); g.push(bx(Wd, Wd, bd, -bw / 2, y, 0)); g.push(bx(Wd, Wd, bd, bw / 2, y, 0)); }
    for (let x = -bw / 2; x <= bw / 2 + 1e-4; x += bw / 8) { g.push(bx(Wd, bh, Wd, x, bh / 2, bd / 2)); g.push(bx(Wd, bh, Wd, x, bh / 2, -bd / 2)); }
    for (let z = -bd / 2; z <= bd / 2 + 1e-4; z += bd / 5) { g.push(bx(Wd, bh, Wd, -bw / 2, bh / 2, z)); g.push(bx(Wd, bh, Wd, bw / 2, bh / 2, z)); }
    for (const x of [-bw / 6, bw / 6]) g.push(bx(Wd, bh, bd, x, bh / 2, 0));
    g.push(bx(bw, Wd, bd, 0, 0.005, 0));
    const mesh = new THREE.Mesh(mergeGeometries(g.map((x) => x.toNonIndexed())), MAT.rack); mesh.castShadow = true; bk.add(mesh);
    // a handle arching over the middle
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 16, Math.PI), MAT.rack); h.position.set(0, bh, 0); bk.add(h);
    // cutlery already in it (spoons and knives: a few sticks with heads poking up), not in the slot the fork goes in
    for (let i = 0; i < 9; i++) { const x = -bw / 2 + 0.012 + (i % 5) * 0.022 + (i > 4 ? 0.06 : 0), z = -0.03 + (i % 2) * 0.05; if (x > bw / 6 - 0.01 && x < bw / 2) continue; const s = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.16, 0.003), MAT.fork); s.position.set(x, 0.09, z); s.rotation.z = (i % 3 - 1) * 0.08; bk.add(s); }
  }
  basket.userData.slot = v3(0.055, 0.13, 0.0);   // the empty slot (basket space), where the fork goes
  // plates in the bottom rack: 2 rows of 6 upright, mugs upside down on the top rack
  const pl = [];
  if (plates) {
    const pg = plateGeos();
    for (let i = 0; i < 10; i++) {
      const p = new THREE.Group(); const b = new THREE.Mesh(pg.body, MAT.plate), bd = new THREE.Mesh(pg.band, MAT.band); p.add(b, bd); p.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      p.position.set(-0.2 + (i % 5) * 0.075, 0.128, -0.22 - Math.floor(i / 5) * 0.16); p.rotation.y = Math.PI / 2; bottom.add(p); pl.push(p);
    }
  }
  const mugs = [];
  if (plates) for (let i = 0; i < 6; i++) { const c = mug(i % 2 ? '#f3efe6' : '#e8d7b5', i % 3 ? '#3e7c86' : '#c4623f'); c.rotation.x = Math.PI; c.position.set(-0.18 + (i % 3) * 0.12, 0.105, -0.12 - Math.floor(i / 3) * 0.2); top.add(c); mugs.push(c); }
  shad(m);
  // world reference points (model space -> via root): the dial centre, the start button, the chimney-less top centre
  const api = {
    root, m, door, bottom, top, basket, dial, btn, disp, plates: pl, mugs, W, H, D, PL, DH,
    // k: the scale (1 = 0.6 m wide); door: radians open (0 shut, PI/2 flat); bottom / top: metres pulled out;
    // dial: radians (clockwise as seen from the front); start: 0..1 pressed; glow: display / start light 0..1; basketMax: a cap on the
    // cutlery basket's own scale (a person-sized basket in a giant one)
    set({ k = 1, door: d = 0, bottom: b = 0, top: tp = 0, dial: a = DIAL_ANG.eco, start = 0, glow = 0, basketMax = 99, tines = true } = {}) {
      root.scale.setScalar(S * k);
      bottom.userData.tines.visible = tines;
      door.rotation.x = d;
      bottom.position.z = -0.03 + b; top.position.z = -0.03 + tp;
      dial.rotation.z = -a;
      btn.position.z = 0.004 - 0.003 * start; btn.material.emissiveIntensity = 0.3 + 2.2 * glow;
      disp.material.emissiveIntensity = 1.6 * glow;
      const bs = Math.min(1, basketMax / k); bk.scale.setScalar(bs);
      // the bottom rack follows the door while it opens (it sits on the door's runners when pulled out)
      return api;
    },
    // model-space point -> world
    world(p) { root.updateMatrixWorld(true); return m.localToWorld(p.clone()); },
    dialWorld() { root.updateMatrixWorld(true); return dial.localToWorld(v3(0, 0, 0.02)); },
    slotWorld() { root.updateMatrixWorld(true); return basket.children[0].localToWorld(basket.userData.slot.clone()); },
  };
  api.set({});
  return api;
}

// ---------------------------------------------------------------- the endless bottom rack: n segments along a path
// path: { at(s) -> { p: Vector3 (world, on the floor), tan: Vector3 (unit, horizontal) } , len }
// set(path, front, { yawAt(i, worldPos) -> plate yaw (world, radians; plate faces +z at 0) | null, lift })
//   front: arclength (world units) of the rack's front (handle) end; segments trail behind it toward s = 0; any with s < 0 hide
export function rackLine(scene, n = 80, { seg = 0.5 * S, plates = 3 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const rk = new THREE.InstancedMesh(rackGeo({ d: 0.5, tines: true }).scale(S, S, S), MAT.rack, n);
  const wh = new THREE.InstancedMesh(wheelsGeo().scale(S, S, S), MAT.dark, n);
  const pg = plateGeos(); pg.body.scale(S, S, S); pg.band.scale(S, S, S);
  const pb = new THREE.InstancedMesh(pg.body, MAT.plate, n * plates), pd = new THREE.InstancedMesh(pg.band, MAT.band, n * plates);
  for (const x of [rk, wh, pb, pd]) { x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; g.add(x); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = v3(), SC = v3(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const api = {
    group: g, n, seg,
    set(path, front, { yawAt = null, lift = 0.12 * S * 0.2, k = 1 } = {}) {
      for (let i = 0; i < n; i++) {
        const s = front - i * seg;           // this segment's front edge
        if (s - seg < -0.01 || s > path.len + 1e-3) { rk.setMatrixAt(i, Z); wh.setMatrixAt(i, Z); for (let j = 0; j < plates; j++) { pb.setMatrixAt(i * plates + j, Z); pd.setMatrixAt(i * plates + j, Z); } continue; }
        const a = path.at(s - seg / 2), yaw = Math.atan2(a.tan.x, a.tan.z);
        // the segment's model front is at z = 0 and runs back to -0.5: centre it, its front along the tangent
        P.copy(a.p).addScaledVector(a.tan, seg / 2); P.y += lift;
        Q.setFromEuler(E.set(0, yaw, 0)); M.compose(P, Q, SC.set(k, k, k)); rk.setMatrixAt(i, M); wh.setMatrixAt(i, M);
        for (let j = 0; j < plates; j++) {
          const sp = s - seg * (j + 0.5) / plates, b = path.at(sp);
          const pp = b.p.clone(); pp.y += lift + 0.128 * S * k;
          const py = yawAt ? yawAt(i * plates + j, pp, yaw) : yaw + Math.PI / 2;
          Q.setFromEuler(E.set(0, py, 0)); M.compose(pp, Q, SC.set(k, k, k));
          pb.setMatrixAt(i * plates + j, M); pd.setMatrixAt(i * plates + j, M);
        }
      }
      for (const x of [rk, wh, pb, pd]) x.instanceMatrix.needsUpdate = true;
    },
  };
  return api;
}
// a path through world points (on the ground), arclength-parametrised with a Catmull-Rom curve
export function groundPath(pts) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  const len = c.getLength();
  return { len, curve: c,
    at(s) { const u = clamp(s / len, 0, 1); const p = c.getPointAt(u), tn = c.getTangentAt(u); tn.y = 0; tn.normalize(); return { p, tan: tn }; } };
}

// ---------------------------------------------------------------- the moon: a cratered sphere (emissive), and a clean "polished" coat
export function moon(R = 60) {
  const tex = canvasTex(1024, 512, (g, W, H) => {
    g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, W, H);
    const rnd = (i) => { const s = Math.sin(i * 91.17 + 7.3) * 43758.5; return s - Math.floor(s); };
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(120,118,112,0.35)'; g.beginPath(); g.ellipse(rnd(i) * W, H * (0.2 + rnd(i + 50) * 0.6), 40 + rnd(i + 9) * 110, 30 + rnd(i + 19) * 80, 0, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 140; i++) { const x = rnd(i + 100) * W, y = rnd(i + 300) * H, r = 3 + rnd(i + 500) ** 2 * 26; g.fillStyle = 'rgba(90,88,84,0.4)'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(250,248,240,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x - 1, y - 1, r, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.9, fog: false });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), mat); m.userData.noAO = true;
  const g = new THREE.Group(); g.add(m);
  return { group: g, mesh: m, mat, R };
}

// ---------------------------------------------------------------- the fridge notes: STEP 1, STEP 2, (a clean patch), STEP 4
export function fridgeNotes() {
  const tex = canvasTex(512, 640, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const note = (x, y, rot, col, txt) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-92, -86, 190, 180); g.fillStyle = col; g.fillRect(-96, -92, 190, 180);
      g.fillStyle = '#2a2a2a'; g.font = '900 46px ITTInter, Arial'; g.textAlign = 'center'; g.fillText('STEP', 0, -18); g.font = '900 70px ITTInter, Arial'; g.fillText(txt, 0, 56); g.restore();
      g.fillStyle = '#d33'; g.beginPath(); g.arc(x, y - 80, 13, 0, Math.PI * 2); g.fill(); };
    note(130, 130, -0.06, '#ffe680', '1'); note(380, 140, 0.05, '#ffb3c7', '2');
    // where step 3 should be: a paler rectangle of fridge door and an empty magnet
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(40, 300, 186, 176); g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 3; g.strokeRect(40, 300, 186, 176);
    g.fillStyle = '#3a7bd5'; g.beginPath(); g.arc(133, 312, 13, 0, Math.PI * 2); g.fill();
    note(380, 400, -0.04, '#a8e6ff', '4');
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.525), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7 }));
  return m;
}

// ---- Ponlai plates as a horizon band over the stage sky ----
// The stage's gradient sky (and its stars) stays behind; Ponlai sea / sky plates (rendered by Ponlai, the Ponlai pipeline's
// stills in web/assets/ponlai) are blended over it around the horizon, fading out toward their top edge, so a shot that
// looks up still meets the night gradient and the stars. Plates are sampled by view direction (at infinity), as in
// nightglass.js seaSky: { tex, yaw (deg from -z toward +x), pitch (deg above the horizon), fov (vertical deg), aspect, gain }.
export function plateBand(scene, plates, { gain = 1, fadeTop = 0.45, renderOrder = -9 } = {}) {
  const N = plates.length;
  const basis = (p) => {
    const y = THREE.MathUtils.degToRad(p.yaw || 0), e = THREE.MathUtils.degToRad(p.pitch || 0);
    const f = new THREE.Vector3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
    const r = new THREE.Vector3(Math.cos(y), 0, Math.sin(y)), u = new THREE.Vector3().crossVectors(r, f);
    return new THREE.Matrix3().set(r.x, r.y, r.z, u.x, u.y, u.z, f.x, f.y, f.z);
  };
  const U = { tex: { value: plates.map((p) => p.tex) }, M: { value: plates.map(basis) },
    tn: { value: plates.map((p) => { const ty = Math.tan(THREE.MathUtils.degToRad(p.fov) / 2); return new THREE.Vector2(ty * p.aspect, ty); }) },
    g: { value: plates.map((p) => p.gain ?? 1) }, gain: { value: gain }, fadeTop: { value: fadeTop }, opacity: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true, fog: false,
    vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform sampler2D tex[${N}]; uniform mat3 M[${N}]; uniform vec2 tn[${N}]; uniform float g[${N}];
      uniform float gain, fadeTop, opacity;
      vec4 plate(sampler2D t, mat3 m, vec2 tg, float gi, vec3 dir){
        vec3 q = m * dir; if (q.z <= 0.001 || gi <= 0.0) return vec4(0.0);
        vec2 uv = vec2(q.x / q.z / tg.x, q.y / q.z / tg.y) * 0.5 + 0.5;
        if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return vec4(0.0);
        float w = smoothstep(0.0, 0.18, uv.x) * smoothstep(0.0, 0.18, 1.0 - uv.x) * smoothstep(0.0, 0.03, uv.y) * smoothstep(0.0, fadeTop, 1.0 - uv.y);
        return vec4(texture2D(t, uv).rgb * gi * w, w); }
      void main(){
        vec3 dir = normalize(d); vec4 a = vec4(0.0);
        ${Array.from({ length: N }, (_, i) => `a += plate(tex[${i}], M[${i}], tn[${i}], g[${i}], dir);`).join('\n        ')}
        if (a.a <= 0.0001) discard;
        gl_FragColor = vec4(a.rgb / a.a * gain, min(a.a, 1.0) * opacity); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m);
  mesh.frustumCulled = false; mesh.renderOrder = renderOrder; mesh.userData.noAO = true; mesh.castShadow = false;
  scene.add(mesh); mesh.U = U;
  return mesh;
}
