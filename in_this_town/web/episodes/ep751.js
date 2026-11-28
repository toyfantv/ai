// RelatableDZack remake: "What to do if your neighbour builds a nuclear power plant" (YouTube Short PWtIXobUd9E), ~23.9 s, 9:16,
// re-voiced with the house narrator (Antoni, episodes/ep751_nuclear_neighbour.json). Hank's neighbour raises two cooling towers in
// his garden; most people shave their head (Hank does); that is a mistake; instead a fish goes in the mailbox, Hank walks
// backwards to the dentist whispering "Tuesday", the dentist whispers back and Hank IS the dentist; task one: why is there a horse
// on the neighbour's house.
// Colour vs monochrome (engine/colormono.js): a drained "before" yard that colour bursts back into when the towers erupt; a B&W
// freeze with Hank and a red X in colour on "mistake"; a blue duotone world with only the fish in colour; a warm mono whisper
// with only "tuesday" in colour; colour bursting back out of Hank when he becomes the dentist; the last shot drains to B&W
// around the horse. AAA VFX (engine/vfxkit): the optical shockwave and impact frames (the towers, "mistake", the transformation).
// Timings come from the narration's word times (build/ep751/timeline.json), looked up by word, so a re-voice moves the picture.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { installColorMono } from '../engine/colormono.js';
import { smoke } from '../engine/inventcar.js';
import * as K from '../engine/vfxkit/index.js';
import { S } from '../engine/shadowtown.js';
import { nukeSets, clipper, headMirror } from '../engine/nuke751.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const HANK = 'farm_city_man', DOC = 'farm_dr_greene', NB = 'farm_beanie_guy';
const ENV = { ...DAY, ...P({ top: '#4f8fdc', horizon: '#cfe6f6', haze: '#cfe2ee', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a62' }),
  sunDir: v3(0.5, 0.75, 0.45), sunI: 3.0, sunDisc: 0, hemiI: 1.05, amb: 0.22, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.03,
  clarity: 0.3, bounce: 0.4, fogNear: 300, fogFar: 1700, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (ep711) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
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
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
async function retex(c, rule) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (seen.has(m) || !m.map) continue; seen.add(m);
    jobs.push((async () => {
      const iw = (im) => im && (im.naturalWidth || im.width || 0);
      for (let i = 0; i < 400 && !iw(m.map.image); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; const fn = rule(src); if (!fn) return;
      const cv = document.createElement('canvas'); cv.width = iw(im); cv.height = im.naturalHeight || im.height; if (!cv.width) return; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, w = cv.width;
      for (let i = 0; i < a.length; i += 4) { const p = i / 4, r = fn(a[i], a[i + 1], a[i + 2], p % w, Math.floor(p / w)); if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })()); } });
  await Promise.all(jobs);
}
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const isSkin = (r, g, b) => r > 120 && r > g * 1.08 && g > b * 1.02 && r - b > 30;

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    nuclear: wordT('nuclear'), s2: L(1).start, imm: wordT('immediately'), head: wordT('head'),
    s3: L(2).start, mistake: wordT('mistake'), s4: L(3).start, put: wordT('put'), fish: wordT('fish'), mailbox: wordT('mailbox'),
    s5: L(4).start, walk: wordT('walk'), dentist1: wordT('dentist', 1), whisp: wordT('whispering'), tues: wordT('Tuesday'),
    s7: L(5).start, whispers: wordT('whispers'), now: wordT('now'), dentist3: wordT('dentist', 3),
    s8: L(6).start, neighbour: wordT('neighbour', 2), horse: wordT('horse'), house: wordT('house'), end: ctx.dur,
  };
  T.s6 = T.dentist1 - 0.05;          // inside: the door, he backs in
  T.s6b = T.whisp + 0.05;            // the whisper close
  T.s9 = T.neighbour - 0.45;         // the yard again
  T.s10 = T.horse - 0.05;            // the horse
  T.rise = [T.nuclear, T.nuclear + 0.75];
  T.shave = [T.imm + 0.1, T.head + 0.35];
}

// ---- places (world units; S = 3.4 units a metre) ----
const HP = v3(4, 0, 4);             // Hank in his yard, facing the fence (-z)
const NBP = v3(16, 0, -14.5);       // the neighbour behind the fence
const MB = () => W.N.mailbox.position.clone();
const WALK = [v3(400 - 40, 0, 0), v3(400 - 4, 0, 0)];   // filled in setup (the pavement z)

// ---- poses ----
function poseHank(t) {
  const plain = W.hank, doc = W.hankD;
  const isDoc = t >= T.now;
  const c = isDoc ? doc : plain; (isDoc ? plain : doc).root.visible = false; rs(c); c.root.visible = true;
  W.clip.visible = false; W.fishHeld.visible = false;
  let fc = 'neutral', look = null;
  const bald = t >= T.shave[0] ? smooth(T.shave[0], T.shave[1], t) : 0;
  W.shave(bald);
  if (t < T.s3) {                                            // S1, S2: the yard
    place(c, HP, Math.PI + 0.12); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.7) * 0.03);
    c.torso.rotation.x = -0.03 * smooth(T.rise[0], T.rise[0] + 0.3, t) + Math.sin(t * 2.1) * 0.01;
    if (t < T.s2) { fc = t < T.rise[0] + 0.1 ? 'neutral' : 'shocked'; look = t < T.rise[0] ? H(W.nb) : W.N.towerPos[0].clone().setY(60); }
    else {
      const sh = smooth(T.s2, T.imm, t);
      W.clip.visible = true;
      // the blade runs over his scalp front to back in three lanes; his right hand holds the clipper's end
      const u = clamp((t - T.shave[0]) / (T.shave[1] - T.shave[0])), pass = u * 3, lane = Math.min(2, Math.floor(pass)), along = u >= 1 ? 1 : pass - lane;
      const P = W.scalp(c, lane - 1, u <= 0 ? -0.15 : along);
      if (u <= 0) P.y += 0.5 * (1 - sh);
      const hand = P.clone().add(c.root.localToWorld(xs(-0.6, 0, -0.75)).sub(c.root.position)).add(v3(0, 0.4, 0));
      reach(c, 1, hand, v3(-0.4, -1, -0.3).applyAxisAngle(v3(0, 1, 0), c.root.rotation.y), sh);
      W.placeClip(P, hand);
      if (Q.get('dbg')) console.warn('SHAVE', t.toFixed(2), sh.toFixed(2), JSON.stringify(P.toArray().map((x) => +x.toFixed(2))), JSON.stringify(hand.toArray().map((x) => +x.toFixed(2))), JSON.stringify(W.clip.position.toArray().map((x) => +x.toFixed(2))), W.clip.visible, W.clip.parent && W.clip.parent.type, JSON.stringify(c.arms[1].getWorldPosition(v3()).toArray().map((x) => +x.toFixed(2))));
      fc = u <= 0 ? 'focused' : u < 0.7 ? 'focused' : 'happy';
      c.neck.rotation.x = 0.12 * sh;
    }
  } else if (t < T.s4) {                                     // S3: the limbo, arms crossed in an X
    place(c, W.N.limboC.clone().add(v3(0, 0, 2)), 0); legs(c, 0, 0, 0);
    const k = smooth(T.s3 + 0.05, T.s3 + 0.35, t);
    const hd = H(c), ch = c.root.localToWorld(xs(0, 3.0, 1.3));
    reach(c, 0, ch.clone().add(c.root.localToWorld(xs(-0.9, 0, 0)).sub(c.root.position).setY(0)).add(v3(0, 0.7 * k, 0.9 * k)), v3(0.5, -1, 0.2), k);
    reach(c, 1, ch.clone().add(c.root.localToWorld(xs(0.9, 0, 0)).sub(c.root.position).setY(0)).add(v3(0, 0.7 * k, 1.1 * k)), v3(-0.5, -1, 0.2), k);
    c.torso.rotation.x = -0.04 * k; void hd;
    fc = t < T.mistake - 0.15 ? 'skeptic' : 'angry'; look = v3(c.root.position.x, 5, 30);
  } else if (t < T.s6) {                                     // S4: the fish into the mailbox; S5: walking backwards to the dentist
    if (t < T.s5) {
      const mb = MB(), stand = mb.clone().add(v3(1.25 * S, 0, 0.55 * S));
      place(c, stand, -Math.PI / 2 - 0.5); legs(c, 0, 0, 0); armsDown(c);
      W.fishHeld.visible = t < T.mailbox + 0.25;
      const slot = W.mailSlot();
      const lift = smooth(T.put - 0.35, T.put, t), push = smooth(T.fish + 0.25, T.mailbox + 0.15, t), back = smooth(T.mailbox + 0.25, T.mailbox + 0.6, t);
      const hold = c.root.localToWorld(xs(-1.2, 3.0, 1.6));
      reach(c, 1, lp3(lp3(c.root.localToWorld(xs(-1.3, 1.9, 0.3)), hold, lift), slot.clone().add(v3(0, 0.25, 0)), push * (1 - back)), v3(-0.4, -1, 0), 1);
      fc = t < T.put ? 'neutral' : t < T.mailbox ? 'focused' : 'smug';
      look = t < T.put ? W.fishHeld.getWorldPosition(v3()) : slot;
      if (W.fishHeld.visible) W.fishPin();
    } else {
      const u = W.walkU(t);
      const p = lp3(WALK[0], WALK[1], u);
      place(c, p, -Math.PI / 2 + 0.25);                       // he faces back the way he came, and steps backwards
      const walking = u > 0 && u < 1;
      legs(c, -(p.x - WALK[0].x) * 0.62, walking ? 0.55 : 0, 0.05);
      c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(walking ? Math.sin(-(p.x - WALK[0].x) * 0.62) * 0.5 * (i ? 1 : -1) : 0, 0, (i ? -1 : 1) * 0.1 * (W.sx ?? 1)); });
      c.torso.rotation.x = -0.06;
      fc = 'smug'; look = p.clone().add(v3(-20, 5, 8));
    }
  } else if (t < T.s7) {                                     // S6: inside, backing in; the whisper with a hand at his mouth
    const d0 = W.N.doorP.clone().add(v3(-1.5, 0, 0)), d1 = W.N.doorP.clone().add(v3(3.2 * S, 0, -0.6 * S));
    const u = smooth(T.s6, T.s6b - 0.05, t), p = lp3(d0, d1, u);
    place(c, p, lerp(-Math.PI / 2, Math.PI / 2 - 0.35, smooth(T.s6b - 0.3, T.s6b + 0.1, t)));
    legs(c, -u * 7, u > 0.02 && u < 0.98 ? 0.5 : 0, 0.03); armsDown(c);
    const cup = smooth(T.s6b, T.s6b + 0.25, t);
    if (cup > 0) { const m = c.root.localToWorld(xs(-0.55, 4.95, 0.95)); reach(c, 1, m, v3(-1, -0.3, 0.2), cup); }
    fc = t < T.s6b ? 'smug' : 'nervous'; look = p.clone().add(v3(8, 5.2, 8));
  } else {                                                   // S7: the dentist whispers back; Hank becomes the dentist
    const p = W.N.roomC.clone().add(v3(-0.75 * S, 0, 1.1 * S));
    place(c, p, Math.PI / 2 - 0.2); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.6) * 0.02);
    const lean = smooth(T.whispers - 0.2, T.whispers + 0.2, t) * (1 - smooth(T.now - 0.6, T.now - 0.3, t));
    c.torso.rotation.z = -0.05 * lean; c.neck.rotation.z = -0.15 * lean;
    if (isDoc) {                                             // proud: hands on hips, chest out
      const k = smooth(T.now + 0.1, T.now + 0.4, t);
      reach(c, 0, c.root.localToWorld(xs(1.35, 2.6, 0.2)), v3(1, 0, -0.6), k); reach(c, 1, c.root.localToWorld(xs(-1.35, 2.6, 0.2)), v3(-1, 0, -0.6), k);
      c.torso.rotation.x = -0.08 * k; c.root.position.y = 0.4 * Math.sin(clamp((t - T.now) / 0.35) * Math.PI);
    }
    fc = t < T.whispers ? 'neutral' : t < T.now ? 'surprised' : 'grin';
    look = t < T.now ? H(W.doc) : v3(p.x + 4, 5.5, p.z + 20);
    if (t > T.s8) {                                          // S9: the yard again, in his whites at the fence
      place(c, HP.clone().add(v3(1, 0, -2)), Math.PI + 0.1); legs(c, 0, 0, 0); armsDown(c); c.root.position.y = 0;
      c.torso.rotation.set(0, 0, 0); c.neck.rotation.z = 0;
      fc = 'neutral'; look = H(W.nb);
    }
  }
  if (look) lookAtP(c, look, 0.9);
  face(c, fc, t, 0.2);
}
function poseDoc(t) {
  const c = W.doc; rs(c);
  c.root.visible = t >= T.s6 && t < T.s8;
  if (!c.root.visible) return;
  const p = W.N.roomC.clone().add(v3(0.85 * S, 0, 1.1 * S));
  place(c, p, -Math.PI / 2 + 0.2); legs(c, 0, 0, 0); armsDown(c, Math.sin(t * 1.4 + 1) * 0.02);
  const lean = smooth(T.whispers - 0.25, T.whispers + 0.1, t) * (1 - smooth(T.now - 0.5, T.now - 0.2, t));
  c.torso.rotation.x = 0.22 * lean; c.root.position.x -= 0.6 * lean;
  if (lean > 0) reach(c, 0, c.root.localToWorld(xs(0.55, 4.9, 0.95)), v3(1, -0.3, 0.2), lean);
  face(c, t < T.whispers - 0.25 ? 'neutral' : t < T.now ? 'smug' : 'happy', t, 0.7);
  lookAtP(c, H(t >= T.now ? W.hankD : W.hank), 0.9);
}
function poseNb(t) {
  const c = W.nb; rs(c);
  c.root.visible = t < T.s3 || (t >= T.s9 && t < T.s10 + 0.01) || t >= T.s10;
  place(c, NBP.clone().add(v3(0, 2.3, 0)), -0.2); legs(c, 0, 0, 0); armsDown(c);
  const w = Math.sin(t * 9) * 0.35;
  reach(c, 1, c.root.localToWorld(xs(-1.9 - w, 6.6, 0.9)), v3(-1, 0, -0.2));
  face(c, 'grin', t, 0.4); lookAtP(c, H(t >= T.now ? W.hankD : W.hank), 0.8);
}

// ---- props, puffs ----
function propsAt(t) {
  const N = W.N;
  N.towers.rise(smooth(T.rise[0], T.rise[1], t), t > T.rise[0] && t < T.rise[1] + 0.3 ? 1 : 0);
  // the mailbox door opens for the fish and shuts again; the fish rides inside
  if (N.mailDoor) N.mailDoor.rotation.x = 0;
  if (N.mailDoor) N.mailDoor.rotation.x = W.doorSign * 1.45 * smooth(T.put - 0.3, T.put + 0.05, t) * (1 - smooth(T.mailbox + 0.35, T.mailbox + 0.6, t));
  N.fish.visible = t >= T.mailbox + 0.25 && t < T.s5;
  if (N.fish.visible) { N.fish.position.copy(W.mailSlot()).add(v3(0, -0.35, 0)); N.fish.rotation.set(0, Math.PI, 0); }
  // the clinic door swings open as he backs through it
  N.door.rotation.y = -1.3 * smooth(T.s6 - 0.1, T.s6 + 0.3, t) * (1 - smooth(T.s6b, T.s6b + 0.5, t));
  // the horse on the neighbour's roof (it is there from S9), the fish flapping
  N.horse.visible = t >= T.s9 - 0.01; N.horse.pose(t, W.horseClip);
  W.fishHeld.pose(t * 1.6, W.fishClip); N.fish.pose(t * 1.6, W.fishClip);
  // the red X slams in on "mistake"
  const xs0 = smooth(T.mistake - 0.06, T.mistake + 0.08, t);
  N.redX.visible = xs0 > 0; N.redX.scale.setScalar(lerp(2.2, 1, easeOut(xs0)) * (1 + 0.04 * Math.sin((t - T.mistake) * 30) * Math.exp(-(t - T.mistake) * 6)));
  // the whispered words: a DOM label over the picture (after the colour pass, so it keeps its colour in any mono shot)
  const el = W.tuesEl, a = smooth(T.tues - 0.1, T.tues + 0.2, t) * (1 - smooth(T.s7 - 0.25, T.s7, t)), b = smooth(T.whispers + 0.1, T.whispers + 0.35, t) * (1 - smooth(T.now - 0.3, T.now, t));
  let p = null, k = 0, sc = 1, dx = 0;
  if (a > 0.01) { const u = t - T.tues; p = H(W.hank).add(v3(0, 0.2 + u * 0.55, 0)); k = a; sc = 1 + 0.12 * u; dx = 230 + u * 60; }
  else if (b > 0.01) { const u = t - T.whispers; p = H(W.doc).lerp(H(W.hank), 0.45).add(v3(-u * 0.5, 1.0 + u * 0.35, 0)); k = b; sc = 0.8 + 0.08 * u; }
  if (p) { p.project(ctx.camera); el.style.left = ((p.x * 0.5 + 0.5) * 1080 + dx).toFixed(1) + 'px'; el.style.top = ((0.5 - p.y * 0.5) * 1920).toFixed(1) + 'px'; el.style.opacity = k.toFixed(3); el.style.transform = `translate(-50%, -50%) rotate(-6deg) scale(${sc.toFixed(3)})`; }
  else el.style.opacity = '0';
}
function puffs(t) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 6), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  const yardOn = t < T.s3 || t >= T.s9;
  if (yardOn) {
    // steam from the stacks: big slow white billows
    [0, 1].forEach((i) => emit(T.rise[1] - 0.2, 99, 3.2, (t0, k) => { const s = W.N.stackTop(i); return { t0, pos: s.clone().add(v3((R(k) - 0.5) * 12, 2, (R(k + 1) - 0.5) * 12)), vel: v3(3 + R(k + 2) * 2, 6, (R(k + 3) - 0.5) * 3), rise: 7, size: 26 + R(k + 4) * 14, grow: 1.5, dur: 6, color: '#f4f4f2', alpha: 0.85 }; }));
    // the eruption: dust ringing out of the ground at the towers' feet
    W.N.towerPos.forEach((tp, i) => { for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; list.push({ t0: T.rise[0] + 0.05 + i * 0.12, pos: tp.clone().add(v3(Math.cos(a) * 30, 3, Math.sin(a) * 30)), vel: v3(Math.cos(a) * 30, 6, Math.sin(a) * 30), size: 22, grow: 1.6, dur: 2.4, color: '#cdbb9b', alpha: 0.7 }); } });
  }
  // the clinic street: steam from the distant towers
  if (t >= T.s5 && t < T.s6) W.N.towers2.forEach((tw, i) => emit(0, 99, 3, (t0, k) => { const s = tw.position.clone().setY(tw.userData.h); return { t0, pos: s.add(v3((R(k + i) - 0.5) * 12, 2, 0)), vel: v3(3, 6, 0), rise: 7, size: 26 + R(k + 4) * 14, grow: 1.5, dur: 6, color: '#f4f4f2', alpha: 0.85 }; }));
  // the hair: tufts flying off the clipper while it runs
  if (t > T.shave[0] && t < T.shave[1] + 1.2) emit(T.shave[0], T.shave[1], 40, (t0, k) => { const cp = W.scalpAt(t0); return { t0, pos: cp, vel: v3((R(k) - 0.5) * 4, 2 + R(k + 1) * 2, (R(k + 2) - 0.5) * 4), rise: -6.5, size: 0.7 + R(k + 3) * 0.5, grow: 0.3, dur: 1.1, color: '#4a2f1d', alpha: 1, spin: (R(k + 5) - 0.5) * 9, rot: R(k) * 6 }; });
  // the transformation: a white sparkle cloud around him
  if (t > T.now - 0.05 && t < T.now + 1.4) for (let j = 0; j < 22; j++) { const a = j * 2.4, h = 0.6 + (j % 6); list.push({ t0: T.now, pos: W.hankD.root.position.clone().add(v3(Math.cos(a) * 1.2, h, Math.sin(a) * 1.2)), vel: v3(Math.cos(a) * 5, 1.5 + R(j) * 2, Math.sin(a) * 5), size: 0.9 + R(j + 3) * 0.8, grow: 0.6, dur: 0.9 + R(j) * 0.4, color: j % 3 ? '#ffffff' : '#bfefff', alpha: 0.95 }); }
  W.smoke.set(t, list);
}

// ---- the colour vs monochrome beats ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (sh === 'yard0') {                                       // a drained "before", colour bursts back out of the towers
    if (t < T.rise[0]) return cm.set({ mono: 0.8, contrast: 1.05, keepAmt: 0 });
    const r = easeOut(clamp((t - T.rise[0] - 0.02) / 0.55)) * 1.6;
    if (r < 1.6) return cm.set({ mono: 0.8, contrast: 1.05, keepAmt: 0, burst: { at: W.N.towerPos[0].clone().lerp(W.N.towerPos[1], 0.4).setY(20), r, soft: 0.1, ring: 0.7, ringColour: '#fff2c4' } });
    return cm.set({ mono: 0 });
  }
  if (sh === 'mistake') {                                     // B&W freeze: Hank and the red X in colour
    const k = smooth(T.mistake - 0.05, T.mistake, t);
    return cm.set({ mono: 0.35 + 0.65 * k, contrast: 1.35, only: [W.hank.root, W.N.redX], keepSat: 1.25 });
  }
  if (sh === 'mailbox') {                                     // a blue duotone world with only the fish in colour
    const k = smooth(T.put - 0.1, T.put + 0.05, t) * (1 - smooth(T.mailbox + 0.55, T.mailbox + 0.75, t));
    return cm.set({ mono: k, tint: '#6f9fe0', tintAmt: 0.55, contrast: 1.2, only: [W.fishHeld, W.N.fish], keepSat: 1.35 });
  }
  if (sh === 'whisper') return cm.set({ mono: smooth(T.s6b, T.s6b + 0.12, t), tint: '#d9a970', tintAmt: 0.45, contrast: 1.15, only: [W.tues], keepSat: 1.2 });
  if (sh === 'twoshot') {                                     // mono until the dentist is him: colour bursts out of his chest
    if (t < T.now) return cm.set({ mono: 1, contrast: 1.15, only: [W.tues], keepSat: 1.2 });
    const r = easeOut(clamp((t - T.now) / 0.5)) * 1.5;
    if (r < 1.5) return cm.set({ mono: 1, contrast: 1.15, keepAmt: 0, burst: { at: H(W.hankD).add(v3(0, -1.6, 0)), r, soft: 0.07, ring: 0.9, ringColour: '#dff6ff' } });
    return cm.set({ mono: 0 });
  }
  if (sh === 'horse') {                                       // the world drains around the horse
    const k = smooth(T.house - 0.05, T.house + 0.35, t);
    return cm.set({ mono: k, contrast: 1.25, only: [W.N.horse], keepSat: 1.3 });
  }
  return cm.set({ mono: 0 });
}

// ---- shots (each keeps the action in the 9:16 frame, wide enough for the body) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0(), f, t1: () => 0 });
  // S1: behind Hank's shoulder, the fence, the neighbour, his house; the towers burst up behind it (a slow rise of the camera)
  add('yard0', () => 0, (u, t) => { const up = smooth(T.rise[0], T.rise[1] + 0.4, t); return { pos: v3(HP.x - 0.5, 8.5 + 1.5 * up, HP.z + 15 + 4 * up), look: v3(HP.x + 7, 6 + 13 * up, -30), fov: 62 + 6 * up }; });
  // S2: the shave, a medium profile on his head and shoulders, drifting round
  add('shave', () => T.s2, (u) => { const a = 0.35 - u * 0.55, hd = v3(HP.x, 4.6, HP.z); return { pos: hd.clone().add(v3(-Math.cos(a) * 11, 1.4, Math.sin(a) * 11)), look: hd.clone().add(v3(0, -0.5, 0)), fov: 46 }; });
  // S3: the limbo, front, waist up with room
  add('mistake', () => T.s3, (u) => { const c = W.N.limboC; return { pos: v3(c.x + 0.3, 4.6, 14.5 - u * 1.0), look: v3(c.x, 3.6, 2), fov: 48 }; });
  // S4: the porch: the mailbox and Hank, three-quarter
  add('mailbox', () => T.s4, (u) => { const m = MB(); return { pos: m.clone().add(v3(11 - u * 1, 6.0, 14)), look: m.clone().add(v3(2.4, 3.4, 0)), fov: 50 }; });
  // S5: across the street: Hank backs along the pavement to the DENTIST, a slow track
  add('street', () => T.s5, (u, t) => { const x = lerp(WALK[0].x, WALK[1].x, W.walkU(t)) - 0.5; return { pos: v3(x - 2, 6.2, WALK[0].z + 24), look: v3(x + 2, 6.0, WALK[0].z - 6), fov: 54 }; });
  // S6: inside: the door, he backs in
  add('door', () => T.s6, (u) => ({ pos: W.N.roomC.clone().add(v3(2.2 * S, 6.2, 2.9 * S)), look: W.N.doorP.clone().add(v3(2.2 * S, 3.6, -0.3 * S)), fov: 56 - u * 2 }));
  // S7: the whisper, a medium on Hank (head to waist)
  add('whisper', () => T.s6b, (u) => { const h = H(W.hank); return { pos: h.clone().add(v3(9.5 - u * 0.7, -0.5, 3.4)), look: h.clone().add(v3(0, -1.4, 0.2)), fov: 46 }; });
  // S8: the two-shot, full bodies, a slow push in
  add('twoshot', () => T.s7, (u) => { const c = W.N.roomC.clone().add(v3(-1.1 * S, 0, 1.1 * S)); return { pos: c.clone().add(v3(1.1 * S + 0.3, 5.8, 20.5 - u * 2.5)), look: c.clone().add(v3(1.1 * S + 0.2, 3.9, 0)), fov: 50 }; });
  // S9: the task sheet from above, a slow turn
  add('sheet', () => T.s8, (u) => { const p = W.N.sheet.position; return { pos: p.clone().add(v3(0.2 + u * 0.4, 13.5 - u * 1.5, 1.6)), look: p.clone().add(v3(0, 0, -0.2)), fov: 44, roll: -0.12 + u * 0.08 }; });
  // S10: the yard: Hank (whites) at the fence, the neighbour waves; the towers behind
  add('yard1', () => T.s9, (u) => ({ pos: v3(HP.x - 1, 7.0, HP.z + 15 - u), look: v3(NBP.x - 6, 7.5, NBP.z), fov: 62 }));
  // S11: low on the neighbour's house: the horse on the ridge, steam rolling over it
  add('horse', () => T.s10, (u) => { const h = W.N.horse.position; return { pos: h.clone().add(v3(-26 + u * 2, -5, 46)), look: h.clone().add(v3(0, -2.5, 0)), fov: 37 - u * 3 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  applyEnv(ctx, ENV);
  poseHank(t); poseDoc(t); poseNb(t);        // poses first: the shots frame them (pure in t)
  W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  propsAt(t);
  puffs(t);
  // only the shot's own set is shown (no stray shadows or silhouettes from the others)
  { const N = W.N, n = sh.name, on = { yard: ['yard0', 'shave', 'yard1', 'horse'], front: ['mailbox'], clinicSet: ['street'], room: ['door', 'whisper', 'twoshot'], limbo: ['mistake'], desk: ['sheet'] };
    for (const [g, list] of Object.entries(on)) N[g].visible = list.includes(n); }
  // the indoor sets light themselves (a warm practical); the sun stays for the outdoor ones
  const inside = ['door', 'whisper', 'twoshot', 'sheet'].includes(sh.name);
  W.N.roomLight.intensity = inside ? 60 : 0;
  colourAt(t, sh.name);
  // optical post: the towers' shockwave, the impact frames ("mistake", the transformation)
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  if (sh.name === 'yard0') { K.setImpactTargetWorldPos(im, W.N.towerPos[0].clone().setY(10), ctx.camera); const sw = K.remap(t, T.rise[0] + 0.05, T.rise[0] + 0.85); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0; }
  if (sh.name === 'mistake') { K.setImpactTargetWorldPos(im, W.N.redX.position, ctx.camera); u.uImpactMode.value = 1; u.uImpactFrame.value = t >= T.mistake && t < T.mistake + 2 / 60 ? 1 : 0; }
  if (sh.name === 'twoshot') { K.setImpactTargetWorldPos(im, H(W.hankD), ctx.camera); u.uImpactMode.value = 3; u.uImpactFrame.value = t >= T.now && t < T.now + 2 / 60 ? 1 : 0;
    const sw = K.remap(t, T.now, T.now + 0.6); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.04 * (1 - sw) : 0; }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.rise[0], 0.9, 1.4), sk(T.mistake, 0.25, 0.6));
  const flash = t > T.now && t < T.now + 0.18 ? 0.45 * (1 - (t - T.now) / 0.18) : 0;
  frame(ctx, t, sh, { steady: !['street', 'whisper'].includes(sh.name), shake, flash, flashColor: '#ffffff', shadowSpan: sh.name === 'yard0' || sh.name === 'yard1' || sh.name === 'horse' ? 160 : 50, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep751', { look: 'pro', avatars: [HANK, DOC, NB] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.2; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'angry', 'nervous', 'grin', 'blink']);
  const N = await nukeSets(scene); W.N = N;
  // the pavement line in front of the clinic, the door
  { const cb = new THREE.Box3().setFromObject(N.clinic); console.warn('clinic', JSON.stringify(cb.min.toArray().map((x) => +x.toFixed(1))), JSON.stringify(cb.max.toArray().map((x) => +x.toFixed(1))));
    const z = cb.max.z + 1.5 * S; WALK[0].set(cb.min.x - 22, 0, z); WALK[1].set((cb.min.x + cb.max.x) / 2 + 1.0 * S, 0, z);
    N.sign.position.set((cb.min.x + cb.max.x) / 2, cb.max.y - 0.45 * S, cb.max.z + 0.06); }
  { const hb = new THREE.Box3().setFromObject(N.nHouse); console.warn('nhouse', JSON.stringify(hb.min.toArray().map((x) => +x.toFixed(1))), JSON.stringify(hb.max.toArray().map((x) => +x.toFixed(1))));
    N.horse.position.copy(N.nHouse.position).setY(9.9 * S - 0.12 * S); N.horse.rotation.y = N.nHouse.rotation.y + Math.PI / 2; }
  // the cast
  U.skinGlow = 0.12;
  const mk = (av) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } }); jointify(c); c.m = measure(c); return c; };
  W.hank = mk(HANK); W.hankD = mk(HANK); W.doc = mk(DOC); W.nb = mk(NB);
  U.skinGlow = 0.1;
  { rs(W.hank); W.hank.root.position.set(0, 0, 0); W.hank.root.rotation.y = 0; W.hank.root.updateMatrixWorld(true); W.sx = Math.sign(W.hank.arms[0].getWorldPosition(v3()).x) || 1; }
  // the dentist Hank: his clothes go white (a white tunic and trousers), skin and face kept
  await retex(W.hankD, (src) => (/acc_.*hair/i.test(src) || /Head/.test(src) ? null : (r, g, b) => (isSkin(r, g, b) ? null : (() => { const v = clamp(0.78 + lum(r, g, b) * 0.4, 0.78, 1.0); return [244 * v, 246 * v, 248 * v]; })())));
  // hair: the meshes whose texture is a hair accessory; the shave clips them away front to back (a plane in head space)
  const hairOf = (c) => { const out = []; c.head.traverse((o) => { if (o.isMesh && /hair/i.test(String(o.material.name) + String(o.material.map?.image?.src || ''))) out.push(o); }); return out; };
  W.hair = hairOf(W.hank); hairOf(W.hankD).forEach((o) => { o.visible = false; });
  console.warn('hair meshes', W.hair.length);
  const plane = new THREE.Plane(v3(0, 0, -1), 0);
  W.hair.forEach((o) => { o.material.clippingPlanes = [plane]; o.material.clipShadows = true; });
  const hb = new THREE.Box3(); W.hair.forEach((o) => hb.expandByObject(o));
  W.shave = (k) => {
    const c = W.hank; c.root.updateMatrixWorld(true);
    const hd = H(c), fwd = v3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y));
    // the cut line runs from the forehead (k 0) to past the back of the head (k 1); hair behind it stays
    const p = hd.clone().addScaledVector(fwd, lerp(1.6, -1.8, k));
    plane.setFromNormalAndCoplanarPoint(fwd.clone().negate(), p);
    W.hair.forEach((o) => { o.visible = k < 0.999; });
  };
  // the head mirrors (the dentist's, and Hank's once he is the dentist)
  for (const c of [W.doc, W.hankD]) { const hm = headMirror(0.72); c.head.add(hm); c.head.updateMatrixWorld(true); const bb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !hm.getObjectById(o.id)) bb.expandByObject(o); }); const ctr = c.head.worldToLocal(bb.getCenter(v3())); hm.position.set(ctr.x, ctr.y + (bb.max.y - bb.min.y) * 0.22 / QS, ctr.z); hm.scale.setScalar(((bb.max.x - bb.min.x) / QS) / 1.35); }
  // the clipper in his right hand (arms[1]), the fish in the same hand later
  W.clip = clipper(); W.clip.scale.setScalar(1.25); scene.add(W.clip);
  { const c = W.hank; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); const b = new THREE.Box3(); W.hair.forEach((o) => b.expandByObject(o)); W.hairBox = b; console.warn('hairbox', JSON.stringify(b.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(b.max.toArray().map((x) => +x.toFixed(2)))); }
  // a point on his scalp: lane -1..1 across, along 0 (forehead) .. 1 (back of the head), in his own frame
  W.scalp = (c, lane, along) => { const b = W.hairBox, zc = lerp(b.max.z - 0.25, b.min.z + 0.3, along), xc = (b.min.x + b.max.x) / 2 + lane * (b.max.x - b.min.x) * 0.22;
    const y = b.max.y - 0.32 - 0.5 * Math.pow((zc - (b.min.z + b.max.z) / 2) / ((b.max.z - b.min.z) / 2), 2) - 0.25 * lane * lane; c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(xc, y, zc)); };
  const q0 = new THREE.Quaternion();
  W.placeClip = (P, hand) => { const d = P.clone().sub(hand).normalize(); W.clip.quaternion.copy(q0.setFromUnitVectors(v3(0, 1, 0), d)); W.clip.position.copy(P).addScaledVector(d, -0.66 * 1.25); W.clipTipP = P.clone(); };
  W.clipTip = () => (W.clipTipP ? W.clipTipP.clone() : v3());
  // where the blade is at time t0 (pure: the same lanes as the pose)
  W.scalpAt = (t0) => { const u = clamp((t0 - T.shave[0]) / (T.shave[1] - T.shave[0])), pass = u * 3, lane = Math.min(2, Math.floor(pass)), along = u >= 1 ? 1 : pass - lane; return W.scalp(W.hank, lane - 1, along); };
  W.fishHeld = N.rigged('flame-angelfish-ce502b', 1.15, scene);   // held: placed at his right hand each frame (W.fishPin)
  console.warn('fish clips', W.fishHeld.clips.join(','), 'horse clips', N.horse.clips.join(','));
  W.fishPin = () => { const c = W.hank; c.root.updateMatrixWorld(true); const h = c.elbow[1].localToWorld(v3(0, -c.J.fa * 1.02, 0)); W.fishHeld.position.copy(h).add(v3(0, -0.55, 0)); W.fishHeld.rotation.set(0, c.root.rotation.y + Math.PI / 2, 0.25); };
  W.walkU = (t) => clamp((t - T.walk) / (T.s6 - 0.12 - T.walk));
  W.doorSign = +(Q.get('ds') || 1);
  W.horseClip = N.horse.clips.find((n) => /idle|stand|graze/i.test(n)) || N.horse.clips[0]; W.fishClip = N.fish.clips.find((n) => /swim|idle|flap/i.test(n)) || N.fish.clips[0];
  W.mailSlot = () => { N.mailbox.updateMatrixWorld(true); return N.mailbox.localToWorld(v3(0.0, 1.0, 0.12)); };
  // the whispered words
  W.tues = new THREE.Group(); scene.add(W.tues);   // (the word itself is a DOM label: W.tuesEl)
  W.tuesEl = document.createElement('div'); W.tuesEl.textContent = 'tuesday';
  Object.assign(W.tuesEl.style, { position: 'absolute', left: '0px', top: '0px', font: 'italic 900 92px ITTInter', color: '#ffe23a', webkitTextStroke: '12px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', opacity: '0', pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 5 });
  ctx.cap.parentNode.appendChild(W.tuesEl);
  W.smoke = smoke(scene, 260);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0012, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.hank.root, N.redX, W.fishHeld, N.fish, W.tues, N.horse]) W.cm.keep(o);
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep751 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 22.9, T);
}
