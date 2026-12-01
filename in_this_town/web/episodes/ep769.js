// Two standalone RelatableDZack-style skits from one director (revision 2, 2026-11-30; crash-sandbox stories/scripts):
//   ep769 UNH-010 "Your Toaster Moves In With Your Neighbour" (93 words, ~28 s): the iron, the pirate zipped into a sleeping bag,
//     the lighthouse's trombone, the cactus in the desert, the swap (you are now the neighbour), the toaster posted to a knight at
//     a castle gate, the toaster home, the neighbour in the toaster;
//   ep770 UNH-011 "There's a Cow in Your Bath" (113 words, ~34 s; web/episodes/ep770.js re-exports this file): the cow in the
//     bath, the buttered trombone under the pyramid, the pharaoh's ladder, the astronaut's pineapple on a cloud, the sneeze and
//     the swap (you are now the cow), the tall bath, the volcano, the wedding objection, the towel, the cow on your honeymoon.
// The narrator is Liam (ElevenLabs library voice, eleven-v4; tools/ep769/narr2.py). Every picture is its own small set
// (engine/toaster769.js, engine/unh770.js, Polyfork kits, Sketchfab CC-BY models in web/assets/models/sf_*), cut on the
// narration's word times. Cast: trendy R15 avatars (costumes fitted in code to their own limbs); villagers only as cameo extras
// (the dog walker, the wedding guests); a low-poly cow (Polyfork, rigged). Light: one shadow-casting key per set (the sun
// outdoors), a rim, height fog, Ponlai plates and the ponlook finish; real water (engine/unh770.js seaWater) at the ship, the
// lighthouse and the beach; grass and trees in the wind; the role-swap pops, spray, embers, glints on the vfxkit.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, DUSK } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { part } from '../engine/hedge768.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = Q.get('ep') || 'ep769', isB = EPID === 'ep770', isA = !isB;
const qn = (k, d) => +(Q.get(k) ?? d);   // tuning knobs for test stills
const CLAR = qn('clar', 0.12);
const CAPD = qn('capd', 0.18), CAPS = qn('caps', 1.12);   // the lead's shower cap: depth below the head top (m), scale
const QS = 0.93;
const AV = { soft: 'farm_trend_soft_boy', street: 'farm_trend_street_boy', emo: 'farm_trend_emo_boy', tech: 'farm_trend_tech_boy', egirl: 'farm_trend_egirl', oldmoney: 'farm_trend_oldmoney_girl', rich: 'farm_trend_rich_boy' };

// ---- light: the sun is the key outdoors; interiors have ceilings, a shadowed spot key and a low hemisphere (no flat fill)
const DAYE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#cfe6ff', hemiGround: '#6c8a4e' }),
  sunDir: v3(0.5, 0.78, 0.55), sunI: 3.0, sunDisc: 0, hemiI: 0.7, amb: 0.08, envI: 0.4, exposure: 1.0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.05,
  clarity: CLAR, bounce: 0.4, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const SANDE = { ...DAYE, ...P({ hemiSky: '#d8e8ff', hemiGround: '#c9a66a', sunColor: '#fff2d6' }), sunDir: v3(-0.45, 0.8, 0.5), sunI: 3.0, hemiI: 0.65, bounce: 0.5 };
const SEAE = { ...DAYE, ...P({ hemiSky: '#ffe2c4', hemiGround: '#4d6f86', sunColor: '#ffe0b8' }), sunDir: v3(-0.6, 0.55, 0.45), sunI: 2.9, hemiI: 0.7 };
const BEACHE = { ...DAYE, ...P({ hemiSky: '#d6ecff', hemiGround: '#e2c99a', sunColor: '#fff1d8' }), sunDir: v3(0.45, 0.7, 0.55), sunI: 3.0, hemiI: 0.7, bounce: 0.55 };
const INE = { ...DAYE, ...P({ hemiSky: '#ffe9d0', hemiGround: '#5a4030' }), hemiI: qn('inh', 0.4), amb: qn('ina', 0.05), sunI: 0.8, sunDir: v3(0.3, 0.7, 0.8), envI: 0.28, bounce: 0.25, exposure: qn('inx', 0.5) };
const TEALE = { ...DAYE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74' }), hemiI: 0.6, amb: 0.1, sunI: 2.4, sunDir: v3(0.55, 0.85, 0.75), saturation: 1.08 };
const CLOUDE = { ...DAYE, ...P({ hemiSky: '#dbe9ff', hemiGround: '#dfe6f0', sunColor: '#fff6e8' }), sunDir: v3(0.6, 0.7, 0.4), sunI: 2.8, hemiI: 0.75, bounce: 0.55 };
const DUSKE = { ...DUSK, ...P({ top: '#3a3f7a', horizon: '#ffa070', haze: '#c98f86', sunColor: '#ff9e6a', hemiSky: '#8a86b8', hemiGround: '#5a2a20' }),
  sunDir: v3(-0.7, 0.25, 0.6), sunI: 2.2, sunDisc: 0, hemiI: 0.7, amb: 0.1, envI: 0.35, exposure: qn('dux', 1.7), bloom: 0.03, vig: 0, saturation: 1.12, contrast: 1.05,
  clarity: CLAR, bounce: 0.25, fogNear: 600, fogFar: 4000, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENVS = { street: DAYE, desert: SANDE, wedding: DAYE, castle: DAYE, ship: SEAE, lighthouse: SEAE, cloud: CLOUDE, volcano: DUSKE, teal: TEALE, beach: BEACHE };
// the exposure meter's key per set (ponlook): interiors and white sets lower, so white tiles and walls keep detail
const KEYS = { living: qn('kliv', 0.1), bath: qn('kbath', 0.1), kitchen: qn('kkit', 0.1), cloud: 0.19, teal: 0.2, beach: 0.21, desert: 0.2 };
const RIM = { day: ['#d8e8ff', 1.5], dusk: ['#ffb27a', 1.2], in: ['#cfe0ff', 0.9] };

// ---- the sets: each its own place in the world (metres); only the shot's set is shown
const ORG = { street: [0, 0], living: [300, 0], teal: [600, 0], bath: [900, 0], kitchen: [1200, 0], ship: [0, 700], lighthouse: [400, 700],
  desert: [0, -700], cloud: [700, 700], volcano: [0, -1800], wedding: [1100, 700], castle: [1500, 700], beach: [1900, 700] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);

// ---- helpers (ep768's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], sc = c.root.scale.x, a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02 * sc, a + b - 0.004 * sc);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
const handOf = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
const headP = (c, y = 0.6, z = 0.2) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, y, z)); };
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  const all = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, h: all.max.y, head: hb, neckY: c.neck.getWorldPosition(v3()).y };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
const pulse = (t, a, d) => (t > a && t < a + d ? Math.sin(Math.PI * (t - a) / d) : 0);
function walkPose(c, ph, a = 1) {
  c.legs[0].rotation.x = 0.5 * a * Math.sin(ph); c.legs[1].rotation.x = -0.5 * a * Math.sin(ph);
  c.knee[0].rotation.x = 0.55 * a * Math.max(0, Math.sin(ph - 1.3)); c.knee[1].rotation.x = 0.55 * a * Math.max(0, -Math.sin(ph - 1.3));
  c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set((i ? 1 : -1) * 0.42 * a * Math.sin(ph), 0, (i ? -1 : 1) * 0.06 * W.sx); });
  c.elbow.forEach((e) => e.rotation.set(-0.25 * a - 0.1, 0, 0));
  c.hips.position.y = c.hipY + 0.05 * a * Math.abs(Math.cos(ph));
}
function stand(c, p, yaw = 0) { c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; armsDown(c); c.root.updateMatrixWorld(true); }
function sit(c, p, yaw, seatY) { stand(c, p, yaw); const m = W.m.get(c); c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.knee.forEach((k) => { k.rotation.x = Math.PI / 2; }); c.root.position.y = seatY + m.legT - m.hip + 0.44; c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function palmsUp(c, k = 1) { for (const s of [0, 1]) { const sd = (s === W.leftSide ? 1 : -1); reach(c, s, L2W(c, sd * 0.42, 0.98, 0.32), v3(sd * 0.3, -1, -0.4), k); } }
function vPlace(v, p, yaw) { setParent(v.root, W.scene); v.root.position.copy(p); v.root.rotation.set(0, yaw, 0); v.root.visible = true; }
const bonePos = (v, name) => { const b = v.bones[name]; v.root.updateMatrixWorld(true); return b ? b.getWorldPosition(v3()) : v.root.getWorldPosition(v3()).add(v3(0, v.height * 0.5, 0)); };
function clipBelow(obj, y) {
  obj.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (y === null) { if (m.clippingPlanes && m.clippingPlanes.length) { m.clippingPlanes = []; m.needsUpdate = true; } } else { if (!m.clippingPlanes || m.clippingPlanes.length !== 1 || m.clippingPlanes[0].constant !== -y) { m.clippingPlanes = [new THREE.Plane(v3(0, 1, 0), -y)]; m.clipShadows = true; m.needsUpdate = true; } } } });
}
function ownMats(c) { c.root.traverse((o) => { if (o.isMesh && !o.userData.noAO && o.material && !Array.isArray(o.material) && o !== c.faceSheet) o.material = o.material.clone(); }); }
async function repaint(c, fn, re = /t_(UpperTorso|LowerTorso|Torso|Left|Right)\w*\.jpg/) {
  const done = new Map(); let n = 0;
  const paint = async (tex) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    if (!re.test(src) || /Hand|Head/.test(src)) return null;
    if (done.has(src)) return done.get(src);
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
    const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2], skin = r > 150 && r - b > 35 && r - gg > 12 && gg - b > 8;
      if (!skin) { const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), col = fn(px, py, r, gg, b); a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; }
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; c.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; n++; } }
  return n;
}
const PJ = (x, y, r, g, b) => { const u = ((x % 24) + 24) % 24, l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.82 + 0.18 * l; const c = u < 3 ? [248, 250, 255] : u === 11 ? [40, 62, 120] : [150, 192, 236]; return c.map((v) => Math.round(v * k)); };
function hairOf(c) { const L0 = []; c.head.traverse((o) => { if (o.isMesh && o !== c.faceSheet && !(c.headParts || []).includes(o)) { const b = new THREE.Box3().setFromObject(o); L0.push({ o, b }); } }); return L0; }
const headCentre = (c) => { const m = W.m.get(c); c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, ((m.head.min.y + m.head.max.y) / 2 - m.neckY) / QS, 0)); };

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; });
  if (isA) Object.assign(T, { most1: inLine(0, 'most'), lasagne: inLine(0, 'lasagne'), and2: inLine(2, 'and'), whistle: inLine(2, 'whistle'), until1: inLine(2, 'until'), trombone1: inLine(2, 'trombone'),
    cactus1: inLine(3, 'cactus'), standing: inLine(3, 'standing'), claps: inLine(4, 'claps'), you4: inLine(4, 'you'), post: inLine(5, 'post'), knight: inLine(5, 'knight'), back: inLine(6, 'back'), lives: inLine(7, 'lives') });
  else Object.assign(T, { most1: inLine(0, 'most'), ask: inLine(0, 'ask'), butter: inLine(2, 'butter'), and2: inLine(2, 'and'), until2: inLine(2, 'until'), pharaoh: inLine(2, 'pharaoh'), ladder: inLine(2, 'ladder'),
    climb: T.l3, and3: inLine(3, 'and'), swap: inLine(3, 'swap'), pineapple1: inLine(3, 'pineapple'), sneezes: inLine(4, 'sneezes'), you4: inLine(4, 'you'), out: inLine(5, 'out'),
    volcano: inLine(6, 'volcano'), to6: inLine(6, 'to'), wedding: inLine(6, 'wedding'), and6: inLine(6, 'and'), object: inLine(6, 'object'), snorkel: inLine(6, 'snorkel'),
    towel: inLine(7, 'towel'), dry: inLine(8, 'dry'), and8b: inLine(8, 'and', 2), cow8: inLine(8, 'cow'), honeymoon: inLine(8, 'honeymoon') });
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const st = C('street'), lv = C('living'), tl = C('teal'), lh = C('lighthouse'), de = C('desert'), ba = C('bath'), ki = C('kitchen'), cl = C('cloud'), we = C('wedding'), ca = C('castle'), be = C('beach');
  if (isA) {
    add('f0', () => 0, 'street', (u) => ({ pos: st(2.9 - 0.1 * u, 1.5, 2.4 - 0.3 * u), look: st(-1.0, 0.8, -3.4), fov: 48 }), poseF0);
    add('iron', () => T.most1 - 0.06, 'living', (u) => ({ pos: lv(0.45 - 0.1 * u, 1.05, 1.55 - 0.12 * u), look: lv(0.02, 0.9, -0.2), fov: 54 }), poseIron);
    add('mistake1', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0, 1.3, 3.4 - 0.15 * u), look: tl(0, 1.12, 0), fov: 46 }), poseMistake1);
    add('ship', () => T.l2 - 0.04, 'ship', (u) => { const d = W.deckP; return { pos: d(-1.05 + 0.1 * u, 1.35, 1.75 - 0.15 * u), look: d(0.0, 0.85, -0.4), fov: 56 }; }, poseShip);
    add('lighthouse', () => T.and2 - 0.04, 'lighthouse', (u) => ({ pos: lh(5.6 - 0.2 * u, 1.3, 8.6 - 0.2 * u), look: lh(0.5, 4.5 + 0.3 * u, -0.5), fov: 62 }), poseLighthouse);
    add('trombone', () => T.until1 - 0.04, 'lighthouse', (u) => { const tp = W.lhTrom.position.clone(); const pos = tp.clone().add(M(2.3, -1.1, 3.2)); pos.y = Math.max(pos.y, L('lighthouse', 0, 0.7, 0).y); return { pos, look: tp.add(M(-0.3, -0.35, 0)), fov: 52 }; }, poseLighthouse);
    add('cactus', () => T.l3 - 0.04, 'desert', (u) => ({ pos: de(2.4 - 0.1 * u, 1.3, 3.6 - 0.2 * u), look: de(-0.6, 1.8, -0.2), fov: 52 }), poseDesert);
    add('canoe', () => T.standing - 0.06, 'desert', (u) => ({ pos: de(5.2 + 0.4 * u, 2.2, 8.6 + 0.4 * u), look: de(0.3, 1.2, 0.0), fov: 50 }), poseDesert);
    add('claps', () => T.l4 - 0.04, 'desert', (u) => ({ pos: de(-1.3, 1.9, 2.2 - 0.2 * u), look: de(0.0, 2.1, -1.6), fov: 52 }), poseDesert);
    add('swap1', () => T.you4 - 0.05, 'street', (u) => ({ pos: st(0.2, 1.35, 1.6 - 0.2 * u), look: st(-0.2, 1.0, -3.0), fov: 56 }), poseSwap1);
    add('castle', () => T.l5 - 0.04, 'castle', (u) => ({ pos: ca(1.2 - 0.2 * u, 1.5, 4.0 - 0.8 * u), look: ca(0.2, 2.4, -5.2), fov: 60 }), poseCastle);
    add('knight', () => T.post - 0.06, 'castle', (u) => ({ pos: ca(2.45 - 0.1 * u, 1.45, -1.85 - 0.05 * u), look: ca(0.3, 1.15, -3.95), fov: 56 }), poseKnight);
    add('home', () => T.l6 - 0.04, 'street', (u) => ({ pos: st(10.2 - 0.1 * u, 1.3, -0.3 - 0.2 * u), look: st(8.3, 0.8, -3.6), fov: 52 }), poseHome);
    add('popup', () => T.l7 - 0.04, 'kitchen', (u) => { const p = W.popT.position.clone(); return { pos: p.clone().add(M(0.18, 0.45, 1.2 - 0.08 * u)), look: p.clone().add(M(0, 0.2, 0)), fov: 44 }; }, posePopup);
  } else {
    add('bath', () => 0, 'bath', (u) => ({ pos: ba(0.55 - 0.25 * u, 1.45, 2.2 - 0.55 * easeInOut(u)), look: ba(0.0, 0.92, -1.15), fov: 50 }), poseBath);
    add('mic', () => T.most1 - 0.06, 'bath', (u) => ({ pos: ba(0.0 + 0.15 * u, 1.45, 2.7), look: ba(0.75, 1.1, -0.9), fov: 50 }), poseBath);
    add('mistake2', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0.1, 1.3, 3.5 - 0.15 * u), look: tl(0.1, 1.12, 0), fov: 46 }), poseMistake2);
    add('butter', () => T.l2 - 0.04, 'kitchen', (u) => ({ pos: ki(0.9 - 0.2 * u, 1.7, 2.4), look: ki(0.0, 1.05, -0.3), fov: 46 }), poseButter);
    add('pyramid', () => T.and2 - 0.04, 'desert', (u) => { const s = W.pySlot; return { pos: s.clone().add(M(3.6 - 0.2 * u, 1.35, 5.0)), look: s.clone().add(M(0.7, 0.9, 0.2)), fov: 58 }; }, posePyramid);
    add('pharaoh', () => T.until2 - 0.04, 'desert', (u) => { const d = W.pyDoor; return { pos: d.clone().add(M(-1.6 + 0.2 * u, 1.45, 4.0)), look: d.clone().add(M(-0.5, 1.05, 0.8)), fov: 52 }; }, posePharaoh);
    add('ladder', () => T.l3 - 0.04, 'desert', (u) => ({ pos: de(22.6, 0.6, -6.2), look: de(20.0, 2.6 + 1.2 * u, -10.0), fov: 58 }), poseLadder);
    add('cloud', () => T.and3 - 0.04, 'cloud', (u) => ({ pos: cl(0.2 - 0.1 * u, 1.45, 4.0 - 0.2 * u), look: cl(0.05, 1.0, 0.0), fov: 58 }), poseCloud);
    add('sneeze', () => T.l4 - 0.04, 'cloud', (u) => { const h = W.astroHead(); return { pos: h.clone().add(M(-1.15 + 0.05 * u, -0.1, 1.75 - 0.1 * u)), look: h.clone().add(M(0, -0.42, 0)), fov: 52 }; }, poseCloud);
    add('swap2', () => T.you4 - 0.05, 'bath', (u) => ({ pos: ba(0.75 - 0.1 * u, 1.55, 2.2), look: ba(0.2, 0.95, -1.0), fov: 54 }), poseSwap2);
    add('tallbath', () => T.l5 - 0.04, 'bath', (u) => { const e = W.tallEye; return { pos: L('bath', -1.22 + 0.12 * u, e, -1.2), look: L('bath', 4.0, e, -1.2), fov: qn('tfov', 76) }; }, poseTallBath);
    add('volcano', () => T.l6 - 0.04, 'volcano', (u, t) => { const p = W.rideP(t); return { pos: p.clone().add(M(2.0, 1.1, 3.4)), look: p.clone().add(M(0, 0.75, -0.3)), fov: 52 }; }, poseVolcano);
    add('wedding', () => T.to6 - 0.04, 'wedding', (u) => ({ pos: we(0.0, 2.4, -6.2 + 0.3 * u), look: we(0.0, 0.7, 2.0), fov: 50 }), poseWedding);
    add('object', () => T.and6 - 0.04, 'wedding', (u) => ({ pos: we(-0.05, 1.75, -5.7 + 0.2 * u), look: we(0.0, 1.05, -2.55), fov: 52 }), poseWedding);
    add('bride', () => T.l7 - 0.04, 'wedding', (u) => ({ pos: we(-3.7 + 0.2 * u, 1.5, W.stopZ - 0.1), look: we(0.0, 0.95, W.stopZ - 0.4), fov: 54 }), poseWedding);
    add('dry', () => T.l8 - 0.04, 'wedding', (u) => ({ pos: we(0.35 - 0.1 * u, 1.4, -5.6 + 0.25 * u), look: we(0.05, 0.98, W.stopZ), fov: 52 }), poseDry);
    add('beach', () => T.and8b - 0.04, 'beach', (u) => ({ pos: be(0.35 - 0.15 * u, 1.2, 3.5 - 0.4 * u), look: be(0.05, 0.75, -0.1), fov: 56 }), poseBeach);
  }
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses, one per picture
function toasterRoll(tst, sc, a, b, k, wheelT) {
  tst.visible = sc.visible = true;
  const p = lp3(a, b, k), dir = b.clone().sub(a).normalize(), yaw = Math.atan2(-dir.z, dir.x);
  tst.position.copy(p); tst.rotation.set(0, yaw, 0);
  tst.userData.wheels?.forEach((w) => { w.rotation.z = -wheelT * 9; });
  sc.position.copy(p).addScaledVector(dir, -0.62 * S); sc.rotation.set(0, yaw + Math.PI / 2, 0);
}
function poseF0(t, u) {
  const k = clamp(t / (T.most1 - 0.1));
  toasterRoll(W.toast, W.case1, W.pathA, W.pathB, easeInOut(k) * 0.92, t);
  W.cottN.userData.door.rotation.y = -1.25;
  stand(W.neigh, W.doorStand, 0.25);
  reach(W.neigh, W.rightSide, W.doorEdge(), v3(-0.2, -1, 0.3), 1);
  stand(W.leadP, L('street', 1.75, 0, -0.4), -2.4);
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(W.leadP, s, L2W(W.leadP, sd * 0.28, 1.12, 0.42), v3(sd * 0.4, -1, 0), 1); }
  W.leadP.neck.rotation.y = 0.15 * Math.sin(t * 1.3);
  face(W.leadP, t < 1.2 ? 'neutral' : 'skeptic', t);
  W.breads.forEach((b, i) => { b.visible = true; const h = handOf(W.leadP, i); b.position.copy(h).add(v3(0, 0.08 * S, 0)); b.rotation.set(0, W.leadP.root.rotation.y, 0); });
  const wk = clamp((t + 0.2) / 2.4); vPlace(W.walker, L('street', 0.45, 0, -3.4 + 2.0 * wk), 0); W.walker.body('walk', t); W.walker.face({ eyes: blinkEyes(t, 3) });
  W.dog.visible = true; W.dog.position.copy(L('street', 0.4, 0, -2.6 + 2.0 * wk)); W.dog.rotation.y = 0;
}
const BT = 0.91 * 0.8;   // the ironing board's top (the board at 0.8 scale, sized to the 1.5 m cast)
const LS = 1.4;          // the lasagne a size up so it reads in the vertical frame
const COWK = 0.72;       // the cow a size down (1.05 m at the shoulder) so it fits the bath and the 1.5 m cast
function poseIron(t, u) {
  const c = W.leadP; stand(c, L('living', 0.05, 0, -0.5), 0);
  W.board.visible = true; W.board.position.copy(L('living', 0.05, 0, 0.04)); W.board.rotation.set(0, 0, 0);
  const k = clamp((t - T.most1) / (T.l1 - T.most1)), sweep = Math.sin((t - T.most1) * 7.5);
  const flat = smooth(0, 0.8, k);
  W.las.visible = true; W.las.position.copy(L('living', 0.05, BT, 0.04)); W.las.scale.set(LS * (1 + 0.5 * flat), LS * (1 - 0.7 * flat), LS * (1 + 0.25 * flat)); W.las.rotation.set(0, 0, 0);
  W.iron.visible = true; W.iron.position.copy(L('living', 0.05 + 0.14 * sweep, BT + 0.062 * LS * (1 - 0.7 * flat) + 0.002, 0.04)); W.iron.rotation.set(0, 0.2 * sweep, 0);
  reach(c, W.rightSide, W.iron.localToWorld(v3(-0.02 * S, 0.17 * S, 0)), v3(0.3, -1, -0.3), 1);
  reach(c, W.leftSide, L2W(c, 0.3, BT + 0.02, 0.5), v3(0.5, -1, 0), 1);
  c.neck.rotation.x = 0.22; face(c, 'focused', t);
  W.steam.visible = true; W.steam.children.forEach((s, i) => { const a = ((t * 0.9 + hash(i)) % 1); s.position.copy(L('living', 0.05 + (hash(i + 2) - 0.5) * 0.45, BT + 0.08 + a * 0.7, 0.04 + (hash(i + 4) - 0.5) * 0.25)); s.scale.setScalar((0.12 + a * 0.3) * S); s.material.opacity = 0.4 * Math.sin(Math.PI * a); });
  W.cheese.visible = true; { const a = L('living', 0.22, BT + 0.03, 0.06), b = W.iron.localToWorld(v3(0.12 * S, 0.02 * S, 0)); W.cheese.position.copy(a).lerp(b, 0.5); W.cheese.scale.set(1, a.distanceTo(b), 1); W.cheese.lookAt(b); W.cheese.rotateX(Math.PI / 2); }
}
function poseMistake1(t, u) {
  const c = W.leadP; stand(c, L('teal', 0, 0, 0), 0); palmsUp(c, smooth(T.l1 - 0.05, T.l1 + 0.2, t));
  face(c, 'neutral', t, 0.5, { noBlink: true });
  W.board.visible = true; W.board.position.copy(L('teal', 0.9, 0, -1.7)); W.board.rotation.y = -0.3;
  const k = clamp((t - T.l1) / 1.0); W.las.visible = true; W.las.scale.set(1.5 * LS, 0.3 * LS, 1.25 * LS);
  const along = v3(Math.cos(-0.3), 0, -Math.sin(-0.3)), start = L('teal', 0.9, BT, -1.7);
  const slide = Math.min(k, 0.6) / 0.6 * 0.6, fall = Math.max(0, k - 0.6) / 0.4;
  W.las.position.copy(start).addScaledVector(along, slide * S).add(v3(0, -fall * fall * BT * S, 0)); W.las.rotation.set(0, -0.3, -0.9 * fall);
}
function poseShip(t, u) {
  const pir = W.pirate; stand(pir, W.deckP(-0.4, -0.6), 0.55); bagOn(pir, W.bag1);
  W.bag1.userData.setZip(qn('zipk', -1) >= 0 ? qn('zipk', -1) : easeInOut(clamp((t - T.l2 - 0.15) / 1.7))); W.bag1.updateMatrixWorld(true);
  const c = W.leadP; stand(c, W.deckP(0.38, -0.2), -2.03);
  const pull = W.bag1.userData.pull.getWorldPosition(v3()); reach(c, W.rightSide, pull, v3(0, -1, 0.3), 1);
  reach(c, W.leftSide, W.bag1.localToWorld(v3(0.2 * S, 1.05 * S, 0.22 * S)), v3(0.3, -1, 0.3), 1);
  c.neck.rotation.x = 0.25; face(c, 'focused', t);
  pir.neck.rotation.x = -0.05; pir.neck.rotation.y = 0.15 * Math.sin(t * 1.7);
}
// the sleeping bag on a character: arms inside, the bag round the body to the neck, the hood round the head, the hat on top
function bagOn(c, bag) {
  bag.visible = true; c.arms.forEach((a) => { a.visible = false; }); c.legs.forEach((l) => { l.visible = false; }); c.torso.children.forEach((o) => { if (o !== c.neck) o.visible = false; });
  bag.position.copy(c.root.position); bag.quaternion.copy(c.root.quaternion); bag.scale.setScalar(1);
  W.pHat.visible = true; W.patch.visible = true; W.hood.visible = true; placeHat(c);
}
function placeHat(c) {
  c.root.updateMatrixWorld(true);
  const q = c.head.getWorldQuaternion(new THREE.Quaternion());
  W.pHat.position.copy(c.head.localToWorld(v3(0, W.pirHatY, 0))); W.pHat.quaternion.copy(q);
  W.patch.position.copy(c.head.localToWorld(W.patchLocal.clone())); W.patch.quaternion.copy(q);
  W.hood.position.copy(headCentre(c)).add(v3(0, -0.02 * S, 0).applyQuaternion(q)).add(v3(0, 0, -0.03 * S).applyQuaternion(q)); W.hood.quaternion.copy(q);
  W.hood.scale.set(W.hoodR * 1.06, W.hoodR * 1.02, W.hoodR * 1.04);
}
function poseLighthouse(t, u) {
  const c = W.leadP, sh = W.shName; stand(c, L('lighthouse', 1.2, W.rockY, 3.6), Math.PI + 0.35);
  carryPirate(c, W.pirate);
  c.neck.rotation.x = -0.45; face(c, 'gasp', t, 0.4);
  const k = sh === 'trombone' ? clamp((t - T.until1) / Math.max(0.5, T.l3 - T.until1)) : 0;
  W.shut.rotation.y = -1.9 * smooth(0, 0.25, k);
  W.lhRope.visible = W.lhTrom.visible = sh === 'trombone';
  const hand = handOf(c, W.rightSide);
  if (sh === 'trombone') {
    reach(c, W.rightSide, L2W(c, -0.2, 2.15, 0.25), v3(-0.3, 0, 1), 1);
    const h2 = handOf(c, W.rightSide); W.lhHand.copy(h2);
    const top = W.lhWin.clone(), y = lerp(top.y, h2.y + 0.05 * S, easeInOut(smooth(0.15, 0.92, k)));
    W.lhTrom.position.set(lerp(top.x, h2.x, smooth(0.1, 0.4, k)), y, lerp(top.z, h2.z, smooth(0.1, 0.4, k))); W.lhTrom.rotation.set(0, 0.4, Math.PI / 2);
    { const a = W.lhWin, b = W.lhTrom.position.clone().add(v3(0, 0.08 * S, 0)), d = b.clone().sub(a), len = d.length() / S;
      W.lhRope.position.copy(a); W.lhRope.quaternion.setFromUnitVectors(v3(0, -1, 0), d.normalize()); W.lhRope.scale.set(1, Math.max(0.01, len), 1); }
    if (k > 0.9) face(c, 'smug', t);
  } else { W.lhHand.copy(hand); }
}
function carryPirate(c, pir) {
  stand(pir, v3(), 0); bagOn(pir, W.bag1); W.bag1.userData.setZip(1);
  const sd = W.leftSide === 0 ? 1 : -1;
  const grp = W.carry; grp.position.copy(L2W(c, sd * 0.5, 0.95, 0.05)); grp.rotation.set(0, c.root.rotation.y, 0); grp.updateMatrixWorld(true);
  const q = grp.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
  const base = grp.localToWorld(v3(0, 0, -0.85 * S));
  pir.root.position.copy(base); pir.root.quaternion.copy(q); W.bag1.position.copy(base); W.bag1.quaternion.copy(q);
  pir.root.updateMatrixWorld(true); placeHat(pir);
  reach(c, W.leftSide, L2W(c, sd * 0.42, 1.28, 0.25), v3(sd, 0.2, 0), 1);
}
function poseDesert(t, u) {
  const sh = W.shName, c = W.leadP;
  stand(c, W.canoeStand, Math.PI + 0.12);
  const tb = W.trom; tb.visible = true;
  const mouth = headP(c, 0.42, 0.42); tb.position.copy(mouth); tb.rotation.set(0, c.root.rotation.y + Math.PI / 2, -0.12);
  tb.updateMatrixWorld(true);
  const slide = 0.12 * Math.sin(t * 5);
  reach(c, W.leftSide, tb.localToWorld(v3(-0.3 * S, -0.05 * S, 0)), v3(0.5, -1, 0), 1);
  reach(c, W.rightSide, tb.localToWorld(v3((-0.62 - slide) * S, -0.12 * S, 0)), v3(-0.5, -1, 0), 1);
  face(c, sh === 'claps' ? 'surprised' : 'focused', t);
  const pir = W.pirate; stand(pir, W.canoeBow, Math.PI); bagOn(pir, W.bag1); W.bag1.userData.setZip(1);
  pir.root.position.y -= 0.55 * S; W.bag1.position.y -= 0.55 * S; placeHat(pir);
  clipBelow(pir.root, W.canoeFloorY); clipBelow(W.bag1, W.canoeFloorY);
  const ck = (a) => pulse(t, a, 0.32);
  W.cactus.userData.setClap(sh === 'claps' || t > T.claps - 0.1 ? Math.max(ck(T.claps - 0.05), ck(T.claps + 0.3)) * 1.0 : 0.0);
}
function poseSwap1(t, u) {
  W.cottN.userData.door.rotation.y = -1.25;
  const c = W.leadN; stand(c, W.doorStand.clone().add(M(0.35, 0, 0.45)), 0.1);
  reach(c, W.rightSide, L2W(c, -0.25, 1.3, 0.45), v3(-0.3, -1, 0.2), 1);
  W.keyring.visible = true; W.keyring.position.copy(handOf(c, W.rightSide)).add(v3(0, -0.06 * S, 0));
  face(c, 'smug', t, 0.2);
  W.toast.visible = W.case1.visible = true; W.toast.position.copy(W.doorStand.clone().add(M(-0.35, 0, 0.55))); W.toast.rotation.set(0, Math.PI / 2 - 0.3, 0);
  W.case1.position.copy(W.toast.position).add(M(0.2, 0, 0.6)); W.case1.rotation.set(0, -0.3, 0);
  const n = W.neighP; stand(n, L('street', 1.3, 0, -2.1), -0.75); n.neck.rotation.z = 0.25 * smooth(0.2, 0.8, u); n.neck.rotation.y = 0.2;
  reach(n, W.rightSide, L2W(n, -0.15, 1.75, 0.25), v3(-0.3, 0, 1), smooth(0.1, 0.6, u));
}
// the castle, wide: the lead walks up the causeway with the toaster held out in front; the knight on guard by the gate
function poseCastle(t, u) {
  knightGuard(t, 0);
  const c = W.leadN, k = clamp((t - T.l5 + 0.1) / Math.max(0.5, T.post - T.l5)), z = lerp(1.2, W.kz + 0.95, easeOut(k));
  stand(c, L('castle', 0.15, 0, z), Math.PI - 0.12);
  if (k < 0.98) walkPose(c, (t - T.l5) * 8.5, 0.8 * (1 - smooth(0.85, 1, k)));
  carryToaster(c, L2W(c, 0, 1.02, 0.42));
  face(c, 'neutral', t);
}
function carryToaster(c, p) {
  W.toastK.visible = true; W.toastK.position.copy(p); W.toastK.rotation.set(0, c.root.rotation.y + Math.PI / 2, 0); W.toastK.updateMatrixWorld(true);
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(c, s, W.toastK.localToWorld(v3(0, 0.07 * S, -sd * 0.075 * S)), v3(sd * 0.4, -1, 0.2), 1); }
}
function knightGuard(t, lift) {
  const kn = W.knight; stand(kn, L('castle', 0.55, 0, W.kz), 0.1);
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(kn, s, L2W(kn, sd * 0.33, 0.78, 0.12), v3(sd * 0.5, -1, 0.2), 1); }
  W.helmK.visible = true; placeHelm(kn); W.helmK.userData.setVisor(lift); W.helmK.userData.updateClip();
}
function placeHelm(kn) { kn.root.updateMatrixWorld(true); W.helmK.position.copy(headCentre(kn)); W.helmK.quaternion.copy(kn.head.getWorldQuaternion(new THREE.Quaternion())); W.helmK.updateMatrixWorld(true); }
function poseKnight(t, u) {
  const t0 = T.post, lift = smooth(t0 + 0.05, t0 + 0.32, t) * (1 - smooth(t0 + 1.05, t0 + 1.17, t)), post = smooth(t0 + 0.38, t0 + 0.98, t);
  knightGuard(t, lift);
  const kn = W.knight, c = W.leadN; stand(c, L('castle', 0.1, 0, W.kz + 0.85), Math.PI - 0.45);
  const H = W.helmK.userData, mouth = H.at(0, -0.08, 0.36), inside = H.at(0, -0.06, 0.02);
  const hold = L2W(c, 0, 1.12, 0.42);
  const tp = post < 0.6 ? lp3(hold, mouth, easeInOut(post / 0.6)) : lp3(mouth, inside, (post - 0.6) / 0.4);
  if (post < 0.97) carryToaster(c, tp); else { W.toastK.visible = false; armsDown(c); }
  if (post > 0.6) { for (const s of [0, 1]) reach(c, s, lp3(handOf(c, s), L2W(c, (s === W.leftSide ? 1 : -1) * 0.2, 0.85, 0.15), smooth(0.6, 1, post)), v3(0, -1, 0.3), 1); }
  face(c, post > 0.97 ? 'smug' : 'neutral', t);
  // the salute after the visor snaps shut (on "knight")
  const sal = smooth(t0 + 1.2, t0 + 1.4, t);
  if (sal > 0) reach(kn, W.rightSide, lp3(handOf(kn, W.rightSide), H.at(-0.2 * W.sx, 0.08, 0.25), sal), v3(-1, 0.2, 0.3), 1);
}
function seatCow(cow, p, yaw, o = {}) {
  const v = W.cowB; cow.visible = true; cow.position.set(0, 0, 0); cow.rotation.set(0, yaw, 0); W.cowYaw = yaw;
  for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  v.Hips.rotateX(o.pitch ?? qn('cp', -0.75));
  v.Neck.rotateX(qn('cn', 0.55) + (o.neck || 0)); v.Head.rotateX(qn('ch', 0.2) + (o.nod || 0));
  for (const s of ['Left', 'Right']) { v[s + 'FrontUpLeg'].rotateX(qn('cf', -1.0) - (o.arm || 0)); v[s + 'FrontElbow'].rotateX(qn('ce', 0.9)); v[s + 'HindUpLeg'].rotateX(o.hind ?? qn('chl', 1.2)); }
  cow.updateMatrixWorld(true);
  const hp = v.Hips.getWorldPosition(v3()); cow.position.copy(p).sub(hp); cow.updateMatrixWorld(true);
}
function poseBath(t, u) {
  const sh = W.shName;
  W.bathMode('normal');
  seatCow(W.cow, W.cowSeat, Math.PI / 2 - qn('cy', 0.3), {}); clipBelow(W.cow, W.waterY);
  W.cap.visible = true; W.placeCap(W.cap, W.cowCapAt());
  { W.foam2.visible = true; const ch = W.cowB.Chest.getWorldPosition(v3()); W.foam2.position.set(ch.x, W.waterY - 0.03 * S, ch.z); W.foam2.rotation.y = W.cowYaw; }
  W.paper.visible = true; W.paper.position.copy(W.cowPaperAt()); W.paper.rotation.set(0, W.cowYaw, 0); W.paper.rotateX(-0.15);
  W.paper.userData.page.rotation.y = sh === 'mic' ? -Math.PI * smooth(T.ask - 0.1, T.ask + 0.45, t) : 0;
  if (sh === 'mic') {
    const c = W.leadN; stand(c, L('bath', 1.3, 0, -0.5), -Math.PI / 2 - 0.35);
    const mic = W.mic; mic.visible = true;
    const tip = W.cowMouth(); const hp = lp3(L2W(c, -0.3, 1.2, 0.5), tip.clone().add(v3(0.25 * S, -0.02 * S, 0.12 * S)), 0.75);
    reach(c, W.rightSide, hp, v3(-0.3, -1, 0.2), 1); mic.position.copy(handOf(c, W.rightSide)); mic.lookAt(tip); mic.rotateX(Math.PI / 2);
    face(c, 'neutral', t);
  }
}
function poseMistake2(t, u) {
  const c = W.leadN; stand(c, L('teal', 0, 0, 0), 0); palmsUp(c, smooth(T.l1 - 0.05, T.l1 + 0.2, t));
  face(c, 'neutral', t, 0.5, { noBlink: true });
  W.mic.visible = true; const h = handOf(c, W.rightSide); W.mic.position.copy(h); W.mic.rotation.set(0, 0, 2.3);
  const k = smooth(T.l1 + 0.1, T.l1 + 0.7, t); const v = W.cowB; W.cow.visible = true;
  for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  W.cow.position.copy(L('teal', 1.9 - 0.45 * k, 0, -1.4)); W.cow.rotation.set(0, -Math.PI / 2, 0); v.Neck.rotateX(0.25); v.Neck.rotateZ(0.35 * k);
  W.cap.visible = true; W.placeCap(W.cap, W.cowCapAt());
}
function poseButter(t, u) {
  const c = W.leadN; stand(c, W.isl.clone().add(M(0, 0, -0.85)), 0);
  W.tromK.visible = true; W.tromK.position.copy(W.isl.clone().add(M(-0.05, 0.95, 0.05))); W.tromK.rotation.set(Math.PI / 2, 0, 0);
  W.butter.visible = true; W.butter.position.copy(W.isl.clone().add(M(0.55, 0.9, 0.2)));
  const k = clamp((t - T.butter + 0.1) / Math.max(0.6, T.and2 - T.butter)), x = lerp(-0.55, 0.45, k); W.butterX = x;
  W.knife.visible = true; W.knife.position.copy(W.isl.clone().add(M(x, 0.995, 0.06 + 0.02 * Math.sin(t * 20)))); W.knife.rotation.set(0, 0.3, 0.25);
  reach(c, W.rightSide, W.knife.localToWorld(v3(-0.05 * S, 0.01 * S, 0)), v3(0, -1, 0.3), 1);
  reach(c, W.leftSide, W.isl.clone().add(M(-0.4, 0.97, 0.12)), v3(0.4, -1, 0.2), 1);
  W.smear.visible = true; W.smear.scale.set(Math.max(0.01, (x + 0.55) / 1.0), 1, 1); W.smear.position.copy(W.isl.clone().add(M(-0.55, 0.985, 0.05)));
  c.neck.rotation.x = 0.4; face(c, 'focused', t);
}
function posePyramid(t, u) {
  const c = W.leadN, s = W.pySlot;
  stand(c, s.clone().add(M(1.75, 0, 0.75)), -Math.PI / 2 + 0.25);
  const k = easeInOut(clamp((t - T.and2 - 0.2) / 1.5));
  W.tromK.visible = true; W.tromK.position.copy(s.clone().add(M(0.25 - 1.0 * k + 0.9, 0.085, 0.12 - 0.1 * k))); W.tromK.rotation.set(Math.PI / 2, 0, Math.PI);
  c.torso.rotation.x = 0.55; c.legs.forEach((l) => { l.rotation.x = -0.5; }); c.knee.forEach((kk) => { kk.rotation.x = 0.9; }); c.root.position.y -= 0.22 * S;
  const end = W.tromK.localToWorld(v3(0.5 * S, 0, 0));
  reach(c, W.rightSide, end, v3(0, -1, 0.5), 1); reach(c, W.leftSide, end.clone().add(M(0, 0.06, 0.1)), v3(0, -1, 0.5), 1);
  c.neck.rotation.x = 0.2; face(c, 'focused', t);
  W.pyr.userData.door.rotation.y = 0;
}
function posePharaoh(t, u) {
  const k = smooth(T.until2 - 0.05, T.until2 + 0.35, t), d = W.pyDoor;
  W.pyr.userData.door.rotation.y = -1.6 * k;
  const ph = W.phar; stand(ph, d.clone().add(M(0, 0, 0.42)), 0); W.nemes.visible = W.shades.visible = true; W.dressPhar();
  const c = W.leadN; stand(c, d.clone().add(M(-1.45, 0, 1.65)), 2.4);
  const give = smooth(T.pharaoh - 0.1, T.ladder + 0.1, t);
  W.ladder.visible = true; const mid = lp3(d.clone().add(M(-0.25, 1.05, 0.95)), d.clone().add(M(-0.8, 1.05, 1.25)), give);
  W.ladder.position.copy(mid); W.ladder.rotation.set(0, 0.55, Math.PI / 2); W.ladder.updateMatrixWorld(true);
  const ends = [W.ladder.localToWorld(v3(0, W.ladH * 0.62 * S, 0)), W.ladder.localToWorld(v3(0, W.ladH * 0.38 * S, 0))];
  reach(ph, W.rightSide, ends[0].clone().add(M(0, -0.03, 0)), v3(0, -1, 0.3), 1); reach(ph, W.leftSide, ends[0].clone().add(M(0.05, -0.03, -0.18)), v3(0, -1, 0.3), 1);
  if (give > 0.4) { reach(c, W.rightSide, ends[1], v3(0, -1, 0.3), 1); reach(c, W.leftSide, ends[1].clone().add(M(0.1, 0, 0.12)), v3(0, -1, 0.3), 1); }
  face(c, 'neutral', t);
}
function poseLadder(t, u) {
  const base = L('desert', 20, 0, -10);
  W.ladder.visible = true; W.ladder.position.copy(base); W.ladder.rotation.set(0, 0.3, 0); W.ladder.updateMatrixWorld(true);
  const c = W.leadN, climb = (t - T.climb) * 1.2;
  const rung = W.ladRung, y0 = rung * Math.floor(climb / rung), ph = (climb % rung) / rung;
  stand(c, W.ladder.localToWorld(v3(0, 0, 0.32 * S)), 0.3 + Math.PI); c.root.position.y = (climb) * S;
  const side = (s, up) => W.ladder.localToWorld(v3((s ? 1 : -1) * 0.18 * S, up * S, 0.05 * S));
  for (const s of [0, 1]) { const hy = y0 + 1.7 + ((s ? ph : (ph + 0.5) % 1) > 0.5 ? rung : 0); reach(c, s, side(s === W.leftSide ? 1 : 0, hy), v3(0, -1, 0.4), 1); }
  c.legs.forEach((l, i) => { const q = Math.sin((climb / rung) * Math.PI + i * Math.PI); l.rotation.x = -0.45 - 0.35 * Math.max(0, q); });
  c.knee.forEach((k, i) => { const q = Math.sin((climb / rung) * Math.PI + i * Math.PI); k.rotation.x = 0.5 + 0.5 * Math.max(0, q); });
  face(c, 'neutral', t);
}
function poseCloud(t, u) {
  const sh = W.shName;
  const c = W.leadN; stand(c, L('cloud', -0.62, -0.03, 0), Math.PI / 2 - 0.25);
  const a = W.astro; stand(a, L('cloud', 0.62, -0.03, 0), -Math.PI / 2 + 0.25);
  const k = smooth(T.swap - 0.1, T.pineapple1 + 0.25, t);
  W.ladder.visible = true; W.ladder.position.copy(lp3(L('cloud', -0.95, 0.15, 0.25), L('cloud', 0.95, 0.15, 0.25), k)); W.ladder.rotation.set(0, Math.PI / 2, 0);
  W.ladder.updateMatrixWorld(true);
  const lh = W.ladder.localToWorld(v3(0, 1.1 * S, 0)), mine = k < 0.5;
  reach(mine ? c : a, mine ? W.rightSide : W.leftSide, lh.clone().add(M(mine ? 0.1 : -0.1, 0, 0)), v3(0, -1, 0.3), 1);
  W.pine.visible = true; W.pine.position.copy(lp3(L('cloud', 0.42, 0.95, 0.32), L('cloud', -0.42, 0.95, 0.32), smooth(T.pineapple1 - 0.15, T.pineapple1 + 0.3, t))); W.pine.rotation.set(0, 0, 0);
  const ph = W.pine.position.clone().add(M(0, 0.12, 0)), pk = smooth(T.pineapple1 - 0.15, T.pineapple1 + 0.3, t) > 0.5;
  reach(pk ? c : a, pk ? W.leftSide : W.rightSide, ph, v3(0, -1, 0.3), 1);
  face(c, 'neutral', t);
  // the sneeze: a breath in (head back), the burst (head and helmet jolt forward), the visor fogs from the inside, droplets
  let fog = 0, jolt = 0;
  if (sh === 'sneeze') {
    const s0 = T.sneezes - 0.25, wind = smooth(s0 - 0.5, s0, t), hit = t > s0;
    a.neck.rotation.x = hit ? 0.42 * Math.exp(-(t - s0) * 3.2) : -0.28 * wind; a.torso.rotation.x = hit ? 0.24 * Math.exp(-(t - s0) * 3.2) : -0.12 * wind;
    fog = hit ? smooth(s0, s0 + 0.3, t) : 0; jolt = hit ? Math.exp(-(t - s0) * 7) * Math.sin((t - s0) * 38) : 0;
    W.sneezeT = s0;
  }
  W.dressAstro(t, fog, jolt);
}
function poseSwap2(t, u) {
  W.bathMode('normal');
  const c = W.leadN; stand(c, W.leadBathP, 0); c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.root.position.y = W.leadBathY;
  clipBelow(c.root, W.waterY);
  W.paper.visible = true; W.paper.position.copy(L2W(c, 0, 0.82, 0.5)); W.paper.rotation.set(-0.25, 0, 0); W.paper.userData.page.rotation.y = 0;
  for (const s of [0, 1]) reach(c, s, W.paper.localToWorld(v3((s === W.leftSide ? 1 : -1) * 0.36 * S, -0.05 * S, 0)), v3((s === W.leftSide ? 1 : -1), -1, 0), 1);
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  face(c, 'neutral', t, 0.4);
  const cw = W.cow, v = W.cowB; cw.visible = true; for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  cw.position.copy(L('bath', 1.6, 0, -0.3)); cw.rotation.set(0, -Math.PI / 2 + 0.35, 0); v.Neck.rotateX(-0.15); cw.updateMatrixWorld(true);
  W.jacket.visible = true; W.jacket.position.copy(v.Chest.getWorldPosition(v3())); W.jacket.quaternion.copy(cw.quaternion);
  W.pine.visible = true; W.pine.position.copy(v.Jaw.getWorldPosition(v3()).add(M(0, -0.32, 0))); W.pine.rotation.set(0.0, 0, 0.15);
  W.cap.visible = false; clipBelow(W.cow, null);
}
// the tall bath, from inside at the lead's eye height with a level horizon: the lead small at the bottom, the walls rising to the
// rim, the cow's head and the pineapple over the far rim against the ceiling
function poseTallBath(t, u) {
  W.bathMode('tall');
  const c = W.leadN; stand(c, W.tallFloor.clone().add(M(0.85, 0, 0)), -Math.PI / 2); c.neck.rotation.x = -0.6; face(c, 'surprised', t, 0.6, { noBlink: true });
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(c, s, L2W(c, sd * 0.42, 1.38, 0.18), v3(sd, -0.5, 0), 1); }
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  const cw = W.cow, v = W.cowB; cw.visible = true; for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  cw.position.copy(L('bath', W.tallRimX + 0.55, 0, -1.2)); cw.position.y = W.tallRimY - qn('tcy', 0.62) * S; cw.rotation.set(0, -Math.PI / 2, 0);
  v.Neck.rotateX(qn('tn', 0.55)); v.Head.rotateX(qn('th', 0.35)); cw.updateMatrixWorld(true);
  const d0 = T.out - 0.1, fk = clamp((t - d0) / 0.8), mouth = v.Jaw.getWorldPosition(v3()).add(M(-0.1, -0.22, 0));
  W.pine.visible = true; W.pine.position.copy(mouth); W.pine.position.y -= 0.5 * 9.8 * Math.pow(Math.max(0, t - d0), 2) * S; W.pine.position.y = Math.max(W.pine.position.y, W.tallFloor.y + 0.02 * S); W.pine.rotation.set(fk * 2, 0, fk * 1.3);
  W.pine.position.x = lerp(mouth.x, W.tallFloor.x + 1.25 * S, fk); W.pine.position.z = lerp(mouth.z, W.tallFloor.z + 0.25 * S, fk);
  clipBelow(W.cow, null);
}
function poseVolcano(t, u) {
  const c = W.leadN, p = W.rideP(t), yaw = 0;
  W.sled.visible = true; W.sled.position.copy(p); W.sled.rotation.set(Math.PI / 2 - W.slope, yaw, 0, 'YXZ');
  stand(c, p.clone().add(M(0, 0.18, 0)), yaw); c.root.rotation.x = -W.slope * 0.4;
  c.legs.forEach((l, i) => { l.rotation.x = -1.35; l.rotation.z = (i ? -1 : 1) * 0.28 * W.sx; }); c.knee.forEach((k) => { k.rotation.x = 0.4; });
  const m = W.m.get(c); c.root.position.y = p.y + (0.38 * S) + m.legT - m.hip + 0.2;
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(c, s, L2W(c, sd * 0.55, 1.75, 0.1), v3(sd, 0, 0), 1); }
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  face(c, 'neutral', t, 0.3, { noBlink: true });
  W.lava.forEach((l) => { l.material.uniforms.uT.value = t; });
  W.lavaL.intensity = 900 * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)); W.lavaL.position.copy(p).add(M(0, 1.5, -2));
}
function poseWedding(t, u) {
  const sh = W.shName;
  const g = W.groom, b = W.bride;
  stand(g, L('wedding', 0.75, 0, -3.55), -Math.PI / 2 + 0.25); W.bowtie.visible = true; W.bowtie.position.copy(g.neck.localToWorld(v3(0, -0.12 * S, 0.33 * S / QS))); W.bowtie.quaternion.copy(g.torso.getWorldQuaternion(new THREE.Quaternion()));
  stand(b, L('wedding', -0.75, 0, -3.55), Math.PI / 2 - 0.25); W.dressBride();
  const turn = smooth(T.wedding - 0.3, T.wedding + 0.3, t);
  placeGuests(t, turn);
  const c = W.leadN; W.cap2.visible = true;
  if (t < T.and6 - 0.05) {   // the skid in along the aisle on the pineapple, seated
    const k = easeOut(clamp((t - T.to6 + 0.05) / 1.1)); const p = L('wedding', 0, 0, 4.8 - (4.8 - W.stopZ) * k);
    W.sled.visible = true; W.sled.position.copy(p); W.sled.rotation.set(Math.PI / 2, 0, 0.35 * Math.sin(k * 9) * (1 - k), 'YXZ');
    stand(c, p, Math.PI); const m = W.m.get(c); c.legs.forEach((l, i) => { l.rotation.x = -1.35; l.rotation.z = (i ? -1 : 1) * 0.28 * W.sx; }); c.knee.forEach((kk) => { kk.rotation.x = 0.4; });
    c.root.position.y = p.y + 0.38 * S + m.legT - m.hip + 0.2; armsDown(c, 0.3);
    face(c, 'neutral', t, 0.3); W.placeCap(W.cap2, W.leadCapAt());
    W.dust.visible = k < 0.98; if (W.dust.visible) W.dust.children.forEach((s, i) => { const a = (k * 3 + hash(i)) % 1; s.position.copy(p).add(M((hash(i + 1) - 0.5) * 1.2, 0.1 + a * 0.4, 0.5 + a * 0.8)); s.scale.setScalar((0.15 + 0.3 * a) * S); s.material.opacity = 0.4 * (1 - a); });
    return;
  }
  W.dust.visible = false;
  const P0 = L('wedding', 0, 0, W.stopZ);
  W.sled.visible = true; W.sled.position.copy(P0.clone().add(M(0.5, 0, 0.6))); W.sled.rotation.set(Math.PI / 2, 0.4, 0, 'YXZ');
  stand(c, P0, Math.PI);
  W.snork.visible = true; c.root.updateMatrixWorld(true); W.snork.position.copy(c.head.localToWorld(W.snorkLocal.clone())); W.snork.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion()));
  W.placeCap(W.cap2, W.leadCapAt());
  face(c, 'neutral', t);
  if (sh === 'object') {
    const up = smooth(T.object - 0.15, T.object + 0.15, t); reach(c, W.rightSide, lp3(handOf(c, W.rightSide), L2W(c, -0.3, 2.25, 0.15), up), v3(-0.3, 0, 1), 1);
    const r0 = T.object + 0.25, rk = Math.max(0, t - r0);
    reach(g, W.rightSide, L2W(g, -0.2, 1.15, 0.45), v3(0, -1, 0.3), 1);
    W.ringM.visible = true; const h = handOf(g, W.rightSide); W.ringM.position.copy(h).add(v3(0, -Math.min(0.5 * 9.8 * rk * rk, 1.05) * S, 0)); W.ringM.rotation.set(rk * 9, rk * 6, 0);
    g.neck.rotation.y = 0.5 * smooth(T.object, T.object + 0.3, t);
  } else W.ringM.visible = false;
  if (sh === 'bride') {
    // she comes down the aisle, unbothered, and hands him a folded towel
    const k = easeInOut(clamp((t - T.l7 + 0.1) / 1.1));
    stand(b, lp3(L('wedding', -0.75, 0, -3.55), L('wedding', 0.0, 0, W.stopZ - 0.74), Math.min(1, k * 1.15)), -0.25 - (1 - k) * 0.6); W.dressBride();
    const give = smooth(T.towel - 0.35, T.towel + 0.15, t);
    const tp = lp3(L2W(b, 0, 1.02, 0.36), L2W(c, 0.0, 0.98, 0.36), give);
    W.towelF.visible = true; W.towelF.position.copy(tp); W.towelF.rotation.set(0, b.root.rotation.y, 0); W.towelF.updateMatrixWorld(true);
    const ends = [W.towelF.localToWorld(v3(0.17 * S, 0.05 * S, 0)), W.towelF.localToWorld(v3(-0.17 * S, 0.05 * S, 0))];
    if (give < 0.9) { reach(b, W.leftSide, ends[0], v3(0.3, -1, 0.3), 1); reach(b, W.rightSide, ends[1], v3(-0.3, -1, 0.3), 1); }
    if (give > 0.6) { reach(c, W.leftSide, ends[1], v3(0.3, -1, 0.3), 1); reach(c, W.rightSide, ends[0], v3(-0.3, -1, 0.3), 1); }
    face(b, 'neutral', t, 0.8); face(c, give > 0.8 ? 'skeptic' : 'neutral', t);
  }
}
function placeGuests(t, turn) {
  W.guests.forEach((v, i) => { const p = W.guestP[i]; vPlace(v, p.p, lerp(Math.PI, p.yawBack, turn)); v.body('idle', t + i); v.face({ eyes: turn > 0.5 ? 'wide' : blinkEyes(t, i + 2) }); W.hats[i].visible = true; W.hats[i].position.copy(bonePos(v, 'Head').add(v3(0, W.hatY[i], 0))); W.hats[i].rotation.set(0, v.root.rotation.y, 0); });
}
// dry: the lead in the aisle wrapped in the towel, the snorkel off, a sparkle; the couple either side, the guests looking
function poseDry(t, u) {
  const g = W.groom, b = W.bride;
  stand(g, L('wedding', 0.95, 0, W.stopZ - 0.55), -Math.PI / 2 - 0.35); W.bowtie.visible = true; W.bowtie.position.copy(g.neck.localToWorld(v3(0, -0.12 * S, 0.33 * S / QS))); W.bowtie.quaternion.copy(g.torso.getWorldQuaternion(new THREE.Quaternion()));
  stand(b, L('wedding', -0.85, 0, W.stopZ - 0.6), Math.PI / 2 + 0.3); W.dressBride(); face(b, 'neutral', t, 0.8);
  placeGuests(t, 1);
  const c = W.leadN; stand(c, L('wedding', 0, 0, W.stopZ), Math.PI); c.arms.forEach((a) => { a.visible = false; });
  W.towelW.visible = true; W.towelW.position.copy(c.root.position); W.towelW.rotation.set(0, c.root.rotation.y, 0);
  c.neck.rotation.x = -0.08; c.neck.rotation.y = 0.12 * Math.sin(t * 1.4);
  face(c, t > T.dry ? 'smug' : 'neutral', t, 0.5);
  W.sled.visible = true; W.sled.position.copy(L('wedding', 0.5, 0, W.stopZ + 0.6)); W.sled.rotation.set(Math.PI / 2, 0.4, 0, 'YXZ');
}
// the cow on your honeymoon: reclined on a sun lounger at a turquoise beach, shower cap on, sunglasses, two drinks, the ring;
// it lowers its sunglasses on the last beat
function poseBeach(t, u) {
  const cw = W.cow, v = W.cowB; seatCow(cw, W.loungeSeat, 0, { pitch: qn('bp', -1.05), hind: qn('bh', 1.35), neck: qn('bn', -0.25), nod: qn('bd', 0.05) });
  const low = smooth(T.end - 1.15, T.end - 0.45, t);
  // the near front leg up to the glasses, the other on its belly
  v.LeftFrontUpLeg.rotateX(qn('bl1', -1.1) * low); v.LeftFrontElbow.rotateX(qn('bl2', 0.9) * low); cw.updateMatrixWorld(true);
  W.cap.visible = true; W.placeCap(W.cap, W.cowCapAt());
  W.cowShades.visible = true; const hb = v.Head; hb.updateMatrixWorld(true);
  W.cowShades.position.copy(hb.localToWorld(W.eyeLocal.clone().add(v3(0, -0.13 * low, 0.03 * low))));
  W.cowShades.quaternion.copy(hb.getWorldQuaternion(new THREE.Quaternion())).multiply(W.eyeQ); W.cowShades.rotateX(0.5 * low);
  face(W.leadN, 'neutral', t);
}
function poseHome(t, u) {
  const k = clamp((t - T.l6) / (T.l7 - T.l6));
  toasterRoll(W.toast, W.case1, W.homePathA, W.homePathB, easeInOut(k) * 0.92, t);
  W.cottL.userData.door.rotation.y = -1.25;
  const c = W.leadN; stand(c, W.homeDoorStand, 0.25);
  reach(c, W.rightSide, W.homeDoorEdge(), v3(-0.2, -1, 0.3), 1);
  face(c, t > T.back ? 'smug' : 'neutral', t);
}
function posePopup(t, u) {
  W.popT.visible = true; W.case2.visible = true;
  const n = W.neigh, s0 = T.l7 + 0.75, k = easeOut(clamp((t - s0) / 0.22));
  stand(n, v3(), 0); n.root.scale.setScalar(W.popScale);
  n.torso.children.forEach((o) => { if (o !== n.neck) o.visible = false; }); n.arms.forEach((a) => { a.visible = false; }); n.legs.forEach((l) => { l.visible = false; });
  const slot = W.popT.userData.slotTop(0), hh = W.popHead;
  n.root.position.copy(slot).add(v3(0, -hh * 1.25 + (k * hh * 1.05), 0)).sub(v3(0, W.neckLocalY * W.popScale, 0));
  n.root.rotation.y = W.popT.rotation.y;
  const nod = pulse(t, s0 + 0.45, 0.45); n.neck.rotation.x = 0.35 * nod;
  W.popT.userData.lever.position.y = (k > 0.05 ? 0.72 : 0.3) * T7.TOAST.H;
  clipBelow(n.root, slot.y - 0.005 * S);
  W.popAt = s0;
}

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const env = ENVS[W.set] || INE;
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: KEYS[W.set] ?? 0.22 });
  X.WIND.value = t;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) { c.root.visible = false; c.arms.forEach((a) => { a.visible = true; }); c.legs.forEach((l) => { l.visible = true; }); c.torso.children.forEach((o) => { o.visible = true; }); }
  for (const c of W.castClip) clipBelow(c, null);
  if (W.cow) clipBelow(W.cow, null);
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  if (W.astro) W.astro.head.visible = false;
  if (W.bathMode) W.bathMode('normal');
  if (W.set === 'living') W.keyLv.intensity = qn('kl', 700);
  if (W.set === 'bath') W.keyBa.intensity = qn('kb', 450);
  if (W.set === 'kitchen') W.keyKi.intensity = qn('kk', 700);
  W.popAt = null;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  { const lq = Q.get('lineup'); if (lq) {   // clothing check: every avatar in a row on the teal set (lineup=<yaw deg>[,seated])
      const [deg, seated] = lq.split(','); for (const v of W.villagers) v.root.visible = false; for (const o of W.props) o.visible = false; if (W.cow) W.cow.visible = false;
      for (const s2 of Object.values(W.sets)) s2.visible = false; W.sets.teal.visible = true; applyEnv(ctx, TEALE); ctx.sky.mesh.visible = false; W.waters.forEach((w) => { w.visible = false; });
      W.cast.forEach((c, i) => { const x = (i - (W.cast.length - 1) / 2) * 0.8; if (seated) sit(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg), 0.45 * S); else stand(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg)); });
      if (Q.get('lineupDress')) { if (isB) { W.dressAstro(t, 0, 0); W.dressPhar(); W.dressBride(); } else { knightGuard(t, 0); W.knight.root.position.copy(L('teal', (W.cast.indexOf(W.knight) - (W.cast.length - 1) / 2) * 0.8, 0, 0)); W.knight.root.rotation.y = THREE.MathUtils.degToRad(+deg); placeHelm(W.knight); W.helmK.userData.updateClip(); } }
      W.scene.updateMatrixWorld(true); frame(ctx, t, { name: 'lineup', pos: L('teal', 0, 0.95, 7.2), look: L('teal', 0, 0.75, 0), fov: 46 }, { steady: true, captionsOff: 0 }); return 'lineup'; } }
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // the ship rides the swell: everything posed on it (and the camera on its deck) moves with it
  if (W.set === 'ship') {
    const Mb = W.shipBob(t);
    W.shipRig.position.copy(W.shipRest.p); W.shipRig.quaternion.copy(W.shipRest.q); W.shipRig.scale.setScalar(1); W.shipRig.updateMatrix(); W.shipRig.applyMatrix4(Mb);
    for (const o of [...W.cast.map((c) => c.root), ...W.props, ...W.villagers.map((v) => v.root)]) if (o.visible && o.parent === W.scene) o.applyMatrix4(Mb);
    sh = { ...sh, pos: sh.pos.clone().applyMatrix4(Mb), look: sh.look.clone().applyMatrix4(Mb) };
    W.scene.updateMatrixWorld(true);
  }
  // sky: the sea ring at the water sets, dusk on the volcano, the day ring elsewhere
  const seaSky = ['ship', 'lighthouse'].includes(W.set);
  W.skyDay.visible = !seaSky && W.set !== 'volcano'; W.skySea.visible = seaSky; W.skyDusk.visible = W.set === 'volcano';
  W.skyDay.U.sea.value.set(W.set === 'cloud' ? '#e9eef6' : W.set === 'desert' ? '#e2c48c' : W.set === 'beach' ? '#2aa3b4' : '#2d649e');
  // the camera posed now (frame() does the same) so billboards and the post pass's target are right this frame
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the rim: a cool (dusk: warm) light from behind the subject, no shadow
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = W.set === 'volcano' ? RIM.dusk : ['living', 'bath', 'kitchen'].includes(W.set) ? RIM.in : RIM.day;
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  for (const wv of W.waters) { wv.visible = wv.userData.set === W.set; if (wv.visible) wv.update(t, env.sunDir); }
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('nan')) { const bad = []; W.scene.traverse((o) => { if (o.visible && o.matrixWorld.elements.some((x) => !Number.isFinite(x))) bad.push(o.name || o.type); }); console.warn('NAN', t.toFixed(2), sh.pos.toArray().map((x) => x.toFixed(1)).join(','), bad.slice(0, 12).join(' ')); for (const k of (Q.get('nan') + '').split(',')) { if (k === 'water') W.waters.forEach((w) => { w.visible = false; }); if (k === 'ship' && W.shipRig) W.shipRig.visible = false; if (k === 'fx') W.impact.enabled = false; if (k === 'cow' && W.cow) W.cow.visible = false; if (k === 'foam' && W.foam) { W.foam.visible = false; W.water.visible = false; } if (k === 'sky') { W.skySea.visible = W.skyDay.visible = W.skyDusk.visible = false; } }
    const big = []; W.scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; for (let x = o; x; x = x.parent) if (!x.visible) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() / S; if (r > 25) big.push((o.name || o.type) + '<' + (o.parent?.name || o.parent?.type || '') + ':' + r.toFixed(0) + ' ' + o.material?.type + ' ' + (o.material?.color?.getHexString?.() || '') + ' ' + o.geometry.type + ' @' + o.getWorldPosition(v3()).divideScalar(S).toArray().map((x) => x.toFixed(0)).join(',')); }); console.warn('BIG', big.join(' | ')); if (W.cow) { const cm = []; W.cow.traverse((o) => { if (o.isMesh) cm.push(o.type + ':' + (Array.isArray(o.material) ? 'arr' : (o.material.clippingPlanes || []).map((p) => (p.constant / S).toFixed(2)).join('/')) + ':' + o.visible); }); console.warn('COWCLIP', cm.join(' '), renderer_lc()); } }
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, W.cast.filter((c) => c.root.visible).map((c) => c.avatar + ':' + c.root.position.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' '));
  // ---- VFX (vfxkit), each a pure function of t, set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  const chest = (c) => L2W(c, 0, 1.0, 0.1);
  if (isA) {
    const a = W.pop1;
    if (W.shName === 'claps') W.popFx.update(t, a, headP(W.leadP, 0.45, 0.1), cam, 1.4);
    if (W.shName === 'swap1') { const cc = chest(W.leadN); W.popFx.update(t, a, cc, cam, 1.7); impactAt(a, cc, 2); shock(a, cc); }
    if (W.set === 'lighthouse') W.spray.update(t, W.sprayPts);
    if (W.shName === 'trombone') W.glints.update(t, T.until1 + 0.35, T.l3 - T.until1, (i, q) => W.lhTrom.position.clone().add(M((hash(i) - 0.5) * 0.7, (hash(i + 1) - 0.3) * 0.4, (hash(i + 2) - 0.5) * 0.3)), 0.09);
    if (W.shName === 'popup' && W.popAt) { const sp = W.popT.userData.slotTop(0).add(M(0, 0.12, 0)); W.popFx2.update(t, W.popAt, sp, cam, 0.45); impactAt(W.popAt, sp, 4); shock(W.popAt, sp, 0.03, 0.35);
      W.glints.update(t, W.popAt - 0.05, 1.6, (i) => W.popT.localToWorld(v3((hash(i) - 0.5) * 0.36 * S, (0.04 + hash(i + 1) * 0.2) * S, ((hash(i + 3) > 0.5 ? 1 : -1) * 0.115) * S)), 0.06); }
  } else {
    const a = W.pop2;
    if (W.shName === 'sneeze') { W.popFx.update(t, a, W.astroHead(), cam, 0.9); shock(W.sneezeT, W.astroHead(), 0.018, 0.35); }
    if (W.shName === 'swap2') { const cc = W.leadN.root.visible ? L2W(W.leadN, 0, 0.75, 0.1) : sh.look; W.popFx.update(t, a, cc, cam, 1.7); impactAt(a, cc, 2); shock(a, cc); }
    if (W.shName === 'butter') W.glints.update(t, T.butter - 0.05, T.and2 - T.butter + 0.4, (i, q) => W.isl.clone().add(M(-0.55 + (W.butterX + 0.55) * hash(i * 1.3), 1.0, 0.03 + 0.04 * (hash(i + 2) - 0.5))), 0.07);
    if (W.shName === 'volcano') { W.embersX.update(t, W.rideP(t).add(M(0, -1, -3)), 22, 18, 9); const lv = W.rideP(t).add(M(-3.2, 0, -2)); K.setImpactTargetWorldPos(im, lv, cam); iu.uHeatHaze.value = qn('haze', 0.35); }
    if (W.shName === 'dry') W.glints.update(t, T.dry - 0.25, 1.9, (i) => W.towelW.localToWorld(v3((hash(i) - 0.5) * 0.7 * S, (0.55 + hash(i + 1) * 0.75) * S, (0.2 + 0.1 * hash(i + 2)) * S)), 0.09);
    if (W.shName === 'beach') W.glints.update(t, T.end - 0.75, 0.8, (i) => W.cowShades.localToWorld(v3((hash(i) - 0.5) * 0.18 * S, 0.01 * S, 0.02 * S)), 0.08);
  }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: ['living', 'bath', 'kitchen', 'teal'].includes(W.set) ? 25 : W.set === 'volcano' ? 90 : 45, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---- the clipping probe (clipchk=1): every visible cast vertex against the solid boxes this shot knows
function renderer_lc() { return ctx.renderer.localClippingEnabled; }
function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = (W.clipBoxes[W.shName] || []).concat(W.clipBoxes['*'] || []);
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root]), ...(W.cow ? [['cow', W.cow]] : []), ...W.villagers.map((v, i) => ['v' + i, v.root])].filter(([, r]) => vis(r));
  for (const [id, r] of cast) {
    r.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO) return; const planes = (Array.isArray(o.material) ? o.material[0] : o.material).clippingPlanes || [];
      const n = o.geometry.attributes.position.count, stp = Math.max(1, Math.floor(n / 2500));
      for (let i = 0; i < n; i += stp) { o.getVertexPosition(i, p); if (o.isSkinnedMesh) o.applyBoneTransform(i, p); p.applyMatrix4(o.matrixWorld); if (planes.some((pl) => pl.distanceToPoint(p) < 0)) continue;
        const gy = W.groundY(W.set); if (p.y < gy - 0.06) note(id + '/ground', gy - p.y, o);
        for (const b of boxes) { if (b.skip && b.skip.includes(id)) continue; const l = b.inv ? p.clone().applyMatrix4(b.inv) : p; if (l.x > b.lo.x && l.x < b.hi.x && l.y > b.lo.y && l.y < b.hi.y && l.z > b.lo.z && l.z < b.hi.z) note(id + '/' + b.name, Math.min(l.x - b.lo.x, b.hi.x - l.x, l.y - b.lo.y, b.hi.y - l.y, l.z - b.lo.z, b.hi.z - l.z), o); } } });
  }
  Object.entries(worst).forEach(([k, [d, n]]) => out.push(`${k}:${(d / S).toFixed(2)}m(${n})`));
  console.warn('CLIP', t.toFixed(2), W.shName, out.length ? out.join(' ') : 'none');
}

// ---------------------------------------------------------------- setup
export async function setup() {
  const avs = isB ? [AV.street, AV.tech, AV.egirl, AV.oldmoney, AV.rich] : [AV.street, AV.soft, AV.emo];
  ctx = await initStage(EPID, { look: 'pro', avatars: avs });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'skeptic', 'focused', 'gasp', 'smug', 'surprised', 'pain', 'scared']);
  await loadVillagers(isB ? ['bob', 'bianca', 'tangy', 'apollo'] : ['punchy']);
  await loadPF(isB ? ['cow-base', 'trombone-f9069e', 'pineapple-bb287a', 'rustic-wooden-ladder-a40b5f', 'saguaro-cactus-6b27eb', 'prickly-pear-cactus-57e065', 'lounge-drum-table-13d029', 'beach-ball-4b2a9b', 'beach-bucket-dc52dd']
    : ['wooden-canoe-1d00c5', 'trombone-f9069e', 'suitcase-6c392f', 'saguaro-cactus-6b27eb', 'old-lighthouse-48ca6c', 'large-coastal-boulder-a2cab1', 'farm-dog-723730', 'prickly-pear-cactus-57e065']);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.leadN = mk(AV.street, true);
  if (isA) { W.neigh = mk(AV.street, false); W.leadP = mk(AV.soft, true); W.neighP = mk(AV.soft, false); W.pirate = mk(AV.emo, false); W.knight = mk(AV.emo, false); }
  else { W.phar = mk(AV.tech, false); W.astro = mk(AV.egirl, false); W.bride = mk(AV.oldmoney, true); W.groom = mk(AV.rich, false); }
  U.skinGlow = 0.1;
  W.cast = isA ? [W.leadP, W.leadN, W.neigh, W.neighP, W.pirate, W.knight] : [W.leadN, W.phar, W.astro, W.bride, W.groom];
  W.castClip = W.cast.map((c) => c.root);
  if (isA) for (const c of [W.leadP, W.neighP]) { ownMats(c); const n = await repaint(c, PJ); if (n < 6) throw new Error('pyjamas: painted ' + n); }
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.leadN); W.leadN.root.position.set(0, 0, 0); W.leadN.root.updateMatrixWorld(true); W.sx = Math.sign(W.leadN.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  // costumes fitted to the avatars' own limbs: the knight's plate armour, the astronaut's suit (her head is inside the helmet)
  if (isA) { ownMats(W.knight); W.knight.sx = W.sx; X.armour(W.knight); { const hs = hairOf(W.knight).map(({ o, b }) => ({ o, v: (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z) })).sort((a, b) => a.v - b.v); hs.slice(1).forEach(({ o }) => { o.visible = false; }); } }
  if (isB) { W.astro.sx = W.sx; X.astroSuit(W.astro); hairOf(W.astro).forEach(({ o }) => { o.visible = false; });
    const m = W.m.get(W.groom); let n = 0; hairOf(W.groom).forEach(({ o, b }) => { if (b.max.y > m.head.max.y + 0.12 * S || b.max.y - b.min.y > 0.45 * S) { o.visible = false; n++; } }); console.warn('groom hat items hidden', n); }
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)} w ${((m.head.max.x - m.head.min.x) / S).toFixed(2)}`).join(' | '));
  W.props = []; W.fx = []; W.waters = []; W.roomLights = [];
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const kp = async (kit, n, params, k, x, y, z, ry = 0, s = 1) => { const o = await part(kit, n, params, { x: ORG[k][0] + x, y, z: ORG[k][1] + z, ry, s }); W.sets[k].add(o); return o; };
  const ceiling = (k, w, d, h) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), new THREE.MeshStandardMaterial({ color: '#f3efe8', roughness: 0.9 })); p.rotation.x = Math.PI / 2; p.position.copy(at(k, 0, h, 0)); p.castShadow = p.receiveShadow = true; W.sets[k].add(p); return p; };
  const spot = (k, col, p, tg) => { const l = new THREE.SpotLight(col, 0, 60, 0.85, 0.6, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; scene.add(l, l.target); W.roomLights.push(l); return l; };
  const water = (k, o, y) => { const w = X.seaWater(o); w.position.copy(at(k, 0, y, 0)); w.userData.set = k; scene.add(w); W.waters.push(w); return w; };
  W.groundY = () => 0;
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  W.popFx = fx(X.makePop()); W.glints = fx(X.makeGlints(16));
  const lead = W.leadN;

  // ---- TEAL backdrop (both)
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }
  // ---- KITCHEN (both): an island in front of a run of cabinets, a ceiling, the key over the island
  { const k = 'kitchen'; setG(k);
    const r = T7.roomShell({ w: 5, d: 4.2, h: 2.7, wall: '#cfbfa3', floor: '#8c6c4e', win: { x0: -0.7, x1: 0.7, y0: 1.2, y1: 2.15 } }); r.position.copy(at(k)); W.sets[k].add(r); ceiling(k, 5, 4.2, 2.7);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) { await kp('openplan', 'base-cabinet-run', { colorway: 'sage-fitted', bay: x === 0.5 ? 'drawers' : 'doors' }, k, x, 0, -1.8); await kp('openplan', 'worktop-run', {}, k, x, 0, -1.8); }
    for (const x of [-1.5, 1.5]) await kp('openplan', 'wall-cabinet-run', { colorway: 'sage-fitted' }, k, x, 1.5, -1.95);
    await kp('openplan', 'kitchen-island', { colorway: 'sage-fitted' }, k, 0, 0, 0);
    await kp('openplan', 'pendant-light', {}, k, 0, 2.7, 0);
    await kp('openplan', 'fridge-freezer', {}, k, 2.2, 0, -1.75);
    W.isl = at(k, 0, 0, 0);
    W.keyKi = spot(k, '#ffe2bc', [1.6, 2.6, 1.6], [0, 0.9, 0]); }

  if (isA) {
    // ---- STREET: the neighbour's cottage (door at x -1.55), the lead's (door at 7.95), a picket fence between, paths, trees, grass in the wind
    { const k = 'street'; setG(k);
      const g = T7.groundPlane('grass', '#5f9c40', 80, 60); g.position.copy(at(k, 0, 0, 0)); W.sets[k].add(g);
      W.cottN = await kp('neighborhood', 'porch-front-cottage', { colorway: 'sage-cottage', dormer: true }, k, 0, 0, -8);
      W.cottL = await kp('neighborhood', 'porch-front-cottage', { colorway: 'sand-cottage' }, k, 9.5, 0, -8);
      for (const c of [W.cottN, W.cottL]) { let d = null; c.traverse((o) => { if (o.name === 'door' && !d) d = o; }); c.userData.door = d || new THREE.Object3D(); }
      for (const z of [-2.0, 2.0]) { await kp('neighborhood', 'front-walk-path-run', {}, k, -1.55, 0, z); await kp('neighborhood', 'front-walk-path-run', {}, k, 7.95, 0, z); }
      for (const z of [-2.9, 1.1]) await kp('neighborhood', 'picket-fence-run', { piece: 'straight' }, k, 0.9, 0, z, Math.PI / 2);
      for (const x of [-6, -2, 2, 6, 10, 14]) await kp('neighborhood', 'sidewalk-slab-tile', {}, k, x, 0, 4.6);
      X.windify(await kp('neighborhood', 'ornamental-front-yard-tree', {}, k, -5.2, 0, -1.5), { amp: 0.12, freq: 0.3 });
      X.windify(await kp('neighborhood', 'ornamental-front-yard-tree', { colorway: 'nursery-lime' }, k, 13.2, 0, -1.0), { amp: 0.12, freq: 0.3 });
      for (const [x, z] of [[-3.1, -3.4], [6.3, -3.4], [3.4, -3.3], [-4.6, 1.2]]) X.windify(await kp('neighborhood', 'trimmed-foundation-shrub', {}, k, x, 0, z), { amp: 0.04, freq: 0.6 });
      await kp('neighborhood', 'two-storey-family-house', { colorway: 'harbor-blue' }, k, -11, 0, -9);
      await kp('neighborhood', 'two-storey-family-house', {}, k, 20, 0, -9);
      const grass = X.grassField({ w: 34, d: 16, n: 60000, h: 0.16, colA: '#2c5420', colB: '#7fb550', seed: 3, avoid: (x, z) => z < -5.6 || z > 3.9 || Math.abs(x + 1.55) < 0.75 || Math.abs(x - 7.95) < 0.75 || (Math.abs(x - 0.9) < 0.12 && z > -3.0 && z < 1.2) });
      grass.position.copy(at(k, 4, 0, -1)); W.sets[k].add(grass);
      W.doorStand = at(k, -0.75, 0.07, -3.95); W.doorEdge = () => { W.cottN.updateMatrixWorld(true); return W.cottN.userData.door.localToWorld(v3(1.1, 1.05, 0.06)); };
      W.pathA = at(k, -1.55, 0.08, -1.0); W.pathB = at(k, -1.55, 0.08, -3.6);
      W.homeDoorStand = at(k, 8.75, 0.07, -3.95); W.homeDoorEdge = () => { W.cottL.updateMatrixWorld(true); return W.cottL.userData.door.localToWorld(v3(1.1, 1.05, 0.06)); };
      W.homePathA = at(k, 7.95, 0.08, -0.6); W.homePathB = at(k, 7.95, 0.08, -3.6); }
    // ---- LIVING ROOM: a ceiling, the key through the room, the window
    { const k = 'living'; setG(k);
      const r = T7.roomShell({ w: 5, d: 4.4, h: 2.8, wall: '#cbb99c', floor: '#94704c', win: { x0: -1.9, x1: -0.5, y0: 0.9, y1: 2.2 } }); r.position.copy(at(k)); W.sets[k].add(r); ceiling(k, 5, 4.4, 2.8);
      await kp('openplan', 'living-sofa', { colorway: 'sage-linen' }, k, 1.2, 0, -1.6);
      await kp('openplan', 'floor-lamp', {}, k, 2.1, 0, -1.8);
      await kp('openplan', 'area-rug', { colorway: 'oat-terracotta' }, k, 0, 0, -0.2);
      await kp('openplan', 'framed-art', {}, k, 1.2, 1.5, -2.17);
      await kp('openplan', 'floor-houseplant', {}, k, -2.1, 0, -1.7);
      W.keyLv = spot(k, '#ffe2bc', [1.8, 2.6, 1.8], [0, 0.9, -0.3]); }
    W.board = prop(T7.ironingBoard()); W.board.scale.multiplyScalar(0.8);
    W.iron = prop(T7.iron()); W.iron.scale.multiplyScalar(0.85); W.las = prop(T7.lasagne()); W.steam = prop(T7.puffs(14, '#ffffff', 0.4));
    W.cheese = prop(new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 1, 6), new THREE.MeshStandardMaterial({ color: '#ffd86a', roughness: 0.5 })));

    // ---- SHIP: the Sketchfab galleon (2.6x) on the swell; the quarterdeck is the stage
    { const k = 'ship'; setG(k);
      water(k, { swell: 1.0 }, 0);
      const src = await X.loadModel('sf_pirate_ship'); src.traverse((o) => { if (o.isMesh && o.name.includes('WaterPlane')) o.visible = false; });
      const SK = 2.6; W.shipRig = new THREE.Group(); const inner = new THREE.Group(); inner.scale.setScalar(SK * S); inner.add(src); src.position.y = 0.2; W.shipRig.add(inner);
      W.shipRig.position.copy(at(k)); W.sets[k].add(W.shipRig); W.shipRest = { p: W.shipRig.position.clone(), q: W.shipRig.quaternion.clone() };
      // the quarterdeck (model: x 1.39..3.64, top y 1.65, z +-0.89)
      const DX = 2.5 * SK, DY = (1.65 + 0.2) * SK;
      W.deckP = (x, y, z) => (z === undefined ? at(k, DX + x, DY, y) : at(k, DX + x, DY + y, z));
      const ctr = at(k, 0.05 * SK, 0, 0);
      W.shipBob = (t) => { const w = X.waveAt(ctr.x, ctr.z, t, 1.0), Pd = W.deckP(0, 0);
        return new THREE.Matrix4().makeTranslation(Pd.x, Pd.y + w.h * 0.5, Pd.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan(w.dz) * 0.45, 0, Math.atan(w.dx) * 0.3))).multiply(new THREE.Matrix4().makeTranslation(-Pd.x, -Pd.y, -Pd.z)); };
      W.waters[W.waters.length - 1].setFoam([{ x: ctr.x, z: ctr.z, rx: 3.55 * SK * S, rz: 0.9 * SK * S, a: 0 }]); }

    // ---- LIGHTHOUSE on a rock in the sea; spray where the swell hits the boulders
    { const k = 'lighthouse'; setG(k);
      water(k, { swell: 1.1 }, -0.9);
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(9 * S, 11 * S, 2 * S, 18), new THREE.MeshStandardMaterial({ color: '#77736b', roughness: 0.95, flatShading: true })); rock.position.copy(at(k, 0, -1.0, 0)); rock.receiveShadow = true; W.sets[k].add(rock);
      const foam = [{ x: at(k).x, z: at(k).z, rx: 9.95 * S, rz: 9.95 * S }]; W.sprayPts = [];
      for (let i = 0; i < 7; i++) { const bx = Math.cos(i) * 9, bz = Math.sin(i) * 9 - 1; pfAt('large-coastal-boulder-a2cab1', k, bx, -0.6, bz, { ry: i, s: 1.4 }); const p = at(k, bx, -0.9, bz); if (foam.length < 6) foam.push({ x: p.x, z: p.z, rx: 2.2 * S, rz: 2.2 * S }); W.sprayPts.push(at(k, bx * 1.12, -0.7, bz * 1.12)); }
      W.waters[W.waters.length - 1].setFoam(foam);
      W.rockY = 0;
      W.lhouse = pfAt('old-lighthouse-48ca6c', k, 0, 0, -1.5); W.lhouse.updateMatrixWorld(true);
      W.shut = T7.shutter(); W.shut.position.copy(at(k, -0.45, 10.55, -1.5 + 0.86)); W.sets[k].add(W.shut);
      W.lhWin = at(k, 0.0, 10.2, -1.5 + 0.98);
      W.lhHand = W.lhWin.clone(); }
    W.lhRope = prop(T7.rope(1)); W.lhTrom = prop(pf('trombone-f9069e', {}));
    W.spray = fx(X.makeSpray(80));

    // ---- DESERT: sand, dunes, the cactus, the canoe
    { const k = 'desert'; setG(k);
      const g = T7.groundPlane('sand', '#e4c48a', 1200, 1200); g.position.copy(at(k)); W.sets[k].add(g);
      const sandM = new THREE.MeshStandardMaterial({ color: '#e0bd82', roughness: 1 });
      for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), sandM); d.scale.set((14 + hash(i) * 20) * S, (2 + hash(i + 1) * 4) * S, (10 + hash(i + 2) * 14) * S); d.position.copy(at(k, (hash(i + 3) - 0.5) * 220, -0.5, -40 - hash(i + 4) * 160)); d.receiveShadow = true; W.sets[k].add(d); }
      for (let i = 0; i < 10; i++) pfAt(i % 3 ? 'saguaro-cactus-6b27eb' : 'prickly-pear-cactus-57e065', k, (hash(i + 20) - 0.5) * 70, 0, -12 - hash(i + 21) * 50, { ry: hash(i) * 6 });
      W.cactus = T7.cactus(3.3); W.cactus.position.copy(at(k, 0, 0, -1.6)); W.sets[k].add(W.cactus);
      W.canoe = pfAt('wooden-canoe-1d00c5', k, 0.55, 0, 1.6, { ry: 0.12 }); W.canoe.traverse((o) => { if (o.name === 'paddle') o.visible = false; });
      W.canoe.updateMatrixWorld(true);
      const ry = (x, z) => { const r = new THREE.Raycaster(v3(x, 50 * S, z), v3(0, -1, 0)); const ms = []; W.canoe.traverse((o) => { if (o.isMesh && o.visible) ms.push(o); }); const h = r.intersectObjects(ms, false)[0]; return h ? h.point.y : 0; };
      const cs = at(k, 0.55, 0, 1.7); W.canoeFloorY = ry(cs.x, cs.z) + 0.01 * S; W.canoeStand = cs.clone(); W.canoeStand.y = W.canoeFloorY;
      W.canoeBow = at(k, 0.47, 0, 0.3); W.canoeBow.y = ry(W.canoeBow.x, W.canoeBow.z); }
    W.trom = prop(pf('trombone-f9069e', {}));

    // ---- CASTLE: the Sketchfab gatehouse (1.4x) on a lawn, its causeway toward +z; the knight on guard in front of the gate
    { const k = 'castle'; setG(k); const g = T7.groundPlane('grass', '#5d9a40', 200, 200); g.position.copy(at(k)); W.sets[k].add(g);
      const gate = X.fitModel(await X.loadModel('sf_castle_gate'), { centre: false, hide: ['Wall_left', 'Wall_right'] }); gate.traverse((o) => { if (o.isMesh) { const m = o.material; m.metalness = 0; m.roughness = 1; m.envMapIntensity = 0.35; if ('specularIntensity' in m) m.specularIntensity = 0.25; if ('clearcoat' in m) m.clearcoat = 0; } }); gate.userData.inner.scale.setScalar(1.4 * S); gate.position.copy(at(k, 0, 0, -6)); W.sets[k].add(gate);
      for (const [x, z, s] of [[-7, -7, 1.2], [7.5, -8, 1.0], [-9, 2, 1.1], [10, 1, 0.9]]) X.windify(await kp('neighborhood', 'ornamental-front-yard-tree', {}, k, x, 0, z, hash(x) * 6, s), { amp: 0.12, freq: 0.3 });
      for (const [x, z] of [[-3.0, -4.6], [3.2, -4.4], [-3.4, -1.0], [3.6, -0.6]]) X.windify(await kp('neighborhood', 'trimmed-foundation-shrub', {}, k, x, 0, z), { amp: 0.04, freq: 0.6 });
      const grass = X.grassField({ w: 26, d: 22, n: 55000, h: 0.18, colA: '#2a5020', colB: '#86b955', seed: 9, avoid: (x, z) => (Math.abs(x) < 1.42 && z > -7.5) || z < -7.6 });
      grass.position.copy(at(k, 0, 0, -1)); W.sets[k].add(grass);
      W.kz = -4.2; }
    W.helmK = prop(await knightHelmRig(W.m.get(W.knight)));
    W.toastK = prop(T7.toaster({ wheels: false, sticker: 'wrong' })); W.toastK.scale.setScalar(0.62);

    // ---- POPUP (the kitchen island): the toaster, the suitcase
    W.popT = prop(T7.toaster({ wheels: true, sticker: 'mine' })); W.popT.position.copy(at('kitchen', -0.1, 0.9, 0.1)); W.popT.rotation.y = 0.25;
    W.case2 = prop(pf('suitcase-6c392f', { s: 0.42 })); W.case2.position.copy(at('kitchen', 0.25, 0.9, 0.12)); W.case2.rotation.y = 0.1;
    { const n = W.neigh, m = W.m.get(n); W.popScale = 0.17; W.neckLocalY = m.neckY; W.popHead = (m.head.max.y - m.neckY) * W.popScale; }
    W.popFx2 = fx(X.makePop());

    W.toast = prop(T7.toaster({ wheels: true, sticker: 'mine' })); W.case1 = prop(pf('suitcase-6c392f', { s: 0.42 * 1.6 }));
    W.toast.scale.multiplyScalar(1.6);
    W.breads = [prop(T7.bread()), prop(T7.bread())]; W.keyring = prop(T7.keys());
    W.bag1 = prop(X.mummyBag(W.m.get(W.pirate).neckY / S - 0.03, 0.26)); W.hood = prop(W.bag1.userData.hood); W.carry = new THREE.Group(); scene.add(W.carry);
    { const m = W.m.get(W.pirate); W.hoodR = Math.max(m.head.max.x - m.head.min.x, m.head.max.z - m.head.min.z) / 2 / S * 1.12; }
    W.pHat = prop(T7.pirateHat()); W.patch = prop(T7.eyePatch());
    { const m = W.m.get(W.pirate); W.pirHatY = (m.head.max.y - m.neckY) / QS * qn('phy', 0.8); W.patchLocal = v3(0.17 * S / QS * 0.5, (m.head.min.y + m.head.max.y) / 2 / QS - m.neckY / QS + 0.05 * S, 0.32 * S); }
    const VH = W.m.get(W.leadP).h * 0.8;
    const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); return v; };
    W.walker = mv('punchy'); W.villagers = [W.walker];
    W.dog = prop(pf('farm-dog-723730', {}));
  }

  if (isB) {
    W.cowSrc = (await new GLTFLoader().loadAsync('/web/assets/polyfork/cow-base.glb')).scene;
    // ---- BATH: a tiled room (tall, with a ceiling), the Sketchfab clawfoot bath against the back wall, foam; the tall-bath version
    { const k = 'bath'; setG(k);
      const r = T7.roomShell({ w: 6.4, d: 3.8, h: 4.6, wall: '#86afbd', floor: '#aaa39a', tiles: true, floorKind: 'tile', win: { x0: 0.6, x1: 1.5, y0: 1.3, y1: 2.2 } }); r.position.copy(at(k)); W.sets[k].add(r); ceiling(k, 6.4, 3.8, 4.6);
      const lampD = new THREE.Mesh(new THREE.CircleGeometry(0.28 * S, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.35) })); lampD.rotation.x = Math.PI / 2; lampD.position.copy(at(k, 0.3, 4.59, -1.2)); W.sets[k].add(lampD);
      W.tub = X.fitModel(await X.loadModel('sf_bathtub'), { size: 1.75, axis: 'x' }); if (Q.get('tubr')) W.tub.traverse((o) => { if (o.isMesh) { o.material.roughness = 1; o.material.metalness = 0; } }); W.tub.position.copy(at(k, 0, 0, -1.2)); W.sets[k].add(W.tub);
      await kp('openplan', 'towel-rail', {}, k, -1.4, 0, -1.85);
      await kp('openplan', 'vanity-basin', { colorway: 'chalk-white' }, k, 1.6, 0, -1.6);
      W.tub.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(W.tub); W.bathBox = bb;
      { const ms = []; W.tub.traverse((o) => { if (o.isMesh) ms.push(o); }); const c0 = at(k, 0, 3, -1.2); const h = new THREE.Raycaster(c0, v3(0, -1, 0)).intersectObjects(ms, false)[0]; W.tubFloorY = h ? h.point.y : 0.3 * S; }
      W.waterY = at(k, 0, 0.6, 0).y;
      console.warn('tub', bb.min.toArray().map((x) => (x / S).toFixed(2)), bb.max.toArray().map((x) => (x / S).toFixed(2)), 'floor', (W.tubFloorY / S).toFixed(2));
      W.foam = T7.foam(1.42, 0.56, 200, 1); W.foam.position.copy(at(k, 0, 0, -1.2)); W.foam.position.y = W.waterY - 0.03 * S; W.sets[k].add(W.foam);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * S, 0.62 * S), new THREE.MeshStandardMaterial({ color: '#cfe8f0', roughness: 0.15, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.copy(at(k, 0, 0, -1.2)); water.position.y = W.waterY + 0.006 * S; W.sets[k].add(water); W.water = water;
      // the tall bath: the same bath with its walls drawn up (the feet and the floor stay put), wider and longer
      { const src = await X.loadModel('sf_bathtub'); src.updateMatrixWorld(true); const g = new THREE.Group(), KT = qn('kt', 8.0);
        src.traverse((o) => { if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld), p = geo.attributes.position;
          for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y <= 0.45 ? y : y <= 0.7 ? 0.45 + (y - 0.45) * KT : 0.45 + 0.25 * KT + (y - 0.7)); } p.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();
          const m2 = new THREE.Mesh(geo, o.material); m2.castShadow = m2.receiveShadow = true; g.add(m2); });
        const b0 = new THREE.Box3().setFromObject(g); g.position.set(-(b0.min.x + b0.max.x) / 2, -b0.min.y, -(b0.min.z + b0.max.z) / 2);
        W.tallTub = new THREE.Group(); const inner = new THREE.Group(); inner.add(g); inner.scale.set(1.8 * S, S, 1.8 * S); W.tallTub.add(inner); W.tallTub.position.copy(at(k, 0, 0, -1.2)); W.sets[k].add(W.tallTub);
        W.tallTub.updateMatrixWorld(true); const tb = new THREE.Box3().setFromObject(W.tallTub);
        W.tallRimY = tb.max.y; W.tallRimX = (tb.max.x - at(k).x) / S; console.warn('tall tub', tb.min.toArray().map((x) => (x / S).toFixed(2)), tb.max.toArray().map((x) => (x / S).toFixed(2))); }
      W.tallFloor = at(k, 0.0, 0, -1.2); W.tallFloor.y = W.tubFloorY; W.tallEye = W.tubFloorY / S + qn('teye', 1.3);
      W.keyBa = spot(k, '#fff1dc', [-1.2, 2.5, 1.4], [0, 0.8, -1.2]);
      W.keyBaT = spot(k, '#fff3e0', [0.3, 4.4, -1.0], [0.6, 0, -1.2]); W.keyBaT.angle = 0.9;
      W.bathMode = (m) => { const tall = m === 'tall'; W.tub.visible = !tall; W.tallTub.visible = tall; W.foam.visible = W.water.visible = !tall; if (W.set === 'bath') { W.keyBa.intensity = tall ? 0 : qn('kb', 450); W.keyBaT.intensity = tall ? qn('kbt', 260) : 0; } };
      W.cowSeat = at(k, -0.4, 0, -1.2); W.cowSeat.y = W.tubFloorY + 0.1 * S;
      W.leadBathP = at(k, 0.15, 0, -1.4); W.leadBathY = W.tubFloorY - 0.02 * S; }
    W.foam2 = prop(T7.foam(0.62, 0.42, 70, 1)); W.cap = prop(T7.showerCap(0.24, 0.17, 0.26)); W.cap2 = prop(T7.showerCap(0.26, 0.2, 0.27));
    W.placeCap = (cap, a) => { cap.position.copy(a.p); cap.quaternion.copy(a.q); cap.scale.setScalar(a.s || 1); };
    { const m = W.m.get(lead); W.leadCapAt = () => { const c = W.leadN; c.root.updateMatrixWorld(true); return { p: c.neck.localToWorld(v3(0, (m.head.max.y - m.neckY) / QS - CAPD * S / QS, 0)), q: c.head.getWorldQuaternion(new THREE.Quaternion()), s: CAPS }; }; }
    W.mic = prop(T7.microphone()); W.paper = prop(T7.newspaper()); W.paper.scale.multiplyScalar(0.7); W.pine = prop(pf('pineapple-bb287a', {}));
    { const g = SkeletonUtils.clone(W.cowSrc); g.scale.setScalar(S * COWK); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); W.cow = prop(g); W.cowB = {};
      g.traverse((b) => { if (b.isBone) { W.cowB[b.name] = b; b.userData.q0 = b.quaternion.clone(); } });
      W.cowCapAt = () => { W.cow.updateMatrixWorld(true); const h = W.cowB.Head, q = h.getWorldQuaternion(new THREE.Quaternion()), y = W.cow.rotation.y, f = v3(Math.sin(y), 0, Math.cos(y)); return { p: h.getWorldPosition(v3()).add(M(0, qn('capy', 0.06) * COWK, 0)).addScaledVector(f, -0.06 * S * COWK), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, y, 0)), s: 0.95, hq: q }; };
      W.cowMouth = () => { W.cow.updateMatrixWorld(true); return W.cowB.Jaw.getWorldPosition(v3()); };
      W.cowPaperAt = () => { W.cow.updateMatrixWorld(true); const y = W.cow.rotation.y; return W.cowB.Head.getWorldPosition(v3()).add(M(0, -0.45, 0)).addScaledVector(v3(Math.sin(y), 0, Math.cos(y)), 0.34 * S); };
      // the eyes in the head bone's frame (rest pose), for the sunglasses
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const eyeW = g.localToWorld(v3(0, 1.235, 0.93)); W.eyeLocal = W.cowB.Head.worldToLocal(eyeW.clone());
      W.eyeQ = W.cowB.Head.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(g.getWorldQuaternion(new THREE.Quaternion())); }
    W.jacket = prop(T7.wrap((mm) => { const red = new THREE.MeshStandardMaterial({ color: '#c8323c', roughness: 0.6 }); const sl = new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.6 });
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.75, 24, 1, true), red); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.92); b.material.side = THREE.DoubleSide; mm.add(b);
      for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 8, 30), sl); r.position.z = s * 0.37; r.scale.set(1, 0.92, 1); mm.add(r); } })); W.jacket.scale.multiplyScalar(COWK);
    W.butter = prop(T7.butter()); W.knife = prop(T7.knife());
    W.smear = prop(new THREE.Mesh(new THREE.BoxGeometry(1.0 * S, 0.004 * S, 0.05 * S).translate(0.5 * S, 0, 0), new THREE.MeshPhysicalMaterial({ color: '#ffe07a', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.8 })));

    // ---- DESERT: the pyramid, sand, dunes; the ladder further on
    { const k = 'desert'; setG(k);
      const g = T7.groundPlane('sand', '#e4c48a', 1200, 1200); g.position.copy(at(k)); W.sets[k].add(g);
      const sandM = new THREE.MeshStandardMaterial({ color: '#e0bd82', roughness: 1 });
      for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), sandM); d.scale.set((14 + hash(i) * 20) * S, (2 + hash(i + 1) * 4) * S, (10 + hash(i + 2) * 14) * S); d.position.copy(at(k, (hash(i + 3) - 0.5) * 220, -0.5, -40 - hash(i + 4) * 160)); d.receiveShadow = true; W.sets[k].add(d); }
      for (let i = 0; i < 10; i++) pfAt(i % 3 ? 'saguaro-cactus-6b27eb' : 'prickly-pear-cactus-57e065', k, (hash(i + 20) - 0.5) * 70, 0, -12 - hash(i + 21) * 50, { ry: hash(i) * 6 });
      W.pyr = T7.pyramid(34, 14, 1.25); W.pyr.position.copy(at(k, 40, 0, -40)); W.sets[k].add(W.pyr); W.pyr.updateMatrixWorld(true);
      W.pySlot = W.pyr.localToWorld(W.pyr.userData.slotP.clone().multiplyScalar(S)); W.pyDoor = W.pyr.localToWorld(W.pyr.userData.doorP.clone().multiplyScalar(S)); }
    W.tromK = prop(pf('trombone-f9069e', {}));
    W.ladder = prop(pf('rustic-wooden-ladder-a40b5f', {})); { const b = new THREE.Box3().setFromObject(W.ladder); W.ladH = (b.max.y - b.min.y) / S; W.ladRung = 0.3; }
    W.nemes = prop(T7.nemes()); W.shades = prop(T7.sunglasses());
    { const ph = W.phar, m = W.m.get(ph), hair = hairOf(ph); W.dressPhar = () => { ph.root.updateMatrixWorld(true); hair.forEach(({ o }) => { o.visible = false; }); const cy = (m.head.min.y + m.head.max.y) / 2;
        W.nemes.position.copy(ph.neck.localToWorld(v3(0, (cy - m.neckY) / QS + 0.12 * S / QS, 0))); W.nemes.quaternion.copy(ph.head.getWorldQuaternion(new THREE.Quaternion()));
        W.shades.position.copy(ph.neck.localToWorld(v3(0, (cy - m.neckY) / QS + 0.03 * S / QS, 0.2 * S / QS))); W.shades.quaternion.copy(W.nemes.quaternion); }; }

    // ---- CLOUD
    { const k = 'cloud'; setG(k); const c = T7.cloud(); c.position.copy(at(k)); W.sets[k].add(c);
      for (let i = 0; i < 8; i++) { const c2 = T7.cloud(30, 9, 6); c2.position.copy(at(k, (hash(i) - 0.5) * 120, -14 - hash(i + 1) * 20, -40 - hash(i + 2) * 80)); c2.scale.setScalar(1.5 + hash(i + 3)); W.sets[k].add(c2); } }
    W.helm = prop(await astroHelmRig(W.m.get(W.astro)));
    { const a = W.astro; W.astroHead = () => headCentre(a);
      W.dressAstro = (t, fog = 0, jolt = 0) => { W.helm.visible = true; a.root.updateMatrixWorld(true); const q = a.head.getWorldQuaternion(new THREE.Quaternion());
        W.helm.position.copy(W.astroHead()).add(v3(0, 0.02 * S + 0.012 * S * jolt, -0.01 * S * jolt).applyQuaternion(q)); W.helm.quaternion.copy(q); W.helm.rotateX(0.06 * jolt); W.helm.userData.setFog(fog, t);
        W.helm.userData.drops(t, fog > 0 ? t - W.sneezeT : -1); }; }

    // ---- VOLCANO at dusk: the run down its south side (toward +z), lava either side, embers, heat haze
    { const k = 'volcano'; setG(k); const v = T7.volcano(); v.position.copy(at(k)); W.sets[k].add(v);
      W.lava = [T7.lavaRiver(0, -3.2), T7.lavaRiver(0, 3.4), T7.lavaRiver(0.5, 0), T7.lavaRiver(-0.6, 1)]; W.lava.forEach((l) => { l.position.copy(at(k)); W.sets[k].add(l); });
      const g = T7.groundPlane('sand', '#4a3530', 1200, 1200); g.position.copy(at(k, 0, -0.05, 0)); W.sets[k].add(g);
      const V = T7.VOLC; W.slope = Math.atan(V.H * 0.85 / (V.R - V.crater) * 1.0);
      W.rideP = (t) => { const k2 = clamp((t - T.l6) / Math.max(1, T.to6 - T.l6)); const r = lerp(30, 42, k2); return at('volcano', 0, V.H * Math.pow(clamp((V.R - r) / (V.R - V.crater)), 0.85), r); };
      W.lavaL = new THREE.PointLight('#ff6a2a', 0, 18 * S, 1.6); W.sets[k].add(W.lavaL); }
    W.embersX = fx(X.makeEmbers(110));
    W.sled = prop(pf('pineapple-bb287a', { s: 2.6 }));

    // ---- WEDDING: lawn with grass in the wind, arch, runner, chairs, trees and hydrangeas, the guests (cameos)
    { const k = 'wedding'; setG(k);
      const g = T7.groundPlane('grass', '#5d9a40', 200, 200); g.position.copy(at(k)); W.sets[k].add(g);
      const a = T7.weddingArch(); a.position.copy(at(k, 0, 0, -4.1)); W.sets[k].add(a); X.windify(a, { amp: 0.012, freq: 0.8 });
      const run = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * S, 10 * S), new THREE.MeshStandardMaterial({ color: '#f2ede6', roughness: 0.9 })); run.rotation.x = -Math.PI / 2; run.position.copy(at(k, 0, 0.01, 1.0)); W.sets[k].add(run);
      for (let r = 0; r < 5; r++) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const ch = T7.weddingChair(); ch.position.copy(at(k, s * (1.05 + j * 0.6), 0, -1.9 + r * 1.1)); ch.rotation.y = Math.PI; W.sets[k].add(ch); }
      for (const [x, z] of [[-6, -8], [6, -9], [-9, 2], [9, 3], [-7, -14], [8, -15]]) X.windify(await kp('neighborhood', 'ornamental-front-yard-tree', {}, k, x, 0, z, hash(x + z) * 6), { amp: 0.13, freq: 0.3 });
      for (const x of [-3.6, -2.4, 2.4, 3.6]) X.windify(await kp('neighborhood', 'trimmed-foundation-shrub', { shape: 'hydrangea' }, k, x, 0, -4.4), { amp: 0.04, freq: 0.6 });
      const grass = X.grassField({ w: 24, d: 22, n: 60000, h: 0.14, colA: '#2b5220', colB: '#88bd58', seed: 5, avoid: (x, z) => Math.abs(x) < 0.62 && z > -4.3 && z < 6.1 });
      grass.position.copy(at(k, 0, 0, -2)); W.sets[k].add(grass); }
    W.stopZ = -2.55;
    W.guests = ['bob', 'bianca', 'tangy', 'apollo'].map((id) => makeVillager(id, { unit: W.m.get(lead).h * 0.8 }));
    W.guests.forEach((v) => { scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); });
    W.villagers = [...W.guests];
    W.guestP = [[-1.35, -0.2, -0.9], [1.35, 0.3, 0.9], [-1.95, 0.9, -0.7], [1.95, 1.4, 0.7]].map(([x, z, yb]) => ({ p: L('wedding', x, 0, z), yawBack: Math.PI + Math.PI * 0.85 * Math.sign(yb) * -1 + yb }));
    W.hats = [T7.hat('top', '#20202a'), T7.hat('fascinator', '#e84a8a'), T7.hat('sun', '#f2d36b'), T7.hat('top', '#3a4c8a')].map(prop);
    W.hatY = W.guests.map((v) => v.height * 0.32);
    W.bowtie = prop(T7.bowTie()); W.ringM = prop(T7.ring());
    W.veil = prop(T7.veil());
    { const b = W.bride, m = W.m.get(b); W.gown = prop(T7.gown(m.hip / S + 0.08, 0.24, 0.6));
      W.dressBride = () => { b.root.updateMatrixWorld(true); W.gown.visible = W.veil.visible = true; W.gown.position.copy(b.root.position); W.gown.rotation.set(0, b.root.rotation.y, 0);
        W.veil.position.copy(b.head.localToWorld(v3(0, (m.head.max.y - m.neckY) * 0.86 / QS, -0.05 * S))); W.veil.quaternion.copy(b.head.getWorldQuaternion(new THREE.Quaternion())); b.legs.forEach((l) => { l.visible = false; }); }; }
    W.snork = prop(T7.snorkelMask()); W.dust = prop(T7.puffs(16, '#f4efe2', 0.4));
    W.snorkLocal = (() => { const m = W.m.get(lead); return v3(0, ((m.head.min.y + m.head.max.y) / 2 - m.neckY) / QS + 0.02 * S, 0.3 * S); })();
    W.towelF = prop(X.towelFolded());
    { const m = W.m.get(lead); W.towelW = prop(X.towelWrap(m.hip / S * 0.62, m.neckY / S - 0.08, 0.27)); }

    // ---- BEACH: sand, a turquoise sea with a lapping shoreline, palms in the wind, the lounger, the parasol, the drinks, the ring
    { const k = 'beach'; setG(k);
      const g = T7.groundPlane('sand', '#ead2a0', 400, 400); g.position.copy(at(k)); W.sets[k].add(g);
      const w = water(k, { swell: 0.35, shore: { z: ORG.beach[1] - 5.5, dir: -1 }, deep: '#0d6f8c', mid: '#14a3b4', shal: '#4fe0d2', hor: '#d4ecf2' }, 0.03); void w;
      const palms = await X.loadModel('sf_palms');
      for (const [x, z, ry, s] of [[-6.5, -1.5, Math.PI / 2 + 0.2, 1.0], [7.0, 1.0, -Math.PI / 2 + 0.3, 0.9], [-13, -9, 0.4, 1.1]]) { const p = X.fitModel(palms.clone(true), { size: 7 * s }); p.position.copy(at(k, x, 0, z)); p.rotation.y = ry; W.sets[k].add(p); X.windify(p, { amp: 0.32, freq: 0.12, base: 0, h: 7 * s * S }); }
      const lo = X.fitModel(await X.loadModel('sf_lounger'), { size: 2.1, axis: 'x' }); lo.position.copy(at(k, 0, 0, 0)); lo.rotation.y = -Math.PI / 2; W.sets[k].add(lo); W.lounger = lo;
      const ps = X.parasol(); ps.position.copy(at(k, -1.15, 0, -0.9)); ps.rotation.z = 0.08; W.sets[k].add(ps);
      pfAt('lounge-drum-table-13d029', k, 0.72, 0, 0.3, { ry: 0.3 });   // the drinks table (Polyfork)
      pfAt('beach-ball-4b2a9b', k, 0.35, 0, 1.25, { ry: 0.8 }); pfAt('beach-bucket-dc52dd', k, -1.0, 0, 1.45, { ry: 2.2 });
      const d1 = X.cocktail('#ff6a3a'); d1.position.copy(at(k, 0.63, 0.55, 0.24)); W.sets[k].add(d1); const d2 = X.cocktail('#3ad0ff'); d2.position.copy(at(k, 0.82, 0.55, 0.38)); d2.rotation.y = 1.2; W.sets[k].add(d2);
      const rb = X.ringBuoy(); rb.position.copy(at(k, -0.58, 0.42, 0.6)); rb.rotation.set(-1.25, 0.5, 0); W.sets[k].add(rb);
      W.loungeSeat = at(k, qn('lsx', 0.0), qn('lsy', 0.34), qn('lsz', -0.15)); }
    W.cowShades = prop(T7.sunglasses()); W.cowShades.scale.setScalar(1.15);
    W.popFx2 = null;
  }

  // ---- plates, the sky, fog
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skyDay = skyRing(scene, plates, { gain: 1.0, sea: '#2d649e', low: '#6a97cb', top: '#4a86d2', fadeTop: 0.35 }); }
  { const plates = [], tx = await Promise.all([0, 1, 5].map((i) => loadPlate(`/web/assets/ponlai/ep767_sea${i}.jpg`)));
    for (let i = 0; i < 6; i++) plates.push({ tex: tx[i % 3], yaw: -i * 60 + 20, pitch: 10, fov: 54, aspect: (i >= 3 ? -1 : 1) * 16 / 9, gain: 1.0 });
    W.skySea = skyRing(scene, plates, { gain: 1.0, sea: '#3b5f78', low: '#a6a49a', top: '#6f8fb4', fadeTop: 0.35 }); }
  { const tex = await loadPlate('/web/assets/ponlai/heart_dusk.jpg'), plates = []; for (let i = 0; i < 6; i++) plates.push({ tex, yaw: -i * 60, pitch: -2, fov: 46, aspect: (i % 2 ? -1 : 1) * 1.6875, gain: 1.0 });
    W.skyDusk = skyRing(scene, plates, { gain: 1.0, sea: '#3a2c3a', low: '#c98f86', top: '#3a3f7a', fadeTop: 0.35 }); }
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0005, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.22, strength: 0.4, minEx: 0.8, maxEx: 1.3,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  if (Q.get('halo') !== '1') {
    const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) throw new Error('ep769: local tone patch did not apply');
    m.needsUpdate = true;
  }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  const bx = (name, obj, shrink = 0.03, skip) => { const b = new THREE.Box3().setFromObject(obj); b.expandByScalar(-shrink * S); return { name, lo: b.min, hi: b.max, skip }; };
  W.clipBoxes = { '*': [] };
  W.shots = shots();
  if (isA) { W.pop1 = W.shots.find((s) => s.name === 'swap1').t0(); W.clipBoxes.iron = [bx('board', W.board, 0.0)]; }
  else W.pop2 = W.shots.find((s) => s.name === 'swap2').t0();
  window.__ep769 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, renderAt, 1.0, T);
}

// ---- the knight's helm (Sketchfab, CC-BY): the model cut at a plane across its face; the front slice (a clone kept only in
// front of the plane) rides a hinge at the temples, so the visor that lifts is the helm's own face. A dark cavity inside.
async function knightHelmRig(m) {
  const src = await X.loadModel('sf_knight_helmet');
  src.traverse((o) => { if (o.isMesh) { o.material.metalness = 0.75; o.material.roughness = 0.32; o.material.side = THREE.DoubleSide; } });
  const headW = (m.head.max.x - m.head.min.x) / S, k = headW * qn('hw', 1.12) / 0.58;
  const rig = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); rig.add(inner);
  const CY = qn('hcy', -0.17); src.position.y = -CY; inner.add(src);   // model point (0, CY, 0) at the head's centre
  const ZC = qn('hzc', 0.16), HY = qn('hhy', 0.02) - CY, HZ = qn('hhz', 0.04);
  const hinge = new THREE.Group(); hinge.position.set(0, HY, HZ); inner.add(hinge);
  const flap = src.clone(true); flap.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); }); flap.position.set(0, -CY - HY, -HZ); hinge.add(flap);
  const cav = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#040405' })); cav.scale.set(0.2, 0.24, 0.07); cav.position.set(0, -0.02, ZC - 0.05); cav.visible = Q.get('cav') === '1'; inner.add(cav);
  const pM = new THREE.Plane(v3(0, 0, -1), ZC), pF = new THREE.Plane(v3(0, 0, 1), -ZC), wM = new THREE.Plane(), wF = new THREE.Plane();
  src.traverse((o) => { if (o.isMesh) o.material.clippingPlanes = [wM]; }); flap.traverse((o) => { if (o.isMesh) o.material.clippingPlanes = [wF]; });
  rig.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  rig.userData.setVisor = (kk) => { hinge.rotation.x = -qn('hva', 1.35) * kk; };
  rig.userData.updateClip = () => { rig.updateMatrixWorld(true); wM.copy(pM).applyMatrix4(src.matrixWorld); wF.copy(pF).applyMatrix4(flap.matrixWorld); };
  rig.userData.at = (x, y, z) => { rig.updateMatrixWorld(true); return inner.localToWorld(v3(x / k, y / k, z / k)); };   // metres from the head centre
  return rig;
}
// ---- the astronaut's helmet (Sketchfab, CC-BY): a reflective gold visor over a dark interior; condensation inside it (the fog
// grows from the bottom of the visor, broken by noise and droplets), sneeze droplets behind the glass
async function astroHelmRig(m) {
  const src = await X.loadModel('sf_astro_helmet');
  const headW = (m.head.max.x - m.head.min.x) / S, k = headW * qn('aw', 1.55) / 30;   // the model is in centimetres, 30 wide
  const rig = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); rig.add(inner);
  src.position.set(0, -qn('acy', 19), 0); inner.add(src);
  let glass = null; src.traverse((o) => { if (o.isMesh && o.name.includes('glass')) glass = o; });
  glass.material = new THREE.MeshPhysicalMaterial({ color: '#e2a63a', metalness: 1.0, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, transparent: true, opacity: qn('vo', 0.86), depthWrite: false });
  glass.renderOrder = 3; glass.castShadow = false;
  glass.geometry.computeBoundingBox(); const gb = glass.geometry.boundingBox;
  const fogMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uFog: { value: 0 }, uT: { value: 0 }, uLo: { value: gb.min.clone() }, uHi: { value: gb.max.clone() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uFog, uT; uniform vec3 uLo, uHi;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ if (uFog <= 0.001) discard; vec3 q = (vP - uLo) / (uHi - uLo);
        float d = length(vec2((q.x - 0.5) * 1.2, (q.y - 0.05) * 1.0)), n = vn(vP.xy * 0.35 + 3.0) * 0.6 + vn(vP.xy * 1.1) * 0.4;
        float m = smoothstep(uFog * 1.35, uFog * 1.35 - 0.38, d + (n - 0.5) * 0.3);
        float drop = step(0.9, h2(floor(vP.xy * 1.4))) * m;
        gl_FragColor = vec4(vec3(0.96, 0.97, 0.98) + drop * 0.04, clamp(m * 0.9 + drop * 0.1, 0.0, 0.95)); }` });
  const fog = new THREE.Mesh(glass.geometry, fogMat); fog.position.copy(glass.position); fog.quaternion.copy(glass.quaternion); fog.scale.copy(glass.scale).multiplyScalar(0.985); fog.renderOrder = 4; glass.parent.add(fog);
  const drops = T7.puffs(12, '#ffffff', 0.6); inner.add(drops); drops.children.forEach((s) => { s.renderOrder = 1; });
  rig.traverse((o) => { if (o.isMesh && o !== glass && o !== fog) { o.castShadow = true; o.receiveShadow = true; } });
  rig.userData.setFog = (f, t) => { fogMat.uniforms.uFog.value = f; fogMat.uniforms.uT.value = t; glass.material.roughness = 0.1 + 0.25 * f; };
  rig.userData.drops = (t, r) => { drops.visible = r >= 0 && r < 0.7; if (!drops.visible) return; const q = r / 0.7; drops.children.forEach((s, i) => { s.position.set((hash(i) - 0.5) * 16 * (0.3 + q), -2 + (hash(i + 1) - 0.3) * 12 * q, 8 + 5 * hash(i + 2)); s.scale.setScalar(1.2 + 3.5 * q); s.material.opacity = 0.6 * (1 - q); }); };
  return rig;
}
