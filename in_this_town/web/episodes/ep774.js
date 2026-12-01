// ep774 UNH-014 "Your Locker Starts Ringing" (crash-sandbox stories/scripts/UNH-014_your_locker_starts_ringing.md; 105 words,
// 32.3 s, a RelatableDZack-style skit, the wilder spec: every sentence leaves the last place behind; no music).
// The locker rings (strobing vents, ring arcs); most people answer it; the mistake (the receiver blasts his ear); a shark on the
// gym register; the vault over the shark off a springboard; the gym floor opens into a volcano; the Viking on the lava ledge
// with the marked homework; THE DUEL (frozen trout against the axe: orbit + push-in, sparks, ice chips, trails, impact frame on
// "trout"); the moon in its office stamps a COMPLAINT; the moon holds up a tiny trophy; the pop (you are now a Viking); the
// longship across the lava; the longship through the bakery window (glass, bread); the baker whistles, the nine-foot croissant
// unfolds from the oven on two legs; THE COMBAT (low angle, whip pan, flour clouds, flakes, impact frame on "combat"; it
// kneels); the croissant holds out the ringing phone on a tray; the corridor: it is for you; split frame: the shark on a
// payphone in a gym kit with a medal; he passed gym.
// Narrator Liam (ElevenLabs library voice, eleven-v4; tools/ep774/narr.py), each picture cut on its word. Models: Sketchfab
// CC-BY (shark, trout, helmet, longship, croissant, moon, reading glasses) + ep771's (lockers) and Polyfork (school, rocks,
// bakery, payphone, axe...): LICENCE_ep774.md. Props / VFX built in code: engine/locker774.js. Cast: trendy R15 avatars;
// villagers only as cameo extras (gym class, bakery customers).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, altiCanvas } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as SC from '../engine/school771.js';
import * as L7 from '../engine/locker774.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep774';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { lead: 'farm_trend_soft_boy', vik: 'farm_trend_street_boy', baker: 'farm_trend_oldmoney_girl', coach: 'farm_trend_tech_boy', ex1: 'farm_trend_y2k_girl', ex2: 'farm_trend_emo_boy' };
const VIKS = qn('viks', 1.16);   // the Viking's size

// ---- light
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.1, contrast: 1.05, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const HALLE = { ...BASE, ...P({ hemiSky: '#f2efe6', hemiGround: '#6a6258' }), sunI: 0.0, hemiI: qn('hhem', 0.95), amb: 0.06, envI: 0.3, bounce: 0.3, exposure: qn('hx', 1.0) };
const GYME = { ...BASE, ...P({ hemiSky: '#f4efe4', hemiGround: '#8a6a44' }), sunDir: v3(0.3, 0.8, 0.5), sunI: 0.0, hemiI: qn('ghem', 0.55), amb: 0.06, envI: 0.35, bounce: 0.35, exposure: qn('gx', 0.55) };
const VOLE = { ...BASE, ...P({ hemiSky: '#5a3a5a', hemiGround: '#ff6a2a', sunColor: '#9fb4ff' }), sunDir: v3(-0.3, 0.9, -0.3), sunI: qn('vsun', 0.5), hemiI: qn('vhem', 0.45), amb: 0.04, envI: 0.25, bounce: 0.2, saturation: 1.12, contrast: 1.08, exposure: qn('vx', 2.6), fogNear: 200, fogFar: 1400 };
const MOONE = { ...BASE, ...P({ hemiSky: '#7a86c8', hemiGround: '#2a2440', sunColor: '#ffe2b8' }), sunDir: v3(0.5, 0.8, 0.6), sunI: qn('msun', 1.2), hemiI: 0.4, amb: 0.05, envI: 0.35, bounce: 0.25, exposure: qn('mx', 0.95) };
const BAKE = { ...BASE, ...P({ hemiSky: '#ffe8cc', hemiGround: '#7a5434', sunColor: '#ffe9c8' }), sunDir: v3(0.2, 0.7, 0.9), sunI: qn('bsun', 1.6), hemiI: qn('bhem', 0.5), amb: 0.06, envI: 0.35, bounce: 0.35, exposure: qn('bx', 0.85) };
const TEALE = { ...BASE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74', sunColor: '#fff2dc' }), hemiI: 0.6, amb: 0.1, sunI: 2.4, sunDir: v3(0.55, 0.85, 0.75), saturation: 1.08, envI: 0.4, bounce: 0.4, exposure: 1.0 };
const ENVS = { hall: HALLE, gym: GYME, volc: VOLE, moon: MOONE, bake: BAKE, teal: TEALE };
const KEYS = { hall: qn('kha', 0.16), gym: qn('kgy', 0.17), volc: qn('kvo', 0.2), moon: qn('kmo', 0.2), bake: qn('kba', 0.2), teal: 0.2 };
const SHOTX = { foryou: 1.3, split: 1.15 }; const SHOTK = {};
for (const k of (Q.get('shotx') || '').split(';').filter(Boolean)) { const [n, x, kk] = k.split(','); SHOTX[n] = +x; if (kk) SHOTK[n] = +kk; }
const RIM = { warm: ['#ffd7a8', 1.1], cool: ['#cfe0ff', 1.0], lava: ['#ff8a3a', 1.6], moon: ['#bcd0ff', 1.4] };

// ---- the sets (metres); only the shot's set is shown
const ORG = { hall: [0, 0], teal: [300, 0], gym: [600, 0], volc: [900, 0], moon: [1200, 0], bake: [1500, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);

// ---- helpers (ep771's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
function stand(c, p, yaw = 0, sc = 1) { c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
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
// paints: the Viking's leather and wool, the baker's whites, the coach's tracksuit
const LEATHER = (x, y, r, g, b, part) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.7 + 0.3 * l, n = 0.9 + 0.1 * hash(x * 0.37 + y * 1.3);
  const base = /Leg|Lower/.test(part) ? [74, 58, 44] : (y % 64 < 4 ? [52, 36, 24] : [118, 78, 46]); return base.map((v) => Math.round(v * k * n)); };
const WHITES = (x, y, r, g, b, part) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.86 + 0.14 * l; if (/Leg|Lower/.test(part)) return [58, 58, 66].map((v) => Math.round(v * k));
  const btn = /Torso|Upper/.test(part) && ((x % 46) < 8 && (y % 60) < 8); return (btn ? [190, 170, 120] : [244, 242, 236]).map((v) => Math.round(v * k)); };
const TRACK = (x, y, r, g, b, part) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.8 + 0.2 * l; const stripe = (x % 128) < 10; return (stripe ? [236, 236, 236] : [28, 60, 128]).map((v) => Math.round(v * k)); };
function hairOf(c) { const L0 = []; c.head.traverse((o) => { if (o.isMesh && o !== c.faceSheet && !(c.headParts || []).includes(o)) L0.push(o); }); return L0; }
function attachAt(c, bone, obj, worldP, worldQ = null) { c.root.updateMatrixWorld(true); bone.updateMatrixWorld(true); const lp = bone.worldToLocal(worldP.clone()); bone.add(obj); obj.position.copy(lp); if (worldQ) obj.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQ)); obj.scale.divideScalar(bone.getWorldScale(v3()).x); return obj; }
// a model's long axis along +x (PCA), base on y = 0, centred; a wrapper sized `len` metres along x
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
// a held object: position at p, its local +x along dir (roll about dir by `roll`)
function holdAlong(o, p, dir, roll = 0, axis = v3(1, 0, 0)) { o.visible = true; o.position.copy(p); o.quaternion.setFromUnitVectors(axis, dir.clone().normalize()); if (roll) o.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis, roll)); }

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end && c.text.replace(/[^\w'-]/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { most: inLine(0, 'most'), answer: inLine(0, 'answer'), enrol: inLine(2, 'enrol'), and2: inLine(2, 'and'), vault: inLine(2, 'vault'), into: inLine(2, 'into'),
    where: inLine(2, 'where'), homework: inLine(2, 'homework'), frozen: inLine(3, 'frozen'), trout: inLine(3, 'trout'), until: inLine(3, 'until'), complaint: inLine(3, 'complaint'),
    wins: inLine(4, 'wins'), you4: inLine(4, 'you'), invade: inLine(5, 'invade'), bakery: inLine(5, 'bakery'), defeat: inLine(5, 'defeat'), croissant5: inLine(5, 'croissant'),
    combat: inLine(5, 'combat'), hand6: inLine(6, 'hand'), phone: inLine(6, 'phone'), you7: inLine(7, 'you'), shark8: inLine(8, 'shark'), gym9: inLine(9, 'gym') });
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const ha = C('hall'), gy = C('gym'), vo = C('volc'), mo = C('moon'), bk = C('bake'), tl = C('teal');
  const LF = () => W.lockerFront;
  add('ring', () => 0, 'hall', (u) => ({ pos: LF().clone().add(M(0.14, 1.32, -1.5 + 0.15 * u)), look: LF().clone().add(M(0.3, 1.22, 0.3)), fov: qn('rfov', 64) }), poseRing);
  add('answer', () => T.most - 0.06, 'hall', (u) => ({ pos: LF().clone().add(M(0.38, 1.35, -2.0 + 0.1 * u)), look: LF().clone().add(M(0.22, 1.22, -0.2)), fov: 60 }), poseAnswer);
  add('mistake', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0, 1.3, 3.0 - 0.15 * u), look: tl(0, 1.05, 0), fov: 48 }), poseMistake);
  add('register', () => T.l2 - 0.04, 'gym', (u) => ({ pos: gy(2.6 - 0.5 * u, 1.5, 4.6 - 0.4 * u), look: gy(0.8, 1.0, -0.5), fov: qn('regfov', 62) }), poseRegister);
  add('vault', () => T.and2 - 0.04, 'gym', (u, t) => { const p = W.vaultP(t); const zf = Math.max(p.z, L('gym', 0, 0, -1.0).z); return { pos: v3(p.x, 0, zf).add(M(3.1, 0, 2.3)).setY(L('gym', 0, 1.4, 0).y), look: v3(p.x, 0, zf).add(M(-0.2, 0, -1.1)).setY(L('gym', 0, 1.0, 0).y), fov: 62 }; }, poseVault);
  add('crater', () => T.into - 0.04, 'gym', (u, t) => { const h = W.HOLE; return { pos: h.clone().add(M(0.35, 5.2 + 0.6 * u, 1.9)), look: h.clone().add(M(0, -1.5, 0.05)), fov: 62 }; }, poseCrater);
  add('viking', () => T.where - 0.04, 'volc', (u) => ({ pos: vo(-0.3 + 0.2 * u, 1.5, 4.6 - 0.9 * smooth(0.45, 1, u)), look: vo(0.0, 1.2, 0), fov: 62 }), poseViking);
  add('duel', () => T.l3 - 0.04, 'volc', (u) => { const a = qn('orb0', -0.7) + qn('orb', 1.35) * easeInOut(u), r = 5.2 - 1.3 * easeInOut(u); return { pos: vo(0.2 + Math.sin(a) * r, 1.15 + 0.35 * u, Math.cos(a) * r), look: vo(0.2, 1.05, 0), fov: 62 }; }, poseDuel);
  add('moon', () => T.until - 0.04, 'moon', (u) => ({ pos: mo(0.35 - 0.15 * u, 1.55, 4.3 - 0.5 * u), look: mo(0, 1.25, -0.5), fov: 52 }), poseMoon);
  add('trophy', () => T.l4 - 0.04, 'moon', (u) => ({ pos: mo(-0.6 + 0.1 * u, 1.6, 3.0 - 0.3 * u), look: mo(0.1, 1.55, -0.6), fov: 50 }), poseTrophy);
  add('pop', () => T.you4 - 0.05, 'volc', (u) => ({ pos: vo(-0.8 + 0.15 * u, 1.45, 2.9 - 0.2 * u), look: vo(-0.8, 1.1, 0.0), fov: 58 }), posePop);
  add('sail', () => T.l5 - 0.04, 'volc', (u, t) => { const p = W.shipP(t); return { pos: p.clone().add(M(-3.2 + 1.2 * u, 2.6, -9.5 + 0.5 * u)), look: p.clone().add(M(0, 2.4, -2.0)), fov: 58 }; }, poseSail);
  add('crash', () => T.invade - 0.06, 'bake', (u) => ({ pos: bk(-3.7 + 0.2 * u, 1.55, -1.4 + 0.2 * u), look: bk(0.2, 1.5, 2.7), fov: 64 }), poseCrash);
  add('unfold', () => T.defeat - 0.06, 'bake', (u) => ({ pos: bk(-1.3 + 0.2 * u, 1.2, 2.3 - 0.3 * u), look: bk(1.5, 1.35, -0.8), fov: 64 }), poseUnfold);
  add('combat', () => T.croissant5 - 0.06, 'bake', (u, t) => W.combatCam(t), poseCombat);
  add('tray', () => T.l6 - 0.04, 'bake', (u) => ({ pos: bk(3.3 - 0.2 * u, 1.9, 1.0 + 0.1 * u), look: bk(0.2, 1.05, -0.1), fov: 60 }), poseTray);
  add('foryou', () => T.l7 - 0.04, 'hall', (u) => ({ pos: LF().clone().add(M(0.16, 1.32, -1.45 + 0.15 * u)), look: LF().clone().add(M(0.4, 1.28, 0.35)), fov: 62 }), poseForYou);
  add('split', () => T.l8 - 0.04, 'hall', (u) => ({ pos: LF().clone().add(M(0.16, 1.0, -1.5)), look: LF().clone().add(M(0.4, 1.55, 0.35)), fov: 62 }), poseSplit);
  add('medal', () => T.l9 - 0.04, 'gym', (u) => { const p = W.payP; return { pos: p.clone().add(M(0.25 - 0.05 * u, 1.45, -3.3 + 0.8 * easeOut(u))), look: p.clone().add(M(0.2, 1.3, 0)), fov: 56 }; }, poseMedal);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses, one per picture
function ringK(t) { return t < T.most + 0.35 ? 1 : 0; }
function poseRing(t, u) {
  const c = W.lead, lf = W.lockerFront;
  stand(c, lf.clone().add(M(0.55, 0, 0.4)), -2.45);
  c.neck.rotation.y = 0.15; c.neck.rotation.x = 0.04; c.torso.rotation.x = -0.05;
  reach(c, W.rightSide, L2W(c, -0.22, 0.95, 0.12), v3(-0.4, -1, 0), 1); reach(c, W.leftSide, L2W(c, 0.2, 0.92, 0.1), v3(0.4, -1, 0), 1);
  face(c, t < 0.55 ? 'neutral' : 'suspicious', t, 0.4, { noBlink: true });
  W.lockerDoor(0); W.phoneIn.visible = true; extrasHall(t);
}
function poseAnswer(t, u) {
  const c = W.lead, lf = W.lockerFront;
  const op = smooth(T.most - 0.02, T.most + 0.3, t); W.lockerDoor(op); W.phoneIn.visible = true;
  stand(c, lf.clone().add(M(0.42, 0, -0.42)), -2.0);
  // lifts the receiver to his ear ("most people answer it"), the near hand, the ear toward the camera
  const k = smooth(T.most + 0.3, T.answer + 0.1, t), cradle = W.cradleW(), ear = L2W(c, -0.14, 1.42, 0.05);
  const hp = lp3(cradle, ear.clone().add(M(0, -0.05, 0)), k);
  reach(c, W.rightSide, hp.clone().add(M(0, -0.02, 0)), v3(-0.6, -0.6, 0.2), 1);
  W.handset.visible = true; W.handset.position.copy(handOf(c, W.rightSide)); W.handset.rotation.set(0, c.root.rotation.y + Math.PI / 2, 1.2 * k);
  W.cord.userData.set(W.cordBaseW(), W.handset.localToWorld(W.handsetCordL.clone()));
  face(c, k > 0.6 ? 'happy' : 'neutral', t, 0.4); extrasHall(t);
}
function poseMistake(t, u) {
  const c = W.lead; stand(c, L('teal', 0, 0, 0), 0);
  const blast = smooth(T.l1 + 0.18, T.l1 + 0.3, t);
  const ear = L2W(c, -0.14, 1.42, 0.05);
  reach(c, W.rightSide, ear.clone().add(M(-0.08 - 0.12 * blast, -0.04, 0.05)), v3(-0.6, -0.6, 0.2), 1);
  W.handset.visible = true; W.handset.position.copy(handOf(c, W.rightSide)); W.handset.rotation.set(0, Math.PI / 2, 1.2);
  c.torso.rotation.z = 0.18 * blast * W.sx; c.neck.rotation.z = 0.25 * blast * W.sx;
  face(c, blast > 0.5 ? 'pain' : 'happy', t, 0.5, { noBlink: true });
  W.hairBlown = blast;
}
function poseRegister(t, u) {
  // a line of pupils on the register line; the shark (sweatband) stands on its tail among them; the coach ticks the clipboard
  sharkAt(W.regShark, 0.25, 'up');
  const co = W.coach; stand(co, L('gym', 2.05, 0, -0.4), -1.2);
  reach(co, W.leftSide, L2W(co, 0.12, 1.02, 0.36), v3(0.3, -1, 0), 1); W.clip.visible = true; W.clip.position.copy(handOf(co, W.leftSide)); W.clip.rotation.set(-0.95, co.root.rotation.y, 0);
  const tick = Math.sin(clamp((t - T.enrol - 0.3) / 0.5) * Math.PI * 3);
  reach(co, W.rightSide, W.clip.position.clone().add(M(-0.05 + 0.03 * tick, 0.06 + 0.02 * Math.abs(tick), 0.02)), v3(-0.3, -1, 0.2), 1);
  face(co, t > T.enrol + 0.2 ? 'skeptic' : 'neutral', t, 0.2); co.neck.rotation.y = -0.35;
  const c = W.ex[0]; stand(c, L('gym', -0.65, 0, -0.55), 0.15); c.neck.rotation.y = 0.5;
  const e2 = W.ex[1]; stand(e2, L('gym', 1.2, 0, -0.6), -0.1); e2.neck.rotation.y = -0.45;
  extrasGym(t);
}
function sharkAt(p, yaw, mode, extra = {}) {
  const s = W.shark; s.visible = true; s.position.copy(p); s.rotation.set(0, yaw, 0, 'YXZ');
  const up = mode === 'up'; s.userData.tilt.rotation.set(up ? -Math.PI / 2 + 0.08 : 0, 0, 0);
  s.userData.tilt.position.y = up ? W.sharkH * 0.0 : 0;
  W.sharkBand.visible = true; W.sharkVest.visible = !!extra.vest; W.sharkMedal.visible = !!extra.medal;
}
function poseVault(t, u) {
  // the shark lies across the gym on a mat (a vaulting horse); the lead sprints, springboard, a straddle vault over it
  const c = W.lead; sharkAt(W.vaultShark, Math.PI / 2, 'flat');
  const p = W.vaultP(t), air = W.vaultAir(t);
  stand(c, p, Math.PI);
  if (air <= 0) { walkPose(c, (t - T.and2) * 16, 1.2); c.torso.rotation.x = 0.25; }
  else { const k = clamp(air / 0.35);
    c.torso.rotation.x = 0.55 * Math.sin(Math.PI * clamp(air / 0.6)); c.legs[0].rotation.set(-0.9 * k, 0, 1.0 * k * W.sx); c.legs[1].rotation.set(-0.9 * k, 0, -1.0 * k * W.sx); c.knee.forEach((kk) => { kk.rotation.x = 0.1; });
    const back = L2W(c, 0, 0, 0).setY(W.sharkTopY);
    for (const s of [0, 1]) reach(c, s, air < 0.35 ? back.clone().add(M((s === W.leftSide ? 1 : -1) * 0.18, 0, -0.05)) : L2W(c, (s === W.leftSide ? 1 : -1) * 0.55, 1.45, 0.1), v3(0, -1, 0.3), 1); }
  face(c, 'focused', t, 0.4); W.spring.visible = true;
  extrasGym(t, true, [0, 1]);
}
function poseCrater(t, u) {
  const c = W.lead; sharkAt(W.vaultShark, Math.PI / 2, 'flat');
  const r = t - T.into, fall = Math.max(0, r - 0.45), p = W.HOLE.clone().add(M(0.0, 1.5 - 4.9 * fall * fall * 0.9, -0.1));
  stand(c, p, Math.PI); c.root.rotation.x = -0.35 - 0.6 * clamp(fall / 0.6);
  c.legs[0].rotation.set(-0.9, 0, 1.0 * W.sx); c.legs[1].rotation.set(-0.9, 0, -1.0 * W.sx);
  for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * 0.6, 1.5 + 0.2 * Math.sin(t * 20 + s), 0.1), v3(0, -1, 0.3), 1);
  face(c, r > 0.25 ? 'scream' : 'shocked', t, 0.4, { noBlink: true });
  W.holeR = 3.2 * K.easeOutExpo(K.remap(r, 0.05, 0.4)); W.spring.visible = true;
  extrasGym(t, true);
}
function vikingBase(t, p, yaw) { const v = W.vik; stand(v, p, yaw, VIKS); return v; }
function poseViking(t, u) {
  const v = vikingBase(t, L('volc', 0.75, 0, -0.1), -0.55);
  // the exercise book held up in both hands, open toward the lead / camera; a foot taps
  const bk = L2W(v, 0, 1.3, 0.42); W.book.visible = true; W.book.position.copy(bk); W.book.rotation.set(Math.PI / 2 - 0.25, v.root.rotation.y + Math.PI, 0, 'YXZ');
  W.book.rotation.set(-Math.PI / 2 + 1.2, 0, 0); W.book.rotation.y = v.root.rotation.y; W.book.rotation.order = 'YXZ';
  for (const s of [0, 1]) reach(v, s, L2W(v, (s === W.leftSide ? 1 : -1) * 0.2, 1.27, 0.38), v3((s === W.leftSide ? 1 : -1) * 0.5, -1, 0), 1);
  const tap = Math.max(0, Math.sin(t * 9)); v.legs[W.leftSide].rotation.x = -0.15 * tap;
  face(v, t > T.homework - 0.1 ? 'smug' : 'angry', t, 0.6);
  W.axeHold = 'back'; axeOnBack(v);
  // the lead lands from above (crouch, then up)
  const c = W.lead, r = t - T.where, land = clamp((r - 0.12) / 0.0001 > 0 ? 1 : 0), dy = r < 0.12 ? (0.12 - r) * 14 : 0;
  stand(c, L('volc', -0.75, dy, 0.25), 0.7);
  const cr = r > 0.12 ? Math.max(0, 1 - (r - 0.12) / 0.4) : 0.2; c.hips.position.y = c.hipY - 0.35 * cr * c.hipY * 0.5; c.knee.forEach((k) => { k.rotation.x = 1.2 * cr; }); c.legs.forEach((l) => { l.rotation.x = -0.7 * cr; }); c.torso.rotation.x = 0.35 * cr;
  c.neck.rotation.y = 0.2; face(c, r < 0.6 ? 'dizzy' : 'nervous', t, 0.2); void land;
  W.landT = T.where + 0.12;
}
function axeOnBack(v) { const b = L2W(v, 0.12, 1.25, -0.22); holdAlong(W.axe, b, v3(0.25, -1, 0.0).applyAxisAngle(v3(0, 1, 0), v.root.rotation.y), 0, v3(0, 1, 0)); }
// ---- THE DUEL: weapon hands as functions of time (so trails can sample the past)
const DU = {};
function duelPlan(t) {
  const a = T.l3, cl1 = a + 0.45, cl2 = a + 0.85, hit = T.trout - 0.02;
  const vp = L('volc', 0.85, 0, -0.15), lp = L('volc', -0.6, 0, 0.2);
  // the Viking's axe: raised overhead, chops down (clash 1), swings across (clash 2), recoils after the hit
  const up = smooth(a - 0.1, a + 0.3, t), chop = smooth(cl1 - 0.14, cl1, t), across = smooth(cl2 - 0.2, cl2, t), reel = smooth(hit, hit + 0.3, t);
  const vy = -1.05;   // yaw toward the lead
  const vf = v3(Math.sin(vy), 0, Math.cos(vy)), vr = v3(Math.cos(vy), 0, -Math.sin(vy));
  let ah = vp.clone().add(M(0, 1.2, 0)).addScaledVector(vf, 0.25 * S);
  ah = lp3(ah, vp.clone().add(M(0, 2.25, 0)).addScaledVector(vf, 0.05 * S), up);
  ah = lp3(ah, vp.clone().add(M(0, 1.25, 0)).addScaledVector(vf, 0.75 * S), chop);
  ah = lp3(ah, vp.clone().add(M(0, 1.35, 0)).addScaledVector(vf, 0.6 * S).addScaledVector(vr, 0.55 * S), across * (1 - 0) );
  ah = lp3(ah, vp.clone().add(M(0, 1.5, 0)).addScaledVector(vf, -0.1 * S).addScaledVector(vr, 0.3 * S), reel);
  const adir = lp3(lp3(lp3(v3(0.2, 1, 0.3), v3(0, 0.6, -0.8).applyAxisAngle(v3(0, 1, 0), vy), up), vf.clone().add(v3(0, -0.2, 0)), chop), vr.clone().negate().addScaledVector(vf, 0.6), across).normalize();
  // the lead's trout: guard, block high (clash 1), block side (clash 2), a full spin, the overhead smack on the helmet
  const ly = 0.95, lf = v3(Math.sin(ly), 0, Math.cos(ly)), lr = v3(Math.cos(ly), 0, -Math.sin(ly));
  const spin = smooth(cl2 + 0.08, hit - 0.08, t), smack = smooth(hit - 0.14, hit, t);
  let th = lp.clone().add(M(0, 1.05, 0)).addScaledVector(lf, 0.35 * S);
  th = lp3(th, lp.clone().add(M(0, 1.6, 0)).addScaledVector(lf, 0.4 * S), smooth(cl1 - 0.25, cl1 - 0.05, t) * (1 - smooth(cl1 + 0.05, cl1 + 0.25, t)));
  th = lp3(th, lp.clone().add(M(0, 1.15, 0)).addScaledVector(lf, 0.4 * S).addScaledVector(lr, 0.3 * S), smooth(cl2 - 0.2, cl2 - 0.03, t) * (1 - spin));
  let tdir = lp3(lf.clone().add(v3(0, 0.9, 0)), lr.clone().negate().add(v3(0, 0.15, 0)), smooth(cl1 - 0.25, cl1 - 0.05, t) * (1 - smooth(cl1 + 0.05, cl1 + 0.25, t)));
  tdir = lp3(tdir, v3(0, 1, 0).addScaledVector(lr, 0.3), smooth(cl2 - 0.2, cl2 - 0.03, t) * (1 - spin)).normalize();
  const yaw = ly + spin * Math.PI * 2;
  if (spin > 0 && spin < 1) { const sf = v3(Math.sin(yaw), 0, Math.cos(yaw)); th = lp.clone().add(M(0, 1.2, 0)).addScaledVector(sf, 0.55 * S); tdir = sf.clone().add(v3(0, 0.2, 0)).normalize(); }
  if (smack > 0) { const top = vp.clone().add(M(0, 1.95 * VIKS, 0)); th = lp3(lp.clone().add(M(0, 1.9, 0)).addScaledVector(lf, 0.2 * S), lp3(lp.clone().add(M(0, 1.35, 0)).addScaledVector(lf, 0.55 * S), top, 0.0), smack);
    tdir = lp3(v3(0, 1, 0).addScaledVector(lf, -0.3), lf.clone().add(v3(0, -0.15, 0)), smack).normalize(); }
  return { vp, lp, vy, ly: yaw, ah, adir, th, tdir, cl1, cl2, hit, reel, spin, smack };
}
function poseDuel(t, u) {
  const D = duelPlan(t); Object.assign(DU, D);
  const v = vikingBase(t, D.vp.clone().add(M(-0.2 * D.reel, 0, -0.3 * D.reel)), D.vy);
  v.torso.rotation.x = -0.1 + 0.25 * smooth(D.cl1 - 0.14, D.cl1, t) - 0.3 * D.reel; v.legs[W.leftSide].rotation.x = -0.35; v.legs[W.rightSide].rotation.x = 0.25; v.knee.forEach((k) => { k.rotation.x = 0.25; });
  holdAlong(W.axe, D.ah, D.adir, 0, v3(0, 1, 0)); W.axe.updateMatrixWorld(true);
  reach(v, W.rightSide, W.axe.localToWorld(W.axeGrip1.clone()), v3(-0.5, -1, 0), 1); reach(v, W.leftSide, W.axe.localToWorld(W.axeGrip2.clone()), v3(0.5, -1, 0), 1);
  face(v, D.reel > 0.2 ? 'dizzy' : 'fury', t, 0.3); W.vikHelmTilt = 0.35 * D.reel;
  const c = W.lead; stand(c, D.lp, D.ly); c.legs[W.leftSide].rotation.x = -0.3; c.legs[W.rightSide].rotation.x = 0.3; c.knee.forEach((k) => { k.rotation.x = 0.3; }); c.hips.position.y = c.hipY * 0.96;
  holdAlong(W.troutM, D.th, D.tdir); W.troutM.updateMatrixWorld(true);
  reach(c, W.rightSide, W.troutM.localToWorld(W.troutGrip1.clone()), v3(-0.6, -1, 0.2), 1); reach(c, W.leftSide, W.troutM.localToWorld(W.troutGrip2.clone()), v3(0.6, -1, 0.2), 1);
  c.torso.rotation.x = 0.1 + 0.2 * D.smack; face(c, D.smack > 0.5 ? 'fury' : 'focused', t, 0.6);
}
function poseMoon(t, u) {
  moonBase(t, t > T.complaint - 0.25 ? 'angry' : 'skeptic');
  // the stamp: lifts off the ink pad, hovers, slams on "complaint", lifts
  const s0 = T.until + 0.2, hit = T.complaint + 0.02, k1 = smooth(s0, s0 + 0.35, t), k2 = smooth(hit - 0.12, hit, t), k3 = smooth(hit + 0.15, hit + 0.45, t);
  const pad = W.inkPadP.clone().add(M(0, 0.02, 0)), over = W.formP.clone().add(M(0, 0.32, 0)), on = W.formP.clone().add(M(0, 0.005, 0));
  let sp = lp3(pad, over, k1); sp = lp3(sp, on, k2); sp = lp3(sp, over, k3);
  W.stamp.visible = true; W.stamp.position.copy(sp); W.stamp.rotation.set(0, 0.2, 0.15 * Math.sin(t * 6) * (1 - k2));
  W.form.userData.setInk(t > hit);
}
function moonBase(t, mood, wob = 0) {
  W.moonG.visible = true; const bob = 0.02 * Math.sin(t * 2.2); W.moonG.position.copy(W.moonP).add(M(0, bob, 0)); W.moonG.rotation.set(0, 0, 0.05 * Math.sin(t * 1.3) + wob);
  W.setMoonFace(mood, blinkAt(t, 0.7)); W.form.visible = true;
}
function poseTrophy(t, u) {
  moonBase(t, t > T.wins ? 'smug' : 'happy', 0.06);
  const k = K.easeOutBack(K.remap(t, T.l4 + 0.05, T.l4 + 0.45));
  W.trophyM.visible = true; W.trophyM.position.copy(W.moonP).add(M(0.62, -0.55 + 0.6 * k, 0.75)); W.trophyM.rotation.set(0, t * 1.5, 0.15 * Math.sin(t * 5));
  W.form.userData.setInk(true); W.stamp.visible = true; W.stamp.position.copy(W.inkPadP).add(M(0, 0.02, 0));
}
function vikingKit(c, on) { (c === W.leadV ? W.leadKit : W.vikKit).forEach((o) => { o.visible = on; }); }
function posePop(t, u) {
  const r = t - T.you4, c = r < 0 ? W.lead : W.leadV;
  stand(c, L('volc', -0.8, 0, 0), 0.15);
  if (c === W.leadV) { // trout on the shoulder, a fist on the hip, chin up
    const sh = L2W(c, -0.2, 1.42, 0.0); reach(c, W.rightSide, sh.clone().add(M(0, -0.08, 0.12)), v3(-0.5, -1, 0.3), 1);
    holdAlong(W.troutM, handOf(c, W.rightSide), v3(-0.65 * W.sx, 0.45, -0.6).applyAxisAngle(v3(0, 1, 0), c.root.rotation.y), Math.PI / 2);
    reach(c, W.leftSide, L2W(c, 0.22, 0.95, -0.02), v3(1, 0, -0.3), 1); c.neck.rotation.x = -0.12;
    face(c, 'smug', t, 0.3);
  } else { face(c, 'nervous', t); }
  W.popC = L2W(c, 0, 0.95, 0.1);
}
function poseSail(t, u) {
  const p = W.shipP(t); W.ship.visible = true; W.ship.position.copy(p); W.ship.rotation.set(0.03 * Math.sin(t * 2.3), Math.PI, 0.04 * Math.sin(t * 1.7));
  W.ship.updateMatrixWorld(true);
  const c = W.leadV; stand(c, W.ship.localToWorld(W.prowDeck.clone()), Math.PI + 0.0);
  reach(c, W.leftSide, L2W(c, 0.35, 1.75, 0.55), v3(0.6, -0.2, 0), 1);   // pointing ahead
  const sh = L2W(c, -0.2, 1.42, 0.0); reach(c, W.rightSide, sh.clone().add(M(0, -0.08, 0.12)), v3(-0.5, -1, 0.3), 1);
  holdAlong(W.troutM, handOf(c, W.rightSide), v3(0.25, 0.55, -0.8).applyAxisAngle(v3(0, 1, 0), c.root.rotation.y), Math.PI / 2);
  c.legs[W.leftSide].rotation.x = -0.35; c.knee[W.leftSide].rotation.x = 0.4;
  face(c, 'fury', t, 0.3); W.capeWind = 1;
}
function poseCrash(t, u) {
  const r = t - T.invade, k = K.easeOutExpo(K.remap(r, 0.0, 0.32));
  W.ship.visible = true; W.ship.position.copy(L('bake', 0.4, 0, 3.5 + 9.5 - 6.2 * k)).add(M(0, -0.02, 0)); W.ship.rotation.set(-0.04 * (1 - k), Math.PI, 0.05 * Math.sin(r * 9) * (1 - k));
  W.ship.updateMatrixWorld(true);
  W.windowBroken = r > 0.02;
  const c = W.leadV; stand(c, W.ship.localToWorld(W.prowDeck.clone()), Math.PI);
  const jump = smooth(0.7, 1.2, r); if (jump > 0) { c.root.position.add(M(0.3 * jump, 0.9 * Math.sin(Math.PI * jump), -1.6 * jump)).setY(lerp(c.root.position.y, L('bake', 0, 0, 0).y, smooth(0.9, 1.2, r))); }
  const sh = L2W(c, -0.2, 1.42, 0.0); reach(c, W.rightSide, sh.clone().add(M(0, 0.1, 0.12)), v3(-0.5, -1, 0.3), 1);
  holdAlong(W.troutM, handOf(c, W.rightSide), v3(0.15, 1, -0.2).applyAxisAngle(v3(0, 1, 0), c.root.rotation.y), Math.PI / 2);
  reach(c, W.leftSide, L2W(c, 0.35, 1.7, 0.4), v3(0.6, -0.2, 0), 1); face(c, 'fury', t, 0.3);
  const b = W.baker; stand(b, L('bake', 1.9, 0, -1.55), -0.4); face(b, r > 0.1 ? 'shocked' : 'neutral', t, 0.3);
  for (const s of [0, 1]) reach(b, s, L2W(b, (s === W.leftSide ? 1 : -1) * 0.25, 1.62, 0.05), v3((s === W.leftSide ? 1 : -1), 0, 0), smooth(0.08, 0.25, r));
  extrasBake(t, r > 0.05);
}
function croissantAt(p, yaw, { stand: st = 1, kneel = 0, lunge = 0, wob = 0 } = {}) {
  const cr = W.croiss; cr.visible = true; cr.position.copy(p); cr.rotation.set(0, yaw, 0);
  W.setLegs(st, kneel, lunge); cr.userData.body.rotation.set(0.12 * lunge - 0.2 * kneel + wob, 0, 0);
}
function shipParked() { W.windowBroken = true; W.ship.visible = true; W.ship.position.copy(L('bake', 0.4, -0.02, 6.8)); W.ship.rotation.set(0, Math.PI, 0); }
function poseUnfold(t, u) {
  shipParked();
  const r = t - T.defeat;
  const b = W.baker; stand(b, L('bake', 0.35, 0, -0.15), -0.6);
  const wh = smooth(0.0, 0.2, r); reach(b, W.rightSide, L2W(b, -0.03, 1.45, 0.17), v3(-0.6, -0.4, 0.3), wh); face(b, 'smug', t, 0.3, { closed: wh > 0.5 });
  W.ovenDoor(smooth(0.18, 0.32, r));
  const k = smooth(0.25, 0.95, r);
  croissantAt(lp3(W.ovenMouth, W.ovenMouth.clone().add(M(0.25, 0, 1.45)), smooth(0.25, 0.6, r)), -0.7, { st: k });
  W.oven.visible = true;
}
// THE COMBAT: the croissant charges horns first, the lead sidesteps (whip pan) and smacks it; the second hit on "combat"; it kneels
const CB = {};
function combatPlan(t) {
  const a = T.croissant5, ch0 = a + 0.08, ch1 = a + 0.42, h1 = a + 0.55, h2 = T.combat + 0.04;
  const c0 = L('bake', 2.4, 0, -0.25), c1 = L('bake', -0.35, 0, 0.75);
  const run = smooth(ch0, ch1, t), stagger = smooth(h1, h1 + 0.25, t), kneel = smooth(h2 + 0.08, h2 + 0.55, t);
  const cp = lp3(c0, c1, run).add(M(0.25 * stagger, 0, -0.15 * stagger));
  const lp = lp3(L('bake', -0.45, 0, 0.95), L('bake', -0.85, 0, 1.6), smooth(ch1 - 0.2, ch1 + 0.05, t));
  return { a, ch0, ch1, h1, h2, cp, lp, run, stagger, kneel };
}
function poseCombat(t, u) {
  shipParked();
  const P0 = combatPlan(t); Object.assign(CB, P0);
  croissantAt(P0.cp, -0.85 + 0.3 * P0.stagger, { st: 1, kneel: P0.kneel, lunge: P0.run * (1 - P0.stagger), wob: 0.25 * Math.sin((t - P0.h1) * 18) * Math.max(0, 1 - (t - P0.h1) / 0.5) * (t > P0.h1 ? 1 : 0) });
  const c = W.leadV; stand(c, P0.lp, Math.atan2(P0.cp.x - P0.lp.x, P0.cp.z - P0.lp.z));
  const s1 = smooth(P0.h1 - 0.16, P0.h1, t) * (1 - smooth(P0.h1 + 0.1, P0.h2 - 0.25, t)), s2 = smooth(P0.h2 - 0.15, P0.h2, t);
  const up = smooth(P0.h1 + 0.1, P0.h2 - 0.18, t) * (1 - s2);
  const sw = Math.max(s1, s2), raise = Math.max(up, smooth(P0.ch1 - 0.2, P0.h1 - 0.16, t) * (1 - s1));
  const hp = lp3(L2W(c, -0.1, 1.15, 0.45), L2W(c, -0.05, 2.0, -0.05), raise); const hit = L2W(c, -0.05, 0.95, 0.85);
  const H = lp3(hp, hit, sw);
  reach(c, W.rightSide, H, v3(-0.5, -1, 0.2), 1); reach(c, W.leftSide, H.clone().add(M(0.05, -0.08, 0)), v3(0.5, -1, 0.2), 1);
  const dir = lp3(L2W(c, 0, 2.5, 0.2).sub(L2W(c, 0, 1.5, 0.2)), L2W(c, 0, 0.5, 1.2).sub(L2W(c, 0, 1.5, 0.2)), sw).add(L2W(c, 0, 0, -0.3 * raise).sub(L2W(c, 0, 0, 0))).normalize();
  holdAlong(W.troutM, handOf(c, W.rightSide), dir, Math.PI / 2); W.troutM.updateMatrixWorld(true);
  c.torso.rotation.x = 0.25 * sw - 0.1 * raise; c.legs[W.leftSide].rotation.x = -0.4; c.legs[W.rightSide].rotation.x = 0.35; c.knee.forEach((k) => { k.rotation.x = 0.3; });
  face(c, 'fury', t, 0.3);
  const b = W.baker; stand(b, L('bake', 2.3, 0, -2.0), -0.6); face(b, 'shocked', t);
  extrasBake(t, true);
}
function poseTray(t, u) {
  shipParked();
  // the croissant kneels and holds out the ringing phone on a tray balanced across its horn tips; the lead takes it
  croissantAt(L('bake', 0.75, 0, -0.75), -0.75, { st: 1, kneel: 1, lunge: 0.35 });
  W.croiss.updateMatrixWorld(true);
  const tp = W.croiss.userData.hornsW(); W.tray.visible = true; W.tray.position.copy(tp); W.tray.rotation.set(0, W.croiss.rotation.y, 0);
  const take = smooth(T.hand6 + 0.35, T.phone + 0.25, t), ph = W.tray.localToWorld(v3(0, 0.025 * S / W.tray.scale.x, 0));
  const c = W.leadV; stand(c, L('bake', -0.45, 0, 0.55), 2.4);
  const hp = lp3(L2W(c, -0.15, 0.95, 0.3), ph.clone().add(M(0, 0.03, 0)), smooth(T.hand6 - 0.1, T.hand6 + 0.35, t));
  const lift = lp3(hp, L2W(c, -0.2, 1.25, 0.4), take);
  reach(c, W.rightSide, lift, v3(-0.4, -1, 0.3), 1);
  W.phoneM.visible = true; if (take > 0.02) { W.phoneM.position.copy(handOf(c, W.rightSide)).add(M(0, 0.03, 0)); W.phoneM.rotation.set(-0.5, c.root.rotation.y, 0); } else { W.phoneM.position.copy(ph); W.phoneM.rotation.set(-Math.PI / 2, W.croiss.rotation.y, 0); }
  W.troutM.visible = true; holdAlong(W.troutM, L2W(c, 0.2, 0.9, -0.15), v3(0, -1, 0.15), 0);
  face(c, take > 0.5 ? 'surprised' : 'skeptic', t, 0.4);
  const b = W.baker; stand(b, L('bake', 2.0, 0, -1.9), -0.7); face(b, 'sad', t); extrasBake(t, false);
}
function poseForYou(t, u) {
  const c = W.leadV, lf = W.lockerFront; stand(c, lf.clone().add(M(0.45, 0, 0.35)), -2.55);
  const ear = L2W(c, 0.14, 1.42, 0.05); reach(c, W.leftSide, ear.clone().add(M(0, -0.05, 0.08)), v3(0.6, -0.6, 0.2), 1);
  W.phoneM.visible = true; W.phoneM.position.copy(handOf(c, W.leftSide)).add(M(0, 0.05, 0)); W.phoneM.rotation.set(0, c.root.rotation.y - Math.PI / 2, 0.1);
  reach(c, W.rightSide, L2W(c, -0.24, 0.88, 0.05), v3(-0.6, -1, 0), 1); holdAlong(W.troutM, handOf(c, W.rightSide), v3(0, -1, 0.15), 0);
  face(c, t > T.you7 - 0.1 ? 'shocked' : 'surprised', t, 0.4, { noBlink: t > T.you7 }); W.lockerDoor(0); extrasHall(t);
}
function poseSplit(t, u) { poseForYou(t, u); face(W.leadV, 'shocked', t, 0.4, { noBlink: true }); W.split = true; }
function posePay(t, mode) {
  // the shark at the payphone, upright on its tail, in the vest and sweatband, the medal on, the receiver at its head
  sharkAt(W.payShark, W.payYaw, 'up', { vest: true, medal: true });
  W.receiverS.visible = true; W.receiverS.position.copy(W.payShark.clone().add(M(0.42, 1.95, -0.15))); W.receiverS.rotation.set(0.2, W.payYaw + Math.PI / 2, 1.4);
  W.medalLift = mode === 'medal' ? K.easeOutBack(K.remap(t, T.l9 + 0.05, T.gym9 + 0.1)) : 0;
}
function poseMedal(t, u) { posePay(t, 'medal'); }
// ---- extras (cameos)
function extrasHall(t) {
  W.hallV.forEach(({ v, a, b, ph }, i) => { const k = ((t * 0.12 + ph) % 1); vPlace(v, lp3(a, b, k), Math.atan2(b.x - a.x, b.z - a.z)); v.body('walk', t + i); v.face({ eyes: blinkEyes(t, 5 + i) }); });
}
function extrasGym(t, react = false, only = null) { W.gymV.forEach(({ v, p, yaw }, i) => { if (only && !only.includes(i)) return; vPlace(v, p, yaw); v.body('idle', t + i * 0.7 + (react ? 0.3 * Math.sin(t * 9 + i) : 0)); v.face({ eyes: blinkEyes(t, 7 + i) }); }); }
function extrasBake(t, duck) { W.bakeV.forEach(({ v, p, yaw }, i) => { vPlace(v, p.clone().add(M(0, duck ? -0.05 : 0, 0)), yaw); v.body('idle', t + i); v.face({ eyes: blinkEyes(t, 11 + i, duck ? 'closed' : 'open') }); }); }

// ---------------------------------------------------------------- the frame
function setLights(set, det = 1) { for (const l of W.roomLights) l.intensity = 0; for (const [l, i] of W.lightsBy[set] || []) l.intensity = i * det; }
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  let env = ENVS[W.set] || HALLE;
  if (SHOTX[W.shName]) env = { ...env, exposure: env.exposure * SHOTX[W.shName] };
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: (KEYS[W.set] ?? 0.16) * (SHOTK[W.shName] ?? 1) });
  X.WIND.value = t;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) { c.root.visible = false; c.torso.rotation.set(0, 0, 0); }
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  W.hairBlown = 0; W.lockerDoor(0); W.ovenDoor(0); W.holeR = 0; W.split = false; W.windowBroken = false; W.vikHelmTilt = 0; W.medalLift = 0; W.capeWind = 0;
  setLights(W.set);
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  vikingKit(W.leadV, true); vikingKit(W.vik, true);
  W.vikHelm.rotation.z = W.vikHelm.userData.rz0 + W.vikHelmTilt; W.vikHelm.position.x = W.vikHelm.userData.x0 + 0.1 * W.vikHelmTilt * S;
  W.leadHair.forEach(({ o, r0 }) => { o.rotation.x = r0.x - 0.4 * W.hairBlown; });
  W.medalG.rotation.x = Math.PI / 2 + 0.9 * W.medalLift; W.medalG.position.y = (qn('mdy', -0.25) - 0.12 * W.medalLift) * S;
  W.hole.draw(W.holeR); W.holeGroup.visible = W.set === 'gym' && W.holeR > 0.01;
  W.glassPanes.forEach((g) => { g.visible = !W.windowBroken; }); W.glassFrameBroken.visible = W.windowBroken;
  if (Q.get('lineup')) return lineup(t);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); if (sh.roll) cam.up.set(Math.sin(sh.roll), Math.cos(sh.roll), 0); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = W.set === 'volc' ? RIM.moon : W.set === 'moon' ? RIM.moon : ['bake', 'gym'].includes(W.set) ? RIM.warm : RIM.cool;
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, W.cast.filter((c) => c.root.visible).map((c) => c.avatar + ':' + c.root.position.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' '));
  // ---- VFX (vfxkit / actionfx / locker774), each a pure function of t, set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  let afx = { focus: 0, streak: 0, impact: 0 };
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  const scr = (p) => { const q = p.clone().project(cam); return { cx: 0.5 + q.x / 2, cy: 0.5 - q.y / 2 }; };
  // the ringing locker: shakes, vents strobe, a cold light spills, ring arcs
  if (W.shName === 'ring' || W.shName === 'answer') {
    const rk = W.shName === 'ring' ? 1 : 1 - smooth(T.most - 0.05, T.most + 0.1, t), strobe = rk * (0.35 + 0.65 * (Math.sin(t * 52) > 0.1 ? 1 : 0) * (0.6 + 0.4 * Math.sin(t * 7.3)));
    W.hero.position.copy(W.heroP).add(M(0.012 * rk * Math.sin(t * 91), 0.004 * rk * Math.abs(Math.sin(t * 77)), 0.008 * rk * Math.sin(t * 63)));
    W.hero.rotation.set(0.006 * rk * Math.sin(t * 83), 0, 0.008 * rk * Math.sin(t * 71));
    W.vent.set(strobe); W.ventLight.intensity = qn('vli', 60) * strobe;
    W.arcs.update(t, W.lockerFront.clone().add(M(0.1, 1.55, 0)), cam, 0.75, rk * (Math.sin(t * 9) > -0.3 ? 1 : 0.3));
    W.phoneRing.intensity = 0;
  } else { W.hero.position.copy(W.heroP); W.hero.rotation.set(0, 0, 0); W.vent.set(0); W.ventLight.intensity = 0; }
  if (W.shName === 'mistake') { const ear = L2W(W.lead, -0.2, 1.45, 0.08); for (let k = 0; k < 3; k++) shock(T.l1 + 0.2 + k * 0.12, ear, 0.07, 0.4); W.arcs.update(t, ear.clone().add(M(-0.1, 0.05, 0)), cam, 0.55, smooth(T.l1 + 0.15, T.l1 + 0.25, t)); afx = { focus: 0.5 * smooth(T.l1 + 0.18, T.l1 + 0.3, t), ...scr(ear) }; }
  if (W.shName === 'vault') { const air = W.vaultAir(t); afx = { streak: 0.75 * (air <= 0 ? 1 : 0.4), angle: 0.0 }; if (air > 0 && air < 0.08) shock(W.vaultTake, W.spring.position.clone().add(M(0, 0.2, 0)), 0.04, 0.3); }
  if (W.shName === 'crater') { W.embersG.update(t, W.HOLE.clone().add(M(0, -6, 0)), 5, 5, 7); W.embersG.visible = W.holeR > 0.3; W.dustG.update(t, T.into + 0.05, W.HOLE.clone().add(M(0, 0.1, 0)), 2.8, 1.0);
    W.boards.update(t, T.into + 0.05, W.HOLE.clone().add(M(0, 0.05, 0)), v3(0, -1, 0), 1.2); W.pitLight.intensity = qn('pit', 900) * clamp(W.holeR / 2);
    K.setImpactTargetWorldPos(im, W.HOLE, cam); iu.uHeatHaze.value = 0.25 * clamp(W.holeR / 2); afx = { focus: 0.6 * smooth(T.into + 0.3, T.into + 0.6, t), ...scr(L2W(W.lead, 0, 1, 0)) }; }
  if (W.set === 'volc') { W.embersV.visible = true; W.embersV.update(t, sh.look.clone().setY(L('volc', 0, -4, 0).y), 26, 26, 12); K.setImpactTargetWorldPos(im, sh.look.clone().add(M(0, -1.2, 0)), cam); iu.uHeatHaze.value = qn('vhaze', 0.12); W.lavaM.forEach((m) => { m.uniforms.uTime.value = t; }); }
  if (W.shName === 'viking') { const lp = L('volc', -0.75, 0.02, 0.25); W.dustV.update(t, W.landT, lp, 1.0, 0.9); W.sparksE.update(t, W.landT, lp.clone().add(M(0, 0.1, 0)), cam, v3(0, 1, 0), 0.6, 3); if (t > W.landT && t < W.landT + 0.05) shock(W.landT, lp, 0.04, 0.3); }
  if (W.shName === 'duel') {
    const D = DU, c1 = D.cl1, c2 = D.cl2, h = D.hit;
    const clashP = (a) => { const p = duelPlan(a); return p.th.clone().addScaledVector(p.tdir, 0.45 * S).lerp(p.ah.clone().addScaledVector(p.adir, 0.55 * S), 0.5); };
    for (const [a, sd] of [[c1, 1], [c2, 2]]) { const p = clashP(a); if (t > a && t < a + 0.6) { W.sparksD[sd - 1].update(t, a, p, cam, v3(0, 1, 0), 0.55, sd); W.iceD[sd - 1].update(t, a, p, v3(0, 0.6, 0), 0.9, sd); shock(a, p, 0.035, 0.3); } }
    const hp = W.vikHelm.getWorldPosition(v3()); if (t > h && t < h + 0.9) { W.sparksD[2].update(t, h, hp, cam, v3(0, 1, 0), 0.6, 7); W.iceD[2].update(t, h, hp, v3(0, 0.8, 0), 1.0, 7); shock(h, hp, 0.08, 0.5); }
    impactAt(h, hp, 3);
    // weapon trails: the trout's and the axe's base / tip sampled at t, t - 1/60 ...
    const tr = []; const ar = []; for (let k = 0; k < 10; k++) { const p = duelPlan(t - k / 60); tr.push({ base: p.th, tip: p.th.clone().addScaledVector(p.tdir, 0.62 * S) }); ar.push({ base: p.ah.clone().addScaledVector(p.adir, 0.75 * S), tip: p.ah.clone().addScaledVector(p.adir, 1.0 * S) }); }
    W.trailT.set(tr); W.trailA.set(ar);
    const fl = smooth(c1 - 0.3, c1, t) * 0.5 + 0.5 * smooth(h - 0.25, h, t) * (1 - smooth(h + 0.15, h + 0.5, t));
    afx = { focus: fl, streak: 0.5 * D.spin * (1 - D.spin) * 4 > 0.2 ? 0.6 : 0, angle: -0.25, ...scr(L('volc', 0.2, 1.3, 0)), impact: t >= h && t < h + 2 / 60 ? 1 : 0 };
  }
  if (W.shName === 'moon') { const hit = T.complaint + 0.02; if (t > hit && t < hit + 0.5) shock(hit, W.formP, 0.05, 0.35); W.glints.update(t, hit, 0.6, (i) => W.formP.clone().add(M((hash(i) - 0.5) * 0.4, 0.05 + 0.2 * hash(i + 1), (hash(i + 2) - 0.5) * 0.3)), 0.05); }
  if (W.shName === 'trophy') { const tp = W.trophyM.position.clone().add(M(0, 0.22, 0)); W.glints.update(t, T.l4 + 0.2, 1.0, (i, q) => tp.clone().add(M((hash(i) - 0.5) * 0.3, (hash(i + 1) - 0.3) * 0.3 + 0.1 * q, 0.1)), 0.06); }
  if (W.shName === 'pop') { const a = T.you4 - 0.05; W.popFx.update(t, a, W.popC, cam, 1.7); impactAt(a, W.popC, 2); shock(a, W.popC); }
  if (W.shName === 'sail') { afx = { streak: 0.45, angle: Math.PI / 2 + 0.15 }; }
  if (W.shName === 'crash') { const a = T.invade + 0.02, wp = L('bake', 0.4, 1.4, 3.45);
    W.glassB.update(t, a, wp, v3(0, 0.2, -1), 1.6, 1); W.breadB.update(t, a + 0.03, wp.clone().add(M(0, -0.6, -0.2)), v3(0, 0.6, -1), 1.8, 2); W.flourC.update(t, a + 0.05, wp.clone().add(M(0, -0.5, -0.6)), 1.1, 1.6);
    shock(a, wp, 0.06, 0.45); afx = { focus: 0.5 * (1 - smooth(a + 0.3, a + 0.8, t)) * (t > a ? 1 : 0), ...scr(wp) }; }
  if (W.shName === 'unfold') { const a = T.defeat + 0.2; W.flourC.update(t, a, W.ovenMouth.clone().add(M(0, 0.6, 0.4)), 0.9, 1.2); W.glints.update(t, T.defeat - 0.05, 0.5, (i) => L2W(W.baker, -0.03 + (hash(i) - 0.5) * 0.15, 1.5 + 0.1 * hash(i + 1), 0.2), 0.04); }
  if (W.shName === 'combat') { const C = CB;
    const tp = (a) => { W.troutM.updateMatrixWorld(true); return W.troutM.localToWorld(W.troutTip.clone()); };
    const hit1 = C.cp.clone().add(M(0, 1.35, 0)), hit2 = C.cp.clone().add(M(0, 1.25, 0));
    for (const [a, p, big] of [[C.h1, hit1, 0], [C.h2, hit2, 1]]) { if (t > a && t < a + 1.6) { W.flakesB[big].update(t, a, p, v3(0, 0.7, 0.4), 1.4, big + 3); W.flourCB[big].update(t, a, p, big ? 1.5 : 1.0, 1.5); shock(a, p, big ? 0.09 : 0.05, 0.45); } }
    impactAt(C.h2, hit2, 1);
    W.trailT.set(W.trailHist(t)); void tp;
    afx = { focus: smooth(C.h2 - 0.3, C.h2, t) * (1 - smooth(C.h2 + 0.2, C.h2 + 0.5, t)), streak: 0.8 * smooth(C.ch0, C.ch0 + 0.1, t) * (1 - smooth(C.ch1, C.ch1 + 0.12, t)), angle: 0.05, ...scr(hit2), impact: t >= C.h2 && t < C.h2 + 2 / 60 ? 2 : 0 };
  }
  if (W.shName === 'tray' || W.shName === 'foryou') { const pp = W.phoneM.position.clone(), on = W.shName === 'tray' ? 1 : 1 - smooth(T.you7 - 0.3, T.you7, t); W.arcs.update(t, pp.clone().add(M(0, 0.1, 0)), cam, 0.35, on * (Math.sin(t * 9) > -0.3 ? 1 : 0.3)); W.phoneScreen.material.color.setScalar(1.2 + 0.8 * on * (Math.sin(t * 20) > 0 ? 1 : 0)); }
  if (W.shName === 'medal') { const mp = W.sharkMedal.localToWorld(v3(0, -0.33 * S / W.sharkMedal.getWorldScale(v3()).x, 0)); W.glints.update(t, T.gym9 - 0.05, 1.2, (i) => mp.clone().add(M((hash(i) - 0.5) * 0.25, (hash(i + 1) - 0.5) * 0.25, 0.08)), 0.07); }
  W.afx.set(t, afx);
  // the split frame: the payphone half rendered first into its own target, shown over the top half
  W.splitPlane.visible = false; W.splitBar.visible = false;
  if (W.split) renderSplit(t, cam);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: ['gym', 'volc'].includes(W.set) ? 45 : 25, captionsOff: T.end - 0.05 });
  return sh.name;
}
function renderSplit(t, cam) {
  const r = ctx.renderer, keep = { set: W.set };
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === 'gym';
  const vis = W.cast.map((c) => c.root.visible); W.cast.forEach((c) => { c.root.visible = false; });
  const pv = W.props.map((o) => o.visible); W.props.forEach((o) => { o.visible = false; });
  posePay(t, 'split'); W.scene.updateMatrixWorld(true);
  applyEnv(ctx, GYME); setLights('gym');
  const cb = W.camB, p = W.payP; cb.position.copy(p.clone().add(M(0.35, 1.45, -3.0))); cb.lookAt(p.clone().add(M(0.25, 1.4, 0))); cb.updateMatrixWorld(true);
  r.setRenderTarget(W.rt); r.clear(); r.render(W.scene, cb); r.setRenderTarget(null);
  // back to the corridor
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === keep.set;
  W.cast.forEach((c, i) => { c.root.visible = vis[i]; }); W.props.forEach((o, i) => { o.visible = pv[i]; });
  applyEnv(ctx, HALLE); setLights('hall');
  // the overlay: the top half of the frame (camera space), a white bar between
  const d = 0.5 * S, hh = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), ww = hh * cam.aspect;
  W.splitPlane.visible = true; W.splitPlane.scale.set(ww, hh / 2, 1); W.splitPlane.position.copy(cam.position).add(v3(0, hh / 4, -d).applyQuaternion(cam.quaternion)); W.splitPlane.quaternion.copy(cam.quaternion);
  W.splitBar.visible = true; W.splitBar.scale.set(ww, hh * 0.008, 1); W.splitBar.position.copy(cam.position).add(v3(0, 0, -d * 0.99).applyQuaternion(cam.quaternion)); W.splitBar.quaternion.copy(cam.quaternion);
  const sk = smooth(T.l8 - 0.04, T.l8 + 0.18, t); W.splitPlane.position.add(v3(ww * (1 - sk), 0, 0).applyQuaternion(cam.quaternion));
}

function lineup(t) {
  const [deg, which] = Q.get('lineup').split(',');
  for (const v of W.villagers) v.root.visible = false; for (const o of W.props) o.visible = false;
  for (const s2 of Object.values(W.sets)) s2.visible = false; W.sets.teal.visible = true; applyEnv(ctx, TEALE); ctx.sky.mesh.visible = false; setLights('teal');
  const list = which === 'props' ? [] : W.cast;
  list.forEach((c, i) => { const x = (i - (list.length - 1) / 2) * 0.85; stand(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg), c === W.vik ? VIKS : 1); face(c, 'neutral', 0); });
  if (which === 'props') { const ps = [W.shark, W.troutM, W.croiss, W.axe, W.phoneM, W.tray, W.book, W.trophyM, W.stamp]; ps.forEach((o, i) => { o.visible = true; o.position.copy(L('teal', (i % 5 - 2) * 1.2, i < 5 ? 0.0 : 0.0, i < 5 ? 0 : 2.2)); o.rotation.set(0, THREE.MathUtils.degToRad(+deg), 0); }); W.croiss.userData.body.rotation.set(0, 0, 0); W.setLegs(1, 0, 0); sharkAt(L('teal', -2.4, 0, 0), THREE.MathUtils.degToRad(+deg), 'flat', { vest: true, medal: true }); }
  W.scene.updateMatrixWorld(true); frame(ctx, t, { name: 'lineup', pos: L('teal', 0, 1.0, which === 'props' ? 15 : 6.4), look: L('teal', 0, 0.8, which === 'props' ? 1 : 0), fov: 46 }, { steady: true, captionsOff: 0 }); return 'lineup';
}

function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root]), ...W.villagers.map((v, i) => ['v' + i, v.root])].filter(([, r]) => vis(r));
  for (const [id, r] of cast) {
    r.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO) return;
      const n = o.geometry.attributes.position.count, stp = Math.max(1, Math.floor(n / 2500));
      for (let i = 0; i < n; i += stp) { o.getVertexPosition(i, p); if (o.isSkinnedMesh) o.applyBoneTransform(i, p); p.applyMatrix4(o.matrixWorld);
        if (p.y < L(W.set, 0, 0, 0).y - 0.06 * S && !['crater', 'sail', 'crash'].includes(W.shName)) note(id + '/ground', (L(W.set, 0, 0, 0).y - p.y) / S, o); } });
  }
  Object.entries(worst).forEach(([k, [d, n]]) => out.push(`${k}:${d.toFixed(2)}m(${n})`));
  console.warn('CLIP', t.toFixed(2), W.shName, out.length ? out.join(' ') : 'none');
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'suspicious', 'happy', 'pain', 'skeptic', 'focused', 'shocked', 'scream', 'dizzy', 'nervous', 'smug', 'angry', 'fury', 'surprised', 'sad']);
  const VIL = ['punchy', 'olivia', 'bob', 'apollo', 'rosie', 'kiki', 'lolly', 'marshal'];
  await loadVillagers(VIL);
  await loadPF(['school-wall-module-a09ccd', 'school-door-set-2523aa', 'exit-sign-aa48ad', 'wall-bars-2ab841', 'basketball-backboard-2624e9', 'pendant-strip-light-a7006f', 'ceiling-bay-module-9c0661',
    'school-floor-tile-2da3a7', 'gym-floor-mat-d148b7', 'ball-bin-3198fe', 'trophy-cabinet-e963ac', 'mop-bucket-trolley-ed94e7', 'faculty-office-desk-a6575a', 'filing-cabinet-f8a251', 'office-chair-7c9874',
    'payphone-stand-f97728', 'righthand-item-cf3cdf', 'smartphone-5f05e5', 'double-bit-greataxe-d4f81b', 'basalt-column-outcrop-f1339d', 'rock-outcrop-158ac3', 'basalt-boulder-a1929c',
    'ruined-lair-wall-176561', 'obsidian-fang-rock-67e326', 'lava-field-tile-3ae53c', 'lava-rock-pile-d56d19', 'volcanic-boulder-cluster-7e29ea', 'red-scoria-rock-35bb9c',
    'pie-display-case-d74cf6', 'pastry-display-case-8bcce5', 'clay-bread-oven-860b06', 'bread-loaf-0e0ab5', 'cafe-counter-d8b226', 'serving-tray-a1cf27', 'woven-storage-basket-983d80', 'commercial-range-a3b2d8', 'corner-shop-5aec8c']);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(AV.lead, true); W.leadV = mk(AV.lead, true); W.vik = mk(AV.vik, true); W.baker = mk(AV.baker, true); W.coach = mk(AV.coach, true);
  W.ex = [mk(AV.ex1, false), mk(AV.ex2, false)];
  U.skinGlow = 0.1;
  W.cast = [W.lead, W.leadV, W.vik, W.baker, W.coach, ...W.ex];
  ownMats(W.vik); if (await repaint(W.vik, LEATHER) < 3) console.warn('leather: few textures painted');
  ownMats(W.baker); if (await repaint(W.baker, WHITES) < 3) console.warn('whites: few textures painted');
  ownMats(W.coach); if (await repaint(W.coach, TRACK) < 3) console.warn('tracksuit: few textures painted');
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)} w ${((m.head.max.x - m.head.min.x) / S).toFixed(2)} torso z ${(m.torso.max.z / S).toFixed(2)}`).join(' | '));
  W.leadHair = hairOf(W.lead).map((o) => ({ o, r0: o.rotation.clone() }));
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  W.popFx = fx(X.makePop()); W.glints = fx(X.makeGlints(16));
  const wallTex = (top, dado) => T7.canvasTex(256, 768, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = dado; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, h * 0.615, w, 10); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wallM = (top, dado) => { const t = wallTex(top, dado); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
  const wallPlane = (k, mat, w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w * S, h * S); const m = mat.clone(); if (mat.map) { m.map = mat.map.clone(); m.map.repeat.set(w / 1.5, 1); m.map.needsUpdate = true; } const p = new THREE.Mesh(g, m); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const tiles = (k, x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) pfAt('school-floor-tile-2da3a7', k, x + 0.5, 0, z + 0.5); };
  const ceiling = (k, x0, x1, z0, z1, y = 3) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = pfAt('ceiling-bay-module-9c0661', k, x + 0.5, y - 3, z + 0.5); c.traverse((o) => { if (o.isMesh) o.castShadow = true; }); } };

  // ---- TEAL backdrop
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }

  // ---- CORRIDOR (ep771's): lockers down both walls, the hero locker that rings and opens, strip lights, speakers, banner, posters
  { const k = 'hall'; setG(k);
    tiles(k, -2, 2, -16, 6); ceiling(k, -2, 2, -16, 6);
    const wm = wallM('#ece6d6', '#3f5c7a');
    wallPlane(k, wm, 22, 3, -1.75, 1.5, -5, Math.PI / 2); wallPlane(k, wm, 22, 3, 1.75, 1.5, -5, -Math.PI / 2); wallPlane(k, wm, 3.5, 3, 0, 1.5, -16, 0); wallPlane(k, wm, 3.5, 3, 0, 1.5, 6, Math.PI);
    pfAt('school-door-set-2523aa', k, 0, 0, -15.9); pfAt('exit-sign-aa48ad', k, 0, 0.25, -15.88);
    const lsrc = await X.loadModel('sf771_lockers'); lsrc.updateMatrixWorld(true);
    const units = []; lsrc.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); units.push({ g, mat: o.material, w: g.boundingBox.max.x - g.boundingBox.min.x, d: g.boundingBox.max.z - g.boundingBox.min.z, h: g.boundingBox.max.y }); } });
    const LK = 1.8 / units[0].h;
    const lockerRow = (x0, z0, z1, side) => { let z = z0, i = 0; while (z < z1) { const u0 = units[(i * 2 + (side > 0 ? 1 : 0)) % units.length], w = u0.w * LK; if (z + w > z1) break;
        const m = new THREE.Mesh(u0.g, u0.mat); m.castShadow = m.receiveShadow = true; const gg = new THREE.Group(); gg.add(m); m.scale.setScalar(LK * S); gg.position.copy(at(k, x0, 0, z + w / 2)); gg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; W.sets[k].add(gg); z += w; i++; } };
    // the hero locker, built here (the Sketchfab "lockers2" model is two whole cabinets, no separate door): a steel shell open at the
    // front with a shelf, and a hinged door (vent slots, number plate, handle); the body's front face at hero-local x 0
    const depth = 0.45, HW = 0.42, HH = 1.8; W.heroW = HW;
    const hero = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#2d5ca6', roughness: 0.42, metalness: 0.35 }), inside = new THREE.MeshStandardMaterial({ color: '#28466e', roughness: 0.6, metalness: 0.2 });
    const pane = (w, h, d, x, y, z, m = steel) => { const b = new THREE.Mesh(new (await_rbox())(w * S, h * S, d * S, 2, 0.004 * S), m); b.position.set(x * S, y * S, z * S); b.castShadow = b.receiveShadow = true; hero.add(b); return b; };
    pane(0.02, HH, depth, -depth / 2, HH / 2, -HW / 2 + 0.01); pane(0.02, HH, depth, -depth / 2, HH / 2, HW / 2 - 0.01);
    pane(depth, 0.02, HW, -depth / 2, HH - 0.01, 0); pane(depth, 0.06, HW, -depth / 2, 0.03, 0); pane(0.02, HH, HW, -depth + 0.01, HH / 2, 0, inside);
    pane(depth - 0.03, 0.02, HW - 0.04, -depth / 2, 1.1, 0, inside); pane(depth - 0.03, 0.02, HW - 0.04, -depth / 2, 1.55, 0, inside);
    const dt = T7.canvasTex(256, 1024, (c, w, h) => { c.fillStyle = '#2d5ca6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
      for (const y0 of [70, 860]) for (let i = 0; i < 6; i++) { c.fillStyle = '#10213a'; c.fillRect(60, y0 + i * 18, w - 120, 9); }
      c.fillStyle = '#c9ccd2'; c.fillRect(80, 220, 96, 46); c.fillStyle = '#222'; c.font = '700 34px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('113', 128, 244);
      c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 400; i++) c.fillRect(hash(i) * w, hash(i + 9) * h, 3, 3); });
    const piv = new THREE.Group(); piv.position.set(0, 0, HW / 2 * S); hero.add(piv);
    const door = new THREE.Mesh(new (await_rbox())(0.02 * S, (HH - 0.04) * S, (HW - 0.01) * S, 2, 0.004 * S), [steel, new THREE.MeshStandardMaterial({ map: dt, roughness: 0.42, metalness: 0.35 }), steel, steel, steel, steel]);
    door.material = [new THREE.MeshStandardMaterial({ map: dt, roughness: 0.42, metalness: 0.35 }), inside, steel, steel, steel, steel];
    door.position.set(0.01 * S, HH / 2 * S, -HW / 2 * S); door.castShadow = door.receiveShadow = true; piv.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03 * S, 0.12 * S, 0.025 * S), new THREE.MeshStandardMaterial({ color: '#b9bec6', roughness: 0.25, metalness: 0.9 })); handle.position.set(0.035 * S, 1.05 * S, -(HW - 0.05) * S); piv.add(handle);
    W.lockerDoor = (kk) => { piv.rotation.y = -qn('dopen', 1.9) * kk; };
    W.heroP = at(k, -1.75 + depth, 0, 0); hero.position.copy(W.heroP); W.sets[k].add(hero); W.hero = hero; W.doorPiv = piv;
    lockerRow(-1.75, -15, -W.heroW / 2, -1); lockerRow(-1.75, W.heroW / 2, 6, -1); lockerRow(1.75, -15, 6, 1);
    W.lockerFront = at(k, -1.75 + depth, 0, 0);
    // inside the hero locker: a desk telephone on the shelf (its base built here, the Polyfork handset on the cradle, a coiled cord)
    const ph = new THREE.Group(); ph.position.set(-depth * 0.45 * S, qn('shelfy', 1.12) * S, 0); hero.add(ph);
    { const base = T7.wrap((m) => { const body = new THREE.Mesh(new (await_rbox())(0.2, 0.07, 0.18, 3, 0.02), new THREE.MeshStandardMaterial({ color: '#c8312a', roughness: 0.35 })); body.position.y = 0.035; m.add(body);
        const kt = T7.canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e8e4da'; c.fillRect(0, 0, w, h); c.fillStyle = '#333'; c.font = '900 22px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const x = 24 + (i % 3) * 40, y = 18 + Math.floor(i / 3) * 31; c.strokeStyle = '#999'; c.strokeRect(x - 15, y - 12, 30, 24); c.fillText('123456789*0#'[i], x, y); } });
        const kp = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: kt, roughness: 0.6 })); kp.rotation.x = -Math.PI / 2 + 0.25; kp.position.set(0, 0.073, 0.035); m.add(kp); });
      base.rotation.y = Math.PI / 2; ph.add(base); W.phoneBase = base; }
    W.cradleW = () => { ph.updateMatrixWorld(true); return ph.localToWorld(v3(0, 0.1 * S, 0)); }; W.cordBaseW = () => { ph.updateMatrixWorld(true); return ph.localToWorld(v3(0.09 * S, 0.04 * S, 0)); };
    W.phoneIn = { set visible(v) { ph.visible = true; } };
    W.vent = L7.ventGlow(0.3, 0.13, 5); W.vent.position.set(0.024 * S, qn('venty', 1.62) * S, -HW / 2 * S); W.vent.rotation.y = Math.PI / 2; W.doorPiv.add(W.vent); W.fx.push(W.vent);
    W.ventLight = new THREE.SpotLight('#cfeeff', 0, 8 * S, 0.9, 0.7, 1.4); W.ventLight.position.copy(at(k, -1.75 + depth + 0.05, 1.55, 0)); W.ventLight.target.position.copy(at(k, 1.2, 0.6, 0.3)); W.ventLight.castShadow = false; scene.add(W.ventLight, W.ventLight.target);
    W.phoneRing = { intensity: 0 };
    W.spk = []; for (const [x, z, ry] of [[-1.72, -8, Math.PI / 2], [1.72, -3.2, -Math.PI / 2], [-1.72, 2.5, Math.PI / 2]]) { const s = SC.paSpeaker(); s.position.copy(at(k, x, 2.45, z)); s.rotation.y = ry; W.sets[k].add(s); }
    W.banner = SC.letterBanner('WELCOME BACK', 3.2); W.banner.position.copy(at(k, 0, 2.55, -4.2)); W.sets[k].add(W.banner);
    for (const [i, x, z] of [[1, -1.72, -5.5], [3, 1.72, -6.5], [5, -1.72, -11.5], [0, 1.72, 3.5], [2, 1.72, -1.2]]) { const p = SC.poster(i, 0.5, 0.7); p.position.copy(at(k, x, 2.0, z)); p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; W.sets[k].add(p); }
    for (let z = -14; z <= 4; z += 3) pfAt('pendant-strip-light-a7006f', k, 0, 0.15, z, { ry: Math.PI / 2 });
    spot(k, '#fff3e2', [0.6, 2.85, 1.2], [-1.2, 0.9, 0], qn('hk', 190), { angle: 0.95 });
    spot(k, '#fff3e2', [0.0, 2.85, -6.5], [0, 0, -8], qn('hk2', 170), { angle: 1.1 });
    point(k, '#fff1dc', [0, 2.6, -12], 30, 10); point(k, '#fff1dc', [0, 2.6, 4], 26, 8);
    pfAt('mop-bucket-trolley-ed94e7', k, 1.3, 0, -4.5, { ry: -0.4 });
  }
  // the handset (Polyfork "Desk Phone Handset", 0.24 m) and its coiled cord (a helix along a sagging curve, rebuilt when it moves)
  { const h = pf('righthand-item-cf3cdf', {}); const g = new THREE.Group(); g.add(h); h.position.set(-0.12 * S, -0.045 * S, -0.045 * S); W.handset = prop(g); W.handsetCordL = v3(-0.11 * S, -0.03 * S, 0);
    const cm = new THREE.MeshStandardMaterial({ color: '#b02a24', roughness: 0.4 }); const cord = new THREE.Mesh(new THREE.BufferGeometry(), cm); cord.castShadow = true; W.cord = prop(cord); let lastK = '';
    cord.userData.set = (a, b) => { cord.visible = true; const key = a.toArray().concat(b.toArray()).map((x) => x.toFixed(2)).join(); if (key === lastK) return; lastK = key;
      const mid = a.clone().lerp(b, 0.5).add(v3(0, -0.25 * S, 0)), base = new THREE.QuadraticBezierCurve3(a, mid, b); const crv = new THREE.Curve();
      crv.getPoint = (u) => { const p = base.getPoint(u), tg = base.getTangent(u), n1 = v3(0, 1, 0).cross(tg).normalize(), n2 = tg.clone().cross(n1); const ang = u * 90; return p.addScaledVector(n1, Math.cos(ang) * 0.012 * S).addScaledVector(n2, Math.sin(ang) * 0.012 * S); };
      cord.geometry.dispose(); cord.geometry = new THREE.TubeGeometry(crv, 700, 0.003 * S, 5); }; }
  // the smartphone (Polyfork) with a ringing screen: INCOMING CALL: SHARK
  { const ph = pf('smartphone-5f05e5', {}); ph.scale.multiplyScalar(1.35); const g = new THREE.Group(); g.add(ph); ph.rotation.x = 0; ph.position.set(0, -0.1 * S, 0);
    const st = T7.canvasTex(256, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d3c6e'); gr.addColorStop(1, '#0b1428'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; c.font = '700 26px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('incoming call', w / 2, 70); c.font = '900 54px ITTInter, Arial'; c.fillText('SHARK', w / 2, 140);
      c.fillStyle = '#6e8fae'; c.beginPath(); c.arc(w / 2, 260, 70, 0, 7); c.fill(); c.fillStyle = '#e8eef4'; c.beginPath(); c.moveTo(w / 2 - 40, 300); c.quadraticCurveTo(w / 2 + 5, 170, w / 2 + 35, 300); c.closePath(); c.fill();
      c.fillStyle = '#2fbf55'; c.beginPath(); c.arc(w / 2 + 60, 430, 34, 0, 7); c.fill(); c.fillStyle = '#e04040'; c.beginPath(); c.arc(w / 2 - 60, 430, 34, 0, 7); c.fill(); });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.075 * 1.35 * S * 0.86, 0.15 * 1.35 * S * 0.86), new THREE.MeshBasicMaterial({ map: st, toneMapped: true })); scr.position.set(0, -0.1 * S + 0.075 * 1.35 * S, 0.0105 * 1.35 * S * 0.5 + 0.002 * S); ph.updateMatrixWorld(true);
    const pb = pfBox('smartphone-5f05e5'); scr.position.set((pb.min.x + pb.max.x) / 2 * 1.35 * S, -0.1 * S + (pb.min.y + pb.max.y) / 2 * 1.35 * S, pb.max.z * 1.35 * S + 0.0015 * S); g.add(scr); W.phoneScreen = scr; W.phoneM = prop(g); }
  W.arcs = fx(L7.ringArcs());
  W.afx = installActionFX(ctx);

  // ---- GYM (ep771's hall, re-dressed): the register line, the shark, the springboard and the mat, the payphone by the door; the floor that opens
  { const k = 'gym'; setG(k);
    const fl = SC.courtFloor(20, 14); fl.position.copy(at(k, 0, 0.001, 0)); W.sets[k].add(fl);
    W.HOLE = at(k, 0, 0, -1.3); W.hole = L7.holeMask(20, 14, 0, -1.3);
    fl.material = fl.material.clone(); fl.material.alphaMap = W.hole.tex; fl.material.alphaTest = 0.5; fl.material.needsUpdate = true;
    const wm = wallM('#e6dcc6', '#a8834f');
    wallPlane(k, wm, 20, 7, 0, 3.5, -7, 0); wallPlane(k, wm, 20, 7, 0, 3.5, 7, Math.PI); wallPlane(k, wm, 14, 7, -10, 3.5, 0, Math.PI / 2); wallPlane(k, wm, 14, 7, 10, 3.5, 0, -Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.9 }), 20, 14, 0, 7, 0, Math.PI / 2);
    for (const x of [-6, -3, 3, 6]) pfAt('wall-bars-2ab841', k, x, 0, -6.9);
    pfAt('basketball-backboard-2624e9', k, -9.6, 0.4, 0, { ry: Math.PI / 2 }); pfAt('basketball-backboard-2624e9', k, 9.6, 0.4, 0, { ry: -Math.PI / 2 });
    pfAt('ball-bin-3198fe', k, 7.8, 0, -5.9); pfAt('trophy-cabinet-e963ac', k, -4.5, 0, -6.75);
    const ban = T7.canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#1d3557'; c.fillRect(0, 0, w, h); c.fillStyle = '#f0b429'; c.font = '900 110px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GO SHARKS', w / 2, h / 2 + 6); });
    plane(k, new THREE.MeshStandardMaterial({ map: ban, roughness: 0.8 }), 6, 1.1, 0, 4.4, -6.95, 0);
    // the mat and the springboard (the vault runs along -z: shark across x at z = -1.3, springboard at z = -0.2)
    { const mt = T7.canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#2f5d9e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3; for (let x = w / 4; x < w; x += w / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } });
      const mat = new THREE.Mesh(new (await_rbox())(2.9 * S, 0.2 * S, 1.1 * S, 3, 0.05 * S), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.8 })); mat.position.copy(at(k, -0.05, 0.1, -1.3)); mat.castShadow = mat.receiveShadow = true; W.sets[k].add(mat); }
    W.spring = prop(L7.springboard()); W.spring.position.copy(at(k, 0.0, 0, -0.05)); W.spring.rotation.y = 0;
    W.regShark = at(k, 0.35, 0, -0.65); W.vaultShark = at(k, -0.05, 0.21, -1.3); W.sharkTopY = at(k, 0, 0.21 + 0.75, 0).y;
    // the payphone on the right wall by the door
    pfAt('school-door-set-2523aa', k, 9.9, 0, 3.5, { ry: -Math.PI / 2 });
    pfAt('payphone-stand-f97728', k, 9.0, 0, 5.4, { ry: Math.PI });
    W.payP = at(k, 8.3, 0, 5.05); W.payShark = W.payP; W.payYaw = Math.PI;
    // floods + a soft fill
    spot(k, '#fff1dc', [2.5, 6.6, 3.0], [0, 0.6, -1.2], qn('gk', 2600), { angle: 0.7 });
    spot(k, '#ffe8cc', [-5, 6.6, -1], [-1, 0.4, -2.5], qn('gk2', 1300), { angle: 0.9, shadow: false });
    spot(k, '#fff1dc', [6.5, 6.6, 5.5], [9, 1.0, 4.6], qn('gk3', 1400), { angle: 0.6 });
    for (const x of [-6, 0, 6]) { const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * S, 0.45 * S, 0.3 * S, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.7, 1.5) })); lamp.position.copy(at(k, x, 6.6, 0)); W.sets[k].add(lamp); }
    W.gymV = [['punchy', -1.75, -0.6, 0.2], ['olivia', -2.6, -0.5, 0.25], ['bob', 2.4, -0.7, -0.25], ['apollo', 3.2, -0.6, -0.3]].map(([id, x, z, yaw]) => ({ id, p: at(k, x, 0, z), yaw }));
    // the pit under the floor: rock walls down to the lava, a hot light coming up
    const hg = new THREE.Group(); W.holeGroup = hg; W.sets[k].add(hg);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = pf('ruined-lair-wall-176561', {}); r.scale.multiplyScalar(1.0); r.position.copy(W.HOLE).add(M(Math.sin(a) * 3.3, -6.2, Math.cos(a) * 3.3)); r.rotation.y = a + Math.PI; hg.add(r); }
    const lavaPit = new THREE.Mesh(new THREE.CircleGeometry(4.5 * S, 48), L7.lavaMaterial({ scale: 0.6, hot: 6 })); lavaPit.rotation.x = -Math.PI / 2; lavaPit.position.copy(W.HOLE).add(M(0, -6.0, 0)); hg.add(lavaPit); W.lavaPitM = lavaPit.material;
    W.pitLight = new THREE.PointLight('#ff7a2a', 0, 14 * S, 1.6); W.pitLight.position.copy(W.HOLE).add(M(0, -2.5, 0)); scene.add(W.pitLight);
    W.boards = fx(L7.burst(new THREE.BoxGeometry(1, 0.12, 0.35), new THREE.MeshStandardMaterial({ color: '#c99a5e', roughness: 0.5 }), 26, { speed: [0.5, 2.5], up: 0.5, grav: 9.8, spin: 6, size: [0.35, 0.7], cone: 1.2 }));
    W.dustG = fx(L7.flourCloud(16)); W.embersG = fx(X.makeEmbers(70));
  }
  W.clip = prop(SC.clipboard());

  // ---- VOLCANO: a lava lake in a crater; the ledge (lava-field tiles) edged with basalt, cavern walls, lava falls, a red sky above
  { const k = 'volc'; setG(k); W.lavaM = [];
    const lavaM = L7.lavaMaterial({ scale: 0.25, hot: qn('lavah', 5) }); W.lavaM.push(lavaM);
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(240 * S, 240 * S), lavaM); lake.rotation.x = -Math.PI / 2; lake.position.copy(at(k, 0, -4, 0)); W.sets[k].add(lake);
    for (const [x, z] of [[-4, -2], [0, -2], [4, -2], [-4, 2], [0, 2], [4, 2]]) pfAt('lava-field-tile-3ae53c', k, x, 0, z);
    // the ledge's body: rock below the tiles, down to the lava
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(12 * S, 4 * S, 8 * S), new THREE.MeshStandardMaterial({ color: '#1e1614', roughness: 0.95 })); ledge.position.copy(at(k, 0, -2.0, 0)); W.sets[k].add(ledge);
    for (let i = 0; i < 14; i++) { const id = ['basalt-boulder-a1929c', 'volcanic-boulder-cluster-7e29ea', 'lava-rock-pile-d56d19', 'red-scoria-rock-35bb9c'][i % 4], a = i / 14 * Math.PI * 2;
      const x = clamp(Math.sin(a) * 7, -6.2, 6.2), z = clamp(Math.cos(a) * 5, -4.2, 4.2); if (z > 3.6 && Math.abs(x) < 3.5) continue; pfAt(id, k, x, 0, z, { ry: a * 3, s: 1.2 + 0.6 * hash(i) }); }
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, R = 30 + 6 * hash(i); const w = pf('ruined-lair-wall-176561', {}); w.scale.multiplyScalar(4 + 1.5 * hash(i + 2)); w.position.copy(at(k, Math.sin(a) * R, -6, Math.cos(a) * R)); w.rotation.y = a + Math.PI; W.sets[k].add(w);
      w.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.45); } }); }
    for (let i = 0; i < 10; i++) { const a = hash(i * 7) * Math.PI * 2, R = 12 + 14 * hash(i * 3); pfAt(i % 2 ? 'basalt-column-outcrop-f1339d' : 'obsidian-fang-rock-67e326', k, Math.sin(a) * R, -4.3, Math.cos(a) * R, { ry: a, s: 1.5 + 2.5 * hash(i + 1) }); }
    // lava falls down the cavern wall behind
    for (const [x, z, w, h] of [[-14, -27, 5, 26], [9, -29, 3.5, 24], [24, -16, 3, 22]]) { const m = L7.lavaMaterial({ scale: 0.5, flow: [0, 0.9], hot: 4 }); W.lavaM.push(m); const f = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S, 8, 8), m);
      f.position.copy(at(k, x, -4 + h / 2, z)); f.lookAt(at(k, 0, -4 + h / 2, 0)); W.sets[k].add(f); f.material.uniforms.uScale.value = 0.5; f.rotation.x += 0; f.userData.fall = true; }
    // the crater rim: a smoky red sky dome far above
    const sky = new THREE.Mesh(new THREE.SphereGeometry(500 * S, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: T7.canvasTex(512, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c0a18'); g.addColorStop(0.45, '#3a1622'); g.addColorStop(0.55, '#7a2a1a'); g.addColorStop(1, '#2a0e08'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,240,220,${0.3 * hash(i)})`; c.fillRect(hash(i * 3) * w, hash(i * 5) * h * 0.4, 1, 1); } }) }));
    sky.position.copy(at(k, 0, 0, 0)); W.sets[k].add(sky);
    // light: the lava's glow from below (warm, no shadow), one shadowed warm key low in front, a cool moonlight from the crater rim
    point(k, '#ff6a24', [0, -2.5, 6], qn('lglow', 900), 30); point(k, '#ff7a2a', [-8, -2.5, -4], 700, 30); point(k, '#ff7a2a', [8, -2.5, -2], 700, 30);
    spot(k, '#ffb070', [1.5, -1.5, 8.5], [0, 1.2, 0], qn('vkey', 1700), { angle: 0.55, pen: 0.7 });
    spot(k, '#aab8ff', [-6, 16, -8], [0, 0.5, 0], qn('vmoon', 900), { angle: 0.35, pen: 0.5 });
    point(k, '#ffd2a8', [0, 2.5, 3], qn('vfill', 150), 8);
    W.embersV = fx(X.makeEmbers(160)); W.dustV = fx(L7.flourCloud(14)); W.dustV.traverse((o) => { if (o.material) o.material.color = new THREE.Color('#6a5a52'); });
    W.sparksE = fx(L7.sparks(30, '#ffb060'));
    W.sparksD = [fx(L7.sparks(40, '#ffd38a')), fx(L7.sparks(40, '#ffd38a')), fx(L7.sparks(60, '#e8f6ff'))];
    const ice = L7.iceMat(), shard = K.createShardGeometry();
    W.iceD = [0, 1, 2].map((i) => fx(L7.burst(shard, ice, i === 2 ? 60 : 30, { speed: [1.5, 5], up: 1.5, size: [0.02, 0.06], cone: 1.0 })));
    W.trailT = fx(weaponTrail({ color: '#bfe8ff', n: 10 })); W.trailA = fx(weaponTrail({ color: '#ffcf8a', n: 10 }));
    W.shipP = (t) => { const k2 = clamp((t - T.l5) / Math.max(0.5, T.invade - T.l5)); return at(k, 2 - 1.0 * k2, -4.05, 18 - 7 * k2); };
  }
  // ---- MOON OFFICE: a desk floating in space on a rug of regolith, the moon behind it, a filing cabinet, a lamp
  { const k = 'moon'; setG(k);
    const dome = L7.starDome(300); dome.position.copy(at(k)); W.sets[k].add(dome);
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.2 * S, 2.6 * S, 0.5 * S, 64, 3), new THREE.MeshStandardMaterial({ color: '#8e8a86', roughness: 1, map: T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#9a958f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const r = 4 + 22 * hash(i) ** 2; c.strokeStyle = 'rgba(60,56,52,0.5)'; c.lineWidth = 2; c.beginPath(); c.arc(hash(i * 3) * w, hash(i * 7) * h, r, 0, 7); c.stroke(); } }) }));
    rug.position.copy(at(k, 0, -0.25, -0.3)); rug.receiveShadow = true; W.sets[k].add(rug);
    const carpet = new THREE.Mesh(new THREE.CircleGeometry(1.9 * S, 64), new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.95 })); carpet.rotation.x = -Math.PI / 2; carpet.position.copy(at(k, 0, 0.005, -0.4)); carpet.receiveShadow = true; W.sets[k].add(carpet);
    pfAt('faculty-office-desk-a6575a', k, 0, 0, -0.2, { ry: Math.PI });
    pfAt('filing-cabinet-f8a251', k, 1.55, 0, -1.2, { ry: -0.5 });
    W.formP = at(k, -0.25, pfBox('faculty-office-desk-a6575a').max.y > 1 ? 0.76 : 0.76, 0.05); W.inkPadP = at(k, 0.3, 0.76, 0.1);
    W.form = prop(L7.complaintForm()); W.form.position.copy(W.formP); W.form.rotation.y = 0.12;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14 * S, 0.02 * S, 0.1 * S), [new THREE.MeshStandardMaterial({ color: '#2a2a30' }), new THREE.MeshStandardMaterial({ color: '#2a2a30' }), new THREE.MeshStandardMaterial({ color: '#7a1a22', roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: '#2a2a30' }), new THREE.MeshStandardMaterial({ color: '#2a2a30' }), new THREE.MeshStandardMaterial({ color: '#2a2a30' })]);
    pad.position.copy(W.inkPadP).add(M(0, 0.01, 0)); pad.castShadow = true; W.sets[k].add(pad);
    W.stamp = prop(L7.rubberStamp());
    const plate = SC.nameplate('THE MOON'); plate.position.copy(at(k, 0.05, 0.76, 0.28)); W.sets[k].add(plate);
    // the moon (Sketchfab, 1.8 m), its face (Alti Wyre cartoon eyes and mouth on a spherical cap), reading glasses low on its "nose"
    const R = 0.9; W.moonP = at(k, 0, 0.76 + R * qn('moony', 1.0), -0.95);
    const mg = new THREE.Group(); W.moonG = prop(mg);
    const moonM = X.fitModel(await X.loadModel('sf774_moon'), { size: 2 * R }); moonM.position.y = -R * S; mg.add(moonM);
    moonM.traverse((o) => { if (o.isMesh) { o.material.roughness = 0.95; o.material.color = new THREE.Color(qn('moonb', 1.25), qn('moonb', 1.25) * 0.98, qn('moonb', 1.25) * 0.94); } });
    const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012 * S, 48, 32, Math.PI / 2 - 0.62, 1.24, Math.PI / 2 - 0.62, 1.24), faceMat); cap.userData.noAO = true; mg.add(cap);
    let lastFace = '';
    W.setMoonFace = (name, blink) => { const key = name + blink; if (key === lastFace) return; lastFace = key; const cv = altiCanvas(name, { blink }); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; if (faceMat.map) faceMat.map.dispose(); faceMat.map = tx; faceMat.needsUpdate = true; };
    const gl = X.fitModel(await X.loadModel('sf774_glasses2'), { size: qn('gls', 1.2), axis: 'x' }); gl.position.set(0, qn('gly', 0.0) * S, R * 0.97 * S); gl.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.material = o.material.clone(); o.material.color = new THREE.Color('#222'); o.material.metalness = 0.6; o.material.roughness = 0.3; } else if (o.isMesh) { o.material = new THREE.MeshPhysicalMaterial({ color: '#d8ecff', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }); } }); gl.rotation.set(qn('glrx', Math.PI / 2), qn('glry', 0), 0); mg.add(gl); W.glassesM = gl;
    W.trophyM = prop(L7.trophy()); W.trophyM.scale.multiplyScalar(2.2);
    spot(k, '#ffe2b8', [1.6, 3.0, 2.6], [0, 1.2, -0.6], qn('mkey', 700), { angle: 0.6 });
    point(k, '#ffcf8a', [0.8, 1.35, -0.1], qn('mlamp', 30), 3);
    spot(k, '#9fb2ff', [-2.5, 2.5, -3.5], [0, 1.4, -0.8], qn('mrim', 500), { angle: 0.5, shadow: false });
  }
  // ---- BAKERY: a high-street bakery: tiled walls, checker floor, the shop window (BAKERY on the glass), counters and cases, bread racks,
  // the hearth oven at the back, pendant lamps; the street outside
  { const k = 'bake'; setG(k);
    const fl = T7.canvasTex(1024, 1024, (c, w, h) => { const n = 16; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? '#2b2b33' : '#efe7da'; c.fillRect(x * w / n, y * h / n, w / n, h / n); } c.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 2000; i++) c.fillRect(hash(i) * w, hash(i + 1) * h, 2, 2); });
    fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(1.2, 0.9);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.35 }), 10, 7.5, 0, 0.002, 0, -Math.PI / 2);
    const tileW = T7.canvasTex(512, 1024, (c, w, h) => { c.fillStyle = '#f3ead8'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8f1ec'; c.fillRect(0, h * 0.55, w, h * 0.45); c.strokeStyle = 'rgba(120,120,110,0.45)'; c.lineWidth = 3; for (let y = h * 0.55; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = ((y / 34) % 2) * 34; x < w; x += 68) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); } } c.fillStyle = '#7a4a2a'; c.fillRect(0, h * 0.54, w, 14); });
    tileW.wrapS = THREE.RepeatWrapping; const bwm = new THREE.MeshStandardMaterial({ map: tileW, roughness: 0.6 });
    wallPlane(k, bwm, 10, 3.2, 0, 1.6, -3.75, 0); wallPlane(k, bwm, 7.5, 3.2, -5, 1.6, 0, Math.PI / 2); wallPlane(k, bwm, 7.5, 3.2, 5, 1.6, 0, -Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#efe4d0', roughness: 0.9 }), 10, 7.5, 0, 3.2, 0, Math.PI / 2);
    // the front: the shop window (6 m) between brick piers, a door; panes that shatter
    const brick = T7.canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#8a3c2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8cfc0'; for (let y = 0; y < h; y += 32) { c.fillRect(0, y, w, 4); for (let x = ((y / 32) % 2) * 32; x < w; x += 64) c.fillRect(x, y, 4, 32); } });
    brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(2, 6); const bm = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 });
    wallPlane(k, bm, 1.5, 3.2, -4.25, 1.6, 3.75, Math.PI); wallPlane(k, bm, 2.5, 3.2, 3.75, 1.6, 3.75, Math.PI); wallPlane(k, bm, 6, 0.6, -0.5, 0.3, 3.75, Math.PI); wallPlane(k, bm, 6, 0.6, -0.5, 2.9, 3.75, Math.PI);
    W.glassPanes = []; const gm = L7.glassMat();
    const letters = T7.canvasTex(1024, 256, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.fillStyle = '#e8b84a'; c.font = '900 150px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.scale(-1, 1); c.fillText('BAKERY', -w / 2, h / 2); });
    for (const x of [-2.75, -0.5, 1.75]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2 * S, 2.0 * S), gm); p.position.copy(at(k, x - (x === 1.75 ? -0.0 : 0), 1.6, 3.74)); p.castShadow = false; W.sets[k].add(p); W.glassPanes.push(p); }
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2 * S, 0.8 * S), new THREE.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false })); p.position.copy(at(k, -0.5, 2.2, 3.72)); p.rotation.y = Math.PI; W.sets[k].add(p); W.glassPanes.push(p); }
    W.glassFrameBroken = new THREE.Group(); W.sets[k].add(W.glassFrameBroken);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, sh = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([v3(0, 0, 0), v3(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0), v3(Math.cos(a + 0.25) * 0.75, Math.sin(a + 0.25) * 0.75, 0)].map((p) => p.multiplyScalar(S))), gm); sh.geometry.computeVertexNormals();
      const rr = 1.4 + 0.5 * hash(i); sh.position.copy(at(k, -0.5 + Math.cos(a) * rr * 1.5, 1.6 + Math.sin(a) * rr * 0.55, 3.74)); W.glassFrameBroken.add(sh); }
    for (const [x, w] of [[-4, 0.1], [-1.6, 0.08], [0.6, 0.08], [2.5, 0.1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, 2.2 * S, 0.12 * S), new THREE.MeshStandardMaterial({ color: '#2f4a3a', roughness: 0.5 })); m.position.copy(at(k, x + 0.25, 1.6, 3.75)); W.sets[k].add(m); }
    // outside: the street (the corner shop opposite, a pavement, the daylight)
    const street = new THREE.Mesh(new THREE.PlaneGeometry(60 * S, 40 * S), new THREE.MeshStandardMaterial({ color: '#6a6a70', roughness: 0.9 })); street.rotation.x = -Math.PI / 2; street.position.copy(at(k, 0, -0.01, 24)); W.sets[k].add(street);
    pfAt('corner-shop-5aec8c', k, -6, 0, 17, { ry: Math.PI }); pfAt('corner-shop-5aec8c', k, 5, 0, 18, { ry: Math.PI * 0.9 });
    const skyB = new THREE.Mesh(new THREE.PlaneGeometry(120 * S, 40 * S), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9cc8ee').multiplyScalar(1.1), fog: false })); skyB.position.copy(at(k, 0, 15, 40)); skyB.rotation.y = Math.PI; W.sets[k].add(skyB);
    // inside: the counter run with the cases; the bread racks on the left wall; baskets; the hearth oven at the back right; a chalk menu
    pfAt('cafe-counter-d8b226', k, 1.0, 0, -0.9, { ry: 0 }); pfAt('pastry-display-case-8bcce5', k, -0.6, 0, -0.95, { ry: 0 });
    pfAt('pie-display-case-d74cf6', k, 1.35, 1.4, -0.95); pfAt('commercial-range-a3b2d8', k, -1.6, 0, -3.25, { ry: 0 });
    W.oven = new THREE.Group(); const ov = pf('clay-bread-oven-860b06', {}); ov.scale.multiplyScalar(1.45); W.oven.add(ov); W.oven.position.copy(at(k, 2.7, 0, -2.7)); W.oven.rotation.y = -0.5; W.sets[k].add(W.oven);
    W.ovenMouth = at(k, 2.7, 0, -2.7).add(M(Math.sin(-0.5) * 1.1, 0, Math.cos(-0.5) * 1.1));
    const ovenGlow = new THREE.PointLight('#ff8a3a', 0, 4 * S, 1.6); ovenGlow.position.copy(W.ovenMouth).add(M(0, 0.6, -0.4)); scene.add(ovenGlow); W.lightsBy[k].push([ovenGlow, 60]); W.roomLights.push(ovenGlow);
    W.ovenDoor = (kk) => { ovenGlow.intensity = (W.set === 'bake' ? 60 + 200 * kk : 0); };
    const rackM = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.6 });
    const loafSrc = pf('bread-loaf-0e0ab5', {}); const loaves = [];
    for (const z of [-2.8, -1.4, 0.0, 1.4]) { for (const y of [0.45, 0.95, 1.45, 1.95]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.45 * S, 0.04 * S, 1.2 * S), rackM); sh.position.copy(at(k, -4.72, y, z)); sh.castShadow = sh.receiveShadow = true; W.sets[k].add(sh);
        for (let i = 0; i < 4; i++) { const l = loafSrc.clone(true); l.position.copy(at(k, -4.7, y + 0.02, z - 0.42 + i * 0.28)); l.rotation.y = Math.PI / 2 + (hash(i + y * 9 + z) - 0.5) * 0.4; W.sets[k].add(l); loaves.push(l); } }
      for (const y of [1.0]) { const up = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 2.1 * S, 0.05 * S), rackM); up.position.copy(at(k, -4.5, y, z - 0.6)); W.sets[k].add(up); } }
    for (const [x, z] of [[-3.2, 2.9], [-2.2, 3.0], [-1.0, 2.95], [0.6, 3.0], [1.8, 2.9]]) { pfAt('woven-storage-basket-983d80', k, x, 0.55, z); const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.7 * S, 0.55 * S, 0.5 * S), rackM); t2.position.copy(at(k, x, 0.275, z)); W.sets[k].add(t2);
      for (let i = 0; i < 3; i++) { const l = loafSrc.clone(true); l.position.copy(at(k, x + (i - 1) * 0.1, 0.78, z)); l.rotation.set(0.5, i, 0.3); W.sets[k].add(l); } }
    const menu = SC.chalk('CROISSANTS  2.50\nBAGUETTES  1.80', 2.2, 0.9, 90); menu.position.copy(at(k, -0.4, 2.35, -3.7)); W.sets[k].add(menu);
    for (const x of [-2.5, 0, 2.5]) { const g = new THREE.Group(); g.position.copy(at(k, x, 3.2, 0.2)); W.sets[k].add(g);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * S, 0.006 * S, 0.7 * S, 6), new THREE.MeshStandardMaterial({ color: '#222' })); cord.position.y = -0.35 * S; g.add(cord);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.22 * S, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f4a3a', roughness: 0.4, side: THREE.DoubleSide })); sh.position.y = -0.72 * S; g.add(sh);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07 * S, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.2) })); bulb.position.y = -0.78 * S; g.add(bulb); }
    spot(k, '#ffe2bc', [0.3, 3.1, 1.5], [0.0, 0.8, -0.2], qn('bkey', 900), { angle: 1.0, pen: 0.7 });
    point(k, '#ffd9a8', [-2.5, 2.3, 0.2], qn('bp1', 40), 6); point(k, '#ffd9a8', [2.5, 2.3, 0.2], 40, 6);
    W.bakeV = [['rosie', -3.9, -2.3, 1.2], ['kiki', -4.1, -0.7, 1.4]].map(([id, x, z, yaw]) => ({ id, p: at(k, x, 0, z), yaw }));
    W.glassB = fx(L7.burst(K.createShardGeometry(), gm, 70, { speed: [2, 6], up: 1.2, size: [0.05, 0.16], cone: 0.9, floorY: 0.01 }));
    W.breadB = fx(L7.burst(new THREE.CapsuleGeometry(0.5, 0.9, 4, 10), new THREE.MeshStandardMaterial({ color: '#c78a42', roughness: 0.55 }), 14, { speed: [1.5, 4], up: 2.5, size: [0.08, 0.12], cone: 1.0, spin: 10, floorY: 0.06 }));
    W.flourC = fx(L7.flourCloud(26));
    W.flakesB = [fx(L7.burst(L7.flakeGeo(), L7.flakeMat(), 50, { speed: [2, 5], up: 1.5, size: [0.03, 0.07], cone: 1.2, spin: 20, floorY: 0.01 })), fx(L7.burst(L7.flakeGeo(), L7.flakeMat(), 110, { speed: [2.5, 7], up: 2, size: [0.03, 0.09], cone: 1.4, spin: 24, floorY: 0.01 }))];
    W.flourCB = [fx(L7.flourCloud(20)), fx(L7.flourCloud(30))];
    W.combatCam = (t) => { const C = combatPlan(t), a = C.a, wp = smooth(C.ch1 - 0.15, C.ch1 + 0.08, t);   // a low angle that whip-pans with the charge
      const look = lp3(C.cp.clone().add(M(0, 1.2, 0)), C.lp.clone().add(M(0.4, 1.1, -0.2)), 0.5 + 0.2 * wp);
      const pk = smooth(C.h2 - 0.4, C.h2, t), pos = lp3(at(k, 3.5, 0.7, 1.15), at(k, 3.1, 0.7, 1.55), easeInOut(wp)); pos.lerp(look, 0.18 * pk); void a;
      return { pos, look, fov: qn('cbfov', 68) }; };
  }
  // ---- props: the shark (Sketchfab, baked), the frozen trout, the axe, the croissant on its legs, the longship, the book, the tray
  { const src = await L7.loadBaked(Q.get('shark') || 'sf774_shark2', { clip: 0, time: 0.4 });
    const fit = X.fitModel(src, { size: qn('sharkl', 2.4), axis: 'z' }); const sz = new THREE.Box3().setFromObject(fit).getSize(v3()); W.sharkH = sz.y / S;
    fit.traverse((o) => { if (o.isMesh) { o.material.roughness = 0.55; } });
    const tilt = new THREE.Group(); tilt.add(fit); const g = new THREE.Group(); g.add(tilt); g.userData.tilt = tilt; W.shark = prop(g);
    console.warn('shark size m', (sz.x / S).toFixed(2), (sz.y / S).toFixed(2), (sz.z / S).toFixed(2));
    // the headband (a terry sweatband round the body behind the eyes), the vest, the medal: children of the shark
    const L0 = sz.z / S, H0 = sz.y / S;
    W.sharkBand = L7.sweatband(H0 * 0.33, 0.04); W.sharkBand.position.set(0, H0 * 0.42 * S, L0 * 0.28 * S); tilt.add(W.sharkBand);
    const vt = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8312a'; c.fillRect(0, h * 0.15, w, 22); c.fillRect(0, h * 0.75, w, 22); c.fillStyle = '#1d3557'; c.font = '900 120px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', w * 0.25, h / 2); c.fillText('7', w * 0.75, h / 2); });
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(H0 * 0.37 * S, H0 * 0.39 * S, L0 * 0.2 * S, 32, 1, true), new THREE.MeshStandardMaterial({ map: vt, roughness: 0.9, side: THREE.DoubleSide })); vest.rotation.x = Math.PI / 2; vest.position.set(0, H0 * 0.42 * S, L0 * 0.08 * S); tilt.add(vest); W.sharkVest = vest;
    const md = L7.medal(); md.scale.multiplyScalar(2.6); const mg = new THREE.Group(); mg.add(md); mg.position.set(0, qn('mdy', -0.25) * S, L0 * 0.21 * S); mg.rotation.x = Math.PI / 2; tilt.add(mg);
    mg.userData.z0 = mg.position.z; W.medalG = mg; W.sharkMedal = md;
    W.receiverS = prop(pf('righthand-item-cf3cdf', {})); W.receiverS.scale.multiplyScalar(1.6); }
  { const src = await L7.loadBaked('sf774_trout', { clip: 0, time: 0.2, keep: (o) => /Object_9/.test(o.name) || !/Object_83/.test(o.name) });
    const fit = alignLong(src, 0.8); fit.traverse((o) => { if (o.isMesh) { o.material.transparent = false; o.material.alphaTest = 0.3; o.material.color = new THREE.Color('#bcd9ef'); o.material.roughness = 0.25; o.material.metalness = 0.1; } });
    const tw = new THREE.Group(); tw.add(fit); fit.position.x = 0.4 * S * qn('troutflip', 1); if (qn('troutflip', 1) < 0) fit.rotation.y = Math.PI;
    // the ice shell: the same fish, a little bigger, glassy; frost sparkle
    const ice = fit.clone(true); ice.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshPhysicalMaterial({ color: '#e6f6ff', roughness: 0.08, transparent: true, opacity: 0.35, envMapIntensity: 2, depthWrite: false }); }); ice.scale.multiplyScalar(1.06); ice.position.x = fit.position.x * 1.0; tw.add(ice);
    W.troutM = prop(tw); W.troutGrip1 = v3(0.05 * S, 0, 0); W.troutGrip2 = v3(0.14 * S, 0, 0); W.troutTip = v3(0.8 * S, 0, 0); }
  { const a = pf('double-bit-greataxe-d4f81b', {}); const g = new THREE.Group(); g.add(a); W.axe = prop(g); W.axeGrip1 = v3(0, 0.2 * S, 0); W.axeGrip2 = v3(0, 0.5 * S, 0); }
  { // the croissant: horn-to-horn across, the bulge forward; on two dough legs with knees and red sneakers
    const src = await X.loadModel('sf774_croissant'); const recol = []; src.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(1, 1, 1); o.material.roughness = 0.55; recol.push(o.material); } });
    // the scan's texture is red / purple: re-tint it by luminance to a baked-croissant ramp (deep brown seams, golden crust, cream flakes)
    for (const mt of recol) { const im = mt.map && mt.map.image; if (!im) continue; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const c2 = cv.getContext('2d'); c2.drawImage(im, 0, 0);
      const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data, ramp = [[70, 34, 14], [150, 78, 26], [214, 138, 52], [240, 190, 105], [250, 226, 170]];
      for (let i = 0; i < a.length; i += 4) { const l = Math.min(0.999, Math.pow((a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255, qn('crg', 0.8)) * 1.15), f = l * 4, k = Math.floor(f), u = f - k; for (let j = 0; j < 3; j++) a[i + j] = ramp[k][j] + (ramp[k + 1][j] - ramp[k][j]) * u; }
      c2.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = mt.map.flipY; t.wrapS = mt.map.wrapS; t.wrapT = mt.map.wrapT; t.anisotropy = 4; mt.map = t; mt.needsUpdate = true; }
    const body = alignLong(src, qn('crl', 2.75)); const bsz = body.userData.size;
    const g = new THREE.Group(), bodyP = new THREE.Group(); g.add(bodyP); bodyP.add(body); body.position.set(-qn('crl', 2.75) / 2 * S * 0, 0, 0);
    body.rotation.y = qn('cry', 0); const legH = qn('crleg', 1.15); bodyP.position.y = legH * S; g.userData.body = bodyP;
    const dough = new THREE.MeshStandardMaterial({ color: '#e2a75a', roughness: 0.6 }), shoe = new THREE.MeshStandardMaterial({ color: '#d0312a', roughness: 0.45 }), sole = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.6 });
    const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.32 * S, legH * S + 0.05 * S, 0); g.add(hip);
      const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * S, 0.45 * S, 6, 16), dough); th.position.y = -0.27 * S; th.castShadow = true; hip.add(th);
      const knee = new THREE.Group(); knee.position.y = -0.56 * S; hip.add(knee);
      const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075 * S, 0.42 * S, 6, 16), dough); sh.position.y = -0.27 * S; sh.castShadow = true; knee.add(sh);
      const foot = new THREE.Group(); foot.position.y = -0.53 * S; knee.add(foot);
      const sho = new THREE.Mesh(new THREE.SphereGeometry(0.11 * S, 20, 14), shoe); sho.scale.set(1, 0.62, 1.55); sho.position.set(0, 0.0, 0.06 * S); sho.castShadow = true; foot.add(sho);
      const so = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * S, 0.1 * S, 0.035 * S, 20), sole); so.scale.set(1, 1, 1.6); so.position.set(0, -0.055 * S, 0.06 * S); foot.add(so);
      return { hip, knee, foot }; });
    W.setLegs = (st, kneel, lunge) => { const up = clamp(st); bodyP.position.y = (0.25 + (legH - 0.25) * up - 0.75 * kneel) * S;
      legs.forEach((l, i) => { const ph = lunge > 0.05 ? Math.sin(performance.now() * 0) : 0; void ph; l.hip.position.y = bodyP.position.y + 0.05 * S;
        const fold = (1 - up) * 1.3 + kneel * (i ? 1.5 : 0.9); l.hip.rotation.x = -fold * 0.8 + (i ? 0.35 : -0.35) * lunge; l.knee.rotation.x = fold * 1.4 + 0.2 * lunge; l.foot.rotation.x = -l.hip.rotation.x - l.knee.rotation.x;
        l.hip.visible = up > 0.08; }); };
    W.croiss = prop(g);
    g.userData.hornsW = () => g.localToWorld(v3(0, bodyP.position.y + bsz.y * qn('crtop', 0.97) * S, 0.05 * S));
  }
  { const src = await X.loadModel('sf774_longship'); const fit = X.fitModel(src, { size: qn('shipl', 10), axis: 'z' }); const g = new THREE.Group(); g.add(fit); W.ship = prop(g);
    const b = new THREE.Box3().setFromObject(fit); W.shipSize = b.getSize(v3()).divideScalar(S); W.prowDeck = v3(0, qn('decky', 0.95) * S, b.max.z * qn('prowk', 0.62)); console.warn('ship m', W.shipSize.toArray().map((x) => x.toFixed(2)).join(',')); }
  W.book = prop(L7.exerciseBook()); W.book.scale.multiplyScalar(1.5);
  W.tray = prop(pf('serving-tray-a1cf27', {})); W.tray.scale.multiplyScalar(2.0);
  W.spring.visible = false;
  // ---- the Viking kit: helmets, cloaks, the beard (on the big Viking and on the lead after the pop)
  const kit = async (c, beard) => { const m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    hairOf(c).forEach((o) => { o.visible = false; });
    const hw = (m.head.max.x - m.head.min.x) / S, hh = (m.head.max.y - m.head.min.y) / S;
    const hel = X.fitModel(await X.loadModel('sf774_helmet'), { size: hw * qn('helmk', 2.1), axis: 'x' });
    const hp = v3((m.head.min.x + m.head.max.x) / 2, m.head.max.y - hh * qn('helmy', 0.42) * S, (m.head.min.z + m.head.max.z) / 2 - 0.01 * S);
    const hg = new THREE.Group(); hg.add(hel); attachAt(c, c.head, hg, hp); hg.userData.rz0 = hg.rotation.z; hg.userData.x0 = hg.position.x;
    const cl = L7.furCloak({ r0: (m.torso.max.x - m.torso.min.x) / S * 0.55, r1: (m.torso.max.x - m.torso.min.x) / S * 0.85, h: qn('cloakh', 0.95) });
    attachAt(c, c.torso, cl, v3(0, m.neckY - 0.02 * S, (m.torso.min.z + m.torso.max.z) / 2));
    const out = [hg, cl];
    if (beard) { const bd = L7.beard(); attachAt(c, c.head, bd, v3(0, m.head.min.y + hh * 0.22 * S, m.head.max.z - 0.02 * S)); out.push(bd); }
    return out; };
  W.vikKit = await kit(W.vik, true); W.vikHelm = W.vikKit[0]; W.leadKit = await kit(W.leadV, false);
  // the baker's toque
  { const c = W.baker, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); hairOf(c).forEach((o) => { o.visible = false; });
    const tq = L7.toque(); tq.scale.multiplyScalar(qn('toq', 1.55)); attachAt(c, c.head, tq, v3(0, m.neckY + qn('toqy', 0.37) * S, (m.head.min.z + m.head.max.z) / 2)); }
  // ---- extras: villagers (cameos)
  const VH = W.m.get(W.lead).h * 0.78;
  const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); return v; };
  W.gymV.forEach((e) => { e.v = mv(e.id); }); W.bakeV.forEach((e) => { e.v = mv(e.id); });
  W.hallV = [['lolly', -0.7, -12, -0.8, 3, 0.1], ['marshal', 0.9, 3, 0.8, -12, 0.55]].map(([id, x0, z0, x1, z1, ph]) => ({ v: mv(id), a: L('hall', x0, 0, z0), b: L('hall', x1, 0, z1), ph }));
  W.villagers = [...W.gymV.map((e) => e.v), ...W.bakeV.map((e) => e.v), ...W.hallV.map((e) => e.v)];
  // the vault: the run along -z, the take-off, the flight (an arc over the shark)
  W.vaultTake = T.vault + 0.06;
  W.vaultAir = (t) => t - W.vaultTake;
  W.vaultP = (t) => { const a = W.vaultAir(t); if (a <= 0) return L('gym', 0, 0, 0.35 + 9.0 * (-a)); const z = 0.35 - 3.4 * a, y = Math.max(0, 3.8 * a - 4.9 * a * a) * 1.0; return L('gym', 0, y, z); };
  // the trout trail samples (the combat): the trout's base / tip at past times, re-posed
  W.trailHist = (t) => { const out = []; for (let k = 0; k < 10; k++) { poseCombat(t - k / 60); W.troutM.updateMatrixWorld(true); out.push({ base: W.troutM.localToWorld(v3(0.1 * S, 0, 0)), tip: W.troutM.localToWorld(W.troutTip.clone()) }); } poseCombat(t); W.troutM.updateMatrixWorld(true); return out; };

  // ---- the split frame's own camera and target
  W.camB = new THREE.PerspectiveCamera(50, 1080 / 960, 0.1, 9000);
  W.rt = new THREE.WebGLRenderTarget(1080, 960, { type: THREE.HalfFloatType, samples: 4 }); W.rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  W.splitPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: W.rt.texture, depthTest: false, depthWrite: false, toneMapped: true, fog: false })); W.splitPlane.renderOrder = 999; W.splitPlane.frustumCulled = false; scene.add(W.splitPlane);
  W.splitBar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, depthWrite: false, toneMapped: false, fog: false })); W.splitBar.renderOrder = 1000; W.splitBar.frustumCulled = false; scene.add(W.splitBar);

  // ---- the finish
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0002, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.16, strength: 0.4, minEx: 0.75, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  { const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) console.warn('ep774: local tone patch did not apply'); m.needsUpdate = true; }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  window.__ep774 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, renderAt, 1.0, T);
}
function await_rbox() { return RBG; }
import { RoundedBoxGeometry as RBG } from 'three/addons/geometries/RoundedBoxGeometry.js';
