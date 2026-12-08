// ep971 ("Never Try to Outsmart a Genie", remake of YouTube LF3lAx2ehx4): the living room at golden hour and the genie kit.
//   room971(scene)        the dressed room: plank floor, rug, panelled walls, brick fireplace (burning), window, sofa, shelves, posters
//   brassLamp()           the oil lamp (origin = its base's centre; spout toward +x, handle toward -x)
//   genieBody(c)          turns a bald blocky avatar into the genie: lavender-blue skin, painted grey beard, vest, sash, cuffs, earring
//   smokeTail(parent)     the swirling tail in place of the legs (.set(t)); wishGlyph() the glowing wish counter
// Units: studs (S = 3.4 a metre). Everything moving is a pure function of t.
import * as THREE from 'three';
import { v3, clamp, lerp, smooth } from './core.js';
import { Batch, surf, paint } from './kit.js';
import { sofa, plant } from './home.js';
import { pf, pfBox, S } from './shadowtown.js';

export const ROOM = { x0: -13, x1: 13, zb: -10, h: 24 };
export const PF971 = ['armchair-980c7c', 'floor-lamp-f0ba3f', 'table-lamp-e25998', 'floor-houseplant-8fad17', 'alcove-bookcase-83894d', 'lounge-drum-table-13d029', 'wall-clock-0c555c', 'woven-storage-basket-983d80', 'coffee-cup-90be67'];
const basic = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

function rugTex() {
  return cv(1024, 720, (x, w, h) => {
    x.fillStyle = '#2b4a72'; x.fillRect(0, 0, w, h);
    const fr = (m, c, l) => { x.strokeStyle = c; x.lineWidth = l; x.strokeRect(m, m, w - 2 * m, h - 2 * m); };
    fr(22, '#e2b45a', 10); fr(60, '#6e2430', 46); fr(92, '#e2b45a', 6);
    for (let i = 0; i < 22; i++) for (const y of [60, h - 60]) { x.save(); x.translate(70 + i * (w - 140) / 21, y); x.rotate(Math.PI / 4); x.fillStyle = i % 2 ? '#e8c987' : '#c8542e'; x.fillRect(-10, -10, 20, 20); x.restore(); }
    for (let i = 1; i < 14; i++) for (const xx of [60, w - 60]) { x.save(); x.translate(xx, 60 + i * (h - 120) / 14); x.rotate(Math.PI / 4); x.fillStyle = i % 2 ? '#e8c987' : '#c8542e'; x.fillRect(-10, -10, 20, 20); x.restore(); }
    for (let k = 5; k > 0; k--) { x.fillStyle = ['#e2b45a', '#7a2a30', '#d8a45a', '#f0dcae', '#7a2a30'][k - 1]; x.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, r = k * 34 * (i % 2 ? 0.86 : 1.08); x.lineTo(w / 2 + Math.cos(a) * r * 1.5, h / 2 + Math.sin(a) * r); } x.fill(); }
    for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${R1(i) < 0.5 ? '0,0,0' : '255,235,200'},0.06)`; x.fillRect(R1(i + 0.3) * w, R1(i + 0.7) * h, 3, 2); }
  });
}

export function room971(scene) {
  const pending = []; const g = new THREE.Group(); scene.add(g);
  const { x0, x1, zb, h } = ROOM, W = x1 - x0;
  const noShadow = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = false; }); return o; };
  // floor + walls (the shell casts no shadow: the key comes in over it)
  { const b = new Batch(); b.box(surf('plank', '#a8703f', { roughness: 0.55 }), 70, 0.4, 60, 0, -0.2, 12, { r: 0.02 }); g.add(noShadow(b.done())); }
  { const b = new Batch(), wall = surf('stucco', '#74a6b4'), pan = paint('#7d4d2e', { roughness: 0.6 }), trim = paint('#5f3921', { roughness: 0.55 });
    b.box(wall, W + 2, h, 0.6, 0, h / 2, zb - 0.3, { r: 0.02 }); b.box(wall, 0.6, h, 44, x0 - 0.3, h / 2, zb + 22, { r: 0.02 }); b.box(wall, 0.6, h, 44, x1 + 0.3, h / 2, zb + 22, { r: 0.02 });
    b.box(pan, W, 3.6, 0.12, 0, 1.8, zb + 0.06, { r: 0.02 }); b.box(trim, W, 0.3, 0.36, 0, 3.7, zb + 0.14, { r: 0.06 }); b.box(trim, W, 0.6, 0.3, 0, 0.3, zb + 0.14, { r: 0.06 });
    for (let x = x0 + 1; x < x1; x += 1.6) b.box(trim, 0.16, 3.2, 0.2, x, 2, zb + 0.1, { r: 0.03 });
    for (const s of [-1, 1]) { const xw = s < 0 ? x0 : x1; b.box(pan, 0.12, 3.6, 44, xw - s * 0.06, 1.8, zb + 22, { r: 0.02 }); b.box(trim, 0.3, 0.3, 44, xw - s * 0.12, 3.7, zb + 22, { r: 0.06 }); }
    for (let z = zb + 2; z < 16; z += 6.5) b.box(trim, W, 0.9, 1.0, 0, 15.6, z, { r: 0.1 });   // ceiling beams
    g.add(noShadow(b.done())); }
  // the rug
  { const m = new THREE.Mesh(new THREE.BoxGeometry(17, 0.08, 11.5), [0, 0, 1, 0, 0, 0].map((k) => new THREE.MeshStandardMaterial(k ? { map: rugTex(), roughness: 0.95 } : { color: '#2b4a72', roughness: 0.95 }))); m.position.set(0, 0.05, 1.2); m.receiveShadow = true; g.add(m); }
  // the fireplace: brick breast, arched opening, mantel, logs, flames
  const fire = new THREE.Group(); fire.position.set(0.4, 0, zb); g.add(fire);
  { const b = new Batch(), br = surf('brick', '#a06a54'), dk = paint('#1c1310', { roughness: 1 }), wood = surf('plank', '#5a3520', { roughness: 0.5 }), st = surf('concrete', '#8a7a6a');
    b.box(br, 2.1, 5.6, 1.9, -3.2, 2.8, 0.95, { r: 0.05 }); b.box(br, 2.1, 5.6, 1.9, 3.2, 2.8, 0.95, { r: 0.05 }); b.box(br, 8.5, 1.5, 1.9, 0, 4.85, 0.95, { r: 0.05 });
    b.box(br, 6.2, 18.5, 1.2, 0, 14.8, 0.6, { r: 0.05 });
    b.box(dk, 4.4, 4.2, 0.2, 0, 2.1, 0.12); b.box(st, 9.4, 0.35, 3.4, 0, 0.17, 1.7, { r: 0.06 });
    b.box(wood, 9.4, 0.5, 2.6, 0, 5.85, 1.2, { r: 0.1 }); for (const s of [-1, 1]) b.box(wood, 0.6, 0.9, 1.7, s * 3.4, 5.2, 1.1, { r: 0.1 });
    for (const [x, z, r] of [[-0.6, 0.8, 0.3], [0.6, 0.85, -0.25], [0, 1.15, 0.1]]) b.add(surf('plank', '#4a2d1b'), new THREE.CylinderGeometry(0.28, 0.3, 2.6, 12), x * 0.4, 0.75 + (z > 1 ? 0.3 : 0), z, r, 0, Math.PI / 2);
    // mantel clutter: candles, books, a brass pot, a framed photo
    const bk = ['#31527a', '#a8382c', '#3c6b4a', '#c99a3a', '#6a3f78']; bk.forEach((c, i) => b.box(paint(c, { roughness: 0.7 }), 0.28, 1.2 + (i % 3) * 0.18, 0.95, -3.8 + i * 0.32, 6.72 + (i % 3) * 0.09, 1.1, { r: 0.03 }));
    for (const [x, hh] of [[3.2, 1.5], [3.75, 1.0], [2.75, 0.75]]) b.cyl(paint('#f0e2c0'), 0.2, 0.22, hh, x, 6.1 + hh / 2, 1.2);
    b.box(wood, 1.7, 1.3, 0.14, -1.2, 6.8, 0.8, { r: 0.04, rx: -0.15 }); b.box(paint('#ecd9b0'), 1.4, 1.0, 0.16, -1.2, 6.8, 0.82, { r: 0.02, rx: -0.15 });
    b.done(fire); }
  const flames = []; for (let i = 0; i < 9; i++) { const geo = new THREE.SphereGeometry(0.5, 14, 14); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 0.5; const n = 1 - Math.pow(y, 1.4) * 0.96; p.setX(k, p.getX(k) * n); p.setZ(k, p.getZ(k) * n); p.setY(k, y * 2.6); }
    const m = new THREE.Mesh(geo, basic(i < 4 ? '#ff5a12' : i < 7 ? '#ffa02a' : '#ffe07a', i < 4 ? 1.1 : 1.35)); m.userData.noAO = true; m.position.set((R1(i) - 0.5) * 2.2, 0.75, 0.75 + i * 0.07); m.userData.s = i < 4 ? 1 : i < 7 ? 0.7 : 0.42; fire.add(m); flames.push(m); }
  const candles = [[3.2, 1.5], [3.75, 1.0], [2.75, 0.75]].map(([x, hh]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), basic('#ffd070', 1.6)); m.scale.y = 2; m.position.set(x, 6.35 + hh, 1.2); m.userData.noAO = true; fire.add(m); return m; });
  const fl = new THREE.PointLight('#ff8a3a', 60, 26, 1.6); fl.position.set(0, 2.2, 2.6); fire.add(fl);
  // the window in the left part of the back wall: a sunset sky, mullions, curtains
  { const w = new THREE.Group(); w.position.set(-8.6, 8.6, zb + 0.05); g.add(w);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.6), new THREE.MeshBasicMaterial({ toneMapped: false, map: cv(256, 256, (x) => { const q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#5d7fc0'); q.addColorStop(0.45, '#f3b27a'); q.addColorStop(0.75, '#ff9a4a'); q.addColorStop(1, '#e0683a'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff0b8'; x.beginPath(); x.arc(176, 168, 20, 0, 7); x.fill(); x.fillStyle = '#5b3a3c'; x.beginPath(); x.moveTo(0, 256); for (let i = 0; i <= 16; i++) x.lineTo(i * 16, 214 - 18 * Math.sin(i * 0.9) - 8 * Math.sin(i * 2.3)); x.lineTo(256, 256); x.fill(); }) })); sky.position.z = 0.1; w.add(sky);
    const b = new Batch(), t = paint('#f0e0c4', { roughness: 0.5 }), cu = paint('#c9a35a', { roughness: 0.95 }), rod = paint('#b98a3a', { metalness: 0.7, roughness: 0.35 });
    for (const s of [-1, 1]) { b.box(t, 0.4, 6.2, 0.4, s * 2.8, 0, 0.2, { r: 0.05 }); b.box(t, 6, 0.4, 0.4, 0, s * 2.9, 0.2, { r: 0.05 }); }
    b.box(t, 0.2, 5.6, 0.25, 0, 0, 0.2); b.box(t, 5.4, 0.2, 0.25, 0, 0.4, 0.2); b.box(t, 6.8, 0.25, 0.9, 0, -3.1, 0.4, { r: 0.06 });
    b.add(rod, new THREE.CylinderGeometry(0.1, 0.1, 8.6, 12), 0, 3.7, 0.7, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.cyl(cu, 0.24, 0.3, 8.4, s * (2.7 + i * 0.28), -0.55, 0.6 + (i % 2) * 0.16, { seg: 10 });
    b.done(w); }
  // furniture: the brown leather sofa (left), the grey armchair (right), lamps, plants, shelves
  { const so = sofa({ w: 11.5, color: '#7a4526', cushion: '#d9a03a' }); so.position.set(-6.9, 0, -4.6); so.rotation.y = 0.12; g.add(so); }
  const put = (id, hgt, x, z, ry = 0, y = 0) => { const bx = pfBox(id), s = hgt / ((bx.max.y - bx.min.y) * S); const m = pf(id, { x, y: y - bx.min.y * S * s, z, ry, s }); g.add(m); return m; };
  put('armchair-980c7c', 4.6, 8.2, -4.2, -0.5);
  put('floor-lamp-f0ba3f', 9.6, 5.6, -7.3, 0);
  put('floor-houseplant-8fad17', 6.2, 11.2, -7.6, 0.4);
  put('lounge-drum-table-13d029', 2.5, -12.0, 1.6, 0);
  put('table-lamp-e25998', 2.9, -12.0, 1.6, 0, 2.5);
  put('woven-storage-basket-983d80', 2.0, 4.9, -8.0, 0.2);
  put('alcove-bookcase-83894d', 11.5, 10.2, zb + 1.1, 0);
  put('wall-clock-0c555c', 1.9, 0.4, zb + 1.4, 0, 12.6);
  { const p = plant({ size: 1.1, pot: '#b8673a', seed: 9 }); p.position.set(-12, 0, -8.4); g.add(p); }
  // warm bulbs: floor lamp, table lamp (point lights), a string of festoon lights over the mantel
  const l1 = new THREE.PointLight('#ffb86a', 55, 24, 1.7); l1.position.set(5.6, 8.6, -6.2); g.add(l1);
  const l2 = new THREE.PointLight('#ffb468', 26, 16, 1.7); l2.position.set(-11.4, 5.2, 2.4); g.add(l2);
  for (let i = 0; i < 23; i++) { const u = i / 22, x = lerp(x0 + 0.4, x1 - 0.4, u), y = 13.6 - 1.5 * Math.abs(Math.sin(u * Math.PI * 3)); const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), basic('#ffd08a', 1.5)); m.position.set(x, y, zb + 1.5); m.userData.noAO = true; g.add(m); }
  // easter eggs: the two song covers framed, the TOY FAN TV card
  { const tl = new THREE.TextureLoader(), fr = paint('#3d2516', { roughness: 0.5 });
    const pic = (tex, w, hh, x, y) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, hh + 0.35, 0.2), fr); f.position.set(x, y, zb + 0.15); f.castShadow = f.receiveShadow = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); m.position.set(x, y, zb + 0.27); g.add(f, m); };
    const ld = (s) => { const t = tl.load(s, undefined); pending.push(new Promise((k) => { const c = () => (t.image?.complete && t.image.width ? k() : setTimeout(c, 30)); c(); })); t.colorSpace = THREE.SRGBColorSpace; return t; };
    pic(ld('/web/assets/eggs/llamacorn.jpg'), 2.0, 2.0, 5.2, 9.6); pic(ld('/web/assets/eggs/roblox_song.jpg'), 2.0, 2.0, -4.3, 9.2);
    pic(cv(512, 256, (x) => { x.fillStyle = '#e8344f'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.font = '900 92px sans-serif'; x.textAlign = 'center'; x.fillText('TOY FAN', 256, 118); x.fillText('TV', 256, 222); }), 1.7, 0.85, 5.2, 7.4); }
  return { g, pending, set(t) { flames.forEach((m, i) => { const f = 0.5 + 0.5 * Math.sin(t * (9 + i * 1.7) + i * 2.1), q = m.userData.s; m.scale.set(q * (0.95 + 0.2 * f), q * (0.75 + 0.45 * f), q * 0.8); m.rotation.z = 0.12 * Math.sin(t * (5 + i) + i); });
    candles.forEach((m, i) => { m.scale.set(1, 1.9 + 0.3 * Math.sin(t * 8 + i * 2), 1); }); fl.intensity = 60 * (1 + 0.1 * Math.sin(t * 11) + 0.07 * Math.sin(t * 17.3)); } };
}

export function brassLamp() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#e8a83a', metalness: 0.75, roughness: 0.26, emissive: '#6a3c08', emissiveIntensity: 0.35 });
  const pts = [[0.02, 0], [0.4, 0], [0.42, 0.06], [0.2, 0.14], [0.17, 0.22], [0.42, 0.32], [0.58, 0.48], [0.55, 0.62], [0.34, 0.72], [0.28, 0.76], [0.3, 0.8], [0.2, 0.9], [0.09, 0.98], [0.11, 1.06], [0.06, 1.14], [0, 1.16]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), m); g.add(body);
  // spout: a swept taper; handle: a torus arc
  const c = new THREE.CatmullRomCurve3([v3(0.35, 0.48, 0), v3(0.7, 0.5, 0), v3(0.98, 0.68, 0), v3(1.22, 0.86, 0)]);
  const tg = new THREE.TubeGeometry(c, 20, 0.2, 14); { const p = tg.attributes.position; for (let i = 0; i <= 20; i++) { const ce = c.getPointAt(i / 20), k = lerp(1.0, 0.5, i / 20) + (i > 18 ? 0.15 : 0); for (let j = 0; j <= 14; j++) { const q = i * 15 + j; p.setXYZ(q, ce.x + (p.getX(q) - ce.x) * k, ce.y + (p.getY(q) - ce.y) * k, p.getZ(q) * k); } } tg.computeVertexNormals(); }
  g.add(new THREE.Mesh(tg, m)); const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshStandardMaterial({ color: '#2a1506' })); mouth.position.set(1.22, 0.87, 0); g.add(mouth);
  const ha = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.065, 12, 30), m); ha.position.set(-0.72, 0.56, 0); g.add(ha);
  for (const [r, y] of [[0.585, 0.48], [0.44, 0.67]]) { const ri = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 40), new THREE.MeshStandardMaterial({ color: '#fff0b0', metalness: 0.7, roughness: 0.25 })); ri.rotation.x = Math.PI / 2; ri.position.y = y; g.add(ri); }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: '#4a5cf0', emissive: '#3040d0', emissiveIntensity: 0.6, roughness: 0.15 })); gem.position.set(0, 0.5, 0.58); g.add(gem);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g;
}

const nameOf = (o) => ((o.material?.map?.image && (o.material.map.image.currentSrc || o.material.map.image.src)) || o.material?.name || '').replace(/\.(jpg|png)$/i, '').split('/').pop();
export const SKIN = '#7f8fe6';
export function genieBody(c) {
  const skinM = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7, emissive: SKIN, emissiveIntensity: 0.1 });
  c.root.traverse((o) => { if (!o.isMesh) return; const n = nameOf(o);
    if (/acc_/i.test(n)) o.visible = false;
    else if (/(Arm|Hand|UpperTorso)$/i.test(n)) o.material = skinM;
    else if (/LowerTorso$/i.test(n)) { o.material = skinM; o.visible = false; } });
  c.legs.forEach((l) => { l.visible = false; });
  // the beard and the fringe of grey round the bald head: painted into the head's skin by local position, so the face sheet stays on top
  const hb = new THREE.Box3(); c.headParts.forEach((m) => { m.geometry.computeBoundingBox(); hb.union(m.geometry.boundingBox); });
  const hm = c.headParts[0].material; hm.color.set('#8c9bee'); hm.emissive.set(SKIN);
  hm.onBeforeCompile = (sh) => { sh.uniforms.uMin = { value: hb.min }; sh.uniforms.uMax = { value: hb.max };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; uniform vec3 uMin, uMax;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = (vLP - uMin) / (uMax - uMin); float ax = abs(q.x - 0.5) * 2.0;
        float jag = 0.012 * sin(q.x * 70.0) + 0.01 * sin(q.z * 60.0 + 1.0);
        float front = smoothstep(0.45, 0.6, q.z);
        float lineF = 0.40 + 0.30 * smoothstep(0.62, 0.98, ax) + jag;          // jaw + sideburns
        float lineB = 0.68 + jag;                                               // the fringe at the sides and back
        float ln = mix(lineB, lineF, front);
        float bd = 1.0 - smoothstep(ln - 0.008, ln + 0.008, q.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.46, 0.5), bd);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= (1.0 - bd * 0.7);'); };
  hm.needsUpdate = true;
  const add = (p, m) => { p.add(m); m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return m; };
  const hc = hb.getCenter(v3()), hw = (hb.max.x - hb.min.x) / 2, hz = (hb.max.z - hb.min.z) / 2, beard = paint('#77777f', { roughness: 0.95 }), gold = paint('#f0b23c', { metalness: 0.55, roughness: 0.3 });
  // a chin tuft (a tapered, curled lock from the chin) and a gold earring
  { const pts = [v3(0, 0.05, hz * 0.55), v3(0, -0.1, hz * 0.85), v3(0, -0.3, hz * 0.98), v3(0.02, -0.5, hz * 1.12)]; const cu = new THREE.CatmullRomCurve3(pts); const tg = new THREE.TubeGeometry(cu, 16, 0.19, 14); const p = tg.attributes.position; for (let i = 0; i <= 16; i++) { const ce = cu.getPointAt(i / 16), k = Math.max(0.03, 1 - Math.pow(i / 16, 1.5)); for (let j = 0; j <= 14; j++) { const q = i * 15 + j; p.setXYZ(q, ce.x + (p.getX(q) - ce.x) * k * 1.25, ce.y + (p.getY(q) - ce.y) * k, ce.z + (p.getZ(q) - ce.z) * k); } } tg.computeVertexNormals();
    const m = new THREE.Mesh(tg, beard); m.position.set(hc.x, hb.min.y, hc.z); add(c.headParts[0].parent, m); }
  { const e = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 10, 24), gold); e.position.set(hb.max.x + 0.02, hb.min.y + (hb.max.y - hb.min.y) * 0.28, hc.z); e.rotation.y = Math.PI / 2; add(c.headParts[0].parent, e); }
  // the vest: measured on the torso's own meshes
  const tb = new THREE.Box3(); c.torso.updateMatrixWorld(true); const inv = c.torso.matrixWorld.clone().invert();
  c.torso.traverse((o) => { if (o.isMesh && /Torso$/i.test(nameOf(o)) || o.isMesh && o.material === skinM && o.parent === c.torso) { o.geometry.computeBoundingBox(); tb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
  if (tb.isEmpty()) tb.set(v3(-1, 0, -0.5), v3(1, 2, 0.5));
  const tw = tb.max.x - tb.min.x, th = tb.max.y - tb.min.y, tz1 = tb.max.z, tz0 = tb.min.z, cx = (tb.min.x + tb.max.x) / 2, vb = new Batch(), vest = paint('#b5752a', { roughness: 0.75 }), trim = gold, under = paint('#4038b0', { roughness: 0.8 });
  const y0 = tb.min.y + th * 0.12;
  for (const s of [-1, 1]) { vb.box(vest, tw * 0.31, th * 0.88, 0.1, cx + s * tw * 0.34, y0 + th * 0.44, tz1 + 0.05, { r: 0.04 }); vb.box(trim, 0.09, th * 0.88, 0.13, cx + s * tw * 0.18, y0 + th * 0.44, tz1 + 0.06, { r: 0.03 }); }
  vb.box(vest, tw * 0.98, th * 0.88, 0.1, cx, y0 + th * 0.44, tz0 - 0.05, { r: 0.04 });
  for (const s of [-1, 1]) vb.box(vest, tw * 0.3, 0.1, tz1 - tz0 + 0.2, cx + s * tw * 0.34, tb.max.y + 0.03, (tz0 + tz1) / 2, { r: 0.04 });
  vb.box(under, tw * 0.36, th * 0.8, 0.04, cx, y0 + th * 0.36, tz1 + 0.015, { r: 0.01 });
  vb.box(trim, tw + 0.14, 0.34, tz1 - tz0 + 0.26, cx, tb.min.y + 0.14, (tz0 + tz1) / 2, { r: 0.1 });
  vb.add(paint('#d8322c', { roughness: 0.2, emissive: '#701008' }), new THREE.OctahedronGeometry(0.2), cx, tb.min.y + 0.14, tz1 + 0.16);
  add(c.torso, vb.done());
  // gold cuffs at the wrists
  c.elbow.forEach((e) => { const b = new THREE.Box3(); e.children.forEach((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().translate(m.position)); } }); if (b.isEmpty()) return; const ce = b.getCenter(v3()), sz = b.getSize(v3()); const k = new Batch(); k.box(vest, sz.x + 0.1, sz.y * 0.42, sz.z + 0.1, ce.x, b.min.y + sz.y * 0.56, ce.z, { r: 0.06 }); for (const q of [0.38, 0.74]) k.box(trim, sz.x + 0.16, 0.08, sz.z + 0.16, ce.x, b.min.y + sz.y * q, ce.z, { r: 0.03 }); add(e, k.done()); });
  return { tb };
}

// the tail: a tapered, swirling tube from the waist to a curled tip (rebuilt each frame from t); parent space: y down from the hips
export function smokeTail(parent, o = {}) {
  const NU = 56, NV = 22, pos = new Float32Array((NU + 1) * NV * 3), col = new Float32Array((NU + 1) * NV * 3), idx = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * NV + j, b = i * NV + (j + 1) % NV, c = a + NV, d = b + NV; idx.push(a, b, c, b, d, c); }
  const A = new THREE.Color('#3b34b4'), B = new THREE.Color('#5a5ae6'), C = new THREE.Color('#b9a8ff'), tmp = new THREE.Color();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: '#2a24a0', emissiveIntensity: 0.22, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const rx0 = o.rx ?? 1.0, rz0 = o.rz ?? 0.52, len = o.len ?? 2.3;
  const P = (s, t) => { const w = 0.16 * s * Math.sin(t * 2.1 - s * 5); const k = smooth(0.5, 1, s);
    return v3(0.3 * Math.sin(s * 5.6) * smooth(0, 0.35, s) - 1.25 * k + w, -len * (s < 0.62 ? s / 0.62 : 1 + 0.06 * Math.sin((s - 0.62) / 0.38 * Math.PI)) + 0.75 * Math.pow(smooth(0.66, 1, s), 1.3), 0.12 * Math.sin(s * 4 + t * 1.4) * s); };
  m.tip = v3();
  m.set = (t) => {
    const p = v3(), q = v3(), tan = v3(), side = v3(), fw = v3();
    for (let i = 0; i <= NU; i++) { const s = i / NU; p.copy(P(s, t)); q.copy(P(Math.min(1, s + 0.01), t)); tan.copy(q).sub(P(Math.max(0, s - 0.01), t)).normalize();
      side.set(0, 0, 1).cross(tan).normalize(); if (s < 0.03) side.set(-1, 0, 0); fw.copy(tan).cross(side).normalize();
      const prof = s < 0.18 ? 1 + 0.02 * Math.sin(s / 0.18 * Math.PI) : Math.pow(Math.max(0, 1 - (s - 0.18) / 0.82), 0.85); const rx = Math.max(0.02, rx0 * prof), rz = Math.max(0.02, lerp(rz0, rx0 * 0.62, smooth(0, 0.3, s)) * prof);
      const sw = Math.pow(0.5 + 0.5 * Math.sin(s * 11 - t * 2.4), 2); 
      for (let j = 0; j < NV; j++) { const a = j / NV * Math.PI * 2, fold = 1 + 0.07 * smooth(0.02, 0.15, s) * Math.sin(a * 3 + s * 13 - t * 2.6); const k = (i * NV + j) * 3;
        const sq = s < 0.12 ? lerp(1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 1 / 4), 1, s / 0.12) : 1;   // the waist matches the blocky torso
        pos[k] = p.x + side.x * Math.cos(a) * rx * fold * sq + fw.x * Math.sin(a) * rz * fold * sq; pos[k + 1] = p.y + side.y * Math.cos(a) * rx * fold * sq + fw.y * Math.sin(a) * rz * fold * sq; pos[k + 2] = p.z + side.z * Math.cos(a) * rx * fold * sq + fw.z * Math.sin(a) * rz * fold * sq;
        tmp.copy(A).lerp(B, 0.35 * sw + 0.3 * (0.5 + 0.5 * Math.sin(a * 3 + s * 13 - t * 2.6))).lerp(C, smooth(0.55, 1, s) * 0.8); col[k] = tmp.r; col[k + 1] = tmp.g; col[k + 2] = tmp.b; } }
    m.tip.copy(P(1, t)); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  m.P = P; m.set(0); return m;
}

// the wish counter: a glowing gold numeral in a ring (a billboard); .set(text, scale, spin)
export function wishGlyph() {
  const g = new THREE.Group(), tex = {};
  const draw = (s) => tex[s] ||= cv(512, 512, (x) => { x.clearRect(0, 0, 512, 512); x.fillStyle = 'rgba(58,24,8,0.86)'; x.beginPath(); x.arc(256, 256, 224, 0, 7); x.fill(); x.strokeStyle = '#ffb52e'; x.lineWidth = 14; x.beginPath(); x.arc(256, 256, 218, 0, 7); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(256, 256, 188, 0, 7); x.stroke(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.beginPath(); x.moveTo(256 + Math.cos(a) * 194, 256 + Math.sin(a) * 194); x.lineTo(256 + Math.cos(a) * 212, 256 + Math.sin(a) * 212); x.stroke(); }
    x.font = `900 ${s === '∞' ? 270 : 280}px ITTInter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 26; x.strokeStyle = '#a04c00'; x.lineJoin = 'round'; x.strokeText(s, 256, 272); x.fillStyle = '#ffe27a'; x.fillText(s, 256, 272); });
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.46, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.userData.noAO = true; m.renderOrder = 5; g.add(m);
  ['1', '3', '∞'].forEach(draw);
  g.set = (s, k, cam) => { g.visible = !!s && k > 0.02; if (!g.visible) return; if (m.material.map !== tex[s]) { m.material.map = draw(s); m.material.needsUpdate = true; } g.scale.setScalar(k); g.quaternion.copy(cam.quaternion); };
  g.visible = false; return g;
}
void clamp;
