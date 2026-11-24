// GHOST-05 (episode 605): the Pontianak. A captured avatar turned into a woman in a white gown who hangs upside down from a
// branch: her legs bound in a long white wrap tied up to the branch, the hem of her gown fallen down over her body, and very
// long black hair hanging by world gravity, fanning out and draping over whatever it meets (sphere colliders).
// Her face is a painted sheet of its own (pale, dark eyes, closed lips, no teeth); it is only shown at the end.
import * as THREE from 'three';
import { clamp, lerp, smooth, v3, rng, noise1 } from './core.js';

// ---- recolour an avatar's baked textures through a canvas: fn(r, g, b) -> [r, g, b] or null (leave the pixel) ----
export async function retex(c, test, fn) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => {
    if (!o.isMesh || seen.has(o.material) || !o.material.map) return; seen.add(o.material); const m = o.material;
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!test(src, m)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; let n = 0;
      for (let i = 0; i < a.length; i += 4) { const o2 = fn(a[i], a[i + 1], a[i + 2], src); if (!o2) continue; a[i] = clamp(o2[0], 0, 255); a[i + 1] = clamp(o2[1], 0, 255); a[i + 2] = clamp(o2[2], 0, 255); n++; }
      if (!n) return; g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8;
      m.map = t2; if (m.emissiveMap) m.emissiveMap = t2; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}
export const isSkin = (r, g, b) => r > 95 && r > g * 1.05 && g > b * 1.02 && r - b > 28 && r - b < 150;
export const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;

// her face: pale, dark almond eyes with a pin of light, grey hollows, closed lips, two tear tracks
export function ghostFaceTexture(o = {}) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const ey = S * 0.47, my = S * 0.66, ex = S * 0.17;
  for (const s of [-1, 1]) {
    const cx = S / 2 + s * ex;
    let g = x.createRadialGradient(cx, ey + 20, 10, cx, ey + 20, 150); g.addColorStop(0, 'rgba(70,72,86,0.55)'); g.addColorStop(1, 'rgba(70,72,86,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, ey + 26, 150, 120, 0, 0, 7); x.fill();   // hollows
    x.fillStyle = '#0b0a0d'; x.beginPath(); x.moveTo(cx - 92, ey + 4); x.quadraticCurveTo(cx - 10, ey - 58, cx + 92, ey - 2); x.quadraticCurveTo(cx + 6, ey + 46, cx - 92, ey + 4); x.fill();   // the eye: all dark
    g = x.createRadialGradient(cx + s * 4, ey - 6, 4, cx, ey - 6, 40); g.addColorStop(0, 'rgba(120,124,140,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, ey - 6, 40, 0, 7); x.fill();
    x.fillStyle = 'rgba(230,236,240,0.95)'; x.beginPath(); x.arc(cx + s * 14 - 10, ey - 18, 7, 0, 7); x.fill();   // the pin of light
    x.strokeStyle = 'rgba(40,38,44,0.7)'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 80, ey - 96 + s * 0); x.quadraticCurveTo(cx, ey - 120, cx + 84, ey - 92); x.stroke();   // brows, thin
    // tear tracks: she hangs upside down, so they run up toward her brow (in the face's frame)
    x.strokeStyle = 'rgba(120,130,150,0.45)'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx + s * 20, ey - 30); x.bezierCurveTo(cx + s * 30, ey - 150, cx + s * 18, ey - 230, cx + s * 26, ey - 330); x.stroke();
  }
  x.strokeStyle = 'rgba(92,58,66,0.85)'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(S / 2 - 70, my); x.quadraticCurveTo(S / 2, my + 10, S / 2 + 70, my); x.stroke();   // closed lips
  x.strokeStyle = 'rgba(120,100,110,0.35)'; x.lineWidth = 6; x.beginPath(); x.moveTo(S / 2 - 8, my - 120); x.lineTo(S / 2 - 16, my - 60); x.stroke();   // the nose's shade
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---- long hair hanging by gravity from the scalp of a head that may be upside down ----
// update({ head, W, Hh, D, camera, t, spread, part, colliders: [{ c: Vector3, r }], floor })
export function longHair(parent, o = {}) {
  const N = o.n ?? 190, S = 16, mat = o.lambert ? new THREE.MeshLambertMaterial({ color: o.color ?? '#070608', side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: o.color ?? '#070608', roughness: 0.55, metalness: 0.05, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const pos = new Float32Array(N * (S + 1) * 2 * 3), nor = new Float32Array(pos.length), idx = [];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) * 2 + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const r = rng(o.seed ?? 13), st = [];
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, rho = Math.sqrt(0.15 + r() * 0.85), face = Math.cos(a) > 0.55 && rho > 0.75;   // the hairline in front of the face is left bare
    st.push({ a: face ? a + Math.PI * 0.4 * Math.sign(Math.sin(a) || 1) : a, rho, len: (o.len ?? 10) * (0.75 + r() * 0.32), w: 0.09 + r() * 0.12, sw: r() * 100, lay: r() });
  }
  const P = v3(), T = v3(), cam = v3(), SIDE = v3(), H = v3(), X = v3(), Y = v3(), Z = v3(), prev = v3(), q = new THREE.Quaternion();
  mesh.update = ({ head, centre = null, W = 1.2, Hh = 1.2, D = 1.2, camera, t, spread = 0.25, colliders = [], floor = 0.03, gust = 0 }) => {
    head.updateMatrixWorld(true); if (centre) H.copy(centre).applyMatrix4(head.matrixWorld); else head.getWorldPosition(H); head.getWorldQuaternion(q);
    X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q); Z.set(0, 0, 1).applyQuaternion(q);
    let vi = 0;
    for (const s of st) {
      const lx = Math.sin(s.a) * W * 0.5 * s.rho, lz = Math.cos(s.a) * D * 0.5 * s.rho, ly = Hh * 0.5 * Math.sqrt(1 - 0.6 * s.rho * s.rho) + 0.04;
      const root = H.clone().addScaledVector(X, lx * 1.04).addScaledVector(Y, ly).addScaledVector(Z, lz * 1.04);
      const out = root.clone().sub(H); out.y = 0; if (out.lengthSq() < 1e-4) out.set(Math.sin(s.a), 0, Math.cos(s.a)); out.normalize();
      const dl = s.len / S;
      P.copy(root);
      for (let k = 0; k <= S; k++) {
        const u = k / S;
        if (k > 0) {
          // down by gravity, fanning out from the head, a slow sway
          P.y -= dl; P.addScaledVector(out, dl * spread * (0.5 + s.lay) * Math.min(1, u * 2.2));
          const sw = dl * (0.12 + 0.25 * u) * (1 + gust); P.x += noise1(t * 0.42 + s.sw + u * 1.3) * sw; P.z += noise1(t * 0.36 + s.sw * 1.7 + u) * sw;
          // drape over what it meets: push out of each sphere sideways
          for (const cl of colliders) { const dx = P.x - cl.c.x, dy = P.y - cl.c.y, dz = P.z - cl.c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < cl.r * cl.r) { const h = Math.hypot(dx, dz) || 1e-3, need = Math.sqrt(Math.max(0, cl.r * cl.r - dy * dy)); P.x = cl.c.x + dx / h * (need + 0.02); P.z = cl.c.z + dz / h * (need + 0.02); } }
          // and out of her own head
          { const qx = P.clone().sub(H), ax = qx.dot(X), ay = qx.dot(Y), az = qx.dot(Z), mx = W / 2 + 0.06, my = Hh / 2 + 0.06, mz = D / 2 + 0.06;
            if (Math.abs(ax) < mx && Math.abs(ay) < my && Math.abs(az) < mz) { if (mx - Math.abs(ax) < mz - Math.abs(az)) P.addScaledVector(X, Math.sign(ax || 1) * (mx - Math.abs(ax))); else P.addScaledVector(Z, Math.sign(az || 1) * (mz - Math.abs(az))); } }
          if (P.y < floor + 0.01 * s.lay) { P.y = floor + 0.01 * s.lay; P.addScaledVector(out, dl * 0.6); }   // on the road it spreads
        }
        if (k === 0) T.copy(Y).negate(); else { T.copy(P).sub(prev); if (T.lengthSq() < 1e-7) T.set(0, -1, 0); T.normalize(); }
        prev.copy(P);
        cam.copy(camera).sub(P).normalize(); SIDE.crossVectors(T, cam); if (SIDE.lengthSq() < 1e-6) SIDE.set(1, 0, 0); SIDE.normalize();
        const w = s.w * (1 - 0.8 * u * u) * 0.5;
        for (const sg of [-1, 1]) { pos[vi] = P.x + SIDE.x * w * sg; pos[vi + 1] = P.y + SIDE.y * w * sg; pos[vi + 2] = P.z + SIDE.z * w * sg; nor[vi] = cam.x + Math.sin(s.sw) * 0.4; nor[vi + 1] = cam.y + 0.3 + Math.cos(s.sw * 1.7) * 0.3; nor[vi + 2] = cam.z; vi += 3; }
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
  };
  return mesh;
}

// ---- a few of her strands lying over someone's shoulder, coming down from above the frame ----
export function drapeStrands(parent, o = {}) {
  const N = o.n ?? 9, S = 18, mat = new THREE.MeshStandardMaterial({ color: '#070608', roughness: 0.5, side: THREE.DoubleSide });
  const pos = new Float32Array(N * (S + 1) * 2 * 3), idx = [], geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) * 2 + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx); const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = true; parent.add(mesh);
  const r = rng(o.seed ?? 3), st = []; for (let i = 0; i < N; i++) st.push({ dx: (r() - 0.5) * 0.7, dz: (r() - 0.5) * 0.5, w: 0.05 + r() * 0.05, ph: r() * 10, fall: 0.5 + r() * 0.9 });
  // shoulder: the top of the shoulder (world); fwd: the body's forward; lift 0 = lying on it, 1 = pulled up off it; k: how far the brush has swept them
  mesh.update = ({ shoulder, side, fwd, camera, t, lift = 0, sweep = 0, top = 7 }) => {
    let vi = 0; const cam = v3(), T = v3(), SIDE = v3(), P = v3(), prev = v3();
    for (const s of st) {
      for (let k = 0; k <= S; k++) {
        const u = k / S, from = shoulder.clone().add(v3(s.dx * 0.6 + side.x * 0.4, top, s.dz * 0.6 + side.z * 0.4));
        const on = shoulder.clone().addScaledVector(fwd, s.dz * 0.8).addScaledVector(side, s.dx * 0.5);
        if (u < 0.6) { P.lerpVectors(from, on, u / 0.6); P.y += Math.sin(u / 0.6 * Math.PI) * 0.0; }
        else { const w = (u - 0.6) / 0.4; P.copy(on).addScaledVector(fwd, w * s.fall * (s.dz > 0 ? 1 : -1) * 0.9); P.y -= w * w * s.fall * 0.9; P.addScaledVector(side, w * 0.15); }
        P.x += noise1(t * 0.5 + s.ph + u) * 0.04 * u; P.z += noise1(t * 0.4 + s.ph * 2 + u) * 0.04 * u;
        // lifted and swept off the shoulder
        const k2 = Math.max(lift, sweep) * smooth(0.25, 1, u); P.y += k2 * 0.6 * u; P.addScaledVector(side, sweep * 1.6 * u * u);
        if (k === 0) T.set(0, -1, 0); else { T.copy(P).sub(prev).normalize(); }
        prev.copy(P); cam.copy(camera).sub(P).normalize(); SIDE.crossVectors(T, cam).normalize();
        for (const sg of [-1, 1]) { pos[vi++] = P.x + SIDE.x * s.w * sg; pos[vi++] = P.y + SIDE.y * s.w * sg; pos[vi++] = P.z + SIDE.z * s.w * sg; }
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return mesh;
}

// ---- the white wrap round her legs (in the hips' frame) and the hem of the gown fallen down over her (world) ----
export function legWrap(c, { top, bottom, rTop = 1.05, rBot = 0.55, tie = 0.3 }) {
  // a lathe from the hips (local y = top) past the feet (local y = bottom), creased by noise
  const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16, y = lerp(top, bottom, u), rr = u < 0.88 ? lerp(rTop, rBot, Math.pow(u / 0.88, 0.8)) : lerp(rBot, tie, (u - 0.88) / 0.12); pts.push(new THREE.Vector2(rr, y)); }
  const g = new THREE.LatheGeometry(pts, 28); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.sin(a * 7 + y * 2.1) + 0.03 * Math.sin(a * 13 - y * 4); p.setX(i, x * k); p.setZ(i, z * k * 0.8); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, clothMat()); m.castShadow = true; m.receiveShadow = true; c.hips.add(m); return m;
}
let _cloth = null;
export function clothMat() {
  if (_cloth) return _cloth;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const x = cv.getContext('2d'), r = rng(31);
  x.fillStyle = '#e9e6dc'; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) { const px = r() * 256; const g = x.createLinearGradient(px - 8, 0, px + 8, 0); g.addColorStop(0, 'rgba(160,156,150,0)'); g.addColorStop(0.5, `rgba(150,146,140,${0.25 + r() * 0.3})`); g.addColorStop(1, 'rgba(160,156,150,0)'); x.fillStyle = g; x.fillRect(px - 8, 0, 16, 512); }
  for (let i = 0; i < 25; i++) { x.fillStyle = `rgba(120,110,95,${0.08 + r() * 0.1})`; x.beginPath(); x.ellipse(r() * 256, r() * 512, 10 + r() * 30, 20 + r() * 60, 0, 0, 7); x.fill(); }   // old stains
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  _cloth = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide, emissive: '#cfd6e0', emissiveIntensity: 0.06 });
  return _cloth;
}
// the hem: ragged strips from a ring round her hips, hanging by gravity over her body; update({ hips, X, Z, down, t })
export function fallenHem(parent, o = {}) {
  const N = o.n ?? 44, S = 7, pos = new Float32Array((N + 1) * (S + 1) * 3), uv = new Float32Array((N + 1) * (S + 1) * 2), idx = [], r = rng(o.seed ?? 8), Ls = [];
  for (let i = 0; i <= N; i++) Ls.push((o.len ?? 2.6) * (0.55 + r() * 0.55));
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (let i = 0; i <= N; i++) for (let k = 0; k <= S; k++) { const j = (i * (S + 1) + k) * 2; uv[j] = i / N * 3; uv[j + 1] = k / S; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, clothMat()); m.castShadow = true; m.frustumCulled = false; parent.add(m);
  const w = o.w ?? 1.25, d = o.d ?? 0.85;
  m.update = ({ ring, X, Z, axis, t, gust = 0, reach = 1 }) => {
    // ring: the world centre of the hem's ring; X, Z: the body's sideways and forward axes; axis: from the hips toward the head
    let v = 0;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      for (let k = 0; k <= S; k++) {
        const u = k / S, out = 1 + 0.35 * u + 0.08 * Math.sin(i * 1.7);
        const P = ring.clone().addScaledVector(X, cs * w * out).addScaledVector(Z, sn * d * out).addScaledVector(axis, Ls[i] * u * reach);
        P.x += noise1(t * 0.5 + i * 0.6) * 0.12 * u * (1 + gust); P.z += noise1(t * 0.43 + i) * 0.12 * u * (1 + gust);
        pos[v++] = P.x; pos[v++] = P.y; pos[v++] = P.z;
      }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
// the wrap's tail, tied up to the branch: a twisted cloth band between two world points
export function tieBand(parent) {
  const g = new THREE.CylinderGeometry(0.22, 0.32, 1, 8, 6, true); g.translate(0, 0.5, 0);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.25 * Math.sin(a * 2 + y * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, clothMat()); m.castShadow = true; parent.add(m);
  m.span = (a, b) => { const d = b.clone().sub(a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); };
  return m;
}
