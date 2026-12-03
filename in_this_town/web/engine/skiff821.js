// ep821 (remake of Glopsicle's "The nonchalant friend", YouTube Short rBttX9PrOR4): the props, built in code. Authored in metres and
// scaled to scene units (S = 3.4 a metre, the Polyfork convention). Nothing here keeps state between frames: the director
// (web/episodes/ep821.js) sets every value from t.
//   skiff()        a small white open skiff, 4.6 m: a lofted hull (white topsides, a blue boot stripe, red bottom), a wooden gunwale
//                  cap and rubrails, ribs, a slatted sole (floor) with NO thwarts across the middle (a body reclines on the floor),
//                  a stern bench, a bow deck with a cleat. Boat-local: +z the bow, y up, the sole's top at SOLE, the keel at y = 0.
//                  .hw(z) the hull's half-width at the gunwale (m), .sh(z) the gunwale's height (m)
//   paddle()       a wooden paddle (grip at the origin, blade along -y)
//   lifeVest()     an orange life vest folded into a pillow
//   lifeRing()     an orange-and-white ring buoy
//   banner(text)   the advertising banner towed behind the seaplane: .set(t) ripples it (vertex wave, opaque)
//   gulls(n)       code-built gulls: .set(t, list of { p, yaw, flap, s })
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3 } from './core.js';

export const S = 3.4;
export const SOLE = 0.14;                 // the floor's top (m, boat-local)
export const BENCH = { z0: -2.02, z1: -1.55, top: 0.44 };
export const STERN = -2.1, BOW = 2.5;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const shad = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };
const wrapS = (g) => { const w = new THREE.Group(); g.scale.setScalar(S); w.add(g); for (const k of Object.keys(g)) if (!(k in w)) w[k] = g[k]; w.inner = g; return w; };

// the hull lines (metres)
export const hw = (z) => {
  if (z <= -0.4) return 0.78 + 0.07 * (1 - ((z + 0.4) / -1.7) ** 2);
  const u = Math.min(1, (z + 0.4) / (BOW + 0.4)); return 0.85 * Math.pow(Math.max(0, 1 - u ** 2.1), 0.62);
};
export const sh = (z) => 0.8 + 0.2 * Math.pow((z - STERN) / (BOW - STERN), 3);
const kb = (z) => 0.0 + 0.5 * Math.max(0, (z - 1.2) / 1.3) ** 2;
const secY = (z, a) => kb(z) + (sh(z) - kb(z)) * Math.pow(Math.abs(a), 3.2);

function hullGeo(inset = 0, NZ = 60, NA = 40) {
  const pos = [], col = [], idx = [];
  const white = new THREE.Color('#f6f5ef'), blue = new THREE.Color('#2f6fb8'), red = new THREE.Color('#b8332e');
  for (let i = 0; i <= NZ; i++) {
    const z = STERN + (BOW - STERN) * (i / NZ) - (i === NZ ? 0.001 : 0);
    const w = Math.max(0.004, hw(z) - inset);
    for (let j = 0; j <= NA; j++) {
      const a = -1 + 2 * (j / NA), y = secY(z, a) + inset * (1 - Math.abs(a) ** 6);
      pos.push(w * Math.sign(a) * Math.pow(Math.abs(a), 0.9), Math.min(y, sh(z)), z);
      const top = sh(z);
      const c = inset > 0 ? white : y > top - 0.2 && y < top - 0.11 ? blue : y < 0.2 ? red : white;
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j, b = a + NA + 1;
    if (inset > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function transomGeo(inset) {
  const sp = new THREE.Shape(), NA = 40;
  for (let j = 0; j <= NA; j++) { const a = -1 + 2 * (j / NA), w = hw(STERN) - inset; const x = w * Math.sign(a) * Math.pow(Math.abs(a), 0.9), y = Math.min(secY(STERN, a) + inset, sh(STERN)); if (j) sp.lineTo(x, y); else sp.moveTo(x, y); }
  sp.closePath(); return new THREE.ShapeGeometry(sp);
}
function railTube(side, dy, dx, r) {
  const pts = []; for (let i = 0; i <= 50; i++) { const z = STERN + 0.01 + (BOW - STERN - 0.04) * (i / 50); pts.push(v3(side * (hw(z) + dx), sh(z) + dy, z)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, r, 8, false);
}

export function skiff() {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(hullGeo(0), std('#ffffff', { vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }));
  const inner = new THREE.Mesh(hullGeo(0.05), std('#eef0ea', { roughness: 0.6, side: THREE.DoubleSide }));
  g.add(outer, inner);
  const tr = new THREE.Mesh(transomGeo(0), std('#f6f5ef', { roughness: 0.45, side: THREE.DoubleSide })); tr.position.z = STERN; g.add(tr);
  const tri = new THREE.Mesh(transomGeo(0.05), std('#eef0ea', { side: THREE.DoubleSide })); tri.position.z = STERN + 0.05; g.add(tri);
  // the transom's top edge
  const wood = std('#9a6a3e', { roughness: 0.6 }), woodD = std('#7a5230', { roughness: 0.65 }), blue = std('#2f6fb8', { roughness: 0.4 }), steel = std('#c9ced3', { roughness: 0.25, metalness: 0.8 });
  { const cap = new THREE.Mesh(new RoundedBoxGeometry(hw(STERN) * 2 + 0.06, 0.06, 0.08, 2, 0.02), wood); cap.position.set(0, sh(STERN) + 0.02, STERN + 0.02); g.add(cap); }
  for (const s of [-1, 1]) {
    g.add(new THREE.Mesh(railTube(s, 0.015, -0.025, 0.035), wood));        // the gunwale cap
    g.add(new THREE.Mesh(railTube(s, -0.07, 0.012, 0.028), blue));         // the rubrail
  }
  // ribs inside the hull, above the sole only (the floor between them stays clear)
  for (const z of [-1.3, -0.6, 0.1, 0.8, 1.45]) {
    const pts = []; for (let j = 0; j <= 20; j++) { const a = 0.5 + 0.5 * (j / 20); const w = hw(z) - 0.06; pts.push(v3(w * Math.pow(a, 0.9), Math.min(secY(z, a) + 0.05, sh(z) - 0.03), z)); }
    for (const s of [-1, 1]) { const p = pts.map((q) => v3(q.x * s, q.y, q.z)).filter((q) => q.y > SOLE); if (p.length > 2) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, 0.022, 6, false), wood)); }
  }
  // the sole: slats over a dark gap (z -1.95 .. 1.55); each slat as wide as the hull allows at that height
  const solW = (z) => { const top = sh(z) - kb(z), a = Math.pow(Math.max(0, SOLE - 0.05 - kb(z)) / top, 1 / 3.2); return Math.max(0.1, (hw(z) - 0.05) * Math.pow(a, 0.9) - 0.01); };
  { const z0 = -1.95, z1 = 1.5, n = 5;
    for (let k = 0; k < n; k++) { const xa = -1 + (2 * k + 1) / n; const zz = []; for (let z = z0; z <= z1 + 1e-6; z += 0.05) if (Math.abs(xa) * solW(z) * 1.0 < solW(z) - 0.08) zz.push(z);
      if (zz.length < 2) continue; const za = zz[0], zb = zz[zz.length - 1];
      const halfW = Math.min(solW(za), solW(zb)), sw = (2 * halfW) / n - 0.035;
      const sl = new THREE.Mesh(new RoundedBoxGeometry(sw, 0.035, zb - za, 2, 0.012), k % 2 ? wood : std('#a8774a', { roughness: 0.6 })); sl.position.set(xa * halfW, SOLE - 0.018, (za + zb) / 2); g.add(sl); }
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, z1 - z0), std('#3b3a36', { roughness: 0.9 })); under.position.set(0, SOLE - 0.05, (z0 + z1) / 2); under.scale.x = 0.62; g.add(under); }
  // the stern bench (a box seat on cleats) and the bow deck
  { const w = (hw(BENCH.z1) - 0.07) * 2, b = new THREE.Mesh(new RoundedBoxGeometry(w, 0.05, BENCH.z1 - BENCH.z0, 2, 0.015), wood); b.position.set(0, BENCH.top - 0.025, (BENCH.z0 + BENCH.z1) / 2); g.add(b);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, BENCH.top - SOLE - 0.05, 0.03), woodD); fr.position.set(0, (BENCH.top + SOLE) / 2 - 0.02, BENCH.z1 - 0.03); g.add(fr); }
  { const z0 = 1.75, sp = new THREE.Shape(); sp.moveTo(-(hw(z0) - 0.04), 0); sp.lineTo(hw(z0) - 0.04, 0);
    for (let i = 1; i <= 12; i++) { const z = z0 + (BOW - 0.04 - z0) * (i / 12); sp.lineTo(Math.max(0.01, hw(z) - 0.04), z - z0); }
    for (let i = 12; i >= 1; i--) { const z = z0 + (BOW - 0.04 - z0) * (i / 12); sp.lineTo(-Math.max(0.01, hw(z) - 0.04), z - z0); }
    const dg = new THREE.ExtrudeGeometry(sp, { depth: 0.04, bevelEnabled: false }); dg.rotateX(Math.PI / 2); const d = new THREE.Mesh(dg, wood); d.position.set(0, sh(z0) - 0.04, z0); g.add(d);
    const cl = new THREE.Group(); const c1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.16, 4, 8), steel); c1.rotation.x = Math.PI / 2; c1.position.y = 0.05; cl.add(c1);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.05, 8), steel); l.position.set(0, 0.025, s * 0.04); cl.add(l); }
    cl.position.set(0, sh(2.1) - 0.0, 2.1); g.add(cl); }
  // the bow eye (steel ring) and a painter line hanging from it
  { const eye = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 16), steel); eye.position.set(0, 0.62, BOW - 0.02); g.add(eye); }
  // drain plug and a registration number on the bow (canvas decal)
  for (const s of [-1, 1]) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d'); x.fillStyle = '#1d2a44'; x.font = '900 70px Arial'; x.textAlign = 'center'; x.fillText('FL 2193 SC', 256, 72);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const z = 1.35, d = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.14), new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
    const yy = sh(z) - 0.32, a = 0.98, x0 = hw(z) * a + 0.004;
    d.position.set(s * x0, yy, z); d.rotation.y = s * Math.PI / 2 - s * 0.32; g.add(d); }
  // the dry mask: a depth-only lid over the hull's opening (below the gunwale), drawn after the opaque pass and before the sea
  // (the sea is transparent, renderOrder 1): the water plane never shows inside the boat. No colour is written.
  { const sp = new THREE.Shape(), N = 40, y0 = 0.72;
    for (let i = 0; i <= N; i++) { const z = STERN + 0.06 + (BOW - 0.1 - STERN - 0.06) * (i / N); const x = Math.max(0.005, hw(z) - 0.03); if (i) sp.lineTo(x, z); else sp.moveTo(x, z); }
    for (let i = N; i >= 0; i--) { const z = STERN + 0.06 + (BOW - 0.1 - STERN - 0.06) * (i / N); sp.lineTo(-Math.max(0.005, hw(z) - 0.03), z); }
    const mg = new THREE.ShapeGeometry(sp); mg.rotateX(Math.PI / 2);
    const mm = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: THREE.DoubleSide }));
    mm.position.y = y0; mm.renderOrder = 0; mm.userData.noAO = true; mm.userData.dryMask = true; g.add(mm); g.dry = mm; }
  g.hw = hw; g.sh = sh; g.solW = solW;
  const w = shad(wrapS(g)); g.dry.castShadow = false; g.dry.receiveShadow = false; return w;
}

export function paddle() {
  const g = new THREE.Group(), wood = std('#b07c48', { roughness: 0.55 }), tip = std('#2f6fb8', { roughness: 0.4 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 10), wood); shaft.position.y = -0.52; g.add(shaft);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), wood); grip.rotation.z = Math.PI / 2; g.add(grip);
  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.5, 0.025, 3, 0.012), wood); blade.position.y = -1.25; g.add(blade);
  const band = new THREE.Mesh(new RoundedBoxGeometry(0.205, 0.06, 0.028, 2, 0.01), tip); band.position.y = -1.47; g.add(band);
  return shad(wrapS(g));
}

export function lifeVest() {
  const g = new THREE.Group(), o = std('#ff6a1a', { roughness: 0.65 }), strap = std('#2a2c33', { roughness: 0.7 }), refl = std('#e8eef2', { roughness: 0.3, metalness: 0.2 });
  const b = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.36, 4, 0.07), o); g.add(b);
  for (const z of [-0.08, 0.08]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.165, 0.035), strap); s.position.z = z; g.add(s); }
  const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.005, 0.04), refl); r.position.set(0, 0.083, 0); g.add(r);
  const bk = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.04, 0.05, 2, 0.01), strap); bk.position.set(0.18, 0.09, 0.08); g.add(bk);
  return shad(wrapS(g));
}

export function lifeRing() {
  const g = new THREE.Group(), N = 8;
  for (let i = 0; i < N; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 12, 10, Math.PI * 2 / N), std(i % 2 ? '#f4f4f0' : '#ff5a1f', { roughness: 0.5 })); t.rotation.z = i * Math.PI * 2 / N; g.add(t); }
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 48), std('#d9cfb8', { roughness: 0.8 })); rope.position.z = 0.0; rope.scale.setScalar(1.27); g.add(rope);
  return shad(wrapS(g));
}

export function banner(lines = ['YOUR AD HERE!', 'CALL 1-800-555-0123']) {
  const W0 = 9, H0 = 1.6, cv = document.createElement('canvas'); cv.width = 2048; cv.height = 364; const x = cv.getContext('2d');
  x.fillStyle = '#fff6d8'; x.fillRect(0, 0, 2048, 364); x.strokeStyle = '#d0352f'; x.lineWidth = 26; x.strokeRect(13, 13, 2022, 338);
  x.fillStyle = '#d0352f'; x.font = '900 190px Arial Black, Arial'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(lines[0], 70, 182);
  x.fillStyle = '#1d3b7a'; x.font = '900 92px Arial'; x.fillText(lines[1].split(' ')[0], 1500, 120); x.font = '900 84px Arial'; x.fillText(lines[1].split(' ').slice(1).join(' '), 1500, 240);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(W0, H0, 48, 4); geo.translate(-W0 / 2, 0, 0);   // the leading edge at x = 0, trailing along -x
  const base = geo.attributes.position.array.slice();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.75 }));
  const g = new THREE.Group(); g.add(m);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, H0 + 0.2, 8), std('#3a3a3a')); g.add(pole);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), std('#d9d2c0', { roughness: 0.8 })); rope.rotation.z = Math.PI / 2; g.add(rope); g.rope = rope;
  g.set = (t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3], k = -bx / W0; p.array[i * 3 + 2] = Math.sin(bx * 1.3 + t * 11) * 0.22 * k + Math.sin(bx * 0.5 - t * 4) * 0.12 * k; } p.needsUpdate = true; geo.computeVertexNormals(); };
  return shad(wrapS(g));
}

export function gulls(n = 6) {
  const g = new THREE.Group(), white = std('#f3f4f2', { roughness: 0.6 }), grey = std('#a9b0b8', { roughness: 0.6 }), tipM = std('#2b2d31', { roughness: 0.6 }), beak = std('#f2b632', { roughness: 0.5 });
  const birds = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 4, 10), white); body.rotation.x = Math.PI / 2; b.add(body);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), white); hd.position.set(0, 0.04, 0.25); b.add(hd);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), beak); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.03, 0.35); b.add(bk);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.12), white); tail.position.set(0, 0, -0.27); b.add(tail);
    const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.07, 0.03, 0.02); const w = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.02, 0.2, 2, 0.008), grey); w.position.x = s * 0.31; p.add(w);
      const tp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.16), tipM); tp.position.x = s * 0.62; p.add(tp); b.add(p); return { p, s }; });
    b.wings = wings; g.add(b); birds.push(b);
  }
  const w = wrapS(g);
  w.set = (t, list) => birds.forEach((b, i) => { const L = list[i]; b.visible = !!L; if (!L) return; b.position.copy(L.p).multiplyScalar(1 / S); b.rotation.set(0, L.yaw, 0); b.scale.setScalar(L.s || 1);
    const f = Math.sin(t * (L.rate || 7) + i * 1.7) * (L.flap ?? 0.6); b.wings.forEach(({ p, s }) => { p.rotation.z = s * f; }); });
  return w;
}
