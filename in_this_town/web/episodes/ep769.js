// UNH-010 "Your Toaster Moves In With Your Neighbour" (crash-sandbox stories/scripts/UNH-010_your_toaster_moves_in_with_your_neighbour.md),
// ~60 s, 9:16, at the RelatableDZack pace (3.56 words/s spoken, 29 pictures). Narrated by the house storyteller
// (episodes/ep769_your_toaster_neighbour.json, tools/ep769/narr.py). Three rounds of flat instructions; two role swaps (you become
// the neighbour, then the cow); the toaster moves back in with the neighbour inside it.
// Every picture is its own small set (engine/toaster769.js + Polyfork kits and models); each shot poses the cast for itself, cut on
// the narration's word times. Cast: trendy R15 avatars for the lead and every supporting role (costumes added in code); villagers
// only as extras (the fisher on the ship, the wedding guests, the dog walker); a low-poly cow (Polyfork, rigged).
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
import { part, OP } from '../engine/hedge768.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as T7 from '../engine/toaster769.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const CLAR = +(Q.get('clar') || 0.12);
const CAPD = +(Q.get('capd') || 0.18), CAPS = +(Q.get('caps') || 1.12);   // the lead's shower cap: depth below the head top (m), scale
const QS = 0.93;
const AV = { soft: 'farm_trend_soft_boy', street: 'farm_trend_street_boy', emo: 'farm_trend_emo_boy', tech: 'farm_trend_tech_boy', egirl: 'farm_trend_egirl', oldmoney: 'farm_trend_oldmoney_girl', rich: 'farm_trend_rich_boy' };

// ---- light
const DAYE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#cfe6ff', hemiGround: '#6c8a4e' }),
  sunDir: v3(0.5, 0.78, 0.55), sunI: 3.0, sunDisc: 0, hemiI: 0.85, amb: 0.12, envI: 0.45, exposure: 1.0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.04,
  clarity: CLAR, bounce: 0.45, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const SANDE = { ...DAYE, ...P({ hemiSky: '#d8e8ff', hemiGround: '#c9a66a', sunColor: '#fff2d6' }), sunDir: v3(-0.45, 0.8, 0.5), sunI: 3.1, hemiI: 0.8, bounce: 0.6 };
const SEAE = { ...DAYE, ...P({ hemiSky: '#ffe2c4', hemiGround: '#4d6f86', sunColor: '#ffe0b8' }), sunDir: v3(-0.6, 0.55, 0.45), sunI: 2.8, hemiI: 0.8 };
const INE = { ...DAYE, ...P({ hemiSky: '#ffe9d0', hemiGround: '#7a5a40' }), hemiI: 0.5, amb: 0.1, sunI: 1.4, sunDir: v3(0.3, 0.7, 0.8) };
const TEALE = { ...DAYE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74' }), hemiI: 0.75, amb: 0.14, sunI: 2.6, sunDir: v3(0.55, 0.85, 0.75), saturation: 1.08 };
const CLOUDE = { ...DAYE, ...P({ hemiSky: '#dbe9ff', hemiGround: '#f4f6fa', sunColor: '#fff6e8' }), sunDir: v3(0.6, 0.7, 0.4), sunI: 2.8, hemiI: 1.0, bounce: 0.7 };
const DUSKE = { ...DUSK, ...P({ top: '#3a3f7a', horizon: '#ffa070', haze: '#c98f86', sunColor: '#ff9e6a', hemiSky: '#8a86b8', hemiGround: '#5a2a20' }),
  sunDir: v3(-0.7, 0.25, 0.6), sunI: 1.6, sunDisc: 0, hemiI: 0.6, amb: 0.1, envI: 0.3, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.12, contrast: 1.05,
  clarity: CLAR, bounce: 0.25, fogNear: 600, fogFar: 4000, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the sets: each its own place in the world (metres); only the shot's set is shown
const ORG = { street: [0, 0], living: [300, 0], teal: [600, 0], bath: [900, 0], kitchen: [1200, 0], ship: [0, 700], lighthouse: [400, 700],
  desert: [0, -700], cloud: [700, 700], volcano: [0, -1800], wedding: [1100, 700], castle: [1500, 700] };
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
// stand a character at a world point facing yaw (0 = +z)
function stand(c, p, yaw = 0) { c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; armsDown(c); c.root.updateMatrixWorld(true); }
// seated on a surface at world height y (legs forward)
function sit(c, p, yaw, seatY) { stand(c, p, yaw); const m = W.m.get(c); c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.knee.forEach((k) => { k.rotation.x = Math.PI / 2; }); c.root.position.y = seatY + m.legT - m.hip + 0.44; c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S)); };   // a point in a character's frame, metres
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
// palms up (the "This is a mistake" shrug); k 0..1
function palmsUp(c, k = 1) { for (const s of [0, 1]) { const sd = (s === W.leftSide ? 1 : -1); reach(c, s, L2W(c, sd * 0.42, 0.98, 0.32), v3(sd * 0.3, -1, -0.4), k); } }
// a villager at a point
function vPlace(v, p, yaw) { setParent(v.root, W.scene); v.root.position.copy(p); v.root.rotation.set(0, yaw, 0); v.root.visible = true; }
const bonePos = (v, name) => { const b = v.bones[name]; v.root.updateMatrixWorld(true); return b ? b.getWorldPosition(v3()) : v.root.getWorldPosition(v3()).add(v3(0, v.height * 0.5, 0)); };
// hide everything below a world height (bath water / canoe floor): clipping planes on a character's materials
function clipBelow(obj, y) {
  obj.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (y === null) { if (m.clippingPlanes && m.clippingPlanes.length) { m.clippingPlanes = []; m.needsUpdate = true; } } else { if (!m.clippingPlanes || m.clippingPlanes.length !== 1 || m.clippingPlanes[0].constant !== -y) { m.clippingPlanes = [new THREE.Plane(v3(0, 1, 0), -y)]; m.needsUpdate = true; } } } });
}
// give an instance its own materials (the avatar library shares them between instances of one avatar)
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
// pyjamas: pale blue with white and navy pinstripes, the shading of the original kept a little
const PJ = (x, y, r, g, b) => { const u = ((x % 24) + 24) % 24, l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.82 + 0.18 * l; const c = u < 3 ? [248, 250, 255] : u === 11 ? [40, 62, 120] : [150, 192, 236]; return c.map((v) => Math.round(v * k)); };
// hide a character's hair / hats (every head mesh but the head itself and the face sheet)
function hairOf(c) { const L0 = []; c.head.traverse((o) => { if (o.isMesh && o !== c.faceSheet && !(c.headParts || []).includes(o)) { const b = new THREE.Box3().setFromObject(o); L0.push({ o, b }); } }); return L0; }

// ---- the timeline: word times from the narration
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  T = { end: ctx.dur,
    most1: wordT('most', 1), lasagne: wordT('lasagne'), l1: Ln(1).start, l2: Ln(2).start, pirate: wordT('pirate'), whistle: wordT('whistle'), lighthouse: wordT('lighthouse'),
    until1: wordT('until', 1), trombone1: wordT('trombone', 1), l3: Ln(3).start, cactus1: wordT('cactus', 1), standing: wordT('standing'), l4: Ln(4).start, claps: wordT('claps'),
    you4: wordT('you', 3), neighbour3: wordT('neighbour', 3), l5: Ln(5).start, cow1: wordT('cow', 1), bath1: wordT('bath', 1), l6: Ln(6).start, ask: wordT('ask'),
    l7: Ln(7).start, l8: Ln(8).start, butter: wordT('butter'), and8: 0, pyramid: wordT('pyramid'), until2: wordT('until', 2), pharaoh: wordT('pharaoh'), ladder: wordT('ladder'),
    l9: Ln(9).start, cloud: wordT('cloud'), swap: wordT('swap'), pineapple1: wordT('pineapple', 1), l10: Ln(10).start, sneezes: wordT('sneezes'), you10: 0, cow3: 0,
    l11: Ln(11).start, out: wordT('out'), l12: Ln(12).start, volcano: wordT('volcano'), to12: 0, wedding: wordT('wedding'), object: wordT('object'), snorkel: wordT('snorkel'),
    l13: Ln(13).start, toaster3: 0, l14: Ln(14).start, l15: Ln(15).start, l16: Ln(16).start, knight: wordT('knight'), l17: Ln(17).start, back: wordT('back'), l18: Ln(18).start, l18e: Ln(18).end };
  // words found by position inside a line
  const inLine = (i, w) => { const ln = Ln(i); const c = ctx.TL.captions.find((x) => x.start >= ln.start - 0.01 && x.start < ln.end && x.text.replace(/[^\w']/g, '').toLowerCase() === w); if (!c) throw new Error('no ' + w + ' in line ' + i); return c.start; };
  T.and8 = inLine(8, 'and'); T.out = inLine(11, 'out'); T.you10 = inLine(10, 'you'); T.to12 = inLine(12, 'to'); T.and12 = inLine(12, 'and'); T.and2 = inLine(2, 'and'); T.and9 = inLine(9, 'and'); T.climb = inLine(9, 'climb');
  T.you4 = inLine(4, 'you');
  T.l0 = Ln(0).start;
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const st = C('street'), lv = C('living'), tl = C('teal'), sp = C('ship'), lh = C('lighthouse'), de = C('desert'), ba = C('bath'), ki = C('kitchen'), cl = C('cloud'), vo = C('volcano'), we = C('wedding'), ca = C('castle');
  // Round 1
  add('f0', () => 0, 'street', (u) => ({ pos: st(2.9 - 0.1 * u, 1.5, 2.4 - 0.3 * u), look: st(-1.0, 0.8, -3.4), fov: 48 }), poseF0);
  add('iron', () => T.most1 - 0.06, 'living', (u) => ({ pos: lv(0.75 - 0.15 * u, 1.45, 2.6 - 0.2 * u), look: lv(0.0, 0.82, -0.2), fov: 50 }), poseIron);
  add('mistake1', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0, 1.3, 3.4 - 0.15 * u), look: tl(0, 1.12, 0), fov: 46 }), poseMistake1);
  add('ship', () => T.l2 - 0.04, 'ship', (u) => { const d = W.deck; return { pos: sp(d.x + 1.9 - 0.2 * u, d.y + 1.5, d.z + 3.4 - 0.2 * u), look: sp(d.x - 0.9, d.y + 0.8, d.z - 3.2), fov: 52 }; }, poseShip);
  add('lighthouse', () => T.and2 - 0.04, 'lighthouse', (u) => ({ pos: lh(3.0 - 0.15 * u, 0.8, 7.0 - 0.2 * u), look: lh(0.9, 4.2 + 0.4 * u, 0.5), fov: 62 }), poseLighthouse);
  add('trombone', () => T.until1 - 0.04, 'lighthouse', (u) => { const tp = W.lhTrom.position.clone(), ty = (tp.y - L('lighthouse', 0, 0, 0).y) / S; const pos = tp.clone().add(M(2.3, -1.1, 3.2)); pos.y = Math.max(pos.y, L('lighthouse', 0, 0.7, 0).y); void ty; return { pos, look: tp.add(M(-0.3, -0.35, 0)), fov: 52 }; }, poseLighthouse);
  add('cactus', () => T.l3 - 0.04, 'desert', (u) => ({ pos: de(2.4 - 0.1 * u, 1.3, 3.6 - 0.2 * u), look: de(-0.6, 1.8, -0.2), fov: 52 }), poseDesert);
  add('canoe', () => T.standing - 0.06, 'desert', (u) => ({ pos: de(5.2 + 0.4 * u, 2.2, 8.6 + 0.4 * u), look: de(0.3, 1.2, 0.0), fov: 50 }), poseDesert);
  add('claps', () => T.l4 - 0.04, 'desert', (u) => ({ pos: de(-1.3, 1.8, 2.0 - 0.15 * u), look: de(0.0, 1.9, -1.6), fov: 50 }), poseDesert);
  add('swap1', () => T.you4 - 0.05, 'street', (u) => ({ pos: st(0.2, 1.35, 1.6 - 0.2 * u), look: st(-0.2, 1.0, -3.0), fov: 56 }), poseSwap1);
  // Round 2
  add('bath', () => T.l5 - 0.04, 'bath', (u) => ({ pos: ba(0.55 - 0.25 * u, 1.45, 2.2 - 0.55 * easeInOut(u)), look: ba(0.0, 0.92, -1.15), fov: 50 }), poseBath);
  add('mic', () => T.l6 - 0.04, 'bath', (u) => ({ pos: ba(0.0 + 0.15 * u, 1.45, 2.7), look: ba(0.75, 1.1, -0.9), fov: 50 }), poseBath);
  add('mistake2', () => T.l7 - 0.04, 'teal', (u) => ({ pos: tl(0.1, 1.3, 3.5 - 0.15 * u), look: tl(0.1, 1.12, 0), fov: 46 }), poseMistake2);
  add('butter', () => T.l8 - 0.04, 'kitchen', (u) => ({ pos: ki(0.9 - 0.2 * u, 1.7, 2.4), look: ki(0.0, 1.05, -0.3), fov: 46 }), poseButter);
  add('pyramid', () => T.and8 - 0.04, 'desert', (u) => { const s = W.pySlot; return { pos: s.clone().add(M(2.6 - 0.2 * u, 1.0, 3.6)), look: s.clone().add(M(0.6, 0.55, 0.4)), fov: 52 }; }, posePyramid);
  add('pharaoh', () => T.until2 - 0.04, 'desert', (u) => { const d = W.pyDoor; return { pos: d.clone().add(M(-1.6 + 0.2 * u, 1.45, 4.0)), look: d.clone().add(M(-0.5, 1.05, 0.8)), fov: 52 }; }, posePharaoh);
  add('ladder', () => T.climb - 0.04, 'desert', (u) => ({ pos: de(22.6, 0.6, -6.2), look: de(20.0, 2.6 + 1.2 * u, -10.0), fov: 58 }), poseLadder);
  add('cloud', () => T.and9 - 0.04, 'cloud', (u) => ({ pos: cl(0.15 - 0.1 * u, 1.4, 3.3 - 0.15 * u), look: cl(0.0, 1.05, 0.0), fov: 50 }), poseCloud);
  add('sneeze', () => T.l10 - 0.04, 'cloud', (u) => { const h = W.astroHead(); return { pos: h.clone().add(M(-0.7 + 0.05 * u, 0.05, 0.95 - 0.08 * u)), look: h.clone().add(M(0, -0.12, 0)), fov: 46 }; }, poseCloud);
  add('swap2', () => T.you10 - 0.05, 'bath', (u) => ({ pos: ba(0.75 - 0.1 * u, 1.55, 2.2), look: ba(0.2, 0.95, -1.0), fov: 54 }), poseSwap2);
  // Round 3
  add('tallbath', () => T.l11 - 0.04, 'bath', (u) => ({ pos: ba(0.55, 3.9 + 0.15 * u, -0.6), look: ba(-0.25, 0.6, -1.25), fov: 56 }), poseTallBath);
  add('volcano', () => T.l12 - 0.04, 'volcano', (u, t) => { const p = W.rideP(t); return { pos: p.clone().add(M(2.0, 1.1, 3.4)), look: p.clone().add(M(0, 0.75, -0.3)), fov: 52 }; }, poseVolcano);
  add('wedding', () => T.to12 - 0.04, 'wedding', (u) => ({ pos: we(0.0, 2.4, -6.2 + 0.3 * u), look: we(0.0, 0.7, 2.0), fov: 50 }), poseWedding);
  add('object', () => T.and12 - 0.04, 'wedding', (u) => ({ pos: we(0.2, 1.55, -6.3 + 0.2 * u), look: we(0.15, 1.0, -2.6), fov: 50 }), poseWedding);
  add('bride', () => T.l13 - 0.04, 'wedding', (u) => ({ pos: we(-3.3 + 0.2 * u, 1.5, W.stopZ - 0.25), look: we(0.05, 0.95, W.stopZ - 0.4), fov: 48 }), poseWedding);
  add('slot', () => T.l14 - 0.04, 'wedding', (u) => { const p = W.heldToaster(); return { pos: p.clone().add(M(1.2 - 0.06 * u, 0.5, -0.42)), look: p.clone().add(M(0, 0.2, 0.05)), fov: 46 }; }, poseWedding);
  add('knight', () => T.l16 - 0.04, 'castle', (u) => ({ pos: ca(2.0 - 0.2 * u, 1.6, 2.8), look: ca(0.3, 1.35, -0.4), fov: 50 }), poseKnight);
  add('home', () => T.l17 - 0.04, 'street', (u) => ({ pos: st(10.2 - 0.1 * u, 1.3, -0.3 - 0.2 * u), look: st(8.3, 0.8, -3.6), fov: 52 }), poseHome);
  add('popup', () => T.l18 - 0.04, 'kitchen', (u) => { const p = W.popT.position.clone(); return { pos: p.clone().add(M(0.18, 0.45, 1.2 - 0.08 * u)), look: p.clone().add(M(0, 0.2, 0)), fov: 44 }; }, posePopup);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses, one per picture
// the toaster rolling a suitcase along a path (world points a -> b), k 0..1
function toasterRoll(tst, sc, a, b, k, wheelT) {
  tst.visible = sc.visible = true;
  const p = lp3(a, b, k), dir = b.clone().sub(a).normalize(), yaw = Math.atan2(-dir.z, dir.x);
  tst.position.copy(p); tst.rotation.set(0, yaw, 0);
  tst.userData.wheels?.forEach((w) => { w.rotation.z = -wheelT * 9; });
  sc.position.copy(p).addScaledVector(dir, -0.62 * S); sc.rotation.set(0, yaw + Math.PI / 2, 0);
}
function poseF0(t, u) {
  const k = clamp(t / (T.most1 - 0.1));
  // the toaster up the neighbour's path to the door; the neighbour holds the door open; the lead over the fence with the bread
  toasterRoll(W.toast, W.case1, W.pathA, W.pathB, easeInOut(k) * 0.92, t);
  W.cottN.userData.door.rotation.y = -1.25;
  stand(W.neigh, W.doorStand, 0.25);
  reach(W.neigh, W.rightSide, W.doorEdge(), v3(-0.2, -1, 0.3), 1);
  stand(W.leadP, L('street', 1.75, 0, -0.4), -2.4);
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(W.leadP, s, L2W(W.leadP, sd * 0.28, 1.12, 0.42), v3(sd * 0.4, -1, 0), 1); }
  W.leadP.neck.rotation.y = 0.15 * Math.sin(t * 1.3);
  face(W.leadP, t < 1.2 ? 'neutral' : 'skeptic', t);
  W.breads.forEach((b, i) => { b.visible = true; const h = handOf(W.leadP, i); b.position.copy(h).add(v3(0, 0.08 * S, 0)); b.rotation.set(0, W.leadP.root.rotation.y, 0); });
  // the dog walker in the lead's yard behind him
  const wk = clamp((t + 0.2) / 2.4); vPlace(W.walker, L('street', 0.45, 0, -3.4 + 2.0 * wk), 0); W.walker.body('walk', t); W.walker.face({ eyes: blinkEyes(t, 3) });
  W.dog.visible = true; W.dog.position.copy(L('street', 0.4, 0, -2.6 + 2.0 * wk)); W.dog.rotation.y = 0;
}
const BT = 0.91 * 0.8;
const TALL = 3.6;
const COWK = 0.72;   // the cow a size down (1.05 m at the shoulder) so it fits the bath and the 1.5 m cast   // the bath's sides in round 3: 0.67 m x 3.6 = 2.4 m   // the ironing board's top (the board at 0.8 scale, sized to the 1.5 m cast)
function poseIron(t, u) {
  const c = W.leadP; stand(c, L('living', 0.05, 0, -0.5), 0);
  W.board.visible = true; W.board.position.copy(L('living', 0.05, 0, 0.04)); W.board.rotation.set(0, 0, 0);
  const k = clamp((t - T.most1) / (T.l1 - T.most1)), sweep = Math.sin((t - T.most1) * 7.5);
  const flat = smooth(0, 0.8, k);
  W.las.visible = true; W.las.position.copy(L('living', 0.05, BT, 0.04)); W.las.scale.set(1 + 0.5 * flat, 1 - 0.7 * flat, 1 + 0.25 * flat); W.las.rotation.set(0, 0, 0);
  W.iron.visible = true; W.iron.position.copy(L('living', 0.05 + 0.12 * sweep, BT + 0.062 * (1 - 0.7 * flat) + 0.002, 0.04)); W.iron.rotation.set(0, 0.2 * sweep, 0);
  reach(c, W.rightSide, W.iron.localToWorld(v3(-0.02 * S, 0.17 * S, 0)), v3(0.3, -1, -0.3), 1);
  reach(c, W.leftSide, L('living', -0.32, BT + 0.02, -0.02), v3(0.5, -1, 0), 1);
  c.neck.rotation.x = 0.35; face(c, 'focused', t);
  // steam off the lasagne, the cheese string to the iron
  W.steam.visible = true; W.steam.children.forEach((s, i) => { const a = ((t * 0.9 + hash(i)) % 1); s.position.copy(L('living', 0.05 + (hash(i + 2) - 0.5) * 0.4, BT + 0.06 + a * 0.7, 0.04 + (hash(i + 4) - 0.5) * 0.2)); s.scale.setScalar((0.12 + a * 0.3) * S); s.material.opacity = 0.45 * Math.sin(Math.PI * a); });
  W.cheese.visible = true; { const a = L('living', 0.2, BT + 0.02, 0.06), b = W.iron.localToWorld(v3(0.12 * S, 0.02 * S, 0)); W.cheese.position.copy(a).lerp(b, 0.5); W.cheese.scale.set(1, a.distanceTo(b), 1); W.cheese.lookAt(b); W.cheese.rotateX(Math.PI / 2); }
}
function poseMistake1(t, u) {
  const c = W.leadP; stand(c, L('teal', 0, 0, 0), 0); palmsUp(c, smooth(T.l1 - 0.05, T.l1 + 0.2, t));
  face(c, 'neutral', t, 0.5, { noBlink: true });
  W.board.visible = true; W.board.position.copy(L('teal', 0.9, 0, -1.7)); W.board.rotation.y = -0.3;
  // the flat lasagne slides off the board's end and drops
  const k = clamp((t - T.l1) / 1.0); W.las.visible = true; W.las.scale.set(1.5, 0.3, 1.25);
  const along = v3(Math.cos(-0.3), 0, -Math.sin(-0.3)), start = L('teal', 0.9, BT, -1.7);
  const slide = Math.min(k, 0.6) / 0.6 * 0.6, fall = Math.max(0, k - 0.6) / 0.4;
  W.las.position.copy(start).addScaledVector(along, slide * S).add(v3(0, -fall * fall * BT * S, 0)); W.las.rotation.set(0, -0.3, -0.9 * fall);
}
function poseShip(t, u) {
  const d = W.deck, P0 = (x, z, yaw) => L('ship', d.x + x, d.y, d.z + z);
  const pir = W.pirate; stand(pir, P0(0.0, 0.0), 0.35); bagOn(pir, W.bag1); pir.neck.rotation.x = -0.05;
  W.bag1.userData.setZip(easeInOut(clamp((t - T.l2 - 0.15) / 1.6)));
  const c = W.leadP; stand(c, P0(0.85, 0.55), -1.05);
  const pull = W.bag1.userData.pull.getWorldPosition(v3()); reach(c, W.rightSide, pull, v3(0, -1, 0.3), 1);
  reach(c, W.leftSide, W.bag1.localToWorld(v3(0.25 * S, 1.3 * S, 0.2 * S)), v3(0.3, -1, 0.3), 1);
  c.neck.rotation.x = 0.25; face(c, 'focused', t);
  // the fisher at the stern rail
  vPlace(W.fisher, W.sternP, W.sternYaw); W.fisher.body('idle', t); W.fisher.face({ eyes: blinkEyes(t, 5) });
  W.rod.visible = true; W.rod.position.copy(bonePos(W.fisher, 'Wrist_R')); W.rod.rotation.set(0.9, W.sternYaw, 0);
}
// the sleeping bag on a standing character: arms hidden inside, the bag round the body to the chin
function bagOn(c, bag) {
  bag.visible = true; c.arms.forEach((a) => { a.visible = false; });
  bag.position.copy(c.root.position); bag.rotation.copy(c.root.rotation); bag.scale.setScalar(1);
  W.pHat.visible = true; W.patch.visible = true; placeHat(c);
}
function placeHat(c) {
  c.root.updateMatrixWorld(true);
  W.pHat.position.copy(c.head.localToWorld(v3(0, W.pirHatY, 0))); W.pHat.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion())); W.pHat.rotateY(0.0);
  W.patch.position.copy(c.head.localToWorld(W.patchLocal.clone())); W.patch.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion()));
}
function poseLighthouse(t, u) {
  const c = W.leadP, sh = W.shName; stand(c, L('lighthouse', 1.2, W.rockY, 3.6), Math.PI + 0.35);
  // the pirate in his bag, carried under the lead's left arm (head forward)
  const pir = W.pirate; carryPirate(c, pir);
  // whistling up; then the free hand up for the trombone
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
    { const a = W.lhWin, b = W.lhTrom.position.clone().add(v3(0, 0.08 * S, 0)), d = b.clone().sub(a), len = d.length() / S;   // the line from the hatch to the trombone
      W.lhRope.position.copy(a); W.lhRope.quaternion.setFromUnitVectors(v3(0, -1, 0), d.normalize()); W.lhRope.scale.set(1, Math.max(0.01, len), 1); }
    if (k > 0.9) face(c, 'smug', t);
    if (Q.get('probe')) console.warn('TROM', t.toFixed(2), k.toFixed(2), [W.lhTrom.position, W.lhWin, h2].map((p) => p.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' | '));
  } else { W.lhHand.copy(hand); }
}
function carryPirate(c, pir) {
  stand(pir, v3(), 0); bagOn(pir, W.bag1); W.bag1.userData.setZip(1);
  const sd = W.leftSide === 0 ? 1 : -1;
  const grp = W.carry; grp.position.copy(L2W(c, sd * 0.5, 0.95, 0.05)); grp.rotation.set(0, c.root.rotation.y, 0); grp.updateMatrixWorld(true);
  // lying along the lead's forward axis, head forward: the pirate and his bag pitched 90 degrees
  const q = grp.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
  const base = grp.localToWorld(v3(0, 0, -0.85 * S));
  pir.root.position.copy(base); pir.root.quaternion.copy(q); W.bag1.position.copy(base); W.bag1.quaternion.copy(q);
  pir.root.updateMatrixWorld(true); placeHat(pir);
  reach(c, W.leftSide, L2W(c, sd * 0.42, 1.28, 0.25), v3(sd, 0.2, 0), 1);
}
function poseDesert(t, u) {
  const sh = W.shName, c = W.leadP;
  // the lead stands in the canoe (its floor), playing the trombone at the cactus; the bagged pirate sits in the bow
  stand(c, W.canoeStand, Math.PI + 0.12);
  const tb = W.trom; tb.visible = true;
  const mouth = headP(c, 0.42, 0.42); tb.position.copy(mouth); tb.rotation.set(0, c.root.rotation.y + Math.PI / 2, -0.12);
  tb.updateMatrixWorld(true);
  const slide = 0.12 * Math.sin(t * 5);
  reach(c, W.leftSide, tb.localToWorld(v3(-0.3 * S, -0.05 * S, 0)), v3(0.5, -1, 0), 1);
  reach(c, W.rightSide, tb.localToWorld(v3((-0.62 - slide) * S, -0.12 * S, 0)), v3(-0.5, -1, 0), 1);
  face(c, sh === 'claps' ? 'surprised' : 'focused', t);
  // the pirate in the bow, sat in his bag (clipped at the canoe floor)
  const pir = W.pirate; stand(pir, W.canoeBow, Math.PI); bagOn(pir, W.bag1); W.bag1.userData.setZip(1);
  pir.root.position.y -= 0.55 * S; W.bag1.position.y -= 0.55 * S; placeHat(pir);
  clipBelow(pir.root, W.canoeFloorY); clipBelow(W.bag1, W.canoeFloorY);
  // the cactus claps twice on "claps"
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
  // the pop: a one-frame ring + flash on the cut (frame())
}
function seatCow(cow, p, yaw, o = {}) {
  // the cow sits up in the bath: the body pitched back, hind legs folded forward under the foam, front legs holding the paper
  // p = where the hips go (world); the body is pitched up about the hips, then the whole cow moved so the hips land on p
  const v = W.cowB; cow.visible = true; cow.position.set(0, 0, 0); cow.rotation.set(0, yaw, 0); W.cowYaw = yaw;
  for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  const Q = new URLSearchParams(location.search), dq = (k, d) => +(Q.get(k) ?? d);
  v.Hips.rotateX(dq('cp', -0.75));
  v.Neck.rotateX(dq('cn', 0.55)); v.Head.rotateX(dq('ch', 0.2) + (o.nod || 0));
  for (const s of ['Left', 'Right']) { v[s + 'FrontUpLeg'].rotateX(dq('cf', -1.0) - (o.arm || 0)); v[s + 'FrontElbow'].rotateX(dq('ce', 0.9)); v[s + 'HindUpLeg'].rotateX(dq('chl', 1.2)); }
  cow.updateMatrixWorld(true);
  const hp = v.Hips.getWorldPosition(v3()); cow.position.copy(p).sub(hp); cow.updateMatrixWorld(true);
}
function poseBath(t, u) {
  const sh = W.shName;
  W.bathSet(1);
  seatCow(W.cow, W.cowSeat, Math.PI / 2 - 0.85, {}); clipBelow(W.cow, W.waterY);
  W.cap.visible = true; W.placeCap(W.cap, W.cowCapAt());
  // the newspaper in front of its chest; a page turns on "ask"
  W.paper.visible = true; W.paper.position.copy(W.cowPaperAt()); W.paper.rotation.set(0, W.cowYaw, 0); W.paper.rotateX(-0.15);
  W.paper.userData.page.rotation.y = sh === 'mic' ? -Math.PI * smooth(T.ask - 0.1, T.ask + 0.45, t) : 0;
  if (sh === 'mic') {
    const c = W.leadN; stand(c, L('bath', 1.25, 0, -0.55), -Math.PI / 2 - 0.35);
    const mic = W.mic; mic.visible = true;
    const tip = W.cowMouth(); const hp = lp3(L2W(c, -0.3, 1.2, 0.5), tip.clone().add(v3(0.25 * S, -0.02 * S, 0.12 * S)), 0.75);
    reach(c, W.rightSide, hp, v3(-0.3, -1, 0.2), 1); mic.position.copy(handOf(c, W.rightSide)); mic.lookAt(tip); mic.rotateX(Math.PI / 2);
    face(c, 'neutral', t);
  }
}
function poseMistake2(t, u) {
  const c = W.leadN; stand(c, L('teal', 0, 0, 0), 0); palmsUp(c, smooth(T.l7 - 0.05, T.l7 + 0.2, t));
  face(c, 'neutral', t, 0.5, { noBlink: true });
  W.mic.visible = true; const h = handOf(c, W.rightSide); W.mic.position.copy(h); W.mic.rotation.set(0, 0, 2.3);
  // the cow leans into frame behind him
  const k = smooth(T.l7 + 0.1, T.l7 + 0.7, t); const v = W.cowB; W.cow.visible = true;
  for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  W.cow.position.copy(L('teal', 1.9 - 0.45 * k, 0, -1.4)); W.cow.rotation.set(0, -Math.PI / 2, 0); v.Neck.rotateX(0.25); v.Head.rotateZ(0.0); v.Neck.rotateZ(0.35 * k);
  W.cap.visible = true; W.placeCap(W.cap, W.cowCapAt());
}
function poseButter(t, u) {
  const c = W.leadN; stand(c, W.isl.clone().add(M(0, 0, -0.85)), 0);
  W.tromK.visible = true; W.tromK.position.copy(W.isl.clone().add(M(-0.05, 0.95, 0.05))); W.tromK.rotation.set(Math.PI / 2, 0, 0);
  W.butter.visible = true; W.butter.position.copy(W.isl.clone().add(M(0.55, 0.9, 0.2)));
  const k = clamp((t - T.butter + 0.1) / Math.max(0.6, T.and8 - T.butter)), x = lerp(-0.55, 0.45, k);
  W.knife.visible = true; W.knife.position.copy(W.isl.clone().add(M(x, 0.995, 0.06 + 0.02 * Math.sin(t * 20)))); W.knife.rotation.set(0, 0.3, 0.25);
  reach(c, W.rightSide, W.knife.localToWorld(v3(-0.05 * S, 0.01 * S, 0)), v3(0, -1, 0.3), 1);
  reach(c, W.leftSide, W.isl.clone().add(M(-0.4, 0.97, 0.12)), v3(0.4, -1, 0.2), 1);
  W.smear.visible = true; W.smear.scale.set(Math.max(0.01, (x + 0.55) / 1.0), 1, 1); W.smear.position.copy(W.isl.clone().add(M(-0.55, 0.985, 0.05)));
  c.neck.rotation.x = 0.4; face(c, 'focused', t);
}
function posePyramid(t, u) {
  const c = W.leadN, s = W.pySlot;
  stand(c, s.clone().add(M(1.75, 0, 0.75)), -Math.PI / 2 + 0.25);
  const k = easeInOut(clamp((t - T.and8 - 0.2) / 1.5));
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
  // the ladder handed out, level, from his hands to the lead's
  const give = smooth(T.pharaoh - 0.1, T.ladder + 0.1, t);
  W.ladder.visible = true; const mid = lp3(d.clone().add(M(-0.25, 1.05, 0.95)), d.clone().add(M(-0.8, 1.05, 1.25)), give);
  W.ladder.position.copy(mid); W.ladder.rotation.set(0, 0.55, Math.PI / 2); W.ladder.updateMatrixWorld(true);
  const ends = [W.ladder.localToWorld(v3(0, W.ladH * 0.62 * S, 0)), W.ladder.localToWorld(v3(0, W.ladH * 0.38 * S, 0))];
  reach(ph, W.rightSide, ends[0].clone().add(M(0, -0.03, 0)), v3(0, -1, 0.3), 1); reach(ph, W.leftSide, ends[0].clone().add(M(0.05, -0.03, -0.18)), v3(0, -1, 0.3), 1);
  if (give > 0.4) { reach(c, W.rightSide, ends[1], v3(0, -1, 0.3), 1); reach(c, W.leftSide, ends[1].clone().add(M(0.1, 0, 0.12)), v3(0, -1, 0.3), 1); }
  face(c, 'neutral', t);
}
function poseLadder(t, u) {
  // the ladder stands by itself in the sand; the lead climbs it and out of the top of frame
  const base = L('desert', 20, 0, -10);
  W.ladder.visible = true; W.ladder.position.copy(base); W.ladder.rotation.set(0, 0.3, 0); W.ladder.updateMatrixWorld(true);
  const c = W.leadN, climb = (t - T.climb) * 1.2;   // metres up
  const rung = W.ladRung, y0 = rung * Math.floor(climb / rung), ph = (climb % rung) / rung;
  stand(c, W.ladder.localToWorld(v3(0, 0, 0.32 * S)), 0.3 + Math.PI); c.root.position.y = (climb) * S;
  const side = (s, up) => W.ladder.localToWorld(v3((s ? 1 : -1) * 0.18 * S, up * S, 0.05 * S));
  for (const s of [0, 1]) { const off = (s ? 0 : rung / 2), hy = y0 + 1.7 + ((s ? ph : (ph + 0.5) % 1) > 0.5 ? rung : 0) + off * 0; reach(c, s, side(s === W.leftSide ? 1 : 0, hy), v3(0, -1, 0.4), 1); }
  c.legs.forEach((l, i) => { const q = Math.sin((climb / rung) * Math.PI + i * Math.PI); l.rotation.x = -0.45 - 0.35 * Math.max(0, q); });
  c.knee.forEach((k, i) => { const q = Math.sin((climb / rung) * Math.PI + i * Math.PI); k.rotation.x = 0.5 + 0.5 * Math.max(0, q); });
  face(c, 'neutral', t);
}
function poseCloud(t, u) {
  const sh = W.shName;
  const c = W.leadN; stand(c, L('cloud', -0.62, -0.03, 0), Math.PI / 2 - 0.25);
  const a = W.astro; stand(a, L('cloud', 0.62, -0.03, 0), -Math.PI / 2 + 0.25); W.dressAstro(t);
  // the straight swap: the ladder over to her, the pineapple back
  const k = smooth(T.swap - 0.1, T.pineapple1 + 0.25, t);
  W.ladder.visible = true; W.ladder.position.copy(lp3(L('cloud', -0.95, 0.15, 0.25), L('cloud', 0.95, 0.15, 0.25), k)); W.ladder.rotation.set(0, Math.PI / 2, 0);
  W.ladder.updateMatrixWorld(true);
  const lh = W.ladder.localToWorld(v3(0, 1.1 * S, 0)), mine = k < 0.5;
  reach(mine ? c : a, mine ? W.rightSide : W.leftSide, lh.clone().add(M(mine ? 0.1 : -0.1, 0, 0)), v3(0, -1, 0.3), 1);
  W.pine.visible = true; W.pine.position.copy(lp3(L('cloud', 0.42, 0.95, 0.32), L('cloud', -0.42, 0.95, 0.32), smooth(T.pineapple1 - 0.15, T.pineapple1 + 0.3, t))); W.pine.rotation.set(0, 0, 0);
  const ph = W.pine.position.clone().add(M(0, 0.12, 0)), pk = smooth(T.pineapple1 - 0.15, T.pineapple1 + 0.3, t) > 0.5;
  reach(pk ? c : a, pk ? W.leftSide : W.rightSide, ph, v3(0, -1, 0.3), 1);
  face(c, 'neutral', t);
  if (sh === 'sneeze') {
    const s0 = T.sneezes - 0.25, wind = smooth(s0 - 0.5, s0, t), hit = t > s0;
    a.neck.rotation.x = hit ? 0.35 * Math.exp(-(t - s0) * 3) : -0.25 * wind; a.torso.rotation.x = hit ? 0.2 * Math.exp(-(t - s0) * 3) : -0.1 * wind;
    face(a, hit ? 'pain' : wind > 0.3 ? 'scared' : 'neutral', t, 0.1, { closed: hit && t < s0 + 0.4 });
    const fog = hit ? smooth(s0, s0 + 0.25, t) : 0;
    const vm = W.helm.userData.visor.material; vm.opacity = 0.18 + 0.7 * fog; vm.color.set(fog > 0.05 ? '#f4f8fb' : '#cfe4ff'); vm.roughness = 0.05 + 0.8 * fog;
    W.sneezePuff.visible = hit && t < s0 + 0.9; if (W.sneezePuff.visible) W.sneezePuff.children.forEach((s, i) => { const q = clamp((t - s0) / 0.9); s.position.copy(W.astroHead().add(M(0.12 + (hash(i) - 0.5) * 0.5 * q, -0.05 + q * 0.3 * hash(i + 2), 0.25 + 0.4 * q))); s.scale.setScalar((0.06 + 0.2 * q) * S); s.material.opacity = 0.5 * (1 - q); });
  } else { face(a, 'neutral', t, 0.7); const vm = W.helm.userData.visor.material; vm.opacity = 0.18; vm.color.set('#cfe4ff'); vm.roughness = 0.05; W.sneezePuff.visible = false; }
}
function poseSwap2(t, u) {
  W.bathSet(1);
  // the lead in the bubble bath in the shower cap, with the newspaper; the cow stands beside the bath in his clothes, the pineapple held
  const c = W.leadN; stand(c, W.leadBathP, 0); c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.root.position.y = W.leadBathY;
  clipBelow(c.root, W.waterY);
  W.paper.visible = true; W.paper.position.copy(L2W(c, 0, 0.82, 0.5)); W.paper.rotation.set(-0.25, 0, 0); W.paper.userData.page.rotation.y = 0;
  for (const s of [0, 1]) reach(c, s, W.paper.localToWorld(v3((s === W.leftSide ? 1 : -1) * 0.36 * S, -0.05 * S, 0)), v3((s === W.leftSide ? 1 : -1), -1, 0), 1);
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  face(c, 'neutral', t, 0.4);
  const cw = W.cow, v = W.cowB; cw.visible = true; for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  cw.position.copy(L('bath', 1.55, 0, -0.35)); cw.rotation.set(0, -Math.PI / 2 + 0.35, 0); v.Neck.rotateX(-0.15); cw.updateMatrixWorld(true);
  W.jacket.visible = true; W.jacket.position.copy(v.Chest.getWorldPosition(v3())); W.jacket.quaternion.copy(cw.quaternion);
  W.pine.visible = true; W.pine.position.copy(v.Jaw.getWorldPosition(v3()).add(M(0, -0.32, 0))); W.pine.rotation.set(0.0, 0, 0.15);
  W.cap.visible = false; clipBelow(W.cow, null);
}
function poseTallBath(t, u) {
  W.bathSet(TALL);
  const c = W.leadN; stand(c, W.tallFloor, 0); c.neck.rotation.x = -0.85; face(c, 'surprised', t, 0.6, { noBlink: true });
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(c, s, L2W(c, sd * 0.45, 1.45, 0.15), v3(sd, -0.5, 0), 1); }
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  // the cow at the rim drops the pineapple in
  const cw = W.cow, v = W.cowB; cw.visible = true; for (const b of Object.values(v)) b.quaternion.copy(b.userData.q0);
  cw.position.copy(L('bath', -1.55, 1.62, -1.2)); cw.rotation.set(0, Math.PI / 2, 0); v.Neck.rotateX(+(Q.get('tn') ?? 0.5)); v.Head.rotateX(+(Q.get('th') ?? 0.3)); cw.updateMatrixWorld(true);
  W.jacket.visible = true; W.jacket.position.copy(v.Chest.getWorldPosition(v3())); W.jacket.quaternion.copy(cw.quaternion);
  const d0 = T.out - 0.1, fk = clamp((t - d0) / 0.8), mouth = v.Jaw.getWorldPosition(v3()).add(M(0, -0.25, 0));
  W.pine.visible = true; W.pine.position.copy(mouth); W.pine.position.y -= 0.5 * 9.8 * Math.pow(Math.max(0, t - d0), 2) * S; W.pine.position.y = Math.max(W.pine.position.y, W.tallFloor.y + 0.02 * S); W.pine.rotation.set(fk * 2, 0, fk * 1.3);
  W.pine.position.x = lerp(mouth.x, W.tallFloor.x + 0.35 * S, fk); W.pine.position.z = lerp(mouth.z, W.tallFloor.z + 0.2 * S, fk);
  clipBelow(W.cow, null);
}
function poseVolcano(t, u) {
  const c = W.leadN, p = W.rideP(t), yaw = 0;
  // the pineapple as a sledge (on its side along the slope), the lead astride it, shower cap on
  W.sled.visible = true; W.sled.position.copy(p); W.sled.rotation.set(Math.PI / 2 - W.slope, yaw, 0, 'YXZ');
  stand(c, p.clone().add(M(0, 0.18, 0)), yaw); c.root.rotation.x = -W.slope * 0.4;
  c.legs.forEach((l, i) => { l.rotation.x = -1.35; l.rotation.z = (i ? -1 : 1) * 0.28 * W.sx; }); c.knee.forEach((k) => { k.rotation.x = 0.4; });
  const m = W.m.get(c); c.root.position.y = p.y + (0.38 * S) + m.legT - m.hip + 0.2;
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(c, s, L2W(c, sd * 0.55, 1.75, 0.1), v3(sd, 0, 0), 1); }
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  face(c, 'neutral', t, 0.3, { noBlink: true });
  W.lava.forEach((l) => { l.material.uniforms.uT.value = t; });
  W.embers.visible = true; W.embers.children.forEach((s, i) => { const a = ((t * (0.4 + hash(i) * 0.4) + hash(i + 1)) % 1); s.position.copy(p).add(M((hash(i + 2) - 0.5) * 14, a * 6 - 0.5, (hash(i + 3) - 0.5) * 12 - 2)); s.scale.setScalar((0.08 + 0.06 * hash(i + 4)) * S); s.material.opacity = Math.sin(Math.PI * a) * 0.9; });
}
function poseWedding(t, u) {
  const sh = W.shName;
  // the couple under the arch; the guests in the rows turn round; the lead arrives on the pineapple, stands, objects in a snorkel
  const g = W.groom, b = W.bride;
  stand(g, L('wedding', 0.75, 0, -3.55), -Math.PI / 2 + 0.25); W.bowtie.visible = true; W.bowtie.position.copy(g.neck.localToWorld(v3(0, -0.12 * S, 0.33 * S / QS))); W.bowtie.quaternion.copy(g.torso.getWorldQuaternion(new THREE.Quaternion()));
  stand(b, L('wedding', -0.75, 0, -3.55), Math.PI / 2 - 0.25); W.dressBride();
  const turn = smooth(T.wedding - 0.3, T.wedding + 0.3, t);
  W.guests.forEach((v, i) => { const p = W.guestP[i]; vPlace(v, p.p, lerp(Math.PI, p.yawBack, turn)); v.body('idle', t + i); v.face({ eyes: turn > 0.5 ? 'wide' : blinkEyes(t, i + 2) }); W.hats[i].visible = true; W.hats[i].position.copy(bonePos(v, 'Head').add(v3(0, W.hatY[i], 0))); W.hats[i].rotation.set(0, v.root.rotation.y, 0); });
  const c = W.leadN; W.cap2.visible = true;
  if (t < T.and12 - 0.05) {   // the skid in along the aisle on the pineapple, seated
    const k = easeOut(clamp((t - T.to12 + 0.05) / 1.1)); const p = L('wedding', 0, 0, 4.8 - (4.8 - W.stopZ) * k);
    W.sled.visible = true; W.sled.position.copy(p.clone().add(M(0, 0.0, 0))); W.sled.rotation.set(Math.PI / 2, 0, 0.35 * Math.sin(k * 9) * (1 - k), 'YXZ');
    stand(c, p, Math.PI); const m = W.m.get(c); c.legs.forEach((l, i) => { l.rotation.x = -1.35; l.rotation.z = (i ? -1 : 1) * 0.28 * W.sx; }); c.knee.forEach((kk) => { kk.rotation.x = 0.4; });
    c.root.position.y = p.y + 0.38 * S + m.legT - m.hip + 0.2; armsDown(c, 0.3);
    face(c, 'neutral', t, 0.3); W.placeCap(W.cap2, W.leadCapAt());
    W.dust.visible = k < 0.98; if (W.dust.visible) W.dust.children.forEach((s, i) => { const a = (k * 3 + hash(i)) % 1; s.position.copy(p).add(M((hash(i + 1) - 0.5) * 1.2, 0.1 + a * 0.4, 0.5 + a * 0.8)); s.scale.setScalar((0.15 + 0.3 * a) * S); s.material.opacity = 0.4 * (1 - a); });
    return;
  }
  W.dust.visible = false;
  // standing in the aisle: the snorkel, the raised hand
  const P0 = L('wedding', 0, 0, W.stopZ);
  W.sled.visible = sh !== 'slot'; W.sled.position.copy(P0.clone().add(M(0.5, 0, 0.6))); W.sled.rotation.set(Math.PI / 2, 0.4, 0, 'YXZ');
  stand(c, P0, Math.PI);
  W.snork.visible = true; c.root.updateMatrixWorld(true); W.snork.position.copy(c.head.localToWorld(W.snorkLocal.clone())); W.snork.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion()));
  W.placeCap(W.cap2, W.leadCapAt());
  face(c, 'neutral', t);
  if (sh === 'object') {
    const up = smooth(T.object - 0.15, T.object + 0.15, t); reach(c, W.rightSide, lp3(handOf(c, W.rightSide), L2W(c, -0.3, 2.25, 0.15), up), v3(-0.3, 0, 1), 1);
    // the groom drops the ring
    const r0 = T.object + 0.25, rk = Math.max(0, t - r0);
    reach(g, W.rightSide, L2W(g, -0.2, 1.15, 0.45), v3(0, -1, 0.3), 1);
    W.ringM.visible = true; const h = handOf(g, W.rightSide); W.ringM.position.copy(h).add(v3(0, -Math.min(0.5 * 9.8 * rk * rk, 1.05) * S, 0)); W.ringM.rotation.set(rk * 9, rk * 6, 0);
    g.neck.rotation.y = 0.5 * smooth(T.object, T.object + 0.3, t);
  } else W.ringM.visible = false;
  if (sh === 'bride' || sh === 'slot') {
    // she comes down the aisle and hands him a chrome toaster (the wrong sticker); he holds it in front of him
    const k = sh === 'slot' ? 1 : easeInOut(clamp((t - T.l13 + 0.1) / 1.2));
    stand(b, lp3(L('wedding', -0.75, 0, -3.55), L('wedding', 0.0, 0, W.stopZ - 0.72), Math.min(1, k * 1.2)), -0.25 - (1 - k) * 0.6); W.dressBride();
    const tp = lp3(L2W(b, 0, 1.0, 0.4), L2W(c, 0.05, 0.68, 0.4), smooth(0.7, 1, k));
    W.toast2.visible = true; W.toast2.position.copy(tp); W.toast2.rotation.set(0, Math.PI / 2, 0); W.toast2.updateMatrixWorld(true);
    const ends = [W.toast2.localToWorld(v3(0, 0.1 * S, 0.12 * S)), W.toast2.localToWorld(v3(0, 0.1 * S, -0.12 * S))];
    if (k < 0.95) { reach(b, W.leftSide, ends[0], v3(0, -1, 0.3), 1); reach(b, W.rightSide, ends[1], v3(0, -1, 0.3), 1); }
    if (k > 0.8) { reach(c, W.leftSide, W.toast2.localToWorld(v3(0.17 * S, 0.04 * S, 0)), v3(0.4, -1, 0), 1); }
    if (sh === 'slot') {
      const hv = smooth(T.l14, T.l14 + 0.4, t) * (1 - smooth(T.l15 - 0.2, T.l15 + 0.3, t));
      const above = W.toast2.userData.slotTop(0).add(M(0, 0.035 + 0.12 * (1 - hv), 0.05 + 0.25 * (1 - hv)));
      // the slice itself hangs over the slot (its bottom 0.1 m above it), the hand holds its top crust
      W.bread1.visible = true; W.bread1.position.copy(above).add(M(0, 0.064, 0)); W.bread1.rotation.set(0, Math.PI / 2, 0);
      reach(c, W.rightSide, W.bread1.position.clone().add(M(0, 0.07, 0.03)), v3(-0.3, -1, 0.2), 1);
      if (Q.get('probe')) console.warn('SLOT', t.toFixed(2), [W.bread1.position, handOf(c, W.rightSide), W.toast2.userData.slotTop(0)].map((p) => p.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' | '));
      face(c, t > T.l15 ? 'skeptic' : 'neutral', t);
    }
    face(b, 'neutral', t, 0.8);
    if (sh === 'slot') { b.root.visible = g.root.visible = false; W.gown.visible = W.veil.visible = W.bowtie.visible = false; }
  } else W.toast2.visible = false;
}
function poseKnight(t, u) {
  const kn = W.knight; stand(kn, L('castle', 0.55, 0, -0.75), 0.1);
  W.helmK.visible = true; kn.root.updateMatrixWorld(true); W.helmK.position.copy(kn.neck.localToWorld(W.helmLocal.clone())); W.helmK.quaternion.copy(kn.root.quaternion);
  const c = W.leadN; stand(c, L('castle', -0.35, 0, 0.15), Math.PI / 2 + 0.55);
  const t0 = T.l16, lift = smooth(t0 + 0.05, t0 + 0.3, t) * (1 - smooth(t0 + 1.0, t0 + 1.12, t)), post = smooth(t0 + 0.35, t0 + 0.95, t);
  W.helmK.userData.setVisor(lift);
  // the toaster from his hands into the visor opening
  W.helmK.updateMatrixWorld(true);
  const mouth = W.helmK.localToWorld(v3(0, -0.06 * S, 0.34 * S)), inside = W.helmK.localToWorld(v3(0, -0.04 * S, 0.0));
  const tp = post < 0.6 ? lp3(L2W(c, 0, 1.25, 0.5), mouth, post / 0.6) : lp3(mouth, inside, (post - 0.6) / 0.4);
  W.toastK.visible = post < 0.98; W.toastK.position.copy(tp); W.toastK.rotation.set(0, kn.root.rotation.y + Math.PI / 2, 0);
  reach(c, W.leftSide, W.helmK.localToWorld(v3(0.0, 0.1 * S, 0.33 * S)).lerp(L2W(c, 0.3, 1.0, 0.2), 1 - lift), v3(0.3, -1, 0.3), 1);
  if (W.toastK.visible) reach(c, W.rightSide, W.toastK.localToWorld(v3(-0.18 * S / 0.6, 0.06 * S / 0.6, 0)), v3(-0.3, -1, 0.3), 1);
  face(c, 'neutral', t);
  // the salute after the visor snaps shut
  const sal = smooth(t0 + 1.15, t0 + 1.35, t);
  if (sal > 0) reach(kn, W.rightSide, lp3(handOf(kn, W.rightSide), W.helmK.localToWorld(v3(-0.16 * S, 0.12 * S, 0.3 * S)), sal), v3(-1, 0.2, 0.3), 1);
}
function poseHome(t, u) {
  const k = clamp((t - T.l17) / (T.l18 - T.l17));
  toasterRoll(W.toast, W.case1, W.homePathA, W.homePathB, easeInOut(k) * 0.92, t);
  W.cottL.userData.door.rotation.y = -1.25;
  const c = W.leadN; stand(c, W.homeDoorStand, 0.25);
  reach(c, W.rightSide, W.homeDoorEdge(), v3(-0.2, -1, 0.3), 1);
  W.towel.visible = true; W.towel.position.copy(c.root.position); W.towel.rotation.set(0, c.root.rotation.y, 0);
  W.cap2.visible = true; W.placeCap(W.cap2, W.leadCapAt());
  face(c, t > T.back ? 'smug' : 'neutral', t);
}
function posePopup(t, u) {
  W.popT.visible = true; W.case2.visible = true;
  // the neighbour, small, in the slot: only his head shows; up like toast, then a nod
  const n = W.neigh, s0 = T.l18 + 0.75, k = easeOut(clamp((t - s0) / 0.22));
  stand(n, v3(), 0); n.root.scale.setScalar(W.popScale);
  n.torso.children.forEach((o) => { if (o !== n.neck) o.visible = false; }); n.arms.forEach((a) => { a.visible = false; }); n.legs.forEach((l) => { l.visible = false; });
  const slot = W.popT.userData.slotTop(0), hh = W.popHead;
  n.root.position.copy(slot).add(v3(0, -hh * 1.25 + (k * hh * 1.05), 0)).sub(v3(0, W.neckLocalY * W.popScale, 0));
  n.root.rotation.y = W.popT.rotation.y;   // the head square to the slot
  const nod = pulse(t, s0 + 0.45, 0.45); n.neck.rotation.x = 0.35 * nod;
  W.popT.userData.lever.position.y = (k > 0.05 ? 0.72 : 0.3) * T7.TOAST.H;
  clipBelow(n.root, slot.y - 0.005 * S);
  W.popFlash = t > s0 && t < s0 + 0.06;
}

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const env = { street: DAYE, desert: SANDE, wedding: DAYE, castle: DAYE, ship: SEAE, lighthouse: SEAE, cloud: CLOUDE, volcano: DUSKE, teal: TEALE }[W.set] || INE;
  applyEnv(ctx, env);
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) { c.root.visible = false; c.arms.forEach((a) => { a.visible = true; }); c.legs.forEach((l) => { l.visible = true; }); c.torso.children.forEach((o) => { o.visible = true; }); }
  for (const c of W.castClip) clipBelow(c, null);
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  W.bathSet(1);
  W.knight.head.visible = false;
  // indoor key lights
  if (W.set === 'living') { W.keyLv.intensity = 2200; } if (W.set === 'bath') W.keyBa.intensity = 2000; if (W.set === 'kitchen') W.keyKi.intensity = 2200;
  W.popFlash = false;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  { const lq = Q.get('lineup'); if (lq) {   // clothing check: every avatar in a row on the teal set (lineup=<yaw deg>[,seated])
      const [deg, seated] = lq.split(','); for (const v of W.villagers) v.root.visible = false; for (const o of W.props) o.visible = false; W.cow.visible = false;
      for (const s2 of Object.values(W.sets)) s2.visible = false; W.sets.teal.visible = true;
      W.cast.forEach((c, i) => { const x = (i - 4.5) * 0.75; if (seated) sit(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg), 0.45 * S); else stand(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg)); });
      if (Q.get('lineupDress')) { W.dressAstro(t); W.dressPhar(); W.dressBride(); }
      W.scene.updateMatrixWorld(true); frame(ctx, t, { name: 'lineup', pos: L('teal', 0, 1.0, 11.5), look: L('teal', 0, 0.75, 0), fov: 62 }, { steady: true, captionsOff: 0 }); return 'lineup'; } }
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // sky: the sea ring on the water sets, dusk on the volcano, the day ring elsewhere (and through the windows)
  W.skyDay.visible = !['ship', 'lighthouse', 'volcano'].includes(W.set); W.skySea.visible = ['ship', 'lighthouse'].includes(W.set); W.skyDusk.visible = W.set === 'volcano';
  W.skyDay.U.sea.value.set(W.set === 'cloud' ? '#e9eef6' : W.set === 'desert' ? '#e2c48c' : '#2d649e');
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, W.cast.filter((c) => c.root.visible).map((c) => c.avatar + ':' + c.root.position.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' '));
  // the role-swap pops: a one-frame ring + flash on the cut
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  let flash = 0, flashColor = '#ffffff';
  for (const [a, col] of [[W.pop1, '#ffe24a'], [W.pop2, '#ffe24a']]) {
    if (t >= a && t < a + 0.9 / 60) { flash = 1; flashColor = `radial-gradient(circle at 50% 42%, #ffffff 0 18%, ${col} 19% 30%, #ff5ab4 31% 44%, #3ad0ff 45% 100%)`; }
    const sw = K.remap(t, a, a + 0.5); if (sw > 0 && sw < 1) { K.setImpactTargetWorldPos(im, ctx.camera.position.clone().add(ctx.camera.getWorldDirection(v3()).multiplyScalar(10)), ctx.camera); iu.uShockwaveProgress.value = sw; iu.uShockwaveStrength.value = 0.045 * (1 - sw); }
  }
  if (W.popFlash) { flash = 0.25; flashColor = '#fff6dc'; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor, shadowSpan: ['living', 'bath', 'kitchen', 'teal'].includes(W.set) ? 25 : W.set === 'volcano' ? 90 : 45, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---- the clipping probe (clipchk=1): every visible cast vertex against the solid boxes this shot knows
function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = (W.clipBoxes[W.shName] || []).concat(W.clipBoxes['*'] || []);
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root]), ['cow', W.cow], ...W.villagers.map((v, i) => ['v' + i, v.root])].filter(([, r]) => vis(r));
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
  ctx = await initStage('ep769', { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'skeptic', 'focused', 'gasp', 'smug', 'surprised', 'pain', 'scared']);
  await loadVillagers(['rolf', 'bob', 'bianca', 'tangy', 'apollo', 'punchy']);
  await loadPF(['cow-base', 'toaster-0d6c5c', 'wooden-canoe-1d00c5', 'trombone-f9069e', 'pineapple-bb287a', 'castle-gatehouse-4ed5c6', 'pirate-galleon-2e9aea', 'suitcase-6c392f',
    'saguaro-cactus-6b27eb', 'old-lighthouse-48ca6c', 'rustic-wooden-ladder-a40b5f', 'large-coastal-boulder-a2cab1', 'farm-dog-723730', 'prickly-pear-cactus-57e065']);
  W.cowSrc = (await new GLTFLoader().loadAsync('/web/assets/polyfork/cow-base.glb')).scene;
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.leadN = mk(AV.street, true); W.neigh = mk(AV.street, false);
  W.leadP = mk(AV.soft, true); W.neighP = mk(AV.soft, false);
  W.pirate = mk(AV.emo, false); W.knight = mk(AV.emo, false); W.phar = mk(AV.tech, false); W.astro = mk(AV.egirl, true); W.bride = mk(AV.oldmoney, true); W.groom = mk(AV.rich, false);
  U.skinGlow = 0.1;
  W.cast = [W.leadP, W.leadN, W.neigh, W.neighP, W.pirate, W.knight, W.phar, W.astro, W.bride, W.groom];
  W.castClip = W.cast.map((c) => c.root);
  // pyjamas on the two soft-boy instances (their own materials)
  for (const c of [W.leadP, W.neighP]) { ownMats(c); const n = await repaint(c, PJ); if (n < 6) throw new Error('pyjamas: painted ' + n); }
  // the knight's armour: steel on every body part (his own head is hidden inside the helm)
  { ownMats(W.knight); const steel = new THREE.MeshStandardMaterial({ color: '#b9c1ca', metalness: 0.92, roughness: 0.32 });
    W.knight.root.traverse((o) => { if (o.isMesh) { let x = o; let inHead = false; while (x) { if (x === W.knight.head) inHead = true; x = x.parent; } if (!inHead) o.material = steel; } }); }
  // the astronaut's suit: white on every body part; her hair off under the helmet
  { ownMats(W.astro); const suit = new THREE.MeshStandardMaterial({ color: '#f2f2ef', roughness: 0.75 });
    W.astro.root.traverse((o) => { if (o.isMesh) { let x = o, inHead = false; while (x) { if (x === W.astro.head) inHead = true; x = x.parent; } if (!inHead) o.material = suit; } });
    hairOf(W.astro).forEach(({ o }) => { o.visible = false; }); }
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  // the groom's feathered crown off (a wedding suit, not a headdress): head items standing well above the head
  { const m = W.m.get(W.groom); let n = 0; hairOf(W.groom).forEach(({ o, b }) => { if (b.max.y > m.head.max.y + 0.12 * S || b.max.y - b.min.y > 0.45 * S) { o.visible = false; n++; } }); console.warn('groom hat items hidden', n); }
  { rs(W.leadP); W.leadP.root.position.set(0, 0, 0); W.leadP.root.updateMatrixWorld(true); W.sx = Math.sign(W.leadP.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} legT ${(m.legT / S).toFixed(2)} hip ${(m.hip / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)}`).join(' | '));
  W.props = [];
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const kp = async (kit, n, params, k, x, y, z, ry = 0, s = 1) => { const o = await part(kit, n, params, { x: ORG[k][0] + x, y, z: ORG[k][1] + z, ry, s }); W.sets[k].add(o); return o; };
  W.groundY = () => 0;

  // ---- STREET: the neighbour's cottage (door at x -1.55), the lead's (door at 7.95), a picket fence between, paths, trees
  { const k = 'street'; setG(k);
    const g = T7.groundPlane('grass', '#6fae4c', 80, 60); g.position.copy(at(k, 0, 0, 0)); W.sets[k].add(g);
    W.cottN = await kp('neighborhood', 'porch-front-cottage', { colorway: 'sage-cottage', dormer: true }, k, 0, 0, -8);
    W.cottL = await kp('neighborhood', 'porch-front-cottage', { colorway: 'sand-cottage' }, k, 9.5, 0, -8);
    for (const c of [W.cottN, W.cottL]) { let d = null; c.traverse((o) => { if (o.name === 'door' && !d) d = o; }); c.userData.door = d || new THREE.Object3D(); }
    for (const z of [-2.0, 2.0]) { await kp('neighborhood', 'front-walk-path-run', {}, k, -1.55, 0, z); await kp('neighborhood', 'front-walk-path-run', {}, k, 7.95, 0, z); }
    for (const z of [-2.9, 1.1]) await kp('neighborhood', 'picket-fence-run', { piece: 'straight' }, k, 0.9, 0, z, Math.PI / 2);
    for (const x of [-6, -2, 2, 6, 10, 14]) await kp('neighborhood', 'sidewalk-slab-tile', {}, k, x, 0, 4.6);
    await kp('neighborhood', 'ornamental-front-yard-tree', {}, k, -5.2, 0, -1.5);
    await kp('neighborhood', 'ornamental-front-yard-tree', { colorway: 'nursery-lime' }, k, 13.2, 0, -1.0);
    for (const [x, z] of [[-3.1, -3.4], [6.3, -3.4]]) await kp('neighborhood', 'trimmed-foundation-shrub', {}, k, x, 0, z);
    await kp('neighborhood', 'two-storey-family-house', { colorway: 'harbor-blue' }, k, -11, 0, -9);
    await kp('neighborhood', 'two-storey-family-house', {}, k, 20, 0, -9);
    W.doorStand = at(k, -0.75, 0.07, -3.95); W.doorEdge = () => { W.cottN.updateMatrixWorld(true); return W.cottN.userData.door.localToWorld(v3(1.1, 1.05, 0.06)); };
    W.pathA = at(k, -1.55, 0.08, -1.0); W.pathB = at(k, -1.55, 0.08, -3.6);
    W.homeDoorStand = at(k, 8.75, 0.07, -3.95); W.homeDoorEdge = () => { W.cottL.updateMatrixWorld(true); return W.cottL.userData.door.localToWorld(v3(1.1, 1.05, 0.06)); };
    W.homePathA = at(k, 7.95, 0.08, -0.6); W.homePathB = at(k, 7.95, 0.08, -3.6); }

  // ---- LIVING ROOM
  { const k = 'living'; setG(k);
    const r = T7.roomShell({ w: 5, d: 4.4, h: 2.8, wall: '#efe3cf', floor: '#b98d62', win: { x0: -1.9, x1: -0.5, y0: 0.9, y1: 2.2 } }); r.position.copy(at(k)); W.sets[k].add(r);
    await kp('openplan', 'living-sofa', { colorway: 'sage-linen' }, k, 1.2, 0, -1.6);
    await kp('openplan', 'floor-lamp', {}, k, 2.1, 0, -1.8);
    await kp('openplan', 'area-rug', { colorway: 'oat-terracotta' }, k, 0, 0, -0.2);
    await kp('openplan', 'framed-art', {}, k, 1.2, 1.5, -2.17);
    await kp('openplan', 'floor-houseplant', {}, k, -2.1, 0, -1.7);
    W.keyLv = new THREE.SpotLight('#ffe2bc', 0, 60, 0.85, 0.6, 1.4); W.keyLv.position.copy(at(k, 1.8, 2.6, 1.8)); W.keyLv.target.position.copy(at(k, 0, 0.9, -0.3)); W.keyLv.castShadow = true; W.keyLv.shadow.mapSize.set(2048, 2048); W.keyLv.shadow.bias = -0.0004; scene.add(W.keyLv, W.keyLv.target); }
  W.board = prop(T7.ironingBoard()); W.board.scale.multiplyScalar(0.8);
  W.iron = prop(T7.iron()); W.iron.scale.multiplyScalar(0.85); W.las = prop(T7.lasagne()); W.steam = prop(T7.puffs(14, '#ffffff', 0.4));
  W.cheese = prop(new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 1, 6), new THREE.MeshStandardMaterial({ color: '#ffd86a', roughness: 0.5 })));

  // ---- TEAL backdrop
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }

  // ---- SHIP: the galleon on the sea, the deck height from a ray
  { const k = 'ship'; setG(k);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000 * S, 3000 * S), new THREE.MeshStandardMaterial({ color: '#2f6f96', roughness: 0.25, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.copy(at(k, 0, 0, 0)); W.sets[k].add(sea);
    W.ship = pfAt('pirate-galleon-2e9aea', k, 0, -1.4, 0); W.ship.updateMatrixWorld(true);
    const rayY = (obj, x, z) => { const r = new THREE.Raycaster(v3(x, 200 * S, z), v3(0, -1, 0)); const ms = []; obj.traverse((o) => { if (o.isMesh) ms.push(o); }); const h = r.intersectObjects(ms, false)[0]; return h ? h.point.y : 0; };
    const bb = new THREE.Box3().setFromObject(W.ship); console.warn('galleon', bb.min.toArray().map((x) => (x / S).toFixed(1)), bb.max.toArray().map((x) => (x / S).toFixed(1)));
    let wheel = null; W.ship.traverse((o) => { if (o.name === 'wheel') wheel = o; }); const wp = wheel ? wheel.getWorldPosition(v3()) : at(k, 0, 0, -10);
    // the waist (main deck) is at 3.8 m on the model between z -1.5 and 1.5, the quarterdeck 6.4 m from z -6 aft (probe769e.mjs)
    W.deck = { x: 0, z: 0.2, y: 3.8 - 1.4 };
    W.sternP = at(k, -1.45, 6.4 - 1.4, -10.2); W.sternYaw = -Math.PI / 2; void rayY; void wp;
    console.warn('deck', JSON.stringify(W.deck), 'wheel z', ((wp.z - at(k).z) / S).toFixed(2), 'stern y', (W.sternP.y / S).toFixed(2)); }

  // ---- LIGHTHOUSE on a rock
  { const k = 'lighthouse'; setG(k);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000 * S, 3000 * S), new THREE.MeshStandardMaterial({ color: '#2f6f96', roughness: 0.25, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.copy(at(k, 0, -0.9, 0)); W.sets[k].add(sea);
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(9 * S, 11 * S, 2 * S, 14), new THREE.MeshStandardMaterial({ color: '#7d7a72', roughness: 0.95, flatShading: true })); rock.position.copy(at(k, 0, -1.0, 0)); rock.receiveShadow = true; W.sets[k].add(rock);
    for (let i = 0; i < 7; i++) { const b = pfAt('large-coastal-boulder-a2cab1', k, Math.cos(i) * 9, -0.6, Math.sin(i) * 9 - 1, { ry: i, s: 1.4 }); void b; }
    W.rockY = 0;
    W.lhouse = pfAt('old-lighthouse-48ca6c', k, 0, 0, -1.5); W.lhouse.updateMatrixWorld(true);
    const lb = new THREE.Box3().setFromObject(W.lhouse); console.warn('lighthouse', lb.min.toArray().map((x) => (x / S).toFixed(1)), lb.max.toArray().map((x) => (x / S).toFixed(1)));
    W.lhTopY = lb.max.y; W.lhR = (lb.max.x - lb.min.x) / 2;
    const winY = lb.min.y + (lb.max.y - lb.min.y) * 0.8;
    // the lamp room (radius ~0.7 m at 10.2-11 m, the gallery at 9.5 m: probe769f.mjs); the hatch opens on its front
    void winY; W.shut = T7.shutter(); W.shut.position.copy(at(k, -0.45, 10.55, -1.5 + 0.86)); W.sets[k].add(W.shut);
    W.lhWin = at(k, 0.0, 10.2, -1.5 + 0.98);
    W.lhHand = W.lhWin.clone(); }
  W.lhRope = prop(T7.rope(1)); W.lhTrom = prop(pf('trombone-f9069e', {}));

  // ---- DESERT: sand, dunes, the cactus, the canoe; the pyramid and the ladder further on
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
    W.canoeBow = at(k, 0.47, 0, 0.3); W.canoeBow.y = ry(W.canoeBow.x, W.canoeBow.z);
    console.warn('canoe floor', (W.canoeFloorY / S).toFixed(3), 'bow', (W.canoeBow.y / S).toFixed(3));
    W.pyr = T7.pyramid(34, 14, 1.25); W.pyr.position.copy(at(k, 40, 0, -40)); W.sets[k].add(W.pyr); W.pyr.updateMatrixWorld(true);
    W.pySlot = W.pyr.localToWorld(W.pyr.userData.slotP.clone().multiplyScalar(S)); W.pyDoor = W.pyr.localToWorld(W.pyr.userData.doorP.clone().multiplyScalar(S)); }
  W.trom = prop(pf('trombone-f9069e', {})); W.tromK = prop(pf('trombone-f9069e', {}));
  W.ladder = prop(pf('rustic-wooden-ladder-a40b5f', {})); { const b = new THREE.Box3().setFromObject(W.ladder); W.ladH = (b.max.y - b.min.y) / S; W.ladRung = 0.3; console.warn('ladder m', W.ladH.toFixed(2), ((b.max.x - b.min.x) / S).toFixed(2), ((b.max.z - b.min.z) / S).toFixed(2)); }

  // ---- BATH: a tiled room, the bath against the back wall, foam; the tall-bath version scales the bath and foam
  { const k = 'bath'; setG(k);
    const r = T7.roomShell({ w: 6.4, d: 3.8, h: 2.7, wall: '#bfe0ea', floor: '#e9e4dc', tiles: true, floorKind: 'tile', win: { x0: 0.6, x1: 1.5, y0: 1.3, y1: 2.2 } }); r.position.copy(at(k)); W.sets[k].add(r);
    W.bath = await kp('openplan', 'bath', { colorway: 'chalk-white', install: 'rolltop', fill: 0.0 }, k, 0, 0, -1.2);
    await kp('openplan', 'towel-rail', {}, k, -1.4, 0, -1.85);
    await kp('openplan', 'vanity-basin', { colorway: 'chalk-white' }, k, 1.45, 0, -1.6);
    W.bath.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(W.bath); W.bathBox = bb; W.waterY = bb.min.y + (bb.max.y - bb.min.y) * 0.72;
    console.warn('bath', bb.min.toArray().map((x) => (x / S).toFixed(2)), bb.max.toArray().map((x) => (x / S).toFixed(2)));
    W.foam = T7.foam(1.45, 0.52, 190, 1); W.foam.position.copy(at(k, 0, 0, -1.2)); W.foam.position.y = W.waterY - 0.03 * S; W.sets[k].add(W.foam);
    W.foamTall = T7.foam(1.45, 0.52, 140, 7); W.sets[k].add(W.foamTall); W.foamTall.visible = false;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * S, 0.56 * S), new THREE.MeshStandardMaterial({ color: '#cfe8f0', roughness: 0.15, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.position.copy(at(k, 0, 0, -1.2)); water.position.y = W.waterY - 0.02 * S; W.sets[k].add(water); W.water = water;
    W.bathSet = (sy) => { W.stool.visible = sy !== 1; W.bath.scale.set(S, S * sy, S); W.foam.visible = sy === 1; W.water.visible = sy === 1; W.foamTall.visible = sy !== 1; if (sy !== 1) { W.foamTall.position.copy(at(k, 0, 0, -1.2)); W.foamTall.position.y = W.bathBox.min.y + 0.16 * S; } };
    W.cowSeat = at(k, -0.4, 0, -1.2); W.cowSeat.y = W.bathBox.min.y + 0.18 * S;
    W.leadBathP = at(k, 0.15, 0, -1.4); W.leadBathY = W.bathBox.min.y + 0.12 * S;
    W.tallFloor = at(k, 0.0, 0, -1.2); W.tallFloor.y = W.bathBox.min.y + 0.08 * S * TALL;
    W.stool = T7.wrap((m) => { const wd = new THREE.MeshStandardMaterial({ color: '#b07a4a', roughness: 0.8 }); const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.62, 0.7), wd); b.position.y = 0.81; b.castShadow = b.receiveShadow = true; m.add(b); }); W.stool.position.copy(at(k, -1.55, 0, -1.2)); W.sets[k].add(W.stool);
    W.keyBa = new THREE.SpotLight('#fff1dc', 0, 60, 0.9, 0.6, 1.4); W.keyBa.position.copy(at(k, -1.2, 2.5, 1.4)); W.keyBa.target.position.copy(at(k, 0, 0.8, -1.2)); W.keyBa.castShadow = true; W.keyBa.shadow.mapSize.set(2048, 2048); W.keyBa.shadow.bias = -0.0004; scene.add(W.keyBa, W.keyBa.target); }

  // ---- KITCHEN: an island in front of a run of cabinets
  { const k = 'kitchen'; setG(k);
    const r = T7.roomShell({ w: 5, d: 4.2, h: 2.7, wall: '#f4ead8', floor: '#9c7a58', win: { x0: -0.7, x1: 0.7, y0: 1.2, y1: 2.15 } }); r.position.copy(at(k)); W.sets[k].add(r);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) { await kp('openplan', 'base-cabinet-run', { colorway: 'sage-fitted', bay: x === 0.5 ? 'drawers' : 'doors' }, k, x, 0, -1.8); await kp('openplan', 'worktop-run', {}, k, x, 0, -1.8); }
    for (const x of [-1.5, 1.5]) await kp('openplan', 'wall-cabinet-run', { colorway: 'sage-fitted' }, k, x, 1.5, -1.95);
    await kp('openplan', 'kitchen-island', { colorway: 'sage-fitted' }, k, 0, 0, 0);
    await kp('openplan', 'pendant-light', {}, k, 0, 2.7, 0);
    await kp('openplan', 'fridge-freezer', {}, k, 2.2, 0, -1.75);
    W.isl = at(k, 0, 0, 0);
    W.keyKi = new THREE.SpotLight('#ffe2bc', 0, 60, 0.85, 0.6, 1.4); W.keyKi.position.copy(at(k, 1.6, 2.6, 1.6)); W.keyKi.target.position.copy(at(k, 0, 0.9, 0)); W.keyKi.castShadow = true; W.keyKi.shadow.mapSize.set(2048, 2048); W.keyKi.shadow.bias = -0.0004; scene.add(W.keyKi, W.keyKi.target); }
  W.roomLights = [W.keyLv, W.keyBa, W.keyKi];
  W.butter = prop(T7.butter()); W.knife = prop(T7.knife());
  W.smear = prop(new THREE.Mesh(new THREE.BoxGeometry(1.0 * S, 0.004 * S, 0.05 * S).translate(0.5 * S, 0, 0), new THREE.MeshStandardMaterial({ color: '#ffe07a', roughness: 0.3, transparent: true, opacity: 0.75 })));

  // ---- CLOUD
  { const k = 'cloud'; setG(k); const c = T7.cloud(); c.position.copy(at(k)); W.sets[k].add(c);
    for (let i = 0; i < 8; i++) { const c2 = T7.cloud(30, 9, 6); c2.position.copy(at(k, (hash(i) - 0.5) * 120, -14 - hash(i + 1) * 20, -40 - hash(i + 2) * 80)); c2.scale.setScalar(1.5 + hash(i + 3)); W.sets[k].add(c2); } }

  // ---- VOLCANO at dusk: the run down its south side (toward +z), lava either side
  { const k = 'volcano'; setG(k); const v = T7.volcano(); v.position.copy(at(k)); W.sets[k].add(v);
    W.lava = [T7.lavaRiver(0, -3.2), T7.lavaRiver(0, 3.4), T7.lavaRiver(0.5, 0), T7.lavaRiver(-0.6, 1)]; W.lava.forEach((l) => { l.position.copy(at(k)); W.sets[k].add(l); });
    const g = T7.groundPlane('sand', '#4a3530', 1200, 1200); g.position.copy(at(k, 0, -0.05, 0)); W.sets[k].add(g);
    const V = T7.VOLC; W.slope = Math.atan(V.H * 0.85 / (V.R - V.crater) * 1.0);
    W.rideP = (t) => { const k2 = clamp((t - T.l12) / Math.max(1, T.to12 - T.l12)); const r = lerp(30, 42, k2); return at('volcano', 0, V.H * Math.pow(clamp((V.R - r) / (V.R - V.crater)), 0.85), r); }; }
  W.embers = prop(T7.puffs(40, '#ffae4a', 0.9)); W.embers.children.forEach((s) => { s.material.blending = THREE.AdditiveBlending; s.material.toneMapped = false; s.material.color.setRGB(3, 1.4, 0.4); });
  W.sled = prop(pf('pineapple-bb287a', { s: 2.6 }));

  // ---- WEDDING: lawn, arch, runner, chairs, guests
  { const k = 'wedding'; setG(k);
    const g = T7.groundPlane('grass', '#6fae4c', 200, 200); g.position.copy(at(k)); W.sets[k].add(g);
    const a = T7.weddingArch(); a.position.copy(at(k, 0, 0, -4.1)); W.sets[k].add(a);
    const run = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * S, 10 * S), new THREE.MeshStandardMaterial({ color: '#fbf6f0', roughness: 0.9 })); run.rotation.x = -Math.PI / 2; run.position.copy(at(k, 0, 0.01, 1.0)); W.sets[k].add(run);
    for (let r = 0; r < 5; r++) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const ch = T7.weddingChair(); ch.position.copy(at(k, s * (1.05 + j * 0.6), 0, -1.9 + r * 1.1)); ch.rotation.y = Math.PI; W.sets[k].add(ch); }
    for (const [x, z] of [[-6, -8], [6, -9], [-9, 2], [9, 3]]) await kp('neighborhood', 'ornamental-front-yard-tree', {}, k, x, 0, z);
    for (const x of [-3.6, -2.4, 2.4, 3.6]) await kp('neighborhood', 'trimmed-foundation-shrub', { shape: 'hydrangea' }, k, x, 0, -4.4); }
  W.stopZ = -2.55;
  W.guests = ['bob', 'bianca', 'tangy', 'apollo'].map((id) => makeVillager(id, { unit: W.m.get(W.leadP).h * 0.8 }));
  W.guests.forEach((v) => { scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); });
  W.guestP = [[-1.35, -0.2, -0.9], [1.35, 0.3, 0.9], [-1.95, 0.9, -0.7], [1.95, 1.4, 0.7]].map(([x, z, yb]) => ({ p: L('wedding', x, 0, z), yawBack: Math.PI + Math.PI * 0.85 * Math.sign(yb) * -1 + yb }));
  W.hats = [T7.hat('top', '#20202a'), T7.hat('fascinator', '#e84a8a'), T7.hat('sun', '#f2d36b'), T7.hat('top', '#3a4c8a')].map(prop);
  W.hatY = W.guests.map((v) => v.height * 0.32);
  W.bowtie = prop(T7.bowTie()); W.ringM = prop(T7.ring());
  W.veil = prop(T7.veil());
  { const b = W.bride, m = W.m.get(b); W.gown = prop(T7.gown(m.hip / S + 0.08, 0.24, 0.6));
    W.dressBride = () => { b.root.updateMatrixWorld(true); W.gown.visible = W.veil.visible = true; W.gown.position.copy(b.root.position); W.gown.rotation.set(0, b.root.rotation.y, 0);
      W.veil.position.copy(b.head.localToWorld(v3(0, (m.head.max.y - m.neckY) * 0.86 / QS, -0.05 * S))); W.veil.quaternion.copy(b.head.getWorldQuaternion(new THREE.Quaternion())); b.legs.forEach((l) => { l.visible = false; }); }; }
  W.snork = prop(T7.snorkelMask()); W.dust = prop(T7.puffs(16, '#f4efe2', 0.4));
  W.toast2 = prop(T7.toaster({ wheels: false, sticker: 'wrong' })); W.bread1 = prop(T7.bread());
  W.heldToaster = () => W.toast2.position.clone();

  // ---- CASTLE
  { const k = 'castle'; setG(k); const g = T7.groundPlane('grass', '#6aa34a', 200, 200); g.position.copy(at(k)); W.sets[k].add(g);
    const gate = pfAt('castle-gatehouse-4ed5c6', k, 0, 0, -3.6, { s: 1.0 }); void gate;
    const path = T7.groundPlane('cobble', '#a59c8c', 3, 12); path.position.copy(at(k, 0, 0.01, 1.5)); W.sets[k].add(path); }
  W.helmK = prop(T7.knightHelm()); W.toastK = prop(T7.toaster({ wheels: false, sticker: 'wrong' })); W.toastK.scale.setScalar(0.6);
  { const m = W.m.get(W.knight); W.helmLocal = v3(0, (m.head.min.y + m.head.max.y) / 2 / QS - m.neckY / QS + 0.0, 0.02 * S); }

  // ---- POPUP (the kitchen island again): the toaster, the suitcase
  W.popT = prop(T7.toaster({ wheels: true, sticker: 'mine' })); W.popT.position.copy(at('kitchen', -0.1, 0.9, 0.1)); W.popT.rotation.y = 0.25;
  W.case2 = prop(pf('suitcase-6c392f', { s: 0.42 })); W.case2.position.copy(at('kitchen', 0.25, 0.9, 0.12)); W.case2.rotation.y = 0.1;
  { const n = W.neigh, m = W.m.get(n); W.popScale = 0.17; W.neckLocalY = m.neckY; W.popHead = (m.head.max.y - m.neckY) * W.popScale; }

  // ---- props shared across sets
  W.toast = prop(T7.toaster({ wheels: true, sticker: 'mine' })); W.case1 = prop(pf('suitcase-6c392f', { s: 0.42 * 1.6 }));
  W.toast.scale.multiplyScalar(1.6);   // the street toaster a size up so it reads in the wide frames
  W.breads = [prop(T7.bread()), prop(T7.bread())]; W.keyring = prop(T7.keys());
  W.bag1 = prop(T7.sleepingBag(W.m.get(W.pirate).neckY / S - 0.02, 0.34)); W.carry = new THREE.Group(); scene.add(W.carry);
  W.pHat = prop(T7.pirateHat()); W.patch = prop(T7.eyePatch());
  { const m = W.m.get(W.pirate); W.pirHatY = (m.head.max.y - m.neckY) / QS * 0.92 - 0.6 * 0; W.patchLocal = v3(0.17 * S / QS * 0.5, (m.head.min.y + m.head.max.y) / 2 / QS - m.neckY / QS + 0.05 * S, 0.32 * S); }
  W.mic = prop(T7.microphone()); W.paper = prop(T7.newspaper()); W.paper.scale.multiplyScalar(0.7); W.pine = prop(pf('pineapple-bb287a', {}));
  // the cow (rigged): rest pose of every bone kept; the shower cap; a varsity vest for "his outfit"
  { const g = SkeletonUtils.clone(W.cowSrc); g.scale.setScalar(S * COWK); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); W.cow = prop(g); W.cowB = {};
    g.traverse((b) => { if (b.isBone) { W.cowB[b.name] = b; b.userData.q0 = b.quaternion.clone(); } });
    W.cowCapAt = () => { W.cow.updateMatrixWorld(true); const h = W.cowB.Head, y = W.cow.rotation.y, f = v3(Math.sin(y), 0, Math.cos(y)); return { p: h.getWorldPosition(v3()).add(M(0, 0.22 * COWK, 0)).addScaledVector(f, -0.06 * S * COWK), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, y, 0)), s: 0.95 }; };
    W.cowMouth = () => { W.cow.updateMatrixWorld(true); return W.cowB.Jaw.getWorldPosition(v3()); };
    W.cowPaperAt = () => { W.cow.updateMatrixWorld(true); const y = W.cow.rotation.y; return W.cowB.Head.getWorldPosition(v3()).add(M(0, -0.45, 0)).addScaledVector(v3(Math.sin(y), 0, Math.cos(y)), 0.34 * S); }; }
  W.cap = prop(T7.showerCap(0.24, 0.17, 0.26)); W.cap2 = prop(T7.showerCap(0.26, 0.2, 0.27));
  W.placeCap = (cap, a) => { cap.position.copy(a.p); cap.quaternion.copy(a.q); cap.scale.setScalar(a.s || 1); };
  { const m = W.m.get(W.leadN); W.leadCapAt = () => { const c = W.leadN; c.root.updateMatrixWorld(true); return { p: c.neck.localToWorld(v3(0, (m.head.max.y - m.neckY) / QS - CAPD * S / QS, 0)), q: c.head.getWorldQuaternion(new THREE.Quaternion()), s: CAPS }; }; }
  W.jacket = prop(T7.wrap((mm) => { const red = new THREE.MeshStandardMaterial({ color: '#c8323c', roughness: 0.6 }); const sl = new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.6 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.75, 24, 1, true), red); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.92); b.material.side = THREE.DoubleSide; mm.add(b);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 8, 30), sl); r.position.z = s * 0.37; r.scale.set(1, 0.92, 1); mm.add(r); } })); W.jacket.scale.multiplyScalar(COWK);
  // the pharaoh's dress, the astronaut's
  W.nemes = prop(T7.nemes()); W.shades = prop(T7.sunglasses());
  { const ph = W.phar, m = W.m.get(ph), hair = hairOf(ph); W.dressPhar = () => { ph.root.updateMatrixWorld(true); hair.forEach(({ o }) => { o.visible = false; }); const cy = (m.head.min.y + m.head.max.y) / 2;
      W.nemes.position.copy(ph.neck.localToWorld(v3(0, (cy - m.neckY) / QS + 0.12 * S / QS, 0))); W.nemes.quaternion.copy(ph.head.getWorldQuaternion(new THREE.Quaternion()));
      W.shades.position.copy(ph.neck.localToWorld(v3(0, (cy - m.neckY) / QS + 0.03 * S / QS, 0.2 * S / QS))); W.shades.quaternion.copy(W.nemes.quaternion); }; }
  W.helm = prop(T7.astroHelmet(0.34)); W.pack = prop(T7.astroPack()); W.panel = prop(T7.chestPanel());
  { const a = W.astro, m = W.m.get(a); W.astroHead = () => { a.root.updateMatrixWorld(true); return a.neck.localToWorld(v3(0, ((m.head.min.y + m.head.max.y) / 2 - m.neckY) / QS, 0)); };
    W.dressAstro = () => { W.helm.visible = W.pack.visible = W.panel.visible = true; const q = a.torso.getWorldQuaternion(new THREE.Quaternion()); W.helm.position.copy(W.astroHead()); W.helm.quaternion.copy(a.head.getWorldQuaternion(new THREE.Quaternion()));
      W.pack.position.copy(a.torso.localToWorld(v3(0, 0.45 * S / QS, -0.3 * S / QS))); W.pack.quaternion.copy(q); W.panel.position.copy(a.torso.localToWorld(v3(0, 0.42 * S / QS, 0.19 * S / QS))); W.panel.quaternion.copy(q); }; }
  W.sneezePuff = prop(T7.puffs(10, '#ffffff', 0.5));
  W.towel = prop(T7.towel(W.m.get(W.leadN).hip / S, 0.27));
  W.snorkLocal = (() => { const m = W.m.get(W.leadN); return v3(0, ((m.head.min.y + m.head.max.y) / 2 - m.neckY) / QS + 0.02 * S, 0.3 * S); })();
  // villagers: the fisher (ship), the dog walker (frame 0)
  const VH = W.m.get(W.leadP).h * 0.8;
  const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); return v; };
  W.fisher = mv('rolf'); W.walker = mv('punchy');
  W.villagers = [W.fisher, W.walker, ...W.guests];
  W.rod = prop(T7.fishingRod()); W.dog = prop(pf('farm-dog-723730', {}));
  W.props.push(W.cow);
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
  W.pl = installPonlai(ctx, { key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  if (Q.get('halo') !== '1') {   // no halo round silhouettes: the edge-aware local-tone base (ep764 / ep768)
    const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) throw new Error('ep769: local tone patch did not apply');
    m.needsUpdate = true;
  }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // ---- clipping boxes per shot (world): seats / floors / slots the cast must stay out of
  const bx = (name, obj, shrink = 0.03, skip) => { const b = new THREE.Box3().setFromObject(obj); b.expandByScalar(-shrink * S); return { name, lo: b.min, hi: b.max, skip }; };
  W.clipBoxes = { '*': [] };
  W.shots = shots();
  W.pop1 = W.shots.find((s) => s.name === 'swap1').t0(); W.pop2 = W.shots.find((s) => s.name === 'swap2').t0();
  W.clipBoxes.iron = [bx('board', W.board, 0.0)];
  W.clipBoxes.knight = [];
  window.__ep769 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, renderAt, 1.0, T);
}
