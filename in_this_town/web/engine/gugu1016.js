// ep1016 kit: a parody remake of ClutchX's split-screen Short (YouTube CSIzvE60cBQ). Metres inside groups scaled by S (3.4 units a metre).
//   hedgehog({ kind: 'blue' | 'pink' })  a cartoon hedgehog with a simple FK rig, a modelled face (eyes, lids, brows, muzzle mouth), mud
//   throneSet()                           the top half: a golden-hour palace terrace, a tufted throne, cash stacks, a fluffy dog
//   runnerSet()                           the bottom half: a mobile-game runner track floating over clouds, a water wash, a mud pit,
//                                         a block, cleaning-spray pickups, and the round dinner platform at the end
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp } from './core.js';

export const S = 3.4;
const PI = Math.PI;
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; };
export const box = (w, h, d, m, x, y, z, par) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
export const rbox = (w, h, d, r, m, x, y, z, par) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w * 0.49, h * 0.49, d * 0.49)), m, x, y, z, par);
export const cyl = (r0, r1, h, m, x, y, z, par, seg = 24) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, par);
export const ball = (r, m, x, y, z, par, sx = 1, sy = 1, sz = 1) => { const b = mesh(new THREE.SphereGeometry(r, 32, 20), m, x, y, z, par); b.scale.set(sx, sy, sz); return b; };
export const caps = (r, len, m, x, y, z, par) => mesh(new THREE.CapsuleGeometry(r, len, 6, 16), m, x, y, z, par);
export function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
export const softTex = ctex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const shadowAll = (g) => g.traverse((o) => { if (o.isMesh && !o.userData.noShadow) { o.castShadow = o.receiveShadow = true; } });

// ---------------------------------------------------------------- the hedgehogs
const MUD = new THREE.Color('#5b3a1e'), WHITE = new THREE.Color('#ffffff');
export function mudTex() {
  return ctex(512, 512, (c, w, h) => { c.fillStyle = '#6a4423'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const r = 2 + 14 * hash(i * 1.7) ** 2, l = 22 + 30 * hash(i * 3.1); c.fillStyle = `hsl(${24 + 10 * hash(i)},${45 + 20 * hash(i * 2)}%,${l}%)`; c.beginPath(); c.ellipse(w * hash(i * 5.3), h * hash(i * 7.9), r, r * (0.6 + 0.5 * hash(i)), hash(i * 9) * 3, 0, PI * 2); c.fill(); } }, [2, 2]);
}
const MUDTEX = mudTex();

// a part that can turn muddy: remembers its clean colour
function mm(color, o = {}) { const m = std(color, o); m.userData.clean = new THREE.Color(color); m.userData.rough = m.roughness; return m; }

export function hedgehog({ kind = 'blue' } = {}) {
  const blue = kind === 'blue';
  const fur = mm(blue ? '#1d4fd8' : '#ff8fbf', { roughness: 0.55 }), skin = mm('#f6c79a', { roughness: 0.6 });
  const W = std('#ffffff', { roughness: 0.35 }), ink = std('#141418', { roughness: 0.3 });
  const iris = std(blue ? '#2fb84a' : '#3fbf5a', { roughness: 0.25 });
  const suit = mm(blue ? '#18181d' : '#e3263d', { roughness: blue ? 0.5 : 0.45 }), shirt = mm('#f6f4ef'), tie = mm(blue ? '#7a0f1c' : '#e3263d');
  const glove = mm('#fbfbf8', { roughness: 0.5 }), shoe = mm('#d8202c', { roughness: 0.35 }), sole = mm('#f2f2f2'), buckle = std('#e8c24a', { metalness: 0.9, roughness: 0.3 });
  const mats = [fur, skin, suit, shirt, tie, glove, shoe, sole];
  const root = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); root.add(inner);
  const J = {};
  const joint = (name, par, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.name = name; par.add(g); J[name] = g; return g; };
  const hips = joint('hips', inner, 0, 0.56, 0);
  // pelvis + legs
  if (blue) rbox(0.3, 0.16, 0.2, 0.07, suit, 0, 0.0, 0, hips); else { cyl(0.13, 0.3, 0.3, suit, 0, -0.06, 0, hips, 32); J.skirt = hips.children[hips.children.length - 1]; }
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R';
    const th = joint('thigh' + n, hips, s * 0.085, -0.04, 0); caps(0.055, 0.17, blue ? suit : fur, 0, -0.12, 0, th);
    const kn = joint('knee' + n, th, 0, -0.26, 0); caps(0.05, 0.16, blue ? suit : fur, 0, -0.11, 0, kn);
    const ft = joint('foot' + n, kn, 0, -0.24, 0);
    rbox(0.13, 0.09, 0.26, 0.045, shoe, 0, -0.035, 0.05, ft); box(0.135, 0.025, 0.25, sole, 0, -0.072, 0.05, ft);
    if (blue) { box(0.136, 0.03, 0.06, glove, 0, -0.01, 0.06, ft); box(0.03, 0.035, 0.04, buckle, s * 0.07, -0.01, 0.06, ft); }
    else { cyl(0.065, 0.065, 0.06, glove, 0, 0.03, 0, ft); }
  }
  // torso
  const torso = joint('torso', hips, 0, 0.06, 0);
  caps(0.15, 0.14, suit, 0, 0.17, 0, torso).scale.set(1, 1, 0.82);
  if (blue) {
    const v = new THREE.Shape(); v.moveTo(-0.07, 0.15); v.lineTo(0.07, 0.15); v.lineTo(0, -0.06); v.closePath();
    const sh = mesh(new THREE.ShapeGeometry(v), shirt, 0, 0.2, 0.128, torso); sh.rotation.x = -0.08;
    const tg = mesh(new THREE.ShapeGeometry((() => { const t = new THREE.Shape(); t.moveTo(-0.018, 0.14); t.lineTo(0.018, 0.14); t.lineTo(0.026, 0.0); t.lineTo(0, -0.03); t.lineTo(-0.026, 0.0); t.closePath(); return t; })()), tie, 0, 0.2, 0.131, torso); tg.rotation.x = -0.08;
    for (const s of [-1, 1]) { const l = rbox(0.035, 0.2, 0.02, 0.008, suit, s * 0.055, 0.24, 0.13, torso); l.rotation.set(-0.08, 0, s * 0.35); }
    for (const y of [0.1, 0.05]) ball(0.012, ink, 0, y, 0.13, torso);
    box(0.05, 0.014, 0.01, std('#ffffff'), -0.085, 0.26, 0.122, torso).rotation.z = 0.1;   // pocket square
  } else {
    cyl(0.155, 0.155, 0.03, mm('#ffffff'), 0, 0.03, 0, torso, 32);
  }
  // arms
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R';
    const sh = joint('arm' + n, torso, s * 0.19, 0.29, 0); caps(0.045, 0.14, blue ? suit : fur, 0, -0.1, 0, sh);
    const el = joint('elbow' + n, sh, 0, -0.2, 0); caps(0.04, 0.12, blue ? suit : fur, 0, -0.09, 0, el);
    if (blue) cyl(0.052, 0.05, 0.04, shirt, 0, -0.17, 0, el);
    else cyl(0.05, 0.05, 0.035, buckle, 0, -0.17, 0, el);
    const hd = joint('hand' + n, el, 0, -0.2, 0); ball(0.065, glove, 0, -0.03, 0, hd, 1, 1.05, 0.85); ball(0.03, glove, s * -0.05, -0.0, 0.03, hd);   // mitt + thumb
    cyl(0.06, 0.055, 0.04, glove, 0, 0.03, 0, hd);
  }
  // head
  const neck = joint('neck', torso, 0, 0.36, 0), head = joint('head', neck, 0, 0.27, 0);
  const H = ball(0.27, fur, 0, 0, 0, head, 1, 0.96, 0.95); void H;
  const muzzle = ball(0.15, skin, 0, -0.1, 0.16, head, 1, 0.62, 0.78);   // muzzle
  const nose = ball(0.034, ink, 0, -0.05, 0.285, head, 1.1, 0.85, 0.9);
  const F = { lids: [], whites: [], irises: [], brows: [], muzzle, nose };
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * 0.072, 0.06, 0.19); eg.rotation.y = s * 0.3; head.add(eg);
    const wt = ball(0.08, W, 0, 0, 0.02, eg, 0.95, 1.45, 0.75); F.whites.push(wt);
    const ir = new THREE.Group(); ir.position.set(-s * 0.012, -0.005, 0.077); eg.add(ir); F.irises.push(ir);
    ball(0.04, iris, 0, 0, 0, ir, 0.9, 1.35, 0.35); ball(0.022, ink, 0, 0, 0.008, ir, 0.9, 1.35, 0.35); ball(0.009, W, 0.012, 0.025, 0.017, ir);
    const lidM = fur, lid = mesh(new THREE.SphereGeometry(0.084, 28, 14, 0, PI * 2, 0, PI / 2), lidM, 0, 0, 0.02, eg); lid.scale.set(0.98, 1.47, 0.8); lid.material.side = THREE.DoubleSide; F.lids.push(lid);
    if (!blue) for (let i = 0; i < 3; i++) { const la = box(0.006, 0.04, 0.004, ink, s * (0.035 + 0.012 * i), 0.1 - 0.008 * i, 0.03, eg); la.rotation.z = s * (0.5 + 0.25 * i); lid.add(la); la.position.set(s * (0.04 + 0.014 * i), 0.045 - 0.012 * i, 0.06); }
    const br = caps(0.012, 0.07, blue ? std('#123a9e') : std('#c2557f'), s * 0.085, 0.18, 0.21, head); br.rotation.set(0, 0, PI / 2); F.brows.push(br);
  }
  // the mouth: a dark lens on the muzzle that opens; a smirk shifts it
  const mouth = new THREE.Group(); mouth.position.set(0, -0.135, 0.255); mouth.rotation.x = -0.35; head.add(mouth);
  const mIn = ball(0.05, std('#3a0d12', { roughness: 0.8 }), 0, 0, 0, mouth, 1, 0.3, 0.3);
  const tongue = ball(0.03, std('#e2566a'), 0, -0.012, 0.004, mouth, 1, 0.35, 0.3);
  const teeth = box(0.06, 0.012, 0.01, W, 0, 0.01, 0.012, mouth);
  F.mouth = { g: mouth, mIn, tongue, teeth };
  // ears + quills / hair
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.075, 0.16, 16), fur, s * 0.15, 0.22, -0.02, head); e.rotation.set(-0.15, 0, -s * 0.5); const ei = mesh(new THREE.ConeGeometry(0.045, 0.1, 12), skin, s * 0.152, 0.205, 0.015, head); ei.rotation.copy(e.rotation); }
  if (blue) {
    const Q = [[0, 0.17, -0.16, 0.13, 0.46, -0.85, 0], [0, 0.0, -0.22, 0.13, 0.5, -1.3, 0], [0, -0.15, -0.18, 0.12, 0.42, -1.75, 0], [-0.17, 0.1, -0.12, 0.11, 0.42, -1.1, 0.95], [0.17, 0.1, -0.12, 0.11, 0.42, -1.1, -0.95], [-0.16, -0.08, -0.12, 0.1, 0.38, -1.5, 1.05], [0.16, -0.08, -0.12, 0.1, 0.38, -1.5, -1.05], [-0.1, 0.22, -0.08, 0.09, 0.3, -0.5, 0.6], [0.1, 0.22, -0.08, 0.09, 0.3, -0.5, -0.6]];
    for (const [x, y, z, r, h, rx, rz] of Q) { const q = mesh(new THREE.ConeGeometry(r, h, 18), fur, x, y, z, head); q.rotation.set(rx, 0, rz); q.translateY(h * 0.42); }
    for (const s of [-1, 1]) { const b = mesh(new THREE.ConeGeometry(0.05, 0.2, 12), fur, s * 0.12, -0.15, -0.12, torso); b.rotation.set(-2.2, 0, 0); }
  } else {
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.3, q = mesh(new THREE.ConeGeometry(0.085, 0.36, 16), fur, Math.sin(a) * 0.2, -0.1, -0.05 - Math.cos(a) * 0.14, head); q.rotation.set(PI + 0.25 * Math.cos(a), 0, -0.3 * Math.sin(a)); }
    for (const x of [-0.08, 0, 0.08]) { const b = mesh(new THREE.ConeGeometry(0.05, 0.15, 12), fur, x, 0.17, 0.2, head); b.rotation.set(2.2, 0, -x * 3); }
    const band = mesh(new THREE.TorusGeometry(0.268, 0.022, 10, 40, PI), mm('#e3263d'), 0, 0.0, -0.02, head); band.rotation.x = -0.5; band.scale.set(1, 0.97, 1);
  }
  shadowAll(root);
  // mud: blobs stuck on (a few on every part), and the colour pull
  const blobs = []; const bm = std('#8a6a4a', { roughness: 0.4, map: MUDTEX });
  const bodyParts = []; inner.traverse((o) => { if (o.isMesh && mats.includes(o.material)) bodyParts.push(o); });
  const rc = new THREE.Raycaster();
  for (let i = 0; i < 70; i++) { const p = bodyParts[Math.floor(hash(i * 3.3 + (blue ? 1 : 7)) * bodyParts.length)]; p.geometry.computeBoundingSphere(); const c0 = p.geometry.boundingSphere.center, r0 = p.geometry.boundingSphere.radius; const d = new THREE.Vector3(hash(i) - 0.5, (hash(i * 2) - 0.5) * 0.8, hash(i * 4) - 0.15).normalize();
    rc.set(c0.clone().addScaledVector(d, r0 * 3), d.clone().negate()); const hit = rc.intersectObject(new THREE.Mesh(p.geometry), false)[0]; if (!hit) continue; const b = ball(0.012 + 0.02 * hash(i * 9), bm, hit.point.x, hit.point.y, hit.point.z, p, 1.6, 1.6, 0.45); b.lookAt(hit.point.clone().add(hit.face.normal)); b.position.copy(hit.point); b.scale.set(1.6 / p.scale.x, 1.6 / p.scale.y, 0.45 / p.scale.z); b.visible = false; blobs.push({ b, k: hash(i * 13), part: p }); }
  const h = { root, inner, J, F, kind, mats, blobs, mudK: 0, suitMud: 0 };
  // suit-only mud (the hug): blobs on the jacket
  h.suitBlobs = blobs.filter((o) => o.part.material === suit);
  h.setMud = (k, only) => {
    for (const m of mats) {
      if (only && only !== m) continue;
      const caked = !only && k > 0.5; if ((m.map === MUDTEX) !== caked) { m.map = caked ? MUDTEX : null; m.needsUpdate = true; }
      if (caked) m.color.copy(m.userData.clean).lerp(WHITE, 0.55); else m.color.copy(m.userData.clean).lerp(MUD, k * (only ? 0.22 : 0.62));
      m.roughness = lerp(m.userData.rough, caked ? 0.5 : 0.9, k);
    }
    for (const o of blobs) if (!only || o.part.material === only) o.b.visible = o.k < k * 1.05;
  };
  h.mat = { fur, suit, skin, glove, shoe, shirt };
  // a meme face (the troll face, Alti's 'trolle'): a cap over the front of the head, shown in place of the modelled face (setFace({ hide: true }))
  h.setDecal = (tex) => { const g = new THREE.SphereGeometry(0.285, 40, 24, PI / 2 - 0.95, 1.9, 0.62, 1.5); const d = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); d.scale.set(1, 0.96, 0.95); d.visible = false; J.head.add(d); F.decal = d; };
  return h;
}

// a pose: { joint: [rx, ry, rz] }; missing joints rest
export const REST = { hips: [0, 0, 0], torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: [0, 0, 0.12], armR: [0, 0, -0.12], elbowL: [0, 0, 0], elbowR: [0, 0, 0], handL: [0, 0, 0], handR: [0, 0, 0], thighL: [0, 0, 0], thighR: [0, 0, 0], kneeL: [0, 0, 0], kneeR: [0, 0, 0], footL: [0, 0, 0], footR: [0, 0, 0] };
export function pose(h, ...layers) {   // layers: [poseObj, weight] blended over REST in order
  for (const k of Object.keys(REST)) {
    let r = REST[k].slice();
    for (const [p, w] of layers) { if (w <= 0 || !p[k]) continue; r = r.map((x, i) => lerp(x, p[k][i], clamp(w))); }
    if (h.J[k]) h.J[k].rotation.set(r[0], r[1], r[2], 'YXZ');
  }
}
// face: { lid (0 open .. 1 closed), lidTilt (+ angry, - sad), brow (+ up), browTilt (+ angry), gaze [x, y], mouth (0..1 open), smile (-1..1), smirk (-1..1) }
export function setFace(h, f) {
  const F = h.F;
  F.lids.forEach((l, i) => { const s = i ? 1 : -1; l.rotation.set(lerp(-1.05, PI / 2 + 0.05, clamp(f.lid ?? 0)), 0, s * (f.lidTilt ?? 0) * 0.5, 'XYZ'); });
  F.irises.forEach((ir, i) => { const s = i ? 1 : -1; ir.position.x = -s * 0.012 + (f.gaze?.[0] ?? 0) * 0.022; ir.position.y = -0.005 + (f.gaze?.[1] ?? 0) * 0.03; });
  F.brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = 0.18 + (f.brow ?? 0) * 0.03 - (f.browTilt ?? 0) * 0.005; b.rotation.z = PI / 2 + s * (f.browTilt ?? 0) * 0.45; });
  const M = F.mouth, o = clamp(f.mouth ?? 0);
  M.mIn.scale.set(1 + 0.25 * (f.smile ?? 0) - 0.2 * o, 0.25 + 1.0 * o, 0.3);
  M.g.position.x = (f.smirk ?? 0) * 0.04; M.g.rotation.z = (f.smirk ?? 0) * 0.3 + (f.smile ?? 0) * 0;
  M.tongue.visible = o > 0.35; M.teeth.visible = (f.teeth ?? (o > 0.2)) === true || (f.teeth === undefined && o > 0.2);
  M.teeth.position.y = 0.01 + 0.02 * o;
  for (const p of [...F.lids, ...F.irises, ...F.whites, M.g, F.muzzle, F.nose]) p.visible = !f.hide;
  for (const b of F.brows) b.visible = !f.hide && f.noBrows !== true;
  if (F.decal) F.decal.visible = !!f.hide;
}
// lip openness from word timings: [[word, t0, t1], ...]
export function lipAt(words, t) {
  for (const [w, a, b] of words) if (t >= a && t < b) { const k = (t - a) / (b - a), syl = Math.max(1, Math.round(w.replace(/[^aeiouáéíóúãõâêô]/gi, '').length)); return 0.25 + 0.6 * Math.abs(Math.sin(k * syl * PI)) * (0.7 + 0.3 * hash(Math.floor(t * 12))); }
  return 0;
}

// ---------------------------------------------------------------- props
export function likeButton() {
  const t = ctex(256, 256, (c, w) => { c.fillStyle = '#ff2b2b'; c.beginPath(); c.arc(128, 128, 124, 0, PI * 2); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 110, 0, PI * 2); c.stroke(); c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(78, 120); c.lineTo(108, 120); c.lineTo(108, 190); c.lineTo(78, 190); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(114, 120); c.lineTo(140, 64); c.quadraticCurveTo(160, 60, 158, 84); c.lineTo(152, 112); c.lineTo(186, 112); c.quadraticCurveTo(200, 116, 194, 134); c.lineTo(180, 184); c.quadraticCurveTo(176, 192, 164, 192); c.lineTo(114, 192); c.closePath(); c.fill(); void w; });
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
  const d = cyl(0.14, 0.14, 0.025, [std('#c81818'), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })], 0, 0, 0, inner, 40);
  d.rotation.x = PI / 2; return g;
}
export function bouquet() {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
  const wrapM = std('#f4ecdc', { side: THREE.DoubleSide, roughness: 0.7 }); const cone = mesh(new THREE.ConeGeometry(0.15, 0.36, 20, 1, true), wrapM, 0, 0.0, 0, inner); cone.rotation.x = PI;
  const rose = std('#c3101e', { roughness: 0.55 }), leaf = std('#2f7a30');
  for (let i = 0; i < 19; i++) { const a = i * 2.4, r = 0.12 * Math.sqrt(i / 19); const x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.2 + 0.04 * Math.cos(r * 20); const b = new THREE.Group(); b.position.set(x, y, z); inner.add(b); ball(0.045, rose, 0, 0, 0, b, 1, 0.8, 1); for (let k = 0; k < 4; k++) { const p = ball(0.03, rose, Math.cos(k * 1.57) * 0.028, -0.008, Math.sin(k * 1.57) * 0.028, b, 1, 0.55, 1); p.rotation.y = k; } }
  for (let i = 0; i < 9; i++) { const a = i * 0.7; const l = ball(0.05, leaf, Math.cos(a) * 0.15, 0.16, Math.sin(a) * 0.15, inner, 1, 0.2, 0.45); l.rotation.y = -a; }
  shadowAll(g); return g;
}
export function rose() { const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner); cyl(0.006, 0.006, 0.3, std('#2f7a30'), 0, -0.15, 0, inner, 8); ball(0.04, std('#c3101e'), 0, 0.01, 0, inner, 1, 1.1, 1); for (let k = 0; k < 5; k++) ball(0.028, std('#d0182a'), Math.cos(k * 1.26) * 0.03, -0.005, Math.sin(k * 1.26) * 0.03, inner, 1, 0.7, 1); ball(0.03, std('#2f7a30'), 0.03, -0.12, 0, inner, 1, 0.25, 0.5); shadowAll(g); return g; }
export function dog() {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
  const f = std('#fbf8f2', { roughness: 0.9 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.08 + 0.03 * hash(i); ball(0.07, f, Math.cos(a) * r, 0.11 + 0.07 * hash(i * 3), Math.sin(a) * r * 0.8 - 0.02, inner); }
  const hd = new THREE.Group(); hd.position.set(0, 0.25, 0.06); inner.add(hd);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + 0.02 * hash(i + 9); ball(0.055, f, Math.cos(a) * r, Math.sin(a) * r * 0.8, -0.02 + 0.02 * hash(i), hd); }
  const ink = std('#111', { roughness: 0.25 }); for (const s of [-1, 1]) { ball(0.014, ink, s * 0.035, 0.015, 0.075, hd); ball(0.03, f, s * 0.06, 0.06, 0.0, hd, 0.8, 1, 0.6); }
  ball(0.012, ink, 0, -0.015, 0.095, hd); ball(0.012, std('#ff7a8a'), 0, -0.035, 0.085, hd, 1, 0.5, 0.6);
  for (const s of [-1, 1]) ball(0.03, f, s * 0.05, 0.02, 0.07, inner);
  g.userData.head = hd; shadowAll(g); return g;
}

// ---------------------------------------------------------------- the top set: a palace terrace at golden hour
function marbleTex() { return ctex(1024, 1024, (c, w, h) => { c.fillStyle = '#efe6d8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e9dfcf' : '#f4ede2'; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } c.strokeStyle = 'rgba(150,120,90,0.25)'; for (let k = 0; k < 40; k++) { c.lineWidth = 0.6 + 2 * hash(k); c.beginPath(); let x = w * hash(k * 3), y = h * hash(k * 5); c.moveTo(x, y); for (let s = 0; s < 14; s++) { x += 40 * (hash(k * 7 + s) - 0.3); y += 40 * (hash(k * 11 + s) - 0.5); c.lineTo(x, y); } c.stroke(); } c.strokeStyle = 'rgba(190,160,110,0.6)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); } }, [6, 6]); }
function tuftTex() { return ctex(512, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a2526'); g.addColorStop(1, '#151213'); c.fillStyle = g; c.fillRect(0, 0, w, h); const n = 5; for (let i = 0; i <= n; i++) for (let j = 0; j <= n * 1.4; j++) { const x = (i + (j % 2) * 0.5) * w / n, y = j * h / (n * 1.4); const r = c.createRadialGradient(x, y - 10, 0, x, y, 50); r.addColorStop(0, 'rgba(120,110,110,0.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(x - 50, y - 50, 100, 100); c.fillStyle = '#0a0808'; c.beginPath(); c.arc(x, y, 5, 0, PI * 2); c.fill(); c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x - 1, y - 1, 2.5, 0, PI * 2); c.fill(); } }); }
export function throne() {
  const g = new THREE.Group(), m = new THREE.Group(); m.scale.setScalar(S); g.add(m);
  const leather = std('#ffffff', { map: tuftTex(), roughness: 0.42 }), gold = std('#c99a3c', { metalness: 0.85, roughness: 0.32 }), wood = std('#3a2414', { roughness: 0.5 });
  rbox(0.86, 0.2, 0.72, 0.08, leather, 0, 0.3, 0, m);                  // seat cushion (top at 0.4)
  rbox(0.9, 0.22, 0.76, 0.03, wood, 0, 0.13, 0, m);
  const back = rbox(0.86, 1.15, 0.16, 0.08, leather, 0, 1.0, -0.34, m); back.rotation.x = -0.08;
  for (const s of [-1, 1]) { rbox(0.14, 0.34, 0.66, 0.06, leather, s * 0.5, 0.55, -0.02, m); cyl(0.07, 0.07, 0.7, gold, s * 0.5, 0.74, -0.02, m).rotation.x = PI / 2; ball(0.09, gold, s * 0.5, 0.74, 0.34, m); }
  const crest = new THREE.Shape(); crest.moveTo(-0.5, 0); crest.quadraticCurveTo(-0.5, 0.3, -0.25, 0.32); crest.quadraticCurveTo(0, 0.5, 0.25, 0.32); crest.quadraticCurveTo(0.5, 0.3, 0.5, 0); crest.lineTo(-0.5, 0);
  const cr = mesh(new THREE.ExtrudeGeometry(crest, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), gold, 0, 1.52, -0.43, m); cr.rotation.x = -0.08;
  ball(0.07, gold, 0, 1.98, -0.42, m); for (const s of [-1, 1]) { cyl(0.05, 0.05, 1.5, gold, s * 0.46, 0.82, -0.36, m, 16); ball(0.075, gold, s * 0.46, 1.6, -0.38, m); }
  for (const [x, z] of [[-0.4, 0.32], [0.4, 0.32], [-0.4, -0.32], [0.4, -0.32]]) { cyl(0.05, 0.035, 0.1, gold, x, 0.03, z, m, 12); }
  shadowAll(g); g.userData.seatY = 0.4; return g;
}
function cash(par, x, z, n, seed) { const bill = std('#ffffff', { map: ctex(256, 128, (c, w, h) => { c.fillStyle = '#8fbf7a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3d6b34'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#3d6b34'; c.font = 'bold 70px serif'; c.textAlign = 'center'; c.fillText('$100', w / 2, h / 2 + 24); }), roughness: 0.7 }), band = std('#e8d9a8');
  for (let i = 0; i < n; i++) { const k = Math.floor(i / 4), j = i % 4, b = box(0.16, 0.07, 0.07, [bill, bill, bill, bill, bill, bill], x + (j % 2) * 0.17, 0.035 + k * 0.072, z + Math.floor(j / 2) * 0.075, par); b.rotation.y = 0.04 * (hash(i + seed) - 0.5); box(0.02, 0.072, 0.072, band, 0, 0, 0, b); } }
function goldBars(par, x, z) { const gm = std('#f2c14a', { metalness: 1, roughness: 0.22 }); for (let i = 0; i < 6; i++) { const r = i < 3 ? 0 : 1, c = i < 3 ? i : i - 3 + 0.5; const b = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.05, 4), gm, x + c * 0.11, 0.025 + r * 0.05, z, par); b.rotation.y = PI / 4; b.scale.set(1.6, 1, 0.7); } }
export function palace() {
  const g = new THREE.Group(), m = new THREE.Group(); m.scale.setScalar(S); g.add(m);
  const floor = mesh(new THREE.PlaneGeometry(30, 30), std('#ffffff', { map: marbleTex(), roughness: 0.22, metalness: 0.05 }), 0, 0, 0, m); floor.rotation.x = -PI / 2;
  const carpet = mesh(new THREE.PlaneGeometry(1.5, 9), std('#9a1420', { roughness: 0.9 }), 0, 0.006, 2.5, m); carpet.rotation.x = -PI / 2;
  for (const s of [-1, 1]) { const tr = mesh(new THREE.PlaneGeometry(0.08, 9), std('#d4a54a', { metalness: 0.6, roughness: 0.4 }), s * 0.7, 0.008, 2.5, m); tr.rotation.x = -PI / 2; }
  // dais: two steps, the throne on top
  const step = std('#ffffff', { map: marbleTex(), roughness: 0.25 }), goldM = std('#c99a3c', { metalness: 0.85, roughness: 0.3 });
  rbox(3.2, 0.1, 1.9, 0.02, step, 0, 0.05, -0.55, m); rbox(2.6, 0.1, 1.5, 0.02, step, 0, 0.15, -0.65, m);
  box(3.22, 0.02, 0.02, goldM, 0, 0.1, 0.4, m); box(2.62, 0.02, 0.02, goldM, 0, 0.2, 0.1, m);
  // columns + arches behind, a balustrade, palms, the cash
  const col = std('#f3ebde', { roughness: 0.35 });
  for (const x of [-2.6, -1.3, 1.3, 2.6]) { cyl(0.2, 0.22, 3.6, col, x, 1.9, -2.6, m, 28); cyl(0.3, 0.3, 0.15, goldM, x, 0.08, -2.6, m); cyl(0.3, 0.26, 0.15, goldM, x, 3.72, -2.6, m); for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; box(0.03, 3.3, 0.03, std('#e5dccd'), x + Math.cos(a) * 0.205, 1.9, -2.6 + Math.sin(a) * 0.205, m); } }
  box(7, 0.4, 0.5, col, 0, 3.98, -2.6, m); box(7, 0.06, 0.52, goldM, 0, 3.76, -2.6, m);
  for (let i = -16; i <= 16; i++) { const x = i * 0.22; if (Math.abs(x) < 0.2) continue; const b = cyl(0.05, 0.07, 0.62, col, x, 0.31, -3.2, m, 12); b.scale.set(1, 1, 1); ball(0.06, col, x, 0.42, -3.2, m, 1, 1.4, 1); }
  box(7.2, 0.08, 0.2, col, 0, 0.66, -3.2, m);
  for (const [x, z] of [[-2.0, -1.6], [2.0, -1.6]]) { cyl(0.28, 0.2, 0.5, goldM, x, 0.25, z, m); const lf = std('#3c8a3a', { roughness: 0.6, side: THREE.DoubleSide }); cyl(0.04, 0.05, 1.4, std('#7a5a36'), x, 1.1, z, m, 8); for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2, l = mesh(new THREE.PlaneGeometry(0.22, 0.9), lf, x + Math.cos(a) * 0.35, 1.7, z + Math.sin(a) * 0.35, m); l.rotation.set(0, -a + PI / 2, 0); l.rotation.order = 'YXZ'; l.rotateX(1.0); } }
  cash(m, -1.25, -0.6, 24, 1); goldBars(m, 0.9, -0.3); cash(m, 1.0, -0.95, 16, 5);
  shadowAll(g); g.userData.daisY = 0.2; return g;
}

// ---------------------------------------------------------------- the bottom set: a runner track in the sky
// the track runs along +z from z=0; width 3 m. Water wash z 0-6, white 6-10, the block + mud pit 10-14, white with spray pickups 14-20,
// a ramp up 20-23 (to y 0.6), the round platform centred at z 26.5 (radius 3)
export const TRACK = { W: 3, water: [0, 6], mud: [10.5, 14], block: 11.2, sprays: 16.5, ramp: [20, 23], rampH: 0.6, plat: { z: 26.6, r: 3.1 } };
export function trackY(z) { return z < TRACK.ramp[0] ? 0 : z < TRACK.ramp[1] ? TRACK.rampH * (z - TRACK.ramp[0]) / (TRACK.ramp[1] - TRACK.ramp[0]) : TRACK.rampH; }
function waterTex() { return ctex(512, 512, (c, w, h) => { c.fillStyle = '#3fa8ff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(255,255,255,${0.15 + 0.35 * hash(i)})`; c.lineWidth = 2 + 4 * hash(i * 2); c.beginPath(); const x = w * hash(i * 3), y = h * hash(i * 5), L = 20 + 60 * hash(i * 7); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 8, x + L, y); c.stroke(); } }, [2, 4]); }
export function runnerSet() {
  const g = new THREE.Group(), m = new THREE.Group(); m.scale.setScalar(S); g.add(m);
  const white = std('#f7f7f9', { roughness: 0.4 }), red = std('#ff3b4a', { roughness: 0.45 }), W = TRACK.W;
  const seg = (z0, z1, y0 = 0, y1 = 0) => { const L = z1 - z0, s = rbox(W, 0.3, L, 0.04, white, 0, (y0 + y1) / 2 - 0.15, (z0 + z1) / 2, m); s.rotation.x = -Math.atan2(y1 - y0, L); s.scale.z = Math.hypot(L, y1 - y0) / L; for (const sd of [-1, 1]) { const r = box(0.22, 0.34, Math.hypot(L, y1 - y0), red, sd * (W / 2 + 0.11), (y0 + y1) / 2 - 0.1, (z0 + z1) / 2, m); r.rotation.x = s.rotation.x; } return s; };
  seg(-6, TRACK.water[0]); seg(TRACK.water[1], TRACK.mud[0]); seg(TRACK.mud[1], TRACK.ramp[0]); seg(TRACK.ramp[0], TRACK.ramp[1], 0, TRACK.rampH); seg(TRACK.ramp[1], TRACK.plat.z - 2.4, TRACK.rampH, TRACK.rampH);
  // the water wash: a blue basin, glassy water with moving ripples
  const [w0, w1] = TRACK.water, basin = std('#2a6fe0', { roughness: 0.3 });
  box(W, 0.1, w1 - w0, std('#1c5fd0'), 0, -0.45, (w0 + w1) / 2, m); for (const sd of [-1, 1]) { const s = box(0.3, 0.6, w1 - w0, basin, sd * (W / 2 + 0.05), -0.15, (w0 + w1) / 2, m); s.rotation.z = sd * -0.25; }
  const wt = waterTex(); const water = mesh(new THREE.PlaneGeometry(W + 0.1, w1 - w0), new THREE.MeshPhysicalMaterial({ color: '#5cc0ff', map: wt, roughness: 0.08, transmission: 0.35, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.05 }), 0, -0.1, (w0 + w1) / 2, m); water.rotation.x = -PI / 2; water.userData.noShadow = true; water.castShadow = false;
  // the mud pit: a sunken basin of lumpy mud, the black block in front of it
  const [m0, m1] = TRACK.mud; box(W, 0.1, m1 - m0, std('#3a2412'), 0, -0.4, (m0 + m1) / 2, m);
  const mudTop = mesh(new THREE.PlaneGeometry(W, m1 - m0, 60, 70), std('#6b4424', { map: MUDTEX, roughness: 0.85 }), 0, -0.08, (m0 + m1) / 2, m); mudTop.rotation.x = -PI / 2;
  { const p = mudTop.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.05 * Math.sin(x * 5 + y * 3) * Math.cos(y * 4 - x * 2) + 0.03 * Math.sin(x * 13 + y * 11)); } mudTop.geometry.computeVertexNormals(); }
  for (const sd of [-1, 1]) box(0.22, 0.34, m1 - m0, red, sd * (W / 2 + 0.11), -0.1, (m0 + m1) / 2, m);
  const block = rbox(1.3, 0.55, 0.55, 0.06, std('#1c1d22', { roughness: 0.35, metalness: 0.2 }), -0.35, 0.27, TRACK.block, m);
  // spray-bottle pickups (cleaning spray: what washes the mud off in the game)
  const sprays = [];
  for (const [x, z] of [[-0.8, TRACK.sprays], [0.7, TRACK.sprays + 0.6], [0.0, TRACK.sprays + 1.6], [-0.6, TRACK.sprays + 2.4]]) { const s = new THREE.Group(); s.position.set(x, 0, z); m.add(s); const bm = std(x > 0 ? '#2f7bff' : '#f5c33b', { roughness: 0.3 }); rbox(0.14, 0.26, 0.08, 0.03, bm, 0, 0.13, 0, s); box(0.06, 0.06, 0.06, std('#fafafa'), 0, 0.29, 0, s); box(0.03, 0.02, 0.07, std('#fafafa'), 0, 0.31, 0.05, s); box(0.12, 0.1, 0.002, std('#ffffff'), 0, 0.14, 0.041, s); sprays.push(s); }
  // the platform: white disc, red rim, a dinner table for two
  const P = TRACK.plat; const plat = cyl(P.r, P.r, 0.3, white, 0, TRACK.rampH - 0.15, P.z, m, 64); void plat;
  mesh(new THREE.TorusGeometry(P.r, 0.1, 10, 80), red, 0, TRACK.rampH, P.z, m).rotation.x = PI / 2;
  const tg = new THREE.Group(); tg.position.set(0.4, TRACK.rampH, P.z + 0.6); m.add(tg);
  const cloth = std('#4fb6ff', { roughness: 0.8, side: THREE.DoubleSide }); cyl(0.5, 0.62, 0.74, cloth, 0, 0.37, 0, tg, 40); cyl(0.5, 0.5, 0.02, std('#e6f4ff'), 0, 0.75, 0, tg, 40);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.5, thickness: 0.01 }), wine = std('#8a0a1c', { roughness: 0.2 });
  for (const s of [-1, 1]) { const gl = new THREE.Group(); gl.position.set(s * 0.12, 0.76, -0.1); tg.add(gl); cyl(0.035, 0.035, 0.005, glass, 0, 0.003, 0, gl, 16); cyl(0.004, 0.004, 0.1, glass, 0, 0.05, 0, gl, 8); cyl(0.04, 0.02, 0.08, glass, 0, 0.14, 0, gl, 20); cyl(0.034, 0.018, 0.04, wine, 0, 0.125, 0, gl, 20); }
  { const cake = new THREE.Group(); cake.position.set(-0.05, 0.76, 0.16); tg.add(cake); cyl(0.12, 0.12, 0.012, std('#ffffff'), 0, 0.006, 0, cake, 24); const sl = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 24, 1, false, 0, PI * 0.7), std('#f2d38a'), 0, 0.05, 0, cake); void sl; mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.015, 24, 1, false, 0, PI * 0.7), std('#ffffff'), 0, 0.095, 0, cake); ball(0.018, std('#e0182a'), 0.03, 0.11, 0.03, cake); }
  const chairs = [];
  for (const [x, z, ry] of [[-0.85, 0.0, PI / 2]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; tg.add(c); const wd = std('#8a5a2e', { roughness: 0.5 }); box(0.46, 0.05, 0.44, wd, 0, 0.46, 0, c); for (const [a, b] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) box(0.04, 0.46, 0.04, wd, a, 0.23, b, c); box(0.46, 0.5, 0.04, wd, 0, 0.74, -0.2, c); chairs.push(c); }
  // clouds under and round the track
  const cm = std('#ffffff', { roughness: 1 });
  for (let i = 0; i < 26; i++) { const c = new THREE.Group(); const side = i % 2 ? 1 : -1; c.position.set(side * (5 + 9 * hash(i * 3)), -2.5 - 3 * hash(i * 5), -6 + 40 * hash(i * 7)); m.add(c); for (let k = 0; k < 7; k++) ball(0.8 + 0.7 * hash(i * 11 + k), cm, (hash(i + k * 3) - 0.5) * 2.6, 0.3 * hash(k * 5 + i), (hash(i * 2 + k) - 0.5) * 1.8, c, 1, 0.6, 1); }
  shadowAll(g); water.castShadow = false;
  g.userData = { water, wt, block, sprays, table: tg, chairs };
  return g;
}

// a burst of mud lumps / water drops: n instanced balls, set(t0, origin, k) is a pure function of time
export function splash(n, color, o = {}) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std(color, { roughness: o.rough ?? 0.6, transparent: !!o.opacity, opacity: o.opacity ?? 1, ...(o.map ? { map: o.map } : {}) }), n);
  im.castShadow = true; im.frustumCulled = false; const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  im.burst = (t, t0, at, { up = 3, spread = 2, size = 0.05, life = 0.9, dir = new THREE.Vector3(0, 0, 0), g = 9.8 } = {}) => {
    const dt = t - t0; for (let i = 0; i < n; i++) {
      if (dt < 0 || dt > life * (0.7 + 0.6 * hash(i))) { im.setMatrixAt(i, Z); continue; }
      const a = hash(i * 1.3) * PI * 2, r = spread * (0.3 + 0.7 * hash(i * 2.7)), vu = up * (0.5 + 0.8 * hash(i * 4.1));
      const x = at.x + (Math.cos(a) * r + dir.x) * dt, z = at.z + (Math.sin(a) * r + dir.z) * dt, y = Math.max(at.y - 0.2, at.y + vu * dt - 0.5 * g * dt * dt);
      const s = size * (0.4 + hash(i * 6.1)) * S; M4.compose(new THREE.Vector3(x * S, y * S, z * S), q, new THREE.Vector3(s, s * 0.8, s)); im.setMatrixAt(i, M4);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  im.clear = () => { for (let i = 0; i < n; i++) im.setMatrixAt(i, Z); im.instanceMatrix.needsUpdate = true; };
  return im;
}
