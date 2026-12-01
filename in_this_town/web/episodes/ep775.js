// ep775 UNH-015 "You Need the Toilet During a Maths Test" (crash-sandbox stories/scripts/UNH-015_you_need_the_toilet_during_a_maths_test.md;
// 105 words, 32.4 s, a RelatableDZack-style skit, no music): the maths test, the raised hand (a mistake); the rain cloud
// stapled to the hall monitor; the photocopier ridden down the corridor until the end wall bursts into the sea; detention on
// the sea floor run by an octopus in a tie; the eight-round arm-wrestle (lost); the pop: you are now a submarine (the lead's
// head on it); the rise through the light shafts; the breach through the turf of a medieval joust between charging knights;
// the dragon on the royal stand; the pillow fight (feather blizzard lit by the dragon's fire); the hall pass in its claws; the
// pop back; the lone toilet door on the moon, Earth behind; the lead and the dragon in helmets walking to it.
// The narrator is Liam (ElevenLabs, eleven-v4; tools/ep775/narr.py), each picture cut on its word. Models: Sketchfab CC-BY
// (octopus, dragon, submarine, stapler, diving helmet, pillow, Earth, lance) and Polyfork CC-BY (photocopier, fish, sea life,
// shields, banners, tents, horse), credits in web/assets/polyfork/LICENCE_ep775.md; props and effects in engine/toilet775.js.
// Cast: trendy R15 avatars; villagers only as cameo extras (the class, the joust crowd).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, smooth, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as SC from '../engine/school771.js';
import * as T5 from '../engine/toilet775.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep775';
const qn = (k, d) => +(Q.get(k) ?? d);
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const QS = 0.93;
const AV = { lead: 'farm_trend_rich_boy', teach: 'farm_trend_oldmoney_girl', mon: 'farm_trend_kawaii_girl', p1: 'farm_trend_tech_boy', p2: 'farm_trend_y2k_girl', k1: 'farm_trend_emo_boy', k2: 'farm_trend_street_boy' };

// ---- light
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.1, contrast: 1.05, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const CLASSE = { ...BASE, ...P({ sunColor: '#ffe6c0', hemiSky: '#dfe9ff', hemiGround: '#7a6650' }), sunDir: v3(-0.8, 0.52, 0.32), sunI: qn('csun', 3.4), hemiI: qn('chem', 0.42), amb: 0.05, envI: 0.3, bounce: 0.35, exposure: qn('cx', 0.82) };
const HALLE = { ...BASE, ...P({ hemiSky: '#f2efe6', hemiGround: '#6a6258' }), sunI: 0.0, hemiI: qn('hhem', 0.95), amb: 0.06, envI: 0.3, bounce: 0.3, exposure: qn('hx', 0.78) };
const TEALE = { ...BASE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74', sunColor: '#fff2dc' }), hemiI: 0.6, amb: 0.1, sunI: 2.4, sunDir: v3(0.55, 0.85, 0.75), saturation: 1.08, envI: 0.4, bounce: 0.4, exposure: 1.0 };
const SEAE = { ...BASE, ...P({ top: '#0d6f8a', horizon: '#127f96', haze: qn('seahz', 0) ? '#0e5a72' : '#0f6680', sunColor: '#d6f6ff', hemiSky: '#8fe2f0', hemiGround: '#1c4a55', caus: '#c8f6ff' }),
  sunDir: v3(0.25, 1, 0.3), sunI: qn('ssun', 2.6), hemiI: qn('shem', 0.8), amb: 0.08, envI: 0.35, bounce: 0.3, exposure: qn('sx', 1.0), fogNear: qn('sfn', 4) * S, fogFar: qn('sff', 30) * S, saturation: 1.05, causI: qn('scaus', 0) };
const JOUSTE = { ...BASE, ...P({ top: '#2f7fe0', horizon: '#bfe2fa', haze: '#cfe6f4', sunColor: '#fff1d8', hemiSky: '#cfe7ff', hemiGround: '#5f7a3c' }),
  sunDir: v3(0.55, 0.75, 0.55), sunI: qn('jsun', 3.2), hemiI: qn('jhem', 0.8), amb: 0.08, envI: 0.45, bounce: 0.4, exposure: qn('jx', 0.95), fogNear: 60 * S, fogFar: 420 * S, saturation: 1.12 };
const MOONE = { ...BASE, ...P({ top: '#02030a', horizon: '#0a1230', haze: '#070b20', sunColor: '#fffaf0', hemiSky: '#3a3f4a', hemiGround: '#6a6862' }),
  sunDir: v3(-0.75, 0.42, 0.5), sunI: qn('msun', 3.6), hemiI: qn('mhem', 0.22), amb: 0.03, envI: 0.25, bounce: 0.45, exposure: qn('mx', 1.0), fogNear: 9000, fogFar: 20000, saturation: 1.0 };
const ENVS = { class: CLASSE, hall: HALLE, teal: TEALE, sea: SEAE, joust: JOUSTE, moon: MOONE };
const KEYS = { class: qn('kcl', 0.27), hall: qn('kha', 0.16), teal: 0.2, sea: qn('kse', 0.17), joust: qn('kjo', 0.22), moon: qn('kmo', 0.18) };
const SHOTX = { defeat: qn('xdf', 0.9), pop: qn('xpo', 0.94), moon: qn('xmo', 1.35), walk: qn('xwa', 1.3) };   // per-shot exposure (bright.py trims)
const SHOTK = {};
const RIM = { warm: ['#ffd7a8', 1.1], cool: ['#cfe0ff', 1.0], sea: ['#9fe8ff', 1.4], moon: ['#cfd8ff', 1.6] };

// ---- the sets (metres); only the shot's set is shown
const ORG = { class: [0, 0], hall: [300, 0], sea: [600, 0], joust: [900, 0], moon: [1200, 0], teal: [1500, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);

// ---- helpers (ep771's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.root.rotation.order = 'XYZ'; c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  const all = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
  const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && o.visible && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) tb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, h: all.max.y, head: hb, neckY: c.neck.getWorldPosition(v3()).y, torso: tb };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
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
function vPlace(v, p, yaw) { setParent(v.root, W.scene); v.root.position.copy(p); v.root.rotation.set(0, yaw, 0); v.root.visible = true; }
const headCentre = (c) => { const m = W.m.get(c); c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, ((m.head.min.y + m.head.max.y) / 2 - m.neckY) / QS, 0)); };
const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
function attachAt(c, bone, obj, worldP, worldQ = null) { c.root.updateMatrixWorld(true); bone.updateMatrixWorld(true); const lp = bone.worldToLocal(worldP.clone()); bone.add(obj); obj.position.copy(lp); if (worldQ) obj.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQ)); obj.scale.divideScalar(bone.getWorldScale(v3()).x); return obj; }
function alignLong(obj, len) {
  obj.updateMatrixWorld(true); const pts = []; const p = v3();
  obj.traverse((o) => { if (!o.isMesh || !o.visible) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); pts.push(p.clone().applyMatrix4(o.matrixWorld)); } });
  const c = pts.reduce((a, b) => a.add(b), v3()).divideScalar(pts.length);
  let cxx = 0, cxz = 0, czz = 0; for (const q of pts) { const dx = q.x - c.x, dz = q.z - c.z; cxx += dx * dx; cxz += dx * dz; czz += dz * dz; }
  const ang = 0.5 * Math.atan2(2 * cxz, cxx - czz);
  const inner = new THREE.Group(); inner.add(obj); obj.position.sub(c); inner.rotation.y = ang;
  const mid = new THREE.Group(); mid.add(inner); mid.updateMatrixWorld(true);
  const b = new THREE.Box3(); mid.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o); }); const sz = b.getSize(v3()), k = len / sz.x;
  const g = new THREE.Group(); const sc = new THREE.Group(); sc.scale.setScalar(k * S); sc.add(mid); mid.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.add(sc);
  g.userData.k = k; g.userData.size = sz.multiplyScalar(k); g.userData.sc = sc; return g;
}
// a skinned glTF (the octopus, the stapler): our own load (unh770's loader drops the clips), cloned with its skeleton, fitted by
// its skinned bounds; the rest pose of every bone kept so each frame starts from it (render workers run frames out of order)
async function loadSkinned(name, size, axis = 'y') {
  const gl = await new GLTFLoader().loadAsync(`/web/assets/models/${name}/model.glb`);
  const obj = SkeletonUtils.clone(gl.scene); obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(obj); const clips = gl.animations;
  obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj, true); const sz = b.getSize(v3()), k = size / sz[axis];
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); inner.add(obj); inner.scale.setScalar(k * S);
  obj.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  const bones = {}; obj.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const rest = Object.values(bones).map((bn) => [bn, bn.position.clone(), bn.quaternion.clone(), bn.scale.clone()]);
  g.userData = { mixer, clips, bones, k, size: sz.multiplyScalar(k), restore: () => rest.forEach(([bn, p, q, s]) => { bn.position.copy(p); bn.quaternion.copy(q); bn.scale.copy(s); }) };
  console.warn('skinned', name, 'size m', g.userData.size.toArray().map((x) => x.toFixed(2)).join('x'), 'clips', clips.map((c) => c.name + ':' + c.duration.toFixed(2)).join(','));
  return g;
}
// cyclic-coordinate-descent IK: turn each bone of a chain (root..tip) so the tip reaches the target (world)
const _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function ccd(chain, target, iters = 10, maxStep = 0.6) {
  const tip = chain[chain.length - 1];
  for (let it = 0; it < iters; it++) for (let i = chain.length - 2; i >= 0; i--) {
    const b = chain[i]; b.updateMatrixWorld(true); tip.updateMatrixWorld(true);
    const bp = b.getWorldPosition(v3()), ep = tip.getWorldPosition(v3()), a = ep.sub(bp).normalize(), c = target.clone().sub(bp).normalize();
    _q.setFromUnitVectors(a, c); const ang = 2 * Math.acos(clamp(_q.w, -1, 1)); if (ang > maxStep) _q.slerp(new THREE.Quaternion(), 1 - maxStep / ang);
    b.getWorldQuaternion(_qa); b.parent.getWorldQuaternion(_qb); b.quaternion.copy(_qb.invert().multiply(_q.multiply(_qa)));
    b.updateMatrixWorld(true); }
}
// the farm avatars may lose layered clothing: paint the torso / limb textures (skin kept) where a still shows bare skin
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
    const part = (src.match(/t_(\w+?)\w*\.jpg/) || [])[1] || '';
    for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2], skin = r > 150 && r - b > 35 && r - gg > 12 && gg - b > 8;
      if (!skin) { const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), col = fn(px, py, r, gg, b, part, cv.width, cv.height); a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; } }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; c.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; n++; } }
  return n;
}
function ownMats(c) { c.root.traverse((o) => { if (o.isMesh && !o.userData.noAO && o.material && !Array.isArray(o.material) && o !== c.faceSheet) o.material = o.material.clone(); }); }

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { most: inLine(0, 'most'), raise: inLine(0, 'raise'), mistake: inLine(1, 'mistake'), staple: inLine(2, 'staple'), cloud: inLine(2, 'cloud'), monitor: inLine(2, 'monitor'),
    ride: inLine(2, 'ride'), to2: inLine(2, 'to', 2), bottom: inLine(2, 'bottom'), sea: inLine(2, 'sea'), where: inLine(2, 'where'), octo: inLine(2, 'octopus'),
    eight: inLine(3, 'eight'), times: inLine(3, 'times'), lose: inLine(4, 'lose'), now: inLine(4, 'now'), sub: inLine(4, 'submarine'),
    surface: inLine(5, 'surface'), joust: inLine(5, 'joust'), challenge: inLine(5, 'challenge'), dragon5: inLine(5, 'dragon'), pillow: inLine(5, 'pillow'), fight: inLine(5, 'fight'),
    hand6: inLine(6, 'hand'), pass6: inLine(6, 'pass'), toilet7: inLine(7, 'toilet'), moon: inLine(8, 'moon') });
  // the arm-wrestle: eight slams from the line's start to just before "If you lose"
  const a0 = T.l3 + 0.12, a1 = T.l4 - 0.22; T.slams = Array.from({ length: 8 }, (_, i) => a0 + (a1 - a0) * (i + 1) / 8);
  T.burst = T.to2 - 0.02; T.breach = T.surface + 0.12; T.hitA = T.pillow + 0.28; T.hitB = T.fight + 0.32; T.fire = T.hitB + 0.36;
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const cl = C('class'), ha = C('hall'), se = C('sea'), jo = C('joust'), mo = C('moon'), tl = C('teal');
  add('hook', () => 0, 'class', (u) => ({ pos: cl(qn('hkx', 0.15) + 0.1 * u, 1.3, -3.3 + 0.15 * u), look: cl(-0.6, 0.85, -1.2), fov: qn('hfov', 64) }), poseHook);
  add('hand', () => T.most - 0.06, 'class', (u) => ({ pos: cl(-2.75 + 0.1 * u, 2.15, -3.45), look: cl(-0.75, 1.0, -1.45), fov: qn('hafov', 62) }), poseHand);
  add('mistake', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0, 1.2, 3.4 - 0.2 * u), look: tl(0, 1.0, 0), fov: 50 }), poseMistake);
  add('staple', () => T.l2 - 0.04, 'hall', (u) => ({ pos: ha(qn('stx', 0.45) - 0.05 * u, 1.45, qn('stz', 1.25) - 0.15 * u), look: ha(0.1, 1.3, -1.35), fov: qn('stfov', 62) }), poseStaple);
  add('copier', () => T.ride - 0.06, 'hall', (u, t) => { const p = W.copierP(t); return { pos: p.clone().add(M(0.55, 1.25, -2.5)), look: p.clone().add(M(0, 0.95, 0.2)), fov: 62 }; }, poseCopier);
  add('burst', () => T.burst - 0.33, 'hall', (u, t) => { const p = W.copierP(Math.min(t, T.burst)); return { pos: L('hall', qn('bux', 0.8), 1.15, qn('buz', -8.6)), look: L('hall', -0.2, 1.25, -15.5), fov: qn('bufov', 64) }; }, poseBurst);
  add('sink', () => T.sea - 0.1, 'sea', (u, t) => { const p = W.sinkP(t); return { pos: p.clone().add(M(0.9, -1.3, 2.4)), look: p.clone().add(M(0, 0.6, 0)), fov: 64 }; }, poseSink);
  add('seaclass', () => T.where - 0.06, 'sea', (u) => ({ pos: se(qn('scx', 2.5) - 0.2 * u, 2.2, qn('scz', 2.4) - 0.2 * u), look: se(0.6, 0.95, -1.6), fov: qn('scfov', 64) }), poseSeaClass);
  add('wrestle', () => T.l3 - 0.04, 'sea', (u) => { const g = W.grip0, a = qn('ora', 1.3) + qn('orb', 0.55) * u, r = qn('orr', 2.8);
    return { pos: g.clone().add(M(Math.sin(a) * r, qn('orh', 0.8), Math.cos(a) * r)), look: g.clone().add(M(0, qn('orl', -0.05), 0)), fov: qn('wfov', 66) }; }, poseWrestle);
  add('defeat', () => T.l4 - 0.04, 'sea', (u) => ({ pos: se(qn('dfx', 0.9) + 0.25 * u, qn('dfy', 2.7) - 0.15 * u, qn('dfz', 5.0) - 0.3 * u), look: se(0.25, 0.5, 1.6), fov: 60 }), poseDefeat);
  add('pop', () => T.now - 0.03, 'sea', (u) => ({ pos: se(2.3 + 0.1 * u, 1.9, 3.7), look: se(0.35, 0.95, 1.25), fov: 58 }), posePop);
  add('rise', () => T.l5 - 0.04, 'sea', (u, t) => { const p = W.riseP(t); return { pos: p.clone().add(M(2.6, -1.6, 3.2)), look: p.clone().add(M(0, 0.7, 0)), fov: 62 }; }, poseRise);
  add('breach', () => T.surface - 0.06, 'joust', (u) => ({ pos: jo(0.4 + 0.3 * u, 1.55, 5.8 - 0.4 * u), look: jo(0, 1.35, 0), fov: qn('brfov', 66) }), poseBreach);
  add('stand', () => T.challenge - 0.06, 'joust', (u, t) => { const w = eio(K.remap(t, T.challenge, T.challenge + 0.32));
    const a = lp3(jo(0, 1.3, 0), jo(0, 2.6, -8), w); return { pos: jo(1.2 - 0.4 * w, 1.8 + 0.5 * w, 6.5 - 5.6 * w - 0.3 * u), look: a, fov: 60 }; }, poseStand);
  add('pillows', () => T.pillow - 0.06, 'joust', (u) => { const a = qn('pa0', 0.35) - qn('pa1', 0.55) * eio(u), r = qn('pr', 5.6) - 0.9 * u;
    return { pos: jo(0.15 + Math.sin(a) * r, 1.9, 0.6 + Math.cos(a) * r), look: jo(0.15, 1.05, 0.6), fov: qn('pfov', 62) }; }, posePillows);
  add('pass', () => T.hand6 - 0.06, 'joust', (u) => ({ pos: jo(0.55, 1.45, 3.4 - 0.25 * u), look: jo(1.1, 1.15, 0.6), fov: 58 }), posePass);
  add('pass2', () => T.l7 - 0.03, 'joust', (u) => ({ pos: jo(-0.2 + 0.15 * u, 1.35, 3.6 - 0.2 * u), look: jo(0.2, 1.1, 0.6), fov: 60 }), posePass2);
  add('moon', () => T.l8 - 0.04, 'moon', (u) => ({ pos: mo(0.3, 0.45 + 0.1 * u, -0.6 - 0.3 * u), look: mo(0.05, 1.9, -4), fov: qn('mfov', 58) }), poseMoon);
  add('walk', () => T.l9 - 0.04, 'moon', (u) => ({ pos: mo(qn('wkx', -3.0) + 0.2 * u, 1.8, qn('wkz', 4.6) - 0.5 * u), look: mo(0.25, 1.0, -0.8), fov: qn('wkfov', 62) }), poseWalk);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses, one per picture
const DESK_Y = 0.70; let SEAT_Y = 0.40;
function deskSit(c, deskP, lean = 0, yaw = Math.PI) { sit(c, deskP.clone().add(M(0, 0, W.chairDZ)), yaw, deskP.y + SEAT_Y * S); c.torso.rotation.x = lean; }
function holdPencil(c, side, t, shake = 1) { const h = handOf(c, side); W.pencil.visible = true; W.pencil.position.copy(h).add(M(0, 0.02, 0)); W.pencil.rotation.set(0.2 + 0.25 * shake * Math.sin(t * 47), 0.6, 0.9 + 0.2 * shake * Math.sin(t * 61)); }
function nervousLegs(c, t) { const j = Math.sin(t * 26) * 0.06; c.legs.forEach((l, i) => { l.rotation.z = (i ? -1 : 1) * 0.12 * W.sx; }); c.knee[0].rotation.x += j; c.root.position.y += 0.004 * S * Math.abs(Math.sin(t * 26)); }
function poseHook(t, u) {
  const c = W.lead; deskSit(c, W.deskLead, 0.06); nervousLegs(c, t);
  // knees pinched, a shaking pencil over the test paper, eyes on the clock
  reach(c, W.rightSide, W.deskLead.clone().add(M(-0.08, DESK_Y + 0.06 + 0.01 * Math.sin(t * 40), 0.12)), v3(-0.4, -1, 0), 1);
  reach(c, W.leftSide, W.deskLead.clone().add(M(0.2, DESK_Y + 0.055, 0.15)), v3(0.4, -1, 0), 1);
  holdPencil(c, W.rightSide, t, 1); c.neck.rotation.set(-0.05, -0.15 + 0.05 * Math.sin(t * 3), 0);
  face(c, 'nervous', t, 0.6, { noBlink: true }); teacherReads(t); extrasClass(t);
}
function poseHand(t, u) {
  const c = W.lead; deskSit(c, W.deskLead, 0.0); nervousLegs(c, t);
  const k = K.easeOutBack(K.remap(t, T.raise - 0.25, T.raise + 0.15));
  reach(c, W.rightSide, lp3(W.deskLead.clone().add(M(-0.08, DESK_Y + 0.08, 0.12)), L2W(c, -0.2, 1.72, 0.05), k), v3(-1, 0, 0.3), 1);
  reach(c, W.leftSide, W.deskLead.clone().add(M(0.2, DESK_Y + 0.055, 0.15)), v3(0.4, -1, 0), 1);
  W.pencil.visible = false; face(c, k > 0.5 ? 'surprised' : 'nervous', t, 0.6);
  teacherReads(t); extrasClass(t);
}
function teacherReads(t) { const c = W.teach; sit(c, W.teachSeat, 0, W.teachSeatY); c.neck.rotation.x = 0.42; c.torso.rotation.x = 0.12;
  reach(c, 0, L2W(c, 0.14, 0.86, 0.36), v3(0.4, -1, 0), 1); reach(c, 1, L2W(c, -0.14, 0.86, 0.36), v3(-0.4, -1, 0), 1); face(c, 'bored', t, 0.1); W.teachPaper.visible = true; }
function poseMistake(t, u) {
  const c = W.lead; stand(c, L('teal', 0, 0, 0), 0);
  reach(c, W.rightSide, L2W(c, -0.2, 1.75, 0.05), v3(-1, 0, 0.3), 1); c.knee.forEach((k) => { k.rotation.x = 0.1; }); c.legs.forEach((l, i) => { l.rotation.z = (i ? -1 : 1) * 0.1 * W.sx; });
  face(c, 'nervous', t, 0.4); const k = K.easeOutBack(K.remap(t, T.mistake - 0.04, T.mistake + 0.14));
  W.xMark.visible = k > 0; W.xMark.scale.setScalar(Math.max(0.01, k) * S * 1.1); W.xMark.position.copy(L('teal', 0, 1.25, -0.6));
}
function poseStaple(t, u) {
  const mon = W.mon, c = W.lead; stand(mon, W.monP, W.monYaw); stand(c, W.leadHallP, W.leadHallYaw);
  // the stapler out on "staple", clamped on the sash on "cloud"; the cloud stapled, it bobs up on its tether and rains
  const ks = K.remap(t, T.staple - 0.3, T.staple + 0.05), kc = K.remap(t, T.cloud - 0.12, T.cloud + 0.05);
  const sash = W.sashPt();
  reach(c, W.rightSide, lp3(L2W(c, -0.25, 1.0, 0.3), sash.clone().add(M(0.0, 0.05, 0.08)), eio(ks)), v3(-0.6, -1, 0), 1);
  reach(c, W.leftSide, lp3(L2W(c, 0.25, 1.0, 0.3), sash.clone().add(M(0.0, 0.25, 0.06)), eio(kc)), v3(0.6, -1, 0), 1);
  const h = handOf(c, W.rightSide); W.stapler.visible = true; W.stapler.position.copy(h); W.stapler.rotation.set(0, c.root.rotation.y + Math.PI / 2, -0.3);
  W.stapler.userData.squeeze(t >= T.cloud - 0.02 && t < T.cloud + 0.12 ? 1 : 0);
  face(c, 'focused', t, 0.2); mon.neck.rotation.x = 0.15 + 0.35 * K.remap(t, T.cloud + 0.3, T.cloud + 0.6); face(mon, t < T.cloud + 0.35 ? 'skeptic' : 'shocked', t, 0.5);
  W.cloudK = K.remap(t, T.cloud - 0.15, T.cloud + 0.25); W.cloudLift = K.easeOutBack(K.remap(t, T.cloud + 0.1, T.cloud + 0.6));
  reach(mon, W.leftSide, L2W(mon, 0.2, 0.95, 0.12), v3(0.3, -1, 0), 1);
  extrasHall(t);
}
function poseCopier(t, u) {
  const c = W.lead, p = W.copierP(t); W.copier.visible = true; W.copier.position.copy(p); W.copier.rotation.set(-0.05 + 0.03 * Math.sin(t * 30), Math.PI + W.copierRy, 0.04 * Math.sin(t * 17));
  W.copier.position.y += 0.03 * S * Math.abs(Math.sin(t * 22));
  sit(c, p.clone().add(M(0, 0, 0.12)), Math.PI, p.y + W.copierTop + 0.03 * S * Math.abs(Math.sin(t * 22)));
  c.torso.rotation.x = 0.18; reach(c, 0, W.copier.localToWorld(v3(0.26 * W.sx, W.copierTop / S - 0.02, -0.18)), v3(0.4, -1, 0), 1); reach(c, 1, W.copier.localToWorld(v3(-0.26 * W.sx, W.copierTop / S - 0.02, -0.18)), v3(-0.4, -1, 0), 1);
  face(c, 'grin', t, 0.3); W.hairBlown = 1;
  const mon = W.mon; stand(mon, W.monP, W.monYaw + 0.6); mon.neck.rotation.y = 0.6; face(mon, 'shocked', t, 0.5);
}
function poseBurst(t, u) { poseCopier(t, u); }
function poseSink(t, u) {
  const c = W.lead, p = W.sinkP(t); stand(c, p, 0.4); c.root.rotation.z = 0.15 * Math.sin(t * 3); c.root.rotation.x = 0.25;
  for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * (0.55 + 0.1 * Math.sin(t * 8 + s * 2)), 1.25 + 0.2 * Math.sin(t * 7 + s), 0.2), v3(0, 1, 0), 1);
  c.legs.forEach((l, i) => { l.rotation.x = 0.4 * Math.sin(t * 6 + i * Math.PI); }); c.knee.forEach((k, i) => { k.rotation.x = 0.5 + 0.3 * Math.sin(t * 6 + i); });
  face(c, 'shocked', t, 0.2); W.diveOn = true; seaLife(t, p);
}
function poseSeaClass(t, u) {
  seaPupils(t); const c = W.lead; deskSit(c, W.seaDesks[1], 0.0); face(c, 'nervous', t, 0.5); W.diveOn = true;
  reach(c, 0, W.seaDesks[1].clone().add(M(0.15, DESK_Y + 0.055, 0.15)), v3(0.4, -1, 0), 1); reach(c, 1, W.seaDesks[1].clone().add(M(-0.15, DESK_Y + 0.055, 0.15)), v3(-0.4, -1, 0), 1);
  octoAt(W.octoBoardP, Math.PI * 0 + qn('obry', 0), t); W.octoWave = 1; seaLife(t, L('sea', 0, 1, 0));
}
// the grip's arc: each round the octopus slams the lead's hand down to the desk (the lead loses eight times)
function gripAt(t) { let th = 0; const sl = T.slams; for (let i = 0; i < 8; i++) { const a = sl[i] - 0.17, b = sl[i]; if (t >= a - 0.07 && t < b + 0.1) { const up = K.remap(t, a - 0.07, a), dn = K.easeInCubic(K.remap(t, a, b)); th = t < a ? 0.15 * up : 0.15 - (1.45 + 0.02 * i) * dn; if (t >= b) th = -1.3 - 0.02 * i + 0.25 * K.remap(t, b, b + 0.1); } }
  if (t >= sl[7]) th = -1.32; const piv = W.grip0, r = 0.28; return piv.clone().add(M(Math.sin(th) * r * -1, Math.cos(th) * r * 0.95, 0)); }
function poseWrestle(t, u) {
  seaWatch(t); W.seaDeskObjs[2].visible = false; const c = W.lead; deskSit(c, W.seaDesks[1], 0.12); W.diveOn = true;
  const g = gripAt(t); W.gripNow = g;
  reach(c, W.rightSide, g.clone().add(M(0, -0.03, 0.02)), v3(0.2, -1, 0.6), 1);
  reach(c, W.leftSide, W.seaDesks[1].clone().add(M(0.22, DESK_Y + 0.05, 0.12)), v3(0.4, -1, 0), 1);
  c.torso.rotation.z = -0.1 * W.sx * Math.sin(t * 30) * 0.2 + 0.08 * W.sx; face(c, 'focused', t, 0.3, { noBlink: true });
  octoAt(W.octoDeskP, qn('odry', 0), t); W.octoGrip = g;
  seaLife(t, L('sea', 0, 1, 0), true);
}
function poseDefeat(t, u) {
  seaWatch(t); const c = W.lead; stand(c, W.lieP, Math.PI + 0.3); c.root.rotation.order = 'YXZ'; c.root.rotation.x = -Math.PI / 2; c.root.position.y = W.lieP.y + 0.14 * S;
  for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * 0.65, 1.1, 0.05), v3(0, 0, 1), 1);
  face(c, 'shocked', t, 0.2, { closed: true }); W.diveOn = true;
  octoAt(W.octoDeskP, qn('odry', 0) - 0.3, t); W.octoFlex = 1; seaLife(t, L('sea', 0, 1, 0));
}
function posePop(t, u) {
  seaPupils(t, true); octoAt(W.octoDeskP, qn('odry', 0) - 0.3, t); W.octoFlex = 0.5;
  subAt(W.lieP.clone().add(M(0, 0.55 + 0.05 * Math.sin(t * 2), 0)), 0.3 + Math.PI / 2, 0, 0, t, 'surprised'); seaLife(t, L('sea', 0, 1, 0));
}
function poseRise(t, u) { const p = W.riseP(t); subAt(p, 0.8, -0.55, 0.05 * Math.sin(t * 3), t, 'focused'); seaLife(t, p); }
function horsePose(h, p, yaw, t, gal = 1, rear = 0) { h.visible = true; h.position.copy(p); h.rotation.set(-rear * 0.9 + 0.05 * gal * Math.sin(t * 16), yaw, 0); h.position.y += 0.12 * S * gal * Math.abs(Math.sin(t * 8)) + rear * 0.3 * S; }
function knightOn(kn, h, t, lanceSide, lanceUp = 0, broke = 0) {
  h.updateMatrixWorld(true); const saddle = h.localToWorld(v3(0, W.saddleLocal, qn('sadz', 0)));
  stand(kn, saddle, h.rotation.y); kn.root.rotation.x = h.rotation.x; const m = W.m.get(kn);
  kn.root.position.y = saddle.y - (m.hip - m.legT * 0.2); kn.legs.forEach((l, i) => { l.rotation.x = -1.2; l.rotation.z = (i ? -1 : 1) * 0.42 * W.sx; }); kn.knee.forEach((k) => { k.rotation.x = 1.4; });
  kn.root.updateMatrixWorld(true);
  const hand = L2W(kn, -0.18 * W.sx * lanceSide, 1.0, 0.25); reach(kn, lanceSide > 0 ? W.rightSide : W.leftSide, hand, v3(0, -1, 0), 1);
  reach(kn, lanceSide > 0 ? W.leftSide : W.rightSide, L2W(kn, 0.2 * W.sx * lanceSide, 1.0, 0.3), v3(0, -1, 0), 1);
  return { hand: handOf(kn, lanceSide > 0 ? W.rightSide : W.leftSide), fwd: v3(Math.sin(h.rotation.y), 0, Math.cos(h.rotation.y)) };
}
function lanceAt(ln, hand, fwd, up, side, len) { ln.visible = true; ln.position.copy(hand).addScaledVector(fwd, -0.6 * S); ln.lookAt(hand.clone().addScaledVector(fwd, 5 * S).add(v3(side * 0.6 * S, up * S, 0))); ln.scale.set(1, 1, len); }
function poseBreach(t, u) {
  // knights charge along the tilt (k1 from -x, k2 from +x); the submarine breaks the turf between them; lances splinter on it
  const r = t - T.breach, stop = K.remap(t, T.breach + 0.05, T.breach + 0.5);
  const xA = -7.5 + 7.5 * K.remap(t, T.surface - 0.06, T.breach + 0.35) * (1 - 0.15 * stop), xB = -xA;
  horsePose(W.horses[0], L('joust', xA, 0, 1.25), Math.PI / 2, t, 1 - stop, stop * 0.6); horsePose(W.horses[1], L('joust', xB, 0, -1.25), -Math.PI / 2, t + 0.3, 1 - stop, stop * 0.6);
  const a = knightOn(W.k1, W.horses[0], t, 1), b = knightOn(W.k2, W.horses[1], t, 1);
  const broke = r > 0.32; lanceAt(W.lances[0], a.hand, a.fwd, 0, -0.18, broke ? 0.45 : 1); lanceAt(W.lances[1], b.hand, b.fwd, 0, 0.18, broke ? 0.45 : 1);
  W.shields.forEach((s, i) => { const kn = i ? W.k2 : W.k1; s.visible = true; const h = handOf(kn, W.leftSide); s.position.copy(h); s.rotation.set(0, kn.root.rotation.y - Math.PI / 2 * (i ? -1 : 1), 0); });
  const up = K.easeOutBack(K.remap(t, T.breach, T.breach + 0.45)); subAt(L('joust', 0, -2.2 + 2.6 * up, 0), Math.PI / 2 + 0.2, -0.85 * (1 - up) - 0.15, 0, t, 'shocked');
  W.joustCrowd(t, K.remap(t, T.breach + 0.2, T.breach + 0.6)); W.helmsOn = true;
}
function poseStand(t, u) {
  subAt(L('joust', 0, 0.35, 0), Math.PI / 2 + 0.2, -0.15, 0, t, 'skeptic'); W.helmsOn = true;
  horsePose(W.horses[0], L('joust', -1.6, 0, 1.6), 2.4, t, 0, 0.1); horsePose(W.horses[1], L('joust', 1.7, 0, -1.6), -0.8, t, 0, 0.1);
  knightOn(W.k1, W.horses[0], t, 1); knightOn(W.k2, W.horses[1], t, 1);
  dragonAt(W.standTop, 0, t, { breathe: 1 }); W.joustCrowd(t, 0.6);
}
function posePillows(t, u) {
  // the submarine's periscope arm swings its pillow; the dragon fights back with one in its jaws; down everywhere; the fire puff
  const sp = L('joust', -1.35, 0.35, 0.6), dp = L('joust', 1.45, 0, 0.6);
  const swA = K.pulseEnvelope(t, T.hitA - 0.3, T.hitA - 0.02, T.hitA + 0.05, T.hitA + 0.35), lun = K.pulseEnvelope(t, T.hitB - 0.3, T.hitB - 0.03, T.hitB + 0.05, T.hitB + 0.4);
  const hitB = K.remap(t, T.hitB - 0.02, T.hitB + 0.3);
  subAt(sp.clone().add(M(-0.15 * hitB * (1 - K.remap(t, T.hitB + 0.3, T.hitB + 0.8)), 0, 0)), Math.PI / 2, 0.08 * Math.sin(t * 5), -0.25 * hitB * (1 - K.remap(t, T.hitB + 0.3, T.hitB + 0.9)), t, t > T.hitB ? 'shocked' : 'focused', swA);
  dragonAt(dp.clone().add(M(-0.45 * lun, 0, 0)), -Math.PI / 2, t, { yaw: -0.5 * lun + 0.35 * K.remap(t, T.hitA, T.hitA + 0.15) * (1 - K.remap(t, T.hitA + 0.15, T.hitA + 0.6)), pillow: t < T.fire + 0.05 ? 1 : 0, sneeze: K.pulseEnvelope(t, T.fire - 0.2, T.fire - 0.02, T.fire + 0.1, T.fire + 0.4) });
  W.joustCrowd(t, 1);
}
function posePass(t, u) {
  subAt(L('joust', -0.55, 0.35, 0.6), Math.PI / 2 + 0.4, 0, 0, t, 'surprised');
  dragonAt(L('joust', 1.35, 0, 0.45), -Math.PI / 2 - 0.35, t, { rear: K.easeOutBack(K.remap(t, T.hand6 - 0.1, T.hand6 + 0.3)), pass: 1, snout: 1 });
  W.joustCrowd(t, 0.4);
}
function posePass2(t, u) {
  const c = W.lead; stand(c, L('joust', -0.25, 0, 0.75), 0.45); const k = K.easeOutBack(K.remap(t, T.l7 + 0.05, T.l7 + 0.35));
  reach(c, W.rightSide, lp3(L2W(c, -0.25, 1.0, 0.3), L2W(c, -0.22, 1.78, 0.12), k), v3(-1, 0, 0.3), 1); W.passHeld = handOf(c, W.rightSide);
  reach(c, W.leftSide, L2W(c, 0.25, 0.95, 0.15), v3(0.3, -1, 0), 1); face(c, t > T.toilet7 - 0.2 ? 'happy' : 'grin', t, 0.3);
  dragonAt(L('joust', 1.15, 0, 0.2), -Math.PI / 2 - 0.5, t, { snout: 1, breathe: 1 }); W.joustCrowd(t, 0.8);
}
function poseMoon(t, u) { W.cubicle.userData.open(0); }
function poseWalk(t, u) {
  const c = W.lead, r = t - T.l9, ph = r * 5.2, p = L('moon', -0.4, 0, 1.8 - 1.0 * r);
  stand(c, p, Math.PI); const hop = Math.abs(Math.sin(ph * 0.5)); c.root.position.y += 0.18 * S * hop; walkPose(c, ph * 0.5, 0.9);
  reach(c, W.rightSide, L2W(c, -0.3, 1.0, 0.15), v3(0, -1, 0.3), 1);
  W.helmA.visible = true; W.helmAOn = c;
  dragonAt(L('moon', 0.95, 0.15 * Math.abs(Math.sin(ph * 0.5 + 1)), 2.1 - 1.0 * r), Math.PI, t, { walk: 1, helm: 1 });
  W.cubicle.userData.open(0); W.steps = [0, 1, 2, 3].map((i) => ({ p: L('moon', i % 2 ? 0.95 : -0.4, 0, 1.8 - 1.0 * (i * 0.42)), t0: T.l9 + i * 0.42 }));
}

// ---- the sea floor's helpers: the pupils in diving helmets, the fish, the octopus, the submarine, the dragon
function seaPupils(t, watch = false) {
  W.seaPupils.forEach(({ c, d }, i) => { deskSit(c, d, 0.0); reach(c, 0, d.clone().add(M(0.15, DESK_Y + 0.055, 0.15)), v3(0.4, -1, 0), 1); reach(c, 1, d.clone().add(M(-0.15, DESK_Y + 0.055, 0.15)), v3(-0.4, -1, 0), 1);
    if (watch) c.neck.rotation.y = (i ? 1 : -1) * 0.5; face(c, watch ? 'surprised' : 'bored', t, 0.3 + i); });
}
function seaWatch(t) { W.seaPupils.forEach(({ c }, i) => { const x = i ? 1.25 : -1.25; stand(c, L('sea', x, W.sandH(x, 1.5), 1.5), Math.PI + (i ? 0.7 : -0.7)); c.neck.rotation.x = 0.2;
    reach(c, 0, L2W(c, 0.25, 1.0, 0.2), v3(0.3, -1, 0), 1); reach(c, 1, L2W(c, -0.25, 1.0, 0.2), v3(-0.3, -1, 0), 1); face(c, 'surprised', t, 0.3 + i); }); }
function seaLife(t, near, scatter = false) {
  W.fish.forEach((f, i) => { const s = f.userData; const a = s.a0 + t * s.w, r = s.r; const p = s.c.clone().add(M(Math.cos(a) * r, s.y + 0.2 * Math.sin(t * 0.8 + i), Math.sin(a) * r * 0.7));
    f.visible = true; f.position.copy(p); f.rotation.set(0, -a + (s.w > 0 ? 0 : Math.PI), 0.08 * Math.sin(t * 9 + i)); f.userData.tail?.(t); });
  W.turtle.visible = true; { const a = 0.2 * t; W.turtle.position.copy(L('sea', -6 + 3 * Math.sin(a), 3.2, -7 + 1.5 * Math.cos(a))); W.turtle.rotation.set(0.1 * Math.sin(t), -a + Math.PI / 2, 0.15 * Math.sin(t * 1.3)); }
}
function octoAt(p, yaw, t) {
  const o = W.octo, d = o.userData; o.visible = true; o.position.copy(p); o.position.y += 0.06 * S * Math.sin(t * 1.6); o.rotation.set(0.04 * Math.sin(t * 1.1), yaw, 0);
  d.restore(); if (d.clips[0]) { d.act.time = (t * 0.7) % d.clips[0].duration; d.mixer.update(0); }
  o.updateMatrixWorld(true);
}
function subAt(p, yaw, pitch, roll, t, expr = 'focused', swing = 0) {
  const s = W.sub; s.visible = true; s.position.copy(p); s.rotation.set(0, yaw, 0, 'YXZ'); s.userData.pitch.rotation.set(0, 0, pitch); s.userData.pitch.rotation.x = roll;
  s.updateMatrixWorld(true); W.subFace = expr; W.subSwing = swing; W.subOn = true;
}
function dragonAt(p, yaw, t, o = {}) {
  const d = W.dragon; d.visible = true; d.position.copy(p); d.rotation.set(0, yaw + (o.yaw || 0), 0);
  const br = 1 + 0.015 * Math.sin(t * 3) * (o.breathe ?? 1), wk = o.walk ? Math.sin(t * 5.2) : 0;
  d.userData.body.rotation.set(-(o.rear || 0) * qn('rear', 0.62) - (o.sneeze || 0) * 0.12, 0, 0.05 * wk); d.userData.body.scale.set(1, br, 1);
  d.userData.body.position.y = (o.rear || 0) * 0.06 * S;
  W.dragOpts = o; d.updateMatrixWorld(true);
}
const DL = (x, y, z) => W.dragon.userData.body.localToWorld(v3(x * S, y * S, z * S));   // a point on the dragon (metres in its frame)
function extrasClass(t) { W.classV.forEach(({ v, p, yaw }, i) => { vPlace(v, p, yaw); v.body('idle', t + i); v.face({ eyes: blinkEyes(t, 3 + i) }); }); }
function extrasHall(t) { W.hallV.forEach(({ v, a, b, ph }, i) => { const k = ((t * 0.12 + ph) % 1); vPlace(v, lp3(a, b, k), Math.atan2(b.x - a.x, b.z - a.z)); v.body('walk', t + i); v.face({ eyes: blinkEyes(t, 5 + i) }); }); }

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set; W.camNow = sh.pos.clone();
  let env = ENVS[W.set] || HALLE;
  if (SHOTX[W.shName]) env = { ...env, exposure: env.exposure * SHOTX[W.shName] };
  applyEnv(ctx, env); ctx.sky.mesh.visible = W.set === 'joust'; W.pl.set({ key: (KEYS[W.set] ?? 0.16) * (SHOTK[W.shName] ?? 1) });
  X.WIND.value = t; T5.CAUSTIC.uCT.value = t; T5.CAUSTIC.uCK.value = W.set === 'sea' ? qn('cck', 0.6) : 0;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) { c.root.visible = false; c.torso.rotation.set(0, 0, 0); }
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) if (k === W.set) l.intensity = i;
  W.hairBlown = 0; W.diveOn = false; W.subOn = false; W.helmsOn = false; W.cloudK = 0; W.octoGrip = null; W.octoWave = 0; W.octoFlex = 0; W.passHeld = null; W.dragOpts = null; W.helmAOn = null; W.steps = [];
  W.seaDeskObjs.forEach((d) => { d.visible = true; }); W.cubicle.userData.open(0); W.endWall.visible = true; W.wallHole.visible = false; W.waterWall.visible = false;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.leadHair.forEach(({ o, r0 }) => { o.rotation.x = r0.x - 0.4 * W.hairBlown; });
  dressUp(t); octoPost();
  if (Q.get('lineup')) return lineup(t);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // the whip pan to the dragon: a fast camera move, the speed lines carry it
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = W.set === 'sea' ? RIM.sea : W.set === 'moon' ? RIM.moon : ['class', 'joust'].includes(W.set) ? RIM.warm : RIM.cool;
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, W.cast.filter((c) => c.root.visible).map((c) => c.avatar + ':' + c.root.position.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' '));
  vfx(t, cam, sh);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: W.set === 'joust' ? 40 : W.set === 'moon' ? 30 : 25, captionsOff: T.end - 0.05 });
  return sh.name;
}

// the helmets and costume pieces that follow bones, the sub's head and arm, the dragon's attachments: placed after the pose
function dressUp(t) {
  const onHead = (rig, c, dy = 0, byTorso = false) => { rig.visible = true; rig.position.copy(headCentre(c)).add(v3(0, dy * S, 0)); rig.quaternion.copy(wq(byTorso ? c.torso : c.head)); rig.updateMatrixWorld(true); };
  if (W.diveOn) { onHead(W.dive[0], W.lead, qn('dvy', 0), true); W.seaPupilsVisible && W.seaPupils.forEach(({ c }, i) => { if (c.root.visible) onHead(W.dive[i + 1], c, qn('dvy', 0), true); }); }
  if (W.helmsOn) [W.k1, W.k2].forEach((kn, i) => { if (kn.root.visible) onHead(W.kHelm[i], kn, 0); });
  if (W.helmAOn) onHead(W.helmA, W.helmAOn, qn('ahy', 0.02));
  if (W.mon.root.visible) { W.sash.visible = true; }
  // the submarine: the lead's head out of the hatch (its own instance, body hidden), the periscope arm and its pillow
  if (W.subOn) { const s = W.sub, h = W.leadSub; h.root.visible = true; setParent(h.root, W.scene); rs(h); h.root.updateMatrixWorld(true);
    const hatch = s.userData.pitch.localToWorld(W.hatchL.clone()); const m = W.m.get(h);
    h.root.quaternion.copy(wq(s.userData.pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI / 2 * qn('shf', -1)));
    h.root.scale.setScalar(qn('shs', 1.7)); h.root.updateMatrixWorld(true);
    const nk = h.neck.getWorldPosition(v3()).sub(h.root.position); h.root.position.copy(hatch).sub(nk).add(v3(0, qn('shy', 0.12) * S, 0).applyQuaternion(h.root.quaternion));
    h.root.updateMatrixWorld(true); face(h, W.subFace, t, 0.4); h.head.rotation.y = 0.15 * Math.sin(t * 2);
    const arm = s.userData.arm; const sw = W.subSwing; arm.rotation.set(0, 0, 0.3 - 1.9 * sw); arm.userData.fore.rotation.z = 0.6 - 1.2 * sw;
    arm.userData.pillow.visible = W.shName === 'pillows' && t < T.hitA + 0.02;
  }
  if (W.dragOpts) { const o = W.dragOpts, d = W.dragon.userData;
    d.pillow.visible = !!o.pillow; if (o.pillow) { d.pillow.position.copy(DL(...W.mouthM)).add(v3(0, -0.05 * S, 0)); d.pillow.quaternion.copy(wq(d.body)); d.pillow.rotateY(Math.PI / 2); }
    d.pass.visible = !!o.pass; if (o.pass) { const cp = DL(W.clawM[0], W.clawM[1], W.clawM[2]); const tc = W.camNow.clone().sub(cp).setY(0).normalize(); d.pass.position.copy(cp).add(M(0, qn('pasy', 0.12), 0)).addScaledVector(tc, qn('pasz', 0.18) * S); d.pass.rotation.set(0, Math.atan2(tc.x, tc.z), 0.15); }
    d.snout.visible = !!o.snout; if (o.snout) { d.snout.position.copy(DL(...W.mouthM)).add(v3(0, 0.08 * S, 0)); d.snout.quaternion.copy(wq(d.body)); }
    W.helmD.visible = !!o.helm; if (o.helm) { W.helmD.position.copy(DL(...W.headM)); W.helmD.quaternion.copy(wq(d.body)); }
  }
  if (W.passHeld) { W.pass.visible = true; W.pass.position.copy(W.passHeld).add(v3(0, 0.02 * S, 0)); W.pass.rotation.set(0, 0.45, 0.1); }
}

function vfx(t, cam, sh) {
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  let afx = { focus: 0, streak: 0, impact: 0 };
  const impactAt = (a, at, mode, frames = 3) => { if (t >= a && t < a + frames / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; return true; } return false; };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  const scr = (p) => { const q = p.clone().project(cam); return { cx: 0.5 + q.x * 0.5, cy: 0.5 - q.y * 0.5 }; };
  const show = (o) => { o.visible = true; return o; };
  const n = W.shName;
  if (n === 'hook' || n === 'hand') { show(W.motes).update(t, sh.look.clone(), [3.2, 2.0, 3.2], (p) => W.inSun(p)); }
  if (n === 'staple' || n === 'copier') {
    // the cloud on its tether above the monitor; rain from it on her (it stays with her in the copier shot, behind)
    const k = W.cloudK || (n === 'copier' ? 1 : 0); if (k > 0) { const hc = headCentre(W.mon), lift = n === 'copier' ? 1 : W.cloudLift;
      const c = lp3(W.sashPt().add(M(0.15, 0.1, 0.2)), hc.clone().add(M(0, 0.55, 0)), lift); show(W.cloud).update(t, c, W.monP.y, k, cam);
      W.tether.visible = true; W.tether.userData.set(W.sashPt(), c.clone().add(M(0, -0.1, 0)));
      if (lift > 0.3) show(W.drips).update(t, [hc.clone().add(M(0.1, 0.12, 0.05)), hc.clone().add(M(-0.12, 0.1, 0)), W.sashPt(), L2W(W.mon, 0.22, 1.25, 0)], lift); }
    if (n === 'staple') { const sp = W.sashPt(); W.glints.visible = true; W.glints.update(t, T.cloud - 0.02, 0.5, (i) => sp.clone().add(M((hash(i) - 0.5) * 0.12, (hash(i + 1) - 0.5) * 0.12, 0.05)), 0.03); }
  }
  if (n === 'copier' || n === 'burst') {
    show(W.paper).update(t, T.ride - 0.1, (tt) => { const p = W.copierP(Math.min(tt, T.burst)); return { p: p.clone().add(M(0, W.copierTop / S - 0.1, 0.4)), back: v3(0, 0.2, 1).normalize(), side: v3(1, 0, 0) }; }, L('hall', 0, 0, 0).y, 2.5);
    afx = { streak: 0.75, angle: Math.PI / 2 + 0.08, focus: 0.35, cx: 0.5, cy: 0.5 };
  }
  if (n === 'burst') {
    const wallP = L('hall', 0, 1.4, -15.7), dir = v3(0, 0.05, 1).normalize();
    show(W.chunks).update(t, T.burst, wallP, dir, L('hall', 0, 0, 0).y, { speed: 7, up: 2.5, spread: 0.7, size: 0.22, src: 1.6 });
    show(W.wsplash).update(t, T.burst + 0.02, wallP, dir, { speed: 9, spread: 1.4, lift: 0.6, size: 1.6, life: 1.2, g: 3 });
    const wk = K.remap(t, T.burst, T.burst + 0.75); W.waterWall.visible = wk > 0; W.waterWall.scale.set(1, Math.min(1, 0.4 + wk * 2), Math.max(0.01, wk * 9)); W.waterWall.material.uniforms.uT.value = t;
    W.wallHole.visible = t >= T.burst; W.endWall.visible = t < T.burst;
    if (impactAt(T.burst, wallP, 1)) afx.impact = 1; shock(T.burst, wallP, 0.08, 0.6);
  }
  if (W.set === 'sea') {
    const top = L('sea', 0, 14, 0); show(W.rays).update(t, L('sea', 0, 14, -1), qn('rayw', 9), 15, qn('rayk', 1.0));
    show(W.snow).update(t, sh.look.clone(), [10, 7, 10], 0.8); W.surf.visible = n === 'rise' || n === 'sink'; W.surf.material.uniforms.uT.value = t; W.surf.material.uniforms.uC.value.copy(cam.position); void top;
    const em = [];
    if (W.diveOn) em.push({ p: headCentre(W.lead).add(M(0, 0.32, 0)), rate: 0.3, size: 0.018, rise: 0.9, spread: 0.08 });
    W.seaPupils.forEach(({ c }) => { if (c.root.visible) em.push({ p: headCentre(c).add(M(0, 0.32, 0)), rate: 0.12, size: 0.014, rise: 0.8, spread: 0.06 }); });
    if (n === 'wrestle' && W.gripNow) em.push({ p: W.gripNow.clone(), rate: 0.5, size: 0.02, rise: 1.1, spread: 0.25 });
    if (W.subOn) em.push({ p: W.sub.userData.pitch.localToWorld(W.propL.clone()), rate: 0.6, size: 0.03, rise: 1.0, spread: 0.3 });
    if (n === 'sink') em.push({ p: W.sinkP(t).add(M(0, 1, 0)), rate: 0.6, size: 0.03, rise: 1.4, spread: 0.6 });
    show(W.bub).update(t, em);
  }
  if (n === 'wrestle') {
    const g = W.gripNow; let num = 0; T.slams.forEach((b, i) => { if (t >= b) num = i + 1; });
    show(W.strain).update(t, g, cam, 0.6 + 0.4 * (num / 8), 0.32, [headCentre(W.lead).add(M(0.1 * W.sx, 0.12, 0.25))]);
    show(W.count).update(t, T.slams, (c2, k) => c2.localToWorld(v3((k % 2 ? 0.3 : -0.3) * S * 0.5, 0.62 * S * 0.5, -1.6 * S)), cam);
    T.slams.forEach((b, i) => { shock(b, g, i === 7 ? 0.09 : 0.035, 0.35); });
    const lastHit = T.slams[7]; if (impactAt(lastHit, g, 1)) { afx.impact = 1; Object.assign(afx, scr(g)); }
    afx.focus = Math.max(afx.focus, 0.25 + 0.4 * K.remap(t, T.slams[5], T.slams[7])); Object.assign(afx, { cx: scr(g).cx, cy: scr(g).cy });
    W.desk1Shake = T.slams.reduce((a, b) => a + K.pulseEnvelope(t, b - 0.01, b, b + 0.02, b + 0.12), 0);
  }
  if (n === 'pop') { const a = T.now - 0.03, cc = W.sub.position.clone(); show(W.pop).update(t, a, cc, cam, 1.9); impactAt(a, cc, 2, 2); shock(a, cc); }
  if (n === 'pass2') { const a = T.l7 - 0.03, cc = L2W(W.lead, 0, 0.95, 0.1); show(W.pop).update(t, a, cc, cam, 1.7); shock(a, cc); show(W.feath).update(t, [{ p: L('joust', 0.2, 2.6, 0.6), t0: T.l7 - 1.6, k: 1, v: 2 }], L('joust', 0, 0, 0).y, 0); }
  if (n === 'rise') { afx = { streak: 0.45, angle: Math.PI / 2 - 0.5, focus: 0, cx: 0.5, cy: 0.4 }; }
  if (n === 'sink') { afx = { streak: 0.35, angle: Math.PI / 2, focus: 0 }; }
  if (n === 'breach') {
    const bp = L('joust', 0, 0.05, 0), up = v3(0, 1, 0);
    show(W.clods).update(t, T.breach, bp, up, L('joust', 0, 0, 0).y, { speed: 2.5, up: 7, spread: 1.4, size: 0.22, src: 1.2 });
    show(W.dust).update(t, T.breach, bp, up, { speed: 3.5, spread: 3, lift: 1.4, size: 2.2, life: 1.8, g: 0.6 });
    show(W.wsplash).update(t, T.breach + 0.04, bp.clone().add(M(0, 0.6, 0)), up, { speed: 5, spread: 1.6, lift: 0.3, size: 1.3, life: 1.3, g: 6 });
    const lh = T.breach + 0.32; show(W.splinters).update(t, lh, L('joust', 0, 1.9, 0), v3(0, 0.5, 1).normalize(), L('joust', 0, 0, 0).y, { speed: 4, up: 4, spread: 1.3, size: 0.18, src: 2.5 });
    show(W.boards).update(t, T.breach, L('joust', 0, 0.8, 0), v3(0, 0.6, 1).normalize(), L('joust', 0, 0, 0).y, { speed: 3, up: 5, spread: 1.5, size: 0.4, src: 1.5 });
    W.barrierGap.visible = t >= T.breach; W.barrierMid.visible = t < T.breach;
    shock(T.breach, bp.clone().add(M(0, 1, 0)), 0.06, 0.6); shock(lh, L('joust', 0, 1.9, 0), 0.05, 0.4);
    afx = { focus: 0.55 * K.pulseEnvelope(t, T.breach - 0.05, T.breach, T.breach + 0.4, T.breach + 0.9), cx: 0.5, cy: 0.55, streak: 0.35 * (1 - K.remap(t, T.breach, T.breach + 0.3)), angle: 0 };
  } else { W.barrierGap.visible = W.set === 'joust'; W.barrierMid.visible = false; }
  if (n === 'stand') { const w = K.remap(t, T.challenge, T.challenge + 0.32); afx = { streak: 0.9 * K.pulseEnvelope(t, T.challenge, T.challenge + 0.06, T.challenge + 0.2, T.challenge + 0.34), angle: Math.PI / 2 + 0.25, focus: 0.3 * K.remap(t, T.challenge + 0.3, T.challenge + 0.6) }; void w;
    if (W.dragOpts) { const mouth = DL(...W.mouthM), dir = DL(W.mouthM[0], W.mouthM[1] + 0.1, W.mouthM[2] + 1).sub(mouth).normalize(); show(W.fire).update(t, T.dragon5 + 0.15, 0.35, mouth, dir, 0.9); } }
  if (n === 'pillows') {
    const head = DL(...W.headM), subHead = headCentre(W.leadSub), mouth = DL(...W.mouthM);
    show(W.puffB).update(t, [{ p: head, t0: T.hitA, s: 1.3 }, { p: subHead, t0: T.hitB, s: 1.5 }, { p: head, t0: T.hitA + 0.02, s: 0.9 }, { p: subHead, t0: T.hitB + 0.03, s: 1.0 }]);
    const fireK = K.pulseEnvelope(t, T.fire, T.fire + 0.08, T.fire + 0.35, T.fire + 0.6);
    show(W.feath).update(t, [{ p: head, t0: T.hitA, k: 1, v: 3.4 }, { p: subHead, t0: T.hitB, k: 1.3, v: 3.8 }], L('joust', 0, 0, 0).y, fireK);
    const dir = mouth.clone().sub(DL(W.mouthM[0], W.mouthM[1], W.mouthM[2] - 1)).normalize(); show(W.fire).update(t, T.fire, 0.4, mouth, dir.add(v3(0, 0.35, 0)).normalize(), 1.5);
    if (impactAt(T.hitB, subHead, 1)) { afx.impact = 1; Object.assign(afx, scr(subHead)); }
    shock(T.hitA, head, 0.05, 0.4); shock(T.hitB, subHead, 0.08, 0.5);
    iu.uHeatHaze.value = 0.25 * fireK; if (fireK > 0) K.setImpactTargetWorldPos(im, mouth, cam);
    afx.focus = Math.max(afx.focus, 0.4 * K.pulseEnvelope(t, T.hitA - 0.1, T.hitA, T.hitB + 0.1, T.hitB + 0.5)); afx.streak = 0.5 * Math.max(K.pulseEnvelope(t, T.hitA - 0.2, T.hitA - 0.03, T.hitA, T.hitA + 0.1), K.pulseEnvelope(t, T.hitB - 0.2, T.hitB - 0.03, T.hitB, T.hitB + 0.1)); afx.angle = 0.1;
    // the pillow trails
    const arm = W.sub.userData.arm.userData.pillow; if (arm.visible) { W.trailA.visible = true; const base = arm.getWorldPosition(v3()); W.trailA.set(W.trailSamples(t, (tt) => { const sw = K.pulseEnvelope(tt, T.hitA - 0.3, T.hitA - 0.02, T.hitA + 0.05, T.hitA + 0.35); return base.clone().add(M(0, 0.5 * sw, 0)); })); }
  }
  if (n === 'pass') { show(W.feath).update(t, [{ p: DL(...W.headM).add(M(0, 1.2, 0)), t0: T.hand6 - 1.5, k: 1, v: 2.2 }], L('joust', 0, 0, 0).y, 0); show(W.glints).update(t, T.pass6 - 0.1, 0.8, (i) => W.dragon.userData.pass.localToWorld(v3((hash(i) - 0.5) * 0.4, (hash(i + 1)) * 0.3, 0.06)), 0.05); }
  if (n === 'walk') { show(W.mdust).update(t, W.steps); }
  W.afx.set(t, afx);
  // the desk jolts on each slam
  if (W.desk1) { W.desk1.position.y = W.desk1Y + (n === 'wrestle' ? -0.012 * S * (W.desk1Shake || 0) : 0); }
}

function lineup(t) {
  const [deg, seated] = Q.get('lineup').split(',');
  for (const v of W.villagers) v.root.visible = false; for (const o of W.props) o.visible = false;
  for (const s2 of Object.values(W.sets)) s2.visible = false; W.sets.teal.visible = true; applyEnv(ctx, TEALE); ctx.sky.mesh.visible = false;
  const list = [W.lead, W.teach, W.mon, W.p1, W.p2, W.k1, W.k2];
  list.forEach((c, i) => { const x = (i - (list.length - 1) / 2) * 0.8; if (seated) sit(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg), 0.45 * S); else stand(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg)); });
  W.sash.visible = true;
  [W.k1, W.k2].forEach((kn, i) => { W.kHelm[i].visible = true; W.kHelm[i].position.copy(headCentre(kn)); W.kHelm[i].quaternion.copy(wq(kn.head)); });
  W.scene.updateMatrixWorld(true); frame(ctx, t, { name: 'lineup', pos: L('teal', 0, 0.95, 12.5), look: L('teal', 0, 0.75, 0), fov: 46 }, { steady: true, captionsOff: 0 }); return 'lineup';
}

function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = (W.clipBoxes[W.shName] || []).concat(W.clipBoxes['*'] || []).map((b) => (typeof b === 'function' ? b() : b)).filter(Boolean);
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root]), ...W.villagers.map((v, i) => ['v' + i, v.root])].filter(([, r]) => vis(r));
  for (const [id, r] of cast) {
    r.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO) return;
      const n = o.geometry.attributes.position.count, stp = Math.max(1, Math.floor(n / 2500));
      for (let i = 0; i < n; i += stp) { o.getVertexPosition(i, p); if (o.isSkinnedMesh) o.applyBoneTransform(i, p); p.applyMatrix4(o.matrixWorld);
        for (const b of boxes) { if (b.skip && b.skip.includes(id)) continue; if (p.x > b.lo.x && p.x < b.hi.x && p.y > b.lo.y && p.y < b.hi.y && p.z > b.lo.z && p.z < b.hi.z) note(id + '/' + b.name, Math.min(p.x - b.lo.x, b.hi.x - p.x, p.y - b.lo.y, b.hi.y - p.y, p.z - b.lo.z, b.hi.z - p.z), o); } } });
  }
  Object.entries(worst).forEach(([k, [d, n]]) => out.push(`${k}:${(d / S).toFixed(2)}m(${n})`));
  console.warn('CLIP', t.toFixed(2), W.shName, out.length ? out.join(' ') : 'none');
}

// ---------------------------------------------------------------- helmets
async function knightHelmRig(m) {
  const src = await X.loadModel('sf_knight_helmet');
  src.traverse((o) => { if (o.isMesh) { o.material.metalness = 0.75; o.material.roughness = 0.32; o.material.side = THREE.DoubleSide; } });
  const headW = (m.head.max.x - m.head.min.x) / S, k = headW * qn('hw', 1.12) / 0.58;
  const rig = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); rig.add(inner);
  src.position.y = qn('hcy', 0.17); inner.add(src); rig.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return rig;
}
async function astroHelmRig(m, scale = 1, visor = 0.35) {
  const src = await X.loadModel('sf_astro_helmet');
  const headW = (m ? (m.head.max.x - m.head.min.x) / S : 0.3), k = headW * qn('aw', 1.55) * scale / 30;
  const rig = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); rig.add(inner);
  src.position.set(0, -qn('acy', 19), 0); inner.add(src);
  let glass = null; src.traverse((o) => { if (o.isMesh && o.name.includes('glass')) glass = o; });
  if (glass) { glass.material = new THREE.MeshPhysicalMaterial({ color: '#f0c070', metalness: 0.9, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, transparent: true, opacity: visor, depthWrite: false }); glass.renderOrder = 3; glass.castShadow = false; }
  rig.traverse((o) => { if (o.isMesh && o !== glass) { o.castShadow = true; o.receiveShadow = true; } }); return rig;
}
async function divingHelmRig(m) {
  const src = await X.loadModel('sf775_helmet'); const names = [];
  src.traverse((o) => { if (!o.isMesh) return; names.push(o.name + ':' + (o.material.name || ''));
    if (/glass|window|lens|visor|cristal/i.test(o.name + ' ' + (o.material.name || '')) || o.material.transparent || (o.material.opacity ?? 1) < 1) {
      o.material = new THREE.MeshPhysicalMaterial({ color: '#d8f2ff', roughness: 0.05, metalness: 0, transparent: true, opacity: qn('dgo', 0.18), depthWrite: false, envMapIntensity: 1.5 }); o.castShadow = false; o.renderOrder = 3; }
    else { o.material.metalness = Math.max(o.material.metalness, 0.85); o.material.roughness = Math.min(o.material.roughness, 0.35); } });
  console.warn('diving helmet meshes', names.join(' | '));
  const headW = (m.head.max.x - m.head.min.x) / S;
  const fit = X.fitModel(src, { size: headW * qn('dhw', 1.95), axis: 'x' }); const h = fit.userData.box.getSize(v3()).y * fit.userData.k;
  // find the face port: the furthest-out point round the helmet's middle band; cut it open (a disc) so the face shows
  fit.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(fit.matrixWorld).invert(); const pts = []; const p = v3();
  fit.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 6000)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); pts.push(p.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
  const bb = new THREE.Box3().setFromPoints(pts), H0 = bb.max.y - bb.min.y, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const band = pts.filter((q) => q.y > bb.min.y + 0.3 * H0 && q.y < bb.min.y + 0.75 * H0); const far = band.reduce((a, b) => (Math.hypot(b.x - cx, b.z - cz) > Math.hypot(a.x - cx, a.z - cz) ? b : a));
  const dir = v3(far.x - cx, 0, far.z - cz).normalize(); const rim = band.filter((q) => v3(q.x - cx, 0, q.z - cz).normalize().dot(dir) > 0.93 && Math.hypot(q.x - cx, q.z - cz) > 0.85 * Math.hypot(far.x - cx, far.z - cz));
  const pc = rim.reduce((a, b) => a.add(b), v3()).divideScalar(Math.max(1, rim.length)); const W0 = bb.max.x - bb.min.x;
  fit.traverse((o) => { if (!o.isMesh) return; const toL = new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(fit.matrixWorld);
    const pl = pc.clone().applyMatrix4(toL), dl = dir.clone().transformDirection(toL), sc = v3().setFromMatrixScale(toL).x;
    const un = { uPC: { value: pl }, uPD: { value: dl }, uPR: { value: W0 * qn('dpr', 0.26) * sc }, uPDp: { value: W0 * 0.45 * sc } };
    o.material.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, un);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; uniform vec3 uPC, uPD; uniform float uPR, uPDp;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ vec3 d = vLP - uPC; float al = dot(d, uPD); if (al > -uPDp && length(d - al * uPD) < uPR) discard; }'); };
    o.material.customProgramCacheKey = () => 'divport'; o.material.side = THREE.DoubleSide; o.material.needsUpdate = true; });
  fit.rotation.y = -Math.atan2(dir.x, dir.z) + qn('dhr', -Math.PI / 2);
  console.warn('diving port dir', dir.toArray().map((x) => x.toFixed(2)).join(','), 'rim pts', rim.length);
  const rig = new THREE.Group(); rig.add(fit); fit.position.y = -h * qn('dhc', 0.5) * S; return rig;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'nervous', 'happy', 'focused', 'surprised', 'skeptic', 'shocked', 'grin', 'bored']);
  const VIL = ['rosie', 'kiki', 'marshal', 'julian', 'lolly', 'punchy', 'bob', 'olivia', 'apollo', 'tangy', 'flora', 'raymond'];
  await loadVillagers(VIL);
  const PFS = ['school-wall-module-a09ccd', 'school-door-set-2523aa', 'teaching-board-7ba611', 'wall-clock-0c555c', 'teacher-s-desk-381eeb', 'office-chair-7c9874',
    'wall-display-board-626293', 'exit-sign-aa48ad', 'pendant-strip-light-a7006f', 'ceiling-bay-module-9c0661', 'school-floor-tile-2da3a7', 'library-shelf-run-570904', 'pupil-backpack-d9b5fb',
    'classroom-globe-16a96e', 'exercise-book-stack-266d9d', 'mop-bucket-trolley-ed94e7', 'multifunction-printer-3aa70b',
    'yellow-tang-base', 'blue-tang-base', 'clownfish-base', 'chromis-base', 'reef-fish-base', 'flame-angelfish-ce502b', 'sea-anemone-base', 'sea-fan-bafd49', 'sea-whip-e56668', 'sea-turtle-base', 'starfish-772749', 'gorgonian-sea-fan-aa3c45',
    'medium-rock-e08405', 'rock-outcrop-158ac3', 'kite-shield-343e62', 'faction-banner-pole-39835b', 'commander-s-tent-c8b8b5', 'soldiers-tent-4bd5b9', 'horse-base', 'wooden-fence-section-d72055', 'oak-tree-50ee7c', 'hay-bale-079e8c'];
  await loadPF(PFS);
  console.warn('pf sizes', ['multifunction-printer-3aa70b', 'horse-base', 'kite-shield-343e62', 'faction-banner-pole-39835b', 'commander-s-tent-c8b8b5', 'yellow-tang-base', 'sea-turtle-base', 'sea-fan-bafd49', 'rock-outcrop-158ac3'].map((id) => id.slice(0, 14) + ' ' + pfBox(id).getSize(v3()).toArray().map((x) => x.toFixed(2)).join('x')).join(' | '));
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: true, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(AV.lead, true); W.leadSub = mk(AV.lead, true); W.teach = mk(AV.teach, true); W.mon = mk(AV.mon, true); W.p1 = mk(AV.p1, true); W.p2 = mk(AV.p2, true);
  W.k1 = mk(AV.k1, false); W.k2 = mk(AV.k2, false);
  U.skinGlow = 0.1;
  W.cast = [W.lead, W.leadSub, W.teach, W.mon, W.p1, W.p2, W.k1, W.k2];
  for (const c of [W.lead, W.leadSub]) { let n = 0; c.root.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some((m) => /Mask/i.test((m.name || '') + ' ' + ((m.map && m.map.image && (m.map.image.currentSrc || m.map.image.src)) || '')))) { o.visible = false; n++; } }); if (n) console.warn('mask meshes hidden', n); }
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)}`).join(' | '));
  W.leadHair = []; W.lead.head.traverse((o) => { if (o.isMesh && o !== W.lead.faceSheet && !(W.lead.headParts || []).includes(o)) W.leadHair.push({ o, r0: o.rotation.clone() }); });
  // the submarine's lead: only the head shows (out of the hatch)
  { const c = W.leadSub; c.root.traverse((o) => { if (!o.isMesh) return; let x = o, inHead = false; while (x) { if (x === c.head) inHead = true; x = x.parent; } if (!inHead) { o.visible = false; o.userData.hiddenBody = true; } }); }
  // the knights' plate armour (their own instances)
  X.armour(W.k1, { crest: 'lion' }); X.armour(W.k2, { crest: 'lion' });
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S / 3.4, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  W.pop = fx(X.makePop()); W.glints = fx(X.makeGlints(16)); W.motes = fx(SC.motes(240));
  const wallTex = (top, dado) => T7.canvasTex(256, 768, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = dado; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, h * 0.615, w, 10); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wallM = (top, dado) => { const t = wallTex(top, dado); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
  const wallPlane = (k, mat, w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w * S, h * S); const m = mat.clone(); m.map = mat.map.clone(); m.map.repeat.set(w / 1.5, 1); m.map.needsUpdate = true; const p = new THREE.Mesh(g, m); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const tiles = (k, x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) pfAt('school-floor-tile-2da3a7', k, x + 0.5, 0, z + 0.5); };
  const ceiling = (k, x0, x1, z0, z1, y = 3) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = pfAt('ceiling-bay-module-9c0661', k, x + 0.5, y - 3, z + 0.5); c.traverse((o) => { if (o.isMesh) o.castShadow = true; }); } };
  const glassify = (o) => { o.traverse((m) => { if (!m.isMesh) return; const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach((mt, i) => { const c = mt.color; if (c && c.r + c.g + c.b < 0.5) { const g = new THREE.MeshPhysicalMaterial({ color: '#bcd6e8', roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false }); if (Array.isArray(m.material)) m.material[i] = g; else m.material = g; m.castShadow = false; } }); }); return o; };
  const deskSrc = await X.loadModel('sf771_desk');
  const mkDesk = () => X.fitModel(deskSrc.clone(true), { size: 0.75 });

  // ---- CLASSROOM (ep771's): 8 x 7 m; the windows, the sun through the blinds, the board, a ticking clock on the back wall
  { const k = 'class'; setG(k);
    tiles(k, -4, 4, -3.5, 3.5); ceiling(k, -4, 4, -3.5, 3.5);
    const wm = wallM('#e9e3d2', '#7f9c8a');
    wallPlane(k, wm, 8, 3, 0, 1.5, -3.5, 0); wallPlane(k, wm, 8, 3, 0, 1.5, 3.5, Math.PI); wallPlane(k, wm, 7, 3, 4, 1.5, 0, -Math.PI / 2);
    for (let z = -3; z <= 3; z++) { glassify(pfAt('school-wall-module-a09ccd', k, -4, 0, z, { ry: Math.PI / 2 })); if (Math.abs(z) <= 2) { const b = SC.blinds(0.78, 1.3, 24); b.position.copy(at(k, -3.86, 1.0, z)); b.rotation.y = Math.PI / 2; W.sets[k].add(b); } }
    const view = SC.windowView(9, 4, 'trees'); view.position.copy(at(k, -6.5, 1.6, 0)); view.rotation.y = Math.PI / 2; W.sets[k].add(view);
    pfAt('teaching-board-7ba611', k, 0, 0, -3.42); pfAt('exit-sign-aa48ad', k, 3.3, 0.3, -3.45);
    pfAt('wall-display-board-626293', k, 3.93, 0.05, 2.2, { ry: -Math.PI / 2 });
    pfAt('school-door-set-2523aa', k, 3.9, 0, -2.6, { ry: -Math.PI / 2 }); pfAt('teacher-s-desk-381eeb', k, -1.8, 0, -2.4, { ry: Math.PI });
    pfAt('classroom-globe-16a96e', k, -1.35, 0.78, -2.35); pfAt('exercise-book-stack-266d9d', k, -2.3, 0.78, -2.4); pfAt('library-shelf-run-570904', k, 2.6, 0, 3.3, { ry: Math.PI }); pfAt('library-shelf-run-570904', k, -2.6, 0, 3.3, { ry: Math.PI });
    for (const [i, x, z] of [[0, 3.95, -1.1], [2, -3.95, 3.2], [3, 1.4, 3.45]]) { const p = SC.poster(i); p.position.copy(at(k, x, 1.15, z)); p.rotation.y = x > 3.9 ? -Math.PI / 2 : x < -3.9 ? Math.PI / 2 : Math.PI; W.sets[k].add(p); }
    const ch = T5.chalkLines([['MATHS TEST', 0.5, 0.22, 120, 'center'], ['NO TALKING', 0.5, 0.52, 80, 'center'], ['45 minutes', 0.5, 0.8, 64, 'center']], 2.4, 1.0); ch.position.copy(at(k, 0, 1.45, -3.3)); W.sets[k].add(ch);
    // the clock above the back shelves: a face, a ticking second hand (it steps each second)
    { const face = T7.canvasTex(256, 256, (c, w) => { c.fillStyle = '#fbfaf5'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 6, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = '#1d1f24'; c.stroke(); c.fillStyle = '#1d1f24'; for (let i = 0; i < 12; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate(i * Math.PI / 6); c.fillRect(-4, -w / 2 + 16, 8, i % 3 ? 16 : 28); c.restore(); } });
      const ck = new THREE.Group(); ck.position.copy(at(k, -0.6, 2.35, 3.46)); ck.rotation.y = Math.PI; W.sets[k].add(ck);
      const fm = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * S, 0.2 * S, 0.05 * S, 40), [new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: '#2a2d33' })]); fm.rotation.x = Math.PI / 2; ck.add(fm);
      const hand = (len, w, col, z) => { const h = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, len * S, 0.006 * S), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })); m.position.y = len * 0.4 * S; h.add(m); h.position.z = z * S; ck.add(h); return h; };
      const hh = hand(0.1, 0.014, '#1d1f24', 0.03), mh = hand(0.15, 0.01, '#1d1f24', 0.034), sh = hand(0.16, 0.004, '#d4483b', 0.038); hh.rotation.z = -2.1; mh.rotation.z = -5.6;
      W.tick = (t) => { sh.rotation.z = -Math.floor(t + 23) * Math.PI / 30 - Math.PI / 30 * K.easeOutBack(clamp(((t + 23) % 1) / 0.12)); }; }
    W.desks = [];
    const COLS = [-2.95, -1.8, -0.6, 0.6, 1.8, 2.95], ROWS = [-1.5, -0.2, 1.1];
    for (const z of ROWS) for (const x of COLS) { const d = mkDesk(); d.position.copy(at(k, x, 0, z)); d.rotation.y = Math.PI / 2; W.sets[k].add(d); W.desks.push(d);
      const ex = T5.examSheet(W.desks.length); ex.position.copy(at(k, x, DESK_Y + 0.012, z + 0.05)); ex.rotation.z = 0.1 * (hash(W.desks.length) - 0.5); W.sets[k].add(ex); }
    { const d0 = W.desks[0]; d0.updateMatrixWorld(true); let cb = null; d0.traverse((o) => { if (o.name === 'ASIENTO1') cb = new THREE.Box3().setFromObject(o); });
      W.chairDZ = cb ? (cb.getCenter(v3()).z - d0.position.z) / S : 0.4; W.chairTop = cb ? cb.max.y / S : 0.4; SEAT_Y = W.chairTop; console.warn('chair offset (m)', W.chairDZ.toFixed(2), 'chair top', W.chairTop.toFixed(2)); }
    W.deskLead = at(k, COLS[2], 0, ROWS[0]);
    W.teachSeat = at(k, -1.8, 0, -2.95); W.teachSeatY = at(k, 0, 0.47, 0).y; pfAt('office-chair-7c9874', k, -1.8, 0, -2.95, { ry: Math.PI });
    W.teachPaper = T5.examSheet(99); W.teachPaper.position.copy(at(k, -1.8, 0.79, -2.55)); W.teachPaper.rotation.z = Math.PI; W.sets[k].add(W.teachPaper);
    pfAt('pupil-backpack-d9b5fb', k, COLS[1] + 0.3, 0, ROWS[1] + 0.45); pfAt('pupil-backpack-d9b5fb', k, COLS[4] - 0.3, 0, ROWS[2] + 0.45, { ry: 1 });
    point(k, '#fff1dc', [0, 2.7, 0], qn('clp', 18), 9);
    W.inSun = (p) => { const l = p.clone().sub(at(k)).divideScalar(S); if (l.x < -3.9 || l.x > 4 || Math.abs(l.z) > 3.5) return 0; const d = v3(0.8, -0.52, -0.32).normalize(), tt = (-3.9 - l.x) / d.x, hy = l.y + tt * d.y, hz = l.z + tt * d.z; return hy > 0.95 && hy < 2.25 && Math.abs(hz) < 2.4 ? 1 : 0; };
    W.classV = [['rosie', COLS[1], ROWS[0]], ['marshal', COLS[3], ROWS[0]], ['kiki', COLS[1], ROWS[1]], ['julian', COLS[3], ROWS[1]], ['olivia', COLS[2], ROWS[1]], ['bob', COLS[4], ROWS[0]]].map(([id, x, z]) => ({ id, p: at(k, x, SEAT_Y, z + W.chairDZ * 0 + 0.32), yaw: Math.PI }));
  }
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }
  W.xMark = prop(new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.canvasTex(256, 256, (c, w) => { c.lineCap = 'round'; c.strokeStyle = '#1a0a0a'; c.lineWidth = 64; c.beginPath(); c.moveTo(50, 50); c.lineTo(206, 206); c.moveTo(206, 50); c.lineTo(50, 206); c.stroke(); c.strokeStyle = '#ff3b30'; c.lineWidth = 40; c.stroke(); }), depthWrite: false, transparent: true })));

  // ---- CORRIDOR (ep771's): lockers both sides, strip lights; the end wall bursts into the sea
  { const k = 'hall'; setG(k);
    tiles(k, -2, 2, -16, 6); ceiling(k, -2, 2, -16, 6);
    const wm = wallM('#ece6d6', '#3f5c7a');
    wallPlane(k, wm, 22, 3, -1.75, 1.5, -5, Math.PI / 2); wallPlane(k, wm, 22, 3, 1.75, 1.5, -5, -Math.PI / 2); wallPlane(k, wm, 3.5, 3, 0, 1.5, 6, Math.PI);
    W.endWall = new THREE.Group(); W.sets[k].add(W.endWall); { const p = wallPlane(k, wm, 3.5, 3, 0, 1.5, -16, 0); W.endWall.add(p); const d = pf('school-door-set-2523aa', {}); d.position.copy(at(k, 0, 0, -15.9)); W.endWall.add(d); }
    // the burst wall: a jagged hole (the wall with a ragged opening), the sea beyond, the water rushing in
    W.wallHole = new THREE.Group(); W.sets[k].add(W.wallHole);
    { const sh = new THREE.Shape(); sh.moveTo(-1.75, 0); sh.lineTo(1.75, 0); sh.lineTo(1.75, 3); sh.lineTo(-1.75, 3); sh.closePath();
      const hole = new THREE.Path(); for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, r = 1.05 + 0.22 * Math.sin(i * 2.7) + 0.12 * hash(i); hole.lineTo(Math.cos(a) * r * 1.2, 1.35 + Math.sin(a) * r * 1.05); } sh.holes.push(hole);
      const g = new THREE.ShapeGeometry(sh); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#d9d2c1', roughness: 0.95, side: THREE.DoubleSide })); m.scale.setScalar(S); m.position.copy(at(k, 0, 0, -16)); W.wallHole.add(m);
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(8 * S, 6 * S), new THREE.MeshBasicMaterial({ color: new THREE.Color('#1c8fb0').multiplyScalar(1.2) })); sea.position.copy(at(k, 0, 1.5, -17)); W.wallHole.add(sea); }
    W.waterWall = new THREE.Mesh(new THREE.BoxGeometry(3.5 * S, 3 * S, 1 * S).translate(0, 1.5 * S, 0.5 * S), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
      vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec3 vW; varying vec3 vN; uniform float uT; void main(){ float n = sin(vW.x * 0.9 + uT * 9.0) * sin(vW.y * 1.1 - uT * 7.0) * 0.5 + 0.5; vec3 c = mix(vec3(0.05, 0.45, 0.6), vec3(0.75, 0.95, 1.0), n * 0.6 + max(0.0, vN.y) * 0.4); gl_FragColor = vec4(c, 0.78); }' }));
    W.waterWall.position.copy(at(k, 0, 0, -16)); W.sets[k].add(W.waterWall);
    const lsrc = await X.loadModel('sf771_lockers'); lsrc.updateMatrixWorld(true);
    const units = []; lsrc.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); units.push({ g, mat: o.material, w: g.boundingBox.max.x - g.boundingBox.min.x, h: g.boundingBox.max.y }); } });
    const LK = 1.8 / units[0].h;
    const lockerRow = (x0, z0, z1, side) => { let z = z0, i = 0; while (z < z1) { const u = units[(i * 2 + (side > 0 ? 1 : 0)) % units.length], w = u.w * LK; if (z + w > z1) break;
        const m = new THREE.Mesh(u.g, u.mat); m.castShadow = m.receiveShadow = true; const gg = new THREE.Group(); gg.add(m); m.scale.setScalar(LK * S); gg.position.copy(at(k, x0, 0, z + w / 2)); gg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; W.sets[k].add(gg); z += w; i++; } };
    lockerRow(-1.75, -15, 6, -1); lockerRow(1.75, -15, 6, 1);
    for (const [x, z, ry] of [[-1.72, -8, Math.PI / 2], [1.72, -3.2, -Math.PI / 2]]) { const s = SC.paSpeaker(); s.position.copy(at(k, x, 2.45, z)); s.rotation.y = ry; W.sets[k].add(s); }
    for (const [i, x, z] of [[1, -1.72, -5.5], [3, 1.72, -6.5], [5, -1.72, -11.5], [0, 1.72, 3.5]]) { const p = SC.poster(i, 0.5, 0.7); p.position.copy(at(k, x, 2.0, z)); p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; W.sets[k].add(p); }
    for (let z = -14; z <= 4; z += 3) pfAt('pendant-strip-light-a7006f', k, 0, 0.15, z, { ry: Math.PI / 2 });
    spot(k, '#fff3e2', [0.6, 2.85, 1.2], [-0.2, 0.9, -0.8], qn('hk', 190), { angle: 0.95 });
    spot(k, '#fff3e2', [0.0, 2.85, -6.5], [0, 0, -8], qn('hk2', 170), { angle: 1.1 });
    point(k, '#fff1dc', [0, 2.6, -12], 30, 10); point(k, '#fff1dc', [0, 2.6, 4], 26, 8);
    { const m = pf('mop-bucket-trolley-ed94e7', {}); m.position.copy(at(k, -1.35, 0, 3.05)); m.rotation.y = 0.4; W.sets[k].add(m); }
    W.monP = at(k, -0.15, 0, -1.3); W.monYaw = 0.15; W.leadHallP = at(k, 0.42, 0, -1.5); W.leadHallYaw = -1.0;
    W.copierP = (t) => { const kk = clamp((t - T.ride + 0.1) / (T.burst - T.ride + 0.1)); return at(k, 0.1, 0, 3.2 - 17.6 * (0.55 * kk * kk + 0.45 * kk)); };
  }
  // the photocopier: a Polyfork MFP, ridden like a jet ski
  { const id = 'multifunction-printer-3aa70b', b = pfBox(id), sz = b.getSize(v3()), s = qn('cps', 1.0); W.copier = prop(pf(id, { s })); W.copierTop = b.max.y * s * S; W.copierRy = qn('cpry', 0); console.warn('copier', sz.toArray().map((x) => x.toFixed(2)).join('x')); }

  // ---- THE SEA FLOOR: sand, rocks, corals, a school of fish, a turtle; detention: three desks, the board on a rock, the octopus
  { const k = 'sea'; setG(k);
    const sand = T5.sandGround(44, 44, 2); sand.position.copy(at(k)); W.sets[k].add(sand); sand.material.color.setRGB(qn('sdr', 0.4), qn('sdg', 0.47), qn('sdb', 0.47)); T5.causticify(sand.material); W.sandH = (x, z) => sand.userData.h(x, z);
    const ys = (x, z) => W.sandH(x, z);
    const rocks = [['rock-outcrop-158ac3', -4.5, -5, 1.6, 0.3], ['rock-outcrop-158ac3', 5, -6, 2.2, 2], ['medium-rock-e08405', 2.6, -3.4, 1.2, 1], ['medium-rock-e08405', -3.2, 1.8, 1.0, 2.5], ['rock-outcrop-158ac3', -7, 3, 2.4, 1.2], ['medium-rock-e08405', 6.5, 2.5, 1.5, 0.4]];
    for (const [id, x, z, s, ry] of rocks) { const r = pfAt(id, k, x, ys(x, z) - 0.05, z, { s, ry }); r.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); T5.causticify(o.material); } }); }
    const corals = [['sea-fan-bafd49', -2.4, -2.6, 1.3], ['gorgonian-sea-fan-aa3c45', 3.3, -2.2, 1.2], ['sea-whip-e56668', -1.6, -3.4, 1.4], ['sea-anemone-base', 1.8, 1.9, 1.2], ['sea-anemone-base', -2.3, 1.2, 1.0], ['sea-fan-bafd49', 4.2, 0.2, 1.1], ['sea-whip-e56668', -4.1, -0.6, 1.2], ['gorgonian-sea-fan-aa3c45', -5.4, -3.8, 1.5], ['sea-anemone-base', 0.9, -3.6, 1.1], ['sea-fan-bafd49', 2.2, -5.5, 1.6], ['starfish-772749', 0.6, 1.7, 1.2], ['starfish-772749', -1.1, 2.4, 1.0]];
    for (const [id, x, z, s] of corals) { const c = pfAt(id, k, x, ys(x, z), z, { s, ry: hash(x * 3 + z) * 6 }); c.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); T5.causticify(o.material); } }); }
    // the desks in the sand (pupils face -z, the board), the board on a rock
    W.seaDesks = [-1.5, 0, 1.5].map((x) => at(k, x, ys(x, 0), 0));
    W.seaDeskObjs = W.seaDesks.map((p, i) => { const d = mkDesk(); d.position.copy(p).add(M(0, -0.05, 0)); d.rotation.set(0.03 * (i - 1), Math.PI / 2, 0.04 * (1 - i)); d.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); T5.causticify(o.material); } }); W.sets[k].add(d); return d; });
    W.desk1 = W.seaDeskObjs[1]; W.desk1Y = W.desk1.position.y + qn('d1y', 0) * S;
    { const b = pfAt('teaching-board-7ba611', k, 0.6, ys(0.6, -3.3) + 0.0, -3.3, { ry: 0.05 }); b.rotation.z = 0.04; const ch = T5.chalkLines([['DETENTION', 0.5, 0.3, 140, 'center'], ['8 x arm-wrestle', 0.5, 0.7, 84, 'center']], 2.4, 1.0); ch.position.copy(at(k, 0.6, 1.45, -3.2)); ch.rotation.y = 0.05; W.sets[k].add(ch); }
    W.octoBoardP = at(k, 1.75, 0.15, -2.4); W.octoDeskP = at(k, 0.0, 0.05, -0.95);
    W.grip0 = at(k, 0.12 * W.sx * -1, DESK_Y + 0.05, -0.15).add(v3(0, W.seaDesks[1].y, 0));
    W.lieP = at(k, 0.35, ys(0.35, 1.25), 1.25);
    W.sinkP = (t) => at(k, -0.6, 7.5 - 2.6 * clamp((t - T.sea + 0.1) / 0.8), 1.5);
    W.riseP = (t) => at(k, -0.5, 1.5 + 8.5 * K.easeInCubic(clamp((t - T.l5) / (T.surface - T.l5))), 0.8);
    // the sea light: the sun from above (shadowed), a soft blue fill, a warm practical on the board
    spot(k, '#dff8ff', [1.5, 12, 3], [0.2, 0, -0.8], qn('sk', 2600), { angle: 0.6, dist: 80 });
    point(k, '#ffe2b0', [1.2, 2.6, -1.8], qn('sbp', 14), 6);
    // the fish: Polyfork reef fish swimming in loose rings
    const FISH = ['yellow-tang-base', 'blue-tang-base', 'clownfish-base', 'chromis-base', 'reef-fish-base', 'flame-angelfish-ce502b'];
    W.fish = Array.from({ length: 34 }, (_, i) => { const id = FISH[i % FISH.length], f = pf(id, { s: 1.0 + 0.6 * hash(i) }); f.userData = { c: at(k, (hash(i * 3) - 0.5) * 8, 0, (hash(i * 5) - 0.5) * 6 - 2), a0: hash(i) * 6.28, w: (hash(i * 7) > 0.5 ? 1 : -1) * (0.35 + 0.35 * hash(i * 9)), r: 1.5 + 3 * hash(i * 11), y: 1.2 + 4.5 * hash(i * 13) };
      f.traverse((o) => { if (o.isMesh) o.castShadow = false; }); return prop(f); });
    W.turtle = prop(pf('sea-turtle-base', { s: 1.4 }));
  }
  W.rays = fx(T5.godRays(9)); W.snow = fx(T5.marineSnow(300)); W.surf = fx(T5.surfaceFromBelow(80)); W.surf.position.copy(L('sea', 0, 14, 0)); W.bub = fx(T5.bubbles(180));
  W.strain = fx(T5.strainMarks()); W.count = fx(T5.countNumerals(8));
  // the octopus (Sketchfab, skinned) with a tie; tentacle chains for the arm-wrestle
  { const o = await loadSkinned('sf775_octopus', qn('octh', 1.45)); const d = o.userData; if (d.clips[0]) { d.act = d.mixer.clipAction(d.clips[0]); d.act.play(); }
    d.chains = []; for (let n = 1; n <= 8; n++) { const ids = Object.keys(d.bones).filter((nm) => nm.startsWith(`Oct_0${n}_`)); const depth = (b) => { let k = 0; for (let x = b; x && x.isBone; x = x.parent) k++; return k; };
      const ch = ids.map((nm) => d.bones[nm]).sort((a, b) => depth(a) - depth(b)); if (ch.length >= 3) d.chains.push(ch); }
    console.warn('octopus chains', d.chains.map((c) => c.map((b) => b.name).join('>')).join(' | '));
    W.octo = prop(o);
    const tie = SC.tie(); tie.scale.multiplyScalar(qn('otie', 1.4)); W.octoTie = prop(tie); }
  W.subTie = null;
  // the stapler (Sketchfab, skinned): squeezed on the staple
  { const s = await loadSkinned('sf775_stapler', 0.17, 'x'); const h = new THREE.Group(); h.add(s); W.stapler = prop(h); h.userData.squeeze = (k) => { s.scale.set(1, 1 - 0.25 * k, 1); }; }
  W.pencil = prop((() => { const g = new THREE.Group(); X.loadModel('sf771_pencil').then((src) => { const a = alignLong(src, 0.19); a.position.x = -0.095 * S; g.add(a); }); return g; })());
  // the hall monitor's sash; the cloud and its tether; the drips
  { const c = W.mon, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const tb = m.torso, rx = (tb.max.x - tb.min.x) / 2 / S, rz = (tb.max.z - tb.min.z) / 2 / S, cy = (tb.min.y + tb.max.y) / 2 + 0.05 * S;
    const sash = T5.sash(rx * 1.05, rz * 1.15, (tb.max.y - tb.min.y) / S * 0.62); attachAt(c, c.torso, sash, v3((tb.min.x + tb.max.x) / 2, cy, (tb.min.z + tb.max.z) / 2)); W.sash = sash;
    W.sashPt = () => { c.root.updateMatrixWorld(true); return sash.localToWorld(v3(-rx * 0.35 * W.sx, 0.12 * (tb.max.y - tb.min.y) / S * 0.62 * 0.5 + 0.06, rz * 1.2).multiplyScalar(1)); }; }
  W.cloud = fx(T5.rainCloud(160)); W.drips = fx(T5.drips(30));
  W.tether = prop((() => { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * S, 0.004 * S, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: 0.6 })); g.userData.set = (a, b) => { g.position.copy(a); g.scale.set(1, a.distanceTo(b), 1); g.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); }; return g; })());
  W.paper = fx(T5.paperSpray(80)); W.chunks = fx(T5.debris(70, K.createDebrisChunkGeometry(), [new THREE.MeshStandardMaterial({ color: '#d9d2c1', roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: '#3f5c7a', roughness: 0.9 })]));
  W.wsplash = fx(T5.splash(130));

  // ---- THE JOUST: a green field, the tilt barrier, the royal stand with the dragon, tents and banners, a villager crowd
  { const k = 'joust'; setG(k);
    const gr = T7.groundPlane('grass', '#4f7a2e', 140, 140, { roughness: 0.95 }); gr.position.copy(at(k, 0, 0, 0)); W.sets[k].add(gr);
    const blades = X.grassField({ w: 34, d: 26, n: 26000, h: 0.22, colA: '#2f5a22', colB: '#6fa244', avoid: (x, z) => Math.abs(z) < 2.2 && Math.abs(x) < 12, seed: 4 }); blades.position.copy(at(k, 0, 0, -2)); W.sets[k].add(blades);
    // the tilt barrier, its middle (destroyed by the breach), and the broken stubs
    const bl = T5.tiltBarrier(9); bl.position.copy(at(k, -6.25, 0, 0)); W.sets[k].add(bl); const br = T5.tiltBarrier(9); br.position.copy(at(k, 6.25, 0, 0)); W.sets[k].add(br);
    W.barrierMid = T5.tiltBarrier(3.5); W.barrierMid.position.copy(at(k, 0, 0, 0)); W.sets[k].add(W.barrierMid);
    W.barrierGap = new THREE.Group(); W.sets[k].add(W.barrierGap); { const b1 = T5.tiltBarrier(1.0); b1.position.copy(at(k, -1.25, 0, 0)); b1.rotation.z = 0.25; W.barrierGap.add(b1); const b2 = T5.tiltBarrier(1.0); b2.position.copy(at(k, 1.25, 0, 0)); b2.rotation.z = -0.3; W.barrierGap.add(b2);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.6 * S, 40), new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 1 })); hole.rotation.x = -Math.PI / 2; hole.position.copy(at(k, 0, 0.01, 0)); W.barrierGap.add(hole);
      for (let i = 0; i < 14; i++) { const a = hash(i) * 6.28, r = 1.4 + 0.6 * hash(i + 2); const cl = new THREE.Mesh(K.createDebrisChunkGeometry(), new THREE.MeshStandardMaterial({ color: i % 2 ? '#3f6a2a' : '#5a3f2a', roughness: 1 })); cl.scale.setScalar((0.15 + 0.2 * hash(i + 4)) * S); cl.position.copy(at(k, Math.cos(a) * r, 0.05, Math.sin(a) * r)); W.barrierGap.add(cl); } }
    const stand = T5.royalStand(6, 3.6, 1.6); stand.position.copy(at(k, 0, 0, -8)); W.sets[k].add(stand); W.standTop = at(k, 0, 1.68, -8.4);
    for (const [x, z, ry, id] of [[-9, -11, 0.3, 'commander-s-tent-c8b8b5'], [8.5, -12, -0.3, 'soldiers-tent-4bd5b9'], [-14, -7, 0.8, 'soldiers-tent-4bd5b9'], [14, -6, -0.9, 'commander-s-tent-c8b8b5']]) pfAt(id, k, x, 0, z, { ry });
    for (const x of [-4.5, -2.6, 2.6, 4.5]) pfAt('faction-banner-pole-39835b', k, x, 0, -7.6);
    for (const [x, z] of [[-11, -4], [11, -4], [-6.5, -12], [6.2, -13.5]]) pfAt('faction-banner-pole-39835b', k, x, 0, z, { ry: hash(x) * 3 });
    for (let i = 0; i < 14; i++) { const x = -26 + i * 4 + 1.5 * hash(i), z = -22 - 5 * hash(i + 3); pfAt('oak-tree-50ee7c', k, x, 0, z, { s: 1.2 + 0.6 * hash(i + 5), ry: hash(i) * 6 }); }
    for (const [x, z] of [[-8, 4], [8.5, 3.5], [-12, -1]]) pfAt('hay-bale-079e8c', k, x, 0, z, { ry: hash(x) * 3 });
    for (let i = 0; i < 6; i++) { const f = pfAt('wooden-fence-section-d72055', k, -13 + i * 2.2, 0, -4.6, {}); void f; const f2 = pfAt('wooden-fence-section-d72055', k, 2 + i * 2.2, 0, -4.6, {}); void f2; }
    const bu = T5.bunting(7, 0.5, 18); bu.position.copy(at(k, 0, 4.1, -6.4)); W.sets[k].add(bu);
    W.crowdV = [['rosie', -7, -4.1], ['punchy', -5.6, -4.2], ['kiki', -4.4, -4.0], ['apollo', 4.4, -4.1], ['tangy', 5.7, -4.2], ['flora', 7.1, -4.0], ['raymond', -9.2, -4.3], ['lolly', 9.3, -4.2]].map(([id, x, z]) => ({ id, p: at(k, x, 0, z), yaw: Math.atan2(-x, 4.1) * 0.6 }));
    point(k, '#fff1d8', [0, 3.6, -7.0], qn('jsp', 30), 8);
  }
  // knights' horses (Polyfork), lances (Sketchfab), kite shields (Polyfork), helmets
  { const hb = pfBox('horse-base'), hh = hb.getSize(v3()).y; W.horseS = qn('hors', 1.65) / hh; W.horses = [0, 1].map(() => prop(pf('horse-base', { s: W.horseS }))); W.saddleLocal = hb.max.y * qn('sady', 0.62);
    W.horses[1].traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.55); } }); }
  { const src = await X.loadModel('sf775_lance'); src.traverse((o) => { if (o.isMesh && (/Lance_HP|pCylinder1|pCylinder2/.test(o.name))) o.visible = false; });
    W.lances = [0, 1].map((i) => { const a = alignLong(i ? src.clone(true) : src, 3.4); const h = new THREE.Group(); const inner = new THREE.Group(); inner.add(a); a.rotation.y = -Math.PI / 2; a.position.set(0, -a.userData.size.y / 2 * S, 0); h.add(inner); return prop(h); }); }
  W.shields = [0, 1].map(() => prop(pf('kite-shield-343e62', { s: qn('shs2', 0.8) })));
  W.kHelm = [await knightHelmRig(W.m.get(W.k1)), await knightHelmRig(W.m.get(W.k2))].map(prop);
  W.clods = fx(T5.debris(60, K.createDebrisChunkGeometry(), [new THREE.MeshStandardMaterial({ color: '#4a7a2c', roughness: 1 }), new THREE.MeshStandardMaterial({ color: '#5a3f2a', roughness: 1 })]));
  W.splinters = fx(T5.debris(40, new THREE.BoxGeometry(0.15, 0.15, 1.2), [new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#b8242c', roughness: 0.7 })]));
  W.boards = fx(T5.debris(14, new THREE.BoxGeometry(1.2, 0.45, 0.06), [new THREE.MeshStandardMaterial({ color: '#b8242c', roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#f1ece0', roughness: 0.7 })]));
  W.dust = fx(T5.splash(80, '#cbb894'));
  W.feath = fx(T5.feathers(460)); W.puffB = fx(T5.puffBurst(14)); W.fire = fx(T5.firePuff(44));
  W.trailA = fx(weaponTrail({ color: '#ffffff', n: 10 }));
  W.trailSamples = (t, at) => Array.from({ length: 8 }, (_, i) => { const p = at(t - i / 60); return { base: p.clone().add(M(0, -0.2, 0)), tip: p.clone().add(M(0, 0.2, 0)) }; });
  // the submarine (Sketchfab): long axis along x (nose toward +x), painted yellow; a pitch pivot; the hatch, the periscope arm
  { const src = await X.loadModel('sf775_sub'); const names = []; src.traverse((o) => { if (!o.isMesh) return; names.push(o.name); if (/Iron|case|Wings|Motor/i.test(o.name)) { o.material.color = new THREE.Color(/Motor/i.test(o.name) ? '#e8a020' : '#ffd21f'); o.material.map = null; o.material.metalness = 0.35; o.material.roughness = 0.35; o.material.needsUpdate = true; } });
    console.warn('sub meshes', names.join(','));
    const a = alignLong(src, qn('subl', 2.3)); a.rotation.y = qn('subflip', 0) ? Math.PI : 0;
    const pitch = new THREE.Group(); pitch.add(a); a.position.y = -a.userData.size.y / 2 * S; const g = new THREE.Group(); g.add(pitch);
    g.userData.pitch = pitch; W.sub = prop(g);
    pitch.updateMatrixWorld(true); const bb = new THREE.Box3(); a.traverse((o) => { if (o.isMesh && /Iron|case/i.test(o.name)) bb.expandByObject(o); }); const inv = pitch.matrixWorld.clone().invert(); bb.applyMatrix4(inv);
    W.hatchL = v3(qn('hatx', 0.25) * S, bb.max.y - 0.02 * S, 0); W.propL = v3(bb.min.x - 0.1 * S, (bb.min.y + bb.max.y) / 2, 0);
    console.warn('sub hull box (m)', bb.min.toArray().map((x) => (x / S).toFixed(2)).join(','), bb.max.toArray().map((x) => (x / S).toFixed(2)).join(','));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2 * S, 0.035 * S, 10, 32), new THREE.MeshStandardMaterial({ color: '#d9a21a', metalness: 0.6, roughness: 0.35 })); collar.rotation.x = Math.PI / 2; collar.position.copy(W.hatchL); pitch.add(collar);
    // the periscope arm: two chrome segments from the hull's top front, a pillow at the end
    const arm = new THREE.Group(); arm.position.copy(W.hatchL).add(v3(0.55 * S, 0.0, 0)); pitch.add(arm);
    const chr = new THREE.MeshStandardMaterial({ color: '#d9dde3', metalness: 1, roughness: 0.22 });
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * S, 0.035 * S, 0.7 * S, 12).translate(0, 0.35 * S, 0), chr); arm.add(s1);
    const fore = new THREE.Group(); fore.position.y = 0.7 * S; arm.add(fore); const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.6 * S, 12).translate(0, 0.3 * S, 0), chr); fore.add(s2);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08 * S, 0.06 * S, 0.12 * S), chr); eye.position.y = 0.62 * S; fore.add(eye);
    arm.userData.fore = fore; W.subArmArm = arm; g.userData.arm = arm; }
  W.subFace = 'focused';
  { const src = await X.loadModel('sf775_pillow'); const mk2 = () => { const f = X.fitModel(src.clone(true), { size: 0.62, axis: 'x' }); f.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color('#f4f1ea'); } }); return f; };
    const p1 = mk2(); p1.position.set(0, 0.65 * S, 0); p1.rotation.z = Math.PI / 2; W.sub.userData.arm.userData.fore.add(p1); W.sub.userData.arm.userData.pillow = p1; W.pillowMk = mk2; }
  // the dragon (Sketchfab): its head, mouth and front claw found from its mesh (it faces +z)
  { const src = await X.loadModel('sf775_dragon'); const fit = X.fitModel(src, { size: qn('dragh', 1.9) }); fit.rotation.y = qn('dragry', 0);
    const body = new THREE.Group(); body.add(fit); const g = new THREE.Group(); g.add(body); g.userData.body = body; W.dragon = prop(g);
    g.updateMatrixWorld(true); const pts = []; const p = v3(); fit.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 4000)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); pts.push(p.clone().applyMatrix4(o.matrixWorld).divideScalar(S)); } });
    const H = Math.max(...pts.map((q) => q.y)); const mouth = pts.filter((q) => q.y > 0.55 * H).reduce((a, b) => (b.z > a.z ? b : a)); const claw = pts.filter((q) => q.y < 0.25 * H).reduce((a, b) => (b.z > a.z ? b : a));
    const headPts = pts.filter((q) => q.z > mouth.z - 0.45 && q.y > 0.55 * H); const head = headPts.reduce((a, b) => a.add(b), v3()).divideScalar(headPts.length);
    W.mouthM = [mouth.x, mouth.y - 0.05, mouth.z - 0.05]; W.headM = [head.x, head.y, head.z]; W.clawM = [claw.x, claw.y, claw.z];
    console.warn('dragon H', H.toFixed(2), 'mouth', W.mouthM.map((x) => x.toFixed(2)).join(','), 'head', W.headM.map((x) => x.toFixed(2)).join(','), 'claw', W.clawM.map((x) => x.toFixed(2)).join(','));
    const pil = W.pillowMk(); g.userData.pillow = prop(pil);
    g.userData.pass = prop(T5.hallPass()); g.userData.pass.scale.setScalar(qn('pass', 2.5));
    const sn = new THREE.Group(); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.06 * S, 0.12 * S), W.feath.children[0].material); f.position.set((hash(i) - 0.5) * 0.18 * S, (hash(i + 1) - 0.5) * 0.08 * S, (hash(i + 2) - 0.5) * 0.12 * S); f.rotation.set(hash(i) * 3, hash(i + 3) * 3, hash(i + 5) * 3); sn.add(f); } g.userData.snout = prop(sn); }
  W.pass = prop(T5.hallPass()); W.pass.scale.setScalar(1.35);
  W.dive = [await divingHelmRig(W.m.get(W.lead)), await divingHelmRig(W.m.get(W.p1)), await divingHelmRig(W.m.get(W.p2))].map(prop);
  W.seaPupils = [{ c: W.p1, d: W.seaDesks[0] }, { c: W.p2, d: W.seaDesks[2] }]; W.seaPupilsVisible = true;
  W.helmA = prop(await astroHelmRig(W.m.get(W.lead), 1, qn('avo', 0.3))); W.helmD = prop(await astroHelmRig(null, qn('dhs', 2.4), 0.35));

  // ---- THE MOON: regolith with craters, stars, Earth in the black sky; the lone toilet cubicle door
  { const k = 'moon'; setG(k);
    const g = T5.moonGround(70, 3); g.position.copy(at(k)); W.sets[k].add(g);
    const st = T5.starfield(2600, 2500); st.position.copy(at(k)); W.sets[k].add(st);
    const earth = X.fitModel(await X.loadModel('sf775_earth'), { size: qn('earths', 14) }); earth.position.copy(at(k, qn('eax', 0.8), qn('eay', 40), qn('eaz', -70))); earth.rotation.y = 2.2; earth.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; if (o.material.emissive) { o.material.emissive = new THREE.Color('#223a5a'); o.material.emissiveIntensity = 0.3; } } }); W.sets[k].add(earth);
    W.cubicle = T5.cubicleDoor(); W.cubicle.position.copy(at(k, 0, 0, -4)); W.sets[k].add(W.cubicle);
    point(k, '#cfe0ff', [2, 3, 2], qn('mfill', 6), 10);
  }
  W.mdust = fx(T5.moonDust(100));

  // ---- extras: villagers (cameos)
  const VH = W.m.get(W.lead).h * 0.78;
  const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); return v; };
  W.classV.forEach((e) => { e.v = mv(e.id); });
  W.hallV = [['lolly', -0.7, -12, -0.8, 3, 0.1], ['punchy', 0.9, 3, 0.8, -12, 0.55]].map(([id, x0, z0, x1, z1, ph]) => ({ v: mv(id), a: L('hall', x0, 0, z0), b: L('hall', x1, 0, z1), ph }));
  W.crowdV.forEach((e) => { e.v = mv(e.id); });
  W.joustCrowd = (t, cheer = 0) => { W.crowdV.forEach(({ v, p, yaw }, i) => { vPlace(v, p, yaw); v.root.position.y += cheer * 0.06 * S * Math.abs(Math.sin(t * 9 + i)); v.body('idle', t + i * 0.7); v.face({ eyes: blinkEyes(t, 9 + i) }); }); };
  W.villagers = [...W.classV.map((e) => e.v), ...W.hallV.map((e) => e.v), ...W.crowdV.map((e) => e.v)];

  // ---- the finish
  ctx.sky.visible = true;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  W.pl = installPonlai(ctx, { key: 0.16, strength: 0.4, minEx: 0.75, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  { const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) console.warn('ep775: local tone patch did not apply'); m.needsUpdate = true; }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.afx = installActionFX(ctx);
  // clipping boxes (world): the sea desk under the wrestle, the copier body under the rider
  const boxOf = (o, name, shrink = 0.02, skip = []) => () => { if (!o.visible) return null; const b = new THREE.Box3().setFromObject(o); b.expandByScalar(-shrink * S); return { name, lo: b.min, hi: b.max, skip }; };
  const topOf = (o, name) => () => { const f = boxOf(o, name, 0.01)(); if (!f) return null; f.lo = f.lo.clone(); f.lo.y = f.hi.y - 0.035 * S; return f; };   // just the desktop slab
  W.clipBoxes = { '*': [], wrestle: [topOf(W.desk1, 'desktop'), boxOf(W.desk1, 'desk', 0.04)], copier: [boxOf(W.copier, 'copier', 0.03)], seaclass: [topOf(W.desk1, 'desktop')] };
  W.shots = shots();
  window.__ep775 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, (t) => { W.tick(t); return renderAt(t); }, 1.0, T);
}
// the octopus's grip (IK on the nearest tentacle) and its tie, after the pose
function octoPost() {
  {
    if (W.octo.visible) { const d = W.octo.userData; W.octo.updateMatrixWorld(true);
      if (W.octoGrip) { let best = null, bd = 1e9; for (const ch of d.chains) { const p = ch[ch.length - 1].getWorldPosition(v3()), dd = p.distanceToSquared(W.octoGrip); if (dd < bd) { bd = dd; best = ch; } } if (best) ccd(best, W.octoGrip, 12, 0.7); }
      const tie = W.octoTie; tie.visible = true; tie.position.copy(W.octo.localToWorld(v3(0, qn('otiey', 1.0) * S, qn('otiez', 0.36) * S))); tie.quaternion.copy(wq(W.octo)); }
  }
}
