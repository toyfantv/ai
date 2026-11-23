// LIM-002 "The Elevator Has No Ground Floor" (ep202): a fluorescent lift car and the hotel corridor it keeps opening on. Library names el_*.
// The car sits on the origin: its doors are in the wall zone z = -0.7..0.3, the inside runs back along +z, and the corridor
// runs away along -z past where it should end. The car's walls are one-sided, so a camera can sit outside the car and look in;
// car.cull(camPos) hides whatever hangs on a wall the camera is behind.
// The corridor's wall bays (a panelled guest-room door each), the wet-floor sign, exit sign, ice machine, plant, extinguisher and bin
// are Polyfork models (CC BY 4.0, web/assets/models/pf_*); the car, doors, display and button panel are built here.
import * as THREE from 'three';
import { model } from './library.js';

export const S = 3.4;                  // studs per metre for the Polyfork parts (an avatar at 0.93 is about 1.75 m)
export const CAR = { w: 9.4, d: 9.4, h: 11.2, z0: 0.3, doorW: 4.6, doorH: 8.3 };
export const HALL = { w: 13.6, h: 13.6, bay: 6.8, bays: 40, z0: -0.7 };
export const PAL = { wall: '#ecd0c6', cream: '#f3ecdc', teal: '#8ab4ae', tealD: '#5f8e8b', carpet: '#5f8a86', brass: '#cdbb8a', led: '#ff3a1c' };

const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
function canvasTex(w, h, draw, { repeat, srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const box = (w, h, d, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const plane = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };

// ---- surfaces ----
function streaks(g, W, H, vertical, n = 1100, k0 = 0) {
  for (let k = 0; k < n; k++) {
    const a = 0.012 + rnd(k + k0) * 0.034; g.fillStyle = rnd(k + k0 + 0.5) > 0.5 ? `rgba(255,255,255,${a})` : `rgba(20,30,34,${a})`;
    if (vertical) g.fillRect(rnd(k + k0 + 1) * W, 0, 0.6 + rnd(k + k0 + 2) * 1.6, H); else g.fillRect(0, rnd(k + k0 + 1) * H, W, 0.6 + rnd(k + k0 + 2) * 1.6);
  }
}
function brushed(base = '#b4babc', { vertical = true, repeat } = {}) {
  return canvasTex(256, 256, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); streaks(g, W, H, vertical); }, { repeat });
}
// one car wall, floor to ceiling: brushed steel panels over a faded laminate band and a kick plate
function carWallTex(seed) {
  return canvasTex(1024, 1024, (g, W, H) => {
    const Y = (y) => H * (1 - y / CAR.h);
    g.fillStyle = '#b7bdbf'; g.fillRect(0, 0, W, H); streaks(g, W, H, true, 1500, seed * 13);
    for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${i === 1 ? '255,255,255' : '40,52,58'},0.045)`; g.fillRect(W * i / 3, 0, W / 3, H); }
    for (let i = 1; i < 3; i++) { const x = W * i / 3; g.fillStyle = 'rgba(28,34,38,0.62)'; g.fillRect(x - 2, 0, 4, Y(3.95)); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 2, 0, 2, Y(3.95)); }
    g.fillStyle = 'rgba(28,34,38,0.5)'; g.fillRect(0, Y(9.75), W, 4); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, Y(9.75) + 4, W, 2);
    // the vent slots under the ceiling
    g.fillStyle = 'rgba(22,26,30,0.75)'; for (let k = 0; k < 44; k++) g.fillRect(W * 0.08 + k * (W * 0.84 / 44), Y(10.55), W * 0.84 / 44 * 0.55, Y(10.05) - Y(10.55));
    // the laminate band: faded pistachio cream, a little worn
    g.fillStyle = '#dde1c9'; g.fillRect(0, Y(3.8), W, Y(0.8) - Y(3.8));
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${rnd(k + seed) > 0.5 ? '255,255,250' : '90,100,70'},${0.03 + rnd(k + 1 + seed) * 0.05})`; g.fillRect(rnd(k + 2 + seed) * W, Y(3.8) + rnd(k + 3 + seed) * (Y(0.8) - Y(3.8)), 2 + rnd(k + 4) * 5, 1.5); }
    g.fillStyle = 'rgba(40,50,48,0.5)'; g.fillRect(0, Y(3.8) - 3, W, 5); g.fillRect(0, Y(0.8) - 2, W, 4);
    g.fillStyle = '#8a9395'; g.fillRect(0, Y(0.8) + 2, W, H - Y(0.8)); g.save(); g.beginPath(); g.rect(0, Y(0.8) + 2, W, H); g.clip(); streaks(g, W, H, false, 500, 77); g.restore();
    for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(50,58,60,${0.12 + rnd(k + seed * 3) * 0.14})`; g.lineWidth = 1.5; g.beginPath(); const x = rnd(k + 9 + seed) * W, y = Y(0.8) + 8 + rnd(k + 19) * 40; g.moveTo(x, y); g.lineTo(x + 30 + rnd(k) * 90, y + rnd(k + 5) * 10 - 5); g.stroke(); }   // scuffs on the kick plate
  });
}
function rubberTex() {   // dark stud rubber, 4 x 4 studs per texture
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#566668'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${rnd(k) > 0.5 ? '210,220,215' : '20,28,30'},${0.03 + rnd(k + 1) * 0.05})`; g.fillRect(rnd(k + 2) * W, rnd(k + 3) * H, 1 + rnd(k + 4) * 3, 1 + rnd(k + 5) * 3); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + 0.5) * 64, y = (j + 0.5) * 64; const gr = g.createRadialGradient(x - 4, y - 5, 2, x, y, 21); gr.addColorStop(0, '#7b8c8c'); gr.addColorStop(0.75, '#637476'); gr.addColorStop(1, '#3f4d4f'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); }
  }, { repeat: [CAR.w / 1.5, CAR.d / 1.5] });
}
function carpetTex(len) {   // faded hotel carpet: dusty teal, a mauve lattice, small pink diamonds
  return canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = PAL.carpet; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${rnd(k) > 0.5 ? '230,240,236' : '30,56,58'},${0.04 + rnd(k + 1) * 0.07})`; g.fillRect(rnd(k + 2) * W, rnd(k + 3) * H, 1.5, 1.5 + rnd(k + 4) * 3); }
    g.strokeStyle = 'rgba(112,96,116,0.4)'; g.lineWidth = 9;
    for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256 + 512, 512); g.stroke(); g.beginPath(); g.moveTo(i * 256 + 512, 0); g.lineTo(i * 256, 512); g.stroke(); }
    g.strokeStyle = 'rgba(232,214,196,0.32)'; g.lineWidth = 2.5;
    for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 256 + 14, 0); g.lineTo(i * 256 + 526, 512); g.stroke(); g.beginPath(); g.moveTo(i * 256 + 498, 0); g.lineTo(i * 256 - 14, 512); g.stroke(); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = i * 256, y = j * 256; for (const [cx, cy] of [[x, y], [x + 128, y + 128]]) { g.fillStyle = 'rgba(214,180,170,0.75)'; g.beginPath(); g.moveTo(cx, cy - 20); g.lineTo(cx + 20, cy); g.lineTo(cx, cy + 20); g.lineTo(cx - 20, cy); g.closePath(); g.fill(); g.fillStyle = 'rgba(88,118,120,0.9)'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); } }
  }, { repeat: [HALL.w / 6.8, len / 6.8] });
}
function tileCeilTex(rx, rz) {
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#efede5'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(120,118,105,${0.05 + rnd(k) * 0.08})`; g.fillRect(rnd(k + 1) * W, rnd(k + 2) * H, 1.5, 1.5); }
    g.strokeStyle = '#c9c6ba'; g.lineWidth = 6; g.strokeRect(0, 0, W, H);
  }, { repeat: [rx, rz] });
}
function paintTex(col, rx, ry) {   // a painted wall: faint roller marks
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(255,255,255,${0.02 + rnd(k) * 0.035})`; g.fillRect(rnd(k + 1) * W, rnd(k + 2) * H, 1, 8 + rnd(k + 3) * 60); }
    for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(110,60,50,${0.012 + rnd(k + 9) * 0.03})`; g.fillRect(rnd(k + 5) * W, rnd(k + 6) * H, 1 + rnd(k + 7) * 3, 1 + rnd(k + 8) * 8); }
  }, { repeat: [rx, ry] });
}
// a wall with a doorway cut out of it: x across, y up, facing +z
function holedWall(w, h, dw, dh, mat, span = 4) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
  const hole = new THREE.Path(); hole.moveTo(-dw / 2, 0); hole.lineTo(-dw / 2, dh); hole.lineTo(dw / 2, dh); hole.lineTo(dw / 2, 0); sh.holes.push(hole);
  const g = new THREE.ShapeGeometry(sh); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / span, p.getY(i) / span);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

// ---- the dot-matrix floor display: big red digits on a 13 x 9 grid, a moving-direction arrow beside it ----
const FONT = { '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'], ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'] };
export function floorDisplay({ cell = 0.25 } = {}) {
  const G = new THREE.Group(); G.name = 'el_display';
  const COLS = 13, ROWS = 9, W = COLS * cell, H = ROWS * cell, AW = 0.95;
  const dark = std({ color: '#17191b', roughness: 0.4, metalness: 0.35 });
  G.add(box(W + AW + 0.55, H + 0.4, 0.34, dark, -AW / 2, 0, 0));
  G.add(box(W + AW + 0.75, 0.1, 0.4, std({ color: '#aeb4b6', roughness: 0.4, metalness: 0.4 }), -AW / 2, H / 2 + 0.24, 0));
  const P = 64, cv = document.createElement('canvas'); cv.width = COLS * P; cv.height = ROWS * P; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  // matte: a glossy face blows a glare blob in the environment light (LIM-001)
  const fm = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.75, roughness: 0.95, metalness: 0, envMapIntensity: 0 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), fm); face.position.z = 0.175; face.userData.noAO = true; G.add(face);
  // the arrows: up (never lit) over down
  const tri = (dir) => { const s = new THREE.Shape(); s.moveTo(-0.3, 0.2 * dir); s.lineTo(0.3, 0.2 * dir); s.lineTo(0, -0.26 * dir); s.closePath(); return new THREE.ShapeGeometry(s); };
  const am = (on) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: PAL.led, emissiveIntensity: on, roughness: 0.95, envMapIntensity: 0 });
  const up = new THREE.Mesh(tri(-1), am(0.05)), down = new THREE.Mesh(tri(1), am(0.05));
  up.position.set(-W / 2 - AW / 2 - 0.08, 0.5, 0.175); down.position.set(-W / 2 - AW / 2 - 0.08, -0.5, 0.175); up.userData.noAO = down.userData.noAO = true; G.add(up, down);
  let last = '';
  // text: up to three characters ('0', '-0', '-12'); blank: every dot off for a flicker frame; arrow: 0..1 (the down arrow)
  G.set = (text, { blank = false, arrow = 0 } = {}) => {
    down.material.emissiveIntensity = 0.05 + 2.2 * arrow;
    const key = text + '|' + (blank ? 1 : 0); if (key === last) return; last = key;
    g.fillStyle = '#060202'; g.fillRect(0, 0, cv.width, cv.height);
    const cols = text.length * 6 - 1, c0 = Math.floor((COLS - cols) / 2), lit = new Set();
    if (!blank) for (let k = 0; k < text.length; k++) { const gl = FONT[text[k]] || FONT[' ']; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (gl[r][c] === '1') lit.add((r + 1) * 100 + c0 + k * 6 + c); }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const on = lit.has(r * 100 + c), x = (c + 0.5) * P, y = (r + 0.5) * P;
      if (on) { const gr = g.createRadialGradient(x, y, 2, x, y, P * 0.46); gr.addColorStop(0, '#ffb09a'); gr.addColorStop(0.35, '#ff4023'); gr.addColorStop(1, '#b81505'); g.fillStyle = gr; } else g.fillStyle = '#2b0b07';
      g.beginPath(); g.arc(x, y, P * (on ? 0.44 : 0.3), 0, Math.PI * 2); g.fill();
    }
    G.litDots = lit.size; tex.needsUpdate = true;
  };
  G.set('0'); G.face = face; G.size = { w: W + AW + 0.55, h: H + 0.4 };
  return G;
}

// ---- the car's button panel: 1, 2 / -0, 0 (two zero floors) / L, door open and close, the alarm ----
export function buttonPanel() {
  const G = new THREE.Group(); G.name = 'el_panel';
  const PW = 1.9, PH = 4.7;
  const plate = std({ map: brushed('#c9cdce'), roughness: 0.42, metalness: 0.35 });
  G.add(box(PW, PH, 0.07, plate, 0, 0, 0.035)); G.add(box(PW + 0.14, PH + 0.14, 0.03, std({ color: '#7e8789', roughness: 0.5, metalness: 0.4 }), 0, 0, 0.012));
  // the speaker grille and the engraved capacity line at the top
  const top = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#c4c8c9'; g.fillRect(0, 0, w, h); g.fillStyle = '#23272a'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(70 + i * 15, 26 + j * 15, 4.2, 0, 7); g.fill(); } g.fillStyle = 'rgba(30,34,38,0.85)'; g.font = '900 17px ITTInter, Arial'; g.textAlign = 'center'; g.fillText('MAX 8 PERSONS  630 kg', w / 2, 96); });
  const tp = plane(PW - 0.3, (PW - 0.3) / 2, std({ map: top, roughness: 0.5, metalness: 0.2 })); tp.position.set(0, PH / 2 - 0.55, 0.073); G.add(tp);
  const B = {}; G.buttons = B;
  const cap = (label, o = {}) => canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.42, h * 0.38, 6, w / 2, h / 2, 64); gr.addColorStop(0, o.bg0 || '#f1f3f3'); gr.addColorStop(1, o.bg1 || '#b9bfc1'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = o.ink || '#1c2023'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${o.size || 62}px ITTInter, Arial`; g.fillText(label, w / 2, h / 2 + 4);
  });
  const add = (name, label, x, y, o = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, 0.07);
    const ringM = new THREE.MeshStandardMaterial({ color: '#8f989a', emissive: o.glow || '#ffd9a0', emissiveIntensity: 0, roughness: 0.45, metalness: 0.4 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 32), ringM); ring.rotation.x = Math.PI / 2; ring.position.z = 0.025; g.add(ring);
    const btn = new THREE.Group(); g.add(btn);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 32), std({ color: o.side || '#d9dddd', roughness: 0.4, metalness: 0.3 })); side.rotation.x = Math.PI / 2; side.position.z = 0.06; side.castShadow = true; btn.add(side);
    const fm = new THREE.MeshStandardMaterial({ map: cap(label, o), emissive: '#ffffff', emissiveMap: cap(label, { ...o, bg0: '#ffe9c0', bg1: '#ffc070' }), emissiveIntensity: 0, roughness: 0.5 });
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), fm); f.position.z = 0.111; btn.add(f);
    G.add(g); B[name] = { g, btn, ringM, fm, x, y };
  };
  const X = 0.42;
  add('1', '1', -X, 1.05); add('2', '2', X, 1.05);
  add('-0', '-0', -X, 0.3, { size: 54 }); add('0', '0', X, 0.3);
  add('L', 'L', -X, -0.45); add('star', '★', X, -0.45, { size: 56 });
  add('open', '◀▶', -X, -1.25, { size: 34 }); add('close', '▶◀', X, -1.25, { size: 34 });
  add('alarm', 'ALARM', 0, -1.95, { size: 27, bg0: '#ffe680', bg1: '#e6b21e', side: '#e2b21e' });
  // the engraved LOBBY line under L, and the service sticker (the channel's card)
  const lob = canvasTex(256, 48, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(28,32,35,0.9)'; g.font = '900 26px ITTInter, Arial'; g.textAlign = 'center'; g.fillText('L  =  LOBBY', w / 2, 33); });
  const lp = plane(1.3, 0.24, new THREE.MeshStandardMaterial({ map: lob, transparent: true, roughness: 0.6 })); lp.position.set(0, -0.86, 0.074); G.add(lp);
  const stk = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#ffcb2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1f'; g.textAlign = 'center'; g.font = '900 17px ITTInter, Arial'; g.fillText('LIFT SERVICED BY', w / 2, 30); g.font = '900 36px ITTInter, Arial'; g.fillText('TOY FAN TV', w / 2, 70); });
  const sp = plane(1.25, 0.47, std({ map: stk, roughness: 0.7 })); sp.position.set(0.12, 1.78, 0.074); sp.rotation.z = -0.035; G.add(sp);
  G.press = (name, k) => { B[name].btn.position.z = -0.055 * k; };
  G.lit = (name, k) => { B[name].ringM.emissiveIntensity = 2.4 * k; B[name].fm.emissiveIntensity = 0.85 * k; };
  // the middle of a button's cap, in world space
  G.at = (name) => { G.updateMatrixWorld(true); return B[name].btn.localToWorld(new THREE.Vector3(0, 0, 0.112)); };
  G.size = { w: PW, h: PH };
  return G;
}

// ---- a framed picture (the series' song covers) ----
export function framed(tex, w, h, { frame = '#aab0b2', metal = 0.4 } = {}) {
  const G = new THREE.Group();
  G.add(box(w + 0.3, h + 0.3, 0.12, std({ color: frame, roughness: 0.45, metalness: metal }), 0, 0, 0.06));
  const p = plane(w, h, std({ map: tex, roughness: 0.75 })); p.position.z = 0.125; G.add(p);
  return G;
}
export async function loadArt() {
  const L = new THREE.TextureLoader(), one = async (u) => { const t = await L.loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { llama: await one('/web/assets/eggs/llamacorn.jpg'), song: await one('/web/assets/eggs/roblox_song.jpg') };
}

// ---- the lift car ----
export function elevatorCar(art) {
  const G = new THREE.Group(); G.name = 'el_car';
  const { w, d, h, z0, doorW, doorH } = CAR, zc = z0 + d / 2, zb = z0 + d;
  const steel = std({ map: brushed('#b7bdbf', { repeat: [1, 1] }), roughness: 0.5, metalness: 0.22 });
  const steelD = std({ color: '#7f888a', roughness: 0.5, metalness: 0.35 });
  const rail = std({ color: '#d5d9da', roughness: 0.3, metalness: 0.55 });
  // floor
  const fl = plane(w, d, std({ map: rubberTex(), roughness: 0.78 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, zc); G.add(fl);
  G.add(box(w, 0.04, 0.18, steelD, 0, 0.02, z0 + 0.09, false));
  // ceiling: white steel, one big luminous panel in a steel grid
  const C = new THREE.Group(); G.add(C);
  const cp = plane(w, d, std({ color: '#e7e9e3', roughness: 0.8 })); cp.rotation.x = Math.PI / 2; cp.position.set(0, h, zc); C.add(cp);
  const lightM = std({ color: '#ffffff', emissive: '#f1fbee', emissiveIntensity: 2.4, roughness: 0.6 });
  const lp = box(6.0, 0.1, 6.0, lightM, 0, h - 0.06, zc, false); lp.userData.noAO = true; lp.receiveShadow = false; C.add(lp);
  for (const s of [-1, 1]) { C.add(box(6.3, 0.16, 0.16, steelD, 0, h - 0.09, zc + s * 3.07, false)); C.add(box(0.16, 0.16, 6.3, steelD, s * 3.07, h - 0.09, zc, false)); }
  C.add(box(6.0, 0.13, 0.09, steelD, 0, h - 0.1, zc, false)); C.add(box(0.09, 0.13, 6.0, steelD, 0, h - 0.1, zc, false));
  // side and back walls, each a group with its handrail
  const wall = (len, seed, railFrom = -1, railTo = 1) => {
    const g = new THREE.Group();
    const p = plane(len, h, std({ map: carWallTex(seed), roughness: 0.52, metalness: 0.16 })); p.position.y = h / 2; g.add(p);
    const x0 = railFrom * (len / 2 - 0.9), x1 = railTo * (len / 2 - 0.9), rl = Math.abs(x1 - x0);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, rl, 16), rail); tube.rotation.z = Math.PI / 2; tube.position.set((x0 + x1) / 2, 3.35, 0.46); tube.castShadow = true; g.add(tube);
    for (const e of [x0, x1]) { const cp2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), rail); cp2.position.set(e, 3.35, 0.46); g.add(cp2); }
    const n = Math.max(2, Math.round(rl / 3.2));
    for (let i = 0; i <= n; i++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 10), rail); br.rotation.x = Math.PI / 2; br.position.set(x0 + (x1 - x0) * i / n * 0.94 + (x1 - x0) * 0.03, 3.35, 0.23); br.castShadow = true; g.add(br);
      const ro = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14), rail); ro.rotation.x = Math.PI / 2; ro.position.set(br.position.x, 3.35, 0.02); g.add(ro); }
    return g;
  };
  const back = wall(w, 1); back.position.set(0, 0, zb); back.rotation.y = Math.PI; G.add(back);
  const left = wall(d, 2); left.position.set(-w / 2, 0, zc); left.rotation.y = Math.PI / 2; G.add(left);
  // the right wall's rail stops short of the button corner (local -x there is toward the doors)
  const right = wall(d, 3, -0.1, 1); right.position.set(w / 2, 0, zc); right.rotation.y = -Math.PI / 2; G.add(right);
  // the series' song covers, as the framed ads a lift has
  if (art) { const f = framed(art.song, 1.25, 1.25 * 550 / 512); f.position.set(-3.55, 7.35, 0.02); back.add(f); const g = framed(art.llama, 1.3, 1.3); g.position.set(-1.95, 7.35, 0.02); back.add(g); }
  // the certificate frame by the doors, on the left wall
  { const ct = canvasTex(256, 320, (g, W, H) => { g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a3034'; g.textAlign = 'center'; g.font = '900 22px ITTInter, Arial'; g.fillText('CERTIFICATE', W / 2, 44); g.fillText('OF INSPECTION', W / 2, 72);
      g.fillStyle = 'rgba(42,48,52,0.6)'; for (let k = 0; k < 7; k++) g.fillRect(34, 104 + k * 22, W - 68 - (k % 3) * 30, 5); g.font = '900 20px ITTInter, Arial'; g.fillStyle = '#a02a1c'; g.fillText('FLOORS SERVED: 0', W / 2, 284); });
    const f = framed(ct, 1.25, 1.56); f.position.set(3.1, 6.3, 0.02); left.add(f); }
  // the front: return panels and transom (inside face), jambs, sill
  const F = new THREE.Group(); G.add(F);
  const fw = holedWall(w, h, doorW, doorH, steel, 4); fw.position.z = z0; F.add(fw);
  const J = new THREE.Group(); G.add(J);   // the door reveal: seen from both sides
  for (const s of [-1, 1]) { J.add(box(0.16, doorH, 0.3, steelD, s * (doorW / 2 + 0.08), doorH / 2, z0 - 0.15)); J.add(box(0.16, doorH, 0.3, steelD, s * (doorW / 2 + 0.08), doorH / 2, HALL.z0 + 0.15)); }
  J.add(box(doorW + 0.32, 0.16, 0.3, steelD, 0, doorH + 0.08, z0 - 0.15)); J.add(box(doorW + 0.32, 0.16, 0.3, steelD, 0, doorH + 0.08, HALL.z0 + 0.15));
  J.add(box(doorW + 0.3, 0.5, 0.36, std({ color: '#3a4144', roughness: 0.7 }), 0, doorH + 0.41, (z0 + HALL.z0) / 2, false));   // the header behind the leaves
  const sill = canvasTex(256, 64, (g, W, H) => { g.fillStyle = '#9aa2a4'; g.fillRect(0, 0, W, H); g.fillStyle = '#4d5557'; for (let k = 0; k < 6; k++) g.fillRect(0, 5 + k * 10, W, 3); }, { repeat: [1, 1] });
  J.add(box(doorW, 0.05, z0 - HALL.z0, std({ map: sill, roughness: 0.5, metalness: 0.3 }), 0, -0.02, (z0 + HALL.z0) / 2, false));
  // the two leaves
  const leafM = std({ map: brushed('#bcc2c4'), roughness: 0.48, metalness: 0.22 }), line = std({ color: '#8b9496', roughness: 0.5, metalness: 0.3 }), rub = std({ color: '#2a2e30', roughness: 0.9 });
  const lw = doorW / 2 + 0.03, lh = doorH + 0.12;
  const leaf = (sgn) => { const g = new THREE.Group();
    g.add(box(lw, lh, 0.2, leafM, 0, 0, 0));
    for (const fz of [0.103, -0.103]) { g.add(box(lw - 0.5, 0.035, 0.012, line, 0, lh / 2 - 0.45, fz, false)); g.add(box(lw - 0.5, 0.035, 0.012, line, 0, -lh / 2 + 0.45, fz, false)); for (const sx of [-1, 1]) g.add(box(0.035, lh - 0.9, 0.012, line, sx * (lw / 2 - 0.25), 0, fz, false)); }
    g.add(box(0.07, lh, 0.22, rub, -sgn * (lw / 2 - 0.03), 0, 0, false));
    g.position.set(sgn * doorW / 4, lh / 2 - 0.02, -0.22); G.add(g); return g; };
  const LL = leaf(-1), LR = leaf(1);
  G.open = (k) => { const dx = k * (doorW / 2 - 0.08); LL.position.x = -doorW / 4 - dx; LR.position.x = doorW / 4 + dx; G.openK = k; };
  G.open(0);
  // the display over the doors, the buttons on the right return panel
  const disp = floorDisplay(); disp.position.set(0.45, doorH + (h - doorH) / 2 + 0.06, z0 + 0.19); F.add(disp); G.display = disp;
  const panel = buttonPanel(); panel.position.set(doorW / 2 + (w / 2 - doorW / 2) / 2, 4.55, z0 + 0.01); F.add(panel); G.panel = panel;
  // on the left return panel: the load notice
  { const nt = canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#f2efe4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a02a1c'; g.lineWidth = 8; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#a02a1c'; g.textAlign = 'center'; g.font = '900 30px ITTInter, Arial'; g.fillText('IN CASE OF', W / 2, 62); g.fillText('FIRE', W / 2, 98); g.fillStyle = '#2a3034'; g.font = '900 22px ITTInter, Arial'; g.fillText('DO NOT USE', W / 2, 150); g.fillText('THIS LIFT', W / 2, 180); g.fillStyle = 'rgba(42,48,52,0.55)'; g.fillRect(50, 208, W - 100, 5); g.fillRect(70, 224, W - 140, 5); });
    const f = framed(nt, 1.15, 1.15); f.position.set(-(doorW / 2 + (w / 2 - doorW / 2) / 2), 5.9, z0 + 0.01); F.add(f); }
  G.setLight = (k) => { lightM.emissiveIntensity = 2.4 * k; };
  // hide what the camera is behind (the planes are one-sided already; this is for the rails, frames, panel and display)
  G.cull = (p) => { back.visible = p.z < zb - 0.05; left.visible = p.x > -w / 2 + 0.05; right.visible = p.x < w / 2 - 0.05; F.visible = p.z > z0 + 0.02; C.visible = p.y < h - 0.02; };
  G.parts = { back, left, right, front: F, ceil: C };
  return G;
}

// ---- the corridor ----
// one Polyfork wall bay, recoloured to faded pastels and instanced down both walls
function bayWalls(parent) {
  const src = model('pf_guest_room_door', {}); src.updateMatrixWorld(true);
  const sc = new THREE.Matrix4().makeScale(S, S, S), col = new THREE.Color(), hsl = {}, tgt = new THREE.Color();
  const mat = std({ vertexColors: true, roughness: 0.72 });
  const { w, bay, bays, z0 } = HALL, n = bays * 2, mx = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), ims = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.applyMatrix4(sc);
    const c = g.attributes.color, leaf = /door-leaf/.test(o.name), lever = /lever/.test(o.name);
    if (c) for (let i = 0; i < c.count; i++) {
      col.setRGB(c.getX(i), c.getY(i), c.getZ(i)); col.getHSL(hsl, THREE.SRGBColorSpace);
      const hd = hsl.h * 360; let to = null, ref = 0.5;
      if (lever) { to = PAL.brass; ref = hsl.l; }
      else if (hsl.l > 0.6 && hsl.s < 0.6) { to = PAL.wall; ref = 0.8; }                       // the cream panels
      else if (hd > 25 && hd < 62 && hsl.s > 0.45 && hsl.l > 0.3) { to = PAL.cream; ref = 0.46; }   // gold trim
      else if (hsl.l < 0.42) { to = leaf ? PAL.teal : PAL.tealD; ref = 0.2; }                  // brown wood
      if (!to) continue;
      tgt.set(to).multiplyScalar(Math.min(1.12, Math.max(0.8, 0.55 + 0.45 * hsl.l / ref)));
      c.setXYZ(i, tgt.r, tgt.g, tgt.b);
    }
    const im = new THREE.InstancedMesh(g, mat, n); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); ims.push(im);
  });
  for (let i = 0; i < bays; i++) {
    const z = z0 - bay / 2 - i * bay;
    mx.compose(new THREE.Vector3(-w / 2 - 0.1 * S, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), one); ims.forEach((im) => im.setMatrixAt(i * 2, mx));
    mx.compose(new THREE.Vector3(w / 2 + 0.1 * S, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), one); ims.forEach((im) => im.setMatrixAt(i * 2 + 1, mx));
  }
  ims.forEach((im) => { im.instanceMatrix.needsUpdate = true; });
}
export function liminalHall(art) {
  const G = new THREE.Group(); G.name = 'el_hall';
  const { w, h, bay, bays, z0 } = HALL, len = bay * bays, zc = z0 - len / 2, { doorW, doorH } = CAR;
  const fl = plane(w, len, std({ map: carpetTex(len), roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, zc); G.add(fl);
  const cl = plane(w, len, std({ map: tileCeilTex(w / 3.4, len / 3.4), roughness: 0.9 })); cl.rotation.x = Math.PI / 2; cl.position.set(0, h, zc); G.add(cl);
  bayWalls(G);
  // fluorescent troffers down the middle, one every two bays; one of them is failing
  const pm = std({ color: '#ffffff', emissive: '#f6fbee', emissiveIntensity: 2.3, roughness: 0.5 }), fr = std({ color: '#b9b9b0', roughness: 0.6 });
  const N = bays / 2, panels = new THREE.InstancedMesh(new THREE.BoxGeometry(3.0, 0.12, 5.4), pm, N), frames = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 0.1, 5.8), fr, N), mx = new THREE.Matrix4();
  const FLICK = 4; let fz = 0;
  for (let i = 0; i < N; i++) { const z = z0 - bay * (i * 2 + 1); mx.makeTranslation(0, h - 0.07, z); if (i === FLICK) { fz = z; mx.makeTranslation(0, h + 5, z); } panels.setMatrixAt(i, mx); mx.makeTranslation(0, h - 0.05, z); frames.setMatrixAt(i, mx); }
  panels.userData.noAO = true; panels.frustumCulled = frames.frustumCulled = false; G.add(panels, frames);
  const fm = std({ color: '#d8dcd6', emissive: '#eef6e8', emissiveIntensity: 0.3 }), fp = box(3.0, 0.13, 5.4, fm, 0, h - 0.08, fz, false); fp.userData.noAO = true; G.add(fp);
  let lightK = 1;
  G.setLight = (k) => { lightK = k; pm.emissiveIntensity = 2.3 * k; };
  G.flick = (t) => { fm.emissiveIntensity = (Math.sin(t * 13.7) * Math.sin(t * 5.3 + 1) > 0.5 ? 0.12 : 2.0) * lightK; };
  // the lift lobby: the end wall with the doorway, crown, dado, skirting, the steel architrave
  const L = new THREE.Group(); G.add(L); G.lobby = L;
  const lwall = holedWall(w, h, doorW + 0.3, doorH + 0.15, std({ map: paintTex(PAL.wall, 1, 1), roughness: 0.86 }), 5); lwall.rotation.y = Math.PI; lwall.position.z = z0; L.add(lwall);
  const cream = std({ color: PAL.cream, roughness: 0.7 }), tealD = std({ color: PAL.tealD, roughness: 0.7 }), st = std({ map: brushed('#bfc4c6'), roughness: 0.45, metalness: 0.3 });
  L.add(box(w, 1.0, 0.3, cream, 0, h - 0.5, z0 - 0.15, false));
  const sw = (w - doorW) / 2 - 0.62;
  for (const s of [-1, 1]) { const x = s * (doorW / 2 + 0.62 + sw / 2); L.add(box(sw, 0.95, 0.16, tealD, x, 0.475, z0 - 0.08, false)); L.add(box(sw, 0.42, 0.12, tealD, x, 3.25, z0 - 0.06, false)); }
  for (const s of [-1, 1]) L.add(box(0.62, doorH + 0.62, 0.3, st, s * (doorW / 2 + 0.31), (doorH + 0.62) / 2, z0 - 0.15));
  L.add(box(doorW + 1.24, 0.62, 0.3, st, 0, doorH + 0.31, z0 - 0.15));
  // the hall-side indicator and the call plate
  const ind = floorDisplay(); ind.scale.setScalar(0.46); ind.position.set(-0.22, doorH + 1.55, z0 - 0.2); ind.rotation.y = Math.PI; L.add(ind); G.indicator = ind;
  const cpx = -(doorW / 2 + 1.5);
  L.add(box(0.8, 1.7, 0.08, st, cpx, 4.2, z0 - 0.04));
  for (const [dy, on] of [[0.35, 0], [-0.35, 1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 24), new THREE.MeshStandardMaterial({ color: '#d5d9da', emissive: '#ffcf8a', emissiveIntensity: on ? 1.6 : 0, roughness: 0.4 })); b.rotation.x = Math.PI / 2; b.position.set(cpx, 4.2 + dy, z0 - 0.11); L.add(b); }
  // the easter eggs: a framed cover and the channel's plaque under it
  if (art) {
    const f = framed(art.llama, 2.5, 2.5, { frame: PAL.cream, metal: 0 }); f.rotation.y = Math.PI; f.position.set(4.55, 7.7, z0); L.add(f);
    const pt = canvasTex(256, 72, (g, W, H) => { g.fillStyle = '#d8c690'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8b7a44'; g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8); g.fillStyle = '#3a3018'; g.textAlign = 'center'; g.font = '900 34px ITTInter, Arial'; g.fillText('TOY FAN TV', W / 2, 48); });
    const pl = plane(1.5, 0.42, std({ map: pt, roughness: 0.5, metalness: 0.3 })); pl.rotation.y = Math.PI; pl.position.set(4.55, 5.95, z0 - 0.02); L.add(pl);
  }
  return G;
}
// the Polyfork set dressing: name them all in initStage(ep, { models: HALL_MODELS })
export const HALL_MODELS = ['pf_guest_room_door', 'pf_wet_floor_sign', 'pf_exit_sign', 'pf_ice_machine', 'pf_floor_plant', 'pf_fire_extinguisher', 'pf_waste_bin'];
export function dressHall(G) {
  const { h, z0 } = HALL, P = {};
  const put = (name, metres, x, y, z, ry = 0) => { const m = model(name, { parent: G }); m.scale.setScalar(S * metres); m.position.set(x, y, z); m.rotation.y = ry; return m; };
  P.plant = put('pf_floor_plant', 1, 5.0, 0, z0 - 1.6, 0.6);
  P.ice = put('pf_ice_machine', 1, -5.15, 0, z0 - 1.42, Math.PI);
  P.ext = put('pf_fire_extinguisher', 1, 3.35, 0, z0 - 0.75, Math.PI);
  P.bin = put('pf_waste_bin', 1, -3.45, 0, z0 - 0.95, Math.PI);
  P.wet = put('pf_wet_floor_sign', 1.25, 2.3, 0.62 * S * 1.25, -17.5, 0.5);
  P.exit = put('pf_exit_sign', 2.0, 0, h - 2.426 * S * 2.0 - 0.02, -27.2, 0);
  return P;
}
