// Episode 771 (UNH-012 "Your Crush Asks to Borrow a Pencil", an original RelatableDZack-style skit): the high-school props and
// effects built in code. The sets are Polyfork School / Office parts and Sketchfab models (credits in
// web/assets/polyfork/LICENCE_ep771.md); built here: venetian blinds with real slat shadows, dust motes in the sun, the wall
// crank sharpener (a turning crank), the baguette's sharpened point, crumbs, tri-fold boards, the VOLCANO tent card, the
// judge's rosette and clipboard, the PRINCIPAL nameplate, the tear-off day calendar, the PA speaker box, the WELCOME BACK
// letter banner, posters, chalk writing, the window views (with the day skip), the gym's court floor, the eruption (lava
// column, blobs, embers, smoke, crack glow), the necktie and shirt front. Every build is in metres inside a group scaled by S.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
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

// ---------------------------------------------------------------- venetian blinds (w x h metres; slats cast real shadows)
export function blinds(w = 1.4, h = 1.3, n = 26) {
  const g = wrap((m) => {
    const slat = std('#efe9dc', { roughness: 0.55 }), rail = std('#e2dccd', { roughness: 0.5 }), cord = std('#d8d2c4', { roughness: 0.9 });
    box(w + 0.04, 0.05, 0.06, rail, 0, h, 0, m);
    const sl = []; for (let i = 0; i < n; i++) { const s = box(w, 0.004, 0.05, slat, 0, h - 0.06 - i * (h - 0.1) / n, 0, m); s.castShadow = true; sl.push(s); }
    box(w + 0.02, 0.025, 0.05, rail, 0, 0.02, 0, m);
    for (const x of [-w * 0.3, w * 0.3]) box(0.004, h, 0.004, cord, x, h / 2, 0.0, m);
    m.userData.slats = sl;
  });
  g.userData.setTilt = (a) => { g.children[0].userData.slats.forEach((s) => { s.rotation.x = a; }); };
  g.userData.setTilt(0.55);
  return g;
}

// ---------------------------------------------------------------- dust motes drifting in a sunbeam (pure in t)
export function motes(n = 220, colour = '#fff0cf') {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ss = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr(colour, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false })); s.userData.noAO = true; g.add(s); return s; });
  // c: centre (world), size [w, h, d] metres, beam(p) -> 0..1 brightness at world p (in the sun or not)
  g.update = (t, c, size, beam = () => 1) => {
    ss.forEach((s, i) => {
      const fx = hash(i * 1.3), fy = hash(i * 2.7), fz = hash(i * 4.1), sp = 0.02 + 0.03 * hash(i * 5.3);
      const x = ((fx + 0.03 * Math.sin(t * 0.35 + i)) % 1 - 0.5) * size[0], y = (((fy + t * sp) % 1) - 0.5) * size[1], z = ((fz + 0.03 * Math.cos(t * 0.3 + i * 0.7)) % 1 - 0.5) * size[2];
      s.position.set(c.x + x * S, c.y + y * S, c.z + z * S);
      const b = beam(s.position), tw = 0.55 + 0.45 * Math.sin(t * (1.5 + hash(i) * 2) + i);
      s.scale.setScalar((0.006 + 0.01 * hash(i * 7.7)) * S); s.material.opacity = 0.75 * b * tw; s.visible = b > 0.02;
    });
  };
  return g;
}

// ---------------------------------------------------------------- the wall crank sharpener (Boston-style, chrome)
// axis along x: the selector dial (the mouth) at the left end, the crank at the right end turning in the y-z plane; a wall
// plate at z = 0, the housing 0.07 m off the wall, 1:1 size (0.15 m long). userData: crank (spin on x), mouth (local), turn(a)
export function crankSharpener() {
  return wrap((m, g) => {
    const chr = CHR(), dark = std('#1b1d22', { roughness: 0.6 }), wood = std('#7a4a26', { roughness: 0.45 }), clear = new THREE.MeshPhysicalMaterial({ color: '#cfe3f0', roughness: 0.08, transmission: 0.0, transparent: true, opacity: 0.38, metalness: 0, clearcoat: 1 });
    rbox(0.07, 0.11, 0.012, 0.004, chr, 0.0, 0, 0.006, m);
    for (const y of [-0.04, 0.04]) mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 12), dark, 0, y, 0.013, m).rotation.x = Math.PI / 2;
    box(0.03, 0.03, 0.05, chr, 0, 0, 0.035, m);
    const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector2(0.038 + 0.004 * Math.sin(u * Math.PI) - (u < 0.05 || u > 0.95 ? 0.004 : 0), (u - 0.5) * 0.14)); }
    const hous = mesh(new THREE.LatheGeometry(pts, 40), chr, 0, 0, 0.075, m); hous.rotation.z = Math.PI / 2;
    for (const x of [-0.045, 0.0, 0.045]) { const r = mesh(new THREE.TorusGeometry(0.041, 0.0025, 8, 40), chr, x, 0, 0.075, m); r.rotation.y = Math.PI / 2; }
    const cup = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 32, 1, true), clear, 0, 0, 0.075, m); cup.rotation.z = Math.PI / 2; cup.scale.set(1.12, 1, 1.12);
    // the selector dial at the left end, its six holes, the mouth in the middle
    const dial = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 40), chr, -0.077, 0, 0.075, m); dial.rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, h = mesh(new THREE.CircleGeometry(0.006 + 0.0015 * i, 20), dark, -0.0835, Math.cos(a) * 0.03, 0.075 + Math.sin(a) * 0.03, m); h.rotation.y = -Math.PI / 2; }
    const mouth = mesh(new THREE.CircleGeometry(0.011, 24), dark, -0.0836, 0, 0.075, m); mouth.rotation.y = -Math.PI / 2;
    const knob = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 16), chr, -0.084, 0.034, 0.075, m); knob.rotation.z = Math.PI / 2;
    // the crank: a hub, an S-bent arm, the wooden handle
    const crank = new THREE.Group(); crank.position.set(0.077, 0, 0.075); m.add(crank);
    const hub = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 20), chr, 0.004, 0, 0, crank); hub.rotation.z = Math.PI / 2;
    const arm = rbox(0.008, 0.11, 0.016, 0.003, chr, 0.012, -0.05, 0, crank);
    const tip = rbox(0.022, 0.012, 0.016, 0.003, chr, 0.02, -0.103, 0, crank);
    const hdl = mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.055, 20), wood, 0.055, -0.105, 0, crank); hdl.rotation.z = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.0115, 16, 10), wood, 0.083, -0.105, 0, crank);
    g.userData.crank = crank; g.userData.mouth = v3(-0.085, 0, 0.075); g.userData.handle = v3(0.06, -0.105, 0);
    g.userData.turn = (a) => { crank.rotation.x = a; };
  });
}

// ---------------------------------------------------------------- crumbs (instanced bits, ballistic, pure in t)
export function crumbs(n = 90) {
  const geo = new THREE.DodecahedronGeometry(1, 0), mat = std('#c9894a', { roughness: 0.85 });
  const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.frustumCulled = false; im.userData.noAO = true;
  const col = new THREE.Color(); for (let i = 0; i < n; i++) { col.set(hash(i * 3.3) > 0.55 ? '#a8642c' : hash(i) > 0.3 ? '#e2b77c' : '#f2dcae'); im.setColorAt(i, col); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // a: start, dur: spray time, p0 (world) the source, dir (world unit) the main direction, floorY world
  im.update = (t, a, dur, p0, dir, floorY) => {
    im.visible = t > a; if (!im.visible) return;
    for (let i = 0; i < n; i++) {
      const born = a + hash(i * 1.7) * dur, age = t - born, sz = (0.004 + 0.009 * hash(i * 5.1)) * S;
      if (age < 0) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); continue; }
      const sp = (0.8 + 1.6 * hash(i * 2.3)) * S, side = v3(hash(i * 9.1) - 0.5, 0.6 * hash(i * 4.4), hash(i * 6.2) - 0.5).multiplyScalar(1.6 * S);
      const vx = dir.x * sp + side.x, vy = dir.y * sp + side.y, vz = dir.z * sp + side.z;
      let x = p0.x + vx * age, y = p0.y + vy * age - 0.5 * 9.8 * S * age * age, z = p0.z + vz * age;
      if (y < floorY + sz) { y = floorY + sz; }
      e.set(age * 9 * hash(i), age * 7, age * 5 * hash(i + 3)); q.setFromEuler(e);
      m4.compose(v3(x, y, z), q, v3(sz, sz * 0.7, sz)); im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------------------------------------------------------------- the baguette's sharpened point: a crust cone that grows
export function breadPoint(mat) {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 6, true), mat); cone.castShadow = true; cone.rotation.z = -Math.PI / 2; g.add(cone);
  const crumb = new THREE.Mesh(new THREE.CircleGeometry(1, 24), std('#f3e0b4', { roughness: 0.95 })); crumb.rotation.y = -Math.PI / 2; g.add(crumb);
  g.userData.set = (r, len) => { cone.scale.set(r, len, r); cone.position.x = len / 2; crumb.scale.setScalar(r * 0.98); };
  return g;
}

// ---------------------------------------------------------------- posters, boards, cards (canvas textures)
function wrapText(c, text, x, y, maxW, lh) { const words = text.split(' '); let line = ''; for (const w of words) { const tst = line ? line + ' ' + w : w; if (c.measureText(tst).width > maxW && line) { c.fillText(line, x, y); line = w; y += lh; } else line = tst; } c.fillText(line, x, y); }
export function poster(kind = 0, w = 0.6, h = 0.85) {
  const P = [['READ!', '#2f6f9e', '#f6d65b'], ['SCIENCE CLUB', '#3f5c46', '#f7f4ee'], ['BE KIND', '#d4483b', '#f7f4ee'], ['SPRING DANCE', '#6b4a6b', '#f0b429'], ['QUIET PLEASE', '#1d3557', '#8fc8e8'], ['MATHLETES', '#e8703a', '#f7f4ee']][kind % 6];
  const t = canvasTex(256, 360, (c, W, H) => {
    c.fillStyle = P[1]; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(hash(i + kind) * W, hash(i * 3 + kind) * H, 20 + 50 * hash(i * 7), 0, 7); c.fill(); }
    c.fillStyle = P[2]; c.font = FONT(900, 46); c.textAlign = 'center'; wrapText(c, P[0], W / 2, 110, W - 30, 50);
    c.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 5; i++) c.fillRect(40, 220 + i * 22, W - 80 - 30 * hash(i + kind), 8);
  });
  return wrap((m) => { const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), 0, h / 2, 0.003, m); p.castShadow = false; });
}
export function triFold(title = 'VOLCANOES', colour = '#2f6f9e', seed = 0) {
  const t = canvasTex(768, 384, (c, W, H) => {
    c.fillStyle = '#f7f4ee'; c.fillRect(0, 0, W, H); c.fillStyle = colour; c.fillRect(0, 0, W, 8); c.fillRect(0, H - 8, W, 8);
    c.fillStyle = colour; c.fillRect(W / 3 + 20, 28, W / 3 - 40, 64); c.fillStyle = '#fff'; c.font = FONT(900, 34); c.textAlign = 'center'; c.fillText(title, W / 2, 72);
    for (let p = 0; p < 3; p++) { const x0 = p * W / 3 + 22, ww = W / 3 - 44;
      for (let i = 0; i < 3; i++) { const y = 120 + i * 82; c.fillStyle = ['#8fc8e8', '#f0b429', '#8fb36b', '#e8703a'][(i + p + seed) % 4]; if ((i + p + seed) % 2) c.fillRect(x0, y, ww * 0.42, 66); else { c.beginPath(); c.arc(x0 + 30, y + 33, 28, 0, 7); c.fill(); }
        c.fillStyle = '#3c4348'; for (let k = 0; k < 4; k++) c.fillRect(x0 + ww * 0.48, y + 8 + k * 15, ww * (0.5 - 0.15 * hash(k + i + p + seed)), 6); } }
    c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 3; for (const x of [W / 3, 2 * W / 3]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  });
  return wrap((m) => {
    const card = std('#f7f4ee', { roughness: 0.9 }), H = 0.9, Wp = 0.6;
    const mk = (u0, x, ry) => { const geo = new THREE.PlaneGeometry(Wp, H); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) / 3); const p = mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }), x, H / 2, 0, m); p.rotation.y = ry; return p; };
    mk(1 / 3, 0, 0);
    const l = mk(0, 0, 0), r = mk(2 / 3, 0, 0);
    l.position.set(-Wp / 2 - Math.cos(0.55) * Wp / 2, H / 2, Math.sin(0.55) * Wp / 2); l.rotation.y = 0.55;
    r.position.set(Wp / 2 + Math.cos(0.55) * Wp / 2, H / 2, Math.sin(0.55) * Wp / 2); r.rotation.y = -0.55;
    void card;
  });
}
export function tentCard(text = 'VOLCANO') {
  const t = canvasTex(512, 192, (c, W, H) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); c.strokeStyle = '#d4483b'; c.lineWidth = 10; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = '#1d3557'; c.font = FONT(900, 104); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 6); });
  return wrap((m) => { const w = 0.42, h = 0.16, a = 0.38;
    for (const s of [1, -1]) { const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }), 0, Math.cos(a) * h / 2, s * Math.sin(a) * h / 2, m); p.rotation.x = -s * a; if (s < 0) p.rotation.y = Math.PI; } });
}
export function rosette() {
  const t = canvasTex(256, 256, (c, W) => { c.fillStyle = '#f0b429'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(128, 128, 84, 0, 7); c.fill(); c.fillStyle = '#1d3557'; c.font = FONT(900, 92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1st', 128, 134); });
  return wrap((m) => {
    const blue = std('#2a62c9', { roughness: 0.5, side: THREE.DoubleSide });
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, p = mesh(new THREE.PlaneGeometry(0.03, 0.05), blue, Math.cos(a) * 0.055, Math.sin(a) * 0.055, -0.002, m); p.rotation.z = a - Math.PI / 2; }
    mesh(new THREE.CircleGeometry(0.06, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.2 }), 0, 0, 0.002, m);
    for (const s of [-1, 1]) { const tl = mesh(new THREE.PlaneGeometry(0.035, 0.14), blue, s * 0.022, -0.1, -0.004, m); tl.rotation.z = s * 0.18; }
  });
}
export function clipboard() {
  const t = canvasTex(256, 340, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = '#1d3557'; c.font = FONT(800, 28); c.fillText('SCORES', 24, 50); c.fillStyle = '#8a9299'; for (let i = 0; i < 8; i++) { c.fillRect(24, 80 + i * 30, W - 60, 3); } c.fillStyle = '#d4483b'; c.font = FONT(900, 30); c.fillText('10/10', 150, 112); });
  return wrap((m) => { rbox(0.23, 0.32, 0.008, 0.01, std('#a87c4a', { roughness: 0.6 }), 0, 0, 0, m); mesh(new THREE.PlaneGeometry(0.2, 0.27), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, -0.015, 0.005, m); rbox(0.09, 0.03, 0.02, 0.005, CHR(), 0, 0.15, 0.008, m); });
}
export function nameplate(text = 'PRINCIPAL') {
  const t = canvasTex(512, 128, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6d98a'); g.addColorStop(0.5, '#c99a3c'); g.addColorStop(1, '#8c6620'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#231a0c'; c.font = FONT(900, 74); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 4); });
  return wrap((m) => { const wood = std('#3a2416', { roughness: 0.4 }); const a = 0.5;
    box(0.36, 0.02, 0.07, wood, 0, 0.01, 0, m);
    const p = mesh(new THREE.BoxGeometry(0.34, 0.085, 0.01), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.6 }), wood], 0, 0.055, 0, m); p.rotation.x = -a * 0.4; });
}
// a tear-off day calendar on the wall: TUESDAY on top, WEDNESDAY under it; userData.page (pivot at the top edge)
export function dayCalendar() {
  const page = (day, num, col) => canvasTex(256, 320, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = col; c.fillRect(0, 0, W, 78); c.fillStyle = '#fff'; c.font = FONT(900, 44); c.textAlign = 'center'; c.fillText(day, W / 2, 56); c.fillStyle = '#22262a'; c.font = FONT(900, 170); c.fillText(num, W / 2, 255); c.fillStyle = '#8a9299'; c.font = FONT(700, 26); c.fillText('NOVEMBER', W / 2, 300); });
  return wrap((m, g) => {
    rbox(0.34, 0.46, 0.015, 0.008, std('#a87c4a', { roughness: 0.5 }), 0, 0, 0, m);
    rbox(0.3, 0.035, 0.03, 0.006, std('#22262a', { roughness: 0.4 }), 0, 0.2, 0.015, m);
    mesh(new THREE.PlaneGeometry(0.28, 0.35), new THREE.MeshStandardMaterial({ map: page('WEDNESDAY', '26', '#2f6f9e'), roughness: 0.9 }), 0, 0.0, 0.012, m);
    const piv = new THREE.Group(); piv.position.set(0, 0.175, 0.016); m.add(piv);
    const p = mesh(new THREE.PlaneGeometry(0.28, 0.35, 6, 6), new THREE.MeshStandardMaterial({ map: page('TUESDAY', '25', '#d4483b'), roughness: 0.9, side: THREE.DoubleSide }), 0, -0.175, 0, piv);
    g.userData.page = piv; g.userData.pageMesh = p;
  });
}
// the PA speaker box: a wooden cabinet with a round cloth grille; userData.cone shakes
export function paSpeaker() {
  return wrap((m, g) => {
    rbox(0.34, 0.34, 0.12, 0.012, std('#7e5230', { roughness: 0.45 }), 0, 0, 0.06, m);
    const cloth = canvasTex(128, 128, (c, W) => { c.fillStyle = '#3c4348'; c.fillRect(0, 0, W, W); c.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < W; i += 4) { c.fillRect(i, 0, 1, W); c.fillRect(0, i, W, 1); } });
    const cone = new THREE.Group(); cone.position.z = 0.121; m.add(cone);
    mesh(new THREE.CircleGeometry(0.13, 40), new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.95 }), 0, 0, 0, cone);
    const ring = mesh(new THREE.TorusGeometry(0.13, 0.008, 8, 40), CHR(), 0, 0, 0.002, cone);
    void ring; g.userData.cone = cone;
  });
}
// a cardboard letter banner on a string; userData.letters [{o, base}] (local metres)
export function letterBanner(text = 'WELCOME BACK', w = 3.2) {
  const cols = ['#d4483b', '#f0b429', '#2f6f9e', '#8fb36b', '#e8703a', '#6b4a6b'];
  return wrap((m, g) => {
    const str = mesh(new THREE.CylinderGeometry(0.003, 0.003, w, 6), std('#e7eaec', { roughness: 0.9 }), 0, 0, 0, m); str.rotation.z = Math.PI / 2;
    const L = []; const n = text.length; [...text].forEach((ch, i) => { if (ch === ' ') return;
      const t = canvasTex(128, 160, (c, W, H) => { c.fillStyle = cols[i % 6]; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H * 0.82); c.lineTo(W / 2, H); c.lineTo(0, H * 0.82); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.font = FONT(900, 96); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, W / 2, H * 0.42); });
      const x = (i - (n - 1) / 2) * w / n, sag = -0.06 * (1 - Math.pow((i - (n - 1) / 2) / (n / 2), 2));
      const o = mesh(new THREE.PlaneGeometry(0.2, 0.25), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }), x, sag - 0.125, 0.004, m);
      L.push({ o, base: o.position.clone() }); });
    g.userData.letters = L;
  });
}
// chalk writing for the teaching board (w x h metres)
export function chalk(text, w = 2.2, h = 0.8, px = 160) {
  const t = canvasTex(1024, Math.round(1024 * h / w), (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(245,245,240,0.92)'; c.font = FONT(800, px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(0,0,0,${0.3 * hash(i)})`; c.fillRect(hash(i * 1.1) * W, hash(i * 2.3) * H, 2, 2); } });
  return wrap((m) => { mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false }), 0, 0, 0, m); });
}

// ---------------------------------------------------------------- the window view: sky + trees + the far wing of the school
// (an emissive plane outside the window); userData.set(k) 0 day .. 1 night (the day skip)
export function windowView(w = 6, h = 3.4, kind = 'trees') {
  const day = canvasTex(1024, 600, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fa2e0'); g.addColorStop(0.7, '#cfe6f6'); g.addColorStop(1, '#e8f2f6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 6; i++) { const x = hash(i) * W, y = 60 + hash(i + 3) * 160; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + k * 26, y + Math.sin(k) * 8, 26 + 10 * hash(i + k), 0, 7); c.fill(); } }
    if (kind === 'trees') { c.fillStyle = '#c9b48c'; c.fillRect(W * 0.55, H * 0.42, W * 0.5, H * 0.4); c.fillStyle = '#8fc8e8'; for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) c.fillRect(W * 0.57 + k * 50, H * 0.46 + r * 70, 34, 44);
      for (let i = 0; i < 14; i++) { const x = hash(i * 2.1) * W, y = H * (0.62 + 0.1 * hash(i)), r = 50 + 50 * hash(i * 3.3); c.fillStyle = ['#3f6f36', '#4e7a3a', '#6e8c5a'][i % 3]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.fillStyle = '#6e8c5a'; c.fillRect(0, H * 0.82, W, H * 0.18); }
  });
  const mat = new THREE.MeshBasicMaterial({ map: day, toneMapped: true, fog: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), mat);
  p.userData.set = (k) => { const c = new THREE.Color('#ffffff').lerp(new THREE.Color('#1a2448'), k); mat.color.copy(c); };
  return p;
}

// ---------------------------------------------------------------- the gym's court floor (maple planks with court lines)
export function courtFloor(w = 20, d = 14) {
  const t = canvasTex(2048, Math.round(2048 * d / w), (c, W, H) => {
    for (let y = 0; y < H; y += 14) for (let x = -((y / 14) % 4) * 60; x < W; x += 240) { const k = hash(x * 0.13 + y * 0.71); c.fillStyle = `rgb(${200 + 25 * k | 0},${150 + 22 * k | 0},${92 + 18 * k | 0})`; c.fillRect(x, y, 238, 13); }
    c.fillStyle = 'rgba(80,50,20,0.25)'; for (let y = 0; y < H; y += 14) c.fillRect(0, y + 13, W, 1);
    c.strokeStyle = '#f7f4ee'; c.lineWidth = 8; c.strokeRect(60, 60, W - 120, H - 120); c.beginPath(); c.moveTo(W / 2, 60); c.lineTo(W / 2, H - 60); c.stroke();
    c.beginPath(); c.arc(W / 2, H / 2, 150, 0, 7); c.stroke(); c.strokeStyle = '#d4483b'; for (const x of [60, W - 60]) { c.beginPath(); c.arc(x, H / 2, 380, x < W / 2 ? -1.57 : 1.57, x < W / 2 ? 1.57 : 4.71); c.stroke(); }
    c.fillStyle = 'rgba(29,53,87,0.85)'; c.beginPath(); c.arc(W / 2, H / 2, 70, 0, 7); c.fill();
  });
  t.anisotropy = 16;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, metalness: 0, envMapIntensity: 0.6 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), m); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; return p;
}

// ---------------------------------------------------------------- necktie + shirt front (the principal's suit)
export function tie() {
  return wrap((m) => {
    const red = std('#b8242c', { roughness: 0.45 }), shirt = std('#f4f4f0', { roughness: 0.6 });
    const sh = new THREE.Shape(); sh.moveTo(-0.07, 0.02); sh.lineTo(0.07, 0.02); sh.lineTo(0, -0.22); sh.closePath();
    mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }), shirt, 0, 0, -0.004, m);
    const tsh = new THREE.Shape(); tsh.moveTo(-0.018, 0); tsh.lineTo(0.018, 0); tsh.lineTo(0.03, -0.2); tsh.lineTo(0, -0.235); tsh.lineTo(-0.03, -0.2); tsh.closePath();
    mesh(new THREE.ExtrudeGeometry(tsh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }), red, 0, 0.0, 0.004, m);
    rbox(0.035, 0.03, 0.02, 0.006, red, 0, 0.005, 0.008, m);
  });
}

// ---------------------------------------------------------------- the eruption: a lava column out of a glowing floor crack,
// blobs of lava thrown up and falling back (instanced, emissive HDR), embers, dark smoke. Pure in t. update(t, a, base, cam)
export function eruption() {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const crack = new THREE.Mesh(K.createPolarRingGeometry(0.0, 1.0, 64, 4, 0.25), new THREE.MeshBasicMaterial({ color: hdr('#ff7a1a', 2.4), map: tx.noise, transparent: true, toneMapped: false, depthWrite: false }));
  g.add(crack);
  const lavaTex = tx.noise.clone(); lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping; lavaTex.repeat.set(2, 3); lavaTex.needsUpdate = true;
  const colM = new THREE.MeshBasicMaterial({ color: hdr('#ff6a18', 2.6), map: lavaTex, toneMapped: false, transparent: true, opacity: 0.97 });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.5, 1, 28, 10, true), colM); g.add(col);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.25, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: hdr('#ffd27a', 3.2), toneMapped: false })); col.add(core); core.scale.set(1, 1.02, 1);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr('#ff7a2a', 1.4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); g.add(glow);
  const N = 70, blobGeo = new THREE.IcosahedronGeometry(1, 1), blobM = new THREE.MeshBasicMaterial({ color: hdr('#ff7a1e', 2.4), toneMapped: false });
  const blobs = new THREE.InstancedMesh(blobGeo, blobM, N); blobs.frustumCulled = false; g.add(blobs);
  const emb = Array.from({ length: 70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr('#ff9a3a', 3.0), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); g.add(s); return s; });
  const smoke = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx.smokePuff, color: '#4a3c38', depthWrite: false, transparent: true, fog: false })); g.add(s); return s; });
  const light = new THREE.PointLight('#ff7a2a', 0, 9 * S, 1.6); g.add(light);
  g.traverse((o) => { o.userData.noAO = true; if (o.isMesh) o.castShadow = false; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  g.update = (t, a, base, H = 2.6) => {
    const r = t - a; g.visible = r > -0.3; if (!g.visible) return; g.position.copy(base);
    // 1 anticipation: the crack glows and widens; 2 climax at a: the column shoots up; 3 payload: blobs arc out; 4 aftermath: smoke
    const ant = K.remap(r, -0.3, 0), up = K.easeOutExpo(K.remap(r, 0, 0.35));
    crack.scale.setScalar((0.25 + 0.6 * ant + 0.5 * up) * S); crack.material.opacity = 0.4 + 0.6 * ant; crack.position.y = 0.01 * S;
    col.visible = r > 0; const hh = H * up * (1 + 0.06 * Math.sin(t * 23)); col.scale.set(S * (1 + 0.1 * Math.sin(t * 31)), Math.max(0.01, hh * S), S * (1 + 0.1 * Math.cos(t * 29))); col.position.y = hh * S / 2;
    lavaTex.offset.set(0.13 * Math.sin(t * 3), -t * 2.2); glow.visible = r > 0; glow.position.y = hh * S * 0.55; glow.scale.setScalar((1.2 + 1.6 * up) * S); glow.material.opacity = 0.75 * up;
    for (let i = 0; i < N; i++) {
      const born = a + 0.05 + hash(i * 1.3) * 1.3, age = t - born;
      if (age < 0 || age > 1.6) { m4.makeScale(0, 0, 0); blobs.setMatrixAt(i, m4); continue; }
      const ang = hash(i * 2.1) * 6.283, sp = (0.6 + 1.6 * hash(i * 3.7)) * S, vy = (4.5 + 3.5 * hash(i * 5.9)) * S;
      let y = H * 0.7 * S + vy * age - 0.5 * 9.8 * S * age * age; const x = Math.cos(ang) * sp * age, z = Math.sin(ang) * sp * age * 0.6;
      const sz = (0.03 + 0.06 * hash(i * 7.3)) * S * (y < 0 ? 0.6 : 1); if (y < 0.02 * S) y = 0.02 * S;
      q.identity(); m4.compose(v3(x, y, z), q, v3(sz, sz * (y > 0.03 * S ? 1.25 : 0.4), sz)); blobs.setMatrixAt(i, m4);
    }
    blobs.instanceMatrix.needsUpdate = true;
    emb.forEach((s, i) => { const P = 0.9 + hash(i * 2.2) * 0.9, age = (r + hash(i) * P) % P, k = age / P; s.visible = r > 0;
      s.position.set((hash(i * 3.1) - 0.5) * 1.6 * S + Math.sin(t * 2 + i) * 0.3 * S * k, (0.3 + k * (H + 1.2)) * S, (hash(i * 5.7) - 0.5) * 0.8 * S);
      s.scale.setScalar((0.025 + 0.04 * hash(i * 9.1)) * S * (1 - 0.5 * k)); s.material.opacity = Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(t * 17 + i * 3)); });
    smoke.forEach((s, i) => { const k = K.remap(r, 0.1 + hash(i) * 0.5, 2.2); s.visible = k > 0 && k < 1;
      s.position.set((hash(i * 1.9) - 0.5) * 1.4 * S, (H * 0.9 + k * 1.6) * S, (hash(i * 2.9) - 0.5) * 0.6 * S - 0.3 * S); s.scale.setScalar((0.6 + 1.2 * k) * S); s.material.opacity = 0.55 * Math.sin(Math.PI * k); s.material.rotation = hash(i) * 6 + k; });
    light.position.set(0, 1.2 * S, 0.4 * S); light.intensity = (60 + 25 * Math.sin(t * 27)) * K.remap(r, -0.2, 0.15);
  };
  return g;
}

// ---------------------------------------------------------------- the pencil's glint: a star flare and a lens streak at the tip
export function flare() {
  const tx = vfxTex(), g = new THREE.Group(); g.userData.noAO = true;
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx.starGlint, color: hdr('#fff6dc', 3.0), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); g.add(star);
  const streak = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: hdr('#ffe9b8', 2.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); g.add(streak);
  g.update = (t, a, p, size = 0.5) => { const r = t - a, k = K.pulseEnvelope(r, 0, 0.08, 0.35, 0.7); g.visible = k > 0.001; if (!g.visible) return; g.position.copy(p);
    star.scale.setScalar(size * S * k); star.material.rotation = r * 2.4; star.material.opacity = k; streak.scale.set(size * 3.2 * S * k, size * 0.07 * S * k, 1); streak.material.opacity = 0.8 * k; };
  return g;
}
