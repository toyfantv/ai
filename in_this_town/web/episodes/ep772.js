// ep772 UNH-013 "Your Crush Sits Next to You at Lunch" (103 words, ~30.7 s; crash-sandbox stories/scripts/UNH-013): the lunch hall,
// the vending machine, the wizard, the marching band at dusk, the mascot faints (you are now the mascot), the floor polisher
// through the prom, the goldfish, the crown, the wizard at lunch. Narrator Liam (eleven-v4, tools/ep772/narr.py). Director in the
// ep769 pattern: every picture cut on its narration word; props and costumes in engine/crush772.js; Sketchfab CC-BY hero models
// (web/assets/models/sf_*), Polyfork school / stadium parts (CC BY 4.0), villagers only as cameo extras.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, DUSK } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes, sitAt } from '../engine/acnh.js';
import { part } from '../engine/hedge768.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as C7 from '../engine/crush772.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep772';
const qn = (k, d) => +(Q.get(k) ?? d);
const CLAR = qn('clar', 0.12);
const QS = 0.93;
const AV = { soft: 'farm_trend_soft_boy', kawaii: 'farm_trend_kawaii_girl', coquette: 'farm_trend_coquette_girl', tech: 'farm_trend_tech_boy', street: 'farm_trend_street_boy',
  emo: 'farm_trend_emo_boy', rich: 'farm_trend_rich_boy', egirl: 'farm_trend_egirl', oldmoney: 'farm_trend_oldmoney_girl' };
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
async function repaint(c, fn, re = /t_(UpperTorso|LowerTorso|Torso|Left|Right)\w*\.jpg/, hands = false) {
  const done = new Map(); let n = 0;
  const paint = async (tex) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    if (!re.test(src) || (!hands && /Hand/.test(src)) || /Head/.test(src)) return null;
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

// ---- light: one shadow-casting directional per place (the noon sun through the hall's and corridor's high windows, the low dusk
// sun over the field, a cool stage key in the gym), a rim, a hemisphere; the gym's colour spots, the floodlights, the vending
// machine's LEDs and the ceiling strips cast no shadow
const BASE = { ...DAY, sunDisc: 0, vig: 0, bloom: 0.02, clarity: CLAR, stars: 0, moon: 0, win: 0, lamp: 0, fogNear: 600, fogFar: 4200, saturation: 1.1, contrast: 1.05 };
const HALLE = { ...BASE, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d4', hemiSky: '#fff6ea', hemiGround: '#9a8a74' }),
  sunDir: v3(-0.85, 0.5, 0.18), sunI: qn('hs', 3.6), hemiI: qn('hh', 0.95), amb: qn('ha', 0.08), envI: 0.4, bounce: 0.45, exposure: qn('hx', 1.0) };
const CORRE = { ...HALLE, sunDir: v3(-0.62, 0.66, 0.42), sunI: qn('cs', 3.2), hemiI: qn('ch', 0.6), exposure: qn('cx', 0.85) };
const FIELDE = { ...DUSK, sunDisc: 0, vig: 0, bloom: 0.03, clarity: CLAR, stars: 0, moon: 0, win: 0, lamp: 0, fogNear: 600, fogFar: 4000,
  ...P({ top: '#3a3f7a', horizon: '#ffa070', haze: '#b98a90', sunColor: '#ffa868', hemiSky: '#8b86c0', hemiGround: '#31402a' }),
  sunDir: v3(-0.3, 0.2, -0.93), sunI: qn('fs', 2.2), hemiI: qn('fh', 0.8), amb: 0.08, envI: 0.35, bounce: 0.25, exposure: qn('fx', 1.5), saturation: 1.12, contrast: 1.05 };
const GYME = { ...BASE, ...P({ hemiSky: '#6a5ab0', hemiGround: '#3a2030', sunColor: '#dcd0ff' }), sunDir: v3(0.3, 0.88, 0.36), sunI: qn('gs', 1.3), hemiI: qn('gh', 0.45), amb: 0.04, envI: 0.25, bounce: 0.2, exposure: qn('gx', 1.0), saturation: 1.15 };
const TEALE = { ...BASE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74', sunColor: '#fff0d8' }), hemiI: 0.6, amb: 0.1, sunI: 2.4, sunDir: v3(0.55, 0.85, 0.75), envI: 0.4, bounce: 0.4, exposure: 1.0, saturation: 1.08 };
const ENVS = { hall: HALLE, corr: CORRE, field: FIELDE, gym: GYME, teal: TEALE };
const KEYS = { hall: qn('kh', 0.17), corr: qn('kc', 0.17), field: qn('kf', 0.17), gym: qn('kg', 0.13), teal: 0.2 };
const RIM = { hall: ['#d8e8ff', 1.1], corr: ['#d8e8ff', 1.0], field: ['#ffb27a', 1.4], gym: ['#c9a8ff', 1.4], teal: ['#d8e8ff', 1.2] };
const ORG = { hall: [0, 0], corr: [300, 0], teal: [600, 0], gym: [900, 0], field: [0, 700] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const D2R = THREE.MathUtils.degToRad;
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);   // characters face +z at yaw 0
const fwdOf = (c) => v3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y));
const upOf = (c) => v3(0, 1, 0).applyQuaternion(c.head.getWorldQuaternion(new THREE.Quaternion()));
const mouthW = (c) => headCentre(c).addScaledVector(fwdOf(c), 0.15 * S * c.root.scale.x).add(v3(0, -0.06 * S * c.root.scale.x, 0));

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; });
  Object.assign(T, { lunch: inLine(0, 'lunch'), most: inLine(0, 'most'), hello: inLine(0, 'hello'), mistake: inLine(1, 'mistake'),
    vending: inLine(2, 'vending'), until: inLine(2, 'until'), wizard2: inLine(2, 'wizard'), buys: inLine(2, 'buys'),
    marching: inLine(3, 'marching'), and3: inLine(3, 'and'), conduct: inLine(3, 'conduct'), corn: inLine(3, 'corn'),
    faints: inLine(4, 'faints'), you4: inLine(4, 'you'), now4: inLine(4, 'now'),
    task: inLine(5, 'task'), floor: inLine(5, 'floor'), through: inLine(5, 'through'), prom5: inLine(5, 'prom'), holding: inLine(5, 'holding'), goldfish: inLine(5, 'goldfish'),
    hand: inLine(6, 'hand'), crown: inLine(6, 'crown'), king: inLine(7, 'king'), and7b: inLine(7, 'and', 2), lunch7: inLine(7, 'lunch'), wizard7: inLine(7, 'wizard') });
  // sound and picture events
  T.coin = T.buys - 0.05; T.vend = T.buys + 0.18; T.drop = T.buys + 0.62;
  T.fallStart = T.faints + 0.08; T.thud = T.faints + 0.55; T.pop = T.you4 - 0.05;
  T.doorsOpen = T.through + 0.12; T.stop = T.holding + 0.3; T.confetti = T.holding + 0.1;
  T.crownOn = T.l7 + 0.25;
}

// ---- shots: name, start, set, camera(u, t), pose(t, u)
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const ha = C('hall'), co = C('corr'), tl = C('teal'), gy = C('gym');
  const fd = (x, y, z) => W.PC.clone().add(M(x, y, z));
  const q = (name) => { const v = Q.get('c_' + name); return v ? v.split(',').map(Number) : null; };   // c_<shot>=x,y,z,lx,ly,lz,fov: a test camera
  const cam = (name, set, f) => (u, t) => { const o = q(name); if (o) { const P0 = set === 'field' ? fd : C(set); return { pos: P0(o[0], o[1], o[2]), look: P0(o[3], o[4], o[5]), fov: o[6] || 50 }; } return f(u, t); };
  add('lunch', () => 0, 'hall', cam('lunch', 'hall', (u) => ({ pos: ha(0.3 - 0.06 * u, 1.45, 2.3 - 0.15 * u), look: ha(0.2, 0.85, -1.6), fov: 56 })), poseLunch);
  add('hello', () => T.most - 0.06, 'hall', cam('hello', 'hall', (u) => ({ pos: ha(-0.1 + 0.05 * u, 1.35, 1.95 - 0.12 * u), look: ha(0.05, 0.92, -1.6), fov: 52 })), poseLunch);
  add('mistake', () => T.l1 - 0.04, 'teal', cam('mistake', 'teal', (u) => ({ pos: tl(0, 1.25, 3.3 - 0.2 * u), look: tl(0, 1.05, 0), fov: 46 })), poseMistake);
  add('vending', () => T.l2 - 0.04, 'corr', cam('vending', 'corr', (u) => { const s = W.slotW(), k = easeInOut(u); return { pos: s.clone().add(M(-lerp(2.6, 0.5, k), lerp(0.05, -0.02, k), lerp(0.6, 0.08, k))), look: s.clone().add(M(0, lerp(-0.25, 0, k), lerp(0.2, 0, k))), fov: 50 }; }), poseVend);
  add('wizard', () => T.until - 0.04, 'corr', cam('wizard', 'corr', (u) => ({ pos: co(0.15 + 0.05 * u, 1.35, -2.4 + 0.15 * u), look: co(0.85, 1.0, 0.25), fov: 54 })), poseVend);
  add('point', () => T.l3 - 0.04, 'field', cam('point', 'field', (u) => ({ pos: fd(qn('px', -5.5) + 0.1 * u, 1.7, qn('pz', 10.4) - 0.2 * u), look: fd(qn('plx', -2.0), 1.05, qn('plz', 3.8)), fov: qn('pfov', 58) })), poseField);
  add('conduct', () => T.and3 - 0.04, 'field', cam('conduct', 'field', (u) => ({ pos: fd(-3.1 + 0.15 * u, 1.7, -0.7 + 0.15 * u), look: fd(-0.1, 1.4, 1.5), fov: 54 })), poseField);
  add('faint', () => T.l4 - 0.04, 'field', cam('faint', 'field', (u) => ({ pos: fd(qn('fx', 6.6) - 0.15 * u, 1.4, qn('fz', -4.0)), look: fd(2.9, 0.6, -0.2), fov: 60 })), poseField);
  add('pop', () => T.you4 - 0.05, 'field', cam('pop', 'field', (u) => ({ pos: fd(1.9 - 0.1 * u, 1.3, 5.6 - 0.2 * u), look: fd(0.95, 1.0, 2.3), fov: 56 })), poseField);
  add('polish', () => T.l5 - 0.04, 'corr', cam('polish', 'corr', (u, t) => { const p = W.polP(t); const q = p.clone().add(M(qn('ppx', 0.7), qn('ppy', 1.3), qn('ppz', 2.6) - 0.3 * u)); q.x = Math.min(q.x, co(1.7, 0, 0).x); return { pos: q, look: p.clone().add(M(0.1, 0.8, 0)), fov: 56 }; }), posePolish);
  add('doors', () => T.through - 0.04, 'gym', cam('doors', 'gym', (u) => ({ pos: gy(1.3, 1.55, 2.4 - 0.2 * u), look: gy(0.0, 1.95, 12), fov: 60 })), poseGym);
  add('spin', () => T.holding - 0.06, 'gym', cam('spin', 'gym', (u) => ({ pos: gy(1.6, 1.35, 1.1 + 0.1 * u), look: gy(0.1, 1.0, 4.0), fov: 56 })), poseGym);
  add('crown', () => T.l6 - 0.04, 'gym', cam('crown', 'gym', (u) => ({ pos: gy(-0.75 + 0.05 * u, 1.35, 1.25 + 0.12 * u), look: gy(-0.42, 1.12, 3.85), fov: 58 })), poseGym);
  add('king', () => T.l7 - 0.04, 'gym', cam('king', 'gym', (u) => ({ pos: gy(-0.3 + 0.04 * u, 1.75, 1.45 + 0.15 * u), look: gy(-0.3, 1.3, 3.95), fov: 56 })), poseGym);
  add('end', () => T.and7b - 0.04, 'hall', cam('end', 'hall', (u) => ({ pos: ha(0.05 + 0.05 * u, 1.36, 1.35 - 0.15 * u), look: ha(0.0, 0.9, -1.6), fov: 48 })), poseEnd);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- pose helpers
function sitK(c, p, yaw, seatY, k = 1) {   // k: 0 standing at p .. 1 seated on seatY
  stand(c, p, yaw); if (k <= 0) return; const m = W.m.get(c), sc = c.root.scale.x;
  c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2 * k; }); c.knee.forEach((kk) => { kk.rotation.x = Math.PI / 2 * k; });
  c.root.position.y = lerp(p.y, seatY + (m.legT - m.hip + 0.44 * qn('sitf', 1)) * sc, k); c.root.updateMatrixWorld(true);
}
function placeOnHead(o, c, up = 0, fwd = 0) { c.root.updateMatrixWorld(true); const m = W.m.get(c), q = c.head.getWorldQuaternion(new THREE.Quaternion());
  o.position.copy(c.neck.localToWorld(v3(0, (m.head.max.y - m.neckY) / QS, 0))).add(v3(0, up * S * c.root.scale.x, fwd * S * c.root.scale.x).applyQuaternion(q)); o.quaternion.copy(q); o.visible = true; }
function holdAt(o, c, side, off = v3(), rot = null) { const h = handOf(c, side), q = c.elbow[side].getWorldQuaternion(new THREE.Quaternion()); o.position.copy(h).add(off.clone().multiplyScalar(S).applyQuaternion(q)); o.quaternion.copy(q); if (rot) o.quaternion.multiply(rot); o.visible = true; }
function setVis(list, v) { list.forEach((o) => { o.visible = v; }); }
function birdOn(c, head) { placeOnHead(head, c, -qn('bdy', 0.42), 0); head.position.add(v3(0, 0, 0)); c.head.visible = false; }
function birdUnder(c, head, side, t) {   // the head tucked under one arm, face out, the arm round it
  const sd = side === W.leftSide ? 1 : -1; head.visible = true; head.position.copy(L2W(c, sd * 0.4, 0.62, 0.05)); head.rotation.set(0.1, c.root.rotation.y + sd * 1.25, sd * 0.25);
  reach(c, side, L2W(c, sd * 0.36, 1.0, 0.24), v3(sd * 0.9, -0.5, 0.2), 1); c.elbow[side].rotation.x -= 0.15;
}
function crouchRide(c, k = 1) { c.legs.forEach((l) => { l.rotation.x = -0.55 * k; }); c.knee.forEach((kk) => { kk.rotation.x = 1.0 * k; }); c.torso.rotation.x = 0.28 * k; c.root.position.y -= qn('crd', 0.12) * S * k * c.root.scale.x; }

// ---------------------------------------------------------------- the poses, one per picture
// 1-2 the lunch hall: the crush puts her tray down by the lead (chewing pizza), sits; he stops chewing; a small wave, "hello"
function poseLunch(t, u) {
  const c = W.lead, cr = W.crush;
  sitK(c, W.seatL, 0, W.seatY);
  const chew = t < T.lunch + 0.05, bite = chew ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
  W.trayL.visible = true; W.trayL.position.copy(W.trayLP);
  W.slice.visible = true;
  const mw = mouthW(c), fw = fwdOf(c);
  if (W.shName === 'lunch') {
    const hp = mw.clone().addScaledVector(fw, (0.1 + 0.08 * bite) * S).add(v3(0.03 * S, -(0.04 + 0.08 * bite) * S, 0));
    if (t > T.lunch) hp.add(v3(0, -0.02 * S, 0.02 * S));
    reach(c, W.leftSide, hp, v3(0.6, -1, -0.2), 1); holdAt(W.slice, c, W.leftSide, v3(0, -0.02, 0.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, 0)));
    reach(c, W.rightSide, W.trayLP.clone().add(M(-0.1, 0.03, 0.08)), v3(-0.3, -1, 0.2), 1);
    face(c, t < T.lunch ? (Math.sin(t * 9) > 0 ? 'happy' : 'neutral') : 'surprised', t, 0.2, { noBlink: t > T.lunch });
    c.neck.rotation.y = t < T.lunch ? -0.1 : 0.45 * smooth(T.lunch, T.lunch + 0.25, t);
    // the crush: lowers her tray onto the table beside him, then sits
    const kd = smooth(0.05, 0.75, t), ks = smooth(1.05, 1.6, t);
    const p = W.crushStand.clone().lerp(W.seatC, ks); sitK(cr, p, 0, W.seatY, ks);
    const tp = W.trayCP.clone().add(M(0.18 * (1 - kd), 0.22 * (1 - kd), 0.25 * (1 - kd)));
    W.trayC.visible = true; W.trayC.position.copy(tp);
    for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(cr, s, tp.clone().add(M(sd * 0.21, 0.025, 0.02)), v3(sd * 0.4, -1, 0.1), 1 - ks * 0.4); }
    face(cr, 'happy', t, 0.6); cr.neck.rotation.y = -0.35;
  } else {
    W.slice.position.copy(W.trayLP).add(M(-0.1, 0.03, 0.02)); W.slice.rotation.set(-Math.PI / 2, 0, 0.4);
    reach(c, W.leftSide, W.trayLP.clone().add(M(0.12, 0.05, 0.1)), v3(0.4, -1, 0.2), 1);
    const wv = smooth(T.most + 0.3, T.most + 0.65, t);
    reach(c, W.rightSide, L2W(c, -0.34, 1.3 + 0.08 * wv, 0.06), v3(-0.9, -0.5, -0.1), wv);
    c.elbow[W.rightSide].rotation.z = wv * 0.35 * Math.sin(t * 13);
    face(c, t < T.hello - 0.1 ? 'nervous' : 'cute', t, 0.3); c.neck.rotation.y = 0.42;
    sitK(cr, W.seatC, 0, W.seatY); W.trayC.visible = true; W.trayC.position.copy(W.trayCP);
    for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(cr, s, W.trayCP.clone().add(M(sd * 0.21, 0.025, 0.02)), v3(sd * 0.4, -1, 0.1), 0.85); }
    face(cr, t < T.hello ? 'neutral' : 'happy', t, 0.6); cr.neck.rotation.y = -0.4;
  }
  hallExtras(t);
}
function hallExtras(t) {
  W.hallV.forEach(([v, p, yaw, clip], i) => { vPlace(v, p, yaw); v.body(clip, t + i * 0.7); v.face({ eyes: blinkEyes(t, i + 2) }); });
  W.hallTrays.forEach((o) => { o.visible = true; });
}
// 3 the flat "mistake" backdrop: the lead frozen mid-wave
function poseMistake(t, u) {
  const c = W.lead; stand(c, L('teal', 0, 0, 0), 0.15);
  reach(c, W.rightSide, L2W(c, -0.26, 1.2, 0.18), v3(-0.6, -0.8, 0.3), 1);
  face(c, 'nervous', t, 0.5, { noBlink: true }); c.neck.rotation.z = 0.08;
}
// 4-5 the vending machine: the lead folded in slot B4 between crisps; the wizard feeds a coin, the coil turns, the lead drops
function poseVend(t, u) {
  const v = W.vend.userData, c = W.leadT;
  // the coil in B4 turns after the coin
  const turn = smooth(T.vend, T.vend + 0.4, t); v.slots.B4.coil.rotation.z = -turn * Math.PI * 2;
  const slide = smooth(T.vend, T.drop, t), fall = clamp((t - T.drop) / 0.32);
  const sl = v.slots.B4.p.clone().add(v3(0, 0, slide * 0.09));
  const local = fall <= 0 ? sl : sl.clone().lerp(W.binLocal, 1).setY(lerp(sl.y, W.binLocal.y, fall * fall)).setZ(lerp(sl.z, W.binLocal.z, fall));
  const pw = W.vend.localToWorld(local.clone().multiplyScalar(S));
  stand(c, pw, W.vendYaw); c.root.scale.setScalar(W.TINY);
  c.legs.forEach((l) => { l.rotation.x = -2.05; }); c.knee.forEach((k) => { k.rotation.x = 2.3; });
  const m = W.m.get(c); c.root.position.y = pw.y + (m.legT - m.hip + 0.1) * W.TINY; c.root.updateMatrixWorld(true);
  if (fall > 0 && fall < 1) { c.root.rotation.x = fall * 1.6; }
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(c, s, L2W(c, sd * 0.1, 0.62, 0.34), v3(sd * 0.6, -0.4, 0.4), 1); }
  face(c, t < T.wizard2 ? 'smug' : t < T.drop ? 'happy' : 'surprised', t, 0.45);
  if (W.shName === 'wizard') {
    const z = W.wiz; stand(z, W.wizStand, W.vendYaw + Math.PI);
    W.dressWiz(); W.staff.visible = true;
    const cs = W.vend.localToWorld(W.coinLocal.clone().multiplyScalar(S));
    const kr = smooth(T.wizard2 - 0.3, T.coin, t) * (1 - smooth(T.coin + 0.15, T.coin + 0.45, t));
    reach(z, W.rightSide, cs.clone().add(M(-0.03, -0.02, 0)), v3(-0.4, -1, 0.2), kr);
    W.coin.visible = t < T.coin + 0.06; holdAt(W.coin, z, W.rightSide, v3(0, -0.03, 0.03));
    reach(z, W.leftSide, L2W(z, 0.3, 0.9, 0.22), v3(0.5, -1, 0), 1);
    holdAt(W.staff, z, W.leftSide, v3(0, 0, 0)); W.staff.quaternion.setFromEuler(new THREE.Euler(0, 0, 0)); W.staff.position.y = W.wizStand.y + 0.02 * S;
    { const h = handOf(z, W.leftSide); W.staff.position.x = h.x; W.staff.position.z = h.z; W.staff.position.y = h.y - 0.95 * S; }
    face(z, t < T.vend ? 'focused' : 'smug', t, 0.7); z.neck.rotation.x = 0.1;
  }
}
// 6-9 the football field at dusk: the wizard points out the band; the lead conducts with a corn dog; the mascot sways and faints;
// POP: the lead in the mascot suit, the head under one arm, the band salutes
function bandPose(t, salute) {
  W.band.forEach((b, i) => { const { c, kind, p } = b; stand(c, p, b.yaw || 0); W.shakos[i].visible = true; placeOnHead(W.shakos[i], c, -0.05, 0);
    const beat = Math.sin((t + i * 0.13) * Math.PI * 2 * 2.07);
    if (!salute) { c.hips.position.y = c.hipY + 0.02 * Math.abs(beat); c.legs[i % 2].rotation.x = -0.18 * Math.max(0, beat); c.knee[i % 2].rotation.x = 0.3 * Math.max(0, beat); }
    const ins = b.ins; ins.visible = true;
    if (kind === 'trumpet') { const mw = mouthW(c); ins.position.copy(mw).addScaledVector(fwdOf(c), 0.25 * S).add(v3(0, (salute ? -0.5 : 0.02 * beat) * S, 0)); ins.rotation.set(salute ? 1.2 : -0.12, c.root.rotation.y - Math.PI / 2, 0);
      if (salute) { ins.position.add(fwdOf(c).multiplyScalar(-0.1 * S)); reach(c, W.leftSide, L2W(c, 0.24, 0.8, 0.12), v3(0.5, -1, 0), 1); holdAt(ins, c, W.leftSide, v3(0, -0.02, 0.0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 1.4))); }
      else { reach(c, W.leftSide, ins.position.clone().addScaledVector(fwdOf(c), -0.03 * S).add(v3(0, -0.04 * S, 0)), v3(0.5, -1, 0), 1); reach(c, W.rightSide, ins.position.clone().addScaledVector(fwdOf(c), -0.12 * S).add(v3(0, 0.02 * S, 0)), v3(-0.5, -1, 0), 1); } }
    else if (kind === 'tuba' || kind === 'sousa') { ins.position.copy(L2W(c, 0.02, kind === 'tuba' ? 0.42 : 0.55, 0.24)); ins.rotation.set(0, c.root.rotation.y + (kind === 'tuba' ? Math.PI : -0.4), 0);
      reach(c, W.leftSide, L2W(c, 0.14, 0.95, 0.3), v3(0.5, -1, 0), 1); if (!salute) reach(c, W.rightSide, L2W(c, -0.1, 0.98 + 0.02 * beat, 0.32), v3(-0.5, -1, 0), 1); }
    else { ins.position.copy(L2W(c, 0, 0, 0.42)); ins.rotation.set(0, c.root.rotation.y + (kind === 'bass' ? Math.PI / 2 : 0), 0);
      if (!salute) for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1, hit = Math.max(0, Math.sin((t + i * 0.1) * Math.PI * 2 * 2.07 + s * Math.PI)); reach(c, s, L2W(c, sd * 0.12, (kind === 'bass' ? 0.85 : 0.86) + 0.12 * hit, kind === 'bass' ? 0.3 : 0.36), v3(sd * 0.5, -1, 0), 1); } }
    if (salute) reach(c, W.rightSide, L2W(c, -0.1, 1.4, 0.16), v3(-1, 0.1, 0.4), smooth(T.pop + 0.15, T.pop + 0.45, t));
    face(c, 'neutral', t, i * 0.37);
  });
}
function poseField(t, u) {
  const sh = W.shName, salute = sh === 'pop';
  bandPose(t, salute);
  W.podium.visible = true;
  // the lead: on the podium conducting (point, conduct, faint), the mascot after the pop
  if (sh !== 'pop') {
    const c = W.lead; stand(c, W.podTop, Math.PI);
    if (sh === 'point') { c.root.visible = false; }
    else { const bt = (t - T.and3) * Math.PI * 2 * 1.03, kc = smooth(T.conduct - 0.2, T.conduct + 0.1, t);
      const tip = L2W(c, -0.22 + 0.16 * Math.sin(bt), 1.25 + 0.2 * Math.abs(Math.cos(bt)), 0.38);
      reach(c, W.rightSide, tip, v3(-0.6, -1, 0.2), Math.max(kc, sh === 'faint' ? 1 : 0)); holdAt(W.cdog, c, W.rightSide, v3(0, -0.02, 0.0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0 - 0.3 * Math.sin(bt), 0, 0)));
      reach(c, W.leftSide, L2W(c, 0.3, 1.25 + 0.06 * Math.sin(bt * 0.5), 0.3), v3(0.6, -1, 0), kc);
      face(c, t < T.corn ? 'focused' : 'grin', t, 0.4); c.neck.rotation.x = -0.05; }
  }
  // the wizard pointing his staff across the field
  if (sh === 'point') { const z = W.wiz; stand(z, W.wizField, yawTo(W.wizField, W.PC)); W.dressWiz(); const kp = smooth(T.l3 + 0.15, T.l3 + 0.45, t);
    const aim = W.PC.clone().add(M(0, 1.4, 0)), sp = headCentre(z).add(M(0, -0.1, 0)), dir = aim.clone().sub(sp).normalize();
    reach(z, W.rightSide, sp.clone().addScaledVector(dir, 0.5 * S).add(M(0, -0.05, 0)).addScaledVector(v3(-dir.z, 0, dir.x), -0.18 * S), v3(-0.5, -1, 0), kp);
    const h = handOf(z, W.rightSide); W.staff.visible = true; W.staff.position.copy(h); W.staff.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(0, 1, 0).lerp(dir, kp).normalize()); W.staff.position.addScaledVector(v3(0, 1, 0).lerp(dir, kp).normalize(), -0.45 * S);
    reach(z, W.leftSide, L2W(z, 0.3, 0.9, 0.1), v3(0.5, -1, 0), 1);
    face(z, t < T.marching ? 'smug' : 'grin', t, 0.7); }
  // the mascot: cheers beside the band, sways, faints flat on the turf; after the pop, lies there in his own clothes, dizzy
  const ms = W.masc; setVis(W.suitM, sh !== 'pop'); W.headM.visible = false;
  if (sh === 'pop') { stand(ms, W.mascLie, W.mascYaw); ms.root.rotation.x = -Math.PI / 2; ms.root.position.y += W.m.get(ms).legT * 0.6 + qn('lieUp', 0.2) * S; face(ms, 'dizzy', t, 0.3); ms.head.visible = true;
    for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(ms, s, L2W(ms, sd * 0.55, 1.1, 0.0), v3(sd, 0, 0), 1); } }
  else {
    stand(ms, W.mascP, W.mascYaw); birdOn(ms, W.headM);
    const sway = Math.sin(t * 5.5) * 0.12 * (t > T.l4 ? 1.6 : 1), kf = clamp((t - T.fallStart) / (T.thud - T.fallStart));
    if (kf <= 0) { ms.root.rotation.z = sway; ms.torso.rotation.z = -sway * 0.5;
      for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(ms, s, L2W(ms, sd * 0.5, 1.45 + 0.1 * Math.sin(t * 7 + s * 3), 0.1), v3(sd, -0.5, 0), sh === 'faint' ? 1 - smooth(T.l4 + 0.2, T.faints, t) * 0.7 : 1); } }
    else { const e = kf * kf, bounce = kf >= 1 ? Math.max(0, Math.sin((t - T.thud) * 18) * Math.exp(-(t - T.thud) * 9)) * 0.05 : 0;
      ms.root.rotation.x = -Math.PI / 2 * e + bounce; ms.root.rotation.z = sway * (1 - e);
      ms.root.position.y += Math.sin(e * Math.PI / 2) * (W.m.get(ms).legT * 0.6 + qn('lieUp', 0.2) * S);
      for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(ms, s, L2W(ms, sd * 0.6, 1.1, -0.1), v3(sd, 0, 0), e); } }
    birdOn(ms, W.headM);
  }
  if (sh === 'pop') {   // the lead, now the mascot: head under his arm, a little bow to the band
    const c = W.leadM; stand(c, W.popStand, yawTo(W.popStand, W.cam0()));
    setVis(W.suitL, true); c.head.visible = true; birdUnder(c, W.headL, W.leftSide, t);
    const wv = smooth(T.now4, T.now4 + 0.3, t); reach(c, W.rightSide, L2W(c, -0.3, 1.25 + 0.35 * wv, 0.25), v3(-0.6, -0.8, 0.2), wv); c.elbow[W.rightSide].rotation.z = wv * 0.3 * Math.sin(t * 12);
    face(c, t < T.now4 ? 'shocked' : 'grin', t, 0.4, { noBlink: t < T.now4 });
  }
}
// 10 the corridor: the mascot rides the floor polisher toward us like a scooter, the goldfish bowl held out; a wet mirror stripe
function riderOn(pol, c, t, bowlHigh = 0) {
  pol.updateMatrixWorld(true); const dk = pol.localToWorld(v3(-0.66 * S, pol.userData.deckY * S, 0)), yaw = pol.rotation.y + Math.PI / 2;
  stand(c, dk, yaw); crouchRide(c, 1 - bowlHigh * 0.7);
  setVis(W.suitL, true); birdOn(c, W.headL);
  const bar = pol.userData.bar.getWorldPosition(v3()), side = v3(Math.cos(yaw), 0, -Math.sin(yaw));
  reach(c, W.rightSide, bar.clone().addScaledVector(side, -0.24 * S), v3(-0.4, -1, 0.3), 1);
  if (bowlHigh > 0) reach(c, W.leftSide, L2W(c, 0.25, lerp(1.0, 1.75, bowlHigh), lerp(0.45, 0.15, bowlHigh)), v3(0.6, -0.2, 0.2), 1);
  else reach(c, W.leftSide, L2W(c, 0.55, 0.98, 0.32), v3(0.6, -1, 0), 1);
  holdAt(W.bowl, c, W.leftSide, v3(0, -0.02, 0.07)); W.bowl.quaternion.identity(); W.bowl.position.y -= 0.05 * S;
  placeFish(t);
}
function placeFish(t) { const b = W.bowl; b.updateMatrixWorld(true); const a = t * 3.2, cen = b.localToWorld(v3(0, W.bowlH * 0.48 * S, 0));
  W.fish.visible = true; W.fish.position.copy(cen).add(v3(Math.cos(a) * W.bowlR * 0.45 * S, Math.sin(t * 2.1) * 0.012 * S, Math.sin(a) * W.bowlR * 0.45 * S)); W.fish.rotation.set(0, -a + Math.PI, 0.1 * Math.sin(t * 9)); W.water.visible = true; W.water.position.copy(cen).add(v3(0, -0.015 * S, 0)); }
function posePolish(t, u) {
  const pol = W.pol; pol.visible = true; const p = W.polP(t); pol.position.copy(p); pol.rotation.y = -Math.PI / 2 + 0.05 * Math.sin(t * 3);
  pol.userData.pad.rotation.y = t * 40;
  riderOn(pol, W.leadM, t, 0); face(W.leadM, 'grin', t);
  W.stripe.visible = true; W.stripe.userData.set(W.polStart.clone(), p.clone().add(M(0, 0, -0.25)));
  W.lockerKids(t);
}
// 11-14 the gym dressed for prom: the doors burst open, the polisher spins to a stop mid-floor, the goldfish laps its bowl, confetti;
// the crush in her prom dress holds out a crown; the crown on the mascot head, a spotlight, glitter, the goldfish held high
function poseGym(t, u) {
  const sh = W.shName, pol = W.pol; pol.visible = true;
  const k = clamp((t - T.through) / (T.stop - T.through)), z = lerp(14.0, W.stopZ, 1 - Math.pow(1 - k, 2.2));
  const p = L('gym', 0, 0, z); pol.position.copy(p);
  const spin = smooth(T.holding - 0.3, T.holding + 0.45, t);
  pol.rotation.y = Math.PI / 2 + spin * Math.PI * 4 + (1 - k) * 0.05 * Math.sin(t * 3);
  pol.userData.pad.rotation.y = t * 40 * (1 - spin * 0.9);
  const hi = sh === 'king' ? smooth(T.l7 + 0.3, T.l7 + 0.8, t) : 0;
  riderOn(pol, W.leadM, t, hi);
  face(W.leadM, 'grin', t);
  W.stripe.visible = true; W.stripe.userData.set(L('gym', 0, 0, 14), p.clone().add(M(0, 0, 0.25)));
  const dOpen = smooth(T.doorsOpen, T.doorsOpen + 0.18, t); W.doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * dOpen * 1.65; });
  // the dancers: dance, and spin out of the way as the polisher passes
  W.dancers.forEach((d, i) => { const dz = z - d.p.z, pass = smooth(1.8, 0.4, dz) * (z > d.p.z - 0.5 ? 1 : 1), off = d.p.clone().add(M(d.dodge * pass, 0, 0));
    if (d.v) { vPlace(d.v, off, d.yaw + pass * Math.PI * 2 * Math.sign(d.dodge)); d.v.body(d.clip, t + i * 0.4); d.v.face({ eyes: blinkEyes(t, i + 5) }); }
    else { stand(d.c, off, d.yaw + pass * Math.PI * 2 * Math.sign(d.dodge)); const b = Math.sin((t + i) * 6.5); d.c.hips.position.y = d.c.hipY + 0.04 * Math.abs(b);
      for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(d.c, s, L2W(d.c, sd * 0.35, 1.2 + 0.25 * Math.sin(t * 6 + s * 2 + i), 0.25), v3(sd, -0.5, 0), 0.8); } face(d.c, 'happy', t, i); } });
  // the crush in her prom dress, the crown
  const cr = W.crushG; stand(cr, W.crushGym, yawTo(W.crushGym, L('gym', qn('cfx', 0.2), 0, qn('cfz', 2.4)))); W.gownG.forEach((o) => { o.visible = true; });
  W.crownM.visible = true;
  if (sh === 'king' && t > T.crownOn) {
    const kc = smooth(T.crownOn - 0.35, T.crownOn, t); W.headL.updateMatrixWorld(true);
    const top = W.headL.localToWorld(v3(0, W.birdR * 1.86 * S, -0.02 * S)); W.crownM.position.copy(top); W.crownM.quaternion.copy(W.headL.getWorldQuaternion(new THREE.Quaternion()));
    void kc; for (const s of [0, 1]) reach(cr, s, L2W(cr, 0, 0.9, 0.2).add(M((s === W.leftSide ? 1 : -1) * 0.18, 0, 0)), v3(0, -1, 0.3), 1);
    face(cr, 'happy', t, 0.2);
  } else {
    const ho = sh === 'crown' ? smooth(T.hand - 0.2, T.hand + 0.2, t) : sh === 'king' ? 1 : 0;
    const cp = L2W(cr, 0, lerp(0.9, 1.0, ho), lerp(0.25, 0.5, ho));
    if (sh === 'king') { W.headL.updateMatrixWorld(true); const top = W.headL.localToWorld(v3(0, W.birdR * 1.86 * S, 0)); cp.lerp(top.add(M(0, 0.25 * (1 - smooth(T.l7, T.crownOn, t)), 0)), smooth(T.l7 - 0.04, T.crownOn, t)); }
    W.crownM.position.copy(cp); W.crownM.rotation.set(0.15, cr.root.rotation.y, 0);
    for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(cr, s, cp.clone().add(M(0, 0.04, 0)).addScaledVector(v3(Math.cos(cr.root.rotation.y), 0, -Math.sin(cr.root.rotation.y)), sd * 0.15 * S), v3(sd * 0.5, -1, 0.1), 1); }
    face(cr, sh === 'crown' ? 'cute' : 'happy', t, 0.2);
  }
  W.gymLife(t);
}
// 15 the lunch hall again: the crush with her tray, next to the wizard; he eats the corn dog and offers her a chip
function poseEnd(t, u) {
  const z = W.wiz, cr = W.crush;
  sitK(z, W.seatL, 0.12, W.seatY); W.dressWiz(); clipBelow(W.robeOnly, W.seatY + 0.05 * S);
  W.trayL.visible = true; W.trayL.position.copy(W.trayLP);
  const bite = 0.5 + 0.5 * Math.sin((t - T.and7b) * 7), mw = mouthW(z);
  reach(z, W.rightSide, mw.clone().addScaledVector(fwdOf(z), (0.16 + 0.06 * bite) * S).add(M(-0.02, -0.08, 0)), v3(-0.5, -1, -0.2), 1);
  holdAt(W.cdog, z, W.rightSide, v3(0, -0.02, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.35, 0.3, 0)));
  const off = smooth(T.wizard7 - 0.6, T.wizard7 - 0.25, t);
  reach(z, W.leftSide, L2W(z, lerp(0.22, 0.55, off), lerp(0.75, 0.82, off), lerp(0.3, 0.42, off)), v3(0.4, -1, 0.1), 1);
  W.chip.visible = true; holdAt(W.chip, z, W.leftSide, v3(0, -0.01, 0.04));
  face(z, Math.sin((t - T.and7b) * 7) > 0 ? 'happy' : 'smug', t, 0.5); z.neck.rotation.y = 0.15 + 0.25 * off;
  W.hatW.visible = true;
  sitK(cr, W.seatC, -0.05, W.seatY); W.trayC.visible = true; W.trayC.position.copy(W.trayCP);
  for (const s of [0, 1]) { const sd = s === W.leftSide ? 1 : -1; reach(cr, s, W.trayCP.clone().add(M(sd * 0.21, 0.025, 0.02)), v3(sd * 0.4, -1, 0.1), 0.85); }
  face(cr, t < T.wizard7 - 0.3 ? 'happy' : 'grin', t, 0.6); cr.neck.rotation.y = -0.3;
  hallExtras(t);
}

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const XM = { doors: qn('dx', 1.75), crown: qn('crx', 1.15), conduct: qn('cdx', 0.85), faint: qn('ftx', 0.8), pop: qn('ppx2', 0.78) };
  const env = XM[W.shName] ? { ...ENVS[W.set], exposure: ENVS[W.set].exposure * XM[W.shName] } : ENVS[W.set];
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: KEYS[W.set] ?? 0.2 });
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) { c.root.visible = false; c.head.visible = true; c.root.scale.setScalar(1); c.arms.forEach((a) => { a.visible = true; }); c.legs.forEach((l) => { l.visible = true; }); }
  clipBelow(W.wiz.root, null);
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  W.lightsOn[W.set]?.(t);
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), D2R(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  W.skyDay.visible = W.set === 'hall' || W.set === 'corr'; W.skyDusk.visible = W.set === 'field';
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = RIM[W.set];
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe')) { const f = (v) => v.toArray().map((x) => (x / S).toFixed(2)).join(',');
    console.warn('PROBE', t.toFixed(2), W.shName, 'cam', f(sh.pos), 'birdR', W.birdR.toFixed(2), W.cast.filter((c) => c.root.visible).map((c) => c.avatar.replace('farm_trend_', '') + '@' + f(c.root.position) + ' h' + (new THREE.Box3().setFromObject(c.root).getSize(v3()).y / S).toFixed(2)).join(' '));
    if (W.wiz.root.visible) W.robe.forEach((o, i) => { const b = new THREE.Box3().setFromObject(o); console.warn('ROBE', i, o.geometry?.type, f(b.min), f(b.max)); }); }
  // ---- VFX (vfxkit), each a pure function of t, set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  const orb = () => { W.staff.updateMatrixWorld(true); return W.staff.localToWorld(W.staffTop.clone()); };
  if (W.set === 'hall') { W.motes.visible = true; W.motes.update(t, W.motesC, v3(5, 2.6, 7), 1); W.shafts.forEach((s) => { s.material.uniforms.uT.value = t; }); }
  if (W.set === 'corr') { W.shaftsC.forEach((s) => { s.material.uniforms.uT.value = t; }); W.vendGlow(t); }
  if (W.staff.visible) { W.orb.visible = true; W.orb.position.copy(orb()); W.orb.update(t, W.shName === 'point' ? 1 : 0.6 + 0.4 * smooth(T.coin - 0.1, T.coin + 0.1, t));
    W.sparkle.update(t, W.shName === 'point' ? T.l3 + 0.2 : T.until, 2.6, (i, q) => { const o = orb(); if (W.shName === 'point') { const d = W.PC.clone().add(M(0, 1.3, 0)).sub(o); return o.addScaledVector(d, hash(i) * 0.85 * q + 0.05).add(M((hash(i + 1) - 0.5) * 0.25, (hash(i + 2) - 0.5) * 0.25 + 0.15 * q, (hash(i + 3) - 0.5) * 0.25)); } return o.add(M((hash(i + 1) - 0.5) * 0.3, (hash(i + 2) - 0.2) * 0.35 + 0.2 * q, (hash(i + 3) - 0.5) * 0.3)); }, 0.075); }
  if (W.shName === 'wizard') W.glints.update(t, T.vend - 0.05, 0.9, (i) => W.vend.localToWorld(W.v.slots.B4.p.clone().add(v3((hash(i) - 0.5) * 0.12, 0.03 + hash(i + 1) * 0.1, 0.1)).multiplyScalar(S)), 0.05);
  if (W.set === 'field') { W.beams.forEach((b) => { b.material.uniforms.uT.value = t; });
    if (W.shName === 'conduct') W.glints.update(t, T.and3 + 0.1, T.l4 - T.and3, (i) => W.bells[i % W.bells.length]().add(M((hash(i) - 0.5) * 0.18, (hash(i + 1) - 0.5) * 0.15, (hash(i + 2) - 0.5) * 0.18)), 0.12);
    if (W.shName === 'pop') { const cc = L2W(W.leadM, 0, 0.9, 0.1); W.popFx.update(t, T.pop, cc, cam, 1.7); impactAt(T.pop, cc, 2); shock(T.pop, cc); }
    if (W.shName === 'faint') W.popFx.update(t, T.pop, L2W(W.lead, 0, 1.0, 0.1), cam, 1.4); }
  if (W.shName === 'polish' || W.set === 'gym') { W.pol.updateMatrixWorld(true); const pc = W.pol.localToWorld(v3(0, 0.03 * S, 0)), back = v3(1, 0, 0).applyQuaternion(W.pol.quaternion).negate(); W.mist.visible = true; W.mist.update(t, pc, back, W.shName === 'king' || W.shName === 'crown' ? 0 : 1); }
  if (W.set === 'gym') {
    W.ball.rotation.y = t * 0.6; W.ball.updateMatrixWorld(true); const bw = W.ball.localToWorld(W.ballC.clone());
    W.spots.update(t, bw, L('gym', 0, 0, 0), 9, 12, 7, W.shName === 'king' ? 0.55 : 1); W.fairy.update(t);
    W.conf.update(t, T.confetti, L('gym', 0, 0, W.stopZ), 4.5, 5.2, 0);
    if (W.shName === 'king') { W.glints2.update(t, T.crownOn - 0.1, 2.5, (i, q) => W.crownM.position.clone().add(M((hash(i) - 0.5) * 0.9, 0.25 + hash(i + 1) * 0.8 - q * 0.9, (hash(i + 2) - 0.5) * 0.9)), 0.09);
      W.glints.update(t, T.crownOn - 0.05, 1.2, (i) => W.crownM.position.clone().add(M((hash(i) - 0.5) * 0.3, 0.05 + hash(i + 1) * 0.12, (hash(i + 2) - 0.5) * 0.3)), 0.07); }
    W.gymBeam.visible = W.shName === 'king' || W.shName === 'crown'; W.gymBeam.material.uniforms.uT.value = t; W.gymBeam.material.uniforms.uK.value = W.shName === 'king' ? 0.22 * smooth(T.l7 - 0.04, T.crownOn, t) : 0.06;
  }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: W.set === 'field' ? 70 : W.set === 'gym' ? 70 : 45, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---- the clipping probe (clipchk=1): every visible cast vertex against the solid boxes this shot knows
function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = (W.clipBoxes[W.shName] || []).concat(W.clipBoxes['*'] || []);
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root]), ...W.villagers.map((v, i) => ['v' + i, v.root])].filter(([, r]) => vis(r));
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

// ---------------------------------------------------------------- models
// the longest axis of a model to +y (tipRe: the end that goes down, e.g. the corn dog's stick), its low end at the origin
function upright(obj, size, tipRe = null) {
  obj.updateMatrixWorld(true); const pts = [], tip = [];
  obj.traverse((o) => { if (!o.isMesh) return; const pa = o.geometry.attributes.position, st = Math.max(1, Math.floor(pa.count / 900)), isTip = tipRe && tipRe.test(((o.material && o.material.name) || '') + ' ' + o.name);
    for (let i = 0; i < pa.count; i += st) { const q = v3().fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push(q); if (isTip) tip.push(q); } });
  const c = pts.reduce((a, b) => a.add(b), v3()).divideScalar(pts.length); let d = v3(0.3, 1, 0.2).normalize();
  for (let k = 0; k < 40; k++) { const n = v3(); for (const q of pts) { const r = q.clone().sub(c); n.addScaledVector(r, r.dot(d)); } d = n.normalize(); }
  if (tip.length) { const tc = tip.reduce((a, b) => a.add(b), v3()).divideScalar(tip.length); if (tc.clone().sub(c).dot(d) > 0) d.negate(); }
  const rot = new THREE.Group(); rot.quaternion.setFromUnitVectors(d, v3(0, 1, 0)); rot.add(obj); obj.position.sub(c);
  rot.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(rot), k = size / (b.max.y - b.min.y);
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(k * S); inner.position.y = -b.min.y * k * S; inner.add(rot); g.add(inner); g.userData.len = size;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'surprised', 'nervous', 'cute', 'smug', 'focused', 'grin', 'shocked', 'dizzy']);
  const VIL = ['bob', 'bianca', 'punchy', 'apollo', 'ankha'];
  await loadVillagers(VIL);
  await loadPF(['folding-dining-table-7b68ce', 'stacking-pupil-chair-738aac', 'servery-counter-3afbb9', 'locker-bank-1784b8', 'trophy-cabinet-e963ac', 'wall-clock-0c555c',
    'wall-display-board-626293', 'pendant-strip-light-a7006f', 'school-door-set-2523aa', 'fire-extinguisher-74d502', 'exit-sign-aa48ad', 'pupil-backpack-d9b5fb',
    'wall-bars-2ab841', 'basketball-backboard-2624e9', 'snare-drum-601c48', 'concert-bass-drum-88ee8e', 'tuba-a7b667', 'hall-stage-deck-1f5a11']);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; c.avatar = av; c.root.rotation.order = 'YXZ'; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(AV.soft, true); W.leadT = mk(AV.soft, true); W.leadM = mk(AV.soft, true);
  W.crush = mk(AV.kawaii, true); W.crushG = mk(AV.kawaii, true);
  W.wiz = mk(AV.emo, true); W.masc = mk(AV.street, true);
  const bandDef = [['trumpet', AV.tech, -0.55, -0.6], ['trumpet', AV.rich, 0.55, -0.6], ['tuba', AV.egirl, -1.45, -1.7], ['sousa', AV.oldmoney, 1.45, -1.7], ['snare', AV.coquette, -0.6, -2.7], ['bass', AV.tech, 0.75, -2.7]];
  W.band = bandDef.map(([kind, av, x, z]) => ({ kind, c: mk(av, false), x, z }));
  W.promKids = [mk(AV.rich, false), mk(AV.egirl, false)];
  U.skinGlow = 0.1;
  W.cast = [W.lead, W.leadT, W.leadM, W.crush, W.crushG, W.wiz, W.masc, ...W.band.map((b) => b.c), ...W.promKids];
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  const torsoFloor = (c) => { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const tw = c.torso.getWorldPosition(v3()).y, ts = c.torso.getWorldScale(v3()).y; c.root.userData.torsoY = tw / ts; c.sx = W.sx; };
  // the band's uniforms: navy jackets and sleeves, white trousers (their own textures repainted, the light and shade kept)
  const NAVY = (x, y, r, g, b) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.7 + 0.45 * l; return [28, 40, 96].map((v) => Math.round(v * k)); };
  const WHITE = (x, y, r, g, b) => { const l = (r * 0.3 + g * 0.5 + b * 0.2) / 255, k = 0.82 + 0.2 * l; return [236, 236, 232].map((v) => Math.min(255, Math.round(v * k))); };
  for (const { c } of W.band) { ownMats(c); const n1 = await repaint(c, NAVY, /t_(UpperTorso|Left(Upper|Lower)Arm|Right(Upper|Lower)Arm)\.jpg/), n2 = await repaint(c, WHITE, /t_(LowerTorso|Left(Upper|Lower)Leg|Right(Upper|Lower)Leg)\.jpg/); if (n1 + n2 < 6) throw new Error('uniform: painted ' + (n1 + n2)); }
  // costumes: the wizard's robe (+ hat, staff), the two mascot suits and their heads, the prom dress
  { ownMats(W.wiz); let n = 0; W.wiz.root.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => { const src = m.map && m.map.image && (m.map.image.currentSrc || m.map.image.src) || ''; if (qn('probe', 0)) console.log('wizmesh', o.name, src.split('/').pop());
      if (/Hand|LowerArm/.test(src) || /Hand|LowerArm/.test(o.name)) { m.map = null; m.color.set('#e9b48c'); m.needsUpdate = true; n++; } }); });
    if (qn('probe', 0)) console.log('wizard hands skinned', n); }
  torsoFloor(W.wiz);
  // the forearms and hands (the avatar's own, under the bell sleeves): plain skin
  { const skin = new THREE.MeshStandardMaterial({ color: '#e9b48c', roughness: 0.7 }); W.wiz.elbow.forEach((F) => F.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(() => skin) : skin; })); }
  W.robe = C7.wizardRobe(W.wiz);
  torsoFloor(W.masc); W.suitM = C7.mascotSuit(W.masc);
  torsoFloor(W.leadM); W.suitL = C7.mascotSuit(W.leadM);
  torsoFloor(W.crushG); W.gownG = C7.promGown(W.crushG);
  W.crushG.legs.forEach((l) => { l.traverse((o) => { if (o.isMesh) o.visible = false; }); });
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)}`).join(' | '));
  W.props = []; W.fx = []; W.roomLights = []; W.lightsOn = {}; W.villagers = [];
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, { angle = 0.85, shadow = false, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, 0.6, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; scene.add(l, l.target); W.roomLights.push(l); return l; };
  W.groundY = (k) => at(k).y;
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  W.popFx = fx(X.makePop()); W.glints = fx(X.makeGlints(18, '#fff4d0')); W.glints2 = fx(X.makeGlints(30, '#ffe7a8', 2.6)); W.sparkle = fx(X.makeGlints(24, '#d9c2ff', 2.6));
  const VH = W.m.get(W.lead).h * 0.8;
  const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); W.villagers.push(v); return v; };
  const vils = Object.fromEntries(VIL.map((id) => [id, mv(id)]));
  const plaster = (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 });

  // ---- the hero models (Sketchfab CC-BY; licences in web/assets/polyfork/LICENCE_ep772.md)
  const mdl = async (n) => X.loadModel(n);
  W.cdog = prop(upright(await mdl('sf_corn_dog'), 0.3, /stick/i));
  W.staffSrc = upright(await mdl('sf_wizard_staff'), 1.55); W.staff = prop(W.staffSrc); W.staffTop = v3(0, 1.52 * S, 0);
  W.crownM = prop(X.fitModel(await mdl('sf_crown'), { size: 0.3, axis: 'x' }));
  { const h = X.fitModel(await mdl('sf_wizard_hat'), { size: 0.52, axis: 'x' }); const tex = C7.WIZ_CLOTH();
    h.traverse((o) => { if (o.isMesh) { const nm = o.material.normalMap; o.material = tex.clone(); o.material.normalMap = nm; o.material.side = THREE.DoubleSide; } }); W.hatW = prop(h); }
  { const b = X.fitModel(await mdl('sf_fish_bowl'), { size: 0.34, axis: 'x' }); W.bowl = prop(b); const bb = b.userData.box, k = b.userData.k; W.bowlH = (bb.max.y - bb.min.y) * k; W.bowlR = 0.17;
    b.traverse((o) => { if (o.isMesh) { o.material.depthWrite = false; o.renderOrder = 6; o.castShadow = false; } }); }
  W.fish = prop(X.fitModel(await mdl('sf_goldfish'), { size: 0.1, axis: 'z' }));
  W.water = prop(new THREE.Mesh(new THREE.SphereGeometry(0.15 * S, 28, 18, 0, Math.PI * 2, Math.PI * 0.22, Math.PI * 0.78), new THREE.MeshPhysicalMaterial({ color: '#a8dcf0', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.28, depthWrite: false })));
  W.water.renderOrder = 5;
  W.trumpets = [];
  { const src = await mdl('sf_trumpet2'); for (let i = 0; i < 2; i++) W.trumpets.push(prop(X.fitModel(i ? src.clone(true) : src, { size: 0.5, axis: 'x' }))); }
  W.sousa = prop(X.fitModel(await mdl('sf_sousaphone'), { size: 1.05, axis: 'y' }));
  W.tuba = prop(pf('tuba-a7b667', { s: 0.75 }));
  W.snare = prop(pf('snare-drum-601c48', { s: 0.95 })); W.bass = prop(pf('concert-bass-drum-88ee8e', { s: 0.8 }));
  W.slice = prop(T7.wrap((m) => { const sl = new THREE.Shape(); sl.moveTo(-0.06, 0); sl.lineTo(0.06, 0); sl.lineTo(0, 0.15); sl.closePath();
    const g = new THREE.Mesh(new THREE.ExtrudeGeometry(sl, { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#ffcf4a', roughness: 0.55 })); m.add(g);
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.022), new THREE.MeshStandardMaterial({ color: '#d79a52', roughness: 0.8 })); cr.position.set(0, 0, 0.005); m.add(cr);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 14), new THREE.MeshStandardMaterial({ color: '#b5322a', roughness: 0.6 })); p.rotation.x = Math.PI / 2; p.position.set((i - 1) * 0.022, 0.04 + 0.03 * (i % 2), 0.013); m.add(p); } }));
  W.chip = prop(C7.chip()); W.coin = prop(C7.coin());
  W.trayL = prop(C7.lunchTray({ tint: '#9fc7e8' })); W.trayC = prop(C7.lunchTray({ tint: '#f2b8c8' }));
  W.dressWiz = () => { const z = W.wiz; setVis(W.robe, true); placeOnHead(W.hatW, z, -0.07, -0.01); };
  // the robe only (no purse, cuffs) for the seated clip: clipBelow walks a group, so collect the robe's own meshes
  W.robeOnly = { traverse: (fn) => W.robe.forEach((o) => o.traverse(fn)) };
  W.birdR = qn('bdr', 0.3);
  W.headM = prop(C7.birdHead(W.birdR)); W.headL = prop(C7.birdHead(W.birdR));
  W.shakos = W.band.map(({ c }) => { const m = W.m.get(c); return prop(C7.shako((m.head.max.x - m.head.min.x) / S * 0.5, 0.25)); });
  W.band.forEach((b) => { b.ins = b.kind === 'trumpet' ? W.trumpets[W.band.filter((x) => x.kind === 'trumpet').indexOf(b)] : b.kind === 'tuba' ? W.tuba : b.kind === 'sousa' ? W.sousa : b.kind === 'snare' ? W.snare : W.bass; });
  W.orb = fx(C7.staffOrb(0.05));

  // ---- TEAL
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }

  // ---- HALL: 14 x 12 m, 4.6 m high; high windows down the left wall with the noon sun through them; tables, the servery
  { const k = 'hall'; setG(k); const G = W.sets[k];
    const fm = new THREE.MeshPhysicalMaterial({ map: C7.vinylTex(), roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.3 });
    const wins = [[-5.0, -3.4], [-2.6, -1.0], [-0.2, 1.4], [2.2, 3.8]];
    const room = C7.roomBoxes({ w: 14, d: 12, h: 4.6, wallMat: plaster('#f6eedc'), dadoMat: new THREE.MeshStandardMaterial({ color: '#5f8fa8', roughness: 0.5 }), dadoH: 1.25, ceilingMat: plaster('#fbf8f2'), floorMat: fm, floorRepeat: 2.4,
      openings: wins.map(([a0, a1]) => ({ wall: 'L', a0, a1, y0: 2.3, y1: 4.1 })) });
    room.position.copy(at(k)); G.add(room);
    W.shafts = [];
    for (const [a0, a1] of wins) { const zc = (a0 + a1) / 2, f = C7.windowFrame(a1 - a0, 1.8, { cols: 3, rows: 2 }); f.position.copy(at(k, -7.0, 2.3, zc)); f.rotation.y = Math.PI / 2; G.add(f);
      const sh = C7.shaft({ w: a1 - a0, h: 1.8, len: 9, k: qn('shk', 0.16), col: '#fff0d0' }); const d = HALLE.sunDir.clone().normalize().negate(); sh.position.copy(at(k, -7.0, 3.2, zc)); sh.lookAt(sh.position.clone().sub(d)); G.add(sh); W.shafts.push(sh); }
    W.motesC = at(k, -2.5, 1.6, 0); W.motes = fx(C7.motes(140));
    const TS = 0.85;
    const tables = [[-4.4, -3.6], [0, -3.6], [4.4, -3.6], [-4.4, -1.0], [0, -1.0], [4.4, -1.0], [-4.4, 1.7], [4.4, 1.7]];
    for (const [x, z] of tables) { const tb = pfAt('folding-dining-table-7b68ce', k, x, 0, z, { s: TS }); tb.traverse((o) => { if (/tray-mesh/.test(o.name)) o.visible = false; }); }
    for (const x of [-3, -1, 1, 3]) pfAt('servery-counter-3afbb9', k, x, 0, -5.55);
    pfAt('wall-clock-0c555c', k, 0, 1.3, -5.97); pfAt('trophy-cabinet-e963ac', k, 5.6, 0.42, -5.75);
    for (const z of [-2.5, 0.5]) pfAt('wall-display-board-626293', k, 6.96, 0.2, z, { ry: -Math.PI / 2 });
    pfAt('school-door-set-2523aa', k, 6.98, 0, 3.6, { ry: -Math.PI / 2 }); pfAt('exit-sign-aa48ad', k, 6.98, 0.2, 3.2, { ry: -Math.PI / 2 }); pfAt('fire-extinguisher-74d502', k, 6.85, 0.6, 2.2, { ry: -Math.PI / 2 });
    for (const x of [-4.4, 0, 4.4]) for (const z of [-3.5, 0, 3.5]) pfAt('pendant-strip-light-a7006f', k, x, 1.6, z, { ry: Math.PI / 2 });
    for (const [x, z] of [[-3.7, -0.2], [0.8, -4.4], [4.9, 0.9], [-0.9, -0.15]]) pfAt('pupil-backpack-d9b5fb', k, x, 0.33, z, { ry: hash(x + z) * 6, s: 0.9 });
    // the main table's measurements: its top, the seat height (rays down)
    G.updateMatrixWorld(true);
    const rayY = (obj, x, z) => { const ms = []; obj.traverse((o) => { if (o.isMesh) ms.push(o); }); const h = new THREE.Raycaster(at(k, x, 5, z), v3(0, -1, 0)).intersectObjects(ms, false)[0]; return h ? h.point.y : 0; };
    const tbl = G.children.find((o) => o.position.distanceTo(at(k, 0, 0, -1.0)) < 0.1);
    W.tableTop = rayY(tbl, 0.3, -1.0);
    { let bb = null; tbl.traverse((o) => { if (o.name === 'bench-plank-back') bb = new THREE.Box3().setFromObject(o); }); W.seatY = bb.max.y; W.benchZ = (bb.min.z + bb.max.z) / 2 / S - ORG.hall[1]; W.benchDZ = W.benchZ + 1.0; }
    console.warn('hall table top', (W.tableTop / S).toFixed(3), 'seat', (W.seatY / S).toFixed(3));
    console.warn('bench z', W.benchZ.toFixed(2)); W.seatL = at(k, -0.42, 0, W.benchZ + qn('sz', 0.02)); W.seatC = at(k, 0.42, 0, W.benchZ + qn('sz', 0.02)); W.crushStand = at(k, 1.05, 0, W.benchZ - 0.25);
    W.trayLP = at(k, -0.42, 0, -1.22); W.trayLP.y = W.tableTop; W.trayCP = at(k, 0.46, 0, -1.22); W.trayCP.y = W.tableTop;
    W.hallTrays = [];
    for (const [x, z] of [[-4.4, -3.6], [4.4, -1.0], [0, -3.6], [-4.4, 1.7]]) { const tr = C7.lunchTray({ tint: ['#e8d9a8', '#a8d8b0', '#c8b8e8', '#f0c0a0'][W.hallTrays.length] }); tr.position.copy(at(k, x - 0.3, 0, z + 0.2)); tr.position.y = W.tableTop; tr.rotation.y = hash(x * z) - 0.5; G.add(tr); W.hallTrays.push(tr); }
    // villagers at lunch (cameos, in the background)
    const vs = (v, x, z, yaw, clip) => [v, at(k, x, 0, z + 0.78 + W.benchDZ), yaw, clip];
    W.hallV = [vs(vils.bob, -4.4 - 0.7, -3.6 - 0.78, 0, 'talk'), vs(vils.bianca, -4.4 + 0.7, -3.6 - 0.78, 0, 'idle'), vs(vils.punchy, 4.4, -1.0 - 0.78, 0, 'talk'), vs(vils.apollo, 4.4 + 0.7, -3.6 - 0.78, 0, 'nod')];
    W.hallV.forEach((r) => { r[1].y = sitAt(r[0], W.seatY); r[3] = 'sit'; });
    W.hallFill = spot(k, '#fff2dc', [0.6, 4.4, 1.0], [0, 0.9, -1.6], { angle: 0.6 });
    W.lightsOn.hall = () => { W.hallFill.intensity = qn('hf', 260); };
    W.clipBoxes = { '*': [] };
  }

  // ---- CORRIDOR: 4.2 m wide, 20 m long (z -14..6), 3.2 m high; lockers both sides, clerestory windows on the left, the vending
  // machine on the right wall at z 0
  { const k = 'corr'; setG(k); const G = W.sets[k];
    const fm = new THREE.MeshPhysicalMaterial({ map: C7.vinylTex(), roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.25 });
    const wins = [[-9, -6.8], [-6, -3.8], [-3, -0.8], [0, 2.2], [3, 5.2]].map(([a0, a1]) => [a0 + 0, a1 + 0]);
    const room = C7.roomBoxes({ w: 4.2, d: 20, h: 3.2, wallMat: plaster('#e9e2d2'), dadoMat: new THREE.MeshStandardMaterial({ color: '#c8553d', roughness: 0.5 }), dadoH: 1.0, ceilingMat: plaster('#f2efe8'), floorMat: fm, floorRepeat: 2.4,
      openings: wins.map(([a0, a1]) => ({ wall: 'L', a0, a1, y0: 2.25, y1: 3.0 })) });
    room.position.copy(at(k, 0, 0, -4)); G.add(room);
    W.shaftsC = [];
    for (const [a0, a1] of wins) { const zc = (a0 + a1) / 2 - 4, f = C7.windowFrame(a1 - a0, 0.75, { cols: 3, rows: 1 }); f.position.copy(at(k, -2.1, 2.25, zc)); f.rotation.y = Math.PI / 2; G.add(f);
      const sh = C7.shaft({ w: a1 - a0, h: 0.75, len: 6, k: qn('shc', 0.14), col: '#fff0d0' }); sh.position.copy(at(k, -2.1, 2.62, zc)); sh.lookAt(sh.position.clone().add(CORRE.sunDir.clone().normalize())); G.add(sh); W.shaftsC.push(sh); }
    for (let z = -13.5; z <= 5.5; z += 1) { pfAt('locker-bank-1784b8', k, -1.85, 0, z, { ry: Math.PI / 2 }); if (Math.abs(z) > 1.2 && Math.abs(z - 3.5) > 0.6) pfAt('locker-bank-1784b8', k, 1.85, 0, z, { ry: -Math.PI / 2 }); }
    pfAt('school-door-set-2523aa', k, 2.08, 0, 3.5, { ry: -Math.PI / 2 });
    for (let z = -12; z <= 4; z += 4) pfAt('pendant-strip-light-a7006f', k, 0, 0.2, z, { ry: Math.PI / 2 });
    pfAt('fire-extinguisher-74d502', k, 2.05, 0.6, 2.2, { ry: -Math.PI / 2 }); pfAt('wall-display-board-626293', k, -2.06, 0.25, 1.6, { ry: Math.PI / 2 });
    // the vending machine (Sketchfab), its own sweets hidden and a deeper interior of coils, crisps and slot labels put in
    const VMH = qn('vmh', 2.2);
    const vm = X.fitModel(await mdl('sf_vending_machine'), { size: VMH, hide: [] });
    vm.traverse((o) => { if (o.isMesh && /Sweets|Poster/i.test(o.material.name || '')) o.visible = false; });
    const vb = vm.userData.box, vk = vm.userData.k, VD = (vb.max.z - vb.min.z) * vk, VW = (vb.max.x - vb.min.x) * vk;
    W.vend = vm; vm.position.copy(at(k, 2.1 - VD / 2 - 0.02, 0, 0)); vm.rotation.y = -Math.PI / 2; G.add(vm); W.vendYaw = -Math.PI / 2;
    const ix0 = qn('vx0', -0.44) * VW / 1.125, ix1 = qn('vx1', 0.3) * VW / 1.125, iy0 = qn('vy0', 0.47) * VMH / 2.2, iy1 = qn('vy1', 1.63) * VMH / 2.2, iz1 = VD / 2 - qn('vzf', 0.1), iz0 = iz1 - 0.5;
    const vi = C7.vendInterior({ x0: ix0, x1: ix1, y0: iy0, y1: iy1, z0: iz0, z1: iz1, rows: 5, cols: 5, gap: ['B4'] }); vm.add(vi); W.v = vi.userData; vm.userData.slots = vi.userData.slots;
    W.binLocal = v3((ix0 + ix1) / 2, qn('biny', 0.26), iz1 - 0.12); W.coinLocal = v3(qn('cnx', 0.42), qn('cny', 1.12), VD / 2 + 0.01);
    W.TINY = qn('tiny', 0.26);
    W.slotW = () => { vm.updateMatrixWorld(true); return vm.localToWorld(W.v.slots.B4.p.clone().add(v3(0, 0.08, 0.12)).multiplyScalar(S)); };
    W.vendL = new THREE.PointLight('#dff2ff', 0, 2.5 * S, 1.5); W.vendL.position.copy(vm.localToWorld(v3((ix0 + ix1) / 2 * S, (iy0 + iy1) / 2 * S, (iz1 - 0.15) * S))); scene.add(W.vendL); W.roomLights.push(W.vendL);
    W.vendGlow = (t) => { W.vendL.intensity = qn('vgl', 6) * (0.95 + 0.05 * Math.sin(t * 50)); };
    W.wizStand = at(k, 2.1 - VD - 0.55, 0, 0.42); W.coin.scale.setScalar(1.6);
    W.corrFill = spot(k, '#fff2dc', [-1.0, 3.0, 2.2], [1.0, 1.0, 0.0], { angle: 0.7 });
    W.lightsOn.corr = () => { W.corrFill.intensity = qn('cf', 90); };
    // the polisher's run: from the far end toward us, along x -0.55
    W.polStart = at(k, -0.55, 0, -12.5);
    W.polP = (t) => { const k2 = clamp((t - T.l5 + 0.3) / (T.through - T.l5 + 0.3)); return at('corr', -0.55, 0, lerp(-12.5, 1.6, 1 - Math.pow(1 - k2, 1.6))); };
    // pupils at their lockers further down (villager cameos) jump back as it passes
    W.lockerKids = (t) => { const z = W.polP(t).z / S - ORG.corr[1];
      [[vils.bianca, -1.25, -6.5, Math.PI / 2], [vils.ankha, 1.2, -3.5, -Math.PI / 2]].forEach(([v, x, zz, yaw], i) => { const jump = smooth(zz - 2.5, zz - 0.5, z); vPlace(v, at('corr', x + Math.sign(x) * 0.25 * jump, 0, zz), yaw + jump * (i ? -1 : 1) * 1.2); v.body(jump > 0.05 ? 'shock' : 'idle', t + i); v.face({ eyes: blinkEyes(t, i + 7) }); }); };
  }
  W.pol = prop(C7.polisher()); Object.assign(W.pol.userData, W.pol.children[0].userData); W.stripe = prop(C7.wetStripe(0.56)); W.mist = fx(C7.padMist(60));

  // ---- FIELD: the Polyfork stadium kit composed whole (pitch, stands, floodlights), at dusk with the floodlights on
  { const k = 'field'; setG(k); const G = W.sets[k];
    const { buildKit } = await import('/web/assets/pfkits/stadium/kit.mjs');
    const place = await buildKit({ folder: '/web/assets/pfkits/stadium/', people: 'none', params: { matchday: 1 }, night: true });
    place.night?.(1);
    const wrapK = new THREE.Group(); wrapK.scale.setScalar(S); wrapK.position.copy(at(k)); wrapK.add(place.group); G.add(wrapK);
    place.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const turf = place.where('turf-pitch-tile') || []; const pc = turf.length ? turf.reduce((a, b) => a.add(b.clone()), v3()).divideScalar(turf.length) : v3();
    W.PC = at(k, pc.x, 0.06, pc.z);
    console.warn('stadium', JSON.stringify(place.bounds.min.toArray().map((x) => +x.toFixed(1))), JSON.stringify(place.bounds.max.toArray().map((x) => +x.toFixed(1))), 'pitch', pc.toArray().map((x) => +x.toFixed(1)).join(','), 'tiles', turf.length);
    const masts = (place.where('floodlight-mast') || []).map((p) => at(k, p.x, 0, p.z));
    W.beams = [];
    masts.forEach((m0, i) => { const head = m0.clone().add(M(0, 15.5, 0)), tgt = W.PC.clone().add(M((hash(i) - 0.5) * 6, 0, (hash(i + 1) - 0.5) * 6)), d = tgt.clone().sub(head), len = d.length() / S;
      const b = C7.shaft({ w: 7, len, k: qn('fbk', 0.07), col: '#eaf2ff', cone: 1 }); b.position.copy(head); b.quaternion.setFromUnitVectors(v3(0, -1, 0), d.normalize()); G.add(b); W.beams.push(b);
      const l = new THREE.SpotLight('#eef4ff', 0, 90 * S, 0.45, 0.5, 1.2); l.position.copy(head); l.target.position.copy(tgt); l.castShadow = false; scene.add(l, l.target); W.roomLights.push(l); });
    W.floods = masts.length ? W.roomLights.slice(-masts.length) : [];
    W.lightsOn.field = () => { W.floods.forEach((l) => { l.intensity = qn('fl', 2200); }); };
    const fp = (x, z) => W.PC.clone().add(M(x, 0, z));
    W.band.forEach((b) => { b.p = fp(b.x, b.z); });
    W.podium = prop(C7.podium()); W.podium.position.copy(fp(0, 1.9)); W.podTop = fp(0, 1.9).add(M(0, 0.43, 0));
    W.wizField = fp(-3.0, 7.6); W.mascP = fp(2.8, -0.2); W.mascYaw = 0.6; W.mascLie = fp(2.4, 0.4); W.popStand = fp(0.85, 2.9);
    W.cam0 = () => fp(1.9, 5.6);
    W.bells = [() => W.trumpets[0].position.clone().add(fwdOf(W.band[0].c).multiplyScalar(0.24 * S)), () => W.trumpets[1].position.clone().add(fwdOf(W.band[1].c).multiplyScalar(0.24 * S)),
      () => W.tuba.position.clone().add(M(0, 0.62, 0)), () => W.sousa.position.clone().add(M(0, 0.9, 0))];
  }

  // ---- GYM dressed for prom: 18 x 24 m, 7 m high; maple floor, wall bars, backboards, the double doors (z +12) under a balloon arch,
  // a mirror ball, fairy lights, colour spots; one cool key from above for the shadows
  W.stopZ = 4.0;
  { const k = 'gym'; setG(k); const G = W.sets[k];
    const mt = C7.mapleTex(); mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
    const fm = new THREE.MeshPhysicalMaterial({ map: mt, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12 });
    const room = C7.roomBoxes({ w: 18, d: 24, h: 7, wallMat: plaster('#d9d0c0'), dadoMat: new THREE.MeshStandardMaterial({ color: '#2f4f8a', roughness: 0.6 }), dadoH: 1.6, ceilingMat: plaster('#3a3640'), floorMat: fm, floorRepeat: 5,
      openings: [{ wall: 'F', a0: -1.25, a1: 1.25, y0: 0, y1: 2.35 }] });
    room.position.copy(at(k)); G.add(room);
    // outside the doors: a dim corridor, so the opening isn't a void
    { const hw = new THREE.Mesh(new THREE.BoxGeometry(4 * S, 3 * S, 6 * S), new THREE.MeshStandardMaterial({ color: '#4a4c58', roughness: 0.8, side: THREE.BackSide })); hw.position.copy(at(k, 0, 1.5, 15.3)); G.add(hw); }
    W.doors = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.copy(at(k, s * 1.22, 0, 12.0)); G.add(piv);
      const leaf = T7.wrap((m) => { const pm = new THREE.MeshStandardMaterial({ color: '#2a5fa8', roughness: 0.45, metalness: 0.2 }); const lf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.05), pm); lf.position.set(-s * 0.6, 1.15, 0); m.add(lf);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.6), new THREE.MeshStandardMaterial({ color: '#cfe4f0', roughness: 0.05, metalness: 0.3 })); for (const z of [-0.027, 0.027]) { const g2 = gl.clone(); g2.position.set(-s * 0.6, 1.6, z); if (z < 0) g2.rotation.y = Math.PI; m.add(g2); }
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#d8dde4', metalness: 1, roughness: 0.25 })); bar.rotation.z = Math.PI / 2; bar.position.set(-s * 0.6, 1.0, -0.06); m.add(bar); });
      piv.add(leaf); return piv; });
    for (const s of [-1, 1]) pfAt('wall-bars-2ab841', k, s * 8.95, 0, -4, { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
    for (const s of [-1, 1]) pfAt('basketball-backboard-2624e9', k, 0, 2.6, s * 11.4, { ry: s > 0 ? Math.PI : 0 });
    for (let x = -3; x <= 3; x += 2) pfAt('hall-stage-deck-1f5a11', k, x, 0, -11.45);
    const arch = C7.balloonArch(1.9, 34); arch.position.copy(at(k, 0, 0.2, 11.72)); G.add(arch);
    for (const [x, z] of [[-8.5, 11.5], [8.5, 11.5], [-8.5, -11.5], [8.5, -11.5], [-8.5, 0], [8.5, 0]]) { for (let i = 0; i < 7; i++) { const b = C7.balloon(['#ff6fae', '#c58cff', '#ffd86a', '#ffffff', '#7fd6ff'][i % 5], 1.0); b.position.copy(at(k, x + (hash(i + x) - 0.5) * 0.5, 1.6 + i * 0.32 + hash(i) * 0.1, z + (hash(i + z) - 0.5) * 0.5)); G.add(b); } }
    { const bn = new THREE.Mesh(new THREE.PlaneGeometry(4.6 * S, 0.8 * S), new THREE.MeshStandardMaterial({ map: T7.canvasTex(1024, 180, (c, w, h) => { c.fillStyle = '#1c1240'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd86a'; c.font = '900 120px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('PROM NIGHT', w / 2, 132); for (let i = 0; i < 40; i++) { c.fillStyle = ['#ff6fae', '#7fd6ff', '#fff'][i % 3]; c.beginPath(); c.arc(hash(i) * w, hash(i + 1) * h, 3, 0, 7); c.fill(); } }), emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.6 }));
      bn.position.copy(at(k, 0, 4.1, 11.86)); bn.rotation.y = Math.PI; G.add(bn); }
    // the mirror ball (Sketchfab) on a long chain from the ceiling
    { const b = X.fitModel(await mdl('sf_disco_ball'), { size: 0.7, axis: 'x' }); const hb = b.userData.box, kb = b.userData.k, H = (hb.max.y - hb.min.y) * kb;
      W.ball = b; b.position.copy(at(k, 0, qn('bally', 3.9) - 0.35, 6.2)); G.add(b); W.ballC = v3(0, 0.35 * S, 0);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.01 * S, 0.01 * S, (7 - qn('bally', 3.9) - H + 0.35) * S, 6), new THREE.MeshStandardMaterial({ color: '#888', metalness: 1, roughness: 0.4 })); ch.position.copy(at(k, 0, (7 + qn('bally', 3.9) - 0.35 + H) / 2, 6.2)); G.add(ch);
      b.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 2.0; o.material.metalness = 1; o.material.roughness = 0.08; } }); }
    W.spots = prop(C7.ballSpots(150)); W.props.splice(W.props.indexOf(W.spots), 1); G.add(W.spots);
    { const sp = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sp.push([at(k, s * 8.9, 3.6, -10 + i * 6), at(k, s * 8.9, 3.6, -4 + i * 6), 0.45]);
      for (let i = 0; i < 6; i++) sp.push([at(k, -8.9, 5.8, -9 + i * 4), at(k, 8.9, 5.8, -9 + i * 4), 0.9]);
      W.fairy = C7.fairyLights(sp, 36); G.add(W.fairy); }
    W.conf = fx(C7.confetti(420));
    const cs = (col, p, tg) => spot(k, col, p, tg, { angle: 0.32, dist: 40 });
    W.gymSpots = [cs('#ff4fa8', [-7, 6.5, 8], [0, 0, 5]), cs('#3ad0ff', [7, 6.5, 8], [0, 0, 4]), cs('#a070ff', [0, 6.5, -6], [0, 0, 4]), cs('#ffffff', [0.0, 6.8, 4.4], [0, 0, 4.0])];
    W.gymBeam = prop(C7.shaft({ w: 1.5, len: 6.6, k: 0.2, col: '#fff4dc', cone: 1 })); W.props.splice(W.props.indexOf(W.gymBeam), 1); G.add(W.gymBeam); W.gymBeam.position.copy(at(k, 0, 6.9, 4.0));
    W.lightsOn.gym = (t) => { const a = t * 0.9; [[0, 1], [1, -1], [2, 1]].forEach(([i, s]) => { const l = W.gymSpots[i]; l.intensity = qn('gsp', 320); l.target.position.copy(at('gym', s * (3.2 + 1.5 * Math.sin(a + i)), 0, 8.5 + 2.5 * Math.cos(a * 0.7 + i))); l.target.updateMatrixWorld(); });
      W.gymSpots[3].intensity = qn('gwk', 380) + (W.shName === 'king' ? qn('gkey', 1100) * smooth(T.l7 - 0.04, T.crownOn, t) : 0); };
    W.crushGym = at(k, -0.8, 0, 3.75); W.crushYaw = qn('cyaw', 2.05);
    // the dancers: villager cameos and two pupils, in the polisher's path near the doors
    W.dancers = [{ v: vils.bob, p: at(k, -0.4, 0, 9.0), dodge: -1.3, yaw: 0.3, clip: 'cheer' }, { v: vils.punchy, p: at(k, 0.5, 0, 7.6), dodge: 1.3, yaw: -0.4, clip: 'clap' },
      { v: vils.apollo, p: at(k, -0.3, 0, 6.0), dodge: -1.4, yaw: 2.6, clip: 'wave' }, { c: W.promKids[0], p: at(k, 1.7, 0, 5.2), dodge: 0.6, yaw: -0.8 }, { c: W.promKids[1], p: at(k, -1.9, 0, 6.6), dodge: -0.6, yaw: 0.8 },
      { v: vils.bianca, p: at(k, 2.2, 0, 2.2), dodge: 0, yaw: -1.6, clip: 'cheer' }, { v: vils.ankha, p: at(k, -2.6, 0, 4.4), dodge: 0, yaw: 1.4, clip: 'clap' }];
    W.gymLife = () => {};
  }
  // ---- the sky plates (through the hall's and corridor's windows; the dusk over the field), fog, the finish
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skyDay = skyRing(scene, plates, { gain: 1.0, sea: '#6a8a5a', low: '#9fc0e0', top: '#4a86d2', fadeTop: 0.35 }); }
  { const tex = await loadPlate('/web/assets/ponlai/heart_dusk.jpg'), plates = []; for (let i = 0; i < 6; i++) plates.push({ tex, yaw: -i * 60, pitch: -2, fov: 46, aspect: (i % 2 ? -1 : 1) * 1.6875, gain: 1.0 });
    W.skyDusk = skyRing(scene, plates, { gain: 1.0, sea: '#3a2c3a', low: '#c98f86', top: '#3a3f7a', fadeTop: 0.35 }); }
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#c9bfd8', density: 0.0005, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.4, minEx: 0.8, maxEx: 1.3,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  { const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) throw new Error('ep772: local tone patch did not apply');
    m.needsUpdate = true; }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  window.__ep772 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, renderAt, T.l7 + 1.0, T);
}
