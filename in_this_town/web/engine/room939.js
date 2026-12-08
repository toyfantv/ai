// ep939 (remake of The Gmod Player's "How Your Room Becomes Lil Bro Proof for Your GF", YouTube Short wfDW6GxD3t4): the house kit.
// Metres, under one group scaled by S = 3.4. Upstairs floor y = 0, lawn y = GY. Room A (big bro) x -3..3, the hall x -5.2..-3.15,
// room B (lil bro) x 3.2..7.8, back walls at z = -2.5 (the street side is -z); the +z side is open (the camera side). Kitchen at x 18..24.
//   house(R, { eggs })  every room + the outside wall; kitchen(R); bear() (.set({open, rip, eyes, look, lid, zipY})); softLadder(), ladder(), speaker(),
//   ps5() (a generic white console), pot(), stopper() (the dog draught stopper), wardrobe() (.open(k)), bed(), tvScreen()
import * as THREE from 'three';
import { v3 } from './core.js';
import { std, mesh, box, rbox, cyl, ctex, CHROME, hash } from './fridge993.js';

export const GY = -3.4, WIN = { x0: -2.4, x1: -0.8, y0: 0.95, y1: 2.35 }, DOOR = { z0: -0.45, z1: 0.8, h: 2.25, gap: 0.15 }, BEAR = v3(2.15, 0, -1.5), BEARYAW = -0.42;
const PI = Math.PI, V2 = (a) => a.map((p) => new THREE.Vector2(...p));
const plankTex = (a, b, rep) => ctex(1024, 1024, (c, w, h) => {
  const n = 8;
  for (let r = 0; r < n; r++) {
    const y = r * h / n, off = hash(r * 7) * w;
    for (let k = 0; k < 4; k++) { const x = (off + k * w / 4) % w, s = hash(r * 11 + k); for (const q of [0, -w]) { c.fillStyle = `hsl(${a[0] + 5 * s},${a[1]}%,${a[2] + b * (s - 0.5)}%)`; c.fillRect(x + q, y, w / 4, h / n); c.fillStyle = 'rgba(70,34,10,.6)'; c.fillRect(x + q, y, 3, h / n); } }
    for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(110,60,20,${0.05 + 0.1 * hash(i + r)})`; c.lineWidth = 1.5; c.beginPath(); const yy = y + hash(i * 3 + r) * h / n, x = hash(i * 5 + r) * w; c.moveTo(x, yy); c.bezierCurveTo(x + 60, yy + 4, x + 120, yy - 4, x + 190, yy); c.stroke(); }
    c.fillStyle = 'rgba(70,34,10,.6)'; c.fillRect(0, y, w, 3);
  }
}, rep);
const plaster = (col) => { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#f6f6f6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.2)'; c.fillRect(hash(i) * w, hash(i * 2.3) * h, 2, 2); } }, [1, 1]); return std(col, { map: t, roughness: 0.85 }); };
const noCast = (m) => { m.castShadow = false; return m; };
export function wallHole(x0, x1, y0, y1, holes, m, z, par) {
  const s = new THREE.Shape(V2([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]));
  for (const h of holes) s.holes.push(new THREE.Path(V2([[h.x0, h.y0], [h.x0, h.y1], [h.x1, h.y1], [h.x1, h.y0]])));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
  return noCast(mesh(g, m, 0, 0, z, par));
}
const pic = (w, h, t, x, y, z, ry, par, fr = '#6b3f1e') => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); rbox(w + 0.08, h + 0.08, 0.04, 0.012, std(fr, { roughness: 0.5 }), 0, 0, 0.02, g); mesh(new THREE.PlaneGeometry(w, h), std('#fff', { map: t, roughness: 0.6 }), 0, 0, 0.045, g); return g; };
const sunset = () => ctex(256, 360, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b5aa0'); g.addColorStop(0.5, '#f29a2e'); g.addColorStop(1, '#d8541e'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(128, 130, 62, 0, 7); c.fill(); c.fillStyle = '#1a1216'; c.beginPath(); c.moveTo(40, 250); c.lineTo(70, 215); c.lineTo(150, 212); c.lineTo(185, 238); c.lineTo(222, 248); c.lineTo(222, 268); c.lineTo(36, 268); c.fill(); for (const x of [80, 185]) { c.beginPath(); c.arc(x, 270, 18, 0, 7); c.fill(); } c.font = '900 34px Arial'; c.textAlign = 'center'; c.fillText('NIGHT RIDE', 128, 330); });
const space = () => ctex(300, 420, (c, w, h) => { c.fillStyle = '#101a4a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(hash(i) * w, hash(i * 3) * h, 1 + 2 * hash(i * 7), 0, 7); c.fill(); } c.fillStyle = '#4aa3ff'; c.beginPath(); c.arc(150, 360, 110, 0, 7); c.fill(); c.fillStyle = '#ff9a2e'; c.beginPath(); c.arc(220, 120, 44, 0, 7); c.fill(); c.strokeStyle = '#ffe08a'; c.lineWidth = 8; c.beginPath(); c.ellipse(220, 120, 74, 18, -0.3, 0, 7); c.stroke(); });
const hills = () => ctex(300, 220, (c, w, h) => { c.fillStyle = '#9ad4f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(220, 60, 30, 0, 7); c.fill(); for (const [x, r, k] of [[60, 130, '#7f8fd0'], [210, 120, '#5aa860'], [110, 100, '#79c25a']]) { c.fillStyle = k; c.beginPath(); c.arc(x, h + 40, r, 0, 7); c.fill(); } });
const text = (s, w, h, bg, fg, px) => ctex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); });

// ---------------------------------------------------------------- furniture and props
export function doorLeaf(w, h, col = '#f4efe4') {
  const g = new THREE.Group(); rbox(w, h, 0.06, 0.012, std(col, { roughness: 0.45 }), w / 2, h / 2, 0, g);
  for (const [y, hh] of [[h * 0.27, h * 0.38], [h * 0.74, h * 0.38]]) for (const z of [0.032, -0.032]) rbox(w * 0.7, hh, 0.012, 0.005, std('#e6dfd0'), w / 2, y, z, g);
  for (const z of [0.07, -0.07]) mesh(new THREE.SphereGeometry(0.045, 18, 12), std('#e0a52c', { metalness: 0.9, roughness: 0.25 }), w - 0.12, h * 0.45, z, g);
  return g;
}
export function bed(w, l, sheet, wood) {
  const g = new THREE.Group(), wm = std(wood, { roughness: 0.6 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) rbox(0.12, 0.4, 0.12, 0.02, wm, x * (w / 2 - 0.06), 0.2, z * (l / 2 - 0.06), g);
  rbox(w, 0.18, l, 0.03, wm, 0, 0.3, 0, g); rbox(w, 0.95, 0.1, 0.05, wm, 0, 0.6, -l / 2, g); rbox(w - 0.06, 0.2, l - 0.1, 0.09, std('#f5efe2'), 0, 0.42, 0, g);
  const t = ctex(256, 256, (c) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, 256); c.moveTo(0, i * 32); c.lineTo(256, i * 32); c.stroke(); } }, [2, 2]);
  rbox(w + 0.04, 0.24, l * 0.72, 0.08, std(sheet, { map: t, bumpMap: t, bumpScale: 2, roughness: 0.9 }), 0, 0.43, l * 0.14, g);
  mesh(new THREE.SphereGeometry(0.5, 28, 18), std('#fffaf0', { roughness: 0.9 }), 0, 0.58, -l / 2 + 0.35, g).scale.set(w * 0.72, 0.22, 0.5);
  return g;
}
export function speaker() {
  const g = new THREE.Group(); rbox(0.42, 1.25, 0.4, 0.03, std('#24252d', { roughness: 0.4 }), 0, 0.63, 0, g); g.cones = [];
  for (const [y, r] of [[0.3, 0.15], [0.66, 0.15], [1.0, 0.08]]) { mesh(new THREE.TorusGeometry(r, 0.02, 10, 32), CHROME, 0, y, 0.2, g); const c = cyl(r, r * 0.35, 0.06, std('#4a4c58', { roughness: 0.5 }), 0, y, 0.2, g, 28); c.rotation.x = PI / 2; g.cones.push(c); mesh(new THREE.SphereGeometry(r * 0.35, 16, 10), std('#d8a23a', { metalness: 0.7, roughness: 0.3 }), 0, y, 0.2, g); }
  return g;
}
export function ps5() {
  const g = new THREE.Group(); rbox(0.1, 0.62, 0.36, 0.03, std('#15161a', { roughness: 0.25 }), 0, 0.31, 0, g);
  const sh = new THREE.Shape(); sh.moveTo(-0.22, -0.02); sh.quadraticCurveTo(-0.17, 0.35, -0.23, 0.7); sh.quadraticCurveTo(0, 0.66, 0.23, 0.7); sh.quadraticCurveTo(0.18, 0.35, 0.22, -0.02); sh.closePath();
  for (const s of [-1, 1]) mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), std('#f8f4ec', { roughness: 0.35 }), s * 0.07 - 0.01, 0, 0, g).rotation.y = PI / 2;
  noCast(box(0.104, 0.5, 0.012, new THREE.MeshBasicMaterial({ color: '#5ab4ff' }), 0, 0.33, 0.18, g)); return g;
}
export function pot(col) {
  const g = new THREE.Group(), m = std('#d8641e', { roughness: 0.75 }), lf = std('#3fa52c', { roughness: 0.6 }); cyl(0.15, 0.105, 0.22, m, 0, 0.11, 0, g, 28); cyl(0.168, 0.168, 0.06, m, 0, 0.23, 0, g, 28); cyl(0.14, 0.14, 0.02, std('#3d2413'), 0, 0.255, 0, g);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, l = mesh(new THREE.SphereGeometry(0.07, 12, 8), lf, Math.cos(a) * 0.1, 0.32, Math.sin(a) * 0.1, g); l.scale.set(0.5, 1.6, 0.2); l.rotation.set(Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.6); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, f = new THREE.Group(); f.position.set(Math.cos(a) * 0.09, 0.45 + 0.06 * (i % 2), Math.sin(a) * 0.09); g.add(f); cyl(0.008, 0.008, 0.2, lf, 0, -0.1, 0, f, 8); for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(0.034, 10, 8), std(col, { roughness: 0.5 }), Math.cos(k * 1.047) * 0.045, 0, Math.sin(k * 1.047) * 0.045, f).scale.y = 0.4; mesh(new THREE.SphereGeometry(0.028, 10, 8), std('#ffc72e'), 0, 0.012, 0, f); }
  return g;
}
// the dog draught stopper: along z, the head at +z
export function stopper() {
  const g = new THREE.Group(), b = std('#8a4a20', { roughness: 0.95 }), w = std('#fbf3e4', { roughness: 0.95 }); const body = mesh(new THREE.CapsuleGeometry(0.11, 0.95, 10, 24), b, 0, 0.11, 0, g); body.rotation.x = PI / 2;
  for (const [x, z] of [[0.05, -0.2], [0.03, 0.2]]) mesh(new THREE.SphereGeometry(0.09, 16, 12), w, x, 0.155, z, g).scale.set(0.9, 0.7, 1.2);
  mesh(new THREE.SphereGeometry(0.15, 24, 18), b, 0, 0.17, 0.62, g); mesh(new THREE.SphereGeometry(0.08, 18, 12), w, 0, 0.14, 0.74, g).scale.y = 0.8; mesh(new THREE.SphereGeometry(0.03, 12, 8), std('#16110e', { roughness: 0.3 }), 0, 0.17, 0.82, g);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.08, 14, 10), std('#5c2e12'), s * 0.14, 0.15, 0.6, g).scale.set(0.4, 1.3, 0.8); mesh(new THREE.SphereGeometry(0.02, 10, 8), std('#111', { roughness: 0.2 }), s * 0.06, 0.23, 0.745, g); }
  return g;
}
export const PASTEL = ['#ff9ccb', '#8fc7ff', '#ffe27a', '#8ee8bd'];
export function rung(col) { const g = new THREE.Group(), m = mesh(new THREE.CapsuleGeometry(0.075, 0.52, 8, 20), std(col, { roughness: 0.9 }), 0, 0, 0, g); m.rotation.z = PI / 2; for (const x of [-0.3, 0.3]) mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 20), std('#c99a52'), x, 0, 0, g).rotation.y = PI / 2; return g; }
// hangs along y from 0 (the bottom) up
export function softLadder(n, sp) { const g = new THREE.Group(), rm = std('#dcb778', { roughness: 0.9 }); g.ropes = [-0.3, 0.3].map((x) => cyl(0.022, 0.022, n * sp, rm, x, n * sp / 2, 0, g, 10)); g.rungs = []; for (let i = 0; i < n; i++) { const r = rung(PASTEL[i % 4]); r.position.set(0, (i + 0.5) * sp, 0); g.add(r); g.rungs.push(r); } return g; }
export function ladder(len, sp) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.85, roughness: 0.3 }); for (const x of [-0.27, 0.27]) { rbox(0.05, len, 0.08, 0.012, m, x, len / 2, 0, g); rbox(0.07, 0.08, 0.1, 0.02, std('#1c1c1c'), x, 0.03, 0, g); } for (let i = 0; (i + 0.5) * sp < len; i++) cyl(0.022, 0.022, 0.54, m, 0, (i + 0.5) * sp, 0, g, 12).rotation.z = PI / 2; return g; }
export function wardrobe() {
  const g = new THREE.Group(), m = std('#f3eee2', { roughness: 0.5 }), b = std('#a9d6f2', { roughness: 0.5 }), W = 1.7, D = 0.85, H = 2.25;
  box(W, 0.1, D, m, 0, 0.05, 0, g); box(W, 0.08, D, m, 0, H, 0, g); for (const s of [-1, 1]) box(0.06, H, D, m, s * (W / 2 - 0.03), H / 2, 0, g); box(W, H, 0.04, std('#e6dcc8'), 0, H / 2, -D / 2 + 0.02, g); rbox(W + 0.12, 0.12, D + 0.1, 0.03, m, 0, H + 0.08, 0, g);
  cyl(0.02, 0.02, W - 0.1, CHROME, 0, 1.98, 0, g, 12).rotation.z = PI / 2; ['#ff7fb0', '#7fd24a', '#4aa8ff'].forEach((c, i) => rbox(0.06, 0.85, 0.5, 0.025, std(c, { roughness: 0.9 }), 0.58 + i * 0.085, 1.5, 0, g)); rbox(0.06, 0.85, 0.5, 0.025, std('#ffb03a', { roughness: 0.9 }), -0.74, 1.5, 0, g);
  g.doors = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * W / 2, 0, D / 2 + 0.03); g.add(p); rbox(W / 2 - 0.01, H - 0.1, 0.05, 0.015, b, -s * W / 4, H / 2 + 0.04, 0, p); rbox(0.03, 0.22, 0.05, 0.01, CHROME, -s * (W / 2 - 0.1), H / 2, 0.045, p); p.s = s; return p; });
  g.open = (k) => g.doors.forEach((p) => { p.rotation.y = p.s * 1.95 * k; }); return g;
}
export const U939 = { t: { value: 0 }, on: { value: 0 } };
export function tvScreen(w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: U939, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform float t,on; void main(){ vec2 p=(u-.5)*vec2(1.78,1.); float a=atan(p.y,p.x), r=length(p), s=step(.5,fract(a/6.2832*12.+t*.35)); vec3 c=mix(vec3(.95,.22,.6),vec3(.32,.42,1.),s); c=mix(c,vec3(1.,.93,.75),smoothstep(.34+.08*sin(t*13.),.05,r)); float bar=step(abs(p.y),on*.5)*step(.01,on); gl_FragColor=vec4(mix(vec3(.012,.013,.02),c*.75,bar),1.); }' }));
}
// ---------------------------------------------------------------- the teddy bear (2.9 m, faces +z)
export function bear() {
  const g = new THREE.Group(), ft = ctex(512, 512, (c, w, h) => { c.fillStyle = '#c4c4c4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { const x = hash(i) * w, y = hash(i * 2.1) * h, a = -1.2 + hash(i * 3) * 1.1, v = Math.floor(140 + 115 * hash(i * 7)); c.strokeStyle = `rgba(${v},${v},${v},.5)`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 9, y - Math.sin(a) * 9); c.stroke(); } }, [3, 3]);
  const fur = new THREE.MeshPhysicalMaterial({ color: '#d07a22', map: ft, bumpMap: ft, bumpScale: 4, roughness: 1, sheen: 0.5, sheenColor: new THREE.Color('#ffb060'), sheenRoughness: 0.5 }), cream = fur.clone(); cream.color.set('#ffe9c2');
  const blk = std('#17141a', { roughness: 0.25 }), dark = std('#2a1409', { roughness: 1, side: THREE.BackSide }), red = std('#e3211c', { roughness: 0.4 }), gold = std('#f0b830', { metalness: 0.8, roughness: 0.3 }), fluff = std('#fff8ea', { roughness: 1 });
  const ell = (rx, ry, rz, m, x, y, z, p) => { const e = mesh(new THREE.SphereGeometry(1, 48, 32), m, x, y, z, p); e.scale.set(rx, ry, rz); return e; };
  const BR = [0.86, 0.98, 0.8], BY = 1.0, gap = 1.9; g.BR = BR; g.BY = BY;
  const lining = std('#e6b878', { roughness: 1, side: THREE.BackSide });
  const shell = (geo, x, z, p, inn = dark) => { for (const [m, k] of [[fur, 1], [inn, 0.965]]) mesh(geo, m, x, 0, z, p).scale.set(BR[0] * k, BR[1] * k, BR[2] * k); };
  const body = ell(...BR, fur, 0, BY, 0, g);                                     // closed
  // three.js spheres: x = -cos(phi) sin(theta), z = sin(phi) sin(theta): the front (+z) is phi = PI / 2
  const op = new THREE.Group(); op.position.y = BY; g.add(op); shell(new THREE.SphereGeometry(1, 48, 32, PI / 2 + gap / 2, 2 * PI - gap), 0, 0, op);
  g.flaps = [-1, 1].map((s) => { const f = new THREE.Group(), hx = Math.sin(gap / 2) * BR[0] * s, hz = Math.cos(gap / 2) * BR[2]; f.position.set(hx, 0, hz); op.add(f); shell(new THREE.SphereGeometry(1, 24, 24, s > 0 ? PI / 2 : PI / 2 - gap / 2, gap / 2, 0.55, 2.05), -hx, -hz, f, lining); f.s = s; return f; });
  const rp = new THREE.Group(); rp.position.y = BY; g.add(rp); const T0 = 1.3, ty = Math.cos(T0) * BR[1], q = Math.sin(T0); shell(new THREE.SphereGeometry(1, 48, 32, 0, 2 * PI, T0, PI - T0), 0, 0, rp);
  for (let i = 0; i < 46; i++) { const a = i / 46 * 2 * PI; mesh(new THREE.ConeGeometry(0.06, 0.1 + 0.1 * hash(i), 6), fur, Math.cos(a) * BR[0] * q * 0.985, ty + 0.03, Math.sin(a) * BR[2] * q * 0.985, rp).rotation.set(0, hash(i) * 6, 0.2 * (hash(i + 2) - 0.5)); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI, r = 0.8 + 0.1 * hash(i * 5); mesh(new THREE.IcosahedronGeometry(0.06 + 0.06 * hash(i), 2), fluff, Math.cos(a) * r * BR[0], ty - 0.05, Math.sin(a) * r * BR[2], rp); }
  for (const s of [-1, 1]) { ell(0.24, 0.5, 0.24, fur, s * 0.88, 1.2, 0.12, g).rotation.z = s * 0.45; ell(0.14, 0.13, 0.08, cream, s * 1.06, 0.82, 0.3, g); ell(0.32, 0.3, 0.55, fur, s * 0.6, 0.3, 0.68, g).rotation.y = s * 0.25; ell(0.24, 0.24, 0.07, cream, s * 0.74, 0.32, 1.18, g).rotation.y = s * 0.25; }
  const H = g.headG = new THREE.Group(); H.position.set(0, 1.78, 0.04); g.add(H); ell(0.64, 0.6, 0.58, fur, 0, 0.48, 0, H);
  for (const s of [-1, 1]) { ell(0.22, 0.22, 0.13, fur, s * 0.48, 0.96, 0, H); ell(0.13, 0.13, 0.07, cream, s * 0.48, 0.97, 0.09, H); }
  ell(0.32, 0.23, 0.2, cream, 0, 0.3, 0.46, H); ell(0.11, 0.08, 0.07, blk, 0, 0.43, 0.64, H); cyl(0.009, 0.009, 0.1, blk, 0, 0.3, 0.665, H, 8); for (const s of [-1, 1]) cyl(0.009, 0.009, 0.1, blk, s * 0.04, 0.235, 0.655, H, 8).rotation.z = s * 1.05;
  const btn = [], eye = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.25, 0.58, 0.515); e.rotation.set(-0.16, s * 0.42, 0); H.add(e);
    const b = new THREE.Group(); e.add(b); btn.push(b); cyl(0.1, 0.1, 0.035, blk, 0, 0, 0.02, b, 32).rotation.x = PI / 2; mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 32), blk, 0, 0, 0.04, b); for (const k of [-1, 1]) box(0.085, 0.013, 0.008, std('#ece5d6'), 0, 0, 0.043, b).rotation.z = k * PI / 4;
    const r = new THREE.Group(); e.add(r); eye.push(r); cyl(0.115, 0.115, 0.03, std('#140a06'), 0, 0, 0, r, 32).rotation.x = PI / 2; mesh(new THREE.SphereGeometry(0.092, 24, 16), std('#fffaf0', { roughness: 0.2 }), 0, 0, 0.012, r).scale.z = 0.5;
    const pu = r.pu = new THREE.Group(); r.add(pu); mesh(new THREE.SphereGeometry(0.052, 20, 14), std('#7a4420', { roughness: 0.2 }), 0, 0, 0.035, pu).scale.z = 0.5; mesh(new THREE.SphereGeometry(0.03, 16, 12), blk, 0, 0, 0.052, pu).scale.z = 0.5; mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), 0.016, 0.018, 0.07, pu);
    r.lid = mesh(new THREE.SphereGeometry(0.098, 24, 12, 0, 2 * PI, 0, PI / 2), std('#eab58e', { roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0.014, r); r.lid.scale.z = 0.62;
  }
  const bow = g.bow = new THREE.Group(); bow.position.set(0, 1.74, 0.6); g.add(bow); for (const s of [-1, 1]) ell(0.2, 0.13, 0.1, red, s * 0.2, 0, 0, bow).rotation.z = s * -0.18; ell(0.08, 0.08, 0.09, red, 0, 0, 0.04, bow);
  const zp = (y) => { const k = (y - BY) / BR[1]; return BR[2] * Math.sqrt(Math.max(0, 1 - k * k)); }, z = new THREE.Group(); g.add(z); for (let i = 0; i < 46; i++) { const y = 0.5 + i * 0.0245; box(0.05, 0.012, 0.02, gold, (i % 2 ? 1 : -1) * 0.014, y, zp(y) + 0.006, z); }
  const sl = new THREE.Group(); z.add(sl); rbox(0.09, 0.07, 0.04, 0.012, gold, 0, 0, 0.01, sl); rbox(0.035, 0.13, 0.015, 0.006, gold, 0, -0.09, 0.02, sl); g.zp = zp;
  g.set = ({ open = 0, rip = 0, eyes = 0, look = [0, 0], zipY = 1.55, lid = 0 } = {}) => {
    body.visible = open <= 0.01 && rip <= 0; op.visible = open > 0.01 && rip <= 0; rp.visible = rip > 0; z.visible = open < 0.02 && rip <= 0; for (const f of g.flaps) f.rotation.y = f.s * 1.55 * open;
    btn.forEach((b) => { b.visible = eyes < 0.5; b.scale.x = Math.max(0.02, 1 - 2 * eyes); }); eye.forEach((e) => { e.visible = eyes >= 0.5; e.scale.x = Math.max(0.02, 2 * eyes - 1); e.pu.position.set(look[0], look[1], 0); e.lid.rotation.x = -0.95 + 1.5 * lid; });
    sl.position.set(0, zipY, zp(zipY) + 0.02);
  };
  return g;
}
// ---------------------------------------------------------------- the house
export function house(R, { eggs = [] } = {}) {
  const O = {}, hall = plaster('#fff0cc'), dk = plaster('#1f4fc4'), lb = plaster('#74c0ee'), ye = plaster('#ffd74e'), white = std('#f8f3e8', { roughness: 0.5 }), H = 3.2;
  const fl = std('#fff', { map: plankTex([32, 62, 60], 10, [1, 1]), roughness: 0.5 }), up = O.inside = new THREE.Group(); R.add(up);
  { const x0 = -5.2, x1 = 7.8, z0 = -2.5, z1 = 4, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 2, uv.getY(i) * (z1 - z0) / 2); const m = noCast(mesh(g, fl, (x0 + x1) / 2, 0, (z0 + z1) / 2, up)); m.rotation.x = -PI / 2; noCast(box(x1 - x0, 0.2, z1 - z0, std('#e8d8b8'), (x0 + x1) / 2, -0.12, (z0 + z1) / 2, up)); }
  wallHole(-3, 3, 0, H, [WIN], dk, -2.56, up); wallHole(3.2, 7.8, 0, H, [], ye, -2.56, up); wallHole(-5.2, -3.15, 0, H, [], hall, -2.56, up);
  const seg = (x, w, z0, z1, y0, y1, m) => noCast(box(w, y1 - y0, z1 - z0, m, x, (y0 + y1) / 2, (z0 + z1) / 2, up));
  for (const [x, m] of [[-3.03, lb], [-3.12, hall]]) { seg(x, 0.06, -2.5, DOOR.z0, 0, H, m); seg(x, 0.06, DOOR.z1, 4, 0, H, m); seg(x, 0.06, DOOR.z0, DOOR.z1, DOOR.h, H, m); }
  seg(3.03, 0.06, -2.5, 2.7, 0, H, lb); seg(3.17, 0.06, -2.5, 2.7, 0, H, ye); seg(3.1, 0.2, 2.68, 2.74, 0, H, white); seg(7.83, 0.06, -2.5, 4, 0, H, ye);
  for (const x of [-2.98, -3.17]) { for (const z of [DOOR.z0 - 0.05, DOOR.z1 + 0.05]) box(0.05, DOOR.h + 0.1, 0.1, white, x, DOOR.h / 2 + 0.05, z, up); box(0.05, 0.1, DOOR.z1 - DOOR.z0 + 0.2, white, x, DOOR.h + 0.05, (DOOR.z0 + DOOR.z1) / 2, up); }
  for (const [x0, x1] of [[-3, 3], [3.2, 7.8], [-5.2, -3.15]]) rbox(x1 - x0, 0.16, 0.04, 0.01, white, (x0 + x1) / 2, 0.08, -2.48, up);
  for (const x of [-2.98, -3.17]) { rbox(0.04, 0.16, 1.95, 0.01, white, x, 0.08, -1.5, up); rbox(0.04, 0.16, 3, 0.01, white, x, 0.08, 2.4, up); } for (const x of [2.98, 3.22, 7.78]) rbox(0.04, 0.16, 5.2, 0.01, white, x, 0.08, 0.1, up);
  for (const [x0, x1] of [[-3, 3], [3.2, 7.8], [-5.2, -3.15]]) noCast(box(x1 - x0, 0.05, 6.5, std('#fff6e2', { roughness: 0.9, emissive: '#ffe8c0', emissiveIntensity: 0.18 }), (x0 + x1) / 2, H, 0.75, up)).receiveShadow = false;
  noCast(cyl(0.42, 0.36, 0.14, new THREE.MeshStandardMaterial({ color: '#fff0cf', emissive: '#ffd28a', emissiveIntensity: 0.7 }), 0, H - 0.1, 0.2, up, 36));
  // the bedroom door: its hinge at z1; rotation.y > 0 swings it into the hall
  O.door = new THREE.Group(); O.door.position.set(-3.08, DOOR.gap, DOOR.z1 - 0.01); up.add(O.door); doorLeafTo(O.door, DOOR.z1 - DOOR.z0 - 0.02, DOOR.h - DOOR.gap);
  // window A: frames, sills, curtains
  const cx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0;
  for (const z of [-2.48, -2.7]) { box(ww + 0.2, 0.1, 0.06, white, cx, WIN.y1 + 0.05, z, R); for (const x of [WIN.x0 - 0.05, WIN.x1 + 0.05]) box(0.1, WIN.y1 - WIN.y0, 0.06, white, x, (WIN.y0 + WIN.y1) / 2, z, R); box(ww + 0.2, 0.08, 0.06, white, cx, WIN.y0 - 0.04, z, R); }
  box(ww + 0.02, 0.04, 0.22, white, cx, WIN.y0 - 0.01, -2.59, R); rbox(ww + 0.5, 0.09, 0.46, 0.02, white, cx, WIN.y0 - 0.06, -2.9, R); rbox(ww + 0.3, 0.06, 0.2, 0.02, white, cx, WIN.y0 - 0.05, -2.4, R);
  const cu = std('#e02418', { roughness: 0.85, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.42, 1.95, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * Math.sin(p.getX(i) * 46)); g.computeVertexNormals(); mesh(g, cu, cx + s * 1.02, 1.6, -2.38, up); } cyl(0.025, 0.025, 2.7, std('#d8a23a', { metalness: 0.8, roughness: 0.3 }), cx, 2.6, -2.38, up, 12).rotation.z = PI / 2;
  // ---- room A
  rbox(2.0, 0.42, 0.5, 0.03, std('#24252e', { roughness: 0.35 }), 0.5, 0.3, -2.17, up); rbox(2.1, 0.06, 0.55, 0.02, std('#33343f', { roughness: 0.3 }), 0.5, 0.53, -2.17, up); for (const x of [-0.2, 0.5, 1.2]) rbox(0.3, 0.04, 0.02, 0.008, CHROME, x, 0.35, -1.91, up);
  rbox(1.72, 1.02, 0.07, 0.02, std('#0d0e12', { roughness: 0.25 }), 0.5, 1.26, -2.25, up); box(0.4, 0.2, 0.1, std('#0d0e12'), 0.5, 0.64, -2.25, up); O.tv = tvScreen(1.62, 0.92); O.tv.position.set(0.5, 1.26, -2.212); up.add(O.tv);
  O.ps5 = ps5(); O.ps5.position.set(-0.36, 0.56, -2.05); O.ps5.rotation.y = 0.5; O.ps5.scale.setScalar(0.85); up.add(O.ps5);
  O.spk = [[-0.8, 0.2], [1.15, -0.1]].map(([x, r]) => { const s = speaker(); s.position.set(x, 0, -1.6); s.rotation.y = r; up.add(s); return s; });
  O.sub = new THREE.Group(); O.sub.position.set(0.2, 0, -1.6); up.add(O.sub); rbox(0.62, 0.5, 0.45, 0.04, std('#24252d', { roughness: 0.4 }), 0, 0.26, 0, O.sub); mesh(new THREE.TorusGeometry(0.18, 0.025, 10, 32), CHROME, 0, 0.26, 0.23, O.sub); mesh(new THREE.SphereGeometry(0.16, 24, 12), std('#4a4c58'), 0, 0.26, 0.21, O.sub).scale.z = 0.4;
  pic(0.6, 0.84, sunset(), -0.15, 2.4, -2.5, 0, up, '#14203a'); pic(0.72, 0.24, text('> SUBSCRIBE', 360, 120, '#ee2a1c', '#fff8ee', 46), 0.95, 2.2, -2.5, 0, up, '#b01408'); pic(0.8, 1.1, space(), 2.5, 2.3, -2.5, 0, up, '#14203a'); pic(0.5, 0.18, text('12:00', 220, 84, '#100c0e', '#ff6a4a', 60), -1.6, 2.9, -2.5, 0, up, '#222');
  rbox(1.3, 0.05, 0.26, 0.015, std('#b87a38'), 1.2, 2.66, -2.36, up); for (let i = 0; i < 4; i++) { cyl(0.07, 0.045, 0.16, std('#f0b52e', { metalness: 0.85, roughness: 0.25 }), 0.7 + i * 0.32, 2.8, -2.36, up, 20); cyl(0.05, 0.05, 0.03, std('#3a2412'), 0.7 + i * 0.32, 2.7, -2.36, up, 20); }
  eggs.forEach((t, i) => pic(0.5, 0.5, t, -2.98, 1.75, 1.4 + i * 0.7, PI / 2, up, '#222')); pic(0.5, 0.16, text('TOY FAN TV', 300, 96, '#ffcf2e', '#1a1420', 46), -2.98, 2.3, 1.75, PI / 2, up, '#222');
  { const t = ctex(512, 384, (c, w, h) => { c.fillStyle = '#7a3c26'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e2b45a'; c.lineWidth = 8; c.strokeRect(26, 26, w - 52, h - 52); c.strokeStyle = '#b8764a'; c.lineWidth = 4; c.strokeRect(48, 48, w - 96, h - 96); for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,200,150,.1)'; c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 4); } }); const r = noCast(mesh(new THREE.PlaneGeometry(2.3, 1.7), std('#fff', { map: t, roughness: 1 }), -0.9, 0.012, 0.95, up)); r.rotation.x = -PI / 2; }
  O.bedA = bed(1.35, 2.0, '#1f5fe0', '#d8892e'); O.bedA.position.set(1.95, 0, 0.45); O.bedA.rotation.y = -PI / 2; up.add(O.bedA);
  O.pouf = new THREE.Group(); mesh(new THREE.SphereGeometry(0.42, 36, 24), std('#f58ac4', { roughness: 0.9 }), 0, 0.22, 0, O.pouf).scale.y = 0.52; for (let i = 0; i < 8; i++) { const t = mesh(new THREE.TorusGeometry(0.42, 0.008, 6, 40, PI), std('#d8609e'), 0, 0.22, 0, O.pouf); t.scale.y = 0.53; t.rotation.y = i * PI / 8; } O.pouf.position.set(-1.6, 0, -1.65); up.add(O.pouf);
  { const d = new THREE.Group(), wm = std('#d9943e', { roughness: 0.55 }); d.position.set(-2.66, 0, -1.6); up.add(d); rbox(0.6, 1.0, 0.9, 0.03, wm, 0, 0.5, 0, d); for (let i = 0; i < 3; i++) { rbox(0.03, 0.26, 0.8, 0.01, std('#eab060'), 0.3, 0.2 + i * 0.31, 0, d); mesh(new THREE.SphereGeometry(0.03, 12, 8), CHROME, 0.33, 0.2 + i * 0.31, 0, d); } cyl(0.1, 0.12, 0.03, std('#22242c'), 0, 1.02, 0, d); cyl(0.015, 0.015, 0.4, CHROME, 0.05, 1.2, 0, d, 8).rotation.z = -0.3; cyl(0.04, 0.14, 0.18, std('#22242c'), 0.16, 1.38, 0, d).rotation.z = 0.7; noCast(mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd890' }), 0.2, 1.32, 0, d)); }
  // ---- room B
  O.bedB = bed(1.55, 2.2, '#f0321c', '#e89a34'); O.bedB.position.set(6.3, 0, -1.3); up.add(O.bedB); O.ward = wardrobe(); O.ward.position.set(4.25, 0, -2.02); up.add(O.ward);
  { const t = ctex(256, 300, (c) => { c.fillStyle = '#49b83e'; c.beginPath(); c.ellipse(120, 170, 70, 60, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(170, 80, 56, 42, 0, 0, 7); c.fill(); c.fillRect(130, 80, 46, 80); for (const x of [75, 130]) c.fillRect(x, 200, 34, 60); c.beginPath(); c.moveTo(60, 160); c.lineTo(4, 120); c.lineTo(50, 200); c.fill(); c.fillStyle = '#f28a1e'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(52 + i * 22, 130 - i * 14); c.lineTo(64 + i * 22, 92 - i * 14); c.lineTo(78 + i * 22, 122 - i * 14); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(184, 70, 14, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(187, 70, 7, 0, 7); c.fill(); c.fillStyle = '#e8321e'; c.font = '900 40px Arial'; c.fillText('ROAR!', 66, 294); });
    noCast(mesh(new THREE.PlaneGeometry(0.75, 0.88), std('#fff', { map: t, transparent: true }), 3.21, 1.75, -0.65, up)).rotation.y = PI / 2; noCast(mesh(new THREE.PlaneGeometry(0.7, 0.82), std('#fff', { map: t, transparent: true }), 5.35, 1.2, -2.485, up)); const st = std('#fffbe8', { emissive: '#fff0b0', emissiveIntensity: 0.25 });
    for (let i = 0; i < 16; i++) { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * PI / 5, r = k % 2 ? 0.035 : 0.08; s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } noCast(mesh(new THREE.ShapeGeometry(s), st, 3.21, 1.9 + 1.1 * hash(i * 3), -0.2 + 2.7 * hash(i * 7), up)).rotation.y = PI / 2; }
    pic(0.45, 0.34, hills(), 3.2, 1.55, 1.9, PI / 2, up, '#7cc2ea'); pic(0.6, 0.5, hills(), 5.35, 2.1, -2.5, 0, up, '#7cc2ea'); const rt = ctex(256, 192, (c, w, h) => { c.fillStyle = '#7fb8ee'; c.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { c.fillStyle = ['#5a94d8', '#a8d4f6', '#d6ecff'][i % 3]; c.beginPath(); const x = (i % 6) * 43, y = Math.floor(i / 6) * 48; c.moveTo(x, y); c.lineTo(x + 43, y); c.lineTo(x, y + 48); c.fill(); } }); noCast(mesh(new THREE.PlaneGeometry(1.5, 1.1), std('#fff', { roughness: 1, map: rt }), 5.1, 0.012, 0.7, up)).rotation.x = -PI / 2;
    [['#ff5a3c', 5.2, 0.085], ['#4aa8ff', 5.4, 0.085], ['#ffd23c', 5.3, 0.255]].forEach(([c, x, y]) => rbox(0.17, 0.17, 0.17, 0.02, std(c), x, y, -2.3, up)); mesh(new THREE.SphereGeometry(0.17, 24, 16), std('#ff7a2a', { roughness: 0.5 }), 7.4, 0.17, 0.6, up); }
  // ---- the hall and the stairs (down along +z)
  noCast(rbox(1.15, 0.02, 6.4, 0.008, std('#e8541e', { roughness: 1 }), -4.2, 0.01, 0.75, up)); for (let z = -2.4; z < 4; z += 0.22) cyl(0.02, 0.02, 0.95, white, -5.15, 0.47, z, up, 8); rbox(0.09, 0.07, 6.5, 0.02, std('#b8783a'), -5.15, 0.97, 0.75, up);
  pic(0.7, 0.9, hills(), -4.2, 1.7, -2.5, 0, up); pic(0.5, 0.4, sunset(), -3.15, 1.7, 2.0, -PI / 2, up); pic(0.4, 0.5, hills(), -3.15, 1.65, 2.9, -PI / 2, up); noCast(box(0.06, 6.7, 12, hall, -6.4, -0.1, 3, up));
  for (let i = 0; i < 11; i++) rbox(2.0, 0.28, 0.36, 0.015, std('#c98a48', { roughness: 0.6 }), -4.18, -0.16 - i * 0.28, 4.18 + i * 0.32, up); noCast(box(0.06, 8, 5, hall, -3.1, -1.0, 6.5, up)); noCast(box(4, 8, 0.06, plaster('#8fe0c4'), -4.5, -1.0, 8.6, up)); pic(0.9, 0.7, hills(), -4.2, -0.2, 8.55, PI, up);
  // ---- the outside
  const ex = O.outside = new THREE.Group(); R.add(ex);
  { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#d4e8f6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const g = c.createLinearGradient(0, i * 64, 0, i * 64 + 64); g.addColorStop(0, 'rgba(120,160,200,.4)'); g.addColorStop(0.12, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(160,190,215,.18)'); c.fillStyle = g; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(60,95,140,.55)'; c.fillRect(0, i * 64, w, 4); c.fillRect((hash(i) * w) | 0, i * 64, 3, 64); } }, [1, 1]);
    wallHole(-7, 9, GY, 3.6, [WIN], std('#fff', { map: t, bumpMap: t, bumpScale: 2, roughness: 0.7 }), -2.72, ex); box(16, 0.34, 0.06, std('#f4e6c6'), 1, -0.55, -2.74, ex); box(0.3, 7, 0.14, white, -7, 0.1, -2.7, ex);
    const gl = new THREE.MeshPhysicalMaterial({ color: '#86bfe0', roughness: 0.08, metalness: 0.2, envMapIntensity: 1.4 });
    for (const [x, y, w, h] of [[-1.2, -1.95, 1.7, 1.35], [-4.6, -1.95, 1.5, 1.35], [2.4, -1.95, 1.7, 1.35], [2.4, 1.6, 1.5, 1.4], [-4.6, 1.6, 1.3, 1.4], [6.2, 1.6, 1.5, 1.4]]) { rbox(w + 0.22, h + 0.22, 0.08, 0.02, white, x, y, -2.75, ex); box(w, h, 0.02, gl, x, y, -2.79, ex); box(0.06, h, 0.04, white, x, y, -2.8, ex); box(w, 0.05, 0.04, white, x, y, -2.8, ex); rbox(w + 0.4, 0.08, 0.24, 0.02, white, x, y - h / 2 - 0.13, -2.84, ex); } }
  { const t = ctex(512, 512, (c, w, h) => { c.fillStyle = '#c9c2b6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { c.fillStyle = i % 2 ? 'rgba(80,70,60,.14)' : 'rgba(255,250,240,.2)'; c.fillRect(hash(i) * w, hash(i * 2.7) * h, 2, 2); } c.strokeStyle = 'rgba(70,60,50,.55)'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(0, 256); c.lineTo(w, 256); c.stroke(); }, [3, 1.3]); const p = noCast(mesh(new THREE.PlaneGeometry(6, 2.6), std('#fff', { roughness: 0.95, map: t }), -1.4, GY + 0.02, -4.05, ex)); p.rotation.x = -PI / 2; }
  return O;
}
function doorLeafTo(par, w, h) { const l = doorLeaf(w, h); l.rotation.y = PI / 2; par.add(l); }
export function kitchen(R) {
  const g = new THREE.Group(); g.position.set(21, 0, 0); R.add(g); const mint = plaster('#8fe3c6'), white = std('#fbf4e6', { roughness: 0.4 }), wood = std('#a9662e', { roughness: 0.5 });
  noCast(mesh(new THREE.PlaneGeometry(7, 7), std('#fff', { map: plankTex([32, 62, 60], 10, [3, 3]), roughness: 0.5 }), 0, 0, 0.8, g)).rotation.x = -PI / 2; noCast(box(7, 3.2, 0.06, mint, 0, 1.6, -2.5, g)); for (const x of [-3, 3]) noCast(box(0.06, 3.2, 7, mint, x, 1.6, 0.8, g)); noCast(box(7, 0.05, 7, std('#fff6e2', { emissive: '#ffe8c0', emissiveIntensity: 0.18 }), 0, 3.2, 0.8, g)); rbox(7, 0.16, 0.04, 0.01, white, 0, 0.08, -2.46, g);
  rbox(3.4, 0.86, 0.65, 0.02, white, 1.2, 0.45, -2.1, g); rbox(3.5, 0.07, 0.72, 0.02, wood, 1.2, 0.92, -2.08, g); for (let i = 0; i < 4; i++) { rbox(0.74, 0.66, 0.02, 0.008, std('#f1e6d0'), -0.05 + i * 0.83, 0.45, -1.77, g); rbox(0.2, 0.03, 0.04, 0.01, CHROME, -0.05 + i * 0.83, 0.7, -1.75, g); }
  rbox(2.2, 0.05, 0.28, 0.015, wood, 0.9, 1.85, -2.34, g); ['#ee4a2c', '#ffd23c', '#4aa8ff', '#f2efe6', '#5ad06a'].forEach((c, i) => cyl(0.09, 0.09, 0.24, std(c, { roughness: 0.4 }), 0.1 + i * 0.4, 2.0, -2.34, g)); cyl(0.2, 0.15, 0.22, CHROME, 0.4, 1.06, -2.1, g); cyl(0.14, 0.1, 0.2, std('#d8641e'), 2.2, 1.05, -2.1, g); for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.08, 10, 8), std('#3fa52c'), 2.2 + Math.cos(i) * 0.1, 1.25 + 0.04 * (i % 3), -2.1 + Math.sin(i) * 0.1, g).scale.y = 1.5;
  const ck = new THREE.Group(); ck.position.set(-0.9, 2.2, -2.44); g.add(ck); cyl(0.3, 0.3, 0.05, std('#2b2420'), 0, 0, 0, ck, 40).rotation.x = PI / 2; cyl(0.26, 0.26, 0.055, white, 0, 0, 0.005, ck, 40).rotation.x = PI / 2; box(0.02, 0.2, 0.01, std('#111'), 0, 0.08, 0.04, ck).rotation.z = 0.1; box(0.02, 0.15, 0.01, std('#111'), 0.05, 0.04, 0.04, ck).rotation.z = -1;
  pic(0.8, 0.6, hills(), -2.0, 1.75, -2.47, 0, g); pic(0.7, 0.55, sunset(), -2.96, 1.8, 0.2, PI / 2, g); return g;
}
