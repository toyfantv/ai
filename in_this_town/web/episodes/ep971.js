// ep971 "Never Try to Outsmart a Genie": a remake of YouTube LF3lAx2ehx4 (Scribble animation), line for line on its ORIGINAL audio.
// 60.67 s, 9:16. The original is one locked two-shot on grey; here: a dressed living room at golden hour (engine/genie971.js:
// fireplace, sofa, festoon lights), the guy in the red hoodie with the brass lamp, the lavender genie with the grey beard and the
// smoke tail, cut as a dialogue scene. The snaps (wish 1, infinite wishes, the billion) are the VFX beats; a glowing glyph counts
// the wishes (1, 3, infinity). Warm amber key, cool dim fill; vivid and clear; --samples 1. Every state is a pure function of t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadPF } from '../engine/shadowtown.js';
import * as K from '../engine/vfxkit/index.js';
import { room971, brassLamp, genieBody, smokeTail, wishGlyph, PF971 } from '../engine/genie971.js';

let ctx;
const W = {};
const Q = new URLSearchParams(location.search), qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const GUY = 'farm_daniel', GEN = 'farm_grandpa', QG = 0.95, QE = 0.95;
const PG = v3(-2.12, 0, 1.3), PE = v3(2.2, 0.62, 1.0), YG = 0.5, YE = -0.5;
// the warm recipe: a ~3200 K amber key (shadowed, front-left), a dim cooler fill, cream whites; luma ~118
const ENV = { ...DAY, ...P({ top: '#4a6aa0', horizon: '#ffc890', haze: '#3a2418', sunColor: '#ffdab0', hemiSky: '#c8cfe8', hemiGround: '#6a4630' }),
  sunDir: v3(-0.5, 0.72, 0.85), sunI: qn('sun', 2.2), sunDisc: 0, hemiI: qn('hem', 0.75), amb: 0.07, envI: 0.35, exposure: qn('ex', 1.2), bloom: 0, vig: 0,
  saturation: qn('sat', 1.1), contrast: qn('con', 1.0), clarity: 0.3, bounce: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the timeline (seconds in the original) ----
const T = { snap1: 5.85, glance: 6.45, girl: 7.17, beat: 9.95, immo: 12.03, real: 14.07, one: 16.03, three: 17.97, infl: 20.37, oneB: 23.5, rant: 26.27, human: 28.27, econ: 30.6, gulp: 33.75, has3: 35.83,
  yeah: 38.6, inf: 40.6, snap2: 42.97, bil: 43.63, snap3: 46.5, wait: 47.15, money: 49.1, fin: 50.33, get: 53.17, but: 55.07, inf2: 57.3, stare: 59.0, end: 60.666 };
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const seg = (t, a, b, e = 0.18) => smooth(a, a + e, t) * (1 - smooth(b - e, b, t));
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, sd, TT, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = TT.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
const handTip = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.62 * c.q, 0)); };
const tl = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.torso.localToWorld(v3(x, y, z)); };
const dirOf = (c, x, y, z) => v3(x, y, z).applyQuaternion(c.torso.getWorldQuaternion(new THREE.Quaternion()));
function lookAtP(c, p, k = 1, lim = 1.1) { c.root.updateMatrixWorld(true); const n = Hd(c), d = p.clone().sub(n).applyQuaternion(c.torso.getWorldQuaternion(new THREE.Quaternion()).invert()); c.neck.rotation.y = clamp(Math.atan2(d.x, d.z), -lim, lim) * k; c.neck.rotation.y = clamp(c.neck.rotation.y, -0.38, 0.38); c.neck.rotation.x = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.5, 0.5) * k * 0.8; }
// the word being said by `who` at t -> the talk mouth
function mouth(who, t) { for (const w of ctx.TL.words) if (w.who === who && t >= w.s && t < Math.min(w.e, w.s + (/\d/.test(w.w) ? 1.1 : 0.2 + 0.07 * w.w.length))) return visemeAt(/\d/.test(w.w) ? (w.w[0] === '$' ? 'one billion' : 'twenty twenty five') : w.w, w.s, Math.min(w.e, w.s + (/\d/.test(w.w) ? 1.1 : 0.2 + 0.07 * w.w.length)), t) || null; return null; }
const talking = (who, t) => ctx.TL.lines.some((l) => l.role === who && t >= l.start - 0.1 && t < l.end);
// a step table: the last entry whose time has passed
const at = (tab, t) => { let r = tab[0][1]; for (const [a, v] of tab) if (t >= a) r = v; return r; };

// ---- faces (the reference's: the guy earnest -> smug -> appalled -> smug -> hopeful -> dawning; the genie flat throughout)
const FG = () => [[0, 'neutral'], [T.snap1, 'surprised'], [T.girl, 'happy'], [8.4, 'smirk'], [T.immo + 1.0, 'neutral'], [T.real, 'shocked'], [15.2, 'skeptic'], [T.one, 'bored'], [T.three, 'nervous'], [T.infl, 'sad'], [T.oneB, 'nervous'], [T.oneB + 0.9, 'bored'], [T.rant, 'skeptic'], [T.human, 'angry'], [T.gulp, 'smirk'], [T.has3 + 0.9, 'smug'], [T.inf, 'smug'], [T.snap2, 'happy'], [T.snap3, 'grin'], [T.wait + 0.9, 'happy'], [T.money, 'happy'], [T.fin, 'neutral'], [T.get, 'happy'], [T.get + 1.0, 'neutral'], [T.but, 'nervous'], [T.inf2, 'scared'], [T.stare, 'shocked']];
const FE = () => [[0, 'bored'], [T.girl, 'bored'], [T.immo, 'smug'], [T.real, 'bored'], [T.infl, 'angry'], [T.oneB, 'bored'], [T.rant, 'bored'], [27.4, 'neutral'], [T.human, 'nervous'], [T.econ, 'scared'], [T.gulp, 'shocked'], [T.has3, 'nervous'], [T.yeah, 'bored'], [T.snap2 - 0.5, 'bored'], [T.wait, 'bored'], [T.fin, 'neutral'], [T.get, 'smirk'], [T.but, 'smirk'], [T.inf2, 'smug'], [T.stare, 'smug']];

function poseGuy(t) {
  const c = W.guy; rs(c); c.root.position.copy(PG); c.root.rotation.y = YG;
  const br = Math.sin(t * 1.9) * 0.015; c.torso.rotation.x = 0.02 + br;
  for (const s of [0, 1]) { c.arms[s].rotation.set(0.03 * Math.sin(t * 1.3), 0, c.sx[s] * 0.07); c.elbow[s].rotation.x = -0.16; }
  const talk = talking('guy', t);
  // where he looks: the genie, the room (after a snap: where's the girlfriend / the money?), the lamp, the camera (the ending)
  let lk = Hd(W.gen);
  const gl = seg(t, T.glance, T.girl + 0.1) + seg(t, T.wait + 0.3, T.money - 0.1, 0.15);
  if (gl > 0.01) { const a = t < 10 ? Math.sin((t - T.glance) * 5.5) : Math.sin((t - T.wait - 0.3) * 3.3); lk = lp3(lk, Hd(c).add(v3(a * 6, 0.4, 5)), gl); }
  if (t > T.beat + 0.4 && t < T.immo - 0.5) lk = lp3(lk, Hd(c).add(v3(5.5, 0, 6)), seg(t, T.beat + 0.5, T.immo - 0.6));
  if (t > T.real && t < T.one) lk = lp3(lk, Hd(c).add(v3(2.2, -0.2, 8)), seg(t, T.real, T.one, 0.12));
  if (t > T.gulp - 8 && t < 0) lk = lk;
  if (t > T.inf2 - 1.6) lk = lp3(lk, W.lampP || lk, seg(t, T.but + 0.35, T.inf2 - 0.1));
  if (t > T.stare) lk = lp3(lk, Hd(c).add(v3(3, -0.1, 9)), smooth(T.stare + 0.75, T.stare + 0.85, t));
  lookAtP(c, lk, 1, 1.0);
  if (talk) { c.neck.rotation.x += 0.05 * Math.sin(t * 8.3); c.neck.rotation.z += 0.05 * Math.sin(t * 4.1); c.torso.rotation.y += 0.04 * Math.sin(t * 3.1); }
  // the nod on "yeah", the smug lean of the rant
  c.neck.rotation.x += 0.16 * Math.sin((t - T.yeah) * 9) * seg(t, T.yeah, T.yeah + 1.0);
  c.torso.rotation.x += 0.1 * seg(t, T.human, T.gulp + 1.6, 0.4) - 0.1 * seg(t, T.real, T.one, 0.12);
  // the lamp: on the left palm at the belly
  c.root.updateMatrixWorld(true);
  const lift = 0.06 * seg(t, T.inf2 - 1.5, T.stare + 5, 0.4);
  reach(c, 0, tl(c, -0.5, 0.42 + lift, 1.32), dirOf(c, -1, -0.5, -0.5));
  // the free hand: pointing on the rant, open palm at "where's my money", the "but" palm, hand to the chest on "I wish"
  const fr = (k, p, pole) => { if (k > 0.01) reach(c, 1, p, pole || dirOf(c, 1, -0.6, -0.4), k); };
  fr(seg(t, 2.2, 4.2, 0.25), tl(c, 0.45, 0.95 + 0.05 * Math.sin(t * 7), 0.98));
  fr(seg(t, T.three + 0.2, 20.1, 0.25), tl(c, 1.75, 1.35 + 0.1 * Math.sin(t * 6), 1.15));
  const jab = Math.max(0, Math.sin((t - T.rant) * 7.2));
  fr(seg(t, T.rant + 0.6, T.gulp, 0.25), tl(c, 1.15, 1.42 + 0.12 * jab, 1.3 + 0.3 * jab));
  fr(seg(t, T.inf + 0.7, T.snap2 - 0.3, 0.25), tl(c, 0.5, 1.2 + 0.07 * Math.sin(t * 7), 1.2));
  fr(seg(t, T.money - 0.1, T.fin, 0.2), tl(c, 1.2, 1.05, 1.15));
  fr(seg(t, T.but, T.but + 0.9, 0.12), tl(c, 1.2, 1.5, 1.25)); fr(seg(t, T.inf2, T.stare + 0.3, 0.2), tl(c, 1.2, 1.15 + 0.06 * Math.sin(t * 9), 1.15));
  if (t > T.stare) c.torso.rotation.x -= 0.06 * smooth(T.stare, T.stare + 0.4, t);
  c.root.updateMatrixWorld(true);
  // the lamp rides the palm
  const H = handTip(c, 0), el = c.elbow[0].getWorldPosition(v3()), ax = H.clone().sub(el).normalize(); W.lampP = H.clone().addScaledVector(ax, -0.42).add(v3(0, W.palm, 0));
  W.lamp.position.copy(W.lampP); W.lamp.rotation.set(0, YG - 0.8, 0);
  const tab = FG(), f = at(tab, t); c.setFace(f, { blink: blinkAt(t, 0.3) || (t > 10.55 && t < 10.75), viseme: mouth('guy', t) });
}

// the genie's arms: crossed unless seen otherwise; the snap arm
const DOWN = [[4.3, 10.6], [T.rant + 0.9, T.has3 - 0.2], [T.snap2 - 0.1, T.wait + 2.4]];
const SNAPS = [[T.snap1, 4.85], [T.snap2, 42.4], [T.snap3, 46.0]];
function poseGen(t) {
  const c = W.gen; rs(c); const bob = 0.16 * Math.sin(t * 1.7), gulp = seg(t, T.econ, T.has3, 0.3);
  c.root.position.copy(PE).add(v3(0.12 * Math.sin(t * 0.9) + 0.25 * gulp, bob, -0.1 * gulp)); c.root.rotation.y = YE; c.root.rotation.z = 0.025 * Math.sin(t * 1.3);
  c.torso.rotation.x = 0.02 * Math.sin(t * 1.7 + 1) - 0.1 * gulp;
  lookAtP(c, Hd(W.guy), 1, 1.0);
  if (t > T.gulp && t < T.has3) c.neck.rotation.y += 0.55 * seg(t, T.gulp + 0.2, T.has3 - 0.2) * (Math.sin((t - T.gulp) * 4) > 0 ? 1 : 0.4);
  if (t > 5.0 && t < 0) c.neck.rotation.y = 0;
  if (t > T.stare) c.neck.rotation.y = lerp(c.neck.rotation.y, -YE * 0.9, smooth(T.stare + 0.2, T.stare + 0.5, t));   // he turns to us
  if (talking('genie', t)) { c.neck.rotation.x += 0.05 * Math.sin(t * 7.7); c.neck.rotation.z += 0.04 * Math.sin(t * 3.7); }
  for (const s of [0, 1]) { c.arms[s].rotation.set(0.05 * Math.sin(t * 1.5 + s), 0, c.sx[s] * 0.13); c.elbow[s].rotation.x = -0.2; }
  let dn = 0; for (const [a, b] of DOWN) dn = Math.max(dn, seg(t, a, b, 0.3));
  const cr = 1 - dn;
  c.root.updateMatrixWorld(true);
  if (cr > 0.01) { reach(c, 0, tl(c, -0.56, 0.86, 1.05), dirOf(c, -1, -0.8, 0.1), cr); reach(c, 1, tl(c, 0.56, 0.66, 1.05), dirOf(c, 1, -0.8, 0.1), cr); }
  for (const [ts, t0] of SNAPS) { const k = smooth(t0, t0 + 0.3, t) * (1 - smooth(ts + 0.55, ts + 0.9, t)); if (k > 0.01) { const fl = t > ts ? 0.16 * Math.exp(-(t - ts) * 7) : 0; reach(c, 0, tl(c, -1.75, 2.55 - fl, 0.95 + fl), dirOf(c, -1, -0.8, -0.2), k); } }
  // the open palm that shows the count: one wish / three wishes / the shrugging explanation
  const pk = Math.max(seg(t, T.one, T.three - 0.2, 0.22), seg(t, T.has3, T.yeah - 0.2, 0.22)); if (pk > 0.01) reach(c, 0, tl(c, -1.35, 1.45, 1.35), dirOf(c, -1, -0.8, -0.3), pk);
  c.root.updateMatrixWorld(true); W.tail.set(t);
  c.setFace(at(FE(), t), { blink: blinkAt(t, 0.7), viseme: mouth('genie', t) });
  W.snapP = handTip(c, 0);
}

// ---- effects ----
function fx(t, tq, cam) {
  const sl = [];
  // blue wisps off the lamp's spout and the tail's tip (always, light)
  const tip = W.tail.localToWorld(W.tail.tip.clone()), sp = W.lamp.localToWorld(v3(1.25, 0.9, 0));
  for (let k = Math.ceil((t - 1.6) * 5); k <= Math.floor(t * 5); k++) { const t0 = k / 5;
    sl.push({ t0, pos: sp.clone(), vel: v3(0.35 * (R1(k) - 0.3), 0.5, 0.2), rise: 0.5, size: 0.16, grow: 1.3, dur: 0.9, color: '#8f96ff', alpha: 0.3, spin: 0.6, rot: k });
    sl.push({ t0: t0 + 0.1, pos: tip.clone().add(v3((R1(k + 3) - 0.5) * 0.4, 0, 0)), vel: v3((R1(k + 5) - 0.5) * 0.8, 0.25, 0.1), rise: 0.15, size: 0.5, grow: 1.6, dur: 1.5, color: '#8a86f4', alpha: 0.38, spin: 0.5, rot: k }); }
  // each snap: a gold/blue puff ring off the hand; the last one (the billion) is a limp grey "pfft"
  SNAPS.forEach(([ts], j) => { const n = j === 2 ? 9 : 16; for (let i = 0; i < n; i++) { const a = i / n * 6.283; sl.push({ t0: ts, pos: W.snapP.clone(), vel: v3(Math.cos(a) * (j === 2 ? 1.1 : 3.4), Math.sin(a) * (j === 2 ? 1.1 : 3.4) + (j === 2 ? -0.6 : 0), 0.4), size: 0.42, grow: 1.8, dur: j === 2 ? 1.1 : 0.6, color: i % 2 ? '#ffd98a' : '#a6a4ff', alpha: 0.55, rot: i }); } });
  W.smoke.set(t, sl);
  const gs = W.glints; gs.forEach((s) => { s.visible = false; }); let gi = 0;
  const spr = (p, sz, rot) => { if (gi >= gs.length || sz <= 0.01) return; const s = gs[gi++]; s.visible = true; s.position.copy(p); s.scale.set(sz, sz, 1); s.material.rotation = rot; };
  SNAPS.forEach(([ts], j) => { const a = tq - ts; if (a < 0 || a > 1.5) return; const big = j === 2 ? 0.5 : 1;
    if (a < 0.4) spr(W.snapP.clone().add(v3(0, 0.2, 0.7)), big * 3.4 * Math.sin(Math.PI * Math.min(1, a / 0.4 + 0.15)), a * 2);
    // a ribbon of sparks from the hand to the guy, spiralling up round him
    if (j < 2) for (let i = 0; i < 26; i++) { const u = clamp((a - i * 0.016) / 0.8); if (u <= 0 || u >= 1) continue; const to = Hd(W.guy).add(v3(0, -1.6 + u * 1.6, 0)), p = lp3(W.snapP, to, easeInOut(Math.min(1, u * 1.6))); const an = u * 9 + i * 0.5; p.add(v3(Math.cos(an) * 1.5 * u, Math.sin(u * Math.PI) * 1.4, Math.sin(an) * 1.5 * u + 0.6)); spr(p, 0.5 * Math.sin(Math.PI * u) * (0.6 + R1(i) * 0.7), an); } });
  // immortality / infinite wishes: gold sparks rising round the guy
  const au = Math.max(seg(t, T.snap1 + 0.6, T.beat, 0.4), 1.2 * seg(t, T.immo + 0.6, T.one, 0.2)); if (au > 0.02) for (let i = 0; i < 16; i++) { const ph = (t * (0.5 + R1(i) * 0.4) + R1(i + 4)) % 1, an = R1(i + 8) * 6.283 + t * 0.7; spr(PG.clone().add(v3(Math.cos(an) * 1.9, 0.4 + ph * 5.6, Math.sin(an) * 1.5 + 0.5)), 0.36 * au * Math.sin(Math.PI * ph), an * 2); }
  W.aura.intensity = 4 * au;
  // the glyph: 1, 3 over the genie's palm; infinity over the lamp
  const pop = (a) => (a < 0 ? 0 : a < 0.14 ? easeOut(a / 0.14) * 1.2 : 1 + 0.2 * Math.exp(-(a - 0.14) * 14) * Math.cos((a - 0.14) * 30));
  let s = null, k = 0, p = v3();
  const palm = W.snapP.clone().add(v3(0, 1.15, 0.1));
  if (tq >= T.one + 0.15 && tq < T.three) { s = '1'; k = 1.5 * pop(t - T.one - 0.15); p = palm; }
  else if (tq >= T.has3 + 0.1 && tq < T.yeah) { s = '3'; k = 1.5 * pop(t - T.has3 - 0.1); p = palm; }
  else if ((tq >= T.snap2 + 0.25 && tq < T.money) || tq >= T.but) { const a = t - (tq >= T.but ? T.but : T.snap2 + 0.25); s = '∞'; k = (1.25 + (tq >= T.but ? 0.07 * Math.sin(t * 5) : 0)) * pop(a); p = W.HG.clone().add(v3(0.1, 1.6 + 0.05 * Math.sin(t * 2.2), 0.2)); }
  W.glyph.position.copy(p); W.glyph.set(s, k, cam);
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; const fq = Math.round(tq * 60);
  [T.snap1, T.snap2].forEach((ts, i) => { if (fq === Math.round(ts * 60)) { im.uImpactMode.value = i; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.snapP, cam); } const q = K.remap(t, ts + 1 / 60, ts + 0.45); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = 0.03 * (1 - q); K.setImpactTargetWorldPos(W.impact, W.snapP, cam); } });
  im.uChroma.value = 0; im.uWashColorA.value.set('#c2571a'); im.uWashColorB.value.set('#ffe9b8');
  const af = { focus: 0, streak: 0, impact: 0 };
  for (const ts of [T.snap1, T.snap2]) if (t > ts && t < ts + 0.5) Object.assign(af, { focus: 0.6 * (1 - (t - ts) / 0.5), color: 'rgba(255,240,200,0.4)', cx: 0.45, cy: 0.42, inner: 0.6 });
  if (t > T.real && t < T.real + 0.8) Object.assign(af, { focus: 0.55 * (1 - (t - T.real) / 0.8), color: 'rgba(255,255,255,0.4)', cx: 0.5, cy: 0.4, inner: 0.6 });
  if (t > T.stare + 0.4) Object.assign(af, { focus: 0.35, color: 'rgba(0,0,0,0.35)', cx: 0.5, cy: 0.42, inner: 0.7 });
  W.afx.set(t, af); W.moteT(t);
}

// ---- shots: medium framings for the 9:16 ----
function shots() {
  const L = [], add = (name, t0, f) => L.push({ name, t0: () => t0, f, t1: () => 0 });
  const hg = () => W.HG, he = () => W.HE;
  const two = (z = 16.6, fov = 46, x = 0, y = 3.4) => (u) => ({ pos: v3(x + 0.3 * u, y, z - 0.8 * u), look: v3(-0.1, 3.45, 0), fov });
  // the guy over the genie's side; the genie over the guy's side
  const guy = (d, dy = -0.75, fov = 48, push = 0.5, sx = 0.5) => (u) => ({ pos: hg().clone().add(v3(sx, 0.15, 1).normalize().multiplyScalar(d - push * u)), look: hg().clone().add(v3(0.15, dy, 0)), fov });
  const gen = (d, dy = -0.75, fov = 48, push = 0.5, sx = -0.6, up = 0.05, lx = -0.1) => (u) => ({ pos: he().clone().add(v3(sx, up, 1).normalize().multiplyScalar(d - push * u)), look: he().clone().add(v3(lx, dy, 0)), fov });
  add('open', 0, two(17.2, 48));
  add('wishA', 1.95, guy(7.6));
  add('grant', 4.55, gen(8.6, -0.6, 50, 0.4, -0.45, 0.05, -0.75));
  add('girl', T.snap1 + 0.75, guy(7.8, -0.9));
  add('beat', T.beat, two(16.6, 48, -0.6));
  add('immo', T.immo - 0.25, gen(6.4, -0.45, 46, 0.7));
  add('real', T.real, guy(6.0, -0.35, 46, 1.0, 0.45));
  add('one', T.one - 0.1, gen(8.6, -0.6, 50, 0.4, -0.45, 0.05, -0.6));
  add('three', T.three - 0.08, guy(7.4));
  add('infl', T.infl - 0.08, gen(6.6, -0.45, 46, 0.5));
  add('oneB', T.oneB - 0.15, two(16.8, 48, 0.4));
  add('rant', T.rant - 0.15, guy(7.6));
  add('human', T.human, gen(7.0, -0.5, 47, 0.5));
  add('econ', T.econ, guy(5.6, -0.35, 46, 0.8, 0.5));
  add('gulp', T.gulp, gen(5.9, -0.3, 45, 0.4, -0.45));
  add('has3', T.has3 - 0.1, gen(8.6, -0.6, 50, 0.4, -0.45, 0.05, -0.6));
  add('yeah', T.yeah - 0.05, guy(6.8, -0.5));
  add('inf', T.inf, two(16.6, 48, -0.5));
  add('snap2', T.snap2 - 0.45, gen(8.6, -0.6, 50, 0.4, -0.45, 0.05, -0.75));
  add('bil', T.bil, guy(7.8, -0.9));
  add('snap3', T.snap3 - 0.32, gen(8.6, -0.6, 50, 0.3, -0.45, 0.05, -0.75));
  add('wait', T.wait, two(17.0, 48));
  add('money', T.money - 0.1, guy(7.6, -0.75));
  add('fin', T.fin - 0.08, gen(6.8, -0.5, 46, 0.6));
  add('get', T.get - 0.1, gen(5.8, -0.35, 45, 0.4, -0.5));
  add('but', T.get + 1.05, guy(7.8, -0.9));
  add('inf2', T.inf2 - 0.05, guy(7.2, -0.35, 46, 1.0, 0.5));
  add('stare', T.stare + 0.05, two(17.0, 48)); add('last', 59.85, guy(6.2, -0.1, 46, 0.5, 0.45));
  L.forEach((x, i) => { const v = L[i + 1] ? L[i + 1].t0() : 1e9; x.t1 = () => v; }); return L;
}
function colourAt(t) {
  if (Q.get('nocm')) return W.cm.set({ mono: 0 });
  if (t >= T.real && t < T.one - 0.1) return W.cm.set({ mono: 1, contrast: 1.2, only: [W.guy.root, W.lamp], keepSat: 1.0, tint: '#d8b890', tintAmt: 0.35 });
  if (t >= T.inf2 - 0.05 && t < T.stare + 0.05) return W.cm.set({ mono: 1, contrast: 1.2, only: [W.lamp, W.glyph], keepSat: 1.3, tint: '#d8b890', tintAmt: 0.35 });
  return W.cm.set({ mono: 0 });
}
// ?dbgcams=t:x,y,z,lx,ly,lz,fov|...   still 101, 102, ... = entry 1, 2, ... (one page load for a set of close-ups)
function renderAt(t) {
  let dbg = Q.get('dbgcam'); if (t > 100) { const e = Q.get('dbgcams').split('|')[Math.round(t) - 101].split(':'); t = +e[0]; dbg = e[1]; }
  const tq = Math.round(t * 60) / 60;
  W.room.set(t); poseGuy(t); poseGen(t); poseGuy(t); W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  { const d = dbg; if (d) { const o = d.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  fx(t, tq, cam); colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  frame(ctx, t, sh, { shake: Math.max(sk(T.snap1, 0.3, 0.35), sk(T.snap2, 0.3, 0.35)), shadowSpan: 16, capT: t });
  // captions: the chunk pops once, then only the green word moves
  { const c = ctx.TL.captions.find((x) => t >= x.start && t < x.end); if (c) { const a = t - c.t0; ctx.cap.innerHTML = c.all.map((w, i) => (i === c.i ? `<span class="green">${w}</span>` : w)).join(' '); ctx.cap.style.transform = `scale(${a < 0.1 ? lerp(0.85, 1.04, a / 0.1) : 1})`; ctx.cap.style.opacity = '1'; } }
  return sh.name;
}

function tintHoodie(c) {
  const done = new Map();
  c.root.traverse((o) => { if (!o.isMesh || !o.material.map?.image) return; const img = o.material.map.image, n = (img.currentSrc || img.src || '').split('/').pop(); const hair = /acc_/i.test(n);
    if (!hair && !/(Torso|Arm|Hand)/i.test(n)) return; if (done.has(n)) { o.material = done.get(n); return; }
    const k = document.createElement('canvas'); k.width = img.width; k.height = img.height; const x = k.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, k.width, k.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2];
      if (hair) { const l = Math.pow((0.3 * r + 0.59 * g + 0.11 * b) / 255, 0.45) * 1.55; p[i] = clamp(236 * l, 0, 250); p[i + 1] = clamp(180 * l, 0, 225); p[i + 2] = clamp(96 * l, 0, 180); }
      else if (g > r * 1.12 && g > b * 1.05) { const l = g / 110; p[i] = clamp(212 * l, 0, 235); p[i + 1] = clamp(28 * l, 0, 60); p[i + 2] = clamp(34 * l, 0, 64); } }
    x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(k); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8;
    const m = o.material.clone(); m.map = tx; if (m.emissiveMap) m.emissiveMap = tx; done.set(n, m); o.material = m; });
}

export async function setup() {
  ctx = await initStage('ep971', { look: 'pro', avatars: [GUY, GEN] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.1; camera.far = 2000;
  const st = document.createElement('style'); st.textContent = '#cap .green{color:#35f23c}'; document.head.appendChild(st);
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1270px', fontStyle: 'italic', webkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.4)', fontWeight: '900', textTransform: 'none' });
  ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'smirk', 'bored', 'sad', 'nervous', 'suspicious', 'angry', 'surprised', 'shocked', 'skeptic', 'grin', 'scared', 'terrified', 'blink']);
  await loadPF(PF971);
  W.room = room971(scene); await Promise.all(W.room.pending);
  U.skinGlow = 0.1;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.guy = mk(GUY, '#f2c79a', QG); W.gen = mk(GEN, '#8c9bee', QE);
  for (const c of [W.guy, W.gen]) { rs(c); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? 1 : -1)); }
  tintHoodie(W.guy); const gb = genieBody(W.gen);
  W.tail = smokeTail(W.gen.hips, { rx: 0.8, rz: 0.4, len: 2.35 }); W.tail.position.set(-0.06, 0.24, -0.12);
  W.lamp = brassLamp(); W.lamp.scale.setScalar(0.68); scene.add(W.lamp); W.palm = qn('palm', 0.5);
  W.glyph = wishGlyph(); scene.add(W.glyph);
  const tex = K.createVfxTextureAtlas(false);
  W.glints = Array.from({ length: 64 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(2.6, 1.9, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; s.userData.noAO = true; scene.add(s); return s; });
  W.smoke = smoke(scene, 160);
  W.aura = new THREE.PointLight('#ffc040', 0, 9, 1.6); W.aura.position.copy(PG).add(v3(0.9, 2.2, 2.2)); scene.add(W.aura);
  { const n = 220, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i) - 0.5) * 24; pos[i * 3 + 1] = 0.5 + R1(i + 7) * 11; pos[i * 3 + 2] = -9 + R1(i + 13) * 16; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.8; p.y += sin(uT * 0.4 + s * 1.3) * 0.6; p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(90.0 / -mv.z, 1.0, 6.0); vA = 0.5 + 0.5 * sin(uT * 1.4 + s * 5.0); }', fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(1.0, 0.8, 0.5, a * 0.35 * vA); }' });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.noAO = true; scene.add(pts); W.moteT = (t) => { m.uniforms.uT.value = t; }; }
  // rims: warm from the fire side, a cool one from the window; a low warm fill on the faces
  { const a = new THREE.DirectionalLight('#ffb070', qn('rim', 1.3)); a.position.set(14, 14, -22); const b = new THREE.DirectionalLight('#bcd0ff', 0.7); b.position.set(-20, 16, -18); const f = new THREE.DirectionalLight('#ffdcb0', qn('fill', 0.35)); f.position.set(12, 6, 26); for (const l of [a, b, f]) scene.add(l, l.target); }
  poseGen(0); poseGuy(0); poseGen(0); W.HG = Hd(W.guy); W.HE = Hd(W.gen);
  console.warn('ep971', JSON.stringify({ HG: W.HG.toArray(), HE: W.HE.toArray(), J: W.guy.J, hip: W.guy.hipY, tb: [gb.tb.min.toArray(), gb.tb.max.toArray()], sx: [W.guy.sx, W.gen.sx] }));
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); W.cm.keep(W.guy.root);
  W.afx = installActionFX(ctx);
  window.__ep971 = { W, THREE, ctx, T };
  return expose(ctx, (t) => renderAt(t), 5.9, T);
}
