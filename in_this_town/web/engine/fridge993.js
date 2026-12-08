// ep993 (remake of The Gmod Player's "How a Fridge Becomes a Nuclear Bunker", YouTube Short 3BjuHK1VAdc): the set kit.
// All geometry in METRES (the episode parents it under one group scaled by S = 3.4), the ground at y = 0, the cut face at z = 0.
//   fridge()        the 1950s fridge (hollow body, two doors on one hinge at +x, chrome handles, badge, kick plate, back coil);
//                   .open(a, b) swings the doors; paint: U993.whiteY (white above this world height), U993.heat (0..1 red hot)
//   section()       the same fridge cut in half (open toward +z), back at -x, door at +x; lay it down with rotation.z = PI/2
//   soilFace()      the earth's section: roots, topsoil, clay, stone, with 3D pebbles and roots on it
//   lumps()         instanced cauliflower lumps with glowing cracks (the mushroom cloud, the dust wall)
//   mushroom(), dust(), pipe(), clouds(), skyline(), flakes(), confetti(), overlay()
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp, rng } from './core.js';

export const S = 3.4;
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const FR = { W: 1.5, D: 1.25, H: 2.5, T: 0.11, DT: 0.13, y0: 0.2, split: 1.68 };
export const SEC = { D: 1.4, H: 2.5, W: 1.3, T: 0.13 };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; };
export const box = (w, h, d, m, x, y, z, par) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
export const rbox = (w, h, d, r, m, x, y, z, par) => mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w * 0.49, h * 0.49, d * 0.49)), m, x, y, z, par);
export const cyl = (r0, r1, h, m, x, y, z, par, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, par);
export function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export const CHROME = new THREE.MeshStandardMaterial({ color: '#e8e4dc', metalness: 1, roughness: 0.18, envMapIntensity: 1.5 });
const NOISE = `
float h31(vec3 p){ p = fract(p*vec3(.1031,.11369,.13787)); p += dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return vn(p)*.55+vn(p*2.1)*.28+vn(p*4.3)*.17; }`;
export const U993 = { whiteY: { value: 1e6 }, heat: { value: 0 }, crack: { value: 1 } };
let injN = 0;
function inject(mat, uniforms, color, emis) {
  const key = 'f993_' + injN++; mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW993;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 w993 = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw993 = instanceMatrix*w993;\n#endif\nvW993 = (modelMatrix*w993).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW993; ${Object.keys(uniforms).map((k) => `uniform float ${k};`).join(' ')}\n${NOISE}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emis);
  };
  return mat;
}
const paintUniforms = { uWhiteY: U993.whiteY, uHeat: U993.heat };
export function paintMat(col = '#2aa2c0') {
  return inject(new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 }), paintUniforms, `
    { vec3 q = vW993/3.4; float e = (fb(q*7.)-.5)*.34; float k = smoothstep(-.012,.012, q.y - uWhiteY + e);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0,1.06,1.16), k);
      float n = fb(q*2.6+3.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9,.22,.02)*(.5+.9*n), clamp(uHeat*1.4-.4*n,0.,1.)); }`,
  '{ float n = fb(vW993/3.4*2.6+3.); totalEmissiveRadiance += vec3(1.,.26,.02)*uHeat*uHeat*smoothstep(.3,.75,n)*.7; }');
}
function ringShape(w, h, r, t) {
  const rr = (p, x0, y0, x1, y1, r0) => { p.moveTo(x0 + r0, y0); p.lineTo(x1 - r0, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r0); p.lineTo(x1, y1 - r0); p.quadraticCurveTo(x1, y1, x1 - r0, y1); p.lineTo(x0 + r0, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r0); p.lineTo(x0, y0 + r0); p.quadraticCurveTo(x0, y0, x0 + r0, y0); };
  const s = new THREE.Shape(); rr(s, -w / 2, 0, w / 2, h, r); const i = new THREE.Path(); rr(i, -w / 2 + t, FR.y0, w / 2 - t, h - t, r * 0.35); s.holes.push(i); return s;
}
export function fridge() {
  const g = new THREE.Group(), P = paintMat(), liner = std('#e6dac4', { roughness: 0.4 }), { W, D, H, T, DT } = FR;
  mesh(new THREE.ExtrudeGeometry(ringShape(W, H, 0.17, T), { depth: D - 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 }), P, 0, 0, -D / 2, g);
  rbox(W - 0.06, H - 0.1, 0.05, 0.02, P, 0, H / 2, -D / 2 - 0.015, g);
  const iw = W - 2 * T, ih = H - T - FR.y0, cy = FR.y0 + ih / 2;
  box(iw, ih, 0.02, liner, 0, cy, -D / 2 + 0.04, g); for (const s of [-1, 1]) box(0.015, ih, D - 0.06, liner, s * (iw / 2 - 0.004), cy, 0, g); box(iw, 0.015, D - 0.06, liner, 0, FR.y0 + 0.004, 0, g); box(iw, 0.015, D - 0.06, liner, 0, H - T - 0.004, 0, g);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(0.025, 0.02, D * 0.7, CHROME, s * (iw / 2 - 0.02), 0.75 + i * 0.4, 0, g);
  for (let i = -4; i <= 4; i++) rbox(0.11, 0.025, 0.02, 0.008, std('#1c1a18'), i * 0.145, 0.1, D / 2 + 0.016, g);
  const doors = new THREE.Group(); doors.position.set(W / 2 - 0.02, 0, D / 2 + 0.03); g.add(doors);
  const top = new THREE.Group(), low = new THREE.Group(); doors.add(top, low); g.top = top; g.low = low;
  const dx = -W / 2 + 0.02;
  const dh0 = FR.split - FR.y0 - 0.02, dh1 = H - FR.split - 0.03;
  rbox(W, dh0, DT, 0.06, P, dx, FR.y0 + dh0 / 2, DT / 2, low); rbox(W, dh1, DT, 0.06, P, dx, FR.split + 0.03 + dh1 / 2, DT / 2, top);
  rbox(W - 0.28, dh0 - 0.16, 0.05, 0.02, liner, dx, FR.y0 + dh0 / 2, -0.012, low); rbox(W - 0.28, dh1 - 0.16, 0.05, 0.02, liner, dx, FR.split + 0.03 + dh1 / 2, -0.012, top);
  rbox(W - 0.03, 0.05, DT + 0.01, 0.015, CHROME, dx, FR.split + 0.0, DT / 2, low);
  for (const [par, y] of [[top, FR.split + 0.16], [low, FR.split - 0.18]]) { rbox(0.2, 0.09, 0.05, 0.02, CHROME, dx - W / 2 + 0.2, y, DT + 0.02, par); rbox(0.3, 0.035, 0.035, 0.015, CHROME, dx - W / 2 + 0.36, y, DT + 0.06, par); }
  const ring = mesh(new THREE.SphereGeometry(0.135, 28, 14), CHROME, dx, 2.12, DT, top); ring.scale.set(1.12, 0.52, 0.16);
  const red = mesh(new THREE.SphereGeometry(0.115, 28, 14), std('#e8321e', { roughness: 0.25 }), dx, 2.12, DT + 0.013, top); red.scale.set(1.12, 0.5, 0.14); rbox(0.6, 0.016, 0.02, 0.006, CHROME, dx, 2.12, DT + 0.005, top);
  for (let k = 0; k < 3; k++) { const b = box(0.07, 0.012, 0.01, std('#fff4dc'), dx, 2.12, DT + 0.032, top); b.rotation.z = k * Math.PI / 3; }
  const bk = std('#1d1b1a', { metalness: 0.5, roughness: 0.4 }); for (let i = 0; i < 9; i++) box(1.0, 0.018, 0.018, bk, 0, 0.6 + i * 0.16, -D / 2 - 0.1, g); for (const s of [-0.5, 0.5]) box(0.03, 1.4, 0.04, bk, s, 1.24, -D / 2 - 0.09, g);
  g.doors = doors; g.open = (a, b = a) => { low.rotation.y = a; top.rotation.y = b; };
  return g;
}
export function foamTex() { return ctex(512, 512, (c, w, h) => { c.fillStyle = '#efd29a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const r = 1 + 4 * hash(i + 3); c.fillStyle = i % 2 ? 'rgba(190,140,70,.22)' : 'rgba(255,246,214,.4)'; c.beginPath(); c.arc(hash(i * 1.3) * w, hash(i * 2.7) * h, r, 0, 7); c.fill(); } }, [1, 1]); }
export function section() {
  const g = new THREE.Group(), { D, H, W, T } = SEC, foam = std('#ffffff', { map: foamTex(), roughness: 0.9 }), skin = std('#e8e0d0', { roughness: 0.3 }), lin = std('#cfcabc', { roughness: 0.45 });
  const zc = -W / 2, y0 = 0.22;
  const wall = (w, h, x, y) => box(w, h, W, foam, x, y, zc, g);
  wall(T, H, -D / 2 + T / 2, H / 2); wall(D - 2 * T, T, 0, H - T / 2); wall(D - 2 * T, y0, 0, y0 / 2);
  wall(T, 1.5 + y0, D / 2 - T / 2, (y0 + 1.5) / 2); wall(T, H - y0 - 1.53, D / 2 - T / 2, y0 + 1.53 + (H - y0 - 1.53) / 2);
  box(D, H, 0.06, skin, 0, H / 2, -W - 0.03, g);
  const sk = (w, h, x, y) => box(w, h, W + 0.02, skin, x, y, zc, g);
  sk(0.025, H + 0.02, -D / 2 - 0.012, H / 2); sk(D + 0.05, 0.025, 0, H + 0.012); sk(0.025, 1.5 + y0, D / 2 + 0.012, (y0 + 1.5) / 2); sk(0.025, H - y0 - 1.53, D / 2 + 0.012, y0 + 1.53 + (H - y0 - 1.53) / 2); sk(D, 0.025, 0, -0.012);
  const xi0 = -D / 2 + T, xi1 = D / 2 - T, yi0 = y0, yi1 = H - T;
  box(xi1 - xi0, yi1 - yi0, 0.02, lin, 0, (yi0 + yi1) / 2, -W + 0.02, g); box(0.02, yi1 - yi0, W - 0.03, lin, xi0 + 0.01, (yi0 + yi1) / 2, zc, g); box(0.02, yi1 - yi0, W - 0.03, lin, xi1 - 0.01, (yi0 + yi1) / 2, zc, g); box(xi1 - xi0, 0.02, W - 0.03, lin, 0, yi0 + 0.01, zc, g); box(xi1 - xi0, 0.02, W - 0.03, lin, 0, yi1 - 0.01, zc, g);
  for (let i = 0; i < 4; i++) box(0.6, 0.018, 0.03, CHROME, 0, 0.7 + i * 0.42, -W + 0.05, g);
  box(0.06, 0.035, 0.6, CHROME, D / 2 + 0.04, y0 + 1.515, zc, g); for (const y of [y0 + 1.36, y0 + 1.68]) rbox(0.07, 0.07, 0.25, 0.02, CHROME, D / 2 + 0.06, y, zc + 0.3, g);
  g.bulb = mesh(new THREE.SphereGeometry(0.05, 16, 10), new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffc870', emissiveIntensity: 1.6 }), xi1 - 0.07, yi1 - 0.9, -W + 0.12, g);
  return g;
}
// ---------------------------------------------------------------- earth
export function soilTex() {
  return ctex(2048, 2048, (c, w, h) => {
    const R = rng(11), bands = [[0, '#4f321c'], [0.05, '#6f4626'], [0.22, '#8a5a30'], [0.42, '#a66a34'], [0.62, '#8d5a30'], [0.66, '#5d4a3e'], [1, '#4c4038']];
    for (let i = 0; i < bands.length - 1; i++) { const g = c.createLinearGradient(0, bands[i][0] * h, 0, bands[i + 1][0] * h); g.addColorStop(0, bands[i][1]); g.addColorStop(1, bands[i + 1][1]); c.fillStyle = g; c.fillRect(0, bands[i][0] * h, w, (bands[i + 1][0] - bands[i][0]) * h + 1); }
    for (let i = 0; i < 90000; i++) { const x = R() * w, y = R() * h, r = 0.8 + 3.2 * R() * R(), d = R(); c.fillStyle = d < 0.45 ? `rgba(30,12,4,${0.15 + 0.3 * R()})` : d < 0.8 ? `rgba(214,140,72,${0.1 + 0.25 * R()})` : `rgba(240,200,140,${0.1 + 0.2 * R()})`; c.beginPath(); c.ellipse(x, y, r * 1.3, r, R() * 3, 0, 7); c.fill(); }
    for (let i = 0; i < 1500; i++) { const x = R() * w, y = (0.03 + 0.97 * R()) * h, r = 3 + 9 * R() * R(); c.fillStyle = 'rgba(20,8,2,.5)'; c.beginPath(); c.ellipse(x + 2, y + 3, r * 1.3, r, 0, 0, 7); c.fill(); c.fillStyle = ['#c9a878', '#a98a66', '#d8bd94', '#8c6a4a'][i % 4]; c.beginPath(); c.ellipse(x, y, r * 1.25, r * 0.9, R() * 3, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,210,.3)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.3, r * 0.6, r * 0.35, 0, 0, 7); c.fill(); }
  });
}
export function soilFace(par) {
  const g = new THREE.Group(); par.add(g); const t = soilTex(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  const m = std('#ffffff', { map: t, bumpMap: t, bumpScale: 3, roughness: 0.95 }); m.color.setRGB(1.5, 1.65, 1.75);
  g.full = mesh(new THREE.PlaneGeometry(36, 12), m, 0, -6, 0, g);
  { const s = new THREE.Shape([new THREE.Vector2(-18, -12), new THREE.Vector2(18, -12), new THREE.Vector2(18, 0), new THREE.Vector2(-18, 0)]); s.holes.push(new THREE.Path([[-1.2, -1.6], [-1.2, -0.3], [1.2, -0.3], [1.2, -1.6]].map((p) => new THREE.Vector2(...p)))); const q = new THREE.ShapeGeometry(s), uv = q.attributes.uv, p = q.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 18) / 36, (p.getY(i) + 12) / 12); g.holed = mesh(q, m, 0, 0, 0, g); }
  const sg = new THREE.IcosahedronGeometry(1, 3), sm = std('#c8b49a', { roughness: 0.7 }), im = new THREE.InstancedMesh(sg, sm, 240), M = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let n = 0;
  for (let i = 0; i < 400 && n < 240; i++) { const x = -9 + 18 * hash(i * 1.9), y = -0.5 - 9 * hash(i * 3.7), r = 0.03 + 0.14 * hash(i * 5.1) ** 2; if (Math.abs(x) < 1.6 && y > -2.2) continue;
    M.compose(v3(x, y, 0), q.setFromEuler(new THREE.Euler(0, 0, hash(i) * 3)), v3(r * 1.5, r, r * 0.6)); im.setMatrixAt(n, M); im.setColorAt(n++, col.set(['#c9b495', '#a38e78', '#dcc8a8', '#8a7a6c'][i % 4])); }
  im.count = n; im.castShadow = im.receiveShadow = true; g.add(im);
  const rm = std('#c39a66', { roughness: 0.9 });
  for (let i = 0; i < 150; i++) { const x = -9 + 18 * hash(i * 2.3 + 1), L = 0.15 + 0.45 * hash(i * 4.1), pts = []; for (let k = 0; k <= 5; k++) pts.push(v3(x + (hash(i + k * 7) - 0.5) * 0.16 * k * 0.6, -L * k / 5, 0.012)); if (Math.abs(x) < 1.75) continue; const b = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.006 + 0.008 * hash(i), 4), rm, 0, 0, 0, g); b.castShadow = false; }
  return g;
}
export function dirtMat(rep = [1, 1]) { const t = ctex(1024, 1024, (c, w, h) => { const R = rng(5); c.fillStyle = '#75431f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { const r = 0.8 + 3 * R() * R(); c.fillStyle = R() < 0.5 ? `rgba(34,14,4,${0.15 + 0.3 * R()})` : `rgba(206,134,70,${0.1 + 0.25 * R()})`; c.beginPath(); c.arc(R() * w, R() * h, r, 0, 7); c.fill(); } for (let i = 0; i < 260; i++) { const r = 3 + 6 * R(); c.fillStyle = ['#c9a878', '#a98a66', '#8c6a4a'][i % 3]; c.beginPath(); c.ellipse(R() * w, R() * h, r * 1.2, r, R() * 3, 0, 7); c.fill(); } }, rep); const m = std('#ffffff', { map: t, bumpMap: t, bumpScale: 3, roughness: 0.95 }); m.color.setRGB(1.45, 1.55, 1.6); return m; }
// the dirt heap over the bunker: a trapezoid (flat front on the cut face), grown by scale.y
export function mound(par) {
  const s = new THREE.Shape(); s.moveTo(-2.9, 0); s.lineTo(-2.2, 0.6); s.quadraticCurveTo(-1.85, 1, -1.5, 1); s.lineTo(1.5, 1); s.quadraticCurveTo(1.85, 1, 2.2, 0.6); s.lineTo(2.9, 0); s.closePath();
  const g = new THREE.Group(); par.add(g); mesh(new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false, curveSegments: 8 }), dirtMat([0.5, 0.5]), 0, 0, -2.6, g);
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), dirtMat(), 90), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 90; i++) { const x = -2.5 + 5 * hash(i * 1.7), top = Math.abs(x) < 1.6 ? 1 : 1 - (Math.abs(x) - 1.6) / 1.3; const r = 0.03 + 0.07 * hash(i * 3); M.compose(v3(x, top, -0.06 - 2.4 * hash(i * 5)), q.identity(), v3(r, r * 0.6, r)); im.setMatrixAt(i, M); } im.castShadow = im.receiveShadow = true; g.add(im); return g;
}
// ---------------------------------------------------------------- lumps
function lumpGeo(seed, det) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = v3(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.abs(Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 3.7 + seed * 2) * Math.sin(v.z * 3.3 + seed * 3)); const n2 = Math.abs(Math.sin(v.x * 7 + seed) * Math.sin(v.y * 6.3 + seed) * Math.sin(v.z * 7.7)); v.multiplyScalar(0.84 + 0.26 * n + 0.14 * n2); p.setXYZ(i, v.x, v.y, v.z); }
  // an icosahedron is non-indexed: smooth normals from the displaced radial field
  const nrm = new Map(), k = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const a = nrm.get(k(i)) || v3(0, 0, 0); a.x += N.getX(i); a.y += N.getY(i); a.z += N.getZ(i); nrm.set(k(i), a); } for (let i = 0; i < p.count; i++) { const a = nrm.get(k(i)).clone().normalize(); N.setXYZ(i, a.x, a.y, a.z); } return g; }
export function lumps(n, { color = '#6a4a3c', crack = 1, seed = 1, scale = 1, det = 5 } = {}) {
  const m = inject(std(color, { roughness: 0.95 }), { uCrack: U993.crack }, `{ float n = fb(vW993*${(0.3 / scale).toFixed(4)}); diffuseColor.rgb *= .55+.95*n; }`,
    crack ? `{ float n = fb(vW993*${(0.25 / scale).toFixed(4)}+7.); float c = smoothstep(.05,.0,abs(n-.5)); float dn = clamp(-vNormal.y*.5+.5,0.,1.); totalEmissiveRadiance += vec3(1.,.3,.05)*uCrack*${crack.toFixed(2)}*(c*1.2+pow(dn,3.)*.3); }` : '');
  const im = new THREE.InstancedMesh(lumpGeo(seed, det), m, n); im.frustumCulled = false; im.castShadow = im.receiveShadow = true;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  im.put = (i, x, y, z, s, r = 0) => { M.compose(v3(x, y, z), q.setFromEuler(e.set(r, hash(i) * 6.28 + r, hash(i + 5) * 6.28)), v3(s, s * (0.85 + 0.2 * hash(i + 9)), s)); im.setMatrixAt(i, M); };
  return im;
}
// the mushroom cloud, about 110 m tall at k = 1
export function mushroom(par) {
  const NS = 60, NC = 190, NB = 50, im = lumps(NS + NC + NB, { color: '#9a6248', crack: 1, seed: 2, scale: 10 }); par.add(im); im.castShadow = im.receiveShadow = false;
  im.set = (k, t) => { const H = 78 * k; let i = 0;
    for (let j = 0; j < NS; j++) { const u = j / NS, a = j * 2.4 + t * 0.15, r = 6 + 5 * Math.abs(u - 0.45) ** 1.5 * 3; im.put(i++, Math.cos(a) * r * 0.65 * k, u * H, Math.sin(a) * r * 0.65 * k, (4.5 + 3 * hash(j)) * k, t * 0.2); }
    for (let j = 0; j < NC; j++) { const a = j * 2.39996, th = hash(j * 3.3) * 6.283 - t * 0.5, R = 24, rr = 13; let x, y, z;
      if (j % 4 === 0) { const b = hash(j * 1.3) * 1.35, rd = 30 * k; x = Math.cos(a) * rd * Math.sin(b); z = Math.sin(a) * rd * Math.sin(b); y = H + 19 * k * Math.cos(b); }
      else { const q = (R + rr * Math.cos(th)) * k; x = Math.cos(a) * q; z = Math.sin(a) * q; y = H + rr * Math.sin(th) * 0.8 * k; }
      im.put(i++, x, y, z, (5 + 5 * hash(j * 7)) * k, t * 0.15 + j); }
    for (let j = 0; j < NB; j++) { const a = j / NB * 6.283, r = (26 + 16 * hash(j)) * (0.5 + 0.8 * k); im.put(i++, Math.cos(a) * r, 2 + 3 * hash(j + 3), Math.sin(a) * r, (4 + 4 * hash(j + 1)) * k, t * 0.3); }
    im.instanceMatrix.needsUpdate = true; };
  return im;
}
export function dust(par, n, scale) { const im = lumps(n, { color: '#c8955c', crack: 0, seed: 5, scale }); par.add(im); return im; }
// ---------------------------------------------------------------- the vent pipe: a straight tube, its top bending over by a (0..PI)
export function pipe(par) {
  const m = new THREE.MeshStandardMaterial({ color: '#d8d2c8', metalness: 0.95, roughness: 0.25, side: THREE.DoubleSide, envMapIntensity: 1.3 }), b = mesh(new THREE.BufferGeometry(), m, 0, 0, 0, par); b.frustumCulled = false; let key = '';
  b.set = (y0, h, a, r = 0.27) => { b.visible = h > 0.02; const k = [y0, h, a].map((x) => x.toFixed(3)).join(); if (k === key || !b.visible) return; key = k; const pts = [v3(0, y0, 0), v3(0, y0 + h * 0.5, 0), v3(0, y0 + h, 0)];
    if (a > 0.02) for (let i = 1; i <= 14; i++) { const x = a * i / 14; pts.push(v3(r * (1 - Math.cos(x)), y0 + h + r * Math.sin(x), 0)); }
    const d = v3(Math.sin(a), Math.cos(a), 0), tail = (Math.PI - a) * r + 0.2, l = pts[pts.length - 1]; pts.push(l.clone().addScaledVector(d, tail * 0.5), l.clone().addScaledVector(d, tail));
    b.geometry.dispose(); b.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 120, 0.085, 20, false); };
  return b;
}
// ---------------------------------------------------------------- sky, skyline
export function clouds(scene) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww*vec4(1,1,.9998,1); }',
    fragmentShader: `uniform float uT; varying vec3 vD; ${NOISE}
      float f5(vec3 p){ float a=.5, s=0.; for(int i=0;i<6;i++){ s+=a*vn(p); p=p*2.07+1.7; a*=.5; } return s; }
      void main(){ vec3 d=normalize(vD); if(d.y<.005) discard; vec2 u=d.xz/(d.y+.22); vec3 p=vec3(u*1.5+uT*.012, 3.); float n=f5(p); float c=smoothstep(.47,.66,n); float n2=f5(p+vec3(.12,.16,.0)); float sh=clamp((n-n2)*4.+.6,0.,1.);
      vec3 col=mix(vec3(.80,.70,.72),vec3(1.,.93,.80),sh); gl_FragColor=vec4(col, c*.9*smoothstep(.005,.10,d.y)); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1700, 48, 24), m); s.renderOrder = -9; s.frustumCulled = false; s.userData.noAO = true; scene.add(s); s.u = m.uniforms; return s;
}
export function skyline(par, z = -190) {
  const t = ctex(128, 256, (c, w, h) => { c.fillStyle = '#dfd8cc'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { c.fillStyle = hash(x * 3 + y) > 0.75 ? '#ffe9b8' : '#a8927e'; c.fillRect(x, y, 8, 9); } });
  const m = std('#f6f2ec', { map: t, roughness: 0.9 }); const g = new THREE.Group(); par.add(g);
  for (let i = 0; i < 64; i++) { const x = -70 + 190 * hash(i * 2.1), k = Math.exp(-(((x - 28) / 40) ** 2)), h = 5 + 24 * k * hash(i * 3.3) + 5 * hash(i), w = 4 + 5 * hash(i * 5); const b = box(w, h, w, m, x, h / 2, z - 25 * hash(i * 7), g); b.castShadow = false; if (hash(i * 11) > 0.7) box(w * 0.5, h * 0.25, w * 0.5, m, x, h * 1.12, b.position.z, g).castShadow = false; }
  return g;
}
// ---------------------------------------------------------------- small props
export function sprayCan() { const g = new THREE.Group(); cyl(0.045, 0.045, 0.2, std('#f4ead2', { metalness: 0.3, roughness: 0.3 }), 0, 0.1, 0, g); cyl(0.046, 0.046, 0.06, std('#e84a2a'), 0, 0.1, 0, g); cyl(0.03, 0.045, 0.04, CHROME, 0, 0.22, 0, g); cyl(0.018, 0.018, 0.04, std('#222'), 0, 0.255, 0, g); return g; }
export function food() { const g = new THREE.Group(); const can = (x, z, col) => { const c = new THREE.Group(); c.position.set(x, 0, z); g.add(c); cyl(0.06, 0.06, 0.15, CHROME, 0, 0.075, 0, c); cyl(0.0612, 0.0612, 0.11, std(col), 0, 0.075, 0, c); }; can(-0.06, 0.02, '#e8472a'); can(0.09, -0.08, '#2a9a54');
  const ap = mesh(new THREE.SphereGeometry(0.06, 18, 14), std('#e0241c', { roughness: 0.3 }), 0.2, 0.058, 0.08, g); ap.scale.y = 0.92; cyl(0.004, 0.006, 0.04, std('#5a3a1c'), 0.2, 0.12, 0.08, g);
  const b = new THREE.Group(); b.position.set(-0.2, 0, 0.06); g.add(b); box(0.14, 0.1, 0.11, std('#d9a862'), 0, 0.05, 0, b); box(0.145, 0.02, 0.115, std('#b8823e'), 0, 0.05, 0, b); return g; }
export function flashlight() { const g = new THREE.Group(), m = std('#2c2a28', { metalness: 0.5, roughness: 0.35 }); cyl(0.028, 0.028, 0.17, m, 0, 0, 0, g).rotation.z = Math.PI / 2; cyl(0.05, 0.03, 0.06, m, 0.11, 0, 0, g).rotation.z = -Math.PI / 2; cyl(0.044, 0.044, 0.01, new THREE.MeshBasicMaterial({ color: '#fff2c0', toneMapped: false }), 0.142, 0, 0, g).rotation.z = Math.PI / 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.0, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(vec3(1.,.82,.45)*y*y*.5, 1.); }' })); cone.rotation.z = Math.PI / 2; cone.position.x = 0.64; cone.userData.noAO = true; g.add(cone); g.cone = cone; return g; }
export function bucket() { const g = new THREE.Group(), m = std('#b8a890', { metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide }); mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 28, 1, true), m, 0, 0.15, 0, g); cyl(0.13, 0.13, 0.01, m, 0, 0.01, 0, g); mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 28), m, 0, 0.3, 0, g).rotation.x = Math.PI / 2; cyl(0.155, 0.155, 0.01, std('#3a2a18'), 0, 0.25, 0, g); mesh(new THREE.TorusGeometry(0.17, 0.008, 6, 24, Math.PI), m, 0, 0.3, 0, g).rotation.x = 0.9; return g; }
export function plug() { const g = new THREE.Group(); rbox(0.12, 0.09, 0.09, 0.02, std('#f2ede2'), 0, 0, 0, g); for (const z of [-0.022, 0.022]) box(0.06, 0.03, 0.01, CHROME, 0.085, 0, z, g); return g; }
export function powerBox() { const g = new THREE.Group(); rbox(0.44, 0.62, 0.24, 0.02, std('#c9c0b0', { metalness: 0.4, roughness: 0.45 }), 0, 0, 0, g); box(0.4, 0.58, 0.01, std('#ddd3c4'), 0, 0, 0.122, g);
  const t = ctex(128, 128, (c) => { c.fillStyle = '#ffc21e'; c.strokeStyle = '#1a1208'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); c.moveTo(64, 10); c.lineTo(120, 112); c.lineTo(8, 112); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#1a1208'; c.beginPath(); c.moveTo(70, 34); c.lineTo(48, 74); c.lineTo(64, 74); c.lineTo(56, 104); c.lineTo(82, 64); c.lineTo(66, 64); c.closePath(); c.fill(); });
  mesh(new THREE.PlaneGeometry(0.22, 0.22), std('#fff', { map: t, transparent: true }), 0, 0.1, 0.13, g); rbox(0.03, 0.15, 0.13, 0.01, std('#f4f0e6'), -0.23, -0.14, 0, g); for (const z of [-0.022, 0.022]) box(0.01, 0.035, 0.012, std('#111'), -0.246, -0.14, z, g); return g; }
export function confetti(par, n = 420) { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.04), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); im.frustumCulled = false; im.userData.noAO = true; par.add(im); for (let i = 0; i < n; i++) im.setColorAt(i, c.set(['#ff5a3c', '#ffc93c', '#5ad06a', '#4aa8ff', '#ff7ad0', '#b07aff'][i % 6]));
  im.set = (dt) => { im.visible = dt > 0; if (!im.visible) return; for (let i = 0; i < n; i++) { const y = 7 - 2.5 * hash(i * 3) - 1.5 * Math.exp(-dt * 4) - Math.max(0, dt - 0.35 * hash(i * 7)) * (1.8 + 1.9 * hash(i * 5)); const s = y < -5 ? 0 : 1; M.compose(v3(-4.5 + 9 * hash(i * 1.1) + 0.3 * Math.sin(dt * 3 + i), y + 0.5, 0.3 + 1.6 * hash(i * 9)), q.setFromEuler(e.set(dt * 7 + i, dt * 5 + i * 2, i)), v3(s, s, s)); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; };
  return im; }
// fallout: pale glowing grains that fall from the sky; some settle on gy(x)
export function flakes(par, n = 520) { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.02, 1), new THREE.MeshStandardMaterial({ color: '#e9f0c8', emissive: '#b8e060', emissiveIntensity: 0.5 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(); im.frustumCulled = false; im.userData.noAO = true; par.add(im);
  im.set = (t, { on = 1, x0 = -5, x1 = 5, top = 6, gy = () => 0, z0 = -3, z1 = -0.1, sc = 1, settle = 0.4 } = {}) => { im.visible = on > 0; if (!im.visible) return; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(i * 1.7)) + (hash(i * 9.9) < settle ? 0 : 0.08 * Math.sin(t * 2 + i)), z = lerp(z0, z1, hash(i * 3.1)), g = gy(x); let y; if (hash(i * 9.9) < settle) y = Math.max(g + 0.015, g + top * (0.3 + hash(i * 5.3) * 1.3) - t * 2.2); else { y = (top * hash(i * 5.3) - t * (0.9 + 0.5 * hash(i * 7.7))) % top; y = g + (y < 0 ? y + top : y); } const s = i / n < on ? sc * (0.7 + 0.7 * hash(i * 2.2)) : 0; M.compose(v3(x, y, z), q, v3(s, s, s)); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; };
  return im; }
// wavy green rays: tubes drawn from the top down by k
export function rays(par, n, from, to, r = 0.016, color = '#7dff3a') { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.9 }), g = new THREE.Group(); par.add(g); const L = [];
  for (let i = 0; i < n; i++) { const a = from(i), b = to(i), pts = []; for (let k = 0; k <= 26; k++) { const u = k / 26, p = a.clone().lerp(b, u); p.x += 0.06 * Math.sin(u * 16 + i); pts.push(p); } const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 8), m); t.userData.noAO = true; g.add(t); L.push(t); }
  g.set = (k, op = 1) => { g.visible = k > 0.01 && op > 0.01; m.opacity = 0.9 * op; L.forEach((t, i) => { const q = clamp(k * 1.5 - 0.5 * i / n), c = t.geometry.index.count; t.geometry.setDrawRange(0, Math.floor(c * q / 6) * 6); }); }; g.set(0); return g; }
// ---------------------------------------------------------------- the 2D overlay
export function overlay() {
  const stage = document.getElementById('stage'), before = document.getElementById('flash'), cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' }); stage.insertBefore(cv, before);
  const g = cv.getContext('2d'); const o = { g, canvas: cv, clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, 1080, 1920); } };
  const FONT = 'ITTInter, Poppins, Arial Black, sans-serif';
  o.text = (s, x, y, px, fill, stroke = '#1a0d04', lw = 14) => { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); };
  o.dead = (k) => { if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k * 5); const v = g.createRadialGradient(540, 860, 300, 540, 960, 1150); v.addColorStop(0, 'rgba(30,14,8,.45)'); v.addColorStop(1, 'rgba(150,20,6,.66)'); g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
    const s = 0.7 + 0.3 * Math.min(1, k * 4) + 0.12 * Math.sin(Math.min(1, k * 3) * Math.PI); g.translate(540, 760); g.scale(s, s); g.beginPath(); g.arc(0, 0, 165, 0, 7); g.fillStyle = '#fff6ea'; g.fill(); g.beginPath(); g.arc(0, 0, 148, 0, 7); g.fillStyle = '#ee2f17'; g.fill();
    g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(0, -18, 78, 0, 7); g.fill(); g.beginPath(); g.roundRect(-46, 30, 92, 62, 16); g.fill(); g.fillStyle = '#ee2f17'; for (const x of [-32, 32]) { g.beginPath(); g.ellipse(x, -14, 22, 25, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 14); g.lineTo(-12, 36); g.lineTo(12, 36); g.closePath(); g.fill(); for (const x of [-20, 0, 20]) g.fillRect(x - 4, 58, 8, 36);
    o.text('DEAD', 0, 260, 150, '#fff6ea', '#c21d08', 26); g.restore(); };
  o.circle = (x, y, r, k, col = '#ffc93c', w = 9) => { if (k <= 0) return; g.save(); g.lineCap = 'round'; for (const [c, l] of [['rgba(40,20,0,.45)', w + 5], [col, w]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, -1.6, -1.6 + 6.2832 * Math.min(1, k)); g.stroke(); } g.restore(); };
  o.no = (x, y, r, k) => { if (k <= 0) return; o.circle(x, y, r, k, '#ff3a1e', 14); g.save(); g.strokeStyle = '#ff3a1e'; g.lineWidth = 14; g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x - r * 0.7 + 1.4 * r * k, y - r * 0.7 + 1.4 * r * k); g.stroke(); g.restore(); };
  o.arrow = (x0, y0, x1, y1, k, col) => { if (k <= 0) return; const x = lerp(x0, x1, Math.min(1, k)), y = lerp(y0, y1, Math.min(1, k)), a = Math.atan2(y1 - y0, x1 - x0); g.save(); for (const [c, w] of [['rgba(60,24,0,.4)', 22], [col, 13]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x - 30 * Math.cos(a), y - 30 * Math.sin(a)); g.stroke(); } g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(4, 0); g.lineTo(-44, -26); g.lineTo(-44, 26); g.closePath(); g.fill(); g.restore(); };
  o.o2 = (x, y, k, v) => { g.save(); g.globalAlpha = k; o.text('O2', x, y - 190, 58, '#fff6ea'); g.beginPath(); g.roundRect(x - 44, y - 150, 88, 320, 24); g.fillStyle = 'rgba(40,30,24,.8)'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff6ea'; g.stroke(); const h = Math.max(2, 292 * v); g.beginPath(); g.roundRect(x - 30, y + 156 - h, 60, h, Math.min(14, h / 2)); g.fillStyle = v > 0.5 ? '#3cc84a' : v > 0.22 ? '#ffb020' : '#ff3a1e'; g.fill(); g.restore(); };
  o.day = (n, k) => { g.save(); g.globalAlpha = k; g.translate(848, 400); g.beginPath(); g.roundRect(-140, -115, 280, 245, 26); g.fillStyle = '#fff6ea'; g.fill(); g.beginPath(); g.roundRect(-140, -115, 280, 82, [26, 26, 0, 0]); g.fillStyle = '#ee3f1c'; g.fill(); o.text('DAY', 0, -70, 56, '#fff6ea', 'rgba(0,0,0,0)', 0.1); o.text(String(n), 0, 52, 120, '#ee3f1c', '#3a1206', 10); g.restore(); };
  o.note = (x, y, k, s = 1) => { g.save(); g.globalAlpha = k; g.translate(x, y); g.scale(s, s); for (const [c, w] of [['#4a2600', 18], ['#ffc93c', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-18, 26); g.lineTo(-18, -40); g.lineTo(32, -54); g.lineTo(32, 14); g.stroke(); g.fillStyle = c; for (const [a, b] of [[-32, 28], [18, 16]]) { g.beginPath(); g.ellipse(a, b, 17, 12, -0.3, 0, 7); g.fill(); } } g.restore(); };
  o.censored = (x, y, k) => { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(-0.06); const s = 0.6 + 0.4 * Math.min(1, k) + 0.15 * Math.sin(Math.min(1, k) * Math.PI); g.scale(s, s); g.fillStyle = '#0d0a08'; g.fillRect(-250, -70, 500, 140); o.text('CENSORED', 0, 4, 84, '#ff4a24', '#300800', 6); g.restore(); };
  return o;
}

// an M1-style helmet on the brim plane (the episode scales it to the head: dome radii 0.15 x 0.123 x 0.168 m)
export function helmet(col) { const g = new THREE.Group(), m = std(col, { metalness: 0.15, roughness: 0.7, side: THREE.DoubleSide });
  const d = mesh(new THREE.SphereGeometry(0.15 * S, 32, 16, 0, 6.2832, 0, Math.PI / 2), m, 0, 0, 0, g); d.scale.set(1, 0.82, 1.12);
  const sk = mesh(new THREE.CylinderGeometry(0.15 * S, 0.163 * S, 0.035 * S, 36, 1, true), m, 0, -0.016 * S, 0, g); sk.scale.z = 1.12;
  const br = mesh(new THREE.CylinderGeometry(0.155 * S, 0.175 * S, 0.012 * S, 36, 1, true), m, 0, -0.036 * S, 0.006 * S, g); br.scale.z = 1.14;
  const st = mesh(new THREE.TorusGeometry(0.152 * S, 0.006 * S, 6, 36), std('#4a4426'), 0, 0.012 * S, 0, g); st.rotation.x = Math.PI / 2; st.scale.y = 1.12; return g; }
