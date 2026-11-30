// The Island That Keeps Me (ISLE series, Flicky style, 2026-11-28): the prison island, the lead, his hat, the lei, the tent,
// the plaza props and the cemetery. Shared by every episode (isle01...). Built on engine/isles.js (the tropical kit: the island
// mesh, the sea with its shore foam, palms, rocks) and engine/acnh.js (the villagers, local models: never named on screen).
// Everything animated takes t, so a frame depends only on t.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, clamp, lerp, smooth } from './core.js';
import { makeCharacter } from './character.js';
import { farm } from './farm_cast.js';
import { makeIsland, buildSea, palms, scatter, rockGeo, bushGeo, tuftGeo, tuftMat } from './isles.js';
import { Batch, surf, paint } from './kit.js';

export const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- the island: one mesh, a hill in the middle (the cemetery), the beach on its south side (+z) ----
export function buildIsland(scene) {
  const I = makeIsland({ seed: 11, R: 120, top: 5, peak: 20, segs: 128, rings: 34 });
  scene.add(I.group);
  const sea = buildSea(scene, [I], { extent: 2600 });
  const at = (u, a) => I.place(u, a);
  const ground = (x, z) => I.heightAt(x, z);
  return { I, sea, at, ground };
}

// ---- the lead: the castaway (a blocky R15 avatar, farm_isle_castaway: messy brown hair, woven straw hat, torn dirty white
// undershirt, frayed denim shorts, tanned; the user 2026-11-28) with the Flicky flat face. The first look (classic R6, black
// puffer, brown fur ushanka) is still makeLead(faces, { r6: true }). Episodes load the avatar: initStage(ep, { avatars: LEAD_AVATARS }).
export const LEAD_AVATARS = ['farm_isle_castaway'];
let FACES = null;
export async function loadFaces() {
  if (FACES) return FACES;
  const L = new THREE.TextureLoader();
  const crop = async (url, box) => {   // the faces were drawn for a Blender head under the hat: cut them to their marks
    const img = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = url; });
    return tex(512, 512, (c, W, H) => { const [x0, y0, x1, y1] = box, s = Math.max(x1 - x0, y1 - y0) * 1.18, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      c.drawImage(img, cx - s / 2, cy - s / 2, s, s, 0, 0, W, H); });
  };
  FACES = { flat: await crop('/web/assets/faces/flicky/flicky_flat.png', [130, 43, 895, 808]),   // eyes ~0.36 down, the mouth ~0.76 (the avatar's face sheet; the R6 plane used [357, 279, 668, 680])
    emoji: await crop('/web/assets/faces/flicky/flicky_emoji.png', [128, 401, 897, 1047]) };   // the eyes ~72% of the first crop's (the user, 2026-11-29)
  void L; return FACES;
}
const furTex = () => tex(256, 256, (c, W, H) => {
  c.fillStyle = '#5a3d26'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const x = hash(i) * W, y = hash(i + 9e3) * H, l = 4 + hash(i + 7) * 9, a = -1.2 + hash(i + 3) * 0.5;
    c.strokeStyle = `rgba(${hash(i + 1) > 0.5 ? '140,100,66' : '40,26,16'},${0.35 + hash(i + 2) * 0.4})`; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
});
let FUR = null;
export function ushanka(o = {}) {
  FUR = FUR || furTex(); FUR.wrapS = FUR.wrapT = THREE.RepeatWrapping;
  const fur = new THREE.MeshStandardMaterial({ map: FUR, color: o.wet ? '#6a5a48' : '#ffffff', roughness: o.wet ? 0.35 : 0.95, metalness: 0 });
  const g = new THREE.Group(), add = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, fur); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const dome = new THREE.SphereGeometry(0.86, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52); dome.scale(1, 0.62, 0.98);
  add(dome, 0, 1.3, -0.02);
  add(new THREE.CylinderGeometry(0.88, 0.9, 0.36, 28), 0, 1.36, -0.02);                         // the band
  const brim = new THREE.BoxGeometry(1.62, 0.36, 0.34); brim.translate(0, 0, 0);
  add(new RoundBox(1.66, 0.4, 0.38, 0.15), 0, 1.5, 0.66, -0.35);                                 // the turned-up front flap
  for (const s of [-1, 1]) add(new RoundBox(0.32, 0.92, 0.9, 0.14), s * 0.86, 0.95, -0.05, 0, 0, s * 0.05);   // the ear flaps
  add(new RoundBox(1.5, 0.5, 0.32, 0.14), 0, 1.05, -0.72, 0.1);                                  // the back flap
  return g;
}
// a rounded box without the cache of character.js (geometry kept per call: few of them)
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
function RoundBox(w, h, d, r) { return new RoundedBoxGeometry(w, h, d, 2, r); }

export function makeLead(faces, o = {}) {
  if (!o.r6) return makeCastaway(faces);
  const c = makeCharacter({ skin: '#f3cfa6', shirt: '#1b1c21', sleeves: '#1b1c21', pants: '#101114', shoes: '#0b0b0c', hair: '#2a1d14', hairStyle: 'short', caustic: false });
  // the puffer's quilting: slightly wider bands round the torso and the sleeves
  const puff = new THREE.MeshStandardMaterial({ color: '#202127', roughness: 0.42, metalness: 0.05 });
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.44, 1.1, 2, 0.2), puff); b.position.set(0, 0.28 + i * 0.5, 0); b.castShadow = true; c.torso.add(b); }
  const collar = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.42, 1.15, 2, 0.18), puff); collar.position.set(0, 2.0, 0); c.torso.add(collar);
  c.arms.forEach((a) => { for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.42, 1.08, 2, 0.18), puff); b.position.set(0, -0.1 - i * 0.44, 0); b.castShadow = true; a.add(b); } });
  // the gloves: black mitts over the hands
  c.arms.forEach((a) => { const m = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.56, 1.0, 2, 0.16), new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: 0.7 })); m.position.set(0, -1.6, 0); m.castShadow = true; a.add(m); });
  // hide the procedural hair (the hat covers it) and the canvas face: our own face plane, lit like the skin
  c.neck.children.forEach((m) => { if (m !== c.head && m.isMesh && m.geometry.type !== 'PlaneGeometry') m.visible = false; });
  c.neck.children.forEach((m) => { if (m.isMesh && m.geometry.type === 'PlaneGeometry') m.visible = false; });
  c.lid.visible = false; c.setFace = () => {};
  const fm = new THREE.MeshStandardMaterial({ map: faces.flat, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), fm); face.position.set(0, 0.6, 0.633); c.neck.add(face);
  c.faceMesh = face; c.faces = faces;
  c.setFlicky = (name) => { fm.map = faces[name]; fm.needsUpdate = true; };
  c.hat = ushanka(); c.neck.add(c.hat);
  c.hat.position.y = -0.02;
  return c;
}

// the castaway: the avatar's own face swapped for a face sheet (altiface's, no double face) that carries the Flicky faces;
// the straw hat's meshes gathered into c.hat (the sea takes it; the graves wear copies: strawHat())
let HAT = null;
function makeCastaway(faces) {
  const c = makeCharacter(farm('isle_castaway', { alti: true, skin: '#c48a64', caustic: false }));
  const mat = c.faceSheet.material;
  c.setFace = () => {}; c.lid = null;
  c.setFlicky = (name) => { mat.map = mat.emissiveMap = faces[name]; mat.needsUpdate = true; };
  c.setFlicky('flat'); c.faces = faces; c.faceMesh = c.faceSheet;
  c.hat = new THREE.Group(); c.head.add(c.hat);
  [...c.head.children].forEach((m) => { if (m.isMesh && /Straw_Hat/i.test(m.material.map?.image?.src || m.material.map?.source?.data?.src || '')) c.hat.add(m); });
  if (!HAT && c.hat.children.length) {   // a copy for the graves: its brim's underside at y 0, centred
    const g = new THREE.Group(); c.hat.children.forEach((m) => g.add(new THREE.Mesh(m.geometry, m.material)));
    const b = new THREE.Box3().setFromObject(g), ctr = b.getCenter(v3()); g.children.forEach((m) => m.position.set(-ctr.x, -b.min.y, -ctr.z)); HAT = g;
  }
  // the fringe: drop the hair triangles in front of the eyes so the Flicky face reads (ep761's cut, head-local; the hat kept)
  c.root.updateMatrixWorld(true);
  { const hInv = new THREE.Matrix4().copy(c.head.matrixWorld).invert(), box3 = new THREE.Box3();
    c.headParts?.forEach((m) => { m.geometry.computeBoundingBox(); box3.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld))); });
    if (!box3.isEmpty()) { const cz = (box3.min.z + box3.max.z) / 2, Hh = box3.max.y - box3.min.y, top = box3.min.y + Hh * 0.8, lo = box3.min.y + Hh * 0.28, hx = (box3.max.x - box3.min.x) / 2, cx = (box3.min.x + box3.max.x) / 2;
      c.head.traverse((m) => { if (!m.isMesh || c.headParts.includes(m) || m === c.faceSheet || m.parent === c.hat) return;
        const M = new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld), g = m.geometry.clone(), q = g.attributes.position, n = g.index ? g.index.count : q.count, keep = [], p = new THREE.Vector3();
        const inBox = (i) => { p.fromBufferAttribute(q, i).applyMatrix4(M); return p.z > cz + 0.05 && p.y < top && p.y > lo && Math.abs(p.x - cx) < hx * 0.92; };
        for (let i = 0; i < n; i += 3) { const ids = g.index ? [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)] : [i, i + 1, i + 2]; if (!ids.some(inBox)) keep.push(...ids); }
        if (keep.length < n) { g.setIndex(keep); m.geometry = g; } }); } }
  // the rig's lengths, measured at rest (for the mask pass's joints and the poses)
  const len = (grp) => { const b = new THREE.Box3(); grp.traverse((m) => { if (m.isMesh && m.parent === grp) b.expandByObject(m); }); const p = grp.getWorldPosition(v3()); return p.y - b.min.y; };
  c.dims = { arm: len(c.arms[0]), leg: len(c.legs[0]), torso: c.neck.getWorldPosition(v3()).y - c.hips.getWorldPosition(v3()).y, head: 1.25 };
  return c;
}
export function strawHat(o = {}) {
  if (!HAT) return ushanka(o);
  const g = HAT.clone(true);
  if (o.wet) g.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.55); m.material.roughness = 0.3; } });
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

// rig helpers (both bodies: the hips at c.hipY, 2 on the procedural R6)
export function rest(c) {
  c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.hips.position.set(0, c.hipY ?? 2, 0); c.hips.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, (i ? -1 : 1) * 0.05); });
  c.legs.forEach((l) => l.rotation.set(0, 0, 0));
}
export function walk(c, ph, amp = 0.55) {
  const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
  c.arms[0].rotation.x = -s * amp * 0.8; c.arms[1].rotation.x = s * amp * 0.8; c.hips.position.y = (c.hipY ?? 2) + Math.abs(Math.cos(ph)) * 0.08;
}
export function sitFloor(c) {   // sitting on the ground, legs out in front
  c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.hips.position.y = 0.5;
}

// ---- the lei: a ring of flowers ----
export function lei(r = 1.15) {
  const g = new THREE.Group(), cols = ['#ff6fa8', '#ffd84a', '#ffffff', '#ff8a3d', '#c86bff'];
  const geo = new THREE.IcosahedronGeometry(0.2, 1), N = 30;
  cols.forEach((col, k) => { const list = []; for (let i = k; i < N; i += cols.length) list.push(i);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }), list.length), M = new THREE.Matrix4();
    list.forEach((i, j) => { const a = i / N * Math.PI * 2; M.compose(v3(Math.cos(a) * r, Math.sin(i * 2.3) * 0.05, Math.sin(a) * r * 0.85), new THREE.Quaternion(), v3(1, 0.7, 1).multiplyScalar(0.9 + hash(i) * 0.4)); m.setMatrixAt(j, M); });
    m.castShadow = true; g.add(m); });
  return g;
}

// ---- the ticket (two faces) ----
export function ticket() {
  const W = 512, H = 256;
  const front = tex(W, H, (c) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#ffc6d8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(410, 128, 70, 0, 7); c.fill();
    c.fillStyle = '#3aa86a'; c.fillRect(395, 90, 10, 80); c.beginPath(); c.ellipse(400, 88, 46, 14, 0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(400, 88, 46, 14, -0.4, 0, 7); c.fill();
    c.fillStyle = '#f0c070'; c.beginPath(); c.ellipse(410, 178, 70, 16, 0, 0, 7); c.fill();
    c.fillStyle = '#e2507a'; c.font = '900 54px Arial'; c.fillText('GETAWAY', 30, 100); c.fillText('PACKAGE', 30, 158);
    c.fillStyle = '#7a5a40'; c.font = 'bold 20px Arial'; c.fillText('ONE WAY  *  ALL INCLUSIVE  *  NO RETURN', 30, 210);
    c.setLineDash([8, 8]); c.strokeStyle = '#b08060'; c.lineWidth = 3; c.strokeRect(10, 10, W - 20, H - 20);
  });
  const back = tex(W, H, (c) => {
    c.fillStyle = '#efe6d2'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9a8f80'; c.font = '13px Arial'; for (let i = 0; i < 6; i++) c.fillText('terms of stay: the resident agrees to remain until the debt is paid in full. debt accrues.', 22, 30 + i * 16);
    c.fillStyle = '#1a1a1a'; c.font = '900 46px Courier New'; c.fillText('SENTENCE:', 26, 170);
    c.font = 'bold 26px Courier New'; c.fillText('UNTIL THE DEBT IS PAID.', 26, 210);
  });
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(2.4, 1.2);
  const a = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: front, roughness: 0.75 })); g.add(a);
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: back, roughness: 0.8 })); b.rotation.y = Math.PI; g.add(b);
  a.castShadow = b.castShadow = true;
  return g;
}

// ---- the PA horn on a palm trunk ----
export function paHorn() {
  const g = new THREE.Group(), grey = new THREE.MeshStandardMaterial({ color: '#c9cdd2', roughness: 0.35, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.6, metalness: 0.4 });
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.25, 1.8, 28, 1, true), grey); horn.rotation.x = Math.PI / 2; horn.position.z = 0.9; horn.material.side = THREE.DoubleSide; g.add(horn);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 20), dark); can.rotation.x = Math.PI / 2; can.position.z = -0.2; g.add(can);
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1.6), dark); bracket.position.set(0, 0, -0.9); g.add(bracket);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// ---- the noticeboard: the debt list, his line with an ushanka doodle, the feather, the song covers, the TOY FAN TV card ----
export function noticeboard(debt = '98,000') {
  const g = new THREE.Group(), b = new Batch(), wood = surf('plank', '#8a6240'), post = paint('#5e3f28');
  b.box(wood, 7, 4.6, 0.35, 0, 5.2, 0, { r: 0.08 }); b.cyl(post, 0.22, 0.26, 8, -3.2, 4, -0.25); b.cyl(post, 0.22, 0.26, 8, 3.2, 4, -0.25);
  b.box(paint('#6a4a2e'), 7.6, 0.4, 0.6, 0, 7.6, 0.1, { r: 0.06 }); b.done(g);
  const list = tex(512, 640, (c, W, H) => {
    c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, W, H); c.fillStyle = '#b8402a'; c.font = '900 40px Georgia'; c.textAlign = 'center'; c.fillText('RESIDENT DEBTS', W / 2, 58);
    c.fillStyle = '#3a2a1a'; c.font = '24px Courier New'; c.textAlign = 'left';
    const rows = [['PURRL', '12,400'], ['STRIPE', '31,050'], ['PLUMEA', '8,800'], ['PLUMEO', '9,120'], ['', ''], ['YOU', debt], ['', ''], ['GRUFF', '44,600'], ['MOLLY', '2,300']];
    rows.forEach(([n, v], i) => { if (!n) return; c.font = n === 'YOU' ? '900 34px Courier New' : '24px Courier New'; c.fillStyle = n === 'YOU' ? '#8a1010' : '#3a2a1a'; c.fillText(n, 40, 120 + i * 52); c.fillText(v + ' BELLS', 220, 120 + i * 52); });
    // the straw-hat doodle beside his line
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 3; c.beginPath(); c.arc(145, 380, 18, Math.PI, 0); c.stroke(); c.beginPath(); c.ellipse(145, 382, 40, 8, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(127, 374); c.lineTo(163, 374); c.stroke();
    c.strokeStyle = 'rgba(138,16,16,0.85)'; c.lineWidth = 4; c.strokeRect(28, 330, W - 56, 64);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.75), new THREE.MeshStandardMaterial({ map: list, roughness: 0.85 })); paper.position.set(-0.9, 5.2, 0.19); paper.rotation.z = 0.02; g.add(paper);
  const L = new THREE.TextureLoader(), poster = (url, w, h, x, y, rz) => { const t = L.load(url); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); m.position.set(x, y, 0.19); m.rotation.z = rz; g.add(m); return m; };
  poster('/web/assets/eggs/llamacorn.jpg', 1.35, 1.35, 2.15, 6.15, -0.06);
  poster('/web/assets/eggs/roblox_song.jpg', 1.2, 1.2, 2.3, 4.55, 0.05);
  const card = tex(256, 128, (c, W, H) => { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffdf3a'; c.font = '900 40px Arial'; c.textAlign = 'center'; c.fillText('TOY FAN', W / 2, 56); c.fillStyle = '#fff'; c.fillText('TV', W / 2, 102); });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshStandardMaterial({ map: card, roughness: 0.6 })); cm.position.set(2.95, 3.3, 0.2); cm.rotation.z = -0.1; g.add(cm);
  // pins
  for (const [x, y] of [[-2.3, 7.0], [0.5, 7.0], [2.15, 6.78], [2.3, 5.12]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), paint('#d02020')); p.position.set(x, y, 0.25); g.add(p); }
  g.paper = paper;
  return g;
}

// ---- a feather (grey-brown, the mayor's clue) ----
export function feather(len = 1.1) {
  const t = tex(128, 512, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.strokeStyle = '#e8dccb'; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, H - 6); c.lineTo(W / 2, 14); c.stroke();
    for (let i = 0; i < 70; i++) { const y = 30 + i * 6.2, w = Math.sin((i / 70) * Math.PI) * 52 + 6;
      for (const s of [-1, 1]) { c.strokeStyle = i % 9 < 2 ? '#3d3329' : (hash(i + s) > 0.5 ? '#8a7a68' : '#6e6052'); c.lineWidth = 3.2; c.beginPath(); c.moveTo(W / 2, y); c.quadraticCurveTo(W / 2 + s * w * 0.6, y - 4, W / 2 + s * w, y - 14 - hash(i) * 6); c.stroke(); } }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.25, len), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
  m.castShadow = true; return m;
}

// ---- the mayor's leaf (the clue that replaced the feather, 2026-11-28): a broad rounded leaf, a pointed tip, a midrib and veins ----
export function leaf(len = 1.0) {
  const t = tex(256, 320, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    const tip = 16, base = H - 40, cx = W / 2;
    c.beginPath(); c.moveTo(cx, tip); c.bezierCurveTo(cx + 120, 70, cx + 128, 220, cx, base); c.bezierCurveTo(cx - 128, 220, cx - 120, 70, cx, tip); c.closePath();
    const g = c.createLinearGradient(0, tip, 0, base); g.addColorStop(0, '#7ccf5e'); g.addColorStop(1, '#3f9a3c'); c.fillStyle = g; c.fill();
    c.lineWidth = 5; c.strokeStyle = '#2c6e2c'; c.stroke();
    c.strokeStyle = '#2c6e2c'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, tip + 14); c.lineTo(cx, H - 6); c.stroke();
    c.lineWidth = 3; for (let i = 0; i < 5; i++) { const y = 70 + i * 38; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx, y + 18); c.quadraticCurveTo(cx + s * 40, y + 4, cx + s * (78 - i * 9), y - 6); c.stroke(); } }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.8, len), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.6 }));
  m.castShadow = true; return m;
}

// ---- the lead's tent (A-frame canvas) with a cot inside: the canvas glows with the day outside ----
export function tent(o = {}) {
  const g = new THREE.Group(), L = o.len ?? 12, Wd = o.w ?? 10, Hh = o.h ?? 8.5;
  const canvasT = tex(256, 256, (c, W, H) => { c.fillStyle = '#d8cfae'; c.fillRect(0, 0, W, H); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,250,230' : '120,105,80'},0.06)`; c.fillRect(hash(i + 1) * W, hash(i + 2) * H, 2, 2); }
    c.strokeStyle = 'rgba(110,95,70,0.35)'; c.lineWidth = 2; for (let y = 0; y < H; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } });
  canvasT.wrapS = canvasT.wrapT = THREE.RepeatWrapping; canvasT.repeat.set(2, 2);
  const cm = new THREE.MeshStandardMaterial({ map: canvasT, color: o.colour || '#e9dfbf', roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color('#a89060'), emissiveMap: canvasT, emissiveIntensity: 0 });
  const roof = new THREE.BufferGeometry(); const hw = Wd / 2;
  const P = [-hw, 0, -L / 2, 0, Hh, -L / 2, 0, Hh, L / 2, -hw, 0, -L / 2, 0, Hh, L / 2, -hw, 0, L / 2, hw, 0, -L / 2, hw, 0, L / 2, 0, Hh, L / 2, hw, 0, -L / 2, 0, Hh, L / 2, 0, Hh, -L / 2,
    -hw, 0, -L / 2, hw, 0, -L / 2, 0, Hh, -L / 2];   // two slopes + the back wall
  roof.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  roof.setAttribute('uv', new THREE.Float32BufferAttribute(P.map((v, i) => (i % 3 === 0 ? v / 6 + 0.5 : i % 3 === 1 ? v / 6 : null)).filter((v) => v !== null), 2));
  roof.computeVertexNormals();
  const shell = new THREE.Mesh(roof, cm); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  // the front: two flaps tied back, a dark doorway between
  for (const s of [-1, 1]) { const f = new THREE.BufferGeometry(); const fp = [s * hw, 0, L / 2, s * hw * 0.25, 0, L / 2 + 0.2, 0, Hh, L / 2]; f.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); f.computeVertexNormals(); const m = new THREE.Mesh(f, cm); m.castShadow = true; g.add(m); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L), new THREE.MeshStandardMaterial({ color: '#5c5440', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04; floor.receiveShadow = true; g.add(floor);
  // the cot
  const b = new Batch(), frame = paint('#4a4038'), cloth = paint('#6d7458');
  const cotX = o.cotX ?? -1.6, cotTop = o.cotTop ?? 2.0;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(frame, 0.12, 0.12, cotTop, cotX + x * 1.5, cotTop / 2, z * 4.2);
  b.box(cloth, 3.3, 0.3, 9.0, cotX, cotTop, 0, { r: 0.1 }); b.box(paint('#cfc8b0'), 2.6, 0.35, 1.6, cotX, cotTop + 0.3, -3.6, { r: 0.15 });
  b.done(g);
  g.cot = { x: cotX, top: cotTop + 0.15, z: 0 };
  g.canvasMat = cm; g.dims = { L, Wd, Hh };
  return g;
}

// ---- the cemetery: rows of small wooden markers, his hat on every one; 41 is wet, 42 is dug and empty ----
export function cemetery(o = {}) {
  const g = new THREE.Group(), n = o.n ?? 41, cols = o.cols ?? 7, dx = o.dx ?? 3.4, dz = o.dz ?? 4.2;
  const wood = new THREE.MeshStandardMaterial({ map: surfMap(), color: '#9a7a58', roughness: 0.9 });
  const markerGeo = mergeGeometries([new THREE.BoxGeometry(1.5, 2.1, 0.22).translate(0, 1.05, 0), new THREE.BoxGeometry(0.3, 0.6, 0.3).translate(0, -0.25, 0)]);
  const spots = [];
  // the rows run from the back (-z) to the front; marker n+1 is the first empty spot after the last
  for (let i = 0; i < n + 1; i++) { const r = Math.floor(i / cols), k = i % cols; spots.push(v3((k - (cols - 1) / 2) * dx + Math.sin(i * 3.1) * 0.25, 0, -r * dz + Math.cos(i * 1.7) * 0.25)); }
  // the newest rows nearest the camera: spot i -> number i + 1 counted from the front
  const order = spots.map((p, i) => i);
  g.spots = spots; g.markers = [];
  const ground = o.ground || (() => 0);
  const numT = (k) => tex(128, 128, (c, W, H) => { c.fillStyle = '#9a7a58'; c.fillRect(0, 0, W, H); c.fillStyle = '#2b1d12'; c.font = '900 64px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(k), W / 2, H / 2 + 4); });
  const hatsGroup = new THREE.Group(); g.add(hatsGroup); g.hats = [];
  order.forEach((i) => {
    const num = n + 1 - i;   // 42 is spot 0 (front left)...: the front row holds the newest
    const p = spots[i], y = ground(p.x + (o.origin?.x || 0), p.z + (o.origin?.z || 0)) - (o.origin?.y || 0);
    const m = new THREE.Mesh(markerGeo, [wood][0]); m.position.set(p.x, y, p.z); m.rotation.set(Math.sin(i * 5.3) * 0.05, Math.sin(i * 2.9) * 0.12, Math.sin(i * 4.1) * 0.06); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshStandardMaterial({ map: numT(num), roughness: 0.9 })); plate.position.set(0, 1.25, 0.115); m.add(plate);
    m.userData.num = num; g.markers[num] = m;
    if (num <= n) { const h = (o.hat || ushanka)({ wet: num === n }); if (o.hat) { h.scale.setScalar(0.82); h.position.set(0, 2.1 - 0.42, 0.02); } else { h.scale.setScalar(0.92); h.position.set(0, 2.1 - 0.95 * 0.92, 0); } h.rotation.set(0.12, Math.sin(i) * 0.4, Math.sin(i * 2.2) * 0.12); m.add(h); g.hats[num] = h; }
  });
  // the dug grave in front of marker 42: a pit, a dirt pile, a shovel
  const m42 = g.markers[n + 1], P42 = m42.position;
  const pit = new THREE.Group(); pit.position.set(P42.x, P42.y + 0.02, P42.z + 2.4); g.add(pit);
  const pitTop = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.6), new THREE.MeshStandardMaterial({ color: '#0d0906', roughness: 1 })); pitTop.rotation.x = -Math.PI / 2; pit.add(pitTop);
  const rimM = new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: 1 });
  for (const [w, d, x, z] of [[2.5, 0.3, 0, -1.9], [2.5, 0.3, 0, 1.9], [0.3, 4.0, -1.15, 0], [0.3, 4.0, 1.15, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), rimM); r.position.set(x, 0.08, z); r.receiveShadow = true; pit.add(r); }
  const pile = new THREE.Mesh(bushGeo(), new THREE.MeshStandardMaterial({ color: '#5a3f28', roughness: 1, flatShading: true })); pile.scale.set(1.1, 0.75, 1.3); pile.position.set(2.6, 0.2, 0.2); pile.castShadow = true; pile.receiveShadow = true; pit.add(pile);
  const shovel = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ color: '#8a8f96', metalness: 0.7, roughness: 0.35 }), hm = new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 0.8 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.06), sm); blade.position.y = 0.45; shovel.add(blade);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), hm); handle.position.y = 2.4; shovel.add(handle);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.1), hm); grip.position.y = 4.0; shovel.add(grip);
  shovel.position.set(2.4, 0.4, 0.4); shovel.rotation.set(0.1, 0.4, -0.18); shovel.traverse((x) => { if (x.isMesh) x.castShadow = true; }); pit.add(shovel);
  g.pit = pit;
  // seaweed on the wet hat
  const sw = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-0.5, 1.6, 0.6), v3(-0.2, 1.3, 0.9), v3(0.1, 0.7, 0.85), v3(-0.05, 0.1, 0.7)]), 24, 0.07, 6), new THREE.MeshStandardMaterial({ color: '#2f5a2a', roughness: 0.3 }));
  sw.scale.set(1, 1, 1); g.hats[n].add(sw);
  return g;
}
function surfMap() { return tex(128, 256, (c, W, H) => { c.fillStyle = '#a88660'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(60,40,20,${0.15 + hash(i) * 0.2})`; c.lineWidth = 1 + hash(i + 3) * 2; c.beginPath(); const x = hash(i + 5) * W; c.moveTo(x, 0); c.bezierCurveTo(x + 8, H * 0.3, x - 8, H * 0.6, x + 4, H); c.stroke(); } }); }

// ---- the eyes in the trees: two round reflective discs that catch the lantern ----
export function owlEyes() {
  const g = new THREE.Group();
  const t = tex(128, 128, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.35, '#ffcf50'); gr.addColorStop(0.75, '#c87a10'); gr.addColorStop(1, 'rgba(120,60,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = '#050505'; c.beginPath(); c.arc(W / 2, H / 2, 17, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(W / 2 - 9, H / 2 - 10, 5, 0, 7); c.fill(); });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false, color: '#ffffff' })); m.position.x = s * 0.82; g.add(m); }
  g.userData.noAO = true;
  return g;
}

// ---- a paper lantern with its own light ----
export function lantern() {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb060', emissiveIntensity: 2.2, roughness: 0.8 })); paper.scale.set(1, 1.2, 1); g.add(paper);
  for (const y of [-0.58, 0.58]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 12), new THREE.MeshStandardMaterial({ color: '#2a1a10' })); r.position.y = y; g.add(r); }
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), new THREE.MeshStandardMaterial({ color: '#3a2a18' })); stick.position.set(0, 1.2, 0); g.add(stick);
  const light = new THREE.PointLight('#ffb468', 60, 26, 1.6); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.002; g.add(light);
  g.light = light; g.paper = paper;
  return g;
}

// ---- a half-built plank bridge on posts (the work the night crew tears down) ----
export function bridge(o = {}) {
  const g = new THREE.Group(), b = new Batch(), post = paint('#5e3f28'), L = o.len ?? 16, n = o.planks ?? 22;
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) b.cyl(post, 0.25, 0.3, 4.2, -L / 2 + i * L / 4, 1.6, s * 2.1);
  b.box(paint('#6b4a2e'), L, 0.3, 0.3, 0, 3.4, -2.1, { r: 0.04 }); b.box(paint('#6b4a2e'), L, 0.3, 0.3, 0, 3.4, 2.1, { r: 0.04 });
  b.done(g);
  const plankGeo = new THREE.BoxGeometry(0.62, 0.18, 4.6), pm = new THREE.MeshStandardMaterial({ map: surfMap(), color: '#b08a60', roughness: 0.85 });
  g.planks = [];
  for (let i = 0; i < n; i++) { const p = new THREE.Mesh(plankGeo, pm); p.position.set(-L / 2 + 0.4 + i * 0.72, 3.62, 0); p.rotation.y = (hash(i) - 0.5) * 0.05; p.castShadow = true; p.receiveShadow = true; g.add(p); g.planks.push(p); }
  return g;
}
// ---- the river (ep2): a fine grid laid over the island mesh (its heights from the terrain MESH, so no seam) with a channel
// carved along `dir` through `c`, and a water ribbon in it. ground(x, z) answers the patch's height inside it, else null.
export function river(scene, o) {
  const { c, dir, groundM } = o, len = o.len ?? 70, wid = o.width ?? 8, depth = o.depth ?? 2.6, span = o.span ?? 34, step = o.step ?? 0.5;
  const side = v3(-dir.z, 0, dir.x), nx = Math.round(span / step), nz = Math.round(len / step);
  const carve = (s) => { const a = Math.abs(s) / (wid / 2); return a >= 1.6 ? 0 : a <= 0.7 ? 1 : smooth(1.6, 0.7, a); };   // a flat bed, sloped banks
  const pos = [], cl = [], idx = [], grass = new THREE.Color('#4a9a3a'), grass2 = new THREE.Color('#6ab04a'), mud = new THREE.Color('#6a5236'), bed = new THREE.Color('#4a3c2a'), q = new THREE.Color();
  const hAt = new Map();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const s = -span / 2 + i * step, l = -len / 2 + j * step, x = c.x + side.x * s + dir.x * l, z = c.z + side.z * s + dir.z * l;
    const edge = Math.min(1, (span / 2 - Math.abs(s)) / 3, (len / 2 - Math.abs(l)) / 3);   // fades to the terrain at the patch's rim
    const k = carve(s + Math.sin(l * 0.11) * 1.2) * Math.max(0, edge), base = groundM(x, z);
    const y = base + 0.04 - depth * k + (hash(i * 31 + j) - 0.5) * 0.06 * k;
    pos.push(x, y, z);
    q.copy(grass).lerp(grass2, hash(i * 7 + j * 13) * 0.6).lerp(mud, smooth(0.05, 0.45, k)).lerp(bed, smooth(0.6, 0.95, k)); cl.push(q.r, q.g, q.b);
    if (i < nx && j < nz) { const A = j * (nx + 1) + i, B = A + 1, C = A + nx + 1, D = C + 1; idx.push(A, C, B, B, C, D); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; m.castShadow = true; m.userData.bakeTag = 'river_bank'; scene.add(m);
  // the water: a ribbon following the bed down the slope, depth * 0.4 over it (world-space vertices), wider than the channel
  // at that height so its edges hide under the banks
  const wAt = (l) => { const x = c.x + dir.x * l, z = c.z + dir.z * l; return groundM(x, z) + 0.04 - depth + depth * 0.4; };
  const wg = new THREE.PlaneGeometry(wid * 1.25, len - 4, 8, 60); wg.rotateX(-Math.PI / 2);
  { const pa = wg.attributes.position, yaw = Math.atan2(dir.x, dir.z), cs = Math.cos(yaw), sn = Math.sin(yaw);
    for (let i = 0; i < pa.count; i++) { const lx = pa.getX(i), lz = pa.getZ(i), l = lz; // local z runs along dir after the yaw
      pa.setXYZ(i, c.x + lx * cs + lz * sn, wAt(l), c.z - lx * sn + lz * cs); }
    wg.computeVertexNormals(); }
  const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#2a6a7a', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86 }));
  water.userData.bakeTag = 'river_water'; water.receiveShadow = true; scene.add(water);
  const wy = wAt(0);
  const waterAt = (p) => { const l = (p.x - c.x) * dir.x + (p.z - c.z) * dir.z; return wAt(clamp(l, -len / 2 + 2, len / 2 - 2)); };
  // the patch's height at (x, z): bilinear on its grid, null outside
  const ground = (x, z) => { const dx = x - c.x, dz = z - c.z, s = dx * side.x + dz * side.z, l = dx * dir.x + dz * dir.z;
    const fi = (s + span / 2) / step, fj = (l + len / 2) / step; if (fi < 0 || fj < 0 || fi >= nx || fj >= nz) return null;
    const i = Math.floor(fi), j = Math.floor(fj), u = fi - i, w = fj - j, P = (a, b) => pos[((b) * (nx + 1) + a) * 3 + 1];
    return lerp(lerp(P(i, j), P(i + 1, j), u), lerp(P(i, j + 1), P(i + 1, j + 1), u), w); };
  return { mesh: m, water, ground, waterY: wy, waterAt, side, dir, c, width: wid, depth };
}

// ---- chalk tallies on a board (ep2: eleven bridges), drawn as a chalk count of fives ----
export function tallies(n = 11, o = {}) {
  const t = tex(256, 256, (c, W, H) => {
    c.fillStyle = o.bg || '#6b4a2e'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { c.strokeStyle = `rgba(30,18,8,${0.2 + hash(i) * 0.2})`; c.lineWidth = 1 + hash(i + 2) * 2; const x = hash(i + 5) * W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 6, H); c.stroke(); }
    c.strokeStyle = 'rgba(240,236,224,0.92)'; c.lineCap = 'round'; c.lineWidth = 7;
    let k = 0;
    for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), r = i % 5, row = Math.floor(grp / 2), gx = 22 + (grp % 2) * 118, gy = 34 + row * 92;
      if (r < 4) { const x = gx + r * 22 + (hash(i) - 0.5) * 4; c.beginPath(); c.moveTo(x, gy + (hash(i + 1) - 0.5) * 5); c.lineTo(x + (hash(i + 2) - 0.5) * 6, gy + 70); c.stroke(); }
      else { c.beginPath(); c.moveTo(gx - 10, gy + 58); c.lineTo(gx + 80, gy + 10); c.stroke(); } k++; }
    void k;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 1.0, o.h ?? 1.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  m.receiveShadow = true; return m;
}

// ---- the wreckers' tools: a crowbar, a sledgehammer, a claw hammer (origins at the grip) ----
export function crowbar() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#3a3e44', metalness: 0.75, roughness: 0.38 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), m); bar.position.y = 0.9; g.add(bar);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 6, 12, Math.PI), m); hook.position.set(0.22, 2.2, 0); g.add(hook);
  const red = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8), new THREE.MeshStandardMaterial({ color: '#b02a20', roughness: 0.5 })); red.position.y = -0.1; g.add(red);
  g.traverse((x) => { if (x.isMesh) x.castShadow = true; }); return g;
}
export function sledge() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.0, 8), new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: 0.8 })); handle.position.y = 1.1; g.add(handle);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.1), new THREE.MeshStandardMaterial({ color: '#4a4f56', metalness: 0.7, roughness: 0.4 })); head.position.y = 2.55; g.add(head);
  g.head = head; g.traverse((x) => { if (x.isMesh) x.castShadow = true; }); return g;
}
export function clawHammer() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.8 })); handle.position.y = 0.45; g.add(handle);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.7), new THREE.MeshStandardMaterial({ color: '#555b62', metalness: 0.6, roughness: 0.4 })); head.position.y = 1.0; g.add(head);
  g.traverse((x) => { if (x.isMesh) x.castShadow = true; }); return g;
}
// ---- a glass jar of fireflies (the bug catcher's) with its own small light ----
export function fireflyJar() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); g.add(glass);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), new THREE.MeshStandardMaterial({ color: '#6a5a40', roughness: 0.7 })); lid.position.y = 0.5; g.add(lid);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#dcff80', toneMapped: false })); f.position.set((hash(i) - 0.5) * 0.5, (hash(i + 3) - 0.5) * 0.6, (hash(i + 7) - 0.5) * 0.5); g.add(f); }
  const l = new THREE.PointLight('#d8ff90', 0, 9, 1.6); g.add(l); g.light = l;
  return g;
}
export { palms, scatter, rockGeo, bushGeo, tuftGeo, tuftMat, hash };
