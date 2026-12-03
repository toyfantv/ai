// ep844 INV-044 "How You Invented the Microwave": props and VFX built in code (every value a pure function of t).
//   - the frozen burrito (chars to charcoal, frosts over), its two halves (a cross-section: char ring, filling, a blue ice
//     core), the foil burrito, a steel fork, a kitchen knife, the dual blowtorches, the chocolate bar that melts in a pocket;
//   - the copper radar magnetron (fins, magnets, the glowing antenna), its wave rings;
//   - the microwave: a steel cavity whose panels fly in (the Faraday box montage), a glass turntable that spins, a ceramic
//     plate that glows lava-hot, a door on a hinge with a perforated metal mesh window (alpha-tested holes: a cut-out, so no
//     transparency sorting), an LED display that shows any text; the oven timer display;
//   - the wall breaker with its lever, the TOY FAN TV poster on one nail, the fridge magnet;
//   - the breakaway back wall (a grid of plaster blocks thrown out by the blast, landing in the yard), rubble, soot;
//   - the plasma dome (vfxkit energy dome, pink / cyan) with a white-hot core, lightning arcs (vfxkit strips).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, M, hash, wrap, canvasTex, CHROME } from './toaster769.js';
import * as K from './vfxkit/index.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); m.castShadow = true; m.receiveShadow = true; return m; };
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 24) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
export const STEEL = new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.2 });
const DARK = std('#26282c', { roughness: 0.45, metalness: 0.3 });

// ---------------------------------------------------------------- the burrito
const tortillaTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#e8cf98'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${150 + 40 * hash(i)},${95 + 30 * hash(i + 1)},40,${0.25 + 0.4 * hash(i + 2)})`; c.beginPath(); c.ellipse(hash(i + 3) * w, hash(i + 4) * h, 2 + 7 * hash(i + 5), 2 + 4 * hash(i + 6), hash(i) * 3, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(160,120,60,0.35)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(0, h * (0.1 + 0.2 * i)); c.bezierCurveTo(w * 0.3, h * (0.15 + 0.2 * i), w * 0.6, h * (0.05 + 0.2 * i), w, h * (0.12 + 0.2 * i)); c.stroke(); } });
const charTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#141110'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { c.fillStyle = hash(i) > 0.85 ? `rgba(255,${90 + 80 * hash(i + 1)},20,0.9)` : `rgba(${50 + 40 * hash(i + 1)},${45 + 30 * hash(i + 1)},40,0.6)`; c.fillRect(hash(i + 2) * w, hash(i + 3) * h, 2 + 5 * hash(i + 4), 2 + 3 * hash(i + 5)); } });
const crossTex = canvasTex(256, 256, (c, w) => { const r = w / 2;
  c.fillStyle = '#121010'; c.beginPath(); c.arc(r, r, r, 0, 7); c.fill();                                 // the char crust
  c.fillStyle = '#5a3a22'; c.beginPath(); c.arc(r, r, r * 0.86, 0, 7); c.fill();
  c.fillStyle = '#d9c08a'; c.beginPath(); c.arc(r, r, r * 0.78, 0, 7); c.fill();                           // the inner tortilla
  const g = c.createRadialGradient(r, r, 0, r, r, r * 0.68); g.addColorStop(0, '#e8fbff'); g.addColorStop(0.5, '#8fd4ff'); g.addColorStop(1, '#3d8ed8');
  c.fillStyle = g; c.beginPath(); c.arc(r, r, r * 0.68, 0, 7); c.fill();                                   // the frozen core
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { const a = hash(i) * 6.28, l = r * (0.2 + 0.4 * hash(i + 1)); c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.cos(a) * l, r + Math.sin(a) * l); c.stroke(); }
  for (let i = 0; i < 30; i++) { c.fillStyle = hash(i + 9) > 0.5 ? 'rgba(160,60,40,0.7)' : 'rgba(120,150,60,0.6)'; c.beginPath(); c.arc(r + (hash(i + 2) - 0.5) * r * 1.1, r + (hash(i + 3) - 0.5) * r * 1.1, 3 + 4 * hash(i + 4), 0, 7); c.fill(); } });
const iceTex = canvasTex(64, 64, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); });
const foilTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#c8ccd2'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { const v = 150 + 100 * hash(i); c.strokeStyle = `rgba(${v},${v},${v + 5},0.55)`; c.lineWidth = 1 + 3 * hash(i + 1); c.beginPath(); const x = hash(i + 2) * w, y = hash(i + 3) * h; c.moveTo(x, y); c.lineTo(x + (hash(i + 4) - 0.5) * 60, y + (hash(i + 5) - 0.5) * 40); c.stroke(); } });

// a burrito len metres long along +x (centred), radius r; .char(k) burns it, .frost(k) frosts it, .glow(k) hot embers
export function burrito(len = 0.2, r = 0.034, { foil = false } = {}) {
  const mat = foil ? new THREE.MeshStandardMaterial({ map: foilTex, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.3 }) : new THREE.MeshStandardMaterial({ map: tortillaTex, roughness: 0.8 });
  const cmat = new THREE.MeshStandardMaterial({ map: charTex, roughness: 0.95, transparent: true, opacity: 0, emissive: '#ff5a14', emissiveIntensity: 0, emissiveMap: charTex });
  const fmat = new THREE.MeshStandardMaterial({ color: '#eaf6ff', roughness: 0.4, transparent: true, opacity: 0, depthWrite: false });
  const g = wrap((m) => {
    const geo = new THREE.CapsuleGeometry(r, len - 2 * r, 8, 20); geo.rotateZ(Math.PI / 2);
    mesh(geo, mat, 0, 0, 0, m);
    const g2 = geo.clone(); g2.scale(1.012, 1.012, 1.012); const c = mesh(g2, cmat, 0, 0, 0, m); c.castShadow = false;
    const g3 = geo.clone(); g3.scale(1.02, 1.02, 1.02); const f = mesh(g3, fmat, 0, 0, 0, m); f.castShadow = false;
    if (!foil) for (let i = 0; i < 3; i++) { const fold = mesh(new THREE.TorusGeometry(r * 0.98, r * 0.06, 6, 24), mat, (i - 1) * len * 0.28, 0, 0, m); fold.rotation.y = Math.PI / 2; }
  });
  g.char = (k) => { cmat.opacity = clamp(k); cmat.emissiveIntensity = 1.6 * clamp(k) * (1 - clamp((k - 1) * 2)); };
  g.embers = (k) => { cmat.emissiveIntensity = k; };
  g.frost = (k) => { fmat.opacity = 0.75 * clamp(k); };
  g.len = len; g.r = r; return g;
}
// the two halves of a charred burrito cut at x = 0, .split(d): pulls them apart d metres; caps show the frozen core
export function burritoHalves(len = 0.2, r = 0.034) {
  const side = new THREE.MeshStandardMaterial({ map: charTex, roughness: 0.95, emissive: '#ff4a10', emissiveMap: charTex, emissiveIntensity: 0.5 });
  const cap = new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.35, emissive: '#6ab8ff', emissiveIntensity: 0.18, emissiveMap: crossTex });
  const hl = len / 2 - r, parts = [];
  const g = wrap((m) => {
    for (const sd of [-1, 1]) {
      const p = new THREE.Group(); m.add(p); parts.push(p);
      const body = new THREE.CylinderGeometry(r, r, hl, 24, 1, true); body.rotateZ(Math.PI / 2); mesh(body, side, sd * hl / 2, 0, 0, p);
      const end = new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); end.rotateZ(-sd * Math.PI / 2); mesh(end, side, sd * hl, 0, 0, p);
      const face = new THREE.CircleGeometry(r, 32); face.rotateY(-sd * Math.PI / 2); mesh(face, cap, 0.0005 * sd, 0, 0, p);
    }
  });
  g.split = (d) => { parts[0].position.x = -d / 2; parts[1].position.x = d / 2; };
  g.len = len; g.r = r; return g;
}
// a dinner fork len metres long along +x (tines at +x), lying flat
export function fork(len = 0.19) {
  return wrap((m) => {
    const st = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 1, roughness: 0.18, envMapIntensity: 1.5 });
    rbox(len * 0.6, 0.004, 0.016, 0.0018, st, -len * 0.2, 0, 0, m);
    box(len * 0.1, 0.004, 0.022, st, len * 0.14, 0, 0, m);
    for (let i = 0; i < 4; i++) box(len * 0.22, 0.0035, 0.0035, st, len * 0.3, 0.001, (i - 1.5) * 0.0062, m);
  });
}
export function knife(len = 0.26) {
  return wrap((m) => {
    const bl = new THREE.MeshStandardMaterial({ color: '#e8ecf0', metalness: 1, roughness: 0.15, envMapIntensity: 1.5 });
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(len * 0.6, 0); sh.quadraticCurveTo(len * 0.62, 0.03, len * 0.55, 0.035); sh.lineTo(0, 0.035);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0018, bevelEnabled: false }); mesh(geo, bl, 0, -0.035, -0.0009, m);
    rbox(len * 0.38, 0.026, 0.016, 0.006, std('#1d1c1f', { roughness: 0.5 }), -len * 0.19, -0.015, 0, m);
  });
}
// a hand blowtorch: the canister (grip) at the origin, the nozzle along +z; .nozzle = the local tip (metres, in the wrapper's inner)
export function blowtorch() {
  const g = wrap((m) => {
    cyl(0.033, 0.033, 0.17, std('#d42a1e', { roughness: 0.35 }), 0, -0.03, 0, m);
    cyl(0.033, 0.026, 0.02, std('#d42a1e', { roughness: 0.35 }), 0, 0.065, 0, m);
    const brass = new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 1, roughness: 0.3 });
    cyl(0.018, 0.018, 0.04, brass, 0, 0.092, 0, m);
    const n = cyl(0.009, 0.012, 0.12, brass, 0, 0.12, 0.05, m); n.rotation.x = Math.PI / 2 - 0.35;
    cyl(0.012, 0.012, 0.012, std('#1d1d1f'), 0.02, 0.1, 0, m).rotation.z = Math.PI / 2;
    box(0.05, 0.018, 0.012, std('#f0c020'), 0, 0.0, 0.034, m);
  });
  g.nozzle = v3(0, 0.142, 0.106); return g;
}
// a chocolate bar in a purple wrapper, standing (along +y, 0.13 m); .melt(k) sags it, the drips are VFX
export function chocBar() {
  const choc = std('#4a2412', { roughness: 0.35 }); const wrapM = std('#5b2a8a', { roughness: 0.4 });
  const top = new THREE.Group();
  const g = wrap((m) => { box(0.055, 0.09, 0.012, wrapM, 0, 0.045, 0, m); top.position.y = 0.09; m.add(top); box(0.05, 0.045, 0.01, choc, 0, 0.0225, 0, top);
    for (let i = 0; i < 2; i++) box(0.022, 0.018, 0.012, choc, (i - 0.5) * 0.025, 0.035, 0, top); });
  g.melt = (k) => { top.scale.y = 1 - 0.75 * clamp(k); top.rotation.x = 0.6 * clamp(k); top.position.z = -0.01 * clamp(k); };
  return g;
}

// ---------------------------------------------------------------- the magnetron
// a radar magnetron on a stand, ~0.32 m tall: copper anode block with cooling fins, two ceramic magnets, the antenna dome;
// .glow(k) heats the core and dome
export function magnetron() {
  const copper = new THREE.MeshStandardMaterial({ color: '#c8743a', metalness: 1, roughness: 0.28, envMapIntensity: 1.3 });
  const hot = new THREE.MeshStandardMaterial({ color: '#ffb070', emissive: '#ff6a1a', emissiveIntensity: 0, roughness: 0.4 });
  const g = wrap((m) => {
    box(0.26, 0.03, 0.2, DARK, 0, 0.015, 0, m);                                              // the base
    cyl(0.06, 0.06, 0.12, copper, 0, 0.12, 0, m);                                           // the anode block
    for (let i = 0; i < 9; i++) { const f = box(0.17, 0.004, 0.14, copper, 0, 0.07 + i * 0.012, 0, m); f.castShadow = true; }   // fins
    for (const y of [0.05, 0.19]) cyl(0.07, 0.07, 0.02, std('#3a3d42', { roughness: 0.6 }), 0, y, 0, m);   // the magnets
    cyl(0.018, 0.022, 0.05, copper, 0, 0.225, 0, m);
    mesh(new THREE.SphereGeometry(0.024, 18, 12), hot, 0, 0.26, 0, m);                        // the antenna dome
    const ring = mesh(new THREE.TorusGeometry(0.062, 0.006, 8, 32), hot, 0, 0.12, 0, m); ring.rotation.x = Math.PI / 2;
    const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.06, 0.1, 0), v3(0.14, 0.08, 0.03), v3(0.2, 0.03, 0.08), v3(0.26, 0.02, 0.12)]), 16, 0.008, 6);
    mesh(cable, std('#1a1a1c', { roughness: 0.5 }), 0, 0, 0, m);
  });
  g.glow = (k) => { hot.emissiveIntensity = 2.5 * k; };
  g.dome = v3(0, 0.26, 0); return g;
}
// expanding wave rings from a point (cyan, additive), .update(t, t0, centre, axis, period)
export function waveRings(n = 5) {
  const mat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.6, 2.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const g = new THREE.Group(); g.userData.noAO = true;
  const rs = Array.from({ length: n }, () => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 64), mat()); r.userData.noAO = true; g.add(r); return r; });
  g.update = (t, t0, c, q, period = 0.55, maxR = 0.9) => { g.visible = t > t0; if (!g.visible) return;
    rs.forEach((r, i) => { const a = ((t - t0) / period + i / n) % 1; r.position.copy(c); r.quaternion.copy(q); r.scale.setScalar(Math.max(0.01, a * maxR * S)); r.material.opacity = 0.7 * (1 - a) * Math.min(1, (t - t0) * 4); }); };
  return g;
}

// ---------------------------------------------------------------- the microwave
// a countertop microwave, 0.52 w x 0.31 h x 0.4 d (m), its base at y = 0, the door on the front (+z), hinged on the left.
// parts: .panels (body panels, each with .home position: the montage flies them in), .door (hinge group; rotation.y opens it),
// .plate (the glass turntable; rotation.y spins it), .dish (the ceramic plate on it; .heat(k)), .lamp (a point light inside),
// .screen(text, colour) the LED display, .cavity (the inside centre, local metres), .glass (the door window's mesh material)
const meshTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.fillStyle = '#000000';
  const st = 16; for (let y = st / 2; y < w; y += st) for (let x = (Math.round(y / st) % 2) * st / 2 + st / 2; x < w; x += st) { c.beginPath(); c.arc(x, y, st * 0.3, 0, 7); c.fill(); } });
meshTex.colorSpace = THREE.NoColorSpace; meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
export function microwave({ W = 0.52, H = 0.31, D = 0.4 } = {}) {
  const body = new THREE.MeshStandardMaterial({ color: '#d7dbe0', metalness: 0.7, roughness: 0.3, envMapIntensity: 1.1 });
  const inner = std('#e8e6df', { roughness: 0.6 });
  const panels = [], th = 0.012, panW = W * 0.76;           // the cavity is the left 76 %; the control panel on the right
  const door = new THREE.Group(), plate = new THREE.Group(), lamp = new THREE.PointLight('#fff1c8', 0, 1.2 * S, 1.6);
  const dishMat = new THREE.MeshStandardMaterial({ color: '#f6f3ee', roughness: 0.25, emissive: '#ff4a0a', emissiveIntensity: 0 });
  let scr, scrTex, scrCtx, dishRef;
  const screenCv = document.createElement('canvas'); screenCv.width = 256; screenCv.height = 96; scrCtx = screenCv.getContext('2d');
  scrTex = new THREE.CanvasTexture(screenCv); scrTex.colorSpace = THREE.SRGBColorSpace;
  const glassMat = new THREE.MeshStandardMaterial({ color: '#15181c', metalness: 0.6, roughness: 0.35, alphaMap: meshTex, alphaTest: 0.5, side: THREE.DoubleSide });
  const g = wrap((m) => {
    const P = (w, h, d, x, y, z, mat = body) => { const p = box(w, h, d, mat, x, y, z, m); p.userData.home = p.position.clone(); panels.push(p); return p; };
    P(W, th, D, 0, H - th / 2, 0);                         // top
    P(W, th, D, 0, th / 2, 0);                             // bottom
    P(th, H, D, -W / 2 + th / 2, H / 2, 0);                // left side
    P(th, H, D, W / 2 - th / 2, H / 2, 0);                 // right side
    P(W, H, th, 0, H / 2, -D / 2 + th / 2);                // back
    // the cavity lining (inside the box, on the panels: moves with them)
    const lin = (w, h, d, x, y, z, i) => { const l = box(w, h, d, inner, x, y, z, panels[i]); l.position.sub(panels[i].position); return l; };
    lin(panW - 0.02, 0.004, D - 0.03, -W / 2 + panW / 2, H - th - 0.002, 0.01, 0); lin(panW - 0.02, 0.004, D - 0.03, -W / 2 + panW / 2, th + 0.002, 0.01, 1);
    lin(0.004, H - 2 * th, D - 0.03, -W / 2 + th + 0.002, H / 2, 0.01, 2); lin(panW - 0.02, H - 2 * th, 0.004, -W / 2 + panW / 2, H / 2, -D / 2 + th + 0.002, 4);
    // the control panel block (right) with the display and the keypad
    const cp = P(W - panW - th, H - 2 * th, D - th, W / 2 - (W - panW) / 2, H / 2, th / 2, std('#2a2d32', { roughness: 0.4, metalness: 0.3 }));
    scr = box(0.09, 0.034, 0.003, new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }), 0, H * 0.3, (D - th) / 2 + 0.002, cp);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box(0.022, 0.016, 0.004, std('#5a5f66', { roughness: 0.5 }), (c - 1) * 0.028, H * 0.13 - r * 0.026, (D - th) / 2 + 0.002, cp);
    box(0.08, 0.02, 0.004, std('#2b9a52', { roughness: 0.4 }), 0, -H * 0.3, (D - th) / 2 + 0.002, cp);
    // the turntable: a glass plate on a hub, the ceramic dish on top
    plate.position.set(-W / 2 + panW / 2, th + 0.012, 0.01); m.add(plate);
    cyl(0.014, 0.014, 0.012, std('#8a8f96'), 0, -0.006, 0, plate);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 48), new THREE.MeshStandardMaterial({ color: '#cfe6ea', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
    gl.position.y = 0.003; gl.renderOrder = 2; plate.add(gl); gl.receiveShadow = false; gl.castShadow = false;
    const dish = new THREE.Group(); dish.position.y = 0.007; plate.add(dish);
    const prof = [new THREE.Vector2(0, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.095, 0.008), new THREE.Vector2(0.11, 0.016), new THREE.Vector2(0.112, 0.019), new THREE.Vector2(0.104, 0.016), new THREE.Vector2(0.085, 0.006), new THREE.Vector2(0, 0.006)];
    mesh(new THREE.LatheGeometry(prof, 40), dishMat, 0, 0, 0, dish);
    dishRef = dish;
    // the door: hinge at the front-left edge; frame + the mesh window + a handle on the right
    door.position.set(-W / 2, 0, D / 2); m.add(door);
    const fr = new THREE.MeshStandardMaterial({ color: '#1c1f23', metalness: 0.4, roughness: 0.35 });
    const dw = panW, dh = H, b = 0.035;
    box(dw, b, 0.02, fr, dw / 2, dh - b / 2, 0.01, door); box(dw, b, 0.02, fr, dw / 2, b / 2, 0.01, door);
    box(b, dh, 0.02, fr, b / 2, dh / 2, 0.01, door); box(b * 1.6, dh, 0.02, fr, dw - b * 0.8, dh / 2, 0.01, door);
    const win = new THREE.PlaneGeometry(dw - b * 2.6, dh - 2 * b); const uv = win.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 3.6);
    const wm = mesh(win, glassMat, (dw - b * 0.6) / 2, dh / 2, 0.012, door); wm.castShadow = false;
    rbox(0.02, dh * 0.7, 0.03, 0.008, STEEL, dw - b * 0.8, dh / 2, 0.035, door);
    lamp.position.set(-W / 2 + panW / 2, H * 0.75, 0); m.add(lamp);
  });
  g.dishG = dishRef; g.panels = panels; g.door = door; g.plate = plate; g.lamp = lamp; g.glass = glassMat; g.dish = dishMat;
  g.cavity = v3(-W / 2 + panW / 2, H / 2, 0.01); g.dims = { W, H, D, panW };
  let last = '';
  g.screen = (text, col = '#3dff6a') => { const key = text + col; if (key === last) return; last = key; const c = scrCtx; c.fillStyle = '#050806'; c.fillRect(0, 0, 256, 96);
    c.font = '900 70px ITTInter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 14; c.fillText(text, 128, 52); scrTex.needsUpdate = true; };
  g.heat = (k) => { dishMat.emissiveIntensity = 2.2 * clamp(k); dishMat.color.set(k > 0.05 ? '#ffb070' : '#f6f3ee'); };
  g.screen('');
  return g;
}
// an LED timer face (any text), w x h metres, facing +z: the oven's display
export function ledDisplay(w = 0.16, h = 0.06, col = '#ff3b2a') {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 120; const c = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.userData.noAO = true;
  let last = ''; m.set = (text) => { if (text === last) return; last = text; c.fillStyle = '#080404'; c.fillRect(0, 0, 320, 120); c.font = '900 96px ITTInter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 18; c.fillText(text, 160, 64); tex.needsUpdate = true; };
  m.set('45:00'); return m;
}
// the wall breaker: a grey box with hazard stripes and a lever that throws down (.throw(k) 0 up .. 1 down)
export function breaker() {
  const arm = new THREE.Group();
  const stripe = canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#f2c01e'; c.fillRect(0, 0, w, h); c.fillStyle = '#141414'; for (let x = -h; x < w; x += 24) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 12, h); c.lineTo(x + 12 + h, 0); c.lineTo(x + h, 0); c.fill(); } });
  const g = wrap((m) => {
    rbox(0.32, 0.44, 0.12, 0.015, std('#7d848c', { metalness: 0.5, roughness: 0.4 }), 0, 0, 0.06, m);
    box(0.3, 0.05, 0.005, new THREE.MeshStandardMaterial({ map: stripe }), 0, 0.17, 0.123, m);
    box(0.3, 0.05, 0.005, new THREE.MeshStandardMaterial({ map: stripe }), 0, -0.17, 0.123, m);
    arm.position.set(0.0, 0.0, 0.13); m.add(arm);
    cyl(0.025, 0.025, 0.2, std('#3a3d42'), 0, 0, 0, arm).rotation.z = Math.PI / 2;
    box(0.025, 0.2, 0.025, std('#2a2a2a'), 0, 0.1, 0.02, arm); rbox(0.09, 0.04, 0.05, 0.015, std('#d02020', { roughness: 0.4 }), 0, 0.2, 0.02, arm);
    const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 0.22, 0.04), v3(0, 0.5, 0.03), v3(0.05, 1.2, 0.03)]), 12, 0.022, 8); mesh(cable, std('#151515', { roughness: 0.5 }), 0, 0, 0, m);
  });
  g.throw = (k) => { arm.rotation.x = lerp(-0.5, 2.2, clamp(k)); };
  g.handle = (k) => { g.throw(k); arm.updateMatrixWorld(true); return arm.localToWorld(v3(0, 0.2, 0.06)); };
  g.throw(0); return g;
}
// the TOY FAN TV poster (w x h metres, facing +z), hung from one nail at its top-left corner: .swing(angle)
export function poster(w = 0.62, h = 0.88) {
  const tex = canvasTex(512, 728, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0b3a'); g.addColorStop(0.55, '#5a1a7a'); g.addColorStop(1, '#ff3399'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#1ab2ff'; c.lineWidth = 6; for (let i = 0; i < 6; i++) { c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = H * 0.66 + i * 18 + Math.sin(x * 0.04 + i) * (20 - i * 2) * Math.sin(x * 0.01); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.globalAlpha = 1 - i * 0.14; c.stroke(); } c.globalAlpha = 1;
    c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.font = '900 118px ITTInter, Arial, sans-serif'; c.fillText('TOY', W / 2, 170); c.fillText('FAN TV', W / 2, 290);
    c.fillStyle = '#1ab2ff'; c.font = '900 70px ITTInter, Arial, sans-serif'; c.fillText('SUBWAVE', W / 2, 400);
    c.fillStyle = '#ffd23a'; c.font = '800 34px ITTInter, Arial, sans-serif'; c.fillText('NEW BEAT TAPE', W / 2, 460);
    c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(14, 14, W - 28, H - 28); });
  const g = new THREE.Group(), piv = new THREE.Group(); g.add(piv);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  p.position.set(w / 2 * S, -h / 2 * S, 0.004 * S); p.receiveShadow = true; piv.add(p);
  const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * S, 0.006 * S, 0.02 * S, 8), CHROME); nail.rotation.x = Math.PI / 2; nail.position.set(0.03 * S, -0.03 * S, 0.01 * S); g.add(nail);
  piv.position.set(0.03 * S, -0.03 * S, 0); p.position.set((w / 2 - 0.03) * S, -(h / 2 - 0.03) * S, 0.004 * S);
  g.swing = (a) => { piv.rotation.z = a; };
  return g;
}
export function fridgeMagnet() {
  const tex = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#ff3399'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 26px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('TOY FAN TV', w / 2, 28); c.fillStyle = '#1ab2ff'; c.font = '900 20px ITTInter, Arial'; c.fillText('SUBWAVE', w / 2, 52); });
  return wrap((m) => { rbox(0.1, 0.05, 0.008, 0.004, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), 0, 0, 0.004, m); });
}

// ---------------------------------------------------------------- the breakaway back wall
// a wall w x h metres (in its local x/y, facing +z, thickness th) made of cols x rows blocks; `hole(x, y)` -> true leaves a block out
// (the window). Each block: .home (world), .size. throwAt(t, tb, centre, fn) places every block for time t after a blast at tb.
export function breakWall(w, h, cols, rows, th, mat, hole = () => false) {
  const g = new THREE.Group(), blocks = []; const bw = w / cols, bh = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = -w / 2 + (i + 0.5) * bw, y = (j + 0.5) * bh; if (hole(x, y)) continue;
    const jit = (j % 2) ? 0 : 0;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw * S * 1.001, bh * S * 1.001, th * S), mat); b.castShadow = true; b.receiveShadow = true;
    b.position.set((x + jit) * S, y * S, 0); b.userData = { x, y, i, j, home: b.position.clone(), seed: i * 31 + j * 7 }; g.add(b); blocks.push(b);
  }
  g.blocks = blocks; g.bw = bw; g.bh = bh;
  // c: the blast centre in the wall's LOCAL metres; out: +1 throws toward -z (behind the wall)
  g.blast = (t, tb, c, { power = 9, groundY = 0, reach = 3.2 } = {}) => {
    const a = t - tb;
    for (const b of blocks) {
      const u = b.userData; if (a <= 0) { b.position.copy(u.home); b.rotation.set(0, 0, 0); b.visible = true; b.scale.setScalar(1); continue; }
      const dx = u.x - c.x, dy = u.y - c.y, d = Math.hypot(dx, dy), k = clamp(1 - d / reach); if (k <= 0.02) { b.position.copy(u.home); b.rotation.set(0, 0, 0); b.visible = true; continue; }
      const vap = d < reach * 0.32;                                    // the blocks at the core vaporise: a bright shrink
      if (vap) { const q = clamp(a / 0.12); b.visible = q < 1; b.scale.setScalar(1 - q); b.position.copy(u.home); continue; }
      const sp = power * k * (0.7 + 0.6 * hash(u.seed)), dir = v3(dx / (d + 1e-3) * 0.6 + (hash(u.seed + 1) - 0.5) * 0.4, dy / (d + 1e-3) * 0.4 + 0.45, -1).normalize();
      const delay = 0.015 * d; const s = Math.max(0, a - delay);
      const vx = dir.x * sp, vy = dir.y * sp, vz = dir.z * sp, gr = 9.8;
      let px = u.x + vx * s, py = u.y + vy * s - 0.5 * gr * s * s, pz = vz * s;
      const ground = groundY + 0.5 * Math.min(this_bh(g), 0.2);
      if (py < ground) {                                               // landed: find the landing time, then slide a little to rest
        const A = -0.5 * gr, B = vy, C = u.y - ground; const tl = (-B - Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A); const r = s - tl;
        const fr = 1 - Math.exp(-r * 3); px = u.x + vx * tl + vx * 0.25 * fr / 3; pz = vz * tl + vz * 0.25 * fr / 3; py = ground;
        b.rotation.set(hash(u.seed + 2) * 6 * Math.min(1, tl * 2), hash(u.seed + 3) * 6 * Math.min(1, tl * 2), 0);
        b.rotation.x = Math.round(b.rotation.x / (Math.PI / 2)) * (Math.PI / 2); b.rotation.z = 0;   // a block lies flat when it lands
      } else { b.rotation.set(s * (4 + 8 * hash(u.seed + 2)) * (hash(u.seed + 4) > 0.5 ? 1 : -1), s * 6 * hash(u.seed + 3), s * 3 * (hash(u.seed + 5) - 0.5)); }
      b.position.set(px * S, py * S, pz * S); b.visible = true; b.scale.setScalar(1);
    }
  };
  return g;
}
const this_bh = (g) => g.bh;
// rubble: a scatter of plaster / brick lumps on the floor (deterministic), each with a size; .settle(k) drops them in from above
export function rubble(spots, mats) {
  const g = new THREE.Group();
  spots.forEach((s, i) => { const geo = new THREE.DodecahedronGeometry(s.r * S, 0); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.8 + 0.5 * hash(i * 9 + k)), p.getY(k) * (0.45 + 0.3 * hash(i * 5 + k)), p.getZ(k) * (0.8 + 0.5 * hash(i * 7 + k)));
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mats[i % mats.length]); m.position.set(s.x * S, s.r * 0.35 * S, s.z * S); m.rotation.set(0, hash(i) * 6, 0); m.castShadow = true; m.receiveShadow = true; m.userData.home = m.position.clone(); g.add(m); });
  return g;
}

// ---------------------------------------------------------------- VFX
// the plasma dome: a vfxkit energy dome (pink rim, cyan body) + a white-hot core sphere; .set(t, t0, centre, R, dur)
export function plasmaDome(tex) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = K.createEnergyDomeMaterial(tex.noise, { colorBase: '#3a0d6a', colorRim: '#ff3399', colorHot: '#e8fbff', fresnelPower: 1.8, hdrBoost: 2.2 });
  const dome = new THREE.Mesh(K.createEnergyDomeGeometry(1, 64, 32), mat); dome.frustumCulled = false; dome.userData.noAO = true; g.add(dome);
  const low = new THREE.Mesh(K.createEnergyDomeGeometry(1, 64, 32), K.createEnergyDomeMaterial(tex.noise, { colorBase: '#0b3a68', colorRim: '#1ab2ff', colorHot: '#f0fff8', fresnelPower: 2.6, hdrBoost: 1.6 }));
  low.rotation.x = Math.PI; low.frustumCulled = false; low.userData.noAO = true; g.add(low);    // the lower half: a full ball
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.6, 4.4), transparent: true, depthWrite: false, toneMapped: false, fog: false })); core.userData.noAO = true; g.add(core);
  // only the far (inner) side of the shell: the cast in front stays solid, never seen through the plasma
  for (const m of [dome, low]) m.material.side = THREE.BackSide;
  const light = new THREE.PointLight('#e6a0ff', 0, 30 * S, 1.4); g.add(light);
  g.visible = false;
  g.set = (t, t0, c, R = 3.4, dur = 1.6, kb = 1) => {   // kb: brightness (shell opacity + light)
    const a = t - t0; g.visible = a >= 0 && a < dur; if (!g.visible) { light.intensity = 0; return; }
    const grow = K.easeOutExpo(K.remap(a, 0, 0.22)), fade = 1 - K.remap(a, dur * 0.45, dur);
    g.position.copy(c); dome.scale.setScalar(Math.max(0.01, R * grow * S)); low.scale.setScalar(Math.max(0.01, R * grow * 0.96 * S));
    for (const m of [dome, low]) { const u = m.material.uniforms; u.uTime.value = t; u.uOpacity.value = fade * kb; }
    core.scale.setScalar(Math.max(0.01, R * 0.38 * (0.3 + grow) * (1 - K.remap(a, 0.15, 0.7)) * S)); core.material.opacity = 1 - K.remap(a, 0.2, 0.7);
    light.intensity = 900 * kb * (1 - K.remap(a, 0.05, dur)); light.position.set(0, 0.5 * S, 0);
  };
  return g;
}
// lightning arcs (additive strips); .set(i, a, b, camPos, seed, width) or hide(i)
export function arcs(n, col = new THREE.Color(2.4, 1.2, 4.2)) {
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const mat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2.6, 3.8), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const bs = Array.from({ length: n }, (_, i) => { const b = K.createLightningStrip(18, i % 2 ? mat2 : mat); b.mesh.frustumCulled = false; b.mesh.visible = false; b.mesh.userData.noAO = true; b.mesh.renderOrder = 5; return b; });
  return { list: bs, meshes: bs.map((b) => b.mesh), hideAll() { bs.forEach((b) => { b.mesh.visible = false; }); },
    set(i, a, b, cam, seed, w = 0.01) { bs[i].mesh.visible = true; bs[i].update(a, b, { cameraPos: cam, seed, jitter: a.distanceTo(b) * 0.18, widthStart: w * S, widthEnd: w * 0.3 * S }); } };
}
// chocolate drips: n brown blobs running down from `top` and falling; .update(t, t0, top, floorY)
export function drips(n = 10) {
  const g = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color: '#3d1d0c', roughness: 0.2, clearcoat: 0.8 });
  const ds = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.008 * S, 10, 8), mat); m.castShadow = true; g.add(m); return m; });
  const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat); pud.rotation.x = -Math.PI / 2; g.add(pud);
  g.update = (t, t0, top, floorY) => { const a = t - t0; g.visible = a > 0;
    ds.forEach((m, i) => { const st = 0.08 * i + 0.05 * hash(i), s = a - st; m.visible = s > 0; if (!m.visible) return; const fall = Math.max(0, s - 0.15);
      m.position.copy(top).add(v3((hash(i + 1) - 0.5) * 0.04 * S, (-0.03 * Math.min(1, s / 0.15) - 0.5 * 9.8 * fall * fall) * S, (hash(i + 2) - 0.5) * 0.015 * S));
      if (m.position.y < floorY + 0.004 * S) { m.position.y = floorY + 0.003 * S; m.scale.set(2.2, 0.3, 2.2); } else m.scale.set(1, 1.6, 1); });
    const k = clamp((a - 0.45) / 0.8); pud.visible = k > 0; pud.position.set(top.x, floorY + 0.002 * S, top.z + 0.01 * S); pud.scale.setScalar(Math.max(0.001, 0.06 * k * S)); };
  return g;
}
