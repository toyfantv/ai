// ep790 (OddTilt remake "How you invented the meat tenderizer!", 0QDool_4wRI): the set and the invention.
//   patioSet(scene)  a back-yard patio: grey brick pavers, a cedar board fence, two cooling towers behind it (OddTilt's
//                    backdrop gag), olive trees (Polyfork, LICENCE_ep721.md) and a planter strip; code-built here
//   mallet()         the tenderizer in stages, built in code: a steel head, a handle, the teeth (5 x 5 pyramids on the +z
//                    face), the smooth plate (-z face), the rubber grip. Local frame: origin = the grip end of the handle,
//                    +y up the handle to the head's centre (y = L), strike faces along +z (teeth) / -z (smooth).
//                    m.set({ head, handle, teeth, smooth, grip, headIn, handleIn, teethIn, smoothIn, gripIn, glint })
//   steak()          a raw steak (fat rim + marbled red top) that can show the teeth's dent grid, tear into pieces and
//                    flatten: s.set({ dents, tear, flat, squash, t })
//   bits(scene)      small instanced chunks thrown with gravity, landing on a floor height (pure in t)
//   zzz(scene)       floating "Z"s (sprites)
//   meatString()     a stretchy strand of meat between two points (a sagging tube, rebuilt per frame)
// Cooling towers and the fence: the same shapes as engine/nuke751.js (copied, not imported: they're private there).
import * as THREE from 'three';
import { v3, rng, clamp, lerp, smooth } from './core.js';
import { S } from './shadowtown.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function coolingTower(h, r) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, y = u * h; const w = r * (0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2); pts.push(new THREE.Vector2(w, y)); }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), std('#d9d3c8', { roughness: 0.92, side: THREE.DoubleSide }));
  shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  const top = pts[pts.length - 1].x;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(top, h * 0.008, 6, 72), std('#c9c3b8')); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(top * 0.99, 48), std('#4a4844', { roughness: 1 })); inner.rotation.x = -Math.PI / 2; inner.position.y = h * 0.86; g.add(inner);
  for (const u of [0.18, 0.5]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h * 0.012, 72, 1, true), std('#cdc6ba')); const w = r * (0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2) + 0.08; b.scale.set(w, 1, w); b.position.y = u * h; g.add(b); }
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(pts[0].x * 1.01, pts[0].x * 1.03, h * 0.05, 48, 1, true), std('#5d5953')); legs.position.y = h * 0.025; g.add(legs);
  g.userData.h = h; g.userData.top = top;
  return g;
}

// a cedar board fence along x at z (boards on the camera side), H units high
function boardFence(x0, x1, z, H, parent) {
  const g = new THREE.Group(), bw = 0.62;
  const n = Math.ceil((x1 - x0) / bw);
  const boards = new THREE.InstancedMesh(new THREE.BoxGeometry(bw * 0.95, H, 0.14), std('#c98d58', { roughness: 0.85 }), n);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = x0 + bw * (i + 0.5), dh = ((Math.sin(i * 12.9898) * 43758.5) % 1) * 0.12;
    m.makeTranslation(x, H / 2 + dh * 0.3, z); boards.setMatrixAt(i, m);
    boards.setColorAt(i, c.set('#c98d58').multiplyScalar(0.82 + 0.22 * Math.abs(Math.sin(i * 7.31))));
  }
  boards.castShadow = true; boards.receiveShadow = true; g.add(boards);
  for (const y of [0.22, 0.78]) box(x1 - x0, 0.36, 0.16, std('#a8744a'), (x0 + x1) / 2, y * H, z - 0.15, g);
  for (let x = x0; x <= x1 + 0.01; x += 7.5) box(0.42, H + 0.2, 0.42, std('#8f6240'), x, (H + 0.2) / 2, z - 0.3, g);
  parent.add(g); return g;
}

// ---------------- the set ----------------
export function patioSet(scene, pf) {
  const g = new THREE.Group(); scene.add(g);
  // grey brick pavers (stretcher bond, a little colour noise and joints)
  const tx = canvasTex(1024, 1024, (x, W) => {
    x.fillStyle = '#8d8a86'; x.fillRect(0, 0, W, W);
    const R = rng(11), bw = 128, bh = 64;
    for (let j = 0; j < W / bh; j++) for (let i = -1; i < W / bw + 1; i++) {
      const ox = (j % 2) * bw / 2, v = 120 + R() * 38 | 0, w = R() < 0.5 ? 0 : 6;
      x.fillStyle = `rgb(${v + w},${v + w - 2},${v - 4})`; x.fillRect(i * bw + ox + 3, j * bh + 3, bw - 6, bh - 6);
      for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(${R() < 0.5 ? '40,40,40' : '230,230,225'},${0.05 + R() * 0.08})`; x.fillRect(i * bw + ox + 3 + R() * (bw - 8), j * bh + 3 + R() * (bh - 8), 2, 2); }
    }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(26, 26);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // the fence behind (z = -16) and down both sides
  const FZ = -16, H = 7.2;
  boardFence(-70, 70, FZ, H, g);
  { const sg = new THREE.Group(); boardFence(-16, 40, 0, H, sg); sg.rotation.y = -Math.PI / 2; sg.position.set(-26, 0, 0); g.add(sg);
    const sg2 = new THREE.Group(); boardFence(-40, 16, 0, H, sg2); sg2.rotation.y = Math.PI / 2; sg2.position.set(26, 0, 0); g.add(sg2); }
  // a low concrete planter strip along the back fence, with shrubs
  const plan = std('#b9b6b0', { roughness: 0.9 }), soil = std('#5e4632', { roughness: 1 }), leaf = std('#4f7d3a', { roughness: 0.85 }), leaf2 = std('#5f8f43', { roughness: 0.85 });
  box(50, 1.1, 1.8, plan, 0, 0.55, FZ + 1.3, g); box(49.4, 0.12, 1.4, soil, 0, 1.11, FZ + 1.3, g);
  const R = rng(5);
  for (let i = 0; i < 16; i++) { const x = -23 + i * 3.1 + R() * 0.8; const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 + R() * 0.35, 1), R() < 0.5 ? leaf : leaf2); s.position.set(x, 1.6 + R() * 0.2, FZ + 1.3); s.scale.y = 1.25; s.castShadow = true; g.add(s); }
  // two benches on the patio far side (simple slats)
  const wood = std('#a3764c', { roughness: 0.8 }), steel = std('#5c6066', { metalness: 0.6, roughness: 0.4 });
  for (const bx of [-14, 13]) { box(5, 0.22, 1.3, wood, bx, 1.5, FZ + 4.2, g); for (const sx of [-2.1, 2.1]) box(0.25, 1.5, 1.1, steel, bx + sx, 0.75, FZ + 4.2, g); }
  // trees over the fence
  const trees = [];
  if (pf) for (const [x, z, s] of [[-38, -26, 0.9], [-24, -30, 0.75], [26, -27, 0.85], [40, -31, 0.8], [-48, -8, 0.8], [46, 4, 0.85]]) { const t = pf('olive-tree-3cb4a4', { x, z, ry: x * 0.3, s }); g.add(t); trees.push(t); }
  // the cooling towers behind the fence, just off centre (as the reference frames them over the fence)
  const towers = [coolingTower(64, 17), coolingTower(60, 16)];
  towers[0].position.set(-20, 0, -170); towers[1].position.set(22, 0, -185);
  towers.forEach((t) => g.add(t));
  return { group: g, ground, towers, fenceZ: FZ };
}

// ---------------- the tenderizer ----------------
export function mallet({ L = 1.75, hs = 0.78 } = {}) {
  const g = new THREE.Group();
  const steel = std('#b9c1cc', { metalness: 0.92, roughness: 0.22 }), steelD = std('#8d96a3', { metalness: 0.9, roughness: 0.3 });
  const rub = std('#17181b', { roughness: 0.7 });
  // the head: a bevelled steel block, its strike faces along z
  const head = new THREE.Group(); g.add(head);
  { const sh = new THREE.Shape(); const a = hs / 2, r = 0.07; sh.moveTo(-a + r, -a); sh.lineTo(a - r, -a); sh.quadraticCurveTo(a, -a, a, -a + r); sh.lineTo(a, a - r); sh.quadraticCurveTo(a, a, a - r, a); sh.lineTo(-a + r, a); sh.quadraticCurveTo(-a, a, -a, a - r); sh.lineTo(-a, -a + r); sh.quadraticCurveTo(-a, -a, -a + r, -a);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: hs * 0.86, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2 }); eg.translate(0, 0, -hs * 0.43);
    const m = new THREE.Mesh(eg, steel); m.castShadow = true; m.receiveShadow = true; head.add(m);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.16, 20), steelD); collar.position.y = -hs / 2 - 0.05; collar.castShadow = true; head.add(collar); }
  head.position.y = L;
  // the teeth: 5 x 5 four-sided pyramids on the +z face
  const teeth = new THREE.Group(); head.add(teeth);
  const tGeo = new THREE.ConeGeometry(0.085, 0.13, 4); tGeo.rotateX(Math.PI / 2); tGeo.rotateZ(Math.PI / 4); tGeo.translate(0, 0, 0.065);
  const toothList = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(tGeo, steel); m.position.set((i - 2) * hs * 0.19, (j - 2) * hs * 0.19, hs * 0.43 + 0.035); m.castShadow = true; teeth.add(m); toothList.push(m); }
  // the smooth plate on the -z face
  const smoothP = new THREE.Mesh(new THREE.CylinderGeometry(hs * 0.47, hs * 0.5, 0.08, 4, 1), std('#d6dce4', { metalness: 1, roughness: 0.08 }));
  smoothP.rotation.x = Math.PI / 2; smoothP.rotation.y = Math.PI / 4; smoothP.position.z = -hs * 0.43 - 0.07; smoothP.castShadow = true; head.add(smoothP);
  // the handle: a steel rod with a cap
  const handle = new THREE.Group(); g.add(handle);
  { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, L - hs / 2, 20), steel); rod.position.y = (L - hs / 2) / 2; rod.castShadow = true; handle.add(rod);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), steelD); cap.scale.y = 0.6; handle.add(cap); }
  // the rubber grip: a ribbed black sleeve over the lower 55% of the handle
  const grip = new THREE.Group(); g.add(grip);
  { const gl = L * 0.55, prof = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40; prof.push(new THREE.Vector2(0.125 + 0.018 * Math.max(0, Math.sin(u * Math.PI * 14)) - (u < 0.05 ? (0.05 - u) * 0.6 : 0), u * gl)); }
    const sl = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), rub); sl.castShadow = true; grip.add(sl);
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rub); end.rotation.x = Math.PI; grip.add(end); }
  // a glint sprite (star) on the head
  const gt = canvasTex(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(64, 0); x.lineTo(70, 58); x.lineTo(128, 64); x.lineTo(70, 70); x.lineTo(64, 128); x.lineTo(58, 70); x.lineTo(0, 64); x.lineTo(58, 58); x.fill(); });
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(2.2, 2.2, 2.4) }));
  glint.position.set(hs * 0.3, hs * 0.3, hs * 0.5); glint.renderOrder = 6; head.add(glint);
  g.parts = { head, handle, teeth, smoothP, grip, glint, toothList };
  g.L = L; g.hs = hs;
  g.set = (o = {}) => {
    head.visible = !!o.head; handle.visible = !!o.handle; teeth.visible = !!o.teeth && !!o.head; smoothP.visible = !!o.smooth && !!o.head; grip.visible = !!o.grip;
    // pieces arriving (0..1: 1 = home): the head drops in, the handle slides up into it, teeth pop one by one, plate and grip slide
    const k = (u) => clamp(u ?? 1);
    head.position.set(0, L + 2.4 * (1 - k(o.headIn)) ** 2, 0); head.scale.setScalar(lerp(0.6, 1, k(o.headIn)));
    handle.position.set(0, -2.2 * (1 - k(o.handleIn)) ** 2, 0);
    toothList.forEach((m, i) => { const d = clamp(k(o.teethIn) * 1.6 - (i % 5 + Math.floor(i / 5)) * 0.075); m.scale.setScalar(d < 1 ? Math.max(0.001, d * (1 + 0.5 * Math.sin(d * Math.PI))) : 1); });
    smoothP.position.z = -hs * 0.43 - 0.07 - 1.6 * (1 - k(o.smoothIn)) ** 2;
    grip.position.y = -1.6 * (1 - k(o.gripIn)) ** 2;
    glint.visible = (o.glint || 0) > 0.01; glint.scale.setScalar(0.9 * (o.glint || 0)); glint.material.rotation = (o.glintRot || 0);
  };
  // world points: the head's centre, a strike face's centre (+1 teeth / -1 smooth)
  g.headC = () => g.localToWorld(v3(0, L, 0));
  g.face = (sg = 1) => g.localToWorld(v3(0, L, sg * (hs * 0.43 + 0.12)));
  return g;
}

// ---------------- the steak ----------------
// a steak outline (a rounded T-bone-less sirloin), in its local XZ, ~2.0 x 1.4, top at y = th
const OUT = [[-1.0, -0.15], [-0.92, -0.5], [-0.55, -0.68], [0.05, -0.66], [0.6, -0.6], [0.95, -0.35], [1.02, 0.05], [0.88, 0.42], [0.45, 0.62], [-0.15, 0.6], [-0.6, 0.5], [-0.9, 0.28]];
function shapeOf(pts, s = 1, ox = 0, oz = 0) { const sh = new THREE.Shape(); const P = pts.map(([x, z]) => new THREE.Vector2(x * s + ox, -(z * s + oz))); sh.setFromPoints(P.concat([P[0]])); return new THREE.Shape(new THREE.SplineCurve(P.concat([P[0]])).getSpacedPoints(64)); }
export function steak({ th = 0.24 } = {}) {
  const g = new THREE.Group(), R = rng(3);
  const mtex = (dents) => canvasTex(512, 512, (x, W) => {
    const gr = x.createRadialGradient(W * 0.45, W * 0.45, 10, W / 2, W / 2, W * 0.6); gr.addColorStop(0, '#d84a4f'); gr.addColorStop(1, '#b8323c'); x.fillStyle = gr; x.fillRect(0, 0, W, W);
    const r2 = rng(9); x.strokeStyle = 'rgba(255,228,222,0.75)'; x.lineCap = 'round';
    for (let i = 0; i < 9; i++) { x.lineWidth = 3 + r2() * 7; x.beginPath(); let px = r2() * W, py = r2() * W; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r2() - 0.5) * 120; py += (r2() - 0.3) * 60; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,${200 + r2() * 40 | 0},${200 + r2() * 30 | 0},${0.15 + r2() * 0.2})`; x.beginPath(); x.arc(r2() * W, r2() * W, 1 + r2() * 3, 0, 7); x.fill(); }
    if (dents) { for (let i = 0; i < 22; i++) for (let j = 0; j < 22; j++) { const cx = 20 + i * 22.5, cy = 20 + j * 22.5; x.fillStyle = 'rgba(95,10,22,0.55)'; x.beginPath(); x.arc(cx, cy, 5.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,170,170,0.35)'; x.beginPath(); x.arc(cx - 2, cy - 2, 2.5, 0, 7); x.fill(); } }
  });
  const tA = mtex(false), tB = mtex(true);
  for (const t of [tA, tB]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  const fat = std('#f3ded6', { roughness: 0.55 }), red = new THREE.MeshStandardMaterial({ map: tA, roughness: 0.42, color: '#ffffff' });
  const uvXZ = (geo, s = 0.48) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) * s + 0.5, p.getY(k) * s + 0.5); };
  const whole = new THREE.Group(); g.add(whole);
  { const fg = new THREE.ExtrudeGeometry(shapeOf(OUT), { depth: th * 0.9, bevelEnabled: true, bevelThickness: th * 0.1, bevelSize: 0.06, bevelSegments: 3, curveSegments: 6 }); fg.rotateX(-Math.PI / 2);
    const fm = new THREE.Mesh(fg, fat); fm.castShadow = true; fm.receiveShadow = true; whole.add(fm);
    const rg = new THREE.ShapeGeometry(shapeOf(OUT, 0.86, -0.04, 0.02), 6); uvXZ(rg); rg.rotateX(-Math.PI / 2); const rm = new THREE.Mesh(rg, red); rm.position.y = th + 0.004; rm.receiveShadow = true; whole.add(rm); }
  // the pieces: 8 blobs cut from the steak's area, each with its home and a scatter target (local)
  const pieces = [], PC = [[-0.6, -0.3], [-0.1, -0.4], [0.45, -0.35], [0.75, 0.05], [0.35, 0.35], [-0.2, 0.25], [-0.65, 0.15], [0.1, -0.02]];
  const pMat = new THREE.MeshStandardMaterial({ map: tA, roughness: 0.42 });
  PC.forEach(([x, z], i) => {
    const n = 9, r = 0.24 + R() * 0.06, pts = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283; pts.push([Math.cos(a) * r * (0.8 + 0.4 * R()), Math.sin(a) * r * (0.8 + 0.4 * R())]); }
    const geo = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: th * 0.5, bevelEnabled: true, bevelThickness: th * 0.12, bevelSize: 0.03, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, pMat); m.castShadow = true; m.receiveShadow = true; m.visible = false; g.add(m);
    const a = Math.atan2(z, x) + (R() - 0.5) * 0.5, d = 1.1 + R() * 0.7;
    pieces.push({ m, home: v3(x, 0, z), to: v3(x + Math.cos(a) * d * 0.55, 0, z + Math.sin(a) * d * 0.4), spin: (R() - 0.5) * 2.5 });
  });
  g.parts = { whole, pieces, red };
  // dents 0/1, tear 0..1 (the pieces fly out to the scatter), hop: a jump of the pieces (0..1), flat 0..1, squash 0..1 (a hit's wobble)
  g.set = (o = {}) => {
    red.map = o.dents ? tB : tA; pMat.map = red.map;
    const tear = clamp(o.tear || 0), fl = clamp(o.flat || 0), sq = o.squash || 0;
    whole.visible = tear <= 0;
    whole.scale.set(lerp(1, 1.42, fl) * (1 + 0.12 * sq), lerp(1, 0.42, fl) * (1 - 0.35 * sq), lerp(1, 1.36, fl) * (1 + 0.12 * sq));
    pieces.forEach((p, i) => {
      p.m.visible = tear > 0;
      if (!p.m.visible) return;
      const u = smooth(0, 1, tear), h = 4 * u * (1 - u) * 0.45 + Math.max(0, Math.sin(clamp(o.hop || 0) * Math.PI)) * (0.25 + 0.1 * (i % 3));
      p.m.position.copy(p.home).lerp(p.to, u); p.m.position.y = h;
      p.m.rotation.y = p.spin * u;
      p.m.scale.set(1.15, lerp(1, 0.75, u) * (1 - 0.3 * sq), 1.15);
    });
  };
  return g;
}

// ---------------- bits: chunks with gravity ----------------
// list: [{ t0, pos, vel, dur, size, color }] ; floor: the y they land on (a table top)
export function bits(scene, n = 160) {
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n);
  im.frustumCulled = false; im.castShadow = true; scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Sx = v3(), P = v3(), C = new THREE.Color();
  im.setColorAt(0, C.set('#ffffff'));
  return {
    im,
    set(t, list) {
      let k = 0;
      for (const d of list) {
        const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue;
        P.copy(d.pos).addScaledVector(d.vel, a); P.y -= 0.5 * (d.g ?? 30) * a * a;
        const fl = d.floor ?? 0; if (P.y < fl + 0.04) P.y = fl + 0.04;
        E.set(a * 9 + d.t0, a * 7, 0); Q.setFromEuler(E); const s = (d.size || 1) * (1 - smooth(0.75, 1, a / d.dur)); Sx.set(s, s * 0.7, s);
        M.compose(P, Q, Sx); im.setMatrixAt(k, M); im.setColorAt(k, C.set(d.color || '#c0303a')); k++;
      }
      im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    },
  };
}

// ---------------- Zzz ----------------
export function zzz(scene, n = 6) {
  const tex = canvasTex(256, 256, (x) => { x.font = '900 220px ITTInter, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 26; x.strokeStyle = '#1b2a6b'; x.strokeText('Z', 128, 140); x.fillStyle = '#ffffff'; x.fillText('Z', 128, 140); });
  const sp = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.visible = false; s.renderOrder = 7; scene.add(s); return s; });
  // set(t, at, amt): Zs rising from `at`, one every 0.45 s, each 1.8 s
  return { set(t, at, amt = 1) { sp.forEach((s, i) => { if (amt <= 0.01) { s.visible = false; return; } const per = 0.45, life = per * n, a = ((t + i * per) % life) / life; s.visible = true; s.position.copy(at).add(v3(0.35 * Math.sin(a * 6 + i), a * 2.6, 0.2 * a)); s.scale.setScalar((0.3 + a * 0.6) * amt); s.material.opacity = amt * Math.min(1, a * 6) * (1 - smooth(0.7, 1, a)); s.material.rotation = -0.25 + 0.1 * Math.sin(a * 5); }); } };
}

// ---------------- the stretchy strand ----------------
export function meatString(scene) {
  const mat = new THREE.MeshStandardMaterial({ color: '#d4545e', roughness: 0.45 });
  const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = true; m.frustumCulled = false; scene.add(m); m.visible = false;
  // set(a, b, sag, r): a tube from a to b, sagging by `sag` at its middle, radius r (thinner at the middle)
  m.setEnds = (a, b, sag = 0.3, r = 0.06) => {
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(a.clone().lerp(b, u).add(v3(0, -sag * 4 * u * (1 - u), 0))); }
    const c = new THREE.CatmullRomCurve3(pts); c.updateArcLengths();
    const tg = new THREE.TubeGeometry(c, 40, r, 8);
    // thinner in the middle: squeeze each ring toward the curve
    const p = tg.attributes.position, segs = 41, rad = 9;
    for (let s = 0; s < segs; s++) { const u = s / (segs - 1), k = 1 - 0.55 * Math.sin(u * Math.PI), cpt = c.getPointAt(u); for (let j = 0; j < rad; j++) { const id = s * rad + j; if (id >= p.count) continue; const q = v3(p.getX(id), p.getY(id), p.getZ(id)).sub(cpt).multiplyScalar(k).add(cpt); p.setXYZ(id, q.x, q.y, q.z); } }
    tg.computeVertexNormals();
    m.geometry.dispose(); m.geometry = tg;
  };
  return m;
}
void S; void box;
