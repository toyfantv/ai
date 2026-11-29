// Episode 768 (UNH-009 "Your Crush Doesn't Know You're His Hedge", an original RelatableDZack-style skit): the sets, props
// and effects. Polyfork kits (web/assets/pfkits/neighborhood, /openplan; credits in web/assets/polyfork/LICENCE_ep768.md):
// the street is built part by part from the Neighborhood Pathways kit (road / kerb / pavement tiles, houses, the clipped
// boundary hedge runs, trees, shrubs, a street light far down the road, the raked leaf pile in hedge greens); the crush's
// kitchen and the newspaper office take Open Plan pieces. Built here in code: the hollow hedge she lives in (a kit hedge run
// with a world-space porthole cut for her face), the lamp-post costume (a fluted column with a porthole for his face and a
// lantern), the hedge union (kit shrubs on root feet, picket signs, a hard hat), shears, the hose and its water, the TO LET
// sign, the lease and stamp, the trench coat / hat / camera of the private eye, polaroids of bread, the typewriter, the
// newspaper and its STARS column, the cereal bowl, the corkboard with red string, the invoices, the union seal (sigil) and
// the instanced leaves (trim shards, the vortex, the drift). Every pose is set from t by the episode.
import * as THREE from 'three';
import { v3, clamp, lerp, smooth } from './core.js';
import { Batch, paint } from './kit.js';

export const S = 3.4;                                      // scene units per metre (an avatar at 0.93 is about 1.75 m)
export const M = (x, y, z) => v3(x * S, y * S, z * S);
export const HEDGE_Z = -7.1;                               // the hedge line's centre (metres), north side of the street
export const LAMP = { x: 1.6, z: 3.35 };                   // the lamp post across the road (metres)
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const shadowAll = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;

// ---------------------------------------------------------------- polyfork kit parts
const MODS = new Map();
async function mod(kit, name) { const k = kit + '/' + name; if (!MODS.has(k)) MODS.set(k, import(`/web/assets/pfkits/${kit}/${name}.mjs`)); return MODS.get(k); }
export async function part(kit, name, params = {}, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, parent = null } = {}) {
  const m = await mod(kit, name); const o = m.createAsset(params);
  const g = new THREE.Group(); g.add(o); g.scale.setScalar(S * s); g.position.set(x * S, y * S, z * S); g.rotation.set(rx, ry, rz);
  shadowAll(g); g.name = name; if (parent) parent.add(g); return g;
}
const NB = (n, p, o) => part('neighborhood', n, p, o);
export const OP = (n, p, o) => part('openplan', n, p, o);

// ---------------------------------------------------------------- a porthole cut in a material (world space)
// discard fragments inside an ellipse (rx, ry) round the axis through c along n (outward), from depth d behind c outward;
// back faces are drawn dark (the inside of the hedge / the costume). Also a matching depth material for the sun's shadow.
export function holeUniforms() { return { uHC: { value: v3(0, -1e4, 0) }, uHN: { value: v3(0, 0, 1) }, uHU: { value: v3(0, 1, 0) }, uHR: { value: new THREE.Vector2(0.01, 0.01) }, uHD: { value: 0.5 }, uHIn: { value: 0.35 } }; }
const HOLE_V = ['varying vec3 vHW;', 'vHW = (modelMatrix * vec4(transformed, 1.0)).xyz;'];
const HOLE_F = `uniform vec3 uHC, uHN, uHU; uniform vec2 uHR; uniform float uHD, uHIn; varying vec3 vHW;
  bool inHole(){ vec3 d = vHW - uHC; float a = dot(d, uHN); vec3 R = normalize(cross(uHU, uHN)); vec2 q = vec2(dot(d, R) / uHR.x, dot(d, uHU) / uHR.y); return a > -uHD && dot(q, q) < 1.0; }`;
export function holeMat(src, U) {
  const m = src.clone(); m.side = THREE.DoubleSide;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HOLE_V[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + HOLE_V[1]);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HOLE_F)
      .replace('#include <color_fragment>', '#include <color_fragment>\n if (inHole()) discard; if (!gl_FrontFacing) diffuseColor.rgb *= uHIn;');
  };
  m.customProgramCacheKey = () => 'hole768';
  return m;
}
export function holeDepth(U) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HOLE_V[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + HOLE_V[1]);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HOLE_F).replace('void main() {', 'void main() {\n if (inHole()) discard;');
  };
  m.customProgramCacheKey = () => 'holeD768';
  return m;
}
function cutHole(group, U) { group.traverse((o) => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map((x) => holeMat(x, U)) : holeMat(o.material, U); o.customDepthMaterial = holeDepth(U); } }); }

// ---------------------------------------------------------------- the street
export async function streetSet(scene, { hedgeH = 1.5 } = {}) {
  const g = new THREE.Group(); g.name = 'street'; scene.add(g);
  const P = [];
  // the road along x (centre z = 0), kerbs, pavements
  for (let x = -64; x <= 64; x += 4) {
    P.push(NB('residential-street-tile', { markings: x === -16 ? 'crosswalk' : 'dashed' }, { x, z: 0, ry: Math.PI / 2, parent: g }));
    P.push(NB('rolled-kerb-run', {}, { x, z: -2.28, parent: g }));
    P.push(NB('rolled-kerb-run', {}, { x, z: 2.28, rx: Math.PI, rz: Math.PI, parent: g }));
    P.push(NB('sidewalk-slab-tile', {}, { x, z: -4.56, parent: g }));
    P.push(NB('sidewalk-slab-tile', {}, { x, z: 4.56, parent: g }));
  }
  // the crush's house (north, facing the street), the neighbour's cottage, houses across and down the road
  P.push(NB('two-storey-family-house', { colorway: 'harbor-blue' }, { x: 0, z: -17.2, parent: g }).then((o) => { o.name = 'crushHouse'; return o; }));
  P.push(NB('porch-front-cottage', { colorway: 'sage-cottage', dormer: true }, { x: -12.5, z: -17.6, parent: g }));
  P.push(NB('single-storey-ranch-house', { colorway: 'olive-ranch' }, { x: 14, z: -16.6, parent: g }));
  P.push(NB('two-storey-family-house', { colorway: 'barn-red' }, { x: -26, z: -17.2, parent: g }));
  P.push(NB('porch-front-cottage', { colorway: 'brick-red' }, { x: 1, z: 17.6, rx: Math.PI, rz: Math.PI, parent: g }));
  P.push(NB('two-storey-family-house', { colorway: 'colonial-white' }, { x: -12, z: 17.2, rx: Math.PI, rz: Math.PI, parent: g }));
  P.push(NB('single-storey-ranch-house', { colorway: 'olive-ranch' }, { x: 15, z: 16.6, rx: Math.PI, rz: Math.PI, parent: g }));
  P.push(NB('split-level-house', { colorway: 'sage-ledge' }, { x: 29, z: -17.5, parent: g }));
  P.push(NB('porch-front-cottage', { colorway: 'sage-cottage' }, { x: -26, z: 17.6, rx: Math.PI, rz: Math.PI, parent: g }));
  P.push(NB('two-storey-family-house', { colorway: 'sand-taupe' }, { x: 29, z: 17.2, rx: Math.PI, rz: Math.PI, parent: g }));
  // front paths
  for (const [x, s] of [[0, -1], [-12.5, -1], [14, -1], [1, 1], [-12, 1]]) for (let k = 0; k < 2; k++) P.push(NB('front-walk-path-run', k ? {} : { piece: 'flare' }, { x: x + 2.2 * (s < 0 ? 1 : -1), z: s * (8.8 + 4 * k), ry: 0, parent: g }));
  // the hedge line in front of the crush's garden (hers is the middle run, built by herHedge): runs either side
  for (const x of [-8, -4, 4, 8]) P.push(NB('clipped-boundary-hedge-run', { height: hedgeH, trim: 0.75 }, { x, z: HEDGE_Z, parent: g }));
  // the neighbour's low picket fence, shrubs, trees, a street light far down the road, a mailbox
  for (const x of [-18.5, -14.5]) P.push(NB('picket-fence-run', {}, { x, z: -6.9, parent: g }));
  P.push(NB('picket-fence-run', {}, { x: -10.2, z: -8.6, ry: Math.PI / 2, s: 0.95, parent: g }));
  for (const [x, z, sh] of [[-3.1, -12.6, 'hydrangea'], [3.2, -12.6, 'ball'], [-9.6, -13, 'block'], [-15.6, -13, 'ball'], [12, -11.7, 'ball'], [-2.5, 13.4, 'hydrangea'], [4.2, 13.4, 'ball']]) P.push(NB('trimmed-foundation-shrub', { shape: sh }, { x, z, parent: g }));
  for (const [x, z, k] of [[7.5, -10.5, 'o'], [-19, -10.5, 'o'], [-6.5, 10.5, 'o'], [8, 10.6, 'o'], [22, -24, 'b'], [-8, -27, 'b'], [10, -28, 'b'], [-34, -24, 'b'], [-6, 27, 'b'], [20, 26, 'b'], [-20, 27, 'b'], [36, 25, 'b'], [40, -24, 'b']])
    P.push(NB(k === 'o' ? 'ornamental-front-yard-tree' : 'broad-canopy-shade-tree', {}, { x, z, ry: hash(x + z) * 6, parent: g }));
  for (const x of [-30, 26]) P.push(NB('cobra-head-street-light', {}, { x, z: 3.3, y: 0.05, ry: Math.PI, parent: g }));
  P.push(NB('curbside-mailbox', {}, { x: -4.9, z: -3.1, y: 0.05, parent: g }));
  P.push(NB('garden-birdbath', {}, { x: -15.5, z: -9.5, parent: g }));
  const parts = await Promise.all(P);
  // lawns: a big plane, ending at the beach west of x = -66 m (the sea of the plate shows at the end of the street)
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), std('#5f9a45', { roughness: 0.95 }));
  lawn.rotation.x = -Math.PI / 2; lawn.scale.set(380 * S, 420 * S, 1); lawn.position.set((-66 + 190) * S, -0.02 * S, 0); lawn.receiveShadow = true; g.add(lawn);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), std('#e6d4a6', { roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.scale.set(14 * S, 420 * S, 1); sand.position.set(-73 * S, -0.05 * S, 0); sand.receiveShadow = true; g.add(sand);
  // a low stripe of lawn texture: lighter mown stripes
  const stripes = canvasTex(256, 256, (x, W, H) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#e6eedc'; x.fillRect(0, i * 32, W, 32); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(380 / 3, 420 / 3); lawn.material.map = stripes;
  const house = parts.find((o) => o.name === 'crushHouse');
  return { group: g, parts, house, lawn };
}

// ---------------------------------------------------------------- her hedge: a kit run with a porthole for her face
export async function herHedge(hedgeH) {
  const U = holeUniforms();
  const g = await NB('clipped-boundary-hedge-run', { height: hedgeH, trim: 0.75 }, { x: 0, z: HEDGE_Z });
  g.name = 'herHedge'; cutHole(g, U); g.userData.noAO = true;
  g.traverse((o) => { if (o.isMesh) o.userData.noAO = true; });
  const foliage = std('#4e8148', { roughness: 0.9, flatShading: true });
  const sprig = std('#6fa45c', { roughness: 0.9, flatShading: true });
  // shaggy tufts on top (cut by the three strokes), a fringe of leaf clumps round the porthole
  const blob = new THREE.IcosahedronGeometry(1, 0);
  const tufts = new THREE.InstancedMesh(blob, sprig, 90); tufts.castShadow = true; tufts.receiveShadow = true; tufts.frustumCulled = false;
  const TF = []; for (let i = 0; i < 90; i++) TF.push({ x: (hash(i * 3.1) - 0.5) * 3.8, z: (hash(i * 5.7) - 0.5) * 0.7, s: 0.1 + 0.09 * hash(i * 2.3), h: 0.06 + 0.2 * hash(i * 9.1), r: hash(i) * 6 });
  const fringe = new THREE.InstancedMesh(blob, foliage, 26); fringe.castShadow = false; fringe.receiveShadow = true; fringe.frustumCulled = false;
  const root = new THREE.Group(); root.add(g, tufts, fringe);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // cut(k): k = 0 shaggy .. 3 every stroke done; a tuft is gone once the stroke whose third of the run it sits in has passed
  root.setTufts = (cutK, ears = []) => {
    TF.forEach((f, i) => {
      const third = f.x < -0.63 ? 0 : f.x < 0.63 ? 1 : 2, gone = cutK > third + 0.5;
      const near = ears.some((p) => Math.hypot(p.x - f.x, p.z - f.z) < 0.16);
      const s = gone || near ? 0 : f.s * S;
      mtx.compose(M(f.x, hedgeH + f.h * 0.5 - 0.04, HEDGE_Z + f.z), q.setFromEuler(e.set(f.r, f.r * 2, 0)), v3(s, s * (1 + f.h * 4), s));
      tufts.setMatrixAt(i, mtx);
    });
    tufts.instanceMatrix.needsUpdate = true;
  };
  root.TF = TF;
  // the fringe sits on the rim of the hole (world units), facing n
  root.setFringe = (c, n, up, rx, ry, k = 1) => {
    const R = new THREE.Vector3().crossVectors(up, n).normalize();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, s = (0.42 + 0.22 * hash(i * 7.7)) * S * 0.105 * k;
      const p = c.clone().addScaledVector(R, Math.cos(a) * rx * 1.08).addScaledVector(up, Math.sin(a) * ry * 1.04).addScaledVector(n, 0.03 * S + 0.03 * S * hash(i));
      mtx.compose(p, q.setFromEuler(e.set(a, a * 1.7, 0)), v3(s, s * 0.8, s));
      fringe.setMatrixAt(i, mtx);
    }
    fringe.instanceMatrix.needsUpdate = true;
  };
  root.U = U; root.hedge = g;
  return root;
}

// ---------------------------------------------------------------- the lamp-post costume
// (local frame: origin on the ground at the column's axis, the porthole toward +z; units). A tall fluted column of radius
// bodyR holds the wearer (arms hidden inside), the porthole cut at faceY; brass bands, a slim upper pole, a lantern on top.
export function lampCostume({ bodyR, shoulderY, faceY, topY }) {
  const g = new THREE.Group(); g.name = 'lampCostume';
  const U = holeUniforms();
  const green = std('#24392f', { roughness: 0.45, metalness: 0.35 }), brass = std('#c9a052', { roughness: 0.32, metalness: 0.8 });
  const fluted = std('#24392f', { roughness: 0.42, metalness: 0.35, flatShading: true });
  const add = (geo, mat, y, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; parent.add(m); return m; };
  add(new THREE.CylinderGeometry(bodyR * 1.42, bodyR * 1.5, 0.45, 20), green, 0.225);
  add(new THREE.CylinderGeometry(bodyR * 1.22, bodyR * 1.34, 0.4, 20), green, 0.65);
  const colH = topY - 0.85;
  const col = add(new THREE.CylinderGeometry(bodyR, bodyR * 1.06, colH, 16, 1, true), fluted, 0.85 + colH / 2);
  const band = (y, r, t = 0.09) => { const m = add(new THREE.TorusGeometry(r, t, 8, 28), brass, y); m.rotation.x = Math.PI / 2; return m; };
  band(0.9, bodyR * 1.07); band(shoulderY - 0.45, bodyR * 1.02, 0.07);
  const cap = add(new THREE.CylinderGeometry(bodyR * 0.55, bodyR * 1.08, 0.5, 20), green, topY + 0.25);
  band(topY + 0.02, bodyR * 1.06, 0.1);
  const poleH = 4.2;
  add(new THREE.CylinderGeometry(0.22, 0.32, poleH, 12), green, topY + 0.5 + poleH / 2);
  band(topY + 0.5 + poleH * 0.35, 0.3, 0.06); band(topY + 0.5 + poleH * 0.7, 0.27, 0.06);
  // the porthole's brass ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 10, 36), brass); g.add(ring);
  const lantern = new THREE.Group(); lantern.position.y = topY + 0.5 + poleH; g.add(lantern);
  const glassMat = std('#fff3d6', { emissive: '#ffd08a', emissiveIntensity: 0.0, roughness: 0.2 });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 1.3, 6), glassMat); glass.position.y = 0.75; lantern.add(glass);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.36, 0.07), green); b.position.set(Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.55); b.rotation.z = Math.cos(a) * 0.12; b.rotation.x = -Math.sin(a) * 0.12; lantern.add(b); }
  const capG = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.75, 6), green); capG.position.y = 1.75; lantern.add(capG);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), brass); fin.position.y = 2.22; lantern.add(fin);
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.16, 6), green); tray.position.y = 0.05; lantern.add(tray);
  shadowAll(g);
  cutHole(col, U); col.userData.noAO = true;
  // the inside of the column: a dark lining so the tunnel round the face reads as the costume's inside
  g.userData = { U, glass, glassMat, lantern, col, ring, faceY, bodyR, headR: bodyR, topY, lampY: lantern.position.y + 0.75 };
  g.setPorthole = (rx, ry) => {
    g.updateMatrixWorld(true);
    const c = g.localToWorld(v3(0, faceY, bodyR)), n = v3(0, 0, 1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()));
    U.uHC.value.copy(c); U.uHN.value.copy(n); U.uHU.value.set(0, 1, 0); U.uHR.value.set(rx, ry); U.uHD.value = bodyR * 0.75; U.uHIn.value = 0.25;
    ring.position.set(0, faceY, bodyR + 0.03); ring.scale.set(rx * 1.04, ry * 1.04, 1.2); ring.rotation.set(0, 0, 0);
  };
  return g;
}

// ---------------------------------------------------------------- the hedge union: kit shrubs on root feet, signs, a hard hat
export async function unionHedge(i, signText) {
  const g = new THREE.Group(); g.name = 'union' + i;
  const bodyP = new THREE.Group(); g.add(bodyP);
  const shrub = await NB('trimmed-foundation-shrub', { shape: i % 3 === 0 ? 'ball' : 'block', size: 1.1, bristle: 0.9 }, { s: 1.15 + 0.12 * hash(i * 3), parent: bodyP });
  // hide the mulch bed: the shrub stands on its feet
  shrub.position.y = 0.55 * S; shrub.traverse((o) => { if (o.name === 'mulch-bed') o.visible = false; });
  const bark = std('#6a4a2c', { roughness: 0.9 });
  const feet = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(s * 0.32 * S, 0.62 * S, 0); g.add(f);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * S, 0.1 * S, 0.6 * S, 7), bark); leg.position.y = -0.3 * S; f.add(leg);
    for (let k = 0; k < 3; k++) { const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.06 * S, 0.3 * S, 5), bark); toe.position.set((k - 1) * 0.08 * S, -0.58 * S, 0.1 * S); toe.rotation.set(1.35, 0, (k - 1) * 0.5); f.add(toe); }
    feet.push(f);
  }
  shadowAll(g);
  if (signText) {
    const sg = picketSign(signText); sg.position.set(0.28 * S, 1.2 * S, 0.12 * S); sg.rotation.z = -0.08; bodyP.add(sg); g.userData.sign = sg;
  }
  g.userData.feet = feet; g.userData.body = bodyP;
  return g;
}
export function picketSign(text) {
  const g = new THREE.Group();
  const t = canvasTex(512, 320, (x, W, H) => { x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c33'; x.lineWidth = 14; x.strokeRect(10, 10, W - 20, H - 20); x.fillStyle = '#1c2a1c'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const L = text.split('\n'); let px = L.length > 1 ? 92 : 116; x.font = FONT(900, px); const wd = Math.max(...L.map((l) => x.measureText(l).width)); if (wd > W * 0.86) { px *= W * 0.86 / wd; x.font = FONT(900, px); }
    L.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * px * 1.08)); });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.8 * S, 0.5 * S, 0.03 * S), [std('#e9e1cc'), std('#e9e1cc'), std('#e9e1cc'), std('#e9e1cc'), std('#ffffff', { map: t }), std('#ffffff', { map: t })]);
  board.position.y = 0.75 * S; g.add(board);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 1.1 * S, 0.05 * S), std('#b08850')); post.position.y = 0.3 * S; g.add(post);
  shadowAll(g); return g;
}
export function hardHat() {
  const g = new THREE.Group(), y = std('#f2c218', { roughness: 0.35 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36 * S, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), y); g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * S, 0.46 * S, 0.04 * S, 24), y); brim.scale.z = 1.15; brim.position.z = 0.04 * S; g.add(brim);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.08 * S, 0.06 * S, 0.66 * S), y); ridge.position.y = 0.33 * S; g.add(ridge);
  return shadowAll(g);
}
export function twig(len = 1.1) {
  const g = new THREE.Group(), bark = std('#6a4a2c', { roughness: 0.9 }), leaf = std('#5c9a48', { roughness: 0.8, flatShading: true });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * S, 0.06 * S, len * S, 6), bark); b.rotation.x = Math.PI / 2; b.position.z = len * S / 2; g.add(b);
  for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 * S, 0), leaf); l.position.set((k % 2 ? 1 : -1) * 0.05 * S, 0.03 * S, (0.4 + k * 0.17) * len * S); g.add(l); }
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * S, 0.03 * S, 0.22 * S, 5), bark); tip.rotation.x = Math.PI / 2; tip.position.set(0.06 * S, 0, len * S); tip.rotation.y = 0.5; g.add(tip);
  return shadowAll(g);
}

// ---------------------------------------------------------------- shears (origin at the pivot; blades toward +z, handles -z)
export function shears() {
  const g = new THREE.Group(), steel = std('#c8ced4', { roughness: 0.25, metalness: 0.9 }), wood = std('#a0522d', { roughness: 0.6 }), grip = std('#2f8f4e', { roughness: 0.5 });
  const half = (s) => {
    const h = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 0.012 * S, 0.34 * S), steel); blade.position.set(s * 0.018 * S, 0, 0.17 * S); h.add(blade);
    const edge = new THREE.Mesh(new THREE.ConeGeometry(0.025 * S, 0.06 * S, 4), steel); edge.rotation.x = Math.PI / 2; edge.position.set(s * 0.018 * S, 0, 0.37 * S); h.add(edge);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * S, 0.026 * S, 0.42 * S, 8), wood); handle.rotation.x = Math.PI / 2; handle.position.z = -0.24 * S; h.add(handle);
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * S, 0.028 * S, 0.16 * S, 8), grip); g2.rotation.x = Math.PI / 2; g2.position.z = -0.38 * S; h.add(g2);
    return h;
  };
  const a = half(1), b = half(-1); g.add(a, b);
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.04 * S, 10), steel); g.add(bolt);
  g.open = (k) => { a.rotation.y = 0.32 * k; b.rotation.y = -0.32 * k; };
  g.grips = () => [a.localToWorld(v3(0, 0, -0.36 * S)), b.localToWorld(v3(0, 0, -0.36 * S))];
  return shadowAll(g);
}

// ---------------------------------------------------------------- the hose: a tube from the tap to the nozzle, the water as a scrolling stream
export function hose() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), std('#3aa35a', { roughness: 0.55 })); tube.castShadow = true; g.add(tube);
  const nozzle = new THREE.Group(); g.add(nozzle);
  const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.045 * S, 0.22 * S, 10), std('#e2b33c', { roughness: 0.3, metalness: 0.6 })); nz.rotation.x = Math.PI / 2; nz.position.z = 0.11 * S; nozzle.add(nz);
  const water = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    uniforms: { uT: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; uniform float uT, uA; void main(){ float s = 0.55 + 0.45 * sin(vU.x * 60.0 - uT * 40.0) * sin(vU.y * 6.283); float e = smoothstep(0.0, 0.08, vU.x) * (1.0 - smoothstep(0.85, 1.0, vU.x)); gl_FragColor = vec4(mix(vec3(0.75, 0.9, 1.0), vec3(1.0), s), (0.35 + 0.35 * s) * e * uA); }' }));
  water.userData.noAO = true; water.castShadow = false; g.add(water);
  g.setPath = (pts) => { tube.geometry.dispose(); tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.035 * S, 8, false); };
  g.setWater = (pts, t, on) => { water.visible = on; if (!on) return; water.geometry.dispose(); water.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04 * S, 8, false); water.material.uniforms.uT.value = t; };
  g.nozzle = nozzle; g.water = water;
  return g;
}

// ---------------------------------------------------------------- signs, papers
export function toLetSign() {
  const t = canvasTex(640, 480, (x, W, H) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#d62f3a'; x.fillRect(0, 0, W, 150);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(900, 104); x.fillText('HEDGE TO LET', W / 2, 78);
    x.fillStyle = '#1d2230'; x.font = FONT(900, 70); x.fillText('ROOM FOR ONE.', W / 2, 225); x.font = FONT(800, 58); x.fillText('NO QUESTIONS', W / 2, 320); x.fillText('ASKED.', W / 2, 390);
    x.strokeStyle = '#1d2230'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); });
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.75 * S, 0.56 * S, 0.025 * S), [std('#ddd'), std('#ddd'), std('#ddd'), std('#ddd'), std('#ffffff', { map: t, roughness: 0.5 }), std('#eeeeee')]);
  board.position.y = 0.95 * S; g.add(board);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 1.3 * S, 0.06 * S), std('#d9d9d9')); post.position.set(0, 0.6 * S, -0.03 * S); g.add(post);
  return shadowAll(g);
}
export function paperTex(kind) {
  if (kind === 'lease') return canvasTex(384, 512, (x, W, H) => { x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, W, H); x.fillStyle = '#222'; x.textAlign = 'center'; x.font = FONT(900, 52); x.fillText('LEASE', W / 2, 70); x.font = FONT(700, 22); x.fillText('ONE (1) HEDGE, FURNISHED WITH LEAVES', W / 2, 112);
    x.fillStyle = '#888'; for (let i = 0; i < 9; i++) x.fillRect(40, 150 + i * 30, W - 80 - (i % 3) * 40, 8); x.fillStyle = '#222'; x.font = FONT(800, 26); x.textAlign = 'left'; x.fillText('RENT: 9 APPLES / WEEK', 40, 450); x.strokeStyle = '#334'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 490); x.bezierCurveTo(90, 460, 120, 510, 170, 480); x.stroke(); });
  if (kind === 'stamped') return canvasTex(384, 512, (x, W, H) => { x.drawImage(paperTex('lease').image, 0, 0); x.save(); x.translate(270, 420); x.rotate(-0.25); x.strokeStyle = 'rgba(200,30,40,0.85)'; x.lineWidth = 7; x.strokeRect(-90, -38, 180, 76); x.fillStyle = 'rgba(200,30,40,0.85)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(900, 44); x.fillText('LET!', 0, 2); x.restore(); });
  if (kind === 'invoice') return canvasTex(384, 512, (x, W, H) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.fillStyle = '#1f2533'; x.textAlign = 'center'; x.font = FONT(900, 58); x.fillText('INVOICE', W / 2, 76); x.font = FONT(700, 22); x.fillText('PRIVATE EYE SERVICES', W / 2, 118);
    x.textAlign = 'left'; x.font = FONT(700, 24); const L = [['Surveillance', '4 apples'], ['Photos (bread)', '3 apples'], ['Hat', '2 apples']]; L.forEach(([a, b], i) => { x.fillText(a, 34, 190 + i * 50); x.textAlign = 'right'; x.fillText(b, W - 34, 190 + i * 50); x.textAlign = 'left'; });
    x.fillRect(34, 352, W - 68, 4); x.font = FONT(900, 34); x.fillText('TOTAL', 34, 404); x.textAlign = 'right'; x.fillText('9 APPLES', W - 34, 404); x.textAlign = 'center'; x.font = FONT(700, 20); x.fillText('same rates for everyone', W / 2, 470); });
  return null;
}
export function paperSheet(tex, w = 0.21, h = 0.28) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), [std('#ffffff', { map: tex, side: THREE.DoubleSide, roughness: 0.9 })][0]);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function stamp() {
  const g = new THREE.Group();
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045 * S, 12, 8), std('#5a3a22', { roughness: 0.5 })); knob.position.y = 0.16 * S; g.add(knob);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * S, 0.03 * S, 0.1 * S, 10), std('#5a3a22')); stem.position.y = 0.09 * S; g.add(stem);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.11 * S, 0.04 * S, 0.07 * S), std('#3a3a3a')); base.position.y = 0.02 * S; g.add(base);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.105 * S, 0.008 * S, 0.065 * S), std('#c21f2f')); pad.position.y = -0.002 * S; g.add(pad);
  return shadowAll(g);
}
// paper confetti (the torn lease): small instanced quads with poses from t
export function confetti(n, tex) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06 * S, 0.075 * S), std('#ffffff', { map: tex, side: THREE.DoubleSide, roughness: 0.9 }), n);
  im.castShadow = true; im.frustumCulled = false; im.count = 0; return im;
}

// ---------------------------------------------------------------- the private eye's kit (on the gull's bones)
export function trenchCoat(h) {
  const g = new THREE.Group(), tan = std('#b89a68', { roughness: 0.8, side: THREE.DoubleSide }), belt = std('#7a5c34', { roughness: 0.7 });
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * h, 0.33 * h, 0.42 * h, 16, 1, true), tan); coat.position.y = -0.2 * h; g.add(coat);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2 * h, 0.04 * h, 8, 18), tan); collar.rotation.x = Math.PI / 2; collar.position.y = 0.0; g.add(collar);
  const lapL = new THREE.Mesh(new THREE.BoxGeometry(0.09 * h, 0.16 * h, 0.02 * h), tan); lapL.position.set(0.07 * h, -0.08 * h, 0.2 * h); lapL.rotation.set(-0.3, 0, 0.35); g.add(lapL);
  const lapR = lapL.clone(); lapR.position.x = -0.07 * h; lapR.rotation.z = -0.35; g.add(lapR);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.272 * h, 0.272 * h, 0.045 * h, 16, 1, true), belt); b.position.y = -0.22 * h; g.add(b);
  return shadowAll(g);
}
export function fedora(h) {
  const g = new THREE.Group(), felt = std('#5a4632', { roughness: 0.7 }), band = std('#262019');
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * h, 0.2 * h, 0.012 * h, 24), felt); g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * h, 0.12 * h, 0.12 * h, 18), felt); crown.position.y = 0.065 * h; g.add(crown);
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.122 * h, 0.122 * h, 0.03 * h, 18, 1, true), band); bd.position.y = 0.025 * h; g.add(bd);
  return shadowAll(g);
}
export function camera(h) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16 * h, 0.1 * h, 0.07 * h), std('#24262b', { roughness: 0.45 })); g.add(body);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * h, 0.04 * h, 0.05 * h, 16), std('#1a1b1e', { roughness: 0.3, metalness: 0.4 })); lens.rotation.x = Math.PI / 2; lens.position.z = 0.055 * h; g.add(lens);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.028 * h, 16), std('#5b7aa6', { roughness: 0.05, metalness: 0.3 })); glass.position.z = 0.081 * h; g.add(glass);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.05 * h, 0.025 * h, 0.04 * h), std('#c8c8c8', { metalness: 0.6, roughness: 0.3 })); top.position.set(0.04 * h, 0.06 * h, 0); g.add(top);
  const flash = new THREE.Mesh(new THREE.BoxGeometry(0.035 * h, 0.022 * h, 0.006 * h), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0 })); flash.position.set(-0.045 * h, 0.03 * h, 0.037 * h); g.add(flash);
  g.userData.flash = flash;
  return shadowAll(g);
}

// ---------------------------------------------------------------- polaroids (bread, mostly)
const BREADS = ['sandwich', 'baguette', 'bagel', 'roll', 'elbow', 'toast', 'croissant', 'pretzel'];
function drawBread(x, k, W, H) {
  const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#9fd0f0'); sky.addColorStop(1, '#d9ecd0'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  x.fillStyle = '#8a8f94'; x.fillRect(0, H * 0.68, W, H * 0.32);   // pavement
  const crust = '#c98a3e', crumb = '#f2d49a';
  x.save(); x.translate(W / 2, H * 0.6);
  if (k === 'sandwich') { x.fillStyle = crust; x.beginPath(); x.moveTo(-90, 40); x.lineTo(90, 40); x.lineTo(0, -80); x.fill(); x.fillStyle = '#6fbf4a'; x.fillRect(-80, 8, 160, 12); x.fillStyle = '#e8574a'; x.fillRect(-70, -4, 140, 10); }
  else if (k === 'baguette') { x.rotate(-0.35); x.fillStyle = crust; x.beginPath(); x.ellipse(0, 0, 130, 26, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = crumb; x.lineWidth = 6; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 44 - 14, -10); x.lineTo(i * 44 + 14, 10); x.stroke(); } }
  else if (k === 'bagel') { x.fillStyle = crust; x.beginPath(); x.arc(0, 0, 70, 0, Math.PI * 2); x.fill(); x.fillStyle = '#8a8f94'; x.beginPath(); x.arc(0, 0, 24, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff6e0'; for (let i = 0; i < 14; i++) { const a = i * 0.45; x.fillRect(Math.cos(a) * 48, Math.sin(a) * 48, 5, 3); } }
  else if (k === 'roll') { x.fillStyle = crust; x.beginPath(); x.ellipse(0, 0, 70, 52, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = crumb; x.lineWidth = 6; x.beginPath(); x.moveTo(-30, -20); x.quadraticCurveTo(0, -36, 30, -20); x.stroke(); }
  else if (k === 'toast') { x.fillStyle = crust; x.fillRect(-70, -70, 140, 130); x.fillStyle = crumb; x.fillRect(-58, -58, 116, 106); }
  else if (k === 'croissant') { x.fillStyle = crust; for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(i * 30, Math.abs(i) * 14, 26, 40 - Math.abs(i) * 8, i * 0.4, 0, Math.PI * 2); x.fill(); } }
  else if (k === 'pretzel') { x.strokeStyle = crust; x.lineWidth = 22; x.beginPath(); x.arc(-34, -10, 40, 0.3, Math.PI * 2 - 0.3); x.stroke(); x.beginPath(); x.arc(34, -10, 40, Math.PI + 0.3, Math.PI * 3 - 0.3); x.stroke(); }
  else if (k === 'elbow') {   // a blurry elbow in a grey hoodie sleeve, and the lamp post behind it (the second-watch detail)
    x.restore(); x.save(); x.filter = 'blur(5px)'; x.fillStyle = '#7b7f87'; x.beginPath(); x.ellipse(W * 0.4, H * 0.55, 110, 70, -0.4, 0, Math.PI * 2); x.fill(); x.filter = 'none';
    x.fillStyle = '#24392f'; x.fillRect(W * 0.78, H * 0.18, 26, H * 0.52); x.fillRect(W * 0.76, H * 0.12, 34, 30); x.fillStyle = '#ffd98a'; x.fillRect(W * 0.775, H * 0.08, 28, 22);
  }
  x.restore();
}
export function polaroid(k) {
  const tex = canvasTex(300, 360, (x, W, H) => { x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(18, 18, W - 36, W - 36); x.clip(); x.translate(18, 18); drawBread(x, BREADS[k % BREADS.length], W - 36, W - 36); x.restore(); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.15 * S, 0.003 * S, 0.18 * S), [std('#f4f4ee'), std('#f4f4ee'), std('#ffffff', { map: tex, roughness: 0.55 }), std('#eeeeea'), std('#f4f4ee'), std('#f4f4ee')]);
  m.castShadow = true; m.receiveShadow = true;
  // the top face (+y) carries the photo; uv: rotate so the image reads from +z
  return m;
}
export const BREAD_N = BREADS.length;

// ---------------------------------------------------------------- the newspaper office pieces: typewriter, column sheet
export function typewriter() {
  const g = new THREE.Group(), body = std('#2f6f6a', { roughness: 0.35, metalness: 0.2 }), dark = std('#1d2221', { roughness: 0.5 }), chrome = std('#d0d4d8', { roughness: 0.2, metalness: 0.9 });
  const b = new Batch();
  b.box(body, 0.42 * S, 0.12 * S, 0.34 * S, 0, 0.06 * S, 0, { r: 0.03 * S });
  b.box(body, 0.4 * S, 0.1 * S, 0.14 * S, 0, 0.15 * S, -0.08 * S, { r: 0.03 * S });
  b.done(g);
  const platen = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * S, 0.035 * S, 0.46 * S, 16), dark); platen.rotation.z = Math.PI / 2; platen.position.set(0, 0.22 * S, -0.08 * S); g.add(platen);
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.03 * S, 12), chrome); k.rotation.z = Math.PI / 2; k.position.set(s * 0.245 * S, 0.22 * S, -0.08 * S); g.add(k); }
  const keyM = std('#f2efe6', { roughness: 0.4 });
  const keys = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014 * S, 0.014 * S, 0.012 * S, 10), keyM, 40); let i = 0; const mt = new THREE.Matrix4();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { mt.makeTranslation((c - 4.5) * 0.036 * S + r * 0.006 * S, (0.125 + r * 0.012) * S, (0.13 - r * 0.04) * S); keys.setMatrixAt(i++, mt); }
  g.add(keys); g.userData.keys = keys;
  const sheetT = canvasTex(256, 320, (x, W, H) => { x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, W, H); x.fillStyle = '#222'; x.font = FONT(900, 40); x.textAlign = 'center'; x.fillText('STARS', W / 2, 52); x.font = FONT(600, 16); x.textAlign = 'left'; x.fillText('LEO: Today you will', 22, 98); x.fillText('notice a hedge. Say hi.', 22, 120); x.fillStyle = '#999'; for (let k = 0; k < 6; k++) x.fillRect(22, 150 + k * 22, 200 - (k % 2) * 40, 6); });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.24 * S, 0.3 * S), std('#ffffff', { map: sheetT, side: THREE.DoubleSide, roughness: 0.9 })); sheet.position.set(0, 0.34 * S, -0.1 * S); sheet.rotation.x = -0.18; g.add(sheet);
  shadowAll(g); g.userData.sheet = sheet;
  return g;
}
// the newspaper (folded open, held by its sides; local +z faces the reader, the front page toward -z)
export function newspaper() {
  const front = canvasTex(512, 384, (x, W, H) => { x.fillStyle = '#f3f0e6'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.textAlign = 'center'; x.font = FONT(900, 44); x.fillText('THE MORNING LEAF', W / 2, 52); x.fillRect(16, 66, W - 32, 4);
    x.font = FONT(900, 34); x.fillText('HEDGES: ARE THEY', W / 4 + 4, 112); x.fillText('UNIONISING?', W / 4 + 4, 148); x.fillStyle = '#777'; for (let k = 0; k < 8; k++) { x.fillRect(20, 176 + k * 22, W / 2 - 40, 7); x.fillRect(W / 2 + 20, 92 + k * 22, W / 2 - 40, 7); } x.fillStyle = '#5c8a4a'; x.fillRect(W / 2 + 20, 280, W / 2 - 40, 84); });
  const inside = canvasTex(512, 384, (x, W, H) => { x.fillStyle = '#f3f0e6'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.textAlign = 'left'; x.font = FONT(900, 40); x.fillText('STARS', W / 2 + 20, 56); x.fillRect(W / 2 + 20, 66, W / 2 - 40, 4);
    x.font = FONT(800, 22); x.fillText('LEO:', W / 2 + 20, 104); x.font = FONT(600, 21); x.fillText('Today you will notice', W / 2 + 20, 132); x.fillText('a hedge. Say hi.', W / 2 + 20, 158);
    x.fillStyle = '#888'; for (let k = 0; k < 5; k++) x.fillRect(W / 2 + 20, 196 + k * 30, W / 2 - 60 - (k % 2) * 30, 7); for (let k = 0; k < 12; k++) x.fillRect(20, 30 + k * 26, W / 2 - 50, 7); });
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.56 * S, 0.42 * S, 8, 1);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (0.28 * S); p.setZ(i, (1 - x * x) * -0.04 * S + Math.abs(x) * 0.03 * S); } geo.computeVertexNormals();
  const a = new THREE.Mesh(geo, std('#ffffff', { map: inside, roughness: 0.95 })); g.add(a);
  const gb = geo.clone(), uv = gb.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));   // read the right way round from behind
  const b = new THREE.Mesh(gb, std('#ffffff', { map: front, roughness: 0.95, side: THREE.BackSide })); g.add(b);
  shadowAll(g); g.userData.insideTex = inside;
  return g;
}
export function cerealBowl() {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10; pts.push(new THREE.Vector2((0.03 + 0.07 * Math.sin(a * Math.PI / 2)) * S, (0.065 * (1 - Math.cos(a * Math.PI / 2))) * S)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), std('#f2f4f8', { roughness: 0.3, side: THREE.DoubleSide })); g.add(bowl);
  const milk = new THREE.Mesh(new THREE.CircleGeometry(0.088 * S, 24), std('#fbfaf4', { roughness: 0.3 })); milk.rotation.x = -Math.PI / 2; milk.position.y = 0.05 * S; g.add(milk);
  const loops = new THREE.InstancedMesh(new THREE.TorusGeometry(0.008 * S, 0.004 * S, 6, 10), std('#e9a23b', { roughness: 0.6 }), 18); const mt = new THREE.Matrix4();
  for (let i = 0; i < 18; i++) { const a = hash(i) * 6.28, r = Math.sqrt(hash(i + 3)) * 0.075 * S; mt.makeRotationX(Math.PI / 2 + hash(i + 5)); mt.setPosition(Math.cos(a) * r, 0.053 * S, Math.sin(a) * r); loops.setMatrixAt(i, mt); }
  g.add(loops);
  const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.012 * S, 0.008 * S, 0.16 * S), std('#cfd3d8', { metalness: 0.9, roughness: 0.25 })); spoon.position.set(0.05 * S, 0.08 * S, 0.02 * S); spoon.rotation.set(0.6, 0.5, 0); g.add(spoon);
  return shadowAll(g);
}
// the corkboard of hedge photos with red string (local +z toward the street)
export function corkboard() {
  const t = canvasTex(640, 480, (x, W, H) => {
    x.fillStyle = '#b98a56'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + 60 * hash(i)},${60 + 40 * hash(i + 1)},30,0.25)`; x.fillRect(hash(i * 3) * W, hash(i * 7) * H, 3, 3); }
    const P = []; for (let i = 0; i < 11; i++) P.push([70 + (i % 4) * 160 + hash(i) * 30, 70 + Math.floor(i / 4) * 140 + hash(i + 9) * 30]);
    x.strokeStyle = '#d0141e'; x.lineWidth = 4; const pairs = [[0, 5], [5, 2], [2, 7], [7, 9], [1, 6], [6, 10], [3, 6], [4, 9], [8, 5], [0, 10], [3, 8]];
    for (const [a, b] of pairs) { x.beginPath(); x.moveTo(P[a][0] + 40, P[a][1] + 10); x.lineTo(P[b][0] + 40, P[b][1] + 10); x.stroke(); }
    P.forEach(([px, py], i) => { x.save(); x.translate(px + 40, py + 45); x.rotate((hash(i * 5) - 0.5) * 0.3); x.fillStyle = '#fbfbf6'; x.fillRect(-48, -52, 96, 108); x.fillStyle = '#9fd0f0'; x.fillRect(-40, -44, 80, 80); x.fillStyle = '#4e8148'; x.fillRect(-40, -12, 80, 48);
      x.fillStyle = '#f4c3d6'; x.fillRect(-8, -22, 4, 12); x.fillRect(4, -22, 4, 12); x.fillStyle = '#f1d2b8'; x.fillRect(-7, 0, 14, 10); x.restore(); x.fillStyle = '#d0141e'; x.beginPath(); x.arc(px + 40, py + 8, 7, 0, 7); x.fill(); });
    x.fillStyle = '#111'; x.font = FONT(900, 34); x.textAlign = 'center'; x.fillText('HER?', W - 70, H - 30);
  });
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.5 * S, 1.1 * S, 0.04 * S), [std('#6a4a2a'), std('#6a4a2a'), std('#6a4a2a'), std('#6a4a2a'), std('#ffffff', { map: t, roughness: 0.9 }), std('#6a4a2a')]);
  g.add(board); const fr = new Batch(), wood = std('#5a3a1e', { roughness: 0.6 });
  fr.box(wood, 1.6 * S, 0.07 * S, 0.07 * S, 0, 0.55 * S, 0.02 * S); fr.box(wood, 1.6 * S, 0.07 * S, 0.07 * S, 0, -0.55 * S, 0.02 * S); fr.box(wood, 0.07 * S, 1.17 * S, 0.07 * S, 0.77 * S, 0, 0.02 * S); fr.box(wood, 0.07 * S, 1.17 * S, 0.07 * S, -0.77 * S, 0, 0.02 * S); fr.done(g);
  return shadowAll(g);
}

// ---------------------------------------------------------------- the union seal (crossed shears in a ring of words)
export function unionSeal() {
  const t = canvasTex(1024, 1024, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.translate(W / 2, H / 2); x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff';
    x.lineWidth = 22; x.beginPath(); x.arc(0, 0, 470, 0, 7); x.stroke(); x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 360, 0, 7); x.stroke();
    x.font = FONT(900, 74); x.textAlign = 'center'; x.textBaseline = 'middle';
    const txt = '  HEDGE UNION  *  LOCAL 900  *  PLANTS NOT PLANS  *'; const n = txt.length;
    for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * Math.PI * 2); x.fillText(txt[i], 0, -415); x.restore(); }
    for (const s of [-1, 1]) {   // crossed shears
      x.save(); x.rotate(s * 0.62); x.beginPath(); x.moveTo(-26, -300); x.lineTo(26, -300); x.lineTo(14, 20); x.lineTo(-14, 20); x.closePath(); x.fill();
      x.lineWidth = 26; x.beginPath(); x.ellipse(0, 150, 46, 110, 0, 0, 7); x.stroke(); x.restore();
    }
    x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill();
    for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.beginPath(); x.ellipse(0, -330, 12, 26, 0, 0, 7); x.fill(); x.restore(); }
  });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { map: { value: t }, uA: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color('#5dff8a') }, uHot: { value: new THREE.Color('#e8ffe8') } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform sampler2D map; uniform float uA, uT; uniform vec3 uCol, uHot;
      void main(){ vec2 c = vU - 0.5; float r = length(c); float a = texture2D(map, vU).a; float glow = 0.0;
        for (int i = 0; i < 8; i++) { float k = float(i) / 8.0 * 6.283; glow += texture2D(map, vU + vec2(cos(k), sin(k)) * 0.012).a; } glow /= 8.0;
        float sweep = 0.5 + 0.5 * sin(atan(c.y, c.x) * 3.0 - uT * 4.0);
        vec3 col = uCol * (glow * 0.9 + a * 0.6) * (0.75 + 0.5 * sweep) + uHot * a * 0.55;
        gl_FragColor = vec4(col * uA * 1.6, 1.0) * step(r, 0.5); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.rotation.x = -Math.PI / 2; mesh.userData.noAO = true; mesh.castShadow = false; mesh.renderOrder = 5;
  return mesh;
}

// ---------------------------------------------------------------- leaves: one instanced mesh, poses from a list each frame
export function leafField(n = 400) {
  const t = canvasTex(128, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.translate(W / 2, H / 2); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, -58); x.quadraticCurveTo(46, -10, 0, 58); x.quadraticCurveTo(-46, -10, 0, -58); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -50); x.lineTo(0, 54); x.stroke(); });
  const mat = std('#ffffff', { map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11 * S, 0.11 * S), mat, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0;
  const col = new THREE.Color(), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = v3(1, 1, 1);
  const pal = ['#4e8148', '#6fa45c', '#3f7040', '#7fb468', '#5c9a48'];
  im.setList = (list) => {
    let k = 0;
    for (const L of list) { if (k >= n) break; sc.setScalar(L.s ?? 1); mt.compose(L.p, q.setFromEuler(e.set(L.r[0], L.r[1], L.r[2])), sc); im.setMatrixAt(k, mt); im.setColorAt(k, col.set(pal[(L.c ?? k) % pal.length])); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  };
  im.setList([{ p: v3(0, -1e4, 0), r: [0, 0, 0] }]); im.count = 0;
  return im;
}

// ---------------------------------------------------------------- rooms: the crush's kitchen (on his house's footprint) and the newspaper office
// a box room: floor, ceiling, four walls; the front wall (+z) has a window (x0..x1, y0..y1 local); units world, origin at floor centre
export function room({ w, d, h, win, wall = '#f1e9da', floor = '#c49a6c', name = 'room', backWin = null }) {
  const g = new THREE.Group(); g.name = name; const b = new Batch(); const wm = std(wall, { roughness: 0.9 }), fm = std(floor, { roughness: 0.7 }), trim = std('#ffffff', { roughness: 0.6 });
  b.box(fm, w, 0.2, d, 0, -0.1, 0, { r: 0.02 });
  b.box(wm, w, 0.2, d, 0, h + 0.1, 0, { r: 0.02 });
  b.box(wm, 0.3, h, d, -w / 2 - 0.15, h / 2, 0, { r: 0.02 }); b.box(wm, 0.3, h, d, w / 2 + 0.15, h / 2, 0, { r: 0.02 });
  const wallWithHole = (z, H) => {
    if (!H) { b.box(wm, w + 0.6, h, 0.3, 0, h / 2, z, { r: 0.02 }); return; }
    const { x0, x1, y0, y1 } = H;
    b.box(wm, x0 + w / 2 + 0.3, h, 0.3, (-w / 2 - 0.3 + x0) / 2, h / 2, z, { r: 0.02 });
    b.box(wm, w / 2 + 0.3 - x1, h, 0.3, (x1 + w / 2 + 0.3) / 2, h / 2, z, { r: 0.02 });
    b.box(wm, x1 - x0, y0, 0.3, (x0 + x1) / 2, y0 / 2, z, { r: 0.02 });
    b.box(wm, x1 - x0, h - y1, 0.3, (x0 + x1) / 2, (h + y1) / 2, z, { r: 0.02 });
    // the frame and mullion
    b.box(trim, x1 - x0 + 0.3, 0.18, 0.4, (x0 + x1) / 2, y0, z, { r: 0.03 }); b.box(trim, x1 - x0 + 0.3, 0.14, 0.36, (x0 + x1) / 2, y1, z, { r: 0.03 });
    b.box(trim, 0.14, y1 - y0, 0.36, x0, (y0 + y1) / 2, z, { r: 0.03 }); b.box(trim, 0.14, y1 - y0, 0.36, x1, (y0 + y1) / 2, z, { r: 0.03 });
    b.box(trim, 0.1, y1 - y0, 0.2, (x0 + x1) / 2, (y0 + y1) / 2, z, { r: 0.02 });
  };
  wallWithHole(d / 2 + 0.15, win); wallWithHole(-d / 2 - 0.15, backWin);
  b.done(g); shadowAll(g);
  return g;
}
