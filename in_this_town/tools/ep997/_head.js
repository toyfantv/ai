// ep997 "The Soldier Inside the Crocodile": a shot-for-shot remake of YouTube 9gRBglSRFPQ (The Gmod Player, 17.6 s, 9:16) on its
// ORIGINAL audio, in warm golden-hour light. A soldier presses a glass eye into a fake crocodile and paints its hide; it lies on
// a bank among real ones; a hole in its side shows him crawling up inside with an M3; days later a raft drifts by; the crocodile
// slides out, opens its mouth and fires. Sets (metres): 'camp' at x 0, 'river' at x 400 (water y 0; the near bank +z, the far bank -z).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { planeMirror, riverWater } from '../engine/cryingriver.js';
import * as K from '../engine/vfxkit/index.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as C9 from '../engine/croc997.js';
const { S, M, hash } = T7;
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep997', qn = (k, d) => +(Q.get(k) ?? d), AVS = 1, AVID = 'farm_ep34_soldier_a', CK = C9.K;
const ORG = { camp: [0, 0], river: [400, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z), F = (x, y, z) => L('camp', x, y, z), Rv = (x, y, z) => L('river', x, y, z);
// ---- helpers
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(AVS); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY ?? 2; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
// two-bone IK: limb pivot -> target (world), the bend toward `pole`
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const arm = (c, sd, T0, pole = v3(0, -1, 0.4), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));      // the character's own right (+x when facing +z is its left: Roblox faces +z)
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
// place: feet on the point p (metres, world via F/Sh), facing yaw
function place(c, p, yaw = 0, o = {}) { c.root.position.copy(p); c.root.rotation.y = yaw; if (o.pitch) c.root.rotation.x = o.pitch; if (o.roll) c.root.rotation.z = o.roll; c.root.updateMatrixWorld(true); }
function walkLegs(c, t, sp = 7.5, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * 0.7 * amp * 1.6; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * 0.7 * amp * 1.6; c.hips.position.y = c.hipY + Math.abs(Math.cos(t * sp)) * 0.08; return p; }
function swingArms(c, p, amp = 0.5) { c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = -0.3; c.elbow[1].rotation.x = -0.3; }
// sit on a seat at world height y (metres) with feet on the floor at fy, knees forward
function sitPose(c, seat, yaw, floorY) {
  const H = c.hipY * AVS / S;                         // hip height, metres
  place(c, seat.clone().add(M(0, -(H - c.seatDrop), 0)), yaw);
  const f = fwd(yaw); const sd = rgt(yaw);
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const foot = seat.clone().add(f.clone().multiplyScalar(0.48 * S)).add(sd.clone().multiplyScalar(side * 0.16 * S)); foot.y = M(0, floorY + c.ankleH, 0).y; leg(c, i, foot, f.clone()); }
}
// kneel on one knee or both, facing yaw at ground y
function kneelPose(c, p, yaw, gy, o = {}) {
  const f = fwd(yaw), sd = rgt(yaw), H = (o.hipH ?? 0.62);
  place(c, p.clone().setY(M(0, gy + H, 0).y - c.hipY * AVS), yaw);
  c.torso.rotation.x = o.lean ?? 0.25;
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const up = o.one && i === c.rightSide;
    const foot = p.clone().add(sd.clone().multiplyScalar(side * 0.15 * S)).add(f.clone().multiplyScalar((up ? 0.45 : -0.42) * S)); foot.y = M(0, gy + (up ? c.ankleH : 0.08), 0).y;
    leg(c, i, foot, up ? f.clone() : f.clone().add(v3(0, -1.2, 0))); }
}
