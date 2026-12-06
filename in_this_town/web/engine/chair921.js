// ep921 (OddTilt remake "How you invented the massage chair!"): the set and the props, built here in code.
// The set is ep877's backyard (massage877.js: the plank fence, the white clapboard house side, the steaming cooling towers) with an
// asphalt yard laid over the lawn (the reference's grey lot: aggregate speckle, tar seams, a few oil stains, a drain), a lawn strip
// left at the fence corner. The prop: a teal padded wheelchair (big spoked rear wheels with push rims, casters, a wide footplate,
// padded seat, armrests, side bolsters and a three-channel centre pad on a teal box-frame back, a headrest), and the massage rig
// that goes into its back: the back cover (hinged at the bottom, it falls off), a steel bar of knobbly brass rollers riding in the
// frame, a brass side gear, the blue motor with a threaded lead screw and a red cable, the armrest control box (green and red
// buttons, a blue slider). Every part is an opaque mesh; nothing fades.
//   const set = yard921(scene); const ch = chair921({ seatH }); scene.add(ch.root); ch.pose({ ... })
import * as THREE from 'three';
import { v3, rng } from './core.js';
import { backyard, FENCE_Z, HOUSE_X } from './massage877.js';

const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const cvData = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o });
const mesh = (g, m, parent, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; };
const tube = (pts, r, m, parent, seg = 48) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 10, false), m, parent);

// ---- textures ----
function asphaltTex() {
  const r = rng(31);
  return cv(1024, 1024, (x, w, h) => {
    x.fillStyle = '#6b6d70'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(r() * w, r() * h, 10, r() * w, r() * h, 260 + r() * 200); g.addColorStop(0, `rgba(${r() < 0.5 ? '90,92,96' : '120,122,124'},0.35)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < 90000; i++) { const g = 60 + r() * 110; x.fillStyle = `rgba(${g},${g},${g + 3},${0.25 + r() * 0.45})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 2600; i++) { const g = 150 + r() * 70; x.fillStyle = `rgba(${g},${g - 4},${g - 10},0.5)`; x.beginPath(); x.arc(r() * w, r() * h, 0.8 + r() * 1.6, 0, 6.28); x.fill(); }
    // tar seams / sealed cracks
    x.strokeStyle = 'rgba(40,40,42,0.32)'; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { x.lineWidth = 3 + r() * 2; x.beginPath(); let px = r() * w, py = r() * h, a = r() * 6.28; x.moveTo(px, py); for (let k = 0; k < 16; k++) { a += (r() - 0.5) * 0.5; px += Math.cos(a) * 26; py += Math.sin(a) * 26; x.lineTo(px, py); } x.stroke(); }
    // oil stains
    for (let i = 0; i < 4; i++) { const cx = r() * w, cy = r() * h, g = x.createRadialGradient(cx, cy, 4, cx, cy, 40 + r() * 50); g.addColorStop(0, 'rgba(25,25,28,0.35)'); g.addColorStop(1, 'rgba(25,25,28,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 70, 45, r() * 3, 0, 6.28); x.fill(); }
  });
}
function asphaltBump() {
  const r = rng(32);
  return cvData(512, 512, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } });
}
function leatherBump() {
  const r = rng(35);
  return cvData(512, 512, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.1)'; x.beginPath(); x.arc(r() * w, r() * h, 1 + r() * 2, 0, 6.28); x.fill(); } });
}
// the lead screw's thread: diagonal stripes (scrolled with the turn)
function threadTex() { return cvData(64, 256, (x, w, h) => { x.fillStyle = '#9aa0a6'; x.fillRect(0, 0, w, h); for (let i = -4; i < 24; i++) { x.fillStyle = '#e6e9ec'; x.beginPath(); x.moveTo(0, i * 12); x.lineTo(w, i * 12 + 10); x.lineTo(w, i * 12 + 15); x.lineTo(0, i * 12 + 5); x.fill(); } }); }

// a padded block: a rounded box (superellipse corners), optional vertical channels pressed into its +z face
function padGeo(W, H, D, R = 0.12, channels = 0, seg = [24, 30, 8]) {
  const g = new THREE.BoxGeometry(W, H, D, ...seg), p = g.attributes.position, v = v3();
  const hx = W / 2, hy = H / 2, hz = D / 2;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ex = Math.max(0, Math.abs(v.x) - (hx - R)), ey = Math.max(0, Math.abs(v.y) - (hy - R)), ez = Math.max(0, Math.abs(v.z) - (hz - R));
    const e = Math.hypot(ex, ey, ez);
    if (e > 0) { const k = R / e; v.x = Math.sign(v.x) * (hx - R + ex * k); v.y = Math.sign(v.y) * (hy - R + ey * k); v.z = Math.sign(v.z) * (hz - R + ez * k); }
    if (channels && v.z > hz - R * 0.6) {   // puffy channels: a dip at each seam, a crown in between
      const u = (v.x + hx) / W * channels, f = u - Math.floor(u);
      v.z += 0.05 * Math.sin(Math.PI * f) - 0.05 * Math.exp(-((f < 0.5 ? f : 1 - f) ** 2) / 0.004);
    }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// ---- the yard: ep877's backyard, asphalt over the lawn ----
export function yard921(scene) {
  const out = backyard(scene);
  const at = rep(asphaltTex(), 6, 6), ab = rep(asphaltBump(), 18, 18);
  const ax0 = HOUSE_X + 0.2, ax1 = 40, az0 = FENCE_Z + 0.3, az1 = 60;
  const lot = mesh(new THREE.PlaneGeometry(ax1 - ax0, az1 - az0), std({ map: at, bumpMap: ab, bumpScale: 0.8, roughness: 0.88 }), out.group, [(ax0 + ax1) / 2, 0.012, (az0 + az1) / 2], [-Math.PI / 2, 0, 0]);
  lot.castShadow = false; out.lot = lot;
  // a concrete kerb along the lot's right edge (the lawn strip beyond it, as the reference's green corner)
  const kerbM = std({ color: '#b9b6b0', roughness: 0.85 });
  mesh(new THREE.BoxGeometry(0.5, 0.3, az1 - az0), kerbM, out.group, [ax1 + 0.25, 0.15, (az0 + az1) / 2]);
  // a drain grate, two faded paint lines
  const drain = new THREE.Group(); drain.position.set(9, 0.02, 6); out.group.add(drain);
  mesh(new THREE.BoxGeometry(1.4, 0.04, 1.0), std({ color: '#3a3c3f', roughness: 0.5, metalness: 0.6 }), drain);
  for (let i = 0; i < 7; i++) mesh(new THREE.BoxGeometry(0.08, 0.06, 0.9), std({ color: '#1c1d1f', roughness: 0.6 }), drain, [-0.6 + i * 0.2, 0.01, 0]);
  const lineM = std({ color: '#d9d4c2', roughness: 0.9, transparent: false });
  for (const x of [16, 25]) { const l = mesh(new THREE.PlaneGeometry(0.28, 14), lineM, out.group, [x, 0.016, 10], [-Math.PI / 2, 0, 0]); l.castShadow = false; }
  return out;
}

// ---- the chair ----
// local frame: origin on the ground under the seat's centre, +z forward (where the sitter faces), +x the sitter's left/right per W.RX
export const CH = { SW: 2.3, SD: 2.1, CT: 0.42, BZ: -1.1, BD: 0.5, BH: 2.7, PT: 0.26, AW: 0.42, AH: 0.82, WR: 1.0, WX: 1.88, BAR: 0.13, RB: 0.21 };
export function chair921({ seatH = 1.9 } = {}) {
  const root = new THREE.Group();
  const bump = rep(leatherBump(), 2, 2);
  const teal = std({ color: '#169fb3', roughness: 0.4, metalness: 0.02, bumpMap: bump, bumpScale: 0.9 });
  const tealD = std({ color: '#0f7e90', roughness: 0.45, bumpMap: bump, bumpScale: 0.9 });
  const coverM = std({ color: '#2c4650', roughness: 0.55, metalness: 0.15 });
  const steel = std({ color: '#cfd4da', roughness: 0.2, metalness: 0.95 });
  const dark = std({ color: '#2a2d31', roughness: 0.5, metalness: 0.5 });
  const tyre = std({ color: '#161616', roughness: 0.85 });
  const brass = std({ color: '#d9a62a', roughness: 0.3, metalness: 0.85 });
  const out = { root, seatH };
  const { SW, SD, CT, BZ, BD, BH, PT } = CH;
  // the seat cushion and its pan
  out.seat = mesh(padGeo(SW, CT, SD, 0.14, 0, [24, 6, 24]), teal, root, [0, seatH - CT / 2, -0.05]);
  out.pan = mesh(new THREE.BoxGeometry(SW - 0.1, 0.08, SD - 0.1), dark, root, [0, seatH - CT - 0.04, -0.05]);
  // the back: a teal box frame (side posts, top and bottom rails), the bolsters and the centre pad on its front, the cover behind
  const back = new THREE.Group(); back.position.set(0, seatH - 0.15, BZ - BD / 2); back.rotation.x = 0; root.add(back); out.back = back;
  const FW = SW + 0.2, post = 0.3;
  for (const s of [-1, 1]) mesh(padGeo(post, BH, BD, 0.08, 0, [4, 20, 4]), tealD, back, [s * (FW / 2 - post / 2), BH / 2, 0]);
  out.topRail = mesh(padGeo(FW, 0.34, BD, 0.1, 0, [16, 4, 4]), tealD, back, [0, BH - 0.17, 0]);
  mesh(padGeo(FW, 0.3, BD, 0.08, 0, [16, 4, 4]), tealD, back, [0, 0.15, 0]);
  // the side bolsters (on the posts' front faces) and the centre pad (three channels)
  for (const s of [-1, 1]) mesh(padGeo(0.46, BH - 0.7, PT, 0.1, 0, [6, 24, 6]), teal, back, [s * (FW / 2 - 0.23), BH / 2, BD / 2 + PT / 2 - 0.02]);
  out.centerPad = mesh(padGeo(FW - 0.92, BH - 0.7, PT, 0.1, 3, [30, 24, 8]), teal, back, [0, BH / 2, BD / 2 + PT / 2 - 0.02]);
  out.padFrontZ = BD / 2 + PT - 0.02;   // the pads' front face (back-local z)
  // the headrest on two steel posts
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), steel, back, [s * 0.32, BH + 0.2, 0]);
  out.headrest = mesh(padGeo(1.15, 0.6, 0.48, 0.16, 0, [12, 8, 8]), teal, back, [0, BH + 0.62, -0.1]);
  // the cover: a panel on the frame's back face, hinged at its bottom edge (it falls back onto the asphalt)
  out.coverHinge = new THREE.Group(); out.coverHinge.position.set(FW / 2 - 0.02, 0.32, -BD / 2 - 0.03); back.add(out.coverHinge);
  out.cover = mesh(padGeo(FW - 0.04, BH - 0.62, 0.07, 0.03, 0, [8, 8, 2]), coverM, out.coverHinge, [-(FW - 0.04) / 2, (BH - 0.62) / 2, 0]);
  for (const sx of [-1, 1]) for (const sy of [0.25, BH - 0.9]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), steel, out.cover, [sx * (FW / 2 - 0.2), sy - (BH - 0.62) / 2, -0.045], [Math.PI / 2, 0, 0]);
  // the inner guide rails (the rollers ride in them), visible once the pad is out
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, BH - 0.6, 10), steel, back, [s * (FW / 2 - post - 0.05), BH / 2, BD / 2 - 0.08]);
  // the rollers: a steel bar, six knobbly brass rollers in pairs, a brass nut block on the lead screw; a brass gear on the right end
  out.rollers = new THREE.Group(); back.add(out.rollers); out.rollers.visible = false;
  { const R = out.rollers;
    mesh(new THREE.CylinderGeometry(CH.BAR / 2, CH.BAR / 2, FW - 0.2, 14), steel, R, [0, 0, 0], [0, 0, Math.PI / 2]);
    out.wheels = [];
    const kg = new THREE.IcosahedronGeometry(CH.RB, 3), kp = kg.attributes.position, kv = v3();
    for (let i = 0; i < kp.count; i++) { kv.fromBufferAttribute(kp, i); const n = 1 + 0.12 * Math.sin(kv.x * 41) * Math.sin(kv.y * 37) * Math.sin(kv.z * 43); kv.multiplyScalar(n); kv.x *= 0.82; kp.setXYZ(i, kv.x, kv.y, kv.z); }
    kg.computeVertexNormals();
    const gold = std({ color: '#e2aa2b', roughness: 0.32, metalness: 0.7 });
    for (const x of [-0.78, -0.5, -0.14, 0.14, 0.5, 0.78]) { const w = new THREE.Group(); w.position.set(x, 0, 0.02); R.add(w); mesh(kg, gold, w); mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), brass, w, [0, 0, 0], [0, 0, Math.PI / 2]); out.wheels.push(w); }
    out.nut = mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), brass, R, [0, 0, -0.17]);
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), steel, R, [0, 0, -0.08], [Math.PI / 2, 0, 0]);
    out.gear = new THREE.Group(); out.gear.position.set(FW / 2 + 0.08, 0, 0); out.gear.rotation.z = Math.PI / 2; R.add(out.gear);
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 22), brass, out.gear);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.07, 0.12, 0.08), brass, out.gear, [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [0, -a, 0]); }
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12), dark, out.gear, [0, 0.06, 0]);
  }
  // the motor (blue can, black bands) on the bottom rail, the lead screw up the middle, a pulley block at the top, the red cable
  out.motor = new THREE.Group(); out.motor.position.set(0, 0.3, -0.03); back.add(out.motor); out.motor.visible = false;
  { const M = out.motor, blue = std({ color: '#2f63c8', roughness: 0.35, metalness: 0.3 });
    mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 24), blue, M, [0, 0.28, 0]);
    for (const y of [0.1, 0.42]) mesh(new THREE.CylinderGeometry(0.228, 0.228, 0.07, 24), std({ color: '#1a1b1e', roughness: 0.5 }), M, [0, y, 0]);
    mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 16), steel, M, [0, 0.61, 0]);
    out.screwTex = rep(threadTex(), 1, 8);
    out.screw = mesh(new THREE.CylinderGeometry(0.045, 0.045, BH - 1.1, 12), std({ map: out.screwTex, roughness: 0.25, metalness: 0.9 }), M, [0, 0.66 + (BH - 1.1) / 2, 0]);
    mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), dark, M, [0, 0.66 + BH - 1.1 + 0.02, 0]);
    out.cable = tube([v3(0.15, 0.08, -0.12), v3(0.4, -0.05, -0.35), v3(0.9, -0.3, -0.6), v3(1.4, -0.45, -0.5)], 0.035, std({ color: '#d2382c', roughness: 0.45 }), M, 24);
  }
  // the outside cable run from the chair to the house (visible once the motor is on): on the ground, root frame
  out.cableRun = tube([v3(1.05, 0.5, BZ - 0.8), v3(1.6, 0.05, BZ - 1.4), v3(4, 0.05, BZ - 3), v3(9, 0.05, BZ - 2.5), v3(14, 0.05, BZ - 4)], 0.035, std({ color: '#d2382c', roughness: 0.45 }), root, 60);
  out.cableRun.visible = false;
  // the armrests (padded teal on steel posts)
  out.arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * (SW / 2 + CH.AW / 2 + 0.02), seatH + CH.AH, -0.15); root.add(a); out.arms.push(a);
    mesh(padGeo(CH.AW, 0.24, 1.9, 0.1, 0, [6, 4, 16]), teal, a);
    for (const z of [-0.6, 0.55]) mesh(new THREE.CylinderGeometry(0.06, 0.06, CH.AH + 0.1, 10), steel, a, [0, -CH.AH / 2 - 0.1, z]);
  }
  // the control box on the right armrest's front end (set by the episode: ctrl.parent = the right armrest)
  out.ctrl = new THREE.Group(); out.ctrl.visible = false;
  { const C = out.ctrl;
    mesh(padGeo(0.62, 0.16, 0.56, 0.05, 0, [6, 3, 6]), std({ color: '#9aa1a8', roughness: 0.45, metalness: 0.3 }), C, [0, 0.08, 0]);
    out.btnG = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 18), std({ color: '#3bd16f', roughness: 0.35, emissive: '#0b4a1f', emissiveIntensity: 0.4 }), C, [-0.17, 0.18, 0.12]);
    out.btnR = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 18), std({ color: '#e8453c', roughness: 0.35, emissive: '#4a0c08', emissiveIntensity: 0.4 }), C, [-0.17, 0.18, -0.1]);
    mesh(new THREE.BoxGeometry(0.06, 0.02, 0.4), dark, C, [0.14, 0.165, 0]);
    out.slider = mesh(new THREE.BoxGeometry(0.13, 0.08, 0.1), std({ color: '#2f7bf0', roughness: 0.35 }), C, [0.14, 0.2, 0]);
  }
  // the rear wheels (tyre, rim, 18 spokes, hub, push rim)
  out.rearWheels = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * CH.WX, CH.WR, -0.75); w.rotation.y = Math.PI / 2; root.add(w); out.rearWheels.push(w);
    mesh(new THREE.TorusGeometry(CH.WR - 0.07, 0.075, 12, 64), tyre, w);
    mesh(new THREE.TorusGeometry(CH.WR - 0.16, 0.035, 8, 64), steel, w);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const sp = mesh(new THREE.CylinderGeometry(0.012, 0.012, CH.WR - 0.2, 5), steel, w, [Math.cos(a) * (CH.WR - 0.2) / 2, Math.sin(a) * (CH.WR - 0.2) / 2, (i % 2 ? 0.04 : -0.04)], [0, 0, a + Math.PI / 2]); sp.castShadow = false; }
    mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 14), steel, w, [0, 0, 0], [Math.PI / 2, 0, 0]);
    const pr = mesh(new THREE.TorusGeometry(CH.WR - 0.28, 0.03, 8, 56), steel, w, [0, 0, s * 0.0 + 0.16 * 1]); pr.position.z = 0.16;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 5), steel, w, [Math.cos(a) * (CH.WR - 0.28), Math.sin(a) * (CH.WR - 0.28), 0.08], [Math.PI / 2, 0, 0]); }
    // the push handle behind the back
  }
  // the frame tubes (side rails under the seat, the down tubes to the casters, cross braces)
  for (const s of [-1, 1]) {
    const x = s * (SW / 2 + 0.02);
    tube([v3(x, seatH - CT - 0.1, -0.95), v3(x, seatH - CT - 0.1, 0.9), v3(x, seatH - CT - 0.2, 1.1), v3(x * 0.85, 0.55, 1.6)], 0.05, steel, root);
    tube([v3(x, seatH - CT - 0.1, -0.95), v3(x, CH.WR, -0.75)], 0.05, steel, root, 8);
    tube([v3(x, seatH - CT - 0.1, 0.9), v3(s * (SW / 2 + 0.2), 0.62, 1.05)], 0.045, steel, root, 8);
    // the caster: a fork and a small wheel
    const c = new THREE.Group(); c.position.set(s * (SW / 2 + 0.2), 0.3, 1.05); root.add(c);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), steel, c, [0, 0.2, 0]);
    const cw = mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 24), tyre, c, [0, 0, -0.05], [0, Math.PI / 2, 0]); void cw;
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), steel, c, [0, 0, -0.05], [0, 0, Math.PI / 2]);
  }
  for (const z of [-0.5, 0.5]) tube([v3(-SW / 2, seatH - CT - 0.15, z), v3(0, 0.85, z * 0.2), v3(SW / 2, seatH - CT - 0.15, -z)], 0.035, steel, root, 12);
  // the footplate (a wide aluminium plate, a non-slip tread)
  out.footG = new THREE.Group(); root.add(out.footG);   // the episode slides it under the sitter's feet (footG.position.z)
  out.foot = mesh(new THREE.BoxGeometry(SW - 0.1, 0.07, 1.0), std({ color: '#d5d8dc', roughness: 0.35, metalness: 0.85 }), out.footG, [0, 0.36, 1.95]);
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(SW - 0.3, 0.02, 0.04), std({ color: '#b4b8bd', roughness: 0.4, metalness: 0.8 }), out.footG, [0, 0.405, 1.55 + i * 0.1]);
  for (const s of [-1, 1]) tube([v3(s * (SW / 2 - 0.1), 1.0, 1.15), v3(s * (SW / 2 - 0.1), 0.38, 1.5)], 0.04, steel, out.footG, 6);
  out.footTop = 0.36 + 0.035;
  // points (root frame) for hands, cameras, VFX
  root.updateMatrixWorld(true); root.traverse((o) => { if (o.isMesh && !o.name) { const w = o.getWorldPosition(v3()); o.name = o.geometry.type.replace('Geometry', '') + '@' + [w.x, w.y, w.z].map((x) => x.toFixed(1)).join(','); } });
  out.backPt = (p) => { back.updateMatrixWorld(true); return back.localToWorld(p.clone()); };
  return out;
}
export { FENCE_Z, HOUSE_X };
