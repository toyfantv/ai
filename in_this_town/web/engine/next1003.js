// ep1003 kit: brick-built Roblox-style creatures (as in the original Short's pet game), studded materials, chat bubbles,
// the like counter. All code-built (no downloaded models). Units: the blocky cast's studs (a body ~5 tall).
// Every creature: { g, head?, update(t, talk) } where talk 0..1 is how open its mouth / how hard it is speaking now.
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from './core.js';

const PI = Math.PI;
// ---- studded materials: a world-space stud grid (and optional checker) drawn into the base colour ----
const MC = new Map();
export function stud(color, o = {}) {
  const key = JSON.stringify([color, o]);
  if (MC.has(key)) return MC.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0, emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 0, map: o.map || null, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  const size = o.size ?? 0.5, chk = o.check ?? 0, c2 = new THREE.Color(o.color2 || color), depth = o.depth ?? 0.16;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uStud = { value: size }; sh.uniforms.uChk = { value: chk }; sh.uniforms.uC2 = { value: c2 }; sh.uniforms.uDepth = { value: depth };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uStud; uniform float uChk; uniform vec3 uC2; uniform float uDepth;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(vWN); vec2 uv = an.y > 0.6 ? vWP.xz : (an.x > an.z ? vWP.zy : vWP.xy);
        if (uChk > 0.0) { float c = mod(floor(uv.x / uChk) + floor(uv.y / uChk), 2.0); diffuseColor.rgb = mix(diffuseColor.rgb, uC2, c); }
        vec2 f = fract(uv / uStud) - 0.5; float r = length(f);
        float ring = smoothstep(0.27, 0.31, r) * (1.0 - smoothstep(0.33, 0.39, r));
        float lit = (1.0 - smoothstep(0.18, 0.27, r)) * step(0.6, vWN.y);
        diffuseColor.rgb *= 1.0 - uDepth * ring; diffuseColor.rgb *= 1.0 + 0.06 * lit; }`);
  };
  m.customProgramCacheKey = () => key;
  MC.set(key, m); return m;
}
export const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
export function box(w, h, d, m, x, y, z, p, rx = 0, ry = 0, rz = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); b.castShadow = b.receiveShadow = true; if (p) p.add(b); return b;
}
export function cyl(r0, r1, h, m, x, y, z, p, seg = 16) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (p) p.add(b); return b; }
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const eyeM = () => flat('#111115', { roughness: 0.25 });

// ---- 1. chicken (white, red comb, ~3 tall) ----
export function chicken() {
  const g = new THREE.Group(), W = stud('#f7f5ef'), red = stud('#d8262a'), yel = stud('#f2b21c'), org = flat('#e88a1a');
  const body = grp(g, 0, 1.25, 0);
  box(1.5, 1.2, 1.9, W, 0, 0.35, -0.1, body); box(1.1, 0.9, 0.6, W, 0, 0.75, -1.15, body, -0.5);   // body, tail
  const wing = [-1, 1].map((s) => { const w = grp(body, s * 0.78, 0.6, 0); box(0.16, 0.8, 1.3, W, s * 0.06, -0.3, 0, w); return w; });
  const head = grp(body, 0, 1.05, 0.75);
  box(0.9, 1.0, 0.9, W, 0, 0.35, 0, head); box(0.24, 0.42, 0.6, red, 0, 1.0, -0.05, head); box(0.24, 0.3, 0.3, red, 0, 0.95, 0.3, head);
  const beak = box(0.5, 0.22, 0.4, yel, 0, 0.32, 0.62, head); const jaw = box(0.42, 0.14, 0.34, yel, 0, 0.17, 0.58, head);
  box(0.2, 0.36, 0.14, red, 0, -0.02, 0.5, head);
  for (const s of [-1, 1]) box(0.08, 0.2, 0.14, eyeM(), s * 0.455, 0.5, 0.2, head);
  for (const s of [-1, 1]) { box(0.14, 0.85, 0.14, org, s * 0.35, 0.45, 0, g); box(0.5, 0.08, 0.55, org, s * 0.35, 0.04, 0.12, g); }
  return { g, head, h: 3.2, update(t, talk) {
    body.position.y = 1.25 + 0.05 * Math.sin(t * 5); head.rotation.x = -0.1 * Math.sin(t * 2.3) - 0.25 * talk * (0.5 + 0.5 * Math.sin(t * 22));
    jaw.position.y = 0.17 - 0.12 * talk * (0.5 + 0.5 * Math.sin(t * 24));
    wing.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.1 + 0.8 * talk * (0.5 + 0.5 * Math.sin(t * 26))); });
  } };
}
// ---- 2. goose (white, long neck, orange beak, ~4.6 tall) ----
export function goose() {
  const g = new THREE.Group(), W = stud('#f8f7f2'), org = stud('#f08a1c'), blk = flat('#18181c');
  const body = grp(g, 0, 1.4, 0);
  box(1.6, 1.2, 2.4, W, 0, 0.3, -0.2, body); box(1.0, 0.8, 0.8, W, 0, 0.6, -1.55, body, -0.6);
  const wing = [-1, 1].map((s) => { const w = grp(body, s * 0.84, 0.55, -0.1); box(0.16, 0.9, 1.8, W, 0, -0.2, 0, w); return w; });
  const neck = grp(body, 0, 0.75, 0.8);
  const n1 = grp(neck, 0, 0, 0); box(0.55, 1.0, 0.55, W, 0, 0.45, 0, n1); n1.rotation.x = 0.35;
  const n2 = grp(n1, 0, 0.95, 0); box(0.5, 1.0, 0.5, W, 0, 0.45, 0, n2); n2.rotation.x = -0.35;
  const head = grp(n2, 0, 1.0, 0); box(0.7, 0.62, 0.9, W, 0, 0.15, 0.15, head);
  const beak = box(0.36, 0.2, 0.62, org, 0, 0.14, 0.85, head); const jaw = box(0.3, 0.12, 0.5, org, 0, 0.0, 0.78, head);
  box(0.42, 0.2, 0.2, blk, 0, 0.18, 0.56, head); for (const s of [-1, 1]) box(0.08, 0.16, 0.14, eyeM(), s * 0.355, 0.3, 0.3, head);
  for (const s of [-1, 1]) { box(0.16, 0.95, 0.16, blk, s * 0.4, 0.5, 0, g); box(0.55, 0.08, 0.6, blk, s * 0.4, 0.04, 0.15, g); }
  return { g, head, h: 4.7, update(t, talk) {
    body.position.y = 1.4 + 0.04 * Math.sin(t * 3.4); n1.rotation.x = 0.35 + 0.08 * Math.sin(t * 1.7) + 0.2 * talk * Math.sin(t * 15);
    jaw.position.y = -0.1 * talk * (0.5 + 0.5 * Math.sin(t * 22)); jaw.rotation.x = 0.3 * talk * (0.5 + 0.5 * Math.sin(t * 22));
    wing.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.05 + 0.5 * talk * (0.5 + 0.5 * Math.sin(t * 18))); });
  } };
}
// ---- 3. scorpion (sand-bone, segmented tail, a skull face, ~6.5 tall with the tail up) ----
export function scorpion() {
  const g = new THREE.Group(), B = stud('#e3c69a', { size: 0.35 }), D = stud('#c9a473', { size: 0.35 }), dark = flat('#2a1d12');
  const body = grp(g, 0, 1.0, 0);
  box(2.4, 0.9, 3.0, B, 0, 0, 0, body); box(2.0, 0.7, 1.4, D, 0, 0.05, -1.9, body);
  const head = grp(body, 0, 0.15, 1.6); box(2.0, 1.1, 1.0, B, 0, 0, 0.3, head);
  for (const s of [-1, 1]) box(0.5, 0.42, 0.1, dark, s * 0.45, 0.12, 0.81, head);
  const jaw = box(1.0, 0.18, 0.1, dark, 0, -0.28, 0.81, head);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {   // legs: bones out and down
    const l = grp(body, s * 1.1, -0.1, 0.9 - i * 0.75); l.rotation.z = s * 0.5; box(1.6, 0.22, 0.22, B, s * 0.8, 0, 0, l);
    const f = grp(l, s * 1.55, 0, 0); f.rotation.z = s * -1.3; box(1.35, 0.2, 0.2, D, s * 0.62, 0, 0, f);
  }
  const claws = [-1, 1].map((s) => { const a = grp(body, s * 1.0, 0.2, 1.6); a.rotation.y = s * -0.45; box(0.4, 0.4, 1.7, B, 0, 0, 0.8, a);
    const p = grp(a, 0, 0, 1.7); box(0.7, 0.55, 1.0, D, 0, 0, 0.45, p); const fin = grp(p, s * 0.2, 0, 0.9); box(0.22, 0.3, 0.9, B, 0, 0, 0.4, fin); return { a, fin }; });
  const tail = []; let parent = grp(body, 0, 0.2, -2.5); tail.push(parent);
  for (let i = 0; i < 6; i++) { const sz = 0.75 - i * 0.07; box(sz, sz, 1.0, i % 2 ? D : B, 0, 0, -0.45, parent); const nx = grp(parent, 0, 0, -0.95); tail.push(nx); parent = nx; }
  box(0.36, 0.36, 0.9, flat('#3a2a18'), 0, -0.25, -0.2, parent, 0.9);
  return { g, head, h: 5.5, update(t, talk) {
    tail.forEach((s, i) => { if (i) s.rotation.x = 0.55 + 0.06 * Math.sin(t * 2.4 + i * 0.6) + 0.1 * talk * Math.sin(t * 14); }); tail[0].rotation.x = 0.5;
    jaw.position.y = -0.28 - 0.14 * talk * (0.5 + 0.5 * Math.sin(t * 20)); head.rotation.x = -0.12 * talk * Math.sin(t * 9);
    claws.forEach((c, i) => { c.fin.rotation.y = (i ? -1 : 1) * (0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * (talk > 0.1 ? 16 : 3) + i))); c.a.rotation.x = -0.1 * Math.sin(t * 2 + i); });
  } };
}
// stripes for the tiger: a canvas texture used as a map (per face)
const stripeTex = (base, stripe, n = 5, seed = 1) => canvasTex(128, 128, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = stripe;
  for (let i = 0; i < n; i++) { const y = (i + 0.3) * h / n + (R(seed + i) - 0.5) * 8, wd = 7 + R(seed + i * 2) * 6; x.fillRect(0, y, w * (0.55 + R(seed + i * 3) * 0.45), wd); } });
function quad(g, o) {   // a blocky quadruped: { body:[w,h,d], legH, col, mat, headMat, head:[w,h,d] } -> parts
  const body = grp(g, 0, o.legH + o.body[1] / 2, 0); box(...o.body, o.mat, 0, 0, 0, body);
  const legs = []; for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = grp(body, sx * (o.body[0] / 2 - 0.45), -o.body[1] / 2 + 0.1, sz * (o.body[2] / 2 - 0.6)); box(0.85, o.legH + 0.1, 0.85, o.legMat || o.mat, 0, -o.legH / 2, 0, l); box(0.95, 0.35, 1.05, o.pawMat || o.legMat || o.mat, 0, -o.legH + 0.04, 0.1, l); legs.push(l); }
  const neck = grp(body, 0, o.body[1] * 0.25, o.body[2] / 2 - 0.2); const head = grp(neck, 0, 0.3, 0.5);
  return { body, legs, neck, head };
}
// ---- 4. tiger (orange, black stripes, white muzzle, ~4.6 tall) ----
export function tiger() {
  const g = new THREE.Group(), sm = new THREE.MeshStandardMaterial({ map: stripeTex('#f28a1e', '#15120e', 5, 3), roughness: 0.65 });
  const sm2 = new THREE.MeshStandardMaterial({ map: stripeTex('#f28a1e', '#15120e', 3, 9), roughness: 0.65 }), wh = stud('#f6f1e6'), blk = flat('#141210'), pink = flat('#e07a8a');
  const q = quad(g, { body: [2.4, 2.0, 4.6], legH: 1.7, mat: sm, legMat: sm2, pawMat: wh });
  const hd = q.head; box(2.1, 1.9, 1.7, sm2, 0, 0.6, 0.3, hd); box(1.3, 0.7, 0.6, wh, 0, 0.12, 1.35, hd); box(0.45, 0.28, 0.22, pink, 0, 0.5, 1.68, hd);
  const jaw = box(1.1, 0.35, 0.8, wh, 0, -0.35, 1.1, hd); for (const s of [-1, 1]) { box(0.36, 0.32, 0.1, blk, s * 0.5, 1.05, 1.16, hd); box(0.5, 0.5, 0.3, sm2, s * 0.75, 1.65, 0.1, hd); box(0.3, 0.3, 0.32, wh, s * 0.75, 1.6, 0.14, hd); box(0.5, 0.5, 0.5, wh, s * 0.95, 0.2, 0.9, hd); }
  const tail = grp(q.body, 0, 0.6, -2.3); box(0.4, 0.4, 2.6, sm2, 0, 0, -1.2, tail); tail.rotation.x = -0.9;
  return { g, head: hd, h: 6.2, update(t, talk) {
    q.body.position.y = 1.7 + 1.0 + 0.04 * Math.sin(t * 2.5); tail.rotation.y = 0.35 * Math.sin(t * 2.1); tail.rotation.x = -0.9 + 0.15 * Math.sin(t * 1.6);
    jaw.position.y = -0.35 - 0.25 * talk * (0.5 + 0.5 * Math.sin(t * 20)); hd.rotation.x = -0.15 * talk * (0.5 + 0.5 * Math.sin(t * 10)) + 0.05 * Math.sin(t * 1.3);
  } };
}
// ---- 5. yeti (white fur blocks, black ram horns, ice crystals glowing cyan, ~10 tall) ----
export function yeti() {
  const g = new THREE.Group(), W = stud('#f4f7fb'), W2 = stud('#dfe8f2'), blk = flat('#16181e'), ice = flat('#bff6ff', { emissive: '#6fe6ff', emissiveIntensity: 1.6, transparent: true, opacity: 0.9 }), cl = flat('#2b2f3a');
  const hips = grp(g, 0, 3.0, 0);
  const legs = [-1, 1].map((s) => { const l = grp(hips, s * 1.1, 0, 0); box(1.5, 3.0, 1.6, W, 0, -1.45, 0, l); box(1.7, 0.5, 2.1, W2, 0, -2.8, 0.2, l); return l; });
  const torso = grp(hips, 0, 0, 0); box(4.2, 3.4, 2.6, W, 0, 1.8, 0, torso); box(3.6, 1.0, 2.0, W2, 0, 0.2, 0.2, torso);
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, b = box(0.5, 0.9 + R(i) * 0.7, 0.5, ice, s * (1.3 + R(i + 3) * 0.9), 3.6 + R(i + 5) * 0.4, -0.6 + R(i + 7) * 0.9, torso, (R(i + 2) - 0.5) * 0.6, 0, s * (-0.3 - R(i + 4) * 0.4)); b.castShadow = false; }
  const arms = [-1, 1].map((s) => { const a = grp(torso, s * 2.45, 3.0, 0); box(1.4, 3.8, 1.5, W, 0, -1.8, 0, a); for (let k = 0; k < 3; k++) box(0.22, 0.6, 0.22, cl, (k - 1) * 0.4, -3.95, 0.5, a, 0.4); return a; });
  const head = grp(torso, 0, 3.6, 0.5); box(2.2, 2.0, 1.9, W, 0, 0.7, 0, head); box(1.7, 1.3, 0.2, blk, 0, 0.55, 0.92, head);
  for (const s of [-1, 1]) { box(0.35, 0.18, 0.1, flat('#8ff4ff', { emissive: '#8ff4ff', emissiveIntensity: 2.2 }), s * 0.42, 0.85, 1.03, head);
    const h = grp(head, s * 1.1, 1.5, -0.2); box(0.55, 0.55, 1.4, blk, s * 0.2, 0.2, -0.3, h, 0, s * 0.3); box(0.5, 1.2, 0.5, blk, s * 0.5, -0.35, -0.9, h); box(0.45, 0.45, 0.8, blk, s * 0.5, -0.95, -0.5, h); }
  const jaw = box(1.0, 0.25, 0.1, flat('#5a1e24'), 0, 0.2, 1.04, head);
  return { g, head, h: 11, update(t, talk) {
    hips.position.y = 3.0 + 0.06 * Math.sin(t * 2.0); torso.rotation.x = 0.04 * Math.sin(t * 2.0) + 0.25 * talk;
    arms.forEach((a, i) => { a.rotation.x = -0.15 + 0.1 * Math.sin(t * 2 + i) - 0.6 * talk; a.rotation.z = (i ? 1 : -1) * (0.12 + 0.25 * talk); });
    jaw.scale.y = 1 + 2.5 * talk * (0.5 + 0.5 * Math.sin(t * 18)); head.rotation.x = 0.35 * talk + 0.04 * Math.sin(t * 1.4);
  } };
}
// ---- 6. hydra (three dark heads with flame crests, red eyes, lava seams, ~12 tall) ----
export function hydra() {
  const g = new THREE.Group(), K = stud('#30343f', { rough: 0.45 }), K2 = stud('#8a90a0', { rough: 0.5 }), lava = flat('#ff5a14', { emissive: '#ff4a10', emissiveIntensity: 2.4 }), eye = flat('#ff2a2a', { emissive: '#ff1a1a', emissiveIntensity: 3 }), tooth = flat('#f2efe6');
  const q = quad(g, { body: [5.0, 3.6, 6.5], legH: 2.6, mat: K, legMat: K2 });
  for (let i = 0; i < 5; i++) box(0.18, 0.18, 6.0, lava, -2.0 + i, 1.85, 0, q.body);
  const heads = [-1, 0, 1].map((s) => {
    const n = grp(q.body, s * 1.7, 1.4, 2.8); n.rotation.set(-0.5, s * 0.25, s * -0.12); box(1.3, 3.4, 1.3, K2, 0, 1.6, 0, n);
    const h = grp(n, 0, 3.4, 0.2); h.rotation.x = 0.5; box(1.8, 1.4, 2.4, K, 0, 0.2, 0.6, h);
    const jaw = grp(h, 0, -0.4, -0.2); box(1.5, 0.45, 2.2, K2, 0, -0.1, 1.0, jaw); for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) box(0.16, 0.3, 0.16, tooth, sd * 0.55, 0.22, 0.6 + k * 0.55, jaw);
    for (const sd of [-1, 1]) box(0.32, 0.22, 0.1, eye, sd * 0.55, 0.55, 1.81, h);
    const crest = []; for (let k = 0; k < 5; k++) for (const sd of [-0.45, 0, 0.45]) { const c = box(0.34, 1.1 + (sd ? 0 : 0.5), 0.34, lava, sd, 1.15, -0.5 + k * 0.42, h, -0.5, 0, sd * 0.6); c.castShadow = false; crest.push(c); }
    return { n, h, jaw };
  });
  const tail = grp(q.body, 0, 0.3, -3.2); box(1.6, 1.4, 4.0, K, 0, 0, -1.8, tail); box(0.2, 0.2, 3.6, lava, 0, 0.75, -1.8, tail); tail.rotation.x = 0.35;
  return { g, heads, head: heads[1].h, h: 13, update(t, talk) {
    q.body.position.y = 2.6 + 1.8 + 0.06 * Math.sin(t * 1.8);
    heads.forEach((x, i) => { x.n.rotation.x = -0.5 + 0.08 * Math.sin(t * 1.9 + i * 1.7) - 0.15 * talk; x.n.rotation.y = (i - 1) * 0.25 + 0.06 * Math.sin(t * 1.3 + i); x.jaw.rotation.x = 0.1 + 0.6 * talk * (0.5 + 0.5 * Math.sin(t * 17 + i)); });
    tail.rotation.y = 0.3 * Math.sin(t * 1.5);
  } };
}
// ---- 7. T-rex (green voxels, a big red mouth with white teeth, ~10 tall) ----
export function trex() {
  const g = new THREE.Group(), G = stud('#4f9a3c'), G2 = stud('#6fbf52'), lt = stud('#c9d9a4'), red = flat('#d8202a'), tooth = flat('#ffffff'), blk = flat('#101010');
  const hips = grp(g, 0, 4.0, 0);
  const legs = [-1, 1].map((s) => { const l = grp(hips, s * 1.3, 0, 0); box(1.4, 2.6, 2.0, G, 0, -0.9, 0, l); box(1.0, 2.0, 1.0, G2, 0, -2.9, -0.3, l); box(1.5, 0.45, 2.2, G, 0, -3.8, 0.3, l); return l; });
  const torso = grp(hips, 0, 0.4, 0); torso.rotation.x = -0.45; box(3.4, 3.2, 4.4, G, 0, 1.2, 0.6, torso); box(2.6, 2.2, 0.4, lt, 0, 1.0, 2.82, torso);
  for (let i = 0; i < 6; i++) box(0.4, 0.5, 0.4, G2, 0, 2.95, -1.2 + i * 0.7, torso);
  for (const s of [-1, 1]) { const a = grp(torso, s * 1.6, 1.4, 2.4); box(0.45, 1.1, 0.45, G2, 0, -0.5, 0.2, a, 0.6); }
  const tail = grp(torso, 0, 1.0, -1.6); box(2.2, 2.0, 3.2, G, 0, 0, -1.4, tail); const t2 = grp(tail, 0, 0, -3.0); box(1.4, 1.2, 3.0, G2, 0, 0, -1.3, t2);
  const neck = grp(torso, 0, 2.4, 2.4); neck.rotation.x = 0.45;
  const head = grp(neck, 0, 0.9, 0.4); box(3.0, 1.6, 3.6, G, 0, 0.6, 0.8, head); box(2.7, 0.3, 3.0, red, 0, -0.15, 1.0, head);
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(0.22, 0.4, 0.22, tooth, s * 1.15, -0.45, 0.0 + k * 0.6, head);
  for (const s of [-1, 1]) { box(0.1, 0.38, 0.38, blk, s * 1.52, 1.0, 0.6, head); box(0.6, 0.3, 0.6, G2, s * 1.0, 1.5, 0.3, head); }
  const jaw = grp(head, 0, -0.2, -0.6); box(2.6, 0.7, 3.2, G2, 0, -0.45, 1.5, jaw); box(2.3, 0.2, 2.8, red, 0, -0.05, 1.6, jaw); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) box(0.2, 0.35, 0.2, tooth, s * 1.0, 0.2, 0.7 + k * 0.6, jaw);
  return { g, head, h: 10, update(t, talk) {
    hips.position.y = 4.0 + 0.05 * Math.sin(t * 2.2); tail.rotation.y = 0.2 * Math.sin(t * 1.4); t2.rotation.y = 0.25 * Math.sin(t * 1.4 - 0.6);
    jaw.rotation.x = 0.35 + 0.35 * talk * (0.5 + 0.5 * Math.sin(t * 16)); head.rotation.x = -0.1 * talk + 0.04 * Math.sin(t * 1.7);
  } };
}
// ---- 8. the dark knight (navy armour, glowing white pauldrons, a gold crown, red eyes, ~9 tall) ----
export function knight() {
  const g = new THREE.Group(), N = stud('#24387a', { metal: 0.3, rough: 0.35 }), N2 = stud('#3a54a8', { metal: 0.3, rough: 0.35 }), glow = flat('#ffffff', { emissive: '#e8f2ff', emissiveIntensity: 2.6 }), gold = flat('#f2c22a', { metalness: 0.7, roughness: 0.3 }), eye = flat('#ff2a2a', { emissive: '#ff2020', emissiveIntensity: 3 }), trim = flat('#9fd0ff', { emissive: '#7fb8ff', emissiveIntensity: 1.6 });
  const hips = grp(g, 0, 3.4, 0);
  const legs = [-1, 1].map((s) => { const l = grp(hips, s * 0.75, 0, 0); box(1.1, 3.4, 1.2, N, 0, -1.6, 0, l); box(0.2, 1.2, 0.1, trim, 0, -1.2, 0.62, l); box(1.3, 0.5, 1.6, N2, 0, -3.15, 0.2, l); return l; });
  const torso = grp(hips, 0, 0, 0); box(2.8, 3.0, 1.6, N, 0, 1.6, 0, torso); box(1.6, 1.4, 0.1, N2, 0, 2.0, 0.82, torso); box(0.16, 1.0, 0.12, trim, 0, 1.0, 0.84, torso);
  const arms = [-1, 1].map((s) => { const a = grp(torso, s * 1.85, 2.7, 0); box(1.0, 3.2, 1.1, N, 0, -1.5, 0, a); const p = box(1.8, 1.0, 1.8, glow, s * 0.2, 0.25, 0, a, 0, 0, s * -0.25); p.castShadow = false; box(1.1, 0.5, 1.2, N2, 0, -3.0, 0, a); return a; });
  const head = grp(torso, 0, 3.1, 0); box(1.5, 1.6, 1.5, N2, 0, 0.75, 0, head); for (const s of [-1, 1]) box(0.36, 0.14, 0.1, eye, s * 0.35, 0.85, 0.76, head);
  const crown = grp(head, 0, 1.55, 0); cyl(0.85, 0.85, 0.4, gold, 0, 0.2, 0, crown, 8); for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; box(0.22, 0.5, 0.22, gold, Math.sin(a) * 0.78, 0.6, Math.cos(a) * 0.78, crown); }
  box(0.25, 0.25, 0.25, flat('#ff3a50', { emissive: '#ff2040', emissiveIntensity: 1.2 }), 0, 0.25, 0.86, crown);
  return { g, head, legs, arms, hips, h: 9.5, update(t, talk, walkK = 0) {
    const ph = t * 5.2; legs.forEach((l, i) => { l.rotation.x = walkK * 0.45 * Math.sin(ph + i * PI); }); arms.forEach((a, i) => { a.rotation.x = -walkK * 0.35 * Math.sin(ph + i * PI) - 0.5 * talk * (i ? 1 : 0); });
    hips.position.y = 3.4 + walkK * 0.08 * Math.abs(Math.cos(ph)); head.rotation.x = 0.1 * talk * Math.sin(t * 12);
  } };
}
// ---- 9. the spirit tiger (white with red-pink markings, horns, a pink aura, ~6 tall) ----
export function spiritTiger() {
  const tex = (n, s) => canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#fbf6f8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8204a'; x.lineWidth = 7; x.lineCap = 'round';
    for (let i = 0; i < n; i++) { x.beginPath(); const cx = 20 + R(s + i) * 90, cy = 20 + R(s + i * 2) * 90; x.arc(cx, cy, 10 + R(s + i * 3) * 14, R(s + i) * 6, R(s + i) * 6 + 4.2); x.stroke(); } });
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: tex(4, 5), roughness: 0.55, emissive: '#ff9ad0', emissiveIntensity: 0.12 }), m2 = new THREE.MeshStandardMaterial({ map: tex(2, 11), roughness: 0.55, emissive: '#ff9ad0', emissiveIntensity: 0.12 });
  const pink = flat('#ff5aa8', { emissive: '#ff3a98', emissiveIntensity: 1.6 }), horn = flat('#d8204a'), blk = flat('#1a0a10'), tooth = flat('#ffffff');
  const q = quad(g, { body: [2.8, 2.3, 5.0], legH: 1.9, mat: m, legMat: m2 });
  const hd = q.head; box(2.4, 2.1, 1.9, m2, 0, 0.6, 0.3, hd); box(1.5, 0.8, 0.7, m, 0, 0.1, 1.45, hd);
  const jaw = grp(hd, 0, -0.35, 0.6); box(1.3, 0.4, 1.3, m2, 0, -0.1, 0.6, jaw); for (const s of [-1, 1]) { box(0.2, 0.45, 0.2, tooth, s * 0.55, 0.3, 1.2, jaw); }
  box(1.3, 0.3, 0.1, flat('#9a1030'), 0, -0.25, 1.81, hd);
  for (const s of [-1, 1]) { box(0.5, 0.3, 0.1, pink, s * 0.55, 1.1, 1.26, hd); box(0.12, 0.12, 0.12, blk, s * 0.55, 1.1, 1.32, hd); const h = grp(hd, s * 0.8, 1.7, 0.0); box(0.3, 1.2, 0.3, horn, 0, 0.45, 0, h, -0.5, 0, s * -0.4); box(0.55, 0.55, 0.3, m2, s * 0.35, -0.05, -0.1, h); }
  const tail = grp(q.body, 0, 0.7, -2.5); box(0.45, 0.45, 2.8, m2, 0, 0, -1.3, tail); tail.rotation.x = -1.0;
  return { g, head: hd, h: 6.6, update(t, talk) {
    q.body.position.y = 1.9 + 1.15 + 0.05 * Math.sin(t * 2.6); tail.rotation.y = 0.4 * Math.sin(t * 2.3);
    jaw.rotation.x = 0.15 + 0.7 * talk * (0.55 + 0.45 * Math.sin(t * 15)); hd.rotation.x = -0.2 * talk + 0.05 * Math.sin(t * 1.5);
  } };
}
// ---- 10. the whale (a big studded grey-white block whale, a red mouth line, a tusk, ~10 tall, 26 long) ----
export function whale() {
  const g = new THREE.Group(), W = stud('#dfe3ee', { size: 0.6, depth: 0.22 }), W2 = stud('#c6ccda', { size: 0.6, depth: 0.22 }), red = flat('#b41f2a'), blk = flat('#0c0c10'), tusk = flat('#f6f4ee');
  const body = grp(g, 0, 0, 0);
  box(9, 7.0, 13, W, 0, 4.6, 2, body);          // the head block
  box(8, 2.0, 11, W2, 0, 1.0, 2.5, body);        // the lower jaw
  box(9.1, 0.5, 11.5, red, 0, 2.1, 2.6, body);   // the mouth line
  box(7.2, 6.0, 7, W, 0, 4.4, -7, body); box(5.2, 4.2, 6, W2, 0, 4.6, -13, body); const tail = grp(body, 0, 4.8, -16); box(3.0, 2.6, 4, W, 0, 0, -1.8, tail); box(9, 0.6, 3.2, W2, 0, 0.2, -4.2, tail);
  for (const s of [-1, 1]) { box(0.2, 1.1, 1.6, blk, s * 4.52, 6.0, 5.0, body); const f = grp(body, s * 4.0, 2.4, -1.0); box(4.2, 0.5, 2.2, W2, s * 2.0, 0, 0, f, 0, 0, s * -0.35); }
  box(0.6, 0.6, 6, tusk, 1.6, 3.2, 10.8, body, 0.1, 0.12, 0); box(1.2, 0.3, 1.2, W2, 0, 8.25, 1.0, body); box(9.1, 0.4, 0.3, red, 0, 2.1, 8.4, body);
  return { g, body, head: body, h: 8.5, update(t, talk) {
    body.position.y = 0.12 * Math.sin(t * 1.2); tail.rotation.x = 0.15 * Math.sin(t * 1.6); body.rotation.z = 0.02 * Math.sin(t * 0.9); body.rotation.x = -0.04 * talk * Math.sin(t * 9);
  } };
}

// ---- props ----
export function nest(p, x, z, s = 1, seed = 1) {   // twig nests on the floor (the game's spawn rings)
  const g = grp(p, x, 0, z); g.scale.setScalar(s); const tw = flat('#7a3d1c', { roughness: 0.9 }), tw2 = flat('#9a5226', { roughness: 0.9 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + R(seed + i), r = 0.7 + R(seed + i * 3) * 0.2; box(0.7, 0.14, 0.14, i % 2 ? tw : tw2, Math.cos(a) * r, 0.1 + (i % 3) * 0.06, Math.sin(a) * r, g, 0, -a + PI / 2, 0); }
  return g;
}
export function treeBlock(p, x, z, h = 12, s = 1) {
  const g = grp(p, x, 0, z); g.scale.setScalar(s); box(1.4, h, 1.4, stud('#6a4426'), 0, h / 2, 0, g); box(7, 1.2, 7, stud('#2f9a3a'), 0, h, 0, g); box(5, 1.2, 5, stud('#3cb44a'), 0.6, h + 1.1, 0.4, g); return g;
}
export function mic() {
  const g = new THREE.Group(); cyl(0.13, 0.1, 1.0, flat('#1b1b1f', { roughness: 0.4 }), 0, 0, 0, g, 12); const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), flat('#3a3c44', { roughness: 0.7 })); b.position.y = 0.6; b.castShadow = true; g.add(b); cyl(0.2, 0.2, 0.1, flat('#7a7d88', { metalness: 0.6, roughness: 0.3 }), 0, 0.42, 0, g, 16); return g;
}
export function bucketHat(color = '#f6d21c') {
  const g = new THREE.Group(), m = flat(color, { roughness: 0.6 });
  cyl(0.95, 1.0, 0.62, m, 0, 0.3, 0, g, 28); cyl(1.0, 1.0, 0.05, m, 0, 0.62, 0, g, 28);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.55, 0.28, 32, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })); brim.position.y = -0.1; brim.castShadow = true; g.add(brim);
  return g;
}

// ---- chat bubbles (Roblox's: white rounded box, dark text, a small tail) ----
const BT = new Map();
export function bubbleTex(text) {
  if (BT.has(text)) return BT.get(text);
  const font = "900 42px ITTInter, Arial", c0 = document.createElement('canvas').getContext('2d'); c0.font = font;
  const lines = []; let cur = ''; for (const w of text.split(' ')) { const nx = cur ? cur + ' ' + w : w; if (c0.measureText(nx).width > 620 && cur) { lines.push(cur); cur = w; } else cur = nx; } lines.push(cur);
  const tw = Math.max(...lines.map((l) => c0.measureText(l).width)), W = Math.ceil(tw + 64), H = 30 + lines.length * 54 + 22;
  const tex = canvasTex(W + 16, H + 8, (x) => {
    x.fillStyle = 'rgba(0,0,0,0.18)'; rr(x, 10, 8, W, H - 18, 22); x.fill();
    x.fillStyle = '#ffffff'; rr(x, 8, 2, W, H - 18, 22); x.fill(); x.beginPath(); x.moveTo(8 + W / 2 - 14, H - 17); x.lineTo(8 + W / 2, H - 2); x.lineTo(8 + W / 2 + 14, H - 17); x.fill();
    x.fillStyle = '#2a2a2e'; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, 8 + W / 2, 2 + 15 + 27 + i * 54));
  });
  tex.userData = { w: W + 16, h: H + 8 }; BT.set(text, tex); return tex;
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export function bubble(scene) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 50; s.center.set(0.5, 0); s.visible = false; scene.add(s);
  // px: the bubble's height on the 1920 px frame per 100 px of texture
  s.show = (text, pos, cam, k = 1, px = 1.0) => {
    if (!text) { s.visible = false; return; }
    const tx = bubbleTex(text); if (s.material.map !== tx) { s.material.map = tx; s.material.needsUpdate = true; }
    s.visible = true; s.position.copy(pos);
    const d = cam.position.distanceTo(pos), hw = 2 * d * Math.tan((cam.fov * PI) / 360) / 1920;   // world units per screen pixel
    const sc = hw * px * k; s.scale.set(tx.userData.w * sc, tx.userData.h * sc, 1);
  };
  return s;
}
// the like heart over the whale: an outline, then filled red with a count
export function likeSign(scene) {
  const mk = (fill, n) => canvasTex(256, 330, (x) => { x.save(); x.translate(128, 120); x.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * PI * 2, hx = 16 * Math.sin(a) ** 3, hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); if (i) x.lineTo(hx * 6.4, hy * 6.4); else x.moveTo(hx * 6.4, hy * 6.4); } x.closePath();
    if (fill) { x.fillStyle = '#e8101c'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#a00010'; x.stroke(); } else { x.lineWidth = 9; x.strokeStyle = '#ffffff'; x.stroke(); }
    x.restore(); x.font = '900 66px Arial'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#111'; x.strokeText(String(n), 128, 300); x.fillStyle = '#fff'; x.fillText(String(n), 128, 300); });
  const t0 = mk(false, 0), t1 = mk(true, 1);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t0, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.center.set(0.5, 0.2); s.renderOrder = 40; scene.add(s);
  s.set = (on, sc) => { const m = on ? t1 : t0; if (s.material.map !== m) { s.material.map = m; s.material.needsUpdate = true; } s.scale.set(sc * 0.78, sc, 1); };
  return s;
}
// additive glow particles (flames, the aura, sparkles): a pool of sprites, pure function of t
export function glowPool(scene, n = 200, additive = true) {
  const tex = canvasTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const pool = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: !additive })); s.visible = false; scene.add(s); return s; });
  return { set(list) { let k = 0; for (const p of list) { if (k >= n) break; const s = pool[k++]; s.visible = true; s.position.copy(p.pos); s.scale.setScalar(p.size); s.material.color.set(p.color); s.material.opacity = p.alpha; } for (; k < n; k++) pool[k].visible = false; } };
}
export { R as hash01 };
