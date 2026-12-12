// ep1025 "How a Log Becomes a Raft": a beat-for-beat remake of YouTube Short yw_E9dojmwk (HowItsBuilt, 63.44 s, 9:16) on its ORIGINAL
// audio, unchanged (tools/ep1025/mkep.py: one-word captions mid-frame, as the Short has them; the part labels are drawn here).
// 0 he shoves a log off the beach | 1.5 sits on it ("you have a raft", smug) | 3.26 it rolls and throws him off (impact frame, splash)
// | 5.1 more logs drop in side by side | 7.4 the waves pull them apart | 9.0 back together, roped | 10.42 "Log by log, this is the lashing"
// (mono, LASHING) | 13.3 the logs twist | 14.9 two crossbeams drop on (16.56 CROSSBEAMS, mono) | 18.04 waves wash over, he sits in the water
// | 21.5 the raised deck, pole by pole | 24.0 the current spins him away | 26.4 the steering oar (28.92 STEERING OAR, mono) | 30.9 slow drift
// | 33.0 the mast rises, the sail drops | 35.26 the wind fills it (speed lines) | 36.5 SQUARE SAIL (mono) | 38.3 pushed sideways | 40.76
// the daggerboards go down (43.62 DAGGERBOARDS, mono) | 45.3 the sun burns down | 47.3 the hut of leaves | 49.62 rope rubbing through
// | 51.9 a groove cut into each log, the rope lies in it | 55.42 1947: six men sail it across the Pacific | 59.46 101 days | 61.42
// "That's how it's built" (troll face).
// Sets: the beach (engine/isles.js makeIsland + palms), the sea (engine/alca1021.js sea), the raft (engine/raft1025.js). Pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (world metres)  ?rcam=... (raft-local metres)  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { softTex } from '../engine/toaster769.js';
import { makeIsland, palms, scatter, rockGeo, bushGeo, palmTime } from '../engine/isles.js';
import { sea as makeSea } from '../engine/alca1021.js';
import { gulls as makeGulls } from '../engine/skiff821.js';
import * as RF from '../engine/raft1025.js';

const { LOG_Y, LOG_TOP, DECK, MAST, OAR, BOARDS, HUT, ROPE_Z, BEAM_Z, BEAM_Y, logX } = RF;
const S = 3.4, M = (x, y, z) => v3(x * S, y * S, z * S), PI = Math.PI;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1025', qn = (k, d) => +(Q.get(k) ?? d);
// warm light: an amber afternoon sun key, a soft sky fill, cream highlights (memory threejs-no-ghosting-vivid); a vivid tropical sea
const BASE = { ...DAY, ...P({ top: '#2f7fd8', horizon: '#ffe4c2', haze: '#d6e4ee', sunColor: '#ffbf7a', hemiSky: '#ffe2c0', hemiGround: '#a07a4c' }),
  sunDir: v3(0.5, 0.55, 0.67), sunI: qn('sun', 2.6), hemiI: qn('hemi', 0.8), amb: 0.12, envI: 0.45, bounce: 0.35, exposure: qn('ex', 0.92),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.16), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 900, fogFar: 5200, stars: 0, moon: 0, win: 0, lamp: 0 };
const HOT = { ...BASE, ...P({ sunColor: '#ffa860', horizon: '#ffd2a0', hemiSky: '#ffd8b0' }), sunDir: v3(0.15, 0.85, 0.5), sunI: 2.9, sunDisc: 1.6, sunSize: 1.6, exposure: 0.95 };

// ---------------- rig helpers (the ep1021 set; bpm / IK in world space, the bodies ride in W.ride) ----------------
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
const pulse = (a, b, c, d, t) => ease(a, b, t) * (1 - ease(c, d, t));
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(c.K); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.neck.rotation.order = 'YXZ'; c.root.visible = false; }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A0 = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A0 - B) + 0.02 * sc, A0 + B - 0.004 * sc);
  const al = Math.acos(clamp((A0 * A0 + d * d - B * B) / (2 * A0 * d), -1, 1)), phi = PI - Math.acos(clamp((A0 * A0 + B * B - d * d) / (2 * A0 * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, (joint.sgn ?? -1) * phi, k);
}
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
const arm = (c, sd, T0, pole = v3(0, -1, 0), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
// a point relative to the body (metres: r to its right, u up, f forward), in WORLD space
const bpm = (c, r, u, f) => { const y = c.root.rotation.y; const p = c.root.position.clone().addScaledVector(rgt(y), r * S).addScaledVector(fwd(y), f * S).add(v3(0, u * S, 0)); c.root.parent.updateMatrixWorld(true); return c.root.parent.localToWorld(p); };
const rw = (x, y, z) => { W.ride.updateMatrixWorld(true); return W.ride.localToWorld(M(x, y, z)); };   // raft-local metres -> world
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.2; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.2; c.arms[0].rotation.x = -p * amp * 0.8; c.arms[1].rotation.x = p * amp * 0.8; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.9; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.07 + s; c.arms[1].rotation.z = -0.07 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
function sitOn(c, x, seatY, z, yaw, t, ph = 0) {   // thighs flat, shins down, the seat under the hips (ride-local metres)
  place(c, x, 0, z, yaw); const k = c.K;
  for (const i of [0, 1]) { c.legs[i].rotation.x = -1.48; c.knee[i].rotation.x = 1.42; c.legs[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.06; }
  c.root.position.y = seatY * S + 0.03 * S - c.hipY * k;
  c.root.position.addScaledVector(fwd(yaw), -c.J.thigh * k * 0.62);
  idle(c, t, ph); c.root.updateMatrixWorld(true);
}
function sitFlat(c, x, seatY, z, yaw, t, ph = 0) {   // on the deck, legs out in front
  place(c, x, 0, z, yaw); const k = c.K;
  for (const i of [0, 1]) { c.legs[i].rotation.x = -1.55; c.knee[i].rotation.x = 0.04; c.legs[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.1; }
  c.root.position.y = seatY * S + 0.13 * S - c.hipY * k;
  idle(c, t, ph); c.root.updateMatrixWorld(true);
}
function face(c, name, t, o = {}) { if (!c.alti) return; c.setFace(name, { blink: o.closed ? true : blinkAt(t, o.ph ?? 0.3) }); }
const handP = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.92, 0)); };

// ---------------- the cast ----------------
const CAST = [
  { k: 'hero', av: 'farm_ep30_boy', h: 1.78, shirt: '#ff7418', pants: '#2a3550', skin: '#e8b48c', alti: true },
  { k: 'm1', av: 'farm_omar', h: 1.8, shirt: '#e9e2d0', pants: '#6a5a40' },
  { k: 'm2', av: 'farm_kai', h: 1.76, shirt: '#c9b48a', pants: '#3e4a5a' },
  { k: 'm3', av: 'farm_leo', h: 1.84, shirt: '#f2efe6', pants: '#5a4a38' },
  { k: 'm4', av: 'farm_ethan', h: 1.74, shirt: '#8aa0b8', pants: '#4a3e30' },
  { k: 'm5', av: 'farm_jake', h: 1.8, shirt: '#d8c49a', pants: '#2e3440' },
];
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };
function makeOne(sp, parent) {
  const c = makeCharacter({ avatar: sp.av, alti: !!sp.alti, caustic: false, scale: 1, ...(sp.skin ? { skin: sp.skin } : {}) }); parent.add(c.root); c.K = 1; c.alti = !!sp.alti;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint(sp.shirt, 0.6, 0.5)); repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, tint(sp.pants, 0.6, 0.5));
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
  c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = sp.h / hgt; c.foot = bb.min.y;
  c.root.visible = false; c.sp = sp; return c;
}

// ---------------- word times (faster-whisper, video-farm assets/youtube/yw_E9dojmwk/analysis/words.json) ----------------
const T = { push: 0.32, sit: 1.52, raft: 2.1, roll: 3.26, throw: 4.28, several: 5.12, apart: 7.18, tie: 8.86, lash: 10.42, thisL: 11.22, twist: 12.56,
  poles: 14.62, cross: 16.56, wash: 18.04, deck: 21.16, current: 24.02, oar: 26.02, thisO: 28.92, slow: 30.94, mast: 32.8, wind: 35.02, thisS: 36.5,
  side: 38.16, boards: 40.46, thisD: 43.62, sun: 45.16, hut: 47.14, rub: 49.62, groove: 51.74, y1947: 55.42, days: 59.46, built: 61.42 };

// ---------------- the raft's path (world metres): built by the beach, drifts out, then sails +z ----------------
// returns { x, y, z, yaw, roll }; the raft's +z is its bow
function pose(t) {
  let x = 0, z = 0, yaw = PI / 2, roll = 0;
  const bob = 0.025 * Math.sin(t * 1.7) + 0.015 * Math.sin(t * 2.9 + 1);
  let y = bob;
  if (t >= T.wash && t < T.deck + 0.1) y += -0.3 * ease(18.3, 18.9, t) * (1 - ease(20.9, 21.3, t)) + 0.08 * Math.sin(t * 3.2) * ease(18.3, 18.9, t) * (1 - ease(20.9, 21.3, t));
  if (t >= T.current) {   // the current carries it off, turning; the oar straightens it; then it moves along its heading
    const k = ease(T.current, 26.2, t); x += 4.5 * k; z += 7 * k; yaw += 1.25 * k;
    const st = ease(27.4, 28.7, t); yaw = lerp(yaw, 0.25, st);
    const d = drift(t); const h = 0.25;
    x += Math.sin(h) * d.along * st + Math.cos(h) * d.lat; z += Math.cos(h) * d.along * st - Math.sin(h) * d.lat;
    roll = -0.07 * ease(38.3, 38.9, t) * (1 - ease(42.4, 43.4, t)) + 0.02 * Math.sin(t * 1.3);
    yaw += -0.25 * ease(38.3, 39.6, t) * (1 - ease(42.0, 43.4, t));
  }
  return { x, y, z, yaw, roll };
}
// distance sailed along the heading and sideways slip (metres), integrated by hand from piecewise speeds
function drift(t) {
  const seg = (a, b, v) => Math.max(0, Math.min(t, b) - a) * v;
  // 0.35 m/s drifting, ramp to 3.2 m/s once the sail fills (35.2-36.4), then 3.2 m/s
  let along = seg(28.7, 35.2, 0.35);
  if (t > 35.2) { const r = Math.min(t, 36.4) - 35.2; along += 0.35 * r + 0.5 * (3.2 - 0.35) * r * r / 1.2; }
  along += seg(36.4, 99, 3.2);
  // sideways slip 38.3-43.0 at up to 1.7 m/s (toward the raft's -x)
  let lat = 0; if (t > 38.3) { const a = Math.min(t, 39.0) - 38.3; lat += 0.5 * 1.7 * a * a / 0.7; } lat += seg(39.0, 42.2, 1.7); if (t > 42.2) { const a = Math.min(t, 43.2) - 42.2; lat += 1.7 * a - 0.5 * 1.7 * a * a / 1.0; }
  return { along, lat: -lat };
}

// ---------------- the raft parts per beat ----------------
function raftAt(t, P) {
  const R = W.R; R.g.position.copy(M(P.x, P.y, P.z)); R.g.rotation.set(0, P.yaw, P.roll, 'YXZ');
  W.ride.position.copy(R.g.position); W.ride.rotation.set(0, P.yaw, P.roll, 'YXZ'); W.ride.updateMatrixWorld(true);
  // logs: the first is shoved off the beach (local +x is toward the beach), the rest drop in; apart, together, roped; the twist
  for (let i = 0; i < RF.N_LOGS; i++) {
    const lg = R.logs[i], first = i === 3;
    const drop = first ? 0 : 5.35 + [0, 1, 2, 0, 3, 4, 5][i] * 0.27;
    lg.visible = first || t >= drop;
    let x = logX(i), y = LOG_Y, z = 0, rz = 0, ry = 0;
    if (first && t < 1.4) { const k = easeOut(clamp((t - 0.35) / 1.0)); x = lerp(2.4, 0, k); y = Math.max(LOG_Y, W.gnd(x) + 0.17); rz = -(2.4 - x) / 0.17; }
    if (first && t >= 1.4 && t < T.several) { x = 0; rz = -(2.4) / 0.17 + 1.9 * easeIn(clamp((t - 3.3) / 1.05)) + 0.3 * Math.sin(Math.max(0, t - 4.35) * 4) * Math.exp(-Math.max(0, t - 4.35) * 2); }
    if (first && t >= T.several && t < 7.4) { const k = ease(5.2, 6.6, t); x = logX(i) * k; rz = -(2.4) / 0.17 + 1.9; rz = lerp(rz, Math.round(rz / (2 * PI)) * 2 * PI, k); }
    if (!first && t >= drop) { const k = clamp((t - drop) / 0.32); y = LOG_Y + 2.2 * (1 - easeIn(k)); rz = 0.6 * (1 - k) * (i % 2 ? 1 : -1); }
    // apart, then pulled back together
    const ap = ease(7.45, 8.7, t) * (1 - ease(8.95, 9.4, t));
    x += logX(i) * 0.75 * ap + (hash(i * 3) - 0.5) * 0.5 * ap; z += (hash(i * 5) - 0.5) * 0.9 * ap; ry += (hash(i * 7) - 0.5) * 0.5 * ap;
    // the twist (each log rolls against its neighbours)
    rz += 0.45 * (i % 2 ? 1 : -1) * Math.sin((t - 13.2) * 5.5) * pulse(13.2, 13.5, 14.3, 14.75, t);
    if (first && t >= 7.4) rz = 0;
    if (t >= 7.4 && !first && t > drop + 0.4) rz += 0;
    // sunk by the waves (18-21)
    lg.position.set(x, y, z); lg.rotation.set(0, ry, rz, 'YXZ');
    // ropes: on, log by log, 9.2-10.2; worn thin (49.6-51.6), then sunk in the grooves (53.6-54.6)
    const rk = clamp((t - (9.2 + i * 0.12)) / 0.22);
    const worn = ease(50.0, 51.3, t) * (1 - (t > 51.74 ? 1 : 0)), inG = ease(53.6, 54.5, t);
    const aside = ease(51.8, 52.1, t) * (1 - ease(53.7, 54.4, t));
    for (const [s, rp] of R.ropes[i].entries()) { rp.position.z = (s ? 1 : -1) * (ROPE_Z + 0.24 * aside); rp.visible = rk > 0; rp.scale.setScalar(Math.max(0.001, rk) * (1 - 0.06 * inG)); rp.children.forEach((m, k) => { m.scale.set(1, 1, 1 - 0.45 * worn * (k === 1 ? 1.4 : 1)); }); void s; }
    R.grooves[i].forEach((gv) => { gv.visible = t >= 52.2; gv.scale.set(1, clamp((t - 52.2 - i * 0.08) / 0.5) + 0.001, 1); });
  }
  { const aside = ease(51.8, 52.1, t) * (1 - ease(53.7, 54.4, t)); R.bridges.forEach((b, k) => { b.visible = t >= 9.4 + (k >> 1) * 0.12; b.position.z = (k % 2 ? 1 : -1) * (ROPE_Z + 0.24 * aside); }); }
  // crossbeams: drop on 14.9-15.5; ties 15.6-16.2
  R.beams.forEach((b, s) => { const at = 14.95 + s * 0.25, k = clamp((t - at) / 0.3); b.visible = t >= at; b.position.y = BEAM_Y + 1.6 * (1 - easeIn(k)); });
  R.beamTies.forEach((tt, k) => { tt.visible = t >= 15.6 + (k % 7) * 0.08; });
  // the deck: pole by pole 21.6-23.4
  R.deck.forEach((m, k) => { const at = 21.6 + k * 0.08, kk = clamp((t - at) / 0.2); m.visible = t >= at; m.position.y = m.userData.y0 + 0.8 * (1 - easeIn(kk)); });
  // the oar: lowered in 26.4-27.2, steering sweeps after
  R.oar.visible = t >= 26.4; { const k = ease(26.4, 27.2, t); R.oar.position.y = 1.5 * (1 - k); R.oarPivot.rotation.y = 0.28 * Math.sin((t - 27.6) * 1.6) * ease(27.6, 28.0, t) * (1 - ease(28.9, 29.4, t)); }
  // the mast: tipped flat, raised 33.0-33.9; the sail drops 34.0-34.8 and fills 35.26-35.9
  R.mast.visible = t >= 32.9; R.mast.rotation.x = -PI / 2 + 0.05 + (PI / 2 - 0.05) * easeOut(clamp((t - 33.05) / 0.85));
  const drop = ease(34.0, 34.8, t), fill = t < 35.2 ? 0.15 * drop : 0.15 + 0.85 * ease(35.26, 35.9, t);
  R.sail.visible = drop > 0.01; R.sail.billow(fill * (1 + 0.04 * Math.sin(t * 3.1)), t, Math.max(0.02, drop));
  R.rigging.forEach((r) => { r.visible = t >= 33.95; });
  // daggerboards: the first pushed down 41.0-42.0, the other two 42.0-42.9
  R.boards.forEach((b, k) => { const at = k === 0 ? 41.0 : 41.9 + k * 0.3, len = k === 0 ? 1.0 : 0.55; b.visible = t >= (k === 0 ? 40.5 : at - 0.15); b.position.y = 1.4 * (1 - easeInOut(clamp((t - at) / len))); });
  // the hut: posts 47.4-47.9, walls 47.9-48.6, roof 48.6-49.2
  R.hut.visible = t >= 47.3;
  R.hutPosts.forEach((p, k) => { const kk = ease(47.4 + k * 0.08, 47.75 + k * 0.08, t); p.scale.set(1, Math.max(0.001, kk), 1); p.position.y = DECK + HUT.h / 2 * kk; });
  R.hutWalls.forEach((w, k) => { const kk = ease(47.95 + k * 0.15, 48.3 + k * 0.15, t); w.visible = kk > 0; w.scale.set(1, Math.max(0.001, kk), 1); w.position.y = DECK + HUT.h * 0.46 * kk; });
  { const kk = clamp((t - 48.65) / 0.3); R.hutRoof.visible = t >= 48.65; R.hutRoof.position.y = DECK + HUT.h + 1.2 * (1 - easeIn(kk)); }
}

// ---------------- the people per beat ----------------
function people(t, P) {
  W.cast.forEach(rs);
  const H = W.c.hero; W.knife.visible = false;
  if (t < T.several) {   // the push, the sit, the roll, the fall
    if (t < 1.42) {
      const lx = W.R.logs[3].position.x;   // he walks behind it from the beach (local +x), arms on it
      const hx = lx + 0.62 + 0.25 * (1 - ease(0.2, 0.5, t)), gy = W.gnd(hx);
      place(H, hx, Math.max(-0.55, gy), 0, -PI / 2); walk(H, t, 7.5, 0.42);
      H.torso.rotation.x = 0.45; H.neck.rotation.x = -0.3;
      const lp = W.R.logs[3].position, top = lp.y + 0.15;
      arm(H, R_(H), rw(lp.x + 0.1, top, -0.22), v3(0, -1, 0)); arm(H, L_(H), rw(lp.x + 0.1, top, 0.22), v3(0, -1, 0));
      face(H, 'focused', t);
    } else if (t < 4.2) {   // sitting sideways on the log (feet in the water), facing the camera; it rolls him over
      const rl = clamp(W.R.logs[3].rotation.z + 2.4 / 0.17, 0, 2);
      W.ride.rotation.set(0, P.yaw, P.roll + rl * 0.95, 'YXZ'); W.ride.updateMatrixWorld(true);
      sitOn(H, 0, LOG_TOP, 0, -PI / 2, t, 1);
      if (t > 3.3) { const w = ease(3.3, 3.9, t); H.arms[0].rotation.z = 1.2 * w; H.arms[1].rotation.z = -1.2 * w; H.torso.rotation.z = 0.3 * w; }
      face(H, t < 2.0 ? 'happy' : t < 3.35 ? 'smug' : 'shocked', t);
    } else {   // thrown off into the water (toward the camera), then up, sputtering
      const k = clamp((t - 4.2) / 0.32);
      if (k < 1) { place(H, lerp(-0.2, -1.05, k), lerp(0.4, -0.2, k) + 0.5 * Math.sin(k * PI), 0, -PI / 2); H.root.rotation.z = 1.3 + 1.6 * k; H.arms[0].rotation.z = 2.2; H.arms[1].rotation.z = -2.2; H.legs[0].rotation.x = -0.8; H.legs[1].rotation.x = -0.3; face(H, 'scream', t); }
      else { const up = ease(4.55, 4.95, t); place(H, -1.1, lerp(-2.2, -1.38, up) + 0.04 * Math.sin(t * 5), 0.1, -PI / 2 + 0.3); H.arms[0].rotation.z = 0.9 + 0.3 * Math.sin(t * 6); H.arms[1].rotation.z = -0.9 - 0.3 * Math.sin(t * 6 + 1); H.neck.rotation.x = -0.1; face(H, 'shocked', t); }
    }
    return;
  }
  if (t >= T.wash && t < T.deck) {   // sitting on the logs while the waves wash over
    sitOn(H, 0.0, LOG_TOP, -0.1, -PI / 2, t, 2); H.neck.rotation.x = 0.25; face(H, t > 19.6 ? 'sad' : 'nervous', t);
    const sh = ease(19.9, 20.3, t); H.arms[0].rotation.z = 0.25 * sh; H.arms[1].rotation.z = -0.25 * sh; H.torso.rotation.x = 0.15 * sh;
    return;
  }
  if (t >= T.current && t < T.mast) {   // on the deck: spun by the current, then at the oar, then bored
    if (t < 27.4) { sitFlat(H, 0.1, DECK, 0.35, 0.3, t, 3); H.neck.rotation.y = 0.6 * Math.sin(t * 2.6); face(H, 'nervous', t); return; }
    if (t < T.slow) {   // standing at the oar, both hands on its handle
      const hp = W.R.oarHandle.getWorldPosition(v3()), loc = W.ride.worldToLocal(hp.clone()).divideScalar(S);
      place(H, OAR.x - 0.05, DECK, loc.z + 0.5, PI); idle(H, t, 1); H.root.updateMatrixWorld(true);
      arm(H, R_(H), hp.clone().add(v3(0.08 * S, 0, 0)), v3(1, -1, 0)); arm(H, L_(H), hp.clone().add(v3(-0.08 * S, 0, 0)), v3(-1, -1, 0));
      H.torso.rotation.x = 0.12; face(H, t > T.thisO ? 'smug' : 'focused', t); return;
    }
    sitFlat(H, -0.1, DECK, 0.4, 0.15, t, 4); H.arms[0].rotation.z = 0.25; H.arms[1].rotation.z = -0.25; H.torso.rotation.x = 0.25; H.neck.rotation.x = 0.1; face(H, 'skeptic', t); return;
  }
  if (t >= T.wind && t < T.hut) {
    if (t < T.boards) {   // at the bow: happy as the sail fills; alarmed when it slides sideways
      place(H, 0.0, DECK, 1.25, 0.1); idle(H, t, 2);
      if (t < T.side) { const up = ease(35.4, 35.8, t); H.arms[0].rotation.z = 1.9 * up * (H.leftSide === 0 ? 1 : -1); H.arms[1].rotation.z = -1.9 * up * (H.leftSide === 0 ? 1 : -1); face(H, 'happy', t); }
      else { H.root.rotation.y = 0.1 - 1.2 * ease(38.4, 38.9, t); H.torso.rotation.z = 0.12; H.legs[0].rotation.z = 0.15; H.legs[1].rotation.z = -0.15; face(H, 'shocked', t); }
      return;
    }
    if (t < T.sun) {   // pushes the first daggerboard down (outside the starboard logs)
      const b = BOARDS[0]; place(H, b.x - 0.62, DECK, b.z, PI / 2); idle(H, t, 3);
      const top = W.R.boards[0].getWorldPosition(v3()).add(v3(0, 0.5 * S, 0));
      const lean = ease(40.8, 41.1, t) * (1 - ease(42.2, 42.6, t)); H.torso.rotation.x = 0.55 * lean; H.knee[0].rotation.x = H.knee[1].rotation.x = 0.35 * lean; H.legs[0].rotation.x = H.legs[1].rotation.x = -0.3 * lean; H.hips.position.y = H.hipY - 0.08 * lean * H.hipY;
      if (lean > 0.05) { arm(H, R_(H), top.clone().add(v3(0, 0.02 * S, -0.08 * S)), v3(0, -1, 0), lean); arm(H, L_(H), top.clone().add(v3(0, 0.02 * S, 0.08 * S)), v3(0, -1, 0), lean); }
      face(H, t > 43.62 ? 'smug' : 'focused', t); return;
    }
    // the sun: sitting, wiping his brow, sweating
    sitFlat(H, 0.1, DECK, 0.55, 0.05, t, 5); face(H, 'sad', t, { closed: Math.sin(t * 1.3) > 0.7 });
    const hd = H.head.getWorldPosition(v3()); const w = Math.sin((t - 45.5) * 2.4);
    arm(H, R_(H), hd.clone().add(bpm(H, 0.1 * w, 0, 0.16).sub(bpm(H, 0, 0, 0))).add(v3(0, 0.08 * S, 0)), v3(1, 0, 0), ease(45.6, 45.9, t));
    H.torso.rotation.x = -0.1; H.neck.rotation.x = -0.15;
    return;
  }
  if (t >= T.groove && t < T.y1947) {   // carving the groove: only the knife and a hand show
    const k = W.knife, a = Math.sin(t * 9);
    k.visible = t > 52.0 && t < 53.6; const ang = 0.5 + 0.35 * a, r = 0.2;
    k.position.copy(rw(logX(6) + Math.sin(ang) * r, LOG_Y + Math.cos(ang) * r, ROPE_Z + 0.03 * Math.sin(t * 4.5)));
    k.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(-Math.sin(ang), -Math.cos(ang), 0)); k.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, P.yaw, 0))); k.position.add(new THREE.Vector3(Math.sin(ang), Math.cos(ang), 0).applyAxisAngle(v3(0, 1, 0), P.yaw).multiplyScalar(0.2 * S));
    return;
  }
  if (t >= T.y1947) {   // the crew of six
    const crew = [[W.c.hero, 0.0, 1.3, 0.05], [W.c.m1, -0.82, 1.05, -0.2], [W.c.m2, 0.82, 1.05, 0.25], [W.c.m3, 0.45, 0.58, 0.3], [W.c.m4, -0.45, 0.6, -0.3], [W.c.m5, OAR.x - 0.05, -0.95, PI]];
    crew.forEach(([c, x, z, yaw], i) => {
      place(c, x, DECK, z, yaw); idle(c, t, i);
      if (c === W.c.m5) { const hp = W.R.oarHandle.getWorldPosition(v3()); arm(c, R_(c), hp.clone().add(v3(0.08 * S, 0, 0)), v3(1, -1, 0)); arm(c, L_(c), hp.clone().add(v3(-0.08 * S, 0, 0)), v3(-1, -1, 0)); }
      if (t > 61.5) { const up = ease(61.5 + i * 0.06, 61.85 + i * 0.06, t), wv = 0.2 * Math.sin(t * 9 + i); if (c !== W.c.m5) { c.arms[0].rotation.z = (2.5 + wv) * up * (c.leftSide === 0 ? 1 : -1); c.arms[1].rotation.z = -(2.5 - wv) * up * (c.leftSide === 0 ? 1 : -1); } c.root.position.y += Math.max(0, Math.sin((t - 61.6) * 7 + i)) * 0.06 * S * up; }
    });
    face(H, t > 61.6 ? 'trolle' : t > 59.5 ? 'happy' : 'neutral', t);
  }
}

// ---------------- effects (pure in t) ----------------
function effects(t, P) {
  const puffs = [];
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = v3();
  // splashes: the log shoved in, his fall, each log dropping in, the deck washed over, the boards going down
  const splash = (at, p, n, sz = 1, seed = 0) => { const age = t - at; if (age < 0 || age > 1.2) return; for (let k = 0; k < n; k++) { const a = hash(k * 3 + seed) * 2 * PI, v = (1.2 + 2.6 * hash(k * 5 + seed)) * sz, tt = age; const y = Math.max(0, v * 1.4 * tt - 4.9 * tt * tt); puffs.push({ p: p.clone().add(M(Math.cos(a) * v * 0.35 * tt, y, Math.sin(a) * v * 0.35 * tt)), r: (0.12 + 0.3 * tt) * sz, a: 0.85 * (1 - clamp(tt / 1.0)), c: '#ffffff' }); } };
  const rings = [];
  const ring = (at, p, r1 = 2.2) => { const age = t - at; if (age < 0 || age > 2.2) return; rings.push({ p, r: 0.2 + r1 * easeOut(clamp(age / 2.2)), a: 0.4 * (1 - age / 2.2) }); };
  if (t < 3) { const lp = W.R.logs[3].getWorldPosition(v3()); splash(0.9, v3(lp.x, 0, lp.z), 14, 0.8, 1); ring(0.95, v3(lp.x, 0, lp.z)); }
  { const p = rw(-1.0, 0, 0); p.y = 0; splash(4.48, p, 26, 1.2, 2); ring(4.5, p, 3); }
  for (let i = 0; i < RF.N_LOGS; i++) { if (i === 3) continue; const at = 5.35 + [0, 1, 2, 0, 3, 4, 5][i] * 0.27 + 0.3; const p = rw(logX(i), 0, 0); p.y = 0; splash(at, p, 12, 0.8, i * 7); ring(at, p, 2.6); }
  if (t > 18.3 && t < 21.0) for (let k = 0; k < 18; k++) { const ph = ((t - 18.3) * 0.8 + hash(k)) % 1; const p = rw(-1.4 + 2.8 * hash(k * 3), 0.05, -2 + 4 * hash(k * 5)); puffs.push({ p: p.add(M(0, 0.25 * Math.sin(ph * PI), 0)), r: 0.18 + 0.2 * ph, a: 0.55 * Math.sin(ph * PI), c: '#f6fcff' }); }
  if (t > 40.9) BOARDS.forEach((b, k) => { const at = k === 0 ? 41.25 : 42.1 + k * 0.3; const p = rw(b.x, 0, b.z); p.y = 0; splash(at, p, 10, 0.6, k * 11); ring(at, p, 1.6); });
  // groove chips; rope fibres
  if (t > 51.95 && t < 53.6) for (let k = 0; k < 14; k++) { const ph = ((t - 51.95) * 2.2 + hash(k)) % 1; const p = rw(logX(6) + 0.05, LOG_TOP + 0.05, ROPE_Z).add(M((hash(k * 3) - 0.3) * 0.3 * ph, 0.25 * ph - 0.5 * ph * ph, (hash(k * 5) - 0.5) * 0.2 * ph)); puffs.push({ p, r: 0.025, a: 0.95 * (1 - ph), c: '#e8c48a' }); }
  if (t > 50.0 && t < 51.74) for (let k = 0; k < 10; k++) { const ph = ((t - 50.0) * 1.6 + hash(k)) % 1; const p = rw(logX(6) + 0.1, LOG_TOP + 0.02, ROPE_Z).add(M(0.12 * ph, 0.12 * ph, (hash(k) - 0.5) * 0.15)); puffs.push({ p, r: 0.02, a: 0.8 * (1 - ph), c: '#d9b06a' }); }
  // sweat drops (45.6-47.1)
  if (t > 45.6 && t < 47.1) { const hd = W.c.hero.head.getWorldPosition(v3()); for (let k = 0; k < 4; k++) { const ph = ((t - 45.6) * 1.4 + k * 0.25) % 1; puffs.push({ p: hd.clone().add(M((hash(k) - 0.5) * 0.25, 0.08 - 0.45 * ph * ph, 0.12)), r: 0.035, a: 0.9 * (1 - ph), c: '#bfe8ff' }); } }
  W.puffs.forEach((sp, i) => { const p = puffs[i]; if (!p) { sp.visible = false; return; } sp.visible = true; sp.position.copy(p.p); sp.scale.setScalar(p.r * S); sp.material.opacity = p.a; sp.material.color.set(p.c); });
  W.rings.forEach((m, i) => { const r = rings[i]; if (!r) { m.visible = false; return; } m.visible = true; m.position.copy(r.p).setY(0.02 * S); m.scale.setScalar(r.r * S); m.material.opacity = r.a; });
  // the wake: foam streaks behind and beside the raft, by its speed
  { const f = W.wake, sp = t > 35.2 ? clamp((t - 35.2) / 1.0) : t > 24 && t < 26.5 ? 0.25 : 0; const lat = t > 38.3 && t < 43.2 ? 1 : 0;
    for (let i = 0; i < f.count; i++) {
      if (sp <= 0) { tm.makeScale(0, 0, 0); f.setMatrixAt(i, tm); continue; }
      const ph = (t * 0.9 + hash(i)) % 1, side = hash(i * 3) > 0.5 ? 1 : -1;
      const back = -2.2 - ph * 10 * sp, out = side * (1.4 + ph * 2.2 * sp) + (lat ? 3 * ph : 0);
      const p = rw(out * (lat ? 0.6 : 1) + (hash(i * 7) - 0.5) * 0.6, 0, back + (lat ? 2 * ph : 0)); p.y = 0.03 * S;
      q.setFromAxisAngle(v3(0, 1, 0), P.yaw + side * 0.35); tm.compose(p, q, s3.set((0.25 + 0.4 * ph) * S, 1, (0.9 + 1.4 * ph) * S).multiplyScalar(sp * Math.sin(ph * PI) + 0.001)); f.setMatrixAt(i, tm);
    } f.instanceMatrix.needsUpdate = true; f.material.opacity = 0.75; }
  // gulls wheel over the beach, then over the raft
  { const c = t < 24 ? v3(0, 12, -8) : toM(W.R.g.position).add(v3(0, 12, -4)); const list = [0, 1, 2].map((i) => { const a = t * 0.45 + i * 2.1, r = 6 + 2 * i; return { p: M(c.x + Math.cos(a) * r, c.y + i * 0.8 + 0.4 * Math.sin(t + i), c.z + Math.sin(a) * r), yaw: -a, flap: 0.7, rate: 7 + i, s: 1.1 }; }); W.gulls.set(t, list); }
}

// ---------------- the shots (world metres) ----------------
const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const toM = (p) => v3(p.x / S, p.y / S, p.z / S);
const rl = (x, y, z) => { const p = toM(rw(x, y, z)); return [p.x, p.y, p.z]; };   // raft-local metres -> world metres (as an array)
const SHOTS = [
  ['push', 0, 1.42, (u) => ({ pos: L3([1.9, 1.25, 3.2], [1.6, 1.2, 2.8], u), look: [0, 0.55, -1.2], fov: 56 })],
  ['sit', 1.42, 2.88, (u) => ({ pos: L3([0.7, 1.9, 4.6], [0.6, 1.8, 4.2], u), look: [0, 0.55, 0], fov: 50 })],
  ['roll', 2.88, T.several, (u) => ({ pos: L3([1.0, 2.6, 5.6], [1.2, 2.8, 6.0], u), look: [0, 0.3, 0.4], fov: 54 })],
  ['several', T.several, T.apart, (u) => ({ pos: L3([0.8, 6.4, 6.6], [0.6, 6.8, 6.2], u), look: [0, 0, -0.3], fov: 50 })],
  ['apart', T.apart, T.lash, (u) => ({ pos: L3([-1.2, 7.8, 7.0], [-0.8, 7.4, 6.4], u), look: [0, 0, -0.2], fov: 52 })],
  ['lash', T.lash, T.twist, (u) => ({ pos: L3(rl(-0.5, 1.15, 3.6), rl(-0.2, 1.0, 3.2), u), look: rl(0.3, 0.12, ROPE_Z), fov: 44 })],
  ['twist', T.twist, T.cross, (u) => ({ pos: L3([0.9, 5.6, 6.2], [0.6, 5.2, 5.6], u), look: [0, 0.1, -0.1], fov: 52 })],
  ['cross', T.cross, T.wash, (u) => ({ pos: L3(rl(-2.8, 1.7, 2.8), rl(-2.5, 1.55, 2.5), u), look: rl(-0.4, 0.25, BEAM_Z - 0.2), fov: 46 })],
  ['wash', T.wash, T.deck, (u) => ({ pos: L3([1.0, 1.7, 3.6], [0.8, 1.55, 3.2], u), look: [0, 0.5, 0], fov: 54 })],
  ['deck', T.deck, T.current, (u) => ({ pos: L3([1.2, 6.0, 5.8], [0.9, 5.6, 5.2], u), look: [0, 0.3, -0.2], fov: 50 })],
  ['current', T.current, T.oar, (u) => ({ pos: L3([-5, 13, 17], [-4, 12, 19], u), look: (() => { const p = toM(W.R.g.position); return [p.x, 0.3, p.z]; })(), fov: 50 })],
  ['oar', T.oar, T.thisO, (u) => ({ pos: L3(rl(-3.6, 2.6, -4.6), rl(-3.2, 2.4, -4.2), u), look: rl(0.3, 0.7, -0.9), fov: 52 })],
  ['oarlab', T.thisO, T.slow, (u) => ({ pos: L3(rl(3.8, 2.3, -3.2), rl(3.4, 2.2, -3.0), u), look: rl(0.4, 0.6, -1.4), fov: 50 })],
  ['slow', T.slow, T.mast, (u) => ({ pos: L3(rl(5.0, 7.5, 6.5), rl(4.6, 7.2, 6.0), u), look: rl(0, 0.3, 0), fov: 50 })],
  ['mast', T.mast, T.wind, (u) => ({ pos: L3(rl(6.6, 3.0, 5.2), rl(6.0, 2.9, 5.6), u), look: rl(0, 2.0, 0), fov: 54 })],
  ['wind', T.wind, T.thisS, (u) => ({ pos: L3(rl(5.4, 2.4, -4.0), rl(5.0, 2.3, -3.2), u), look: rl(0, 1.9, 0.6), fov: 56 })],
  ['sail', T.thisS, T.side, (u) => ({ pos: L3(rl(1.6, 1.4, 7.6), rl(1.4, 1.5, 7.0), u), look: rl(0, 2.6, 0), fov: 58 })],
  ['side', T.side, T.boards, (u) => ({ pos: L3(rl(-1.0, 9.0, 8.0), rl(-0.6, 8.6, 7.4), u), look: rl(0, 0.5, 0), fov: 54 })],
  ['boards', T.boards, T.thisD, (u) => ({ pos: L3(rl(3.6, 1.1, 3.4), rl(3.2, 1.0, 3.0), u), look: rl(1.1, 0.3, 0.6), fov: 54 })],
  ['dlab', T.thisD, T.sun, (u) => ({ pos: L3(rl(4.8, 2.0, 4.4), rl(4.4, 2.1, 4.0), u), look: rl(0, 0.9, 0.6), fov: 56 })],
  ['sun', T.sun, T.hut, (u) => ({ pos: L3(rl(0.9, 1.15, 3.4), rl(0.8, 1.1, 3.1), u), look: rl(0, 1.35, 1.0), fov: 52 })],
  ['hut', T.hut, T.rub, (u) => ({ pos: L3(rl(4.6, 2.4, -2.6), rl(4.2, 2.3, -2.2), u), look: rl(-0.4, 0.9, -0.7), fov: 52 })],
  ['rub', T.rub, T.groove, (u) => ({ pos: L3(rl(1.95, 1.05, ROPE_Z + 0.5), rl(1.85, 1.0, ROPE_Z + 0.42), u), look: rl(1.05, 0.2, ROPE_Z - 0.05), fov: 40 })],
  ['groove', T.groove, T.y1947, (u) => ({ pos: L3(rl(2.05, 0.62, ROPE_Z - 0.25), rl(1.95, 0.6, ROPE_Z - 0.2), u), look: rl(1.1, 0.16, ROPE_Z + 0.05), fov: 40 })],
  ['1947', T.y1947, T.days, (u) => ({ pos: L3(rl(7.5, 3.6, 9.5), rl(6.5, 3.3, 8.5), u), look: rl(0, 1.8, 0), fov: 50 })],
  ['days', T.days, T.built, (u) => ({ pos: L3(rl(-10, 16, 22), rl(-12, 20, 26), u), look: rl(0, 1.5, 0), fov: 46 })],
  ['built', T.built, 99, (u) => ({ pos: L3(rl(1.6, 2.5, 8.6), rl(1.4, 2.4, 7.9), u), look: rl(0, 1.6, 0.3), fov: 54 })],
];
const SPAN = { current: 120, slow: 70, side: 80, days: 180, '1947': 70, apart: 50, several: 50, twist: 45, deck: 45 };
const LABELS = [[11.8, 13.3, 'LASHING'], [17.1, 18.04, 'CROSSBEAMS'], [29.7, 30.94, 'STEERING OAR'], [37.1, 38.16, 'SQUARE SAIL'], [44.2, 45.16, 'DAGGERBOARDS']];

function renderAt(t) {
  const sh0 = SHOTS.find((s) => t >= s[1] && t < s[2]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh0[1]) / (Math.min(sh0[2], ctx.dur) - sh0[1]));
  const env = t >= T.sun && t < T.hut ? HOT : BASE;
  if (t >= T.days && t < T.built) {   // 101 days: the sun swings across the sky (the shadows sweep)
    const a = lerp(-1.1, 1.1, ease(59.6, 61.2, t)); applyEnv(ctx, { ...BASE, sunDir: v3(Math.sin(a) * 0.9, 0.5 + 0.25 * Math.cos(a), 0.5) });
  } else applyEnv(ctx, env);
  const P = pose(t);
  raftAt(t, P); people(t, P);
  W.scene.updateMatrixWorld(true);
  palmTime(t);
  W.sea.u.uT.value = t;
  const c = sh0[3](u, t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || 50; } }
  { const cq = Q.get('rcam'); if (cq) { const o = cq.split(',').map(Number); pos = rl(o[0], o[1], o[2]); look = rl(o[3], o[4], o[5]); fov = o[6] || 50; } }   // raft-local debug camera
  const sh = { name: sh0[0], pos: M(...pos), look: M(...look), fov };
  if (sh.pos.y < 0.25 * S) sh.pos.y = 0.25 * S;   // never under the water
  effects(t, P);
  // the rim light follows the shot: behind and above the subject, opposite the camera
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.6).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = 0.7; }
  // colour vs mono: "this is the lashing / the crossbeams / the steering oar / the square sail / the daggerboards"
  const R = W.R, logsAll = R.logs;
  const MONO = [[T.thisL, 12.5, [...R.ropes.flat(), ...R.bridges]], [T.cross, 17.95, [...R.beams, ...R.beamTies]], [T.thisO, 30.85, [R.oar]], [T.thisS, 37.95, [R.mast, ...R.rigging]], [T.thisD, 45.1, R.boards]];
  void logsAll;
  const mb = MONO.find(([a, b]) => t >= a && t < b);
  if (W.cm && !Q.get('nocm')) W.cm.set(mb ? { mono: 1, contrast: 1.12, tint: '#f0e2cc', tintAmt: 0.22, keepAmt: 1, keepSat: 1.15, only: mb[2], burst: null } : { mono: 0 });
  // labels over the caption
  { const lb = LABELS.find(([a, b]) => t >= a && t < b); let txt = lb ? lb[2] : '';
    if (t >= 59.7 && t < 61.35) txt = 'DAY ' + Math.max(1, Math.min(101, Math.round(1 + 100 * easeInOut(clamp((t - 59.75) / 1.25)))));
    if (W.lbl.textContent !== txt) W.lbl.textContent = txt; W.lbl.style.opacity = txt ? '1' : '0'; }
  // action FX: one impact frame as he hits the water; focus lines on the throw; speed lines when the sail fills
  let afx = {};
  if (t >= 4.48 && t < 4.48 + 1 / 60) afx = { impact: 1, focus: 1, cx: 0.5, cy: 0.55 };
  else if (t > 4.25 && t < 4.7) afx = { focus: 0.6 * (1 - smooth(4.5, 4.7, t)), cx: 0.5, cy: 0.55 };
  else if (t > 35.3 && t < 36.2) afx = { streak: 0.4 * (1 - smooth(35.9, 36.2, t)), angle: 0.0 };
  else if (t > 38.4 && t < 39.4) afx = { streak: 0.3, angle: 1.5 };
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shadowSpan: SPAN[sh.name] ?? 26, shake: (t > 4.48 && t < 4.75 ? 0.9 : 0) });
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [...new Set(CAST.map((c) => c.av))] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 20000; camera.updateProjectionMatrix();
  // captions: one white word mid-frame; the part label above it
  Object.assign(ctx.cap.style, { top: '930px', fontSize: '88px', webkitTextStroke: '16px #000', letterSpacing: '0px' });
  { const l = document.createElement('div'); l.id = 'lbl'; Object.assign(l.style, { position: 'absolute', left: '60px', right: '60px', top: '850px', textAlign: 'center', fontFamily: 'ITTInter, sans-serif', fontWeight: '900',
      fontSize: '50px', color: '#ffffff', webkitTextStroke: '10px #000', paintOrder: 'stroke fill', letterSpacing: '1px', pointerEvents: 'none', opacity: '0' });
    (document.getElementById('stage') || document.body).appendChild(l); W.lbl = l; }
  await loadAlti(['neutral', 'happy', 'smug', 'shocked', 'scream', 'focused', 'nervous', 'sad', 'skeptic', 'trolle']);
  // the beach: an island whose shore runs along world z = -2.3 m (the raft is built at the origin)
  { const I = makeIsland({ seed: 7, R: 170, top: 4, peak: 14, segs: 160, rings: 36 }); const edge = I.outline(PI / 2);
    I.group.position.set(0, 0, -2.3 * S - edge); scene.add(I.group); W.I = I;
    W.gnd = (lx) => { const wz = -lx; return I.heightAt(0 - I.group.position.x, wz * S - I.group.position.z) / S; };   // raft-local x (toward the beach) -> ground height (m), while the raft sits at the origin with yaw PI/2
    const pl = []; for (let i = 0; i < 46; i++) { const a = PI / 2 + (hash(i * 2.3) - 0.5) * 2.2, u = 0.45 + 0.27 * hash(i * 4.1); const p = I.place(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 0.75 + 0.45 * hash(i * 6), ry: hash(i) * 6 }); }
    for (let i = 0; i < 30; i++) { const a = (hash(i * 7.7)) * 2 * PI, u = 0.2 + 0.4 * hash(i * 3.9); const p = I.place(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 0.9 + 0.4 * hash(i * 6), ry: hash(i) * 6 }); }
    palms(I.group, pl);
    const bushes = []; for (let i = 0; i < 60; i++) { const a = PI / 2 + (hash(i * 9.1) - 0.5) * 2.4, u = 0.3 + 0.42 * hash(i * 5.3); const p = I.place(u, a); bushes.push({ x: p.x, y: p.y + 0.6, z: p.z, s: 1.6 + 1.6 * hash(i), ry: hash(i * 2) * 6 }); }
    scatter(I.group, bushGeo(), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), bushes, ['#3f8a30', '#5a9e36', '#2f7a2c', '#6aa83c']);
    const rocks = []; for (let i = 0; i < 26; i++) { const a = PI / 2 + (hash(i * 4.4) - 0.5) * 1.6, u = 0.9 + 0.16 * hash(i * 2.2); const p = I.place(u, a); rocks.push({ x: p.x, y: p.y - 0.3, z: p.z, s: 0.8 + 1.8 * hash(i * 3), ry: hash(i) * 6 }); }
    scatter(I.group, rockGeo(), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), rocks, ['#8a7d6c', '#a09078', '#6e6458']);
    // driftwood on the beach (the log pile it came from)
    const dw = new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 0.9 });
    for (let i = 0; i < 3; i++) { const g = new THREE.CylinderGeometry(0.17 * S, 0.18 * S, 4.0 * S, 14); g.rotateZ(PI / 2); const m = new THREE.Mesh(g, dw); m.position.set((2.5 + 0.2 * i) * S, (I.heightAt(2.5 * S - I.group.position.x, -4.6 * S - I.group.position.z) + 0.17 * S + (i === 2 ? 0.3 * S : 0)), (-4.4 - 0.36 * i + (i === 2 ? 0.18 : 0)) * S); m.castShadow = m.receiveShadow = true; scene.add(m); } }
  // more islands on the horizon
  for (const [x, z, r, sd] of [[-900, 1400, 80, 3], [1300, 900, 60, 5], [400, 2600, 110, 9]]) { const I2 = makeIsland({ seed: sd, R: r, top: 6, peak: 18, segs: 64, rings: 18 }); I2.group.position.set(x, 0, z); scene.add(I2.group); const pl = []; for (let i = 0; i < 14; i++) { const p = I2.place(0.3 + 0.4 * hash(i + sd), hash(i * 3 + sd) * 2 * PI); pl.push({ x: p.x, y: p.y, z: p.z, s: 0.9, ry: i }); } palms(I2.group, pl); }
  W.sea = makeSea(scene, { color: '#0f6aa8' }); W.sea.u.uZen.value.set('#3f86d8'); W.sea.u.uHor.value.set('#d4e8f2'); W.sea.u.uRefl.value = 0.7;
  // the raft
  W.R = RF.raft(); scene.add(W.R.g);
  W.ride = new THREE.Group(); scene.add(W.ride);
  W.knife = RF.knife(); scene.add(W.knife);
  W.gulls = makeGulls(3); scene.add(W.gulls);
  // effects: puffs (splashes, chips, sweat), foam rings, the wake
  W.puffs = []; for (let i = 0; i < 220; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, opacity: 0.5 })); m.visible = false; m.userData.noAO = true; scene.add(m); W.puffs.push(m); }
  W.rings = []; for (let i = 0; i < 12; i++) { const m = RF.ringMesh(); scene.add(m); W.rings.push(m); }
  { const f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#f2faff', map: softTex, transparent: true, opacity: 0.7, depthWrite: false }), 140); f.frustumCulled = false; f.userData.noAO = true; scene.add(f); W.wake = f; }
  W.rimP = new THREE.DirectionalLight('#ffd6a8', 0.7); scene.add(W.rimP, W.rimP.target);
  // the cast (they ride with the raft)
  W.cast = CAST.map((sp) => makeOne(sp, W.ride)); W.c = Object.fromEntries(W.cast.map((c) => [c.sp.k, c]));
  W.fxA = installActionFX(ctx);
  W.cm = installColorMono(ctx);
  window.__ep1025 = { W, THREE, ctx };
  return expose(ctx, renderAt, 61.9, {});
}
