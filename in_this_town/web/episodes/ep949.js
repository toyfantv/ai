// ep949 "Coolkidd Ragebaits Elliot": a remake of YouTube dI7RBsasmPM (Raze24, Forsaken), shot for shot on its ORIGINAL
// soundtrack (build/ep949/mix.wav; tools/ep949/mktl.py times Elliot's lines from the original's captions), 21.2 s, 9:16.
// Coolkidd (all red, a propeller beanie, "I'm cOOl" on his shirt) keeps pushing a crosswalk button. The DON'T WALK box answers
// "WAIT" in words that get louder (WAIT. / WAIT! / WAIT DUDE! / WAAIT! / WAAAIT!), because Elliot (yellow, red ROBLOX visor,
// headset) is the one at the other end, in a dark room, a big orange button on his desk. He loses it: OH MY GOD, he's trolling,
// GRR, GODDDD!!! and his face goes down onto the desk. Sets: Polyfork's Neighborhood Pathways kit (engine/door741.js suburb(),
// CC BY 4.0) with a code-built signal pole; Elliot's room code-built with Polyfork furniture (LICENCE_ep949.md). Cast: ep907's
// procedural blocky bodies (limbs baked before jointify, soles planted, contact shadows) with Alti Wyre faces. Warm light
// (amber key, warm bounce, gentle rims), vivid and clear, render samples 1. Every state is a pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { suburb } from '../engine/door741.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, S = 3.4;
const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- the timeline (read off the original frame by frame) ----
const CUT = { a: 0, b: 4.65, c: 5.85, d: 7.3, e: 11.32, f: 15.92, g: 16.9, h: 20.12 };
// Coolkidd's presses (the moment the finger hits the button)
const PRESS = [1.08, 3.0, 4.08, 4.78, 5.4, 7.45, 8.38, 9.4, 10.25, 15.98, 20.22];
// the DON'T WALK box's bottom line
const SIGN = [[0, 'WAIT'], [7.3, 'WAIT.'], [8.45, 'WAIT!'], [9.65, 'WAIT|DUDE!'], [10.35, 'WAAIT!'], [16.15, 'WAIT!'], [20.45, 'WAAAIT!']];
// Elliot's orange button
const EPRESS = [6.25, 15.45, 16.98, 17.74];
const SLAM = 19.3;

// ---- places ----
const CK0 = v3(-64, 0, -5.0);          // Coolkidd on the kerb, his back to the road, facing -z
const POLE = v3(-62.2, 0, -6.9);        // the signal pole, to his right
const BY0 = v3(-63.5, 0, 19.0);         // the burger-hat bystander across the road
const RM = v3(0, 0, 900);               // Elliot's room (far from the street)

// ---- helpers (ep907's) ----
const _m4 = new THREE.Matrix4();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function rs(c) {
  c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ';
  c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.visible = true; }); c.legs.forEach((l) => { l.rotation.set(0, 0, 0); l.visible = true; });
  c.hips.position.y = 2; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.position.y = 0;
}
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y += clamp(a, -lim, lim) * k; c.neck.rotation.x += clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.6, 0.6) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], s = c.root.getWorldScale(v3()).x * QS, a = c.J.ua * s, b = c.J.fa * s, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
// a point in the character's own frame (x outward on that arm's side, y up from the root, z forward)
const side = (c, s, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * c.sx[s], y, z)); };
const handOf = (c, s = 0) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.7, 0)); };
function face(c, name, t, ph, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme || undefined }); }
function talk(t) { for (const l of ctx.TL.lines) if (t >= l.start && t < l.end + 0.05) return visemeAt(l.text, l.start, l.end + 0.05, t); return null; }
const ease = (a, b, t) => smooth(a, b, t);
// keyframes [[t, value]] -> eased value (numbers or Vector3s)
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
const PFIDS = ['office-desk-021eb3', 'task-chair-ccd944', 'desk-monitor-32cfce', 'table-lamp-e25998', 'floor-lamp-f0ba3f', 'floor-houseplant-8fad17', 'hamburger-060fd6', 'traffic-light-5e5ae6', 'fire-hydrant-b68b17', 'open-kitchen-shelf-f751de'];
async function loadPF() { const ldr = new GLTFLoader(); await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { console.warn('pf ' + id, e.message); } })); }
function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}, parent) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = g.scene.clone(true); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  (parent || W.scene).add(m); return m;
}
const bbox = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

// the signal pole: grey post, the "Push to cross" box with its round button, the DON'T WALK box (its bottom line changes)
function signalPole() {
  const g = new THREE.Group(), metal = std('#a9b0b8', { roughness: 0.38, metalness: 0.55 }), dark = std('#2a2f38', { roughness: 0.5, metalness: 0.3 });
  cyl(0.42, 0.48, 16, metal, 0, 8, 0, g, 24);
  cyl(0.62, 0.7, 0.5, dark, 0, 0.25, 0, g, 24);
  // the push box: faces +z (the kerb)
  const push = new THREE.Group(); push.position.set(-0.1, 4.75, 0.5); g.add(push);
  box(1.05, 1.75, 0.34, std('#c9ced6', { roughness: 0.45, metalness: 0.25 }), 0, 0, 0, push);
  const lbl = canvasTex(256, 256, (x, w) => { x.fillStyle = '#c9ced6'; x.fillRect(0, 0, w, w); x.fillStyle = '#1a1c22'; x.font = '800 54px Arial'; x.textAlign = 'center'; x.fillText('Push', w / 2, 70); x.fillText('to', w / 2, 128); x.fillText('cross', w / 2, 186); });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: lbl, roughness: 0.6 })); lm.position.set(0, 0.36, 0.175); push.add(lm);
  const ring = cyl(0.34, 0.36, 0.1, dark, 0, -0.45, 0.2, push, 28); ring.rotation.x = Math.PI / 2;
  g.btnM = new THREE.MeshStandardMaterial({ color: '#e6e8ec', roughness: 0.25, metalness: 0.6, emissive: '#ffb347', emissiveIntensity: 0 });
  g.btn = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.16, 28), g.btnM); g.btn.rotation.x = Math.PI / 2; g.btn.position.set(0, -0.45, 0.27); g.btn.castShadow = true; push.add(g.btn);
  g.btnRest = 0.27; g.push = push;
  // the DON'T WALK box: navy, to the right of the push box (seen from the kerb), turned a little toward the kerb
  const sb = new THREE.Group(); sb.position.set(1.05, 5.0, 0.45); sb.rotation.y = -0.3; g.add(sb);
  box(1.55, 2.1, 0.95, std('#17244f', { roughness: 0.42, metalness: 0.2 }), 0, 0, 0, sb);
  box(1.62, 0.12, 1.02, std('#101a3a'), 0, 1.1, 0, sb);
  g.signCv = document.createElement('canvas'); g.signCv.width = 384; g.signCv.height = 512;
  g.signTex = new THREE.CanvasTexture(g.signCv); g.signTex.colorSpace = THREE.SRGBColorSpace; g.signTex.anisotropy = 8;
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.87), new THREE.MeshStandardMaterial({ map: g.signTex, roughness: 0.35, emissive: '#ffffff', emissiveMap: g.signTex, emissiveIntensity: 0.55 }));
  sm.position.set(0, 0, 0.48); sb.add(sm); g.signBox = sb;
  g.last = '';
  g.setText = (txt, glow) => {
    if (txt + glow === g.last) return; g.last = txt + glow;
    const x = g.signCv.getContext('2d'), w = 384, h = 512;
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#132150'); bg.addColorStop(1, '#0c1638'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 12; i++) x.fillRect(0, i * 44, w, 2);
    x.textAlign = 'center'; x.fillStyle = glow ? '#ffb03a' : '#ff8a1c'; x.shadowColor = '#ff7a00'; x.shadowBlur = glow ? 18 : 8;
    x.font = '900 86px Arial'; x.fillText("DON'T", w / 2, 120); x.fillText('WALK', w / 2, 215);
    const ln = txt.split('|'); const fs = ln.some((l) => l.length > 6) ? 74 : 84; x.font = `900 ${fs}px Arial`;
    ln.forEach((l, i) => x.fillText(l, w / 2, 340 + i * 86 - (ln.length - 1) * 30));
    g.signTex.needsUpdate = true;
  };
  g.setText('WAIT', false);
  return g;
}
// the propeller beanie: four coloured panels, a brim band, a green propeller on a stem
function beanie() {
  const g = new THREE.Group(), cols = ['#ffd21f', '#1f57e8', '#e8231f', '#8a2be2'];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 12, i * Math.PI / 2, Math.PI / 2, 0, Math.PI / 2), std(cols[i], { roughness: 0.5 })); m.scale.set(1, 0.72, 1); m.castShadow = true; g.add(m); }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.82, 0.12, 32, 1, true), std('#ffd21f', { side: THREE.DoubleSide })); band.position.y = 0.04; g.add(band);
  cyl(0.06, 0.06, 0.32, std('#e8231f'), 0, 0.68, 0, g, 10);
  g.prop = new THREE.Group(); g.prop.position.y = 0.84; g.add(g.prop);
  const pm = std('#2fd14a', { roughness: 0.4 });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.16), pm); b.position.x = s * 0.33; b.rotation.x = s * 0.25; b.castShadow = true; g.prop.add(b); }
  cyl(0.08, 0.08, 0.08, std('#e8231f'), 0, 0, 0, g.prop, 10);
  return g;
}
// Elliot's red visor with ROBLOX on the band, and his headset
function visor() {
  const g = new THREE.Group(), red = std('#d8161d', { roughness: 0.5 });
  const txt = canvasTex(1024, 128, (x, w, h) => { x.fillStyle = '#d8161d'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = '900 86px Arial'; x.textAlign = 'center'; x.fillText('ROBLOX', w * 0.5, 100); });
  txt.offset.x = 0.25;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.26, 40, 1, true), new THREE.MeshStandardMaterial({ map: txt, roughness: 0.5, side: THREE.DoubleSide }));
  band.scale.set(1, 1, 0.98); g.add(band);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.07, 40, 1, false, -1.05, 2.1), red); brim.position.set(0, -0.12, 0.25); brim.rotation.x = 0.12; brim.scale.set(1, 1, 1.05); g.add(brim);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function headset() {
  const g = new THREE.Group(), blk = std('#18191d', { roughness: 0.4, metalness: 0.3 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.07, 8, 32, Math.PI), blk); g.add(arc);
  for (const s of [-1, 1]) { const cup = cyl(0.3, 0.3, 0.2, blk, s * 0.8, 0, 0, g, 24); cup.rotation.z = Math.PI / 2; }
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8), blk); boom.rotation.set(Math.PI / 2 - 0.15, 0, 0.5); boom.position.set(-0.72, -0.28, 0.4); g.add(boom);
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), blk); mic.position.set(-0.52, -0.42, 0.78); g.add(mic);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// a black keyboard: a slab with instanced keys (they hop on the slam)
function keyboard() {
  const g = new THREE.Group(); box(2.7, 0.14, 0.95, std('#16171b', { roughness: 0.35, metalness: 0.3 }), 0, 0.07, 0, g);
  const kg = new THREE.BoxGeometry(0.15, 0.09, 0.14), km = std('#24262c', { roughness: 0.5 });
  const nx = 15, nz = 5; g.keys = new THREE.InstancedMesh(kg, km, nx * nz); g.keys.castShadow = true; g.keys.receiveShadow = true; g.add(g.keys); g.nk = nx * nz;
  g.kp = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) g.kp.push(v3(-1.2 + i * 0.172, 0.18, -0.34 + j * 0.17));
  g.setKeys = (fn) => { const m = new THREE.Matrix4(); g.kp.forEach((p, i) => { const d = fn(i); m.makeRotationFromEuler(new THREE.Euler(d.rx || 0, 0, d.rz || 0)); m.setPosition(p.x, p.y + (d.y || 0), p.z); g.keys.setMatrixAt(i, m); }); g.keys.instanceMatrix.needsUpdate = true; };
  g.setKeys(() => ({}));
  return g;
}
// the big orange button
function orangeButton() {
  const g = new THREE.Group();
  cyl(0.62, 0.68, 0.16, std('#1b1c20', { roughness: 0.4, metalness: 0.4 }), 0, 0.08, 0, g, 32);
  g.m = new THREE.MeshStandardMaterial({ color: '#ff6a10', roughness: 0.28, emissive: '#ff5a00', emissiveIntensity: 0.15 });
  g.dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), g.m); g.dome.position.y = 0.14; g.dome.scale.y = 0.75; g.dome.castShadow = true; g.add(g.dome);
  g.light = new THREE.PointLight('#ff8a2a', 0, 9, 1.6); g.light.position.set(0, 0.9, 0.3); g.add(g.light);
  return g;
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
}
const _bc = new THREE.Vector3();
function lowY(list) {
  let lo = 1e9;
  for (const m of list) { m.updateMatrixWorld(true); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); }
  return lo;
}
function soleY(c) { c.root.updateMatrixWorld(true); const list = []; c.legs.forEach((l) => l.traverse((m) => { if (m.isMesh) list.push(m); })); return lowY(list); }
function plant(c, floor) { const d = soleY(c) - floor; c.root.position.y -= d; c.root.updateMatrixWorld(true); }
function contactShadows(scene) {
  const tex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const list = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: '#06060f', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = -1; m.visible = false; scene.add(m); list.push(m); }
  return () => {
    let n = 0; list.forEach((m) => { m.visible = false; });
    for (const [c, fl] of [[W.ck, W.floorCK], [W.by, W.floorBY]]) {
      c.legs.forEach((l) => { const p = l.localToWorld(v3(0, -2, 0.07)), m = list[n++]; m.visible = true; m.position.set(p.x, fl + 0.045, p.z); m.scale.set(2.0, 1, 2.4); m.rotation.y = c.root.rotation.y; m.material.opacity = 0.85; });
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

// ---- Coolkidd ----
function pressK(t) {   // 0..1 how far the finger is in (1 = on the button), and the last press index
  let k = 0, idx = -1;
  PRESS.forEach((p, i) => { const a = t - p; if (a > -0.14 && a < 0.16) { const v = a < 0 ? smooth(-0.14, 0, a) : 1 - smooth(0.04, 0.16, a); if (v > k) { k = v; idx = i; } } });
  return { k, idx };
}
function poseCK(t) {
  const c = W.ck; rs(c);
  c.root.position.copy(CK0); c.root.rotation.y = Math.PI + 0.32;   // faces -z, turned a little toward the pole on his right
  const { k } = pressK(t);
  // bounce on each press, a little sway: he is having fun
  c.torso.rotation.z = Math.sin(t * 3.1) * 0.03; c.torso.rotation.x = -0.04 * k;
  c.root.updateMatrixWorld(true);
  W.pole.updateMatrixWorld(true);
  const btn = W.pole.btn.getWorldPosition(v3()), out = v3(0, 0, 1).applyQuaternion(W.pole.push.getWorldQuaternion(new THREE.Quaternion()));
  // his right hand: hovering a little off the button, in on each press (the arm stays out, as in the original)
  const hover = btn.clone().addScaledVector(out, 0.75).add(v3(0, -0.15, 0));
  const tgt = hover.lerp(btn.clone().addScaledVector(out, 0.28), k);
  const settle = smooth(0, 0.6, t);
  reach(c, 0, side(c, 0, 1.8, 2.4, 0.6).lerp(tgt, settle), v3(c.sx[0] * 0.6, -1, -0.4));
  // the other hand on his hip
  reach(c, 1, side(c, 1, 1.4, 2.25, 0.3), v3(c.sx[1], -0.4, -1));
  plant(c, W.floorCK);
  // he watches the box; in the front shot he grins at us
  const sh = W.shotName;
  if (sh === 'front') lookAtP(c, ctx.camera.position, 0.7); else lookAtP(c, W.pole.signBox.getWorldPosition(v3()), 0.8);
  face(c, (sh === 'front' || k > 0.5) ? 'grin' : 'smug', t, 0.3);
  c.root.updateMatrixWorld(true);
  // the hat's propeller spins
  W.beanie.prop.rotation.y = t * 22;
}
function poseBY(t) {
  const c = W.by; rs(c);
  c.root.position.copy(BY0); c.root.rotation.y = yawTo(BY0, CK0) + 0.4;
  reach(c, 0, side(c, 0, 1.3, 2.1, 0.3), v3(c.sx[0], -1, -0.3)); reach(c, 1, side(c, 1, 1.3, 2.1, 0.3), v3(c.sx[1], -1, -0.3));
  c.torso.rotation.z = Math.sin(t * 1.7) * 0.02;
  plant(c, W.floorBY); lookAtP(c, headP(W.ck), 0.6);
  face(c, 'bored', t, 0.6);
  c.root.updateMatrixWorld(true);
}

// ---- Elliot (seated, faces +z; his right hand is arms[0] at -x) ----
function eSeat(c, t) {
  c.root.position.copy(W.eRoot); c.root.rotation.y = 0;
  c.hips.position.y = 2.4;
  c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; });
  c.root.updateMatrixWorld(true);
  const list = []; c.legs.forEach((l) => l.traverse((m) => { if (m.isMesh) list.push(m); }));
  c.hips.position.y += (W.seatY + 0.02 - lowY(list)) / QS;
  c.knee?.forEach((k) => { k.rotation.x = Math.PI / 2 - 0.1; });
}
function poseE(t) {
  const c = W.el; rs(c); eSeat(c, t);
  const kb = W.kb.getWorldPosition(v3()), btn = W.ob.dome.getWorldPosition(v3()).add(v3(0, 0.38, 0));
  const press = (p, s = 0.2) => { const a = t - p; return a > -s && a < 0.22 ? (a < 0 ? smooth(-s, 0, a) : 1 - smooth(0.06, 0.22, a)) : 0; };
  let pr = 0; for (const p of EPRESS) pr = Math.max(pr, press(p));
  // torso: pitch (forward +), turn, the slam
  const lean = keys([[0, 0.05], [11.4, 0.05], [11.6, -0.12], [12.3, -0.08], [12.55, 0.35], [13.05, 0.3], [13.25, 0.02], [15.0, 0.06], [16.9, 0.1], [17.05, 0.22], [17.6, 0.12], [17.95, 0.5], [18.45, 0.42], [18.6, -0.05], [19.2, -0.1], [19.36, 1.18], [21.5, 1.18]], t);
  const turn = keys([[0, 0], [18.5, 0], [18.75, -0.55], [19.18, -0.5], [19.36, 0], [21.5, 0]], t);
  const bump = t > SLAM + 0.06 && t < SLAM + 0.5 ? Math.sin((t - SLAM - 0.06) / 0.44 * Math.PI * 3) * 0.05 * (1 - (t - SLAM) / 0.5) : 0;
  c.torso.rotation.x = lean + bump; c.torso.rotation.y = turn;
  // OHHHH: a slow head shake; This kid is trolling: shakes his head
  c.neck.rotation.y = (t > 13.7 && t < 15.0 ? Math.sin(t * 9) * 0.22 : 0) + (t > 12.5 && t < 13.05 ? Math.sin(t * 6) * 0.15 : 0);
  c.neck.rotation.x = keys([[0, 0], [17.9, 0], [18.05, 0.35], [18.45, 0.3], [18.6, 0], [19.25, 0], [19.4, 0.25], [21.5, 0.25]], t);
  // the slam: his head comes to rest on the keys, never through the desk
  if (t > SLAM - 0.1) { const hl = []; c.neck.traverse((m) => { if (m.isMesh && m.visible && !m.userData.noAO) hl.push(m); });
    for (let i = 0; i < 40; i++) { c.root.updateMatrixWorld(true); if (lowY(hl) >= W.deskTop + 0.34) break; c.torso.rotation.x -= 0.015; } }
  c.root.updateMatrixWorld(true);
  // hands
  const keyL = kb.clone().add(v3(0.75, 0.25, 0.05)), keyR = kb.clone().add(v3(-0.75, 0.25, 0.05));
  const head = (s) => side(c, s, 1.05, 4.75, 0.35);
  const up = (s) => side(c, s, 1.9, 6.0, 1.0);
  const faceH = (s) => side(c, s, 0.55, 4.0, 1.05);
  const fist = (s) => side(c, s, 0.9, 3.4, 1.5).add(v3(0, Math.sin(t * 38) * 0.06, 0));
  const slamH = (s) => kb.clone().add(v3(s ? 1.95 : -1.95, 0.32, -0.1));
  const flail = (s) => side(c, s, 2.0, 4.6, 0.8);
  const btnHover = btn.clone().add(v3(0.1, 0.55, -0.15)), btnIn = btn.clone().add(v3(0, 0.12, 0));
  const R0 = (x) => x;
  let rh, lh;
  if (t < 11.32) { rh = keyR.clone().lerp(btnHover, smooth(5.95, 6.12, t) * (1 - smooth(6.45, 6.7, t))).lerp(btnIn, press(6.25)); lh = keyL; }
  else if (t < 15.92) {
    rh = keys([[11.32, keyR], [11.5, up(0)], [11.85, up(0)], [12.05, head(0)], [12.4, head(0)], [12.6, faceH(0)], [13.05, faceH(0)], [13.2, side(c, 0, 0.6, 4.1, 3.3)], [13.62, side(c, 0, 0.6, 4.1, 3.3)], [13.8, head(0)], [14.95, head(0)], [15.12, btnHover], [21, btnHover]], t);
    rh.lerp(btnIn, press(15.45));
    lh = keys([[11.32, keyL], [11.5, up(1)], [11.85, up(1)], [12.05, head(1)], [12.4, head(1)], [12.6, faceH(1)], [13.05, faceH(1)], [13.25, keyL], [21, keyL]], t);
  } else if (t < SLAM - 0.08) {
    rh = keys([[15.9, btnHover], [17.9, btnHover], [18.05, head(0)], [18.45, head(0)], [18.62, fist(0)], [21, fist(0)]], t);
    rh.lerp(btnIn, Math.max(press(16.98), press(17.74)));
    lh = keys([[15.9, keyL], [17.9, keyL], [18.05, head(1)], [18.45, head(1)], [18.62, fist(1)], [21, fist(1)]], t);
  } else {
    const a = smooth(SLAM - 0.08, SLAM + 0.06, t), f = t > SLAM + 0.35 ? smooth(SLAM + 0.35, SLAM + 0.5, t) * (1 - smooth(19.75, 19.95, t)) : 0;
    const wav = (s) => flail(s).add(v3(0, Math.sin(t * 26 + s) * 0.5, Math.cos(t * 22 + s) * 0.3));
    rh = fist(0).lerp(slamH(0), a).lerp(wav(0), f); lh = fist(1).lerp(slamH(1), a).lerp(wav(1), f);
  }
  void R0;
  reach(c, 0, rh, v3(c.sx[0] * 0.8, -1, -0.5)); reach(c, 1, lh, v3(c.sx[1] * 0.8, -1, -0.5));
  // where he looks: the keyboard / the button / up / us
  if (t < 11.32) lookAtP(c, kb.clone().add(v3(0, 0.6, 1.5)), 0.5);
  // faces
  let fc = 'bored';
  if (t < 11.32) fc = t < 6.0 ? 'bored' : 'neutral';
  else if (t < 12.45) fc = 'fury'; else if (t < 13.1) fc = 'pain'; else if (t < 13.7) fc = 'angry'; else if (t < 15.0) fc = 'skeptic'; else if (t < 15.92) fc = 'bored';
  else if (t < 17.75) fc = 'angry'; else if (t < 18.5) fc = 'fury'; else if (t < 19.25) fc = 'angry'; else fc = 'scream';
  const vis = talk(t);
  face(c, fc, t, 0.7, { noBlink: ['scream', 'fury'].includes(fc), viseme: vis });
  c.root.updateMatrixWorld(true);
  // the dome goes in on each press; it glows; the keys hop on the slam
  W.ob.dome.position.y = 0.14 - 0.12 * pr;
  const glow = Math.max(pr, ...EPRESS.map((p) => (t > p && t < p + 0.5 ? 1 - (t - p) / 0.5 : 0)));
  W.ob.m.emissiveIntensity = 0.15 + 2.4 * glow; W.ob.light.intensity = 26 * glow;
  const ka = t - SLAM;
  W.kb.setKeys((i) => { if (ka < 0 || ka > 0.6) return {}; const h = Math.max(0, Math.sin(clamp((ka - R(i) * 0.05) / 0.32) * Math.PI)) * (0.35 + R(i + 9) * 0.45); return { y: h, rx: (R(i + 3) - 0.5) * h * 2, rz: (R(i + 5) - 0.5) * h * 2 }; });
  W.ob.position.y = W.obY + (ka > 0 && ka < 0.5 ? Math.max(0, Math.sin(ka / 0.28 * Math.PI)) * 0.35 * (1 - ka / 0.5) : 0);
}

// ---- shots (9:16; the 4:5 / vertical first: medium shots, Elliot waist-up with headroom) ----
function shots() {
  const S0 = [], add = (name, t0, f) => S0.push({ name, t0: () => t0, f, t1: () => 0 });
  const sb = () => W.pole.signBox.getWorldPosition(v3());
  // A: over Coolkidd's right shoulder onto the box (the road behind the camera, the lawn and trees beyond the pole)
  add('press', CUT.a, (u) => { const s = sb(); return { pos: v3(lerp(-58.2, -58.6, u), 5.6, lerp(1.4, 0.9, u)), look: s.clone().add(v3(-1.6, -1.1, 0)), fov: 52 }; });
  // B: in front of him, low: the arm out to the button, the road and the burger-hat man behind
  add('front', CUT.b, (u) => { const h = headP(W.ck); return { pos: h.clone().add(v3(lerp(-3.9, -3.4, u), -1.7, lerp(-8.9, -8.1, u))), look: h.clone().add(v3(0.9, -1.0, 0)), fov: 60 }; });
  add('el1', CUT.c, (u) => { const h = W.eHead; return { pos: h.clone().add(v3(lerp(2.2, 1.8, u), 0.9, lerp(8.6, 8.0, u))), look: h.clone().add(v3(0.1, -1.1, 0)), fov: 50 }; });
  add('press2', CUT.d, (u) => { const s = sb(); return { pos: v3(lerp(-57.6, -58.6, u), lerp(5.4, 5.6, u), lerp(0.6, -0.4, u)), look: s.clone().add(v3(lerp(-1.4, -0.9, u), -0.9, 0)), fov: lerp(52, 46, u) }; });
  add('el2', CUT.e, (u) => { const h = W.eHead; return { pos: h.clone().add(v3(lerp(-3.0, -1.4, u), 1.1, lerp(9.0, 8.4, u))), look: h.clone().add(v3(0, -1.0, 0)), fov: 54 }; });
  add('sign3', CUT.f, (u) => { const s = sb(); return { pos: v3(lerp(-59.8, -60.1, u), 5.2, lerp(-1.6, -2.0, u)), look: s.clone().add(v3(-0.6, -0.6, 0)), fov: 48 }; });
  add('el3', CUT.g, (u) => { const h = W.eHead; return { pos: h.clone().add(v3(lerp(1.0, 0.6, u), 0.9, lerp(8.4, 7.8, u))), look: h.clone().add(v3(0, -1.0, 0)), fov: 50 }; });
  // GRR: from his left side (the chair shows), rising and swinging behind him as he slams down
  add('el3b', 18.5, (u, t) => { const c = W.eHead0; const a = smooth(19.15, 19.6, t); return { pos: c.clone().add(v3(lerp(lerp(8.4, 7.9, smooth(18.5, 19.15, t)), 5.0, a), lerp(0.6, 4.4, a), lerp(3.4, -3.4, a))), look: c.clone().add(v3(0, lerp(-1.0, -2.2, a), lerp(0.2, 1.1, a))), fov: lerp(52, 54, a) }; });
  add('sign4', CUT.h, (u) => { const s = sb(); return { pos: v3(lerp(-59.2, -59.5, u), 5.3, lerp(-1.2, -1.7, u)), look: s.clone().add(v3(-0.9, -0.7, 0)), fov: 46 }; });
  S0.sort((a, b) => a.t0() - b.t0());
  S0.forEach((x, i) => { if (S0[i + 1]) { const v = S0[i + 1].t0(); x.t1 = () => v; } }); S0[S0.length - 1].t1 = () => ctx.dur + 1; return S0;
}
const INDOOR = (n) => n.startsWith('el');

// ---- the frame ----
function renderAt(t) {
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  const inside = INDOOR(sh.name);
  applyEnv(ctx, inside ? W.ENV_IN : W.ENV_OUT);
  W.roomLights.forEach((l) => { l.visible = inside; }); W.outLights.forEach((l) => { l.visible = !inside; });
  // the sign
  let txt = SIGN[0][1]; for (const [s, x] of SIGN) if (t >= s) txt = x;
  const pk = pressK(t);
  W.pole.setText(txt, pk.k > 0.6);
  W.pole.btn.position.z = W.pole.btnRest - 0.08 * pk.k; W.pole.btnM.emissiveIntensity = pk.k > 0.7 ? 1.2 : 0;
  poseCK(t); poseBY(t); poseE(t);
  sh = shotAt(W.shots, t);   // after the poses (shots follow the heads)
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.contact();
  // rims follow the camera (warm-pink and cool-blue, gentle)
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x);
    W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  // particles: dust motes in the lamp light; a puff off the desk on the slam
  const dl = [];
  if (inside) for (let i = 0; i < 26; i++) { const ph = R(i) * 40; dl.push({ t0: -ph, pos: W.eHead0.clone().add(v3((R(i + 1) - 0.5) * 9, -1.6 + R(i + 2) * 5, (R(i + 3) - 0.5) * 6)), vel: v3((R(i + 4) - 0.5) * 0.25, 0.08, (R(i + 5) - 0.5) * 0.2), size: 0.05, grow: 0, dur: 1e9, color: '#ffd9a0', alpha: 0.5, rise: 0 }); }
  if (t > SLAM) for (let j = 0; j < 12; j++) dl.push({ t0: SLAM + j * 0.008, pos: W.kb.getWorldPosition(v3()).add(v3((R(j + 50) - 0.5) * 3, 0.3, (R(j + 51) - 0.5) * 1.2)), vel: v3((R(j + 52) - 0.5) * 5, 1.2 + R(j + 53), (R(j + 54) - 0.5) * 3), size: 0.45, grow: 1.6, dur: 0.6, color: '#e8dccb', alpha: 0.35, rise: 0.2 });
  W.smoke.set(t, dl);
  vfx(t, sh);
  colourAt(t);
  const shake = Math.max(t > SLAM && t < SLAM + 0.45 ? 1.3 * (1 - (t - SLAM) / 0.45) : 0, t > 11.4 && t < 11.75 ? 0.5 * (1 - (t - 11.4) / 0.35) : 0, t > 19.3 && t < 20.05 ? 0.25 : 0);
  const flash = (t >= SLAM && t < SLAM + 2 / 60) ? 0.2 : 0;
  // captions only on Elliot's shots (as in the original)
  frame(ctx, t, sh, { steady: true, shake, flash, flashColor: '#fff1dc', shadowSpan: 40, capT: t, captionsOff: inside ? 1e9 : -1 });
  return sh.name;
}
function colourAt(t) {
  if (Q.get('nocm')) return W.cm.set({ mono: 0 });
  // GODDDD: the slam's colour-to-mono beat; only Elliot keeps his colour
  const a = t - SLAM - 1 / 60; if (a >= 0 && a < 0.22) return W.cm.set({ mono: 1 - smooth(0.17, 0.22, a), contrast: 1.5, only: [W.el.root], keepSat: 1.4, tint: '#ffffff' });
  return W.cm.set({ mono: 0 });
}
function vfx(t, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  if (im.uChroma) im.uChroma.value = 0;   // no colour split (it doubles edges: ghosting)
  const q = K.remap(t, SLAM + 1 / 60, SLAM + 0.45); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = 0.035 * (1 - q); K.setImpactTargetWorldPos(W.impact, W.kb.getWorldPosition(v3()), ctx.camera); }
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  let focus = Math.max(f(11.4, 0.5, 0.7), f(13.15, 0.35, 0.45), f(16.98, 0.3, 0.45), f(SLAM, 0.7, 0.95), f(10.35, 0.3, 0.4), f(20.45, 0.35, 0.5));
  if (sh.name === 'el3b' && t > 18.55 && t < 19.2) focus = Math.max(focus, 0.35);
  let cx = 0.5, cy = 0.42;
  if (INDOOR(sh.name)) { const p = W.eHeadNow().project(ctx.camera); cx = clamp(p.x * 0.5 + 0.5, 0.2, 0.8); cy = clamp(0.5 - p.y * 0.5, 0.2, 0.8); }
  else { const p = W.pole.signBox.getWorldPosition(v3()).project(ctx.camera); cx = clamp(p.x * 0.5 + 0.5, 0.2, 0.8); cy = clamp(0.5 - p.y * 0.5, 0.2, 0.8); }
  const impact = Math.round(t * 60) === Math.round(SLAM * 60) ? 1 : 0;
  W.afx.set(t, { focus, streak: 0, angle: 0, cx, cy, impact });
}

export async function setup() {
  ctx = await initStage('ep949', { look: 'pro' });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  // the original's captions: chunky orange with a dark outline, low in the frame
  Object.assign(ctx.cap.style, { fontSize: '96px', top: '1330px', webkitTextStroke: '16px #5a1500', textShadow: '0 7px 0 rgba(40,8,0,0.55)', letterSpacing: '0px' });
  { const st = document.createElement('style'); st.textContent = '#cap .raze{color:#ffa21c}'; document.head.appendChild(st); }
  await Promise.all([loadAlti(['neutral', 'grin', 'smug', 'bored', 'fury', 'pain', 'angry', 'skeptic', 'scream', 'blink']), loadPF()]);
  // ---- light: the warm recipe (ep850 flag): amber key, warm bounce, cool dim fill; vivid and clear (no haze, no bloom) ----
  W.ENV_OUT = { ...DAY, ...P({ top: '#3f86d8', horizon: '#ffd8aa', haze: '#eccfae', sunColor: '#ffd29e', hemiSky: '#c4d4ee', hemiGround: '#6a5a44' }),
    sunDir: v3(qn('sx', 0.45), 0.62, qn('sz', 0.55)), sunI: qn('sun', 2.15), sunDisc: 0, hemiI: qn('hem', 0.55), amb: 0.06, envI: 0.38, bounce: 0.3, exposure: qn('ex', 1.2),
    bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.ENV_IN = { ...W.ENV_OUT, ...P({ top: '#1a1410', horizon: '#1a1410', haze: '#140f0c', sunColor: '#ffd29e', hemiSky: '#6a5c78', hemiGround: '#3a2a1e' }),
    sunI: 0, hemiI: qn('hemi', 0.42), amb: 0.05, envI: 0.18, exposure: qn('exi', 1.25), saturation: qn('sati', 1.25) };
  applyEnv(ctx, W.ENV_OUT);
  W.rims = [new THREE.DirectionalLight('#ff8a5c', 0.7), new THREE.DirectionalLight('#7fb6ff', 0.55)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  W.outLights = []; W.roomLights = [];
  // ---- the street ----
  W.sub = await suburb(scene);
  for (const id of ['yellow-school-bus']) { try { W.sub.place.of(id).forEach((o) => { o.visible = false; }); } catch (e) { console.warn('hide ' + id, e.message); } }
  W.sub.group.updateMatrixWorld(true);
  const groundAt = (x, z) => { const rc = new THREE.Raycaster(v3(x, 4, z), v3(0, -1, 0)); const h = rc.intersectObject(W.sub.group, true).find((q) => { let o = q.object, v = true; while (o) { v = v && o.visible; o = o.parent; } return v; }); return h ? h.point.y : 0; };
  W.floorCK = groundAt(CK0.x, CK0.z); W.floorBY = groundAt(BY0.x, BY0.z); const floorP = groundAt(POLE.x, POLE.z);
  console.warn(`ground: coolkidd ${W.floorCK.toFixed(2)} bystander ${W.floorBY.toFixed(2)} pole ${floorP.toFixed(2)} road ${groundAt(-64, 6.8).toFixed(2)}`);
  W.pole = signalPole(); W.pole.position.set(POLE.x, floorP, POLE.z); W.pole.rotation.y = 0.32; scene.add(W.pole);
  pf('traffic-light-5e5ae6', { x: POLE.x + 2.4, y: floorP, z: POLE.z - 0.6, ry: 0.32 });
  pf('fire-hydrant-b68b17', { x: CK0.x - 4.2, y: W.floorCK, z: CK0.z - 1.8, ry: 0.8 });
  // the zebra crossing beside him
  { const wm = std('#f4f2ea', { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }); const yr = groundAt(-60, 6.8);
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.5).rotateX(-Math.PI / 2), wm); m.position.set(-58.5, yr + 0.03, -1.4 + i * 2.9); m.receiveShadow = true; scene.add(m); } }
  // the easter eggs: an A-frame sign across the road (TOY FAN TV) and the two song covers
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; res(x); }, undefined, () => res(null)));
    const [ll, so] = await Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]); W.eggs = { ll, so };
    const card = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 150); x.font = '700 34px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 210); }); W.card = card;
    const sign = (tex, p, ry, wd = 3.4, ht = 3.4) => { const g = new THREE.Group(); const legM = std('#3a3a40'); box(wd + 0.4, ht + 0.4, 0.2, std('#fbfbf6'), 0, ht / 2 + 1.6, 0, g);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, ht), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); m.position.set(0, ht / 2 + 1.6, 0.11); g.add(m);
      box(0.18, 1.8, 0.18, legM, -wd / 2, 0.9, 0, g); box(0.18, 1.8, 0.18, legM, wd / 2, 0.9, 0, g); g.position.copy(p); g.rotation.y = ry; scene.add(g); return g; };
    sign(card, v3(-71, groundAt(-71, 21), 21), Math.PI + 0.3, 5.2, 2.6); }
  // ---- the cast ----
  U.skinGlow = 0.12;
  const cache = {};
  const cool = canvasTex(256, 256, (x, w) => { x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, w, w); x.fillStyle = '#6e0008'; x.font = 'italic 700 64px "Comic Sans MS", Arial'; x.textAlign = 'center'; x.fillText("I'm cOOl", w / 2, 110); x.font = 'italic 700 40px "Comic Sans MS", Arial'; x.fillText('and fun today', w / 2, 170); });
  W.ck = castOf({ skin: '#d01218', shirt: '#c8101a', sleeves: '#c8101a', pants: '#b80e17', shoes: '#a50c14' }, cache, true);
  const decal = (c, tex, y, back = false) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); d.position.set(0, y, back ? -0.505 : 0.505); if (back) d.rotation.y = Math.PI; c.torso.add(d); };
  decal(W.ck, cool, 1.0); decal(W.ck, cool, 1.0, true);
  W.beanie = beanie(); W.beanie.position.set(0, 1.2, 0); W.ck.neck.add(W.beanie);
  W.by = castOf({ skin: '#f1dcb8', shirt: '#3b7f4a', sleeves: '#3b7f4a', pants: '#3a3f4a', shoes: '#22252c', hair: '#2a1d14', hairStyle: 'short' }, cache);
  { const n = W.by.neck; const b = pf('hamburger-060fd6', { x: 0, y: 1.4, z: 0, s: 6 }, n); b.scale.setScalar(S * 6 / QS / 1); const bb = bbox(b); console.warn('burger size ' + bb.getSize(v3()).toArray().map((x) => x.toFixed(2)).join(','));
    const gl = std('#111', { roughness: 0.2, metalness: 0.5 }); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20), gl); r.position.set(s * 0.3, 0.82, 0.66); n.add(r); } box(0.22, 0.04, 0.04, gl, 0, 0.84, 0.66, n); W.burger = b; }
  W.el = castOf({ skin: '#f5cd30', shirt: '#d8161d', sleeves: '#f5cd30', pants: '#2b2f3a', shoes: '#18191d' }, cache, true);
  W.visor = visor(); W.visor.position.set(0, 1.12, 0.02); W.el.neck.add(W.visor);
  W.hs = headset(); W.hs.position.set(0, 0.72, 0); W.el.neck.add(W.hs);
  // ---- Elliot's room ----
  buildRoom(scene);
  W.contact = contactShadows(scene);
  W.smoke = smoke(scene, 80);
  W.afx = installActionFX(ctx);
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  // checks: soles on the ground, the seat under him
  for (const t of [0.5, 3.0, 5.0, 9.4]) { poseCK(t); poseBY(t); console.warn(`soles over the ground t=${t}: coolkidd ${(soleY(W.ck) - W.floorCK).toFixed(3)} bystander ${(soleY(W.by) - W.floorBY).toFixed(3)}`); }
  for (const t of [6.2, 12.0, 17.0, 19.8]) { poseE(t); W.el.root.updateMatrixWorld(true); const list = []; W.el.legs.forEach((l) => l.children.filter((m) => m.isMesh).forEach((m) => list.push(m))); console.warn(`elliot t=${t}: thighs' underside ${lowY(list).toFixed(2)} seat ${W.seatY.toFixed(2)} floor ${RM.y}`); }
  renderer.compile(scene, camera);
  window.__ep949 = { W, THREE, ctx };
  console.warn('ep949 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), 19.4, {});
}
const c0 = (m) => { let o = m; while (o) { if (o === W.el.legs[0] || o === W.el.legs[1]) return true; o = o.parent; } return false; };

function buildRoom(scene) {
  const g = new THREE.Group(); g.position.copy(RM); scene.add(g); g.updateMatrixWorld(true); W.room = g;
  const Wd = 28, D = 22, H = 13;
  // floor: warm wood planks; walls: deep slate blue with a wainscot; a ceiling
  const wood = canvasTex(1024, 1024, (x, w, h) => { for (let i = 0; i < 16; i++) { const c = ['#6b4429', '#74492b', '#5f3b24', '#7a4f30'][i % 4]; x.fillStyle = c; x.fillRect(0, i * 64, w, 64); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, i * 64, w, 3); x.fillRect(((i * 397) % 900), i * 64, 3, 64); }
    for (let k = 0; k < 2200; k++) { x.fillStyle = `rgba(${R(k) > 0.5 ? '255,220,180' : '30,15,5'},0.06)`; x.fillRect(R(k + 1) * w, R(k + 2) * h, 40 + R(k + 3) * 120, 1.5); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2.5, 2.5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 })); fl.receiveShadow = true; g.add(fl);
  const wall = std('#2a3552', { roughness: 0.85 }), wain = std('#1d2540', { roughness: 0.7 });
  box(Wd, H, 0.4, wall, 0, H / 2, -D / 2, g); box(0.4, H, D, wall, -Wd / 2, H / 2, 0, g); box(0.4, H, D, wall, Wd / 2, H / 2, 0, g); box(Wd, H, 0.4, wall, 0, H / 2, D / 2, g);
  box(Wd, 3.2, 0.5, wain, 0, 1.6, -D / 2 + 0.05, g); box(0.5, 3.2, D, wain, -Wd / 2 + 0.05, 1.6, 0, g); box(0.5, 3.2, D, wain, Wd / 2 - 0.05, 1.6, 0, g);
  box(Wd, 0.3, D, std('#1c1f2a', { roughness: 0.9 }), 0, H, 0, g);
  // the desk (long axis x), in front of him
  const desk = pf('office-desk-021eb3', { x: 0, y: 0, z: 0, s: 1.15 }, g); let db = bbox(desk); const dc = db.getCenter(v3()), ds = db.getSize(v3());
  desk.position.x -= dc.x - RM.x; desk.position.z += (RM.z + 2.35) - dc.z; db = bbox(desk);
  const deskTop = db.max.y; W.deskTop = deskTop; console.warn('desk size ' + ds.toArray().map((x) => x.toFixed(2)).join(',') + ' top ' + deskTop.toFixed(2));
  W.kb = keyboard(); W.kb.position.set(RM.x + 0.1, deskTop, RM.z + 1.75); scene.add(W.kb);
  W.ob = orangeButton(); W.obY = deskTop; W.ob.position.set(RM.x - 2.25, deskTop, RM.z + 1.95); scene.add(W.ob);
  // a mouse and a mug
  box(0.32, 0.12, 0.5, std('#16171b', { roughness: 0.3 }), RM.x + 2.0, deskTop + 0.06, RM.z + 1.9, scene);
  { const mug = cyl(0.22, 0.2, 0.5, std('#f3efe6', { roughness: 0.35 }), RM.x + 2.7, deskTop + 0.25, RM.z + 3.0, scene); void mug; }
  // two monitors to his left, angled in (they don't hide him), lit warm
  const scr = canvasTex(512, 320, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#203a66'); gr.addColorStop(1, '#4a2a5e'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb03a'; x.font = '900 44px Arial'; x.fillText('CAM 1  CROSSWALK', 24, 60); x.fillStyle = '#ff4040'; x.beginPath(); x.arc(w - 40, 44, 14, 0, 7); x.fill(); });
  W.scrLight = new THREE.PointLight('#9fb6ff', 6, 8, 1.8); W.scrLight.position.set(RM.x + 1.8, deskTop + 1.4, RM.z + 2.2); scene.add(W.scrLight); W.roomLights.push(W.scrLight); void scr;
  // the chair behind him: the seat height decides where he sits
  const ch = pf('task-chair-ccd944', { x: RM.x, y: 0, z: RM.z - 0.85, ry: 0, s: 1.35 }, scene); const cb = bbox(ch);
  { ch.updateMatrixWorld(true); const hs = new THREE.Raycaster(v3(RM.x, RM.y + 20, RM.z - 0.85 + 0.35), v3(0, -1, 0)).intersectObject(ch, true); W.seatY = hs.length ? hs[0].point.y : RM.y + 2.2; console.warn('seat hits ' + hs.slice(0, 3).map((h) => h.point.y.toFixed(2)).join(' ')); } console.warn('chair size ' + cb.getSize(v3()).toArray().map((x) => x.toFixed(2)).join(',') + ' top ' + cb.max.y.toFixed(2));
  W.eRoot = v3(RM.x, RM.y, RM.z - 0.6);
  // a desk lamp on the right of the desk: the warm key (shadows)
  pf('table-lamp-e25998', { x: RM.x - 3.6, y: deskTop, z: RM.z + 2.9, ry: 0.6, s: 1.3 }, scene);
  const key = new THREE.SpotLight('#ffb067', qn('key', 160), 40, 0.75, 0.55, 1.6); key.position.set(RM.x - 5.5, RM.y + 9.5, RM.z + 7.5); key.target.position.set(RM.x, RM.y + 3.6, RM.z - 0.4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; scene.add(key); scene.add(key.target); W.roomLights.push(key);
  const bounce = new THREE.PointLight('#ff9a52', 14, 16, 1.4); bounce.position.set(RM.x + 1.5, RM.y + 1.2, RM.z + 5.5); scene.add(bounce); W.roomLights.push(bounce);
  const back = new THREE.PointLight('#ffa860', 30, 22, 1.5); back.position.set(RM.x + 6, RM.y + 8, RM.z - 8.5); scene.add(back); W.roomLights.push(back);
  const rimR = new THREE.SpotLight('#ffcf9a', 70, 30, 0.6, 0.6, 1.5); rimR.position.set(RM.x + 5, RM.y + 10, RM.z - 6); rimR.target.position.set(RM.x, RM.y + 4.2, RM.z - 0.5); scene.add(rimR); scene.add(rimR.target); W.roomLights.push(rimR);
  // the back wall: posters (the easter eggs), a shelf, a floor lamp, a plant, a framed window glow
  const poster = (tex, x, y, w, h) => { if (!tex) return; box(w + 0.25, h + 0.25, 0.1, std('#111'), x, y, -D / 2 + 0.3, g); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); m.position.set(x, y, -D / 2 + 0.36); g.add(m); };
  poster(W.eggs.ll, -6.2, 7.6, 3.4, 3.4); poster(W.eggs.so, 6.4, 7.8, 3.2, 3.2); poster(W.card, 0.6, 9.8, 4.6, 2.3);
  pf('open-kitchen-shelf-f751de', { x: -10, y: 0, z: -D / 2 + 1.4, s: 1.0 }, g);
  const fll = pf('floor-lamp-f0ba3f', { x: 10.5, y: 0, z: -D / 2 + 2.2, s: 1.3 }, g); void fll;
  const lampL = new THREE.PointLight('#ffb36b', 22, 14, 1.6); lampL.position.set(RM.x + 10.5, RM.y + 6.2, RM.z - D / 2 + 2.4); scene.add(lampL); W.roomLights.push(lampL);
  pf('floor-houseplant-8fad17', { x: -4.2, y: 0, z: -D / 2 + 2.0, s: 1.3 }, g);
  // a warm LED strip under the ceiling line on the back wall (dim, not neon-bright)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(Wd - 1, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#ff9b4a' })); strip.position.set(0, H - 0.6, -D / 2 + 0.3); g.add(strip);
  W.eHead0 = v3(RM.x, RM.y + 4.6, RM.z - 0.4);
  W.eHead = W.eHead0;
  W.eHeadNow = () => headP(W.el);
}
