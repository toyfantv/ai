// The Crying Woman (episode 602, GHOST-02): a moonlit river in rural Mexico and a small adobe house.
//
//   const mir = planeMirror(ctx);                 // one planar reflection across y = 0, shared by the river and the hall puddle
//   const river = riverWater(mir); scene.add(river);   river.U.time / .ring (x, z, k, t0): rings round the woman's feet
//   const ground = riverGround(); groundY(x, z)  // the banks; the water is at y 0, the banks at about +1
//   dressRiver(scene)                             // Polyfork willows, reeds, cattails, stones, agave, the far tree line (loadPF(RIVER_PF) first)
//   const house = adobeHouse(art)                 // the interior at HOUSE: hall, Sofia's room, Mateo's room, the front door, the door of Sofia's room
//   const pud = puddle(mir); pud.set(k)          // water from under Sofia's door, k 0..1
//   ghostHair(c) -> .update(camera, t, part)     // long black hair over an avatar's face (the face stays hidden)
//   shawl(c)                                      // a knitted shawl on the grandmother's shoulders, sized from her torso
//   phone() -> .setUI(state) .setFeed(rt|null)   // the call from home: a caller screen, then the video feed
//   curtains(w, h) -> .set(k)                     // two cotton panels on a rod, 0 open, 1 closed
//
// Everything is a pure function of t: the director poses, these only draw.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, smooth, v3, rng, noise1 } from './core.js';
import { Batch, surf, paint } from './kit.js';
import { pf, pfMany } from './shadowtown.js';
import { hairCurtain } from './folklore.js';

export const RIVER_PF = ['weeping-willow-55e38c', 'adobe-colonial-farmhouse-cf13d8', 'adobe-tapia-wall-run-074dd5', 'river-reed-cluster-cba87e',
  'cattail-reed-6abbb3', 'river-stone-cluster-0b55bc', 'reed-bed-bbbefb', 'agave-faf53a', 'clay-storage-pot-626452', 'cempas-chil-pot-04c481',
  'mulberry-tree-032f4e', 'prickly-pear-cactus-57e065', 'marram-grass-tuft-8c7a99', 'olive-tree-3cb4a4', 'flowering-agave-84b67c'];
export const RIV = { half: 20, bank: 1.1, depth: -3.2 };   // the river runs along x; water |z| < ~20; banks at y ~1.1
export const HOUSE = v3(900, 0, 0);                         // the interior set, far from the river
export const FARM = v3(-8, 0, -150);                        // the house outside (a Polyfork adobe farmhouse), up the path from the river

// ---------------- the banks ----------------
export function groundY(x, z) {
  const a = Math.abs(z + 2.5 * Math.sin(x * 0.018) + 1.5 * Math.sin(x * 0.051 + 1));
  const bank = RIV.bank + 0.35 * noise1(x * 0.05 + z * 0.03) + 0.25 * noise1(x * 0.13 - z * 0.11 + 4);
  const k = smooth(RIV.half - 6, RIV.half + 2.5, a);
  let y = RIV.depth + (bank - RIV.depth) * k;
  // the path from the house down to the water: a shallow worn groove
  const px = x - (FARM.x + (z - FARM.z) * 0.05) ; if (z < -RIV.half && z > FARM.z) y -= 0.18 * Math.exp(-px * px / 14);
  return y;
}
export function riverGround() {
  const N = 260, SZ = 620, g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), r = rng(602);
  const grass = new THREE.Color('#3b5a2c'), dry = new THREE.Color('#6b6a3a'), mud = new THREE.Color('#4a3a2a'), bed = new THREE.Color('#2b2a22'), path = new THREE.Color('#8a7356');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = groundY(x, z); p.setY(i, y);
    const a = Math.abs(z), n = noise1(x * 0.07 + z * 0.09) * 0.5 + 0.5;
    c.copy(grass).lerp(dry, clamp(n * 0.8 + (z < -60 ? 0.25 : 0)));
    c.lerp(mud, smooth(RIV.bank + 0.2, RIV.bank - 0.6, y) * 0.9);
    c.lerp(bed, smooth(-0.2, -1.5, y));
    const px = x - (FARM.x + (z - FARM.z) * 0.05); if (z < -RIV.half + 1 && z > FARM.z) c.lerp(path, 0.75 * Math.exp(-px * px / 20));
    c.multiplyScalar(0.92 + r() * 0.16);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; void a;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: surf('grass').map, normalMap: surf('grass').normalMap, normalScale: new THREE.Vector2(0.5, 0.5) }));
  // tile the grass texture in world units
  const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 14, p.getZ(i) / 14);
  m.receiveShadow = true; m.name = 'cr_ground';
  return m;
}

// ---------------- one planar mirror at y = 0 ----------------
export function planeMirror(ctx, o = {}) {
  const { renderer, scene } = ctx, rt = new THREE.WebGLRenderTarget(o.w ?? 720, o.h ?? 1280, { type: THREE.HalfFloatType });
  const cam = new THREE.PerspectiveCamera(60, 9 / 16, 0.2, 3000);
  const clip = [new THREE.Plane(v3(0, 1, 0), -0.02)], M = new THREE.Matrix4(), B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const U = { tRefl: { value: rt.texture }, uReflM: { value: M } };
  return { rt, U, cam, render(pos, look, fov, hide = [], show = []) {
    cam.position.set(pos.x, -pos.y, pos.z); cam.up.set(0, 1, 0); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(look.x, -look.y, look.z); cam.updateMatrixWorld(true);
    M.multiplyMatrices(B, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const prev = renderer.getRenderTarget(), vis = hide.map((m) => m.visible), svis = show.map((m) => m.visible);
    hide.forEach((m) => { m.visible = false; }); show.forEach((m) => { m.visible = true; });
    renderer.clippingPlanes = clip; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    renderer.clippingPlanes = []; renderer.setRenderTarget(prev); hide.forEach((m, i) => { m.visible = vis[i]; }); show.forEach((m, i) => { m.visible = svis[i]; });
  } };
}

// GLSL shared by the river and the puddle: ripples that flow, rings round a point
const RIPPLE = `
  uniform float uTime, uFlow; uniform vec4 uRing; uniform float uRingT;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
  float wh(vec2 p){
    vec2 q = p + vec2(uTime * uFlow, 0.0);
    float h = vn(q * 0.22) * 0.55 + vn(q * 0.55 + vec2(3.1, 7.7)) * 0.3 + vn(q * 1.4 - vec2(uTime * 0.4, 1.3)) * 0.15;
    if (uRing.z > 0.0) { float d = length(p - uRing.xy); for (int i = 0; i < 3; i++) { float age = mod(uTime - uRingT + float(i) * 0.9, 2.7);
      float r = age * 3.2; h += uRing.z * 0.9 * exp(-pow((d - r) * 1.4, 2.0)) * (1.0 - age / 2.7) * smoothstep(0.0, 0.4, age); } }
    return h; }
  vec2 wgrad(vec2 p){ float e = 0.12; return vec2(wh(p + vec2(e, 0.0)) - wh(p - vec2(e, 0.0)), wh(p + vec2(0.0, e)) - wh(p - vec2(0.0, e))) / (2.0 * e); }
`;
function mirrorPatch(mat, mir, U, key, body) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mir.U, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vRefl; varying vec3 vWP; uniform mat4 uReflM;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRefl = uReflM * modelMatrix * vec4(transformed, 1.0); vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRefl; varying vec3 vWP; uniform sampler2D tRefl;' + RIPPLE + body.head)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + body.normal)
      .replace('#include <opaque_fragment>', body.out + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => key;
}
// the river: dark water that mirrors the moonlit banks and the woman, rippling as it flows; rings where she stands
export function riverWater(mir, o = {}) {
  const U = { uTime: { value: 0 }, uFlow: { value: o.flow ?? 0.9 }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uRingT: { value: 0 },
    uRefl: { value: o.refl ?? 1.0 }, uDeep: { value: new THREE.Color(o.deep ?? '#0b1a20') } };
  const mat = new THREE.MeshStandardMaterial({ color: o.color ?? '#14262c', roughness: 0.16, metalness: 0.0, envMapIntensity: 0.35 });
  mirrorPatch(mat, mir, U, 'cr_river', {
    head: 'uniform float uRefl; uniform vec3 uDeep; vec2 gW;',
    normal: `gW = wgrad(vWP.xz) * 0.11; { vec3 nw = normalize(vec3(-gW.x, 1.0, -gW.y)); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }`,
    out: `{ vec2 ruv = vRefl.xy / vRefl.w + gW * vec2(0.05, 0.08);
      vec3 rc = vec3(0.0); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) rc += texture2D(tRefl, ruv + vec2(float(i), float(j)) * 0.0016).rgb; rc /= 9.0;
      float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); float k = mix(0.35, 0.92, fr) * uRefl;
      outgoingLight = mix(outgoingLight + uDeep * 0.05, rc, k) + outgoingLight * 0.25; }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(640, 60, 1, 1), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0;
  mesh.receiveShadow = true; mesh.userData.noAO = true; mesh.name = 'cr_river'; mesh.U = U;
  return mesh;
}
// water seeping from under a door: a wet stain and a shallow puddle that mirror what stands over them
export function puddle(mir, o = {}) {
  const U = { uTime: { value: 0 }, uFlow: { value: 0.0 }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uRingT: { value: 0 },
    uK: { value: 0 }, uO: { value: new THREE.Vector2(o.x ?? 0, o.z ?? 0) }, uDir: { value: new THREE.Vector2(0, -1) }, uW: { value: o.w ?? 4.4 } };
  const mat = new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.05, metalness: 0.0, transparent: true, depthWrite: false, envMapIntensity: 0.6 });
  mirrorPatch(mat, mir, U, 'cr_puddle', {
    head: 'uniform float uK, uW; uniform vec2 uO, uDir; float pm, wet; vec2 gW;',
    normal: `{ vec2 d = vWP.xz - uO; float along = dot(d, uDir), side = dot(d, vec2(-uDir.y, uDir.x));
        float edge = 0.55 * vn(vWP.xz * 0.9) + 0.35 * vn(vWP.xz * 2.3 + 5.0);
        float reach = uK * 9.0 * (0.75 + 0.5 * vn(vec2(side * 0.35, 1.7)));
        float wid = uW * 0.5 + along * 0.55 * uK;
        pm = smoothstep(0.0, 0.5, reach - along + edge) * smoothstep(0.0, 0.7, wid - abs(side) + edge * 0.8) * step(-0.25, along);
        wet = smoothstep(-0.6, 0.4, reach + 1.2 - along + edge) * smoothstep(-0.8, 0.6, wid + 0.8 - abs(side) + edge);
        gW = wgrad(vWP.xz * 2.2) * 0.04 * pm; vec3 nw = normalize(vec3(-gW.x, 1.0, -gW.y)); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }`,
    out: `{ vec2 ruv = vRefl.xy / vRefl.w + gW * vec2(0.04, 0.06); vec3 rc = texture2D(tRefl, ruv).rgb;
        float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.0);
        outgoingLight = mix(outgoingLight * 0.6, rc, pm * mix(0.55, 0.95, fr)); diffuseColor.a = max(pm, wet * 0.55); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.size ?? 22, o.size ?? 22), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.set(o.x ?? 0, 0.025, o.z ?? 0);
  mesh.receiveShadow = true; mesh.userData.noAO = true; mesh.renderOrder = 2; mesh.name = 'cr_puddle'; mesh.U = U;
  mesh.set = (k, t) => { U.uK.value = k; U.uTime.value = t; mesh.visible = k > 0.001; };
  return mesh;
}

// ---------------- the river's plants and stones ----------------
export function dressRiver(scene) {
  const G = new THREE.Group(); G.name = 'cr_river_dress'; scene.add(G); const r = rng(6021);
  const at = (x, z, s = 1, ry = 0) => ({ x, y: groundY(x, z) - 0.15, z, s, ry });
  // willows: two on the far bank framing where she stands, one on our side over the path
  for (const [x, z, s, ry] of [[-17, 36, 1.25, 0.4], [19, 40, 1.15, -0.7], [-34, -30, 1.1, 2.2], [42, 30, 1.05, 1.1], [-58, 34, 1.2, 2.6], [70, -32, 1.1, 0.3]]) pf('weeping-willow-55e38c', { ...at(x, z, s, ry), parent: G });
  // the far tree line: mulberries and olives, both banks, dark against the sky
  const far = [], olive = [];
  for (let i = 0; i < 70; i++) { const x = -300 + i * 8.7 + r() * 5, side = i % 2 ? 1 : -1, z = side * (52 + r() * 70); if (Math.abs(x - FARM.x) < 40 && side < 0 && z > FARM.z - 30) continue; far.push(at(x, z, 1.4 + r() * 0.9, r() * 6)); }
  for (let i = 0; i < 26; i++) { const x = -150 + r() * 300, z = 46 + r() * 30; olive.push(at(x, z, 1.5 + r() * 0.6, r() * 6)); }
  pfMany('mulberry-tree-032f4e', far, G); pfMany('olive-tree-3cb4a4', olive, G);
  // reeds and cattails along both waterlines (where the bank meets the water)
  const edge = (side, n, id, s0, seed) => { const rr = rng(seed), L = []; for (let i = 0; i < n; i++) { const x = -160 + rr() * 320; let z = side * (RIV.half - 4.5 + rr() * 3.5); for (let k = 0; k < 6; k++) { if (groundY(x, z) > -0.4) break; z += side * 0.8; }
    if (side < 0 && Math.abs(x) < 9) continue;   // keep our side clear in front of Mateo
    if (side > 0 && Math.abs(x - 1) < 9) continue;   // and a gap on the far bank where she stands
    L.push(at(x, z, s0 * (0.8 + rr() * 0.5), rr() * 6)); } return pfMany(id, L, G); };
  edge(1, 70, 'river-reed-cluster-cba87e', 1.4, 1); edge(-1, 60, 'river-reed-cluster-cba87e', 1.3, 2);
  edge(1, 50, 'cattail-reed-6abbb3', 1.6, 3); edge(-1, 46, 'cattail-reed-6abbb3', 1.5, 4); edge(-1, 20, 'reed-bed-bbbefb', 1.3, 5);
  { const L = []; for (let i = 0; i < 40; i++) { const x = -90 + r() * 180, side = r() < 0.5 ? -1 : 1, z = side * (RIV.half - 2 + r() * 4); L.push(at(x, z, 1.4 + r(), r() * 6)); } pfMany('river-stone-cluster-0b55bc', L, G); }
  // dry side: agave, prickly pear, grass tufts
  { const A = [], P = [], T = []; for (let i = 0; i < 40; i++) { const x = -120 + r() * 240, z = -(RIV.half + 8 + r() * 60); if (Math.abs(x - FARM.x - (z - FARM.z) * 0.05) < 7) continue; (i % 3 ? A : P).push(at(x, z, 1.1 + r() * 0.5, r() * 6)); }
    for (let i = 0; i < 160; i++) { const x = -120 + r() * 240, side = r() < 0.6 ? -1 : 1, z = side * (RIV.half + 2 + r() * 40); if (side < 0 && Math.abs(x - FARM.x - (z - FARM.z) * 0.05) < 5) continue; T.push(at(x, z, 1.0 + r() * 0.8, r() * 6)); }
    pfMany('agave-faf53a', A, G); pfMany('prickly-pear-cactus-57e065', P, G); pfMany('marram-grass-tuft-8c7a99', T, G); }
  return G;
}
// the farmhouse outside, up the path: Polyfork's adobe farmhouse with its windows lit, a tapia wall, pots
export function farmOutside(scene) {
  const G = new THREE.Group(); G.name = 'cr_farm'; scene.add(G);
  const y = groundY(FARM.x, FARM.z);
  G.house = pf('adobe-colonial-farmhouse-cf13d8', { x: FARM.x, y: y - 0.2, z: FARM.z, ry: 0, parent: G });
  for (const [x, z, ry] of [[-60, -132, 0], [-46.4, -132, 0], [32, -132, 0], [45.6, -132, 0]]) pf('adobe-tapia-wall-run-074dd5', { x, y: groundY(x, z) - 0.2, z, ry, parent: G });
  for (const [x, z, id, s] of [[-28, -134, 'clay-storage-pot-626452', 2.2], [-24, -133, 'cempas-chil-pot-04c481', 2.2], [12, -133.5, 'cempas-chil-pot-04c481', 2.4], [16, -134, 'clay-storage-pot-626452', 1.9], [-36, -128, 'flowering-agave-84b67c', 1.5]]) pf(id, { x, y: groundY(x, z) - 0.1, z, s, parent: G });
  // lit windows: warm planes just in front of the facade (measured on the model at setup by the director)
  return G;
}

// ---------------- the adobe interior ----------------
// The hall runs along x at HOUSE (floor y 0, ceiling CH). Sofia's room is off its +z wall, Mateo's off its -z wall, grandma's further down.
export const IN = { CH: 12.5, hall: { x0: -14, x1: 14, z0: -5.5, z1: 5.5 }, sofia: { x0: -2, x1: 16, z0: 5.5, z1: 24 }, mateo: { x0: -14, x1: 4, z0: -24, z1: -5.5 },
  sofiaDoor: { x: 7, w: 4.4, h: 8.6 }, mateoDoor: { x: -6, w: 4.4, h: 8.6 }, grandmaDoor: { x: -8, w: 4.4, h: 8.6 }, front: { z: 0, w: 4.8, h: 9.2 } };
function talaveraTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 4; i++) { const o = i * 64; x.fillStyle = '#f2ead8'; x.fillRect(o, 0, 64, 64); x.strokeStyle = '#1f4fa0'; x.lineWidth = 5; x.strokeRect(o + 3, 3, 58, 58);
    x.fillStyle = '#1f4fa0'; x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; x.ellipse(o + 32 + Math.cos(a) * 12, 32 + Math.sin(a) * 12, 9, 5, a, 0, Math.PI * 2); } x.fill();
    x.fillStyle = '#e8b23a'; x.beginPath(); x.arc(o + 32, 32, 6, 0, Math.PI * 2); x.fill(); x.fillStyle = '#1f4fa0'; for (const [a, b] of [[8, 8], [56, 8], [8, 56], [56, 56]]) { x.beginPath(); x.arc(o + a, b, 4, 0, Math.PI * 2); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function plasterTex(base, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const a = r() * 0.06; x.fillStyle = r() < 0.5 ? `rgba(90,60,30,${a})` : `rgba(255,250,235,${a})`; const s = 8 + r() * 60; x.beginPath(); x.ellipse(r() * 512, r() * 512, s, s * (0.4 + r() * 0.6), r() * 3, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function tileTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rng(77);
  x.fillStyle = '#6e4a36'; x.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const h = 14 + r() * 10, l = 38 + r() * 9; x.fillStyle = `hsl(${h},48%,${l}%)`; x.fillRect(i * 128 + 4, j * 128 + 4, 120, 120);
    for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(60,25,10,${r() * 0.12})`; x.beginPath(); x.arc(i * 128 + 4 + r() * 120, j * 128 + 4 + r() * 120, 3 + r() * 16, 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// a striped sarape-like weave (a rug, a blanket)
function weaveTex(cols, seed = 3) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d'), r = rng(seed); let y = 0;
  while (y < 512) { const h = 6 + Math.floor(r() * 26); x.fillStyle = cols[Math.floor(r() * cols.length)]; x.fillRect(0, y, 64, h); if (r() < 0.4) { x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, y + h / 2 - 1, 64, 2); } y += h; }
  for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.1})`; x.fillRect(r() * 64, r() * 512, 1, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function knitTex(base = '#7a3b2e', alt = '#c9a56a') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const band = Math.floor(j / 4) % 4 === 1; x.fillStyle = band ? alt : base; x.beginPath(); x.ellipse(i * 8 + 2, j * 8 + 4, 2.6, 4, 0.5, 0, 7); x.ellipse(i * 8 + 6, j * 8 + 4, 2.6, 4, -0.5, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(i * 8 + 3.6, j * 8, 0.8, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// a panel door hung on a hinge at its left edge (local x 0..w, opens about y); .open(a)
function panelDoor(w, h, col) {
  const G = new THREE.Group(), leaf = new THREE.Group(); G.add(leaf); const b = new Batch(), wood = surf('plank', col, { roughness: 0.7 }), dark = paint('#3a2417', { roughness: 0.6 }), iron = paint('#1c1c1e', { metalness: 0.6, roughness: 0.45 });
  b.box(wood, w, h, 0.32, w / 2, h / 2, 0, { r: 0.04 });
  for (const [y0, y1] of [[0.5, h * 0.45], [h * 0.52, h - 0.5]]) { b.box(dark, w - 1.0, 0.16, 0.1, w / 2, y0 + 0.08, 0.18, { r: 0.03 }); b.box(dark, w - 1.0, 0.16, 0.1, w / 2, y1 - 0.08, 0.18, { r: 0.03 }); b.box(dark, 0.16, y1 - y0, 0.1, 0.58, (y0 + y1) / 2, 0.18, { r: 0.03 }); b.box(dark, 0.16, y1 - y0, 0.1, w - 0.58, (y0 + y1) / 2, 0.18, { r: 0.03 }); }
  b.box(iron, 0.22, 0.5, 0.18, w - 0.45, h * 0.47, 0.24, { r: 0.04 }); b.box(iron, 0.22, 0.5, 0.18, w - 0.45, h * 0.47, -0.24, { r: 0.04 });
  b.done(leaf); G.leaf = leaf; G.open = (a) => { leaf.rotation.y = a; }; return G;
}
export function curtains(w, h, col = '#e9d9b0') {
  const G = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ map: weaveTex(['#f1e2bb', '#e8cf95', '#d9b36a', '#c0504a', '#f1e2bb'], 11), color: col, roughness: 0.95, side: THREE.DoubleSide });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, w + 2, 10), paint('#2b1d14', { roughness: 0.5 })); rod.rotation.z = Math.PI / 2; rod.position.y = h + 0.3; G.add(rod);
  const panels = [-1, 1].map((sd) => { const g = new THREE.PlaneGeometry(w / 2 + 0.5, h, 22, 6); const base = g.attributes.position.array.slice(); const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; G.add(mesh); return { sd, g, base, mesh }; });
  G.set = (k, t = 0) => { panels.forEach(({ sd, g, base, mesh }) => { const p = g.attributes.position, half = w / 2 + 0.5, open = 1 - k, gather = 0.28 + 0.72 * k;
    for (let i = 0; i < p.count; i++) { const x0 = base[i * 3], y = base[i * 3 + 1], u = (x0 + half / 2) / half; const x = (u * half * gather) * 1.0; p.setX(i, x - half / 2); p.setY(i, y); p.setZ(i, Math.sin(u * Math.PI * 7) * 0.22 * (1.3 - gather) + 0.06 * Math.sin(t * 1.3 + u * 5) * k); }
    p.needsUpdate = true; g.computeVertexNormals(); const edge = sd < 0 ? -w / 2 - 0.5 : w / 2 + 0.5; const span = half * gather; mesh.position.set(sd < 0 ? edge + span / 2 + 0.0 * open : edge - span / 2, h / 2, 0); mesh.scale.x = sd < 0 ? 1 : -1; }); };
  G.set(0); return G;
}
export function adobeHouse(art = {}) {
  const G = new THREE.Group(); G.name = 'cr_house'; G.position.copy(HOUSE);
  const { CH, hall, sofia, mateo, sofiaDoor, mateoDoor, grandmaDoor, front } = IN;
  const wallM = new THREE.MeshStandardMaterial({ map: plasterTex('#e6d3b3', 5), roughness: 0.92 }); wallM.map.repeat.set(0.06, 0.06);
  const wallS = new THREE.MeshStandardMaterial({ map: plasterTex('#efd88f', 7), roughness: 0.92 }); wallS.map.repeat.set(0.06, 0.06);   // Sofia's room: a soft yellow
  const wallT = new THREE.MeshStandardMaterial({ map: plasterTex('#9fb7a6', 9), roughness: 0.92 }); wallT.map.repeat.set(0.06, 0.06);   // Mateo's room: a faded green
  const band = new THREE.MeshStandardMaterial({ map: plasterTex('#b0543c', 13), roughness: 0.9 }); band.map.repeat.set(0.06, 0.06);     // the terracotta wainscot
  const floorM = new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.55 }); floorM.map.repeat.set(1 / 9, 1 / 9);
  const beam = surf('plank', '#5a3a22', { roughness: 0.8 }), ceilM = surf('plank', '#a07a52', { roughness: 0.85 });
  const tal = new THREE.MeshStandardMaterial({ map: talaveraTex(), roughness: 0.3 });
  const worldUVBox = (w, h, d, m, x, y, z, parent) => { const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z; if (ay > 0.5) uv.setXY(i, X, Z); else if (ax > 0.5) uv.setXY(i, Z, Y); else uv.setXY(i, X, Y); }
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const T = 0.8;   // wall thickness
  // a wall along x at z (from x0 to x1) with door holes [{x, w, h}] and window holes [{x, w, y0, y1}]
  const wallX = (z, x0, x1, holes, m, face = 1) => { const cuts = holes.slice().sort((a, b) => a.x - b.x); let x = x0;
    const seg = (a, b, y0, y1) => { if (b - a > 0.01 && y1 - y0 > 0.01) worldUVBox(b - a, y1 - y0, T, m, (a + b) / 2, (y0 + y1) / 2, z, G); };
    for (const h of cuts) { seg(x, h.x - h.w / 2, 0, CH); seg(h.x - h.w / 2, h.x + h.w / 2, h.y1 ?? h.h, CH); if (h.y0) seg(h.x - h.w / 2, h.x + h.w / 2, 0, h.y0); x = h.x + h.w / 2; }
    seg(x, x1, 0, CH);
    // wainscot band and a talavera tile course on the inner side
    const bz = z + face * (T / 2 + 0.03); x = x0; for (const h of cuts.concat([{ x: x1 + 1e3, w: 0 }])) { const a = x, b = Math.min(x1, h.x - h.w / 2); if (b - a > 0.05) { worldUVBox(b - a, 2.6, 0.06, band, (a + b) / 2, 1.3, bz, G);
      const tm = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.7), tal); tal.map.repeat.set((b - a) / 2.8, 1); tm.position.set((a + b) / 2, 2.95, bz + face * 0.02); if (face < 0) tm.rotation.y = Math.PI; tm.receiveShadow = true; G.add(tm); } x = h.x + h.w / 2; } };
  const wallZ = (x, z0, z1, holes, m, face = 1) => { const cuts = holes.slice().sort((a, b) => a.z - b.z); let z = z0;
    const seg = (a, b, y0, y1) => { if (b - a > 0.01 && y1 - y0 > 0.01) worldUVBox(T, y1 - y0, b - a, m, x, (y0 + y1) / 2, (a + b) / 2, G); };
    for (const h of cuts) { seg(z, h.z - h.w / 2, 0, CH); seg(h.z - h.w / 2, h.z + h.w / 2, h.y1 ?? h.h, CH); if (h.y0) seg(h.z - h.w / 2, h.z + h.w / 2, 0, h.y0); z = h.z + h.w / 2; }
    seg(z, z1, 0, CH);
    const bx = x + face * (T / 2 + 0.03); z = z0; for (const h of cuts.concat([{ z: z1 + 1e3, w: 0 }])) { const a = z, b = Math.min(z1, h.z - h.w / 2); if (b - a > 0.05) worldUVBox(0.06, 2.6, b - a, band, bx, 1.3, (a + b) / 2, G); z = h.z + h.w / 2; } };
  // floors and ceilings
  const slab = (x0, x1, z0, z1, m, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); p.rotation.x = y > 1 ? Math.PI / 2 : -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    const uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (z1 - z0)); p.receiveShadow = true; G.add(p); return p; };
  for (const r of [hall, sofia, mateo]) { slab(r.x0 - 1, r.x1 + 1, r.z0 - 1, r.z1 + 1, floorM, 0); slab(r.x0 - 1, r.x1 + 1, r.z0 - 1, r.z1 + 1, ceilM, CH); }
  { const b = new Batch(); for (let x = hall.x0 + 1.5; x < sofia.x1; x += 4.2) b.box(beam, 0.9, 1.0, 50, x, CH - 0.5, 0, { r: 0.08 }); b.done(G); }
  // walls: hall
  wallX(hall.z1, hall.x0, hall.x1, [{ x: sofiaDoor.x, w: sofiaDoor.w, h: sofiaDoor.h }, { x: grandmaDoor.x, w: grandmaDoor.w, h: grandmaDoor.h }], wallM, -1);
  wallX(hall.z0, hall.x0, hall.x1, [{ x: mateoDoor.x, w: mateoDoor.w, h: mateoDoor.h }], wallM, 1);
  wallZ(hall.x0, hall.z0, hall.z1, [{ z: front.z, w: front.w, h: front.h }], wallM, 1);
  wallZ(hall.x1, hall.z0, hall.z1, [], wallM, -1);
  // Sofia's room (window on its far wall)
  const sw = { x: 7, w: 6, y0: 4.2, y1: 9.2 };
  wallX(sofia.z1, sofia.x0, sofia.x1, [sw], wallS, -1); wallZ(sofia.x0, sofia.z0, sofia.z1, [], wallS, 1); wallZ(sofia.x1, sofia.z0, sofia.z1, [], wallS, -1);
  // Mateo's room (window on its far wall)
  const mw = { x: -5, w: 6, y0: 4.2, y1: 9.2 };
  wallX(mateo.z0, mateo.x0, mateo.x1, [mw], wallT, 1); wallZ(mateo.x0, mateo.z0, mateo.z1, [], wallT, 1); wallZ(mateo.x1, mateo.z0, mateo.z1, [], wallT, -1);
  // window frames, glass and the night outside each window (a dark plate with a moonlit tree line)
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#223a6a'); gr.addColorStop(0.6, '#3d5a8a'); gr.addColorStop(1, '#152033'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#e9f0ff'; x.beginPath(); x.arc(380, 110, 26, 0, 7); x.fill(); const r = rng(9); x.fillStyle = '#0b1418'; for (let i = 0; i < 40; i++) { const cx = r() * 512, cy = 300 + r() * 80, rr = 30 + r() * 50; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); } x.fillRect(0, 360, 512, 152);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const winOut = (x, z, w, y0, y1, dir) => { const b = new Batch(), fr = paint('#4a2e1a', { roughness: 0.6 }); b.box(fr, w + 0.5, 0.35, T + 0.4, x, y0 - 0.1, z, { r: 0.04 }); b.box(fr, w + 0.5, 0.3, T + 0.2, x, y1, z, { r: 0.04 }); b.box(fr, 0.25, y1 - y0, T + 0.2, x - w / 2, (y0 + y1) / 2, z, { r: 0.03 }); b.box(fr, 0.25, y1 - y0, T + 0.2, x + w / 2, (y0 + y1) / 2, z, { r: 0.03 }); b.box(fr, 0.16, y1 - y0, 0.16, x, (y0 + y1) / 2, z, { r: 0.03 }); b.box(fr, w, 0.14, 0.16, x, (y0 + y1) / 2, z, { r: 0.03 }); b.done(G);
    const out = new THREE.Mesh(new THREE.PlaneGeometry(w * 3.2, (y1 - y0) * 3.2), new THREE.MeshBasicMaterial({ map: nightTex, fog: false })); out.position.set(x, (y0 + y1) / 2, z + dir * 5); if (dir < 0) out.rotation.y = Math.PI; else out.rotation.y = 0; out.rotation.y = dir > 0 ? Math.PI : 0; out.userData.noAO = true; G.add(out); return out; };
  G.sofiaOut = winOut(sw.x, sofia.z1, sw.w, sw.y0, sw.y1, 1); G.mateoOut = winOut(mw.x, mateo.z0, mw.w, mw.y0, mw.y1, -1);
  G.sofiaWin = v3(sw.x, (sw.y0 + sw.y1) / 2, sofia.z1); G.mateoWin = v3(mw.x, (mw.y0 + mw.y1) / 2, mateo.z0);
  // curtains on Sofia's window (grandmother draws them)
  G.curt = curtains(sw.w + 1.2, sw.y1 - sw.y0 + 1.4); G.curt.position.set(sw.x, sw.y0 - 0.9, sofia.z1 - T / 2 - 0.35); G.curt.rotation.y = Math.PI; G.add(G.curt);
  { const c2 = curtains(mw.w + 1.2, mw.y1 - mw.y0 + 1.4, '#cfd8c0'); c2.position.set(mw.x, mw.y0 - 0.9, mateo.z0 + T / 2 + 0.35); c2.set(0.15); G.add(c2); }
  // doors: Sofia's (closed all night), Mateo's (open), the front door (shut; the bolt is the director's), grandma's (ajar, dark)
  const door = (x, z, w, h, ry, col) => { const d = panelDoor(w, h, col); d.position.set(x, 0, z); d.rotation.y = ry; G.add(d); return d; };
  G.sofiaDoor = door(sofiaDoor.x - sofiaDoor.w / 2 + 0.1, hall.z1, sofiaDoor.w - 0.2, sofiaDoor.h - 0.15, 0, '#7a4a2b');
  G.sofiaDoor.position.y = 0.32;   // a gap under it: the water comes through there
  G.mateoDoor = door(mateoDoor.x - mateoDoor.w / 2 + 0.1, hall.z0, mateoDoor.w - 0.2, mateoDoor.h - 0.15, 0, '#7a4a2b'); G.mateoDoor.open(-1.5);
  G.grandmaDoor = door(grandmaDoor.x - grandmaDoor.w / 2 + 0.1, hall.z1, grandmaDoor.w - 0.2, grandmaDoor.h - 0.15, 0, '#6e4428'); G.grandmaDoor.open(0.35);
  G.frontDoor = door(hall.x0, front.z + front.w / 2 - 0.1, front.w - 0.2, front.h - 0.15, Math.PI / 2, '#5c3a22');
  // the dark beyond the grandma door and the front door
  for (const [x, y, z, ry, w, h] of [[grandmaDoor.x, 4.3, hall.z1 + 3, Math.PI, 5, 9], [hall.x0 - 3, 4.6, front.z, Math.PI / 2, 6, 10]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#06070a' })); p.position.set(x, y, z); p.rotation.y = ry; G.add(p); }
  // door frames
  { const b = new Batch(), fr = paint('#4a2e1a', { roughness: 0.6 });
    for (const [x, z, w, h] of [[sofiaDoor.x, hall.z1, sofiaDoor.w, sofiaDoor.h], [grandmaDoor.x, hall.z1, grandmaDoor.w, grandmaDoor.h], [mateoDoor.x, hall.z0, mateoDoor.w, mateoDoor.h]]) { b.box(fr, 0.35, h, T + 0.3, x - w / 2, h / 2, z, { r: 0.04 }); b.box(fr, 0.35, h, T + 0.3, x + w / 2, h / 2, z, { r: 0.04 }); b.box(fr, w + 0.7, 0.4, T + 0.3, x, h + 0.2, z, { r: 0.04 }); }
    b.box(fr, T + 0.3, front.h, 0.35, hall.x0, front.h / 2, front.z - front.w / 2, { r: 0.04 }); b.box(fr, T + 0.3, front.h, 0.35, hall.x0, front.h / 2, front.z + front.w / 2, { r: 0.04 }); b.box(fr, T + 0.3, 0.4, front.w + 0.7, hall.x0, front.h + 0.2, front.z, { r: 0.04 });
    b.done(G); }
  // the bolt on the front door (slides along z): .bolt(k)
  { const iron = paint('#1c1c1e', { metalness: 0.7, roughness: 0.35 }); const plate = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.5, 1.6, 2, 0.04), iron); plate.position.set(hall.x0 + 0.62, 4.8, front.z - 0.6); G.add(plate);
    const keep = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.5, 0.5, 2, 0.04), iron); keep.position.set(hall.x0 + 0.62, 4.8, front.z - front.w / 2 - 0.6); G.add(keep);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.8, 10), paint('#8a8f96', { metalness: 0.8, roughness: 0.3 })); bolt.rotation.x = Math.PI / 2; bolt.position.set(hall.x0 + 0.78, 4.8, front.z - 0.6); G.add(bolt);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), iron); bolt.add(knob); knob.position.set(0, 0.2, 0.25);
    G.bolt = (k) => { bolt.position.z = front.z - 0.6 - 1.3 * k; }; G.boltAt = () => bolt.localToWorld(v3(0, 0.2, 0.25)); G.bolt(0); }
  // furniture: Sofia's bed (head against the +x wall), a nightstand with a lamp, a rag doll, a chest; Mateo's bed and nightstand; a hall shelf with a votive candle and a cross
  const wood = surf('plank', '#6b4428', { roughness: 0.7 }), sheet = new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.9 });
  const bedFrame = (x, z, w, l, H, ry) => { const g = new THREE.Group(), b = new Batch(); b.box(wood, w + 0.4, 0.5, l + 0.4, 0, H - 0.6, 0, { r: 0.06 }); b.box(wood, w + 0.6, H + 3.2, 0.4, 0, (H + 3.2) / 2, -l / 2 - 0.2, { r: 0.08 }); b.box(wood, w + 0.6, H + 1.0, 0.4, 0, (H + 1.0) / 2, l / 2 + 0.2, { r: 0.08 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(wood, 0.45, H - 0.4, 0.45, sx * (w / 2), (H - 0.4) / 2, sz * (l / 2), { r: 0.05 }); b.box(sheet, w, 0.7, l, 0, H - 0.05, 0, { r: 0.25 }); b.done(g);
    const pil = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), sheet); pil.scale.set(w * 0.36, 0.42, 0.95); pil.position.set(0, H + 0.6, -l / 2 + 1.2); pil.castShadow = pil.receiveShadow = true; g.add(pil);
    g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); g.top = H + 0.3; return g; };
  G.sofiaBed = bedFrame(12.2, 14.2, 4.2, 8.2, 2.1, -Math.PI / 2);   // head at +x
  G.mateoBed = bedFrame(-9.5, -15.5, 5.0, 10.0, 2.3, Math.PI);       // head at +z (the hall wall), feet toward the window
  const stand = (x, z) => { const b = new Batch(); b.box(wood, 2.2, 2.6, 2.0, x, 1.3, z, { r: 0.06 }); b.box(paint('#3a2417'), 0.5, 0.2, 0.1, x, 1.9, z + 1.02, { r: 0.03 }); b.done(G); return v3(x, 2.6, z); };
  G.sofiaStand = stand(14.6, 8.6); G.mateoStand = stand(-4.6, -8.6);
  // lamps (shade + bulb); the director lights them
  const lampAt = (p) => { const g = new THREE.Group(), b = new Batch(); b.cyl(paint('#c9a56a', { roughness: 0.5 }), 0.25, 0.45, 1.4, 0, 0.7, 0); b.done(g);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 0.9, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#f3dcae', emissive: '#ffbf70', emissiveIntensity: 0, side: THREE.DoubleSide, roughness: 0.9 })); shade.position.y = 1.75; g.add(shade);
    g.position.copy(p); G.add(g); g.shade = shade; g.bulb = p.clone().add(v3(0, 1.7, 0)); return g; };
  G.sofiaLamp = lampAt(G.sofiaStand); G.mateoLamp = lampAt(G.mateoStand);
  // a rag doll and a woven blanket on Sofia's chest, a rug in the hall, papel picado over Sofia's bed
  { const rug = new THREE.Mesh(new THREE.PlaneGeometry(6, 18), new THREE.MeshStandardMaterial({ map: weaveTex(['#b8322a', '#e2a43a', '#2d6a7a', '#f2e6c8', '#3c2a50'], 21), roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.rotation.z = Math.PI / 2; rug.position.set(-3, 0.03, 0); rug.receiveShadow = true; G.add(rug); }
  { const cols = ['#e8457a', '#f2b632', '#3bb3a0', '#7a5ad8', '#ff7a3a'], r = rng(4); for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); f.position.set(sofia.x0 + 2 + i * 1.6, CH - 2.2 - Math.sin(i / 8 * Math.PI) * 0.7, sofia.z1 - 2.6 + r() * 0.1); f.rotation.y = Math.PI; G.add(f); } }
  { const dg = new THREE.Group(), b = new Batch(); b.box(paint('#d8573f'), 0.9, 1.2, 0.5, 0, 0.6, 0, { r: 0.2 }); b.box(paint('#f0c79a'), 0.7, 0.7, 0.55, 0, 1.55, 0, { r: 0.25 }); b.box(paint('#3a2016'), 0.8, 0.3, 0.6, 0, 1.95, -0.05, { r: 0.12 }); b.done(dg); dg.position.set(14.6, 2.6, 7.8); dg.rotation.y = -1.9; G.add(dg); }
  // the hall shelf: a votive candle (its flame and light are the director's), a wooden cross, a clay pot
  { const b = new Batch(); b.box(wood, 3.2, 0.25, 1.1, 11.5, 6.2, hall.z0 + 0.95, { r: 0.04 }); b.box(paint('#4a2e1a'), 0.25, 2.4, 0.2, 11.5, 9.0, hall.z0 + 0.5, { r: 0.04 }); b.box(paint('#4a2e1a'), 1.4, 0.25, 0.2, 11.5, 9.5, hall.z0 + 0.5, { r: 0.04 }); b.done(G);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.75, 14), new THREE.MeshStandardMaterial({ color: '#c8402a', emissive: '#ff5a2a', emissiveIntensity: 1.2, roughness: 0.3, transparent: true, opacity: 0.85 })); glass.position.set(11.0, 6.7, hall.z0 + 0.95); G.add(glass); G.candle = glass; G.candleAt = glass.position.clone().add(v3(0, 0.6, 0.3)); }
  // posters in Mateo's room (the house's easter eggs: the two song covers) and a framed print in the hall
  const framed = (tex, w, h, x, y, z, ry) => { if (!tex) return; const g = new THREE.Group(); const f = new THREE.Mesh(new RoundedBoxGeometry(w + 0.3, h + 0.3, 0.12, 2, 0.04), paint('#2a1a10')); g.add(f); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); p.position.z = 0.07; g.add(p); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); };
  framed(art.song, 3.0, 3.0, mateo.x0 + T / 2 + 0.1, 7.2, -11, Math.PI / 2); framed(art.llama, 2.6, 2.6, mateo.x1 - T / 2 - 0.1, 7.0, -18, -Math.PI / 2);
  return G;
}

// ---------------- the woman's hair: a curtain over the face ----------------
export function ghostHair(c, o = {}) {
  const head = c.neck; c.root.updateMatrixWorld(true);
  const box = new THREE.Box3(); (c.headParts || []).forEach((m) => { m.updateMatrixWorld(true); box.expandByObject(m); });
  if (box.isEmpty()) c.head?.traverse?.((m) => { if (m.isMesh) box.expandByObject(m); });
  const inv = head.matrixWorld.clone().invert(), lo = box.min.clone().applyMatrix4(inv), hi = box.max.clone().applyMatrix4(inv);
  const cen = lo.clone().add(hi).multiplyScalar(0.5), size = hi.clone().sub(lo); size.set(Math.abs(size.x), Math.abs(size.y), Math.abs(size.z));
  const sc = c.root.getWorldScale(v3()).x;
  const hair = hairCurtain(c.root.parent, { n: o.n ?? 150, len: (o.len ?? 7.5) * sc, color: o.color ?? '#07060a', seed: 602 });
  const H = v3(), X = v3(), Y = v3(), Z = v3(), q = new THREE.Quaternion();
  hair.place = (camera, t, part = 0, floor = 0, blow = null) => {
    c.root.updateMatrixWorld(true); H.copy(cen).applyMatrix4(head.matrixWorld); head.getWorldQuaternion(q);
    X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q); Z.set(0, 0, 1).applyQuaternion(q);
    hair.update({ H, X, Y, Z, W: size.x * sc * 1.04, Hh: size.y * sc, D: size.z * sc * 1.04, camera, t, floor, part, blow });
  };
  // a dark scalp cap so no skin shows between the roots
  const capM = new THREE.MeshStandardMaterial({ color: o.color ?? '#07060a', roughness: 0.92, envMapIntensity: 0.25 });
  const cap = new THREE.Mesh(new RoundedBoxGeometry(size.x * 1.08, size.y * 0.5, size.z * 1.08, 2, 0.2), capM); cap.position.copy(cen).add(v3(0, size.y * 0.3, -0.02)); head.add(cap);
  const back = new THREE.Mesh(new RoundedBoxGeometry(size.x * 1.08, size.y * 0.95, size.z * 0.3, 2, 0.12), capM); back.position.copy(cen).add(v3(0, 0, -size.z * 0.42)); head.add(back);
  hair.cap = [cap, back];
  return hair;
}

// ---------------- a knitted shawl on the shoulders ----------------
export function shawl(c, o = {}) {
  c.root.updateMatrixWorld(true);
  const bx = new THREE.Box3(); c.torso.children.forEach((m) => { if (m.isMesh) bx.expandByObject(m); });
  const inv = c.torso.matrixWorld.clone().invert(), lo = bx.min.clone().applyMatrix4(inv), hi = bx.max.clone().applyMatrix4(inv);
  const w = Math.abs(hi.x - lo.x), h = Math.abs(hi.y - lo.y), d = Math.abs(hi.z - lo.z), top = Math.max(hi.y, lo.y), zc = (hi.z + lo.z) / 2;
  const tex = knitTex(o.base ?? '#7d3a2c', o.alt ?? '#d9b46e'); tex.repeat.set(3, 3);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.98, side: THREE.DoubleSide });
  const g = new THREE.Group();
  // a draped cape: a lathe-like band round the shoulders, longer at the back, a point at the front
  const N = 40, S = 8, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
    for (let k = 0; k <= S; k++) { const u = k / S, back = sn < 0 ? 1 : 0.0, front = Math.max(0, sn); const len = h * (0.42 + 0.22 * back * (-sn) + 0.18 * Math.pow(Math.abs(cs), 6) * 0 + 0.25 * Math.pow(front, 8));
      const out = 1.0 + 0.32 * u; const rx = (w / 2 + 0.18) * out, rz = (d / 2 + 0.2) * out; const y = top - 0.3 - len * u + 0.08 * Math.sin(a * 9) * u;
      pos.push(cs * rx, y - (k === 0 ? 0 : 0), zc + sn * rz); uv.push(i / N * 3, u); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
  // a flat top over the shoulders
  const topM = new THREE.Mesh(new RoundedBoxGeometry(w + 0.3, 0.12, d + 0.3, 2, 0.05), m); topM.position.set(0, top - 0.12, zc); topM.castShadow = true; topM.visible = false; g.add(topM);
  // fringe tassels along the hem
  { const b = new Batch(), fm = new THREE.MeshStandardMaterial({ color: o.alt ?? '#d9b46e', roughness: 0.95 }); for (let i = 0; i < N; i += 1) { const a = (i / N) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), back = sn < 0 ? 1 : 0, front = Math.max(0, sn);
      const len = h * (0.42 + 0.22 * back * (-sn) + 0.25 * Math.pow(front, 8)); const rx = (w / 2 + 0.18) * 1.32, rz = (d / 2 + 0.2) * 1.32; b.add(fm, new THREE.CylinderGeometry(0.035, 0.035, 0.45, 4), cs * rx, top - 0.3 - len - 0.2, zc + sn * rz); } b.done(g); }
  c.torso.add(g); return g;
}

// ---------------- the phone ----------------
export function phone() {
  const G = new THREE.Group(); const W = 0.62, H = 1.28;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, 0.08, 3, 0.07), new THREE.MeshStandardMaterial({ color: '#1c1d22', roughness: 0.35, metalness: 0.4 })); body.castShadow = true; G.add(body);
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 744; const ui = new THREE.CanvasTexture(cv); ui.colorSpace = THREE.SRGBColorSpace;
  const U = { tUI: { value: ui }, tFeed: { value: null }, feedK: { value: 0 }, glow: { value: 1 } };
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.06, H - 0.08), new THREE.ShaderMaterial({ uniforms: U, toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tUI, tFeed; uniform float feedK, glow;
      void main(){ vec4 u = texture2D(tUI, v); vec3 c = u.rgb;
        if (feedK > 0.0) { vec3 f = texture2D(tFeed, v).rgb; f = f * 1.4 / (1.0 + f * 1.4); f = pow(f, vec3(1.0 / 1.25)); c = mix(c, f, feedK); }
        gl_FragColor = vec4(c * glow, 1.0); }` }));
  scr.position.z = 0.045; scr.userData.noAO = true; G.add(scr);
  let key = '';
  G.setUI = (state) => { if (state === key) return; key = state; const x = cv.getContext('2d'), w = cv.width, h = cv.height;
    if (state === 'off') { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
    else if (state.startsWith('call')) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d5b46'); g.addColorStop(1, '#0d2a22'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = '600 30px ITTInter, sans-serif'; x.fillText('Video call', w / 2, 120); x.font = '900 64px ITTInter, sans-serif'; x.fillText('CASA', w / 2, 230);
      x.beginPath(); x.arc(w / 2, 380, 70, 0, 7); x.fillStyle = '#f2c94c'; x.fill(); x.fillStyle = '#5b3a1a'; x.font = '900 70px ITTInter, sans-serif'; x.fillText('S', w / 2, 405);
      x.fillStyle = '#e0473a'; x.beginPath(); x.arc(w * 0.28, 640, 46, 0, 7); x.fill(); x.fillStyle = '#2fbf5a'; x.beginPath(); x.arc(w * 0.72, 640, 46, 0, 7); x.fill(); }
    else { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0)'; }
    ui.needsUpdate = true; };
  G.setFeed = (tex, k = 1) => { U.tFeed.value = tex; U.feedK.value = tex ? k : 0; };
  G.U = U; G.screen = scr; G.setUI('off'); return G;
}
