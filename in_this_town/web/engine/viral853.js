// Episode 853 ("You Asked an AI to Make You Go Viral", video-farm stories/scripts/COM-001_you_asked_an_ai_to_make_you_go_viral.md):
// the bedroom kit and the AI robot, built in metres inside groups scaled by S (toaster769's wrap()).
//   robot()          the AI: a small hovering orange robot (rounded body, a head with a screen face, antenna, stubby arms, a
//                    thruster glow); .face(mode, t, talk) redraws the screen face; .arms[0|1] pivot groups; .hat (chef's hat);
//                    origin at the bottom of the body, front +z, about 0.33 m tall
//   laptop()         a laptop, base centred on the origin, front edge +z, the lid at the back; .screen.draw(key, fn(c, w, h))
//   wallClock()      an analog clock (face +z); .set(hours)
//   alarmClock()     a bedside digital clock (display +z); .set(text, on)
//   bed()            a single bed along z (head at -z), origin on the floor at its centre; BED.top = the mattress top
//   deskTable()      the kid's desk: top 0.65 (x) by 1.3 (z) at DESKTOP; origin on the floor at its centre
//   pan(), chefHat(), cartridge(label, col), banner(text), crumple(tex), thumbCard(i), poster(tex, w, h), tftvCard(), stamp(text)
//   streetClock()    a town street clock on a post (both faces); .set(hours)
//   cloudPuff()      a small grey rain cloud (spheres)
//   brickleLogo(c, x, y, r) draws the channel logo on a 2D context
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { S, wrap, canvasTex, hash } from './toaster769.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
const rbox = (w, h, d, r, mat, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, parent);
const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const cyl = (r0, r1, h, mat, x, y, z, parent, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, parent);
export const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
export const DESKTOP = 0.82;
export const BED = { L: 2.0, W: 1.0, top: 0.56 };
export const ORANGE = '#f07a32';

// a canvas whose texture redraws only when its key changes
function liveCanvas(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let key = null;
  return { tex, c, w, h, draw(k, fn) { if (k === key) return; key = k; c.save(); fn(c, w, h); c.restore(); tex.needsUpdate = true; } };
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
export { rr, liveCanvas };

// ---------------------------------------------------------------- the AI robot
export function robot() {
  const fc = liveCanvas(256, 176);
  let arms = [], hat, faceM, thr;
  const g = wrap((m) => {
    const body = std(ORANGE, { roughness: 0.35 }), dark = std('#2a2c33', { roughness: 0.45 }), white = std('#f4efe6', { roughness: 0.5 });
    rbox(0.17, 0.13, 0.14, 0.04, body, 0, 0.065, 0, m);
    rbox(0.1, 0.05, 0.012, 0.01, white, 0, 0.07, 0.071, m);                 // a chest plate
    cyl(0.025, 0.025, 0.02, dark, 0, 0.14, 0, m, 16);                         // the neck
    rbox(0.21, 0.155, 0.16, 0.045, body, 0, 0.225, 0, m);                     // the head
    faceM = new THREE.MeshBasicMaterial({ map: fc.tex, toneMapped: false });
    const fp = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.115, 0.01, 2, 0.02), faceM); fp.position.set(0, 0.225, 0.077); m.add(fp);
    cyl(0.006, 0.006, 0.06, dark, 0, 0.33, 0, m, 8);
    const bulb = mesh(new THREE.SphereGeometry(0.016, 14, 10), std('#7ff3ff', { emissive: '#5fe8ff', emissiveIntensity: 2.2 }), 0, 0.365, 0, m); bulb.castShadow = false;
    for (const sx of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16), dark, sx * 0.108, 0.225, 0, m).rotation.z = Math.PI / 2; }   // ear bolts
    arms = [-1, 1].map((sx) => { const a = new THREE.Group(); a.position.set(sx * 0.098, 0.1, 0); m.add(a);
      const up = mesh(new THREE.CapsuleGeometry(0.018, 0.05, 4, 10), body, 0, -0.035, 0, a); void up;
      mesh(new THREE.SphereGeometry(0.024, 14, 10), dark, 0, -0.08, 0, a); return a; });
    thr = mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.02, 18), std('#7ff3ff', { emissive: '#5fe8ff', emissiveIntensity: 2.5 }), 0, -0.008, 0, m); thr.castShadow = false;
    hat = new THREE.Group(); hat.position.set(0, 0.3, 0); m.add(hat);
    cyl(0.07, 0.07, 0.05, white, 0, 0.025, 0, hat, 24);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(new THREE.SphereGeometry(0.042, 14, 10), white, Math.cos(a) * 0.045, 0.075, Math.sin(a) * 0.045, hat); }
    mesh(new THREE.SphereGeometry(0.05, 14, 10), white, 0, 0.09, 0, hat);
    hat.visible = false;
  });
  g.arms = arms; g.hat = hat; g.thruster = thr;
  // the face: modes happy, talk, droop, serious, proud, wink, shock, love, sleep
  g.face = (mode, t = 0, talk = 0) => {
    const blink = (t % 3.1) < 0.1 && mode !== 'sleep' && mode !== 'wink';
    const open = talk > 0 ? Math.round(Math.abs(Math.sin(t * 17)) * 3) : -1;
    fc.draw(`${mode}|${blink}|${open}`, (c, w, h) => {
      c.fillStyle = '#0c1420'; c.fillRect(0, 0, w, h);
      const col = mode === 'serious' ? '#ff9a3a' : mode === 'love' ? '#ff6ac8' : '#5ff0ff';
      c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 14;
      const ey = 70, ex = [80, 176];
      for (const [i, x] of ex.entries()) {
        if (blink || mode === 'sleep' || (mode === 'wink' && i === 1)) { c.lineWidth = 9; c.beginPath(); c.moveTo(x - 20, ey + 4); c.quadraticCurveTo(x, ey + 16, x + 20, ey + 4); c.stroke(); continue; }
        if (mode === 'serious') { rr(c, x - 24, ey - 6, 48, 18, 6); c.fill(); c.fillStyle = '#0c1420'; c.beginPath(); c.moveTo(x - 30, ey - 14); c.lineTo(x + 30, ey - 14); c.lineTo(x + (i ? -30 : 30), ey + 2); c.closePath(); c.fill(); c.fillStyle = col; continue; }
        if (mode === 'droop') { rr(c, x - 18, ey - 8, 36, 30, 12); c.fill(); c.fillStyle = '#0c1420'; c.beginPath(); c.moveTo(x - 26, ey - 16); c.lineTo(x + 26, ey - 16); c.lineTo(x + (i ? 26 : -26), ey + 6); c.closePath(); c.fill(); c.fillStyle = col; continue; }
        if (mode === 'love') { c.beginPath(); c.moveTo(x, ey + 22); c.bezierCurveTo(x - 34, ey - 2, x - 18, ey - 30, x, ey - 10); c.bezierCurveTo(x + 18, ey - 30, x + 34, ey - 2, x, ey + 22); c.fill(); continue; }
        const big = mode === 'shock' ? 1.35 : 1; rr(c, x - 18 * big, ey - 26 * big, 36 * big, 50 * big, 16 * big); c.fill();
      }
      c.lineWidth = 9; const my = 128;
      if (open >= 0) { c.beginPath(); c.ellipse(128, my, 18 + open * 3, 5 + open * 7, 0, 0, Math.PI * 2); c.fill(); }
      else if (mode === 'droop') { c.beginPath(); c.moveTo(100, my + 12); c.quadraticCurveTo(128, my - 8, 156, my + 12); c.stroke(); }
      else if (mode === 'serious') { c.beginPath(); c.moveTo(104, my + 4); c.lineTo(152, my + 4); c.stroke(); }
      else if (mode === 'shock') { c.beginPath(); c.ellipse(128, my + 4, 14, 18, 0, 0, Math.PI * 2); c.fill(); }
      else if (mode === 'sleep') { c.beginPath(); c.ellipse(128, my + 2, 10, 6, 0, 0, Math.PI * 2); c.fill(); }
      else { c.beginPath(); c.moveTo(96, my - 6); c.quadraticCurveTo(128, my + (mode === 'proud' ? 30 : 22), 160, my - 6); c.stroke(); }
    });
  };
  g.face('happy');
  return g;
}

// ---------------------------------------------------------------- the laptop
export function laptop() {
  const sc = liveCanvas(800, 500);
  let lid, scrM;
  const g = wrap((m) => {
    const shell = std('#c9ccd2', { roughness: 0.32, metalness: 0.6 }), keys = std('#1d1f24', { roughness: 0.6 });
    box(0.34, 0.016, 0.235, shell, 0, 0.008, 0, m);
    box(0.3, 0.002, 0.11, keys, 0, 0.0165, -0.025, m);
    box(0.1, 0.001, 0.06, std('#b5b8be', { roughness: 0.4, metalness: 0.5 }), 0, 0.0165, 0.075, m);
    lid = new THREE.Group(); lid.position.set(0, 0.016, -0.115); lid.rotation.x = -0.32; m.add(lid);   // ~108 degrees open
    box(0.34, 0.225, 0.008, shell, 0, 0.1125, -0.004, lid);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.315, 0.197), new THREE.MeshBasicMaterial({ map: sc.tex, toneMapped: false }));
    scr.position.set(0, 0.115, 0.0005); lid.add(scr); scrM = scr;
  });
  g.screen = sc; g.lid = lid; g.userData.scr = scrM;
  return g;
}

// ---------------------------------------------------------------- clocks
export function wallClock() {
  let hh, mm;
  const g = wrap((m) => {
    const face = canvasTex(256, 256, (c, w) => { c.fillStyle = '#fbf3e2'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.fillStyle = '#2a2420'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(800, 30);
      for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(String(i), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); } void w; });
    cyl(0.17, 0.17, 0.035, std('#c0392b', { roughness: 0.4 }), 0, 0, 0, m, 36).rotation.x = Math.PI / 2;
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.15, 40), std('#ffffff', { map: face, roughness: 0.6 })); f.position.z = 0.019; m.add(f);
    const hm = std('#1e1a18', { roughness: 0.5 });
    hh = new THREE.Group(); hh.position.z = 0.022; m.add(hh); box(0.012, 0.075, 0.004, hm, 0, 0.032, 0, hh);
    mm = new THREE.Group(); mm.position.z = 0.026; m.add(mm); box(0.008, 0.115, 0.004, hm, 0, 0.05, 0, mm);
    mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 12), hm, 0, 0, 0.029, m).rotation.x = Math.PI / 2;
  });
  g.set = (h) => { hh.rotation.z = -(h % 12) / 12 * Math.PI * 2; mm.rotation.z = -(h % 1) * Math.PI * 2; };
  return g;
}
export function alarmClock() {
  const sc = liveCanvas(256, 128);
  const g = wrap((m) => {
    rbox(0.17, 0.09, 0.07, 0.015, std('#2f7be0', { roughness: 0.4 }), 0, 0.045, 0, m);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.06), new THREE.MeshBasicMaterial({ map: sc.tex, toneMapped: false })); d.position.set(0, 0.047, 0.0355); m.add(d);
    for (const sx of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(0.028, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#d8dbe0', { metalness: 0.8, roughness: 0.25 }), sx * 0.05, 0.088, 0, m); b.rotation.z = -sx * 0.4; }
  });
  g.set = (txt, on = true) => sc.draw(txt + on, (c, w, h) => { c.fillStyle = '#120806'; c.fillRect(0, 0, w, h); c.fillStyle = on ? '#ff3a2a' : '#5a1a14'; c.shadowColor = '#ff3a2a'; c.shadowBlur = on ? 14 : 0;
    c.font = FONT(900, 88); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 4); });
  g.set('4:00');
  return g;
}
export function streetClock() {
  const hs = [], ms = [];
  const g = wrap((m) => {
    const iron = std('#26313a', { roughness: 0.45, metalness: 0.6 });
    cyl(0.06, 0.08, 3.2, iron, 0, 1.6, 0, m, 16); cyl(0.14, 0.16, 0.25, iron, 0, 0.12, 0, m, 16);
    const face = canvasTex(256, 256, (c) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.fillStyle = '#1e2430'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(800, 32);
      for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(String(i), 128 + Math.sin(a) * 94, 128 - Math.cos(a) * 94); } });
    const hm = std('#141820', { roughness: 0.5 });
    const head = cyl(0.42, 0.42, 0.16, iron, 0, 3.45, 0, m, 36); head.rotation.x = Math.PI / 2;
    for (const sz of [1, -1]) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.37, 40), std('#ffffff', { map: face, roughness: 0.6, emissive: '#fff2d0', emissiveIntensity: 0.25, emissiveMap: face })); f.position.set(0, 3.45, sz * 0.085); if (sz < 0) f.rotation.y = Math.PI; m.add(f);
      const h = new THREE.Group(); h.position.set(0, 3.45, sz * 0.09); if (sz < 0) h.rotation.y = Math.PI; m.add(h); const hh = new THREE.Group(); h.add(hh); box(0.03, 0.2, 0.01, hm, 0, 0.09, 0, hh); hs.push(hh);
      const mm = new THREE.Group(); h.add(mm); mm.position.z = 0.008; box(0.02, 0.3, 0.01, hm, 0, 0.14, 0, mm); ms.push(mm);
    }
  });
  g.set = (h) => { hs.forEach((x) => { x.rotation.z = -(h % 12) / 12 * Math.PI * 2; }); ms.forEach((x) => { x.rotation.z = -(h % 1) * Math.PI * 2; }); };
  return g;
}

// ---------------------------------------------------------------- furniture
export function bed() {
  return wrap((m) => {
    const wood = std('#8a5a36', { roughness: 0.6 }), sheet = std('#f2ead8', { roughness: 0.85 }), blanket = std('#3f6fc4', { roughness: 0.9 });
    const L = BED.L, W = BED.W;
    box(W, 0.22, L, wood, 0, 0.19, 0, m);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.07, 0.08, 0.07, wood, sx * (W / 2 - 0.05), 0.04, sz * (L / 2 - 0.05), m);
    box(W + 0.04, 0.95, 0.06, wood, 0, 0.475, -L / 2 - 0.02, m);           // the headboard
    box(W + 0.04, 0.5, 0.06, wood, 0, 0.25, L / 2 + 0.02, m);             // the footboard
    rbox(W - 0.04, 0.26, L - 0.04, 0.05, sheet, 0, 0.3 + 0.13, 0, m);      // the mattress: top at 0.56
    rbox(0.6, 0.12, 0.34, 0.05, std('#fffaf2', { roughness: 0.9 }), 0, BED.top + 0.06, -L / 2 + 0.25, m);   // the pillow
  });
}
// the blanket: a soft slab over the bed's foot two thirds (separate, so it can be lifted or thrown back)
export function blanket() { return wrap((m) => { rbox(BED.W + 0.04, 0.07, 1.35, 0.03, std('#3f6fc4', { roughness: 0.9 }), 0, 0.035, 0, m); rbox(BED.W + 0.05, 0.015, 0.25, 0.006, std('#f2ead8', { roughness: 0.85 }), 0, 0.072, -0.55, m); }); }
export function deskTable() {
  return wrap((m) => {
    const top = std('#c99a68', { roughness: 0.5 }), leg = std('#3a3d44', { roughness: 0.4, metalness: 0.5 });
    box(0.65, 0.035, 1.3, top, 0, DESKTOP - 0.0175, 0, m);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, DESKTOP - 0.035, 0.04, leg, sx * 0.28, (DESKTOP - 0.035) / 2, sz * 0.6, m);
    box(0.5, 0.15, 0.4, std('#e8e0d2', { roughness: 0.6 }), 0.05, DESKTOP - 0.11, -0.42, m);   // a drawer unit under the top (back end)
  });
}
export function nightstand() { return wrap((m) => { const w = std('#9a6a42', { roughness: 0.6 }); box(0.42, 0.5, 0.38, w, 0, 0.25, 0, m); box(0.36, 0.005, 0.005, std('#2a1a10'), 0, 0.33, 0.191, m); }); }
export function rug() { const t = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#c8553d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2c14e'; c.lineWidth = 18; c.strokeRect(24, 24, w - 48, h - 48); c.fillStyle = '#2d6a8a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(80 + i * 88, h / 2, 26, 0, 7); c.fill(); } });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.0 * S, 1.3 * S), std('#ffffff', { map: t, roughness: 0.95 })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; return p; }

// ---------------------------------------------------------------- the gag props
export function pan() { return wrap((m) => { const iron = std('#2b2d31', { roughness: 0.35, metalness: 0.6 }); const p = cyl(0.11, 0.095, 0.03, iron, 0, 0.015, 0, m, 28); void p; cyl(0.1, 0.1, 0.002, std('#3a3c40', { roughness: 0.2, metalness: 0.7 }), 0, 0.031, 0, m, 28); const h = box(0.16, 0.018, 0.026, std('#4a2a1a', { roughness: 0.6 }), 0.19, 0.03, 0, m); h.rotation.z = 0.12; }); }
export function cartridge(label, col) {
  const t = canvasTex(256, 160, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; rr(c, 18, 22, w - 36, h - 60, 10); c.fill(); c.fillStyle = '#16181e'; c.font = FONT(900, 56); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, w / 2, 70); });
  return wrap((m) => { box(0.085, 0.055, 0.014, std(col, { roughness: 0.4 }), 0, 0, 0, m); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.05), std('#ffffff', { map: t, roughness: 0.6 })); f.position.z = 0.0075; m.add(f); const f2 = f.clone(); f2.rotation.y = Math.PI; f2.position.z = -0.0075; m.add(f2); });
}
export function bannerTex(kind) {
  if (kind === 'rules') return canvasTex(768, 256, (c, w, h) => { c.fillStyle = '#d9c8a0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(90,60,30,${0.05 + 0.08 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 3, 3); }
    c.fillStyle = '#6b3f1d'; c.font = 'italic 900 118px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(w / 2, h / 2 + 6); c.rotate(-0.04); c.fillText('Rulesville', 0, 0); c.restore();
    c.strokeStyle = '#6b3f1d'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#3f7a32'; c.font = FONT(700, 30); c.fillText('weird roblox storys', w / 2, h - 34); });
  return null;
}
export function banner(tex, w = 0.56, h = 0.19) {
  return wrap((m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: tex, roughness: 0.85, side: THREE.DoubleSide })); m.add(p);
    for (const sx of [-1, 1]) cyl(0.007, 0.007, h + 0.08, std('#6a4a2a'), sx * (w / 2 + 0.005), 0, 0, m, 8); });
}
export function crumple(tex) {
  const geo = new THREE.IcosahedronGeometry(0.06, 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.75 + 0.45 * hash(i * 7.3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  return wrap((m) => { mesh(geo, std('#ffffff', { map: tex, roughness: 0.9, flatShading: true }), 0, 0, 0, m); });
}
const THUMBS = [['#ffcf3a', 'IN THIS TOWN...'], ['#5ad1ff', 'EVERYONE LIVES ON A PLANET'], ['#ff7ab8', 'RULE #1: NEVER BLINK'], ['#7dff6a', 'IN THIS WORLD...'], ['#ff8a3a', 'THE BUS NEVER STOPS'], ['#b58cff', 'IN THIS SCHOOL...']];
export function thumbCard(i) {
  const [col, txt] = THUMBS[i % THUMBS.length];
  const t = canvasTex(320, 180, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, col); g.addColorStop(1, '#2a3d6a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3b9a3a'; c.fillRect(0, h * 0.72, w, h * 0.28);
    const bx = 60 + 150 * hash(i + 3); c.fillStyle = '#f2c79a'; c.fillRect(bx, 70, 34, 34); c.fillStyle = ['#e33', '#2f7be0', '#ffd23a', '#35c06a'][i % 4]; c.fillRect(bx - 6, 104, 46, 40); c.fillStyle = '#2d3b55'; c.fillRect(bx, 144, 34, 24);
    c.fillStyle = '#ffffff'; c.strokeStyle = '#000'; c.lineWidth = 8; c.font = FONT(900, 28); c.textAlign = 'center'; c.strokeText(txt, w / 2, 40); c.fillText(txt, w / 2, 40);
    c.fillStyle = 'rgba(0,0,0,0.75)'; rr(c, w - 74, h - 34, 64, 26, 6); c.fill(); c.fillStyle = '#fff'; c.font = FONT(800, 18); c.fillText(`${(1 + 9 * hash(i + 9)).toFixed(1)}M`, w - 42, h - 15); });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.16 * S, 0.09 * S), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }));
}
export function poster(tex, w, h) { return wrap((m) => { box(w + 0.03, h + 0.03, 0.012, std('#1c1c20', { roughness: 0.5 }), 0, 0, 0, m); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: tex, roughness: 0.7 })); p.position.z = 0.007; m.add(p); }); }
export function tftvTex() {
  return canvasTex(512, 360, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff4f9a'); g.addColorStop(1, '#4fb8ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.font = FONT(900, 92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#1b1030'; c.lineWidth = 14; c.strokeText('TOY FAN', w / 2, h / 2 - 50); c.fillText('TOY FAN', w / 2, h / 2 - 50);
    c.strokeText('TV', w / 2, h / 2 + 60); c.fillStyle = '#ffe14a'; c.fillText('TV', w / 2, h / 2 + 60); });
}
export function stampTex(txt = 'BANNED') {
  return canvasTex(512, 200, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#ff2a2a'; c.lineWidth = 16; rr(c, 12, 12, w - 24, h - 24, 18); c.stroke(); c.fillStyle = '#ff2a2a'; c.font = FONT(900, 120); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 6);
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,0,0,${0.4 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 6, 3); } });
}
export function zzzTex() { return canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.strokeStyle = '#1b2a4a'; c.lineWidth = 10; c.font = FONT(900, 96); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('Z', w / 2, h / 2); c.fillText('Z', w / 2, h / 2); }); }
export function cloudPuff() { return wrap((m) => { const g = std('#9aa2ae', { roughness: 1 }); for (const [x, y, z, r] of [[0, 0, 0, 0.32], [0.3, -0.04, 0.05, 0.24], [-0.3, -0.05, -0.02, 0.25], [0.12, 0.14, -0.04, 0.22], [-0.14, 0.1, 0.06, 0.2]]) mesh(new THREE.SphereGeometry(r, 18, 12), g, x, y, z, m); }); }

// the channel's logo: a yellow brick with a smile on a blue disc
export function brickleLogo(c, x, y, r, word = true) {
  c.save(); c.fillStyle = '#2f6fe0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = r * 0.07; c.stroke();
  const bw = r * 1.15, bh = r * 0.72; c.fillStyle = '#ffd23a'; rr(c, x - bw / 2, y - bh / 2 + r * 0.12, bw, bh, r * 0.1); c.fill();
  for (const sx of [-0.27, 0.27]) { c.fillStyle = '#ffc21a'; rr(c, x + sx * bw - r * 0.13, y - bh / 2 - r * 0.06, r * 0.26, r * 0.22, r * 0.05); c.fill(); }
  c.fillStyle = '#2a1a10'; for (const sx of [-0.18, 0.18]) { c.beginPath(); c.ellipse(x + sx * bw, y + r * 0.05, r * 0.06, r * 0.1, 0, 0, 7); c.fill(); }
  c.strokeStyle = '#2a1a10'; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + r * 0.12, r * 0.24, 0.25, Math.PI - 0.25); c.stroke();
  if (word) { c.fillStyle = '#ffffff'; c.strokeStyle = '#13204a'; c.lineWidth = r * 0.12; c.font = FONT(900, r * 0.55); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('BRICKLE', x, y + r * 1.35); c.fillText('BRICKLE', x, y + r * 1.35); }
  c.restore();
}
export { std, mesh, box, rbox, cyl, clamp, lerp, v3 };
