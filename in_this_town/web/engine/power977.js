// ep977 (sMsdVCY6ohY remake, "Power Line Falls on Your Car"): the set kit. Metres in, S = 3.4 units a metre.
//   loadSuv(K)      the CC BY MMC small SUV (web/assets/models/sf977_suv): driver's door on a hinge, .xray(k, o), headlights
//   pole(o)         a wooden utility pole: crossarms, insulators, a recloser box with a lamp, an amber street lamp
//   rings()         the voltage rings on the ground (an SDF shader round the car), .U uniforms
//   arcs(n)         lightning bolts (vfxkit strips: a white core in a blue sheath)
//   fire() smoke() sparks()   pure in t
//   hud()           the 2D layer: captions, the LIVE panel, labels with leader lines, badges, slam words, step chips
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, clamp, lerp, smooth } from './core.js';
import * as K from './vfxkit/index.js';
export const S = 3.4;
export const M = (x, y, z) => v3(x * S, y * S, z * S);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
export function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.copy(M(x, y, z)); m.castShadow = m.receiveShadow = true; if (p) p.add(m); return m; }
export const boxM = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat, x, y, z, p);
export const cylM = (r0, r1, h, mat, x, y, z, p, n = 18) => mesh(new THREE.CylinderGeometry(r0 * S, r1 * S, h * S, n), mat, x, y, z, p);
export function canvasTex(w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export function tube(pts, r, mat, seg = 60, rs = 8) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r * S, rs), mat); }

// ---------------- the car ----------------
export async function loadSuv(scale) {
  const g = await new GLTFLoader().loadAsync('/web/assets/models/sf977_suv/model.glb');
  const root = new THREE.Group(), src = g.scene; root.add(src); src.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(src), c = b.getCenter(v3()), sz = b.getSize(v3());
  const k = scale * S; src.scale.multiplyScalar(k); src.position.set(-c.x * k, -b.min.y * k, -c.z * k); root.updateMatrixWorld(true);
  const car = { root, meshes: [], K: scale };
  const paint = new THREE.MeshPhysicalMaterial({ color: '#1c6ef0', roughness: 0.34, metalness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.13, roughness: 0.04, metalness: 0, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  const black = std('#17181c', { roughness: 0.45 }), rubber = std('#1b1b1e', { roughness: 0.92 });
  car.lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0c8').multiplyScalar(2.2) }); car.tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a1c').multiplyScalar(1.3) });
  const chrome = std('#c8ccd4', { metalness: 0.85, roughness: 0.28 });
  const inner = { seat: std('#b98a5e', { roughness: 0.7 }), dash: std('#33302f', { roughness: 0.65 }), floor: std('#4a3d36', { roughness: 0.95 }), lining: std('#d8c8b4', { roughness: 0.9 }) };
  const boxes = {};
  src.traverse((o) => { if (!o.isMesh) return; const n = o.name.toLowerCase(), mn = (o.material?.name || '').toLowerCase(); o.castShadow = o.receiveShadow = true;
    const bb = new THREE.Box3().setFromObject(o); boxes[n] = bb;
    let kind = 'body';
    if (/glass-?_?(door|windshield|rear|sunroof)/.test(n) && /glass/.test(mn)) { o.material = glass; kind = 'glass'; o.castShadow = false; }
    else if (/glass-headlight|headlight-cover/.test(mn)) { o.material = glass; kind = 'glass'; o.castShadow = false; }
    else if (/interior/.test(mn)) { kind = 'in'; o.material = /seat/.test(n) ? inner.seat : /floor|trunk/.test(n) ? inner.floor : /roof/.test(n) ? inner.lining : /door-panel/.test(n) ? inner.seat : inner.dash; if (/roof/.test(n)) kind = 'roof'; }
    else if (/red/.test(mn)) o.material = car.tailM;
    else if (/headligth|headlight-lines/.test(mn)) o.material = car.lampM;
    else if (/headlight metal|headlight_metal|mirror/.test(mn)) o.material = chrome;
    else if (/tire/.test(mn)) { o.material = rubber; kind = 'wheel'; }
    else if (/wheels/.test(mn)) { o.material = chrome; kind = 'wheel'; }
    else if (/^body|car_paint|car paint/.test(mn)) o.material = /arch|grill|splitter/.test(n) ? black : paint;
    else if (/plastic/.test(mn)) o.material = black;
    else if (/engine|chassis/.test(mn)) o.material = black;
    o.userData.kind = kind; o.userData.m0 = o.material; car.meshes.push(o); });
  car.names = car.meshes.map((m) => m.name);
  const find = (re) => car.meshes.filter((m) => re.test(m.name.toLowerCase()));
  const bx = (re) => { const r = new THREE.Box3(); find(re).forEach((m) => r.expandByObject(m)); return r; };
  car.find = find; car.bx = bx; car.box = new THREE.Box3().setFromObject(root);
  // the driver's door: hinge at its front edge
  const dl = bx(/^door-front-left/);
  car.hinge = new THREE.Group(); car.hinge.position.set(dl.max.x - 0.1 * S, dl.min.y, dl.max.z - 0.02 * S); root.add(car.hinge); root.updateMatrixWorld(true);
  find(/^door-front-left|^door-panel-front-left|^glass-door-front-left|^mirror-left/).forEach((m) => { car.hinge.attach(m); m.userData.door = true; });
  car.doorBox = dl; car.seatBox = bx(/^seat-front-left/); car.wheelBox = bx(/^steering-wheel/); car.hoodBox = bx(/^hood_/); car.roofY = car.box.max.y;
  car.tires = ['fl', 'fr', 'rl', 'rr'].map((s) => bx(new RegExp('^tire-low-' + s)));
  // x-ray: blue glass + edge lines
  const xM = new THREE.MeshBasicMaterial({ color: '#58b4ff', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const lineM = new THREE.LineBasicMaterial({ color: '#9ad6ff', transparent: true, opacity: 0.2, depthWrite: false });
  let built = false;
  car.xr = false;
  car.setX = (on, keepIn = false) => {
    if (on && !built) { built = true; for (const m of car.meshes) { if (!/^(body|wheel)$/.test(m.userData.kind) || /engine|mechanics|brake|chassis-low|suspension|grille|spring/.test(m.name)) continue; const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 32), lineM); l.userData.noAO = true; m.add(l); m.userData.lines = l; } }
    for (const m of car.meshes) { const x = on && !(keepIn && m.userData.kind === 'in'); m.material = x ? xM : m.userData.m0; m.castShadow = !x && m.userData.kind !== 'glass'; m.userData.noAO = x || m.userData.kind === 'glass'; if (m.userData.lines) m.userData.lines.visible = x && m.userData.kind !== 'roof'; m.visible = !(on && keepIn && m.userData.kind === 'roof'); }
  };
  void sz; return car;
}

// ---------------- the pole ----------------
export function pole({ lamp = true, box = true, H = 8.2, eggs = null } = {}) {
  const g = new THREE.Group();
  const wt = canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#8a5230'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${hash(i) > 0.5 ? '50,24,10' : '190,120,70'},${0.1 + 0.2 * hash(i + 3)})`; c.fillRect(hash(i * 3) * w, hash(i * 7) * h, 1 + 3 * hash(i * 5), 40 + 160 * hash(i * 11)); } }, [2, 3]);
  const wood = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85 }), steel = std('#8f959e', { metalness: 0.7, roughness: 0.4 }), ins = std('#7a2f1c', { roughness: 0.25 });
  cylM(0.15, 0.21, H, wood, 0, H / 2, 0, g, 20); g.arms = [];
  for (const [y, w] of [[H - 0.45, 2.6], [H - 1.35, 2.0]]) { boxM(w, 0.16, 0.14, wood, 0, y, 0.17, g); for (const s of [-1, 1]) { const br = boxM(0.05, 0.75, 0.04, steel, s * 0.35, y - 0.28, 0.2, g); br.rotation.z = s * -0.95; }
    for (const x of y > H - 1 ? [-1.15, -0.4, 0.4, 1.15] : [-0.85, 0.85]) { cylM(0.03, 0.03, 0.16, steel, x, y + 0.14, 0.17, g, 8); for (let k = 0; k < 3; k++) cylM(0.075 - k * 0.012, 0.085 - k * 0.012, 0.045, ins, x, y + 0.2 + k * 0.055, 0.17, g, 14); if (y > H - 1) g.arms.push([x, y + 0.36, 0.17]); } }
  for (let k = 0; k < 6; k++) { const r = cylM(0.018, 0.018, 0.28, steel, (k % 2 ? 1 : -1) * 0.22, 2.6 + k * 0.5, 0, g, 6); r.rotation.z = Math.PI / 2; }
  cylM(0.215, 0.22, 0.05, steel, 0, 1.1, 0, g); cylM(0.2, 0.205, 0.05, steel, 0, 2.2, 0, g);
  if (box) { const bg = new THREE.Group(); bg.position.copy(M(0.0, H - 2.55, 0.34)); g.add(bg); g.box = bg; boxM(0.72, 0.86, 0.42, std('#d9cdb8', { roughness: 0.5, metalness: 0.2 }), 0, 0, 0.05, bg); boxM(0.62, 0.72, 0.02, std('#c4b79f', { roughness: 0.5 }), 0, 0, 0.27, bg); boxM(0.78, 0.06, 0.5, steel, 0, 0.45, 0.05, bg); boxM(0.04, 0.2, 0.05, steel, 0.24, -0.05, 0.3, bg);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.28 * S, 0.24 * S), new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTex(140, 120, (c, w, h) => { c.fillStyle = '#ffc928'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1a1a1a'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(76, 14); c.lineTo(38, 66); c.lineTo(66, 66); c.lineTo(56, 106); c.lineTo(100, 50); c.lineTo(72, 50); c.lineTo(86, 14); c.closePath(); c.fill(); }) })); sg.position.copy(M(-0.12, -0.18, 0.285)); bg.add(sg);
    g.led = new THREE.Mesh(new THREE.SphereGeometry(0.06 * S, 16, 12), new THREE.MeshBasicMaterial({ color: '#4a1512' })); g.led.position.copy(M(-0.14, 0.2, 0.3)); bg.add(g.led);
    for (const s of [-1, 1]) { g.add(tube([M(s * 0.28, H - 2.1, 0.36), M(s * 0.5, H - 1.8, 0.4), M(s * 0.7, H - 1.3, 0.3), M(s * 1.15, H - 0.1, 0.17)], 0.018, std('#222'), 24, 6)); for (let k = 0; k < 3; k++) cylM(0.07, 0.08, 0.04, ins, s * 0.28, 0.5 + k * 0.055, 0.05, bg, 12); } }
  if (lamp) { g.add(tube([M(0.1, H - 2.0, 0), M(0.6, H - 1.75, 0), M(1.4, H - 1.65, 0)], 0.04, steel, 20, 8)); boxM(0.62, 0.12, 0.26, std('#4a4d55', { metalness: 0.5 }), 1.65, H - 1.65, 0, g); const l = new THREE.Mesh(new THREE.BoxGeometry(0.5 * S, 0.05 * S, 0.2 * S), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(2.4) })); l.position.copy(M(1.65, H - 1.73, 0)); g.add(l); g.lampP = M(1.65, H - 1.75, 0); }
  if (eggs) eggs.forEach((t, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * S, 0.3 * S), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); p.position.copy(M(0.212 * (i ? 0.0 : 1), 1.5 + 0.1 * i, i ? 0.212 : 0)); p.rotation.y = i ? 0 : Math.PI / 2; g.add(p); });
  return g;
}

// ---------------- the voltage rings ----------------
export function rings(half, r0, y = 0.035) {
  const R = 13.5, w = half[0] + R, d = half[1] + R;
  const U = { uT: { value: 0 }, uR: { value: 0 }, uA: { value: 1 }, uHalf: { value: new THREE.Vector2(...half) }, uR0: { value: r0 }, uK: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv; vec4 w = modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vP; uniform float uT, uR, uA, uR0, uK; uniform vec2 uHalf;
      float sd(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main(){ vec2 p = (vP - 0.5) * 2.0 * vec2(${w.toFixed(2)}, ${d.toFixed(2)}); float e = sd(p, uHalf, uR0);
        // round the rings more the further out they are
        float x = max(e, 0.0); if (x > uR) discard;
        float e1 = 1.5, e2 = 3.6, e3 = 6.6, e4 = 10.7; if (x > e4 + 0.12) discard;
        vec3 red = vec3(1.0, 0.09, 0.05), org = vec3(1.0, 0.36, 0.03), yel = vec3(1.0, 0.78, 0.07), grn = vec3(0.25, 0.95, 0.2);
        vec3 c = x < e1 ? red : x < e2 ? org : x < e3 ? yel : grn; float fill = x < e1 ? 0.5 : x < e2 ? 0.34 : x < e3 ? 0.22 : 0.13;
        float l = 0.0; for (int i = 0; i < 4; i++) { float q = i == 0 ? e1 : i == 1 ? e2 : i == 2 ? e3 : e4; float dd = abs(x - q); l = max(l, smoothstep(0.13, 0.05, dd)); l = max(l, 0.35 * exp(-dd * 3.5)); }
        float pu = fract((x / 10.7) * 2.2 - uT * 0.9); float pulse = smoothstep(0.82, 1.0, pu) * 0.3 * smoothstep(10.7, 2.0, x);
        float front = smoothstep(0.5, 0.0, uR - x) * step(uR, e4 + 0.2);
        float a = fill + l * 0.75 + pulse + front * 0.6; vec3 col = mix(c, vec3(1.0, 0.95, 0.75), clamp(l * 0.35 + front * 0.5, 0.0, 0.8)) * (1.0 + l * 0.35);
        gl_FragColor = vec4(col * uK, clamp(a, 0.0, 0.95) * uA); }` });
  const g = new THREE.PlaneGeometry(2 * w * S, 2 * d * S); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y * S; o.renderOrder = 1; o.userData.noAO = true; o.U = U; return o;
}

// ---------------- lightning ----------------
export function arcs(scene, n = 8) {
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color('#f4fbff').multiplyScalar(1.6), side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const sheath = new THREE.MeshBasicMaterial({ color: '#3d9bff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const L = []; for (let i = 0; i < n; i++) { const a = K.createLightningStrip(16, core), b = K.createLightningStrip(16, sheath); for (const x of [a, b]) { x.mesh.userData.noAO = true; x.mesh.renderOrder = 5; x.mesh.visible = false; scene.add(x.mesh); } L.push([a, b]); }
  let k = 0;
  return { begin() { k = 0; L.forEach(([a, b]) => { a.mesh.visible = b.mesh.visible = false; }); },
    // one bolt: metres-scaled width w; re-seeded 14 times a second, crisp (no blending between seeds)
    bolt(p, q, t, seed, cam, w = 0.05, jit = 0.14) { if (k >= n) return; const [a, b] = L[k++], o = { cameraPos: cam, seed: Math.floor(t * 14) * 17 + seed * 91 + 3, jitter: jit * S }; a.update(p, q, { ...o, widthStart: w * S, widthEnd: w * 0.55 * S }); b.update(p, q, { ...o, widthStart: w * 2.8 * S, widthEnd: w * 1.8 * S }); } };
}

// ---------------- fire: instanced billboards, smoke: low-poly puffs, sparks: streaks ----------------
export function fire(scene, n = 70) {
  const geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0); geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
  const sd = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) sd[i] = hash(i * 1.37 + 5); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 4)); geo.instanceCount = n;
  const U = { uT: { value: 0 }, uA: { value: 0 }, uC: { value: v3() }, uB: { value: v3(1, 0, 1) }, uH: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec4 aS; uniform float uT, uA, uH; uniform vec3 uC, uB; varying vec2 vUv; varying float vP, vS;
      void main(){ float per = 0.55 + 0.4 * aS.w; float q = uT / per + aS.x * 7.0; vP = fract(q); float k = floor(q); vS = aS.y * 10.0 + k;
        vec2 h = fract(sin(vec2(k * 12.9 + aS.x * 78.2, k * 39.3 + aS.y * 11.1)) * 43758.5) * 2.0 - 1.0;
        vec3 p = uC + vec3(h.x * uB.x, 0.0, h.y * uB.z); float edge = max(abs(h.x), abs(h.y));
        float grow = smoothstep(0.0, 0.25, vP) * (1.0 - 0.4 * vP); float s = uH * (0.65 + 0.7 * aS.z) * (1.15 - 0.6 * edge) * uA; p.y += vP * uH * 0.75 * uA;
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vUv = uv; p.x += sin(uT * 5.0 + aS.x * 20.0) * 0.1 * position.y * uH;
        vec3 w = p + rt * position.x * s * 0.78 * grow + vec3(0.0, position.y * s * 1.35 * grow, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vP, vS; uniform float uA; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 u = vUv; float nz = n2(vec2(u.x * 3.5 + vS, u.y * 3.0 - vP * 3.0 + vS)); u.x += (nz - 0.5) * 0.34 * u.y; float x = abs(u.x - 0.5) * 2.0;
        float wd = 0.92 * sqrt(clamp(u.y * 3.5, 0.0, 1.0)) * pow(1.0 - u.y, 0.75); float d = wd - x; d -= vP * vP * 0.5 * (0.4 + nz); if (d < 0.0) discard;
        float heat = clamp(d * 1.9 + (1.0 - u.y) * 0.28 - vP * 0.42, 0.0, 1.0); vec3 c = mix(vec3(0.85, 0.1, 0.01), vec3(1.0, 0.36, 0.02), smoothstep(0.05, 0.3, heat)); c = mix(c, vec3(1.15, 0.72, 0.1), smoothstep(0.3, 0.55, heat)); c = mix(c, vec3(1.3, 1.15, 0.6), smoothstep(0.62, 0.9, heat));
        gl_FragColor = vec4(c, smoothstep(0.0, 0.1, d) * (1.0 - smoothstep(0.75, 1.0, vP)) * 0.92); }` });
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 4; o.userData.noAO = true; o.U = U; o.visible = false; scene.add(o); return o;
}
export function smoke(scene, n = 46) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#3a2e2c', roughness: 1, emissive: '#5a2408', emissiveIntensity: 0.25, transparent: true, opacity: 0.8 }), n); im.frustumCulled = false; im.castShadow = false; im.userData.noAO = true; scene.add(im);
  const X = new THREE.Matrix4(), q = new THREE.Quaternion();
  im.set = (t, c, amt, sp = 1) => { im.visible = amt > 0.02; if (!im.visible) return; for (let i = 0; i < n; i++) { const per = 3.2, ph = ((t / per + i / n) % 1), k = Math.floor(t / per + i / n), a = hash(i * 3.3 + k) * 6.283, r = hash(i * 5.1 + k) * 0.9; const s = (0.18 + 0.75 * ph) * Math.min(1, ph * 6) * (1 - smooth(0.75, 1, ph)) * amt * sp;
    X.compose(c.clone().add(M(Math.cos(a) * r - ph * 0.6, 0.9 + ph * 5.2, Math.sin(a) * r * 0.8 - ph * 1.6)), q.setFromEuler(new THREE.Euler(i, i * 2 + t * 0.3, 0)), v3(1, 1, 1).multiplyScalar(Math.max(1e-4, s * S))); im.setMatrixAt(i, X); } im.instanceMatrix.needsUpdate = true; };
  return im;
}
export function sparks(scene, n = 160) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014 * S, 0.014 * S, 0.15 * S), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), n); im.frustumCulled = false; im.castShadow = false; im.userData.noAO = true; scene.add(im);
  const X = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color(); let k = 0;
  im.begin = () => { k = 0; };
  // a running spray at p: each spark lives 0.5 s
  im.spray = (p, t, cnt, seed, sp = 2.6, floor = 0.03) => { for (let i = 0; i < cnt && k < n; i++) { const per = 0.5 + 0.25 * hash(i + seed), ph = (t / per + hash(i * 7 + seed)) % 1, kk = Math.floor(t / per + hash(i * 7 + seed)), a = hash(i * 3.1 + kk * 5.7 + seed) * 6.283, e = 0.15 + 1.2 * hash(i * 9.3 + kk * 2.1), s = sp * (0.5 + 0.8 * hash(i + kk)), age = ph * per;
    const vel = v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(s); const pos = p.clone().addScaledVector(vel, age * S); pos.y -= 4.9 * age * age * S; vel.y -= 9.8 * age; if (pos.y < floor * S) continue;
    q.setFromUnitVectors(v3(0, 0, 1), vel.clone().normalize()); X.compose(pos, q, v3(1, 1, 1).multiplyScalar(1 - ph * 0.8)); im.setMatrixAt(k, X); im.setColorAt(k, C.set(i % 3 ? '#bfe4ff' : '#ffd070').multiplyScalar(1.5)); k++; } };
  im.burst = (p, dt, cnt, seed, sp = 5) => { if (dt < 0 || dt > 0.7) return; for (let i = 0; i < cnt && k < n; i++) { const a = hash(i * 3.1 + seed) * 6.283, e = -0.2 + 1.5 * hash(i * 9.3 + seed), s = sp * (0.4 + 0.9 * hash(i + seed)); const vel = v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(s); const pos = p.clone().addScaledVector(vel, dt * S); pos.y -= 4.9 * dt * dt * S; vel.y -= 9.8 * dt; if (pos.y < 0.03 * S) continue; q.setFromUnitVectors(v3(0, 0, 1), vel.clone().normalize()); X.compose(pos, q, v3(1, 1, 1 + sp * 0.2).multiplyScalar(1.3 - dt * 1.6)); im.setMatrixAt(k, X); im.setColorAt(k, C.set(i % 3 ? '#cfeaff' : '#ffc860').multiplyScalar(1.6)); k++; } };
  im.end = () => { im.count = k; im.visible = k > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  return im;
}
// a current path: a tube with bright dashes running along it
export function flow(scene, pts, r = 0.035, seg = 80, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.3), len = curve.getLength() / S;
  const U = { uT: { value: 0 }, uL: { value: len }, uA: { value: 1 }, uC: { value: new THREE.Color('#ffc21a') }, uH: { value: new THREE.Color('#fff6c0') } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying float vX; varying vec3 vN, vV; void main(){ vX = uv.x; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vX; varying vec3 vN, vV; uniform float uT, uL, uA; uniform vec3 uC, uH; void main(){ float q = fract(vX * uL / 0.42 - uT * 4.2); float d = smoothstep(0.1, 0.3, q) * smoothstep(0.95, 0.65, q); float f = clamp(dot(vN, vV), 0.0, 1.0); gl_FragColor = vec4(mix(uC * 0.75, uH * 1.25, d * f), uA * (0.6 + 0.4 * d)); }' });
  const o = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r * 1.35 * S, 8, closed), m); o.renderOrder = 7; o.userData.noAO = true; o.U = U; o.frustumCulled = false; scene.add(o); return o;
}

// ---------------- the 2D layer ----------------
export function hud(camera) {
  const stage = document.getElementById('stage'), cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' }); stage.insertBefore(cv, document.getElementById('flash'));
  const g = cv.getContext('2d'); const F = (px, w = 900) => `${w} ${px}px ITTInter, Arial`;
  const YEL = '#ffd23a', rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const shadow = (on, b = 14, y = 5) => { g.shadowColor = on ? 'rgba(0,0,0,0.65)' : 'transparent'; g.shadowBlur = on ? b : 0; g.shadowOffsetY = on ? y : 0; };
  const pop = (dt) => dt < 0 ? 0 : dt < 0.14 ? lerp(0.3, 1.14, dt / 0.14) : lerp(1.14, 1, clamp((dt - 0.14) / 0.1));
  const H = { project(p) { const q = p.clone().project(camera); return [(q.x * 0.5 + 0.5) * 1080, (0.5 - q.y * 0.5) * 1920]; },
    clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; shadow(false); g.clearRect(0, 0, 1080, 1920); },
    // phrase: [{w, s, hl}] the words, dim until spoken
    caption(ws, t, y = 1215) { const px = 76; g.font = F(px); const sp = 20, wd = ws.map((w) => g.measureText(w.w).width); const lines = [[]]; let x = 0; ws.forEach((w, i) => { if (x + wd[i] > 900 && lines[lines.length - 1].length) { lines.push([]); x = 0; } lines[lines.length - 1].push(i); x += wd[i] + sp; });
      g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round'; lines.forEach((ln, li) => { const W = ln.reduce((a, i) => a + wd[i], 0) + sp * (ln.length - 1); let cx = 540 - W / 2; const cy = y + (li - (lines.length - 1) / 2) * 90; for (const i of ln) { const on = t >= ws[i].s - 0.03; g.globalAlpha = on ? 1 : 0.55; g.lineWidth = 15; g.strokeStyle = '#140c08'; g.strokeText(ws[i].w, cx, cy); g.fillStyle = on ? (ws[i].hl ? YEL : '#ffffff') : '#d8cfc6'; g.fillText(ws[i].w, cx, cy); cx += wd[i] + sp; } }); g.globalAlpha = 1; },
    panel(state, col, volts, t) { const x = 44, y = 196, w = 372, h = 112; g.fillStyle = 'rgba(26,16,12,0.82)'; rr(x, y, w, h, 20); g.fill(); g.strokeStyle = 'rgba(255,200,120,0.35)'; g.lineWidth = 3; g.stroke(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = F(24, 800); g.fillStyle = '#e8d8c4'; g.fillText('POWER LINE', x + 26, y + 42); g.fillStyle = col; g.globalAlpha = state.startsWith('LIVE') ? 0.55 + 0.45 * (Math.sin(t * 9) > 0 ? 1 : 0) : 1; g.beginPath(); g.arc(x + 38, y + 78, 11, 0, 7); g.fill(); g.globalAlpha = 1; g.font = F(36); g.fillText(state, x + 62, y + 91); g.textAlign = 'right'; g.font = F(28, 800); g.fillStyle = '#fff'; if (volts) g.fillText(volts, x + w - 24, y + 89); },
    pill(text, x, y, o = {}) { const k = o.k ?? 1; if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = F(o.px ?? 42); const w = g.measureText(text).width + 52, h = (o.px ?? 42) + 34; shadow(true); g.fillStyle = o.bg || '#fff8ec'; rr(-w / 2, -h / 2, w, h, h / 2); g.fill(); shadow(false); g.fillStyle = o.fg || '#1a120c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 3); g.restore(); return w; },
    // a label tied to a world point by a leader line
    label(text, p, dx, dy, dt, o = {}) { const [ax, ay] = H.project(p), k = pop(dt); if (k <= 0) return; const x = clamp(ax + dx, 150, 930), y = ay + dy; g.strokeStyle = '#fff8ec'; g.lineWidth = 5; g.lineCap = 'round'; shadow(true, 6, 2); g.beginPath(); g.moveTo(ax, ay); g.lineTo(lerp(ax, x, Math.min(1, dt / 0.12)), lerp(ay, y, Math.min(1, dt / 0.12))); g.stroke(); g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(ax, ay, 10, 0, 7); g.fill(); shadow(false); H.pill(text, x, y, { ...o, k }); },
    badge(ok, x, y, dt, r = 62) { const k = pop(dt); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); shadow(true, 20, 6); g.fillStyle = ok ? '#22c060' : '#ff3b3b'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); shadow(false); g.strokeStyle = '#fff'; g.lineWidth = r * 0.26; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (ok) { g.moveTo(-r * 0.4, r * 0.02); g.lineTo(-r * 0.1, r * 0.34); g.lineTo(r * 0.44, -r * 0.32); } else { const q = r * 0.34; g.moveTo(-q, -q); g.lineTo(q, q); g.moveTo(q, -q); g.lineTo(-q, q); } g.stroke(); g.restore(); },
    slam(text, y, dt, col = '#ffffff', px = 124) { if (dt < 0) return; const k = dt < 0.12 ? lerp(2.2, 0.95, dt / 0.12) : lerp(0.95, 1, clamp((dt - 0.12) / 0.08)); g.save(); g.translate(540, y); g.font = F(px); const w = g.measureText(text).width, q = Math.min(1, 960 / w) * k; g.scale(q, q); g.rotate(-0.02); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#140c08'; g.lineWidth = 24; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); },
    chips(list, done, y, dt) { const k = pop(dt); if (k <= 0) return; g.font = F(33); const w = list.map((s, i) => g.measureText((i < done ? '✓ ' : `${i + 1} `) + s).width + 44), tot = w.reduce((a, b) => a + b, 0) + 12 * (list.length - 1), q = Math.min(1, 1010 / tot); g.save(); g.translate(540, y); g.scale(q * k, q * k); let x = -tot / 2; list.forEach((s, i) => { const d = i < done; shadow(true, 10, 4); g.fillStyle = d ? '#22b45c' : 'rgba(28,18,14,0.9)'; rr(x, -32, w[i], 64, 32); g.fill(); shadow(false); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = F(33); g.fillText((d ? '✓ ' : `${i + 1} `) + s, x + 22, 2); x += w[i] + 12; }); g.restore(); },
    dashLine(a, b, dt) { const [x0, y0] = H.project(a), [x1, y1] = H.project(b), k = clamp(dt / 0.35); g.strokeStyle = '#fff8ec'; g.lineWidth = 7; g.setLineDash([22, 16]); shadow(true, 6, 2); g.beginPath(); g.moveTo(x0, y0); g.lineTo(lerp(x0, x1, k), lerp(y0, y1, k)); g.stroke(); g.setLineDash([]); shadow(false); },
    g };
  return H;
}
