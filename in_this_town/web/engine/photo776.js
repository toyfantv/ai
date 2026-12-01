// ep776 UNH-016 "Your School Photo Blinks": props, costumes, sets and VFX built in code (every value a pure function of t).
//   - the photo-day hall: the mottled school-photo backdrop on its stand, the PHOTO DAY banner, the portrait's print;
//   - the pool noodle (an 8-ridged foam extrusion with its bore, cut to any length) and its sliced pieces; the raffle kit
//     (cash tin, ticket roll, a ticket), the whistle on its lanyard, the penguin captain's bicorne, googly eyes with lids;
//   - the samurai's o-yoroi fitted to an avatar's own limbs (laced lamellar do, kusazuri, sode, kote, haidate, suneate);
//   - the worlds: a displaced snow field with sparkle, ice ridges, the aurora curtains, the ghost glow for a ship model,
//     the volcano's lava glow;
//   - VFX: leaves, snowballs in flight, snow bursts, the cloud ring and its shock ring, mist banks, ice fog, smoke plume,
//     the camera flash, the hair gleam.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import * as K from './vfxkit/index.js';
import { S, M, hash, wrap, canvasTex, softTex } from './toaster769.js';
import { vfxTex } from './unh770.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); m.castShadow = true; m.receiveShadow = true; return m; };
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const FONT = (w, px) => `${w} ${px}px ITTInter, Arial, sans-serif`;
const sprite = (map, color, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, depthWrite: false, transparent: true, fog: false, ...o })); s.userData.noAO = true; return s; };

// ---------------------------------------------------------------- the photo-day hall
// the school-photo backdrop: mottled blue canvas, its top on a crossbar between two stands, the lower part sweeping onto the floor
export function photoBackdrop(w = 2.4, h = 2.4) {
  const tex = canvasTex(1024, 1024, (c, W) => {
    const g = c.createRadialGradient(W * 0.5, W * 0.38, 30, W * 0.5, W * 0.45, W * 0.75); g.addColorStop(0, '#7fa6d8'); g.addColorStop(0.55, '#3f6aa8'); g.addColorStop(1, '#1d3462');
    c.fillStyle = g; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 260; i++) { const x = hash(i) * W, y = hash(i + 7) * W, r = 30 + 110 * hash(i + 3), q = c.createRadialGradient(x, y, 0, x, y, r);
      const lt = hash(i + 11) > 0.5; q.addColorStop(0, lt ? 'rgba(200,220,255,0.16)' : 'rgba(10,20,50,0.18)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  return wrap((m) => {
    const steel = std('#2a2d33', { metalness: 0.7, roughness: 0.4 });
    // the cloth: hangs from the crossbar (y = h) to 0.4 m, a quarter-circle sweep (R 0.4 m) onto the floor, 0.9 m out along +z
    const R = 0.4, vert = h - R, arc = Math.PI / 2 * R, flat = 0.9, L = vert + arc + flat, N = 60, geo = new THREE.PlaneGeometry(w, 1, 8, N), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const sP = (0.5 - p.getY(i)) * L; let y, z;
      if (sP < vert) { y = h - sP; z = 0; } else if (sP < vert + arc) { const a = (sP - vert) / R; y = R - R * Math.sin(a); z = R - R * Math.cos(a); } else { y = 0.004; z = R + (sP - vert - arc); }
      p.setY(i, Math.max(0.004, y)); p.setZ(i, z); }
    geo.computeVertexNormals();
    const cloth = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, m);
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.018, 0.018, h + 0.15, 10), steel, s * (w / 2 + 0.08), (h + 0.15) / 2, -0.02, m);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5, l = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8), steel, s * (w / 2 + 0.08) + Math.cos(a) * 0.2, 0.18, -0.02 + Math.sin(a) * 0.2, m); l.rotation.set(Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85); } }
    mesh(new THREE.CylinderGeometry(0.02, 0.02, w + 0.3, 10), steel, 0, h + 0.06, -0.02, m).rotation.z = Math.PI / 2;
    void cloth;
  });
}
export function photoBanner(text = 'PHOTO DAY', w = 3.2) {
  const tex = canvasTex(1024, 256, (c, W, H) => { c.fillStyle = '#f6c945'; c.fillRect(0, 0, W, H); c.fillStyle = '#1d3557'; c.font = FONT(900, 150); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 8);
    c.fillStyle = '#e4572e'; for (let x = 0; x < W; x += 64) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 32, H - 26); c.lineTo(x + 64, H); c.fill(); } });
  return wrap((m) => { mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0, m); });
}

// ---------------------------------------------------------------- the pool noodle
// an 8-ridged foam cross-section (outer radius r, a bore), extruded along y; `len` metres; ends capped with the foam's cut face
const NOODLE_R = 0.034;
function noodleShape(r = NOODLE_R) {
  const s = new THREE.Shape(), n = 64;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = r * (1 + 0.075 * Math.cos(a * 8)); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.36, 0, Math.PI * 2, true); s.holes.push(hole); return s;
}
const foamTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(0,0,0,${0.04 + 0.05 * hash(i)})`; const r = 1 + 2 * hash(i + 3); c.beginPath(); c.arc(hash(i + 1) * w, hash(i + 2) * w, r, 0, 7); c.fill(); } });
export function noodleMat(col = '#ff4fa3') { return new THREE.MeshStandardMaterial({ color: col, roughness: 0.82, bumpMap: foamTex, bumpScale: 0.6 }); }
const _noodleGeo = new Map();
function noodleGeo(len) { const k = Math.round(len * 200) / 200; if (!_noodleGeo.has(k)) { const g = new THREE.ExtrudeGeometry(noodleShape(), { depth: Math.max(0.005, k), bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); _noodleGeo.set(k, g); } return _noodleGeo.get(k); }
// the noodle the lead holds: the grip end at the origin, it runs along +y; set(len) re-cuts it
export function poolNoodle(col = '#ff4fa3') {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
  const m = mesh(noodleGeo(1.5), noodleMat(col), 0, 0, 0, inner);
  g.userData.len = 1.5; g.set = (len) => { if (Math.abs(len - g.userData.len) > 0.004) { m.geometry = noodleGeo(len); g.userData.len = len; } };
  g.tip = () => g.localToWorld(v3(0, g.userData.len * S, 0)); return g;
}
export function noodlePiece(len, col = '#ff4fa3') { const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner); mesh(noodleGeo(len), noodleMat(col), 0, -len / 2, 0, inner); return g; }

// ---------------------------------------------------------------- the raffle kit
export function cashTin() {
  return wrap((m) => { const green = std('#2f6b4f', { metalness: 0.6, roughness: 0.35 }), steel = std('#c9ced6', { metalness: 0.9, roughness: 0.3 });
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.09, 0.22, 3, 0.012), green); b.position.y = 0.045; m.add(b);
    const lid = new THREE.Group(); lid.position.set(0, 0.09, -0.11); m.add(lid); lid.rotation.x = -1.9;
    const l = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.012, 0.22, 2, 0.005), green); l.position.set(0, 0, 0.11); lid.add(l);
    mesh(new THREE.BoxGeometry(0.05, 0.02, 0.01), steel, 0, 0.0, 0.222, lid);
    // the money: notes and coins in the tray
    const note = std('#a9c98a', { roughness: 0.9 }); for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.12, 0.004, 0.06), note, -0.06 + 0.04 * i, 0.085, -0.03 + 0.01 * i, m).rotation.y = 0.15 * i;
    const gold = std('#e2b84a', { metalness: 1, roughness: 0.3 }); for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 18), gold, 0.06 + 0.03 * hash(i), 0.087, 0.03 + 0.05 * hash(i + 3), m);
  });
}
const ticketTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ff9fb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a1d3a'; c.lineWidth = 4; c.setLineDash([8, 6]); c.strokeRect(8, 8, w - 16, h - 16);
  c.fillStyle = '#7a1d3a'; c.font = FONT(900, 34); c.textAlign = 'center'; c.fillText('ADMIT ONE', w / 2, 58); c.font = FONT(700, 30); c.fillText('No 0042', w / 2, 98); });
export function ticketRoll() {
  return wrap((m) => { const paper = new THREE.MeshStandardMaterial({ color: '#ff9fb8', roughness: 0.85 });
    const r = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 32), paper, 0, 0.075, 0, m); r.rotation.x = Math.PI / 2;
    const core = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.072, 16), std('#b8925a'), 0, 0.075, 0, m); core.rotation.x = Math.PI / 2;
    // the strip coming off the roll, a few tickets long, curling down to the table
    const g = new THREE.PlaneGeometry(0.07, 0.36, 1, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.18, a = y / 0.36 * 1.5; p.setXYZ(i, p.getX(i), 0.15 - Math.sin(a) * 0.12, 0.075 + (1 - Math.cos(a)) * 0.12 + y * 0.18); }
    g.computeVertexNormals(); const st = mesh(g, new THREE.MeshStandardMaterial({ map: ticketTex, roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, m); st.rotation.y = Math.PI / 2; st.rotation.y = 0;
  });
}
export function ticket() { return wrap((m) => { mesh(new THREE.PlaneGeometry(0.11, 0.055), new THREE.MeshStandardMaterial({ map: ticketTex, roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, m); }); }
// a referee's whistle on a lanyard ring (r metres): the lanyard round the neck, the whistle hanging at the front (+z)
export function whistle(r = 0.2, drop = 0.18) {
  return wrap((m) => { const chrome = std('#e6e9ee', { metalness: 1, roughness: 0.18 });
    const cord = new THREE.MeshStandardMaterial({ color: '#e4352f', roughness: 0.7 });
    const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, front = Math.max(0, Math.cos(a)); pts.push(v3(Math.sin(a) * r * (1 - 0.6 * front * front), -drop * Math.pow(front, 6), Math.cos(a) * r)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.006, 6, true), cord, 0, 0, 0, m);
    const w = new THREE.Group(); w.position.set(0, -drop - 0.03, r * 0.98); m.add(w);
    mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 24), chrome, 0, 0, 0, w).rotation.z = Math.PI / 2;
    mesh(new RoundedBoxGeometry(0.03, 0.025, 0.05, 2, 0.008), chrome, 0, 0.012, 0.035, w);
    mesh(new THREE.TorusGeometry(0.01, 0.003, 6, 12), chrome, 0, 0.032, -0.005, w);
  });
}
export function bicorne() {
  return wrap((m) => { const felt = std('#1a1c26', { roughness: 0.9 }), gold = std('#e0b24a', { metalness: 1, roughness: 0.3 });
    const g = new THREE.SphereGeometry(0.16, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.55, 0.95, 0.55); mesh(g, felt, 0, 0, 0, m);
    const t = mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 40, Math.PI), gold, 0, 0.0, 0, m); t.scale.set(1.55, 0.95, 1);
    const ck = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), std('#d33', { roughness: 0.6 }), 0.05, 0.08, 0.09, m); ck.rotation.x = Math.PI / 2;
  });
}
// googly cartoon eyes with lids for a model that has none to blink: two eyes `gap` apart, lids close with set(k)
export function eyes(r = 0.03, gap = 0.07) {
  const g = new THREE.Group(), lids = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * gap / 2, 0, 0); g.add(e);
    mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }), 0, 0, 0, e);
    mesh(new THREE.SphereGeometry(r * 0.5, 16, 10), new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.2 }), 0, 0, r * 0.62, e);
    const lid = new THREE.Group(); e.add(lid); mesh(new THREE.SphereGeometry(r * 1.06, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, lid); lids.push(lid); }
  g.set = (k) => { lids.forEach((l) => { l.rotation.x = lerp(-Math.PI / 2 - 0.25, Math.PI / 2 + 0.1, k); }); };
  g.set(0); g.scale.setScalar(S); return g;
}

// ---------------------------------------------------------------- the samurai's o-yoroi on an avatar's own limbs
function partBox(G) { const b = new THREE.Box3(); G.children.forEach((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); }); return b; }
const lamellaTex = (base, lace) => canvasTex(256, 256, (c, w) => { c.fillStyle = base; c.fillRect(0, 0, w, w);
  for (let r = 0; r < 4; r++) { const y = r * 64; c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, y + 58, w, 6); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, y + 2, w, 5);
    for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y, 2, 58); c.fillStyle = lace; c.fillRect(x + 6, y + 18, 4, 30); } }
  c.fillStyle = lace; for (let x = 0; x < w; x += 32) { c.save(); c.translate(x + 16, 0); c.fillRect(-2, 0, 4, w); c.restore(); } });
export function oYoroi(c) {
  const T = lamellaTex('#2a1418', '#c8323c'); T.wrapS = T.wrapT = THREE.RepeatWrapping;
  const lac = new THREE.MeshStandardMaterial({ map: T, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: '#16131a', roughness: 0.35, metalness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a944', metalness: 1, roughness: 0.3 });
  const cloth = new THREE.MeshStandardMaterial({ color: '#2b2f4a', roughness: 0.92 });
  const added = []; const add = (G, o) => { G.add(o); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); added.push(o); return o; };
  const ring = (b, kx, kz, y0, y1, mat, r0 = 1, r1 = 1, seg = 28) => { const sx = (b.max.x - b.min.x) / 2 * kx, sz = (b.max.z - b.min.z) / 2 * kz, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const geo = new THREE.CylinderGeometry(r1, r0, 1, seg, 1, true); const m = new THREE.Mesh(geo, mat); m.scale.set(sx, y1 - y0, sz); m.position.set(cx, (y0 + y1) / 2, cz); return m; };
  // the do (cuirass): laced lamellar round the torso, a black lacquered breastplate, the gold-edged chest panel
  { const G = c.torso, b = partBox(G), h = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, wx = (b.max.x - b.min.x) / 2, wz = (b.max.z - b.min.z) / 2;
    add(G, ring(b, 1.2, 1.45, b.min.y + h * 0.36, b.min.y + h * 0.86, lac, 0.94, 1.02));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -0.9, 1.8), black); plate.scale.set(wx * 1.25, h * 0.2, wz * 1.55); plate.position.set(cx, b.min.y + h * 0.8, cz); add(G, plate);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 24, 1.8), gold); edge.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 0.9); edge.scale.set(wx * 1.26, wz * 1.56, 1); edge.position.set(cx, b.min.y + h * 0.9, cz); add(G, edge);
    // the kusazuri (tassets): five laced aprons hanging from the waist
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6, p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lac);
      p.scale.set(wx * 0.95, h * 0.46, 1); p.position.set(cx + Math.sin(a) * wx * 1.35, b.min.y + h * 0.15, cz + Math.cos(a) * wz * 1.55); p.rotation.set(Math.cos(a) * 0.22, a, 0); p.rotation.order = 'YXZ'; p.rotation.x = -0.22; add(G, p); }
    add(G, ring(b, 1.24, 1.5, b.min.y + h * 0.34, b.min.y + h * 0.4, cloth));
    // the obi knot and the saya (scabbard) at the left hip
    const knot = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.2), cloth); knot.scale.set(wx * 0.4, h * 0.1, wz * 0.3); knot.position.set(cx, b.min.y + h * 0.37, cz + wz * 1.5); add(G, knot);
  }
  // the sode (big square shoulder guards) and kote (armoured sleeves)
  c.arms.forEach((G, i) => { const b = partBox(G), h = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    const sode = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true, -1.1, 2.2), lac); sode.scale.set(w * 0.95, h * 0.62, w * 0.95); sode.position.set(cx, b.max.y - h * 0.32, cz); sode.rotation.y = (c.sx || 1) * (i === 0 ? 1 : -1) * Math.PI / 2; add(G, sode);
    add(G, ring(b, 1.12, 1.12, b.min.y, b.max.y - h * 0.3, cloth));
    const F = c.elbow[i], fb = partBox(F), fh = fb.max.y - fb.min.y;
    add(F, ring(fb, 1.18, 1.18, fb.min.y + fh * 0.28, fb.max.y - fh * 0.05, black, 1.0, 0.94));
    for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 20), gold); t.rotation.x = Math.PI / 2; const fw = (fb.max.x - fb.min.x) / 2 * 1.2; t.scale.set(fw, (fb.max.z - fb.min.z) / 2 * 1.2, fw); t.position.set((fb.min.x + fb.max.x) / 2, fb.min.y + fh * (0.35 + 0.2 * k), (fb.min.z + fb.max.z) / 2); add(F, t); }
  });
  // haidate (thigh aprons), suneate (shin guards)
  c.legs.forEach((G, i) => { const b = partBox(G), h = b.max.y - b.min.y;
    add(G, ring(b, 1.25, 1.3, b.min.y + h * 0.25, b.max.y - h * 0.05, lac, 1.08, 0.98));
    const F = c.knee[i], fb = partBox(F), fh = fb.max.y - fb.min.y;
    add(F, ring(fb, 1.2, 1.25, fb.min.y + fh * 0.22, fb.max.y - fh * 0.1, black, 0.96, 1.04));
    const kn = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), gold); const fw = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z); kn.scale.set(fw * 0.35, fw * 0.3, fw * 0.25); kn.position.set((fb.min.x + fb.max.x) / 2, fb.max.y - fh * 0.06, (fb.min.z + fb.max.z) / 2 + fw * 0.4); add(F, kn);
  });
  return added;
}

// ---------------------------------------------------------------- the worlds
// a snow field: a displaced plane (wind drifts and sastrugi), the snow material with micro sparkle
export function snowField(w = 300, d = 300, seg = 220) {
  const geo = new THREE.PlaneGeometry(w * S, d * S, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / S, z = p.getZ(i) / S, r = Math.hypot(x, z);
    const h = 0.25 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.sin(z * 0.17) + 0.08 * Math.sin(x * 1.3 + z * 0.7) + Math.max(0, r - 40) * 0.08 * (0.6 + 0.4 * Math.sin(Math.atan2(z, x) * 5));
    p.setY(i, (r < 14 ? h * (r / 14) : h) * S); }
  geo.computeVertexNormals();
  const sparkle = canvasTex(512, 512, (c, W) => { c.fillStyle = '#808080'; c.fillRect(0, 0, W, W); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + 0.8 * hash(i)})`; c.fillRect(hash(i + 1) * W, hash(i + 2) * W, 1, 1); } });
  sparkle.wrapS = sparkle.wrapT = THREE.RepeatWrapping; sparkle.repeat.set(w / 2, d / 2);
  const mat = new THREE.MeshStandardMaterial({ color: '#e9f0f8', roughness: 0.62, roughnessMap: sparkle, bumpMap: sparkle, bumpScale: 0.3, metalness: 0.0 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
}
// an ice ridge: a stretched, faceted, noise-displaced icosahedron, glassy blue with whiter tops
export function iceBlock(seed = 1, sx = 6, sy = 4, sz = 4) {
  const geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.22 * Math.sin(x * 3.1 + seed) * Math.sin(z * 2.7 + seed * 2) + 0.12 * Math.sin(y * 5 + x * 2 + seed);
    p.setXYZ(i, x * n * sx, Math.max(-0.2, y) * n * sy, z * n * sz); const top = y > 0.45 ? 1 : 0; const c = new THREE.Color(top ? '#eef6fc' : (y > 0.1 ? '#9fd0ee' : '#6fb4e0')); col.push(c.r, c.g, c.b); }
  const g2 = geo.toNonIndexed(); g2.computeVertexNormals();
  const cc = []; const pp = g2.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / sy; const c = new THREE.Color(y > 0.55 ? '#f2f8fd' : (y > 0.2 ? '#a7d6f2' : '#79bde6')); cc.push(c.r, c.g, c.b); }
  g2.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); void col;
  const m = new THREE.Mesh(g2, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3, sheenColor: new THREE.Color('#bfe6ff') }));
  m.scale.setScalar(S); m.castShadow = true; m.receiveShadow = true; return m;
}
// aurora curtains: vertical ribbons of light on a far arc, folded and rippling (green to violet tops), additive
export function aurora({ radius = 520, height = 140, base = 40, span = 2.6, n = 4 } = {}) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const U = { uTime: { value: 0 }, uK: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; uniform float uTime; void main(){ vUv = uv; vec3 p = position; float f = sin(uv.x * 18.0 + uTime * 0.35) * 0.5 + sin(uv.x * 7.0 - uTime * 0.2) * 0.8; p.z += f * 30.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime, uK;
      float h(float x){ return fract(sin(x * 127.1) * 43758.5453); }
      float n1(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      void main(){ float x = vUv.x, y = vUv.y;
        float rays = 0.55 + 0.45 * n1(x * 160.0 + uTime * 0.6) * n1(x * 41.0 - uTime * 0.3);
        float band = smoothstep(0.0, 0.1, y) * (1.0 - smoothstep(0.35, 1.0, y)) * (0.5 + 0.5 * n1(x * 9.0 + uTime * 0.15));
        float edge = smoothstep(0.0, 0.08, x) * smoothstep(0.0, 0.08, 1.0 - x);
        vec3 c = mix(vec3(0.15, 1.0, 0.45), vec3(0.55, 0.25, 0.95), smoothstep(0.3, 0.95, y));
        c += vec3(0.6, 1.0, 0.7) * exp(-y * 18.0) * 0.6;
        gl_FragColor = vec4(c * band * rays * edge * uK * 1.25, 1.0); }` });
  for (let i = 0; i < n; i++) { const a0 = -span / 2 + (i / n) * span * 0.75 + hash(i) * 0.3, a1 = a0 + span * (0.35 + 0.2 * hash(i + 2)), N = 160;
    const pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) { const u = k / N, a = lerp(a0, a1, u), r = radius * (1 + 0.15 * Math.sin(u * 9 + i)) * S; for (const y of [0, 1]) { pos.push(Math.sin(a) * r, (base + y * height * (0.8 + 0.4 * hash(i + 5))) * S, -Math.cos(a) * r); uv.push(u, y); } if (k < N) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -10; g.add(m); }
  g.U = U; return g;
}
// the ghost glow: every material of a model turned into a cyan-green spectral shell (fresnel rim, scan bands, translucent)
export function ghostify(root, { col = '#5cffd0', core = '#0d3a3a', opacity = 0.78 } = {}) {
  const U = { uTime: { value: 0 } }, mats = [];
  root.traverse((o) => { if (!o.isMesh) return; const src = o.material; const m = new THREE.MeshStandardMaterial({ color: core, map: src.map || null, roughness: 0.6, metalness: 0.1, emissive: new THREE.Color(col), emissiveIntensity: 0.35, transparent: true, opacity, depthWrite: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.uTime; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);
          float band = 0.5 + 0.5 * sin(vViewPosition.y * 0.6 - uTime * 2.4);
          totalEmissiveRadiance = vec3(${hdr(col, 1).toArray().map((x) => x.toFixed(3)).join(',')}) * (0.25 + 1.6 * fr + 0.25 * band); }`); };
    o.material = m; o.castShadow = false; mats.push(m); });
  root.userData.ghostU = U; return U;
}

// ---------------------------------------------------------------- VFX (pure functions of t)
const tx = () => vfxTex();
// a grey soft cloud puff (the vfxkit atlas's smokePuff packs data in its channels, not colour)
const puffTex = canvasTex(256, 256, (c, w) => { c.clearRect(0, 0, w, w); for (let i = 0; i < 26; i++) { const x = w * (0.36 + 0.28 * hash(i)), y = w * (0.36 + 0.28 * hash(i + 9)), r = w * (0.1 + 0.12 * hash(i + 3)), gr = c.createRadialGradient(x, y, 0, x, y, r), v = Math.round(225 + 30 * hash(i + 5));
  gr.addColorStop(0, `rgba(${v},${v},${v},0.32)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = gr; c.fillRect(0, 0, w, w); } });
// leaves: fern / jungle leaves bursting from a point and fluttering down (bursts at given times)
const leafTex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.fillStyle = '#4f8f2c'; c.beginPath(); c.moveTo(w / 2, 4); c.quadraticCurveTo(w - 2, h * 0.45, w / 2, h - 4); c.quadraticCurveTo(2, h * 0.45, w / 2, 4); c.fill(); c.strokeStyle = '#2d5a17'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w / 2, h - 8); c.stroke(); });
export function leaves(n = 90) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const mats = ['#5c9c33', '#7cb342', '#3f7a24', '#a3c45a'].map((cl) => new THREE.MeshStandardMaterial({ map: leafTex, color: cl, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }));
  const ls = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05 * S, 0.1 * S), mats[i % 4]); m.castShadow = true; g.add(m); return m; });
  // bursts: [{ t, p (world), dir (unit-ish), k (count share) }]
  g.update = (t, bursts) => { ls.forEach((l, i) => { const b = bursts[i % bursts.length], r = t - b.t - hash(i) * 0.05; l.visible = r > 0 && r < 1.6; if (!l.visible) return;
      const a = hash(i * 3.1) * 6.283, sp = (1.2 + 2.6 * hash(i * 1.7)) * S, up = (0.8 + 2.2 * hash(i * 2.3)) * S, drag = 1 - Math.exp(-r * 2.4);
      const vx = Math.cos(a) * sp * 0.6 + (b.dir ? b.dir.x * sp : 0), vz = Math.sin(a) * sp * 0.6 + (b.dir ? b.dir.z * sp : 0);
      l.position.set(b.p.x + vx * drag / 2.4, b.p.y + up * drag / 2.4 - 0.9 * S * Math.max(0, r - 0.2) + 0.15 * S * Math.sin(r * 9 + i), b.p.z + vz * drag / 2.4);
      l.rotation.set(r * 7 * hash(i + 1) + i, r * 5 + i * 2, Math.sin(r * 8 + i) * 0.9); }); };
  return g;
}
// snow: snowballs in flight (spheres) along arcs, with a burst of snow (puffs + chunks) where each lands
export function snowballs(n = 40, burstN = 14) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const sm = new THREE.MeshStandardMaterial({ color: '#f4f8fc', roughness: 0.75, bumpMap: foamTex, bumpScale: 0.5 });
  const balls = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075 * S, 2), sm); m.castShadow = true; g.add(m); return m; });
  const puffs = Array.from({ length: n * 3 }, () => { const s = sprite(puffTex, '#ffffff'); g.add(s); return s; });
  const chunks = Array.from({ length: n * 4 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03 * S, 0), sm); g.add(m); return m; });
  void burstN;
  // throws: [{ t0, dur, a (world), b (world), arc (m), r (m) }]
  g.update = (t, throws) => { balls.forEach((m, i) => { const th = throws[i]; if (!th) { m.visible = false; return; } const u = (t - th.t0) / th.dur; m.visible = u >= 0 && u < 1; if (!m.visible) return;
      m.position.copy(th.a).lerp(th.b, u); m.position.y += 4 * (th.arc ?? 1.2) * S * u * (1 - u); m.scale.setScalar((th.r ?? 0.075) / 0.075); m.rotation.set(u * 9, u * 6, 0); });
    puffs.forEach((s, j) => { const th = throws[j % n]; const i = j % n; if (!th || i >= throws.length) { s.visible = false; return; } const r = t - (th.t0 + th.dur); s.visible = r > 0 && r < 0.9; if (!s.visible) return; const big = (th.r ?? 0.075) / 0.075, k = r / 0.9, a = hash(j * 1.9) * 6.283;
      s.position.copy(th.b).add(v3(Math.cos(a) * 0.35 * k * S * Math.sqrt(big), (0.1 + 0.5 * k * hash(j + 3)) * S * Math.sqrt(big), Math.sin(a) * 0.35 * k * S * Math.sqrt(big)));
      s.scale.setScalar((0.25 + 0.6 * k) * S * Math.sqrt(big) * (0.7 + 0.6 * hash(j))); s.material.opacity = 0.85 * (1 - k); s.material.rotation = hash(j) * 6; });
    chunks.forEach((m, j) => { const i = j % n, th = throws[i]; if (!th || i >= throws.length) { m.visible = false; return; } const r = t - (th.t0 + th.dur); m.visible = r > 0 && r < 0.7; if (!m.visible) return; const big = Math.sqrt((th.r ?? 0.075) / 0.075), a = hash(j * 2.7) * 6.283, sp = (1 + 2 * hash(j + 1)) * S * big;
      m.position.copy(th.b).add(v3(Math.cos(a) * sp * r, (2.2 * hash(j + 5) * big * S) * r - 4.9 * S * r * r, Math.sin(a) * sp * r)); m.rotation.set(r * 9, r * 7, 0); m.scale.setScalar(big * (0.6 + 0.8 * hash(j + 9))); });
  };
  return g;
}
// the cloud ring: puffs on a ring (radius R metres) round a point, in the plane facing `axis`; it blows outward when punched (t0)
export function cloudRing(n = 70) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ps = Array.from({ length: n }, (_, i) => { const s = sprite(puffTex, i % 3 ? '#ffffff' : '#e8eef8', { fog: false }); g.add(s); return s; });
  const shock = new THREE.Mesh(K.createPolarRingGeometry(0.7, 1.0, 96, 6, 0), K.createEnergyRibbonMaterial(tx().noise, { colorOuter: '#9fc4ff', colorMid: '#ffffff', colorHot: '#ffffff', hdrBoost: 1.2 })); g.add(shock);
  g.update = (t, t0, c, R, axisQ) => { const r = t - t0; g.visible = true; g.position.copy(c);
    ps.forEach((s, i) => { const a = i / n * 6.283 + hash(i) * 0.1, out = r > 0 ? (1 + 0.9 * K.easeOutExpo(K.remap(r, 0, 0.8))) : 1, rr = R * S * out * (0.92 + 0.16 * hash(i + 2));
      s.position.set(Math.cos(a) * rr, (hash(i + 4) - 0.5) * 0.35 * R * S, Math.sin(a) * rr).applyQuaternion(axisQ);
      s.scale.setScalar(R * S * (0.55 + 0.4 * hash(i + 6)) * (r > 0 ? 1 + 0.6 * K.remap(r, 0, 0.8) : 1)); s.material.opacity = 0.92 * (r > 0 ? 1 - K.remap(r, 0.25, 0.95) : 1); s.material.rotation = hash(i) * 6 + t * 0.2; });
    shock.visible = r > 0 && r < 0.45; if (shock.visible) { shock.quaternion.copy(axisQ); shock.scale.setScalar(R * S * (0.6 + 1.6 * K.easeOutExpo(K.remap(r, 0, 0.45)))); const un = shock.material.uniforms; un.uTime.value = t; un.uOpacity.value = 1 - K.remap(r, 0.1, 0.45); } };
  return g;
}
// mist / fog banks: big soft sprites drifting low over the ground (centre c, box w x d metres, height h)
export function mist(n = 40, col = '#dfe9e4', op = 0.22) {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ps = Array.from({ length: n }, () => { const s = sprite(puffTex, col); g.add(s); return s; });
  g.update = (t, c, w, d, h = 1.5, size = 6) => { ps.forEach((s, i) => { const x = (hash(i) - 0.5) * w + Math.sin(t * 0.13 + i) * 1.2 + t * 0.4, z = (hash(i + 1) - 0.5) * d;
      s.position.set(c.x + (((x + w / 2) % w + w) % w - w / 2) * S, c.y + (0.3 + h * hash(i + 2)) * S, c.z + z * S); s.scale.setScalar(size * S * (0.6 + 0.8 * hash(i + 3))); s.material.opacity = op * (0.6 + 0.4 * Math.sin(t * 0.3 + i)); s.material.rotation = hash(i) * 6 + t * 0.03; }); };
  return g;
}
// a rising smoke / steam plume with an ember-lit base (the volcano)
export function plume(n = 30, col = '#6a5a58') {
  const g = new THREE.Group(); g.userData.noAO = true;
  const ps = Array.from({ length: n }, (_, i) => { const s = sprite(puffTex, i % 4 ? col : '#8a6a5a'); g.add(s); return s; });
  g.update = (t, c, size = 20, rise = 60) => { ps.forEach((s, i) => { const P = 8, k = ((t + hash(i) * P) % P) / P; s.position.set(c.x + (Math.sin(i * 2.1) * 0.3 + k * 0.6) * size * S, c.y + k * rise * S, c.z + Math.cos(i * 1.7) * 0.3 * size * S);
      s.scale.setScalar(size * S * (0.4 + 1.3 * k)); s.material.opacity = 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.2)); s.material.rotation = hash(i) * 6 + k; }); };
  return g;
}
// the camera flash: a hot white disc with star glint at the flash head, a short burst
export function flashBurst() {
  const g = new THREE.Group(); g.userData.noAO = true;
  const core = sprite(softTex, hdr('#ffffff', 6), { blending: THREE.AdditiveBlending, toneMapped: false }); g.add(core);
  const star = sprite(tx().starGlint, hdr('#eaf2ff', 4), { blending: THREE.AdditiveBlending, toneMapped: false }); g.add(star);
  g.update = (t, t0, p, size = 0.5) => { const r = t - t0; g.visible = r > -0.01 && r < 0.18; if (!g.visible) return; const k = Math.exp(-r * 22); g.position.copy(p);
    core.scale.setScalar(size * S * (0.6 + 0.8 * k)); core.material.opacity = k; star.scale.setScalar(size * S * 2.4 * k); star.material.opacity = k; star.material.rotation = 0.4; };
  return g;
}
