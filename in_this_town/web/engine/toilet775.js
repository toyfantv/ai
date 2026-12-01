// Episode 775 (UNH-015 "You Need the Toilet During a Maths Test", an original RelatableDZack-style skit): the props and the
// effects built in code. Sketchfab / Polyfork models carry the hero parts (credits: web/assets/polyfork/LICENCE_ep775.md); built
// here: the hall monitor's sash, the wooden HALL PASS paddle on a cord, the lone toilet cubicle door with its sign and a vacant /
// engaged bolt, the maths board writing, the personal rain cloud (puffs, rain streaks, splash rings), the photocopier's paper
// spray, bubbles, the anime strain marks, the count numerals, the feather blizzard, the dragon's fire puff, sea-floor caustics
// (a material patch), the god rays, marine snow, the wall burst (chunks, a water jet), the turf breach (clods, dust, lance
// splinters), low-gravity moon dust, the starfield. Every update is a pure function of t (render workers run frame ranges in
// parallel); world inputs are in world units (metres x S).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp } from './core.js';
import { S, wrap, canvasTex, hash, softTex } from './toaster769.js';
import * as K from './vfxkit/index.js';
import { vfxTex } from './unh770.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const CHR = () => new THREE.MeshStandardMaterial({ color: '#d9dde3', metalness: 1.0, roughness: 0.22, envMapIntensity: 1.3 });
const sprite = (map, color, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, depthWrite: false, transparent: true, fog: false, ...o })); s.userData.noAO = true; return s; };
const noAO = (g) => { g.userData.noAO = true; g.traverse((o) => { o.userData.noAO = true; if (o.isMesh) o.castShadow = false; }); return g; };

// ---------------------------------------------------------------- costumes and props
// the hall monitor's sash: a satin band from the left shoulder to the right hip round an ellipse (rx, rz metres: the torso's
// half width / depth), HALL MONITOR printed on the front run, a badge. Built round its own centre; attach to the torso.
export function sash(rx = 0.2, rz = 0.13, h = 0.5) {
  const tex = canvasTex(1024, 64, (c, w, hh) => { c.fillStyle = '#e8c43a'; c.fillRect(0, 0, w, hh); c.fillStyle = '#b8901a'; c.fillRect(0, 0, w, 5); c.fillRect(0, hh - 5, w, 5);
    c.fillStyle = '#2a2a2a'; c.font = FONT(900, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HALL MONITOR', w * 0.25, hh / 2 + 2); });
  return wrap((m) => {
    const n = 96, wd = 0.075, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, x = Math.sin(a) * rx * 1.08, z = Math.cos(a) * rz * 1.12, y = -Math.sin(a) * h * 0.5;   // front (a = 0) mid, rising to the left shoulder
      const ny = v3(Math.sin(a) * 0.35, 1, 0).normalize();
      for (const s of [-1, 1]) { pos.push(x + ny.x * wd * 0.5 * s, y + ny.y * wd * 0.5 * s, z); uv.push(i / n, s > 0 ? 1 : 0); }
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide }), 0, 0, 0, m);
    const badge = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 24), std('#d9b440', { metalness: 1, roughness: 0.3 }), -rx * 0.35, h * 0.12, rz * 1.18, m); badge.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 5), std('#c83a2e', { roughness: 0.5 }), -rx * 0.35, h * 0.12, rz * 1.18 + 0.006, m).rotation.x = Math.PI / 2;
  });
}
// the hall pass: a varnished wooden paddle (0.36 m), HALL PASS burnt into it, a hole in the handle with a red cord loop
export function hallPass() {
  const tex = canvasTex(512, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#c98a4a'); g.addColorStop(1, '#a8682e'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(90,50,20,${0.08 + 0.1 * hash(i)})`; c.lineWidth = 1 + 2 * hash(i + 3); c.beginPath(); const y = hash(i + 7) * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 12 * (hash(i) - 0.5), w * 0.6, y - 10, w, y + 8 * (hash(i + 2) - 0.5)); c.stroke(); }
    c.fillStyle = '#3a1e0c'; c.font = FONT(900, 92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HALL', w / 2, h * 0.32); c.fillText('PASS', w / 2, h * 0.72);
    c.strokeStyle = '#3a1e0c'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); });
  return wrap((m) => {
    const wood = new THREE.MeshStandardMaterial({ color: '#d39a5e', roughness: 0.42 }), face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
    rbox(0.22, 0.12, 0.014, 0.01, wood, 0, 0.06, 0, m);
    for (const s of [1, -1]) { const f = mesh(new THREE.PlaneGeometry(0.205, 0.105), face, 0, 0.06, s * 0.0072, m); if (s < 0) f.rotation.y = Math.PI; }
    const hd = rbox(0.05, 0.16, 0.016, 0.012, wood, 0, -0.08, 0, m); void hd;
    const ring = mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24), std('#c42a2a', { roughness: 0.6 }), 0, -0.17, 0, m); ring.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.018, 12), std('#2a1408'), 0, -0.14, 0, m).rotation.x = Math.PI / 2;
  });
}
// the lone toilet cubicle door: a laminate door between two partition posts with chrome feet, a top rail, a TOILETS sign with a
// pictogram, the bolt indicator (VACANT green / ENGAGED red), chrome handle. Door hinge on the left post; .open(k) swings it.
export function cubicleDoor() {
  const sign = canvasTex(512, 512, (c, w) => { c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, w, w); c.fillStyle = '#1d4f8f'; c.beginPath(); c.roundRect(18, 18, w - 36, w - 36, 40); c.fill();
    c.fillStyle = '#ffffff'; c.font = FONT(900, 96); c.textAlign = 'center'; c.fillText('TOILET', w / 2, 140);
    const man = (x) => { c.beginPath(); c.arc(x, 220, 30, 0, 7); c.fill(); c.fillRect(x - 36, 260, 72, 110); c.fillRect(x - 34, 370, 28, 100); c.fillRect(x + 6, 370, 28, 100); };
    const wom = (x) => { c.beginPath(); c.arc(x, 220, 30, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 24, 260); c.lineTo(x + 24, 260); c.lineTo(x + 56, 400); c.lineTo(x - 56, 400); c.closePath(); c.fill(); c.fillRect(x - 26, 400, 20, 70); c.fillRect(x + 6, 400, 20, 70); };
    man(150); wom(362); c.fillRect(w / 2 - 4, 200, 8, 270); });
  const ind = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#2b2b2b'; c.fillRect(0, 0, w, h); c.fillStyle = '#2fb24a'; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = '#fff'; c.font = FONT(900, 50); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VACANT', w / 2, h / 2 + 2); });
  return wrap((m, g) => {
    const lam = new THREE.MeshStandardMaterial({ color: '#2d8fa8', roughness: 0.35, metalness: 0.05 }), edge = std('#1f6377', { roughness: 0.4 }), chr = CHR();
    const H = 2.0, Wd = 0.72, foot = 0.14;
    for (const x of [-Wd / 2 - 0.04, Wd / 2 + 0.04]) { rbox(0.05, H, 0.05, 0.008, chr, x, foot + H / 2, 0, m); mesh(new THREE.CylinderGeometry(0.03, 0.04, foot, 16), chr, x, foot / 2, 0, m); }
    rbox(Wd + 0.16, 0.05, 0.06, 0.01, chr, 0, foot + H + 0.025, 0, m);
    const hinge = new THREE.Group(); hinge.position.set(-Wd / 2, 0, 0); m.add(hinge);
    const door = new THREE.Group(); hinge.add(door);
    rbox(Wd, H - 0.06, 0.03, 0.01, lam, Wd / 2, foot + 0.03 + (H - 0.06) / 2, 0, door);
    box(Wd - 0.02, 0.012, 0.032, edge, Wd / 2, foot + 0.03, 0, door);
    mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.4 }), Wd / 2, foot + 1.55, 0.0165, door);
    mesh(new THREE.PlaneGeometry(0.13, 0.05), new THREE.MeshStandardMaterial({ map: ind, roughness: 0.3, emissive: '#1a6a2a', emissiveIntensity: 0.4 }), Wd - 0.1, foot + 1.0, 0.0165, door);
    const hnd = rbox(0.03, 0.14, 0.03, 0.01, chr, Wd - 0.07, foot + 0.88, 0.035, door); void hnd;
    for (const y of [0.3, 1.7]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 12), chr, 0.0, foot + y, 0.018, door);
    g.userData.open = (k) => { hinge.rotation.y = -1.6 * k; };
    g.userData.w = Wd; g.userData.h = H + foot;
  });
}
// a chalk-written blackboard sheet (white on transparent): lines [text, x, y, px] in a w x h metre plane
export function chalkLines(lines, w = 2.4, h = 1.0, col = 'rgba(245,245,238,0.92)') {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = col; c.textBaseline = 'middle';
    for (const [t, x, y, px, al = 'left'] of lines) { c.font = `700 ${px}px "Comic Sans MS", ITTInter, cursive`; c.textAlign = al; c.fillText(t, x * cw, y * ch); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.userData.noAO = true; return m;
}
// an exam sheet on a desk: printed sums, boxes, a name line (0.21 x 0.297 m), lying flat
export function examSheet(i = 0) {
  const tex = canvasTex(256, 362, (c, w, h) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); c.fillStyle = '#20242a'; c.font = FONT(900, 22); c.fillText('MATHS TEST', 16, 32);
    c.font = FONT(500, 15); for (let k = 0; k < 7; k++) { const a = 3 + Math.floor(hash(i * 9 + k) * 40), b = 2 + Math.floor(hash(i * 5 + k) * 12); c.fillText(`${k + 1}. ${a} x ${b} =`, 16, 72 + k * 40); c.strokeStyle = '#8a929a'; c.strokeRect(150, 56 + k * 40, 80, 26); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21 * S, 0.297 * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- the rain cloud: a small grey cumulus (puffs), its rain (streaks)
// and splash rings at the ground under it. update(t, centre, groundY, k): centre world, k 0..1 grows it in
export function rainCloud(nDrops = 140) {
  const g = new THREE.Group(); g.userData.noAO = true; const tx = vfxTex();
  const puffs = new THREE.Group(); g.add(puffs);
  const mat = new THREE.MeshStandardMaterial({ color: '#8d96a3', roughness: 1, emissive: '#3a414b', emissiveIntensity: 0.3 });
  for (let i = 0; i < 16; i++) { const r = 0.09 + 0.07 * hash(i), a = hash(i + 1) * 6.283, d = 0.16 * Math.sqrt(hash(i + 2));
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r * S, 3), mat); s.position.set(Math.cos(a) * d * 1.4 * S, (0.02 + 0.08 * hash(i + 3) - (d > 0.12 ? 0.04 : 0)) * S, Math.sin(a) * d * 0.9 * S); s.scale.y = 0.8; s.castShadow = true; puffs.add(s); }
  const wisps = Array.from({ length: 8 }, (_, i) => { const s = sprite(tx.smokePuff, '#9aa3ad', { opacity: 0.55 }); s.userData.i = i; g.add(s); return s; });
  const streakGeo = new THREE.PlaneGeometry(0.006 * S, 0.12 * S), streakMat = new THREE.MeshBasicMaterial({ color: '#cfe2f4', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const drops = new THREE.InstancedMesh(streakGeo, streakMat, nDrops); drops.frustumCulled = false; drops.userData.noAO = true; g.add(drops);
  const ringMat = new THREE.MeshBasicMaterial({ map: softTex, color: '#dceaf6', transparent: true, opacity: 0.5, depthWrite: false });
  const rings = Array.from({ length: 14 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 24), ringMat.clone()); r.rotation.x = -Math.PI / 2; r.userData.noAO = true; g.add(r); return r; });
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = v3(1, 1, 1);
  g.update = (t, c, groundY, k = 1, cam = null) => {
    g.visible = k > 0.01; if (!g.visible) return;
    puffs.position.copy(c); puffs.scale.setScalar(0.3 + 0.7 * K.easeOutBack(k)); puffs.rotation.y = t * 0.3;
    puffs.children.forEach((s, i) => { s.position.y = s.position.y * 0 + (0.02 + 0.08 * hash(i + 3)) * S + Math.sin(t * 2 + i) * 0.006 * S; });
    wisps.forEach((s, i) => { const a = hash(i * 3) * 6.283 + t * 0.4; s.position.set(c.x + Math.cos(a) * 0.2 * S, c.y + 0.04 * S + 0.03 * Math.sin(t + i) * S, c.z + Math.sin(a) * 0.12 * S); s.scale.setScalar(0.25 * S * k); s.material.rotation = t * 0.2 + i; });
    const top = c.y - 0.05 * S, fall = top - groundY, rain = clamp((k - 0.4) / 0.6);
    if (cam) q.copy(cam.quaternion);
    for (let i = 0; i < nDrops; i++) { const P = 0.38 + 0.12 * hash(i * 1.3), ph = ((t + hash(i) * P) % P) / P, a = hash(i * 2.1) * 6.283, d = 0.17 * Math.sqrt(hash(i * 3.7)) * S;
      const y = top - ph * fall; sc.setScalar(rain > hash(i * 5.1) ? 1 : 0);
      mm.compose(v3(c.x + Math.cos(a) * d * 1.3, y, c.z + Math.sin(a) * d * 0.9), cam ? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(cam.position.x - c.x, cam.position.z - c.z), 0)) : q, sc); drops.setMatrixAt(i, mm); }
    drops.instanceMatrix.needsUpdate = true;
    rings.forEach((r, i) => { const P = 0.45, ph = ((t + hash(i * 7) * P) % P) / P, a = hash(i * 4.4 + Math.floor((t + hash(i * 7) * P) / P)) * 6.283, d = 0.16 * Math.sqrt(hash(i * 9.2)) * S;
      r.position.set(c.x + Math.cos(a) * d * 1.3, groundY + 0.004 * S, c.z + Math.sin(a) * d * 0.9); r.scale.setScalar((0.01 + 0.05 * ph) * S); r.material.opacity = 0.55 * (1 - ph) * rain; r.visible = groundY > -1e8; });
  };
  return g;
}
// a rain-soaked look for the monitor: dark wet spots grow on her shoulders and hair (sprites hugging the body are cheap; the drips
// run in update). update(t, pts[], k)
export function drips(n = 30) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = sprite(softTex, '#d6ecff', { opacity: 0.8 }); g.add(s); return s; });
  g.update = (t, pts, k = 1) => { ss.forEach((s, i) => { const p = pts[i % pts.length], P = 0.5 + 0.4 * hash(i), ph = ((t + hash(i * 3) * P) % P) / P;
    s.position.set(p.x + (hash(i * 2) - 0.5) * 0.05 * S, p.y - ph * 0.25 * S, p.z + (hash(i * 5) - 0.5) * 0.05 * S); s.scale.setScalar(0.012 * S); s.material.opacity = 0.8 * k * (1 - ph); }); };
  return g;
}

// ---------------------------------------------------------------- the photocopier's paper spray: printed sheets shot out behind
// the copier as it rides, tumbling and fluttering down. update(t, t0, emit(tt) -> { p, back }, floorY)
export function paperSpray(n = 70) {
  const tex = canvasTex(128, 180, (c, w, h) => { c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h); c.fillStyle = '#545a62'; c.font = FONT(900, 15); c.fillText('MATHS TEST', 10, 22); c.fillStyle = '#8a9299'; for (let i = 0; i < 10; i++) c.fillRect(10, 38 + i * 13, w - 24 - 26 * hash(i), 4); });
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
  const sheets = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21 * S, 0.297 * S, 4, 1), mat); m.castShadow = true; m.userData.noAO = true; g.add(m); return m; });
  g.update = (t, t0, emit, floorY, dur = 2.5) => { const r = t - t0; g.visible = r > 0; if (!g.visible) return;
    sheets.forEach((m, i) => { const born = (i / n) * dur * 0.8 + 0.05 * hash(i), age = r - born; m.visible = age > 0 && age < 2.2; if (!m.visible) return;
      const e = emit(t0 + born), sp = (2.2 + 2.2 * hash(i * 3)) * S, up = (1.4 + 1.6 * hash(i * 5)) * S, side = (hash(i * 7) - 0.5) * 3 * S;
      const drag = (1 - Math.exp(-2.2 * age)) / 2.2;
      const p = e.p.clone().addScaledVector(e.back, sp * drag).add(v3(0, up * drag - 0.5 * 2.2 * S * age * age * 0.6, 0)).addScaledVector(e.side, side * drag);
      p.y = Math.max(floorY + (0.003 + 0.002 * (i % 5)) * S, p.y); m.position.copy(p);
      const settled = p.y <= floorY + 0.012 * S;
      m.rotation.set(settled ? -Math.PI / 2 : age * (5 + 6 * hash(i)) + i, age * (3 + 4 * hash(i * 2)), settled ? hash(i) * 6 : age * 4 * (hash(i * 4) - 0.5)); }); };
  return g;
}

// ---------------------------------------------------------------- bubbles: wobbling rising spheres (a fresnel rim), from emitters
export function bubbles(n = 120) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {},
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.2) * 0.9 + 0.05; vec3 c = mix(vec3(0.75, 0.92, 1.0), vec3(1.0), pow(f, 6.0)); float spec = smoothstep(0.93, 1.0, dot(normalize(vN), normalize(vec3(-0.4, 0.8, 0.45)))); gl_FragColor = vec4(c + spec, a + spec); }' });
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), mat, n); im.frustumCulled = false; g.add(im);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3();
  // emitters: [{ p, rate (0..1 of the bubbles), size metres, rise metres/s, spread metres, t0 }]
  g.update = (t, emitters) => { let i = 0; const tot = emitters.reduce((a, e) => a + e.rate, 0) || 1;
    for (const e of emitters) { const cnt = Math.round(n * e.rate / tot); for (let k = 0; k < cnt && i < n; k++, i++) { const P = 1.2 + 1.4 * hash(i * 1.7), age = (t - (e.t0 ?? -99) - hash(i) * P);
        const ph = ((t + hash(i * 3.3) * P) % P) / P, born = age > 0 ? 1 : 0;
        const r = (e.size ?? 0.02) * (0.4 + 1.2 * hash(i * 5.1)) * S, y = ph * (e.rise ?? 0.8) * P * S;
        const wob = Math.sin(t * (6 + 4 * hash(i)) + i) * 0.02 * S;
        s.set(r * (1 + 0.15 * Math.sin(t * 13 + i)), r * (1 - 0.12 * Math.sin(t * 13 + i)), r).multiplyScalar(born);
        mm.compose(v3(e.p.x + (hash(i * 7) - 0.5) * (e.spread ?? 0.2) * S + wob, e.p.y + y, e.p.z + (hash(i * 9) - 0.5) * (e.spread ?? 0.2) * S), q, s); im.setMatrixAt(i, mm); } }
    for (; i < n; i++) { mm.makeScale(0, 0, 0); im.setMatrixAt(i, mm); }
    im.instanceMatrix.needsUpdate = true; };
  return g;
}

// ---------------------------------------------------------------- the strain marks round a grip (anime "tension" ticks: short white
// strokes flicking out, a few sweat drops) as camera-facing sprites. update(t, c, cam, k, R metres)
export function strainMarks() {
  const tick = canvasTex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(w / 2 - 10, 0); c.lineTo(w / 2 + 10, 0); c.lineTo(w / 2 + 2, h); c.lineTo(w / 2 - 2, h); c.fill(); });
  const vein = canvasTex(128, 128, (c, w) => { c.strokeStyle = '#ff3a4a'; c.lineWidth = 12; c.lineCap = 'round'; for (let k = 0; k < 4; k++) { c.save(); c.translate(w / 2, w / 2); c.rotate(k * Math.PI / 2); c.beginPath(); c.moveTo(10, 14); c.quadraticCurveTo(34, 14, 40, 44); c.stroke(); c.restore(); } });
  const g = new THREE.Group(); g.userData.noAO = true;
  const ts = Array.from({ length: 14 }, () => { const s = sprite(tick, hdr('#ffffff', 1.6), { toneMapped: false }); g.add(s); return s; });
  const vs = Array.from({ length: 2 }, () => { const s = sprite(vein, '#ffffff'); g.add(s); return s; });
  g.update = (t, c, cam, k = 1, R = 0.3, veinAt = []) => { g.visible = k > 0.01; if (!g.visible) return;
    const right = v3(1, 0, 0).applyQuaternion(cam.quaternion), up = v3(0, 1, 0).applyQuaternion(cam.quaternion), st = Math.floor(t * 12);
    ts.forEach((s, i) => { const a = (i / ts.length) * 6.283 + hash(st + i) * 0.5, rr = R * S * (0.75 + 0.3 * hash(st * 3 + i)); s.visible = hash(st * 7 + i) < 0.75 * k;
      s.position.copy(c).addScaledVector(right, Math.cos(a) * rr).addScaledVector(up, Math.sin(a) * rr); s.material.rotation = a - Math.PI / 2; s.scale.set(0.03 * S, 0.12 * S * (0.7 + 0.6 * hash(st + i * 3)), 1); });
    vs.forEach((s, i) => { const p = veinAt[i]; s.visible = !!p && k > 0.3; if (!s.visible) return; s.position.copy(p); const pul = 1 + 0.25 * Math.abs(Math.sin(t * 14 + i)); s.scale.setScalar(0.11 * S * pul); }); };
  return g;
}
// the count numerals: big chunky numbers (yellow, a dark outline) popping in front of the camera, one per beat
export function countNumerals(max = 8) {
  const texs = Array.from({ length: max + 1 }, (_, n) => canvasTex(256, 256, (c, w) => { c.font = FONT(900, 210); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 26; c.strokeStyle = '#16131f'; c.strokeText(String(n), w / 2, w / 2 + 10); c.fillStyle = n === max ? '#ff4a3a' : '#ffd23a'; c.fillText(String(n), w / 2, w / 2 + 10); }));
  const s = sprite(texs[1], '#ffffff', { depthTest: false }); s.renderOrder = 20; const g = new THREE.Group(); g.add(s); g.userData.noAO = true;
  // beats: [t1..tmax]; at: (cam) -> world point in the frame
  g.update = (t, beats, at, cam) => { let n = 0; beats.forEach((b, i) => { if (t >= b) n = i + 1; }); g.visible = n > 0 && t < beats[beats.length - 1] + 0.45; if (!g.visible) return;
    s.material.map = texs[n]; const r = t - beats[n - 1], pop = K.easeOutBack(K.remap(r, 0, 0.09)); s.position.copy(at(cam, n)); s.scale.setScalar((n === max ? 0.95 : 0.6) * S * (0.4 + 0.6 * pop)); s.material.opacity = 1 - K.remap(r, 0.3, 0.45) * (n === max ? 1 : 0.0); };
  return g;
}

// ---------------------------------------------------------------- feathers: a blizzard of white down feathers from pillow bursts,
// drifting and see-sawing down (instanced quads with a feather texture); lit warm by the dragon's fire (uFire)
export function feathers(n = 420) {
  const tex = canvasTex(128, 256, (c, w, h) => { c.translate(w / 2, h / 2); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h * 0.45); c.quadraticCurveTo(6, 0, 0, -h * 0.45); c.stroke();
    for (let i = 0; i < 26; i++) { const y = -h * 0.4 + i * h * 0.03, L = 40 * Math.sin(Math.PI * (i + 2) / 30); c.strokeStyle = `rgba(255,255,255,${0.55 + 0.3 * hash(i)})`; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(2 * s, y); c.quadraticCurveTo(L * 0.6 * s, y - 8, L * s, y - 20); c.stroke(); } } });
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false, emissive: '#ff9a3a', emissiveIntensity: 0 });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1 * S, 0.2 * S), mat, n); im.frustumCulled = false; g.add(im);
  const mm = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), sc = v3(1, 1, 1);
  // bursts: [{ p (world), t0, k (share), v (world units/s spread) }]; floorY; fire 0..1
  g.update = (t, bursts, floorY, fire = 0) => { mat.emissiveIntensity = 0.8 * fire; let i = 0; const tot = bursts.reduce((a, b) => a + (b.k ?? 1), 0) || 1;
    for (const b of bursts) { const cnt = Math.round(n * (b.k ?? 1) / tot); for (let k = 0; k < cnt && i < n; k++, i++) { const age = t - b.t0 - 0.03 * hash(i);
        if (age <= 0) { mm.makeScale(0, 0, 0); im.setMatrixAt(i, mm); continue; }
        const dir = v3(hash(i * 1.1) - 0.5, hash(i * 2.3) * 0.9 - 0.15, hash(i * 3.7) - 0.5).normalize(), sp = (b.v ?? 3.2) * S * (0.4 + 0.8 * hash(i * 4.9));
        const drag = (1 - Math.exp(-3.5 * age)) / 3.5, sink = 0.35 * S * Math.max(0, age - 0.3);
        const p = b.p.clone().addScaledVector(dir, sp * drag); p.y -= sink; p.x += Math.sin(age * (2.5 + hash(i)) * 2 + i) * 0.12 * S * Math.min(1, age); p.y = Math.max(floorY + 0.01 * S, p.y);
        e.set(Math.sin(age * 3 + i) * 1.2, age * (2 + 3 * hash(i * 6)) + i, Math.cos(age * 2.6 + i) * 0.9); q.setFromEuler(e); sc.setScalar(0.6 + 0.7 * hash(i * 8));
        mm.compose(p, q, sc); im.setMatrixAt(i, mm); } }
    for (; i < n; i++) { mm.makeScale(0, 0, 0); im.setMatrixAt(i, mm); }
    im.instanceMatrix.needsUpdate = true; };
  return g;
}
// pillow bursts: puffs of down (white smoke puffs) at a hit point
export function puffBurst(n = 10) {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = sprite(tx.smokePuff, '#ffffff'); g.add(s); return s; });
  g.update = (t, hits) => { let any = false; ss.forEach((s, i) => { const h = hits[i % Math.max(1, hits.length)]; if (!h) { s.visible = false; return; } const r = t - h.t0 - 0.02 * i, k = K.remap(r, 0, 0.9);
      s.visible = r > 0 && k < 1; if (!s.visible) return; any = true; const a = hash(i * 3) * 6.283;
      s.position.copy(h.p).add(v3(Math.cos(a) * 0.35 * k * S, 0.15 * k * S, Math.sin(a) * 0.35 * k * S)); s.scale.setScalar((0.2 + 0.5 * K.easeOutExpo(k)) * S * (h.s ?? 1)); s.material.opacity = 0.8 * (1 - k); s.material.rotation = a; }); g.visible = any || true; };
  return g;
}
// the dragon's fire puff: a short cone of flame sprites (HDR orange core to red smoke) from the mouth along dir, and a warm light
export function firePuff(n = 40) {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const fl = Array.from({ length: n }, (_, i) => { const s = sprite(i % 4 ? softTex : tx.smokePuff, hdr('#ff9a2a', 3.2), { blending: THREE.AdditiveBlending, toneMapped: false }); g.add(s); return s; });
  const sm = Array.from({ length: 10 }, () => { const s = sprite(tx.smokePuff, '#3a2a26', { opacity: 0.5 }); g.add(s); return s; });
  const light = new THREE.PointLight('#ff8a30', 0, 9 * S, 1.6); g.add(light);
  g.update = (t, t0, dur, mouth, dir, len = 1.4) => { const r = t - t0, on = r > 0 && r < dur + 0.6; g.visible = on; light.intensity = 0; if (!on) return;
    const env = K.remap(r, 0, 0.08) * (1 - K.remap(r, dur, dur + 0.25)); light.position.copy(mouth).addScaledVector(dir, len * 0.4 * S); light.intensity = 260 * env;
    const side = v3().crossVectors(dir, v3(0, 1, 0)).normalize(), up = v3().crossVectors(side, dir).normalize();
    fl.forEach((s, i) => { const P = 0.28 + 0.12 * hash(i), ph = ((r + hash(i * 3) * P) % P) / P, d = ph * len * S, spread = (0.05 + 0.45 * ph) * S, a = hash(i * 5 + Math.floor((r + hash(i * 3) * P) / P)) * 6.283;
      s.visible = env > 0.02; s.position.copy(mouth).addScaledVector(dir, d).addScaledVector(side, Math.cos(a) * spread * hash(i * 7)).addScaledVector(up, Math.sin(a) * spread * hash(i * 7) + 0.1 * ph * ph * S);
      s.scale.setScalar((0.12 + 0.45 * ph) * S * env); s.material.color.copy(hdr(ph < 0.3 ? '#ffe2a0' : ph < 0.65 ? '#ff8a2a' : '#c8321e', 3.2 * (1 - ph * 0.6))); s.material.opacity = (1 - ph) * env; });
    sm.forEach((s, i) => { const k = K.remap(r, 0.1 + 0.05 * i, 1.2 + 0.05 * i); s.visible = k > 0 && k < 1; if (!s.visible) return; s.position.copy(mouth).addScaledVector(dir, (len + 0.3 * k) * S).add(v3(0, 0.5 * k * S, 0)).addScaledVector(side, (hash(i) - 0.5) * 0.6 * S);
      s.scale.setScalar((0.3 + 0.7 * k) * S); s.material.opacity = 0.45 * (1 - k); }); };
  return g;
}

// ---------------------------------------------------------------- underwater
// caustics on any MeshStandardMaterial: a moving double voronoi light pattern added on up-facing surfaces (world xz). Shared uniforms.
export const CAUSTIC = { uCT: { value: 0 }, uCK: { value: 0 }, uCCol: { value: new THREE.Color('#bff6ff') }, uCScale: { value: 1 / (1.3 * S) } };
export function causticify(mat) {
  if (mat.userData.caustic) return mat; mat.userData.caustic = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); Object.assign(sh.uniforms, CAUSTIC);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW; varying vec3 vCN;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.0)).xyz; vCN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCW; varying vec3 vCN; uniform float uCT, uCK, uCScale; uniform vec3 uCCol;
      vec2 ch2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float cvor(vec2 p, float t){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = ch2(i + g); o = 0.5 + 0.5 * sin(t + 6.2831 * o); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uCK > 0.0) { vec2 cp = vCW.xz * uCScale; float c1 = cvor(cp + vec2(uCT * 0.13, 0.0), uCT * 0.9), c2 = cvor(cp * 1.37 + vec2(0.0, uCT * 0.1) + 3.1, uCT * 1.1);
        float c = pow(1.0 - smoothstep(0.0, 0.16, c1), 2.0) * 0.7 + pow(1.0 - smoothstep(0.0, 0.12, c2), 2.0) * 0.5; float up = clamp(vCN.y * 0.8 + 0.3, 0.0, 1.0);
        totalEmissiveRadiance += uCCol * c * up * uCK * diffuseColor.rgb * 1.6; }`);
  };
  const key0 = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.customProgramCacheKey = () => 'caustic775|' + key0 + '|' + (prev ? prev.toString() : '');
  mat.needsUpdate = true; return mat;
}
// god rays from the surface (additive cones), swaying; marine snow (drifting motes); a shimmering surface seen from below
export function godRays(n = 7, col = '#bfeeff') {
  const g = new THREE.Group(); g.userData.noAO = true;
  const mat = (k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uCol: { value: hdr(col, 1) }, uK: { value: k }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uK, uT;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float along = clamp(-vP.y, 0.0, 1.0); float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);
        float n = vn(vec2(atan(vP.x, vP.z) * 3.0 + uT * 0.3, vP.y * 2.0)) * 0.6 + 0.4;
        float a = uK * edge * (1.0 - along) * smoothstep(0.0, 0.15, along) * n; gl_FragColor = vec4(uCol * a, a); }` });
  const rays = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 1, 1, 24, 1, true).translate(0, -0.5, 0), mat(0.1 + 0.08 * hash(i))); m.userData.i = i; m.renderOrder = 6; g.add(m); return m; });
  // c: the patch centre at the surface (world); w: spread metres; len metres; k brightness
  g.update = (t, c, w = 6, len = 14, k = 1) => { rays.forEach((m, i) => { const x = (hash(i * 3.1) - 0.5) * w, z = (hash(i * 5.3) - 0.5) * w * 0.7, r = (0.4 + 0.9 * hash(i * 7.7));
      m.position.set(c.x + x * S, c.y, c.z + z * S); m.scale.set(r * S, len * S, r * S); m.rotation.set(0.12 * Math.sin(t * 0.4 + i) + 0.18, 0, 0.1 * Math.cos(t * 0.33 + i * 2));
      m.material.uniforms.uT.value = t; m.material.uniforms.uK.value = (0.1 + 0.08 * hash(i)) * k * (0.75 + 0.25 * Math.sin(t * 0.9 + i * 1.7)); }); };
  return g;
}
export function marineSnow(n = 260, col = '#dff4ff') {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = sprite(softTex, hdr(col, 1.2), { blending: THREE.AdditiveBlending, toneMapped: false }); g.add(s); return s; });
  g.update = (t, c, size, k = 1, vy = -0.03) => { ss.forEach((s, i) => { const x = (hash(i) - 0.5) * size[0] + Math.sin(t * 0.3 + i) * 0.15, y = (((hash(i + 1) + t * vy / size[1] * (0.6 + hash(i + 2))) % 1 + 1) % 1 - 0.5) * size[1], z = (hash(i + 3) - 0.5) * size[2] + Math.cos(t * 0.27 + i * 1.3) * 0.15;
    s.position.set(c.x + x * S, c.y + y * S, c.z + z * S); s.scale.setScalar((0.01 + 0.02 * hash(i + 4)) * S); s.material.opacity = k * (0.25 + 0.5 * hash(i + 5)); }); };
  return g;
}
// the sea surface seen from below: a bright rippling sheet (Snell's window glow), total-reflection blue round it
export function surfaceFromBelow(size = 60) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 }, uC: { value: v3() } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uC;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vW.xz * 0.12; float n = vn(p + uT * 0.3) * 0.5 + vn(p * 2.3 - uT * 0.4) * 0.3 + vn(p * 5.1 + uT) * 0.2;
        float d = length(vW.xz - uC.xz) / 40.0; float win = 1.0 - smoothstep(0.35, 0.8, d);
        vec3 c = mix(vec3(0.05, 0.32, 0.45), vec3(0.75, 0.97, 1.0) * 1.6, win * (0.55 + 0.6 * n)); gl_FragColor = vec4(c, 0.95); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * S, size * S), mat); m.rotation.x = Math.PI / 2; m.userData.noAO = true; m.castShadow = false; return m;
}

// ---------------------------------------------------------------- debris: wall chunks, turf clods, lance splinters (instanced,
// ballistic, settling on the floor). update(t, t0, p0, dir, floorY, { speed, up, spread, g })
export function debris(n, geo, mats) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const parts = mats.map((m) => { const im = new THREE.InstancedMesh(geo, m, Math.ceil(n / mats.length)); im.frustumCulled = false; im.castShadow = true; g.add(im); return im; });
  const mm = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), sc = v3();
  g.update = (t, t0, p0, dir, floorY, o = {}) => { const r = t - t0; g.visible = r > 0; if (!g.visible) return;
    const speed = (o.speed ?? 5) * S, up = (o.up ?? 3) * S, spread = o.spread ?? 0.9, G = (o.g ?? 9.8) * S, size = o.size ?? 0.12, src = o.src ?? 0.6;
    const side = v3().crossVectors(dir, v3(0, 1, 0)).normalize();
    for (let i = 0; i < n; i++) { const im = parts[i % parts.length], j = Math.floor(i / parts.length);
      const d = dir.clone().addScaledVector(side, (hash(i * 1.3) - 0.5) * 2 * spread).add(v3(0, (hash(i * 2.7) - 0.3) * spread, 0)).normalize();
      const v = speed * (0.4 + 0.8 * hash(i * 3.1)), vy = up * (0.3 + 0.9 * hash(i * 4.3));
      const st = p0.clone().add(v3((hash(i * 5.5) - 0.5) * src * S, (hash(i * 6.6) - 0.5) * src * S, (hash(i * 7.7) - 0.5) * src * 0.3 * S));
      let tt = r, y = st.y + vy * tt - 0.5 * G * tt * tt; const tl = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * (st.y - floorY)))) / G; if (tt > tl) { tt = tl; y = floorY; }
      const p = st.clone().addScaledVector(d, v * tt * 0.9); p.y = Math.max(floorY + size * 0.3 * S, y);
      const spin = tt * (6 + 8 * hash(i * 8.8)); e.set(spin + i, spin * 0.7, i * 0.3); q.setFromEuler(e); sc.setScalar(size * S * (0.4 + 0.9 * hash(i * 9.9)));
      mm.compose(p, q, sc); im.setMatrixAt(j, mm); }
    parts.forEach((im) => { im.instanceMatrix.needsUpdate = true; }); };
  return g;
}
// a water jet / splash: white-blue sprites thrown out along dir (the wall burst, the breach). update(t, t0, p, dir, k)
export function splash(n = 90, col = '#e8f8ff') {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, (_, i) => { const s = sprite(i % 3 ? softTex : tx.smokePuff, col); g.add(s); return s; });
  g.update = (t, t0, p, dir, o = {}) => { const r = t - t0; g.visible = r > 0 && r < (o.life ?? 1.6); if (!g.visible) return; const side = v3().crossVectors(dir, v3(0, 1, 0)).normalize();
    ss.forEach((s, i) => { const age = r - 0.25 * hash(i * 2) * (o.stagger ?? 1); s.visible = age > 0; if (!s.visible) return; const sp = (o.speed ?? 6) * S * (0.4 + 0.8 * hash(i)), mist = i % 3 === 0;
      const d = dir.clone().addScaledVector(side, (hash(i * 3) - 0.5) * (o.spread ?? 1.2)).add(v3(0, (hash(i * 5) - 0.2) * (o.lift ?? 0.8), 0));
      const drag = (1 - Math.exp(-2 * age)) / 2; s.position.copy(p).addScaledVector(d, sp * drag); s.position.y -= 0.5 * (o.g ?? 6) * S * age * age * (mist ? 0.1 : 1);
      const k = clamp(age / (o.life ?? 1.6)); s.scale.setScalar((mist ? 0.5 + 1.6 * k : 0.05 + 0.12 * k) * S * (o.size ?? 1)); s.material.opacity = (mist ? 0.45 : 0.9) * (1 - k); }); };
  return g;
}
// moon dust: slow low-gravity plumes kicked from footfalls (1.62 m/s^2), hanging in the air. update(t, steps[{ p, t0 }])
export function moonDust(n = 90) {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, (_, i) => { const s = sprite(i % 2 ? tx.smokePuff : softTex, '#c9c6bf'); g.add(s); return s; });
  g.update = (t, steps) => { ss.forEach((s, i) => { const st = steps[i % Math.max(1, steps.length)]; if (!st) { s.visible = false; return; } const age = t - st.t0; s.visible = age > 0 && age < 2.4; if (!s.visible) return;
      const a = hash(i * 3) * 6.283, v = (0.3 + 0.6 * hash(i * 5)) * S, vy = (0.6 + 0.9 * hash(i * 7)) * S, y = Math.max(0, vy * age - 0.5 * 1.62 * S * age * age);
      s.position.set(st.p.x + Math.cos(a) * v * age, st.p.y + y + 0.02 * S, st.p.z + Math.sin(a) * v * age); const k = age / 2.4; s.scale.setScalar((i % 2 ? 0.12 + 0.3 * k : 0.02 + 0.02 * k) * S); s.material.opacity = (i % 2 ? 0.35 : 0.8) * (1 - k); }); };
  return g;
}
// a starfield dome (points), the sun's glare kept low
export function starfield(n = 2400, R = 2500) {
  const pos = []; for (let i = 0; i < n; i++) { const u = hash(i * 1.3) * 2 - 1, a = hash(i * 2.7) * 6.283, r = Math.sqrt(1 - u * u); pos.push(Math.cos(a) * r * R, Math.abs(u) * R * 0.98 + 20, Math.sin(a) * r * R); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const cols = []; for (let i = 0; i < n; i++) { const b = 0.4 + 0.9 * Math.pow(hash(i * 5.1), 3); cols.push(b, b, b * (0.9 + 0.2 * hash(i))); } g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, toneMapped: false })); p.userData.noAO = true; p.frustumCulled = false; return p;
}
// lunar regolith ground: a displaced disc with craters (rims and bowls), grey with speckle and a footprint-free surface
export function moonGround(R = 60, seed = 3) {
  const geo = new THREE.CircleGeometry(R, 220, 0, Math.PI * 2); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, craters = Array.from({ length: 34 }, (_, i) => ({ x: (hash(i * 3 + seed) - 0.5) * R * 1.6, z: (hash(i * 7 + seed) - 0.5) * R * 1.6, r: 1.2 + 7 * Math.pow(hash(i * 11 + seed), 2) }));
  craters.push({ x: 7, z: -10, r: 4.5 }, { x: -9, z: -6, r: 3 }, { x: 4, z: 3.5, r: 1.1 });
  const h = (x, z) => { let y = 0.12 * Math.sin(x * 0.21 + seed) * Math.cos(z * 0.17) + 0.05 * Math.sin(x * 0.9 + z * 0.7);
    for (const c of craters) { const d = Math.hypot(x - c.x, z - c.z) / c.r; if (d < 1.6) y += d < 1 ? -0.28 * c.r * (1 - d * d) * 0.35 + 0.1 * c.r * Math.pow(d, 6) * 0.35 : 0.1 * c.r * 0.35 * Math.max(0, 1 - (d - 1) / 0.6) ** 2; }
    if (Math.hypot(x, z) < 3.2) y *= Math.min(1, Math.hypot(x, z) / 3.2) ** 2; return y; };
  const cols = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, h(x, z)); const v = 0.42 + 0.12 * hash(Math.floor(x * 3) * 31 + Math.floor(z * 3)); cols.push(v, v, v * 0.98); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); geo.scale(S, S, S);
  const tex = canvasTex(512, 512, (c, w) => { c.fillStyle = '#8a8884'; c.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = 90 + 90 * hash(i); c.fillStyle = `rgba(${v},${v},${v - 4},0.5)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * w, 1 + 2 * hash(i + 3), 1 + 2 * hash(i + 3)); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(R / 2, R / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.96, bumpMap: tex, bumpScale: 1.2 })); m.receiveShadow = true; m.userData.h = (x, z) => h(x, z);
  return m;
}
// stylised sand ground with ripples (vertex displaced, a sand texture), any size; m.userData.h(x, z) metres
export function sandGround(w = 40, d = 40, seed = 1) {
  const geo = new THREE.PlaneGeometry(w, d, 200, 200); geo.rotateX(-Math.PI / 2);
  const h = (x, z) => 0.04 * Math.sin(x * 2.1 + Math.sin(z * 0.6) * 1.5) + 0.12 * Math.sin(x * 0.25 + seed) * Math.cos(z * 0.21) + 0.3 * Math.max(0, (Math.abs(x) - 9) / 10) + 0.25 * Math.max(0, (-z - 6) / 8);
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, h(P.getX(i), P.getZ(i)));
  geo.computeVertexNormals(); geo.scale(S, S, S);
  const tex = canvasTex(512, 512, (c, ww) => { c.fillStyle = '#d8c79a'; c.fillRect(0, 0, ww, ww); for (let i = 0; i < 12000; i++) { const v = hash(i); c.fillStyle = v > 0.5 ? 'rgba(255,248,220,0.35)' : 'rgba(150,120,80,0.3)'; c.fillRect(hash(i + 1) * ww, hash(i + 2) * ww, 1.5, 1.5); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 2, d / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, bumpMap: tex, bumpScale: 0.6 })); m.receiveShadow = true; m.userData.h = h; return m;
}
// a tournament tilt barrier: a long painted wooden fence (posts, two rails, striped boards), len metres along x
export function tiltBarrier(len = 30) {
  return wrap((m) => {
    const wood = std('#7a5432', { roughness: 0.8 }), red = std('#b8242c', { roughness: 0.7 }), white = std('#f1ece0', { roughness: 0.7 });
    for (let x = -len / 2; x <= len / 2 + 1e-6; x += 2.5) rbox(0.12, 1.25, 0.12, 0.02, wood, x, 0.62, 0, m);
    for (const y of [0.55, 1.15]) rbox(len, 0.1, 0.08, 0.02, wood, 0, y, 0, m);
    for (let x = -len / 2, i = 0; x < len / 2; x += 1.25, i++) box(1.25, 0.45, 0.04, i % 2 ? red : white, x + 0.625, 0.85, 0.05, m);
  });
}
// a pennant string: triangular flags along a catenary between a and b (metres, in its own frame)
export function bunting(len = 12, sag = 0.8, n = 22) {
  const cols = ['#d4483b', '#f0b429', '#2f6f9e', '#f6f2e8', '#3f8a46'];
  return wrap((m) => { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push(v3((u - 0.5) * len, -4 * sag * u * (1 - u), 0)); }
    m.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.01, 6), std('#3a2a1e')));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = (u - 0.5) * len, y = -4 * sag * u * (1 - u); const sh = new THREE.Shape(); sh.moveTo(-0.16, 0); sh.lineTo(0.16, 0); sh.lineTo(0, -0.38); sh.closePath();
      const f = mesh(new THREE.ShapeGeometry(sh), std(cols[i % cols.length], { side: THREE.DoubleSide, roughness: 0.8 }), x, y, 0, m); f.userData.flag = true; } });
}
// the royal stand: a raised timber platform, a striped canopy on posts, a back cloth, steps, a throne (a seat for the dragon)
export function royalStand(w = 6, d = 3, h = 1.6) {
  return wrap((m, g) => {
    const wood = std('#6e4a2c', { roughness: 0.75 }), cloth = std('#6a1e74', { roughness: 0.85, side: THREE.DoubleSide }), gold = std('#d9b440', { metalness: 0.9, roughness: 0.35 });
    const stripe = canvasTex(512, 64, (c, ww, hh) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f4ecd8' : '#b8242c'; c.fillRect(i * ww / 16, 0, ww / 16, hh); } });
    box(w, 0.16, d, wood, 0, h, 0, m); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) box(0.16, h, 0.16, wood, x, h / 2, z, m);
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.8, side: THREE.DoubleSide })); skirt.position.set(0, h / 2, d / 2 + 0.01); m.add(skirt); stripe.wrapS = THREE.RepeatWrapping; stripe.repeat.set(1, 1);
    for (let i = 0; i < 4; i++) box(1.4, 0.12, 0.35, wood, 0, (i + 0.5) * h / 4, d / 2 + 0.35 * (4 - i) - 0.1, m);
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) { box(0.1, 2.4, 0.1, wood, x, h + 1.2, z, m); mesh(new THREE.SphereGeometry(0.09, 12, 10), gold, x, h + 2.45, z, m); }
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 0.7, 4, 1, true), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.8, side: THREE.DoubleSide })); can.rotation.y = Math.PI / 4; can.scale.set(w * 0.75, 1, d * 0.75); can.position.set(0, h + 2.75, 0); m.add(can);
    const back = mesh(new THREE.PlaneGeometry(w, 2.4), cloth, 0, h + 1.2, -d / 2 + 0.02, m); void back;
    const thr = new THREE.Group(); thr.position.set(0, h + 0.08, -d / 2 + 0.7); m.add(thr);
    rbox(1.2, 0.5, 0.9, 0.05, std('#8a2a34', { roughness: 0.6 }), 0, 0.25, 0, thr); rbox(1.2, 1.4, 0.18, 0.05, gold, 0, 0.95, -0.4, thr); rbox(0.16, 0.7, 0.9, 0.04, gold, -0.6, 0.45, 0, thr); rbox(0.16, 0.7, 0.9, 0.04, gold, 0.6, 0.45, 0, thr);
    g.userData.seat = v3(0, h + 0.58, -d / 2 + 0.7); g.userData.top = h + 0.08;
  });
}
