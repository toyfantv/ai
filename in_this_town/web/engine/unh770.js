// UNH-010 / UNH-011 revision 2 (ep769 "Your Toaster Moves In With Your Neighbour", ep770 "There's a Cow in Your Bath"): the
// AAA layer on top of engine/toaster769.js. Every value is a pure function of t (render workers run frame ranges in parallel).
//   - water: a displaced sea (four swell trains, the same function in JS for floating things), noise detail normals, fresnel sky
//     reflection, sun glints, whitecaps, foam rings where it meets a hull / rocks (ellipses) and a lapping shoreline;
//   - wind: any model's vertices sway by height (a project_vertex patch), instanced grass with wind;
//   - VFX on the vfxkit (engine/vfxkit, MIT): the five-beat role-swap pop, sea spray, embers, glints / sparkles, steam;
//   - costumes: the quilted mummy sleeping bag (baffles, stitch lines, a zip with teeth and a pull, a hood with a drawcord),
//     plate armour fitted to an avatar's own limbs (cuirass, tabard, pauldrons, vambraces, gauntlets, poleyns, greaves,
//     sabatons, a cape), the astronaut's suit kit (gloves, boots, joint rings, patches, a life-support pack and hoses);
//   - the beach ending: two cocktails, the JUST MARRIED rubber ring, the folded towel and the towel wrap.
// Sketchfab / library models load through loadModel() from web/assets/models/<name>/model.glb (credits: LICENCE_ep769.md).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import * as K from './vfxkit/index.js';
import { S, M, hash, wrap, canvasTex, softTex } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;

// ---------------------------------------------------------------- library models
const _cache = new Map();
export async function loadModel(name) {
  if (!_cache.has(name)) _cache.set(name, new GLTFLoader().loadAsync(`/web/assets/models/${name}/model.glb`).then((g) => { g.scene.updateMatrixWorld(true); return g; }));
  const g = await _cache.get(name); const c = g.scene.clone(true);
  c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); } });
  return c;
}
// a model centred on x/z, its base on y = 0, scaled so its `axis` size is `size` metres; returns a wrapper group
export function fitModel(obj, { size, axis = 'y', hide = [], centre = true } = {}) {
  obj.traverse((o) => { if (o.isMesh && hide.some((h) => o.name.includes(h))) o.visible = false; });
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3(); obj.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o); });
  const sz = b.getSize(v3()), k = size ? size / sz[axis] : 1;
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); inner.add(obj); inner.scale.setScalar(k * S);
  obj.position.set(centre ? -(b.min.x + b.max.x) / 2 : 0, -b.min.y, centre ? -(b.min.z + b.max.z) / 2 : 0);
  g.userData.k = k; g.userData.box = b; g.userData.inner = inner; return g;
}

// ---------------------------------------------------------------- wind
export const WIND = { value: 0 };
const WIND_GLSL = `
  vec4 wPos = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    wPos = instanceMatrix * wPos;
  #endif
  wPos = modelMatrix * wPos;
  float hk = clamp((wPos.y - uWBase) / uWH, 0.0, 1.0); hk = hk * hk;
  float wph = dot(wPos.xz, vec2(uWF, uWF * 0.73));
  float sw = sin(uWT * 1.9 + wph) * 0.55 + sin(uWT * 3.7 + wph * 2.1 + 1.3) * 0.22 + sin(uWT * 0.83 + wph * 0.5) * 0.45 + sin(uWT * 7.1 + wph * 5.3) * 0.08 * uWFlut;
  wPos.xz += uWDir * sw * uWAmp * hk;
  wPos.y -= abs(sw) * uWAmp * hk * 0.12;
  vec4 mvPosition = viewMatrix * wPos;
  gl_Position = projectionMatrix * mvPosition;`;
// sway every mesh of `root` by its height above `base` (world): amp in metres at the top, freq in cycles per metre
export function windify(root, { amp = 0.08, freq = 0.25, dir = [1, 0.35], base = null, h = null, flutter = 1 } = {}) {
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3(); root.traverse((o) => { if (o.isMesh) bb.expandByObject(o); });
  const baseY = base ?? bb.min.y, H = h ?? Math.max(0.2 * S, bb.max.y - bb.min.y), d = new THREE.Vector2(...dir).normalize();
  const done = new Map();
  const patch = (m) => {
    if (done.has(m)) return done.get(m);
    const c = m.clone();
    const un = { uWT: WIND, uWBase: { value: baseY }, uWH: { value: H }, uWAmp: { value: amp * S }, uWF: { value: freq / S }, uWDir: { value: d }, uWFlut: { value: flutter } };
    c.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, un);
      sh.vertexShader = 'uniform float uWT, uWBase, uWH, uWAmp, uWF, uWFlut; uniform vec2 uWDir;\n' + sh.vertexShader.replace('#include <project_vertex>', WIND_GLSL); };
    c.customProgramCacheKey = () => 'wind770' + (m.customProgramCacheKey ? m.customProgramCacheKey() : '');
    done.set(m, c); return c;
  };
  root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(patch) : patch(o.material); });
  return root;
}
// instanced grass blades over w x d metres (centred), avoid(x, z) in metres skips a spot; wind on
export function grassField({ w = 30, d = 30, n = 30000, h = 0.3, colA = '#2f5a22', colB = '#8cc25a', avoid = null, seed = 1, wide = 0.03, amp = 0.05 } = {}) {
  const segs = 4, pos = [], col = [], idx = [], ca = new THREE.Color(colA), cb = new THREE.Color(colB);
  for (let i = 0; i <= segs; i++) { const k = i / segs, ww = wide * (1 - k * 0.92), bend = 0.25 * k * k;
    for (const s of [-1, 1]) { pos.push(s * ww / 2, k, bend); const c = ca.clone().lerp(cb, Math.pow(k, 0.8)); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  // normals up-ish so blades light like a lawn, not like cards
  const nr = geo.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 0.8, 0.6);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(geo, mat, n); const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color();
  let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) {
    const x = (hash(i * 1.37 + seed) - 0.5) * w, z = (hash(i * 2.11 + seed * 7) - 0.5) * d;
    if (avoid && avoid(x, z)) continue;
    const hh = h * (0.55 + 0.9 * hash(i * 3.3 + seed)), ws = 0.8 + 0.6 * hash(i * 5.1);
    q.setFromEuler(new THREE.Euler((hash(i * 7.7) - 0.5) * 0.3, hash(i * 4.2 + seed) * Math.PI * 2, (hash(i * 8.8) - 0.5) * 0.3));
    mt.compose(v3(x * S, 0, z * S), q, v3(ws * S, hh * S, S)); im.setMatrixAt(k, mt);
    const g = 0.8 + 0.35 * hash(i * 9.1); tint.setRGB(g * (0.95 + 0.1 * hash(i)), g, g * 0.9); im.setColorAt(k, tint); k++;
  }
  im.count = k; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.userData.noAO = true;
  const g = new THREE.Group(); g.add(im); windify(g, { amp, freq: 0.6, base: 0, h: h * S, flutter: 1.5 });
  return g;
}

// ---------------------------------------------------------------- water
// swell trains: [dir x, dir z, wavelength m, amplitude m]
const WV = [[1, 0.2, 15, 0.2], [0.55, 0.85, 9.5, 0.12], [-0.35, 1, 5.5, 0.06], [0.9, -0.45, 3.3, 0.03]];
export function waveAt(x, z, t, swell = 1) {   // world units in, world units out: { h, dx, dz }
  let h = 0, dx = 0, dz = 0;
  for (const [ax, az, lam, a] of WV) { const l = Math.hypot(ax, az), nx = ax / l, nz = az / l, k = 2 * Math.PI / (lam * S), w = Math.sqrt(9.8 * 2 * Math.PI / lam), ph = k * (nx * x + nz * z) - w * t;
    h += a * S * Math.sin(ph); dx += a * S * k * Math.cos(ph) * nx; dz += a * S * k * Math.cos(ph) * nz; }
  return { h: h * swell, dx: dx * swell, dz: dz * swell };
}
const WAVE_GLSL = `
  vec3 wv(vec2 p, vec2 d, float lam, float a){ d = normalize(d); float k = 6.2831853 / (lam * 3.4), w = sqrt(9.8 * 6.2831853 / lam), ph = k * dot(d, p) - w * uT;
    return vec3(a * 3.4 * sin(ph), a * 3.4 * k * cos(ph) * d); }
  vec3 H3(vec2 p){ vec3 s = wv(p, vec2(${WV[0][0]}, ${WV[0][1]}), ${WV[0][2].toFixed(2)}, ${WV[0][3].toFixed(3)}) + wv(p, vec2(${WV[1][0]}, ${WV[1][1]}), ${WV[1][2].toFixed(2)}, ${WV[1][3].toFixed(3)})
    + wv(p, vec2(${WV[2][0]}, ${WV[2][1]}), ${WV[2][2].toFixed(2)}, ${WV[2][3].toFixed(3)}) + wv(p, vec2(${WV[3][0]}, ${WV[3][1]}), ${WV[3][2].toFixed(2)}, ${WV[3][3].toFixed(3)}); return s * uSwell; }`;
const NE = 6;
export function seaWater({ swell = 1, near = 220, seg = 330, far = 2400, deep = '#0a4562', mid = '#147794', shal = '#33c2bb', hor = '#c4dbe8', top = '#4f8fd0', fogC = '#a9c4d8', sunC = '#fff1d6', shore = null } = {}) {
  const u = { uT: { value: 0 }, uSwell: { value: swell }, uSun: { value: v3(0.4, 0.6, 0.5).normalize() }, uSunC: { value: new THREE.Color(sunC) },
    uTop: { value: new THREE.Color(top) }, uHor: { value: new THREE.Color(hor) }, uDeep: { value: new THREE.Color(deep) }, uMid: { value: new THREE.Color(mid) }, uShal: { value: new THREE.Color(shal) },
    uFogC: { value: new THREE.Color(fogC) }, uFog: { value: new THREE.Vector2(near * 0.6 * S, far * S) }, uC: { value: new THREE.Vector2() }, uR: { value: near * 0.5 * S },
    uE: { value: Array.from({ length: NE }, () => new THREE.Vector4(0, 0, 0, 0)) }, uEA: { value: new Array(NE).fill(0) }, uNE: { value: 0 },
    uShore: { value: new THREE.Vector3(shore ? 1 : 0, shore ? shore.z * S : 0, shore ? shore.dir : 1) }, uGain: { value: 1 } };
  const vs = `uniform float uT, uSwell, uR; uniform vec2 uC; varying vec3 vP; varying float vFade; ${WAVE_GLSL}
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float fade = 1.0 - smoothstep(uR * 0.6, uR * 0.98, length(w.xz - uC)); vec3 h = H3(w.xz);
      w.y += h.x * fade; w.xz -= h.yz * 0.35 * fade * 3.4; vFade = fade; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const fs = `precision highp float; varying vec3 vP; varying float vFade;
    uniform float uT, uSwell, uGain; uniform vec3 uSun, uSunC, uTop, uHor, uDeep, uMid, uShal, uFogC, uShore; uniform vec2 uFog, uC;
    uniform vec4 uE[${NE}]; uniform float uEA[${NE}]; uniform int uNE;
    ${WAVE_GLSL}
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    float det(vec2 p){ float t = uT; return vn(p * 0.55 + vec2(t * 0.5, t * 0.21)) + vn(p * 1.3 - vec2(t * 0.7, -t * 0.45)) * 0.5 + vn(p * 3.1 + vec2(-t * 1.2, t)) * 0.25; }
    void main(){
      vec2 p = vP.xz; float dist = length(cameraPosition - vP);
      vec3 H = H3(p); H *= vFade;
      float e = 0.25 + dist * 0.002, d0 = det(p), dx = det(p + vec2(e, 0.0)), dz = det(p + vec2(0.0, e));
      float amp = 0.9 * mix(1.0, 0.15, smoothstep(40.0, 900.0, dist));
      vec3 n = normalize(vec3(-H.y + (d0 - dx) / e * amp, 1.0, -H.z + (d0 - dz) / e * amp));
      vec3 V = normalize(cameraPosition - vP);
      // depth colour: shallows by a shore line, deep elsewhere; crests lighter (light through the wave)
      float s = uShore.x > 0.5 ? (p.y - uShore.y) * uShore.z : 1e5;
      float shal = uShore.x > 0.5 ? 1.0 - smoothstep(0.0, 70.0, s) : 0.0;
      vec3 body = mix(uDeep, uMid, 0.35 + 0.35 * smoothstep(-0.3, 0.6, H.x / 3.4 / max(uSwell, 0.05)));
      body = mix(body, uShal, shal);
      float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
      vec3 Rf = reflect(-V, n); vec3 skyc = mix(uHor, uTop, pow(clamp(Rf.y, 0.0, 1.0), 0.5));
      vec3 c = mix(body, skyc, clamp(fres * 0.85 + 0.06, 0.0, 1.0));
      float sd = max(dot(Rf, normalize(uSun)), 0.0);
      c += uSunC * (pow(sd, 900.0) * 6.0 + pow(sd, 90.0) * 0.4) * (0.35 + 0.65 * step(0.45, vn(p * 1.7 + uT * 1.3)));
      // whitecaps on the steepest crests, broken by noise
      float crest = smoothstep(0.62, 0.95, H.x / (3.4 * 0.36 * max(uSwell, 0.05))) * smoothstep(0.45, 0.75, vn(p * 0.9 + uT * 0.4) * 0.7 + d0 * 0.3);
      float foam = crest * 0.6;
      // contact foam round hulls and rocks: a lapping band just outside each ellipse, its tail drifting off
      for (int i = 0; i < ${NE}; i++) { if (i >= uNE) break; vec4 E = uE[i]; float a = uEA[i]; vec2 q = p - E.xy; q = vec2(cos(a) * q.x + sin(a) * q.y, -sin(a) * q.x + cos(a) * q.y);
        float r = length(q / E.zw), lap = 0.06 * sin(uT * 2.1 + r * 9.0 + vn(q * 0.3) * 6.0);
        float band = smoothstep(0.97, 1.02, r) * (1.0 - smoothstep(1.06 + lap, 1.32 + lap, r));
        float lace = smoothstep(0.42, 0.72, vn(q * 0.55 + uT * 0.6) * 0.65 + vn(q * 1.9 - uT) * 0.45);
        foam = max(foam, band * (0.55 + 0.45 * lace)); foam = max(foam, (1.0 - smoothstep(1.0, 1.9, r)) * lace * 0.35 * step(0.97, r)); }
      // the shoreline: a wet sheet running up and back, lines of foam riding in
      float alpha = 1.0;
      if (uShore.x > 0.5) { float run = 4.0 * sin(uT * 0.75) + 2.0 * sin(uT * 1.31 + p.x * 0.02);
        float sh2 = s + run; alpha = smoothstep(-1.0, 3.0, sh2);
        float lines = smoothstep(0.55, 0.95, sin(sh2 * 0.22 - uT * 1.4) * 0.5 + 0.5) * (1.0 - smoothstep(4.0, 40.0, sh2));
        float edge = (1.0 - smoothstep(0.0, 5.0, sh2)) * smoothstep(-1.0, 0.5, sh2);
        foam = max(foam, max(edge, lines * 0.7) * smoothstep(0.35, 0.65, vn(p * 0.35 + uT * 0.3) * 0.6 + d0 * 0.4)); }
      c = mix(c, vec3(0.93, 0.96, 0.98) * (0.75 + 0.25 * max(dot(n, normalize(uSun)), 0.0)), clamp(foam, 0.0, 1.0) * 0.9);
      float fk = smoothstep(uFog.x, uFog.y, dist); c = mix(c, uFogC, fk * 0.85);
      gl_FragColor = vec4(c * uGain, alpha);
    }`;
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: !!shore, depthWrite: true, fog: false });
  const g = new THREE.Group();
  const pg = new THREE.PlaneGeometry(near * S, near * S, seg, seg); pg.rotateX(-Math.PI / 2);
  const nearM = new THREE.Mesh(pg, mat); nearM.frustumCulled = false; g.add(nearM);
  const rg = new THREE.RingGeometry(near * 0.5 * S * 0.995, far * S, 96, 2); rg.rotateX(-Math.PI / 2);
  const farM = new THREE.Mesh(rg, mat); farM.frustumCulled = false; g.add(farM);
  g.traverse((o) => { o.userData.noAO = true; });
  g.u = u;
  g.update = (t, sunDir) => { u.uT.value = t; g.updateMatrixWorld(true); const c = g.getWorldPosition(v3()); u.uC.value.set(c.x, c.z); if (sunDir) u.uSun.value.copy(sunDir).normalize(); };
  // foam ellipses (world units): [{ x, z, rx, rz, a }]
  g.setFoam = (list) => { list.slice(0, NE).forEach((e, i) => { u.uE.value[i].set(e.x, e.z, e.rx, e.rz); u.uEA.value[i] = e.a || 0; }); u.uNE.value = Math.min(NE, list.length); };
  return g;
}

// ---------------------------------------------------------------- VFX (five beats, vfxkit)
let _tex = null;
export const vfxTex = () => (_tex = _tex || K.createVfxTextureAtlas(false));
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
function billboard(o, cam) { o.quaternion.copy(cam.quaternion); }
// the role-swap pop: anticipation glints gather on the old picture, a dip, then on the cut a flash ring, shards, a sigil and
// glints burst from the new picture's centre, sparkles fall, a puff of lilac smoke dissolves
export function makePop() {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const ring = mesh(K.createPolarRingGeometry(0.62, 1.0, 96, 6, 0), K.createEnergyRibbonMaterial(tx.noise, { colorOuter: '#7a1f9a', colorMid: '#ffcf3a', colorHot: '#fffbe8', hdrBoost: 1.6 }), 0, 0, 0, g);
  const ring2 = mesh(K.createPolarRingGeometry(0.8, 1.0, 96, 4, 0), K.createEnergyRibbonMaterial(tx.noise, { colorOuter: '#0a5e78', colorMid: '#3ad0ff', colorHot: '#f4ffff', hdrBoost: 1.4 }), 0, 0, 0, g);
  const sigil = mesh(new THREE.PlaneGeometry(1, 1), K.createSdfSigilMaterial({ style: 2, coreColor: '#fff6dc', primaryColor: '#ffd23a', secondaryColor: '#ff5ab4' }), 0, 0, 0, g);
  const shardGeo = K.createShardGeometry(), cols = ['#ffd23a', '#ff5ab4', '#3ad0ff', '#ffffff'];
  const shards = Array.from({ length: 22 }, (_, i) => mesh(shardGeo, new THREE.MeshBasicMaterial({ color: hdr(cols[i % 4], 2.2), toneMapped: false, transparent: true }), 0, 0, 0, g));
  const glints = Array.from({ length: 26 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx.starGlint, color: hdr(cols[(i + 1) % 4], 2.0), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); g.add(s); return s; });
  const smoke = Array.from({ length: 9 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx.smokePuff, color: '#efe2ff', depthWrite: false, transparent: true, fog: false })); g.add(s); return s; });
  g.traverse((o) => { o.userData.noAO = true; if (o.isMesh) o.castShadow = false; });
  // t: now; a: the cut; c: the centre (world) for this side of the cut; cam: the posed camera; sc: metres across the burst
  g.update = (t, a, c, cam, sc = 1.6) => {
    const r = t - a; g.visible = r > -0.5 && r < 1.4; if (!g.visible) return;
    g.position.copy(c); const R = sc * S;
    const right = v3(1, 0, 0).applyQuaternion(cam.quaternion), up = v3(0, 1, 0).applyQuaternion(cam.quaternion), fw = v3(0, 0, -1).applyQuaternion(cam.quaternion);
    // 1 anticipation (r < 0): glints spiral in to the centre and brighten; 2 the hold dip just before the cut
    const pre = r < 0, ant = K.remap(r, -0.5, -0.04), dip = 1 - K.pulseEnvelope(r, -0.08, -0.05, -0.02, 0);
    glints.forEach((s, i) => { s.visible = true; const ang = hash(i) * 6.283 + (pre ? ant * 3.2 : 0), rr = pre ? R * 0.9 * (1 - K.easeInCubic(ant)) * (0.5 + hash(i + 3) * 0.6) : R * (0.25 + 1.1 * K.easeOutExpo(K.remap(r, 0, 0.5)) * (0.4 + hash(i + 5) * 0.8));
      const fall = pre ? 0 : 0.5 * 9.8 * 0.35 * Math.pow(Math.max(0, r - 0.15), 2) * S;
      s.position.copy(right).multiplyScalar(Math.cos(ang) * rr).addScaledVector(up, Math.sin(ang) * rr * 0.85 - fall).addScaledVector(fw, -0.2 * R);
      const sz = pre ? (0.06 + 0.1 * ant) * dip : 0.16 * (1 - K.remap(r, 0.25, 1.1)) * (0.6 + 0.8 * hash(i + 9)) * (0.75 + 0.25 * Math.sin(t * 40 + i));
      s.scale.setScalar(Math.max(0.001, sz * R * 0.55)); s.material.opacity = pre ? ant * dip : 1 - K.remap(r, 0.6, 1.1); });
    // 3 the climax on the cut: two rings, the sigil, shards; 4 payload: shards fly, glints fall; 5 aftermath: smoke dissolves
    const rk = K.easeOutExpo(K.remap(r, 0, 0.32)), rk2 = K.easeOutExpo(K.remap(r, 0.05, 0.42));
    for (const [m, k, k0] of [[ring, rk, 0], [ring2, rk2, 0.05]]) { m.visible = r >= k0 && r < 0.5; if (!m.visible) continue;
      m.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2)); m.rotateY(hash(k0 * 10) * 6);
      m.scale.setScalar(R * (0.25 + 1.15 * k)); m.position.copy(fw).multiplyScalar(-0.05 * R); const un = m.material.uniforms; un.uTime.value = t; un.uOpacity.value = 1 - K.remap(r, 0.18, 0.5); un.uDissolve.value = K.remap(r, 0.2, 0.5) * 0.8; }
    sigil.visible = r >= 0 && r < 0.34; if (sigil.visible) { billboard(sigil, cam); sigil.scale.setScalar(R * (0.9 + 0.5 * K.easeOutBack(K.remap(r, 0, 0.2)))); const su = sigil.material.uniforms; if (su.uTime) su.uTime.value = t; if (su.uOpacity) su.uOpacity.value = 1 - K.remap(r, 0.12, 0.34); }
    shards.forEach((m, i) => { m.visible = r >= 0 && r < 0.75; if (!m.visible) return; const ang = (i / shards.length) * 6.283 + hash(i) * 0.4, sp = R * (0.5 + 0.9 * hash(i + 2)), d = K.easeOutExpo(K.remap(r, 0, 0.6));
      m.position.copy(right).multiplyScalar(Math.cos(ang) * sp * d).addScaledVector(up, Math.sin(ang) * sp * d * 0.9).addScaledVector(fw, -0.1 * R);
      m.quaternion.copy(cam.quaternion); m.rotateZ(ang - Math.PI / 2 + r * 6 * (hash(i + 4) - 0.5)); m.scale.setScalar(R * 0.12 * (1 - K.remap(r, 0.35, 0.75)) * (0.6 + 0.6 * hash(i + 7))); m.material.opacity = 1; });
    smoke.forEach((s, i) => { const k = K.remap(r, 0.12 + hash(i) * 0.1, 1.3); s.visible = r > 0.12 && k < 1; if (!s.visible) return; const ang = hash(i + 1) * 6.283;
      s.position.copy(right).multiplyScalar(Math.cos(ang) * R * (0.3 + 0.5 * k)).addScaledVector(up, Math.sin(ang) * R * 0.3 + k * R * 0.25).addScaledVector(fw, -0.3 * R);
      s.scale.setScalar(R * (0.35 + 0.55 * k)); s.material.opacity = 0.35 * (1 - k) * K.remap(r, 0.12, 0.3); s.material.rotation = hash(i) * 6; });
  };
  return g;
}
// glints / sparkles round a point (the towel dry, the butter shine, the chrome toaster): a short build, a twinkle, a fade
export function makeGlints(n = 14, colour = '#fff4d0', k = 2.2) {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx.starGlint, color: hdr(colour, k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); s.userData.noAO = true; g.add(s); return s; });
  // pts(i) -> world point of glint i; a: start; dur: how long; size metres
  g.update = (t, a, dur, pts, size = 0.12) => { const r = t - a; g.visible = r > 0 && r < dur; if (!g.visible) return;
    ss.forEach((s, i) => { const t0 = hash(i * 3.7) * dur * 0.7, life = 0.25 + 0.35 * hash(i + 11), q = (r - t0) / life; s.visible = q > 0 && q < 1; if (!s.visible) return;
      s.position.copy(pts(i, q)); const tw = Math.sin(Math.PI * q); s.scale.setScalar(Math.max(0.001, size * S * tw * (0.6 + 0.8 * hash(i + 2)))); s.material.rotation = q * 1.5 + hash(i) * 6; s.material.opacity = tw; }); };
  return g;
}
// sea spray: bursts of white droplets and mist thrown up where swell hits rocks (bursts at points, each on its own period)
export function makeSpray(n = 70) {
  const g = new THREE.Group(); g.userData.noAO = true; const tx = vfxTex();
  const ss = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 3 ? softTex : tx.smokePuff, color: '#ffffff', depthWrite: false, transparent: true, fog: false })); s.userData.noAO = true; g.add(s); return s; });
  g.update = (t, pts) => { ss.forEach((s, i) => { const b = i % pts.length, P = 2.6 + hash(b * 3.1) * 1.4, off = hash(b * 7.3) * P, age = (t + off) % P, life = 1.5;
      s.visible = age < life; if (!s.visible) return; const p0 = pts[b], ang = hash(i * 1.7) * 6.283, up = (3.2 + 3.2 * hash(i * 2.9)) * S, out = (0.6 + 1.6 * hash(i * 4.1)) * S, mist = i % 3 === 0;
      const a = age * (mist ? 0.6 : 1);
      s.position.set(p0.x + Math.cos(ang) * out * a, p0.y + up * a - 0.5 * 9.8 * S * a * a * (mist ? 0.2 : 1), p0.z + Math.sin(ang) * out * a);
      const k = age / life; s.scale.setScalar((mist ? 0.9 + 2.6 * k : 0.07 + 0.18 * k) * S); s.material.opacity = (mist ? 0.32 : 0.85) * Math.sin(Math.PI * Math.min(1, k * 1.3)) * (s.position.y > p0.y - 0.3 * S ? 1 : 0); }); };
  return g;
}
// embers: hot sparks rising and drifting off lava (additive, HDR)
export function makeEmbers(n = 90) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr('#ff8a2a', 3.0), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); s.userData.noAO = true; g.add(s); return s; });
  // box: around centre c (world), w x d metres, rise h metres
  g.update = (t, c, w = 16, d = 16, h = 8) => { ss.forEach((s, i) => { const P = 1.6 + 1.8 * hash(i * 2.3), age = (t + hash(i) * P) % P, k = age / P;
      s.position.set(c.x + ((hash(i * 3.1) - 0.5) * w + Math.sin(t * 1.3 + i) * 0.4 * k) * S, c.y + (k * h + 0.2) * S, c.z + ((hash(i * 5.7) - 0.5) * d + Math.cos(t * 1.1 + i) * 0.4 * k) * S);
      s.scale.setScalar((0.05 + 0.07 * hash(i * 9.1)) * S * (1 - 0.6 * k)); s.material.opacity = Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(t * 17 + i * 3)); }); };
  return g;
}

// ---------------------------------------------------------------- the mummy sleeping bag
// quilted shell from the feet to the neck (h metres), a hood round the head (placed per frame), a zip up the front-left with
// teeth and a pull (`setZip(k)` 0 open .. 1 closed: the opening above the pull is the dark lining)
export function mummyBag(h = 1.25, r = 0.31, { shell = '#e2582c', lining = '#2a3242', trim = '#1f2633' } = {}) {
  const prof = (y) => { const k = y / h; const base = k < 0.06 ? lerp(0.5, 0.58, k / 0.06) : k < 0.3 ? lerp(0.58, 0.64, (k - 0.06) / 0.24) : k < 0.72 ? lerp(0.64, 0.96, (k - 0.3) / 0.42) : k < 0.9 ? lerp(0.96, 1.0, (k - 0.72) / 0.18) : lerp(1.0, 0.74, (k - 0.9) / 0.1); return r * base; };
  const BAF = 0.16, quilt = (y) => 1 + 0.05 * Math.pow(Math.sin(Math.PI * ((y % BAF) / BAF)), 0.6);
  const SX = 1.14, SZ = 0.8;
  const tex = canvasTex(512, 1024, (c, w, hh) => { c.fillStyle = shell; c.fillRect(0, 0, w, hh);
    // the side gussets (dark) at the sides, a logo tab, stitch lines at every baffle
    c.fillStyle = 'rgba(20,24,34,0.85)'; for (const u of [0.25, 0.75]) c.fillRect(u * w - 26, 0, 52, hh);
    for (let y = 0; y < h; y += BAF) { const py = hh - (y / h) * hh; c.fillStyle = 'rgba(70,20,8,0.55)'; c.fillRect(0, py - 3, w, 6); c.fillStyle = 'rgba(255,230,210,0.5)'; for (let x = 0; x < w; x += 14) c.fillRect(x, py - 1, 7, 2); }
    for (let i = 0; i < 2400; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '0,0,0'},0.035)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * hh, 2, 8); }
    c.fillStyle = '#f4f0e6'; c.fillRect(0.5 * w - 40, hh * 0.32, 80, 34); c.fillStyle = shell; c.font = FONT(900, 22); c.textAlign = 'center'; c.fillText('TREK', 0.5 * w, hh * 0.32 + 25); });
  const shellM = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffd4b8'), sheenRoughness: 0.45, clearcoat: 0.12, clearcoatRoughness: 0.5 });
  const g = wrap((m, G) => {
    const pts = []; for (let i = 0; i <= 160; i++) { const y = (i / 160) * h; pts.push(new THREE.Vector2(Math.max(0.002, prof(y) * quilt(y)), y)); }
    pts.unshift(new THREE.Vector2(0.001, 0)); pts.push(new THREE.Vector2(0.001, h));
    const geo = new THREE.LatheGeometry(pts, 48); geo.rotateY(Math.PI);   // the seam (u = 0) to the back
    const bag = mesh(geo, shellM, 0, 0, 0, m); bag.scale.set(SX, 1, SZ); bag.name = 'bag';
    // the neck collar: a soft draught tube round the opening
    const col = mesh(new THREE.TorusGeometry(prof(h * 0.985) * 0.86, 0.05, 12, 36), std(trim, { roughness: 0.75 }), 0, h - 0.015, 0, m); col.rotation.x = Math.PI / 2; col.scale.set(SX, SZ, 1);
    // the zip path: front-left, from the foot box to the chest
    const A0 = 0.42, y0 = 0.12, y1 = h - 0.1, surf = (y, a = A0, out = 0.006) => { const rr = prof(y) * quilt(y) + out; return v3(Math.sin(a) * rr * SX, y, Math.cos(a) * rr * SZ); };
    const teethN = 120, tg = new THREE.BoxGeometry(0.014, 0.006, 0.006), tm = std('#15171c', { roughness: 0.45, metalness: 0.3 });
    const teeth = new THREE.InstancedMesh(tg, tm, teethN * 2), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < teethN; i++) for (const s of [-1, 1]) { const y = lerp(y0, y1, i / teethN) + (s > 0 ? 0.004 : 0), p = surf(y, A0 + s * 0.022); q.setFromEuler(new THREE.Euler(0, A0, 0)); mt.compose(p, q, v3(1, 1, 1)); teeth.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), mt); }
    m.add(teeth);
    // the opening above the pull (rebuilt by setZip): a dark lining V
    const N = 40, og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3));
    const oi = []; for (let i = 0; i < N; i++) { const a = i * 2; oi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } og.setIndex(oi);
    const open = mesh(og, std(lining, { roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, m); open.name = 'open';
    const pull = new THREE.Group(); m.add(pull);
    rbox(0.026, 0.03, 0.014, 0.005, std('#c9ced6', { metalness: 0.85, roughness: 0.28 }), 0, 0, 0.006, pull);
    const tab = rbox(0.022, 0.06, 0.006, 0.004, std('#1b1d22', { roughness: 0.5 }), 0, -0.04, 0.016, pull); tab.rotation.x = 0.25;
    G.userData.zipAt = (k) => { const y = lerp(y0, y1, k); const p = surf(y, A0, 0.012); return { p, y }; };
    G.userData.setZipLocal = (k) => {
      const { p, y } = G.userData.zipAt(k); pull.position.copy(p); pull.rotation.set(0, A0, 0);
      const pa = og.attributes.position;
      for (let i = 0; i <= N; i++) { const yy = lerp(y, y1 + 0.06, i / N), wv = (k > 0.995 ? 0 : 0.012 + 0.11 * Math.pow(i / N, 0.8) * (1 - k * 0.6)) / 2;
        for (const [j, s] of [[0, -1], [1, 1]]) { const pp = surf(yy, A0 + s * wv / Math.max(0.05, prof(yy)), 0.004); pa.setXYZ(i * 2 + j, pp.x, pp.y, pp.z); } }
      pa.needsUpdate = true; og.computeVertexNormals(); og.computeBoundingSphere(); open.visible = k < 0.995; };
    G.userData.pull = pull; G.userData.h = h;
  });
  g.userData.setZip = (k) => g.userData.setZipLocal(k);
  g.userData.setZip(0);
  // the hood: back and sides of the head, the face open; a drawcord channel round the opening, cord ends with toggles
  g.userData.hood = wrap((m) => {
    const R = 1, hm = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffd4b8'), side: THREE.DoubleSide });
    const hd = mesh(new THREE.SphereGeometry(R, 40, 24, Math.PI * 0.86, Math.PI * 1.28, 0.0, Math.PI * 0.74), hm, 0, 0, 0, m); void hd;
    const inn = mesh(new THREE.SphereGeometry(R * 0.96, 40, 24, Math.PI * 0.86, Math.PI * 1.28, 0.0, Math.PI * 0.74), std(lining, { roughness: 0.9, side: THREE.BackSide }), 0, 0, 0, m); void inn;
    // the drawcord channel along the opening's edge (phi = PI*0.86 .. PI*2.14 leaves the front open)
    const edge = []; for (let i = 0; i <= 30; i++) { const th = Math.PI * 0.74 * (1 - i / 30); for (const ph of [Math.PI * 0.86, Math.PI * 2.14]) { void ph; } edge.push(i); }
    const pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40, th = Math.PI * 0.74 * Math.sin(Math.PI * k) * 0.0 + (k < 0.5 ? lerp(Math.PI * 0.74, 0.08, k * 2) : lerp(0.08, Math.PI * 0.74, (k - 0.5) * 2)), ph = k < 0.5 ? Math.PI * 0.86 : Math.PI * 2.14;
      pts.push(v3(-R * Math.cos(ph) * Math.sin(th), R * Math.cos(th), R * Math.sin(ph) * Math.sin(th))); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.07, 8), std(trim, { roughness: 0.7 }), 0, 0, 0, m);
    for (const s of [-1, 1]) { const tg = new THREE.Group(); tg.position.set(s * 0.35, -0.72, 0.75); m.add(tg);
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), std('#e8e4da'), 0, -0.18, 0, tg); rbox(0.09, 0.14, 0.09, 0.03, std('#15171c', { roughness: 0.4 }), 0, -0.4, 0, tg); }
    void edge;
  });
  return g;
}

// ---------------------------------------------------------------- plate armour on an avatar's own limbs
function partBox(G) { const b = new THREE.Box3(); G.children.forEach((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); }); return b; }
const steelTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '0,0,0'},0.06)`; c.fillRect(0, hash(i + 1) * w, w, 1 + hash(i + 2) * 2); } });
export function armour(c, { crest = 'lion' } = {}) {
  const steel = new THREE.MeshStandardMaterial({ color: '#cdd2d9', metalness: 0.95, roughness: 0.3, roughnessMap: steelTex, bumpMap: steelTex, bumpScale: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: '#4b4f57', metalness: 0.9, roughness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d7a640', metalness: 1, roughness: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: '#a8202c', roughness: 0.8, side: THREE.DoubleSide });
  const added = [];
  const add = (G, o) => { G.add(o); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); added.push(o); return o; };
  const shell = (b, kx, kz, y0, y1, mat = steel, r0 = 1, r1 = 1) => { const sx = (b.max.x - b.min.x) / 2 * kx, sz = (b.max.z - b.min.z) / 2 * kz, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const geo = new THREE.CylinderGeometry(r1, r0, 1, 28, 1, false); const m = new THREE.Mesh(geo, mat); m.scale.set(sx, y1 - y0, sz); m.position.set(cx, (y0 + y1) / 2, cz); return m; };
  // cuirass (chest and back), a fauld of three lames over the hips, a gold-edged gorget
  { const G = c.torso, b = partBox(G), hgt = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const pts = []; for (let i = 0; i <= 20; i++) { const k = i / 20; pts.push(new THREE.Vector2(0.86 + 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.1)) - 0.12 * k * k, k)); }
    const cu = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), steel); cu.scale.set((b.max.x - b.min.x) / 2 * 1.06, hgt * 0.62, (b.max.z - b.min.z) / 2 * 1.22); cu.position.set(cx, b.min.y + hgt * 0.36, cz); add(G, cu);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), steel); ridge.scale.set((b.max.x - b.min.x) * 0.05, hgt * 0.5, (b.max.z - b.min.z) * 0.08); ridge.position.set(cx, b.min.y + hgt * 0.64, cz + (b.max.z - b.min.z) / 2 * 1.3); add(G, ridge);
    for (let i = 0; i < 3; i++) add(G, shell(b, 1.18 + i * 0.05, 1.32 + i * 0.05, b.min.y + hgt * (0.3 - i * 0.1), b.min.y + hgt * (0.4 - i * 0.1), i % 2 ? dark : steel));
    const gor = shell(b, 0.75, 0.95, b.min.y + hgt * 0.94, b.min.y + hgt * 1.02, steel, 1.0, 0.8); add(G, gor);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 32), gold); rim.rotation.x = Math.PI / 2; rim.scale.set((b.max.x - b.min.x) / 2 * 0.78, (b.max.z - b.min.z) / 2 * 0.98, (b.max.x - b.min.x) * 0.2); rim.position.set(cx, b.min.y + hgt * 0.94, cz); add(G, rim);
    // the tabard: front and back panels, red with a gold crest; the belt; a sword hilt at the left hip
    const tab = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#a8202c'; x.fillRect(0, 0, w, h); x.fillStyle = '#e2b24a'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14); x.fillRect(0, 0, 14, h); x.fillRect(w - 14, 0, 14, h);
      x.save(); x.translate(w / 2, h * 0.33);
      if (crest === 'lion') { x.fillStyle = '#e2b24a'; x.beginPath(); x.moveTo(-60, -70); x.lineTo(60, -70); x.lineTo(60, 10); x.quadraticCurveTo(60, 70, 0, 95); x.quadraticCurveTo(-60, 70, -60, 10); x.closePath(); x.fill();
        x.fillStyle = '#a8202c'; x.fillRect(-10, -55, 20, 130); x.fillRect(-45, -20, 90, 20); }
      x.restore(); });
    const tw = (b.max.x - b.min.x) * 0.62, th2 = hgt * 1.05;
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(tw, th2), new THREE.MeshStandardMaterial({ map: tab, roughness: 0.85, side: THREE.DoubleSide })); p.position.set(cx, b.min.y + hgt * 0.2, cz + s * (b.max.z - b.min.z) / 2 * 1.36); if (s < 0) p.rotation.y = Math.PI; p.rotation.x = s * 0.06; add(G, p); }
    const belt = shell(b, 1.3, 1.45, b.min.y + hgt * 0.4, b.min.y + hgt * 0.46, new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 0.6 })); add(G, belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), gold); buckle.scale.set(tw * 0.22, hgt * 0.08, 0.02 * hgt); buckle.position.set(cx, b.min.y + hgt * 0.43, cz + (b.max.z - b.min.z) / 2 * 1.48); add(G, buckle);
    const sw = new THREE.Group(); sw.position.set(cx + (b.max.x - b.min.x) / 2 * 1.25 * (c.sx || 1), b.min.y + hgt * 0.42, cz + (b.max.z - b.min.z) * 0.15); sw.rotation.z = 0.15 * (c.sx || 1); add(G, sw);
    const sc = hgt; mesh(new THREE.CylinderGeometry(0.035 * sc, 0.03 * sc, 0.9 * sc, 10), new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.5 }), 0, -0.45 * sc, 0, sw);
    mesh(new THREE.BoxGeometry(0.32 * sc, 0.04 * sc, 0.05 * sc), gold, 0, 0.02 * sc, 0, sw); mesh(new THREE.CylinderGeometry(0.025 * sc, 0.025 * sc, 0.18 * sc, 8), new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 0.7 }), 0, 0.13 * sc, 0, sw);
    mesh(new THREE.SphereGeometry(0.045 * sc, 10, 8), gold, 0, 0.24 * sc, 0, sw);
    // the cape from the shoulders down the back
    const cp = []; for (let i = 0; i <= 12; i++) { const k = i / 12; cp.push(new THREE.Vector2(lerp(0.5, 0.95, k), -k)); }
    const cape = new THREE.Mesh(new THREE.LatheGeometry(cp, 24, Math.PI * 0.6, Math.PI * 0.8), red); cape.scale.set((b.max.x - b.min.x) / 2 * 1.35, hgt * 1.75, (b.max.z - b.min.z) / 2 * 1.5); cape.position.set(cx, b.min.y + hgt * 1.0, cz - (b.max.z - b.min.z) * 0.08); add(G, cape);
  }
  // pauldrons, rerebraces; couters, vambraces and gauntlets on the forearms
  c.arms.forEach((G, i) => { const b = partBox(G), hgt = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    const pa = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), steel); pa.scale.set(w * 0.68, hgt * 0.4, w * 0.68); pa.position.set(cx, b.max.y - hgt * 0.06, cz); add(G, pa);
    for (let k = 0; k < 2; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 28), k ? gold : dark); l.rotation.x = Math.PI / 2; l.scale.set(w * 0.66, w * 0.66, w * 0.4); l.position.set(cx, b.max.y - hgt * (0.3 + k * 0.06), cz); add(G, l); }
    add(G, shell(b, 1.2, 1.2, b.min.y + hgt * 0.05, b.max.y - hgt * 0.45));
    const F = c.elbow[i]; const fb = partBox(F), fh = fb.max.y - fb.min.y, fx = (fb.min.x + fb.max.x) / 2, fz = (fb.min.z + fb.max.z) / 2, fw = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z);
    const cou = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), steel); cou.scale.set(fw * 0.46, fw * 0.4, fw * 0.46); cou.position.set(fx, fb.max.y, fz); add(F, cou);
    add(F, shell(fb, 1.22, 1.22, fb.min.y + fh * 0.32, fb.max.y - fh * 0.1, steel, 1.0, 0.92));
    const gl = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.25), dark); gl.scale.set((fb.max.x - fb.min.x) * 1.3, fh * 0.34, (fb.max.z - fb.min.z) * 1.3); gl.position.set(fx, fb.min.y + fh * 0.16, fz); add(F, gl);
    const cuff = shell(fb, 1.42, 1.42, fb.min.y + fh * 0.3, fb.min.y + fh * 0.4, steel, 1.08, 1.0); add(F, cuff);
  });
  // cuisses on the thighs; poleyns, greaves and sabatons below the knee
  c.legs.forEach((G, i) => { const b = partBox(G), hgt = b.max.y - b.min.y;
    add(G, shell(b, 1.2, 1.25, b.min.y + hgt * 0.1, b.max.y - hgt * 0.12, steel, 0.95, 1.05));
    const F = c.knee[i], fb = partBox(F), fh = fb.max.y - fb.min.y, fx = (fb.min.x + fb.max.x) / 2, fz = (fb.min.z + fb.max.z) / 2, fw = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z);
    const po = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), steel); po.scale.set(fw * 0.44, fw * 0.4, fw * 0.36); po.position.set(fx, fb.max.y - fh * 0.02, fz + fw * 0.25); add(F, po);
    const wing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 18), gold); wing.scale.setScalar(fw * 0.2); wing.position.copy(po.position).add(v3(0, 0, fw * 0.3)); wing.visible = false; add(F, wing);
    add(F, shell(fb, 1.22, 1.28, fb.min.y + fh * 0.24, fb.max.y - fh * 0.12, steel, 1.0, 1.06));
    const sab = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.3), dark); sab.scale.set((fb.max.x - fb.min.x) * 1.25, fh * 0.26, (fb.max.z - fb.min.z) * 1.35); sab.position.set(fx, fb.min.y + fh * 0.12, fz + (fb.max.z - fb.min.z) * 0.08); add(F, sab);
  });
  return added;
}

// ---------------------------------------------------------------- the astronaut's suit kit (on the avatar's limbs)
const suitTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#f1f0ea'; c.fillRect(0, 0, w, w); for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '120,120,110'},0.07)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * w, 3, 3); }
  c.fillStyle = 'rgba(120,120,110,0.25)'; for (let y = 0; y < w; y += 64) c.fillRect(0, y, w, 2); });
export function astroSuit(c) {
  const suit = new THREE.MeshStandardMaterial({ map: suitTex, roughness: 0.82 }), grey = std('#9aa0a8', { roughness: 0.5, metalness: 0.4 }), dark = std('#3a3f47', { roughness: 0.6 });
  const orange = std('#ff7a1e', { roughness: 0.6 });
  const added = [], add = (G, o) => { G.add(o); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); added.push(o); return o; };
  const ring = (G, b, y, k = 1.18, mat = grey) => { const w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 28), mat); r.rotation.x = Math.PI / 2; r.scale.set(w / 2 * k, w / 2 * k, w * 0.5); r.position.set((b.min.x + b.max.x) / 2, y, (b.min.z + b.max.z) / 2); return add(G, r); };
  const patch = (G, tex, w, h, p, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.copy(p); m.rotation.y = ry; return add(G, m); };
  const flag = canvasTex(192, 128, (x, w, h) => { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#c8202e'; x.fillRect(0, i * h / 7, w, h / 7); } x.fillStyle = '#1f3a8a'; x.fillRect(0, 0, w * 0.42, h * 0.57); x.fillStyle = '#fff'; for (let i = 0; i < 12; i++) x.fillRect(8 + (i % 4) * 18, 8 + Math.floor(i / 4) * 20, 6, 6); });
  const mission = canvasTex(256, 256, (x, w) => { x.fillStyle = '#1b2a6b'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 4, 0, 7); x.fill(); x.strokeStyle = '#e8b631'; x.lineWidth = 10; x.stroke();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(w / 2, w / 2 + 20, 46, 0, 7); x.fill(); x.fillStyle = '#ffd23a'; x.beginPath(); x.ellipse(w / 2 + 10, w / 2 - 34, 34, 22, 0.4, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = FONT(900, 34); x.textAlign = 'center'; x.fillText('PINEAPPLE I', w / 2, w - 34); });
  const name = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b2a6b'; x.font = FONT(900, 40); x.textAlign = 'center'; x.fillText('NOVA', w / 2, 47); });
  c.root.traverse((o) => { if (o.isMesh && !o.userData.noAO && o !== c.faceSheet) { let x = o, inHead = false; while (x) { if (x === c.head) inHead = true; x = x.parent; } if (!inHead) o.material = suit; } });
  { const G = c.torso, b = partBox(G), hgt = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, fz = b.max.z + 0.004;
    ring(G, b, b.min.y + hgt * 0.98, 0.95);
    patch(G, mission, hgt * 0.2, hgt * 0.2, v3(cx + (b.max.x - b.min.x) * 0.22 * (c.sx || 1), b.min.y + hgt * 0.72, fz + (b.max.z - b.min.z) * 0.02), 0);
    patch(G, name, hgt * 0.2, hgt * 0.05, v3(cx - (b.max.x - b.min.x) * 0.22 * (c.sx || 1), b.min.y + hgt * 0.76, fz + (b.max.z - b.min.z) * 0.02), 0);
    // the display and control box on the chest; hoses to the pack
    const box = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.15), std('#dcdcd6', { roughness: 0.5 })); box.scale.set((b.max.x - b.min.x) * 0.42, hgt * 0.17, (b.max.z - b.min.z) * 0.28); box.position.set(cx, b.min.y + hgt * 0.46, b.max.z + (b.max.z - b.min.z) * 0.1); add(G, box);
    ['#e84343', '#3aa0ff', '#ffd23a', '#58d66a'].forEach((col, i) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), std(col, { emissive: col, emissiveIntensity: 0.5 })); k.rotation.x = Math.PI / 2; k.scale.set(hgt * 0.022, hgt * 0.03, hgt * 0.022); k.position.set(cx - (b.max.x - b.min.x) * 0.14 + i * (b.max.x - b.min.x) * 0.095, b.min.y + hgt * 0.48, box.position.z + box.scale.z / 2); add(G, k); });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), orange); bar.scale.set((b.max.x - b.min.x) * 0.3, hgt * 0.025, 0.01 * hgt); bar.position.set(cx, b.min.y + hgt * 0.41, box.position.z + box.scale.z / 2); add(G, bar);
    for (const s of [-1, 1]) { const p0 = v3(cx + s * (b.max.x - b.min.x) * 0.18, b.min.y + hgt * 0.42, box.position.z), p1 = v3(cx + s * (b.max.x - b.min.x) * 0.55, b.min.y + hgt * 0.3, cz), p2 = v3(cx + s * (b.max.x - b.min.x) * 0.42, b.min.y + hgt * 0.55, b.min.z - (b.max.z - b.min.z) * 0.15);
      add(G, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1, p2]), 24, hgt * 0.022, 8), s > 0 ? std('#3a7bd5', { roughness: 0.5 }) : std('#e84343', { roughness: 0.5 }))); }
    // the life-support pack
    const pk = new THREE.Group(); pk.position.set(cx, b.min.y + hgt * 0.6, b.min.z - (b.max.z - b.min.z) * 0.42); add(G, pk);
    const pw = (b.max.x - b.min.x) * 1.05, ph = hgt * 0.95, pd = (b.max.z - b.min.z) * 0.62;
    mesh(new RoundedBoxGeometry(pw, ph, pd, 4, pd * 0.25), std('#e9e8e2', { roughness: 0.55 }), 0, 0, 0, pk);
    mesh(new RoundedBoxGeometry(pw * 0.8, ph * 0.18, pd * 0.3, 3, pd * 0.1), dark, 0, ph * 0.28, -pd * 0.5, pk);
    for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(pw * 0.6, ph * 0.012, pd * 0.05), dark, 0, -ph * 0.1 - i * ph * 0.05, -pd * 0.52, pk);
    for (const s of [-1, 1]) { const tk = mesh(new THREE.CylinderGeometry(pw * 0.09, pw * 0.09, ph * 0.5, 14), grey, s * pw * 0.52, -ph * 0.05, 0, pk); void tk; }
    const ant = mesh(new THREE.CylinderGeometry(pw * 0.012, pw * 0.012, ph * 0.45, 6), dark, pw * 0.32, ph * 0.68, 0, pk); void ant;
    mesh(new THREE.SphereGeometry(pw * 0.03, 8, 6), std('#e84343', { emissive: '#e84343', emissiveIntensity: 0.8 }), pw * 0.32, ph * 0.9, 0, pk);
    patch(G, flag, hgt * 0.24, hgt * 0.16, v3(cx, b.min.y + hgt * 0.75, pk.position.z - pd / 2 - 0.003), Math.PI);
  }
  c.arms.forEach((G, i) => { const b = partBox(G), hgt = b.max.y - b.min.y, out = Math.sign(G.position.x) || (i ? -1 : 1);
    ring(G, b, b.max.y - hgt * 0.06, 1.2);
    patch(G, i === 0 ? flag : mission, hgt * 0.4, i === 0 ? hgt * 0.27 : hgt * 0.4, v3(out > 0 ? b.max.x + 0.003 : b.min.x - 0.003, b.max.y - hgt * 0.38, (b.min.z + b.max.z) / 2), out * Math.PI / 2);
    const F = c.elbow[i], fb = partBox(F), fh = fb.max.y - fb.min.y;
    ring(F, fb, fb.max.y - fh * 0.04, 1.18);
    const gl = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.3), std('#e2e2dc', { roughness: 0.6 })); gl.scale.set((fb.max.x - fb.min.x) * 1.35, fh * 0.36, (fb.max.z - fb.min.z) * 1.35); gl.position.set((fb.min.x + fb.max.x) / 2, fb.min.y + fh * 0.17, (fb.min.z + fb.max.z) / 2); add(F, gl);
    ring(F, fb, fb.min.y + fh * 0.36, 1.45, orange);
  });
  c.legs.forEach((G, i) => { const F = c.knee[i], fb = partBox(F), fh = fb.max.y - fb.min.y;
    ring(F, fb, fb.max.y - fh * 0.04, 1.15);
    const bt = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.3), std('#ecebe5', { roughness: 0.6 })); bt.scale.set((fb.max.x - fb.min.x) * 1.4, fh * 0.42, (fb.max.z - fb.min.z) * 1.5); bt.position.set((fb.min.x + fb.max.x) / 2, fb.min.y + fh * 0.2, (fb.min.z + fb.max.z) / 2 + (fb.max.z - fb.min.z) * 0.1); add(F, bt);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), dark); sole.scale.set((fb.max.x - fb.min.x) * 1.42, fh * 0.06, (fb.max.z - fb.min.z) * 1.6); sole.position.set(bt.position.x, fb.min.y + fh * 0.01, bt.position.z); add(F, sole);
    void G; });
  return added;
}

// ---------------------------------------------------------------- the beach and the wedding ending
export function cocktail(colour = '#ff7a4a') {
  return wrap((m) => {
    const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.35, depthWrite: false });
    const pts = [new THREE.Vector2(0.03, 0), new THREE.Vector2(0.032, 0.006), new THREE.Vector2(0.006, 0.012), new THREE.Vector2(0.006, 0.08), new THREE.Vector2(0.03, 0.1), new THREE.Vector2(0.045, 0.2), new THREE.Vector2(0.047, 0.205)];
    mesh(new THREE.LatheGeometry(pts, 24), glass, 0, 0, 0, m).castShadow = false;
    const lp = [new THREE.Vector2(0.001, 0.1), new THREE.Vector2(0.03, 0.105), new THREE.Vector2(0.043, 0.19), new THREE.Vector2(0.001, 0.19)];
    mesh(new THREE.LatheGeometry(lp, 24), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.15, transparent: true, opacity: 0.88, emissive: colour, emissiveIntensity: 0.15 }), 0, 0, 0, m);
    const st = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 8), std('#ffffff'), 0.015, 0.24, 0, m); st.rotation.z = -0.25;
    const um = new THREE.Group(); um.position.set(-0.02, 0.25, 0); um.rotation.z = 0.4; m.add(um);
    mesh(new THREE.ConeGeometry(0.05, 0.025, 10, 1, true), std('#ffd23a', { side: THREE.DoubleSide }), 0, 0.02, 0, um); mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 4), std('#c8a26a'), 0, -0.012, 0, um);
    const sl = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 16, 1, false, 0, Math.PI), std('#ffcf3a', { roughness: 0.6 }), 0.035, 0.2, 0, m); sl.rotation.x = Math.PI / 2;
  });
}
export function ringBuoy(text = 'JUST MARRIED') {
  const tex = canvasTex(1024, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff5a8a'; c.fillRect(i * w / 8, 0, w / 8, h); }
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.0; c.fillRect(0, 0, w, h); c.globalAlpha = 1; c.font = FONT(900, 70); c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = '#c21f5a'; c.fillStyle = '#ffffff';
    c.strokeText(text, w / 2, 92); c.fillText(text, w / 2, 92); });
  return wrap((m) => { const t = mesh(new THREE.TorusGeometry(0.36, 0.13, 20, 64), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.25, clearcoat: 0.6 }), 0, 0, 0, m); t.rotation.x = Math.PI / 2; });
}
const towelTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f7f4ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#5aa9d6'; c.fillRect(0, 26, w, 16); c.fillRect(0, 50, w, 6); c.fillRect(0, h - 42, w, 16); c.fillRect(0, h - 56, w, 6);
  for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '160,150,140'},0.12)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 2); } });
export function towelFolded() { return wrap((m) => { for (let i = 0; i < 3; i++) rbox(0.36, 0.05, 0.26, 0.022, new THREE.MeshStandardMaterial({ map: towelTex, roughness: 0.98 }), 0, 0.025 + i * 0.048, 0, m); }); }
// a towel wrapped round the body from the armpits to the knees (arms inside), and one over the shoulders
export function towelWrap(y0, y1, r) {
  return wrap((m) => {
    const mat = new THREE.MeshStandardMaterial({ map: towelTex, roughness: 0.98, side: THREE.DoubleSide });
    const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(new THREE.Vector2(r * (1.0 + 0.08 * Math.sin(k * 3.1) - 0.1 * k) * (1 + 0.025 * Math.sin(k * 40)), lerp(y1, y0, k))); }
    const body = mesh(new THREE.LatheGeometry(pts, 40), mat, 0, 0, 0, m); body.scale.z = 0.78;
    const fold = mesh(new THREE.TorusGeometry(r * 1.02, 0.035, 8, 40), mat, 0, y1 - 0.02, 0, m); fold.rotation.x = Math.PI / 2; fold.scale.set(1, 0.78, 1);
    const tuck = rbox(0.08, 0.14, 0.03, 0.012, mat, r * 0.35, y1 - 0.08, r * 0.78, m); void tuck;
  });
}
// a beach parasol
export function parasol() {
  return wrap((m) => { mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.3, 8), std('#f4f0e6'), 0, 1.15, 0, m);
    const tex = canvasTex(512, 64, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff6a4a'; c.fillRect(i * w / 12, 0, w / 12, h); } });
    const top = mesh(new THREE.ConeGeometry(1.25, 0.42, 12, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide }), 0, 2.2, 0, m); void top; });
}
