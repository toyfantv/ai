// Episode 765 (UNH-006 "How to Politely Return a Late Library Book"): the sets and props.
// Polyfork models (credits: web/assets/polyfork/LICENCE_ep765.md): the Open Plan kit (bedroom: bed, desk, chair, wardrobe,
// rug, lamps; the horse's sitting room), the Neighborhood kit (pavement, street, trees, street lights) and single assets in
// web/assets/polyfork/ (library shelves, double-sided stacks, book trolley, hand cart, shopfronts, the
// classical front of the library). The villagers' props (apples, the giant cherry, the bell bag, the service tent) come from
// engine/acnh.js loadProp (local models, never committed). Built here in code: the room shells, the glass dome and its
// shards, the apple avalanche (instanced, a pure function of t), the hardback with its beacon, the searchlight, the date
// stamp, the FINE split-flap board, the giant books and shelves with blinking beacons, the forehead stamp, the tote bag.
//   const L = await librarySets(scene, { unit });   L.bed / L.street / L.lib / L.yard / L.stacks / L.home are the set groups
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, clamp, smooth, lerp } from './core.js';
import { S } from './shadowtown.js';
import { loadProp } from './acnh.js';
import * as K from './vfxkit/index.js';

const OPK = '/web/assets/pfkits/openplan/', NBK = '/web/assets/pfkits/neighborhood/';
const OP = ['bed', 'office-desk', 'office-chair', 'wardrobe', 'wool-rug', 'framed-art', 'table-lamp', 'bedside-table', 'curtain-panel', 'floor-lamp',
  'lounge-armchair', 'side-table', 'pendant-light', 'living-sofa', 'coffee-table', 'floor-houseplant'];
const NB = ['sidewalk-slab-tile', 'residential-street-tile', 'broad-canopy-shade-tree', 'ornamental-front-yard-tree', 'cobra-head-street-light',
  'trimmed-foundation-shrub', 'picket-fence-run', 'garden-birdbath', 'yard-sign'];
const PFS = ['library-shelf-run-570904', 'library-book-stack-double-ce8d7f', 'book-trolley-18b1e1', 'wooden-hand-cart-3ae5b5',
  'village-shopfront-d3088e', 'corner-shop-5aec8c', 'two-storey-shophouse-183790', 'fountain-house-cbda2f'];
const KM = new Map();

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const imgTex = (url) => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const bboxOf = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

// a kit or Polyfork part placed with its bounding box: x/z = where its footprint centre goes, y = floor; ry first
function put(src, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent, alignY = true } = {}) {
  const m = src.clone(true); m.scale.setScalar(S * s); m.rotation.y = ry; m.position.set(0, 0, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const b = bboxOf(m), c = b.getCenter(v3());
  m.position.set(x - c.x, alignY ? y - b.min.y : y, z - c.z);
  if (parent) parent.add(m);
  m.userData.size = b.getSize(v3());
  return m;
}
const kit = (k, o) => put(KM.get(k), o);

// ---------------------------------------------------------------- props
// the hardback: dark green cloth, cream pages, a gold spine label; .beacon = the red police beacon on its spine
export function hardback({ w = 1.25, h = 1.7, d = 0.42, cloth = '#2f5d4a', title = 'OVERDUE' } = {}) {
  const g = new THREE.Group();
  const coverTex = canvasTex(256, 360, (c, W, H) => { c.fillStyle = cloth; c.fillRect(0, 0, W, H); c.strokeStyle = '#d9b860'; c.lineWidth = 6; c.strokeRect(18, 18, W - 36, H - 36); c.fillStyle = '#d9b860'; c.font = 'bold 34px Georgia'; c.textAlign = 'center'; c.fillText('THE', W / 2, 140); c.fillText('NOVEL', W / 2, 186); });
  const spineTex = canvasTex(64, 360, (c, W, H) => { c.fillStyle = cloth; c.fillRect(0, 0, W, H); c.fillStyle = '#f2eedf'; c.fillRect(8, 250, W - 16, 70); c.fillStyle = '#222'; c.font = 'bold 18px Arial'; c.textAlign = 'center'; c.fillText('823', W / 2, 278); c.fillText('LIB', W / 2, 304); });
  const clothM = std(cloth, { roughness: 0.75 }), cover = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.75 }), spine = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.75 });
  // board covers (+z front, -z back), spine at -x
  const body = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), [std('#efe6cf', { roughness: 0.9 }), spine, std('#efe6cf', { roughness: 0.9 }), std('#efe6cf', { roughness: 0.9 }), cover, clothM]);
  // a box d (x) by h (y) by w (z)? keep it simple: the book stands with its spine facing -x, covers on +-z
  body.geometry = new THREE.BoxGeometry(d, h, w); body.material = [std('#efe6cf', { roughness: 0.9 }), spine, std('#efe6cf', { roughness: 0.9 }), std('#efe6cf', { roughness: 0.9 }), cover, cover];
  body.castShadow = true; body.receiveShadow = true; body.position.y = h / 2; g.add(body);
  g.userData.dims = { w, h, d };
  g.beacon = beacon(0.42); g.beacon.position.set(-d / 2 - 0.02, h * 0.62, 0); g.beacon.rotation.z = Math.PI / 2; g.add(g.beacon);
  return g;
}

// a small red police beacon (a dome on a black base), its own rotating red spot light; .set(on 0..1, angle, blink 0..1)
export function beacon(r = 0.45, { light = true, range = 26 } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.15, r * 0.35, 24), std('#1c1c20', { roughness: 0.5 })); base.position.y = r * 0.17; g.add(base);
  const domeM = new THREE.MeshStandardMaterial({ color: '#e8160e', emissive: '#d80c04', emissiveIntensity: 1.0, roughness: 0.25, transparent: true, opacity: 0.92 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.position.y = r * 0.35; dome.scale.y = 1.15; g.add(dome);
  const rot = new THREE.Group(); rot.position.y = r * 0.75; g.add(rot);
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.9, r * 0.8), new THREE.MeshBasicMaterial({ color: '#ffd0c0', side: THREE.DoubleSide, toneMapped: false })); refl.position.z = 0.02; rot.add(refl);
  let spot = null;
  if (light) {
    spot = new THREE.SpotLight('#ff2a14', 0, range, 0.55, 0.65, 1.2); spot.castShadow = false;
    const tg = new THREE.Object3D(); tg.position.set(0, -0.2, 6); rot.add(tg); spot.target = tg; rot.add(spot);
  }
  g.domeM = domeM; g.spot = spot; g.rot = rot;
  g.set = (on, ang, k = 1) => {
    g.visible = on > 0.001; rot.rotation.y = ang;
    domeM.emissiveIntensity = 0.2 + 0.85 * on * k; refl.material.color.setRGB(1, 0.8, 0.75).multiplyScalar(0.3 + 1.6 * on * k);
    if (spot) spot.intensity = 55 * on * k;
  };
  g.set(1, 0);
  return g;
}

// the handheld searchlight: a drum lamp, a soft volumetric cone and a real (shadow-casting) spot light
export function searchlight({ len = 40, r0 = 0.5, r1 = 7, shadows = true, color = '#fff4dc' } = {}) {
  const g = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.9, 20), std('#3a3f47', { roughness: 0.4, metalness: 0.5 })); drum.rotation.x = Math.PI / 2; g.add(drum);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); lens.position.z = 0.46; g.add(lens);
  const handle = box(0.16, 0.6, 0.16, std('#222'), 0, -0.55, -0.1, g); handle.castShadow = false;
  const coneG = new THREE.CylinderGeometry(r0, r1, len, 32, 1, true); coneG.translate(0, -len / 2, 0); coneG.rotateX(-Math.PI / 2);
  const coneM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, amount: { value: 0.12 }, len: { value: len } },
    vertexShader: 'varying vec3 n, v; varying float h; void main(){ h = -position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 n, v; varying float h; uniform vec3 color; uniform float amount, len; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 1.6); float f = (1.0 - smoothstep(0.0, len, h)) * smoothstep(0.0, 1.5, h); gl_FragColor = vec4(color, e * amount * f); }' });
  const cone = new THREE.Mesh(coneG, coneM); cone.position.z = 0.45; cone.rotation.y = Math.PI; cone.userData.noAO = true; g.add(cone);
  // the cone points along +z: rotateX(-PI/2) took -y to +z? keep a check: the light below decides what is lit
  const spot = new THREE.SpotLight(color, 0, len * 1.6, Math.atan(r1 / len) * 1.05, 0.45, 1.0);
  spot.castShadow = shadows; if (shadows) { spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0008; spot.shadow.camera.near = 1; spot.shadow.camera.far = len * 1.7; }
  const tg = new THREE.Object3D(); tg.position.set(0, 0, 10); g.add(tg); spot.target = tg; spot.position.z = 0.3; g.add(spot);
  g.cone = cone; g.coneM = coneM; g.spot = spot;
  g.aim = (from, to, I = 260, amt = 0.12) => { g.position.copy(from); g.lookAt(to); spot.intensity = I; coneM.uniforms.amount.value = amt; };
  return g;
}

// the date stamp: a wooden knob and handle, a black body, a red rubber foot (the foot at y = 0)
export function dateStamp(s = 1) {
  const g = new THREE.Group(); const wood = std('#8a5a32', { roughness: 0.55 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 16, 12), wood); knob.position.y = 1.35 * s; g.add(knob);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.17 * s, 0.6 * s, 12), wood); neck.position.y = 1.0 * s; g.add(neck);
  box(0.9 * s, 0.38 * s, 0.6 * s, std('#26262b', { roughness: 0.4, metalness: 0.3 }), 0, 0.55 * s, 0, g);
  box(0.62 * s, 0.25 * s, 0.5 * s, std('#3e4048', { roughness: 0.3, metalness: 0.7 }), 0, 0.28 * s, 0, g);
  box(0.8 * s, 0.12 * s, 0.52 * s, std('#b3202a', { roughness: 0.7 }), 0, 0.06 * s, 0, g);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// the forehead stamp: DUE + a date in red ink, a little smudged; a decal plane facing +z
export function dueDecal(w = 1.0) {
  const t = canvasTex(512, 200, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-0.06);
    c.strokeStyle = 'rgba(200,20,30,0.9)'; c.lineWidth = 12; c.strokeRect(-230, -80, 460, 160);
    c.fillStyle = 'rgba(205,22,32,0.92)'; c.font = '900 64px ITTInter'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('DUE 12 DEC', 0, 4); c.restore();
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(0,0,0,0.0)'; c.clearRect(hash(i) * W, hash(i + 7) * H, 3, 3); }   // little ink gaps
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 200 / 512), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.renderOrder = 3; return m;
}

// a shoulder tote bag (canvas, a strap), with an optional spine label (a library call number)
export function toteBag() {
  const g = new THREE.Group();
  const labTex = canvasTex(160, 220, (c, W, H) => { c.fillStyle = '#16161a'; c.fillRect(0, 0, W, H); c.fillStyle = '#ff7ab6'; c.font = '900 40px ITTInter'; c.textAlign = 'center'; c.fillText('✦', W / 2, 70); c.fillStyle = '#e8e2d4'; c.font = '900 22px ITTInter'; c.fillText('NO', W / 2, 120); c.fillText('THANKS', W / 2, 150); });
  const bagM = std('#1e1e24', { roughness: 0.9 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 1.3), [bagM, bagM, bagM, bagM, bagM, new THREE.MeshStandardMaterial({ map: labTex, roughness: 0.9 })]); bag.castShadow = true; g.add(bag);
  bag.material = [new THREE.MeshStandardMaterial({ map: labTex, roughness: 0.9 }), bagM, bagM, bagM, bagM, bagM];   // +x face shows the print
  const strap = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 30, Math.PI), std('#1e1e24')); strap.rotation.y = Math.PI / 2; strap.position.y = 0.7; g.add(strap);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshStandardMaterial({ map: canvasTex(150, 200, (c, W, H) => { c.fillStyle = '#f6f2e6'; c.fillRect(0, 0, W, H); c.strokeStyle = '#b8b0a0'; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = '#1b1b1b'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('YOU', W / 2, 62); c.fillText('765', W / 2, 110); c.fillText('.06', W / 2, 156); }), roughness: 0.8 }));
  label.position.set(0.26, -0.2, 0); label.rotation.y = Math.PI / 2; g.add(label); g.label = label;
  return g;
}

// a giant book (the size of a person): cover colour, a spine label, its own blinking beacon on top of the spine
export function giantBook(i, { h = 6.2, w = 4.2, d = 1.7, beaconOn = true } = {}) {
  const cols = ['#7a1f2b', '#22406b', '#2f5d4a', '#6b4a1f', '#4b2a6b', '#1f5f63', '#8a5a14', '#3b3b44'];
  const col = cols[i % cols.length];
  const spineTex = canvasTex(96, 360, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = '#d9b860'; c.fillRect(0, 28, W, 6); c.fillRect(0, H - 34, W, 6); c.fillStyle = '#f2eedf'; c.fillRect(12, 230, W - 24, 70); c.fillStyle = '#222'; c.font = 'bold 22px Arial'; c.textAlign = 'center'; c.fillText(String(100 + ((i * 37) % 900)), W / 2, 260); c.fillText('.' + (i % 90 + 10), W / 2, 288); });
  const page = std('#efe6cf', { roughness: 0.9 }), clothM = std(col, { roughness: 0.7 }), sp = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.7 });
  // spine faces +z (out of the shelf), the book's width runs into the shelf (z), its thickness along x
  const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), [clothM, clothM, page, page, sp, page]);
  b.position.y = h / 2; b.castShadow = true; b.receiveShadow = true;
  const g = new THREE.Group(); g.add(b); g.userData.dims = { h, w, d };
  if (beaconOn) { g.beacon = beacon(0.42, { light: false }); g.beacon.position.set(0, h, w / 2 - 0.55); g.add(g.beacon); }
  return g;
}

// the FINE board: a split-flap display (four cells) under a FINE header with an apple icon; .show(t, flips) draws it
export function fineBoard() {
  const W = 1024, H = 720, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.Group();
  const frame = box(8.4, 6.2, 0.5, std('#2b2420', { roughness: 0.5 }), 0, 0, -0.26, g);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 5.55), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.22 }));
  face.position.z = 0.01; g.add(face);
  for (const x of [-2.6, 2.6]) { const ch = box(0.08, 9, 0.08, std('#8c8c90', { metalness: 0.8, roughness: 0.3 }), x, 7.6, -0.2, g); ch.castShadow = false; }
  const apple = (x, y, r) => { c.fillStyle = '#d8262b'; c.beginPath(); c.arc(x - r * 0.42, y, r * 0.72, 0, Math.PI * 2); c.arc(x + r * 0.42, y, r * 0.72, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5a3a1a'; c.fillRect(x - 4, y - r * 1.1, 8, r * 0.5); c.fillStyle = '#4caa3c'; c.beginPath(); c.ellipse(x + r * 0.35, y - r * 0.95, r * 0.35, r * 0.16, -0.5, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(x - r * 0.5, y - r * 0.25, r * 0.15, r * 0.28, 0.4, 0, Math.PI * 2); c.fill(); };
  const cellW = 200, cellH = 300, x0 = (W - cellW * 4 - 30) / 2, y0 = 250;
  const digitHalf = (ch, x, y, half, squash = 1) => {
    // one half of a flap with character ch; half 0 = top, 1 = bottom; squash scales it toward the hinge
    c.save(); c.beginPath();
    const hy = y + cellH / 2;
    if (half === 0) c.rect(x, hy - (cellH / 2) * squash, cellW, (cellH / 2) * squash); else c.rect(x, hy, cellW, (cellH / 2) * squash);
    c.clip();
    c.fillStyle = '#17171b'; c.fillRect(x, y, cellW, cellH);
    c.translate(x + cellW / 2, hy); c.scale(1, squash); c.translate(-(x + cellW / 2), -hy);
    c.fillStyle = '#f4f1e8'; c.font = '900 250px ITTInter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, x + cellW / 2, hy + 12);
    c.restore();
  };
  const draw = (prev, next, u) => {
    c.fillStyle = '#3a302a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#efe4c8'; c.fillRect(24, 24, W - 48, 170);
    c.fillStyle = '#2b2420'; c.font = '900 140px ITTInter'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('FINE', 300, 112);
    apple(200, 112, 62);
    const P = String(prev).padStart(4, ' '), N = String(next).padStart(4, ' ');
    for (let k = 0; k < 4; k++) {
      const x = x0 + k * (cellW + 10), a = P[k], b = N[k];
      if (a === b || u >= 1) { digitHalf(b, x, y0, 0); digitHalf(b, x, y0, 1); }
      else {
        digitHalf(b, x, y0, 0); digitHalf(a, x, y0, 1);   // behind: the new top, the old bottom
        if (u < 0.5) digitHalf(a, x, y0, 0, 1 - u * 2);    // the old top flap falls toward the hinge
        else digitHalf(b, x, y0, 1, (u - 0.5) * 2);        // then the new bottom flap opens down
      }
      c.fillStyle = '#000'; c.fillRect(x, y0 + cellH / 2 - 3, cellW, 6);
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x, y0, cellW, 8);
    }
    c.fillStyle = '#efe4c8'; c.font = '900 52px ITTInter'; c.textAlign = 'center'; c.fillText('APPLES', W / 2, y0 + cellH + 70);
    tex.needsUpdate = true;
  };
  let key = '';
  g.show = (prev, next, u) => { const k = `${prev}|${next}|${u >= 1 ? 1 : (u).toFixed(3)}`; if (k === key) return; key = k; draw(prev, next, u); };
  g.show(1, 1, 1);
  return g;
}

// ---------------------------------------------------------------- the glass dome (built so it can break)
export function glassDome(R = 16, { rows = 6, cols = 20 } = {}) {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: '#cfe8f2', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
  const panes = new THREE.Mesh(new THREE.SphereGeometry(R, cols * 2, rows * 2, 0, Math.PI * 2, 0, Math.PI / 2), glass); panes.castShadow = false; panes.receiveShadow = false; panes.renderOrder = 2; g.add(panes);
  // the iron ribs: meridians and parallels, tubes
  const iron = std('#3a3f3a', { roughness: 0.45, metalness: 0.6 }), ribs = new THREE.Group(); g.add(ribs);
  const tube = (pts, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 6, false), iron); m.castShadow = true; ribs.add(m); return m; };
  const mer = [], par = [];
  for (let i = 0; i < cols; i++) { const a = (i / cols) * Math.PI * 2, pts = []; for (let k = 0; k <= 16; k++) { const th = (k / 16) * Math.PI / 2; pts.push(v3(Math.cos(a) * Math.cos(th) * R, Math.sin(th) * R, Math.sin(a) * Math.cos(th) * R)); } mer.push(tube(pts, 0.12)); }
  for (let j = 1; j < rows; j++) { const th = (j / rows) * Math.PI / 2, r = Math.cos(th) * R, y = Math.sin(th) * R, pts = []; for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2; pts.push(v3(Math.cos(a) * r, y, Math.sin(a) * r)); } par.push(tube(pts, 0.1)); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.45, 8, 64), iron); ring.rotation.x = Math.PI / 2; ring.castShadow = true; g.add(ring);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 1.4, 16), iron); lantern.position.y = R + 0.4; g.add(lantern);
  // the cracks: lines drawn on a sphere shell slightly inside the glass, revealed by .crack(k)
  const crackTex = canvasTex(1024, 512, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2.2;
    // impact point near the top-front: u 0.25, v 0.15 (v from the top)
    const cx = W * 0.25, cy = H * 0.18;
    for (let i = 0; i < 22; i++) { let x = cx, y = cy, a = (i / 22) * Math.PI * 2 + hash(i) * 0.3; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { a += (hash(i * 9 + k) - 0.5) * 0.7; const L = 14 + hash(i * 31 + k) * 26; x += Math.cos(a) * L * 2; y += Math.sin(a) * L; c.lineTo(x, y); } c.stroke(); }
    for (let r = 1; r < 4; r++) { c.beginPath(); for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2, rr = r * 34 * (0.8 + 0.4 * hash(r * 50 + k)); c.lineTo(cx + Math.cos(a) * rr * 2, cy + Math.sin(a) * rr); } c.stroke(); }
  });
  const crackM = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const cracks = new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), crackM); cracks.renderOrder = 3; g.add(cracks);
  // where the crack centre is in the dome's own frame (sphere uv: u -> phi, v -> theta from the top)
  const phi = 0.25 * Math.PI * 2, th = 0.18 * Math.PI / 2 * 2 * 0.5;
  g.crackAt = v3(-Math.cos(phi) * Math.sin(th + 0.0) * R, Math.cos(th) * R, Math.sin(phi) * Math.sin(th) * R);
  g.R = R; g.panes = panes; g.ribs = ribs; g.mer = mer; g.par = par; g.cracks = cracks; g.glass = glass;
  // broken (0 whole .. 1 gone): the panes vanish, most ribs go, the ring and a few stubs stay
  g.setBroken = (b, crack) => {
    panes.visible = b < 0.5; cracks.visible = b < 0.5; crackM.opacity = clamp(crack);
    mer.forEach((m, i) => { m.visible = b < 0.5 || hash(i * 3.1) < 0.18; }); par.forEach((m, j) => { m.visible = b < 0.5 || j === 0; }); lantern.visible = b < 0.5;
  };
  g.setBroken(0, 0);
  return g;
}

// ---------------------------------------------------------------- the apple avalanche: a pure function of t
// The pile is grown once, in order, on a height field (each apple lands where the pile is at that moment), so every apple's
// rest spot is known in setup; at time t each apple is falling from the broken dome, bouncing on landing, or (the rollers)
// rolling outward across the floor. Nothing integrates over frames.
export function appleAvalanche(appleSrc, { n = 760, centre = v3(0, 0, 0), roomHalf = 21, domeY = 31, holeR = 14, r = 1.15, seed = 765, tBreak = 0, pour = 1.15, g = 40 } = {}) {
  appleSrc.updateMatrixWorld(true);
  const meshes = []; appleSrc.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const rootInv = new THREE.Matrix4().copy(appleSrc.matrixWorld).invert();
  const ims = meshes.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.local = rootInv.clone().multiply(m.matrixWorld); return im; });
  const grp = new THREE.Group(); ims.forEach((im) => grp.add(im));
  // the height field (cells of 0.9 units over the room), apples land in arrival order
  const cell = 0.9, NG = Math.ceil((roomHalf * 2) / cell), HF = new Float32Array(NG * NG);
  const gi = (x, z) => [clamp(Math.floor((x + roomHalf) / cell), 0, NG - 1), clamp(Math.floor((z + roomHalf) / cell), 0, NG - 1)];
  const hAt = (x, z) => { const [i, j] = gi(x, z); return HF[j * NG + i]; };
  const bump = (x, z, h) => { const rad = Math.ceil((r * 1.25) / cell); const [i0, j0] = gi(x, z); for (let j = j0 - rad; j <= j0 + rad; j++) for (let i = i0 - rad; i <= i0 + rad; i++) { if (i < 0 || j < 0 || i >= NG || j >= NG) continue; const cx = -roomHalf + (i + 0.5) * cell, cz = -roomHalf + (j + 0.5) * cell, d = Math.hypot(cx - x, cz - z); if (d > r * 1.25) continue; HF[j * NG + i] = Math.max(HF[j * NG + i], h * (1 - 0.35 * (d / (r * 1.25)) ** 2)); } };
  const A = [];
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const roller = hash(i * 7.7 + seed) < 0.06 && i > n * 0.25;
    // where it lands: a mound around the centre (most apples near the middle early on, spreading as the pile grows)
    const spread = lerp(5, roomHalf - 1.5, Math.pow(u, 0.55));
    let ang = hash(i * 3.3 + seed) * Math.PI * 2, rad = spread * Math.sqrt(hash(i * 5.1 + seed + 1));
    let x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    // slide down the pile: step toward lower ground while the slope is steeper than the angle of repose
    for (let k = 0; k < 14; k++) {
      const h0 = hAt(x, z); let best = null, bh = h0;
      for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2 + i, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (Math.abs(nx) > roomHalf - r || Math.abs(nz) > roomHalf - r) continue; const hh = hAt(nx, nz); if (hh < bh - r * 0.9) { bh = hh; best = [nx, nz]; } }
      if (!best) break; x = best[0]; z = best[1];
    }
    let rest = v3(x, hAt(x, z) + r * 0.92, z);
    let rollTo = null;
    if (roller) {   // lands at the pile's foot and rolls on across the floor toward a wall
      const a = Math.atan2(z, x), far = roomHalf - 1.2 - hash(i + 9) * 3;
      rollTo = v3(Math.cos(a) * far, r * 0.92, Math.sin(a) * far);
    } else bump(x, z, rest.y + r * 0.6);
    // where it comes from: inside the dome opening, high up, with a little sideways speed
    const sa = hash(i * 11.3 + seed) * Math.PI * 2, sr = holeR * Math.sqrt(hash(i * 13.7 + seed)) * 0.85;
    const start = v3(Math.cos(sa) * sr, domeY + 2 + hash(i * 17.1) * 8, Math.sin(sa) * sr);
    const v0 = 22 + hash(i * 19.3) * 10;                                   // already falling fast: a mountain of apples is behind it
    const H = start.y - rest.y, fall = (-v0 + Math.sqrt(v0 * v0 + 2 * g * H)) / g;
    const tLand = tBreak + 0.05 + u * pour + fall * 0.4 + hash(i * 23.9) * 0.08;
    const t0 = tLand - fall;
    const spin = v3(hash(i * 2.1) - 0.5, hash(i * 2.7) - 0.5, hash(i * 3.9) - 0.5).normalize(), w = 6 + hash(i * 4.3) * 10;
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(hash(i) * 6, hash(i + 1) * 6, hash(i + 2) * 6));
    A.push({ start, rest, v0, fall, t0, tLand, rollTo, spin, w, q0, s: 0.88 + hash(i * 29.3) * 0.24 });
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qs = new THREE.Quaternion(), P = v3(), SC = v3(), axis = v3();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  grp.A = A; grp.hAt = (x, z) => hAt(x - centre.x, z - centre.z); grp.r = r;
  grp.position.copy(centre);
  // .set(t, { hero }) poses every apple at time t; done(t) -> fraction landed
  grp.set = (t) => {
    for (let i = 0; i < n; i++) {
      const a = A[i]; let vis = true;
      if (t < a.t0) vis = false;
      else if (t < a.tLand) {
        const d = t - a.t0, k = d / a.fall;
        P.set(lerp(a.start.x, a.rest.x, k), a.start.y - a.v0 * d - 0.5 * g * d * d, lerp(a.start.z, a.rest.z, k));
        Q.setFromAxisAngle(a.spin, a.w * d).multiply(a.q0);
      } else {
        const d = t - a.tLand;
        if (a.rollTo) {
          const L = a.rest.distanceTo(a.rollTo), T = 1.4 + L / 14, k = clamp(d / T), s = 1 - (1 - k) * (1 - k);
          P.lerpVectors(a.rest, a.rollTo, s); P.y = lerp(a.rest.y, a.rollTo.y, Math.min(1, s * 3)) + Math.abs(Math.sin(d * 9)) * 0.9 * Math.exp(-d * 5);
          axis.set(a.rollTo.z - a.rest.z, 0, -(a.rollTo.x - a.rest.x)).normalize();
          Q.setFromAxisAngle(axis, -(s * L) / r).multiply(Qs.setFromAxisAngle(a.spin, a.w * 0.15)).multiply(a.q0);
        } else {
          P.copy(a.rest); P.y += Math.abs(Math.sin(d * 11)) * 1.1 * Math.exp(-d * 7);
          Q.setFromAxisAngle(a.spin, a.w * 0.15 + 2.2 * (1 - Math.exp(-d * 4))).multiply(a.q0);
        }
      }
      if (vis) { SC.setScalar(a.s); M.compose(P, Q, SC); }
      ims.forEach((im) => { if (!vis) im.setMatrixAt(i, hidden); else { const L0 = im.userData.local; im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(M, L0)); } });
    }
    ims.forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  };
  return grp;
}

// glass shards and iron debris from the broken dome (instanced, ballistic, resting on the pile's height field)
export function domeShards(R, domeY, hAt, { n = 240, tBreak = 0, g = 40, seed = 3 } = {}) {
  const geo = K.createShardGeometry();
  const glassM = new THREE.MeshStandardMaterial({ color: '#d8f2ff', emissive: '#9fdcff', emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(geo, glassM, n); im.frustumCulled = false; im.castShadow = false;
  const S0 = [];
  for (let i = 0; i < n; i++) {
    const ph = hash(i * 3.7 + seed) * Math.PI * 2, th = Math.acos(hash(i * 5.3 + seed) * 0.95);   // from the vertical: anywhere on the dome
    const p = v3(Math.cos(ph) * Math.sin(th) * R, domeY + Math.cos(th) * R, Math.sin(ph) * Math.sin(th) * R);
    const out = v3(p.x, 0, p.z).normalize().multiplyScalar(4 + hash(i * 7.1) * 10);
    const vel = v3(out.x * 0.4 * (hash(i * 9.3) - 0.3), -(4 + hash(i * 11.9) * 14), out.z * 0.4 * (hash(i * 13.3) - 0.3));
    S0.push({ p, vel, w: 8 + hash(i * 2.3) * 14, ax: v3(hash(i) - 0.5, hash(i + 3) - 0.5, hash(i + 5) - 0.5).normalize(), s: 0.5 + hash(i * 17.7) * 1.3, delay: hash(i * 19.1) * 0.12 });
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = v3(), SC = v3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  im.set = (t) => {
    for (let i = 0; i < n; i++) {
      const s = S0[i], d = t - tBreak - s.delay;
      if (d < 0) { im.setMatrixAt(i, zero); continue; }
      P.copy(s.p).addScaledVector(s.vel, d); P.y -= 0.5 * g * d * d;
      const floor = hAt(P.x, P.z) + 0.2;
      let k = 1;
      if (P.y < floor) { P.y = floor; k = clamp(1 - (t - tBreak - 1.4) / 0.8); }   // landed: sinks into the apples and fades out
      if (k <= 0) { im.setMatrixAt(i, zero); continue; }
      Q.setFromAxisAngle(s.ax, s.w * Math.min(d, 1.6)); SC.set(s.s, s.s * 1.6, s.s * 0.15).multiplyScalar(k * 1.2);
      M.compose(P, Q, SC); im.setMatrixAt(i, M);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------------------------------------------------------------- the sets
export async function librarySets(scene, { unit = 4.2 } = {}) {
  const ldr = new GLTFLoader();
  await Promise.all([...OP.map((k) => [OPK + k + '.glb', k]), ...NB.map((k) => [NBK + k + '.glb', k]), ...PFS.map((k) => ['/web/assets/polyfork/' + k + '.glb', 'pf:' + k])]
    .map(async ([url, k]) => { const g = await ldr.loadAsync(url); KM.set(k, g.scene); }));
  const L = {};
  const sizes = {};
  for (const [k, s] of KM) { const b = bboxOf(s.clone(true)); const z = b.getSize(v3()); sizes[k] = z.toArray().map((x) => +x.toFixed(2)); }
  console.warn('sizes ' + JSON.stringify(sizes));
  const P = (k, o) => put(KM.get('pf:' + k), o);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std('#6f9a55', { roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground); L.ground = ground;
  const plankTex = (base = '#a27a52', dark = '#7f5a3a') => { const t = canvasTex(512, 512, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); for (let r = 0; r < 8; r++) { const y = r * 64; c.fillStyle = dark; c.fillRect(0, y, W, 2); const off = (r * 173) % 512; c.fillRect(off, y, 2, 64); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${hash(r * 40 + k) > 0.5 ? '255,240,210' : '60,35,15'},0.06)`; c.fillRect(hash(r * 91 + k) * W, y + 4 + hash(r * 13 + k) * 56, 60 + hash(k) * 120, 2); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const wallpaper = (a, b) => { const t = canvasTex(256, 256, (c, W, H) => { c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = b; for (let x = 0; x < W; x += 32) c.fillRect(x, 0, 10, H); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const room = (parent, cx, cz, W, D, H, { wall = '#5a4a6a', floor = plankTex(), ceil = '#d8d2c8', holes = {} } = {}) => {
    const gr = new THREE.Group(); gr.position.set(cx, 0, cz); parent.add(gr);
    floor.repeat.set(W / 8, D / 8);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 })); f.rotation.x = -Math.PI / 2; f.position.y = 0.01; f.receiveShadow = true; gr.add(f);
    const wm = typeof wall === 'string' ? std(wall, { roughness: 0.9 }) : wall;
    const wallX = (x, hole) => {   // a wall at x (spanning z), optional window hole {z0, z1, y0, y1}
      const t = 0.4, sx = x > 0 ? 1 : -1;
      if (!hole) { box(t, H, D, wm, x + sx * t / 2, H / 2, 0, gr); return; }
      box(t, H, hole.z0 + D / 2, wm, x + sx * t / 2, H / 2, (-D / 2 + hole.z0) / 2, gr);
      box(t, H, D / 2 - hole.z1, wm, x + sx * t / 2, H / 2, (hole.z1 + D / 2) / 2, gr);
      box(t, hole.y0, hole.z1 - hole.z0, wm, x + sx * t / 2, hole.y0 / 2, (hole.z0 + hole.z1) / 2, gr);
      box(t, H - hole.y1, hole.z1 - hole.z0, wm, x + sx * t / 2, (H + hole.y1) / 2, (hole.z0 + hole.z1) / 2, gr);
    };
    wallX(-W / 2, holes.left); wallX(W / 2, holes.right);
    box(W + 0.8, H, 0.4, wm, 0, H / 2, -D / 2 - 0.2, gr);
    if (!holes.noFront) box(W + 0.8, H, 0.4, wm, 0, H / 2, D / 2 + 0.2, gr);
    if (ceil) box(W + 0.8, 0.3, D + 0.8, std(ceil, { roughness: 0.9 }), 0, H + 0.15, 0, gr);
    // skirting
    const sk = std('#e9e2d6', { roughness: 0.6 });
    box(W, 0.5, 0.12, sk, 0, 0.25, -D / 2 + 0.06, gr); box(0.12, 0.5, D, sk, -W / 2 + 0.06, 0.25, 0, gr); box(0.12, 0.5, D, sk, W / 2 - 0.06, 0.25, 0, gr);
    return gr;
  };
  const poster = (parent, url, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: imgTex(url), roughness: 0.7 })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); const fr = box(w + 0.18, h + 0.18, 0.08, std('#151515'), 0, 0, -0.05, null); m.add(fr); return m; };
  const textCard = (parent, lines, { w = 2, h = 1, bg = '#111', fg = '#fff', font = '900 70px ITTInter' } = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((s, i) => c.fillText(s, W / 2, H * (i + 1) / (lines.length + 1))); }), roughness: 0.8 })); parent.add(m); return m; };

  // ======================= 1. the lead's bedroom (x = -800): night, the window in the left wall (-x), the desk below it
  const bed = new THREE.Group(); scene.add(bed); L.bed = bed;
  const BC = v3(-800, 0, 0); L.BC = BC;
  const BW = 18, BD = 18, BH = 11;
  const win = { z0: -4.2, z1: 1.6, y0: 4.6, y1: 9.4 };
  const bedWall = std('#3b3550', { roughness: 0.92 });
  room(bed, BC.x, BC.z, BW, BD, BH, { wall: bedWall, floor: plankTex('#5e4636', '#3e2c22'), ceil: '#2c2a36', holes: { left: win } });
  // the window frame and a faint pane
  { const fm = std('#d8d4cc', { roughness: 0.5 }), x = BC.x - BW / 2 + 0.05, zc = (win.z0 + win.z1) / 2;
    for (const [w, h, y, z] of [[0.3, win.y1 - win.y0 + 0.3, (win.y0 + win.y1) / 2, win.z0], [0.3, win.y1 - win.y0 + 0.3, (win.y0 + win.y1) / 2, win.z1], [win.z1 - win.z0 + 0.3, 0.3, win.y0, zc], [win.z1 - win.z0 + 0.3, 0.3, win.y1, zc], [0.1, win.y1 - win.y0, (win.y0 + win.y1) / 2, zc]])
      box(0.3, h, w, fm, x, y, z, bed);
    box(0.9, 0.18, win.z1 - win.z0 + 0.8, fm, x + 0.3, win.y0 - 0.1, zc, bed);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(win.z1 - win.z0, win.y1 - win.y0), new THREE.MeshStandardMaterial({ color: '#9fb8d8', transparent: true, opacity: 0.08, roughness: 0.05, depthWrite: false }));
    pane.rotation.y = Math.PI / 2; pane.position.set(x - 0.05, (win.y0 + win.y1) / 2, zc); bed.add(pane);
    // curtains either side
    const cm = std('#2a2238', { roughness: 0.95 });
    for (const z of [win.z0 - 1.0, win.z1 + 1.0]) { const cu = new THREE.Mesh(new THREE.BoxGeometry(0.25, 7.6, 1.6), cm); cu.position.set(x + 0.4, 6.6, z + BC.z); cu.castShadow = true; bed.add(cu); }
    // the night outside: a backdrop with a moon, stars and the town's roofs
    const night = canvasTex(1024, 1024, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#060a1e'); gr.addColorStop(0.7, '#1a2448'); gr.addColorStop(1, '#2a3058'); c.fillStyle = gr; c.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + hash(i) * 0.6})`; c.fillRect(hash(i * 3) * W, hash(i * 7) * H * 0.7, 2, 2); } c.fillStyle = '#f4f1dc'; c.beginPath(); c.arc(W * 0.72, H * 0.2, 46, 0, Math.PI * 2); c.fill(); c.fillStyle = '#0b0e1c'; for (let i = 0; i < 14; i++) { const x = i * 80 - 20, h = 140 + hash(i * 5) * 160; c.fillRect(x, H - h, 70, h); c.beginPath(); c.moveTo(x - 6, H - h); c.lineTo(x + 35, H - h - 50); c.lineTo(x + 76, H - h); c.fill(); if (hash(i * 9) > 0.4) { c.fillStyle = '#ffcf7a'; c.fillRect(x + 20, H - h + 40, 14, 18); c.fillStyle = '#0b0e1c'; } } });
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: night, toneMapped: true })); bd.rotation.y = Math.PI / 2; bd.position.set(BC.x - 60, 24, BC.z); bed.add(bd); L.nightBD = bd; }
  // furniture: the desk under the window (its front toward +x), a chair, the bed, the wardrobe, a rug, posters, a lamp
  L.desk = kit('office-desk', { x: BC.x - BW / 2 + 2.6, z: (win.z0 + win.z1) / 2, ry: Math.PI / 2, parent: bed });
  L.deskTop = bboxOf(L.desk).max.y;
  kit('office-chair', { x: BC.x - BW / 2 + 6.2, z: (win.z0 + win.z1) / 2 + 4.8, ry: -Math.PI / 2 - 0.6, parent: bed });
  kit('bed', { x: BC.x + 3.5, z: BC.z - BD / 2 + 4.2, ry: 0, parent: bed });
  kit('bedside-table', { x: BC.x + 8.0, z: BC.z - BD / 2 + 1.2, parent: bed });
  kit('wardrobe', { x: BC.x + BW / 2 - 1.6, z: BC.z + 3.5, ry: -Math.PI / 2, parent: bed });
  kit('wool-rug', { x: BC.x + 1.5, z: BC.z + 1.5, parent: bed });
  kit('table-lamp', { x: BC.x + 8.0, y: 0.55 * S, z: BC.z - BD / 2 + 1.2, parent: bed });
  // the posters: the user's two song covers and a TOY FAN TV sticker (small, in the background)
  poster(bed, '/web/assets/eggs/llamacorn.jpg', 3.0, 3.0, BC.x - 1.5, 7.0, BC.z - BD / 2 + 0.05);
  poster(bed, '/web/assets/eggs/roblox_song.jpg', 2.6, 2.6, BC.x + 3.6, 7.6, BC.z - BD / 2 + 0.05);
  { const c = textCard(bed, ['TOY FAN TV'], { w: 1.6, h: 0.55, bg: '#ff4fa3', fg: '#ffffff', font: '900 80px ITTInter' }); c.position.set(BC.x - BW / 2 + 0.05, 3.5, win.z1 + 3.2); c.rotation.y = Math.PI / 2; c.rotation.z = 0.08; }
  { const c = textCard(bed, ['☠ NIGHTCORE ☠'], { w: 3.2, h: 1.1, bg: '#101014', fg: '#ff6fb5', font: '900 54px ITTInter' }); c.position.set(BC.x + BW / 2 - 0.05, 7.2, BC.z - 3.5); c.rotation.y = -Math.PI / 2; }
  // the hardback on the desk, the beacon on its spine
  L.book = hardback(); scene.add(L.book);
  // fairy lights along the top of the back wall (dim pink bulbs)
  { const n = 30, bm = new THREE.MeshStandardMaterial({ color: '#ff9ccf', emissive: '#ff6fb0', emissiveIntensity: 1.1 }), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), bm, n), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const x = BC.x - BW / 2 + 0.5 + (i / (n - 1)) * (BW - 1), y = BH - 1.2 - 0.6 * Math.sin((i % 6) / 6 * Math.PI); M.makeTranslation(x, y, BC.z - BD / 2 + 0.25); im.setMatrixAt(i, M); }
    bed.add(im); }

  // ======================= 2. the town street (x = 0): shops along z = -9 facing +z, the pavement z -6..1, the road beyond
  const street = new THREE.Group(); scene.add(street); L.street = street;
  const slab = sizes['sidewalk-slab-tile'];
  const tileW = slab[0] * S, tileD = slab[2] * S;
  for (let i = -8; i <= 8; i++) for (let j = 0; j < 2; j++) kit('sidewalk-slab-tile', { x: i * tileW, z: -1.5 - j * tileD, parent: street });
  const roadT = sizes['residential-street-tile'];
  for (let i = -5; i <= 5; i++) kit('residential-street-tile', { x: i * roadT[0] * S, z: -1.5 + tileD / 2 + roadT[2] * S / 2, parent: street });
  L.walkZ = -1.5 - tileD * 0.25;
  const backZ = -1.5 - tileD * 1.5;
  // the shop row (fronts toward +z)
  let sx = -62;
  for (const [k, s] of [['corner-shop-5aec8c', 1], ['village-shopfront-d3088e', 1.25], ['two-storey-shophouse-183790', 1.2], ['village-shopfront-d3088e', 1.25], ['two-storey-shophouse-183790', 1.2], ['corner-shop-5aec8c', 1]]) {
    const w = sizes['pf:' + k][0] * S * s;
    const m = P(k, { x: sx + w / 2, z: backZ - sizes['pf:' + k][2] * S * s / 2, s, parent: street }); sx += w + 0.4;
  }
  // the library's classical front at the end of the street (it is where she is walking to)
  L.libFront = P('fountain-house-cbda2f', { x: sx + 18, z: backZ - sizes['pf:fountain-house-cbda2f'][2] * S * 1.2 / 2, s: 1.2, parent: street });
  L.libFrontBox = bboxOf(L.libFront);
  { const sign = textCard(street, ['PUBLIC LIBRARY'], { w: 14, h: 1.6, bg: '#efe8d6', fg: '#3a2e22', font: '900 64px Georgia' }); sign.position.set(L.libFrontBox.getCenter(v3()).x, L.libFrontBox.max.y * 0.78, L.libFrontBox.max.z + 0.4); L.libSign = sign; }
  for (const x of [-50, -26, -2, 22, 46]) kit('cobra-head-street-light', { x, z: -1.5 + tileD / 2 - 1.2, ry: Math.PI, parent: street });
  for (const [x, k] of [[-38, 0], [-14, 1], [10, 0], [34, 1], [58, 0]]) kit(k ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', { x, z: -1.5 + tileD / 2 - 2.8, s: 0.85, parent: street });
  // the far side of the road: houses and trees as a backdrop
  for (let i = -3; i <= 3; i++) P('two-storey-shophouse-183790', { x: i * 26, z: 60, ry: Math.PI, s: 1.3, parent: street });
  L.cartY = 0;

  // ======================= 3. the library inside (x = 800): a tall square hall under a glass dome; the desk faces the door (+z)
  const lib = new THREE.Group(); scene.add(lib); L.lib = lib;
  const LC = v3(800, 0, 0); L.LC = LC; const LW = 44, LD = 44, LH = 30; L.LH = LH;
  const libWall = std('#d9c7a6', { roughness: 0.9 });
  room(lib, LC.x, LC.z, LW, LD, LH, { wall: libWall, floor: plankTex('#8a6340', '#5e4128'), ceil: null });
  // the ceiling with a round hole under the dome (a coffered cream ceiling)
  { const ring = new THREE.Mesh(new THREE.RingGeometry(16.6, 40, 64, 1), std('#efe6d2', { roughness: 0.85, side: THREE.DoubleSide })); ring.rotation.x = Math.PI / 2; ring.position.set(LC.x, LH, LC.z); ring.castShadow = true; ring.receiveShadow = true; lib.add(ring);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(LW + 2, 4, LD + 2), std('#efe6d2')); cap.position.set(LC.x, LH + 2.3, LC.z); cap.visible = false; lib.add(cap);
    // a drum between the ceiling and the dome
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(16.6, 16.6, 3, 64, 1, true), std('#e4d7bd', { side: THREE.DoubleSide, roughness: 0.8 })); drum.position.set(LC.x, LH + 1.5, LC.z); drum.castShadow = true; lib.add(drum);
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(16.8, 0.5, 8, 64), std('#c9b48c')); cornice.rotation.x = Math.PI / 2; cornice.position.set(LC.x, LH, LC.z); lib.add(cornice);
    // the roof outside the drum (seen from the yard and the high shot): a flat slab
    const roofSlab = new THREE.Mesh(new THREE.RingGeometry(16.6, 40, 64, 1), std('#8f8578', { roughness: 0.95, side: THREE.DoubleSide })); roofSlab.rotation.x = -Math.PI / 2; roofSlab.position.set(LC.x, LH + 0.35, LC.z); roofSlab.castShadow = true; lib.add(roofSlab); }
  L.dome = glassDome(16); L.dome.position.set(LC.x, LH + 3, LC.z); lib.add(L.dome); L.domeY = LH + 3;
  // the shelves: wall runs stacked three high round the walls, double-sided stacks in two rows, a gallery rail
  const shelfS = sizes['pf:library-shelf-run-570904'];   // ~1 x 1.5 x 0.25 m
  const swU = shelfS[0] * S * 1.4, shU = shelfS[1] * S * 1.4;
  L.shelfH = shU;
  for (const side of [-1, 1]) for (let k = 0; k < Math.floor((LD - 8) / swU); k++) for (let r = 0; r < 4; r++) {
    const z = LC.z - LD / 2 + 4 + swU * (k + 0.5);
    P('library-shelf-run-570904', { x: LC.x + side * (LW / 2 - 0.6), y: r * shU, z, ry: -side * Math.PI / 2, s: 1.4, parent: lib });
  }
  for (let k = 0; k < Math.floor((LW - 6) / swU); k++) for (let r = 0; r < 4; r++) P('library-shelf-run-570904', { x: LC.x - LW / 2 + 3 + swU * (k + 0.5), y: r * shU, z: LC.z - LD / 2 + 0.6, ry: 0, s: 1.4, parent: lib });
  // a gallery walkway at 2 shelves up on three walls
  { const gm = std('#6b4a2e', { roughness: 0.6 }); box(LW - 2, 0.4, 3.2, gm, LC.x, shU * 2, LC.z - LD / 2 + 2.4, lib); box(3.2, 0.4, LD - 6, gm, LC.x - LW / 2 + 2.4, shU * 2, LC.z, lib); box(3.2, 0.4, LD - 6, gm, LC.x + LW / 2 - 2.4, shU * 2, LC.z, lib);
    const rail = std('#3b2a1c', { roughness: 0.5 }); for (let k = 0; k < 30; k++) { const x = LC.x - LW / 2 + 4 + k * ((LW - 8) / 29); box(0.12, 2.0, 0.12, rail, x, shU * 2 + 1.0, LC.z - LD / 2 + 3.9, lib); } box(LW - 6, 0.18, 0.22, rail, LC.x, shU * 2 + 2.0, LC.z - LD / 2 + 3.9, lib); }
  const stackS = sizes['pf:library-book-stack-double-ce8d7f'];
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) P('library-book-stack-double-ce8d7f', { x: LC.x + sx * 13.5, z: LC.z - 8 + k * (stackS[0] * S * 1.3 + 0.6), ry: Math.PI / 2, s: 1.3, parent: lib });
  // the issue desk (its front toward +z, the door) and the board above it
  { const oak = std('#7a5232', { roughness: 0.55 }), dark = std('#4e331d', { roughness: 0.6 }), inlay = std('#3d5a3e', { roughness: 0.5 }), brass = std('#c9a24a', { metalness: 0.85, roughness: 0.3 });
    const cz = LC.z - 9, CW = 12, CD = 3.2, CH = 2.7; L.counterTop = CH + 0.3; L.counterZ = cz; L.counterD = CD;
    const issue = new THREE.Group(); lib.add(issue); L.issue = issue;
    box(CW, CH, CD, oak, LC.x, CH / 2, cz, issue);
    box(CW + 0.5, 0.3, CD + 0.6, dark, LC.x, CH + 0.15, cz + 0.1, issue);
    box(CW - 0.8, 0.04, CD - 0.6, inlay, LC.x, CH + 0.31, cz, issue);
    for (let k = 0; k < 5; k++) { const x = LC.x - CW / 2 + 1.3 + k * ((CW - 2.6) / 4); box(1.8, CH - 0.9, 0.12, dark, x, CH / 2 + 0.05, cz + CD / 2 + 0.04, issue); box(1.4, CH - 1.3, 0.08, oak, x, CH / 2 + 0.05, cz + CD / 2 + 0.1, issue); }
    box(CW + 0.3, 0.35, 0.25, dark, LC.x, 0.18, cz + CD / 2 + 0.06, issue);
    // a desk bell, a pile of returns, a banker's lamp (green shade)
    { const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass); b.position.set(LC.x + 5.0, L.counterTop + 0.12, cz + 0.7); issue.add(b); box(1.0, 0.12, 1.0, dark, LC.x + 5.0, L.counterTop + 0.06, cz + 0.7, issue); }
    { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8), brass); st.position.set(LC.x + 1.6, L.counterTop + 0.65, cz - 0.9); issue.add(st); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 0.5, 16, 1, false, 0, Math.PI), std('#2f6b3a', { emissive: '#ffd890', emissiveIntensity: 0.12, side: THREE.DoubleSide })); sh.rotation.z = Math.PI / 2; sh.position.set(LC.x + 1.6, L.counterTop + 1.35, cz - 0.9); issue.add(sh); box(0.9, 0.1, 0.6, brass, LC.x + 1.6, L.counterTop + 0.05, cz - 0.9, issue); }
    // a pile of returns between the lamp and the bell, spines to the front; one unlucky title (DE, on screen only)
    { const titles = [['BIRDS OF THE NIGHT', '#6a2a2a', '#e8d6a0'], ['MOUNTING SHELVES FOR BEGINNERS', '#24466e', '#f2e6c4'], ['A HISTORY OF FINES', '#3c5a2e', '#efe2b8']];
      titles.forEach(([tt, bg, fg], i) => {
        const spine = canvasTex(1024, 160, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(10, 10, W - 20, H - 20);
          c.fillStyle = fg; c.font = `900 ${tt.length > 22 ? 46 : 62}px Georgia`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tt, W / 2, H / 2 + 3); });
        const cover = std(bg, { roughness: 0.7 }), pages = std('#efe6cf', { roughness: 0.9 });
        const bk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.42, 1.5), [pages, cover, cover, cover, new THREE.MeshStandardMaterial({ map: spine, roughness: 0.7 }), cover]);
        bk.position.set(LC.x + 3.3 + (i - 1) * 0.08, L.counterTop + 0.21 + i * 0.43, cz + 0.55); bk.rotation.y = (i - 1) * 0.06; issue.add(bk); }); }
    issue.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    L.issueBox = bboxOf(issue); }
  L.board = fineBoard(); L.board.scale.setScalar(0.75); L.board.position.set(LC.x + 4.4, L.counterTop + 5.4, LC.z - 9 - 3.4); lib.add(L.board);
  // reading tables (the bunny reads at one), a book trolley, pendant lamps, a rug, a clock
  const tableM = std('#6e4a2c', { roughness: 0.55 });
  L.readT = v3(LC.x + 12.5, 0, LC.z + 9);
  for (const [x, z] of [[L.readT.x, L.readT.z], [LC.x - 12.5, LC.z + 9]]) { box(7, 0.35, 3.6, tableM, x, 2.9, z, lib); for (const [dx, dz] of [[-3, -1.4], [3, -1.4], [-3, 1.4], [3, 1.4]]) box(0.3, 2.8, 0.3, tableM, x + dx, 1.4, z + dz, lib); const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, 0.8, 16, 1, true), std('#2f6b3a', { emissive: '#ffd890', emissiveIntensity: 0.15, side: THREE.DoubleSide })); lamp.position.set(x - 1.5, 4.4, z); lib.add(lamp); box(0.1, 1.2, 0.1, std('#c9a24a', { metalness: 0.8, roughness: 0.3 }), x - 1.5, 3.6, z, lib); }
  P('book-trolley-18b1e1', { x: LC.x - 7, z: LC.z + 4, ry: 0.4, s: 1.3, parent: lib });
  { const rug = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), std('#7a2c2c', { roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(LC.x, 0.03, LC.z + 2); rug.receiveShadow = true; lib.add(rug); const rb = new THREE.Mesh(new THREE.RingGeometry(0, 1, 4), std('#c9a24a')); void rb; }
  for (const [x, z] of [[-12, -14], [12, -14], [-12, 12], [12, 12]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e9dcc0', { emissive: '#ffd690', emissiveIntensity: 1.2, side: THREE.DoubleSide })); p.rotation.x = Math.PI; p.position.set(LC.x + x, LH - 6, LC.z + z); lib.add(p); box(0.06, 6, 0.06, std('#333'), LC.x + x, LH - 3, LC.z + z, lib); }
  // the front door (z = +22): an opening in the front wall; the giant cherry on its cart wedged in it (from 15 s)
  L.doorZ = LC.z + LD / 2;
  { const fm = std('#5a3a22', { roughness: 0.5 }); box(10, 13, 0.6, std('#3a2a1a'), LC.x, 6.5, L.doorZ + 0.1, lib); box(11.4, 0.8, 0.9, fm, LC.x, 13.2, L.doorZ - 0.2, lib); box(0.7, 13.4, 0.9, fm, LC.x - 5.4, 6.7, L.doorZ - 0.2, lib); box(0.7, 13.4, 0.9, fm, LC.x + 5.4, 6.7, L.doorZ - 0.2, lib);
    const ex = textCard(lib, ['QUIET PLEASE'], { w: 6, h: 1.2, bg: '#2b2420', fg: '#efe4c8', font: '900 60px Georgia' }); ex.position.set(LC.x, 15.2, L.doorZ - 0.05); ex.rotation.y = Math.PI; }
  // light shafts from the dome (switched on per shot)
  L.lib.updateMatrixWorld(true);

  // ======================= 4. the yard behind the library (x = 800, z = -140): the back wall, the dome above, the fox's tent
  const yard = new THREE.Group(); scene.add(yard); L.yard = yard;
  const YC = v3(800, 0, -140); L.YC = YC;
  { const brick = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#b5684a'; c.fillRect(0, 0, W, H); for (let r = 0; r < 16; r++) for (let k = 0; k < 8; k++) { const x = k * 64 + (r % 2) * 32, y = r * 32; c.fillStyle = `hsl(${12 + hash(r * 8 + k) * 10},${40 + hash(r + k * 3) * 15}%,${40 + hash(r * 3 + k) * 10}%)`; c.fillRect(x + 2, y + 2, 60, 28); } }); brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(8, 5);
    const back = new THREE.Mesh(new THREE.BoxGeometry(70, 30, 2), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 })); back.position.set(YC.x, 15, YC.z - 26); back.castShadow = true; back.receiveShadow = true; yard.add(back);
    box(72, 1.2, 3, std('#d8cbb0'), YC.x, 30.4, YC.z - 26, yard);
    for (let i = 0; i < 5; i++) { const w = box(4, 7, 0.3, std('#2b3548', { emissive: '#ffd690', emissiveIntensity: 0.12, roughness: 0.2 }), YC.x - 24 + i * 12, 18, YC.z - 24.9, yard); w.castShadow = false; }
    L.yardDome = glassDome(16); L.yardDome.position.set(YC.x, 33, YC.z - 44); yard.add(L.yardDome);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(16.6, 16.6, 3, 64), std('#e4d7bd')); drum.position.set(YC.x, 31.5, YC.z - 44); yard.add(drum);
    const grassTex = canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#6aa553'; c.fillRect(0, 0, W, H); for (let i = 0; i < 2400; i++) { c.fillStyle = i % 3 ? 'rgba(160,210,110,0.22)' : 'rgba(40,90,40,0.2)'; c.fillRect(hash(i) * W, hash(i * 1.7) * H, 3, 9); } }); grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(20, 20);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(YC.x, 0.02, YC.z + 40); lawn.receiveShadow = true; yard.add(lawn);
    for (const [x, z, k] of [[-30, 10, 0], [34, 4, 1], [-40, 40, 0], [44, 36, 0], [10, 60, 1]]) kit(k ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', { x: YC.x + x, z: YC.z + z, parent: yard });
    for (let i = -4; i <= 4; i++) kit('picket-fence-run', { x: YC.x + i * 7.5, z: YC.z + 28, parent: yard });
    kit('garden-birdbath', { x: YC.x + 22, z: YC.z + 8, parent: yard }); }
  L.tentPos = v3(YC.x - 4, 0, YC.z - 12);

  // ======================= 5. the stacks (x = 800, z = 160): an aisle of shelves and the giant bookcase she stands in
  const stacks = new THREE.Group(); scene.add(stacks); L.stacks = stacks;
  const SC = v3(800, 0, 160); L.SC = SC;
  room(stacks, SC.x, SC.z, 40, 40, 26, { wall: libWall, floor: plankTex('#8a6340', '#5e4128'), ceil: '#efe6d2' });
  // the giant bookcase against the back wall: shelf boards at y 0.6, 8.6, 16.6
  L.giantCase = giantCase(stacks, SC.x, SC.z - 19.2, 34, 3, 'lib');
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) for (let r = 0; r < 3; r++) P('library-shelf-run-570904', { x: SC.x + side * 19.3, y: r * shU, z: SC.z - 12 + k * swU, ry: -side * Math.PI / 2, s: 1.4, parent: stacks });
  for (const [x, z] of [[-10, 8], [10, 8]]) P('library-book-stack-double-ce8d7f', { x: SC.x + x, z: SC.z + z, ry: 0, s: 1.3, parent: stacks });
  for (const [x, z] of [[-12, 0], [12, -2], [3, 12]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e9dcc0', { emissive: '#ffd690', emissiveIntensity: 1.2, side: THREE.DoubleSide })); p.rotation.x = Math.PI; p.position.set(SC.x + x, 20, SC.z + z); stacks.add(p); }

  // ======================= 6. the horse's house (x = -400): a sitting room lined to the ceiling with giant books
  const home = new THREE.Group(); scene.add(home); L.home = home;
  const HC = v3(-400, 0, 0); L.HC = HC;
  room(home, HC.x, HC.z, 40, 36, 30, { wall: std('#6d5a48', { roughness: 0.9 }), floor: plankTex('#7a5636', '#553a24'), ceil: '#3a2e24' });
  L.homeCase = giantCase(home, HC.x, HC.z - 17.2, 38, 4, 'home');
  L.homeCaseL = giantCase(home, HC.x - 19.2, HC.z, 30, 4, 'homeL', Math.PI / 2);
  L.homeCaseR = giantCase(home, HC.x + 19.2, HC.z, 30, 4, 'homeR', -Math.PI / 2);
  kit('lounge-armchair', { x: HC.x + 8, z: HC.z + 6, ry: -2.4, parent: home });
  kit('floor-lamp', { x: HC.x + 12, z: HC.z + 3, parent: home });
  kit('side-table', { x: HC.x + 11, z: HC.z + 8.5, parent: home });
  kit('wool-rug', { x: HC.x, z: HC.z + 4, s: 1.4, parent: home });
  kit('floor-houseplant', { x: HC.x - 13, z: HC.z + 10, parent: home });
  return L;
}

// a giant bookcase: `rows` shelves of giant books (a person's height), a gap where someone can stand. Facing +z (or ry).
// Returns { group, slots: [world positions of free spots on the bottom shelf], books: [...], beacons: [...] }
function giantCase(parent, x, z, width, rows, tag, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const wood = std('#5a3c24', { roughness: 0.6 }), rowH = 8.0, depth = 5.0;
  const H = rows * rowH + 1;
  box(width, H, 0.5, wood, 0, H / 2, -depth / 2, g);
  for (const s of [-1, 1]) box(0.8, H, depth, wood, s * width / 2, H / 2, 0, g);
  const boards = [];
  for (let r = 0; r <= rows; r++) { boards.push(r * rowH + 0.6); box(width, 0.6, depth, wood, 0, r * rowH + 0.3, 0, g); }
  const books = [], beacons = [];
  let k = 0;
  for (let r = 0; r < rows; r++) {
    let bx = -width / 2 + 1.2;
    while (bx < width / 2 - 2.2) {
      const i = k + (tag.length * 13);
      const d = 1.5 + hash(i * 3.1) * 0.7, h = 5.6 + hash(i * 5.7) * 1.2;
      // the gap where she stands: bottom row, the middle
      if (r === 0 && Math.abs(bx + d / 2) < 2.6) { bx += 4.2; continue; }
      const b = giantBook(i, { h: Math.min(h, rowH - 1.0), d, w: depth - 0.8 });
      b.position.set(bx + d / 2, boards[r], 0.2); b.rotation.y = 0; b.rotation.z = hash(i * 7.3) < 0.08 ? 0.12 : 0;
      g.add(b); books.push(b); if (b.beacon) beacons.push(b.beacon);
      bx += d + 0.08; k++;
    }
  }
  g.updateMatrixWorld(true);
  const slot = g.localToWorld(v3(0, boards[0], 0.3));
  return { group: g, books, beacons, slot, boardY: boards[0], rowH };
}
