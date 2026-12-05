// Episode 854 (INV-054 "Fifth-Period Dodgeball", video-farm stories/oddtilt-originals/INV-054_fifth_period_dodgeball.md): props
// and set pieces, built in metres inside groups scaled by S (toaster769's wrap()).
//   dodgeball(col)    a red rubber playground ball with pebbled grain and a seam band (radius 0.11 m)
//   courtTex()        the gym's maple floor with the court lines and a centre circle (a 28 x 15 m court)
//   wallTex()         a cream painted drywall / block wall with a pennant stripe, "GO HORNETS"
//   holeDecal()       the torn hole (a body shape) punched through the drywall: a dark cut-out with ragged paper edges
//   ocean()           a wide animated sea (vertex swell + a sparkle texture); .set(t)
//   marsTex()         the red Martian dust with pebbles and dunes for the ground
//   earth(r)          the planet in Mars' sky / under the re-entry: oceans, continents, clouds, an atmosphere rim
//   tube()            the submarine's bow torpedo tube (a dark barrel with a hatch ring) mounted on the deck
//   scoreboard()      the gym scoreboard: HOME 0 / GUEST 99, PERIOD 5 (emissive)
//   pancake(col)      Chad, flattened: a body-shaped slab, sneakers and arms poking out (set in the episode)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;

// ---------------------------------------------------------------- the dodgeball
const grain = canvasTex(256, 128, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(hash(i) * W, hash(i + 5) * H, 1.2, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, H / 2 - 3, W, 6); c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = FONT(900, 26); c.fillText('PLAYGROUND', 60, H / 2 - 12); });
export const BALL_R = 0.11;
export function dodgeball(col = '#e8262a') {
  return wrap((m) => { mesh(new THREE.SphereGeometry(BALL_R, 28, 18), std(col, { map: grain, roughness: 0.55 }), 0, 0, 0, m); });
}

// ---------------------------------------------------------------- the gym
export function courtTex(rep = 1) {
  const t = canvasTex(2048, 1100, (c, W, H) => {
    // maple planks along x
    for (let y = 0; y < H; y += 22) { for (let x = -(y * 37) % 300; x < W; x += 300) { const k = hash(x * 0.013 + y); c.fillStyle = `hsl(${32 + 5 * k}, ${52 + 10 * k}%, ${66 + 7 * hash(y + x)}%)`; c.fillRect(x, y, 300, 22); c.fillStyle = 'rgba(90,50,20,0.25)'; c.fillRect(x, y, 2, 22); }
      c.fillStyle = 'rgba(90,50,20,0.22)'; c.fillRect(0, y, W, 1.5); }
    for (let i = 0; i < 300; i++) { c.strokeStyle = `rgba(120,70,30,${0.05 + 0.08 * hash(i)})`; c.lineWidth = 1; c.beginPath(); const x = hash(i + 2) * W, y = hash(i + 3) * H; c.moveTo(x, y); c.lineTo(x + 60 + 80 * hash(i), y + (hash(i + 4) - 0.5) * 3); c.stroke(); }
    // the lines: boundary, half court, centre circle, keys (blue paint in the keys and the circle)
    const px = W / 28, cx = W / 2, cy = H / 2;
    c.fillStyle = 'rgba(40,90,200,0.55)'; c.beginPath(); c.arc(cx, cy, 1.8 * px, 0, 7); c.fill();
    for (const s of [-1, 1]) c.fillRect(s < 0 ? 0 : W - 5.8 * px, cy - 2.45 * px, 5.8 * px, 4.9 * px);
    c.strokeStyle = '#f4f2ec'; c.lineWidth = 7; c.strokeRect(6, 6, W - 12, H - 12); c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, H); c.stroke();
    c.beginPath(); c.arc(cx, cy, 1.8 * px, 0, 7); c.stroke();
    for (const s of [-1, 1]) { const x0 = s < 0 ? 0 : W; c.strokeRect(s < 0 ? 0 : W - 5.8 * px, cy - 2.45 * px, 5.8 * px, 4.9 * px); c.beginPath(); c.arc(x0, cy, 6.75 * px, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); c.stroke(); }
    c.strokeStyle = '#ffcf1a'; c.lineWidth = 9; c.beginPath(); c.moveTo(cx - 9 * px, 0); c.lineTo(cx - 9 * px, H); c.moveTo(cx + 9 * px, 0); c.lineTo(cx + 9 * px, H); c.stroke();   // the dodgeball attack lines
    c.fillStyle = 'rgba(255,207,26,0.9)'; c.font = FONT(900, 84); c.textAlign = 'center'; c.fillText('HORNETS', cx, cy + 30);
  });
  t.anisotropy = 8; if (rep !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  return t;
}
export function wallTex(text = 'GO HORNETS') {
  return canvasTex(1024, 512, (c, W, H) => {
    c.fillStyle = '#efe2c6'; c.fillRect(0, 0, W, H);
    // painted block courses
    c.strokeStyle = 'rgba(120,100,70,0.18)'; c.lineWidth = 3; for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (y / 32) % 2 ? 0 : 64; x < W; x += 128) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } }
    // the school stripe (navy and gold) and the slogan
    c.fillStyle = '#1f3b8a'; c.fillRect(0, H * 0.5, W, 60); c.fillStyle = '#ffc61a'; c.fillRect(0, H * 0.5 + 60, W, 20);
    c.fillStyle = '#ffffff'; c.font = FONT(900, 50); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * 0.5 + 31);
  });
}
// the hole a body punches through a drywall panel: a dark cut-out (the cavity) with ragged paper edges, on a plane (w x h metres)
export function holeDecal(w = 1.3, h = 2.0) {
  const tx = canvasTex(256, 384, (c, W, H) => { c.clearRect(0, 0, W, H);
    const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const r = 0.36 + 0.06 * hash(i) + (Math.abs(Math.sin(a)) > 0.9 ? 0.06 : 0); pts.push([W / 2 + Math.cos(a) * r * W * 1.0, H / 2 + Math.sin(a) * r * H * 1.08]); }
    c.fillStyle = '#f8f4ea'; c.beginPath(); pts.forEach(([x, y], i) => { const k = 1.12; const X = W / 2 + (x - W / 2) * k, Y = H / 2 + (y - H / 2) * k; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill();   // torn paper rim
    c.fillStyle = '#2a2420'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    c.strokeStyle = '#8a7a62'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { const x = W * (0.3 + 0.1 * i); c.beginPath(); c.moveTo(x, H * 0.12); c.lineTo(x, H * 0.88); c.stroke(); }   // the studs behind
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.05, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  return m;
}
export function scoreboard() {
  const tx = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#0a0c12'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#f4f4f4'; c.font = FONT(900, 34); c.fillText('HOME', 110, 40); c.fillText('GUEST', 400, 40);
    c.fillStyle = '#ff3a2a'; c.font = FONT(900, 110); c.fillText('0', 110, 130); c.fillText('99', 400, 130);
    c.fillStyle = '#ffcf1a'; c.font = FONT(900, 40); c.fillText('PERIOD 5', W / 2, 220); });
  return wrap((m) => { box(2.2, 1.15, 0.12, std('#1c1f26', { roughness: 0.5 }), 0, 0, 0, m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.9, roughness: 0.4 })); p.position.z = 0.061; m.add(p); });
}

// ---------------------------------------------------------------- the sea: a swell (vertex waves) and a sparkle normal from a canvas
export function ocean(size = 600, seg = 160) {
  const geo = new THREE.PlaneGeometry(size * S, size * S, seg, seg); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const tx = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#1f78b8'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) { const x = hash(i) * W, y = hash(i + 3) * H; c.fillStyle = i % 4 ? 'rgba(10,50,110,0.22)' : 'rgba(170,230,255,0.35)'; c.beginPath(); c.ellipse(x, y, 10 + 18 * hash(i + 4), 2 + 2 * hash(i + 6), 0, 0, 7); c.fill(); } });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(size / 6, size / 6);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7fc8f0', map: tx, roughness: 0.12, metalness: 0.05 }));
  m.receiveShadow = true;
  m.set = (t) => { const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const x = base[i] / S, z = base[i + 2] / S; p[i + 1] = (0.22 * Math.sin(x * 0.35 + t * 1.3) + 0.14 * Math.sin(z * 0.5 - t * 1.7 + x * 0.2) + 0.06 * Math.sin((x + z) * 1.3 + t * 2.6)) * S; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); tx.offset.set(t * 0.01, t * 0.006); };
  m.height = (x, z, t) => (0.22 * Math.sin(x * 0.35 + t * 1.3) + 0.14 * Math.sin(z * 0.5 - t * 1.7 + x * 0.2) + 0.06 * Math.sin((x + z) * 1.3 + t * 2.6));
  return m;
}

// ---------------------------------------------------------------- Mars
export function marsTex(rep = [30, 30]) {
  const t = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#c4643a'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const g = c.createRadialGradient(hash(i) * W, hash(i + 1) * H, 0, hash(i) * W, hash(i + 1) * H, 40 + 80 * hash(i + 2)); g.addColorStop(0, i % 2 ? 'rgba(120,45,20,0.35)' : 'rgba(235,150,90,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    for (let i = 0; i < 2500; i++) { c.fillStyle = i % 3 ? 'rgba(70,25,10,0.35)' : 'rgba(255,200,150,0.3)'; c.fillRect(hash(i + 9) * W, hash(i + 11) * H, 2 + 2 * hash(i), 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}
// a dune field: a plane with low rolling hills (heights in metres from h(x, z))
export function dunes(size = 400, seg = 120, mat) {
  const geo = new THREE.PlaneGeometry(size * S, size * S, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position.array;
  const h = (x, z) => { const d = Math.hypot(x, z); const k = Math.min(1, Math.max(0, (d - 18) / 30)); return k * (2.5 * Math.sin(x * 0.04) * Math.cos(z * 0.05) + 1.4 * Math.sin(x * 0.11 + z * 0.07) + 3 * (d / 200)); };
  for (let i = 0; i < p.length; i += 3) p[i + 1] = h(p[i] / S, p[i + 2] / S) * S;
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
}
// Earth: blue oceans, green-brown continents, white clouds, a blue atmosphere rim (back-face shell)
export function earth(r = 1) {
  const tx = canvasTex(1024, 512, (c, W, H) => { c.fillStyle = '#1b5fc0'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = hash(i) * W, y = H * (0.2 + 0.6 * hash(i + 1)); c.fillStyle = i % 3 ? '#3f9a3a' : '#b89a5a'; c.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, rr = (30 + 70 * hash(i + 3)) * (0.6 + 0.5 * hash(i * 13 + k)); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr * 1.6, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
    c.fillStyle = '#f2f6fa'; c.fillRect(0, 0, W, H * 0.06); c.fillRect(0, H * 0.94, W, H * 0.06);
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(hash(i + 40) * W, hash(i + 41) * H, 30 + 60 * hash(i + 42), 6 + 8 * hash(i + 43), (hash(i + 44) - 0.5) * 0.6, 0, 7); c.fill(); } });
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.25 })); g.add(ball);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.035, 64, 40), new THREE.MeshBasicMaterial({ color: '#7fc4ff', transparent: true, opacity: 0.35, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); g.add(atm);
  g.ball = ball; return g;
}

// ---------------------------------------------------------------- the torpedo tube (a launcher on the sub's deck): barrel along +z, origin at its base
export function tube(len = 1.6, r = 0.32) {
  return wrap((m, outer) => { const steel = std('#4a525c', { roughness: 0.45, metalness: 0.7 }), dark = std('#0c0d10', { roughness: 0.9 });
    const b = cyl(r, r, len, steel, 0, 0, len / 2, m, 28); b.rotation.x = Math.PI / 2;
    const ring = mesh(new THREE.TorusGeometry(r, 0.05, 10, 28), std('#ffcf1a', { roughness: 0.4, metalness: 0.5 }), 0, 0, len, m); void ring;
    const mouth = mesh(new THREE.CircleGeometry(r * 0.88, 28), dark, 0, 0, len + 0.01, m); void mouth;
    box(0.25, 0.5, 0.5, steel, 0, -r - 0.2, len * 0.3, m); box(0.25, 0.5, 0.5, steel, 0, -r - 0.2, len * 0.75, m);
    const tip = new THREE.Object3D(); tip.position.set(0, 0, len + 0.05); m.add(tip); outer.userData.tip = tip; });
}

// ---------------------------------------------------------------- Chad, flattened: a body-shaped slab in his colours (origin at its centre on the floor)
export function pancake({ shirt = '#e23a3a', pants = '#24324a', skin = '#e8b48a', hair = '#3a2a1c', shoes = '#f4f4f4' } = {}) {
  return wrap((m) => { const T = 0.05;
    rbox(0.75, T, 0.62, 0.02, std(shirt, { roughness: 0.8 }), 0, T / 2, 0, m);                // the torso, spread wide
    rbox(0.5, T * 0.9, 0.5, 0.02, std(skin, { roughness: 0.6 }), 0, T / 2, -0.58, m);         // the head
    rbox(0.52, T * 0.6, 0.22, 0.02, std(hair, { roughness: 0.8 }), 0, T * 0.75, -0.76, m);
    for (const s of [-1, 1]) { const a = rbox(0.62, T * 0.8, 0.2, 0.02, std(shirt, { roughness: 0.8 }), s * 0.66, T / 2, -0.12, m); a.rotation.y = s * 0.35;
      rbox(0.2, T * 0.8, 0.18, 0.02, std(skin), s * 1.0, T / 2, -0.26, m);
      const l = rbox(0.26, T * 0.9, 0.72, 0.02, std(pants, { roughness: 0.8 }), s * 0.2, T / 2, 0.66, m); l.rotation.y = s * 0.12;
      const sh = rbox(0.18, 0.16, 0.3, 0.05, std(shoes, { roughness: 0.5 }), s * 0.28, 0.06, 1.1, m); sh.rotation.x = -0.9; }
    // a cartoon face on the flat head: X eyes, a wobbly mouth
    const ft = canvasTex(256, 256, (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = '#1a1a1a'; c.lineWidth = 16; c.lineCap = 'round';
      for (const x of [80, 176]) { c.beginPath(); c.moveTo(x - 22, 90); c.lineTo(x + 22, 134); c.moveTo(x + 22, 90); c.lineTo(x - 22, 134); c.stroke(); }
      c.beginPath(); c.moveTo(70, 190); for (let i = 0; i <= 6; i++) c.lineTo(70 + i * 19, 190 + (i % 2 ? -12 : 12)); c.stroke(); });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshBasicMaterial({ map: ft, transparent: true })); f.rotation.x = -Math.PI / 2; f.position.set(0, T + 0.003, -0.56); m.add(f);
  });
}
export { hash };
