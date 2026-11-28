// Episode 751 (RelatableDZack remake "What to do if your neighbour builds a nuclear power plant", PWtIXobUd9E): the sets.
// Polyfork models: the Neighborhood Pathways kit (web/assets/pfkits/neighborhood/*.glb: houses, mailbox, trees, path, street)
// and single assets in web/assets/polyfork/ (clinic annexe, examination couch, scrub sink, medicine cabinet, waiting chair,
// horse, flame angelfish, potted olive tree): credits in web/assets/polyfork/LICENCE_ep751.md. Built here in code: the cooling
// towers, the board fence, the hair clipper, the head mirror, the limbo cyclorama, the clinic room shell, the task sheet,
// the DENTIST sign, the floating "tuesday", the red X.
//   const N = await nukeSets(scene);   N.kit(name, opts) clones a kit part; N.towers.rise(u); N.yard / N.front / N.clinic / N.room / N.limbo / N.desk
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { v3, clamp, smooth, lerp } from './core.js';
import { S, loadPF, pf } from './shadowtown.js';

const KIT = '/web/assets/pfkits/neighborhood/';
const PFS = ['clinic-annexe-0f56d1', 'examination-couch-1ab5b9', 'scrub-sink-station-3cefec', 'medicine-cabinet-a9f13d', 'waiting-room-chair-5e20cc',
  'potted-olive-tree-7eee05'];
const RIGGED = ['horse-base', 'flame-angelfish-ce502b'];   // skinned: cloned with SkeletonUtils, posed by their own clips (mixer.setTime(t))
const RG = new Map();
const KITS = ['two-storey-family-house', 'porch-front-cottage', 'curbside-mailbox', 'broad-canopy-shade-tree', 'ornamental-front-yard-tree',
  'sidewalk-slab-tile', 'residential-street-tile', 'trimmed-foundation-shrub', 'front-walk-path-run', 'hvac-condenser-unit', 'family-minivan'];
const K = new Map();
let N_rigged = null;

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
// recolour a kit part: zone colours are vertex colours on one material; fn(r, g, b in sRGB 0..255) -> [r, g, b] | null
export function recolour(root, fn) {
  const c3 = new THREE.Color();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    o.geometry = o.geometry.clone(); const ca = o.geometry.attributes.color;
    for (let k = 0; k < ca.count; k++) {
      c3.setRGB(ca.getX(k), ca.getY(k), ca.getZ(k)).convertLinearToSRGB();
      const r = fn(c3.r * 255, c3.g * 255, c3.b * 255); if (!r) continue;
      c3.setRGB(r[0] / 255, r[1] / 255, r[2] / 255).convertSRGBToLinear(); ca.setXYZ(k, c3.r, c3.g, c3.b);
    }
    ca.needsUpdate = true;
  });
}
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// ---- the cooling towers: a hyperboloid shell, rim and inner dark, rising out of the ground ----
function coolingTower(h, r) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, y = u * h; const w = r * (0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2) * (u > 0.68 ? 1 : 1); pts.push(new THREE.Vector2(w, y)); }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), std('#e9e6df', { roughness: 0.92, side: THREE.DoubleSide }));
  shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  const top = pts[pts.length - 1].x;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(top, h * 0.008, 6, 72), std('#d4d0c7')); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(top * 0.99, 48), std('#4a4844', { roughness: 1 })); inner.rotation.x = -Math.PI / 2; inner.position.y = h * 0.86; g.add(inner);
  // the concrete bands and the dark legs ring at the base
  for (const y of [0.18, 0.5]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h * 0.012, 72, 1, true), std('#d8d3ca')); const u = y; const w = r * (0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2) + 0.08; b.scale.set(w, 1, w); b.position.y = y * h; g.add(b); }
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(pts[0].x * 1.01, pts[0].x * 1.03, h * 0.05, 48, 1, true), std('#5d5953')); legs.position.y = h * 0.025; g.add(legs);
  g.userData.h = h; g.userData.top = top;
  return g;
}

// ---- a board privacy fence along x, boards 0.6 m, height hM ----
function boardFence(x0, x1, z, hM, parent) {
  const g = new THREE.Group(), H = hM * S, bw = 0.15 * S;
  const boards = new THREE.InstancedMesh(new THREE.BoxGeometry(bw * 0.94, H, 0.03 * S), std('#cbb894', { roughness: 0.9 }), Math.ceil((x1 - x0) / bw));
  const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < boards.count; i++) {
    const x = x0 + bw * (i + 0.5), dh = (Math.sin(i * 12.9898) * 43758.5 % 1) * 0.06 * S;
    m.makeTranslation(x, H / 2 + dh * 0.3, z); boards.setMatrixAt(i, m);
    const k = 0.9 + 0.12 * Math.abs(Math.sin(i * 7.31)); boards.setColorAt(i, c.set('#cbb894').multiplyScalar(k));
  }
  boards.castShadow = true; boards.receiveShadow = true; g.add(boards);
  for (const y of [0.25, 0.8]) box(x1 - x0, 0.09 * S, 0.04 * S, std('#a88f68'), (x0 + x1) / 2, y * H, z - 0.04 * S, g);
  for (let x = x0; x <= x1 + 0.01; x += 2.4 * S) box(0.1 * S, H + 0.05 * S, 0.1 * S, std('#9c8461'), x, (H + 0.05 * S) / 2, z - 0.07 * S, g);
  parent.add(g); return g;
}

// ---- the hair clipper (in a hand: its blade end at +y) ----
export function clipper() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 6, 16), std('#9aa3ad', { roughness: 0.3, metalness: 0.55 })); body.scale.set(1, 1, 0.72); g.add(body);
  box(0.3, 0.06, 0.16, std('#c9ccd2', { roughness: 0.25, metalness: 0.9 }), 0, 0.58, 0, g);
  for (let i = -3; i <= 3; i++) box(0.025, 0.08, 0.17, std('#e6e8ec', { metalness: 1, roughness: 0.2 }), i * 0.04, 0.64, 0, g);
  box(0.06, 0.12, 0.03, std('#ff4b3a', { emissive: '#ff2a1a', emissiveIntensity: 0.6 }), 0, 0.15, 0.13, g);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// ---- a dentist's head mirror: a band round the forehead, a round mirror on a little arm ----
export function headMirror(r) {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 6, 40), std('#3b3f46', { roughness: 0.6 })); band.rotation.x = Math.PI / 2; g.add(band);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.42, r * 0.07, 32), std('#dfe6ee', { metalness: 1, roughness: 0.08 }));
  disc.rotation.x = Math.PI / 2 - 0.35; disc.position.set(0, r * 0.32, r * 1.12); g.add(disc);
  const rimm = new THREE.Mesh(new THREE.TorusGeometry(r * 0.43, r * 0.04, 6, 32), std('#9aa1aa', { metalness: 0.8, roughness: 0.3 })); rimm.rotation.copy(disc.rotation); rimm.position.copy(disc.position); g.add(rimm);
  return g;
}
// ---- floating text on a plane (the whispered "tuesday", the DENTIST sign) ----
export function textPlane(text, { w = 6, h = 1.6, colour = '#ffe23a', font = '900 150px ITTInter', bg = null, stroke = '#000', italic = false } = {}) {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
    g.font = (italic ? 'italic ' : '') + font; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (stroke) { g.lineWidth = 18; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(text, W / 2, H / 2 + 6); }
    g.fillStyle = colour; g.fillText(text, W / 2, H / 2 + 6);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !bg, toneMapped: false, depthWrite: !!bg, side: THREE.DoubleSide }));
  return m;
}
// ---- the TASK #1 sheet ----
function taskSheet() {
  const tex = canvasTex(900, 1200, (g, W, H) => {
    g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < 40; i++) g.fillRect(0, i * 30, W, 1);
    g.fillStyle = '#e0713e'; g.font = 'bold 110px Georgia, serif'; g.textAlign = 'center'; g.fillText('TASK #1', W / 2, 200);
    g.fillRect(170, 232, 560, 6);
    g.fillStyle = '#2b2b30'; g.font = 'italic 64px Georgia, serif';
    ['Find out why', 'a horse is standing', 'on your', "neighbour's house."].forEach((s, i) => g.fillText(s, W / 2, 400 + i * 108));
    g.save(); g.translate(690, 1010); g.rotate(-0.2); g.strokeStyle = '#c1272d'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 120, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 100, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#c1272d'; g.font = 'bold 44px Arial'; g.fillText('TOP', 0, -8); g.fillText('SECRET', 0, 40); g.restore();
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(2.1 * 3.4 * 0.42, 0.02, 2.8 * 3.4 * 0.42), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }) : std('#ece8dd'))));
  m.receiveShadow = true; m.castShadow = true; return m;
}

export async function nukeSets(scene) {
  await loadPF(PFS);
  const ldr = new GLTFLoader();
  await Promise.all(RIGGED.map(async (k) => { const g = await ldr.loadAsync(`/web/assets/polyfork/${k}.glb`); g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; } }); RG.set(k, g); console.warn('clips ' + k + ' ' + g.animations.map((a) => a.name + ':' + a.duration.toFixed(2)).join(' ')); }));
  // a rigged model: .pose(t, clipName) sets its clip time (pure in t)
  const rigged = (k, s = 1, parent = scene) => { const g = RG.get(k), m = SkeletonUtils.clone(g.scene); m.scale.setScalar(S * s); parent.add(m); const mx = new THREE.AnimationMixer(m); const acts = Object.fromEntries(g.animations.map((a) => [a.name, mx.clipAction(a)]));
    m.pose = (t, name) => { const nm = name && acts[name] ? name : Object.keys(acts)[0]; if (!nm) return; for (const [n, a] of Object.entries(acts)) { a.enabled = n === nm; if (n === nm) a.play(); } mx.setTime(t); }; m.clips = Object.keys(acts); return m; };
  N_rigged = rigged;
  await Promise.all(KITS.map(async (k) => { const g = await ldr.loadAsync(KIT + k + '.glb'); g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); K.set(k, g.scene); }));
  const kit = (k, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent = scene } = {}) => { const m = K.get(k).clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.y = ry; m.traverse((o) => { if (o.isMesh && o.geometry.attributes.color) o.geometry = o.geometry.clone(); }); parent.add(m); return m; };
  const N = { kit };

  // the ground: one wide lawn with a soft colour variation, the street and pavement in front of the houses
  const lawnTex = canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#6fa45c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const x = (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1 * W, y = (Math.sin(i * 47.3) * 23421.6 % 1 + 1) % 1 * H; g.fillStyle = i % 3 ? 'rgba(160,205,110,0.22)' : 'rgba(40,90,40,0.2)'; g.fillRect(x, y, 3, 9); } });
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping; lawnTex.repeat.set(160, 160);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // ---- 1. the back yards: his lawn (z > 0), the fence at z = -10, the neighbour's house and garden behind it ----
  const yard = new THREE.Group(); scene.add(yard); N.yard = yard;
  N.fenceZ = -10;
  boardFence(-60, 70, N.fenceZ, 1.45, yard);
  boardFence(-60, 70, 34, 1.45, yard);
  N.nHouse = kit('two-storey-family-house', { x: 30, z: -52, ry: -Math.PI / 2 + 0.25, parent: yard });   // its front faces -x: we see its side and roof
  recolour(N.nHouse, (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510; return (mx - mn < 60 && l > 0.45 && l < 0.85 && r >= b) ? [150 + l * 90, 185 + l * 60, 225 + l * 25].map((v) => Math.min(255, v)) : null; });   // the siding blue (the reference's blue clapboard)
  kit('two-storey-family-house', { x: -70, z: -60, ry: Math.PI / 2, parent: yard });
  N.trees = [];
  for (const [x, z, s, k] of [[-28, -26, 1.0, 0], [-8, -34, 0.85, 1], [10, -28, 0.9, 0], [55, -20, 1, 1], [-50, -18, 1.1, 0], [70, -60, 1.2, 0], [-30, -75, 1.3, 0], [90, -40, 1.1, 1], [-90, 20, 1.2, 0], [60, 60, 1.1, 0]]) {
    N.trees.push(kit(k ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', { x, z, s, ry: x * 0.37, parent: yard }));
  }
  kit('hvac-condenser-unit', { x: 22, z: -36, parent: yard });
  // the plant: two cooling towers in the neighbour's garden behind his house
  N.towers = [coolingTower(120, 34), coolingTower(96, 27)];
  N.towerPos = [v3(-6, 0, -120), v3(62, 0, -150)];
  N.towers.forEach((tw, i) => { tw.position.copy(N.towerPos[i]); yard.add(tw); });
  N.towers.rise = (u, wob = 0) => N.towers.forEach((tw, i) => { const k = clamp(u * 1.25 - i * 0.25); tw.position.y = -tw.userData.h * (1 - k) * (1 - k * 0) ; tw.scale.set(1 + wob * Math.sin(i + u * 30) * 0.02, 1, 1); tw.visible = k > 0.001; });
  N.stackTop = (i) => N.towers[i].position.clone().setY(N.towers[i].position.y + N.towers[i].userData.h);

  // ---- 2. his front door and the mailbox (the cottage, away at x = 160) ----
  const front = new THREE.Group(); scene.add(front); N.front = front;
  N.cottage = kit('porch-front-cottage', { x: 160, z: 0, parent: front });
  N.mailbox = kit('curbside-mailbox', { x: 160 + 2.2 * S, z: 4.0 * S + 2.0 * S, ry: Math.PI / 2, s: 1.15, parent: front });
  recolour(N.mailbox, (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx - mn < 40 && mx > 150 ? [70, 120, 200] : null; });   // a blue mailbox
  N.mailDoor = N.mailbox.getObjectByName('door');
  for (let i = -3; i <= 3; i++) kit('sidewalk-slab-tile', { x: 160 + i * 4 * S, z: 4 * S + 3 * S, parent: front });
  kit('trimmed-foundation-shrub', { x: 160 - 2.8 * S, z: 4.6 * S, parent: front }); kit('trimmed-foundation-shrub', { x: 160 + 3.4 * S, z: 4.6 * S, parent: front });
  kit('ornamental-front-yard-tree', { x: 160 - 9 * S, z: 6 * S, parent: front }); kit('broad-canopy-shade-tree', { x: 160 + 12 * S, z: -4 * S, parent: front });

  // ---- 3. the street and the dentist's clinic (x = 400) ----
  const clinic = new THREE.Group(); scene.add(clinic); N.clinicSet = clinic;
  N.clinic = pf('clinic-annexe-0f56d1', { x: 400, z: 0, s: 1.15, parent: clinic });
  for (let i = -6; i <= 6; i++) { kit('sidewalk-slab-tile', { x: 400 + i * 4 * S, z: 3.45 * S + 2 * S + 1.5 * S, parent: clinic }); kit('residential-street-tile', { x: 400 + i * 4 * S, z: 3.45 * S + 2 * S + 5.5 * S, parent: clinic }); }
  N.sign = textPlane('DENTIST', { w: 7.2 * S * 0.5, h: 0.75 * S * 0.5 * 1.4, colour: '#2f6db5', bg: '#f4f7fb', stroke: null, font: '900 210px ITTInter' });
  clinic.add(N.sign);
  kit('family-minivan', { x: 400 + 14 * S, z: 3.45 * S + 2 * S + 6.4 * S, ry: Math.PI / 2, parent: clinic });
  kit('broad-canopy-shade-tree', { x: 400 - 10 * S, z: -3 * S, s: 1.1, parent: clinic }); kit('ornamental-front-yard-tree', { x: 400 + 9.5 * S, z: -1 * S, parent: clinic });
  N.towers2 = [coolingTower(120, 34), coolingTower(96, 27)];
  N.towers2.forEach((tw, i) => { tw.position.set(400 - 40 + i * 110, 0, -260 - i * 60); clinic.add(tw); });

  // ---- 4. the treatment room (x = 700): pale teal walls, the couch as the dental chair, sink, cabinet, lamp ----
  const room = new THREE.Group(); scene.add(room); N.room = room;
  const RW = 15 * S * 0.6, RD = 12 * S * 0.6, RH = 3.2 * S;
  const wallM = std('#bfe0e3', { roughness: 0.9, side: THREE.BackSide, shadowSide: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, RD), wallM); shell.position.set(700, RH / 2, 0); shell.receiveShadow = true; shell.castShadow = true; room.add(shell);
  box(RW, 0.05, RD, std('#dfe7e8', { roughness: 0.55 }), 700, 0.025, 0, room);
  box(RW, 0.18 * S, 0.05, std('#8fc3c9'), 700, 1.0 * S, -RD / 2 + 0.06, room);   // a dado stripe
  N.roomC = v3(700, 0, 0); N.RW = RW; N.RD = RD;
  N.couch = pf('examination-couch-1ab5b9', { x: 700 + 1.5 * S, z: -RD / 2 + 1.3 * S, ry: 0, parent: room });
  pf('scrub-sink-station-3cefec', { x: 700 - 3.5 * S, z: -RD / 2 + 0.35 * S, parent: room });
  pf('medicine-cabinet-a9f13d', { x: 700 + 4.6 * S, z: -RD / 2 + 0.2 * S, y: 1.1 * S, parent: room });
  pf('waiting-room-chair-5e20cc', { x: 700 - 5.6 * S, z: 1.2 * S, ry: Math.PI / 2, parent: room });
  // the overhead lamp on its pole, the tooth poster, the door to the street (open, a sunlit lawn beyond)
  box(0.06 * S, 1.1 * S, 0.06 * S, std('#cfd6d8', { metalness: 0.6, roughness: 0.3 }), 700 + 1.6 * S, RH - 0.55 * S, -RD / 2 + 1.9 * S, room);
  const lampHead = box(0.8 * S, 0.22 * S, 0.45 * S, std('#f1f3f3', { emissive: '#fff8e6', emissiveIntensity: 0.08 }), 700 + 1.6 * S, RH - 1.2 * S, -RD / 2 + 1.9 * S, room);
  lampHead.rotation.x = 0.3;
  const tooth = canvasTex(400, 520, (g, W, H) => { g.fillStyle = '#e8f4f5'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.strokeStyle = '#9fc9cf'; g.lineWidth = 10; g.beginPath(); g.moveTo(80, 120); g.bezierCurveTo(80, 40, 180, 40, 200, 90); g.bezierCurveTo(220, 40, 320, 40, 320, 120); g.bezierCurveTo(320, 260, 290, 300, 280, 440); g.lineTo(240, 440); g.lineTo(200, 300); g.lineTo(160, 440); g.lineTo(120, 440); g.bezierCurveTo(110, 300, 80, 260, 80, 120); g.closePath(); g.fill(); g.stroke(); });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * S, 1.43 * S), new THREE.MeshStandardMaterial({ map: tooth, roughness: 0.8 })); poster.position.set(700 - 1.2 * S, 1.9 * S, -RD / 2 + 0.03); room.add(poster);
  // the door: an opening in the side wall with the street lawn and a house painted beyond
  N.doorP = v3(700 - RW / 2, 0, 2.2 * S);
  const doorLeaf = box(0.06, 2.1 * S, 0.95 * S, std('#8aa9b3', { roughness: 0.5 }), 0, 1.05 * S, 0, null);
  N.door = new THREE.Group(); N.door.position.set(700 - RW / 2 + 0.05, 0, 2.2 * S - 0.48 * S); N.door.add(doorLeaf); doorLeaf.position.z = 0.48 * S; room.add(N.door);
  const out = canvasTex(256, 512, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#7fb4e8'); gr.addColorStop(0.55, '#cfe6f7'); gr.addColorStop(0.56, '#79b25e'); gr.addColorStop(1, '#5f9a4a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#dfe3e6'; g.fillRect(60, 170, 120, 110); g.fillStyle = '#7c8794'; g.beginPath(); g.moveTo(45, 175); g.lineTo(120, 120); g.lineTo(195, 175); g.fill(); });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(0.95 * S, 2.1 * S), new THREE.MeshBasicMaterial({ map: out, toneMapped: true })); outside.rotation.y = Math.PI / 2; outside.position.set(700 - RW / 2 - 0.02, 1.05 * S, 2.2 * S); room.add(outside);
  N.roomLight = new THREE.PointLight('#fff3df', 60, 60, 1.6); N.roomLight.position.set(700 + 0.5 * S, RH - 1.3 * S, 2 * S); room.add(N.roomLight);

  // ---- 5. the limbo (x = -400): a soft blue cyclorama and a potted olive tree ----
  const limbo = new THREE.Group(); scene.add(limbo); N.limbo = limbo;
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 80, 64, 1, true, Math.PI * 0.6, Math.PI * 0.8), std('#86bcc6', { roughness: 1, side: THREE.BackSide }));
  cyc.position.set(-400, 40, 0); cyc.receiveShadow = true; limbo.add(cyc);
  const lf = new THREE.Mesh(new THREE.CircleGeometry(60, 64), std('#8cc2cb', { roughness: 1 })); lf.rotation.x = -Math.PI / 2; lf.position.set(-400, 0.02, 0); lf.receiveShadow = true; limbo.add(lf);
  pf('potted-olive-tree-7eee05', { x: -400 - 7, z: -6, s: 0.8, parent: limbo });
  N.limboC = v3(-400, 0, 0);
  // the red X (behind him on "mistake")
  const X = new THREE.Group(); for (const a of [0.78, -0.78]) { const b = box(1.4, 15, 0.6, std('#ff2b36', { emissive: '#ff1020', emissiveIntensity: 0.55, roughness: 0.5 }), 0, 0, 0, X); b.rotation.z = a; b.castShadow = false; }
  X.position.set(-400, 8.5, -16); limbo.add(X); N.redX = X;

  // ---- 6. the desk (x = 700, z = -200): the tray and the task sheet, shot from above ----
  const desk = new THREE.Group(); scene.add(desk); N.desk = desk;
  box(40, 1, 40, std('#a9d6d8', { roughness: 0.7 }), 700, -0.47, -200, desk);
  const tray = new THREE.Group(); tray.position.set(700 - 3.4, 0, -200 - 5.8); tray.rotation.y = 0.5; desk.add(tray);
  box(9, 0.15, 5.6, std('#c6ccd2', { metalness: 0.85, roughness: 0.25 }), 0, 0.075, 0, tray);
  for (const [w, d, x, z] of [[9, 0.25, 0, 2.8], [9, 0.25, 0, -2.8], [0.25, 5.6, 4.5, 0], [0.25, 5.6, -4.5, 0]]) box(w, 0.45, d, std('#b8bfc6', { metalness: 0.85, roughness: 0.25 }), x, 0.22, z, tray);
  for (let i = 0; i < 3; i++) box(6.5, 0.12, 0.14, std('#e2e6ea', { metalness: 1, roughness: 0.15 }), -0.4, 0.22, -1.4 + i * 1.3, tray);
  N.sheet = taskSheet(); N.sheet.position.set(700 + 0.6, 0.05, -200 + 0.8); N.sheet.rotation.y = 0.2; desk.add(N.sheet);
  for (const [x, z, r] of [[3.4, 5.2, 0.3], [4.6, 4.4, 1.2], [2.8, 6.4, 2], [-4.2, 5.6, 0.8]]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 10), std('#f4f4f2', { roughness: 0.4 })); p.rotation.set(Math.PI / 2, 0, r); p.position.set(700 + x, 0.23, -200 + z); p.castShadow = true; desk.add(p); }
  const toothG = (x, z) => { const t = new THREE.Mesh(new THREE.LatheGeometry([0, 0.5, 0.8, 0.9, 0.75, 0].map((r, i) => new THREE.Vector2(r * 0.9 + 0.01, i * 0.35)), 16), std('#fbfbf8', { roughness: 0.35 })); t.position.set(700 + x, 0, -200 + z); t.castShadow = true; desk.add(t); };
  toothG(-5.6, 5.8); toothG(-3.6, 7.2);

  // ---- the horse (on the neighbour's roof at the end) and the fish ----
  N.rigged = N_rigged;
  N.horse = N_rigged('horse-base', 1);
  N.fish = N_rigged('flame-angelfish-ce502b', 1.15);
  return N;
}
