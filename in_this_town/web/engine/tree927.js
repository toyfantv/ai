// ep927 props: the dead tree (real, and the fake: a steel tube wrapped in crumpled iron painted like bark, cut away to show the
// ladder inside), the trench (plank revetments, duckboards, a fire step, sandbags), the poppy field, the enemy's sniper nest,
// rolling hills, and a 2D overlay for the scope / spyglass / lens views and the blueprint insert.
// Units: metres via M() (S = 3.4 scene units a metre, toaster769). Everything is a pure function of what the episode passes in.
import * as THREE from 'three';
import * as T7 from './toaster769.js';
import { pf, pfMany } from './shadowtown.js';

const { S, M, hash } = T7;
export const v = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- textures
export function canvasTex(w, h, draw, rep) { const t = T7.canvasTex(w, h, draw); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export function barkTex(seed = 1, { burn = null, knotRing = false } = {}) {
  return canvasTex(512, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#463a32'); g.addColorStop(0.5, '#5a4b40'); g.addColorStop(1, '#463a32');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // vertical fissures: dark wavy grooves with light ridges beside them
    for (let i = 0; i < 70; i++) {
      const x0 = hash(i * 3.1 + seed) * w, amp = 4 + 10 * hash(i + seed * 2), ph = hash(i * 7 + seed) * 6;
      c.strokeStyle = `rgba(18,12,9,${0.45 + 0.4 * hash(i * 5 + seed)})`; c.lineWidth = 2 + 6 * hash(i * 11 + seed);
      c.beginPath(); const y0 = hash(i * 13 + seed) * h * 0.5, len = h * (0.3 + 0.7 * hash(i * 17 + seed));
      for (let y = y0; y < y0 + len; y += 12) { const x = x0 + amp * Math.sin(y * 0.012 + ph) + 3 * Math.sin(y * 0.07 + i); y === y0 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.stroke();
      c.strokeStyle = `rgba(150,132,115,${0.12 + 0.12 * hash(i + seed * 9)})`; c.lineWidth = 2;
      c.beginPath(); for (let y = y0; y < y0 + len; y += 12) { const x = x0 + 5 + amp * Math.sin(y * 0.012 + ph) + 3 * Math.sin(y * 0.07 + i); y === y0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    }
    // horizontal checks, specks
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '20,14,10' : '170,150,130'},${0.15 + 0.2 * hash(i + 3)})`; c.fillRect(hash(i * 1.7 + seed) * w, hash(i * 2.9 + seed) * h, 6 + 18 * hash(i + 5), 2 + 2 * hash(i + 7)); }
    if (burn) { const [bx, by, br] = burn; const rg = c.createRadialGradient(bx * w, by * h, 4, bx * w, by * h, br * w);
      rg.addColorStop(0, 'rgba(8,6,5,0.98)'); rg.addColorStop(0.55, 'rgba(14,10,8,0.85)'); rg.addColorStop(1, 'rgba(14,10,8,0)'); c.fillStyle = rg; c.beginPath(); c.ellipse(bx * w, by * h, br * w, br * h * 0.6, 0, 0, 6.283); c.fill();
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,${120 + 60 * hash(i)},40,${0.12 * hash(i + 2)})`; c.fillRect(bx * w + (hash(i * 3) - 0.5) * br * w, by * h + (hash(i * 5) - 0.5) * br * h * 0.5, 3, 3); } }
    void knotRing;
  }, [3, 1]);
}
export function plankTex(base = '#c9925a', seed = 2, vertical = false) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    const n = 8, bh = h / n;
    for (let i = 0; i < n; i++) {
      const tone = 0.86 + 0.24 * hash(i * 3 + seed);
      c.fillStyle = `rgba(${tone > 1 ? '255,235,200' : '60,30,10'},${Math.abs(tone - 1) * 0.9})`; c.fillRect(0, i * bh, w, bh);
      c.strokeStyle = 'rgba(80,40,15,0.25)'; c.lineWidth = 1.5;
      for (let k = 0; k < 9; k++) { const y0 = i * bh + bh * hash(i * 9 + k + seed); c.beginPath(); c.moveTo(0, y0); for (let x = 0; x <= w; x += 32) c.lineTo(x, y0 + 3 * Math.sin(x * 0.02 + k + i)); c.stroke(); }
      c.fillStyle = 'rgba(40,18,6,0.85)'; c.fillRect(0, i * bh, w, 4);                    // the gap between boards
      c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(0, i * bh + 4, w, 2);
      for (let k = 0; k < 2; k++) { const x = w * hash(i * 5 + k + seed); c.fillStyle = 'rgba(50,30,20,0.9)'; c.beginPath(); c.arc(x, i * bh + bh * 0.3, 3, 0, 6.283); c.arc(x, i * bh + bh * 0.7, 3, 0, 6.283); c.fill(); }   // nails
    }
    if (vertical) { const im = c.getImageData(0, 0, w, h); void im; }
  });
}
export function soilTex(seed = 5) {
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#7a4a2c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 50000; i++) { const s2 = 1 + 2.4 * hash(i + seed); c.fillStyle = i % 3 ? `rgba(38,18,8,${0.15 + 0.3 * hash(i)})` : `rgba(170,105,60,${0.12 + 0.25 * hash(i + 1)})`; c.beginPath(); c.arc(hash(i * 1.3 + seed) * w, hash(i * 2.7 + seed) * h, s2, 0, 6.283); c.fill(); }
    for (let i = 0; i < 110; i++) { const x = hash(i + 101 + seed) * w, y = hash(i + 202 + seed) * h, r = 3 + 6 * hash(i + 303); c.fillStyle = ['#b9b2a6', '#8c857c', '#d4c9b6'][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 0.7, hash(i) * 3, 0, 6.283); c.fill(); c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + 1.5, y + 2, r, r * 0.5, 0, 0, Math.PI); c.fill(); }
  }, [4, 4]);
}
export function grassTex(seed = 7) {
  return canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#4fa32a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) { const x = hash(i * 1.7 + seed) * w, y = hash(i * 3.1 + seed) * h; c.strokeStyle = ['#3d8a20', '#72c63e', '#5bb02e', '#2f7018', '#8ad650'][i % 5]; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 * (hash(i) - 0.5), y - 6 - 6 * hash(i + 9)); c.stroke(); } }, [60, 60]);
}
export function steelTex(seed = 9) {
  return canvasTex(512, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8d949c'); g.addColorStop(0.5, '#b4bbc2'); g.addColorStop(1, '#8d949c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '40,45,50'},${0.05 + 0.06 * hash(i + 1)})`; c.fillRect(hash(i * 1.3 + seed) * w, hash(i * 2.1 + seed) * h, 30 * hash(i + 4), 1); }
    for (let k = 0; k < 4; k++) { const y = (k + 0.5) * h / 4; c.fillStyle = 'rgba(40,44,50,0.55)'; c.fillRect(0, y, w, 3); for (let x = 8; x < w; x += 22) { c.fillStyle = '#5a6068'; c.beginPath(); c.arc(x, y - 9, 3.4, 0, 6.283); c.arc(x, y + 12, 3.4, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x - 2, y - 11, 2, 2); c.fillRect(x - 2, y + 10, 2, 2); } }
    c.fillStyle = 'rgba(40,44,50,0.55)'; c.fillRect(w * 0.5, 0, 3, h); for (let y = 8; y < h; y += 22) { c.fillStyle = '#5a6068'; c.beginPath(); c.arc(w * 0.5 - 9, y, 3.4, 0, 6.283); c.arc(w * 0.5 + 12, y, 3.4, 0, 6.283); c.fill(); }
  }, [2, 1]);
}

// ---------------------------------------------------------------- the trees
// opts: { H (metres above ground), R, below (metres under ground), fake, seed, branchDir, clip: [planes] }
// returns { root, parts: {...}, slotY, R, H } ; local origin = trunk centre at ground level
export function makeTree(o = {}) {
  const H = o.H ?? 6.2, R = o.R ?? 0.72, below = o.below ?? 1.4, seed = o.seed ?? 3, fake = !!o.fake;
  const root = new THREE.Group(); const parts = {};
  const btex = barkTex(seed, { burn: [0.3, 0.72, 0.09] }); btex.repeat.set(2, 1.5);
  const barkM = new THREE.MeshStandardMaterial({ map: btex, bumpMap: btex, bumpScale: 4, roughness: 0.92, color: fake ? '#d6cfc8' : '#ffffff', side: fake ? THREE.DoubleSide : THREE.FrontSide });
  if (o.clip) barkM.clippingPlanes = o.clip;
  parts.barkM = barkM;
  // the trunk: a lumpy cylinder, its top edge broken; the fake one is open (a shell), crumpled a little more
  const tall = H + below, geo = new THREE.CylinderGeometry(R * 0.9 * S, R * S, tall * S, 40, 36, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), hy = (y / S + tall / 2);
    let r = 1 + 0.05 * Math.sin(a * 5 + seed) + 0.04 * Math.sin(a * 11 + hy * 1.3 + seed) + 0.03 * Math.sin(hy * 2.1 + a * 3);
    if (fake) r += 0.035 * Math.sin(a * 17 + hy * 6.3) * Math.sin(hy * 4.1 + a * 2);   // crumpled iron
    if (fake) r = Math.max(r, 0.95);
    if (hy < below + 0.3) r *= 1 + 0.12 * (1 - hy / (below + 0.3));                     // the flare at the root
    let yy = y;
    if (hy > tall - 0.01) yy -= S * (0.15 + 0.5 * Math.abs(Math.sin(a * 3.3 + seed)) * (0.5 + 0.5 * Math.sin(a * 7.1)));   // a jagged broken top
    p.setXYZ(i, x * r, yy, z * r);
  }
  geo.computeVertexNormals();
  const trunk = new THREE.Mesh(geo, barkM); trunk.position.y = (tall / 2 - below) * S; trunk.castShadow = trunk.receiveShadow = true; root.add(trunk); parts.trunk = trunk;
  // the broken top: a ragged lid a little below the rim (the real tree), with growth rings
  const ringT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#8a6a4a'; c.fillRect(0, 0, w, h); for (let r2 = 120; r2 > 0; r2 -= 9) { c.strokeStyle = `rgba(60,40,25,${0.35 + 0.2 * hash(r2)})`; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, r2, 0, 6.283); c.stroke(); } c.fillStyle = 'rgba(30,20,12,0.6)'; c.beginPath(); c.arc(128, 128, 10, 0, 6.283); c.fill(); });
  if (!fake) { const lid = new THREE.Mesh(new THREE.CircleGeometry(R * 0.88 * S, 32), new THREE.MeshStandardMaterial({ map: ringT, roughness: 0.9 })); lid.rotation.x = -Math.PI / 2; lid.position.y = (H - 0.45) * S; lid.receiveShadow = true; root.add(lid); parts.lid = lid; }
  // the branch stub: tapered, broken at its end
  const bd = (o.branchDir || v(-0.55, 0.62, -0.56)).clone().normalize();
  const bl = 1.5, bg = new THREE.CylinderGeometry(0.075 * S, 0.17 * S, bl * S, 14, 6); bg.translate(0, bl / 2 * S, 0);
  { const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / S; if (y > bl - 0.01) bp.setY(i, bp.getY(i) - S * 0.12 * Math.abs(Math.sin(i * 1.7))); } bg.computeVertexNormals(); }
  const branch = new THREE.Mesh(bg, barkM); branch.position.y = H * 0.66 * S; branch.position.addScaledVector(v(bd.x, 0, bd.z).normalize(), R * 0.7 * S);
  branch.quaternion.setFromUnitVectors(v(0, 1, 0), bd); branch.castShadow = branch.receiveShadow = true; root.add(branch); parts.branch = branch;
  parts.branchTip = (k = 0.85) => branch.localToWorld(v(0, bl * k * S, 0));
  // the knot: a swollen ring on the trench side (+z), and a second smaller one
  const knotM = new THREE.MeshStandardMaterial({ map: btex, roughness: 0.9, color: '#cfc6bc' }); if (o.clip) knotM.clippingPlanes = o.clip;
  for (const [y, s2, a] of [[1.55, 1, 0.25], [3.1, 0.65, -0.6]]) {
    const k = new THREE.Mesh(new THREE.TorusGeometry(0.13 * s2 * S, 0.07 * s2 * S, 10, 20), knotM); const ang = Math.PI / 2 + a;
    k.position.set(Math.cos(ang) * R * 1.02 * S, y * S, Math.sin(ang) * R * 1.02 * S); k.lookAt(k.position.clone().multiplyScalar(2).setY(y * S)); k.castShadow = true; root.add(k);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s2 * S, 10, 8), knotM); c2.position.copy(k.position); c2.scale.set(1, 1, 0.5); c2.lookAt(k.position.clone().multiplyScalar(2).setY(y * S)); root.add(c2);
    if (!parts.knot) parts.knot = k;
  }
  // roots (under the ground; seen in the cut-away shots)
  if (!fake) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + seed, rg = new THREE.CylinderGeometry(0.04 * S, 0.16 * S, 1.3 * S, 8); rg.translate(0, -0.65 * S, 0);
    const r = new THREE.Mesh(rg, barkM); r.position.set(Math.cos(a) * R * 0.7 * S, (-below + 0.35) * S, Math.sin(a) * R * 0.7 * S); r.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); root.add(r); }
  if (fake) {
    // the steel tube inside (riveted), the ladder at the back (-x), the slot toward the enemy (-z), the bottom hatch
    const st = steelTex(seed + 2); st.repeat.set(3, 2);
    const steelM = new THREE.MeshStandardMaterial({ map: st, metalness: 0.55, roughness: 0.42, color: '#ffffff', side: THREE.DoubleSide }); if (o.clip) steelM.clippingPlanes = o.clip;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.78 * S, R * 0.78 * S, (tall - 0.75) * S, 40, 1, true), steelM); tube.position.y = ((tall - 0.75) / 2 - below) * S; tube.receiveShadow = true; tube.castShadow = true; root.add(tube); parts.tube = tube;
    const rimM = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.9, side: THREE.DoubleSide }); if (o.clip) rimM.clippingPlanes = o.clip;
    const lidT = new THREE.Mesh(new THREE.CircleGeometry(R * 0.8 * S, 32), new THREE.MeshStandardMaterial({ map: ringT, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: o.clip || [] }));
    lidT.rotation.x = -Math.PI / 2; lidT.position.y = (H - 0.8) * S; root.add(lidT); parts.lid = lidT;
    const ladM = new THREE.MeshStandardMaterial({ color: '#9aa2aa', metalness: 0.7, roughness: 0.35 });
    parts.tubeR = R * 0.78; const lx = -(parts.tubeR - 0.12); parts.ladderX = lx; const lad = new THREE.Group(); lad.position.set(lx * S, 0, 0); root.add(lad); parts.ladder = lad;
    for (const zz of [-0.24, 0.24]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, tall * S, 0.05 * S), ladM); rail.position.set(0, (tall / 2 - below) * S, zz * S); rail.castShadow = true; lad.add(rail); }
    parts.rungs = [];
    for (let y = -below + 0.3; y < H - 0.8; y += 0.34) { const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * S, 0.022 * S, 0.5 * S, 8), ladM); rung.rotation.x = Math.PI / 2; rung.position.set(0.02 * S, y * S, 0); rung.castShadow = true; lad.add(rung); parts.rungs.push(y); }
    parts.slotY = o.slotY ?? 4.55;
    // the slot: a dark recess in the shell on the -z side, its hatch slides up
    const slotG = new THREE.Group(); slotG.position.set(0, parts.slotY * S, -(R * 0.98) * S); root.add(slotG); parts.slot = slotG;
    const dark = new THREE.Mesh(new THREE.BoxGeometry(0.42 * S, 0.15 * S, 0.12 * S), new THREE.MeshStandardMaterial({ color: '#050403', roughness: 1 })); slotG.add(dark); parts.slotDark = dark;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5 * S, 0.22 * S, 0.06 * S), new THREE.MeshStandardMaterial({ color: '#3a3430', metalness: 0.4, roughness: 0.6 })); frame.position.z = 0.02 * S;
    { const fg = new THREE.BoxGeometry(0.5 * S, 0.035 * S, 0.06 * S); for (const yy of [-0.095, 0.095]) { const b = new THREE.Mesh(fg, frame.material); b.position.set(0, yy * S, -0.03 * S); slotG.add(b); } }
    void frame;
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.44 * S, 0.16 * S, 0.03 * S), barkM.clone()); hatch.material.clippingPlanes = []; hatch.material.side = THREE.FrontSide; hatch.position.z = -0.07 * S; slotG.add(hatch); parts.hatch = hatch;
    // the wire mesh (hidden until it's fitted), painted like bark once 'painted' > 0
    const meshT = canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#d8dde2'; c.lineWidth = 2.2; for (let x = 0; x <= w; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
    const wireM = new THREE.MeshStandardMaterial({ map: meshT, transparent: true, alphaTest: 0.3, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide, color: '#ffffff' });
    const wire = new THREE.Mesh(new THREE.PlaneGeometry(0.46 * S, 0.18 * S), wireM); wire.position.z = -0.075 * S; wire.visible = false; slotG.add(wire); parts.wire = wire;
    parts.paint = (k) => { wireM.color.set('#ffffff').lerp(new THREE.Color('#4a3c32'), k); wireM.metalness = 0.6 * (1 - k); };
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.76 * S, R * 0.76 * S, 0.04 * S, 28), new THREE.MeshStandardMaterial({ color: '#7d848c', metalness: 0.6, roughness: 0.4 }));
    hb.position.y = (-below + 0.02) * S; root.add(hb); parts.hatchBottom = hb;
    void rimM;
  }
  root.traverse((m) => { if (m.isMesh && m.material && !m.material.clippingPlanes?.length && o.clipAll) m.material.clippingPlanes = o.clipAll; });
  return { root, parts, H, R, below };
}

// ---------------------------------------------------------------- small props (metres)
export const std = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, ...o });
export function boxM(w, h, d, mat, x = 0, y = 0, z = 0, par) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.set(x * S, y * S, z * S); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; }
export function cylM(r0, r1, h, mat, x = 0, y = 0, z = 0, par, seg = 16) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0 * S, r1 * S, h * S, seg), mat); b.position.set(x * S, y * S, z * S); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; }
export function binoculars() { const g = new THREE.Group(), bm = std('#2a2a2c', { roughness: 0.4, metalness: 0.3 }), gl = std('#9fd0ff', { metalness: 0.9, roughness: 0.05, emissive: '#3a6a9a', emissiveIntensity: 0.4 });
  for (const x of [-0.04, 0.04]) { const t = cylM(0.028, 0.032, 0.13, bm, x, 0, 0, g); t.rotation.x = Math.PI / 2; const l = cylM(0.026, 0.026, 0.005, gl, x, 0, -0.066, g); l.rotation.x = Math.PI / 2; }
  boxM(0.05, 0.02, 0.06, bm, 0, 0, 0, g); return g; }
export function spyglass() { const g = new THREE.Group(), br = std('#d6a548', { metalness: 0.9, roughness: 0.25 }), lt = std('#5a3a22', { roughness: 0.7 }), gl = std('#bfe6ff', { metalness: 1, roughness: 0.02, emissive: '#5a8ab0', emissiveIntensity: 0.5 });
  const a = cylM(0.03, 0.03, 0.22, lt, 0, 0, 0.11, g); a.rotation.x = Math.PI / 2; const b = cylM(0.024, 0.024, 0.22, br, 0, 0, 0.3, g); b.rotation.x = Math.PI / 2; const c = cylM(0.019, 0.019, 0.16, br, 0, 0, 0.47, g); c.rotation.x = Math.PI / 2;
  const r1 = cylM(0.034, 0.034, 0.02, br, 0, 0, 0.005, g); r1.rotation.x = Math.PI / 2; const r2 = cylM(0.028, 0.028, 0.02, br, 0, 0, 0.225, g); r2.rotation.x = Math.PI / 2;
  const l = cylM(0.02, 0.02, 0.004, gl, 0, 0, 0.552, g); l.rotation.x = Math.PI / 2; g.lens = l; return g; }   // eyepiece at z = 0, lens at +z
export function stickWith(kind) {
  // a 1.6 m pole with a thing on top: mirror, glove, pan, lunch (a baguette and a sausage)
  const g = new THREE.Group(), wood = std('#8a5a30', { roughness: 0.8 });
  cylM(0.018, 0.02, 1.6, wood, 0, 0.8, 0, g, 8);
  const top = new THREE.Group(); top.position.y = 1.6 * S; g.add(top); g.top = top;
  if (kind === 'mirror') { const fr = new THREE.Mesh(new THREE.TorusGeometry(0.09 * S, 0.014 * S, 8, 24), std('#c8ccd2', { metalness: 0.9, roughness: 0.2 })); fr.position.y = 0.09 * S; top.add(fr);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.085 * S, 24), std('#e8f6ff', { metalness: 1, roughness: 0.02, emissive: '#9ad0ff', emissiveIntensity: 0.35, side: THREE.DoubleSide })); gl.position.y = 0.09 * S; top.add(gl); g.glass = gl; }
  if (kind === 'glove') { const gm = std('#8a5a3a', { roughness: 0.8 }); boxM(0.1, 0.12, 0.035, gm, 0, 0.07, 0, top); for (let i = 0; i < 4; i++) boxM(0.02, 0.08, 0.03, gm, -0.035 + i * 0.024, 0.17, 0, top); const th = boxM(0.025, 0.06, 0.03, gm, 0.06, 0.09, 0, top); th.rotation.z = -0.6; }
  if (kind === 'pan') { const pm = std('#202022', { metalness: 0.6, roughness: 0.35 }); const d = cylM(0.13, 0.11, 0.03, pm, 0, 0.14, 0, top, 24); d.rotation.x = Math.PI / 2; const h = boxM(0.025, 0.04, 0.02, pm, 0, 0.0, 0, top); void h; g.pan = d; }
  if (kind === 'lunch') { const br = std('#d49a4a', { roughness: 0.7 }); const b = cylM(0.035, 0.035, 0.34, br, 0, 0.06, 0, top, 12); b.rotation.z = Math.PI / 2; const ss = std('#b0483a', { roughness: 0.5 }); const s2 = cylM(0.022, 0.022, 0.22, ss, 0, 0.1, 0.0, top, 10); s2.rotation.z = Math.PI / 2; }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}
export function saw() { const g = new THREE.Group(); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.75 * S, 0.12 * S, 0.004 * S), std('#c8ccd2', { metalness: 0.9, roughness: 0.25 })); bl.position.x = 0.4 * S; g.add(bl);
  boxM(0.14, 0.12, 0.035, std('#8a4a22'), 0, 0, 0, g); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); return g; }   // handle at 0, blade along +x
export function notebook() { const g = new THREE.Group(); boxM(0.16, 0.012, 0.22, std('#7a3a22'), 0, 0, 0, g); boxM(0.15, 0.004, 0.21, std('#f2ead8'), 0, 0.008, 0, g); return g; }
export function pencil() { const g = new THREE.Group(); cylM(0.006, 0.006, 0.17, std('#f2c230'), 0, 0.085, 0, g, 6); cylM(0.0, 0.006, 0.02, std('#e8c8a0'), 0, 0.18, 0, g, 6); return g; }
export function helmet(col = '#5b7fb5', crest = true) {
  // an Adrian-style helmet: a dome, a brim (longer front and back), a crest along the top
  const g = new THREE.Group(), hm = std(col, { metalness: 0.35, roughness: 0.45 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15 * S, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hm); dome.scale.set(1, 0.82, 1.12); g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * S, 0.215 * S, 0.012 * S, 28), hm); brim.scale.set(0.95, 1, 1.18); brim.position.y = 0.006 * S; g.add(brim);
  if (crest) { const cr = new THREE.Mesh(new THREE.TorusGeometry(0.15 * S, 0.012 * S, 6, 20, Math.PI), hm); cr.rotation.y = Math.PI / 2; cr.scale.set(1.12, 0.84, 1); cr.position.y = 0.004 * S; g.add(cr); }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

// ---------------------------------------------------------------- the 2D overlay: scope, spyglass, lens bubble, blueprint
export function installOverlay() {
  const stage = document.getElementById('stage'), before = document.getElementById('flash');
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' });
  stage.insertBefore(cv, before);
  const g = cv.getContext('2d'); let last = '';
  const ov = {
    canvas: cv,
    // o: { kind: 'scope' | 'glass' | 'lens' | 'plan' | null, r (0..1 of the width), cx, cy (px), cross (0..1), glare, plan (0..1 drawing progress) }
    set(o = {}) {
      const key = JSON.stringify(o); if (key === last) return; last = key;
      g.clearRect(0, 0, 1080, 1920);
      if (!o.kind) return;
      const cx = o.cx ?? 540, cy = o.cy ?? 900, R = (o.r ?? 0.44) * 1080;
      if (o.kind === 'plan') { drawPlan(g, o.plan ?? 1); return; }
      // black (or soft) outside the circle
      g.save();
      if (o.kind === 'lens') { const rg = g.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.25); rg.addColorStop(0, 'rgba(10,8,6,0)'); rg.addColorStop(0.3, 'rgba(10,8,6,0.75)'); rg.addColorStop(1, 'rgba(10,8,6,1)'); g.fillStyle = rg; }
      else g.fillStyle = '#0b0a09';
      g.fillRect(0, 0, 1080, 1920); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.fill(); g.restore();
      // the rim
      const rimC = o.kind === 'glass' || o.kind === 'lens' ? ['#f3d88a', '#a07828', '#6a4a14'] : ['#c8c2b0', '#6a665c', '#2e2c28'];
      for (const [w, c, dr] of [[22, rimC[2], 10], [12, rimC[1], 4], [4, rimC[0], -2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, Math.max(0.5, R + dr), 0, 6.283); g.stroke(); }
      // the glass: a faint cool edge tint and a curved reflection
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.clip();
      const vg = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R); vg.addColorStop(0, 'rgba(60,80,120,0)'); vg.addColorStop(1, 'rgba(40,50,90,0.35)'); g.fillStyle = vg; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 10; g.beginPath(); g.arc(cx + R * 0.1, cy + R * 0.12, R * 0.78, 3.6, 4.5); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 5; g.beginPath(); g.arc(cx + R * 0.1, cy + R * 0.12, R * 0.62, 3.75, 4.3); g.stroke();
      if (o.kind === 'scope' && (o.cross ?? 1) > 0) {
        const k = o.cross ?? 1; g.globalAlpha = k; g.fillStyle = '#060606';
        const th = 14, gap = R * 0.3;
        g.fillRect(cx - R, cy - th / 2, R - gap, th); g.fillRect(cx + gap, cy - th / 2, R - gap, th); g.fillRect(cx - th / 2, cy - R, th, R - gap); g.fillRect(cx - th / 2, cy + gap, th, R - gap);
        g.fillRect(cx - gap, cy - 1.5, 2 * gap, 3); g.fillRect(cx - 1.5, cy - gap, 3, 2 * gap); g.globalAlpha = 1;
      }
      g.restore();
    },
  };
  return ov;
}
// the blueprint: a pencil sketch of the tree with its measurements on cream paper
function drawPlan(g, k) {
  g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, 1080, 1920);
  g.strokeStyle = 'rgba(120,150,190,0.25)'; g.lineWidth = 1; for (let x = 0; x < 1080; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1920); g.stroke(); } for (let y = 0; y < 1920; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y); g.stroke(); }
  const L = (pts, w = 4, c = '#3a3632') => { const n = Math.max(2, Math.ceil(pts.length * Math.min(1, k * 1.25))); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const wob = (x, y, i) => [x + 3 * Math.sin(i * 1.7), y];
  const left = [], right = [];
  for (let i = 0; i <= 30; i++) { const y = 1640 - i * 40; left.push(wob(390 - 8 * Math.sin(i * 0.5) + (i > 26 ? 0 : 0), y, i)); right.push(wob(690 + 8 * Math.sin(i * 0.6), y, i + 3)); }
  L(left); L(right);
  L([[390, 440], [430, 400], [470, 455], [520, 395], [560, 450], [610, 405], [650, 445], [690, 440]], 4);
  L([[690, 820], [830, 690], [860, 660]], 5); L([[700, 860], [850, 720], [870, 700]], 5);                       // the branch
  g.strokeStyle = '#3a3632'; g.lineWidth = 4; if (k > 0.5) { g.beginPath(); g.ellipse(560, 1160, 46, 34, 0, 0, 6.283); g.stroke(); g.beginPath(); g.ellipse(560, 1160, 20, 14, 0, 0, 6.283); g.stroke(); }
  if (k > 0.65) { g.fillStyle = 'rgba(30,26,22,0.55)'; g.beginPath(); g.ellipse(460, 760, 34, 22, 0.3, 0, 6.283); g.fill(); }
  for (let i = 0; i < 26; i++) L([[420 + 10 * Math.sin(i), 480 + i * 45], [425 + 10 * Math.sin(i), 520 + i * 45]], 2, 'rgba(60,54,48,0.5)');
  if (k > 0.75) {   // dimension lines
    g.strokeStyle = '#2a4a7a'; g.lineWidth = 3; g.fillStyle = '#2a4a7a'; g.font = '700 42px ITTInter, Arial';
    g.beginPath(); g.moveTo(250, 440); g.lineTo(250, 1640); g.stroke(); g.fillText('6.2 m', 120, 1050);
    g.beginPath(); g.moveTo(390, 1720); g.lineTo(690, 1720); g.stroke(); g.fillText('1.4 m', 490, 1790);
    g.beginPath(); g.moveTo(620, 1160); g.lineTo(820, 1160); g.stroke(); g.fillText('knot', 830, 1172);
    g.beginPath(); g.moveTo(500, 760); g.lineTo(820, 980); g.stroke(); g.fillText('burn', 830, 1000);
  }
  g.strokeStyle = '#2a2622'; g.lineWidth = 5; g.beginPath(); g.moveTo(180, 1660); g.lineTo(900, 1660); g.stroke();
}
