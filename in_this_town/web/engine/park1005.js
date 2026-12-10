// ep1005 kit: a sunny park picnic (Polyfork trees, fountain, flower beds, lamps; hedges and the rest in code), the rich family's
// picnic (checked blanket, open pizza boxes, a gold cake stand, the basket), the milk bottle, and the hedgehog parody dressing for the
// Roblox avatars: quills, ears, gloves, fur, a crown, a tiara and the queen's gold ball-gown skirt.
import * as THREE from 'three';
import { v3, lerp } from './core.js';
import { std, mesh, box, rbox, cyl, ctex, hash } from './fridge993.js';
import { pf, S as PS } from './shadowtown.js';
import { hedge } from './bench934.js';
import { grassTex } from './tree927.js';

export const PF1005 = ['campus-plaza-fountain-a0cab1', 'oak-tree-50ee7c', 'flowering-magnolia-dd76cb', 'plum-tree-565179', 'apple-tree-ef0ba0',
  'flower-bed-708e73', 'lamp-post-c9e409', 'berry-bush-ee4812', 'woven-storage-basket-983d80', 'wildflower-68d3a1', 'station-bench-5f56b4',
  'tall-pine-tree-ab4108', 'sunflower-80ce15'];

// ---- the park
export function park(scene) {
  const G = new THREE.Group(); scene.add(G);
  const gt = grassTex(11); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(60, 60); gt.anisotropy = 8;
  const ground = mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: gt, color: '#b8e08a', roughness: 0.95 }), 0, 0, 0, G); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  // a warm sandstone path behind the picnic, round to the fountain
  const pt = ctex(512, 512, (c, w, h) => { c.fillStyle = '#e0c49a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${150 + 60 * hash(i)},${110 + 50 * hash(i + 1)},${70 + 40 * hash(i + 2)},0.35)`; const x = w * hash(i * 1.3), y = h * hash(i * 2.7), r = 6 + 22 * hash(i * 5.1); c.beginPath(); c.ellipse(x, y, r, r * 0.7, hash(i) * 3, 0, 7); c.fill(); } }, [6, 1]);
  pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
  const path = mesh(new THREE.PlaneGeometry(140, 7), std('#ffffff', { map: pt, roughness: 0.9 }), 0, 0.03, -16, G); path.rotation.x = -Math.PI / 2; path.castShadow = false;
  const plaza = mesh(new THREE.CircleGeometry(16, 64), std('#ffffff', { map: pt, roughness: 0.9 }), 0, 0.035, -34, G); plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
  const ftn = pf('campus-plaza-fountain-a0cab1', { s: 1.15 }); ftn.position.set(0, 0, -34); G.add(ftn);
  const H = new THREE.Group(); H.scale.setScalar(PS); G.add(H);
  hedge(H, -14, -4.2, -6.6, 1.1, 3); hedge(H, 4.2, 14, -6.6, 1.1, 7); hedge(H, -9, 9, -15.5, 1.3, 11);
  for (const [k, x, z, s, ry] of [['oak-tree-50ee7c', -30, -26, 1.7, 0.4], ['flowering-magnolia-dd76cb', 24, -24, 1.6, 1.0], ['plum-tree-565179', -18, -38, 1.6, 2.0],
    ['apple-tree-ef0ba0', 34, -44, 1.7, 0.3], ['oak-tree-50ee7c', 52, -30, 1.8, 2.4], ['tall-pine-tree-ab4108', -52, -50, 1.6, 0], ['tall-pine-tree-ab4108', 64, -62, 1.7, 1],
    ['flowering-magnolia-dd76cb', -44, -14, 1.5, 2.2], ['plum-tree-565179', 40, -10, 1.5, 0.8], ['oak-tree-50ee7c', -70, -30, 1.9, 1], ['apple-tree-ef0ba0', 80, -28, 1.8, 2],
    ['flower-bed-708e73', -12, -11, 1.4, 0], ['flower-bed-708e73', 12, -11, 1.4, 0], ['flower-bed-708e73', -6, -27, 1.3, 0], ['flower-bed-708e73', 6, -27, 1.3, 0],
    ['lamp-post-c9e409', -9.5, -13, 1.15, 0], ['lamp-post-c9e409', 9.5, -13, 1.15, 0], ['berry-bush-ee4812', -20, -9, 1.6, 0], ['berry-bush-ee4812', 19, -8, 1.5, 1],
    ['berry-bush-ee4812', -26, 6, 1.6, 2], ['berry-bush-ee4812', 24, 8, 1.6, 0.5], ['station-bench-5f56b4', 16, -14, 1.0, 0], ['station-bench-5f56b4', -16, -14, 1.0, 0],
    ['sunflower-80ce15', -15, -5, 1.2, 0], ['sunflower-80ce15', -13.6, -5.6, 1.0, 1], ['sunflower-80ce15', 14.6, -5.2, 1.1, 2]]) { const o = pf(k, { s }); o.position.set(x, 0, z); o.rotation.y = ry; G.add(o); }
  // wildflowers in the lawn, away from the picnic
  for (let i = 0; i < 60; i++) { const a = hash(i * 3.3) * Math.PI * 2, d = 13 + 40 * hash(i * 7.1); const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8 - 4; if (z > 8) continue; const o = pf('wildflower-68d3a1', { s: 0.9 + 0.5 * hash(i) }); o.position.set(x, 0, z); o.rotation.y = i; G.add(o); }
  return G;
}

// ---- the picnic: blanket centred at (bx, bz)
export function picnic(scene, bx, bz) {
  const G = new THREE.Group(); G.position.set(bx, 0, bz); scene.add(G);
  const ck = ctex(512, 512, (c, w, h) => { c.fillStyle = '#fff6ea'; c.fillRect(0, 0, w, h); const n = 8, s = w / n; for (let i = 0; i < n; i++) { c.fillStyle = 'rgba(214,30,40,0.78)'; c.fillRect(i * s, 0, s / 2, h); c.fillRect(0, i * s, w, s / 2); } for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(80,20,10,${0.05 * hash(i)})`; c.fillRect(w * hash(i * 1.7), h * hash(i * 2.9), 2, 2); } }, [2, 1.4]);
  ck.wrapS = ck.wrapT = THREE.RepeatWrapping;
  const bl = mesh(new RoundBlanket(10, 7), std('#ffffff', { map: ck, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.04, 0, G); bl.castShadow = false;
  const cb = (x, z, ry) => { const b = new THREE.Group(); b.position.set(x, 0.05, z); b.rotation.y = ry; b.scale.setScalar(0.55); G.add(b); const cm = std('#c89a5e', { roughness: 0.85 }), wm = std('#f4efe6', { roughness: 0.8 });
    box(2.3, 0.1, 2.3, cm, 0, 0.05, 0, b); for (const [w, d, px, pz] of [[2.3, 0.08, 0, 1.11], [2.3, 0.08, 0, -1.11], [0.08, 2.3, 1.11, 0], [0.08, 2.3, -1.11, 0]]) box(w, 0.28, d, cm, px, 0.2, pz, b);
    const lid = box(2.3, 0.08, 2.3, cm, 0, 1.18, -1.32, b); lid.rotation.x = -1.32; const lb = box(2.1, 0.02, 2.1, wm, 0, 1.18, -1.27, b); lb.rotation.x = -1.32;
    b.add(pizza(1.0, 0.18)); return b; };
  W.boxes = [cb(3.6, -2.1, 0.15), cb(-4.6, -2.4, -0.2)];
  // a gold cake stand and the basket
  const gold = std('#f2c24a', { metalness: 0.85, roughness: 0.28 });
  const st = new THREE.Group(); st.position.set(0, 0.05, -3.1); G.add(st); cyl(0.06, 0.06, 1.3, gold, 0, 0.65, 0, st); cyl(0.9, 0.9, 0.05, gold, 0, 0.45, 0, st); cyl(0.6, 0.6, 0.05, gold, 0, 1.05, 0, st); cyl(0.35, 0.45, 0.06, gold, 0, 0.03, 0, st);
  const cup = (x, y, z, c) => { cyl(0.16, 0.12, 0.18, std('#d88a3a'), x, y + 0.09, z, st); const f = mesh(new THREE.SphereGeometry(0.17, 14, 10), std(c, { roughness: 0.5 }), x, y + 0.24, z, st); f.scale.y = 0.8; mesh(new THREE.SphereGeometry(0.05, 8, 6), std('#d0162a', { roughness: 0.2 }), x, y + 0.38, z, st); };
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; cup(Math.cos(a) * 0.58, 0.48, Math.sin(a) * 0.58, ['#ffd6e4', '#f6f0e6', '#ffc0d8', '#fff2c8', '#e8d2ff'][i]); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; cup(Math.cos(a) * 0.3, 1.08, Math.sin(a) * 0.3, ['#ffd6e4', '#fff2c8', '#ffc0d8'][i]); }
  const bk = pf('woven-storage-basket-983d80', { s: 1.1 }); bk.position.set(-4.8, 0.05, 2.1); bk.rotation.y = 0.5; G.add(bk);
  // juice glasses
  for (const [x, z] of [[1.0, -3.3], [1.45, -3.2]]) { const gl = new THREE.Group(); gl.position.set(x, 0.05, z); G.add(gl); cyl(0.16, 0.13, 0.42, std('#ffb43a', { roughness: 0.2, emissive: '#a05a00', emissiveIntensity: 0.15 }), 0, 0.21, 0, gl); cyl(0.17, 0.17, 0.04, std('#ffffff', { roughness: 0.1 }), 0, 0.43, 0, gl); }
  return G;
}
const W = {};
export const picnicBoxes = () => W.boxes;
class RoundBlanket extends THREE.PlaneGeometry { constructor(w, d) { super(w, d, 24, 14); const p = this.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.03 * Math.sin(x * 2.1) * Math.sin(y * 1.7)); } this.rotateX(-Math.PI / 2); this.computeVertexNormals(); } }

// a pizza (radius r, in its own group, sitting on y = h)
export function pizza(r, h = 0) {
  const g = new THREE.Group(); g.position.y = h;
  cyl(r, r, 0.08, std('#e2a556', { roughness: 0.8 }), 0, 0.04, 0, g, 40); const ch = cyl(r * 0.88, r * 0.88, 0.04, std('#ffcf5a', { roughness: 0.55, emissive: '#7a4a00', emissiveIntensity: 0.08 }), 0, 0.09, 0, g, 40);
  ch.castShadow = false;
  for (let i = 0; i < 11; i++) { const a = hash(i * 2.3) * 6.283, d = r * 0.7 * Math.sqrt(hash(i * 5.7)); cyl(r * 0.12, r * 0.12, 0.03, std('#b8262a', { roughness: 0.5 }), Math.cos(a) * d, 0.115, Math.sin(a) * d, g, 14); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const l = box(r * 0.88, 0.012, 0.015, std('#c8873a'), Math.cos(a) * r * 0.44, 0.112, Math.sin(a) * r * 0.44, g); l.rotation.y = -a; }
  return g;
}
// a slice held in a hand (tip toward +z)
export function slice(r = 0.8) {
  const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, r, -0.38 + Math.PI / 2, 0.38 + Math.PI / 2, false); sh.lineTo(0, 0);
  const crust = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false }), std('#e2a556', { roughness: 0.8 }), 0, 0, 0, g); crust.rotation.x = Math.PI / 2;
  const s2 = new THREE.Shape(); s2.moveTo(0, 0.06); s2.absarc(0, 0, r * 0.86, -0.34 + Math.PI / 2, 0.34 + Math.PI / 2, false); s2.lineTo(0, 0.06);
  const ch = mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.03, bevelEnabled: false }), std('#ffcf5a', { roughness: 0.55 }), 0, 0.03, 0, g); ch.rotation.x = Math.PI / 2;
  for (const [x, z] of [[0.06, -0.3], [-0.1, -0.55], [0.12, -0.62]]) cyl(0.09, 0.09, 0.03, std('#b8262a'), x, 0.05, z * r / 0.8, g, 12);
  g.traverse((o) => { if (o.isMesh) o.position.z += 0; }); const p = new THREE.Group(); g.rotation.y = Math.PI; g.position.z = r * 0.5; p.add(g); return p;
}

// the milk bottle (origin at its middle, teat up +y)
export function milkBottle(s = 1) {
  const g = new THREE.Group(), w = std('#fbfbf6', { roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.06 });
  cyl(0.24, 0.24, 0.78, w, 0, 0, 0, g, 24); cyl(0.245, 0.245, 0.3, std('#e9f4ff', { roughness: 0.15, metalness: 0.0 }), 0, -0.22, 0, g, 24);
  for (const y of [-0.15, 0.0, 0.15]) cyl(0.25, 0.25, 0.018, std('#5aa8e8'), 0, y, 0, g, 24);
  cyl(0.26, 0.26, 0.16, std('#58c07a', { roughness: 0.35 }), 0, 0.46, 0, g, 24); cyl(0.13, 0.18, 0.1, std('#e8b888', { roughness: 0.4 }), 0, 0.58, 0, g, 16);
  const tp = mesh(new THREE.SphereGeometry(0.1, 14, 10), std('#e8b888', { roughness: 0.4 }), 0, 0.68, 0, g); tp.scale.y = 1.4;
  g.scale.setScalar(s); return g;
}

// ---- the hedgehog parody on a Roblox avatar character c (after jointify)
//   o: { fur, dark, female, quillLen, crown, tiara, skirt, armsFur, legsFur }
export function hedgehogify(c, o) {
  const fur = std(o.fur, { roughness: 0.62 }), furD = std(o.dark || o.fur, { roughness: 0.62 }), glove = std('#fbfaf6', { roughness: 0.5 }), tan = std('#f0c89a', { roughness: 0.6 });
  c.root.traverse((m) => { if (!m.isMesh) return; const n = [].concat(m.material).map((x) => x.name).join(' ');
    if (/acc_/i.test(n) && (o.hide || /hair|ponytail|bun|cap|backpack|updo|accessory_8/i).test(n)) m.visible = false;
    else if (/hand$/i.test(n)) m.material = glove;
    else if (o.armsFur && /(upper|lower)arm$/i.test(n)) m.material = fur;
    else if (o.legsFur && /(upper|lower)leg$/i.test(n)) m.material = fur;
    else if (o.lowerArmsFur && /lowerarm$/i.test(n)) m.material = fur;
  });
  // the head's box in neck space
  c.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(c.neck.matrixWorld).invert(), bb = new THREE.Box3();
  c.head.traverse((m) => { if (m.isMesh && m.visible && !/acc_/i.test([].concat(m.material).map((x) => x.name).join(' ')) && m !== c.faceSheet) { const b = new THREE.Box3().setFromObject(m); bb.union(b.applyMatrix4(inv)); } });
  const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2, hw = (bb.max.x - bb.min.x) / 2, hh = (bb.max.y - bb.min.y) / 2, hd = (bb.max.z - bb.min.z) / 2;
  const G = new THREE.Group(); c.neck.add(G); c.hedge = { G, cx, cy, cz, hw, hh, hd, top: bb.max.y, back: bb.min.z, front: bb.max.z };
  const up = v3(0, 1, 0), q = new THREE.Quaternion();
  const quill = (base, dir, r, L, m) => { const g = new THREE.ConeGeometry(r, L, 10); g.translate(0, L / 2, 0); const k = new THREE.Mesh(g, m); k.position.copy(base); k.quaternion.copy(q.setFromUnitVectors(up, dir.clone().normalize())); k.castShadow = true; k.receiveShadow = true; G.add(k); return k; };
  const L0 = (o.quillLen || 1) * hw * 1.55, R0 = hw * 0.42;
  // a fan of quills off the back of the head: rows from the crown down, swept back (the females' longer and hanging lower)
  const rows = o.female ? [[0.75, 0.55, 3], [0.25, -0.05, 4], [-0.25, -0.65, 3], [-0.7, -1.15, 2]] : [[0.8, 0.45, 3], [0.3, -0.1, 4], [-0.25, -0.55, 3]];
  rows.forEach(([yy, dy, n], ri) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) - 0.5; const base = v3(cx + u * hw * 1.4, cy + yy * hh, cz - hd * 0.55); const dir = v3(u * 0.9, dy + (o.female ? -0.25 : 0.12), -1); quill(base, dir, R0 * (1 - ri * 0.08), L0 * (1 - Math.abs(u) * 0.35) * (o.female ? 1 + ri * 0.12 : 1), (i + ri) % 2 ? fur : furD); } });
  // a few on top, swept back
  for (let i = 0; i < 3; i++) { const u = i / 2 - 0.5; quill(v3(cx + u * hw * 1.1, bb.max.y - hh * 0.15, cz - hd * 0.1), v3(u * 0.5, 0.55, -1), R0 * 0.85, L0 * 0.75, fur); }
  // ears
  for (const sd of [-1, 1]) { const e = quill(v3(cx + sd * hw * 0.62, bb.max.y - hh * 0.1, cz + hd * 0.05), v3(sd * 0.55, 1, 0.15), hw * 0.26, hw * 0.62, fur); const ie = new THREE.Mesh(new THREE.ConeGeometry(hw * 0.15, hw * 0.42, 10).translate(0, hw * 0.21, 0), tan); ie.position.set(0, hw * 0.02, hw * 0.1); e.add(ie); }
  if (o.crown) { const cg = crown(hw * 1.15); cg.position.set(cx, bb.max.y + hh * 0.02, cz + hd * 0.05); cg.rotation.x = -0.12; G.add(cg); c.crown = cg; }
  if (o.tiara) { const tg = tiara(hw * 1.0); tg.position.set(cx, bb.max.y - hh * 0.12, cz + hd * 0.25); tg.rotation.x = -0.35; G.add(tg); }
  if (o.skirt) { c.skirt = gown(c); }
  return c.hedge;
}
export function crown(r) {
  const g = new THREE.Group(), gold = std('#f5c542', { metalness: 0.9, roughness: 0.22, emissive: '#5a3a00', emissiveIntensity: 0.12 }), ruby = std('#e0102e', { roughness: 0.1, metalness: 0.2, emissive: '#600010', emissiveIntensity: 0.3 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.5, r * 0.32, 32, 1, true), gold); band.material.side = THREE.DoubleSide; band.position.y = r * 0.16; band.castShadow = true; g.add(band);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; const p = new THREE.Mesh(new THREE.ConeGeometry(r * 0.11, r * 0.4, 8), gold); p.position.set(Math.sin(a) * r * 0.53, r * 0.5, Math.cos(a) * r * 0.53); p.castShadow = true; g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.06, 10, 8), gold); b.position.set(Math.sin(a) * r * 0.53, r * 0.72, Math.cos(a) * r * 0.53); g.add(b);
    const j = new THREE.Mesh(new THREE.SphereGeometry(r * 0.07, 10, 8), ruby); j.position.set(Math.sin(a) * r * 0.56, r * 0.16, Math.cos(a) * r * 0.56); g.add(j); }
  return g;
}
export function tiara(r) {
  const g = new THREE.Group(), sil = std('#dfe6f2', { metalness: 0.95, roughness: 0.2 }), gem = std('#7fd4ff', { roughness: 0.05, emissive: '#2a7ab0', emissiveIntensity: 0.4 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(r * 0.5, r * 0.03, 8, 40, Math.PI), sil); arc.rotation.x = -Math.PI / 2; arc.rotation.z = Math.PI; g.add(arc);
  for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.2; const p = new THREE.Mesh(new THREE.ConeGeometry(r * 0.05, r * (i === 2 ? 0.32 : 0.18), 6), sil); p.position.set(Math.sin(a) * r * 0.5, r * (i === 2 ? 0.16 : 0.09), Math.cos(a) * r * 0.5); g.add(p); }
  const gm = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.08), gem); gm.position.set(0, r * 0.12, r * 0.52); g.add(gm);
  return g;
}
// the gold ball-gown skirt, on the hips (local units of the avatar)
function gown(c) {
  const hy = c.hipY, top = 0.65, bot = -hy + 0.04, prof = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, y = lerp(top, bot, u); const r = lerp(1.08, 1.95, Math.pow(u, 0.8)) + 0.05 * Math.sin(u * 30); prof.push(new THREE.Vector2(r, y)); }
  const tx = ctex(512, 256, (g, w, h) => { g.fillStyle = '#e8b13c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const x = (i + 0.5) * w / 16; g.strokeStyle = 'rgba(150,80,10,0.55)'; g.lineWidth = 3; g.beginPath(); for (let y = 20; y < h - 30; y += 22) { g.moveTo(x, y); g.bezierCurveTo(x - 9, y + 6, x - 9, y + 14, x, y + 20); g.moveTo(x, y); g.bezierCurveTo(x + 9, y + 6, x + 9, y + 14, x, y + 20); } g.stroke(); g.fillStyle = 'rgba(255,240,190,0.7)'; for (let y = 31; y < h - 30; y += 22) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }
    g.fillStyle = '#a3141e'; g.fillRect(0, h - 30, w, 30); g.fillStyle = '#f5c542'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.arc(x + 8, h - 15, 4, 0, 7); g.fill(); } g.fillStyle = '#a3141e'; g.fillRect(0, 0, w, 12); }, [4, 1]);
  tx.wrapS = THREE.RepeatWrapping;
  const geo = new THREE.LatheGeometry(prof, 48); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const m = new THREE.Mesh(geo, std('#ffffff', { map: tx, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; c.hips.add(m);
  { const pc = new THREE.Mesh(new THREE.CircleGeometry(prof[prof.length - 1].x - 0.02, 48), std('#8a1020', { roughness: 0.7, side: THREE.DoubleSide })); pc.rotation.x = -Math.PI / 2; pc.position.y = bot + 0.03; m.add(pc); }
  // the legs stay under the gown
  for (const l of c.legs) l.traverse((o) => { if (o.isMesh) o.visible = false; });
  return m;
}
// squash the skirt for sitting: k 0 standing .. 1 sitting on the ground
export function skirtSit(c, k) { const s = c.skirt; if (!s) return; const hy = c.hips.position.y, sy = Math.max(0.12, hy / c.hipY); for (const o of [s, ...(c.skirtRed || [])]) o.scale.set(1 + 0.28 * k, k > 0 ? sy : 1, 1 + 0.28 * k); }
