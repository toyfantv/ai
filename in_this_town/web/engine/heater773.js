// Episode 773 (remake of "How you invented the water heater", rm25U0uCihA): the sets and props.
// The back yard: a white board shower stall built here, a tank on a frame over it (the Animal Crossing polytank), the ACNH
// stepladder, hand cart (the wheelbarrow), garden pool and shower cap; Polyfork Neighborhood kit parts (web/assets/pfkits/neighborhood:
// houses, shed with its door rig, hedge run, shade trees); built in code: the fence, the roof frame, the fire tray, the paint
// roller, the gas bottle + burner + copper coil, the immersion rod, the shed water heater with its pilot flame and thermostat dial,
// icicles, the match, the egg. The kitchen (x = 300): the ACNH kitchen oven + frying pan, Open Plan kit worktops and hood.
// ACNH models come from video-farm tools/acvillager.py export (git-ignored, never committed).
//   const N = await heaterSets(scene, { unit });
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, clamp, smooth, lerp } from './core.js';
import { loadProp } from './acnh.js';

export const S = 3.4;                     // scene units a metre (Polyfork parts are in metres)
const NB = '/web/assets/pfkits/neighborhood/', OP = '/web/assets/pfkits/openplan/';
const KITS = [[NB, 'two-storey-family-house'], [NB, 'single-storey-ranch-house'], [NB, 'broad-canopy-shade-tree'], [NB, 'ornamental-front-yard-tree'],
  [NB, 'backyard-garden-shed'], [NB, 'clipped-boundary-hedge-run'], [NB, 'columnar-evergreen-shrub'], [NB, 'trimmed-foundation-shrub'],
  [OP, 'worktop-run'], [OP, 'base-cabinet-run'], [OP, 'wall-cabinet-run'], [OP, 'extractor-hood'], [OP, 'ceramic-floor-tile'], [OP, 'kitchen-sink']];
const K = new Map();

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
function cyl(rt, rb, h, m, x, y, z, parent, seg = 24) { const b = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

// a white board wall (boards along y), w wide, h high, lying in its own x (centre at 0), facing +z
function boardWall(w, h, mat, parent) {
  const g = new THREE.Group(), bw = 0.42, n = Math.round(w / bw);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w / n * 0.93, h, 0.16), mat, n), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { m.makeTranslation(-w / 2 + w / n * (i + 0.5), h / 2, 0); im.setMatrixAt(i, m); im.setColorAt(i, c.setScalar(0.93 + 0.07 * R(i + w))); }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  for (const y of [0.18 * h, 0.82 * h]) box(w, 0.28, 0.14, mat, 0, y, -0.15, g);
  if (parent) parent.add(g); return g;
}
// a board privacy fence along x
function boardFence(x0, x1, z, hM, parent) {
  const g = new THREE.Group(), H = hM * S, bw = 0.15 * S;
  const boards = new THREE.InstancedMesh(new THREE.BoxGeometry(bw * 0.94, H, 0.03 * S), std('#c9ae84', { roughness: 0.9 }), Math.ceil((x1 - x0) / bw));
  const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < boards.count; i++) { m.makeTranslation(x0 + bw * (i + 0.5), H / 2 + R(i) * 0.06, z); boards.setMatrixAt(i, m); boards.setColorAt(i, c.set('#c9ae84').multiplyScalar(0.88 + 0.14 * R(i + 7))); }
  boards.castShadow = true; boards.receiveShadow = true; g.add(boards);
  for (const y of [0.25, 0.8]) box(x1 - x0, 0.09 * S, 0.04 * S, std('#a08559'), (x0 + x1) / 2, y * H, z - 0.04 * S, g);
  for (let x = x0; x <= x1 + 0.01; x += 2.4 * S) box(0.1 * S, H + 0.05 * S, 0.1 * S, std('#93774f'), x, (H + 0.05 * S) / 2, z - 0.07 * S, g);
  parent.add(g); return g;
}

// ---- the shed water heater: a white cylinder, its pilot window, the thermostat dial ----
function waterHeater() {
  const g = new THREE.Group(), white = std('#f1f2f0', { roughness: 0.35 }), r = 1.05, h = 5.0;
  cyl(r, r, h, white, 0, h / 2 + 0.35, 0, g, 40);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), white); dome.scale.y = 0.3; dome.position.y = h + 0.35; dome.castShadow = true; g.add(dome);
  cyl(r * 1.02, r * 1.02, 0.35, std('#9aa0a6', { metalness: 0.6, roughness: 0.35 }), 0, 0.17, 0, g, 40);
  for (const x of [-0.45, 0.45]) cyl(0.12, 0.12, 1.4, std('#c47a3c', { metalness: 0.8, roughness: 0.3 }), x, h + 0.9, 0, g, 12);
  // the pilot window low on the front
  const win = box(0.7, 0.45, 0.06, std('#15171a', { roughness: 0.3 }), 0, 0.85, r - 0.02, g); win.castShadow = false;
  g.pilotAt = () => g.localToWorld(v3(0, 0.72, r * 0.6));
  // the dial: green/red arc face, a needle on a pivot
  const face = canvasTex(256, 256, (c, W, H) => {
    c.fillStyle = '#fbfbf8'; c.beginPath(); c.arc(128, 128, 122, 0, Math.PI * 2); c.fill(); c.lineWidth = 10; c.strokeStyle = '#3a3d42'; c.stroke();
    const arc = (a0, a1, col) => { c.strokeStyle = col; c.lineWidth = 30; c.beginPath(); c.arc(128, 136, 84, a0, a1); c.stroke(); };
    arc(Math.PI * 0.8, Math.PI * 1.25, '#3e8ee8'); arc(Math.PI * 1.25, Math.PI * 1.75, '#36c25a'); arc(Math.PI * 1.75, Math.PI * 2.2, '#e8453a');
    c.fillStyle = '#2b2e33'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.fillText('TEMP', 128, 205);
  });
  const dial = new THREE.Group(); dial.position.set(0, 3.25, r + 0.05); g.add(dial);
  const df = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.4 })); df.position.z = 0.03; dial.add(df);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 40), std('#8c9298', { metalness: 0.8, roughness: 0.3 })); rim.position.z = 0.03; dial.add(rim);
  const nd = new THREE.Group(); nd.position.set(0, -0.04, 0.07); dial.add(nd);
  box(0.05, 0.44, 0.02, std('#d22a2a', { emissive: '#600', emissiveIntensity: 0.3 }), 0, 0.2, 0, nd).castShadow = false;
  cyl(0.06, 0.06, 0.04, std('#2b2e33'), 0, 0, 0.01, nd, 12).rotation.x = Math.PI / 2;
  g.needle = nd; g.dial = dial;
  // needle angle: 0 = straight up (green, "just right"), -1.15 = cold (blue), +1.15 = red
  g.setNeedle = (a) => { nd.rotation.z = -a; };
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.castShadow !== false; });
  return g;
}
// ---- the gas bottle, its burner ring and the copper coil above it ----
function gasRig() {
  const g = new THREE.Group();
  const BOT = v3(-1.6, 0, -1.2); g.botTop = () => g.localToWorld(BOT.clone().add(v3(0, 3.5, 0)));
  const bot = new THREE.Group(); bot.position.copy(BOT); g.add(bot);
  const blue = std('#2f6fc4', { roughness: 0.35 });
  cyl(0.8, 0.8, 2.6, blue, 0, 1.6, 0, bot, 32);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), blue); top.scale.y = 0.45; top.position.y = 2.9; bot.add(top);
  cyl(0.82, 0.7, 0.3, blue, 0, 0.15, 0, bot, 32);
  cyl(0.45, 0.45, 0.45, std('#c7ccd2', { metalness: 0.7, roughness: 0.3 }), 0, 3.35, 0, bot, 20);
  cyl(0.12, 0.12, 0.5, std('#b8962e', { metalness: 0.8, roughness: 0.3 }), 0, 3.6, 0, bot, 10);
  // the hose to the burner
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([BOT.clone().add(v3(0, 3.7, 0)), BOT.clone().add(v3(0.3, 3.3, 0.3)), BOT.clone().add(v3(0.5, 0.4, 0.5)), v3(-0.7, 0.35, -0.3), v3(-0.4, 0.8, 0)]), 30, 0.08, 8), std('#1d1f22', { roughness: 0.6 }));
  hose.castShadow = true; g.add(hose);
  // the burner: three legs, a ring
  const dark = std('#2b2d31', { metalness: 0.5, roughness: 0.5 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = cyl(0.07, 0.07, 1.1, dark, Math.cos(a) * 0.6, 0.55, Math.sin(a) * 0.6, g, 8); l.rotation.z = Math.cos(a) * 0.2; l.rotation.x = -Math.sin(a) * 0.2; }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 24), dark); ring.rotation.x = Math.PI / 2; ring.position.y = 1.1; ring.castShadow = true; g.add(ring);
  g.burnerAt = () => g.localToWorld(v3(0, 1.2, 0));
  // the coil: a copper helix over the burner
  const pts = []; for (let i = 0; i <= 220; i++) { const u = i / 220, a = u * Math.PI * 2 * 7; pts.push(v3(Math.cos(a) * 0.72, 1.55 + u * 2.6, Math.sin(a) * 0.72)); }
  pts.push(v3(0.72, 4.5, 0.3), v3(0.4, 6.0, 1.8), v3(0.0, 6.6, 4.5), v3(0, 6.8, 9.0));
  const copper = std('#d0773a', { metalness: 0.85, roughness: 0.28 });
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.1, 8), copper); coil.castShadow = true; g.add(coil); g.coil = coil;
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}
// ---- the immersion rod: a black cap, a copper U, a cord ----
function immersionRod() {
  const g = new THREE.Group();
  cyl(0.38, 0.38, 0.32, std('#1d1f22', { roughness: 0.4 }), 0, 0, 0, g, 24);
  const led = box(0.12, 0.08, 0.06, std('#ff3b2a', { emissive: '#ff2010', emissiveIntensity: 1.2 }), 0.18, 0.12, 0.3, g); led.castShadow = false; g.led = led;
  const copper = std('#d6853e', { metalness: 0.9, roughness: 0.22 });
  const u = new THREE.CatmullRomCurve3([v3(-0.14, -0.1, 0), v3(-0.14, -2.2, 0), v3(-0.1, -2.42, 0), v3(0.1, -2.42, 0), v3(0.14, -2.2, 0), v3(0.14, -0.1, 0)]);
  const rod = new THREE.Mesh(new THREE.TubeGeometry(u, 60, 0.065, 8), copper); rod.castShadow = true; g.add(rod);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 0.15, 0), v3(0, 0.9, 0.2), v3(0.6, 1.4, 1.0), v3(2.0, 0.8, 2.5), v3(3.5, -3.0, 3.5), v3(4.0, -7.5, 4.5)]), 50, 0.06, 6), std('#202226', { roughness: 0.5 }));
  cord.castShadow = true; g.add(cord);
  g.tipAt = () => g.localToWorld(v3(0, -2.42, 0));
  return g;
}
// ---- small props ----
function paintRoller() {
  const g = new THREE.Group();
  const roll = cyl(0.26, 0.26, 1.2, std('#151517', { roughness: 0.9 }), 0, 0, 0, g, 20); roll.rotation.z = Math.PI / 2;
  const fr = std('#a9aeb4', { metalness: 0.7, roughness: 0.35 });
  box(0.05, 0.05, 0.7, fr, 0.62, 0, -0.35, g); box(0.05, 0.05, 0.05, fr, 0.62, 0, -0.7, g);
  const h = cyl(0.09, 0.09, 1.0, std('#d8b04a', { roughness: 0.6 }), 0.62, 0, -1.25, g, 10); h.rotation.x = Math.PI / 2;
  return g;     // its handle end at (0.62, 0, -1.75)
}
function match() {
  const g = new THREE.Group();
  cyl(0.035, 0.035, 0.75, std('#e5c48a', { roughness: 0.8 }), 0, 0.37, 0, g, 6);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), std('#c8282a', { roughness: 0.6 })); head.scale.y = 1.4; head.position.y = 0.78; g.add(head);
  g.tipAt = () => g.localToWorld(v3(0, 0.8, 0));
  return g;
}
function egg() {
  const g = new THREE.Group();
  const white = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), std('#fbfaf5', { roughness: 0.35 })); white.rotation.x = -Math.PI / 2; white.scale.set(1, 0.85, 1); g.add(white);
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffb21f', { roughness: 0.25, emissive: '#5a2a00', emissiveIntensity: 0.2 })); yolk.scale.y = 0.6; yolk.position.set(0.08, 0.01, 0.05); g.add(yolk);
  return g;
}
function icicles(n, w, seed) {
  const g = new THREE.Group(), m = std('#dff4ff', { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#5a8fb8', emissiveIntensity: 0.15 });
  for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.06 + R(i + seed) * 0.05, 1, 6), m); c.rotation.x = Math.PI; c.userData.l = 0.35 + R(i * 3 + seed) * 0.65; c.position.set(-w / 2 + w * (i + 0.5) / n, 0, (R(i * 7 + seed) - 0.5) * 0.25); g.add(c); }
  g.grow = (k) => { g.visible = k > 0.01; g.children.forEach((c, i) => { const l = c.userData.l * clamp(k * 1.4 - (i % 3) * 0.15); c.scale.set(1, Math.max(0.001, l), 1); c.position.y = -l / 2; }); };
  return g;
}

export async function heaterSets(scene, { unit = 4.5 } = {}) {
  const ldr = new GLTFLoader();
  await Promise.all(KITS.map(async ([b, k]) => { const g = await ldr.loadAsync(b + k + '.glb'); g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); K.set(k, g.scene); }));
  const kit = (k, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent = scene } = {}) => { const m = K.get(k).clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  const ac = async (id, o) => { const p = await loadProp(id, o); p.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = [].concat(m.material).length > 1 ? m.material : m.material.clone(); } }); return p; };
  const N = { kit };

  // the ground: a lawn
  const lawnTex = canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#5f9a47'; g.fillRect(0, 0, W, H); for (let i = 0; i < 3200; i++) { const x = R(i) * W, y = R(i + 9999) * H; g.fillStyle = i % 3 ? 'rgba(150,205,95,0.25)' : 'rgba(30,80,30,0.22)'; g.fillRect(x, y, 3, 9); } });
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping; lawnTex.repeat.set(220, 220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground); N.ground = ground;

  // ================= the back yard (around the origin) =================
  const yard = new THREE.Group(); scene.add(yard); N.yard = yard;
  boardFence(-60, 60, -22, 1.8, yard);
  { const side = new THREE.Group(); boardFence(-22, 40, 0, 1.8, side); side.rotation.y = Math.PI / 2; side.position.x = -32; yard.add(side); }
  N.houses = [kit('two-storey-family-house', { x: -30, z: -48, ry: 0.05, parent: yard }), kit('single-storey-ranch-house', { x: 14, z: -50, ry: -0.08, parent: yard }),
    kit('two-storey-family-house', { x: 58, z: -52, ry: -0.2, parent: yard })];
  N.trees = [];
  for (const [x, z, s, k] of [[-22, -30, 1.0, 0], [38, -30, 1.1, 0], [-44, -6, 1.15, 0], [60, -10, 1.0, 1], [-8, -34, 0.8, 1], [24, 30, 1.0, 0], [-40, 36, 1.1, 0]]) N.trees.push(kit(k ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', { x, z, s, ry: x * 0.37, parent: yard }));
  for (const [x, z] of [[-27, -18], [-12, -19], [30, -19], [46, -18]]) kit('columnar-evergreen-shrub', { x, z, s: 0.9, parent: yard });
  // the hedge along the right side (x = 20), the run along z
  N.hedge = new THREE.Group(); yard.add(N.hedge);
  for (let z = -16; z <= 16; z += 6) { const h = kit('clipped-boundary-hedge-run', { x: 20, z, ry: Math.PI / 2, parent: N.hedge }); h.scale.set(S * 1.0, S * 1.15, S * 1.0); }
  N.hedgeX = 20;
  // the shed (left, its door to +z) and the water heater inside
  N.shed = kit('backyard-garden-shed', { x: -17, z: -10, ry: 0.35, s: 0.62, parent: yard });
  N.shedDoor = N.shed.getObjectByName('door');
  N.heater = waterHeater(); N.heater.scale.setScalar(0.92); yard.add(N.heater);
  { const b = new THREE.Box3().setFromObject(N.shed); N.shedBox = b; }

  // ---- the shower stall at the origin, door to +z ----
  const stall = new THREE.Group(); yard.add(stall); N.stall = stall;
  const hw = 2.25, WH = 3.3, white = std('#f4f3ef', { roughness: 0.75 });
  N.stallHW = hw; N.stallWH = WH;
  box(2 * hw + 0.6, 0.3, 2 * hw + 0.6, std('#b99467', { roughness: 0.85 }), 0, 0.15, 0, stall);     // the pallet floor
  N.floorY = 0.3;
  { const b = boardWall(2 * hw, WH, white, stall); b.position.set(0, 0.3, -hw); }
  { const b = boardWall(2 * hw, WH, white, stall); b.rotation.y = Math.PI / 2; b.position.set(-hw, 0.3, 0); }
  { const b = boardWall(2 * hw, WH, white, stall); b.rotation.y = -Math.PI / 2; b.position.set(hw, 0.3, 0); }
  // the door (front, hinged at -x), its own boards
  N.door = new THREE.Group(); N.door.position.set(hw - 0.05, 0.3, hw); stall.add(N.door);
  { const b = boardWall(2 * hw - 0.15, WH - 0.15, white); b.position.set(-(hw - 0.05), 0.05, 0); N.door.add(b); box(0.12, 0.5, 0.18, std('#2c2c2e'), -(2 * hw - 0.6), WH * 0.55, 0.15, N.door); }
  // the frame: four posts, a slatted platform at RY, the tank on a little stand
  const post = std('#e9e6df', { roughness: 0.8 }), RY = 7.2; N.RY = RY;
  for (const [x, z] of [[-hw, -hw], [hw, -hw], [-hw, hw], [hw, hw]]) box(0.36, RY, 0.36, post, x, RY / 2, z, stall);
  for (let i = 0; i < 9; i++) box(2 * hw + 0.5, 0.16, 0.42, post, 0, RY, -hw + i * (2 * hw) / 8, stall);
  const stand = std('#5c5f64', { metalness: 0.6, roughness: 0.45 });
  for (const [x, z] of [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]]) box(0.14, 0.9, 0.14, stand, x, RY + 0.53, z, stall);
  box(2.9, 0.12, 1.6, stand, 0, RY + 0.98, 0, stall);
  N.tankBase = RY + 1.04;
  // the fire tray under the tank
  N.tray = box(1.6, 0.18, 1.0, std('#3a3c40', { metalness: 0.5, roughness: 0.5 }), 0, RY + 0.17, 0.1, stall);
  for (let i = 0; i < 5; i++) { const l = cyl(0.09, 0.09, 1.1, std('#5a3b22', { roughness: 0.9 }), -0.5 + i * 0.25, RY + 0.32, 0.1, stall, 8); l.rotation.z = Math.PI / 2; l.rotation.y = (i - 2) * 0.35; }
  N.trayFireAt = () => stall.localToWorld(v3(0, RY + 0.3, 0.1));
  // the tank: the ACNH polytank, a blue copy and a black copy (the paint clips one into the other)
  const TH = 3.0;
  N.tankBlue = await ac('ftr_polytank', { height: TH }); N.tankBlack = await ac('ftr_polytank', { height: TH });
  for (const [t, col] of [[N.tankBlue, '#4f9fe8'], [N.tankBlack, '#26282c']]) { t.position.set(0, N.tankBase, 0); stall.add(t); t.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) { m.map = null; m.color.set(col); m.roughness = t === N.tankBlack ? 0.45 : 0.5; m.needsUpdate = true; } }); }
  { const b = new THREE.Box3().setFromObject(N.tankBlue); N.tankBox = b; N.tankTop = b.max.y; console.warn('tank box ' + JSON.stringify(b.min.toArray().map((x) => +x.toFixed(2))) + ' ' + JSON.stringify(b.max.toArray().map((x) => +x.toFixed(2)))); }
  const pA = new THREE.Plane(v3(0, -1, 0), 0), pB = new THREE.Plane(v3(0, 1, 0), 0);
  N.tankBlack.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) { m.clippingPlanes = [pA]; m.clipShadows = true; } });
  N.tankBlue.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) { m.clippingPlanes = [pB]; m.clipShadows = true; } });
  // paint: k 0 = all blue, 1 = all black; the line runs top to bottom
  N.paint = (k) => { const y = lerp(N.tankBox.max.y + 0.05, N.tankBox.min.y - 0.05, k); pA.constant = y; pB.constant = -y; pA.normal.set(0, 1, 0); pA.constant = -y; pB.normal.set(0, -1, 0); pB.constant = y; N.tankBlack.visible = k > 0.001; N.tankBlue.visible = k < 0.999; };
  // pA keeps y > line (black above the line), pB keeps y < line (blue below)
  N.paint(0);
  // the pipe from the tank down to the shower head
  const chrome = std('#b9bfc6', { metalness: 0.85, roughness: 0.25 });
  { const c = cyl(0.1, 0.1, RY - 6.55 + 1.1, chrome, 0, (RY + 1.05 + 6.55) / 2, 0.0, stall, 12); void c; }
  const head = new THREE.Group(); head.position.set(0, 6.55, 0); stall.add(head);
  cyl(0.1, 0.1, 0.9, chrome, 0, 0, 0.45, head, 12).rotation.x = Math.PI / 2;
  const hd = cyl(0.55, 0.32, 0.25, chrome, 0, -0.12, 0.9, head, 24); void hd;
  N.showerHead = head; N.sprayAt = () => stall.localToWorld(v3(0, 6.3, 0.9));
  N.ice = icicles(12, 1.0, 3); N.ice.position.set(0, 6.27, 0.9); stall.add(N.ice);
  N.ice2 = icicles(16, 2.6, 9); N.ice2.position.set(0, RY - 0.1, hw + 0.1); stall.add(N.ice2);
  // the crank dial inside the stall (the friend turns it all the way up)
  N.crank = new THREE.Group(); N.crank.position.set(hw - 0.12, 0.3 + 3.25, -0.6); N.crank.rotation.y = -Math.PI / 2; stall.add(N.crank);
  { const pl = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c) => { const gr = c.createLinearGradient(0, 128, 128, 0); gr.addColorStop(0, '#3e8ee8'); gr.addColorStop(0.5, '#f4f4f0'); gr.addColorStop(1, '#e8453a'); c.fillStyle = gr; c.beginPath(); c.arc(64, 64, 62, 0, Math.PI * 2); c.fill(); }), roughness: 0.4 })); N.crank.add(pl);
    const kn = new THREE.Group(); kn.position.z = 0.05; N.crank.add(kn); cyl(0.2, 0.22, 0.22, std('#d23a2a', { roughness: 0.4 }), 0, 0, 0.1, kn, 16).rotation.x = Math.PI / 2; box(0.08, 0.3, 0.1, std('#ffffff'), 0, 0.12, 0.22, kn); N.knob = kn; }
  N.knobAt = () => N.crank.localToWorld(v3(0, 0, 0.3));
  // the stepladder (ACNH) beside the right wall, the hand cart, the garden pool
  N.ladder = await ac('ftr_stepladder', { height: 2.85 * S }); N.ladder.position.set(hw + 2.7, 0, 0.6); N.ladder.rotation.y = Math.PI; yard.add(N.ladder);
  N.cart = await ac('ftr_handcart', { height: 0.95 * S }); N.cart.position.set(10.5, 0, 5.5); N.cart.rotation.y = -0.6; yard.add(N.cart);
  N.cart.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) m.color.multiply(new THREE.Color('#ff8f80')); });
  N.pool = await ac('ftr_gardenpool', { height: 0.75 * S }); N.pool.position.set(-8.5, 0, 9); yard.add(N.pool);
  { const b = new THREE.Box3().setFromObject(N.pool); N.poolBox = b; console.warn('pool box ' + JSON.stringify(b.min.toArray().map((x) => +x.toFixed(2))) + ' ' + JSON.stringify(b.max.toArray().map((x) => +x.toFixed(2)))); }
  N.bucket = await ac('ftr_bucket', { height: 0.4 * S }); N.bucket.position.set(4.4, 0, 4.2); yard.add(N.bucket);
  // the gas rig (beat 12) behind the stall to the right
  N.gas = gasRig(); N.gas.position.set(12.5, 0, -2.0); N.gas.rotation.y = -Math.PI / 2; yard.add(N.gas);
  // the immersion rod (beat 14)
  N.rod = immersionRod(); yard.add(N.rod);
  // small things held
  N.roller = paintRoller(); yard.add(N.roller);
  N.match = match(); yard.add(N.match);

  // ================= the kitchen (x = 300) =================
  const kitchen = new THREE.Group(); scene.add(kitchen); N.kitchen = kitchen;
  const KX = 300; N.KX = KX;
  const wallM = std('#f2e9d8', { roughness: 0.9 });
  box(40, 0.1, 30, std('#e9e4da', { roughness: 0.45 }), KX, 0.05, 0, kitchen);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { if ((i + j) % 2) box(3.3, 0.02, 3.3, std('#d7d0c2', { roughness: 0.4 }), KX - 18 + i * 3.4, 0.11, -13 + j * 3.4, kitchen).castShadow = false; }
  box(40, 12, 0.4, wallM, KX, 6, -7.2, kitchen);
  box(0.4, 12, 30, wallM, KX - 14, 6, 6, kitchen);
  // a window in the back wall (daylight beyond)
  const out = canvasTex(256, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6fa8e6'); gr.addColorStop(0.6, '#cfe6f7'); gr.addColorStop(0.61, '#6c9e52'); gr.addColorStop(1, '#4f8a3e'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#3f7a35'; g.beginPath(); g.arc(60, 150, 60, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(200, 140, 70, 0, Math.PI * 2); g.fill(); });
  const winM = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.6), new THREE.MeshBasicMaterial({ map: out })); winM.position.set(KX + 6.5, 7.0, -6.98); kitchen.add(winM);
  for (const [w, h, x, y] of [[5.4, 0.25, 6.5, 8.9], [5.4, 0.25, 6.5, 5.1], [0.25, 3.9, 3.8, 7.0], [0.25, 3.9, 9.2, 7.0], [0.15, 3.6, 6.5, 7.0]]) box(w, h, 0.3, std('#ffffff'), KX + x, y, -6.85, kitchen);
  // the oven (ACNH) against the back wall, the frying pan on it
  N.oven = await ac('ftr_kitchen_oven', { height: 0.92 * S }); N.oven.position.set(KX, 0, -5.0); kitchen.add(N.oven);
  { const b = new THREE.Box3().setFromObject(N.oven); N.ovenBox = b; console.warn('oven box ' + JSON.stringify(b.min.toArray().map((x) => +x.toFixed(2))) + ' ' + JSON.stringify(b.max.toArray().map((x) => +x.toFixed(2)))); }
  N.pan = await ac('tool_fryingpan', { height: 0.5 * S }); kitchen.add(N.pan);
  N.egg = egg(); kitchen.add(N.egg);
  // worktops either side (Open Plan), the hood
  for (const x of [-5.4, 5.4]) { const b = kit('base-cabinet-run', { x: KX + x, z: -5.0, parent: kitchen }); b.scale.setScalar(S * 0.95); }
  kit('extractor-hood', { x: KX, z: -6.2, y: 6.6, parent: kitchen });
  N.kLight = new THREE.PointLight('#fff1dc', 0, 70, 1.4); N.kLight.position.set(KX + 2, 10, 2); kitchen.add(N.kLight);
  // the pipe through the back of the stove (the diagram): copper, grows from the stove out through the wall
  const pp = [v3(KX - 2.2, 2.2, -4.6), v3(KX - 1.2, 2.4, -6.0), v3(KX, 2.0, -6.4), v3(KX + 1.2, 2.4, -6.0), v3(KX + 2.2, 2.2, -4.6), v3(KX + 1.6, 1.4, -6.1), v3(KX + 2.6, 1.2, -6.6), v3(KX + 8, 1.3, -6.8), v3(KX + 14, 1.3, -6.9)];
  N.stovePipe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 220, 0.16, 10), std('#d6803c', { metalness: 0.85, roughness: 0.25, emissive: '#5a2006', emissiveIntensity: 0.25 }));
  N.stovePipe.castShadow = true; kitchen.add(N.stovePipe);
  N.pipeGrow = (k) => { const g = N.stovePipe.geometry; g.setDrawRange(0, Math.floor(220 * clamp(k)) * 10 * 6); N.stovePipe.visible = k > 0.002; };
  N.pipeGrow(0);
  // ================= the thermostat close (an insert on the heater) =================
  N.heater.position.set(-17, 0, -10); N.heater.rotation.y = 0.35;
  return N;
}
