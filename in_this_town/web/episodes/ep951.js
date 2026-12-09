// ep951: a beat-for-beat remake of YouTube Short 6fD_fCZGPmo (FlashIQ, "Why Do Drummers Cut a Hole in a Brand-New Drum?", 21.55 s, 9:16)
// on its ORIGINAL audio, unchanged. The original is real footage; here an animated explainer that keeps its twelve shots:
// 0 patio, hot cup on a clear green drum (yellow arrow) | 1.23 closer | 2.47 kitchen, floral mitt | 4.13 kitchen stove, black mitt, lift |
// 6.27 workshop, knife on the guide ring | 7.1 closer, the disc drops | 7.97 macro, cup lifts off the port (red arrow), pull back |
// 11.83 red mitt + hot bottle | 13.92 bath mat, gold drum | 15.77 studio, mic slid into the port | 17.07 the kit | 17.87 red port ring |
// 19.03 macro, the mic in the port, air escaping. Models: engine/drum951.js. Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { rs, reach, measure, legs, side } from '../engine/rig953.js';
import * as D from '../engine/drum951.js';
const { add, box, cyl, std, tex, H, PI, place } = D;
const Q = new URLSearchParams(location.search), q0 = (k, d) => +(Q.get(k) ?? d);
let ctx; const W = {};
// the original's cuts
const T = [0, 1.23, 2.47, 4.13, 6.27, 7.1, 7.97, 11.83, 13.92, 15.77, 17.07, 17.87, 19.03, 21.55];
const DUR = 21.55;
const shotIx = (t) => { let i = 0; while (i < T.length - 2 && t >= T[i + 1]) i++; return i; };
const k01 = (t, a, b) => clamp((t - a) / (b - a)), ez = (t, a, b) => easeInOut(k01(t, a, b));
// sets, each at its own x
const X = { patio: 0, kit: 200, shop: 400, macro: 500, bottle: 560, bath: 600, studio: 800 };

// ---- light: warm amber key, warm bounce, gentle rims (luma ~118 after the finish)
const ENV = { ...DAY, ...P({ top: '#4a90d8', horizon: '#ffe2c0', haze: '#f0d8bc', sunColor: '#ffcf98', hemiSky: '#ffe6cc', hemiGround: '#a8724a' }), sunDir: v3(0.55, 0.85, 0.75), sunI: q0('sun', 2.6), sunDisc: 0, hemiI: q0('hem', 0.85), amb: 0.12, envI: 0.38, exposure: q0('ex', 1.05), bloom: 0, vig: 0, saturation: q0('sat', 1.08), contrast: 1.05, clarity: 0.3, bounce: 0.32, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const INDOOR = { ...ENV, sunDir: v3(-0.6, 0.8, 0.55), sunI: q0('isun', 2.3), hemiI: q0('ihem', 0.7) };

// ---- characters
const AV = { rosa: 'farm_skater_gurl', joe: 'farm_lumber_joe', marc: 'farm_marcus', man: 'farm_city_man', cap: 'farm_trend_street_boy', help: 'farm_john', tech: 'farm_skater_boi', red: 'farm_beanie_guy' };
function makeChar(id) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: 1 }); c.q = 1; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.root.visible = false; return c;
}
const at = (c, p, yaw) => { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.yaw = yaw; c.root.updateMatrixWorld(true); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const hand = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
// lean over toward a point: torso pitch, a bit of knee, head down
function lean(c, k, crouch = 0.12, neck = 0.35) { legs(c, 0, 0, crouch); c.torso.rotation.x = k; c.neck.rotation.x = neck; c.root.updateMatrixWorld(true); }
// the mitt's palm on a point: the hand sits above it along the forearm
function pressAt(c, s, p, pole = v3(0, -0.3, -1), mt = null, k = 0.8) {   // the mitt's palm on p, pointing from the shoulder; the hand inside it
  p = p.clone().add(v3(0, 0.1, 0)); c.root.updateMatrixWorld(true); const sh = c.arms[s].getWorldPosition(v3()), d = sh.sub(p).normalize(); d.y = Math.max(d.y, 0.55); d.normalize();
  reach(c, s, p.clone().addScaledVector(d, 0.55 * k / 0.8), pole);
  if (mt) { mt.visible = true; mt.scale.setScalar(k); mt.position.copy(p).addScaledVector(d, 0.95 * k); mt.quaternion.setFromUnitVectors(v3(0, -1, 0), d.clone().negate()); }
}
function face(c, nm, t, ph = 0.3) { c.setFace(nm, { blink: blinkAt(t, ph) }); }

// ---- sets
function floor(par, w, d, col, map) { const m = add(par, new THREE.PlaneGeometry(w, d), std(col, { map, roughness: 0.85 }), 0, 0, 0, -PI / 2); m.castShadow = false; return m; }
function wall(par, w, h, col, x, z, ry, map) { const m = add(par, new THREE.PlaneGeometry(w, h), std(col, { map, roughness: 0.9 }), x, h / 2, z, 0, ry); m.castShadow = false; return m; }
const planks = (c1, c2, n = 8, rep = [4, 4]) => tex(512, 512, (x, w) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? c1 : c2; x.fillRect(0, i * w / n, w, w / n); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, i * w / n, w, 3); for (let k = 0; k < 18; k++) { x.fillStyle = `rgba(${H(i * 9 + k) > 0.5 ? '255,230,200' : '60,30,10'},0.06)`; x.fillRect(H(k + i) * w, i * w / n + 6 + H(k * 3 + i) * (w / n - 12), 60 + 120 * H(k * 7), 2); } x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(H(i * 5) * w, i * w / n, 3, w / n); } }, { repeat: rep });
const tiles = (c1, c2, rep) => tex(256, 256, (x, w) => { x.fillStyle = c2; x.fillRect(0, 0, w, w); x.fillStyle = c1; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); }, { repeat: rep });
const jute = (rep) => tex(256, 256, (x, w) => { x.fillStyle = '#c9a46a'; x.fillRect(0, 0, w, w); for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? 'rgba(120,80,30,0.35)' : 'rgba(255,230,170,0.25)'; x.fillRect(0, i * 4, w, 2); x.fillRect(i * 4, 0, 2, w); } }, { repeat: rep });
function poster(par, x, y, z, ry, w, h, draw) { const m = add(par, new THREE.PlaneGeometry(w, h), std('#fff', { map: tex(512, Math.round(512 * h / w), draw), roughness: 0.7 }), x, y, z, 0, ry); m.castShadow = false; return m; }
const tftvCard = (x, w, h) => { x.fillStyle = '#ffd23a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8402a'; x.fillRect(20, 20, w - 40, h - 40); x.fillStyle = '#fff'; x.font = '900 86px Arial Black, Arial'; x.textAlign = 'center'; x.fillText('TOY', w / 2, h * 0.38); x.fillText('FAN', w / 2, h * 0.55); x.fillStyle = '#ffd23a'; x.fillText('TV', w / 2, h * 0.74); };
const songCover = (title, c1, c2) => (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 10; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(w / 2, h * 0.42, 40 + i * 34, 0, 7); x.stroke(); } x.fillStyle = '#fff'; x.font = '900 60px Arial Black, Arial'; x.textAlign = 'center'; x.fillText(title, w / 2, h * 0.88); };
function lamp(par, x, y, z, col = '#ffb86a', i = 14, dist = 26) { const l = new THREE.PointLight(col, i, dist, 1.6); l.position.set(x, y, z); par.add(l); return l; }

async function patio(scene) {   // a covered picnic pavilion: concrete, white board wall, picnic tables, bins
  const g = new THREE.Group(); g.position.x = X.patio; scene.add(g); W.sets.patio = g;
  floor(g, 80, 80, '#b9b2a6', tex(256, 256, (x, w) => { x.fillStyle = '#b8b0a2'; x.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '90,80,70' : '230,225,215'},0.12)`; x.fillRect(H(i * 3) * w, H(i * 7) * w, 3, 3); } x.fillStyle = 'rgba(60,50,40,0.25)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, w); }, { repeat: [10, 10] }));
  const bw = tex(512, 512, (x, w) => { x.fillStyle = '#f2efe8'; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, i * 64, w, 4); } }, { repeat: [6, 2] });
  wall(g, 60, 9, '#fff', 0, -9, 0, bw);
  const pt = (x, z, ry = 0) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); const wm = std('#b4743c', { map: planks('#b97a40', '#a86a34', 5, [1, 1]), roughness: 0.75 }); add(t, box(4.2, 0.18, 2.4), wm, 0, 2.3, 0); for (const s of [-1, 1]) { add(t, box(4.2, 0.14, 0.8), wm, 0, 1.4, s * 2.0); for (const e of [-1, 1]) { const l = add(t, box(0.16, 2.6, 0.16), std('#8a5a2c'), e * 1.6, 1.15, s * 0.6); l.rotation.x = s * 0.45; } } return t; };
  pt(0, 0); pt(-6.5, -3.5); pt(6.5, -3.5); pt(-6.5, 3.8); pt(9, 2);
  await place(g, 'neighborhood', 'roll-out-wheelie-bin', -4.5, 0, -7.6, 0, 1.1); await place(g, 'neighborhood', 'roll-out-wheelie-bin', -2.9, 0, -7.6, 0, 1.1);
  for (let i = -3; i <= 3; i++) add(g, box(0.5, 0.5, 30), std('#e8e2d6'), i * 7, 9.5, 0);   // beams overhead
  add(g, box(60, 0.4, 30), std('#d8d0c2'), 0, 9.9, 0).castShadow = false;
  poster(g, 4.8, 5.2, -8.95, 0, 2.4, 3.0, tftvCard);
  poster(g, 8.0, 5.0, -8.95, 0, 2.2, 2.6, songCover('DRUM FEVER', '#ff8a3c', '#c83a7a'));
  W.patioL = lamp(g, 2, 7, 4, '#ffc27a', 10, 30);
  return g;
}
async function kitchen(scene) {   // wood cabinets on two walls: wall A (sink, dishwasher), wall B (oven, hob, hood)
  const g = new THREE.Group(); g.position.x = X.kit; scene.add(g); W.sets.kit = g;
  floor(g, 40, 40, '#fff', planks('#8a5a34', '#7a4c2a', 10, [5, 5]));
  const wp = tex(256, 256, (x, w) => { x.fillStyle = '#e9d6b4'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(160,110,60,0.18)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 3, w); }, { repeat: [8, 2] });
  wall(g, 40, 10, '#fff', 0, -6, 0, wp); wall(g, 40, 10, '#fff', -8, 0, PI / 2, wp);
  // wall A along z=-6: base cabinets + worktop + wall cabinets, a dishwasher, the sink; wall B along x=-8
  for (let i = 0; i < 7; i++) { const x = -5 + i * 3.1; await place(g, 'openplan', i === 2 ? 'dishwasher' : 'base-cabinet-run', x, 0, -6 + 0.93, 0, i === 2 ? 1.6 : 1); await place(g, 'openplan', 'worktop-run', x, 0, -6 + 0.96, 0); if (i !== 3) await place(g, 'openplan', 'wall-cabinet-run', x, 0, -6 + 0.55, 0); }
  await place(g, 'openplan', 'kitchen-sink', 4.3, 0.55, -6 + 0.78, 0); await place(g, 'openplan', 'open-kitchen-shelf', 4.3, 0, -6, 0);
  for (let i = 0; i < 6; i++) { const z = 3 - i * 3.1; await place(g, 'openplan', 'base-cabinet-run', -8 + 0.93, 0, z, PI / 2); await place(g, 'openplan', 'worktop-run', -8 + 0.96, 0, z, PI / 2); }
  await place(g, 'openplan', 'oven-tower', -8 + 0.93, 0, 6.2, PI / 2); await place(g, 'openplan', 'kitchen-hob', -8 + 0.96, 0, -0.1, PI / 2); await place(g, 'openplan', 'extractor-hood', -8 + 0.86, 0, -0.1, PI / 2); await place(g, 'openplan', 'fridge-freezer', 8.6, 0, -6 + 1.0, 0);
  await place(g, 'openplan', 'crockery-stack', 1.8, 0.0, -6 + 0.9, 0).catch(() => 0);
  poster(g, -7.97, 6.6, 2.6, PI / 2, 1.6, 2.1, tftvCard);
  W.kitL = lamp(g, 0, 8.5, 1, '#ffbf78', 16, 26);
  return g;
}
async function shop(scene) {   // a workshop: concrete, a pegboard, a bench, a warm work lamp
  const g = new THREE.Group(); g.position.x = X.shop; scene.add(g); W.sets.shop = g;
  floor(g, 40, 40, '#a89c8a', tex(256, 256, (x, w) => { x.fillStyle = '#a89a86'; x.fillRect(0, 0, w, w); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '70,60,50' : '220,210,195'},0.12)`; x.fillRect(H(i * 3) * w, H(i * 7) * w, 4, 4); } }, { repeat: [8, 8] }));
  wall(g, 40, 10, '#fff', 0, -6, 0, tex(256, 256, (x, w) => { x.fillStyle = '#c8a878'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(80,50,20,0.5)'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 2.4, 0, 7); x.fill(); } }, { repeat: [8, 2] }));
  await place(g, 'openplan', 'office-desk', 3.5, 0, -4.6, 0, 1.2); await place(g, 'openplan', 'filing-cabinet', -4, 0, -5, 0, 1.2); await place(g, 'openplan', 'storage-basket', -2.5, 0, -4.8, 0, 1.4);
  for (let i = 0; i < 6; i++) add(g, box(0.12, 0.9 + 0.4 * H(i), 0.12), std(['#c83a2a', '#2a6ac8', '#e8b02a'][i % 3]), -1 + i * 0.6, 5.5, -5.9);
  W.shopL = lamp(g, 1.5, 6, 2, '#ffb466', 14, 22);
  return g;
}
async function macro(scene, x0, key) {   // the floor under a close-up drum: a jute rug / warm wood
  const g = new THREE.Group(); g.position.x = x0; scene.add(g); W.sets[key] = g;
  floor(g, 40, 40, '#fff', key === 'macro' ? jute([10, 10]) : planks('#7a4c2a', '#6a4024', 8, [5, 5]));
  wall(g, 40, 10, '#fff', 0, -9, 0, tex(64, 64, (x) => { x.fillStyle = key === 'macro' ? '#d8c0a0' : '#6a7a8a'; x.fillRect(0, 0, 64, 64); }));
  if (key === 'bottle') { await place(g, 'openplan', 'floor-houseplant', -4, 0, -6, 0, 1.2); poster(g, 3, 5, -8.95, 0, 2.2, 2.8, songCover('BASS DROP', '#3a7ac8', '#ffb03a')); }
  else { await place(g, 'openplan', 'storage-basket', -4, 0, -4, 0.3, 1.4); }
  W[key + 'L'] = lamp(g, -2, 5, 4, '#ffb86a', 10, 20);
  return g;
}
async function bath(scene) {   // a bath mat on a tiled floor, a white door behind, a radiator
  const g = new THREE.Group(); g.position.x = X.bath; scene.add(g); W.sets.bath = g;
  floor(g, 40, 40, '#fff', tiles('#e8e4dc', '#b8b0a4', [16, 16]));
  wall(g, 40, 10, '#fff', 0, -6, 0, tex(64, 64, (x) => { x.fillStyle = '#e8dcc8'; x.fillRect(0, 0, 64, 64); }));
  await place(g, 'openplan', 'interior-door-leaf', -1.5, 0, -5.8, 0); await place(g, 'openplan', 'column-radiator', 3.5, 0.4, -5.85, 0, 1.2); await place(g, 'openplan', 'laundry-basket', 5, 0, -4.5, 0, 1.6); await place(g, 'openplan', 'towel-rail', -5, 0, -5.85, 0, 1.2);
  add(g, box(5.4, 0.06, 3.8), std('#fff', { map: tex(256, 256, (x, w) => { x.fillStyle = '#9ec9a8'; x.fillRect(0, 0, w, w); for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(${H(i) > 0.5 ? '255,255,255' : '60,110,80'},0.18)`; x.fillRect(H(i * 3) * w, H(i * 5) * w, 3, 3); } }), roughness: 1 }), 0, 0.03, 0);
  W.bathL = lamp(g, 2, 7, 3, '#ffc27a', 12, 24);
  return g;
}
async function studio(scene) {   // a rehearsal room: rug, acoustic panels, posters, two kits
  const g = new THREE.Group(); g.position.x = X.studio; scene.add(g); W.sets.studio = g;
  floor(g, 60, 60, '#fff', planks('#9a6438', '#8a5630', 10, [6, 6]));
  const pw = tex(64, 64, (x) => { x.fillStyle = '#5a3a2a'; x.fillRect(0, 0, 64, 64); });
  wall(g, 60, 12, '#fff', 0, -8, 0, pw); wall(g, 60, 12, '#fff', 14, 0, -PI / 2, pw); wall(g, 60, 12, '#fff', -14, 0, PI / 2, pw);
  for (let i = 0; i < 10; i++) { const p = add(g, box(1.6, 1.6, 0.25), std(['#c8642a', '#3a4a6a', '#e0a040'][i % 3], { roughness: 1 }), -9 + i * 2.1, 6.5 + (i % 2) * 1.8, -7.85); p.castShadow = false; }
  add(g, box(12, 0.05, 9), std('#fff', { map: tex(256, 256, (x, w) => { x.fillStyle = '#8a2a2a'; x.fillRect(0, 0, w, w); x.strokeStyle = '#e8b05a'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, w - 28); x.strokeStyle = '#2a3a6a'; x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(40 + i * 35, 50); x.lineTo(40 + i * 35, w - 50); x.stroke(); } }), roughness: 1 }), 0, 0.03, -1.5);
  poster(g, -5, 3.6, -7.9, 0, 2.4, 3.0, tftvCard); poster(g, 6, 3.4, -7.9, 0, 2.4, 3.0, songCover('KICK IT', '#e8402a', '#ffd23a'));
  await place(g, 'openplan', 'floor-lamp', -6.5, 0, -5.5, 0, 1.3); await place(g, 'openplan', 'floor-lamp', 7.5, 0, -5.5, 0, 1.3);
  // kit A (white front head, port low right), kit B to the right (cream head, red port ring, blue shells)
  const A = D.kit(g, { shell: 'blackpearl', front: { map: D.headTex({ logo: 'TOY FAN', logoY: 0.63, logoSize: 0.16 }) }, hoop: '#b8743a' }); A.k.position.set(-3.2, 0, -2.5); W.kitA = A;
  const B = D.kit(g, { shell: 'sky', front: { map: D.headTex({ logo: 'TOY FAN', base: '#f2e4c4', logoY: 0.66, logoSize: 0.15 }) }, hoop: '#d8dce2' }); B.k.position.set(5.6, 0, -2.2); B.k.rotation.y = -0.15; W.kitB = B;
  for (const [kk, hx, hy] of [[A, 0.42, -0.4], [B, 0.4, -0.42]]) { kk.bd.u.uHole.value.set(hx, hy, 0.25); kk.bd.u.uRing.value = 0.25; }
  // kit B's red port ring, mics on booms
  W.ringB = add(B.bd.g, new THREE.TorusGeometry(0.29, 0.045, 12, 48), std('#d8261c', { roughness: 0.3 }), 0.4 * 1.12, 1.35 / 2 + 0.03, 0.42 * 1.12, PI / 2); W.ringB.scale.z = 0.6;
  W.ringA = add(A.bd.g, new THREE.TorusGeometry(0.285, 0.03, 12, 48), std('#d8dce2', { metalness: 0.95, roughness: 0.15 }), 0.42 * 1.12, 1.35 / 2 + 0.03, 0.4 * 1.12, PI / 2); W.ringA.scale.z = 0.8;
  W.micA = D.kickMic(); scene.add(W.micA); W.micB = D.kickMic(); scene.add(W.micB);
  W.studioL = lamp(g, 0, 8, 5, '#ffb86a', 18, 34); W.studioL2 = lamp(g, -6.5, 5.6, -5.5, '#ffaa58', 6, 14);
  return g;
}

// ---- the props that move between shots: one drum per shot kind
function drums(scene) {
  const mk = (o) => { const d = D.drum(o.R, o.D, o); scene.add(d.g); return d; };
  W.dPatio = mk({ R: 1.15, D: 1.3, shell: 'green', front: { map: D.headTex({ base: '#e8f4f0', logo: 'TOY FAN', logoCol: '#202020', logoY: 0.22, logoSize: 0.16 }), clear: true }, inside: '#1f8a3e' });
  W.dKitA = mk({ R: 1.12, D: 1.3, shell: 'blackpearl', front: { map: D.headTex({ base: '#f4f1ea', logo: 'TOY FAN', logoY: 0.24, logoSize: 0.15 }) } });
  W.dKitB = mk({ R: 1.12, D: 1.3, shell: 'black', front: { map: D.headTex({ base: '#f2efe6', logo: '', rings: 6 }) } });
  W.dShop = mk({ R: 1.2, D: 1.35, shell: 'black', front: { map: D.headTex({ base: '#dcd8ce', logo: 'TOY FAN', logoY: 0.82, logoSize: 0.12, guide: { x: 0, y: -0.05, r: 0.36, w: 46, col: '#ffffff' } }) } });
  W.dMacro = mk({ R: 1.2, D: 1.35, shell: 'black', hoop: '#1a1a1e', front: { map: D.headTex({ base: '#17181c', logo: 'drum', logoCol: '#f4f4f4', logoY: 0.82, logoSize: 0.2, font: '900' }) } });
  W.dBottle = mk({ R: 1.2, D: 1.35, shell: 'black', hoop: '#1a1a1e', front: { map: D.headTex({ base: '#141518', logo: 'TOY FAN', logoCol: '#e8e8e8', logoY: 0.72, logoSize: 0.13 }) } });
  W.dBath = mk({ R: 1.05, D: 1.5, shell: 'gold', hoop: '#d8dce2', front: { map: D.headTex({ base: '#f6f4ee', logo: 'TOY FAN', logoY: 0.8, logoSize: 0.12 }) } });
  W.dMic = mk({ R: 1.2, D: 1.4, shell: 'sky', hoop: '#e8e8ea', front: { map: D.headTex({ base: '#f2f2ee', logo: '' }) } });
  W.ringM = add(W.dMic.g, new THREE.TorusGeometry(0.31, 0.05, 16, 64), std('#e0e4ea', { metalness: 1, roughness: 0.12 }), 0, 1.4 / 2 + 0.03, 0, PI / 2); W.ringM.scale.z = 0.8;
}
const hideAll = () => { W.micA.visible = W.micB.visible = false; W.air.userData.rings.forEach((r) => { r.visible = false; }); for (const s of Object.values(W.sets)) s.visible = false; for (const k of ['dPatio', 'dKitA', 'dKitB', 'dShop', 'dMacro', 'dBottle', 'dBath', 'dMic']) W[k].g.visible = false; for (const c of Object.values(W.c)) c.root.visible = false; for (const m of W.mitts) m.visible = false; W.cup.g.visible = W.cup2.g.visible = W.bot.g.visible = W.knife.visible = W.disc.visible = false; W.arrY.visible = W.arrR.visible = false; W.air.visible = false; };
// a drum lying head-up at p
const lay = (d, p, ry = 0) => { d.g.visible = true; d.g.position.set(p.x, p.y + d.D / 2 + 0.06, p.z); d.g.rotation.set(0, ry, 0); d.g.updateMatrixWorld(true); };
const headTop = (d) => d.g.localToWorld(v3(0, d.D / 2 + 0.012, 0));
// the head's (x, y) in -1..1 -> world, for a drum lying head-up (local y of the head = world -z before the drum's yaw)
const onHead = (d, x, y) => d.g.localToWorld(v3(x * d.R, d.D / 2 + 0.012, -y * d.R));
// a melt: the cup / bottle stands on the head at (hx, hy) from t0, heat builds, lifts at tl over dur; returns {lift}
function melt(t, d, obj, hx, hy, t0, tl, dur = 0.5, o = {}) {
  const u = d.u, r = obj.r / d.R, lift = ez(t, tl, tl + dur), heat = o.heat0 ?? 0.55;
  u.uHole.value.set(hx, hy, t >= tl + 0.05 ? r * 0.96 : 0); u.uRing.value = r * 0.98;
  u.uScorch.value = t >= tl ? 1 : 0.6 * k01(t, t0, tl); u.uGlow.value = t < tl ? 0 : Math.max(0, 1 - (t - tl) / (o.cool ?? 1.2));
  const p = onHead(d, hx, hy); obj.g.visible = true; obj.g.position.copy(p).add(v3(0, -0.02 + lift * (o.rise ?? 2.4), 0)); obj.g.rotation.set(0, 0, lift * (o.tilt ?? 0.25));
  obj.u.uHeat.value = clamp(heat + (1 - heat) * k01(t, t0, tl)) * (1 - 0.6 * lift);
  return { p, lift };
}
// the smoke off a melt
function smokeAt(t, p, t0, t1, seed, sz = 0.35, rate = 14) { for (let k = 0; k < 3; k++) { const a = seed * 2 + k * 2.1; W.smoke.stream(ctx.camera, t, p.clone().add(v3(Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3)), t0, t1, rate / 3, seed + k * 13, sz, 0.9, 1.3); } }

// ---- cameras: one per shot ([pos], [look], fov), eased within the shot
function shotCam(t) {
  const i = shotIx(t), u = k01(t, T[i], T[i + 1]), e = easeInOut(u);
  const L = (a, b, k = e) => a.clone().lerp(b, k);
  const P = W.camP, hy = (c) => c.clone().setY(1.42);   // the anchor points set in setup; hy: up to a floor drum's head
  switch (i) {
    case 0: { const c = P.patio; return { name: 'patio', pos: L(c.clone().add(v3(-0.4, 4.6, 6.6)), c.clone().add(v3(-0.3, 4.2, 5.9))), look: c.clone().add(v3(0.1, 0.2, 0.2)), fov: 44 }; }
    case 1: { const c = P.patio; return { name: 'patio2', pos: L(c.clone().add(v3(-0.2, 4.0, 4.6)), c.clone().add(v3(-0.15, 3.7, 4.1))), look: c.clone().add(v3(0.25, 0.35, 0.2)), fov: 44 }; }
    case 2: { const c = P.kitA; return { name: 'kitchenA', pos: L(c.clone().add(v3(1.6, 5.4, 9.0)), c.clone().add(v3(1.3, 5.2, 8.2))), look: c.clone().add(v3(0.4, 2.6, -0.6)), fov: 52 }; }
    case 3: { const c = P.kitB; return { name: 'kitchenB', pos: L(c.clone().add(v3(5.6, 5.0, 6.8)), c.clone().add(v3(5.0, 4.8, 6.0))), look: c.clone().add(v3(-0.3, 2.4, -0.3)), fov: 52 }; }
    case 4: { const c = hy(P.shop); return { name: 'shop', pos: L(c.clone().add(v3(0.4, 5.2, 3.4)), c.clone().add(v3(0.3, 4.6, 3.0))), look: c.clone().add(v3(0.1, 0, -0.2)), fov: 46 }; }
    case 5: { const c = hy(P.shop); return { name: 'shop2', pos: L(c.clone().add(v3(0.5, 3.8, 1.9)), c.clone().add(v3(0.4, 3.5, 1.7))), look: c.clone().add(v3(0.0, 0, -0.15)), fov: 46 }; }
    case 6: { const c = hy(P.macro), k = ez(t, 10.25, 11.0); return { name: 'macro', pos: L(c.clone().add(v3(1.2, 2.5, 2.6)), c.clone().add(v3(0.3, 5.2, 3.2)), k), look: L(c.clone().add(v3(0.3, 0.35, 0.2)), c.clone().add(v3(-0.5, 0, -0.25)), k), fov: lerp(38, 44, k) }; }
    case 7: { const c = hy(P.bottle); return { name: 'bottle', pos: L(c.clone().add(v3(-1.2, 3.0, 3.0)), c.clone().add(v3(-1.0, 2.8, 2.7))), look: c.clone().add(v3(-0.1, 0.5, 0)), fov: 46 }; }
    case 8: { const c = P.bath; return { name: 'bath', pos: L(c.clone().add(v3(1.2, 5.6, 6.6)), c.clone().add(v3(1.0, 5.2, 5.9))), look: c.clone().add(v3(0.1, 2.2, -0.4)), fov: 50 }; }
    case 9: { const c = P.portA; return { name: 'slide', pos: L(c.clone().add(v3(1.4, 1.5, 4.0)), c.clone().add(v3(1.1, 1.3, 3.5))), look: c.clone().add(v3(-0.5, 0.35, 0)), fov: 48 }; }
    case 10: { const c = P.stA; return { name: 'kitA', pos: L(c.clone().add(v3(1.0, 3.2, 8.4)), c.clone().add(v3(0.8, 3.0, 7.6))), look: c.clone().add(v3(0.1, 2.2, 0)), fov: 50 }; }
    case 11: { const c = P.kitBk; return { name: 'kitB', pos: L(c.clone().add(v3(0.4, 2.6, 6.6)), c.clone().add(v3(0.3, 2.3, 5.6))), look: c.clone().add(v3(0.1, 1.7, 0)), fov: 50 }; }
    default: { const c = P.mic, k = ez(t, 19.03, 21.55); return { name: 'micmacro', pos: c.clone().add(v3(lerp(2.0, 1.6, k), lerp(0.45, 0.3, k), lerp(2.9, 2.3, k))), look: c.clone().add(v3(0.1, 0.0, 0)), fov: 40 }; }
  }
}

// ---- the shots
function render(t) {
  hideAll(); W.smoke.begin(); const i = shotIx(t), C = W.c, cam = ctx.camera;
  applyEnv(ctx, i <= 1 ? ENV : INDOOR); const sh0 = shotCam(t); cam.position.copy(sh0.pos); cam.lookAt(sh0.look); cam.updateMatrixWorld(true);
  let heat = null;   // the heat haze target
  if (i <= 1) {   // ---- patio: Rosa holds the clear green drum on the table, the helper's grey mitt presses the hot cup in
    W.sets.patio.visible = true; const d = W.dPatio; lay(d, v3(X.patio, 2.39, 0), 0.2);
    const m = melt(t, d, W.cup, 0.3, -0.25, -1, 99); smokeAt(t, m.p.clone().add(v3(0, 0.05, 0)), -2, 3, 1, 0.3, 16); heat = m.p;
    d.u.uScorch.value = 0.7; d.u.uGlow.value = 0;
    const r = C.rosa; at(r, v3(X.patio - 0.5, 0, -2.95), 0.1); lean(r, 0.32, 0.05, 0.4); for (const s of [0, 1]) reach(r, s, onHead(d, s ? 0.75 : -0.8, 0.55).add(v3(0, 0.05, 0)), v3(r.sx[s] * 0.6, -0.8, 0.3)); face(r, t < 1.3 ? 'focused' : 'happy', t, 0.2);
    const h = C.help; at(h, v3(X.patio + 2.7, 0, 0.3), yawTo(v3(2.7, 0, 0.3), v3(0.3, 0, -0.3)) ); lean(h, 0.45, 0.1, 0.45); pressAt(h, 0, W.cup.g.position.clone().add(v3(0, W.cup.h, 0)), v3(0.5, -0.4, 0.6), W.mitts[0]); reach(h, 1, onHead(d, 0.95, -0.6), v3(0, -1, 0.3)); face(h, 'focused', t, 0.6);
    W.arrY.visible = true; const ap = onHead(d, -0.95, -0.95).add(v3(-0.15, -0.55, 0.1)); W.arrY.position.copy(ap).add(v3(-0.75, -0.6, 0.6).multiplyScalar(1 + 0.08 * Math.sin(t * 9))); W.arrY.quaternion.copy(cam.quaternion); W.arrY.rotateZ(0.65); W.arrY.scale.setScalar(i ? 0.75 : 1.0);
  } else if (i <= 3) {   // ---- kitchen
    W.sets.kit.visible = true;
    if (i === 2) { const d = W.dKitA; lay(d, W.camP.kitA, 0); const m = melt(t, d, W.cup, -0.05, 0.05, 2.0, 99); smokeAt(t, m.p, 2.2, 4.2, 3, 0.35, 12); heat = m.p;
      const j = C.joe; at(j, W.camP.kitA.clone().add(v3(0.3, 0, -2.15)), 0.05); lean(j, 0.9, 0.2, 0.55); pressAt(j, 0, W.cup.g.position.clone().add(v3(0, W.cup.h, 0)), v3(0.4, -0.3, 0.8), W.mitts[1]); reach(j, 1, onHead(d, -0.85, 0.5).add(v3(0, 0.1, 0)), v3(-0.6, -0.6, 0.4)); face(j, 'focused', t, 0.4);
    } else { const d = W.dKitB, tl = 5.45; lay(d, W.camP.kitB, 0); const m = melt(t, d, W.cup2, 0.1, -0.1, 3.5, tl, 0.45, { rise: 1.6, tilt: -0.3 }); smokeAt(t, m.p, 4.1, tl + 0.8, 5, 0.38, 14); heat = m.p;
      const mc = C.marc; at(mc, W.camP.kitB.clone().add(v3(-0.1, 0, -2.35)), 0.1); lean(mc, lerp(0.8, 0.6, m.lift), 0.2, 0.25); pressAt(mc, 0, W.cup2.g.position.clone().add(v3(0, W.cup2.h, 0)), v3(0.4, -0.3, 0.8), W.mitts[2]); reach(mc, 1, onHead(d, -0.9, 0.3).add(v3(0, 0.1, 0)), v3(-0.6, -0.6, 0.4)); face(mc, m.lift > 0.6 ? 'happy' : 'focused', t, 0.7); }
  } else if (i <= 5) {   // ---- workshop: the knife follows the printed ring, the disc drops through
    W.sets.shop.visible = true; const d = W.dShop; lay(d, W.camP.shop, 0); const cx = 0, cy = -0.05, r = 0.36, ang = lerp(0.15, 2 * PI, ez(t, 6.3, 7.75));
    d.u.uCut.value.set(cx, cy, r, ang); const drop = k01(t, 7.75, 7.92); d.u.uHole.value.set(cx, cy, t >= 7.75 ? r : 0); d.u.uRing.value = 0; d.u.uGlow.value = 0; d.u.uScorch.value = 0;
    if (t >= 7.75) { W.disc.visible = true; W.disc.position.copy(onHead(d, cx, cy)).add(v3(0, -0.6 * drop * drop - 0.02, 0)); W.disc.rotation.set(-PI / 2 + 0.5 * drop, 0, 0); }
    const tip = onHead(d, cx + r * Math.sin(ang), cy + r * Math.cos(ang));   // the knife's tip on the cut's leading end
    W.knife.visible = true; W.knife.position.copy(tip).add(v3(0, 0.05, 0)); W.knife.rotation.set(-0.45, -ang + PI / 2, 0.15);
    const m = C.man; at(m, W.camP.shop.clone().add(v3(1.0, 0, -2.4)), -0.3); lean(m, 0.8, 0.3, 0.5); reach(m, 0, W.knife.localToWorld(v3(0, 0.45, 0)), v3(0.6, -0.4, 0.6)); reach(m, 1, onHead(d, -0.95, 0.4).add(v3(0, 0.12, 0)), v3(-0.5, -0.6, 0.5)); face(m, 'focused', t, 0.5);
  } else if (i === 6) {   // ---- macro: the grey mitt holds the cup on the black head, lifts it; the red arrow
    W.sets.macro.visible = true; const d = W.dMacro, tl = 9.35; lay(d, W.camP.macro, 0); const m = melt(t, d, W.cup, 0.28, -0.22, 7.0, tl, 0.55, { rise: 3.4, tilt: 0.35 }); smokeAt(t, m.p, 7.97, tl + 1.0, 7, 0.32, 16); heat = t < tl + 0.6 ? m.p : null;
    const h = C.tech; at(h, W.camP.macro.clone().add(v3(1.3, 0, -1.7)), -0.6); lean(h, 0.8, 0.25, 0.5); pressAt(h, 0, W.cup.g.position.clone().add(v3(0, W.cup.h, 0)), v3(0.6, -0.4, 0.7), W.mitts[0]); reach(h, 1, onHead(d, 0.95, 0.95).add(v3(0.2, 0.3, -0.2)), v3(0, -1, 0)); face(h, 'focused', t, 0.4);
    if (t > 9.95) { W.arrR.visible = true; const pop = easeOut(k01(t, 9.95, 10.12)), hp = onHead(d, 0.28, -0.22); W.arrR.position.copy(hp).add(v3(-0.42, 0.75, -0.35).multiplyScalar(1 + 0.06 * Math.sin(t * 10))); W.arrR.quaternion.copy(cam.quaternion); W.arrR.rotateZ(0.65); W.arrR.scale.setScalar(0.45 * pop * (t > 10.3 ? 1.3 : 1)); }
  } else if (i === 7) {   // ---- the red mitt and the hot bottle
    W.sets.bottle.visible = true; const d = W.dBottle, tl = 13.55; lay(d, W.camP.bottle, 0); const m = melt(t, d, W.bot, -0.15, 0.05, 11.0, tl, 0.4, { rise: 1.2, tilt: 0.12 }); smokeAt(t, m.p, 11.83, tl + 0.6, 9, 0.34, 14); heat = m.p;
    const h = C.red; at(h, W.camP.bottle.clone().add(v3(1.55, 0, -1.75)), -0.7); lean(h, 0.75, 0.3, 0.5); reach(h, 0, W.bot.g.position.clone().add(v3(0.18, W.bot.h * 0.55, 0.05)), v3(0.8, -0.2, 0.4)); reach(h, 1, onHead(d, 0.9, 0.9).add(v3(0.3, 0.3, -0.2)), v3(0, -1, 0)); D.wearMitt(h, 0, W.mitts[3]); face(h, 'focused', t, 0.3);
  } else if (i === 8) {   // ---- the bath mat: two silicone mitts, the gold drum
    W.sets.bath.visible = true; const d = W.dBath, tl = 15.05; lay(d, W.camP.bath, 0); const m = melt(t, d, W.cup, 0.25, -0.3, 13.0, tl, 0.45, { rise: 1.8, tilt: -0.25 }); smokeAt(t, m.p, 13.92, tl + 0.7, 11, 0.34, 14); heat = m.p;
    const h = C.cap; at(h, W.camP.bath.clone().add(v3(0.0, 0, -2.2)), 0.05); lean(h, lerp(0.9, 0.7, m.lift), 0.2, 0.5); const top = W.cup.g.position.clone().add(v3(0, W.cup.h, 0)); pressAt(h, 0, top.clone().add(v3(0.1, 0, 0.05)), v3(0.5, -0.3, 0.8), W.mitts[4]); pressAt(h, 1, top.clone().add(v3(-0.1, 0.22, 0.05)), v3(-0.5, -0.3, 0.8), W.mitts[5]); face(h, m.lift > 0.5 ? 'happy' : 'focused', t, 0.8);
  } else {   // ---- the studio: the mic slides in; the kits; the mic macro with the air going out
    if (i <= 11) W.sets.studio.visible = true;
    const A = W.kitA.bd, B = W.kitB.bd; A.g.updateMatrixWorld(true); B.g.updateMatrixWorld(true);
    const pA = A.g.localToWorld(v3(0.42 * A.R, A.D / 2 + 0.02, 0.4 * A.R)), pB = B.g.localToWorld(v3(0.4 * B.R, B.D / 2 + 0.02, 0.42 * B.R));
    // mic A: from in front of the port, slid through it (15.77-16.9); then on its boom inside
    const sl = ez(t, 15.9, 16.85), dirA = v3(0, 0, -1);
    W.micA.visible = W.micB.visible = i <= 11; W.micA.position.copy(pA).addScaledVector(dirA, lerp(-1.3, 0.45, sl)); W.micA.rotation.set(0, PI, 0); W.micA.updateMatrixWorld(true);
    W.micB.position.copy(pB).add(v3(0, 0, -0.45)); W.micB.rotation.set(0, PI - 0.15, 0);
    if (i === 9 && Q.get('slidehand')) { const h = C.help2; at(h, pA.clone().add(v3(1.3, 0, 1.1)).setY(0), -PI / 2 - 0.5); lean(h, 0.45, 0.45, 0.3); reach(h, 0, W.micA.localToWorld(v3(0, 0, -0.45)), v3(0.4, -0.8, 0.4)); W.mitts[6].visible = false; face(h, 'focused', t, 0.6); }
    if (i >= 10 && i <= 11) { W.boomA.visible = true; W.boomB.visible = true; } else { W.boomA.visible = false; W.boomB.visible = false; }
    if (i === 12) {   // the macro: kick drum with the chrome port ring, the mic through it; the air escapes, rings
      const d = W.dMic; d.g.visible = true; d.g.position.copy(W.camP.mic).add(v3(-0.3 * d.R, 0, -d.D / 2 - 0.02)); d.g.rotation.set(PI / 2, 0, 0); d.g.updateMatrixWorld(true);
      d.u.uHole.value.set(0.3, 0, 0.27); d.u.uRing.value = 0.27; d.u.uGlow.value = 0; d.u.uScorch.value = 0;
      W.ringM.position.set(0.3 * d.R, d.D / 2 + 0.03, 0);
      const pp = d.g.localToWorld(v3(0.3 * d.R, d.D / 2 + 0.03, 0)); W.micA.visible = true; W.micA.position.copy(pp).add(v3(0.02, 0.0, 0.15)); W.micA.rotation.set(0, PI + 0.25, 0); W.micA.scale.setScalar(1.0);
      W.sets.micm.visible = true; airFX(t, pp);
    } else W.micA.scale.setScalar(1);
  }
  W.smokeOn = true;
  // heat haze over a hot cup
  const u = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); u.uTime.value = t; if (heat) { K.setImpactTargetWorldPos(W.impact, heat.clone().add(v3(0, 0.9, 0)), cam); u.uHeatHaze.value = q0('haze', 0.22); }
  let sh = sh0; const dc = Q.get('dbgcam'); if (dc) { const a = dc.split(',').map(Number); sh = { name: 'dbg', pos: v3(a[0], a[1], a[2]), look: v3(a[3], a[4], a[5]), fov: a[6] || 45 }; }
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: 34, capT: t });
}
// the air: streaks flowing out of the port, rings pushed out on each kick (the drum sounds cleaner)
function airFX(t, pp) {
  W.air.visible = true; const st = W.air.userData; const u0 = t - T[12];
  for (let i = 0; i < st.N; i++) { const ph = (H(i) + u0 * (0.55 + 0.3 * H(i * 3))) % 1, a = H(i * 7) * PI * 2, r = 0.05 + 0.2 * H(i * 11); const p = pp.clone().add(v3(Math.cos(a) * r * (1 + ph * 1.6), Math.sin(a) * r * (1 + ph * 1.6), 0.15 + ph * 2.4)); st.m.setMatrixAt(i, new THREE.Matrix4().compose(p, new THREE.Quaternion(), v3(1, 1, 0.6 + 2.2 * ph))); st.op[i] = Math.sin(PI * ph); }
  st.m.instanceMatrix.needsUpdate = true; st.m.material.opacity = 0.8 * smooth(19.1, 19.6, t);
  st.rings.forEach((rg, k) => { const pk = ((u0 + k * 0.31) / 0.62) % 1; rg.visible = u0 > 0.25; rg.position.copy(pp).add(v3(0, 0, 0.1 + 1.4 * pk)); rg.scale.setScalar(0.3 + 1.3 * pk); rg.material.opacity = 0.45 * (1 - pk) * smooth(19.2, 19.6, t); });
}

export async function setup() {
  ctx = await initStage('ep951', { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 2000; camera.near = 0.05; camera.updateProjectionMatrix(); if (ctx.pro) ctx.pro.shutter = 0;
  Object.assign(ctx.cap.style, { fontSize: '92px', top: '1390px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '1px', fontWeight: '900', fontStyle: 'italic', color: '#ffffff' }); ctx.capFade = false;
  { const st = document.createElement('style'); st.textContent = '#cap .yellow { color: #ffd23a; } #cap .red { color: #ff4a3a; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'focused', 'surprised', 'blink']); U.skinGlow = 0.08;
  W.sets = {}; await patio(scene); await kitchen(scene); await shop(scene); await macro(scene, X.macro, 'macro'); await macro(scene, X.bottle, 'bottle'); await bath(scene); await studio(scene);
  drums(scene);
  W.camP = { patio: v3(X.patio, 3.9, 0), kitA: v3(X.kit + 1.5, 0, -1.0), kitB: v3(X.kit - 4.6, 0, -0.2), shop: v3(X.shop, 0, 0), macro: v3(X.macro, 0, 0), bottle: v3(X.bottle, 0, 0), bath: v3(X.bath, 0, 0) };
  W.c = {}; for (const [k, id] of Object.entries(AV)) W.c[k] = makeChar(id); W.c.help2 = W.c.tech;
  W.mitts = [D.mitt('#9aa0a6'), D.mitt('#f4ead8', 'floral'), D.mitt('#26272b', 'quilt'), D.mitt('#d8261c', 'silicone'), D.mitt('#c9ccd2', 'silicone'), D.mitt('#2a2a2e', 'silicone'), D.mitt('#9aa0a6')]; W.mitts.forEach((m) => scene.add(m));
  W.cup = D.cup(); W.cup2 = D.cup(0.25, 0.7); W.bot = D.bottle(); scene.add(W.cup.g, W.cup2.g, W.bot.g); W.knife = D.knife(); scene.add(W.knife);
  W.disc = add(scene, new THREE.CircleGeometry(0.36 * 1.2, 48), std('#f6f4ee', { side: 2 })); W.arrY = D.arrow('#ffd21c'); W.arrR = D.arrow('#ff2a1c'); scene.add(W.arrY, W.arrR);
  W.smoke = D.smokeField(scene, tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), 240);
  // mic booms (studio shots)
  { const A = W.kitA.bd, B = W.kitB.bd; A.g.updateMatrixWorld(true); B.g.updateMatrixWorld(true); const pA = A.g.localToWorld(v3(0.42 * A.R, A.D / 2, 0.4 * A.R)), pB = B.g.localToWorld(v3(0.4 * B.R, B.D / 2, 0.42 * B.R));
    W.boomA = D.boom(scene, pA.clone().add(v3(0.9, -0.2, 1.4)).setY(1.6), pA.clone().add(v3(0, 0, 0.05))); W.boomB = D.boom(scene, pB.clone().add(v3(0.9, 0, 1.4)).setY(1.6), pB.clone().add(v3(0, 0, 0.05)));
    W.camP.stA = A.g.getWorldPosition(v3()).setY(0); W.camP.kitBk = B.g.getWorldPosition(v3()).setY(0); W.camP.portA = pA.clone(); }
  W.camP.mic = v3(X.studio + 60, 1.27, 0);
  { const g = new THREE.Group(); scene.add(g); W.sets.micm = g; g.position.copy(W.camP.mic).setY(0); floor(g, 30, 30, '#fff', tex(256, 256, (x, w) => { x.fillStyle = '#7a3a3a'; x.fillRect(0, 0, w, w); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#c88a4a' : '#3a4a7a'; x.fillRect(0, i * 22, w, 6); } }, { repeat: [6, 6] })); wall(g, 30, 10, '#fff', 0, -6, 0, tex(64, 64, (x) => { x.fillStyle = '#e8d8c0'; x.fillRect(0, 0, 64, 64); })); W.micmL = lamp(g, 2.5, 3, 3, '#ffbe78', 8, 12); }
  { const N = 90, m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff1d8', transparent: true, opacity: 0.5, depthWrite: false }), N); m.frustumCulled = false; const rings = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: '#fff4dc', transparent: true, opacity: 0.4, depthWrite: false })); scene.add(r); return r; }); W.air = new THREE.Group(); W.air.add(m); scene.add(W.air); W.air.userData = { N, m, op: [], rings }; }
  W.rim = new THREE.DirectionalLight('#ffd9a8', q0('rim', 0.7)); W.rim.position.set(-40, 50, -80); scene.add(W.rim, W.rim.target);
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  return expose(ctx, render, 10.0, {});
}
