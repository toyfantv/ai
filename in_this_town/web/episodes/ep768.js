// UNH-009 "Your Crush Doesn't Know You're His Hedge" (crash-sandbox stories/scripts/UNH-009_your_crush_doesnt_know_youre_his_hedge.md),
// ~60 s, 9:16, narrated by the house storyteller (episodes/ep768_your_crush_hedge.json). She rents the hedge outside her crush's house
// and lives in it, hires a seagull as a private eye (bread, mostly) and writes his horoscope; the hedge union evicts her; from the
// pavement she notices the lamp post across the road: it's him, since March, and the seagull bills them both.
// Sets and props: engine/hedge768.js (Polyfork Neighborhood + Open Plan kits). Timings come from the narration's word times.
// Colour vs mono (engine/colormono.js): the reveal (the lamp post in colour) and the dusk ending (her and the lamp's cone in colour).
// AAA VFX (engine/vfxkit): the trim's slash ribbons, the union seal, the eviction's leaf vortex, shockwave rings and impact frame.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, altiIndex } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, DUSK } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { installColorMono } from '../engine/colormono.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';
import * as H from '../engine/hedge768.js';

const { S, M, HEDGE_Z, LAMP, hash } = H;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const CLAR = +(Q.get('clar') || 0.12);       // the grade's clarity (0.3 drew pale rims on silhouettes: ep761)
const QS = 0.93;
const LEAD = 'farm_trend_kawaii_girl', CRUSH = 'farm_trend_street_boy';
// The kawaii girl's skirt is layered clothing the avatar export leaves out: her upper-leg textures are bare skin between
// the frilled hips and the striped stockings (the coordinator's check, 2026-11-29). Repaint those skin pixels as a
// lavender pleated skirt matching her hoodie, episode-local (as ep765's plaidBottoms; the shared avatar files untouched).
async function pastelSkirt(g) {
  const done = new Map(); let n = 0;
  const pleat = (x, y) => { const u = ((x % 18) + 18) % 18;
    return u < 2 ? [150, 134, 176] : u < 4 ? [172, 156, 198] : [198, 184, 222]; };
  const paint = async (tex) => {
    const src = tex.image && (tex.image.currentSrc || tex.image.src) || '';
    if (!/t_(LeftUpperLeg|RightUpperLeg)\.jpg/.test(src)) return null;
    if (done.has(src)) return done.get(src);
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
    const d = c2.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2];
      if (r > 150 && r - b > 35 && r - gg > 12 && gg - b > 8) {   // skin (#f2c8a8-ish)
        const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width), c = pleat(px, py);
        a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2];
      }
    }
    c2.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = tex.flipY;
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.needsUpdate = true;
    done.set(src, t); return t;
  };
  const meshes = []; g.root.traverse((o) => { if (o.isMesh && o.material && o.material.map) meshes.push(o); });
  for (const o of meshes) { const t = await paint(o.material.map); if (t) { o.material.map = t; o.material.needsUpdate = true; n++; } }
  if (n < 2) throw new Error('pastelSkirt: painted ' + n + ' meshes (expected the two upper legs)');
  console.warn('pastel skirt on ' + n + ' meshes');
}
const HEDGE_H = 1.6;                          // the kit hedge's height: its flat top just over her hair; the bunny ears poke out
const KX = M(-300, 0, 0);                     // the newspaper office, far west of the street

// ---- light: a bright morning street, warm interiors, the dusk ending
const DAYE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#cfe6ff', hemiGround: '#6c8a4e' }),
  sunDir: v3(0.45, 0.75, -0.6), sunI: 3.0, sunDisc: 0, hemiI: 0.9, amb: 0.14, envI: 0.45, exposure: 1.0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.04,
  clarity: CLAR, bounce: 0.45, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const INE = { ...DAYE, ...P({ hemiSky: '#ffe9d0', hemiGround: '#7a5a40' }), hemiI: 0.55, amb: 0.1, sunI: 2.4 };
const DUSKE = { ...DUSK, ...P({ top: '#3a3f7a', horizon: '#ffa070', haze: '#c98f86', sunColor: '#ff9e6a', hemiSky: '#8a86b8', hemiGround: '#3a3440' }),
  sunDir: v3(-0.9, 0.12, 0.3), sunI: 1.1, sunDisc: 0, hemiI: 0.55, amb: 0.08, envI: 0.25, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.1, contrast: 1.05,
  clarity: CLAR, bounce: 0.2, fogNear: 500, fogFar: 3000, stars: 0, moon: 0, win: 0.9, lamp: 1.2 };

// ---- helpers (ep764's) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.6, 0.2)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS, b = c.J.fa * QS, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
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
  const all = new THREE.Box3().setFromObject(c.root);
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, h: all.max.y };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
const pulse = (t, a, d) => (t > a && t < a + d ? Math.sin(Math.PI * (t - a) / d) : 0);
// a walk cycle at phase ph (radians), amplitude a (0 stands)
function walkPose(c, ph, a = 1) {
  c.legs[0].rotation.x = 0.5 * a * Math.sin(ph); c.legs[1].rotation.x = -0.5 * a * Math.sin(ph);
  c.knee[0].rotation.x = 0.55 * a * Math.max(0, Math.sin(ph - 1.3)); c.knee[1].rotation.x = 0.55 * a * Math.max(0, -Math.sin(ph - 1.3));
  c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set((i ? 1 : -1) * 0.42 * a * Math.sin(ph), 0, (i ? -1 : 1) * 0.06 * W.sx); });
  c.elbow.forEach((e) => e.rotation.set(-0.25 * a - 0.1, 0, 0));
  c.hips.position.y = c.hipY + 0.05 * a * Math.abs(Math.cos(ph));
}
// along a polyline of world points: position and heading at distance s
function along(pts, s) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); if (s <= acc + d || i === pts.length - 1) { const u = clamp((s - acc) / d); const p = lp3(pts[i - 1], pts[i], u); return { p, yaw: Math.atan2(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z) }; } acc += d; }
  return { p: pts[0].clone(), yaw: 0 };
}
const plen = (pts) => pts.reduce((a, p, i) => a + (i ? p.distanceTo(pts[i - 1]) : 0), 0);

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = { end: ctx.dur, hedge1: wordT('hedge', 1), l1: L(1).start, mistake: wordT('mistake'), l2: L(2).start, budget: wordT('budget'),
    l3: L(3).start, rent: wordT('rent'), l4: L(4).start, apples1: wordT('apples', 1), week: wordT('week'), l5: L(5).start, seven: wordT('seven'),
    l6: L(6).start, hands: wordT('hands'), l7: L(7).start, feelings: wordT('feelings'), l8: L(8).start, seagull1: wordT('seagull', 1), eye: wordT('eye'),
    l9: L(9).start, mostly: wordT('mostly'), l10: L(10).start, horoscope: wordT('horoscope'), l11: L(11).start, today: wordT('today'), sayhi: wordT('say', 2), l11e: L(11).end,
    l12: L(12).start, union: wordT('union'), nine2: wordT('nine', 2), l13: L(13).start, used: wordT('used'), l13e: L(13).end,
    l14: L(14).start, gone: wordT('gone'), l14e: L(14).end, l15: L(15).start, march: wordT('march'), l16: L(16).start, too: wordT('too'), l17: L(17).start, both: wordT('both'), bill: wordT('bill') };
  T.strokes = [T.l6 + 0.75, T.l6 + 1.1, T.l6 + 1.45];      // the three trim strokes (anticipation: shears up at l6)
  T.climax = T.l13e + 0.15;                                // the union rings, the seal lights
  T.hold = T.climax + 1.05;                                // one leaf falling, silence
  T.spit = T.climax + 1.75;                                // the impact frame, the spit-out
  T.land = T.spit + 0.85;
  T.reveal = T.l14e + 0.05;
  T.dusk = T.l17 - 0.05; T.click = T.l17 + 0.25;
  T.inv1 = T.bill - 0.55; T.inv2 = T.bill + 0.25;
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f, loc) => Sx.push({ name, t0: () => t0(), f, t1: () => 0, loc });
  const HZ = HEDGE_Z, F = () => W.faceP.clone(), Cr = () => W.crush.root.position.clone();
  // S1 frame 0: his garden, medium: he trims the top, her face in the leaves an inch from the blades, the lamp post across the road
  add('open', () => 0, (u) => ({ pos: M(-0.45 + 0.05 * u, 1.5, HZ - 3.3 + 0.2 * u), look: M(-0.7, 1.2, HZ), fov: 60 }), 'street');
  add('snip', () => T.hedge1 - 0.35, (u) => { const f = F(); return { pos: f.clone().add(M(-0.75, 0.08, -2.35 + 0.15 * u)), look: f.clone().add(M(-0.2, -0.12, 0)), fov: 52 }; }, 'street');
  // S2 her face, a leaf drifts past her eye; then wider: he hums along the hedge
  add('stare', () => T.l1, (u) => { const f = F(); return { pos: f.clone().add(M(0.3, 0.05, -2.2 + 0.2 * u)), look: f.clone().add(M(0, -0.18, 0)), fov: 50 }; }, 'street');
  add('along', () => T.mistake - 0.55, (u) => { const c = Cr(); return { pos: c.clone().add(M(-1.4, 1.45, -2.6)), look: c.clone().add(M(-0.2, 0.95, 0.5)), fov: 60 }; }, 'street');
  // S3 the neighbour: the cat watering her lawn, his wave; then the hedge rustles
  add('wave', () => T.l2, (u) => ({ pos: M(-3.5 - 0.3 * u, 1.7, HZ - 3.2), look: M(-8.6, 1.1, HZ - 1.6), fov: 60 }), 'street');
  add('rustle', () => T.budget - 0.5, (u) => { const f = F(); return { pos: f.clone().add(M(1.0, 0.1, -3.4 + 0.3 * u)), look: f.clone().add(M(0, -0.35, 0)), fov: 54 }; }, 'street');
  // S4 flashback (a warm wash): the pavement, the TO LET sign, the alpaca shows her the hedge like a flat
  add('fb1', () => T.l3 - 0.06, (u) => ({ pos: M(1.9 - 0.3 * u, 1.65, HZ + 4.6 - 0.3 * u), look: M(-0.1, 1.0, HZ + 0.6), fov: 62 }), 'flash');
  add('fb2', () => T.rent + 0.25, (u) => ({ pos: M(-0.4 + 0.2 * u, 1.4, HZ + 3.7 - 0.2 * u), look: M(0.0, 1.0, HZ + 1.1), fov: 60 }), 'flash');
  add('sign', () => T.l4, (u) => { const s = W.signP(); return { pos: s.clone().add(M(0.1, 0.0, 2.05 - 0.15 * u)), look: s.clone().add(M(0, -0.12, 0)), fov: 46 }; }, 'flash');
  add('bag', () => T.apples1 - 0.15, (u) => ({ pos: M(0.9, 1.3, HZ + 3.9 - 0.15 * u), look: M(-0.05, 0.9, HZ + 1.2), fov: 54 }), 'flash');
  add('stamp', () => T.week - 0.1, (u) => { const c = W.clipP(), y = W.alpaca.root.rotation.y, f = v3(Math.sin(y), 0, Math.cos(y)); return { pos: c.clone().add(M(0.05, 0.5, 1.0)), look: c.clone(), fov: 50 }; }, 'flash');
  // S5 present: the hose; she, soaked, eyes closed in bliss
  add('hose', () => T.l5, (u) => ({ pos: M(-3.4 + 0.2 * u, 1.5, HZ - 0.5), look: M(-0.6, 1.3, HZ - 1.0), fov: 60 }), 'street');
  add('soak', () => T.seven - 0.5, (u) => { const f = F(); return { pos: f.clone().add(M(0.45, 0.12, -1.9 + 0.12 * u)), look: f.clone().add(M(0, -0.08, 0)), fov: 50 }; }, 'street');
  // S6 the trim (VFX beat 1): shears up, three slash strokes, the cube round her ears, she glows
  add('trimA', () => T.l6, (u) => ({ pos: M(1.3 - 0.15 * u, 1.5, HZ - 3.6 + 0.2 * u), look: M(-0.6, 1.45, HZ - 0.3), fov: 62 }), 'street');
  add('trimB', () => T.strokes[0] - 0.12, (u, t) => { const a = -0.9 + 1.2 * easeInOut(u); return { pos: M(Math.sin(a) * 3.6, 2.6 - 0.3 * u, HZ - Math.cos(a) * 3.6), look: M(0, 1.5, HZ), fov: 56 }; }, 'street');
  add('glow', () => T.strokes[2] + 0.75, (u) => { const f = F(); return { pos: f.clone().add(M(-0.35, 0.35, -2.4 + 0.25 * u)), look: f.clone().add(M(0, 0.1, 0)), fov: 52 }; }, 'street');
  // S7 wide: he goes inside; the hedge rustles happily by itself
  add('inside', () => T.l7, (u) => ({ pos: M(-6.5 + 0.5 * u, 3.4, HZ + 1.0), look: M(0.8, 1.6, HZ - 3.4), fov: 60 }), 'street');
  add('happy', () => T.feelings - 0.35, (u) => ({ pos: M(-1.0, 1.4, HZ - 3.1 + 0.2 * u), look: M(0, 1.15, HZ), fov: 56 }), 'street');
  // S8 the private eye lands on the hedge, tips his hat, gets the camera
  add('gullIn', () => T.l8, (u) => ({ pos: M(-1.9, 1.5, HZ - 3.9 + 0.2 * u), look: M(0.15, 1.9, HZ), fov: 60 }), 'street');
  add('gullHat', () => T.eye - 0.2, (u) => { const g = W.gullTop(); return { pos: g.clone().add(M(-0.7, 0.05, -2.9 + 0.1 * u)), look: g.clone().add(M(0, -0.1, 0)), fov: 54 }; }, 'street');
  // S9 the polaroids: bread, bread, the elbow (the lamp post in it), the pile
  add('photos', () => T.l9, (u) => ({ pos: M(1.3, 0.6, HZ + 3.6 - 0.15 * u), look: M(0.35, 1.75, HZ + 0.3), fov: 66 }), 'street');
  add('elbow', () => T.l9 + 1.05, (u) => { const p = W.polaroidP(4); return { pos: p.clone().add(M(0.0, 0.42 - 0.04 * u, 0.12)), look: p.clone(), fov: 44 }; }, 'street');
  add('pile', () => T.mostly - 0.1, (u) => ({ pos: M(1.8, 1.0, HZ + 3.0 - 0.2 * u), look: M(0.2, 1.1, HZ + 0.4), fov: 58 }), 'street');
  // S10 the newspaper office: the editor slides her the typewriter and the STARS column; her hands on the keys
  add('office', () => T.l10, (u) => ({ pos: KX.clone().add(M(1.7 - 0.2 * u, 1.55, -1.9)), look: KX.clone().add(M(-0.3, 0.95, 0.2)), fov: 60 }), 'office');
  add('typing', () => T.horoscope - 0.1, (u) => { const p = W.typeP(); return { pos: p.clone().add(M(0.55, 0.42, 0.75 - 0.08 * u)), look: p.clone().add(M(0, 0.12, -0.05)), fov: 48 }; }, 'office');
  // S11 the kitchen: he reads the paper over cereal; the column; he lowers it, looks out
  add('kitchen', () => T.l11, (u) => ({ pos: W.KP(1.45, 1.4, 1.35 - 0.15 * u), look: W.KP(-0.05, 1.05, -0.4), fov: 56 }), 'kitchen');
  add('column', () => T.today - 0.05, (u) => { const n = W.paperP(); return { pos: n.clone().add(M(0.18, 0.06, -0.5 + 0.05 * u)), look: n.clone().add(M(0.1, 0.03, 0)), fov: 40 }; }, 'kitchen');
  add('lower', () => T.sayhi - 0.2, (u) => ({ pos: W.KP(1.2, 1.3, 1.6), look: W.KP(0.0, 1.15, -0.2), fov: 54 }), 'kitchen');
  // S12 silent: over his shoulder through the window at the hedge; the hedge stares back
  add('ots', () => T.l11e + 0.02, (u) => ({ pos: W.KP(0.25, 1.32, -1.05), look: M(0, 1.3, HZ), fov: 30 - 2 * u }), 'kitchen');
  add('back', () => T.l11e + 0.62, (u) => { const f = F(); return { pos: f.clone().add(M(0.0, 0.05, -2.0 + 0.2 * u)), look: f.clone().add(M(0, -0.05, 0)), fov: 46 }; }, 'street');
  // S13 the union: a long shot down the pavement (the crowd stacks up the frame); the ostrich steps aside
  add('march', () => T.l12, (u) => ({ pos: M(3.0, 2.2, -2.6), look: M(-9, 0.9, -4.6), fov: 40 }), 'street');
  add('ostrich', () => T.union + 0.35, (u) => ({ pos: M(-2.5, 1.4, -0.8), look: M(-8, 1.0, -4.0), fov: 56 }), 'street');
  // S14 the hard-hat hedge points its branch; her eyes widen
  add('point', () => T.l13, (u) => ({ pos: M(0.9 - 0.1 * u, 2.2, HZ - 3.8 + 0.25 * u), look: M(-0.1, 1.2, HZ - 0.4), fov: 58 }), 'street');
  add('widen', () => T.used - 0.1, (u) => { const f = F(); return { pos: f.clone().add(M(0.0, 0.02, -1.6 + 0.25 * easeInOut(u))), look: f.clone().add(M(0, -0.05, 0)), fov: 46 }; }, 'street');
  // S15 CLIMAX (silent): the ring and the seal (high, wide), one leaf falling, the spit-out, the leaf vortex down the street
  add('ring', () => T.climax, (u) => ({ pos: M(-1.6 + 0.6 * u, 5.2 - 0.5 * u, HZ - 6.0 + 0.4 * u), look: M(0, 0.6, HZ - 0.4), fov: 62 }), 'street');
  add('leaf1', () => T.hold, (u) => { const f = F(); return { pos: f.clone().add(M(0.2, 0.3, -1.45)), look: f.clone().add(M(0.05, 0.12, 0)), fov: 48 }; }, 'street');
  add('spit', () => T.spit - 0.04, (u) => ({ pos: M(-3.0 - 0.3 * u, 2.2, HZ + 5.0), look: M(0.1, 2.5 - 0.9 * u, HZ + 1.0 + 1.2 * u), fov: 60 }), 'street');
  add('heap', () => T.land + 0.35, (u) => { const s = W.seatP(); return { pos: s.clone().add(M(-1.6 + 0.4 * u, 1.35, 2.4)), look: s.clone().add(M(0, 0.6, 0.3)), fov: 58 }; }, 'street');
  // S16 the alpaca tears up the lease over her head
  add('tear', () => T.l14, (u) => { const s = W.seatP(); return { pos: s.clone().add(M(1.2, 1.5, 2.3 - 0.2 * u)), look: s.clone().add(M(0.2, 0.95, 0)), fov: 56 }; }, 'street');
  // S17 silent reveal (mono, the lamp post in colour): she looks up; push in on the lamp post's porthole, his face, a blink
  add('look', () => T.reveal, (u) => { const s = W.seatP(); return { pos: s.clone().add(M(-0.45, 1.0, 1.3)), look: s.clone().add(M(0, 0.82, 0)), fov: 50 }; }, 'street');
  add('push', () => T.reveal + 0.6, (u) => { const p = W.portP(); const k = easeInOut(u); return { pos: p.clone().add(M(-0.6 + 0.4 * k, -0.25, -4.2 + 2.6 * k)), look: p.clone(), fov: 42 }; }, 'street');
  // S18 medium on the lamp post: him in the costume, deadpan
  add('lamp', () => T.l15, (u) => { const p = W.portP(); return { pos: p.clone().add(M(-0.9, -0.35, -3.6 + 0.3 * u)), look: p.clone().add(M(0, -0.35, 0)), fov: 56 }; }, 'street');
  // S19 pull back past him: the corkboard in his front window; the gull lands on the lamp with a second camera
  add('pull', () => T.l16, (u) => { const k = easeInOut(u); return { pos: M(LAMP.x + 1.2 + 0.6 * k, 1.9 + 0.5 * k, LAMP.z + 2.2 + 3.0 * k), look: M(-0.4, 1.7, -10.5), fov: 58 }; }, 'street');
  // S20 dusk in one cut: the lamp clicks on, her alone in its cone; the invoices; they look at each other
  add('dusk', () => T.dusk, (u) => ({ pos: M(-1.2, 3.4, -9.4 + 0.3 * u), look: M(0.9, 1.6, 1.0), fov: 60 }), 'dusk');
  add('lap', () => T.inv1 - 0.15, (u) => { const s = W.seatP(); const l = W.lapP(); return { pos: l.clone().add(M(0.45, 0.55, 0.85)), look: l.clone(), fov: 50 }; }, 'dusk');
  add('lamphead', () => T.inv2 - 0.15, (u) => { const p = W.portP(); return { pos: p.clone().add(M(-1.0, 0.0, -2.1)), look: p.clone().add(M(0, 0.55, 0)), fov: 48 }; }, 'dusk');
  add('last', () => T.bill + 0.75, (u) => ({ pos: M(-1.2, 3.4, -9.1), look: M(0.9, 1.6, 1.0), fov: 60 }), 'dusk');
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const shotLoc = (name) => (W.shots.find((s) => s.name === name) || {}).loc;

// ---- the lead ----
function poseLead(t) {
  const c = W.lead, sh = W.shName, loc = W.loc;
  c.root.visible = true; setParent(c.root, W.scene); rs(c);
  let fc = 'neutral', closed = false;
  W.inHedge = false;
  if (loc === 'office') {
    // seated at the desk, hands on the typewriter keys
    const seat = W.officeSeat;
    c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.knee.forEach((k) => { k.rotation.x = Math.PI / 2; });
    c.root.position.set(seat.x, seat.y + W.mL.legT - W.mL.hip + 0.44, seat.z); c.root.rotation.y = Math.PI;
    c.torso.rotation.x = 0.12;
    const tp = W.typeKeys(), typing = t > T.horoscope - 0.25;
    for (const s of [0, 1]) { const off = v3((s ? -1 : 1) * 0.42 * W.sx, 0.1 + (typing ? 0.06 * Math.max(0, Math.sin(t * 26 + s * 2.2)) : 0), 0); reach(c, s, tp.clone().add(off), v3(0, -1, -0.3), 1); }
    c.neck.rotation.x = 0.28;
    fc = typing ? 'focused' : 'neutral';
  } else if (loc === 'flash') {
    // on the pavement in front of the hedge, beside the alpaca; she hands over the bell bag
    c.root.position.copy(M(0.55, 0, HEDGE_Z + 1.25)); c.root.rotation.y = -Math.PI / 2 + 0.3;
    armsDown(c);
    const give = smooth(T.apples1 - 0.1, T.apples1 + 0.35, t) * (1 - smooth(T.week + 0.1, T.week + 0.4, t));
    if (give > 0) reach(c, W.leftSide, lp3(handOf(c, W.leftSide), W.bagHand(), give), v3(0, -1, 0.5), 1);
    c.neck.rotation.x = 0.06; c.neck.rotation.y = t < T.rent ? 0.25 : 0;
    fc = t < T.rent + 0.4 ? 'neutral' : 'bored';
  } else if (loc === 'kitchen' && sh !== 'ots') { c.root.visible = false; }
  else if (t < T.spit) {
    // in the hedge: standing, facing his house (-z); her face just behind the hedge's skin
    W.inHedge = true;
    c.root.position.copy(W.hedgeRoot); c.root.rotation.y = Math.PI;
    c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, (i ? -1 : 1) * 0.02 * W.sx); });
    c.elbow.forEach((e) => e.rotation.set(-0.08, 0, 0));
    // the face: deadpan stares; bliss under the hose and after the trim; wide eyes at the union
    fc = 'neutral';
    if (t > T.l5 + 0.3 && t < T.l6 - 0.05) { fc = 'bliss768'; closed = false; }
    if (t > T.strokes[2] + 0.25 && t < T.l7 + 0.8) fc = 'bliss768';
    if (sh === 'happy' || (t > T.l7 + 0.8 && t < T.l8)) fc = 'glad768';
    if (t > T.today && t < T.l12) fc = 'neutral';
    if (t > T.used - 0.05) fc = t > T.climax + 0.3 ? 'shocked' : 'surprised';
    if (sh === 'wave' || sh === 'along') fc = 'lookleft';
    // a slow look after him as he hums along
    c.neck.rotation.y = sh === 'along' ? -0.15 : 0;
  } else if (t < T.land) {
    // the spit-out: up out of the top, a half turn, an arc over the pavement; rigid
    const k = clamp((t - T.spit) / (T.land - T.spit)), a = W.hedgeRoot, b = W.seatRoot;
    const p = lp3(a, b, easeInOut(k)); p.y = lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * 5.2 * S * 0.62 + (k < 0.15 ? 0 : 0);
    c.root.position.copy(p); c.root.rotation.set(-0.9 * Math.sin(Math.PI * k), Math.PI + Math.PI * easeInOut(k), 0.25 * Math.sin(2 * Math.PI * k));
    c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set(-2.6 * Math.sin(Math.PI * k), 0, (i ? -1 : 1) * 0.4 * W.sx); });
    c.legs.forEach((l, i) => { l.rotation.x = -1.4 * k * k + (i ? 0.2 : -0.2) * Math.sin(Math.PI * k); });
    fc = 'shocked';
  } else {
    // seated on the pavement, legs on the leaves, facing the road (+z)
    sitGround(c, t);
    fc = 'bored';
    if (t > T.reveal + 0.05) fc = t < T.l15 + 0.4 ? 'surprised' : 'neutral';
    if (t > T.dusk) fc = t > T.bill + 0.6 ? 'neutral' : 'bored';
    if (sh === 'tear') fc = 'bored';
  }
  c.root.updateMatrixWorld(true);
  face(c, fc, t, 0.2, { closed, noBlink: W.inHedge && (sh === 'stare' || sh === 'back' || sh === 'snip') });
}
function sitGround(c, t) {
  c.root.position.copy(W.seatRoot); c.root.rotation.set(0, 0, 0);
  c.legs.forEach((l, i) => { l.rotation.x = -Math.PI / 2 + W.legLift; l.rotation.z = (i ? -1 : 1) * 0.08; });
  const land = clamp((t - T.land) / 0.25), bump = (1 - land) * 0.12;
  c.torso.rotation.x = -0.05 - bump;
  // hands on the leaves beside her hips; the lap at the end (the invoice lands in it)
  const up = smooth(T.reveal + 0.05, T.reveal + 0.5, t) * (t < T.dusk ? 1 : 0.6);
  c.neck.rotation.x = -0.28 * up + (t > T.bill + 0.55 ? -0.1 : 0);
  c.neck.rotation.y = 0.14 * up;
  for (const s of [0, 1]) { const side = (s ? -1 : 1) * W.sx; reach(c, s, c.root.localToWorld(v3(side * 1.6, 0.55, 0.9)), v3(side, -0.2, -1), 1); }
}

// ---- the crush ----
function poseCrush(t) {
  const c = W.crush, sh = W.shName, loc = W.loc;
  c.root.visible = true; setParent(c.root, W.scene); rs(c);
  W.shears.visible = false; W.hose.visible = false; W.paper.visible = false; W.crushHair.forEach((m) => { m.visible = true; }); W.crushArmsShown(true);
  let fc = 'happy';
  const HZ = HEDGE_Z;
  if (loc === 'kitchen') {
    // seated at the table facing the window, the paper up, then lowered; he looks out
    const s = W.kSeat;
    c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.knee.forEach((k) => { k.rotation.x = Math.PI / 2; });
    c.root.position.set(s.x, s.y + W.mC.legT - W.mC.hip + 0.44, s.z); c.root.rotation.y = 0;
    const low = smooth(T.sayhi + 0.1, T.sayhi + 0.65, t);
    W.paper.visible = true;
    const pc = c.root.localToWorld(v3(0, lerp(4.35, 3.15, low), lerp(1.75, 1.95, low)));
    W.paper.position.copy(pc); W.paper.rotation.set(0.12 + 0.5 * low, Math.PI, 0);
    for (const s2 of [0, 1]) { const side = (s2 ? -1 : 1) * W.sx; reach(c, s2, W.paper.localToWorld(v3(side * 0.27 * S, -0.05 * S, 0)), v3(side * 0.6, -1, 0.2), 1); }
    c.neck.rotation.x = lerp(0.12, -0.02, low); c.neck.rotation.y = 0.0;
    fc = low > 0.5 ? (t > T.l11e ? 'neutral' : 'skeptic') : 'neutral';
  } else if (loc === 'street' && t < T.l7 + 2.2) {
    // the morning in the garden: trims (frame 0), hums along the hedge, waves at the cat, waters, trims again, goes in
    let p, yaw = 0, walk = 0, ph = 0;
    const trimAt = M(-1.15, 0, HZ - 1.0), TY = 1.15;
    if (t < T.l1 + 0.6) { p = trimAt; yaw = TY; }
    else if (t < T.l3) {   // hums along the hedge to the west boundary (to the cat), waves
      const a = T.l1 + 0.6, pts = [trimAt, M(-3.5, 0, HZ - 1.2), M(-6.6, 0, HZ - 1.5)], L = plen(pts), s = Math.min(L, (t - a) * 1.6 * S);
      const r = along(pts, s); p = r.p; yaw = s < L ? r.yaw : -Math.PI / 2 - 0.3; walk = s < L ? 1 : 0; ph = s / (0.55 * S) * Math.PI;
    } else if (t < T.l6 + 0.1) { p = M(-1.25, 0, HZ - 1.6); yaw = 0.35; }   // the hose
    else if (t < T.l7) { p = trimAt; yaw = TY; }
    else {                // goes inside (his door at x = 2.7)
      const a = T.l7 + 0.1, pts = [trimAt, M(-0.4, 0, HZ - 3.0), W.door], L = plen(pts), s = Math.min(L, (t - a) * 1.5 * S);
      const r = along(pts, s); p = r.p; yaw = r.yaw; walk = s < L ? 1 : 0; ph = s / (0.55 * S) * Math.PI;
      if (s >= L) c.root.visible = false;
    }
    c.root.position.copy(p); c.root.rotation.y = yaw;
    if (walk) walkPose(c, ph, walk); else armsDown(c);
    const trimming = t < T.l1 + 0.6 || (t > T.l6 - 0.1 && t < T.l7);
    if (trimming) {
      // the shears on the hedge's garden face just over her face, blades toward her (+x), snipping; the three strokes sweep
      // them across in front of him (the slash ribbons carry the size); then lowered
      W.shears.visible = true;
      let sp = M(-0.45, 1.45, HZ - 0.55), sry = Math.PI / 2, open = 0.5 + 0.5 * Math.sin(t * 9);
      if (t > T.l6 - 0.1) {
        const k = smooth(T.l6 - 0.1, T.l6 + 0.35, t); sp = lp3(sp, M(-0.75, 1.62, HZ - 0.62), k); sry = Math.PI / 2 - 0.45 * k; open = 0.9 * k;
        T.strokes.forEach((a, i) => { const u = clamp((t - a + 0.08) / 0.22); if (u > 0 && u < 1) { const f = i % 2 ? 1 - u : u; sp = M(lerp(-1.0, -0.3, f), lerp(1.72, 1.5, f), HZ - 0.58); sry = Math.PI / 2 + (i % 2 ? 0.35 : -0.35); open = Math.abs(Math.sin(u * Math.PI * 3)); } });
        if (t > T.strokes[2] + 0.2) { const k2 = smooth(T.strokes[2] + 0.2, T.strokes[2] + 0.6, t); sp = lp3(sp, M(-0.8, 0.95, HZ - 0.85), k2); sry = lerp(sry, TY, k2); open = 0; }
      }
      W.shears.position.copy(sp); W.shears.rotation.set(0, sry, 0); W.shears.open(open); W.shears.updateMatrixWorld(true);
      const [g0, g1] = W.shears.grips();
      reach(c, 0, W.sx > 0 ? g0 : g1, v3(0.6, -1, -0.2), 1); reach(c, 1, W.sx > 0 ? g1 : g0, v3(-0.6, -1, -0.2), 1);
      c.root.position.y += 0;
    }
    if (t > T.l2 - 0.1 && t < T.l3) {   // the wave over the fence
      const k = pulse(t, T.l2 + 0.5, 1.7);
      if (k > 0) { const hp = headP(c).add(v3(-0.4, 1.4, 0).applyAxisAngle(v3(0, 1, 0), yaw)); reach(c, W.rightSide, lp3(handOf(c, W.rightSide), hp.add(v3(0.35 * Math.sin(t * 14), 0, 0)), k), v3(0, -0.5, -1), 1); }
      c.neck.rotation.y = 0.2;
    }
    if (t >= T.l5 && t < T.l6 + 0.1) {   // the hose: nozzle in his hand, the stream onto the hedge top
      W.hose.visible = true;
      const hand = W.sx > 0 ? 0 : 1;
      const nz = c.root.localToWorld(v3(0.6 * W.sx, 2.95, 1.7));
      reach(c, hand, nz, v3(0.3, -1, 0), 1); reach(c, 1 - hand, nz.clone().add(v3(-0.35 * W.sx, -0.4, -0.3)), v3(-0.3, -1, 0), 1);
      const hn = handOf(c, hand), aim = M(-0.15, HEDGE_H + 0.05, HZ - 0.05);
      W.hose.nozzle.position.copy(hn); W.hose.nozzle.lookAt(aim);
      W.hose.setPath([M(-0.5, 0.35, -13.2), M(-0.9, 0.04, -11.2), M(-1.6, 0.04, HZ - 2.2), c.root.localToWorld(v3(0.4, 0.3, 0.3)), hn.clone().add(v3(0, -1.2, 0)), hn]);
      const n0 = W.hose.nozzle.localToWorld(v3(0, 0, 0.24 * S)), mid = n0.clone().lerp(aim, 0.5).add(v3(0, 0.55 * S, 0));
      W.hose.setWater([n0, mid, aim], t, t > T.l5 + 0.2);
      fc = 'happy'; c.neck.rotation.x = 0.1;
    }
    if (trimming) { fc = t < T.l1 ? 'happy' : 'focused'; c.neck.rotation.x = 0.22; }
    face(c, fc, t, 0.6); return;
  } else if (t >= T.reveal - 0.01 && (loc === 'street' || loc === 'dusk')) {
    // in the lamp-post costume: his face behind the porthole, hair off (inside), arms in
    W.crushHair.forEach((m) => { m.visible = false; }); W.crushArmsShown(false);
    setParent(c.root, W.lampC); c.root.position.set(0, 0, W.inCostZ); c.root.rotation.set(0, 0, 0);
    c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, (i ? -1 : 1) * 0.0); }); c.elbow.forEach((e) => e.rotation.set(-0.05, 0, 0));
    const blink = t > T.reveal + 1.0 && t < T.reveal + 1.14;
    c.root.updateMatrixWorld(true);
    c.setFace('bored', { blink: blink || (t > T.reveal + 1.2 && blinkAt(t, 0.9)) });
    return;
  } else { c.root.visible = false; return; }
}

// ---- villagers ----
function vPlace(v, p, yaw) { setParent(v.root, W.scene); v.root.position.copy(p); v.root.rotation.set(0, yaw, 0); v.root.visible = true; }
const bonePos = (v, name) => { const b = v.bones[name]; v.root.updateMatrixWorld(true); return b ? b.getWorldPosition(v3()) : v.root.getWorldPosition(v3()).add(v3(0, v.height * 0.5, 0)); };
function poseVillagers(t) {
  const sh = W.shName, loc = W.loc, HZ = HEDGE_Z;
  for (const v of [W.cat, W.alpaca, W.gull, W.editor, W.ostrich]) v.root.visible = false;
  for (const o of [W.can, W.clip, W.bag, W.lease, W.stampG, W.coat, W.hat, W.cam, W.cam2, W.apron, W.inv1, W.inv2]) o.visible = false;
  // the cat waters her lawn (the morning shots on the street)
  if (loc === 'street' && t < T.l3) {
    vPlace(W.cat, M(-12.2, 0, HZ - 2.2), Math.PI * 0.62);
    const wave = pulse(t, T.l2 + 0.6, 1.5) > 0.05;
    W.cat.body(wave ? 'wave' : 'idle', t); W.cat.fx({}); W.cat.face({ eyes: wave ? 'happy' : blinkEyes(t, 4) });
    W.can.visible = true; const w = bonePos(W.cat, 'Wrist_R'); W.can.position.copy(w).add(v3(0, -0.12 * S, 0)); W.can.rotation.set(0, W.cat.root.rotation.y, wave ? 0 : 0.55);
    W.canWater = !wave;
  } else W.canWater = false;
  // the letting agent: the flashback; and the eviction (tears the lease over her head)
  if (loc === 'flash') {
    vPlace(W.alpaca, M(-0.6, 0, HZ + 1.15), Math.PI * 0.45);
    const show = t < T.l4 + 0.2, stampN = t > T.week - 0.15;
    W.alpaca.body(show ? 'point' : stampN ? 'nod' : 'idle', show ? t - T.l3 : t); W.alpaca.fx({ turn: show ? -0.5 : 0 });
    W.alpaca.face({ eyes: blinkEyes(t, 6), talk: pulse(t, T.l3 + 0.3, 0.35) });
    W.clip.visible = true; W.placeClip(W.alpaca);
    W.lease.visible = true; W.lease.position.copy(W.clip.localToWorld(v3(0, 0.02 * S, 0.012 * S))); W.lease.quaternion.copy(W.clip.getWorldQuaternion(new THREE.Quaternion()));
    W.lease.material.map = t > W.stampHit ? W.texStamped : W.texLease;
    // the stamp: up, down on the lease, up
    if (t > T.week - 0.4) { W.stampG.visible = true; const k = t - W.stampHit, up = k < 0 ? smooth(-0.35, 0, k) * 0 + Math.max(0, -k) * 0.9 : smooth(0, 0.3, k) * 0.25;
      W.stampG.position.copy(W.clip.localToWorld(v3(0.03 * S, 0.035 * S + up * S, 0.02 * S))); W.stampG.quaternion.copy(W.clip.getWorldQuaternion(new THREE.Quaternion())); }
    // the bell bag: in her hand, then in the alpaca's
    if (t > T.apples1 - 0.2) { W.bag.visible = true; const k = smooth(T.apples1 + 0.25, T.apples1 + 0.6, t); const a = handOf(W.lead, W.leftSide).add(v3(0, -0.45, 0)), b = bonePos(W.alpaca, 'Wrist_L').add(v3(0, -0.5, 0)); W.bag.position.copy(lp3(a, b, k)); }
  }
  if ((loc === 'street') && t > T.l14 - 0.3 && t < T.reveal) {
    const s = W.seatP(); vPlace(W.alpaca, s.clone().add(M(0.75, 0, -0.35)), -Math.PI * 0.35);
    W.alpaca.root.position.y += 0.1; W.alpaca.body('shock', clamp(t - T.l14 - 0.3, 0, 0.6) * 0.5); W.alpaca.fx({}); W.alpaca.face({ eyes: 'half' });
  }
  // the private eye: lands on the hedge top, tips his hat, the camera; the polaroids; then the lamp
  if (loc === 'street' && t > T.l8 - 0.2 && t < T.l10) {
    const top = M(0.55, HEDGE_H + 0.02, HZ + 0.05), from = M(2.6, 4.6, HZ + 2.8), k = clamp((t - T.l8 + 0.1) / 1.1);
    const p = lp3(from, top, easeOut(k)); p.y += Math.sin(Math.PI * k) * 0.4 * S * (1 - k);
    vPlace(W.gull, p, k < 1 ? -2.4 : Math.PI * 0.85);
    const tip = pulse(t, T.eye - 0.1, 0.8);
    W.gull.body(k < 1 ? 'cheer' : tip > 0 ? 'wave' : 'idle', t * (k < 1 ? 2.2 : 1)); W.gull.fx({ lean: k < 1 ? 0.25 : 0 });
    W.gull.face({ eyes: tip > 0.3 ? 'half' : blinkEyes(t, 8), talk: pulse(t, T.seagull1, 0.3) });
    W.dressGull(tip);
    // the camera: up out of the leaves into his wings, then round his neck
    const rise = smooth(T.eye + 0.4, T.eye + 0.85, t);
    if (t > T.eye + 0.3) { W.cam.visible = true; const from2 = M(0.3, HEDGE_H - 0.05, HZ - 0.1), to2 = bonePos(W.gull, 'Spine_3').add(W.gullFwd().multiplyScalar(0.22 * S)).add(v3(0, -0.05 * S, 0));
      W.cam.position.copy(lp3(from2, to2, rise)); W.cam.position.y += Math.sin(Math.PI * rise) * 0.25 * S; W.cam.rotation.set(0, W.gull.root.rotation.y, 0);
      W.cam.userData.flash.material.emissiveIntensity = t > T.l9 ? (pulse(t % 0.45, 0.0, 0.08) * 6) : 0; }
  }
  if ((loc === 'street' || loc === 'dusk') && t > T.l16 - 0.1) {
    // on the lamp: lands on the lantern's cap; a second camera; drops the invoices
    const top = W.lampTop(), from = top.clone().add(M(3.0, 2.5, 2.0)), k = clamp((t - T.l16 - 0.3) / 1.0);
    const p = lp3(from, top, easeOut(k)); vPlace(W.gull, p, k < 1 ? -2.2 : -Math.PI * 0.75);
    W.gull.body(k < 1 ? 'cheer' : t > T.inv1 - 0.4 && t < T.inv2 + 0.4 ? 'point' : 'idle', t * (k < 1 ? 2.2 : 1)); W.gull.fx({});
    W.gull.face({ eyes: blinkEyes(t, 12) });
    W.dressGull(0); W.cam2.visible = true; W.cam2.position.copy(bonePos(W.gull, 'Spine_3').add(W.gullFwd().multiplyScalar(0.2 * S)).add(v3(0, -0.04 * S, 0))); W.cam2.rotation.set(0, W.gull.root.rotation.y, 0);
  }
  // the editor (office)
  if (loc === 'office') {
    vPlace(W.editor, KX.clone().add(M(-1.2, 0, -0.75)), Math.PI * 0.3);
    const slide = t < T.l10 + 1.2;
    W.editor.body(slide ? 'point' : 'idle', t - T.l10); W.editor.fx({ lean: slide ? 0.15 : 0 }); W.editor.face({ eyes: blinkEyes(t, 2) });
    W.apron.visible = true; W.placeApron();
  }
  // the ostrich jogs down the pavement and steps aside into the road for the union
  if (loc === 'street' && t > T.l12 - 0.1 && t < T.l13) {
    const k = clamp((t - T.l12) / (T.l13 - T.l12)), x = lerp(-3.5, -17, k), side = smooth(0.25, 0.5, k) * (1 - smooth(0.85, 1.0, k));
    vPlace(W.ostrich, M(x, 0.05, -4.4 + side * 2.4), -Math.PI / 2 + 0.6 * (smooth(0.2, 0.35, k) - smooth(0.5, 0.65, k)));
    W.ostrich.body('run', t); W.ostrich.fx({}); W.ostrich.face({ eyes: side > 0.3 ? 'wide' : blinkEyes(t, 3) });
  }
  // the invoices: one into her lap, one onto the lamp's head
  if (loc === 'dusk') {
    const lap = W.lapP(), head = W.lampTop().clone().add(M(0.15, -0.05, 0.1));
    for (const [o, at, to, i] of [[W.inv1, T.inv1, lap, 0], [W.inv2, T.inv2, head, 1]]) {
      if (t < at - 0.45) continue; o.visible = true;
      const k = clamp((t - at + 0.45) / 0.45), from = W.lampTop().clone().add(M(0.05, 0.35, 0));
      o.position.copy(lp3(from, to, easeIn2(k))); o.position.x += Math.sin(k * 9 + i) * 0.12 * S * (1 - k);
      o.rotation.set(-Math.PI / 2 + 0.5 * Math.sin(k * 7 + i) * (1 - k), i * 0.6, 0.4 * Math.sin(k * 5) * (1 - k));
    }
  }
}
const easeIn2 = (k) => k * k;

// ---- the hedges: her hedge's porthole, tufts, rustle; the union ----
function hedgeAt(t) {
  const hh = W.hh, loc = W.loc, sh = W.shName;
  const occupied = W.inHedge;
  // the porthole: her face (garden side) while she lives in it; a doorway on the pavement side in the flashback
  if (loc === 'flash') { hh.U.uHC.value.copy(M(0, 0.62, HEDGE_Z + 0.45)); hh.U.uHN.value.set(0, 0, 1); hh.U.uHR.value.set(0.42 * S, 0.62 * S); hh.U.uHD.value = 0.45 * S; hh.U.uHIn.value = 0.28; }
  else if (occupied) { hh.U.uHC.value.copy(W.holeC); hh.U.uHN.value.set(0, 0, -1); hh.U.uHR.value.set(W.holeR.x, W.holeR.y); hh.U.uHD.value = 0.42 * S; hh.U.uHIn.value = 0.3; }
  else hh.U.uHR.value.set(0.001, 0.001);
  hh.children[2].visible = occupied;   // the fringe of leaves round her face
  // shaggy until the trim; the strokes cut it a third at a time
  let cutK = 0; T.strokes.forEach((a, i) => { if (t > a) cutK = i + 1; });
  if (loc === 'flash' || t < T.l6) cutK = 0;
  hh.setTufts(cutK, W.earXZ);
  // the rustles: by "budget", all by itself after he goes in, the wiggle of joy
  let rz = 0, sy = 1;
  rz += 0.03 * Math.sin(t * 24) * pulse(t, T.budget - 0.3, 0.9);
  rz += 0.025 * Math.sin(t * 17) * (pulse(t, T.feelings - 0.6, 1.6) + pulse(t, T.l7 + 0.6, 1.0));
  sy += 0.03 * pulse(t, T.strokes[2] + 0.4, 0.5);
  if (t > T.climax && t < T.spit + 0.6) { const k = clamp((t - T.climax) / (T.spit - T.climax)); rz += 0.012 * Math.sin(t * 40) * k * (t < T.hold ? 1 : t < T.spit - 0.25 ? 0 : 1); sy += t > T.spit ? 0.18 * Math.exp(-(t - T.spit) * 5) * Math.sin((t - T.spit) * 30) : -0.06 * smooth(T.hold, T.spit, t); }
  hh.hedge.rotation.z = rz; hh.hedge.scale.set(S, S * sy, S);
  hh.updateMatrixWorld(true);
}
function unionAt(t) {
  const loc = W.loc, on = loc === 'street' && t > T.l12 - 0.1 && t < T.l14 + 1.0;
  W.union.forEach((u, i) => {
    u.visible = on; if (!on) return;
    let p, yaw, step = 0;
    if (t < T.l13) {   // marching east along the pavement, two abreast, toward camera
      const row = Math.floor(i / 2), col = i % 2, x = -9.5 - row * 2.0 + (t - T.l12) * 1.55 + (col ? 0.6 : 0);
      p = M(x, 0, -4.0 - col * 1.25); yaw = Math.PI / 2; step = (t - T.l12) * 1.55 / 0.7 * Math.PI;
    } else {           // in the garden, ringing hers (the last steps in), filing away after the eviction
      const R = W.ringPos[i], k = clamp((t - T.l13 + 0.3) / 1.6), a = R.clone().add(M(R.x > 0 ? 1.2 : -1.2, 0, R.z < HEDGE_Z * S ? -1.0 : 1.0));
      p = lp3(a, R, easeOut(k)); yaw = Math.atan2(-R.x, HEDGE_Z * S - R.z); step = k < 1 ? k * 6 : 0;
      if (i === 0 && t > T.l13 + 0.4) { p = R.clone(); step = 0; }
      if (t > T.spit + 0.9) { const k2 = clamp((t - T.spit - 0.9) / 1.6); const out = R.clone().add(M(R.x > 0 ? 3.2 : -3.2, 0, R.z < HEDGE_Z * S ? -1.6 : 1.4)); p = lp3(R, out, easeInOut(k2)); yaw = Math.atan2(out.x - R.x, out.z - R.z); step = k2 * 8; }
      if (t > T.spit && t < T.spit + 0.6) { const b = Math.exp(-(t - T.spit) * 6); p = p.clone().add(R.clone().sub(M(0, 0, HEDGE_Z)).setY(0).normalize().multiplyScalar(0.5 * S * (1 - b))); }
    }
    u.position.copy(p); u.position.y += 0.06 * S; u.rotation.set(0, yaw, 0);
    const f = u.userData.feet, bod = u.userData.body;
    f[0].rotation.x = 0.5 * Math.sin(step); f[1].rotation.x = -0.5 * Math.sin(step);
    bod.position.y = 0.04 * S * Math.abs(Math.sin(step)); bod.rotation.z = 0.05 * Math.sin(step + i);
    if (u.userData.sign) u.userData.sign.rotation.z = -0.08 + 0.06 * Math.sin(step * 0.5 + i);
  });
  // the hard hat's branch: points at hers
  const hb = W.union[0], tw = W.twig;
  tw.visible = on && t > T.l13 + 0.5;
  if (tw.visible) { const k = smooth(T.l13 + 0.5, T.l13 + 0.9, t) * (t > T.spit ? 1 - smooth(T.spit + 0.6, T.spit + 1.0, t) : 1); tw.position.copy(hb.position).add(v3(0, W.unionTop * 0.62, 0)); tw.lookAt(M(0, 1.45, HEDGE_Z - 0.4)); tw.scale.setScalar(Math.max(0.01, k)); }
}

// ---- leaves (shards, the drift past her eye, the falling leaf, the vortex, the aftermath) and puffs ----
function leavesAt(t) {
  const L = [], R = (i) => hash(i * 1.37 + 0.5), HZ = HEDGE_Z, loc = W.loc;
  if (loc === 'street' || loc === 'dusk') {
    // the drift past her eye
    if (t > T.l1 - 0.1 && t < T.mistake) { const k = (t - T.l1 + 0.1) / 1.9, f = W.faceP; L.push({ p: f.clone().add(M(-0.45 + 0.75 * k, 0.32 - 0.5 * k + 0.05 * Math.sin(k * 9), -0.1)), r: [k * 6, k * 3, k * 4], s: 1.1 }); }
    // the trim: leaf shards sprayed from each stroke, settling
    T.strokes.forEach((a, j) => { if (t < a || t > a + 2.2) return; for (let i = 0; i < 26; i++) { const n = j * 40 + i, age = t - a - R(n) * 0.08; if (age < 0) continue;
      const x0 = lerp(-1.6, 1.6, R(n + 1)) * (j % 2 ? -1 : 1), v = v3((R(n + 2) - 0.5) * 2.6, 1.6 + R(n + 3) * 2.2, (R(n + 4) - 0.5) * 2.6), g = 3.2;
      const y = HEDGE_H + 0.2 + v.y * age - 0.5 * g * age * age; if (y < 0.03) { L.push({ p: M(x0 + v.x * 0.5, 0.03, HZ + v.z * 0.5 + (R(n + 6) > 0.5 ? 0.6 : -0.6)), r: [Math.PI / 2, R(n) * 6, 0], s: 0.9, c: n }); continue; }
      L.push({ p: M(x0 + v.x * age * 0.5, y, HZ + v.z * age * 0.5), r: [age * 9 + n, age * 7, age * 5], s: 0.8 + R(n + 5) * 0.5, c: n }); } });
    // the hold: one leaf falling in silence in front of her face
    if (t > T.hold - 0.2 && t < T.spit) { const k = (t - T.hold + 0.2) / (T.spit - T.hold + 0.2), f = W.faceP; L.push({ p: f.clone().add(M(0.12 + 0.08 * Math.sin(k * 7), 0.55 - 0.75 * k, -0.18)), r: [Math.sin(k * 6) * 0.8, k * 2, Math.sin(k * 5)], s: 1.3, c: 1 }); }
    // the spit-out: a burst and a vortex of leaves that blows down the street (+x), then drifts down; some land round her
    if (t > T.spit && t < T.end) for (let i = 0; i < 260; i++) {
      const age = t - T.spit - R(i) * 0.15; if (age < 0) continue;
      const a0 = R(i + 1) * Math.PI * 2, r0 = 0.3 + R(i + 2) * 1.4, spin = 5 - age * 1.5, ang = a0 + Math.max(0, spin) * age * 1.2;
      const rad = (r0 + age * 2.4) * (1 + 0.3 * Math.sin(i)), drift = Math.max(0, age - 0.4) * (3 + R(i + 3) * 5);
      let y = 0.4 + R(i + 4) * 2.2 + age * 3.2 * Math.exp(-age * 0.8) - Math.max(0, age - 1.2) * (0.8 + R(i + 5) * 0.6);
      let p = M(Math.cos(ang) * rad + drift, y, HZ + Math.sin(ang) * rad * 0.7);
      if (y < 0.03) p.y = 0.03 * S;
      L.push({ p, r: [age * (4 + R(i) * 5), age * 3 + i, age * 2], s: 0.9 + R(i + 7) * 0.8, c: i });
    }
    // her heap: leaves round and under her legs on the pavement
    if (t > T.land - 0.1) for (let i = 0; i < 70; i++) { const a = R(i + 300) * 6.28, r = Math.sqrt(R(i + 301)) * 1.0; const drop = clamp((t - T.land + 0.1 - R(i) * 0.3) / 0.35); const s = W.seatRoot;
      L.push({ p: s.clone().add(M(Math.cos(a) * r * 0.9, 0.03 + (1 - drop) * 0.8, 0.35 + Math.sin(a) * r * 0.7)), r: [Math.PI / 2 + (R(i) - 0.5) * 0.5, a * 3, 0], s: 1.0, c: i }); }
    // the dusk: a few leaves drifting through the cone
    if (loc === 'dusk') for (let i = 0; i < 12; i++) { const k = ((t * 0.12 + R(i + 500)) % 1); L.push({ p: M(lerp(-1.5, 2.5, R(i + 501)), 3.0 - 3.0 * k, lerp(-4.5, 2.0, R(i + 502)) + Math.sin(k * 8 + i) * 0.3), r: [k * 6 + i, k * 4, k * 3], s: 1, c: i }); }
  }
  W.leaves.setList(L);
}
function puffs(t) {
  const list = [], R = (i) => hash(i * 2.31 + 0.7), HZ = HEDGE_Z;
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 3), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  if (W.loc === 'street') {
    // the hose: spray where it hits the hedge top
    if (t > T.l5 + 0.2 && t < T.l6) emit(T.l5 + 0.2, T.l6, 24, (t0, k) => ({ t0, pos: M(-0.15 + (R(k) - 0.5) * 0.5, HEDGE_H + 0.1, HZ + (R(k + 1) - 0.5) * 0.4), vel: v3((R(k + 2) - 0.5) * 6, 3 + R(k + 3) * 4, (R(k + 4) - 0.5) * 6), rise: -6, size: 0.5 + R(k + 5) * 0.5, grow: 1.4, dur: 0.6, color: '#eef8ff', alpha: 0.6 }));
    // the cat's watering can
    if (W.canWater) emit(T.l1, T.l3, 14, (t0, k) => ({ t0, pos: W.can.localToWorld(v3(0.55 * S, 0.0, 0)), vel: v3((R(k) - 0.5) * 1.5, -2, (R(k + 1) - 0.5) * 1.5), rise: -4, size: 0.3, grow: 1.2, dur: 0.5, color: '#eaf6ff', alpha: 0.5 }));
    // the eviction: a green-white puff out of the top
    if (t > T.spit) for (let j = 0; j < 30; j++) { const a = (j / 30) * Math.PI * 2; list.push({ t0: T.spit + R(j) * 0.06, pos: M(0, HEDGE_H * 0.7, HZ), vel: v3(Math.cos(a) * 9, 6 + R(j) * 6, Math.sin(a) * 7), rise: -2, size: 2.4 + R(j + 4) * 1.6, grow: 1.7, dur: 1.2 + R(j) * 0.5, color: j % 3 ? '#cfe9c4' : '#ffffff', alpha: 0.55 }); }
    // the landing: a soft puff
    if (t > T.land) for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; list.push({ t0: T.land, pos: W.seatRoot.clone().add(v3(0, 0.4, 1.2)), vel: v3(Math.cos(a) * 4, 1.2, Math.sin(a) * 4), rise: 0.3, size: 1.4, grow: 1.6, dur: 0.9, color: '#d9d4c8', alpha: 0.5 }); }
  }
  W.smoke.set(t, list);
}

// ---- props ----
function propsAt(t) {
  const loc = W.loc, sh = W.shName;
  // sets on / off
  const street = loc === 'street' || loc === 'flash' || loc === 'dusk' || loc === 'kitchen';
  W.street.group.visible = street; W.hh.visible = street; W.office.visible = loc === 'office'; W.kitchen.visible = loc === 'kitchen';
  W.street.house.visible = loc !== 'kitchen';
  W.toLet.visible = loc === 'flash';
  W.lampC.visible = street;
  W.kLight.intensity = loc === 'kitchen' ? 260 : 0; W.oLight.intensity = loc === 'office' ? 300 : 0; W.oFill.intensity = loc === 'office' ? 40 : 0; W.kFill.intensity = loc === 'kitchen' ? 40 : 0;
  // the lamp post: its porthole turns toward the hedge a little more each time we see it; facing her at the reveal
  const turn = t < T.l5 ? -1.35 : t < T.l7 ? -0.95 : t < T.l12 ? -0.6 : t < T.l14 ? -0.4 : 0;
  const toHer = Math.atan2(W.seatRoot.x - LAMP.x * S, W.seatRoot.z - LAMP.z * S);
  W.lampC.rotation.y = t >= T.reveal - 0.01 ? toHer : Math.PI + turn * 0.6;
  W.lampC.setPorthole(W.portR.x, W.portR.y);
  // the lamp lights at dusk
  const lit = loc === 'dusk' && t > T.click;
  W.lampC.userData.glassMat.emissiveIntensity = lit ? 3.2 : 0;
  W.spot.intensity = lit ? 2600 : 0; W.cone.visible = lit; W.bulb.intensity = lit ? 60 : 0;
  if (lit) { const k = clamp((t - T.click) / 0.12); W.spot.intensity *= k > 0.5 ? 1 : 0.4; W.cone.material.uniforms.uA.value = k > 0.5 ? 1 : 0.4; }
  { const lp = W.lampC.localToWorld(v3(0, W.lampC.userData.lampY, 0)), tg = W.seatRoot.clone().add(v3(0, 1.5, 0.6));
    W.spot.position.copy(lp); W.spot.target.position.copy(tg); W.bulb.position.copy(lp);
    W.cone.position.copy(lp); W.cone.lookAt(tg); const d = lp.distanceTo(tg); W.cone.scale.set(1, 1, d); }
  // the polaroids drop out of the camera and pile on the pavement
  W.polaroids.forEach((p, i) => {
    const t0 = T.l9 + 0.05 + i * 0.12; p.visible = loc === 'street' && t > t0 && t < T.l13;
    if (!p.visible) return;
    const k = clamp((t - t0) / 0.4), from = W.cam.visible ? W.cam.localToWorld(v3(0, -0.05 * S, 0.1 * S)) : M(0.6, HEDGE_H + 0.3, HEDGE_Z + 0.4);
    const to = W.pileP(i); p.position.copy(lp3(from, to, k)); p.position.y = lerp(from.y, to.y, k * k) + Math.sin(k * Math.PI) * 0.15 * S;
    p.rotation.set(0.0 + (1 - k) * Math.sin(i + k * 6) * 0.8, W.pileRot(i), (1 - k) * Math.cos(i * 3 + k * 5) * 0.6);
  });
  // the typewriter slides toward her
  if (loc === 'office') { const k = easeInOut(clamp((t - T.l10 - 0.2) / 0.9)); W.tw.position.copy(lp3(W.twFrom, W.twTo, k)); }
  // the kitchen: the cereal; the clock's tick needs nothing on screen
  // the torn lease over her head: two halves, then confetti onto her
  W.tornA.visible = W.tornB.visible = false; W.conf.count = 0;
  if (loc === 'street' && t > T.l14 - 0.2 && t < T.reveal) {
    const hand = bonePos(W.alpaca, 'Wrist_R'), hand2 = bonePos(W.alpaca, 'Wrist_L'), top = headP(W.lead).add(v3(0, 1.6, 0.3));
    const rip = smooth(T.l14 + 0.25, T.l14 + 0.6, t), conf = t > T.l14 + 0.75;
    if (!conf) { for (const [o, s] of [[W.tornA, -1], [W.tornB, 1]]) { o.visible = true; o.position.copy(top).add(v3(s * (0.12 + 0.5 * rip) * S * 0.5, 0, 0)); o.rotation.set(0, 0, s * 0.4 * rip); } }
    else {
      const n = 80, mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); W.conf.count = n;
      for (let i = 0; i < n; i++) { const age = t - T.l14 - 0.75, R = (j) => hash(i * 3.3 + j);
        const fall = Math.min(age * (0.9 + R(1) * 0.5), 1.0), p = top.clone().add(v3((R(2) - 0.5) * 2.4 + Math.sin(age * 4 + i) * 0.3, -fall * (top.y - W.seatRoot.y - (R(3) * 1.6 + 0.4)), (R(4) - 0.5) * 2.0));
        const landed = fall >= 1; mt.compose(p, q.setFromEuler(e.set(landed ? -Math.PI / 2 + 0.3 * R(5) : age * 8 + i, age * 5 * (landed ? 0 : 1) + i, 0)), v3(1, 1, 1)); W.conf.setMatrixAt(i, mt); }
      W.conf.instanceMatrix.needsUpdate = true;
    }
  }
  // the twig on her hood after the landing
  W.hoodTwig.visible = t > T.land && (loc === 'street' || loc === 'dusk');
  if (W.hoodTwig.visible) { const h = W.lead.head.localToWorld(v3(0.35, 1.25, -0.2)); W.hoodTwig.position.copy(h); W.hoodTwig.rotation.set(0.4, 0.8, 0.6); }
  // her leaf heap
  W.heap.visible = t > T.land - 0.05 && (loc === 'street' || loc === 'dusk');
  W.heap.scale.set(S * 1.3, S * 0.7 * smooth(T.land - 0.05, T.land + 0.15, t) + 0.001, S * 1.1);
}

// ---- colour vs mono ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (sh === 'look' || sh === 'push') { const k = smooth(T.reveal - 0.02, T.reveal + 0.2, t); return cm.set({ mono: k, contrast: 1.2, only: [W.lampC], keepSat: 1.25 }); }
  if (W.loc === 'dusk') { const k = smooth(T.click - 0.02, T.click + 0.25, t); return cm.set({ mono: k * 0.96, contrast: 1.15, only: [W.lead.root, W.cone, W.inv1], keepSat: 1.0 }); }
  return cm.set({ mono: 0 });
}

// ---- the clipping probe (clipchk=1): vertices of the cast inside the solid boxes we know: seats, the table, desk, the lamp
// costume's column (the crush must be inside it, the rest of the cast outside), the ground; prints "CLIP t shot who/what:depth"
function clipCheck(t) {
  const out = [], p = v3();
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const vs = (root, fn) => { root.traverse((o) => { if (!o.isMesh || !vis(o) || o.userData.noAO) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 2500)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); fn(p, o); } }); };
  const worst = {}; const note = (k, d, o) => { if (d > 0.02 && (!worst[k] || d > worst[k][0])) worst[k] = [d, o.name || o.parent?.name || '']; };
  const boxes = W.clipBoxes.filter((b) => b.on());
  const cast = [['lead', W.lead.root], ['crush', W.crush.root], ['alpaca', W.alpaca.root], ['gull', W.gull.root], ['cat', W.cat.root], ['editor', W.editor.root], ['ostrich', W.ostrich.root], ...W.union.map((u, i) => ['union' + i, u])].filter(([, r]) => vis(r));
  for (const [id, r] of cast) {
    vs(r, (q, o) => {
      if (q.y < -0.06) note(id + '/ground', -q.y, o);
      for (const b of boxes) { if (b.skip && b.skip.includes(id)) continue; const l = b.inv ? q.clone().applyMatrix4(b.inv) : q; if (l.x > b.lo.x && l.x < b.hi.x && l.y > b.lo.y && l.y < b.hi.y && l.z > b.lo.z && l.z < b.hi.z) note(id + '/' + b.name, Math.min(l.x - b.lo.x, b.hi.x - l.x, l.y - b.lo.y, b.hi.y - l.y, l.z - b.lo.z, b.hi.z - l.z), o); }
      // the crush in the costume: nothing of him outside its column / shaft
      if (id === 'crush' && W.crush.root.parent === W.lampC) { const l = W.lampC.worldToLocal(q.clone()); const r2 = Math.hypot(l.x, l.z), lim = W.costume.bodyR; if (r2 > lim - 0.03) note('crush/outsideCostume', r2 - lim + 0.03, o); }
      // anyone but the crush inside the costume
      if (id !== 'crush' && W.lampC.visible) { const l = W.lampC.worldToLocal(q.clone()); if (l.y > 0 && l.y < W.costume.topY && Math.hypot(l.x, l.z) < W.costume.bodyR * 1.3 - 0.05) note(id + '/costume', 0.1, o); }
    });
  }
  Object.entries(worst).forEach(([k, [d, n]]) => out.push(`${k}:${d.toFixed(2)}(${n})`));
  console.warn('CLIP', t.toFixed(2), W.shName, out.length ? out.join(' ') : 'none');
}

function renderAt(t) {
  let sh = shotAt(W.shots, t);
  W.shName = sh.name; W.loc = shotLoc(sh.name);
  applyEnv(ctx, W.loc === 'dusk' ? DUSKE : W.loc === 'office' || W.loc === 'kitchen' ? INE : DAYE);
  poseLead(t); poseCrush(t); poseVillagers(t); hedgeAt(t); unionAt(t); propsAt(t);
  { const hq = Q.get('hide'); if (hq) for (const k of hq.split(',')) { const o = W[k]; const r = o && (o.root || o); if (r) r.visible = false; } }
  W.scene.updateMatrixWorld(true);
  if (Q.get('clipchk')) clipCheck(t);
  if (Q.get('probe')) { const f = (o) => (o.root || o).getWorldPosition(v3()).divideScalar(S).toArray().map((x) => +x.toFixed(2)); console.warn('PROBE', t, W.shName, 'crush', f(W.crush), W.crush.root.visible, 'lead', f(W.lead), 'gull', f(W.gull), 'cat', f(W.cat)); }
  leavesAt(t); puffs(t);
  sh = shotAt(W.shots, t);
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k);
    sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  // the plate faces the shot's opening direction; dusk has its own plate
  { const s0 = W.shots.find((s) => s.name === W.shName), o = s0.f(0, s0.t0()), d = o.look.clone().sub(o.pos);
    const yaw = THREE.MathUtils.radToDeg(Math.atan2(d.x, -d.z));
    W.sky.setPlate(0, { ...(W.loc === 'dusk' ? W.plates.dusk : W.plates.day), yaw });
    W.sky.U.sky.value.set(W.loc === 'dusk' ? '#5b5a8a' : '#4d8fe0'); W.sky.U.time.value = t; }
  // the trim's slash ribbons, the union seal, the vortex and the shockwave rings
  W.slashes.forEach((m, i) => { const a = T.strokes[i], on = W.loc === 'street' && t > a - 0.06 && t < a + 0.4; m.visible = on;
    if (on) { const u = m.material.uniforms; u.uTime.value = t; u.uOpacity.value = K.pulseEnvelope(t, a - 0.06, a - 0.01, a + 0.12, a + 0.4); } });
  { const on = W.loc === 'street' && t > T.climax && t < T.spit + 2.4, s = W.seal; s.visible = on;
    if (on) { const k = smooth(T.climax, T.climax + 0.6, t) * (1 - smooth(T.spit + 0.8, T.spit + 2.4, t)); s.material.uniforms.uA.value = k * (t > T.spit && t < T.spit + 0.25 ? 1.8 : 1); s.material.uniforms.uT.value = t; s.scale.setScalar((5.2 + 0.3 * Math.sin(t * 3)) * S); }
    const ks = W.kseal; ks.visible = on; if (on) { ks.material.uniforms.uTime.value = t; ks.material.uniforms.uIntensity.value = 0.7 * smooth(T.climax + 0.2, T.climax + 0.8, t) * (1 - smooth(T.spit + 0.6, T.spit + 2.0, t)); } }
  { const v = W.vortex, u = v.material.uniforms, on = W.loc === 'street' && t > T.spit - 0.05 && t < T.spit + 1.8; v.visible = on;
    if (on) { const k = K.pulseEnvelope(t, T.spit - 0.05, T.spit + 0.1, T.spit + 0.9, T.spit + 1.8); u.uTime.value = t; u.uOpacity.value = k * 0.8; u.uDissolve.value = 1 - k; v.scale.setScalar((1.6 + 1.6 * k) * S); }
    W.rings.forEach((r, i) => { const a = T.spit + i * 0.12, k = K.remap(t, a, a + 1.0); r.visible = W.loc === 'street' && k > 0 && k < 1; if (r.visible) { r.position.copy(M(0, 0.06, HEDGE_Z)); r.scale.setScalar((1 + 9 * K.easeOutCubic(k)) * S); const ru = r.material.uniforms; ru.uTime.value = t; ru.uOpacity.value = (1 - k) * 0.85; } }); }
  colourAt(t, sh.name);
  // the optical post: the shockwave after the spit; the impact frame is a two-tone leaf (an overlay)
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  let flash = 0, flashColor = '#ffffff';
  if (sh.name === 'spit') { K.setImpactTargetWorldPos(im, M(0, 1.2, HEDGE_Z), ctx.camera); const sw = K.remap(t, T.spit + 2.5 / 60, T.spit + 0.75); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0;
    if (t >= T.spit && t < T.spit + 2.5 / 60) { flash = 1; flashColor = W.impactCSS; } }
  if (sh.name === 'trimB') { const near = T.strokes.some((a) => t > a && t < a + 0.05); if (near) { flash = 0.18; flashColor = '#f4fff0'; } }
  if (W.loc === 'dusk' && t > T.click && t < T.click + 0.06) { flash = 0.12; flashColor = '#ffe2b0'; }
  const tint = W.loc === 'flash' ? 'linear-gradient(rgba(255,206,140,0.20), rgba(255,170,110,0.22))' : '';
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.spit, 0.8, 1.4), sk(T.land, 0.25, 0.5));
  frame(ctx, t, sh, { steady: !['march', 'ostrich', 'spit', 'ring'].includes(sh.name) || t < 2.6, shake, flash, flashColor, tint, shadowSpan: W.loc === 'office' || W.loc === 'kitchen' ? 30 : 60, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep768', { look: 'pro', avatars: [LEAD, CRUSH] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'bored', 'surprised', 'shocked', 'happy', 'focused', 'skeptic', 'lookleft']);
  { const IX = altiIndex(); IX.presets.bliss768 = { brows: 4, closed: 3, mouth: 9 }; IX.presets.glad768 = { brows: 4, eyes: 1, mouth: 9 }; }
  await loadAlti(['bliss768', 'glad768']);
  await loadVillagers(['reese', 'gulliver', 'mable_able', 'rosie', 'phil']);
  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (av) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.lead = mk(LEAD); W.crush = mk(CRUSH); U.skinGlow = 0.1;
  await pastelSkirt(W.lead);
  W.mL = measure(W.lead); W.mC = measure(W.crush);
  { rs(W.lead); W.lead.root.position.set(0, 0, 0); W.lead.root.updateMatrixWorld(true); W.sx = Math.sign(W.lead.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;   // arms[0] is on +x (the avatar's left when facing +z) when sx > 0
  // head pieces: hair (the big mesh), the ears (the highest), the head box, the face
  const headMeshes = (c) => { const L = []; c.head.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); L.push({ o, b, n: o.geometry.attributes.position.count }); } }); return L; };
  const lh = headMeshes(W.lead), ch = headMeshes(W.crush);
  W.crushHair = ch.filter((m) => m.b.max.y - m.b.min.y > 1.2 || m.b.max.x - m.b.min.x > 1.6).map((m) => m.o);
  console.warn('lead head', lh.map((m) => `${m.n}:${m.b.min.y.toFixed(2)}-${m.b.max.y.toFixed(2)}`).join(' '), 'crush hair meshes', W.crushHair.length);
  const ears = lh.reduce((a, m) => (m.b.max.y > a.b.max.y ? m : a));
  const box = lh.filter((m) => m !== ears && m.n !== 841).reduce((a, m) => (m.b.max.y - m.b.min.y < a.b.max.y - a.b.min.y ? m : a));
  const hairFront = Math.max(...lh.filter((m) => m !== ears).map((m) => m.b.max.z));
  const faceY = (box.b.min.y + box.b.max.y) / 2;
  // ---- the street, her hedge ----
  W.street = await H.streetSet(scene, { hedgeH: HEDGE_H });
  W.hh = await H.herHedge(HEDGE_H); scene.add(W.hh);
  const hb = new THREE.Box3().setFromObject(W.hh.hedge); W.hb = hb;
  // her root: facing -z, her hair's front 0.05 m behind the hedge's garden face
  const inset = 0.17 * S;
  W.hedgeRoot = v3(0, 0, hb.min.z + inset + hairFront);
  W.faceP = v3(0, faceY, hb.min.z + inset + hairFront - 0.45);
  W.holeC = v3(0, faceY + 0.02, hb.min.z); W.holeR = new THREE.Vector2(0.8, 0.68);
  W.earXZ = [-0.33, 0.33].map((x) => ({ x: x / S, z: (W.hedgeRoot.z / S) - HEDGE_Z }));
  W.hh.setFringe(v3(0, faceY + 0.02, hb.min.z), v3(0, 0, -1), v3(0, 1, 0), W.holeR.x, W.holeR.y, 1);
  console.warn('hedge box', JSON.stringify(hb.min.toArray().map((x) => +(x / S).toFixed(2))), JSON.stringify(hb.max.toArray().map((x) => +(x / S).toFixed(2))), 'faceY', faceY.toFixed(2), 'hairFront', hairFront.toFixed(2));
  // where she lands: on the pavement in front of the hedge, facing the road
  W.legLift = 0.12;
  W.street.group.updateMatrixWorld(true);
  W.groundAt = (x, z) => { const ray = new THREE.Raycaster(v3(x, 60, z), v3(0, -1, 0)); const ms = []; W.street.group.traverse((o) => { if (o.isMesh && o !== W.street.lawn) ms.push(o); }); const h = ray.intersectObjects(ms, false)[0]; return h ? h.point.y : 0; };
  W.paveY = W.groundAt(M(0.25, 0, 0).x, M(0, 0, -4.15).z); console.warn('pavement y', (W.paveY / S).toFixed(3));
  W.seatRoot = M(0.25, 0, -4.15).add(v3(0, W.paveY + W.mL.legT - W.mL.hip + 0.02, 0));
  W.seatP = () => v3(W.seatRoot.x, W.paveY, W.seatRoot.z);
  W.lapP = () => v3(W.seatRoot.x, W.paveY + W.mL.legT + 0.35 * S, W.seatRoot.z + 0.33 * S);
  W.heap = await H.part('neighborhood', 'raked-leaf-pile', { leafPale: '#9cc87a', leafBright: '#6fa45c', leafMid: '#4e8148', leafRich: '#3f7040' }, { x: 0.25, z: -3.35, y: 0.04 });
  scene.add(W.heap);
  { const pal = [new THREE.Color('#3f7040'), new THREE.Color('#4e8148'), new THREE.Color('#6fa45c'), new THREE.Color('#8cbf6a')], c = new THREE.Color();
    W.heap.traverse((o) => { if (!o.isMesh) return; const ca = o.geometry.attributes.color; if (ca) { for (let i = 0; i < ca.count; i++) { c.fromBufferAttribute(ca, i); const l = c.r * 0.3 + c.g * 0.5 + c.b * 0.2; const k = pal[Math.min(3, Math.floor(l * 5))]; ca.setXYZ(i, k.r, k.g, k.b); } ca.needsUpdate = true; } else if (o.material?.color) o.material.color.set('#4e8148'); }); }
  // ---- the lamp-post costume across the road ----
  { const c = W.crush; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
    W.inCostZ = 0.3;
    // the column's radius: every vertex of him but the arms (hidden inside) and the hair (hidden), shifted forward by inCostZ
    const skip = new Set(); c.arms.forEach((a) => a.traverse((o) => skip.add(o))); W.crushHair.forEach((h) => h.traverse((o) => skip.add(o)));
    let R = 0, top = 0; const q = v3();
    c.root.traverse((o) => { if (!o.isMesh || skip.has(o)) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) { o.getVertexPosition(i, q); q.applyMatrix4(o.matrixWorld); R = Math.max(R, Math.hypot(q.x, q.z + W.inCostZ)); top = Math.max(top, q.y); } });
    const hd = ch.filter((m) => !W.crushHair.includes(m.o) && m.n !== 841), headBox = new THREE.Box3(); hd.forEach((m) => headBox.union(m.b));
    const shoulderY = c.neck.getWorldPosition(v3()).y + 0.02;
    W.costume = { bodyR: R + 0.1, shoulderY, headR: R + 0.1, faceY: (headBox.min.y + headBox.max.y) / 2 + 0.02, topY: top + 0.35 };
    console.warn('costume', JSON.stringify(W.costume));
    W.lampC = H.lampCostume(W.costume); W.lampC.position.copy(M(LAMP.x, 0.05, LAMP.z)); scene.add(W.lampC);
    W.portR = new THREE.Vector2(0.72, 0.64);
    W.portP = () => W.lampC.localToWorld(v3(0, W.costume.faceY, W.costume.bodyR));
    W.lampTop = () => W.lampC.localToWorld(v3(0, W.lampC.userData.lampY + 1.05, 0)); }
  W.crushArmsShown = (on) => W.crush.arms.forEach((a) => { a.visible = on; });
  // the dusk lamp: a warm spot onto her, a bulb, a visible cone (kept in colour)
  W.spot = new THREE.SpotLight('#ffdcae', 0, 60, 0.32, 0.55, 1.2); W.spot.castShadow = true; W.spot.shadow.mapSize.set(1024, 1024); W.spot.shadow.bias = -0.0004; scene.add(W.spot, W.spot.target);
  W.bulb = new THREE.PointLight('#ffd49a', 0, 14, 1.6); scene.add(W.bulb);
  { const g = new THREE.ConeGeometry(Math.tan(0.32), 1, 40, 1, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2);
    W.cone = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } },
      vertexShader: 'varying float vZ; varying vec3 vN, vV; void main(){ vZ = -position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vZ; varying vec3 vN, vV; uniform float uA; void main(){ float f = pow(abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(vec3(1.0, 0.78, 0.45) * 0.22 * f * (1.0 - 0.6 * vZ) * uA, 1.0); }' }));
    W.cone.userData.noAO = true; W.cone.castShadow = false; W.cone.visible = false; scene.add(W.cone); }
  // ---- the kitchen (on his house's footprint: the house is hidden in kitchen shots) and the office ----
  const KC = M(2.7, 0, -17.2);
  W.kitchen = H.room({ w: 7.0 * S, d: 7.2 * S, h: 2.7 * S, win: { x0: -2.2 * S, x1: 0.6 * S, y0: 0.85 * S, y1: 2.25 * S }, wall: '#f3e6d2', floor: '#b98d62', name: 'kitchen' });
  W.kitchen.position.copy(KC); scene.add(W.kitchen);
  W.KP = (x, y, z) => KC.clone().add(M(x - 0.8, y, z + 2.2));   // kitchen coordinates: the table by the window
  { const base = (x, y, z, ry = 0) => ({ x: (KC.x / S) + x, y, z: (KC.z / S) + z, ry });
    const [table, chair, fridge, cab1, cab2, cab3, wc1, wc2, art, plant, lampP] = await Promise.all([
      H.OP('dining-table', {}, base(-0.8, 0, 2.2)), H.OP('dining-chair', {}, base(-0.8, 0, 1.25)), H.OP('fridge-freezer', {}, base(3.0, 0, -3.1)),
      H.OP('base-cabinet-run', {}, base(1.0, 0, -3.25)), H.OP('base-cabinet-run', {}, base(2.0, 0, -3.25)), H.OP('base-cabinet-run', {}, base(0.0, 0, -3.25)),
      H.OP('wall-cabinet-run', {}, base(1.0, 1.5, -3.4)), H.OP('wall-cabinet-run', {}, base(0.0, 1.5, -3.4)), H.OP('framed-art', {}, base(-3.42, 1.3, -0.4, Math.PI / 2)),
      H.OP('floor-houseplant', {}, base(-3.0, 0, 3.1)), H.OP('pendant-light', {}, base(-0.8, 2.7, 2.2))]);
    for (const o of [table, chair, fridge, cab1, cab2, cab3, wc1, wc2, art, plant, lampP]) W.kitchen.attach(o);
    W.kTable = table; W.kChair = chair; }
  // his seat: the chair's seat top (a ray down)
  W.kitchen.updateMatrixWorld(true);
  const seatTop = (obj, x, z) => { const ray = new THREE.Raycaster(v3(x, 30, z), v3(0, -1, 0)); const ms = []; obj.traverse((o) => { if (o.isMesh) ms.push(o); }); const h = ray.intersectObjects(ms, false)[0]; return h ? h.point.y : 0.47 * S; };
  { const cp = W.kChair.getWorldPosition(v3()); W.kSeat = v3(cp.x, seatTop(W.kChair, cp.x, cp.z), cp.z - 0.05 * S); W.kTableTop = seatTop(W.kTable, cp.x, cp.z + 0.9 * S); console.warn('kSeat', W.kSeat.toArray().map((x) => +(x / S).toFixed(2)), 'table', (W.kTableTop / S).toFixed(2)); }
  W.bowl = H.cerealBowl(); W.bowl.position.set(W.kSeat.x + 0.25 * S, W.kTableTop, W.kSeat.z + 0.55 * S); W.kitchen.attach(W.bowl);
  W.paper = H.newspaper(); scene.add(W.paper);
  W.shears = H.shears(); W.hose = H.hose(); scene.add(W.shears, W.hose);
  W.door = M(0, 0, -13.35);
  W.cork = H.corkboard(); W.cork.position.copy(M(-2.3, 1.45, -13.05)); scene.add(W.cork); W.street.group.attach(W.cork);
  W.paperP = () => W.paper.localToWorld(v3(0.14 * S, 0.06 * S, 0));
  W.kLight = new THREE.SpotLight('#ffdcae', 0, 50, 0.9, 0.6, 1.3); W.kLight.position.copy(W.KP(1.6, 2.5, -1.2)); W.kLight.target.position.copy(W.KP(-0.5, 0.6, 0.6)); W.kLight.castShadow = true; W.kLight.shadow.mapSize.set(2048, 2048); W.kLight.shadow.bias = -0.0004; scene.add(W.kLight, W.kLight.target);
  W.kFill = new THREE.PointLight('#cfe0ff', 0, 40, 1.6); W.kFill.position.copy(W.KP(-1.5, 2.0, 2.4)); scene.add(W.kFill);
  // the office
  W.office = H.room({ w: 6.0 * S, d: 5.0 * S, h: 2.8 * S, win: null, backWin: { x0: -1.2 * S, x1: 1.2 * S, y0: 0.9 * S, y1: 2.3 * S }, wall: '#e9e0cc', floor: '#8c6a4a', name: 'office' });
  W.office.position.copy(KX); scene.add(W.office);
  { const ob = (x, y, z, ry = 0) => ({ x: KX.x / S + x, y, z: KX.z / S + z, ry });
    const [desk, chair2, fc1, fc2, book, art2] = await Promise.all([H.OP('office-desk', {}, ob(0, 0, -0.2)), H.OP('dining-chair', {}, ob(0, 0, 0.62, Math.PI)), H.OP('filing-cabinet', {}, ob(-2.6, 0, -2.1)), H.OP('filing-cabinet', {}, ob(-2.1, 0, -2.1)), H.OP('alcove-bookcase', {}, ob(2.4, 0, -2.1)), H.OP('framed-art', {}, ob(-2.95, 1.4, 0.2, Math.PI / 2))]);
    for (const o of [desk, chair2, fc1, fc2, book, art2]) W.office.attach(o);
    W.oDesk = desk; W.oChair = chair2; }
  W.office.updateMatrixWorld(true);
  { const cp = W.oChair.getWorldPosition(v3()); W.officeSeat = v3(cp.x, seatTop(W.oChair, cp.x, cp.z), cp.z + 0.04 * S); const dt = seatTop(W.oDesk, cp.x, cp.z - 0.8 * S); W.deskTop = dt;
    W.tw = H.typewriter(); scene.add(W.tw); W.twFrom = v3(cp.x - 0.45 * S, dt, cp.z - 0.95 * S); W.twTo = v3(cp.x, dt, cp.z - 0.62 * S); W.tw.rotation.y = 0;
    W.typeKeys = () => W.tw.localToWorld(v3(0, 0.14 * S, 0.1 * S)); W.typeP = () => W.tw.localToWorld(v3(0, 0.1 * S, 0));
    // stacks of paper on the desk and the floor
    const pm = new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.9 });
    for (const [x, z, h] of [[-0.5, -0.35, 0.18], [0.55, -0.3, 0.12], [-2.3, 1.6, 0.5], [2.2, 1.4, 0.35]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3 * S, h * S, 0.22 * S), pm); m.position.set(cp.x + x * S, (x > -1 && x < 1 ? dt : 0) + h * S / 2, cp.z - 0.8 * S + z * S); m.castShadow = m.receiveShadow = true; W.office.attach(m); }
    console.warn('officeSeat', W.officeSeat.toArray().map((x) => +((x - (x === W.officeSeat.x ? KX.x : 0)) / S).toFixed(2)), 'desk', (dt / S).toFixed(2)); }
  W.oLight = new THREE.SpotLight('#ffe2b8', 0, 50, 0.9, 0.6, 1.3); W.oLight.position.copy(KX.clone().add(M(1.8, 2.6, 1.8))); W.oLight.target.position.copy(KX.clone().add(M(-0.3, 0.6, -0.4))); W.oLight.castShadow = true; W.oLight.shadow.mapSize.set(2048, 2048); W.oLight.shadow.bias = -0.0004; scene.add(W.oLight, W.oLight.target);
  W.oFill = new THREE.PointLight('#cfe0ff', 0, 40, 1.6); W.oFill.position.copy(KX.clone().add(M(-1.5, 2.2, 1.5))); scene.add(W.oFill);
  // ---- villagers ----
  const VH = W.mL.h * 0.8;
  const mv = (id, o = {}) => { const v = makeVillager(id, { unit: VH, ...o }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); return v; };
  W.cat = mv('rosie'); W.alpaca = mv('reese'); W.gull = mv('gulliver'); W.editor = mv('mable_able'); W.ostrich = mv('phil');
  // props on them
  W.can = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: '#3b8fd1', roughness: 0.4, metalness: 0.3 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * S, 0.14 * S, 0.24 * S, 16), m); W.can.add(b); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * S, 0.03 * S, 0.4 * S, 8), m); sp.rotation.z = -1.0; sp.position.set(0.28 * S, 0.05 * S, 0); W.can.add(sp); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.08 * S, 0.015 * S, 6, 16, Math.PI), m); hd.position.y = 0.14 * S; W.can.add(hd); W.can.traverse((o) => { o.castShadow = true; }); scene.add(W.can); }
  W.clip = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24 * S, 0.012 * S, 0.32 * S), new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.6 })); W.clip.add(b); const cl = new THREE.Mesh(new THREE.BoxGeometry(0.1 * S, 0.02 * S, 0.03 * S), new THREE.MeshStandardMaterial({ color: '#cfd3d8', metalness: 0.8, roughness: 0.3 })); cl.position.set(0, 0.012 * S, -0.15 * S); W.clip.add(cl); W.clip.traverse((o) => { o.castShadow = true; }); scene.add(W.clip); }
  W.clipP = () => W.clip.getWorldPosition(v3());
  W.placeClip = (v) => { const w = bonePos(v, 'Wrist_L'), f = v3(Math.sin(v.root.rotation.y), 0, Math.cos(v.root.rotation.y)); W.clip.position.copy(w).addScaledVector(f, 0.3 * S).add(v3(0, 0.02 * S, 0)); W.clip.rotation.set(0.5, v.root.rotation.y, 0, 'YXZ'); };
  W.texLease = H.paperTex('lease'); W.texStamped = H.paperTex('stamped');
  W.lease = new THREE.Mesh(new THREE.PlaneGeometry(0.21 * S, 0.28 * S), new THREE.MeshStandardMaterial({ map: W.texLease, roughness: 0.9, side: THREE.DoubleSide })); W.lease.geometry.rotateX(-Math.PI / 2); scene.add(W.lease);
  W.stampG = H.stamp(); scene.add(W.stampG); W.stampHit = T.week + 0.18;
  W.bag = await loadProp('bell_bag', { height: VH * 0.3 }); scene.add(W.bag);
  W.bagHand = () => (W.alpaca.root.visible ? bonePos(W.alpaca, 'Wrist_L') : M(-0.4, 1.0, HEDGE_Z + 1.2));
  W.tornA = new THREE.Mesh(new THREE.PlaneGeometry(0.105 * S, 0.28 * S), new THREE.MeshStandardMaterial({ map: W.texStamped, roughness: 0.9, side: THREE.DoubleSide })); W.tornB = W.tornA.clone(); scene.add(W.tornA, W.tornB);
  W.conf = H.confetti(80, W.texLease); scene.add(W.conf);
  W.hoodTwig = H.twig(0.35); scene.add(W.hoodTwig);
  // the private eye: coat, hat, cameras
  W.coat = H.trenchCoat(VH * 0.58); W.hat = H.fedora(VH); W.cam = H.camera(VH * 1.1); W.cam2 = H.camera(VH * 1.1); scene.add(W.coat, W.hat, W.cam, W.cam2);
  W.gullFwd = () => v3(Math.sin(W.gull.root.rotation.y), 0, Math.cos(W.gull.root.rotation.y));
  W.gullTop = () => bonePos(W.gull, 'Head');
  W.dressGull = (tip) => { W.coat.visible = W.hat.visible = true; const sp = bonePos(W.gull, 'Spine_3'); W.coat.position.copy(sp).add(v3(0, 0.02 * VH, 0)); W.coat.rotation.set(0, W.gull.root.rotation.y, 0);
    const hp = bonePos(W.gull, 'Head'); W.hat.position.copy(hp).add(v3(0, 0.2 * VH + 0.12 * VH * tip, 0)); W.hat.rotation.set(-0.15 - 0.5 * tip, W.gull.root.rotation.y, 0, 'YXZ'); };
  W.apron = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * VH, 0.27 * VH, 0.34 * VH, 16, 1, true, -Math.PI * 0.45, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: '#2c3e5c', roughness: 0.8, side: THREE.DoubleSide })); scene.add(W.apron);
  W.placeApron = () => { const sp = bonePos(W.editor, 'Spine_2'); W.apron.position.copy(sp).add(v3(0, -0.06 * VH, 0)); W.apron.rotation.set(0, W.editor.root.rotation.y, 0); };
  W.inv1 = H.paperSheet(H.paperTex('invoice'), 0.21, 0.28); W.inv2 = W.inv1.clone(); scene.add(W.inv1, W.inv2);
  // ---- the TO LET sign, the polaroids ----
  W.toLet = H.toLetSign(); W.toLet.position.copy(M(-1.15, 0.0, HEDGE_Z + 0.5)); W.toLet.rotation.y = 0.15; scene.add(W.toLet);
  W.signP = () => W.toLet.localToWorld(v3(0, 0.95 * S, 0.02 * S));
  W.polaroids = []; for (let i = 0; i < 10; i++) { const p = H.polaroid([0, 1, 2, 3, 4, 5, 6, 7, 0, 2][i]); scene.add(p); W.polaroids.push(p); }
  W.pileP = (i) => M(0.35 + (hash(i * 3.3) - 0.5) * 0.9, 0.06 + i * 0.004, HEDGE_Z + 1.0 + (hash(i * 5.1) - 0.5) * 0.6);
  W.pileRot = (i) => (hash(i * 7.7) - 0.5) * 1.6;
  W.polaroidP = (i) => W.pileP(i);
  // ---- the union ----
  const signs = ['HEDGE\nUNION', 'PLANTS\nNOT PLANS', 'NO\nLODGERS', null, 'HEDGE\nUNION', null, 'NO\nLODGERS', 'PLANTS\nNOT PLANS', null];
  W.union = await Promise.all(signs.map((s, i) => H.unionHedge(i, i === 0 ? null : s)));
  W.union.forEach((u) => scene.add(u));
  { const hat = H.hardHat(), bb = new THREE.Box3().setFromObject(W.union[0].userData.body); hat.position.y = bb.max.y - 0.12 * S; W.union[0].userData.body.add(hat); W.unionTop = bb.max.y; }
  W.twig = H.twig(1.2); scene.add(W.twig);
  // the ring: six on the lawn round hers (the hard hat in front), three on the pavement
  // the ring (metres from her hedge's centre): the hard hat in front, five more on the lawn, three on the pavement (clear of where she lands)
  W.ringPos = [[-0.4, -2.0], [-2.2, -2.9], [1.9, -3.1], [2.6, -2.0], [2.9, -1.0], [-3.0, -1.0], [-3.0, 1.6], [2.9, 1.7], [4.4, 1.5]].map(([x, z]) => M(x, 0, HEDGE_Z + z));
  // ---- plates, the sky, fog ----
  W.plates = { day: { tex: await loadPlate('/web/assets/ponlai/heart_aft.jpg'), yaw: 0, pitch: -7, fov: 46, aspect: 1.6875, gain: 1.0 },
    dusk: { tex: await loadPlate('/web/assets/ponlai/heart_dusk.jpg'), yaw: 0, pitch: -7, fov: 46, aspect: 1.6875, gain: 1.0 } };
  W.sky = seaSky(scene, [W.plates.day], { gain: 1.0, sea: '#2f6f96', sky: '#4d8fe0' });
  ctx.sky.visible = false;
  // ---- VFX ----
  const tex = K.createVfxTextureAtlas(false);
  // the trim strokes: three arcs round his chest toward her, tilted one way, the other, flat (the kit's ribbon, centred on +x then turned)
  W.slashes = [0.5, -0.5, 0.08].map((tilt, i) => { const A = Math.PI * 0.8, g = K.createArcRibbonGeometry({ radiusStart: 0.78 * S, radiusEnd: 0.86 * S, width: 0.17 * S, arcAngle: A, bankAngle: 0.1 }); g.rotateY(A / 2); g.rotateX(tilt);
    const m = new THREE.Mesh(g, K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#1f6b2a', colorMid: '#8cf07a', colorHot: '#f6fff0', hdrBoost: 1.2 }));
    m.position.copy(M(-1.15, 1.42 + 0.06 * i, HEDGE_Z - 0.9)); m.rotation.y = 1.15 - Math.PI / 2; m.userData.noAO = true; m.visible = false; scene.add(m); return m; });
  W.seal = H.unionSeal(); W.seal.position.copy(M(0, 0.05, HEDGE_Z)); W.seal.visible = false; scene.add(W.seal);
  W.kseal = new THREE.Mesh(new THREE.PlaneGeometry(6.4 * S, 6.4 * S), K.createSdfSigilMaterial({ style: 2, coreColor: '#f0fff0', primaryColor: '#3fe070', secondaryColor: '#b8ff8a' })); W.kseal.rotation.x = -Math.PI / 2; W.kseal.position.copy(M(0, 0.04, HEDGE_Z)); W.kseal.userData.noAO = true; W.kseal.visible = false; scene.add(W.kseal);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.3, 1.0, 96, 12, 0.25), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#0f4a1c', colorMid: '#4fcf5a', colorInner: '#d8ffb8', colorHot: '#ffffff', spinSpeed: 3.0 }));
  W.vortex.position.copy(M(0, 0.08, HEDGE_Z)); W.vortex.userData.noAO = true; W.vortex.visible = false; scene.add(W.vortex);
  W.rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(K.createPolarRingGeometry(0.86, 1.0, 96, 4, 0), K.createGroundVortexMaterial(tex.noise, { colorOuter: '#1d5a22', colorMid: '#a8f08a', colorInner: '#f0ffe8', colorHot: '#ffffff', spinSpeed: 0.6, additive: true })); r.visible = false; r.userData.noAO = true; scene.add(r); return r; });
  W.leaves = H.leafField(520); scene.add(W.leaves);
  W.smoke = smoke(scene, 220);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  // the impact frame: green and white, a leaf with her flying silhouette, speed lines (an overlay for 2.5 frames)
  { const lines = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2 + hash(i) * 0.1, r0 = 330 + hash(i + 1) * 80; return `<path d="M${540 + Math.cos(a) * r0} ${960 + Math.sin(a) * r0} L${540 + Math.cos(a - 0.02) * 1300} ${960 + Math.sin(a - 0.02) * 1300} L${540 + Math.cos(a + 0.02) * 1300} ${960 + Math.sin(a + 0.02) * 1300}Z" fill="#ffffff"/>`; }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#17a043"/>${lines}<path d="M540 380 C 860 700, 860 1250, 540 1560 C 220 1250, 220 700, 540 380Z" fill="#ffffff"/><path d="M540 430 L540 1520" stroke="#17a043" stroke-width="16"/>${[0, 1, 2, 3, 4].map((k) => `<path d="M540 ${640 + k * 170} L${700 - k * 10} ${560 + k * 170}" stroke="#17a043" stroke-width="10"/><path d="M540 ${640 + k * 170} L${380 + k * 10} ${560 + k * 170}" stroke="#17a043" stroke-width="10"/>`).join('')}<g transform="translate(540 900) rotate(-24)" fill="#0b5a24"><rect x="-70" y="-60" width="140" height="150"/><rect x="-60" y="-190" width="120" height="120"/><rect x="-48" y="-330" width="18" height="140" rx="9"/><rect x="30" y="-330" width="18" height="140" rx="9"/><rect x="-150" y="-60" width="70" height="140" transform="rotate(-30 -115 -60)"/><rect x="80" y="-60" width="70" height="140" transform="rotate(30 115 -60)"/><rect x="-65" y="95" width="60" height="150" transform="rotate(12 -35 95)"/><rect x="5" y="95" width="60" height="150" transform="rotate(-18 35 95)"/></g></svg>`;
    W.impactCSS = `#17a043 url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") center/cover no-repeat`; }
  W.shots = shots();
  // the Ponlai finish: soft height fog down the street, the auto-exposure, local tone (edge-aware below), the LUT
  heightFog(scene, { colour: '#cfe0ea', density: 0.0007, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  // no halo round silhouettes: ep764's bilateral base for the local tone (samples across an edge barely count)
  if (Q.get('halo') !== '1') {
    const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) throw new Error('ep768: local tone patch did not apply');
    m.needsUpdate = true;
  }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.lampC); W.cm.keep(W.lead.root); W.cm.keep(W.cone); W.cm.keep(W.inv1);
  // ---- the clipping boxes (world): the seats, the table and desk tops, the hedge runs either side of hers ----
  const bx = (name, obj, on, shrink = 0.05, skip) => { const b = new THREE.Box3().setFromObject(obj); b.expandByScalar(-shrink * S); return { name, lo: b.min, hi: b.max, on, skip }; };
  W.clipBoxes = [
    { name: 'kSeat', lo: v3(W.kSeat.x - 0.2 * S, W.kSeat.y - 0.2 * S, W.kSeat.z - 0.2 * S), hi: v3(W.kSeat.x + 0.2 * S, W.kSeat.y - 0.03 * S, W.kSeat.z + 0.2 * S), on: () => W.loc === 'kitchen' },
    { name: 'oSeat', lo: v3(W.officeSeat.x - 0.2 * S, W.officeSeat.y - 0.2 * S, W.officeSeat.z - 0.2 * S), hi: v3(W.officeSeat.x + 0.2 * S, W.officeSeat.y - 0.03 * S, W.officeSeat.z + 0.2 * S), on: () => W.loc === 'office' },
    { name: 'kTable', lo: v3(W.kSeat.x - 0.85 * S, W.kTableTop - 0.06 * S, W.kSeat.z + 0.5 * S), hi: v3(W.kSeat.x + 0.85 * S, W.kTableTop - 0.01 * S, W.kSeat.z + 1.35 * S), on: () => W.loc === 'kitchen' },
    { name: 'desk', lo: v3(W.officeSeat.x - 0.65 * S, W.deskTop - 0.06 * S, W.officeSeat.z - 1.1 * S), hi: v3(W.officeSeat.x + 0.65 * S, W.deskTop - 0.01 * S, W.officeSeat.z - 0.5 * S), on: () => W.loc === 'office' },
    { name: 'hedgeRunW', lo: M(-6, 0.05, HEDGE_Z - 0.35), hi: M(-2.05, HEDGE_H - 0.1, HEDGE_Z + 0.35), on: () => W.loc !== 'office' },
    { name: 'hedgeRunE', lo: M(3.45, 0.05, HEDGE_Z - 0.35), hi: M(7, HEDGE_H - 0.1, HEDGE_Z + 0.35), on: () => W.loc !== 'office' },
    { name: 'herHedge', lo: M(-1.95, 0.05, HEDGE_Z - 0.35), hi: M(1.95, HEDGE_H - 0.1, HEDGE_Z + 0.35), on: () => W.loc !== 'office' && W.loc !== 'kitchen', skip: ['lead'] },
  ];
  window.__ep768 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  for (let i = 0; i < W.shots.length; i += 12) console.warn('shots ' + W.shots.slice(i, i + 12).map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  return expose(ctx, renderAt, 1.0, T);
}
