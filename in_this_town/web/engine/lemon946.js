// ep946 kit: a Roblox lemon tycoon plot. The studded baseplate, the dirt wall, the button, the four upgrades (lemon tree,
// lemon column, metal tower, glass skyscraper) with the tycoon "build" ghost, the giant meme face on the yellow plot,
// cartoon clouds, and the lead: a blocky R6 avatar of our own (blond hair, headphones, galaxy suit, scarf).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, easeOut, v3 } from './core.js';

export const H = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
export const rb = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);
export const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
export function tex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const PI = Math.PI;

// ---------------------------------------------------------------- surfaces
// Roblox studs: one 4x4 stud cell per texture tile
export function studTex(base, rep) {
  return tex(256, 256, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    const c = new THREE.Color(base), dk = c.clone().multiplyScalar(0.8).getStyle(), lt = c.clone().lerp(new THREE.Color('#ffffff'), 0.16).getStyle();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const X = i * 64 + 14, Y = j * 64 + 14, r = 9, s = 36; const rr = (dx, dy) => { x.beginPath(); x.roundRect(X + dx, Y + dy, s, s, r); };
      x.fillStyle = dk; rr(2, 3); x.fill(); x.fillStyle = lt; rr(-1, -1); x.fill(); x.fillStyle = base; rr(1, 1); x.fill();
    }
  }, rep);
}
// rippled yellow sand of the lemon plot
export function sandTex(rep) {
  return tex(512, 512, (x) => {
    x.fillStyle = '#f2cc22'; x.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 900; k++) { const px = H(k) * 512, py = H(k + 7) * 512, w = 18 + 40 * H(k + 3); x.strokeStyle = H(k + 9) > 0.5 ? 'rgba(255,240,140,0.45)' : 'rgba(190,140,10,0.35)'; x.lineWidth = 2 + 3 * H(k + 5); x.beginPath(); x.moveTo(px - w, py); x.quadraticCurveTo(px, py - 6 + 12 * H(k + 2), px + w, py); x.stroke(); }
  }, rep);
}

// ---------------------------------------------------------------- the giant ground face (black ink on the sand)
const FACE = 2048;
function eyes(x, kind) {
  const ink = '#141008'; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const cx = 1024 + s * 430, cy = 640;
    if (kind === 'none') continue;
    // almond eye
    x.save(); x.translate(cx, cy);
    const w = 190, top = kind === 'wide' ? 70 : kind === 'flat' ? 26 : 40, bot = kind === 'wide' ? 60 : 34;
    x.beginPath(); x.moveTo(-w, 0); x.bezierCurveTo(-w * 0.4, -top * 1.4, w * 0.4, -top * 1.4, w, 0); x.bezierCurveTo(w * 0.4, bot * 1.3, -w * 0.4, bot * 1.3, -w, 0); x.closePath();
    x.fillStyle = '#fff7f2'; x.fill(); x.save(); x.clip();
    const px = kind === 'side' || kind === 'sideClose' ? 120 : kind === 'flat' ? 40 : 30, py = kind === 'flat' ? -8 : -4;
    x.fillStyle = '#e8b9b0'; x.beginPath(); x.ellipse(px, py, 66, 66, 0, 0, 7); x.fill();
    x.fillStyle = ink; x.beginPath(); x.ellipse(px, py, 48, 52, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px - 16, py - 18, 12, 12, 0, 0, 7); x.fill();
    x.restore();
    // heavy upper lid, thin lower lid
    x.strokeStyle = ink; x.lineWidth = 26; x.beginPath(); x.moveTo(-w - 30, 10); x.bezierCurveTo(-w * 0.4, -top * 1.45, w * 0.4, -top * 1.45, w + 20, 4); x.stroke();
    x.lineWidth = 10; x.beginPath(); x.moveTo(-w * 0.8, 14); x.bezierCurveTo(-w * 0.3, bot * 1.35, w * 0.4, bot * 1.3, w * 0.85, 12); x.stroke();
    // brows
    if (kind === 'side' || kind === 'wide' || kind === 'sideClose') { x.lineWidth = 40; x.beginPath(); x.moveTo(-w * 1.05, -150 + (s < 0 ? 0 : 0)); x.quadraticCurveTo(0, -230, w * 1.1, -140); x.stroke(); }
    x.restore();
  }
}
function mouth(x, kind) {
  const ink = '#141008'; x.strokeStyle = ink; x.lineCap = 'round'; x.lineJoin = 'round';
  if (kind === 'laugh' || kind === 'grin') {
    const open = kind === 'laugh' ? 330 : 170, cy = 1120;
    const p = new Path2D(); p.moveTo(380, cy - 40); p.bezierCurveTo(600, cy + 40, 1448, cy + 40, 1668, cy - 40); p.bezierCurveTo(1560, cy + open * 1.2, 1300, cy + open * 1.45, 1024, cy + open * 1.45); p.bezierCurveTo(748, cy + open * 1.45, 488, cy + open * 1.2, 380, cy - 40); p.closePath();
    x.fillStyle = '#0c0805'; x.fill(p); x.save(); x.clip(p);
    x.fillStyle = '#fffdf8'; x.beginPath(); x.moveTo(330, cy - 120); x.lineTo(1718, cy - 120); x.lineTo(1718, cy + 10); x.bezierCurveTo(1450, cy + 120, 600, cy + 120, 330, cy + 10); x.fill();
    if (kind === 'laugh') { x.beginPath(); x.ellipse(1024, cy + open * 1.55, 520, 150, 0, PI, 2 * PI); x.fill(); x.fillStyle = '#c8402e'; x.beginPath(); x.ellipse(1024, cy + open * 1.35, 300, 110, 0, PI, 2 * PI); x.fill(); }
    x.restore(); x.lineWidth = 22; x.stroke(p);
    x.lineWidth = 16; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(1024 + s * 700, cy - 120); x.quadraticCurveTo(1024 + s * 790, cy - 20, 1024 + s * 720, cy + 60); x.stroke(); }
    if (kind === 'laugh') for (const s of [-1, 1]) { x.lineWidth = 12; x.beginPath(); x.moveTo(1024 + s * 760, cy + 300); x.quadraticCurveTo(1024 + s * 700, cy + 380, 1024 + s * 600, cy + 420); x.stroke(); }
  } else if (kind === 'flat') {
    x.lineWidth = 22; x.beginPath(); x.moveTo(560, 1150); x.bezierCurveTo(800, 1210, 1248, 1210, 1488, 1150); x.stroke();
    x.lineWidth = 14; x.beginPath(); x.moveTo(820, 1300); x.quadraticCurveTo(1024, 1330, 1228, 1300); x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(1024 + s * 470, 1110); x.quadraticCurveTo(1024 + s * 520, 1160, 1024 + s * 500, 1210); x.stroke(); }
  } else if (kind === 'grimace') {
    const p = new Path2D(); p.moveTo(330, 1000); p.bezierCurveTo(520, 1060, 1528, 1060, 1718, 1000); p.bezierCurveTo(1690, 1300, 1450, 1420, 1024, 1420); p.bezierCurveTo(598, 1420, 358, 1300, 330, 1000); p.closePath();
    x.fillStyle = '#0c0805'; x.fill(p); x.save(); x.clip(p); x.fillStyle = '#fffdf8'; x.beginPath(); x.moveTo(300, 1500); x.lineTo(300, 1250); x.bezierCurveTo(600, 1180, 1448, 1180, 1748, 1250); x.lineTo(1748, 1500); x.fill();
    x.strokeStyle = '#2a2420'; x.lineWidth = 10; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(1024 + i * 170, 1210); x.lineTo(1024 + i * 175, 1460); x.stroke(); } x.restore(); x.strokeStyle = ink; x.lineWidth = 30; x.stroke(p);
    for (const s of [-1, 1]) { x.lineWidth = 20; x.beginPath(); x.moveTo(1024 + s * 720, 900); x.quadraticCurveTo(1024 + s * 860, 1100, 1024 + s * 780, 1350); x.stroke(); }
  } else if (kind === 'pout') {
    x.lineWidth = 26; x.beginPath(); x.moveTo(560, 1020); x.quadraticCurveTo(700, 1210, 860, 1130); x.quadraticCurveTo(960, 1060, 1024, 1150); x.quadraticCurveTo(1088, 1060, 1188, 1130); x.quadraticCurveTo(1348, 1210, 1488, 1020); x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(1024 + s * 470, 980); x.quadraticCurveTo(1024 + s * 600, 1260, 1024 + s * 430, 1460); x.stroke(); }
  }
}
export function faceTextures() {
  const mk = (e, m) => tex(FACE, FACE, (x) => { eyes(x, e); mouth(x, m); });
  return { grin: mk('half', 'grin'), laugh: mk('half', 'laugh'), flat: mk('flat', 'flat'), grimace: mk('none', 'grimace'), sideLaugh: mk('sideClose', 'laugh'), side: mk('side', 'grin'), pout: mk('side', 'pout') };
}

// ---------------------------------------------------------------- the lead: a blocky R6 avatar
function galaxyTex(seed, w = 256, h = 256) {
  return tex(w, h, (x) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5a2fd0'); g.addColorStop(0.5, '#2a3be0'); g.addColorStop(1, '#4a1fa8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 14; k++) { const r = 20 + 50 * H(seed + k); const gr = x.createRadialGradient(0, 0, 0, 0, 0, r); const c = ['rgba(90,200,255,0.45)', 'rgba(200,90,255,0.4)', 'rgba(40,20,120,0.5)'][k % 3]; gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(H(seed + k * 3) * w, H(seed + k * 5) * h); x.fillStyle = gr; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }
    for (let k = 0; k < 90; k++) { x.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * H(seed + k * 11)})`; x.fillRect(H(seed + k * 7) * w, H(seed + k * 13) * h, 1.5, 1.5); }
  });
}
function suitTex(front) {
  return tex(512, 512, (x) => {
    const g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#4b3ad8'); g.addColorStop(0.6, '#2d44e6'); g.addColorStop(1, '#3a2fc0'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 10; k++) { const r = 60 + 60 * H(k + 40); const gr = x.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, k % 2 ? 'rgba(170,80,255,0.4)' : 'rgba(70,190,255,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(H(k + 41) * 512, H(k + 43) * 512); x.fillStyle = gr; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }
    const star = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(120,70,0,0.6)'; x.lineWidth = 2; x.stroke(); };
    const moon = (cx, cy, r) => { x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx + r * 0.45, cy - r * 0.2, r * 0.85, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; };
    for (let k = 0; k < 16; k++) star(30 + H(k * 3 + 1) * 452, 30 + H(k * 5 + 2) * 452, 12 + 14 * H(k + 9), ['#ffd84a', '#ffffff', '#7fd8ff', '#ffb0e0'][k % 4]);
    moon(150, 330, 34); moon(400, 160, 26);
    if (front) { // jacket opening, buttons
      x.strokeStyle = 'rgba(20,10,60,0.7)'; x.lineWidth = 6; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.stroke();
      x.fillStyle = '#20124a'; x.fillRect(0, 470, 512, 42);
      x.fillStyle = '#ffd84a'; x.fillRect(236, 476, 40, 30);
    }
  });
}
const pantsTex = () => tex(256, 512, (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#2433c8'); g.addColorStop(0.5, '#3448f0'); g.addColorStop(1, '#2433c8'); x.fillStyle = g; x.fillRect(0, 0, 256, 512); x.strokeStyle = 'rgba(10,10,80,0.45)'; x.lineWidth = 5; for (const y of [150, 300, 420]) { x.beginPath(); x.moveTo(10, y); x.quadraticCurveTo(128, y + 18, 246, y); x.stroke(); } x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(40, 0, 18, 512); x.fillStyle = '#1a2088'; x.fillRect(0, 470, 256, 42); });
const scarfTex = () => tex(128, 512, (x) => { x.fillStyle = '#4fa0f0'; x.fillRect(0, 0, 128, 512); for (let k = 0; k < 40; k++) { x.fillStyle = ['#d8f0ff', '#2a60c8', '#ffffff', '#8ad0ff'][k % 4]; x.beginPath(); x.arc(H(k) * 128, H(k + 50) * 512, 4 + 8 * H(k + 99), 0, 7); x.fill(); } x.fillStyle = '#e8f6ff'; for (let i = 0; i < 6; i++) x.fillRect(i * 22 + 4, 490, 10, 22); });

// Roblox-style faces on the head (transparent decal)
export function headFaces() {
  const ink = '#1a1010';
  const mk = (f) => tex(512, 320, (x) => { x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = ink; x.fillStyle = ink; f(x); });
  const oval = (x, cx, cy, rx = 24, ry = 40) => { x.fillStyle = ink; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx - 6, cy - 14, 7, 9, 0, 0, 7); x.fill(); };
  const R = {};
  R.smile = mk((x) => { oval(x, 196, 120); oval(x, 316, 120); x.lineWidth = 14; x.beginPath(); x.arc(256, 160, 80, 0.25 * PI, 0.75 * PI); x.stroke(); });
  R.open = mk((x) => { oval(x, 196, 110, 26, 44); oval(x, 316, 110, 26, 44); x.fillStyle = '#5a0e16'; x.beginPath(); x.ellipse(256, 230, 42, 50, 0, 0, 7); x.fill(); x.fillStyle = '#e04a56'; x.beginPath(); x.ellipse(256, 255, 28, 20, 0, 0, 7); x.fill(); x.lineWidth = 10; x.beginPath(); x.ellipse(256, 230, 42, 50, 0, 0, 7); x.stroke(); });
  R.strain = mk((x) => { x.lineWidth = 14; for (const s of [-1, 1]) { const cx = 256 + s * 62; x.beginPath(); x.moveTo(cx - 30 * s, 90); x.lineTo(cx + 22 * s, 118); x.lineTo(cx - 30 * s, 146); x.stroke(); x.beginPath(); x.moveTo(cx - 40, 60 - 6 * s * s); x.lineTo(cx + 40, 70); x.stroke(); }
    x.lineWidth = 12; x.beginPath(); x.moveTo(190, 230); x.quadraticCurveTo(256, 196, 322, 230); x.stroke(); });
  R.smug = mk((x) => { x.lineWidth = 14; for (const s of [-1, 1]) { const cx = 256 + s * 62; oval(x, cx, 124, 22, 26); x.fillStyle = '#f5d6a8'; x.fillRect(cx - 40, 70, 80, 50); x.strokeStyle = ink; x.beginPath(); x.moveTo(cx - 34, 116); x.lineTo(cx + 34, 112); x.stroke(); x.beginPath(); x.moveTo(cx - 34, 70 - s * 8); x.lineTo(cx + 34, 70 + s * 8); x.stroke(); }
    x.lineWidth = 12; x.beginPath(); x.moveTo(200, 222); x.quadraticCurveTo(270, 236, 316, 200); x.stroke(); });
  R.laugh = mk((x) => { x.lineWidth = 14; for (const s of [-1, 1]) { const cx = 256 + s * 62; x.beginPath(); x.moveTo(cx - 28 * s, 92); x.lineTo(cx + 22 * s, 118); x.lineTo(cx - 28 * s, 140); x.stroke(); }
    x.fillStyle = '#5a0e16'; x.beginPath(); x.moveTo(176, 186); x.quadraticCurveTo(256, 200, 336, 186); x.quadraticCurveTo(320, 280, 256, 284); x.quadraticCurveTo(192, 280, 176, 186); x.fill(); x.fillStyle = '#fff'; x.fillRect(186, 186, 140, 22); x.fillStyle = '#e04a56'; x.beginPath(); x.ellipse(256, 262, 36, 16, 0, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = ink; x.beginPath(); x.moveTo(176, 186); x.quadraticCurveTo(256, 200, 336, 186); x.quadraticCurveTo(320, 280, 256, 284); x.quadraticCurveTo(192, 280, 176, 186); x.stroke(); });
  R.angry = mk((x) => { for (const s of [-1, 1]) { const cx = 256 + s * 64; oval(x, cx, 128, 22, 32); x.lineWidth = 18; x.beginPath(); x.moveTo(cx + 44 * s, 66); x.lineTo(cx - 30 * s, 96); x.stroke(); }
    x.fillStyle = '#5a0e16'; x.beginPath(); x.moveTo(196, 252); x.quadraticCurveTo(256, 196, 316, 252); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(206, 232, 100, 14); x.lineWidth = 10; x.beginPath(); x.moveTo(196, 252); x.quadraticCurveTo(256, 196, 316, 252); x.closePath(); x.stroke(); });
  return R;
}

export function makeLead() {
  const skin = std('#f5d2a0', { roughness: 0.55 }), gal = std('#ffffff', { map: galaxyTex(3), roughness: 0.5 }), suitF = std('#ffffff', { map: suitTex(true), roughness: 0.5 }), suit = std('#ffffff', { map: suitTex(false), roughness: 0.5 });
  const pants = std('#ffffff', { map: pantsTex(), roughness: 0.55 }), hairM = std('#f4cf6a', { roughness: 0.45 }), hairL = std('#ffe9a0', { roughness: 0.4 }), hairD = std('#d9a83e', { roughness: 0.5 });
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 2; root.add(hips);
  // torso: front face gets the jacket, the other sides the plain galaxy suit
  const tm = [suit, suit, suit, suit, suitF, suit]; const torso = new THREE.Mesh(rb(2, 2, 1, 0.07), tm); torso.position.y = 1; torso.castShadow = torso.receiveShadow = true; hips.add(torso);
  // scarf: a wrap round the neck and a long tail down the front
  const sc = std('#ffffff', { map: scarfTex(), roughness: 0.8 });
  const wrap = add(hips, new THREE.TorusGeometry(0.62, 0.2, 12, 32), sc, 0, 2.02, 0.02, PI / 2); wrap.scale.set(1.35, 0.95, 1);
  const tail = add(hips, rb(0.62, 1.75, 0.14, 0.05), sc, 0.22, 1.15, 0.6, 0.06, 0, -0.05);
  const tail2 = add(hips, rb(0.5, 1.2, 0.12, 0.05), sc, -0.28, 1.45, 0.62, 0.05, 0, 0.12);
  // neck + head
  const neck = new THREE.Group(); neck.position.y = 2; hips.add(neck);
  const head = new THREE.Group(); head.position.y = 0.62; neck.add(head);
  add(head, rb(1.25, 1.2, 1.2, 0.3), skin);
  const FX = headFaces(); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), new THREE.MeshStandardMaterial({ map: FX.smile, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4 })); face.position.set(0, -0.02, 0.605); head.add(face);
  // hair: a swept blond block cut
  add(head, rb(1.42, 0.55, 1.38, 0.22), hairM, 0, 0.6, -0.03);
  add(head, rb(1.4, 1.05, 0.36, 0.14), hairM, 0, 0.2, -0.55);
  for (const s of [-1, 1]) add(head, rb(0.3, 0.85, 1.1, 0.12), hairM, s * 0.66, 0.2, -0.06);
  for (let i = 0; i < 6; i++) { const u = i / 5; const sp = add(head, new THREE.ConeGeometry(0.22 + 0.05 * H(i), 0.95, 4), i % 2 ? hairL : hairM, lerp(-0.62, 0.62, u), 0.5 - 0.08 * Math.abs(u - 0.4), 0.55); sp.rotation.set(0.35, 0, PI - 0.75 + 0.15 * H(i + 3)); }
  for (let i = 0; i < 5; i++) { const sp = add(head, new THREE.ConeGeometry(0.26, 0.9, 4), i % 2 ? hairD : hairM, -0.55 + 0.28 * i, 0.82, 0.25 - 0.18 * i); sp.rotation.set(-0.5, 0, -0.9 + 0.1 * i); }
  // headphones
  const hpB = std('#2340d8', { roughness: 0.35, metalness: 0.2 }), hpP = std('#ff6fb8', { roughness: 0.35 }), hpW = std('#f4f6ff', { roughness: 0.4 });
  const band = add(head, new THREE.TorusGeometry(0.86, 0.08, 10, 40, PI), hpB, 0, 0.12, 0.02); band.rotation.set(0, 0, 0); band.scale.set(1, 1.05, 1);
  for (const s of [-1, 1]) { add(head, cyl(0.38, 0.38, 0.28, 32), hpB, s * 0.78, 0.02, 0.02, 0, 0, PI / 2); add(head, cyl(0.26, 0.26, 0.3, 24), hpP, s * 0.8, 0.02, 0.02, 0, 0, PI / 2); const horn = add(head, new THREE.ConeGeometry(0.1, 0.5, 8), hpW, s * 0.78, 0.5, 0.02); horn.rotation.z = -s * 0.35; }
  // arms: a galaxy sleeve and the hand
  const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 1.5, 1.75, 0); hips.add(p); add(p, rb(0.98, 1.6, 0.98, 0.07), gal, 0, -0.55, 0); add(p, rb(0.96, 0.42, 0.96, 0.08), skin, 0, -1.55, 0); add(p, rb(1.02, 0.18, 1.02, 0.05), std('#ffd84a'), 0, -1.32, 0); return p; });
  const legs = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.5, 0, 0); hips.add(p); add(p, rb(0.98, 2, 0.98, 0.06), pants, 0, -1, 0); add(p, rb(1.0, 0.32, 1.06, 0.08), std('#101030'), 0, -1.86, 0.03); return p; });
  const L = { root, hips, torso, neck, head, face, FX, arms, legs, all: [] };
  L.setFace = (k) => { face.material.map = FX[k] || FX.smile; };
  L.reset = () => { hips.position.set(0, 2, 0); hips.rotation.set(0, 0, 0); neck.rotation.set(0, 0, 0); arms.forEach((a) => a.rotation.set(0, 0, 0)); legs.forEach((a) => a.rotation.set(0, 0, 0)); root.rotation.set(0, 0, 0); };
  return L;
}

// ---------------------------------------------------------------- props
export function makeButton() {
  const g = new THREE.Group(); const blk = std('#2a2c31', { roughness: 0.6 }), dk = std('#15161a');
  add(g, cyl(2.3, 2.45, 0.8, 48), blk, 0, 0.4, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; add(g, rb(0.55, 0.35, 0.12, 0.04), dk, Math.sin(a) * 2.42, 0.4, Math.cos(a) * 2.42, 0, a, 0); }
  const top = add(g, cyl(1.85, 1.85, 0.5, 48), std('#ffd31a', { roughness: 0.35, emissive: '#5a4200', emissiveIntensity: 0.25 }), 0, 1.0, 0);
  g.userData = { top }; return g;
}
export function sparkleTex() { return tex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.15, 'rgba(255,240,170,0.8)'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 26 : 128; x.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } x.fill(); }); }

const lemonM = std('#ffe02a', { roughness: 0.4, emissive: '#3a2a00', emissiveIntensity: 0.2 }), leafM = std('#3cae2c', { roughness: 0.6 });
function lemon(p, x, y, z, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); const b = add(g, new THREE.SphereGeometry(0.5, 20, 14), lemonM); b.scale.set(1, 0.72, 0.72); add(g, new THREE.SphereGeometry(0.12, 8, 6), lemonM, 0.5, 0, 0); add(g, new THREE.SphereGeometry(0.1, 8, 6), lemonM, -0.5, 0, 0); return g; }

export function stages() {
  const S = {};
  // 1: the lemon tree (studded green ball, brown trunk, lemons)
  { const g = new THREE.Group(); add(g, cyl(0.55, 0.75, 9, 16), std('#7a4a22', { roughness: 0.85 }), 0, 4.5, 0); const cm = std('#ffffff', { map: studTex('#2fa02a', [6, 3]), roughness: 0.6 }); add(g, new THREE.SphereGeometry(6.4, 48, 32), cm, 0, 9.2, 0);
    for (let i = 0; i < 16; i++) { const a = H(i) * PI * 2, e = -0.6 + 1.3 * H(i + 5); const n = v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); lemon(g, n.x * 6.3, 9.2 + n.y * 6.3, n.z * 6.3, 0.95).lookAt(n.multiplyScalar(20).add(v3(0, 9.2, 0))); }
    g.userData.top = 15.4; S.tree = g; }
  // 2: the lemon column: a wooden block shaft studded with lemons
  { const g = new THREE.Group(); const t = tex(256, 1024, (x) => { x.fillStyle = '#6e4220'; x.fillRect(0, 0, 256, 1024); for (let k = 0; k < 90; k++) { x.fillStyle = k % 2 ? '#5a3418' : '#86542a'; x.fillRect(H(k) * 256, H(k + 3) * 1024, 6 + 30 * H(k + 2), 3 + 4 * H(k + 4)); } x.strokeStyle = '#3e2410'; x.lineWidth = 6; for (let y = 0; y < 1024; y += 128) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); } });
    add(g, new THREE.BoxGeometry(4.6, 26, 4.6), std('#ffffff', { map: t, roughness: 0.85 }), 0, 13, 0);
    for (let f = 0; f < 4; f++) for (let j = 0; j < 6; j++) { const a = f * PI / 2, off = (j % 2 ? 0.7 : -0.7); const ln = lemon(g, Math.sin(a) * 2.45 + Math.cos(a) * off, 2.6 + j * 4.1 + (f % 2) * 1.5, Math.cos(a) * 2.45 - Math.sin(a) * off, 1.55); ln.rotation.set(0, a, 0.9); const lf = add(ln, new THREE.SphereGeometry(0.25, 8, 6), leafM, -0.35, 0.35, 0); lf.scale.set(1.8, 0.35, 0.8); }
    add(g, rb(5, 0.5, 5, 0.1), std('#4a2c14'), 0, 26.1, 0); g.userData.top = 26.35; S.column = g; }
  // 3: the metal tower: a grooved steel block with a lemon sticker
  { const g = new THREE.Group(); const t = tex(256, 1024, (x) => { x.fillStyle = '#7c8088'; x.fillRect(0, 0, 256, 1024); for (let y = 8; y < 1024; y += 26) { x.fillStyle = '#5a5e66'; x.fillRect(0, y, 256, 7); x.fillStyle = '#9aa0a8'; x.fillRect(0, y + 7, 256, 3); } x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, 0, 10, 1024); x.fillRect(246, 0, 10, 1024); });
    const m = std('#ffffff', { map: t, roughness: 0.45, metalness: 0.55 }); add(g, new THREE.BoxGeometry(9, 32, 9), m, 0, 16, 0); add(g, rb(9.6, 0.8, 9.6, 0.12), std('#3a3d44', { metalness: 0.5, roughness: 0.4 }), 0, 32.2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.BoxGeometry(0.5, 32, 0.5), std('#4a4e56', { metalness: 0.6, roughness: 0.4 }), sx * 4.55, 16, sz * 4.55);
    const st = lemon(g, -2.2, 9, 4.65, 2.2); st.scale.z = 0.5; g.userData.top = 32.6; S.metal = g; }
  // 4: the glass skyscraper (sky-blue panes, black mullions, red trim, a few blocky workers inside), the antenna
  { const g = new THREE.Group(), W = 30, Ht = 120; const t = tex(512, 2048, (x) => {
      const fl = 16, cols = 4;
      for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) { const X = c * 128, Y = f * 128, gr = x.createLinearGradient(X, Y, X + 128, Y + 128); gr.addColorStop(0, '#6fdcff'); gr.addColorStop(0.5, '#2ab4f0'); gr.addColorStop(1, '#1690d8'); x.fillStyle = gr; x.fillRect(X, Y, 128, 128);
        x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(X + 40 + 40 * H(f * 7 + c), Y + 50, 30, 12, -0.3, 0, 7); x.fill();
        if (H(f * 13 + c * 5) > 0.82) { x.fillStyle = 'rgba(20,50,120,0.55)'; x.fillRect(X + 48, Y + 56, 32, 36); x.fillRect(X + 36, Y + 92, 56, 36); x.fillRect(X + 54, Y + 40, 20, 18); } }
      x.fillStyle = '#121418'; for (let c = 0; c <= cols; c++) x.fillRect(c * 128 - 8, 0, 16, 2048); for (let f = 0; f <= 16; f++) x.fillRect(0, f * 128 - 8, 512, 16); x.fillStyle = '#b8262a'; for (let f = 0; f < 16; f++) x.fillRect(0, f * 128 + 8, 512, 5); });
    const gm = std('#ffffff', { map: t, roughness: 0.15, metalness: 0.25, emissive: '#0a3050', emissiveIntensity: 0.25 }), frm = std('#16181c', { roughness: 0.5 });
    add(g, new THREE.BoxGeometry(W, Ht, W), gm, 0, Ht / 2, 0); add(g, new THREE.BoxGeometry(W + 0.8, 1.6, W + 0.8), frm, 0, Ht + 0.3, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.BoxGeometry(1.4, Ht + 1, 1.4), frm, sx * W / 2, Ht / 2, sz * W / 2);
    add(g, cyl(0.9, 0.9, 30, 16), frm, -8, Ht + 15, -6); add(g, cyl(0.5, 0.5, 8, 12), frm, -4.5, Ht + 4, -8); add(g, cyl(1.4, 1.4, 1, 16), frm, -8, Ht + 1, -6);
    g.userData.top = Ht + 1.1; S.sky = g; }
  // a ghost (the tycoon build preview: flat white) and the real version of each
  for (const [k, g] of Object.entries(S)) { const gh = g.clone(true); gh.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: true }); o.castShadow = false; } }); S[k] = { real: g, ghost: gh, top: g.userData.top }; }
  return S;
}

// cartoon clouds: billboards turned to the camera each frame
export function clouds(scene, n = 34) {
  const T = [0, 1, 2].map((s) => tex(512, 256, (x) => { const B = []; for (let k = 0; k < 11; k++) { const cx = 90 + 330 * H(s * 31 + k); B.push([cx, 150 - 70 * Math.sin(PI * (cx - 60) / 400) * (0.6 + 0.4 * H(k + s)), 40 + 45 * H(s * 17 + k * 3)]); } x.save(); x.beginPath(); x.rect(0, 0, 512, 205); x.clip(); x.fillStyle = '#c9def2'; for (const [cx, cy, r] of B) { x.beginPath(); x.arc(cx, cy + 6, r, 0, 7); x.fill(); } x.fillStyle = '#ffffff'; for (const [cx, cy, r] of B) { x.beginPath(); x.arc(cx, cy - 4, r * 0.97, 0, 7); x.fill(); } x.restore(); }));
  const C = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: T[i % 3], transparent: true, depthWrite: false, fog: false })); const a = i / n * PI * 2 + H(i) * 0.3, r = 700 + 400 * H(i + 2); m.position.set(Math.cos(a) * r, 60 + 360 * H(i + 7), Math.sin(a) * r); m.scale.setScalar(240 + 220 * H(i + 4)); m.renderOrder = -1; scene.add(m); C.push(m); }
  return { face: (cam) => C.forEach((m) => m.quaternion.copy(cam.quaternion)), list: C };
}

// a puff burst and a ground ring
export function puffs(scene, n = 28) {
  const P = []; const m = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.9 });
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); s.visible = false; scene.add(s); P.push(s); }
  const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }); const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 64), ringM); ring.rotation.x = PI / 2; ring.visible = false; scene.add(ring);
  return {
    hide: () => { P.forEach((p) => { p.visible = false; }); ring.visible = false; },
    burst(t, t0, c, size, dur = 0.5) { const u = (t - t0) / dur; if (u < 0 || u > 1) return; for (let i = 0; i < P.length; i++) { const a = H(i) * PI * 2, e = H(i + 3) * 1.2, d = v3(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.8, Math.sin(a) * Math.cos(e)); const p = P[i]; p.visible = true; p.position.copy(c).addScaledVector(d, size * (0.25 + 0.9 * easeOut(u)) * (0.6 + 0.4 * H(i + 9))); p.scale.setScalar(size * 0.3 * (0.5 + 0.6 * H(i + 1)) * Math.sin(PI * Math.min(1, u * 1.3 + 0.1))); } },
    ring(t, t0, c, r0, r1, dur = 0.5, thick = 1) { const u = (t - t0) / dur; if (u < 0 || u > 1) { return; } ring.visible = true; ring.position.copy(c); const r = lerp(r0, r1, easeOut(u)); ring.scale.set(r, r, r * thick); ringM.opacity = 0.95 * (1 - u * u); },
  };
}
