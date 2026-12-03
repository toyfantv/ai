// Remake of Glopsicle's YouTube Short "The nonchalant friend" (rBttX9PrOR4), 63.0 s on the reference's own audio, 9:16, 60 fps.
// Two friends wake up adrift in a small boat. Biggie (pink hoodie) panics; his friend (mint tee) could not care less: he threw
// the paddle overboard because it poked him, calls the ocean "not that deep", sees a "buoy", and stops Biggie waving down a
// plane ("embarrassing"). Biggie tips him over the side; he sinks, unbothered: "I'm just not worried about it." Biggie takes his
// spot in the boat and laughs.
// Set: engine/skiff821.js (a code-built white skiff with an open floor and a stern bench only: nobody reclines through a thwart),
// the paddle, a life-vest pillow, the ring buoy, the seaplane (engine/rowed767.js) towing an ad banner, code gulls; Polyfork rope
// coil + camp cooler. The open sea: the shader sea (engine/popquiz762.js) + the clear-day Ponlai plate ring (fight_sky0..5,
// engine/homework761.js skyRing) + the ponlook finish (height haze, metered exposure, edge-aware local tone, LUT).
// Lip sync from faster-whisper word times (build/ep821/timeline.json lines[].words).
// Colour vs mono: "I'm about five seconds from eating you!" - the world drops to mono, Biggie stays in colour.
// NO GHOSTING (the user's ask): ctx.pro.shutter = 0, so the 4 sub-frames all sample the frame's own time t (jittered only:
// anti-aliasing, never motion trails); no fades or crossfades of models (everything is on / off on the frame's own time tq);
// the impact frame is one clean frame (no blend); the ponlook local tone is the edge-aware version (no halos round moving edges);
// nothing see-through on the cast or props (the seaplane's prop-blur disc is never used: blades only).
//   tools/ep821/st.sh 0.5 1 2 3        stills on the Intel graphics (no gpu lock)   ?dbgcam=x,y,z,lx,ly,lz,fov (metres, boat frame)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { loadPlate } from '../engine/nightglass.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { splashes } from '../engine/castle781.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { sea as seaMesh } from '../engine/popquiz762.js';
import { skyRing } from '../engine/homework761.js';
import { seaplane } from '../engine/rowed767.js';
import { S, SOLE, BENCH, skiff, paddle, lifeVest, lifeRing, banner, gulls } from '../engine/skiff821.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const PINK = 'farm_daniel', MINT = 'farm_bacon_hair';
const QP = 1.0, QM = 0.94;                 // Biggie is the bigger one
const SEAY = -2.0, DRAFT = 0.2;            // the sea mesh's height; the boat sits 0.2 m deep
const BY = SEAY - DRAFT * S;               // the boat's keel height (scene units)
const deg = THREE.MathUtils.degToRad;
const dirOf = (y, e) => v3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
const SUN_YAW = deg(30), SKY_OFF = THREE.MathUtils.radToDeg(SUN_YAW) - 83;
const ENV = { ...DAY, ...P({ top: '#4f8fd8', horizon: '#d6e8f4', haze: '#cddff0', sunColor: '#fff0d8', hemiSky: '#d8ebff', hemiGround: '#8fa7b8' }),
  sunDir: dirOf(SUN_YAW + deg(150), deg(48)), sunI: 3.0, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.5, exposure: 1.0, bloom: 0.02, vig: 0, saturation: 1.16, contrast: 1.04,
  clarity: 0.14, bounce: 0.45, fogNear: 1500, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the timeline (the reference's word times) ----
const T = {
  wake: 0.0, what: 2.5, asleep: 3.02, yeah: 3.76, yawn: [4.0, 4.7], back: 6.32, tool: 7.7, drift: 8.78, chill: 9.7, guess: 11.88, paddle: 13.68,
  poking: 15.04, whatP: 18.02, threw: 18.5, groan: 20.92, broStop: 21.3, die: 23.62, deep: 25.5, ocean: 27.56, corny: 29.48, shut: 32.42,
  buoy: 35.3, where: 36.5, letme: 37.32, eat: 38.7, eatHit: 40.42, damn: 41.42, friends: 44.28, plane: 46.4, down: 47.8, broBro: 49.02,
  pull: 49.15, embar: 51.12, grin: 53.2, lift: 53.62, toss: 53.95, splash: 54.45, temple: 54.9, sink: 55.83, under: 58.55, end: 63.0,
};
const IMPACT = [{ f: Math.round(T.eatHit * 60), mode: 1, n: 1 }];   // one clean frame on "EATING"

// ---- helpers (as ep799) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)).applyMatrix4(_m4.identity()); };
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k * (up.y > 0.3 ? 1 : 0.4);
  c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, sd, T0, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / c.q;
}
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s] * c.q / 0.93, y * c.q / 0.93, z * c.q / 0.93));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const M = (x, y, z) => v3(x * S, y * S, z * S);                    // metres -> scene units
const BL = (x, y, z) => W.boatG.localToWorld(M(x, y, z));          // boat-local metres -> world (with the boat's bob)
const CF = (x, y, z) => M(x, y, z).add(v3(0, BY, 0));              // the camera frame: boat-local metres without the bob

// ---- lip sync: the word under t (lines[].words from faster-whisper) ----
function talkOf(role, t) {
  for (const L of ctx.TL.lines) {
    if (L.role !== role || t < L.start - 0.02 || t > L.end + 0.02) continue;
    for (const [s, e, w] of L.words) if (t >= s && t < Math.max(e, s + 0.12)) return visemeAt(w, s, Math.max(e, s + 0.12), t) || (/^o/i.test(w) ? 'O' : null);
    return null;
  }
  return null;
}
const speaking = (role, t) => ctx.TL.lines.some((L) => L.role === role && t >= L.start - 0.05 && t <= L.end + 0.05);
function face(c, role, name, t, ph, o = {}) {
  const vz = o.mute ? null : talkOf(role, t);
  c.setFace(name, { blink: o.closed ? true : o.open ? false : blinkAt(t, ph), viseme: vz || undefined, gaze: o.gaze });
}

// ---- the boat's bob (pure in t) ----
function boatAt(t) {
  const g = W.boatG; g.position.set(0, BY + 0.05 * S * Math.sin(t * 1.3) + 0.02 * S * Math.sin(t * 2.3 + 1), 0);
  let rz = 0.025 * Math.sin(t * 1.1 + 0.6), rx = 0.018 * Math.sin(t * 0.9);
  // the shove rocks it: a lurch to starboard (+x) as he goes over, then a damped roll back
  const a = t - T.toss; if (a > -0.3) rz += -0.09 * Math.exp(-Math.max(0, a) * 2.2) * Math.sin(Math.max(0, a + 0.3) * 6.5);
  g.rotation.set(rx, 0, rz); g.updateMatrixWorld(true);
}

// ---- Mint: reclined on the floor, his back on the life vest against the stern bench ----
const MZ = -0.62;                         // his hips' z (m)
function recline(c, k = 1, lean = 1.02, z = MZ) {
  rs(c); c.root.position.copy(M(0, SOLE, z)); c.root.rotation.y = 0;
  c.hips.position.y = W.sitHip[c === W.mint ? 'm' : 'p'] / c.q;
  c.torso.rotation.x = -lean * k;
  for (const s of [0, 1]) { c.legs[s].rotation.x = -1.5 + (s ? 0.05 : -0.04); c.knee[s].rotation.x = 0.22 + (s ? 0.1 : 0); }
  c.legs[0].rotation.z = 0.06; c.legs[1].rotation.z = -0.06;
}
function behindHead(c, s, open = 0) {   // a hand cupped behind the head
  c.root.updateMatrixWorld(true);
  const hd = c.head.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), x = v3(1, 0, 0).applyQuaternion(q), yv = v3(0, 1, 0).applyQuaternion(q), zv = v3(0, 0, 1).applyQuaternion(q);
  const sx = Math.sign(c.arms[s].getWorldPosition(v3()).sub(c.torso.getWorldPosition(v3())).dot(x)) || 1;
  return hd.clone().addScaledVector(x, sx * (0.55 + open) * c.q).addScaledVector(yv, 0.35 * c.q).addScaledVector(zv, -0.75 * c.q);
}
function chestPt(c, dx, dy, dz) { c.root.updateMatrixWorld(true); return c.torso.localToWorld(v3(dx, dy, dz)); }
function crossArms(c, k = 1) { for (const s of [0, 1]) { const tg = chestPt(c, -0.35 * c.sx[s] / c.q * c.q, 1.05, 0.85); reach(c, s, tg, v3(c.sx[s], -0.6, 0.6), k); } }

function poseMint(t, sh) {
  const c = W.mint; c.root.visible = true; c.root.parent !== W.boatG && W.boatG.add(c.root);
  let fc = 'sleepy', closed = true, look = null, lean = 1.02, hands = 'head', gz;
  if (t >= T.toss) return mintOverboard(t, sh);
  const sp = speaking('G', t);
  if (t < T.what - 0.05) { fc = 'sleepy'; closed = true; }
  else if (t < T.asleep + 0.6) { fc = 'bored'; closed = false; look = H(W.pink); }
  else if (t < T.back - 0.1) { fc = t > T.yawn[0] && t < T.yawn[1] ? 'gasp' : 'bored'; closed = t > T.yawn[0] && t < T.yawn[1]; look = H(W.pink); }
  else if (t < T.chill - 0.15) { fc = 'sleepy'; closed = t > 7.4; look = H(W.pink); }
  else if (t < T.guess) { fc = 'bored'; closed = false; hands = 'raise'; look = H(W.pink); }
  else if (t < T.poking - 0.1) { fc = 'sleepy'; closed = true; }
  else if (t < T.threw - 0.1) { fc = 'bored'; closed = false; hands = t > 16 ? 'shrug' : 'head'; look = H(W.pink); }
  else if (t < T.groan) { fc = 'bored'; closed = false; hands = 'throw'; lean = 0.8; look = H(W.pink); }
  else if (t < T.die) { fc = 'bored'; closed = false; hands = 'cross'; lean = 0.9; look = H(W.pink); }
  else if (t < T.deep - 0.1) { fc = 'sleepy'; closed = true; hands = 'cross'; lean = 0.95; }
  else if (t < T.ocean) { fc = 'smirk'; closed = false; hands = 'head'; look = H(W.pink); }
  else if (t < T.corny - 0.1) { fc = 'sleepy'; closed = true; hands = 'head'; }
  else if (t < T.shut) { fc = 'skeptic'; closed = false; hands = 'cross'; lean = 0.62; look = H(W.pink); }
  else if (t < T.buoy - 0.1) { fc = 'sleepy'; closed = true; hands = 'cross'; lean = 0.85; }
  else if (t < T.where) { fc = 'sleepy'; closed = true; hands = 'cross'; lean = 0.85; }
  else if (t < T.letme - 0.05) { fc = 'sleepy'; closed = true; hands = 'cross'; lean = 0.85; }
  else if (t < sh0Of('eat')) { fc = 'bored'; closed = false; hands = 'cross'; lean = 0.85; look = H(W.pink); }
  else if (t < sh0Of('mintCU3')) { fc = 'sleepy'; closed = true; hands = 'limp'; lean = W.grabLean(t); }
  else if (t < T.friends) { fc = t < T.damn - 0.1 ? 'sleepy' : 'bored'; closed = t < T.damn - 0.1; hands = 'head'; look = H(W.pink); }
  else if (t < T.broBro - 0.1) { fc = 'sleepy'; closed = true; hands = 'head'; }
  else if (t < T.embar - 0.1) { fc = 'bored'; closed = false; hands = 'pull'; look = H(W.pink); }
  else if (t < T.grin) { fc = 'smirk'; closed = false; hands = 'head'; look = H(W.pink); }
  else { fc = 'sleepy'; closed = true; hands = 'limp'; lean = lerp(1.02, 0.55, smooth(T.lift - 0.05, T.toss, t)); }
  if (sp && fc === 'sleepy' && !closed) fc = 'bored';
  recline(c, 1, lean);
  // the lift: hips raised off the floor in Biggie's hands (T.lift .. T.toss)
  if (t > T.lift - 0.05) { const u = smooth(T.lift - 0.05, T.toss, t); c.root.position.y += u * 0.45 * S; c.root.position.x += u * 0.12 * S; }
  c.root.updateMatrixWorld(true);
  const pole = (s) => v3(c.sx[s] * 1, -0.4, -0.2);
  if (hands === 'head') for (const s of [0, 1]) reach(c, s, behindHead(c, s), v3(c.sx[s], 0.6, -0.3));
  else if (hands === 'raise') { reach(c, 1, behindHead(c, 1), v3(c.sx[1], 0.6, -0.3)); const u = Math.sin(clamp((t - T.chill) / 0.5) * Math.PI / 2); reach(c, 0, lp3(behindHead(c, 0), chestPt(c, 0.8 * c.sx[0], 2.6, 1.6), u), pole(0)); }
  else if (hands === 'shrug') { reach(c, 1, behindHead(c, 1), v3(c.sx[1], 0.6, -0.3)); reach(c, 0, chestPt(c, 1.2 * c.sx[0], 1.4 + 0.15 * Math.sin(t * 6), 1.3), pole(0)); }
  else if (hands === 'throw') { reach(c, 1, behindHead(c, 1), v3(c.sx[1], 0.6, -0.3)); const u = arc(t, 18.96, 19.4); const back = chestPt(c, 1.1 * c.sx[0], 2.4, -0.2), out = chestPt(c, 1.0 * c.sx[0], 2.7, 2.2); reach(c, 0, u < 0.5 ? lp3(chestPt(c, 1.2 * c.sx[0], 1.2, 1.2), back, u * 2) : lp3(back, out, (u - 0.5) * 2), pole(0)); }
  else if (hands === 'cross') crossArms(c);
  else if (hands === 'pull') { reach(c, 1, behindHead(c, 1), v3(c.sx[1], 0.6, -0.3)); reach(c, 0, W.pullPt ? W.pullPt : chestPt(c, 1, 2, 1.5), v3(c.sx[0], -0.5, 0)); }
  else if (hands === 'limp') for (const s of [0, 1]) reach(c, s, chestPt(c, 1.25 * c.sx[s], 0.3, 0.6), pole(s));
  if (look) lookAtP(c, look, 0.7); else { c.neck.rotation.x = 0.15; c.neck.rotation.y = 0.12; }
  face(c, 'G', fc, t, 0.55, { closed: closed && !sp ? true : closed && sp ? true : false, open: !closed, gaze: gz });
  if (closed && sp) c.setFace(fc, { blink: true, viseme: talkOf('G', t) || undefined });
}
// over the side, into the water, floating on his back, sinking
function mintOverboard(t, sh) {
  const c = W.mint; if (c.root.parent !== W.scene) W.scene.add(c.root);
  rs(c); c.root.rotation.order = 'YXZ';
  const a = t - T.toss;
  // the throw: from his lifted pose in the boat (world) over the starboard gunwale, a half roll, into the water at +x
  const p0 = W.boatG.localToWorld(M(0.12, SOLE + 0.45, MZ)), p1 = v3(2.3 * S, SEAY - 0.35 * S, MZ * S);
  const dur = T.splash - T.toss;
  for (const s of [0, 1]) { c.legs[s].rotation.x = -1.1 + 0.3 * Math.sin(a * 9 + s * 2) * (a < dur ? 1 : 0); c.knee[s].rotation.x = 0.4; }
  if (a < dur) {
    const u = a / dur, p = lp3(p0, p1, u); p.y += 1.3 * S * 4 * u * (1 - u);
    c.root.position.copy(p).add(v3(0, -W.sitHip.m * 0.9, 0)); c.hips.position.y = W.sitHip.m / c.q;
    c.root.rotation.set(-lerp(0.55, 1.5, u), lerp(0, 0.35, u), lerp(0, -1.2, easeInOut(u)));
    for (const s of [0, 1]) reach(c, s, chestPt(c, 1.6 * c.sx[s], 2.2 + 0.5 * Math.sin(a * 14 + s), 0.6), v3(c.sx[s], -0.3, 0));
    face(c, 'G', 'sleepy', t, 0.55, { closed: true, mute: true });
    return;
  }
  // in the water: on his back, hands behind his head, bobbing; from T.sink he sinks slowly, the face last; gone at T.under
  const b = t - T.splash, sink = smooth(T.under - 0.55, T.under + 0.3, t);
  const fl = v3(2.3 * S, SEAY + 0.05 * S * Math.sin(t * 1.6), MZ * S);
  c.root.position.copy(fl).add(v3(0, -0.13 * S - sink * 1.5 * S - 0.5 * S * Math.exp(-b * 3), 0));
  c.hips.position.y = W.sitHip.m / c.q;
  c.root.rotation.set(-1.42 - 0.04 * Math.sin(t * 1.1), 0.5 + 0.06 * Math.sin(t * 0.4), 0.03 * Math.sin(t * 1.3));
  for (const s of [0, 1]) { c.legs[s].rotation.x = -0.1; c.knee[s].rotation.x = 0.15; }
  c.legs[0].rotation.z = 0.25; c.legs[1].rotation.z = -0.25;
  c.root.updateMatrixWorld(true);
  for (const s of [0, 1]) reach(c, s, behindHead(c, s, 0.05), v3(c.sx[s], 0.6, -0.3));
  c.neck.rotation.x = -0.1;
  c.root.visible = t < T.under + 0.4;
  face(c, 'G', speaking('G', t) ? 'bored' : 'sleepy', t, 0.55, { closed: !speaking('G', t) || t > 57.4 });
}

// ---- Biggie (pink) ----
const PZ = 0.78;                 // where he stands (m)
const GZ = 0.36;                 // where he stands to grab Mint (just past Mint's feet)
function posePink(t, sh) {
  const c = W.pink; rs(c); c.root.visible = true;
  const at = (x, z, yaw) => { c.root.position.copy(M(x, SOLE, z)); c.root.rotation.y = yaw; };
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)], crouch = 0, lean = 0, closed = false;
  const toMint = Math.PI, down = (s) => side(c, s, 0.9, 2.7, 0.3), up = (s, w = 0) => side(c, s, 2.5 + 0.3 * w, 6.5 + 0.4 * w, 0.25);
  const cross = (s) => side(c, s, -0.35, 3.25, 1.0), brow = (s) => side(c, s, 0.5, 5.35, 1.05), temple = (s) => side(c, s, 0.85, 5.55, 0.35);
  const hips = (s) => side(c, s, 1.25, 2.95, 0.05), fist = (s, k) => side(c, s, 1.5, 3.6 + 0.25 * k, 0.75), wide = (s, k = 0) => side(c, s, 2.7, 4.3 + 0.4 * k, 0.6);
  const sp = speaking('P', t);
  if (t >= sh0Of('end')) return pinkEnd(t);
  at(0.05, PZ, toMint);
  const flap = (k) => Math.sin(t * k);
  if (t < T.what) { fc = 'terrified'; at(0.05, PZ, toMint + 0.6); for (const s of [0, 1]) ar[s] = up(s, flap(14 + s * 3)); look = H(W.mint); }
  else if (t < T.asleep) { fc = 'scream'; for (const s of [0, 1]) ar[s] = wide(s, 0.3); look = H(W.mint); }
  else if (t < T.yeah) { fc = 'scream'; const u = smooth(T.asleep, T.asleep + 0.15, t); for (const s of [0, 1]) ar[s] = lp3(wide(s), up(s), u); look = H(W.mint); }
  else if (t < T.tool - 0.1) { fc = t < 5.2 ? 'shocked' : 'skeptic'; for (const s of [0, 1]) ar[s] = down(s); look = H(W.mint); }
  else if (t < T.chill - 0.05) { fc = t < T.drift - 0.05 ? 'angry' : 'fury'; lean = 0.32; for (const s of [0, 1]) ar[s] = t < T.drift - 0.05 ? fist(s, 0) : wide(s, flap(9) * 0.5); look = H(W.mint); }
  else if (t < T.guess) { fc = 'skeptic'; for (const s of [0, 1]) ar[s] = down(s); look = H(W.mint); }
  else if (t < T.paddle - 0.1) { fc = 'nervous'; ar[0] = down(0); ar[1] = side(c, 1, 0.55, 5.0, 0.95); look = H(W.mint); }
  else if (t < T.poking - 0.1) { fc = 'surprised'; at(0.05, PZ, toMint + 0.9 * Math.sin(arc(t, T.paddle, T.poking) * Math.PI * 1.4)); ar[0] = down(0); ar[1] = brow(1); look = null; }
  else if (t < T.whatP - 0.05) { fc = 'suspicious'; for (const s of [0, 1]) ar[s] = hips(s); look = H(W.mint); }
  else if (t < T.groan - 0.1) { fc = 'shocked'; for (const s of [0, 1]) ar[s] = down(s); look = H(W.mint); }
  else if (t < T.die - 0.05) { fc = t < 21.6 ? 'pain' : 'sad'; closed = t < 21.6; lean = t < 21.6 ? -0.18 : 0; for (const s of [0, 1]) ar[s] = side(c, s, 1.05, 6.2, -0.25); look = t < 21.6 ? null : H(W.mint); }
  else if (t < T.deep) { fc = 'fury'; lean = 0.2; for (const s of [0, 1]) ar[s] = wide(s, flap(8) * 0.6); look = H(W.mint); }
  else if (t < T.ocean - 0.05) { fc = 'angry'; crouch = 0.08; for (const s of [0, 1]) ar[s] = fist(s, Math.abs(flap(18)) * 0.6); look = H(W.mint); }
  else if (t < T.corny) { fc = 'scream'; at(0.05, PZ, toMint + 0.35 * Math.sin(t * 5)); for (const s of [0, 1]) ar[s] = up(s, flap(11 + s * 4)); look = null; }
  else if (t < T.where - 0.05) { fc = t < T.shut - 0.4 ? 'angry' : t < T.buoy ? 'angry' : 'surprised'; for (const s of [0, 1]) ar[s] = cross(s); pole0 = [v3(1, -0.4, 0), v3(-1, -0.4, 0)]; look = t > 33.0 && t < T.buoy ? v3(60, 6, 40) : H(W.mint); }
  else if (t < T.letme) { fc = 'happy'; at(0.05, PZ, toMint - 1.2); ar[0] = down(0); ar[1] = brow(1); look = v3(-80, 6, -30); }
  else if (t < sh0Of('eat')) { fc = 'angry'; for (const s of [0, 1]) ar[s] = cross(s); look = H(W.mint); }
  else if (t < sh0Of('mintCU3')) {                                          // the grab: leans down over him, both hands on his shirt
    fc = 'fury'; at(0.05, GZ, toMint); const g0 = sh0Of('eat'); lean = 0.95 * smooth(g0, T.eat + 0.05, t); crouch = 0.42 * smooth(g0, T.eat + 0.05, t);
    W.grabbing = smooth(g0 + 0.05, T.eat + 0.1, t); look = H(W.mint);
  }
  else if (t < T.friends - 0.1) { fc = 'angry'; for (const s of [0, 1]) ar[s] = cross(s); look = H(W.mint); }
  else if (t < T.plane) { fc = 'sad'; closed = t > 44.4 && t < 45.0; at(0.05, PZ, toMint - 2.4); ar[0] = down(0); ar[1] = side(c, 1, 0.65, 5.1, 0.95); look = null; }
  else if (t < T.broBro + 0.12) { fc = 'happy'; at(0.05, PZ, toMint - 2.0 + 0.25 * smooth(T.plane, T.plane + 0.4, t)); for (const s of [0, 1]) ar[s] = up(s, flap(12 + s * 2.5)); look = W.plane.position.clone(); }
  else if (t < T.embar - 0.2) {                                   // his wrist pulled down by Mint's hand
    fc = 'skeptic'; at(0.05, PZ, toMint - 1.75); const u = smooth(T.broBro + 0.12, T.broBro + 0.45, t);
    ar[0] = lp3(up(0, 0), down(0), smooth(T.broBro, T.broBro + 0.4, t)); ar[1] = lp3(up(1, 0), side(c, 1, 1.0, 3.6, 0.9), u); look = H(W.mint);
    W.pullPt = null;
  }
  else if (t < T.grin) { fc = 'angry'; at(0.05, PZ, toMint - 1.4); for (const s of [0, 1]) ar[s] = down(s); look = H(W.mint); }
  else if (t < T.temple - 0.1) {                                  // the grin, then the lift and the shove over the side
    fc = 'grin'; const w = smooth(T.grin, T.grin + 0.3, t); at(lerp(0.05, 0.12, w), lerp(PZ, GZ, w), toMint - lerp(1.4, 0.35, w)); crouch = 0.3 * smooth(T.grin + 0.3, T.lift, t) * (1 - smooth(T.toss, T.toss + 0.3, t)); lean = 0.45 * smooth(T.grin + 0.3, T.lift, t) * (1 - smooth(T.toss + 0.05, T.toss + 0.35, t));
    W.lifting = t > T.grin + 0.3 && t < T.toss + 0.08; look = H(W.mint);
    if (t < T.grin + 0.35) { ar[0] = down(0); ar[1] = lp3(down(1), side(c, 1, 1.3, 6.6, 0.6), w); }
    else if (!W.lifting) for (const s of [0, 1]) ar[s] = side(c, s, 1.3, 4.4, 1.6);
  }
  else if (t < sh0Of('sink')) { fc = 'smug'; closed = true; for (const s of [0, 1]) { ar[s] = behindHead(c, s); pole0[s] = v3(c.sx[s], 0.6, -0.3); } look = null; at(0.05, PZ - 0.2, toMint - 0.9); }   // hands behind his head: Mint's own pose, peace
  else { fc = 'sleepy'; closed = true; for (const s of [0, 1]) ar[s] = down(s); }
  legs(c, 0, 0, crouch); c.torso.rotation.x = lean;
  c.root.updateMatrixWorld(true);
  W.pinkArms = { ar, pole0 };
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, 'P', fc, t, 0.2, { closed });
}
// the end: he takes Mint's spot, hands behind his head, laughing
function pinkEnd(t) {
  const c = W.pink; recline(c, 1, 1.0, MZ + 0.05); c.root.updateMatrixWorld(true);
  for (const s of [0, 1]) reach(c, s, behindHead(c, s), v3(c.sx[s], 0.6, -0.3));
  c.neck.rotation.x = 0.1;
  const laughing = t > 58.85 && t < 61.0;
  c.setFace(laughing ? 'laugh' : 'smug', { blink: laughing ? true : blinkAt(t, 0.2), viseme: laughing && Math.sin(t * 19) > 0 ? 'A' : undefined });
}
// hands that hold the other body: run after both poses
function contacts(t) {
  const p = W.pink, m = W.mint;
  if (t > T.eat - 0.3 && t < T.damn) {     // fists in his shirt, at his chest's sides
    const k = W.grabbing || 0;
    for (const s of [0, 1]) { const tg = chestPt(m, (0.55 - 0.1 * s) * (s ? -1 : 1), 1.55, 0.62); reach(p, s, tg, v3(p.sx[s], -0.7, 0.2), Math.max(0.05, k)); }
  }
  if (W.lifting) {                         // under his arms, lifting
    for (const s of [0, 1]) { const tg = chestPt(m, (s ? -1 : 1) * 1.08, 1.4, 0.15); reach(p, s, tg, v3(p.sx[s], -0.6, 0.3)); }
  }
  if (t > T.broBro && t < T.embar - 0.2) { // Mint's hand closes on Biggie's right wrist and pulls it down
    p.root.updateMatrixWorld(true); const hand = p.elbow[1].localToWorld(v3(0, -p.J.fa * 0.9, 0));
    const u = smooth(T.broBro - 0.05, T.broBro + 0.15, t); reach(m, 0, lp3(chestPt(m, 1.2 * m.sx[0], 2.0, 1.6), hand, u), v3(m.sx[0], -0.5, 0.2));
  }
}
// Mint's torso pulled up by the shirt while Biggie shouts in his face
W.grabLean = (t) => lerp(1.02, 0.55, smooth(T.eat - 0.1, T.eat + 0.25, t)) + 0.04 * Math.sin(t * 22) * smooth(T.eat, T.eat + 0.2, t) * (1 - smooth(T.damn - 0.4, T.damn - 0.1, t));

// ---- props ----
function propsAt(t, sh) {
  // the paddle: drifting far off the starboard bow (seen in the wide shots), a slow bob and spin
  const pd = W.paddle; pd.visible = t < T.sink; pd.position.set(8 * S, SEAY + 0.03 * S, -2.5 * S); pd.rotation.set(Math.PI / 2 + 0.04 * Math.sin(t * 1.4), 0.6 + t * 0.02, 0.04 * Math.sin(t));
  // the plane and its banner: across the sky from T.plane - 2.5 to past the end of the wave
  const u = (t - 43.0) / 14.0; W.plane.visible = t > 43.0 && t < 54.0;
  if (W.plane.visible) {
    const p = v3(-260, 66 + 2 * Math.sin(t * 0.8), (47.2 - t) * 24);
    W.plane.position.copy(p); W.plane.rotation.set(0, Math.PI + 0.03, 0.03 * Math.sin(t)); W.plane.set({ t, rpm: 22 });
    W.plane.updateMatrixWorld(true);
    const tail = W.plane.localToWorld(v3(0, 2.0, -5.0));   // the seaplane's own frame is in metres
    W.ban.position.copy(tail).add(v3(0, -0.5 * S, 3.2 * S)); W.ban.rotation.set(0, Math.PI / 2, 0); W.ban.set(t);
    const r = W.ban.rope; const lead = W.ban.worldToLocal(tail.clone()).multiplyScalar(1 / S); r.scale.set(1, lead.length(), 1); r.position.copy(lead.clone().multiplyScalar(0.5)); r.quaternion.setFromUnitVectors(v3(0, 1, 0), lead.clone().normalize());
  }
  W.ban.visible = W.plane.visible;
  if (Q.get('dbgban')) console.warn('BAN', t.toFixed(2), W.plane.position.toArray().map((x) => x.toFixed(1)).join(','), W.ban.position.toArray().map((x) => x.toFixed(1)).join(','), W.ban.visible);
  // gulls wheeling high over the boat (and far off), flapping
  const L = []; for (let i = 0; i < 7; i++) { const a = t * (0.18 + 0.05 * R1(i)) + i * 0.9, r = (24 + 18 * R1(i + 3)) * S / 3.4 * 3.4 / 3.4;
    L.push({ p: v3(Math.cos(a) * r * 1.0 + (i > 3 ? 60 : 0), 26 + 8 * R1(i + 7) + 2 * Math.sin(t + i), Math.sin(a) * r - 30 - (i > 3 ? 60 : 0)), yaw: -a, flap: 0.55, rate: 7 + R1(i) * 3, s: 1.0 }); }
  W.gulls.set(t, L);
}

// ---- VFX: the splash, the bubbles, the anime layer, the impact frame ----
function vfx(t, tq, cam, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, H(W.pink), cam); }
  const sp = [];
  if (tq >= T.splash) sp.push({ t0: T.splash, at: v3(2.3 * S, SEAY, MZ * S), n: 90, speed: 7, up: 18, size: 1.2, ring: 1.5 });
  if (tq >= T.splash + 0.15) sp.push({ t0: T.splash + 0.15, at: v3(2.0 * S, SEAY, (MZ + 0.4) * S), n: 30, speed: 4, up: 9, size: 0.8, ring: 1.0 });
  if (tq >= T.under) sp.push({ t0: T.under, at: v3(2.3 * S, SEAY, MZ * S), n: 14, speed: 1.2, up: 3.5, size: 0.5, ring: 0.8 });
  W.spl.set(t, sp);
  // bubbles where he went down (opaque little spheres popping on the surface: no see-through)
  { const n = W.bub.count, a = t - T.under; let k = 0; const Mx = new THREE.Matrix4();
    if (a > 0) for (let i = 0; i < n; i++) { const t0 = (i / n) * 4.0 + R1(i) * 0.3; const age = a - t0; if (age < 0 || age > 0.9) continue;
      const r = 0.25 + R1(i + 5) * 0.6, an = R1(i + 9) * 6.28, s = (0.06 + R1(i + 2) * 0.07) * S * (1 - age / 0.9 * 0.5);
      Mx.compose(v3(2.3 * S + Math.cos(an) * r * S, SEAY + 0.02 * S, MZ * S + Math.sin(an) * r * S), new THREE.Quaternion(), v3(s, s * 0.7, s)); W.bub.setMatrixAt(k++, Mx); }
    W.bub.count = Math.max(k, 0) || 0; W.bub.instanceMatrix.needsUpdate = true; W.bub.visible = k > 0; W.bub.count = n; for (let i = k; i < n; i++) W.bub.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
  // the anime layer: focus lines on the screams and the threat
  const afx = { focus: 0, streak: 0, impact: 0 };
  const fl = (a, d, k, cy = 0.55) => { if (t > a && t < a + d) Object.assign(afx, { focus: k * (1 - (t - a) / d), color: 'rgba(255,255,255,0.5)', cx: 0.5, cy, inner: 0.6 }); };
  fl(T.die + 0.85, 0.7, 0.6); fl(T.ocean + 1.05, 0.8, 0.65); fl(T.eat, 2.5, 0.75, 0.6); fl(T.toss, 0.5, 0.5, 0.5);
  if (sh === 'eat') afx.color = 'rgba(255,255,255,0.55)';
  W.afx.set(t, afx);
  // the sea: a foam collar round the boat, round him in the water
  const su = W.seaM.u; su.uT.value = t; su.uSun.value.copy(ENV.sunDir);
  if (t < T.splash) { su.uIsl.value.set(0, 0, -1e5); su.uIslR.value = 1; su.uWake.value = 0; }
  else { su.uIsl.value.set(0, 0, -1e5); su.uIslR.value = 1; su.uWake.value = 0; }
  W.seaM.update(t, cam.position);
}

// ---- shots (metres, the camera frame = the boat without its bob) ----
let SH = [];
const sh0Of = (n) => (SH.find((x) => x.name === n) || { t0: () => 1e9 }).t0();
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const C = (p, l, fov, extra = {}) => ({ pos: CF(...p), look: CF(...l), fov, ...extra });
  add('aerial', 0, (u) => C([0.6, 34 - 4 * u, 3.2], [0, 0.4, 0.3], 34));                                // tiny boat in the blue
  add('wide1', 1.21, (u) => C([24, 1.7, 3 - u], [0, 1.15, 0.2], 24));                                   // the boat on the horizon, Biggie flailing
  add('two', 2.96, (u) => C([5.4 - u * 0.2, 1.75, 0.1], [0, 1.05, 0.05], 50));                         // both of them, side-on
  add('ots1', 6.17, (u) => C([1.55, 2.55, 1.85 - u * 0.1], [-0.05, 0.5, MZ - 0.2], 48));             // over Biggie's shoulder down at Mint
  add('high', 8.71, (u) => C([1.9, 2.55, -2.5 + u * 0.1], [0.0, 1.0, 0.4], 58));                     // from the stern over Mint at Biggie
  add('wide2', 13.21, (u) => C([22, 1.9, -6 - u], [0, 1.2, 0.0], 26));                                  // "where's the paddle?"
  add('ots2', 17.25, (u) => C([1.55, 2.5, 1.8], [-0.05, 0.55, MZ - 0.2], 48));
  add('groan', 19.92, (u) => C([2.4, 1.35, -1.6 + u * 0.1], [0, 1.15, 0.55], 62));                      // Biggie, Mint low in the corner
  add('rage', 23.58, (u) => C([0.75, 1.55, -2.5 + u * 0.15], [0.0, 1.2, 0.7], 62));                    // up past Mint's feet at Biggie
  add('wide3', 27.46, (u) => C([7.5, 1.7, -9.5], [0, 1.3, 0.2], 26));                                    // "IT'S THE OCEAN!"
  add('mintCU', 29.5, (u) => C([0.6, 1.55, 0.42 - u * 0.04], [-0.02, 0.62, MZ - 0.32], 50));             // Mint, close: "so corny"
  add('pinkMed', 32.25, (u) => C([2.6, 1.5, 0.1], [0, 1.2, 0.35], 60));                                 // Biggie arms crossed, Mint low right
  add('mintCU2', 37.25, (u) => C([0.55, 1.5, 0.38], [-0.02, 0.62, MZ - 0.32], 48));
  add('eat', 38.58, (u) => C([0.38, 1.3 - u * 0.05, -1.5], [0.0, 1.2, 0.25], 60));                    // the threat, side-on, low
  add('mintCU3', 41.29, (u) => C([0.62, 1.6, 0.45 - u * 0.05], [-0.02, 0.62, MZ - 0.32], 50));
  add('wide4', 44.08, (u) => C([20, 2.2, 1.0], [0, 4.4, 0.6], 36));                                     // alone on the sea; the plane crosses
  add('wave', 47.71, (u) => C([2.8, 2.0, -1.0], [0.0, 1.05, 0.2], 62));                                // waving; the hand pulls him down
  add('shove', 53.96, (u) => C([3.3, 1.9, 2.7], [0.9, 0.85, -0.45], 64));                               // the grin, the lift, over the side
  add('relief', 55.0, (u) => C([3.4 - u * 0.15, 1.45, 1.4], [0.05, 1.3, 0.55], 62));                         // rubbing his temples: peace
  add('sink', 55.83, (u) => C([2.3 + 0.02, 4.8 - u * 0.4, MZ + 0.8], [2.3, -0.3, MZ + 0.05], 44));      // top-down on him in the water
  add('end', 59.38, (u) => C([3.4 + u * 4, 3.0 + u * 5, 3.4 + u * 4], [0, 0.6, -0.3], 52));             // pulling back: Biggie laughing in the boat
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome: the threat ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.eat && t < T.damn - 0.05) return cm.set({ mono: 1, contrast: 1.3, keepSat: 1.3, tint: '#cfd8e4', tintAmt: 0.25 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  boatAt(t);
  W.grabbing = 0; W.lifting = false;
  posePink(t, sh.name);
  poseMint(t, sh.name);
  if (t < T.toss) posePink(t, sh.name);          // Biggie's look follows Mint's final pose
  contacts(t);
  propsAt(t, sh.name);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: CF(o[0], o[1], o[2]), look: CF(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam, sh.name);
  colourAt(t);
  // a small handheld drift on the medium shots; a jolt on the threat and the shove (keyed on tq: every sub-frame agrees)
  const sk = (a, d, s) => (tq > a && tq < a + d ? s * (1 - (tq - a) / d) : 0);
  const shake = Math.max(sk(T.eatHit, 0.35, 0.9), sk(T.toss, 0.3, 0.6), sk(T.ocean + 1.05, 0.3, 0.4));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  const wide = ['aerial', 'wide1', 'wide2', 'wide3', 'wide4', 'end', 'sink'].includes(sh.name);
  frame(ctx, t, sh, { steady: false, shake: 0, shadowSpan: wide ? 40 : 14, capT: t });
  return sh.name;
}

// the cast's clothes recoloured (hoodie -> hot pink; tee -> mint): green-ish pixels only, so skin and hair stay as they are
async function recolour(c, hue, satK, lit) {
  const done = new Map(), jobs = [];
  c.root.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.map) return;
    const tx = o.material.map, im = tx.image; if (!im) return;
    if (done.has(tx)) { o.material = o.material.clone(); o.material.map = done.get(tx); return; }
    jobs.push((async () => {
      if (im.decode) { try { await im.decode(); } catch { /* already */ } }
      const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (!w) return;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, w, h), p = d.data; let n = 0;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn;
        if (dl < 0.08) continue; const s = dl / (1 - Math.abs(2 * l - 1) + 1e-6);
        let hh = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; hh *= 60; if (hh < 0) hh += 360;
        if (hh < 75 || hh > 185 || s < 0.18) continue;
        n++;
        const S2 = clamp(s * satK), L2 = clamp(l * lit.k + lit.add), C2 = (1 - Math.abs(2 * L2 - 1)) * S2, X = C2 * (1 - Math.abs(((hue / 60) % 2) - 1)), m0 = L2 - C2 / 2;
        const sec = Math.floor(hue / 60) % 6, rgb = [[C2, X, 0], [X, C2, 0], [0, C2, X], [0, X, C2], [X, 0, C2], [C2, 0, X]][sec];
        p[i] = (rgb[0] + m0) * 255; p[i + 1] = (rgb[1] + m0) * 255; p[i + 2] = (rgb[2] + m0) * 255;
      }
      if (!n) return;
      x.putImageData(d, 0, 0);
      const nt = new THREE.CanvasTexture(cv); nt.colorSpace = tx.colorSpace; nt.flipY = tx.flipY; nt.wrapS = tx.wrapS; nt.wrapT = tx.wrapT; nt.anisotropy = 8; nt.repeat.copy(tx.repeat); nt.offset.copy(tx.offset);
      done.set(tx, nt); o.material = o.material.clone(); o.material.map = nt; o.material.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
  // meshes sharing a texture that finished after them
  c.root.traverse((o) => { if (o.isMesh && o.material?.map && done.has(o.material.map)) { o.material = o.material.clone(); o.material.map = done.get(o.material.map); o.material.needsUpdate = true; } });
}

export async function setup() {
  ctx = await initStage('ep821', { look: 'pro', avatars: [PINK, MINT] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  // the reference's captions: one colour per speaker, lower third
  if (!ctx.cap.id) ctx.cap.id = 'cap821';
  const st = document.createElement('style'); st.textContent = `.pk{color:#ff7ad9}.mt{color:#8ff5d6}#${ctx.cap.id}{opacity:1 !important}`; document.head.appendChild(st);
  Object.assign(ctx.cap.style, { fontSize: '70px', top: '1300px', webkitTextStroke: '10px #1a0f22', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.4)', letterSpacing: '-0.5px', fontWeight: '900' });
  await loadAlti(['neutral', 'sleepy', 'bored', 'smirk', 'skeptic', 'suspicious', 'gasp', 'scream', 'terrified', 'fury', 'angry', 'shocked', 'surprised', 'nervous', 'pain', 'sad', 'happy', 'grin', 'laugh', 'smug', 'blink']);
  await loadPF(['rope-coil-776dcc', 'camp-cooler-8ba941']);
  // the boat group (bobs) and the skiff
  W.boatG = new THREE.Group(); W.boatG.rotation.order = 'YXZ'; scene.add(W.boatG);
  W.boat = skiff(); W.boatG.add(W.boat);
  W.vest = lifeVest(); W.boatG.add(W.vest);
  W.ring = lifeRing(); W.boatG.add(W.ring); W.ring.position.copy(M(-0.42, BENCH.top + 0.08, BENCH.z0 + 0.25)); W.ring.rotation.set(-Math.PI / 2 + 0.12, 0, 0.3);
  { const r = pf('rope-coil-776dcc', { s: 0.75 }); r.position.copy(M(0.18, SOLE, 1.5)); W.boatG.add(r);
    const k = pf('camp-cooler-8ba941', { s: 0.85, ry: Math.PI / 2 }); k.position.copy(M(-0.36, SOLE, 1.18)); W.boatG.add(k); W.cooler = k; }
  W.paddle = paddle(); scene.add(W.paddle);
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; W.boatG.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); return c; };
  W.pink = mk(PINK, '#f0c49a', QP); W.mint = mk(MINT, '#e8b88e', QM);
  U.skinGlow = 0.1;
  await recolour(W.pink, 322, 1.15, { k: 1.05, add: 0.12 });
  await recolour(W.mint, 160, 0.75, { k: 0.8, add: 0.32 });
  for (const ch of [W.pink, W.mint]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // the sitting hip height: the thigh's underside on the floor (the leg's own box, legs straight out)
  W.sitHip = {};
  for (const [k, c] of [['m', W.mint], ['p', W.pink]]) {
    rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.legs.forEach((l) => { l.rotation.x = -1.5; }); c.root.updateMatrixWorld(true);
    const b = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) b.expandByObject(o); });
    W.sitHip[k] = c.hipY * c.q - b.min.y + 0.01;
  }
  // the vest pillow behind Mint's shoulders, on the floor against the bench
  { const c = W.mint; recline(c, 1, 1.02); c.root.updateMatrixWorld(true); const back = c.torso.localToWorld(v3(0, 1.6, -0.75)); const lp = W.boatG.worldToLocal(back);
    W.vest.position.set(0, SOLE * S + 0.08 * S, lp.z - 0.05 * S); W.vest.rotation.set(-0.35, 0, 0); W.vestZ = lp.z / S; }
  // the seaplane + banner, the gulls, the sea
  W.plane = seaplane(); scene.add(W.plane); W.plane.scale.multiplyScalar(1);
  W.ban = banner(); scene.add(W.ban);
  W.gulls = gulls(7); scene.add(W.gulls);
  W.seaM = seaMesh(scene);
  { const u = W.seaM.u; u.uTop.value.set('#4f8fd8'); u.uHor.value.set('#a6c4e2'); u.uDeep.value.set('#0b4f8a'); u.uMid.value.set('#137eb0'); u.uShal.value.set('#2a9fc0'); u.uFogC.value.set('#9fbcd8'); u.uSunC.value.set('#fff4e0'); }
  // splash drops + rings, bubbles
  W.spl = splashes(scene, 400, 6);
  W.bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: '#eaf8ff', roughness: 0.15, emissive: '#7fc6e8', emissiveIntensity: 0.25 }), 60); W.bub.frustumCulled = false; scene.add(W.bub);
  // the sky: the clear-day Ponlai ring (ep766 / ep767's plates and gains)
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60 + SKY_OFF, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.sky = skyRing(scene, plates, { gain: 1.0, sea: '#2d649e', low: '#6a97cb', top: '#4a86d2', fadeTop: 0.35 }); }
  // a cool rim from behind, a soft warm fill
  { const rim = new THREE.DirectionalLight('#cfe0ff', 1.0); rim.position.set(-60, 45, 80); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.22); fill.position.set(40, 12, -30); scene.add(fill, fill.target); }
  W.shots = shots(); SH = W.shots;
  // the finish: Ponlai height haze, metered exposure, edge-aware local tone, the LUT (ep767's settings)
  scene.traverse((o) => { if ((o.isSprite || o.isPoints) && o.material) o.material.fog = false; });
  W.hf = heightFog(scene, { colour: '#cddff0', density: 0.0009, top: 2.0, falloff: 0.014 }); W.hf.hookAll();
  W.pl = installPonlai(ctx, { key: 0.24, strength: 0.4, maxEV: 0.6,
    localTone: { hinge: 0.2, high: 0.26, low: 0.16, width: 100 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.995, 0.985], shadows: { tint: [-0.004, 0.002, 0.012], sat: 0.96 }, mids: { tint: [0.004, 0.002, -0.002], sat: 1.05 }, highs: { tint: [0.01, 0.006, -0.006], sat: 0.97 },
      contrast: 0.08, bands: [{ hue: 32, width: 26, chroma: 0.06, bright: 0.01 }] } });
  // no ghosting: the local-tone base made edge-aware (ep762 / ep767's fix, in this episode's own pass; ponlook.js untouched)
  { const m = W.pl.hdr.material, re = /float b = 0\.0, w = 0\.0;[\s\S]*?b = b \/ w \* 0\.75 \+ log2\(L\) \* 0\.25;/;
    if (!re.test(m.fragmentShader)) console.warn('ponlook halo patch: pattern not found');
    else { m.fragmentShader = m.fragmentShader.replace(re, `float lc = log2(L), b = lc, w = 1.0;
      for (int i = 0; i < 24; i++) { float k = mod(float(i), 3.0); float a = float(i) * 0.2618 + k * 0.37;
        float r = k < 0.5 ? width : (k < 1.5 ? width * 0.6 : width * 0.3);
        vec2 o = px * r * vec2(cos(a), sin(a)); float l = log2(max(luma(texture2D(tDiffuse, vUv + o).rgb * ev), 1e-5));
        float dl = l - lc, wt = exp(-dl * dl * 0.78); b += l * wt; w += wt; }
      b = b / w * 0.75 + lc * 0.25;`); m.needsUpdate = true; } }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); W.cm.keep(W.pink.root);
  W.afx = installActionFX(ctx);
  // NO motion-blur accumulation: every sub-frame at t itself (jitter = anti-aliasing only)
  if (ctx.pro) ctx.pro.shutter = 0;
  window.__ep821 = { W, THREE, ctx, T };
  console.warn('ep821 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ sitHip: W.sitHip, vestZ: W.vestZ, shutter: ctx.pro?.shutter, samples: ctx.pro?.samples }));
  void easeOut; void lerp;
  return expose(ctx, renderAt, 38.9, T);
}
