// ep1006 "His Friends BURIED Him In The SAND": a remake of YouTube o-NE34mX3GQ (AuraRoblox), shot for shot on its ORIGINAL
// narration (build/ep1006/mix.wav, untouched), 28.6 s, 9:16. Cuts and caption words read off the original at 5-6 fps
// (crash-sandbox assets/youtube/o-NE34mX3GQ/analysis: caps5fps.png, sheet6fps_*.png).
// A boy in a red shirt is buried to the neck by his two friends (purple, yellow), who stomp the sand down and walk off laughing.
// The tide comes in (10 FT / 5 FT / 2 FT), he screams, they think he's joking; a crab climbs onto his nose (an x-ray shows his
// pinned arms); a wave crashes over his head and the friends stop laughing. His big sister runs in with her bucket, digs, pulls
// him out, and they run as the biggest wave swallows the hole. The end: the friends buried, the boy shovels sand on them.
// Set: a code-built beach (a polar heightfield with the hole, a tide that wets the sand, foam lines, the big curling wave), a
// pier, beach huts at sunset; Polyfork props (crab, parasol, bucket, shovel, palms; LICENCE_ep1006.md). Cast: ep907's planted
// procedural blocky bodies with Alti Wyre faces and meme faces (the troll face, Awesome). Warm light, samples 1; every state
// is a pure function of t.   Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, smooth, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, mixP } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { clouds } from '../engine/atmos.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, S = 3.4;
const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- the timeline (read off the original) ----
const CUT = { a1: 0, a2: 0.67, b: 1.33, c: 3.3, d: 5.03, e: 7.23, f: 8.27, g: 8.63, h: 9.37, i: 11.43, j: 12.5, k: 13.6, l: 15.13, m: 17.23,
  n: 18.5, o: 20.03, p: 21.23, q: 23.37, r: 25.57, s: 27.6 };
// captions: [start, words, key word (second line), its colour]
const CAPS = [[0, 'His friends', 'BURIED', 'y'], [0.6, 'him up to'], [1.0, 'his neck in'], [1.4, 'the sand as'], [1.8, 'a joke and'], [2.4, 'stomped it down'],
  [3.0, 'hard'], [3.4, 'Then they walked'], [3.8, 'away'], [4.2, '', 'LAUGHING', 'y'], [4.4, 'their heads off'], [5.0, 'But the', 'TIDE', 'r'],
  [5.6, 'was coming in'], [6.0, 'and every wave'], [6.8, 'got closer ten'], [7.4, 'feet'], [7.8, 'five feet'], [8.4, 'two'], [8.6, 'He screamed for'],
  [9.2, 'help'], [9.4, 'but his friends'], [9.8, 'thought he was'], [10.2, '', 'JOKING', 'y'], [10.6, 'so they kept'], [11.0, 'laughing'],
  [11.4, 'A', 'CRAB', 'o'], [11.8, 'crawled out of'], [12.2, 'the sand and'], [12.6, 'climbed right onto'], [13.2, 'his nose'], [13.6, "He couldn't even"],
  [14.0, 'move his', 'ARMS', 'r'], [14.6, 'to swat it'], [15.2, 'Then suddenly'], [15.8, 'a', 'WAVE', 'r'], [16.2, 'crashed right over'], [16.8, 'his head'],
  [17.2, "That's when his"], [17.6, 'friends', 'STOPPED', 'r'], [18.0, 'laughing'], [18.6, 'His big', 'SISTER', 'm'], [19.2, 'came running with'],
  [19.6, 'her bucket and'], [20.2, 'dug as fast'], [20.8, 'as she could'], [21.2, 'She grabbed him'], [21.8, 'under the arms'], [22.2, 'and pulled with'],
  [22.8, 'all her', 'STRENGTH', 'g'], [23.4, 'He', 'POPPED', 'g'], [23.8, 'out just as'], [24.2, 'the biggest wave'], [24.8, 'swallowed the hole'],
  [25.6, "If you don't"], [26.2, 'want to end'], [26.4, 'up buried like'], [27.0, 'his friends'], [27.6, 'leave a', 'LIKE', 'g']];
const CAPCOL = { y: '#ffe02a', r: '#ff2b2b', o: '#ff9a1c', m: '#e43cff', g: '#3dff4a' };
// the distance cards (top of the frame)
const FT = [[7.23, '10 FT', '#ffffff'], [7.95, '5 FT', '#ffa21c'], [8.27, '2 FT', '#ff3030']];
const WAVE1 = 16.2;          // the wave crashes over his head
const WAVE2 = 24.85;         // the biggest wave swallows the hole
const POP = 23.4;            // he pops out

// ---- places ----
const F1A = v3(-1.9, 0, -2.6), F2A = v3(1.9, 0, -2.6);       // the friends behind his head (burying, stomping)
const PS = v3(-16, 0, 7);                                    // the parasol where the friends laugh
const E1 = v3(7.2, 0, 6.0), E2 = v3(9.8, 0, 6.4);            // the friends buried at the end
const BOYEND = v3(5.0, 0, 5.2), SISEND = v3(10.6, 0, 3.4);

// ---- helpers (ep907 / ep949's) ----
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
const side = (c, s, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * c.sx[s], y, z)); };
const handOf = (c, s = 0) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)); };
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.7, 0)); };
function face(c, name, t, ph, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme || undefined }); }
function keys(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 0; i < list.length - 1; i++) {
    const [t0, a] = list[i], [t1, b] = list[i + 1];
    if (t < t1) { const k = smooth(t0, t1, t); return a.isVector3 ? a.clone().lerp(b, k) : lerp(a, b, k); }
  }
  return list[list.length - 1][1];
}
// a walk / run: legs and arms swing, the knee bends on the back swing; phase ph in radians
function stride(c, ph, amp = 0.55, run = 0) {
  const s = Math.sin(ph);
  c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
  c.knee[0].rotation.x = Math.max(0, -Math.sin(ph - 0.9)) * (0.5 + run * 0.9); c.knee[1].rotation.x = Math.max(0, Math.sin(ph - 0.9)) * (0.5 + run * 0.9);
  c.arms[0].rotation.x = -s * amp * (0.8 + run * 0.4); c.arms[1].rotation.x = s * amp * (0.8 + run * 0.4);
  c.elbow[0].rotation.x = -0.25 - run * 0.9; c.elbow[1].rotation.x = -0.25 - run * 0.9;
  c.hips.position.y = 2 + Math.abs(Math.cos(ph)) * (0.08 + run * 0.12);
  c.torso.rotation.x = run * 0.22;
}

// ---- materials and props ----
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function cyl(r0, r1, h, m, x, y, z, parent, seg = 20) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; }
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const PF = new Map();
const PFIDS = ['reef-crab-base', 'beach-parasol-fd4530', 'beach-bucket-dc52dd', 'shovel-997c4d', 'beach-ball-4b2a9b', 'camp-cooler-8ba941', 'palm-tree-a307da',
  'date-palm-657fdb', 'seafront-lamp-post-28bada', 'beach-flag-pole-2bf334', 'herring-gull-base', 'medium-rock-e08405'];
async function loadPF() { const ldr = new GLTFLoader(); await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await ldr.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { console.warn('pf ' + id, e.message); } })); }
function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}, parent) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = SkeletonUtils.clone(g.scene); m.scale.setScalar(S * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  (parent || W.scene).add(m); return m;
}
const bbox = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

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
function castOf(spec, cache, noHair = false) {
  const c = makeCharacter({ caustic: false, scale: QS, ...spec });
  c.neck.children.filter((m) => m.isMesh && m.geometry.type === 'PlaneGeometry').forEach((m) => { m.visible = false; m.userData.off = true; });
  if (noHair) c.neck.children.filter((m) => m.isMesh && m !== c.head && m.geometry.type !== 'PlaneGeometry').forEach((m) => { m.visible = false; });
  c.lid = null;
  attachAlti(c, [c.head], { ...spec, alti: true }, cache);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  bakeLimbs(c); jointify(c);
  // shorts: the lower legs in skin (the shoes keep their colour)
  if (spec.shorts) c.knee.forEach((k) => k.children.forEach((m) => { if (m.isMesh && m.material.color.getHexString() === new THREE.Color(spec.pants).getHexString()) { m.material = m.material.clone(); m.material.color.set(spec.skin); } }));
  W.scene.add(c.root);
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  return c;
}
// the boy's black curly hair: a cap of curls (small tori and blobs), a few hanging over the forehead
function curlyHair(col = '#121014') {
  const g = new THREE.Group(), m = std(col, { roughness: 0.45 }), m2 = std('#2a2228', { roughness: 0.4 });
  const tor = new THREE.TorusGeometry(0.15, 0.065, 6, 12), blob = new THREE.IcosahedronGeometry(0.2, 1);
  let i = 0;
  for (let a = 0; a < 7; a++) for (let b = 0; b < 18; b++) {
    const th = (a / 6) * 1.5, ph = (b / 18) * Math.PI * 2 + a * 0.4;
    const r = 1 + R(i) * 0.06, x = Math.sin(th) * Math.sin(ph) * 0.76 * r, y = Math.cos(th) * 0.4 * r, z = Math.sin(th) * Math.cos(ph) * 0.74 * r;
    if (z > 0.2 && y < 0.2) { i++; continue; }   // keep the face clear
    const mm = new THREE.Mesh(R(i + 3) > 0.45 ? tor : blob, R(i + 7) > 0.8 ? m2 : m); mm.position.set(x, y + 1.02 - (z < 0 ? Math.sin(th) * 0.25 : 0), z - 0.05);
    mm.rotation.set(R(i + 1) * 6, R(i + 2) * 6, R(i + 4) * 6); mm.scale.setScalar(0.75 + R(i + 5) * 0.35); mm.castShadow = true; g.add(mm); i++;
  }
  // the fringe: a few curls along the hairline, above the brow
  for (let k = 0; k < 6; k++) { const mm = new THREE.Mesh(tor, m); mm.position.set(-0.48 + k * 0.19, 1.27 + R(k + 40) * 0.05, 0.6); mm.rotation.set(1.3 + R(k) * 0.5, R(k + 1), R(k + 2)); mm.scale.setScalar(0.85); mm.castShadow = true; g.add(mm); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), m); cap.scale.set(1.02, 0.5, 1.0); cap.position.set(0, 1.08, -0.06); g.add(cap);
  return g;
}

// ---- the beach: a polar heightfield centred on the boy (fine near the hole, coarse far away) ----
const SLOPE = 0.05;
function holeParams(t) {
  // depth of the pit round the boy (studs) and the dug-out pile around it
  const fill = keys([[0, 1.55], [0.6, 1.0], [1.28, 0.0]], t);
  const dig = t < 20.0 ? 0 : keys([[20.0, 0.25], [20.35, 0.75], [20.75, 1.2], [21.2, 1.75], [30, 1.75]], t);
  const D = t < 2 ? fill : dig;
  const pile = t < 20.0 ? 0 : 0.55 * smooth(20.0, 21.2, t);
  const stomp = t < 2.4 ? 0 : 0.12 * smooth(2.4, 3.2, t);
  return { D, pile, stomp, collar: t < 1.28 ? 0 : (t < 20 ? 1 : 1 - smooth(20.0, 20.5, t)) };
}
function groundH(x, z, hp) {
  let h = z < 0 ? z * SLOPE : Math.min(z, 40) * 0.012 + (z > 40 ? Math.min(3.5, (z - 40) * 0.05) : 0);
  h += 0.05 * Math.sin(x * 0.21 + z * 0.13) * Math.sin(z * 0.17 - x * 0.07);
  if (hp) {
    const r = Math.hypot(x, z);
    if (hp.D > 0) h -= hp.D * (r < 1.9 ? 1 : r < 3.1 ? 1 - smooth(1.9, 3.1, r) : 0);
    if (hp.pile > 0) h += hp.pile * Math.exp(-(((r - 3.7) / 0.75) ** 2)) * (0.75 + 0.35 * Math.sin(Math.atan2(z, x) * 5));
    if (hp.collar > 0) h += hp.collar * (0.15 * Math.exp(-(((r - 1.05) / 0.45) ** 2)) - hp.stomp * 0.6 * Math.exp(-(((r - 2.8) / 0.9) ** 2)));
  }
  return h;
}
function buildGround(scene) {
  const rings = []; for (let r = 0.04; r < 9; r += 0.085) rings.push(r); let r = 9; while (r < 900) { rings.push(r); r *= 1.055; }
  const A = 200, nv = rings.length * A;
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3); const idx = [];
  for (let i = 0; i < rings.length; i++) for (let j = 0; j < A; j++) {
    const a = (j / A) * Math.PI * 2, k = i * A + j, x = Math.cos(a) * rings[i], z = Math.sin(a) * rings[i];
    pos[k * 3] = x; pos[k * 3 + 2] = z; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
    if (i < rings.length - 1) { const a0 = k, a1 = i * A + (j + 1) % A, b0 = k + A, b1 = (i + 1) * A + (j + 1) % A; idx.push(a0, a1, b0, a1, b1, b0); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  // sand: warm beige with speckles and wind ripples (colour + bump)
  const sandC = canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#d6b88a'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 26000; k++) { const v = R(k) ; x.fillStyle = v > 0.6 ? 'rgba(255,240,210,0.16)' : v > 0.25 ? 'rgba(120,90,55,0.13)' : 'rgba(80,60,40,0.18)'; x.fillRect(R(k + 1) * w, R(k + 2) * h, 1 + R(k + 3) * 2.5, 1 + R(k + 4) * 2.5); }
    for (let y = 0; y < h; y += 2) { const s = 0.5 + 0.5 * Math.sin(y * 0.19 + Math.sin(y * 0.031) * 3); x.fillStyle = `rgba(90,65,40,${(s * 0.07).toFixed(3)})`; x.fillRect(0, y, w, 2); }
  });
  sandC.wrapS = sandC.wrapT = THREE.RepeatWrapping;
  const bump = canvasTex(512, 512, (x, w, h) => { for (let y = 0; y < h; y++) { const s = 0.5 + 0.5 * Math.sin(y * 0.38 + Math.sin(y * 0.05) * 2.5); x.fillStyle = `rgb(${Math.round(s * 255)},${Math.round(s * 255)},${Math.round(s * 255)})`; x.fillRect(0, y, w, 1); }
    for (let k = 0; k < 9000; k++) { x.fillStyle = R(k) > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)'; x.fillRect(R(k + 1) * w, R(k + 2) * h, 2, 2); } }, false);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  W.sandMat = new THREE.MeshStandardMaterial({ map: sandC, bumpMap: bump, bumpScale: 1.2, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, W.sandMat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; scene.add(m);
  W.ground = { mesh: m, g, rings, A, inner: rings.findIndex((x) => x > 6.2), last: '' };
  setGround(0, -2);
}
// heights near the hole when the hole changes; the wet line everywhere when the water changes
function setGround(t, wetL) {
  const G = W.ground, hp = holeParams(t), key = `${hp.D.toFixed(3)}|${hp.pile.toFixed(3)}|${hp.stomp.toFixed(3)}|${hp.collar.toFixed(3)}|${wetL.toFixed(2)}`;
  if (key === G.last) return; const first = G.last === ''; G.last = key;
  const p = G.g.attributes.position.array, c = G.g.attributes.color.array, n = first ? G.rings.length : G.inner;
  for (let i = 0; i < n; i++) for (let j = 0; j < G.A; j++) { const k = i * G.A + j; p[k * 3 + 1] = groundH(p[k * 3], p[k * 3 + 2], hp); }
  for (let k = 0; k < G.rings.length * G.A; k++) {
    const y = p[k * 3 + 1], wet = 1 - smooth(wetL - 0.05, wetL + 0.35, y), hole = Math.hypot(p[k * 3], p[k * 3 + 2]) < 3.3 && hp.D > 0.1 ? smooth(-0.1, -0.9, y) * 0.35 : 0;
    const d = Math.max(wet * 0.3, hole);
    c[k * 3] = 1 - d * 1.0; c[k * 3 + 1] = 1 - d * 1.08; c[k * 3 + 2] = 1 - d * 1.12;
  }
  G.g.attributes.position.needsUpdate = true; G.g.attributes.color.needsUpdate = true; G.g.computeVertexNormals();
}

// ---- the sea: a big transparent sheet (turquoise near the shore, deep further out), foam lines, the shore foam ----
function noiseNormal(size = 512) {
  const hc = document.createElement('canvas'); hc.width = hc.height = size; const x = hc.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, size, size);
  for (let k = 0; k < 1400; k++) { const rr = 6 + R(k) * 40, cx = R(k + 1) * size, cy = R(k + 2) * size; const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr); const v = R(k + 3) > 0.5 ? 255 : 0;
    gr.addColorStop(0, `rgba(${v},${v},${v},0.18)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = gr; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
  const d = x.getImageData(0, 0, size, size).data, out = x.createImageData(size, size);
  const hA = (i, j) => d[(((j + size) % size) * size + ((i + size) % size)) * 4] / 255;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const dx = (hA(i + 1, j) - hA(i - 1, j)) * 4, dy = (hA(i, j + 1) - hA(i, j - 1)) * 4, l = Math.hypot(dx, dy, 1), o = (j * size + i) * 4;
    out.data[o] = (-dx / l * 0.5 + 0.5) * 255; out.data[o + 1] = (-dy / l * 0.5 + 0.5) * 255; out.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[o + 3] = 255; }
  x.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(hc); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function foamTex(seed = 1) {
  const t = canvasTex(1024, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const px = R(k * seed + 1) * w, py = h * 0.5 + (R(k * seed + 2) - 0.5) * h * 0.8 * (0.4 + R(k + 9) * 0.6), rr = 2 + R(k * seed + 3) * 9;
      x.fillStyle = `rgba(255,255,255,${(0.25 + R(k + 5) * 0.5).toFixed(2)})`; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 900; k++) { x.beginPath(); x.arc(R(k + 77) * w, R(k + 78) * h, 2 + R(k + 79) * 6, 0, 7); x.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping; return t;
}
function buildSea(scene) {
  const g = new THREE.PlaneGeometry(4000, 4000, 80, 80).rotateX(-Math.PI / 2);
  const cc = []; const P0 = g.attributes.position;
  for (let i = 0; i < P0.count; i++) { const z = P0.getZ(i), k = smooth(-10, -260, z); const c = new THREE.Color('#38c7c9').lerp(new THREE.Color('#1d6fa6'), k); cc.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  W.seaNorm = noiseNormal(); W.seaNorm.repeat.set(160, 160);
  W.seaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.05, normalMap: W.seaNorm, normalScale: new THREE.Vector2(0.55, 0.55), transparent: true, opacity: 0.86, emissive: '#0c5d70', emissiveIntensity: 0.22 });
  W.seaClip = new THREE.Plane(v3(0, 0, -1), 0); W.seaMat.clippingPlanes = [W.seaClip]; ctx.renderer.localClippingEnabled = true;
  W.sea = new THREE.Mesh(g, W.seaMat); W.sea.receiveShadow = true; scene.add(W.sea);
  // the shore foam (follows the water's edge) and the white lines of the breakers rolling in
  const fm = (seed, op) => new THREE.MeshStandardMaterial({ map: foamTex(seed), color: '#ffffff', transparent: true, opacity: op, depthWrite: false, roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -4 });
  W.shoreFoam = new THREE.Mesh(new THREE.PlaneGeometry(700, 3.2).rotateX(-Math.PI / 2), fm(1, 0.95)); W.shoreFoam.material.map.repeat.set(30, 1); scene.add(W.shoreFoam);
  W.crests = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 2.2).rotateX(-Math.PI / 2), fm(i + 2, 0.8)); m.material.map.repeat.set(24, 1); m.material.map.offset.x = R(i) ; scene.add(m); W.crests.push(m); }
  W.blanket = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: foamTex(31), color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.15 }));
  W.blanket.material.map.repeat.set(3, 10); scene.add(W.blanket);
}
// the water level (y) at time t: the tide coming in, the swash, the two big waves
function seaL(t) {
  // the shore's z: far out, then 10 ft / 5 ft / 2 ft, then at his chin; later back a little; the end shots further out
  const zs = keys([[0, -30], [5.0, -26], [7.23, -10.5], [7.95, -5.8], [8.27, -2.6], [9.4, -2.4], [15.1, -1.9], [16.9, -1.6], [18.5, -6], [20.0, -6.5], [23.3, -6], [24.4, -5], [25.6, -9], [40, -9]], t);
  return zs * SLOPE;
}
function swash(t) { return 0.09 * Math.max(0, Math.sin(t * 1.9)) ** 2; }
function wave1(t) { const a = t - WAVE1; return a < -0.05 ? 0 : a < 0.2 ? 1.95 * smooth(-0.05, 0.2, a) : 1.95 * (1 - smooth(0.25, 0.9, a)); }
function wave2(t) { const a = t - WAVE2; return a < -0.1 ? 0 : 1.4 * smooth(-0.1, 0.45, a) * (1 - smooth(0.7, 1.6, a)); }
function setSea(t, extra = 0) {
  const L = seaL(t) + swash(t) + wave1(t) + wave2(t) + extra;
  W.sea.position.y = L; W.seaL = L;
  W.seaClip.constant = L < -0.06 ? L / SLOPE + 1.6 : (t > WAVE2 - 0.3 ? 3.2 : 60); W.sea.visible = !W.xray;
  W.seaNorm.offset.set(t * 0.012, t * 0.03);
  const zs = L < 0 ? L / SLOPE : 0.4;
  W.shoreFoam.position.set(0, L + 0.03, zs - 0.6); W.shoreFoam.visible = L < -0.03 && !W.xray; W.shoreFoam.material.map.offset.x = t * 0.004;
  W.crests.forEach((m, i) => { const p = ((t / 3.3 + i / W.crests.length) % 1); m.position.set(0, L + 0.04, zs - 2 - (1 - p) * 70); m.material.opacity = 0.75 * smooth(0, 0.25, p) * (1 - smooth(0.85, 1, p)); m.visible = !W.xray; });
  return L;
}

// ---- the big curling wave: a sheet along x with a curl profile in (z, y); white lip, turquoise face ----
function curlWave() {
  const prof = new THREE.CatmullRomCurve3([v3(0, -0.3, -9), v3(0, 0.3, -6), v3(0, 1.2, -3.0), v3(0, 2.6, -1.0), v3(0, 3.6, 0.2), v3(0, 3.9, 1.5), v3(0, 3.3, 2.6), v3(0, 2.4, 2.9)]);
  const nx = 60, ns = 48, Wd = 80, pos = [], col = [], idx = [], pts = prof.getPoints(ns - 1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ns; j++) {
    const x = -Wd / 2 + (i / (nx - 1)) * Wd, q = pts[j], wob = Math.sin(x * 0.35) * 0.25 + Math.sin(x * 0.9) * 0.1;
    pos.push(x, q.y * (1 + wob * 0.15), q.z + wob);
    const s = j / (ns - 1), c = new THREE.Color('#3cc4c8').lerp(new THREE.Color('#9af0e6'), smooth(0.2, 0.62, s)).lerp(new THREE.Color('#ffffff'), smooth(0.64, 0.8, s));
    col.push(c.r, c.g, c.b);
    if (i < nx - 1 && j < ns - 1) { const a = i * ns + j; idx.push(a, a + ns, a + 1, a + 1, a + ns, a + ns + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.02, side: THREE.DoubleSide, transparent: true, opacity: 0.94, normalMap: W.seaNorm, normalScale: new THREE.Vector2(0.4, 0.4), emissive: '#3cb8bc', emissiveIntensity: 0.42 }));
  m.castShadow = false; m.receiveShadow = true; m.visible = false; m.frustumCulled = false;
  return m;
}
function setWaves(t) {
  // wave 1 rises behind his head (15.4 -> 16.15) and comes down over it; wave 2 rolls in over the hole (24.2 -> 24.9)
  const w = W.wave, a1 = t - WAVE1, a2 = t - WAVE2;
  w.visible = false;
  if (a1 > -1.15 && a1 < 0.12) { w.visible = true; const k = smooth(-1.15, -0.15, a1); w.position.set(0, seaL(t) - 0.2, lerp(-16, -2.9, k)); w.scale.set(1, lerp(0.25, 1.0, k) * (1 - smooth(0.0, 0.12, a1) * 0.6), lerp(0.8, 1, k)); w.rotation.x = smooth(-0.05, 0.12, a1) * 0.5; }
  if (a2 > -1.0 && a2 < 0.2) { w.visible = true; const k = smooth(-1.0, 0.05, a2); w.position.set(1, seaL(t) - 0.3, lerp(-26, -1.2, k)); w.scale.set(1.2, lerp(0.35, 1.25, k) * (1 - smooth(0.05, 0.2, a2) * 0.6), 1.2); w.rotation.x = smooth(0.0, 0.2, a2) * 0.5; }
  // the foam blanket after each crash
  const b1 = a1 > 0 && a1 < 1.3 ? (1 - smooth(0.5, 1.3, a1)) : 0, b2 = a2 > 0.05 && a2 < 2 ? (1 - smooth(1.0, 2.0, a2)) * smooth(0.05, 0.3, a2) : 0;
  W.blanket.material.opacity = Math.max(b1, b2) * 0.95; W.blanket.visible = Math.max(b1, b2) > 0.01 && !W.xray;
  W.blanket.position.set(b2 > b1 ? 0.5 : 0, W.seaL + 0.05, 0); W.blanket.material.map.offset.set(t * 0.05, t * 0.02);
}

// ---- other props ----
function pier(scene) {
  const g = new THREE.Group(), wood = std('#6e4d33', { roughness: 0.8 }), dark = std('#3a2a1f', { roughness: 0.85 });
  const x0 = 70, L = 380;
  box(9, 0.7, L, wood, x0, 5.2, -10 - L / 2, g);
  for (let z = -12; z > -10 - L; z -= 8) for (const s of [-1, 1]) { cyl(0.45, 0.5, 14, dark, x0 + s * 4, -1.5, z, g, 10); box(0.35, 2.2, 0.35, wood, x0 + s * 4.3, 6.6, z, g); }
  for (const s of [-1, 1]) box(0.3, 0.3, L, wood, x0 + s * 4.3, 7.6, -10 - L / 2, g);
  scene.add(g); return g;
}
function huts(scene) {
  const cols = [['#e23b3b', '#ffffff'], ['#2f7fe0', '#ffffff'], ['#ffd02a', '#ffffff'], ['#3fbf6a', '#ffffff'], ['#ff7ab0', '#ffffff'], ['#2fc3d0', '#ffffff'], ['#ff8a2a', '#ffffff'], ['#8a5ae0', '#ffffff']];
  cols.forEach(([a, b], i) => {
    const g = new THREE.Group(); const tex = canvasTex(256, 256, (x, w, h) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? b : a; x.fillRect(k * 32, 0, 32, h); } });
    box(5.2, 6.5, 5, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), 0, 3.25, 0, g);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.6, 4), std(a, { roughness: 0.6 })); roof.rotation.y = Math.PI / 4; roof.position.y = 7.8; roof.castShadow = true; g.add(roof);
    box(2.2, 4.2, 0.2, std('#f5efe3'), 0, 2.1, 2.55, g);
    g.position.set(-38 + i * 7.6, 0, 58 + (i % 2) * 0.6); g.rotation.y = Math.PI; scene.add(g);
    if (i === 3) { const s = canvasTex(512, 200, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 120); x.font = '700 30px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 172); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.95), new THREE.MeshStandardMaterial({ map: s, roughness: 0.6 })); m.position.set(0, 5.3, 2.56); g.add(m); }
    if (i === 5 && W.eggs.so) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshStandardMaterial({ map: W.eggs.so, roughness: 0.6 })); m.position.set(1.2, 4.2, 2.56); m.scale.setScalar(0.6); g.add(m); }
  });
}
function towel(tex, w = 3.6, d = 6.4) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3 })); m.receiveShadow = true; return m;
}
// sand clumps: little lumpy cubes on ballistic paths (thrown from the shovel, kicked by a stomp)
function clumps(scene, n = 160) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), std('#cdb28a', { roughness: 0.95, flatShading: true }), n); im.castShadow = true; im.frustumCulled = false; scene.add(im);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return (t, list) => { let k = 0; for (const p of list) { const a = t - p.t0; if (a < 0 || a > p.dur || k >= n) continue; const y = p.pos.y + p.vel.y * a - 9 * a * a; const fy = Math.max(y, p.floor ?? -99);
      e.set(a * 7 + p.r, a * 5, 0); q.setFromEuler(e); M.compose(v3(p.pos.x + p.vel.x * a, fy, p.pos.z + p.vel.z * a), q, v3().setScalar(p.s)); im.setMatrixAt(k++, M); }
    for (; k < n; k++) { M.makeScale(0, 0, 0); im.setMatrixAt(k, M); } im.instanceMatrix.needsUpdate = true; };
}

// ---- the boy (buried at the origin, facing +z, the sea behind him) ----
function boyBuriedY() { return -0.03 - qn("bury", 0) - W.neck0; }
function poseBoy(t) {
  const c = W.boy; rs(c);
  let p = v3(0, boyBuriedY(), 0), yaw = 0;
  const hp = holeParams(t);
  // the pull: from buried to standing on the pit's floor; then the pop and the run
  if (t > 21.6 && t < POP) p.y = lerp(boyBuriedY(), -hp.D, smooth(21.6, 23.25, t) ** 1.2);
  if (t >= POP && t < CUT.r) {
    const a = t - POP;
    if (a < 0.4) { const k = a / 0.4; p.set(lerp(0, 1.4, k), lerp(-hp.D, 0, k) + Math.sin(k * Math.PI) * 1.6, lerp(0, 1.6, k)); }
    else { const k = a - 0.4; p.set(1.4 + k * 5.6, 0, 1.6 + k * 3.0); yaw = Math.atan2(5.6, 3.0); stride(c, k * 13, 0.85, 1); }
  }
  if (t >= CUT.r) { p.copy(BOYEND); yaw = yawTo(BOYEND, E1) + 0.25; }
  c.root.position.copy(p); c.root.rotation.y = yaw;
  // arms: at his sides under the sand; out on the sand once dug; up when pulled; flailing on the pop
  if (t > 20.3 && t < POP) { const k = smooth(20.3, 20.9, t); c.arms.forEach((a, s) => { a.rotation.z = c.sx[s] * k * 0.55; }); }
  if (t > 21.6 && t < POP) { const k = smooth(21.6, 22.2, t); c.arms.forEach((a, s) => { a.rotation.z = c.sx[s] * lerp(0.55, 1.15, k); a.rotation.x = -0.2 * k; }); }
  if (t >= POP && t < POP + 0.4) c.arms.forEach((a, s) => { a.rotation.z = c.sx[s] * 2.2; a.rotation.x = -0.3; });
  if (t >= POP && t < POP + 0.4) c.legs.forEach((l, s) => { l.rotation.x = s ? 0.5 : -0.6; });
  if (t >= POP + 0.4 && t < CUT.r) plant(c, groundH(c.root.position.x, c.root.position.z, null));
  // the end: he shovels sand onto his friends (a scoop, a fling at 26.0 and 26.9)
  if (t >= CUT.r) {
    plant(c, groundH(BOYEND.x, BOYEND.z, null));
    const fl = (a) => { const u = t - a; return u > -0.35 && u < 0.3 ? (u < 0 ? smooth(-0.35, 0, u) : 1 - smooth(0.05, 0.3, u)) : 0; };
    const k = Math.max(fl(26.0), fl(26.9), fl(27.75));
    c.torso.rotation.x = 0.45 - 0.55 * k; c.torso.rotation.y = -0.15 * k;
    reach(c, 0, side(c, 0, 0.6, lerp(1.7, 3.6, k), lerp(2.2, 2.6, k)), v3(c.sx[0], -1, 0));
    reach(c, 1, side(c, 1, 0.5, lerp(1.0, 2.8, k), lerp(2.6, 3.0, k)), v3(c.sx[1], -1, 0));
    c.root.updateMatrixWorld(true);
  }
  // he looks at the camera, at the water, at his sister
  // faces
  let fc = 'sad';
  if (t < 1.33) fc = t < 0.67 ? 'pain' : 'sad';
  else if (t < 3.3) fc = t > 2.4 ? 'pain' : 'sad';
  else if (t < 5.03) fc = 'scared';
  else if (t < 8.27) fc = t < 7.23 ? 'nervous' : 'scared';
  else if (t < 9.37) fc = t < 8.63 ? 'terrified' : t < 8.95 ? 'terrified' : 'AUUUUGH';
  else if (t < 11.43) fc = 'scared';
  else if (t < 12.5) fc = t < 11.9 ? 'skeptic' : 'shocked';
  else if (t < 13.6) fc = 'Big Pupil';
  else if (t < 15.13) fc = 'pain';
  else if (t < 17.23) fc = t < 15.8 ? 'Big Pupil' : t < WAVE1 ? 'terrified' : 'dizzy';
  else if (t < 21.23) fc = t < 20.6 ? 'cry' : 'sad';
  else if (t < POP) fc = 'pain';
  else if (t < CUT.r) fc = 'terrified';
  else fc = 'trolle';   // the meme face: payback
  W.boyFace = fc;
  face(c, fc, t, 0.4, { noBlink: ['scream', 'terrified', 'Big Pupil', 'trolle', 'dizzy', 'AUUUUGH'].includes(fc) });
  if (t >= CUT.r) lookAtP(c, headP(W.f1), 0.5);
  c.root.updateMatrixWorld(true);
}

// ---- the friends ----
function poseFriend(c, i, t) {
  rs(c);
  const s = i ? 1 : -1;
  let p, yaw = 0, fc = 'grin';
  if (t < CUT.c) {
    p = (i ? F2A : F1A).clone(); yaw = yawTo(p, v3(0, 0, 0));
    // A: the yellow one shovels sand on him; the purple one pushes sand in with his hands
    if (t < CUT.b) {
      if (i) { const ph = (t / 0.62) % 1; c.torso.rotation.x = 0.55 - 0.35 * Math.sin(ph * Math.PI * 2); reach(c, 0, side(c, 0, 0.5, 2.0 + Math.sin(ph * 6.28) * 0.6, 2.4), v3(c.sx[0], -1, 0)); reach(c, 1, side(c, 1, 0.3, 1.4 + Math.sin(ph * 6.28) * 0.6, 2.6), v3(c.sx[1], -1, 0)); }
      else { c.torso.rotation.x = 0.75; const ph = t * 9; reach(c, 0, side(c, 0, 0.9, 0.9 + Math.sin(ph) * 0.3, 2.8 + Math.cos(ph) * 0.4), v3(c.sx[0], -1, 0)); reach(c, 1, side(c, 1, 0.9, 0.9 - Math.sin(ph) * 0.3, 2.8 - Math.cos(ph) * 0.4), v3(c.sx[1], -1, 0)); }
      fc = 'laugh';
    } else {
      // B: grinning down at him, then the stomps (2.45 / 2.75 / 3.05)
      const st = [2.45, 2.75, 3.05].map((a, k) => { const u = t - a - (i ? 0.08 : 0); return (k + i) % 2 === 0 && u > -0.25 && u < 0.18 ? (u < 0 ? smooth(-0.25, -0.05, u) : 1 - smooth(0, 0.08, u)) : 0; });
      const lift = Math.max(...st);
      c.legs[i ? 1 : 0].rotation.x = -0.9 * lift; c.knee[i ? 1 : 0].rotation.x = 1.1 * lift;
      c.torso.rotation.x = 0.18; c.arms.forEach((a, k) => { a.rotation.z = c.sx[k] * (0.35 + 0.25 * lift); a.rotation.x = -0.4 - 0.4 * lift; });
      fc = t < 2.3 ? 'grin' : 'laugh';
    }
  } else if (t < CUT.d) {
    // C: they walk off toward the camera, laughing their heads off (the yellow one: the troll face)
    const a = t - CUT.c; p = (i ? F2A : F1A).clone().add(v3(s * 0.4 * a, 0, a * 3.9)); yaw = 0.05 * s;
    stride(c, a * 7.5 + i * Math.PI, 0.5);
    c.torso.rotation.z = Math.sin(a * 11 + i) * 0.06; c.torso.rotation.x = -0.12 + Math.sin(a * 13) * 0.05;
    if (!i) { reach(c, 1, side(c, 1, 0.55, 3.3, 1.6), v3(c.sx[1], -1, 0.3)); }
    fc = i && t > 4.15 ? 'trolle' : 'laugh';
  } else {
    // at the parasol: laughing (slapping knees), then they stop: shocked
    p = PS.clone().add(v3(s * 1.45, 0, -0.6)); yaw = s * -0.12;
    const stop = smooth(17.55, 17.85, t);
    const bob = Math.sin(t * 14 + i * 2) * (1 - stop);
    c.torso.rotation.x = 0.15 + 0.22 * Math.max(0, bob) * (1 - stop) - 0.1 * stop; c.hips.position.y = 2 - 0.08 * Math.max(0, bob);
    if (!i) { const k = Math.max(0, bob); reach(c, 0, side(c, 0, 0.9, lerp(2.4, 1.7, k), 1.0), v3(c.sx[0], -1, 0.3)); reach(c, 1, side(c, 1, 0.9, lerp(2.4, 1.7, k), 1.0), v3(c.sx[1], -1, 0.3)); }
    else { reach(c, 0, side(c, 0, 0.5, 3.4, 1.4), v3(c.sx[0], -1, 0.3)); c.arms[1].rotation.z = c.sx[1] * 0.2; }
    if (stop > 0) { c.arms.forEach((a) => { a.quaternion.slerp(new THREE.Quaternion(), stop * 0.8); }); c.elbow.forEach((e) => { e.rotation.x *= 1 - stop; }); }
    fc = t < 17.6 ? (t > 10.1 && t < 11.0 && !i ? 'hysterical' : 'laugh') : t < 17.75 ? 'surprised' : 'shocked';
  }
  if (t >= CUT.r) {
    // the end: buried to the neck, crying
    p = (i ? E2 : E1).clone(); p.y = groundH(p.x, p.z, null) - 0.02 - W.neck0; W.mounds[i].visible = true; yaw = i ? -0.15 : 0.2;
    c.root.position.copy(p); c.root.rotation.y = yaw; fc = i ? (t > 27.6 ? 'cry' : 'terrified') : (t > 26.5 ? 'cry' : 'scared');
    c.root.updateMatrixWorld(true); face(c, fc, t, 0.3 + i * 0.5, { noBlink: fc === 'terrified' }); return;
  }
  c.root.position.copy(p); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true);
  plant(c, groundH(p.x, p.z, null));
  if (t > CUT.b && t < CUT.c) lookAtP(c, v3(0, 0.6, 0), 0.6);
  face(c, fc, t, 0.3 + i * 0.5, { noBlink: ['laugh', 'trolle', 'hysterical', 'shocked'].includes(fc) });
  c.root.updateMatrixWorld(true);
}

// ---- the sister ----
function poseSis(t) {
  const c = W.sis; rs(c);
  W.sis.root.visible = t >= CUT.n - 0.01;
  let p, yaw = Math.PI, fc = 'angry';
  if (t < CUT.o) { const a = t - CUT.n; p = v3(-1.4, 0, 33 - a * 6.6); yaw = Math.PI; stride(c, a * 11, 0.8, 1); reach(c, 0, side(c, 0, 1.0, 2.2 + Math.sin(a * 11) * 0.35, 1.2), v3(c.sx[0], -1, -0.3)); fc = t < 19.0 ? 'nervous' : 'angry'; }
  else if (t < CUT.p) {
    // digging: bent over at the pit's edge, scooping with the bucket and flinging the sand back
    p = v3(-2.6, 0, -1.4); yaw = yawTo(p, v3(0, 0, 0));
    const ph = ((t - CUT.o) / 0.42) % 1, sc = Math.sin(ph * Math.PI * 2);
    c.torso.rotation.x = 0.7 + 0.2 * sc;
    reach(c, 0, side(c, 0, 0.7, lerp(1.0, 3.2, sc * 0.5 + 0.5), lerp(2.8, 0.8, sc * 0.5 + 0.5)), v3(c.sx[0], -1, -0.2));
    reach(c, 1, side(c, 1, 0.9, 1.5, 2.2), v3(c.sx[1], -1, 0));
    fc = 'angry';
  } else if (t < POP) {
    // behind him, hands under his arms, pulling
    p = v3(0, 0, -2.05); yaw = 0;
    const pull = smooth(21.6, 22.6, t); c.torso.rotation.x = 0.55 - 0.65 * pull;
    W.boy.root.updateMatrixWorld(true);
    for (const s of [0, 1]) { const ap = W.boy.arms[s].getWorldPosition(v3()), out = v3(W.boy.sx[s] * 0.2, -0.75, -0.25); reach(c, s, ap.add(out), v3(c.sx[s] * 0.7, -1, -0.4)); }
    fc = t > 22.8 ? 'fury' : 'angry';
  } else if (t < CUT.r) {
    const a = t - POP; p = v3(0, 0, -2.05).lerp(v3(-0.6, 0, 0.4), smooth(0, 0.4, a)).add(v3(Math.max(0, a - 0.35) * 5.4, 0, Math.max(0, a - 0.35) * 3.2)); yaw = a > 0.35 ? Math.atan2(5.4, 3.2) : 0;
    if (a > 0.35) stride(c, a * 13 + 1, 0.85, 1);
    fc = 'scared';
  } else {
    p = SISEND.clone(); yaw = yawTo(SISEND, v3(8.8, 0, 14)) - 0.2;
    c.arms.forEach((a, s) => { a.rotation.x = -0.35; a.rotation.z = c.sx[s] * 0.12; }); c.elbow.forEach((e) => { e.rotation.x = -1.3; });
    fc = 'Awesome';   // the meme face: very pleased with herself
  }
  c.root.position.copy(p); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true);
  const hp = holeParams(t);
  plant(c, groundH(p.x, p.z, hp));
  face(c, fc, t, 0.8, { noBlink: fc === 'Awesome' || fc === 'fury' });
  c.root.updateMatrixWorld(true);
  // the bucket in her right hand
  const b = W.sisBucket; b.visible = W.sis.root.visible && t < CUT.p;
  if (b.visible) { const h = handOf(c, 0); b.position.copy(h).add(v3(0, -0.85, 0)); b.rotation.set(t >= CUT.o ? -0.6 + 0.5 * Math.sin(((t - CUT.o) / 0.42) * Math.PI * 2) : 0, yaw, 0); }
}

// ---- the crab: it digs out beside his cheek, walks to his face, climbs onto his nose; the wave washes it off ----
function poseCrab(t) {
  const c = W.crab; c.visible = t > 11.35 && t < WAVE1 + 0.05;
  if (!c.visible) return;
  W.crabMix.setTime(t * 1.6);
  const head = headP(W.boy), faceZ = head.z + 0.66;
  let p, rx = 0, ry = -Math.PI / 2, rz = 0;
  if (t < 12.15) { const k = smooth(11.4, 11.75, t); p = v3(1.55 - smooth(11.75, 12.15, t) * 0.8, lerp(-0.35, 0.02, k) + groundH(1.4, 0.75, null), 0.85); ry = -Math.PI / 2 - 0.3; }
  else if (t < 12.75) { const k = smooth(12.15, 12.75, t); p = v3(lerp(0.75, 0.25, k), lerp(0.05, 0.55, k), lerp(0.85, faceZ + 0.08, k)); rx = -k * Math.PI / 2; ry = lerp(-Math.PI / 2 - 0.3, -Math.PI, k); }
  else { p = v3(0.02 + Math.sin(t * 5) * 0.03, head.y - 0.1, faceZ + 0.08); rx = -Math.PI / 2; ry = Math.PI; rz = Math.sin(t * 7) * 0.08; }
  c.position.copy(p);
  if (t >= 12.75) { c.quaternion.setFromRotationMatrix(_m4.makeBasis(v3(-1, 0, 0), v3(0, 0, 1), v3(0, 1, 0))); c.rotateY(rz); }
  else if (t >= 12.15) { const k = smooth(12.15, 12.75, t); const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2 - 0.3, 0)), q1 = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(v3(-1, 0, 0), v3(0, 0, 1), v3(0, 1, 0))); c.quaternion.slerpQuaternions(q0, q1, k); }
  else c.rotation.set(rx, ry, 0);
}

// ---- shots (9:16, vertical first: medium shots; wide for the action) ----
function shots() {
  const S0 = [], add = (name, t0, f) => S0.push({ name, t0: () => t0, f, t1: () => 0 });
  const H = () => headP(W.boy);
  add('a1', CUT.a1, (u) => ({ pos: v3(lerp(0.9, 0.6, u), 1.25, lerp(3.5, 3.0, u)), look: v3(0, 0.45, 0), fov: 52 }));
  add('a2', CUT.a2, (u) => ({ pos: v3(lerp(1.4, 1.2, u), 0.7, lerp(6.6, 6.0, u)), look: v3(0.1, 2.0, -2.2), fov: 62 }));
  add('b', CUT.b, (u) => ({ pos: v3(lerp(0.3, 0.1, u), 0.85, lerp(4.4, 3.9, u)), look: v3(0, 2.7, -2.4), fov: 64 }));
  add('c', CUT.c, (u, t) => { const z = 7.2 + (t - CUT.c) * 3.6; return { pos: v3(0.2, 2.4, z + 4.5), look: v3(0, 3.0, z - 4), fov: 62 }; });
  add('d', CUT.d, (u) => ({ pos: v3(lerp(-0.4, -0.2, u), lerp(1.25, 1.1, u), lerp(13.5, 10.5, u)), look: v3(0, 0.4, -4), fov: 55 }));
  add('e', CUT.e, (u) => ({ pos: v3(0.1, lerp(1.05, 0.95, u), lerp(5.2, 4.6, u)), look: v3(0, 0.7, -2), fov: 52 }));
  add('f', CUT.f, (u) => ({ pos: v3(0, 0.95, lerp(2.95, 2.75, u)), look: v3(0, 0.75, -1), fov: 50 }));
  add('g', CUT.g, (u) => { const k = smooth(0, 1, u) ** 1.4; return { pos: v3(0, lerp(1.0, 0.85, k), lerp(9.5, 2.15, k)), look: v3(0, lerp(0.7, 0.65, k), -1), fov: 52 }; });
  add('h', CUT.h, (u) => ({ pos: PS.clone().add(v3(lerp(0.4, 0.1, u), 1.6, lerp(10.6, 9.6, u))), look: PS.clone().add(v3(0, 3.3, -1.5)), fov: 62 }));
  add('i', CUT.i, (u) => ({ pos: v3(lerp(2.75, 2.5, u), 0.55, lerp(2.6, 2.4, u)), look: v3(0.55, 0.5, 0.3), fov: 50 }));
  add('j', CUT.j, (u, t) => { const k = smooth(13.2, 13.4, t); return { pos: v3(lerp(0.5, 0.05, k), lerp(0.85, 0.72, k), lerp(2.35, 1.95, k)), look: v3(0, 0.66, 0.5), fov: lerp(46, 42, k) }; });
  add('k', CUT.k, (u) => ({ pos: v3(0, lerp(0.6, 0.3, u), lerp(10.2, 9.6, u)), look: v3(0, -1.55, 0), fov: 54 }));
  add('l', CUT.l, (u) => ({ pos: v3(lerp(0.15, 0.0, u), 1.15, lerp(5.6, 5.0, u)), look: v3(0, 1.35, -1), fov: 56 }));
  add('m', CUT.m, (u) => ({ pos: PS.clone().add(v3(lerp(0.3, 0.0, u), 1.3, lerp(7.6, 6.9, u))), look: PS.clone().add(v3(0, 4.0, -1.0)), fov: 60 }));
  add('n', CUT.n, (u, t) => { const z = 33 - (t - CUT.n) * 6.6; return { pos: v3(0.4, 1.9, z - 7.8), look: v3(-1.2, 2.8, z), fov: 60 }; });
  add('o', CUT.o, (u) => ({ pos: v3(lerp(3.0, 2.7, u), lerp(5.6, 5.3, u), lerp(5.8, 5.4, u)), look: v3(-0.5, -0.6, -0.4), fov: 58 }));
  add('p', CUT.p, (u) => ({ pos: v3(lerp(1.3, 0.9, u), lerp(1.3, 1.6, u), lerp(5.4, 5.0, u)), look: v3(0, lerp(0.6, 1.4, u), -0.6), fov: 60 }));
  add('q', CUT.q, (u, t) => { const k = smooth(23.6, 25.0, t); return { pos: v3(lerp(3.5, 7.5, k), lerp(3.2, 2.5, k), lerp(13.0, 16.0, k)), look: v3(lerp(0.6, 4.0, k), lerp(1.0, 1.8, k), lerp(-1.0, 0.5, k)), fov: 64 }; });
  add('r', CUT.r, (u) => ({ pos: v3(lerp(8.4, 8.6, u), lerp(3.4, 2.9, u), lerp(16.0, 14.5, u)), look: v3(8.3, 1.6, 4.8), fov: 56 }));
  add('s', CUT.s, (u) => ({ pos: E2.clone().add(v3(lerp(-0.6, -0.4, u), 1.15, lerp(3.4, 3.1, u))), look: E2.clone().add(v3(-0.3, 0.7, 0)), fov: 54 }));
  S0.sort((a, b) => a.t0() - b.t0());
  S0.forEach((x, i) => { if (S0[i + 1]) { const v = S0[i + 1].t0(); x.t1 = () => v; } }); S0[S0.length - 1].t1 = () => ctx.dur + 1; return S0;
}

// ---- the thought bubble (C): his worry, the water up to his chin, drawn into a render target ----
function bubble(scene) {
  const g = new THREE.Group();
  const cloud = canvasTex(1024, 640, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.strokeStyle = '#111'; x.lineWidth = 14;
    const bl = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; bl.push([w / 2 + Math.cos(a) * w * 0.38, h / 2 + Math.sin(a) * h * 0.33, 80 + R(k) * 30]); }
    x.beginPath(); bl.forEach(([cx, cy, r]) => { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, 7); }); x.stroke();
    bl.forEach(([cx, cy, r]) => { x.beginPath(); x.arc(cx, cy, r - 6, 0, 7); x.fill(); }); x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.38, h * 0.33, 0, 0, 7); x.fill();
  });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.0), new THREE.MeshBasicMaterial({ map: cloud, transparent: true, depthWrite: false, toneMapped: false })); g.add(cm);
  W.bubRT = new THREE.WebGLRenderTarget(640, 400, { samples: 4 }); W.bubRT.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const mask = canvasTex(256, 160, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, 0, 0, 7); x.fill(); }, false);
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.75), new THREE.MeshBasicMaterial({ map: W.bubRT.texture, alphaMap: mask, transparent: true, depthWrite: false })); pm.position.z = 0.01; g.add(pm);
  const rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.04, 64), new THREE.MeshBasicMaterial({ color: '#222', transparent: true, depthWrite: false })); rim.scale.set(2.3, 1.375, 1); rim.position.z = 0.02; g.add(rim);
  W.bubDots = []; for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.16 + k * 0.03, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, depthWrite: false, transparent: true })); const o = new THREE.Mesh(new THREE.CircleGeometry(0.2 + k * 0.03, 24), new THREE.MeshBasicMaterial({ color: '#111', depthWrite: false, transparent: true })); o.position.z = -0.005; d.add(o); scene.add(d); W.bubDots.push(d); }
  g.traverse((o) => { o.renderOrder = 20; }); W.bubDots.forEach((d) => d.traverse((o) => { o.renderOrder = 20; }));
  scene.add(g); W.bub = g; W.bubCam = new THREE.PerspectiveCamera(36, 640 / 400, 0.05, 2000);
}
function setBubble(t, sh) {
  const on = sh.name === 'c' && t > 3.62, k = smooth(3.62, 3.85, t);
  W.bub.visible = on; W.bubDots.forEach((d, i) => { d.visible = on && t > 3.62 + i * 0.04; });
  if (!on) return;
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  const head = headP(W.boy), top = head.clone().add(v3(0.0, 6.2, 0)).lerp(cam.position, 0.25);
  W.bub.position.copy(top); W.bub.quaternion.copy(cam.quaternion); W.bub.scale.setScalar(lerp(0.3, 1, k) * 1.05);
  W.bubDots.forEach((d, i) => { d.position.copy(head.clone().add(v3(0, 1.2, 0)).lerp(top.clone().add(v3(0, -1.9, 0)), (i + 0.5) / 5)); d.quaternion.copy(cam.quaternion); });
  // the bubble's picture: the same beach, the water up to his chin, him crying
  W.bub.visible = false; W.bubDots.forEach((d) => { d.visible = false; }); W.f1.root.visible = false; W.f2.root.visible = false;
  W.bubWater.visible = true; W.bubWater.position.set(0, 0.42, 0);
  W.boy.setFace('cry', {});
  W.bubCam.position.copy(head).add(v3(0, 0.25, 4.2)); W.bubCam.lookAt(head.clone().add(v3(0, -0.15, 0)));
  const r = ctx.renderer, prev = r.getRenderTarget(); r.setRenderTarget(W.bubRT); r.clear(); r.render(W.scene, W.bubCam); r.setRenderTarget(prev);
  W.f1.root.visible = true; W.f2.root.visible = true; W.boy.setFace(W.boyFace, {}); W.bubWater.visible = false;
  W.bub.visible = true; W.bubDots.forEach((d, i) => { d.visible = t > 3.62 + i * 0.04; });
}

// ---- the phone (S): the boy's hand comes in with a phone, the like button turns blue ----
function phoneCTA(scene) {
  const g = new THREE.Group(); const skin = std('#f2c49c', { roughness: 0.55 });
  W.likeCv = document.createElement('canvas'); W.likeCv.width = 256; W.likeCv.height = 512; W.likeTex = new THREE.CanvasTexture(W.likeCv); W.likeTex.colorSpace = THREE.SRGBColorSpace;
  g.scale.setScalar(0.55); box(1.0, 1.9, 0.12, std('#15161a', { roughness: 0.3, metalness: 0.5 }), 0, 0, 0, g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.78), new THREE.MeshBasicMaterial({ map: W.likeTex, toneMapped: false })); scr.position.z = 0.065; g.add(scr);
  const arm = box(0.95, 0.95, 3.2, skin, 0.15, -0.7, -1.4, g); arm.rotation.x = 0.4; box(1.05, 0.5, 0.6, skin, 0.15, -0.55, -0.15, g);
  g.visible = false; scene.add(g); W.phone = g; W.likeState = '';
}
function drawLike(on) {
  const k = on ? 'on' : 'off'; if (W.likeState === k) return; W.likeState = k;
  const x = W.likeCv.getContext('2d'), w = 256, h = 512;
  x.fillStyle = on ? '#2a78ff' : '#1c2a3e'; x.fillRect(0, 0, w, h);
  x.fillStyle = on ? '#ffffff' : '#8aa0b8'; x.beginPath(); x.arc(w / 2, h / 2, 82, 0, 7); x.fill();
  x.font = '120px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👍', w / 2, h / 2 + 8);
  W.likeTex.needsUpdate = true;
}
function setPhone(t, sh) {
  const on = sh.name === 's'; W.phone.visible = on; if (!on) return;
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  const k = smooth(27.6, 27.85, t), tap = t > 27.95;
  W.phone.position.copy(cam.localToWorld(v3(lerp(-1.2, -0.42, k), lerp(-1.8, -0.2, k), -2.4))); W.phone.quaternion.copy(cam.quaternion); W.phone.rotateY(0.35); W.phone.rotateZ(-0.08);
  drawLike(tap);
}

// ---- overlays: the captions and the distance cards ----
function overlays() {
  const stage = document.getElementById('stage');
  const st = document.createElement('style');
  st.textContent = `#c1006{position:absolute;left:40px;right:40px;top:1310px;text-align:center;font-family:'ITTInter',sans-serif;font-weight:900;color:#fff;font-size:66px;line-height:1.08;
    -webkit-text-stroke:11px #000;paint-order:stroke fill;text-shadow:0 6px 0 rgba(0,0,0,0.45);letter-spacing:-0.5px;pointer-events:none;z-index:30}
    #c1006 .k{display:block;font-size:68px}
    #ft1006{position:absolute;left:0;right:0;top:250px;text-align:center;font-family:'ITTInter',sans-serif;font-weight:900;font-size:150px;-webkit-text-stroke:16px #000;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,0.5);pointer-events:none;z-index:30}`;
  document.head.appendChild(st);
  W.capEl = document.createElement('div'); W.capEl.id = 'c1006'; stage.appendChild(W.capEl);
  W.ftEl = document.createElement('div'); W.ftEl.id = 'ft1006'; stage.appendChild(W.ftEl);
}
function setOverlays(t) {
  let c = null; for (const x of CAPS) if (t >= x[0]) c = x;
  const k = c ? c[0] + '' : '';
  if (W.capEl.dataset.k !== k) {
    W.capEl.dataset.k = k;
    W.capEl.innerHTML = c ? (c[1] ? `<span>${c[1]}</span>` : '') + (c[2] ? `<span class="k" style="color:${CAPCOL[c[3]]}">${c[2]}</span>` : '') : '';
    W.capEl.style.top = c && c[2] ? (c[1] ? '1290px' : '1330px') : '1340px';
  }
  const a = c ? clamp((t - c[0]) / 0.12) : 1; W.capEl.style.transform = `scale(${(lerp(0.7, 1, 1 - (1 - a) ** 3)).toFixed(3)})`;
  let f = null; for (const x of FT) if (t >= x[0] && t < CUT.g) f = x;
  W.ftEl.textContent = f ? f[1] : ''; W.ftEl.style.color = f ? f[2] : '#fff';
  const b = f ? clamp((t - f[0]) / 0.14) : 1; W.ftEl.style.transform = `scale(${lerp(1.6, 1, 1 - (1 - b) ** 3).toFixed(3)})`;
}

// ---- the frame ----
function renderAt(t) {
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  W.xray = sh.name === 'k';
  // light: warm afternoon -> sunset for the sister's run
  const sk = smooth(18.3, 18.6, t);
  applyEnv(ctx, mixP(W.ENV_DAY, W.ENV_SET, sk));
  W.mounds?.forEach((m) => { m.visible = false; });
  const L = setSea(t);
  setGround(t, Math.max(L, seaL(t) + 0.12));
  setWaves(t);
  poseBoy(t); poseFriend(W.f1, 0, t); poseFriend(W.f2, 1, t); poseSis(t); poseCrab(t);
  // the shovel (A: in the yellow friend's hands; D: lying by the bucket; R: in the boy's hands)
  { const sv = W.shovel; sv.visible = true;
    if (t < CUT.b) { const h = handOf(W.f2, 0); sv.position.copy(h); sv.quaternion.copy(W.f2.torso.getWorldQuaternion(new THREE.Quaternion())); sv.rotateX(1.1); sv.rotateZ(0.1); }
    else if (t >= CUT.r) { const h = handOf(W.boy, 0); sv.position.copy(h); sv.quaternion.copy(W.boy.torso.getWorldQuaternion(new THREE.Quaternion())); sv.rotateX(1.35); }
    else { sv.position.set(-1.7, groundH(-1.7, 4.0, null) + 0.12, 4.0); sv.rotation.set(-Math.PI / 2 + 0.06, 0, 0.9); } }
  // x-ray (K): the sand goes see-through, warm; arrows press on his arms
  W.sandMat.transparent = W.xray; W.sandMat.opacity = W.xray ? 0.22 : 1; W.sandMat.depthWrite = !W.xray; W.sandMat.color.set(W.xray ? '#ffb070' : '#ffffff');
  W.xbox.visible = W.xray;
  W.arrows.forEach((a, i) => { a.visible = W.xray; if (!a.visible) return; const s = i % 2 ? 1 : -1, row = Math.floor(i / 2); W.boy.root.updateMatrixWorld(true);
    const ap = W.boy.elbow[i % 2].getWorldPosition(v3()); const pul = 0.25 * Math.sin(t * 16 + row); a.position.set(ap.x + W.boy.sx[i % 2] * (1.3 + pul) * (s * W.boy.sx[i % 2] > 0 ? 1 : 1), ap.y - 0.3 + row * 0.9, ap.z + 0.2); a.rotation.set(0, 0, (ap.x > 0 ? 1 : -1) * Math.PI / 2); });
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  setBubble(t, sh); setPhone(t, sh);
  if (Q.get('hide')) for (const k of Q.get('hide').split(',')) { const o = W[k]; if (o) (o.root || o).visible = false; }
  // rims follow the camera (warm and a soft cool one)
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x);
    W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  // particles: sand puffs on the stomps, spray off the waves, sand off the shovel
  const dl = [], cl = [];
  for (const [a, x, z] of [[2.45, -1.9, -2.3], [2.53, 1.9, -2.3], [2.75, 1.9, -2.3], [3.05, -1.9, -2.3], [3.13, 1.9, -2.3]]) if (t > a) for (let j = 0; j < 5; j++) dl.push({ t0: a + j * 0.01, pos: v3(x + (R(j + a * 9) - 0.5) * 1.2, 0.0, z + (R(j + 3) - 0.5) * 0.9), vel: v3((R(j + 7) - 0.5) * 3, 0.9, (R(j + 8) - 0.5) * 2), size: 0.6, grow: 1.3, dur: 0.7, color: '#e2c9a0', alpha: 0.5, rise: 0.1 });
  for (const [w0, cx, cz] of [[WAVE1, 0, -0.8], [WAVE2, 0.5, -1.5]]) if (t > w0 - 0.05 && t < w0 + 1.6) for (let j = 0; j < 26; j++) dl.push({ t0: w0 + j * 0.012, pos: v3(cx + (R(j + w0) - 0.5) * 9, W.seaL + 0.2, cz + (R(j + 40) - 0.5) * 3), vel: v3((R(j + 41) - 0.5) * 4, 4 + R(j + 42) * 4, 2 + R(j + 43) * 3), size: 1.2 + R(j) * 1.2, grow: 1.6, dur: 1.1, color: '#f4fbff', alpha: 0.85, rise: -0.4 });
  // the shovel and the purple friend's hands throw sand on him (A); the sister's bucket flings sand (O); the boy's shovel (R)
  if (t < CUT.b + 0.1) for (let j = 0; j < 40; j++) { const t0 = (j % 20) * 0.065 + Math.floor(j / 20) * 0.03; cl.push({ t0, pos: v3((R(j) - 0.5) * 1.6, 2.6 + R(j + 1), -1.0 - R(j + 2)), vel: v3((R(j + 3) - 0.5) * 0.8, 0.5, 0.9), dur: 0.6, s: 0.8 + R(j + 4) * 1.2, r: j, floor: 0.0 }); }
  if (t > CUT.o && t < CUT.p) for (let j = 0; j < 36; j++) { const t0 = CUT.o + 0.15 + Math.floor(j / 12) * 0.42 + (j % 12) * 0.008; cl.push({ t0, pos: v3(-3.0, 1.8, -1.8), vel: v3(-2 - R(j) * 2, 2 + R(j + 1) * 2, -1.5 + (R(j + 2) - 0.5) * 3), dur: 0.7, s: 1 + R(j + 3), r: j, floor: 0.1 }); }
  if (t > CUT.r) for (const a of [26.0, 26.9, 27.75]) for (let j = 0; j < 22; j++) cl.push({ t0: a + j * 0.006, pos: handOf(W.boy, 0).add(v3(0.6, 0.3, 0.3)), vel: v3(2.6 + R(j + a) * 1.5, 1.8 + R(j + 1) * 1.6, 0.4 + (R(j + 2) - 0.5) * 1.2), dur: 0.75, s: 1 + R(j + 3), r: j, floor: 0.06 });
  if (t > CUT.s - 0.05) for (let j = 0; j < 26; j++) cl.push({ t0: 27.6 + j * 0.012, pos: E2.clone().add(v3(-2.2 + R(j) * 0.5, 2.6, 0.2)), vel: v3(1.6 + R(j + 1), 0.2, 0.3), dur: 0.8, s: 0.45 + R(j + 2) * 0.4, r: j, floor: 0.06 });
  W.smoke.set(t, dl); W.clumps(t, cl);
  W.clouds.update(t);
  vfx(t, sh);
  colourAt(t);
  const shake = Math.max(t > 2.45 && t < 3.3 ? 0.35 : 0, t > WAVE1 - 0.02 && t < WAVE1 + 0.5 ? 1.2 * (1 - (t - WAVE1) / 0.5) : 0, t > WAVE2 && t < WAVE2 + 0.5 ? 0.9 * (1 - (t - WAVE2) / 0.5) : 0, sh.name === 'g' ? 0.25 : 0);
  const flash = (t >= WAVE1 && t < WAVE1 + 2 / 60) ? 0.25 : 0;
  frame(ctx, t, sh, { steady: true, shake, flash, flashColor: '#f2fbff', shadowSpan: ['q', 'r', 'n', 'd'].includes(sh.name) ? 60 : 30, captionsOff: -1 });
  setOverlays(t);
  if (Q.get('probe')) { const [px, py] = Q.get('probe').split(',').map(Number); const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(px, py), ctx.camera);
    const hs = rc.intersectObjects(W.scene.children, true).filter((h) => { let o = h.object, v = true; while (o) { v = v && o.visible; o = o.parent; } return v; }).slice(0, 4);
    console.warn(`probe t=${t} ` + hs.map((h) => `${h.object.type}:${h.object.name || '-'} mat=${h.object.material?.type}/${h.object.material?.color?.getHexString?.()} d=${h.distance.toFixed(2)} p=${h.point.toArray().map((x) => x.toFixed(2)).join(',')}`).join(' | ') + ` seaL=${W.seaL.toFixed(3)} wave=${W.wave.visible} wpos=${W.wave.position.toArray().map((x) => x.toFixed(2))} wsc=${W.wave.scale.toArray().map((x) => x.toFixed(2))}`); }
  return sh.name;
}
function colourAt(t) {
  if (Q.get('nocm')) return W.cm.set({ mono: 0 });
  // the wave's hit: one colour-to-mono beat, only the boy keeps his colour
  const a = t - WAVE1 - 1 / 60; if (a >= 0 && a < 0.2) return W.cm.set({ mono: 1 - smooth(0.15, 0.2, a), contrast: 1.45, only: [W.boy.root], keepSat: 1.35, tint: '#ffffff' });
  return W.cm.set({ mono: 0 });
}
function vfx(t, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  if (im.uChroma) im.uChroma.value = 0;
  const q = K.remap(t, WAVE1 + 1 / 60, WAVE1 + 0.45); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = 0.03 * (1 - q); K.setImpactTargetWorldPos(W.impact, headP(W.boy), ctx.camera); }
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const focus = Math.max(f(CUT.g, 0.7, 0.9), f(11.43, 0.4, 0.45), f(WAVE1, 0.6, 0.8), f(17.6, 0.4, 0.55), f(POP, 0.4, 0.6), f(WAVE2, 0.5, 0.6), sh.name === 'n' ? 0.3 : 0);
  let cx = 0.5, cy = 0.45; { const p = headP(W.boy).project(ctx.camera); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) { cx = clamp(p.x * 0.5 + 0.5, 0.2, 0.8); cy = clamp(0.5 - p.y * 0.5, 0.2, 0.8); } }
  const impact = Math.round(t * 60) === Math.round(WAVE1 * 60) ? 1 : 0;
  W.afx.set(t, { focus, streak: 0, angle: 0, cx, cy, impact });
}

export async function setup() {
  ctx = await initStage('ep1006', { look: 'pro' });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.05; camera.updateProjectionMatrix();
  await Promise.all([loadAlti(['neutral', 'sad', 'pain', 'scared', 'nervous', 'terrified', 'scream', 'skeptic', 'shocked', 'Big Pupil', 'dizzy', 'cry', 'trolle', 'grin', 'laugh',
    'hysterical', 'surprised', 'angry', 'fury', 'Awesome', 'AUUUUGH', 'blink']), loadPF()]);
  // ---- light: warm (ep850 flag): an amber sun, warm bounce, a gentle cool fill; vivid and clear (no haze, no bloom) ----
  W.ENV_DAY = { ...DAY, ...P({ top: '#4a8ad8', horizon: '#ffd9b0', haze: '#f0d4b0', sunColor: '#ffcf96', hemiSky: '#c8d6ee', hemiGround: '#8a6e4c' }),
    sunDir: v3(qn('sx', 0.55), qn('sy', 0.5), qn('sz', 0.62)), sunI: qn('sun', 2.25), sunDisc: 0, hemiI: qn('hem', 0.6), amb: 0.07, envI: 0.42, bounce: 0.3, exposure: qn('ex', 1.15),
    bloom: 0, vig: 0, saturation: qn('sat', 1.28), contrast: qn('con', 1.1), clarity: qn('cla', 0.38), fogNear: 900, fogFar: 4000, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.ENV_SET = { ...W.ENV_DAY, ...P({ top: '#5468a8', horizon: '#ff9c5c', haze: '#f0a070', sunColor: '#ffad66', hemiSky: '#c6a6b4', hemiGround: '#7a5a3c' }),
    sunDir: v3(0.7, 0.3, 0.55), sunI: qn('sunS', 2.35), hemiI: 0.55, exposure: qn('exS', 1.18) };
  applyEnv(ctx, W.ENV_DAY);
  W.rims = [new THREE.DirectionalLight('#ffa070', 0.6), new THREE.DirectionalLight('#9cc4ff', 0.4)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; res(x); }, undefined, () => res(null)));
    const [ll, so] = await Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]); W.eggs = { ll, so }; }
  // ---- the beach ----
  buildGround(scene); buildSea(scene);
  W.wave = curlWave(); scene.add(W.wave);
  pier(scene); huts(scene);
  W.clouds = clouds(scene, { count: 14, y: 210, spread: 1400, size: 34, seed: 7, drift: 0.8 });
  // the parasol with the friends' towels, a cooler and a beach ball; the egg towel
  pf('beach-parasol-fd4530', { x: PS.x - 0.3, y: 0, z: PS.z - 2.4, s: 1.25 });
  { const st = canvasTex(256, 512, (x, w, h) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#3aa0e8'; x.fillRect(0, k * 64, w, 64); } });
    const a = towel(st); a.position.set(PS.x - 1.6, 0.03, PS.z - 0.6); a.rotation.y = 0.1; scene.add(a);
    const b = towel(W.eggs.ll || st, 3.4, 4.6); b.position.set(PS.x + 2.1, 0.03, PS.z - 1.2); b.rotation.y = -0.15; scene.add(b); }
  pf('camp-cooler-8ba941', { x: PS.x + 3.6, y: 0, z: PS.z - 3.2, ry: 0.5 });
  pf('beach-ball-4b2a9b', { x: PS.x - 3.8, y: 0, z: PS.z - 1.0, s: 1.1 });
  // the red bucket and the shovel by him (D), a few shells and stones
  W.bucket = pf('beach-bucket-dc52dd', { x: -3.4, y: groundH(-3.4, 4.2, null), z: 4.2, ry: 0.4, s: 1.1 }); W.bucket.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#e8322a'); } });
  W.shovel = pf('shovel-997c4d', { s: 0.55 }); W.shovel.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color('#5fd06a')); } });
  for (let k = 0; k < 6; k++) pf('medium-rock-e08405', { x: 2.5 + R(k) * 6, y: -0.1, z: -1 - R(k + 1) * 6, ry: R(k + 2) * 6, s: 0.08 + R(k + 3) * 0.1 });
  // palms and lamps up the beach, flags by the water
  for (let k = 0; k < 7; k++) pf(k % 2 ? 'palm-tree-a307da' : 'date-palm-657fdb', { x: -60 + k * 19 + R(k) * 6, y: groundH(-60 + k * 19, 70, null), z: 68 + R(k + 3) * 8, ry: R(k + 5) * 6, s: 1.1 + R(k + 6) * 0.3 });
  for (let k = 0; k < 4; k++) pf('seafront-lamp-post-28bada', { x: -45 + k * 26, y: 0, z: 50, s: 1.0 });
  pf('beach-flag-pole-2bf334', { x: -24, y: groundH(-24, -8, null), z: -8, s: 1.0 });
  // gulls over the water
  W.gulls = []; for (let k = 0; k < 3; k++) { const g = pf('herring-gull-base', { s: 1.2 }); W.gulls.push(g); g.position.set(-20 + k * 14, 18 + k * 3, -40 - k * 10); }
  // ---- the cast ----
  U.skinGlow = 0.1;
  const cache = {};
  W.boy = castOf({ skin: '#f2bf98', shirt: '#e2231f', sleeves: '#e2231f', pants: '#1f2d66', shoes: '#f1f1f1', shorts: true }, cache, true);
  W.boy.neck.add(curlyHair()); W.boyFace = 'sad';
  W.f1 = castOf({ skin: '#f0c49e', shirt: '#6a4ad6', sleeves: '#6a4ad6', pants: '#6a4a2c', shoes: '#f1f1f1', shorts: true, hair: '#2e1d12', hairStyle: 'short' }, cache);
  W.f2 = castOf({ skin: '#e9b58c', shirt: '#f0c21c', sleeves: '#f0c21c', pants: '#1a1a1e', shoes: '#f1f1f1', shorts: true, hair: '#6b4426', hairStyle: 'short' }, cache);
  W.sis = castOf({ skin: '#f2c8a4', shirt: '#a594e6', sleeves: '#a594e6', pants: '#cfcbd6', shoes: '#2a2a30', hair: '#5a3620', hairStyle: 'long', female: true }, cache);
  W.sisBucket = pf('beach-bucket-dc52dd', { s: 1.45 }); W.sisBucket.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#2f7fe8'); } });
  rs(W.boy); W.boy.root.position.set(0, 0, 0); W.boy.root.updateMatrixWorld(true); W.neck0 = W.boy.neck.getWorldPosition(v3()).y;
  // ---- the crab ----
  { const g = PF.get('reef-crab-base'); W.crab = SkeletonUtils.clone(g.scene); W.crab.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const bb = bbox(W.crab), sz = bb.getSize(v3()); const sc = 0.85 / Math.max(sz.x, sz.z); W.crab.scale.setScalar(sc); console.warn('crab size ' + sz.toArray().map((x) => x.toFixed(2)).join(','));
    scene.add(W.crab); W.crabMix = new THREE.AnimationMixer(W.crab); const clip = g.animations.find((a) => a.name === 'Walk') || g.animations[0]; W.crabMix.clipAction(clip).play(); }
  // the x-ray arrows
  W.arrows = []; for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 3), new THREE.MeshBasicMaterial({ color: '#ff4a3a', toneMapped: false })); a.visible = false; scene.add(a); W.arrows.push(a); }
  bubble(scene); phoneCTA(scene); overlays();
  W.xbox = new THREE.Mesh(new THREE.BoxGeometry(60, 9, 30), new THREE.MeshBasicMaterial({ color: '#9c4a18', transparent: true, opacity: 0.72, depthWrite: false, side: THREE.BackSide }));
  W.xbox.position.set(0, -4.52, -6); W.xbox.visible = false; scene.add(W.xbox);
  { const sl = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), new THREE.MeshBasicMaterial({ color: '#d98a44', transparent: true, opacity: 0.38, depthWrite: false })); sl.position.set(0, -4.5, 9); W.xbox.add(sl); sl.position.set(0, 0, 15.01); }
  // the bubble's water: a turquoise disc up to his nose (only in the bubble's picture)
  W.bubWater = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#43c6cc', roughness: 0.15, emissive: '#1f8f9a', emissiveIntensity: 0.3, normalMap: W.seaNorm, transparent: true, opacity: 0.9 }));
  W.bubWater.visible = false; scene.add(W.bubWater);
  // mounds round the buried friends at the end
  W.mounds = [E1, E2].map((e) => { const g = new THREE.LatheGeometry([[0.5, -0.2], [0.62, 0.1], [0.9, 0.2], [1.4, 0.12], [2.0, 0.02], [2.4, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
    const mm = W.sandMat.clone(); mm.vertexColors = false; mm.color.set('#fff4e6'); const m = new THREE.Mesh(g, mm); m.position.set(e.x, groundH(e.x, e.z, null), e.z); m.receiveShadow = true; m.visible = false; scene.add(m); return m; });
  W.smoke = smoke(scene, 120);
  W.clumps = clumps(scene, 200);
  W.afx = installActionFX(ctx);
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  // checks: soles on the sand
  for (const t of [2.0, 4.0, 10.0, 19.0, 24.5]) { renderAt(t); console.warn(`soles over the sand t=${t}: f1 ${(soleY(W.f1) - groundH(W.f1.root.position.x, W.f1.root.position.z, null)).toFixed(3)} f2 ${(soleY(W.f2) - groundH(W.f2.root.position.x, W.f2.root.position.z, null)).toFixed(3)} sis ${(soleY(W.sis) - groundH(W.sis.root.position.x, W.sis.root.position.z, holeParams(t))).toFixed(3)}`); }
  console.warn('neck0 ' + W.neck0.toFixed(3));
  renderer.compile(scene, camera);
  window.__ep1006 = { W, THREE, ctx };
  console.warn('ep1006 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), 9.2, {});
}
