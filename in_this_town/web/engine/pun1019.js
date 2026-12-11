// ep1019 "Ranked Pun Lobby" (remake of BrochachoYT's Short goNZ_TCWSz8): the set kit. Units: scene units, S = 3.4 a metre; M() takes metres.
// A beach at golden hour: the sea runs off to -z, the shoreline is z = 0 along x, the sand rises gently to a flat beach (z > 2, y = G0).
//   sea(ctx)        the sea surface (a shader: waves, sky reflection, sun glitter, the shore's foam lace and swash), a pure function of t
//   sand()          the beach (a heightfield, wet band at the waterline, footprints, shells)
//   bigWave()       a giant curling wave (a swept profile, vertex colours from the trough to the foam lip) + spray
//   chart()         an ocean-currents chart on a billboard (canvas: continents, warm and cold currents, labels)
//   reef()          an underwater reef (its own group, far off): sand floor, branching / brain / table coral, sea fans, sponges, anemones, rocks
//   glass()         a giant drinking glass, its water (fill level), the pour from a jug above
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, clamp, lerp, smooth, rng } from './core.js';

export const S = 3.4;
export const M = (x, y, z) => v3(x * S, y * S, z * S);
export const G0 = 0.25;   // the beach's height (m) where the cast stands
export const sandH = (z) => (z >= 2 ? G0 : z >= -16 ? lerp(-0.62, G0, smooth(-16, 2, z) ** 0.9) : -0.62);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const ctex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export { ctex };

// ---------------------------------------------------------------- the sea
export function sea() {
  const geo = new THREE.PlaneGeometry(2400, 1600, 360, 220); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -800 + 30 * S);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uS: { value: S }, uSun: { value: v3(0.25, 0.09, -1).normalize() },
      uTop: { value: new THREE.Color('#3d4f8a') }, uHor: { value: new THREE.Color('#ffb070') }, uSunC: { value: new THREE.Color('#ffc078') },
      uDeep: { value: new THREE.Color('#0d3a52') }, uShal: { value: new THREE.Color('#2e8a8a') }, uFogC: { value: new THREE.Color('#f0a070') },
      uFogN: { value: 300 }, uFogF: { value: 2200 }, uSwash: { value: 0 }, uAmp: { value: 1 },
    },
    vertexShader: /* glsl */`
      uniform float uTime, uS, uAmp; varying vec3 vW; varying vec3 vN; varying float vCrest;
      const int NW = 5;
      vec3 D[NW]; float A[NW]; float L[NW]; float SP[NW];
      void main() {
        D[0] = normalize(vec3(0.1, 0., 1.)); A[0] = 0.10; L[0] = 9.0; SP[0] = 1.0;
        D[1] = normalize(vec3(-0.35, 0., 1.)); A[1] = 0.06; L[1] = 5.3; SP[1] = 1.15;
        D[2] = normalize(vec3(0.6, 0., 0.8)); A[2] = 0.035; L[2] = 2.9; SP[2] = 1.3;
        D[3] = normalize(vec3(-0.8, 0., 0.6)); A[3] = 0.02; L[3] = 1.7; SP[3] = 1.1;
        D[4] = normalize(vec3(0.2, 0., -1.)); A[4] = 0.012; L[4] = 1.1; SP[4] = 0.9;
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz; vec2 xz = p.xz / uS;
        float shore = smoothstep(-1.0, -14.0, xz.y);            // calmer at the waterline
        float far = 1. - smoothstep(80., 400., length(xz - vec2(0., 8.)));
        float h = 0.; vec2 g = vec2(0.); float cr = 0.;
        for (int i = 0; i < NW; i++) {
          float k = 6.2831 / L[i], w = sqrt(9.8 * k) * SP[i], ph = k * dot(D[i].xz, xz) - w * uTime;
          float a = A[i] * uAmp * (0.35 + 0.65 * shore) * (0.4 + 0.6 * far);
          h += a * sin(ph); g += a * k * cos(ph) * D[i].xz; cr += a * k * sin(ph);
        }
        p.y += h * uS; vW = p; vN = normalize(vec3(-g.x, 1., -g.y)); vCrest = cr;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun, uTop, uHor, uSunC, uDeep, uShal, uFogC; uniform float uTime, uS, uFogN, uFogF, uSwash;
      varying vec3 vW; varying vec3 vN; varying float vCrest;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float s = 0., a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p *= 2.07; a *= 0.5; } return s; }
      float sandY(float z) { return z >= 2. ? ${G0.toFixed(3)} : z >= -16. ? mix(-0.62, ${G0.toFixed(3)}, pow(smoothstep(-16., 2., z), 0.9)) : -0.62; }
      void main() {
        vec2 xz = vW.xz / uS; vec3 V = normalize(cameraPosition - vW);
        // micro normal: two scrolling noise octaves
        vec2 q = xz * 1.3; float e = 0.04;
        float n0 = fbm(q + vec2(0., -uTime * 0.35)) + 0.5 * fbm(q * 2.3 + vec2(uTime * 0.2, uTime * 0.25));
        float nx = fbm(q + vec2(e, -uTime * 0.35)) + 0.5 * fbm((q + vec2(e, 0.)) * 2.3 + vec2(uTime * 0.2, uTime * 0.25));
        float nz = fbm(q + vec2(0., e - uTime * 0.35)) + 0.5 * fbm((q + vec2(0., e)) * 2.3 + vec2(uTime * 0.2, uTime * 0.25));
        float dist = length(cameraPosition - vW) / uS, md = 0.22 * (1. - smoothstep(30., 260., dist));
        vec3 N = normalize(vN + vec3(-(nx - n0) / e, 0., -(nz - n0) / e) * md);
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        float hz = pow(clamp(R.y, 0., 1.), 0.45);
        vec3 sky = mix(uHor, uTop, hz) + uSunC * 0.55 * pow(max(dot(normalize(R), uSun), 0.), 12.);
        float fr = 0.03 + 0.97 * pow(1. - max(dot(N, V), 0.), 5.);
        float depth = (vW.y / uS) - sandY(xz.y);
        vec3 body = mix(uShal, uDeep, smoothstep(0.1, 2.2, depth)) * (0.75 + 0.35 * max(dot(N, normalize(uSun + vec3(0., 0.6, 0.))), 0.));
        body += uSunC * 0.18 * smoothstep(0.6, 0.0, depth);  // the warm sand showing through the shallows
        vec3 col = mix(body, sky, fr);
        // sun glitter: a hard sparkle path and a broad warm sheen toward the low sun
        float sd = max(dot(normalize(R), uSun), 0.);
        col += uSunC * (2.4 * pow(sd, 900.) * step(0.72, vn(xz * 9. + uTime * 1.7)) + 0.35 * pow(sd, 40.));
        // foam: crests, and the shore's lace where the water thins out over the sand (the swash slides it up and back)
        float lace = fbm(xz * vec2(3.2, 6.5) + vec2(uTime * 0.15, -uTime * 0.6));
        float sh = smoothstep(0.16, 0.0, depth + 0.05 * sin(uTime * 0.9 + xz.x * 0.11) - uSwash);
        float foam = clamp(sh * smoothstep(0.32, 0.62, lace + 0.25 * sh) + smoothstep(0.5, 0.95, vCrest * 3.5) * smoothstep(0.45, 0.75, lace), 0., 1.);
        col = mix(col, vec3(1.0, 0.96, 0.9) * (0.9 + 0.25 * max(dot(N, uSun), 0.)), foam * 0.9);
        float fd = smoothstep(uFogN, uFogF, length(cameraPosition - vW));
        col = mix(col, uFogC, fd);
        float edge = smoothstep(-0.02, 0.06, depth);   // fade into the wet sand at the very edge
        gl_FragColor = vec4(col, edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: false,
  });
  mat.alphaToCoverage = false;
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = false; m.userData.noAO = true; m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}

// ---------------------------------------------------------------- the sand
export function sand() {
  const W = 700, D0 = -40, D1 = 120, nx = 160, nz = 240;
  const geo = new THREE.PlaneGeometry(W * S, (D1 - D0) * S, nx, nz); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = lerp(D0, D1, (p.getZ(i) / S + (D1 - D0) / 2) / (D1 - D0)), x = p.getX(i) / S;
    p.setZ(i, z * S);
    const dune = z > 14 ? (z - 14) * 0.06 + 0.25 * Math.sin(x * 0.11) * smooth(14, 30, z) : 0;
    p.setY(i, (sandH(z) + dune + (z > 2.6 ? 0.012 * Math.sin(x * 2.1 + z * 1.3) * smooth(2.6, 4, z) * (Math.abs(x) > 3 ? 1 : 0) : 0)) * S);
  }
  geo.computeVertexNormals();
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / S / 8, p.getZ(i) / S / 8);
  const map = ctex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#eed7b2'; g.fillRect(0, 0, w, h);
    const r = rng(7); for (let i = 0; i < 26000; i++) { const x = r() * w, y = r() * h, l = r(); g.fillStyle = l < 0.5 ? `rgba(160,118,70,${0.25 * r()})` : `rgba(255,236,200,${0.3 * r()})`; g.fillRect(x, y, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(170,128,80,0.18)'; g.lineWidth = 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + 10 * Math.sin(x * 0.02 + i)); g.stroke(); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, color: '#ffffff' });
  // the wet band: darker, glossier sand from the waterline up a few metres (a shader patch on the world z)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uS = { value: S };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uS;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ float z = vWp.z / uS; float wet = 1. - smoothstep(0.2, 2.6, z); diffuseColor.rgb *= mix(1., 0.62, wet); }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ float z = vWp.z / uS; roughnessFactor = mix(roughnessFactor, 0.35, 1. - smoothstep(0.2, 2.6, z)); }');
  };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = false;
  return m;
}

// ---------------------------------------------------------------- the giant wave
export function bigWave(len = 220) {
  // the profile (metres, z toward the camera, y up): the front base, the concave face, the crest, the lip curling over, the tip
  const P = [[5.5, -0.2], [2.4, 0.25], [0.6, 1.4], [-0.5, 3.4], [-0.75, 5.6], [-0.35, 7.6], [0.6, 9.0], [2.0, 9.5], [3.5, 9.0], [4.6, 7.8], [5.0, 6.4], [4.7, 5.4], [4.1, 5.0]];
  const BACK = [[-0.35, 7.6], [-3, 6.6], [-8, 3.6], [-16, 0.6], [-24, -0.2]];
  const sweep = (pts, uTag) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([z, y]) => v3(0, y, z)), false, 'centripetal'), n = 120, sx = 180;
    const pos = [], col = [], idx = [];
    const deep = new THREE.Color('#0b4a5e'), mid = new THREE.Color('#1f8f98'), lite = new THREE.Color('#79e0d2'), foam = new THREE.Color('#fff8ee');
    for (let i = 0; i <= n; i++) {
      const u = i / n, c = curve.getPoint(u);
      for (let j = 0; j <= sx; j++) {
        const x = (j / sx - 0.5) * len, wob = 0.45 * Math.sin(x * 0.07 + u * 4) + 0.25 * Math.sin(x * 0.19 + 1.3);
        const hf = 0.25 + 0.75 * smooth(len * 0.42, -len * 0.05, x), yy = c.y * hf * (1 + 0.04 * Math.sin(x * 0.05)), zz = c.z * (0.4 + 0.6 * hf) + wob * (uTag ? 0.3 : 1) * smooth(0.2, 0.6, u);
        pos.push(x * S, yy * S, zz * S);
        let cc; const hy = c.y, st = hash(Math.floor(x * 2.3)) , st2 = 0.5 + 0.5 * Math.sin(x * 1.9 + Math.sin(x * 0.37) * 3 + hy * 0.6);
        if (uTag) cc = deep.clone().lerp(mid, smooth(0, 6, hy));
        else if (u < 0.5) { cc = deep.clone().lerp(mid, smooth(0, 2.5, hy)).lerp(lite, smooth(2.5, 6.8, hy) * 0.9); cc.lerp(foam, smooth(0.62, 0.95, st2 * st) * smooth(1.5, 7, hy) * 0.35); cc.lerp(foam, smooth(0.6, -0.2, hy) * 0.8); }
        else cc = u < 0.66 ? lite.clone().lerp(foam, smooth(0.5, 0.58, u)) : foam.clone().lerp(mid, smooth(0.66, 0.8, u));
        const n2 = hash(Math.floor(x * 1.7) + i * 0.37) * 0.1; cc.multiplyScalar(0.95 + n2);
        col.push(cc.r, cc.g, cc.b);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < sx; j++) { const a = i * (sx + 1) + j, b = a + sx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vColor.rgb * 0.55;'); };
  const face = new THREE.Mesh(sweep(P, 0), mat), back = new THREE.Mesh(sweep(BACK, 1), mat);
  for (const m of [face, back]) { m.castShadow = false; m.receiveShadow = false; grp.add(m); }
  // spray off the lip: soft white puffs (instanced), placed per frame by setSpray(t)
  const n = 1400, sp = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.6, emissive: '#ffe8d0', emissiveIntensity: 0.25 }), n);
  sp.frustumCulled = false; sp.castShadow = false; grp.add(sp);
  const dm = new THREE.Object3D();
  grp.userData.setSpray = (t) => {
    for (let i = 0; i < n; i++) {
      const x = (hash(i) - 0.5) * len * 0.9, life = 1.6 + hash(i + 3) * 1.2, ph = ((t + hash(i + 7) * life) % life) / life;
      const hf = 0.25 + 0.75 * smooth(len * 0.42, -len * 0.05, x), z = (4.6 + 1.8 * ph + hash(i + 9) * 0.6) * (0.4 + 0.6 * hf), y = (7.4 + 2.6 * ph - 4.5 * ph * ph + hash(i + 11) * 0.8) * hf;
      const s = (0.04 + 0.09 * hash(i + 13)) * (1 - ph * 0.7);
      dm.position.set(x * S, y * S, z * S); dm.scale.setScalar(s * S); dm.updateMatrix(); sp.setMatrixAt(i, dm.matrix);
    }
    sp.instanceMatrix.needsUpdate = true;
  };
  return grp;
}

// ---------------------------------------------------------------- the currents chart
export function chart() {
  const tex = ctex(2048, 1300, (g, w, h) => {
    g.fillStyle = '#f6e7cf'; g.fillRect(0, 0, w, h);
    // the sea: a soft blue-grey wash with latitude lines
    g.fillStyle = '#d9e6e8'; g.fillRect(40, 40, w - 80, h - 80);
    g.strokeStyle = 'rgba(80,110,130,0.25)'; g.lineWidth = 2; for (let y = 140; y < h - 60; y += 150) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke(); }
    for (let x = 200; x < w - 60; x += 220) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, h - 40); g.stroke(); }
    // continents: warm sand blobs
    const blob = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.closePath(); g.fill(); g.stroke(); };
    g.fillStyle = '#f3c99a'; g.strokeStyle = '#b98a5a'; g.lineWidth = 4;
    blob([[0.03, 0.08], [0.2, 0.06], [0.27, 0.2], [0.22, 0.34], [0.17, 0.42], [0.21, 0.5], [0.25, 0.62], [0.28, 0.78], [0.24, 0.92], [0.2, 0.8], [0.15, 0.6], [0.08, 0.48], [0.05, 0.3]]);
    blob([[0.42, 0.08], [0.56, 0.06], [0.6, 0.2], [0.55, 0.3], [0.6, 0.42], [0.58, 0.62], [0.52, 0.8], [0.47, 0.64], [0.43, 0.42], [0.4, 0.26]]);
    blob([[0.6, 0.06], [0.9, 0.06], [0.97, 0.22], [0.86, 0.36], [0.76, 0.4], [0.68, 0.3], [0.62, 0.2]]);
    blob([[0.8, 0.66], [0.92, 0.64], [0.95, 0.76], [0.86, 0.8], [0.79, 0.74]]);
    // the currents: warm (red) and cold (blue) arrows
    const arrow = (pts, c) => {
      g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke();
      const [x0, y0] = pts[pts.length - 2], [x1, y1] = pts[pts.length - 1], a = Math.atan2((y1 - y0) * h, (x1 - x0) * w);
      g.save(); g.translate(x1 * w, y1 * h); g.rotate(a); g.beginPath(); g.moveTo(26, 0); g.lineTo(-22, -24); g.lineTo(-22, 24); g.closePath(); g.fill(); g.restore();
    };
    const RED = '#d8322a', BLU = '#2b67c9';
    arrow([[0.3, 0.5], [0.34, 0.36], [0.33, 0.22], [0.38, 0.14]], RED); arrow([[0.39, 0.2], [0.36, 0.32], [0.4, 0.46]], BLU);
    arrow([[0.4, 0.55], [0.33, 0.55], [0.27, 0.56]], RED); arrow([[0.3, 0.68], [0.34, 0.8], [0.42, 0.86]], BLU);
    arrow([[0.62, 0.52], [0.7, 0.62], [0.74, 0.76]], RED); arrow([[0.98, 0.84], [0.8, 0.9], [0.6, 0.9]], BLU);
    arrow([[0.99, 0.32], [0.97, 0.45], [0.9, 0.52]], RED); arrow([[0.6, 0.45], [0.66, 0.4], [0.64, 0.33]], BLU);
    g.fillStyle = '#26364a'; g.font = 'italic 700 44px sans-serif';
    g.fillText('Gulf Stream', 0.3 * w, 0.3 * h); g.fillText('Equatorial', 0.29 * w, 0.52 * h); g.fillText('South Atlantic', 0.27 * w, 0.84 * h); g.fillText('Antarctic Circumpolar', 0.52 * w, 0.95 * h);
    g.fillText('Agulhas', 0.64 * w, 0.66 * h); g.fillText('Kuroshio', 0.88 * w, 0.4 * h);
    // the legend and the title
    g.fillStyle = 'rgba(255,248,236,0.92)'; g.fillRect(w - 560, h - 210, 500, 150); g.strokeStyle = '#7a6a58'; g.lineWidth = 3; g.strokeRect(w - 560, h - 210, 500, 150);
    g.fillStyle = RED; g.fillRect(w - 530, h - 170, 90, 14); g.fillStyle = BLU; g.fillRect(w - 530, h - 110, 90, 14);
    g.fillStyle = '#26364a'; g.font = '700 40px sans-serif'; g.fillText('Warm Current', w - 420, h - 152); g.fillText('Cold Current', w - 420, h - 92);
    g.font = '900 64px sans-serif'; g.fillStyle = '#1c2b3d'; g.fillText('OCEAN CURRENTS OF THE WORLD', 70, h - 70);
  });
  const grp = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6 * S, 2.92 * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  board.position.y = 2.25 * S; grp.add(board);
  const wood = new THREE.MeshStandardMaterial({ color: '#7a4e2c', roughness: 0.75 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.8 * S, 3.12 * S, 0.06 * S), wood); frame.position.set(0, 2.25 * S, -0.04 * S); grp.add(frame);
  for (const x of [-1.9, 1.9]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14 * S, 3.9 * S, 0.14 * S), wood); post.position.set(x * S, 1.75 * S, -0.12 * S); grp.add(post); }
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return grp;
}

// ---------------------------------------------------------------- the reef
export function reef() {
  const grp = new THREE.Group(), r = rng(1019);
  const floorTex = ctex(1024, 1024, (g, w, h) => { g.fillStyle = '#d9b98a'; g.fillRect(0, 0, w, h); const q = rng(3); for (let i = 0; i < 20000; i++) { g.fillStyle = q() < 0.5 ? `rgba(150,110,70,${0.3 * q()})` : `rgba(255,240,210,${0.3 * q()})`; g.fillRect(q() * w, q() * h, 2, 2); } for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(160,120,80,0.25)'; g.lineWidth = 6; g.beginPath(); const y = q() * h; for (let x = 0; x <= w; x += 30) g.lineTo(x, y + 14 * Math.sin(x * 0.015 + i)); g.stroke(); } });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(12, 12);
  const fg = new THREE.PlaneGeometry(120 * S, 120 * S, 120, 120); fg.rotateX(-Math.PI / 2);
  { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / S, z = p.getZ(i) / S, d = Math.hypot(x, z - 0.0); p.setY(i, (0.25 * Math.sin(x * 0.4) * Math.cos(z * 0.33) + (d > 3 ? 0.04 * (d - 3) : 0)) * S * (z < -2 ? 1 : 0.3)); } fg.computeVertexNormals(); }
  const floor = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95 })); floor.receiveShadow = true; grp.add(floor);
  const corals = [];
  const pal = ['#ff7a4a', '#ff5c7a', '#ffb347', '#e8508f', '#c86bff', '#ffd25a', '#ff8f6a', '#5fd3b8'];
  const mat = (c, e = 0.12) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: c, emissiveIntensity: e });
  // branching coral: a small recursive tree of tapered cylinders, merged
  const branching = (seed, col, sc = 1) => {
    const q = rng(seed), gs = [];
    const grow = (p, dir, len, rad, d) => {
      const e = p.clone().addScaledVector(dir, len), c = new THREE.CylinderGeometry(rad * 0.7, rad, len, 7); c.translate(0, len / 2, 0);
      const qq = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir); c.applyQuaternion(qq); c.translate(p.x, p.y, p.z); gs.push(c);
      const tip = new THREE.SphereGeometry(rad * 0.75, 7, 5); tip.translate(e.x, e.y, e.z); gs.push(tip);
      if (d < 4) for (let k = 0; k < 2 + (q() < 0.4 ? 1 : 0); k++) { const nd = dir.clone().add(v3(q() - 0.5, q() * 0.3, q() - 0.5).multiplyScalar(1.3)).normalize(); if (nd.y < 0.15) nd.y = 0.25; grow(e, nd.normalize(), len * (0.65 + q() * 0.2), rad * 0.72, d + 1); }
    };
    grow(v3(0, 0, 0), v3(0, 1, 0), 0.28 * sc, 0.06 * sc, 0);
    const m = new THREE.Mesh(mergeGeometries(gs), mat(col)); m.scale.setScalar(S); return m;
  };
  const brain = (seed, col, rad) => {
    const g = new THREE.SphereGeometry(rad, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), p.getY(i), p.getZ(i)), n = v.clone().normalize(); const k = 1 + 0.06 * Math.sin(v.x * 40 + Math.sin(v.z * 30) * 2) * Math.cos(v.z * 38 + v.y * 20); v.copy(n.multiplyScalar(rad * k)); v.y *= 0.75; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(col, 0.08)); m.scale.setScalar(S); return m;
  };
  const table = (col, rad) => { const gs = [new THREE.CylinderGeometry(rad, rad * 0.92, 0.06, 28)]; gs[0].translate(0, 0.42, 0); const st = new THREE.CylinderGeometry(0.06, 0.1, 0.42, 8); st.translate(0, 0.21, 0); gs.push(st); const m = new THREE.Mesh(mergeGeometries(gs), mat(col, 0.1)); m.scale.setScalar(S); return m; };
  const fanTex = ctex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; const q = rng(9); for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(w / 2, h); let x = w / 2, y = h; const a = -Math.PI / 2 + (q() - 0.5) * 2.4; for (let k = 0; k < 14; k++) { x += Math.cos(a + (q() - 0.5) * 0.6) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 120; i++) { g.beginPath(); g.arc(w / 2 + (q() - 0.5) * w * 0.8, h * (0.15 + q() * 0.8), 4 + q() * 8, 0, 6.3); g.stroke(); } }, false);
  const fan = (col, sz) => { const m = new THREE.Mesh(new THREE.CircleGeometry(sz, 32, 0, Math.PI), new THREE.MeshStandardMaterial({ color: col, alphaMap: fanTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, emissive: col, emissiveIntensity: 0.15 })); m.geometry.translate(0, 0, 0); m.scale.setScalar(S); return m; };
  const tube = (col, n) => { const gs = []; const q = rng(n); for (let i = 0; i < n; i++) { const h = 0.3 + q() * 0.5, c = new THREE.CylinderGeometry(0.07, 0.08, h, 12, 1, true); c.translate((q() - 0.5) * 0.25, h / 2, (q() - 0.5) * 0.25); gs.push(c); } const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.12 })); m.scale.setScalar(S); return m; };
  const anem = (col) => { const gs = []; for (let i = 0; i < 40; i++) { const a = i * 2.4, rr = 0.03 + 0.11 * Math.sqrt(i / 40), c = new THREE.CapsuleGeometry(0.012, 0.16, 3, 6); c.translate(0, 0.08, 0); c.rotateZ(0.5 * rr / 0.14); c.rotateY(a); c.translate(Math.cos(a) * rr, 0.04, -Math.sin(a) * rr); gs.push(c); } const m = new THREE.Mesh(mergeGeometries(gs), mat(col, 0.2)); m.scale.setScalar(S); return m; };
  const put = (m, x, z, ry = 0, s = 1) => { m.position.set(x * S, 0, z * S); m.rotation.y = ry; m.scale.multiplyScalar(s); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); grp.add(m); corals.push(m); return m; };
  // a ring of coral around the cast's spot (0, 0), denser behind (z < 0), clear in front of the camera (z > 1.2)
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, d = 1.4 + r() * 9; const x = Math.cos(a) * d, z = -Math.abs(Math.sin(a)) * d * (r() < 0.82 ? 1 : -0.35);
    if (z > 0.6 && Math.abs(x) < 2.2) continue;
    const k = r(), col = pal[Math.floor(r() * pal.length)];
    if (k < 0.3) put(branching(i + 11, col, 1 + r() * 1.2), x, z, r() * 6, 1);
    else if (k < 0.45) put(brain(i, col, 0.25 + r() * 0.35), x, z);
    else if (k < 0.58) put(table(col, 0.35 + r() * 0.4), x, z, 0, 1);
    else if (k < 0.72) put(fan(col, 0.5 + r() * 0.5), x, z, r() * 3, 1);
    else if (k < 0.86) put(tube(col, 4 + Math.floor(r() * 5)), x, z, r() * 3, 1);
    else put(anem(col), x, z);
  }
  // waving fans / anemones: setSway(t)
  grp.userData.setSway = (t) => { corals.forEach((m, i) => { m.rotation.z = 0.05 * Math.sin(t * 1.3 + i * 0.7); }); };
  return grp;
}

// ---------------------------------------------------------------- the giant glass
export const GL = { r: 0.62, h: 1.35, wall: 0.035, base: 0.07 };
export function glass() {
  const grp = new THREE.Group();
  const gm = new THREE.MeshStandardMaterial({ color: '#eef8ff', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  gm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n { float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5); gl_FragColor.rgb += vec3(0.35) * fr; gl_FragColor.a = mix(opacity, 0.8, fr); }'); };
  const prof = [[0.001, 0], [GL.r * 0.96, 0], [GL.r, 0.02], [GL.r * 1.0, GL.h], [GL.r - GL.wall, GL.h], [GL.r - GL.wall, GL.base + 0.01], [GL.r - GL.wall - 0.02, GL.base], [0.001, GL.base]].map(([x, y]) => new THREE.Vector2(x * S, y * S));
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), gm); shell.castShadow = false; shell.receiveShadow = false; shell.userData.noAO = true; shell.renderOrder = 3; grp.add(shell);
  const wm = new THREE.MeshStandardMaterial({ color: '#5cc8d2', transparent: true, opacity: 0.55, roughness: 0.08, depthWrite: false, emissive: '#1d7480', emissiveIntensity: 0.35 });
  const water = new THREE.Mesh(new THREE.CylinderGeometry((GL.r - GL.wall - 0.004) * S, (GL.r - GL.wall - 0.006) * S, 1, 64, 1, false), wm); water.userData.noAO = true; water.renderOrder = 2; grp.add(water);
  // the jug above, tipped, and its stream
  const jm = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.35 });
  const jp = [[0.001, 0], [0.42, 0], [0.48, 0.1], [0.5, 0.5], [0.44, 0.78], [0.34, 0.95], [0.36, 1.05], [0.33, 1.05]].map(([x, y]) => new THREE.Vector2(x * S, y * S));
  const jug = new THREE.Mesh(new THREE.LatheGeometry(jp, 40), jm); jug.castShadow = true;
  const jg = new THREE.Group(); jg.add(jug); jg.position.set(-0.55 * S, 3.6 * S, 0); jg.rotation.z = -2.0; grp.add(jg);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * S, 0.03 * S, 1, 16, 8, true), new THREE.MeshStandardMaterial({ color: '#e6fbff', roughness: 0.05, transparent: true, opacity: 0.55, emissive: '#9fdcf0', emissiveIntensity: 0.25, depthWrite: false }));
  stream.userData.noAO = true; grp.add(stream);
  const n = 60, sp = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#f2fdff', roughness: 0.1, emissive: '#bfeaf5', emissiveIntensity: 0.3 }), n); sp.frustumCulled = false; grp.add(sp);
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, transparent: true, opacity: 0.6 }), 80); bub.frustumCulled = false; grp.add(bub);
  const dm = new THREE.Object3D();
  // set(t, level 0..1, pour 0..1)
  grp.userData.set = (t, level, pour) => {
    const lv = GL.base + (GL.h - GL.base - 0.08) * level; water.visible = level > 0.01; water.scale.y = Math.max(0.01, (lv - GL.base) * S); water.position.y = (GL.base + lv) / 2 * S;
    jg.visible = pour > 0; stream.visible = pour > 0.02;
    const top = 3.25, bot = lv; stream.scale.y = (top - bot) * S; stream.position.set(-0.08 * S, (top + bot) / 2 * S, 0.0); stream.scale.x = stream.scale.z = 0.6 + 0.4 * pour;
    for (let i = 0; i < n; i++) {
      const life = 0.45 + hash(i) * 0.3, ph = ((t + hash(i + 5) * life) % life) / life, a = hash(i + 9) * 6.28, sp0 = 0.25 + hash(i + 2) * 0.5;
      dm.position.set((-0.08 + Math.cos(a) * sp0 * ph) * S, (bot + 0.02 + 0.5 * ph - 1.1 * ph * ph) * S, Math.sin(a) * sp0 * ph * S);
      dm.scale.setScalar((pour > 0.05 && level > 0.02 ? 0.02 + 0.025 * hash(i + 4) : 0) * S * (1 - ph)); dm.updateMatrix(); sp.setMatrixAt(i, dm.matrix);
    }
    sp.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 80; i++) {
      const life = 1.2 + hash(i + 30) * 1.5, ph = ((t + hash(i + 31) * life) % life) / life, a = hash(i + 32) * 6.28, rr = (0.1 + 0.42 * hash(i + 33)) * (GL.r - 0.08);
      const y = GL.base + 0.05 + (lv - GL.base - 0.08) * ph;
      dm.position.set(Math.cos(a) * rr * S, y * S, Math.sin(a) * rr * S); dm.scale.setScalar((level > 0.1 && y < lv - 0.03 ? 0.008 + 0.012 * hash(i + 34) : 0) * S); dm.updateMatrix(); bub.setMatrixAt(i, dm.matrix);
    }
    bub.instanceMatrix.needsUpdate = true;
  };
  return grp;
}

// a soft round sprite texture (sun glow, light shafts)
export const softTex = ctex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
