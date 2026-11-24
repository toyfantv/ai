// GHOST-05 "When the Crying Gets Quiet" (episode 605): a Malaysian kampung road at night through banana groves.
// Everything is built in code except the coconut palms and utility poles (Polyfork, CC BY 4.0: web/assets/polyfork/LICENCE_ep605.md).
// Units are studs (an avatar is ~5.4 tall; Polyfork metres x S = 3.4). The road runs along z; the boys walk toward -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, v3, rng, noise1 } from './core.js';
import { surf, paint, Batch } from './kit.js';

export const RW = 15;            // road width
export const KP_PF = ['palm-tree-a307da', 'utility-pole-574130', 'palm-sapling-ef7ae4'];

// ---- textures ----
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function tex(c, rep = null, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }

// old asphalt: patches, cracks, faded edge lines; u across the road, v along it (one tile = 60 studs)
function asphaltTex() {
  const r = rng(51);
  return canvas(1024, 2048, (x, W, H) => {
    x.fillStyle = '#3b3c3f'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 90000; i++) { const g = 40 + r() * 40; x.fillStyle = `rgba(${g},${g},${g + 2},${0.35 + r() * 0.4})`; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
    for (let i = 0; i < 14; i++) { const w = 80 + r() * 300, h = 120 + r() * 500; x.fillStyle = `rgba(${28 + r() * 16},${28 + r() * 16},${30 + r() * 16},0.75)`; x.fillRect(r() * (W - w), r() * H, w, h); }
    x.strokeStyle = 'rgba(18,18,20,0.9)'; x.lineWidth = 2;
    for (let i = 0; i < 26; i++) { let px = r() * W, py = r() * H; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += (r() - 0.5) * 70; py += (r() - 0.3) * 60; x.lineTo(px, py); } x.stroke(); }
    // the crumbling edges and faded white edge lines
    for (const ex of [52, W - 52]) { for (let y = 0; y < H; y += 6) { if (r() < 0.82) { x.fillStyle = `rgba(214,212,200,${0.35 + r() * 0.3})`; x.fillRect(ex - 9 + (r() - 0.5) * 3, y, 18, 6); } } }
    for (let y = 0; y < H; y += 4) { x.fillStyle = '#2c2a24'; x.fillRect(0, y, 18 + r() * 26, 4); x.fillRect(W - 18 - r() * 26, y, 26, 4); }
  });
}
// banana leaf: u along the leaf, v across; 3 kinds in rows: whole, torn into strips, dead and brown
function leafTex() {
  const r = rng(7), W = 512, H = 768;
  return canvas(W, H, (x) => {
    const row = H / 3;
    for (let k = 0; k < 3; k++) {
      const y0 = k * row, dead = k === 2;
      for (let i = 0; i < W; i++) {
        const u = i / W, half = Math.sin(Math.PI * Math.pow(u, 0.7)) * 0.5 * (1 - 0.15 * u);
        for (let s = -1; s <= 1; s += 2) {
          const g = x.createLinearGradient(0, y0 + row / 2, 0, y0 + row / 2 + s * half * row);
          if (dead) { g.addColorStop(0, '#8a6a3a'); g.addColorStop(1, '#5a4224'); } else { g.addColorStop(0, '#5f9a3c'); g.addColorStop(0.5, '#3f7a2a'); g.addColorStop(1, '#2d5f22'); }
          x.fillStyle = g; x.fillRect(i, y0 + row / 2, 1, s * half * row);
        }
      }
      // veins: fine parallel lines from the midrib to the edge
      x.strokeStyle = dead ? 'rgba(60,40,20,0.5)' : 'rgba(30,60,20,0.45)'; x.lineWidth = 1;
      for (let i = 4; i < W; i += 5) { x.beginPath(); x.moveTo(i, y0 + row / 2); x.lineTo(i + 22, y0 + 4); x.moveTo(i, y0 + row / 2); x.lineTo(i + 22, y0 + row - 4); x.stroke(); }
      x.fillStyle = dead ? '#b08a52' : '#b9d28a'; x.fillRect(0, y0 + row / 2 - 3, W, 6);   // the midrib
      // tears: clear slits from the edge toward the midrib (all leaves a little, row 1 a lot)
      x.globalCompositeOperation = 'destination-out';
      const n = k === 1 ? 26 : dead ? 14 : 5;
      for (let i = 0; i < n; i++) { const px = 40 + r() * (W - 60), s = r() < 0.5 ? 1 : -1, d = (k === 1 ? 0.9 : 0.5) * row / 2 * (0.4 + r() * 0.6); x.beginPath(); x.moveTo(px, y0 + row / 2 + s * (row / 2)); x.lineTo(px + 4 + r() * 5, y0 + row / 2 + s * (row / 2 - d)); x.lineTo(px + 9, y0 + row / 2 + s * (row / 2)); x.fill(); x.fillRect(px + 2, y0 + row / 2 + s * (row / 2 - d * 0.9), 3, s * d); }
      if (dead) for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(r() * W, y0 + r() * row, 3 + r() * 10, 0, 7); x.fill(); }
      x.globalCompositeOperation = 'source-over';
    }
  });
}
function stemTex() {
  const r = rng(3);
  return canvas(256, 512, (x, W, H) => {
    x.fillStyle = '#4d6a2c'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const px = r() * W, w = 2 + r() * 9; x.fillStyle = r() < 0.5 ? `rgba(${90 + r() * 50},${70 + r() * 30},${30},0.5)` : `rgba(${30},${60 + r() * 40},${20},0.45)`; x.fillRect(px, 0, w, H); }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${40 + r() * 30},${25 + r() * 20},${15},${0.4 + r() * 0.4})`; x.beginPath(); x.ellipse(r() * W, r() * H, 2 + r() * 5, 4 + r() * 16, 0, 0, 7); x.fill(); }
    for (let y = 0; y < H; y += 60 + r() * 50) { x.fillStyle = 'rgba(30,22,10,0.5)'; x.fillRect(0, y, W, 3); }   // sheath edges
  });
}
function barkTex() {
  const r = rng(21);
  return canvas(512, 1024, (x, W, H) => {
    x.fillStyle = '#4a4038'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 400; i++) { const px = r() * W, w = 2 + r() * 10; x.fillStyle = `rgba(${30 + r() * 60},${26 + r() * 50},${22 + r() * 40},0.55)`; x.fillRect(px, r() * H, w, 60 + r() * 400); }
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${70 + r() * 40},${90 + r() * 40},${60},${0.25})`; x.beginPath(); x.ellipse(r() * W, r() * H, 8 + r() * 30, 6 + r() * 20, 0, 0, 7); x.fill(); }   // moss
  });
}

// ---- wind on instanced foliage: displace by height above `y0`, phase from the instance's position ----
function windy(mat, U, { y0 = 0, amp = 0.22, freq = 0.9 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.wT = U.wT; sh.uniforms.wAmp = { value: amp };
    sh.vertexShader = 'uniform float wT; uniform float wAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float h = max(0.0, transformed.y - ${y0.toFixed(2)}); vec2 ip = vec2(0.0);
        #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xz;
        #endif
        float ph = ip.x * 0.37 + ip.y * 0.23;
        float w = sin(wT * ${freq.toFixed(2)} + ph + transformed.x * 0.3) * 0.6 + sin(wT * ${(freq * 2.3).toFixed(2)} + ph * 1.7 + transformed.z * 0.5) * 0.4;
        transformed.x += w * wAmp * h * 0.12; transformed.z += cos(wT * ${(freq * 0.8).toFixed(2)} + ph) * wAmp * h * 0.08; transformed.y += w * wAmp * h * 0.03; }`);
  };
  mat.customProgramCacheKey = () => 'windy' + y0 + amp + freq;
  return mat;
}

// one banana leaf as a V-folded strip: from `base` out along heading `a`, rising then drooping; kind 0 whole, 1 torn, 2 dead
function leafGeo(base, a, len, wid, lift, droop, kind, r) {
  const S = 12, pos = [], uv = [], idx = [], dir = v3(Math.sin(a), 0, Math.cos(a)), side = v3(Math.cos(a), 0, -Math.sin(a));
  const fold = 0.28 + r() * 0.2, twist = (r() - 0.5) * 0.5;
  for (let k = 0; k <= S; k++) {
    const u = k / S, along = len * u, y = base.y + lift * u * len - droop * u * u * len, c = base.clone().addScaledVector(dir, along); c.y = y;
    const hw = wid * 0.5 * Math.sin(Math.PI * Math.pow(Math.max(0.02, u), 0.7));
    const tw = twist * u, sd = side.clone().applyAxisAngle(dir, tw);
    for (const s of [-1, 0, 1]) { const p = c.clone().addScaledVector(sd, s * hw); p.y += Math.abs(s) * hw * fold; pos.push(p.x, p.y, p.z); uv.push(u, (kind + 0.5 + s * 0.5 * 0.98) / 3); }
  }
  for (let k = 0; k < S; k++) { const a0 = k * 3; idx.push(a0, a0 + 3, a0 + 1, a0 + 1, a0 + 3, a0 + 4, a0 + 1, a0 + 4, a0 + 2, a0 + 2, a0 + 4, a0 + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // a leaf stalk from the crown to where the blade starts
  return g;
}
// a banana plant: returns { stem, leaves } geometries in the plant's own frame (origin on the ground)
function bananaPlant(seed, o = {}) {
  const r = rng(seed), h = (o.h ?? 9) * (0.8 + r() * 0.4), lean = (r() - 0.5) * 0.12, lx = Math.sin(lean) * h;
  const st = new THREE.CylinderGeometry(0.42, 0.62, h, 12, 4, true); st.translate(0, h / 2, 0);
  { const p = st.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + lx * y * y); } st.computeVertexNormals(); }
  const top = v3(lx, h, 0), leaves = [], stalks = [];
  const n = 7 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r() * 0.4, len = 6.5 + r() * 3, kind = r() < 0.18 ? 2 : r() < 0.45 ? 1 : 0;
    const old = i < 2 || kind === 2, b = top.clone().add(v3(Math.sin(a) * 0.4, -r() * 0.8 - (old ? 1.2 : 0), Math.cos(a) * 0.4));
    const lift = old ? -0.2 - r() * 0.3 : 0.55 + r() * 0.35, droop = old ? 0.5 + r() * 0.4 : 0.85 + r() * 0.5;
    // the stalk (petiole): a short bit of blade-less leaf
    const sk = b.clone().add(v3(Math.sin(a) * 1.1, lift * 1.1, Math.cos(a) * 1.1));
    const pg = new THREE.CylinderGeometry(0.06, 0.1, b.distanceTo(sk), 5); pg.translate(0, b.distanceTo(sk) / 2, 0);
    pg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), sk.clone().sub(b).normalize())); pg.translate(b.x, b.y, b.z); stalks.push(pg);
    leaves.push(leafGeo(sk, a, len, 1.9 + r() * 0.6, lift, droop, kind, r));
  }
  // dead leaves hanging down the stem like a skirt
  for (let i = 0; i < 3; i++) { const a = r() * 6.28, b = top.clone().add(v3(Math.sin(a) * 0.5, -1.6 - r() * 1.5, Math.cos(a) * 0.5)); leaves.push(leafGeo(b, a, 4 + r() * 2, 1.2, -1.2, -0.1, 2, r)); }
  const extras = [];
  if (o.fruit) {   // a bunch of green bananas and the purple heart hanging under it
    const by = h * 0.82, bx = lx * 0.8 + 0.9;
    const g = new THREE.CylinderGeometry(0.06, 0.06, 3.2, 5); g.rotateZ(0.5); g.translate(bx, by - 0.6, 0); stalks.push(g);
    for (let k = 0; k < 6; k++) for (let j = 0; j < 7; j++) { const f = new THREE.CapsuleGeometry(0.12, 0.65, 2, 6); f.rotateZ(-0.5 - 0.4 * Math.sin(j)); f.rotateY(j * 0.9); f.translate(bx + 0.45 + Math.cos(j * 0.9) * 0.4, by - 0.6 - k * 0.33, Math.sin(j * 0.9) * 0.4); extras.push(f); }
    const heart = new THREE.SphereGeometry(0.42, 10, 8); heart.scale(1, 1.8, 1); heart.translate(bx + 1.1, by - 3.6, 0); extras.push(['heart', heart]);
  }
  return { stem: mergeGeometries([st, ...stalks].map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })),
    leaves: mergeGeometries(leaves), fruit: extras.filter((e) => !Array.isArray(e)), heart: extras.filter((e) => Array.isArray(e)).map((e) => e[1]), h };
}

// ---- the set ----
// zMin..zMax: how much road; ZT: the old tree's branch over the road; holes: [{ x, z, r }] kept clear of plants
export function kampung(scene, { zMin = -150, zMax = 60, ZT = -60, holes = [], U = { wT: { value: 0 } } } = {}) {
  const G = new THREE.Group(); G.name = 'kp_kampung'; scene.add(G);
  const R = rng(605);
  // ground: dark earth and grass
  const gm = surf('grass', '#3e4a2a', { roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 1, 1), gm); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, (zMin + zMax) / 2); ground.receiveShadow = true;
  { const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 50, uv.getY(i) * 50); } G.add(ground);
  // the road
  const L = zMax - zMin, at = asphaltTex(), road = new THREE.Mesh(new THREE.PlaneGeometry(RW, L), new THREE.MeshStandardMaterial({ map: tex(at, [1, L / 60]), roughness: 0.88 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, (zMin + zMax) / 2); road.receiveShadow = true; G.add(road);
  // the monsoon drain on the left: a concrete U channel with black water
  { const b = new Batch(), cm = surf('concrete', '#8d8a80'), x0 = -RW / 2 - 2.6, w = 2.6;
    b.box(cm, 0.35, 0.5, L, x0 - w / 2, 0.05, (zMin + zMax) / 2, { r: 0.05 }); b.box(cm, 0.35, 0.5, L, x0 + w / 2, 0.05, (zMin + zMax) / 2, { r: 0.05 });
    b.box(cm, 0.35, 1.6, L, x0 - w / 2, -0.75, (zMin + zMax) / 2, { r: 0.02 }); b.box(cm, 0.35, 1.6, L, x0 + w / 2, -0.75, (zMin + zMax) / 2, { r: 0.02 });
    b.box(cm, w, 0.2, L, x0, -1.5, (zMin + zMax) / 2, { r: 0.02 }); b.done(G);
    const wat = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, L), new THREE.MeshStandardMaterial({ color: '#0b0f10', roughness: 0.08, metalness: 0.2 })); wat.rotation.x = -Math.PI / 2; wat.position.set(x0, -1.05, (zMin + zMax) / 2); G.add(wat);
    // a hole in the ground over the channel
    const cut = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, L), new THREE.MeshBasicMaterial({ color: '#050505' })); cut.rotation.x = -Math.PI / 2; cut.position.set(x0, 0.0, (zMin + zMax) / 2); cut.visible = false; G.add(cut); }

  // banana plants: 4 shapes, instanced along both sides, kept out of the holes
  const leafM = windy(new THREE.MeshStandardMaterial({ map: tex(leafTex()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, color: '#e2e8d6' }), U, { y0: 5, amp: 0.3 });
  const stemM = windy(new THREE.MeshStandardMaterial({ map: tex(stemTex()), roughness: 0.8 }), U, { y0: 6, amp: 0.1 });
  const fruitM = windy(new THREE.MeshStandardMaterial({ color: '#4f7f2a', roughness: 0.5 }), U, { y0: 6, amp: 0.1 });
  const heartM = windy(new THREE.MeshStandardMaterial({ color: '#5a1e33', roughness: 0.4 }), U, { y0: 6, amp: 0.1 });
  const kinds = [bananaPlant(11, { fruit: true }), bananaPlant(23), bananaPlant(37, { h: 11 }), bananaPlant(41, { h: 7.5 })];
  const spots = [[], [], [], []];
  const clear = (x, z) => holes.every((hh) => Math.hypot(x - hh.x, z - hh.z) > hh.r);
  for (let z = zMin; z < zMax; z += 2.6) for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const edge = side < 0 ? RW / 2 + 5.6 : RW / 2 + 2.6, x = side * (edge + k * 4.5 + R() * 5.5 + (k ? R() * 6 : 0)), zz = z + (R() - 0.5) * 2.4;
      if (R() < 0.36 + k * 0.08) continue;
      if (Math.abs(zz - ZT) < 9 && side > 0 && Math.abs(x) < RW / 2 + 12) continue;   // the old tree's roots
      if (!clear(x, zz)) continue;
      spots[Math.floor(R() * 4)].push({ x, z: zz, ry: R() * 6.28, s: 0.78 + R() * 0.45 });
    }
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
  kinds.forEach((k, i) => {
    const list = spots[i];
    const mk = (geo, mat) => { if (!geo) return; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, j) => im.setMatrixAt(j, M4.compose(v3(p.x, 0, p.z), Q.setFromAxisAngle(v3(0, 1, 0), p.ry), v3(p.s, p.s, p.s)))); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; G.add(im); };
    mk(k.stem, stemM); mk(k.leaves, leafM); if (k.fruit.length) mk(mergeGeometries(k.fruit), fruitM); if (k.heart.length) mk(k.heart[0], heartM);
  });
  G.bananas = spots.flat();
  // undergrowth: ferns and tall grass as crossed cards
  { const c = canvas(256, 256, (x, W, H) => { const r = rng(9); for (let i = 0; i < 160; i++) { const px = W / 2 + (r() - 0.5) * W * 0.9, h = H * (0.4 + r() * 0.6); x.strokeStyle = `rgb(${40 + r() * 40},${70 + r() * 50},${25 + r() * 20})`; x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(W / 2 + (r() - 0.5) * 30, H); x.quadraticCurveTo(px, H - h * 0.6, px + (r() - 0.5) * 60, H - h); x.stroke(); } });
    const m = windy(new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), U, { y0: 0, amp: 0.5, freq: 1.3 });
    const g1 = new THREE.PlaneGeometry(3.2, 2.6); g1.translate(0, 1.3, 0); const g2 = g1.clone().rotateY(Math.PI / 2); const geo = mergeGeometries([g1, g2]);
    const list = []; for (let z = zMin; z < zMax; z += 1.3) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = s * (RW / 2 + 0.6 + R() * (s < 0 ? 0.6 : 3) + (s < 0 ? 4.4 : 0) + k * 3), zz = z + R(); if (R() < 0.3 || !clear(x, zz)) continue; list.push({ x, z: zz, s: 0.6 + R() * 0.8, ry: R() * 3 }); }
    const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((p, j) => im.setMatrixAt(j, M4.compose(v3(p.x, 0, p.z), Q.setFromAxisAngle(v3(0, 1, 0), p.ry), v3(p.s, p.s, p.s)))); im.receiveShadow = true; im.frustumCulled = false; G.add(im); }
  return G;
}

// ---- the old tree whose branch arches over the road: trunk with buttress roots, the branch, dark leaf clumps ----
// hang: the world point under the branch where something can hang
export function oldTree({ x = RW / 2 + 7, z = -60, hang = v3(0.4, 19.5, -60), U = { wT: { value: 0 } } } = {}) {
  const G = new THREE.Group(); G.name = 'kp_old_tree';
  const bm = new THREE.MeshStandardMaterial({ map: tex(barkTex(), [2, 3]), roughness: 0.92, color: '#b7aa98' });
  const tube = (pts, r0, r1, seg = 40) => { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, 12, false), p = g.attributes.position, n = c.getPoints(seg);
    // taper: scale each ring about its centre
    for (let i = 0; i <= seg; i++) { const u = i / seg, rad = lerp(r0, r1, u) * (1 + 0.08 * Math.sin(u * 23)), ctr = n[i]; for (let j = 0; j <= 12; j++) { const k = i * 13 + j, v = v3(p.getX(k), p.getY(k), p.getZ(k)).sub(ctr).multiplyScalar(rad).add(ctr); p.setXYZ(k, v.x, v.y, v.z); } }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, bm); m.castShadow = true; m.receiveShadow = true; G.add(m); return c; };
  tube([v3(x, -1, z), v3(x - 0.3, 6, z + 0.3), v3(x - 0.6, 12, z), v3(x - 1.0, 17, z - 0.5)], 2.6, 1.6);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, d = 3.2 + (i % 2) * 1.2; tube([v3(x, 3.2, z), v3(x + Math.sin(a) * d * 0.5, 1.4, z + Math.cos(a) * d * 0.5), v3(x + Math.sin(a) * d, -0.3, z + Math.cos(a) * d)], 0.95, 0.25, 12); }
  // the branch over the road: thick, low, nearly level where she hangs
  const br = tube([v3(x - 0.8, 14.5, z), v3(x - 4.5, 18.6, z + 0.6), v3(hang.x + 2.5, hang.y + 1.6, hang.z + 0.2), v3(hang.x - 3, hang.y + 1.4, hang.z - 0.3), v3(-RW / 2 - 5, hang.y + 3.2, hang.z - 1.5)], 1.25, 0.45);
  tube([v3(x - 1.0, 16.5, z - 0.4), v3(x + 2, 23, z - 2), v3(x + 5, 27, z - 1)], 1.1, 0.4, 16);
  tube([v3(x - 1.0, 17, z - 0.5), v3(x - 2, 24, z + 3), v3(x - 4, 28, z + 6)], 1.0, 0.35, 16);
  tube([v3(-2, hang.y + 2.2, hang.z - 0.6), v3(-4, hang.y + 5, hang.z - 4), v3(-6, hang.y + 7, hang.z - 7)], 0.55, 0.2, 12);
  // leaf clumps: many small cards round clump centres, instanced
  const lc = canvas(128, 128, (c, W, H) => { const r = rng(4); for (let i = 0; i < 12; i++) { c.fillStyle = `rgb(${28 + r() * 25},${52 + r() * 30},${26 + r() * 15})`; c.beginPath(); c.ellipse(20 + r() * 88, 20 + r() * 88, 10 + r() * 8, 5 + r() * 4, r() * 3, 0, 7); c.fill(); } });
  const lm = windy(new THREE.MeshStandardMaterial({ map: tex(lc), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }), U, { y0: 10, amp: 0.08, freq: 0.7 });
  const centres = [v3(x + 5, 28, z - 1), v3(x - 4, 29, z + 6), v3(x + 1, 30, z + 1), v3(-6, hang.y + 8, hang.z - 7), v3(-2, hang.y + 6.5, hang.z - 3), v3(x - 5, 23, z - 3), v3(4, hang.y + 6, hang.z + 4)];
  const geo = new THREE.PlaneGeometry(2.6, 2.6), r = rng(77), list = [];
  for (const c of centres) for (let i = 0; i < 110; i++) { const d = v3(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5).normalize().multiplyScalar(2 + r() * 4.5); list.push(c.clone().add(d)); }
  const im = new THREE.InstancedMesh(geo, lm, list.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach((p, j) => im.setMatrixAt(j, M4.compose(p, q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), v3(1, 1, 1).multiplyScalar(0.8 + r() * 0.6)))); im.castShadow = true; im.frustumCulled = false; G.add(im);
  G.branch = br; G.hang = hang.clone();
  return G;
}

// ---- white flowers on the path (kemboja-like, five petals): instanced, density from fn(z) ----
export function pathFlowers(parent, list) {
  const pc = canvas(128, 128, (x) => { x.translate(64, 64); for (let i = 0; i < 5; i++) { x.rotate(Math.PI * 2 / 5); const g = x.createLinearGradient(0, 0, 0, -58); g.addColorStop(0, '#f4d36a'); g.addColorStop(0.3, '#fbf6e8'); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.beginPath(); x.ellipse(8, -30, 15, 30, 0.35, 0, 7); x.fill(); } });
  const m = new THREE.MeshStandardMaterial({ map: tex(pc), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, emissive: '#ffffff', emissiveIntensity: 0.05 });
  const g = new THREE.PlaneGeometry(0.75, 0.75); g.rotateX(-Math.PI / 2);
  // a slight cup: lift the petal tips
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, d * d * 0.25); } g.computeVertexNormals(); }
  const im = new THREE.InstancedMesh(g, m, list.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach((f, j) => im.setMatrixAt(j, M4.compose(v3(f.x, f.y ?? 0.06, f.z), q.setFromEuler(new THREE.Euler(f.tx || 0, f.ry || 0, f.tz || 0)), v3(1, 1, 1).multiplyScalar(f.s ?? 1))));
  im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im;
}

// ---- a kampung house on stilts, far back, one warm window ----
export function stiltHouse() {
  const G = new THREE.Group(); G.name = 'kp_stilt_house'; const b = new Batch();
  const wood = surf('plank', '#6b4a30'), dark = paint('#2a1d14', { roughness: 0.9 }), zinc = surf('corrugated', '#7c5a44', { metalness: 0.3, roughness: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) b.box(dark, 0.6, 5, 0.6, sx * 8, 2.5, sz * 6);
  b.box(wood, 17.5, 0.5, 13.5, 0, 5.2, 0); b.box(wood, 16.5, 7, 12.5, 0, 8.9, 0, { r: 0.05 });
  b.box(zinc, 19.5, 0.3, 8.6, 0, 14.6, 3.5, { rx: 0.5 }); b.box(zinc, 19.5, 0.3, 8.6, 0, 14.6, -3.5, { rx: -0.5 });
  b.box(dark, 3, 0.4, 5, -10, 3.6, 3, {}); for (let i = 0; i < 6; i++) b.box(wood, 3, 0.3, 0.9, -10, 0.6 * i, 5.5 - i * 0.55);   // the steps
  b.done(G);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45a', emissiveIntensity: 2.4 })); win.position.set(3, 9.2, 6.26); G.add(win);
  const bars = new Batch(); for (let i = -1; i <= 1; i++) bars.box(dark, 0.18, 3.2, 0.12, 3 + i * 1.05, 9.2, 6.32); bars.done(G);
  const lt = new THREE.PointLight('#ffae55', 40, 40, 1.6); lt.position.set(3, 9, 9); G.add(lt); G.light = lt;
  return G;
}

// ---- a sodium street lamp (the last light before the shortcut) ----
export function sodiumLamp() {
  const G = new THREE.Group(), b = new Batch(), m = paint('#5d6066', { metalness: 0.5, roughness: 0.5 });
  b.cyl(m, 0.22, 0.32, 22, 0, 11, 0, { seg: 10 }); b.box(m, 5, 0.35, 0.5, -2.3, 21.6, 0, { r: 0.1 }); b.box(m, 1.6, 0.5, 0.9, -4.6, 21.4, 0, { r: 0.15 }); b.done(G);
  const bulb = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb04a').multiplyScalar(3) })); bulb.rotation.x = Math.PI / 2; bulb.position.set(-4.6, 21.1, 0); G.add(bulb);
  const sp = new THREE.SpotLight('#ff9a3a', 2200, 70, 0.9, 0.7, 1.5); sp.position.set(-4.6, 21, 0); const tg = new THREE.Object3D(); tg.position.set(-4.6, 0, 0); G.add(tg); sp.target = tg; G.add(sp); G.light = sp;
  return G;
}

// power lines between pole tops (sagging tubes)
export function wires(parent, tops) {
  const m = paint('#111214', { roughness: 0.6 }), gs = [];
  for (let i = 0; i < tops.length - 1; i++) for (const dy of [0, -0.9]) for (const dx of [-1.2, 1.2]) {
    const a = tops[i].clone().add(v3(dx, dy, 0)), b = tops[i + 1].clone().add(v3(dx, dy, 0)), mid = a.clone().lerp(b, 0.5); mid.y -= 1.6;
    gs.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 16, 0.05, 4, false));
  }
  const mm = new THREE.Mesh(mergeGeometries(gs), m); parent.add(mm); return mm;
}
