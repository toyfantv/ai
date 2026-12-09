// ep945 sets: a ballpoint pen (Bic-like clear hex barrel), its brass tip whole or cut in half (ink channel + steel ball),
// an ink drop off the cartridge, macro skin with a blue dot, a skin cross-section with an ink cloud, immune cells
// (macrophages) among collagen fibres, and an x-ray arm with a lymph vessel. All procedural; pure functions of t.
import * as THREE from 'three';
import { clamp, lerp, smooth, rng } from './core.js';

const PI = Math.PI;
// ---------- noise
const hh = (x, y, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function n2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hh(i, j), hh(i + 1, j), u), lerp(hh(i, j + 1), hh(i + 1, j + 1), u), v) * 2 - 1;
}
export function n3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = e * e * (3 - 2 * e);
  const a = lerp(lerp(hh(i, j, k), hh(i + 1, j, k), u), lerp(hh(i, j + 1, k), hh(i + 1, j + 1, k), u), v);
  const b = lerp(lerp(hh(i, j, k + 1), hh(i + 1, j, k + 1), u), lerp(hh(i, j + 1, k + 1), hh(i + 1, j + 1, k + 1), u), v);
  return lerp(a, b, w) * 2 - 1;
}
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const noAO = (m) => { m.userData.noAO = true; return m; };

// ---------- materials
export const M = {
  brass: phys({ color: '#e0b765', metalness: 1, roughness: 0.28 }),
  brassCut: phys({ color: '#e7c27a', metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide }),
  steel: phys({ color: '#f2f2f4', metalness: 1, roughness: 0.08 }),
  ink: phys({ color: '#1630c4', roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }),
  inkDeep: phys({ color: '#0f1f8a', roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide }),
  blue: phys({ color: '#1d44e0', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.93 }),
  clear: phys({ color: '#e6f3ff', roughness: 0.04, metalness: 0, clearcoat: 0.6, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, specularIntensity: 1 }),
  tube: phys({ color: '#dde8f4', roughness: 0.18, clearcoat: 0.6, transparent: true, opacity: 0.14, depthWrite: false }),
};

// ---------- pen: local +y is the axis, the ball's centre at the origin
const OUT = [[0.001, -0.5], [0.42, 0.3], [0.5, 0.45], [1.2, 2.7], [1.2, 3.3]];
const INN = [[0.4, 0.32], [0.3, 0.55], [0.16, 0.75], [0.16, 1.5], [0.55, 1.9], [0.6, 3.3]];
const V2 = (a) => a.map(([r, y]) => new THREE.Vector2(r, y));
export function pen() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 24), M.steel));
  const br = new THREE.Mesh(new THREE.LatheGeometry(V2(OUT.slice(1)), 64), M.brass); g.add(br);
  const cone = new THREE.Mesh(new THREE.LatheGeometry(V2([[1.0, 2.75], [1.3, 3.0], [3.3, 9.0], [3.4, 9.6]]), 64), M.blue); g.add(cone);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 70, 6, 1, true), M.clear); bar.position.y = 9.4 + 35; bar.renderOrder = 2; g.add(bar);
  for (const [y, s] of [[9.4, 1], [79.4, 1]]) { const cap = new THREE.Mesh(new THREE.RingGeometry(1.25, 3.7, 6), M.clear); cap.rotation.x = -PI / 2 * s; cap.position.y = y; cap.renderOrder = 2; g.add(cap); }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 70, 32, 1, true), M.tube); tube.position.y = 9 + 35; tube.renderOrder = 1; g.add(tube);
  const inkc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 66, 32), M.ink); inkc.position.y = 9 + 33; g.add(inkc);
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 8, 32), M.blue); plug.position.y = 80.5; g.add(plug);
  const plug2 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 6, 24), M.blue); plug2.position.y = 74; g.add(plug2);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent || o.material === M.blue; o.receiveShadow = true; if (o.material.transparent) noAO(o.material); } });
  return g;
}

// the brass tip alone, whole or cut in half (the cut faces +z). Ball centre at the origin, axis +y
export function tip(cut) {
  const g = new THREE.Group(), half = cut ? [PI / 2, PI] : [0, 2 * PI];
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), M.steel));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(V2(OUT.slice(1)), 96, ...half), cut ? M.brassCut : M.brass));
  const up = 3.3, wide = [[1.2, up], [1.2, 12]];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(V2(wide), 96, ...half), cut ? M.brassCut : M.brass));
  if (cut) {
    g.add(new THREE.Mesh(new THREE.LatheGeometry(V2(INN), 96, ...half), M.brassCut));
    // the cut faces: brass between the inner and outer profiles, both sides; ink in the channel
    const rOut = (y) => { for (let i = 1; i < OUT.length; i++) if (y <= OUT[i][1]) { const [r0, y0] = OUT[i - 1], [r1, y1] = OUT[i]; return lerp(r0, r1, clamp((y - y0) / (y1 - y0))); } return 1.2; };
    const rIn = (y) => { for (let i = 1; i < INN.length; i++) if (y <= INN[i][1]) { const [r0, y0] = INN[i - 1], [r1, y1] = INN[i]; return lerp(r0, r1, clamp((y - y0) / (y1 - y0))); } return 0.6; };
    const ys = []; for (let y = 0.32; y <= 12.001; y += y < 3.4 ? 0.05 : 0.5) ys.push(y);
    for (const s of [1, -1]) {
      const sh = new THREE.Shape(); sh.moveTo(s * 0.41, 0.31);
      for (const y of ys) sh.lineTo(s * (y > 3.3 ? 1.2 : rOut(y)), y);
      for (const y of [...ys].reverse()) sh.lineTo(s * (y > 3.3 ? 0.6 : rIn(y)), y);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.brassCut); m.position.z = 0.002; g.add(m);
    }
    const ink = new THREE.Shape(); const yi = ys.filter((y) => y >= 0.55); ink.moveTo(-rIn(0.55) + 0.01, 0.55);
    for (const y of yi) ink.lineTo(-(y > 3.3 ? 0.6 : rIn(y)) + 0.01, y);
    for (const y of [...yi].reverse()) ink.lineTo((y > 3.3 ? 0.6 : rIn(y)) - 0.01, y);
    const im = new THREE.Mesh(new THREE.ShapeGeometry(ink), M.inkDeep); im.position.z = 0.004; g.add(im);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.505, 48, 16, 0, 2 * PI, 0, 0.75), M.ink); g.add(cap);   // wet ink on the ball's top
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return g;
}

// ---------- ink drop off the cartridge: the nozzle at the origin, pointing down (-y)
export function dropRig() {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 30, 48, 1, true), M.tube); t.position.y = 15 + 0.9; t.renderOrder = 1; g.add(t);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 30, 48), M.ink); core.position.y = 15.5; g.add(core);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 1.2, 64), phys({ color: '#c8ccd4', metalness: 1, roughness: 0.25 })); ring.position.y = 0.6; g.add(ring);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.45, 16, 64), ring.material); lip.rotation.x = PI / 2; lip.position.y = 0.05; g.add(lip);
  const drop = new THREE.Mesh(new THREE.BufferGeometry(), M.ink); drop.castShadow = true; g.add(drop);
  const smax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k); return lerp(b, a, h) + k * h * (1 - h); };
  const set = (t) => {   // t: seconds from the shot start
    const K = [[0, 0.75, 0.15, 1.05], [0.55, 1.0, 0.7, 1.0], [1.25, 1.55, 2.1, 0.8], [1.8, 1.85, 3.6, 0.55], [2.2, 1.9, 5.4, 0.22], [2.36, 1.9, 6.6, 0.07]];
    let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const [a, R0, c0, n0] = K[i], [b, R1, c1, n1] = K[i + 1], u = smooth(0, 1, (t - a) / (b - a));
    const R = lerp(R0, R1, u); let c = lerp(c0, c1, u); const n = lerp(n0, n1, u); const fall = Math.max(0, t - 2.36); c += 40 * fall * fall + 4 * fall;
    const pts = [], bot = c + R * 1.15, N = 90;
    for (let k = 0; k <= N; k++) {
      const y = -bot * (k / N), yy = y + c, Rv = yy < 0 ? R * 1.15 : R, bulb = R * Math.sqrt(Math.max(0, 1 - (yy / Rv) ** 2));
      const neck = fall > 0 && -y > 6.6 ? 0 : lerp(1.15, n, smooth(0, Math.min(1.4, c * 0.5), -y)) * (1 - smooth(c, c + R * 0.6, -y));
      pts.push(new THREE.Vector2(Math.max(0.0005, fall > 0 && -y > 6.6 ? bulb : smax(neck, bulb, 0.35)), y));
    }
    pts[pts.length - 1].x = 0.0005;
    drop.geometry.dispose(); drop.geometry = new THREE.LatheGeometry(pts, 64);
  };
  return { g, set };
}

// ---------- skin
export function skinTextures() {
  const R = rng(945), N = 84, S = 1024, cell = S / N, P = [];
  for (let j = 0; j <= N; j++) { P.push([]); for (let i = 0; i <= N; i++) P[j].push([(i + (R() - 0.5) * 0.7) * cell, (j + (R() - 0.5) * 0.7) * cell]); }
  const net = (x, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [a, b] = P[j][i]; x.moveTo(a, b); x.lineTo(...P[j][i + 1]); x.moveTo(a, b); x.lineTo(...P[j + 1][i]); if (R() < 0.35) { x.moveTo(a, b); x.lineTo(...P[j + 1][i + 1]); } } x.stroke(); };
  const map = canvasTex(S, S, (x) => {
    x.fillStyle = '#e9e1dc'; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 260; k++) { const r = 20 + R() * 90, X = R() * S, Y = R() * S, g = x.createRadialGradient(X, Y, 0, X, Y, r); const d = R() < 0.5; g.addColorStop(0, d ? 'rgba(150,120,110,0.16)' : 'rgba(255,250,245,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    net(x, 'rgba(120,85,70,0.22)', 1.1);
    for (let k = 0; k < 2600; k++) { x.fillStyle = R() < 0.7 ? 'rgba(90,60,50,0.4)' : 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(R() * S, R() * S, 0.8 + R() * 1.8, 0, 7); x.fill(); }
  });
  const bump = canvasTex(S, S, (x) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 900; k++) { const r = 6 + R() * 26, X = R() * S, Y = R() * S, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, R() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    net(x, 'rgba(0,0,0,0.45)', 1.6);
    for (let k = 0; k < 1600; k++) { x.fillStyle = 'rgba(0,0,0,0.7)'; x.beginPath(); x.arc(R() * S, R() * S, 1 + R() * 1.6, 0, 7); x.fill(); }
  }, false);
  return { map, bump };
}
// a skin material with a blue dot (uniforms uDot strength, uDotR radius in world units) at the world origin
export function skinMat(tx) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#e7a68a', map: tx.map, bumpMap: tx.bump, bumpScale: 1.4, roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color('#ffd0b8'), sheenRoughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const u = { uDot: { value: 0 }, uDotR: { value: 0.6 } }; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float uDot, uDotR;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 p = vWP.xz; float d = length(p) / uDotR; float nz = vn(p * 7.0) * 0.5 + vn(p * 19.0) * 0.5;
        float a = smoothstep(1.0, 0.35, d + (nz - 0.5) * 0.45) + smoothstep(0.45, 0.0, d) * 0.4;
        a += step(0.86, vn(p * 26.0)) * smoothstep(1.9, 0.9, d) * 0.5;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.015, 0.025, 0.2), clamp(a * uDot, 0.0, 0.97)); }`);
  };
  return m;
}
// the skin surface: big wrinkles, lumps, a dome; dent(depth, sigma, at) presses a dimple
export function skinSurface(mat, size = 120, seg = 320) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-PI / 2);
  const base = Float32Array.from(geo.attributes.position.array), pos = geo.attributes.position, H = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], z = base[i * 3 + 2];
    H[i] = 0.55 * Math.sin(0.85 * (x * 0.25 + z * 0.97) + 1.3 * n2(x * 0.12 + 7, z * 0.12)) + 0.42 * n2(x * 0.45, z * 0.45) + 0.13 * n2(x * 1.5 + 3, z * 1.5) - 0.0035 * (x * x + z * z);
  }
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 2.2);
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = mesh.castShadow = true;
  let last = null;
  const dent = (D = 0, sig = 2, ax = 0, az = 0) => {
    const key = `${D.toFixed(4)}`; if (key === last) return; last = key;
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], r2 = (x - ax) ** 2 + (z - az) ** 2; pos.array[i * 3 + 1] = H[i] - D * Math.exp(-r2 / (sig * sig)) + D * 0.12 * Math.exp(-r2 / (4 * sig * sig)) * (r2 > sig * sig ? 1 : 0); }
    pos.needsUpdate = true; geo.computeVertexNormals();
  };
  dent(0);
  const h0 = H[(seg / 2) * (seg + 1) + seg / 2];
  return { mesh, dent, h0 };
}

// ---------- cross-section block of skin (front face at z=0, top at y=0), ink cloud overlay (uK grows it)
export function section(tx, skinM) {
  const g = new THREE.Group(), Wd = 40, Hd = 18, Dp = 24;
  const front = canvasTex(1024, 460, (x, w, h) => {
    const R = rng(77), ep = h * 0.035;
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9998c'); gr.addColorStop(0.7, '#c98276'); gr.addColorStop(1, '#bf7a6c'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 220; k++) { x.strokeStyle = R() < 0.5 ? 'rgba(240,190,180,0.45)' : 'rgba(160,90,85,0.35)'; x.lineWidth = 1 + R() * 2.5; const y0 = ep + R() * h * 0.8, a = R() * 8; x.beginPath(); x.moveTo(-10, y0); for (let X = 0; X <= w + 20; X += 20) x.lineTo(X, y0 + Math.sin(X * 0.02 + a) * 6 + Math.sin(X * 0.007 + a * 2) * 10); x.stroke(); }
    x.fillStyle = '#efc9b0'; x.fillRect(0, 0, w, ep); x.fillStyle = 'rgba(150,90,80,0.6)'; x.fillRect(0, ep, w, 2.5);
    // fat: yellow polygons along the bottom
    const fy = h * 0.83; for (let i = 0; i < 70; i++) { const cx = i * 16 + R() * 6, cy = fy + 18 + (i % 2) * 24 + R() * 10, r = 13 + R() * 6; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + R() * 0.3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9); } x.closePath(); x.fillStyle = '#e8d692'; x.fill(); x.strokeStyle = '#b39d55'; x.lineWidth = 2.5; x.stroke(); }
    const fg = x.createLinearGradient(0, fy - 12, 0, fy + 10); fg.addColorStop(0, 'rgba(201,130,118,1)'); fg.addColorStop(1, 'rgba(201,130,118,0)'); x.fillStyle = fg; x.fillRect(0, fy - 12, w, 22);
  });
  front.wrapS = front.wrapT = THREE.ClampToEdgeWrapping;
  const side = new THREE.MeshStandardMaterial({ color: '#c98276', roughness: 0.6 });
  const fm = new THREE.MeshPhysicalMaterial({ map: front, roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: new THREE.Color('#ffc8b8') });
  const top = skinM.clone(); top.userData.u = skinM.userData.u; top.onBeforeCompile = skinM.onBeforeCompile; top.color.set('#efc0a8');
  const box = new THREE.Mesh(new THREE.BoxGeometry(Wd, Hd, Dp), [side, side, top, side, fm, side]);
  box.position.set(0, -Hd / 2, -Dp / 2); box.receiveShadow = box.castShadow = true; g.add(box);
  // the top as a thin lumpy slab: the skin texture, slightly raised
  const inkM = noAO(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 1 }, uC: { value: new THREE.Vector2(0, 0) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uK; uniform vec2 uC;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ return vn(p)*0.5 + vn(p*2.1)*0.27 + vn(p*4.3)*0.15 + vn(p*9.1)*0.08; }
      void main(){
        vec2 q = vP - uC; float R = mix(0.3, 13.0, uK);
        float d = length(q * vec2(0.85, 1.25)) / R + (fbm(q * 0.55 + 3.0) - 0.5) * 0.7;
        float a = smoothstep(1.0, 0.45, d) * smoothstep(-15.0, -13.5, vP.y);
        vec3 c = mix(vec3(0.07, 0.1, 0.45), vec3(0.03, 0.04, 0.26), smoothstep(0.75, 0.0, d));
        vec2 g = floor(vP * 1.6); float sp = step(0.93, h21(g)) * smoothstep(0.32, 0.12, length(fract(vP * 1.6) - 0.5)) * smoothstep(1.5, 0.6, d);
        gl_FragColor = vec4(mix(c, vec3(0.01, 0.01, 0.08), sp), clamp(a * 0.97 + sp * 0.9, 0.0, 1.0));
      }` }));
  const ink = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Hd), inkM); ink.position.set(0, -Hd / 2, 0.01); ink.renderOrder = 3; g.add(ink);
  return { g, inkM };
}

// ---------- tissue: pink background, collagen fibres, macrophages
export function tissue() {
  const g = new THREE.Group(), R = rng(31);
  const bgt = canvasTex(2048, 1024, (x, w, h) => {
    x.fillStyle = '#c4827d'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 700; k++) { const r = 20 + R() * 70, X = R() * w, Y = R() * h, gg = x.createRadialGradient(X, Y, 0, X, Y, r); gg.addColorStop(0, R() < 0.5 ? 'rgba(236,170,160,0.35)' : 'rgba(150,80,80,0.3)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    for (let k = 0; k < 6000; k++) { x.fillStyle = R() < 0.5 ? 'rgba(245,200,190,0.35)' : 'rgba(140,70,70,0.3)'; x.beginPath(); x.arc(R() * w, R() * h, 1 + R() * 3, 0, 7); x.fill(); }
  });
  const bg = new THREE.Mesh(new THREE.SphereGeometry(150, 64, 32), new THREE.MeshBasicMaterial({ map: bgt, side: THREE.BackSide, fog: false })); noAO(bg.material); bg.userData.noAO = true; g.add(bg);
  const fm = phys({ color: '#efc4b6', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.5, sheenColor: new THREE.Color('#ffe0d8') });
  for (let i = 0; i < 28; i++) {
    const p0 = new THREE.Vector3((R() - 0.5) * 70, (R() - 0.5) * 50, -6 - R() * 40), d = new THREE.Vector3(R() - 0.5, (R() - 0.5) * 0.7, (R() - 0.5) * 0.6).normalize();
    const pts = []; for (let k = -3; k <= 3; k++) pts.push(p0.clone().addScaledVector(d, k * 14).add(new THREE.Vector3((R() - 0.5) * 3, (R() - 0.5) * 3, (R() - 0.5) * 3)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.7 + R() * 0.6, 16), fm); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}
const memM = () => noAO(phys({ color: '#f6e2ee', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false, iridescence: 0.3 }));
const nucM = phys({ color: '#9a82d6', roughness: 0.35, clearcoat: 0.6, transparent: true, opacity: 0.88 });
const chunkM = phys({ color: '#2f58ff', roughness: 0.18, clearcoat: 1, emissive: '#0a1a80', emissiveIntensity: 0.25 });
const granM = phys({ color: '#f2f060', roughness: 0.3, emissive: '#6a6a10', emissiveIntensity: 0.3 });
function blobGeo(r, det, seed, amp) { const geo = new THREE.IcosahedronGeometry(r, det), p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + amp * n3(v.x / r * 1.6 + seed, v.y / r * 1.6, v.z / r * 1.6); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
// a macrophage of radius R holding nChunks ink chunks; .set(t) wobbles the membrane
export function macrophage(R, seed, nChunks = 34) {
  const g = new THREE.Group(), rr = rng(seed);
  const geo = new THREE.IcosahedronGeometry(R, 24), base = Float32Array.from(geo.attributes.position.array);
  const mem = new THREE.Mesh(geo, memM()); mem.renderOrder = 4; g.add(mem);
  const inner = new THREE.Mesh(geo, mem.material.clone()); inner.material.side = THREE.BackSide; inner.material.opacity = 0.25; inner.renderOrder = 3; g.add(inner);
  const nuc = new THREE.Mesh(blobGeo(R * 0.45, 5, seed, 0.35), nucM); nuc.position.set(-R * 0.1, R * 0.05, -R * 0.15); g.add(nuc);
  const chunks = [];
  for (let i = 0; i < nChunks; i++) { const c = new THREE.Mesh(blobGeo(R * (0.07 + rr() * 0.09), 1, seed + i, 0.45), chunkM); const v = new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar(R * (0.35 + rr() * 0.45)); c.position.copy(v); c.rotation.set(rr() * 6, rr() * 6, rr() * 6); c.userData.home = v.clone(); g.add(c); chunks.push(c); }
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(blobGeo(R * 0.08, 1, seed * 3 + i, 0.4), granM); c.position.copy(new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar(R * 0.93)); g.add(c); }
  const set = (t) => { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); const d = v.clone().normalize(); const k = 1 + 0.07 * n3(d.x * 1.8 + seed, d.y * 1.8 + t * 0.35, d.z * 1.8) + 0.035 * n3(d.x * 5 + t * 0.3, d.y * 5, d.z * 5 + seed); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } p.needsUpdate = true; geo.computeVertexNormals(); };
  set(0);
  return { g, set, chunks, R };
}
export const freeInk = (n, seed) => { const rr = rng(seed), g = new THREE.Group(), L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16 + rr() * 0.12, 14, 10), chunkM); m.userData.p = new THREE.Vector3((rr() - 0.5) * 6, (rr() - 0.5) * 4.5, (rr() - 0.5) * 3); m.userData.ph = rr() * 6; g.add(m); L.push(m); } return { g, L }; };

// ---------- x-ray arm: arm hanging at x=0 (wrist y=0, shoulder y~56), torso to +x
const xray = (tint = '#d8e6f4', a0 = 0.16, a1 = 0.72) => noAO(new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { uC: { value: new THREE.Color(tint) }, uKey: { value: new THREE.Vector3(0.5, 0.6, 0.6).normalize() }, a0: { value: a0 }, a1: { value: a1 } },
  vertexShader: 'varying vec3 vN, vV, vW; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * mv; }',
  fragmentShader: `varying vec3 vN, vV, vW; uniform vec3 uC, uKey; uniform float a0, a1;
    void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); float l = 0.55 + 0.45 * max(dot(normalize(vW), uKey), 0.0);
      vec3 c = mix(uC * l, vec3(1.0, 0.96, 0.9), pow(f, 2.0) * 0.6) + vec3(0.08, 0.04, 0.0) * l;
      gl_FragColor = vec4(c, a0 + (a1 - a0) * pow(f, 1.6)); }` }));
export function arm() {
  const g = new THREE.Group();
  const prof = [[0.01, -9], [1.8, -8.6], [2.6, -6], [2.9, -2], [2.6, 0], [3.3, 6], [4.0, 14], [3.5, 25], [3.8, 27], [4.6, 38], [4.8, 48], [5.6, 56], [5.2, 60], [0.01, 62]];
  const a = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), xray()); a.scale.set(1, 1, 0.82); a.renderOrder = 6; g.add(a);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), xray()); hand.scale.set(2.4, 4.2, 1.3); hand.position.set(0.2, -7, 0); hand.renderOrder = 6; g.add(hand);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 3, 8, 16), xray()); thumb.position.set(-2.2, -6, 0.9); thumb.rotation.z = -0.4; thumb.renderOrder = 6; g.add(thumb);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(11, 26, 16, 48), xray('#cddcf0', 0.12, 0.62)); torso.scale.set(1, 1, 0.62); torso.position.set(16, 44, -1.5); torso.renderOrder = 5; g.add(torso);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 5.4, 14, 48, 1, true), xray('#c4d6ee', 0.18, 0.75)); sleeve.position.set(0.6, 50, 0); sleeve.rotation.z = 0.06; sleeve.renderOrder = 7; g.add(sleeve);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5, 10, 32), xray()); neck.position.set(18, 76, -1.5); neck.renderOrder = 5; g.add(neck);
  // the lymph vessel and nodes
  const path = new THREE.CatmullRomCurve3([[0.6, -3, 2.2], [0.9, 6, 2.6], [0.2, 16, 2.8], [0.8, 26, 2.6], [1.4, 36, 3.0], [2.2, 44, 2.8], [4.6, 51, 2.2], [6.6, 53.5, 1.4]].map((p) => new THREE.Vector3(...p)));
  const vm = new THREE.MeshStandardMaterial({ color: '#4cd630', emissive: '#3bd420', emissiveIntensity: 0.8, roughness: 0.4 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.2, 10), vm));
  const dots = [], dm = new THREE.MeshStandardMaterial({ color: '#2a62ff', emissive: '#1b48ff', emissiveIntensity: 0.9, roughness: 0.3 });
  for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), dm); g.add(d); dots.push(d); }
  const nodes = [], nr = rng(5);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(blobGeo(1.3 + nr() * 0.7, 3, i * 7, 0.3), phys({ color: '#9cf27a', emissive: '#3a8a20', emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.85 })); m.position.set(7 + (nr() - 0.5) * 4, 54 + (nr() - 0.5) * 4, 1 + (nr() - 0.5) * 2); g.add(m); nodes.push(m); }
  const set = (t, fill) => {   // t: seconds since the shot started; fill 0..1 turns the nodes blue
    dots.forEach((d, i) => { const u = ((i / dots.length) + t * 0.11) % 1; d.position.copy(path.getPointAt(u)); d.visible = u < 0.97; });
    nodes.forEach((m, i) => { const k = smooth(0, 1, fill * 1.6 - i * 0.12); m.material.color.set('#9cf27a').lerp(new THREE.Color('#6d9cff'), k); m.material.emissive.set('#3a8a20').lerp(new THREE.Color('#1a40c0'), k); });
  };
  return { g, set };
}
