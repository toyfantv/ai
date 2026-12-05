// ep894 "The Strange Spider from Spain": the spider (built here: a round brown body, an orange back patch, big cartoon eyes,
// a mouth, 8 two-bone legs on foot targets), its web (a canvas texture on a rippling plane, drawn on by a progress value,
// glowing gold on a strum), a Spanish flag, oranges, the phrasebook, the tongue-twister card, claw marks, a black
// flamenco hat, and the mountain behind the village (a heightfield with a flat summit, rock spires, pines).
// Everything in metres x S (3.4 scene units a metre).
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';
import { S, canvasTex } from './toaster769.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const UP = v3(0, 1, 0);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
const sph = new THREE.SphereGeometry(1, 24, 16);
function seg(mesh, a, b, r) { const d = b.clone().sub(a), L = d.length(); mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(UP, d.normalize()); mesh.scale.set(r, L, r); }
const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const FONT = (w, px, f = 'ITTInter, Arial, sans-serif') => `${w} ${px}px ${f}`;

// ---------------------------------------------------------------- the spider
// local frame: +z forward (the eyes), +y up (the back). set({ pos, quat, feet: [8 local targets] | null, look, mouth, blink, spin, hat })
export const LEG = { a: 0.3, b: 0.36, r: 0.021 };
export function makeSpider() {
  const obj = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group(), legG = new THREE.Group(); root.add(body); obj.add(root, legG);   // legs live in world space (legG)
  const brown = std('#6a3a22', { roughness: 0.75 }), dark = std('#3e2214', { roughness: 0.8 }), orange = std('#ff7a1e', { roughness: 0.55 });
  const white = std('#fbf7ef', { roughness: 0.25 }), black = std('#141014', { roughness: 0.3 }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const m = (g, mat, x, y, z, sx, sy = sx, sz = sx, par = body) => { const o = new THREE.Mesh(g, mat); o.position.set(x * S, y * S, z * S); o.scale.set(sx * S, sy * S, sz * S); o.castShadow = true; o.receiveShadow = true; par.add(o); return o; };
  const abd = m(sph, brown, 0, 0.09, -0.2, 0.2, 0.18, 0.22);
  m(sph, orange, 0, 0.2, -0.22, 0.12, 0.07, 0.15);                         // the orange back patch
  for (let i = 0; i < 3; i++) m(sph, dark, 0, 0.24 - i * 0.025, -0.06 - i * 0.12, 0.03, 0.015, 0.04);   // stripes on the patch's front
  const head = new THREE.Group(); head.position.set(0, 0.04 * S, 0.04 * S); body.add(head);
  m(sph, brown, 0, 0, 0, 0.135, 0.12, 0.13, head);
  // fuzz tufts
  for (let i = 0; i < 14; i++) { const a = hsh(i) * 6.28, e = hsh(i + 9) * 1.2; m(new THREE.ConeGeometry(1, 2, 5), dark, Math.cos(a) * 0.16 * Math.cos(e), 0.09 + Math.sin(e) * 0.1, -0.2 + Math.sin(a) * 0.18, 0.012, 0.03, 0.012); }
  const eyes = [], pupils = [], lids = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * 0.058 * S, 0.06 * S, 0.095 * S); head.add(eg);
    m(sph, white, 0, 0, 0, 0.068, 0.078, 0.06, eg);
    const pg = new THREE.Group(); eg.add(pg); const p = m(sph, black, 0, 0, 0.045, 0.036, 0.04, 0.022, pg); m(sph, shine, 0.012, 0.016, 0.062, 0.011, 0.011, 0.006, pg); void p;
    const lid = m(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brown, 0, 0, 0, 0.072, 0.082, 0.064, eg); lid.rotation.x = -Math.PI / 2;
    eyes.push(eg); pupils.push(pg); lids.push(lid);
  }
  // a little smile mouth: a dark ellipse that opens; two fangs
  const mouth = m(sph, new THREE.MeshStandardMaterial({ color: '#1a0406', roughness: 0.4 }), 0, -0.05, 0.122, 0.04, 0.012, 0.014, head);
  const tongue = m(sph, std('#e0485a', { roughness: 0.5 }), 0, -0.012, 0.25, 0.55, 0.4, 0.5, mouth); void tongue;
  for (const s of [-1, 1]) m(new THREE.ConeGeometry(1, 2, 6), std('#f4ecdc'), s * 0.022, -0.06, 0.112, 0.009, 0.016, 0.009, head).rotation.x = Math.PI;
  // the hat: a black cordobés (flat wide brim, flat crown, red band)
  const hat = new THREE.Group(); hat.position.set(0, 0.105 * S, -0.005 * S); hat.rotation.x = -0.12; head.add(hat);
  const hm = std('#17151a', { roughness: 0.55 });
  m(cyl, hm, 0, 0, 0, 0.19, 0.008, 0.19, hat); m(cyl, hm, 0, 0.042, 0, 0.088, 0.08, 0.088, hat); m(cyl, std('#c8102e', { roughness: 0.5 }), 0, 0.012, 0, 0.09, 0.02, 0.09, hat);
  hat.visible = false;
  // legs: hips on the sides, 4 a side, front to back
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? 1 : -1, k = i % 4, hz = 0.1 - k * 0.07;
    const hip = v3(s * 0.1, 0.03, hz);
    const A = new THREE.Mesh(cyl, brown), B = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.45, 1, 8), brown), J = new THREE.Mesh(sph, dark), F = new THREE.Mesh(sph, dark);
    for (const o of [A, B, J, F]) { o.castShadow = true; legG.add(o); }
    J.scale.setScalar(LEG.r * 1.25 * S); F.scale.setScalar(LEG.r * 0.8 * S);
    const ang = s * (0.55 + k * 0.62);   // the rest direction of the foot (from +z, about +y)
    const rest = v3(Math.sin(ang) * 0.48, -0.16, Math.cos(ang) * 0.48 * (k < 2 ? 1 : 1.05) + hz * 0.4);
    legs.push({ s, k, hip, A, B, J, F, rest });
  }
  const sp = { obj, root, body, head, eyes, pupils, lids, mouth, hat, legs, abd };
  const _q = new THREE.Quaternion();
  sp.restFeet = () => legs.map((l) => l.rest.clone());
  sp.set = (o) => {
    root.position.copy(o.pos); root.quaternion.copy(o.quat || _q.identity()); root.scale.setScalar(o.scale || 1);
    body.rotation.set(o.pitch || 0, 0, o.roll || 0); body.position.y = (o.bob || 0) * S;
    head.rotation.set(o.headPitch || 0, o.headYaw || 0, o.headRoll || 0);
    root.updateMatrixWorld(true);
    const feet = o.feet || sp.restFeet();
    const inv = root.matrixWorld.clone().invert(); void inv;
    for (let i = 0; i < 8; i++) {
      const L = legs[i];
      const hipW = body.localToWorld(L.hip.clone().multiplyScalar(S));
      const fw = o.feetWorld ? o.feetWorld[i] : root.localToWorld(feet[i].clone().multiplyScalar(S));
      const sc = root.scale.x, a = LEG.a * S * sc, b = LEG.b * S * sc;
      const to = fw.clone().sub(hipW); let d = to.length(); const dir = to.clone().normalize();
      d = clamp(d, Math.abs(a - b) + 0.01, a + b - 0.002); const foot = hipW.clone().addScaledVector(dir, d);
      // the knee: up and outward
      const out = root.localToWorld(v3(L.s * 1, 1.6, 0)).sub(root.localToWorld(v3(0, 0, 0))).normalize();
      const pole = out.clone().addScaledVector(dir, -out.dot(dir)).normalize();
      const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
      const knee = hipW.clone().addScaledVector(dir, Math.cos(al) * a).addScaledVector(pole, Math.sin(al) * a);
      const r = LEG.r * S * sc;
      seg(L.A, hipW, knee, r); seg(L.B, knee, foot, r * 0.9); L.J.position.copy(knee); L.F.position.copy(foot);
      L.A.scale.x = L.A.scale.z = r; L.B.scale.x = L.B.scale.z = r * 0.9;
    }
    // eyes: look (a local direction), blink, spin (the strange swirl)
    const lk = o.look || v3(0, 0, 1);
    pupils.forEach((p, i) => { let x = clamp(lk.x, -0.6, 0.6) * 0.03 * S, y = clamp(lk.y, -0.6, 0.6) * 0.03 * S;
      if (o.spin) { const a = o.spin * (i ? 1 : -1); x = Math.cos(a) * 0.026 * S; y = Math.sin(a) * 0.026 * S; }
      p.position.set(x, y, 0); });
    const bl = o.blink ?? 0; lids.forEach((l) => { l.rotation.x = -Math.PI / 2 + (1 - bl) * -1.35; l.visible = bl > 0.02; });
    const mo = clamp(o.mouth ?? 0); mouth.scale.set((0.045 + 0.008 * mo) * S, (0.008 + 0.03 * mo) * S, 0.016 * S); mouth.position.y = (-0.052 - 0.01 * mo) * S;
    hat.visible = !!o.hat;
    root.updateMatrixWorld(true);
  };
  sp.set({ pos: v3(), feet: null });
  return sp;
}

// ---------------------------------------------------------------- the web: a canvas texture on a plane that ripples and glows
export function makeWeb(size = 1, o = {}) {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const radials = o.radials || 18, turns = o.turns || 16, R = N * 0.46;
  const pts = []; for (let i = 0; i < radials; i++) { const a = i / radials * Math.PI * 2 + (hsh(i) - 0.5) * 0.12; pts.push([Math.cos(a), Math.sin(a), 0.86 + 0.14 * hsh(i + 3)]); }
  let last = -1;
  const draw = (k) => {
    const q = Math.round(clamp(k) * 120); if (q === last) return; last = q; k = q / 120;
    c.clearRect(0, 0, N, N); c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.shadowColor = 'rgba(255,255,255,0.8)'; c.shadowBlur = 6;
    const cx = N / 2, cy = N / 2;
    // anchors to the corners/edges, then radials, then the spiral (each phase a part of k)
    const kA = clamp(k / 0.15), kR = clamp((k - 0.15) / 0.3), kS = clamp((k - 0.45) / 0.55);
    c.lineWidth = 7;
    if (o.anchors !== false) for (const [x, y] of [[0.02, 0.5], [0.98, 0.5], [0.5, 0.02], [0.2, 0.98], [0.8, 0.98]]) { if (kA <= 0) break; c.beginPath(); c.moveTo(cx, cy); c.lineTo(lerp(cx, x * N, kA), lerp(cy, y * N, kA)); c.stroke(); }
    c.lineWidth = 6;
    pts.forEach(([x, y, l], i) => { const u = clamp(kR * radials - i); if (u <= 0) return; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + x * R * l * u, cy + y * R * l * u); c.stroke(); });
    c.lineWidth = 4.5;
    if (kS > 0) { const tot = turns * radials, n = Math.floor(kS * tot); c.beginPath();
      for (let j = 0; j <= n; j++) { const i = j % radials, ring = 1 - j / tot * 0.86, [x, y, l] = pts[i]; const r = R * l * ring; const px = cx + x * r, py = cy + y * r; if (j === 0) c.moveTo(px, py); else c.lineTo(px, py); }
      c.stroke(); }
    // a hub
    if (kR > 0) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, 10, 0, 7); c.fill(); }
    tex.needsUpdate = true;
  };
  const u = { map: { value: tex }, uGlow: { value: 0 }, uAge: { value: 9 }, uAmp: { value: 0 }, uSilk: { value: new THREE.Color('#fff8ec') }, uGold: { value: new THREE.Color('#ffc64a') }, uOp: { value: 0.95 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uAge, uAmp; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float r = length(uv - 0.5) * 2.0;
      p.z += sin(r * 18.0 - uAge * 34.0) * exp(-uAge * 3.5) * uAmp * (1.0 - r * 0.6);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float uGlow, uAge, uOp; uniform vec3 uSilk, uGold; varying vec2 vUv;
      void main(){ vec4 t = texture2D(map, vUv); float r = length(vUv - 0.5) * 2.0;
        float ring = exp(-pow((r - min(uAge * 1.6, 1.4)) * 6.0, 2.0)) * exp(-uAge * 1.4);
        float g = clamp(uGlow + ring * 1.2, 0.0, 2.5);
        vec3 col = mix(uSilk, uGold, clamp(g, 0.0, 1.0)) * (0.85 + g * 1.6);
        gl_FragColor = vec4(col, t.a * uOp); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * S, size * S, 48, 48), mat);
  mesh.renderOrder = 2; mesh.u = u; mesh.draw = draw; draw(1);
  return mesh;
}

// ---------------------------------------------------------------- small props
export function orange() {
  const g = new THREE.Group();
  const o = new THREE.Mesh(new THREE.SphereGeometry(0.055 * S, 20, 14), std('#ff8a14', { roughness: 0.55 })); o.castShadow = true; g.add(o);
  const lf = new THREE.Mesh(new THREE.SphereGeometry(0.025 * S, 8, 6), std('#3d8a2a')); lf.scale.set(1, 0.3, 0.55); lf.position.set(0.015 * S, 0.055 * S, 0); lf.rotation.z = 0.5; g.add(lf);
  return g;
}
export function spanishFlag(w = 0.42, h = 0.28) {
  const tex = canvasTex(512, 340, (c, W, H) => { c.fillStyle = '#c60b1e'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffc400'; c.fillRect(0, H / 4, W, H / 2);
    // a simple shield (not the full arms): two columns and a crowned oval
    c.fillStyle = '#c60b1e'; c.beginPath(); c.ellipse(W * 0.33, H / 2, 26, 32, 0, 0, 7); c.fill(); c.strokeStyle = '#8a6a00'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#e8e0d0'; c.fillRect(W * 0.33 - 52, H / 2 - 34, 12, 68); c.fillRect(W * 0.33 + 40, H / 2 - 34, 12, 68);
    c.fillStyle = '#d4a017'; c.fillRect(W * 0.33 - 22, H / 2 - 50, 44, 12); });
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, (h + 0.32) * S, 8), std('#d8c8a0', { metalness: 0.4, roughness: 0.35 })); pole.position.y = (h + 0.32) / 2 * S; pole.castShadow = true; g.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016 * S, 10, 8), std('#e0b030', { metalness: 0.6, roughness: 0.3 })); knob.position.y = (h + 0.33) * S; g.add(knob);
  const geo = new THREE.PlaneGeometry(w * S, h * S, 20, 6); geo.translate(w / 2 * S, 0, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })); cloth.position.y = (h / 2 + 0.3) * S; cloth.castShadow = true; g.add(cloth);
  const base = geo.attributes.position.array.slice();
  g.wave = (t, amt = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] / (w * S); p.setZ(i, Math.sin(x * 7 - t * 9) * 0.035 * S * x * amt); p.setY(i, base[i * 3 + 1] - x * x * 0.02 * S * (1 - amt)); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.wave(0); return g;
}
// the phrasebook: two covers on a spine (open(k): 0 shut, 1 flat open), held at its spine
export function phrasebook() {
  const g = new THREE.Group(), W = 0.17, H = 0.24, T = 0.022;
  const cover = canvasTex(400, 560, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d6202f'); gr.addColorStop(1, '#a3101e'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffc400'; c.fillRect(0, h * 0.34, w, h * 0.3); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = FONT(900, 64); c.fillText('SPANISH', w / 2, 120); c.font = FONT(900, 46); c.fillText('IS EASY!', w / 2, 180);
    c.fillStyle = '#a3101e'; c.font = FONT(900, 88); c.fillText('¡Ñ!', w / 2, h * 0.53); c.fillStyle = '#ffe9b0'; c.font = FONT(800, 30); c.fillText('phrasebook', w / 2, h - 40); });
  const pages = canvasTex(400, 560, (c, w, h) => { c.fillStyle = '#fbf3df'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a4a3a'; for (let i = 0; i < 16; i++) c.fillRect(30, 50 + i * 30, 120 + 200 * hsh(i), 8); });
  const mk = (map, x) => { const p = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(W * S, H * S, T * 0.5 * S), [std('#a3101e'), std('#a3101e'), std('#fbf3df'), std('#fbf3df'), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: pages, roughness: 0.8 })]);
    b.position.x = x * W / 2 * S; b.castShadow = true; p.add(b); g.add(p); return p; };
  const front = mk(cover, 1), back = mk(pages, -1);
  back.children[0].material[4] = new THREE.MeshStandardMaterial({ color: '#a3101e', roughness: 0.6 }); back.children[0].material[5] = new THREE.MeshStandardMaterial({ map: pages, roughness: 0.8 });
  g.open = (k) => { front.rotation.y = -k * Math.PI / 2 * 0.98; back.rotation.y = k * Math.PI / 2 * 0.98; front.position.z = T * 0.25 * S; back.position.z = -T * 0.25 * S; };
  g.open(0); g.W = W; g.H = H; return g;
}
export function twisterCard() {
  const tex = canvasTex(900, 640, (c, w, h) => { c.fillStyle = '#fbefd2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8102e'; c.lineWidth = 18; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#c8102e'; c.textAlign = 'center'; c.font = FONT(900, 62); c.fillText('TRY THIS:', w / 2, 100);
    c.fillStyle = '#2a1a10'; c.font = FONT(800, 46);
    ['Tomorrow morning, the strange', 'spider from Spain skillfully', 'scratches the spider web', 'on the mountain.'].forEach((l, i) => c.fillText(l, w / 2, 200 + i * 84));
    c.font = FONT(900, 54); c.fillStyle = '#e07a00'; c.fillText('ñ ñ ñ ñ ñ ñ ñ', w / 2, h - 44); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * S, 0.355 * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = true; return m;
}
// three claw marks (reveal(k): 0..1 drawn top to bottom)
export function clawMarks() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let last = -1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32 * S, 0.32 * S), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.reveal = (k) => { const q = Math.round(clamp(k) * 30); if (q === last) return; last = q; k = q / 30; c.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 3; i++) { const u = clamp(k * 1.4 - i * 0.2); if (u <= 0) continue; const x0 = 70 + i * 55, y0 = 30 + i * 6;
      c.strokeStyle = 'rgba(70,50,35,0.85)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 - 30, y0 + 100, x0 - 18, y0 + 30 + 170 * u); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + 7, y0 + 4); c.quadraticCurveTo(x0 - 22, y0 + 100, x0 - 11, y0 + 30 + 170 * u); c.stroke(); }
    tex.needsUpdate = true; };
  m.reveal(0); return m;
}

// ---------------------------------------------------------------- the mountain (metres): a peak behind the village, flat on top
export const SUM = { x: 0, y: 160, z: -230 };   // the summit plateau's centre (metres)
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), w); };
const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.03 + 7, y * 2.03 - 3) * 0.27 + vn(x * 4.1 - 11, y * 4.1 + 5) * 0.15 + vn(x * 8.3 + 3, y * 8.3) * 0.08;
export function mountainH(x, z) {
  const dx = x - SUM.x, dz = (z - SUM.z) * 1.15, r = Math.hypot(dx, dz);
  const ridge = Math.abs(Math.sin(Math.atan2(dz, dx) * 2.5 + 0.7));
  const cone = (SUM.y - 14) * Math.exp(-Math.pow(r / (100 + 26 * ridge), 1.45));
  const n = (fbm(x * 0.018, z * 0.018) - 0.5) * 34 * smooth(10, 50, r) + (fbm(x * 0.07, z * 0.07) - 0.5) * 6 * smooth(8, 30, r);
  let h = (cone + n + 14 + Math.max(0, -z - 120) * 0.05) * smooth(40, 105, -z) - 3 * (1 - smooth(40, 70, -z));
  const top = SUM.y; h = lerp(top + (fbm(x * 0.4, z * 0.4) - 0.5) * 0.25, h, smooth(9, 16, r));
  return h;
}
export function mountain(scene) {
  const g = new THREE.Group(); scene.add(g);
  const C = { rock: [new THREE.Color('#8a7460'), new THREE.Color('#9c8670'), new THREE.Color('#6e5a4a'), new THREE.Color('#b0967a')], grass: [new THREE.Color('#8e9a48'), new THREE.Color('#a8a058'), new THREE.Color('#748a3e')], top: new THREE.Color('#b8a27e') };
  const build = (X0, X1, Z0, Z1, nx, nz, drop, mask) => {
    const pos = [], col = [], c = new THREE.Color();
    const P = (i, j) => { const x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz); return [x, mountainH(x, z) - drop(x, z), z]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
      for (const tri of [[a, d, b], [b, d, e]]) {
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        if (mask && !mask(cx, cz)) continue;
        const n = new THREE.Vector3(...tri[1]).sub(v3(...tri[0])).cross(v3(...tri[2]).sub(v3(...tri[0]))).normalize(); const steep = 1 - Math.abs(n.y);
        const rs = Math.hypot(cx - SUM.x, cz - SUM.z);
        if (rs < 10) c.copy(C.top).offsetHSL(0, 0, (hsh(cx * 3.1 + cz) - 0.5) * 0.05);
        else if (steep < 0.42 && cy < SUM.y - 25) c.copy(C.grass[Math.floor(hsh(Math.floor(cx / 7) + Math.floor(cz / 7) * 31) * 3)]);
        else c.copy(C.rock[Math.floor(hsh(Math.floor(cy / 4) * 1.7 + Math.floor(cx / 20)) * 4)]);
        c.offsetHSL(0, 0, (hsh(cx * 1.3 + cz * 0.7) - 0.5) * 0.05);
        for (const p of tri) { pos.push(p[0] * S, p[1] * S, p[2] * S); col.push(c.r, c.g, c.b); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); mesh.receiveShadow = true; mesh.castShadow = true; g.add(mesh); return mesh;
  };
  // coarse (sunk under the summit), fine round the summit
  build(-420, 420, -620, -36, 168, 118, (x, z) => (Math.hypot(x - SUM.x, z - SUM.z) < 34 ? 1.2 : 0));
  build(SUM.x - 36, SUM.x + 36, SUM.z - 36, SUM.z + 36, 96, 96, () => 0, (x, z) => Math.hypot(x - SUM.x, z - SUM.z) < 35);
  // pines on the mid slopes (instanced cones on trunks)
  { const n = 520, cone = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.6, 7), std('#3e6a2c', { roughness: 0.9, flatShading: true }), n), Mx = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < 4000 && k < n; i++) { const x = (hsh(i * 1.31) - 0.5) * 640, z = -80 - hsh(i * 2.77) * 420; const y = mountainH(x, z); if (y > SUM.y - 30 || y < 16) continue;
      const dx = mountainH(x + 2, z) - y, dz = mountainH(x, z + 2) - y; if (Math.hypot(dx, dz) > 2.2) continue; const s = 2.2 + hsh(i) * 1.8;
      Mx.compose(v3(x * S, (y + s * 1.2) * S, z * S), new THREE.Quaternion(), v3(s * S, s * S, s * S)); cone.setMatrixAt(k++, Mx); }
    cone.count = k; cone.castShadow = true; cone.receiveShadow = true; g.add(cone); }
  // rock spires on the summit (the web's posts) and boulders
  const rockM = std('#8a7460', { roughness: 0.95, flatShading: true });
  const rock = (x, y, z, sx, sy, sz, ry = 0, seed = 1) => { const geo = new THREE.DodecahedronGeometry(1, 1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.8 + 0.35 * hsh(i * 0.37 + seed); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rockM); m.position.set(x * S, y * S, z * S); m.scale.set(sx * S, sy * S, sz * S); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  g.spires = [];
  for (const s of [-1, 1]) { const x = SUM.x + s * 3.3, z = SUM.z; g.spires.push(v3(x, SUM.y, z));
    rock(x, SUM.y + 1.1, z, 1.1, 1.6, 1.0, s, 3 + s); rock(x + s * 0.1, SUM.y + 3.2, z, 0.75, 1.5, 0.7, s * 2, 5 + s); rock(x - s * 0.05, SUM.y + 4.9, z, 0.45, 1.0, 0.45, s * 3, 7 + s); }
  for (const [x, z, s] of [[-6, 4, 0.9], [6.5, -3, 1.1], [-5, -6, 0.8], [4, 6.5, 0.6], [-7.5, -1, 0.7]]) rock(SUM.x + x, SUM.y + s * 0.4, SUM.z + z, s, s * 0.7, s * 0.9, x, x * z);
  return g;
}
