// Episode 764 (UNH-005 "The Terms and Conditions of Snooze"): the sets and props, all built here or loaded by name.
//   const N = await snoozeSets(scene);
// Places (scene units, S = 3.4 a metre): the bedroom of a beach house on stilts at the origin (bed head at -z, the sash window
// and the wall that drops like a dock gate at +x, the door to the hall at -x), the beach falling away to the sea at +x; the
// open sea round SEA; the island court round COURT. Polyfork: the Open Plan kit (bed, bedside table, wardrobe, rug, lamp,
// curtains, art, plant: web/assets/pfkits/openplan, createAsset with knobs) and single models in web/assets/polyfork (palms,
// boulders, grass, parasol, rope coil, lifebuoy): credits in web/assets/polyfork/LICENCE_ep764.md. The villagers' props
// (Moai, zodiac furniture, cherry, bell bag) are the local-only ripped models (engine/acnh.js loadProp). Built here in code:
// the room shell, the twin-bell alarm clock (two scales, a hammer, the clock faces 7:00..7:45), the contract ribbon and roll,
// the wall calendar with its tearable TUESDAY page, the clipboard, the neckerchief, the captain's hat, the robe, the pillow
// and its tiny tie, the gavel, the coffee, the rope, the cake, the court furniture, the sand, the sea surface.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, clamp, lerp, smooth, rng } from './core.js';
import { Batch, surf, paint } from './kit.js';
import { wallpaper } from './pastel.js';
import { loadProp } from './acnh.js';

export const S = 3.4;
// the room (interior half sizes) and the world's levels
export const RX = 2.4 * S, RZ = 2.6 * S, RH = 3.0 * S;
export const SAND0 = -4.5;            // the sand under the house
export const WATER = -6.1;            // the sea's surface
export const SEA = v3(320, 0, 0);     // where the bed sails
export const COURT = v3(760, 0, 0);   // the island court (its sand top at y = COURTY)
export const COURTY = -4.2;

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const shadowAll = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; if (parent) parent.add(b); return b; }
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.cv = cv; return t; }

// ---------------------------------------------------------------- model loading
const GL = new GLTFLoader(), CACHE = new Map();
export async function glb(path) {
  if (!CACHE.has(path)) CACHE.set(path, GL.loadAsync(path).then((g) => g.scene));
  const s = (await CACHE.get(path)).clone(true);
  return shadowAll(s);
}
// a Polyfork single model, sized in metres as authored -> scene units
export async function pf(id, { s = 1 } = {}) { const g = new THREE.Group(), m = await glb(`/web/assets/polyfork/${id}.glb`); m.scale.setScalar(S * s); g.add(m); return g; }
// an Open Plan part built with its own knobs (createAsset from its .mjs)
export async function op(key, knobs = {}) {
  const mod = await import(`/web/assets/pfkits/openplan/${key}.mjs`);
  const a = mod.createAsset({ THREE, ...knobs }); const g = new THREE.Group(); a.scale.setScalar(S); g.add(a); return shadowAll(g);
}
export const sizeOf = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

// ---------------------------------------------------------------- the alarm clock
// origin at its feet, face toward +z, about 2.6 clock units tall; .setTime(i) (0..5 -> 7:00..7:45), .ring(k, t) (hammer + shake)
const TIMES = ['7:00', '7:09', '7:18', '7:27', '7:36', '7:45'];
function clockFace(i) {
  return canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
    g.strokeStyle = '#1d1d22'; g.lineWidth = 10; g.beginPath(); g.arc(c, c, c - 8, 0, 7); g.stroke();
    g.fillStyle = '#1d1d22'; g.font = '900 64px ITTInter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; if (k % 3 === 0) g.fillText(String(k), c + Math.sin(a) * 190, c - Math.cos(a) * 190); else { g.save(); g.translate(c + Math.sin(a) * 200, c - Math.cos(a) * 200); g.rotate(a); g.fillRect(-5, -16, 10, 32); g.restore(); } }
    // the digital window: the running gag for the second watch
    g.fillStyle = '#20232b'; g.fillRect(c - 96, c + 64, 192, 82); g.fillStyle = '#ff5a3c'; g.font = '900 66px ITTInter, Arial'; g.fillText(TIMES[i], c, c + 108);
    const [hh, mm] = TIMES[i].split(':').map(Number), ah = ((hh % 12) + mm / 60) / 12 * Math.PI * 2, am = mm / 60 * Math.PI * 2;
    const hand = (a, L, W, col) => { g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(-W / 2, 24); g.lineTo(-W / 2 * 0.6, -L); g.lineTo(W / 2 * 0.6, -L); g.lineTo(W / 2, 24); g.fill(); g.restore(); };
    hand(ah, 120, 22, '#1d1d22'); hand(am, 190, 14, '#1d1d22');
    g.fillStyle = '#e8443a'; g.beginPath(); g.arc(c, c, 16, 0, 7); g.fill();
  });
}
export function alarmClock() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const red = std('#e23b33', { roughness: 0.35, metalness: 0.15 }), chrome = std('#e4e6ea', { roughness: 0.18, metalness: 0.95 }), dark = std('#2a2b30', { roughness: 0.5 });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.75, 48), red); shell.rotation.x = Math.PI / 2; shell.position.y = 1.25; body.add(shell);
  const bez = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.08, 10, 48), chrome); bez.position.set(0, 1.25, 0.38); body.add(bez);
  const faces = TIMES.map((_, i) => clockFace(i));
  const fm = new THREE.MeshStandardMaterial({ map: faces[0], roughness: 0.4, emissive: '#ffffff', emissiveMap: faces[0], emissiveIntensity: 0.08 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), fm); face.position.set(0, 1.25, 0.381); body.add(face);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 12, 0, Math.PI * 2, 0, 0.5), std('#ffffff', { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.12 }));
  glass.rotation.x = Math.PI / 2; glass.scale.set(1, 0.25, 1); glass.position.set(0, 1.25, 0.3); body.add(glass);
  // the bells on arms, the hammer between them (pivot at the top front), the snooze button on top behind
  const bells = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), chrome); arm.position.set(s * 0.55, 2.2, -0.05); arm.rotation.z = -s * 0.55; body.add(arm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), chrome); b.position.set(s * 0.72, 2.35, -0.05); b.rotation.z = -s * 0.5; body.add(b); bells.push(b);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), chrome); knob.position.set(s * 0.95, 2.75, -0.05); body.add(knob);
  }
  const hammer = new THREE.Group(); hammer.position.set(0, 2.05, 0.12); body.add(hammer);
  { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), chrome); rod.position.y = 0.27; hammer.add(rod);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), chrome); ball.position.y = 0.55; hammer.add(ball); }
  const button = new THREE.Group(); button.position.set(0, 2.2, -0.3); body.add(button);
  { const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.14, 20), std('#f5f1e6', { roughness: 0.4 })); button.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), dark); b2.position.y = -0.1; button.add(b2); }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark); f.position.set(s * 0.6, 0.32, 0); f.scale.y = 1.4; body.add(f);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 8), chrome); leg.position.set(s * 0.55, 0.45, 0); leg.rotation.z = s * 0.4; body.add(leg); }
  // the captain's hat (hidden until snooze four): navy crown, white top, black peak, gold badge
  const hat = new THREE.Group(); hat.position.set(0, 2.62, 0); body.add(hat); hat.visible = false;
  { const navy = std('#1c2a4e', { roughness: 0.6 }), white = std('#f7f5ef', { roughness: 0.6 }), gold = std('#e0b13a', { roughness: 0.3, metalness: 0.7 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.55, 0.32, 32), navy); band.position.y = 0.16; hat.add(band);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.6, 0.18, 32), white); top.position.y = 0.4; hat.add(top);
    const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 24, 1, false, -Math.PI / 2.4, Math.PI / 1.2), std('#101014', { roughness: 0.25 })); peak.position.set(0, 0.03, 0.18); peak.rotation.x = 0.25; hat.add(peak);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.14, 6), gold); badge.position.set(0, 0.2, 0.57); badge.rotation.x = -0.08; hat.add(badge);
    const braid = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.025, 6, 32, Math.PI * 0.9), gold); braid.rotation.set(0, Math.PI * 0.05, Math.PI * 1.05); braid.position.set(0, 0.06, 0); braid.rotation.x = Math.PI / 2; hat.add(braid); }
  shadowAll(g);
  glass.castShadow = false;
  let cur = 0;
  g.setTime = (i) => { i = clamp(i | 0, 0, 5); if (i === cur) return; cur = i; fm.map = fm.emissiveMap = faces[i]; fm.needsUpdate = true; };
  // k: ring strength 0..1 (the hammer flicks between the bells, the body buzzes), draw: hammer drawn back (anticipation)
  g.ring = (k, t, draw = 0) => {
    hammer.rotation.z = k > 0 ? Math.sin(t * 2 * Math.PI * 22) * 0.55 * k : -0.75 * draw;
    body.position.set(k > 0 ? Math.sin(t * 97) * 0.03 * k : 0, k > 0 ? Math.abs(Math.sin(t * 61)) * 0.04 * k : 0, 0);
    body.rotation.z = k > 0 ? Math.sin(t * 53) * 0.035 * k : 0;
  };
  g.press = (k) => { button.position.y = 2.2 - 0.08 * k; };
  g.parts = { hat, hammer, button, bells, body, face };
  g.buttonWorld = () => { g.updateMatrixWorld(true); return button.localToWorld(v3(0, 0.08, 0)); };
  g.faceWorld = () => { g.updateMatrixWorld(true); return face.localToWorld(v3(0, 0, 0)); };
  g.slotWorld = () => { g.updateMatrixWorld(true); return body.localToWorld(v3(0, 0.3, 0.4)); };   // where the contract comes out (under the face)
  return g;
}

// ---------------------------------------------------------------- the contract: a paper ribbon along a path, unrolling from its start
function contractTex(seed, shuffle = false) {
  const r = rng(seed);
  return canvasTex(256, 2048, (g, w, h) => {
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d64b3c'; g.fillRect(10, 0, 4, h); g.fillRect(w - 14, 0, 4, h);
    let y = 14;
    while (y < h - 10) {
      if (r() < 0.12) { g.fillStyle = '#20242c'; g.font = '900 15px ITTInter, Arial'; g.fillText(['CLAUSE ' + (1 + Math.floor(r() * 40)) + '.' + Math.floor(r() * 9), 'SNOOZE', 'TERMS', 'TUESDAY', 'SECTION 9', 'THE EAGLE'][Math.floor(r() * 6)], 22, y + 12); y += 20; continue; }
      g.fillStyle = shuffle ? `rgba(40,44,52,${0.35 + r() * 0.4})` : `rgba(40,44,52,${0.5 + r() * 0.3})`;
      let x = 22; while (x < w - 26) { const ww = 6 + r() * 24; g.fillRect(x, y, Math.min(ww, w - 26 - x), 3); x += ww + 4; }
      y += 7 + (r() < 0.15 ? 6 : 0);
    }
  });
}
// path: [Vector3...] from the clock outward; returns a mesh with .set(length, { scroll, shuffle }) and .tip (the roll)
export function contractRibbon(path, width = 0.85) {
  // resample the path every 0.12 units
  const pts = []; for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.12)); for (let k = 0; k < n; k++) pts.push(a.clone().lerp(b, k / n)); } pts.push(path[path.length - 1].clone());
  const N = pts.length, cum = [0]; for (let i = 1; i < N; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[N - 1];
  const pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), idx = [];
  for (let i = 0; i < N; i++) {
    const tg = pts[Math.min(N - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    let side = new THREE.Vector3().crossVectors(tg, v3(0, 1, 0)); if (side.lengthSq() < 0.04) side.set(1, 0, 0); side.normalize();
    const up = new THREE.Vector3().crossVectors(side, tg).normalize();
    for (let s = 0; s < 2; s++) { const p = pts[i].clone().addScaledVector(side, (s - 0.5) * width).addScaledVector(up, 0.03); pos.set([p.x, p.y, p.z], (i * 2 + s) * 3); uv.set([s, cum[i] / width], (i * 2 + s) * 2); }
    if (i < N - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const tA = contractTex(764), tB = contractTex(911, true);
  for (const t of [tA, tB]) { t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, width / 4.2 * 6); }
  const m = new THREE.MeshStandardMaterial({ map: tA, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true;
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, width * 1.02, 20), std('#f3efe4', { roughness: 0.8 })); roll.castShadow = true; mesh.add(roll);
  mesh.total = total;
  const at = (s) => { s = clamp(s, 0, total); let i = 1; while (i < N - 1 && cum[i] < s) i++; const u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return { p: pts[i - 1].clone().lerp(pts[i], u), tg: pts[i].clone().sub(pts[i - 1]).normalize() }; };
  mesh.at = at;
  // L: the length out; scroll: the text sliding with the paper (attached to the paper: it moves out with the tip); shuffle 0..1: rewriting
  mesh.set = (L, { shuffle = 0, t = 0 } = {}) => {
    L = clamp(L, 0, total);
    let i = 0; while (i < N - 1 && cum[i] < L) i++;
    geo.setDrawRange(0, Math.max(0, (i - 1)) * 6);
    mesh.visible = L > 0.05;
    const tex = shuffle > 0.5 ? tB : tA; if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    tex.offset.y = -(L / width) * tex.repeat.y / (cum[N - 1] / width) * 0 - (L / 4.2) * 6 / 6 + (shuffle > 0 ? Math.floor(t * 18) * 0.37 * shuffle : 0);
    const { p, tg } = at(L); const r = 0.28 * (0.55 + 0.45 * (1 - L / total));
    roll.position.copy(p).add(v3(0, r, 0)); roll.scale.set(r / 0.28, 1, r / 0.28);
    const side = new THREE.Vector3().crossVectors(tg, v3(0, 1, 0)); if (side.lengthSq() < 0.04) side.set(1, 0, 0); side.normalize();
    roll.quaternion.setFromUnitVectors(v3(0, 1, 0), side); roll.rotateY(L / r);
    roll.visible = L < total - 0.2;
  };
  return mesh;
}

// ---------------------------------------------------------------- the wall calendar: a board, a TUESDAY page over a WEDNESDAY page
function calPage(day, num) {
  return canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e0433a'; g.fillRect(0, 0, w, 150);
    g.fillStyle = '#ffffff'; g.font = '900 82px ITTInter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARCH', w / 2, 80);
    g.fillStyle = '#1d1f26'; g.font = `900 ${day.length > 7 ? 84 : 96}px ITTInter, Arial`; g.fillText(day, w / 2, 250);
    g.font = '900 250px ITTInter, Arial'; g.fillText(String(num), w / 2, 480);
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
}
export function wallCalendar(w = 2.2, h = 2.75) {
  const g = new THREE.Group();
  box(w + 0.2, h + 0.3, 0.08, std('#8a5a36'), 0, -h / 2 + 0.05, -0.05, g);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: calPage('WEDNESDAY', 15), roughness: 0.85 })); under.position.set(0, -h / 2 - 0.05, 0.005); g.add(under);
  const pivot = new THREE.Group(); g.add(pivot);
  const pm = new THREE.MeshStandardMaterial({ map: calPage('TUESDAY', 14), roughness: 0.85, side: THREE.DoubleSide });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 8), pm); page.position.set(0, -h / 2, 0.03); pivot.add(page);
  for (let i = -3; i <= 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), std('#c9ccd2', { metalness: 0.8, roughness: 0.3 })); ring.position.set(i * w / 7.5, 0.02, 0.04); ring.rotation.y = Math.PI / 2; g.add(ring); }
  box(0.12, 0.12, 0.12, std('#555'), 0, 0.25, -0.05, g);   // the nail
  shadowAll(g); page.castShadow = false;
  g.page = page; g.pivot = pivot; g.pageMat = pm; g.W = w; g.H = h;
  return g;
}
// the TUESDAY page at blanket size, for the picnic
export function tuesdayBlanket(w, h) {
  const m = new THREE.MeshStandardMaterial({ map: calPage('TUESDAY', 14), roughness: 0.9, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(w, h, 16, 20); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.06 * Math.sin(x * 0.7) * Math.cos(z * 0.5) + (Math.abs(x) > w / 2 - 0.4 || Math.abs(z) > h / 2 - 0.4 ? 0.06 : 0)); }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; return mesh;
}

// ---------------------------------------------------------------- the clipboard: a doodle of him in bed, a big X drawn over it (.draw(k))
export function clipboard(w = 1.5, h = 2.0) {
  const g = new THREE.Group();
  box(w, h, 0.08, std('#9a6a3e', { roughness: 0.6 }), 0, 0, 0, g);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.22, 0.16), std('#c9ccd2', { metalness: 0.85, roughness: 0.25 })); clip.position.set(0, h / 2 - 0.08, 0.07); g.add(clip);
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 512; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.86), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); paper.position.set(0, -0.06, 0.045); g.add(paper);
  let last = -1;
  g.draw = (k) => {   // k 0..1: the X's two strokes
    const q = Math.round(clamp(k) * 24); if (q === last) return; last = q;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height;
    x.fillStyle = '#fbfaf3'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(80,120,200,0.25)'; x.lineWidth = 2; for (let y = 60; y < H; y += 28) { x.beginPath(); x.moveTo(10, y); x.lineTo(W - 10, y); x.stroke(); }
    x.fillStyle = '#26324a'; x.font = '900 34px ITTInter, Arial'; x.fillText('NOTES', 22, 46);
    // the doodle: a bed, a blocky sleeper, Zzz
    x.strokeStyle = '#26324a'; x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeRect(60, 300, 260, 70); x.beginPath(); x.moveTo(60, 300); x.lineTo(60, 250); x.moveTo(320, 300); x.lineTo(320, 270); x.stroke();
    x.strokeRect(82, 236, 66, 62); x.fillStyle = '#26324a'; x.fillRect(100, 262, 10, 4); x.fillRect(122, 262, 10, 4);
    x.beginPath(); x.arc(116, 282, 9, 0.2, Math.PI - 0.2); x.stroke();
    x.beginPath(); x.moveTo(150, 290); x.quadraticCurveTo(240, 250, 318, 298); x.stroke();
    x.font = '900 40px ITTInter, Arial'; x.fillText('z', 170, 220); x.font = '900 52px ITTInter, Arial'; x.fillText('Z', 205, 190); x.font = '900 64px ITTInter, Arial'; x.fillText('Z', 250, 150);
    x.font = '700 24px ITTInter, Arial'; x.fillText('- snoozes', 30, 430); x.fillText('- smiles about it', 30, 462);
    // the X in red
    const a = clamp(k * 2), b = clamp(k * 2 - 1);
    x.strokeStyle = '#e1251b'; x.lineWidth = 22;
    if (a > 0) { x.beginPath(); x.moveTo(40, 150); x.lineTo(40 + (344 - 40) * a, 150 + (470 - 150) * a); x.stroke(); }
    if (b > 0) { x.beginPath(); x.moveTo(344, 150); x.lineTo(344 - (344 - 40) * b, 150 + (470 - 150) * b); x.stroke(); }
    tex.needsUpdate = true;
  };
  g.draw(0);
  const pen = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), std('#2c62c9', { roughness: 0.35 })); pen.add(b); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 8), std('#d9d9d9', { metalness: 0.7 })); tip.position.y = -0.52; tip.rotation.x = Math.PI; pen.add(tip); }
  g.pen = pen; g.add(pen); pen.position.set(0.3, 0, 0.35); pen.rotation.z = -0.6;
  shadowAll(g); return g;
}

// ---------------------------------------------------------------- small costume pieces
export function neckerchief(r = 0.6) {
  const g = new THREE.Group(), red = std('#d8342c', { roughness: 0.7, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 8, 28), red); band.rotation.x = Math.PI / 2; band.scale.set(1, 1, 0.8); g.add(band);
  const tri = new THREE.Mesh(new THREE.ConeGeometry(r * 0.75, r * 1.2, 3, 1), red); tri.position.set(0, -r * 0.45, r * 0.85); tri.rotation.set(0.35, Math.PI, Math.PI); tri.scale.z = 0.25; g.add(tri);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 10, 8), red); knot.position.set(0, -r * 0.05, r * 0.95); g.add(knot);
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(r * 0.06, 8), std('#ffffff')); const a = i * 0.7; d.position.set(Math.sin(a) * r * 0.3, -r * 0.3 - (i % 3) * r * 0.18, r * 0.9 + 0.02); g.add(d); }
  return shadowAll(g);
}
export function robe(rTop = 0.45, rBot = 0.95, h = 1.4) {   // a judge's black robe: an open-backed cone shell + a white jabot
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 32, 1, true), std('#15161b', { roughness: 0.55, side: THREE.DoubleSide })); shell.position.y = -h / 2; g.add(shell);
  const coll = new THREE.Mesh(new THREE.TorusGeometry(rTop * 1.02, 0.06, 8, 32), std('#15161b')); coll.rotation.x = Math.PI / 2; g.add(coll);
  const jab = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), std('#f8f6f0')); jab.position.set(0, -0.22, rTop * 1.0); jab.rotation.set(0, Math.PI / 4, Math.PI); jab.scale.z = 0.3; g.add(jab);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, h * 0.85, 0.03), std('#9b2230')); st.position.set(s * rTop * 0.55, -h * 0.45, rTop * 0.95 + (rBot - rTop) * 0.4); st.rotation.x = -Math.atan2(rBot - rTop, h); g.add(st); }
  return shadowAll(g);
}
export function pillow(w = 2.4, h = 1.6, d = 0.8) {
  const geo = new THREE.SphereGeometry(1, 32, 16); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const sx = Math.sign(x) * Math.pow(Math.abs(x), 0.55), sy = Math.sign(y) * Math.pow(Math.abs(y), 0.55); p.setXYZ(i, sx * w / 2, sy * h / 2, z * d / 2 * (1 - 0.35 * (x * x + y * y))); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std('#f7f4ee', { roughness: 0.9 })); m.castShadow = true; m.receiveShadow = true; return m;
}
export function tinyTie(s = 1) {
  const g = new THREE.Group(), red = std('#c4283a', { roughness: 0.55 }), stripe = std('#f2c94c', { roughness: 0.55 });
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), red); g.add(knot);
  const sh = new THREE.Shape([new THREE.Vector2(-0.07, -0.06), new THREE.Vector2(0.07, -0.06), new THREE.Vector2(0.12, -0.5), new THREE.Vector2(0, -0.62), new THREE.Vector2(-0.12, -0.5)]);
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), red); blade.position.z = -0.015; g.add(blade);
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.035), stripe); st.position.set(0, -0.16 - i * 0.13, 0.005); st.rotation.z = 0.5; g.add(st); }
  const coll = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.04), std('#fbfbf8')); coll.position.y = 0.06; g.add(coll);
  g.scale.setScalar(s); return shadowAll(g);
}
export function gavel(s = 1) {
  const g = new THREE.Group(), wood = std('#6b3d1f', { roughness: 0.45 }), gold = std('#d5a940', { metalness: 0.7, roughness: 0.3 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.0, 10), wood); handle.rotation.z = Math.PI / 2; handle.position.x = 0.5; g.add(handle);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), wood); head.position.x = 1.0; g.add(head);
  for (const y of [-0.12, 0.12]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), gold); b.position.set(1.0, y, 0); g.add(b); }
  g.scale.setScalar(s); return shadowAll(g);
}
export function soundBlock(s = 1) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 24), std('#5a301a', { roughness: 0.4 })); m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; return m; }
// a mug of coffee whose surface ripples: .ripple(t0, t)
export function coffee(s = 1) {
  const g = new THREE.Group();
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.62, 24, 1, true), std('#f2efe6', { roughness: 0.35, side: THREE.DoubleSide })); mug.position.y = 0.31; g.add(mug);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), std('#f2efe6')); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.01; g.add(bot);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 16, Math.PI), std('#f2efe6', { roughness: 0.35 })); handle.position.set(0.3, 0.33, 0); handle.rotation.z = -Math.PI / 2; g.add(handle);
  const geo = new THREE.CircleGeometry(0.285, 40, 0, Math.PI * 2); geo.rotateX(-Math.PI / 2); const base = geo.attributes.position.array.slice();
  const surf_ = new THREE.Mesh(geo, std('#3a1f10', { roughness: 0.12 })); surf_.position.y = 0.52; g.add(surf_);
  g.ripple = (t0, t) => { const p = geo.attributes.position, a = t - t0; for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], r = Math.hypot(x, z); p.setY(i, a > 0 ? 0.03 * Math.sin(r * 60 - a * 26) * Math.exp(-a * 1.3) * (1 - r / 0.29) : 0); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.scale.setScalar(s); return shadowAll(g);
}
export function layerCake(s = 1) {
  const g = new THREE.Group(), b = new Batch(), sponge = paint('#e9b86a', { roughness: 0.7 }), cream = paint('#fff4ea', { roughness: 0.5 }), pink = paint('#f59ab4', { roughness: 0.45 }), cher = paint('#d8121f', { roughness: 0.25 });
  b.cyl(paint('#f4f4f4', { roughness: 0.3 }), 1.25, 1.2, 0.12, 0, 0.06, 0, { seg: 40 });
  for (let i = 0; i < 3; i++) { b.cyl(sponge, 1.0, 1.0, 0.42, 0, 0.35 + i * 0.55, 0, { seg: 40 }); b.cyl(i === 2 ? pink : cream, 1.03, 1.03, 0.13, 0, 0.62 + i * 0.55, 0, { seg: 40 }); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; b.add(cream, new THREE.SphereGeometry(0.13, 10, 8), Math.cos(a) * 0.88, 1.8, Math.sin(a) * 0.88); }
  b.add(cher, new THREE.SphereGeometry(0.22, 16, 12), 0, 2.0, 0);
  b.done(g); g.scale.setScalar(s); return shadowAll(g);
}

// ---------------------------------------------------------------- a draped duvet over a lying body: a height field
// domain: x across (-w/2..w/2), z along (z0 at the chest .. z1 past the feet); fn(x, z) -> height of the body's top (or -Infinity)
export function duvet(w, z0, z1, mattressY, bodyTop, { colour = '#7fa7c9', pattern = '#f3f6fa', drop = 1.4 } = {}) {
  const nx = 40, nz = 48, geo = new THREE.PlaneGeometry(1, 1, nx, nz); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const tex = canvasTex(512, 512, (g, W, H) => { g.fillStyle = colour; g.fillRect(0, 0, W, H); g.fillStyle = pattern; for (let y = 0; y < H; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < W; x += 64) { g.globalAlpha = 0.55; g.beginPath(); g.arc(x + 16, y + 16, 7, 0, 7); g.fill(); } g.globalAlpha = 0.25; g.fillStyle = '#000'; for (let y = 0; y < H; y += 128) g.fillRect(0, y, W, 3); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 4, (z1 - z0) / 4);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getZ(i) + 0.5, x = (u - 0.5) * (w + 2 * drop), z = lerp(z0, z1 + drop, v);
    const inside = Math.abs(x) <= w / 2 && z <= z1;
    let y;
    if (inside) { const bt = bodyTop(x, z); const fold = 0.12 * Math.sin(x * 2.1 + z * 0.7) * smooth(0, 0.6, Math.abs(x) / (w / 2)); y = Math.max(mattressY + 0.22, bt + 0.14) + fold; }
    else { const over = Math.max(Math.abs(x) - w / 2, z - z1); y = mattressY + 0.22 - over * 1.0; }
    // past the mattress edge the cloth hangs: it moves out only a little (distinct points: no degenerate triangles, no NaN normals)
    const ox = Math.abs(x) > w / 2 ? Math.sign(x) * (w / 2 + 0.22 * Math.min(1, (Math.abs(x) - w / 2) / 0.3) + 0.04 * (Math.abs(x) - w / 2)) : x;
    const oz = z > z1 ? z1 + 0.22 * Math.min(1, (z - z1) / 0.3) + 0.04 * (z - z1) : z;
    p.setXYZ(i, ox, y, oz);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- the sea surface: waves, sky reflection, sun glitter, fading into the plate
// the ring's dome of sound: a fresnel shell, additive (the kit's dome went black over the sky plate here)
export function soundDome(color = '#ffd36a') {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uTime; uniform float uOpacity; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float rim = pow(clamp(f,0.0,1.0), 2.2); float band = 0.75 + 0.25 * sin(vY * 9.0 - uTime * 20.0); vec3 c = uColor * (0.15 + 1.6 * rim) * band * uOpacity; gl_FragColor = vec4(max(c, vec3(0.0)), 1.0); }' });
  return new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m);
}

export function seaSurface({ deep = '#13305a', shallow = '#2c6a8c', sky = '#f2b58a', sun = v3(0, 0.05, -1), sunCol = '#ffd8a0', size = 9000 } = {}) {
  const U = { uTime: { value: 0 }, uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uSky: { value: new THREE.Color(sky) },
    uSun: { value: sun.clone().normalize() }, uSunCol: { value: new THREE.Color(sunCol) }, uFade: { value: new THREE.Vector2(380, 1500) }, uGain: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true, fog: false,
    vertexShader: `uniform float uTime; varying vec3 vW;
      float H(vec2 p, float t){ return 0.18 * sin(p.x * 0.11 + t * 1.3) + 0.14 * sin(p.y * 0.13 - t * 1.1 + 1.7) + 0.08 * sin((p.x + p.y) * 0.21 + t * 1.9); }
      void main(){ vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; float d = length(p.xz - cameraPosition.xz); p.y += H(p.xz, uTime) * smoothstep(400.0, 40.0, d); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uTime, uGain; uniform vec3 uDeep, uShallow, uSky, uSun, uSunCol; uniform vec2 uFade; varying vec3 vW;
      vec2 G(vec2 p, float t){
        vec2 g = vec2(0.0);
        g += vec2(0.11, 0.0) * 0.18 * cos(p.x * 0.11 + t * 1.3);
        g += vec2(0.0, 0.13) * 0.14 * cos(p.y * 0.13 - t * 1.1 + 1.7);
        g += vec2(0.21, 0.21) * 0.08 * cos((p.x + p.y) * 0.21 + t * 1.9);
        g += vec2(1.3, 0.4) * 0.05 * cos(p.x * 1.3 + p.y * 0.4 + t * 3.1);
        g += vec2(-0.5, 1.6) * 0.04 * cos(-p.x * 0.5 + p.y * 1.6 + t * 3.7);
        g += vec2(2.9, -1.7) * 0.02 * cos(p.x * 2.9 - p.y * 1.7 + t * 5.3);
        g += vec2(-2.3, -3.1) * 0.015 * cos(-p.x * 2.3 - p.y * 3.1 + t * 6.1);
        return g; }
      void main(){
        vec3 V = normalize(cameraPosition - vW); float d = length(vW.xz - cameraPosition.xz);
        vec2 g = G(vW.xz, uTime) * mix(1.0, 0.25, smoothstep(30.0, 300.0, d));
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
        float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 R = reflect(-V, N);
        vec3 refl = mix(uSky * 0.85, uSky * 1.1, smoothstep(0.0, 0.3, R.y));
        vec3 body = mix(uShallow, uDeep, smoothstep(0.0, 0.6, V.y));
        vec3 c = mix(body, refl, fr);
        float sp = pow(max(dot(R, uSun), 0.0), 220.0) * 6.0 + pow(max(dot(R, uSun), 0.0), 18.0) * 0.35;
        c += uSunCol * sp;
        float a = 1.0 - smoothstep(uFade.x, uFade.y, d);
        gl_FragColor = vec4(c * uGain, a);
        #include <colorspace_fragment>
      }` });
  const geo = new THREE.PlaneGeometry(size, size, 360, 360); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, m); mesh.position.y = WATER; mesh.renderOrder = -5; mesh.userData.noAO = true; mesh.frustumCulled = false;
  mesh.U = U; return mesh;
}

// ---------------------------------------------------------------- the beach and the island: sand height fields
function sandField(w, d, nx, nz, hFn, colour = '#e9cf9a') {
  const geo = new THREE.PlaneGeometry(w, d, nx, nz); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), dry = new THREE.Color(colour), wet = new THREE.Color('#b99a68');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = hFn(x, z); p.setY(i, y);
    c.copy(dry).lerp(wet, smooth(WATER + 1.4, WATER - 0.2, y)); const n = 0.94 + 0.06 * Math.sin(x * 1.7 + z * 2.3) * Math.sin(x * 0.37 - z * 0.53);
    col.set([c.r * n, c.g * n, c.b * n], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, surf('sand', '#ffffff', { vertexColors: true })); m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- the whole place
export async function snoozeSets(scene) {
  const N = { scene };
  // ---------------- the bedroom ----------------
  const room = new THREE.Group(); scene.add(room); N.room = room;
  const wallM = wallpaper('#dfe9e0', '#c9dacb'), trimM = std('#f6f3ea', { roughness: 0.55 }), sidingM = surf('siding', '#9cc7d6'), roofM = surf('shingle', '#5f6f86');
  // the floor: a subdivided plank plane (it ripples on snooze three)
  { const geo = new THREE.PlaneGeometry(2 * RX, 2 * RZ, 60, 64); geo.rotateX(-Math.PI / 2);
    const fl = new THREE.Mesh(geo, surf('plank', '#c99a68')); fl.receiveShadow = true; room.add(fl); N.floor = fl; N.floorBase = geo.attributes.position.array.slice(); }
  box(2 * RX + 1, 0.8, 2 * RZ + 1, std('#6d5a48'), 0, -0.42, 0, room);   // the slab under it
  // walls: back (-z), front (+z), left (-x, with the door), right (+x: the gate, with the window: its own pivot)
  const T = 0.5;
  const wallBoth = (w, h, inner, outer) => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(w, h, T), [outer, outer, outer, outer, inner, outer]); a.castShadow = true; a.receiveShadow = true; g.add(a); return g; };
  const wallWithHole = (len, h, holes, inner, outer) => {   // a wall along x (local), facing +z inside; holes: [{ x0, x1, y0, y1 }]
    const g = new THREE.Group(), b = new Batch();
    const xs = [-len / 2, ...holes.flatMap((o) => [o.x0, o.x1]), len / 2];
    for (let i = 0; i < xs.length - 1; i += 2) { const w = xs[i + 1] - xs[i]; if (w > 0.01) b.box(inner, w, h, T, (xs[i] + xs[i + 1]) / 2, h / 2, 0, { r: 0.02 }); }
    for (const o of holes) { if (o.y0 > 0.01) b.box(inner, o.x1 - o.x0, o.y0, T, (o.x0 + o.x1) / 2, o.y0 / 2, 0, { r: 0.02 }); if (o.y1 < h) b.box(inner, o.x1 - o.x0, h - o.y1, T, (o.x0 + o.x1) / 2, (o.y1 + h) / 2, 0, { r: 0.02 }); }
    b.done(g);
    const og = new THREE.Group(), ob = new Batch();
    for (let i = 0; i < xs.length - 1; i += 2) { const w = xs[i + 1] - xs[i]; if (w > 0.01) ob.box(outer, w, h + 0.4, 0.12, (xs[i] + xs[i + 1]) / 2, h / 2 - 0.2, -T / 2 - 0.06, { r: 0.02 }); }
    for (const o of holes) { if (o.y0 > 0.01) ob.box(outer, o.x1 - o.x0, o.y0 + 0.2, 0.12, (o.x0 + o.x1) / 2, o.y0 / 2 - 0.1, -T / 2 - 0.06, { r: 0.02 }); if (o.y1 < h) ob.box(outer, o.x1 - o.x0, h - o.y1, 0.12, (o.x0 + o.x1) / 2, (o.y1 + h) / 2, -T / 2 - 0.06, { r: 0.02 }); }
    ob.done(og); g.add(og);
    // skirting
    const sk = new Batch(); for (let i = 0; i < xs.length - 1; i += 2) { const w = xs[i + 1] - xs[i]; if (w > 0.01) sk.box(trimM, w, 0.45, 0.12, (xs[i] + xs[i + 1]) / 2, 0.22, T / 2 + 0.05, { r: 0.03 }); } sk.done(g);
    return g;
  };
  void wallBoth;
  // the window and the door openings
  const WIN = { z: -0.9 * S, w: 1.15 * S, y0: 0.95 * S, y1: 2.15 * S };
  const DOOR = { z: 1.55 * S, w: 0.95 * S, h: 2.1 * S };
  N.WIN = WIN; N.DOOR = DOOR;
  const back = wallWithHole(2 * RX + T * 2, RH, [], wallM, sidingM); back.position.set(0, 0, -RZ - T / 2); room.add(back);
  const front = wallWithHole(2 * RX + T * 2, RH, [], wallM, sidingM); front.position.set(0, 0, RZ + T / 2); front.rotation.y = Math.PI; room.add(front); N.front = front;
  const left = wallWithHole(2 * RZ, RH, [{ x0: -DOOR.z - DOOR.w / 2, x1: -DOOR.z + DOOR.w / 2, y0: 0, y1: DOOR.h }], wallM, wallpaper('#e9e2d2', '#d8cfbb')); left.position.set(-RX - T / 2, 0, 0); left.rotation.y = Math.PI / 2; room.add(left);
  // the gate: the +x wall on a hinge at the floor's edge (rotation.z: 0 standing, negative: falling outward)
  const gate = new THREE.Group(); gate.position.set(RX + T / 2, 0, 0); room.add(gate); N.gate = gate;
  { const w = wallWithHole(2 * RZ, RH, [{ x0: WIN.z - WIN.w / 2, x1: WIN.z + WIN.w / 2, y0: WIN.y0, y1: WIN.y1 }], wallM, sidingM); w.rotation.y = -Math.PI / 2; gate.add(w);
    // the sash window: frame, a fixed upper sash, a sliding lower sash (N.sash.position.y), sill
    const win = new THREE.Group(); win.position.set(0, 0, WIN.z); gate.add(win);
    const fw = WIN.w, fh = WIN.y1 - WIN.y0, fb = new Batch(), glassM = std('#cfe6f2', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18 });
    fb.box(trimM, T + 0.25, 0.22, fw + 0.5, 0, WIN.y0 - 0.06, 0, { r: 0.04 }); fb.box(trimM, 0.6, 0.12, fw + 0.7, -0.35, WIN.y0 - 0.12, 0, { r: 0.03 });   // sill
    fb.box(trimM, T + 0.2, 0.2, fw + 0.4, 0, WIN.y1 + 0.05, 0, { r: 0.04 });
    for (const s of [-1, 1]) fb.box(trimM, T + 0.2, fh + 0.3, 0.2, 0, (WIN.y0 + WIN.y1) / 2, s * (fw / 2 + 0.1), { r: 0.04 });
    fb.done(win);
    const sash = (y) => { const g = new THREE.Group(), b = new Batch(); b.box(trimM, 0.16, 0.14, fw, 0, 0, 0, { r: 0.02 }); b.box(trimM, 0.16, 0.14, fw, 0, fh / 2 - 0.1, 0, { r: 0.02 }); for (const s of [-1, 1]) b.box(trimM, 0.16, fh / 2, 0.14, 0, fh / 4 - 0.05, s * (fw / 2 - 0.07), { r: 0.02 }); b.box(trimM, 0.1, fh / 2, 0.08, 0, fh / 4 - 0.05, 0, { r: 0.02 }); b.done(g); const gl = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.2, fh / 2 - 0.2), glassM); gl.rotation.y = Math.PI / 2; gl.position.y = fh / 4 - 0.05; gl.renderOrder = 3; g.add(gl); g.position.y = y; return g; };
    const upper = sash(WIN.y0 + fh / 2); upper.position.x = 0.1; win.add(upper);
    N.sash = sash(WIN.y0 + 0.06); N.sash.position.x = -0.1; N.sashY0 = WIN.y0 + 0.06; win.add(N.sash);
    N.win = win; }
  // the ceiling and a pendant
  { const c = new THREE.Mesh(new THREE.BoxGeometry(2 * RX + 0.2, 0.3, 2 * RZ + 0.2), std('#f4f1ea', { roughness: 0.9 })); c.position.y = RH + 0.15; c.receiveShadow = true; c.castShadow = true; room.add(c); N.ceiling = c;
    const rb = new Batch(); const pitch = 0.55;
    for (const s of [-1, 1]) rb.box(roofM, RX + 1.6, 0.4, 2 * RZ + 2.4, s * (RX / 2 + 0.6), RH + 0.4 + (RX + 1.6) / 2 * Math.tan(pitch), 0, { r: 0.05, rz: -s * pitch });
    rb.box(sidingM, 2 * RX + 1, 0.5, 2 * RZ + 1, 0, RH + 0.56, 0, { r: 0.05 }); rb.done(room); }
  // the house's stilts and deck edge under the floor
  { const b = new Batch(), post = std('#7a5d43', { roughness: 0.8 }); for (const x of [-RX, 0, RX]) for (const z of [-RZ, 0, RZ]) b.box(post, 0.7, -SAND0 + 1, 0.7, x, SAND0 / 2 - 0.3, z, { r: 0.08 }); b.done(room); }
  // the door leaf (open into the hall), the hall beyond the door: a corridor along -z, turning -x
  { const d = await op('interior-door-leaf', { swing: 'closed', colorway: 'chalk-white', style: 'four-panel' }); const bb = sizeOf(d); console.warn('door leaf', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))));
    d.position.set(-RX - T / 2, 0, DOOR.z + DOOR.w / 2); d.rotation.y = -Math.PI / 2 + 1.35; room.add(d); N.doorLeaf = d; }
  const hall = new THREE.Group(); scene.add(hall); N.hall = hall;
  { const HW = 1.1 * S, x0 = -RX - T, x1 = x0 - HW, zA = DOOR.z + DOOR.w / 2 + 0.6, zB = -RZ - 1.0 * S, hb = new Batch(), fl = surf('plank', '#b8875a');
    hb.box(fl, HW, 0.3, zA - zB + HW, (x0 + x1) / 2, -0.15, (zA + zB - HW) / 2, { r: 0.02 });
    hb.box(fl, 4 * S, 0.3, HW, x1 - 2 * S + HW / 2 - 0.01, -0.15, zB - HW / 2, { r: 0.02 });   // the turn toward -x
    hb.box(wallM, T, RH, zA - zB + HW, x1 - T / 2, RH / 2, (zA + zB) / 2 + HW / 2 + 0.6, { r: 0.02 });  // hall's far wall (stops at the turn)
    hb.box(wallM, 4 * S + HW, RH, T, x1 - 2 * S + HW / 2, RH / 2, zB - HW - T / 2, { r: 0.02 });   // back wall of the turn
    hb.box(wallM, 4 * S, RH, T, x1 - 2 * S, RH / 2, zB + T / 2, { r: 0.02 });    // the corner's near wall
    hb.box(wallM, HW + T, RH, T, (x0 + x1) / 2, RH / 2, zA + T / 2, { r: 0.02 });
    hb.box(std('#f4f1ea'), HW + 4 * S, 0.2, zA - zB + 2 * HW, (x0 + x1) / 2 - 2 * S, RH + 0.1, (zA + zB) / 2, { r: 0.02 });
    hb.box(trimM, 0.12, 0.45, zA - zB, x1 + 0.06, 0.22, (zA + zB) / 2 + 0.3, { r: 0.03 });
    hb.box(wallM, T, RH, HW + 0.6, x1 - 4 * S - T / 2, RH / 2, zB - HW / 2, { r: 0.02 });   // the turn's far end
    hb.box(wallM, T, RH, HW + 2, x0 + T / 2 - 0.01, RH / 2, zB - HW / 2, { r: 0.02 });       // the hall's end beyond the room
    hb.done(hall);
    const art = await op('framed-art'); art.position.set(x1 + 0.1, 1.5 * S, (zA + zB) / 2); art.rotation.y = Math.PI / 2; hall.add(art);
    const lamp = new THREE.PointLight('#ffd7a6', 0, 40, 1.6); lamp.position.set((x0 + x1) / 2, RH - 1.2, (zA + zB) / 2); hall.add(lamp); N.hallLamp = lamp;
    N.hallPath = [v3((x0 + x1) / 2, 0.02, zA - 0.3), v3((x0 + x1) / 2, 0.02, zB - HW / 2), v3(x1 - 4 * S + 1, 0.02, zB - HW / 2)]; N.hallX = (x0 + x1) / 2; N.hallZB = zB; N.hallHW = HW; }
  // ---------------- the raft: the floor under the bed, the bed, the bedside table, the rug ----------------
  const raft = new THREE.Group(); scene.add(raft); N.raft = raft;   // its origin: the bed's centre on the floor; it moves out to sea
  const BED = { x: -1.0 * S * 0.35, z: -RZ + 1.12 * S };
  raft.position.set(BED.x, 0, BED.z);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2 * S, 0.5, 3.6 * S), surf('plank', '#c99a68')); deck.position.set(-0.6, -0.24 + 0.04, 1.8); deck.receiveShadow = true; deck.castShadow = true; raft.add(deck); N.deck = deck;
  { const bed = await op('bed', { colorway: 'sage-linen', base: 'legs', size: 'double', lived_in: 0.25 }); raft.add(bed); N.bed = bed;
    const bb = sizeOf(bed); console.warn('bed', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))));
    N.bedBox = bb; }
  { const ns = await op('bedside-table', { colorway: 'pale-oak' }); const bb = sizeOf(ns); console.warn('nightstand', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))));
    const bw = N.bedBox.max.x - N.bedBox.min.x; ns.position.set(N.bedBox.min.x - (bb.max.x - bb.min.x) / 2 - 0.1, 0, N.bedBox.min.z + (bb.max.z - bb.min.z) / 2 + 0.35); raft.add(ns); N.ns = ns; N.nsTop = bb.max.y; void bw;
    const rug = await op('wool-rug', { colorway: 'oat-terracotta' }); rug.position.set(0, 0.01, 1.4); raft.add(rug); }
  N.clock = alarmClock(); N.clock.scale.setScalar(0.36); raft.add(N.clock);
  N.clock.position.set(N.ns.position.x + 0.3, N.nsTop + 0.01, N.ns.position.z + 0.3); N.clock.rotation.y = 0.35;
  N.clockHome = N.clock.position.clone(); N.clockHomeRy = N.clock.rotation.y;
  { const lamp = await op('table-lamp'); lamp.position.set(N.ns.position.x - 0.3, N.nsTop + 0.01, N.ns.position.z - 0.4); lamp.scale.multiplyScalar(0.85); raft.add(lamp); N.tableLamp = lamp;
    const pl = new THREE.PointLight('#ffcf94', 0, 30, 1.8); pl.position.copy(lamp.position).add(v3(0, 2.0, 0)); raft.add(pl); N.lampLight = pl; }
  // the rest of the furniture
  { const wd = await op('wardrobe', { colorway: 'chalk-white' }); const bb = sizeOf(wd); console.warn('wardrobe', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))));
    wd.rotation.y = Math.PI / 2; wd.position.set(-RX + (bb.max.z - bb.min.z) / 2 + 0.1, 0, -0.6 * S); room.add(wd); N.wardrobe = wd; N.wardrobeH = bb.max.y; }
  { const art = await op('framed-art'); art.position.set(BED.x, 1.75 * S, -RZ + 0.12); room.add(art); }
  { const pl = await op('floor-houseplant'); pl.position.set(RX - 1.4, 0, RZ - 1.6); room.add(pl); }
  { const cd = await op('chest-of-drawers').catch(() => null); if (cd) { cd.rotation.y = Math.PI; cd.position.set(RX - 3.6, 0, RZ - 1.3); room.add(cd); } }
  for (const s of [-1, 1]) { const cu = await op('curtain-panel').catch(() => null); if (cu) { cu.rotation.y = -Math.PI / 2; cu.position.set(RX - 0.35, 0, WIN.z + s * (WIN.w / 2 + 0.75)); cu.scale.y *= 0.95; N.gate.add(cu); cu.position.x = -0.6; } }
  // the wall calendar: on the back wall between the bed and the window corner
  N.cal = wallCalendar(); N.cal.position.set(RX - 2.2, 1.5 * S, -RZ + 0.08); room.add(N.cal);
  // the contract: from the clock over the duvet, off the foot of the bed, across the floor, out of the door, down the hall, round the corner
  // (the path is set by the director once the duvet's height is known: N.makeContract(points))
  N.makeContract = (pts) => { if (N.contract) scene.remove(N.contract); N.contract = contractRibbon(pts); scene.add(N.contract); return N.contract; };

  // ---------------- outside: the beach under the house, the sea ----------------
  const beach = sandField(900, 700, 180, 140, (x, z) => {
    const r = x + 0.0 * z, base = SAND0 - 0.04 * Math.max(0, r - RX - 4) - 0.012 * Math.max(0, r - RX - 60) * 3;
    return Math.max(WATER - 6, base + 0.25 * Math.sin(x * 0.09) * Math.sin(z * 0.11) - (x > 200 ? 0 : 0) + (x < -40 ? 0.03 * (-40 - x) : 0));
  });
  beach.position.set(100, 0, 0); beach.geometry.translate(0, 0, 0);
  // the height field above was in world x: shift its vertices back
  { const p = beach.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const wx = p.getX(i) + 100, z = p.getZ(i); const base = SAND0 - 0.15 * Math.max(0, wx - RX - 8) - 0.05 * Math.max(0, wx - RX - 40); p.setY(i, Math.max(WATER - 8, base + 0.22 * Math.sin(wx * 0.09) * Math.sin(z * 0.11) + (wx < -40 ? 0.04 * (-40 - wx) : 0))); } beach.geometry.computeVertexNormals(); }
  scene.add(beach); N.beach = beach;
  N.sandAt = (x) => SAND0 - 0.15 * Math.max(0, x - RX - 8) - 0.05 * Math.max(0, x - RX - 40);
  // palms, grass and rocks round the house
  const decor = new THREE.Group(); scene.add(decor); N.decor = decor;
  { const r = rng(764);
    for (const [x, z, s, ry] of [[-18, -22, 1.1, 0.3], [-26, 14, 0.95, 1.7], [12, -34, 1.0, 2.4], [-40, -6, 1.2, 0.9], [30, 30, 0.9, 4.1], [-12, 34, 1.05, 2.9]]) { const p = await pf('palm-tree-a307da', { s }); p.position.set(x, N.sandAt(x), z); p.rotation.y = ry; decor.add(p); }
    for (let i = 0; i < 26; i++) { const x = -50 + r() * 90, z = -50 + r() * 100; if (Math.abs(x) < RX + 3 && Math.abs(z) < RZ + 3) continue; if (x > 20 && Math.abs(z - 6) < 14) continue; const g = await pf('marram-grass-tuft-8c7a99', { s: 0.9 + r() * 0.6 }); g.position.set(x, N.sandAt(x), z); g.rotation.y = r() * 6; decor.add(g); }
    for (const [x, z, s] of [[38, -26, 1.2], [-30, -30, 0.9], [50, 34, 1.4]]) { const b = await pf('large-coastal-boulder-a2cab1', { s }); b.position.set(x, N.sandAt(x) - 0.4, z); b.rotation.y = x; decor.add(b); }
    const pb = await pf('beach-parasol-fd4530'); pb.position.set(-24, N.sandAt(-24), -8); decor.add(pb);
  }
  // the picnic on the giant TUESDAY page (seen from the window at the end)
  const picnic = new THREE.Group(); N.picnic = picnic; scene.add(picnic);
  { const P = v3(RX + 11, 0, 9); P.y = N.sandAt(P.x) + 0.08; picnic.position.copy(P); N.picnicP = P;
    const bl = tuesdayBlanket(9, 11.2); bl.rotation.y = 0.12 + Math.PI * 0.75; picnic.add(bl);
    const cake = layerCake(0.95); cake.position.set(-1.0, 0.05, -0.6); picnic.add(cake); N.cake = cake;
    const ch = await loadProp('cherry', { height: 2.4 }); ch.position.set(1.4, 0.05, 1.4); picnic.add(ch); N.bigCherry = ch;
    for (const [id, x, z, h] of [['apple', 2.6, -2.2, 0.9], ['peach', -2.8, 2.6, 0.85], ['orange', 2.9, 2.9, 0.8]]) { const f = await loadProp(id, { height: h }); f.position.set(x, 0.05, z); picnic.add(f); } }

  // ---------------- the island court ----------------
  const court = new THREE.Group(); court.position.copy(COURT); scene.add(court); N.court = court;
  { const isl = sandField(420, 420, 140, 140, (x, z) => { const r = Math.hypot(x * 0.9, z); return COURTY - 0.35 * Math.max(0, r - 52) + 0.3 * Math.sin(x * 0.08) * Math.cos(z * 0.1) * smooth(80, 30, r); }, '#f0d9a6');
    court.add(isl); N.isl = isl;
    N.courtY = (x, z) => { const r = Math.hypot(x * 0.9, z); return COURTY - 0.35 * Math.max(0, r - 52) + 0.3 * Math.sin(x * 0.08) * Math.cos(z * 0.1) * smooth(80, 30, r); };
    const r = rng(77);
    for (const [x, z, s, ry] of [[-30, -30, 1.25, 0.2], [26, -36, 1.1, 1.5], [-44, 4, 1.0, 2.2], [40, 12, 1.15, 3.3], [-10, -46, 1.2, 4.4], [36, 30, 0.95, 5.0]]) { const p = await pf('palm-tree-a307da', { s }); p.position.set(x, N.courtY(x, z), z); p.rotation.y = ry; court.add(p); }
    for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 30 + r() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d; const g = await pf(r() < 0.5 ? 'marram-grass-tuft-8c7a99' : 'palm-sapling-ef7ae4', { s: 0.8 + r() * 0.5 }); g.position.set(x, N.courtY(x, z), z); g.rotation.y = r() * 6; court.add(g); }
    for (const [x, z, s] of [[-50, -20, 1.6], [46, -28, 1.3], [-20, 50, 1.2]]) { const b = await pf('large-coastal-boulder-a2cab1', { s }); b.position.set(x, N.courtY(x, z) - 0.5, z); b.rotation.y = x; court.add(b); }
    const lb = await pf('lifebuoy-on-a-post-57421b'); lb.position.set(-34, N.courtY(-34, 18), 18); court.add(lb);
    const rc = await pf('rope-coil-776dcc', { s: 1.3 }); rc.position.set(-20, N.courtY(-20, 14), 14); court.add(rc); }
  // the court furniture: staged in depth for the vertical frame. Court local: the bench at -z (facing +z), the jury box at +x side,
  // the witness box at -x, the defence table in front (+z), the bed beached behind the defence table (+z further)
  const wood = std('#8a5432', { roughness: 0.55 }), woodD = std('#5b351f', { roughness: 0.5 }), panel = std('#a96d42', { roughness: 0.6 });
  const Y = COURTY;
  N.BENCH = v3(0, Y, -12); N.JURY = v3(17, Y, -2); N.WIT = v3(-15, Y, -4); N.DEF = v3(1, Y, 8);
  { const g = new THREE.Group(), b = new Batch(); g.position.copy(N.BENCH);
    b.box(panel, 12, 4.0, 3.2, 0, 2.0, 0, { r: 0.12 }); b.box(woodD, 12.8, 0.4, 3.8, 0, 4.2, 0.1, { r: 0.08 }); b.box(woodD, 12.6, 0.5, 3.4, 0, 0.25, 0.1, { r: 0.08 });
    for (const x of [-4, 0, 4]) b.box(wood, 3.2, 2.6, 0.2, x, 2.1, 1.65, { r: 0.08 });
    b.box(panel, 14, 3.6, 4, 0, 1.8, -2.6, { r: 0.1 });   // the raised floor behind (the judge stands on it)
    b.done(g); court.add(g); N.bench = g; N.benchTop = Y + 4.4; }
  { const g = new THREE.Group(), b = new Batch(); g.position.copy(N.JURY); g.rotation.y = -Math.PI / 2 + 0.35;
    b.box(panel, 13, 2.6, 0.5, 0, 1.3, 2.2, { r: 0.1 }); b.box(woodD, 13.6, 0.35, 0.9, 0, 2.7, 2.2, { r: 0.08 });
    for (const s of [-1, 1]) b.box(panel, 0.5, 2.6, 4.6, s * 6.5, 1.3, 0, { r: 0.1 });
    b.box(wood, 13, 1.2, 4.6, 0, 0.6, 0, { r: 0.08 });
    b.done(g); court.add(g); N.jury = g; }
  { const g = new THREE.Group(), b = new Batch(); g.position.copy(N.WIT); g.rotation.y = Math.PI / 2 - 0.4;
    b.box(panel, 8.4, 2.6, 0.45, 0, 1.3, 3.6, { r: 0.1 }); for (const s of [-1, 1]) b.box(panel, 0.45, 2.6, 7.2, s * 4.2, 1.3, 0, { r: 0.1 }); b.box(woodD, 9, 0.3, 0.8, 0, 2.7, 3.6, { r: 0.06 });
    b.box(wood, 8.4, 0.5, 7.2, 0, 0.25, 0, { r: 0.06 }); b.done(g); court.add(g); N.wit = g; }
  { const g = new THREE.Group(), b = new Batch(); g.position.copy(N.DEF);
    b.box(wood, 9, 0.3, 3.4, 0, 2.6, 0, { r: 0.08 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(woodD, 0.3, 2.5, 0.3, sx * 4.1, 1.25, sz * 1.4, { r: 0.05 });
    b.done(g); court.add(g); N.def = g; N.defTop = Y + 2.75; }
  // chairs (Polyfork taverna chairs) for the lead and his pillow
  N.chairs = [];
  // the chairs are made to the blocky lead's short legs (seat 1.1 units up: his soles just on the sand)
  N.SEAT = 1.1;
  for (const dx of [-2.0, 2.2]) { const c = new THREE.Group(), b = new Batch(), cush = std('#7a2632', { roughness: 0.8 });
    b.box(wood, 2.0, 0.18, 1.9, 0, N.SEAT - 0.09, 0, { r: 0.05 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(woodD, 0.18, N.SEAT - 0.18, 0.18, sx * 0.85, (N.SEAT - 0.18) / 2, sz * 0.8, { r: 0.04 });
    b.box(wood, 2.0, 2.2, 0.18, 0, N.SEAT + 1.1, -0.86, { r: 0.05 }); b.box(cush, 1.8, 0.12, 1.7, 0, N.SEAT + 0.06, 0.05, { r: 0.05 }); b.done(c);
    c.position.set(N.DEF.x + dx, Y, N.DEF.z + 2.45); c.rotation.y = Math.PI; court.add(c); N.chairs.push(c); }
  // the zodiac pieces: the scales on the bench, the bull on the jury box, the goat and the archer by the bench, the maiden on the witness box
  const U0 = 4.6;   // a typical villager's height here (set again by the director)
  N.zodiac = {};
  for (const [id, parent, x, y, z, ry, h] of [
    ['ftr_zodiac_libra', 'bench', 4.2, 4.4, 0.6, 0, 1.9], ['ftr_zodiac_capricornus', 'bench', -8.4, 0, 1.0, 0.4, 4.4], ['ftr_zodiac_sagittarius', 'bench', 8.4, 0, 1.0, -0.4, 3.2],
    ['ftr_zodiac_taurus', 'jury', 4.6, 2.85, 2.2, 0, 1.6], ['ftr_zodiac_aries', 'jury', -6.5, 2.6, 0, 0, 1.4], ['ftr_zodiac_leo', 'jury', 6.5, 2.6, 0, 0, 1.4],
    ['ftr_zodiac_virgo', 'wit', 3.9, 2.85, 3.4, 0, 1.7], ['ftr_zodiac_gemini', 'def', 4.6, 0, -1.8, 0.6, 2.4]]) {
    const p = await loadProp(id, { height: h }); p.position.set(x, y, z); p.rotation.y = ry; N[parent].add(p); N.zodiac[id] = p; }
  void U0;
  // the Moai bailiff beside the bench, with stone brows that can rise
  N.moai = await loadProp('moai_statue', { height: 9.5 }); N.moai.position.set(N.BENCH.x - 10.5, Y, N.BENCH.z + 3.5); N.moai.rotation.y = 0.35; court.add(N.moai);
  { const bb = sizeOf(N.moai); console.warn('moai', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2)))); }
  // the props
  N.gavel = gavel(1.3); court.add(N.gavel); N.block = soundBlock(1.3); court.add(N.block);
  N.coffee = coffee(1.25); court.add(N.coffee);
  N.coffee.position.set(N.BENCH.x - 3.2, N.benchTop, N.BENCH.z + 0.9); N.block.position.set(N.BENCH.x + 2.0, N.benchTop + 0.08, N.BENCH.z + 1.1);
  N.pillowL = pillow(2.1, 2.5, 0.95); /* propped up tall on its chair, so it shows over the table */ court.add(N.pillowL); N.tie = tinyTie(1.4); court.add(N.tie);
  // the contract roll the clerks hold, its sheet trailing on the sand
  { const g = new THREE.Group(); const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 5.2, 24), std('#f3efe4', { roughness: 0.8 })); roll.rotation.z = Math.PI / 2; g.add(roll);
    const t = contractTex(5); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3);
    const geo = new THREE.PlaneGeometry(4.6, 14, 1, 28); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const u = (7 - y) / 14; p.setXYZ(i, p.getX(i), -Math.min(u * 14, 2.6), u * 14 > 2.6 ? (u * 14 - 2.6) : 0.05 * Math.sin(u * 9)); }
    geo.computeVertexNormals(); const sh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide })); sh.position.set(0, -0.6, 0.6); g.add(sh);
    shadowAll(g); court.add(g); N.roll = g; }
  shadowAll(court);
  return N;
}
