// ep808 UNH-019 "Your GPS Has Had Enough": props and effects built in code (metres x S, the Polyfork convention).
// The satnav (a canvas screen: the arrow, the distance and a face whose anger follows the narrator), the mermaid's tail, the
// merman's newspaper, the underwater road sign, the 1994 calendar, the cobwebbed casserole, the welcome mat, the arrows and
// the re-entry flames.
import * as THREE from 'three';
import { clamp, lerp, v3 } from './core.js';
import { S, hash, canvasTex } from './toaster769.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
function rbox(w, h, d, r, mat) { const sh = new THREE.Shape(), x = -w / 2, y = -h / 2; sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r * 0.4, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return new THREE.Mesh(g, mat); }

// ---------------------------------------------------------------- the satnav
// draw(st): st = { arrow: 'left'|'right'|'straight'|'uturn'|'exit'|'flag'|'up', dist: '200 m', road: 'Elm Road', anger 0..1, talk 0..1,
//   look: -1..1 (eyes), t }. The screen is 16:10; the face sits right, the instruction left.
export function satnav() {
  const W = 800, H = 500;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.Group();
  const sw = 0.165, sh = sw * H / W;   // the screen, metres
  const body = rbox(sw + 0.02, sh + 0.02, 0.022, 0.008, std('#15171b', { roughness: 0.45, metalness: 0.2 })); body.scale.setScalar(S); g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw * S, sh * S), new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.0, roughness: 0.3 }));
  scr.position.z = 0.0158 * S; g.add(scr);
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(sw * S, sh * S), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0, clearcoat: 1 }));
  glare.position.z = 0.0166 * S; g.add(glare);
  // the mount: an arm to a suction cup behind
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * S, 0.006 * S, 0.09 * S, 10), std('#1d1f24', { roughness: 0.4 })); arm.rotation.x = Math.PI / 2 - 0.5; arm.position.set(0, -0.02 * S, -0.05 * S); g.add(arm);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.035 * S, 0.012 * S, 24), std('#22252b', { roughness: 0.5 })); cup.rotation.x = Math.PI / 2; cup.position.set(0, -0.045 * S, -0.095 * S); g.add(cup);
  g.userData.screen = scr;
  const ARW = { left: -1, right: 1 };
  function arrow(kind, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = '#0b0d10'; c.lineWidth = 10; c.lineJoin = 'round';
    c.beginPath();
    if (kind === 'left' || kind === 'right') { c.scale(ARW[kind] < 0 ? 1 : -1, 1);
      c.moveTo(0, 120); c.lineTo(46, 120); c.lineTo(46, -30); c.quadraticCurveTo(46, -64, 12, -64); c.lineTo(-40, -64); c.lineTo(-40, -104); c.lineTo(-112, -42); c.lineTo(-40, 20); c.lineTo(-40, -20); c.lineTo(0, -20);
    } else if (kind === 'straight' || kind === 'up') { c.moveTo(-24, 120); c.lineTo(24, 120); c.lineTo(24, -20); c.lineTo(70, -20); c.lineTo(0, -110); c.lineTo(-70, -20); c.lineTo(-24, -20);
    } else if (kind === 'uturn') { c.moveTo(40, 120); c.lineTo(84, 120); c.lineTo(84, -10); c.arc(20, -10, 64, 0, Math.PI, true); c.lineTo(-44, 30); c.lineTo(-90, 30); c.lineTo(-22, 110); c.lineTo(46, 30); c.lineTo(0, 30); c.lineTo(0, -10); c.arc(20, -10, 20, Math.PI, 0, false); c.lineTo(40, 120);
    } else if (kind === 'exit') {   // a roundabout: the ring and the second exit highlighted
      c.restore(); c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 26; c.strokeStyle = '#6f7682'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.stroke();
      c.strokeStyle = '#6f7682'; for (const a of [-2.4, -0.75]) { c.beginPath(); c.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); c.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); c.stroke(); }
      c.strokeStyle = col; c.lineWidth = 30; c.beginPath(); c.moveTo(0, 130); c.lineTo(0, 58); c.arc(0, 0, 58, Math.PI / 2, -Math.PI / 2 + 0.05, false); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(-36, -60); c.lineTo(36, -60); c.lineTo(0, -122); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.font = '900 56px Arial'; c.textAlign = 'center'; c.fillText('2', 0, 20); c.restore(); return;
    } else if (kind === 'flag') { c.rect(-8, -100, 16, 220); c.moveTo(8, -100); c.lineTo(100, -60); c.lineTo(8, -20); }
    c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  function face(cx, cy, R, st) {
    const a = clamp(st.anger ?? 0), talk = clamp(st.talk ?? 0), t = st.t ?? 0;
    const col = new THREE.Color('#ffd23a').lerp(new THREE.Color('#ff2a1a'), a);
    const shk = a > 0.75 ? (a - 0.75) * 14 : 0, ox = Math.sin(t * 61) * shk, oy = Math.sin(t * 47 + 1) * shk;
    c.save(); c.translate(cx + ox, cy + oy);
    const gr = c.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R); gr.addColorStop(0, '#' + col.clone().lerp(new THREE.Color('#ffffff'), 0.35).getHexString()); gr.addColorStop(1, '#' + col.getHexString());
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.lineWidth = 8; c.strokeStyle = '#2a1408'; c.stroke();
    if (a > 0.55) { c.strokeStyle = 'rgba(120,0,0,0.75)'; c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * R * 0.55, -R * 0.78); c.lineTo(s * R * 0.42, -R * 0.62); c.lineTo(s * R * 0.62, -R * 0.6); c.stroke(); } }   // a throbbing vein
    // eyes: whites, pupils (look), lids lower with anger
    const ex = R * 0.36, ey = -R * 0.14, er = R * 0.2 * (1 - 0.25 * a);
    for (const s of [-1, 1]) {
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(s * ex, ey, er, er * (1.15 - 0.45 * a), 0, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#2a1408'; c.stroke();
      c.fillStyle = '#111'; c.beginPath(); c.arc(s * ex + (st.look ?? 0) * er * 0.4, ey + er * 0.1, er * (0.45 - 0.12 * a), 0, 7); c.fill();
      // brows: flat when calm, a deep V when angry
      c.strokeStyle = '#2a1408'; c.lineWidth = 12 + 6 * a; c.lineCap = 'round'; c.beginPath();
      c.moveTo(s * (ex + er * 1.1), ey - er * (1.5 - 0.2 * a)); c.lineTo(s * (ex - er * 1.0), ey - er * (1.45 - 1.05 * a)); c.stroke();
    }
    // mouth: a calm line / a shout (open, teeth) with the voice level
    const mw = R * (0.42 + 0.12 * a), my = R * 0.45, op = R * (0.04 + 0.42 * talk * (0.45 + 0.55 * a));
    c.fillStyle = '#3a0a0a'; c.beginPath(); c.ellipse(0, my, mw, Math.max(op, R * 0.03), 0, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#2a1408'; c.stroke();
    if (op > R * 0.12) { c.save(); c.beginPath(); c.ellipse(0, my, mw, op, 0, 0, 7); c.clip(); c.fillStyle = '#ffffff'; c.fillRect(-mw, my - op, mw * 2, op * 0.32); c.fillStyle = '#e2404a'; c.beginPath(); c.ellipse(0, my + op * 0.8, mw * 0.55, op * 0.45, 0, 0, 7); c.fill(); c.restore(); }
    else { c.strokeStyle = '#2a1408'; c.lineWidth = 7; c.beginPath(); c.moveTo(-mw * 0.8, my + (a > 0.3 ? 6 : -4)); c.quadraticCurveTo(0, my + (a > 0.3 ? -8 : 10), mw * 0.8, my + (a > 0.3 ? 6 : -4)); c.stroke(); }
    if (a > 0.85) { c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 3; i++) { const aa = -0.6 + i * 0.6 + Math.sin(t * 9 + i) * 0.1; c.beginPath(); c.ellipse(Math.cos(aa - 1.57) * R * 1.25, Math.sin(aa - 1.57) * R * 1.25, 9, 20, aa, 0, 7); c.fill(); } }   // steam puffs
    c.restore();
  }
  g.draw = (st) => {
    const a = clamp(st.anger ?? 0);
    // the map: a navy night map with roads, tinted red as he loses it
    const bg = new THREE.Color('#14233a').lerp(new THREE.Color('#4a0d10'), a * 0.85);
    c.fillStyle = '#' + bg.getHexString(); c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = 0.5; c.strokeStyle = '#2f4a6e'; c.lineWidth = 16; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-40 + i * 160, H + 20); c.lineTo(80 + i * 140, -20); c.stroke(); } c.restore();
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, 70);
    c.fillStyle = '#e8eef7'; c.font = '700 40px Arial'; c.textAlign = 'left'; c.fillText(st.road || '', 22, 50);
    c.textAlign = 'right'; c.fillText(st.clock || '08:41', W - 22, 50);
    // the instruction (left)
    arrow(st.arrow || 'straight', 205, 260, 1.15, a > 0.5 ? '#ffe14a' : '#ffffff');
    c.fillStyle = '#ffffff'; c.font = '900 64px Arial'; c.textAlign = 'center'; c.fillText(st.dist || '', 205, 455);
    // the face (right)
    face(590, 285, 160, st);
    // the bottom bar: ETA
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(380, H - 52, W - 380, 52); c.fillStyle = '#9fe3a5'; c.font = '700 34px Arial'; c.textAlign = 'right'; c.fillText(st.eta || 'ETA 1994', W - 20, H - 14);
    tex.needsUpdate = true;
  };
  g.draw({ arrow: 'left', dist: '200 m' });
  return shadow(g);
}

// ---------------------------------------------------------------- the mermaid's tail: hips to fluke (local +y up, -y down)
const scaleTex = (col1, col2) => canvasTex(256, 256, (c, w) => { c.fillStyle = col1; c.fillRect(0, 0, w, w);
  for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) { const px = x * 32 + (y % 2) * 16, py = y * 26; const gr = c.createRadialGradient(px, py - 8, 2, px, py, 22); gr.addColorStop(0, col2); gr.addColorStop(1, col1); c.fillStyle = gr; c.beginPath(); c.arc(px, py, 18, 0, Math.PI); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; c.stroke(); } });
export function tail({ len = 1.05, r = 0.17, col = '#1fb8a6', col2 = '#9ff2d8', fin = '#5ee0c8' } = {}) {
  const g = new THREE.Group();
  const tx = scaleTex(col, col2); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 4);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: tx, roughness: 0.35, metalness: 0.15, clearcoat: 0.6, sheen: 0.4, sheenColor: new THREE.Color(col2) });
  const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(v3(0, -u * len, 0.12 * Math.sin(u * 2.6) * len)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 40, 1, 20, false); const P = geo.attributes.position, n = geo.attributes.normal;
  // taper: radius along the curve (index along the tube's length)
  for (let i = 0; i < P.count; i++) { const seg = Math.floor(i / 21) / 40, k = seg < 0.12 ? 1 + 0.15 * (seg / 0.12) : lerp(1.15, 0.22, (seg - 0.12) / 0.88);
    const c0 = curve.getPointAt(Math.min(1, seg)); const d = v3(P.getX(i), P.getY(i), P.getZ(i)).sub(c0); d.multiplyScalar(r * k * (1 + 0.15 * (Math.abs(d.x) > Math.abs(d.z) ? 1 : 0))); P.setXYZ(i, c0.x + d.x, c0.y + d.y, c0.z + d.z); }
  geo.computeVertexNormals(); void n;
  const body = new THREE.Mesh(geo, mat); g.add(body);
  const end = curve.getPointAt(1);
  const fm = new THREE.MeshPhysicalMaterial({ color: fin, roughness: 0.3, transparent: true, opacity: 0.92, side: THREE.DoubleSide, clearcoat: 0.5 });
  for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(s * 0.18, -0.05, s * 0.32, -0.2, s * 0.36, -0.34); sh.bezierCurveTo(s * 0.22, -0.26, s * 0.1, -0.22, 0, -0.12); sh.closePath();
    const f = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), fm); f.position.copy(end); f.rotation.x = -0.2; g.add(f); }
  // a waist band where the tail meets the jacket hem
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.13, 0.025, 10, 32), std('#e9c46a', { metalness: 0.7, roughness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = -0.02; g.add(band);
  g.scale.setScalar(S);
  return shadow(g);
}

// ---------------------------------------------------------------- the newspaper (held open in two hands)
export function newspaper() {
  const tex = canvasTex(1024, 640, (c, w, h) => { c.fillStyle = '#efeadf'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1a'; c.font = '900 76px Georgia'; c.textAlign = 'center'; c.fillText('THE DAILY CATCH', w / 2, 92);
    c.fillRect(30, 110, w - 60, 4); c.font = '700 44px Georgia'; c.fillText('LOCAL CAR SPOTTED IN LAKE', w / 4 + 10, 175); c.fillText('KELP PRICES RISE', w * 0.75, 175);
    for (let col = 0; col < 4; col++) for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(40,40,40,${0.35 + 0.3 * hash(col * 20 + i)})`; c.fillRect(40 + col * 245, 215 + i * 25, 200 * (0.7 + 0.3 * hash(i + col)), 9); }
    c.fillStyle = '#8d8a80'; c.fillRect(530, 215, 200, 150); });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const g = new THREE.Group(); const w = 0.62, h = 0.4;
  const geo = new THREE.PlaneGeometry(w * S, h * S, 12, 4); const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / (w * S / 2); P.setZ(i, -Math.abs(x) * 0.06 * S + 0.015 * S * Math.sin(x * 9)); } geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, m)); return shadow(g);
}

// ---------------------------------------------------------------- the underwater road sign (a blue turn-right sign on a post)
export function roadSign(kind = 'right') {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * S, 0.04 * S, 2.3 * S, 12), std('#8c939c', { metalness: 0.8, roughness: 0.4 })); post.position.y = 1.15 * S; g.add(post);
  const tex = canvasTex(512, 512, (c, w) => { c.fillStyle = '#1d5fbf'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 6, 0, 7); c.fill(); c.lineWidth = 18; c.strokeStyle = '#ffffff'; c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); if (kind === 'right') { c.moveTo(120, 290); c.lineTo(290, 290); c.lineTo(290, 350); c.lineTo(400, 256); c.lineTo(290, 162); c.lineTo(290, 222); c.lineTo(120, 222); } c.closePath(); c.fill(); });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * S, 0.38 * S, 0.02 * S, 40), [std('#c8cdd3', { metalness: 0.7 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), std('#c8cdd3', { metalness: 0.7 })]);
  plate.rotation.x = Math.PI / 2; plate.rotation.y = Math.PI / 2; plate.position.y = 2.25 * S; g.add(plate);
  // algae on the post
  for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.03 * S, (0.3 + 0.3 * hash(i)) * S, 5), std('#3f8a4a', { roughness: 0.9 })); a.position.set((hash(i + 3) - 0.5) * 0.1 * S, (0.4 + 0.25 * i) * S, 0.05 * S); a.rotation.z = (hash(i) - 0.5) * 0.8; g.add(a); }
  return shadow(g);
}

// ---------------------------------------------------------------- the doorstep: the 1994 calendar, the casserole with cobwebs, the welcome mat
export function calendar1994() {
  const tex = canvasTex(512, 720, (c, w, h) => { c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#c33b32'; c.fillRect(0, 0, w, 150);
    c.fillStyle = '#ffffff'; c.font = '900 92px Arial'; c.textAlign = 'center'; c.fillText('JUNE 1994', w / 2, 112);
    c.fillStyle = '#5d7b9c'; c.fillRect(30, 170, w - 60, 230); c.fillStyle = '#f3d27a'; c.beginPath(); c.arc(w * 0.7, 250, 46, 0, 7); c.fill(); c.fillStyle = '#3f6a3a'; c.beginPath(); c.moveTo(30, 400); c.lineTo(200, 260); c.lineTo(330, 400); c.fill();
    c.fillStyle = '#333'; c.font = '700 30px Arial'; for (let r = 0; r < 5; r++) for (let d = 0; d < 7; d++) { const n = r * 7 + d - 2; if (n > 0 && n <= 30) c.fillText(String(n), 60 + d * 66, 455 + r * 58); }
    c.strokeStyle = '#c33b32'; c.lineWidth = 7; c.beginPath(); c.arc(60 + 3 * 66, 444 + 2 * 58, 26, 0, 7); c.stroke(); });
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.59 * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); g.add(p);
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.012 * S, 8, 6), std('#666', { metalness: 0.8 })); nail.position.set(0, 0.31 * S, 0.01 * S); g.add(nail);
  return g;
}
const webTex = canvasTex(512, 512, (c, w) => { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; const cx = w * 0.15, cy = w * 0.15;
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 0.5 + 0.0; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); c.stroke(); }
  for (let r = 30; r < w; r += 34) { c.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 0.5, rr = r * (0.92 + 0.08 * Math.sin(i * 2)); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } });
export function cobweb(s = 0.4) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s * S, s * S), new THREE.MeshBasicMaterial({ map: webTex, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })); m.userData.noAO = true; return m; }
export function casserole() {
  const g = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * S, 0.14 * S, 0.1 * S, 32), std('#d85a2a', { roughness: 0.3, metalness: 0.05 })); dish.position.y = 0.05 * S; g.add(dish);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.172 * S, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), std('#e06a34', { roughness: 0.3 })); lid.position.y = 0.06 * S; g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025 * S, 12, 8), std('#2a2a2a')); knob.position.y = 0.155 * S; g.add(knob);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.03 * S, 0.01 * S, 8, 16, Math.PI), std('#d85a2a', { roughness: 0.3 })); h.position.set(s * 0.18 * S, 0.07 * S, 0); h.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, -Math.PI / 2); g.add(h); }
  // dust and cobwebs over the lid
  const dust = new THREE.Mesh(new THREE.SphereGeometry(0.174 * S, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), new THREE.MeshStandardMaterial({ color: '#c9c3b5', transparent: true, opacity: 0.45, roughness: 1 })); dust.position.y = 0.062 * S; g.add(dust);
  for (let i = 0; i < 3; i++) { const w = cobweb(0.22); w.position.set((i - 1) * 0.1 * S, 0.14 * S, 0.02 * S); w.rotation.set(-0.9 + 0.3 * i, 0.4 * i, 0.2); g.add(w); }
  shadow(g); return g;
}
export function welcomeMat() {
  const tex = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#8a5a2b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${60 + 60 * hash(i)},${40 + 30 * hash(i + 1)},20,0.5)`; c.fillRect(hash(i + 2) * w, hash(i + 3) * h, 2, 6); }
    c.fillStyle = '#2b1a0c'; c.font = '900 84px Arial'; c.textAlign = 'center'; c.fillText('WELCOME', w / 2, h / 2 + 30); c.strokeStyle = '#2b1a0c'; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.1 * S, 0.03 * S, 0.7 * S), [std('#6b4422'), std('#6b4422'), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }), std('#6b4422'), std('#6b4422'), std('#6b4422')]);
  m.position.y = 0.015 * S; m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- an arrow (stuck in the roof)
export function arrowStick(len = 0.75) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, len * S, 6), std('#b58a55', { roughness: 0.8 })); shaft.position.y = len / 2 * S; g.add(shaft);
  const fm = std('#f2efe6', { side: THREE.DoubleSide, roughness: 0.9 });
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.04 * S, 0.12 * S), fm); f.position.y = (len - 0.08) * S; f.rotation.y = i * Math.PI / 3; f.position.x = 0; g.add(f); }
  return shadow(g);
}

// ---------------------------------------------------------------- re-entry flames: an additive teardrop shell round the car's nose
export function flameShell() {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 }, uK: { value: 1 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uT, uK;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float along = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0); float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float n = vn(vec2(atan(vP.x, vP.z) * 4.0, vP.y * 5.0 - uT * 14.0)) * 0.65 + vn(vec2(atan(vP.x, vP.z) * 9.0, vP.y * 11.0 - uT * 23.0)) * 0.35;
        float a = uK * (0.35 + rim) * smoothstep(0.0, 0.25, along) * (1.0 - smoothstep(0.55, 1.0, along) * (1.0 - n)) * n * 1.6;
        vec3 c = mix(vec3(1.0, 0.35, 0.05), vec3(1.0, 0.92, 0.6), clamp(n * 1.3 - along * 0.4, 0.0, 1.0)) * 2.2; gl_FragColor = vec4(c * a, a); }` });
  const geo = new THREE.SphereGeometry(1, 40, 24); const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); const k = y < 0 ? 1 : 1 + y * 2.4; P.setY(i, y < 0 ? y * 0.6 : y * 2.6); P.setX(i, P.getX(i) * (y < 0 ? 1 : 1 / k * 1.6)); P.setZ(i, P.getZ(i) * (y < 0 ? 1 : 1 / k * 1.6)); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.userData.noAO = true; m.renderOrder = 8; m.frustumCulled = false; return m;
}

// ---------------------------------------------------------------- headlight beams under water (additive cones)
export function beam(col = '#e8f6ff', len = 9, r = 1.4) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uCol: { value: new THREE.Color(col) }, uK: { value: 0.35 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uK; void main(){ float along = clamp(-vP.y, 0.0, 1.0); float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5); float a = uK * edge * pow(1.0 - along, 1.6); gl_FragColor = vec4(uCol * a, a); }' });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 1, 1, 24, 1, true).translate(0, -0.5, 0), mat); m.scale.set(r * S, len * S, r * S); m.rotation.x = -Math.PI / 2; m.userData.noAO = true; m.renderOrder = 7;
  const g = new THREE.Group(); g.add(m); return g;
}

// ---------------------------------------------------------------- a soft puff texture sprite cloud (for clouds in the sky set)
export function cloudBank(n = 60, R = 120, seed = 1) {
  const tex = canvasTex(256, 256, (c, w) => { for (let i = 0; i < 14; i++) { const x = w * (0.25 + 0.5 * hash(i + seed)), y = w * (0.35 + 0.35 * hash(i * 3 + seed)), r = w * (0.12 + 0.16 * hash(i * 7 + seed)); const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); } });
  const g = new THREE.Group(); g.userData.noAO = true;
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color().setHSL(0.6, 0.15, 0.9 + 0.1 * hash(i)), transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
    const a = hash(i * 2.1 + seed) * 6.283, r = R * Math.sqrt(hash(i * 3.3 + seed)); s.position.set(Math.cos(a) * r * S, (hash(i * 5.7) - 0.5) * 18 * S, Math.sin(a) * r * S); s.scale.setScalar((18 + 30 * hash(i * 9.1)) * S); g.add(s); }
  return g;
}
export { std };
