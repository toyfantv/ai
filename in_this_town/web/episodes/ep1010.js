// ep1010 "Sonic Became Her Vessel": a parody remake of YouTube Tyi55f5h8Ik (KlassyVA, a chat-bot voiceover), beat for beat on its
// ORIGINAL soundtrack (build/ep1010/mix.wav; tools/ep1010/mktl.py times the lines from the original's text reveals), 12.5 s, 9:16.
// The original is a chat: Tess, banned for 24 hours, talks through the /sonic bot. Here it plays as The Conjuring: Annie (annabelle in
// the chat) is at her PC at night; a blue hedgehog figure stands in an Annabelle-style glass case ("POSITIVELY DO NOT OPEN") beside her
// desk, and Tess speaks through it. 0 ANNIE! | 1.12 Annie turns: "Tess, what happened?" | 2.42 the figure: "I've been banned for 24
// hours" | 4.30 her monitor: the ban notice, "and my only means of" | 5.21 "communication is Sonic." (eyes go red) | 7.04 "He is my
// VESSEL." (it lifts off its stand: mono beat + impact frame) | 8.2 Annie rolls back screaming "Oh f*ck, oh sh*t, oh my god" (meme
// faces) | 9.88 "So Annie, are you okay?" | 11.31 "Are you okay, Annie?" with the troll face. Cast: ep907's planted procedural body with
// Alti faces (Annie, seated by a ray cast onto the chair); the hedgehog is code-built. Set: Polyfork furniture (LICENCE_ep1010.md).
// Warm light (amber key, warm bounce, gentle rims), vivid and clear, render samples 1. Every state is a pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt, visemeAt, altiCanvas } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, S = 3.4, PI = Math.PI;
const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- the timeline (the original's text reveals) ----
const CUT = { a: 0, b: 1.12, c: 2.42, d: 4.30, e: 5.21, f: 7.04, g: 8.2, h: 9.88, i: 11.31 };
const RED = 6.07;      // "is Sonic": the eyes start to glow
const VES = 7.52;      // "VESSEL": the mono beat, the impact frame
const TROLL = 11.31;   // the troll face

// ---- places ----
const CH0 = v3(-2, 0, -5.2);           // Annie's chair
const CASE = v3(6.6, 0, -5.2);         // the glass case, its front toward -x (to Annie)
const MON = v3(-2, 0, -8.9);           // the monitor (x, z); y from the desk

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
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
const side = (c, s, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * c.sx[s], y, z)); };
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.7, 0)); };
function talkOf(t, role) { for (const l of ctx.TL.lines) if (l.role === role && t >= l.start && t < l.end + 0.05) return visemeAt(l.text, l.start, l.end + 0.05, t); return null; }
function keys(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 0; i < list.length - 1; i++) {
    const [t0, a] = list[i], [t1, b] = list[i + 1];
    if (t < t1) { const k = smooth(t0, t1, t); return a.isVector3 ? a.clone().lerp(b, k) : lerp(a, b, k); }
  }
  return list[list.length - 1][1];
}
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function cyl(r0, r1, h, m, x, y, z, parent, seg = 20) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function sph(r, m, x, y, z, parent, sx = 1, sy = 1, sz = 1) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), m); b.position.set(x, y, z); b.scale.set(sx, sy, sz); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const PF = new Map();
const PFIDS = ['office-desk-021eb3', 'task-chair-ccd944', 'table-lamp-e25998', 'floor-lamp-f0ba3f', 'floor-houseplant-8fad17', 'bed-6e10e8', 'bedside-table-3f2b80', 'chest-of-drawers-cbe3e7', 'alcove-bookcase-83894d'];
async function loadPF() { const ldr = new GLTFLoader(); await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { console.warn('pf ' + id, e.message); } })); }
function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}, parent) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = g.scene.clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  (parent || W.scene).add(m); return m;
}
const bbox = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

// ---- the cast ----
function bakeLimbs(c) {
  const bake = (m) => { m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix(); };
  [...c.legs, ...c.arms].forEach((g) => g.children.filter((m) => m.isMesh).forEach(bake));
  c.arms.forEach((g) => {
    const m = g.children.filter((x) => x.isMesh)[0]; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    const piece = (y1, y0, k) => m.geometry.clone().translate(0, -(b.min.y + b.max.y) / 2, 0).scale(k, (y1 - y0) / (b.max.y - b.min.y), k).translate(0, (y0 + y1) / 2, 0);
    const lo = m.clone(); lo.geometry = piece(-0.65, -1.37, 0.985); m.geometry = piece(0.13, -0.95, 1); g.add(lo);
  });
  // the legs too (else only the shoe bends at the knee): the tallest mesh -> a thigh and a shin, overlapping a little at the knee
  c.legs.forEach((g) => {
    const ms = g.children.filter((x) => x.isMesh); ms.forEach((x) => x.geometry.computeBoundingBox());
    const m = ms.sort((p, q) => (q.geometry.boundingBox.max.y - q.geometry.boundingBox.min.y) - (p.geometry.boundingBox.max.y - p.geometry.boundingBox.min.y))[0]; const b = m.geometry.boundingBox;
    const mid = (b.min.y + b.max.y) / 2, H = b.max.y - b.min.y;
    const piece = (y1, y0, k) => m.geometry.clone().translate(0, -(b.min.y + b.max.y) / 2, 0).scale(k, (y1 - y0) / H, k).translate(0, (y0 + y1) / 2, 0);
    const lo = m.clone(); lo.geometry = piece(mid - 0.02, b.min.y, 0.985); m.geometry = piece(b.max.y, mid - 0.2, 1); g.add(lo);
  });
}
const _bc = new THREE.Vector3();
function lowY(list) {
  let lo = 1e9;
  for (const m of list) { m.updateMatrixWorld(true); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); }
  return lo;
}
function castOf(spec, cache) {
  const c = makeCharacter({ caustic: false, scale: QS, ...spec });
  c.neck.children.filter((m) => m.isMesh && m.geometry.type === 'PlaneGeometry').forEach((m) => { m.visible = false; m.userData.off = true; });
  c.lid = null;
  attachAlti(c, [c.head], { ...spec, alti: true }, cache);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  bakeLimbs(c); jointify(c);
  W.scene.add(c.root);
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  return c;
}

// ---- the hedgehog figure (code-built; faces +z; soles at y 0; about 3.7 tall) ----
function hedgehog() {
  const g = new THREE.Group(), blue = std('#1a62ff', { roughness: 0.38, emissive: '#0a2a8a', emissiveIntensity: 0.35 }), peach = std('#ffd9b5', { roughness: 0.55 }), white = std('#ffffff', { roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.12 });
  const red = std('#e01b22', { roughness: 0.35 }), blk = std('#101014', { roughness: 0.3 });
  const body = new THREE.Group(); g.add(body); g.body = body;
  // legs and shoes
  g.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.26, 1.15, 0); body.add(leg); g.legs.push(leg);
    cyl(0.1, 0.1, 0.9, blue, 0, -0.5, 0, leg, 12);
    const shoe = sph(0.3, red, 0, -1.0, 0.18, leg, 0.85, 0.55, 1.45);
    box(0.5, 0.08, 0.22, white, 0, -0.98, 0.1, leg).rotation.x = 0.2;
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 20), white); sole.scale.set(0.95, 1, 1.5); sole.position.set(0, -1.12, 0.18); leg.add(sole); void shoe;
  }
  // torso: blue, a peach belly
  const torso = new THREE.Group(); torso.position.set(0, 1.15, 0); body.add(torso); g.torso = torso;
  sph(0.48, blue, 0, 0.5, 0, torso, 1, 1.25, 0.9);
  sph(0.36, peach, 0, 0.42, 0.2, torso, 0.95, 1.2, 0.75);
  // arms with white gloves
  g.arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.48, 0.95, 0); torso.add(arm); g.arms.push(arm);
    const up = cyl(0.08, 0.08, 0.8, blue, 0, -0.4, 0, arm, 10); void up;
    sph(0.13, white, 0, -0.78, 0, arm, 1, 0.8, 1);
    sph(0.21, white, 0, -0.95, 0.02, arm, 1, 1.05, 0.9);
  }
  // head
  const head = new THREE.Group(); head.position.set(0, 1.12, 0); torso.add(head); g.head = head;
  sph(0.82, blue, 0, 0.75, 0, head, 1, 0.95, 0.95);
  // quills: back-swept cones
  const qd = [[0, 0.6, 2.1, 0.42], [0.75, 0.35, 1.9, 0.38], [-0.75, 0.35, 1.9, 0.38], [0.55, -0.25, 1.7, 0.34], [-0.55, -0.25, 1.7, 0.34], [0, -0.4, 1.6, 0.32], [0, 1.0, 1.5, 0.3], [1.0, 0.85, 1.3, 0.28], [-1.0, 0.85, 1.3, 0.28]];
  for (const [x, y, len, r] of qd) {
    const q = new THREE.Mesh(new THREE.ConeGeometry(r, len, 16), blue); q.castShadow = true;
    const dir = v3(x * 0.9, y * 0.7 - 0.2, -1).normalize();
    q.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    q.position.set(x * 0.45, 0.75 + y * 0.55, -0.35).addScaledVector(dir, len / 2); head.add(q);
  }
  // ears
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 12), blue); e.position.set(s * 0.48, 1.5, -0.05); e.rotation.z = -s * 0.35; e.castShadow = true; head.add(e);
    const ei = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 10), peach); ei.position.set(s * 0.47, 1.47, 0.06); ei.rotation.z = -s * 0.35; head.add(ei); }
  // the face: the white eye patch, green pupils, the muzzle, nose, mouth
  const fg = new THREE.Group(); head.add(fg); g.face = fg;
  g.eyeW = [];
  for (const s of [-1, 1]) g.eyeW.push(sph(0.27, white, s * 0.22, 0.86, 0.62, fg, 0.85, 1.35, 0.6));
  g.pupM = new THREE.MeshStandardMaterial({ color: '#21a83a', roughness: 0.25, emissive: '#ff2a10', emissiveIntensity: 0 });
  g.pup = [];
  for (const s of [-1, 1]) { const p = sph(0.1, g.pupM, s * 0.2, 0.84, 0.8, fg, 0.85, 1.4, 0.5); g.pup.push(p); sph(0.045, blk, s * 0.2, 0.86, 0.845, fg, 1, 1.3, 0.5); }
  g.muzzle = sph(0.42, peach, 0, 0.42, 0.55, head, 1.15, 0.72, 0.8);
  sph(0.1, blk, 0, 0.6, 0.94, fg, 1.2, 0.9, 0.9);
  g.mouthM = std('#3a0a10', { roughness: 0.6 });
  g.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), g.mouthM); g.mouth.position.set(0.12, 0.32, 0.875); g.mouth.rotation.set(-0.35, 0.28, 0); fg.add(g.mouth);
  // the smirk line (closed mouth)
  g.smile = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 16, PI * 0.7), blk); g.smile.position.set(0.1, 0.36, 0.87); g.smile.rotation.set(-0.35, 0.28, PI + 0.45); fg.add(g.smile);
  // the troll face (the meme): one plane over the face; the own eyes / mouth hide while it shows (no double faces)
  g.troll = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: null, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 }));
  g.troll.position.set(0, 0.62, 0.98); g.troll.visible = false; head.add(g.troll);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function poseHH(t) {
  const g = W.hh; const tt = t;
  // lift-off at the vessel line, then hangs in the air, bobbing
  const lift = smooth(7.1, 7.6, t) * 0.75 + (t > 7.6 ? Math.sin((t - 7.6) * 2.4) * 0.06 : 0);
  g.position.copy(W.hhBase).add(v3(0, lift, 0));
  // a stiff figure that moves like something is inside it
  const jerk = (a, d, amp) => (t > a && t < a + d ? Math.sin((t - a) / d * PI) * amp : 0);
  g.head.rotation.set(0, 0, 0); g.torso.rotation.set(0, 0, 0); g.body.rotation.set(0, 0, 0);
  g.head.rotation.z = jerk(0.05, 0.5, 0.12) + jerk(2.5, 0.35, -0.08) + keys([[0, 0], [9.9, 0], [10.3, 0.42], [11.2, 0.42], [11.4, -0.3], [12.6, -0.3]], tt);
  g.head.rotation.x = keys([[0, 0], [7.0, 0], [7.4, -0.18], [8.1, -0.05], [9.9, 0.05], [10.4, 0.18], [12.6, 0.15]], tt) + jerk(4.3, 0.3, 0.06);
  g.head.rotation.y = jerk(5.2, 0.4, 0.12) + (t > 2.42 && t < 7 ? Math.sin(t * 1.3) * 0.05 : 0);
  g.torso.rotation.x = keys([[0, 0], [9.9, 0], [10.4, 0.16], [12.6, 0.2]], tt);
  // arms: one hand to the chest on "my only means", both out on "vessel"; a little wave on "Annie"
  const ar = g.arms;
  ar[0].rotation.set(0, 0, 0); ar[1].rotation.set(0, 0, 0);
  ar[0].rotation.z = keys([[0, -0.15], [7.05, -0.15], [7.5, -1.15], [8.4, -1.05], [9.9, -0.25], [12.6, -0.25]], tt);
  ar[1].rotation.z = keys([[0, 0.15], [0.1, 0.15], [0.3, 2.3], [1.0, 2.3], [1.2, 0.15], [7.05, 0.15], [7.5, 1.15], [8.4, 1.05], [9.9, 0.25], [12.6, 0.25]], tt) + (t > 0.3 && t < 1.0 ? Math.sin(t * 22) * 0.18 : 0);
  ar[0].rotation.x = keys([[0, 0], [4.3, 0], [4.55, -1.3], [5.9, -1.3], [6.2, 0], [12.6, 0]], tt);
  ar[0].rotation.z += keys([[0, 0], [4.3, 0], [4.55, 0.55], [5.9, 0.55], [6.2, 0], [12.6, 0]], tt);
  // legs dangle in the air
  g.legs.forEach((l, i) => { l.rotation.x = lift > 0.05 ? Math.sin(t * 3 + i * 2) * 0.12 * (lift / 0.75) : 0; });
  // mouth: open on Tess's lines
  const v = talkOf(t, 'tess'); const open = v ? ({ A: 1, O: 0.9, W: 0.6, R: 0.55, CH: 0.5, TH: 0.45, S: 0.35, L: 0.5, F: 0.3 }[v] ?? 0.5) : 0;
  const troll = t >= TROLL;
  g.mouth.visible = !troll && open > 0.05; g.mouth.scale.set(1, 0.25 + open * 0.95, 1); g.smile.visible = !troll && open <= 0.05;
  g.face.visible = !troll; g.troll.visible = troll;
  // eyes: green, then red as Tess takes over
  const red = smooth(RED, RED + 0.5, t);
  g.pupM.color.set('#21a83a').lerp(new THREE.Color('#b00800'), red); g.pupM.emissive.set('#ff1a00'); g.pupM.emissiveIntensity = red * (3.2 + (t > 7.0 && t < 8.3 ? 2.5 : 0) + Math.sin(t * 9) * 0.3);
  W.caseLight.intensity = 6 + red * (8 + (t > 7.0 && t < 8.3 ? 20 : 0)); W.caseLight.color.set('#ffc890').lerp(new THREE.Color('#ff3a1a'), red);
  g.updateMatrixWorld(true);
}

// ---- Annie (seated; yaw PI = facing the desk, PI/2 = facing the case) ----
function chairAt(t) {
  const yaw = keys([[0, PI - 0.25], [1.05, PI - 0.25], [1.5, PI / 2 + 0.08], [4.2, PI / 2 + 0.08], [4.45, PI * 0.82], [5.25, PI * 0.82], [5.5, PI / 2 + 0.05], [8.2, PI / 2 + 0.05], [8.75, PI / 2 + 0.3], [12.6, PI / 2 + 0.25]], t);
  const back = keys([[0, 0], [8.2, 0], [8.8, 2.6], [12.6, 2.9]], t);
  const p = CH0.clone().add(v3(-back, 0, back * 0.25));
  return { p, yaw };
}
function poseA(t) {
  const c = W.an; rs(c);
  const { p, yaw } = chairAt(t);
  W.chair.position.set(p.x, W.chairY, p.z); W.chair.rotation.y = yaw + W.chairRY;
  c.root.position.copy(p).add(v3(Math.sin(yaw) * 0.25, 0, Math.cos(yaw) * 0.25)); c.root.rotation.y = yaw;
  c.hips.position.y = 2.4; c.legs.forEach((l) => { l.rotation.x = -PI / 2; }); c.root.updateMatrixWorld(true);
  const list = []; c.legs.forEach((l) => l.traverse((m) => { if (m.isMesh) list.push(m); }));
  c.hips.position.y += (W.seatY + 0.02 - lowY(list)) / QS;
  c.knee?.forEach((k) => { k.rotation.x = PI / 2 - 0.1; });
  // torso: leans in to listen, recoils at "vessel", leans back screaming
  c.torso.rotation.x = keys([[0, 0.12], [1.5, 0.05], [2.4, 0.08], [6.0, 0.16], [7.1, 0.16], [7.5, -0.12], [8.2, -0.1], [8.5, -0.28], [9.9, -0.22], [10.6, -0.08], [12.6, -0.1]], t)
    + (t > 8.3 && t < 9.9 ? Math.sin(t * 31) * 0.03 : 0);
  c.root.updateMatrixWorld(true);
  const lap = (s) => side(c, s, 0.75, 3.15, 1.55);
  const ask = (s) => side(c, s, 1.5, 3.6, 1.7);
  const headH = (s) => side(c, s, 2.35, 5.0, 0.95).add(v3(0, Math.sin(t * 29 + s) * 0.05, 0));
  const mouthH = (s) => side(c, s, 0.4, 4.4, 1.0);
  const kb = W.kbP;
  const typ = (s) => kb.clone().add(v3(s ? -0.55 : 0.55, 0.25, 0.1)).add(v3(0, Math.max(0, Math.sin(t * 17 + s * 2)) * 0.1, 0));
  let rh, lh;
  if (t < 1.1) { rh = typ(0); lh = typ(1); }
  else if (t < 8.2) {
    rh = keys([[1.1, typ(0)], [1.45, lap(0)], [1.6, ask(0)], [2.3, ask(0)], [2.6, lap(0)], [7.05, lap(0)], [7.35, mouthH(0)], [8.2, mouthH(0)]], t);
    lh = keys([[1.1, typ(1)], [1.45, lap(1)], [7.05, lap(1)], [7.35, mouthH(1)], [8.2, mouthH(1)]], t);
  } else {
    rh = keys([[8.2, mouthH(0)], [8.4, headH(0)], [9.9, headH(0)], [10.3, mouthH(0)], [12.6, mouthH(0)]], t);
    lh = keys([[8.2, mouthH(1)], [8.4, headH(1)], [9.9, headH(1)], [10.3, mouthH(1)], [12.6, mouthH(1)]], t);
  }
  reach(c, 0, rh, v3(c.sx[0] * 0.8, -1, -0.5)); reach(c, 1, lh, v3(c.sx[1] * 0.8, -1, -0.5));
  // where she looks: the monitor, then the figure
  if (t < 1.1) lookAtP(c, W.monP, 0.6);
  else if (t > 4.3 && t < 5.3) lookAtP(c, W.monP, 0.8);
  else lookAtP(c, W.hh.head.getWorldPosition(v3()).add(v3(0, 0.6, 0)), 0.8);
  let fc = 'neutral';
  if (t < 1.1) fc = 'bored'; else if (t < 2.42) fc = 'skeptic'; else if (t < 4.3) fc = 'nervous'; else if (t < 6.07) fc = 'scared'; else if (t < 7.3) fc = 'terrified';
  else if (t < 8.2) fc = 'shocked'; else if (t < 9.3) fc = 'NOOO'; else if (t < 9.9) fc = 'AUUUUGH'; else fc = 'terrified';
  const vis = talkOf(t, 'annie');
  c.setFace(fc, { blink: ['terrified', 'shocked'].includes(fc) ? false : blinkAt(t, 0.4), viseme: vis || undefined });
  c.root.updateMatrixWorld(true);
}

// ---- the monitor's chat (a nod to the original: the bot posts, the ban notice) ----
function drawChat(t) {
  const st = [[0, 1], [1.12, 2], [2.42, 3], [4.3, 4], [5.21, 5], [6.07, 6], [7.04, 7], [9.88, 8], [10.56, 9], [11.31, 10]].filter((x) => t >= x[0]).pop()[1];
  if (W.chatSt === st) return; W.chatSt = st;
  const x = W.chatCv.getContext('2d'), w = 768, h = 480;
  x.fillStyle = '#2b2d31'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#1e1f22'; x.fillRect(0, 0, 150, h); x.fillStyle = '#313338'; x.fillRect(150, 0, w - 150, 44);
  x.fillStyle = '#e8e8ea'; x.font = '700 24px Arial'; x.fillText('# sonic', 166, 31);
  x.fillStyle = '#8b8e94'; x.font = '600 18px Arial'; ['# general', '# memes', '# sonic', '# vc-chat'].forEach((n, i) => { x.fillStyle = i === 2 ? '#ffffff' : '#8b8e94'; x.fillText(n, 16, 70 + i * 34); });
  const tess = ["I'VE BEEN BANNED", "I'VE BEEN BANNED FOR 24 HOURS AND MY ONLY MEANS OF", "...COMMUNICATION", '...IS SONIC.', '...IS SONIC. HE IS MY VESSEL'];
  const msgs = [];
  msgs.push(['hedgeBot', 'ANNIE', true]);
  if (st >= 2) msgs.push(['annabelle', 'TESS WHAT HAPPEND', false]);
  if (st >= 3) msgs.push(['hedgeBot', tess[Math.min(4, st - 3)], true]);
  if (st >= 8) msgs.push(['annabelle', 'OH F*CK OH SH*T OH MY GOD', false]);
  if (st >= 9) msgs.push(['hedgeBot', st >= 10 ? 'SO ANNIE ARE YOU OKAY? ARE YOU OKAY ANNIE?' : 'SO ANNIE ARE YOU OKAY?', true]);
  let y = 76;
  const show = msgs.slice(-4);
  for (const [who, txt, bot] of show) {
    x.fillStyle = bot ? '#2a5bd7' : '#c06aa8'; x.beginPath(); x.arc(186, y + 16, 18, 0, 7); x.fill();
    x.fillStyle = bot ? '#9fb6ff' : '#f0a5d6'; x.font = '700 20px Arial'; x.fillText(who, 216, y + 12);
    if (bot) { x.fillStyle = '#5865f2'; x.fillRect(216 + x.measureText(who).width + 8, y - 4, 40, 20); x.fillStyle = '#fff'; x.font = '700 13px Arial'; x.fillText('BOT', 216 + x.measureText(who).width + 34, y + 11); }
    x.font = '600 19px Arial'; x.fillStyle = '#dcdde0';
    if (bot) { x.fillStyle = '#2c5d9b'; const bw = 460; x.fillRect(216, y + 22, bw, 64); x.fillStyle = '#fff'; x.font = '800 18px Arial';
      const words = txt.split(' '); let line = '', ly = y + 48; for (const wd of words) { if (x.measureText(line + wd).width > bw - 24) { x.fillText(line, 228, ly); line = ''; ly += 22; } line += wd + ' '; } x.fillText(line, 228, ly); y += 102; }
    else { x.fillText(txt, 216, y + 40); y += 64; }
  }
  if (st >= 3) { x.fillStyle = '#4a1f22'; x.fillRect(166, h - 74, w - 190, 52); x.fillStyle = '#ff6b6b'; x.font = '800 20px Arial'; x.fillText('Tess!! has been banned for 24 hours', 184, h - 41); }
  W.chatTex.needsUpdate = true;
}

// ---- shots (9:16: medium shots, the figure and Annie inside the vertical; the 4:5 first) ----
function shots() {
  const S0 = [], add = (name, t0, f) => S0.push({ name, t0: () => t0, f, t1: () => 0 });
  const hh = () => W.hhHead0.clone();
  const ah = () => headP(W.an);
  // A: push in on the case from the room (ANNIE!)
  add('open', CUT.a, (u) => { const h = hh(); return { pos: h.clone().add(v3(lerp(-9.5, -6.2, u), lerp(1.2, 0.6, u), lerp(2.6, 1.6, u))), look: h.clone().add(v3(0, lerp(-1.6, -1.0, u), 0)), fov: lerp(62, 52, u) }; });
  // B: Annie turns round to the case (from beside the case)
  add('annie1', CUT.b, (u) => { const h = W.anHead0; return { pos: h.clone().add(v3(lerp(6.4, 5.9, u), 0.9, lerp(4.4, 4.0, u))), look: h.clone().add(v3(0, -1.6, 0)), fov: 62 }; });
  // C: the figure through the glass, a slow push
  add('hh1', CUT.c, (u) => { const h = hh(); return { pos: h.clone().add(v3(lerp(-8.6, -7.4, u), lerp(0.6, 0.4, u), lerp(-2.2, -1.6, u))), look: h.clone().add(v3(0, -1.5, 0)), fov: 56 }; });
  // D: over her shoulder onto the monitor: the ban notice
  add('mon', CUT.d, (u) => { const m = W.monP; return { pos: m.clone().add(v3(lerp(1.7, 1.4, u), lerp(1.4, 1.2, u), lerp(6.3, 5.6, u))), look: m.clone().add(v3(-0.2, -0.3, 0)), fov: 52 }; });
  // E: the figure again, orbiting slowly (communication is Sonic: the eyes go red)
  add('hh2', CUT.e, (u) => { const h = hh(); const a = lerp(0.45, 0.15, u); return { pos: h.clone().add(v3(-Math.cos(a) * 7.4, 0.3, Math.sin(a) * 7.4)), look: h.clone().add(v3(0, -1.3, 0)), fov: 52 }; });
  // F: low angle push-in: it lifts off its stand (HE IS MY VESSEL)
  add('vessel', CUT.f, (u, t) => { const h = hh(); const k = smooth(7.04, 8.2, t); return { pos: h.clone().add(v3(lerp(-6.2, -5.0, k), lerp(-2.2, -2.5, k), lerp(1.4, 1.0, k))), look: h.clone().add(v3(0, lerp(-0.7, -0.3, k), 0)), fov: lerp(64, 58, k) }; });
  // G: Annie rolls back screaming (wide enough for the whole chair)
  add('scream', CUT.g, (u, t) => { const h = ah(); return { pos: h.clone().add(v3(7.2, 0.6, 1.6)), look: h.clone().add(v3(-0.3, -1.8, 0)), fov: lerp(64, 60, u) }; });
  // H: the figure leans toward the glass (so Annie, are you okay?)
  add('hh3', CUT.h, (u) => { const h = hh(); return { pos: h.clone().add(v3(lerp(-7.6, -6.4, u), 0.5, lerp(1.0, 0.6, u))), look: h.clone().add(v3(0, -1.1, 0)), fov: 52 }; });
  // I: over Annie's shoulder onto the case: the troll face (are you okay, Annie?)
  add('troll', CUT.i, (u) => { const h = hh(); return { pos: h.clone().add(v3(lerp(-7.4, -5.8, u), lerp(0.3, 0.1, u), lerp(-1.2, -0.8, u))), look: h.clone().add(v3(0, lerp(-1.2, -0.8, u), 0)), fov: lerp(54, 50, u) }; });
  S0.sort((a, b) => a.t0() - b.t0());
  S0.forEach((x, i) => { if (S0[i + 1]) { const v = S0[i + 1].t0(); x.t1 = () => v; } }); S0[S0.length - 1].t1 = () => ctx.dur + 1; return S0;
}

// ---- the frame ----
function renderAt(t) {
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  applyEnv(ctx, W.ENV);
  poseHH(t); poseA(t); drawChat(t);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // the case door rattles at the vessel line; the lamp flickers
  const rat = t > 7.05 && t < 8.3 ? Math.sin(t * 61) * 0.025 * (1 - smooth(7.9, 8.3, t)) : 0;
  W.door.rotation.y = W.doorRY + rat;
  const fl = (t > 6.6 && t < 8.4) || (t > 11.31 && t < 11.6) ? (Math.sin(t * 47) > 0.55 ? 0.45 : 1) * (0.85 + 0.15 * Math.sin(t * 13)) : 1;
  W.key.intensity = W.keyI * fl; W.lampL.intensity = W.lampI * fl;
  // rims follow the camera (warm-pink and cool-blue, gentle)
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x);
    W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  // particles: dust motes in the lamp light everywhere; embers and dark wisps round the figure once Tess is in it
  const dl = [], hc = W.hhHead0;
  for (let i = 0; i < 22; i++) { const ph = R(i) * 40; dl.push({ t0: -ph, pos: v3(-6 + R(i + 1) * 14, 2 + R(i + 2) * 7, -9 + R(i + 3) * 9), vel: v3((R(i + 4) - 0.5) * 0.25, 0.08, (R(i + 5) - 0.5) * 0.2), size: 0.05, grow: 0, dur: 1e9, color: '#ffd9a0', alpha: 0.45, rise: 0 }); }
  if (t > RED - 0.3) for (let j = 0; j < 26; j++) { const t0 = RED - 0.3 + (j % 13) * 0.45 + R(j) * 0.4; if (t < t0) continue; const a = R(j + 7) * PI * 2;
    dl.push({ t0, pos: hc.clone().add(v3(Math.cos(a) * 0.9, -2.4 + R(j + 8) * 1.2, Math.sin(a) * 0.9)), vel: v3(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3), size: j % 3 ? 0.07 : 0.5, grow: j % 3 ? 0.2 : 1.6, dur: 1.6 + R(j + 9) * 0.6, color: j % 3 ? '#ff6a2a' : '#2a1414', alpha: j % 3 ? 0.9 : 0.35, rise: 0.9 }); }
  if (t > VES) for (let j = 0; j < 14; j++) dl.push({ t0: VES + j * 0.006, pos: hc.clone().add(v3(0, -0.8, 0)), vel: v3((R(j + 60) - 0.5) * 5, (R(j + 61) - 0.3) * 4, (R(j + 62) - 0.5) * 5), size: 0.08, grow: 0.2, dur: 0.9, color: '#ffb347', alpha: 0.95, rise: 0 });
  W.smoke.set(t, dl);
  vfx(t, sh);
  colourAt(t);
  const shake = Math.max(t > VES && t < VES + 0.45 ? 1.1 * (1 - (t - VES) / 0.45) : 0, t > 8.2 && t < 9.9 ? 0.35 : 0, t > 7.05 && t < VES ? 0.25 : 0);
  const flash = (t >= VES && t < VES + 2 / 60) ? 0.18 : 0;
  frame(ctx, t, sh, { steady: true, shake, flash, flashColor: '#ffe3c8', shadowSpan: 40 });
  return sh.name;
}
function colourAt(t) {
  if (Q.get('nocm')) return W.cm.set({ mono: 0 });
  // VESSEL: the colour-to-mono beat; only the figure keeps its colour
  const fi = Math.round(t * 60) - Math.round(VES * 60), a = (fi - 1) / 60; if (fi >= 1 && a < 0.3) return W.cm.set({ mono: 1 - smooth(0.24, 0.3, a), contrast: 1.45, only: [W.hh], keepSat: 1.4, tint: '#ffffff' });
  return W.cm.set({ mono: 0 });
}
function vfx(t, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  if (im.uChroma) im.uChroma.value = 0;   // no colour split (it doubles edges: ghosting)
  const q = K.remap(t, VES + 1 / 60, VES + 0.5); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = 0.03 * (1 - q); K.setImpactTargetWorldPos(W.impact, W.hhHead0, ctx.camera); }
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const focus = Math.max(f(0.05, 0.5, 0.35), f(VES, 0.8, 0.9), f(8.2, 0.5, 0.6), f(TROLL, 0.45, 0.5));
  const p = (sh.name === 'scream' ? headP(W.an) : W.hhHead0).clone().project(ctx.camera);
  const cx = clamp(p.x * 0.5 + 0.5, 0.2, 0.8), cy = clamp(0.5 - p.y * 0.5, 0.2, 0.8);
  const impact = Math.round(t * 60) === Math.round(VES * 60) ? 1 : 0;
  W.afx.set(t, { focus, streak: 0, angle: 0, cx, cy, impact });
}

export async function setup() {
  ctx = await initStage('ep1010', { look: 'pro' });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 2000; camera.near = 0.1; camera.updateProjectionMatrix();
  // captions: chunky, white with a dark outline (Tess's words in the bot's blue, Annie's in pink), low in the frame
  Object.assign(ctx.cap.style, { fontSize: '92px', top: '1330px', webkitTextStroke: '15px #101426', textShadow: '0 7px 0 rgba(10,10,30,0.55)', letterSpacing: '0px' });
  { const st = document.createElement('style'); st.textContent = '#cap .tess{color:#8fd0ff} #cap .annie{color:#ffc2e6}'; document.head.appendChild(st); }
  await Promise.all([loadAlti(['neutral', 'bored', 'skeptic', 'nervous', 'scared', 'terrified', 'shocked', 'NOOO', 'AUUUUGH', 'trolle', 'blink']), loadPF()]);
  // ---- light: the warm recipe (ep850 flag): amber key, warm bounce, cool dim fill; vivid and clear ----
  const base = { ...DAY, ...P({ top: '#1a1410', horizon: '#1a1410', haze: '#140f0c', sunColor: '#ffd29e', hemiSky: '#7a6478', hemiGround: '#3a2a1e' }) };
  W.ENV = { ...base, sunDir: v3(0.45, 0.62, 0.55), sunI: 0, sunDisc: 0, hemiI: qn('hemi', 0.8), amb: 0.06, envI: 0.2, bounce: 0.3, exposure: qn('ex', 2.1),
    bloom: 0, vig: 0, saturation: qn('sat', 1.25), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
  applyEnv(ctx, W.ENV);
  W.rims = [new THREE.DirectionalLight('#ff8a5c', 0.6), new THREE.DirectionalLight('#7fb6ff', 0.45)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  buildRoom(scene);
  // ---- the cast ----
  U.skinGlow = 0.12;
  const cache = {};
  W.an = castOf({ skin: '#f5d6bd', shirt: '#b58bd8', sleeves: '#b58bd8', pants: '#3a3550', shoes: '#f1eef4', hair: '#4a2a1c', hairStyle: 'long', female: true }, cache);
  // the figure on its stand in the case
  W.hh = hedgehog(); scene.add(W.hh);
  W.hh.troll.material.map = (() => { const t = new THREE.CanvasTexture(altiCanvas('trolle')); t.colorSpace = THREE.SRGBColorSpace; return t; })(); W.hh.troll.material.needsUpdate = true;
  W.hhBase = v3(CASE.x + 0.2, W.standTop + 0.02, CASE.z); W.hh.position.copy(W.hhBase); W.hh.rotation.y = -PI / 2 - 0.12;   // faces -x (Annie)
  W.hh.updateMatrixWorld(true); W.hhHead0 = W.hh.head.localToWorld(v3(0, 0.75, 0));
  W.smoke = smoke(scene, 90);
  W.afx = installActionFX(ctx);
  poseA(1.6); W.anHead0 = headP(W.an);
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  // checks: the seat under her, the figure's soles on the stand
  for (const t of [0.5, 3.0, 8.9, 12]) { poseA(t); const list = []; W.an.legs.forEach((l) => l.children.filter((m) => m.isMesh).forEach((m) => list.push(m))); console.warn(`annie t=${t}: thighs' underside ${lowY(list).toFixed(2)} seat ${W.seatY.toFixed(2)}`); }
  { poseHH(3); const sl = []; W.hh.legs.forEach((l) => l.traverse((m) => { if (m.isMesh) sl.push(m); })); console.warn(`hedgehog soles ${lowY(sl).toFixed(3)} stand ${W.standTop.toFixed(3)} head ${W.hhHead0.toArray().map((x) => x.toFixed(2))}`); }
  renderer.compile(scene, camera);
  window.__ep1010 = { W, THREE, ctx };
  console.warn('ep1010 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), 7.6, {});
}

function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g); W.room = g;
  const Wd = 32, D = 24, H = 13;   // x -16..16, z -12..12
  // floor: warm wood planks; walls: a dusty rose with a darker wainscot; a ceiling
  const wood = canvasTex(1024, 1024, (x, w, h) => { for (let i = 0; i < 16; i++) { const c = ['#6b4429', '#74492b', '#5f3b24', '#7a4f30'][i % 4]; x.fillStyle = c; x.fillRect(0, i * 64, w, 64); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, i * 64, w, 3); x.fillRect(((i * 397) % 900), i * 64, 3, 64); }
    for (let k = 0; k < 2200; k++) { x.fillStyle = `rgba(${R(k) > 0.5 ? '255,220,180' : '30,15,5'},0.06)`; x.fillRect(R(k + 1) * w, R(k + 2) * h, 40 + R(k + 3) * 120, 1.5); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2.5, 2.5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 })); fl.receiveShadow = true; g.add(fl);
  const paper = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8c5d5f'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,220,200,0.07)'; for (let i = 0; i < 16; i++) x.fillRect(i * 32, 0, 10, h); });
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping; paper.repeat.set(4, 2);
  const wall = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.85 }), wain = std('#4d2f33', { roughness: 0.7 });
  box(Wd, H, 0.4, wall, 0, H / 2, -D / 2, g); box(0.4, H, D, wall, -Wd / 2, H / 2, 0, g); box(0.4, H, D, wall, Wd / 2, H / 2, 0, g); box(Wd, H, 0.4, wall, 0, H / 2, D / 2, g);
  box(Wd, 3.2, 0.5, wain, 0, 1.6, -D / 2 + 0.05, g); box(0.5, 3.2, D, wain, -Wd / 2 + 0.05, 1.6, 0, g); box(0.5, 3.2, D, wain, Wd / 2 - 0.05, 1.6, 0, g); box(Wd, 3.2, 0.5, wain, 0, 1.6, D / 2 - 0.05, g);
  box(Wd, 0.3, D, std('#2a1f22', { roughness: 0.9 }), 0, H, 0, g);
  // a window on the back wall: a night sky with a warm streetlamp glow
  { const win = canvasTex(512, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#141a36'); gr.addColorStop(1, '#5a3a3a'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      const r = x.createRadialGradient(w * 0.75, h * 0.7, 10, w * 0.75, h * 0.7, 160); r.addColorStop(0, 'rgba(255,190,110,0.8)'); r.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff6d8'; for (let i = 0; i < 40; i++) x.fillRect(R(i) * w, R(i + 3) * h * 0.5, 2, 2); });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.4), new THREE.MeshBasicMaterial({ map: win })); wm.position.set(7.5, 7.4, -D / 2 + 0.22); g.add(wm);
    const fr = std('#efe6da', { roughness: 0.5 }); box(5.4, 0.3, 0.3, fr, 7.5, 9.7, -D / 2 + 0.3, g); box(5.4, 0.3, 0.3, fr, 7.5, 5.1, -D / 2 + 0.3, g); box(0.3, 4.8, 0.3, fr, 5.0, 7.4, -D / 2 + 0.3, g); box(0.3, 4.8, 0.3, fr, 10.0, 7.4, -D / 2 + 0.3, g); box(0.2, 4.4, 0.2, fr, 7.5, 7.4, -D / 2 + 0.3, g);
    const cur = std('#b8434a', { roughness: 0.9 }); box(1.4, 6, 0.3, cur, 4.0, 7.0, -D / 2 + 0.5, g); box(1.4, 6, 0.3, cur, 11.0, 7.0, -D / 2 + 0.5, g); }
  // the desk against the back wall, the monitor on it showing the chat
  const desk = pf('office-desk-021eb3', { x: 0, y: 0, z: 0, s: 1.15 }, g); let db = bbox(desk); const dc = db.getCenter(v3());
  desk.position.x += MON.x - dc.x; desk.position.z += (-D / 2 + 0.4 + (db.max.z - db.min.z) / 2) - dc.z; db = bbox(desk);
  const deskTop = db.max.y; W.deskTop = deskTop; console.warn('desk ' + db.min.toArray().map((x) => x.toFixed(2)) + ' / ' + db.max.toArray().map((x) => x.toFixed(2)));
  W.chatCv = document.createElement('canvas'); W.chatCv.width = 768; W.chatCv.height = 480; W.chatTex = new THREE.CanvasTexture(W.chatCv); W.chatTex.colorSpace = THREE.SRGBColorSpace; W.chatTex.anisotropy = 8;
  const mz = db.min.z + 0.9;
  const mon = new THREE.Group(); mon.position.set(MON.x, deskTop, mz); g.add(mon);
  const dk = std('#141519', { roughness: 0.35, metalness: 0.4 });
  box(0.9, 0.08, 0.7, dk, 0, 0.04, 0, mon); box(0.22, 1.4, 0.18, dk, 0, 0.75, -0.05, mon); box(4.3, 2.75, 0.18, dk, 0, 2.6, 0.05, mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.05, 2.53), new THREE.MeshBasicMaterial({ map: W.chatTex, toneMapped: false })); scr.position.set(0, 2.6, 0.15); mon.add(scr);
  W.monP = v3(MON.x, deskTop + 2.6, mz + 0.15);
  W.kbP = v3(MON.x, deskTop, mz + 1.55);
  box(2.6, 0.12, 0.85, dk, MON.x, deskTop + 0.06, mz + 1.55, scene);
  box(0.32, 0.12, 0.5, dk, MON.x + 2.1, deskTop + 0.06, mz + 1.6, scene);
  const scrLight = new THREE.PointLight('#a9b8ff', 5, 9, 1.8); scrLight.position.set(MON.x, deskTop + 2.4, mz + 1.8); scene.add(scrLight);
  // a mug and the desk lamp (the warm key comes from its side)
  cyl(0.22, 0.2, 0.5, std('#f3efe6', { roughness: 0.35 }), MON.x - 2.4, deskTop + 0.25, mz + 1.2, scene);
  pf('table-lamp-e25998', { x: MON.x - 3.4, y: deskTop, z: mz + 0.4, ry: 0.6, s: 1.3 }, scene);
  // her chair
  W.chair = pf('task-chair-ccd944', { x: CH0.x, y: 0, z: CH0.z, ry: 0, s: 1.35 }, scene); W.chairY = 0; W.chairRY = 0;
  { W.chair.updateMatrixWorld(true); const hs = new THREE.Raycaster(v3(CH0.x, 20, CH0.z + 0.35), v3(0, -1, 0)).intersectObject(W.chair, true); W.seatY = hs.length ? hs[0].point.y : 2.2; console.warn('seat hits ' + hs.slice(0, 3).map((h) => h.point.y.toFixed(2)).join(' ')); }
  // the glass case (Annabelle's): a wooden cabinet, glass on three sides, the door at the front (-x); the figure on a stand inside
  { const cg = new THREE.Group(); cg.position.copy(CASE); cg.rotation.y = -PI / 2; scene.add(cg); W.caseG = cg;
    const wd = std('#5a3220', { roughness: 0.45 }), wd2 = std('#3e2216', { roughness: 0.5 });
    const CW = 4.0, CD = 3.0, CH = 8.8;
    box(CW + 0.3, 0.7, CD + 0.3, wd2, 0, 0.35, 0, cg); box(CW + 0.4, 0.4, CD + 0.4, wd2, 0, CH + 0.2, 0, cg);
    box(CW, CH - 0.7, 0.2, wd, 0, 0.7 + (CH - 0.7) / 2, -CD / 2 + 0.1, cg);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.26, CH - 0.7, 0.26, wd, sx * (CW / 2 - 0.13), 0.7 + (CH - 0.7) / 2, sz * (CD / 2 - 0.13), cg);
    const glassM = new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2, depthWrite: false });
    for (const sx of [-1, 1]) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(CD - 0.3, CH - 0.9), glassM); gm.rotation.y = PI / 2; gm.position.set(sx * (CW / 2 - 0.13), 0.7 + (CH - 0.7) / 2, 0); cg.add(gm); }
    // the door: hinged at its left edge; a frame and the glass
    const door = new THREE.Group(); door.position.set(-CW / 2 + 0.13, 0, CD / 2 - 0.1); cg.add(door); W.door = door; W.doorRY = 0;
    const dw = CW - 0.26; box(dw, 0.22, 0.14, wd, dw / 2, 0.82, 0, door); box(dw, 0.22, 0.14, wd, dw / 2, CH - 0.12, 0, door); box(0.2, CH - 0.9, 0.14, wd, dw - 0.1, 0.7 + (CH - 0.7) / 2, 0, door);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(dw - 0.2, CH - 1.2), glassM); gl.position.set(dw / 2, 0.7 + (CH - 0.7) / 2, 0); door.add(gl);
    cyl(0.07, 0.07, 0.4, std('#c9a24a', { metalness: 0.8, roughness: 0.3 }), dw - 0.35, 4.6, 0.12, door, 10);
    // the plaque: WARNING / POSITIVELY DO NOT OPEN
    const pl = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#1b1410'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a24a'; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#e9c86a'; x.textAlign = 'center';
      x.font = '900 64px Georgia'; x.fillText('WARNING', w / 2, 100); x.font = '700 34px Georgia'; x.fillText('POSITIVELY', w / 2, 158); x.fillText('DO NOT OPEN', w / 2, 204); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshStandardMaterial({ map: pl, roughness: 0.4 })); pm.position.set(dw / 2, CH - 0.85, 0.09); door.add(pm);
    // the stand
    const st = cyl(0.85, 0.95, 1.8, std('#7a1f24', { roughness: 0.7 }), 0, 0.7 + 0.9, -0.1, cg, 28); void st;
    W.standTop = 0.7 + 1.8;
    W.caseLight = new THREE.PointLight('#ff5a2a', 4, 9, 1.6); W.caseLight.position.set(0, 7.4, 0.3); cg.add(W.caseLight);
  }
  // the bed behind her (left), a bedside table, a chest of drawers, a bookcase, a plant
  pf('bed-6e10e8', { x: -11.0, y: 0, z: -2.0, ry: PI / 2, s: 1.2 }, g);
  pf('bedside-table-3f2b80', { x: -14.2, y: 0, z: -8.2, ry: PI / 2, s: 1.2 }, g);
  pf('chest-of-drawers-cbe3e7', { x: 14.6, y: 0, z: 2.2, ry: -PI / 2, s: 1.2 }, g);
  pf('alcove-bookcase-83894d', { x: 13.8, y: 0, z: -9.6, ry: -PI / 2, s: 1.1 }, g);
  pf('floor-houseplant-8fad17', { x: 3.4, y: 0, z: -10.2, s: 1.3 }, g);
  pf('floor-lamp-f0ba3f', { x: 10.6, y: 0, z: -2.0, s: 1.3 }, g);
  // posters (the easter eggs) on the right wall behind the case, the TOY FAN TV card above the bed; fairy lights along the walls
  const tl = new THREE.TextureLoader(); const ld = (u) => { const x = tl.load(u); x.colorSpace = THREE.SRGBColorSpace; return x; };
  const poster = (tex, x, y, z, ry, w, h) => { const pg = new THREE.Group(); pg.position.set(x, y, z); pg.rotation.y = ry; g.add(pg); box(w + 0.25, h + 0.25, 0.1, std('#111'), 0, 0, 0, pg); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); m.position.z = 0.06; pg.add(m); };
  poster(ld('/web/assets/eggs/llamacorn.jpg'), Wd / 2 - 0.3, 7.6, -1.4, -PI / 2, 3.0, 3.0);
  poster(ld('/web/assets/eggs/roblox_song.jpg'), Wd / 2 - 0.3, 7.8, -8.6, -PI / 2, 2.8, 2.8);
  const card = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 150); x.font = '700 34px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 210); });
  poster(card, -Wd / 2 + 0.3, 8.4, -2.0, PI / 2, 4.6, 2.3);
  { const bm = new THREE.MeshBasicMaterial({ color: '#ffb760' }), sg = new THREE.SphereGeometry(0.09, 8, 6);
    const n = 120, im = new THREE.InstancedMesh(sg, bm, n), m = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < 60; i++) { const u = i / 59; m.setPosition(-Wd / 2 + 1 + u * (Wd - 2), H - 1.2 - Math.abs(Math.sin(u * PI * 7)) * 0.6, -D / 2 + 0.5); im.setMatrixAt(k++, m); }
    for (let i = 0; i < 60; i++) { const u = i / 59; m.setPosition(Wd / 2 - 0.5, H - 1.2 - Math.abs(Math.sin(u * PI * 6)) * 0.6, -D / 2 + 1 + u * (D - 2)); im.setMatrixAt(k++, m); }
    g.add(im); }
  // lights: the warm key (shadows) from the desk lamp's side, a warm bounce, a back light, a rim on the case
  W.keyI = qn('key', 150);
  const key = new THREE.SpotLight('#ffb067', W.keyI, 44, 0.8, 0.55, 1.6); key.position.set(-8, 10, 3.5); key.target.position.set(2, 4, -5.2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; scene.add(key); scene.add(key.target); W.key = key;
  const bounce = new THREE.PointLight('#ff9a52', 14, 18, 1.4); bounce.position.set(1, 1.5, 0); scene.add(bounce);
  const back = new THREE.PointLight('#ffa860', 26, 22, 1.5); back.position.set(0, 9, -10); scene.add(back);
  const rimC = new THREE.SpotLight('#ffcf9a', 60, 30, 0.6, 0.6, 1.5); rimC.position.set(12, 10, 2); rimC.target.position.set(CASE.x, 5, CASE.z); scene.add(rimC); scene.add(rimC.target);
  W.lampI = 20; W.lampL = new THREE.PointLight('#ffb36b', W.lampI, 14, 1.6); W.lampL.position.set(10.6, 6.2, -2.0); scene.add(W.lampL);
}
