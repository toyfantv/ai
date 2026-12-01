// ep797 (OddTilt remake "How you invented the paper shredder!", bKzsmc6XSmE): the sets and the invention, built in code.
//   room(scene, o)     a closed room (floor, walls, ceiling, a window in the left wall): the sun comes in through the window only,
//                      so it is the room's one shadow-casting key; o: { at, wall, dado, floor, depth, width }
//   lightShaft(o)      a volumetric beam: the window's rectangle swept along the light direction (additive, soft edges, noise)
//   motes(scene, n)    dust in a box (the beam): drifting points, pure in t
//   shredder()         the machine in stages (local origin: the table top under the rollers' centre, rollers along x):
//                      frame (teal posts), two steel rollers, cutter discs, cross teeth (the redesign), the crank, the electric
//                      motor + its reverse switch (on the -x side), the cover with the narrow feeding slot.
//                      m.set({ frame, rollers, discs, teeth, crank, motor, sw, cover, frameIn, rollIn, discIn, teethIn, crankIn,
//                              motorIn, swIn, coverIn, ang, swK, glow, glint, jam })
//   photo(kind)        a printed photo (pixel-art basketball / baseball) made of NS vertical strips, so it can tear in two,
//                      be sliced into strips (spread below a cut line), be taped back together, and be clipped at a cut line
//                      (the chopped part turns into confetti: the caller's particles). p.set({ tear, cutY, spread, clip, taped, crumple })
//   bin()              an open blue metal waste bin with a paper fill level
//   envelope(), stack(n), wallClock(), stumps(), tapeRoll()
import * as THREE from 'three';
import { v3, rng, clamp, lerp, smooth } from './core.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
export function canvasTex(w, h, draw, nearest = false) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; } return t; }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------------------------------------------------------ room
export function room(scene, { at = v3(0, 0, 0), wall = '#e6dccb', dado = '#cbbfa9', floor = '#9a6a45', width = 26, depth = 34, back = -7, H = 11,
  win = { z0: -4.5, z1: 1.5, y0: 3.2, y1: 8.6 } } = {}) {
  const g = new THREE.Group(); g.position.copy(at); scene.add(g);
  // wood planks
  const ft = canvasTex(1024, 1024, (x, W) => {
    const R = rng(21), pw = 64;
    for (let i = 0; i < W / pw; i++) { let y = -R() * 300; while (y < W) { const L = 220 + R() * 360, c = new THREE.Color(floor).offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.08, (R() - 0.5) * 0.09);
      x.fillStyle = '#' + c.getHexString(); x.fillRect(i * pw + 1, y + 1, pw - 2, L - 2);
      for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(40,22,10,${0.06 + R() * 0.08})`; x.lineWidth = 1 + R() * 2; x.beginPath(); const xx = i * pw + 6 + R() * (pw - 12); x.moveTo(xx, y + 4); x.bezierCurveTo(xx + (R() - 0.5) * 10, y + L * 0.3, xx + (R() - 0.5) * 10, y + L * 0.7, xx + (R() - 0.5) * 8, y + L - 4); x.stroke(); }
      x.fillStyle = 'rgba(30,15,5,0.55)'; x.fillRect(i * pw, y, pw, 2); y += L; } }
  });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(width / 9, depth / 9);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(width, depth + 10), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.42 }));
  fl.rotation.x = -Math.PI / 2; fl.position.z = back + (depth + 10) / 2; fl.receiveShadow = true; g.add(fl);
  // wall paint with a faint roller texture
  const wt = canvasTex(512, 512, (x, W) => { x.fillStyle = wall; x.fillRect(0, 0, W, W); const R = rng(4); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '60,50,40'},${0.02 + R() * 0.03})`; x.fillRect(R() * W, R() * W, 2 + R() * 3, 2 + R() * 3); } });
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 1.5);
  const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 }), dm = std(dado, { roughness: 0.6 }), sk = std('#f4efe6', { roughness: 0.5 });
  const zEnd = back + depth;
  box(width, H, 0.4, wm, 0, H / 2, back - 0.2, g);                                    // back wall
  box(0.4, H, depth, wm, width / 2 + 0.2, H / 2, back + depth / 2, g);                // right wall
  box(width, H, 0.4, wm, 0, H / 2, zEnd + 0.2, g);                                    // front wall (behind the cameras)
  box(width + 1, 0.4, depth + 1, std('#f2ede4', { roughness: 0.95 }), 0, H + 0.2, back + depth / 2, g);   // ceiling
  // left wall with the window opening: four pieces around it
  const X = -width / 2 - 0.2;
  box(0.4, H, win.z0 - back, wm, X, H / 2, (back + win.z0) / 2, g);
  box(0.4, H, zEnd - win.z1, wm, X, H / 2, (win.z1 + zEnd) / 2, g);
  box(0.4, win.y0, win.z1 - win.z0, wm, X, win.y0 / 2, (win.z0 + win.z1) / 2, g);
  box(0.4, H - win.y1, win.z1 - win.z0, wm, X, (H + win.y1) / 2, (win.z0 + win.z1) / 2, g);
  // the window frame + muntins (they cast the cross shadows on the floor)
  const wf = std('#f6f3ee', { roughness: 0.45 }), wz = (win.z0 + win.z1) / 2, wy = (win.y0 + win.y1) / 2;
  box(0.5, 0.22, win.z1 - win.z0 + 0.4, wf, X, win.y0, wz, g); box(0.5, 0.22, win.z1 - win.z0 + 0.4, wf, X, win.y1, wz, g);
  box(0.5, win.y1 - win.y0, 0.22, wf, X, wy, win.z0, g); box(0.5, win.y1 - win.y0, 0.22, wf, X, wy, win.z1, g);
  box(0.3, win.y1 - win.y0, 0.12, wf, X, wy, wz, g); box(0.3, 0.12, win.z1 - win.z0, wf, X, wy, wz, g);
  box(0.9, 0.18, win.z1 - win.z0 + 0.8, wf, X + 0.35, win.y0 - 0.1, wz, g);         // sill
  // dado rail, skirting on the back and right walls
  for (const [w, d, x, z] of [[width, 0.12, 0, back + 0.04], [0.12, depth, width / 2 - 0.04, back + depth / 2]]) { box(w, 0.18, d, dm, x, 3.6, z, g); box(w, 0.55, d + 0.04, sk, x, 0.27, z, g); }
  // a faint lower-wall band under the dado (two-tone wall like the reference)
  const lower = new THREE.Mesh(new THREE.PlaneGeometry(width, 3.5), std(new THREE.Color(wall).multiplyScalar(0.9), { roughness: 0.9 })); lower.position.set(0, 1.85, back + 0.01); lower.receiveShadow = true; g.add(lower);
  // a crown moulding line
  box(width, 0.3, 0.3, sk, 0, H - 0.15, back + 0.1, g);
  g.userData = { win: { x: X, ...win }, back, width, H };
  return g;
}

// ------------------------------------------------------------------------------------------------- volumetric light shaft
// corners: the window's 4 corners (world), dir: the light's travel direction (into the room), len: how far it reaches
export function lightShaft(corners, dir, len = 22, { color = '#ffe2b0', amount = 0.16 } = {}) {
  const d = dir.clone().normalize(), N = 4;
  const pos = [], uv = [], idx = [];
  // 4 side quads (ring of the corners) swept along d, plus 3 inner slabs for a fuller core
  const quads = [];
  for (let i = 0; i < N; i++) quads.push([corners[i], corners[(i + 1) % N]]);
  const c = corners.reduce((a, b) => a.clone().add(b), v3()).multiplyScalar(0.25);
  for (const k of [0.33, 0.66]) { quads.push([corners[0].clone().lerp(corners[1], k).lerp(c, 0.0), corners[3].clone().lerp(corners[2], k)]); quads.push([corners[0].clone().lerp(corners[3], k), corners[1].clone().lerp(corners[2], k)]); }
  for (const [a, b] of quads) {
    const o = pos.length / 3;
    for (const [p, u, w] of [[a, 0, 0], [b, 1, 0], [a.clone().addScaledVector(d, len), 0, 1], [b.clone().addScaledVector(d, len), 1, 1]]) { pos.push(p.x, p.y, p.z); uv.push(u, w); }
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { color: { value: new THREE.Color(color) }, amount: { value: amount }, time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform vec3 color; uniform float amount, time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float along = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
        float s = 0.65 + 0.35 * n(vec2(vUv.x * 7.0 + vW.y * 0.3, vUv.y * 3.0 - time * 0.08));
        float a = amount * edge * along * s; if (!(a > 0.0)) a = 0.0;
        gl_FragColor = vec4(color * a, 1.0); }` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 4; m.userData.noAO = true;
  m.set = (t, amt) => { mat.uniforms.time.value = t; mat.uniforms.amount.value = amt; m.visible = amt > 0.001; };
  return m;
}

// ------------------------------------------------------------------------------------------------- dust motes in a beam
export function motes(scene, n = 260, { color = '#fff1d0' } = {}) {
  const tex = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const mat = new THREE.PointsMaterial({ map: tex, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(color).multiplyScalar(1.6), toneMapped: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const S = Array.from({ length: n }, (_, i) => [hash(i), hash(i + 0.31), hash(i + 0.77), hash(i + 0.53) * 6.28]);
  // set(t, origin, a, b, c): points inside the parallelepiped origin + u*a + v*b + w*c (the beam), drifting
  pts.set = (t, o, a, b, c, amt = 1) => {
    pts.visible = amt > 0.01; if (!pts.visible) return;
    S.forEach(([u, v, w, ph], i) => {
      const uu = (u + 0.012 * Math.sin(t * 0.37 + ph)) % 1, vv = ((v + t * 0.006 + 0.01 * Math.sin(t * 0.5 + ph * 2)) % 1 + 1) % 1, ww = (w + 0.01 * Math.cos(t * 0.3 + ph)) % 1;
      const p = o.clone().addScaledVector(a, uu).addScaledVector(b, vv).addScaledVector(c, ww); P.set([p.x, p.y, p.z], i * 3);
    });
    geo.attributes.position.needsUpdate = true; mat.opacity = amt;
  };
  return pts;
}

// --------------------------------------------------------------------------------------------------------- the photos
// pixel-art balls on a coloured ground with a white border (the reference's)
export function photoTex(kind) {
  return canvasTex(26 * 10, 32 * 10, (x, W, H) => {
    const px = 10, bg = kind === 'baseball' ? '#7cc98e' : '#7fb8e6';
    x.fillStyle = '#f7f5f0'; x.fillRect(0, 0, W, H);
    x.fillStyle = bg; x.fillRect(2 * px, 2 * px, 22 * px, 24 * px);
    // a grid circle
    const cx = 13, cy = 14, r = 8.2;
    for (let j = 0; j < 32; j++) for (let i = 0; i < 26; i++) {
      const dx = i + 0.5 - cx, dy = j + 0.5 - cy, d = Math.hypot(dx, dy);
      if (d > r + 0.6) continue;
      let col = null;
      if (d > r - 0.4) col = kind === 'baseball' ? '#5c6a62' : '#3a1d0c';
      else if (kind === 'baseball') { col = '#fbfaf5'; const sx = Math.abs(dx), st = Math.abs(sx - (4.6 + 0.08 * dy * dy)); if (st < 0.55) col = (j % 2) ? '#d7262c' : '#f08a8a'; }
      else { col = '#e8782a'; if (Math.abs(dy) < 0.5 || Math.abs(dx) < 0.5 || Math.abs(Math.hypot(dx - 9.5, dy) - 7) < 0.5 || Math.abs(Math.hypot(dx + 9.5, dy) - 7) < 0.5) col = '#2a1406'; else if (dx + dy < -6) col = '#f49a54'; }
      x.fillStyle = col; x.fillRect(i * px, j * px, px, px);
    }
    x.fillStyle = 'rgba(0,0,0,0.06)'; x.fillRect(2 * px, 26 * px - 3, 22 * px, 3);
  }, true);
}
export const PHOTO_W = 1.3, PHOTO_H = 1.6;
export function photo(kind = 'basketball', { NS = 12, segs = 18 } = {}) {
  const g = new THREE.Group(), tex = photoTex(kind);
  const clip = new THREE.Plane(v3(0, 1, 0), 1e6);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, side: THREE.DoubleSide, clippingPlanes: [clip], emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.08 });
  const strips = [], sw = PHOTO_W / NS;
  for (let i = 0; i < NS; i++) {
    const geo = new THREE.PlaneGeometry(sw, PHOTO_H, 1, segs); const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / NS);
    const m = new THREE.Mesh(geo, mat); m.position.x = -PHOTO_W / 2 + sw * (i + 0.5); m.castShadow = true; m.receiveShadow = true;
    m.userData.base = Float32Array.from(geo.attributes.position.array); g.add(m); strips.push(m);
  }
  // the tape pieces (three across)
  const tm = new THREE.MeshStandardMaterial({ color: '#f0e2a8', roughness: 0.25, transparent: true, opacity: 0.78, clippingPlanes: [clip] });
  const tapes = [[-0.42, 0.1], [0.05, -0.08], [0.48, 0.06]].map(([y, r], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(PHOTO_W * 1.08, 0.2), tm); m.position.set(0, y * PHOTO_H, 0.012); m.rotation.z = r; m.visible = false; g.add(m); m.userData.i = i; return m; });
  g.parts = { strips, tapes, mat, clip };
  g.kind = kind;
  // tear 0..1: the two halves pull apart and tilt; cutY: local y below which strips spread by `spread`; clipW: world y clip (keep above);
  // taped 0..3 (tapes shown, a fraction pops the last one in); crumple 0..1 (a jammed wad); waveAmp: a slight paper wave
  g.set = (o = {}) => {
    const tear = o.tear || 0, sp = o.spread || 0, cy = o.cutY ?? -1e6, cr = o.crumple || 0, wave = o.wave ?? 0.03, t = o.t || 0;
    strips.forEach((m, i) => {
      const left = i < NS / 2, s = left ? -1 : 1, P = m.geometry.attributes.position, B = m.userData.base;
      m.position.set(-PHOTO_W / 2 + sw * (i + 0.5) + s * tear * 0.45, 0, 0); m.rotation.set(0, 0, s * tear * 0.35);
      for (let k = 0; k < P.count; k++) {
        const bx = B[k * 3], by = B[k * 3 + 1];
        const below = Math.max(0, cy - by);
        let x = bx + (i - (NS - 1) / 2) * sp * Math.min(1, below * 1.6), y = by, z = wave * Math.sin(by * 3 + t * 2) + 0.04 * sp * Math.sin(i * 2.1 + by * 6) * Math.min(1, below * 2);
        if (cr > 0) { const h = hash(i * 31 + k); x *= 1 - 0.55 * cr; y *= 1 - 0.5 * cr; z += cr * 0.35 * (h - 0.5) + cr * 0.2 * Math.sin(by * 9 + i); }
        P.setXYZ(k, x, y, z);
      }
      P.needsUpdate = true; m.geometry.computeVertexNormals();
    });
    tapes.forEach((m, i) => { const k = clamp((o.taped || 0) - i); m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), 1, 1); m.position.x = -PHOTO_W * 0.54 * (1 - k); });
    clip.constant = o.clipW != null ? -o.clipW : 1e6; clip.normal.set(0, 1, 0);
  };
  g.set({});
  return g;
}

// --------------------------------------------------------------------------------------------------------- the bin
export function bin({ r0 = 0.5, r1 = 0.68, h = 0.95 } = {}) {
  const g = new THREE.Group(), prof = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20; prof.push(new THREE.Vector2(lerp(r0, r1, u), u * h)); }
  prof.push(new THREE.Vector2(r1 + 0.05, h + 0.02), new THREE.Vector2(r1 + 0.05, h + 0.07), new THREE.Vector2(r1 - 0.03, h + 0.07));
  const m = std('#34507a', { metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), m); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  const base = new THREE.Mesh(new THREE.CircleGeometry(r0, 40), std('#22344f')); base.rotation.x = -Math.PI / 2; base.position.y = 0.02; g.add(base);
  // fill: shredded paper level (a lumpy disc), set(fill 0..1)
  const ftex = canvasTex(256, 256, (x, W) => { x.fillStyle = '#e9e6de'; x.fillRect(0, 0, W, W); const R = rng(8); const cols = ['#e8782a', '#7fb8e6', '#7cc98e', '#fbfaf5', '#d7262c', '#f7f5f0']; for (let i = 0; i < 900; i++) { x.save(); x.translate(R() * W, R() * W); x.rotate(R() * 6.3); x.fillStyle = cols[i % cols.length]; x.fillRect(-6, -3, 12 + R() * 8, 6); x.restore(); } });
  const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.8 })); fill.rotation.x = -Math.PI / 2; fill.receiveShadow = true; g.add(fill);
  g.h = h; g.r1 = r1; g.r0 = r0;
  g.set = (f = 0) => { fill.visible = f > 0.01; const y = 0.05 + f * (h - 0.15); fill.position.y = y; fill.scale.setScalar(lerp(r0, r1, y / h) - 0.03); };
  g.set(0);
  return g;
}

// ------------------------------------------------------------------------------------------------------ the shredder
export const SH = { PX: 1.1, RY: 1.4, RZ: 0.15, RR: 0.11, DR: 0.25, ND: 11 };
export function shredder() {
  const g = new THREE.Group(), { PX, RY, RZ, RR, DR, ND } = SH;
  const teal = std('#2f9e93', { roughness: 0.45 }), tealD = std('#237a72', { roughness: 0.5 }), steel = std('#c3ccd6', { metalness: 0.9, roughness: 0.22 }), steelD = std('#7d8894', { metalness: 0.85, roughness: 0.3 });
  const blade = std('#eef2f6', { metalness: 1, roughness: 0.12 });
  // frame: two posts with feet, a top bar
  const frame = new THREE.Group(); g.add(frame);
  for (const s of [-1, 1]) { box(0.2, RY + 0.42, 0.55, teal, s * PX, (RY + 0.42) / 2, 0, frame); box(0.34, 0.14, 1.1, tealD, s * PX, 0.07, 0, frame); box(0.26, 0.26, 0.26, steelD, s * PX, RY, RZ, frame).scale.set(1, 1, 1); }
  box(2 * PX + 0.22, 0.12, 0.14, teal, 0, RY + 0.3, -0.25, frame);
  // rollers (each a group that spins about x)
  const rollers = new THREE.Group(); g.add(rollers);
  const rolls = [], discs = [], teeth = [];
  const L = 2 * PX - 0.24;
  for (const s of [-1, 1]) {
    const r = new THREE.Group(); r.position.set(0, RY, s * RZ); rollers.add(r); rolls.push(r);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, L + 0.3, 28), steel); shaft.rotation.z = Math.PI / 2; shaft.castShadow = true; r.add(shaft);
    const dg = new THREE.Group(); r.add(dg); discs.push(dg);
    const tg = new THREE.Group(); r.add(tg); teeth.push(tg);
    for (let i = 0; i < ND; i++) {
      const x = -L / 2 + 0.12 + i * (L - 0.24) / (ND - 1) + (s > 0 ? (L - 0.24) / (ND - 1) / 2 : 0);
      if (x > L / 2 - 0.05) continue;
      const d = new THREE.Mesh(new THREE.CylinderGeometry(DR, DR, 0.045, 36), blade); d.rotation.z = Math.PI / 2; d.position.x = x; d.castShadow = true; dg.add(d);
      // cross teeth: hooked blades around the rim (the redesign)
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + i * 0.4; const tb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.2), blade); tb.position.set(x, Math.cos(a) * (DR + 0.05), Math.sin(a) * (DR + 0.05)); tb.rotation.x = -a; tb.castShadow = true; tb.userData.i = i; tg.add(tb); }
    }
  }
  // the crank on the +x post
  const crank = new THREE.Group(); crank.position.set(PX + 0.16, RY, RZ); g.add(crank);
  { const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 20), steelD); hub.rotation.z = Math.PI / 2; crank.add(hub);
    const arm = box(0.08, 0.62, 0.1, steelD, 0.08, -0.31, 0, crank); arm.castShadow = true;
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 14), std('#c8302c', { roughness: 0.4 })); hd.rotation.z = Math.PI / 2; hd.position.set(0.28, -0.6, 0); hd.castShadow = true; crank.add(hd); }
  // the electric motor on the -x side: a yellow drum with black coil bands on a stand, a cable, the reverse switch on top
  const motor = new THREE.Group(); motor.position.set(-PX - 0.75, 0, RZ); g.add(motor);
  const yel = std('#f2c230', { roughness: 0.35, metalness: 0.15 }), blk = std('#1b1c1f', { roughness: 0.6 });
  box(0.42, RY - 0.25, 0.42, blk, 0, (RY - 0.25) / 2, 0, motor); box(0.8, 0.1, 0.8, blk, 0, 0.05, 0, motor);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 36), yel); drum.rotation.z = Math.PI / 2; drum.position.y = RY; drum.castShadow = true; motor.add(drum);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 8, 36), blk); b.rotation.y = Math.PI / 2; b.position.set(-0.3 + i * 0.2, RY, 0); motor.add(b); }
  const coilGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.92, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.8, 2.2), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  coilGlow.rotation.z = Math.PI / 2; coilGlow.position.y = RY; motor.add(coilGlow);
  const shaftM = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 14), steelD); shaftM.rotation.z = Math.PI / 2; shaftM.position.set(0.6, RY, 0); motor.add(shaftM);
  { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(v3(-0.45 - u * 1.4, RY - 0.1 - Math.sin(u * Math.PI * 0.5) * (RY - 0.15) + 0.05 * Math.sin(u * 9), -0.2 * u)); }
    const cab = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 8), blk); cab.castShadow = true; motor.add(cab); }
  const sw = new THREE.Group(); sw.position.set(0, RY + 0.42, 0); motor.add(sw);
  box(0.26, 0.12, 0.2, blk, 0, 0.04, 0, sw);
  const lever = new THREE.Group(); sw.add(lever); box(0.04, 0.26, 0.04, steelD, 0, 0.13, 0, lever);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), std('#d8262a', { roughness: 0.3 })); knob.position.y = 0.27; knob.castShadow = true; lever.add(knob);
  // the cover with the narrow feeding slot: a teal box over the rollers, a gold slot rim
  const cover = new THREE.Group(); g.add(cover);
  { const cw = 2 * PX + 0.5, ch = 0.8, cd = 0.9, cyy = RY + 0.02;
    const top = 0.1, slotW = 1.55, slotD = 0.09;
    box(cw, top, (cd - slotD) / 2, teal, 0, cyy + ch / 2, -(cd + slotD) / 4, cover); box(cw, top, (cd - slotD) / 2, teal, 0, cyy + ch / 2, (cd + slotD) / 4, cover);
    box((cw - slotW) / 2, top, slotD, teal, -(cw + slotW) / 4, cyy + ch / 2, 0, cover); box((cw - slotW) / 2, top, slotD, teal, (cw + slotW) / 4, cyy + ch / 2, 0, cover);
    for (const s of [-1, 1]) { box(cw, ch, 0.08, teal, 0, cyy + 0.04, s * cd / 2, cover); box(0.08, ch, cd, teal, s * cw / 2, cyy + 0.04, 0, cover); }
    const gold = std('#e2b544', { metalness: 0.85, roughness: 0.25 });
    box(slotW + 0.14, 0.05, 0.05, gold, 0, cyy + ch / 2 + 0.07, -slotD / 2 - 0.025, cover); box(slotW + 0.14, 0.05, 0.05, gold, 0, cyy + ch / 2 + 0.07, slotD / 2 + 0.025, cover);
    box(0.05, 0.05, slotD + 0.1, gold, -slotW / 2 - 0.05, cyy + ch / 2 + 0.07, 0, cover); box(0.05, 0.05, slotD + 0.1, gold, slotW / 2 + 0.05, cyy + ch / 2 + 0.07, 0, cover);
    cover.userData.topY = cyy + ch / 2 + 0.05; }
  // glint
  const gt = canvasTex(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(64, 0); x.lineTo(69, 59); x.lineTo(128, 64); x.lineTo(69, 69); x.lineTo(64, 128); x.lineTo(59, 69); x.lineTo(0, 64); x.lineTo(59, 59); x.fill(); });
  const glints = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.4) })); s.renderOrder = 6; s.visible = false; g.add(s); return s; });
  g.parts = { frame, rollers, rolls, discs, teeth, crank, motor, sw, lever, cover, coilGlow, glints, drum };
  const k = (u) => clamp(u ?? 1);
  g.set = (o = {}) => {
    frame.visible = !!o.frame; rollers.visible = !!o.rollers; crank.visible = !!o.crank; motor.visible = !!o.motor; sw.visible = !!o.sw && !!o.motor; cover.visible = !!o.cover;
    discs.forEach((d) => { d.visible = !!o.discs; d.children.forEach((m, i) => { const q = clamp(k(o.discIn) * 1.8 - i * 0.07); m.scale.set(1, Math.max(0.001, q), Math.max(0.001, q)); }); });
    teeth.forEach((tg) => { tg.visible = !!o.teeth && !!o.discs; tg.children.forEach((m) => { const q = clamp(k(o.teethIn) * 1.8 - m.userData.i * 0.07); m.scale.setScalar(Math.max(0.001, q < 1 ? q * (1 + 0.4 * Math.sin(q * Math.PI)) : 1)); }); });
    frame.position.y = -3.2 * (1 - k(o.frameIn)) ** 2; frame.scale.y = lerp(0.3, 1, k(o.frameIn));
    rollers.position.x = 3.6 * (1 - k(o.rollIn)) ** 2;
    const a = o.ang || 0; rolls[0].rotation.x = a; rolls[1].rotation.x = -a * 1.0 + 0.3;
    crank.rotation.x = a; crank.position.x = PX + 0.16 + 1.5 * (1 - k(o.crankIn)) ** 2;
    motor.position.x = -PX - 0.75 - 3.5 * (1 - k(o.motorIn)) ** 2; motor.position.y = 0;
    sw.scale.setScalar(Math.max(0.001, k(o.swIn) < 1 ? k(o.swIn) * (1 + 0.5 * Math.sin(k(o.swIn) * Math.PI)) : 1)); lever.rotation.z = lerp(0.5, -0.5, clamp(o.swK || 0));
    coilGlow.material.opacity = clamp(o.glow || 0) * 0.55;
    cover.position.y = 4.5 * (1 - k(o.coverIn)) ** 2;
    const gl = o.glint || []; glints.forEach((s, i) => { const q = gl[i]; s.visible = !!q && q.k > 0.01; if (s.visible) { s.position.copy(q.at); s.scale.setScalar(0.9 * q.k); s.material.rotation = q.rot || 0; } });
  };
  // world points
  g.nip = () => g.localToWorld(v3(0, RY, 0));                     // the gap between the rollers
  g.handle = () => { g.updateMatrixWorld(true); return crank.localToWorld(v3(0.28, -0.6, 0)); };
  g.switchKnob = () => { g.updateMatrixWorld(true); return knob.getWorldPosition(v3()); };
  g.slot = () => g.localToWorld(v3(0, cover.userData.topY + 0.05, 0));
  g.set({});
  return g;
}

// ----------------------------------------------------------------------------------------------------- small props
export function envelope() {
  const g = new THREE.Group(), kraft = std('#d9b98a', { roughness: 0.85 });
  const b = box(0.95, 0.62, 0.035, kraft, 0, 0, 0, g);
  const tex = canvasTex(256, 172, (x, W, H) => { x.fillStyle = '#d9b98a'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(120,80,40,0.45)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(W / 2, H * 0.58); x.lineTo(W, 0); x.stroke(); x.fillStyle = '#c9302c'; x.fillRect(W - 46, 12, 30, 36); x.fillStyle = '#f5e9d2'; x.fillRect(40, H - 60, 110, 10); x.fillRect(40, H - 42, 80, 10); });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.62), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); face.position.z = 0.019; g.add(face);
  const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.019; g.add(back);
  void b; return g;
}
// a stack of n photos (the top one shows): w x d footprint, each 0.02 thick
export function stack(n = 30, kind = 'basketball') {
  const g = new THREE.Group(), h = n * 0.022;
  const side = canvasTex(64, 256, (x, W, H) => { x.fillStyle = '#f2efe8'; x.fillRect(0, 0, W, H); for (let i = 0; i < H; i += 3) { x.fillStyle = `rgba(0,0,0,${0.05 + hash(i) * 0.1})`; x.fillRect(0, i, W, 1); } });
  side.wrapT = THREE.RepeatWrapping; side.repeat.set(1, n / 40);
  const sm = new THREE.MeshStandardMaterial({ map: side, roughness: 0.8 }), tm = new THREE.MeshStandardMaterial({ map: photoTex(kind), roughness: 0.4 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(PHOTO_W, h, PHOTO_H), [sm, sm, tm, sm, sm, sm]); m.position.y = h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
  g.h = h; return g;
}
export function wallClock(r = 0.75) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 10, 48), std('#3b3f46', { metalness: 0.4, roughness: 0.35 })); g.add(rim);
  const ft = canvasTex(256, 256, (x, W) => { x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, W); x.fillStyle = '#26282c'; for (let i = 0; i < 12; i++) { x.save(); x.translate(W / 2, W / 2); x.rotate(i / 12 * Math.PI * 2); x.fillRect(-3, -W * 0.46, 6, i % 3 ? 14 : 26); x.restore(); } });
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.4 })); face.position.z = -0.01; g.add(face);
  const hand = (len, w, col) => { const p = new THREE.Group(); const m = box(w, len, 0.02, std(col), 0, len / 2 - 0.06, 0.02, p); m.castShadow = false; g.add(p); return p; };
  const hh = hand(r * 0.5, 0.06, '#1d1e22'), mh = hand(r * 0.78, 0.04, '#1d1e22'), sh = hand(r * 0.85, 0.02, '#d8262a'); sh.position.z = 0.01;
  g.set = (hours) => { mh.rotation.z = -hours * Math.PI * 2; hh.rotation.z = -hours / 12 * Math.PI * 2; sh.rotation.z = -hours * 60 * Math.PI * 2; };
  g.set(4.25); return g;
}
export function tapeRoll() {
  const g = new THREE.Group();
  const prof = [new THREE.Vector2(0.12, -0.09), new THREE.Vector2(0.24, -0.09), new THREE.Vector2(0.24, 0.09), new THREE.Vector2(0.12, 0.09)];
  const t = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), std('#e8d58e', { roughness: 0.3, transparent: true, opacity: 0.92 })); t.rotation.x = Math.PI / 2; t.castShadow = true; g.add(t);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.19, 24, 1, true), std('#b89a6a', { side: THREE.DoubleSide })); core.rotation.x = Math.PI / 2; g.add(core);
  return g;
}
// stumps for an arm pivot: a sleeve-coloured stub with a red cut (fresh) or white bandage wraps
export function stump(sleeve = '#2d4d8a') {
  const g = new THREE.Group();
  const stub = box(0.98, 0.42, 1.0, std(sleeve, { roughness: 0.8 }), 0, -0.16, 0, g);
  const cut = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 20), std('#b3121f', { roughness: 0.35 })); cut.position.y = -0.38; g.add(cut);
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), std('#f4ecd8')); bone.position.y = -0.4; g.add(bone);
  const band = new THREE.Group(); g.add(band);
  const bm = std('#fbfaf7', { roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.08 });
  for (let i = 0; i < 3; i++) { const b = box(1.04 - i * 0.02, 0.16, 1.06 - i * 0.02, bm, 0, -0.2 - i * 0.11, 0, band); b.rotation.y = 0.1 * (i % 2 ? 1 : -1); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bm); cap.position.y = -0.42; cap.scale.y = 0.5; cap.castShadow = true; band.add(cap);
  g.set = (bandaged) => { band.visible = !!bandaged; cut.visible = !bandaged; bone.visible = !bandaged; };
  g.set(false); void stub; return g;
}

// a work table: a thick wood top on dark steel legs with a shelf rail (the reference's), top at h, centred on x/z
export function workTable(w = 5.6, d = 2.3, h = 1.75, { top = '#b98a5c', legs = '#3d4148' } = {}) {
  const g = new THREE.Group();
  const tt = canvasTex(512, 256, (x, W, H) => { x.fillStyle = top; x.fillRect(0, 0, W, H); const R = rng(17); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(70,40,20,${0.05 + R() * 0.1})`; x.lineWidth = 1 + R() * 2; x.beginPath(); const y = R() * H; x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y + (R() - 0.5) * 20, W * 0.7, y + (R() - 0.5) * 20, W, y + (R() - 0.5) * 10); x.stroke(); } for (let i = 1; i < 4; i++) { x.fillStyle = 'rgba(40,20,8,0.35)'; x.fillRect(0, i * H / 4, W, 2); } });
  const tm = new THREE.MeshStandardMaterial({ map: tt, roughness: 0.45 }), lm = std(legs, { metalness: 0.6, roughness: 0.35 });
  box(w, 0.14, d, tm, 0, h - 0.07, 0, g);
  box(w - 0.3, 0.16, 0.08, lm, 0, h - 0.22, d / 2 - 0.2, g); box(w - 0.3, 0.16, 0.08, lm, 0, h - 0.22, -d / 2 + 0.2, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.14, h - 0.14, 0.14, lm, sx * (w / 2 - 0.2), (h - 0.14) / 2, sz * (d / 2 - 0.2), g);
  for (const sx of [-1, 1]) box(0.08, 0.08, d - 0.4, lm, sx * (w / 2 - 0.2), 0.35, 0, g);
  box(w - 0.4, 0.08, 0.08, lm, 0, 0.35, -d / 2 + 0.2, g);
  return g;
}
