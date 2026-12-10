// ep1004 set kit: a party-pizzeria back room with a wall of mascot masks, and Chicky, a yellow chicken mascot
// (an original parody design, built from primitives). Everything in metres inside a group scaled by S.
//   room(R, {troll})  -> { wall, masks[], lights: [[x,y,z]...] }
//   chicky()          -> { root, hips, torso, neck, head, jaw, eyes[], brows[], arms[{sh,el,hand}], legs[{hip,knee}], horse, J }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const PI = Math.PI;
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; };
export const box = (w, h, d, m, x, y, z, par) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
export const rbox = (w, h, d, r, m, x, y, z, par) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w * 0.49, h * 0.49, d * 0.49)), m, x, y, z, par);
export const cyl = (r0, r1, h, m, x, y, z, par, seg = 24) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, par);
export const sph = (r, m, x, y, z, par, sx = 1, sy = 1, sz = 1) => { const b = mesh(new THREE.SphereGeometry(r, 40, 28), m, x, y, z, par); b.scale.set(sx, sy, sz); return b; };
export const cap = (r, l, m, x, y, z, par) => mesh(new THREE.CapsuleGeometry(r, l, 8, 20), m, x, y, z, par);
export function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---- fur: a fine noisy map + bump, velvet sheen (the felt of a mascot suit)
export function furMat(base, { dark = 0.78, light = 1.12, rep = [3, 3], seed = 1, sheen = '#fff1c4' } = {}) {
  const col = new THREE.Color(base), R = rng(seed * 77 + 5);
  const paint = (g, w, h, grey) => {
    g.fillStyle = grey ? '#808080' : col.getStyle(); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const x = R() * w, y = R() * h, k = lerpN(dark, light, R()), l = 2 + R() * 7, a = R() * PI;
      g.strokeStyle = grey ? `rgba(${(k * 128) | 0},${(k * 128) | 0},${(k * 128) | 0},0.55)` : `rgba(${Math.min(255, col.r * 255 * k) | 0},${Math.min(255, col.g * 255 * k) | 0},${Math.min(255, col.b * 255 * k) | 0},0.5)`;
      g.lineWidth = 0.8 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  };
  const map = ctex(512, 512, (g, w, h) => paint(g, w, h, false), rep), bump = ctex(512, 512, (g, w, h) => paint(g, w, h, true), rep); bump.colorSpace = THREE.NoColorSpace;
  return new THREE.MeshPhysicalMaterial({ color: '#ffffff', map, bumpMap: bump, bumpScale: 1.2, roughness: 0.92, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.45 });
}
const lerpN = (a, b, t) => a + (b - a) * t;

// ---- the bib: "LET'S PARTY!!!" over confetti
function bibTex() {
  return ctex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#f6efe2'; g.fillRect(0, 0, w, h); const R = rng(9), cols = ['#e8392e', '#2e8ae8', '#f2b52a', '#3ab04a', '#a63cd8', '#f26aa0'];
    for (let i = 0; i < 700; i++) { g.save(); g.translate(R() * w, R() * h); g.rotate(R() * PI); g.fillStyle = cols[i % 6]; const s = 5 + R() * 9; if (i % 3) g.fillRect(-s / 2, -s / 4, s, s / 2); else { g.beginPath(); g.moveTo(0, -s / 2); g.lineTo(s / 2, s / 2); g.lineTo(-s / 2, s / 2); g.fill(); } g.restore(); }
    g.save(); g.translate(w / 2, h * 0.56); g.rotate(-0.12); g.textAlign = 'center'; g.font = '900 170px ITTInter, Arial Black, sans-serif'; g.lineJoin = 'round';
    for (const [txt, y] of [["LET'S", -70], ['PARTY!!!', 110]]) { g.lineWidth = 44; g.strokeStyle = '#7a2ad0'; g.strokeText(txt, 0, y); g.lineWidth = 18; g.strokeStyle = '#ffffff'; g.strokeText(txt, 0, y); g.fillStyle = '#ffd84a'; g.fillText(txt, 0, y); }
    g.restore();
  });
}

// ---- Chicky. Origin at the floor between the feet, facing +z. Heights: hips 0.98, neck 1.66, eye line ~1.95.
export const J = { hipY: 0.98, thigh: 0.46, shin: 0.44, ua: 0.34, fa: 0.32 };
export function chicky() {
  const fur = furMat('#f7cc4a', { seed: 3 }), furD = furMat('#e2ad38', { seed: 4, rep: [2, 2] });
  const orange = new THREE.MeshPhysicalMaterial({ color: '#f07a1e', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const black = std('#151216', { roughness: 0.5 }), white = std('#f7f4ee', { roughness: 0.3 }), tooth = std('#f2ecdc', { roughness: 0.35 });
  const C = { J, mats: { fur, orange } };
  const root = C.root = new THREE.Group();
  const hips = C.hips = new THREE.Group(); hips.position.y = J.hipY; root.add(hips);
  sph(0.3, fur, 0, 0.02, 0, hips, 1.15, 0.7, 0.95);   // pelvis
  // legs
  C.legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(); hip.position.set(0.17 * s, -0.04, 0); hips.add(hip);
    cap(0.115, J.thigh - 0.12, fur, 0, -J.thigh / 2, 0, hip);
    const knee = new THREE.Group(); knee.position.y = -J.thigh; hip.add(knee);
    sph(0.1, furD, 0, 0, 0, knee); cap(0.095, J.shin - 0.1, fur, 0, -J.shin / 2, 0, knee);
    const ank = new THREE.Group(); ank.position.y = -J.shin; knee.add(ank);
    // the orange chicken foot: three toes forward, one back, soles flat at the ankle height - 0.06
    for (const a of [-0.42, 0, 0.42]) { const t = cap(0.045, 0.2, orange, Math.sin(a) * 0.11, -0.035, 0.03 + Math.cos(a) * 0.11, ank); t.rotation.x = PI / 2; t.rotation.y = a; t.scale.set(1, 1, 0.75); }
    { const t = cap(0.04, 0.06, orange, 0, -0.035, -0.08, ank); t.rotation.x = PI / 2; }
    sph(0.075, orange, 0, -0.01, 0.02, ank, 1, 0.7, 1.1);
    return { hip, knee, ank, s };
  });
  // torso
  const torso = C.torso = new THREE.Group(); torso.position.y = 0.06; hips.add(torso);
  sph(0.38, fur, 0, 0.34, 0, torso, 1.0, 1.05, 0.82);
  { const g = new THREE.CylinderGeometry(0.37, 0.33, 0.62, 40, 1, true, -0.95, 1.9), b = mesh(g, new THREE.MeshStandardMaterial({ map: bibTex(), roughness: 0.75, side: THREE.DoubleSide }), 0, 0.34, 0.035, torso); b.scale.set(1.0, 1, 0.86); C.bib = b; }
  { const collar = mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 32), black, 0, 0.66, 0, torso); collar.rotation.x = PI / 2; }
  const neck = C.neck = new THREE.Group(); neck.position.y = 0.68; torso.add(neck);
  cyl(0.11, 0.13, 0.14, black, 0, 0.04, 0, neck);
  // head
  const head = C.head = new THREE.Group(); head.position.y = 0.1; neck.add(head);
  const skull = C.chickHead = new THREE.Group(); head.add(skull);
  sph(0.3, fur, 0, 0.24, 0, skull, 1.0, 1.02, 0.94);
  sph(0.22, fur, 0, 0.06, 0.04, skull, 1.15, 0.6, 1.0);   // cheeks / jaw mass
  // eyes: black sockets, white balls, purple irises, a catchlight
  C.eyes = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0.118 * s, 0.28, 0.215); g.rotation.y = 0.32 * s; skull.add(g);
    const sock = sph(0.098, black, 0, 0, -0.005, g, 1, 1.12, 0.5);
    const ball = new THREE.Group(); ball.position.z = 0.012; g.add(ball);
    sph(0.072, white, 0, 0, 0, ball, 1, 1, 0.75);
    const iris = sph(0.036, new THREE.MeshPhysicalMaterial({ color: '#a43cc8', roughness: 0.2, clearcoat: 1 }), 0, 0, 0.04, ball, 1, 1, 0.4);
    sph(0.018, black, 0, 0, 0.055, ball, 1, 1, 0.4);
    sph(0.007, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.012, 0.014, 0.062, ball);
    const lid = sph(0.1, fur, 0, 0, 0.01, g, 1.0, 1.1, 0.7); lid.visible = true; lid.scale.y = 0.001; lid.position.y = 0.05;   // blink lid
    return { g, ball, iris, lid, sock, s };
  });
  C.brows = [-1, 1].map((s) => { const b = rbox(0.15, 0.042, 0.045, 0.02, black, 0.125 * s, 0.41, 0.225, skull); b.rotation.z = 0.06 * s; b.rotation.y = 0.3 * s; return b; });
  // beak: upper beak fixed, the jaw hinges
  { const up = sph(0.13, orange, 0, 0.165, 0.3, skull, 1.12, 0.48, 1.55); up.rotation.x = 0.12; }
  const jaw = C.jaw = new THREE.Group(); jaw.position.set(0, 0.08, 0.2); skull.add(jaw);
  { const lo = sph(0.11, orange, 0, -0.035, 0.1, jaw, 1.05, 0.36, 1.35); lo.rotation.x = -0.08; }
  sph(0.09, new THREE.MeshStandardMaterial({ color: '#5a1210', roughness: 0.6 }), 0, 0.01, 0.08, jaw, 1.1, 0.35, 1.2);   // the mouth inside
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32; rbox(0.024, 0.03, 0.02, 0.006, tooth, Math.sin(a) * 0.085, 0.0, 0.1 + Math.cos(a) * 0.08, jaw); rbox(0.024, 0.03, 0.02, 0.006, tooth, Math.sin(a) * 0.1, 0.105, 0.24 + Math.cos(a) * 0.1, skull); }
  // the tuft: three feathers
  for (const [a, h, s] of [[-0.32, 0.17, 0.85], [0, 0.22, 1], [0.32, 0.16, 0.8]]) { const f = sph(0.05, fur, Math.sin(a) * 0.05, 0.53 + h * 0.4, -0.02, skull, 0.8 * s, 2.0 * s, 0.45); f.rotation.z = -a * 1.4; f.material = orange.clone(); f.material.color.set('#f2a838'); }
  // arms
  C.arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(0.4 * s, 0.56, 0); torso.add(sh);
    sph(0.13, fur, 0, 0, 0, sh); cap(0.1, J.ua - 0.1, fur, 0, -J.ua / 2, 0, sh);
    const el = new THREE.Group(); el.position.y = -J.ua; sh.add(el);
    sph(0.085, furD, 0, 0, 0, el); cap(0.085, J.fa - 0.08, fur, 0, -J.fa / 2, 0, el);
    const hand = new THREE.Group(); hand.position.y = -J.fa - 0.02; el.add(hand);
    sph(0.085, fur, 0, -0.04, 0, hand, 1.0, 1.0, 0.65);
    for (let i = 0; i < 3; i++) { const f = cap(0.03, 0.08, fur, (i - 1) * 0.045, -0.13, 0.0, hand); f.rotation.x = 0.15; }
    { const th = cap(0.03, 0.06, fur, -0.075 * s, -0.06, 0.04, hand); th.rotation.z = 0.7 * s; }
    return { sh, el, hand, s };
  });
  // the horse-head mask (hidden until the reveal): brown rubber, a white blaze, black muzzle, a dark mane
  const horse = C.horse = new THREE.Group(); horse.visible = false; head.add(horse);
  {
    const rub = new THREE.MeshPhysicalMaterial({ color: '#8b4a26', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 });
    const blaze = new THREE.MeshPhysicalMaterial({ color: '#f4eee6', roughness: 0.5, clearcoat: 0.3 }), muz = new THREE.MeshPhysicalMaterial({ color: '#1e1a1a', roughness: 0.4, clearcoat: 0.5 });
    const mane = std('#3a2014', { roughness: 0.85 });
    C.horseMats = { rub, blaze, muz, mane };
    sph(0.24, rub, 0, 0.36, -0.06, horse, 0.95, 1.1, 1.0);                     // the crown
    cyl(0.2, 0.25, 0.34, rub, 0, 0.02, -0.03, horse, 32);                        // the neck of the mask over the collar
    // the long face: from the forehead (local origin) down and forward to the muzzle along the snout group's +y
    // (the snout group's +y runs down the face; its -z is the front of the face, +z the underside)
    const snout = new THREE.Group(); snout.position.set(0, 0.56, 0.02); snout.rotation.x = 2.62; horse.add(snout);
    cap(0.14, 0.5, rub, 0, 0.3, 0, snout).scale.set(1, 1, 0.92);
    sph(0.16, rub, 0, 0.08, 0.02, snout, 1.08, 0.9, 1.0);
    sph(0.15, rub, 0, 0.5, 0.025, snout, 1.0, 0.85, 1.05);
    sph(0.13, muz, 0, 0.63, 0.02, snout, 1.0, 0.62, 1.0);                          // the dark muzzle tip
    for (const s of [-1, 1]) { const n = sph(0.026, std('#050405', { roughness: 0.8 }), 0.06 * s, 0.68, -0.07, snout, 0.8, 0.6, 1.3); n.rotation.z = 0.4 * s; }
    { const b = cap(0.055, 0.42, blaze, 0, 0.3, -0.117, snout); b.scale.set(0.8, 1, 0.35); }   // the blaze down the face
    { const m = rbox(0.2, 0.014, 0.05, 0.006, std('#0c0808'), 0, 0.64, 0.105, snout); m.rotation.x = 0.35; }   // the mouth line, on the underside
    for (let i = 0; i < 5; i++) rbox(0.03, 0.03, 0.022, 0.006, std('#efe6cc', { roughness: 0.35 }), (i - 2) * 0.034, 0.6, 0.115, snout);
    C.horseEyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(0.17 * s, 0.44, 0.06); horse.add(e); sph(0.05, white, 0, 0, 0, e, 0.6, 1, 1); sph(0.03, black, 0.022 * s, 0, 0.012, e, 0.5, 1, 1); sph(0.008, new THREE.MeshBasicMaterial({ color: '#fff' }), 0.03 * s, 0.012, 0.02, e); return e; });
    for (const s of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.065, 0.22, 16), rub, 0.12 * s, 0.6, -0.08, horse); ear.rotation.set(-0.25, 0, -0.32 * s); ear.scale.z = 0.55; }
    for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.22, m = rbox(0.1, 0.05, 0.11, 0.02, mane, 0, 0.3 + Math.cos(a) * 0.27, -0.04 + Math.sin(a) * -0.27, horse); m.rotation.x = a; m.rotation.z = (hash(i) - 0.5) * 0.4; }
    { const f = rbox(0.16, 0.06, 0.12, 0.03, mane, 0, 0.56, 0.06, horse); f.rotation.x = -0.5; }   // the forelock
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  return C;
}

// ---- masks: each faces +z, about 0.42 m across, origin at its centre
function maskFace(g, col, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: o.rough ?? 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, map: o.map || null });
  const dark = std('#120c0c', { roughness: 0.9 });
  sph(0.2, m, 0, 0, 0, g, 1.0, 1.0, 0.6);
  for (const s of [-1, 1]) sph(0.045, dark, 0.075 * s, 0.04, 0.1, g, 1.1, 0.9, 0.5);   // eye holes
  return m;
}
export function mask(kind, troll) {
  const g = new THREE.Group(), tooth = std('#efe7d0', { roughness: 0.4 }), dark = std('#120c0c');
  const teeth = (y, z, n, w) => { for (let i = 0; i < n; i++) rbox(0.026, 0.034, 0.02, 0.006, tooth, (i - (n - 1) / 2) * w, y, z, g); };
  if (kind === 'fox') {
    const m = maskFace(g, '#b8342a'); for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.07, 0.2, 4), m, 0.13 * s, 0.2, -0.02, g); e.rotation.z = -0.35 * s; e.scale.z = 0.4; }
    const sn = cap(0.07, 0.12, m, 0, -0.07, 0.13, g); sn.rotation.x = PI / 2; sph(0.03, dark, 0, -0.04, 0.24, g); teeth(-0.12, 0.18, 6, 0.028);
    { const p = sph(0.06, std('#1a1414'), 0.075, 0.04, 0.115, g, 1.2, 1.0, 0.35); }   // an eyepatch
  } else if (kind === 'bear') {
    const m = maskFace(g, '#7a4a2a'); for (const s of [-1, 1]) sph(0.06, m, 0.15 * s, 0.17, -0.02, g, 1, 1, 0.5);
    sph(0.1, std('#c89a6a'), 0, -0.07, 0.1, g, 1.2, 0.8, 0.8); sph(0.035, dark, 0, -0.03, 0.18, g); teeth(-0.13, 0.15, 6, 0.03);
    cyl(0.07, 0.07, 0.1, std('#151214', { roughness: 0.4 }), 0, 0.24, -0.02, g).rotation.x = -0.15; cyl(0.1, 0.1, 0.012, std('#151214'), 0, 0.19, -0.02, g);   // a little top hat
  } else if (kind === 'wolf') {
    const m = maskFace(g, '#ece6e2'); for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.07, 0.18, 4), m, 0.13 * s, 0.19, -0.02, g); e.rotation.z = -0.3 * s; e.scale.z = 0.4; sph(0.035, std('#f0a0b8'), 0.1 * s, -0.05, 0.1, g, 1, 0.7, 0.4); }
    const sn = cap(0.065, 0.1, m, 0, -0.07, 0.13, g); sn.rotation.x = PI / 2; sph(0.03, std('#e85a8a'), 0, -0.04, 0.23, g); teeth(-0.12, 0.17, 6, 0.027);
  } else if (kind === 'bunny') {
    const m = maskFace(g, '#b9a6e8'); for (const s of [-1, 1]) { const e = cap(0.045, 0.22, m, 0.07 * s, 0.3, -0.03, g); e.rotation.z = -0.15 * s; e.scale.z = 0.5; }
    sph(0.07, std('#ece4f6'), 0, -0.08, 0.1, g, 1.3, 0.8, 0.7); sph(0.025, std('#e85a8a'), 0, -0.04, 0.16, g); rbox(0.05, 0.05, 0.02, 0.008, tooth, 0, -0.12, 0.14, g);
  } else if (kind === 'glam') {   // a cream bear with painted rainbow bolts and a black mini hat
    const tx = ctex(512, 512, (c, w, h) => { c.fillStyle = '#f4e8c8'; c.fillRect(0, 0, w, h); const cols = ['#e8392e', '#f2b52a', '#2eb8e8']; for (let k = 0; k < 3; k++) { c.strokeStyle = cols[k]; c.lineWidth = 16; for (const sx of [1, -1]) { c.beginPath(); const x0 = w / 2 + sx * (70 + k * 22); c.moveTo(x0, 120); c.lineTo(x0 + sx * 40, 220); c.lineTo(x0 + sx * 10, 250); c.lineTo(x0 + sx * 50, 360); c.stroke(); } } });
    const m = maskFace(g, '#ffffff', { map: tx }); for (const s of [-1, 1]) sph(0.06, std('#e8a43a'), 0.15 * s, 0.17, -0.02, g, 1, 1, 0.5);
    sph(0.09, std('#f8f2e4'), 0, -0.08, 0.1, g, 1.3, 0.8, 0.8); sph(0.045, new THREE.MeshPhysicalMaterial({ color: '#e8201e', roughness: 0.25, clearcoat: 1 }), 0, -0.04, 0.19, g);   // a clown nose cyl(0.05, 0.05, 0.06, std('#151214'), 0.06, 0.22, 0, g); cyl(0.07, 0.07, 0.01, std('#151214'), 0.06, 0.19, 0, g);
  } else if (kind === 'troll') {   // the classic troll meme face on a white mask
    const tx = new THREE.CanvasTexture(troll); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshPhysicalMaterial({ color: '#f8f6f2', roughness: 0.45, clearcoat: 0.3 }); sph(0.21, m, 0, 0, 0, g, 1.05, 1.0, 0.55);
    const d = mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.5 }), 0, 0, 0.118, g); d.castShadow = false;
  } else if (kind === 'chick') {   // a cheap copy of Chicky's own face
    const m = maskFace(g, '#f2b632'); const b = cap(0.06, 0.1, std('#f07a1e', { roughness: 0.4 }), 0, -0.07, 0.13, g); b.rotation.x = PI / 2; b.scale.set(1.2, 1, 0.7);
    for (const s of [-1, 1]) rbox(0.09, 0.025, 0.02, 0.01, dark, 0.08 * s, 0.11, 0.1, g).rotation.z = -0.12 * s;
  } else if (kind === 'cat') {
    const m = maskFace(g, '#5a8ad0'); for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.08, 0.15, 3), m, 0.13 * s, 0.18, -0.02, g); e.rotation.z = -0.3 * s; e.scale.z = 0.4; }
    sph(0.07, std('#e8eef8'), 0, -0.08, 0.1, g, 1.3, 0.8, 0.7); sph(0.022, std('#e85a8a'), 0, -0.05, 0.16, g); for (const s of [-1, 1]) for (const k of [-1, 1]) { const w = box(0.12, 0.004, 0.004, dark, 0.13 * s, -0.07 + k * 0.02, 0.14, g); w.rotation.z = k * 0.15 * s; }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return g;
}

// ---- the room: the mask wall is the x = +0.95 plane (facing -x); Chicky stands near the origin facing +z.
export const WALLX = 0.95;
export function room(R, { troll }) {
  const O = { masks: [] };
  // checker floor
  const chk = ctex(1024, 1024, (g, w, h) => { const n = 8; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#141418' : '#ece8e0'; g.fillRect(i * w / n, j * h / n, w / n, h / n); } }, [5, 5]);
  const fl = mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.32, metalness: 0.05 }), 0, 0, 0, R); fl.rotation.x = -PI / 2; fl.castShadow = false; O.floor = fl;
  // brick mask wall
  const brick = ctex(1024, 1024, (g, w, h) => { const R2 = rng(3); g.fillStyle = '#3a2420'; g.fillRect(0, 0, w, h); const bw = 128, bh = 48; for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) { const x = c * bw + (r % 2) * bw / 2, k = 0.75 + R2() * 0.5; g.fillStyle = `rgb(${(122 * k) | 0},${(66 * k) | 0},${(50 * k) | 0})`; g.fillRect(x + 4, r * bh + 4, bw - 8, bh - 8); } }, [3, 2]);
  const wall = O.wall = mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 }), WALLX + 0.12, 1.6, -0.6, R); wall.rotation.y = -PI / 2;
  // the masks on pegs, in a grid on the wall (z across, y up)
  const kinds = [['fox', 'bear', 'wolf', 'cat'], ['glam', 'troll', 'bunny', 'chick'], ['bear', 'fox', 'cat', 'wolf']];
  kinds.forEach((row, r) => row.forEach((k, c) => {
    const m = mask(k, troll); m.scale.setScalar(1.3); const y = 2.35 - r * 0.6, z = 0.4 - c * 0.62 + (r % 2) * 0.14; m.position.set(WALLX - 0.02, y, z); m.rotation.y = -PI / 2 + (hash(r * 7 + c) - 0.5) * 0.25; m.rotation.z = (hash(r * 3 + c * 5) - 0.5) * 0.12; R.add(m); O.masks.push({ m, kind: k, y, z });
    cyl(0.012, 0.012, 0.12, std('#8a8a90', { metalness: 0.8, roughness: 0.3 }), WALLX + 0.06, y + 0.22, z, R).rotation.z = PI / 2;
  }));
  // back wall (-z) with arcade cabinets and a neon star; side wall (-x)
  const plaster = std('#5a4248', { roughness: 0.9 });
  { const b = mesh(new THREE.PlaneGeometry(16, 3.2), plaster, 0, 1.6, -4.2, R); }
  { const b = mesh(new THREE.PlaneGeometry(16, 3.2), plaster, -4.5, 1.6, 0, R); b.rotation.y = PI / 2; }
  { const b = mesh(new THREE.PlaneGeometry(16, 3.2), plaster, 0, 1.6, 6, R); b.rotation.y = PI; }
  // a black-and-white checker band along the walls
  const band = ctex(512, 32, (g, w, h) => { for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#111' : '#eee'; g.fillRect(i * w / 32, 0, w / 32, h / 2); g.fillStyle = i % 2 ? '#eee' : '#111'; g.fillRect(i * w / 32, h / 2, w / 32, h / 2); } }, [6, 1]);
  { const b = mesh(new THREE.PlaneGeometry(16, 0.2), new THREE.MeshStandardMaterial({ map: band, roughness: 0.6 }), 0, 1.0, -4.18, R); }
  { const b = mesh(new THREE.PlaneGeometry(16, 0.2), new THREE.MeshStandardMaterial({ map: band, roughness: 0.6 }), -4.48, 1.0, 0, R); b.rotation.y = PI / 2; }
  // ceiling with panel lights
  { const c = mesh(new THREE.PlaneGeometry(16, 16), std('#2a2428', { roughness: 0.95 }), 0, 3.2, 0, R); c.rotation.x = PI / 2; c.castShadow = false; }
  O.lights = [];
  for (const [x, z] of [[-1.2, -1.2], [-1.2, 1.4], [1.0, 1.6], [-3, -2.8], [0.6, -2.8], [-3.2, 1.5], [0.2, 3.6]]) { const p = box(1.1, 0.03, 0.55, new THREE.MeshBasicMaterial({ color: '#fff4e0' }), x, 3.18, z, R); p.castShadow = false; O.lights.push([x, 3.0, z]); }
  for (let i = -6; i <= 6; i++) { box(0.02, 0.02, 16, std('#18141a'), i * 1.2, 3.17, 0, R); box(16, 0.02, 0.02, std('#18141a'), 0, 3.17, i * 1.2, R); }
  // arcade cabinets along the back wall, glowing screens and marquees
  const cabCols = ['#e8392e', '#2e6ae8', '#f2b52a', '#3ab04a', '#a63cd8'];
  for (let i = 0; i < 6; i++) {
    const x = -3.6 + i * 0.95, cab = new THREE.Group(); cab.position.set(x, 0, -3.8); R.add(cab); const col = cabCols[i % 5];
    rbox(0.72, 1.75, 0.7, 0.03, std('#1a1620', { roughness: 0.5 }), 0, 0.875, 0, cab); box(0.74, 0.05, 0.72, std(col, { roughness: 0.4 }), 0, 1.0, 0.0, cab);
    const scr = box(0.56, 0.42, 0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.35), toneMapped: true }), 0, 1.32, 0.36, cab); scr.castShadow = false;
    const mq = box(0.64, 0.16, 0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.4) }), 0, 1.65, 0.36, cab); mq.castShadow = false;
    box(0.6, 0.05, 0.25, std('#2a2430'), 0, 1.05, 0.42, cab);
  }
  // party tables with hats and plates
  for (const [x, z] of [[-2.4, -1.6], [-2.6, 1.0]]) {
    const t = new THREE.Group(); t.position.set(x, 0, z); R.add(t); const cloth = ctex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#c8282a' : '#f4ece0'; g.fillRect(i * 32, j * 32, 32, 32); } });
    box(1.6, 0.05, 0.9, new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.8 }), 0, 0.76, 0, t); for (const sx of [-0.7, 0.7]) for (const sz of [-0.35, 0.35]) cyl(0.03, 0.03, 0.74, std('#7a7a80', { metalness: 0.7, roughness: 0.3 }), sx, 0.37, sz, t);
    for (let k = 0; k < 4; k++) { const h = mesh(new THREE.ConeGeometry(0.06, 0.18, 16), std(cabCols[k], { roughness: 0.5 }), -0.55 + k * 0.37, 0.87, (k % 2 ? 0.2 : -0.2), t); cyl(0.11, 0.11, 0.01, std('#f6f2ea'), -0.55 + k * 0.37, 0.79, (k % 2 ? -0.2 : 0.2), t); }
  }
  // balloons: glossy clusters with strings
  O.balloons = [];
  const bcol = ['#1e9a3a', '#1e4ad8', '#d82a2a', '#f2c02a', '#9a2ad8', '#1e9a3a', '#1e4ad8'];
  const clusters = [[-0.9, -1.6, 7], [-3.2, 3.6, 6], [0.4, -2.6, 5], [-3.6, -0.4, 6]];
  clusters.forEach(([cx, cz, n], ci) => { for (let i = 0; i < n; i++) {
    const a = i * 2.39 + ci, r = 0.12 + 0.18 * hash(i + ci * 9), y = 1.85 + 0.45 * hash(i * 3 + ci), col = bcol[(i + ci) % bcol.length];
    const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 });
    const b = sph(0.17, m, cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, R, 1, 1.15, 1); O.balloons.push({ b, y0: y, ph: hash(i * 5 + ci) * 6 });
    const s = cyl(0.002, 0.002, y - 0.9, std('#e8e8e8'), b.position.x, (y + 0.9) / 2 - 0.1, b.position.z, R, 4); s.castShadow = false;
  } cyl(0.06, 0.08, 0.12, std('#b8b8c0', { metalness: 0.8, roughness: 0.3 }), cx, 0.06 + 0.8, cz, R); });
  // hanging stars
  O.stars = [];
  for (let i = 0; i < 9; i++) {
    const shp = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = PI / 2 + k * PI / 5, r = k % 2 ? 0.05 : 0.12; if (k) shp.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shp.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const st = mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.02, bevelEnabled: false }), std(['#f2c02a', '#e8e4dc', '#e8392e'][i % 3], { metalness: 0.6, roughness: 0.3 }), -3.4 + 0.9 * i * 0.9, 2.55 + 0.2 * hash(i), -2.0 + 3.6 * hash(i * 7), R);
    O.stars.push(st); cyl(0.002, 0.002, 0.6, std('#ddd'), st.position.x, st.position.y + 0.35, st.position.z, R, 4).castShadow = false;
  }
  return O;
}
