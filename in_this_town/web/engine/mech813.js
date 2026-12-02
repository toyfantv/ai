// ep813 ORIG-004 "Your Castle Just Stood Up": the set kit.
//   loadFortress()       the Sketchfab Medieval Fortress Kit (Aya Rady, CC BY: sf813_fortress), split into its 18 parts, each
//                        re-centred on its base (part(id) -> a mesh in studs, front = +z)
//   mech()               the castle-mech rig: shins (round towers) on foot gears, oak-and-iron thighs with knee and hip gears,
//                        the keep as the chest with the gatehouse as a mouth and the drawbridge as its jaw, towers hung
//                        upside down as arms (their battlements are the fists), the bell-tower head with window eyes and a
//                        bronze bell. .pose(p) sets every joint from one plain object (crouch, lean, arms, jaw, eyes...).
//   gear(), scaffold(), treadCrane(), tapestry(), terrain helpers, the dragon (sf813_dragon, LasquetiSpice, CC BY).
// Units: studs (S = 3.4 a metre; a person ~5.6 tall). K = studs per fortress-kit unit.
import * as THREE from 'three';
import { v3, clamp, lerp, smooth } from './core.js';
import { loadModel } from './unh770.js';
import { stoneMat, sbox, plankTex, chainLine } from './castle781.js';
import { std, woodMat } from './tree805.js';

export const K = 2.2;
export { chainLine, stoneMat, std, woodMat };
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
export const rnd = R;
export const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

// ---------------- the fortress kit ----------------
const PARTS = {};
export async function loadFortress() {
  const root = await loadModel('sf813_fortress'); root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return; const m = o.name.match(/^(\d+)/); if (!m) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.computeBoundingBox();
    const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); g.computeVertexNormals?.call && 0;
    const mat = [].concat(o.material).map((x) => { const c = x.clone(); c.side = THREE.DoubleSide; return c; });
    PARTS[m[1]] = { geo: g, mat: mat.length === 1 ? mat[0] : mat, size: g.boundingBox.getSize(v3()) };
  });
  return PARTS;
}
// a part as a mesh, k studs a kit unit; its base centre at the origin
export function part(id, k = K, { flip = false } = {}) {
  const p = PARTS[id]; if (!p) throw new Error('fortress part ' + id);
  const m = new THREE.Mesh(p.geo, p.mat); m.scale.setScalar(k); m.castShadow = m.receiveShadow = true;
  if (flip) { m.rotation.z = Math.PI; }
  const g = new THREE.Group(); g.add(m); g.userData.size = p.size.clone().multiplyScalar(k); return g;
}
export const partSize = (id, k = K) => PARTS[id].size.clone().multiplyScalar(k);

// ---------------- materials ----------------
export const M = {};
export function mats() {
  if (M.stone) return M;
  M.stone = stoneMat('#d6d0c4');
  M.stoneDark = stoneMat('#9d978c');
  M.oak = woodMat('#8a5a34', [1, 2]);
  M.oakLight = woodMat('#b98a58', [1, 3]);
  M.iron = std('#3d3c3e', { metalness: 0.8, roughness: 0.42 });
  M.ironDark = std('#262628', { metalness: 0.7, roughness: 0.5 });
  M.bronze = std('#b5813a', { metalness: 0.92, roughness: 0.28 });
  M.slate = std('#3c4552', { roughness: 0.55, metalness: 0.1 });
  M.rope = std('#b89a6a', { roughness: 0.95 });
  M.plank = new THREE.MeshStandardMaterial({ map: plankTex('#6a4226'), roughness: 0.85 });
  M.eye = new THREE.MeshStandardMaterial({ color: '#2a1a08', emissive: '#ffb43a', emissiveIntensity: 0, roughness: 0.6 });
  M.cloth = std('#d8c9a6', { roughness: 0.95, side: THREE.DoubleSide });
  return M;
}

// ---------------- a gear: an oak disc with an iron rim, teeth and spokes; axis = local x ----------------
export function gear(r = 8, th = 3, teeth = 18) {
  mats();
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, th, 40), M.oak); g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, r * 0.07, 10, 48), M.iron); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1, th / (r * 0.14)); g.add(rim);
  const tg = new THREE.BoxGeometry(r * 0.2, th * 1.02, r * 0.22);
  const tm = new THREE.InstancedMesh(tg, M.iron, teeth); const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; Q.setFromAxisAngle(v3(0, 1, 0), -a); Mx.compose(v3(Math.cos(a) * r * 0.98, 0, Math.sin(a) * r * 0.98), Q, v3(1, 1, 1)); tm.setMatrixAt(i, Mx); }
  g.add(tm);
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, th * 1.08, r * 0.12), M.ironDark); s.rotation.y = i * Math.PI / 4; g.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, th * 1.5, 16), M.iron); g.add(hub);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.05, 8, 6), M.iron); b.position.set(Math.cos(a) * r * 0.6, th * 0.52, Math.sin(a) * r * 0.6); g.add(b); }
  const out = new THREE.Group(); g.rotation.z = Math.PI / 2; out.add(g); out.userData.spin = g; shadow(out);
  out.spin = (a) => { g.rotation.y = a; };
  return out;
}

// an oak-and-iron thigh: two squared beams with iron bands, length L along +y from the origin
export function thigh(L = 26, w = 6) {
  mats();
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const b = new THREE.Mesh(sbox(w * 0.42, L, w * 0.9, s * w * 0.3, L / 2, 0, 6), M.oak); g.add(b); }
  for (let i = 1; i < 5; i++) { const band = new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, 1.1, w * 1.05), M.iron); band.position.y = L * i / 5; g.add(band); }
  for (let i = 0; i < 4; i++) { const x = new THREE.Mesh(new THREE.BoxGeometry(0.7, L * 0.33, 0.7), M.ironDark); x.position.set(0, L * (0.25 + i * 0.17), w * 0.48); x.rotation.z = i % 2 ? 0.55 : -0.55; g.add(x); }
  return shadow(g);
}

// ---------------- the bell-tower head ----------------
// a stone shaft with two arched window eyes, an open belfry with the bronze bell, a slate spire. Base at y = 0, front +z.
export function bellHead() {
  mats();
  const g = new THREE.Group();
  const W = 16, D = 15, H0 = 16;   // the shaft
  g.add(new THREE.Mesh(sbox(W, H0, D, 0, H0 / 2, 0, 7), M.stone));
  g.add(new THREE.Mesh(sbox(W + 1.4, 1.2, D + 1.4, 0, H0, 0, 7), M.stoneDark));
  // the eyes: arched window recesses (dark), glowing panes (M.eye)
  const eyes = [];
  for (const s of [-1, 1]) {
    const fr = new THREE.Mesh(sbox(4.6, 6.8, 0.8, s * 3.8, 8.8, D / 2 + 0.2, 4), M.stoneDark); g.add(fr);
    const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(1.6, 0); sh.lineTo(1.6, 3.6); sh.absarc(0, 3.6, 1.6, 0, Math.PI, false); sh.lineTo(-1.6, 0);
    const pane = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), M.eye); pane.position.set(s * 3.8, 6.1, D / 2 + 0.65); g.add(pane); eyes.push(pane);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5.2, 0.25), M.ironDark); bar.position.set(s * 3.8, 8.6, D / 2 + 0.72); g.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 0.25), M.ironDark); bar2.position.set(s * 3.8, 8.3, D / 2 + 0.72); g.add(bar2);
  }
  // the belfry: four piers, round arches (a box frame), the bell on a beam
  const BY = H0 + 0.6, BH = 11;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(new THREE.Mesh(sbox(3.2, BH, 3.2, sx * (W / 2 - 1.6), BY + BH / 2, sz * (D / 2 - 1.6), 6), M.stone));
  for (const sz of [-1, 1]) g.add(new THREE.Mesh(sbox(W, 2.4, 3.2, 0, BY + BH - 1.2, sz * (D / 2 - 1.6), 6), M.stone));
  for (const sx of [-1, 1]) g.add(new THREE.Mesh(sbox(3.2, 2.4, D, sx * (W / 2 - 1.6), BY + BH - 1.2, 0, 6), M.stone));
  const beam = new THREE.Mesh(new THREE.BoxGeometry(W - 3, 1.2, 1.2), M.oak); beam.position.set(0, BY + BH - 3.2, 0); g.add(beam);
  const bellPiv = new THREE.Group(); bellPiv.position.set(0, BY + BH - 3.6, 0); g.add(bellPiv);
  const pts = []; const bh = 6.4;
  for (let i = 0; i <= 24; i++) { const u = i / 24; const r = 1.2 + 3.2 * Math.pow(u, 2.1) + (u > 0.9 ? (u - 0.9) * 8 : 0); pts.push(new THREE.Vector2(r, -u * bh)); }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ color: '#b5813a', metalness: 0.92, roughness: 0.28, side: THREE.DoubleSide })); bellPiv.add(bell);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.3, 8, 16), M.bronze); crown.position.y = 0.2; bellPiv.add(crown);
  const clap = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), M.ironDark); clap.position.y = -bh + 0.9; bellPiv.add(clap);
  // the floor of the belfry, the roof deck and the slate spire with a weathervane
  g.add(new THREE.Mesh(sbox(W, 0.8, D, 0, BY + BH + 0.4, 0, 7), M.stoneDark));
  const spire = new THREE.Mesh(new THREE.ConeGeometry(W * 0.72, 15, 4, 1), M.slate); spire.rotation.y = Math.PI / 4; spire.position.y = BY + BH + 0.8 + 7.5; g.add(spire);
  const vane = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4, 6), M.iron); vane.position.y = BY + BH + 16.8; g.add(vane);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), M.bronze); ball.position.y = BY + BH + 16.3; g.add(ball);
  // four small dormers on the spire
  g.userData = { eyes, bellPiv, bell, H: BY + BH + 19, belfryY: BY + BH / 2, W, D };
  return shadow(g);
}

// ---------------- the drawbridge (jaw): planks + iron straps, hinged on its bottom edge (local x axis), up = +y ----------------
export function drawbridge(w = 11, L = 15) {
  mats();
  const g = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.9), M.plank); slab.position.y = L / 2; g.add(slab);
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.6, 1.1), M.ironDark); st.position.y = L * (0.12 + i * 0.25); g.add(st); }
  for (let i = 0; i < 9; i++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.0, 6), M.iron); tooth.position.set(-w / 2 + 0.7 + i * (w - 1.4) / 8, L + 0.8, 0); g.add(tooth); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.18, 8, 16), M.iron); ring.position.set(0, L - 2, 0.6); g.add(ring);
  return shadow(g);
}

// ---------------- the mech ----------------
export const MECH = { legX: 13, shinH: 0, kneeUp: 4, thighL: 26, hipW: 30 };
export function mech() {
  mats();
  const root = new THREE.Group();
  const shinS = partSize('5'), legX = MECH.legX, shinH = shinS.y; MECH.shinH = shinH;
  const L = { root };
  L.shins = [-1, 1].map((s) => { const p = part('5'); p.position.set(s * legX, 0, 0); root.add(p); return p; });
  L.feet = [-1, 1].map((s) => { const gr = gear(8.5, 4, 20); gr.position.set(s * legX, 4.5, 0); root.add(gr); return gr; });
  L.knees = [-1, 1].map((s) => { const gr = gear(6.2, 3, 16); gr.position.set(s * (legX + 7), shinH - MECH.kneeUp, 0); root.add(gr); return gr; });
  L.thighs = [-1, 1].map((s) => { const th = thigh(MECH.thighL, 6.5); th.position.set(s * (legX + 3.5), shinH - MECH.kneeUp, 0); root.add(th); return th; });
  // the chest: the keep (part 8) with a stone backing (it is a facade 18.5 deep), the gatehouse mouth, the jaw, hip gears
  L.chest = new THREE.Group(); root.add(L.chest);
  const keep = part('8'); keep.position.set(0, 0, 4); L.chest.add(keep); L.keep = keep;
  const ks = partSize('8');
  const back = new THREE.Mesh(sbox(ks.x * 0.92, ks.y * 0.62, 16, 0, ks.y * 0.31, -10, 8), M.stone); back.castShadow = back.receiveShadow = true; L.chest.add(back);
  const belly = new THREE.Mesh(sbox(ks.x * 0.8, 5, 30, 0, 2.5, -3, 8), M.stoneDark); belly.castShadow = true; L.chest.add(belly);
  L.hips = [-1, 1].map((s) => { const gr = gear(7.5, 4, 18); gr.position.set(s * (legX + 7), 1, 0); L.chest.add(gr); return gr; });
  const gate = part('2', K * 1.05); gate.position.set(0, 4.5, ks.z / 2 + 4 + 1.5); L.chest.add(gate); L.gate = gate;
  const gs = partSize('2', K * 1.05);
  L.jawPiv = new THREE.Group(); L.jawPiv.position.set(0, 5.2, ks.z / 2 + 4 + 1.5 + gs.z / 2 + 0.6); L.chest.add(L.jawPiv);
  L.jaw = drawbridge(9.5, 12.5); L.jawPiv.add(L.jaw);
  L.mouthAt = () => { L.jawPiv.updateMatrixWorld(true); return L.jawPiv.localToWorld(v3(0, 6.5, -2.5)); };
  // arrow slits that smoke: points on the keep's front
  L.slits = [[-15, 22], [-8, 30], [9, 26], [16, 18], [0, 34]].map(([x, y]) => v3(x, y, ks.z / 2 + 5));
  // shoulders: gears on the keep's flanks; arms: round towers (part 1) hung upside down, the battlements are fists
  L.shoulders = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * (ks.x / 2 + 3), ks.y * 0.62, -2); L.chest.add(p); const gr = gear(6, 3.5, 16); p.add(gr); return p; });
  const as = partSize('1', K * 1.05);
  L.armLen = as.y;
  L.arms = L.shoulders.map((sp, i) => { const s = i ? 1 : -1; const a = new THREE.Group(); a.position.set(s * 4.5, 0, 0); sp.add(a);
    const tw = part('1', K * 1.05, { flip: true }); tw.position.set(0, 0, 0); a.add(tw);
    // the fist: a crenellated stone block round the battlements
    const fist = new THREE.Group(); fist.position.y = -as.y + 2; a.add(fist);
    fist.add(new THREE.Mesh(sbox(as.x * 1.35, 7, as.z * 1.35, 0, -1.5, 0, 6), M.stone));
    for (let k = 0; k < 4; k++) { const mm = new THREE.Mesh(sbox(as.x * 0.28, 3.2, as.z * 1.38, -as.x * 0.5 + k * as.x * 0.335, -6.4, 0, 4), M.stoneDark); fist.add(mm); }
    shadow(fist); a.userData.fist = fist; return a; });
  L.fistAt = (i) => { L.arms[i].userData.fist.updateMatrixWorld(true); return L.arms[i].userData.fist.localToWorld(v3(0, -4, 0)); };
  // the neck and the head
  L.neck = new THREE.Group(); L.neck.position.set(0, ks.y - 6, -3); L.chest.add(L.neck);
  L.head = bellHead(); L.neck.add(L.head);
  L.eyes = L.head.userData.eyes; L.bell = L.head.userData.bellPiv;
  L.headTop = () => { L.head.updateMatrixWorld(true); return L.head.localToWorld(v3(0, L.head.userData.H - 4, 0)); };
  L.headFront = () => { L.head.updateMatrixWorld(true); return L.head.localToWorld(v3(0, 12, 9)); };
  L.ks = ks;
  // ---- the pose: every joint from one object ----
  // p: { crouch (thigh angle, rad, forward), lean (chest pitch), twist (chest yaw), armL/armR: [pitch, roll], jaw (0 shut..1 open),
  //      eyes (0..1), bell (swing rad), spin (gear angle), legs: build offsets { shinY:[l,r], footOn, kneeOn, thighOn, chestOn, armsOn:[l,r], headOn } }
  L.pose = (p) => {
    const cr = p.crouch ?? 0, kneeY = shinH - MECH.kneeUp;
    const hip = v3(0, kneeY + Math.cos(cr) * MECH.thighL, Math.sin(cr) * MECH.thighL);
    L.thighs.forEach((th, i) => { th.rotation.x = cr; th.position.y = kneeY + (p.shinY?.[i] ?? 0); });
    L.shins.forEach((sh, i) => { sh.position.y = p.shinY?.[i] ?? 0; });
    L.knees.forEach((k, i) => { k.position.y = kneeY + (p.shinY?.[i] ?? 0); k.spin((p.spin ?? 0) + cr * 2); });
    L.feet.forEach((f, i) => { f.spin(p.spin ?? 0); });
    L.chest.position.copy(hip).add(p.chestOff || v3());
    L.chest.rotation.set(p.lean ?? 0, p.twist ?? 0, p.chestRoll ?? 0, 'YXZ');
    L.hips.forEach((h) => h.spin(-(p.spin ?? 0) - cr * 2));
    for (const [i, key] of [[0, 'armL'], [1, 'armR']]) { const a = p[key] || [0, 0]; L.shoulders[i].rotation.set(a[0], 0, a[1] * (i ? 1 : -1)); }
    L.jawPiv.rotation.x = lerp(0, 1.35, p.jaw ?? 0);
    L.eyes.forEach((e) => { e.material.emissiveIntensity = (p.eyes ?? 0) * 6; });
    L.bell.rotation.z = p.bell ?? 0;
    L.neck.rotation.set(p.nod ?? 0, 0, 0);
  };
  L.pose({});
  shadow(root);
  return L;
}

// ---------------- scaffolding: poles, ledgers, braces and boards round a w x d footprint, h tall (h may grow) ----------------
export function scaffold(w = 24, d = 24, H = 60, bay = 6, lift = 5) {
  mats();
  const g = new THREE.Group();
  const nx = Math.max(2, Math.round(w / bay)), nz = Math.max(2, Math.round(d / bay));
  const poles = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i > 0 && i < nx && j > 0 && j < nz) continue; poles.push(v3(-w / 2 + i * w / nx, 0, -d / 2 + j * d / nz)); }
  const NL = Math.ceil(H / lift) + 1;
  const pg = new THREE.CylinderGeometry(0.32, 0.38, 1, 6); pg.translate(0, 0.5, 0);
  const pm = new THREE.InstancedMesh(pg, M.oakLight, poles.length); g.add(pm);
  const lg = new THREE.BoxGeometry(1, 0.42, 0.42);
  const ledgers = []; for (let l = 1; l < NL; l++) { for (const z of [-d / 2, d / 2]) ledgers.push([v3(0, l * lift, z), w, 0]); for (const x of [-w / 2, w / 2]) ledgers.push([v3(x, l * lift, 0), d, Math.PI / 2]); }
  const lm = new THREE.InstancedMesh(lg, M.oakLight, ledgers.length); g.add(lm);
  const bg = new THREE.BoxGeometry(1, 0.25, 2.4); const boards = [];
  for (let l = 2; l < NL; l += 2) { for (const z of [-d / 2 - 1.3, d / 2 + 1.3]) boards.push([v3(0, l * lift + 0.3, z), w, 0]); }
  const bm = new THREE.InstancedMesh(bg, M.plank, boards.length); g.add(bm);
  const braces = []; for (let l = 0; l < NL - 1; l++) for (const z of [-d / 2, d / 2]) braces.push([v3(((l % 2) ? 1 : -1) * w * 0.25, l * lift + lift / 2, z), Math.hypot(w / 2, lift), Math.atan2(lift, w / 2) * (l % 2 ? 1 : -1)]);
  const brm = new THREE.InstancedMesh(lg, M.oakLight, braces.length); g.add(brm);
  for (const im of [pm, lm, bm, brm]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; }
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  // grow: 0..1 of the height built; fall: 0..1 collapse (poles tip outward, boards drop)
  g.set = (grow = 1, fall = 0, seed = 0) => {
    const top = H * grow; let k = 0;
    poles.forEach((p, i) => { const tip = fall * (0.6 + R(i + seed) * 0.9); E.set(p.z > 0 ? tip : p.z < 0 ? -tip : 0, 0, p.x > 0 ? -tip : p.x < 0 ? tip : 0); Q.setFromEuler(E);
      Mx.compose(v3(p.x, -fall * fall * 30 * R(i + 7 + seed), p.z), Q, v3(1, Math.max(0.001, top), 1)); pm.setMatrixAt(k++, Mx); });
    pm.count = k;
    const place = (im, list, scaleX) => { let n = 0; list.forEach(([p, L, ry], i) => { if (p.y > top) return; const dy = fall > 0 ? -fall * fall * (40 + R(i + seed) * 60) : 0, dr = fall * (R(i + 3 + seed) - 0.5) * 3;
        E.set(dr, ry, scaleX ? ry : dr * 0.6); Q.setFromEuler(E); Mx.compose(v3(p.x * (1 + fall * 0.6), Math.max(0.4, p.y + dy), p.z * (1 + fall * 0.6)), Q, v3(L, 1, 1)); im.setMatrixAt(n++, Mx); }); im.count = n; im.instanceMatrix.needsUpdate = true; };
    place(lm, ledgers, false); place(bm, boards, false);
    { let n = 0; braces.forEach(([p, L, rz], i) => { if (p.y > top) return; E.set(fall * (R(i) - 0.5) * 2, 0, rz); Q.setFromEuler(E); Mx.compose(v3(p.x, Math.max(0.4, p.y - fall * fall * (50 + R(i + 9) * 40)), p.z * (1 + fall * 0.5)), Q, v3(L, 1, 1)); brm.setMatrixAt(n++, Mx); }); brm.count = n; brm.instanceMatrix.needsUpdate = true; }
    pm.instanceMatrix.needsUpdate = true;
    g.visible = grow > 0.001 && fall < 0.999;
  };
  g.set(1, 0);
  return g;
}

// ---------------- a treadwheel crane: an oak wheel (people walk inside) on an A-frame, a jib, a rope + hook ----------------
export function treadCrane(R0 = 9, jibL = 46) {
  mats();
  const g = new THREE.Group();
  // the A-frame
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(1.2, R0 * 2.6, 1.2), M.oak); a.position.set(s * 3.6, R0 * 1.2, 0); a.rotation.z = -s * 0.18; g.add(a); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 14), M.oak); base.position.y = 0.6; g.add(base);
  // the wheel: two rims, spokes, the tread boards (axis = x)
  const wheel = new THREE.Group(); wheel.position.set(0, R0 + 1.5, 0); g.add(wheel);
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.45, 8, 40), M.oak); rim.rotation.y = Math.PI / 2; rim.position.x = s * 2.4; wheel.add(rim);
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.4, R0 * 2, 0.4), M.oak); sp.position.x = s * 2.4; sp.rotation.x = i * Math.PI / 8; wheel.add(sp); } }
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(5, 0.25, 1.6), M.oakLight); b.position.set(0, Math.cos(a) * (R0 - 0.3), Math.sin(a) * (R0 - 0.3)); b.rotation.x = a; wheel.add(b); }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 8, 12), M.iron); axle.rotation.z = Math.PI / 2; wheel.add(axle);
  // the jib: a long beam from the frame top, angled up and out (+z)
  const jib = new THREE.Group(); jib.position.set(0, R0 * 2.5, 0); g.add(jib);
  const jb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, jibL), M.oak); jb.position.z = jibL / 2; jib.add(jb);
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, jibL * 0.55), M.oak); strut.position.set(0, -2.5, jibL * 0.25); strut.rotation.x = 0.16; jib.add(strut);
  const pul = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.0, 12), M.iron); pul.rotation.z = Math.PI / 2; pul.position.set(0, -0.8, jibL - 0.5); jib.add(pul);
  jib.rotation.x = -0.38;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 6), M.rope); rope.geometry.translate(0, -0.5, 0); g.add(rope);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.22, 8, 14, Math.PI * 1.4), M.iron); g.add(hook);
  g.userData = { wheel, jib, rope, hook, jibL };
  // set: wheel angle, jib yaw (whole crane yaw is the group's), the hook's world target y (the rope hangs from the tip)
  g.tip = () => { jib.updateMatrixWorld(true); return jib.localToWorld(v3(0, -1.2, jibL - 0.5)); };
  g.set = (wheelA, hookTo) => {
    wheel.rotation.x = wheelA;
    g.updateMatrixWorld(true);
    const tip = g.tip(), end = hookTo ? hookTo.clone() : tip.clone().add(v3(0, -20, 0));
    const lt = g.worldToLocal(tip.clone()), le = g.worldToLocal(end.clone());
    rope.position.copy(lt); const L = Math.max(0.1, lt.distanceTo(le)); rope.scale.set(1, L, 1);
    const dir = le.clone().sub(lt).normalize(); rope.quaternion.setFromUnitVectors(v3(0, -1, 0), dir);
    hook.position.copy(le); hook.rotation.set(0, 0, Math.PI * 0.3);
  };
  g.set(0);
  return shadow(g);
}

// ---------------- the war-table tapestry: a charcoal sketch of the castle standing on two tower legs ----------------
export function tapestryTex() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const g = cv.getContext('2d');
  g.fillStyle = '#d9c7a0'; g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R(i) < 0.5 ? '120,95,60' : '255,248,230'},${0.04 + R(i + 1) * 0.06})`; g.fillRect(R(i + 2) * 1024, R(i + 3) * 768, 2, 2); }
  g.strokeStyle = '#7a3020'; g.lineWidth = 14; g.strokeRect(22, 22, 980, 724); g.lineWidth = 3; g.strokeRect(44, 44, 936, 680);
  const ink = (w, a = 0.85) => { g.strokeStyle = `rgba(30,24,20,${a})`; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; };
  const sk = (pts, w = 5) => { for (let pass = 0; pass < 2; pass++) { ink(w - pass * 2, 0.6 + pass * 0.3); g.beginPath(); pts.forEach(([x, y], i) => { const jx = (R(i * 3 + pass) - 0.5) * 4, jy = (R(i * 5 + pass) - 0.5) * 4; i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy); }); g.stroke(); } };
  // legs (towers) with gears
  for (const x of [400, 610]) { sk([[x - 40, 690], [x - 40, 470], [x + 40, 470], [x + 40, 690], [x - 40, 690]]); for (let k = 0; k < 6; k++) sk([[x - 40, 690 - k * 36], [x + 40, 690 - k * 36]], 2); g.beginPath(); ink(4); g.arc(x, 455, 32, 0, 7); g.stroke(); }
  // thighs
  sk([[400, 455], [430, 380]], 9); sk([[610, 455], [580, 380]], 9);
  // the keep (chest) with stepped gable
  sk([[330, 380], [330, 230], [400, 230], [400, 200], [430, 200], [430, 170], [470, 170], [470, 200], [500, 200], [500, 230], [690, 230], [690, 380], [330, 380]], 6);
  for (const [x, y] of [[380, 280], [460, 250], [560, 280], [640, 300]]) sk([[x, y], [x + 18, y], [x + 18, y + 34], [x, y + 34], [x, y]], 3);
  // the gate mouth + drawbridge jaw
  sk([[470, 380], [470, 320], [550, 320], [550, 380]], 4); sk([[470, 380], [430, 430], [590, 430], [550, 380]], 4);
  // arms (towers down), fists
  sk([[330, 250], [270, 260], [250, 470], [300, 470], [320, 290]], 5); sk([[240, 470], [310, 470], [310, 520], [240, 520], [240, 470]], 5);
  sk([[690, 250], [750, 260], [770, 470], [720, 470], [700, 290]], 5); sk([[710, 470], [780, 470], [780, 520], [710, 520], [710, 470]], 5);
  // head: bell tower with a bell and eyes
  sk([[470, 170], [470, 110], [550, 110], [550, 170]], 5); sk([[460, 110], [510, 40], [560, 110]], 5);
  g.beginPath(); ink(4); g.arc(510, 92, 12, Math.PI, 0); g.stroke(); g.fillStyle = 'rgba(30,24,20,0.9)'; g.fillRect(482, 135, 14, 18); g.fillRect(524, 135, 14, 18);
  // arrows / notes
  g.font = 'italic 34px Georgia'; g.fillStyle = 'rgba(40,30,24,0.9)'; g.fillText('legs!', 120, 640); sk([[200, 630], [350, 600]], 3); g.fillText('bell = head', 640, 110); sk([[630, 100], [560, 90]], 3);
  // a little dragon sketch, top left, crossed out
  sk([[110, 140], [170, 110], [230, 140], [190, 150], [150, 175], [110, 140]], 3); sk([[90, 90], [260, 200]], 6); sk([[260, 90], [90, 200]], 6);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------------- terrain: rolling ground with the castle hill; height(x, z) ----------------
export function groundH(x, z, hill = { x: 0, z: 0, r: 150, h: 10 }) {
  const d = Math.hypot(x - hill.x, z - hill.z), k = Math.max(0, 1 - d / hill.r);
  const roll = Math.sin(x * 0.011) * 2.5 + Math.sin(z * 0.013 + 1.3) * 2.2 + Math.sin((x + z) * 0.004) * 4;
  return hill.h * k * k * (3 - 2 * k) + roll * smooth(60, 260, d);
}
export function terrain(size = 4000, seg = 220, H = groundH, mat) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z)); uv.setXY(i, x / 40, z / 40); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
}
// a mountain ridge: a noisy band of peaks along x at distance z0, heights up to Hm
export function ridge(len = 6000, z0 = -1800, Hm = 520, seed = 3, col = '#5d6a58') {
  const nx = 260, nz = 40, geo = new THREE.PlaneGeometry(len, 900, nx, nz); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), u = (z + 450) / 900;   // 0 front .. 1 back
    let h = 0; for (let o = 0; o < 4; o++) { const f = 0.0011 * Math.pow(2.2, o); h += (Math.sin(x * f + seed * 7 + o * 1.7 + z * f * 0.3) * 0.5 + 0.5) * Hm / Math.pow(2.3, o); }
    h = h * 0.8 + Hm * 0.12; const prof = Math.pow(Math.sin(clamp(u) * Math.PI), 0.7);
    p.setY(i, h * prof);
  }
  geo.computeVertexNormals();
  let ym = 1; for (let i = 0; i < p.count; i++) ym = Math.max(ym, p.getY(i));
  const cols = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / ym; const c = new THREE.Color(col).lerp(new THREE.Color('#7d7a72'), clamp(y * 1.2 - 0.35)).lerp(new THREE.Color('#e9edf2'), clamp((y - 0.8) * 5)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: col, roughness: 0.95, flatShading: true })); m.position.z = z0; m.receiveShadow = true;
  return m;
}
// grass: canvas texture
export function grassTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d');
  g.fillStyle = '#4f7a3a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const x = R(i) * 512, y = R(i + 0.5) * 512; g.fillStyle = i % 3 ? `rgba(130,175,80,${0.18 + R(i + 1) * 0.2})` : `rgba(30,60,25,${0.2 + R(i + 2) * 0.2})`; g.fillRect(x, y, 2 + R(i + 3) * 2, 5 + R(i + 4) * 7); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,95,60,${0.15 + R(i + 9) * 0.15})`; g.beginPath(); g.ellipse(R(i + 11) * 512, R(i + 13) * 512, 12 + R(i) * 30, 8 + R(i + 1) * 18, R(i + 2) * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// ---------------- the dragon ----------------
export async function loadDragon(span = 130) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gl = await new GLTFLoader().loadAsync('/web/assets/models/sf813_dragon/model.glb');
  const scn = gl.scene; scn.updateMatrixWorld(true);
  const b = new THREE.Box3(); scn.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count > 200) b.expandByObject(o); });
  const sz = b.getSize(v3());
  const k = span / sz.x;
  const inner = new THREE.Group(); inner.add(scn); inner.scale.setScalar(k);
  scn.position.set(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2);
  const root = new THREE.Group(); root.add(inner);
  scn.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.geometry.attributes.position.count < 200) o.visible = false; } });
  const mixer = new THREE.AnimationMixer(scn); const clip = gl.animations[0]; const act = mixer.clipAction(clip); act.play();
  const bone = (re) => { let f = null; scn.traverse((o) => { if (!f && o.isBone && re.test(o.name)) f = o; }); return f; };
  const D = { root, inner, mixer, clip, act, k, len: sz.z * k,
    head: bone(/^head/i) || bone(/neck_10/), jaw: bone(/^jaw/i), tail: bone(/^tail_2[0-4]/), tailTip: bone(/^tail_30/), tailMid: bone(/^tail_1[0-2]/) };
  D.at = (o) => { root.updateMatrixWorld(true); return o.getWorldPosition(v3()); };
  D.set = (animT) => { mixer.setTime(((animT % clip.duration) + clip.duration) % clip.duration); };
  return D;
}
