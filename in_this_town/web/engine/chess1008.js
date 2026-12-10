// ep1008 (remake of fiddydinky's "Gotham Chess mates you in real life", YouTube Short vx7hLjIz9dw): the props and the room.
// Everything in metres inside groups the episode scales to the avatars (S units a metre).
//   room(R)            the attic gaming bedroom: walls, sloped ceiling, window, door, bed, rug, shelf, posters -> { door, lamps }
//   desk(R)            desk, monitor (.screen, .cam: the webcam inset), RGB PC, speakers, keyboard, mouse, pad, desk lamp
//   chair()            a black / white racing chair (front +z), seat top at SEAT
//   closet()           a light-oak wardrobe (front +z): .doors[2], .inner
//   rook()             a giant white marble rook (base at y 0), RH tall
//   screens            canvas pages for the monitor: chessSite(state), streamPage(state), livePage()
import * as THREE from 'three';

export const PI = Math.PI;
export const SEAT = 0.5, DESK = { x0: -0.95, x1: 0.95, z0: -3.0, z1: -2.22, top: 0.73 }, MON = { x: 0, y: 1.11, z: -2.78, w: 0.78, h: 0.44 };
export const ROOM = { x0: -3.2, x1: 3.2, z0: -3.0, z1: 3.0, h: 2.7, slopeX: 1.7, lowH: 1.85 };
export const CLOSET = { x: -2.86, z: 1.35, w: 1.3, d: 0.66, h: 2.34 }, DOOR = { x: 1.55, w: 0.9, h: 2.05 }, RH = 1.75;
export const H = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function ctex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export const glow = (color, i = 1.6) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: i, roughness: 0.5 });
export function mesh(par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; par.add(m); return m;
}
export const box = (par, w, h, d, mat, x, y, z, ry = 0) => mesh(par, new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry);
export const cyl = (par, r0, r1, h, mat, x, y, z, seg = 24) => mesh(par, new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
function plane(par, w, h, mat, x, y, z, rx = 0, ry = 0) { const m = mesh(par, new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry); m.castShadow = false; return m; }
export function rbox(par, w, h, d, r, mat, x, y, z) {   // a rounded box (extruded rounded rectangle, bevelled)
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2);
  s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r * 0.6), bevelEnabled: true, bevelSize: r * 0.6, bevelThickness: r * 0.6, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(d - 2 * r * 0.6) / 2); return mesh(par, g, mat, x, y, z);
}

// ---- textures
const oak = (base = '#d8b07c', rep = [1, 1]) => ctex(512, 512, (x, w) => { x.fillStyle = base; x.fillRect(0, 0, w, w); for (let i = 0; i < 140; i++) { x.strokeStyle = `rgba(${H(i) > 0.5 ? '120,74,34' : '255,236,200'},${0.06 + 0.08 * H(i * 3)})`; x.lineWidth = 1 + 3 * H(i * 5); x.beginPath(); const y0 = H(i * 7) * w; x.moveTo(0, y0); for (let k = 1; k <= 8; k++) x.lineTo(k * w / 8, y0 + Math.sin(k * 1.3 + i) * 6 * H(i * 11)); x.stroke(); } }, { repeat: rep });
const floorTex = () => ctex(1024, 1024, (x, w) => { const n = 8; for (let i = 0; i < n; i++) { const c = ['#b98a58', '#a97a4a', '#c29462', '#b08050'][i % 4]; x.fillStyle = c; x.fillRect(0, i * w / n, w, w / n); for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${H(i * 9 + k) > 0.5 ? '255,226,180' : '90,52,20'},0.07)`; x.fillRect(H(k + i) * w, i * w / n + 4 + H(k * 3 + i) * (w / n - 8), 80 + 200 * H(k * 7), 2); } x.fillStyle = 'rgba(60,30,10,0.35)'; x.fillRect(0, i * w / n, w, 3); x.fillRect(((i * 0.37) % 1) * w, i * w / n, 3, w / n); } }, { repeat: [4, 4] });
const wallTex = (c) => ctex(256, 256, (x, w) => { x.fillStyle = c; x.fillRect(0, 0, w, w); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '255,255,255' : '0,0,0'},0.025)`; x.fillRect(H(i * 3) * w, H(i * 7) * w, 2, 2); } }, { repeat: [6, 3] });

export function signTex() {   // the channel sign over the desk: a cream rook on chequers, CHEEKY BOY CHESS
  return ctex(1024, 576, (x, w, h) => {
    x.fillStyle = '#7a5532'; x.fillRect(0, 0, w, h); x.fillStyle = '#5f8cb4'; x.fillRect(22, 22, w - 44, h - 44);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#e8e2cf' : '#9fbad2'; x.fillRect(70 + i * 70, 110 + j * 70, 70, 70); }
    x.save(); x.translate(210, 290); x.fillStyle = '#f1c64a'; x.strokeStyle = '#6b4a10'; x.lineWidth = 8; rookPath(x, 300); x.fill(); x.stroke(); x.restore();
    x.fillStyle = '#ffffff'; x.font = '900 92px ITTInter, Arial Black, Arial'; x.textAlign = 'left'; x.fillText('CHEEKY BOY', 400, 260);
    x.fillStyle = '#f1c64a'; x.fillText('CHESS', 400, 380);
  });
}
function rookPath(x, s) {   // a rook silhouette, centred, s tall
  const u = s / 10; x.beginPath();
  x.moveTo(-3.2 * u, 5 * u); x.lineTo(3.2 * u, 5 * u); x.lineTo(3.2 * u, 4 * u); x.lineTo(2.4 * u, 3.4 * u); x.lineTo(1.8 * u, -2 * u); x.lineTo(2.6 * u, -2.6 * u);
  x.lineTo(2.6 * u, -5 * u); x.lineTo(1.6 * u, -5 * u); x.lineTo(1.6 * u, -4.2 * u); x.lineTo(0.5 * u, -4.2 * u); x.lineTo(0.5 * u, -5 * u); x.lineTo(-0.5 * u, -5 * u);
  x.lineTo(-0.5 * u, -4.2 * u); x.lineTo(-1.6 * u, -4.2 * u); x.lineTo(-1.6 * u, -5 * u); x.lineTo(-2.6 * u, -5 * u); x.lineTo(-2.6 * u, -2.6 * u); x.lineTo(-1.8 * u, -2 * u);
  x.lineTo(-2.4 * u, 3.4 * u); x.lineTo(-3.2 * u, 4 * u); x.closePath();
}
export function coverTex(title, c1, c2) {
  return ctex(512, 640, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 10; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(w / 2, h * 0.4, 40 + i * 34, 0, 7); x.stroke(); } x.fillStyle = '#fff'; x.font = '900 56px ITTInter, Arial Black, Arial'; x.textAlign = 'center'; x.fillText(title, w / 2, h * 0.88); });
}
export function tftvTex() { return ctex(512, 640, (x, w, h) => { x.fillStyle = '#ffd23a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8402a'; x.fillRect(20, 20, w - 40, h - 40); x.fillStyle = '#fff'; x.font = '900 120px ITTInter, Arial Black, Arial'; x.textAlign = 'center'; x.fillText('TOY', w / 2, h * 0.36); x.fillText('FAN', w / 2, h * 0.58); x.fillStyle = '#ffd23a'; x.fillText('TV', w / 2, h * 0.8); }); }

// ---- the room
export function room(R) {
  const O = {};
  const { x0, x1, z0, z1, h, slopeX, lowH } = ROOM, W = x1 - x0, D = z1 - z0;
  plane(R, W + 0.4, D + 0.4, std('#ffffff', { map: floorTex(), roughness: 0.62 }), 0, 0, 0, -PI / 2).receiveShadow = true;
  const wm = std('#ffffff', { map: wallTex('#cdd6e2'), roughness: 0.92 }), wm2 = std('#ffffff', { map: wallTex('#e6e2da'), roughness: 0.92 });
  plane(R, W, h, wm, 0, h / 2, z0);                                   // back wall (the desk)
  plane(R, W, h, wm2, 0, h / 2, z1, 0, PI);                           // front wall (the door)
  plane(R, D, h, wm2, x0, h / 2, 0, 0, PI / 2);                       // left wall (the closet)
  plane(R, D, lowH, wm, x1, lowH / 2, 0, 0, -PI / 2);                 // right knee wall (the window)
  // ceiling: flat to slopeX, then down to the knee wall
  plane(R, slopeX - x0, D, std('#f2efe8', { roughness: 0.95 }), (x0 + slopeX) / 2, h, 0, PI / 2);
  const sl = Math.hypot(x1 - slopeX, h - lowH), sm = plane(R, sl, D, std('#efebe2', { roughness: 0.95 }), (slopeX + x1) / 2, (h + lowH) / 2, 0, PI / 2);
  sm.rotation.set(PI / 2, 0, -Math.atan2(h - lowH, x1 - slopeX), 'ZYX');
  // the gable walls under the slope (triangles closing the back and front)
  for (const z of [z0 + 0.001, z1 - 0.001]) { const s = new THREE.Shape(); s.moveTo(slopeX, h); s.lineTo(x1, lowH); s.lineTo(x1, h + 0.01); s.lineTo(slopeX, h + 0.01); const m = mesh(R, new THREE.ShapeGeometry(s), std('#cdd6e2', { side: THREE.DoubleSide }), 0, 0, z); m.castShadow = false; }
  // skirting
  const sk = std('#f4f1ea', { roughness: 0.6 });
  box(R, W, 0.09, 0.02, sk, 0, 0.045, z0 + 0.01); box(R, W, 0.09, 0.02, sk, 0, 0.045, z1 - 0.01); box(R, 0.02, 0.09, D, sk, x0 + 0.01, 0.045, 0); box(R, 0.02, 0.09, D, sk, x1 - 0.01, 0.045, 0);
  // window in the knee wall: frame, bright sky glass
  const wz = -0.85, wy = 1.18, ww = 1.15, wh = 0.62, fr = std('#f8f8f6', { roughness: 0.5 });
  const sky = ctex(512, 288, (x, w, hh) => { const g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#7fb6ec'); g.addColorStop(1, '#ffe3bf'); x.fillStyle = g; x.fillRect(0, 0, w, hh); for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(255,255,255,0.75)'; const cx = H(i) * w, cy = 40 + H(i * 3) * 120; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + k * 22, cy + Math.sin(k) * 8, 22 + 10 * H(i + k), 0, 7); x.fill(); } } x.fillStyle = '#7fa860'; x.fillRect(0, hh * 0.82, w, hh); x.fillStyle = '#5d8a48'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(H(i * 5) * w, hh * 0.82, 30 + 30 * H(i), PI, 0); x.fill(); } });
  const gl = plane(R, ww, wh, new THREE.MeshBasicMaterial({ map: sky, color: '#ffffff' }), x1 - 0.01, wy, wz, 0, -PI / 2); gl.receiveShadow = false;
  box(R, 0.06, 0.06, ww + 0.12, fr, x1 - 0.03, wy + wh / 2 + 0.03, wz); box(R, 0.06, 0.06, ww + 0.12, fr, x1 - 0.03, wy - wh / 2 - 0.03, wz);
  box(R, 0.06, wh, 0.06, fr, x1 - 0.03, wy, wz - ww / 2 - 0.03); box(R, 0.06, wh, 0.06, fr, x1 - 0.03, wy, wz + ww / 2 + 0.03); box(R, 0.05, wh, 0.04, fr, x1 - 0.03, wy, wz);
  box(R, 0.16, 0.035, ww + 0.2, fr, x1 - 0.08, wy - wh / 2 - 0.06, wz);
  // the door (front wall, +z): frame, leaf, handle
  const dm = std('#f4f0e8', { roughness: 0.55 });
  O.door = new THREE.Group(); O.door.position.set(DOOR.x - DOOR.w / 2, 0, z1 - 0.03); R.add(O.door);
  rbox(O.door, DOOR.w - 0.02, DOOR.h - 0.02, 0.045, 0.01, dm, DOOR.w / 2, DOOR.h / 2, 0);
  for (const [px, py, pw, ph] of [[0.22, 1.45, 0.3, 0.7], [0.66, 1.45, 0.3, 0.7], [0.22, 0.5, 0.3, 0.7], [0.66, 0.5, 0.3, 0.7]]) box(O.door, pw, ph, 0.012, std('#ece6db'), px, py, -0.03);
  cyl(O.door, 0.025, 0.025, 0.05, std('#c9ccd2', { metalness: 0.9, roughness: 0.25 }), DOOR.w - 0.1, 1.0, -0.05).rotation.x = PI / 2;
  box(R, 0.06, DOOR.h + 0.06, 0.05, fr, DOOR.x - DOOR.w / 2 - 0.03, (DOOR.h + 0.06) / 2, z1 - 0.025); box(R, 0.06, DOOR.h + 0.06, 0.05, fr, DOOR.x + DOOR.w / 2 + 0.03, (DOOR.h + 0.06) / 2, z1 - 0.025); box(R, DOOR.w + 0.12, 0.06, 0.05, fr, DOOR.x, DOOR.h + 0.03, z1 - 0.025);
  // bed along the knee wall
  { const g = new THREE.Group(); g.position.set(x1 - 0.55, 0, 1.55); R.add(g); const wd = std('#ffffff', { map: oak('#cfa676'), roughness: 0.6 });
    box(g, 1.0, 0.28, 2.05, wd, 0, 0.18, 0); rbox(g, 0.94, 0.2, 1.98, 0.05, std('#f6f4f0', { roughness: 0.9 }), 0, 0.42, 0);
    rbox(g, 0.98, 0.12, 1.45, 0.05, std('#4a6f9a', { roughness: 0.95 }), 0, 0.55, 0.28); rbox(g, 0.55, 0.13, 0.34, 0.06, std('#ffffff', { roughness: 0.95 }), 0, 0.58, -0.78);
    box(g, 1.02, 0.7, 0.06, wd, 0, 0.45, -1.02); }
  // rug under the chair
  { const rt = ctex(512, 512, (x, w) => { x.fillStyle = '#3c5c78'; x.fillRect(0, 0, w, w); x.strokeStyle = '#5f86a6'; x.lineWidth = 14; x.strokeRect(30, 30, w - 60, w - 60); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '255,255,255' : '0,0,0'},0.05)`; x.fillRect(H(i * 3) * w, H(i * 7) * w, 2, 2); } });
    const r = plane(R, 2.0, 1.7, std('#ffffff', { map: rt, roughness: 1 }), 0.15, 0.006, -1.4, -PI / 2); r.receiveShadow = true; }
  // shelf on the left wall with books, a plant; the easter eggs on the back wall
  { const g = new THREE.Group(); g.position.set(x0 + 0.13, 1.55, -1.6); R.add(g); const wd = std('#ffffff', { map: oak('#c69a66') });
    box(g, 0.24, 0.03, 1.0, wd, 0, 0, 0); box(g, 0.24, 0.03, 1.0, wd, 0, 0.36, 0);
    const bc = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#8e44ad', '#e67e22', '#34495e'];
    for (let i = 0; i < 9; i++) { const hh = 0.2 + 0.08 * H(i); box(g, 0.17, hh, 0.045, std(bc[i % 7], { roughness: 0.8 }), 0, 0.015 + hh / 2, -0.42 + i * 0.05); }
    cyl(g, 0.06, 0.05, 0.1, std('#f2efe8'), 0, 0.42, 0.3); for (let i = 0; i < 7; i++) { const l = mesh(g, new THREE.SphereGeometry(0.07, 8, 6), std('#4f9a4a', { roughness: 0.8 }), Math.cos(i) * 0.04, 0.52 + 0.04 * H(i), 0.3 + Math.sin(i * 2) * 0.05); l.scale.set(0.6, 1, 0.6); }
    // chess trophy
    cyl(g, 0.05, 0.06, 0.03, std('#d9b25a', { metalness: 0.8, roughness: 0.3 }), 0, 0.05, 0.3); cyl(g, 0.02, 0.035, 0.14, std('#d9b25a', { metalness: 0.8, roughness: 0.3 }), 0, 0.13, 0.3); }
  O.tftv = plane(R, 0.36, 0.45, std('#ffffff', { map: tftvTex(), roughness: 0.7 }), -2.25, 1.75, z0 + 0.012);
  O.cover = plane(R, 0.36, 0.45, std('#ffffff', { map: coverTex('CHECK MATE', '#ff8a3c', '#c83a7a'), roughness: 0.7 }), -1.75, 1.62, z0 + 0.012);
  O.cover2 = plane(R, 0.36, 0.45, std('#ffffff', { map: coverTex('ROOK & ROLL', '#3cc8ff', '#5a3ad8'), roughness: 0.7 }), 2.0, 1.45, z0 + 0.012);
  // ceiling light
  cyl(R, 0.22, 0.22, 0.04, glow('#fff1d6', 1.2), -0.6, h - 0.02, -0.4, 32);
  return O;
}

// ---- the desk set
export function desk(R) {
  const O = {}, { x0, x1, z0, z1, top } = DESK, wd = std('#ffffff', { map: oak('#d6b07e', [2, 1]), roughness: 0.55 }), metal = std('#2a2c30', { metalness: 0.6, roughness: 0.4 });
  box(R, x1 - x0, 0.035, z1 - z0, wd, 0, top - 0.0175, (z0 + z1) / 2);
  for (const x of [x0 + 0.08, x1 - 0.08]) { box(R, 0.06, top - 0.035, 0.06, metal, x, (top - 0.035) / 2, z0 + 0.12); box(R, 0.06, top - 0.035, 0.06, metal, x, (top - 0.035) / 2, z1 - 0.1); box(R, 0.05, 0.04, z1 - z0 - 0.15, metal, x, 0.05, (z0 + z1) / 2); }
  // monitor
  const m = new THREE.Group(); m.position.set(MON.x, MON.y, MON.z); R.add(m); O.mon = m;
  rbox(m, MON.w + 0.03, MON.h + 0.03, 0.03, 0.008, std('#121316', { roughness: 0.4 }), 0, 0, -0.015);
  box(m, 0.3, 0.16, 0.05, std('#16171a'), 0, 0, -0.05);
  box(R, 0.05, MON.y - top - 0.1, 0.03, std('#1b1c20', { metalness: 0.5, roughness: 0.35 }), MON.x, (MON.y + top) / 2 - 0.05, MON.z - 0.07);
  rbox(R, 0.28, 0.012, 0.18, 0.004, std('#1b1c20', { metalness: 0.5, roughness: 0.35 }), MON.x, top + 0.006, MON.z - 0.04);
  O.screenMat = new THREE.MeshBasicMaterial({ color: '#e8e8e8' });
  O.screen = plane(m, MON.w, MON.h, O.screenMat, 0, 0, 0.002); O.screen.receiveShadow = false;
  O.camMat = new THREE.MeshBasicMaterial({ color: '#e8e8e8' });
  O.cam = plane(m, 1, 1, O.camMat, 0, 0, 0.004); O.cam.visible = false; O.cam.receiveShadow = false;
  // PC tower with RGB fans (glass side facing -x, toward the monitor; the front +z)
  const pc = new THREE.Group(); pc.position.set(0.7, top, -2.68); R.add(pc); O.fans = [];
  box(pc, 0.22, 0.47, 0.44, std('#141518', { roughness: 0.45, metalness: 0.3 }), 0, 0.235, 0);
  box(pc, 0.005, 0.43, 0.4, new THREE.MeshStandardMaterial({ color: '#202630', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.35 }), -0.113, 0.235, 0);
  for (let i = 0; i < 3; i++) { const f = mesh(pc, new THREE.TorusGeometry(0.06, 0.008, 8, 32), glow('#ff3cc8', 2.2), 0, 0.36 - i * 0.125, 0.222); O.fans.push(f); cyl(pc, 0.05, 0.05, 0.01, std('#0a0a0c'), 0, 0.36 - i * 0.125, 0.218).rotation.x = PI / 2; }
  box(pc, 0.004, 0.012, 0.36, glow('#3cc8ff', 2), -0.106, 0.44, 0); box(pc, 0.12, 0.08, 0.2, std('#2b2f36', { metalness: 0.6 }), -0.03, 0.3, -0.05); box(pc, 0.14, 0.05, 0.3, std('#7a1a24'), -0.04, 0.12, 0); O.fans.push(...pc.children.filter((c) => c.material.emissive && c.geometry.type === 'BoxGeometry'));
  // speakers
  for (const sx of [-0.55, 0.43]) { const s = new THREE.Group(); s.position.set(sx, top, -2.66); R.add(s); rbox(s, 0.11, 0.2, 0.13, 0.01, std('#17181b', { roughness: 0.5 }), 0, 0.1, 0); cyl(s, 0.035, 0.035, 0.01, std('#2a2b2f', { roughness: 0.3 }), 0, 0.125, 0.066).rotation.x = PI / 2; cyl(s, 0.018, 0.018, 0.01, std('#3a3b40'), 0, 0.055, 0.066).rotation.x = PI / 2; mesh(s, new THREE.TorusGeometry(0.038, 0.004, 6, 24), glow('#3cc8ff', 1.6), 0, 0.125, 0.07); }
  // mouse pad (dark, purple neon lines), keyboard with RGB keys, mouse
  const pad = ctex(1024, 512, (x, w, h) => { x.fillStyle = '#0c0d18'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a3cff'; x.lineWidth = 4; x.shadowColor = '#8a5cff'; x.shadowBlur = 10; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(H(i) * w, 0); x.lineTo(H(i * 3) * w, h * 0.5); x.lineTo(H(i * 5) * w, h); x.stroke(); } });
  plane(R, 0.95, 0.4, std('#ffffff', { map: pad, roughness: 0.9, emissive: '#ffffff', emissiveMap: pad, emissiveIntensity: 0.35 }), 0.02, top + 0.002, -2.47, -PI / 2).receiveShadow = true;
  const kb = new THREE.Group(); kb.position.set(-0.2, top + 0.004, -2.33); R.add(kb); O.kb = kb;
  rbox(kb, 0.46, 0.022, 0.15, 0.006, std('#1a1b1e', { roughness: 0.5 }), 0, 0.011, 0);
  { const n = 15 * 5, km = new THREE.InstancedMesh(new THREE.BoxGeometry(0.024, 0.012, 0.024), std('#ffffff', { roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.55 }), n); const m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) { const i = r * 15 + k; m4.makeTranslation(-0.2 + k * 0.0285, 0.026, -0.058 + r * 0.029); km.setMatrixAt(i, m4); c.setHSL(((k / 15) * 0.85 + r * 0.04) % 1, 0.85, 0.42); km.setColorAt(i, c); }
    km.castShadow = true; km.receiveShadow = true; kb.add(km); }
  O.mouse = new THREE.Group(); O.mouse.position.set(0.42, top + 0.004, -2.33); R.add(O.mouse); { const mm = mesh(O.mouse, new THREE.SphereGeometry(0.035, 20, 12), std('#16171a', { roughness: 0.35 }), 0, 0.012, 0); mm.scale.set(0.95, 0.55, 1.45); mesh(O.mouse, new THREE.TorusGeometry(0.03, 0.003, 6, 20), glow('#ff3cc8', 1.4), 0, 0.008, 0).rotation.x = PI / 2; }
  // headset on a stand, mug, a desk lamp (warm)
  { const g = new THREE.Group(); g.position.set(-0.75, top, -2.55); R.add(g); cyl(g, 0.05, 0.06, 0.01, metal, 0, 0.005, 0); cyl(g, 0.008, 0.008, 0.3, metal, 0, 0.15, 0); const hb = mesh(g, new THREE.TorusGeometry(0.08, 0.012, 8, 24, PI), std('#1c1d21'), 0, 0.3, 0); hb.rotation.y = PI / 2; for (const s of [-1, 1]) { const cup = cyl(g, 0.045, 0.045, 0.035, std('#222328'), 0, 0.23, s * 0.08); cup.rotation.x = PI / 2; } }
  { const g = new THREE.Group(); g.position.set(-0.62, top, -2.62); R.add(g); cyl(g, 0.035, 0.03, 0.09, std('#e9573f', { roughness: 0.4 }), 0, 0.045, 0); mesh(g, new THREE.TorusGeometry(0.025, 0.007, 6, 14), std('#e9573f'), 0.035, 0.05, 0).rotation.y = 0; }
  { const g = new THREE.Group(); g.position.set(-0.82, top, -2.85); R.add(g); cyl(g, 0.07, 0.08, 0.02, metal, 0, 0.01, 0); const a = cyl(g, 0.01, 0.01, 0.42, metal, 0.05, 0.22, 0.03); a.rotation.z = -0.25; const sh = mesh(g, new THREE.ConeGeometry(0.08, 0.11, 20, 1, true), std('#2a2c30', { side: THREE.DoubleSide }), 0.12, 0.43, 0.06); sh.rotation.z = -0.6; mesh(g, new THREE.SphereGeometry(0.03, 12, 8), glow('#ffd29a', 3), 0.13, 0.4, 0.06); O.lampP = new THREE.Vector3(-0.69, top + 0.38, -2.79); }
  // the LED strip behind the desk (warm amber + a little violet)
  box(R, 1.8, 0.012, 0.012, glow('#ffb260', 2.2), 0, top - 0.04, z0 + 0.02);
  // the sign above the monitor
  { const g = new THREE.Group(); g.position.set(0, 1.98, z0 + 0.02); R.add(g); box(g, 1.18, 0.68, 0.03, std('#6b4a2c'), 0, 0, 0); plane(g, 1.12, 0.62, std('#ffffff', { map: signTex(), roughness: 0.6 }), 0, 0, 0.017); }
  return O;
}

// ---- the racing chair: front +z, seat top at SEAT
export function chair() {
  const g = new THREE.Group(), blk = std('#141416', { roughness: 0.55 }), wht = std('#f2f2f0', { roughness: 0.5 }), met = std('#1c1d20', { metalness: 0.6, roughness: 0.35 });
  const top = new THREE.Group(); g.add(top); g.top = top;
  rbox(top, 0.5, 0.09, 0.5, 0.035, blk, 0, SEAT - 0.045, 0);
  for (const s of [-1, 1]) rbox(top, 0.07, 0.12, 0.5, 0.03, wht, s * 0.27, SEAT - 0.02, 0);
  const back = new THREE.Group(); back.position.set(0, SEAT, -0.24); back.rotation.x = -0.12; top.add(back);
  rbox(back, 0.46, 0.6, 0.09, 0.04, blk, 0, 0.33, 0); for (const s of [-1, 1]) rbox(back, 0.08, 0.56, 0.1, 0.035, wht, s * 0.24, 0.31, 0.005);
  rbox(back, 0.26, 0.1, 0.06, 0.03, std('#1d1d22'), 0, 0.5, 0.06);
  const logo = ctex(256, 64, (x, w, h) => { x.fillStyle = '#141416'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2f2f0'; x.font = '900 38px ITTInter, Arial Black, Arial'; x.textAlign = 'center'; x.fillText('CHECKMATE', w / 2, 46); });
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.055), std('#ffffff', { map: logo })); lb.position.set(0, 0.42, -0.047); lb.rotation.y = PI; back.add(lb);
  for (const s of [-1, 1]) { box(top, 0.04, 0.2, 0.04, met, s * 0.29, SEAT + 0.05, 0.02); rbox(top, 0.07, 0.03, 0.26, 0.012, blk, s * 0.29, SEAT + 0.16, 0.03); }
  cyl(g, 0.03, 0.03, SEAT - 0.16, met, 0, (SEAT - 0.16) / 2 + 0.08, 0);
  for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5, leg = box(g, 0.05, 0.035, 0.32, met, Math.sin(a) * 0.16, 0.085, Math.cos(a) * 0.16, a); void leg; const w = mesh(g, new THREE.SphereGeometry(0.035, 12, 8), blk, Math.sin(a) * 0.31, 0.035, Math.cos(a) * 0.31); w.scale.set(0.7, 1, 1); }
  return g;
}

// ---- the wardrobe: front +z, its floor at y 0.06
export function closet() {
  const g = new THREE.Group(), { w, d, h } = CLOSET, wd = std('#ffffff', { map: oak('#e0bc8c'), roughness: 0.55 }), dark = std('#ffffff', { map: oak('#b88c5c'), roughness: 0.7 });
  box(g, 0.025, h, d, wd, -w / 2 + 0.0125, h / 2, 0); box(g, 0.025, h, d, wd, w / 2 - 0.0125, h / 2, 0);
  box(g, w, 0.03, d, wd, 0, h - 0.015, 0); box(g, w, 0.06, d, wd, 0, 0.03, 0); box(g, w, h, 0.015, dark, 0, h / 2, -d / 2 + 0.008);
  box(g, w - 0.05, 0.022, d - 0.03, wd, 0, h - 0.33, 0); cyl(g, 0.012, 0.012, w - 0.05, std('#c9ccd2', { metalness: 0.9, roughness: 0.25 }), 0, h - 0.4, 0.0).rotation.z = PI / 2;
  for (let i = 0; i < 5; i++) { const hx = -0.42 + i * 0.2; const hg = mesh(g, new THREE.TorusGeometry(0.1, 0.006, 4, 16, PI), std('#5b4a3a'), hx, h - 0.48, 0); hg.rotation.y = PI / 2; hg.rotation.order = 'YXZ'; }
  g.doors = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * (w / 2 - 0.01), 0, d / 2 + 0.012); g.add(p); const leaf = rbox(p, w / 2 - 0.015, h - 0.02, 0.024, 0.006, wd, -s * (w / 4 - 0.005), h / 2, 0); leaf.material = wd; box(p, 0.02, 0.22, 0.02, std('#c9ccd2', { metalness: 0.9, roughness: 0.25 }), -s * (w / 2 - 0.08), h / 2 + 0.05, 0.022); return p; });
  return g;
}

// ---- the giant rook (white marble), base at 0, RH tall
export function rook() {
  const g = new THREE.Group(), r = 0.5, prof = [[0, 0], [r, 0], [r, 0.08], [r * 0.92, 0.12], [r * 0.95, 0.18], [r * 0.78, 0.26], [r * 0.7, 0.3], [r * 0.56, 0.42], [r * 0.5, 0.9], [r * 0.52, 1.2], [r * 0.66, 1.3], [r * 0.7, 1.36], [r * 0.7, 1.4], [r * 0.73, 1.44], [r * 0.73, 1.56], [0, 1.56]];
  const marble = ctex(512, 512, (x, w) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(150,150,160,0.25)'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { x.beginPath(); let y = H(i) * w; x.moveTo(0, y); for (let k = 1; k < 12; k++) { y += (H(i * 7 + k) - 0.5) * 60; x.lineTo(k * w / 11, y); } x.stroke(); } });
  const mat = std('#ffffff', { map: marble, roughness: 0.28, metalness: 0.02 }); g.mat = mat;
  mesh(g, new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b * (RH / 1.75))), 48), mat);
  const ty = 1.56 * (RH / 1.75);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, m = mesh(g, new THREE.BoxGeometry(0.2, 0.2, 0.17), mat, Math.cos(a) * r * 0.6, ty + 0.09, Math.sin(a) * r * 0.6); m.rotation.y = -a; }
  return g;
}

// ---- chess pages for the monitor
const FILES = 'abcdefgh';
export function boardFrom(rows) { return rows.map((r) => { const out = []; for (const ch of r) if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(null); else out.push(ch); return out; }); }
export function movePiece(b, from, to) { const c = b.map((r) => r.slice()); const [f0, r0] = [FILES.indexOf(from[0]), 8 - +from[1]], [f1, r1] = [FILES.indexOf(to[0]), 8 - +to[1]]; c[r1][f1] = c[r0][f0]; c[r0][f0] = null; return c; }
const sq = (s) => [FILES.indexOf(s[0]), 8 - +s[1]];
function piece(x, p, cx, cy, s) {
  const white = p === p.toUpperCase(), t = p.toLowerCase(), u = s / 10;
  x.save(); x.translate(cx, cy); x.fillStyle = white ? '#fbfbf8' : '#2a2a2c'; x.strokeStyle = white ? '#2e2e30' : '#0a0a0a'; x.lineWidth = s * 0.045; x.lineJoin = 'round';
  const base = () => { x.beginPath(); x.moveTo(-3.3 * u, 4 * u); x.lineTo(3.3 * u, 4 * u); x.lineTo(3 * u, 3.1 * u); x.lineTo(-3 * u, 3.1 * u); x.closePath(); x.fill(); x.stroke(); };
  const body = (w0, w1, y0, y1) => { x.beginPath(); x.moveTo(-w0 * u, y0 * u); x.lineTo(w0 * u, y0 * u); x.lineTo(w1 * u, y1 * u); x.lineTo(-w1 * u, y1 * u); x.closePath(); x.fill(); x.stroke(); };
  const ball = (y, r) => { x.beginPath(); x.arc(0, y * u, r * u, 0, 7); x.fill(); x.stroke(); };
  if (t === 'p') { body(2.2, 0.9, 3.1, -0.6); ball(-1.6, 1.6); base(); }
  else if (t === 'r') { x.save(); x.scale(0.8, 0.8); x.translate(0, -0.6 * u); rookPath(x, s * 0.92); x.fill(); x.stroke(); x.restore(); }
  else if (t === 'b') { body(2.4, 1.0, 3.1, -0.5); x.beginPath(); x.ellipse(0, -1.8 * u, 1.7 * u, 2.3 * u, 0, 0, 7); x.fill(); x.stroke(); ball(-4.3, 0.6); base(); }
  else if (t === 'n') { x.beginPath(); x.moveTo(-2.6 * u, 3.4 * u); x.lineTo(2.8 * u, 3.4 * u); x.lineTo(2.4 * u, -1 * u); x.quadraticCurveTo(2.4 * u, -4.2 * u, -0.6 * u, -4.4 * u); x.lineTo(-1.2 * u, -3.4 * u); x.lineTo(-3.4 * u, -1.2 * u); x.lineTo(-3 * u, 0.2 * u); x.lineTo(-1.2 * u, -0.6 * u); x.lineTo(-2.6 * u, 3.4 * u); x.closePath(); x.fill(); x.stroke(); base(); x.fillStyle = white ? '#2e2e30' : '#ddd'; x.beginPath(); x.arc(0.2 * u, -2.4 * u, 0.45 * u, 0, 7); x.fill(); }
  else if (t === 'q') { body(2.6, 1.6, 3.1, -1.4); x.beginPath(); x.moveTo(-3 * u, -1.4 * u); for (let i = 0; i <= 4; i++) { const px = -3 + i * 1.5; x.lineTo(px * u, -3.6 * u); x.lineTo((px + 0.75) * u, -1.8 * u); } x.lineTo(3 * u, -1.4 * u); x.closePath(); x.fill(); x.stroke(); for (let i = 0; i <= 4; i++) { x.beginPath(); x.arc((-3 + i * 1.5) * u, -3.9 * u, 0.5 * u, 0, 7); x.fill(); x.stroke(); } base(); }
  else if (t === 'k') { body(2.6, 1.8, 3.1, -1.6); x.beginPath(); x.ellipse(0, -1.9 * u, 2.4 * u, 0.9 * u, 0, 0, 7); x.fill(); x.stroke(); x.lineWidth = s * 0.07; x.beginPath(); x.moveTo(0, -2.6 * u); x.lineTo(0, -4.8 * u); x.moveTo(-0.9 * u, -3.9 * u); x.lineTo(0.9 * u, -3.9 * u); x.stroke(); base(); }
  x.restore();
}
export function drawBoard(x, b, ox, oy, size, { hl = [], red = null, coords = true } = {}) {
  const s = size / 8;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { x.fillStyle = (r + f) % 2 ? '#b58863' : '#f0d9b5'; x.fillRect(ox + f * s, oy + r * s, s, s); }
  for (const h of hl) { const [f, r] = sq(h); x.fillStyle = 'rgba(205,210,106,0.75)'; x.fillRect(ox + f * s, oy + r * s, s, s); }
  if (red) { const [f, r] = sq(red); x.fillStyle = 'rgba(230,40,40,0.55)'; x.fillRect(ox + f * s, oy + r * s, s, s); }
  if (coords) { x.font = `700 ${Math.round(s * 0.2)}px Arial`; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f0d9b5' : '#b58863'; x.fillText(String(8 - i), ox + 3, oy + i * s + s * 0.24); x.fillStyle = i % 2 ? '#b58863' : '#f0d9b5'; x.fillText(FILES[i], ox + i * s + s * 0.8, oy + size - 4); } }
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (b[r][f]) piece(x, b[r][f], ox + f * s + s / 2, oy + r * s + s * 0.48, s);
  if (red) { const [f, r] = sq(red); x.fillStyle = '#e02a2a'; x.beginPath(); x.arc(ox + (f + 1) * s - s * 0.12, oy + r * s + s * 0.12, s * 0.2, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `900 ${Math.round(s * 0.24)}px Arial`; x.textAlign = 'center'; x.fillText('??', ox + (f + 1) * s - s * 0.12, oy + r * s + s * 0.2); x.textAlign = 'left'; }
}
function rr(x, X, Y, w, h, r, fill) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); x.fillStyle = fill; x.fill(); }
function browser(x, w, title) { x.fillStyle = '#202124'; x.fillRect(0, 0, w, 44); rr(x, 14, 8, 220, 30, 8, '#35363a'); x.fillStyle = '#e8eaed'; x.font = '500 16px Arial'; x.fillText(title, 30, 28); rr(x, 260, 8, w - 280, 28, 14, '#2b2c30'); x.fillStyle = '#9aa0a6'; x.fillText('chess.local/game/live', 280, 27); }
const B0 = boardFrom(['r1b2rk1', 'pp3ppp', '2nqpn2', '3p4', '3P4', '2NB1N2', 'PPQ2PPP', 'R3R1K1']);
export const POS = { b0: B0, b1: movePiece(B0, 'e1', 'e6'), b2: movePiece(movePiece(movePiece(B0, 'e1', 'e6'), 'f7', 'e6'), 'c2', 'h7'), b3: movePiece(movePiece(movePiece(movePiece(B0, 'e1', 'e6'), 'f7', 'e6'), 'c2', 'h7'), 'd6', 'h2') };
export function chessSite(state) {   // the player's own game: a dark chess site
  return ctex(1280, 720, (x, w, h) => {
    x.fillStyle = '#262421'; x.fillRect(0, 0, w, h); browser(x, w, 'Live Chess');
    x.fillStyle = '#1e1c1a'; x.fillRect(0, 44, 64, h); for (let i = 0; i < 7; i++) rr(x, 14, 70 + i * 56, 36, 36, 8, i === 0 ? '#81b64c' : '#3a3734');
    const bs = 620, ox = 300, oy = 72;
    const b = state === 0 ? POS.b0 : state === 1 ? POS.b1 : state === 2 ? POS.b2 : POS.b3;
    drawBoard(x, b, ox, oy, bs, { hl: state === 1 ? ['e1', 'e6'] : state === 2 ? ['c2', 'h7'] : state === 3 ? ['d6', 'h2'] : ['f6', 'e4'], red: state === 2 ? 'h7' : null });
    x.font = '700 18px Arial'; x.fillStyle = '#e8e6e3'; x.fillText('Opponent (1187)', ox, 64); x.fillText('CheekyBoy (1212)', ox, oy + bs + 24);
    rr(x, ox + bs - 110, 50, 110, 22, 4, '#3a3734'); x.fillStyle = '#e8e6e3'; x.fillText(state >= 3 ? '0:41' : '2:13', ox + bs - 80, 67);
    rr(x, ox + bs - 110, oy + bs + 6, 110, 24, 4, '#e8e6e3'); x.fillStyle = '#262421'; x.fillText(state >= 3 ? '0:58' : '1:47', ox + bs - 80, oy + bs + 25);
    rr(x, 950, 72, 310, 620, 6, '#21201d'); x.fillStyle = '#bdbab6'; x.font = '700 18px Arial'; x.fillText('Moves', 970, 104);
    const mv = ['d4 d5', 'c4 e6', 'Nc3 Nf6', 'Nf3 c5', 'e3 Nc6', 'Bd3 Bd6', 'O-O O-O', 'Qc2 Qd6', 'Re1 ...'];
    if (state >= 1) mv[8] = 'Rxe6!? fxe6'; if (state >= 2) mv.push('Qxh7+?? Nxh7'); if (state >= 3) mv.push('... Qxh2#');
    x.font = '500 17px Arial'; mv.forEach((m, i) => { if (i % 2 === 0) { x.fillStyle = '#2a2926'; x.fillRect(960, 120 + i * 30, 290, 30); } x.fillStyle = m.includes('??') ? '#ff6a5a' : m.includes('!?') ? '#7fc0ff' : '#d8d5d0'; x.fillText(`${i + 1}. ${m}`, 975, 141 + i * 30); });
    if (state >= 3) { rr(x, ox + 110, oy + 200, 400, 210, 12, 'rgba(32,30,28,0.96)'); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 40px Arial'; x.fillText('You Lost', ox + 310, oy + 262); x.fillStyle = '#bdbab6'; x.font = '500 20px Arial'; x.fillText('by checkmate', ox + 310, oy + 296); rr(x, ox + 170, oy + 330, 280, 50, 8, '#81b64c'); x.fillStyle = '#fff'; x.font = '900 22px Arial'; x.fillText('New Game', ox + 310, oy + 363); x.textAlign = 'left'; }
  });
}
export const CAMR = { x: 700, y: 120, w: 548, h: 308 };   // the webcam inset, in page pixels
export function streamPage(state, live) {   // the streamer's page: board left, his webcam (a separate plane) right, chat
  return ctex(1280, 720, (x, w, h) => {
    x.fillStyle = '#18181b'; x.fillRect(0, 0, w, h); browser(x, w, live ? 'GOTHAM - LIVE' : 'GOTHAM - LIVE');
    x.fillStyle = '#0e0e10'; x.fillRect(0, 44, w, 56); rr(x, 20, 56, 36, 36, 18, '#ffd23a'); x.fillStyle = '#fff'; x.font = '900 22px Arial'; x.fillText('GOTHAM', 70, 74); x.fillStyle = '#adadb8'; x.font = '500 15px Arial'; x.fillText(live ? 'Just Chatting  ·  31,204 watching' : 'Guess The Elo  ·  31,204 watching', 70, 93);
    rr(x, w - 110, 60, 70, 26, 4, '#e91916'); x.fillStyle = '#fff'; x.font = '900 16px Arial'; x.fillText('LIVE', w - 96, 79);
    const bs = 560; drawBoard(x, state >= 1 ? POS.b1 : POS.b0, 40, 120, bs, { hl: state >= 1 ? ['e1', 'e6'] : ['f6', 'e4'], coords: false });
    rr(x, 40, 120 + bs + 8, bs, 30, 4, '#26262c'); x.fillStyle = '#ffd23a'; x.font = '900 20px Arial'; x.fillText(live ? 'BRB' : 'GUESS THE ELO', 54, 120 + bs + 30);
    rr(x, CAMR.x - 4, CAMR.y - 4, CAMR.w + 8, CAMR.h + 8, 6, '#ffd23a');
    x.fillStyle = '#0e0e10'; x.fillRect(CAMR.x, CAMR.y + CAMR.h + 14, CAMR.w, 260);
    const chat = live ? [['kn1ght', 'where did he go??', '#ff7f50'], ['pawnstar', 'he just LEFT', '#7fff7f'], ['rookie77', 'cheekyboy run', '#7fbfff'], ['zugzwang', 'he is coming for you', '#ff7fff'], ['elo_420', 'chat he took the rook', '#ffd23a'], ['blitzkid', 'LMAOOO', '#7fffd4']]
      : [['kn1ght', 'cheekyboy is 1200 easy', '#ff7f50'], ['pawnstar', 'rook sac incoming', '#7fff7f'], ['rookie77', 'he is watching you lol', '#7fbfff'], ['zugzwang', 'GOTHAM IS HERE', '#ff7fff'], ['elo_420', '800 elo', '#ffd23a'], ['blitzkid', 'W stream', '#7fffd4']];
    x.font = '700 17px Arial'; chat.forEach(([n, m, c], i) => { x.fillStyle = c; x.fillText(n + ':', CAMR.x + 12, CAMR.y + CAMR.h + 44 + i * 36); x.fillStyle = '#efeff1'; x.font = '500 17px Arial'; x.fillText(m, CAMR.x + 22 + x.measureText(n + ':').width * 1.05, CAMR.y + CAMR.h + 44 + i * 36); x.font = '700 17px Arial'; });
  });
}
