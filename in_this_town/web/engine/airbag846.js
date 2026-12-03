// ep846 INV-046 "How You Invented the Car Airbag": the coupe (Sketchfab "Nissan 350Z" by Blue3D, CC BY: doors split per side and
// hinged, the windows tinted see-through, a cabin built in code), the airbag (a folded nylon cushion that inflates to a ball, wrinkles,
// vent holes; the same mesh as the 6 m mega-bag), and the small props (pillow, duct tape, propellant sack, wire shopping cart, soda cup,
// crash helmet, goggles, clipboard, foam barrier, the x-ray steering column with its ball-in-tube sensor).
// Units: metres in the arguments, scene units (S per metre) in the meshes. Everything a pure function of the values given.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, smooth } from './core.js';
import { S, hash, canvasTex } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const box = (w, h, d, mat, r = 0) => sh(new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w * S, h * S, d * S, 3, r * S) : new THREE.BoxGeometry(w * S, h * S, d * S), mat));

// ------------------------------------------------------------------ the coupe
let _coupeSrc = null;
export async function loadCoupeSrc() { if (!_coupeSrc) _coupeSrc = await new GLTFLoader().loadAsync('/web/assets/models/sf846_350z/model.glb'); return _coupeSrc; }

// a coupe facing +Z, wheels on y = 0, centred on x and z; paint colour; returns handles for doors, cabin points, wheels
export function coupe(paint = '#d8261e', { interior = '#2a2a30', seat = '#3a3a44', sticker = null, scale = 1 } = {}) {
  const src = _coupeSrc.scene.clone(true);
  const paintM = new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#1c2630', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.3, depthWrite: false, clearcoat: 1 });
  let doorMesh = null, dummy = null, frontB = null, handles = null;
  src.traverse((o) => { if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const mn = o.material?.name || '';
    if (mn === 'black_paint') o.material = paintM;
    else if (mn === 'windows') { o.material = glassM; o.castShadow = false; o.renderOrder = 5; }
    else if (mn === 'dummy') { o.visible = false; if (o.name === 'Object_36') dummy = o; }   // black blockout shells (interior, window backing)
    else if (o.material) { o.material = o.material.clone(); if (o.material.metalness > 0.5 && mn !== 'chrome' && mn !== 'mirror') o.material.metalness = 0.5; }
    if (o.name === 'Object_8') doorMesh = o; if (o.name === 'Object_10') frontB = o; if (o.name === 'Object_30') handles = o; });
  if (dummy) dummy.visible = false;
  // orient: measure the native box and the front bumper's side
  const holder = new THREE.Group(); holder.add(src); holder.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(src), c0 = bb.getCenter(v3()), fb = new THREE.Box3().setFromObject(frontB).getCenter(v3());
  const fwd = fb.clone().sub(c0); fwd.y = 0; const yaw = Math.atan2(fwd.x, fwd.z);   // rotate so the front is +Z
  src.rotation.y = -yaw; holder.updateMatrixWorld(true);
  const bb2 = new THREE.Box3().setFromObject(src), c2 = bb2.getCenter(v3());
  src.position.set(-c2.x, -bb2.min.y, -c2.z); holder.updateMatrixWorld(true);
  const k = S * scale; holder.scale.setScalar(k); const root = new THREE.Group(); root.add(holder); root.updateMatrixWorld(true);
  const dims = new THREE.Box3().setFromObject(holder); const L = (dims.max.z - dims.min.z) / S, Wd = (dims.max.x - dims.min.x) / S, H = (dims.max.y - dims.min.y) / S;
  // split the door mesh (and the handles) per side into two hinged doors; the hinge is the door's front edge
  const doors = [];
  const splitInto = (mesh, sign) => { // a copy of mesh keeping triangles whose centroid x (in root space) has the sign
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const pos = g.attributes.position, m = mesh.matrixWorld, inv = root.matrixWorld.clone().invert(), keep = [];
    const a = v3(), b = v3(), c = v3();
    for (let i = 0; i < pos.count; i += 3) { a.fromBufferAttribute(pos, i).applyMatrix4(m).applyMatrix4(inv); b.fromBufferAttribute(pos, i + 1).applyMatrix4(m).applyMatrix4(inv); c.fromBufferAttribute(pos, i + 2).applyMatrix4(m).applyMatrix4(inv);
      if (Math.sign(a.x + b.x + c.x) === sign) keep.push(i, i + 1, i + 2); }
    const ng = new THREE.BufferGeometry(); for (const [n, at] of Object.entries(g.attributes)) { const arr = new at.array.constructor(keep.length * at.itemSize); keep.forEach((vi, j) => { for (let q = 0; q < at.itemSize; q++) arr[j * at.itemSize + q] = at.array[vi * at.itemSize + q]; }); ng.setAttribute(n, new THREE.BufferAttribute(arr, at.itemSize, at.normalized)); }
    ng.computeBoundingBox(); const mm = new THREE.Mesh(ng, mesh.material); mm.castShadow = true; mm.receiveShadow = true; return mm; };
  for (const sign of [1, -1]) {   // +1 = the car's left (+x when the front is +Z): the driver's side
    const parts = [doorMesh, handles].filter(Boolean).map((ms) => { const p = splitInto(ms, sign); p.matrixAutoUpdate = false; p.matrix.copy(root.matrixWorld.clone().invert().multiply(ms.matrixWorld)); return p; });
    const box3 = new THREE.Box3(); parts.forEach((p) => { p.updateMatrixWorld(true); const b = p.geometry.boundingBox.clone().applyMatrix4(p.matrix); box3.union(b); });
    const hinge = new THREE.Group(); hinge.position.set(sign > 0 ? box3.max.x : box3.min.x, 0, box3.max.z);   // the front outer edge
    const inner = new THREE.Group(); inner.position.copy(hinge.position).negate(); hinge.add(inner); parts.forEach((p) => inner.add(p));
    root.add(hinge); doors.push({ hinge, box: box3, sign, home: hinge.position.clone(), parts });
  }
  doorMesh.visible = false; if (handles) handles.visible = false;
  // the cabin: floor, two bucket seats, the dash, the steering column and wheel (driver on +x)
  const cab = new THREE.Group(); root.add(cab);
  const inM = std(interior, { roughness: 0.8 }), seatM = std(seat, { roughness: 0.85 }), wheelM = std('#151518', { roughness: 0.45 });
  const zMid = (dims.max.z + dims.min.z) / 2 / S;
  const floorY = 0.22, seatZ = zMid - 0.25, dx = Wd * 0.21;
  { const f = box(Wd * 0.86, 0.04, L * 0.42, inM); f.position.set(0, floorY * S, zMid * S); cab.add(f);
    const tunnel = box(0.22, 0.2, L * 0.36, inM, 0.04); tunnel.position.set(0, (floorY + 0.1) * S, zMid * S); cab.add(tunnel); }
  const seats = [];
  for (const sx of [1, -1]) { const g = new THREE.Group(); g.position.set(sx * dx * S, 0, seatZ * S); cab.add(g);
    const cu = box(0.5, 0.12, 0.5, seatM, 0.05); cu.position.set(0, (floorY + 0.16) * S, 0.02 * S); g.add(cu);
    const bk = box(0.5, 0.62, 0.12, seatM, 0.05); bk.position.set(0, (floorY + 0.5) * S, -0.27 * S); bk.rotation.x = -0.22; g.add(bk);
    const hr = box(0.26, 0.17, 0.1, seatM, 0.04); hr.position.set(0, (floorY + 0.9) * S, -0.36 * S); hr.rotation.x = -0.22; g.add(hr);
    for (const s2 of [1, -1]) { const bol = box(0.07, 0.5, 0.14, seatM, 0.03); bol.position.set(s2 * 0.24 * S, (floorY + 0.47) * S, -0.25 * S); bol.rotation.x = -0.22; g.add(bol); }
    seats.push(g); }
  const dashZ = seatZ + 0.95;
  { const d = box(Wd * 0.86, 0.22, 0.42, inM, 0.06); d.position.set(0, (floorY + 0.5) * S, (dashZ + 0.06) * S); cab.add(d);
    const hood = box(0.36, 0.06, 0.18, inM, 0.03); hood.position.set(dx * S, (floorY + 0.64) * S, (dashZ - 0.04) * S); cab.add(hood); }
  // the steering column: from the dash toward the driver's chest, tilted ~24 deg
  const col = new THREE.Group(); col.position.set(dx * S, (floorY + 0.72) * S, (dashZ - 0.18) * S); col.rotation.x = -0.42; cab.add(col);
  const colMesh = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035 * S, 0.045 * S, 0.32 * S, 16), wheelM)); colMesh.rotation.x = Math.PI / 2; colMesh.position.z = -0.02 * S; col.add(colMesh);
  const wheel = new THREE.Group(); wheel.position.z = -0.16 * S; col.add(wheel);   // the wheel's plane faces the driver (-z local)
  { const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(0.18 * S, 0.018 * S, 12, 48), wheelM)); wheel.add(rim);
    for (const a of [0, 2.2, -2.2]) { const sp = box(0.16, 0.03, 0.02, wheelM); sp.position.set(Math.sin(a + Math.PI / 2) * 0.08 * S, Math.cos(a + Math.PI / 2) * 0.08 * S, 0); sp.rotation.z = -a; wheel.add(sp); }
    const hub = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.075 * S, 0.08 * S, 0.06 * S, 24), std('#202024', { roughness: 0.5 }))); hub.rotation.x = Math.PI / 2; hub.position.z = -0.02 * S; wheel.add(hub);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.03 * S, 20), std('#c0c4cc', { metalness: 0.8, roughness: 0.3 })); logo.position.z = -0.051 * S; logo.rotation.y = Math.PI; wheel.add(logo); }
  // a TOY FAN TV bumper sticker on the boot
  if (sticker) { const tex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff3399'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#ffffff'; c.font = '900 78px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sticker, w / 2, h / 2 + 4); });
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.105 * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); st.position.set(-0.3 * S, 0.5 * S, (dims.min.z / S + 0.035) * S); st.rotation.y = Math.PI; root.add(st); }
  // wheels: the four Cube.00x groups; spin them about their own centre
  const wheels = []; src.traverse((o) => { if (/^Cube\.00[1-4]/.test(o.name)) wheels.push(o); });
  root.updateMatrixWorld(true);
  const out = { root, paintM, glassM, doors, seats, col, wheel, cab, L, W: Wd, H, floorY, seatZ, dashZ, dx,
    // the driver's hip point, the hub centre, in root space (units)
    hub: () => { root.updateMatrixWorld(true); return root.worldToLocal(wheel.localToWorld(v3(0, 0, -0.05 * S))); },
    hubW: () => { root.updateMatrixWorld(true); return wheel.localToWorld(v3(0, 0, -0.05 * S)); },
    rimW: (a) => { root.updateMatrixWorld(true); return wheel.localToWorld(v3(Math.cos(a) * 0.18 * S, Math.sin(a) * 0.18 * S, 0)); },
    seatW: (side = 1) => { root.updateMatrixWorld(true); return seats[side > 0 ? 0 : 1].localToWorld(v3(0, (floorY + 0.22) * S, 0.0)); },
    resetDoors() { for (const d of doors) { d.hinge.position.copy(d.home); d.hinge.rotation.set(0, 0, 0); d.hinge.visible = true; if (d.hinge.parent !== root) root.add(d.hinge); } },
    // a door flying free (world transform), t seconds after the blast
    doorFly(d, p, q) { d.hinge.position.copy(p); d.hinge.quaternion.copy(q); },
  };
  return out;
}

// ------------------------------------------------------------------ the airbag
// a nylon cushion: k = 0 folded flat into the hub, 1 = full ball; sag (0..1) deflates it into a wrinkled pillow;
// vents shows two dark vent holes on the back; the seams are drawn on the texture
const nylonTex = () => canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(120,120,130,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo((i / 8) * w, 0); c.lineTo((i / 8) * w, h); c.strokeStyle = 'rgba(150,150,160,0.18)'; c.lineWidth = 2; c.stroke(); }
  for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(0,0,0,${0.02 * hash(i)})`; c.fillRect(hash(i * 2) * w, hash(i * 3) * h, 2, 2); } });
export function airbag(r = 0.32) {
  const geo = new THREE.SphereGeometry(r * S, 64, 40); const base = geo.attributes.position.array.slice(); const nrm = geo.attributes.normal.array.slice();
  const mat = new THREE.MeshPhysicalMaterial({ map: nylonTex(), color: '#ffffff', roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5 });
  const m = sh(new THREE.Mesh(geo, mat)); const g = new THREE.Group(); g.add(m); g.userData.r = r;
  // vent holes: dark discs on the back (local -z is the back, toward the dash)
  const vents = []; for (const s of [1, -1]) { const v = new THREE.Mesh(new THREE.CircleGeometry(0.035 * S * (r / 0.32), 20), new THREE.MeshBasicMaterial({ color: '#1a1a1e', polygonOffset: true, polygonOffsetFactor: -2 })); v.visible = false; g.add(v); vents.push({ v, s }); }
  const pos = geo.attributes.position;
  // set(k, sag, dent): k inflation, sag deflation, dent {dir (local unit vector), depth (0..1 of r), rad (0..1)} a face pushed in
  g.set = (k, sag = 0, dent = null, seed = 1) => {
    const kk = clamp(k), sa = clamp(sag);
    const flat = 1 - kk;   // folded: squashed flat along z into a disc with pleats
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], nx = nrm[i * 3], ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2];
      const th = Math.atan2(ny, nx), ph = Math.acos(clamp(nz, -1, 1));
      const wr = 0.06 * (flat * 0.8 + sa * 1.4) * (Math.sin(th * 9 + seed + ph * 3) * Math.sin(ph * 7 + seed * 2.3) + 0.5 * Math.sin(th * 17 - ph * 11 + seed));
      let sx = (0.35 + 0.65 * kk) * (1 + wr), sy = (0.35 + 0.65 * kk) * (1 + wr), sz = (0.12 + 0.88 * kk) * (1 + wr);
      // deflating: the top sags, the bottom spreads
      sy *= 1 - 0.45 * sa * (ny > 0 ? 1 : 0.4); sx *= 1 + 0.18 * sa; sz *= 1 - 0.25 * sa;
      let px = x * sx, py = y * sy - (ny > 0 ? 0.0 : 0) , pz = z * sz;
      if (dent) { const d = nx * dent.dir.x + ny * dent.dir.y + nz * dent.dir.z, w = smooth(1 - (dent.rad ?? 0.5), 1, d); const push = dent.depth * r * S * w; px -= dent.dir.x * push; py -= dent.dir.y * push; pz -= dent.dir.z * push; }
      pos.array[i * 3] = px; pos.array[i * 3 + 1] = py; pos.array[i * 3 + 2] = pz;
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    for (const { v, s } of vents) { v.position.set(s * 0.12 * r * S * (0.35 + 0.65 * kk), 0.1 * r * S * (0.35 + 0.65 * kk), -(0.12 + 0.88 * kk) * r * S * 0.985 * (1 - 0.25 * sa)); v.rotation.y = Math.PI + s * 0.35; }
  };
  g.showVents = (on) => vents.forEach(({ v }) => { v.visible = on; });
  g.mat = mat; g.set(1); return g;
}

// ------------------------------------------------------------------ small props
export function pillow(w = 0.42, h = 0.12, d = 0.3) {
  const g = new THREE.Group(); const tex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#ffd3e4'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(hash(i) * W, hash(i + 1) * H, 6 + 6 * hash(i + 2), 0, 7); c.fill(); } });
  const m = sh(new THREE.Mesh(new RoundedBoxGeometry(w * S, h * S, d * S, 5, Math.min(h, d) * 0.48 * S), std('#ffffff', { map: tex, roughness: 0.95 }))); g.add(m);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, h * 1.05 * S, d * 1.04 * S), std('#9aa0a8', { roughness: 0.4, metalness: 0.2 })); g.add(tape); tape.castShadow = true;
  const tape2 = tape.clone(); tape.position.x = -0.12 * S; tape2.position.x = 0.12 * S; g.add(tape2);
  g.squash = (k) => { g.scale.set(1 + 0.25 * k, 1, 1 - 0.75 * k); };
  return g;
}
export function cup(h = 0.18) {
  const g = new THREE.Group(); const r0 = h * 0.28, r1 = h * 0.36;
  const tex = canvasTex(256, 128, (c, w, hh) => { c.fillStyle = '#e8262f'; c.fillRect(0, 0, w, hh); c.fillStyle = '#ffffff'; c.fillRect(0, hh * 0.38, w, hh * 0.24); c.fillStyle = '#ffcc00'; c.beginPath(); c.arc(w * 0.25, hh * 0.5, hh * 0.2, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.75, hh * 0.5, hh * 0.2, 0, 7); c.fill(); });
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(r1 * S, r0 * S, h * S, 28, 1, true), std('#ffffff', { map: tex, roughness: 0.5, side: THREE.DoubleSide }))); body.position.y = h / 2 * S; g.add(body);
  const lid = sh(new THREE.Mesh(new THREE.CylinderGeometry(r1 * 1.04 * S, r1 * 1.04 * S, 0.012 * S, 28), std('#f5f5f5', { roughness: 0.3 }))); lid.position.y = h * S; g.add(lid);
  const straw = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.006 * S, 0.006 * S, h * 0.7 * S, 10), std('#ff3399', { roughness: 0.4 }))); straw.position.set(0.01 * S, (h + 0.2 * h) * S, 0); straw.rotation.z = 0.15; g.add(straw);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r0 * S, 24), std('#e8262f')); bot.rotation.x = Math.PI / 2; bot.position.y = 0.001 * S; g.add(bot);
  return g;
}
export function helmet(r = 0.16) {
  const g = new THREE.Group(); const shell = sh(new THREE.Mesh(new THREE.SphereGeometry(r * S, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshPhysicalMaterial({ color: '#ffd21f', roughness: 0.25, clearcoat: 1 }))); g.add(shell);
  const stripe = sh(new THREE.Mesh(new THREE.SphereGeometry(r * 1.012 * S, 32, 16, -0.25, 0.5, 0, Math.PI * 0.56), std('#111111', { roughness: 0.3 }))); stripe.rotation.y = 0; g.add(stripe);
  const visor = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02 * S, r * 1.02 * S, r * 0.25 * S, 32, 1, true, -0.9, 1.8), new THREE.MeshPhysicalMaterial({ color: '#202a3a', roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide }))); visor.position.y = r * 0.1 * S; g.add(visor);
  return g;
}
export function goggles(w = 0.3) {
  const g = new THREE.Group(); const strap = sh(new THREE.Mesh(new THREE.TorusGeometry(w * 0.55 * S, 0.012 * S, 6, 40), std('#1d1d22')));
  strap.rotation.x = Math.PI / 2; g.add(strap);
  for (const s of [1, -1]) { const lens = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.055 * S, 0.06 * S, 0.04 * S, 24), new THREE.MeshPhysicalMaterial({ color: '#7fdcff', roughness: 0.05, metalness: 0.2, clearcoat: 1 }))); lens.rotation.x = Math.PI / 2; lens.position.set(s * 0.07 * S, 0, w * 0.55 * S); g.add(lens);
    const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(0.06 * S, 0.012 * S, 8, 24), std('#ff7a1a'))); rim.position.set(s * 0.07 * S, 0, w * 0.55 * S + 0.02 * S); g.add(rim); }
  return g;
}
export function clipboard() {
  const g = new THREE.Group(); const b = box(0.24, 0.32, 0.012, std('#8b5a2b', { roughness: 0.7 })); g.add(b);
  const tex = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#fbfbf7'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = 'bold 26px sans-serif'; c.fillText('CRASH TEST', 20, 46); c.fillStyle = '#9aa'; for (let i = 0; i < 9; i++) c.fillRect(20, 80 + i * 24, 150 + 50 * hash(i), 6); c.strokeStyle = '#e0242f'; c.lineWidth = 6; c.beginPath(); c.moveTo(150, 260); c.lineTo(175, 290); c.lineTo(230, 230); c.stroke(); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * S, 0.26 * S), std('#ffffff', { map: tex, roughness: 0.9 })); p.position.set(0, -0.015 * S, 0.0065 * S); g.add(p);
  const clip = box(0.1, 0.035, 0.02, std('#c8ccd2', { metalness: 0.9, roughness: 0.3 })); clip.position.set(0, 0.15 * S, 0.008 * S); g.add(clip);
  return g;
}
export function tapeRoll() { const g = new THREE.Group(); const t = sh(new THREE.Mesh(new THREE.TorusGeometry(0.05 * S, 0.022 * S, 10, 28), std('#9aa0a8', { roughness: 0.4, metalness: 0.25 }))); g.add(t); return g; }
// the propellant sack: "QUARRY PROPELLANT 40 LB"
export function sack() {
  const tex = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#d9c7a0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0242f'; c.fillRect(0, 40, w, 120); c.fillStyle = '#fff'; c.font = '900 40px sans-serif'; c.textAlign = 'center'; c.fillText('QUARRY', w / 2, 92); c.font = '900 30px sans-serif'; c.fillText('PROPELLANT', w / 2, 136);
    c.fillStyle = '#1b1b1b'; c.font = '900 64px sans-serif'; c.fillText('40 LB', w / 2, 230); c.fillStyle = '#ffcc00'; c.beginPath(); c.moveTo(w / 2, 250); c.lineTo(w / 2 + 34, 310); c.lineTo(w / 2 - 34, 310); c.fill(); c.fillStyle = '#1b1b1b'; c.font = '900 40px sans-serif'; c.fillText('!', w / 2, 304); });
  const g = new THREE.Group(); const m = sh(new THREE.Mesh(new RoundedBoxGeometry(0.34 * S, 0.46 * S, 0.16 * S, 4, 0.06 * S), std('#ffffff', { map: tex, roughness: 0.95 }))); g.add(m);
  return g;
}
// a wire supermarket trolley (front +z), the handle at the back
export function cart(sc = 1) {
  const g = new THREE.Group(), wire = std('#c9ced6', { metalness: 0.85, roughness: 0.3 }), red = std('#e0242f', { roughness: 0.4 });
  const rod = (a, b, r = 0.008) => { const d = b.clone().sub(a), m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * S, r * S, d.length() * S, 6), wire)); m.position.copy(a.clone().add(b).multiplyScalar(0.5 * S)); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); g.add(m); return m; };
  const y0 = 0.42, y1 = 0.92, wB = 0.5, wF = 0.42, z0 = -0.35, z1 = 0.45;
  const P = (x, y, z) => v3(x, y, z);
  for (let i = 0; i <= 8; i++) { const u = i / 8, z = z0 + (z1 - z0) * u, w = wB + (wF - wB) * u; rod(P(-w / 2, y0, z), P(-w / 2, y1, z)); rod(P(w / 2, y0, z), P(w / 2, y1, z)); rod(P(-w / 2, y0, z), P(w / 2, y0, z)); }
  for (let j = 0; j <= 5; j++) { const y = y0 + (y1 - y0) * j / 5; rod(P(-wB / 2, y, z0), P(-wF / 2, y, z1)); rod(P(wB / 2, y, z0), P(wF / 2, y, z1)); }
  for (let j = 0; j <= 5; j++) { const y = y0 + (y1 - y0) * j / 5; rod(P(-wF / 2, y, z1), P(wF / 2, y, z1)); rod(P(-wB / 2, y, z0), P(wB / 2, y, z0)); }
  rod(P(-wB / 2, y1 + 0.08, z0 - 0.12), P(wB / 2, y1 + 0.08, z0 - 0.12), 0.016).material = red;
  for (const s of [1, -1]) { rod(P(s * wB / 2, y1, z0), P(s * wB / 2, y1 + 0.08, z0 - 0.12), 0.012); rod(P(s * wB / 2, y0, z0), P(s * 0.22, 0.08, z0 + 0.05), 0.012); rod(P(s * wF / 2, y0, z1), P(s * 0.2, 0.08, z1 - 0.03), 0.012); }
  rod(P(-0.22, 0.1, z0 + 0.05), P(-0.2, 0.1, z1 - 0.03), 0.012); rod(P(0.22, 0.1, z0 + 0.05), P(0.2, 0.1, z1 - 0.03), 0.012);
  for (const [x, z] of [[-0.22, z0 + 0.05], [0.22, z0 + 0.05], [-0.2, z1 - 0.03], [0.2, z1 - 0.03]]) { const wh = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.05 * S, 0.05 * S, 0.03 * S, 16), std('#222'))); wh.rotation.z = Math.PI / 2; wh.position.set(x * S, 0.05 * S, z * S); g.add(wh); }
  g.scale.setScalar(sc); g.userData.handle = v3(0, y1 + 0.08, z0 - 0.12); g.userData.front = z1; return g;
}
// the foam crash barrier: a stack of striped foam blocks (w across)
export function foamBarrier(w = 3) {
  const g = new THREE.Group(); const tex = canvasTex(256, 128, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffd21f' : '#1b1b1b'; c.beginPath(); c.moveTo(i * 40 - 20, 0); c.lineTo(i * 40 + 20, 0); c.lineTo(i * 40 - 20 + 0, H); c.lineTo(i * 40 - 60, H); c.fill(); } });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(w / 0.9, 1);
  for (let r = 0; r < 2; r++) { const b = box(w, 0.45, 0.8, std('#ffffff', { map: tex, roughness: 0.95 }), 0.08); b.position.set(0, (0.225 + r * 0.46) * S, 0); g.add(b); }
  const top = box(w * 0.7, 0.4, 0.7, std('#e8e8e2', { roughness: 0.95 }), 0.08); top.position.set(0, 1.12 * S, 0); g.add(top);
  return g;
}

// ------------------------------------------------------------------ the x-ray cutaway: a glowing steering column with the sensor and inflator
const glowM = (c, o = 0.35) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
export function xray() {
  const g = new THREE.Group(); g.userData.noAO = true;
  const edge = (geo, c, o = 0.9) => new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o }));
  // the wheel (rim + spokes) and the column, in cyan line + glow
  const rimG = new THREE.TorusGeometry(0.36 * S, 0.03 * S, 10, 64); const rim = new THREE.Mesh(rimG, glowM('#1ab2ff', 0.28)); g.add(rim, edge(rimG, '#7fd8ff', 0.5));
  const hubG = new THREE.CylinderGeometry(0.16 * S, 0.17 * S, 0.12 * S, 32); const hub = new THREE.Mesh(hubG, glowM('#1ab2ff', 0.18)); hub.rotation.x = Math.PI / 2; const he = edge(hubG, '#9fe6ff', 0.6); he.rotation.x = Math.PI / 2; g.add(hub, he);
  const colG = new THREE.CylinderGeometry(0.06 * S, 0.08 * S, 0.9 * S, 20); const colm = new THREE.Mesh(colG, glowM('#1ab2ff', 0.14)); colm.rotation.x = Math.PI / 2; colm.position.z = -0.5 * S; const ce = edge(colG, '#7fd8ff', 0.35); ce.rotation.x = Math.PI / 2; ce.position.z = -0.5 * S; g.add(colm, ce);
  // the inflator (solid propellant canister) in the hub: a warm-glowing puck
  const infl = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * S, 0.09 * S, 0.06 * S, 28), new THREE.MeshStandardMaterial({ color: '#ffb02e', emissive: '#ff7a1a', emissiveIntensity: 0.4, metalness: 0.6, roughness: 0.35 })); infl.rotation.x = Math.PI / 2; infl.position.z = -0.03 * S; g.add(infl);
  // the sensor: a glass tube under the column with a steel ball and a magnet ring; a wire to the inflator
  const tubeG = new THREE.CylinderGeometry(0.035 * S, 0.035 * S, 0.34 * S, 20, 1, true); const tube = new THREE.Mesh(tubeG, glowM('#bfefff', 0.22)); tube.rotation.x = Math.PI / 2; tube.position.set(0, -0.22 * S, -0.55 * S); g.add(tube);
  const te = edge(new THREE.CylinderGeometry(0.035 * S, 0.035 * S, 0.34 * S, 20), '#d8f6ff', 0.6); te.rotation.x = Math.PI / 2; te.position.copy(tube.position); g.add(te);
  const mag = new THREE.Mesh(new THREE.TorusGeometry(0.045 * S, 0.014 * S, 10, 24), new THREE.MeshStandardMaterial({ color: '#ff3399', emissive: '#ff3399', emissiveIntensity: 0.6 })); mag.position.set(0, -0.22 * S, -0.68 * S); g.add(mag);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.028 * S, 24, 16), new THREE.MeshStandardMaterial({ color: '#e8ecf2', metalness: 1, roughness: 0.15, envMapIntensity: 2 })); g.add(ball);
  const contact = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 0.06 * S, 0.012 * S), new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ffd21f', emissiveIntensity: 0.3, metalness: 0.8 })); contact.position.set(0, -0.22 * S, -0.39 * S); g.add(contact);
  const wireC = new THREE.CatmullRomCurve3([v3(0, -0.22, -0.38), v3(0, -0.2, -0.2), v3(0, -0.12, -0.08), v3(0, -0.04, -0.03)].map((p) => p.multiplyScalar(S)));
  const wire = new THREE.Mesh(new THREE.TubeGeometry(wireC, 40, 0.007 * S, 6), new THREE.MeshBasicMaterial({ color: '#ffd21f' })); g.add(wire);
  // a spark that runs along the wire
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.02 * S, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); g.add(spark);
  const sparkGlow = new THREE.Mesh(new THREE.SphereGeometry(0.05 * S, 12, 8), glowM('#ffd21f', 0.5)); spark.add(sparkGlow);
  // the bag: an airbag in front of the hub (+z toward the driver)
  const bag = airbag(0.34); bag.position.z = 0.02 * S; g.add(bag); bag.mat.transparent = true; bag.mat.opacity = 0.92;
  // state: ball (0 rest -> 1 at the contact), fire (time since the igniter fired), inflate k
  g.set = ({ ball: bt = 0, fire = -1, k = 0, t = 0 }) => {
    ball.position.set(0, -0.22 * S, (-0.66 + 0.25 * clamp(bt)) * S);
    const ws = clamp((fire + 0.0) / 0.18); spark.visible = fire >= 0 && ws < 1; spark.position.copy(wireC.getPoint(ws));
    infl.material.emissiveIntensity = fire >= 0.15 ? 0.4 + 6 * Math.exp(-(fire - 0.15) * 3) : 0.4 + 0.2 * Math.sin(t * 5);
    bag.visible = k > 0.001; bag.set(k, 0, null, 3); bag.scale.setScalar(1); bag.position.z = (0.02 + 0.3 * k) * S;
    contact.material.emissiveIntensity = bt >= 1 ? 2.5 : 0.3;
  };
  g.wire = wireC; g.inflPos = () => infl.getWorldPosition(v3()); g.ballObj = ball; g.bag = bag;
  return g;
}
// the blueprint backdrop: a big plane with a fine grid and dimension marks
export function blueprint(w = 8, h = 14) {
  const tex = canvasTex(1024, 1792, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H * 0.45, H * 0.7); gr.addColorStop(0, '#0f3e78'); gr.addColorStop(1, '#061630'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 32) { c.strokeStyle = x % 128 ? 'rgba(120,190,255,0.10)' : 'rgba(140,210,255,0.24)'; c.lineWidth = x % 128 ? 1 : 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y < H; y += 32) { c.strokeStyle = y % 128 ? 'rgba(120,190,255,0.10)' : 'rgba(140,210,255,0.24)'; c.lineWidth = y % 128 ? 1 : 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } });
  return new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
}
// canvas sign (menu board, billboard face): draw(c, w, h)
export function signPlane(wM, hM, px, draw, o = {}) { const tex = canvasTex(px, Math.round(px * hM / wM), draw); return sh(new THREE.Mesh(new THREE.PlaneGeometry(wM * S, hM * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? tex : null, emissiveIntensity: o.glow ?? 0 }))); }
export { mergeVertices };
