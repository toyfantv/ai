// ep816 LITE-001 "Nine Ships Have Died on This Rock": the set kit, built in code (units: studs, S = 3.4 a metre). Nothing here
// keeps state between frames: the director (web/episodes/ep816.js) sets every value from t.
//   stormSea(o)        a camera-following storm sea: Gerstner swell + chop in the vertex shader, sky reflection, crest foam, shore
//                      foam from a top-down mask (the rock, later the walls), a lagoon that can drain (tide) inside the walls,
//                      the shadow's dark mass + wake, the beam's gold path on the water, lightning
//   rock()             the black basalt rock (the creature's brow): a plateau at PLAT_Y, cliffs, a skirt below the sea; rockY(x, z)
//   tower()            the granite tower, instanced blocks course by course (.set(courses)), with a dark core
//   ruins(n)           the ten broken foundations round the plateau
//   lantern(lensObj)   the gallery, the iron lantern room (diamond panes), the red cap; the Fresnel lens inside; .lamp
//   beams()            two opposite volumetric cones (gold) for the rotating light: .set(t, yaw, k)
//   fortress()         the U of sea walls (instanced-texture segments), bastions with pointed caps, the gatehouse + twin gates:
//                      .set({ walls, bastions, gate, open })
//   masts(n)           old wreck masts leaning in the fog; seabed(); eye(); derrick(); jetty(); sprayField(n)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp, smooth } from './core.js';

export const S = 3.4;
export const PLAT_Y = 60;          // the plateau's top (studs above the sea)
export const TOWER = { courses: 40, h: 3.0, r0: 16, r1: 11, wall: 3.2 };
export const TOP_Y = PLAT_Y + TOWER.courses * TOWER.h;      // the tower's top (the gallery deck)
export const WALL = { cz: 140, rx: 560, rz: 640, a0: -163, a1: 163, h: 42, th: 26 };   // the U: an ellipse, open at +z

const hash = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export const rnd = hash;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
export { std };
function canvasTex(w, h, draw, rep = [1, 1]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
// value noise (2D / 3D) for geometry
function n2(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
  const h = (a, b) => hash(a * 157.1 + b * 311.7); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), w); }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * n2(x * f + k * 17.3, y * f - k * 9.1); a *= 0.5; f *= 2.03; } return s; }

// ---------------------------------------------------------------------------------------------------------- textures
export function stoneTex(base = '#7c7a74', spread = 26, seed = 1) {
  return canvasTex(512, 512, (g, w, h) => {
    const c = new THREE.Color(base); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const x = hash(i * 1.3 + seed) * w, y = hash(i * 2.7 + seed * 3) * h, k = (hash(i * 5.1 + seed) - 0.5) * spread;
      g.fillStyle = `rgb(${clamp(c.r * 255 + k, 0, 255)},${clamp(c.g * 255 + k, 0, 255)},${clamp(c.b * 255 + k * 0.9, 0, 255)})`; g.fillRect(x, y, 1 + hash(i) * 2, 1 + hash(i + 7) * 2); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(30,32,30,${0.05 + hash(i * 3.3) * 0.08})`; g.beginPath(); g.arc(hash(i * 7.7) * w, hash(i * 9.1) * h, 6 + hash(i) * 30, 0, 7); g.fill(); }
  });
}
// a wall texture: courses of dressed granite blocks (rows of 4 per tile), mortar lines, weathering streaks
export function wallTex(base = '#83807a') {
  return canvasTex(1024, 512, (g, w, h) => {
    const c = new THREE.Color(base); g.fillStyle = '#3e3d3a'; g.fillRect(0, 0, w, h);
    const rows = 4, rh = h / rows;
    for (let r = 0; r < rows; r++) { const off = (r % 2) * 0.5, nb = 5;
      for (let b = -1; b < nb; b++) { const x0 = (b + off) / nb * w + 3, x1 = (b + 1 + off) / nb * w - 3, k = (hash(r * 13 + b * 7) - 0.5) * 38;
        g.fillStyle = `rgb(${clamp(c.r * 255 + k, 0, 255)},${clamp(c.g * 255 + k, 0, 255)},${clamp(c.b * 255 + k, 0, 255)})`; g.fillRect(x0, r * rh + 3, x1 - x0, rh - 6);
        for (let i = 0; i < 900; i++) { const x = x0 + hash(i * 1.1 + r * 99 + b) * (x1 - x0), y = r * rh + 3 + hash(i * 2.3 + b * 13 + r) * (rh - 6), q = (hash(i * 3.7 + b) - 0.5) * 40;
          g.fillStyle = `rgba(${q > 0 ? 255 : 0},${q > 0 ? 255 : 0},${q > 0 ? 255 : 0},${Math.abs(q) / 260})`; g.fillRect(x, y, 2, 2); } } }
    for (let i = 0; i < 40; i++) { const x = hash(i * 5.5) * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(20,24,20,0)'); gr.addColorStop(1, `rgba(20,26,20,${0.15 + hash(i) * 0.2})`); g.fillStyle = gr; g.fillRect(x, h * hash(i * 2.2) * 0.5, 4 + hash(i * 3) * 10, h); }
  });
}

// ---------------------------------------------------------------------------------------------------------- the storm sea
// mask: a top-down canvas (±HALF studs) of the rock (and later the walls) for the shore foam and the lagoon
export const MASK_HALF = 1700;
export function shoreMask(drawWalls) {
  const N = 1024, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const g = cv.getContext('2d');
  const P = (x, z) => [(x / MASK_HALF * 0.5 + 0.5) * N, (z / MASK_HALF * 0.5 + 0.5) * N];
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  // red: shore (blurred solids); green: the lagoon inside the walls
  g.filter = 'blur(7px)'; g.fillStyle = '#f00'; g.beginPath();
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = rockR(a, -2); const [x, y] = P(Math.cos(a) * r, Math.sin(a) * r); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.fill();
  if (drawWalls) {
    g.strokeStyle = '#f00'; g.lineWidth = WALL.th / MASK_HALF * 0.5 * N * 1.6; g.beginPath();
    wallPath(160).forEach((p, i) => { const [x, y] = P(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    g.filter = 'blur(3px)'; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#0f0'; g.beginPath();
    wallPath(160).forEach((p, i) => { const [x, y] = P(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; return t;
}
export function stormSea({ size = 9000, seg = 360 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const u = {
    uT: { value: 0 }, uCam: { value: v3() }, uAmp: { value: 1 }, uLevel: { value: 0 }, uLagoon: { value: 0 }, uWalls: { value: 0 },
    uMaskA: { value: null }, uMaskB: { value: null }, uHalf: { value: MASK_HALF },
    uDeep: { value: new THREE.Color('#06141b') }, uMid: { value: new THREE.Color('#123a44') }, uFoam: { value: new THREE.Color('#d8e2e6') },
    uSkyTop: { value: new THREE.Color('#29343c') }, uSkyHor: { value: new THREE.Color('#56636a') }, uSun: { value: v3(0.3, 0.6, -0.7) }, uSunC: { value: new THREE.Color('#8a98a8') },
    uFogC: { value: new THREE.Color('#2c363c') }, uFog: { value: new THREE.Vector2(600, 5200) },
    uShadow: { value: new THREE.Vector4(0, 0, 0, 0) }, uShadowDir: { value: new THREE.Vector2(1, 0) }, uShadowLen: { value: 120 },
    uBeamO: { value: v3(0, 200, 0) }, uBeamYaw: { value: 0 }, uBeamI: { value: 0 }, uBeamC: { value: new THREE.Color('#ffcf86') }, uFlash: { value: 0 },
    uWake: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const m = new THREE.ShaderMaterial({ uniforms: u, fog: false, transparent: false,
    vertexShader: `uniform float uT, uAmp, uLevel, uLagoon, uHalf; uniform vec3 uCam; uniform sampler2D uMaskB; varying vec3 vP; varying float vH; varying vec3 vN;
      vec3 gw(vec2 p, vec2 d, float L, float A, float sp, inout vec3 nT, inout vec3 nB){
        float k = 6.2831 / L, c = sqrt(9.8 * 3.4 / k) * sp, f = k * (dot(d, p) - c * uT), Q = 0.55;
        float s = sin(f), co = cos(f);
        nT += vec3(-Q * d.x * d.x * A * k * s, d.x * A * k * co, -Q * d.x * d.y * A * k * s);
        nB += vec3(-Q * d.x * d.y * A * k * s, d.y * A * k * co, -Q * d.y * d.y * A * k * s);
        return vec3(Q * A * d.x * co, A * s, Q * A * d.y * co); }
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0); vec2 p = w.xz;
        float dist = length(p - uCam.xz); float fade = 1.0 - smoothstep(1800.0, 5200.0, dist);
        vec2 mu = p / uHalf * 0.5 + 0.5; float lag = (mu.x > 0.0 && mu.x < 1.0 && mu.y > 0.0 && mu.y < 1.0) ? texture2D(uMaskB, mu).g : 0.0;
        float calm = 1.0 - 0.75 * lag * uLagoon;
        vec3 nT = vec3(1.0, 0.0, 0.0), nB = vec3(0.0, 0.0, 1.0), o = vec3(0.0);
        float A = uAmp * fade * calm;
        o += gw(p, normalize(vec2(1.0, 0.35)), 420.0, 9.0 * A, 1.0, nT, nB);
        o += gw(p, normalize(vec2(0.8, -0.6)), 260.0, 5.5 * A, 1.0, nT, nB);
        o += gw(p, normalize(vec2(0.3, 1.0)), 150.0, 3.2 * A, 1.1, nT, nB);
        o += gw(p, normalize(vec2(-0.6, 0.8)), 90.0, 1.8 * A, 1.2, nT, nB);
        o += gw(p, normalize(vec2(1.0, -0.2)), 47.0, 0.9 * A, 1.3, nT, nB);
        w.xyz += o; w.y += uLevel * lag;
        vH = o.y / max(0.001, 19.0 * uAmp); vP = w.xyz; vN = normalize(cross(nB, nT));
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec3 vP; varying float vH; varying vec3 vN;
      uniform float uT, uLagoon, uWalls, uHalf, uBeamYaw, uBeamI, uFlash, uShadowLen, uLevel; uniform sampler2D uMaskA, uMaskB;
      uniform vec3 uDeep, uMid, uFoam, uSkyTop, uSkyHor, uSun, uSunC, uFogC, uBeamO, uBeamC; uniform vec2 uFog, uShadowDir; uniform vec4 uShadow, uWake;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.1 + 3.7) * 0.25 + vn(p * 4.3 - 1.3) * 0.125; }
      void main(){
        vec2 p = vP.xz; float dist = length(cameraPosition - vP);
        // fine chop on the normal
        float e = 0.8 + dist * 0.003;
        float c0 = fb(p * 0.08 + vec2(uT * 0.5, uT * 0.3)), cx = fb((p + vec2(e, 0.0)) * 0.08 + vec2(uT * 0.5, uT * 0.3)), cz = fb((p + vec2(0.0, e)) * 0.08 + vec2(uT * 0.5, uT * 0.3));
        float ca = 3.0 * (1.0 - smoothstep(200.0, 2200.0, dist));
        vec3 n = normalize(vN + vec3((c0 - cx) / e * ca, 0.0, (c0 - cz) / e * ca));
        vec3 V = normalize(cameraPosition - vP);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 R = reflect(-V, n);
        vec3 sky = mix(uSkyHor, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.6));
        float sss = clamp(vH * 0.8 + 0.3, 0.0, 1.0);
        vec3 body = mix(uDeep, uMid, sss * 0.7);
        vec3 c = mix(body, sky, fres * 0.85);
        float sd = max(dot(R, normalize(uSun)), 0.0); c += uSunC * (pow(sd, 300.0) * 2.0 + pow(sd, 20.0) * 0.12);
        // foam: crests, the shore mask, the wake
        vec2 mu = p / uHalf * 0.5 + 0.5; float inM = step(0.0, mu.x) * step(mu.x, 1.0) * step(0.0, mu.y) * step(mu.y, 1.0);
        float sa = inM * texture2D(uMaskA, mu).r, sb = inM * texture2D(uMaskB, mu).r, lag = inM * texture2D(uMaskB, mu).g;
        float shore = mix(sa, max(sa, sb), uWalls);
        float fn = fb(p * 0.05 + vec2(uT * 0.2, -uT * 0.15)) * 0.6 + fb(p * 0.21 - uT * 0.4) * 0.4;
        float streak = smoothstep(0.45, 0.8, fb(vec2(p.x * 0.09 + p.y * 0.03, p.y * 0.02) + uT * 0.15));
        float crest = smoothstep(0.72, 1.05, vH + fn * 0.35) * (0.35 + 0.65 * streak) * 0.75 * (1.0 - smoothstep(1500.0, 4500.0, dist));
        float band = shore * (0.6 + 0.4 * sin(uT * 2.2 - shore * 9.0 + fn * 6.0));
        float foam = max(crest * 0.85, smoothstep(0.12, 0.6, band) * smoothstep(0.25, 0.75, fn + shore * 0.5));
        foam *= 1.0 - 0.6 * lag * uLagoon;
        // the shadow: a dark oval mass under the surface + its wake
        if (uShadow.w > 0.0) { vec2 d = p - uShadow.xy; vec2 ax = uShadowDir; float along = dot(d, ax), side = d.x * ax.y - d.y * ax.x;
          float body2 = exp(-pow(along / uShadowLen, 2.0) - pow(side / (uShadowLen * 0.34), 2.0));
          c = mix(c, c * 0.25, body2 * uShadow.w * 0.85);
          float wk = smoothstep(0.0, -uShadowLen * 0.6, along) * exp(along / (uShadowLen * 5.0)) * exp(-pow(abs(side) - uShadowLen * 0.3 - (-along) * 0.15, 2.0) / (60.0 + (-along) * 0.5));
          foam = max(foam, 0.25 * wk * uShadow.w * smoothstep(0.3, 0.7, fn + 0.2)); }
        if (uWake.w > 0.0) { float r = length(p - uWake.xy); foam = max(foam, uWake.w * exp(-pow((r - uWake.z) / 18.0, 2.0)) * smoothstep(0.2, 0.6, fn + 0.25)); }
        c = mix(c, uFoam * (0.55 + 0.45 * max(n.y, 0.0)), clamp(foam, 0.0, 1.0));
        // the beam's path on the water: a gold glitter inside the beam's yaw
        if (uBeamI > 0.0) { vec2 bd = p - uBeamO.xz; float r = length(bd); float a = atan(bd.x, bd.y);
          float da = min(abs(mod(a - uBeamYaw + 3.14159, 6.28318) - 3.14159), abs(mod(a - uBeamYaw, 6.28318) - 3.14159));
          float cone = exp(-pow(da / (0.055 + 2.0 / max(r, 1.0)), 2.0)) * smoothstep(60.0, 260.0, r) * exp(-r / 2600.0);
          float gl = 0.35 + 0.65 * pow(max(dot(reflect(-V, n), normalize(uBeamO - vP)), 0.0), 8.0);
          c += uBeamC * cone * gl * uBeamI * 1.6; }
        c += vec3(0.55, 0.62, 0.8) * uFlash * (0.2 + fres);
        float f = smoothstep(uFog.x, uFog.y, dist); c = mix(c, uFogC, f);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noAO = true;
  mesh.U = u;
  mesh.follow = (cam) => { const st = size / seg; mesh.position.set(Math.round(cam.position.x / st) * st, 0, Math.round(cam.position.z / st) * st); u.uCam.value.copy(cam.position); };
  return mesh;
}
// the swell's height at a point (the same waves as the shader, CPU side): for floating things
export function seaY(x, z, t, amp = 1) {
  let y = 0;
  const W = [[1, 0.35, 420, 9, 1], [0.8, -0.6, 260, 5.5, 1], [0.3, 1, 150, 3.2, 1.1], [-0.6, 0.8, 90, 1.8, 1.2], [1, -0.2, 47, 0.9, 1.3]];
  for (const [dx, dz, L, A, sp] of W) { const l = Math.hypot(dx, dz), k = 6.2831 / L, c = Math.sqrt(9.8 * 3.4 / k) * sp; y += A * amp * Math.sin(k * ((dx * x + dz * z) / l - c * t)); }
  return y;
}

// ---------------------------------------------------------------------------------------------------------- the rock
// rockR(a, y): the rock's radius at angle a and height y (a cliff stepping out toward the sea)
export function rockR(a, y) {
  const lump = 1 + 0.12 * Math.sin(a * 3 + 0.7) + 0.07 * Math.sin(a * 5 + 2.1) + 0.04 * Math.sin(a * 9 + 1.3);
  const yy = clamp((PLAT_Y - y) / (PLAT_Y + 120), 0, 1);
  return (95 + 150 * Math.pow(yy, 0.55) + 60 * yy * yy) * lump;
}
export function rockY(x, z) { return PLAT_Y + 1.6 * (fbm(x * 0.03, z * 0.03, 3) - 0.5); }
export function rock() {
  const NA = 160, NR = 70, pos = [], col = [], idx = [];
  const C = new THREE.Color(), dark = new THREE.Color('#1c1d1f'), moss = new THREE.Color('#3d443a'), wet = new THREE.Color('#0d0f11'), top = new THREE.Color('#4a4b47');
  for (let j = 0; j <= NR; j++) {
    const s = j / NR;
    for (let i = 0; i <= NA; i++) {
      const a = i / NA * Math.PI * 2;
      let x, y, z;
      if (s < 0.3) { const r = s / 0.3 * 95 * (1 + 0.12 * Math.sin(a * 3 + 0.7) + 0.07 * Math.sin(a * 5 + 2.1) + 0.04 * Math.sin(a * 9 + 1.3)); x = Math.cos(a) * r; z = Math.sin(a) * r; y = rockY(x, z) - 0.4 - (s > 0.27 ? (s - 0.27) * 80 : 0); }
      else { const k = (s - 0.3) / 0.7; y = PLAT_Y - 1 - k * (PLAT_Y + 120) - 6 * Math.sin(k * 19 + a * 2) * (1 - k);
        const r = rockR(a, y) + 26 * (fbm(a * 4, y * 0.04, 4) - 0.5) + 12 * (fbm(a * 14, y * 0.12, 3) - 0.5) + 5 * (fbm(a * 40, y * 0.35, 3) - 0.5); x = Math.cos(a) * r; z = Math.sin(a) * r; }
      pos.push(x, y, z);
      const n = fbm(x * 0.05, z * 0.05 + y * 0.05, 3);
      if (s < 0.3) C.copy(top).lerp(moss, smooth(0.45, 0.7, n)); else C.copy(dark).lerp(top, n * 0.5);
      if (y < 14) C.lerp(wet, smooth(14, -4, y) * 0.8);
      col.push(C.r, C.g, C.b);
    }
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  // a world-projected stone grain (triplanar-ish via the uv of x / y) for the bump
  const uv = []; for (let k = 0; k < pos.length; k += 3) uv.push((pos[k] + pos[k + 2]) * 0.07, pos[k + 1] * 0.07); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const tex = stoneTex('#8a8a86', 60, 4);
  const mat = std('#ffffff', { vertexColors: true, roughness: 0.58, map: tex, bumpMap: tex, bumpScale: 3.2 });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------------------------------------------------- the tower
export function tower() {
  const g = new THREE.Group(); const list = [];
  for (let c = 0; c < TOWER.courses; c++) {
    const k = c / (TOWER.courses - 1), r = lerp(TOWER.r0, TOWER.r1, Math.pow(k, 1.15)) + (c < 3 ? 1.2 : 0), n = Math.max(12, Math.round(2 * Math.PI * r / 4.4));
    for (let b = 0; b < n; b++) { const a = (b + (c % 2) * 0.5) / n * Math.PI * 2; list.push({ c, a, r, len: 2 * Math.PI * r / n - 0.25, y: PLAT_Y + c * TOWER.h + TOWER.h / 2 }); }
  }
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.08);
  const tex = stoneTex('#b9b4aa', 30, 2);
  const im = new THREE.InstancedMesh(geo, std('#ffffff', { roughness: 0.82, map: tex, bumpMap: tex, bumpScale: 0.4 }), list.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color();
  list.forEach((e, i) => {
    Q.setFromAxisAngle(v3(0, 1, 0), -e.a + Math.PI / 2);
    M.compose(v3(Math.cos(e.a) * (e.r - TOWER.wall / 2), e.y, Math.sin(e.a) * (e.r - TOWER.wall / 2)), Q, v3(e.len, TOWER.h - 0.22, TOWER.wall));
    im.setMatrixAt(i, M); const q = hash(i * 3.3); C.setRGB(0.78 + q * 0.2, 0.76 + q * 0.2, 0.72 + q * 0.2); if (hash(i * 7.1) > 0.93) C.multiplyScalar(0.8); im.setColorAt(i, C);
  });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const start = []; let p = 0; for (let c = 0; c <= TOWER.courses; c++) { start.push(p); while (p < list.length && list[p].c === c) p++; }
  // the dark core (so the gaps between blocks never see through) and a mortar sleeve
  const coreH = TOWER.courses * TOWER.h;
  const cg = new THREE.CylinderGeometry(TOWER.r1 - TOWER.wall + 0.6, TOWER.r0 - TOWER.wall + 0.6, coreH, 40, 1, false); cg.translate(0, coreH / 2, 0);
  const ct = stoneTex('#8f8a80', 34, 6); ct.repeat.set(3, 3); const core = new THREE.Mesh(cg, std('#ffffff', { roughness: 0.95, map: ct })); core.position.y = PLAT_Y; g.add(core);
  // slit windows (dark insets) every eight courses
  const wins = [];
  for (let c = 6; c < TOWER.courses - 2; c += 8) { const k = c / (TOWER.courses - 1), r = lerp(TOWER.r0, TOWER.r1, Math.pow(k, 1.15)), a = 0.5 + c * 0.4;
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5, 1.2), std('#0c0b0a', { emissive: '#ffb35a', emissiveIntensity: 0 })); w.position.set(Math.cos(a) * (r - 0.2), PLAT_Y + c * TOWER.h + 2.5, Math.sin(a) * (r - 0.2)); w.lookAt(0, w.position.y, 0); w.userData.c = c; g.add(w); wins.push(w); }
  g.im = im; g.list = list;
  g.set = (courses) => {
    const n = clamp(courses, 0, TOWER.courses), c = Math.floor(n), f = n - c;
    const cnt = c >= TOWER.courses ? list.length : start[c] + Math.floor(f * (start[c + 1] - start[c]));
    im.count = cnt; im.visible = cnt > 0;
    const top = Math.max(0.01, n * TOWER.h); core.scale.y = top / coreH; core.visible = n > 0.3;
    wins.forEach((w) => { w.visible = n > w.userData.c + 2; });
  };
  g.wins = wins;
  g.topAt = (n) => PLAT_Y + n * TOWER.h;
  g.radiusAt = (c) => lerp(TOWER.r0, TOWER.r1, Math.pow(clamp(c / (TOWER.courses - 1)), 1.15));
  return g;
}
// one loose block (the keeper's, the derrick's)
export function block() { const tex = stoneTex('#b9b4aa', 30, 5); const m = new THREE.Mesh(new RoundedBoxGeometry(4.2, 2.8, 3.2, 2, 0.1), std('#d2cdc2', { map: tex, roughness: 0.85 })); m.castShadow = true; return m; }

// the ten broken foundations: low ragged rings of old blocks round the plateau (planted for "eleven keepers")
export function ruins(n = 10) {
  const g = new THREE.Group(); const tex = stoneTex('#6d6a63', 40, 9);
  const mat = std('#ffffff', { map: tex, roughness: 0.95 }), geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.1);
  const list = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3 + (hash(i) - 0.5) * 0.3, R = 62 + hash(i * 3) * 14, cx = Math.cos(a) * R, cz = Math.sin(a) * R, r = 7 + hash(i * 5) * 3;
    const nb = 12;
    for (let b = 0; b < nb; b++) { const aa = b / nb * Math.PI * 2; const hgt = Math.floor(1 + 3 * fbm(i * 3 + b * 0.4, i)); if (hash(i * 31 + b) < 0.18) continue;
      for (let h = 0; h < hgt; h++) list.push({ x: cx + Math.cos(aa) * r, z: cz + Math.sin(aa) * r, y: h, a: aa, len: 2 * Math.PI * r / nb - 0.35, tilt: (hash(i + b + h) - 0.5) * 0.25 }); } }
  const im = new THREE.InstancedMesh(geo, mat, list.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
  list.forEach((e, k) => { E.set(e.tilt, -e.a + Math.PI / 2, e.tilt * 0.5); Q.setFromEuler(E); M.compose(v3(e.x, rockY(e.x, e.z) + 1.3 + e.y * 2.6, e.z), Q, v3(e.len, 2.5, 2.8)); im.setMatrixAt(k, M); const q = hash(k * 1.7); C.setRGB(0.6 + q * 0.25, 0.6 + q * 0.25, 0.57 + q * 0.25); im.setColorAt(k, C); });
  im.castShadow = true; im.receiveShadow = true; g.add(im); return g;
}

// ---------------------------------------------------------------------------------------------------------- the lantern room
export const LANT = { gal: 19, r: 12.5, h: 22, floor: 2.0 };
export function lantern() {
  const g = new THREE.Group();
  const iron = std('#1d1f22', { roughness: 0.45, metalness: 0.7 }), red = std('#7a2119', { roughness: 0.5, metalness: 0.3 }), brass = std('#b58a3a', { roughness: 0.35, metalness: 0.9 });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(LANT.gal, LANT.gal - 1.5, 1.4, 48), std('#4b4a46', { roughness: 0.9 })); deck.position.y = 0.7; deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
  // corbels under the gallery
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const c = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 5), std('#8a867e')); c.position.set(Math.cos(a) * (LANT.gal - 4), -1.3, Math.sin(a) * (LANT.gal - 4)); c.lookAt(0, -1.3, 0); c.rotateX(-0.5); g.add(c); }
  // the railing
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4, 6), iron); p.position.set(Math.cos(a) * (LANT.gal - 0.6), 3.4, Math.sin(a) * (LANT.gal - 0.6)); g.add(p); }
  for (const y of [5.3, 3.4]) { const t = new THREE.Mesh(new THREE.TorusGeometry(LANT.gal - 0.6, 0.2, 6, 72), iron); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
  // the lantern: a low wall, mullions, diamond panes, the cap
  const base = new THREE.Mesh(new THREE.CylinderGeometry(LANT.r, LANT.r, LANT.floor + 2, 16, 1, true), iron); base.position.y = 1.4 + (LANT.floor + 2) / 2; base.material.side = THREE.DoubleSide; g.add(base);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(LANT.r, 32), std('#2c2b29', { roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 1.45 + LANT.floor; fl.receiveShadow = true; g.add(fl);
  const y0 = 1.4 + LANT.floor + 2;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const mm = new THREE.Mesh(new THREE.BoxGeometry(0.35, LANT.h, 0.5), iron); mm.position.set(Math.cos(a) * LANT.r, y0 + LANT.h / 2, Math.sin(a) * LANT.r); mm.lookAt(0, mm.position.y, 0); g.add(mm); }
  const lattice = canvasTex(256, 256, (cx, w, h) => { cx.clearRect(0, 0, w, h); cx.strokeStyle = 'rgba(20,22,24,1)'; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(w, h); cx.moveTo(w, 0); cx.lineTo(0, h); cx.stroke(); }, [16, 4]);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(LANT.r - 0.1, LANT.r - 0.1, LANT.h, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#9fb6c0', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = y0 + LANT.h / 2; g.add(glass);
  const lat = new THREE.Mesh(new THREE.CylinderGeometry(LANT.r - 0.05, LANT.r - 0.05, LANT.h, 16, 1, true), new THREE.MeshStandardMaterial({ map: lattice, alphaTest: 0.5, color: '#1b1c1e', roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide })); lat.position.copy(glass.position); g.add(lat);
  for (const y of [y0, y0 + LANT.h]) { const t = new THREE.Mesh(new THREE.TorusGeometry(LANT.r, 0.45, 6, 48), iron); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
  const capG = new THREE.SphereGeometry(LANT.r + 1.4, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); capG.scale(1, 0.72, 1);
  const cap = new THREE.Mesh(capG, red); cap.position.y = y0 + LANT.h; cap.castShadow = true; g.add(cap);
  const vent = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), red); vent.position.y = y0 + LANT.h + (LANT.r + 1.4) * 0.72 + 0.8; g.add(vent);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 6), brass); rod.position.y = vent.position.y + 4.5; g.add(rod);
  // the lamp: a hot core + a point light (the director sets them)
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.6, 2.6), toneMapped: false }));
  lamp.position.y = y0 + 8.5; g.add(lamp);
  const pl = new THREE.PointLight('#ffc77a', 0, 120, 1.2); pl.position.copy(lamp.position); g.add(pl);
  g.lamp = lamp; g.light = pl; g.y0 = y0; g.glass = glass; g.cap = cap; g.lensY = y0 + 0.3;
  g.traverse((o) => { if (o.isMesh && o !== glass) { o.castShadow = o.castShadow || false; o.receiveShadow = true; } });
  return g;
}

// ---------------------------------------------------------------------------------------------------------- the beam
export function beams() {
  const g = new THREE.Group(); const L = 3200;
  const mk = (rad, I) => {
    const geo = new THREE.CylinderGeometry(rad, 3.2, L, 40, 24, true); geo.translate(0, L / 2, 0); geo.rotateX(Math.PI / 2);   // apex at the origin, along +z
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uI: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color('#ffd49a') }, uL: { value: L } },
      vertexShader: `varying vec3 vW; varying vec3 vN; varying float vZ; void main(){ vZ = position.z; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uI, uT, uL; uniform vec3 uC; varying vec3 vW; varying vec3 vN; varying float vZ;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec3 V = normalize(cameraPosition - vW); float edge = pow(abs(dot(normalize(vN), V)), 1.6);
          float z = vZ / uL; float fall = exp(-z * 2.6) * smoothstep(0.0, 0.01, z);
          float dust = 0.6 + 0.4 * vn(vec2(vW.x * 0.02 + vW.z * 0.02, vW.y * 0.03 - uT * 0.6)) * vn(vec2(vZ * 0.01 - uT * 0.3, vW.y * 0.05));
          float a = uI * edge * fall * dust; if (!(a > 0.0)) a = 0.0;
          gl_FragColor = vec4(uC * a, 1.0); }` });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.noAO = true; mesh.I = I; return mesh;
  };
  const cones = [];
  for (const side of [0, 1]) { const arm = new THREE.Group(); arm.rotation.y = side * Math.PI; g.add(arm);
    const outer = mk(150, 0.16), inner = mk(60, 0.32); arm.add(outer); arm.add(inner); cones.push(outer, inner); }
  // a glare sprite at the lens
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(0.2, 'rgba(255,200,130,0.55)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  glow.scale.setScalar(60); g.add(glow);
  g.cones = cones; g.glow = glow;
  g.set = (t, yaw, k) => { g.rotation.y = yaw; g.visible = k > 0.001; cones.forEach((c) => { c.material.uniforms.uI.value = c.I * k; c.material.uniforms.uT.value = t; }); glow.material.opacity = Math.min(1, k); };
  return g;
}

// ---------------------------------------------------------------------------------------------------------- the fortress
export function wallPath(n = 120) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = THREE.MathUtils.degToRad(lerp(WALL.a0, WALL.a1, i / n)); out.push(v3(Math.sin(a) * WALL.rx, 0, WALL.cz - Math.cos(a) * WALL.rz)); }
  return out;
}
export function fortress() {
  const g = new THREE.Group(); const P = wallPath(140), N = P.length - 1;
  const tex = wallTex('#8d8a83'); const mats = [];
  const segs = [], mer = [];
  const merGeo = new THREE.BoxGeometry(5, 5, WALL.th * 0.28), merMat = std('#8a867e', { map: stoneTex('#8a867e', 30, 11), roughness: 0.9 });
  for (let i = 0; i < N; i++) {
    const a = P[i], b = P[i + 1], len = a.distanceTo(b) + 0.8, mid = a.clone().add(b).multiplyScalar(0.5), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(len / 60, (WALL.h + 90) / 32); const mt = std('#ffffff', { map: t, roughness: 0.85, bumpMap: t, bumpScale: 0.8 }); mats.push(mt);
    const geo = new THREE.BoxGeometry(WALL.th, WALL.h + 90, len); geo.translate(0, (WALL.h + 90) / 2 - 90, 0);
    const m = new THREE.Mesh(geo, mt); m.position.copy(mid); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; m.userData.k = i / N; g.add(m); segs.push(m);
    // merlons on both edges
    for (let s = -1; s <= 1; s += 2) for (let q = 0; q < Math.floor(len / 9); q++) { const mm = new THREE.Mesh(merGeo, merMat); mm.position.set(s * (WALL.th / 2 - 1.8), WALL.h + 2.5, -len / 2 + 4.5 + q * 9); m.add(mm); }
  }
  // bastions: round towers with a pointed slate cap (the teeth), irregular spacing
  const BK = [0.05, 0.13, 0.2, 0.29, 0.37, 0.46, 0.55, 0.63, 0.71, 0.8, 0.88, 0.95];
  const bast = BK.map((k, j) => {
    const i = Math.round(k * N), p = P[i], r = 22 + hash(j) * 6, h = WALL.h + 18 + hash(j * 3) * 10;
    const bg = new THREE.Group(); bg.position.copy(p); bg.userData.k = k;
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(2 * Math.PI * r / 60, (h + 90) / 32);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, h + 90, 32), std('#ffffff', { map: t, roughness: 0.85 })); body.position.y = (h + 90) / 2 - 90; body.castShadow = true; body.receiveShadow = true; bg.add(body);
    const capH = 30 + hash(j * 7) * 14;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r + 3, capH, 24), std('#2e3237', { roughness: 0.55, metalness: 0.2 })); cap.position.y = h + capH / 2; cap.rotation.z = (hash(j * 5) - 0.5) * 0.12; cap.castShadow = true; bg.add(cap);
    for (let q = 0; q < 3; q++) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5, 1), std('#0b0a09', { emissive: '#ffb35a', emissiveIntensity: 0 })); const aa = q * 0.6 - 0.6 + Math.atan2(-p.x, -(p.z - WALL.cz)) + Math.PI; w.position.set(Math.sin(aa) * (r + 0.3), h - 12, Math.cos(aa) * (r + 0.3)); w.lookAt(bg.position.x * 0 + 0, w.position.y, 0); bg.add(w); }
    g.add(bg); bg.h = h; bg.capH = capH; return bg;
  });
  // the gatehouse: two big towers at the U's open ends, an arch, the twin gates
  const gA = P[N], gB = P[0], gMid = gA.clone().add(gB).multiplyScalar(0.5), gw = gA.distanceTo(gB);
  const gate = new THREE.Group(); g.add(gate);
  const gyaw = Math.atan2(gA.x - gB.x, gA.z - gB.z);
  for (const p of [gA, gB]) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(4, 5); const tw = new THREE.Mesh(new THREE.CylinderGeometry(34, 38, 190, 36), std('#ffffff', { map: t, roughness: 0.85 })); tw.position.set(p.x, 95 - 90, p.z); tw.castShadow = true; gate.add(tw);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(38, 46, 28), std('#2e3237', { roughness: 0.55 })); cap.position.set(p.x, 100 + 23, p.z); cap.castShadow = true; gate.add(cap); }
  { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(gw / 60, 1); const arch = new THREE.Mesh(new THREE.BoxGeometry(gw - 50, 26, 30), std('#ffffff', { map: t, roughness: 0.85 })); arch.position.set(gMid.x, 78, gMid.z); arch.rotation.y = gyaw + Math.PI / 2; arch.castShadow = true; gate.add(arch); }
  const wood = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#3a2a1c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(${20 + hash(i) * 30},${14 + hash(i) * 20},8,0.6)`; c.fillRect(i * 32, 0, 3, h); } for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(0,0,0,${hash(i) * 0.15})`; c.fillRect(hash(i * 2.1) * w, hash(i * 3.3) * h, 1, 6 + hash(i) * 20); } });
  const doors = [];
  const dw = (gw - 68) / 2, dh = 64, strap = std('#16181a', { roughness: 0.4, metalness: 0.8 });
  for (const s of [-1, 1]) {   // hinged at each tower; s = which side
    const hinge = new THREE.Group(); const hp = gMid.clone().add(v3(Math.sin(gyaw) * s * (gw / 2 - 34), 0, Math.cos(gyaw) * s * (gw / 2 - 34))); hinge.position.set(hp.x, -20, hp.z); hinge.rotation.y = gyaw + (s > 0 ? Math.PI : 0); gate.add(hinge);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(dw, dh + 20, 5), std('#ffffff', { map: wood, roughness: 0.8 })); leaf.position.set(dw / 2, (dh + 20) / 2, 0); leaf.castShadow = true; hinge.add(leaf);
    for (let q = 0; q < 6; q++) { const st = new THREE.Mesh(new THREE.BoxGeometry(dw, 2.2, 6), strap); st.position.set(dw / 2, 6 + q * 14, 0); hinge.add(st); }
    hinge.s = s; doors.push(hinge);
  }
  g.segs = segs; g.bast = bast; g.gate = gate; g.doors = doors; g.gMid = gMid; g.gyaw = gyaw; g.gw = gw; g.path = P;
  g.set = ({ walls = 1, bastions = 1, gateK = 1, open = 0 } = {}) => {
    g.visible = walls > 0.001;
    segs.forEach((m) => { const k = clamp((walls - m.userData.k * 0.85) / 0.15); m.visible = k > 0.001; m.position.y = -(1 - k) * (WALL.h + 92); });
    bast.forEach((b) => { const k = clamp((bastions - b.userData.k * 0.8) / 0.2); b.visible = k > 0.001; b.position.y = -(1 - k) * (b.h + b.capH + 92); });
    gate.visible = gateK > 0.001; gate.position.y = -(1 - clamp(gateK)) * 230;
    doors.forEach((d) => { d.rotation.y = g.gyaw + (d.s > 0 ? Math.PI : 0) + d.s * open * 1.35; });
  };
  return g;
}

// ---------------------------------------------------------------------------------------------------------- wrecks, seabed, eye
export function masts(n = 9) {
  const g = new THREE.Group(); const wood = std('#1d1915', { roughness: 0.95 }), rope = new THREE.LineBasicMaterial({ color: '#1a1714' });
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.25 + hash(i) * 0.4, R = 380 + hash(i * 5) * 420, m = new THREE.Group();
    const H = 70 + hash(i * 7) * 50;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, H, 8), wood); mast.position.y = H / 2 - 20; m.add(mast);
    for (let y = 0; y < 2; y++) { const yd = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30 - y * 8, 6), wood); yd.rotation.z = Math.PI / 2 + (hash(i * 9 + y) - 0.5) * 0.6; yd.position.y = H * (0.45 + y * 0.3) - 20; m.add(yd); }
    const pts = [v3(0, H - 22, 0), v3(18 * (hash(i) - 0.5), 0, 14), v3(0, H * 0.6 - 20, 0), v3(-16, -2, -8)];
    m.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), rope));
    m.position.set(Math.sin(a) * R, -4, -Math.cos(a) * R); m.rotation.set((hash(i * 3) - 0.5) * 0.6, a, (hash(i * 11) - 0.5) * 0.7);
    g.add(m);
  }
  return g;
}
export function seabed() {
  const geo = new THREE.PlaneGeometry(2600, 2600, 200, 200); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -62 + 22 * (fbm(x * 0.006, z * 0.006, 4) - 0.5) + 9 * (fbm(x * 0.03, z * 0.03, 2) - 0.5)); }
  geo.computeVertexNormals();
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 40);
  const tex = stoneTex('#3a3d36', 50, 21);
  const m = new THREE.Mesh(geo, std('#5a5f55', { map: tex, roughness: 0.4, bumpMap: tex, bumpScale: 1 })); m.receiveShadow = true; m.position.z = WALL.cz; return m;
}
// the eye in the cliff: a lidded yellow eye with a slit pupil, opened by .set(k)
export function eye() {
  const g = new THREE.Group();
  const iris = canvasTex(512, 512, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(0.45, '#e6b415'); gr.addColorStop(0.85, '#8a4a06'); gr.addColorStop(1, '#2a1200'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { const a = hash(i) * 6.283; c.strokeStyle = `rgba(90,40,0,${0.2 + hash(i * 2) * 0.3})`; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 60, h / 2 + Math.sin(a) * 60); c.lineTo(w / 2 + Math.cos(a) * 250, h / 2 + Math.sin(a) * 250); c.stroke(); }
    c.fillStyle = '#050403'; c.beginPath(); c.ellipse(w / 2, h / 2, 26, 200, 0, 0, 7); c.fill(); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: iris, emissiveMap: iris, emissive: '#ffffff', emissiveIntensity: 1.4, roughness: 0.15 }));
  ball.rotation.x = Math.PI / 2; ball.scale.set(1, 0.5, 1); g.add(ball);
  const lidM = std('#141517', { roughness: 0.5 });
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.08, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), lidM), bot = top.clone();
  const tp = new THREE.Group(), bp = new THREE.Group(); tp.add(top); bp.add(bot); top.rotation.x = Math.PI / 2; bot.rotation.x = -Math.PI / 2; top.scale.set(1, 0.6, 1); bot.scale.set(1, 0.6, 1);
  g.add(tp); g.add(bp);
  g.set = (k) => { tp.rotation.x = -k * 0.9; bp.rotation.x = k * 0.9; ball.material.emissiveIntensity = 0.4 + k * 1.6; };
  g.set(0); g.ball = ball; return g;
}
// a timber derrick on the jetty (mast, boom, guy lines, a hook + block): .set(swing, hoist)
export function derrick() {
  const g = new THREE.Group(); const w = std('#4b3a28', { roughness: 0.9 }), ir = std('#202224', { metalness: 0.7, roughness: 0.4 });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1, 40, 8), w); mast.position.y = 20; g.add(mast);
  const arm = new THREE.Group(); arm.position.y = 6; g.add(arm);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 34, 8), w); boom.rotation.z = -1.0; boom.position.set(14.3, 9.2, 0); arm.add(boom);
  const tip = v3(28.6, 18.4, 0);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 5), ir); arm.add(line);
  const hook = new THREE.Group(); arm.add(hook);
  g.arm = arm; g.hook = hook; g.tipL = tip;
  g.set = (swing, drop) => { arm.rotation.y = swing; const hy = tip.y - drop; hook.position.set(tip.x, hy, 0); line.position.set(tip.x, (tip.y + hy) / 2, 0); line.scale.y = Math.max(0.01, drop); };
  g.set(0, 10); return g;
}
export function jetty(len = 46) {
  const g = new THREE.Group(); const w = std('#5a4632', { roughness: 0.95 }), tex = canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#5c4834'; c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(i * 32, 0, 2, H); } }, [len / 12, 1]);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, len), std('#ffffff', { map: tex, roughness: 0.9 })); deck.position.set(0, 0, len / 2); deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
  for (let i = 0; i <= len; i += 7) for (const x of [-6, 6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 50, 8), w); p.position.set(x, -24, i); g.add(p); }
  return g;
}
// a soft spray / steam puff texture
export function puffTex() {
  return canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${hash(i) * 0.35})`; const a = hash(i * 2) * 6.283, r = Math.sqrt(hash(i * 3)) * 52; c.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.5, 1.5 + hash(i * 5) * 3); } });
}
// instanced spray / steam billboards: .set(t, list of { t0, dur, pos, vel, size, grow, g, alpha, color })
export function sprayField(scene, n = 900) {
  const tex = puffTex();
  const pool = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: '#dfe7ea' })); s.visible = false; s.userData.noAO = true; scene.add(s); return s; });
  return { set(t, list) { let k = 0;
    for (const p of list) { const a = t - p.t0, u = a / p.dur; if (u < 0 || u > 1 || k >= n) continue; const s = pool[k++]; s.visible = true;
      s.position.set(p.pos.x + p.vel.x * a, p.pos.y + p.vel.y * a - 0.5 * (p.g ?? 0) * a * a, p.pos.z + p.vel.z * a);
      s.scale.setScalar(p.size * (0.6 + (p.grow ?? 1.2) * u)); s.material.color.set(p.color || '#dfe7ea'); s.material.opacity = (p.alpha ?? 0.6) * Math.min(1, u * 8) * Math.pow(1 - u, 1.4); s.material.rotation = p.rot || 0; }
    for (; k < n; k++) pool[k].visible = false; } };
}
