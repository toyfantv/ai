// ep842 INV-042 "How You Invented the Escalator" (video-farm stories/oddtilt-originals/INV-042_escalator.md), ~37 s, 9:16, an
// original OddTilt-style video narrated by Brady J. Your friend waves from the mall's mezzanine; you take one step up the wooden
// stairs, sweat, and slump onto your back. You slam a plank over the stairs and pour a drum of oil on it; you run up, flip and
// slide down on your face. A canvas belt on two steel rollers with a 5 HP motor (Clever!: a grey freeze, the belt in colour):
// you ride it with your legs at the belt's angle. Steel steps hinge out of the belt and level off on chain tracks (Genius!).
// Your friend's sneaker catches in the gap at the top and he faceplants; you bolt down yellow comb plates, the glass
// balustrades snap on and the handrails start, in sync. He complains it's too slow (tapping his foot), so you bolt a jet
// turbine to the drive gear: an impact frame, cyan / pink shockwaves, lightning up the handrails, speed lines, and he goes up
// the escalator and through the skylight; low Earth orbit, dizzy, past a satellite; back in the mall you sip a Bloxy Cola while
// Animal Crossing shoppers ride calmly. Congratulations.
// Cast: farm_trend_street_boy (you), farm_trend_rich_boy (your friend), Alti Wyre faces; shoppers: Gojo, Sukuna (farm avatars)
// and Animal Crossing villagers (engine/acnh.js, this PC / RunPod only). Set and rig: engine/esc842.js; Polyfork CC BY parts.
// Timing: every beat is keyed to the narration's word times (build/ep842/timeline.json captions). Ghosting: discrete changes
// keyed on the frame's own time (W.ft), shake keyed on the frame time, a short shutter on the fast moments.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter, pose } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P as PE, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadModel, fitModel } from '../engine/unh770.js';
import { loadVillagers, makeVillager, walkBetween, blinkEyes } from '../engine/acnh.js';
import { lightShaft } from '../engine/shred797.js';
import * as TR from '../engine/tree805.js';
import * as E from '../engine/esc842.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_trend_street_boy', BRO = 'farm_trend_rich_boy', GOJO = 'farm_gojo', SUKU = 'farm_sukuna';
const YUJI = 'farm_yuji', LUFFY = 'farm_luffy', ZORO = 'farm_zoro', GOKU = 'farm_goku', TFT = 'farm_toy_fan_tv';   // the blocky anime extras + the TOY FAN TV cameo
const VILL = ['isabelle', 'raymond', 'rosie', 'punchy', 'marshal', 'kk_slider'];
const PFIDS = ['spare-engine-on-transport-db14e5', 'comm-satellite-fdc2cd', 'oil-drum-386c30', 'planter-f0dab0', 'alpine-bench-32fa62'];
const S = 3.4;
const R = TR.rnd;
const { H, Z0, Z1, WS, P, LF, LD, THETA } = E;
const V = 1.8;                         // the escalator's speed, studs a second
const SP = v3(0, 30000, 0);            // orbit
const VH = 3.7;                        // a typical villager's height (studs)

// ---- the timeline: line starts / ends and word times from the narration ----
const T = {};
function wordT(i, w, k = 0) {
  const L = ctx.TL.lines[i], cs = ctx.TL.captions.filter((c) => c.start >= L.start - 0.05 && c.start < L.end + 0.05);
  const hit = cs.filter((c) => c.text.toLowerCase().replace(/[^a-z0-9*']/g, ' ').split(/\s+/).includes(w.toLowerCase()));
  if (hit[k]) return hit[k].start;
  console.warn(`wordT: '${w}' not in line ${i}`); return L.start + (L.end - L.start) * 0.5;
}
function timeline() {
  const st = (i) => ctx.TL.lines[i].start, en = (i) => ctx.TL.lines[i].end;
  Object.assign(T, {
    l: [...Array(15).keys()].map((i) => [st(i), en(i)]),
    step: 0.25, sweat: 0.95, fall: Math.max(1.5, wordT(0, 'hates') - 0.25),
    slap: wordT(1, 'slap'), drench: wordT(1, 'drench'), pour: [wordT(1, 'drench') - 0.15, en(1) + 0.15],
    run: st(2) - 0.15, flip: wordT(2, 'slide'), face: wordT(2, 'face'),
    belt: st(3), motor: wordT(3, 'motorized'), board: wordT(3, 'spinning') - 0.35,
    clever: [st(4), st(5) - 0.02], ankles: st(5),
    flat: st(6), hinge: wordT(6, 'hinge'), genius: [st(7), st(8) - 0.02],
    snag: st(8), lace: wordT(8, 'shoelace'), eaten: wordT(8, 'eaten'),
    safety: st(9), bolt1: wordT(9, 'bolt'), bolt2: wordT(9, 'teeth'), rail: wordT(9, 'synced'),
    slow: st(10), turb: st(11), wire: wordT(11, 'wire'), spool: wordT(11, 'jet'),
    boom: wordT(12, 'launch'), ceil: 0, orbit: en(12) + 0.12, mall: 0, sip: 0, congr: st(14), end: ctx.dur,
  });
  T.ceil = T.boom + 0.22 + 0.15;
  T.mall = T.orbit + Math.max(1.3, (st(13) + (en(13) - st(13)) * 0.4) - T.orbit);
  T.sip = T.mall + 0.35;
}

// ---- the escalator's speed and its integral (studs travelled), a table built once ----
function speed(t) {
  if (t < T.motor) return 0;
  if (t < T.motor + 0.5) return V * smooth(T.motor, T.motor + 0.5, t);
  if (t < T.spool) return V;
  if (t < T.boom) return V + 2.2 * smooth(T.spool, T.boom, t);
  if (t < T.orbit) return lerp(V + 2.2, 60, smooth(T.boom, T.boom + 0.25, t));
  return V;
}
const DT = 1 / 1200; let PH = null;
function buildPhase() { const n = Math.ceil((ctx.dur + 2) / DT); PH = new Float64Array(n + 1); for (let i = 1; i <= n; i++) PH[i] = PH[i - 1] + speed((i - 0.5) * DT) * DT; }
function phase(t) { const x = clamp(t, 0, ctx.dur + 1.9) / DT, i = Math.floor(x); return lerp(PH[i], PH[i + 1], x - i); }
// a rider on the steps: boards at tb near sb, snapped to a step's centre
function rideS(tb, sb, t) { const ph = phase(tb); const d = (((ph - sb) % P) + P * 1.5) % P - P / 2; return sb + d + phase(t) - ph; }
const pathP = (s, x = 0) => { const p = E.pathAt(s); return v3(x, p.y, p.z); };

// ---- helpers ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS * c.root.scale.x, b = c.J.fa * QS * c.root.scale.x, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)); };
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
function armsUp(c, k = 1, wig = 0) { for (const s of [0, 1]) { c.arms[s].rotation.set(wig * Math.sin(s * 2 + wig * 9), 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function crossArms(c) { const a = side(c, 0, -0.35, 3.1, 0.75), b = side(c, 1, -0.35, 3.25, 0.8); reach(c, 0, a, v3(c.sx[0], -0.4, 0.6)); reach(c, 1, b, v3(c.sx[1], -0.4, 0.6)); }
// lift (or drop) the body so its lowest point rests on y = floor (no sinking into the floor on a landing)
function restOn(c, floor) { c.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.body ?? c.root); c.root.position.y += floor - b.min.y; c.root.updateMatrixWorld(true); }
// the body lying along `dir` (head first), its front facing `front` (a unit vector), the feet at p
function lie(c, p, headDir, front) { const y = headDir.clone().normalize(), z = front.clone().normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y); c.root.quaternion.setFromRotationMatrix(_m4.makeBasis(x, y, z)); c.root.position.copy(p); }
function kneel(c) { c.legs[0].rotation.x = -1.45; c.knee[0].rotation.x = 1.45; c.legs[1].rotation.x = 0.15; c.knee[1].rotation.x = 1.55; c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.95; }

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.03, held = null, wrench = false;
  W.drum.visible = false; W.can.visible = false;
  const stepAt = W.stairs.stepTop(0);
  if (ft < T.l[1][0]) {                                                   // the hook: one step, sweat, slump onto the back
    const z0 = Z0 + 2.6;
    if (ft < T.fall) {
      const u1 = smooth(0, T.step + 0.35, ft), u2 = smooth(T.step + 0.3, T.step + 0.8, ft);
      const p = v3(0, 1.4 * u2, lerp(z0, stepAt.z + 0.3, u1 * 0.55 + u2 * 0.45));
      place(c, p, Math.PI);
      if (ft < T.step + 0.8) { const k = Math.sin(clamp((ft - T.step) / 0.55) * Math.PI); c.legs[0].rotation.x = -1.1 * k; c.knee[0].rotation.x = 1.2 * k; }
      fc = ft < T.sweat ? 'focused' : 'pain'; lean = 0.15 + 0.15 * smooth(T.sweat, T.fall, ft);
      hr = side(c, 0, 1.3, 2.4, 0.6); hl = side(c, 1, 1.3, 2.4, 0.6);   // hands on the knees, panting
      look = W.bro.root.position.clone().add(v3(0, 4, 0));
    } else {                                                             // falls back: pivot on the feet, slides back off the step
      const u = smooth(T.fall, T.fall + 0.45, ft), e = u * u;
      const zf = lerp(stepAt.z + 0.3, Z0 + 0.7, smooth(0, 0.55, u)), yf = zf < Z0 + 0.25 ? 1.4 : 1.4 * (1 - smooth(0.35, 0.8, u));
      const a = -Math.PI / 2 * e;
      c.root.rotation.set(a, Math.PI, 0); c.root.position.set(0, yf, zf);
      armsUp(c, 0.25 + 0.5 * u); fc = u < 0.9 ? 'scream' : 'dizzy';
      if (u >= 1) { fc = 'dizzy'; c.root.rotation.x = -Math.PI / 2; }
      c.root.updateMatrixWorld(true); restOn(c, 0);
      c.root.position.y = Math.max(c.root.position.y, yf * (1 - e));
      face(c, fc, t, 0.2, { noBlink: true }); return;
    }
  } else if (ft < T.run) {                                                 // the plank and the oil: up on the mezzanine with the drum
    const top = v3(WS / 2 + 2.4, H, Z1 - 2.2); place(c, top, Math.PI * 0.82);
    W.drum.visible = true;
    const pk = smooth(T.pour[0], T.pour[0] + 0.5, ft);
    W.drum.position.copy(top).add(v3(-1.9, 0, 1.2)); W.drum.rotation.set(-1.25 * pk, 0, 0.0); W.drum.position.y = H + 0.02 + 1.2 * pk;
    W.drum.updateMatrixWorld(true);
    hr = W.drum.localToWorld(v3(0.95, 1.6, 0)); hl = W.drum.localToWorld(v3(-0.95, 1.4, 0)); lean = 0.18;
    fc = ft < T.slap + 0.5 ? 'grin' : 'focused'; look = W.ramp.at(0.5);
    if (ft < T.slap + 0.25) { hr = null; hl = null; W.drum.rotation.set(0, 0, 0); W.drum.position.y = H + 0.02; fc = 'smug'; }
  } else if (ft < T.belt) {                                                // runs up the ramp, flips, slides down on the face
    const tRun = T.run, tf = T.flip, tFace = T.face;
    if (ft < tf) {
      const u = smooth(tRun, tf, ft), p = W.ramp.at(lerp(0.0, 0.5, u), 0.02);
      place(c, p, Math.PI); c.root.rotation.x = W.ramp.angle * 0.35;
      pose(c, 'run', t); c.legs.forEach((l) => { l.rotation.x *= 0.8; }); fc = 'focused'; lean = 0.3;
      face(c, fc, t, 0.3); c.root.updateMatrixWorld(true); return;
    }
    const u = smooth(tf, tFace, ft), flip = smooth(tf, tf + 0.3, ft);
    const down = W.ramp.down(), nrm = W.ramp.normal();
    if (ft < tFace) {
      const p = W.ramp.at(lerp(0.5, 0.0, u), 0.0);
      // the flip: from upright to face-down along the slope (head first, downhill)
      const head = lp3(v3(0, 1, 0), down, flip).normalize(), frontV = lp3(v3(0, 0, -1), nrm.clone().negate(), flip).normalize();
      lie(c, p.addScaledVector(nrm, 0.55 * flip).addScaledVector(down, -4.6 * flip), head, frontV);
      armsUp(c, 0.9, 0.3); fc = 'scream';
    } else {                                                                 // on the floor, face down, slid out a little
      const k = smooth(tFace, tFace + 0.5, ft);
      lie(c, v3(0, 0.55, Z0 + 1.6 - 3.2 + 3.4 * k).add(v3(0, 0, 0)), v3(0, 0, 1), v3(0, -1, 0));
      c.root.position.z = Z0 + 1.0 + 2.0 * k; armsUp(c, 0.9); fc = 'pain';
      c.root.updateMatrixWorld(true); restOn(c, 0);
    }
    face(c, fc, t, 0.2, { noBlink: true }); c.root.updateMatrixWorld(true); return;
  } else if (ft < T.flat) {                                                  // the belt: the switch, then riding with the legs at the angle
    if (ft < T.board) {
      place(c, W.belt.motor.position.clone().add(v3(1.6, 0, 1.8)), -Math.PI * 0.7);
      hr = W.belt.motor.position.clone().add(v3(0.2, 1.9, 1.3 + 0.1 * smooth(T.motor - 0.2, T.motor, ft))); fc = ft < T.motor ? 'focused' : 'grin'; look = hr;
    } else {
      const d = Math.max(0, phase(ft) - phase(T.board)) + 0.4, z = Z0 - d * Math.cos(THETA), y = (Z0 - z) * Math.tan(THETA) + 0.03;
      const on = smooth(T.board, T.board + 0.35, ft);
      place(c, v3(0, y, z), Math.PI); c.root.rotation.x = THETA * on;            // the body perpendicular to the belt...
      c.torso.rotation.x = -THETA * 0.75 * on; c.knee.forEach((k) => { k.rotation.x = 0.35 * on; }); c.legs.forEach((l) => { l.rotation.x = -0.2 * on; });
      fc = ft < T.ankles ? 'grin' : 'pain'; lean = c.torso.rotation.x;
      hr = side(c, 0, 1.6, 3.0, 0.5); hl = side(c, 1, 1.6, 3.0, 0.5);
      if (ft >= T.ankles) { hr = side(c, 0, 1.8, 3.4, -0.2); hl = side(c, 1, 1.8, 3.4, -0.2); }
    }
  } else if (ft < T.snag) {                                                   // the steps: rides flat, arms crossed, smug
    const s = rideS(T.flat, W.youSFlat, ft), p = pathP(s), k = W.hingeK(ft, s);
    place(c, p, Math.PI); c.root.rotation.x = E.pathAt(s).a * k;
    c.torso.rotation.x = -E.pathAt(s).a * 0.75 * k; c.knee.forEach((q) => { q.rotation.x = 0.35 * k; });
    if (ft > T.hinge + 0.9) { crossArms(c); fc = 'smug'; } else { fc = k > 0.5 ? 'pain' : 'surprised'; hr = side(c, 0, 1.6, 3.0, 0.5); hl = side(c, 1, 1.6, 3.0, 0.5); }
    look = ft > T.hinge + 0.9 ? W.camPos.clone() : null;
    lean = c.torso.rotation.x;
  } else if (ft < T.slow) {                                                   // the snag / the safety fix: kneels at the top comb
    if (ft < T.safety) { c.root.visible = false; return; }
    place(c, v3(WS / 2 + 1.5, H, Z1 - LF - 1.4), -Math.PI * 0.62); kneel(c);
    c.root.updateMatrixWorld(true); restOn(c, H);
    wrench = true; const b = ft < T.bolt2 - 0.15 ? W.combBoltA : W.combBoltB;
    hr = b.clone().add(v3(0.25, 0.55, 0)); hl = b.clone().add(v3(0.35, 0.9, 0.5)); lean = 0.35; fc = 'focused'; look = b;
    if (ft > T.rail) { hr = null; hl = null; wrench = false; fc = 'smug'; look = W.camPos.clone(); lean = 0.05; }
  } else if (ft < T.orbit) {                                                  // the turbine: at the bottom by the drive box
    const at = W.drive.position.clone().add(v3(2.6, 0, -2.6)); place(c, at, ft >= T.turb && ft < T.spool ? yawTo(at, W.turbBolt) : -Math.PI * 0.35);
    if (ft < T.turb) { fc = 'skeptic'; look = W.bro.root.position.clone().add(v3(0, 4, 0)); }
    else if (ft < T.spool) { wrench = true; hr = W.turbBolt.clone(); hl = W.turbBolt.clone().add(v3(0.4, 0.5, 0.5)); lean = 0.3; fc = 'focused'; look = W.turbBolt; }
    else if (ft < T.boom) { fc = 'grin'; look = W.bro.root.position.clone().add(v3(0, 4, 0)); hr = side(c, 0, 1.2, 5.6, 0.8); }
    else { fc = 'laugh'; look = W.bro.root.position.clone(); hr = side(c, 0, 1.3, 5.8, 0.8); hl = side(c, 1, 1.3, 5.8, 0.8); }
  } else {                                                                  // the end: a Bloxy Cola by the escalator
    place(c, v3(WS / 2 + 3.6, 0, Z0 + 4.2), Math.PI * 0.18);
    W.can.visible = true; const sip = smooth(T.sip, T.sip + 0.35, ft) * (1 - smooth(T.congr - 0.3, T.congr, ft));
    const mouth = side(c, 0, 0, 4.25, 0.75), low = side(c, 0, 1.15, 2.6, 0.9);
    hr = lp3(low, mouth.clone().add(v3(0, -0.3, 0)), sip); W.can.position.copy(hr).add(v3(0, -0.45, 0)); W.can.rotation.set(sip * 1.1, 0, 0);
    fc = ft < T.congr ? (sip > 0.5 ? 'sleepy' : 'smug') : 'grin'; look = W.camPos.clone();
    if (ft >= T.congr) { hl = side(c, 1, 1.3, 5.6, 0.7); }
  }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2, { noBlink: ['pain', 'scream', 'sleepy'].includes(fc) });
  W.wrench.visible = wrench; if (wrench) { const h = handOf(c, 0); W.wrench.position.copy(h); W.wrench.lookAt(hr ?? h.clone().add(v3(0, -1, 0))); }
  c.root.updateMatrixWorld(true);
}

// ---- your friend ----
function poseBro(t) {
  const c = W.bro; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.03;
  W.lace.visible = false;
  if (ft < T.l[1][0]) {                                                    // waving from the mezzanine rail
    place(c, v3(5.2, H, Z1 - 1.6), 0.05); pose(c, 'wave', t); fc = ft < T.fall ? 'angry' : 'skeptic';
    look = W.you.root.position.clone().add(v3(0, 2, 0));
    if (ft >= T.fall) { c.arms.forEach((a) => a.quaternion.identity()); hr = side(c, 0, 1.0, 3.0, 0.5); hl = side(c, 1, 1.0, 3.0, 0.5); }
  } else if (ft < T.snag) { c.root.visible = false; return;
  } else if (ft < T.safety + 0.05) {                                         // the snag: rides to the top, the toe catches, faceplants
    const sTop = E.S_TOP() - 1.05, s = Math.min(sTop, rideS(T.snag, sTop - V * (T.lace - T.snag), ft)), p = pathP(s);
    const laceTo = (a, b) => { W.lace.visible = true; W.lace.position.copy(a).lerp(b, 0.5); W.lace.scale.set(1, Math.max(0.15, a.distanceTo(b)), 1); W.lace.lookAt(b); W.lace.rotateX(Math.PI / 2); };
    const toeOf = () => { c.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.legs[0]); return v3((b.min.x + b.max.x) / 2, b.min.y + 0.18, b.min.z + 0.1); };
    if (ft < T.lace) { place(c, p, Math.PI); fc = 'bored'; look = W.camPos.clone(); const toe = toeOf(); laceTo(toe, toe.clone().add(v3(-0.1, -0.12, -0.7))); }
    else {
      const u = smooth(T.lace, T.eaten + 0.05, ft);                         // yanked: tips forward over the landing
      const foot = pathP(sTop); const head = lp3(v3(0, 1, 0), v3(0, 0, -1), u * u).normalize(), fr = lp3(v3(0, 0, -1), v3(0, -1, 0), u * u).normalize();
      lie(c, foot.clone().add(v3(0, 0, -0.3 * u)), head, fr); armsUp(c, 0.4 + 0.5 * u, 0.2);
      c.root.updateMatrixWorld(true); if (u > 0.95) restOn(c, H);
      fc = u < 0.25 ? 'shocked' : u < 0.9 ? 'scream' : 'pain';
      const toe = toeOf(), slot = W.topLand.edge.clone().add(v3(toe.x, 0.02, 0)); laceTo(toe, slot);
      face(c, fc, t, 0.2, { noBlink: true }); c.root.updateMatrixWorld(true); return;
    }
  } else if (ft < T.slow) { place(c, v3(-3.2, H, Z1 - LF - 3.6), Math.PI * 0.7); fc = 'skeptic'; look = W.you.root.position.clone().add(v3(0, 2, 0)); hr = side(c, 0, 1.0, 3.0, 0.5); hl = side(c, 1, 1.0, 3.0, 0.5);
  } else if (ft < T.boom) {                                                  // too slow: riding up, arms crossed, tapping a foot
    const s = rideS(T.slow, 12.5, ft); place(c, pathP(s), Math.PI);
    crossArms(c); const tap = Math.max(0, Math.sin(ft * 14)) * 0.22; c.legs[1].rotation.x = -tap; c.knee[1].rotation.x = tap * 0.6;
    fc = ft < T.spool ? 'angry' : 'skeptic'; look = ft < T.turb ? W.camPos.clone() : W.turbine.position.clone();
  } else if (ft < T.orbit) {                                                 // the launch: up the steps, then straight up through the skylight
    const s0 = rideS(T.slow, 12.5, T.boom), tA = T.boom + 0.22, top = E.S_TOP() - 1.0;
    let p;
    if (ft < tA) { p = pathP(lerp(s0, top, easeInOut(smooth(T.boom, tA, ft)))); }
    else if (ft < T.ceil) { const a = pathP(top).add(v3(0, 0.4, 0)), tgt = v3(W.hole.x, E.MALL.ROOF + 1, W.hole.z), vel = tgt.clone().sub(a).multiplyScalar(1 / (T.ceil - tA)); p = a.addScaledVector(vel, ft - tA); }
    else { const k = 1 - Math.exp(-(ft - T.ceil) * 1.1); p = v3(W.hole.x + 3 * k, E.MALL.ROOF + 1 + 30 * k, W.hole.z - 4 * k); }   // out of the roof: soaring away (eased so the shot reads)
    place(c, p, Math.PI); const spin = Math.max(0, ft - T.boom); c.root.rotation.x = -spin * 9; c.root.rotation.z = spin * 4;
    armsUp(c, 1, 0.4); c.legs[0].rotation.x = 0.4; c.legs[1].rotation.x = -0.3; fc = 'scream';
    face(c, fc, t, 0.2, { noBlink: true }); c.root.updateMatrixWorld(true); return;
  } else if (ft < T.mall) {                                                  // orbit: tumbling, dizzy
    const u = (ft - T.orbit) / (T.mall - T.orbit);
    place(c, SP.clone().add(v3(-3 + 4 * u, 1.5 - u, 0)), 0.4); c.root.rotation.x = -0.6 - u * 1.8; c.root.rotation.z = 0.5 + u * 0.9;
    armsUp(c, 0.7, 0.1); c.legs[0].rotation.x = 0.5; c.legs[1].rotation.x = -0.4; fc = 'dizzy';
    face(c, fc, t, 0.2, { noBlink: true }); c.root.updateMatrixWorld(true); return;
  } else { c.root.visible = false; return; }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.45);
  c.root.updateMatrixWorld(true);
}

// ---- the shoppers ----
function pingPong(t, a, b, per, ph = 0) { const q = ((t + ph) / per) % 2, f = q < 1 ? q : 2 - q, u = smooth(0.08, 0.92, f); return { p: lp3(a, b, u), yaw: q < 1 ? yawTo(a, b) : yawTo(b, a), moving: f > 0.08 && f < 0.92 }; }
function poseExtras(t) {
  const ft = W.ft, endMode = ft >= T.mall, launch = ft >= T.boom && ft < T.orbit;
  for (const [c, a, b, per, ph] of W.walkers) {
    rs(c); const w = pingPong(t, a, b, per, ph); place(c, w.p, w.yaw); if (w.moving) pose(c, 'walk', t * 1.0 + ph); else pose(c, 'idle', t);
    if (launch) { c.root.rotation.y = yawTo(c.root.position, v3(0, c.root.position.y, Z1)); pose(c, 'lookUp', t, { amt: 0.6 }); }
    c.root.updateMatrixWorld(true);
  }
  { const c = W.tft; rs(c);                                                 // TOY FAN TV: on the mezzanine, then waving beside You at the end
    if (endMode) { const at = v3(2.6, 0, Z0 + 5.4); place(c, at, yawTo(at, W.camPos)); pose(c, 'wave', t); }
    else { const at = v3(-12, H, -20); place(c, at, launch ? yawTo(at, v3(0, H, Z1)) : 0.6); if (launch) pose(c, 'lookUp', t, { amt: 0.6 }); else pose(c, 'idle', t); }
    c.root.updateMatrixWorld(true); }
  for (const v of W.vill) {
    const { id, a, b, per, ph } = v.cfg; const vi = v.v;
    if (endMode && v.cfg.ride != null) {                                     // the end: riding the escalator calmly
      const s = rideS(T.mall, v.cfg.ride, ft); const p = pathP(s, v.cfg.rx || 0); vi.root.position.copy(p); vi.root.rotation.y = Math.PI; vi.body('idle', t + ph); vi.face({ eyes: blinkEyes(t, ph * 7 + 1) });
      vi.root.visible = s < E.S_TOP() - 0.6; continue;
    }
    vi.root.visible = true;
    if (v.cfg.sit) { vi.root.position.copy(v.cfg.sit); vi.root.rotation.y = v.cfg.yaw; vi.body('sit', t + ph); vi.root.position.y = v.cfg.sitY; }
    else if (v.cfg.stand) { vi.root.position.copy(v.cfg.stand); vi.root.rotation.y = v.cfg.yaw; vi.body('idle', t + ph); }
    else { const per2 = per * 2, q = ((t + ph) % per2); if (q < per) walkBetween(vi, q, 0, per, a, b, { face: b }); else walkBetween(vi, q, per, per2, b, a, { face: a }); }
    if (launch && !v.cfg.sit) { vi.root.rotation.y = yawTo(vi.root.position, v3(0, 0, Z1)); vi.body('shock', ft - T.boom, { loop: false }); }
    vi.face({ eyes: launch ? 'wide' : blinkEyes(t, ph * 7 + 1) });
  }
}

// ---- the props over time ----
function hingeK(ft, s) { if (ft < T.hinge) return 1; const d = (s / E.pathLen()) * 0.5; return 1 - smooth(T.hinge + d, T.hinge + d + 0.45, ft); }
function propsAt(t) {
  const ft = W.ft, ph = phase(t);
  W.stairs.visible = ft < T.belt;
  // the ramp drops in on "slap", the oil runs down from the top
  W.ramp.visible = ft >= T.slap - 0.25 && ft < T.belt;
  { const u = smooth(T.slap - 0.25, T.slap, ft); W.ramp.place(); W.ramp.position.y += (1 - u) * 9; }
  W.ramp.setOil(smooth(T.pour[0] + 0.15, T.pour[1] + 0.2, ft));
  // the belt
  W.belt.visible = ft >= T.belt && ft < T.flat;
  W.belt.set(ph);
  // the escalator: steps (tilted into a belt, then hinged flat), tracks
  const esc = ft >= T.flat; W.steps.visible = esc; W.tracks.visible = esc;
  W.steps.set(ph, 0, ft >= T.bolt2, (i, s) => hingeK(ft, s));
  W.truss.visible = ft >= T.safety;
  const comb = ft >= T.bolt1; W.botLand.visible = W.topLand.visible = esc;
  W.botLand.comb.visible = W.topLand.comb.visible = comb; W.botLand.slot.visible = W.topLand.slot.visible = !comb;
  if (comb) { const b = 1 + 0.2 * (1 - smooth(T.bolt1, T.bolt1 + 0.12, ft)); W.topLand.comb.scale.set(1, b, 1); }
  // glass panels pop on in sequence, the handrails start in sync
  const g0 = T.bolt2 + 0.1, g1 = T.rail + 0.2;
  W.glass.visible = ft >= g0;
  W.glass.panels.forEach((p, i) => { const tt = lerp(g0, g1, (i % 5) / 4 * 0.85 + (p.sx > 0 ? 0.08 : 0)), k = smooth(tt, tt + 0.12, ft); p.m.visible = k > 0.01; p.m.scale.set(1, Math.max(0.01, k), 1); p.m.position.y = (1 - k) * 1.2; });
  W.rails.visible = ft >= T.rail; W.rails.set(ph);
  W.belt.motor.visible = ft >= T.belt && ft < T.flat;
  // the drive box + turbine
  W.drive.visible = esc; W.drive.gear.rotation.x = -ph / 1.05;
  W.turbine.visible = ft >= T.wire - 0.05 && ft < T.mall;
  { const u = smooth(T.wire - 0.05, T.wire + 0.2, ft); W.turbine.position.copy(W.turbAt).add(v3(0, (1 - u) * 6, 0)); }
  const spool = smooth(T.spool, T.boom, ft), blast = ft >= T.boom && ft < T.orbit ? 1 : 0;
  W.fan.rotation.z = -(ft > T.spool ? (ft - T.spool) * (8 + 60 * spool) : 0);
  W.core.material.emissiveIntensity = 0.2 + 3.5 * spool + 3 * blast; W.core2.material.emissiveIntensity = W.core.material.emissiveIntensity;
  W.flame.visible = spool > 0.3 && ft < T.orbit; W.flame.scale.set(1, 1, 0.4 + spool * 1.2 + blast * 2.2 + 0.15 * Math.sin(t * 60));
  W.flame.material.opacity = 0.5 * spool + 0.4 * blast;
  W.turbLight.intensity = (spool * 40 + blast * 160) * (ft < T.mall ? 1 : 0);
  // the skylight: one pane breaks where he goes through
  W.mall.panes.forEach((p) => { p.visible = !(p === W.holePane && ft >= T.ceil); });
  W.beam.visible = ft >= T.mall;
  // space
  W.space.visible = ft >= T.orbit && ft < T.mall; W.mallG.visible = !W.space.visible;
  if (W.space.visible) { const u = (ft - T.orbit) / (T.mall - T.orbit); W.sat.position.copy(SP).add(v3(9 - 14 * u, 3.5 - 1.5 * u, -6)); W.sat.rotation.set(0.3, u * 1.2, 0.2); }
}

// ---- particles: sweat, oil, sparks, glass ----
function particles(t) {
  const ft = W.ft, sl = [], dl = [];
  if (ft > T.sweat - 0.1 && ft < T.fall + 0.2) { const h = W.you.head.getWorldPosition(v3()).add(v3(0, 0.6, 0)); const rate = 10;
    for (let k = Math.ceil(Math.max(T.sweat, t - 0.6) * rate); k <= Math.floor(t * rate); k++) { const a = R(k) * 6.28; sl.push({ t0: k / rate, pos: h.clone().add(v3(Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9)), vel: v3(Math.cos(a) * 3, 3 + R(k + 1) * 2, Math.sin(a) * 3), dur: 0.6, size: 0.18, len: 1.3, color: '#bfe9ff', g: 30, spin: 0 }); } }
  if (ft >= T.pour[0] && ft < T.pour[1] + 0.4 && W.drum.visible) { W.drum.updateMatrixWorld(true); const lip = W.drum.localToWorld(v3(0, 2.9, 0.6)); const rate = 70;
    for (let k = Math.ceil(Math.max(T.pour[0] + 0.3, t - 0.5) * rate); k <= Math.floor(Math.min(T.pour[1], t) * rate); k++) sl.push({ t0: k / rate, pos: lip.clone().add(v3((R(k) - 0.5) * 0.4, 0, (R(k + 1) - 0.5) * 0.3)), vel: v3(-2.4 + R(k + 2), 1, 1.5), dur: 0.45, size: 0.22 + R(k + 3) * 0.15, len: 2.2, color: k % 3 ? '#d98a10' : '#f0b030', g: 30, floor: H + 0.3, spin: 0 }); }
  // bolt sparks (the comb plates, the turbine)
  for (const [tb, p] of [[T.bolt1, W.combBoltA], [T.bolt2, W.combBoltB], [T.wire + 0.25, W.turbBolt]]) {
    if (ft >= tb && ft < tb + 0.5) for (let j = 0; j < 26; j++) { const a = R(j + tb * 9) * 6.28; sl.push({ t0: tb + R(j) * 0.08, pos: p.clone(), vel: v3(Math.cos(a) * (3 + R(j + 2) * 6), 3 + R(j + 3) * 6, Math.sin(a) * (3 + R(j + 2) * 6)), dur: 0.45, size: 0.09, len: 3, color: j % 2 ? '#fff3b0' : '#ffb030', g: 30, spin: 0 }); }
  }
  // the skylight: glass shards out and down
  if (ft >= T.ceil && ft < T.ceil + 2.5) { const c0 = v3(W.hole.x, E.MALL.ROOF + 0.4, W.hole.z);
    for (let j = 0; j < 160; j++) { const up = j % 3 === 0; const d = v3(R(j + 7) - 0.5, up ? 0.6 + R(j) : -0.2 - R(j) * 0.4, R(j + 9) - 0.5).normalize();
      sl.push({ t0: T.ceil + R(j + 3) * 0.04, pos: c0.clone().add(v3((R(j + 11) - 0.5) * 6, 0, (R(j + 12) - 0.5) * 6.5)), vel: d.multiplyScalar(up ? 30 + R(j + 4) * 40 : 6 + R(j + 4) * 10), dur: up ? 1.2 : 1.6, size: 0.6 + R(j + 5) * 0.9, len: 0.08, color: j % 4 ? '#d8f4ff' : '#9fdcff', g: 34, floor: H + 0.25, spin: 7 }); } }
  // launch dust from the steps
  if (ft >= T.boom && ft < T.boom + 1.4) for (let j = 0; j < 24; j++) { const s = 8 + j * 1.1; const p = pathP(s); dl.push({ t0: T.boom + j * 0.012, pos: p.add(v3((R(j) - 0.5) * 3, 0.6, 0)), vel: v3((R(j + 1) - 0.5) * 10, 6 + R(j + 2) * 6, (R(j + 3) - 0.5) * 6), size: 2.4, grow: 2.5, dur: 1.3, color: '#d9d3c8', alpha: 0.5, rise: 1 }); }
  // the turbine's exhaust smoke
  if (ft >= T.spool && ft < T.orbit) { const ex = W.exhaust(); const rate = 14; for (let k = Math.ceil(Math.max(T.spool, t - 1.4) * rate); k <= Math.floor(t * rate); k++) dl.push({ t0: k / rate, pos: ex.clone(), vel: v3(4 + R(k) * 3, 1 + R(k + 1), 10 + R(k + 2) * 6), size: 1.4, grow: 3, dur: 1.4, color: '#bdb6ae', alpha: 0.35, rise: 1.5 }); }
  W.spl.set(t, sl); W.smoke.set(t, dl);
}

// ---- shots (9:16) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => (typeof t0 === 'function' ? t0() : t0), f, t1: () => 0 });
  const youP = () => W.you.root.position, broP = () => W.bro.root.position;
  add('hook', 0, (u) => ({ pos: v3(9.5 - u, 3.6, Z0 + 13 - u * 1.5), look: v3(0.2, 6.2, Z0 - 5), fov: 64 }));
  add('slump', () => T.fall - 0.2, (u) => ({ pos: v3(7.5, 3.2, Z0 + 10.5 - u), look: v3(0.2, 1.6, Z0 + 2.2), fov: 56 }));
  add('slam', () => T.l[1][0], (u) => ({ pos: v3(18 - u * 2, 9, 9), look: v3(2.5, 9.5, -7.5), fov: 66 }));
  add('pour', () => T.pour[0] - 0.25, (u) => ({ pos: v3(14 - u, H + 6, Z1 + 9 + u * 0.5), look: v3(2, H - 0.5, Z1 + 0.5), fov: 64 }));
  add('slide', () => T.run, (u) => ({ pos: v3(7.5, 3.0, Z0 + 15), look: v3(0, 6.5 - u * 3, Z0 - 6 + u * 5), fov: 62 }));
  add('belt', () => T.belt, (u) => ({ pos: v3(17 - u * 2, 7, Z0 + 15 - u * 2), look: v3(2.5, 4.5, 6), fov: 62 }));
  add('clever', () => T.clever[0], (u) => { const p = youP(); return { pos: p.clone().add(v3(9, 3.2, 8.5)), look: p.clone().add(v3(0, 2.4, 0)), fov: 56 }; });
  add('ankles', () => T.ankles, (u) => { const p = youP(); return { pos: p.clone().add(v3(3.6 - u * 0.6, 0.5, 4.2)), look: p.clone().add(v3(0, -0.1, 0)), fov: 50 }; });
  add('anklesMed', () => T.ankles + 1.15, (u) => { const p = youP(); return { pos: p.clone().add(v3(8, 2.8, 7)), look: p.clone().add(v3(0, 2.3, 0)), fov: 56 }; });
  add('flat', () => T.flat, (u) => { const a = 0.15 + u * 0.7, c = youP().clone().add(v3(0, 2.4, 0)); return { pos: c.clone().add(v3(Math.cos(a) * 15, 3 - u * 1.5, Math.sin(a) * 15)), look: c, fov: 62 }; });
  add('genius', () => T.genius[0], (u) => { const p = youP(); return { pos: p.clone().add(v3(8, 3.4, 8)), look: p.clone().add(v3(0, 2.4, 0)), fov: 56 }; });
  add('snag', () => T.snag, (u) => ({ pos: v3(6.5 - u * 0.6, H + 3.0, Z1 - LF - 4.0), look: v3(0, H + 2.2, Z1 - LF + 0.6), fov: 60 }));
  add('snagWide', () => T.eaten - 0.1, (u) => ({ pos: v3(10.5 - u * 0.5, H + 3.6, Z1 - LF - 3.6), look: v3(0, H + 0.8, Z1 - LF - 3.9), fov: 60 }));
  add('safety', () => T.safety, (u) => ({ pos: v3(11 - u * 2, H + 5.5, Z1 + 3 - u), look: v3(1.2, H + 0.4, Z1 - LF - 0.5), fov: 60 }));
  add('railson', () => T.rail - 0.1, (u) => ({ pos: v3(15 - u * 2, 11, 13), look: v3(0, 7.5, -2), fov: 64 }));
  add('slow', () => T.slow, (u) => { const p = broP(); return { pos: p.clone().add(v3(-9.5, 2.0, 7.5)), look: p.clone().add(v3(0, 2.6, 0)), fov: 58 }; });   // the left side: You waits by the drive on the right
  add('turbine', () => T.turb, (u) => ({ pos: v3(19 - u, 5.5, 4 + u * 0.6), look: v3(8.5, 3, 12.5), fov: 64 }));
  add('spool', () => T.spool, (u) => ({ pos: v3(19.5 - u, 4.5, 6 + u * 0.5), look: v3(9.5, 3, 14.5), fov: 64 }));
  add('launch', () => T.boom - 0.04, (u, t) => { const w = smooth(T.boom + 0.1, T.ceil + 0.1, t); return { pos: v3(11, 8 + 6 * w, 6), look: lp3(v3(0, 10, -3), v3(W.hole.x * 0.6, E.MALL.ROOF - 4, W.hole.z * 0.6), w), fov: 72 }; });
  add('hole', () => T.ceil + 0.55, (u) => { const R = E.MALL.ROOF, h = v3(W.hole.x, R, W.hole.z); return { pos: v3(W.hole.x + 11, R + 4 + u * 3, W.hole.z + 15), look: lp3(h, broP(), 0.6), fov: 70 }; });   // outside: the broken skylight and him rising above it   // outside: the roof drops away under him
  add('orbit', () => T.orbit, (u) => ({ pos: SP.clone().add(v3(3 - u * 2, 3.5, 17 - u * 2)), look: SP.clone().add(v3(0, 0.4, 0)), fov: 56 }));
  add('end', () => T.mall, (u) => { const p = v3(WS / 2 + 3.6, 0, Z0 + 4.2); return { pos: p.clone().add(v3(5.6 - u * 0.8, 4.6, 9.5 - u * 1.4)), look: p.clone().add(v3(-2.2, 3.4, -2)), fov: 62 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function colourAt(t) {
  const cm = W.cm, ft = W.realFt;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (ft >= T.clever[0] && ft < T.clever[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.belt], keepSat: 1.45 });
  if (ft >= T.genius[0] && ft < T.genius[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.steps], keepSat: 1.45 });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.realFt; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const boomAt = W.drive.position.clone().add(v3(0, 1.5, 0));
  if (ft >= T.boom && ft < T.boom + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; at(boomAt); }
  if (ft >= T.ceil && ft < T.ceil + 1 / 60) { im.uImpactMode.value = 2; im.uImpactFrame.value = 1; at(v3(W.hole.x, E.MALL.ROOF, W.hole.z)); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.boom + 0.03, 0.55, 0.045, boomAt);
  if (im.uChroma) im.uChroma.value = 0;
  // two rings (cyan, pink) from the drive
  W.rings.forEach((r, i) => { const a = t - T.boom - i * 0.08; r.visible = a > 0 && a < 0.9 && ft < T.orbit; if (!r.visible) return; r.position.copy(boomAt); r.scale.setScalar(1.5 + a * (30 + i * 12)); const u = r.material.uniforms; if (u.uOpacity) u.uOpacity.value = 1 - a / 0.9; if (u.uTime) u.uTime.value = t; r.lookAt(cam.position); r.rotateX(Math.PI / 2); });
  // lightning up both handrails (re-seeded 30 times a second)
  const lt = ft >= T.boom && ft < T.boom + 1.1;
  W.bolts.forEach((b, i) => {
    b.visible = lt; if (!lt) return;
    const seed = Math.floor(t * 30) * 13 + i * 101, sx = i % 2 ? 1 : -1, u0 = (t - T.boom) * 1.6 + R(seed) * 0.2;
    const pts = []; for (let k = 0; k <= 6; k++) pts.push(W.rails.point(sx, clamp(u0 - 0.35 + k * 0.08, 0, 1)));
    const jagged = []; for (let k = 0; k < pts.length - 1; k++) jagged.push(...E.jag(pts[k], pts[k + 1], 3, 0.8, seed + k * 7).slice(0, -1)); jagged.push(pts[pts.length - 1]);
    b.set(jagged, 0.1 + 0.06 * R(seed + 1), i < 2 ? '#a8f0ff' : '#ff7ac8');
  });
  // anime lines
  const sh = W.shotName, f = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  W.afx.set(ft, { streak: sh === 'launch' && ft > T.boom ? 0.8 : 0, angle: 1.2,
    focus: Math.max(ft >= T.clever[0] && ft < T.clever[1] ? 0.6 : 0, ft >= T.genius[0] && ft < T.genius[1] ? 0.6 : 0, f(T.boom, 0.6, 1.0), f(T.lace, 0.35, 0.7), f(T.face, 0.35, 0.6), f(T.fall + 0.45, 0.3, 0.5)),
    cx: sh === 'launch' ? 0.45 : 0.5, cy: sh === 'snag' ? 0.55 : 0.47 });
}

function envAt() { return W.ft >= T.orbit && W.ft < T.mall ? W.SPACE : W.ENV; }

// the pink and cyan rims follow the camera: behind the subject, either side
function rims(sh) {
  const d = sh.look.clone().sub(sh.pos).normalize(), r = v3(-d.z, 0, d.x).normalize(), k = W.ft >= T.orbit && W.ft < T.mall ? 1.6 : 1;
  W.rimP.position.copy(sh.look).addScaledVector(d, 30).addScaledVector(r, -22).add(v3(0, 14, 0)); W.rimP.target.position.copy(sh.look); W.rimP.intensity = 1.5 * k;
  W.rimC.position.copy(sh.look).addScaledVector(d, 30).addScaledVector(r, 22).add(v3(0, 12, 0)); W.rimC.target.position.copy(sh.look); W.rimC.intensity = 1.4 * k;
  W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld();
}

function renderAt(t) {
  const real = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  W.realFt = real;
  // the freezes hold the world (the frame time stays real for the colour and the lines)
  const inC = real >= T.clever[0] && real < T.clever[1], inG = real >= T.genius[0] && real < T.genius[1];
  const ts = inC ? T.clever[0] - 0.02 : inG ? T.genius[0] - 0.02 : t;
  W.ft = inC || inG ? ts : real;
  applyEnv(ctx, envAt());
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  for (let pass = 0; pass < 2; pass++) { propsAt(ts); poseYou(ts); poseBro(ts); poseExtras(ts); W.scene.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.boom, 0.7, 1.3), sk(T.ceil, 0.4, 0.7), sk(T.slap, 0.25, 0.5), sk(T.face, 0.25, 0.4), sk(T.fall + 0.45, 0.2, 0.3), sk(T.spool, T.boom - T.spool, 0.15));
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  rims(sh);
  vfx(ts, cam);
  particles(ts); W.scene.updateMatrixWorld(true);
  colourAt(t);
  const flash = (real > T.boom && real < T.boom + 0.08 ? 0.35 : 0);
  const steady = ['ankles', 'snag', 'clever', 'genius', 'orbit'].includes(sh.name);
  const span = sh.name === 'orbit' ? 30 : ['launch', 'hole', 'flat', 'railson', 'spool', 'slam', 'hook'].includes(sh.name) ? 70 : 40;
  frame(ctx, ts, sh, { steady, shake: 0, flash, flashColor: '#e8f8ff', shadowSpan: span, capT: t, captionsOff: ctx.dur - 0.25 });
  return sh.name;
}

async function pfModel(id) { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }
const sized = (o, metres, axis = 'y') => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(v3()); const g = new THREE.Group(); g.add(o); o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale.setScalar(metres * S / s[axis]); return g; };
const fitS = (o, opt) => fitModel(o, { ...opt, size: opt.size / S });

export async function setup() {
  ctx = await initStage('ep842', { look: 'pro', avatars: [YOU, BRO, GOJO, SUKU, YUJI, LUFFY, ZORO, GOKU, TFT] });
  timeline(); buildPhase();
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 60000; camera.near = 0.08; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1150px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'sad', 'angry', 'pain', 'dizzy', 'bored', 'sleepy', 'blink']);
  W.ENV = { ...DAY, ...PE({ top: '#5aa6ee', horizon: '#d7ecfb', haze: '#efe8dc', sunColor: '#fff1d8', hemiSky: '#fff8ee', hemiGround: '#d8c8b0' }),
    sunDir: v3(0.42, 0.85, 0.32), sunI: 2.6, sunDisc: 0, hemiI: 1.05, amb: 0.2, envI: 0.4, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.15, contrast: 1.06,
    clarity: 0.3, bounce: 0.45, fogNear: 400, fogFar: 1600, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.SPACE = { ...W.ENV, ...PE({ top: '#000004', horizon: '#04060f', haze: '#02030a', sunColor: '#fff6ea', hemiSky: '#7d93c8', hemiGround: '#1f3a6a' }), sunDir: v3(0.7, 0.45, 0.5), sunI: 3.4, hemiI: 0.35, amb: 0.05, fogNear: 50000, fogFar: 90000 };
  // ---- the mall and the mechanism ----
  W.mallG = new THREE.Group(); scene.add(W.mallG);
  W.mall = E.mall(); W.mallG.add(W.mall);
  W.stairs = E.stairs(); W.mallG.add(W.stairs);
  W.ramp = E.ramp(); W.mallG.add(W.ramp);
  W.belt = E.beltRig(); W.mallG.add(W.belt);
  W.steps = E.escSteps(); W.mallG.add(W.steps);
  W.truss = E.truss(); W.mallG.add(W.truss);
  W.glass = E.balustrade(); W.mallG.add(W.glass);
  W.rails = E.handrails(); W.mallG.add(W.rails);
  W.botLand = E.landing(false); W.topLand = E.landing(true); W.mallG.add(W.botLand, W.topLand);
  W.combBoltA = v3(1.6, H + 0.25, Z1 - LF - 0.15); W.combBoltB = v3(-1.4, H + 0.25, Z1 - LF - 0.15);
  // the chain tracks (seen in the cutaway): two dark rails under the treads
  { W.tracks = new THREE.Group(); const m = TR.std('#2a2e33', { metalness: 0.6, roughness: 0.5 }); for (const sx of [-1, 1]) { const pts = []; for (let s = 0.2; s < E.pathLen() - 0.2; s += 0.4) { const p = E.pathAt(s); pts.push(v3(sx * (WS / 2 - 0.45), p.y - 0.55, p.z)); } const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.12, 6), m); W.tracks.add(tb); } W.mallG.add(W.tracks); }
  W.hingeK = hingeK;
  W.drive = E.driveBox(); W.drive.position.set(WS / 2 + 2.0, 0, Z0 + 2.2); W.mallG.add(W.drive);
  await Promise.all(PFIDS.map(async (id) => { W['pf_' + id] = await pfModel(id); }));
  W.turbAt = W.drive.position.clone().add(v3(6.2, 0, 0.6));
  W.turbine = new THREE.Group(); W.mallG.add(W.turbine);
  { const eng = sized(W['pf_spare-engine-on-transport-db14e5'], 1.25); eng.rotation.y = 0; W.turbine.add(eng); W.turbine.rotation.y = Math.PI / 2;   // local +z (the exhaust) -> world +x, away from the escalator
    const b = new THREE.Box3().setFromObject(eng); W.turbBox = [b.min.toArray().map((x) => +x.toFixed(1)), b.max.toArray().map((x) => +x.toFixed(1))];
    const ctr = b.getCenter(v3());
    W.core = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshStandardMaterial({ color: '#1ab2ff', emissive: '#1ab2ff', emissiveIntensity: 0.2 })); W.core.position.set(ctr.x - 0.55, ctr.y, b.max.z + 0.05); W.turbine.add(W.core);
    W.core2 = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshStandardMaterial({ color: '#ff3399', emissive: '#ff3399', emissiveIntensity: 0.2 })); W.core2.position.set(ctr.x + 0.75, ctr.y + 0.25, b.max.z + 0.06); W.turbine.add(W.core2);
    W.fan = new THREE.Group(); W.fan.position.set(ctr.x, ctr.y, b.min.z - 0.05); W.turbine.add(W.fan);
    for (let i = 0; i < 9; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.2, 0.05), TR.std('#cfd6de', { metalness: 0.9, roughness: 0.25 })); bl.position.y = 0.65; bl.rotation.y = 0.5; const p = new THREE.Group(); p.rotation.z = i / 9 * 6.283; p.add(bl); W.fan.add(p); }
    W.flame = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb15a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    W.flame.geometry.translate(0, -3, 0); W.flame.rotation.x = -Math.PI / 2; const fg = new THREE.Group(); fg.position.set(ctr.x, ctr.y, b.max.z + 0.1); fg.add(W.flame); W.turbine.add(fg); W.flame = fg; W.flame.material = fg.children[0].material;
    W.turbLight = new THREE.PointLight('#7fd8ff', 0, 40, 1.6); W.turbLight.position.copy(ctr); W.turbine.add(W.turbLight);
    W.turbBolt = W.turbAt.clone().add(v3(b.min.z + 0.5, ctr.y * 0.75, b.min.x - 0.05));   // on the -z face by the intake (world = (z_l, y, -x_l))
    W.exhaust = () => W.turbine.localToWorld(v3(ctr.x, ctr.y, b.max.z + 3)); }
  W.drum = sized(W['pf_oil-drum-386c30'], 0.9); W.mallG.add(W.drum);
  W.can = E.colaCan(); W.mallG.add(W.can);
  W.wrench = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 1.0), TR.std('#f0c419', { roughness: 0.5 })); b.position.z = 0.3; W.wrench.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), TR.std('#333')); s.rotation.x = Math.PI / 2; s.position.z = 1.0; W.wrench.add(s); } W.mallG.add(W.wrench);
  W.lace = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), TR.std('#ffd21f', { roughness: 0.5, emissive: '#ffb000', emissiveIntensity: 0.35 })); W.mallG.add(W.lace);
  // dressing: planters, benches, posters, the TOY FAN TV sign
  { const pl = W['pf_planter-f0dab0']; for (const [x, z] of [[-14, 6], [14, 26], [-14, 30], [22, -4]]) { const p = sized(pl.clone(true), 1.1); p.position.set(x, 0, z); W.mallG.add(p); }
    const bn = W['pf_alpine-bench-32fa62']; W.bench = sized(bn.clone(true), 1.02); W.bench.position.set(-20, 0, 14); W.bench.rotation.y = Math.PI / 2; W.mallG.add(W.bench);
    const b2 = sized(bn.clone(true), 1.02); b2.position.set(18, 0, 40); b2.rotation.y = -Math.PI / 2; W.mallG.add(b2);
    const p1 = E.poster('/web/assets/eggs/llamacorn.jpg', 7, 7); p1.position.set(-E.MALL.X + 0.15, 7.5, -5.5); p1.rotation.y = Math.PI / 2; W.mallG.add(p1);
    const p2 = E.poster('/web/assets/eggs/roblox_song.jpg', 7, 7); p2.position.set(-E.MALL.X + 0.15, 7.5, 21); p2.rotation.y = Math.PI / 2; W.mallG.add(p2);
    const card = E.textCard(['TOY FAN TV', 'ESCALATOR OF THE YEAR'], { w: 4.2, h: 2.6, bg: '#ff4fa3', fg: '#ffffff', font: '900 120px ITTInter, Arial' });
    const stand = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.6, 10), TR.std('#e6ecf2', { metalness: 1, roughness: 0.2 })); pole.position.y = 2.3; stand.add(pole); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 20), pole.material); stand.add(base); card.position.y = 5.2; stand.add(card);
    stand.position.set(-WS / 2 - 3.2, 0, Z0 + 4.5); stand.rotation.y = 0.35; W.mallG.add(stand); W.sign = stand; }
  // the hole in the skylight: the pane nearest the crossing point
  { const want = v3(3.25, 0, -15.5); let best = null, bd = 1e9; for (const p of W.mall.panes) { const d = Math.hypot(p.position.x - want.x, p.position.z - want.z); if (d < bd) { bd = d; best = p; } } W.holePane = best; W.hole = { x: best.position.x, z: best.position.z }; }
  // a sunbeam through the hole (the end)
  { const s = E.mall ? 3.0 : 3, y = E.MALL.ROOF; const cs = [v3(W.hole.x - s, y, W.hole.z - s), v3(W.hole.x + s, y, W.hole.z - s), v3(W.hole.x + s, y, W.hole.z + s), v3(W.hole.x - s, y, W.hole.z + s)]; W.beam = lightShaft(cs, v3(-0.42, -0.85, -0.32).normalize(), 46, { color: '#ffe8c0', amount: 0.14 }); W.mallG.add(W.beam); }
  // ---- orbit ----
  W.space = new THREE.Group(); scene.add(W.space);
  { const st = TR.stars(2600, 26000); st.position.copy(SP); W.space.add(st);
    const e = await loadModel('sf775_earth'); const eg = fitS(e, { size: 9000 }); eg.position.copy(SP).add(v3(-400, -9000 - 260, -2600)); eg.rotation.set(0.3, 1.2, 0); W.space.add(eg);
    W.sat = sized(W['pf_comm-satellite-fdc2cd'], 0.9, 'x'); W.space.add(W.sat); }
  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (av, skin, alti = true) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); return c; };
  W.you = mk(YOU, '#8a5a3c'); W.bro = mk(BRO, '#c98d62');
  W.gojo = mk(GOJO, '#f2d2b6', false); W.suku = mk(SUKU, '#e8b98e', false);
  W.yuji = mk(YUJI, '#f0c8a8', false); W.luffy = mk(LUFFY, '#e8b98e', false); W.zoro = mk(ZORO, '#e8b98e', false); W.goku = mk(GOKU, '#f2d2b6', false); W.tft = mk(TFT, '#c98d62', false);
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.bro, W.gojo, W.suku, W.yuji, W.luffy, W.zoro, W.goku, W.tft]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.youSFlat = 0;   // set below from the belt ride at T.flat
  { const d = Math.max(0, phase(T.flat) - phase(T.board)) + 0.4, z = Z0 - d * Math.cos(THETA); W.youSFlat = E.sAtZ(z); }
  W.walkers = [[W.gojo, v3(-36, H, -24), v3(-8, H, -24), 9, 0], [W.suku, v3(38, 0, 34), v3(12, 0, 34), 8.5, 3.1],
    [W.yuji, v3(-38, 0, 6), v3(-12, 0, 6), 8, 1.3], [W.luffy, v3(14, 0, 26), v3(36, 0, 26), 7.5, 4.4], [W.zoro, v3(12, H, -32), v3(36, H, -32), 9.5, 2.2], [W.goku, v3(-30, 0, 40), v3(-6, 0, 40), 8, 5.7]];
  // the villagers
  await loadVillagers(VILL);
  const vcfg = [
    { id: 'rosie', a: v3(-38, 0, 24), b: v3(-16, 0, 24), per: 7, ph: 0.5, ride: 7.5, rx: 0 },
    { id: 'punchy', a: v3(-36, 0, 42), b: v3(-10, 0, 42), per: 8, ph: 2.2 },
    { id: 'marshal', sit: v3(-20, 0, 14), sitY: 0, yaw: Math.PI / 2, ph: 1.1 },
    { id: 'isabelle', a: v3(10, H, -30), b: v3(36, H, -30), per: 8, ph: 4.1, ride: 3.0 },
    { id: 'raymond', a: v3(16, 0, 22), b: v3(36, 0, 22), per: 6.5, ph: 0.9 },
    { id: 'kk_slider', stand: v3(-14, H, Z1 - 1.6), yaw: 0, ph: 2.7 },
  ];
  W.vill = vcfg.map((cfg) => { const v = makeVillager(cfg.id, { unit: VH }); v.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); W.mallG.add(v.root); return { v, cfg }; });
  { const m = W.vill.find((x) => x.cfg.id === 'marshal'); const bb = new THREE.Box3().setFromObject(W.bench); m.cfg.sitY = (bb.max.y * 0 + 1.55) - m.v.hipHeight * 0.62; m.cfg.sit = v3(-20, 0, 14); }
  // effects
  W.spl = TR.splinters(scene, 900); W.smoke = smoke(scene, 160);
  { const tex = K.createVfxTextureAtlas(false); W.rings = ['#1ab2ff', '#ff3399'].map((c) => { const r = new THREE.Mesh(K.createPolarRingGeometry(0.85, 1.0, 96, 4, 0.05), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: c, colorMid: c, colorInner: '#ffffff', colorHot: '#ffffff', additive: true })); r.frustumCulled = false; scene.add(r); return r; }); }
  W.bolts = [0, 1, 2, 3].map(() => { const b = E.boltLine(40); scene.add(b); return b; });
  W.rimP = new THREE.DirectionalLight('#ff3399', 0); W.rimC = new THREE.DirectionalLight('#1ab2ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  W.ft = 0; W.realFt = 0; W.camPos = v3();
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.4, minEx: 0.85, maxEx: 1.3, local: 0.2 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) {   // the fast moments: a short shutter (no see-through doubles)
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.boom - 0.1 && t < T.orbit) || (t > T.fall && t < T.fall + 0.6) || (t > T.flip - 0.1 && t < T.face + 0.4) || (t > T.lace - 0.1 && t < T.eaten + 0.3) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx); for (const o of [W.belt, W.steps]) W.cm.keep(o);
  window.__ep842 = { W, THREE, ctx, T, phase, E };
  console.warn('ep842 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ T: Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(2)])), turb: W.turbBox, L: +E.pathLen().toFixed(2), steps: W.steps.n }));
  return expose(ctx, (t) => renderAt(t), T.boom + 0.05, T);
}
