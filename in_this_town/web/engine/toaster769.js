// Episode 769 (UNH-010 "Your Toaster Moves In With Your Neighbour", an original RelatableDZack-style skit at the channel's
// pace): the props, costumes and small sets. Polyfork models (web/assets/polyfork/, credits in LICENCE_ep769.md) and the
// Neighborhood / Open Plan kit parts; built here in code: the chrome toaster on wheels (slots that are real openings, a
// lever, a suitcase sticker), bread, the ironing board, iron and lasagne, the teal backdrop, the sleeping bag, pirate hat and
// eye patch, the clapping cactus, the stepped pyramid with its slot and door, the cloud, the volcano with its lava, the
// nemes and sunglasses, the astronaut's helmet and pack, the knight's helmet with its hinged visor, the gown and veil, the
// bow tie, the snorkel and mask, the shower cap, the towel, the reporter's microphone, butter and knife, the wedding arch and
// chairs, a fishing rod and the guests' hats. Every build is in metres inside a group scaled by S (3.4 units a metre).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { surf } from './kit.js';

export const S = 3.4;
export const M = (x, y, z) => v3(x * S, y * S, z * S);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const shadowAll = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
// a metre-scale wrapper: build in metres, the wrapper scales by S
export function wrap(build) { const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner); build(inner, g); shadowAll(g); return g; }
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
export const CHROME = new THREE.MeshStandardMaterial({ color: '#e4e8ee', metalness: 1.0, roughness: 0.2, envMapIntensity: 1.4 });

// a flat textured plane on the ground (x by z metres) with a tiling kit surface
export function groundPlane(kind, color, w, d, o = {}) {
  const m = surf(kind, color, { roughness: 0.95, ...o }), g = new THREE.PlaneGeometry(w * S, d * S), span = (m.userData.span || 10);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * S / span, uv.getY(i) * d * S / span);
  const p = new THREE.Mesh(g, m); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; return p;
}

// ---------------------------------------------------------------- the toaster on wheels
function stickerTex(kind) {
  return canvasTex(256, 256, (c, w) => {
    c.fillStyle = kind === 'wrong' ? '#2fb36a' : '#2f7fe0'; c.beginPath(); c.arc(128, 128, 120, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.fill();
    c.fillStyle = kind === 'wrong' ? '#2fb36a' : '#2f7fe0';
    c.fillRect(58, 92, 140, 96); c.fillStyle = '#fff'; c.fillRect(70, 104, 116, 72);
    c.fillStyle = kind === 'wrong' ? '#2fb36a' : '#2f7fe0'; c.fillRect(104, 70, 48, 26); c.fillStyle = '#fff'; c.fillRect(114, 80, 28, 14);
    if (kind === 'wrong') { c.fillStyle = '#ffcf33'; star(c, 128, 140, 26, 11); } else { c.fillStyle = '#ff5a6e'; heart(c, 128, 142, 22); }
  });
}
function star(c, x, y, R, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.45); c.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); c.fill(); }
// L x D x H = 0.34 x 0.22 x 0.21 m; two slots 0.085 x 0.16 m (openings in the top plate, dark wells under them)
export const TOAST = { L: 0.34, D: 0.22, H: 0.21, slotW: 0.085, slotL: 0.16, slotX: 0, slotZ: [-0.05, 0.05] };
export function toaster({ wheels = true, sticker = 'mine' } = {}) {
  const T = TOAST;
  const g = wrap((m, G) => {
    const body = new THREE.Group(); m.add(body); body.position.y = wheels ? 0.035 : 0;
    rbox(T.L, T.H - 0.012, T.D, 0.035, CHROME, 0, (T.H - 0.012) / 2, 0, body);
    // the top plate with two slot holes (an extruded rounded rectangle with two rectangular holes)
    const sh = new THREE.Shape(), w = T.L / 2 - 0.004, d = T.D / 2 - 0.004, r = 0.03;
    sh.moveTo(-w + r, -d); sh.lineTo(w - r, -d); sh.quadraticCurveTo(w, -d, w, -d + r); sh.lineTo(w, d - r); sh.quadraticCurveTo(w, d, w - r, d); sh.lineTo(-w + r, d); sh.quadraticCurveTo(-w, d, -w, d - r); sh.lineTo(-w, -d + r); sh.quadraticCurveTo(-w, -d, -w + r, -d);
    for (const z of T.slotZ) { const h = new THREE.Path(); h.moveTo(-T.slotL / 2, z - T.slotW / 2); h.lineTo(-T.slotL / 2, z + T.slotW / 2); h.lineTo(T.slotL / 2, z + T.slotW / 2); h.lineTo(T.slotL / 2, z - T.slotW / 2); h.lineTo(-T.slotL / 2, z - T.slotW / 2); sh.holes.push(h); }
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), CHROME);
    top.rotation.x = Math.PI / 2; top.position.y = T.H; body.add(top);
    // the wells: dark, open-topped boxes just under the holes (the body's own top hides behind them)
    const dark = std('#140f0c', { roughness: 0.9 });
    for (const z of T.slotZ) { const wl = box(T.slotL - 0.004, 0.08, T.slotW - 0.004, dark, 0, T.H - 0.035, z, body); wl.name = 'well'; }
    // a warm glow at the bottom of each well (the elements)
    for (const z of T.slotZ) box(T.slotL - 0.02, 0.004, T.slotW - 0.02, new THREE.MeshBasicMaterial({ color: '#ff6a2a' }), 0, T.H - 0.072, z, body);
    // lever, browning knob, feet trims
    const lev = rbox(0.05, 0.025, 0.03, 0.008, std('#1c1c1f', { roughness: 0.5 }), T.L / 2 + 0.018, T.H * 0.72, 0, body); lev.name = 'lever'; G.userData.lever = lev;
    const knob = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.015, 20), std('#1c1c1f', { roughness: 0.5 }), T.L / 2 + 0.008, T.H * 0.3, 0.05, body); knob.rotation.z = Math.PI / 2;
    box(T.L - 0.04, 0.012, T.D - 0.04, std('#2a2a2e', { roughness: 0.6 }), 0, 0.006, 0, body);
    if (sticker) { const st = mesh(new THREE.CircleGeometry(0.05, 40), new THREE.MeshStandardMaterial({ map: stickerTex(sticker), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), -0.06, T.H * 0.5, T.D / 2 + 0.0015, body); G.userData.sticker = st; }
    if (wheels) {
      const tyre = std('#141416', { roughness: 0.8 }), hub = std('#d8d8dc', { metalness: 0.8, roughness: 0.3 });
      G.userData.wheels = [];
      for (const [x, z] of [[-0.12, -0.085], [0.12, -0.085], [-0.12, 0.085], [0.12, 0.085]]) {
        const wh = new THREE.Group(); wh.position.set(x, 0.03, z); m.add(wh);
        const t = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 20), tyre, 0, 0, 0, wh); t.rotation.x = Math.PI / 2;
        const h = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 12), hub, 0, 0, 0, wh); h.rotation.x = Math.PI / 2;
        G.userData.wheels.push(wh);
      }
      // the tow bar at the back (-x) to the suitcase
      const bar = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 8), hub, -T.L / 2 - 0.08, 0.07, 0, m); bar.rotation.z = Math.PI / 2;
    }
    G.userData.body = body;
  });
  g.userData.slotTop = (i) => { g.updateMatrixWorld(true); return g.localToWorld(v3(0, (g.userData.body.position.y + TOAST.H + 0.012) * S, TOAST.slotZ[i] * S)); };
  return g;
}
export function bread() {
  return wrap((m) => {
    const sh = new THREE.Shape(); sh.moveTo(-0.055, 0); sh.lineTo(0.055, 0); sh.lineTo(0.058, 0.085); sh.bezierCurveTo(0.075, 0.13, 0.02, 0.14, 0, 0.128); sh.bezierCurveTo(-0.02, 0.14, -0.075, 0.13, -0.058, 0.085); sh.lineTo(-0.055, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }); geo.translate(0, -0.064, -0.007);
    const crumb = std('#f1d9a6', { roughness: 0.95 }), crust = std('#b9772f', { roughness: 0.85 });
    m.add(new THREE.Mesh(geo, [crumb, crust]));
  });
}

// ---------------------------------------------------------------- the living room: ironing board, iron, lasagne, steam
export function ironingBoard() {
  return wrap((m) => {
    const sh = new THREE.Shape(); sh.moveTo(-0.6, -0.17); sh.lineTo(0.38, -0.17); sh.quadraticCurveTo(0.62, -0.12, 0.66, 0); sh.quadraticCurveTo(0.62, 0.12, 0.38, 0.17); sh.lineTo(-0.6, 0.17); sh.lineTo(-0.6, -0.17);
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }),
      new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#7fc6e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(hash(i) * w, hash(i + 9) * h, 9, 0, 7); c.fill(); } }) }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.86; m.add(top);
    const steel = std('#9aa2ab', { metalness: 0.8, roughness: 0.35 });
    for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 8), steel, 0, 0.44, 0, m); l.rotation.z = s * 0.52; }
    for (const s of [-1, 1]) { const f = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 8), steel, s * 0.26, 0.02, 0, m); f.rotation.x = Math.PI / 2; }
  });
}
export function iron() {
  return wrap((m) => {
    const sh = new THREE.Shape(); sh.moveTo(-0.13, -0.065); sh.lineTo(0.06, -0.065); sh.quadraticCurveTo(0.15, -0.04, 0.17, 0); sh.quadraticCurveTo(0.15, 0.04, 0.06, 0.065); sh.lineTo(-0.13, 0.065); sh.lineTo(-0.13, -0.065);
    const sole = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), std('#c9ced4', { metalness: 0.9, roughness: 0.25 })); sole.rotation.x = -Math.PI / 2; m.add(sole);
    const bodyG = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 3 }), std('#e8455a', { roughness: 0.45 }));
    bodyG.rotation.x = -Math.PI / 2; bodyG.scale.set(0.95, 0.9, 1); bodyG.position.y = 0.02; m.add(bodyG);
    const h = rbox(0.16, 0.03, 0.035, 0.012, std('#f4f4f4', { roughness: 0.5 }), -0.02, 0.15, 0, m);
    box(0.02, 0.07, 0.03, std('#f4f4f4', { roughness: 0.5 }), -0.09, 0.11, 0, m); box(0.02, 0.07, 0.03, std('#f4f4f4', { roughness: 0.5 }), 0.05, 0.11, 0, m); void h;
  });
}
export function lasagne() {
  return wrap((m) => {
    const L = [['#f0c46a', 0.012], ['#b8321f', 0.01], ['#f6e7b0', 0.008], ['#e9b95a', 0.012], ['#a82a19', 0.01], ['#f3d27a', 0.01]];
    let y = 0; for (const [c, h] of L) { rbox(0.34, h, 0.24, Math.min(0.004, h / 2.2), std(c, { roughness: 0.6 }), 0, y + h / 2, 0, m); y += h; }
    for (let i = 0; i < 9; i++) { const b = mesh(new THREE.SphereGeometry(0.018, 8, 6), std('#d4892c', { roughness: 0.5 }), (hash(i) - 0.5) * 0.28, y, (hash(i + 3) - 0.5) * 0.18, m); b.scale.y = 0.35; }
  });
}
// a soft round sprite texture (steam, bubbles' sheen, dust)
export const softTex = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
export function puffs(n, color = '#ffffff', opacity = 0.6) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color, transparent: true, opacity, depthWrite: false, fog: false })); s.userData.noAO = true; g.add(s); }
  g.userData.noAO = true; return g;
}

// ---------------------------------------------------------------- the teal backdrop (a cyclorama)
export function tealBackdrop() {
  const g = new THREE.Group(), m = std('#2fa9a2', { roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40 * S, 20 * S), m); floor.rotation.x = -Math.PI / 2; floor.position.z = 4 * S; g.add(floor);
  const R = 4 * S, cv = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 40 * S, 24, 1, true, Math.PI, Math.PI / 2), m); cv.rotation.z = Math.PI / 2; cv.material = m.clone(); cv.material.side = THREE.BackSide;
  cv.position.set(0, R, -6 * S + R); g.add(cv);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40 * S, 30 * S), m); wall.position.set(0, R + 15 * S, -6 * S); g.add(wall);
  const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(40 * S, 10 * S), m); fl2.rotation.x = -Math.PI / 2; fl2.position.set(0, 0, -6 * S + R + 5 * S - 0.01); g.add(fl2);
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}

// ---------------------------------------------------------------- costumes
// the sleeping bag: a quilted capsule from the feet to the chin, a zip up the front (`zip` 0..1 drawn closed)
export function sleepingBag(h = 1.62, r = 0.33) {
  const tex = canvasTex(256, 512, (c, w, hh) => { c.fillStyle = '#e8542f'; c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 0; y < hh; y += 48) c.fillRect(0, y, w, 6); c.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 20; y < hh; y += 48) c.fillRect(0, y, w, 10); });
  const g = wrap((m, G) => {
    const bag = mesh(new THREE.CapsuleGeometry(r, h - 2 * r, 8, 24), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), 0, h / 2, 0, m); bag.scale.set(1.12, 1, 0.82); bag.name = 'bag';
    // the hood rim round the face
    const rim = mesh(new THREE.TorusGeometry(r * 0.78, 0.05, 10, 30), std('#2c3a6e', { roughness: 0.6 }), 0, h - 0.06, 0.02, m); rim.rotation.x = Math.PI / 2 - 0.25; rim.scale.set(1.12, 1, 0.82);
    // the zip: a dark track up the front, the pull
    const track = box(0.025, h - 0.35, 0.01, std('#1a1a1f'), 0.05, h / 2 + 0.02, r * 0.82 + 0.004, m); track.name = 'track';
    const pull = rbox(0.035, 0.06, 0.02, 0.008, std('#c9ced6', { metalness: 0.8, roughness: 0.3 }), 0.05, 0.3, r * 0.82 + 0.015, m); pull.name = 'pull';
    const open = box(0.12, 1, 0.012, std('#2c3a6e', { roughness: 0.6 }), 0.05, 0.5, r * 0.82 + 0.003, m); open.name = 'open';
    G.userData.pull = pull; G.userData.open = open; G.userData.h = h; G.userData.r = r;
  });
  g.userData.setZip = (k) => { const ud = g.userData, y0 = 0.25, y1 = ud.h - 0.3, y = lerp(y0, y1, k); ud.pull.position.y = y; const oh = Math.max(0.001, y1 - y); ud.open.scale.y = oh; ud.open.position.y = y + oh / 2; ud.open.visible = k < 0.99; };
  return g;
}
export function pirateHat() {
  return wrap((m) => {
    const blk = std('#1a1820', { roughness: 0.7 }), gold = std('#d8a84a', { metalness: 0.6, roughness: 0.4 });
    mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 20), blk, 0, 0.08, 0, m);
    const brim = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 3), blk, 0, 0.02, 0, m); brim.rotation.y = Math.PI / 6;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2, w = mesh(new THREE.BoxGeometry(0.42, 0.14, 0.02), blk, Math.cos(a) * 0.18, 0.08, Math.sin(a) * 0.18, m); w.rotation.y = -a + Math.PI / 2; w.rotation.x = 0.25; }
    const sk = mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#f4f0e6'; c.beginPath(); c.arc(32, 26, 18, 0, 7); c.fill(); c.fillRect(22, 36, 20, 12); c.fillStyle = '#1a1820'; c.beginPath(); c.arc(25, 26, 5, 0, 7); c.arc(39, 26, 5, 0, 7); c.fill(); }), transparent: true, roughness: 0.6 }), 0, 0.1, 0.245, m);
    sk.rotation.x = -0.25; void gold;
  });
}
export function eyePatch() {
  return wrap((m) => { const blk = std('#121216', { roughness: 0.5 }); const p = mesh(new THREE.CircleGeometry(0.045, 20), blk, 0, 0, 0, m); p.scale.y = 0.85; });
}
export function nemes() {
  const stripes = canvasTex(256, 256, (c, w, h) => { for (let y = 0; y < h; y += 32) { c.fillStyle = '#e8b631'; c.fillRect(0, y, w, 18); c.fillStyle = '#1f3f9a'; c.fillRect(0, y + 18, w, 14); } });
  return wrap((m) => {
    const mat = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.45, metalness: 0.3 });
    const cap = rbox(0.46, 0.2, 0.44, 0.06, mat, 0, 0.1, -0.01, m);
    for (const s of [-1, 1]) { const f = rbox(0.16, 0.42, 0.07, 0.02, mat, s * 0.26, -0.16, 0.06, m); f.rotation.z = s * 0.12; }
    const back = rbox(0.4, 0.4, 0.08, 0.03, mat, 0, -0.12, -0.2, m); void cap; void back;
    const gold = std('#f0c040', { metalness: 0.85, roughness: 0.25 });
    rbox(0.47, 0.035, 0.45, 0.012, gold, 0, 0.0, -0.01, m);
    const cobra = mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.09, 10), gold, 0, 0.17, 0.215, m); cobra.rotation.x = 0.3;
  });
}
export function sunglasses() {
  return wrap((m) => {
    const blk = std('#0c0c10', { roughness: 0.15, metalness: 0.4 });
    for (const s of [-1, 1]) rbox(0.13, 0.075, 0.015, 0.02, blk, s * 0.075, 0, 0, m);
    box(0.06, 0.015, 0.012, blk, 0, 0.02, 0, m);
    for (const s of [-1, 1]) box(0.012, 0.015, 0.22, blk, s * 0.145, 0.02, -0.11, m);
  });
}
// the astronaut: a helmet (clear visor that fogs), a life-support pack, a chest panel; the suit is a material swap in the episode
export function astroHelmet(R = 0.34) {
  const g = wrap((m, G) => {
    const shell = mesh(new THREE.SphereGeometry(R, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.78), std('#f4f4f2', { roughness: 0.5 }), 0, 0, 0, m);
    shell.material.side = THREE.DoubleSide;
    const ring = mesh(new THREE.TorusGeometry(R * 0.66, 0.035, 12, 40), std('#c9ced6', { metalness: 0.8, roughness: 0.3 }), 0, -R * 0.74, 0, m); ring.rotation.x = Math.PI / 2;
    // (three's sphere: phi = PI/2 is +z, the front)
    const visor = mesh(new THREE.SphereGeometry(R * 1.02, 40, 24, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.18, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: '#cfe4ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.18, depthWrite: false }), 0, 0, 0, m);
    visor.rotation.y = 0; visor.name = 'visor'; visor.castShadow = false;
    // the front of the shell is cut away where the visor is (the shell above covers the top)
    shell.geometry = new THREE.SphereGeometry(R, 40, 28, Math.PI * 0.92, Math.PI * 1.16, 0, Math.PI * 0.78);
    for (const [t0, tl] of [[0, Math.PI * 0.18], [Math.PI * 0.68, Math.PI * 0.1]]) mesh(new THREE.SphereGeometry(R, 24, 6, Math.PI * 0.08, Math.PI * 0.84, t0, tl), shell.material, 0, 0, 0, m);
    G.userData.visor = visor;
  });
  return g;
}
export function astroPack() {
  return wrap((m) => {
    rbox(0.46, 0.56, 0.2, 0.05, std('#e9e9e6', { roughness: 0.55 }), 0, 0, 0, m);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 14), std('#c9ced6', { metalness: 0.7, roughness: 0.35 }), s * 0.15, 0, -0.11, m);
  });
}
export function chestPanel() {
  return wrap((m) => {
    rbox(0.26, 0.16, 0.05, 0.015, std('#dcdcd8', { roughness: 0.5 }), 0, 0, 0, m);
    ['#e84343', '#3aa0ff', '#ffd23a'].forEach((c, i) => mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12), std(c, { emissive: c, emissiveIntensity: 0.4 }), -0.07 + i * 0.07, 0.02, 0.03, m).rotation.x = Math.PI / 2);
    box(0.18, 0.03, 0.01, std('#ff8a1e'), 0, -0.045, 0.027, m);
  });
}
// the knight's helmet: a great helm with a visor hinged at the brow (`open` 0..1 lifts it); a slot for the eyes; a plume
export function knightHelm(w = 0.44, h = 0.5, d = 0.46) {
  const g = wrap((m, G) => {
    const steel = new THREE.MeshStandardMaterial({ color: '#c3c9d0', metalness: 0.9, roughness: 0.3 });
    // the helm: back, sides and top (open at the front where the visor is)
    box(w, h, 0.03, steel, 0, 0, -d / 2, m);
    for (const s of [-1, 1]) box(0.03, h, d, steel, s * w / 2, 0, 0, m);
    rbox(w + 0.03, 0.05, d + 0.03, 0.015, steel, 0, h / 2, 0, m);
    // the inside is dark
    const inner = box(w - 0.04, h - 0.04, d - 0.04, std('#08080a', { roughness: 1, side: THREE.BackSide }), 0, 0, 0, m); inner.castShadow = false;
    // the chin guard (fixed, the lower third of the front)
    box(w, h * 0.32, 0.03, steel, 0, -h * 0.34, d / 2, m);
    // the visor: pivots at the brow
    const hinge = new THREE.Group(); hinge.position.set(0, h / 2 - 0.03, d / 2 + 0.01); m.add(hinge);
    const vis = new THREE.Group(); hinge.add(vis);
    const vh = h * 0.68 - 0.03;
    const sl = 0.035, sy = -0.12, top = -(sy + sl / 2), bot = vh - (-sy + sl / 2);
    box(w + 0.01, top, 0.03, steel, 0, -top / 2, 0.01, vis);                       // above the eye slit
    box(w + 0.01, bot, 0.03, steel, 0, sy - sl / 2 - bot / 2, 0.01, vis);           // below it
    for (let i = 0; i < 7; i++) box(0.012, 0.03, 0.012, std('#202026'), -0.12 + i * 0.04, sy - 0.07, 0.03, vis);   // breaths
    box(0.012, vh, 0.04, steel, 0, -vh / 2, 0.025, vis);
    G.userData.hinge = hinge; G.userData.vh = vh;
    // the plume
    const pl = mesh(new THREE.SphereGeometry(0.1, 14, 10), std('#d8283a', { roughness: 0.9 }), 0, h / 2 + 0.09, -0.04, m); pl.scale.set(0.55, 1.1, 1.4);
  });
  g.userData.setVisor = (k) => { g.userData.hinge.rotation.x = -1.45 * k; };
  return g;
}
// the bride's gown (from the waist down to the floor, plus a bodice) and veil
export function gown(waistY, waistR = 0.2, hemR = 0.55) {
  return wrap((m) => {
    const sat = new THREE.MeshStandardMaterial({ color: '#fbf8f2', roughness: 0.45, sheen: 1 });
    const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(new THREE.Vector2(lerp(waistR, hemR, Math.pow(k, 1.4)) + 0.02 * Math.sin(k * 9), waistY * (1 - k))); }
    const sk = mesh(new THREE.LatheGeometry(pts.reverse(), 40), sat, 0, 0, 0, m); sk.material.side = THREE.DoubleSide; sk.scale.z = 0.85;
  });
}
export function bodice(w, h, d) { return wrap((m) => { rbox(w, h, d, 0.04, new THREE.MeshStandardMaterial({ color: '#fbf8f2', roughness: 0.45 }), 0, 0, 0, m); }); }
export function veil() {
  return wrap((m) => {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(0.18 + 0.22 * k, -0.9 * k)); }
    const v = mesh(new THREE.LatheGeometry(pts, 32, Math.PI * 0.75, Math.PI * 1.5), mat, 0, 0, 0, m); v.castShadow = false;
    const band = mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 30), std('#f4f0e8', { roughness: 0.4 }), 0, 0, 0, m); band.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.03, 10, 8), std('#ffd1dc', { roughness: 0.6 }), Math.cos(i * 0.6 - 1.2) * 0.2, 0.02, Math.sin(i * 0.6 - 1.2) * 0.2, m);
  });
}
export function bowTie() {
  return wrap((m) => {
    const blk = std('#111114', { roughness: 0.5 });
    for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.05, 0.08, 4), blk, s * 0.045, 0, 0, m); w.rotation.z = s * Math.PI / 2; }
    rbox(0.03, 0.035, 0.025, 0.008, blk, 0, 0, 0.005, m);
    mesh(new THREE.SphereGeometry(0.035, 10, 8), std('#e84a6a', { roughness: 0.7 }), -0.2, -0.12, 0.0, m);   // the buttonhole flower
  });
}
export function ring() { return wrap((m) => { mesh(new THREE.TorusGeometry(0.012, 0.0035, 8, 24), std('#ffd24a', { metalness: 1, roughness: 0.2 }), 0, 0, 0, m); }); }
export function snorkelMask() {
  return wrap((m) => {
    const frame = std('#ffcc1a', { roughness: 0.45 }), glass = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false });
    rbox(0.32, 0.15, 0.06, 0.04, frame, 0, 0, 0, m);
    const gl = rbox(0.28, 0.12, 0.02, 0.03, glass, 0, 0, 0.032, m); gl.castShadow = false;
    box(0.34, 0.03, 0.02, std('#20242a'), 0, 0.0, -0.05, m);
    // the snorkel up the right side, a mouthpiece at the front
    const tube = std('#ff7a1a', { roughness: 0.5 });
    const c = new THREE.CatmullRomCurve3([v3(0.0, -0.17, 0.08), v3(0.12, -0.2, 0.06), v3(0.2, -0.1, 0.0), v3(0.21, 0.15, -0.02), v3(0.2, 0.42, -0.04)]);
    mesh(new THREE.TubeGeometry(c, 30, 0.017, 10), tube, 0, 0, 0, m);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 12), std('#20242a'), 0.2, 0.44, -0.04, m);
  });
}
export function showerCap(rx = 0.26, ry = 0.2, rz = 0.25) {
  const dots = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#f7d6e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(hash(i) * w, hash(i + 7) * h, 5, 0, 7); c.fill(); } });
  return wrap((m) => {
    const cap = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ map: dots, roughness: 0.4 }), 0, 0, 0, m); cap.scale.set(rx, ry, rz);
    const frill = mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), std('#f7d6e6', { roughness: 0.5 }), 0, -ry * 0.15, 0, m); frill.rotation.x = Math.PI / 2; frill.scale.set(rx * 1.02, rz * 1.02, 0.35);
  });
}
export function towel(waistY, r = 0.3) {
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fb9e0'; c.fillRect(0, 30, w, 14); c.fillRect(0, 52, w, 6); });
  return wrap((m) => {
    const t = mesh(new THREE.CylinderGeometry(r, r * 1.08, waistY * 0.55, 30, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }), 0, waistY * 0.72, 0, m); t.scale.z = 0.72;
  });
}
export function microphone() {
  return wrap((m) => {
    mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.2, 14), std('#18181c', { roughness: 0.4 }), 0, 0, 0, m);
    mesh(new THREE.SphereGeometry(0.035, 16, 12), std('#5c6068', { metalness: 0.6, roughness: 0.6 }), 0, 0.12, 0, m);
    const flag = rbox(0.07, 0.05, 0.07, 0.006, new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(128, 96, (c, w, h) => { c.fillStyle = '#d82030'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = FONT(900, 40); c.textAlign = 'center'; c.fillText('NEWS', 64, 62); }) }), 0, 0.055, 0, m); void flag;
  });
}
export function butter() {
  return wrap((m) => {
    box(0.2, 0.015, 0.12, std('#f2f2ee', { roughness: 0.3 }), 0, 0.0075, 0, m);
    rbox(0.1, 0.05, 0.06, 0.01, std('#ffe07a', { roughness: 0.5 }), 0, 0.04, 0, m);
  });
}
export function knife() {
  return wrap((m) => {
    const st = std('#d8dde3', { metalness: 0.95, roughness: 0.2 });
    rbox(0.1, 0.003, 0.02, 0.0015, st, 0.05, 0, 0, m);
    rbox(0.1, 0.012, 0.016, 0.005, st, -0.05, 0, 0, m);
    const b = rbox(0.03, 0.005, 0.016, 0.002, std('#ffe07a', { roughness: 0.5 }), 0.07, 0.003, 0, m); b.name = 'dab';
  });
}
// the clapping cactus: a ribbed trunk and two arms on shoulder pivots (`clap` 0 open .. 1 palms meeting in front)
export function cactus(h = 3.4) {
  const g = wrap((m, G) => {
    const mat = new THREE.MeshStandardMaterial({ color: '#3f9a4a', roughness: 0.75, flatShading: false });
    const rib = (r, len) => { const pts = []; for (let i = 0; i <= 20; i++) { const k = i / 20; const rr = k > 0.85 ? r * Math.sqrt(Math.max(0, 1 - Math.pow((k - 0.85) / 0.15, 2))) : r; pts.push(new THREE.Vector2(Math.max(0.001, rr), k * len)); } const geo = new THREE.LatheGeometry(pts, 24);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.cos(a * 12); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
    mesh(rib(0.34, h), mat, 0, 0, 0, m);
    const spines = std('#f4f0d8', { roughness: 0.6 });
    for (let i = 0; i < 70; i++) { const a = hash(i) * Math.PI * 2, y = 0.3 + hash(i + 1) * (h - 0.5); mesh(new THREE.ConeGeometry(0.008, 0.06, 4), spines, Math.cos(a) * 0.36, y, Math.sin(a) * 0.36, m).rotation.set(0, -a, Math.PI / 2); }
    G.userData.arms = [-1, 1].map((s) => {
      const sh = new THREE.Group(); sh.position.set(s * 0.32, h * 0.48, 0); m.add(sh);
      const elbow = new THREE.Group(); sh.add(elbow);
      const up = mesh(rib(0.17, 0.55), mat, 0, 0, 0, elbow); up.rotation.z = -s * Math.PI / 2; up.position.x = 0;
      const fore = new THREE.Group(); fore.position.set(s * 0.52, 0, 0); elbow.add(fore);
      mesh(rib(0.16, 0.85), mat, 0, 0, 0, fore);
      sh.userData.s = s; sh.userData.fore = fore; return sh;
    });
    const fl = mesh(new THREE.SphereGeometry(0.12, 12, 8), std('#ff5a8a', { roughness: 0.6 }), 0, h + 0.02, 0, m); fl.scale.y = 0.5;
  });
  // clap: the arms swing forward (about y) and the forearms bend in so the "hands" meet in front of the trunk
  g.userData.setClap = (k) => { for (const a of g.userData.arms) { const s = a.userData.s; a.rotation.set(0, -s * (0.15 + 1.72 * k), 0); a.userData.fore.rotation.set(0, 0, s * (-0.25 + 0.35 * k)); a.userData.fore.rotation.x = 0; } };
  g.userData.setClap(0);
  return g;
}
// the stepped pyramid: limestone courses, a slot under the bottom stone, a small door (`door.rotation.y` opens it)
export function pyramid(base = 34, steps = 14, stepH = 1.25) {
  const tex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#d9b77a'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(120,80,40,0.35)'; c.fillRect(0, y, w, 4); const o = (y / 64) % 2 ? 64 : 0; for (let x = o; x < w; x += 128) c.fillRect(x, y, 4, 64); }
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,240,210' : '120,90,50'},0.12)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 6, 3); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const g = wrap((m, G) => {
    for (let i = 0; i < steps; i++) {
      const w = base * (1 - i / steps) , t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, stepH / 2);
      box(w, stepH, w, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, stepH * (i + 0.5), 0, m);
    }
    // the slot: a dark gap under the bottom course's front, 1.3 m wide, 0.12 m tall
    const dark = std('#100c08', { roughness: 1 });
    box(1.3, 0.12, 0.05, dark, -3, 0.06, base / 2 + 0.005, m);
    // the door: a dark doorway on the bottom course, a stone leaf hinged at its left
    box(1.1, 1.6, 0.05, dark, 2.5, 0.8 + 0.0, base / 2 + 0.006, m);
    const hinge = new THREE.Group(); hinge.position.set(2.5 - 0.55, 0.8, base / 2 + 0.03); m.add(hinge);
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(0.3, 0.8);
    box(1.1, 1.6, 0.08, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0.55, 0, 0.01, hinge);
    G.userData.door = hinge; G.userData.slotP = v3(-3, 0.06, base / 2); G.userData.doorP = v3(2.5, 0, base / 2);
  });
  return g;
}
// a cloud: one big flat-topped mass of soft white balls
export function cloud(n = 46, W0 = 7, D0 = 5) {
  return wrap((m) => {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dfe8f4', emissiveIntensity: 0.25 });
    for (let i = 0; i < n; i++) { const r = 0.7 + hash(i) * 1.1, x = (hash(i + 1) - 0.5) * W0, z = (hash(i + 2) - 0.5) * D0, y = -r * 0.55 - hash(i + 3) * 0.6;
      const s = mesh(new THREE.SphereGeometry(r, 18, 12), mat, x, y, z, m); s.scale.y = 0.7; }
    const top = mesh(new THREE.CylinderGeometry(W0 * 0.42, W0 * 0.5, 0.5, 30), mat, 0, -0.27, 0, m); top.scale.z = D0 / W0;
  });
}
// the volcano: a big lathe cone, a glowing crater, two lava rivers down the slope (a flowing shader) either side of the run
export const VOLC = { R: 80, H: 46, crater: 9 };
export function volcano() {
  const rockTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#3a2a26'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '90,60,50' : '20,14,14'},0.35)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 10 + hash(i + 3) * 20, 4 + hash(i + 4) * 8); } });
  rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.repeat.set(16, 8);
  const g = wrap((m) => {
    const V = VOLC, pts = [];
    for (let i = 0; i <= 40; i++) { const k = i / 40, r = lerp(V.R, V.crater, k); pts.push(new THREE.Vector2(r, V.H * Math.pow(k, 0.85))); }
    pts.push(new THREE.Vector2(V.crater * 0.7, V.H - 3), new THREE.Vector2(0.01, V.H - 3));
    const cone = mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.95 }), 0, 0, 0, m); cone.name = 'cone';
    const glow = mesh(new THREE.CircleGeometry(V.crater * 0.72, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.1, 0.25), toneMapped: false }), 0, V.H - 2.9, 0, m); glow.rotation.x = -Math.PI / 2;
  });
  g.userData.surfY = (r) => VOLC.H * Math.pow(clamp((VOLC.R - r) / (VOLC.R - VOLC.crater)), 0.85);
  return g;
}
// a lava river: a ribbon laid on the cone along a meridian (angle a, offset d metres sideways), flowing downhill
export function lavaRiver(a, side, w = 2.2) {
  const V = VOLC, segs = 80, pos = [], uv = [], idx = [];
  const surfY = (r) => V.H * Math.pow(clamp((V.R - r) / (V.R - V.crater)), 0.85);
  for (let i = 0; i <= segs; i++) {
    const r = lerp(V.crater + 1, V.R - 2, i / segs), y = surfY(r) + 0.12;
    const dir = v3(Math.sin(a), 0, Math.cos(a)), sd = v3(Math.cos(a), 0, -Math.sin(a));
    for (const e of [-1, 1]) { const off = side + e * w / 2 * (0.7 + 0.3 * Math.sin(i * 0.7)); const p = dir.clone().multiplyScalar(r).addScaledVector(sd, off); p.y = surfY(Math.hypot(p.x, p.z)) + 0.12; pos.push(p.x, p.y, p.z); uv.push(e < 0 ? 0 : 1, i / segs * 12); }
    if (i < segs) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    void y;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uT; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vec2(vU.x * 3.0, vU.y * 2.0 + uT * 1.6); float k = n(p * 2.0) * 0.6 + n(p * 5.0) * 0.4; float edge = smoothstep(0.0, 0.25, vU.x) * smoothstep(1.0, 0.75, vU.x);
        vec3 crust = vec3(0.12, 0.05, 0.03), hot = vec3(2.6, 0.9, 0.15), core = vec3(3.4, 2.0, 0.6);
        vec3 c = mix(crust, hot, smoothstep(0.35, 0.6, k) * edge); c = mix(c, core, smoothstep(0.72, 0.9, k) * edge); gl_FragColor = vec4(c, 1.0); }` });
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(S); m.userData.noAO = true; return m;
}
// ---------------------------------------------------------------- the wedding: arch, chairs, runner, guests' hats
export function weddingArch() {
  return wrap((m) => {
    const wht = std('#f7f5ef', { roughness: 0.6 });
    for (const s of [-1, 1]) box(0.14, 2.4, 0.14, wht, s * 1.15, 1.2, 0, m);
    const arc = mesh(new THREE.TorusGeometry(1.15, 0.07, 10, 40, Math.PI), wht, 0, 2.4, 0, m); void arc;
    const cols = ['#ff9fb6', '#ffffff', '#ffd0dc', '#f7c6ff', '#9be08a'];
    for (let i = 0; i < 46; i++) { const a = hash(i) * Math.PI, side = i < 10 ? -1 : i < 20 ? 1 : 0; let p;
      if (side) p = v3(side * 1.15 + (hash(i + 4) - 0.5) * 0.25, 0.4 + hash(i + 2) * 1.9, (hash(i + 5) - 0.5) * 0.25); else p = v3(Math.cos(a) * 1.15, 2.4 + Math.sin(a) * 1.15, (hash(i + 5) - 0.5) * 0.25);
      mesh(new THREE.SphereGeometry(0.09 + hash(i + 3) * 0.07, 10, 8), std(cols[i % cols.length], { roughness: 0.8 }), p.x, p.y, p.z, m); }
  });
}
export function weddingChair() {
  return wrap((m) => {
    const wht = std('#ffffff', { roughness: 0.5 });
    box(0.44, 0.04, 0.42, wht, 0, 0.45, 0, m);
    for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) box(0.035, 0.45, 0.035, wht, x, 0.225, z, m);
    for (const x of [-0.19, 0.19]) box(0.035, 0.45, 0.035, wht, x, 0.69, -0.18, m);
    for (const y of [0.62, 0.78, 0.9]) box(0.42, 0.04, 0.03, wht, 0, y, -0.18, m);
  });
}
export function hat(kind, color) {
  return wrap((m) => {
    const c = std(color, { roughness: 0.7 });
    if (kind === 'top') { mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 18), c, 0, 0.1, 0, m); mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.015, 24), c, 0, 0.008, 0, m); }
    else if (kind === 'fascinator') { const d = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), c, 0, 0.01, 0, m); d.rotation.z = 0.3; mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#ffffff'), 0.05, 0.06, 0, m); }
    else { mesh(new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, 0, 0, m); mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.012, 24), c, 0, 0.005, 0, m); box(0.27, 0.03, 0.27, std('#ffffff'), 0, 0.03, 0, m).scale.set(1, 1, 1); }
  });
}
export function fishingRod() {
  return wrap((m) => {
    const rod = mesh(new THREE.CylinderGeometry(0.006, 0.014, 2.2, 8), std('#3a2a1e', { roughness: 0.5 }), 0, 1.1, 0, m); void rod;
    const line = mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 2.6, 4), std('#f0f0f0'), 0.0, 2.2 - 1.3, 0.0, m); line.name = 'line';
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12), std('#9aa2ab', { metalness: 0.7, roughness: 0.4 }), 0.03, 0.3, 0, m).rotation.z = Math.PI / 2;
  });
}
export function rope(len) { return wrap((m) => { const r = mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 8), std('#c8a26a', { roughness: 0.9 }), 0, -len / 2, 0, m); r.name = 'rope'; }); }
export function shutter() { return wrap((m) => { box(0.9, 0.7, 0.05, std('#2f6fb0', { roughness: 0.6 }), 0.45, 0, 0, m); for (let i = 0; i < 5; i++) box(0.82, 0.03, 0.06, std('#2a5f98'), 0.45, -0.28 + i * 0.14, 0.01, m); }); }
// a key ring
export function keys() { return wrap((m) => { const r = mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 16), std('#c9ced6', { metalness: 0.9, roughness: 0.3 }), 0, 0, 0, m); void r; for (let i = 0; i < 2; i++) { const k = box(0.012, 0.05, 0.003, std('#d6b46a', { metalness: 0.9, roughness: 0.3 }), -0.01 + i * 0.02, -0.04, 0, m); k.rotation.z = (i - 0.5) * 0.5; } }); }
export function newspaper() {
  const tex = canvasTex(512, 384, (c, w, h) => { c.fillStyle = '#f3f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1a'; c.font = FONT(900, 42); c.fillText('THE DAILY MOO', 18, 50); c.fillRect(18, 62, w - 36, 4);
    for (let col = 0; col < 3; col++) for (let l = 0; l < 14; l++) { c.fillStyle = l === 0 ? '#1a1a1a' : 'rgba(30,30,30,0.55)'; c.fillRect(18 + col * 162, 84 + l * 20, (l === 0 ? 120 : 140) - hash(col * 20 + l) * 30, l === 0 ? 12 : 7); } });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
  const L = mesh(new THREE.PlaneGeometry(0.42, 0.56), mat, -0.21, 0, 0, inner); void L;
  const hinge = new THREE.Group(); inner.add(hinge); mesh(new THREE.PlaneGeometry(0.42, 0.56), mat, 0.21, 0, 0.002, hinge);
  g.userData.page = hinge; shadowAll(g); return g;
}
// bubble-bath foam: instanced white balls over a disc / box (w x d metres)
export function foam(w, d, n = 160, seed = 1) {
  const geo = new THREE.SphereGeometry(1, 14, 10), mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#f4f8ff', emissiveIntensity: 0.15 });
  const im = new THREE.InstancedMesh(geo, mat, n); const mt = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const r = (0.05 + hash(i * 1.7 + seed) * 0.09) * S; mt.compose(v3((hash(i + seed * 3) - 0.5) * w * S, (hash(i * 2.3 + seed) * 0.06) * S, (hash(i * 3.1 + seed) - 0.5) * d * S), q, v3(r, r * 0.8, r)); im.setMatrixAt(i, mt); }
  im.castShadow = false; im.receiveShadow = true; return im;
}
// a room shell: floor, walls with a window opening on the back wall (metres); tiles on the walls when `tiles`
export function roomShell({ w = 5, d = 4.5, h = 2.8, wall = '#f1e9da', floor = '#c49a6c', tiles = false, win = { x0: -0.6, x1: 0.6, y0: 1.0, y1: 2.0 }, floorKind = 'plank' } = {}) {
  const g = new THREE.Group();
  const wm = tiles ? new THREE.MeshStandardMaterial({ roughness: 0.35, map: (() => { const t = canvasTex(256, 256, (c, ww) => { c.fillStyle = wall; c.fillRect(0, 0, ww, ww); c.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i <= 4; i++) { c.fillRect(i * 64 - 2, 0, 4, ww); c.fillRect(0, i * 64 - 2, ww, 4); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() }) : std(wall, { roughness: 0.9 });
  const tileRep = (o, a, b) => { if (!tiles) return o; const mt = o.material.clone(); mt.map = o.material.map.clone(); mt.map.needsUpdate = true; mt.map.repeat.set(a / 0.6, b / 0.6); o.material = mt; return o; };
  const fl = groundPlane(floorKind, floor, w, d, { roughness: 0.6 }); fl.position.set(0, 0.002, 0); g.add(fl);
  const pane = (W, H, x, y, z, ry = 0) => { const p = tileRep(new THREE.Mesh(new THREE.PlaneGeometry(W * S, H * S), wm), W, H); p.position.set(x * S, y * S, z * S); p.rotation.y = ry; p.receiveShadow = true; p.castShadow = true; g.add(p); return p; };
  // back wall (z = -d/2) with the window
  if (win) {
    pane((w / 2 + win.x0), h, (-w / 2 + win.x0) / 2, h / 2, -d / 2);
    pane((w / 2 - win.x1), h, (win.x1 + w / 2) / 2, h / 2, -d / 2);
    pane(win.x1 - win.x0, win.y0, (win.x0 + win.x1) / 2, win.y0 / 2, -d / 2);
    pane(win.x1 - win.x0, h - win.y1, (win.x0 + win.x1) / 2, (h + win.y1) / 2, -d / 2);
    const fr = std('#ffffff', { roughness: 0.5 });
    const wf = wrap((m) => { const cx = (win.x0 + win.x1) / 2, cy = (win.y0 + win.y1) / 2, W = win.x1 - win.x0, H = win.y1 - win.y0;
      for (const y of [win.y0, win.y1]) box(W + 0.1, 0.06, 0.12, fr, cx, y, 0, m); for (const x of [win.x0, win.x1, cx]) box(0.06, H, 0.1, fr, x, cy, 0, m); box(W + 0.2, 0.04, 0.2, fr, cx, win.y0 - 0.02, 0.06, m); });
    wf.position.z = -d / 2 * S; g.add(wf);
  } else pane(w, h, 0, h / 2, -d / 2);
  pane(d, h, -w / 2, h / 2, 0, Math.PI / 2);
  pane(d, h, w / 2, h / 2, 0, -Math.PI / 2);
  const skirt = std('#ffffff', { roughness: 0.6 });
  const sk = wrap((m) => { box(w, 0.1, 0.02, skirt, 0, 0.05, -d / 2 + 0.01, m); box(0.02, 0.1, d, skirt, -w / 2 + 0.01, 0.05, 0, m); box(0.02, 0.1, d, skirt, w / 2 - 0.01, 0.05, 0, m); }); g.add(sk);
  return g;
}
