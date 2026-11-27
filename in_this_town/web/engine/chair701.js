// ODD remake ep701 "How You Invented the Chair": the props, built in code.
// chair(): one object that becomes every stage of the invention, a pure function of its state:
//   wide 1 = a raw tree stump (bark, roots, rings) .. 0 = carved into a stool (a flat slab on four legs)
//   back 0..1 the lashed backrest slides down into its sockets; lift 0..1 the legs give way to a gas lift on a five-star base
//   rise = extra seat height on the gas lift; pillow 0..1 strapped to the seat.
// Also: stoneAxe(), torch() (welding), pcSetup() (desk, monitor with a game, tower), chips() / sparks() (deterministic
// particles with gravity), retexXY() (repaint an avatar's part textures with x/y: fur, leopard print).
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';

const H = (i) => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const H2 = (x, y) => H(x * 7919 + y * 104729 + 13);
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(H2(xi, yi), H2(xi + 1, yi), sx), lerp(H2(xi, yi + 1), H2(xi + 1, yi + 1), sx), sy); }
const tex = (c, rep = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1); t.anisotropy = 8; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---- wood ----
function barkCanvas() {
  const c = canvas(512, 512), g = c.getContext('2d'), d = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const n = vnoise(x / 9, y / 70) * 0.6 + vnoise(x / 3, y / 18) * 0.25 + vnoise(x / 40, y / 40) * 0.15;
    const ridge = Math.pow(Math.abs(Math.sin(x / 512 * Math.PI * 22 + vnoise(x / 30, y / 60) * 3)), 0.5);
    const v = 0.35 + 0.65 * n * (0.55 + 0.45 * ridge), i = (y * 512 + x) * 4;
    d.data[i] = 92 * v + 18; d.data[i + 1] = 62 * v + 12; d.data[i + 2] = 40 * v + 8; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
function ringsCanvas(o = {}) {
  const S = 512, c = canvas(S, S), g = c.getContext('2d'), d = g.createImageData(S, S), cx = S / 2 + 14, cy = S / 2 - 9;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) * (1 + 0.04 * Math.sin(a * 3) + 0.03 * vnoise(a * 4 + 9, 1));
    const ring = 0.5 + 0.5 * Math.cos(r * 0.55 + vnoise(x / 40, y / 40) * 2.5), grain = vnoise(x / 2.5, y / 2.5);
    const edge = smooth(S * 0.47, S * 0.5, Math.hypot(dx, dy));
    let R = 214 - ring * 40 - grain * 14, G = 170 - ring * 36 - grain * 12, B = 112 - ring * 30 - grain * 8;
    if (o.cut) { R += 12; G += 10; B += 6; }
    const crack = Math.abs(a - 0.6) < 0.012 * (1 - r / 260) && r < 200 ? 0.45 : 1;
    R = lerp(R * crack, 70, edge); G = lerp(G * crack, 46, edge); B = lerp(B * crack, 30, edge);
    const i = (y * S + x) * 4; d.data[i] = R; d.data[i + 1] = G; d.data[i + 2] = B; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
function grainCanvas(base = [196, 150, 96]) {
  const c = canvas(256, 512), g = c.getContext('2d'), d = g.createImageData(256, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 256; x++) {
    const n = vnoise(x / 3 + vnoise(x / 20, y / 90) * 6, y / 90) * 0.7 + vnoise(x / 1.5, y / 6) * 0.3, v = 0.78 + 0.32 * n, i = (y * 256 + x) * 4;
    d.data[i] = base[0] * v; d.data[i + 1] = base[1] * v; d.data[i + 2] = base[2] * v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
let WOOD = null;
function woods() {
  if (WOOD) return WOOD;
  const bark = tex(barkCanvas(), 3), rings = tex(ringsCanvas()), grain = tex(grainCanvas()), plank = tex(grainCanvas([176, 128, 78]));
  WOOD = {
    bark: new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95, bumpMap: bark, bumpScale: 2.5 }),
    rings: new THREE.MeshStandardMaterial({ map: rings, roughness: 0.75 }),
    wood: new THREE.MeshStandardMaterial({ map: grain, roughness: 0.7 }),
    plank: new THREE.MeshStandardMaterial({ map: plank, roughness: 0.72 }),
    rope: new THREE.MeshStandardMaterial({ color: '#b9975e', roughness: 1 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#e8ecf0', metalness: 1, roughness: 0.18 }),
    black: new THREE.MeshStandardMaterial({ color: '#1d1f24', metalness: 0.2, roughness: 0.45 }),
    cloth: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.95 }),
    strap: new THREE.MeshStandardMaterial({ color: '#7a4b2a', roughness: 0.85 }),
  };
  return WOOD;
}
const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

// ---- the chair in all its stages ----
// sizes in scene units (an avatar is about 6 tall); o.seat = seat-top height of the stump and the stool
export function chair(o = {}) {
  const M = woods(), g = new THREE.Group(), SEAT = o.seat ?? 2.0, SLAB = 0.34;
  const RW = 1.75, RS = 1.28;          // slab radius: stump .. stool
  // slab (the seat): top rings, bark rim (the rim turns to clean wood once carved)
  const slab = new THREE.Group(); g.add(slab);
  const slabSide = mesh(new THREE.CylinderGeometry(1, 1, SLAB, 40, 1, true), M.bark, slab, 0, -SLAB / 2, 0);
  const slabTop = mesh(new THREE.CircleGeometry(1, 48), M.rings, slab, 0, 0.001, 0); slabTop.rotation.x = -Math.PI / 2;
  const slabBot = mesh(new THREE.CircleGeometry(1, 40), M.wood, slab, 0, -SLAB, 0); slabBot.rotation.x = Math.PI / 2;
  const slabClean = mesh(new THREE.CylinderGeometry(1, 1, SLAB, 40, 1, true), M.wood, slab, 0, -SLAB / 2, 0);
  // the body under the slab (the trunk), and its roots
  const body = mesh(new THREE.CylinderGeometry(1, 1.06, 1, 40, 1, true), M.bark, g);
  const roots = new THREE.Group(); g.add(roots);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3, r = mesh(new THREE.SphereGeometry(1, 10, 8), M.bark, roots); r.position.set(Math.cos(a) * 1.6, 0.12, Math.sin(a) * 1.6); r.rotation.set(0, -a, 0); r.scale.set(0.85, 0.32, 0.38); }
  // four carved legs, a little splayed
  const legs = [], LR = 0.82;
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, l = mesh(new THREE.CylinderGeometry(0.15, 0.19, SEAT - SLAB, 10), M.wood, g, Math.cos(a) * LR, (SEAT - SLAB) / 2, Math.sin(a) * LR); l.userData.a = a; legs.push(l); }
  // backrest: two uprights into sockets at the back (-z side of the seat, the sitter faces +z), three cross slats lashed on
  const back = new THREE.Group(); g.add(back);
  const BH = 3.1;
  for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.26, BH, 0.26), M.wood, back, s * 0.78, BH / 2, 0); mesh(new THREE.SphereGeometry(0.2, 10, 8), M.wood, back, s * 0.78, BH + 0.05, 0); }
  for (const [y, h] of [[1.05, 0.34], [1.85, 0.34], [2.6, 0.42]]) { mesh(new THREE.BoxGeometry(1.95, h, 0.16), M.plank, back, 0, y, 0.02);
    for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.2, 0.055, 6, 12), M.rope, back, s * 0.78, y, 0); r.rotation.x = Math.PI / 2; r.scale.set(1, 1, 1.6); } }
  // gas lift: chrome piston in a black sleeve, a seat plate, the five-star base on casters
  const lift = new THREE.Group(); g.add(lift);
  const piston = mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 18), M.chrome, lift);
  const sleeve = mesh(new THREE.CylinderGeometry(0.27, 0.3, 1, 18), M.black, lift);
  const plate = mesh(new THREE.BoxGeometry(1.0, 0.14, 1.0), M.black, lift);
  const lever = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), M.black, lift); lever.rotation.z = Math.PI / 2;
  const hub = mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.22, 16), M.black, lift, 0, 0.52, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, arm = new THREE.Group(); arm.position.set(0, 0.5, 0); arm.rotation.y = -a; lift.add(arm);
    const b = mesh(new THREE.BoxGeometry(1.55, 0.18, 0.3), M.black, arm, 0.85, -0.06, 0); b.rotation.z = -0.13;
    const fork = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), M.black, arm, 1.55, -0.24, 0);
    const wheel = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 14), M.black, arm, 1.55, -0.3, 0); wheel.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.17, 10), M.chrome, arm, 1.55, -0.3, 0).rotation.x = Math.PI / 2; }
  // pillow: a puffy cushion and a strap round the slab
  const pillow = new THREE.Group(); g.add(pillow);
  { const geo = new THREE.SphereGeometry(1, 28, 14); geo.scale(1.12, 0.3, 1.0); const p = mesh(geo, M.cloth, pillow, 0, 0.26, 0); p.userData.puff = true;
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; mesh(new THREE.SphereGeometry(0.1, 8, 6), M.cloth, pillow, Math.cos(a) * 1.0, 0.22, Math.sin(a) * 0.88); }
    mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: '#d8d2c4' }), pillow, 0, 0.56, 0); }
  const strap = mesh(new THREE.TorusGeometry(1.0, 0.07, 6, 40), M.strap, g); strap.rotation.x = Math.PI / 2;
  const buckle = mesh(new THREE.BoxGeometry(0.22, 0.2, 0.08), M.chrome, g);

  g.state = { wide: 1, back: 0, backDrop: 0, lift: 0, rise: 0, pillow: 0, pillowIn: 0, backAt: null, pillowAt: null };
  g.parts = { back, pillow, slab, legs, lift };
  g.seatTop = () => SEAT + g.state.lift * (0.35 + g.state.rise);
  g.set = (s) => {
    Object.assign(g.state, s); const S = g.state, w = clamp(S.wide), L = clamp(S.lift), top = g.seatTop();
    const R = lerp(RS, RW, w);
    slab.position.y = top; slab.scale.set(R, 1, R); slabSide.visible = w > 0.02; slabClean.visible = w < 0.98; slabClean.scale.set(1, 1, 1); slabSide.material = M.bark;
    // the trunk: wide and full height as a stump; carving shaves it down to nothing between the legs
    const br = lerp(0, RW * 0.97, Math.pow(w, 0.8)); body.visible = br > 0.05 && L < 0.5; body.scale.set(br, top - SLAB, br); body.position.y = (top - SLAB) / 2;
    roots.visible = w > 0.15; roots.scale.setScalar(clamp(w * 1.2));
    legs.forEach((l) => { l.visible = L < 0.5; });
    lift.visible = L >= 0.5;
    if (lift.visible) { const len = Math.max(0.1, top - SLAB - 0.14 - 1.0); sleeve.scale.set(1, 0.42, 1); sleeve.position.y = 0.8; piston.scale.set(1, len, 1); piston.position.y = 1.0 + len / 2;
      plate.position.y = top - SLAB - 0.07; lever.position.set(0.55, top - SLAB - 0.15, 0.1); }
    back.visible = S.back > 0.001 || !!S.backAt; back.position.set(0, top - SLAB + 0.15 + (1 - clamp(S.back)) * 2.8 + S.backDrop, -RS + 0.18); back.rotation.set(-0.12, 0, 0);
    if (S.backAt) { back.position.copy(S.backAt.p); back.rotation.set(...S.backAt.r); }
    pillow.visible = S.pillow > 0.001 || !!S.pillowAt; pillow.position.set(0, top + (1 - clamp(S.pillow)) * 2.6, 0.05); pillow.rotation.set(0, 0, 0); pillow.scale.setScalar(lerp(0.9, 1, clamp(S.pillow)) * (RS / 1.28));
    if (S.pillowAt) { pillow.position.copy(S.pillowAt.p); pillow.rotation.set(...S.pillowAt.r); }
    strap.visible = buckle.visible = S.pillowIn > 0.5; strap.position.set(0, top - SLAB * 0.45, 0); strap.scale.setScalar(R + 0.06); buckle.position.set(0, top - SLAB * 0.45, R + 0.1);
  };
  g.set({});
  return g;
}

// a lashed backrest on its own (the carried copy before it goes in)
export function stoneAxe() {
  const M = woods(), g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.0, 8), M.wood, g, 0, 0, 0);
  const head = mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: '#8d8a86', roughness: 0.8, flatShading: true }), g, 0.12, 0.85, 0); head.scale.set(1.5, 0.85, 0.6);
  const r = mesh(new THREE.TorusGeometry(0.11, 0.04, 5, 10), M.rope, g, 0, 0.82, 0); r.rotation.x = Math.PI / 2; r.scale.set(1, 1, 2);
  return g;
}
// a welding torch: handle, nozzle, the flame tip glowing (g.tip in local space)
export function weldTorch() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 10), new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.5 }), g, 0, 0, 0);
  mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.6, 8), new THREE.MeshStandardMaterial({ color: '#c79b52', metalness: 0.9, roughness: 0.3 }), g, 0, 0.72, 0);
  const tip = mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe6ff').multiplyScalar(4) }), g, 0, 1.08, 0); tip.userData.noAO = true; tip.castShadow = false;
  g.tip = tip; return g;
}

// ---- particles: n bits fired at known times, a pure function of t ----
// list: [{ t0, p: Vector3, dir: Vector3 (mean velocity), spread, n }]; kind 'chips' (wood bits, boxes, land and stay) or 'sparks' (additive streaks)
export function particles(scene, events, o = {}) {
  const kind = o.kind || 'chips', N = events.reduce((a, e) => a + e.n, 0), items = [];
  events.forEach((e, k) => { for (let i = 0; i < e.n; i++) { const s = k * 1000 + i, r = (j) => H(s * 11 + j);
    const v = e.dir.clone().add(v3((r(1) - 0.5) * e.spread, (r(2) - 0.3) * e.spread, (r(3) - 0.5) * e.spread));
    items.push({ t0: e.t0 + r(4) * (e.jit ?? 0.06), p: e.p.clone(), v, spin: v3(r(5) * 12, r(6) * 12, r(7) * 12), sz: 0.5 + r(8), life: (o.life ?? 1.2) * (0.5 + r(9)) }); } });
  const geo = kind === 'chips' ? new THREE.BoxGeometry(0.2, 0.06, 0.12) : new THREE.BoxGeometry(0.035, 0.035, 0.35);
  const m = kind === 'chips' ? new THREE.MeshStandardMaterial({ color: '#d9ad74', roughness: 0.8 }) : new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(5) });
  const im = new THREE.InstancedMesh(geo, m, Math.max(1, N)); im.frustumCulled = false; im.castShadow = kind === 'chips'; if (kind !== 'chips') im.userData.noAO = true;
  scene.add(im);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), G = o.g ?? 26, zero = new THREE.Matrix4().makeScale(0, 0, 0), fwd = v3(0, 0, 1);
  im.update = (t) => {
    items.forEach((it, i) => {
      const dt = t - it.t0;
      if (dt < 0 || (kind !== 'chips' && dt > it.life)) { im.setMatrixAt(i, zero); return; }
      let p, landed = false;
      // time to reach the floor
      const a = 0.5 * G, b = it.v.y, c = it.p.y - 0.03, tl = (b + Math.sqrt(b * b + 4 * a * c)) / (2 * a), tt = Math.min(dt, tl); landed = dt >= tl;
      p = it.p.clone().addScaledVector(it.v, tt); p.y -= 0.5 * G * tt * tt;
      if (kind === 'chips') { e.set(landed ? Math.PI / 2 * Math.round(it.spin.x) * 0 : it.spin.x * tt, it.spin.y * tt, landed ? 0 : it.spin.z * tt); q.setFromEuler(e); M.compose(p, q, v3(1, 1, 1).multiplyScalar(it.sz)); }
      else { const vel = it.v.clone(); vel.y -= G * tt; q.setFromUnitVectors(fwd, vel.clone().normalize()); const k = 1 - dt / it.life; M.compose(p, q, v3(k, k, clamp(vel.length() / 10, 0.3, 1.6))); }
      im.setMatrixAt(i, M);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---- the gaming corner: desk, monitor with a game on it, a tower with RGB ----
export function gameScreen() {
  const W = 640, Hh = 360, c = canvas(W, Hh), g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, '#3fa7ff'); sky.addColorStop(0.7, '#bfe9ff'); g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
  g.fillStyle = '#7d6bff'; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(0, 230); for (let x = 0; x <= W; x += 40) g.lineTo(x, 200 - 40 * Math.sin(x / 90)); g.lineTo(W, 260); g.lineTo(0, 260); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#5ccf4a'; g.fillRect(0, 250, W, 110); g.fillStyle = '#48b23a'; for (let i = 0; i < 40; i++) g.fillRect(H(i) * W, 250 + H(i + 50) * 100, 30, 6);
  // blocky builds: towers and ramps
  for (const [x, w, h, col] of [[80, 60, 120, '#c98b4b'], [150, 30, 70, '#a8a8b0'], [430, 80, 160, '#c98b4b'], [520, 40, 90, '#a8a8b0']]) { g.fillStyle = col; g.fillRect(x, 250 - h, w, h); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let y = 250 - h; y < 250; y += 20) g.strokeRect(x, y, w, 20); }
  g.fillStyle = '#c98b4b'; g.beginPath(); g.moveTo(210, 250); g.lineTo(330, 250); g.lineTo(330, 170); g.closePath(); g.fill();
  // the player: a little blocky guy with a pickaxe
  g.fillStyle = '#ffcf9a'; g.fillRect(300, 196, 22, 22); g.fillStyle = '#e84d3c'; g.fillRect(296, 218, 30, 26); g.fillStyle = '#2d4a8a'; g.fillRect(298, 244, 12, 24); g.fillRect(312, 244, 12, 24);
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(326, 222); g.lineTo(346, 196); g.stroke(); g.fillStyle = '#8fd0ff'; g.fillRect(338, 188, 22, 8);
  // HUD: health/shield bars, the storm timer, a crosshair, the item bar
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(20, 310, 180, 34); g.fillStyle = '#5ce05c'; g.fillRect(26, 316, 150, 9); g.fillStyle = '#3cb8ff'; g.fillRect(26, 329, 120, 9);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(W - 130, 14, 116, 34); g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText('100 LEFT', W - 120, 39);
  for (let i = 0; i < 5; i++) { g.fillStyle = i === 1 ? 'rgba(255,220,80,0.9)' : 'rgba(0,0,0,0.45)'; g.fillRect(W / 2 - 125 + i * 50, 310, 44, 40); }
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 10, Hh / 2); g.lineTo(W / 2 + 10, Hh / 2); g.moveTo(W / 2, Hh / 2 - 10); g.lineTo(W / 2, Hh / 2 + 10); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function pcTower() {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: '#16181d', metalness: 0.4, roughness: 0.35 });
  mesh(new THREE.BoxGeometry(0.9, 2.0, 1.9), body, g, 0, 1.0, 0);
  const glass = mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ color: '#0e0f14', emissive: '#7a3cff', emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.2 }), g, 0.452, 1.05, 0); glass.rotation.y = Math.PI / 2;
  for (const [y, col] of [[1.6, '#ff3cc8'], [1.05, '#3cc8ff'], [0.5, '#7aff5c']]) { const f = mesh(new THREE.CircleGeometry(0.22, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2) }), g, 0.455, y, 0.45); f.rotation.y = Math.PI / 2; }
  return g;
}

// ---- repaint an avatar's part textures with access to the pixel's place ----
export async function retexXY(c, test, fn) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => {
    if (!o.isMesh || seen.has(o.material) || !o.material.map) return; seen.add(o.material); const m = o.material;
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!test(src)) return;
      const cv = canvas(im.naturalWidth, im.naturalHeight), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, W = cv.width;
      for (let i = 0; i < a.length; i += 4) { const p = i / 4, o2 = fn(a[i], a[i + 1], a[i + 2], p % W, Math.floor(p / W), src, W); if (!o2) continue; a[i] = clamp(o2[0], 0, 255); a[i + 1] = clamp(o2[1], 0, 255); a[i + 2] = clamp(o2[2], 0, 255); }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8;
      m.map = t2; if (m.emissiveMap) m.emissiveMap = t2; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}
// shaggy brown fur: strands along y, clumps, a few darker tufts (texture px; W is the texture width, 256 per limb)
export function furAt(x, y, W) {
  const s = 256 / W, X = x * s, Y = y * s;
  const bend = vnoise(X / 14, Y / 16) * 5, strand = vnoise(X / 0.9 + bend, Y / 9), clump = vnoise(X / 7 + 3, Y / 11), patch = vnoise(X / 30 + 50, Y / 26), fuzz = H2(x, y);
  const v = 0.42 + 0.34 * strand + 0.22 * clump + 0.12 * fuzz - 0.22 * smooth(0.6, 0.78, patch);
  const tip = smooth(0.72, 0.95, strand * clump * 1.6);
  return [lerp(104 * v + 10, 176, tip * 0.5), lerp(70 * v + 8, 132, tip * 0.5), lerp(42 * v + 6, 86, tip * 0.5)];
}
// the rock floor: grey-beige grit, scattered pebbles with a lit top and a shadow, hairline cracks
export function gravelMaterial() {
  const S = 1024, c = canvas(S, S), g = c.getContext('2d'), d = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = vnoise(x / 60, y / 60) * 0.5 + vnoise(x / 14, y / 14) * 0.3 + H2(x, y) * 0.2, v = 0.72 + 0.32 * n;
    const crack = Math.abs(vnoise(x / 90 + 7, y / 90) - 0.5) < 0.006 ? 0.62 : 1, i = (y * S + x) * 4;
    d.data[i] = 158 * v * crack; d.data[i + 1] = 150 * v * crack; d.data[i + 2] = 138 * v * crack; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 900; i++) { const x = H(i) * S, y = H(i + 9e3) * S, r = 3 + H(i + 5e3) * (H(i + 7e3) < 0.1 ? 18 : 8), l = 120 + H(i + 3e3) * 80;
    for (const [dx, dy, col, rr] of [[2, 3, 'rgba(40,36,30,0.35)', 1.05], [0, 0, `rgb(${l},${l - 6},${l - 14})`, 1], [-r * 0.25, -r * 0.3, 'rgba(255,255,255,0.22)', 0.5]]) { g.fillStyle = col; g.beginPath(); g.ellipse(x + dx, y + dy, r * rr, r * rr * 0.8, H(i + 1e4) * 3, 0, Math.PI * 2); g.fill(); } }
  const t = tex(c), nm = tex(c);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, bumpMap: nm, bumpScale: 1.2 });
}
// leopard print: tan ground, brown-centred black rosettes on a jittered grid
export function leopardAt(x, y, W) {
  const s = 256 / W, X = x * s, Y = y * s, C = 26;
  const gx = Math.floor(X / C), gy = Math.floor(Y / C); let best = 9, bi = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + 0.2 + 0.6 * H2(gx + i, gy + j)) * C, cy = (gy + j + 0.2 + 0.6 * H2(gx + i + 77, gy + j)) * C, d = Math.hypot(X - cx, (Y - cy) * 1.15) / C; if (d < best) { best = d; bi = H2(gx + i, gy + j + 33); } }
  const n = vnoise(X / 5, Y / 5), r = 0.27 + 0.08 * bi + 0.05 * (n - 0.5);
  const base = [228 + 14 * n, 176 + 12 * n, 74 + 10 * n];
  if (best < r - 0.1) return [170, 104, 40];
  if (best < r) { const k = 0.6 + 0.4 * Math.sin(Math.atan2(Y, X) * 3 + bi * 9); return k > 0.35 ? [38, 26, 18] : base; }
  if (best < 0.12) return [40, 28, 20];
  return base;
}
