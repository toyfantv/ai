// ep771 UNH-012 "Your Crush Asks to Borrow a Pencil" (crash-sandbox stories/scripts/UNH-012_your_crush_asks_to_borrow_a_pencil.md;
// 104 words, ~31 s, a RelatableDZack-style skit at the fast spec): the crush asks for a pencil; the baguette sharpened on the
// wall crank sharpener, posted through a locker; the janitor in the locker hands over a swan; the swan entered as a volcano at
// the gym science fair; it wins and erupts; the role-swap pop (you are now the principal); Tuesday torn off the calendar (the
// day skips outside); the tuba into the PA microphone, the corridor speakers' shockwave; the crush at the principal's door with
// the pencil; the pencil's glint; detention, the crush and the swan.
// The narrator is Liam (ElevenLabs library voice, eleven-v4; tools/ep771/narr.py), each picture cut on its word. Sets: Polyfork
// School / Office parts, Sketchfab CC-BY hero models (swan, tuba, baguette, lockers, desks, pencil, microphone), props and
// effects in engine/school771.js. Light: one shadow-casting key per room (the sun through the blinds in the classroom and the
// office, practicals in the corridor, floods in the gym), a rim, dust motes, the ponlook finish. Cast: trendy R15 avatars;
// villagers only as cameo extras (pupils, the fair's crowd).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as SC from '../engine/school771.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep771';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { lead: 'farm_trend_tech_boy', crush: 'farm_trend_kawaii_girl', jan: 'farm_trend_street_boy', judge: 'farm_trend_oldmoney_girl', ex1: 'farm_trend_y2k_girl', ex2: 'farm_trend_emo_boy' };
const SWAN_H = qn('swanh', 0.64);   // the swan's height (m)

// ---- light
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.1, contrast: 1.05, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const CLASSE = { ...BASE, ...P({ sunColor: '#ffe6c0', hemiSky: '#dfe9ff', hemiGround: '#7a6650' }), sunDir: v3(-0.8, 0.52, 0.32), sunI: qn('csun', 3.4), hemiI: qn('chem', 0.42), amb: 0.05, envI: 0.3, bounce: 0.35, exposure: qn('cx', 0.82) };
const DETE = { ...CLASSE, ...P({ sunColor: '#ffb27a', hemiSky: '#a9b6e0', hemiGround: '#5a4a44' }), sunDir: v3(-0.85, 0.3, 0.42), sunI: qn('dsun', 2.6), hemiI: 0.36, saturation: 1.05 };
const HALLE = { ...BASE, ...P({ hemiSky: '#f2efe6', hemiGround: '#6a6258' }), sunI: 0.0, hemiI: qn('hhem', 0.95), amb: 0.06, envI: 0.3, bounce: 0.3, exposure: qn('hx', 0.78) };
const GYME = { ...BASE, ...P({ hemiSky: '#f4efe4', hemiGround: '#8a6a44' }), sunDir: v3(0.3, 0.8, 0.5), sunI: 0.0, hemiI: qn('ghem', 0.55), amb: 0.06, envI: 0.35, bounce: 0.35, exposure: qn('gx', 0.55) };
const OFFE = { ...BASE, ...P({ sunColor: '#ffe9c8', hemiSky: '#e3ecff', hemiGround: '#6a5440' }), sunDir: v3(-0.35, 0.55, -0.75), sunI: qn('osun', 3.0), hemiI: 0.4, amb: 0.05, envI: 0.3, bounce: 0.3, exposure: qn('ox', 1.2) };
const PAE = { ...BASE, ...P({ hemiSky: '#ffd9b8', hemiGround: '#3a2a26' }), sunI: 0.0, hemiI: 0.35, amb: 0.05, envI: 0.25, bounce: 0.25, exposure: qn('px', 1.25) };
const TEALE = { ...BASE, ...P({ hemiSky: '#e8fff9', hemiGround: '#2a7a74', sunColor: '#fff2dc' }), hemiI: 0.6, amb: 0.1, sunI: 2.4, sunDir: v3(0.55, 0.85, 0.75), saturation: 1.08, envI: 0.4, bounce: 0.4, exposure: 1.0 };
const ENVS = { class: CLASSE, hall: HALLE, gym: GYME, office: OFFE, pa: PAE, teal: TEALE };
const KEYS = { class: qn('kcl', 0.27), hall: qn('kha', 0.16), gym: qn('kgy', 0.17), office: qn('kof', 0.4), pa: qn('kpa', 0.42), teal: 0.2 };
const SHOTX = { speakers: qn('xsp', 1.5), glint: qn('xgl', 1.3), fair: qn('xfa', 0.92), janitor: qn('xja', 1.0) };   // per-shot exposure (the auto key is clamped)
const SHOTK = { speakers: qn('ksp', 1.6), glint: qn('kgl', 1.3), janitor: qn('kja', 0.88) };   // per-shot exposure trims (bright.py)
const RIM = { warm: ['#ffd7a8', 1.1], cool: ['#cfe0ff', 1.0] };

// ---- the sets (metres); only the shot's set is shown
const ORG = { class: [0, 0], hall: [300, 0], gym: [600, 0], office: [900, 0], pa: [1200, 0], teal: [1500, 0] };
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
  Object.assign(T, { most1: inLine(0, 'most'), give: inLine(0, 'give'), sharpen: inLine(2, 'sharpen'), post: inLine(2, 'post'), until: inLine(2, 'until'), hands: inLine(2, 'hands'),
    science: inLine(3, 'science'), enter: inLine(3, 'enter'), wins: inLine(4, 'wins'), you4: inLine(4, 'you'), cancel: inLine(5, 'cancel'), announce: inLine(5, 'announce'),
    tuba: inLine(5, 'tuba'), hand6: inLine(6, 'hand'), have7: inLine(7, 'have'), and7b: inLine(7, 'and', 2), detention: inLine(7, 'detention'), swan7: inLine(7, 'swan') });
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const cl = C('class'), ha = C('hall'), gy = C('gym'), of = C('office'), pa = C('pa'), tl = C('teal');
  add('hook', () => 0, 'class', (u) => ({ pos: cl(-1.25 + 0.12 * u, 1.3, -3.2 + 0.1 * u), look: cl(0.0, 0.92, -1.35), fov: qn('hfov', 56) }), poseHook);
  add('give', () => T.most1 - 0.06, 'class', (u) => ({ pos: cl(0.2 - 0.1 * u, 1.25, -3.25), look: cl(0.0, 0.9, -1.35), fov: 58 }), poseGive);
  add('mistake', () => T.l1 - 0.04, 'teal', (u) => ({ pos: tl(0, 1.25, 3.2 - 0.15 * u), look: tl(0, 1.0, 0), fov: 46 }), poseMistake);
  add('sharpen', () => T.l2 - 0.04, 'class', (u) => { const s = W.shM; return { pos: s.clone().add(M(-0.62 - 0.04 * u, 0.48, -1.85 + 0.1 * u)), look: s.clone().add(M(-0.2, -0.2, 0.0)), fov: 54 }; }, poseSharpen);
  add('post', () => T.post - 0.06, 'hall', (u) => { const d = W.lockerFront; return { pos: d.clone().add(M(0.1 + 0.05 * u, 1.35, -1.75 + 0.1 * u)), look: d.clone().add(M(0.35, 1.15, 0.15)), fov: 56 }; }, posePost);
  add('janitor', () => T.until - 0.05, 'hall', (u) => { const d = W.lockerFront; return { pos: d.clone().add(M(1.4, 1.35, -1.95 + 0.1 * u)), look: d.clone().add(M(0.35, 1.0, 0.15)), fov: 60 }; }, poseJanitor);
  add('carry', () => T.l3 - 0.04, 'hall', (u, t) => { const p = W.carryP(t); return { pos: p.clone().add(M(0.15, 1.3, 3.0)), look: p.clone().add(M(0, 0.9, 0)), fov: 54 }; }, poseCarry);
  add('fair', () => T.science - 0.06, 'gym', (u) => ({ pos: gy(1.4 - 0.4 * u, 1.55, 3.6 - 0.3 * u), look: gy(0.0, 1.05, -1.0), fov: 54 }), poseFair);
  add('erupt', () => T.l4 - 0.04, 'gym', (u) => ({ pos: gy(0.45 - 0.1 * u, 1.25, 1.55 - 0.15 * u), look: gy(0.1, 1.35, -1.6), fov: qn('efov', 64) }), poseErupt);
  add('principal', () => T.you4 - 0.05, 'office', (u) => ({ pos: of(0.3 + 0.1 * u, 1.35, 2.05 - 0.15 * u), look: of(0.25, 1.0, -1.05), fov: 58 }), posePrincipal);
  add('tuesday', () => T.cancel - 0.06, 'office', (u) => ({ pos: of(1.6 - 0.05 * u, 1.3, 1.05 - 0.1 * u), look: of(2.05, 1.2, -0.9), fov: 60 }), poseTuesday);
  add('tuba', () => T.announce - 0.06, 'pa', (u) => ({ pos: pa(0.6 - 0.08 * u, 1.25, 1.75 - 0.1 * u), look: pa(-0.25, 1.1, -0.45), fov: 64 }), poseTuba);
  add('speakers', () => T.tuba - 0.06, 'hall', (u) => ({ pos: L('hall', -0.6, 1.6, -0.9 + 0.12 * u), look: L('hall', 0.9, 2.15, -3.5), fov: 62 }), poseSpeakers);
  add('door', () => T.l6 - 0.04, 'office', (u) => { const d = W.doorP; return { pos: d.clone().add(M(2.2 - 0.1 * u, 1.35, 0.25)), look: d.clone().add(M(0.1, 1.05, 0.0)), fov: 52 }; }, poseDoor);
  add('glint', () => T.l7 - 0.04, 'office', (u) => ({ pos: of(-0.3 + 0.08 * u, 1.0, 1.95 - 0.15 * u), look: of(0.2, 1.2, -0.1), fov: 60 }), poseGlint);
  add('detention', () => T.and7b - 0.05, 'class', (u) => ({ pos: cl(-1.55 + 0.12 * u, 1.35, -3.15), look: cl(0.15, 1.0, -1.45), fov: 58 }), poseDetention);
  add('stare', () => T.end - qn('stare', 0.75), 'class', (u) => { const h = W.swanHeadW || cl(-0.6, 1.1, -1.4); return { pos: h.clone().add(M(0.55, 0.0, -0.95 + 0.05 * u)), look: h.clone().add(M(-0.12, -0.12, 0)), fov: 44 }; }, poseDetention);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses, one per picture
const DESK_Y = 0.70; let SEAT_Y = 0.40;
function deskSit(c, deskP, lean = 0, yaw = Math.PI) {   // seated on the desk's chair (pupils face -z: yaw PI)
  sit(c, deskP.clone().add(M(0, 0, W.chairDZ)), yaw, SEAT_Y * S); c.torso.rotation.x = lean;
}
function pencilsInPockets(c, on = true) { W.pockets.forEach((p) => { p.visible = on; }); }
function poseHook(t, u) {
  const c = W.lead, cr = W.crush;
  deskSit(c, W.deskLead, 0.0); deskSit(cr, W.deskCrush, 0.0);
  pencilsInPockets(c, true);
  // the crush leans across the aisle, an open hand; the lead frozen, mid-blush
  const k = 0.8 + 0.2 * smooth(0.0, 0.6, t);
  cr.torso.rotation.z = qn('lean', -0.22) * k * W.sx; cr.root.rotation.y = Math.PI + 0.35 * k;
  reach(cr, W.leftSide, L2W(cr, 0.55 * k + 0.15, 0.98, 0.42), v3(0.4, -1, 0.2), 1);
  cr.neck.rotation.y = 0.35 * k; face(cr, 'cute', t, 0.2);
  c.neck.rotation.y = -0.25; c.torso.rotation.x = -0.05; reach(c, W.rightSide, L2W(c, -0.18, 0.86, 0.35), v3(-0.3, -1, 0), 1); reach(c, W.leftSide, L2W(c, 0.2, 0.86, 0.35), v3(0.3, -1, 0), 1);
  face(c, 'nervous', t, 0.6, { noBlink: true }); W.blush.visible = true; W.blush.userData.k = 0.6 + 0.4 * smooth(0.2, 1.2, t);
  extrasClass(t);
}
function poseGive(t, u) {
  const c = W.lead, cr = W.crush;
  deskSit(c, W.deskLead, 0.0); deskSit(cr, W.deskCrush, 0.0); pencilsInPockets(c, true);
  const k = smooth(T.most1, T.give + 0.2, t);
  c.root.rotation.y = Math.PI - 0.45 * k; c.torso.rotation.z = -0.15 * k * W.sx;
  const mid = L2W(cr, 0.55, 0.98, 0.42).lerp(L2W(c, -0.5, 1.0, 0.42), 0.45);
  reach(c, W.rightSide, lp3(L2W(c, -0.2, 0.9, 0.3), mid, k), v3(-0.3, -1, 0.3), 1);
  W.pencil.visible = true; W.pencil.scale.setScalar(1.2); const h = handOf(c, W.rightSide); W.pencil.position.copy(h); W.pencil.rotation.set(0, c.root.rotation.y + Math.PI / 2, 0.15);
  cr.root.rotation.y = Math.PI + 0.35; reach(cr, W.leftSide, lp3(L2W(cr, 0.4, 0.98, 0.42), mid.clone().add(M(0.05, 0, 0)), smooth(T.give, T.give + 0.4, t)), v3(0.4, -1, 0.2), 1);
  face(c, 'happy', t, 0.4); face(cr, smooth(T.give + 0.2, T.give + 0.4, t) > 0.5 ? 'happy' : 'cute', t, 0.1);
  extrasClass(t);
}
function poseMistake(t, u) {
  const c = W.lead; stand(c, L('teal', 0, 0, 0), 0); pencilsInPockets(c, false);
  const k = clamp((t - T.l1) / 0.9);
  reach(c, W.rightSide, L2W(c, -0.15, 1.05, 0.42), v3(-0.3, -1, 0), 1);
  face(c, k < 0.5 ? 'happy' : 'neutral', t, 0.5, { noBlink: true });
  // the pencil snaps: two halves drop
  const h = handOf(c, W.rightSide), snap = smooth(0.35, 0.42, k), fall = Math.max(0, k - 0.42);
  W.pencilA.visible = W.pencilB.visible = true;
  W.pencilA.position.copy(h); W.pencilA.rotation.set(0, Math.PI / 2, 0);
  W.pencilB.position.copy(h).add(M(0, -0.03 * snap - 4.9 * fall * fall, 0.09 + 0.02 * snap)); W.pencilB.rotation.set(1.2 * snap + 6 * fall, Math.PI / 2, 0);
}
function poseSharpen(t, u) {
  const c = W.lead; pencilsInPockets(c, false);
  const yaw = Math.PI / 2;   // facing +x (the wall)
  stand(c, W.shM.clone().add(M(-0.52, 0, 0)).setY(0), yaw);
  c.torso.rotation.x = 0.04; c.neck.rotation.x = 0.1;
  const turn = (t - T.l2) * 9;
  W.sharp.userData.turn(turn);
  W.sharp.updateMatrixWorld(true);
  const knob = W.sharp.userData.crank.localToWorld(W.sharp.userData.handle.clone());
  reach(c, W.rightSide, knob, v3(0.4, -1, 0.5), 1);
  // the baguette in the left hand, its point in the dial's mouth, turning; the point grows sharp; crumbs fly
  const prog = smooth(T.l2 + 0.1, T.post - 0.15, t), mouth = W.sharp.children[0].localToWorld(v3(-0.085, 0, 0.075)), dir = v3(0, 0, 1);
  W.bag.visible = true; const bl = W.bagLen * S;
  W.bag.position.copy(mouth).addScaledVector(dir, -bl * 0.5 - 0.02 * S - 0.05 * S * prog); W.bag.rotation.set(turn * 0.25, -Math.PI / 2, 0);
  W.bagPt.visible = true; W.bagPt.position.copy(mouth).addScaledVector(dir, -0.02 * S - 0.05 * S * prog); W.bagPt.rotation.set(0, -Math.PI / 2, 0); W.bagPt.userData.set(W.bagR * S, (0.02 + 0.08 * prog) * S);
  reach(c, W.leftSide, W.bag.position.clone().addScaledVector(dir, -bl * 0.2), v3(-0.3, -1, 0), 1);
  W.crumbs.update(t, T.l2 + 0.1, T.post - T.l2 - 0.2, mouth.clone().add(M(0, -0.03, -0.02)), v3(-0.2, 0.3, -0.5).normalize(), L('class', 0, 0, 0).y);
  face(c, 'focused', t);
}
function posePost(t, u) {
  const c = W.lead; const lf = W.lockerFront;
  stand(c, lf.clone().add(M(0.5, 0, 0.22)), -Math.PI / 2 - 0.35);
  W.lockerDoor(0);
  const k = smooth(T.post, T.until - 0.1, t), bl = W.bagLen * S;
  // the baguette (sharpened) slides point-first through the vent slots: clipped at the door's face
  W.bag.visible = true; W.bagPt.visible = true;
  const vent = lf.clone().add(M(0, qn('venty', 1.32), 0.0)), dx = v3(-1, 0, 0);
  const tip = vent.clone().addScaledVector(dx, (-0.1 + 1.0 * k) * S);
  W.bagPt.position.copy(tip).addScaledVector(dx, -0.1 * S); W.bagPt.rotation.set(0, Math.PI, 0); W.bagPt.userData.set(W.bagR * S, 0.1 * S);
  W.bag.position.copy(tip).addScaledVector(dx, -0.1 * S - bl * 0.5); W.bag.rotation.set(0, 0, 0);
  W.setBagClip(lf.x);
  const hold = W.bag.position.clone().addScaledVector(dx, -bl * 0.4);
  if (hold.x > lf.x + 0.12 * S) reach(c, W.leftSide, hold, v3(0.2, -1, 0.6), 1); else reach(c, W.leftSide, lf.clone().add(M(0.25, 1.2, 0.3)), v3(0.2, -1, 0.6), 1);
  face(c, 'focused', t); extrasHall(t);
}
function poseJanitor(t, u) {
  const c = W.lead, j = W.jan, lf = W.lockerFront;
  W.lockerDoor(smooth(T.until - 0.02, T.until + 0.28, t));
  stand(c, lf.clone().add(M(0.78, 0, 0.35)), -Math.PI / 2 - 0.35);
  stand(j, lf.clone().add(M(0.2, 0, -0.02)), Math.PI / 2 + 0.45);
  W.keys.visible = true; W.keys.position.copy(L2W(j, 0.17, 0.9, 0.06));
  const k = smooth(T.until + 0.25, T.hands + 0.15, t);
  const sp = lp3(L2W(j, 0, 0.85, 0.3), L2W(j, 0, 0.95, 0.62), k);
  swanAt(sp.clone().add(M(0, -0.25, 0)), Math.PI / 2 + 1.25, 0);
  reach(j, W.leftSide, sp.clone().add(M(0, 0.0, 0.16)), v3(0.4, -1, 0), 1); reach(j, W.rightSide, sp.clone().add(M(0, 0.0, -0.16)), v3(-0.4, -1, 0), 1);
  face(c, 'surprised', t);
  const rk = smooth(T.hands, T.hands + 0.3, t); reach(c, W.rightSide, lp3(L2W(c, -0.15, 0.9, 0.3), sp.clone().add(M(0.05, 0, 0.18)), rk), v3(-0.2, -1, 0.3), 1);
  W.mop.visible = true; extrasHall(t);
}
// the swan: at a world point (its feet), a yaw, a lean (hiss)
function swanAt(p, yaw, lean = 0, s = 1) { const sw = W.swan; sw.visible = true; sw.position.copy(p); sw.rotation.set(0, yaw, 0); sw.userData.tilt.rotation.x = lean; sw.scale.setScalar(s); }
function poseCarry(t, u) {
  const c = W.lead, p = W.carryP(t);
  stand(c, p, 0); walkPose(c, (t - T.l3) * 7.5, 0.7);
  // the swan under the left arm: its body against the hip, head forward; the arm over its back
  const side = W.leftSide, sd = side === W.leftSide ? 1 : -1;
  const sp = L2W(c, sd * 0.3, 0.52, 0.02);
  swanAt(sp, 0, 0, 1);
  reach(c, side, L2W(c, sd * 0.3, 0.88, 0.16), v3(sd * 0.6, -0.4, -0.2), 1);
  face(c, 'smug', t);
  extrasCarry(t, p);
}
function poseFair(t, u) {
  swanAt(W.swanTable, -Math.PI / 2 + 0.25 + 0.0, 0);
  W.card.visible = true;
  const j = W.judge; stand(j, L('gym', 1.25, 0, -0.55), -0.75); W.clip.visible = true; const h = handOf(j, W.leftSide); reach(j, W.leftSide, L2W(j, 0.15, 1.0, 0.35), v3(0.3, -1, 0), 1); W.clip.position.copy(handOf(j, W.leftSide)); W.clip.rotation.set(-0.9, j.root.rotation.y, 0);
  face(j, 'skeptic', t); void h;
  const c = W.lead; stand(c, L('gym', -0.95, 0, -0.2), 0.55); face(c, 'smug', t); pencilsInPockets(c, false);
  extrasGym(t);
}
function poseErupt(t, u) {
  const k = smooth(T.l4, T.l4 + 0.25, t), hiss = Math.sin(clamp((t - T.l4) / 0.5) * Math.PI);
  swanAt(W.swanTable, -Math.PI / 2 + 0.25, -0.25 * hiss);
  W.card.visible = true; void k;
  const j = W.judge; stand(j, L('gym', 0.75, 0, -0.85), -1.2);
  const pin = smooth(T.wins - 0.1, T.wins + 0.35, t), chest = W.swanChest();
  reach(j, W.rightSide, lp3(L2W(j, -0.1, 1.0, 0.3), chest.clone().add(M(0.05, 0, 0.06)), pin), v3(-0.3, -1, 0.2), 1);
  W.ros.visible = true; if (pin < 0.98) { W.ros.position.copy(handOf(j, W.rightSide)); } else W.ros.position.copy(chest);
  W.ros.rotation.set(0, Math.PI / 2 - 0.4, 0);
  W.clip.visible = true; reach(j, W.leftSide, L2W(j, 0.2, 0.95, 0.3), v3(0.3, -1, 0), 1); W.clip.position.copy(handOf(j, W.leftSide)); W.clip.rotation.set(-0.9, j.root.rotation.y, 0);
  face(j, t > T.l4 + 0.3 ? 'shocked' : 'skeptic', t);
  extrasGym(t, true);
}
function suitUp(c) { W.tie.visible = true; }
function posePrincipal(t, u) {
  const c = W.leadS; sit(c, L('office', 0, 0, -1.5), 0, qn('oseat', 0.47) * S); suitUp(c);
  for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * 0.22, 0.8, 0.42), v3((s === W.leftSide ? 1 : -1) * 0.3, -1, 0), 1);
  face(c, 'smug', t);
  swanAt(W.cabTop, -0.4, 0);
}
function poseTuesday(t, u) {
  const c = W.leadS; suitUp(c);
  stand(c, L('office', 1.95, 0, -0.4), Math.PI / 2 - 0.45); c.neck.rotation.y = qn('tneck', -0.55);
  const rip = smooth(T.cancel + 0.05, T.cancel + 0.35, t), fly = Math.max(0, t - T.cancel - 0.35);
  const pg = W.cal.userData.page; pg.rotation.set(-1.4 * rip, 0, 0.3 * rip);
  pg.visible = fly < 0.6; pg.position.set(0, 0.175 + 0.6 * fly, 0.016 + 0.9 * fly);
  const grab = W.cal.children[0].localToWorld(v3(0.0, 0.17 - 0.3 * rip, 0.03 + 0.2 * rip));
  reach(c, W.leftSide, grab, v3(0.3, -1, 0.2), 1);
  face(c, 'smug', t);
  swanAt(W.cabTop, -0.4, 0);
}
function poseTuba(t, u) {
  const c = W.leadS; suitUp(c);
  stand(c, L('pa', -0.9, 0, -0.45), Math.PI / 2);
  const tb = W.tubaM; tb.visible = true; tb.position.copy(L2W(c, 0.0, qn('tuby', 0.8), 0.67)); tb.rotation.set(0, c.root.rotation.y, 0);
  const blow = smooth(T.announce + 0.1, T.announce + 0.3, t); c.torso.rotation.x = -0.08 * blow;
  W.tubaM.updateMatrixWorld(true);
  reach(c, W.rightSide, W.tubaM.localToWorld(W.tubaGrip.clone()), v3(-0.2, -1, 0.3), 1); reach(c, W.leftSide, W.tubaM.localToWorld(W.tubaGrip2.clone()), v3(0.3, -1, 0.2), 1);
  face(c, blow > 0.5 ? 'focused' : 'smug', t, 0.3, { closed: blow > 0.5 });
}
function poseSpeakers(t, u) { extrasHall(t, true); }
function poseDoor(t, u) {
  const cr = W.crush; const d = W.doorP;
  W.officeDoor(1);
  stand(cr, d.clone().add(M(0.15, 0, 0.0)), Math.PI / 2);
  const k = smooth(T.l6, T.l6 + 0.35, t), hold = L2W(cr, 0, 1.0, 0.42 + 0.06 * k);
  reach(cr, W.leftSide, hold.clone().add(M(0, 0, 0.05)), v3(0.3, -1, 0.3), 1); reach(cr, W.rightSide, hold.clone().add(M(0, 0, -0.05)), v3(-0.3, -1, 0.3), 1);
  W.pencil.visible = true; W.pencil.scale.setScalar(1.3); W.pencil.position.copy(hold).add(M(0, 0.07, 0)); W.pencil.rotation.set(0, 0, Math.PI / 2);
  W.hairBlown = 1; face(cr, 'shocked', t, 0.25);
}
function poseGlint(t, u) {
  const c = W.leadS; suitUp(c);
  stand(c, L('office', 0.35, 0, -0.05), Math.atan2(-0.5, 1.4));
  const k = smooth(T.l7, T.l7 + 0.4, t), top = L2W(c, -0.24, 1.22 + 0.12 * k, 0.3 + 0.05 * k);
  reach(c, W.rightSide, top, v3(-0.6, -0.4, 0.3), 1); c.neck.rotation.x = -0.12;
  W.pencil.visible = true; W.pencil.scale.setScalar(1.6); W.pencil.position.copy(handOf(c, W.rightSide)).add(M(0.0, 0.14, 0.04)); W.pencil.rotation.set(0, 0, Math.PI / 2 - 0.2);
  face(c, 'grin', t);
  swanAt(W.cabTop, -0.4, 0);
}
function poseDetention(t, u) {
  const cr = W.crush; deskSit(cr, W.detCrush, 0.06); face(cr, t > T.swan7 ? 'suspicious' : 'bored', t, 0.4);
  for (const s of [0, 1]) reach(cr, s, L2W(cr, (s === W.leftSide ? 1 : -1) * 0.18, 0.82, 0.38), v3((s === W.leftSide ? 1 : -1) * 0.3, -1, 0), 1);
  // the swan on the next desk's chair, staring at the crush
  const seat = W.detSwan.clone().add(M(0.05, DESK_Y + 0.005, -0.06));
  swanAt(seat, Math.PI / 2 + 0.3, 0); W.swan.updateMatrixWorld(true); W.swanHeadW = W.swanHead();
  cr.neck.rotation.y = smooth(T.swan7 - 0.2, T.swan7 + 0.2, t) * 0.5;
  W.chalkDet.visible = true;
}
// ---- extras (cameos): pupils in the classroom, the corridor, the fair's crowd
function extrasClass(t) { W.classV.forEach(({ v, p, yaw }, i) => { vPlace(v, p, yaw); v.body('idle', t + i); v.face({ eyes: blinkEyes(t, 3 + i) }); }); }
function extrasHall(t, ears = false) {
  W.hallV.forEach(({ v, a, b, ph }, i) => { const k = ((t * 0.12 + ph) % 1); vPlace(v, lp3(a, b, k), Math.atan2(b.x - a.x, b.z - a.z)); v.body('walk', t + i); v.face({ eyes: blinkEyes(t, 5 + i) }); });
  W.hallE.forEach(({ c, p, yaw }, i) => { stand(c, p, yaw); c.neck.rotation.y = 0.2 * Math.sin(t * 0.7 + i); if (ears) { for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.leftSide ? 1 : -1) * 0.12, 1.36, 0.02), v3((s === W.leftSide ? 1 : -1), 0, 0), 1); } });
}
function extrasCarry(t, p) {
  // pupils part as the lead comes down the corridor
  W.hallE.forEach(({ c }, i) => { const sd = i % 2 ? 1 : -1, zz = p.z + (2.0 + 1.6 * i) * S, near = smooth(3.2 * S, 0.8 * S, zz - p.z);
    stand(c, v3(p.x + sd * (0.35 + 0.7 * near) * S, p.y, zz), Math.PI + sd * 0.6 * near); c.neck.rotation.y = -sd * 0.5 * near; });
  W.hallV.forEach(({ v }, i) => { const sd = i % 2 ? -1 : 1, zz = p.z + (2.6 + 1.5 * i) * S, near = smooth(3.0 * S, 0.8 * S, zz - p.z);
    vPlace(v, v3(p.x + sd * (0.4 + 0.7 * near) * S, p.y, zz), Math.PI + sd * 0.8 * near); v.body('idle', t + i); v.face({ eyes: blinkEyes(t, 5 + i) }); });
}
function extrasGym(t, react = false) { W.gymV.forEach(({ v, p, yaw }, i) => { vPlace(v, p, yaw); v.body('idle', t + i * 0.7 + (react ? 0.3 * Math.sin(t * 9 + i) : 0)); v.face({ eyes: blinkEyes(t, 7 + i) }); }); }

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const det = ['detention', 'stare'].includes(W.shName);
  let env = det ? DETE : (ENVS[W.set] || HALLE);
  if (SHOTX[W.shName]) env = { ...env, exposure: env.exposure * SHOTX[W.shName] };
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: (det ? qn('kdet', 0.24) : (KEYS[W.set] ?? 0.16)) * (SHOTK[W.shName] ?? 1) });
  X.WIND.value = t;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) { c.root.visible = false; c.torso.rotation.set(0, 0, 0); }
  for (const v of W.villagers) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  W.blush.visible = false; W.tie.visible = false; W.hairBlown = 0; W.swanHeadW = null;
  W.chalkDet.visible = false; W.setBagClip(null); W.lockerDoor(0); W.officeDoor(0); W.dayK = 0;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) if (k === W.set) l.intensity = i * (det && k === 'class' ? 0.0 : 1);
  if (det) { W.detLamp.intensity = qn('dlamp', 120); }
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  // the crush's hair blown back at the door
  W.crushHair.forEach(({ o, r0 }) => { o.rotation.x = r0.x - 0.35 * W.hairBlown; });
  W.blush.userData.place?.();
  if (Q.get('lineup')) return lineup(t);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k); sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // the day skip outside the office window (Tuesday torn off): the sun sweeps, the sky goes to night and back
  if (W.shName === 'tuesday') { const r = t - T.cancel - 0.3; W.dayK = r > 0 && r < 0.9 ? Math.sin(Math.PI * r / 0.9) : 0; }
  W.offView.userData.set(W.dayK * 0.9); W.sunMul = 1 - 0.85 * W.dayK;
  if (W.set === 'office') { ctx.sun.intensity = env.sunI * W.sunMul; const a = W.dayK * 2.4; ctx.env = { ...env, sunDir: env.sunDir.clone().applyAxisAngle(v3(0, 1, 0), a) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = ['class', 'office', 'gym'].includes(W.set) ? RIM.warm : RIM.cool;
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1] * qn('rim', 1); W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, W.cast.filter((c) => c.root.visible).map((c) => c.avatar + ':' + c.root.position.toArray().map((x) => (x / S).toFixed(2)).join(',')).join(' '));
  // ---- VFX (vfxkit), each a pure function of t, set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  // dust motes in the sun (classroom, office)
  if (W.set === 'class' || W.set === 'office') { W.motes.visible = true; const c = sh.look.clone(); W.motes.update(t, c, [3.2, 2.0, 3.2], (p) => W.inSun(p)); }
  if (W.shName === 'sharpen') { W.crumbs.visible = true; }
  if (W.shName === 'principal') { const a = T.you4 - 0.05, cc = L2W(W.leadS, 0, 0.95, 0.1); W.popFx.update(t, a, cc, cam, 1.7); impactAt(a, cc, 2); shock(a, cc); }
  if (W.shName === 'erupt') { W.erupt.update(t, T.l4 + 0.12, W.eruptBase, 2.4); K.setImpactTargetWorldPos(im, W.eruptBase.clone().add(M(0, 1.2, 0)), cam); iu.uHeatHaze.value = qn('haze', 0.3) * K.remap(t, T.l4, T.l4 + 0.4); impactAt(T.l4 + 0.12, W.eruptBase.clone().add(M(0, 1, 0)), 3); }
  if (W.shName === 'tuesday') { iu.uColorWash.value = 0.25 * W.dayK; W.glints.update(t, T.cancel + 0.2, 0.9, (i) => W.cal.children[0].localToWorld(v3((hash(i) - 0.5) * 0.35, (hash(i + 1) - 0.3) * 0.5, 0.05)), 0.05); }
  if (W.shName === 'tuba') { const bell = W.tubaM.localToWorld(W.tubaBell.clone()); for (let k = 0; k < 3; k++) shock(T.announce + 0.15 + k * 0.22, bell, 0.05, 0.45); W.glints.update(t, T.announce + 0.12, 1.2, (i, q) => bell.clone().add(M((hash(i) - 0.5) * 0.3, (hash(i + 1) - 0.3) * 0.3 + 0.2 * q, 0.15 + 0.5 * q)), 0.06); }
  if (W.shName === 'speakers') { W.spk.forEach((s, i) => { s.o.userData.cone.position.z = (0.121 + 0.01 * Math.sin(t * 90 + i) * K.remap(t, T.tuba - 0.05, T.tuba + 0.1)) * 1; s.o.userData.cone.scale.setScalar(1 + 0.05 * Math.abs(Math.sin(t * 70 + i))); });
    for (let k = 0; k < 2; k++) shock(T.tuba + k * 0.3, W.spk[1].p, 0.06, 0.55); }
  if (W.shName === 'glint') { const tip = W.pencil.localToWorld(W.pencilTip.clone()); W.flare.update(t, T.have7 - 0.05, tip, 0.42); W.glints.update(t, T.have7 - 0.1, 1.2, (i) => tip.clone().add(M((hash(i) - 0.5) * 0.3, (hash(i + 1) - 0.5) * 0.3, 0.05)), 0.07); }
  if (W.shName === 'janitor') { W.glints.update(t, T.hands - 0.05, 0.8, (i) => W.swan.localToWorld(v3((hash(i) - 0.5) * 0.4, 0.2 + 0.4 * hash(i + 1), (hash(i + 2) - 0.5) * 0.3)), 0.05); }
  // the banner's letters blow out, papers fly
  W.banner.userData.letters.forEach(({ o, base }, i) => { const r = W.shName === 'speakers' ? Math.max(0, t - T.tuba - 0.05 - 0.04 * i) : 0; o.position.set(base.x + 0.4 * r * (hash(i) - 0.3), base.y - 1.6 * r * r + 0.6 * r, base.z + 2.2 * r); o.rotation.set(5 * r * hash(i + 1), 3 * r, 4 * r * (hash(i + 2) - 0.5)); });
  W.papers.forEach((pp, i) => { const r = W.shName === 'speakers' ? Math.max(0, t - T.tuba - 0.08 * i) : 0; pp.o.position.copy(pp.base).add(M(0.8 * r * (hash(i) - 0.5), 0.8 * r - 0.9 * r * r, 1.8 * r)); pp.o.rotation.set(-Math.PI / 2 + 4 * r * hash(i), 3 * r, 2 * r); });
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: W.set === 'gym' ? 45 : 25, captionsOff: T.end - 0.05 });
  return sh.name;
}

function lineup(t) {
  const [deg, seated] = Q.get('lineup').split(',');
  for (const v of W.villagers) v.root.visible = false; for (const o of W.props) o.visible = false;
  for (const s2 of Object.values(W.sets)) s2.visible = false; W.sets.teal.visible = true; applyEnv(ctx, TEALE); ctx.sky.mesh.visible = false;
  W.cast.forEach((c, i) => { const x = (i - (W.cast.length - 1) / 2) * 0.8; if (seated) sit(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg), 0.45 * S); else stand(c, L('teal', x, 0, 0), THREE.MathUtils.degToRad(+deg)); });
  W.tie.visible = true;
  W.scene.updateMatrixWorld(true); frame(ctx, t, { name: 'lineup', pos: L('teal', 0, 0.95, 6.4), look: L('teal', 0, 0.75, 0), fov: 46 }, { steady: true, captionsOff: 0 }); return 'lineup';
}

function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = (W.clipBoxes[W.shName] || []).concat(W.clipBoxes['*'] || []);
  const cast = [...W.cast.map((c) => [c.avatar.replace('farm_trend_', ''), c.root]), ['swan', W.swan], ...W.villagers.map((v, i) => ['v' + i, v.root])].filter(([, r]) => vis(r));
  for (const [id, r] of cast) {
    r.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO) return;
      const n = o.geometry.attributes.position.count, stp = Math.max(1, Math.floor(n / 2500));
      for (let i = 0; i < n; i += stp) { o.getVertexPosition(i, p); if (o.isSkinnedMesh) o.applyBoneTransform(i, p); p.applyMatrix4(o.matrixWorld);
        if (p.y < L(W.set, 0, 0, 0).y - 0.06) note(id + '/ground', -p.y, o);
        for (const b of boxes) { if (b.skip && b.skip.includes(id)) continue; if (p.x > b.lo.x && p.x < b.hi.x && p.y > b.lo.y && p.y < b.hi.y && p.z > b.lo.z && p.z < b.hi.z) note(id + '/' + b.name, Math.min(p.x - b.lo.x, b.hi.x - p.x, p.y - b.lo.y, b.hi.y - p.y, p.z - b.lo.z, b.hi.z - p.z), o); } } });
  }
  Object.entries(worst).forEach(([k, [d, n]]) => out.push(`${k}:${(d / S).toFixed(2)}m(${n})`));
  console.warn('CLIP', t.toFixed(2), W.shName, out.length ? out.join(' ') : 'none');
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'nervous', 'cute', 'happy', 'focused', 'surprised', 'smug', 'skeptic', 'shocked', 'grin', 'bored', 'suspicious']);
  const VIL = ['rosie', 'kiki', 'marshal', 'julian', 'lolly', 'punchy', 'bob', 'olivia', 'apollo', 'tangy', 'flora', 'raymond'];
  await loadVillagers(VIL);
  await loadPF(['school-wall-module-a09ccd', 'school-door-set-2523aa', 'locker-bank-1784b8', 'teaching-board-7ba611', 'wall-clock-0c555c', 'teacher-s-desk-381eeb',
    'wall-display-board-626293', 'exit-sign-aa48ad', 'trophy-cabinet-e963ac', 'wall-bars-2ab841', 'basketball-backboard-2624e9', 'folding-dining-table-7b68ce',
    'coat-peg-rail-5e07ae', 'fire-extinguisher-74d502', 'faculty-office-desk-a6575a', 'office-chair-7c9874', 'filing-cabinet-f8a251', 'mop-bucket-trolley-ed94e7',
    'pendant-strip-light-a7006f', 'ceiling-bay-module-9c0661', 'school-floor-tile-2da3a7', 'library-shelf-run-570904', 'pupil-backpack-d9b5fb', 'class-tv-trolley-2f9fa2',
    'potted-shrub-43bd21', 'exercise-book-stack-266d9d', 'classroom-globe-16a96e', 'ball-bin-3198fe', 'gym-floor-mat-d148b7']);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(AV.lead, true); W.leadS = mk(AV.lead, true); W.crush = mk(AV.crush, true); W.jan = mk(AV.jan, false); W.judge = mk(AV.judge, true);
  W.ex = [mk(AV.ex1, false), mk(AV.ex2, false)];
  U.skinGlow = 0.1;
  W.cast = [W.lead, W.leadS, W.crush, W.jan, W.judge, ...W.ex];
  // the lead's face mask off (the cartoon mouth must read: blush, grin)
  for (const c of [W.lead, W.leadS]) { let n = 0; c.root.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some((m) => /Mask/i.test((m.name || '') + ' ' + ((m.map && m.map.image && (m.map.image.currentSrc || m.map.image.src)) || '')))) { o.visible = false; n++; } }); console.warn('mask meshes hidden', n); }
  ownMats(W.leadS); if (await repaint(W.leadS, SUIT) < 3) console.warn('suit: few textures painted');
  ownMats(W.jan); if (await repaint(W.jan, OVERALL) < 3) console.warn('overalls: few textures painted');
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)} torso z ${(m.torso.max.z / S).toFixed(2)}`).join(' | '));
  W.crushHair = hairOf(W.crush).map(({ o }) => ({ o, r0: o.rotation.clone() }));
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {};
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
  W.popFx = fx(X.makePop()); W.glints = fx(X.makeGlints(16)); W.motes = fx(SC.motes(240)); W.flare = fx(SC.flare()); W.erupt = fx(SC.eruption());
  W.blast = fx(X.makePop());
  // ---- materials for rooms: two-tone school walls (a darker dado, a rail), plaster
  const wallTex = (top, dado) => T7.canvasTex(256, 768, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = dado; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, h * 0.615, w, 10); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wallM = (top, dado) => { const t = wallTex(top, dado); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
  // a wall of w metres (x across), h tall, with its texture repeated per metre
  const wallPlane = (k, mat, w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w * S, h * S); const m = mat.clone(); m.map = mat.map.clone(); m.map.repeat.set(w / 1.5, 1); m.map.needsUpdate = true; const p = new THREE.Mesh(g, m); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; p.castShadow = true; W.sets[k].add(p); return p; };
  const tiles = (k, x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) pfAt('school-floor-tile-2da3a7', k, x + 0.5, 0, z + 0.5); };
  const ceiling = (k, x0, x1, z0, z1, y = 3) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = pfAt('ceiling-bay-module-9c0661', k, x + 0.5, y - 3, z + 0.5); c.traverse((o) => { if (o.isMesh) o.castShadow = true; }); } };
  // the window modules: their dark panes are glass (no shadow, see-through)
  const glassify = (o) => { o.traverse((m) => { if (!m.isMesh) return; const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach((mt, i) => { const c = mt.color; if (c && c.r + c.g + c.b < 0.5) { const g = new THREE.MeshPhysicalMaterial({ color: '#bcd6e8', roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false }); if (Array.isArray(m.material)) m.material[i] = g; else m.material = g; m.castShadow = false; } }); }); return o; };

  // ---- CLASSROOM: 8 x 7 m, 3 m high; windows (with blinds) down the left wall, the sun through them; the board at the back
  { const k = 'class'; setG(k);
    tiles(k, -4, 4, -3.5, 3.5); ceiling(k, -4, 4, -3.5, 3.5);
    const wm = wallM('#e9e3d2', '#7f9c8a');
    wallPlane(k, wm, 8, 3, 0, 1.5, -3.5, 0); wallPlane(k, wm, 8, 3, 0, 1.5, 3.5, Math.PI); wallPlane(k, wm, 7, 3, 4, 1.5, 0, -Math.PI / 2);
    for (let z = -3; z <= 3; z++) { const w = glassify(pfAt('school-wall-module-a09ccd', k, -4, 0, z, { ry: Math.PI / 2 })); void w; if (Math.abs(z) <= 2) { const b = SC.blinds(0.78, 1.3, 24); b.position.copy(at(k, -3.86, 1.0, z)); b.rotation.y = Math.PI / 2; W.sets[k].add(b); } }
    const view = SC.windowView(9, 4, 'trees'); view.position.copy(at(k, -6.5, 1.6, 0)); view.rotation.y = Math.PI / 2; W.sets[k].add(view);
    pfAt('teaching-board-7ba611', k, 0, 0, -3.42); pfAt('wall-clock-0c555c', k, 2.4, 0, -3.44); pfAt('exit-sign-aa48ad', k, 3.3, 0.3, -3.45);
    pfAt('wall-display-board-626293', k, 3.93, 0.05, 2.2, { ry: -Math.PI / 2 });
    pfAt('school-door-set-2523aa', k, 3.9, 0, -2.6, { ry: -Math.PI / 2 }); pfAt('teacher-s-desk-381eeb', k, -1.8, 0, -2.5, { ry: 0.15 });
    pfAt('classroom-globe-16a96e', k, -1.5, 0.78, -2.45); pfAt('exercise-book-stack-266d9d', k, -2.1, 0.78, -2.5); pfAt('library-shelf-run-570904', k, 2.6, 0, 3.3, { ry: Math.PI }); pfAt('library-shelf-run-570904', k, -2.6, 0, 3.3, { ry: Math.PI });
    for (const [i, x, z] of [[0, 3.95, -1.1], [2, -3.95, 3.2], [3, 1.4, 3.45], [4, -1.4, 3.45]]) { const p = SC.poster(i); p.position.copy(at(k, x, 1.15, z)); p.rotation.y = x > 3.9 ? -Math.PI / 2 : x < -3.9 ? Math.PI / 2 : Math.PI; W.sets[k].add(p); }
    W.chalkDet = SC.chalk('DETENTION', 2.4, 0.6, 150); W.chalkDet.position.copy(at(k, 0, 1.55, -3.3)); W.sets[k].add(W.chalkDet);
    const ch2 = SC.chalk('Science fair: FRIDAY', 2.4, 0.4, 70); ch2.position.copy(at(k, 0.2, 1.15, -3.3)); W.sets[k].add(ch2);
    for (const x of [-2, 2]) pfAt('pendant-strip-light-a7006f', k, x, 0, -0.5, { ry: Math.PI / 2 });
    // desks: the Sketchfab desk + chair (its chair at local -x, the pupil facing +x) turned so pupils face the board (-z)
    const deskSrc = await X.loadModel('sf771_desk');
    W.desks = [];
    const COLS = [-2.95, -1.8, -0.6, 0.6, 1.8, 2.95], ROWS = [-1.5, -0.2, 1.1];
    for (const z of ROWS) for (const x of COLS) { const d = X.fitModel(deskSrc.clone(true), { size: 0.75 }); d.position.copy(at(k, x, 0, z)); d.rotation.y = Math.PI / 2; W.sets[k].add(d); W.desks.push(d); }
    { const d0 = W.desks[0]; d0.updateMatrixWorld(true); let cb = null; d0.traverse((o) => { if (o.name === 'ASIENTO1') cb = new THREE.Box3().setFromObject(o); });
      W.chairDZ = cb ? (cb.getCenter(v3()).z - d0.position.z) / S : 0.4; W.chairTop = cb ? cb.max.y / S : 0.4; SEAT_Y = W.chairTop; console.warn('chair offset (m)', W.chairDZ.toFixed(2), 'chair top', W.chairTop.toFixed(2), 'seat-desk', cb && cb.getCenter(v3()).sub(d0.position).divideScalar(S).toArray().map((x) => x.toFixed(2)).join(','), 'desk box', new THREE.Box3().setFromObject(d0).getCenter(v3()).sub(d0.position).divideScalar(S).toArray().map((x) => x.toFixed(2)).join(',')); }
    W.deskLead = at(k, COLS[2], 0, ROWS[0]); W.deskCrush = at(k, COLS[3], 0, ROWS[0]);
    W.detCrush = at(k, COLS[3], 0, ROWS[0]); W.detSwan = at(k, COLS[2], 0, ROWS[0]);
    pfAt('pupil-backpack-d9b5fb', k, COLS[1] + 0.3, 0, ROWS[1] + 0.45); pfAt('pupil-backpack-d9b5fb', k, COLS[4] - 0.3, 0, ROWS[2] + 0.45, { ry: 1 });
    // the crank sharpener on the right wall (its dial toward -z)
    W.sharp = SC.crankSharpener(); W.sharp.position.copy(at(k, 3.98, 1.05, 0.2)); W.sharp.rotation.y = -Math.PI / 2; W.sets[k].add(W.sharp); W.sharp.updateMatrixWorld(true);
    W.shM = W.sharp.localToWorld(v3(0, 0, 0.075 * S));
    // the sun: through the left windows; the room's own fill is the low hemisphere; the strip lights as soft practicals
    point(k, '#fff1dc', [0, 2.7, 0], qn('clp', 18), 9);
    W.detLamp = point(k, '#ffd9a8', [-0.5, 2.6, -1.2], 0, 7);
    W.inSun = (p) => { const l = p.clone().sub(at(k)).divideScalar(S); if (l.x < -3.9 || l.x > 4 || Math.abs(l.z) > 3.5) return 0; const s = W.set === 'office' ? 0 : 1; const d = v3(0.8, -0.52, -0.32).normalize(), tt = (-3.9 - l.x) / d.x, hy = l.y + tt * d.y, hz = l.z + tt * d.z; return s * (hy > 0.95 && hy < 2.25 && Math.abs(hz) < 2.4 ? 1 : 0); };
    W.classV = [['rosie', COLS[0], ROWS[0]], ['marshal', COLS[5], ROWS[0]], ['kiki', COLS[1], ROWS[2]], ['julian', COLS[4], ROWS[1]]].map(([id, x, z]) => ({ id, p: at(k, x, SEAT_Y, z + 0.32), yaw: Math.PI }));
  }
  // ---- TEAL backdrop
  { const k = 'teal'; setG(k); const b = T7.tealBackdrop(); b.position.copy(at(k)); W.sets[k].add(b); }

  // ---- CORRIDOR: 3.4 m wide, lockers down both walls (the Sketchfab coloured lockers, the hero locker that opens), strip lights,
  // PA speakers, the WELCOME BACK banner, posters, the exit at the far end
  { const k = 'hall'; setG(k);
    tiles(k, -2, 2, -16, 6); ceiling(k, -2, 2, -16, 6);
    const wm = wallM('#ece6d6', '#3f5c7a');
    wallPlane(k, wm, 22, 3, -1.75, 1.5, -5, Math.PI / 2); wallPlane(k, wm, 22, 3, 1.75, 1.5, -5, -Math.PI / 2); wallPlane(k, wm, 3.5, 3, 0, 1.5, -16, 0); wallPlane(k, wm, 3.5, 3, 0, 1.5, 6, Math.PI);
    pfAt('school-door-set-2523aa', k, 0, 0, -15.9); pfAt('exit-sign-aa48ad', k, 0, 0.25, -15.88);
    // the coloured lockers: each of the three cut out, set on the floor in a row (their doors toward +z), repeated
    const lsrc = await X.loadModel('sf771_lockers'); lsrc.updateMatrixWorld(true);
    const units = []; lsrc.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); units.push({ g, mat: o.material, w: g.boundingBox.max.x - g.boundingBox.min.x, d: g.boundingBox.max.z - g.boundingBox.min.z, h: g.boundingBox.max.y }); } });
    const LK = 1.8 / units[0].h; console.warn('locker units', units.map((u) => [u.w, u.d, u.h].map((x) => (x * LK).toFixed(2)).join('x')).join(' | '));
    const lockerRow = (x0, z0, z1, side) => { let z = z0, i = 0; while (z < z1) { const u = units[(i * 2 + (side > 0 ? 1 : 0)) % units.length], w = u.w * LK; if (z + w > z1) break;
        const m = new THREE.Mesh(u.g, u.mat); m.castShadow = m.receiveShadow = true; const gg = new THREE.Group(); gg.add(m); m.scale.setScalar(LK * S); gg.position.copy(at(k, x0, 0, z + w / 2)); gg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; W.sets[k].add(gg); z += w; i++; } };
    // the hero locker (Sketchfab "Metal School Lockers": a body and a door) on the left wall at z 0, its front toward +x
    const hsrc = await X.loadModel('sf771_lockers2'); hsrc.updateMatrixWorld(true); const hm = []; hsrc.traverse((o) => { if (o.isMesh) hm.push(o); });
    const bx = hm.map((o) => new THREE.Box3().setFromObject(o)), vol = (b) => { const s = b.getSize(v3()); return s.x * s.y * s.z; };
    const bi = vol(bx[0]) > vol(bx[1]) ? 0 : 1, B = bx[bi], D = bx[1 - bi], doorM = hm[1 - bi];
    const HK = 1.8 / (B.max.y - B.min.y);
    const hero = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(HK * S); hero.add(inner); inner.add(hsrc);
    hsrc.position.set(-B.max.x, -B.min.y, -(B.min.z + B.max.z) / 2);   // the body's front face at x 0
    // the door's hinge: the body's front edge on the door's side; it opens 90 degrees about y
    const hingeZ = Math.abs(D.max.z - B.max.z) < Math.abs(D.min.z - B.min.z) ? B.max.z : B.min.z;
    const piv = new THREE.Group(); piv.position.set(0, 0, (hingeZ - (B.min.z + B.max.z) / 2)); inner.add(piv);
    doorM.parent.remove(doorM); doorM.applyMatrix4(new THREE.Matrix4().makeTranslation(-B.max.x, -B.min.y, -(B.min.z + B.max.z) / 2)); doorM.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, -piv.position.z)); piv.add(doorM);
    const openAng = 0, sgn = hingeZ === B.max.z ? 1 : -1; void openAng;
    W.lockerDoor = (kk) => { piv.rotation.y = sgn * (Math.PI / 2) * (1 - kk) * -1 * qn('dsg', 1); };
    hero.position.copy(at(k, -1.75, 0, 0)); W.sets[k].add(hero);
    W.heroW = (B.max.z - B.min.z) * HK; W.lockerFront = at(k, -1.75 + (B.max.x - B.min.x) * HK * 0 , 0, 0);
    console.warn('hero locker', ((B.max.x - B.min.x) * HK).toFixed(2), 'deep,', W.heroW.toFixed(2), 'wide; hinge side', sgn);
    lockerRow(-1.75 + 0.0, -15, -W.heroW / 2, -1); lockerRow(-1.75, W.heroW / 2, 6, -1);
    lockerRow(1.75, -15, 6, 1);
    W.lockerFront = at(k, -1.75 + (B.max.x - B.min.x) * HK, 0, 0);
    // the lockers stand out from the wall: their fronts at x = -1.75 + depth (left) and 1.75 - depth (right)
    // PA speakers high on the walls, the banner across, posters, a notice board, the fire extinguisher, a trophy cabinet
    W.spk = [];
    for (const [x, z, ry] of [[-1.72, -8, Math.PI / 2], [1.72, -3.2, -Math.PI / 2], [-1.72, 2.5, Math.PI / 2]]) { const s = SC.paSpeaker(); s.position.copy(at(k, x, 2.45, z)); s.rotation.y = ry; W.sets[k].add(s); s.updateMatrixWorld(true); W.spk.push({ o: s, p: s.localToWorld(v3(0, 0, 0.12 * S)) }); }
    W.banner = SC.letterBanner('WELCOME BACK', 3.2); W.banner.position.copy(at(k, 0, 2.55, -4.2)); W.sets[k].add(W.banner);
    for (const [i, x, z] of [[1, -1.72, -5.5], [3, 1.72, -6.5], [5, -1.72, -11.5], [0, 1.72, 3.5]]) { const p = SC.poster(i, 0.5, 0.7); p.position.copy(at(k, x, 2.0, z)); p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; W.sets[k].add(p); }
    for (let z = -14; z <= 4; z += 3) { pfAt('pendant-strip-light-a7006f', k, 0, 0.15, z, { ry: Math.PI / 2 }); }
    W.papers = []; { const ptx = T7.canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a9299'; for (let i = 0; i < 9; i++) c.fillRect(12, 20 + i * 14, w - 30 - 20 * hash(i), 4); });
      for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.21 * S, 0.28 * S), new THREE.MeshStandardMaterial({ map: ptx, roughness: 0.9, side: THREE.DoubleSide })); o.castShadow = true; const base = at(k, (hash(i) - 0.5) * 2.4, 0.01 + 0.004 * i, -3.5 - 3 * hash(i + 2)); o.position.copy(base); o.rotation.x = -Math.PI / 2; W.sets[k].add(o); W.papers.push({ o, base }); } }
    // the light: a shadowed key above the action under each strip light group, a soft fill down the corridor
    spot(k, '#fff3e2', [0.6, 2.85, 1.2], [-1.2, 0.9, 0], qn('hk', 190), { angle: 0.95 });
    spot(k, '#fff3e2', [0.0, 2.85, -6.5], [0, 0, -8], qn('hk2', 170), { angle: 1.1 });
    point(k, '#fff1dc', [0, 2.6, -12], 30, 10); point(k, '#fff1dc', [0, 2.6, 4], 26, 8);
    W.carryP = (t) => { const kk = clamp((t - T.l3) / Math.max(0.5, T.science - T.l3)); return at(k, 0.15, 0, -4.8 + 2.4 * kk); };
    W.mop = prop(pf('mop-bucket-trolley-ed94e7', {})); W.mop.position.copy(at(k, -1.35, 0, 1.05)); W.mop.rotation.y = 0.4;
  }
  W.keys = prop(T7.keys());

  // ---- GYM: 20 x 14 m, 7 m high; the court floor, wall bars, backboards, the science fair: tables, tri-folds, papier-mache volcanoes
  { const k = 'gym'; setG(k);
    const fl = SC.courtFloor(20, 14); fl.position.copy(at(k, 0, 0.001, 0)); W.sets[k].add(fl);
    const wm = wallM('#e6dcc6', '#a8834f');
    wallPlane(k, wm, 20, 7, 0, 3.5, -7, 0); wallPlane(k, wm, 20, 7, 0, 3.5, 7, Math.PI); wallPlane(k, wm, 14, 7, -10, 3.5, 0, Math.PI / 2); wallPlane(k, wm, 14, 7, 10, 3.5, 0, -Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.9 }), 20, 14, 0, 7, 0, Math.PI / 2);
    for (const x of [-6, -3, 3, 6]) pfAt('wall-bars-2ab841', k, x, 0, -6.9);
    pfAt('basketball-backboard-2624e9', k, -9.6, 0.4, 0, { ry: Math.PI / 2 }); pfAt('basketball-backboard-2624e9', k, 9.6, 0.4, 0, { ry: -Math.PI / 2 });
    pfAt('gym-floor-mat-d148b7', k, -7.5, 0, -5.8, { ry: 0.1 }); pfAt('ball-bin-3198fe', k, 7.8, 0, -5.9);
    const ban = T7.canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#1d3557'; c.fillRect(0, 0, w, h); c.fillStyle = '#f0b429'; c.font = '900 120px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCIENCE FAIR', w / 2, h / 2 + 6); });
    plane(k, new THREE.MeshStandardMaterial({ map: ban, roughness: 0.8 }), 6, 1.1, 0, 4.4, -6.95, 0);
    // the fair: two rows of folding tables, tri-folds, volcanoes; the swan's table in the middle of the front row
    const TF = ['VOLCANOES', 'LAVA LAB', 'ERUPTION!', 'MAGMA', 'ROCKS', 'VOLCANO 2'], COL = ['#d4483b', '#2f6f9e', '#e8703a', '#3f5c46', '#6b4a6b', '#f0b429'];
    let n = 0;
    for (const [z, xs] of [[-1.25, [-5.4, -2.7, 0, 2.7, 5.4]], [-4.4, [-4, -1.3, 1.3, 4]]]) for (const x of xs) { pfAt('folding-dining-table-7b68ce', k, x, 0, z);
      if (!(x === 0 && z === -1.25)) { const tf = SC.triFold(TF[n % 6], COL[n % 6], n); tf.position.copy(at(k, x - 0.2, 0.72, z - 0.45)); tf.scale.multiplyScalar(0.7); W.sets[k].add(tf);
        const vo = papierVolcano(n); vo.position.copy(at(k, x + 0.55, 0.72, z + 0.15)); W.sets[k].add(vo); }
      n++; }
    { const tf = SC.triFold('MY VOLCANO', '#d4483b', 9); tf.position.copy(at(k, -0.05, 0.72, -1.25 - 0.5)); tf.scale.multiplyScalar(0.62); W.sets[k].add(tf); }
    W.swanTable = at(k, 0.1, 0.72, -1.2);
    W.card = prop(SC.tentCard('VOLCANO')); W.card.position.copy(at(k, 0.15, 0.72, -0.72)); W.card.rotation.y = 0;
    W.eruptBase = at(k, 0.15, 0.0, -2.35);
    // floods: two shadowed spots from the roof, warm practicals
    spot(k, '#fff1dc', [2.5, 6.6, 3.0], [0, 0.6, -1.2], qn('gk', 2600), { angle: 0.7 });
    spot(k, '#ffe8cc', [-5, 6.6, -1], [-1, 0.4, -2.5], qn('gk2', 1300), { angle: 0.9, shadow: false });
    for (const x of [-6, 0, 6]) { const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * S, 0.45 * S, 0.3 * S, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.7, 1.5) })); lamp.position.copy(at(k, x, 6.6, 0)); W.sets[k].add(lamp); }
    W.gymV = [['punchy', -2.6, -0.2, 0.3], ['olivia', -3.2, 0.4, 0.6], ['bob', 2.5, -0.1, -0.5], ['apollo', 3.3, 0.6, -0.7], ['tangy', -1.6, -3.0, 0.2], ['flora', 1.9, -3.2, -0.3], ['raymond', 4.6, -2.8, -0.9]].map(([id, x, z, yaw]) => ({ id, p: at(k, x, 0, z), yaw }));
  }
  W.clip = prop(SC.clipboard()); W.ros = prop(SC.rosette());

  // ---- OFFICE: 5 x 4.5 m, a window with blinds behind the desk, the calendar beside it, the filing cabinet, the door on the left
  { const k = 'office'; setG(k);
    const fl = T7.groundPlane('plank', '#7e5a3c', 5, 4.5, { roughness: 0.55 }); fl.position.copy(at(k, 0, 0.002, 0)); W.sets[k].add(fl);
    const wm = wallM('#e2d6bf', '#6b4f3a');
    wallPlane(k, wm, 1.5, 2.9, -1.75, 1.45, -2.25, 0); wallPlane(k, wm, 1.5, 2.9, 1.75, 1.45, -2.25, 0);
    for (const x of [-0.5, 0.5]) glassify(pfAt('school-wall-module-a09ccd', k, x, 0, -2.25));
    for (const x of [-0.5, 0.5]) { const b = SC.blinds(0.78, 1.3, 24); b.position.copy(at(k, x, 1.0, -2.12)); W.sets[k].add(b); b.userData.setTilt(0.4); }
    W.offView = SC.windowView(7, 4, 'trees'); W.offView.position.copy(at(k, 0, 1.6, -4.2)); W.sets[k].add(W.offView);
    wallPlane(k, wm, 4.5, 2.9, 2.5, 1.45, 0, -Math.PI / 2); wallPlane(k, wm, 5, 2.9, 0, 1.45, 2.25, Math.PI);
    wallPlane(k, wm, 1.6, 2.9, -2.5, 1.45, -1.45, Math.PI / 2); wallPlane(k, wm, 1.2, 2.9, -2.5, 1.45, 1.65, Math.PI / 2); wallPlane(k, wm, 1.0, 0.8, -2.5, 2.5, 0.55, Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.9 }), 5, 4.5, 0, 2.9, 0, Math.PI / 2);
    // the door: the Polyfork school door, hinged so it opens into the room
    W.doorG = new THREE.Group(); const dr = pf('school-door-set-2523aa', {}); W.doorG.add(dr); dr.position.set(0.5 * S, 0, 0); W.doorG.position.copy(at(k, -2.5, 0, 0.05)); W.doorG.rotation.y = Math.PI / 2; W.sets[k].add(W.doorG);
    W.officeDoor = (kk) => { dr.rotation.y = -1.6 * kk; dr.position.set(0.5 * S * Math.cos(1.6 * kk), 0, 0.5 * S * Math.sin(1.6 * kk)); };
    W.doorP = at(k, -2.5, 0, 0.55);
    // the corridor outside the door (seen through it): floor tiles, a two-tone wall, a poster
    tiles(k, -5, -2.5, -1, 2); wallPlane(k, wallM('#ece6d6', '#3f5c7a'), 3.5, 2.9, -4.6, 1.45, 0.5, Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.9 }), 2.5, 3.5, -3.75, 2.9, 0.5, Math.PI / 2);
    { const p = SC.poster(5, 0.5, 0.7); p.position.copy(at(k, -4.58, 1.45, 0.7)); p.rotation.y = Math.PI / 2; W.sets[k].add(p); }
    point(k, '#fff1dc', [-3.6, 2.6, 0.5], 10, 5);
    pfAt('faculty-office-desk-a6575a', k, 0, 0, -0.75, { ry: Math.PI }); pfAt('office-chair-7c9874', k, 0, 0, -1.55);
    W.plate = SC.nameplate('PRINCIPAL'); W.plate.position.copy(at(k, 0.0, 0.76, -0.38)); W.sets[k].add(W.plate);
    pfAt('filing-cabinet-f8a251', k, 1.1, 0, -1.92); W.cabTop = at(k, 1.1, pfBox('filing-cabinet-f8a251').max.y, -1.92);
    pfAt('trophy-cabinet-e963ac', k, -1.85, 0, -2.0); pfAt('potted-shrub-43bd21', k, 2.15, 0, 1.6);
    W.cal = SC.dayCalendar(); W.cal.position.copy(at(k, 2.48, 1.5, -0.85)); W.cal.rotation.y = -Math.PI / 2; W.sets[k].add(W.cal); W.calP = at(k, 2.48, 1.5, -0.85);
    for (const [i, x] of [[1, -1.3], [4, 1.7]]) { const p = SC.poster(i, 0.42, 0.55); p.position.copy(at(k, x, 1.45, -2.24)); W.sets[k].add(p); }
    point(k, '#ffe9cc', [0.5, 2.6, 0.8], qn('olp', 14), 7);
  }
  // ---- PA ROOM: a small booth, acoustic foam, the desk and the microphone, ON AIR
  { const k = 'pa'; setG(k);
    const fl = T7.groundPlane('plank', '#5a4636', 4, 3.5, { roughness: 0.7 }); fl.position.copy(at(k, 0, 0.002, 0)); W.sets[k].add(fl);
    const foam = T7.canvasTex(256, 256, (c, w) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const g = c.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); const a = (x + y) % 2; g.addColorStop(0, a ? '#3a3f4a' : '#2a2e36'); g.addColorStop(1, a ? '#22262c' : '#3a3f48'); c.fillStyle = g; c.fillRect(x * 64, y * 64, 64, 64); } }); foam.wrapS = foam.wrapT = THREE.RepeatWrapping; foam.repeat.set(6, 4);
    const fm = new THREE.MeshStandardMaterial({ map: foam, roughness: 1 });
    plane(k, fm, 4, 2.6, 0, 1.3, -1.75, 0).rotation.set(0, 0, 0); { const a = plane(k, fm, 3.5, 2.6, -2, 1.3, 0, 0); a.rotation.set(0, Math.PI / 2, 0); const b = plane(k, fm, 3.5, 2.6, 2, 1.3, 0, 0); b.rotation.set(0, -Math.PI / 2, 0); }
    plane(k, new THREE.MeshStandardMaterial({ color: '#2a2e36', roughness: 0.95 }), 4, 3.5, 0, 2.6, 0, Math.PI / 2);
    pfAt('teacher-s-desk-381eeb', k, 0.85, 0, -0.5, { ry: -Math.PI / 2 });
    const micS = await X.loadModel('sf771_mic'); const ms = []; micS.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.slice(1).forEach((o) => { o.visible = false; });
    W.mic = X.fitModel(micS, { size: 0.5 }); W.mic.position.copy(at(k, 0.5, 0.78, -0.45)); W.mic.rotation.y = -Math.PI / 2; W.sets[k].add(W.mic);
    const oa = T7.canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#300'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff3a2a'; c.font = '900 64px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ON AIR', w / 2, h / 2 + 3); });
    const onair = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * S, 0.22 * S), new THREE.MeshBasicMaterial({ map: oa, color: new THREE.Color(1.6, 1.6, 1.6) })); onair.position.copy(at(k, 0.3, 2.1, -1.72)); W.sets[k].add(onair);
    point(k, '#ff4a3a', [0.3, 2.0, -1.4], 10, 4);
    spot(k, '#ffdcae', [1.4, 2.5, 1.2], [-0.2, 1.0, -0.3], qn('pk', 420), { angle: 0.8 });
  }

  // ---- props
  // the swan (Sketchfab museum scan): its stand hidden, head toward +z in a wrapper; a tilt pivot at the feet for the hiss
  { const src = await X.loadModel('sf771_swan'); const ms = []; src.traverse((o) => { if (o.isMesh) ms.push(o); });
    // cut away the museum stand: drop every triangle lying wholly in the bottom 7.5% (the disc); the legs end at its top
    src.updateMatrixWorld(true); const wp = v3(); let y0 = 1e9, y1 = -1e9;
    ms.forEach((o) => { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { wp.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); y0 = Math.min(y0, wp.y); y1 = Math.max(y1, wp.y); } });
    const thr = y0 + qn('swancut', 0.075) * (y1 - y0); let cut = 0;
    ms.forEach((o) => { const g = o.geometry, P = g.attributes.position, ys = new Float32Array(P.count); for (let i = 0; i < P.count; i++) ys[i] = wp.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y;
      const idx = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), keep = [];
      for (let i = 0; i < idx.length; i += 3) { if (Math.max(ys[idx[i]], ys[idx[i + 1]], ys[idx[i + 2]]) > thr) keep.push(idx[i], idx[i + 1], idx[i + 2]); else cut++; }
      g.setIndex(keep); g.computeBoundingBox(); g.computeBoundingSphere(); });
    console.warn('swan stand cut', cut, 'triangles');
    ms.forEach((o) => { const m = o.material; m.roughness = 0.85; m.metalness = 0; m.color.setScalar(qn('swanb', 1.25)); });
    const fit = X.fitModel(src, { size: SWAN_H }); fit.rotation.y = Math.PI / 2;   // head was toward -x: now +z
    const tilt = new THREE.Group(); tilt.add(fit); const sw = new THREE.Group(); sw.add(tilt); sw.userData.tilt = tilt; W.swan = prop(sw);
    W.swanHead = () => sw.localToWorld(v3(0, SWAN_H * 0.92 * S / sw.scale.x, 0.32 * S / sw.scale.x));
    W.swanChest = () => sw.localToWorld(v3(0, SWAN_H * 0.45 * S, 0.22 * S)); }
  // the baguette (long axis along x), its sharpened point, the clipping plane at the locker door
  { const src = await X.loadModel('sf771_baguette'); const g = alignLong(src, 0.62); g.traverse((o) => { if (o.isMesh) { o.material.roughness = 0.7; } });
    W.bagLen = 0.62; W.bagR = g.userData.size.y / 2 * 0.9;
    const holder = new THREE.Group(); holder.add(g); g.position.set(0, -g.userData.size.y / 2 * S, 0); W.bag = prop(holder); holder.rotation.order = 'YXZ';
    let bm = null; g.traverse((o) => { if (o.isMesh && !bm) bm = o.material; });
    W.bagPt = prop(SC.breadPoint(bm.clone())); W.bagPt.rotation.order = 'YXZ';
    const plane = new THREE.Plane(v3(1, 0, 0), 0); const mats = []; [W.bag, W.bagPt].forEach((o) => o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); mats.push(m.material); } }));
    W.setBagClip = (x) => { mats.forEach((m) => { const want = x === null ? [] : [plane]; if (m.clippingPlanes?.length !== want.length) { m.clippingPlanes = want; m.needsUpdate = true; } }); if (x !== null) plane.constant = -x; }; }
  W.crumbs = prop(SC.crumbs(110));
  // pencils: the hero pencil (Sketchfab), the snapped halves, the pocket pencils
  { const src = await X.loadModel('sf771_pencil'); src.traverse((o) => { if (o.isMesh) { o.material.roughness = 0.55; } });
    const mkP = (len) => { const g = alignLong(src.clone(true), len); const h = new THREE.Group(); h.add(g); g.position.x = -len / 2 * S; return h; };
    W.pencil = prop(mkP(0.19)); W.pencilTip = v3(0.095 * S, 0, 0);
    W.pencilA = prop(mkP(0.1)); W.pencilB = prop(mkP(0.09));
    // three pencils in the shirt pocket, one behind the ear, two in the back pockets (attached to the bones in the rest pose)
    const c = W.lead, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const front = m.torso.max.z; W.pockets = [];
    for (const [x, y, z, rx, rz, b] of [[0.09, 1.08, front / S + 0.0, -0.1, 0.08, 't'], [0.11, 1.09, front / S + 0.0, -0.12, -0.05, 't'], [0.13, 1.07, front / S, -0.05, 0.15, 't'],
      [-0.1, 1.42, 0.02, 0.2, 1.35, 'h'], [0.12, 0.78, -front / S + 0.0, 0.2, 0.1, 't'], [-0.12, 0.79, -front / S, 0.1, -0.15, 't']]) {
      const p = mkP(0.19); p.rotation.set(rx, 0, Math.PI / 2 + rz); const wp = v3(x * W.sx * S, y * S, z * S);
      attachAt(c, b === 'h' ? c.head : c.torso, p, wp, p.quaternion.clone()); p.position.y += 0; W.pockets.push(p); p.traverse((o) => { if (o.isMesh) o.castShadow = true; }); } }
  // the tie on the principal's chest; the lead's blush
  { const c = W.leadS, m = W.m.get(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const tie = SC.tie(); attachAt(c, c.torso, tie, v3(0, (m.neckY / S - 0.06) * S, m.torso.max.z + 0.005 * S)); W.tie = tie; }
  { const c = W.lead, m = W.m.get(c); const bl = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ map: T7.softTex, color: '#ff6f8a', transparent: true, opacity: 0.55, depthWrite: false });
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.09 * S, 0.05 * S), mat); p.position.set(sd * 0.085 * S, 0, 0); bl.add(p); }
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const cy = (m.head.min.y + m.head.max.y) / 2 - 0.04 * S;
    attachAt(c, c.head, bl, v3(0, cy, m.head.max.z + 0.004 * S)); W.blush = bl; bl.userData.place = () => { mat.opacity = 0.55 * (bl.userData.k ?? 1); }; }
  // the tuba (Sketchfab): bell toward +x in the model; in a holder with the bell forward (+z), grips on the valves
  { const src = await X.loadModel('sf771_tuba'); src.traverse((o) => { if (o.isMesh) { const mt = o.material; mt.metalness = 1; mt.roughness = 0.28; mt.color = new THREE.Color('#e0b25a'); mt.map = null; mt.envMapIntensity = 1.4; mt.needsUpdate = true; } });
    const fit = X.fitModel(src, { size: 0.95, axis: 'x' }); fit.rotation.y = -Math.PI / 2; const h = new THREE.Group(); h.add(fit); W.tubaM = prop(h);
    W.tubaBell = v3(0, 0.27 * S, 0.47 * S); W.tubaGrip = v3(0, 0.1 * S, -0.3 * S); W.tubaGrip2 = v3(0, 0.02 * S, 0.12 * S); }
  W.sharpProp = null;
  // ---- extras: villagers (cameos) and two trendy pupils in the corridor
  const VH = W.m.get(W.lead).h * 0.78;
  const mv = (id) => { const v = makeVillager(id, { unit: VH }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); return v; };
  W.classV.forEach((e) => { e.v = mv(e.id); }); W.gymV.forEach((e) => { e.v = mv(e.id); });
  W.hallV = [['lolly', -0.7, -12, -0.8, 3, 0.1], ['bob', 0.9, 3, 0.8, -12, 0.55]].map(([id, x0, z0, x1, z1, ph]) => ({ v: mv(id + '') , a: L('hall', x0, 0, z0), b: L('hall', x1, 0, z1), ph }));
  W.hallE = [{ c: W.ex[0], p: L('hall', 0.8, 0, -2.3), yaw: -0.5 }, { c: W.ex[1], p: L('hall', -0.6, 0, -3.1), yaw: 0.6 }];
  W.villagers = [...W.classV.map((e) => e.v), ...W.gymV.map((e) => e.v), ...W.hallV.map((e) => e.v)];
  W.erupt.scale.setScalar(1);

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
    if (m.fragmentShader === src) console.warn('ep771: local tone patch did not apply'); m.needsUpdate = true; }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.clipBoxes = { '*': [] };
  W.shots = shots();
  window.__ep771 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, renderAt, 1.0, T);
}

// a papier-mache volcano: a lumpy lathe cone, painted brown with a red crater and dried "lava" runs (built per seed)
function papierVolcano(seed = 0) {
  const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(new THREE.Vector2(0.03 + 0.2 * Math.pow(1 - u, 1.25) + 0.035, u * 0.32)); }
  const geo = new THREE.LatheGeometry(pts, 40); const p = geo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), n = 1 + 0.08 * Math.sin(a * 7 + seed) * Math.sin(y * 31 + seed) + 0.05 * Math.sin(a * 13 + y * 17);
    p.setXYZ(i, Math.cos(a) * r * n, y, Math.sin(a) * r * n);
    const run = y > 0.12 && Math.sin(a * 5 + seed) > 0.72 && y > 0.32 - 0.6 * (Math.sin(a * 5 + seed) - 0.72) ; const top = y > 0.28;
    const c = new THREE.Color(top || run ? '#c8321e' : (Math.sin(a * 9 + y * 20) > 0.6 ? '#4e7a3a' : '#7a5232')); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const g = new THREE.Group(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.scale.setScalar(S); m.castShadow = m.receiveShadow = true; g.add(m);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.33 * S, 0.33 * S, 0.02 * S, 32), new THREE.MeshStandardMaterial({ color: '#6e8c5a', roughness: 0.9 })); base.position.y = 0.01 * S; base.receiveShadow = true; g.add(base);
  return g;
}
