// ep932 (remake of Pile To Palace's "How a Bedroom Becomes a Trampoline Park", YouTube hcPm7pANsFU): the cut-away house.
// Units: studs (a person is about 5). The cut is the plane z = 0; the room is x +-HX, y 0..CE, z ZB..0; the attic above it to AP.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3, clamp, lerp } from './core.js';
import { plankTex, soilTex } from './tree927.js';
import { grassTex } from './hay953.js';

export const HX = 6.4, CE = 9.4, ZB = -8, AP = 19.6, EX = 7.6, EY = 8.9, PD = -5, FX = 3.0, FD = -9.6, GY = -0.4;
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b; };
export const box = (w, h, d, m, x, y, z, par) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
export const rbox = (w, h, d, r, m, x, y, z, par) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w * 0.49, h * 0.49, d * 0.49)), m, x, y, z, par);
export const cyl = (a, b, h, m, x, y, z, par, n = 18) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, par);
export function ctex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// UVs of a box / plane in world units
function uvw(m, tile, swap) { const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i); let a = ax > 0.7 ? z : x, b = ay > 0.7 ? z : y; if (swap) [a, b] = [b, a]; uv.setXY(i, a / tile, b / tile); } return m; }
const V2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
function board(poly, holes, depth, mat, tile, swap) { const s = new THREE.Shape(V2(poly)); holes.forEach((h) => s.holes.push(new THREE.Path(V2(h)))); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat); m.castShadow = m.receiveShadow = true; return uvw(m, tile, swap); }

export const PADC = { r: '#e8443c', y: '#f5c22e', g: '#3fb86a', o: '#f58a2c', b: '#3f94e8', p: '#ee8cc0' };
export const PF932 = ['oak-tree-50ee7c', 'broadleaf-oak-997c22', 'apple-tree-ef0ba0', 'berry-bush-ee4812', 'wildflower-68d3a1', 'grass-tuft-62e90c', 'wooden-fence-section-d72055', 'flower-bed-708e73', 'shovel-997c4d', 'floor-houseplant-8fad17', 'table-lamp-e25998', 'beach-ball-4b2a9b', 'pupil-backpack-d9b5fb', 'alcove-bookcase-83894d', 'suitcase-6c392f', 'wooden-crate-e46521', 'garden-rock-7f5d60', 'mailbox-8e36e8'];

// ---------------------------------------------------------------- the bed (its origin: the frame's middle, floor of the legs)
export function bed(par) {
  const g = new THREE.Group(); par.add(g); const wd = std('#ffffff', { map: plankTex('#c98a4a', 5) }), wh = std('#fff3df'), co = std('#f0605a', { roughness: 0.9 }), co2 = std('#ffd9c0', { roughness: 0.9 });
  uvw(rbox(6.4, 0.55, 3.2, 0.1, wd, 0, 0.55, 0, g), 4); rbox(0.35, 2.3, 3.3, 0.14, wd, -3.2, 1.15, 0, g); rbox(0.35, 1.25, 3.3, 0.14, wd, 3.2, 0.62, 0, g);
  rbox(6.0, 0.75, 2.95, 0.25, wh, 0, 1.15, 0, g); rbox(3.9, 0.62, 3.1, 0.25, co, 1.02, 1.3, 0, g); rbox(0.6, 0.66, 3.12, 0.22, co2, -0.85, 1.31, 0, g);
  rbox(1.4, 0.5, 2.2, 0.24, std('#ffffff'), -2.25, 1.65, 0, g);
  return g;
}

export async function house(scene, pf, pfMany) {
  const W = {}, G = new THREE.Group(); scene.add(G);
  const L = new THREE.TextureLoader(), img = async (f) => { const t = await L.loadAsync(`/web/assets/eggs/${f}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const eg1 = await img('llamacorn'), eg2 = await img('roblox_song');
  // ---- outside: lawn, trees, hedge, fence, clouds
  const gm = std('#ffffff', { map: grassTex(), roughness: 0.95 });
  { const s = new THREE.Shape(V2([[-300, 0], [300, 0], [300, 300], [-300, 300]])); s.holes.push(new THREE.Path(V2([[-HX, 0.01], [-HX, -ZB], [HX, -ZB], [HX, 0.01]]))); const ge = new THREE.ShapeGeometry(s); ge.rotateX(-Math.PI / 2); const P = ge.attributes.position, uv = ge.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 22, P.getZ(i) / 22); const m = new THREE.Mesh(ge, gm); m.position.y = GY; m.receiveShadow = true; G.add(m); }
  { const a = [], b = [], c = [];
    for (let i = 0; i < 16; i++) a.push({ x: -34 + i * 4.6 + hash(i) * 2, y: GY, z: -22 - 9 * hash(i + 3), ry: hash(i + 5) * 6, s: 0.72 + 0.25 * hash(i + 9) });
    for (let i = 0; i < 14; i++) b.push({ x: -45 + i * 7, y: GY, z: -40 - 12 * hash(i + 33), ry: hash(i + 35) * 6, s: 0.9 + 0.3 * hash(i + 39) });
    for (const [x, z, s] of [[-13.5, -11, 1.15], [14, -12, 1.2], [-19, -7, 1.0], [20, -6, 1.1]]) c.push({ x, y: GY, z, ry: x, s });
    const lit = (g) => g.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color(1.15, 1.75, 1.0)); } }); lit(pfMany('oak-tree-50ee7c', a, G)); lit(pfMany('broadleaf-oak-997c22', b, G)); pfMany('apple-tree-ef0ba0', c, G);
    const h = []; for (let i = 0; i < 30; i++) h.push({ x: -40 + i * 2.8, y: GY, z: -17 + hash(i) * 1.5, ry: i, s: 1.5 + hash(i + 7) * 0.5 }); pfMany('berry-bush-ee4812', h, G);
    const t = []; for (let i = 0; i < 160; i++) { const x = (hash(i) < 0.5 ? -1 : 1) * (7.6 + hash(i + 1) * 16); t.push({ x, y: GY, z: -0.4 - hash(i + 2) * 13, ry: i, s: 0.8 + hash(i + 4) * 0.6 }); } pfMany('grass-tuft-62e90c', t, G);
    const w = []; for (let i = 0; i < 50; i++) { const x = (i % 2 ? -1 : 1) * (7.8 + hash(i + 11) * 10); w.push({ x, y: GY, z: -0.6 - hash(i + 12) * 10, ry: i, s: 0.9 + hash(i) * 0.5 }); } pfMany('wildflower-68d3a1', w, G);
    const f = []; for (let i = 0; i < 22; i++) f.push({ x: -42 + i * 4, y: GY, z: -14.5, s: 0.9 }); pfMany('wooden-fence-section-d72055', f, G); }
  W.clouds = new THREE.Group(); { const cm = new THREE.MeshStandardMaterial({ color: '#fff6e8', roughness: 1, emissive: '#ffe9cf', emissiveIntensity: 0.4 }), cg = new THREE.IcosahedronGeometry(1, 3); for (let k = 0; k < 9; k++) { const c = new THREE.Group(); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(cg, cm); m.position.set(-9 + i * 3 + hash(k * 9 + i), 1.6 * Math.sin(i * 0.52) + hash(i + k), hash(i * 3 + k) * 2); m.scale.set(3 + 1.3 * hash(i + k * 5), 2 + hash(i + k), 2.4); c.add(m); } c.position.set(-110 + k * 27, 58 + 20 * hash(k * 3), -130); W.clouds.add(c); } } G.add(W.clouds);
  // ---- the soil's section
  const soil = std(new THREE.Color(1.55, 1.5, 1.4), { roughness: 0.95 }); soil.map = soilTex(); soil.map.repeat.set(1, 1);
  const face = (hole) => { const s = new THREE.Shape(V2([[-80, -70], [80, -70], [80, GY], [-80, GY]])); s.holes.push(new THREE.Path(V2(hole))); const ge = new THREE.ShapeGeometry(s), P = ge.attributes.position, uv = ge.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 11, P.getY(i) / 11); const m = new THREE.Mesh(ge, soil); m.receiveShadow = true; G.add(m); return m; };
  face([[-HX, GY - 0.001], [-HX, PD], [FX, PD], [FX, FD], [HX, FD], [HX, GY - 0.001]]);
  // turf lip, strata, stones, roots, worms, a bone and a small chest in the section
  for (const s of [-1, 1]) { const m = box(60, 0.5, 0.25, gm, s * (HX + 30.6), GY - 0.2, 0.05, G); uvw(m, 10); for (let i = 0; i < 40; i++) { const c = mesh(new THREE.ConeGeometry(0.16, 0.5 + 0.5 * hash(i), 5), std('#4c9a32'), s * (HX + 0.8 + hash(i + 2) * 9), GY - 0.5, 0.12, G); c.rotation.z = Math.PI + (hash(i + 4) - 0.5) * 0.5; } }
  { const st = [std('#b8a58c'), std('#97856f'), std('#cfbf9f')], ig = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 70; i++) { const x = -15 + 30 * hash(i + 60), y = -5.8 - 9 * hash(i + 61); if (x > FX - 0.8 && x < HX + 0.8 && y > FD - 0.8) continue; const m = mesh(ig, st[i % 3], x, y, 0, G); const r = 0.12 + 0.32 * hash(i + 63) ** 2; m.scale.set(r * 1.3, r, r * 0.7); m.rotation.set(i, i * 2, i * 3); }
    for (let i = 0; i < 16; i++) { const y = GY - 1 - 3.6 * hash(i + 81), s = i % 2 ? 1 : -1, m = mesh(ig, st[i % 3], s * (HX + 1 + 5 * hash(i + 82)), y, 0, G); m.scale.set(0.35, 0.26, 0.2); }
    const bn = std('#f3e6c8'), b = new THREE.Group(); cyl(0.16, 0.16, 2.2, bn, 0, 0, 0, b); for (const y of [-1.1, 1.1]) for (const x of [-0.18, 0.18]) mesh(new THREE.SphereGeometry(0.26, 16, 12), bn, x, y, 0, b); b.position.set(-3.6, -7.2, 0.05); b.rotation.z = 1.15; G.add(b);
    const ch = new THREE.Group(); rbox(1.7, 0.9, 0.6, 0.06, std('#8a5226'), 0, 0, 0, ch); const lid = cyl(0.45, 0.45, 1.7, std('#9a5f2e'), 0, 0.42, 0, ch); lid.rotation.z = Math.PI / 2; lid.scale.z = 0.65; for (const x of [-0.6, 0.6]) rbox(0.16, 1.45, 0.66, 0.04, std('#e8b63c', { metalness: 0.8, roughness: 0.3 }), x, 0.2, 0, ch); rbox(0.3, 0.36, 0.7, 0.05, std('#e8b63c', { metalness: 0.8, roughness: 0.3 }), 0, 0.3, 0, ch); ch.position.set(0.4, -9.4, 0); ch.rotation.z = -0.18; G.add(ch);
    W.worm = new THREE.Group(); G.add(W.worm); for (let i = 0; i < 9; i++) { const s = mesh(new THREE.SphereGeometry(0.17 - 0.008 * Math.abs(i - 4), 14, 10), std('#f08a9a'), i * 0.21, 0, 0, W.worm); s.userData.i = i; } W.worm.position.set(-5.8, -6.2, 0.08); }
  // the pit's inside
  const pw = std(new THREE.Color(1.75, 1.65, 1.5), { map: soil.map, roughness: 0.95, side: THREE.DoubleSide });
  const pl = (w, h, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pw); f(m); const uv = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w / 11, uv.getY(i) * h / 11); m.receiveShadow = true; G.add(m); return m; };
  const dz = -ZB; pl(HX * 2, -FD, (m) => m.position.set(0, FD / 2, ZB)); pl(dz, -FD, (m) => { m.rotation.y = Math.PI / 2; m.position.set(-HX, FD / 2, ZB / 2); }); pl(dz, -FD, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(HX, FD / 2, ZB / 2); });
  pl(FX + HX, dz, (m) => { m.rotation.x = -Math.PI / 2; m.position.set((FX - HX) / 2, PD, ZB / 2); }); pl(dz, PD - FD, (m) => { m.rotation.y = Math.PI / 2; m.position.set(FX, (PD + FD) / 2, ZB / 2); });
  pl(HX - FX, dz, (m) => { m.rotation.x = -Math.PI / 2; m.position.set((FX + HX) / 2, FD, ZB / 2); });
  W.plug = box(HX - FX, 1, dz, soil, (FX + HX) / 2, 0, ZB / 2 - 0.004, G); { const uv = W.plug.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.31, uv.getY(i) * 0.42); }
  W.setPlug = (top) => { W.plug.visible = top > FD + 0.02; W.plug.scale.y = Math.max(0.01, top - FD); W.plug.position.y = (top + FD) / 2; };
  // ---- walls
  const paper = ctex(512, 512, (c, w, h) => { c.fillStyle = '#6fb0e6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(20,60,140,.05)'; c.fillRect(i * 64, 0, 64, h); } c.fillStyle = 'rgba(255,246,214,.42)'; for (let i = 0; i < 18; i++) { const x = (i % 4) * 128 + (Math.floor(i / 4) % 2) * 64 + 32, y = Math.floor(i / 4) * 128 + 60; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 5 : 12; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } });
  const wm = std('#ffffff', { map: paper, roughness: 0.9 }), cut = std('#fff2de', { roughness: 0.8 }), wt = std('#fff4e4', { roughness: 0.5 });
  const DR = { x0: -5.5, x1: -2.7, h: 6.8 }, WN = { x0: 3.35, x1: 5.15, y0: 3.4, y1: 6.5 };
  { const m = board([[-HX - 0.6, -0.4], [HX + 0.6, -0.4], [HX + 0.6, CE], [-HX - 0.6, CE]], [[[DR.x0, 0], [DR.x0, DR.h], [DR.x1, DR.h], [DR.x1, 0]], [[WN.x0, WN.y0], [WN.x0, WN.y1], [WN.x1, WN.y1], [WN.x1, WN.y0]]], 0.5, wm, 6.4); m.position.z = ZB - 0.5; G.add(m); }
  for (const s of [-1, 1]) { const m = uvw(box(0.6, CE + 0.4, dz, [wm, wm, cut, cut, cut, cut], s * (HX + 0.3), CE / 2 - 0.2, ZB / 2, G), 6.4); void m; box(0.12, 0.5, dz, wt, s * (HX - 0.06), 0.62, ZB / 2, G).visible = false; }
  // window: frame, glass, sill, curtains
  { const x = (WN.x0 + WN.x1) / 2, y = (WN.y0 + WN.y1) / 2, w = WN.x1 - WN.x0, h = WN.y1 - WN.y0, z = ZB + 0.06; for (const d of [-1, 1]) { box(0.22, h + 0.4, 0.2, wt, x + d * w / 2, y, z, G); box(w + 0.4, 0.22, 0.2, wt, x, y + d * h / 2, z, G); } box(0.12, h, 0.14, wt, x, y, z - 0.1, G); box(w, 0.12, 0.14, wt, x, y, z - 0.1, G); rbox(w + 0.9, 0.18, 0.55, 0.05, wt, x, WN.y0 - 0.15, z + 0.15, G);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: '#fff0cf', transparent: true, opacity: 0.16, roughness: 0.05 })); gl.position.set(x, y, z - 0.2); G.add(gl); W.curt = new THREE.Group(); G.add(W.curt); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const c = cyl(0.14, 0.17, h + 0.7, std('#ffb84a', { roughness: 0.9 }), x + d * (w / 2 + 0.02 + i * 0.16), y - 0.05, z + 0.22, W.curt, 10); void c; } }
  // the hall behind the door
  { const hm = std('#ffe3ae', { roughness: 0.9, emissive: '#ffc070', emissiveIntensity: 0.14, side: THREE.DoubleSide }), hf = std('#ffffff', { map: plankTex('#b9783e', 9) }), cx = (DR.x0 + DR.x1) / 2; uvw(box(4.4, 0.3, 5, hf, cx, -0.15, ZB - 2.9, G), 5); box(4.4, 9, 0.2, hm, cx, 4.4, ZB - 5.4, G); for (const s of [-1, 1]) box(0.2, 9, 5, hm, cx + s * 2.2, 4.4, ZB - 2.9, G); box(4.4, 0.2, 5, hm, cx, 8, ZB - 2.9, G);
    rbox(1.2, 1.5, 0.1, 0.04, std('#7a4a24'), cx + 0.5, 4.6, ZB - 5.25, G); rbox(0.95, 1.2, 0.12, 0.02, std('#8cc8a0'), cx + 0.5, 4.6, ZB - 5.22, G);
    for (const x of [DR.x0 - 0.14, DR.x1 + 0.14]) box(0.3, DR.h + 0.3, 0.2, wt, x, DR.h / 2 + 0.15, ZB + 0.06, G); box(DR.x1 - DR.x0 + 0.6, 0.32, 0.2, wt, cx, DR.h + 0.16, ZB + 0.06, G);
    const p = new THREE.PointLight('#ffbe6a', 26, 14, 1.8); p.position.set(cx, 6.4, ZB - 2.6); G.add(p); W.hallL = p;
    W.door = new THREE.Group(); W.door.position.set(DR.x0 + 0.02, 0, ZB + 0.02); G.add(W.door); const w = DR.x1 - DR.x0 - 0.06, dm = std('#fff0da', { roughness: 0.45 }); rbox(w, DR.h - 0.5, 0.18, 0.03, dm, w / 2, DR.h / 2 + 0.2, 0, W.door); for (const yy of [2.2, 5.0]) for (const z of [-0.1, 0.1]) { rbox(w - 0.8, yy < 3 ? 2.4 : 2.2, 0.06, 0.05, std('#f2dcbc'), w / 2, yy, z, W.door); rbox(w - 1.1, yy < 3 ? 2.1 : 1.9, 0.08, 0.05, dm, w / 2, yy, z, W.door); } for (const z of [-0.2, 0.2]) mesh(new THREE.SphereGeometry(0.15, 20, 16), std('#f0b83c', { metalness: 0.85, roughness: 0.25 }), w - 0.28, 3.5, z, W.door); W.DR = DR; }
  // back-wall dressing: the poster, a pennant string, warm fairy lights, a shelf
  W.deco = new THREE.Group(); G.add(W.deco);
  { const pt = ctex(256, 384, (c, w, h) => { c.fillStyle = '#3b48c4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffcf4a'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#fff2d8'; c.textAlign = 'center'; c.font = '900 58px Arial'; c.fillText('JUMP', w / 2, 96); c.font = '900 46px Arial'; c.fillText('HIGHER', w / 2, 345); c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(w / 2, 168, 34, 0, 7); c.fill(); c.strokeStyle = '#fff2d8'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(60, 270); c.quadraticCurveTo(w / 2, 310, 196, 270); c.stroke(); });
    rbox(2.0, 2.9, 0.08, 0.02, std('#ffffff', { map: null }), -0.9, 5.1, ZB + 0.06, W.deco); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.8), std('#ffffff', { map: pt })); p.position.set(-0.9, 5.1, ZB + 0.12); p.receiveShadow = true; W.deco.add(p);
    const wd = std('#ffffff', { map: plankTex('#c98a4a', 6) }); W.shelf = new THREE.Group(); uvw(rbox(2.2, 0.16, 0.8, 0.04, wd, 0, 0, 0.4, W.shelf), 3); ['#e8443c', '#f5c22e', '#3fb86a', '#3f94e8', '#f58a2c'].forEach((c, i) => rbox(0.2, 0.72 - 0.1 * (i % 3), 0.5, 0.03, std(c), -0.9 + i * 0.24, 0.45 - 0.05 * (i % 3), 0.4, W.shelf)); mesh(new THREE.SphereGeometry(0.28, 20, 16), std('#f58a2c'), 0.75, 0.36, 0.4, W.shelf); W.shelf.position.set(1.7, 5.6, ZB); W.deco.add(W.shelf); }
  { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(v3(lerp(-HX + 0.1, HX - 0.1, u), CE - 0.75 - 0.4 * Math.abs(Math.sin(u * Math.PI * 4)), ZB + 0.18)); } const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.035, 6), std('#3a5a30')); G.add(w); const bm = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffae3c', emissiveIntensity: 1.5 }); W.bulbs = bm; for (let i = 1; i < 40; i += 2) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), bm); b.position.copy(pts[i]).add(v3(0, -0.14, 0.05)); G.add(b); } }
  // skirting: the trampoline's pads hide it later
  // ---- ceiling slabs (fly off), the lamp
  W.ceil = []; const cm = std('#fff0da', { roughness: 0.85 });
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); box(HX / 2 + 0.28, 0.5, dz + 0.3, cm, 0, 0, 0, g); g.position.set(-HX - 0.5 + (i + 0.5) * (HX / 2 + 0.25), CE + 0.25, ZB / 2); g.userData.p = g.position.clone(); G.add(g); W.ceil.push(g); if (i === 3) { W.lamp = cyl(0.9, 1.1, 0.3, new THREE.MeshStandardMaterial({ color: '#fff0cc', emissive: '#ffc878', emissiveIntensity: 0.9 }), -0.6, -0.4, 0.6, g, 32); } }
  W.crack = new THREE.Group(); { const m = std('#5a4632'); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.3, l = 0.7 + hash(i) * 0.8, b = box(l, 0.03, 0.07, m, Math.cos(a) * l * 0.5, 0, Math.sin(a) * l * 0.5, W.crack); b.rotation.y = -a; } } W.crack.position.set(0.0, CE - 0.02, -3.6); G.add(W.crack);
  // ---- attic: gable wall, roof, rafters, ridge, boxes, the covers and the TOY FAN TV card
  const gw = std('#ffffff', { map: plankTex('#e8cfa4', 3), roughness: 0.85 });
  const half = (y) => EX * (AP - y) / (AP - EY); W.half = half;
  { const m = board([[-half(CE), CE], [half(CE), CE], [0, AP]], [], 0.4, gw, 7, true); m.position.z = ZB - 0.4; G.add(m); }
  const th = Math.atan2(AP - EY, EX), RL = Math.hypot(AP - EY, EX) + 1.2, rd = dz + 2.4, tile = ctex(512, 512, (c, w, h) => { c.fillStyle = '#b8452c'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2) * 32, y = j * 64; c.fillStyle = ['#d2573a', '#c24a30', '#dd6a45'][Math.floor(hash(i * 7 + j * 3) * 3)]; c.beginPath(); c.roundRect(x + 2, y, 60, 60, [0, 0, 26, 26]); c.fill(); } });
  const rw = std('#ffffff', { map: plankTex('#d8b582', 7), roughness: 0.85 }), rt = std('#ffffff', { map: tile, roughness: 0.8 }), tr = std('#c25a42', { roughness: 0.6 });
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * EX / 2 + s * 0.35, (AP + EY) / 2 - 0.5, 0); g.rotation.z = -s * th; G.add(g); const zc = ZB / 2 - 0.2;
    uvw(box(RL, 0.35, rd, rw, 0, 0.42, zc, g), 6); uvw(box(RL, 0.3, rd + 0.2, rt, 0, 0.75, zc, g), 5); rbox(RL + 0.15, 1.05, 0.5, 0.06, tr, 0, 0.52, zc + rd / 2 + 0.1, g); rbox(RL, 0.22, 0.56, 0.05, std('#ffe6c4'), 0, -0.06, zc + rd / 2 + 0.1, g);
    for (let i = 0; i < 5; i++) uvw(box(RL - 0.8, 0.42, 0.34, rw, 0, 0.05, -0.7 - i * 1.7, g), 4); }
  uvw(rbox(0.75, 1.0, rd, 0.06, rw, 0, AP - 1.35, ZB / 2 - 0.2, G), 4); rbox(1.2, 0.5, rd + 0.5, 0.2, tr, 0, AP + 0.55, ZB / 2 - 0.2, G);
  { const card = ctex(512, 192, (c) => { c.fillStyle = '#fff1d0'; c.fillRect(0, 0, 512, 192); c.strokeStyle = '#e8443c'; c.lineWidth = 14; c.strokeRect(12, 12, 488, 168); c.fillStyle = '#e8443c'; c.textAlign = 'center'; c.font = '900 74px Arial'; c.fillText('TOY FAN TV', 256, 124); });
    const pic = (t, w, h, x, y, r) => { const g = new THREE.Group(); rbox(w + 0.16, h + 0.16, 0.08, 0.03, std('#7a4a24'), 0, 0, 0, g); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: t })); m.position.z = 0.06; m.receiveShadow = true; g.add(m); g.position.set(x, y, ZB + 0.08); g.rotation.z = r; G.add(g); }; pic(eg1, 1.35, 1.35, -2.9, 12.4, 0.05); pic(eg2, 1.35, 1.35, 3.0, 12.3, -0.06); pic(card, 1.9, 0.72, 0, 15.0, 0.03);
    // a round attic window, warm
    const rr = mesh(new THREE.TorusGeometry(0.85, 0.16, 12, 36), wt, 0, 16.9, ZB + 0.1, G); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.82, 32), new THREE.MeshStandardMaterial({ color: '#ffdf9c', emissive: '#ffb648', emissiveIntensity: 0.55 })); gl.position.set(0, 16.9, ZB + 0.06); G.add(gl); box(0.1, 1.6, 0.1, wt, 0, 16.9, ZB + 0.1, G); box(1.6, 0.1, 0.1, wt, 0, 16.9, ZB + 0.1, G); void rr; }
  W.attic = new THREE.Group(); G.add(W.attic); { const a = pf('wooden-crate-e46521', { x: -4.6, y: CE + 0.5, z: -5, ry: 0.4, s: 0.6 }), b = pf('suitcase-6c392f', { x: 4.4, y: CE + 0.5, z: -5, ry: -0.4, s: 0.9 }), c = rbox(1.6, 1.2, 1.4, 0.04, std('#c99a62'), 2.4, CE + 1.1, -5.6, W.attic); c.rotation.y = 0.3; box(0.3, 0.02, 1.42, std('#e8d3a8'), 2.4, CE + 1.71, -5.6, W.attic).rotation.y = 0.3; W.attic.add(a, b); W.attic.children.forEach((o) => { o.userData.p = o.position.clone(); }); }
  // ---- bedroom floor (3 panels) + its furniture: they fly out
  W.fly = []; const fm = std('#ffffff', { map: plankTex('#e3b982', 4), roughness: 0.6 }); const add = (o, t0, v, spin) => { o.userData.p = o.position.clone(); o.userData.r = o.rotation.clone(); W.fly.push({ o, t0, v, spin }); if (!o.parent) G.add(o); };
  for (let i = 0; i < 3; i++) { const w = HX * 2 / 3, m = uvw(box(w - 0.02, 0.34, dz, fm, -HX + w * (i + 0.5), -0.17, ZB / 2, G), 5); add(m, 0, v3(0, 0, 0), v3(0, 0, 0)); m.userData.floor = i; }
  { const rug = new THREE.Group(); const rt2 = ctex(512, 256, (c, w, h) => { ['#f5c22e', '#f58a2c', '#fff0cc', '#e8443c', '#fff0cc'].forEach((k, i) => { c.fillStyle = k; const d = i * 22; c.beginPath(); c.roundRect(d, d, w - 2 * d, h - 2 * d, 40); c.fill(); }); }); rbox(5.0, 0.1, 2.7, 0.05, std('#ffffff', { map: rt2, roughness: 1 }), 0, 0.06, 0, rug); rug.position.set(-2.2, 0, -2.0); add(rug, 0, v3(), v3());
    const b = new THREE.Group(); W.bed0 = bed(b); b.position.set(2.9, 0, -6.1); add(b, 0, v3(), v3());
    const sh = pf('alcove-bookcase-83894d'); const bb = new THREE.Box3().setFromObject(sh), sz = bb.getSize(v3()); sh.scale.multiplyScalar(4.6 / sz.y); sh.position.set(-1.0, 0, -7.0); if (sz.x * 4.6 / sz.y < 2.6) add(sh, 0, v3(), v3());
    const pa = pf('floor-houseplant-8fad17', { x: -5.75, z: -5.0, s: 0.75 }); add(pa, 0, v3(), v3()); const ba = pf('beach-ball-4b2a9b', { x: 0.9, y: 0.0, z: -2.3, s: 0.9 }); add(ba, 0, v3(), v3()); const bp = pf('pupil-backpack-d9b5fb', { x: 4.9, z: -2.6, ry: -0.5, s: 0.9 }); add(bp, 0, v3(), v3()); }
  // each flies: [start, velocity, spin]
  const FL = [[1.05, v3(-7, 16, 26), v3(1.2, 0.4, -0.8)], [1.28, v3(2, 18, 26), v3(1.6, 0.2, 0.6)], [0.92, v3(13, 14, 22), v3(1.0, -0.6, -1.2)], [0.55, v3(-6, 15, 26), v3(2, 0.6, 0.6)], [0.3, v3(15, 11, 20), v3(0.4, 0.9, 1.0)]];
  W.fly.forEach((f, i) => { const d = FL[i] || [0.38 + 0.11 * (i - 4), v3((hash(i) - 0.5) * 22, 12 + 4 * hash(i + 1), 24), v3(3 * hash(i + 2), 3, 2)]; [f.t0, f.v, f.spin] = d; });
  W.setFly = (t) => { for (const f of W.fly) { const u = t - f.t0, o = f.o; o.visible = u < 1.05; if (u <= 0) { o.position.copy(o.userData.p); o.rotation.copy(o.userData.r); continue; } const e = u * u * 1.15 + u * 0.12, zf = Math.min(1, u * 2.2); o.position.set(o.userData.p.x + f.v.x * e, o.userData.p.y + f.v.y * e * zf, o.userData.p.z + f.v.z * e * 1.25); o.rotation.set(o.userData.r.x + f.spin.x * u * 1.6, o.userData.r.y + f.spin.y * u * 1.6, o.userData.r.z + f.spin.z * u * 1.6); } };
  // ---- the trampoline
  const T = W.T = new THREE.Group(); G.add(T);
  const mt = ctex(512, 512, (c, w, h) => { c.fillStyle = '#22304e'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(i, 0, 3, h); c.fillRect(0, i, w, 3); } });
  const NX = 72, NZ = 40, mg = new THREE.PlaneGeometry(1, 1, NX, NZ); mg.rotateX(-Math.PI / 2); const mat = W.mat = new THREE.Mesh(mg, std('#ffffff', { map: mt, roughness: 0.7, side: THREE.DoubleSide })); mat.receiveShadow = mat.castShadow = true; mat.frustumCulled = false; T.add(mat);
  const hemG = new THREE.PlaneGeometry(1, 1, NX, 1), hem = new THREE.Mesh(hemG, std('#3f94e8', { side: THREE.DoubleSide, roughness: 0.6 })); hem.frustumCulled = false; T.add(hem);
  { const uv = mg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 3); }
  // the mat follows a list of dents [{ x, z, d, r }]; xr = its right edge
  W.setMat = (dents, xr) => { const x0 = -HX + 0.55, z0 = ZB + 0.5, z1 = -0.02, P = mg.attributes.position, hP = hemG.attributes.position; const yAt = (x, z) => { const ex = clamp((x - x0) / 2.2) * clamp((xr - x) / 2.2), ez = clamp((z - z0) / 2.2) * lerp(0.55, 1, clamp(-z / 3)); let y = -0.04; for (const q of dents) { const r2 = ((x - q.x) ** 2 + (z - q.z) ** 2) / (q.r * q.r); if (r2 < 9) y -= q.d * Math.exp(-r2 * Math.sqrt(r2)) * Math.min(1, Math.sqrt(ex) * 1.1) * Math.min(1, ez * 1.2); } return y; }; W.matY = yAt;
    let k = 0; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++, k++) { const x = lerp(x0, xr, i / NX), z = lerp(z0, z1, j / NZ); P.setXYZ(k, x, yAt(x, z), z); } P.needsUpdate = true; mg.computeVertexNormals();
    for (let i = 0; i <= NX; i++) { const x = lerp(x0, xr, i / NX), y = yAt(x, z1); hP.setXYZ(i, x, y + 0.05, z1 + 0.02); hP.setXYZ(i + NX + 1, x, y - 0.17, z1 + 0.02); } hP.needsUpdate = true; hemG.computeVertexNormals(); };
  const pm = std('#2f86ea', { roughness: 0.45 }); W.rimB = []; { const n = 4; for (let i = 0; i < n; i++) W.rimB.push(rbox(HX * 2 / n - 0.06, 0.42, 0.85, 0.16, pm, -HX + HX * 2 / n * (i + 0.5), 0.06, ZB + 0.45, T)); W.rimL = []; W.rimR = []; for (let i = 0; i < 3; i++) { W.rimL.push(rbox(0.85, 0.42, dz / 3 - 0.06, 0.16, pm, -HX + 0.45, 0.06, ZB + dz / 3 * (i + 0.5) + 0.03, T)); W.rimR.push(rbox(0.85, 0.42, dz / 3 - 0.06, 0.16, pm, 0, 0.06, ZB + dz / 3 * (i + 0.5) + 0.03, T)); } }
  { const fr = std('#c9d0d8', { metalness: 0.8, roughness: 0.3 }); for (const x of [-HX + 0.3, 2.55]) for (const z of [-0.7, ZB + 0.8]) { cyl(0.13, 0.13, 4.8, fr, x, -2.6, z, T); cyl(0.4, 0.5, 0.18, fr, x, -4.9, z, T); } W.leg = [cyl(0.13, 0.13, 4.8, fr, HX - 0.3, -2.6, -0.7, T), cyl(0.13, 0.13, 4.8, fr, HX - 0.3, -2.6, ZB + 0.8, T)]; }
  // ---- wall pads (fly in): 3 rows on the back wall, both side walls
  W.pads = []; const pmat = {}; for (const k of 'rygo') pmat[k] = new THREE.MeshPhysicalMaterial({ color: PADC[k], roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const pad = (w, h, d, k, x, y, z, from, ord) => { const g = new THREE.Group(); rbox(w, h, d, 0.16, pmat[k], 0, 0, 0, g); if (d < w) mesh(new THREE.SphereGeometry(0.1, 12, 10), pmat[k], 0, 0, d / 2, g); G.add(g); g.position.set(x, y, z); W.pads.push({ g, p: g.position.clone(), from, ord }); };
  const rows = ['oryg', 'rygo', 'ygor'], ph = 2.65; const cols = [-1.72, -0.1, 1.52, 4.25 + 1.25]; let o = 0;
  for (let j = 0; j < 3; j++) { for (let i = 0; i < 3; i++) pad(1.56, ph - 0.08, 0.4, rows[j][i], cols[i], 0.5 + ph * (j + 0.5), ZB + 0.26, v3(6 + 3 * i, 6, 14), o++); pad(0.95, ph - 0.08, 0.4, rows[j][3], 5.9, 0.5 + ph * (j + 0.5), ZB + 0.26, v3(8, 5, 12), o++); }
  pad(2.9, ph - 0.08, 0.4, 'g', 3.9, 0.5 + ph * 0.5, ZB + 0.26, v3(7, 2, 14), o++);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const z = ZB + 0.5 + 1.87 * (i + 0.5); pad(0.42, ph - 0.08, 1.8, 'r', -HX + 0.23, 0.5 + ph * (j + 0.5), z, v3(-2, 12, 16), 3 + j * 2 + i); pad(0.42, ph - 0.08, 1.8, 'g', HX - 0.23, 0.5 + ph * (j + 0.5), z, v3(3, 13, 16), 5 + j * 2 + i); }
  W.setPads = (t, t0, t1) => { for (const p of W.pads) { const a = t0 + (t1 - t0) * p.ord / 14, u = clamp((t - a) / 0.34), e = 1 - (1 - u) ** 3; p.g.visible = u > 0; p.g.position.copy(p.p).addScaledVector(p.from, 1 - e); p.g.rotation.set((1 - e) * 2, (1 - e) * 1.2, (1 - e) * 1.6); const pop = t > a + 0.34 ? 1 + 0.1 * Math.exp(-(t - a - 0.34) * 14) * Math.sin((t - a - 0.34) * 40) : 1; p.g.scale.setScalar(pop); } };
  // ---- the foam blocks
  const bs = 1.04, fc = ['y', 'p', 'b', 'o', 'g'].map((k) => new THREE.Color(PADC[k]).lerp(new THREE.Color('#fff1d8'), 0.28)), list = []; let n = 0;
  for (let j = 0; j < 9; j++) for (let k = 0; k < 7; k++) for (let i = 0; i < 3; i++) { if (j < 7 && k > 2) continue; const top = j >= 8, jt = top ? 0.3 : 0.06; list.push({ p: v3(FX + 0.62 + i * 1.12 + (hash(n) - 0.5) * jt * 0.5, FD + 0.56 + j * 1.085 + (hash(n + 1) - 0.5) * jt, -0.62 - k * 1.12 + (hash(n + 2) - 0.5) * jt), r: v3((hash(n + 3) - 0.5) * jt * 1.6, (hash(n + 4) - 0.5) * jt * 2, (hash(n + 5) - 0.5) * jt * 1.6), j, k, i, n, c: fc[Math.floor(hash(n * 1.7 + 6) * 5)] }); n++; }
  for (const q of list) { q.p.x = clamp(q.p.x, FX + 0.56, HX - 0.56); }
  const fi = W.foam = new THREE.InstancedMesh(new RoundedBoxGeometry(bs, bs, bs, 3, 0.16), std('#ffffff', { roughness: 0.92 }), list.length); fi.castShadow = fi.receiveShadow = true; fi.frustumCulled = false; G.add(fi); list.forEach((q, i) => fi.setColorAt(i, q.c));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = v3(1, 1, 1), Pp = v3();
  // fall: [t0, t1]; bursts [{ t, x, z }]; heads [{ x, z, r }] push the top blocks aside
  W.setFoam = (t, t0, t1, bursts, heads) => { let c = 0; for (const q of list) { const a = t0 + (t1 - t0 - 0.35) * (q.j / 8) + 0.06 * hash(q.n + 9), u = t - a; if (u < 0) { M.makeScale(0, 0, 0); fi.setMatrixAt(c++, M); continue; }
    Pp.copy(q.p); E.set(q.r.x, q.r.y, q.r.z); const f = clamp(u / 0.32); if (f < 1) { Pp.y += 15 * (1 - f * f); E.x += (1 - f) * 2; E.z += (1 - f) * 3; } else if (u < 0.62) Pp.y += 0.35 * Math.sin((u - 0.32) / 0.3 * Math.PI);
    let gone = false; if (q.j >= 8) { for (const h of heads) { const dx = Pp.x - h.x, dz2 = Pp.z - h.z, d = Math.hypot(dx, dz2) || 0.01; if (d < 0.75 * Math.min(1, h.r)) gone = true; else if (d < h.r) { const k = Math.min(0.3, h.r - d); Pp.x += dx / d * k; Pp.z += dz2 / d * k; Pp.y += 0.5 * k; } } Pp.x = clamp(Pp.x, FX + 0.56, HX - 0.56); Pp.z = Math.min(Pp.z, -0.5); }
    if (q.j >= 8) for (const b of bursts) { const T2 = 0.75 + 0.5 * hash(q.n + 13 + b.t), w = t - b.t; if (w > 0 && w < T2) { const v = w / T2, hh = (1.2 + 4.2 * hash(q.n + 17 + b.t) ** 1.6) * (b.a ?? 1) * (q.k ? 1 : 0.12); Pp.y += hh * 4 * v * (1 - v); const dx = (hash(q.n + 21 + b.t) - 0.5) * (q.k ? 3.2 : 0.3) * Math.sin(v * Math.PI); Pp.x = clamp(Pp.x + dx, FX + 0.3, HX - 1.0); Pp.z += (hash(q.n + 23) - 0.35) * 1.4 * Math.sin(v * Math.PI) * (q.k ? 0.6 : 0); if (q.k) E.x += Math.round(hash(q.n + 25) * 2) * Math.PI * v; if (q.k) E.z += Math.round(hash(q.n + 27) * 2) * Math.PI * v; } }
    if (gone) M.makeScale(0, 0, 0); else M.compose(Pp, Q.setFromEuler(E), S1); fi.setMatrixAt(c++, M); } fi.instanceMatrix.needsUpdate = true; };
  // ---- the hanging bed
  W.hang = new THREE.Group(); G.add(W.hang); W.hbed = bed(W.hang); const rp = std('#f0dcae', { roughness: 0.9 });
  W.hookY = AP - 1.85; for (const x of [-3.0, 3.0]) for (const z of [-1.4, 1.4]) { const a = v3(x, 0.7, z), b = v3(x * 0.04, 7.75, z), d = b.clone().sub(a), m = cyl(0.07, 0.07, d.length(), rp, 0, 0, 0, W.hang, 10); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); const k = mesh(new THREE.SphereGeometry(0.15, 14, 10), rp, a.x, a.y, a.z, W.hang); void k; }
  for (const z of [-1.4, 1.4]) mesh(new THREE.TorusGeometry(0.28, 0.08, 10, 24), std('#b8bec6', { metalness: 0.9, roughness: 0.3 }), 0, 7.8, z, W.hang);
  W.hang.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return W;
}
// the 4-point comic stars: list [{ t0, pos, n, sp, size }] plus one big flash star
export function starFX(scene, n = 60) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const st = (R, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r : R; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.fill(); }; st(63, 14, '#ffb52e'); st(52, 9, '#fffbe8'); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const sp = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false })); s.renderOrder = 30; s.visible = false; scene.add(s); return s; });
  return { set(t, bursts, orbit) { let k = 0; for (const b of bursts) { const u = t - b.t0; if (u < 0 || u > 0.75) continue; if (u < 0.14 && k < n) { const s = sp[k++]; s.visible = true; s.position.copy(b.pos); s.material.rotation = 0.3; s.scale.setScalar(b.size * (1.2 + 6 * u)); }
    for (let i = 0; i < b.n && k < n; i++) { const a = i / b.n * 6.283 + hash(b.t0 + i) * 0.6, v = b.sp * (0.6 + 0.6 * hash(i + b.t0 * 3)), e = 1 - (1 - u / 0.75) ** 2, s = sp[k++]; s.visible = true; s.position.set(b.pos.x + Math.cos(a) * v * e, b.pos.y + Math.sin(a) * v * e - 1.2 * u * u, b.pos.z + 0.3); s.material.rotation = a + u * 5; s.scale.setScalar(Math.max(0.01, b.size * 0.42 * (1 - u / 0.75))); } }
    for (const o of orbit) for (let i = 0; i < 4 && k < n; i++) { const a = t * 6 + i * 1.571, s = sp[k++]; s.visible = true; s.position.set(o.x + Math.cos(a) * 1.15, o.y + 0.12 * Math.sin(a * 2), o.z + Math.sin(a) * 0.8 + 0.4); s.material.rotation = t * 3 + i; s.scale.setScalar(0.5 + 0.12 * Math.sin(a)); }
    for (; k < n; k++) sp[k].visible = false; } };
}
export function textSprite(txt, o = {}) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.font = `900 ${o.px || 150}px ITTInter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#000'; g.strokeText(txt, 512, 128); g.fillStyle = o.color || '#fff'; g.fillText(txt, 512, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false })); s.renderOrder = 31; return s; }
