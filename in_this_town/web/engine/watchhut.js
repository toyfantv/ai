// The harbour watch hut at the end of a pier (Episode 401, RULE-001 "Never Answer the Second Knock").
// One timber room: a chart desk under a big three-light window that faces the open sea (north, -z), a door on the landward
// wall (south, +z) with the last guard's rules taped beside it and a clock over it, a green-shaded desk lamp with a pull
// chain, the logbook, a tall stool. Outside: the pier head, the long pier back to land, lanterns, pots and rope.
// Units: studs; the floor is y = 0, the deck a step below, the sea 1.56 m under the deck. Polyfork parts at S = 3.4 a metre.
//   await loadPF(HUT_PF);  const hut = watchHut({ deskY, seatY, footY, art });  scene.add(hut);
//   hut.door.open(a) .jolt(k) .latch(k)   hut.lamp.setOn(k) .chainTip()   hut.clock.set(hours)   hut.book.turn(k) .entry(n)
import * as THREE from 'three';
import { Batch, surf, paint } from './kit.js';
import { v3, rng, clamp, lerp, wallRects } from './core.js';
import { pf, pfMany, S } from './shadowtown.js';

export const HUT_PF = ['pier-deck-section-7047d7', 'dock-lantern-post-5e58a4', 'mooring-post-2b83a4', 'rope-coil-776dcc', 'lobster-pot-stack-d870f0',
  'lifebuoy-on-a-post-57421b', 'wooden-crate-e46521', 'barrel-aadc94', 'fish-crate-3c3f7b'];
export const HUT = { x0: -7, x1: 7, z0: -5, z1: 7, h: 10, zg: -5.14, win: { x0: -5, x1: 5, y1: 8.6 }, mull: 2.25, door: { x0: 0.6, x1: 4.2, h: 7.4 },
  deck: -0.3, sea: -0.3 - 1.56 * S, pierW: 3 * S, pierLen: 13 };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
const HAND = '"Ink Free", "Segoe Print", "Comic Sans MS", cursive';
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function flat(w, h, tex, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.9, ...o })); m.receiveShadow = true; return m; }
function paper(x, w, h, r, tone = '#efe6cf') {
  x.fillStyle = tone; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,96,60,${0.02 + r() * 0.05})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  const g = x.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(110,80,40,0.16)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
}

// ---- the last guard's note (exact text: stories/scripts/RULE-001) ----
export const RULES = ['Keep the lamp on.', 'Always face the window.', "Don't wave at the boats.", 'Never answer the second knock.'];
function noteTex() {
  return canvasTex(1024, 1320, (x, w, h) => {
    const r = rng(41); paper(x, w, h, r, '#f1e8d0');
    x.strokeStyle = 'rgba(70,110,170,0.22)'; x.lineWidth = 2;                                  // a torn logbook page: its rules
    for (let y = 250; y < h - 40; y += 86) { x.beginPath(); x.moveTo(40, y); x.lineTo(w - 40, y); x.stroke(); }
    x.strokeStyle = 'rgba(190,70,70,0.25)'; x.beginPath(); x.moveTo(118, 0); x.lineTo(118, h); x.stroke();
    x.fillStyle = '#1d3f9a'; x.textBaseline = 'alphabetic';
    x.font = `bold 108px ${HAND}`; x.fillText('NIGHT RULES', 150, 170);
    x.lineWidth = 7; x.strokeStyle = '#1d3f9a'; x.lineCap = 'round'; x.beginPath(); x.moveTo(150, 196); x.quadraticCurveTo(480, 212, 800, 192); x.stroke();
    // each rule on two lines where it needs them, big enough to read on a phone
    const rows = [['1.', 'Keep the lamp on.'], ['2.', 'Always face', 'the window.'], ['3.', "Don't wave", 'at the boats.'], ['4.', 'Never answer', 'the second knock.']];
    let y = 350; x.font = `bold 88px ${HAND}`;
    for (const [n, a, b] of rows) {
      x.save(); x.translate(0, y); x.rotate((r() - 0.5) * 0.012);
      x.fillText(n, 44, 0); x.fillText(a, 150, 0); if (b) x.fillText(b, 150, 98);
      if (n === '4.') { x.lineWidth = 8; for (const dy of [124, 146]) { x.beginPath(); x.moveTo(150, dy); x.quadraticCurveTo(520, dy + 10 * (dy > 130 ? -1 : 1), 900, dy - 4); x.stroke(); } }
      x.restore(); y += b ? 262 : 152;
    }
  });
}
function tapeMat() { return std({ color: '#d8c98a', roughness: 0.5, transparent: true, opacity: 0.86 }); }

// ---- the logbook ----
function scribbleRow(x, r, y, x0, x1, ink) {
  x.strokeStyle = ink; x.lineWidth = 3.2; x.lineCap = 'round'; x.beginPath(); let px = x0; x.moveTo(px, y);
  while (px < x1) { const w = 10 + r() * 22; x.bezierCurveTo(px + w * 0.3, y - 14 - r() * 10, px + w * 0.6, y + 10 + r() * 8, px + w, y + (r() - 0.5) * 6); px += w; if (r() < 0.22) { px += 16; x.moveTo(px, y); } }
  x.stroke();
}
// kind: 'old' (rows of the same entry, crowded), 'last' (the same, and a last row that runs off the page), 'fresh' + n of Eli's rows
function pageTex(kind, n = 0, seed = 3) {
  return canvasTex(1024, 480, (x, w, h) => {
    const r = rng(seed * 17 + 5); paper(x, w, h, r, '#efe7d2');
    x.strokeStyle = 'rgba(70,110,170,0.3)'; x.lineWidth = 2;
    for (let y = 84; y < h - 20; y += 62) { x.beginPath(); x.moveTo(26, y); x.lineTo(w - 26, y); x.stroke(); }
    x.strokeStyle = 'rgba(190,70,70,0.3)'; x.beginPath(); x.moveTo(206, 14); x.lineTo(206, h - 14); x.stroke();
    const ink = '#22346e'; x.fillStyle = ink; x.font = `bold 50px ${HAND}`;
    const row = (y, knocks = '1 knock') => { x.fillText('2:00', 52, y - 10); x.fillText(knocks, 236, y - 10); scribbleRow(x, r, y - 22, 520, 960, 'rgba(34,52,110,0.85)'); };
    if (kind === 'old') for (let i = 0; i < 7; i++) row(84 + i * 62);
    if (kind === 'last') {
      for (let i = 0; i < 3; i++) row(84 + i * 62);
      const y = 84 + 3 * 62; x.fillText('2:00', 52, y - 10); x.fillText('2 kn', 236, y - 10);
      x.strokeStyle = ink; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(352, y - 22);   // the pen left the word, and the page
      x.bezierCurveTo(440, y - 16, 520, y + 30, 640, y + 96); x.bezierCurveTo(760, y + 160, 900, y + 178, 1034, y + 150); x.stroke();
    }
    if (kind === 'fresh') { if (n > 0) row(84); if (n > 1) { x.fillText('2:01', 52, 136); scribbleRow(x, r, 124, 236, 800, 'rgba(34,52,110,0.85)'); } }
  });
}
// A top-bound log: the spine runs along x, the far page is the one already filled, the near page is tonight's. The leaf that
// turns goes up and over, away from whoever sits at it.
export function logbook() {
  const G = new THREE.Group(); G.name = 'wh_logbook';
  const PW = 1.5, PD = 0.66, TH = 0.1;
  const cover = std({ color: '#5a2a22', roughness: 0.7 }), block = std({ color: '#e6dcc2', roughness: 0.9 }), wire = std({ color: '#8d9196', roughness: 0.35, metalness: 0.7 });
  const b = new Batch();
  b.box(cover, PW + 0.14, 0.035, PD * 2 + 0.16, 0, 0.018, 0, { r: 0.012 });
  b.box(block, PW, TH, PD, 0, 0.035 + TH / 2, -PD / 2 - 0.008, { r: 0.02 }); b.box(block, PW, TH * 0.8, PD, 0, 0.035 + TH * 0.4, PD / 2 + 0.008, { r: 0.02 });
  for (let i = 0; i < 13; i++) b.add(wire, new THREE.TorusGeometry(0.05, 0.012, 5, 10), -PW / 2 + 0.09 + i * (PW - 0.18) / 12, 0.035 + TH * 0.95, 0, Math.PI / 2);
  b.done(G);
  const top = (tex, z, y) => { const p = flat(PW - 0.03, PD - 0.03, tex); p.rotation.x = -Math.PI / 2; p.position.set(0, y, z); G.add(p); return p; };
  const fresh = [pageTex('fresh', 0), pageTex('fresh', 1), pageTex('fresh', 2)];
  top(pageTex('old', 0, 4), -PD / 2 - 0.008, 0.035 + TH + 0.002);
  const near = top(fresh[0], PD / 2 + 0.008, 0.035 + TH * 0.8 + 0.002);
  // the leaf that turns: its face is another crowded page, its back is the old guard's last one
  const leaf = new THREE.Group(); leaf.position.set(0, 0.035 + TH + 0.012, 0); G.add(leaf);
  const f = flat(PW - 0.03, PD - 0.03, pageTex('old', 0, 9)); f.rotation.x = -Math.PI / 2; f.position.z = PD / 2; leaf.add(f);
  const bk = flat(PW - 0.03, PD - 0.03, pageTex('last', 0, 6)); bk.rotation.x = Math.PI / 2; bk.position.set(0, -0.002, PD / 2); leaf.add(bk);
  f.castShadow = bk.castShadow = true;
  G.turn = (k) => { leaf.rotation.x = -Math.PI * clamp(k); leaf.position.y = 0.035 + TH + 0.012 + Math.sin(Math.PI * clamp(k)) * 0.02; };
  G.entry = (n) => { near.material.map = fresh[Math.max(0, Math.min(2, n))]; };
  G.PW = PW; G.PD = PD; G.top = 0.035 + TH;
  G.turn(0);
  return G;
}

// ---- the desk lamp: brass, a green glass shade, a pull chain ----
export function deskLamp() {
  const G = new THREE.Group(); G.name = 'wh_lamp';
  const brass = std({ color: '#b58a3a', roughness: 0.35, metalness: 0.75 });
  const b = new Batch();
  b.cyl(brass, 0.42, 0.48, 0.1, 0, 0.05, 0, { seg: 24 }); b.cyl(brass, 0.3, 0.4, 0.06, 0, 0.13, 0, { seg: 24 });
  b.cyl(brass, 0.055, 0.07, 1.05, 0, 0.68, 0, { seg: 12 }); b.cyl(brass, 0.09, 0.09, 0.08, 0, 1.2, 0, { seg: 12 });
  b.box(brass, 0.08, 0.08, 0.5, 0, 1.24, -0.18, { r: 0.02 });
  b.done(G);
  // the shade: a trough of green glass, open underneath, lit from inside
  const glass = std({ color: '#000000', roughness: 0.35, emissive: '#12573a', emissiveIntensity: 0.5, side: THREE.DoubleSide });   // the bulb is a hand's width from it: it glows by itself, the light doesn't burn it out
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.5, 20, 1, true, Math.PI / 2, Math.PI), glass);
  sh.rotation.z = Math.PI / 2; sh.position.set(0, 1.2, -0.42); sh.castShadow = true; G.add(sh);
  for (const sx of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20, 0, Math.PI), glass); cap.rotation.y = sx * Math.PI / 2; cap.position.set(sx * 0.75, 1.2, -0.42); cap.castShadow = true; G.add(cap); }
  const glow = std({ color: '#fff2cf', emissive: '#ffd58a', emissiveIntensity: 2.2, roughness: 0.6 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 10), glow); tube.rotation.z = Math.PI / 2; tube.position.set(0, 1.26, -0.42); tube.userData.noShadow = true; G.add(tube);
  // the pull chain: beads, a brass acorn at the end
  const chain = new THREE.Group(); chain.position.set(0.52, 1.2, -0.26); G.add(chain);
  const bead = new THREE.SphereGeometry(0.022, 6, 5);
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(bead, brass); m.position.y = -0.045 * i; chain.add(m); }
  const acorn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), brass); acorn.position.y = -0.58; acorn.scale.y = 1.4; chain.add(acorn);
  G.setOn = (k) => { glass.emissiveIntensity = 0.06 + 0.5 * k; glow.emissiveIntensity = 0.05 + 1.3 * k; };
  G.swing = (a) => { chain.rotation.x = a; };
  G.chainTip = () => acorn.getWorldPosition(v3());
  G.bulb = () => tube.getWorldPosition(v3());
  return G;
}

// ---- the tall watch stool ----
export function stool(seatY = 1.67, footY = 1.0) {
  const G = new THREE.Group(); G.name = 'wh_stool';
  const wood = surf('plank', '#7a5334'), dark = std({ color: '#3c2a1c', roughness: 0.7 }), cushion = std({ color: '#6d2f2a', roughness: 0.85 });
  const b = new Batch();
  b.cyl(wood, 0.8, 0.84, 0.16, 0, seatY - 0.2, 0, { seg: 24 }); b.cyl(cushion, 0.76, 0.8, 0.12, 0, seatY - 0.06, 0, { seg: 24 });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, lx = Math.cos(a), lz = Math.sin(a), L = seatY - 0.28;
    b.add(dark, new THREE.CylinderGeometry(0.075, 0.095, L + 0.05, 10), lx * 0.66, L / 2, lz * 0.66, 0, -lz * 0.11, lx * 0.11);
  }
  // the foot ring, where his boots rest
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 8, 28), std({ color: '#8a8f93', roughness: 0.35, metalness: 0.7 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = footY - 0.055; ring.castShadow = true; G.add(ring);
  // a low back
  b.box(dark, 0.09, 1.0, 0.09, -0.5, seatY + 0.36, 0.62, { r: 0.03 }); b.box(dark, 0.09, 1.0, 0.09, 0.5, seatY + 0.36, 0.62, { r: 0.03 });
  b.box(wood, 1.3, 0.42, 0.1, 0, seatY + 0.74, 0.64, { r: 0.04 });
  b.done(G);
  return G;
}

// ---- the wall clock ----
export function wallClock() {
  const G = new THREE.Group(); G.name = 'wh_clock';
  const R = 0.92;
  const face = canvasTex(512, 512, (x, w) => {
    const c = w / 2; x.fillStyle = '#efe9d6'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill();
    const g = x.createRadialGradient(c, c, c * 0.3, c, c, c); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,70,40,0.22)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.fillStyle = '#1c1c20'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 62px ITTInter, sans-serif';
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; x.fillText(String(i), c + Math.sin(a) * c * 0.74, c - Math.cos(a) * c * 0.74 + 3); }
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, l = i % 5 ? 0.035 : 0.07; x.lineWidth = i % 5 ? 3 : 7; x.strokeStyle = '#1c1c20'; x.beginPath();
      x.moveTo(c + Math.sin(a) * c * 0.95, c - Math.cos(a) * c * 0.95); x.lineTo(c + Math.sin(a) * c * (0.95 - l), c - Math.cos(a) * c * (0.95 - l)); x.stroke(); }
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.1, R + 0.12, 0.2, 40), std({ color: '#2c3a3a', roughness: 0.45, metalness: 0.4 }));
  rim.rotation.x = Math.PI / 2; rim.castShadow = true; G.add(rim);
  const f = new THREE.Mesh(new THREE.CircleGeometry(R, 40), std({ map: face, roughness: 0.7 })); f.position.z = 0.105; G.add(f);
  const ink = std({ color: '#141418', roughness: 0.5 });
  const hand = (len, wid, z) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wid, len, 0.02), ink); m.position.y = len / 2 - 0.08; p.add(m); p.position.z = z; G.add(p); return p; };
  const hr = hand(R * 0.52, 0.075, 0.125), mn = hand(R * 0.8, 0.05, 0.15);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), ink); hub.rotation.x = Math.PI / 2; hub.position.z = 0.16; G.add(hub);
  // hours as a number (1.9833 = 1:59); the minute hand is given on its own so it can click
  G.set = (hours, minute = (hours % 1) * 60) => { hr.rotation.z = -(hours % 12) * Math.PI / 6; mn.rotation.z = -minute * Math.PI / 30; };
  G.set(1 + 59 / 60);
  return G;
}

// ---- the torch ----
export function torch() {
  const G = new THREE.Group(); G.name = 'wh_torch';
  const body = std({ color: '#23262b', roughness: 0.45, metalness: 0.5 }), grip = std({ color: '#c8a21c', roughness: 0.6 });
  const b = new Batch();
  b.add(body, new THREE.CylinderGeometry(0.12, 0.12, 0.95, 14), 0, 0, 0, 0, Math.PI / 2, 0);
  b.add(grip, new THREE.CylinderGeometry(0.128, 0.128, 0.3, 14), 0, 0, 0.1, 0, Math.PI / 2, 0);
  b.add(body, new THREE.CylinderGeometry(0.2, 0.13, 0.26, 16), 0, 0, -0.58, 0, Math.PI / 2, 0);
  b.done(G);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), std({ color: '#fff6dc', emissive: '#fff0c8', emissiveIntensity: 0 }));
  lens.rotation.y = Math.PI; lens.position.z = -0.715; G.add(lens);
  const spot = new THREE.SpotLight('#fff1d2', 0, 150, 0.36, 0.55, 1.2); spot.position.set(0, 0, -0.7); G.add(spot);
  const tg = new THREE.Object3D(); tg.position.set(0, 0, -10); G.add(tg); spot.target = tg;
  G.spot = spot; G.setOn = (k, I = 900) => { spot.intensity = I * k; lens.material.emissiveIntensity = 3.2 * k; };
  G.tip = () => lens.getWorldPosition(v3());
  return G;
}

// ---- the hut ----
export function watchHut({ deskY = 2.6, seatY = 1.5, footY = 0.9, art = {} } = {}) {
  const G = new THREE.Group(); G.name = 'wh_hut';
  const { x0, x1, z0, z1, h, zg, win, mull, door, deck, sea } = HUT;
  const sill = deskY + 0.25; win.y0 = sill; HUT.deskY = deskY;
  const r = rng(401);
  // surfaces: painted boards inside, weathered siding outside
  const boards = surf('plank', '#6f9087'), wains = surf('plank', '#46625c'), ceil = surf('plank', '#c9c0a8'), floorM = surf('plank', '#6e5138', { roughness: 0.7 });
  const beam = std({ color: '#5a4632', roughness: 0.8 }), trim = std({ color: '#d6cfba', roughness: 0.6 }), rail = std({ color: '#3d5650', roughness: 0.6 });
  const siding = surf('siding', '#7d878b'), tin = surf('corrugated', '#586167', { roughness: 0.55, metalness: 0.3 }), ext = std({ color: '#c9cdc8', roughness: 0.7 });
  const brass = std({ color: '#b58a3a', roughness: 0.35, metalness: 0.75 }), iron = std({ color: '#26282c', roughness: 0.5, metalness: 0.6 });
  const b = new Batch();
  const wallX = (m, zc, th, holes, a0 = x0, a1 = x1, top = h, y0 = 0) => {
    const w = a1 - a0, c = (a0 + a1) / 2;
    for (const q of wallRects(w, top - y0, holes.map((o) => ({ x0: o.x0 - c, x1: o.x1 - c, y0: o.y0 - y0, y1: o.y1 - y0 }))))
      b.box(m, q.x1 - q.x0, q.y1 - q.y0, th, c + (q.x0 + q.x1) / 2, y0 + (q.y0 + q.y1) / 2, zc, { r: 0.015 });
  };
  const wallZ = (m, xc, th, a0 = z0, a1 = z1, top = h, y0 = 0) => b.box(m, th, top - y0, a1 - a0, xc, (top + y0) / 2, (a0 + a1) / 2, { r: 0.015 });
  const WAIN = 2.5, winHole = { x0: win.x0, x1: win.x1, y0: sill, y1: win.y1 }, doorHole = { x0: door.x0, x1: door.x1, y0: 0, y1: door.h };
  // the lining: a dark wainscot, a rail, sea-green boards above
  wallX(wains, z0 - 0.1, 0.2, [winHole], x0, x1, WAIN); wallX(boards, z0 - 0.1, 0.2, [winHole], x0, x1, h, WAIN);
  wallX(wains, z1 + 0.1, 0.2, [doorHole], x0, x1, WAIN); wallX(boards, z1 + 0.1, 0.2, [doorHole], x0, x1, h, WAIN);
  for (const xc of [x0 - 0.1, x1 + 0.1]) { wallZ(wains, xc, 0.2, z0, z1, WAIN); wallZ(boards, xc, 0.2, z0, z1, h, WAIN); }
  // chair rail and skirting, broken at the door and under the window's desk
  b.box(rail, x1 - x0, 0.16, 0.1, 0, WAIN, z0 + 0.05, { r: 0.03 });
  for (const [a, c] of [[x0, door.x0 - 0.28], [door.x1 + 0.28, x1]]) b.box(rail, c - a, 0.16, 0.1, (a + c) / 2, WAIN, z1 - 0.05, { r: 0.03 });
  for (const xc of [x0 + 0.05, x1 - 0.05]) b.box(rail, 0.1, 0.16, z1 - z0, xc, WAIN, (z0 + z1) / 2, { r: 0.03 });
  // floor and ceiling, two beams
  b.box(floorM, x1 - x0 + 0.4, 0.3, z1 - z0 + 0.4, 0, -0.15, (z0 + z1) / 2, { r: 0.01 });
  b.box(ceil, x1 - x0 + 0.4, 0.2, z1 - z0 + 0.4, 0, h + 0.1, (z0 + z1) / 2, { r: 0.01 });
  for (const zc of [z0 + 4, z1 - 4]) b.box(beam, x1 - x0, 0.55, 0.5, 0, h - 0.27, zc, { r: 0.05 });
  // the cladding and the roof
  const T = 0.42, ex0 = x0 - 0.2 - T, ex1 = x1 + 0.2 + T, ez0 = z0 - 0.2 - T, ez1 = z1 + 0.2 + T;
  wallX(siding, z0 - 0.2 - T / 2, T, [winHole], ex0, ex1, h + 0.4, deck); wallX(siding, z1 + 0.2 + T / 2, T, [doorHole], ex0, ex1, h + 0.4, deck);
  for (const xc of [x0 - 0.2 - T / 2, x1 + 0.2 + T / 2]) b.box(siding, T, h + 0.4 - deck, ez1 - ez0, xc, (h + 0.4 + deck) / 2, (ez0 + ez1) / 2, { r: 0.015 });
  for (const [cx, cz] of [[ex0, ez0], [ex1, ez0], [ex0, ez1], [ex1, ez1]]) b.box(ext, 0.5, h + 0.5 - deck, 0.5, cx, (h + 0.5 + deck) / 2, cz, { r: 0.04 });
  { const rw = ex1 - ex0 + 2.4, rd = ez1 - ez0 + 2.6, pitch = 0.16, slope = rd / Math.cos(pitch);   // a tin mono-pitch, high over the sea window
    b.box(tin, rw, 0.22, slope, 0, h + 1.45, (ez0 + ez1) / 2, { r: 0.03, rx: pitch }); b.box(ext, rw - 0.6, 0.5, 0.3, 0, h + 0.35 + Math.sin(pitch) * rd / 2, ez0 - 0.9, { r: 0.04 });
    b.box(siding, ex1 - ex0, 2.3, T, 0, h + 0.4 + 1.15 * 0.5, ez0 + T / 2, { r: 0.015 }); }
  // the window: head, sill, jambs, two mullions and a transom, straddling the glass
  const FW = 0.3, zf = zg;
  b.box(trim, win.x1 - win.x0 + FW * 2, FW, 0.62, 0, win.y1 + FW / 2, zf, { r: 0.04 }); b.box(trim, win.x1 - win.x0 + FW * 2 + 0.3, 0.2, 0.52, 0, sill - 0.1, zf - 0.02, { r: 0.05 });   // a shallow sill: the log lies right up to it
  for (const xc of [win.x0 - FW / 2, win.x1 + FW / 2]) b.box(trim, FW, win.y1 - sill, 0.62, xc, (win.y1 + sill) / 2, zf, { r: 0.04 });
  for (const xc of [-mull, mull]) b.box(trim, 0.2, win.y1 - sill, 0.3, xc, (win.y1 + sill) / 2, zf, { r: 0.04 });
  const TR = 7.45; b.box(trim, win.x1 - win.x0, 0.18, 0.28, 0, TR, zf, { r: 0.04 });
  b.box(ext, win.x1 - win.x0 + 1.1, 0.36, 0.3, 0, win.y1 + 0.42, z0 - 0.2 - T - 0.05, { r: 0.04 }); b.box(ext, win.x1 - win.x0 + 1.1, 0.3, 0.5, 0, sill - 0.2, z0 - 0.2 - T - 0.12, { r: 0.04 });
  // the door frame; the leaf is its own group
  for (const xc of [door.x0 - 0.16, door.x1 + 0.16]) b.box(trim, 0.32, door.h + 0.3, 0.9, xc, (door.h + 0.3) / 2, z1 + 0.25, { r: 0.04 });
  b.box(trim, door.x1 - door.x0 + 0.64, 0.32, 0.9, (door.x0 + door.x1) / 2, door.h + 0.16, z1 + 0.25, { r: 0.04 });
  b.box(beam, door.x1 - door.x0, 0.12, 0.9, (door.x0 + door.x1) / 2, 0.02, z1 + 0.25, { r: 0.03 });
  // the desk: a chart bench the width of the window, drawers at one end
  const deskM = surf('plank', '#8a623c', { roughness: 0.55 }), deskD = std({ color: '#5f4129', roughness: 0.7 });
  const dz0 = z0, dz1 = z0 + 1.5, dx = 5.4;
  b.box(deskM, dx * 2, 0.2, dz1 - dz0 + 0.1, 0, deskY - 0.1, (dz0 + dz1) / 2 + 0.05, { r: 0.05 });
  for (const [a, c] of [[-dx + 0.15, -1.7], [1.7, dx - 0.15]]) b.box(deskD, c - a, 0.5, 0.14, (a + c) / 2, deskY - 0.45, dz1 - 0.12, { r: 0.03 });   // no apron where his knees go
  for (const sx of [-1, 1]) b.box(deskD, 0.22, deskY - 0.2, 0.22, sx * (dx - 0.25), (deskY - 0.2) / 2, dz1 - 0.2, { r: 0.04 });
  b.box(deskD, 1.9, deskY - 0.25, 1.36, -dx + 1.05, (deskY - 0.25) / 2, (dz0 + dz1) / 2, { r: 0.04 });
  for (let i = 0; i < 3; i++) { const y = 0.42 + i * (deskY - 0.5) / 3; b.box(deskM, 1.6, (deskY - 0.6) / 3 - 0.08, 0.08, -dx + 1.05, y + 0.1, dz1 + 0.02, { r: 0.02 }); b.box(brass, 0.4, 0.06, 0.08, -dx + 1.05, y + 0.12, dz1 + 0.08, { r: 0.02 }); }
  // things a watch keeps: a radio, a mug, binoculars, pencils, a tide table, a shelf of flares and tins, a coat, a ring, keys
  const radio = std({ color: '#3a4a44', roughness: 0.6 }), dial = std({ color: '#f2d27a', emissive: '#f0b040', emissiveIntensity: 0.9 });
  b.box(radio, 1.5, 0.95, 0.75, -3.5, deskY + 0.48, z0 + 0.6, { r: 0.07 }); b.box(dial, 0.62, 0.3, 0.03, -3.75, deskY + 0.62, z0 + 0.985, { r: 0.01 });
  b.cyl(iron, 0.09, 0.09, 0.05, -3.05, deskY + 0.62, z0 + 0.99, { rx: Math.PI / 2 }); b.cyl(iron, 0.07, 0.07, 0.05, -3.05, deskY + 0.34, z0 + 0.99, { rx: Math.PI / 2 });
  b.cyl(iron, 0.012, 0.012, 1.5, -2.86, deskY + 1.6, z0 + 0.45, { rz: -0.18 });
  const enamel = std({ color: '#e9e6dc', roughness: 0.35 }), navy = std({ color: '#1e3050', roughness: 0.5 });
  b.cyl(enamel, 0.2, 0.18, 0.34, -2.05, deskY + 0.17, z0 + 1.0, { seg: 18 }); b.cyl(navy, 0.205, 0.205, 0.04, -2.05, deskY + 0.33, z0 + 1.0, { seg: 18 });
  b.cyl(iron, 0.17, 0.2, 0.5, 4.45, deskY + 0.16, z0 + 0.42, { rz: Math.PI / 2 }); b.cyl(iron, 0.17, 0.2, 0.5, 4.45, deskY + 0.16, z0 + 0.8, { rz: Math.PI / 2 }); b.box(iron, 0.2, 0.12, 0.3, 4.45, deskY + 0.2, z0 + 0.61, { r: 0.03 });
  b.cyl(std({ color: '#a23a2e', roughness: 0.5 }), 0.16, 0.16, 0.4, 5.0, deskY + 0.2, z0 + 1.25, { seg: 14 });
  for (let i = 0; i < 5; i++) b.cyl(std({ color: ['#d9b23a', '#2f6f4a', '#b33a2a', '#d9b23a', '#3a4a8a'][i] }), 0.022, 0.022, 0.5, 5.0 + (r() - 0.5) * 0.16, deskY + 0.42, z0 + 1.25 + (r() - 0.5) * 0.16, { rz: (r() - 0.5) * 0.3, rx: (r() - 0.5) * 0.3, seg: 6 });
  // west wall: a shelf, a coat on a hook, a life ring; east wall: a key board, a tide chart
  b.box(deskM, 0.9, 0.12, 4.2, x0 + 0.45, 6.2, 1.5, { r: 0.03 }); for (const zc of [-0.3, 3.3]) b.box(iron, 0.7, 0.5, 0.08, x0 + 0.4, 5.9, zc, { r: 0.02 });
  const tins = ['#b33a2a', '#d9b23a', '#3d6a8a', '#e9e6dc', '#2f6f4a', '#b33a2a'];
  for (let i = 0; i < 6; i++) b.cyl(std({ color: tins[i], roughness: 0.45, metalness: 0.2 }), 0.2 + r() * 0.07, 0.2 + r() * 0.07, 0.5 + r() * 0.3, x0 + 0.5, 6.55 + r() * 0.1, -0.1 + i * 0.6, { seg: 12 });
  b.box(std({ color: '#c4502c', roughness: 0.6 }), 0.55, 0.42, 0.95, x0 + 0.5, 6.47, 3.7, { r: 0.04 });
  const coat = std({ color: '#d0a62a', roughness: 0.75 });   // an oilskin on its hook
  b.box(iron, 0.3, 0.1, 0.1, x0 + 0.15, 7.0, 5.2, { r: 0.02 }); b.box(coat, 0.42, 3.6, 1.7, x0 + 0.3, 5.1, 5.2, { r: 0.18 }); b.box(coat, 0.46, 0.7, 1.1, x0 + 0.34, 7.0, 5.2, { r: 0.2 });
  for (const sz of [-1, 1]) b.box(coat, 0.4, 2.6, 0.55, x0 + 0.34, 5.3, 5.2 + sz * 1.05, { r: 0.16, rx: sz * 0.07 });
  const ringM = std({ color: '#e2572c', roughness: 0.6 });
  { const t = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.24, 10, 28), ringM); t.rotation.y = Math.PI / 2; t.position.set(x1 - 0.3, 6.6, 3.2); t.castShadow = true; G.add(t);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 6, 12), std({ color: '#f1ede2' })); const a = i * Math.PI / 2 + Math.PI / 4; s.position.set(x1 - 0.3, 6.6 + Math.sin(a), 3.2 + Math.cos(a)); s.rotation.set(a, 0, Math.PI / 2); G.add(s); } }
  b.box(deskD, 0.1, 1.2, 2.2, x1 - 0.06, 5.0, -1.6, { r: 0.03 });
  for (let i = 0; i < 5; i++) { b.cyl(brass, 0.03, 0.03, 0.16, x1 - 0.16, 5.35, -2.4 + i * 0.4, { rz: Math.PI / 2, seg: 6 }); if (i !== 2) b.box(brass, 0.03, 0.42, 0.14, x1 - 0.2, 5.08, -2.4 + i * 0.4, { r: 0.01 }); }
  b.done(G);

  // ---- the door leaf: boards, ledges and a brace, a lift latch; it opens out onto the pier ----
  const leaf = new THREE.Group(); leaf.position.set(door.x0, 0, z1 + 0.3); G.add(leaf);
  { const lb = new Batch(), green = surf('plank', '#2d4a44', { roughness: 0.6 }), dw = door.x1 - door.x0 - 0.06;
    lb.box(green, dw, door.h - 0.08, 0.2, dw / 2 + 0.03, door.h / 2, 0, { r: 0.02 });
    for (const y of [0.9, door.h / 2, door.h - 0.9]) lb.box(std({ color: '#243d38', roughness: 0.6 }), dw - 0.2, 0.5, 0.09, dw / 2 + 0.03, y, -0.14, { r: 0.03 });
    for (const y of [1.3, door.h - 1.3]) lb.box(iron, 0.9, 0.16, 0.06, 0.5, y, -0.12, { r: 0.02 });
    lb.box(brass, 0.16, 0.5, 0.05, dw - 0.35, 3.75, -0.12, { r: 0.02 });
    lb.done(leaf); }
  const latch = new THREE.Group(); latch.position.set(door.x1 - door.x0 - 0.75, 3.75, -0.2); leaf.add(latch);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.11, 0.05), brass); m.position.x = 0.36; m.castShadow = true; latch.add(m);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), brass); k.position.set(-0.02, 0, -0.06); latch.add(k); }
  { const keep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.1), brass); keep.position.set(door.x1 + 0.02, 3.75, z1 + 0.06); G.add(keep); }
  const doorApi = { leaf, latchG: latch, w: door.x1 - door.x0,
    open(a) { leaf.rotation.y = -a; },                       // radians, swinging out toward +z
    jolt(k) { leaf.position.z = z1 + 0.3 - 0.035 * k; },     // a rap from outside drives the leaf in against its stop
    latch(k) { latch.rotation.z = 0.5 * k; },
    handle() { return latch.getWorldPosition(v3()); } };
  G.door = doorApi;

  // ---- the note, taped beside the door; the clock over it ----
  const note = flat(1.9, 1.9 * 1320 / 1024, noteTex(), { roughness: 0.85 }); note.rotation.y = Math.PI; note.position.set(-1.25, 4.85, z1 - 0.012); note.rotation.z = 0.02; G.add(note);
  for (const [tx, ty, rz] of [[-0.95, 1.19, 0.5], [0.95, 1.2, -0.45], [-0.93, -1.2, -0.5], [0.94, -1.17, 0.4]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), tapeMat()); t.position.set(tx, ty, 0.004); t.rotation.z = rz; note.add(t); }
  G.note = note; G.noteAt = v3(-1.25, 4.85, z1 - 0.012); G.noteH = 1.9 * 1320 / 1024;
  const clock = wallClock(); clock.rotation.y = Math.PI; clock.position.set((door.x0 + door.x1) / 2, door.h + 1.45, z1 - 0.1); G.add(clock); G.clock = clock;
  // easter eggs: the two song covers pinned on the east wall, a TOY FAN TV sticker on the radio's side of the desk
  if (art.llama && art.song) {
    for (const [tex, zc, rz] of [[art.llama, 1.5, 0.03], [art.song, 3.3, -0.025]]) { const p = flat(1.35, 1.35, tex); p.rotation.y = -Math.PI / 2; p.position.set(x1 - 0.012, 4.3, zc); p.rotation.z = rz; G.add(p);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std({ color: '#c0392b' })); pin.position.set(x1 - 0.04, 4.9, zc); G.add(pin); }
  }
  { const st = flat(0.95, 0.3, canvasTex(512, 160, (x, w, hh) => { x.fillStyle = '#f4f1e6'; x.fillRect(0, 0, w, hh); x.fillStyle = '#c0392b'; x.fillRect(0, 0, w, 16); x.fillRect(0, hh - 16, w, 16);
      x.fillStyle = '#1c1c20'; x.font = '900 86px ITTInter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TOY FAN TV', w / 2, hh / 2 + 4); }));
    st.position.set(-3.5, deskY + 0.2, z0 + 0.981); st.rotation.z = -0.04; G.add(st); }
  // a tide table on the east wall by the keys
  { const tt = flat(1.5, 2.0, canvasTex(384, 512, (x, w, hh) => { const q = rng(8); paper(x, w, hh, q, '#e9e2cc'); x.fillStyle = '#243a5a'; x.fillRect(0, 0, w, 62); x.fillStyle = '#efe7d2'; x.font = '900 34px ITTInter, sans-serif'; x.fillText('TIDES', 20, 44);
      x.strokeStyle = '#243a5a'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 96 + i * 46; x.beginPath(); x.moveTo(16, y); x.lineTo(w - 16, y); x.stroke(); scribbleRow(x, q, y - 14, 24, 120, '#243a5a'); scribbleRow(x, q, y - 14, 170, 350, '#243a5a'); }
      x.lineWidth = 4; x.strokeStyle = '#b33a2a'; x.beginPath(); for (let i = 0; i <= 40; i++) { const px = 16 + i * (w - 32) / 40, py = 470 - 22 * Math.sin(i * 0.5); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }));
    tt.rotation.y = -Math.PI / 2; tt.position.set(x1 - 0.012, 4.7, -3.6); G.add(tt); }

  // a small frosted light by the door: a yellow square from the pier, a dull one from inside
  { const wb = new Batch(), wx = -4.75, wy = 5.3, ww = 1.7, wh = 2.1;
    for (const [zc, m] of [[z1 - 0.02, trim], [ez1 + 0.02, ext]]) { wb.box(m, ww + 0.36, 0.18, 0.12, wx, wy + wh / 2 + 0.09, zc, { r: 0.03 }); wb.box(m, ww + 0.36, 0.18, 0.12, wx, wy - wh / 2 - 0.09, zc, { r: 0.03 });
      for (const sx of [-1, 1]) wb.box(m, 0.18, wh, 0.12, wx + sx * (ww / 2 + 0.09), wy, zc, { r: 0.03 }); wb.box(m, 0.1, wh, 0.1, wx, wy, zc, { r: 0.02 }); wb.box(m, ww, 0.1, 0.1, wx, wy, zc, { r: 0.02 }); }
    wb.done(G);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), std({ color: '#1a2233', roughness: 0.35, emissive: '#20304e', emissiveIntensity: 0.5 })); inside.rotation.y = Math.PI; inside.position.set(wx, wy, z1 - 0.008); G.add(inside);
    const lit = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), std({ color: '#ffd98a', roughness: 0.6, emissive: '#ffc462', emissiveIntensity: 1.5 })); lit.position.set(wx, wy, ez1 + 0.008); G.add(lit); G.litWindow = lit; }

  // ---- props with a life of their own ----
  const book = logbook(); book.position.set(0.05, deskY, z0 + 0.87); G.add(book); G.book = book;
  const lamp = deskLamp(); lamp.position.set(1.9, deskY, z0 + 0.85); lamp.rotation.y = -0.4; lamp.scale.setScalar(1.35); G.add(lamp); G.lamp = lamp;
  const st = stool(seatY, footY); st.position.set(0, 0, z0 + 2.17); G.add(st); G.stool = st;
  G.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; if (o.userData.noShadow) o.castShadow = false; } });

  // ---- outside: the pier head, the pier, what is left on it ----
  const E = new THREE.Group(); E.name = 'wh_outside'; G.add(E);
  const secW = 4 * S, secD = 3 * S, yb = sea;      // the deck sections: 4 x 3 m, their feet in the water
  const head = [];
  for (const ix of [-0.5, 0.5]) for (const iz of [-0.5, 0.5]) head.push({ x: ix * secW, y: yb, z: (z0 + z1) / 2 + iz * secD });
  const run = []; for (let i = 0; i < HUT.pierLen; i++) run.push({ x: 2.4, y: yb, z: (z0 + z1) / 2 + secD + secW / 2 + i * secW, ry: Math.PI / 2 });
  pfMany('pier-deck-section-7047d7', [...head, ...run], E);
  const pz0 = (z0 + z1) / 2 + secD, px0 = 2.4 - secD / 2, px1 = 2.4 + secD / 2;
  // a rail down the pier's seaward side and round the head: posts and two lines of rope
  { const rb = new Batch(), post = std({ color: '#5b4a39', roughness: 0.85 }), rope = std({ color: '#b9a57a', roughness: 0.9 });
    const posts = []; for (let i = 0; i <= HUT.pierLen * 2; i++) posts.push([px0 + 0.25, pz0 + 0.4 + i * secW / 2]);
    for (const [px, pz] of posts) { rb.box(post, 0.34, 3.5, 0.34, px, deck + 1.75, pz, { r: 0.06 }); rb.box(post, 0.44, 0.12, 0.44, px, deck + 3.52, pz, { r: 0.04 }); }
    for (const y of [deck + 1.7, deck + 3.1]) rb.box(rope, 0.09, 0.09, posts[posts.length - 1][1] - posts[0][1], px0 + 0.25, y, (posts[0][1] + posts[posts.length - 1][1]) / 2, { r: 0.04 });
    const hx = secW - 0.3, hz0 = (z0 + z1) / 2 - secD + 0.3, hz1 = pz0 - 0.3;
    const ring = [[-hx, hz0], [0, hz0], [hx, hz0], [hx, (hz0 + hz1) / 2], [hx, hz1], [px1 + 0.3, hz1], [-hx, hz1], [-hx, (hz0 + hz1) / 2]];
    for (const [px, pz] of ring) { rb.box(post, 0.34, 3.5, 0.34, px, deck + 1.75, pz, { r: 0.06 }); rb.box(post, 0.44, 0.12, 0.44, px, deck + 3.52, pz, { r: 0.04 }); }
    for (const y of [deck + 1.7, deck + 3.1]) { rb.box(rope, hx * 2, 0.09, 0.09, 0, y, hz0, { r: 0.04 }); for (const sx of [-1, 1]) rb.box(rope, 0.09, 0.09, hz1 - hz0, sx * hx, y, (hz0 + hz1) / 2, { r: 0.04 });
      rb.box(rope, hx - px1 - 0.3, 0.09, 0.09, (hx + px1 + 0.3) / 2, y, hz1, { r: 0.04 }); rb.box(rope, px0 + hx - 0.2, 0.09, 0.09, (px0 - hx) / 2 + 0.1, y, hz1, { r: 0.04 }); }
    rb.done(E); }
  // lanterns down the pier, further and further apart from the door's eye
  const lanterns = [];
  for (const [i, pz] of [pz0 + 8, pz0 + 30, pz0 + 104, pz0 + 160].entries()) { const L = pf('dock-lantern-post-5e58a4', { x: px1 - 0.5, y: deck + 0.86 * S, z: pz, ry: -Math.PI / 2, parent: E }); lanterns.push(L);
    L.traverse((o) => { if (o.isMesh && /^lantern/.test(o.parent?.name || '')) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ff9a3a'); o.material.emissiveIntensity = 0.35; } }); }
  pf('mooring-post-2b83a4', { x: px0 + 0.9, y: deck, z: pz0 + 20, parent: E }); pf('mooring-post-2b83a4', { x: px1 - 0.9, y: deck, z: pz0 + 66, ry: 1.2, parent: E });
  pf('rope-coil-776dcc', { x: px0 + 1.6, y: deck, z: pz0 + 5.5, ry: 0.7, parent: E });
  pf('lobster-pot-stack-d870f0', { x: -8.6, y: deck + 0.21 * S, z: pz0 - 3.2, ry: 0.4, parent: E }); pf('lobster-pot-stack-d870f0', { x: -10.6, y: deck + 0.21 * S, z: pz0 - 6.4, ry: 1.9, parent: E });
  pf('barrel-aadc94', { x: 9.6, y: deck, z: z1 + 1.9, ry: 0.5, parent: E }); pf('wooden-crate-e46521', { x: 9.4, y: deck, z: z1 - 2.2, ry: 0.2, parent: E }); pf('fish-crate-3c3f7b', { x: 9.4, y: deck + 0.6 * S, z: z1 - 2.2, ry: 0.5, parent: E });
  pf('lifebuoy-on-a-post-57421b', { x: -5.6, y: deck + 0.42 * S, z: pz0 - 1.3, ry: Math.PI, parent: E });
  // a bulkhead lamp over the door, outside
  { const lb = new Batch(); lb.box(iron, 0.5, 0.2, 0.5, (door.x0 + door.x1) / 2, door.h + 1.25, ez1 + 0.3, { r: 0.04 }); lb.done(E);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), std({ color: '#ffe2a6', emissive: '#ffbf66', emissiveIntensity: 1.6 })); gl.position.set((door.x0 + door.x1) / 2, door.h + 0.98, ez1 + 0.3); gl.scale.y = 0.8; E.add(gl); G.porchGlow = gl; }
  E.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
  G.outside = E; G.lanterns = lanterns; G.pier = { x0: px0, x1: px1, z0: pz0, len: HUT.pierLen * secW };
  G.sill = sill; G.deskY = deskY; G.deskZ = [dz0, dz1 + 0.1];
  return G;
}
