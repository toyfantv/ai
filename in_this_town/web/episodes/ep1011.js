// ep1011 "Season 1 villains must make at least ONE return": a remake of YouTube Short 5i3flfJIMYE (Chips and Gears, a voiced
// Tumblr text post, 17.8 s) on its ORIGINAL soundtrack (the Short's own audio stream; tools/ep1011/mktl.py times the words).
// The original shows only the post's text; this stages the conversation it voices, 9:16:
//   the HERO (Nova: blue suit, red cape) walks into the heroes' HQ lounge and finds his SEASON 1 VILLAIN (Dr. Vex: purple suit,
//   high collar) on the couch with a mug. "Oh sh*t, are you one of the good guys now? I totally missed your redemption arc."
//   "No, no, I'm still a villain. I haven't learned a d*mn thing." (the troll face) "...okay, but if you're not a good guy, what
//   are you doing here?" "I'm a season 1 villain. This is season 5." (his thumb over his shoulder: a dragon burning the city
//   behind the window) "The good guys have bigger problems than me." (two teammates sprint past the window to the fight)
//   "I think they kinda like me hanging around because it reminds them of the good old days." (the big teammate pats his
//   shoulder on his way out; the push-in ends on a framed SEASON 1 photo of the two of them fighting, a warm colour-vs-mono beat).
// Cast: ep907/ep949's procedural blocky bodies (limbs baked before jointify, soles planted, contact shadows) with Alti Wyre faces
// and the troll face. Set: a code-built lounge dressed with Polyfork furniture (LICENCE_ep1011.md); the city outside from Polyfork
// towers; the dragon is ep813's (web/assets/models/sf813_dragon, its LICENCE.md). Warm light: an amber key, warm bounce, the fire
// outside as the rim; vivid and clear; render samples 1. Every state is a pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadDragon } from '../engine/mech813.js';
import * as K from '../engine/vfxkit/index.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, S = 3.4;
const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- the timeline (from the words: build/ep1011/beats.json, written by tools/ep1011/mktl.py) ----
let T = { l1: 0.1, l2: 3.1, nono: 3.1, still: 3.75, learned: 4.4, damn: 5.0, l3: 6.0, but: 7.4, what: 8.3, l4: 9.35, s5: 10.75, good: 12.0, think: 14.0, remind: 15.4, old: 16.4, end: 17.81 };

// ---- places (the lounge: floor y=0, x -20..20, z -15..15; the big window in the back wall, z=-15) ----
const V0 = v3(-2, 0, -4.35);          // the villain on the sofa, facing +z
const H1 = v3(5.6, 0, 2.2);           // where the hero stops
const H0 = v3(10.2, 0, 4.9);           // a step inside the room (the door is on the right wall)
const RUNZ = -11.8;                    // the strip between the sofa back and the window: the teammates run across it
const PHOTO = v3(-8.2, 0, -5.4);       // the side table with the SEASON 1 photo

// ---- helpers (ep907 / ep949) ----
const _m4 = new THREE.Matrix4();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function rs(c) {
  c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ';
  c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.visible = true; }); c.legs.forEach((l) => { l.rotation.set(0, 0, 0); l.visible = true; });
  c.hips.position.y = 2; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.position.y = 0;
}
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y += clamp(a, -lim, lim) * k; c.neck.rotation.x += clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], s = c.root.getWorldScale(v3()).x * QS, a = c.J.ua * s, b = c.J.fa * s, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
// a point in the character's own frame (x outward on that arm's side, y up from the root, z forward)
const side = (c, s, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * c.sx[s], y, z)); };
const handOf = (c, s = 0) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)); };
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.7, 0)); };
function face(c, name, t, ph, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme || undefined }); }
function talk(t, role) { for (const l of ctx.TL.lines) if (l.role === role && t >= l.start && t < l.end + 0.05) return visemeAt(l.text, l.start, l.end + 0.05, t); return null; }
function keys(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 0; i < list.length - 1; i++) {
    const [t0, a] = list[i], [t1, b] = list[i + 1];
    if (t < t1) { const k = smooth(t0, t1, t); return a.isVector3 ? a.clone().lerp(b, k) : lerp(a, b, k); }
  }
  return list[list.length - 1][1];
}

// ---- props ----
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function cyl(r0, r1, h, m, x, y, z, parent, seg = 20) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const PF = new Map();
const PFIDS = ['lounge-sofa-c34b3e', 'armchair-980c7c', 'lounge-drum-table-13d029', 'alcove-bookcase-83894d', 'floor-lamp-f0ba3f', 'table-lamp-e25998', 'floor-houseplant-8fad17',
  'bedside-table-3f2b80', 'kitchen-island-47f4c8', 'office-coffee-machine-9da5e6', 'fridge-freezer-fb9b5a', 'coffee-cup-90be67', 'class-tv-trolley-2f9fa2',
  'office-tower-1538cc', 'art-deco-setback-tower-b3a788', 'postwar-apartment-slab-cee5f9', 'prewar-apartment-house-1081a6', 'rooftop-water-tower-b38362', 'fern-plant-1559b8'];
async function loadPF() { const ldr = new GLTFLoader(); await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { console.warn('pf ' + id, e.message); } })); }
function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}, parent) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = g.scene.clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  (parent || W.scene).add(m); return m;
}
const bbox = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
// place a model so its footprint centre sits at (x, z)
function pfAt(id, x, z, ry = 0, s = 1, y = 0) { const m = pf(id, { x, y, z, ry, s }); const b = bbox(m), c = b.getCenter(v3()); m.position.x += x - c.x; m.position.z += z - c.z; m.position.y += y - b.min.y; m.updateMatrixWorld(true); return m; }

// a cape: a tapered slab hung from the shoulders, swinging with the walk
function cape(col, len = 3.6) {
  const g = new THREE.Group(), m = std(col, { roughness: 0.55, side: THREE.DoubleSide });
  const geo = new THREE.BoxGeometry(2.1, len, 0.08, 8, 8, 1); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (len / 2 - y) / len, x = p.getX(i) * (0.92 + 0.38 * k); p.setX(i, x); p.setZ(i, p.getZ(i) - 0.22 * (x / 1.4) ** 2 + 0.12 * Math.sin(x * 4.5) * k); }
  geo.translate(0, -len / 2, 0); geo.computeVertexNormals();
  const c = new THREE.Mesh(geo, m); c.castShadow = true; g.add(c); g.cloth = c;
  return g;
}
// a chest emblem (canvas decal)
function emblem(c, draw, y = 1.15) {
  const tex = canvasTex(256, 256, draw);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  d.position.set(0, y, 0.505); c.torso.add(d); return d;
}
// a belt
function belt(c, col, buckle) { box(2.06, 0.26, 1.06, std(col, { roughness: 0.4 }), 0, 0.14, 0, c.torso); box(0.42, 0.3, 0.08, std(buckle, { roughness: 0.25, metalness: 0.7 }), 0, 0.14, 0.54, c.torso); }

// the framed SEASON 1 photo: the two of them, younger and brighter, mid-fight, a "S1" corner tag
function photoTex() {
  return canvasTex(512, 640, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fc8ff'); g.addColorStop(0.7, '#ffe2a8'); g.addColorStop(1, '#c98a52'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6a7a8f'; for (let i = 0; i < 7; i++) x.fillRect(i * 78 - 10, 330 - (i % 3) * 60, 64, 400);   // a skyline
    x.fillStyle = '#c98a52'; x.fillRect(0, 520, w, 120);
    const fig = (cx, body, capeC, pose) => {   // a blocky figure
      x.save(); x.translate(cx, 430);
      if (capeC) { x.fillStyle = capeC; x.beginPath(); x.moveTo(-34, -120); x.lineTo(34, -120); x.lineTo(70 * pose, 10); x.lineTo(-40 * pose, 20); x.fill(); }
      x.fillStyle = body; x.fillRect(-36, -120, 72, 80); x.fillRect(-34, -40, 30, 90); x.fillRect(4, -40, 30, 90);
      x.save(); x.translate(36 * pose, -110); x.rotate(-1.1 * pose); x.fillRect(-12, -8, 24, 80); x.restore();
      x.fillStyle = '#f3c99a'; x.fillRect(-26, -178, 52, 52); x.fillStyle = '#111'; x.fillRect(-14, -160, 8, 10); x.fillRect(6, -160, 8, 10);
      x.restore();
    };
    fig(150, '#2f62e8', '#e8312f', 1); fig(360, '#6a2c9a', null, -1);
    x.fillStyle = '#fff3a0'; x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 26 : 58; x.lineTo(255 + Math.cos(a) * r, 300 + Math.sin(a) * r); } x.fill();   // a POW burst between them
    x.fillStyle = '#e8312f'; x.fillRect(16, 16, 150, 74); x.fillStyle = '#fff'; x.font = '900 52px Arial'; x.fillText('S1', 54, 72);
    x.fillStyle = 'rgba(255,235,200,0.10)'; x.fillRect(0, 0, w, h);
  });
}

// ---- the cast (ep907's planted procedural bodies) ----
function bakeLimbs(c) {
  const bake = (m) => { m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix(); };
  [...c.legs, ...c.arms].forEach((g) => g.children.filter((m) => m.isMesh).forEach(bake));
  c.arms.forEach((g) => {
    const m = g.children.filter((x) => x.isMesh)[0]; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    const piece = (y1, y0, k) => m.geometry.clone().translate(0, -(b.min.y + b.max.y) / 2, 0).scale(k, (y1 - y0) / (b.max.y - b.min.y), k).translate(0, (y0 + y1) / 2, 0);
    const lo = m.clone(); lo.geometry = piece(-0.65, -1.37, 0.985); m.geometry = piece(0.13, -0.95, 1); g.add(lo);
  });
  // the legs too (each is one pants box: jointify would put the "knee" at the ankle): a thigh and a shin, so knees bend
  c.legs.forEach((g) => {
    const ms = g.children.filter((x) => x.isMesh); ms.forEach((x) => x.geometry.computeBoundingBox());
    const m = ms.sort((a, b) => (b.geometry.boundingBox.max.y - b.geometry.boundingBox.min.y) - (a.geometry.boundingBox.max.y - a.geometry.boundingBox.min.y))[0], b = m.geometry.boundingBox;
    const piece = (y1, y0, k) => m.geometry.clone().translate(0, -(b.min.y + b.max.y) / 2, 0).scale(k, (y1 - y0) / (b.max.y - b.min.y), k).translate(0, (y0 + y1) / 2, 0);
    const mid = (b.min.y + b.max.y) / 2;
    const lo = m.clone(); lo.geometry = piece(mid + 0.02, b.min.y, 0.985); m.geometry = piece(b.max.y, mid - 0.02, 1); g.add(lo);
  });
}
const _bc = new THREE.Vector3();
function lowY(list) {
  let lo = 1e9;
  for (const m of list) { m.updateMatrixWorld(true); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); }
  return lo;
}
function soleY(c) { c.root.updateMatrixWorld(true); const list = []; c.legs.forEach((l) => l.traverse((m) => { if (m.isMesh) list.push(m); })); return lowY(list); }
function plant(c, floor = 0) { const d = soleY(c) - floor; c.root.position.y -= d; c.root.updateMatrixWorld(true); }
function contactShadows(scene) {
  const tex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const list = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: '#120a06', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = -1; m.visible = false; scene.add(m); list.push(m); }
  return (cs) => {
    let n = 0; list.forEach((m) => { m.visible = false; });
    for (const c of cs) {
      if (!c.root.visible) continue;
      c.legs.forEach((l) => { const p = l.localToWorld(v3(0, -2, 0.07)), m = list[n++]; const h = Math.max(0, p.y); m.visible = true; m.position.set(p.x, 0.04, p.z); m.scale.setScalar(1).multiply(v3(2.0, 1, 2.4)); m.rotation.y = c.root.rotation.y; m.material.opacity = 0.8 * (1 - clamp(h / 1.5)); });
    }
  };
}
function castOf(spec, cache, noHair = false) {
  const c = makeCharacter({ caustic: false, scale: QS, ...spec });
  c.neck.children.filter((m) => m.isMesh && m.geometry.type === 'PlaneGeometry').forEach((m) => { m.visible = false; m.userData.off = true; });
  if (noHair) c.neck.children.filter((m) => m.isMesh && m !== c.head && m.geometry.type !== 'PlaneGeometry').forEach((m) => { m.visible = false; });
  c.lid = null;
  attachAlti(c, [c.head], { ...spec, alti: true }, cache);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  bakeLimbs(c); jointify(c);
  W.scene.add(c.root);
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  return c;
}
// a walk cycle on the spot (legs, arms, a bob); the root is placed by the caller, the soles planted after
function walkPose(c, ph, amp = 1) {
  const s = Math.sin(ph);
  c.legs[0].rotation.x = s * 0.62 * amp; c.legs[1].rotation.x = -s * 0.62 * amp;
  c.knee?.forEach((k, i) => { k.rotation.x = Math.max(0, (i ? s : -s)) * 0.7 * amp; });
  c.torso.rotation.x = 0.06 * amp; c.torso.rotation.y = s * 0.07 * amp;
}
function swingArms(c, ph, amp = 1) {
  const s = Math.sin(ph);
  for (const k of [0, 1]) reach(c, k, side(c, k, 1.25, 2.55 + Math.abs(s) * 0.15 * amp, (k ? s : -s) * 0.9 * amp), v3(c.sx[k] * 0.3, -1, -0.6));
}
function runPose(c, ph) {
  const s = Math.sin(ph);
  c.legs[0].rotation.x = s * 1.05; c.legs[1].rotation.x = -s * 1.05;
  c.knee?.forEach((k, i) => { k.rotation.x = Math.max(0, (i ? s : -s)) * 1.3 + 0.2; });
  c.torso.rotation.x = 0.32;
  for (const k of [0, 1]) reach(c, k, side(c, k, 1.1, 3.0 + (k ? -s : s) * 0.5, (k ? s : -s) * 1.5 + 0.5), v3(c.sx[k] * 0.3, -1, -0.8));
}

// ---- the villain (seated on the sofa, facing +z) ----
function vSeat(c) {
  c.root.position.copy(V0); c.root.rotation.y = 0;
  c.hips.position.y = 2.4;
  c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2 + 0.12; });
  c.root.updateMatrixWorld(true);
  const list = []; c.legs.forEach((l) => l.children.filter((m) => m.isMesh).forEach((m) => list.push(m)));
  c.hips.position.y += (W.seatY + 0.03 - lowY(list)) / QS;
  c.knee?.forEach((k) => { k.rotation.x = qn('ks', 1) * (Math.PI / 2 - 0.22); });
  c.torso.rotation.x = -0.3;   // leaning back into the cushions
}
function poseV(t) {
  const c = W.vx; rs(c); vSeat(c);
  // the cross-legged lounge: the right ankle over the left knee is too much for these blocks: knees apart, relaxed
  c.legs[0].rotation.z = 0.08; c.legs[1].rotation.z = -0.08;
  const lean = keys([[0, -0.3], [T.l2, -0.3], [T.l2 + 0.25, -0.12], [T.learned, -0.14], [T.damn + 0.2, -0.32], [T.l3, -0.32], [T.l4, -0.32], [T.l4 + 0.3, -0.14], [T.good, -0.14], [T.think, -0.24], [T.remind + 0.4, -0.34], [20, -0.34]], t);
  c.torso.rotation.x = lean;
  c.root.updateMatrixWorld(true);
  const mug = (s) => side(c, s, 1.15, 2.95, 1.25);
  const lip = (s) => side(c, s, 0.42, 4.55, 1.05);
  const back = (s) => side(c, s, 2.3, 4.0, -0.75);      // the hand along the sofa back
  const wag = (s) => side(c, s, 1.1, 4.25, 1.7).add(v3(Math.sin(t * 15) * 0.35 * c.sx[s], 0, 0));
  const thumb = (s) => side(c, s, 1.5, 5.4, -0.6);      // the thumb over his shoulder: the window
  const palm = (s) => side(c, s, 1.7, 3.8, 1.4);
  const knee = (s) => side(c, s, 0.75, 2.75, 1.35);     // the hand resting on his knee
  // right hand (0): the mug. left hand (1): the gestures
  let r = keys([[0, mug(0)], [0.5, mug(0)], [0.85, lip(0)], [1.6, lip(0)], [2.0, mug(0)], [9.0, mug(0)]], t);
  if (t > 9) r = keys([[9.0, mug(0)], [T.remind - 0.35, mug(0)], [T.remind + 0.1, lip(0)], [T.old - 0.1, lip(0)], [T.old + 0.3, mug(0)], [20, mug(0)]], t);
  let l = keys([[0, back(1)], [T.l2 - 0.05, back(1)], [T.nono + 0.15, wag(1)], [T.still - 0.05, wag(1)], [T.still + 0.25, palm(1)], [T.learned - 0.05, palm(1)], [T.learned + 0.3, back(1)],
    [T.l4 + 0.1, back(1)], [T.l4 + 0.45, palm(1)], [T.s5 - 0.3, palm(1)], [T.s5 + 0.05, thumb(1)], [T.good + 0.3, thumb(1)], [T.good + 0.7, palm(1)], [T.think - 0.1, palm(1)], [T.think + 0.4, knee(1)], [20, knee(1)]], t);
  reach(c, 0, r, v3(c.sx[0] * 0.9, -1, -0.2)); reach(c, 1, l, v3(c.sx[1] * 0.9, -0.6, -0.6));
  // the mug in his hand
  W.mug.position.copy(handOf(c, 0)).add(v3(0.5, -0.32, 0.05)); W.mug.rotation.set(0, Math.PI, 0);   // the hand on the handle (at -x after the turn)
  if (t > 0.7 && t < 1.8) W.mug.rotation.z = -0.6 * smooth(0.7, 0.9, t) * (1 - smooth(1.55, 1.8, t));
  if (t > T.remind - 0.2 && t < T.old + 0.3) W.mug.rotation.z = -0.6 * smooth(T.remind - 0.2, T.remind + 0.1, t) * (1 - smooth(T.old - 0.1, T.old + 0.3, t));
  // where he looks: the hero; over his shoulder at the window on "season 5"; at the big guy when patted
  const hero = headP(W.hero);
  lookAtP(c, hero, 0.85);
  if (t > T.s5 - 0.1 && t < T.good + 0.2) { c.neck.rotation.y += c.sx[1] * 0.6 * smooth(T.s5 - 0.1, T.s5 + 0.2, t) * (1 - smooth(T.good - 0.15, T.good + 0.2, t)); }
  if (t > T.think + 0.2 && t < T.remind) c.neck.rotation.y += -0.5 * smooth(T.think + 0.2, T.think + 0.5, t) * (1 - smooth(T.remind - 0.4, T.remind, t));
  if (t > T.remind - 0.3 && t < T.old) c.neck.rotation.x -= 0.25 * smooth(T.remind - 0.3, T.remind, t);   // sipping
  if (t > 0.75 && t < 1.7) c.neck.rotation.x -= 0.25;   // sipping
  // faces: smug sipping; "no, no" smirk; the troll face on "I haven't learned a damn thing"; bored; smug; happy remembering
  let fc = 'smug';
  if (t < T.l2) fc = t < 1.75 ? 'smug' : 'neutral';
  else if (t < T.learned - 0.05) fc = 'smirk';
  else if (t < T.l3 - 0.1) fc = 'trolle';
  else if (t < T.l4) fc = 'bored';
  else if (t < T.good) fc = 'smug';
  else if (t < T.think) fc = 'neutral';
  else fc = 'grin';
  const vis = talk(t, 'villain');
  face(c, fc, t, 0.45, { viseme: fc === 'trolle' ? undefined : vis });
  c.root.updateMatrixWorld(true);
}

// ---- the hero ----
function heroRoot(t) {   // walks in from the door, stops at H1
  const a = smooth(0, 1.35, t);
  const p = H0.clone().lerp(H1, Math.min(1, t / 1.35)); p.lerp(H1, a * 0.0);
  return p;
}
function poseH(t) {
  const c = W.hero; rs(c);
  const WK = 0.8, walkU = clamp(t / WK), walking = walkU < 1;
  const p = H0.clone().lerp(H1, walkU < 1 ? walkU - Math.sin(walkU * Math.PI * 2) * 0.0 : 1);
  c.root.position.copy(p);
  const face0 = yawTo(H1, V0);
  c.root.rotation.y = walking ? lerp(yawTo(H0, H1), face0, smooth(0.35, WK, t)) : face0;
  // turning to the window on "season 5" (his body), back on "bigger problems"
  if (t > T.s5) c.root.rotation.y += -0.55 * smooth(T.s5 + 0.1, T.s5 + 0.5, t) * (1 - smooth(T.good + 0.6, T.good + 1.0, t));
  const ph = t * 8.2;
  if (walking) walkPose(c, ph, 1 - smooth(0.5, WK, t)); else c.torso.rotation.x = 0.02;
  // the double take: a stop with a lean back
  c.torso.rotation.x += -0.16 * smooth(0.05, 0.3, t) * (1 - smooth(1.6, 2.1, t));
  c.root.updateMatrixWorld(true);
  const vh = headP(W.vx);
  const rest = (s) => side(c, s, 1.25, 2.45, 0.15);
  const point = (s) => { c.root.updateMatrixWorld(true); const sh = c.arms[s].getWorldPosition(v3()); return sh.add(vh.clone().sub(sh).normalize().multiplyScalar(3.4)); };
  const open = (s) => side(c, s, 1.9, 3.55, 1.25);
  const hip = (s) => side(c, s, 1.35, 2.3, 0.25);
  if (walking) swingArms(c, ph, 1 - smooth(0.45, WK, t));
  else {
    const r = keys([[WK, rest(0)], [WK + 0.15, point(0)], [2.85, point(0)], [3.2, rest(0)], [T.l3 - 0.2, rest(0)], [T.l3 + 0.15, hip(0)], [T.what - 0.15, hip(0)], [T.what + 0.15, open(0)], [T.l4 - 0.05, open(0)], [T.l4 + 0.35, hip(0)], [20, hip(0)]], t);
    const l = keys([[WK, rest(1)], [T.l3 - 0.2, rest(1)], [T.l3 + 0.15, hip(1)], [T.what - 0.15, hip(1)], [T.what + 0.15, open(1)], [T.l4 - 0.05, open(1)], [T.l4 + 0.35, hip(1)], [20, hip(1)]], t);
    const fl = (k) => v3(c.sx[k] * 0.8, -1, -0.4);
    reach(c, 0, r, fl(0)); reach(c, 1, l, fl(1));
  }
  plant(c, 0);
  // where he looks
  lookAtP(c, vh, 0.9);
  if (t < 0.4) c.neck.rotation.y += Math.sin(t / 0.4 * Math.PI) * 0.3;   // the double take
  if (t > T.s5 + 0.1 && t < T.good + 0.9) { const k = smooth(T.s5 + 0.1, T.s5 + 0.45, t) * (1 - smooth(T.good + 0.5, T.good + 0.9, t)); c.neck.rotation.y += 0.45 * k; c.neck.rotation.x -= 0.18 * k; }
  if (t > T.remind - 0.1 && t < T.old + 0.2) c.neck.rotation.y += 0.25 * Math.sin((t - T.remind) * 3);
  // the cape sways with the walk
  W.heroCape.rotation.x = 0.12 + (walking ? 0.22 + Math.sin(ph * 2) * 0.05 : 0.04 + Math.sin(t * 1.3) * 0.02) + 0.1 * smooth(T.s5, T.s5 + 0.3, t) * (1 - smooth(T.good, T.good + 0.5, t));
  // faces
  let fc = 'neutral';
  if (t < 1.75) fc = 'shocked'; else if (t < T.l2) fc = 'surprised';
  else if (t < T.l3 - 0.2) fc = t < T.learned ? 'surprised' : 'skeptic';
  else if (t < T.l4) fc = 'skeptic';
  else if (t < T.s5 + 0.1) fc = 'skeptic';
  else if (t < T.good + 0.6) fc = 'scared';
  else if (t < T.think) fc = 'nervous';
  else if (t < T.old - 0.3) fc = 'skeptic'; else fc = 'bored';
  const vis = talk(t, 'hero');
  face(c, fc, t, 0.15, { viseme: vis, noBlink: t < 0.5 });
  c.root.updateMatrixWorld(true);
}
// ---- the teammates: two sprint past the window to the fight; the big one pats the villain's shoulder on his way out ----
const RUN = [{ k: 'speed', t0: T.good - 0.15, dur: 2.0, x0: 16, x1: -19, z: RUNZ }, { k: 'girl', t0: T.good + 0.35, dur: 2.3, x0: 16, x1: -19, z: RUNZ - 1.3 }];
function poseRunner(c, rn, t) {
  rs(c);
  const u = (t - rn.t0) / rn.dur;
  c.root.visible = u > -0.02 && u < 1.02;
  if (!c.root.visible) return;
  c.root.position.set(lerp(rn.x0, rn.x1, clamp(u)), 0, rn.z); c.root.rotation.y = -Math.PI / 2;
  runPose(c, t * 14 + rn.t0);
  plant(c, 0);
  c.root.position.y += Math.abs(Math.sin(t * 14 + rn.t0)) * 0.35;   // the flight phase of the stride
  lookAtP(c, v3(-40, 8, -40), 0.6);
  face(c, rn.k === 'girl' ? 'focused' : 'angry', t, 0.2 + rn.dur);
  c.root.updateMatrixWorld(true);
}
// the big guy: in from the right behind the sofa, a stop, the pat, then on to the left
function poseBig(t) {
  const c = W.big; rs(c); c.root.scale.setScalar(1.15);
  const a = T.good + 0.6, stop = T.think + 0.3, go = T.remind + 0.15;
  c.root.visible = t > a - 0.05;
  if (!c.root.visible) return;
  const P0 = v3(19, 0, -9.0), P1 = v3(V0.x + 2.5, 0, -9.0), P2 = v3(-21, 0, -9.0);
  let p, walking = true, ph = t * 6.5;
  if (t < stop) p = P0.clone().lerp(P1, smooth(a, stop, t) * 0.2 + clamp((t - a) / (stop - a)) * 0.8);
  else if (t < go) { p = P1.clone(); walking = false; }
  else p = P1.clone().lerp(P2, clamp((t - go) / 2.6));
  c.root.position.copy(p);
  const toV = yawTo(p, V0);
  c.root.rotation.y = walking ? (t < stop ? -Math.PI / 2 : -Math.PI / 2) : lerp(-Math.PI / 2, toV, 0.75);
  if (walking) walkPose(c, ph, 1); else c.torso.rotation.x = 0.18;
  c.root.updateMatrixWorld(true);
  if (walking) swingArms(c, ph, 1);
  else {
    // the pat: his left hand over the sofa back onto the villain's right shoulder, two little pats
    W.vx.root.updateMatrixWorld(true);
    const sh = W.vx.arms[1].getWorldPosition(v3()).add(v3(0, 0.62, -0.15));
    const pat = Math.max(0, Math.sin((t - stop - 0.3) * 10)) * 0.26 * (t > stop + 0.3 && t < stop + 1.25 ? 1 : 0);
    const tgt = sh.clone().add(v3(0, pat, 0));
    const hold = side(c, 1, 1.3, 2.4, 0.3);
    reach(c, 1, hold.lerp(tgt, smooth(stop, stop + 0.25, t) * (1 - smooth(go - 0.25, go, t))), v3(c.sx[1] * 0.6, -1, -0.5));
    reach(c, 0, side(c, 0, 1.3, 2.4, 0.2), v3(c.sx[0], -1, -0.3));
  }
  plant(c, 0);
  lookAtP(c, headP(W.vx), walking ? 0.2 : 0.8);
  face(c, walking ? 'focused' : 'grin', t, 0.9);
  c.root.updateMatrixWorld(true);
}

// ---- shots (9:16; the vertical first: medium shots, singles waist-up with headroom, groups wider) ----
function shots() {
  const S0 = [], add = (name, t0, f) => S0.push({ name, t0: () => t0(), f, t1: () => 0 });
  // A: the hero walks in; a slow track with him, the villain's couch on the left edge, the window behind
  add('enter', () => 0, (u, t) => { const a = smooth(0, T.l2, t); return { pos: v3(lerp(V0.x - 4.2, V0.x - 3.6, a), lerp(8.4, 8.1, a), lerp(V0.z - 6.6, V0.z - 6.0, a)), look: v3(lerp(H1.x - 1.6, H1.x - 2.3, a), 2.9, H1.z - 0.6), fov: 52 }; });
  // B: the villain on the couch, over the hero's shoulder; the burning city in the window behind him
  add('v1', () => T.l2 - 0.12, (u) => { const h = headP(W.vx); return { pos: h.clone().add(v3(lerp(5.8, 5.2, u), 0.4, lerp(11.5, 10.2, u))), look: h.clone().add(v3(0.2, -1.6, 0)), fov: 58 }; });
  // C: the hero, from beside the villain (the kitchen and the door behind him)
  add('h2', () => T.l3 - 0.1, (u) => { const h = headP(W.hero); return { pos: h.clone().add(v3(lerp(-7.4, -6.8, u), 0.2, lerp(-6.2, -5.6, u))), look: h.clone().add(v3(0, -1.5, 0)), fov: 56 }; });
  // D: "I'm a season 1 villain. This is season 5.": on him, then the camera rises and swings over his shoulder to the window
  add('season', () => T.l4 - 0.1, (u, t) => { const h = W.vHead0; const a = smooth(T.s5 - 0.1, T.s5 + 0.75, t), push = smooth(T.l4, T.s5, t);
    const pos = h.clone().add(v3(lerp(lerp(4.2, 3.6, push), 3.4, a), lerp(0.4, -0.3, a), lerp(lerp(10.6, 9.6, push), 10.2, a)));
    const out = h.clone().add(v3(0.1, -1.6, 0)).lerp(W.dragon.at(W.dragon.root), 0.055);
    return { pos, look: h.clone().add(v3(0.1, -1.6, 0)).lerp(out, a), fov: lerp(58, 64, a) }; });
  // E: "The good guys have bigger problems than me": wide, the room and the window; the two sprint past behind the sofa
  add('wide', () => T.good - 0.25, (u) => ({ pos: v3(lerp(3.2, 2.2, u), lerp(7.4, 7.1, u), lerp(22.5, 21.0, u)), look: v3(-0.5, 4.9, -6), fov: 62 }));
  // F: "I think they kinda like me hanging around...": the big guy's pat, a two-shot from the front
  add('pat', () => T.think - 0.05, (u) => { const h = W.vHead0; return { pos: h.clone().add(v3(lerp(-3.6, -2.8, u), 1.1, lerp(11.8, 10.6, u))), look: h.clone().add(v3(1.7, -0.4, -1.6)), fov: 62 }; });
  // G: "...the good old days": the push-in on the SEASON 1 photo
  add('photo', () => T.old - 0.25, (u, t) => { const p = W.photoC; const a = smooth(T.old - 0.25, T.end, t); return { pos: p.clone().add(v3(lerp(3.4, 1.6, a), lerp(1.4, 0.55, a), lerp(6.6, 3.0, a))), look: p.clone().add(v3(0, lerp(-0.4, 0, a), 0)), fov: 50 }; });
  S0.sort((a, b) => a.t0() - b.t0());
  S0.forEach((x, i) => { if (S0[i + 1]) { const nx = S0[i + 1]; x.t1 = () => nx.t0(); } }); S0[S0.length - 1].t1 = () => ctx.dur + 1; return S0;
}

// ---- the frame ----
function renderAt(t) {
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  poseH(t); poseV(t); RUN.forEach((rn, i) => poseRunner(W.runners[i], rn, t)); poseBig(t);
  W.vHead = headP(W.vx);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.contact([W.hero, W.big, ...W.runners]);
  outside(t);
  // the hero's rim lights follow the camera (warm-pink and soft blue, gentle)
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x);
    W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  // particles: dust motes in the lamp light; embers drifting past the window outside; the dragon's fire; smoke columns
  const dl = [];
  for (let i = 0; i < 30; i++) { const ph = R(i) * 40; dl.push({ t0: -ph, pos: v3((R(i + 1) - 0.5) * 30, 1 + R(i + 2) * 10, -9 + (R(i + 3) - 0.2) * 18), vel: v3((R(i + 4) - 0.5) * 0.25, 0.08, (R(i + 5) - 0.5) * 0.2), size: 0.06, grow: 0, dur: 1e9, color: '#ffd9a0', alpha: 0.5, rise: 0 }); }
  for (let i = 0; i < 36; i++) { const per = 5 + R(i + 70) * 4, t0 = Math.floor((t + R(i + 71) * per) / per) * per - R(i + 71) * per; dl.push({ t0, pos: v3((R(i + 72) - 0.5) * 60, -2 + R(i + 73) * 6, -22 - R(i + 74) * 30), vel: v3(2 + R(i + 75) * 2, 3, 0), size: 0.22, grow: 0, dur: per, color: '#ffb050', alpha: 0.95, rise: 2.2 }); }
  for (let j = 0; j < 5; j++) { const src = W.fires[j]; for (let i = 0; i < 9; i++) { const per = 6, t0 = Math.floor((t + i * per / 9) / per) * per - i * per / 9; dl.push({ t0, pos: src.clone().add(v3((R(i + j * 9) - 0.5) * 8, 0, 0)), vel: v3(6, 10, 0), size: 26, grow: 2.2, dur: per, color: '#3a2a26', alpha: 0.55, rise: 9 }); } }
  // the fire breath on "season 5"
  const fb = T.s5 + 0.25;
  if (t > fb && t < fb + 2.6) { const m = W.dragon.at(W.dragon.head || W.dragon.root); for (let i = 0; i < 36; i++) { const t0 = fb + i * 0.04; dl.push({ t0, pos: m.clone(), vel: v3(-22 - R(i) * 8, -34 - R(i + 1) * 10, 18 + R(i + 2) * 10), size: 8 + R(i + 3) * 6, grow: 3.2, dur: 1.1, color: i % 3 ? '#ffb347' : '#ff6a1c', alpha: 0.95, rise: 4 }); } }
  W.smoke.set(t, dl);
  vfx(t, sh);
  colourAt(t);
  frame(ctx, t, sh, { steady: false, shake: 0, shadowSpan: 40, capT: t });
  return sh.name;
}
// the city: the dragon circling, its fire, a flash in the windows
function outside(t) {
  const D = W.dragon; D.set(t * 0.9);
  D.root.position.set(lerp(170, -150, t / 17.8), 30 + Math.sin(t * 0.9) * 4, -270 + Math.sin(t * 0.3) * 15);
  D.root.rotation.set(0.05, -Math.PI / 2 + qn('dry', 0), 0);
  const fb = T.s5 + 0.25, f = t > fb ? Math.max(0, 1 - (t - fb) / 1.8) * smooth(fb, fb + 0.15, t) : 0;
  W.fireLight.intensity = W.fireBase * (1 + 0.15 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23)) * (1 + 1.6 * f);
  W.glow.forEach((g, i) => { g.material.opacity = 0.75 + 0.2 * Math.sin(t * (2 + i) + i); });
}
function colourAt(t) {
  if (Q.get('nocm')) return W.cm.set({ mono: 0 });
  // "the good old days": the room drains to a warm sepia; only the SEASON 1 photo keeps its colour
  const a = t - T.old;
  if (a > 0) return W.cm.set({ mono: smooth(0, 0.35, a) * 0.85, contrast: 1.12, only: [W.photo], keepSat: 1.25, tint: '#ffcf8a', tintAmt: 0.45 });
  return W.cm.set({ mono: 0 });
}
function vfx(t, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  if (im.uChroma) im.uChroma.value = 0;   // no colour split (it doubles edges: ghosting)
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  // a focus pulse on the troll face and on the dragon's fire; one impact frame on "season 5"'s flash
  const focus = Math.max(f(T.learned - 0.02, 0.45, 0.6), f(T.s5 + 0.3, 0.6, 0.55));
  let cx = 0.5, cy = 0.42;
  if (sh.name === 'v1' || sh.name === 'season') { const p = (sh.name === 'season' && t > T.s5 + 0.2 ? W.dragon.at(W.dragon.root) : W.vHead).clone().project(ctx.camera); cx = clamp(p.x * 0.5 + 0.5, 0.2, 0.8); cy = clamp(0.5 - p.y * 0.5, 0.2, 0.8); }
  W.afx.set(t, { focus, streak: 0, angle: 0, cx, cy, impact: 0 });
}

export async function setup() {
  ctx = await initStage('ep1011', { look: 'pro' });
  ctx.capFade = false;
  try { const b = await (await fetch('/build/ep1011/beats.json')).json(); T = { ...T, ...b }; } catch (e) { console.warn('beats.json', e.message); }
  RUN[0].t0 = T.good - 0.15; RUN[1].t0 = T.good + 0.35;
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  // OddTilt-style word captions: one word, white, bold, black outline; the key words yellow
  Object.assign(ctx.cap.style, { fontSize: '96px', top: '1360px', webkitTextStroke: '15px #000', paintOrder: 'stroke fill', textShadow: '0 7px 0 rgba(0,0,0,0.45)', letterSpacing: '1px', fontWeight: '900', color: '#ffffff' });
  { const st = document.createElement('style'); st.textContent = '#cap .yellow { color: #ffd23a; } #cap .red { color: #ff5a3a; }'; document.head.appendChild(st); }
  await Promise.all([loadAlti(['neutral', 'grin', 'surprised', 'shocked', 'skeptic', 'scared', 'nervous', 'bored', 'smug', 'smirk', 'focused', 'angry', 'trolle', 'blink']), loadPF()]);
  W.dragon = await loadDragon(qn('dspan', 95)); scene.add(W.dragon.root);
  // ---- light: the warm recipe (ep850 flag): an amber key, warm bounce, the city's fire as a rim through the window ----
  W.ENV = { ...DAY, ...P({ top: '#2a3a6a', horizon: '#ff9a5a', haze: '#d89a7a', sunColor: '#ffc890', hemiSky: '#9aa8c8', hemiGround: '#5a4a3a' }),
    sunDir: v3(0.25, 0.5, -0.9), sunI: qn('sun', 1.4), sunDisc: 0, hemiI: qn('hem', 0.42), amb: 0.05, envI: 0.3, bounce: 0.3, exposure: qn('ex', 1.2),
    bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
  applyEnv(ctx, W.ENV);
  W.rims = [new THREE.DirectionalLight('#ff8a5c', 0.55), new THREE.DirectionalLight('#7fb6ff', 0.35)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  buildRoom(scene);
  buildCity(scene);
  // ---- the cast ----
  U.skinGlow = 0.12;
  const cache = {};
  W.hero = castOf({ skin: '#f1c9a0', shirt: '#2f62e8', sleeves: '#2f62e8', pants: '#2449b8', shoes: '#e8312f', hair: '#f2c94a', hairStyle: 'spiky' }, cache);
  emblem(W.hero, (x, w) => { x.fillStyle = '#ffd23a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 46 : 112; x.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } x.fill(); x.strokeStyle = '#b8860b'; x.lineWidth = 8; x.stroke(); });
  belt(W.hero, '#ffd23a', '#e8312f');
  W.heroCape = cape('#e8312f', 3.7); W.heroCape.position.set(0, 1.95, -0.56); W.hero.torso.add(W.heroCape);
  W.vx = castOf({ skin: '#e2b896', shirt: '#5a2486', sleeves: '#5a2486', pants: '#2a1640', shoes: '#18101f', hair: '#14101a', hairStyle: 'short' }, cache);
  emblem(W.vx, (x, w) => { x.fillStyle = '#4fe08a'; x.font = '900 190px Arial'; x.textAlign = 'center'; x.fillText('V', w / 2, 200); x.strokeStyle = '#0f3a22'; x.lineWidth = 6; x.strokeText('V', w / 2, 200); });
  belt(W.vx, '#1a1020', '#4fe08a');
  // his high collar: two flared panels behind the head (they stop short of the head: no clipping)
  { const m = std('#3a1458', { roughness: 0.5, side: THREE.DoubleSide }), mi = std('#4fe08a', { roughness: 0.4, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const p = box(0.9, 1.25, 0.08, m, s * 0.62, 2.45, -0.5, W.vx.torso); p.rotation.set(-0.25, s * 0.45, 0); const q = box(0.78, 1.1, 0.02, mi, s * 0.6, 2.44, -0.44, W.vx.torso); q.rotation.copy(p.rotation); } }
  W.runners = [
    castOf({ skin: '#c98e62', shirt: '#22b45a', sleeves: '#22b45a', pants: '#1a7a3e', shoes: '#ffd23a', hair: '#1a1410', hairStyle: 'short' }, cache),
    castOf({ skin: '#f3d2b4', shirt: '#ff4f9a', sleeves: '#ff4f9a', pants: '#2c2c48', shoes: '#ffffff', hair: '#7a3a1e', hairStyle: 'ponytail', female: true, tie: '#ffd23a' }, cache)];
  emblem(W.runners[0], (x, w) => { x.fillStyle = '#ffd23a'; x.beginPath(); x.moveTo(150, 20); x.lineTo(70, 140); x.lineTo(130, 140); x.lineTo(100, 236); x.lineTo(190, 100); x.lineTo(130, 100); x.closePath(); x.fill(); });
  W.big = castOf({ skin: '#f0c49a', shirt: '#ff8a1c', sleeves: '#ff8a1c', pants: '#4a3a2a', shoes: '#2a2018', hair: '#6a4a2a', hairStyle: 'short' }, cache);
  W.big.root.scale.setScalar(1.12);
  box(0.8, 0.25, 0.05, std('#f4f0e6'), 0.35, 1.35, 0.52, W.big.torso).rotation.z = 0.5;   // a bandage on his chest from the last fight
  W.mug = new THREE.Group(); cyl(0.26, 0.23, 0.55, std('#e8312f', { roughness: 0.35 }), 0, 0.27, 0, W.mug); { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16), std('#e8312f')); hd.position.set(0.3, 0.3, 0); W.mug.add(hd); }
  scene.add(W.mug);
  W.contact = contactShadows(scene);
  W.smoke = smoke(scene, 170);
  W.afx = installActionFX(ctx);
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  // head anchors for the shots
  poseV(0); W.vHead0 = headP(W.vx);
  W.shots = shots();
  // checks: soles on the floor, the villain on the seat
  for (const t of [0.5, 1.6, 8.0, 12.5]) { poseH(t); console.warn(`hero soles t=${t}: ${soleY(W.hero).toFixed(3)}`); }
  for (const t of [0.5, 4.6, 11.0, 15.0]) { poseV(t); const list = []; W.vx.legs.forEach((l) => l.children.filter((m) => m.isMesh).forEach((m) => list.push(m))); console.warn(`villain t=${t}: thighs' underside ${lowY(list).toFixed(2)} seat ${W.seatY.toFixed(2)}`); }
  ctx.renderer.compile(scene, camera);
  window.__ep1011 = { W, THREE, ctx, T };
  console.warn('ep1011 beats ' + JSON.stringify(T));
  console.warn('ep1011 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), T.learned + 0.4, {});
}

function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g); W.room = g;
  const Wd = 40, D = 40, H = 15, ZC = 5;   // z from -15 (the window) to 25
  // floor: warm oak planks; walls: a warm cream plaster with a deep teal accent wall; a wood ceiling
  const wood = canvasTex(1024, 1024, (x, w, h) => { for (let i = 0; i < 16; i++) { const c = ['#9a6a40', '#a5744a', '#8d5f38', '#b07c50'][i % 4]; x.fillStyle = c; x.fillRect(0, i * 64, w, 64); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, i * 64, w, 3); x.fillRect(((i * 397) % 900), i * 64, 3, 64); }
    for (let k = 0; k < 2200; k++) { x.fillStyle = `rgba(${R(k) > 0.5 ? '255,220,180' : '30,15,5'},0.06)`; x.fillRect(R(k + 1) * w, R(k + 2) * h, 40 + R(k + 3) * 120, 1.5); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 2.4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5 })); fl.position.z = ZC; fl.receiveShadow = true; g.add(fl);
  // a big rug under the sofa and table
  const rugT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8a2f2a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8b45a'; x.lineWidth = 14; x.strokeRect(30, 30, w - 60, h - 60); x.lineWidth = 5; x.strokeRect(60, 60, w - 120, h - 120);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#c7653a' : '#5a1f2a'; x.beginPath(); x.arc(110 + i * 58, 110 + j * 58, 14, 0, 7); x.fill(); } });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(17, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rugT, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 })); rug.position.set(-2, 0.02, -1.5); rug.receiveShadow = true; g.add(rug);
  const plaster = std('#e8e0d2', { roughness: 0.9 }), teal = std('#1f5a5e', { roughness: 0.85 }), trim = std('#5a3a24', { roughness: 0.6 });
  // the back wall: a big window opening (x -14..14, y 2..13.4) with mullions, no glass
  const bw = (w, h, x, y) => box(w, h, 0.6, plaster, x, y, -15, g);
  bw(6, H, -17, H / 2); bw(6, H, 17, H / 2); bw(28, 2, 0, 1); bw(28, H - 13.4, 0, (13.4 + H) / 2);
  const mull = std('#2a2220', { roughness: 0.45, metalness: 0.4 });
  for (const x of [-14, -7, 0, 7, 14]) box(0.35, 11.4, 0.5, mull, x, 7.7, -15, g);
  for (const y of [2, 13.4, 9.2]) box(28.3, 0.3, 0.5, mull, 0, y, -15, g);
  box(28.6, 0.25, 1.4, trim, 0, 2.05, -14.5, g);   // the sill
  box(0.6, H, D, teal, -Wd / 2, H / 2, ZC, g);   // the left wall: the accent
  box(0.6, H, D, plaster, Wd / 2, H / 2, ZC, g);
  box(Wd, H, 0.6, plaster, 0, H / 2, 25, g);
  // the right wall's door (open: a dark doorway with a frame), where the hero comes in
  box(0.7, 9, 5.6, std('#2a1c14'), Wd / 2 - 0.05, 4.5, 6.5, g); box(0.8, 0.5, 6.4, trim, Wd / 2 - 0.1, 9.2, 6.5, g);
  for (const s of [-1, 1]) box(0.8, 9.2, 0.4, trim, Wd / 2 - 0.1, 4.6, 6.5 + s * 3.0, g);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(Math.PI / 2), std('#b08a64', { roughness: 0.8 })); ceil.position.set(0, H, ZC); g.add(ceil);
  for (let i = -3; i <= 3; i++) box(0.5, 0.6, D, std('#6a4630'), i * 6, H - 0.3, ZC, g);   // beams
  box(Wd, 0.6, 0.3, trim, 0, 0.3, 24.6, g);
  // ---- furniture ----
  const sofa = pfAt('lounge-sofa-c34b3e', V0.x, V0.z - 1.55, 0, 1.25);
  const sb = bbox(sofa), ssz = sb.getSize(v3()); console.warn('sofa size ' + ssz.toArray().map((x) => x.toFixed(2)).join(',') + ' top ' + sb.max.y.toFixed(2));
  W.sofa = sofa;
  { sofa.updateMatrixWorld(true); const hs = new THREE.Raycaster(v3(V0.x, 20, V0.z + 0.2), v3(0, -1, 0)).intersectObject(sofa, true); W.seatY = hs.length ? hs[0].point.y : 2.0; console.warn('seat hits ' + hs.slice(0, 3).map((h) => h.point.y.toFixed(2)).join(' ')); }
  pfAt('lounge-drum-table-13d029', V0.x, 1.3, 0, 1.3);
  pfAt('armchair-980c7c', -12.2, -1.2, 0.9, 1.25);
  pfAt('bedside-table-3f2b80', PHOTO.x, PHOTO.z, 0, 1.25);
  pfAt('floor-lamp-f0ba3f', 4.6, -7.2, 0, 1.3);
  pfAt('alcove-bookcase-83894d', -19.0, 6.5, Math.PI / 2, 1.2);
  pfAt('floor-houseplant-8fad17', -17.6, -12.5, 0, 1.4);
  pfAt('fern-plant-1559b8', 17.5, -12.5, 0, 1.4);
  pfAt('kitchen-island-47f4c8', 12.0, -3.5, Math.PI / 2, 1.2);
  { const ib = bbox(W.scene.children[W.scene.children.length - 1]); pfAt('office-coffee-machine-9da5e6', 12.0, -4.6, -Math.PI / 2, 1.1, ib.max.y); }
  pfAt('fridge-freezer-fb9b5a', 18.5, -4.0, -Math.PI / 2, 1.2);
  pfAt('class-tv-trolley-2f9fa2', -14.5, 9.5, 2.3, 1.3);
  // the SEASON 1 photo in a gold frame on the side table, turned to the room
  { const top = bbox(W.scene.children.find((o) => o.position && Math.abs(o.position.x - PHOTO.x) < 2 && Math.abs(o.position.z - PHOTO.z) < 2) || g).max.y || 2.4;
    const ph = new THREE.Group(); ph.position.set(PHOTO.x, top, PHOTO.z + 0.2); ph.rotation.y = 0.5; scene.add(ph);
    box(1.9, 2.3, 0.16, std('#d4a23a', { roughness: 0.3, metalness: 0.75 }), 0, 1.25, 0, ph);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshStandardMaterial({ map: photoTex(), roughness: 0.4, emissive: '#ffffff', emissiveMap: photoTex(), emissiveIntensity: 0.12 })); pm.position.set(0, 1.25, 0.09); ph.add(pm);
    const leg = box(0.12, 1.9, 0.12, std('#a07a2a', { metalness: 0.6, roughness: 0.4 }), 0, 0.95, -0.55, ph); leg.rotation.x = -0.35;
    ph.rotation.x = 0; W.photo = ph; W.photoC = ph.localToWorld(v3(0, 1.25, 0)); ph.updateMatrixWorld(true); W.photoC = pm.getWorldPosition(v3()); }
  // the easter eggs: two song covers and the TOY FAN TV card on the teal wall, a HERO HQ sign over the kitchen
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; res(x); }, undefined, () => res(null)));
    Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]).then(([ll, so]) => {
      const poster = (tex, z, y, w, h) => { if (!tex) return; box(0.1, h + 0.3, w + 0.3, std('#111'), -Wd / 2 + 0.35, y, z, g); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); m.rotation.y = Math.PI / 2; m.position.set(-Wd / 2 + 0.42, y, z); g.add(m); };
      poster(ll, -4.5, 8.4, 3.4, 3.4); poster(so, 0.5, 8.4, 3.4, 3.4); });
    const card = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 150); x.font = '700 34px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 210); });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshStandardMaterial({ map: card, roughness: 0.55 })); cm.rotation.y = Math.PI / 2; cm.position.set(-Wd / 2 + 0.42, 8.8, 6.2); g.add(cm);
    const hq = canvasTex(1024, 256, (x, w, h) => { x.fillStyle = '#1b2a4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23a'; x.font = '900 150px Arial'; x.textAlign = 'center'; x.fillText('HERO HQ', w / 2, 180); });
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshStandardMaterial({ map: hq, roughness: 0.5, emissive: '#ffffff', emissiveMap: hq, emissiveIntensity: 0.25 })); hm.rotation.y = -Math.PI / 2; hm.position.set(Wd / 2 - 0.4, 11.5, -3.5); g.add(hm); }
  // ---- the room's lights: the warm key (shadows), a lamp bounce, a kitchen pendant, the window's fire glow (the rim) ----
  const key = new THREE.SpotLight('#ffb067', qn('key', 230), 70, 0.7, 0.6, 1.4); key.position.set(14, 13.5, 16); key.target.position.set(0, 3.5, -3);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; scene.add(key); scene.add(key.target);
  const lampL = new THREE.PointLight('#ffb36b', 40, 16, 1.6); lampL.position.set(4.6, 7.8, -7.2); scene.add(lampL);
  const pend = new THREE.PointLight('#ffc07a', 34, 18, 1.6); pend.position.set(12, 10, -3.5); scene.add(pend);
  const bounce = new THREE.PointLight('#ff9a52', 20, 22, 1.4); bounce.position.set(-2, 1.2, 8); scene.add(bounce);
  W.fireBase = 35; W.fireLight = new THREE.PointLight('#ff7a2a', W.fireBase, 40, 1.3); W.fireLight.position.set(0, 9, -17); scene.add(W.fireLight);
  // a pendant lamp shade over the island
  { cyl(0.05, 0.05, 3, std('#222'), 12, 12.5, -3.5, g); const sh = cyl(0.3, 1.0, 0.9, std('#d9a24a', { roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }), 12, 10.6, -3.5, g); void sh;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe2a8' })); bulb.position.set(12, 10.2, -3.5); g.add(bulb); }
}
// the city outside: towers on a plain, smoke columns, fire glows, an apocalyptic warm sky
function buildCity(scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), std('#4a3a34', { roughness: 1 })); ground.position.y = -150; scene.add(ground);
  const ids = ['office-tower-1538cc', 'art-deco-setback-tower-b3a788', 'postwar-apartment-slab-cee5f9', 'prewar-apartment-house-1081a6'];
  for (let i = 0; i < 60; i++) {
    const id = ids[i % ids.length], x = (R(i + 200) - 0.5) * 900, z = -200 - R(i + 201) * 600;
    const m = pf(id, { x, y: -150, z, ry: R(i + 202) * 6.28, s: 0.4 + R(i + 203) * 0.35 }); m.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
  }
  // fires: glowing sprites at a few towers' feet + the smoke columns' sources
  const glowT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,230,160,1)'); g.addColorStop(0.35, 'rgba(255,140,50,0.75)'); g.addColorStop(1, 'rgba(255,80,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  W.fires = []; W.glow = [];
  for (let j = 0; j < 5; j++) {
    const p = v3(-260 + j * 120 + R(j + 300) * 40, -90, -260 - R(j + 301) * 200); W.fires.push(p.clone().add(v3(0, 20, 0)));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); s.position.copy(p); s.scale.setScalar(110); scene.add(s); W.glow.push(s);
  }
}
