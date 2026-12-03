// ep842 (INV-042 "How You Invented the Escalator"): the set and the mechanism, built in code. Units are studs (3.4 a metre).
// The mall atrium (polished floor, a mezzanine with a glass rail, shopfronts with lit windows and signs, columns, a glass
// skylight whose panes can break), the wooden stairs, the oiled plank ramp, the canvas belt on two rollers with its motor, and
// the escalator: steps on a path (lower flat, 30 degree incline, upper flat, dips under the landing plates) that are tilted
// into one belt surface and hinge flat (k), steel truss sides, glass balustrades, black handrails with a scrolling pattern
// (synced to the steps), yellow comb plates, landing plates, a drive housing; the Bloxy Cola can.
// Everything moving is a pure function of the phase (studs travelled), which the episode integrates from its speed profile.
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';
import { std, woodMat, rnd as R } from './tree805.js';

export const H = 14, Z0 = 12, Z1 = -12, WS = 4.4, P = 1.6, LF = 3, LD = 1.4;
export const THETA = Math.atan2(H, Z0 - Z1);
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
export function canvasTex(w, h, draw, rep = null) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}

// ---------------- the path (z, y) by arc length s, bottom dip -> top dip, corners rounded ----------------
const PTS = [[Z0 + LF + LD, -1.7], [Z0 + LF, 0], [Z0, 0], [Z1, H], [Z1 - LF, H], [Z1 - LF - LD, H - 1.7]];
const DS = 0.02;
let TAB = null;
function build() {
  const raw = [];
  for (let i = 0; i < PTS.length - 1; i++) {
    const [za, ya] = PTS[i], [zb, yb] = PTS[i + 1], L = Math.hypot(zb - za, yb - ya), n = Math.ceil(L / DS);
    for (let k = 0; k < n; k++) raw.push([lerp(za, zb, k / n), lerp(ya, yb, k / n)]);
  }
  raw.push(PTS[PTS.length - 1]);
  // round the two incline corners (a box filter of half-width 1.6 on y, only near the corners), keep z
  const W = Math.round(1.6 / DS), out = raw.map((p) => p.slice());
  for (let i = W; i < raw.length - W; i++) {
    const z = raw[i][0];
    if (Math.abs(z - Z0) < 2.2 || Math.abs(z - Z1) < 2.2) { let a = 0; for (let k = -W; k <= W; k++) a += raw[i + k][1]; out[i][1] = a / (2 * W + 1); }
  }
  // re-measure arc length
  const s = [0]; for (let i = 1; i < out.length; i++) s.push(s[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  TAB = { p: out, s, L: s[s.length - 1] };
}
export function pathLen() { if (!TAB) build(); return TAB.L; }
export function pathAt(s) {   // -> { z, y, a } (a: the slope angle, + rising toward -z)
  if (!TAB) build();
  const L = TAB.L; s = clamp(s, 0, L);
  let lo = 0, hi = TAB.s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TAB.s[m] <= s) lo = m; else hi = m; }
  const u = (s - TAB.s[lo]) / Math.max(1e-6, TAB.s[hi] - TAB.s[lo]), a = TAB.p[lo], b = TAB.p[hi];
  const i0 = Math.max(0, lo - 8), i1 = Math.min(TAB.p.length - 1, lo + 8);
  const ang = Math.atan2(TAB.p[i1][1] - TAB.p[i0][1], TAB.p[i0][0] - TAB.p[i1][0]);
  return { z: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: ang };
}
// the s of a point on the incline / flats by z (the visible run only)
export function sAtZ(z) { if (!TAB) build(); let best = 0, bd = 1e9; for (let i = 0; i < TAB.p.length; i += 5) { const d = Math.abs(TAB.p[i][0] - z); if (d < bd) { bd = d; best = TAB.s[i]; } } return best; }
export const S_BOT = () => LD + 0.0;           // where the bottom comb is (steps appear)
export const S_TOP = () => pathLen() - LD;     // where the top comb is (steps vanish)

// ---------------- textures ----------------
export const grooveTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9aa3ad'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { g.fillStyle = '#5b636d'; g.fillRect(x, 0, 3, h); g.fillStyle = '#c8d0d8'; g.fillRect(x + 3, 0, 1, h); }
}, [3, 1]);
export function floorTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e9e3d8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = (i + j) % 2; g.fillStyle = k ? '#efe9de' : '#e2dacd'; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(150,140,125,${0.04 + R(i) * 0.06})`; g.fillRect(R(i + 1) * w, R(i + 2) * h, 2 + R(i + 3) * 14, 1); }
    g.strokeStyle = 'rgba(120,110,95,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
  }, [14, 14]);
}
export const canvasBeltTex = () => canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#4b4538'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + R(i) * 60},${110 + R(i) * 50},90,0.12)`; g.fillRect(R(i + 1) * w, R(i + 2) * h, 1, 3); }
  for (let y = 0; y < h; y += 64) { g.fillStyle = '#2e2a22'; g.fillRect(0, y, w, 8); g.fillStyle = '#8a7e64'; g.fillRect(0, y + 8, w, 2); }
}, [1, 5]);
export const handrailTex = () => canvasTex(512, 64, (g, w, h) => {
  g.fillStyle = '#121316'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8eef5'; g.font = '900 30px ITTInter, Arial'; g.textBaseline = 'middle';
  g.fillText('TOY FAN TV', 40, h / 2 + 1); g.fillStyle = '#ffd21f';
  for (const x of [260, 300, 340]) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 22, h / 2); g.lineTo(x, h - 18); g.fill(); }
}, [8, 1]);

// ---------------- the wooden stairs (10 steps) ----------------
export function stairs() {
  const g = new THREE.Group(), n = 10, rise = H / n, go = (Z0 - Z1) / n, wd = woodMat('#c28c55', [1, 0.6]), side = woodMat('#8d5a33', [2, 1]);
  for (let i = 0; i < n; i++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(WS + 0.6, 0.35, go + 0.25), wd); tread.position.set(0, (i + 1) * rise - 0.175, Z0 - (i + 0.5) * go); g.add(tread);
    const rz = new THREE.Mesh(new THREE.BoxGeometry(WS + 0.5, rise, 0.2), side); rz.position.set(0, (i + 0.5) * rise, Z0 - i * go - 0.05); g.add(rz);
  }
  for (const sx of [-1, 1]) {   // stringers
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(Z0 - Z1, H); sh.lineTo(Z0 - Z1, H - 1.6); sh.lineTo(1.4, 0); sh.closePath();
    const m = new THREE.Mesh(extrude(sh, 0.35), side); m.rotation.y = Math.PI / 2; m.position.set(sx * (WS / 2 + 0.3) - 0.175, 0, Z0); g.add(m);
  }
  g.stepTop = (i) => v3(0, (i + 1) * rise, Z0 - (i + 0.5) * go);   // the top centre of step i
  g.rise = rise; g.go = go;
  return shadow(g);
}

// ---------------- the plank ramp and its oil ----------------
export function ramp() {
  const g = new THREE.Group(), OFF = 0.125 + (Z0 - Z1) / 10, len = Math.hypot(Z0 - Z1, H) + 0.4;
  const plank = new THREE.Mesh(new THREE.BoxGeometry(WS + 0.8, 0.4, len), woodMat('#d9a96c', [1, 3])); g.add(plank);
  const oilMat = new THREE.MeshStandardMaterial({ color: '#c77a12', roughness: 0.04, metalness: 0.15, emissive: '#5a2a00', emissiveIntensity: 0.25, transparent: true, opacity: 0.88 });
  const oil = new THREE.Mesh(new THREE.BoxGeometry(WS + 0.2, 0.06, 1), oilMat); oil.position.y = 0.23; g.add(oil);
  g.plank = plank; g.oil = oil; g.len = len;
  // the ramp lies on the stair nosings (the line through every nose): from (z = Z0 + OFF, y = 0) to (Z1 + OFF, H)
  const a = Math.atan2(H, Z0 - Z1); g.angle = a;
  g.place = () => { g.position.set(0, H / 2 + 0.2 / Math.cos(a) + 0.03, (Z0 + Z1) / 2 + OFF); g.rotation.set(a, 0, 0); };
  g.place();
  // the oil covers from the top down to fraction k
  g.setOil = (k) => { oil.visible = k > 0.01; const L = len * k; oil.scale.z = Math.max(0.01, L); oil.position.z = -len / 2 + L / 2; };
  // a point on the ramp's top surface at u (0 bottom .. 1 top), lifted by `up` along the surface normal
  g.at = (u, up = 0) => { const p = v3(0, 0.2 + up, lerp(len / 2, -len / 2, u)); g.updateMatrixWorld(true); return g.localToWorld(p); };
  g.normal = () => v3(0, Math.cos(a), Math.sin(a));
  g.down = () => v3(0, -Math.sin(a), Math.cos(a));   // down the slope
  return shadow(g);
}

// ---------------- the canvas belt on two rollers, the motor ----------------
export function beltRig() {
  const g = new THREE.Group(), steel = std('#b9c2cc', { metalness: 0.85, roughness: 0.3 }), dark = std('#2e3338', { metalness: 0.6, roughness: 0.5 });
  const a = THETA, len = Math.hypot(Z0 - Z1, H), tex = canvasBeltTex();
  const belt = new THREE.Mesh(new THREE.BoxGeometry(WS, 0.25, len), std('#6a604c', { map: tex, roughness: 0.95 }));
  belt.position.set(0, H / 2 - 0.12, (Z0 + Z1) / 2); belt.rotation.x = a; g.add(belt);
  const rollers = [];
  for (const [z, y] of [[Z0, 0], [Z1, H]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, WS + 0.8, 24), steel); r.rotation.z = Math.PI / 2; r.position.set(0, y - 0.85, z); g.add(r);
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, WS + 2.2, 10), dark); ax.rotation.z = Math.PI / 2; r.add(ax); ax.rotation.z = 0;
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.42, 0.12), dark); sp.rotation.x = k / 6 * Math.PI; sp.position.y = (WS / 2 + 0.42); r.add(sp); sp.position.set(0, WS / 2 + 0.42, 0); }
    rollers.push(r);
  }
  // the side frames (steel channel) along the belt
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, len + 1.6), dark); f.position.set(sx * (WS / 2 + 0.3), H / 2 - 0.6, (Z0 + Z1) / 2); f.rotation.x = a; g.add(f); }
  // legs
  for (const k of [0.25, 0.5, 0.75]) for (const sx of [-1, 1]) { const y = H * k, z = lerp(Z0, Z1, k); const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, y, 0.35), dark); l.position.set(sx * (WS / 2 + 0.3), y / 2 - 0.6, z); g.add(l); }
  // the motor: a green box, a pulley and a drive belt to the bottom roller
  const motor = new THREE.Group(); motor.position.set(WS / 2 + 2.6, 0, Z0 + 1.2); g.add(motor);
  const mb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.6), std('#2f8f5b', { roughness: 0.5, metalness: 0.3 })); mb.position.y = 0.9; motor.add(mb);
  for (let k = 0; k < 6; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 2.0), dark); fin.position.y = 0.4 + k * 0.25; motor.add(fin); }
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 20), steel); pulley.rotation.z = Math.PI / 2; pulley.position.set(-1.3, 1.0, -1.2); motor.add(pulley);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.14), dark); pulley.add(spoke);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(256, 86, (c, w, h) => { c.fillStyle = '#f4d23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '900 44px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('5 HP', w / 2, 60); }) }));
  lbl.position.set(0, 1.25, 1.31); motor.add(lbl);
  g.belt = belt; g.tex = tex; g.rollers = rollers; g.pulley = pulley; g.motor = motor; g.len = len;
  g.set = (phase) => { tex.offset.y = (phase / len) * tex.repeat.y; rollers.forEach((r) => { r.rotation.x = -phase / 0.75; }); pulley.rotation.x = -phase / 0.6 * 2; };
  return shadow(g);
}

// ---------------- the escalator steps ----------------
export function escSteps() {
  const L = pathLen(), n = Math.ceil(L / P), tg = grooveTex(), tm = std('#a8b1bb', { map: tg, metalness: 0.75, roughness: 0.38 });
  const rm = std('#7b848e', { metalness: 0.7, roughness: 0.45, map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#7b848e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = '#4c535a'; g.fillRect(x, 0, 2, h); } }, [3, 1]) });
  const yl = std('#ffcf1a', { roughness: 0.5, emissive: '#3a2a00', emissiveIntensity: 0.15 });
  const depth = P * Math.cos(THETA) + 0.06, rh = P * Math.sin(THETA);
  const steps = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.BoxGeometry(WS, 0.3, depth), tm); tr.position.set(0, -0.15, 0); s.add(tr);
    const ri = new THREE.Mesh(new THREE.BoxGeometry(WS - 0.02, rh, 0.12), rm); ri.position.set(0, -rh / 2, depth / 2 - 0.06); s.add(ri);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(WS, 0.02, 0.22), yl); strip.position.set(0, 0.01, -depth / 2 + 0.12); s.add(strip);
    for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, depth), yl); st.position.set(sx * (WS / 2 - 0.1), 0.012, 0); s.add(st); s.userData.edges = (s.userData.edges || []).concat(st); }
    s.userData.riser = ri; s.userData.strip = strip; shadow(s); steps.push(s);
  }
  const grp = new THREE.Group(); steps.forEach((s) => grp.add(s));
  // place every step for a phase; k: 1 tilted into the belt surface .. 0 flat treads; hinge: per-step stagger of k
  grp.set = (phase, k = 0, yellow = false, stagger = null) => {
    for (let i = 0; i < n; i++) {
      const s = steps[i]; let si = ((i * P + phase) % L + L) % L;
      const p = pathAt(si), ki = stagger ? stagger(i, si) : k;
      s.position.set(0, p.y, p.z);
      s.rotation.x = p.a * ki;
      s.userData.riser.scale.y = Math.max(0.001, 1 - ki); s.userData.riser.visible = ki < 0.98;
      s.userData.strip.visible = yellow; s.userData.edges.forEach((e) => { e.visible = yellow; });
      s.userData.s = si;
    }
  };
  grp.steps = steps; grp.n = n;
  return grp;
}

// ---------------- the truss (steel sides), glass balustrades, handrails ----------------
// an ExtrudeGeometry whose caps have collinear outline points gets zero-area triangles -> zero normals -> NaN shading (a black frame
// through the post chain): give those vertices the cap's own normal
function extrude(shape, depth) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < n.count; i++) if (n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 < 1e-12) n.setXYZ(i, 0, 0, p.getZ(i) > depth / 2 ? 1 : -1);
  n.needsUpdate = true; return g;
}
function sideShape(off, top) {   // a closed outline in (z -> -x of the shape, y) following the path, `top` above it, `off` below
  const sh = new THREE.Shape(), L = pathLen(), pts = [];
  for (let s = LD * 0.5; s <= L - LD * 0.5; s += 0.4) { const p = pathAt(s); pts.push([p.z, p.y]); }
  sh.moveTo(-pts[0][0], pts[0][1] + top);
  pts.slice(1).forEach(([z, y]) => sh.lineTo(-z, y + top));   // (no repeat of the first point: a zero-length wall has a zero normal -> NaN shading)
  for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(-pts[i][0], pts[i][1] - off);
  sh.closePath(); return sh;
}
export function truss() {
  const g = new THREE.Group();
  const skin = std('#d7dde4', { metalness: 0.8, roughness: 0.28, map: canvasTex(256, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e7ecf1'); gr.addColorStop(1, '#bcc4cc'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(R(i) * w, R(i + 1) * h, 30 + R(i + 2) * 60, 1); } }, [6, 1]) });
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(extrude(sideShape(3.0, 0.45), 0.3), skin);
    m.rotation.y = Math.PI / 2; m.position.x = sx * (WS / 2 + 0.25) - (sx < 0 ? 0.3 : 0); g.add(m);   // +90: the shape's x (= -z) maps back to world z, the depth runs +x
    const kick = new THREE.Mesh(extrude(sideShape(-0.05, 0.4), 0.08), std('#20242a', { roughness: 0.6 }));
    kick.rotation.y = Math.PI / 2; kick.position.x = sx * (WS / 2 + 0.02) - (sx < 0 ? 0.08 : 0); g.add(kick);
  }
  // the underside cover
  const L = pathLen(), len = Math.hypot(Z0 - Z1, H);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(WS + 0.8, 0.3, len), skin); bot.position.set(0, H / 2 - 2.9 / Math.cos(THETA), (Z0 + Z1) / 2); bot.rotation.x = THETA; g.add(bot); void L;
  return shadow(g);
}
export function balustrade() {
  const g = new THREE.Group(), glassM = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 });
  const edgeM = std('#e8f6ff', { transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false });
  const panels = [], L = pathLen(), GH = 3.0;
  // panels in 4 segments per side: bottom flat, incline (3), top flat
  const segs = [[LD * 0.5, LD + LF], [LD + LF, LD + LF + 9.2], [LD + LF + 9.2, LD + LF + 18.5], [LD + LF + 18.5, L - LD - LF], [L - LD - LF, L - LD * 0.5]];
  for (const sx of [-1, 1]) for (const [a, b] of segs) {
    const pa = pathAt(a), pb = pathAt(b), sh = new THREE.Shape();
    sh.moveTo(-pa.z, pa.y + 0.45); sh.lineTo(-pb.z, pb.y + 0.45); sh.lineTo(-pb.z, pb.y + GH); sh.lineTo(-pa.z, pa.y + GH); sh.closePath();
    const pg = new THREE.ShapeGeometry(sh), m = new THREE.Mesh(pg, glassM); m.rotation.y = -Math.PI / 2; m.position.x = sx * (WS / 2 + 0.4); m.renderOrder = 2; g.add(m);
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, GH - 0.45, 0.06), edgeM); e.position.set(sx * (WS / 2 + 0.4), (pa.y + pb.y) / 2, 0); e.visible = false;
    panels.push({ m, sx, a, b, y: pa.y });
  }
  g.panels = panels; g.GH = GH;
  return g;
}
export function handrails() {
  const g = new THREE.Group(), tex = handrailTex(), m = std('#16181c', { map: tex, roughness: 0.42 }), L = pathLen(), GH = 3.0, rails = [];
  for (const sx of [-1, 1]) {
    const pts = []; for (let s = LD * 0.5; s <= L - LD * 0.5; s += 0.3) { const p = pathAt(s); pts.push(v3(sx * (WS / 2 + 0.4), p.y + GH + 0.12, p.z)); }
    // the newel returns at both ends (a half loop down)
    const a = pts[0], b = pts[pts.length - 1];
    const head = [v3(a.x, a.y - 0.6, a.z + 0.75), v3(a.x, a.y - 1.2, a.z + 0.1)].reverse();
    const tail = [v3(b.x, b.y - 0.6, b.z - 0.75), v3(b.x, b.y - 1.2, b.z - 0.1)];
    const curve = new THREE.CatmullRomCurve3([...head, ...pts, ...tail]);
    const tg = new THREE.TubeGeometry(curve, 400, 0.2, 10, false);
    const mesh = new THREE.Mesh(tg, m); mesh.castShadow = true; g.add(mesh); rails.push(mesh);
  }
  tex.repeat.set(Math.round((L + 4) / 3.2), 1);
  g.tex = tex; g.rails = rails; g.railLen = L + 4;
  g.set = (phase) => { tex.offset.x = -(phase / g.railLen) * tex.repeat.x; };
  // a point along the rail (for the lightning): sx side, u 0..1
  g.point = (sx, u) => { const p = pathAt(lerp(LD * 0.5, L - LD * 0.5, u)); return v3(sx * (WS / 2 + 0.4), p.y + GH + 0.12, p.z); };
  return g;
}
// landing plates (steel, chequer) and the yellow comb plates; `top` at the mezzanine
export function landing(top) {
  const g = new THREE.Group(), y = top ? H : 0, sgn = top ? -1 : 1, zEdge = top ? Z1 - LF : Z0 + LF;
  const plateM = std('#aab3bc', { metalness: 0.8, roughness: 0.35, map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#aab3bc'; c.fillRect(0, 0, w, h); c.fillStyle = '#8b949d'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.save(); c.translate(i * 16 + 8, j * 16 + 8); c.rotate((i + j) % 2 ? 0.8 : -0.8); c.fillRect(-5, -1.5, 10, 3); c.restore(); } }, [3, 2]) });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(WS + 1.0, 0.16, 3.4), plateM); plate.position.set(0, y + 0.08, zEdge + sgn * 1.85); g.add(plate);
  // the comb: a yellow bar with teeth into the treads' grooves, toward the steps
  const comb = new THREE.Group(), cm = std('#ffcc12', { roughness: 0.45, metalness: 0.2, emissive: '#402c00', emissiveIntensity: 0.2 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(WS + 0.2, 0.22, 0.55), cm); bar.position.set(0, y + 0.11, zEdge + sgn * 0.12); comb.add(bar);
  const nT = 38; for (let i = 0; i < nT; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.5), cm); t.position.set(-WS / 2 + (i + 0.5) * WS / nT, y + 0.05, zEdge - sgn * 0.35); t.rotation.x = sgn * 0.18; comb.add(t); }
  g.add(comb);
  // the gap before the comb exists: a dark slot
  const slot = new THREE.Mesh(new THREE.BoxGeometry(WS, 0.05, 0.4), std('#050506', { roughness: 1 })); slot.position.set(0, y + 0.01, zEdge + sgn * 0.0); g.add(slot);
  g.plate = plate; g.comb = comb; g.slot = slot; g.edge = v3(0, y, zEdge);
  return shadow(g);
}
// the drive housing at the bottom (a cutaway box with a big gear) where the turbine bolts on
export function driveBox() {
  const g = new THREE.Group(), steel = std('#596370', { metalness: 0.75, roughness: 0.35 }), yl = std('#f2c21a', { roughness: 0.5 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 3.2), steel); box.position.y = 1.3; g.add(box);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.35, 3.25), yl); stripe.position.y = 2.45; g.add(stripe);
  const gear = new THREE.Group(); gear.position.set(1.15, 1.35, 0); g.add(gear);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.3, 28), std('#c9d1d9', { metalness: 0.9, roughness: 0.25 })); hub.rotation.z = Math.PI / 2; gear.add(hub);
  for (let i = 0; i < 16; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.26), hub.material); const a = i / 16 * 6.283; t.position.set(0, Math.cos(a) * 1.05, Math.sin(a) * 1.05); t.rotation.x = -a; gear.add(t); }
  g.gear = gear;
  return shadow(g);
}

// ---------------- the mall ----------------
function signTex(text, bg, fg, sub = '') {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = '900 120px ITTInter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, sub ? h / 2 - 22 : h / 2 + 4);
    if (sub) { g.font = '700 44px ITTInter, Arial'; g.fillText(sub, w / 2, h / 2 + 70); }
  });
}
function windowTex(seed, a, b) {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = `hsla(${(R(seed + i) * 360) | 0},70%,${55 + R(seed + i + 3) * 20}%,0.9)`; const x = R(seed + i + 1) * w, y = 120 + R(seed + i + 2) * 110; g.fillRect(x, y, 18 + R(i) * 26, 30 + R(i + 9) * 50); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, 96, w, 6); g.fillRect(0, 176, w, 6);
  });
}
// a shopfront facing +n: width w, height h, a sign, a lit window
export function shopfront(w, h, sign, bg, fg, seed) {
  const g = new THREE.Group(), frame = std('#f4f1ea', { roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), frame); back.position.y = h / 2; g.add(back);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.6, h - 4.2), new THREE.MeshStandardMaterial({ map: windowTex(seed, '#fff6df', '#f2d9b8'), emissive: '#ffffff', emissiveMap: windowTex(seed, '#fff6df', '#f2d9b8'), emissiveIntensity: 0.55, roughness: 0.15 }));
  win.position.set(0, (h - 4.2) / 2 + 0.6, 0.27); g.add(win);
  const sg = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 2.2, 0.4), new THREE.MeshStandardMaterial({ map: signTex(sign, bg, fg), emissive: '#ffffff', emissiveMap: signTex(sign, bg, fg), emissiveIntensity: 0.35, roughness: 0.4 }));
  sg.position.set(0, h - 1.6, 0.45); g.add(sg);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, h, 0.8), std(bg, { roughness: 0.5 })); p.position.set(sx * (w / 2 - 0.3), h / 2, 0.3); g.add(p); }
  return shadow(g);
}
export function poster(url, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; }), roughness: 0.5 }));
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.1), std('#1b1b1f')); fr.position.z = -0.06; m.add(fr); return m;
}
export function textCard(lines, { w = 4, h = 1.5, bg = '#ff4fa3', fg = '#fff', font = '900 90px ITTInter, Arial' } = {}) {
  const t = canvasTex(1024, Math.round(1024 * h / w), (g, W, Hh) => { g.fillStyle = bg; g.fillRect(0, 0, W, Hh); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, W / 2, Hh * (i + 1) / (lines.length + 1))); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.5 }));
}
// the atrium: floor, mezzanine (back half) with a glass rail, walls, columns, the roof with a skylight (panes breakable)
export const MALL = { X: 46, ZB: -52, ZF: 56, ROOF: 38, SKY: { x0: -13, x1: 13, z0: -26, z1: 2 } };
export function mall() {
  const g = new THREE.Group(), { X, ZB, ZF, ROOF, SKY } = MALL;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, ZF - ZB), std('#ece6da', { map: floorTex(), roughness: 0.22, metalness: 0.05 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, (ZF + ZB) / 2); fl.receiveShadow = true; g.add(fl);
  // the mezzanine slab: z from ZB to Z1 (full width), its front face; the stair / escalator cut is above the slab (the steps sit on it)
  const slabM = std('#f3efe7', { roughness: 0.5 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2 * X, 1.2, Z1 - ZB), slabM); slab.position.set(0, H - 0.6, (Z1 + ZB) / 2); g.add(slab);
  const mfl = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, Z1 - ZB), std('#e4dccd', { map: floorTex(), roughness: 0.25 })); mfl.rotation.x = -Math.PI / 2; mfl.position.set(0, H + 0.005, (Z1 + ZB) / 2); g.add(mfl);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(2 * X, 1.4, 0.3), std('#ffffff', { roughness: 0.35 })); fascia.position.set(0, H - 0.7, Z1 + 0.1); g.add(fascia);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2 * X, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: '#7fd8ff', toneMapped: false })); strip.position.set(0, H - 1.25, Z1 + 0.28); g.add(strip);
  // the mezzanine rail (glass + chrome), leaving the stair opening
  const railGlass = new THREE.MeshStandardMaterial({ color: '#d6f2ff', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const chrome = std('#e6ecf2', { metalness: 1, roughness: 0.18 });
  for (const [x0, x1] of [[-X, -WS / 2 - 0.9], [WS / 2 + 0.9, X]]) {
    const w = x1 - x0, c = (x0 + x1) / 2;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), railGlass); gl.position.set(c, H + 1.6, Z1 + 0.05); gl.renderOrder = 2; g.add(gl);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, w, 10), chrome); top.rotation.z = Math.PI / 2; top.position.set(c, H + 3.25, Z1 + 0.05); g.add(top);
    for (let x = x0 + 0.1; x <= x1; x += 6) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.3, 0.15), chrome); p.position.set(x, H + 1.65, Z1 + 0.05); g.add(p); }
  }
  // walls
  const wallM = std('#f6efe4', { roughness: 0.75 }), wallM2 = std('#e9dfd0', { roughness: 0.8 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(2 * X, ROOF, 1), wallM); back.position.set(0, ROOF / 2, ZB - 0.5); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1, ROOF, ZF - ZB), wallM2); w.position.set(sx * (X + 0.5), ROOF / 2, (ZF + ZB) / 2); g.add(w); }
  const front = new THREE.Mesh(new THREE.BoxGeometry(2 * X, ROOF, 1), wallM2); front.position.set(0, ROOF / 2, ZF + 0.5); g.add(front);
  // columns
  for (const x of [-30, 30]) for (const z of [Z1 + 0.8, 30]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, ROOF, 24), std('#fbf8f2', { roughness: 0.4 })); c.position.set(x, ROOF / 2, z); g.add(c); }
  // the roof: four slabs round the skylight (no shadows: the mall stays bright), the skylight's frame (shadows) and panes
  const roofM = std('#f2efe9', { roughness: 0.9 });
  const rf = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1, z1 - z0), roofM); m.position.set((x0 + x1) / 2, ROOF + 0.5, (z0 + z1) / 2); m.castShadow = false; m.receiveShadow = true; m.userData.noShadow = true; g.add(m); };
  rf(-X, SKY.x0, ZB, ZF); rf(SKY.x1, X, ZB, ZF); rf(SKY.x0, SKY.x1, ZB, SKY.z0); rf(SKY.x0, SKY.x1, SKY.z1, ZF);
  const frameM = std('#3a4048', { metalness: 0.6, roughness: 0.4 }), panes = [];
  const paneM = new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.22, roughness: 0.02, depthWrite: false, side: THREE.DoubleSide });
  const nx = 4, nz = 4, pw = (SKY.x1 - SKY.x0) / nx, pd = (SKY.z1 - SKY.z0) / nz;
  for (let i = 0; i <= nx; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.6, SKY.z1 - SKY.z0), frameM); b.position.set(SKY.x0 + i * pw, ROOF + 0.3, (SKY.z0 + SKY.z1) / 2); b.castShadow = true; g.add(b); }
  for (let j = 0; j <= nz; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(SKY.x1 - SKY.x0, 0.6, 0.35), frameM); b.position.set(0, ROOF + 0.3, SKY.z0 + j * pd); b.castShadow = true; g.add(b); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.3, pd - 0.3), paneM); p.rotation.x = -Math.PI / 2; p.position.set(SKY.x0 + (i + 0.5) * pw, ROOF + 0.45, SKY.z0 + (j + 0.5) * pd); p.renderOrder = 3; g.add(p); panes.push(p); }
  g.panes = panes; g.paneSize = [pw, pd];
  // the shopfronts: ground floor under the mezzanine (back wall) and on the side walls, the mezzanine's shops above
  const shops = [
    ['BLOX NIGHTS', '#2a1a5e', '#ff6fd8', -30, 0, ZB + 0.3, 0], ['NEON OVERDRIVE', '#081a3a', '#3ee8ff', -10, 0, ZB + 0.3, 0], ['BLOXY COLA', '#c81d25', '#ffffff', 10, 0, ZB + 0.3, 0], ['TOY FAN TV', '#ff4fa3', '#ffffff', 30, 0, ZB + 0.3, 0],
    ['KICKS', '#ffd21f', '#1a1a1a', -26, H, ZB + 0.3, 0], ['GAME STOP-N-GO', '#1f8f4e', '#ffffff', -6, H, ZB + 0.3, 0], ['BOBA BLOX', '#7a4bd1', '#fff2a8', 14, H, ZB + 0.3, 0], ['CUTE CLOTHES', '#ff8fb8', '#ffffff', 32, H, ZB + 0.3, 0],
    ['PIZZA PLAZA', '#e85d1a', '#ffffff', -X + 0.3, 0, 8, Math.PI / 2], ['ARCADE', '#141a4a', '#ffe14a', -X + 0.3, 0, 34, Math.PI / 2],
    ['SKATE', '#0f6e8c', '#ffffff', X - 0.3, 0, 8, -Math.PI / 2], ['SNEAKER LAB', '#f2f2f2', '#e01b3c', X - 0.3, 0, 34, -Math.PI / 2],
    ['BOOKS', '#3b6e3a', '#ffffff', -X + 0.3, H, -32, Math.PI / 2], ['MUSIC', '#1b1b1f', '#ff6fd8', X - 0.3, H, -32, -Math.PI / 2],
  ];
  shops.forEach(([n, bg, fg, x, y, z, ry], i) => { const s = shopfront(16, 12.4, n, bg, fg, i * 17 + 3); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); });
  return shadow(g);
}

// ---------------- small props ----------------
export function colaCan() {
  const g = new THREE.Group();
  const lbl = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#d0141f'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '900 34px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('BLOXY', w / 2, 56); c.fillText('COLA', w / 2, 96); c.fillStyle = '#ffd21f'; c.fillRect(0, 8, w, 6); c.fillRect(0, h - 14, w, 6); });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 20), new THREE.MeshStandardMaterial({ map: lbl, roughness: 0.3, metalness: 0.4 })); body.position.y = 0.45; g.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.08, 20), std('#d6dbe0', { metalness: 0.9, roughness: 0.25 })); top.position.y = 0.94; g.add(top);
  return shadow(g);
}
// a lightning bolt between two points: a jagged ribbon of thin boxes (pure in seed)
export function boltLine(n = 24) {
  const m = new THREE.MeshBasicMaterial({ color: '#bff4ff', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, n); im.frustumCulled = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = v3(), B = v3(), D = v3(), S = v3(), Y = v3(0, 0, 1);
  im.set = (pts, w = 0.12, col = '#bff4ff') => {
    m.color.set(col); let k = 0;
    for (let i = 0; i < pts.length - 1 && k < n; i++) { A.copy(pts[i]); B.copy(pts[i + 1]); D.subVectors(B, A); const L = D.length(); if (L < 1e-4) continue;
      Q.setFromUnitVectors(Y, D.clone().normalize()); S.set(w, w, L); M.compose(A.clone().add(B).multiplyScalar(0.5), Q, S); im.setMatrixAt(k++, M); }
    im.count = k; im.instanceMatrix.needsUpdate = true;
  };
  im.count = 0; return im;
}
export function jag(a, b, seg, amp, seed) {   // a jagged polyline from a to b
  const pts = [a.clone()], d = b.clone().sub(a), side = v3(-d.z, 0, d.x).normalize(), up = v3(0, 1, 0);
  for (let i = 1; i < seg; i++) { const u = i / seg; pts.push(a.clone().addScaledVector(d, u).addScaledVector(side, (R(seed + i) - 0.5) * amp).addScaledVector(up, (R(seed + i * 3.7) - 0.5) * amp)); }
  pts.push(b.clone()); return pts;
}
export { smooth };
