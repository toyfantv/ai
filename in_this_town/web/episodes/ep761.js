// UNH-002 "What to Do If Homework Eats Your Dog" (crash-sandbox stories/scripts/UNH-002_homework_eats_your_dog.md), ~61.9 s, 9:16,
// an original in RelatableDZack's surreal "life advice" manner, narrated by the house storyteller (episodes/ep761_homework_eats_your_dog.json).
// Your homework has eaten your dog. Most people sit in a bathtub holding a peach: a mistake. Instead the notebook gets sunglasses, is
// carried to the top of the tallest pear in town and read the nine times table until it burps up a horse. A tiger in your class does
// every step better (taller pear, a horse in a hat, better sunglasses), so you trade your horse to a fox for an enormous apple (change: a
// smaller horse) and roll it at her pear. You ride the small horse to school, hand the notebook to the eagle, the dog rises out of it
// and gets an A, and you end up in the bathtub with a peach after all, next to the tiger.
// Cast: the lead is farm_trend_emo_boy with an animated Alti Wyre face; the animal townsfolk are the local villager library
// (engine/acnh.js: never named on screen); the dog is Polyfork's rigged farm dog. Sets and props: engine/homework761.js.
// Effects: vfxkit (shockwave + heat haze on the burp, slash ribbons and a diagonal-slash impact frame on the apple hit, ground vortex,
// helix beam and an eclipse-corona impact frame when the dog rises), colormono.js (the tiger's pear alone in colour), ponlook.js.
// Timings come from the narration's word times (build/ep761/timeline.json), looked up by word, so a re-voice moves the picture.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { installColorMono } from '../engine/colormono.js';
import { smoke } from '../engine/inventcar.js';
import * as K from '../engine/vfxkit/index.js';
import { S } from '../engine/shadowtown.js';
import { loadVillagers, makeVillager, walkBetween, talkEnvelope, blinkEyes, hopAt, sitAt, loadProp } from '../engine/acnh.js';
import { hwSets, notebook, shades, topHat, flashCard, goldA, rope, skyRing } from '../engine/homework761.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const LEAD = 'farm_trend_emo_boy';
const ENV = { ...DAY, ...P({ top: '#4f8fdc', horizon: '#cfe6f6', haze: '#cfe2ee', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.5, 0.75, 0.45), sunI: 3.0, sunDisc: 0, hemiI: 1.05, amb: 0.22, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.03,
  clarity: 0.12, bounce: 0.4, fogNear: 400, fogFar: 2200, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENVIN = { ...ENV, sunI: 0.0, hemiI: 0.55, amb: 0.16, envI: 0.35 };

// ---- helpers (ep751) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
// altiface preloads the forward gaze only: the eyes-down faces are composed here from the pack's own layers (same order as altiface's layersOf)
const GZ = { idx: null, img: new Map(), tex: new Map() };
async function loadGaze(presets, gaze) {
  GZ.idx = GZ.idx || await (await fetch('/web/assets/faces/alti/index.json')).json();
  const want = new Set();
  for (const n of presets) gazeLayers(n, gaze).forEach((i) => want.add(i));
  await Promise.all([...want].filter((i) => !GZ.img.has(i)).map((i) => new Promise((ok, no) => { const m = new Image(); m.onload = () => { GZ.img.set(i, m); ok(); }; m.onerror = () => no(new Error('alti ' + i)); m.src = `/web/assets/faces/alti/${i}.png`; })));
}
function gazeLayers(name, gaze) {
  const I = GZ.idx, p = I.presets[name] || I.presets.neutral, out = [];
  if (p.extra) out.push(I.extras[p.extra]);
  const e = I.eyes[p.eyes || 1]; out.push(e.L[gaze] ?? e.L.forward, e.R[gaze] ?? e.R.forward);
  if (p.brows) { const b = I.brows[p.brows]; out.push(b.L, b.R); }
  if (typeof p.mouth === 'string') out.push(I.speech[p.mouth]); else if (p.mouth) out.push(I.mouths[p.mouth]);
  return out.filter(Boolean);
}
function gazeTex(name, gaze) {
  const k = name + '/' + gaze;
  if (!GZ.tex.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = 700; const x = cv.getContext('2d'); for (const i of gazeLayers(name, gaze)) x.drawImage(GZ.img.get(i), 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; GZ.tex.set(k, tx); }
  return GZ.tex.get(k);
}
function face(c, name, t, ph = 0.3, o = {}) {
  const blink = o.closed ? true : o.noBlink ? false : blinkAt(t, ph);
  if (o.gaze && o.gaze !== 'forward' && !blink) { c.setFace('blink', { blink: true }); const m = c.faceSheet.material; m.map = m.emissiveMap = gazeTex(name, o.gaze); m.needsUpdate = true; return; }
  c.setFace(name, { blink });
}
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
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
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS };
}
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph);
  const a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  const hip = m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k - a);
  c.hips.position.y = (hip + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
// seated: thighs forward, shins down (knee) or straight out (legs out, in a tub); hips at seatY (world, relative to the root)
function sit(c, seatY, { knee = 1.45, out = 0, spread = 0 } = {}) {
  c.legs.forEach((l, i) => { l.rotation.x = -1.5; l.rotation.z = (i ? -1 : 1) * spread * (W.sx ?? 1); });
  c.knee.forEach((k) => { k.rotation.x = out ? 0.15 : knee; });
  c.hips.position.y = (seatY + c.m.legT * 0.9) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
const handW = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.02, 0)); };
// villagers
const boneW = (v, n) => { v.root.updateMatrixWorld(true); const b = v.model.getObjectByName(n); return b ? b.getWorldPosition(v3()) : v.root.position.clone(); };
const vAt = (v, p, yaw) => { v.root.position.copy(p); v.root.rotation.y = yaw; };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const rgt = (yaw) => v3(Math.cos(yaw), 0, -Math.sin(yaw));
// a head's frame in the root's convention (z forward, y up), whatever the bone's own axes: props ride on it
function headRest(v, bone = 'Head', pose = () => v.body('idle', 0)) {
  const r = v.root || v; const keep = [r.position.clone(), r.quaternion.clone()]; r.position.set(0, 0, 0); r.quaternion.identity(); pose(); r.updateMatrixWorld(true);
  const b = (v.model || v).getObjectByName(bone) || v.bones?.head; v.hb = b; v.hInv = b.getWorldQuaternion(new THREE.Quaternion()).invert(); v.hPos0 = b.getWorldPosition(v3());
  r.position.copy(keep[0]); r.quaternion.copy(keep[1]);
}
function headFrame(v) { (v.root || v).updateMatrixWorld(true); const q = v.hb.getWorldQuaternion(new THREE.Quaternion()).multiply(v.hInv); return { p: v.hb.getWorldPosition(v3()), q }; }
function onHead(obj, v, off, extra) { const f = headFrame(v); obj.position.copy(f.p).add(off.clone().applyQuaternion(f.q)); obj.quaternion.copy(f.q); if (extra) obj.quaternion.multiply(extra); }

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function lineWord(i, word) { const L = ctx.TL.lines[i]; let best = null; for (const c of ctx.TL.captions) if (c.start >= L.start - 0.01 && c.start <= L.end && c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase()) best = c.start; if (best == null) throw new Error('no word ' + word + ' in line ' + i); return best; }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = { end: ctx.dur };
  for (let i = 0; i < ctx.TL.lines.length; i++) { T['s' + i] = L(i).start; T['e' + i] = L(i).end; }
  Object.assign(T, {
    dog: wordT('dog'), bathtub: wordT('bathtub'), peach: wordT('peach'), mistake: wordT('mistake'), sung: wordT('sunglasses'),
    carry: wordT('carry'), tallest: wordT('tallest'), nine: wordT('nine'), burps: wordT('burps'), keep: wordT('keep'), next: wordT('next'),
    tiger: wordT('tiger'), taller: wordT('taller'), hat: wordT('hat'), better: wordT('better'), fox: wordT('fox'), apple: wordT('apple'),
    change: wordT('change'), smaller: wordT('smaller'), roll: wordT('roll'), pear3: wordT('pear', 3), ride: wordT('Ride'), five: wordT('five'),
    eagle: wordT('eagle'), contact: wordT('contact'), dog3: wordT('dog', 3), A: lineWord(19, 'A'), mistake2: wordT('mistake', 2),
  });
  // the silent beats
  T.swell = T.e5 + 0.05; T.burp = T.e5 + 0.62; T.horse = T.burp + 0.12;                     // the burp
  T.whip = T.s8 - 0.02;                                                                    // whip pan to the tiger's hill
  T.rise = [T.taller - 0.05, T.taller + 0.7];                                              // her pear rises a storey
  T.hatIn = T.hat - 0.6;
  T.push = T.roll + 0.15; T.hit = T.e14 + 0.55; T.land = T.hit + 1.25;                     // the apple: shove, hit, the tiger lands in the tub
  T.open = T.e18 + 0.15; T.vortex = T.open + 0.75; T.peak = T.open + 1.95; T.drop = T.peak + 0.35; T.sticker = T.s19 - 0.3;
  T.corner = T.s20 - 0.05;
}

// ---- shots: [name, start, fn(u, t)] ----
const SETOF = { bed0: 'bed', bed1: 'bed', st0: 'street', st0b: 'street', st1: 'street', mistake: 'street', shades: 'street', climb: 'hills', top: 'hills', read: 'hills', swell: 'hills',
  burp: 'hills', pat: 'hills', tail: 'hills', whip: 'hills', tigerRead: 'hills', rise: 'hills', hat: 'hills', aviator: 'hills', lower: 'hills',
  fox0: 'market', fox1: 'market', small0: 'market', small1: 'market', shove: 'hills', roll: 'hills', topple: 'hills',
  ride0: 'school', ride1: 'school', hand: 'cls', floor: 'cls', open: 'cls', beam: 'cls', sticker: 'cls', dogA: 'cls', point: 'cls', corner: 'cls' };
function shots() {
  const N = W.N, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0(), f, t1: () => 0 });
  // a camera beside the line a->b (on the side of `toward`), dist away, h up, looking at the middle
  const side2 = (a, b, toward, dist, h, lk = 0, along = 0) => { const m = a.clone().lerp(b, 0.5), d = b.clone().sub(a).setY(0).normalize(); let s = v3(-d.z, 0, d.x); if (s.dot(toward.clone().sub(m).setY(0)) < 0) s.negate(); return { pos: m.clone().addScaledVector(s, dist).addScaledVector(d, along).add(v3(0, h, 0)), look: m.clone().add(v3(0, lk, 0)) }; };
  // S1 the bedroom: the lead behind the desk, the notebook chewing the dog (medium), then an insert on the notebook
  add('bed0', () => 0, (u) => { const n = W.nbW(); return { pos: n.clone().add(v3(1.3 - u * 0.3, 3.9, 11.8 - u * 1.0)), look: n.clone().add(v3(-0.2, 2.4, -1.8)), fov: 50 }; });
  add('bed1', () => T.dog - 0.08, (u) => { const n = W.nbW(); return { pos: n.clone().add(v3(1.7 - u * 0.5, 1.6, 4.4 - u * 0.4)), look: n.clone().add(v3(0, 0.15, 0)), fov: 46 }; });
  // S2 the street: down the row of lawns (every tub, receding), punchy, then the ostrich nods
  add('st0', () => T.s1, (u) => ({ pos: v3(-96 + u * 6, 4.6, -19.5), look: v3(-30, 2.0, -26), fov: 50 }));
  add('st0b', () => T.s1 + 1.45, (u) => { const p = W.V.punchy.root.position; return { pos: p.clone().add(v3(4.5 - u * 1.2, 4.2, 12.5)), look: p.clone().add(v3(0.4, 2.2, 0)), fov: 50 }; });
  add('st1', () => T.peach - 0.55, (u) => { const p = W.V.phil.root.position; return { pos: p.clone().add(v3(-3.4 + u, 4.0, 11.5)), look: p.clone().add(v3(-0.6, 2.5, 0)), fov: 50 }; });
  // S3 "This is a mistake.": the lead in the road, dead stare; the purple cat's peach bonks behind him
  add('mistake', () => T.s2 - 0.05, (u) => { const h = H(W.lead); return { pos: h.clone().add(v3(1.0, -0.4, 10.5 - u * 1.4)), look: h.clone().add(v3(0.3, -1.6, 0)), fov: 54 }; });
  // S4 the sunglasses go on (medium: his face, the notebook at his chest)
  add('shades', () => T.s3 - 0.05, (u) => { const h = H(W.lead), n = W.nbW(); return { pos: h.clone().add(v3(2.4, -1.0, 11.5 - u * 0.8)), look: h.clone().lerp(n, 0.5).add(v3(0, -0.3, 0)), fov: 46 }; });
  // S5 the hill: the climb (wide), then on top with the notebook held high (low, the sky behind)
  add('climb', () => T.s4 - 0.05, (u) => { const p = W.pearA; return { pos: p.clone().add(fwd(W.az).multiplyScalar(40 - u * 5)).add(v3(0, 17, 0)).addScaledVector(rgt(W.az), 7), look: p.clone().lerp(W.lead.root.position, 0.5).add(v3(0, 6, 0)), fov: 58 }; });
  add('top', () => T.tallest - 0.3, (u) => { const h = H(W.lead); return { pos: h.clone().add(fwd(W.az).multiplyScalar(15)).add(v3(0, -7.5, 0)).addScaledVector(rgt(W.az), 4 - u * 1.5), look: h.clone().add(v3(0, -0.6, 0)), fov: 56 }; });
  // S6 reading the nine times table on the pear top (medium two), the notebook trembling (insert)
  add('read', () => T.s5 - 0.05, (u) => { const hd = H(W.lead), d = W.nbTop.clone().sub(W.topA).setY(0).normalize(), s = v3(-d.z, 0, d.x); if (s.dot(W.camSide.clone().sub(W.topA)) < 0) s.negate(); const pos = W.nbTop.clone().addScaledVector(d, 8.5 - u * 0.8).addScaledVector(s, 3.2).setY(hd.y - 1.0); return { pos, look: W.topA.clone().lerp(W.nbTop, 0.35).setY(hd.y - 2.4), fov: 58 }; });
  add('swell', () => T.burps - 0.1, (u) => { const c = side2(W.topA, W.nbTop, W.camSide, 5.2 - u * 0.6, 1.6, 0.3, 0); const n = W.nbTop.clone(); return { pos: n.clone().add(c.pos.clone().sub(n.clone().lerp(W.topA, 0.5)).setY(0).normalize().multiplyScalar(4.6 - u * 0.5)).add(v3(0, 1.5, 0)), look: n.clone().add(v3(0, 0.45, 0)), fov: 44 }; });
  // S7 the burp: wide on the hilltop
  add('burp', () => T.burp - 0.04, (u) => { const c = side2(W.topA, W.nbTop, W.camSide, 15 + u * 2, 4.5 + u, 2.6, -2); return { ...c, fov: 58 }; });
  // S8 the lead pats the horse (medium two), S9 the notebook insert (the dog's tail)
  add('pat', () => T.s6 - 0.05, (u) => { const c = side2(W.topA, W.horseA, W.camSide, 13 - u * 1.5, 3.2, 2.6); return { ...c, fov: 54 }; });
  add('tail', () => T.s7 - 0.05, (u) => { const n = W.nbW(), f = W.nbFront(), sd = W.camSide.clone().sub(n).setY(0).normalize(); return { pos: n.clone().addScaledVector(sd, 6.5 - u * 0.6).addScaledVector(f, 1.2).add(v3(0, 2.4, 0)), look: n.clone().addScaledVector(f, 0.7).add(v3(0, 1.3, 0)), fov: 50 }; });
  // S10 whip pan from the lead to the tiger's pear, then the tiger reading
  add('whip', () => T.whip, (u, t) => { const k = easeInOut(clamp((t - T.whip) / 0.4)); const a = H(W.lead), b = W.tigerP().add(v3(0, 2, 0)); const look = lp3(a.clone().add(v3(0, -0.8, 0)), b, k); return { pos: W.whipCam.clone(), look, fov: lerp(52, 15, k) - 2 * smooth(T.whip + 0.4, T.whip + 1.0, t) }; });
  add('tigerRead', () => T.tiger - 0.1, (u) => { const h = boneW(W.V.bianca, 'Head'), y = W.tigerYaw; return { pos: h.clone().addScaledVector(fwd(y), 9.5 - u).addScaledVector(rgt(y), -3.5).add(v3(0, -0.8, 0)), look: h.clone().add(v3(0, -1.9, 0)), fov: 52 }; });
  // S11 the monochrome beat: her pear rises, her horse turns in wearing a hat
  add('rise', () => T.s9 - 0.05, (u) => { const b = W.pearBBase(), d = W.dirAB, s = v3(-d.z, 0, d.x); return { pos: b.clone().addScaledVector(s, 74).addScaledVector(d, -46 + u * 3).add(v3(0, 10, 0)), look: b.clone().add(v3(0, 33, 0)), fov: 58 }; });
  add('hat', () => T.hatIn - 0.2, (u) => { const m = W.tigerP().lerp(W.V.peaches.root.position, 0.5), y = W.tigerYaw; return { pos: m.clone().addScaledVector(fwd(y), 12 - u).add(v3(0, 6.5, 0)), look: m.clone().add(v3(0, 2.3, 0)), fov: 52 }; });
  // S12 her aviators (insert), the tiger lowers her own sunglasses
  add('aviator', () => T.s11 - 0.05, (u) => { const n = W.nb2W(), y = W.tigerYaw; return { pos: n.clone().addScaledVector(fwd(y), 6.2 - u * 0.5).addScaledVector(rgt(y), -1.2).add(v3(0, 1.6, 0)), look: n.clone().add(v3(0, 0.6, 0)), fov: 48 }; });
  add('lower', () => T.better - 0.05, (u) => { const h = boneW(W.V.bianca, 'Head'), y = W.tigerYaw; return { pos: h.clone().addScaledVector(fwd(y), 7.5 - u * 0.8).add(v3(0, 0.1, 0)), look: h.clone().add(v3(0, -0.5, 0)), fov: 46 }; });
  // S13 the market: the fox under his tent; the trade
  add('fox0', () => T.s12 - 0.05, (u) => { const m = W.N.MK; return { pos: m.clone().add(v3(3 - u * 1.5, 6.5, 27 - u * 2)), look: m.clone().add(v3(0, 3.8, -4)), fov: 56 }; });
  add('fox1', () => T.apple - 0.25, (u) => { const f = W.V.crazy_redd.root.position; return { pos: f.clone().add(v3(3.5 - u, 5.0, 16)), look: f.clone().add(v3(2.6, 3.0, 0)), fov: 54 }; });
  add('small0', () => T.s13 - 0.05, (u) => { const m = W.N.MK; return { pos: m.clone().add(v3(9 - u, 5.0, 22 - u * 2)), look: m.clone().add(v3(1, 2.6, -3)), fov: 56 }; });
  add('small1', () => T.smaller - 0.15, (u) => { const p = W.lead.root.position; return { pos: p.clone().add(v3(6.5, 7.6, 9.5 - u * 0.6)), look: p.clone().add(v3(1.6, 3.3, 1.2)), fov: 52 }; });
  // S14 the apple roll: from behind the lead on his hill, then the apple rolling with slash ribbons, then the topple (VFX beat 2)
  add('shove', () => T.s14 - 0.05, (u) => { const d = W.appleDir, s = v3(-d.z, 0, d.x), p = W.leadShoveP; return { pos: p.clone().addScaledVector(d, -2 + u).addScaledVector(s, 13).add(v3(0, 6, 0)), look: W.apple0.clone().addScaledVector(d, 3).add(v3(0, 3, 0)), fov: 58 }; });
  add('roll', () => T.pear3 + 0.05, (u, t) => { const a = W.appleAt(t), d = W.appleDir, s = v3(-d.z, 0, d.x); return { pos: a.clone().addScaledVector(s, 15).addScaledVector(d, -7).add(v3(0, 5.5, 0)), look: a.clone().addScaledVector(d, 5).add(v3(0, 2.5, 0)), fov: 56 }; });
  add('topple', () => T.hit - 0.3, (u) => { const b = W.pearBBase(), d = W.appleDir, s = v3(-d.z, 0, d.x); return { pos: b.clone().addScaledVector(s, 52).addScaledVector(d, -50).add(v3(0, 24, 0)), look: b.clone().add(v3(0, 20, 0)).addScaledVector(d, -4), fov: 62 }; });
  // S15 the ride to school (wide, tracking), the school clock
  add('ride0', () => T.s15 - 0.05, (u, t) => { const p = W.rideP(t); return { pos: p.clone().add(v3(7.5, 3.8, -11 + u)), look: p.clone().add(v3(0, 2.8, 0)), fov: 54 }; });
  add('ride1', () => T.five - 0.85, (u, t) => { const c = W.N.clock.position; return { pos: v3(1800 + 7, 3.2, c.z + 52 - u * 3), look: c.clone().add(v3(0, -4 + u * 2, 0)), fov: 58 }; });
  // S16 the classroom: the eagle at the front desk, hand out; the lead looks at the floor
  add('hand', () => T.s17 - 0.05, (u) => { const d = W.deskTop(); return { pos: d.clone().add(v3(10 - u, 1.6, 2.5 - u * 0.5)), look: d.clone().add(v3(1.2, 1.0, -0.4)), fov: 56 }; });
  add('floor', () => T.s18 - 0.05, (u) => { const h = H(W.lead), y = W.lead.root.rotation.y; return { pos: h.clone().addScaledVector(fwd(y), 6.0 - u * 0.4).addScaledVector(rgt(y), -1.3).add(v3(0, -1.9, 0)), look: h.clone().add(v3(0, -0.9, 0)), fov: 50 }; });
  // S17 the climax: the light leaks out of the pages, the beam, the dog rises (VFX beat 3), the gold A
  add('open', () => T.open - 0.15, (u) => { const d = W.deskTop(); return { pos: d.clone().add(v3(-1.2, 3.0, 7.5 - u * 0.6)), look: d.clone().add(v3(0.4, 1.3, 0)), fov: 50 }; });
  add('beam', () => T.vortex - 0.05, (u) => { const d = W.deskTop(); return { pos: d.clone().add(v3(-4.0, 1.4, 10.5 - u * 1.2)), look: d.clone().add(v3(0.4, 3.0 + u * 1.6, 0)), fov: 60 }; });
  add('sticker', () => T.drop + 0.1, (u) => { const d = W.deskTop(); return { pos: d.clone().add(v3(-2.5, 3.2, 8.5 - u * 0.5)), look: d.clone().add(v3(0, 1.8, 0.5)), fov: 50 }; });
  // S18 the dog with its A; the eagle points to the back corner
  add('dogA', () => T.s19 - 0.05, (u) => { const d = W.dogP(); return { pos: d.clone().add(v3(0.6, 1.5, 5.4 - u * 0.6)), look: d.clone().add(v3(0, 1.0, 0)), fov: 44 }; });
  add('point', () => T.A - 0.55, (u) => { const d = W.deskTop(); return { pos: d.clone().add(v3(-8, 4.5, 15 - u)), look: d.clone().add(v3(2, 1.8, 5)), fov: 60 }; });
  // S19 the back corner: two tubs, two peaches, two stares
  add('corner', () => T.corner, (u) => { const c = W.cornerC; return { pos: c.clone().add(v3(-9 + u * 0.8, 4.6, -9 + u * 0.8)), look: c.clone().add(v3(0, 2.2, 0)), fov: 52 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- the notebooks: where they are (world), how open ----
function chomp(t) { return 0.5 + 0.38 * Math.max(0, Math.sin(t * 10.5)) ** 0.7; }
// returns the notebook's world matrix parts for time t and shot name
function notebookAt(t, sh) {
  const nb = W.nb, c = W.lead;
  let open = chomp(t), pos = null, rot = new THREE.Euler(0, 0, 0, 'YXZ'), sc = 1, visible = true, quat = null;
  const quiet = t > T.sung + 0.25;                       // the sunglasses go on: it stops chewing
  if (quiet) open = 0.52 + 0.03 * Math.sin(t * 3);
  const set = SETOF[sh];
  if (set === 'bed') { pos = W.deskP.clone().add(v3(0, 0, 0.5)); rot.set(0, 0.25, 0); }
  else if (sh === 'st0' || sh === 'st0b' || sh === 'st1') { visible = false; }
  else if (sh === 'mistake') { const hd = handW(c, 0); pos = hd.add(v3(0, 0.2, 0.2)); rot.set(0.0, c.root.rotation.y + Math.PI / 2 + 0.2, 0.5); }
  else if (sh === 'shades') { const hd = handW(c, 0); pos = hd.add(xs(-0.2, 0.15, 0.4).applyAxisAngle(v3(0, 1, 0), c.root.rotation.y)); rot.set(-0.55, c.root.rotation.y, 0); }
  else if (sh === 'climb') { const hd = handW(c, 0); pos = hd.add(v3(0, -0.3, 0.3)); rot.set(0.2, c.root.rotation.y + 1.3, 0.6); }
  else if (sh === 'top') { const hd = handW(c, 1); pos = hd.add(v3(0, 0.55, 0)); rot.set(-0.3, c.root.rotation.y, 0); }
  else if (set === 'hills' && t < T.e7 + 0.3) {                 // on the pear top, in front of him, facing him
    pos = W.nbTop.clone().add(v3(0, -0.2, 0)); quat = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), W.nbTopS.n.clone().lerp(v3(0, 1, 0), 0.75).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), W.readYaw + Math.PI));
    if (t > T.nine) { const k = smooth(T.nine, T.swell, t); sc = 1 + 0.05 * k * (0.5 + 0.5 * Math.sin(t * 47)) + 0.22 * smooth(T.swell, T.burp, t) * (1 - smooth(T.burp, T.burp + 0.12, t)); open = 0.52 + 0.06 * k * Math.abs(Math.sin(t * 31)) + 0.6 * smooth(T.burp - 0.04, T.burp, t) * (1 - smooth(T.burp + 0.2, T.burp + 0.6, t)); if (k > 0) quat.multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), 0.04 * k * Math.sin(t * 53))); }
  }
  else if (set === 'hills') { visible = false; }
  else if (set === 'market') { const hd = handW(c, 0); pos = hd.add(v3(0, -0.25, 0.25)); rot.set(0.1, c.root.rotation.y + 1.4, 0.5); }
  else if (set === 'school') { const hd = handW(c, 0); pos = hd.add(v3(0, -0.2, 0.2)); rot.set(0.1, c.root.rotation.y + 1.4, 0.5); }
  else if (set === 'cls') {
    const give = smooth(T.s17 + 0.25, T.eagle + 0.2, t);
    if (t < T.e18 - 0.2) {                                                     // into the eagle's hands
      const a = handW(c, 1).add(v3(0, 0.1, -0.4)), b = W.eagleHand();
      pos = lp3(a, b, give); rot.set(0.1, Math.PI, 0); open = 0.1;
    } else {                                                                    // on the desk, the eagle opens it (spine to the eagle)
      pos = W.deskTop().clone().add(v3(0, 0.03, 0.4)); rot.set(0, Math.PI, 0);
      const o = smooth(T.open, T.open + 0.5, t) * (1 - smooth(T.peak, T.drop, t)); open = 0.1 + 2.0 * o;
    }
    if (sh === 'corner') visible = false;
  }
  return { pos, rot, open, sc, visible, quat };
}

// ---- poses ----
function poseLead(t, sh) {
  const c = W.lead; rs(c); c.root.visible = true;
  const set = SETOF[sh];
  W.pencil.visible = false; W.card.visible = false; W.shadesHeld.visible = false;
  let fc = 'neutral', look = null, gz;
  if (set === 'bed') {
    place(c, W.deskP.clone().setY(0).add(v3(0, 0, -3.3)), 0); legs(c, 0, 0, 0); armsDown(c);
    // pencil raised in his right hand, frozen
    reach(c, 1, c.root.localToWorld(xs(-1.25, 5.3, 1.5)), v3(-1, -0.4, 0)); reach(c, 0, c.root.localToWorld(xs(1.4, 3.2, 1.5)), v3(1, -0.6, 0.3));
    W.pencil.visible = true; W.pencil.position.copy(handW(c, 1)).add(v3(0, 0.35, 0)); W.pencil.rotation.set(0.3, 0, 0.2);
    fc = t < T.dog + 0.2 ? 'neutral' : 'shocked'; look = W.nbW();
    c.torso.rotation.x = 0.05;
  } else if (sh === 'st0' || sh === 'st0b' || sh === 'st1') {
    c.root.visible = false; return;
  } else if (set === 'street') {
    place(c, W.roadP, 0); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.5) * 0.02);
    reach(c, 0, c.root.localToWorld(xs(1.35, 2.6, 0.55)), v3(1, -0.4, -0.2));    // the notebook under his left arm
    if (sh === 'shades') {                                                       // holds it up; slides the sunglasses on
      reach(c, 0, c.root.localToWorld(xs(0.6, 2.5, 1.75)), v3(1, -0.6, 0));
      const k = smooth(T.s3 + 0.1, T.sung + 0.15, t), tip = W.shadesSpot();
      const from = c.root.localToWorld(xs(-1.2, 3.5, 1.2));
      reach(c, 1, lp3(from, tip.clone().add(v3(0, 0.1, 0.25)), k).add(v3(0, 0, 0)), v3(-1, -0.4, 0));
      W.shadesHeld.visible = t < T.sung + 0.18; if (W.shadesHeld.visible) { W.shadesHeld.position.copy(handW(c, 1)).lerp(tip, 0.7); W.shadesHeld.quaternion.copy(W.nb.quaternion); W.shadesHeld.rotateX(-1.2); }
      fc = t < T.sung ? 'focused' : 'smug'; look = W.nbW(); gz = 'down';
    } else { fc = 'neutral'; look = W.camPos.clone(); }
  } else if (set === 'hills' && (sh === 'climb' || sh === 'top')) {
    if (sh === 'climb') {                                                        // on the pear's side, hand over hand (the surface from W.pearSurf)
      const u = smooth(T.s4, T.tallest - 0.3, t), y = lerp(W.pearA.y + 4, W.pearA.y + 17, u);
      const s = W.pearSurf(y), yaw = s.yaw + Math.PI;                             // facing the pear
      place(c, s.p.clone().addScaledVector(s.n, 0.9).add(v3(0, -3.0, 0)), yaw);
      c.root.rotation.x = 0; c.torso.rotation.x = -0.1;
      const ph = t * 4.2, up = (k) => W.pearSurf(y + 2.2 + 0.8 * Math.sin(ph + k * Math.PI)).p;
      reach(c, 0, up(0).add(rgt(yaw).multiplyScalar(-1.0 * (W.sx ?? 1))), v3(1, 0, 0.6));
      reach(c, 1, up(1).add(rgt(yaw).multiplyScalar(1.0 * (W.sx ?? 1))), v3(-1, 0, 0.6));
      legs(c, ph, 0.45, 0.15); fc = 'focused'; look = up(0).add(v3(0, 3, 0));
    } else {                                                                     // on top, notebook held high
      place(c, W.topA, W.leadYawA); legs(c, 0, 0, 0); armsDown(c);
      const k = smooth(T.tallest - 0.25, T.tallest + 0.25, t);
      reach(c, 1, c.root.localToWorld(xs(-0.7, 7.4 * k + 3 * (1 - k), 0.6)), v3(-1, 0, 0.3), 1);
      reach(c, 0, c.root.localToWorld(xs(1.4, 3.0, 0.5)), v3(1, -0.5, 0.2));
      fc = 'smug'; look = W.camPos.clone(); c.torso.rotation.x = -0.05;
    }
  } else if (set === 'hills' && t < T.whip + 0.45) {                           // on the pear top: reading, the burp, the pat
    place(c, W.topA, t < T.s6 ? W.readYaw : lerp(W.readYaw, yawTo(W.topA, W.horseA), smooth(T.s6, T.keep, t))); legs(c, 0, 0, 0); armsDown(c);
    if (t < T.burp) {
      reach(c, 0, c.root.localToWorld(xs(1.25, 3.6, 1.6)), v3(1, -0.5, 0));     // the flash card
      W.card.visible = true; W.card.position.copy(handW(c, 0)).add(v3(0, 0.5, 0)); W.card.rotation.set(-0.2, W.readYaw + Math.PI, 0);
      const wag = Math.sin(t * 6) * 0.18;
      reach(c, 1, c.root.localToWorld(xs(-1.0, 5.6 + wag, 1.3)), v3(-1, -0.3, 0)); // a raised finger, conducting
      fc = t < T.swell ? 'focused' : 'surprised'; look = W.nbW(); gz = 'down';
    } else if (t < T.s6) {
      fc = t < T.burp + 0.25 ? 'shocked' : 'neutral'; look = boneW(W.V.colton, 'Head');
      c.torso.rotation.x = -0.12 * smooth(T.burp, T.burp + 0.1, t) * (1 - smooth(T.burp + 0.4, T.burp + 0.9, t));
    } else {                                                                     // pats the horse once
      const k = smooth(T.keep - 0.1, T.keep + 0.3, t) * (1 - smooth(T.keep + 0.9, T.keep + 1.2, t)), tap = 0.15 * Math.max(0, Math.sin((t - T.keep) * 9)) * k;
      if (k > 0) reach(c, 1, boneW(W.V.colton, 'Head').add(v3(0, 0.9 - tap, 0)), v3(-1, -0.2, 0.3), k);
      fc = 'neutral'; look = t < T.s7 ? boneW(W.V.colton, 'Head') : W.camPos.clone();
    }
  } else if (sh === 'tigerRead' || sh === 'rise' || sh === 'hat' || sh === 'aviator' || sh === 'lower' || sh === 'whip') {
    place(c, W.topA, yawTo(W.topA, W.tigerP())); legs(c, 0, 0, 0); armsDown(c); fc = 'skeptic'; look = W.tigerP().add(v3(0, 3, 0));
    if (sh === 'whip' && t < T.whip + 0.1) fc = 'neutral';
  } else if (set === 'market') {
    // arrives with the horse; hands the reins to the fox; takes the small horse's rein
    place(c, W.N.MK.clone().add(v3(-1.5, 0, 6.5)), Math.PI - 0.15); legs(c, 0, 0, 0); armsDown(c);
    reach(c, 0, c.root.localToWorld(xs(1.35, 2.6, 0.55)), v3(1, -0.4, -0.2));
    const give = smooth(T.fox - 0.3, T.fox + 0.2, t) * (1 - smooth(T.fox + 0.7, T.fox + 1.1, t));
    const take = smooth(T.change - 0.2, T.change + 0.3, t);
    reach(c, 1, give > 0 ? lp3(c.root.localToWorld(xs(-1.3, 2.6, 0.6)), W.foxHand(), give * 0.8) : c.root.localToWorld(xs(-1.3, 2.4, 0.9 + take * 0.4)), v3(-1, -0.5, 0.2), 1);
    fc = t < T.smaller ? 'neutral' : 'skeptic'; look = t < T.s13 ? boneW(W.V.crazy_redd, 'Head') : (t < T.smaller - 0.1 ? W.V.small.root.position.clone().add(v3(0, 2, 0)) : W.V.small.root.position.clone().add(v3(0, 1.4, 0)));
    gz = t > T.smaller - 0.1 ? 'down' : undefined;
  } else if (sh === 'shove' || sh === 'roll' || sh === 'topple') {
    const dy = Math.atan2(W.appleDir.x, W.appleDir.z), k0 = smooth(T.push - 0.25, T.push + 0.5, t); place(c, W.leadShoveP.clone().addScaledVector(W.appleDir, 1.2 * k0), dy); legs(c, 0, 0, 0); armsDown(c);
    const k = smooth(T.push - 0.25, T.push, t) * (1 - smooth(T.push + 0.35, T.push + 0.7, t));
    const ap = W.appleAt(t);
    if (k > 0) { const back = W.apple0.clone().addScaledVector(W.appleDir, -3.3).add(v3(0, 3.6, 0)), r = rgt(dy).multiplyScalar(W.sx ?? 1); reach(c, 0, back.clone().addScaledVector(r, 1.1), v3(1, -0.3, 0.5), k); reach(c, 1, back.clone().addScaledVector(r, -1.1), v3(-1, -0.3, 0.5), k); c.torso.rotation.x = 0.25 * k; legs(c, 0.6, 0.35 * k, 0.1 * k); }
    fc = t < T.push ? 'focused' : 'smug'; look = ap;
  } else if (set === 'school') {
    const p = W.rideP(t), hy = W.V.small, hyaw = hy.root.rotation.y;
    place(c, p.clone().add(v3(0, W.rideSeat, 0)).addScaledVector(fwd(hyaw), -W.rideBack), hyaw);
    c.legs.forEach((l, i) => { l.rotation.x = -0.35 + 0.12 * Math.sin(t * 11 + i * Math.PI); l.rotation.z = (i ? -1 : 1) * 0.55 * (W.sx ?? 1); }); c.knee.forEach((k, i) => k.rotation.x = 0.5 + 0.2 * Math.sin(t * 11 + i * Math.PI));
    c.hips.position.y = 0;                                                         // the root sits at his seat
    reach(c, 0, c.root.localToWorld(xs(1.45, 0.5, 0.5)), v3(1, -0.4, -0.2));      // the notebook at his side
    reach(c, 1, boneW(hy, 'Head').add(v3(0, 0.5, 0)).addScaledVector(fwd(hyaw), 0.2), v3(-1, -0.4, 0.2));
    c.root.position.y += Math.abs(Math.sin(t * 9)) * 0.12;
    fc = 'focused'; look = c.root.position.clone().add(fwd(hy.root.rotation.y).multiplyScalar(20)).add(v3(0, 3, 0));
  } else if (set === 'cls' && sh !== 'corner') {
    const LP = W.deskTop().setY(0).add(v3(3.0, 0, 2.6)); place(c, LP, yawTo(LP, W.deskTop().setY(0).add(v3(0, 0, -3.2)))); legs(c, 0, 0, 0); armsDown(c);
    const give = smooth(T.s17 + 0.15, T.eagle + 0.2, t) * (1 - smooth(T.e17 + 0.15, T.e17 + 0.6, t));
    if (give > 0) reach(c, 1, lp3(c.root.localToWorld(xs(-1.0, 2.8, 1.4)), W.eagleHand().add(v3(0.4, 0.1, 0.5)), give), v3(-1, -0.5, 0.2), 1);
    if (t < T.s17 + 0.15) reach(c, 1, c.root.localToWorld(xs(-1.0, 2.8, 1.4)), v3(-1, -0.5, 0.2));
    fc = t < T.s18 ? 'neutral' : t < T.open ? 'nervous' : t < T.peak ? 'shocked' : 'surprised';
    look = t < T.s18 ? boneW(W.V.apollo, 'Head') : t < T.open ? c.root.position.clone().add(v3(0.3, 0, 3)) : (t < T.drop ? W.dogP().clone().add(v3(0, 2, 0)) : W.dogP());
    gz = t >= T.s18 && t < T.open ? 'down' : undefined;
    if (sh === 'point' && t > T.A) { const k = smooth(T.A, T.A + 0.4, t), y0 = c.root.rotation.y, y1 = yawTo(LP, W.cornerC); c.root.rotation.y = y0 + wrap(y1 - y0) * k; c.root.position.addScaledVector(fwd(y1), 2.2 * smooth(T.A + 0.3, T.s20 + 0.1, t)); legs(c, (t - T.A) * 7, 0.45 * k, 0); fc = 'sad'; look = W.cornerC.clone().add(v3(0, 3, 0)); }
  } else if (sh === 'corner') {
    const tub = W.tubSeat(0); place(c, tub, W.cornerYaw); sit(c, 0.9, { out: 1 }); armsDown(c);
    reach(c, 0, W.peachEnd[0].position.clone().add(xs(0.9, 0.4, 0).applyAxisAngle(v3(0, 1, 0), W.cornerYaw)), v3(1, -0.5, 0.3));
    reach(c, 1, W.peachEnd[0].position.clone().add(xs(-0.9, 0.4, 0).applyAxisAngle(v3(0, 1, 0), W.cornerYaw)), v3(-1, -0.5, 0.3));
    fc = 'neutral'; look = W.camPos.clone(); c.neck.rotation.y = 0;
  }
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2, { gaze: gz });
}

// the villagers: one function, every frame (position, clip, face), hidden outside their set
function poseVillagers(t, sh) {
  const V = W.V, set = SETOF[sh];
  for (const v of Object.values(V)) v.root.visible = false;
  for (const p of W.peaches) p.visible = false;
  W.hat.visible = false; W.av.visible = false; W.tShades.visible = false;
  const blink = (v, s) => blinkEyes(t, s);
  if (set === 'street') {
    ['bob', 'rosie', 'punchy', 'phil'].forEach((id, i) => {
      const v = V[id]; v.root.visible = true;
      const seat = W.streetSeat(i, v);
      vAt(v, seat.p, seat.yaw); v.body('sit', 0.5 + i * 0.37);
      const nod = id === 'phil' && t > T.peach - 0.3 ? (t - T.peach + 0.3) : null;
      if (nod != null && nod < v.duration('nod')) v.body('nod', nod, { loop: false, blend: ['sit', 0.5, 0.35] });
      v.face({ eyes: blink(v, i + 2) });
      const pc = W.peaches[i]; pc.visible = true;
      const hold = seat.p.clone().add(v3(0, v.height * W.peachUp, 0)).addScaledVector(fwd(seat.yaw), v.height * W.peachFwd);
      pc.position.copy(hold); pc.rotation.set(0, i, 0);
      if (id === 'bob' && t > T.mistake - 0.1) {                                // the purple cat's peach slips: bonk on the lawn
        const u = t - (T.mistake - 0.1), g = 30;
        const fall = Math.min(u, 0.55), y = hold.y - 0.5 * g * fall * fall * 0.4;
        const ground = W.lawnY + 0.9;
        let p = hold.clone().addScaledVector(fwd(seat.yaw), 2.2 * Math.min(u, 0.55) / 0.55);
        p.y = Math.max(ground, y);
        if (u > 0.55) { const b = u - 0.55; p.y = ground + Math.max(0, 1.2 * Math.sin(Math.min(Math.PI, b * 5.5)) * Math.exp(-b * 2)); p.addScaledVector(fwd(seat.yaw), b * 1.2); }
        pc.position.copy(p); pc.rotation.set(u * 4, i, 0);
        v.face({ eyes: u > 0.3 ? 'half' : blink(v, i + 2) });
      }
    });
  }
  if (set === 'hills') {
    // the burped horse: appears on the pear top at the burp, stays until the whip pan; later goes to market
    const colt = V.colton;
    if (t >= T.horse && t < T.whip + 0.45) {
      colt.root.visible = true; vAt(colt, W.horseA, W.az + 0.5);
      colt.body('idle', t - T.horse);
      if (t < T.horse + 0.4) colt.fx({ squash: [1 + 0.25 * Math.exp(-(t - T.horse) * 10), 1 - 0.2 * Math.exp(-(t - T.horse) * 10)] });
      const bl = Math.floor((t - T.horse) * 2.6) % 2 === 1 && t < T.horse + 1.6;   // blinking, dazed
      colt.face({ eyes: bl ? 'shut' : t < T.s6 ? 'wide' : blink(colt, 5), talk: 0 });
    }
    // the tiger on her pear
    const tg = V.bianca;
    if (t >= T.whip - 0.01 && t < T.e11 + 0.3) {
      tg.root.visible = true; const top = W.tigerP(); vAt(tg, top, W.tigerYaw);
      tg.body(sh === 'lower' ? 'idle' : 'talk', t * 0.7);
      tg.face({ eyes: sh === 'lower' ? (t > T.better + 0.45 ? 'squint' : 'half') : blink(tg, 9), talk: talkEnvelope(t, [T.tiger + 0.1, T.e8], { seed: 4, rate: 7 }) * 0.6 });
      // her shades: on her face, lowered on "better"
      W.tShades.visible = true; const lo = smooth(T.better + 0.1, T.better + 0.55, t);
      onHead(W.tShades, tg, v3(0, W.tgEye.y - 0.5 * lo, W.tgEye.z + 0.1 * lo), new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), 0.3 * lo));
      // her horse with the hat turns in
      const pc = V.peaches; pc.root.visible = true;
      const k = smooth(T.hatIn, T.hat + 0.05, t);
      vAt(pc, W.horseBP(), W.tigerYaw - 2.4 + 2.5 * k);
      pc.body(k > 0 && k < 1 ? 'walk' : 'idle', t); pc.face({ eyes: t > T.hat ? 'half' : blink(pc, 11) });
      W.hat.visible = t >= T.hatIn - 0.25; if (W.hat.visible) onHead(W.hat, pc, v3(0, W.hatY, W.hatZ), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0.14)));
    }
    // after the topple: the tiger slides down and lands sitting in the tub at the bottom, holding a peach
    if (t >= T.s14 - 0.01 && SETOF[sh] === 'hills' && (sh === 'shove' || sh === 'roll' || sh === 'topple')) {
      tg.root.visible = true; const top = W.tigerP(), seat = W.tub2Seat();
      if (t < T.hit) { vAt(tg, top, W.tigerYaw); tg.body('talk', t * 0.7); tg.face({ eyes: 'half' }); }
      else {
        const u = clamp((t - T.hit - 0.25) / (T.land - T.hit - 0.25));
        const p = top.clone().lerp(seat, easeIn(u)); p.y += 9 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (1 - u) * 0.6;
        if (u <= 0) p.copy(top);
        vAt(tg, p, lerp(W.tigerYaw, W.tub2Yaw, smooth(0, 0.8, u)));
        if (u < 1) { tg.body('react_big', (t - T.hit) * 0.8, { loop: false }); tg.fx({ tilt: 0.6 * Math.sin(u * 9) * (1 - u), lean: -0.4 * (1 - u) }); tg.face({ eyes: 'wide' }); }
        else { tg.root.position.y = sitAt(tg, seat.y + W.tubFloor) ; tg.body('sit', 0.4); const land = t - T.land; if (land < 0.2) tg.fx({ squash: [1.12 - land * 0.6, 0.88 + land * 0.6] }); tg.face({ eyes: land > 0.5 ? 'angry' : 'wide' }); }
        if (u >= 1) { const pc2 = W.peaches[4]; pc2.visible = true; pc2.position.copy(tg.root.position).add(v3(0, tg.height * W.peachUp, 0)).addScaledVector(fwd(tg.root.rotation.y), tg.height * W.peachFwd); }
      }
    }
  }
  if (set === 'market') {
    const fox = V.crazy_redd; fox.root.visible = true; vAt(fox, W.N.MK.clone().add(v3(2.2, 0, -5.0)), -0.2);
    const pat = t > T.apple - 0.3 && t < T.s13;
    fox.body(pat ? 'clap' : (t > T.change - 0.2 && t < T.change + 0.8 ? 'point' : 'idle'), t - T.s12);
    fox.face({ eyes: 'squint', talk: talkEnvelope(t, [T.fox + 0.1, T.fox + 0.55], { seed: 7 }) });
    const colt = V.colton;
    if (t < T.s13 + 0.3) { colt.root.visible = true; vAt(colt, W.N.MK.clone().add(v3(-5.5, 0, 7.5)), Math.PI - 0.4); colt.body('idle', t); colt.face({ eyes: blink(colt, 6) }); }
    const sm = V.small; sm.root.visible = t > T.s13 - 0.05;
    if (sm.root.visible) {
      walkBetween(sm, t, T.s13 + 0.1, T.change + 0.55, W.N.MK.clone().add(v3(0.5, 0, -13)), W.N.MK.clone().add(v3(2.6, 0, 9.0)), { clip: 'run', face: W.lead.root.position });
      sm.face({ eyes: t > T.smaller ? 'open' : blink(sm, 12) });
    }
    // the bell bag on the crate, patted by the fox; the apple beside him
    W.N.bellBag.position.copy(W.N.crate.position).add(v3(0, W.crateTop + (pat ? 0.15 * Math.abs(Math.sin((t - T.apple) * 12)) : 0), 0));
    const push = smooth(T.apple + 0.1, T.apple + 0.8, t);
    W.N.apple.visible = true; W.N.apple.position.copy(W.N.MK).add(v3(8.0 - 1.5 * push, 0, -6 + 2.5 * push)); W.N.apple.rotation.set(0, 0, 0.5 * push);
  }
  if (set === 'school') {
    const sm = V.small; sm.root.visible = true; const p = W.rideP(t); vAt(sm, p, Math.PI); sm.body('run', t * 1.1); sm.fx({ lean: 0.45, squash: [1, 0.94 + 0.04 * Math.sin(t * 22)] }); sm.face({ eyes: 'squint' });
  }
  if (set === 'cls') {
    const ea = V.apollo; ea.root.visible = sh !== 'corner';
    if (ea.root.visible) {
      vAt(ea, W.deskTop().clone().setY(0).add(v3(0, 0, -3.2)), 0);
      if (t < T.e18 - 0.2) ea.body('point', 0.2);
      else if (t < T.sticker) ea.body('idle', t);
      else if (t < T.s20 - 0.6) ea.body('point', 0.25 + 0 * t);
      else ea.body('idle', t);
      if (sh === 'point' && t > T.A - 0.2) { ea.body('point', 1.0); ea.root.rotation.y = 0.9 * smooth(T.A - 0.2, T.A + 0.2, t); }
      const wide = t > T.vortex - 0.2;
      ea.face({ eyes: wide ? 'wide' : t > T.e17 ? 'squint' : blink(ea, 3) });
    }
    if (sh === 'corner') {
      const tg = V.bianca; tg.root.visible = true; const s = W.tubSeat(1);
      vAt(tg, s.clone().setY(0), W.cornerYaw); tg.root.position.y = sitAt(tg, s.y + W.tubFloor); tg.body('sit', 0.4);
      const blinkT = t > T.mistake2 + 0.6 && t < T.mistake2 + 0.75; tg.face({ eyes: blinkT ? 'shut' : 'half' });
      W.peaches[5].visible = true; W.peaches[5].position.copy(tg.root.position).add(v3(0, tg.height * W.peachUp, 0)).addScaledVector(fwd(W.cornerYaw), tg.height * W.peachFwd);
      W.peachEnd[0].visible = true; W.peachEnd[0].position.copy(W.tubSeat(0)).add(v3(0, W.tubFloor + 0.55, 0)).addScaledVector(fwd(W.cornerYaw), 1.7);
    }
  }
}

// the dog: in the notebook (its back half sticking out, kicking, tail wagging), rising in the beam, sitting on the desk with its A
function poseDog(t, sh, nbs) {
  const d = W.dog, set = SETOF[sh];
  d.visible = false; W.dogA.visible = false; W.dogShades.visible = false;
  const inBook = nbs.visible && !(set === 'cls' && t >= T.vortex - 0.05);
  W.clipPlane.constant = 1e6;   // nothing clipped unless in the book
  if (inBook) {
    d.visible = true;
    const nb = W.nb; nb.updateMatrixWorld(true);
    // the dog's frame: head toward the spine (-z of the notebook), lying on the bottom pages, rear out of the mouth
    d.position.copy(nb.localToWorld(v3(0, W.nbFloor, W.nbD / 2 + W.dogBack)));
    d.quaternion.copy(nb.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI));
    d.scale.setScalar(W.dogS * nbs.sc);
    const quiet = t > T.sung + 0.25;
    d.pose(t * (quiet ? 0.6 : 1.3), quiet ? 'Idle' : 'Run');
    W.wag(t, quiet ? 1.0 : 1.6);
    // the clip plane: keep what is outside the mouth (+z of the notebook)
    const n = v3(0, 0, 1).applyQuaternion(nb.quaternion), m = nb.localToWorld(v3(0, 0, W.nbD / 2 - 0.05));
    W.clipPlane.setFromNormalAndCoplanarPoint(n, m);
  } else if (set === 'cls' && t >= T.vortex - 0.05 && sh !== 'corner') {
    d.visible = true; d.scale.setScalar(W.dogS);
    const dt = W.deskTop();
    if (t < T.drop) {                                                    // rising in the beam, ears flapping, paws spread
      const u = clamp((t - T.vortex) / (T.peak - T.vortex)), y = dt.y + 0.4 + W.riseH * easeOut(u);
      d.position.set(dt.x, y, dt.z + 0.4); d.rotation.set(-0.3, Math.PI * 0.0 + Math.sin(t * 3) * 0.4 + u * 6.28, 0);
      d.pose(t * 2.2, 'Run'); W.wag(t, 3); W.ears(t, 1);
    } else {                                                             // lands sitting on the desk
      const u = clamp((t - T.drop) / 0.32), y0 = dt.y + 0.4 + W.riseH, y1 = dt.y + 0.32;
      d.position.set(dt.x, lerp(y0, y1, u * u), dt.z + 0.5); d.rotation.set(-0.55 * smooth(0.6, 1, u), 0, 0);
      d.pose(t, 'Idle'); W.wag(t, 1.4); W.ears(t, 0);
      if (u >= 1) { const land = t - T.drop - 0.32; if (land < 0.18) d.scale.set(W.dogS * (1.1 - land * 0.5), W.dogS * (0.86 + land * 0.75), W.dogS * (1.1 - land * 0.5)); }
      W.sitDog(d);
      W.dogShades.visible = true; W.dogA.visible = t > T.sticker;
      W.placeDogFace();
      if (t > T.sticker && t < T.sticker + 0.25) W.dogA.scale.setScalar(1.6 - 2.4 * (t - T.sticker)); else W.dogA.scale.setScalar(1);
    }
  }
}

// ---- smoke, leaves, sparkles ----
function puffs(t, sh) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const set = SETOF[sh];
  if (set === 'hills' && t > T.burp - 0.05 && t < T.burp + 2.5) {
    const c = W.nbTop.clone().add(v3(0, 0.8, 0));
    for (let j = 0; j < 22; j++) { const a = j / 22 * Math.PI * 2; list.push({ t0: T.burp + R(j) * 0.05, pos: c.clone().add(v3(Math.cos(a) * 0.8, 0.2, Math.sin(a) * 0.8)), vel: v3(Math.cos(a) * 14, 1.5 + R(j + 3) * 2, Math.sin(a) * 14), rise: 0.6, size: 3.2 + R(j) * 2, grow: 1.4, dur: 1.8, color: '#f1eee8', alpha: 0.8 }); }
    const hp = W.V.colton.root.position;
    for (let j = 0; j < 12; j++) { const a = j * 2.4; list.push({ t0: T.horse, pos: hp.clone().add(v3(Math.cos(a) * 1.2, 1 + (j % 4), Math.sin(a) * 1.2)), vel: v3(Math.cos(a) * 3, 1.5, Math.sin(a) * 3), size: 1.6 + R(j) * 1.2, grow: 1.2, dur: 1.2, color: '#ffffff', alpha: 0.75 }); }
  }
  if (set === 'hills' && t > T.hit - 0.05 && t < T.land + 2) {                    // the hit: pear skin bits and a dust puff, then the tub landing
    const b = W.hitP.clone();
    for (let j = 0; j < 20; j++) { const a = j / 20 * Math.PI * 2; list.push({ t0: T.hit, pos: b.clone().add(v3(Math.cos(a) * 2, 1 + R(j) * 3, Math.sin(a) * 2)), vel: v3(Math.cos(a) * 10, 3 + R(j) * 4, Math.sin(a) * 10), size: 3 + R(j) * 2, grow: 1.6, dur: 2.0, color: '#d9c9a6', alpha: 0.7 }); }
    const s = W.tub2Seat(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; list.push({ t0: T.land, pos: s.clone().add(v3(Math.cos(a) * 3, 0.3, Math.sin(a) * 3)), vel: v3(Math.cos(a) * 5, 1, Math.sin(a) * 5), size: 2.2, grow: 1.5, dur: 1.2, color: '#d9c9a6', alpha: 0.6 }); }
  }
  if (set === 'cls' && t > T.drop && t < T.drop + 1.5) { const d = W.deskTop(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; list.push({ t0: T.drop + 0.32, pos: d.clone().add(v3(Math.cos(a) * 0.8, 0.2, 0.5 + Math.sin(a) * 0.8)), vel: v3(Math.cos(a) * 3, 0.8, Math.sin(a) * 3), size: 0.9, grow: 1.2, dur: 0.8, color: '#ffffff', alpha: 0.6 }); } }
  if (set === 'cls' && t > T.sticker && t < T.sticker + 1.2) { const p = W.dogA.getWorldPosition(v3()); for (let j = 0; j < 14; j++) { const a = j * 2.4; list.push({ t0: T.sticker, pos: p.clone(), vel: v3(Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0.5), size: 0.35, grow: 0.5, dur: 0.6, color: '#fff3a0', alpha: 0.95 }); } }
  if (sh === 'shades' && t > T.sung && t < T.sung + 0.8) { const p = W.shadesSpot(); for (let j = 0; j < 6; j++) { const a = j * 1.05; list.push({ t0: T.sung + 0.15, pos: p.clone().add(v3(0.3, 0.2, 0.1)), vel: v3(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0), size: 0.25, grow: 0.4, dur: 0.45, color: '#ffffff', alpha: 1 }); } }
  W.smoke.set(t, list);
  // a single leaf drifting down after the burp
  W.leaf.visible = set === 'hills' && t > T.burp + 0.2 && t < T.s7;
  if (W.leaf.visible) { const u = t - T.burp - 0.2; W.leaf.position.copy(W.topA).add(v3(-1.5 + Math.sin(u * 2.4) * 1.4, 8.5 - u * 1.6, 1.5)); W.leaf.rotation.set(Math.sin(u * 3) * 0.8, u * 1.5, Math.cos(u * 2.6) * 0.7); }
}

// ---- the VFX beats (set before frame()) ----
function vfx(t, sh) {
  const set = SETOF[sh], F = W.F;
  F.ring.visible = false; F.rib.forEach((r) => (r.visible = false)); F.vortex.visible = false; F.beam.visible = false; F.leak.visible = false; F.leakL.intensity = 0;
  // the burp: a shockwave ring blowing across the hilltop
  if (set === 'hills' && t > T.burp && t < T.burp + 1.0) {
    const u = (t - T.burp) / 1.0; F.ring.visible = true; F.ring.position.copy(W.nbTop).add(v3(0, 0.6, 0)); F.ring.scale.setScalar(1 + 26 * K.easeOutExpo(u));
    F.ring.material.opacity = 0.75 * (1 - u) ** 1.5;
  }
  // the apple's slash ribbons
  if ((sh === 'roll' || sh === 'shove') && t > T.push + 0.1 && t < T.hit + 0.1) {
    const a = W.appleAt(t), dir = W.appleDir;
    F.rib.forEach((r, i) => { r.visible = true; r.position.copy(a).add(v3(0, W.appleR, 0)).addScaledVector(dir, -0.6 - i * 1.2); r.rotation.set(0, Math.atan2(dir.x, dir.z) + Math.PI / 2, 0); r.rotateX(-(t * 9 + i * 2.1)); const ru = r.material.uniforms; ru.uTime.value = t; ru.uOpacity.value = 0.9 - i * 0.25; });
  }
  // the climax: light leaking from the pages, the ground vortex on the desk, the helix beam to the ceiling
  if (set === 'cls' && t > T.open && t < T.drop + 0.6 && sh !== 'corner') {
    const dt = W.deskTop();
    const leak = smooth(T.open + 0.2, T.open + 0.6, t) * (1 - smooth(T.peak, T.drop + 0.4, t));
    F.leak.visible = leak > 0.01; F.leak.position.copy(dt).add(v3(0, 0.25, 0.4)); F.leak.material.opacity = leak; F.leakL.intensity = 60 * leak; F.leakL.position.copy(dt).add(v3(0, 1.2, 1.0));
    const vk = smooth(T.vortex - 0.1, T.vortex + 0.25, t) * (1 - smooth(T.drop, T.drop + 0.5, t));
    if (vk > 0.01) { F.vortex.visible = true; F.vortex.position.copy(dt).add(v3(0, 0.08, 0.4)); const vu = F.vortex.material.uniforms; vu.uTime.value = t * 1.6; vu.uOpacity.value = vk; vu.uDissolve.value = 1 - vk; }
    const bk = smooth(T.vortex, T.vortex + 0.25, t) * (1 - smooth(T.peak + 0.1, T.drop + 0.4, t));
    if (bk > 0.01) { F.beam.visible = true; F.beam.position.copy(dt).add(v3(0, 0.1, 0.4)); F.beam.rotation.y = t * 2.2; for (const m of F.beamMats) { m.uniforms.uTime.value = t; m.uniforms.uOpacity.value = bk * 0.85; } F.beam.scale.set(lerp(0.4, 1, bk), 1, lerp(0.4, 1, bk)); }
  }
}

// ---- the colour beats ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (sh === 'mistake') { const k = smooth(T.mistake - 0.05, T.mistake + 0.05, t); return cm.set({ mono: 0.85 * k, contrast: 1.3, only: [W.lead.root, W.peaches[0]], keepSat: 1.2 }); }
  if (sh === 'rise') { const k = smooth(T.s9 - 0.05, T.s9 + 0.2, t); return cm.set({ mono: k, contrast: 1.25, only: [W.pearBPivot, W.V.bianca.root], keepSat: 1.3 }); }
  if (sh === 'hat') {
    if (t < T.hat + 0.05) return cm.set({ mono: 1, contrast: 1.25, only: [W.V.peaches.root, W.hat], keepSat: 1.3 });
    const r = easeOut(clamp((t - T.hat - 0.05) / 0.5)) * 1.6;
    if (r < 1.6) return cm.set({ mono: 1, contrast: 1.2, keepAmt: 0, burst: { at: W.hat.position.clone(), r, soft: 0.1, ring: 0.8, ringColour: '#ffe9a8' } });
    return cm.set({ mono: 0 });
  }
  if (sh === 'corner') { const k = smooth(T.mistake2 - 0.05, T.mistake2 + 0.1, t); return cm.set({ mono: 0.6 * k, contrast: 1.2, only: [W.lead.root, W.V.bianca.root, W.peaches[5], W.peachEnd[0]], keepSat: 1.15 }); }
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const sh0 = shotAt(W.shots, t), set = SETOF[sh0.name];
  applyEnv(ctx, set === 'bed' || set === 'cls' ? ENVIN : ENV);
  W.camPos = W.lastCam || v3(0, 5, 20);
  // poses first: the shots frame them (pure in t). Two passes: the notebook follows the lead's hand.
  W.curShot = sh0.name;
  poseVillagers(t, sh0.name);
  poseLead(t, sh0.name);
  W.scene.updateMatrixWorld(true);
  const nbs = notebookAt(t, sh0.name);
  W.nb.visible = nbs.visible && !!nbs.pos;
  if (W.nb.visible) { W.nb.position.copy(nbs.pos); if (nbs.quat) W.nb.quaternion.copy(nbs.quat); else W.nb.rotation.copy(nbs.rot); W.nb.scale.setScalar(W.nbS * nbs.sc); W.nb.set({ open: nbs.open }); }
  W.nb.updateMatrixWorld(true);
  // the notebook's sunglasses (on after "sunglasses"); the tiger's notebook with aviators
  W.nbShades.visible = W.nb.visible && t > T.sung + 0.15; if (W.nbShades.visible) W.placeNbShades();
  W.nb2.visible = SETOF[sh0.name] === 'hills' && t > T.whip - 0.01 && t < T.e11 + 0.3;
  if (W.nb2.visible) W.placeNb2(t);
  poseDog(t, sh0.name, { ...nbs, visible: W.nb.visible });
  // second pass for the camera (shots read poses)
  W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // debug (?cc=t:name,yawDeg,dist,height;t:...): a close check camera orbiting one character (clipping review)
  { const ce = (Q.get('cc') || '').split(';').filter(Boolean).map((e) => e.split(':')).find(([et]) => Math.abs(+et - t) < 0.002), cc = ce && ce[1]; if (cc) { const [nm, yd, ds, hh] = cc.split(','); const o = nm === 'lead' ? W.lead.root : nm === 'dog' ? W.dog : nm === 'nb' ? W.nb : W.V[nm].root;
      const c = new THREE.Box3().setFromObject(o).getCenter(v3()), a = THREE.MathUtils.degToRad(+yd);
      sh = { ...sh, pos: c.clone().add(v3(Math.sin(a) * +ds, +hh, Math.cos(a) * +ds)), look: c, fov: 40 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  W.lastCam = sh.pos.clone();
  // props that depend on time
  W.propsAt(t, sh.name);
  puffs(t, sh.name);
  vfx(t, sh.name);
  // only the shot's own set is shown
  { const N = W.N, on = { bed: N.bed, street: N.street, hills: N.hills, market: N.market, school: N.school, cls: N.cls }; for (const [g, o] of Object.entries(on)) o.visible = g === set; }
  W.N.ground.visible = set !== 'hills';
  colourAt(t, sh.name);
  // the optical post: the burp's shockwave + heat haze; the apple hit's slash cut; the dog's eclipse corona
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  if (sh.name === 'burp') { K.setImpactTargetWorldPos(im, W.nbTop, ctx.camera); const sw = K.remap(t, T.burp, T.burp + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.07 * (1 - sw) : 0; u.uHeatHaze.value = 0.7 * (1 - smooth(T.burp, T.burp + 1.2, t)); }
  if (sh.name === 'swell') { K.setImpactTargetWorldPos(im, W.nbTop, ctx.camera); u.uHeatHaze.value = 0.35 * smooth(T.swell, T.burp, t); }
  if (sh.name === 'topple') { K.setImpactTargetWorldPos(im, W.hitP, ctx.camera); u.uImpactMode.value = 1; u.uImpactFrame.value = t >= T.hit && t < T.hit + 2 / 60 ? 1 : 0; const sw = K.remap(t, T.hit, T.hit + 0.6); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.04 * (1 - sw) : 0; }
  if (sh.name === 'beam') { K.setImpactTargetWorldPos(im, W.deskTop().clone().add(v3(0, W.riseH + 0.6, 0.4)), ctx.camera); u.uImpactMode.value = 2; u.uImpactFrame.value = t >= T.peak && t < T.peak + 2 / 60 ? 1 : 0; const sw = K.remap(t, T.peak, T.peak + 0.6); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0; }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.burp, 0.6, 1.2), sk(T.hit, 0.5, 0.9), sk(T.peak, 0.5, 0.9), sk(T.land, 0.25, 0.5));
  const flash = t > T.peak && t < T.peak + 0.16 ? 0.35 * (1 - (t - T.peak) / 0.16) : 0;
  const steady = t < 3 || ['bed0', 'bed1', 'corner', 'dogA', 'shades', 'tail', 'aviator', 'swell'].includes(sh.name);
  frame(ctx, t, sh, { steady, shake, flash, flashColor: '#fff6dc', shadowSpan: set === 'hills' ? 170 : set === 'street' || set === 'school' || set === 'market' ? 110 : 40 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep761', { look: 'pro', avatars: [LEAD] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 5000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'angry', 'nervous', 'grin', 'sad', 'blink']);
  await loadGaze(['focused', 'smug', 'surprised', 'nervous', 'skeptic', 'neutral'], 'down');
  // the lead
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: LEAD, alti: true, skin: '#eac8aa', caustic: false, scale: QS }); scene.add(c.root);
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); jointify(c); c.m = measure(c); W.lead = c;
  U.skinGlow = 0.1;
  { rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; W.leadH = H(c).y; }
  // the fringe: drop the hair triangles in front of the eyes (the face must read); head-local coordinates
  { rs(c); c.root.updateMatrixWorld(true); const hInv = new THREE.Matrix4().copy(c.head.matrixWorld).invert(), box3 = new THREE.Box3();
    c.headParts?.forEach((m) => { m.geometry.computeBoundingBox(); box3.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld))); });
    let cut = 0, tot = 0;
    if (!box3.isEmpty()) { const cz = (box3.min.z + box3.max.z) / 2, Hh = box3.max.y - box3.min.y, top = box3.min.y + Hh * 0.8, lo = box3.min.y + Hh * 0.28, hx = (box3.max.x - box3.min.x) / 2, cx = (box3.min.x + box3.max.x) / 2;
      c.head.traverse((m) => { if (!m.isMesh || c.headParts.includes(m) || m === c.faceSheet || m.userData.noAO) return; const M = new THREE.Matrix4().multiplyMatrices(hInv, m.matrixWorld), g = m.geometry.clone(), q = g.attributes.position, n = g.index ? g.index.count : q.count, keep = [], vv3 = new THREE.Vector3();
        const inBox = (i) => { vv3.fromBufferAttribute(q, i).applyMatrix4(M); return vv3.z > cz + 0.05 && vv3.y < top && vv3.y > lo && Math.abs(vv3.x - cx) < hx * 0.92; };
        for (let i = 0; i < n; i += 3) { const ids = g.index ? [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)] : [i, i + 1, i + 2]; tot++; if (ids.some(inBox)) cut++; else keep.push(...ids); }
        if (keep.length < n) { g.setIndex(keep); m.geometry = g; } }); }
    console.warn('fringe: cut', cut, 'of', tot, 'hair triangles; head box', JSON.stringify([box3.min.toArray().map((x) => +x.toFixed(2)), box3.max.toArray().map((x) => +x.toFixed(2))])); }
  const LH = W.leadH;   // eye height of the lead
  const UV = 0.8 * (LH + 0.6);
  console.warn('lead head', LH.toFixed(2), 'villager unit', UV.toFixed(2), 'legs', JSON.stringify(c.m));
  // the sets
  const N = await hwSets(scene, { U: UV }); W.N = N; scene.updateMatrixWorld(true);
  // the villagers
  await loadVillagers(['bob', 'rosie', 'punchy', 'phil', 'colton', 'peaches', 'bianca', 'crazy_redd', 'apollo']);
  W.V = {};
  for (const id of ['bob', 'rosie', 'punchy', 'phil', 'colton', 'peaches', 'bianca', 'crazy_redd', 'apollo']) { W.V[id] = makeVillager(id, { unit: UV }); scene.add(W.V[id].root); }
  W.V.small = makeVillager('colton', { unit: UV * 0.6 }); scene.add(W.V.small.root);
  // giant peaches (0 bob, 1 rosie, 2 punchy, 3 phil, 4 the tiger at the pear's foot, 5 the tiger in the corner) + the lead's peach in the corner
  W.peaches = []; for (let i = 0; i < 6; i++) { const p = await loadProp('peach', { height: UV * 0.3 }); scene.add(p); W.peaches.push(p); }
  W.peachEnd = [await loadProp('peach', { height: UV * 0.3 })]; scene.add(W.peachEnd[0]);
  // the notebook and the dog
  W.nb = notebook({ W: 2.5, D: 1.95 }); scene.add(W.nb); W.nbS = 1; W.nbD = 1.95; W.nbFloor = W.nb.userData.th + 0.12;
  W.dog = N.dog(1); scene.add(W.dog);
  { W.dog.pose(0, 'Idle'); W.dog.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.dog); const sz = b.getSize(v3()); console.warn('dog native (S units)', JSON.stringify(sz.toArray().map((x) => +x.toFixed(2)))); W.dogS = 2.7 / Math.max(sz.x, sz.z) * W.dog.scale.x; W.dogLen = Math.max(sz.x, sz.z) * W.dogS; W.dogH = sz.y * W.dogS; W.dogBack = 0.15; }
  W.dog.scale.setScalar(W.dogS);
  { W.dog.position.set(0, 0, 0); W.dog.rotation.set(0, 0, 0); W.dog.pose(0, 'Idle'); W.dog.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.dog), hp = W.dog.bones.head.getWorldPosition(v3());
    console.warn('dog box', JSON.stringify([b.min.toArray().map((x) => +x.toFixed(2)), b.max.toArray().map((x) => +x.toFixed(2))]), 'head bone', JSON.stringify(hp.toArray().map((x) => +x.toFixed(2))));
    headRest(W.dog, 'Head', () => W.dog.pose(0, 'Idle')); }
  W.clipPlane = new THREE.Plane(v3(0, 0, 1), 1e6);
  W.dog.traverse((o) => { if (o.isMesh) { o.material.clippingPlanes = [W.clipPlane]; o.material.clipShadows = true; } });
  W.wag = (t, amp) => { const b = W.dog.bones; if (b.tail) { b.tail.quaternion.copy(W.dog.rest.tail).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, Math.sin(t * 18) * 0.55 * amp))); } };
  W.ears = (t, k) => { const b = W.dog.bones; for (const [e, s] of [[b.earL, 1], [b.earR, -1]]) if (e) e.quaternion.copy(W.dog.rest[s > 0 ? 'earL' : 'earR']).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * k * 0.7 * Math.sin(t * 22)))); };
  W.sitDog = (d) => { const b = d.bones; if (b.lh) { b.lh.quaternion.copy(d.rest.lh).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0, 0))); b.rh.quaternion.copy(d.rest.rh).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0, 0))); } };
  W.dogShades = shades('wayfarer', 0.55); scene.add(W.dogShades);
  W.dogA = goldA(0.45); scene.add(W.dogA);
  W.placeDogFace = () => { onHead(W.dogShades, W.dog, v3(0, W.dogEye.y, W.dogEye.z)); onHead(W.dogA, W.dog, v3(0, W.dogEye.y - 0.75, W.dogEye.z + 0.15)); };
  W.dogEye = { y: +(Q.get('dey') || 0.12), z: +(Q.get('dez') || 0.42) };
  // sunglasses for the notebook; the tiger's notebook (blue) with aviators; her own shades; the top hat
  W.nbShades = shades('wayfarer', 1.15); scene.add(W.nbShades);
  W.shadesHeld = shades('wayfarer', 1.15); scene.add(W.shadesHeld);
  W.shadesSpot = () => W.nb.localToWorld(v3(0, W.nb.userData.mouthY + 0.25, W.nbD / 2 - 0.35));
  W.placeNbShades = () => { const top = W.nb.userData.top; top.updateMatrixWorld(true); W.nbShades.position.copy(top.localToWorld(v3(0, 0.3, W.nbD - 0.32))); W.nbShades.quaternion.copy(top.getWorldQuaternion(new THREE.Quaternion())); W.nbShades.rotateX(-1.25); };
  W.nb2 = notebook({ W: 2.5, D: 1.95, cover: '#2f6fd1' }); scene.add(W.nb2);
  W.av = shades('aviator', 1.45); W.nb2.userData.top.add(W.av); W.av.position.set(0, 0.35, W.nbD - 0.3); W.av.rotation.x = -1.25;
  W.av.visible = true;
  W.tShades = shades('aviator', 1.6); scene.add(W.tShades); W.tgEye = { y: +(Q.get('tey') || 0.55), z: +(Q.get('tez') || 1.25) };
  W.hat = topHat(0.62); scene.add(W.hat); W.hatY = +(Q.get('haty') || 1.45); W.hatZ = +(Q.get('hatz') || -0.1);
  for (const id of ['bianca', 'peaches', 'colton']) headRest(W.V[id]);
  W.pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 6), new THREE.MeshStandardMaterial({ color: '#f2c234', roughness: 0.5 })); W.pencil.castShadow = true; scene.add(W.pencil);
  W.card = flashCard(); scene.add(W.card);
  W.reins = rope(0.05); scene.add(W.reins);
  W.leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ color: '#6fb04a', side: THREE.DoubleSide, roughness: 0.7 })); scene.add(W.leaf);
  // ---- the places ----
  // bedroom: the desk top (measured)
  { const d = N.bedKit.desk; const b = N.sz(d); console.warn('desk', N.fmt(b)); W.deskP = v3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2); }
  W.nbW = () => W.nb.position.clone();
  W.nbFront = () => v3(0, 0, 1).applyQuaternion(W.nb.quaternion).setY(0).normalize();
  W.nb2W = () => W.nb2.position.clone();
  // street: the lead in the road in front of the purple cat's house; the four tub seats
  W.lawnY = 0;
  W.tubFloor = 0.3 * S; W.peachUp = +(Q.get('pu') || 0.13); W.peachFwd = +(Q.get('pf') || 0.3);
  W.streetSeat = (i, v) => { const tb = N.tubs[i]; const b = N.sz(tb); return { p: v3((b.min.x + b.max.x) / 2, sitAt(v, b.min.y + W.tubFloor), (b.min.z + b.max.z) / 2), yaw: 0 }; };
  { const b = N.sz(N.tubs[0]); console.warn('tub', N.fmt(b)); W.tubH = b.max.y - b.min.y; }
  W.roadP = N.sz(N.tubs[0]).getCenter(v3()).setY(0).add(v3(2.5, 0, 25));
  // hills: the pear tops, the lead's place, the tiger's
  const ray = new THREE.Raycaster();
  W.surf = (obj, x, z) => { obj.updateMatrixWorld(true); ray.set(v3(x, 500, z), v3(0, -1, 0)); const h = ray.intersectObject(obj, true)[0]; return h ? { p: h.point.clone(), n: h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize() : v3(0, 1, 0) } : { p: v3(x, 0, z), n: v3(0, 1, 0) }; };
  W.pearA = N.pearA.position.clone();
  { const prof = []; for (let y = 10; y <= 39; y += 3) { ray.set(v3(600, y, 80), v3(0, 0, -1)); const h = ray.intersectObject(N.pearA, true)[0]; prof.push(y + ':' + (h ? h.point.z.toFixed(1) : '-')); } console.warn('pearA profile (z radius at y)', prof.join(' ')); }
  W.az = Math.atan2(30, 62);                               // the camera side of pear A
  { const F = fwd(W.az), R = rgt(W.az), c = W.pearA, at = (f, r) => W.surf(N.pearA, c.x + F.x * f + R.x * r, c.z + F.z * f + R.z * r);
    W.topA = at(1.0, 1.9).p; W.nbTopS = at(2.0, -1.4); W.nbTop = W.nbTopS.p; W.horseA = at(-1.9, -1.3).p; W.camSide = c.clone().addScaledVector(F, 60);
    W.whipCam = at(4.5, -2.5).p.add(v3(0, 1.6, 0)).addScaledVector(F, 3); }
  W.leadYawA = W.az;                                        // facing the camera side (the "top" shot)
  W.readYaw = yawTo(W.topA, W.nbTop);
  console.warn('pearA top', JSON.stringify(W.topA.toArray().map((x) => +x.toFixed(2))), 'nbTop', JSON.stringify(W.nbTop.toArray().map((x) => +x.toFixed(2))), 'horse', JSON.stringify(W.horseA.toArray().map((x) => +x.toFixed(2))), 'pear box', N.fmt(N.sz(N.pearA)));
  // the pear's surface toward the climb camera at height y: { p, n, yaw }
  W.pearSurf = (y) => { const p = W.pearA, az = W.az; const dir = v3(Math.sin(az), 0, Math.cos(az)); ray.set(p.clone().setY(y).addScaledVector(dir, 60), dir.clone().negate()); const h = ray.intersectObject(N.pearA, true)[0]; const pt = h ? h.point : p.clone().setY(y); const n = h && h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : dir; return { p: pt, n, yaw: az }; };
  // the tiger's pear in a pivot at its base (it rises and topples); her spots are in the pivot's frame
  W.pearBPivot = new THREE.Group(); W.pearBPivot.position.copy(N.pearB.position); N.hills.add(W.pearBPivot); N.pearB.position.set(0, 0, 0); W.pearBPivot.add(N.pearB);
  W.dirAB = W.pearBPivot.position.clone().sub(W.pearA).setY(0).normalize();
  W.tigerYaw = Math.atan2(-W.dirAB.x, -W.dirAB.z) - 0.35;   // toward the lead's pear, a little turned
  { const c = W.pearBPivot.position, F = fwd(W.tigerYaw), R = rgt(W.tigerYaw), at = (f, r) => W.surf(N.pearB, c.x + F.x * f + R.x * r, c.z + F.z * f + R.z * r);
    W.pearBPivot.updateMatrixWorld(true);
    W.tigerL = W.pearBPivot.worldToLocal(at(0.8, -1.7).p); W.horseBL = W.pearBPivot.worldToLocal(at(-0.4, 3.0).p); }
  W.pearBBase = () => W.pearBPivot.position.clone();
  W.tigerP = () => { W.pearBPivot.updateMatrixWorld(true); return W.pearBPivot.localToWorld(W.tigerL.clone()); };
  W.horseBP = () => { W.pearBPivot.updateMatrixWorld(true); return W.pearBPivot.localToWorld(W.horseBL.clone()); };
  W.topB = W.tigerP;
  // the apple roll: from the lead's hill to the foot of her pear
  const groundY = (x, z) => Math.max(0, N.H1.yAt(x, z), N.H2.yAt(x, z));
  W.appleDir = W.dirAB.clone();
  W.apple0 = W.pearA.clone().addScaledVector(W.dirAB, 27); W.apple0.y = groundY(W.apple0.x, W.apple0.z);
  W.shoveP = W.apple0;
  W.leadShoveP = W.apple0.clone().addScaledVector(W.dirAB, -(3.75 + 1.5)); W.leadShoveP.y = groundY(W.leadShoveP.x, W.leadShoveP.z);
  W.hitP = W.pearBBase().addScaledVector(W.dirAB, -15); W.hitP.y = groundY(W.hitP.x, W.hitP.z);
  W.appleAt = (t) => { const u = clamp((t - T.push) / (T.hit - T.push)), e = u * u * (1.6 - 0.6 * u); const p = W.apple0.clone().lerp(W.hitP, e); p.y = groundY(p.x, p.z); return p; };
  { const d = W.dirAB, s = v3(-d.z, 0, d.x); const p = W.pearBBase().addScaledVector(d, -16).addScaledVector(s, 16); N.tub2.position.set(p.x, groundY(p.x, p.z) - 0.15, p.z); N.tub2.rotation.y = Math.atan2(s.x, s.z); }
  W.tub2Seat = () => { const b = N.sz(N.tub2); return b.getCenter(v3()).setY(b.min.y); };
  W.tub2Yaw = N.tub2.rotation.y + Math.PI / 2;
  // the market
  { const b = N.sz(N.crate); W.crateTop = b.max.y; }
  W.foxHand = () => boneW(W.V.crazy_redd, 'Wrist_R');
  // the ride
  W.rideSeat = W.V.small.height * +(Q.get('rs') || 0.55); W.rideBack = +(Q.get('rb') || 0.55);
  W.rideP = (t) => { const u = clamp((t - (T.s15 - 0.4)) / (T.e16 + 0.3 - (T.s15 - 0.4))); return v3(1800 - 2, 0, lerp(70, -105, u)); };
  // the classroom
  { const b = N.sz(N.tDesk); console.warn('tdesk', N.fmt(b)); W.deskTopP = v3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2); }
  W.deskTop = () => W.deskTopP.clone();
  W.eagleHand = () => W.deskTopP.clone().add(v3(0.2, 1.4, -0.6));
  W.dogP = () => W.dog.position.clone(); W.riseH = 5.2;
  W.tubSeat = (i) => { const b = N.sz(i ? N.tubB : N.tubA); return b.getCenter(v3()).setY(b.min.y); };
  W.cornerC = W.tubSeat(0).lerp(W.tubSeat(1), 0.5);
  W.cornerYaw = Math.atan2(-1, -1);   // facing back into the room (toward -x, -z)
  // ---- time-dependent props ----
  W.placeNb2 = (t) => { const tg = W.V.bianca; const h = boneW(tg, 'Wrist_R'); W.nb2.position.copy(h).addScaledVector(fwd(W.tigerYaw), 0.9).add(v3(0, 0.2, 0)); W.nb2.rotation.set(-0.5, W.tigerYaw, 0); W.nb2.set({ open: 0.12 + 0.05 * Math.sin(t * 4) }); };
  W.propsAt = (t, sh) => {
    // her pear rises a storey (uniform scale about its base), topples after the hit
    const rise = smooth(T.rise[0], T.rise[1], t);
    W.pearBPivot.scale.setScalar(1 + 0.25 * rise + 0.03 * Math.sin(Math.min(1, rise) * Math.PI) * 0);
    const tp = t > T.hit ? easeIn(clamp((t - T.hit - 0.05) / 0.85)) : 0;
    W.pearBPivot.rotation.set(0, 0, 0); W.pearBPivot.rotateOnWorldAxis(v3(W.appleDir.z, 0, -W.appleDir.x).normalize(), 1.35 * tp);
    // the apple at the market / rolling
    if (SETOF[sh] === 'hills') { const a = W.N.apple; a.visible = t > T.s14 - 0.1; if (a.visible) { if (a.parent !== W.N.hills) W.N.hills.add(a); const p = W.appleAt(t); a.position.copy(p); const dist = clamp((t - T.push) / (T.hit - T.push)) * W.shoveP.distanceTo(W.hitP); a.rotation.set(0, 0, 0); a.rotateOnWorldAxis(v3(W.appleDir.z, 0, -W.appleDir.x).normalize(), -dist / 3.75); a.position.y += 0; } }
    else if (W.N.apple.parent !== W.N.market) W.N.market.add(W.N.apple);
    // the reins: lead -> horse (market), fox -> small horse -> lead
    W.reins.visible = false;
    if (SETOF[sh] === 'market') {
      W.reins.visible = true;
      if (t < T.fox + 0.4) W.reins.set(handW(W.lead, 1), boneW(W.V.colton, 'Head').add(v3(0, -0.6, 0.3)), 0.8);
      else if (t < T.change + 0.2) W.reins.set(t < T.s13 ? W.foxHand() : W.foxHand(), boneW(t < T.s13 ? W.V.colton : W.V.small, 'Head').add(v3(0, -0.4, 0.2)), 0.6);
      else W.reins.set(handW(W.lead, 1), boneW(W.V.small, 'Head').add(v3(0, -0.4, 0.2)), 0.5);
    }
    // the school clock: 8:59:55 on "five seconds", ticking
    const s = clamp(Math.floor(55 + (t - T.five)), 50, 59);
    W.N.clock.set(8, 59, s);
  };
  // ---- effects ----
  const tex = K.createVfxTextureAtlas(false);
  W.F = {};
  W.F.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 64), new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, depthWrite: false, toneMapped: false })); W.F.ring.rotation.x = Math.PI / 2; N.hills.add(W.F.ring);
  W.appleR = 3.75;
  W.F.rib = [0, 1, 2].map((i) => { const geo = K.createArcRibbonGeometry({ radiusStart: W.appleR * 1.05 + i * 0.3, radiusEnd: W.appleR * 1.2 + i * 0.3, width: 0.9, arcAngle: Math.PI * 1.1, yStart: 0, yEnd: 0 }); geo.rotateZ(Math.PI / 2); const m = new THREE.Mesh(geo, K.createEnergyRibbonMaterial(tex.noise, { colorMid: '#ffd36a', colorOuter: '#ff5a3a' })); N.hills.add(m); return m; });
  W.F.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.3, 3.2, 96, 12, 0.15), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap })); scene.add(W.F.vortex);
  { const g = new THREE.Group(), mat = K.createEnergyRibbonMaterial(tex.noise, { colorMid: '#fff2b0', colorOuter: '#ffb84a', colorHot: '#fffdf2' }), core = K.createEnergyRibbonMaterial(tex.noise, { colorMid: '#ffe7a0', colorOuter: '#ff9f3a', colorHot: '#ffffff', hdrBoost: 1.1 });
    g.add(new THREE.Mesh(K.createBeamGeometry(8, 1.1, 1.5, 24, 20), core));
    for (let i = 0; i < 2; i++) { const h = new THREE.Mesh(K.createBeamHelixGeometry(8, 1.9, 2.2, 0.45, 96), mat); h.rotation.z = i * Math.PI; g.add(h); }
    g.rotation.x = -Math.PI / 2; const w = new THREE.Group(); w.add(g); W.F.beam = w; W.F.beamMats = [mat, core]; scene.add(w); }
  W.F.leak = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); W.F.leak.rotation.x = -Math.PI / 2; scene.add(W.F.leak);
  W.F.leakL = new THREE.PointLight('#ffe9a8', 0, 30, 1.5); scene.add(W.F.leakL);
  W.smoke = smoke(scene, 220);
  W.shots = shots();
  // the sky everywhere: Ponlai's clear-day ring (fight_sky0..5, six turns of 60 degrees), its sun put where ENV's sun is;
  // the bedroom and classroom windows show crops of the same plates (the island town looks out to sea)
  // per-plate gains: each Ponlai still was auto-exposed on its own, so the two with the sun in frame (4, 5) came out ~2.6x
  // darker than their neighbours, and where plates overlap that step reads as a pale vertical column in the sky. The gains
  // are a least-squares fit of the six overlap bands (linear luminance), the four sun-free plates kept at ~1.
  { const SKY_OFF = +(Q.get('skyoff') || 49), plates = [], SKY_GAIN = Q.get('nogain') ? [1, 1, 1, 1, 1, 1] : [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60 + SKY_OFF, pitch: 10, fov: 54, aspect: 16 / 9, gain: SKY_GAIN[i] });
    W.sky = skyRing(scene, plates, { gain: 1.0, sea: '#2d649e', low: '#6a97cb', top: '#4a86d2', fadeTop: 0.35 });
    if (ctx.sky && ctx.sky.mesh) ctx.sky.mesh.visible = false;
    if (W.N.plate) W.N.plate.visible = false;
    const crop = (t, a, y0) => { const c = t.clone(); const k = a / (16 / 9); c.repeat.set(k, 0.62); c.offset.set((1 - k) / 2, y0); c.needsUpdate = true; return c; };
    if (W.N.winMat) { W.N.winMat.map = crop(plates[2].tex, 1.6 / 1.2, 0.3); W.N.winMat.needsUpdate = true; }
    (W.N.paneMats || []).forEach((m, i) => { m.map = crop(plates[(i + 1) % 6].tex, 1.6 / 1.4, 0.3); m.needsUpdate = true; }); }
  W.pl = installPonlai(ctx, { fog: { density: 0.0010, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3,
    // local tone OFF: its base is a sparse 16-tap ring at 90 / 45 px, so every dark silhouette lifts the sky around it
    // (pale halos and ghost streaks around heads, trees, props: the user's "ghosting", final 391). Exposure, shadow
    // contrast, height fog and the LUT stay.
    localTone: { high: 0, low: 0 },
    lut: { white: [1.0, 1.0, 1.0], shadows: { tint: [-0.004, 0.0, 0.012], sat: 1.04 }, mids: { tint: [0.004, 0.002, -0.002], sat: 1.05 }, highs: { tint: [0.008, 0.004, -0.006], sat: 1.0 },
      contrast: 0.08, bands: [{ hue: 32, width: 26, chroma: 0.08, bright: 0.01 }] } });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // debug (?off=lt,ev,lut,bloom,impact,sky,hdr): switch one finishing stage off to find an artifact
  { const off = (Q.get('off') || '').split(',');
    if (off.includes('ev')) W.pl.set({ strength: 0 });
    if (off.includes('hdr')) W.pl.hdr.enabled = false;
    if (off.includes('lut')) W.pl.lut.enabled = false;
    if (off.includes('impact')) W.impact.enabled = false;
    if (off.includes('sky')) W.sky.visible = false;
    if (off.includes('gtao') && ctx.pro) ctx.pro.gtao.enabled = false;
    if (off.includes('clar')) { ENV.clarity = 0; ENVIN.clarity = 0; }
    if (off.includes('sharp') && ctx.pro) ctx.pro.grade.uniforms.sharpen.value = 0;
    if (off.includes('bloom')) ctx.composer.passes.forEach((p) => { if (p.constructor && p.constructor.name === 'UnrealBloomPass') p.enabled = false; }); }
  W.cm = installColorMono(ctx);
  for (const o of [W.lead.root, W.pearBPivot, W.V.bianca.root, W.V.peaches.root, W.hat, ...W.peaches, W.peachEnd[0]]) W.cm.keep(o);
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  for (let i = 0; i < W.shots.length; i += 10) console.warn('shots ' + W.shots.slice(i, i + 10).map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep761 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 19.2, T);
}
