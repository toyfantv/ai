// Episode 867 (INV-056 "Middle School Recorder Practice", video-farm stories/oddtilt-originals/INV-056_middle_school_recorder_practice.md):
// props and set pieces, built in metres inside groups scaled by S (toaster769's wrap()).
//   recorder(col)        a plastic soprano recorder; origin at the mouthpiece tip, the bore runs down -y (0.32 m); .userData.bell
//   noteSprites(scene,n) music notes (sour green / brown / pink glyphs) as sprites: .set(t, list of { t0, pos, vel, dur, size, col, glyph, wob })
//   ringWave()           an additive shockwave ring (a torus in the xy plane) for the squeak and the blow
//   mace()               the executioner's spiked mace: a haft along +y (0.95 m), an iron head with cone spikes at the top
//   hood()               the executioner's black hood (a pointed cowl with eye holes)
//   spiral(o)            a stone spiral staircase in a cutaway tower: centre column, wedge steps, the back half of the wall, torches
//                        .stepY(a) = the tread height at angle a (radians, from +x toward +z), o = { R, r, rise, turns, steps }
//   gauge()              a pressure gauge (a dial with a red zone, a needle .userData.needle turns about z)
//   gasPipe(len)         a fat yellow gas line along +x with a stencil, flanges, and a vertical riser with an open nipple (.userData.nipple)
//   derrick(h)           an oil derrick (a lattice tower) and flareStack(h) (a tall pipe with a flame cone .userData.flame)
//   deckTex()            the rig's steel deck (yellow-lined chequer plate); hatch() a deck hatch whose lid (.userData.lid) hinges up
//   wingBlock()          the music wing: a two-storey brick block with windows, MUSIC over the doors; .userData.chunk is the part that flies
//   stoneTex(), flagTex() dungeon wall and floor textures; brickHole() a ragged dark hole decal for a stone wall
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

// ---------------------------------------------------------------- the recorder
export function recorder(col = '#f3ead6') {
  return wrap((m, g) => {
    const pl = std(col, { roughness: 0.35 }), dark = std('#1a1410', { roughness: 0.8 });
    cyl(0.0105, 0.0125, 0.06, pl, 0, -0.03, 0, m, 16);                // the head joint (beak)
    const lab = box(0.012, 0.008, 0.006, dark, 0, -0.045, 0.011, m); void lab;   // the window (labium)
    cyl(0.0125, 0.0125, 0.012, std('#d8cdb4', { roughness: 0.35 }), 0, -0.066, 0, m, 16);
    cyl(0.0105, 0.0085, 0.2, pl, 0, -0.172, 0, m, 16);                // the body
    cyl(0.0095, 0.0125, 0.05, pl, 0, -0.297, 0, m, 16);               // the foot (bell)
    for (let i = 0; i < 7; i++) { const h = mesh(new THREE.CircleGeometry(0.0032, 10), dark, 0, -0.1 - i * 0.026, 0.0102 - i * 0.0002, m); h.castShadow = false; }
    const bell = new THREE.Object3D(); bell.position.set(0, -0.325, 0); m.add(bell); g.userData.bell = bell;
  });
}

// ---------------------------------------------------------------- music notes (sprites)
const GLYPHS = ['♪', '♫', '♬', '♩'];
const noteTex = {};
function nTex(glyph, col) {
  const k = glyph + col; if (noteTex[k]) return noteTex[k];
  return (noteTex[k] = canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = '900 104px "Segoe UI Symbol", "Arial Unicode MS", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 12; c.strokeStyle = '#111'; c.strokeText(glyph, w / 2, h / 2 + 4); c.fillStyle = col; c.fillText(glyph, w / 2, h / 2 + 4); }));
}
export function noteSprites(scene, n = 160) {
  const sp = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nTex(GLYPHS[0], '#9cff3a'), transparent: true, depthWrite: false, fog: false })); s.visible = false; s.renderOrder = 9; scene.add(s); sp.push(s); }
  return { set(t, list) { let k = 0; for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue; const s = sp[k++], u = a / d.dur;
      s.visible = true; s.material.map = nTex(d.glyph ?? GLYPHS[k % 4], d.col ?? '#9cff3a');
      s.position.copy(d.pos).addScaledVector(d.vel, a); s.position.x += Math.sin(a * 7 + k) * (d.wob ?? 0.08) * S;
      s.scale.setScalar(d.size * (0.6 + 0.6 * Math.min(1, u * 5))); s.material.rotation = 0.35 * Math.sin(a * 5 + k);
      s.material.opacity = Math.min(1, u * 8) * (1 - u * u); }
    for (; k < n; k++) sp[k].visible = false; } };
}

// ---------------------------------------------------------------- a shockwave ring
export function ringWave(col = '#c8ff6a') {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.visible = false; m.renderOrder = 9;
  m.set = (k, r, pos, look) => { m.visible = k > 0 && k < 1; if (!m.visible) return; m.position.copy(pos); m.scale.set(r * k, r * k, r * k * (1 + 2 * k)); m.material.opacity = 0.85 * (1 - k); if (look) m.lookAt(look); };
  return m;
}

// ---------------------------------------------------------------- the executioner's kit
export function mace() {
  return wrap((m, g) => {
    const wood = std('#5a3a22', { roughness: 0.8 }), iron = std('#3a3c42', { metalness: 0.85, roughness: 0.35 }), band = std('#8a6a3a', { metalness: 0.6, roughness: 0.4 });
    cyl(0.022, 0.026, 0.95, wood, 0, 0.475, 0, m, 12);
    for (const y of [0.08, 0.16, 0.8]) cyl(0.03, 0.03, 0.03, band, 0, y, 0, m, 12);
    const head = mesh(new THREE.SphereGeometry(0.12, 16, 12), iron, 0, 1.02, 0, m); void head;
    const dirs = []; for (let i = 0; i < 14; i++) { const yy = 1 - 2 * (i + 0.5) / 14, r = Math.sqrt(1 - yy * yy), th = i * 2.39996; dirs.push(v3(Math.cos(th) * r, yy, Math.sin(th) * r)); }
    for (const d of dirs) { if (d.y < -0.7) continue; const sp = mesh(new THREE.ConeGeometry(0.03, 0.1, 8), std('#c8ccd2', { metalness: 0.9, roughness: 0.25 }), 0, 0, 0, m); sp.position.set(0, 1.02, 0).addScaledVector(d, 0.15); sp.quaternion.setFromUnitVectors(v3(0, 1, 0), d); }
    const tip = new THREE.Object3D(); tip.position.set(0, 1.02, 0); m.add(tip); g.userData.head = tip;
  });
}
export function hood() {
  return wrap((m) => {
    const cloth = std('#141416', { roughness: 0.95 });
    const c = mesh(new THREE.ConeGeometry(0.21, 0.5, 4, 1), cloth, 0, 0.14, 0, m); c.rotation.y = Math.PI / 4; c.scale.set(1.15, 1, 1.05);
    const hem = box(0.42, 0.18, 0.42, cloth, 0, -0.08, 0, m); void hem;
    for (const x of [-0.065, 0.065]) { const e = box(0.07, 0.035, 0.02, std('#000000', { roughness: 1 }), x, 0.02, 0.215, m); e.rotation.z = x > 0 ? -0.15 : 0.15; const w = box(0.03, 0.012, 0.004, new THREE.MeshBasicMaterial({ color: '#ffcf7a', toneMapped: false }), x, 0.02, 0.227, m); void w; }
  });
}

// ---------------------------------------------------------------- textures
export function stoneTex(rep = [4, 2]) {
  const t = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#5c544a'; c.fillRect(0, 0, W, H);
    const rows = 8; for (let r = 0; r < rows; r++) { const h = H / rows, off = (r % 2) * 40; for (let x = -off; x < W; x += 80 + 20 * hash(r * 7 + x)) { const w = 70 + 30 * hash(r + x * 0.3);
      const l = 28 + 18 * hash(r * 13 + x); c.fillStyle = `hsl(32, ${8 + 8 * hash(x + r)}%, ${l}%)`; c.fillRect(x + 3, r * h + 3, w - 6, h - 6);
      c.fillStyle = 'rgba(255,240,210,0.08)'; c.fillRect(x + 3, r * h + 3, w - 6, 5); } }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)'; c.fillRect(hash(i) * W, hash(i + 3) * H, 3, 3); }
    c.fillStyle = 'rgba(40,70,30,0.18)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(hash(i + 50) * W, H * (0.75 + 0.25 * hash(i + 51)), 40, 18, 0, 0, 7); c.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}
export function flagTex(rep = [5, 5]) {
  const t = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#2e2924'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const l = 34 + 12 * hash(i * 4 + j); c.fillStyle = `hsl(30, 10%, ${l}%)`; c.fillRect(i * 128 + 5 + 6 * hash(i + j), j * 128 + 5, 118, 118 - 6 * hash(j)); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.06)'; c.fillRect(hash(i + 9) * W, hash(i + 11) * H, 3, 3); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}
export function brickHole(w = 1.6, h = 2.0) {
  const tx = canvasTex(256, 320, (c, W, H) => { c.clearRect(0, 0, W, H);
    const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const r = 0.34 + 0.1 * hash(i * 3); pts.push([W / 2 + Math.cos(a) * r * W, H / 2 + Math.sin(a) * r * H]); }
    c.fillStyle = '#7a6a58'; c.beginPath(); pts.forEach(([x, y], i) => { const X = W / 2 + (x - W / 2) * 1.12, Y = H / 2 + (y - H / 2) * 1.12; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill();
    c.fillStyle = '#0c0a08'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.05, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }));
}
export function deckTex(rep = [10, 10]) {
  const t = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#7e8790'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { c.fillStyle = 'rgba(40,46,54,0.45)'; c.save(); c.translate(i * 16 + 8, j * 16 + 8); c.rotate((i + j) % 2 ? 0.8 : -0.8); c.fillRect(-5, -1.5, 10, 3); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * W, hash(i + 2) * H, 2, 2);
    c.strokeStyle = 'rgba(30,34,40,0.8)'; c.lineWidth = 3; c.strokeRect(1, 1, W - 2, H - 2); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}

// ---------------------------------------------------------------- the spiral staircase
export function spiral({ R = 1.9, r = 0.32, rise = 0.19, steps = 18, turns = 3.2 } = {}) {
  const n = Math.round(steps * turns), da = Math.PI * 2 / steps;
  const g = wrap((m) => {
    const st = std('#8a8072', { roughness: 0.9, flatShading: true }), st2 = std('#6e665a', { roughness: 0.92 });
    const H = n * rise + 2.6;
    cyl(r, r, H, st2, 0, H / 2, 0, m, 20);
    for (let i = 0; i < n; i++) { const a0 = i * da, a1 = a0 + da * 1.04, y = (i + 1) * rise;
      const sh = new THREE.Shape(); sh.moveTo(Math.cos(a0) * r * 0.9, Math.sin(a0) * r * 0.9); sh.lineTo(Math.cos(a0) * R, Math.sin(a0) * R); sh.lineTo(Math.cos(a1) * R, Math.sin(a1) * R); sh.lineTo(Math.cos(a1) * r * 0.9, Math.sin(a1) * r * 0.9);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: rise * 1.4, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, y, 0);
      const s = mesh(geo, i % 2 ? st : std('#958a7a', { roughness: 0.9, flatShading: true }), 0, 0, 0, m); void s; }
    // the back half of the tower (z < 0: the side away from the camera), stone inside
    const wallT = stoneTex([3, Math.round(H / 1.6)]);
    const w = mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, H, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.92, side: THREE.BackSide }), 0, H / 2, 0, m); w.castShadow = false;
    const out = mesh(new THREE.CylinderGeometry(R + 0.5, R + 0.5, H, 40, 1, true, Math.PI / 2, Math.PI), std('#4a443c', { roughness: 0.95 }), 0, H / 2, 0, m); void out;
    // the cut edges of the wall (thickness)
    for (const s of [-1, 1]) box(0.45, H, 0.02, std('#5e564c', { roughness: 0.95 }), s * (R + 0.28), H / 2, 0, m);
    mesh(new THREE.CircleGeometry(R + 0.5, 40), std('#3a342e', { roughness: 0.95 }), 0, 0.001, 0, m).rotation.x = -Math.PI / 2;
  });
  g.userData.stepY = (a) => { const i = Math.floor(a / da); return Math.max(0, Math.min(n, i + 1)) * rise; };
  g.userData.n = n; g.userData.da = da; g.userData.top = n * rise; g.userData.R = R; g.userData.r = r;
  return g;
}

// ---------------------------------------------------------------- the rig
export function gauge() {
  const face = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#f6f2e8'; c.beginPath(); c.arc(W / 2, H / 2, 124, 0, 7); c.fill();
    c.lineWidth = 22; c.strokeStyle = '#2fbf4a'; c.beginPath(); c.arc(W / 2, H / 2, 98, Math.PI * 0.75, Math.PI * 1.55); c.stroke();
    c.strokeStyle = '#ffcf1a'; c.beginPath(); c.arc(W / 2, H / 2, 98, Math.PI * 1.55, Math.PI * 1.95); c.stroke();
    c.strokeStyle = '#e0242f'; c.beginPath(); c.arc(W / 2, H / 2, 98, Math.PI * 1.95, Math.PI * 2.25); c.stroke();
    c.fillStyle = '#111'; c.font = FONT(900, 26); c.textAlign = 'center'; c.fillText('PSI', W / 2, H / 2 + 60); c.font = FONT(900, 20); c.fillText('DANGER', W / 2 + 70, H / 2 + 24); });
  return wrap((m, g) => {
    cyl(0.16, 0.16, 0.06, std('#c8ccd2', { metalness: 0.9, roughness: 0.25 }), 0, 0, 0, m, 32).rotation.x = Math.PI / 2;
    const f = mesh(new THREE.CircleGeometry(0.145, 32), new THREE.MeshStandardMaterial({ map: face, roughness: 0.4 }), 0, 0, 0.031, m); void f;
    const nd = new THREE.Group(); nd.position.set(0, 0, 0.036); m.add(nd);
    box(0.012, 0.12, 0.004, std('#111111'), 0, 0.055, 0, nd); cyl(0.014, 0.014, 0.01, std('#e0242f'), 0, 0, 0, nd, 12).rotation.x = Math.PI / 2;
    g.userData.needle = nd;
    const glass = mesh(new THREE.CircleGeometry(0.15, 32), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.05 }), 0, 0, 0.04, m); glass.castShadow = false;
  });
}
export function gasPipe(len = 12) {
  const sten = canvasTex(512, 64, (c, W, H) => { c.fillStyle = '#f2c21a'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b1d22'; c.font = FONT(900, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('▶  GAS  •  HIGH PRESSURE  ▶', W / 2, H / 2 + 2); });
  return wrap((m, g) => {
    const y = std('#f2c21a', { roughness: 0.45, metalness: 0.3 }), fl = std('#c8ccd2', { metalness: 0.8, roughness: 0.3 }), dk = std('#2a2e34', { metalness: 0.6, roughness: 0.4 });
    const p = cyl(0.2, 0.2, len, new THREE.MeshStandardMaterial({ map: sten, roughness: 0.45, metalness: 0.3 }), len / 2, 0, 0, m, 28); p.rotation.z = Math.PI / 2;
    sten.wrapS = THREE.RepeatWrapping; sten.repeat.set(len / 3, 1); sten.rotation = 0;
    for (let x = 0.4; x < len; x += 2.0) { const f = cyl(0.26, 0.26, 0.08, fl, x, 0, 0, m, 28); f.rotation.z = Math.PI / 2; }
    for (let x = 1.4; x < len; x += 3.0) box(0.12, 0.9, 0.3, dk, x, -0.65, 0, m);   // supports
    // the riser: up from the main line, an elbow, the open nipple pointing +z (where the recorder goes)
    const rx = 0.0;
    cyl(0.08, 0.08, 0.62, y, rx, 0.45, 0, m, 20);
    cyl(0.11, 0.11, 0.06, fl, rx, 0.2, 0, m, 20);
    const el = mesh(new THREE.TorusGeometry(0.12, 0.08, 14, 20, Math.PI / 2), y, rx, 0.76, 0.12, m); el.rotation.y = -Math.PI / 2; el.rotation.z = 0;
    const nip = cyl(0.05, 0.05, 0.22, fl, rx, 0.88, 0.22, m, 18); nip.rotation.x = Math.PI / 2;
    const vw = mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20), std('#e0242f', { roughness: 0.5 }), rx + 0.17, 0.45, 0, m); vw.rotation.y = Math.PI / 2;
    const hole = mesh(new THREE.CircleGeometry(0.032, 16), std('#050505', { roughness: 1 }), rx, 0.88, 0.332, m); void hole;
    const tip = new THREE.Object3D(); tip.position.set(rx, 0.88, 0.335); m.add(tip); g.userData.nipple = tip;
    // the glow that races down the line when you blow (a band on the pipe), .userData.glow.position.x moves it
    const gl = cyl(0.215, 0.215, 0.9, new THREE.MeshBasicMaterial({ color: '#9cff3a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0, 0, 0, m, 28);
    gl.rotation.z = Math.PI / 2; gl.visible = false; gl.castShadow = false; g.userData.glow = gl; g.userData.len = len;
  });
}
export function derrick(h = 22) {
  return wrap((m) => {
    const st = std('#d84a2a', { roughness: 0.55, metalness: 0.4 }), w = std('#f4f2ee', { roughness: 0.5, metalness: 0.3 });
    const b = 3.2, tp = 0.7, seg = 9;
    const at = (k, sx, sz) => v3(sx * (b + (tp - b) * k), h * k, sz * (b + (tp - b) * k));
    const strut = (a, c, mat, r = 0.06) => { const d = c.clone().sub(a), L = d.length(); const s = mesh(new THREE.CylinderGeometry(r, r, L, 6), mat, 0, 0, 0, m); s.position.copy(a).add(c).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); };
    const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (const [sx, sz] of C) strut(at(0, sx, sz), at(1, sx, sz), st, 0.12);
    for (let i = 0; i < seg; i++) { const k0 = i / seg, k1 = (i + 1) / seg;
      for (let j = 0; j < 4; j++) { const [ax, az] = C[j], [bx, bz] = C[(j + 1) % 4]; strut(at(k0, ax, az), at(k1, bx, bz), i % 2 ? st : w); strut(at(k1, ax, az), at(k1, bx, bz), w, 0.05); } }
    box(2.2, 0.5, 2.2, st, 0, h + 0.25, 0, m); box(4.2, 0.25, 4.2, std('#3a3e46', { metalness: 0.6, roughness: 0.5 }), 0, h * 0.42, 0, m);
  });
}
export function flareStack(h = 16) {
  return wrap((m, g) => {
    const st = std('#d8dce2', { roughness: 0.5, metalness: 0.5 }), rd = std('#d84a2a', { roughness: 0.5, metalness: 0.4 });
    for (let i = 0; i < 6; i++) cyl(0.32, 0.32, h / 6, i % 2 ? st : rd, 0, h / 12 + i * h / 6, 0, m, 16);
    const fl = new THREE.Group(); fl.position.set(0, h + 0.1, 0); m.add(fl); g.userData.flame = fl;
    const mats = [['#ff4a10', 0.85, 0.5, 3.2], ['#ffa22a', 0.85, 0.36, 2.4], ['#fff2a0', 0.9, 0.2, 1.4]];
    for (const [c, o, r, l] of mats) { const cn = mesh(new THREE.ConeGeometry(r, l, 14, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), 0, l / 2, 0, fl); cn.castShadow = false; }
  });
}
export function hatch() {
  return wrap((m, g) => {
    const st = std('#f2c21a', { roughness: 0.5, metalness: 0.4 }), dk = std('#0a0b0d', { roughness: 1 });
    for (const [w, d, x, z] of [[1.4, 0.15, 0, 0.625], [1.4, 0.15, 0, -0.625], [0.15, 1.1, 0.625, 0], [0.15, 1.1, -0.625, 0]]) box(w, 0.12, d, st, x, 0.06, z, m);
    mesh(new THREE.PlaneGeometry(1.1, 1.1), dk, 0, 0.005, 0, m).rotation.x = -Math.PI / 2;
    const hinge = new THREE.Group(); hinge.position.set(0, 0.12, -0.6); m.add(hinge);
    const lid = box(1.22, 0.06, 1.22, std('#7e8790', { roughness: 0.5, metalness: 0.6 }), 0, 0.03, 0.6, hinge); void lid;
    box(0.3, 0.05, 0.05, std('#e0242f'), 0, 0.08, 1.0, hinge);
    g.userData.lid = hinge;
  });
}

// ---------------------------------------------------------------- the school's music wing
export function wingBlock(w = 12, d = 9, h = 7) {
  const winT = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#b8653e'; c.fillRect(0, 0, W, H);
    for (let r = 0; r < 16; r++) for (let x = (r % 2) * -8; x < W; x += 32) { c.fillStyle = `hsl(14, ${38 + 10 * hash(r * 9 + x)}%, ${36 + 8 * hash(r + x)}%)`; c.fillRect(x + 1, r * 16 + 1, 30, 14); } });
  winT.wrapS = winT.wrapT = THREE.RepeatWrapping; winT.repeat.set(w / 2, h / 2);
  const sign = canvasTex(512, 128, (c, W, H) => { c.fillStyle = '#1b3a8a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = FONT(900, 74); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♫ MUSIC ♫', W / 2, H / 2 + 4); });
  return wrap((m, g) => {
    const chunk = new THREE.Group(); m.add(chunk); g.userData.chunk = chunk;
    const brick = new THREE.MeshStandardMaterial({ map: winT, roughness: 0.85 });
    box(w, h, d, brick, 0, h / 2, 0, chunk);
    box(w + 0.3, 0.35, d + 0.3, std('#e8e2d4', { roughness: 0.7 }), 0, h + 0.17, 0, chunk);
    const gl = std('#9fd8ff', { roughness: 0.1, metalness: 0.3, emissive: '#3a6a8a', emissiveIntensity: 0.25 }), fr = std('#f4f2ee', { roughness: 0.6 });
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) { const x = -w / 2 + 1.3 + i * (w - 2.6) / 4, y = 1.6 + f * 3.1;
      box(1.5, 1.5, 0.08, fr, x, y, d / 2 + 0.02, chunk); box(1.3, 1.3, 0.08, gl, x, y, d / 2 + 0.05, chunk); }
    const sg = mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.2 }), 0, 3.25, d / 2 + 0.06, chunk); void sg;
    // the open side (the torn face it shows in orbit): the band room's floor, chairs and stands inside are set by the episode
  });
}
export { hash, v3 };
