// ep831 (remake of YouTube Short qY-PKN5g3aM, "How Electrical Outlets Work"): the sets.
//   loadSet831()      the files: Polyfork furniture (web/assets/polyfork), the Sketchfab hamster / phone (web/assets/models/sf831_*,
//                     CC BY, credits in web/assets/models/LICENCE_ep831.md)
//   room(scene)       the little power room inside the wall (kid scale: studs, a person ~5.6 tall), open to +z (the wall's cut face
//                     at z = 0): blue tiled floor, blue plaster walls with a teal band, wall lanterns, the copper socket works on the
//                     left wall, the armchair, the round rug; the hamster wheel on its red stand, the belt, the dynamo, the generator,
//                     the electrical boxes, the glass power pipes up the wall, across the ceiling and into the socket box.
//                     Returns handles (see the end of room()).
//   outer(scene)      the living room the wall belongs to, at G times the room's scale (a person ~178 studs): wood floor, blue wall,
//                     white skirting, the outlet with the charger in it, the cable, a sofa, a lamp, a plant; the wall's cross-section
//                     (layers of brick, stone and timber) round the little room.
//   hamster()         the Sketchfab "Hamster Walk" (rigged, a walk clip): .pose(t, { speed, freeze }) ; ~3.2 studs long
//   phone(screenTex)  the Sketchfab iPhone, its wallpaper replaced by a canvas: ~15 studs long in the outer scale
// Pure functions of t everywhere (frames render in parallel workers).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, lerp, clamp } from './core.js';
import { canvasTex } from './props.js';

export const G = 30;                       // the outer world's scale against the room's
export const OM = 3.4 * G;                 // one outer metre in studs (102)
export const FLOOR = -30;                  // the outer room's floor (y)
export const RX0 = -22, RX1 = 46, RZ0 = -20, RH = 16;   // the little room: x span, back wall z, ceiling height
export const OUTLET = v3(-34, 4, 0);       // the outlet plate's centre on the wall face
export const WHEEL = { x: 13, y: 8.6, z: -10, r: 6.2, d: 4.2 };
export const DYN = { x: 25, y: 2.3, z: -10, r: 1.9, len: 6.5 };
export const GEN = { x: 35, y: 0, z: -10 };
export const SOCK = v3(-19.5, 8.5, -14);   // the socket box on the left wall's works

const PFIDS = ['armchair-980c7c', 'wall-lantern-abf2b1', 'lounge-sofa-c34b3e', 'floor-houseplant-8fad17', 'floor-lamp-f0ba3f', 'flat-screen-television-97b1f3', 'alcove-bookcase-83894d'];
const PF = new Map();
let HAM = null, PHONE = null;
export async function loadSet831() {
  const ldr = new GLTFLoader();
  await Promise.all([
    ...PFIDS.map(async (id) => PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`))),
    ldr.loadAsync('/web/assets/polyfork/rat-base.glb').then((g) => { HAM = g; }),
    ldr.loadAsync('/web/assets/models/sf831_phone/model.glb').then((g) => { PHONE = g; }),
  ]);
}
// a Polyfork model at s studs a metre
export function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 3.4, parent } = {}) {
  const m = SkeletonUtils.clone(PF.get(id).scene); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  if (parent) parent.add(m);
  return m;
}

const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function box(w, h, d, mat, x, y, z, parent, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
function cyl(r0, r1, h, mat, parent, seg = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }

// ---------------- textures ----------------
function tileTex() {   // blue glazed tiles, uneven glaze, dark grout, a little wear
  const t = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#16324a'; g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = R1(i * 13 + j * 7), x = i * s + 5, y = j * s + 5, q = s - 10;
      const gr = g.createLinearGradient(x, y, x + q, y + q);
      gr.addColorStop(0, `hsl(${203 + k * 10}, ${52 + k * 14}%, ${44 + k * 10}%)`); gr.addColorStop(1, `hsl(${200 + k * 8}, ${48 + k * 10}%, ${34 + k * 8}%)`);
      g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, q, q, 10); g.fill();
      for (let m = 0; m < 26; m++) { g.fillStyle = `rgba(${200 + 50 * R1(m + k * 99)},${190 + 40 * R1(m + 3)},120,${0.05 + 0.1 * R1(m + i)})`; g.beginPath(); g.arc(x + q * R1(m * 3 + i), y + q * R1(m * 5 + j), 3 + 10 * R1(m + j), 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 4, y + 4, q - 8, q - 8, 8); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function plasterTex(base = '#3f84b8', band = null) {
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const a = R1(i) * 0.08; g.fillStyle = R1(i + 7) > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,20,50,${a})`; g.beginPath(); g.arc(R1(i + 1) * w, R1(i + 2) * h, 4 + 22 * R1(i + 3), 0, 7); g.fill(); }
    void band;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function woodTex(base = '#5a3622', planks = 6) {   // floor planks (the outer room)
  const t = canvasTex(1024, 1024, (g, w, h) => {
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const k = R1(p * 11 + 2); g.fillStyle = `hsl(${20 + k * 8}, ${42 + k * 10}%, ${18 + k * 9}%)`; g.fillRect(0, p * ph, w, ph);
      for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${20 + 30 * R1(i + p)},${10 + 10 * R1(i)},0,${0.25 + 0.3 * R1(i + 4)})`; g.lineWidth = 1 + 2.5 * R1(i + 9); const y = p * ph + ph * R1(i * 3 + p); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + 6 * Math.sin(x * 0.01 + i + p)); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, p * ph, w, 3);
      const cut = w * R1(p * 5 + 1); g.fillRect(cut, p * ph, 3, ph);
      g.fillStyle = 'rgba(255,220,180,0.06)'; g.fillRect(0, p * ph + 4, w, ph * 0.3);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// the wall's cut face: layers top to bottom in studs from y0 to y1 ([name, height])
function layerTex(layers, w = 512, hPx = 2048) {
  const total = layers.reduce((a, l) => a + l[1], 0);
  return canvasTex(w, hPx, (g, W, H) => {
    let y = 0;
    for (const [kind, hh] of layers) {
      const ph = hh / total * H;
      if (kind === 'brick') {
        g.fillStyle = '#5b2c1c'; g.fillRect(0, y, W, ph);
        const bh = 34, bw = 110;
        for (let r = 0; r * bh < ph; r++) for (let c = -1; c * bw < W; c++) { const k = R1(r * 31 + c * 7 + y); g.fillStyle = `hsl(${12 + k * 10}, ${55 + k * 10}%, ${30 + k * 12}%)`; g.fillRect(c * bw + (r % 2) * bw / 2 + 3, y + r * bh + 3, bw - 6, bh - 6); }
      } else if (kind === 'stone') {
        g.fillStyle = '#2a2a2e'; g.fillRect(0, y, W, ph);
        for (let i = 0; i < 90; i++) { const k = R1(i + y * 0.1); g.fillStyle = `hsl(${210 + k * 20}, 8%, ${22 + k * 22}%)`; g.beginPath(); g.ellipse(W * R1(i * 3 + 1), y + ph * R1(i * 5 + 2), 18 + 30 * R1(i), 10 + 16 * R1(i + 1), R1(i + 2) * 3, 0, 7); g.fill(); }
      } else if (kind === 'wood') {
        g.fillStyle = '#4a2a16'; g.fillRect(0, y, W, ph);
        for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${90 + 50 * R1(i)},${50 + 20 * R1(i + 1)},20,0.5)`; g.lineWidth = 1 + 3 * R1(i + 2); const yy = y + ph * R1(i * 7); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + 8 * R1(i), W * 0.6, yy - 8 * R1(i + 3), W, yy + 4); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, W, 4); g.fillRect(0, y + ph - 4, W, 4);
      } else if (kind === 'plaster') {
        g.fillStyle = '#e8e4dc'; g.fillRect(0, y, W, ph);
      }
      y += ph;
    }
  });
}
// the phone's charging screen: the ring with the percentage, the bolt of charge rising from the port
export function screenCanvas() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 1300;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = (pct, k, glow) => {
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0a0614'); bg.addColorStop(1, '#130a22'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (k <= 0) { g.fillStyle = '#05030a'; g.fillRect(0, 0, W, H); tex.needsUpdate = true; return; }
    g.globalAlpha = clamp(k * 1.5, 0, 1);
    const cx = W / 2, cy = H * 0.4, r = 175;
    // the charge stream up from the port
    const sg = g.createLinearGradient(0, H, 0, cy + r);
    sg.addColorStop(0, `rgba(255,120,255,${0.9 * glow})`); sg.addColorStop(1, `rgba(140,90,255,${0.6 * glow})`);
    g.fillStyle = sg; g.fillRect(cx - 26, cy + r, 52, H - cy - r);
    g.fillStyle = `rgba(255,255,255,${0.85 * glow})`; g.fillRect(cx - 6, cy + r, 12, H - cy - r);
    // the ring
    g.lineCap = 'round';
    for (const [lw, a, col] of [[46, 0.18, '#a050ff'], [26, 0.5, '#d36bff'], [12, 1, '#ffd2ff']]) {
      g.strokeStyle = col; g.globalAlpha = a * clamp(k * 1.5, 0, 1); g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, pct / 100)); g.stroke();
    }
    g.globalAlpha = 0.25 * clamp(k * 1.5, 0, 1); g.strokeStyle = '#7a4aa8'; g.lineWidth = 20; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.globalAlpha = clamp(k * 1.5, 0, 1);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 120px ITTInter, Arial'; g.fillText(`${Math.round(pct)}`, cx - 22, cy - 6);
    g.font = '900 62px ITTInter, Arial'; g.fillText('%', cx + 92, cy + 14);
    g.font = '700 30px ITTInter, Arial'; g.fillStyle = 'rgba(255,220,255,0.85)'; g.fillText('CHARGING', cx, cy + 92);
    g.globalAlpha = 1; tex.needsUpdate = true;
  };
  draw(25, 0, 0);
  return { tex, draw };
}

// ---------------- the hamster ----------------
// The Polyfork rat (rigged: Idle / Walk / Run) made a golden hamster: rounder (wider, taller, shorter), the tail shrunk away,
// the black coat recoloured (golden orange on the back, cream on the belly and cheeks, the pink paws and ears kept), glossy eyes
// on the head bone, and fur: shells of the same skinned mesh pushed out along the normals, cut out (alphaTest-style discard,
// opaque, depth-written) by a 3D strand noise in bind-pose space.
const FURV = `#include <skinning_vertex>
  transformed += normalize(objectNormal) * uShell;
  vBind = position;`;
export function hamster() {
  const g = new THREE.Group(), m = SkeletonUtils.clone(HAM.scene);
  const inner = new THREE.Group(); inner.add(m); g.add(inner);
  let skinned = null; m.traverse((o) => { if (o.isSkinnedMesh) skinned = o; });
  // recolour the coat (vertex colours)
  const geo = skinned.geometry.clone(); skinned.geometry = geo;
  const col = geo.attributes.color, pos = geo.attributes.position;
  const bb = new THREE.Box3().setFromBufferAttribute(pos), hy = bb.max.y - bb.min.y;
  const c = new THREE.Color(), orange = new THREE.Color('#d9822b'), deep = new THREE.Color('#a8561c'), cream = new THREE.Color('#f3e6cf');
  const nCol = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    if (col) c.setRGB(col.getX(i), col.getY(i), col.getZ(i)); else c.set('#111');
    const hsl = {}; c.getHSL(hsl);
    const y = (pos.getY(i) - bb.min.y) / hy, z = pos.getZ(i), x = pos.getX(i);
    let out;
    if (hsl.l > 0.18 && hsl.s > 0.15) out = new THREE.Color('#f0a7a0');            // ears, paws, nose: pink
    else { const belly = smooth3(0.5, 0.3, y) + (z > bb.max.z * 0.45 ? smooth3(0.62, 0.45, y) : 0); const back = smooth3(0.6, 0.95, y) * 0.6 + Math.abs(x) * 0.0;
      out = orange.clone().lerp(deep, back).lerp(cream, clamp(belly, 0, 1)); }
    nCol[i * 3] = out.r; nCol[i * 3 + 1] = out.g; nCol[i * 3 + 2] = out.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(nCol, 3));
  // smooth the low-poly facets: weld the split vertices, then smooth normals
  { geo.deleteAttribute('normal'); const wg = mergeVertices(geo, 1e-4); skinned.geometry = wg; }
  const baseM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, flatShading: false });
  const sg = skinned.geometry; sg.computeVertexNormals();
  skinned.material = baseM; skinned.castShadow = true; skinned.receiveShadow = true; skinned.frustumCulled = false;
  // fur shells
  const NS = 7, furLen = hy * 0.03;
  for (let k = 1; k <= NS; k++) {
    const u = k / NS, fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    fm.onBeforeCompile = (sh) => {
      sh.uniforms.uShell = { value: furLen * u }; sh.uniforms.uK = { value: u };
      sh.vertexShader = 'uniform float uShell; varying vec3 vBind;\n' + sh.vertexShader.replace('#include <skinning_vertex>', FURV);
      sh.fragmentShader = 'uniform float uK; varying vec3 vBind;\nfloat h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' +
        sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  { vec3 q = vBind * 420.0; float n = h3(floor(q)); vec3 f = fract(q) - 0.5; float r = length(f.xy + f.yz * 0.3); if (n * (1.0 - r * 1.2) < uK * 0.82) discard; diffuseColor.rgb *= mix(0.62, 1.12, uK); }');
    };
    fm.customProgramCacheKey = () => 'fur' + k;
    const shell = new THREE.SkinnedMesh(sg, fm); shell.bind(skinned.skeleton, skinned.bindMatrix); shell.castShadow = k < 3; shell.receiveShadow = true; shell.frustumCulled = false;
    skinned.parent.add(shell); shell.position.copy(skinned.position); shell.quaternion.copy(skinned.quaternion); shell.scale.copy(skinned.scale);
  }
  // shape: rounder, no tail, small round ears
  const bone = (n) => { let b = null; m.traverse((o) => { if (o.isBone && o.name === n) b = o; }); return b; };
  const tail = bone('Tail'); if (tail) tail.scale.setScalar(0.02);
  for (const n of ['LeftEar', 'RightEar']) { const e = bone(n); if (e) e.scale.set(0.75, 0.6, 0.75); }
  const head = bone('Head');
  m.scale.set(1.45, 1.18, 0.66);
  // eyes: glossy black beads on the head bone (placed in setup from the head's bind pose)
  const eyeM = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.05, metalness: 0.2 });
  g.eyes = [0, 1].map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), eyeM); e.castShadow = false; g.add(e); return e; });
  g.head = head; g.inner = inner; g.model = m;
  const clips = HAM.animations || [], by = (n) => clips.find((a) => a.name === n);
  const mix = new THREE.AnimationMixer(m); const act = {}; for (const cl of clips) { act[cl.name] = mix.clipAction(cl); act[cl.name].play(); act[cl.name].weight = 0; }
  g.clipNames = clips.map((x) => x.name); g.dur = (by('Run') || clips[0]).duration;
  // pose(t, { clip, speed, freeze }): one clip at a time, the time from t (pure)
  g.pose = (t, { clip = 'Idle', speed = 1, freeze = null } = {}) => {
    for (const k in act) act[k].weight = k === clip ? 1 : 0;
    const d = by(clip)?.duration || 1; for (const k in act) act[k].time = 0;
    act[clip].time = freeze != null ? freeze % d : (t * speed) % d; mix.update(0);
  };
  g.pose(0);
  return g;
}
const smooth3 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// fit a model: scale so its length along its longest horizontal axis is len, feet on y = 0, centred
export function fit(obj, len) {
  obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj, true), s = b.getSize(v3()), c = b.getCenter(v3());
  const k = len / Math.max(s.x, s.z); obj.scale.multiplyScalar(k); obj.position.x -= c.x * k; obj.position.z -= c.z * k; obj.position.y -= b.min.y * k;
  return { size: s.multiplyScalar(k) };
}

// ---------------- the phone ----------------
export function phone(screenTex) {
  const m = PHONE.scene.clone(true), g = new THREE.Group();
  m.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((mt) => mt.transparent || /Glass/.test(mt.name) && mt.opacity < 1)) { o.visible = false; return; }   // no see-through layers (ghosting rule)
    mats.forEach((mt, i) => { if (/Wallpaper/i.test(mt.name)) { const nm = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, side: THREE.DoubleSide }); if (Array.isArray(o.material)) o.material[i] = nm; else o.material = nm; o.userData.screen = true;
      // flat UVs across the screen (the model's own UVs show only a corner of the wallpaper)
      const g2 = o.geometry.clone(), pa = g2.attributes.position; g2.computeBoundingBox(); const bb = g2.boundingBox, uv = new Float32Array(pa.count * 2);
      for (let k = 0; k < pa.count; k++) { uv[k * 2] = (bb.max.x - pa.getX(k)) / (bb.max.x - bb.min.x); uv[k * 2 + 1] = (pa.getZ(k) - bb.min.z) / (bb.max.z - bb.min.z); }
      g2.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g2.translate(0, 0.0016, 0); /* just above the bezel slab */ o.geometry = g2; } });
  });
  g.add(m); g.model = m;
  return g;
}

// ---------------- the little room ----------------
export function room(scene) {
  const R = new THREE.Group(); scene.add(R);
  const W = RX1 - RX0, cx = (RX0 + RX1) / 2;
  // floor: tiles on a slab
  const tt = tileTex(); tt.repeat.set(W / 16, Math.abs(RZ0) / 16);
  const tileM = std('#ffffff', { map: tt, roughness: 0.32, metalness: 0.05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, -RZ0), tileM); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, RZ0 / 2); floor.receiveShadow = true; R.add(floor);
  // walls (blue plaster), a teal band and a dark cornice; the ceiling
  const pt = plasterTex('#4a8fc2'); pt.repeat.set(W / 7, 2.2);
  const wallM = std('#ffffff', { map: pt, roughness: 0.9 }), bandM = std('#3fa6a0', { roughness: 0.85 }), corM = std('#1d4f6e', { roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, RH), wallM); back.position.set(cx, RH / 2, RZ0); back.receiveShadow = true; R.add(back);
  for (const [x, ry] of [[RX0, Math.PI / 2], [RX1, -Math.PI / 2]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(-RZ0, RH), wallM); s.rotation.y = ry; s.position.set(x, RH / 2, RZ0 / 2); s.receiveShadow = true; R.add(s); }
  box(W, 2.2, 0.3, bandM, cx, RH - 2.4, RZ0 + 0.15, R); box(W, 0.9, 0.9, corM, cx, RH - 0.6, RZ0 + 0.45, R); box(W, 0.6, 0.35, corM, cx, 0.3, RZ0 + 0.18, R);
  for (const x of [RX0 + 0.15, RX1 - 0.15]) { box(0.3, 2.2, -RZ0, bandM, x, RH - 2.4, RZ0 / 2, R); box(0.9, 0.9, -RZ0, corM, x + (x < 0 ? 0.3 : -0.3), RH - 0.6, RZ0 / 2, R); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, -RZ0), std('#2f6f86', { roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, RH, RZ0 / 2); R.add(ceil);
  // the round rug (rings of woven teal)
  // a braided jute rug: soft teal coils, each coil a row of slanted stitches (not a target's hard rings)
  const rugT = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#3d7f78'; g.fillRect(0, 0, w, h);
    for (let r = 500; r > 4; r -= 11) { const k = R1(r), band = r > 470 ? 0 : Math.sin(r * 0.035) > 0.55 ? 1 : 0;
      const n = Math.max(6, Math.floor(r * 0.55));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k, j = R1(r * 7 + i);
        g.strokeStyle = `hsl(${band ? 40 + j * 10 : 170 + j * 10}, ${band ? 18 : 30 + j * 10}%, ${(band ? 62 : 40) + j * 9 - 4}%)`; g.lineWidth = 6.5; g.lineCap = 'round';
        const x = 512 + Math.cos(a) * r, y = 512 + Math.sin(a) * r, tx = -Math.sin(a), ty = Math.cos(a);
        g.beginPath(); g.moveTo(x - tx * 3 - Math.cos(a) * 4, y - ty * 3 - Math.sin(a) * 4); g.lineTo(x + tx * 3 + Math.cos(a) * 4, y + ty * 3 + Math.sin(a) * 4); g.stroke(); } } });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.12, 64), [std('#2c6f6a'), std('#ffffff', { map: rugT, roughness: 1 }), std('#2c6f6a')]); rug.position.set(1.5, 0.06, -6.5); rug.receiveShadow = true; R.add(rug);
  const rug2 = rug.clone(); rug2.scale.setScalar(0.75); rug2.position.set(-12, 0.06, -4); R.add(rug2);
  // the armchair (Polyfork, re-tinted the blue of the reference's leather chair)
  const chair = pf('armchair-980c7c', { x: -8, y: 0, z: -11, ry: 0, s: 3.4 * 1.35, parent: R });
  chair.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); const c = o.material.color; const hsl = {}; c.getHSL(hsl); if (hsl.l > 0.12) o.material.color.setHSL(0.6, 0.45, clamp(hsl.l * 0.75, 0.15, 0.45)); } });
  // wall lanterns (warm) on the back wall
  const lamps = [];
  for (const x of [-14.5, 1.5, 21.5, 40]) { const l = pf('wall-lantern-abf2b1', { x, y: 7.6, z: RZ0, ry: 0, s: 3.4 * 1.2, parent: R }); lamps.push(l); l.traverse((o) => { if (o.isMesh && /glass|light|flame|bulb/i.test(o.material.name)) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffc070'); o.material.emissiveIntensity = 2.5; } }); }
  // the copper socket works on the left: two fat pipes with elbows down to the socket box (the back of the outlet)
  const cu = std('#b8733f', { roughness: 0.32, metalness: 0.85 }), steel = std('#9aa3ad', { roughness: 0.35, metalness: 0.8 }), dark = std('#2b3138', { roughness: 0.5, metalness: 0.4 });
  const sock = new THREE.Group(); sock.position.copy(SOCK); R.add(sock);
  box(3.4, 3.4, 2.2, steel, 0, 0, 0, sock, 0.35); for (const dy of [-0.7, 0.7]) { const h = cyl(0.55, 0.55, 0.4, dark, sock); h.rotation.x = Math.PI / 2; h.position.set(0, dy, 1.15); }
  for (const dx of [-0.9, 0.9]) { const p = cyl(0.42, 0.42, RH - SOCK.y - 1.7, cu, sock, 18); p.position.set(dx, (RH - SOCK.y) / 2 + 0.85, -0.4); const r1 = cyl(0.56, 0.56, 0.4, cu, sock); r1.position.set(dx, 1.9, -0.4); }
  // the socket box connects through the left wall to the outlet: a stub pipe into the wall
  { const p = cyl(0.6, 0.6, 3, cu, sock); p.rotation.z = Math.PI / 2; p.position.set(-2.8, 0, 0); }
  // blue posts with valves along the back wall (the reference's dressing)
  const bluePipe = std('#2c5f9a', { roughness: 0.45, metalness: 0.4 });
  for (const x of [-2.5, 6.5]) { const p = cyl(0.25, 0.25, 9, bluePipe, R); p.position.set(x, 4.5, RZ0 + 0.6); const vh = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 8, 24), bluePipe); vh.position.set(x, 6.2, RZ0 + 1.2); R.add(vh); const tb = cyl(0.25, 0.25, 2.2, bluePipe, R); tb.rotation.z = Math.PI / 2; tb.position.set(x + 1.1, 7.6, RZ0 + 0.6); }
  // ---- the hamster wheel: a deep steel drum (slats inside), a back plate with yellow swirl spokes, on a red stand ----
  const wheel = new THREE.Group(); wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z); R.add(wheel);
  const spin = new THREE.Group(); wheel.add(spin);
  const rimM = std('#b9c2cb', { roughness: 0.28, metalness: 0.9 }), slatM = std('#7d8790', { roughness: 0.35, metalness: 0.85 }), yel = std('#e8c23a', { roughness: 0.35, metalness: 0.5 }), plateM = std('#8f9aa4', { roughness: 0.3, metalness: 0.85 });
  { // the front and back rims
    for (const z of [-WHEEL.d / 2, WHEEL.d / 2]) { const t = new THREE.Mesh(new THREE.TorusGeometry(WHEEL.r, 0.34, 14, 96), rimM); t.position.z = z; t.castShadow = true; spin.add(t); }
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL.r + 0.42, WHEEL.r + 0.42, WHEEL.d * 0.86, 96, 1, true), std('#5d666e', { roughness: 0.4, metalness: 0.85, side: THREE.DoubleSide })); outer.rotation.x = Math.PI / 2; outer.castShadow = true; outer.receiveShadow = true; spin.add(outer);
    // the running slats (the floor inside)
    const sg = new THREE.BoxGeometry(0.55, 0.2, WHEEL.d - 0.3), ns = 64, inst = new THREE.InstancedMesh(sg, slatM, ns); const M = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < ns; i++) { const a = i / ns * Math.PI * 2; q.setFromAxisAngle(v3(0, 0, 1), a + Math.PI / 2); M.compose(v3(Math.cos(a) * (WHEEL.r - 0.05), Math.sin(a) * (WHEEL.r - 0.05), 0), q, v3(1, 1, 1)); inst.setMatrixAt(i, M); }
    inst.castShadow = true; inst.receiveShadow = true; spin.add(inst);
    // the back plate with the yellow swirl spokes and the hub
    const plate = new THREE.Mesh(new THREE.CircleGeometry(WHEEL.r - 0.2, 72), plateM); plate.position.z = -WHEEL.d / 2 + 0.05; plate.receiveShadow = true; spin.add(plate);
    for (let i = 0; i < 9; i++) {
      const a0 = i / 9 * Math.PI * 2, pts = [];
      for (let k = 0; k <= 14; k++) { const u = k / 14, rr = 1.1 + u * (WHEEL.r - 1.6), a = a0 + u * 1.25; pts.push(v3(Math.cos(a) * rr, Math.sin(a) * rr, 0)); }
      const shape = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.32, 6, false); const sp = new THREE.Mesh(shape, yel); sp.scale.set(1, 1, 0.5); sp.position.z = -WHEEL.d / 2 + 0.3; sp.castShadow = true; spin.add(sp);
    }
    const hub = cyl(1.05, 1.05, 0.7, yel, spin, 32); hub.rotation.x = Math.PI / 2; hub.position.z = -WHEEL.d / 2 + 0.4;
    const hub2 = cyl(0.5, 0.5, 0.9, rimM, spin); hub2.rotation.x = Math.PI / 2; hub2.position.z = -WHEEL.d / 2 + 0.6;
    // a groove pulley on the back for the belt
    const pul = cyl(WHEEL.r * 0.52, WHEEL.r * 0.52, 0.8, std('#3b4248', { roughness: 0.4, metalness: 0.8 }), spin, 64); pul.rotation.x = Math.PI / 2; pul.position.z = DYN.z - DYN.len / 2 - 0.5 - WHEEL.z;
  }
  // the stand: a red-brown block base and two struts to the axle (behind)
  const redM = std('#7a2a1e', { roughness: 0.55, metalness: 0.2 }), trimM = std('#c9a24a', { roughness: 0.4, metalness: 0.7 });
  const stand = new THREE.Group(); stand.position.set(WHEEL.x, 0, WHEEL.z); R.add(stand);
  box(9.5, 1.7, 6.8, redM, 0, 0.85, 0, stand, 0.25); box(9.9, 0.25, 7.2, trimM, 0, 1.75, 0, stand);
  for (const sx of [-1, 1]) { const st = box(0.9, WHEEL.y - 1.6, 0.9, redM, sx * 1.6, (WHEEL.y + 1.6) / 2, -WHEEL.d / 2 - 1.8, stand); st.rotation.z = sx * 0.25; }
  { const ax = cyl(0.42, 0.42, 3.4, rimM, stand); ax.rotation.x = Math.PI / 2; ax.position.set(0, WHEEL.y, -WHEEL.d / 2 - 2.0); }
  // ---- the dynamo: steel end caps, a cage of bars, the copper coil inside (glows blue when charged), the pulley ----
  const dyn = new THREE.Group(); dyn.position.set(DYN.x, DYN.y, DYN.z); R.add(dyn);
  const dspin = new THREE.Group(); dyn.add(dspin);
  const coilM = new THREE.MeshStandardMaterial({ color: '#b86a32', roughness: 0.35, metalness: 0.8, emissive: new THREE.Color('#40b8ff'), emissiveIntensity: 0 });
  { for (const z of [-DYN.len / 2, DYN.len / 2]) { const c = cyl(DYN.r + 0.25, DYN.r + 0.25, 0.6, steel, dyn, 40); c.rotation.x = Math.PI / 2; c.position.z = z; const bolt = cyl(0.7, 0.7, 0.8, dark, dyn); bolt.rotation.x = Math.PI / 2; bolt.position.z = z * 1.08; }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = cyl(0.13, 0.13, DYN.len, steel, dyn, 8); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * DYN.r, Math.sin(a) * DYN.r, 0); }
    const coil = new THREE.Mesh(new THREE.TorusGeometry(DYN.r * 0.62, 0.22, 8, 40), coilM); for (let i = 0; i < 9; i++) { const k = coil.clone(); k.position.z = -DYN.len / 2 + 0.8 + i * (DYN.len - 1.6) / 8; dspin.add(k); }
    const core = cyl(DYN.r * 0.42, DYN.r * 0.42, DYN.len - 0.8, coilM, dspin, 24); core.rotation.x = Math.PI / 2;
    const pu = cyl(1.3, 1.3, 0.7, std('#3b4248', { roughness: 0.4, metalness: 0.8 }), dspin, 40); pu.rotation.x = Math.PI / 2; pu.position.z = -DYN.len / 2 - 0.5;
    box(DYN.len + 1, 0.9, 3.4, redM, 0, -DYN.y + 0.45, 0, dyn, 0.2);
    for (const z of [-DYN.len / 2, DYN.len / 2]) box(1, DYN.y - 0.9, 1.2, redM, 0, -DYN.y / 2 + 0.45, z, dyn).position.x = 0;
  }
  dyn.rotation.y = 0;
  // the belt: wheel pulley (behind the wheel) to the dynamo pulley; a dashed rubber loop whose dashes run with the wheel
  const beltT = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d2f34'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h); });
  beltT.wrapS = beltT.wrapT = THREE.RepeatWrapping;
  const beltM = std('#ffffff', { map: beltT, roughness: 0.75 });
  const belt = (() => {
    const a = v3(WHEEL.x, WHEEL.y, 0), ra = WHEEL.r * 0.52 + 0.15, b = v3(DYN.x, DYN.y, 0), rb = 1.45;
    // the loop round both pulleys: the convex hull of points on the two circles (an open belt)
    const cand = []; for (let k = 0; k < 96; k++) { const t = k / 96 * Math.PI * 2; cand.push([a.x + Math.cos(t) * ra, a.y + Math.sin(t) * ra]); cand.push([b.x + Math.cos(t) * rb, b.y + Math.sin(t) * rb]); }
    cand.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const lo = [], hi = []; for (const p of cand) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = cand.length - 1; i >= 0; i--) { const p = cand[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    const hull = lo.slice(0, -1).concat(hi.slice(0, -1)), pts = hull.map((p) => v3(p[0], p[1], 0));
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.28, 6, true), beltM); m.scale.set(1, 1, 2.4); m.castShadow = true;
    m.position.z = DYN.z - DYN.len / 2 - 0.5; m.userData.len = curve.getLength(); return m;
  })();
  R.add(belt);
  // ---- the generator: a yellow / orange casing with open windows onto a glowing blue core; the electrical boxes behind ----
  const gen = new THREE.Group(); gen.position.set(GEN.x, 0, GEN.z); R.add(gen);
  const yM = std('#f0a81c', { roughness: 0.45, metalness: 0.3 }), oM = std('#d8641c', { roughness: 0.45, metalness: 0.3 }), whM = std('#e9eef2', { roughness: 0.5 });
  const genCore = new THREE.MeshStandardMaterial({ color: '#0b2a48', roughness: 0.3, metalness: 0.2, emissive: new THREE.Color('#2fa6ff'), emissiveIntensity: 0 });
  {
    box(10, 1, 7, std('#2a3540', { roughness: 0.6, metalness: 0.5 }), 0, 0.5, 0, gen, 0.2);
    // the core (a drum of glowing windings)
    const core = cyl(2.6, 2.6, 6.4, genCore, gen, 40); core.rotation.z = Math.PI / 2; core.position.set(0, 4.2, 0);
    for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.18, 8, 40), genCore); r.rotation.y = Math.PI / 2; r.position.set(-2.8 + i * 0.93, 4.2, 0); gen.add(r); }
    // the casing: two end housings (yellow), a top band and frame bars (orange); open between them so the core shows
    for (const sx of [-1, 1]) { box(2.2, 6.8, 6.6, yM, sx * 4.2, 4.4, 0, gen, 0.5); box(2.4, 1.2, 6.8, oM, sx * 4.2, 7.6, 0, gen, 0.3); const cap = cyl(1.4, 1.4, 0.6, whM, gen, 32); cap.rotation.z = Math.PI / 2; cap.position.set(sx * 5.4, 4.2, 0); }
    for (const z of [-2.9, 2.9]) for (const y of [1.5, 7.2]) box(6.4, 0.5, 0.5, oM, 0, y, z, gen, 0.15);
    for (const x of [-1.6, 1.6]) for (const z of [-2.9, 2.9]) box(0.4, 5.8, 0.4, oM, x, 4.3, z, gen, 0.1);
    // a lamp on top, a gauge on the front
    const bulbM = new THREE.MeshStandardMaterial({ color: '#cfe9ff', emissive: new THREE.Color('#6cc6ff'), emissiveIntensity: 0.4, roughness: 0.2 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), bulbM); bulb.position.set(0, 8.7, 0); gen.add(bulb); gen.userData.bulb = bulbM;
    const gauge = cyl(0.9, 0.9, 0.3, whM, gen, 32); gauge.rotation.x = Math.PI / 2; gauge.position.set(4.2, 5.6, 3.4);
    const needle = box(0.08, 0.7, 0.05, std('#d22'), 4.2, 5.9, 3.58, gen); gen.userData.needle = needle;
  }
  // the electrical boxes on the back wall above it (grey, yellow warning triangles)
  const ebox = [];
  for (const dx of [-3.3, 0.6]) {
    const b = new THREE.Group(); b.position.set(GEN.x + dx, 10.6, RZ0 + 0.9); R.add(b); ebox.push(b);
    box(3.4, 4.2, 1.6, std('#b9c0c6', { roughness: 0.5, metalness: 0.5 }), 0, 0, 0, b, 0.15);
    const warn = canvasTex(128, 128, (g) => { g.fillStyle = '#f2c21a'; g.beginPath(); g.moveTo(64, 8); g.lineTo(122, 116); g.lineTo(6, 116); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(70, 34); g.lineTo(48, 78); g.lineTo(64, 78); g.lineTo(56, 104); g.lineTo(82, 62); g.lineTo(66, 62); g.closePath(); g.fill(); });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), std('#ffffff', { map: warn, roughness: 0.5 })); w.position.set(0, 0.6, 0.82); b.add(w);
    for (const sx of [-1, 1]) box(0.25, 0.25, 0.25, dark, sx * 1.3, -1.6, 0.85, b);
  }
  // the cable from the generator up into the boxes
  { const p = cyl(0.3, 0.3, 4.6, dark, R); p.position.set(GEN.x - 1.4, 8.6, RZ0 + 0.9); }
  // ---- the power pipes: glass tubes with a glowing core (dark until the charge runs through) and copper elbows ----
  // the path: up from the generator's right end, along the back wall, under the ceiling to the left, down to the socket box
  const PIPE = [v3(GEN.x + 5.4, 4.2, GEN.z), v3(GEN.x + 8.5, 4.2, GEN.z), v3(GEN.x + 8.5, 4.2, RZ0 + 1.6), v3(GEN.x + 8.5, RH - 1.6, RZ0 + 1.6),
    v3(GEN.x + 8.5, RH - 1.6, -6), v3(SOCK.x + 0.9, RH - 1.6, -6), v3(SOCK.x + 0.9, RH - 1.6, SOCK.z - 0.4)];
  const segLen = []; let total = 0; for (let i = 1; i < PIPE.length; i++) { const l = PIPE[i].distanceTo(PIPE[i - 1]); segLen.push(l); total += l; }
  const glassM = new THREE.MeshStandardMaterial({ color: '#7fb6d6', roughness: 0.08, metalness: 0.3 });
  const coreM = new THREE.ShaderMaterial({ uniforms: { uFront: { value: -1 }, uLen: { value: total }, uT: { value: 0 }, uOn: { value: 0 } }, toneMapped: false,
    vertexShader: 'attribute float aS; varying float vS; varying vec3 vN; varying vec3 vV; void main(){ vS = aS; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uFront; uniform float uT; uniform float uOn; varying float vS; varying vec3 vN; varying vec3 vV;
      float h(float x){ return fract(sin(x*12.9898)*43758.5453); }
      void main(){ float lit = (1.0 - smoothstep(uFront - 1.5, uFront + 0.5, vS)) * uOn; float fl = 0.75 + 0.25 * sin(vS*3.1 - uT*40.0) * sin(vS*1.3 + uT*23.0);
        float rim = pow(clamp(1.0 - abs(dot(normalize(vN), vV)), 0.0, 1.0), 1.6);
        vec3 dark = vec3(0.10, 0.20, 0.28) + rim * vec3(0.25, 0.45, 0.6);
        vec3 hot = mix(vec3(0.35, 0.75, 1.6), vec3(2.6, 3.0, 3.4), pow(1.0 - rim, 3.0)) * fl;
        float hd = (vS - uFront) * 0.7; float head = exp(-hd * hd) * uOn; hot += vec3(2.0, 2.4, 3.0) * head;
        gl_FragColor = vec4(mix(dark, hot, lit), 1.0); }` });
  const pipes = new THREE.Group(); R.add(pipes);
  { let s0 = 0;
    for (let i = 1; i < PIPE.length; i++) {
      const a = PIPE[i - 1], b = PIPE[i], l = segLen[i - 1], dir = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir);
      const g = new THREE.CylinderGeometry(0.62, 0.62, l, 24, Math.max(2, Math.ceil(l * 2)), true); const pa = g.attributes.position, aS = new Float32Array(pa.count);
      for (let k = 0; k < pa.count; k++) aS[k] = s0 + (pa.getY(k) + l / 2);
      g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
      const core = new THREE.Mesh(g, coreM); core.quaternion.copy(q); core.position.copy(a).add(b).multiplyScalar(0.5); pipes.add(core);
      // glass sleeve rings and copper clamps along it
      for (let k = 1; k < l / 2.2; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 8, 24), cu); c.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2)); c.position.copy(a).addScaledVector(dir, k * 2.2); pipes.add(c); }
      // the elbow at the joint
      if (i < PIPE.length - 1) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), cu); e.position.copy(b); e.castShadow = true; pipes.add(e); }
      s0 += l;
    }
  }
  void glassM;
  // a pipe flange where it meets the generator and the socket box
  for (const p of [PIPE[0], PIPE[PIPE.length - 1]]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), cu); f.position.copy(p); pipes.add(f); }
  // cast / receive
  R.traverse((o) => { if (o.isMesh && o.material !== coreM) { o.castShadow = o.castShadow ?? true; o.receiveShadow = true; } });
  // the pipe path for effects: a point s studs along it
  const along = (s) => { s = clamp(s, 0, total); for (let i = 1; i < PIPE.length; i++) { const l = segLen[i - 1]; if (s <= l) return PIPE[i - 1].clone().lerp(PIPE[i], s / l); s -= l; } return PIPE[PIPE.length - 1].clone(); };
  return { group: R, wheel, spin, dyn, dspin, coilM, belt, beltT, gen, genCore, ebox, pipes, coreM, pipeLen: total, along, PIPE, chair, rug, lamps, sock };
}

// ---------------- the outer room (the living room), G times bigger ----------------
export function outer(scene) {
  const O = new THREE.Group(); scene.add(O);
  // floor: planks
  const wt = woodTex(); wt.repeat.set(10, 10); wt.rotation = Math.PI / 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), std('#ffffff', { map: wt, roughness: 0.42, metalness: 0.05 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, 3000); floor.receiveShadow = true; O.add(floor);
  // the wall: blue plaster on the drywall's face (z = 0) left and right of the cut; above it
  const pt = plasterTex('#3d7fc0'); pt.repeat.set(12, 6);
  const wallM = std('#ffffff', { map: pt, roughness: 0.85 });
  const CUT = { x0: -23, x1: 49, y1: 44 };
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1600), wallM); wallL.position.set(CUT.x0 - 1500, FLOOR + 800, 0); wallL.receiveShadow = true; O.add(wallL);
  const wallR = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1600), wallM); wallR.position.set(CUT.x1 + 1500, FLOOR + 800, 0); wallR.receiveShadow = true; O.add(wallR);
  const wallT = new THREE.Mesh(new THREE.PlaneGeometry(CUT.x1 - CUT.x0, 1600 - (CUT.y1 - FLOOR)), wallM); wallT.position.set((CUT.x0 + CUT.x1) / 2, CUT.y1 + (1600 - (CUT.y1 - FLOOR)) / 2, 0); O.add(wallT);
  // the white skirting board (left and right of the cut)
  const skM = std('#f4f4f2', { roughness: 0.4 });
  for (const [x0, x1] of [[-3000, CUT.x0], [CUT.x1, 3000]]) { box(x1 - x0, 12, 2.2, skM, (x0 + x1) / 2, FLOOR + 6, 1.1, O, 0.5); box(x1 - x0, 1.4, 2.6, skM, (x0 + x1) / 2, FLOOR + 12.4, 1.3, O, 0.4); }
  // the cut: the drywall's white edge (1.5 thick) round the opening, and the layered section behind
  const dwM = std('#ecebe6', { roughness: 0.9 });
  box(1.4, CUT.y1 - FLOOR, 1.6, dwM, CUT.x0 - 0.7, (CUT.y1 + FLOOR) / 2, -0.8, O); box(1.4, CUT.y1 - FLOOR, 1.6, dwM, CUT.x1 + 0.7, (CUT.y1 + FLOOR) / 2, -0.8, O);
  box(CUT.x1 - CUT.x0 + 2.8, 1.4, 1.6, dwM, (CUT.x0 + CUT.x1) / 2, CUT.y1 + 0.7, -0.8, O);
  // the section face (z = -1.6): above the room and below it, and the strips beside it
  const secM = (layers, rep) => { const t = layerTex(layers); t.wrapS = THREE.RepeatWrapping; t.repeat.set(rep, 1); return std('#ffffff', { map: t, roughness: 0.9 }); };
  const above = new THREE.Mesh(new THREE.PlaneGeometry(CUT.x1 - CUT.x0, CUT.y1 - RH), secM([['brick', 10], ['wood', 3.5], ['stone', 5], ['wood', 3.5], ['plaster', 0.6]], 3));
  above.position.set((CUT.x0 + CUT.x1) / 2, (CUT.y1 + RH) / 2, -1.6); O.add(above);
  const below = new THREE.Mesh(new THREE.PlaneGeometry(CUT.x1 - CUT.x0, -FLOOR), secM([['wood', 3.2], ['stone', 6], ['wood', 3], ['brick', 17.8]], 3));
  below.position.set((CUT.x0 + CUT.x1) / 2, FLOOR / 2, -1.6); O.add(below);
  for (const [x0, x1] of [[CUT.x0, RX0], [RX1, CUT.x1]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, RH), secM([['brick', 1]], 0.2)); s.position.set((x0 + x1) / 2, RH / 2, -1.6); O.add(s); }
  // the front edge of the room's floor slab and the room's ceiling slab between the section and the room (z -1.6..0 is open air)
  // the outlet: a white plate with two sockets
  const plateM = std('#f6f6f4', { roughness: 0.3 }), holeM = std('#1a1a1a', { roughness: 0.6 });
  const outlet = new THREE.Group(); outlet.position.copy(OUTLET); O.add(outlet);
  box(8.4, 13, 0.6, plateM, 0, 0, 0.3, outlet, 0.4);
  for (const dy of [-3, 3]) { const f = box(4.6, 4.6, 0.5, plateM, 0, dy, 0.75, outlet, 0.9); void f; for (const dx of [-0.9, 0.9]) box(0.35, 1.4, 0.2, holeM, dx, dy + 0.4, 1.0, outlet); const gnd = cyl(0.4, 0.4, 0.2, holeM, outlet, 16); gnd.rotation.x = Math.PI / 2; gnd.position.set(0, dy - 1.2, 1.0); }
  const screwM = std('#d9d9d6', { roughness: 0.3, metalness: 0.7 }); { const sc = cyl(0.35, 0.35, 0.2, screwM, outlet, 16); sc.rotation.x = Math.PI / 2; sc.position.set(0, 0, 0.7); }
  // the charger: a white brick with a cable; plugged into the lower socket (its prongs in the slots)
  const charger = new THREE.Group(); O.add(charger);
  box(5.4, 6.2, 5.2, std('#fbfbf9', { roughness: 0.28 }), 0, 0, 2.6, charger, 0.9);
  for (const dx of [-0.9, 0.9]) box(0.25, 1.2, 1.6, std('#c8c8c8', { roughness: 0.25, metalness: 0.9 }), dx, 0.4, -0.8, charger);
  charger.userData.port = v3(0, -3.1, 2.6);
  // a living room: the sofa against the far wall behind the guy, a lamp, a plant, a TV (G times the Polyfork size)
  const s = 3.4 * G;
  pf('lounge-sofa-c34b3e', { x: -330, y: FLOOR, z: 560, ry: Math.PI, s, parent: O });
  pf('floor-houseplant-8fad17', { x: -600, y: FLOOR, z: 540, ry: 0.4, s, parent: O });
  pf('floor-lamp-f0ba3f', { x: -10, y: FLOOR, z: 570, ry: 0, s, parent: O });
  pf('alcove-bookcase-83894d', { x: 330, y: FLOOR, z: 600, ry: Math.PI, s, parent: O });
  pf('flat-screen-television-97b1f3', { x: 300, y: FLOOR, z: 40, ry: 0, s, parent: O });
  pf('floor-houseplant-8fad17', { x: 520, y: FLOOR, z: 90, ry: 1.2, s: s * 0.9, parent: O });
  // the far wall (behind the camera in the wall shots; seen behind the guy): darker navy, a window glow
  const farM = std('#203e7a', { roughness: 0.9 });
  const far = new THREE.Mesh(new THREE.PlaneGeometry(1500, 300), farM); far.position.set(0, FLOOR + 150, 630); far.rotation.y = Math.PI; O.add(far);
  for (const x of [-720, 720]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(640, 300), farM); sw.position.set(x, FLOOR + 150, 315); sw.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; O.add(sw); }
  const winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.72, 1.1), toneMapped: false });
  for (const x of [-560, 560]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(110, 150), winM); w.position.set(x, FLOOR + 160, 628); w.rotation.y = Math.PI; O.add(w); }
  const ceilO = new THREE.Mesh(new THREE.PlaneGeometry(1500, 700), std('#e9edf6', { roughness: 0.95 })); ceilO.rotation.x = Math.PI / 2; ceilO.position.set(0, FLOOR + 280, 315); O.add(ceilO);
  O.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
  return { group: O, outlet, charger, CUT };
}
