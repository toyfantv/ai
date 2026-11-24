// Episode 603 (Ghost Stories Around the World 03, "The Woman Who Warned Us", Ireland): the set kit.
// A country lane in the west of Ireland at night in the rain: rolling fields, dry-stone walls, a thatched cottage (Polyfork)
// with lit windows, the family hatchback (Polyfork) with working head and tail lights, the oak on the crest that falls across
// the lane, a second cottage far across the fields, and the cottage's front room (a separate set under the ground) with its
// rain-streaked window and curtains. Plus the banshee's ghost material and texture recolouring for captured avatars.
import * as THREE from 'three';
import { clamp, lerp, smooth, v3, rng } from './core.js';
import { surf } from './kit.js';
import { treeShape, treeSet, barkMat } from './forest.js';
import { pf, S as PFS } from './shadowtown.js';

export const PF603 = ['hatchback-80s-e95554', 'thatched-cottage-0e63f5', 'low-stone-wall-8a8ea3', 'berry-bush-ee4812'];
// where everything is (scene units; a person is ~6 tall; the lane runs along x, its centre at z = 0)
export const LANE = { w: 13, wallS: -8.2, wallN: 8.2, gate: [-3, 7] };
export const CAR = v3(5, 0, -2.6);                 // the car's centre, nose to +x
export const HOME = v3(1.2, 0, -31);               // the cottage, front to +z
export const OAK = v3(100, 0, 12.5);               // the oak on the crest, north verge; it falls to -z across the lane
export const FAR = v3(205, 0, -250);               // the next house, across the fields
export const ROOM = v3(0, -400, 0);                // the front room (a set under the ground)

// ---- the land ----
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function laneH(x) { return 7.5 * sm(30, 95, x) - 5 * sm(98, 170, x) + 0.0; }
export function groundH(x, z) {
  const az = Math.abs(z), off = sm(LANE.w / 2 + 2, 40, az);
  let h = laneH(x) * (1 - 0.35 * off);
  h += off * (2.6 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) + 1.4 * Math.sin(x * 0.047 + z * 0.031));
  const r = Math.hypot(x - 60, z + 40); h += 70 * sm(420, 900, r) * (0.55 + 0.45 * Math.sin(Math.atan2(z + 40, x - 60) * 5 + 0.7));
  // the yard in front of the cottage stays flat
  const yard = (1 - sm(18, 30, Math.hypot(x - HOME.x, (z - HOME.z) * 0.8))); h = lerp(h, 0, yard);
  return h;
}
function groundMesh() {
  const N = 260, SZ = 1900, g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color('#33502a'), b = new THREE.Color('#566b31'), d = new THREE.Color('#24381f');
  // denser near the set: squeeze the grid toward the origin
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); const k = (u) => Math.sign(u) * Math.pow(Math.abs(u) / (SZ / 2), 1.9) * (SZ / 2);
    x = k(x) + 60; z = k(z) - 20; p.setXYZ(i, x, groundH(x, z) - 0.05, z);
    const n = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.09);
    c.copy(a).lerp(b, n * 0.7).lerp(d, sm(300, 700, Math.hypot(x - 60, z + 40)) * 0.6); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = surf('grass', '#ffffff', { vertexColors: true, roughness: 0.9 }).clone(); m.vertexColors = true;
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}
// the lane: wet tarmac with a grass crown down the middle and puddles
function laneMesh(x0 = -260, x1 = 420) {
  const n = 340, W = LANE.w, g = new THREE.PlaneGeometry(x1 - x0, W, n, 12); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, z = p.getZ(i); p.setXYZ(i, x, laneH(x) + 0.04 + 0.05 * (1 - Math.abs(z) / (W / 2)), z); }
  g.computeVertexNormals();
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 1024; const x = cv.getContext('2d'), r = rng(9);
  x.fillStyle = '#2b2d2f'; x.fillRect(0, 0, 64, 1024);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.04 + r() * 0.06})`; x.fillRect(r() * 64, r() * 1024, 1 + r() * 2, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 1); t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.0, envMapIntensity: 1.2 });
  // the wet sheen: puddles where the noise dips; the grass crown down the middle
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;').replace('#include <project_vertex>', '#include <project_vertex>\nvLW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLW; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float pud = smoothstep(0.62, 0.7, vn2(vLW.xz * vec2(0.09, 0.22)) * 0.7 + vn2(vLW.xz * 0.5) * 0.3);
      float crown = 1.0 - smoothstep(0.45, 0.9, abs(vLW.z));
      float edge = smoothstep(${(W / 2 - 1.1).toFixed(2)}, ${(W / 2).toFixed(2)}, abs(vLW.z));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.1, 0.045), max(crown * 0.85, edge * 0.7));
      diffuseColor.rgb *= 1.0 - pud * 0.45;
      roughnessFactor = mix(roughnessFactor, 0.06, pud); roughnessFactor = mix(roughnessFactor, 0.85, max(crown, edge));`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

// ---- emissive by vertex colour (Polyfork models carry their colours per vertex) ----
// list: [{ c: [r,g,b] (linear, as in the file), tol, u: { value: Color } }]
export function vcEmissive(mat, list, key) {
  const m = mat.clone();
  m.onBeforeCompile = (s) => {
    list.forEach((e, i) => { s.uniforms['uE' + i] = e.u; });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + list.map((e, i) => `uniform vec3 uE${i};`).join('\n'))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_COLOR
      ${list.map((e, i) => `totalEmissiveRadiance += uE${i} * (1.0 - step(${(e.tol ?? 0.03).toFixed(3)}, distance(vColor.rgb, vec3(${e.c.map((x) => x.toFixed(3)).join(',')}))));`).join('\n      ')}
      #endif`);
  };
  m.customProgramCacheKey = () => 'vcem_' + key;
  return m;
}
const reMat = (root, fn) => { const done = new Map(); root.traverse((o) => { if (o.isMesh) { if (!done.has(o.material)) done.set(o.material, fn(o.material)); o.material = done.get(o.material); } }); };

// ---- the cottage (front to +z), its windows lit warm ----
export function cottage(o = {}) {
  const g = pf('thatched-cottage-0e63f5', { s: o.s ?? 1.05 }); const U = { value: new THREE.Color('#000000') };
  reMat(g, (m) => vcEmissive(m, [{ c: [0.05, 0.06, 0.08], tol: 0.02, u: U }], 'cottage'));
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  g.win = (k, col = '#ffb35c') => U.value.set(col).multiplyScalar(k);
  return g;
}

// ---- the car: Polyfork's 80s hatchback, nose to +x, with head and tail lights that work ----
export function car() {
  const root = new THREE.Group(), body = pf('hatchback-80s-e95554', { ry: Math.PI / 2 }); root.add(body);
  const UH = { value: new THREE.Color(0, 0, 0) }, UT = { value: new THREE.Color(0, 0, 0) }, UI = { value: new THREE.Color(0, 0, 0) };
  reMat(body, (m) => { const n = vcEmissive(m, [{ c: [0.84, 0.88, 0.6], tol: 0.05, u: UH }, { c: [0.64, 0.05, 0.035], tol: 0.03, u: UT }, { c: [0.54, 0.57, 0.61], tol: 0.0, u: UI }], 'car');
    n.color = new THREE.Color('#ffffff'); return n; });
  body.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // in car space (x forward): headlights at x = +2.04 m, y 0.74, z +-0.55 (Polyfork's file, measured)
  const M = PFS, hl = [-0.55, 0.55].map((z) => v3(2.06 * M, 0.74 * M, z * M));
  const lights = hl.map((p, i) => {
    const s = new THREE.SpotLight('#fff1d6', 0, 105, 0.42, 0.55, 1.6); s.position.copy(p); const tg = new THREE.Object3D(); tg.position.copy(p).add(v3(40, -4.2, i ? 2 : -2)); root.add(s, tg); s.target = tg;
    if (i === 0) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0008; s.shadow.camera.near = 0.5; s.shadow.camera.far = 200; }
    return s;
  });
  // the beams: soft additive cones you only see in the rain
  const coneG = new THREE.ConeGeometry(9, 70, 28, 1, true); coneG.translate(0, -35, 0); coneG.rotateZ(Math.PI / 2);
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { k: { value: 0 }, col: { value: new THREE.Color('#fff0d0') } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float k; uniform vec3 col; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float along = clamp(vP.x / 70.0, 0.0, 1.0); float f = pow(abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(col * k * 0.05 * f * (1.0 - along) * (1.0 - along), 1.0); }' });
  const beams = hl.map((p, i) => { const b = new THREE.Mesh(coneG, beamM); b.position.copy(p); b.rotation.set(0, i ? -0.05 : 0.05, -0.06); b.userData.noAO = true; b.renderOrder = 4; root.add(b); return b; });
  // glow discs on the lamps (a lit lens reads at any distance)
  const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,240,200,0.5)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const flares = hl.map((p) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#fff3dd', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.copy(p).add(v3(0.25, 0, 0)); s.scale.setScalar(2.4); s.userData.noAO = true; root.add(s); return s; });
  const tail = new THREE.PointLight('#ff2a1a', 0, 14, 2); tail.position.set(-2.25 * M, 0.72 * M, 0); root.add(tail);
  const exhaustP = v3(-2.15 * M, 0.3 * M, 0.55 * M);
  root.lights = lights; root.beams = beams;
  root.set = (k, o = {}) => {   // k: headlights 0..1; o.tail, o.beam (how much of the cone shows), o.flare
    UH.value.set('#fff6dc').multiplyScalar(6 * k); UT.value.set('#ff2410').multiplyScalar(2.2 * (o.tail ?? k));
    lights.forEach((s) => { s.intensity = 2600 * k * (o.spot ?? 1); }); beamM.uniforms.k.value = k * (o.beam ?? 1);
    flares.forEach((f) => { f.material.opacity = k * (o.flare ?? 0.8); f.visible = k > 0.01; }); tail.intensity = 18 * (o.tail ?? k);
    beams.forEach((b) => { b.visible = k > 0.01 && (o.beam ?? 1) > 0; });
  };
  root.exhaust = exhaustP; root.set(0);
  return root;
}

// ---- walls along the lane: Polyfork dry-stone sections end to end, following the ground ----
export function walls(parent) {
  const g = new THREE.Group(), segL = 2 * PFS * 1.0;
  const run = (z, x0, x1, skip, yaw = 0) => { for (let x = x0; x < x1; x += segL) { const cx = x + segL / 2; if (skip && cx > skip[0] - segL / 2 && cx < skip[1] + segL / 2) continue;
    const y = Math.min(groundH(cx - segL / 2, z), groundH(cx + segL / 2, z)) - 0.15, tilt = Math.atan2(groundH(cx + segL / 2, z) - groundH(cx - segL / 2, z), segL);
    pf('low-stone-wall-8a8ea3', { x: cx, y, z, ry: yaw, rz: tilt, s: 1.0, parent: g }).scale.y = PFS * 1.35; } };
  run(LANE.wallS, -200, 300, LANE.gate); run(LANE.wallN, -200, 300, null);
  // the yard's own walls, from the gate back to the cottage
  for (const x of [LANE.gate[0] - 0.2, LANE.gate[1] + 0.2]) for (let z = LANE.wallS - segL / 2 - 0.4; z > HOME.z + 6; z -= segL) {
    if (x > LANE.gate[0] && Math.abs(z - LANE.wallS) < 1) continue;
    const m = pf('low-stone-wall-8a8ea3', { x, y: groundH(x, z) - 0.15, z, ry: Math.PI / 2, parent: g }); m.scale.y = PFS * 1.15; }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  parent.add(g); return g;
}

// ---- the oak on the crest: forest.js's barked tree, on a pivot at its root; .fall(a) tips it across the lane (-z) ----
export function fallingOak(parent) {
  const sh = treeShape({ seed: 6, h: 30, r0: 2.6, r1: 1.2, spread: 15, clumps: 15, detail: 2, cols: ['#0f2416', '#21492a', '#3f6e35'], flare: 1.6 });
  const pivot = new THREE.Group(); pivot.position.set(OAK.x, groundH(OAK.x, OAK.z) + 0.6, OAK.z); parent.add(pivot);
  const holder = new THREE.Group(); holder.position.y = -0.6; pivot.add(holder);
  const set = treeSet(holder, [sh], [{ x: 0, z: 0, s: 1, yaw: 0.6, shape: 0 }], { bark: barkMat('#4f3e30') });
  // the root plate: a torn disc of earth that lifts on the far side as it goes
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.4, 1.6, 18, 1), new THREE.MeshStandardMaterial({ color: '#2a2016', roughness: 1 }));
  plate.position.y = -0.4; plate.castShadow = plate.receiveShadow = true; pivot.add(plate);
  const crater = new THREE.Mesh(new THREE.CircleGeometry(5.6, 20), new THREE.MeshStandardMaterial({ color: '#160f0a', roughness: 1 })); crater.rotation.x = -Math.PI / 2;
  crater.position.set(OAK.x, groundH(OAK.x, OAK.z) + 0.08, OAK.z); crater.visible = false; parent.add(crater);
  return {
    pivot, set, sh, crater,
    // a: the fall angle (0 upright .. ~1.47 lying), sway: a storm lean that rustles it before it goes
    pose(a, sway = 0, t = 0) {
      pivot.rotation.set(-(a + sway * 0.03 * Math.sin(t * 2.3)), 0, sway * 0.02 * Math.sin(t * 1.7 + 1));
      crater.visible = a > 0.05;
    },
    // where the crown's centre is, for dust and leaves
    crown() { pivot.updateMatrixWorld(true); return v3(0, sh.h * 1.15, 0).applyMatrix4(pivot.matrixWorld); },
    point(u) { pivot.updateMatrixWorld(true); return v3(0, sh.h * 1.4 * u, 0).applyMatrix4(pivot.matrixWorld); },
  };
}

// ---- rain on a window: drops that sit and drops that run; a transparent sheet in front of the glass ----
export function rainPane(w, h) {
  const U = { t: { value: 0 }, k: { value: 1 }, lit: { value: new THREE.Color('#cfe0ff') } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, k; uniform vec3 lit; varying vec2 vUv;
      float h1(float n){ return fract(sin(n) * 43758.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv * vec2(${(w / h).toFixed(3)}, 1.0) * 5.5; float a = 0.0, hl = 0.0;
        // sitting drops
        for (int l = 0; l < 3; l++) { float sc = 1.0 + float(l) * 0.8; vec2 q = uv * sc + float(l) * 7.1; vec2 id = floor(q), f = fract(q) - 0.5;
          float r = h2(id); vec2 o = vec2(h2(id + 3.1), h2(id + 9.7)) - 0.5; float d = length((f - o * 0.6) * vec2(1.0, 1.25));
          float rad = 0.06 + 0.09 * r; float drop = smoothstep(rad, rad * 0.55, d) * step(0.35, r);
          a += drop * 0.5; hl += smoothstep(rad * 0.5, 0.0, length(f - o * 0.6 + vec2(0.02, -0.03))) * step(0.35, r); }
        // running drops and their trails
        for (int c = 0; c < 2; c++) { vec2 q = uv * vec2(1.8 + float(c), 1.0); float col = floor(q.x), fx = fract(q.x) - 0.5;
          float sp = 0.25 + h1(col * 3.7 + float(c)) * 0.35, ph = h1(col * 9.1 + float(c) * 2.0);
          float y = fract(-t * sp + ph) * 7.0 - 1.0, dy = q.y * 1.4 - y; float wob = 0.08 * sin(q.y * 9.0 + col);
          float head = smoothstep(0.12, 0.05, length(vec2(fx - wob, dy * 0.6)));
          float trail = smoothstep(0.04, 0.0, abs(fx - wob)) * smoothstep(0.0, 0.4, dy) * smoothstep(3.0, 0.4, dy) * 0.35;
          a += head * 0.7 + trail; hl += head; }
        a = clamp(a, 0.0, 1.0) * k;
        gl_FragColor = vec4(lit * (0.12 + 0.9 * clamp(hl, 0.0, 1.0)), a * 0.55 + 0.04 * k); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.renderOrder = 5; mesh.userData.noAO = true; mesh.U = U; return mesh;
}

// ---- a curtain: pleated cloth hung from a rail at its outer edge; .set(k) 0 open (bunched) .. 1 drawn ----
export function curtain(w, h, o = {}) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = o.color || '#7c2a2a'; x.fillRect(0, 0, 256, 256);
  x.globalAlpha = 0.22; x.fillStyle = o.check || '#2a1b14'; for (let i = 0; i < 256; i += 32) { x.fillRect(i, 0, 10, 256); x.fillRect(0, i, 256, 10); }
  x.globalAlpha = 0.12; x.fillStyle = '#e7c77a'; for (let i = 16; i < 256; i += 32) { x.fillRect(i, 0, 3, 256); x.fillRect(0, i, 256, 3); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 3, h / 3);
  const geo = new THREE.PlaneGeometry(1, h, 40, 6); geo.translate(0.5, -h / 2, 0);
  const base = geo.attributes.position.array.slice();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.set = (k, t = 0, sway = 0) => {   // the cloth spans from its rail end (x = 0) to w * width; pleats deepen as it bunches
    const span = lerp(w * 0.22, w, k), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = base[i * 3], y = base[i * 3 + 1];
      const pleat = Math.sin(u * 40) * lerp(0.42, 0.16, k) + sway * 0.12 * Math.sin(t * 6 + u * 9) * (-y / h);
      p.setXYZ(i, u * span, y, pleat); }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  mesh.set(0); return mesh;
}

// ---- the front room: whitewashed stone, flagged floor, beams, a deep window in the +z wall, the hearth on +x, the door on -x ----
export const RM = { x0: -13, x1: 13, z0: -11, z1: 9, h: 11.5, win: { x0: -3.2, x1: 3.2, y0: 3.4, y1: 8.3 }, door: { z0: -6, z1: -1.6, h: 8 } };
export function frontRoom(parent) {
  const g = new THREE.Group(); g.position.copy(ROOM); parent.add(g);
  const wallM = surf('stucco', '#e6dccb'), floorM = surf('cobble', '#8a8478'), woodM = surf('plank', '#5a3f2a'), dark = new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 0.8 });
  const box = (w, h, d, x, y, z, m = wallM) => { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(w), Math.abs(h), Math.abs(d)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const { x0, x1, z0, z1, h, win, door } = RM, T = 1.4;
  box(x1 - x0 + 2 * T, 0.4, z1 - z0 + 2 * T, 0, -0.2, (z0 + z1) / 2, floorM);
  box(x1 - x0 + 2 * T, 0.4, z1 - z0 + 2 * T, 0, h + 0.2, (z0 + z1) / 2, woodM);
  box(x1 - x0 + 2 * T, h, T, 0, h / 2, z0 - T / 2);                                      // back wall
  // the window wall (+z): four pieces round the opening, thick like old stone
  box(win.x0 - x0 + T, h, T * 1.6, (x0 - T + win.x0) / 2, h / 2, z1 + T * 0.8);
  box(x1 + T - win.x1, h, T * 1.6, (win.x1 + x1 + T) / 2, h / 2, z1 + T * 0.8);
  box(win.x1 - win.x0, win.y0, T * 1.6, (win.x0 + win.x1) / 2, win.y0 / 2, z1 + T * 0.8);
  box(win.x1 - win.x0, h - win.y1, T * 1.6, (win.x0 + win.x1) / 2, (h + win.y1) / 2, z1 + T * 0.8);
  box(win.x1 - win.x0 + 0.6, 0.25, T * 1.6 + 0.5, (win.x0 + win.x1) / 2, win.y0 + 0.05, z1 + T * 0.7, woodM);   // the sill
  // side walls: the door in -x, the hearth in +x
  box(T, h, door.z0 - z0 + T, x0 - T / 2, h / 2, (z0 - T + door.z0) / 2); box(T, h, z1 + T - door.z1, x0 - T / 2, h / 2, (door.z1 + z1 + T) / 2);
  box(T, h - door.h, door.z1 - door.z0, x0 - T / 2, (h + door.h) / 2, (door.z0 + door.z1) / 2);
  const leaf = box(0.35, door.h - 0.1, door.z1 - door.z0 - 0.1, x0 - 0.3, door.h / 2, (door.z0 + door.z1) / 2, surf('plank', '#3d5a49'));
  box(T, h, z1 - z0 + 2 * T, x1 + T / 2, h / 2, (z0 + z1) / 2);
  // the hearth: a stone breast with a dark opening and a low peat fire
  box(1.6, 6.2, 7, x1 - 0.8, 3.1, -3.5, surf('stucco', '#cfc4b0')); box(1.0, 2.6, 4.2, x1 - 1.55, 1.3, -3.5, dark);
  box(2.2, 0.4, 8, x1 - 1.0, 6.3, -3.5, woodM);                                                // the mantel
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 2.6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a2a').multiplyScalar(2.2) })); fire.position.set(x1 - 2.1, 0.45, -3.5); g.add(fire);
  // beams across the ceiling
  for (let z = z0 + 3; z < z1; z += 5) box(x1 - x0, 0.9, 0.8, 0, h - 0.45, z, woodM);
  // the window: a four-light sash in a painted frame
  const fr = new THREE.MeshStandardMaterial({ color: '#efeee8', roughness: 0.6 }), wz = z1 + 0.5, ww = win.x1 - win.x0, wh = win.y1 - win.y0;
  for (const [w2, h2, x, y] of [[ww, 0.3, 0, win.y0 + 0.15], [ww, 0.3, 0, win.y1 - 0.15], [0.3, wh, win.x0 + 0.15, (win.y0 + win.y1) / 2], [0.3, wh, win.x1 - 0.15, (win.y0 + win.y1) / 2], [0.16, wh, 0, (win.y0 + win.y1) / 2], [ww, 0.16, 0, (win.y0 + win.y1) / 2]])
    box(w2, h2, 0.2, x, y, wz, fr);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({ color: '#9fb0c4', roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false }));
  glass.position.set(0, (win.y0 + win.y1) / 2, wz + 0.05); glass.userData.noAO = true; g.add(glass);
  const pane = rainPane(ww - 0.3, wh - 0.3); pane.position.set(0, (win.y0 + win.y1) / 2, wz + 0.11); g.add(pane);
  // curtains on a rail just inside
  const rail = box(ww + 4, 0.18, 0.18, 0, win.y1 + 0.9, z1 - 0.45, surf('plank', '#2c1e14'));
  const cl = curtain(ww / 2 + 1.0, wh + 1.9, { color: '#6d2424' }), cr = curtain(ww / 2 + 1.0, wh + 1.9, { color: '#6d2424' });
  cl.position.set(win.x0 - 1.8, win.y1 + 0.85, z1 - 0.55); cr.position.set(win.x1 + 1.8, win.y1 + 0.85, z1 - 0.55); cr.scale.x = -1; g.add(cl, cr);
  // furniture: a dresser with plates, a table with an oil lamp, a chair, coat pegs by the door
  box(1.4, 6.5, 6.5, x0 + 0.8, 3.25, 4.6, surf('plank', '#5e4a36'));
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), new THREE.MeshStandardMaterial({ color: ['#e9ecf2', '#d8e2ef', '#efe6d4'][i % 3], roughness: 0.35 })); p.rotation.z = Math.PI / 2; p.rotation.y = 0.08; p.position.set(x0 + 1.55, 5.4, 2.3 + i * 1.15); g.add(p); }
  const table = box(5.5, 0.3, 3.6, 6.5, 3.0, 4.0, woodM); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.3, 2.9, 0.3, 6.5 + a * 2.4, 1.45, 4.0 + b * 1.5, woodM);
  const lampG = new THREE.Group(); lampG.position.set(6.8, 3.15, 4.1); g.add(lampG);
  const glassL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf88').multiplyScalar(2.0) })); glassL.position.y = 0.9; lampG.add(glassL);
  const baseL = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 0.5, 14), new THREE.MeshStandardMaterial({ color: '#8a6a2f', metalness: 0.6, roughness: 0.4 })); baseL.position.y = 0.25; lampG.add(baseL);
  for (const z of [-0.6, 1.1, 2.6]) box(0.2, 0.2, 0.6, x0 + 0.25, 6.8, door.z1 + 0.4 + z * 0.0 + (z + 0.6) * 0.0 + z, dark);
  const keyHook = v3(x0 + 0.45, 5.2, door.z0 - 0.9);
  box(0.12, 0.12, 0.5, keyHook.x - 0.1, keyHook.y + 0.15, keyHook.z, dark);
  // outside the window: a bit of yard, the wall, a whitethorn, and the dark; the sky is the plates at infinity
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(240, 200), surf('grass', '#3a5530')); yard.rotation.x = -Math.PI / 2; yard.position.set(0, -0.1, z1 + 100); yard.receiveShadow = true; g.add(yard);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 40), new THREE.MeshStandardMaterial({ color: '#5f5a52', roughness: 0.4 })); path.rotation.x = -Math.PI / 2; path.position.set(-6, -0.05, z1 + 22); path.receiveShadow = true; g.add(path);
  for (let x = -60; x < 60; x += 6.8) { const wl = pf('low-stone-wall-8a8ea3', { x, y: -0.1, z: z1 + 34, parent: g }); wl.scale.y = PFS * 1.3; }
  return { g, pane, glass, cl, cr, lamp: lampG.position.clone().add(ROOM).add(v3(0, 0.9, 0)), fire: fire.position.clone().add(ROOM), keyHook: keyHook.add(ROOM), leaf,
    winC: v3(0, (win.y0 + win.y1) / 2, z1 + 0.6).add(ROOM) };
}

// ---- the banshee: translucent, pale, lit from inside; fades (with the dissolve below it) ----
export function ghostify(ch, o = {}) {
  const U = { op: { value: o.opacity ?? 0.8 }, glow: { value: new THREE.Color(o.glow || '#bcd2ff') }, gk: { value: o.gk ?? 0.35 }, fade: { value: 0 }, rim: { value: o.rim ?? 0.9 } };
  const mats = [];
  ch.root.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const src = m.material, n = src.clone(); n.transparent = true; n.depthWrite = true;
    n.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { gOp: U.op, gGlow: U.glow, gK: U.gk, gFade: U.fade, gRim: U.rim });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <project_vertex>', '#include <project_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float gOp, gK, gFade, gRim; uniform vec3 gGlow; varying vec3 vGW;
        float gh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 Vv = normalize(cameraPosition - vGW); float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize((viewMatrix * vec4(Vv, 0.0)).xyz))), 2.2);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(0.92, 0.97, 1.08), 0.55);
          totalEmissiveRadiance += gGlow * (gK + gRim * fr);
          float nz = gn(vGW * 1.6) * 0.65 + gn(vGW * 4.1) * 0.35;
          float keep = smoothstep(gFade * 1.25 - 0.1, gFade * 1.25 + 0.05, nz + (vGW.y - 0.0) * 0.0);
          diffuseColor.a *= gOp * keep * (0.75 + 0.25 * fr);
          totalEmissiveRadiance += gGlow * 1.5 * (1.0 - smoothstep(0.0, 0.12, abs(nz - gFade * 1.25))) * step(0.01, gFade); }`);
    };
    n.customProgramCacheKey = () => 'ghost603_' + (src.customProgramCacheKey ? src.customProgramCacheKey() : src.type) + (src.map ? 'm' : '');
    m.material = n; m.castShadow = false; mats.push(n);
  });
  return U;
}

// ---- recolour a captured avatar's baked textures: fn(r, g, b, src) -> [r, g, b] or null to keep ----
export async function recolour(c, srcRe, fn) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh || seen.has(o.material)) return; seen.add(o.material); const m = o.material;
    if (!m.map) return;
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!srcRe.test(src)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; let n = 0;
      for (let i = 0; i < a.length; i += 4) { const out = fn(a[i], a[i + 1], a[i + 2], src); if (!out) continue; a[i] = out[0]; a[i + 1] = out[1]; a[i + 2] = out[2]; n++; }
      if (!n) return; g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}

// ---- the countryside: ground, lane, walls, trees, the two cottages, far hills ----
export function country(scene) {
  const W = {};
  W.ground = groundMesh(); scene.add(W.ground);
  W.lane = laneMesh(); scene.add(W.lane);
  W.walls = walls(scene);
  W.home = cottage(); W.home.position.set(HOME.x, 0, HOME.z); scene.add(W.home);
  W.far = cottage({ s: 1.0 }); W.far.position.set(FAR.x, groundH(FAR.x, FAR.z), FAR.z); W.far.rotation.y = -0.55; scene.add(W.far);
  // trees: hedgerow ash and sycamore along the walls, a few in the fields; none on the lane
  const shapes = [treeShape({ seed: 2, h: 16, r0: 1.1, r1: 0.5, spread: 8, clumps: 10, cols: ['#0e2214', '#1d4024', '#36612e'] }),
    treeShape({ seed: 11, h: 22, r0: 1.4, r1: 0.6, spread: 10, clumps: 12, cols: ['#0d2013', '#1b3c22', '#30582b'] }),
    treeShape({ seed: 23, h: 12, r0: 0.8, r1: 0.4, spread: 7, clumps: 9, cols: ['#132a17', '#25492a', '#41693a'] })];
  const r = rng(77), list = [];
  for (let x = -180; x < 320; x += 14 + r() * 22) for (const side of [-1, 1]) {
    if (r() < 0.45) continue; const z = side * (LANE.w / 2 + 6 + r() * 5);
    if (Math.abs(x - OAK.x) < 26 && side > 0) continue; if (x > LANE.gate[0] - 14 && x < LANE.gate[1] + 14 && side < 0) continue; if (Math.abs(x - CAR.x) < 30 && side < 0 && z > -16) continue;
    list.push({ x, z, s: 0.8 + r() * 0.5, yaw: r() * 6.28, shape: Math.floor(r() * 3) });
  }
  for (let i = 0; i < 70; i++) { const x = -300 + r() * 700, z = (r() < 0.5 ? -1 : 1) * (40 + r() * 330); if (Math.hypot(x - FAR.x, z - FAR.z) < 40 || Math.hypot(x - HOME.x, z - HOME.z) < 40) continue; list.push({ x, z, s: 0.8 + r() * 0.7, yaw: r() * 6.28, shape: Math.floor(r() * 3) }); }
  // behind the cottage, a shelter belt
  for (let i = 0; i < 9; i++) list.push({ x: HOME.x - 34 + i * 8.5 + r() * 3, z: HOME.z - 22 - r() * 8, s: 0.9 + r() * 0.4, yaw: r() * 6, shape: i % 3 });
  W.trees = treeSet(scene, shapes, list);
  W.trees.groups.forEach((gr) => gr.items.forEach((t, i) => { const y = groundH(t.x, t.z); const M = new THREE.Matrix4(); gr.bark.getMatrixAt(i, M); M.elements[13] = y - 0.3; gr.bark.setMatrixAt(i, M); gr.leaves.getMatrixAt(i, M); M.elements[13] = y - 0.3; gr.leaves.setMatrixAt(i, M); }));
  W.trees.groups.forEach((gr) => { gr.bark.instanceMatrix.needsUpdate = true; gr.leaves.instanceMatrix.needsUpdate = true; });
  // gorse and bramble bushes along the walls (Polyfork berry bush, darkened by the night)
  W.bushes = new THREE.Group(); scene.add(W.bushes);
  for (let x = -120; x < 260; x += 9 + r() * 12) for (const z of [LANE.wallS - 1.6, LANE.wallN + 1.6]) { if (r() < 0.5) continue; if (z < 0 && x > LANE.gate[0] - 4 && x < LANE.gate[1] + 4) continue;
    pf('berry-bush-ee4812', { x, y: groundH(x, z) - 0.2, z, ry: r() * 6, s: 1.1 + r() * 0.8, parent: W.bushes }); }
  W.oak = fallingOak(scene);
  return W;
}
