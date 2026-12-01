// ep776 UNH-016 "Your School Photo Blinks" (crash-sandbox stories/scripts/UNH-016_your_school_photo_blinks.md; 103 words, ~32 s,
// the wilder UNH spec: no music, every sentence leaves the last place behind, two battles). The school portrait on the hall wall
// blinks; photo day and the retake; the mistake; the playing field: the backpack traded for a catapult, the vice-principal
// launched; through a cloud ring into the Jurassic; the T-rex's raffle; the pool noodle against the samurai's katana in the ferns;
// the bow and the pop (you are now the T-rex, with your hair and a whistle); Antarctica under the aurora: penguins against a ghost
// pirate ship in a snowball war; the penguin captain's comb; perfect hair; the portrait on the wall blinks, and it is a penguin.
// Narrator Liam (ElevenLabs library voice, eleven-v4; tools/ep776/narr.py), each picture cut on its word. Models: Polyfork
// (School / Prehistoric Valley / Alpine parts, the rigged T-rex and penguins), Sketchfab CC-BY (catapult, kabuto, katana,
// skeleton, camera, umbrella light, comb, cannon, gong, frame, the pirate ship); props, costumes and VFX in engine/photo776.js.
// The portrait is a live render of the lead (or a penguin) in a small studio set, so it can blink.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as SC from '../engine/school771.js';
import * as PH from '../engine/photo776.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep776';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { lead: 'farm_trend_soft_boy', photo: 'farm_trend_coquette_girl', vp: 'farm_trend_rich_boy', sam: 'farm_trend_street_boy', eng: 'farm_trend_emo_boy' };
const REX_H = qn('rexh', 2.9);   // the T-rex's height (m)
const PEN_H = qn('penh', 0.95);  // a penguin's height (m)

// ---- light per set
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.1, contrast: 1.05, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const HALLE = { ...BASE, ...P({ hemiSky: '#f2ece2', hemiGround: '#6a5a4a', sunColor: '#ffe7c4' }), sunDir: v3(-0.6, 0.55, 0.6), sunI: qn('hsun', 1.6), hemiI: qn('hhem', 0.5), amb: 0.05, envI: 0.3, bounce: 0.3, exposure: qn('hx', 0.85) };
const TEALE = { ...BASE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74', sunColor: '#fff2dc' }), hemiI: 0.6, amb: 0.1, sunI: 2.4, sunDir: v3(0.55, 0.85, 0.75), saturation: 1.08, envI: 0.4, bounce: 0.4, exposure: 1.0 };
const FIELDE = { ...BASE, ...P({ sunColor: '#fff1dc', hemiSky: '#cfe2ff', hemiGround: '#4f6a32', haze: '#bcd6ee' }), sunDir: v3(0.55, 0.62, 0.55), sunI: qn('fsun', 3.0), hemiI: qn('fhem', 0.55), amb: 0.04, envI: 0.45, bounce: 0.35, exposure: qn('fx', 0.95), fogNear: 120 * S, fogFar: 900 * S };
const JUNGE = { ...BASE, ...P({ sunColor: '#ffcf8a', hemiSky: '#b9d6c0', hemiGround: '#3a4a22', haze: '#c9b9a0' }), sunDir: v3(-0.7, 0.42, -0.35), sunI: qn('jsun', 3.2), hemiI: qn('jhem', 0.5), amb: 0.04, envI: 0.35, bounce: 0.35, exposure: qn('jx', 1.0), saturation: 1.12, fogNear: 60 * S, fogFar: 1300 * S };
const ICEE = { ...BASE, ...P({ sunColor: '#bcd4ff', hemiSky: '#5f8f9a', hemiGround: '#2a3a5a', haze: '#1c2e4a' }), sunDir: v3(-0.45, 0.55, 0.6), sunI: qn('isun', 2.2), hemiI: qn('ihem', 0.55), amb: 0.05, envI: 0.35, bounce: 0.3, exposure: qn('ix', 1.0), saturation: 1.08, fogNear: 60 * S, fogFar: 700 * S };
const ENVS = { hall: HALLE, teal: TEALE, field: FIELDE, jungle: JUNGE, ice: ICEE, studio: HALLE };
const KEYS = { hall: qn('kha', 0.2), teal: 0.2, field: qn('kfi', 0.2), jungle: qn('kju', 0.2), ice: qn('kic', 0.16), studio: 0.2 };
const SHOTX = { hook: qn('xho', 0.66), wall: qn('xwa', 0.62), penguinP: qn('xpe', 0.66), retake: qn('xre', 0.88) };   // per-shot exposure (filled after the brightness pass)
const SHOTK = {};
const RIM = { warm: ['#ffd7a8', 1.1], cool: ['#cfe0ff', 1.0], ice: ['#8affc8', 1.4] };

// ---- the sets (metres); only the shot's set is shown
const ORG = { hall: [0, 0], teal: [150, 0], studio: [300, 0], field: [1000, 0], jungle: [2500, 0], ice: [4500, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);


// ---- helpers (ep769's)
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
    const part = (src.match(/t_(\w+?)\w*\.jpg/) || [])[1] || '';
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2], skin = r > 150 && r - b > 35 && r - gg > 12 && gg - b > 8;
      if (!skin) { const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), col = fn(px, py, r, gg, b, part, cv.width, cv.height); a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; }
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; c.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; n++; } }
  return n;
}
// paints: the principal's navy suit (a faint pinstripe), the janitor's grey overalls
const SUIT = (x, y, r, g, b) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.75 + 0.25 * l; const c = (x % 20) === 0 ? [62, 72, 104] : [34, 42, 70]; return c.map((v) => Math.round(v * k)); };
const OVERALL = (x, y, r, g, b) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.78 + 0.22 * l; return [124, 130, 136].map((v) => Math.round(v * k)); };
function hairOf(c) { const L0 = []; c.head.traverse((o) => { if (o.isMesh && o !== c.faceSheet && !(c.headParts || []).includes(o)) { const b = new THREE.Box3().setFromObject(o); L0.push({ o, b }); } }); return L0; }
// a prop riding a bone: parent it, at a world point taken in the rest pose (stays attached under any pose)
function attachAt(c, bone, obj, worldP, worldQ = null) { c.root.updateMatrixWorld(true); bone.updateMatrixWorld(true); const lp = bone.worldToLocal(worldP.clone()); bone.add(obj); obj.position.copy(lp); if (worldQ) obj.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQ)); obj.scale.divideScalar(bone.getWorldScale(v3()).x); return obj; }

// a model's long axis along +x (PCA of its vertices), base on y = 0, centred; returns a wrapper sized `len` metres along x
function alignLong(obj, len) {
  obj.updateMatrixWorld(true); const pts = []; const p = v3();
  obj.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); pts.push(p.clone().applyMatrix4(o.matrixWorld)); } });
  const c = pts.reduce((a, b) => a.add(b), v3()).divideScalar(pts.length);
  let cxx = 0, cxz = 0, czz = 0; for (const q of pts) { const dx = q.x - c.x, dz = q.z - c.z; cxx += dx * dx; cxz += dx * dz; czz += dz * dz; }
  const ang = 0.5 * Math.atan2(2 * cxz, cxx - czz);
  const inner = new THREE.Group(); inner.add(obj); obj.position.sub(c); inner.rotation.y = ang;
  const mid = new THREE.Group(); mid.add(inner); mid.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(mid); const sz = b.getSize(v3()), k = len / sz.x;
  const g = new THREE.Group(); const sc = new THREE.Group(); sc.scale.setScalar(k * S); sc.add(mid); mid.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.add(sc);
  g.userData.k = k; g.userData.size = sz.multiplyScalar(k); return g;
}

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { most: inLine(0, 'most'), retake: inLine(0, 'retake'), backpack: inLine(2, 'backpack'), catapult: inLine(2, 'catapult'), launch: inLine(2, 'launch'),
    vp: inLine(2, 'viceprincipal'), jurassic: inLine(2, 'jurassic'), trex: inLine(2, 'trex'), raffle: inLine(2, 'raffle'), one: inLine(3, 'one'), fight: inLine(3, 'fight'),
    samurai: inLine(3, 'samurai'), noodle: inLine(3, 'noodle'), bows: inLine(4, 'bows'), you4: inLine(4, 'you'), referee: inLine(5, 'referee'), snowball: inLine(5, 'snowball'),
    penguins: inLine(5, 'penguins'), ghost: inLine(5, 'ghost'), ship: inLine(5, 'ship'), hand: inLine(6, 'hand'), comb: inLine(6, 'comb'), hair: inLine(7, 'hair'),
    perfect: inLine(7, 'perfect'), blinking: inLine(8, 'blinking'), penguin: inLine(9, 'penguin') });
  // the fight's beats: three slashes, the bop
  T.F0 = T.samurai - 0.06; T.F1 = T.l4 - 0.04; const fd = T.F1 - T.F0;
  T.slash = [0, 1, 2].map((i) => T.F0 + fd * (0.13 + 0.215 * i)); T.bop = T.F0 + fd * 0.8;
  T.fire = T.ship - 0.1; T.whistle = T.penguins - 0.25;
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const ha = C('hall'), tl = C('teal'), fi = C('field'), ju = C('jungle'), ic = C('ice');
  add('hook', () => 0, 'hall', (u) => ({ pos: ha(qn('hcx', 1.25) + 0.05 * u, 1.5, qn('hcz', -0.75) - 0.3 * u), look: ha(2.1, 1.25, -4.95), fov: qn('hfov', 52) }), poseHook);
  add('retake', () => T.most - 0.06, 'hall', (u) => ({ pos: ha(0.9 - 0.25 * u, 1.45, 1.9 - 0.1 * u), look: ha(-1.7, 1.0, -2.6), fov: 62 }), poseRetake);
  add('mistake', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0, 1.15, 3.1 - 0.2 * u), look: tl(0, 0.88, 0), fov: 50 }), poseMistake);
  add('trade', () => T.l2 - 0.04, 'field', (u) => ({ pos: fi(5.4 - 0.4 * u, 1.5, 5.6 - 0.5 * u), look: fi(1.3, 1.2, 0.4), fov: 62 }), poseTrade);
  add('launch', () => T.launch - 0.06, 'field', (u, t) => { const vp = W.vpFly(t); return { pos: fi(-7.5, 1.1, 10.5), look: lp3(fi(0.2, 2.2, -1.0), vp, 0.8 * smooth(0.1, 0.8, u)), fov: 66 }; }, poseLaunch);
  add('ring', () => T.jurassic - 0.06, 'jungle', (u) => ({ pos: ju(14 + 1.5 * u, 74 - 3 * u, 20 - 1.5 * u), look: ju(6, 44 - 6 * u, -8), fov: 62 }), poseRing);
  add('raffle', () => T.trex - 0.06, 'jungle', (u) => ({ pos: ju(1.6 - 0.3 * u, 1.55, 4.6 - 0.35 * u), look: ju(0.0, 1.45, -0.6), fov: 60 }), poseRaffle);
  add('buy', () => T.l3 - 0.04, 'jungle', (u) => ({ pos: ju(4.2 - 0.2 * u, 1.6, 6.4 - 0.2 * u), look: ju(-0.6, 1.15, 0.6), fov: 64 }), poseBuy);
  add('fight', () => T.F0, 'jungle', (u) => { const a = THREE.MathUtils.degToRad(lerp(qn('oa0', -40), qn('oa1', 14), easeInOut(u))), r = lerp(qn('or0', 4.6), qn('or1', 3.9), u), c = W.fightC;
    return { pos: c.clone().add(M(Math.sin(a) * r, 1.05 + 0.25 * u, Math.cos(a) * r)), look: c.clone().add(M(0, 0.85, 0)), fov: 66 }; }, poseFight);
  add('bow', () => T.l4 - 0.04, 'jungle', (u) => { const c = W.fightC; return { pos: c.clone().add(M(-0.4 - 0.2 * u, 1.3, 3.9 - 0.2 * u)), look: c.clone().add(M(0.1, 0.95, 0)), fov: 62 }; }, poseBow);
  add('pop', () => T.you4 - 0.05, 'jungle', (u) => { const c = W.fightC; return { pos: c.clone().add(M(-1.9 - 0.2 * u, 1.75, 5.4 - 0.3 * u)), look: c.clone().add(M(-0.5, 1.45, 0)), fov: 64 }; }, posePop);
  add('ice', () => T.l5 - 0.04, 'ice', (u) => ({ pos: ic(qn('icx', 2.8) - 0.4 * u, 2.0, qn('icz', 8.8) - 0.4 * u), look: ic(-1.4, 1.5, -0.2), fov: 64 }), poseIce);
  add('war', () => T.snowball - 0.06, 'ice', (u, t) => { const k = smooth(T.snowball + 0.35, T.penguins - 0.15, t); const lk = lp3(ic(1.2, 2.0, 0.6), ic(-5.8, 0.8, -0.3), k);
    return { pos: lp3(ic(3.2, 2.2, 7.6), ic(-1.8, 1.6, 5.2), k), look: lk, fov: 64 }; }, poseWar);
  add('ship', () => T.ghost - 0.06, 'ice', (u, t) => { const f = smooth(T.fire + 0.08, T.fire + 0.55, t); return { pos: lp3(ic(5.6 - 0.4 * u, 0.9, 7.6 - 0.3 * u), ic(3.0, 1.6, 9.0), f), look: lp3(ic(12.5, 3.2, -0.5), ic(-4.5, 1.2, -0.2), f), fov: lerp(64, 68, f) }; }, poseShip);
  add('comb', () => T.l6 - 0.04, 'ice', (u) => ({ pos: ic(qn('cbx', -2.4) - 0.2 * u, 1.55, qn('cbz', 4.9) - 0.3 * u), look: ic(-2.7, 1.25, 0.3), fov: 60 }), poseComb);
  add('gleam', () => T.l7 - 0.04, 'ice', (u) => { const h = W.rexHeadW || ic(-3, 2.4, 0.5); return { pos: h.clone().add(M(qn('glx', 0.75) - 0.1 * u, 0.05, qn('glz', 2.6) - 0.3 * u)), look: h.clone().add(M(-0.25, -0.2, 0)), fov: 58 }; }, poseGleam);
  add('wall', () => T.l8 - 0.04, 'hall', (u) => ({ pos: ha(2.3, 1.55, -3.0 + 0.2 * u), look: ha(2.45, 1.6, -5), fov: 50 }), poseWall);
  add('penguinP', () => T.l9 - 0.04, 'hall', (u) => ({ pos: ha(2.45, 1.62, -3.5 + 0.25 * u), look: ha(2.45, 1.62, -5), fov: 52 }), poseWall);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the portrait (a live render of the studio set)
// mode 'lead': the lead's head and shoulders on the mottled backdrop; 'penguin': the penguin, googly eyes. blink: 0 open .. 1 shut
function portraitPose(t, mode, look = 0) {
  const st = W.studio;
  if (mode === 'lead') { const c = W.leadP; stand(c, L('studio', 0, 0, 0), 0); c.root.visible = true; c.neck.rotation.y = look; c.torso.rotation.y = 0.12;
    const bl = W.blinkK(t); face(c, 'neutral', t, 0, { closed: bl > 0.5 }); W.penP.visible = false; }
  else { W.leadP.root.visible = false; W.penP.visible = true; W.penP.position.copy(L('studio', 0, 0.62, 0)); W.penP.rotation.set(0, 0, 0); W.penEyes.set(W.blinkK(t)); }
  void st;
}
function renderPortrait(t, mode, look) {
  const r = ctx.renderer;
  portraitPose(t, mode, look);
  W.studioG.visible = true; W.scene.updateMatrixWorld(true);
  const prevT = r.getRenderTarget(), ex = r.toneMappingExposure, bg = W.scene.background, fog = W.scene.fog;
  W.scene.fog = null; W.scene.background = new THREE.Color('#000');
  const vis = []; for (const g of Object.values(W.skies)) { vis.push(g.visible); g.visible = false; }
  W.studioKey.intensity = qn('stk', 60); W.studioFill.intensity = qn('stf', 14);
  r.setRenderTarget(W.rt); r.clear(); r.render(W.scene, W.pcam); r.setRenderTarget(prevT);
  Object.values(W.skies).forEach((g, i) => { g.visible = vis[i]; });
  W.scene.fog = fog; W.scene.background = bg; r.toneMappingExposure = ex;
  W.studioKey.intensity = 0; W.studioFill.intensity = 0; W.leadP.root.visible = false; W.penP.visible = false;
}

// ---------------------------------------------------------------- the poses, one per picture
function hallExtras(t, queue = true) {
  W.queue.forEach(({ v, p, yaw }, i) => { vPlace(v, p, yaw); v.body('idle', t + i * 0.7); v.face({ eyes: blinkEyes(t, 3 + i) }); });
  void queue;
}
function photographer(t, shoot = -1) {
  const c = W.photo; stand(c, W.camP.clone().add(M(0, 0, 0.55)), Math.PI); c.root.visible = true;
  const cam = W.camTop; reach(c, W.leftSide, cam.clone().add(M(0.12, 0.02, 0.12)), v3(0.4, -1, 0.3), 1);
  const press = shoot > 0 ? Math.sin(Math.PI * clamp((t - shoot + 0.12) / 0.25)) : 0;
  reach(c, W.rightSide, cam.clone().add(M(-0.12, 0.06 - 0.02 * press, 0.06)), v3(-0.4, -1, 0.3), 1); c.torso.rotation.x = 0.12; c.neck.rotation.x = 0.25;
  face(c, 'happy', t, 0.6);
}
function poseHook(t, u) {
  const c = W.lead; stand(c, L('hall', qn('hlx', 1.6), 0, qn('hlz', -3.85)), qn('hly', 2.65)); c.neck.rotation.y = 0.12; c.neck.rotation.x = -0.12;
  for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * 0.2, 0.86, 0.12), v3((s === W.leftSide ? 1 : -1) * 0.4, -1, 0), 1);
  face(c, t > 0.9 ? 'surprised' : 'neutral', t, 0.4, { noBlink: true });
  W.portraitMode = 'lead'; W.portraitLook = -0.4; hallExtras(t); photographer(t);
}
function poseRetake(t, u) {
  const c = W.lead; sit(c, W.stoolP.clone().setY(0), 0, W.stoolTop * S); c.root.visible = true;
  for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * 0.16, 0.6, 0.32), v3((s === W.leftSide ? 1 : -1) * 0.3, -1, 0.2), 1);
  face(c, t < T.retake ? 'grin' : 'happy', t, 0.2, { closed: t > T.retake - 0.02 && t < T.retake + 0.12 });
  photographer(t, T.retake); W.portraitMode = 'lead'; W.portraitLook = -0.4; hallExtras(t);
}
function poseMistake(t, u) {
  const c = W.lead; stand(c, L('teal', 0, 0, 0), 0);
  // the lead holds up the blinking portrait; a slow head shake
  const fh = W.frameHeld; fh.visible = true; const hp = L2W(c, 0, qn('fhy', 0.42), 0.36); fh.position.copy(hp); fh.rotation.set(0, 0, 0);
  for (const s of [0, 1]) reach(c, s, hp.clone().add(M((s === W.leftSide ? 1 : -1) * 0.19, 0.25, -0.03)), v3((s === W.leftSide ? 1 : -1) * 0.4, -1, -0.2), 1);
  c.neck.rotation.y = 0.25 * Math.sin((t - T.l1) * 9) * smooth(T.l1 + 0.3, T.l1 + 0.6, t); c.neck.rotation.x = 0.05;
  face(c, 'skeptic', t, 0.5); W.portraitMode = 'lead'; W.portraitLook = 0;
}
// the field: the catapult (its arm on a pivot), the engineer, the lead with his backpack, the vice-principal in the cup
function vpInCup(t) {
  const c = W.vp, cup = W.cupW(); sit(c, cup.clone().add(M(0, -0.02, 0)).setY(0), W.catYaw + Math.PI, 0); c.root.position.y = cup.y - W.m.get(c).hip * 0.98 + qn('vpdy', -0.5) * S;
  c.legs.forEach((l) => { l.rotation.x = -1.35; }); c.knee.forEach((k) => { k.rotation.x = 1.7; });
  c.root.updateMatrixWorld(true); vpWrite(c, t);
}
function vpWrite(c, t) {
  W.clip.visible = true; const cp = L2W(c, 0.08 * W.sx, 0.98, 0.32); W.clip.position.copy(cp); W.clip.rotation.set(-0.8, c.root.rotation.y, 0);
  reach(c, W.leftSide, cp.clone().add(M(0, -0.02, -0.02)), v3(0.4, -1, 0), 1);
  const wr = cp.clone().add(v3(0.05 * Math.sin(t * 13), 0.03 + 0.02 * Math.sin(t * 7), 0.04).multiplyScalar(S)); reach(c, W.rightSide, wr, v3(-0.4, -1, 0.2), 1);
  face(c, 'focused', t, 0.7); c.neck.rotation.x = 0.35;
}
function poseTrade(t, u) {
  W.catArm(0); vpInCup(t);
  const c = W.lead, e = W.eng; stand(c, L('field', 1.9, 0, 2.0), -Math.PI / 2 - 0.5); stand(e, L('field', 0.55, 0, 1.25), Math.PI / 2 + 0.25);
  const k = smooth(T.backpack - 0.2, T.backpack + 0.45, t), mid = L2W(c, 0, 1.0, 0.5).lerp(L2W(e, 0, 1.0, 0.5), 0.5);
  W.pack.visible = true; const hp = lp3(L2W(c, 0, 1.0, 0.3), mid, Math.min(1, k * 1.6)).lerp(L2W(e, 0, 0.98, 0.32), smooth(0.55, 1, k));
  W.pack.position.copy(hp).add(M(0, -0.25, 0)); W.pack.rotation.set(0, c.root.rotation.y + Math.PI, 0);
  if (k < 0.7) reach(c, W.rightSide, hp.clone().add(M(0, 0.08, 0)), v3(-0.3, -1, 0.3), 1);
  reach(e, W.leftSide, hp.clone().add(M(0, 0.08, 0.02)), v3(0.3, -1, 0.3), smooth(0.25, 0.55, k));
  // the engineer gives him the trigger rope; he takes it in his left hand
  const rk = smooth(T.catapult - 0.4, T.catapult + 0.1, t), rh = lp3(L2W(e, -0.25 * W.sx, 0.9, 0.35), L2W(c, 0.25 * W.sx, 0.95, 0.4), rk);
  reach(e, W.rightSide, rh, v3(-0.3, -1, 0.3), 1 - smooth(0.85, 1, rk)); reach(c, W.leftSide, rh, v3(0.3, -1, 0.3), smooth(0.6, 1, rk));
  W.rope.set(W.trigW(), rh);
  face(c, k > 0.5 ? 'happy' : 'neutral', t, 0.3); face(e, 'smug', t, 0.8); e.neck.rotation.y = 0.2;
}
function poseLaunch(t, u) {
  const sw = smooth(T.launch + 0.02, T.launch + 0.26, t); W.catArm(sw);
  if (t < T.launch + 0.12) vpInCup(t); else { const c = W.vp, p = W.vpFly(t); stand(c, p.clone().add(M(0, -0.9, 0)), W.catYaw + Math.PI); c.root.rotation.x = -0.9 + (t - T.launch) * 1.8;
    c.legs.forEach((l, i) => { l.rotation.x = -0.5 + 0.4 * Math.sin(t * 12 + i * 3); }); c.knee.forEach((k) => { k.rotation.x = 0.6; }); vpWrite(c, t); }
  const c = W.lead; stand(c, L('field', 1.9, 0, 2.0), -Math.PI / 2 - 0.5); const yank = smooth(T.launch - 0.1, T.launch + 0.05, t); c.torso.rotation.x = -0.25 * yank;
  const rh = L2W(c, 0.25 * W.sx, 0.95 - 0.1 * yank, 0.4 - 0.25 * yank); reach(c, W.leftSide, rh, v3(0.3, -1, 0.3), 1); W.rope.set(W.trigW(), rh);
  face(c, 'grin', t); const e = W.eng; stand(e, L('field', 0.55, 0, 1.25), Math.PI / 2 + 0.25); e.neck.rotation.x = -0.4 * sw; face(e, 'surprised', t);
  W.pack.visible = true; W.pack.position.copy(L2W(e, 0, 0.75, 0.3)); reach(e, W.leftSide, L2W(e, 0, 0.98, 0.32), v3(0.3, -1, 0.3), 1);
}
function poseRing(t, u) {
  const c = W.vp, p = W.ringVP(t); stand(c, p, 0.3); c.root.rotation.x = Math.PI * 0.62; c.root.rotation.z = 0.2 * Math.sin(t * 3);
  c.legs.forEach((l, i) => { l.rotation.x = 0.2 * Math.sin(t * 11 + i * 3); }); vpWrite(c, t); face(c, 'focused', t);
}
function rexAt(p, yaw, clip = 'Idle', t = 0) { const r = W.rex; r.root.visible = true; r.root.position.copy(p); r.root.rotation.set(0, yaw, 0); r.play(clip, t); return r; }
function poseRaffle(t, u) {
  const r = rexAt(W.rexTable, 0, 'Idle', t); W.rexHair.visible = false; W.rexWhistle.visible = false;
  // the tiny right arm holds a ticket out across the table; the jaw talks
  const k = smooth(T.trex - 0.1, T.trex + 0.35, t), B = r.B;
  B.RightUpperArm.rotation.x += -0.9 * k; B.RightLowerArm.rotation.x += -0.6 * k; B.LeftUpperArm.rotation.x += -0.3; B.Jaw.rotation.x += 0.18 * Math.max(0, Math.sin(t * 9)) * smooth(T.raffle - 0.2, T.raffle, t);
  B.Neck.rotation.x += 0.25; B.Head.rotation.x += 0.15;
  W.tix.visible = true; r.root.updateMatrixWorld(true); W.tix.position.copy(B.RightManus.localToWorld(v3(0, 0, 0))).add(M(0, -0.02, 0.06)); W.tix.rotation.set(-0.4, 0, 0.2);
  raffleTable(); jungleExtras(t);
}
function raffleTable() { W.tin.visible = W.roll.visible = true; }
function poseBuy(t, u) {
  const r = rexAt(W.rexTable, 0, 'Idle', t); W.rexHair.visible = false; W.rexWhistle.visible = false; const B = r.B; raffleTable();
  // the lead walks up, hands over a coin, takes the ticket; the T-rex swings its tail into the gong; the samurai steps out and draws
  const c = W.lead, wk = clamp((t - T.l3) / 0.4), p = lp3(L('jungle', 1.9, 0, 2.5), L('jungle', 0.45, 0, 1.0), easeOut(wk));
  stand(c, p, Math.PI + 0.25); if (wk < 1) walkPose(c, (t - T.l3) * 9, 0.7 * (1 - wk));
  const give = smooth(T.l3 + 0.25, T.l3 + 0.45, t), take = smooth(T.l3 + 0.45, T.l3 + 0.65, t);
  B.RightUpperArm.rotation.x += -0.9; B.RightLowerArm.rotation.x += -0.6; r.root.updateMatrixWorld(true);
  const rexHand = B.RightManus.localToWorld(v3(0, 0, 0));
  const hand = lp3(L2W(c, -0.2, 0.9, 0.3), rexHand.clone().add(M(0, -0.05, 0.12)), Math.sin(Math.PI * clamp(give + take * 0.5)) * 0.9 + 0.1 * take);
  reach(c, W.rightSide, hand, v3(-0.3, -1, 0.3), 1);
  W.coin.visible = give < 0.95 || take < 0.2; W.coin.position.copy(give < 0.95 ? handOf(c, W.rightSide) : rexHand);
  W.tix.visible = true; W.tix.position.copy(take > 0.5 ? handOf(c, W.rightSide) : rexHand.clone().add(M(0, -0.02, 0.06))); W.tix.rotation.set(-0.4, 0, 0.2);
  face(c, 'happy', t, 0.4);
  const gong = T.l3 + 0.75, sw = Math.sin(Math.PI * clamp((t - gong + 0.25) / 0.45));
  B.Tail.rotation.y += 0.6 * sw; B.TailMid.rotation.y += 0.5 * sw; B.Hips.rotation.y += 0.15 * sw;
  W.gongHit = gong;
  // the samurai: out of the ferns, then the draw
  const s = W.sam, sk = smooth(T.fight - 0.15, T.samurai - 0.1, t), sp = lp3(L('jungle', -3.4, 0, -1.4), L('jungle', -2.3, 0, 0.6), sk);
  stand(s, sp, 0.9); if (sk > 0 && sk < 1) walkPose(s, t * 8, 0.6);
  s.root.visible = t > T.fight - 0.25; samuraiGuard(s, t, smooth(T.samurai - 0.35, T.samurai - 0.08, t));
  jungleExtras(t);
}
// ---- the fight. Katana in the samurai's local frame: grip G, blade direction from the swing angle a (0 forward, + up/back) and roll
function swingA(t) {
  let a = -0.25, roll = 0;
  T.slash.forEach((ts, i) => { const w = clamp((t - (ts - 0.26)) / 0.26), s = clamp((t - ts) / 0.11), f = clamp((t - ts - 0.11) / 0.25);
    if (t > ts - 0.26 && t < ts + 0.4) { roll = [0.55, -0.55, 0.15][i]; a = t < ts ? lerp(-0.25, 2.3, easeInOut(w)) : t < ts + 0.11 ? lerp(2.3, -1.35, s) : lerp(-1.35, -0.4, easeInOut(f)); } });
  return { a, roll };
}
function katanaLocal(t, draw = 1) {
  const { a, roll } = swingA(t), up = Math.max(0, Math.sin(a));
  const G = v3(0.04, 1.02 + 0.32 * up, 0.28 + 0.12 * Math.cos(a));
  const D = v3(0, Math.sin(a), Math.cos(a)).applyAxisAngle(v3(0, 0, 1), roll).normalize();
  if (draw < 1) { const sheath = v3(0.22, 0.95, 0.15), sd = v3(-0.5, 0.25, 1).normalize(); return { G: G.lerp(sheath, 1 - draw), D: D.lerp(sd, 1 - draw).normalize() }; }
  return { G, D };
}
function samuraiGuard(s, t, draw = 1) {
  const { G, D } = katanaLocal(t, draw); s.root.updateMatrixWorld(true);
  const gw = L2W(s, G.x, G.y, G.z), dw = D.clone().applyQuaternion(s.root.quaternion);
  const kt = W.katana; kt.visible = true; kt.position.copy(gw); kt.quaternion.setFromUnitVectors(v3(0, 0, 1), dw);
  reach(s, W.rightSide, gw.clone().addScaledVector(dw, -0.05 * S), v3(-0.3, -1, 0.2), 1); reach(s, W.leftSide, gw.clone().addScaledVector(dw, -0.15 * S), v3(0.3, -1, 0.2), 1);
  return { gw, dw };
}
const NL = [1.45, 1.05, 0.66, 0.3];
function noodleLen(t) { let n = 0; T.slash.forEach((ts) => { if (t >= ts + 0.06) n++; }); return NL[n]; }
function noodleLocal(t) { const bob = 0.03 * Math.sin(t * 7); return { G: v3(-0.02, 1.0 + bob, 0.3), D: v3(0, 0.42, 1).normalize() }; }
function poseFight(t, u) {
  const c = W.lead, s = W.sam, C0 = W.fightC;
  const lunge = Math.sin(Math.PI * clamp((t - T.bop + 0.35) / 0.5));
  stand(c, C0.clone().add(M(-0.82 + 0.35 * lunge, 0, 0.05)), Math.PI / 2); stand(s, C0.clone().add(M(0.82, 0, -0.05)), -Math.PI / 2);
  // stances: knees bent, the lead on his toes; the samurai's step into each cut
  for (const ch of [c, s]) { ch.legs[0].rotation.x = -0.35; ch.legs[1].rotation.x = 0.3; ch.knee.forEach((k) => { k.rotation.x = 0.35; }); ch.hips.position.y = ch.hipY - 0.05; }
  const { a } = swingA(t); s.torso.rotation.x = 0.25 * Math.max(0, -a) * 0.5; s.torso.rotation.y = -0.15 * Math.sin(a);
  samuraiGuard(s, t, 1);
  // the noodle: two hands, en garde; on the bop it comes down on the helmet
  const nl = noodleLen(t), { G, D } = noodleLocal(t);
  let gw = L2W(c, G.x, G.y, G.z), dw = D.clone().applyQuaternion(c.root.quaternion);
  if (lunge > 0) { const hel = W.helmetTop(); const ang = lerp(1.2, -0.3, smooth(T.bop - 0.3, T.bop, t)); dw = v3(0, Math.sin(ang), Math.cos(ang)).applyQuaternion(c.root.quaternion); gw = lp3(gw, hel.clone().addScaledVector(dw, -nl * S).add(M(0, 0.02, 0)), smooth(T.bop - 0.3, T.bop, t)); }
  W.noodle.visible = true; W.noodle.set(nl); W.noodle.position.copy(gw); W.noodle.quaternion.setFromUnitVectors(v3(0, 1, 0), dw);
  reach(c, W.rightSide, gw.clone().addScaledVector(dw, 0.02 * S), v3(-0.3, -1, 0.3), 1); reach(c, W.leftSide, gw.clone().addScaledVector(dw, 0.12 * S), v3(0.3, -1, 0.3), 1);
  face(c, t > T.slash[0] + 0.1 ? 'determined' : 'focused', t, 0.4);
  // the helmet's wobble after the bop
  const hb = t - T.bop; W.kabutoWob = hb > 0 ? 0.35 * Math.exp(-hb * 5) * Math.sin(hb * 30) : 0;
  noodlePieces(t);
}
// sliced pieces: each flies off from where it was cut, spins, lands in the ferns and lies there
function noodlePieces(t) {
  W.pieces.forEach((pc, i) => { const ts = T.slash[i] + 0.06; pc.visible = t >= ts; if (!pc.visible) return;
    const r = t - ts, s0 = W.pieceStart[i] || (W.pieceStart[i] = pieceStart(i)), g = 9.8 * S;
    const fly = Math.min(r, s0.land), p = s0.p.clone().add(s0.v.clone().multiplyScalar(fly)); p.y -= 0.5 * g * fly * fly; p.y = Math.max(p.y, W.fightC.y + 0.04 * S);
    pc.position.copy(p); pc.rotation.set(s0.w.x * fly, s0.w.y * fly, s0.w.z * fly + (r > s0.land ? 0 : 0)); if (r > s0.land) pc.rotation.set(Math.PI / 2, s0.w.y * s0.land, 0); });
}
function pieceStart(i) {
  const tCut = T.slash[i] + 0.06, c = W.lead; const save = c.root.rotation.y; void save;
  // the piece's centre at the cut: along the noodle from the grip, between the new and old length
  const { G, D } = noodleLocal(tCut); const yaw = Math.PI / 2, q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw);
  const base = W.fightC.clone().add(M(-0.82, 0, 0.05)).add(G.clone().applyQuaternion(q).multiplyScalar(S)), dw = D.clone().applyQuaternion(q);
  const mid = (NL[i] + NL[i + 1]) / 2, p = base.clone().addScaledVector(dw, mid * S);
  const v = v3((0.6 + 0.6 * hash(i)) * (i % 2 ? 1 : -0.4), 2.6 + 1.2 * hash(i + 2), (hash(i + 4) - 0.5) * 2.2).multiplyScalar(S);
  const vy = v.y, land = (vy + Math.sqrt(vy * vy + 2 * 9.8 * S * (p.y - W.fightC.y - 0.04 * S))) / (9.8 * S);
  return { p, v, w: v3(9 + 6 * hash(i), 7 * hash(i + 1), 11 * hash(i + 3)), land };
}
function poseBow(t, u) {
  const c = W.lead, s = W.sam, C0 = W.fightC; stand(c, C0.clone().add(M(-0.82, 0, 0.05)), Math.PI / 2); stand(s, C0.clone().add(M(0.82, 0, -0.05)), -Math.PI / 2);
  // he sheathes (the blade slides into the saya at the left hip), then bows low from the hips
  const sh = smooth(T.l4 + 0.05, T.bows - 0.05, t), bow = smooth(T.bows - 0.1, T.bows + 0.35, t);
  { const G = v3(0.26 * W.sx, 0.86 - 0.05 * sh, 0.18), D = v3(0.15 * W.sx, -0.75, lerp(0.6, -0.4, sh)).normalize(); s.root.updateMatrixWorld(true);
    const gw = L2W(s, G.x, G.y, G.z), dw = D.applyQuaternion(s.root.quaternion); const kt = W.katana; kt.visible = true; kt.position.copy(gw); kt.quaternion.setFromUnitVectors(v3(0, 0, 1), dw);
    reach(s, W.rightSide, gw, v3(-0.3, -1, 0.2), 1); reach(s, W.leftSide, L2W(s, -0.18 * W.sx, 0.62, 0.12), v3(0.3, -1, 0), 1); }
  s.torso.rotation.x = 0.95 * bow; s.neck.rotation.x = 0.3 * bow;
  // the lead with the stub
  const nl = NL[3], gw = L2W(c, -0.02, 1.0, 0.3), dw = v3(0, 0.9, 0.45).normalize().applyQuaternion(c.root.quaternion);
  W.noodle.visible = true; W.noodle.set(nl); W.noodle.position.copy(gw); W.noodle.quaternion.setFromUnitVectors(v3(0, 1, 0), dw);
  reach(c, W.rightSide, gw.clone().addScaledVector(dw, 0.03 * S), v3(-0.3, -1, 0.3), 1); face(c, bow > 0.5 ? 'surprised' : 'focused', t, 0.3);
  noodlePieces(t); W.kabutoWob = 0;
}
function posePop(t, u) {
  const s = W.sam, C0 = W.fightC; stand(s, C0.clone().add(M(0.82, 0, -0.05)), -Math.PI / 2); s.torso.rotation.x = 0.95; s.neck.rotation.x = 0.3; W.katana.visible = false;
  for (const sd of [0, 1]) reach(s, sd, L2W(s, (sd === W.leftSide ? 1 : -1) * 0.18, 0.62, 0.12), v3((sd === W.leftSide ? 1 : -1) * 0.3, -1, 0), 1);
  // you are now the T-rex: the lead's hair on its head, a whistle round its neck; a proud little roar
  const r = rexAt(C0.clone().add(M(-1.0, 0, 0.0)), Math.PI / 2 - 0.6, 'Idle', t); W.rexHair.visible = true; W.rexWhistle.visible = true;
  const roar = Math.sin(Math.PI * clamp((t - T.you4 - 0.35) / 0.7)); r.B.Jaw.rotation.x += 0.45 * roar; r.B.Neck.rotation.x += -0.25 * roar; r.B.Head.rotation.x += -0.2 * roar;
  W.noodle.visible = true; W.noodle.set(NL[3]); W.noodle.position.copy(C0.clone().add(M(-0.4, 0.04, 0.6))); W.noodle.rotation.set(Math.PI / 2, 0, 0.4);
  noodlePieces(t); W.hairMess = 1;
}
// ---- Antarctica
function penguinsAt(t, mode = 'idle', throwT = null) {
  W.pens.forEach((p, i) => { const b = W.penBase[i]; p.root.visible = true; p.root.position.copy(b.p); p.root.rotation.set(0, b.yaw, 0);
    p.play(mode === 'walk' ? 'Walk' : 'Idle', t + i * 0.37);
    if (throwT) { const th = throwT(i); if (th >= 0) { const B = p.B, k = Math.sin(Math.PI * clamp(th / 0.35)); if (B.RightWing) B.RightWing.rotation.z += -1.6 * k; p.root.position.y += 0.08 * S * k; } } });
}
function shipAt(t) { W.ship.visible = true; W.ship.position.copy(W.shipP).add(M(0, 0.35 * Math.sin(t * 1.3), 0)); W.ship.rotation.set(0.02 * Math.sin(t * 0.9), W.shipYaw, 0.03 * Math.sin(t * 1.1));
  W.crew.forEach((k, i) => { k.o.visible = true; k.o.position.copy(k.p).add(M(0, 0.35 * Math.sin(t * 1.3) + 0.04 * Math.abs(Math.sin(t * 6 + i)), 0)); k.o.rotation.set(0, k.yaw + 0.25 * Math.sin(t * 3 + i), 0); }); }
function rexReferee(t, p, yaw, blow = -1) {
  const r = rexAt(p, yaw, 'Idle', t); W.rexHair.visible = true; W.rexWhistle.visible = true;
  if (blow > 0) { const k = Math.sin(Math.PI * clamp((t - blow) / 0.5)); r.B.Neck.rotation.x += -0.3 * k; r.B.Head.rotation.x += -0.25 * k; r.B.RightUpperArm.rotation.x += -1.0 * k; W.whistleBlow = k; }
  return r;
}
function poseIce(t, u) {
  penguinsAt(t, 'idle'); shipAt(t);
  const wk = clamp((t - T.l5) / 1.4); const r = rexAt(lp3(L('ice', 3.5, 0, 1.6), L('ice', 1.2, 0, 0.6), easeOut(wk)), -Math.PI / 2 + 0.5, wk < 1 ? 'Walk' : 'Idle', t);
  W.rexHair.visible = true; W.rexWhistle.visible = true; void r; W.hairMess = 1;
}
function warThrows() {
  if (W._throws) return W._throws; const A = [];
  for (let i = 0; i < 26; i++) { const fromPen = i % 2 === 0, t0 = T.snowball - 0.2 + i * 0.075 + 0.03 * hash(i);
    const pa = fromPen ? W.penBase[i % W.penBase.length].p.clone().add(M(0.1, 0.75, 0)) : W.crew[i % W.crew.length].p.clone().add(M(-0.3, 1.2, 0));
    const pb = fromPen ? L('ice', 10 + 4 * hash(i), 1.5 + 2.5 * hash(i + 1), -1.5 + 3 * hash(i + 2)) : L('ice', -5.4 + 0.3 * hash(i), 0.9 + 0.3 * hash(i + 3), -3 + 5 * hash(i + 5));
    A.push({ t0, dur: 0.55 + 0.2 * hash(i + 7), a: pa, b: pb, arc: 1.0 + 0.8 * hash(i + 8), r: 0.075, from: fromPen ? 'pen' : 'ship', idx: i }); }
  W._throws = A; return A;
}
function poseWar(t, u) {
  const th = warThrows(); penguinsAt(t, 'idle', (i) => { const x = th.find((q) => q.from === 'pen' && (q.idx / 2) % W.pens.length === i && t >= q.t0 - 0.35 && t < q.t0); return x ? t - (x.t0 - 0.35) : -1; });
  shipAt(t); rexReferee(t, L('ice', 1.2, 0, 0.6), -0.2, T.whistle);
  W.hairMess = 1;
}
function poseShip(t, u) {
  shipAt(t); penguinsAt(t, 'idle');
  const r = rexReferee(t, L('ice', 1.2, 0, 0.6), 0.6, -1); void r;
  // the cannon on the ice beside the ship: a skeleton rams the giant snowball home, it fires
  W.cannon.visible = true; const rec = t > T.fire ? Math.exp(-(t - T.fire) * 6) * Math.sin(Math.min(Math.PI, (t - T.fire) * 12)) : 0;
  W.cannon.position.copy(W.cannonP).add(M(0.25 * rec, 0, 0)); W.gunner.o.visible = true; W.gunner.o.position.copy(W.gunner.p); W.gunner.o.rotation.y = W.gunner.yaw + 0.3 * Math.sin(t * 5) * (t < T.fire ? 1 : 0);
  W.hairMess = 1;
}
function poseComb(t, u) {
  penguinsAt(t, 'idle'); shipAt(t);
  const r = rexReferee(t, W.rexComb, -Math.PI / 2 + 0.2, -1), bend = smooth(T.hand - 0.3, T.comb + 0.1, t);
  r.B.Neck.rotation.x += 0.45 * bend; r.B.Head.rotation.x += 0.35 * bend; r.B.Spine.rotation.x += 0.15 * bend;
  // the captain on the wall holds up the comb in its flipper
  const cp = W.captain; cp.root.visible = true; cp.root.position.copy(W.capP); cp.root.rotation.set(0, Math.PI / 2 + 0.25, 0); cp.play('Idle', t); capHat();
  const up = smooth(T.hand - 0.25, T.hand + 0.1, t); if (cp.B.RightWing) cp.B.RightWing.rotation.z += -1.9 * up; cp.root.updateMatrixWorld(true);
  const ch = cp.B.Head.localToWorld(v3(0, 0, 0)); W.combM.visible = true; W.combM.position.copy(ch).add(M(lerp(0.15, 0.3, up), lerp(-0.35, 0.3, up), 0.12)); W.combM.rotation.set(0, 0, qn('combr', 0.25));
  W.hairMess = 1;
}
function poseGleam(t, u) {
  penguinsAt(t, 'idle'); shipAt(t);
  const r = rexReferee(t, W.rexComb, -Math.PI / 2 + 0.2, -1); r.B.Neck.rotation.x += 0.45; r.B.Head.rotation.x += 0.35; r.B.Spine.rotation.x += 0.15;
  const cp = W.captain; cp.root.visible = true; cp.root.position.copy(W.capP); cp.root.rotation.set(0, Math.PI / 2 + 0.25, 0); cp.play('Idle', t); capHat();
  // one stroke front to back across the hair
  const st = smooth(T.l7 + 0.15, T.hair + 0.1, t); r.root.updateMatrixWorld(true); W.rexHeadW = W.rexHairTop();
  const a = W.rexHairFront(), b = W.rexHairBack(), cpos = lp3(a, b, st).add(M(0, 0.04, 0));
  W.combM.visible = true; W.combM.position.copy(cpos); W.combM.rotation.set(0, Math.PI / 2 - 0.6, Math.PI / 2 - 0.2);
  if (cp.B.RightWing) cp.B.RightWing.rotation.z += -2.1;
  W.hairMess = 1 - st; W.hairShine = smooth(T.perfect - 0.2, T.perfect + 0.1, t);
  const grin = smooth(T.perfect - 0.1, T.perfect + 0.2, t); r.B.Jaw.rotation.x += 0.1 * grin;
}
function poseWall(t, u) {
  W.portraitMode = W.shName === 'penguinP' ? 'penguin' : 'lead'; W.portraitLook = W.shName === 'penguinP' ? 0 : 0.0; hallExtras(t);
}
function capHat() { const cp = W.captain; cp.root.updateMatrixWorld(true); const hp = cp.B.Head.localToWorld(v3(0, 0, 0)); if (Q.get('probe')) console.warn('HAT', (hp.y / S).toFixed(2), (cp.root.position.y / S).toFixed(2), JSON.stringify(Object.keys(cp.B))); W.hat.visible = true; W.hat.position.copy(hp).add(M(0, qn('hatY', 0.12), 0)); W.hat.rotation.set(0, cp.root.rotation.y + Math.PI / 2, 0.15); }
// ---- extras (cameos): the photo queue in the hall; small dinosaurs in the jungle
function jungleExtras(t) { W.pter.forEach((p, i) => { p.root.visible = true; const a = t * 0.25 + i * 2.1; p.root.position.copy(L('jungle', -12 + 30 * Math.cos(a) * 0.3 + i * 8, 22 + 2 * Math.sin(a * 2), -30 + 6 * Math.sin(a))); p.root.rotation.set(0, -a + i, 0.25 * Math.sin(t * 2 + i)); p.play('Idle', t + i); }); }

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  let env = ENVS[W.set] || HALLE;
  if (SHOTX[W.shName]) env = { ...env, exposure: env.exposure * SHOTX[W.shName] };
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: (KEYS[W.set] ?? 0.2) * (SHOTK[W.shName] ?? 1) });
  X.WIND.value = t;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  W.studioG.visible = false;
  W.skies.day.visible = W.set === 'field'; W.skies.jungle.visible = W.set === 'jungle'; W.skies.night.visible = W.set === 'ice';
  for (const c of W.cast) { c.root.visible = false; c.torso.rotation.set(0, 0, 0); }
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const r of W.rigs) r.root.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) if (k === W.set) l.intensity = i;
  W.portraitMode = null; W.kabutoWob = 0; W.hairMess = 0; W.hairShine = 0; W.whistleBlow = 0; W.rexHeadW = null; W.gongHit = -9;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  if (Q.get('lineup')) return lineup(t);
  // the kabuto's wobble; the T-rex's hair (messy before the comb, shining after)
  W.kabuto.rotation.z = W.kabutoWob; W.kabuto.rotation.x = W.kabutoWob * 0.4;
  W.rexHairParts.forEach(({ o, r0, s0: sc }, i) => { const m = W.hairMess; o.rotation.set(r0.x + 0.3 * m * (hash(i) - 0.5), r0.y + 0.4 * m * (hash(i + 1) - 0.5), r0.z + 0.35 * m * (hash(i + 2) - 0.5)); o.scale.copy(sc).multiplyScalar(1 + 0.12 * m * hash(i + 3)); });
  W.hairMats.forEach(({ m, r0, c0 }) => { m.roughness = lerp(r0, 0.18, W.hairShine); m.color.copy(c0).multiplyScalar(1 + 0.25 * W.hairShine); });
  if (W.rexWhistle.visible) { const r = W.rex; r.root.updateMatrixWorld(true); const n = r.B.Neck.localToWorld(v3(0, 0, 0)), hd = r.B.Head.localToWorld(v3(0, 0, 0)), yaw = r.root.rotation.y, fw = v3(Math.sin(yaw), 0, Math.cos(yaw));
    W.rexWhistle.position.copy(n).lerp(hd, qn('whl', 0.2)).addScaledVector(fw, qn('whf', 0.0) * S).add(M(0, qn('whd', -0.12), 0)); W.rexWhistle.rotation.set(qn('whx', 0.35), yaw, 0, 'YXZ'); }
  W.scene.updateMatrixWorld(true);
  if (W.portraitMode) renderPortrait(t, W.portraitMode, W.portraitLook);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const rq = Q.get('rexcam'); if (rq) { const o = rq.split(',').map(Number), h = W.rex.B.Head.localToWorld(v3(0, 0, 0)); sh = { ...sh, pos: h.clone().add(M(o[0], o[1], o[2])), look: h.clone().add(M(0, o[3] || 0, 0)), fov: o[4] || 30 }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = W.set === 'ice' ? RIM.ice : ['hall', 'jungle'].includes(W.set) ? RIM.warm : RIM.cool;
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe2')) { const f = (o) => { const p = o.getWorldPosition(v3()); let v = true; for (let x = o; x; x = x.parent) if (!x.visible) v = false; return (p.toArray().map((q) => (q / S).toFixed(2)).join(',')) + (v ? ' vis' : ' hid') + ' s' + o.getWorldScale(v3()).x.toFixed(2); }; console.warn('P2 hat', f(W.hat), 'comb', f(W.combM), 'cap', f(W.captain.root), 'camera', f(ctx.camera)); }
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, W.cast.filter((c) => c.root.visible).map((c) => c.avatar + ':' + c.root.position.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' '));
  // ---- VFX (vfxkit + photo776), each a pure function of t, set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  let afx = {};
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  W.aur.U.uTime.value = t; W.ghostU.uTime.value = t;
  if (W.set === 'hall') { W.motes.visible = true; W.motes.update(t, sh.look.clone(), [3.2, 2.0, 3.2], () => 1); }
  if (W.shName === 'retake') { const fp = W.flashHead(); W.flash.visible = true; W.flash.update(t, T.retake, fp, 0.55); W.flashLight.intensity = qn('flI', 170) * Math.exp(-Math.max(0, t - T.retake) * 22) * (t >= T.retake - 0.005 ? 1 : 0); }
  if (W.shName === 'launch') { W.dust.visible = true; W.dust.update(t, L('field', 0, 0, 0), 6, 4, 0.6, 1.4); shock(T.launch + 0.2, W.cupW(), 0.04, 0.4); afx = { streak: 0.5 * Math.sin(Math.PI * clamp((t - T.launch - 0.1) / 0.4)), angle: -1.1 }; }
  if (W.shName === 'ring') { const cq = new THREE.Quaternion(); W.cring.visible = true; W.cring.update(t, T.jurassic + 0.25, L('jungle', 6, 60, -2), 7, cq); shock(T.jurassic + 0.25, L('jungle', 6, 60, -2), 0.05, 0.45); afx = { focus: 0.5 * Math.sin(Math.PI * clamp((t - T.jurassic) / 0.8)), cx: 0.5, cy: 0.45 }; }
  if (W.set === 'jungle' && W.shName !== 'ring') { W.mist.visible = true; W.mist.update(t, L('jungle', 0, 0, -4), 40, 30, 1.6, 7); W.fernLeaves.visible = true; W.fernLeaves.update(t, [{ t: Math.floor(t / 2.3) * 2.3, p: L('jungle', -2 + 4 * hash(Math.floor(t / 2.3)), 4.5, -1) }]); }
  if (W.set === 'jungle') { W.plume.visible = true; W.plume.update(t, W.craterW, 30, 120); W.embers.visible = true; W.embers.update(t, W.craterW.clone().add(M(0, -6, 0)), 30, 30, 26); }
  if (W.shName === 'buy') { const g = W.gongHit, gp = W.gongP; W.gongDisc.rotation.x = t > g ? 0.12 * Math.exp(-(t - g) * 3) * Math.sin((t - g) * 22) : 0; shock(g, gp, 0.06, 0.6); shock(g + 0.18, gp, 0.035, 0.6); W.glints.update(t, g, 0.8, (i) => gp.clone().add(M((hash(i) - 0.5) * 0.9, (hash(i + 1) - 0.5) * 0.9, 0.1)), 0.08); }
  if (W.shName === 'fight') {
    // the katana's trail (its pose at t, t - dt ...), the leaves bursting at each cut, speed streaks on each slash, the bop's impact frame
    const smp = []; for (let i = 0; i < 9; i++) { const ti = t - i / 120, { G, D } = katanaLocal(ti), q = W.sam.root.quaternion; const gw = W.sam.root.localToWorld(v3(G.x * S, G.y * S, G.z * S)), dw = D.clone().applyQuaternion(q); smp.push({ base: gw.clone().addScaledVector(dw, 0.08 * S), tip: gw.clone().addScaledVector(dw, 0.8 * S) }); }
    W.trail.set(smp); W.trail.visible = W.trail.visible;
    const bursts = T.slash.map((ts, i) => ({ t: ts + 0.06, p: (W.pieceStart[i] || pieceStart(i)).p, dir: v3(0, 0.5, 0) }));
    bursts.push({ t: T.bop, p: W.helmetTop(), dir: v3(0, 1, 0) }); W.leafFx.visible = true; W.leafFx.update(t, bursts);
    let st = 0; T.slash.forEach((ts) => { st = Math.max(st, Math.sin(Math.PI * clamp((t - ts + 0.04) / 0.2))); });
    afx = { streak: 0.65 * st, angle: 0.5, focus: 0.35 * Math.sin(Math.PI * clamp((t - T.bop + 0.25) / 0.6)), cx: 0.5, cy: 0.42 };
    if (t >= T.bop && t < T.bop + 2 / 60) afx.impact = 1;
    shock(T.bop, W.helmetTop(), 0.05, 0.45); W.glints.update(t, T.bop, 0.7, (i, q) => W.helmetTop().add(M((hash(i) - 0.5) * 0.5, 0.1 + 0.35 * q, (hash(i + 1) - 0.5) * 0.4)), 0.07);
  }
  if (W.shName === 'fight' || W.shName === 'bow' || W.shName === 'pop') W.trail.visible = W.shName === 'fight' && W.trail.visible;
  if (W.shName === 'pop') { const a = T.you4 - 0.05, cc = W.rex.root.position.clone().add(M(0, 1.6, 0)); W.popFx.update(t, a, cc, cam, 2.6); impactAt(a, cc, 2); shock(a, cc); }
  if (W.set === 'ice') { W.iceFog.visible = true; W.iceFog.update(t, L('ice', 4, 0, -2), 46, 26, 0.9, 7); W.snowfall.visible = true; W.snowfall.update(t, L('ice', 2, 0, 2), 30, 20, 9); }
  if (W.shName === 'war' || W.shName === 'ship') { W.balls.visible = true; const th = warThrows().slice(); if (W.shName === 'ship') th.push({ t0: T.fire, dur: 0.6, a: W.muzzleW(), b: L('ice', -5.9, 0.9, -0.3), arc: 1.3, r: 0.55 }); W.balls.update(t, th); }
  if (W.shName === 'war') { const u2 = u; afx = { streak: qn('wst', 0.4) * Math.sin(Math.PI * clamp((t - T.snowball - 0.35) / (T.penguins - T.snowball - 0.5))), angle: 0.0 }; void u2; if (W.whistleBlow > 0.1) { W.puff.visible = true; W.puff.update(t, T.whistle + 0.1, W.whistleW(), 0.5); } }
  if (W.shName === 'ship') { const mz = W.muzzleW(); W.muzzle.visible = true; W.muzzle.update(t, T.fire, mz, 3.2); impactAt(T.fire + 0.03, mz, 4); shock(T.fire, mz, 0.06, 0.5); if (t >= T.fire) { W.mring.visible = true; W.mring.update(t, T.fire, mz, 0.7, W.barrelQ); } }
  if (W.shName === 'gleam') { const h = W.rexHairTop(); W.glints.update(t, T.perfect - 0.15, 1.3, (i) => h.clone().add(M((hash(i) - 0.5) * 0.5, (hash(i + 1) - 0.2) * 0.25, (hash(i + 2) - 0.3) * 0.4)), 0.11); W.flare.visible = true; W.flare.update(t, T.perfect - 0.05, h.clone().add(M(0.1, 0.08, 0.15)), 0.6); }
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: ['field', 'ice', 'jungle'].includes(W.set) ? 45 : 22, captionsOff: T.end - 0.05 });
  return sh.name;
}

function lineup(t) {
  const [deg, seated] = Q.get('lineup').split(',');
  for (const v of W.villagers) v.root.visible = false; for (const o of W.props) o.visible = false; for (const r of W.rigs) r.root.visible = false;
  for (const s2 of Object.values(W.sets)) s2.visible = false; W.sets.teal.visible = true; applyEnv(ctx, TEALE); ctx.sky.mesh.visible = false; Object.values(W.skies).forEach((g) => { g.visible = false; });
  const cast = [W.lead, W.photo, W.vp, W.sam, W.eng];
  cast.forEach((c, i) => { const x = (i - (cast.length - 1) / 2) * 0.85; if (seated) sit(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg), 0.45 * S); else stand(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg)); });
  W.scene.updateMatrixWorld(true); frame(ctx, t, { name: 'lineup', pos: L('teal', 0, 0.95, 6.4), look: L('teal', 0, 0.8, 0), fov: 46 }, { steady: true, captionsOff: 0 }); return 'lineup';
}

function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = (W.clipBoxes[W.shName] || []).concat(W.clipBoxes['*'] || []);
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root])].filter(([, r]) => vis(r));
  for (const [id, r] of cast) {
    r.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO) return;
      const n = o.geometry.attributes.position.count, stp = Math.max(1, Math.floor(n / 2500));
      for (let i = 0; i < n; i += stp) { o.getVertexPosition(i, p); if (o.isSkinnedMesh) o.applyBoneTransform(i, p); p.applyMatrix4(o.matrixWorld);
        if (p.y < L(W.set, 0, 0, 0).y - 0.06) note(id + '/ground', -p.y, o);
        for (const b of boxes) { if (p.x > b.lo.x && p.x < b.hi.x && p.y > b.lo.y && p.y < b.hi.y && p.z > b.lo.z && p.z < b.hi.z) note(id + '/' + b.name, Math.min(p.x - b.lo.x, b.hi.x - p.x, p.y - b.lo.y, b.hi.y - p.y, p.z - b.lo.z, b.hi.z - p.z), o); } } });
  }
  Object.entries(worst).forEach(([k, [d, n]]) => out.push(`${k}:${(d / S).toFixed(2)}m(${n})`));
  console.warn('CLIP', t.toFixed(2), W.shName, out.length ? out.join(' ') : 'none');
}

// ---------------------------------------------------------------- rigged Polyfork animals (T-rex, penguins, pteranodons)
const _rigSrc = {};
async function rigged(id, height) {
  if (!_rigSrc[id]) _rigSrc[id] = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`);
  const src = _rigSrc[id], root = SkeletonUtils.clone(src.scene);
  root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root), k = height / Math.max(1e-6, b.max.y - b.min.y);
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); inner.add(root); root.position.y = -b.min.y; g.add(inner);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const B = {}; root.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const rest = Object.fromEntries(Object.entries(B).map(([n, o]) => [n, o.quaternion.clone()]));
  const mixer = new THREE.AnimationMixer(root), acts = {};
  for (const cl of src.animations) { acts[cl.name] = mixer.clipAction(cl); }
  const r = { root: g, B, mixer, acts, k, play(name, t) { for (const [n, a] of Object.entries(acts)) { if (n === name) { a.enabled = true; a.setEffectiveWeight(1); a.play(); } else { a.enabled = false; a.stop(); } }
    if (acts[name]) { mixer.setTime(0); mixer.setTime(((t % acts[name].getClip().duration) + acts[name].getClip().duration) % acts[name].getClip().duration); } else Object.entries(B).forEach(([n, o]) => o.quaternion.copy(rest[n])); } };
  return r;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'surprised', 'grin', 'happy', 'skeptic', 'smug', 'focused', 'determined']);
  const VIL = ['rosie', 'marshal', 'kiki', 'punchy'];
  await loadVillagers(VIL);
  const PFJ = ['cycad-05ad50', 'giant-horsetail-stand-3a4f94', 'williamsonia-7b0a4f', 'araucaria-monkey-puzzle-7c109d', 'dawn-redwood-001c29', 'hanging-vine-run-4184f3',
    'volcanic-boulder-cluster-7e29ea', 'tropical-fern-bush-c70147', 'banana-plant-978d7f', 'taro-plant-8c0493', 'moss-covered-stump-7253ab', 'fumarole-vent-8280ba',
    'tree-fern-78320e', 'fern-clump-90ff4b', 'fern-covered-boulder-2e0375', 'club-moss-mat-edcb1b', 'lava-rock-pile-d56d19'];
  await loadPF(['school-wall-module-a09ccd', 'school-door-set-2523aa', 'wall-clock-0c555c', 'exit-sign-aa48ad', 'trophy-cabinet-e963ac', 'wall-display-board-626293',
    'pendant-strip-light-a7006f', 'ceiling-bay-module-9c0661', 'school-floor-tile-2da3a7', 'pupil-backpack-d9b5fb', 'bar-stool-0de3c8', 'folding-dining-table-7b68ce',
    'football-goal-78fee1', 'oak-tree-50ee7c', 'plum-tree-565179', 'ginkgo-tree-baa895', 'kids-snow-fort-c31153', 'boulder-field-cluster-08e364', 'rock-outcrop-158ac3', ...PFJ]);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(AV.lead, true); W.leadP = mk(AV.lead, true); W.photo = mk(AV.photo, true); W.vp = mk(AV.vp, true); W.sam = mk(AV.sam, false); W.eng = mk(AV.eng, true);
  U.skinGlow = 0.1;
  W.cast = [W.lead, W.leadP, W.photo, W.vp, W.sam, W.eng];
  ownMats(W.vp); if (await repaint(W.vp, SUIT) < 3) console.warn('suit: few textures painted');
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  for (const c of W.cast) c.sx = W.sx;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)}`).join(' | '));
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {}; W.rigs = [];
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const addTo = (k, o, x, y, z, ry = 0) => { o.position.copy(at(k, x, y, z)); o.rotation.y = ry; W.sets[k].add(o); return o; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  // effects
  W.popFx = fx(X.makePop()); W.glints = fx(X.makeGlints(18)); W.motes = fx(SC.motes(200)); W.flare = fx(SC.flare());
  W.flash = fx(PH.flashBurst()); W.cring = fx(PH.cloudRing(80)); W.mist = fx(PH.mist(40, '#e4efe2', qn('mistop', 0.06))); W.iceFog = fx(PH.mist(46, '#cfe6ff', 0.26)); W.dust = fx(PH.mist(18, '#c8b48e', 0.3));
  W.plume = fx(PH.plume(30)); W.embers = fx(X.makeEmbers(90)); W.leafFx = fx(PH.leaves(110)); W.fernLeaves = fx(PH.leaves(30)); W.balls = fx(PH.snowballs(30));
  W.snowfall = fx(X.makeEmbers(160)); W.snowfall.children.forEach((s) => { s.material.color = new THREE.Color(1.6, 1.7, 1.9); s.material.blending = THREE.NormalBlending; });
  W.puff = fx(PH.flashBurst()); W.muzzle = fx(PH.flashBurst()); W.mring = fx(PH.cloudRing(28)); W.barrelQ = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(-1, 0, 0));
  W.hat = prop(PH.bicorne());
  W.trail = fx(weaponTrail({ color: '#dff2ff', n: 10, fullSpeed: 14 * S, minSpeed: 3 * S, gain: 1.6 }));
  W.fxA = installActionFX(ctx);
  // ---- walls etc.
  const wallTex = (top, dado) => T7.canvasTex(256, 768, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = dado; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, h * 0.615, w, 10); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wallM = (top, dado) => { const t = wallTex(top, dado); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
  const wallPlane = (k, mat, w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w * S, h * S); const m = mat.clone(); m.map = mat.map.clone(); m.map.repeat.set(w / 1.5, 1); m.map.needsUpdate = true; const p = new THREE.Mesh(g, m); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const tiles = (k, x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) pfAt('school-floor-tile-2da3a7', k, x + 0.5, 0, z + 0.5); };
  const ceiling = (k, x0, x1, z0, z1, y = 3.2) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = pfAt('ceiling-bay-module-9c0661', k, x + 0.5, y - 3, z + 0.5); c.traverse((o) => { if (o.isMesh) o.castShadow = true; }); } };

  // ---- the portrait: a render target, the frame model with the print, the studio set it is rendered from
  W.rt = new THREE.WebGLRenderTarget(512, 640, { type: THREE.HalfFloatType, samples: 4 });
  W.pcam = new THREE.PerspectiveCamera(qn('pfov', 26), 512 / 640, 0.1, 400);
  const ovalTex = T7.canvasTex(256, 256, (c, w) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, w / 2, w / 2 - 2, w / 2 - 2, 0, 0, 7); c.fill(); });
  const printMat = () => new THREE.MeshBasicMaterial({ alphaMap: ovalTex, alphaTest: 0.5, map: W.rt.texture, color: new THREE.Color(qn('pgain', 1.0), qn('pgain', 1.0), qn('pgain', 1.0)) });
  const frameSrc = await X.loadModel('sf776_frame');
  const mkFrame = (wm) => { const f = X.fitModel(frameSrc.clone(true), { size: wm, axis: 'x' }); const box = f.userData.box, k = f.userData.k;
    const g = new THREE.Group(); g.add(f); f.rotation.x = 0; const bw = (box.max.x - box.min.x) * k, bh = (box.max.y - box.min.y) * k;
    const pr = new THREE.Mesh(new THREE.PlaneGeometry(bw * qn('prw', 0.66) * S, bh * qn('prh', 0.6) * S), printMat()); pr.position.set(0, bh * qn('pry', 0.47) * S, 0.004 * S + (box.max.z - box.min.z) * k * 0.2 * S); pr.userData.noAO = true; g.add(pr);
    g.userData.h = bh; return g; };
  // ---- STUDIO (rendered into the portrait only)
  { W.studioG = new THREE.Group(); scene.add(W.studioG); const k = 'studio';
    const bd = PH.photoBackdrop(3.0, 2.6); bd.position.copy(at(k, 0, 0, -1.2)); W.studioG.add(bd);
    W.studioKey = new THREE.SpotLight('#fff1e0', 0, 30 * S, 0.7, 0.8, 1.2); W.studioKey.position.copy(at(k, -1.6, 2.6, 2.4)); W.studioKey.target.position.copy(at(k, 0, 1.4, 0)); scene.add(W.studioKey, W.studioKey.target);
    W.studioFill = new THREE.PointLight('#dfe8ff', 0, 12 * S, 1.6); W.studioFill.position.copy(at(k, 1.8, 1.6, 2.0)); scene.add(W.studioFill);
    const hh = W.m.get(W.leadP).head; W.pcam.position.copy(at(k, 0, (hh.min.y + hh.max.y) / 2 / S - 0.08, 2.1)); W.pcam.lookAt(at(k, 0, (hh.min.y + hh.max.y) / 2 / S - 0.12, 0));
    // the penguin sitter, googly eyes on its face
    W.penP = await PH_penguinSitter(); W.studioG.add(W.penP); W.penP.visible = false;
  }
  W.blinkK = (t) => { const P0 = 1.7, ph = ((t + 0.35) % P0) / P0; return ph < 0.09 ? Math.sin(Math.PI * ph / 0.09) : 0; };

  // ---- HALL on photo day: 12 x 10 m, 3.2 m high; the photo station (backdrop, stool, camera, umbrella lights), the portrait wall
  { const k = 'hall'; setG(k);
    tiles(k, -6, 6, -5, 5); ceiling(k, -6, 6, -5, 5);
    const wm = wallM('#ece4d2', '#6f8fa8');
    wallPlane(k, wm, 12, 3.2, 0, 1.6, -5, 0); wallPlane(k, wm, 12, 3.2, 0, 1.6, 5, Math.PI); wallPlane(k, wm, 10, 3.2, -6, 1.6, 0, Math.PI / 2); wallPlane(k, wm, 10, 3.2, 6, 1.6, 0, -Math.PI / 2);
    const bd = PH.photoBackdrop(2.4, 2.3); bd.position.copy(at(k, -1.7, 0, -4.6)); W.sets[k].add(bd);
    W.stoolP = at(k, -1.7, 0, -3.25); const st = pfAt('bar-stool-0de3c8', k, -1.7, 0, -3.25); void st; W.stoolTop = pfBox('bar-stool-0de3c8').max.y / S - 0.04;
    // the camera on its tripod facing the stool; the umbrella lights either side
    const camM = X.fitModel(await X.loadModel('sf776_camera'), { size: 1.55 }); camM.position.copy(at(k, -1.7, 0, -0.9)); camM.rotation.y = Math.PI + qn('camry', 0); W.sets[k].add(camM);
    W.camP = at(k, -1.7, 0, -0.9); W.camTop = at(k, -1.7, 1.42, -0.9);
    const umb = await X.loadModel('sf776_softbox');
    for (const [x, z, ry] of [[-3.0, -1.9, 2.4], [-0.35, -2.0, -2.4]]) { const u2 = X.fitModel(umb.clone(true), { size: 2.0 }); u2.position.copy(at(k, x, 0, z)); u2.rotation.y = ry; W.sets[k].add(u2); }
    W.flashHead = () => at(k, -1.7, 1.42, -1.15);
    W.flashLight = new THREE.PointLight('#f2f6ff', 0, 14 * S, 1.6); W.flashLight.position.copy(at(k, -1.7, 1.5, -1.3)); scene.add(W.flashLight); W.roomLights.push(W.flashLight);
    const ban = PH.photoBanner('PHOTO DAY', 2.6); ban.position.copy(at(k, -1.7, 2.75, -4.97)); W.sets[k].add(ban);
    // the portrait on the back wall (its centre 1.62 m up), a row of older class photos beside it
    W.frameWall = mkFrame(0.62); W.frameWall.position.copy(at(k, 2.45, 1.62 - W.frameWall.userData.h / 2, -4.96)); W.sets[k].add(W.frameWall);
    for (const [i, x] of [[0, 3.4], [1, 4.3]]) { const p = SC.poster(i + 2, 0.5, 0.62); p.position.copy(at(k, x, 1.62, -4.97)); W.sets[k].add(p); }
    pfAt('trophy-cabinet-e963ac', k, 5.0, 0, -4.6); pfAt('wall-clock-0c555c', k, 0.8, 0.2, -4.98); pfAt('exit-sign-aa48ad', k, 5.95, 0.4, 2.0, { ry: -Math.PI / 2 });
    pfAt('school-door-set-2523aa', k, 5.95, 0, 3.4, { ry: -Math.PI / 2 }); pfAt('wall-display-board-626293', k, -5.95, 0.1, 1.0, { ry: Math.PI / 2 });
    for (const x of [-3, 0, 3]) pfAt('pendant-strip-light-a7006f', k, x, 0.2, -1.5, { ry: Math.PI / 2 });
    spot(k, '#fff1dc', [-0.3, 3.05, -1.0], [-1.7, 0.9, -3.4], qn('hk', 420), { angle: 0.75 });
    spot(k, '#fff3e2', [3.2, 3.05, -1.6], [2.2, 1.3, -4.8], qn('hk2', 260), { angle: 0.8, shadow: false });
    point(k, '#ffe9cc', [0.5, 2.9, 2.0], qn('hlp', 18), 10);
    W.queue = [['rosie', -3.4, -2.2, 1.9], ['marshal', -3.9, -1.3, 2.1], ['kiki', -4.4, -0.5, 2.3]].map(([id, x, z, yaw]) => ({ id, p: at(k, x, 0, z), yaw }));
    W.clipBoxes = { '*': [] };
  }
  // ---- TEAL backdrop; the portrait held
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }
  W.frameHeld = prop(mkFrame(qn('fhw', 0.4)));

  // ---- the playing field: grass, a goal, tree line; the catapult; the sky ring (day)
  { const k = 'field'; setG(k);
    const g = T7.groundPlane('grass', '#5d9a40', 400, 400); g.position.copy(at(k)); W.sets[k].add(g);
    const gr = X.grassField({ w: 30, d: 22, n: 60000, h: 0.14, colA: '#2c5420', colB: '#86b955', seed: 5 }); gr.position.copy(at(k, 0, 0, 0)); W.sets[k].add(gr);
    // white pitch lines
    const lm = new THREE.MeshStandardMaterial({ color: '#f4f4ee', roughness: 0.8 }); for (const [w, d, x, z] of [[40, 0.1, 0, -8], [0.1, 30, -14, 7], [0.1, 30, 14, 7]]) plane(k, lm, w, d, x, 0.01, z, -Math.PI / 2);
    pfAt('football-goal-78fee1', k, 0, 0, -18); pfAt('football-goal-78fee1', k, 22, 0, -12, { ry: -Math.PI / 2 });
    for (let i = 0; i < 16; i++) { const id = ['oak-tree-50ee7c', 'plum-tree-565179', 'ginkgo-tree-baa895'][i % 3]; X.windify(pfAt(id, k, -40 + i * 5.5 + 2 * hash(i), 0, -32 - 4 * hash(i + 1), { ry: hash(i) * 6 }), { amp: 0.1, freq: 0.3 }); }
    const cat = await X.loadModel('sf776_catapult'); W.catM = X.fitModel(cat, { size: 3.0 }); W.catYaw = qn('catry', 0); W.catM.position.copy(at(k, 0, 0, 0)); W.catM.rotation.y = W.catYaw; W.sets[k].add(W.catM);
    // the throwing arm (podajnik) on a pivot at its axle: found from its box in the fitted model's space
    W.catM.updateMatrixWorld(true); let arm = null; W.catM.traverse((o) => { if (o.isMesh && /podajnik/.test(o.name)) arm = o; });
    const ab = new THREE.Box3().setFromObject(arm); W.armBox = ab;
    const piv = new THREE.Group(); const pivW = v3((ab.min.x + ab.max.x) / 2, ab.min.y + (ab.max.y - ab.min.y) * qn('pvy', 0.12), ab.min.z + (ab.max.z - ab.min.z) * qn('pvz', 0.85)); W.sets[k].add(piv); piv.position.copy(pivW); piv.updateMatrixWorld(true);
    const par = arm.parent; par.updateMatrixWorld(true); const amw = arm.matrixWorld.clone(); par.remove(arm); piv.add(arm); arm.matrix.copy(new THREE.Matrix4().copy(piv.matrixWorld).invert().multiply(amw)); arm.matrix.decompose(arm.position, arm.quaternion, arm.scale);
    // the cup at the arm's far (low, rear) end; the trigger where the rope ties on
    const cupL = piv.worldToLocal(v3((ab.min.x + ab.max.x) / 2, ab.max.y - (ab.max.y - ab.min.y) * qn('cupy', 0.04), ab.min.z + (ab.max.z - ab.min.z) * qn('cupz', 0.05)));
    W.cupW = () => piv.localToWorld(cupL.clone()); W.catArm = (k2) => { piv.rotation.x = qn('armsw', 1.5) * k2; piv.updateMatrixWorld(true); };
    W.trigW = () => at(k, 0.0 + qn('trx', 0.0), qn('try', 0.35), qn('trz', 1.4));
    console.warn('catapult arm box (m)', ab.min.toArray().map((x) => ((x) / S).toFixed(2)).join(','), ab.max.toArray().map((x) => (x / S).toFixed(2)).join(','));
    W.rope = prop(ropeLine());
    W.pack = prop(pf('pupil-backpack-d9b5fb', {}));
    const vpRel = at(k, 0, 0, 0);
    W.vpFly = (t) => { const r = Math.max(0, t - T.launch - 0.12), c0 = W.cupRel; return c0.clone().add(M(-2.6 * r, 12 * r - 3.2 * r * r, 6.5 * r)); };
    W.catArm(1); W.cupRel = W.cupW().clone(); W.catArm(0); void vpRel;
  }
  // ---- the JUNGLE: ferns, cycads, horsetails, tree ferns, araucarias, the volcano; the raffle table; the fight clearing
  { const k = 'jungle'; setG(k);
    const g = T7.groundPlane('grass', '#4a6a2a', 900, 900, { roughness: 1 }); g.position.copy(at(k)); W.sets[k].add(g);
    const gr = X.grassField({ w: 26, d: 22, n: 45000, h: 0.22, colA: '#24401a', colB: '#6f9a3a', seed: 11, avoid: (x, z) => (Math.hypot(x, z - 1.2) < 2.2 && z > -1.6) || (z > 1.6 && Math.abs(x) < 7.5) }); gr.position.copy(at(k)); W.sets[k].add(gr);
    const place = (id, x, z, s = 1, ry = null, wind = 0.06) => { const m = pfAt(id, k, x, 0, z, { ry: ry ?? hash(x * 7 + z) * 6.28, s }); if (wind) X.windify(m, { amp: wind, freq: 0.35 }); return m; };
    let n = 0; const ring = (ids, r0, r1, cnt, s0, s1, avoidF) => { for (let i = 0; i < cnt * 3 && n < 1e6; i++) { const a = hash(i * 1.7 + r0) * 6.283, r = lerp(r0, r1, hash(i * 2.9 + r1)), x = Math.cos(a) * r, z = Math.sin(a) * r - 2; if (avoidF && avoidF(x, z)) continue; place(ids[i % ids.length], x, z, lerp(s0, s1, hash(i * 4.1))); if (--cnt <= 0) break; } };
    const clear = (x, z) => (z > -3.0 && z < 9 && Math.abs(x) < 4.5) || (x > -5 && x < 5 && z > -1 && z < 14);
    ring(['fern-clump-90ff4b', 'tropical-fern-bush-c70147', 'taro-plant-8c0493', 'club-moss-mat-edcb1b'], 3, 12, 70, 0.8, 1.4, clear);
    ring(['cycad-05ad50', 'williamsonia-7b0a4f', 'giant-horsetail-stand-3a4f94', 'banana-plant-978d7f'], 6, 20, 34, 0.8, 1.3, clear);
    ring(['tree-fern-78320e', 'tree-fern-78320e', 'dawn-redwood-001c29', 'araucaria-monkey-puzzle-7c109d'], 12, 60, 46, 0.7, 1.2, clear);
    ring(['volcanic-boulder-cluster-7e29ea', 'fern-covered-boulder-2e0375', 'moss-covered-stump-7253ab'], 4, 18, 16, 0.8, 1.3, clear);
    for (const [x, z] of [[-3.2, -1.6], [-4.1, -0.6], [-2.6, -2.5], [3.4, -2.0], [4.4, 0.8], [-4.6, 2.4], [4.6, 3.4]]) place(['fern-clump-90ff4b', 'tropical-fern-bush-c70147'][(x > 0) | 0], x, z, 1.4, null, 0.05);
    pfAt('fumarole-vent-8280ba', k, -9, 0, -10); pfAt('lava-rock-pile-d56d19', k, 8, 0, -8);
    // the volcano far off (its glow, smoke, embers)
    const vo = T7.volcano(); vo.position.copy(at(k, 70, 0, -330)); vo.scale.multiplyScalar(1.4); W.sets[k].add(vo); W.craterW = at(k, 70, T7.VOLC.H * 1.4, -330);
    point(k, '#ff6a2a', [70, T7.VOLC.H * 1.4 + 8, -330], 4000, 240);
    // the raffle table, cash tin, ticket roll; the gong on its stand
    pfAt('folding-dining-table-7b68ce', k, 0, 0, 0); W.rexTable = at(k, 0.1, 0, -1.35);
    W.tin = prop(PH.cashTin()); W.tin.position.copy(at(k, -0.6, 0.72, 0.05)); W.tin.rotation.y = 0.2;
    W.roll = prop(PH.ticketRoll()); W.roll.position.copy(at(k, 0.55, 0.72, 0.1)); W.roll.rotation.y = -0.3;
    const sign = PH.photoBanner('RAFFLE', 1.4); sign.position.copy(at(k, 0, 0.55, 0.71)); W.sets[k].add(sign);
    const gongM = X.fitModel(await X.loadModel('sf776_gong'), { size: 1.9 }); gongM.position.copy(at(k, 2.3, 0, -1.0)); gongM.rotation.y = qn('gongry', -0.5); W.sets[k].add(gongM);
    W.gongDisc = gongM.userData.inner; W.gongP = at(k, 2.3, 1.1, -1.0);
    W.fightC = at(k, 0.0, 0, 3.6);
    // light: the low warm sun (the default key), a soft fill in the clearing
    point(k, '#ffe2b0', [0, 4, 4], 30, 14);
  }
  // ---- ANTARCTICA: the snow field under the aurora, ice ridges, the penguins' snow wall, the ghost ship and its crew
  { const k = 'ice'; setG(k);
    const sn = PH.snowField(500, 500); sn.position.copy(at(k)); W.sets[k].add(sn);
    for (let i = 0; i < 14; i++) { const a = -2.4 + i * 0.36, r = 40 + 30 * hash(i); const b = PH.iceBlock(i, 6 + 6 * hash(i + 1), 3 + 6 * hash(i + 2), 4 + 3 * hash(i + 3)); b.position.copy(at(k, Math.sin(a) * r, -0.5, -Math.cos(a) * r - 10)); b.rotation.y = hash(i) * 6; W.sets[k].add(b); }
    for (const [x, z, s] of [[-12, -6, 1.2], [9, -12, 1.5], [-18, 4, 1.1]]) pfAt('boulder-field-cluster-08e364', k, x, 0, z, { s });
    for (const [z, ry] of [[-1.6, Math.PI / 2], [1.8, Math.PI / 2]]) pfAt('kids-snow-fort-c31153', k, -7.4, 0, z, { ry });
    W.aur = PH.aurora({ radius: 560, height: 160, base: 30, span: 2.4, n: 5 }); W.aur.position.copy(at(k, 0, 0, 0)); W.sets[k].add(W.aur);
    const sh = await X.loadModel('sf_pirate_ship'); sh.traverse((o) => { if (o.isMesh && o.name.includes('WaterPlane')) o.visible = false; });
    const SK = qn('shipk', 2.4); W.ship = new THREE.Group(); const inner = new THREE.Group(); inner.scale.setScalar(SK * S); inner.add(sh); W.ship.add(inner); W.sets[k].add(W.ship);
    W.shipP = at(k, 17, 0.6, -2.0); W.shipYaw = qn('shipry', -Math.PI / 2 + 0.25);
    W.ghostU = PH.ghostify(W.ship, { col: '#5cffd0', core: '#0f3a3c', opacity: 0.82 });
    point(k, '#5cffd0', [15, 4, 1], qn('glow', 260), 30);
    // the skeleton crew on the deck rail; the gunner by the cannon on the ice
    const skSrc = await X.loadModel('sf776_skeleton'); skSrc.traverse((o) => { if (o.isMesh && /#95/.test(o.material?.name || o.name)) o.visible = false; });
    const mkSk = () => { const s2 = X.fitModel(skSrc.clone(true), { size: 1.6 }); s2.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#2a8a70'); o.material.emissiveIntensity = 0.5; } }); return s2; };
    W.crew = [[-1.2, 2.3, 0.4], [0.2, 2.3, 0.5], [1.6, 2.4, 0.4], [3.0, 2.8, 0.3]].map(([x, y, z], i) => { const o = prop(mkSk()); return { o, p: W.shipP.clone().add(M(x * 0.9 - 2.2, y * SK / 2.4 + 2.4, 1.6 + z)), yaw: -Math.PI / 2 - 0.4 + 0.2 * i }; });
    W.cannon = prop(X.fitModel(await X.loadModel('sf776_cannon'), { size: 1.4 })); W.cannonP = at(k, 11.2, 0, 2.2); W.cannon.rotation.y = qn('canry', Math.PI);
    W.muzzleW = () => W.cannon.localToWorld(v3(qn('mzx', -1.4) * S / W.cannon.scale.x, 0.85 * S, 0));
    W.gunner = { o: prop(mkSk()), p: at(k, 12.6, 0, 3.0), yaw: -Math.PI / 2 - 0.3 };
    // the penguins: a line behind the snow wall; their captain on top of it (bigger, a bicorne)
    W.pens = []; W.penBase = [];
    for (let i = 0; i < 9; i++) { const p = await rigged('penguin-base', PEN_H * (0.9 + 0.2 * hash(i))); scene.add(p.root); W.rigs.push(p); W.pens.push(p);
      W.penBase.push({ p: at(k, -5.9 - 0.55 * (i % 2), 0, -3.2 + i * 0.72), yaw: Math.PI / 2 + (hash(i) - 0.5) * 0.4 }); }
    W.captain = await rigged('penguin-base', PEN_H * 1.3); scene.add(W.captain.root); W.rigs.push(W.captain); W.capP = at(k, -3.55, 0.38, 0.55);
    
    // the moon key (cool), the aurora's green fill from the north
    point(k, '#7dffb0', [-20, 30, -60], qn('aurl', 2500), 140);
  }
  W.cannon.position.copy(W.cannonP);
  W.rexComb = L('ice', qn('rcx', -0.45), 0, qn('rcz', 0.2));
  { const blk = PH.iceBlock(77, 0.9, 0.45, 0.8); blk.position.copy(L('ice', -3.55, -0.05, 0.55)); W.sets.ice.add(blk); }
  // ---- the T-rex (Polyfork, rigged): the lead's hair on its head, a whistle round its neck
  W.rex = await rigged('tyrannosaurus-rex-adf79f', REX_H); scene.add(W.rex.root); W.rigs.push(W.rex);
  { const r = W.rex, hb = r.B.Head; rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.rotation.set(0, 0, 0); W.lead.root.updateMatrixWorld(true);
    const headW = W.lead.head.matrixWorld.clone().invert();
    const hair = new THREE.Group(); W.rexHairParts = []; W.hairMats = [];
    W.lead.head.traverse((o) => { if (!o.isMesh || o === W.lead.faceSheet || (W.lead.headParts || []).includes(o)) return; const b = new THREE.Box3().setFromObject(o), hc = W.m.get(W.lead).head;
      if (b.max.y < hc.max.y - 0.02 * S) return;   // hair sits on top of the head
      const cl = o.clone(); cl.material = o.material.clone(); cl.matrixAutoUpdate = true; new THREE.Matrix4().copy(headW).multiply(o.matrixWorld).decompose(cl.position, cl.quaternion, cl.scale);
      hair.add(cl); W.rexHairParts.push({ o: cl, r0: cl.rotation.clone(), s0: cl.scale.clone() }); W.hairMats.push({ m: cl.material, r0: cl.material.roughness ?? 0.8, c0: cl.material.color.clone() }); });
    const hh = new THREE.Group(); hh.add(hair); const hk = qn('hairk', 0.95); hair.scale.setScalar(hk);
    const hc = W.m.get(W.lead).head; hair.position.set(0, -hc.max.y * hk * 0.0, 0);
    hb.add(hh); const inv = 1 / (r.k * S); hh.scale.setScalar(inv); hh.position.set(qn('hx0', 0), qn('hy0', 0.42) / r.k, qn('hz0', 0.25) / r.k); hh.rotation.set(qn('hrx', -1.57), qn('hry', 0), qn('hrz', 0));
    W.rexHair = hh; console.warn('rex hair parts', W.rexHairParts.length);
    const wh = prop(PH.whistle(0.14, 0.12)); wh.scale.setScalar(qn('whk', 2.3)); W.rexWhistle = wh;
    W.rexHairTop = () => hh.localToWorld(v3(0, 0.15 * S, 0)); W.rexHairFront = () => hh.localToWorld(v3(0, 0.2 * S, 0.25 * S)); W.rexHairBack = () => hh.localToWorld(v3(0, 0.15 * S, -0.25 * S));
    W.whistleW = () => wh.localToWorld(v3(0, -0.3 * S, 0.3 * S)); }
  W.pter = []; for (let i = 0; i < 2; i++) { const p = await rigged('pteranodon-e88e96', 1.6); scene.add(p.root); W.rigs.push(p); W.pter.push(p); }
  // ---- props on the cast
  W.clip = prop(SC.clipboard()); W.coin = prop(wrapCoin()); W.tix = prop(PH.ticket());
  { const c = W.vp, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const tie = SC.tie(); attachAt(c, c.torso, tie, v3(0, (m.neckY / S - 0.06) * S, m.torso.max.z + 0.005 * S)); }
  // the engineer in plate armour; the samurai in o-yoroi with the kabuto (its pedestal and table hidden) and the katana
  X.armour(W.eng, { crest: 'lion' });
  PH.oYoroi(W.sam);
  { const kb = await X.loadModel('sf776_kabuto'); kb.traverse((o) => { if (o.isMesh && /Pedestal|TableTop|Petals/.test(o.name)) o.visible = false; });
    const c = W.sam, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const hw = (m.head.max.x - m.head.min.x) / S, fit = X.fitModel(kb, { size: hw * qn('kabk', 1.3), axis: 'x' }); const kg = new THREE.Group(); kg.add(fit); fit.rotation.y = qn('kabry', Math.PI);
    fit.position.y = -qn('kaby', 0.3) * hw * S;
    attachAt(c, c.head, kg, v3((m.head.min.x + m.head.max.x) / 2, m.head.min.y + (m.head.max.y - m.head.min.y) * 0.35, (m.head.min.z + m.head.max.z) / 2));
    W.kabuto = kg; W.helmetTop = () => kg.localToWorld(v3(0, hw * 1.0 * S, 0));
    // the samurai's own head and hair hidden under the helmet's bowl and mask
    c.head.traverse((o) => { if (o.isMesh && !kg.getObjectById(o.id)) o.visible = qn('samhead', 0) > 0; }); }
  { const ks = await X.loadModel('sf776_katana'); const blade = ks.clone(true), saya = ks.clone(true);
    blade.traverse((o) => { if (o.isMesh && /scabbard|sageo/i.test(o.name)) o.visible = false; });
    const kb = new THREE.Group(); const fit = X.fitModel(blade, { size: 1.0, axis: 'z', centre: false }); kb.add(fit);
    const bb = fit.userData.box, kk = fit.userData.k; fit.position.set(0, 0, 0); fit.userData.inner.position.set(0, bb.min.y * kk * S, 0);
    W.katana = prop(kb);
    saya.traverse((o) => { if (o.isMesh && !/scabbard|sageo|handle|guard|buttcap|spacer|sleve/i.test(o.name)) o.visible = false; });
    const c = W.sam, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const sf = X.fitModel(saya, { size: 1.0, axis: 'z' }); const sg = new THREE.Group(); sg.add(sf); sg.rotation.set(qn('sayx', 0.4), Math.PI - 0.3 * W.sx, 0, 'YXZ');
    attachAt(c, c.torso, sg, v3(0.22 * W.sx * S, 0.86 * S, 0.0)); W.saya = sg; W.props.push(sg); }
  W.noodle = prop(PH.poolNoodle('#ff4fa3'));
  W.pieces = [0, 1, 2].map((i) => prop(PH.noodlePiece(NL[i] - NL[i + 1], '#ff4fa3'))); W.pieceStart = [];
  W.combM = prop(X.fitModel(await X.loadModel('sf776_comb'), { size: qn('combk', 0.4), axis: 'x' }));
  W.combM.traverse((o) => { if (o.isMesh) { o.material.color = new THREE.Color('#d9862e'); o.material.roughness = 0.3; o.material.map = null; o.material.needsUpdate = true; } });
  // ---- villager cameos (the photo queue), the ring's vice-principal flight
  const VH = W.m.get(W.lead).h * 0.78;
  const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); return v; };
  W.queue.forEach((e) => { e.v = mv(e.id); }); W.villagers = W.queue.map((e) => e.v);
  W.ringVP = (t) => { const r = clamp((t - (T.jurassic - 0.06)) / 1.0); return L('jungle', 7 - 1.5 * r, 68 - 16 * r, 0 - 3 * r); };
  // ---- skies: day (field), warm haze (jungle), night (ice: the aurora in front)
  W.skies = {};
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53]; for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skies.day = skyRing(scene, plates, { gain: 1.0, sea: '#6a97cb', low: '#8ab4dd', top: '#4a86d2', fadeTop: 0.35 }); }
  { const tex = await loadPlate('/web/assets/ponlai/heart_gold.jpg'), plates = []; for (let i = 0; i < 6; i++) plates.push({ tex, yaw: -i * 60, pitch: 6, fov: 46, aspect: (i % 2 ? -1 : 1) * 1.6875, gain: qn('jsky', 0.95) });
    W.skies.jungle = skyRing(scene, plates, { gain: 1.0, sea: '#9a9a7a', low: '#e0c9a0', top: '#5f8cc8', fadeTop: 0.35 }); }
  { const tex = await loadPlate('/web/assets/ponlai/rule_n1.jpg'), plates = []; for (let i = 0; i < 6; i++) plates.push({ tex, yaw: -i * 60, pitch: 8, fov: 50, aspect: (i % 2 ? -1 : 1) * 16 / 9, gain: qn('nsky', 1.1) });
    W.skies.night = skyRing(scene, plates, { gain: 1.0, sea: '#1a2a44', low: '#2a3f60', top: '#0c1630', fadeTop: 0.35 }); }

  // ---- the finish
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0002, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.4, minEx: 0.75, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  { const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) console.warn('ep776: local tone patch did not apply'); m.needsUpdate = true; }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  window.__ep776 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  T.fx = { flash: T.retake, launch: T.launch, ring: T.jurassic + 0.25, gong: T.l3 + 0.75, slash: T.slash, bop: T.bop, pop: T.you4 - 0.05, whistle: T.whistle, fire: T.fire, perfect: T.perfect };
  return expose(ctx, renderAt, 1.0, T);
}

// a rope from the catapult's trigger to a hand: a sagging tube rebuilt each frame
function ropeLine() {
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: '#b8925a', roughness: 0.9 }); let m = null;
  g.set = (a, b) => { const mid = a.clone().lerp(b, 0.5); mid.y -= 0.12 * S; const curve = new THREE.QuadraticBezierCurve3(a, mid, b); if (m) { g.remove(m); m.geometry.dispose(); }
    m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012 * S, 6, false), mat); m.castShadow = true; g.add(m); g.visible = true; };
  return g;
}
function wrapCoin() { return T7.wrap((m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.003, 24), new THREE.MeshStandardMaterial({ color: '#e8c25a', metalness: 1, roughness: 0.25 })); c.rotation.x = Math.PI / 2; m.add(c); }); }
// the penguin sitter for the last portrait: the Polyfork penguin, googly eyes with lids on its face
async function PH_penguinSitter() {
  const p = await rigged('penguin-base', 0.75); p.play('Idle', 0); const g = new THREE.Group(); g.add(p.root);
  const e = PH.eyes(0.028, 0.07); const hb = p.B.Head; hb.add(e); e.scale.setScalar(1 / p.k); e.position.set(0, qn('pey', 0.06) / p.k, qn('pez', 0.09) / p.k);
  W.penEyes = e; return g;
}
