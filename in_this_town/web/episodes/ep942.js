// ep942: remake of Zack D. Films' "How To Free A Tractor Stuck In Mud" (YouTube RBvYNSXb3-Y, 23.6 s, 9:16) on its own audio.
// A red utility tractor (engine/tractor942.js) is stuck in the mud on a field track: a rope tied through the rear rim, a filled
// sack on the other end, the driver shifts into reverse, the spinning wheel winds the rope in, drags the sack under the tyre and
// the tractor backs out. Warm low sun, vivid and clear; render --samples 1; pure in t.   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { rs, lookAtP, reach, measure, legs, kneel, face, side } from '../engine/rig953.js';
import * as K from '../engine/tractor942.js';

const { M, RR, RX, SINK, H, std } = K;
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const HP = Math.PI / 2, PI = Math.PI;
const k01 = (t, a, b) => clamp((t - a) / (b - a)), ez = (t, a, b) => easeInOut(k01(t, a, b));
const WX = -RX * M;                          // the hero (left rear) wheel's x
const D0 = 3.6;                              // metres of rope on the ground from the tyre to the sack
const T_SPIN = 12.85, T_ARR = 17.9;          // the wheel starts to spin; the sack reaches the tyre

// ---- light: a warm low sun from the front-left, warm bounce, a gentle cool sky
const ENV = { ...DAY, ...P({ top: '#3d86d8', horizon: '#cfe2ee', haze: '#d8e4e6', sunColor: '#ffd29a', hemiSky: '#d6e4f4', hemiGround: '#a07850' }),
  sunDir: v3(-0.62, 0.42, -0.55), sunI: qn('sun', 2.9), sunDisc: 0, hemiI: qn('hem', 0.85), amb: 0.08, envI: 0.4, exposure: qn('ex', 1.05), bloom: 0, vig: 0,
  saturation: qn('sat', 1.12), contrast: qn('con', 1.05), clarity: 0.3, bounce: 0.3, fogNear: 260, fogFar: 1500, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the wheel's spin (rad; + = reverse) and the tractor's backing (world z of the rear axle)
const spin = (t) => { if (t < T_SPIN) return 0; const u = t - T_SPIN; return u < 0.5 ? 1.55 * u * u : 1.55 * (u - 0.25); };
const tzAt = (t) => lerp(0, 0.42 * M, ez(t, 18.7, 21.2)) + lerp(0, 3.4 * M, ez(t, 21.45, 23.9));
// the rope: knot's angle on the wheel (0 = rear, + up); departs the tread at PE toward the sack
const PK0 = HP - 0.35, PE = -HP + 0.22;
const consumed = (t) => { const pk = PK0 - spin(t); return clamp(RR * (PE - pk), 0, D0 + 0.55); };   // metres wound in
// the sack's z (world) and how far it is squashed under the tyre
function sackAt(t) {
  const tz = tzAt(t), c = consumed(t), z = tz + (0.25 + D0 - Math.min(c, D0)) * M - Math.max(0, c - D0) * M * 0.9;
  const zf = Math.min(z, tz + 0.25 * M + D0 * M), q = t < T_ARR ? 0 : k01(t, T_ARR, T_ARR + 0.9);
  return { z: t >= T_ARR + 0.9 ? 0.05 * M : zf, sq: q };
}

// ---- characters
const at = (c, p, yaw = 0) => { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.yaw = yaw; c.root.updateMatrixWorld(true); };
const rest = (c) => { for (const s of [0, 1]) c.arms[s].rotation.z = 0.12 * c.sx[s]; };
const walk = (c, t, cad = 9, amp = 0.55) => { const ph = t * cad; legs(c, ph, amp); const k = Math.sin(ph); c.arms[0].rotation.x = -k * amp * 0.7; c.arms[1].rotation.x = k * amp * 0.7; };
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
// bent over at the hips with knees bent (tying, picking up): pitch the torso, crouch the legs
const stoop = (c, pitch, crouch) => { legs(c, 0, 0, crouch); c.torso.rotation.x = pitch; c.root.updateMatrixWorld(true); };
function seat(c, p, yaw) { at(c, v3(p.x, p.y - c.m.hip + 0.12, p.z), yaw); for (const i of [0, 1]) { c.legs[i].rotation.x = -1.45; c.knee[i].rotation.x = 1.5; } c.root.updateMatrixWorld(true); }

// ---- the world point of the hero wheel at angle phi (material), radius r (m), axial offset ax (m, + = outward)
function wpt(phi, r, ax = 0) { const w = W.tr.rl; w.updateMatrixWorld(true); return w.localToWorld(v3(-ax, r * Math.sin(phi), r * Math.cos(phi))); }
function wheelC() { return W.tr.rl.getWorldPosition(v3()); }

// the rope from the knot round the tread and out along the ground to the sack (or into the hands)
function ropePath(t, o = {}) {
  const th = spin(t), pk = PK0 - th, P = [];
  // the knot on the rim's outer ring, then out over the sidewall onto the tread
  P.push(wpt(pk + 0.08, RR * 0.6 * 1.02, 0.02), wpt(pk, RR * 0.66, 0.1), wpt(pk - 0.03, RR * 0.86, 0.12), wpt(pk - 0.08, RR + 0.045, 0.13));
  if (o.loose) return P.concat(o.loose);
  // the wrap: from the knot's angle to the departure, a gentle helix so the turns don't cross
  const a0 = pk - 0.08, a1 = PE, n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.12));
  for (let i = 1; i <= n; i++) { const a = lerp(a0, a1, i / n), turn = Math.abs(a - a1) / (2 * PI); P.push(wpt(a, RR + 0.045 + 0.03 * turn, 0.13 - 0.08 * Math.min(1, turn))); }
  return P;
}
function groundRope(a, b, sag, n = 14) { const P = []; for (let i = 1; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y = Math.max(lerp(a.y, b.y, u) - sag * Math.sin(u * PI), groundY(p.x, p.z) + 0.1); if (sag < 0) p.x += -sag * Math.sin(u * PI) * 1.5; P.push(p); } return P; }
function groundY(x, z) { const d = Math.hypot(x - WX, z), mud = -0.2 - 0.05; return d < 4.5 ? mud * clamp(1.4 - d / 4.5) + 0.0 : 0.02; }

// ---- the shots: [name, t0, fn(t) -> camera]
const cam = (t, ks) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1] || a, k = b === a ? 0 : ez(t, a[0], b[0]), q = (j, d = 0) => lerp(a[j] ?? d, b[j] ?? d, k); return { pos: v3(q(1), q(2), q(3)), look: v3(q(4), q(5), q(6)), fov: q(7, 50), roll: q(8, 0) }; };

function base(t) {
  const tz = tzAt(t), s = sackAt(t);
  W.tr.T.position.set(0, -SINK * M * 0.5, tz); W.tr.T.rotation.z = SINK / (2 * RX);
  // riding up onto the sack
  const ride = t > T_ARR ? Math.max(0, 1 - Math.abs((s.z - tz) / (0.55 * M))) * smooth(T_ARR + 0.2, T_ARR + 0.9, t) * (1 - smooth(21.5, 22.3, t)) : 0;
  W.tr.T.position.y += ride * 0.18 * M; W.tr.T.rotation.z -= ride * 0.11;
  const th = spin(t), roll = (tz / M) / RR; W.tr.rl.userData.spin.rotation.x = th; W.tr.rr.userData.spin.rotation.x = roll + (t > T_SPIN ? th * 0.12 : 0); W.tr.fl.userData.spin.rotation.x = (tz / M) / K.FR; W.tr.fr.userData.spin.rotation.x = (tz / M) / K.FR;
  W.tr.T.updateMatrixWorld(true);
  // the sack: lying behind the wheel, pulled in, then pressed under the tyre
  const sk = W.sack; sk.visible = true; sk.position.set(WX + 0.15, groundY(WX, s.z) + 0.02, s.z); sk.rotation.y = -0.2; const sq = s.sq; sk.userData.sq.scale.set(1 + 0.3 * sq, 1 - 0.68 * sq, 1 + 0.4 * sq); sk.userData.sq.rotation.x = (t > 14.6 && t < T_ARR ? 0.05 * Math.sin(t * 13) : 0);
  W.band.visible = t >= 6.9; W.green = 0;
  return { tz, s };
}

// rope down to the sack along the ground from the departure point; o.mid = a hand point it runs through
function ropeToSack(t, P, o = {}) {
  const last = P[P.length - 1], s = W.sack, top = s.localToWorld(v3(0.05, 1.12 - 0.5 * sackAt(t).sq, 0)), tie = s.localToWorld(v3(0.0, 0.96, -0.1));
  const out = [...P]; const grd = v3(last.x, Math.max(groundY(last.x, last.z + 0.4) + 0.1, last.y - 0.4), last.z + 0.6);
  if (o.mid) { out.push(grd); out.push(...groundRope(grd, o.mid, o.slack ?? 0.6, 8)); out.push(...groundRope(o.mid, top, o.slack2 ?? 0.8, 8)); }
  else { out.push(grd); out.push(...groundRope(grd, v3(top.x, groundY(top.x, top.z - 1) + 0.15, top.z - 0.9 * M * 0.42), o.slack ?? 0)); out.push(top); }
  out.push(tie); return out;
}

// camera by target: [t, tx, ty, tz, dist, az (deg, 0 = from +z / the tractor's rear, 90 = from +x), el (deg), fov, roll]
const camO = (t, ks) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1] || a, k = b === a ? 0 : ez(t, a[0], b[0]), q = (j, d = 0) => lerp(a[j] ?? d, b[j] ?? d, k);
  const tg = v3(q(1), q(2), q(3)), d = q(4), az = q(5) * PI / 180, el = q(6) * PI / 180; return { pos: tg.clone().add(v3(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d)), look: tg, fov: q(7, 50), roll: q(8, 0) }; };
const manRope = (c) => handOf(c, 0).lerp(handOf(c, 1), 0.5);
const SH = [
  ['tie', 0, (t) => { base(t); const c = W.man; at(c, v3(WX - 0.9, 0.02, 3.6), PI - 0.35); stoop(c, 0.95, 0.35); face(c, 'focused', t);
    const ring = wpt(PK0 + 0.08, RR * 0.6 * 1.02, 0.05), hole = wpt(PK0 + 0.5, RR * 0.6 * 0.62, 0.0), k = k01(t, 0.2, 2.4), wob = Math.sin(t * 8) * (1 - k);
    reach(c, 0, ring.clone().add(v3(-0.15, 0.45 + 0.15 * wob, 0.35)), v3(0.3, -1, 0.3)); reach(c, 1, hole.clone().lerp(ring, 0.4).add(v3(-0.3, 0.15 - 0.15 * wob, 0.1)), v3(0.3, -1, -0.3)); lookAtP(c, ring, 0.9);
    const hd = handOf(c, 1), tail = [hd.clone().add(v3(-0.5, -1.4, 0.4)), v3(WX - 2.2, 0.2, 2.6), v3(WX - 0.6, 0.15, 6.5), v3(WX + 0.15, 0.15, 10.5)];
    W.rope.set(k < 1 ? [hole, ring, hd, ...tail] : [...ropePath(t, { loose: [] }), ...tail]);
    return t < 2.05 ? camO(t, [[0, ring.x - 0.2, ring.y - 0.4, ring.z + 0.2, 6.0, -88, -12, 52, -0.8], [2.05, ring.x - 0.2, ring.y - 0.2, ring.z + 0.2, 5.4, -92, -6, 52, -0.3]])
      : camO(t, [[2.05, ring.x - 0.2, ring.y + 0.3, ring.z, 6.0, -125, -6, 50, 0.1], [4.0, ring.x - 0.2, ring.y + 0.3, ring.z, 5.2, -120, -2, 50, 0.06]]); }],
  ['stuck', 4.0, (t) => { base(t); W.man.root.visible = false; W.rope.set(ropeToSack(t, ropePath(t), { slack: 0.15 })); const wc = wheelC();
    return camO(t, [[4.0, wc.x, wc.y - 0.6, wc.z + 0.6, 8.5, -70, 12, 50, 0], [5.0, wc.x, wc.y - 0.8, wc.z + 1.0, 11.0, -62, 18, 50, 0]]); }],
  ['trail', 5.0, (t) => { base(t); const c = W.man, sz = W.sack.position.z; at(c, v3(WX + 2.6, 0.02, sz + 0.4), -HP - 0.2); rest(c); face(c, 'neutral', t); W.rope.set(ropeToSack(t, ropePath(t), { slack: 0.15 }));
    return camO(t, [[5.0, WX + 0.1, 0.4, 3.2, 7.0, 15, 42, 50, 0], [5.6, WX + 0.2, 0.6, sz - 4, 8.0, 12, 34, 50, 0], [6.0, WX + 0.3, 1.2, sz - 0.5, 10, 20, 24, 50, 0]]); }],
  ['sack', 6.0, (t) => { base(t); const c = W.man, sk = W.sack, sz = sk.position.z; at(c, v3(WX + 2.4, 0.02, sz + 0.2), -HP - 0.1); stoop(c, 0.8, 0.55); face(c, 'focused', t);
    const top = sk.localToWorld(v3(0, 1.05, 0)), wob = Math.sin(t * 9); reach(c, 0, top.clone().add(v3(0.5, 0.15 + 0.15 * wob, 0.5)), v3(0, -1, 0.3)); reach(c, 1, top.clone().add(v3(0.5, 0.1 - 0.15 * wob, -0.5)), v3(0, -1, -0.3)); lookAtP(c, top, 0.8);
    W.green = t >= 7.2 ? 1 : 0; W.band.visible = t >= 6.6; W.rope.set(ropeToSack(t, ropePath(t), { slack: 0.15 }));
    return camO(t, [[6.0, WX + 1.0, 2.0, sz - 0.4, 12.5, -35, 20, 50, 0], [8.0, WX + 1.0, 2.0, sz - 0.4, 11.5, -32, 20, 50, 0]]); }],
  ['walk', 8.0, (t) => { base(t); const c = W.man, sz = W.sack.position.z;
    if (t < 8.45) { const z = lerp(sz - 1.0, sz - 3.0, k01(t, 8.0, 8.45)); at(c, v3(WX + 1.2, 0.02, z), PI); walk(c, t, 8, 0.45); face(c, 'neutral', t); reach(c, 0, side(c, 0, 0.5, 2.0, 0.6)); reach(c, 1, side(c, 1, 0.5, 2.0, 0.9)); }
    else if (t < 9.0) { const z = lerp(9.6, 8.6, k01(t, 8.45, 8.85)); at(c, v3(WX + 1.1, 0.02, z), PI + 0.2); stoop(c, lerp(0.2, 1.0, k01(t, 8.45, 8.85)), lerp(0, 0.5, k01(t, 8.45, 8.85))); face(c, 'focused', t); reach(c, 0, side(c, 0, 0.45, lerp(2.0, 0.9, k01(t, 8.45, 8.85)), 1.4)); reach(c, 1, side(c, 1, 0.4, lerp(2.0, 0.9, k01(t, 8.45, 8.85)), 1.7)); }
    else { at(c, v3(WX + 1.1, 0.02, 8.6), PI + 0.2); stoop(c, lerp(1.0, 0.35, k01(t, 9.0, 9.4)), lerp(0.5, 0.15, k01(t, 9.0, 9.4))); face(c, 'focused', t); reach(c, 0, side(c, 0, 0.45, lerp(0.9, 3.0, k01(t, 9.0, 9.4)), 1.2)); reach(c, 1, side(c, 1, 0.4, lerp(0.9, 2.9, k01(t, 9.0, 9.4)), 1.6)); }
    W.rope.set(ropeToSack(t, ropePath(t), { mid: manRope(c), slack: t < 9.2 ? 0.25 : 0, slack2: t < 9.2 ? 0.5 : 0.1 }));
    return t < 8.45 ? camO(t, [[8.0, WX + 1.2, 3.4, sz - 1.4, 8.5, 10, 14, 50, 0], [8.45, WX + 1.2, 3.4, sz - 3.0, 8.5, 10, 14, 50, 0]])
      : t < 9.0 ? camO(t, [[8.45, WX + 0.5, 2.8, 5.0, 20, 58, 10, 50, 0], [9.0, WX + 0.5, 2.8, 5.0, 19, 55, 10, 50, 0]])
        : camO(t, [[9.0, WX + 1.1, 3.0, 8.4, 6.8, 170, 2, 52, 0], [10.0, WX + 1.1, 3.4, 8.4, 6.6, 165, 4, 52, 0]]); }],
  ['cab', 10.0, (t) => { base(t); const c = W.man; at(c, v3(WX + 1.1, 0.02, 8.6), PI + 0.2); stoop(c, 0.35, 0.15); reach(c, 0, side(c, 0, 0.45, 3.0, 1.2)); reach(c, 1, side(c, 1, 0.4, 2.9, 1.6)); face(c, 'focused', t);
    W.rope.set(ropeToSack(t, ropePath(t), { mid: manRope(c), slack: 0, slack2: 0.1 }));
    const lk = W.tr.lever, k = ez(t, 11.0, 11.7); lk.rotation.x = lerp(-0.12, 0.45, k); W.tr.T.updateMatrixWorld(true); const knob = lk.localToWorld(v3(0, 0.63, 0)); driver(t, t > 10.35 ? knob : null);
    if (t >= 10.8) W.arrowAt = { p: knob.clone().add(v3(0.5, -1.15, 0.2)), g: ez(t, 10.85, 11.6) };
    const dh = W.drv.head.getWorldPosition(v3());
    return t < 10.4 ? { pos: v3(-3.6, 6.6, -1.4), look: W.man.head.getWorldPosition(v3()).add(v3(0, -1.2, 0)), fov: 46, roll: 0 }
      : t < 10.8 ? camO(t, [[10.4, dh.x, dh.y - 1.2, dh.z, 8.0, 150, 8, 50, 0], [10.8, dh.x, dh.y - 1.4, dh.z, 7.2, 145, 10, 50, 0]])
        : camO(t, [[10.8, knob.x, knob.y - 0.7, knob.z, 4.2, 110, 22, 50, 0], [12.0, knob.x, knob.y - 0.7, knob.z, 3.9, 108, 22, 50, 0]]); }],
  ['whip', 12.0, (t) => { base(t); const c = W.man, wc = wheelC(); driver(t, null);
    at(c, v3(WX + 1.8, 0.02, 8.4), PI + 0.45); stoop(c, 0.3, 0.12); reach(c, 0, side(c, 0, 0.4, 3.0, 1.2)); reach(c, 1, side(c, 1, 0.35, 2.9, 1.6)); face(c, 'focused', t);
    W.rope.set(ropeToSack(t, ropePath(t), { mid: manRope(c), slack: 0, slack2: 0.1 }));
    for (let i = 0; i < 22; i++) { const u = ((t - T_SPIN) * 1.7 + H(i)) % 1; if (t > T_SPIN + 0.15) W.mud.push([wc.x - 0.3 + (H(i + 1) - 0.5) * 1.4, 0.3 + u * 3.2 - u * u * 3.0, wc.z - 2.0 - u * 3.6, 0.1 + 0.08 * H(i + 2), i]); }
    return t < 12.8 ? camO(t, [[12.0, wc.x + 0.6, 6.2, wc.z - 1.2, 6, -150, 15, 50, 0], [12.4, wc.x + 0.4, 4.0, wc.z - 0.6, 7.5, -135, 10, 52, -0.12], [12.8, wc.x, 1.6, wc.z + 0.6, 8.0, -128, 8, 54, 0]])
      : camO(t, [[12.8, wc.x, 1.6, wc.z + 0.6, 8.0, -128, 8, 54, 0], [14.45, wc.x, 1.6, wc.z + 0.9, 7.4, -122, 8, 54, 0]]); }],
  ['drag', 14.45, (t) => { base(t); const c = W.man, s = W.sack; driver(t, null); const sz = s.position.z; let hand = null;
    if (t < 16.8) { const z = Math.max(5.4, sz - 6.0); at(c, v3(WX + 1.5, 0.02, z), PI + 0.25); walk(c, t, 5, 0.25 * clamp((t - 14.6) * 2)); c.torso.rotation.x = 0.3; reach(c, 0, side(c, 0, 0.35, 2.7, 1.3)); reach(c, 1, side(c, 1, 0.3, 2.5, 1.7)); hand = manRope(c); face(c, 'focused', t); }
    else { const k = ez(t, 16.8, 17.5), z0 = Math.max(5.4, sackAt(16.8).z - 6.0); at(c, v3(WX + 1.9 + 1.4 * k, 0.02, lerp(z0, z0 + 1.6, k)), PI + 0.3 + 0.5 * k); legs(c, t * 8, 0.3 * (1 - k)); rest(c); reach(c, 0, side(c, 0, 0.9, lerp(2.7, 3.4, k), 0.8)); reach(c, 1, side(c, 1, 0.9, lerp(2.5, 3.4, k), 0.8)); face(c, 'surprised', t); }
    W.rope.set(ropeToSack(t, ropePath(t), hand ? { mid: hand, slack: 0, slack2: 0.05 } : { slack: 0 })); const mh = W.man.head.getWorldPosition(v3());
    return t < 14.62 ? camO(t, [[14.45, mh.x, mh.y - 1.6, mh.z, 6, 120, 5, 50, 0], [14.62, mh.x, mh.y - 1.6, mh.z, 6, 118, 5, 50, 0]])
      : camO(t, [[14.62, WX + 0.8, 2.6, sz - 2.5, 10.5, -35, 9, 50, 0], [16.2, WX + 0.8, 2.6, sz - 2.5, 10.0, -33, 9, 50, 0], [17.6, WX + 0.8, 2.4, sz - 2.2, 10.0, -32, 9, 50, 0]]); }],
  ['under', 17.6, (t) => { base(t); driver(t, null); W.man.root.visible = false; W.rope.set(ropeToSack(t, ropePath(t), { slack: 0 })); const wc = wheelC();
    if (t > 18.6) for (let i = 0; i < 18; i++) { const u = ((t - 18.6) * 1.5 + H(i)) % 1; W.mud.push([wc.x + (H(i + 1) - 0.5) * 1.6, 0.2 + u * 2.0 - u * u * 1.9, wc.z - 1.8 - u * 2.6, 0.09 + 0.06 * H(i + 2), i]); }
    return t < 19.0 ? camO(t, [[17.6, wc.x + 0.2, 1.8, wc.z + 1.6, 9.0, 8, 5, 50, 0], [19.0, wc.x + 0.2, 1.8, wc.z + 1.8, 8.2, 8, 5, 50, 0]])
      : camO(t, [[19.0, wc.x, 1.6, wc.z + 1.6, 10.5, -38, 8, 50, 0], [21.4, wc.x, 1.6, wc.z + 1.6, 9.8, -40, 8, 50, 0]]); }],
  ['out', 21.4, (t) => { const { tz } = base(t); driver(t, null); const c = W.man; at(c, v3(WX + 2.2, 0.02, -10.5), 0.15); rest(c); face(c, 'neutral', t); lookAtP(c, v3(WX, 4, tz), 0.5);
    W.rope.set(ropeToSack(t, ropePath(t), { slack: 0 })); const mh = W.man.head.getWorldPosition(v3());
    return t < 22.0 ? camO(t, [[21.4, mh.x, mh.y - 2.6, mh.z, 10, 200, 8, 50, 0], [22.0, mh.x, mh.y - 2.6, mh.z, 9.6, 200, 8, 50, 0]])
      : camO(t, [[22.0, WX + 2.0, 3.6, -4.0, 27, -165, 5, 42, 0], [23.7, WX + 2.0, 3.8, -3.0, 28, -165, 6, 42, 0]]); }],
];

// the driver: seated in the cab, hands on the wheel, the right hand to the lever (knob) when given
function driver(t, knob) {
  const d = W.drv; W.tr.T.updateMatrixWorld(true); const seatP = W.tr.body.localToWorld(v3(0, W.tr.CB.y0 + 0.4, 0.1)); seat(d, seatP, PI); face(d, 'neutral', t);
  const sw = W.tr.steer; reach(d, 0, sw.localToWorld(v3(0.16, 0, 0)), v3(0, -1, 0)); if (knob) reach(d, 1, knob.clone().add(v3(0, 0.12, 0)), v3(0.4, -1, 0)); else reach(d, 1, sw.localToWorld(v3(-0.16, 0, 0)), v3(0, -1, 0));
  if (knob) lookAtP(d, knob, 0.5);
}

function resetFrame() { for (const c of [W.man, W.drv]) c.root.visible = false; W.arrow.visible = false; W.arrowAt = null; W.mud = []; }

function renderAt(t) {
  let si = 0; SH.forEach((s, i) => { if (t >= s[1] - 1e-6) si = i; }); const s0 = SH[si];
  resetFrame(); if (!W.drv.root.visible) driver(t, null); let cm = s0[2](t);
  // the sack's green "this one" highlight
  W.sack.userData.mat.emissive.set(W.green ? '#2fd84a' : '#000000'); W.sack.userData.mat.emissiveIntensity = W.green ? 0.55 : 0; W.sack.userData.mat.color.set(W.green ? '#9cf27a' : '#ffffff');
  if (t >= 19.6 && t < 20.4) { W.sack.userData.mat.emissive.set('#2fd84a'); W.sack.userData.mat.emissiveIntensity = 0.6; W.sack.userData.mat.color.set('#9cf27a'); }
  W.clods.set([...W.fixed, ...W.mud]);
  if (W.arrowAt) { const a = W.arrow; a.visible = true; a.position.copy(W.arrowAt.p); a.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(cm.pos, cm.look, v3(0, 1, 0))); a.rotateZ(PI + 0.2); a.scale.set(lerp(0.15, 1.2, W.arrowAt.g), 0.9, 1); a.translateX(-0.4 * lerp(0.15, 1.2, W.arrowAt.g)); }
  let sh = { name: s0[0], ...cm }; { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50, roll: 0 }; } }
  applyEnv(ctx, ENV);
  W.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: 26, capT: t });
  return s0[0];
}

// ---- setup
function makeChar(id, q = 1.2) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: q }); c.q = q; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c;
}
function dress(c, cloth, pants, shoe) { c.root.updateMatrixWorld(true); const ranked = (grp) => { const l = []; grp.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); l.push([o, (bb.min.y + bb.max.y) / 2]); } }); return l.sort((x, y) => y[1] - x[1]).map((x) => x[0]); }; const inAny = (o, gs) => gs.some((g) => g.getObjectById(o.id)); c.torso.traverse((o) => { if (o.isMesh && !inAny(o, [c.neck, ...c.arms, ...c.legs])) o.material = cloth; }); c.hips.traverse((o) => { if (o.isMesh && !inAny(o, [c.neck, c.torso, ...c.arms, ...c.legs])) o.material = pants; }); c.arms.forEach((a) => { const l = ranked(a); l.forEach((o, i) => { if (i < l.length - (c.full ? 1 : 2)) o.material = cloth; }); }); c.legs.forEach((g) => { const l = ranked(g); l.forEach((o, i) => { o.material = i === l.length - 1 ? shoe : pants; }); }); }

export async function setup() {
  ctx = await initStage('ep942', { look: 'pro', avatars: ['farm_jake', 'farm_daniel'] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.08; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '62px', top: '1468px', webkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 4px 0 rgba(0,0,0,0.35)', letterSpacing: '0px', fontWeight: '900', color: '#ffffff', lineHeight: '1.1' }); ctx.capFade = false;
  await loadAlti(['neutral', 'focused', 'surprised', 'happy', 'blink']);
  U.skinGlow = 0.1;
  W.tr = K.tractor(scene); W.fld = K.field(scene, v3(WX, 0, 0)); K.clouds(scene);
  W.sack = K.sack(scene); W.sack.scale.setScalar(M * 0.5);
  W.band = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.07, 10, 48), std('#e2c27a', { map: K.ropeTex(), roughness: 0.85 })); W.band.rotation.y = HP; W.band.scale.set(1, 0.72, 0.82); W.band.position.set(0.05, 0.47, 0); W.band.castShadow = true; W.sack.userData.sq.add(W.band);
  W.rope = K.rope(scene); W.clods = K.clods(scene, 260); W.arrow = K.arrowMesh(scene);
  // mud thrown round the stuck wheel (fixed), a heap at the tyre's rear
  W.fixed = []; for (let i = 0; i < 120; i++) { const a = H(i) * PI * 2, r = 1.6 + H(i + 1) * 3.2, x = WX + Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 1.5; if (Math.abs(x - WX) < 0.9 && Math.abs(z) < 2.6) continue; W.fixed.push([x, groundY(x, z) + 0.02, z, 0.07 + H(i + 2) * 0.16, i]); }
  for (let i = 0; i < 40; i++) { const x = WX + (H(i + 50) - 0.5) * 1.6, z = 2.2 + H(i + 51) * 1.6; W.fixed.push([x, groundY(x, z) + 0.05, z, 0.1 + H(i + 52) * 0.14, i]); }
  W.mud = [];
  // the man: teal tee, light jeans, red sneakers; the driver: a yellow work jacket
  W.man = makeChar('farm_jake'); dress(W.man, std('#2c4a4c', { roughness: 0.9 }), std('#8aa8c4', { roughness: 0.85 }), std('#c8202a', { roughness: 0.6 }));
  W.drv = makeChar('farm_daniel'); W.drv.full = 1; dress(W.drv, std('#e2b02c', { roughness: 0.7 }), std('#d8a428', { roughness: 0.75 }), std('#3a2a20'));
  { const fill = new THREE.DirectionalLight('#ffbf8a', qn('bn', 0.4)); fill.position.set(60, 10, 80); scene.add(fill, fill.target); const rim = new THREE.DirectionalLight('#fff0dc', qn('rim', 0.6)); rim.position.set(40, 50, 120); scene.add(rim, rim.target); }
  if (ctx.pro) ctx.pro.shutter = 0;
  console.warn('ep942 man', JSON.stringify(W.man.m), JSON.stringify(W.man.J));
  return expose(ctx, renderAt, 13.5, {});
}
