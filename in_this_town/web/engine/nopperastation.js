// Ghost Stories 01 (ep601, The Woman With No Face): a small suburban Japanese station at night, and the last train.
//
//   await loadPF(NS_PF);                                  // the Polyfork houses and poles behind the fences (shadowtown.js loadPF)
//   const st = station(scene, { art });                   // platform, canopy, tubes, office, tracks, the streets either side
//   const tr = commuterTrain();  scene.add(tr);  tr.position.set(x, 0, NS.trackZ);   // three stainless cars, the cab at +x
//
// Frame: the track runs along x. The platform's edge is z = 0, its top y = 0, its back fence z = NS.backZ; the track centre is
// z = NS.trackZ (rail tops at y = NS.railY). Units are the series' studs (S = 3.4 a metre). The ticket office stands on the platform
// at its +x end with its window facing -x. The train's dark windows are mirrors at night; one of them is a nightGlass pane
// (engine/nightglass.js), placed by the director where the train stops.
import * as THREE from 'three';
import { v3, rng, clamp } from './core.js';
import { Batch, surf, paint } from './kit.js';
import { canvasTex } from './props.js';
import { pf, S as PFS } from './shadowtown.js';

export const NS = { x0: -84, x1: 62, backZ: 24, trackZ: -6.2, railY: -3.3, bedY: -3.75, gauge: 3.6,
  canopy: { x0: -84, x1: 36, y: 14.2, z0: 1.2, z1: 23.5, cols: [-72, -56, -40, -24, -8, 8, 24], colZ: 13.5 },
  office: { x0: 38, x1: 56, z0: 7, z1: 23, h: 11.5, win: { z0: 11.6, z1: 16.6, y0: 3.5, y1: 7.3 } },
  car: { len: 64, w: 9.6, floor: 0.35, bot: -1.7, roof: 11.0, win: [3.7, 7.5], doors: [-24, -8, 8, 24], doorW: 4.6 } };
export const NS_PF = ['machiya-townhouse-8ef64e', 'two-storey-shophouse-183790', 'wide-shophouse-089f20', 'utility-pole-574130'];
const JP = '"Yu Gothic", "YuGothic", Meiryo, "MS Gothic", sans-serif';
const std = (o) => new THREE.MeshStandardMaterial(o);
const rep = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// ---- surfaces ----
function tactileTex() {   // the yellow warning strip: raised dots
  return rep(canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e8b21c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = 26 + i * 51, y = 26 + j * 51; g.fillStyle = 'rgba(120,80,0,0.45)'; g.beginPath(); g.arc(x + 2, y + 3, 15, 0, 7); g.fill(); g.fillStyle = '#f6c92e'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  }));
}
function chainLink() {
  return rep(canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(150,160,165,1)'; g.lineWidth = 5;
    for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64 + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k * 64 + 128, 0); g.lineTo(k * 64, 128); g.stroke(); }
  }));
}
function ribbed() {   // stainless car sides: vertical corrugations
  const t = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); gr.addColorStop(0, '#9aa0a8'); gr.addColorStop(0.45, '#eef1f4'); gr.addColorStop(1, '#a3a9b1'); g.fillStyle = gr; g.fillRect(i * 16, 0, 16, h); } });
  return rep(t, 8, 1);
}

// ---- signs (canvas text; the station is Kagenomori, "shadow forest": invented) ----
function nameBoard() {
  return canvasTex(1536, 512, (g, w, h) => {
    g.fillStyle = '#f7f8f6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e4fa0'; g.fillRect(0, h * 0.66, w, h * 0.12);
    g.fillStyle = '#16181c'; g.textAlign = 'center'; g.font = `700 170px ${JP}`; g.fillText('影ノ森', w / 2, 200);
    g.font = '700 64px ITTInter, Arial'; g.fillText('KAGENOMORI', w / 2, 290);
    g.font = `600 48px ${JP}`; g.textAlign = 'left'; g.fillStyle = '#f7f8f6'; g.fillText('← つきみ', 40, h * 0.745); g.textAlign = 'right'; g.fillText('よみじ →', w - 40, h * 0.745);
    g.fillStyle = '#3a3d44'; g.font = '500 40px ITTInter, Arial'; g.textAlign = 'left'; g.fillText('Tsukimi', 60, h * 0.9); g.textAlign = 'right'; g.fillText('Yomiji', w - 60, h * 0.9);
  });
}
function hangSign() {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#20242c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = `700 92px ${JP}`; g.textAlign = 'left'; g.fillText('1', 40, 160);
    g.font = `600 52px ${JP}`; g.fillText('番線', 110, 150); g.font = `700 88px ${JP}`; g.fillText('影ノ森 方面', 300, 150);
    g.fillStyle = '#9fd0ff'; g.font = '600 42px ITTInter, Arial'; g.fillText('Platform 1   for Kagenomori', 300, 220);
  });
}
// the departure board: amber LEDs on black. Line two says the last train.
function ledTex() {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
    const dots = (txt, x, y, col, size) => { g.fillStyle = col; g.font = `700 ${size}px ${JP}`; g.fillText(txt, x, y); };
    g.textAlign = 'left';
    dots('普通', 30, 100, '#ff9a1f', 64); dots('影ノ森', 220, 100, '#ffb53a', 64); dots('23:58', 620, 100, '#ffb53a', 64); dots('終電', 850, 100, '#ff3b2a', 64);
    dots('LOCAL   KAGENOMORI   23:58   LAST', 30, 200, '#ff9a1f', 46);
    // the LED grid: dark lines over everything
    g.fillStyle = 'rgba(0,0,0,0.55)'; for (let i = 0; i < w; i += 6) g.fillRect(i, 0, 2, h); for (let j = 0; j < h; j += 6) g.fillRect(0, j, w, 2);
  });
}
function officeSign() {
  return canvasTex(1024, 192, (g, w, h) => {
    g.fillStyle = '#e8ecef'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4fa0'; g.fillRect(0, 0, 26, h);
    g.fillStyle = '#16181c'; g.textAlign = 'center'; g.font = `700 92px ${JP}`; g.fillText('駅務室  きっぷうりば', w / 2 + 10, 110);
    g.font = '600 40px ITTInter, Arial'; g.fillStyle = '#3a3d44'; g.fillText('STATION OFFICE  ·  TICKETS', w / 2 + 10, 168);
  });
}
function poster(lines, bg, fg, sub) {
  return canvasTex(400, 560, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center';
    lines.forEach((l, i) => { g.font = `800 ${l.length > 6 ? 54 : 74}px ${JP}`; g.fillText(l, w / 2, 170 + i * 92); });
    if (sub) { g.globalAlpha = 0.85; g.font = '700 30px ITTInter, Arial'; g.fillText(sub, w / 2, h - 60); }
  });
}

// ---- a fluorescent tube in a steel reflector, hanging from the canopy: .level(k) ----
function tube(len = 4.2) {
  const g = new THREE.Group(), b = new Batch(), steel = paint('#cfd3d6', { metalness: 0.5, roughness: 0.4 });
  b.box(steel, len + 0.3, 0.22, 0.75, 0, 0.18, 0, { r: 0.05 }); b.box(paint('#9da3a8', { metalness: 0.4 }), 0.08, 1.1, 0.08, -len * 0.35, 0.8, 0, { r: 0.02 }); b.box(paint('#9da3a8', { metalness: 0.4 }), 0.08, 1.1, 0.08, len * 0.35, 0.8, 0, { r: 0.02 });
  b.done(g);
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, len, 10), m); t.rotation.z = Math.PI / 2; t.position.y = -0.02; t.userData.noAO = true; g.add(t);
  g.tint = new THREE.Color('#e9f6ff'); g.mat = m; g.level = (k) => { m.color.copy(g.tint).multiplyScalar(0.15 + 2.4 * k); };
  g.level(1); return g;
}

// ---- the station ----
export function station(scene, o = {}) {
  const G = new THREE.Group(); G.name = 'ns_station'; scene.add(G);
  const { x0, x1, backZ, trackZ, railY, bedY, canopy: C, office: O } = NS, r = rng(601);
  const conc = surf('concrete', '#b9b8b2'), concD = surf('concrete', '#8d8c87'), coping = paint('#d9d7cf', { roughness: 0.7 });
  const cream = paint('#e9e3d2', { roughness: 0.6 }), green = paint('#2f6b55', { roughness: 0.5 }), steel = paint('#5d646b', { metalness: 0.6, roughness: 0.45 });
  const b = new Batch();
  // the platform: slab, its face to the track, the coping, the white line, the tactile strip
  b.box(conc, x1 - x0, 3.75, backZ + 1, (x0 + x1) / 2, -1.875, backZ / 2 - 0.5, { r: 0.05 });
  b.box(coping, x1 - x0, 0.2, 1.5, (x0 + x1) / 2, 0.02, 0.75, { r: 0.04 });
  b.box(paint('#f4f4f0'), x1 - x0, 0.03, 0.2, (x0 + x1) / 2, 0.13, 1.8, { r: 0.01 });
  b.box(concD, x1 - x0, 0.6, 0.6, (x0 + x1) / 2, -0.4, -0.15, { r: 0.08 });   // the overhang lip
  // the track bed: ballast, sleepers, rails; and a retaining wall on the far side
  b.box(surf('cobble', '#6f6a63'), x1 - x0 + 520, 0.8, 16, (x0 + x1) / 2, bedY - 0.4, trackZ, { r: 0.2 });
  b.box(concD, x1 - x0 + 520, 4.6, 1.2, (x0 + x1) / 2, bedY + 1.5, trackZ - 8.6, { r: 0.1 });
  b.done(G);
  { const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.42, 7.4), paint('#5b5650', { roughness: 0.9 }), 300), M = new THREE.Matrix4();
    for (let i = 0; i < 300; i++) { M.makeTranslation(x0 - 260 + i * 2.0, bedY + 0.1, trackZ); sl.setMatrixAt(i, M); } sl.receiveShadow = true; G.add(sl);
    const rail = paint('#9a9ea3', { metalness: 0.85, roughness: 0.3 }), rb = new Batch();
    for (const s of [-1, 1]) { rb.box(rail, x1 - x0 + 520, 0.45, 0.28, (x0 + x1) / 2, railY - 0.22, trackZ + s * NS.gauge / 2, { r: 0.03 }); }
    rb.done(G); }
  // the tactile strip
  { const t = tactileTex(); t.repeat.set((x1 - x0) / 1.2, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1.2), std({ map: t, roughness: 0.6 }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.035, 2.9); m.receiveShadow = true; G.add(m); }
  // the back: a low wall and a chain-link fence over it
  { const fb = new Batch(); fb.box(concD, x1 - x0, 2.6, 0.7, (x0 + x1) / 2, 1.3, backZ, { r: 0.05 });
    for (let x = x0; x <= x1; x += 8) fb.box(steel, 0.18, 7.6, 0.18, x, 3.8, backZ, { r: 0.03 });
    fb.box(steel, x1 - x0, 0.14, 0.14, (x0 + x1) / 2, 7.55, backZ, { r: 0.03 }); fb.done(G);
    const t = chainLink(); t.repeat.set((x1 - x0) / 1.4, 5.0 / 1.4); const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 5), std({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.5 }));
    m.position.set((x0 + x1) / 2, 5.1, backZ); G.add(m); }
  // the canopy: columns, beams, a pitched sheet roof with a gutter, the tubes under it
  { const cb = new Batch(), roofM = surf('corrugated', '#7f8a8f', { metalness: 0.4, roughness: 0.5 });
    for (const x of C.cols) { cb.box(cream, 0.7, C.y, 0.7, x, C.y / 2, C.colZ, { r: 0.08 }); cb.box(green, 1.0, 0.5, 1.0, x, 0.25, C.colZ, { r: 0.06 });
      cb.box(cream, 0.5, 0.6, C.z1 - C.z0, x, C.y - 0.2, (C.z0 + C.z1) / 2, { r: 0.05 }); }
    cb.box(cream, C.x1 - C.x0, 0.7, 0.6, (C.x0 + C.x1) / 2, C.y - 0.35, C.colZ, { r: 0.05 });
    cb.box(roofM, C.x1 - C.x0, 0.25, (C.z1 - C.z0) / 2 + 0.4, (C.x0 + C.x1) / 2, C.y + 0.75, C.z0 + (C.z1 - C.z0) / 4, { r: 0.04, rx: 0.08 });
    cb.box(roofM, C.x1 - C.x0, 0.25, (C.z1 - C.z0) / 2 + 0.4, (C.x0 + C.x1) / 2, C.y + 0.75, C.z1 - (C.z1 - C.z0) / 4, { r: 0.04, rx: -0.08 });
    cb.box(green, C.x1 - C.x0, 0.55, 0.45, (C.x0 + C.x1) / 2, C.y + 0.05, C.z0 - 0.1, { r: 0.06 });   // the fascia over the edge
    cb.done(G); }
  // tubes: two rows; the one over the woman's place (x -24) is the one that flickers
  G.tubes = [];
  for (let x = C.x0 + 6; x < C.x1 - 2; x += 8) for (const z of [5.2, 18.5]) { const t = tube(); t.position.set(x, C.y - 1.35, z); G.add(t); G.tubes.push(t); t.userData.x = x; t.userData.z = z; }
  G.flicker = G.tubes.find((t) => Math.abs(t.userData.x - -24) < 3 && t.userData.z < 10);
  // seats against the back wall, the vending machine, the clock, signs
  { const sb = new Batch(), seat = paint('#c9562f', { roughness: 0.45 }), seatB = paint('#2f5a8c', { roughness: 0.45 });
    for (const [xa, n, m] of [[-46, 5, seat], [6, 5, seatB]]) { for (let i = 0; i < n; i++) { const x = xa + i * 2.0; sb.box(m, 1.75, 0.3, 1.6, x, 1.75, backZ - 2.2, { r: 0.12 }); sb.box(m, 1.75, 1.7, 0.28, x, 2.7, backZ - 1.3, { r: 0.1, rx: -0.12 }); }
      sb.box(steel, n * 2.0, 0.18, 0.3, xa + n - 1, 1.45, backZ - 2.2, { r: 0.04 }); for (const dx of [0.2, n * 2 - 2.2]) sb.box(steel, 0.18, 1.5, 0.18, xa + dx, 0.75, backZ - 2.2, { r: 0.03 }); }
    sb.done(G); }
  // the name board facing the track, at the back
  { const nb = new Batch(); for (const dx of [-6.4, 6.4]) nb.box(steel, 0.3, 9.2, 0.3, -8 + dx, 4.6, backZ - 1.0, { r: 0.05 }); nb.box(paint('#d7dadd', { metalness: 0.3 }), 13.4, 4.7, 0.3, -8, 7.0, backZ - 1.1, { r: 0.06 }); nb.done(G);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 4.33), std({ map: nameBoard(), roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.12 })); m.position.set(-8, 7.0, backZ - 1.27); m.rotation.y = Math.PI; G.add(m);
    G.nameBoard = m; }
  // a hanging platform sign and the departure board, both under the canopy, across the platform (seen from along it)
  { const hs = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), std({ map: hangSign(), roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.35, side: THREE.DoubleSide })); hs.position.set(4, 10.6, 9); hs.rotation.y = Math.PI / 2; G.add(hs);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: ledTex(), side: THREE.DoubleSide })); led.position.set(-10, 10.4, 9); led.rotation.y = Math.PI / 2; led.userData.noAO = true; G.add(led);
    const hb = new Batch(); for (const [x, w, h] of [[4, 8.3, 2.3], [-10, 6.8, 2.0]]) { hb.box(paint('#2a2d33', { metalness: 0.4 }), 0.25, h, w, x, h === 2.3 ? 10.6 : 10.4, 9, { r: 0.04 }); for (const dz of [-w / 3, w / 3]) hb.box(steel, 0.08, 2.4, 0.08, x, C.y - 1.3, 9 + dz, { r: 0.02 }); } hb.done(G);
    G.led = led; }
  // a clock on the column by the woman's place
  { const face = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f4f4ef'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#1b1c20'; g.lineWidth = 8; g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = '#1b1c20'; g.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 10, 8, 20); }
      const hand = (a, l, wd) => { g.save(); g.translate(128, 128); g.rotate(a); g.fillRect(-wd / 2, -l, wd, l + 14); g.restore(); };
      hand((11 + 58 / 60) / 12 * Math.PI * 2, 62, 10); hand(58 / 60 * Math.PI * 2, 96, 7); });
    for (const ry of [Math.PI / 2, -Math.PI / 2]) { const c = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), std({ map: face, roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.2 })); c.position.set(-40 + (ry > 0 ? 0.5 : -0.5), 10.3, C.colZ); c.rotation.y = ry; G.add(c); }
    const cb = new Batch(); cb.cyl(paint('#2a2d33', { metalness: 0.5 }), 1.25, 1.25, 0.9, -40, 10.3, C.colZ, { rz: Math.PI / 2, seg: 32 }); cb.done(G); }
  // posters on the back fence: the user's two song covers and a TOY FAN TV card among made-up local notices (small, in the background)
  { const card = (tex, w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.6 })); m.position.set(x, y, backZ - 0.4); m.rotation.y = Math.PI; m.receiveShadow = true; G.add(m); return m; };
    const pb = new Batch(); pb.box(paint('#3b3e44', { metalness: 0.3 }), 13.2, 4.0, 0.25, -31, 4.6, backZ - 0.25, { r: 0.05 }); pb.done(G);
    card(poster(['夏祭り', '7/20'], '#183a6b', '#ffe6a8', 'SUMMER FESTIVAL'), 2.3, 3.2, -35.6, 4.6);
    if (o.art) { card(o.art.llama, 2.6, 2.6, -32.6, 4.7); card(o.art.song, 2.5, 2.7, -29.6, 4.7); }
    card(poster(['TOY', 'FAN TV'], '#f6efd9', '#c8342a', 'NEW VIDEOS EVERY WEEK'), 2.3, 3.2, -26.6, 4.6); }
  // the ticket office: cream walls, a blue band, the window to the platform, a lit room
  G.office = office(G, { cream, green, steel });
  // outside the fences: lanes, Polyfork houses with lit windows, poles and wires, a level crossing far down the line
  streets(G, r);
  G.crossing = crossing(G, -210);
  G.update = (t) => { G.crossing.set(t); };
  return G;
}

function office(G, M) {
  const { x0, x1, z0, z1, h, win: W } = NS.office, g = new THREE.Group(); G.add(g);
  const wall = surf('stucco', '#e6e0cf'), band = paint('#1e4fa0', { roughness: 0.5 }), dark = paint('#2b2e33', { metalness: 0.3, roughness: 0.5 }), wood = surf('plank', '#a07a52');
  const b = new Batch(), t = 0.5;
  // the front wall (x = x0) with the window cut out; the other walls; the roof
  const fz0 = z0, fz1 = z1;
  b.box(wall, t, W.y0, fz1 - fz0, x0, W.y0 / 2, (fz0 + fz1) / 2, { r: 0.04 });
  b.box(wall, t, h - W.y1, fz1 - fz0, x0, (h + W.y1) / 2, (fz0 + fz1) / 2, { r: 0.04 });
  b.box(wall, t, W.y1 - W.y0, W.z0 - fz0, x0, (W.y0 + W.y1) / 2, (fz0 + W.z0) / 2, { r: 0.04 });
  b.box(wall, t, W.y1 - W.y0, fz1 - W.z1, x0, (W.y0 + W.y1) / 2, (W.z1 + fz1) / 2, { r: 0.04 });
  b.box(wall, x1 - x0, h, t, (x0 + x1) / 2, h / 2, z0, { r: 0.04 }); b.box(wall, x1 - x0, h, t, (x0 + x1) / 2, h / 2, z1, { r: 0.04 });
  b.box(wall, t, h, z1 - z0, x1, h / 2, (z0 + z1) / 2, { r: 0.04 });
  b.box(dark, x1 - x0 + 1.6, 0.5, z1 - z0 + 1.6, (x0 + x1) / 2, h + 0.25, (z0 + z1) / 2, { r: 0.1 });
  b.box(band, 0.12, 0.6, z1 - z0, x0 - 0.3, 2.6, (z0 + z1) / 2, { r: 0.03 });
  // the window: a steel frame, a counter outside and inside, a speaking grille, a tray slot
  b.box(dark, 0.6, 0.25, W.z1 - W.z0 + 0.5, x0, W.y0 + 0.12, (W.z0 + W.z1) / 2, { r: 0.04 }); b.box(dark, 0.6, 0.25, W.z1 - W.z0 + 0.5, x0, W.y1 - 0.12, (W.z0 + W.z1) / 2, { r: 0.04 });
  for (const z of [W.z0, W.z1]) b.box(dark, 0.6, W.y1 - W.y0, 0.25, x0, (W.y0 + W.y1) / 2, z, { r: 0.04 });
  b.box(paint('#c9c5ba', { roughness: 0.4 }), 1.6, 0.18, W.z1 - W.z0 + 0.6, x0 - 0.6, W.y0 + 0.05, (W.z0 + W.z1) / 2, { r: 0.04 });     // counter, outside
  b.box(wood, 2.6, 0.2, z1 - z0 - 1, x0 + 1.5, W.y0 - 0.05, (z0 + z1) / 2, { r: 0.04 });                                                 // the desk inside
  b.box(wood, 2.4, W.y0 - 0.2, 0.3, x0 + 1.5, (W.y0 - 0.2) / 2, z0 + 0.8, { r: 0.04 });
  // inside: a filing cabinet, shelves with binders, a wall map, a fare chart, the clock
  b.box(paint('#a9b0b4', { metalness: 0.3 }), 2.6, 5.2, 1.8, x1 - 1.6, 2.6, z1 - 2.0, { r: 0.05 });
  b.box(wood, 1.2, 0.15, 7, x1 - 0.9, 6.4, (z0 + z1) / 2, { r: 0.03 }); b.box(wood, 1.2, 0.15, 7, x1 - 0.9, 8.0, (z0 + z1) / 2, { r: 0.03 });
  b.box(paint('#3c4048', { roughness: 0.7 }), 0.12, 0.12, 0.12, 0, -50, 0);   // (keeps the material order stable)
  b.done(g);
  // binders on the shelves
  { const bb = new Batch(), cols = ['#2f5a8c', '#c9562f', '#3f7a4f', '#d8c05a', '#6a4f8c'].map((c) => paint(c, { roughness: 0.6 })), rr = rng(7);
    for (const y of [6.95, 8.55]) for (let i = 0; i < 14; i++) bb.box(cols[i % 5], 0.9, 0.95 + rr() * 0.2, 0.36, x1 - 0.95, y, (z0 + z1) / 2 - 3.2 + i * 0.46, { r: 0.03 }); bb.done(g); }
  // the wall map and fare chart (canvas), on the back wall facing -x
  { const fare = canvasTex(512, 384, (q, w, hh) => { q.fillStyle = '#f2efe6'; q.fillRect(0, 0, w, hh); q.strokeStyle = '#1e4fa0'; q.lineWidth = 10; q.beginPath(); q.moveTo(40, 190); q.lineTo(w - 40, 190); q.stroke();
      ['つきみ', '影ノ森', 'よみじ', 'くらやみ'].forEach((n, i) => { const x = 60 + i * 130; q.fillStyle = i === 1 ? '#c8342a' : '#1e4fa0'; q.beginPath(); q.arc(x, 190, 16, 0, 7); q.fill(); q.fillStyle = '#16181c'; q.font = `700 34px ${JP}`; q.textAlign = 'center'; q.fillText(n, x, 150); q.font = '600 26px ITTInter'; q.fillText(['150', '—', '190', '220'][i], x, 250); }); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.15), std({ map: fare, roughness: 0.6 })); m.position.set(x1 - 0.3, 6.6, z0 + 3.2); m.rotation.y = -Math.PI / 2; g.add(m); }
  // the sign over the window, lit
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), std({ map: officeSign(), roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.45 })); s.position.set(x0 - 0.3, W.y1 + 1.7, (W.z0 + W.z1) / 2); s.rotation.y = -Math.PI / 2; g.add(s); }
  // the glass: faintly reflective, with a round speaking hole
  { const gm = std({ color: '#cfe6ee', transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0.6, depthWrite: false });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(W.z1 - W.z0, W.y1 - W.y0), gm); pane.position.set(x0, (W.y0 + W.y1) / 2, (W.z0 + W.z1) / 2); pane.rotation.y = -Math.PI / 2; pane.userData.noAO = true; g.add(pane); g.pane = pane;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24), paint('#8b9196', { metalness: 0.7 })); ring.position.set(x0 - 0.02, W.y0 + 0.5, (W.z0 + W.z1) / 2); ring.rotation.y = Math.PI / 2; g.add(ring); }
  // the room's light: a ceiling tube and a warm-white point light
  { const tb = tube(5); tb.position.set(x0 + 4, h - 1.4, (z0 + z1) / 2); tb.rotation.y = Math.PI / 2; g.add(tb); g.tube = tb;
    const l = new THREE.PointLight('#f4f1e6', 70, 26, 1.6); l.position.set(x0 + 4, h - 2.2, (z0 + z1) / 2); g.add(l); g.light = l; }
  // where the attendant sits: a stool behind the desk, facing the window (-x)
  g.chairAt = v3(x0 + 3.6, 0, (W.z0 + W.z1) / 2);
  { const cb = new Batch(); cb.cyl(paint('#2b2e33', { metalness: 0.4 }), 0.18, 0.18, 2.4, g.chairAt.x, 1.2, g.chairAt.z, { seg: 10 }); cb.box(paint('#283a5c', { roughness: 0.7 }), 2.0, 0.4, 2.0, g.chairAt.x, 2.5, g.chairAt.z, { r: 0.15 }); cb.done(g); g.chairTop = 2.7; }
  return g;
}

// the lanes either side of the station: houses with lit windows, poles and wires
function streets(G, r) {
  const { x0, x1, backZ, trackZ } = NS, road = surf('concrete', '#4c4e52');
  const b = new Batch(); b.box(road, x1 - x0 + 260, 0.5, 30, (x0 + x1) / 2, -0.25, backZ + 15, { r: 0.05 }); b.box(road, x1 - x0 + 260, 0.5, 40, (x0 + x1) / 2, bedY0() - 0.2, trackZ - 30, { r: 0.05 }); b.done(G);
  const ids = ['machiya-townhouse-8ef64e', 'two-storey-shophouse-183790', 'wide-shophouse-089f20'], wid = [8, 4, 8];
  const winM = new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), winC = new THREE.MeshBasicMaterial({ color: '#cfe4ff' });
  const row = (z, ry, y, from, to) => { let x = from; let i = 0; while (x < to) { const k = Math.floor(r() * 3), w = wid[k] * PFS; pf(ids[k], { x: x + w / 2, y, z, ry, parent: G });
      // a lit window or two on each house (light left on upstairs, a TV's blue)
      for (let j = 0; j < 2; j++) if (r() < 0.55) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2 + r() * 1.2, 2.0), r() < 0.25 ? winC : winM); m.position.set(x + w * (0.25 + 0.5 * j), y + 16 + r() * 2, z + (ry === 0 ? 1 : -1) * (2 * PFS + 0.15)); m.rotation.y = ry; m.userData.noAO = true; G.add(m); }
      x += w + 2 + r() * 6; i++; } };
  row(backZ + 34, Math.PI, 0, x0 - 120, x1 + 120);           // behind the platform, their fronts to the lane (-z)
  row(trackZ - 44, 0, bedY0(), x0 - 120, x1 + 120);          // across the track, fronts to +z
  for (let x = x0 - 110; x < x1 + 110; x += 34) { pf('utility-pole-574130', { x, y: 0, z: backZ + 9, ry: Math.PI / 2, parent: G }); pf('utility-pole-574130', { x: x + 12, y: bedY0(), z: trackZ - 22, ry: Math.PI / 2, parent: G }); }
  // street lamps on the poles: small warm glows (the lane is dark otherwise)
  for (let x = x0 - 110; x < x1 + 110; x += 68) { const l = new THREE.PointLight('#ffcf8a', 26, 40, 1.8); l.position.set(x, 16, backZ + 10); G.add(l); }
}
const bedY0 = () => NS.bedY;

// a level crossing far down the line: two posts, the black-and-yellow X, two red lamps that alternate
function crossing(G, x) {
  const g = new THREE.Group(); g.position.set(x, NS.bedY, 0); G.add(g);
  const b = new Batch(), stripe = surf('hazard', '#ffffff'), pole = paint('#e8e8e4');
  const lamps = [];
  for (const z of [6, -20]) {
    b.box(pole, 0.5, 12, 0.5, 0, 6, z, { r: 0.08 });
    b.box(stripe, 0.2, 0.9, 6, 0, 10.6, z, { r: 0.04, rx: 0.65 }); b.box(stripe, 0.2, 0.9, 6, 0, 10.6, z, { r: 0.04, rx: -0.65 });
    b.box(paint('#1b1c20'), 0.4, 1.4, 3.4, 0, 8.4, z, { r: 0.1 });
    for (const dz of [-1.0, 1.0]) { const m = new THREE.MeshBasicMaterial({ color: '#300000' }); const l = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), m); l.position.set(0.25, 8.4, z + dz); l.rotation.y = Math.PI / 2; g.add(l); const l2 = l.clone(); l2.position.x = -0.25; l2.rotation.y = -Math.PI / 2; g.add(l2); lamps.push([m, dz]); }
    // the boom, up
    b.box(surf('hazard', '#ffffff'), 0.3, 12, 0.3, 0.6, 12.5, z + 1.2, { r: 0.05 });
  }
  b.done(g);
  const glow = new THREE.PointLight('#ff2a1a', 0, 30, 1.6); glow.position.set(4, 9, -6); g.add(glow);
  g.set = (t, on = 1) => { const ph = Math.floor(t * 2.6) % 2; lamps.forEach(([m, dz]) => { const lit = on && ((dz < 0) === (ph === 0)); m.color.set(lit ? '#ff3020' : '#2a0404'); m.color.multiplyScalar(lit ? 3 : 1); }); glow.intensity = on ? 18 : 0; };
  return g;
}

// ---- the train: three stainless cars, a green band, dark windows; the cab at +x ----
export function commuterTrain(o = {}) {
  const T = new THREE.Group(); T.name = 'ns_train';
  const { len, w, floor, bot, roof, win: [wy0, wy1], doors, doorW } = NS.car, n = o.cars ?? 3, gap = 1.6;
  const skin = std({ map: ribbed(), color: '#e3e7ec', metalness: 0.75, roughness: 0.32 });
  const band = paint('#1f8a5c', { roughness: 0.4, metalness: 0.2 }), bandD = paint('#0f5a3a', { roughness: 0.4 });
  const black = paint('#141518', { roughness: 0.4 }), under = paint('#26282c', { roughness: 0.7, metalness: 0.3 });
  const glass = std({ color: '#06080b', roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 });
  const seatM = paint('#3a4a7a', { roughness: 0.8 }), inside = paint('#8d9196', { roughness: 0.7 });
  T.cars = []; T.windows = [];
  for (let c = 0; c < n; c++) {
    const car = new THREE.Group(); car.position.x = -c * (len + gap); T.add(car); T.cars.push(car);
    const b = new Batch(), hw = w / 2;
    // the shell: lower body, pier panels between openings, the band, the roof
    b.box(skin, len, wy0 - bot, w, 0, (wy0 + bot) / 2, 0, { r: 0.35 });
    b.box(skin, len, roof - wy1, w, 0, (wy1 + roof) / 2, 0, { r: 0.35 });
    b.box(band, len + 0.02, 0.55, w + 0.06, 0, wy0 - 0.55, 0, { r: 0.05 }); b.box(bandD, len + 0.02, 0.22, w + 0.06, 0, wy0 - 0.14, 0, { r: 0.03 });
    b.box(band, len + 0.02, 0.35, w + 0.06, 0, wy1 + 0.55, 0, { r: 0.04 });
    b.box(paint('#c8ccd1', { metalness: 0.6, roughness: 0.4 }), len - 2, 0.9, w - 1.6, 0, roof + 0.3, 0, { r: 0.4 });   // roof
    for (const x of [-18, 0, 18]) b.box(paint('#b7bcc2', { metalness: 0.5, roughness: 0.4 }), 7, 1.3, w * 0.62, x, roof + 1.2, 0, { r: 0.3 });   // air conditioners
    // between the windows: piers (x positions of openings: doors and window bays)
    const opens = [...doors.map((x) => [x, doorW, true]), ...[-16, 0, 16].map((x) => [x, 9.2, false]), [-29.4, 3.6, false], [29.4, 3.6, false]].sort((a, b) => a[0] - b[0]);
    let px = -len / 2;
    for (const [x, ow] of opens) { const a = x - ow / 2; if (a > px + 0.01) b.box(skin, a - px, wy1 - wy0, w, (a + px) / 2, (wy0 + wy1) / 2, 0, { r: 0.1 }); px = x + ow / 2; }
    if (px < len / 2) b.box(skin, len / 2 - px, wy1 - wy0, w, (len / 2 + px) / 2, (wy0 + wy1) / 2, 0, { r: 0.1 });
    // doors: two leaves, each with a tall window; the frame dark
    for (const x of doors) for (const s of [-1, 1]) {
      b.box(skin, doorW / 2 - 0.08, wy0 - floor - 0.3, 0.2, x + s * doorW / 4, (wy0 + floor + 0.3) / 2 - 0.15, hw + 0.02, { r: 0.05 });
      b.box(skin, doorW / 2 - 0.08, 1.6, 0.2, x + s * doorW / 4, wy1 + 0.7, hw + 0.02, { r: 0.05 });
      for (const sz of [-1, 1]) b.box(black, 0.2, wy1 - wy0 + 0.2, 0.22, x + s * (doorW / 2 - 0.1), (wy0 + wy1) / 2, sz * (hw + 0.02), { r: 0.03 });
      b.box(skin, doorW / 2 - 0.08, wy0 - floor, 0.2, x + s * doorW / 4, (wy0 + floor) / 2, -hw - 0.02, { r: 0.05 });
      b.box(skin, doorW / 2 - 0.08, 1.6, 0.2, x + s * doorW / 4, wy1 + 0.7, -hw - 0.02, { r: 0.05 });
    }
    // window frames (black rubber) round each bay
    for (const [x, ow, isDoor] of opens) if (!isDoor) for (const sz of [-1, 1]) { b.box(black, ow, 0.18, 0.24, x, wy0 + 0.05, sz * hw, { r: 0.04 }); b.box(black, ow, 0.18, 0.24, x, wy1 - 0.05, sz * hw, { r: 0.04 }); if (ow > 5) b.box(black, 0.16, wy1 - wy0, 0.24, x, (wy0 + wy1) / 2, sz * hw, { r: 0.03 }); }
    // under the floor: bogies, wheels, boxes; and the skirt between
    for (const x of [-len / 2 + 8, len / 2 - 8]) { b.box(under, 9, 2.2, w * 0.7, x, bot - 0.6, 0, { r: 0.2 }); for (const dx of [-2.6, 2.6]) for (const s of [-1, 1]) b.cyl(black, 1.4, 1.4, 0.5, x + dx, NS.railY - NS.trackZ * 0 + 1.4 - 0.0, s * NS.gauge / 2, { rx: Math.PI / 2, seg: 18 }); }
    for (const x of [-12, -4, 6, 14]) b.box(under, 5 + (x % 3), 1.6, w * 0.6, x, bot - 0.7, 0, { r: 0.15 });
    // inside, dark: the floor, long bench seats under the windows, the back wall, straps
    b.box(inside, len - 1, 0.2, w - 0.8, 0, floor, 0, { r: 0.05 });
    for (const sz of [-1, 1]) for (const [x, ow] of opens.filter((q) => !q[2])) { b.box(seatM, ow - 0.4, 1.0, 1.7, x, floor + 1.4, sz * (hw - 1.4), { r: 0.2 }); b.box(seatM, ow - 0.4, 2.0, 0.4, x, floor + 2.8, sz * (hw - 0.7), { r: 0.15 }); }
    b.box(paint('#c9ccd0', { roughness: 0.6 }), len - 1, 0.15, w - 1, 0, roof - 0.6, 0, { r: 0.05 });   // the ceiling
    for (let x = -len / 2 + 3; x < len / 2 - 2; x += 2.4) for (const sz of [-1, 1]) b.box(paint('#f0f0ea', { roughness: 0.5 }), 0.25, 0.5, 0.25, x, roof - 2.3, sz * 1.6, { r: 0.08 });
    b.done(car);
    // the glass: dark, glossy panes in every bay and door window (both sides)
    for (const [x, ow, isDoor] of opens) for (const sz of [-1, 1]) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(isDoor ? doorW / 2 - 0.5 : ow - 0.2, wy1 - wy0 - 0.2), glass);
      if (isDoor) { for (const s of [-1, 1]) { const p = pane.clone(); p.position.set(x + s * doorW / 4, (wy0 + wy1) / 2, sz * (hw + 0.13)); if (sz < 0) p.rotation.y = Math.PI; car.add(p); } }
      else { pane.position.set(x, (wy0 + wy1) / 2, sz * (hw - 0.02)); if (sz < 0) pane.rotation.y = Math.PI; car.add(pane); if (sz > 0) T.windows.push({ car: c, x, w: ow, mesh: pane }); }
    }
    // ends: a gangway bellows between cars
    if (c > 0) { const gb = new Batch(); gb.box(black, gap + 0.6, roof - floor - 1, w * 0.45, len / 2 + gap / 2, (roof + floor) / 2, 0, { r: 0.2 }); gb.done(car); }
  }
  // the cab: a sloped black front with headlights, a destination display, a coupler
  { const cab = new THREE.Group(); cab.position.x = len / 2; T.cars[0].add(cab); const b = new Batch();
    b.box(paint('#dfe3e8', { metalness: 0.6, roughness: 0.35 }), 1.4, roof - bot, w, 0.5, (roof + bot) / 2, 0, { r: 0.5 });
    b.box(black, 1.2, wy1 - wy0 + 1.4, w - 1.2, 1.15, (wy0 + wy1) / 2 + 0.3, 0, { r: 0.4 });
    b.box(band, 1.25, 0.8, w + 0.05, 0.6, wy0 - 0.6, 0, { r: 0.1 });
    b.box(under, 1.8, 1.6, w * 0.8, 1.0, bot - 0.5, 0, { r: 0.3 }); b.box(black, 2.2, 0.8, 1.2, 1.6, bot - 0.2, 0, { r: 0.2 });
    b.done(cab);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.6, wy1 - wy0 + 0.8), glass); ws.position.set(1.77, (wy0 + wy1) / 2 + 0.3, 0); ws.rotation.y = Math.PI / 2; cab.add(ws);
    const dest = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshBasicMaterial({ map: canvasTex(512, 112, (g, W, H) => { g.fillStyle = '#050505'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffb53a'; g.font = `700 70px ${JP}`; g.textAlign = 'center'; g.fillText('普通  影ノ森', W / 2, 82); }) }));
    dest.position.set(1.2, roof - 0.9, 0); dest.rotation.y = Math.PI / 2; dest.userData.noAO = true; cab.add(dest);
    T.heads = [];
    for (const s of [-1, 1]) { const hm = new THREE.MeshBasicMaterial({ color: '#ffffff' }); const h = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), hm); h.position.set(1.25, wy0 - 1.4, s * (w / 2 - 1.3)); h.rotation.y = Math.PI / 2; h.userData.noAO = true; cab.add(h); T.heads.push(hm); }
    T.beam = new THREE.SpotLight('#fff3dc', 0, 260, 0.42, 0.5, 1.3); T.beam.position.set(1.6, wy0 - 1.2, 0); cab.add(T.beam); const tg = new THREE.Object3D(); tg.position.set(40, -2, 0); cab.add(tg); T.beam.target = tg;
    T.glow = new THREE.PointLight('#fff1d6', 0, 26, 1.8); T.glow.position.set(3.5, wy0 - 1.2, 0); cab.add(T.glow);
    T.cab = cab; }
  T.setHeads = (k) => { T.heads.forEach((m) => m.color.setScalar(0.2 + 3.5 * k)); T.beam.intensity = 1800 * k; T.glow.intensity = 60 * k; };
  T.setHeads(1);
  // where a window is in the world (for the mirror pane)
  T.windowWorld = (wi) => { const q = T.windows[wi]; T.updateMatrixWorld(true); return q.mesh.getWorldPosition(v3()); };
  return T;
}
// the train's x at time t: it comes in from -x at v0 and brakes evenly to a stop at xs by tStop (a pure function of t)
export function trainX(t, { xs, tStop, T, v0 }) {
  const a = v0 / T, t0 = tStop - T;
  if (t >= tStop) return xs;
  if (t >= t0) return xs - 0.5 * a * (tStop - t) ** 2;
  return xs - 0.5 * a * T * T - v0 * (t0 - t);
}
