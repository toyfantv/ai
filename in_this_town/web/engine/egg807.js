// ep807 UNH-018 "How to Boil an Egg": props, costumes and VFX built in code (every value a pure function of t).
//   - the egg (a lathe egg that cracks: a jagged crack line that runs round it, the cap that lifts), the egg general (a small
//     egg with legs, boots, white gloves, a handlebar moustache, a sash, epaulettes and the bicorne), his flag (cloth waves);
//   - the kitchen kit: a steel stock pot with its water (level, boil), the tap's stream, the spatula, a walnut, the striped
//     apron fitted to an avatar's torso, the tea towel, the toast soldiers, sausages, angry little eyes for the food army, the
//     throne cushion, the rubber ring, a ceiling scorch decal;
//   - VFX: the dragon's fire breath (a jet of additive flame sprites with smoke), steam, flour smoke puffs, pea cannonballs
//     with bursts, crumbs, the boil bubbles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, M, hash, wrap, canvasTex, softTex, CHROME } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); m.castShadow = true; m.receiveShadow = true; return m; };
const sprite = (map, color, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, depthWrite: false, transparent: true, fog: false, ...o })); s.userData.noAO = true; return s; };
const smoothstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- the egg
// a lathe egg profile, h metres tall, base at y = 0 (the blunt end down)
export function eggPoints(h, n = 28) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, y = (1 - Math.cos(a)) / 2; const r = Math.sin(a) * (0.5 - 0.11 * (y - 0.45)) * 0.78; pts.push(new THREE.Vector2(Math.max(1e-4, r * h), y * h)); }
  return pts;
}
const shellTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#efe2cc'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${150 + 60 * hash(i)},${110 + 50 * hash(i + 1)},${80 + 40 * hash(i + 2)},${0.12 + 0.2 * hash(i + 3)})`; c.beginPath(); c.arc(hash(i + 4) * w, hash(i + 5) * h, 0.6 + 1.6 * hash(i + 6), 0, 7); c.fill(); } });
export const shellMat = () => new THREE.MeshPhysicalMaterial({ map: shellTex, color: '#fff6ea', roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.3 });
// the egg that cracks: .crack(k) draws the crack round (0..1), .open(k) lifts and tips the cap; split at 62 % of its height
export function crackEgg(h = 0.062) {
  const g = wrap((m, G) => {
    const P = eggPoints(h, 40), ys = 0.62 * h;
    const lo = P.filter((p) => p.y <= ys), hi = P.filter((p) => p.y >= ys);
    const mat = shellMat(), inMat = std('#fffaf0', { roughness: 0.6, side: THREE.BackSide });
    const base = mesh(new THREE.LatheGeometry(lo, 48), mat, 0, 0, 0, m); mesh(new THREE.LatheGeometry(lo.map((p) => new THREE.Vector2(p.x * 0.94, p.y)), 48), inMat, 0, 0, 0, base);
    const capP = new THREE.Group(); m.add(capP); capP.position.set(0.02, ys, 0);
    const cap = mesh(new THREE.LatheGeometry(hi.map((p) => new THREE.Vector2(p.x, p.y - ys)), 48), mat, -0.02, 0, 0, capP); mesh(new THREE.LatheGeometry(hi.map((p) => new THREE.Vector2(p.x * 0.94, p.y - ys)), 48), inMat, 0, 0, 0, cap);
    // the crack: a jagged line round the split, drawn progressively (drawRange)
    const r0 = lo[lo.length - 1].x * 1.004, pts = [];
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r0, ys + (i % 2 ? 1 : -1) * 0.0035 * (0.5 + hash(i)), Math.sin(a) * r0)); }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05), 256, 0.0007, 4, true);
    const crk = mesh(tube, std('#3a2a1a', { roughness: 0.9 }), 0, 0, 0, m); crk.castShadow = false;
    const idx = tube.index.count;
    G.userData.crack = (k) => { crk.visible = k > 0; tube.setDrawRange(0, Math.floor(idx * clamp(k) / 6) * 6); };
    G.userData.open = (k, tip = 1) => { capP.position.y = ys + 0.03 * k; capP.rotation.z = -1.1 * k * tip; capP.position.x = 0.02 + 0.015 * k; };
    G.userData.cap = capP; G.userData.split = ys; G.userData.inner = base;
  });
  g.crack = g.userData.crack; g.open = g.userData.open; g.h = h;
  return g;
}
// a whole egg (no crack)
export function egg(h = 0.062) { return wrap((m) => { mesh(new THREE.LatheGeometry(eggPoints(h, 40), 48), shellMat(), 0, 0, 0, m); }); }

// ---------------------------------------------------------------- the egg general (h: the egg body height, metres)
// .pose({ walk, step, salute, armUp, tap, look }) sets his little limbs; .hatTop() world point; .handR() the flag hand
export function eggGeneral(h = 0.05) {
  let J = {};
  const g = wrap((m) => {
    const legH = 0.42 * h, body = new THREE.Group(); body.position.y = legH; m.add(body); J.body = body;
    mesh(new THREE.LatheGeometry(eggPoints(h, 40), 40), shellMat(), 0, 0, 0, body);
    // the sash (a blue band across the chest), the belt, epaulettes, buttons
    const sash = mesh(new THREE.TorusGeometry(h * 0.33, h * 0.035, 8, 40), std('#2147a8', { roughness: 0.5 }), 0, h * 0.42, 0, body); sash.rotation.set(Math.PI / 2 - 0.55, 0.0, 0.35);
    const belt = mesh(new THREE.TorusGeometry(h * 0.385, h * 0.03, 8, 40), std('#1b1b20', { roughness: 0.4 }), 0, h * 0.24, 0, body); belt.rotation.x = Math.PI / 2;
    mesh(new THREE.BoxGeometry(h * 0.1, h * 0.08, h * 0.04), std('#e8c255', { metalness: 1, roughness: 0.3 }), 0, h * 0.24, h * 0.385, body);
    const gold = std('#e8c255', { metalness: 1, roughness: 0.28 });
    for (const sx of [-1, 1]) { const ep = mesh(new THREE.CylinderGeometry(h * 0.11, h * 0.13, h * 0.03, 16), gold, sx * h * 0.29, h * 0.66, 0, body); ep.rotation.z = sx * 0.6;
      for (let i = 0; i < 7; i++) { const f = mesh(new THREE.CylinderGeometry(h * 0.008, h * 0.008, h * 0.07, 4), gold, sx * h * 0.29 + Math.cos(i) * h * 0.1, h * 0.62, Math.sin(i * 0.9) * h * 0.1, body); f.rotation.z = sx * 0.6; } }
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(h * 0.025, 10, 8), gold, 0, h * (0.32 + 0.1 * i), h * 0.388 - i * h * 0.004, body);
    // the face: eyes (white, black pupils, angry brows), the handlebar moustache
    const white = std('#ffffff', { roughness: 0.3 }), black = std('#111', { roughness: 0.3 });
    for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(h * 0.075, 16, 12), white, sx * h * 0.12, h * 0.69, h * 0.31, body); e.scale.z = 0.6;
      mesh(new THREE.SphereGeometry(h * 0.04, 12, 10), black, sx * h * 0.115, h * 0.685, h * 0.35, body);
      const br = mesh(new THREE.BoxGeometry(h * 0.16, h * 0.035, h * 0.03), black, sx * h * 0.12, h * 0.79, h * 0.315, body); br.rotation.z = sx * -0.38; }
    const mus = new THREE.Group(); mus.position.set(0, h * 0.585, h * 0.335); body.add(mus); J.mus = mus;
    const hair = std('#1a120c', { roughness: 0.75 });
    for (const sx of [-1, 1]) { const c = new THREE.CatmullRomCurve3([v3(0, 0, 0.004 * h * 10), v3(sx * h * 0.12, -h * 0.03, 0), v3(sx * h * 0.22, -h * 0.005, -h * 0.03), v3(sx * h * 0.27, h * 0.06, -h * 0.05), v3(sx * h * 0.235, h * 0.1, -h * 0.05)]);
      const tg = new THREE.TubeGeometry(c, 24, h * 0.035, 8, false); const pa = tg.attributes.position, tmp = v3();
      for (let i = 0; i < pa.count; i++) { tmp.fromBufferAttribute(pa, i); const u = Math.floor(i / 9) / 24, k = 1 - 0.75 * u; const cc = c.getPointAt(Math.min(1, u)); tmp.sub(cc).multiplyScalar(k).add(cc); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      tg.computeVertexNormals(); mesh(tg, hair, 0, 0, 0, mus); }
    mesh(new THREE.SphereGeometry(h * 0.045, 12, 10), hair, 0, -h * 0.01, h * 0.005, mus);
    // the bicorne: black felt, gold trim, a cockade, worn athwart (Napoleon style)
    const hat = new THREE.Group(); hat.position.set(0, h * 0.94, 0); body.add(hat); J.hat = hat;
    const felt = std('#15161d', { roughness: 0.85 });
    const hg = new THREE.SphereGeometry(h * 0.42, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); hg.scale(1.6, 0.85, 0.42); mesh(hg, felt, 0, 0, 0, hat);
    const tr = mesh(new THREE.TorusGeometry(h * 0.42, h * 0.018, 6, 48, Math.PI), gold, 0, 0, 0, hat); tr.scale.set(1.6, 0.85, 1);
    const ck = mesh(new THREE.CylinderGeometry(h * 0.08, h * 0.08, h * 0.02, 20), std('#c8202a', { roughness: 0.6 }), h * 0.18, h * 0.2, h * 0.17, hat); ck.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(h * 0.04, h * 0.04, h * 0.022, 16), std('#ffffff'), h * 0.18, h * 0.2, h * 0.182, hat).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(h * 0.32, h * 0.34, h * 0.08, 24), felt, 0, -h * 0.02, 0, hat);
    // legs (white breeches, black boots) on hip pivots; arms (blue sleeves, white gloves) on shoulder pivots
    const breech = std('#f4f1ea', { roughness: 0.7 }), boot = std('#141414', { roughness: 0.35, metalness: 0.1 }), sleeve = std('#2147a8', { roughness: 0.6 }), glove = std('#ffffff', { roughness: 0.5 });
    J.legs = [-1, 1].map((sx) => { const hip = new THREE.Group(); hip.position.set(sx * h * 0.14, legH + h * 0.06, 0); m.add(hip);
      mesh(new THREE.CapsuleGeometry(h * 0.075, legH * 0.45, 4, 10), breech, 0, -legH * 0.3, 0, hip);
      mesh(new THREE.CapsuleGeometry(h * 0.085, legH * 0.38, 4, 10), boot, 0, -legH * 0.72, 0, hip);
      const toe = mesh(new THREE.SphereGeometry(h * 0.095, 12, 10), boot, 0, -legH * 0.98, h * 0.06, hip); toe.scale.set(1, 0.6, 1.5);
      return hip; });
    J.arms = [-1, 1].map((sx) => { const sh = new THREE.Group(); sh.position.set(sx * h * 0.36, legH + h * 0.52, 0); m.add(sh);
      const up = mesh(new THREE.CapsuleGeometry(h * 0.05, h * 0.22, 4, 8), sleeve, sx * h * 0.02, -h * 0.13, 0, sh); void up;
      const hand = mesh(new THREE.SphereGeometry(h * 0.075, 12, 10), glove, sx * h * 0.03, -h * 0.3, 0, sh); sh.userData.hand = hand;
      return sh; });
    J.legH = legH;
  });
  g.J = J; g.h = h;
  // the body leans, the legs swing (walk phase), the right arm salutes (to the hat brim) or holds a flag up, a foot taps
  g.pose = ({ walk = 0, ph = 0, salute = 0, armUp = 0, tap = 0, lean = 0, bob = 0, wave = 0 } = {}) => {
    const { legs, arms, body } = J;
    legs[0].rotation.set(walk * 0.7 * Math.sin(ph), 0, 0); legs[1].rotation.set(-walk * 0.7 * Math.sin(ph) - tap, 0, 0);
    body.rotation.set(lean, 0, 0.05 * walk * Math.sin(ph)); body.position.y = J.legH + bob * h + walk * 0.04 * h * Math.abs(Math.cos(ph));
    arms[0].rotation.set(-walk * 0.6 * Math.sin(ph) - wave, 0, 0.25 + 0.6 * wave); arms[1].rotation.set(walk * 0.6 * Math.sin(ph) - 2.4 * armUp - 2.5 * salute, 0, -0.25 - 0.35 * armUp - 0.9 * salute);
  };
  g.handR = () => { g.updateMatrixWorld(true); return J.arms[1].userData.hand.getWorldPosition(v3()); };
  g.hatTop = () => { g.updateMatrixWorld(true); return J.hat.localToWorld(v3(0, h * 0.4, 0)); };
  g.face = () => { g.updateMatrixWorld(true); return J.body.localToWorld(v3(0, h * 0.65, h * 0.3)); };
  g.pose();
  return g;
}

// his flag: a toothpick pole, an egg-yolk yellow / blue tricolour with a white egg; .set(t) waves the cloth
export function eggFlag(poleH = 0.14, w = 0.08, hgt = 0.055) {
  const tex = canvasTex(256, 176, (c, W, H) => { const col = ['#2147a8', '#ffd23a', '#c8202a']; col.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * W / 3, 0, W / 3 + 1, H); });
    c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(W / 2, H / 2 + 4, 28, 36, 0, 0, 7); c.fill(); c.fillStyle = '#ffb81f'; c.beginPath(); c.arc(W / 2, H / 2 + 10, 14, 0, 7); c.fill(); });
  let cloth, base;
  const g = wrap((m) => { mesh(new THREE.CylinderGeometry(0.0022, 0.0022, poleH, 8), std('#d9b47a', { roughness: 0.8 }), 0, poleH / 2, 0, m);
    mesh(new THREE.SphereGeometry(0.004, 10, 8), std('#e8c255', { metalness: 1, roughness: 0.3 }), 0, poleH + 0.003, 0, m);
    const geo = new THREE.PlaneGeometry(w, hgt, 16, 6); geo.translate(w / 2, 0, 0); base = geo.attributes.position.array.slice();
    cloth = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 }), 0.002, poleH - hgt / 2 - 0.004, 0, m); });
  g.set = (t, gust = 1) => { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], u = x / w;
      p.setXYZ(i, x * (1 - 0.06 * u * gust), y - 0.004 * u * u, gust * 0.012 * u * Math.sin(t * 9 - u * 6 + y * 30) ); } p.needsUpdate = true; cloth.geometry.computeVertexNormals(); };
  g.set(0); return g;
}

// ---------------------------------------------------------------- the kitchen kit
// a steel stock pot (r, h metres) with two loop handles; .water(level 0..1, boil 0..1, t)
export function stockPot(r = 0.11, h = 0.13) {
  let water, wmat, bubbles = [];
  const g = wrap((m) => {
    const out = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(r * 0.97, 0), new THREE.Vector2(r, 0.006), new THREE.Vector2(r, h - 0.004), new THREE.Vector2(r + 0.004, h), new THREE.Vector2(r - 0.004, h + 0.002), new THREE.Vector2(r - 0.006, h - 0.004), new THREE.Vector2(r - 0.006, 0.008), new THREE.Vector2(0.0001, 0.008)];
    const steel = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.24, envMapIntensity: 1.3, side: THREE.DoubleSide });
    mesh(new THREE.LatheGeometry(out, 64), steel, 0, 0, 0, m);
    mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.006, 48), std('#3a3c40', { metalness: 0.8, roughness: 0.5 }), 0, 0.003, 0, m);
    for (const sx of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(0.026, 0.0055, 8, 24, Math.PI), steel, sx * (r + 0.004), h * 0.82, 0, m); hd.rotation.set(Math.PI / 2, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2); }
    wmat = new THREE.MeshPhysicalMaterial({ color: '#7fc4e6', roughness: 0.06, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.82, clearcoat: 1, envMapIntensity: 1.6 });
    water = mesh(new THREE.CircleGeometry(r - 0.007, 48), wmat, 0, 0.01, 0, m); water.rotation.x = -Math.PI / 2; water.castShadow = false;
    const bm = new THREE.MeshStandardMaterial({ color: '#e8f6ff', roughness: 0.1, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 26; i++) { const b = mesh(new THREE.SphereGeometry(0.006 + 0.006 * hash(i), 10, 8), bm, 0, 0, 0, m); b.castShadow = false; b.visible = false; bubbles.push(b); }
  });
  g.r = r; g.h = h;
  g.water = (level, boil = 0, t = 0) => { water.visible = level > 0.01; water.position.y = 0.01 + (h - 0.03) * level;
    bubbles.forEach((b, i) => { const ph = (t * (1.6 + hash(i)) + hash(i + 3)) % 1, a = hash(i + 7) * 6.28, rr = (r - 0.02) * Math.sqrt(hash(i + 9));
      b.visible = water.visible && boil > hash(i + 11) * 0.9; b.position.set(Math.cos(a) * rr, water.position.y + 0.002, Math.sin(a) * rr); b.scale.set(1, 0.5 + 0.5 * Math.sin(Math.PI * ph), 1).multiplyScalar(0.4 + 0.8 * ph); });
    water.position.y += 0.002 * boil * Math.sin(t * 40); };
  g.rimY = () => h;
  g.water(0);
  return g;
}
// the tap's stream: a slightly wavy clear column from a (top) down len metres; .set(on 0..1, t)
export function tapStream(len = 0.3) {
  const tex = canvasTex(64, 256, (c, w, h) => { for (let y = 0; y < h; y++) { const k = 0.55 + 0.45 * Math.sin(y * 0.4) * Math.sin(y * 0.13); c.fillStyle = `rgba(230,246,255,${0.35 + 0.4 * k})`; c.fillRect(0, y, w, 1); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(w * (0.3 + 0.1 * Math.sin(y * 0.2)), y, 6, 1); } });
  tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#dff3ff', roughness: 0.05, transparent: true, opacity: 0.85, depthWrite: false });
  let col;
  const g = wrap((m) => { col = mesh(new THREE.CylinderGeometry(0.0045, 0.0055, len, 12, 1, true), mat, 0, -len / 2, 0, m); col.castShadow = false; });
  g.set = (on, t) => { g.visible = on > 0.02; col.scale.set(on, 1, on); tex.offset.y = -t * 3; };
  return g;
}
// a kitchen spatula (slotted turner): length metres along +y from the grip end
export function spatula(len = 0.32) {
  return wrap((m) => {
    const handle = mesh(new THREE.CylinderGeometry(0.011, 0.013, len * 0.55, 12), std('#1d1d22', { roughness: 0.5 }), 0, len * 0.275, 0, m); void handle;
    mesh(new THREE.CylinderGeometry(0.004, 0.004, len * 0.18, 8), CHROME, 0, len * 0.63, 0, m);
    const sh = new THREE.Shape(); const w = len * 0.3, hh = len * 0.32; sh.moveTo(-w * 0.35, 0); sh.lineTo(w * 0.35, 0); sh.lineTo(w / 2, hh); sh.lineTo(-w / 2, hh); sh.lineTo(-w * 0.35, 0);
    for (let i = 0; i < 4; i++) { const x = -w * 0.3 + i * w * 0.2, hl = new THREE.Path(); hl.moveTo(x - 0.004, hh * 0.25); hl.lineTo(x + 0.004, hh * 0.25); hl.lineTo(x + 0.005, hh * 0.85); hl.lineTo(x - 0.005, hh * 0.85); sh.holes.push(hl); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: false }); geo.translate(0, len * 0.7, -0.001);
    mesh(geo, new THREE.MeshStandardMaterial({ color: '#e4e8ee', metalness: 1, roughness: 0.22, side: THREE.DoubleSide }), 0, 0, 0, m);
  });
}
// a walnut (in its shell): a sphere with wrinkled ridges, d metres across
export function walnut(d = 0.035) {
  return wrap((m) => { const geo = new THREE.IcosahedronGeometry(d / 2, 5), p = geo.attributes.position, tmp = v3();
    for (let i = 0; i < p.count; i++) { tmp.fromBufferAttribute(p, i).normalize(); const n = Math.sin(tmp.x * 22 + Math.sin(tmp.y * 17) * 2) * Math.sin(tmp.z * 19 + tmp.y * 9) * 0.5 + 0.5;
      const seam = Math.exp(-tmp.x * tmp.x * 300) * 0.06; tmp.multiplyScalar(d / 2 * (1 + 0.07 * n + seam)); tmp.y *= 1.1; p.setXYZ(i, tmp.x, tmp.y, tmp.z); }
    geo.computeVertexNormals(); mesh(geo, std('#a5733d', { roughness: 0.85 }), 0, 0, 0, m); });
}
// a striped butcher's apron (bib and skirt, neck strap and ties) to sit on a torso: w x h metres, z front offset
export function apron(w = 0.42, h = 0.78) {
  const tex = canvasTex(256, 512, (c, W, H) => { c.fillStyle = '#26408a'; c.fillRect(0, 0, W, H); c.fillStyle = '#f4f2ec'; for (let x = 6; x < W; x += 22) c.fillRect(x, 0, 5, H);
    c.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 2000; i++) c.fillRect(hash(i) * W, hash(i + 1) * H, 2, 2); c.fillStyle = '#1b2f6a'; c.fillRect(W * 0.25, H * 0.56, W * 0.5, H * 0.1); c.fillStyle = '#f4f2ec'; c.fillRect(W * 0.25, H * 0.56, W * 0.5, 3); });
  return wrap((m) => {
    const sh = new THREE.Shape(); const bw = w * 0.58; sh.moveTo(-bw / 2, 0); sh.lineTo(bw / 2, 0); sh.lineTo(bw / 2, -h * 0.3); sh.quadraticCurveTo(w / 2, -h * 0.34, w / 2, -h * 0.4); sh.lineTo(w / 2, -h); sh.lineTo(-w / 2, -h); sh.lineTo(-w / 2, -h * 0.4); sh.quadraticCurveTo(-w / 2, -h * 0.34, -bw / 2, -h * 0.3); sh.lineTo(-bw / 2, 0);
    const geo = new THREE.ShapeGeometry(sh, 12); const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x / w + 0.5, 1 + y / h); p.setZ(i, -0.6 * x * x / w); }
    geo.computeVertexNormals(); mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, m);
    const strap = std('#f4f2ec', { roughness: 0.9 });
    mesh(new THREE.TorusGeometry(bw * 0.42, 0.008, 6, 24, Math.PI), strap, 0, 0.0, -0.06, m).rotation.set(-0.35, 0, 0);
  });
}
// a white tea towel hanging from a point (the surrender flag), w x h metres; .set(t) flaps it
export function teaTowel(w = 0.09, h = 0.07) {
  const tex = canvasTex(128, 128, (c, W, H) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, W, H); c.fillStyle = '#c8202a'; c.fillRect(0, 12, W, 6); c.fillRect(0, H - 18, W, 6); });
  let cloth, base;
  const g = wrap((m) => { const geo = new THREE.PlaneGeometry(w, h, 12, 8); geo.translate(w / 2, -h / 2, 0); base = geo.attributes.position.array.slice();
    cloth = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.95 }), 0, 0, 0, m); });
  g.set = (t, k = 1) => { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], u = x / w; p.setXYZ(i, x, y - 0.25 * h * u * (1 - k * 0.6), k * 0.02 * u * Math.sin(t * 11 - u * 5 + y * 40)); } p.needsUpdate = true; cloth.geometry.computeVertexNormals(); };
  g.set(0); return g;
}
// angry little eyes (two white eyes, black pupils, slanted brows) for the food army; s = eye radius metres
export function angryEyes(s = 0.006) {
  return wrap((m) => { const wht = std('#ffffff', { roughness: 0.3 }), blk = std('#101010', { roughness: 0.3 });
    for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(s, 12, 10), wht, sx * s * 1.15, 0, 0, m); e.scale.z = 0.55; mesh(new THREE.SphereGeometry(s * 0.55, 10, 8), blk, sx * s * 1.05, -s * 0.1, s * 0.42, m);
      const b = mesh(new THREE.BoxGeometry(s * 1.9, s * 0.42, s * 0.4), blk, sx * s * 1.1, s * 1.05, s * 0.2, m); b.rotation.z = sx * -0.45; } });
}
// a sausage: a curved glossy capsule (len metres), eyes on its front end
export function sausage(len = 0.11, r = 0.016) {
  const tex = canvasTex(256, 64, (c, W, H) => { const g2 = c.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, '#d98a52'); g2.addColorStop(0.5, '#9c4a22'); g2.addColorStop(1, '#5e2810'); c.fillStyle = g2; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(60,20,5,${0.1 + 0.15 * hash(i)})`; c.fillRect(hash(i + 1) * W, hash(i + 2) * H, 3, 1); } });
  return wrap((m) => { const geo = new THREE.CapsuleGeometry(r, len - 2 * r, 8, 16); geo.rotateZ(Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - 0.6 * (x * x) / len); } geo.computeVertexNormals();
    mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.3 }), 0, r, 0, m);
    const ey = angryEyes(r * 0.42); ey.position.set(len / 2 - r * 0.6, r * 1.45, r * 0.55); ey.rotation.y = 0.9; m.add(ey); ey.scale.setScalar(1 / S);
  });
}
// a toast soldier (a strip of toast), l metres long, standing up; eyes and a tiny cocktail-stick rifle
export function toastSoldier(l = 0.075) {
  const crumb = canvasTex(64, 128, (c, W, H) => { c.fillStyle = '#e2a75a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${120 + 60 * hash(i)},${60 + 30 * hash(i)},20,0.35)`; c.fillRect(hash(i + 1) * W, hash(i + 2) * H, 2, 2); } });
  return wrap((m) => { const w = l * 0.3, d = l * 0.16;
    mesh(new RoundedBoxGeometry(w, l, d, 2, d * 0.3), [std('#8a4b18', { roughness: 0.85 }), std('#8a4b18', { roughness: 0.85 }), std('#9a5a20'), std('#9a5a20'), new THREE.MeshStandardMaterial({ map: crumb, roughness: 0.92 }), new THREE.MeshStandardMaterial({ map: crumb, roughness: 0.92 })], 0, l / 2, 0, m);
    const ey = angryEyes(w * 0.16); ey.position.set(0, l * 0.78, d / 2 + 0.0005); ey.scale.setScalar(1 / S); m.add(ey);
    const rifle = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, l * 0.8, 6), std('#c9a46a'), w * 0.62, l * 0.55, d * 0.4, m); rifle.rotation.z = 0.15; });
}
// the red throne cushion with gold tassels (on top of the toaster), w x d metres
export function cushion(w = 0.08, d = 0.06) {
  return wrap((m) => { const geo = new RoundedBoxGeometry(w, 0.018, d, 3, 0.008); mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#b5122a', roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ff7a8a') }), 0, 0.009, 0, m);
    const gold = std('#e8c255', { metalness: 1, roughness: 0.3 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.ConeGeometry(0.004, 0.012, 8), gold, x * w / 2, 0.004, z * d / 2, m).rotation.x = Math.PI; });
}
// a scorch mark (radial soot) for the ceiling: size metres; opacity set on .material
export function scorch(size = 1.6) {
  const tex = canvasTex(256, 256, (c, w) => { const g2 = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g2.addColorStop(0, 'rgba(10,8,6,0.95)'); g2.addColorStop(0.45, 'rgba(30,22,14,0.7)'); g2.addColorStop(1, 'rgba(40,30,20,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(10,8,6,0.4)'; c.lineWidth = 2 + 4 * hash(i); c.beginPath(); const a = hash(i + 1) * 6.28; c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + Math.cos(a) * w * (0.3 + 0.2 * hash(i + 2)), w / 2 + Math.sin(a) * w * (0.3 + 0.2 * hash(i + 2))); c.stroke(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * S, size * S), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.rotation.x = Math.PI / 2; m.userData.noAO = true; return m;
}

// ---------------------------------------------------------------- VFX
const fireTex = canvasTex(128, 128, (c, w) => { const g2 = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(0.3, 'rgba(255,255,255,0.75)'); g2.addColorStop(0.7, 'rgba(255,255,255,0.18)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.08 * hash(i)})`; c.beginPath(); c.arc(w / 2 + (hash(i + 1) - 0.5) * w * 0.5, w / 2 + (hash(i + 2) - 0.5) * w * 0.5, 6 + 10 * hash(i + 3), 0, 7); c.fill(); } });
// the dragon's breath: a jet of flame sprites from `a` along `dir` (len metres), hot core to orange to smoke; .update(t, t0, t1, a, dir, len, scale)
export function fireJet(n = 90) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const fl = Array.from({ length: n }, () => { const s = sprite(fireTex, '#ffffff', { blending: THREE.AdditiveBlending }); g.add(s); return s; });
  const sm = Array.from({ length: Math.floor(n / 3) }, () => { const s = sprite(softTex, '#3a3430', { opacity: 0.4 }); g.add(s); return s; });
  const C = [new THREE.Color(4.0, 3.6, 2.6), new THREE.Color(3.2, 1.6, 0.4), new THREE.Color(1.6, 0.45, 0.08), new THREE.Color(0.5, 0.1, 0.02)];
  const ramp = (k, out) => { const x = clamp(k) * 3, i = Math.min(2, Math.floor(x)); return out.copy(C[i]).lerp(C[i + 1], x - i); };
  g.update = (t, t0, t1, a, dir, len = 1.2, sc = 1) => {
    const on = t > t0 && t < t1 + 0.7; g.visible = on; if (!on) return;
    const d = dir.clone().normalize(), side = v3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side).normalize(), P = 0.42;
    fl.forEach((s, i) => { const born = t0 + ((Math.floor((t - t0) / P) * P) + hash(i) * P), age = (t - t0 - hash(i) * P) % P / P;
      const alive = t - (t - t0 - hash(i) * P) % P <= t1 && t - t0 - hash(i) * P > 0; void born; s.visible = alive; if (!alive) return;
      const k = age, spread = 0.05 + 0.32 * k, r1 = (hash(i + 5) - 0.5) * 2, r2 = (hash(i + 7) - 0.5) * 2;
      s.position.copy(a).addScaledVector(d, len * k * S * sc).addScaledVector(side, r1 * spread * len * S * sc * 0.5).addScaledVector(up, (r2 * spread * 0.5 + 0.12 * k * k) * len * S * sc);
      s.scale.setScalar((0.06 + 0.42 * k) * len * S * sc * (0.7 + 0.6 * hash(i + 9))); ramp(k * 1.05, s.material.color); s.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.9; s.material.rotation = hash(i) * 6 + t * 3; });
    sm.forEach((s, i) => { const age = (t - t0 - hash(i + 40) * P) % P / P, alive = t - t0 - hash(i + 40) * P > 0 && t - (t - t0 - hash(i + 40) * P) % P <= t1 + 0.3; s.visible = alive && age > 0.4; if (!s.visible) return;
      s.position.copy(a).addScaledVector(d, len * (0.6 + 0.7 * age) * S * sc).addScaledVector(up, (0.15 + 0.5 * age) * len * S * sc).addScaledVector(side, (hash(i + 3) - 0.5) * 0.5 * len * S * sc);
      s.scale.setScalar((0.3 + 0.6 * age) * len * S * sc); s.material.opacity = 0.35 * Math.sin(Math.PI * age); s.material.rotation = hash(i) * 6; });
  };
  return g;
}
// puffs (flour smoke / steam / dust): bursts [{ t, p (world), r (metres), col, n }]; each puff grows and fades over life s
export function puffs(n = 120) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ps = Array.from({ length: n }, () => { const s = sprite(softTex, '#ffffff'); g.add(s); return s; });
  g.update = (t, bursts, life = 1.1) => { let j = 0; for (const b of bursts) { const m = b.n ?? 8; for (let k = 0; k < m && j < n; k++, j++) { const s = ps[j], r = t - b.t - 0.04 * hash(k + j); s.visible = r > 0 && r < life; if (!s.visible) continue;
      const a = hash(j * 1.3 + 2) * 6.283, q = 1 - Math.exp(-r * 4), R = b.r * S;
      s.position.copy(b.p).add(v3(Math.cos(a) * R * q * (0.6 + 0.8 * hash(j + 5)), R * (0.3 + q * (0.6 + 0.8 * hash(j + 7))) * (b.rise ?? 1), Math.sin(a) * R * q * (0.6 + 0.8 * hash(j + 9))));
      s.scale.setScalar(R * (0.7 + 1.4 * q) * (0.6 + 0.6 * hash(j + 11))); s.material.color.set(b.col ?? '#ffffff'); s.material.opacity = (b.op ?? 0.85) * (1 - r / life); s.material.rotation = hash(j) * 6 + r; } }
    for (; j < n; j++) ps[j].visible = false; };
  return g;
}
// small projectiles in arcs (peas, toast, crumbs): shots [{ t0, dur, a, b, arc (metres), obj index or 'pea' }]
export function peas(n = 30, r = 0.0045) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = new THREE.MeshPhysicalMaterial({ color: '#58b02a', roughness: 0.35, clearcoat: 0.6 });
  const balls = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * S, 14, 10), mat); m.castShadow = true; g.add(m); return m; });
  g.update = (t, shots) => { balls.forEach((m, i) => { const s = shots[i]; if (!s) { m.visible = false; return; } const u = (t - s.t0) / s.dur; m.visible = u >= 0 && u < 1; if (!m.visible) return;
      m.position.copy(s.a).lerp(s.b, u); m.position.y += 4 * (s.arc ?? 0.05) * S * u * (1 - u); }); };
  return g;
}
