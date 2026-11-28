// ep731 "What to do if your washing machine stole your car": the set kit. Every builder returns a Group in scene units
// (S = 3.4 units a metre, the Polyfork scale: a 1.75 m person is a 6 unit avatar). Everything that moves is set from t
// by the director (web/episodes/ep731.js); nothing here keeps state between frames.
//   washer()       a front-loader with a bandit-mask face (canvas eyes: look / blink / smug), a see-through door and a drum
//                  you can see into (it is a tunnel through an extruded body, lined with steel), a water swirl inside
//   foilSleeve()   crinkled tin foil that wraps a figure from the feet up (.set(u)), plus foilRoll() for the hands
//   cheeseSlice()  a slice of Swiss with holes; roofSlots(mesh) raycasts a roof for where slices lie flat on it
//   coaster()      a looping roller-coaster track (rails, spine, ties, supports) with .at(u) -> { p, q } and a car
//   storybook(), nightcap(), libertyProps() (crown, torch with flame, tablet), cyc() (a seamless studio backdrop), bubbles()
//   loadKitPlace(url, o) builds a Polyfork kit's composed place from its LAYOUT.json and part GLBs (no terrain program)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, v3 } from './core.js';

export const S = 3.4;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
const shadows = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---- the washing machine ----
// W x H x D units; the door is on +z. .face({ look: [x, y], blink, mood: 'smug'|'neutral'|'happy'|'shock' }), .swirl(t, k)
export function washer(o = {}) {
  const W = o.w ?? 3.0, H = o.h ?? 4.3, D = o.d ?? 2.9, R = 0.95, DY = 1.55;   // door radius, door centre height
  const g = new THREE.Group(); g.name = 'washer';
  const white = std('#f4f5f3', { roughness: 0.32 });
  // the body: a rounded rectangle with the door hole, extruded front to back (the hole is the drum's tunnel)
  const sh = new THREE.Shape(), r = 0.28, x0 = -W / 2, y0 = 0.12, x1 = W / 2, y1 = H;
  sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1);
  sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
  const hole = new THREE.Path(); hole.absarc(0, DY, R - 0.02, 0, Math.PI * 2, true); sh.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: D - 0.2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3, curveSegments: 40 });
  geo.translate(0, 0, -D / 2 + 0.1);
  const body = new THREE.Mesh(geo, white); g.add(body);
  // the drum: a steel tube lining the tunnel, a back plate with dimples, paddles
  const steelTex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#8d949b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) for (let j = 0; j < 12; j++) { c.fillStyle = 'rgba(30,34,40,0.55)'; c.beginPath(); c.arc((i + (j % 2) * 0.5) * w / 26, (j + 0.5) * h / 12, 3.2, 0, 7); c.fill(); } });
  steelTex.wrapS = steelTex.wrapT = THREE.RepeatWrapping;
  const steel = std('#c3c9cf', { metalness: 0.85, roughness: 0.32, map: steelTex, side: THREE.BackSide });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, D - 0.25, 40, 1, true), steel);
  drum.rotation.x = Math.PI / 2; drum.position.set(0, DY, -0.02); g.add(drum);
  const back = new THREE.Mesh(new THREE.CircleGeometry(R, 40), std('#6f767d', { metalness: 0.8, roughness: 0.4, map: steelTex }));
  back.position.set(0, DY, -D / 2 + 0.25); g.add(back);
  const paddles = new THREE.Group(); paddles.position.set(0, DY, -0.1); g.add(paddles);
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, D - 0.6), std('#d8dde2', { metalness: 0.7, roughness: 0.3 })); const a = i * Math.PI * 2 / 3; p.position.set(Math.cos(a) * (R - 0.12), Math.sin(a) * (R - 0.12), 0); p.rotation.z = a; paddles.add(p); }
  // water + suds inside (a disc of churning blue, and a foam ring), shown with .swirl()
  const waterTex = canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#7fd3ff'); gr.addColorStop(1, '#2f8fd8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(255,255,255,${0.15 + 0.3 * hash(i)})`; c.lineWidth = 3 + 6 * hash(i + 3); c.beginPath(); c.arc(w / 2, h / 2, 20 + 100 * hash(i + 7), hash(i + 1) * 6, hash(i + 1) * 6 + 1.2 + hash(i + 2)); c.stroke(); } });
  const water = new THREE.Mesh(new THREE.CircleGeometry(R - 0.06, 40), new THREE.MeshStandardMaterial({ map: waterTex, transparent: true, opacity: 0.0, roughness: 0.1, depthWrite: false }));
  water.position.set(0, DY, -0.55); g.add(water);
  // the door: chrome ring, a grey seal, the glass
  const chrome = std('#e9edf1', { metalness: 1, roughness: 0.16 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.04, 0.15, 18, 64), chrome); ring.position.set(0, DY, D / 2 + 0.08); g.add(ring);
  const seal = new THREE.Mesh(new THREE.TorusGeometry(R - 0.1, 0.07, 12, 64), std('#3c4146', { roughness: 0.7 })); seal.position.set(0, DY, D / 2 + 0.05); g.add(seal);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R * 1.6, 40, 12, 0, Math.PI * 2, 0, 0.62), new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false }));
  glass.rotation.x = Math.PI / 2; glass.position.set(0, DY, D / 2 + 0.1 - R * 1.6 * Math.cos(0.62) - 0.02); glass.userData.noAO = true; g.add(glass);
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.55, 0.14, 3, 0.05), chrome); handle.position.set(R + 0.12, DY, D / 2 + 0.2); g.add(handle);
  // the control strip: drawer, display, dial, buttons
  const strip = new THREE.Mesh(new RoundedBoxGeometry(W - 0.2, 0.62, 0.12, 3, 0.05), std('#dfe3e7', { roughness: 0.4 })); strip.position.set(0, H - 0.42, D / 2 + 0.04); g.add(strip);
  const drawer = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.4, 0.1, 3, 0.04), std('#eceef0')); drawer.position.set(-0.85, H - 0.42, D / 2 + 0.1); g.add(drawer);
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.26), new THREE.MeshBasicMaterial({ map: canvasTex(256, 108, (c, w, h) => { c.fillStyle = '#0c1a24'; c.fillRect(0, 0, w, h); c.fillStyle = '#5fe0ff'; c.font = 'bold 54px monospace'; c.fillText('1400', 22, 74); }), toneMapped: false }));
  lcd.position.set(0.18, H - 0.42, D / 2 + 0.11); g.add(lcd);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.14, 32), chrome); dial.rotation.x = Math.PI / 2; dial.position.set(0.95, H - 0.42, D / 2 + 0.14); g.add(dial);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), std(i ? '#9aa3ab' : '#e04848')); b.rotation.x = Math.PI / 2; b.position.set(0.55 + i * 0.0, H - 0.3 - i * 0.0, D / 2 + 0.12); b.position.x = 0.5; b.position.y = H - 0.27 - i * 0.12; g.add(b); }
  // feet
  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 12), std('#2a2d30')); f.position.set(fx * (W / 2 - 0.3), 0.07, fz * (D / 2 - 0.3)); g.add(f); }
  // the face: a black bandit mask with eye holes, pupils, brows and a grin, drawn on a canvas between the strip and the door
  const fcv = document.createElement('canvas'); fcv.width = 640; fcv.height = 300; const fc = fcv.getContext('2d');
  const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 8;
  const fH = 0.98, fW = W - 0.3;
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(fW, fH), new THREE.MeshStandardMaterial({ map: ftex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }));
  facePlane.position.set(0, H - 0.73 - fH / 2 - 0.02, D / 2 + 0.081); g.add(facePlane);
  let lastKey = '';
  g.face = ({ look = [0, 0], blink = false, mood = 'smug' } = {}) => {
    const key = [look[0].toFixed(2), look[1].toFixed(2), blink, mood].join();
    if (key === lastKey) return; lastKey = key;
    const c = fc, w = 640, h = 300; c.clearRect(0, 0, w, h);
    // mask band with tails
    c.fillStyle = '#121418';
    c.beginPath(); c.moveTo(30, 70); c.quadraticCurveTo(320, 20, 610, 70); c.lineTo(625, 170); c.quadraticCurveTo(320, 210, 15, 170); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(610, 80); c.lineTo(640, 60); c.lineTo(640, 120); c.lineTo(622, 140); c.fill();
    for (const ex of [210, 430]) {
      const ew = 74, eh = mood === 'smug' ? 34 : mood === 'shock' ? 60 : 48;
      c.save(); c.translate(ex, 116);
      if (blink) { c.strokeStyle = '#f4f4f4'; c.lineWidth = 10; c.beginPath(); c.moveTo(-ew * 0.8, 6); c.quadraticCurveTo(0, 22, ew * 0.8, 6); c.stroke(); c.restore(); continue; }
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, ew, eh, 0, 0, 7); c.fill();
      c.fillStyle = '#1a1a1a'; const px = clamp(look[0], -1, 1) * ew * 0.45, py = clamp(-look[1], -1, 1) * eh * 0.4; c.beginPath(); c.arc(px, py, mood === 'shock' ? 18 : 26, 0, 7); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px - 8, py - 9, 7, 0, 7); c.fill();
      if (mood === 'smug') { c.fillStyle = '#121418'; c.fillRect(-ew - 2, -eh - 2, ew * 2 + 4, eh * 0.75); }   // heavy lids
      c.restore();
    }
    // brows (outside the mask they would not show: draw them on the mask's top edge in white trim)
    c.strokeStyle = '#121418'; c.lineWidth = 16; c.lineCap = 'round';
    const tilt = mood === 'smug' ? 18 : mood === 'shock' ? -18 : 0;
    c.beginPath(); c.moveTo(140, 44 + tilt); c.lineTo(270, 40 - tilt * 0.4); c.stroke(); c.beginPath(); c.moveTo(370, 40 - tilt * 0.4); c.lineTo(500, 44 + tilt); c.stroke();
    // the grin
    c.strokeStyle = '#1b1d21'; c.lineWidth = 13;
    c.beginPath();
    if (mood === 'shock') { c.fillStyle = '#1b1d21'; c.ellipse(320, 258, 34, 30, 0, 0, 7); c.fill(); }
    else if (mood === 'happy') { c.arc(320, 200, 70, 0.2, Math.PI - 0.2); c.stroke(); }
    else { c.moveTo(240, 240); c.quadraticCurveTo(330, 290, 420, 222); c.stroke(); c.beginPath(); c.moveTo(414, 212); c.lineTo(432, 232); c.stroke(); }
    ftex.needsUpdate = true;
  };
  g.face();
  g.swirl = (t, k, pad = k) => { water.material.opacity = 0.75 * k; water.visible = k > 0.01; water.rotation.z = -t * 9; paddles.rotation.z = -t * 6 * pad; paddles.visible = pad > 0.01; };
  g.dims = { W, H, D, R, DY };
  g.parts = { body, glass, facePlane, drum };
  return shadows(g);
}

// ---- tin foil ----
// a crinkled sleeve on a radius profile [[y, r], ...] (units); .set(u) wraps it from the feet up to height u * top
export function foilSleeve(profile, o = {}) {
  const pts = [], n = 64, top = profile[profile.length - 1][0];
  for (let i = 0; i <= n; i++) {
    const y = top * i / n; let k = 0; while (k < profile.length - 2 && profile[k + 1][0] < y) k++;
    const [ya, ra] = profile[k], [yb, rb] = profile[k + 1], u = clamp((y - ya) / Math.max(1e-4, yb - ya));
    pts.push(new THREE.Vector2(lerp(ra, rb, u), y));
  }
  const geo = new THREE.LatheGeometry(pts, 72);
  const p = geo.attributes.position, nrm = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {   // crinkles: a few octaves of hashed bumps, radial
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    const qa = Math.floor(a * 9), qy = Math.floor(y * 2.4), c = (hash(qa * 13.1 + qy * 7.7) - 0.5) * 0.16 + (hash(Math.floor(a * 23) * 3.3 + Math.floor(y * 6) * 1.7) - 0.5) * 0.07;
    nrm.set(x / (r || 1), 0, z / (r || 1)); p.setXYZ(i, x + nrm.x * c, y, z + nrm.z * c);
  }
  geo.computeVertexNormals();
  const clip = new THREE.Plane(v3(0, -1, 0), 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#dfe3e8', metalness: 1, roughness: 0.22, flatShading: true, side: THREE.DoubleSide, clippingPlanes: [clip] }));
  m.castShadow = true; m.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  grp.set = (u) => { grp.updateMatrixWorld(true); const yw = grp.localToWorld(v3(0, top * u, 0)).y; clip.constant = yw; m.visible = u > 0.002; };
  grp.top = top; grp.mesh = m;
  return grp;
}
export function foilRoll() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.7, 24), std('#e7ebef', { metalness: 1, roughness: 0.25 })); tube.rotation.z = Math.PI / 2; g.add(tube);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), std('#b08a5a')); e.position.x = s * 0.86; e.rotation.y = s * Math.PI / 2; g.add(e); }
  return shadows(g);
}

// ---- cheese ----
let cheeseTex = null;
export function cheeseSlice(sz = 1.35) {
  if (!cheeseTex) cheeseTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#f9c93a'; c.fillRect(0, 0, w, h);
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,240,170,0.35)'); gr.addColorStop(1, 'rgba(220,150,20,0.25)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = 20 + hash(i * 3.1) * 216, y = 20 + hash(i * 5.7 + 1) * 216, r = 9 + hash(i + 9) * 16; c.fillStyle = '#d99a14'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#c4850c'; c.beginPath(); c.arc(x + 2, y + 2, r * 0.7, 0, 7); c.fill(); }
  });
  const m = new THREE.Mesh(new RoundedBoxGeometry(sz, 0.07, sz, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#ffffff', map: cheeseTex, roughness: 0.45, emissive: '#3a2600', emissiveIntensity: 0.15 }));
  m.castShadow = true; m.receiveShadow = true; return m;
}
// slots on a roof: raycast a grid from above onto `target` (an Object3D), keep hits whose normal faces `side` (a world vector)
export function roofSlots(target, { x0, x1, z0, z1, step = 1.3, side = v3(0, 0.5, 1), minDot = 0.25, yMin = 0 }) {
  const rc = new THREE.Raycaster(), out = [], sd = side.clone().normalize(); target.updateMatrixWorld(true);
  for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step * 0.9) {
    rc.set(v3(x, 400, z), v3(0, -1, 0)); const h = rc.intersectObject(target, true)[0];
    if (!h || !h.face || h.point.y < yMin) continue;
    const nm = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    if (nm.y < 0.3 || nm.dot(sd) < minDot) continue;
    out.push({ p: h.point.clone(), n: nm });
  }
  return out;
}

// ---- the roller coaster ----
// a closed centreline in its own frame (x along, y up, z lateral), with one loop; .at(u) gives position + orientation
export function coaster(o = {}) {
  const L = o.scale ?? 1;
  const C = [[-60, 6, 0], [-40, 6, 0], [-22, 18, 0], [-12, 22, 0], [-2, 16, 0], [8, 3, 0], [20, 3, 0], [30, 9, 0.6], [32, 22, 2.2], [24, 28, 3.4], [16, 22, 4.6], [18, 9, 5.8], [30, 3, 6.4], [46, 3, 6.4], [60, 10, 5], [64, 14, 2], [58, 10, -2], [40, 6, -3], [10, 6, -3], [-30, 6, -3], [-62, 6, -2]]
    .map(([x, y, z]) => v3(x * L, y * L, z * L));
  const curve = new THREE.CatmullRomCurve3(C, true, 'centripetal', 0.5);
  const N = 900, frames = [];
  // rotation-minimising frames (parallel transport) from "up" at the start: the loop turns the rails over by itself
  let lat = null;
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u);
    if (!lat) lat = new THREE.Vector3().crossVectors(tg, v3(0, 1, 0)).normalize();
    else { const q = new THREE.Quaternion().setFromUnitVectors(frames[i - 1].tg, tg); lat = lat.clone().applyQuaternion(q); lat.addScaledVector(tg, -lat.dot(tg)).normalize(); }
    const up = new THREE.Vector3().crossVectors(lat, tg).normalize();
    frames.push({ p, tg, up, lat });
  }
  const at = (u) => { const f = frames[Math.round(((u % 1) + 1) % 1 * N)]; const m = new THREE.Matrix4().makeBasis(f.tg, f.up, f.lat); return { p: f.p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(m), up: f.up.clone(), tg: f.tg.clone(), lat: f.lat.clone() }; };
  const g = new THREE.Group(); g.name = 'coaster';
  const railM = std('#e03a2e', { metalness: 0.35, roughness: 0.35 }), spineM = std('#c42c22', { metalness: 0.3, roughness: 0.4 }), white = std('#f2f2ee', { roughness: 0.45 }), tieM = std('#3b3f45', { roughness: 0.6 });
  const W = 1.25 * L;
  const railCurve = (off, down) => new THREE.CatmullRomCurve3(frames.filter((_, i) => i % 3 === 0).map((f) => f.p.clone().addScaledVector(f.lat, off).addScaledVector(f.up, -down)), true);
  for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve(s * W, 0.1 * L), 900, 0.2 * L, 8, true), railM));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve(0, 0.9 * L), 900, 0.42 * L, 10, true), spineM));
  const nT = 300, ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35 * L, 0.18 * L, 2.9 * L), tieM, nT), M = new THREE.Matrix4();
  for (let i = 0; i < nT; i++) { const f = at(i / nT); M.compose(f.p.clone().addScaledVector(f.up, -0.3 * L), f.q, v3(1, 1, 1)); ties.setMatrixAt(i, M); }
  g.add(ties);
  // supports: white columns from the ground to the spine, where the track runs upright and isn't in the loop
  const cols = [];
  for (let i = 0; i < 70; i++) { const f = frames[Math.floor(i / 70 * N)]; if (f.up.y < 0.85 || f.p.y < 2.5 * L) continue; cols.push(f.p.clone().addScaledVector(f.up, -1.2 * L)); }
  const col = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32 * L, 0.42 * L, 1, 10), white, cols.length);
  cols.forEach((p, i) => { M.compose(v3(p.x, p.y / 2, p.z), new THREE.Quaternion(), v3(1, p.y, 1)); col.setMatrixAt(i, M); });
  g.add(col);
  g.at = at; g.curve = curve;
  return shadows(g);
}
// a coaster car for two: length along +x, seats at .seats[0..1] (local points where a hip sits), a lap bar
export function coasterCar(o = {}) {
  const g = new THREE.Group(), red = std(o.color ?? '#2f7de0', { metalness: 0.3, roughness: 0.3 }), dark = std('#22262b', { roughness: 0.6 }), chrome = std('#e5e9ee', { metalness: 1, roughness: 0.2 });
  const tub = new THREE.Mesh(new RoundedBoxGeometry(5.2, 1.6, 3.2, 4, 0.45), red); tub.position.y = 1.2; g.add(tub);
  const nose = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.2, 3.0, 4, 0.5), red); nose.position.set(3.0, 1.0, 0); nose.rotation.z = -0.25; g.add(nose);
  for (const sx of [-1.2, 1.1]) { const seat = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.4, 2.7, 3, 0.15), dark); seat.position.set(sx, 1.75, 0); g.add(seat); const backr = new THREE.Mesh(new RoundedBoxGeometry(0.35, 1.5, 2.7, 3, 0.15), dark); backr.position.set(sx - 0.75, 2.4, 0); g.add(backr); }
  const bar = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 8, 24, Math.PI), chrome); bar.rotation.set(0, Math.PI / 2, 0); bar.position.set(0.2, 2.5, 0); g.add(bar);
  for (const wx of [-1.9, 1.9]) for (const wz of [-1.25, 1.25]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16), dark); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.25, wz); g.add(w); }
  g.seats = [v3(-1.2, 1.95, 0), v3(1.1, 1.95, 0)];
  return shadows(g);
}

// ---- small props ----
export function storybook() {
  const g = new THREE.Group();
  const page = (flip) => canvasTex(512, 400, (c, w, h) => {
    c.fillStyle = '#fbf3df'; c.fillRect(0, 0, w, h);
    if (!flip) { c.fillStyle = '#1d2a6b'; c.fillRect(30, 30, w - 60, h - 60); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(w * 0.62, h * 0.38, 70, 0, 7); c.fill(); c.fillStyle = '#1d2a6b'; c.beginPath(); c.arc(w * 0.68, h * 0.33, 62, 0, 7); c.fill();
      c.fillStyle = '#fff6c0'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(50 + hash(i) * 400, 50 + hash(i + 4) * 160, 4 + hash(i + 2) * 4, 0, 7); c.fill(); }
      c.fillStyle = '#f4f4f4'; c.beginPath(); c.ellipse(170, 300, 70, 44, 0, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(240, 288, 20, 0, 7); c.fill(); }
    else { c.fillStyle = '#9fd18a'; c.fillRect(30, 30, w - 60, h - 60); c.fillStyle = '#7a4a2a'; c.fillRect(60, 120, 120, 160); c.fillStyle = '#c63d3d'; c.beginPath(); c.moveTo(40, 130); c.lineTo(120, 60); c.lineTo(200, 130); c.fill();
      c.fillStyle = '#333'; c.font = '28px serif'; c.fillText('Once upon a time...', 220, 330); }
  });
  const cover = std('#2a58c9', { roughness: 0.5 });
  for (const s of [-1, 1]) {
    const half = new THREE.Group(); half.rotation.z = s * 0.22; g.add(half);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 1.7), cover); board.position.x = s * 0.64; half.add(board);
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.62), new THREE.MeshStandardMaterial({ map: page(s > 0), roughness: 0.8, emissive: '#ffd9a0', emissiveIntensity: 0.0 }));
    pg.rotation.x = -Math.PI / 2; pg.position.set(s * 0.62, 0.05, 0); half.add(pg); g.userData[s > 0 ? 'pageR' : 'pageL'] = pg;
  }
  g.glow = (k) => { for (const k2 of ['pageR', 'pageL']) g.userData[k2].material.emissiveIntensity = k; };
  return shadows(g);
}
export function nightcap() {
  const g = new THREE.Group(), blue = std('#5d84e8', { roughness: 0.85 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.16, 10, 32), std('#f2f4fa', { roughness: 0.9 })); band.rotation.x = Math.PI / 2; g.add(band);
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(0.72 * (1 - u) + 0.05, u * 1.7)); }
  const cone = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), blue); cone.position.y = 0.05; cone.rotation.z = -0.5; cone.position.x = 0.2; g.add(cone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), std('#ffffff', { roughness: 0.95 })); pom.position.set(1.05, 1.45, 0); g.add(pom);
  return shadows(g);
}
export function libertyProps(verd = '#5fae9a') {
  const m = std(verd, { roughness: 0.55, metalness: 0.15 });
  const crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.32, 24, 1, true), m); band.material.side = THREE.DoubleSide; crown.add(band);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42, sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.2, 8), m); sp.position.set(Math.cos(a) * 0.82, 0.55, Math.sin(a) * 0.82); sp.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); crown.add(sp); }
  const torch = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.6, 12), m); handle.position.y = 0.8; torch.add(handle);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.24, 0.55, 16), m); cup.position.y = 1.8; torch.add(cup);
  const flameM = new THREE.MeshStandardMaterial({ color: '#ffd36a', emissive: '#ffb02e', emissiveIntensity: 2.2, roughness: 0.4 });
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 16), flameM); fl.position.y = 2.5; torch.add(fl); torch.userData.flame = fl;
  const tablet = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.5, 0.22, 2, 0.05), m);
  return { crown: shadows(crown), torch: shadows(torch), tablet: shadows(new THREE.Group().add(tablet)), mat: m };
}
// a seamless studio backdrop: floor + a curved cove + wall, along x; colour, width, depth, height, cove radius
export function cyc({ color = '#7fc4c8', w = 160, d = 60, h = 80, r = 14 } = {}) {
  const sh = new THREE.Shape(); sh.moveTo(d, 0); sh.lineTo(r, 0); sh.absarc(r, r, r, -Math.PI / 2, -Math.PI, true); sh.lineTo(0, h); sh.lineTo(-0.4, h); sh.lineTo(-0.4, r); sh.absarc(r, r, r + 0.4, -Math.PI, -Math.PI / 2, false); sh.lineTo(d, -0.4); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 24 });
  geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0);   // profile in (z, y), extruded along x
  const m = new THREE.Mesh(geo, std(color, { roughness: 0.9 })); m.receiveShadow = true; return m;
}
// soap bubbles: instanced spheres, iridescent; .set(list) with [{ p, r }]
export function bubbles(n = 160) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.32, roughness: 0.02, metalness: 0, iridescence: 1, iridescenceIOR: 1.3, iridescenceThicknessRange: [180, 620], clearcoat: 1, depthWrite: false });
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), mat, n); im.frustumCulled = false; im.userData.noAO = true;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  im.set = (list) => { for (let i = 0; i < n; i++) { const b = list[i]; if (b) M.compose(b.p, q, v3(b.r, b.r, b.r)); else M.makeScale(0, 0, 0); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; };
  im.set([]);
  return im;
}

// ---- a Polyfork kit's composed place, from its LAYOUT.json (metres) at scale S ----
// o.skip: part keys to leave out; o.keep: keys returned separately (in place.items[key] = [Object3D...]) so they can move
export async function loadKitPlace(base, o = {}) {
  const layout = await (await fetch(base + 'LAYOUT.json')).json();
  const skip = new Set(o.skip || []), loader = new GLTFLoader(), cache = new Map();
  const rows = layout.filter((r) => r.part && !r.part.startsWith('_') && !skip.has(r.part));
  const keys = [...new Set(rows.map((r) => r.part))];
  await Promise.all(keys.map(async (k) => { try { const g = await loader.loadAsync(base + k + '.glb'); g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); cache.set(k, g.scene); } catch (e) { console.warn('kit part missing', k); } }));
  const group = new THREE.Group(); group.scale.setScalar(S); group.name = 'kitplace';
  const items = {};
  for (const r of rows) {
    const src = cache.get(r.part); if (!src) continue;
    const m = src.clone(true); m.position.set(r.x, r.y || 0, r.z); m.rotation.set(THREE.MathUtils.degToRad(r.rx || 0), THREE.MathUtils.degToRad(r.ry || 0), THREE.MathUtils.degToRad(r.rz || 0));
    if (r.s) m.scale.setScalar(r.s);
    m.userData.part = r.part; group.add(m); (items[r.part] ||= []).push(m);
  }
  return { group, items, rows };
}
