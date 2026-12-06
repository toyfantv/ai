// Episode 866 (INV-059 "Middle School Picture Day", video-farm stories/oddtilt-originals/INV-059_middle_school_picture_day.md): props,
// built in metres inside groups scaled by S (3.4 units a metre, toaster769's wrap()).
//   backdrop(w, h)   the photographer's mottled blue paper backdrop on two stands, swept onto the floor; .paper (whole), .torn (with a
//                    body-sized hole), .shreds (flaps round the hole, hidden until it tears)
//   strobe()         a studio strobe on a light stand with a white umbrella; .bulb (the flash tube's material: emissive driven per frame)
//   stool()          the posing stool (seat at 0.66 m)
//   printTex()       the proof: you mid-blink, eyes rolled white and half shut, on the blue backdrop (a canvas)
//   proof()          the proof card (0.2 x 0.25 m, glossy), facing +z; walletSheet(): the glossy sheet of eight wallet prints
//   sarcophagus()    a gold and lapis coffin; .lid (hinged at its foot end, painted face up)
//   collar()         the pharaoh's broad gold and lapis collar (a flat ring round the neck, origin at the ring's centre)
//   pentagon(R)      the Pentagon: five concentric pentagonal rings of offices round a green courtyard (R = the outer radius)
//   bomber()         a flying-wing stealth bomber (34 m span, nose at +z) with a bubble cockpit: .seat (where you sit), .doors (the bay
//                    doors, hinged), .bay (the bomb's start), .glow (the exhausts' material)
//   bunker()         a bunker-buster (4.6 m, grey-olive, nose down at -y, origin at its middle)
//   gym()            the school gymnasium (24 x 9 x 18 m, an arched roof): .roof (a group that blows sky-high), .walls
//   hieroTex()       a sandstone wall painted with hieroglyphs (a canvas, repeats)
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

// ---------------------------------------------------------------- the blue backdrop
export const BLUE = '#3f74c8';
function mottle(c, w, h, base = BLUE) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = hash(i) * w, y = hash(i + 1) * h, r = (0.08 + 0.2 * hash(i + 2)) * w; const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hash(i + 3) > 0.5 ? 'rgba(170,205,255,0.22)' : 'rgba(20,40,110,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  const g = c.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.6); g.addColorStop(0, 'rgba(190,220,255,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
export function backdrop(w = 3.2, h = 3.0) {
  const tex = canvasTex(512, 512, (c, W, H) => mottle(c, W, H));
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, side: THREE.DoubleSide });
  return wrap((m, G) => {
    const metal = std('#2a2c30', { metalness: 0.6, roughness: 0.4 });
    for (const s of [-1, 1]) { cyl(0.02, 0.02, h + 0.3, metal, s * (w / 2 + 0.1), (h + 0.3) / 2, -0.05, m, 10); for (let k = 0; k < 3; k++) { const l = cyl(0.012, 0.012, 0.9, metal, s * (w / 2 + 0.1) + Math.cos(k * 2.1) * 0.3, 0.3, -0.05 + Math.sin(k * 2.1) * 0.3, m, 6); l.rotation.set(Math.sin(k * 2.1) * 0.7, 0, -Math.cos(k * 2.1) * 0.7); } }
    cyl(0.025, 0.025, w + 0.3, metal, 0, h + 0.2, -0.05, m, 10).rotation.z = Math.PI / 2;
    // the hanging sheet (z = 0 plane, from y 0.6 to h + 0.15) and the sweep onto the floor
    const paper = mesh(new THREE.PlaneGeometry(w, h - 0.45), mat, 0, 0.6 + (h - 0.45) / 2, 0, m);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, -(h - 0.45) / 2); sh.lineTo(w / 2, -(h - 0.45) / 2); sh.lineTo(w / 2, (h - 0.45) / 2); sh.lineTo(-w / 2, (h - 0.45) / 2); sh.closePath();
    const hole = new THREE.Path(); const hc = 1.15 - (0.6 + (h - 0.45) / 2); for (let i = 0; i <= 24; i++) { const a = -i / 24 * Math.PI * 2, r = 0.55 + 0.12 * Math.sin(i * 2.7) + 0.08 * hash(i + 5); const x = Math.cos(a) * r * 0.85, y = hc + Math.sin(a) * r * 1.15; i ? hole.lineTo(x, y) : hole.moveTo(x, y); }
    sh.holes.push(hole);
    const tg = new THREE.ShapeGeometry(sh, 24); { const p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / (h - 0.45) + 0.5); }
    const torn = mesh(tg, mat, 0, 0.6 + (h - 0.45) / 2, 0, m); torn.visible = false;
    const sweep = mesh(new THREE.CylinderGeometry(0.6, 0.6, w, 16, 1, true, Math.PI, Math.PI / 2), mat, 0, 0.6, 0.6, m); sweep.rotation.set(0, 0, Math.PI / 2);   // a quarter pipe from the sheet's foot to the floor
    const fl = mesh(new THREE.PlaneGeometry(w, 1.6), mat, 0, 0.004, 0.6 + 0.8, m); fl.rotation.x = -Math.PI / 2;
    // shreds: paper flaps round the hole, bent back (away from the camera)
    const shreds = new THREE.Group(); m.add(shreds); shreds.visible = false;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3, r = 0.6; const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.12, 0, 0, 0.12, 0, 0, 0, 0.34, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0.4, 0.4, 0.6, 0.4, 0.5, 0.6], 2)); tri.computeVertexNormals();
      const f = mesh(tri, mat, Math.cos(a) * r * 0.85, 1.15 + Math.sin(a) * r * 1.15, -0.02, shreds); f.rotation.set(-1.0, 0, a + Math.PI / 2 + Math.PI); }
    G.userData.paper = paper; G.userData.torn = torn; G.userData.shreds = shreds; G.userData.holeY = 1.15;
  });
}

// ---------------------------------------------------------------- a studio strobe with a white umbrella (pointing at +z)
export function strobe() {
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff8ee', emissive: '#fff4e0', emissiveIntensity: 0.2, toneMapped: false });
  return wrap((m, G) => {
    const metal = std('#24262a', { metalness: 0.6, roughness: 0.4 });
    cyl(0.02, 0.025, 2.0, metal, 0, 1.0, 0, m, 10);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; const l = cyl(0.012, 0.012, 0.85, metal, Math.cos(a) * 0.28, 0.3, Math.sin(a) * 0.28, m, 6); l.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75); }
    const head = new THREE.Group(); head.position.set(0, 2.02, 0); head.rotation.x = 0.25; m.add(head);
    rbox(0.16, 0.16, 0.3, 0.03, std('#1b1d22', { roughness: 0.5 }), 0, 0, -0.05, head);
    const tube = mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 20), bulb, 0, 0, 0.12, head); void tube;
    mesh(new THREE.SphereGeometry(0.035, 10, 8), bulb, 0, 0, 0.12, head);
    // the umbrella: a shallow white cone opening toward +z (shoot-through), ribs, the shaft back through the head
    const um = mesh(new THREE.ConeGeometry(0.62, 0.38, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.8, side: THREE.DoubleSide, emissive: '#fff2dc', emissiveIntensity: 0.12 }), 0, 0, 0.42, head); um.rotation.x = -Math.PI / 2;
    cyl(0.006, 0.006, 0.9, metal, 0, 0, 0.3, head, 6).rotation.x = Math.PI / 2;
    G.userData.bulb = bulb; G.userData.umbrella = um; G.userData.head = head;
  });
}
export function stool() {
  return wrap((m) => { const blk = std('#1e2024', { roughness: 0.5 }), chr = std('#c9ced6', { metalness: 0.9, roughness: 0.3 });
    cyl(0.2, 0.2, 0.07, blk, 0, 0.63, 0, m, 24);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; const l = cyl(0.014, 0.014, 0.64, chr, Math.cos(a) * 0.16, 0.31, Math.sin(a) * 0.16, m, 8); l.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); }
    const ring = mesh(new THREE.TorusGeometry(0.19, 0.01, 6, 24), chr, 0, 0.25, 0, m); ring.rotation.x = Math.PI / 2;
  });
}

// ---------------------------------------------------------------- the possessed proof
let _pt = null;
export function printTex() {
  if (_pt) return _pt;
  _pt = canvasTex(400, 500, (c, w, h) => {
    mottle(c, w, h);
    // shoulders: the hoodie's teal, the collar
    c.fillStyle = '#8a8c90'; c.beginPath(); c.moveTo(40, h); c.lineTo(70, 380); c.quadraticCurveTo(200, 340, 330, 380); c.lineTo(360, h); c.fill();
    c.fillStyle = '#8a5a3c'; c.fillRect(170, 330, 60, 40);
    // the blocky head (skin, square), the hair cap
    const hx = 95, hy = 120, hw = 210, hh = 220;
    c.fillStyle = '#9a6a48'; c.beginPath(); c.roundRect(hx, hy, hw, hh, 28); c.fill();
    c.fillStyle = '#1e140e'; c.beginPath(); c.roundRect(hx - 10, hy - 30, hw + 20, 80, [40, 40, 10, 10]); c.fill(); for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(hx + 5 + i * 15, hy - 28 + 8 * Math.sin(i), 16, 0, 7); c.fill(); } c.fillRect(hx - 10, hy + 20, 26, 90); c.fillRect(hx + hw - 16, hy + 20, 26, 90);
    // the eyes: whites rolled up, pupils just showing at the top, heavy lids half down
    for (const ex of [hx + 62, hx + hw - 62]) {
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(ex, hy + 112, 30, 22, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1b1d22'; c.beginPath(); c.ellipse(ex + 3, hy + 92, 9, 5, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#86583a'; c.beginPath(); c.ellipse(ex, hy + 104, 33, 18, 0, Math.PI, 0); c.fill();   // the lid, half shut
      c.strokeStyle = '#1b1d22'; c.lineWidth = 5; c.beginPath(); c.moveTo(ex - 33, hy + 104); c.quadraticCurveTo(ex, hy + 116, ex + 33, hy + 104); c.stroke();
      c.strokeStyle = 'rgba(200,40,40,0.55)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(ex - 26 + k * 6, hy + 124 - k * 2); c.lineTo(ex - 14 + k * 9, hy + 116); c.stroke(); }
      c.strokeStyle = '#1b1d22'; c.lineWidth = 7; c.beginPath(); c.moveTo(ex - 28, hy + 70 + (ex < w / 2 ? 8 : -2)); c.lineTo(ex + 26, hy + 70 + (ex < w / 2 ? -2 : 8)); c.stroke();
    }
    // a crooked, open-mouthed half smile
    c.fillStyle = '#5a1a1a'; c.beginPath(); c.moveTo(hx + 62, hy + 165); c.quadraticCurveTo(hx + 120, hy + 205, hx + 158, hy + 160); c.quadraticCurveTo(hx + 112, hy + 178, hx + 62, hy + 165); c.fill();
    c.fillStyle = '#fff'; c.fillRect(hx + 88, hy + 168, 40, 9);
    // a faint glow round the head, a studio-proof stamp
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = FONT(900, 30); c.textAlign = 'left'; c.fillText('PROOF', 18, h - 18);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.font = FONT(700, 20); c.fillText('LIFETOUCH-ISH · GR 7', 238, h - 20);
  });
  return _pt;
}
export function proof() {
  return wrap((m) => { box(0.215, 0.265, 0.004, std('#fbf8f2', { roughness: 0.4 }), 0, 0, -0.003, m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.25), new THREE.MeshStandardMaterial({ map: printTex(), roughness: 0.18, metalness: 0.05 })); p.position.z = 0.0005; m.add(p); });
}
export function walletSheet() {
  return wrap((m) => { box(0.25, 0.33, 0.004, std('#fbf8f2', { roughness: 0.3 }), 0, 0, -0.003, m);
    const mat = new THREE.MeshPhysicalMaterial({ map: printTex(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.072 * 1.0), mat); p.scale.set(1, 1, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.0725), mat); q.position.set(-0.062 + i * 0.124, 0.12 - j * 0.08, 0.0005); m.add(q); void p;
      const q2 = q.clone(); q2.position.x += 0.06 * 0; void q2; }
    const cut = std('#d8d2c4'); for (let j = 0; j < 3; j++) box(0.24, 0.002, 0.001, cut, 0, 0.08 - j * 0.08, 0.001, m);
  });
}

// ---------------------------------------------------------------- the pyramid's chamber pieces
export function hieroTex(rep = [4, 1]) {
  const t = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#d6b07a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { c.fillStyle = hash(i) > 0.5 ? 'rgba(255,236,200,0.12)' : 'rgba(110,70,30,0.12)'; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 5, 3); }
    c.strokeStyle = 'rgba(110,70,30,0.35)'; c.lineWidth = 3; for (let y = 0; y < h; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); const o = (y / 128) % 2 ? 128 : 0; for (let x = o; x < w; x += 256) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 128); c.stroke(); } }
    // painted bands and glyph columns
    c.fillStyle = '#1f3f9a'; c.fillRect(0, 26, w, 14); c.fillStyle = '#b8402a'; c.fillRect(0, 44, w, 8); c.fillStyle = '#1f3f9a'; c.fillRect(0, h - 40, w, 14);
    const cols = ['#1b1d22', '#b8402a', '#1f3f9a', '#2e7a4a'];
    for (let x = 30; x < w - 20; x += 56) { c.strokeStyle = 'rgba(60,40,20,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 24, 70); c.lineTo(x - 24, h - 56); c.stroke();
      for (let y = 84; y < h - 80; y += 50) { const k = Math.floor(hash(x * 7 + y) * 6), col = cols[Math.floor(hash(x + y * 3) * 4)]; c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 4;
        if (k === 0) { c.beginPath(); c.ellipse(x, y + 16, 14, 8, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(x, y + 16, 4, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6, y + 24); c.lineTo(x - 10, y + 34); c.stroke(); }   // the eye
        else if (k === 1) { c.beginPath(); c.moveTo(x - 14, y + 30); c.quadraticCurveTo(x, y - 4, x + 14, y + 30); c.stroke(); }   // a loaf
        else if (k === 2) { c.fillRect(x - 3, y + 2, 6, 30); c.beginPath(); c.arc(x, y + 4, 8, 0, 7); c.stroke(); }   // the ankh
        else if (k === 3) { c.beginPath(); c.moveTo(x - 14, y + 30); c.lineTo(x, y + 4); c.lineTo(x + 14, y + 30); c.stroke(); }
        else if (k === 4) { c.beginPath(); for (let q = 0; q < 4; q++) { c.moveTo(x - 14 + q * 7, y + 18); c.lineTo(x - 10 + q * 7, y + 12); } c.stroke(); c.beginPath(); c.moveTo(x - 14, y + 26); c.lineTo(x + 14, y + 26); c.stroke(); }   // water
        else { c.beginPath(); c.ellipse(x, y + 18, 8, 13, 0.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 4, y + 8); c.lineTo(x + 12, y + 2); c.stroke(); }   // a bird
      } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}
export function sandstoneTex(rep = [6, 6]) {
  const t = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c89c62'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { c.fillStyle = hash(i) > 0.5 ? 'rgba(255,232,190,0.14)' : 'rgba(100,60,25,0.14)'; c.fillRect(hash(i + 3) * w, hash(i + 4) * h, 3, 3); }
    c.strokeStyle = 'rgba(90,55,25,0.45)'; c.lineWidth = 3; for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 64); c.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}
const LAPIS = '#1f3f9a', GOLD = '#f0c040';
export function sarcophagus() {
  const faceT = canvasTex(256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f6cf52'); g.addColorStop(1, '#d9a228'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 150; y += 16) { c.fillStyle = y % 32 ? LAPIS : '#f6cf52'; c.fillRect(0, y, 56, 12); c.fillRect(w - 56, y, 56, 12); }
    c.fillStyle = '#e8b631'; c.beginPath(); c.roundRect(64, 30, 128, 140, 30); c.fill();
    c.fillStyle = '#1b1d22'; for (const x of [100, 156]) { c.beginPath(); c.ellipse(x, 90, 14, 7, 0, 0, 7); c.fill(); c.fillRect(x - 22, 80, 44, 3); c.beginPath(); c.moveTo(x + 14, 90); c.lineTo(x + 24, 98); c.stroke(); }
    c.fillStyle = '#ffffff'; for (const x of [100, 156]) { c.beginPath(); c.ellipse(x, 90, 8, 5, 0, 0, 7); c.fill(); }
    c.fillStyle = '#1b1d22'; for (const x of [100, 156]) { c.beginPath(); c.arc(x, 90, 3.5, 0, 7); c.fill(); }
    c.fillStyle = '#b8402a'; c.fillRect(112, 140, 32, 6); c.fillStyle = LAPIS; c.fillRect(118, 170, 20, 40);
    for (let r = 0; r < 6; r++) { c.strokeStyle = r % 2 ? LAPIS : '#b8402a'; c.lineWidth = 9; c.beginPath(); c.arc(128, 190, 70 + r * 12, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    c.fillStyle = '#b8402a'; c.beginPath(); c.moveTo(60, 300); c.lineTo(128, 270); c.lineTo(196, 300); c.lineTo(128, 330); c.fill();
    for (let y = 350; y < h - 20; y += 40) { c.fillStyle = LAPIS; c.fillRect(70, y, 116, 24); c.fillStyle = '#1b1d22'; c.font = FONT(900, 20); c.textAlign = 'center'; c.fillText(['☥ 𓂀 ☥', '𓆣 ☥ 𓁹', '☥ ☥ ☥', '𓂀 𓆣 ☥'][(y / 40) % 4 | 0], 128, y + 19); }
  });
  return wrap((m, G) => {
    const gold = std(GOLD, { metalness: 0.75, roughness: 0.3 }), lap = std(LAPIS, { roughness: 0.4, metalness: 0.2 });
    // the tub: 2.1 x 0.62 (tall) x 0.78, head at -x
    rbox(2.1, 0.62, 0.78, 0.12, gold, 0, 0.31, 0, m);
    for (const y of [0.12, 0.5]) box(2.12, 0.05, 0.8, lap, 0, y, 0, m);
    const inner = box(1.9, 0.02, 0.6, std('#2a1a10', { roughness: 1 }), 0, 0.615, 0, m); void inner;
    // the lid: hinged at the foot end (+x), its top painted with the face
    const lid = new THREE.Group(); lid.position.set(1.05, 0.62, 0); m.add(lid);
    const lb = rbox(2.1, 0.22, 0.78, 0.1, gold, -1.05, 0.11, 0, lid); void lb;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.72), new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.35, metalness: 0.45 })); top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.set(-1.05, 0.225, 0); lid.add(top);
    faceT.rotation = 0; G.userData.lid = lid;
  });
}
export function collar(r = 0.3) {
  return wrap((m) => { const g = std(GOLD, { metalness: 0.8, roughness: 0.25 }), l = std(LAPIS, { roughness: 0.4 }), red = std('#b8402a', { roughness: 0.5 });
    [[r * 0.7, g], [r * 0.85, l], [r, red], [r * 1.15, g]].forEach(([rr, mat], i) => { const t = mesh(new THREE.TorusGeometry(rr, 0.03, 6, 32, Math.PI * 1.2), mat, 0, -i * 0.012, 0, m); t.rotation.set(Math.PI / 2, 0, -0.1 * Math.PI); t.scale.set(1, 1, 0.6); });
  });
}

// ---------------------------------------------------------------- the Pentagon (R = outer radius in metres)
export function pentagon(R = 70, H = 7) {
  const win = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#d9d2c0'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a6a7a'; for (let r = 0; r < 4; r++) for (let x = 6; x < w; x += 16) c.fillRect(x, 6 + r * 15, 9, 9); });
  win.wrapS = win.wrapT = THREE.RepeatWrapping;
  return wrap((m) => {
    const roof = std('#7a7c80', { roughness: 0.85 }), cour = std('#5aa84a', { roughness: 0.95 });
    const poly = (r) => { const p = []; for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 5; p.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } return p; };
    // five rings with light wells between them
    const rings = [[R, R * 0.86], [R * 0.82, R * 0.72], [R * 0.68, R * 0.6], [R * 0.56, R * 0.48], [R * 0.44, R * 0.36]];
    rings.forEach(([ro, ri], k) => {
      const sh = new THREE.Shape(poly(ro)); sh.holes.push(new THREE.Path(poly(ri).reverse()));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: H - k * 0.15, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const wt = win.clone(); wt.needsUpdate = true; wt.repeat.set(1 / 90, 1 / H);
      const side = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 });
      const ms = mesh(geo, [roof, side], 0, 0, 0, m); void ms;
    });
    const c = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly(R * 0.36))), cour); c.rotation.x = -Math.PI / 2; c.position.y = 0.05; c.receiveShadow = true; m.add(c);
    // groups' material index: ExtrudeGeometry uses 0 for the caps, 1 for the sides
  });
}

// ---------------------------------------------------------------- the stealth bomber (a flying wing, nose at +z, about 34 m span)
export function bomber() {
  const glow = new THREE.MeshBasicMaterial({ color: '#ffb070', toneMapped: false });
  return wrap((m, G) => {
    const skin = new THREE.MeshStandardMaterial({ color: '#626a76', roughness: 0.45, metalness: 0.4 });
    // the planform: a straight swept leading edge to the tips, a W sawtooth trailing edge
    const P = [[0, 9.5], [17, -1.5], [16.2, -3.6], [10, -1.4], [5.8, -5.4], [0, -2.6], [-5.8, -5.4], [-10, -1.4], [-16.2, -3.6], [-17, -1.5]];
    const sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, z)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.9, bevelSegments: 3, curveSegments: 4 });
    geo.rotateX(Math.PI / 2); geo.translate(0, 0.25, 0);
    // thicken the middle: lift the top surface near the centreline (a smooth hump), flatten the tips
    { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = Math.max(0, 1 - Math.abs(x) / 9); if (y > 0) p.setY(i, y + 1.6 * k * k * Math.max(0, Math.min(1, (z + 4) / 8))); } geo.computeVertexNormals(); }
    const body = mesh(geo, skin, 0, 0, 0, m); body.material.side = THREE.DoubleSide; void body;
    // the cockpit: a raised tub and a clear bubble canopy (open at the back while you climb in: .canopy)
    rbox(1.7, 0.9, 3.0, 0.4, skin, 0, 1.55, 4.6, m);
    const seat = new THREE.Object3D(); seat.position.set(0, 1.45, 4.4); m.add(seat); G.userData.seat = seat;
    rbox(0.8, 0.12, 0.7, 0.05, std('#1b1d22'), 0, 1.5, 4.3, m); rbox(0.8, 0.9, 0.14, 0.05, std('#1b1d22'), 0, 1.95, 3.95, m);
    const panel = rbox(1.2, 0.35, 0.4, 0.06, std('#22252a'), 0, 2.05, 5.55, m); void panel;
    const btn = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 18), new THREE.MeshStandardMaterial({ color: '#e0242a', emissive: '#ff2020', emissiveIntensity: 0.6 }), 0.35, 2.25, 5.5, m); btn.rotation.x = -0.6; G.userData.button = btn;
    const btnL = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#f2c81a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1d22'; c.font = FONT(900, 30); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DO NOT PRESS', w / 2, h / 2 + 2); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), new THREE.MeshStandardMaterial({ map: btnL, roughness: 0.6 })); lab.position.set(-0.18, 2.24, 5.43); lab.rotation.x = -0.6; m.add(lab);
    const stick = cyl(0.03, 0.03, 0.5, std('#1b1d22'), 0, 1.75, 4.9, m, 8); stick.rotation.x = -0.3; G.userData.stick = stick;
    const can = mesh(new THREE.SphereGeometry(1.0, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide }), 0, 2.0, 4.6, m);
    can.scale.set(0.85, 1.1, 1.55); can.castShadow = false; G.userData.canopy = can;
    // exhausts on the top surface, behind the cockpit
    for (const s of [-1, 1]) { rbox(1.6, 0.35, 2.6, 0.15, skin, s * 3.4, 1.1, -1.0, m); box(1.3, 0.12, 0.05, glow, s * 3.4, 1.05, -2.32, m); }
    // the bay: two doors hinged on the belly's centreline-out edges
    const bay = new THREE.Object3D(); bay.position.set(0, -0.6, 1.0); m.add(bay); G.userData.bay = bay;
    const doors = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * 1.0, -0.42, 1.0); m.add(h); box(1.0, 0.06, 4.0, skin, -s * 0.5, 0, 0, h); return h; });
    box(1.9, 0.02, 3.9, std('#111317', { roughness: 1 }), 0, -0.4, 1.0, m);
    G.userData.doors = doors; G.userData.glow = glow;
    // nav lights at the tips
    mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3030', toneMapped: false }), -16.8, 0.3, -1.6, m); mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#30ff60', toneMapped: false }), 16.8, 0.3, -1.6, m);
  });
}
export function bunker() {
  const tx = canvasTex(512, 64, (c, W, H) => { c.fillStyle = '#5e6450'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2c81a'; c.fillRect(0, 0, W, 6); c.fillStyle = '#f4e7a0'; c.font = FONT(900, 34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GBU-57  BUNKER BUSTER', W / 2, H / 2 + 3); });
  return wrap((m) => { const ol = std('#5e6450', { roughness: 0.5, metalness: 0.35 }), yl = std('#f2c81a', { roughness: 0.5 });
    const b = mesh(new THREE.CylinderGeometry(0.4, 0.4, 3.2, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, metalness: 0.35 }), 0, 0, 0, m); void b;
    const nose = mesh(new THREE.ConeGeometry(0.4, 1.0, 24), ol, 0, -2.1, 0, m); nose.rotation.x = Math.PI;
    cyl(0.4, 0.22, 0.6, ol, 0, 1.9, 0, m); cyl(0.41, 0.41, 0.08, yl, 0, -1.4, 0, m);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = box(0.04, 0.7, 0.5, ol, Math.cos(a) * 0.35, 1.9, Math.sin(a) * 0.35, m); f.rotation.y = -a; }
  });
}

// ---------------------------------------------------------------- the gymnasium (outside): brick walls, an arched roof
export function gym(W = 24, H = 9, D = 18) {
  const brick = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b4523a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8dccb'; for (let y = 0; y < h; y += 16) { c.fillRect(0, y, w, 2); for (let x = (y / 16) % 2 ? 16 : 0; x < w; x += 32) c.fillRect(x, y, 2, 16); } for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '90,30,20' : '230,140,110'},0.18)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 14, 6); } });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(W / 3, H / 3);
  const sign = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = '#1f3f9a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c81a'; c.font = FONT(900, 110); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GYMNASIUM', w / 2, h / 2 + 6); });
  return wrap((m, G) => {
    const bm = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 });
    const walls = new THREE.Group(); m.add(walls);
    box(W, H, D, bm, 0, H / 2, 0, walls);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.6, W * 0.6 * 160 / 1024), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 })); sg.position.set(0, H - 1.3, D / 2 + 0.03); walls.add(sg);
    for (let i = -3; i <= 3; i++) { box(1.6, 2.2, 0.05, new THREE.MeshStandardMaterial({ color: '#8fc2e8', roughness: 0.1, metalness: 0.3, emissive: '#ffd9a0', emissiveIntensity: 0.15 }), i * 3.2, H - 3.8, D / 2 + 0.03, walls); }
    box(3.2, 2.6, 0.06, std('#2a5a9a', { roughness: 0.5 }), 0, 1.3, D / 2 + 0.03, walls);
    const roof = new THREE.Group(); roof.position.set(0, H, 0); m.add(roof);
    const ar = mesh(new THREE.CylinderGeometry(D / 2, D / 2, W + 0.6, 24, 1, false, 0, Math.PI), std('#9aa3ad', { roughness: 0.55, metalness: 0.5 }), 0, 0, 0, roof); ar.rotation.z = Math.PI / 2; ar.scale.set(0.3, 1, 1);
    G.userData.roof = roof; G.userData.walls = walls; G.userData.size = [W, H, D];
  });
}
export { hash, v3 };
