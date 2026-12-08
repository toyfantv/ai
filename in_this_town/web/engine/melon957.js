// melon957: the prop kit for ep957 (The Super Football Built by Soldiers): the football that gets painted like a watermelon, the
// cartoon grenades, the melon field, the M1 / dome helmets, and a raymarched explosion. Metres, S = 3.4 units a metre.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T7 from './toaster769.js';
const { S, M, hash } = T7;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const std = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, ...o });
const sh = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };

// ---------------------------------------------------------------- textures on the sphere (equirect, matching SphereGeometry uv)
function sphereTex(w, h, f) {
  return T7.canvasTex(w, h, (c) => { const im = c.createImageData(w, h); const d = V(0, 0, 0);
    for (let j = 0; j < h; j++) { const th = (j + 0.5) / h * Math.PI, st = Math.sin(th), y = Math.cos(th);
      for (let i = 0; i < w; i++) { const ph = (i + 0.5) / w * Math.PI * 2; d.set(-Math.cos(ph) * st, y, Math.sin(ph) * st); const q = f(d, ph, th), o = (j * w + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; } }
    c.putImageData(im, 0, 0); });
}
const n3 = (x, y, z) => { const f = (a, b, c) => hash(a * 1.31 + b * 17.17 + c * 71.7); const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z, s = (k) => k * k * (3 - 2 * k), a = s(u), b = s(v), c = s(w); const L = (p, q, k) => p + (q - p) * k;
  return L(L(L(f(X, Y, Z), f(X + 1, Y, Z), a), L(f(X, Y + 1, Z), f(X + 1, Y + 1, Z), a), b), L(L(f(X, Y, Z + 1), f(X + 1, Y, Z + 1), a), L(f(X, Y + 1, Z + 1), f(X + 1, Y + 1, Z + 1), a), b), c); };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function soccerTex() {
  const g = (1 + Math.sqrt(5)) / 2, F = [];
  for (const a of [-1, 1]) for (const b of [-g, g]) F.push([V(0, a, b), 2.3274, 1], [V(a, b, 0), 2.3274, 1], [V(b, 0, a), 2.3274, 1]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) F.push([V(a, b, c), 2.2673, 0]);
  for (const a of [-1 / g, 1 / g]) for (const b of [-g, g]) F.push([V(b, a, 0), 2.2673, 0], [V(0, b, a), 2.2673, 0], [V(a, 0, b), 2.2673, 0]);
  F.forEach((f) => f[0].normalize());
  return sphereTex(1024, 512, (d) => { let b1 = 9, b2 = 9, pk = 0; for (const [c, r, p] of F) { const q = d.dot(c); if (q < 0.3) continue; const t = r / q / 2.478; if (t < b1) { b2 = b1; b1 = t; pk = p; } else if (t < b2) b2 = t; }
    const e = b2 - b1; if (e < 0.008) return [70, 66, 62]; return pk ? [34, 33, 36] : [238, 234, 224]; });
}
export function melonTex(real) {
  const A = hex(real ? '#a6d05a' : '#39b552'), A2 = hex(real ? '#8abf4a' : '#27a045'), B = hex(real ? '#3c7f2c' : '#0d4b25');
  return sphereTex(1024, 512, (d, ph) => { const n = n3(d.x * 5 + 9, d.y * 9 + 3, d.z * 5 + 5), f = n3(d.x * 26 + 40, d.y * 26 + 40, d.z * 26 + 40), s = Math.sin(ph * (real ? 11 : 13) + (n - 0.5) * 3.2) + (f - 0.5) * 0.9;
    const pole = Math.sqrt(1 - d.y * d.y); if (s > (real ? 0.62 : 0.2) + (pole < 0.18 ? 0.8 : 0)) return B; const k = f; return A.map((x, i) => x + (A2[i] - x) * k); });
}

// ---------------------------------------------------------------- the ball: football -> painted melon -> cut open -> x-ray
export function makeBall(R, texA, texB, part = 0) {
  const u = { uP: { value: 0 }, uCut: { value: 0 }, uLine: { value: 0 }, uX: { value: 0 }, uXd: { value: V(0, 0, 1) }, uRed: { value: 0 }, uMap2: { value: texB }, uPart: { value: part }, uPd: { value: V(1, 0.12, 0.1).normalize() } };
  const m = new THREE.MeshStandardMaterial({ map: texA, roughness: 0.36, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform float uP,uCut,uLine,uX,uRed,uPart; uniform vec3 uXd,uPd; uniform sampler2D uMap2;')
      .replace('#include <map_fragment>', `
      vec3 od = normalize(vObj); float lon = atan(od.x, od.z); float zig = abs(fract(lon * 13. / 6.28319) - .5) * 2.; float cy = .52 + .1 * zig;
      if (uPart > .5) { if (od.y < cy) discard; } else if (uCut > .5 && od.y > cy) discard;
      float xa = dot(od, uXd); if (uX > 0.001 && xa > 1. - uX) discard;
      vec4 ta = texture2D(map, vMapUv), tb = texture2D(uMap2, vMapUv);
      float pm = .5 + .5 * dot(od, uPd) + .05 * sin(od.x * 17. + od.y * 11.) + .04 * sin(od.y * 29. + od.z * 13.) + .02 * sin(od.x * 61. - od.z * 47.);
      float pk = smoothstep(-.012, .012, pm - (1.25 - 1.5 * uP));
      vec3 bc = mix(ta.rgb, tb.rgb, pk);
      if (!gl_FrontFacing) bc *= .42;
      if (uX > 0.001) bc = mix(bc, vec3(.35, 1., .3), smoothstep(.02, .0, abs(xa - (1. - uX)) * 1.0) * (gl_FrontFacing ? .9 : 0.));
      if (uPart < .5 && uLine > 0. && abs(od.y - cy) < .022 && .5 + lon / 3.14159 < uLine) bc = vec3(.01);
      diffuseColor.rgb *= mix(bc, vec3(1., .16, .06), uRed);`); };
  const b = new THREE.Mesh(new THREE.SphereGeometry(R * S, 64, 48), m); b.castShadow = b.receiveShadow = true; b.u = u; return b;
}

// ---------------------------------------------------------------- a stylised "pineapple" grenade: body, lever, ring (its own group)
export function grenade() {
  const g = new THREE.Group(), gm = std('#59602f', { roughness: 0.55, metalness: 0.25 }), st = std('#9a9484', { roughness: 0.4, metalness: 0.6 });
  const bg = new THREE.SphereGeometry(0.046 * S, 48, 36); { const p = bg.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(), a = Math.atan2(n.z, n.x), la = Math.asin(n.y);
    const gr = (x) => { const f = Math.abs((x - Math.floor(x)) - 0.5) * 2; return f > 0.72 ? (f - 0.72) / 0.28 : 0; }; const dep = Math.max(gr(a / 6.28318 * 8), Math.abs(la) < 1.1 ? gr(la / 3.14159 * 6) : 0); v.multiplyScalar(1 - 0.12 * dep); v.y *= 1.25; p.setXYZ(i, v.x, v.y, v.z); } bg.computeVertexNormals(); }
  g.add(new THREE.Mesh(bg, gm));
  const cyl = (r0, r1, h, y, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0 * S, r1 * S, h * S, 20), m); c.position.y = y * S; g.add(c); };
  cyl(0.02, 0.024, 0.02, 0.06, st); cyl(0.017, 0.017, 0.03, 0.08, st);
  const lv = new THREE.Shape(); lv.moveTo(-0.004, 0.098); lv.quadraticCurveTo(0.05, 0.1, 0.06, 0.055); lv.lineTo(0.056, -0.03); lv.lineTo(0.05, -0.03); lv.lineTo(0.053, 0.052); lv.quadraticCurveTo(0.045, 0.092, -0.004, 0.091);
  const lg = new THREE.ExtrudeGeometry(lv, { depth: 0.022, bevelEnabled: false, curveSegments: 8 }); lg.translate(0, 0, -0.011); lg.scale(S, S, S); g.add(new THREE.Mesh(lg, st));
  const ring = new THREE.Group(); const rt = new THREE.Mesh(new THREE.TorusGeometry(0.02 * S, 0.0032 * S, 10, 32), std('#e6e2d6', { metalness: 0.7, roughness: 0.25 })); rt.position.y = -0.02 * S; ring.add(rt);
  ring.position.set(0, 0.078 * S, 0.02 * S); g.add(ring); g.ring = ring; g.mats = [gm, st];
  g.red = (k) => { gm.emissive.set('#ff2a10').multiplyScalar(0.55 * k); st.emissive.set('#ff3a18').multiplyScalar(0.4 * k); };
  return sh(g);
}

// ---------------------------------------------------------------- the uniform: slimmer arms, cloth, skin hands, boots, webbing (before jointify)
export function dress(c, o) {
  const cl = T7.canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = hash(i) > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(60,50,40,0.16)'; x.fillRect(hash(i * 1.3) * w, hash(i * 2.9) * h, 1 + 5 * hash(i + 3), 1); } for (let i = 0; i < 16; i++) { x.strokeStyle = 'rgba(60,50,40,0.14)'; x.lineWidth = 3 + 5 * hash(i); x.beginPath(); const a = hash(i * 7) * w, b = hash(i * 11) * h; x.moveTo(a, b); x.quadraticCurveTo(a + 50, b + 25, a + 110 * (hash(i + 5) - 0.3), b + 60); x.stroke(); } });
  const mk = (col, r = 0.85) => new THREE.MeshStandardMaterial({ color: col, map: cl, roughness: r });
  const shirt = mk(o.shirt), pants = mk(o.pants), boot = std('#4a2f1c', { roughness: 0.5 }), skin = std('#f0c39a', { roughness: 0.6 }), strap = std(o.strap, { roughness: 0.75 });
  const ms = (g) => g.children.filter((m) => m.isMesh), bx = (m) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox; };
  const all = (g) => { const b = new THREE.Box3(); ms(g).forEach((m) => b.union(bx(m))); return b; };
  c.arms.forEach((a) => { const b = all(a), q = b.getCenter(V(0, 0, 0)), k = 0.72; ms(a).forEach((m) => { m.geometry = m.geometry.clone().translate(-q.x, 0, -q.z).scale(k, 1, k).translate(q.x, 0, q.z); m.material = shirt; });
    ms(a).reduce((x, m) => (bx(m).getCenter(V(0, 0, 0)).y < bx(x).getCenter(V(0, 0, 0)).y ? m : x)).material = skin; a.position.x *= 0.9; });
  c.legs.forEach((l) => { ms(l).forEach((m) => { m.material = pants; }); ms(l).reduce((x, m) => (bx(m).getCenter(V(0, 0, 0)).y < bx(x).getCenter(V(0, 0, 0)).y ? m : x)).material = boot; });
  const b = all(c.torso); ms(c.torso).forEach((m) => { m.material = shirt; });
  const s = b.getSize(V(0, 0, 0)), ct = b.getCenter(V(0, 0, 0)), T = c.torso, zf = b.max.z;
  const box = (w, h, d, x, y, z, m, rz = 0) => { const e = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3), m); e.position.set(x, y, z); e.rotation.z = rz; e.castShadow = e.receiveShadow = true; T.add(e); return e; };
  const u = s.y, yb = b.min.y + u * 0.12, w = s.x;
  box(w * 1.04, u * 0.1, s.z * 1.06, ct.x, yb, ct.z, strap); box(w * 0.14, u * 0.11, 0.03 * S, ct.x, yb, zf + 0.012 * S, std('#c9a648', { metalness: 0.8, roughness: 0.3 }));
  for (const sx of [-1, 1]) { const px = ct.x + sx * w * 0.27;
    box(w * 0.24, u * 0.2, 0.03 * S, px, b.min.y + u * 0.64, zf + 0.004 * S, shirt); box(w * 0.26, u * 0.07, 0.04 * S, px, b.min.y + u * 0.72, zf + 0.008 * S, mk(o.flap));
    box(w * 0.2, u * 0.13, 0.03 * S, ct.x + sx * w * 0.1, b.max.y - u * 0.13, zf + 0.006 * S, mk(o.flap), sx * 0.6);
    if (o.us) { box(w * 0.07, u * 0.86, 0.025 * S, ct.x + sx * w * 0.4, b.min.y + u * 0.56, zf + 0.012 * S, strap); box(w * 0.19, u * 0.17, 0.09 * S, ct.x + sx * w * 0.33, yb - u * 0.03, zf + 0.035 * S, mk('#7d7448')); }
    else box(w * 0.06, u * 0.04, 0.02 * S, ct.x + sx * w * 0.14, b.max.y - u * 0.135, zf + 0.025 * S, std('#c8312a')); }
  for (let i = 0; i < 4; i++) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * S, 0.012 * S, 0.01 * S, 14), std('#3a3222')); e.rotation.x = Math.PI / 2; e.position.set(ct.x, b.min.y + u * (0.3 + i * 0.15), zf + 0.006 * S); T.add(e); }
  if (o.us) for (const i of [0, 1]) { const g = grenade(); g.scale.setScalar(0.85); g.position.set(ct.x + w * 0.27 + (i - 0.5) * 0.075 * S, b.min.y + u * 0.78, zf + 0.055 * S); g.rotation.set(0.1, -1.4, 0); T.add(g); }
}

// ---------------------------------------------------------------- helmets (the dome matches ep927's fit: 0.15 / 0.123 / 0.168 m)
export function helmet(kind) {
  const g = new THREE.Group(); let m;
  if (kind === 'm1') { const t = T7.canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#6f7043'; c.fillRect(0, 0, w, h); c.lineWidth = 5; for (const [o, col] of [[3, 'rgba(25,24,10,0.65)'], [0, '#a39b66']]) { c.strokeStyle = col; for (let i = -24; i < 48; i++) { c.beginPath(); c.moveTo(i * w / 24 + o, o); c.lineTo(i * w / 24 + h + o, h + o); c.moveTo(i * w / 24 + o, h + o); c.lineTo(i * w / 24 + h + o, o); c.stroke(); } } });
    m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.5, roughness: 0.8, side: THREE.DoubleSide }); }
  else m = std('#b79a5e', { roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15 * S, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.set(1, 1.2, 1.12); g.add(dome);
  const pts = kind === 'm1' ? [[0.15, 0], [0.158, -0.012], [0.163, -0.018], [0.167, -0.018], [0.167, -0.014], [0.157, -0.005], [0.15, 0.006]] : [[0.15, 0], [0.156, -0.012], [0.168, -0.03], [0.172, -0.028], [0.158, -0.004], [0.15, 0.008]];
  const br = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * S, y * S)), 44), kind === 'm1' ? std('#4f5230', { roughness: 0.6, side: THREE.DoubleSide }) : m); br.scale.z = 1.12; g.add(br);
  return sh(g);
}

// ---------------------------------------------------------------- the field: furrowed soil, leaves, vines, flowers
export function groundY(x, z) { const d = Math.hypot(x, z - 0.3), k = Math.min(1, Math.max(0, (d - 0.9) / 1.2)), far = Math.min(1, Math.max(0, (17 - d) / 4)); return k * far * 0.055 * (Math.sin((z * 0.85 + x * 0.52) * 6.6) - 0.3); }
export function field(G, soilM) {
  const gg = new THREE.PlaneGeometry(44, 44, 420, 420); gg.rotateX(-Math.PI / 2); { const p = gg.attributes.position, uv = gg.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x * S, (groundY(x, z) + 0.012 * (hash(i * 1.7) - 0.5)) * S, z * S); uv.setXY(i, x / 10, z / 10); } gg.computeVertexNormals(); }
  const gr = new THREE.Mesh(gg, soilM); gr.receiveShadow = true; G.add(gr);
  // a lobed melon leaf, cupped
  const s = new THREE.Shape(); const N = 60; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, l = Math.abs(Math.cos(a * 2.5)), r = (0.34 + 0.66 * Math.pow(l, 0.75)) * (0.75 + 0.25 * Math.cos(a)) * (1 + 0.1 * Math.cos(a * 25)); const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.85; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  let lg = new THREE.ShapeGeometry(s); { // subdivide from the centre: cup the edge down
    const p = lg.attributes.position, idx = lg.index.array, pos = [], col = []; const put = (x, y) => { const r = Math.hypot(x, y); pos.push(x, 0.12 - 0.3 * r * r + 0.05 * Math.sin(Math.atan2(y, x) * 5), y); const k = 0.72 + 0.36 * Math.min(1, r); col.push(k, k, k); };
    const ring = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, l = Math.abs(Math.cos(a * 2.5)), r = (0.34 + 0.66 * Math.pow(l, 0.75)) * (0.75 + 0.25 * Math.cos(a)) * (1 + 0.1 * Math.cos(a * 25)); ring.push([Math.cos(a) * r, Math.sin(a) * r * 0.85]); } void p; void idx;
    for (let i = 0; i < N; i++) { const A = ring[i], B = ring[(i + 1) % N]; put(0, 0); put(B[0] * 0.55, B[1] * 0.55); put(A[0] * 0.55, A[1] * 0.55); for (const [x, y] of [[A[0] * 0.55, A[1] * 0.55], [B[0] * 0.55, B[1] * 0.55], B, [A[0] * 0.55, A[1] * 0.55], B, A]) put(x, y); }
    lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); lg.computeVertexNormals(); }
  const plants = []; for (let i = 0; i < 420 && plants.length < 210; i++) { const x = (hash(i * 3.3) - 0.5) * 13, z = -9.5 + hash(i * 7.9) * 14.5; plants.push([x, z]); }
  // dense foreground plants that frame the ball
  plants.push([-0.62, 0.75], [0.66, 0.85], [-0.5, 1.2], [0.4, 1.35], [0.95, 0.3], [-0.95, 0.25], [-0.15, 1.75], [0.9, 1.6], [-1.0, 1.7]);
  const list = [], c = new THREE.Color(), q = new THREE.Object3D(), flowers = [];
  const free = (x, z, r) => Math.hypot(x, z - 0.55) > 0.3 + r && !(Math.abs(x) < 0.5 + r && z > -0.95 && z < 0.5) && !(Math.abs(x) < 0.22 && z > 0.5 && z < 1.25) && Math.hypot(x + 1.0, z + 1.7) > 0.45 && Math.hypot(x - 1.1, z + 2.0) > 0.45;
  plants.forEach(([px, pz], i) => { const n = 15 + Math.floor(hash(i) * 9); for (let j = 0; j < n; j++) { const a = hash(i * 13 + j * 3.1) * 6.283, r = 0.08 + 0.5 * Math.sqrt(hash(i * 5 + j * 7.7)), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (!free(x, z, 0.1)) continue; list.push([x, z, a, 0.075 + 0.07 * hash(i + j * 2.3), 0.04 + 0.11 * hash(i * 2 + j * 9.1), i * 31 + j]); }
    if (hash(i * 4.4) > 0.5 && free(px, pz, 0.1)) flowers.push([px + 0.1, pz + 0.05]); });
  const im = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), list.length);
  list.forEach(([x, z, a, r, h, k], i) => { q.position.copy(M(x, groundY(x, z) + h, z)); q.rotation.set((hash(k) - 0.5) * 0.9, -a, -0.15 - 0.5 * hash(k * 2), 'YXZ'); q.scale.setScalar(r * S); q.updateMatrix(); im.setMatrixAt(i, q.matrix); c.set(['#5fae36', '#78c544', '#4c9a30', '#93d256'][k % 4]); im.setColorAt(i, c); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im);
  const fm = std('#ffd92e', { roughness: 0.5, side: THREE.DoubleSide }); for (const [x, z] of flowers) { const f = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.02 * S, 8, 6), fm); p.scale.set(1, 0.3, 0.8); p.position.set(Math.cos(i * 1.257) * 0.022 * S, 0, Math.sin(i * 1.257) * 0.022 * S); f.add(p); } f.position.copy(M(x, groundY(x, z) + 0.15, z)); f.rotation.set(0.5, x, 0); G.add(f); }
  const vm = std('#86b04a', { roughness: 0.7 }); plants.forEach(([x, z], i) => { if (i % 2) return; const a = hash(i * 9) * 6.28, pts = []; for (let j = 0; j < 6; j++) { const X = x + Math.cos(a + 0.35 * j) * 0.17 * j, Z = z + Math.sin(a + 0.35 * j) * 0.17 * j; if (!free(X, Z, 0)) break; pts.push(M(X, groundY(X, Z) + 0.015 + 0.03 * (j % 2), Z)); } if (pts.length < 3) return; const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.008 * S, 6), vm); t.castShadow = true; G.add(t); });
}

// ---------------------------------------------------------------- a raymarched explosion (a pure function of its age)
export function explosion(scene) {
  const u = { uC: { value: V(0, 0, 0) }, uR: { value: 1 }, uA: { value: 0 }, uL: { value: V(-0.45, 0.6, 0.65).normalize() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uC, uL; uniform float uR, uA;
    float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float bil(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * (1. - abs(2. * n3(p) - 1.)); p = mat3(.8, .36, -.48, -.6, .48, -.64, 0., .8, .6) * p * 2.07 + 7.1; a *= .5; } return s; }
    float sdf(vec3 p){ float r = .16 + .42 * (1. - exp(-uA * 9.)) + .07 * uA; vec3 q = p - vec3(0., .12 * uA, 0.); q.y *= q.y > 0. ? .92 : 1.15; return r - length(q) + .34 * (bil(p * 3.4 / (.8 + .5 * uA) + vec3(3., -uA * .7, 1.)) - .62); }
    void main(){ vec3 ro = (cameraPosition - uC) / uR, rd = normalize(vW - cameraPosition); float b = dot(ro, rd), c = dot(ro, ro) - 1., h = b*b - c; if (h < 0.) discard; h = sqrt(h); float t0 = max(0., -b - h), t1 = -b + h;
      float dt = (t1 - t0) / 96., T = 1.; vec3 C = vec3(0.); float t = t0 + dt * h3(vec3(gl_FragCoord.xy, 1.));
      for (int i = 0; i < 96; i++) { vec3 p = ro + rd * t; t += dt; if (p.y < -.32) continue; float d = sdf(p); if (d < 0.) continue;
        float den = clamp(d * 22., 0., 1.) * 34.; float li = clamp(.32 + (d - sdf(p + uL * .08)) * 6., 0., 1.);
        float heat = clamp(1.2 - uA * 1.45 + (n3(p * 3.1 + vec3(9., -uA, 4.)) + .5 * n3(p * 7.3 + 2.) + .25 * n3(p * 16.) - .87) * 1.5 + p.y * 1.3 * uA - .3 * exp(-uA * 6.) - (li - .4) * .3, 0., 1.);
        vec3 smoke = mix(vec3(.035, .026, .022), vec3(.52, .39, .28), li);
        vec3 fire = mix(vec3(.5, .05, .005), vec3(.95, .28, .03), smoothstep(.08, .5, heat)); fire = mix(fire, vec3(1.35, .85, .22), smoothstep(.62, 1., heat));
        vec3 col = mix(smoke, fire * (.3 + 1.25 * li), smoothstep(.04, .3, heat));
        float a = 1. - exp(-den * dt); C += T * a * col; T *= 1. - a; if (T < .01) break; }
      float A = 1. - T; if (A < .003) discard; gl_FragColor = vec4(C / A, A); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat); m.visible = false; m.userData.noAO = true; m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  return { mesh: m, set(age, pos, R) { m.visible = age >= 0; if (!m.visible) return; u.uA.value = age; u.uC.value.copy(pos); u.uR.value = R * S; m.position.copy(pos); m.scale.setScalar(R * S); } };
}
