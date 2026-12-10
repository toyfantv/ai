// ep1005: a beat-for-beat parody remake of Alpha Soldiers' YouTube Short _hAmD5FSJDA "Never Mess With a Mother's Love!" (22.36 s) on its
// ORIGINAL audio, unchanged. A hungry blue hedgehog kid asks a rich red queen and her son for food at their park picnic; the son laughs him
// off. His mum brings him milk; the son wants it, the queen snatches it for him (troll face). The kid cries in his mum's arms; she takes
// the bottle back - "How dare you hurt my child!" - and kicks the queen across the picnic. Roblox avatars dressed as hedgehogs (kit:
// engine/park1005.js), Alti Wyre faces with lip sync, word captions as the Short has them. Warm amber key, samples 1. Pure function of t.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { puff } from '../engine/base940.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { rs, lookAtP, reach, measure, legs, kneel, side } from '../engine/rig953.js';
import { park, picnic, PF1005, milkBottle, slice, hedgehogify, skirtSit } from '../engine/park1005.js';

let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const AV = { kid: 'farm_young_kid', son: 'farm_red_kid', queen: 'farm_rival_red', mom: 'farm_rival_blue' };
const HP = Math.PI / 2;
const R1 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// lines (who speaks when), from the Short's word times
const LINES = {
  kid: [['excuse me', 0.0, 1.08], ['can i get something to eat', 1.36, 2.4]],
  son: [['hey poor kid', 3.28, 4.24], ['get out of here', 4.46, 5.12], ['i want that', 10.04, 10.96], ['milk bottle', 10.96, 11.54]],
  mom: [["don't cry my sweetheart", 6.98, 8.3], ['here drink some milk', 8.62, 9.52], ['how dare you', 14.8, 15.86], ['how dare you hurt my child', 16.22, 17.6]],
  queen: [['here you go my sweetheart', 11.96, 13.0], ['drink all the milk', 13.2, 14.04]],
};
// places
const BL = v3(-4.6, 0, -0.3);                              // the blanket's centre
const SON = v3(-6.4, 0, 0.5), SONST = v3(-6.0, 0, 1.3), SON2 = v3(-7.2, 0, -3.2);
const QS = v3(-3.3, 0, -0.5), QST = v3(-2.6, 0, 0.3), QGR = v3(-1.3, 0, 0.8);
const KID = v3(0.0, 0, 1.4), KID2 = v3(3.0, 0, 2.0);
const MOM = v3(3.6, 0, 0.9), MOMH = v3(1.4, 0, 1.5), MOMB = v3(-4.3, 0, 2.3), MOMS = v3(0.9, 0, 1.3), MOMK = v3(-0.3, 0, 0.6);
const TK = 18.15, TL = 18.86;                             // the kick lands / the queen hits the ground
const QLAND = v3(-4.2, 0, -0.9);

const ENV = { ...DAY, ...P({ top: '#2f8ae6', horizon: '#cfe8f8', haze: '#dde9f0', sunColor: '#ffcf98', hemiSky: '#ffe6cc', hemiGround: '#b4855c' }),
  sunDir: v3(-0.45, 0.62, 0.78), sunI: qn('sun', 2.5), sunDisc: 0, hemiI: qn('hem', 0.95), amb: 0.1, envI: 0.4, exposure: qn('ex', 1.04), bloom: 0, vig: 0,
  saturation: qn('sat', 1.1), contrast: qn('con', 1.05), clarity: 0.3, bounce: 0.32, fogNear: 140, fogFar: 520, stars: 0, moon: 0, win: 0, lamp: 0 };

const k01 = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => easeInOut(k01(t, a, b));
function cam(t, ks) { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1] || a, k = b === a ? 0 : ez(t, a[0], b[0]), q = (j) => lerp(a[j], b[j] ?? a[j], k); return { pos: v3(q(1), q(2), q(3)), look: v3(q(4), q(5), q(6)), fov: q(7) }; }
const lp = (a, b, k) => a.clone().lerp(b, k);
const at = (c, p, yaw = 0) => { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.yaw = yaw; c.root.updateMatrixWorld(true); };
const A = (c, s, x, y, z, pole) => reach(c, s, side(c, s, x, y, z), pole || v3(0, -1, 0.1));
const rest = (c) => { for (const s of [0, 1]) c.arms[s].rotation.z = 0.1 * c.sx[s]; };
const walk = (c, t, cad = 8, amp = 0.42) => { const ph = t * cad; legs(c, ph, amp); const k = Math.sin(ph); c.arms[0].rotation.x = -k * amp * 0.8; c.arms[1].rotation.x = k * amp * 0.8; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.25; };
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const hold = (o, p, yaw = 0, rx = 0, rz = 0) => { o.visible = true; o.position.copy(p); o.rotation.set(rx, yaw, rz, 'YXZ'); };
const headP = (c) => c.neck.localToWorld(v3(c.hedge.cx, c.hedge.cy, c.hedge.cz));
const mouthP = (c) => c.neck.localToWorld(v3(c.hedge.cx, c.hedge.cy - c.hedge.hh * 0.35, c.hedge.front + 0.15));
// walk from a to b over [t0, t1] (feet stepping), facing the way
function stride(c, t, t0, t1, a, b, cad = 8.5, amp = 0.42) { const u = k01(t, t0, t1), p = lp(a, b, easeInOut(u)); at(c, p, yawTo(a, b)); if (u > 0 && u < 1) walk(c, t, cad, amp); else rest(c); return u; }
// sitting on the ground, legs forward
function sitFloor(c, k = 1) { for (const i of [0, 1]) { c.legs[i].rotation.x = -1.48 * k; c.knee[i].rotation.x = 0.12 * k; } c.hips.position.y = lerp(c.hipY, 0.62, k); }
// the face: an expression, blinks, and lip sync while this character speaks
function face(c, name, t, o = {}) { const vis = o.talk === false ? null : (LINES[c.who] || []).map(([w, a, b]) => visemeAt(w, a, b, t)).find((v) => v); c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, c.ph || 0.3), viseme: vis || undefined }); }

// ---------------- the shots: [name, t0, camera keys] ----------------
const SH = [
  ['ask', 0, [[0, -1.4, 3.1, 12.2, -1.6, 2.1, 0.4, 56], [3.0, -1.5, 3.0, 11.4, -1.6, 2.1, 0.4, 56]]],
  ['mock', 3.0, [[3.0, -4.3, 3.3, 12.0, -4.6, 2.3, 0.4, 56], [5.0, -4.3, 3.3, 11.2, -4.6, 2.3, 0.4, 56]]],
  ['kidSad', 5.0, [[5.0, 0.4, 2.5, 8.4, 0.0, 1.9, 1.4, 56], [5.95, 0.35, 2.5, 7.8, 0.0, 1.9, 1.4, 56]]],
  ['milk', 5.95, [[5.95, 1.8, 3.5, 12.6, 1.8, 2.6, 1.1, 56], [9.9, 1.7, 3.4, 11.8, 1.7, 2.6, 1.1, 56]]],
  ['want', 9.9, [[9.9, -4.4, 3.2, 11.6, -4.7, 2.2, 0.4, 56], [10.95, -4.4, 3.2, 11.0, -4.7, 2.2, 0.4, 56]]],
  ['snatch', 10.95, [[10.95, -2.8, 3.7, 15.0, -3.0, 2.5, 0.6, 56], [12.4, -2.9, 3.7, 14.4, -3.0, 2.5, 0.6, 56]]],
  ['troll', 12.4, [[12.4, -3.6, 3.8, 11.4, -4.0, 2.9, 0.6, 56], [14.15, -3.7, 3.8, 10.6, -4.0, 2.9, 0.6, 56]]],
  ['hug', 14.15, [[14.15, 1.1, 2.6, 9.6, 0.7, 1.9, 1.4, 56], [15.2, 1.0, 2.6, 9.0, 0.7, 1.9, 1.4, 56]]],
  ['take', 15.2, [[15.2, -2.4, 3.8, 15.2, -2.5, 2.6, 1.0, 56], [16.35, -2.3, 3.8, 14.6, -2.5, 2.6, 1.0, 56]]],
  ['dare', 16.35, [[16.35, -6.6, 4.6, 7.4, 0.8, 3.3, 1.0, 50], [17.55, -6.2, 4.6, 7.0, 0.8, 3.4, 1.0, 50]]],
  ['kick', 17.55, [[17.55, -2.8, 3.8, 17.0, -3.0, 2.4, 0.3, 58], [18.15, -2.2, 3.9, 17.1, -3.4, 2.3, 0.2, 58], [19.0, -0.4, 4.1, 17.3, -4.4, 2.0, 0.0, 58], [19.7, 0.0, 4.2, 17.4, -4.6, 2.0, 0.0, 58]]],
  ['ko', 19.7, [[19.7, -5.6, 3.4, 11.0, -6.6, 1.2, -0.8, 56], [20.15, -5.7, 3.3, 10.6, -6.6, 1.2, -0.8, 56]]],
  ['reunite', 20.15, [[20.15, 7.6, 3.0, 8.6, 2.3, 2.1, 1.8, 56], [21.4, 7.3, 3.0, 8.1, 2.3, 2.1, 1.8, 56]]],
  ['end', 21.4, [[21.4, -3.0, 8.0, 21.0, -3.4, 1.4, 0.2, 56], [22.4, -2.8, 7.8, 20.4, -3.4, 1.4, 0.2, 56]]],
];

// ---------------- acting ----------------
function kidAct(t) {
  const c = W.kid, b = W.bottle;
  if (t < 0.55) { stride(c, t, -0.6, 0.55, v3(4.2, 0, 1.8), KID, 9, 0.4); face(c, 'neutral', t); return; }
  if (t < 5.0) { at(c, KID, -1.3); rest(c); const beg = t < 2.6;
    if (beg) { const k = ez(t, 0.55, 0.85), bob = 0.08 * Math.sin(t * 6); for (const sd of [0, 1]) A(c, sd, lerp(0.7, 0.18, k), lerp(1.2, 2.0 + bob, k), lerp(0.2, 1.0, k), v3(c.sx[sd], -1, 0)); }
    face(c, t < 2.6 ? 'nervous' : t < 3.6 ? 'neutral' : t < 4.4 ? 'surprised' : 'sad', t); lookAtP(c, t < 3.0 ? headP(W.queen) : headP(W.son), 0.7);
    if (t > 4.4) { c.neck.rotation.x = 0.25 * ez(t, 4.4, 4.8); }
    return; }
  if (t < 9.0) { at(c, KID, -0.9); rest(c); const cry = t < 7.6; c.neck.rotation.x = cry ? 0.4 : 0.1; if (cry) { A(c, 0, 0.35, 2.15 + 0.06 * Math.sin(t * 18), 0.85, v3(-1, -1, 0)); A(c, 1, 0.35, 2.15 + 0.06 * Math.sin(t * 17), 0.85, v3(1, -1, 0)); W.tearsOn.kid = 1; }
    face(c, cry ? 'cry' : 'sad', t, { talk: false }); if (!cry) lookAtP(c, headP(W.mom), 0.8); return; }
  if (t < 11.5) { at(c, KID, -0.7); rest(c); const drink = ez(t, 9.25, 9.6);
    const bp = lp(side(c, 1, 0.5, 2.0, 1.2), mouthP(c).add(v3(0, -0.2, 0.0)).addScaledVector(v3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), 0.35), drink);
    reach(c, 1, bp.clone().add(v3(0, -0.25, 0)), v3(1, -1, 0)); if (drink > 0.5) reach(c, 0, bp.clone().add(v3(0, -0.05, 0)), v3(-1, -1, 0)); else A(c, 0, 0.5, 1.2, 0.3);
    hold(b, bp, c.yaw, lerp(0, -2.1, drink)); c.neck.rotation.x = -0.25 * drink; face(c, drink > 0.5 ? 'happy' : 'surprised', t, { closed: drink > 0.6 });
    if (t > 11.0) { const s = ez(t, 11.05, 11.45); c.neck.rotation.x = -0.25 * (1 - s); }
    return; }
  if (t < 13.4) { at(c, KID, -0.75); rest(c); const r = ez(t, 11.5, 11.7); A(c, 0, lerp(0.55, 0.6, r), lerp(2.2, 2.6, r), 1.1); A(c, 1, 0.55, lerp(2.2, 2.6, r), 1.1); face(c, t < 12.1 ? 'shocked' : 'cry', t, { talk: false }); lookAtP(c, headP(W.queen), 0.8); if (t > 12.1) W.tearsOn.kid = 1; return; }
  if (t < 15.3) { at(c, KID, -1.1); rest(c); A(c, 0, 0.7, 2.6, 0.6); A(c, 1, 0.7, 2.6, 0.6); c.neck.rotation.x = 0.15; face(c, 'cry', t, { talk: false }); W.tearsOn.kid = 1; return; }
  if (t < 16.2) { stride(c, t, 15.3, 16.1, KID, KID2, 9, 0.38); face(c, 'sad', t); return; }
  if (t < 20.2) { at(c, KID2, -1.35); rest(c); face(c, t < 18.3 ? 'sad' : t < 19.0 ? 'shocked' : 'surprised', t); lookAtP(c, t < 17.6 ? headP(W.mom) : headP(W.queen), 0.6); return; }
  // the milk back: drinks, happy
  at(c, KID2, -1.0); rest(c); const take = ez(t, 20.2, 20.45), drink = ez(t, 20.55, 20.9);
  const bp = lp(lp(side(c, 1, 0.6, 2.2, 1.3), side(c, 1, 0.3, 2.2, 1.2), take), mouthP(c).add(v3(0, -0.2, 0)).addScaledVector(v3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), 0.35), drink);
  if (t > 20.45) { reach(c, 1, bp.clone().add(v3(0, -0.25, 0)), v3(1, -1, 0)); if (drink > 0.5) reach(c, 0, bp.clone().add(v3(0, -0.05, 0)), v3(-1, -1, 0)); hold(b, bp, c.yaw, lerp(0, -2.1, drink)); }
  c.neck.rotation.x = -0.25 * drink; face(c, 'happy', t, { closed: drink > 0.6 });
}

function sonAct(t) {
  const c = W.son, sl = W.slice;
  if (t < 3.0) { at(c, SON, 0.45); rest(c); sitFloor(c); const bite = Math.max(0, Math.sin(t * 3.2)); const sp = mouthP(c).addScaledVector(v3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), 0.35 + 0.25 * (1 - bite)).add(v3(0, -0.15, 0));
    reach(c, 1, sp, v3(1, -1, 0)); A(c, 0, 0.8, 1.1, 0.6); hold(sl, sp, c.yaw + Math.PI, -0.9); face(c, bite > 0.8 ? 'happy' : 'smug', t, { talk: false, closed: bite > 0.85 }); return; }
  if (t < 3.35) { const u = ez(t, 3.0, 3.35); at(c, lp(SON, SONST, u), lerp(0.45, 1.25, u)); rest(c); sitFloor(c, 1 - u); c.torso.rotation.x = 0.4 * Math.sin(u * Math.PI); face(c, 'smug', t); hold(sl, handOf(c, 1), c.yaw, 0.3); return; }
  if (t < 9.9) { at(c, SONST, 1.25); rest(c); hold(sl, handOf(c, 1).add(v3(0, 0.05, 0)), c.yaw, -0.2);
    if (t < 5.15) { const pk = ez(t, 3.4, 3.6); A(c, 0, lerp(0.5, 0.35, pk), lerp(1.2, 3.1, pk), lerp(0.3, 1.9, pk)); A(c, 1, 0.6, 1.3, 0.6); face(c, t < 4.4 ? 'smug' : 'angry', t); lookAtP(c, headP(W.kid), 0.8); }
    else if (t < 6.3) { const lf = Math.abs(Math.sin(t * 14)); A(c, 0, 0.6, 1.9 + 0.2 * lf, 1.0); A(c, 1, 0.7, 1.4, 0.8); c.torso.rotation.x = -0.12 - 0.08 * lf; face(c, 'superlol', t, { talk: false }); }
    else { const bt = Math.max(0, Math.sin(t * 3)); A(c, 1, 0.3, 2.8 - 0.5 * (1 - bt), 1.0); A(c, 0, 0.6, 1.3, 0.6); face(c, bt > 0.8 ? 'happy' : 'smug', t, { closed: bt > 0.88, talk: false }); const sp = handOf(c, 1); hold(sl, sp, c.yaw + Math.PI, -0.9); lookAtP(c, headP(W.kid), 0.4); }
    return; }
  if (t < 12.5) { at(c, SONST, lerp(1.25, 1.75, ez(t, 9.9, 10.1))); rest(c); sl.visible = false; const wh = 0.12 * Math.sin(t * 9); c.torso.rotation.z = wh * 0.5;
    if (t < 11.6) { A(c, 0, 0.35, 2.6, 1.6); A(c, 1, 0.6, 1.6 + Math.abs(wh) * 3, 0.5); } else { A(c, 0, 0.6, 1.6, 0.6); A(c, 1, 0.6, 1.6, 0.6); }
    face(c, t < 11.6 ? 'angry' : 'smug', t); lookAtP(c, t < 10.6 ? headP(W.queen) : headP(W.kid), 0.8); return; }
  if (t < 15.55) { const yaw = 1.75; at(c, SONST, yaw); rest(c); sl.visible = false; const get = ez(t, 12.6, 12.85), drink = ez(t, 12.95, 13.3); const b = W.bottle;
    const bp = lp(side(c, 1, 0.55, 2.0, 1.2), mouthP(c).add(v3(0, -0.2, 0)).addScaledVector(v3(Math.sin(yaw), 0, Math.cos(yaw)), 0.35), drink);
    if (t > 12.85) { reach(c, 1, bp.clone().add(v3(0, -0.25, 0)), v3(1, -1, 0)); if (drink > 0.5) reach(c, 0, bp.clone().add(v3(0, -0.05, 0)), v3(-1, -1, 0)); hold(b, bp, yaw, lerp(0, -2.1, drink)); c.neck.rotation.x = -0.25 * drink; }
    else { A(c, 1, lerp(0.6, 0.4, get), lerp(1.4, 2.2, get), lerp(0.5, 1.4, get)); }
    face(c, drink > 0.5 ? 'happy' : 'grin', t, { closed: drink > 0.6, talk: false }); return; }
  sl.visible = false;
  if (t < 16.0) { const u = ez(t, 15.55, 16.0); at(c, lp(SONST, SON2, u), lerp(1.75, 0.6, u)); rest(c); face(c, 'shocked', t, { talk: false }); A(c, 1, 0.6, 2.3 - u, 1.1); return; }
  at(c, SON2, t < 18.3 ? 0.9 : lerp(0.9, -1.2, ez(t, 18.4, 18.7))); rest(c);
  if (t < 18.3) { face(c, 'smug', t, { talk: false }); lookAtP(c, headP(W.mom), 0.5); }
  else { const s = ez(t, 18.3, 18.5); A(c, 0, 0.9, lerp(1.4, 3.6, s), 1.2); A(c, 1, 0.9, lerp(1.4, 3.6, s), 1.2); face(c, 'Omg', t, { talk: false }); lookAtP(c, headP(W.queen), 0.8); }
}

function queenAct(t) {
  const c = W.queen, cr = W.queen.crown;
  if (t < 10.95) { at(c, QS, 0.35); rest(c); sitFloor(c); skirtSit(c, 1);
    const laugh = t > 4.4 && t < 6.6; const lf = laugh ? Math.abs(Math.sin(t * 13)) : 0;
    if (laugh) { W.qslice.visible = false; A(c, 1, 0.2, 2.3 + 0.08 * lf, 1.0 + 0.05 * lf, v3(1, -1, 0)); A(c, 0, 0.8, 1.5 + 0.1 * lf, 0.9); c.torso.rotation.x = -0.1 - 0.06 * lf; face(c, 'laugh', t, { talk: false, closed: true }); }
    else { const bt = Math.max(0, Math.sin(t * 2.6 + 1)); const sp = mouthP(c).addScaledVector(v3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), 0.3 + 0.3 * (1 - bt)).add(v3(0, -0.15, 0)); reach(c, 1, sp, v3(1, -1, 0)); A(c, 0, 0.8, 1.3, 0.7); hold(W.qslice, sp, c.yaw + Math.PI, -0.9); face(c, t > 9.95 ? 'skeptic' : bt > 0.85 ? 'happy' : 'smug', t, { talk: false, closed: bt > 0.9 }); lookAtP(c, t > 9.95 ? headP(W.son) : headP(W.kid), 0.5); }
    return; }
  W.qslice.visible = false;
  if (t < 11.25) { const u = ez(t, 10.95, 11.25); at(c, lp(QS, QST, u), lerp(0.35, 1.3, u)); rest(c); sitFloor(c, 1 - u); skirtSit(c, 1 - u); c.torso.rotation.x = 0.35 * Math.sin(u * Math.PI); face(c, 'smug', t); return; }
  if (t < 11.95) { const u = t < 11.6 ? ez(t, 11.25, 11.45) : 1 - ez(t, 11.6, 11.9); at(c, lp(QST, QGR, u), 1.35); rest(c); skirtSit(c, 0); if ((t > 11.25 && t < 11.45) || t > 11.6) walk(c, t, 9, 0.3);
    const grab = t > 11.45; if (!grab) reach(c, 1, lp(side(c, 1, 0.6, 2.8, 0.8), W.bottle.position, ez(t, 11.3, 11.45)), v3(1, -1, 0)); else { reach(c, 1, side(c, 1, 0.55, 3.1, 1.0), v3(1, -1, 0)); hold(W.bottle, handOf(c, 1).add(v3(0, 0.25, 0)), c.yaw, 0.2); }
    A(c, 0, 0.7, 2.3, 0.5); face(c, 'smug', t); lookAtP(c, headP(W.kid), 0.7); return; }
  if (t < 15.4) { const turn = ez(t, 11.95, 12.3); at(c, QST, lerp(1.35, -0.75, turn)); rest(c); skirtSit(c, 0);
    const give = ez(t, 12.35, 12.65); const hp = lp(side(c, 1, 0.55, 3.0, 1.0), W.son.neck.getWorldPosition(v3()).add(v3(0.5, -0.8, 0.45)), give);
    if (t < 12.85) { reach(c, 1, hp, v3(1, -1, 0)); hold(W.bottle, hp.clone().add(v3(0, 0.25, 0)), c.yaw, 0.2); } else { A(c, 1, 0.75, 2.2, 0.8); }
    A(c, 0, 0.75, 2.6, 0.9); const troll = t > 12.4 && t < 14.3; face(c, troll ? 'trolle' : 'smug', t, { talk: !troll }); lookAtP(c, t < 14.2 ? (t < 13.4 ? headP(W.son) : W.cv) : headP(W.mom), 0.7); return; }
  if (t < TK) { at(c, QST, t < 16.2 ? lerp(-0.75, 1.2, ez(t, 15.4, 15.8)) : 1.25); rest(c); skirtSit(c, 0);
    if (t > 16.5 && t < 17.7) { const g = ez(t, 16.5, 16.8); A(c, 0, lerp(0.7, 1.6, g), lerp(2.2, 3.4, g), lerp(0.6, 1.4, g)); A(c, 1, lerp(0.7, 1.6, g), lerp(2.2, 3.4, g), lerp(0.6, 1.4, g)); c.torso.rotation.x = -0.1 * g; }
    else { A(c, 0, 0.6, 2.7, 0.7, v3(-1, -1, 0)); A(c, 1, 0.6, 2.7, 0.7, v3(1, -1, 0)); }
    face(c, t < 15.8 ? 'shocked' : t < 16.5 ? 'skeptic' : t < 17.7 ? 'smug' : 'shocked', t, { talk: false }); lookAtP(c, headP(W.mom), 0.7); return; }
  // the kick: knocked back across the picnic, lands on her back, dizzy
  const u = k01(t, TK, TL); let p, pitch;
  if (t < TL) { p = lp(QST, QLAND, easeOut(u)); p.y = 2.6 * Math.sin(u * Math.PI) + 0.5 * easeOut(u); pitch = -HP * easeOut(Math.min(1, u * 1.2)); }
  else { const b = t - TL; p = QLAND.clone(); p.y = 0.5 + 0.35 * Math.abs(Math.sin(b * 9)) * Math.exp(-b * 6); pitch = -HP - 0.08 * Math.exp(-b * 5) * Math.sin(b * 20); }
  at(c, p, 1.25); c.root.rotation.x = pitch; skirtSit(c, 0); c.root.updateMatrixWorld(true);
  const fl = t < TL ? 1 : 0; for (const sd of [0, 1]) { c.arms[sd].rotation.z = c.sx[sd] * (fl ? 2.2 : 1.3 + 0.2 * Math.sin(t * 5 + sd)); }
  c.legs[0].rotation.x = -0.6 - (t > TL ? 0.25 * Math.max(0, Math.sin(t * 8)) * (t < 20.5 ? 1 : 0) : 0); c.legs[1].rotation.x = -0.3;
  face(c, t < TL + 0.1 ? 'pain' : 'dizzy', t, { talk: false });
  // the crown flies off and lands upside down
  if (cr && t >= TK + 0.05) { const a = W.crownWorld; W.scene.attach(cr); const v = k01(t, TK + 0.05, TL + 0.25); const e = v3(-9.5, 0.15, 2.6); const pp = lp(a, e, v); pp.y = lerp(a.y, e.y, v) + 3.2 * Math.sin(v * Math.PI); cr.position.copy(pp); cr.rotation.set(v * 9, v * 4, v < 1 ? v * 6 : Math.PI); }
}

function momAct(t) {
  const c = W.mom, b = W.bottle;
  if (t < 5.95) { c.root.visible = false; return; }
  if (t < 6.9) { stride(c, t, 5.95, 6.9, v3(10.5, 0, 0.6), MOM, 8.5, 0.42); const hp = handOf(c, 1); hold(b, hp.add(v3(0, 0.3, 0)), c.yaw, 0.1); face(c, 'sad', t); return; }
  if (t < 9.25) { at(c, MOM, -1.45); rest(c); const off = ez(t, 8.5, 8.95), lean = ez(t, 6.9, 7.3) * (1 - ez(t, 9.1, 9.25)); c.torso.rotation.x = 0.18 * lean;
    const hp = lp(side(c, 1, 0.55, 2.9, 1.0), v3(KID.x + 0.95, 2.2, KID.z + 0.35), off); reach(c, 1, hp, v3(1, -1, 0)); A(c, 0, 0.7, 2.6, 0.6); if (t < 9.0) hold(b, hp.clone().add(v3(0, 0.28, 0)), c.yaw, 0.1);
    face(c, t < 8.4 ? 'sad' : 'happy', t); lookAtP(c, headP(W.kid), 0.8); return; }
  if (t < 12.7) { at(c, MOM, -1.45); rest(c); face(c, t < 11.45 ? 'happy' : t < 12.0 ? 'shocked' : 'angry', t, { talk: false }); lookAtP(c, t < 11.3 ? headP(W.kid) : headP(W.queen), 0.7); if (t > 11.5) { A(c, 0, 0.8, 2.4, 1.0); A(c, 1, 0.8, 2.4, 1.0); } return; }
  if (t < 15.25) { // to the kid, down on a knee, the hug
    if (t < 13.15) { stride(c, t, 12.7, 13.15, MOM, MOMH, 10, 0.4); face(c, 'sad', t); return; }
    at(c, MOMH, -1.55); const k = ez(t, 13.15, 13.45); const hy = c.hips.position.y; kneel(c, 0); c.hips.position.y = lerp(hy, c.hips.position.y, k); for (const i of [0, 1]) { c.legs[i].rotation.x *= k; c.knee[i].rotation.x *= k; } c.legs[0].rotation.x = -1.5 * k; c.knee[0].rotation.x = 1.55 * k;
    c.torso.rotation.x = 0.12 * k; c.root.updateMatrixWorld(true); const kn = W.kid.neck.getWorldPosition(v3());
    for (const sd of [0, 1]) reach(c, sd, lp(side(c, sd, 0.7, 2.4, 0.7), kn.clone().add(v3(sd ? -0.2 : 0.2, -0.75, (sd ? 1 : -1) * 0.55)), k), v3(c.sx[sd], -0.4, 0.4));
    face(c, 'sad', t, { closed: t > 13.6 && t < 14.6 }); lookAtP(c, kn, 0.8); W.tearsOn.mom = t > 13.5 ? 1 : 0; return; }
  if (t < 16.25) { // up, to the son, the bottle back
    if (t < 15.6) { const u = ez(t, 15.25, 15.6); at(c, lp(MOMH, MOMB, u), yawTo(MOMH, MOMB)); if (u > 0.05 && u < 0.95) walk(c, t, 11, 0.5); else rest(c); face(c, 'angry', t); if (t > 15.45) { const sp = W.bottle.position.clone(); reach(c, 1, lp(side(c, 1, 0.6, 2.6, 0.8), sp, ez(t, 15.45, 15.6)), v3(1, -1, 0)); } return; }
    const u = ez(t, 15.6, 16.2); at(c, lp(MOMB, MOMS, u), yawTo(MOMB, MOMS) + Math.PI * (u > 0.85 ? (u - 0.85) / 0.15 : 0)); if (u < 0.85) walk(c, t, 11, 0.45); else rest(c);
    reach(c, 1, side(c, 1, 0.55, 2.6, 0.9), v3(1, -1, 0)); hold(b, handOf(c, 1).add(v3(0, 0.28, 0)), c.yaw, 0.15); face(c, 'angry', t); return; }
  if (t < TK + 0.35) { // "How dare you hurt my child!", the step in and the kick
    const step = ez(t, 17.55, 17.95); const p = lp(MOMS, MOMK, step); at(c, p, -1.45 + 0.1 * step); rest(c);
    reach(c, 1, side(c, 1, 0.55, 2.6, 0.9), v3(1, -1, 0)); hold(b, handOf(c, 1).add(v3(0, 0.28, 0)), c.yaw, 0.15);
    if (t < 17.55) { const jab = t > 16.2 ? Math.abs(Math.sin((t - 16.2) * 5)) : 0; A(c, 0, 0.5, 3.0 + 0.25 * jab, 1.4 + 0.3 * jab); face(c, 'fury', t); lookAtP(c, headP(W.queen), 0.8); return; }
    const wu = ez(t, 17.75, 18.05), kk = ez(t, 18.05, TK), back = ez(t, TK + 0.15, TK + 0.35);
    c.torso.rotation.x = -0.25 * wu * (1 - back) - 0.15 * kk * (1 - back);
    c.legs[1].rotation.x = (-0.9 * wu - 0.8 * kk) * (1 - back); c.knee[1].rotation.x = (1.4 * wu * (1 - kk)) * (1 - back); c.legs[0].rotation.x = 0.1 * wu * (1 - back);
    A(c, 0, 1.2, 2.8, 0.2); face(c, 'fury', t, { talk: false }); lookAtP(c, headP(W.queen), 0.6); return; }
  if (t < 19.85) { // back to the kid
    const u = ez(t, 19.0, 19.8); const p = lp(MOMK, v3(KID2.x - 1.4, 0, KID2.z - 0.3), u); at(c, p, u > 0 && u < 1 ? yawTo(MOMK, KID2) : (t < 19.0 ? -1.35 : -1.25)); if (u > 0.02 && u < 0.98) walk(c, t, 9, 0.4); else rest(c);
    reach(c, 1, side(c, 1, 0.55, 2.6, 0.9), v3(1, -1, 0)); hold(b, handOf(c, 1).add(v3(0, 0.28, 0)), c.yaw, 0.15); face(c, t < 19.2 ? 'smug' : 'happy', t, { talk: false }); return; }
  const p = v3(KID2.x - 1.4, 0, KID2.z - 0.3); at(c, p, 1.1); rest(c); const off = ez(t, 19.9, 20.3);
  if (t < 20.45) { const hp = lp(side(c, 1, 0.55, 2.6, 0.9), W.kid.root.localToWorld(v3(0.45 * W.kid.sx[1], 2.2, 1.0)), off); reach(c, 1, hp, v3(1, -1, 0)); hold(b, hp.clone().add(v3(0, 0.28, 0)), c.yaw, 0.15); }
  else { A(c, 1, 0.7, 2.4, 0.7); const hd = W.kid.neck.localToWorld(v3(W.kid.hedge.cx, W.kid.hedge.top + 0.1, W.kid.hedge.cz)); reach(c, 0, lp(side(c, 0, 0.7, 2.4, 0.6), hd, ez(t, 20.6, 20.9)), v3(-1, -0.4, 0.3)); }
  face(c, 'happy', t, { talk: false }); lookAtP(c, headP(W.kid), 0.8);
}

const PF = [];
function resetFrame() {
  for (const c of [W.kid, W.son, W.queen, W.mom]) c.root.visible = false;
  W.bottle.visible = false; W.slice.visible = false; W.qslice.visible = false; W.tearsOn = { kid: 0, mom: 0 };
  const cr = W.queen.crown; if (cr.parent !== W.queen.hedge.G) { W.queen.hedge.G.add(cr); } cr.position.copy(W.crownHomeP); cr.quaternion.copy(W.crownHomeQ); cr.scale.setScalar(1);
  PF.length = 0;
}
const puffP = (t, t0, dur, p, v, s, c) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return; const e = 1 - (1 - u) ** 2; PF.push([p.x + v.x * e, p.y + v.y * e, p.z + v.z * e, s * (0.4 + 0.6 * Math.min(1, u * 4)) * (1 - smooth(0.5, 1, u)), c]); };
const dust = (t, t0, p, n, s, c = '#e8dcc4', sp = 3) => { for (let i = 0; i < n; i++) puffP(t, t0 + R1(i + t0) * 0.06, 0.55 + R1(i + 2) * 0.4, p, v3((R1(i + 3) - 0.5) * sp * 2, R1(i + 4) * sp * 0.6, (R1(i + 5) - 0.5) * sp), s * (0.6 + R1(i + 6)), c); };

function renderAt(t) {
  const tq = Math.round(t * 60) / 60; let si = 0; SH.forEach((s, i) => { if (t >= s[1] - 1e-6) si = i; }); const s0 = SH[si];
  resetFrame(); const cm = cam(t, s0[2]); W.cv.copy(cm.pos);
  // the crown's world spot at the kick (for its flight): pose the queen at the kick first
  if (t >= TK + 0.05) { queenAct(TK - 0.001); W.scene.updateMatrixWorld(true); W.crownWorld = W.queen.crown.getWorldPosition(v3()); resetFrame(); }
  for (let pass = 0; pass < 2; pass++) { kidAct(t); sonAct(t); queenAct(t); momAct(t); }
  let sh = { name: s0[0], ...cm }; { const dc = (Q.get('dc') || '').split(';').map((x) => x.split('|')).find((x) => Math.abs(+x[0] - t) < 0.004 && x[1]); const cq = dc ? dc[1] : Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  for (const [who, list] of [['kid', W.tears.kid], ['mom', W.tears.mom]]) list.forEach((d, i) => { const on = W.tearsOn[who]; d.visible = !!on && W[who].root.visible; if (!d.visible) return; const u = ((t * 0.9 + i * 0.5) % 1); d.position.set(d.userData.x, d.userData.y - u * 0.7, d.userData.z); d.scale.setScalar(0.8 + 0.4 * Math.sin(u * Math.PI)); });
  W.scene.updateMatrixWorld(true);
  // the kick: the star burst at the contact, dust where she lands
  const kp = QST.clone().add(v3(0.6, 2.4, 0.3));
  W.pow.visible = t >= TK && t < TK + 0.32; if (W.pow.visible) { const u = k01(t, TK, TK + 0.32); W.pow.position.copy(kp); W.pow.scale.setScalar(lerp(1.2, 3.4, easeOut(u))); W.pow.material.rotation = u * 0.6; W.pow.material.opacity = 1 - smooth(0.6, 1, u); }
  if (t >= TK) for (let i = 0; i < 12; i++) puffP(t, TK, 0.35, kp, v3((R1(i) - 0.7) * 5, (R1(i + 1) - 0.4) * 4, (R1(i + 2) - 0.5) * 3), 0.35, '#fff3d0');
  if (t >= TL) dust(t, TL, QLAND.clone().add(v3(1, 0.3, 0)), 22, 1.1, '#efe2c8', 6);
  W.stars.forEach((s, i) => { s.visible = t > TL + 0.15 && W.queen.root.visible; if (!s.visible) return; const hp = headP(W.queen); const a = t * 5 + i * Math.PI * 2 / W.stars.length; s.position.set(hp.x + Math.cos(a) * 1.0, hp.y + 0.6 + 0.15 * Math.sin(a * 2), hp.z + Math.sin(a) * 1.0); s.material.rotation = t * 4 + i; });
  W.pufs.begin(); for (const p of PF) W.pufs.add(...p); W.pufs.end();
  { const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = v3(1, 1, 1); for (let i = 0; i < W.petals.count; i++) { const x = sh.look.x + (((R1(i) * 40 + t * 1.1) % 40) - 20), y = 0.4 + ((R1(i + 1) * 12 - t * 0.5) % 12 + 12) % 12, z = sh.look.z - 10 + R1(i + 3) * 18; e.set(t * 2 + i, t * 1.3 + i * 2, i); M4.compose(v3(x, y + 0.3 * Math.sin(t + i), z), q.setFromEuler(e), sc); W.petals.setMatrixAt(i, M4); } W.petals.instanceMatrix.needsUpdate = true; }
  { const M4 = new THREE.Matrix4(); for (let i = 0; i < W.spray.count; i++) { const u = ((t * 0.9 + R1(i)) % 1), a = R1(i + 7) * 6.283, r = 0.6 + 3.2 * u; M4.makeTranslation(Math.cos(a) * r, 9.2 + 5.5 * u - 9 * u * u, -34 + Math.sin(a) * r); W.spray.setMatrixAt(i, M4); } W.spray.instanceMatrix.needsUpdate = true; }
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0;
  if (Math.round(tq * 60) === Math.round(TK * 60)) { im.uImpactMode.value = 0; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, kp, ctx.camera); }
  const afx = { focus: 0, streak: 0, impact: 0 };
  const fi = Math.round(tq * 60) - Math.round(TK * 60); if (fi === 1 || fi === 2) afx.impact = 1;
  for (const [a, d, s, cx, cy] of [[14.8, 0.5, 0.45, 0.55, 0.38], [16.22, 0.45, 0.4, 0.55, 0.38], [TK + 0.03, 0.55, 0.75, 0.42, 0.45], [TL, 0.35, 0.45, 0.3, 0.55]]) if (t > a && t < a + d && !afx.impact) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,250,235,0.55)', cx, cy, inner: 0.66 });
  if (t > TK + 0.05 && t < TL) Object.assign(afx, { streak: 0.7 * (1 - k01(t, TK + 0.05, TL)), angle: 0.25, streakColor: 'rgba(255,246,225,0.55)' });
  W.afx.set(t, afx);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0), shake = Math.max(sk(TK, 0.35, 0.7), sk(TL, 0.3, 0.45)); if (shake > 0) { const L = sh.look.clone(), d = sh.pos.distanceTo(L) * 0.012 * shake; L.x += noise1(tq * 23) * d; L.y += noise1(tq * 19 + 5) * d; sh = { ...sh, look: L }; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: s0[0] === 'end' || s0[0] === 'kick' ? 44 : 30, capT: t });
  return s0[0];
}

// ---------------- setup ----------------
function makeChar(id, sc, who, ph) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: sc, skin: { kid: '#2f6fe0', son: '#e2352e', queen: '#e8453c', mom: '#3a78e6' }[who] }); c.q = sc; c.who = who; c.ph = ph; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c;
}
function tearsFor(c) { const h = c.hedge; return [0, 1, 2, 3].map((i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: '#9fdcff', emissive: '#4fa8e8', emissiveIntensity: 0.5, roughness: 0.1 })); d.scale.y = 1.4; d.userData = { x: h.cx + (i % 2 ? 1 : -1) * h.hw * 0.42, y: h.cy + h.hh * 0.05, z: h.front + 0.05 }; c.neck.add(d); return d; }); }
function starTex(fill, stroke, n = 10, inner = 0.48, text = '') { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.translate(128, 128); g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, r = (i % 2 ? inner : 1) * 118 * (i % 2 ? 1 : 0.85 + 0.15 * R1(i)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 10; g.strokeStyle = stroke; g.stroke();
  if (text) { g.font = '900 64px ITTInter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#5a1a00'; g.strokeText(text, 0, 4); g.fillStyle = '#ffffff'; g.fillText(text, 0, 4); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
export async function setup() {
  ctx = await initStage('ep1005', { look: 'pro', avatars: Object.values(AV) });
  const { scene } = ctx; W.scene = scene; ctx.camera.far = 3000; ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); W.cv = v3(0, 5, 40);
  await loadAlti(['neutral', 'happy', 'smug', 'grin', 'laugh', 'shocked', 'surprised', 'sad', 'cry', 'nervous', 'angry', 'fury', 'skeptic', 'pain', 'dizzy', 'blink', 'trolle', 'superlol', 'Omg']);
  await loadPF(PF1005); U.skinGlow = 0.08;
  park(scene); picnic(scene, BL.x, BL.z);
  W.kid = makeChar(AV.kid, 0.7, 'kid', 0.1); W.son = makeChar(AV.son, 0.72, 'son', 0.6); W.queen = makeChar(AV.queen, 1.0, 'queen', 1.1); W.mom = makeChar(AV.mom, 1.0, 'mom', 1.7);
  hedgehogify(W.kid, { fur: '#2f6fe0', dark: '#2459c0', armsFur: true });
  hedgehogify(W.son, { fur: '#e2352e', dark: '#c0241f' });
  hedgehogify(W.queen, { fur: '#e8453c', dark: '#c8302a', female: true, quillLen: 1.15, crown: true, skirt: true, armsFur: true });
  hedgehogify(W.mom, { fur: '#3a78e6', dark: '#2a60c8', female: true, quillLen: 1.2, tiara: true, legsFur: true, lowerArmsFur: true });
  W.crownHomeP = W.queen.crown.position.clone(); W.crownHomeQ = W.queen.crown.quaternion.clone();
  W.tears = { kid: tearsFor(W.kid), mom: tearsFor(W.mom) };
  W.bottle = milkBottle(0.95); scene.add(W.bottle); W.slice = slice(0.75); scene.add(W.slice); W.qslice = slice(0.8); scene.add(W.qslice);
  W.pufs = puff(scene, 300);
  W.pow = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex('#ffd23a', '#ff7a1a', 12, 0.5, 'POW!'), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); W.pow.renderOrder = 10; scene.add(W.pow);
  W.stars = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex('#ffe23a', '#c07a00', 5, 0.45), transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(0.55); scene.add(s); return s; });
  { const pg = new THREE.CircleGeometry(0.09, 6); pg.scale(1.3, 0.8, 1); W.petals = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#ffc2d6', emissive: '#ff9ab8', emissiveIntensity: 0.25, side: THREE.DoubleSide, roughness: 0.7 }), 90); W.petals.frustumCulled = false; W.petals.userData.noAO = true; scene.add(W.petals); }
  { W.spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshStandardMaterial({ color: '#e6f6ff', emissive: '#9fd8ff', emissiveIntensity: 0.35, roughness: 0.1 }), 160); W.spray.frustumCulled = false; W.spray.userData.noAO = true; scene.add(W.spray); }
  { const rim = new THREE.DirectionalLight('#ffd9a8', qn('rim', 0.8)); rim.position.set(30, 40, -90); scene.add(rim, rim.target); const bn = new THREE.DirectionalLight('#ffb98a', qn('bn', 0.35)); bn.position.set(-20, -4, 60); scene.add(bn, bn.target); }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact); if (ctx.pro) ctx.pro.shutter = 0; W.afx = installActionFX(ctx);
  { const st = document.createElement('style'); st.textContent = '#cap { top: 1430px !important; } #cap .pbox { background: #7b2ff2; color: #ffffff; padding: 0 0.14em; border-radius: 0.14em; -webkit-text-stroke: 0; box-shadow: 0 6px 0 rgba(40,0,90,0.45); }'; document.head.appendChild(st); }
  return expose(ctx, renderAt, 13.0, {});
}
