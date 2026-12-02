// ep812 (ORIG-003 "Your Planet Is Losing Air"): the props built in code, and the Sketchfab launch complex split for the build.
// Units are studs (3.4 a metre, a person ~5.6). splitComplex() bakes the Saturn-style launch complex (sf812_saturn, Sketchfab
// CC BY "SATURN V & LAUNCH COMPLEX" by adastra) into the pad, the tower and three rocket stages (by triangle: inside the
// rocket's cylinder or not, then by height), so the stages can be craned in one by one and the tower can climb. Also: nine
// engine bells, Bolt (a knee-high robot: one wheel, a screen face, a patch-kit tin), the blueprint, the deformable ground,
// the planet (wrinkles and sag that re-inflate, a valve stem at the North Pole), flames, fuel lines that frost.
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';

export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
export const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------------- the launch complex, split ----------------
// fitted: the fitModel() group of sf812_saturn. Returns { pad, tower, stages: [s1, s2, s3], axis: {x, z, r, y0, y1}, cut: [y, y] }
// in the fitted group's local frame (studs). Rocket triangles: centroid within r of the rocket axis and above the pad.
export function splitComplex(fitted, { fracs = [0.385, 0.615], hide = ['RED_TEXT', 'BLACK_CONES'] } = {}) {
  fitted.updateMatrixWorld(true);
  const inv = fitted.matrixWorld.clone().invert();
  const meshes = []; fitted.traverse((o) => { if (o.isMesh) meshes.push(o); });
  // the rocket's axis from the main body meshes
  const rb = new THREE.Box3();
  for (const m of meshes) if (/MAIN_BLK|UPPER_STAGES_MAIN_0/.test(m.name)) { const b = new THREE.Box3().setFromObject(m); b.applyMatrix4(inv); rb.union(b); }
  const ax = { x: (rb.min.x + rb.max.x) / 2, z: (rb.min.z + rb.max.z) / 2, r: Math.max(rb.max.x - rb.min.x, rb.max.z - rb.min.z) * 0.62 };
  const out = { pad: new THREE.Group(), tower: new THREE.Group(), stages: [new THREE.Group(), new THREE.Group(), new THREE.Group()], axis: ax };
  let ylo = Infinity, yhi = -Infinity;
  const work = [];
  for (const m of meshes) {
    if (hide.some((h) => m.name.includes(h))) continue;
    const M = inv.clone().multiply(m.matrixWorld);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(M);
    work.push({ m, g });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) { const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      if (Math.hypot(cx - ax.x, cz - ax.z) < ax.r && /MAIN|UPPER|CONES|lux|cor/.test(m.name)) { const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; ylo = Math.min(ylo, cy); yhi = Math.max(yhi, cy); } }
  }
  ax.y0 = ylo; ax.y1 = yhi;
  const cut = fracs.map((f) => lerp(ylo, yhi, f)); out.cut = cut;
  const padTop = ylo - 0.5;
  for (const { m, g } of work) {
    const p = g.attributes.position, keys = Object.keys(g.attributes), buckets = { pad: [], tower: [], s0: [], s1: [], s2: [] };
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const inRocket = Math.hypot(cx - ax.x, cz - ax.z) < ax.r && cy > ylo - 0.3 && /MAIN|UPPER|CONES|lux|cor/.test(m.name);
      if (inRocket) buckets[cy < cut[0] ? 's0' : cy < cut[1] ? 's1' : 's2'].push(i);
      else buckets[cy < padTop ? 'pad' : 'tower'].push(i);
    }
    for (const [k, list] of Object.entries(buckets)) {
      if (!list.length) continue;
      const ng = new THREE.BufferGeometry();
      for (const a of keys) { const src = g.attributes[a], n = src.itemSize, arr = new src.array.constructor(list.length * 3 * n);
        list.forEach((i, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < n; c++) arr[(j * 3 + v) * n + c] = src.array[(i + v) * n + c]; });
        ng.setAttribute(a, new THREE.BufferAttribute(arr, n, src.normalized)); }
      ng.computeBoundingSphere();
      const mesh = new THREE.Mesh(ng, Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone()); mesh.name = m.name + '_' + k; mesh.castShadow = mesh.receiveShadow = true;
      (k === 'pad' ? out.pad : k === 'tower' ? out.tower : out.stages[+k[1]]).add(mesh);
    }
  }
  return out;
}

// ---------------- nine engine bells (8 round + 1 centre), the thrust plate ----------------
export function engineCluster(r = 1) {
  const g = new THREE.Group(); g.bells = [];
  const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(new THREE.Vector2(lerp(0.32, 1.0, Math.pow(k, 1.6)) * r * 0.55, -k * r * 1.5)); }
  const bellG = new THREE.LatheGeometry(pts, 32);
  const metal = std('#3b3836', { metalness: 0.85, roughness: 0.38, side: THREE.DoubleSide });
  const inner = new THREE.MeshStandardMaterial({ color: '#1a1410', emissive: '#ff7a1a', emissiveIntensity: 0, roughness: 0.6, side: THREE.BackSide });
  const throat = std('#6b5a4a', { metalness: 0.7, roughness: 0.4 });
  const pos = [[0, 0]]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pos.push([Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35]); }
  pos.forEach(([x, z], i) => {
    const b = new THREE.Group(); b.position.set(x, 0, z);
    const sh = new THREE.Mesh(bellG, metal); b.add(sh);
    const ins = new THREE.Mesh(bellG, inner); ins.scale.setScalar(0.97); b.add(ins);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.18, r * 0.5, 16), throat); th.position.y = r * 0.25; b.add(th);
    for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.05, r * 0.05, r * 0.7, 6), throat); const a = k / 3 * 6.283; p.position.set(Math.cos(a) * r * 0.25, r * 0.25, Math.sin(a) * r * 0.25); b.add(p); }
    b.userData.i = i; g.add(b); g.bells.push(b);
  });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.15, r * 2.15, r * 0.35, 40), std('#2a2a2c', { metalness: 0.6, roughness: 0.5 })); plate.position.y = r * 0.62; g.add(plate);
  g.inner = inner;
  return shadow(g);
}

// ---------------- flames: an additive flickering cone (pure in t via uTime) ----------------
export function flameMat(o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
    uniforms: { uTime: { value: 0 }, uI: { value: 0 }, uHot: { value: new THREE.Color(o.hot || '#fff6d8') }, uMid: { value: new THREE.Color(o.mid || '#ffb43a') }, uEdge: { value: new THREE.Color(o.edge || '#ff4a10') } },
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uI; uniform vec3 uHot, uMid, uEdge; varying vec2 vUv; varying vec3 vN, vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ float y = vUv.y; float fr = abs(dot(normalize(vN), normalize(vV)));
        float nn = n(vec2(vUv.x*10.0, y*6.0 - uTime*14.0))*0.6 + n(vec2(vUv.x*23.0, y*13.0 - uTime*27.0))*0.4;
        float core = pow(fr, 1.6); float a = core * smoothstep(0.0, 0.15, y) * (1.0 - smoothstep(0.35, 1.0, 1.0 - y + nn*0.35));
        a = clamp(a * (0.75 + nn*0.6), 0.0, 1.0);
        vec3 c = mix(uEdge, uMid, smoothstep(0.2, 0.6, core*y + nn*0.2)); c = mix(c, uHot, smoothstep(0.55, 0.95, core*(0.6+0.4*y)));
        float v = a * uI; if (!(v > 0.0)) discard; gl_FragColor = vec4(c * v * 2.2, v); }`,
  });
}
// one flame along -y (its root at 0), length L, radius r
export function flame(L, r, mat) { const g = new THREE.CylinderGeometry(r * 0.55, r * 1.25, L, 24, 8, true); g.translate(0, -L / 2, 0); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.noAO = true; return m; }

// ---------------- Bolt: knee-high, one wheel, a screen face, a patch-kit tin on his chest ----------------
function screenTex(kind) {
  return canvas(256, 192, (g, w, h) => {
    g.fillStyle = '#071a22'; g.fillRect(0, 0, w, h);
    const glow = (c) => { g.shadowColor = c; g.shadowBlur = 18; g.fillStyle = c; };
    if (kind === 'hearts') { glow('#ff4d7a'); for (const x of [78, 178]) { g.beginPath(); const y = 92, s = 30; g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); g.fill(); } }
    else if (kind === 'smug') { glow('#5ff0ff'); g.lineWidth = 12; g.strokeStyle = '#5ff0ff'; for (const x of [78, 178]) { g.beginPath(); g.moveTo(x - 30, 96); g.lineTo(x + 30, 88); g.stroke(); } g.beginPath(); g.arc(150, 130, 26, 0.2, Math.PI - 0.9); g.stroke(); }
    else if (kind === 'hope') { glow('#5ff0ff'); for (const x of [78, 178]) { g.beginPath(); g.ellipse(x, 90, 22, 30, 0, 0, 7); g.fill(); g.fillStyle = '#071a22'; g.beginPath(); g.arc(x + 7, 80, 8, 0, 7); g.fill(); g.fillStyle = '#5ff0ff'; } }
    else if (kind === 'blink') { glow('#5ff0ff'); for (const x of [78, 178]) g.fillRect(x - 24, 88, 48, 8); }
    else { glow('#5ff0ff'); for (const x of [78, 178]) { g.beginPath(); g.arc(x, 90, 20, 0, 7); g.fill(); } }
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  });
}
export function bolt() {
  const g = new THREE.Group(), body = std('#e9e4da', { roughness: 0.45, metalness: 0.1 }), trim = std('#f08a1c', { roughness: 0.45 }), dark = std('#2b2f36', { roughness: 0.6, metalness: 0.4 });
  const rb = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 2, 2), m); return b; };
  // the wheel (axis x) and its fork
  const wheel = new THREE.Group(); wheel.position.y = 0.42; g.add(wheel);
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 12, 28), dark); tyre.rotation.y = Math.PI / 2; wheel.add(tyre);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 16), trim); hub.rotation.z = Math.PI / 2; wheel.add(hub);
  for (const x of [-0.17, 0.17]) { const f = rb(0.08, 0.6, 0.18, dark); f.position.set(x, 0.62, 0); g.add(f); }
  // the body: a rounded box with an orange band
  const torso = new THREE.Group(); torso.position.y = 0.95; g.add(torso);
  const b = rb(1.25, 1.0, 0.95, body); b.position.y = 0.5; torso.add(b);
  const band = rb(1.29, 0.16, 0.99, trim); band.position.y = 0.12; torso.add(band);
  // the head: a screen in a dark bezel, an antenna
  const head = new THREE.Group(); head.position.y = 1.05; torso.add(head);
  const hb = rb(1.15, 0.85, 0.9, body); hb.position.y = 0.42; head.add(hb);
  const bez = rb(0.98, 0.7, 0.04, dark); bez.position.set(0, 0.44, 0.46); head.add(bez);
  const faces = {}; for (const k of ['eyes', 'hope', 'hearts', 'smug', 'blink']) faces[k] = screenTex(k);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.6), new THREE.MeshBasicMaterial({ map: faces.eyes, toneMapped: false })); scr.position.set(0, 0.44, 0.485); head.add(scr);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), dark); ant.position.set(0.32, 1.0, 0); head.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff3a2a', emissive: '#ff3a2a', emissiveIntensity: 1.5 })); tip.position.set(0.32, 1.22, 0); head.add(tip);
  // stubby arms (pivot at the shoulder), two-finger grips
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.7, 0.8, 0); torso.add(a);
    const u = rb(0.2, 0.55, 0.22, dark); u.position.y = -0.27; a.add(u); const hnd = rb(0.26, 0.16, 0.28, trim); hnd.position.y = -0.6; a.add(hnd); arms.push(a); }
  // the patch-kit tin, clipped to the chest
  const tin = patchTin(); tin.position.set(0, 0.5, 0.5); torso.add(tin);
  g.parts = { wheel, torso, head, arms, scr, tin, tip };
  g.setFace = (k) => { scr.material.map = faces[k] || faces.eyes; };
  return shadow(g);
}
export function patchTin() {
  const g = new THREE.Group();
  const lbl = canvas(256, 64, (c, w, h) => { c.fillStyle = '#c8202a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('PATCH KIT', w / 2, 44); });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 24), [new THREE.MeshStandardMaterial({ map: lbl, roughness: 0.4, metalness: 0.3 }), std('#d6d6d6', { metalness: 0.8, roughness: 0.3 }), std('#d6d6d6', { metalness: 0.8, roughness: 0.3 })]);
  can.rotation.x = Math.PI / 2; g.add(can);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), new THREE.MeshStandardMaterial({ map: canvas(128, 128, (c, w, h) => { c.fillStyle = '#d82830'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('PATCH', 64, 58); c.fillText('KIT', 64, 88); }), roughness: 0.4 }));
  lid.position.z = 0.061; g.add(lid);
  return shadow(g);
}
// the round rubber patch (Bolt's, on the ice at the end)
export function patch(r = 0.45) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.05, 32), std('#e24a2a', { roughness: 0.9 })); m.castShadow = m.receiveShadow = true; return m; }

// ---------------- the blueprint (a rocket in three stages, white on blue) ----------------
export function blueprint(w = 5.2, h = 3.4) {
  const tex = canvas(1024, 680, (g, W, H) => {
    g.fillStyle = '#1b4f9c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 1; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = '#f2f7ff'; g.lineWidth = 4;
    // the rocket lying along x: three stages, a capsule, the nine bells
    const y0 = H * 0.5, rh = 70;
    const seg = (x0, x1, r0, r1) => { g.beginPath(); g.moveTo(x0, y0 - r0); g.lineTo(x1, y0 - r1); g.lineTo(x1, y0 + r1); g.lineTo(x0, y0 + r0); g.closePath(); g.stroke(); };
    seg(160, 520, rh, rh); seg(520, 700, rh, rh * 0.82); seg(700, 800, rh * 0.82, rh * 0.62); seg(800, 870, rh * 0.62, rh * 0.3);
    g.beginPath(); g.moveTo(870, y0 - rh * 0.3); g.lineTo(950, y0); g.lineTo(870, y0 + rh * 0.3); g.stroke();
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(160, y0 - 50 + i * 50); g.lineTo(110, y0 - 70 + i * 70); g.lineTo(110, y0 - 30 + i * 70 - 40 + 40); g.stroke(); }
    g.setLineDash([10, 8]); g.beginPath(); g.moveTo(160, y0 + 150); g.lineTo(950, y0 + 150); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#f2f7ff'; g.font = 'bold 34px Arial'; g.fillText('STAGE 1', 280, y0 - 90); g.fillText('2', 600, y0 - 80); g.fillText('3', 740, y0 - 70);
    g.font = 'bold 44px Arial'; g.fillText('ESCAPE ROCKET  MK-1', 60, 70); g.font = '26px Arial'; g.fillText('9 ENGINES   2 SEATS (1?)   BY FRIDAY', 60, H - 40);
    g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, h, 16), new THREE.MeshStandardMaterial({ color: '#2c5fae', roughness: 0.8 })); roll.rotation.x = Math.PI / 2; roll.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.add(roll); g.sheet = m; g.roll = roll; g.w = w; g.h = h;
  // unroll k 0..1 from x = -w/2
  g.unroll = (k) => { const kk = Math.max(0.02, k); m.scale.x = kk; m.position.x = -w / 2 + w * kk / 2; roll.position.set(-w / 2 + w * kk, 0.18, 0); roll.visible = k < 0.995; };
  return g;
}

// ---------------- the deformable ground (grass), heights from a function ----------------
let _grass;
export function grassTex() {
  if (_grass) return _grass;
  _grass = canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#5f9a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = R(i) * w, y = R(i + 0.5) * h, l = 2 + R(i + 0.7) * 5; g.strokeStyle = `rgba(${40 + R(i + 1) * 70},${110 + R(i + 2) * 70},${30 + R(i + 3) * 30},0.55)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R(i + 4) - 0.5) * 2, y - l); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${80 + R(i + 9) * 40},${120 + R(i + 8) * 40},40,0.18)`; g.beginPath(); g.arc(R(i + 5) * w, R(i + 6) * h, 20 + R(i + 7) * 50, 0, 7); g.fill(); }
  });
  _grass.wrapS = _grass.wrapT = THREE.RepeatWrapping; _grass.repeat.set(160, 160);
  return _grass;
}
export function ground(size = 12000, seg = 260) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95, color: '#ffffff' }));
  m.receiveShadow = true; m.userData.base = Float32Array.from(geo.attributes.position.array);
  m.deform = (f) => { const p = geo.attributes.position, b = m.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3], z = b[i * 3 + 2]; p.setY(i, f(x, z)); } p.needsUpdate = true; geo.computeVertexNormals(); };
  return m;
}

// ---------------- the planet: a sphere with an earth-like texture; sag 0..1 wrinkles and flattens it ----------------
export function earthTex() {
  return canvas(2048, 1024, (g, w, h) => {
    const sea = g.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#1d4f8f'); sea.addColorStop(0.5, '#1f6fb8'); sea.addColorStop(1, '#1d4f8f'); g.fillStyle = sea; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), d = img.data;
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = (a, b) => R(((a % 64) + 64) % 64 * 131 + b * 17.3);
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return lerp(lerp(s(xi, yi), s(xi + 1, yi), u), lerp(s(xi, yi + 1), s(xi + 1, yi + 1), u), v); };
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const X = x / w * 16, Y = y / h * 8; const n = vn(X, Y) * 0.55 + vn(X * 2.1, Y * 2.1) * 0.3 + vn(X * 4.3, Y * 4.3) * 0.15;
      const lat = Math.abs(y / h - 0.5) * 2;
      let c = null;
      if (lat > 0.86) c = [236, 244, 250];
      else if (n > 0.56) { const k = clamp((n - 0.56) * 5); c = lat > 0.6 ? [120, 140, 90] : [lerp(78, 150, k * k), lerp(150, 120, k), lerp(60, 70, k)]; if (lat < 0.3 && n > 0.66) c = [196, 170, 110]; }
      else if (n > 0.53) c = [70, 160, 190];
      if (c) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = ((y + dy) * w + x + dx) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    }
    g.putImageData(img, 0, 0);
    g.globalAlpha = 0.5; for (let i = 0; i < 260; i++) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(R(i) * w, (0.1 + R(i + 1) * 0.8) * h, 30 + R(i + 2) * 90, 6 + R(i + 3) * 14, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  });
}
export function planet(Rp = 4000, seg = 220) {
  const geo = new THREE.SphereGeometry(Rp, seg, seg / 2);
  const base = Float32Array.from(geo.attributes.position.array);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: earthTex(), roughness: 0.75, metalness: 0.0 }));
  m.receiveShadow = true; m.castShadow = false;
  // sag: k 0 round .. 1 deflated (flattened, wrinkled, dented; the pole keeps its height so the valve stays on top)
  m.radiusAt = (dx, dy, dz, k) => {
    const lat = dy, wr = Math.sin(dx * 9 + dz * 3) * Math.sin(dz * 8 - dy * 5) * 0.5 + Math.sin(dx * 17 - dy * 11) * 0.25;
    return Rp * (1 - k * (0.16 + 0.07 * wr) * (1 - Math.pow(Math.abs(lat), 6)));
  };
  m.setSag = (k) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3] / Rp, y = base[i * 3 + 1] / Rp, z = base[i * 3 + 2] / Rp; const r = m.radiusAt(x, y, z, k); p.setXYZ(i, x * r, y * r * (1 - 0.0 * k), z * r); }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  m.Rp = Rp;
  return m;
}
// the valve stem at the North Pole: a red-capped rubber stem
export function valve(s = 1) {
  const g = new THREE.Group(), rub = std('#1d1d20', { roughness: 0.75 }), brass = std('#c9a24a', { metalness: 0.85, roughness: 0.3 }), red = std('#d8231e', { roughness: 0.45 });
  const pts = [[2.2, 0], [2.2, 0.6], [1.2, 1.2], [1.0, 9], [1.15, 9.4], [1.15, 10], [0.9, 10]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), rub));
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * s, 0.75 * s, 2.4 * s, 24), brass); st.position.y = 11 * s; g.add(st);
  g.cap = new THREE.Group(); g.cap.position.y = 12.3 * s; g.add(g.cap);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * s, 1.0 * s, 1.6 * s, 24), red); cap.position.y = 0.8 * s; g.cap.add(cap);
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.0 * s, 24, 10, 0, 6.283, 0, Math.PI / 2), red); top.position.y = 1.6 * s; g.cap.add(top);
  g.mouth = v3(0, 12.4 * s, 0);
  return shadow(g);
}

// ---------------- fuel lines: tubes from the tower to the rocket; frost 0..1 ----------------
export function fuelLine(pts, r = 0.9) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const mat = new THREE.MeshStandardMaterial({ color: '#8b9096', metalness: 0.75, roughness: 0.35, emissive: '#d8ecff', emissiveIntensity: 0 });
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 14, false), mat); m.castShadow = true;
  const rings = new THREE.Group(); for (let i = 1; i < 8; i++) { const p = curve.getPointAt(i / 8), tg = curve.getTangentAt(i / 8); const rg = new THREE.Mesh(new THREE.TorusGeometry(r * 1.15, r * 0.18, 8, 20), std('#4a4e55', { metalness: 0.7, roughness: 0.4 })); rg.position.copy(p); rg.quaternion.setFromUnitVectors(v3(0, 0, 1), tg); rings.add(rg); }
  m.add(rings); m.curve = curve;
  m.frost = (k) => { mat.color.set('#8b9096').lerp(new THREE.Color('#f4f8fc'), k); mat.roughness = lerp(0.35, 0.9, k); mat.metalness = lerp(0.75, 0.1, k); mat.emissiveIntensity = 0.12 * k; };
  return m;
}

// ---------------- the welding mask, the welder's torch, the impact wrench, the hi-vis vest ----------------
export function weldMask() {
  const g = new THREE.Group(); const m = std('#2a2c30', { roughness: 0.5 });
  const s = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.1, 0.25), m); s.position.z = 1.2; g.add(s);
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshStandardMaterial({ color: '#0d2a10', emissive: '#2aff6a', emissiveIntensity: 0.25, roughness: 0.1, metalness: 0.5 })); lens.position.set(0, 0.25, 1.33); g.add(lens);
  return shadow(g);
}
export function torch() {
  const g = new THREE.Group(); const m = std('#3a3a3a', { metalness: 0.6, roughness: 0.4 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 10), m); b.rotation.x = Math.PI / 2; g.add(b);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.4, 10), std('#b08840', { metalness: 0.8, roughness: 0.3 })); n.rotation.x = Math.PI / 2; n.position.z = 0.9; g.add(n);
  g.tip = v3(0, 0, 1.12); return shadow(g);
}
export function wrench() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 1.3), std('#e8b020', { roughness: 0.5 })); g.add(body);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, 0.4), std('#222', { roughness: 0.8 })); grip.position.set(0, -0.6, -0.3); g.add(grip);
  const anvil = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), std('#888', { metalness: 0.9, roughness: 0.3 })); anvil.rotation.x = Math.PI / 2; anvil.position.z = 0.85; g.add(anvil);
  g.tip = v3(0, 0, 1.1); return shadow(g);
}
export function vest(col = '#ff7a14') {
  const g = new THREE.Group();
  const m = std(col, { roughness: 0.65 }), s = std('#e8f0f0', { roughness: 0.3, metalness: 0.3, emissive: '#666', emissiveIntensity: 0.2 });
  const f = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.9, 1.06), m); g.add(f);
  for (const y of [-0.35, 0.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.16, 1.09), s); b.position.y = y; g.add(b); }
  return shadow(g);
}

// ---------------- the capsule's cabin (a cone interior with seats, a round window) ----------------
export function cabin() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 8.2, 9, 40, 1, true), std('#cfd3d8', { roughness: 0.55, side: THREE.BackSide })); wall.position.y = 4.5; g.add(wall);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(8.2, 40), std('#6c7178', { roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), std('#9aa0a8', { roughness: 0.7 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 9; g.add(ceil);
  // panels with lights
  const pTex = canvas(512, 256, (c, w, h) => { c.fillStyle = '#2b3038'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = ['#3cff8a', '#ffcf3a', '#ff4a3a', '#5ad0ff'][i % 4]; c.globalAlpha = 0.5 + R(i) * 0.5; c.fillRect(20 + (i % 12) * 40, 20 + Math.floor(i / 12) * 44, 18, 12); } c.globalAlpha = 1; c.fillStyle = '#10161c'; c.fillRect(30, 150, 200, 80); c.fillStyle = '#2aff8a'; c.font = 'bold 30px monospace'; c.fillText('T-00:03', 50, 200); });
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), new THREE.MeshStandardMaterial({ map: pTex, emissive: '#ffffff', emissiveMap: pTex, emissiveIntensity: 0.55, roughness: 0.5 }));
  pan.position.set(0, 6.6, -5.4); pan.rotation.x = 0.4; g.add(pan);
  // the round window
  const win = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: '#9fd4ff', toneMapped: false })); win.position.set(4.6, 5.2, -3.2); win.lookAt(0, 5.2, 0); g.add(win); g.win = win;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 10, 32), std('#555b63', { metalness: 0.7, roughness: 0.4 })); rim.position.copy(win.position); rim.quaternion.copy(win.quaternion); g.add(rim);
  return shadow(g);
}
export function seat(s = 1) {
  const g = new THREE.Group(), m = std('#30343b', { roughness: 0.55 }), pad = std('#e9eef2', { roughness: 0.8 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4 * s, 0.4 * s, 2.4 * s), m); base.position.y = 1.3 * s; g.add(base);
  const cush = new THREE.Mesh(new THREE.BoxGeometry(2.1 * s, 0.35 * s, 2.1 * s), pad); cush.position.y = 1.65 * s; g.add(cush);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2 * s, 3.2 * s, 0.4 * s), pad); back.position.set(0, 3.2 * s, -1.05 * s); back.rotation.x = -0.15; g.add(back);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.4 * s, 1.0 * s, 0.4 * s), pad); head.position.set(0, 5.1 * s, -1.3 * s); head.rotation.x = -0.15; g.add(head);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.25 * s, 1.2 * s, 10), m); leg.position.y = 0.6 * s; g.add(leg);
  for (const x of [-0.7, 0.7]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.22 * s, 3.0 * s, 0.06 * s), std('#ff7a14')); st.position.set(x * s, 3.0 * s, -0.82 * s); st.rotation.x = -0.15; g.add(st); }
  return shadow(g);
}
