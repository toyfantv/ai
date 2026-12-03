// ep845 INV-045 "How You Invented the Shopping Cart" (video-farm stories/oddtilt-originals/INV-045_shopping_cart.md), ~40 s, 9:16,
// narrated by Brady J (ElevenLabs eleven-v4, fast-paced tags + atempo). Bro's hand basket snaps (milk jugs and cereal boxes across
// the aisle) and his arms stretch to the floor and pop off. You bolt casters on a folding chair with two baskets (Goldman, 1937);
// forty of them jam the entrance. Then the telescoping cart (Watson, 1946): a tapered wire basket and a hinged back gate, six carts
// nest in two metres, the red kid seat folds out. Swivel casters steer, until one possessed wheel shimmies and shakes Bro to
// pieces. In the lot Bro shoves his cart at the speed bump instead of the corral, so you weld twin NOS bottles under the rack:
// blue flames, an impact frame, a wheelie off the bump, over four parked sedans, a slam-dunk into the corral (CRASH-LOCK), Bro
// draped upside down over the rail with dizzy eyes; a quarter pops out of the lock. Congratulations.
// Cast: You = farm_trend_tech_boy (store apron), Bro = farm_trend_street_boy (Alti faces); extras: anime avatars (farm_gojo,
// farm_sukuna, farm_yuji, farm_luffy when exported) and Animal Crossing villagers (acnh.js: local render only); cameo
// farm_toy_fan_tv scanning a vinyl record at the self-checkout under the TOY FAN TV - AISLE 9 banner.
// Models: Sketchfab CC BY "Generic passenger car pack" (Comrade1280); everything else is built in code (engine/cart845.js).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
// no Ponlai finish (2026-12-03: the user wants vivid and clear, no haze, no sub-frame ghosting)
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadModel } from '../engine/unh770.js';
import { splinters } from '../engine/tree805.js';
import { loadVillagers, makeVillager, walkBetween, blinkEyes, talkEnvelope } from '../engine/acnh.js';
import * as X from '../engine/cart845.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_trend_tech_boy', BRO = 'farm_trend_street_boy', TOY = 'farm_toy_fan_tv';
const ANIME = ['farm_gojo', 'farm_sukuna', 'farm_yuji', 'farm_luffy'];
const VILL = ['bob', 'rosie', 'punchy', 'apollo', 'ankha', 'raymond', 'isabelle', 'timmy_tommy_nook', 'marshal', 'lolly'];
const R = X.R;
const C = X.CART;

// ---- places ----
const LOT = v3(0, 0, 900);                  // the parking lot (east is +x)
const CORR = LOT.clone().add(v3(42, 0, 0)); // the corral's centre (rails along x, open end at -x)
const BUMP = LOT.clone().add(v3(-28, 0, 0));
const BAY = v3(-22, 0, 24);                  // the nesting demo inside the store (carts along +x)

// ---- the timeline (narration word times, build/ep845/timeline.json) ----
const T = {
  snap: 0.12, rip: 2.86, off: 3.62, chair: 4.75, wheels: 5.33, baskets: 6.85, great: 7.96, forty: 8.9, clog: 9.66,
  side: 11.45, taper: 11.79, hinge: 13.13, nest: 14.15, seat: 15.45, casters: 16.25, poss: 18.82, wobble: 19.42, vib: 20.4,
  lot: 22.9, lazy: 23.33, shove: 23.45, bump: 24.55, weld: 26.42, nitrous: 27.18, grab: 28.62, ignite: 29.42, launch: 29.53,
  air: 29.85, land: 32.45, lock: 32.95, drape: 33.15, pay: 34.62, quarter: 34.95, congr: 36.02, end: 39.5,
};

// ---- helpers (as ep805) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.position.copy(a.userData.p0); a.visible = true; }); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.position.y = 0; }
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
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function walkCycle(c, ph, amp = 0.55) { const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp; c.knee?.forEach((k, i) => { k.rotation.x = Math.max(0, (i ? -s : s)) * amp * 0.8; }); c.root.position.y += Math.abs(Math.cos(ph)) * 0.08; }
// a cart's world pose: position of its origin (rear wall, floor), heading (forward = +z rotated), pitch (nose up +), roll
function cartPose(cart, p, yaw, pitch = 0, roll = 0) { cart.position.copy(p); cart.rotation.set(-pitch, yaw, roll, 'YXZ'); cart.updateMatrixWorld(true); }
const handlePts = (cart, k = 0.62) => [cart.localToWorld(v3(-cart.handleHalf * k, C.handleY, C.handleU)), cart.localToWorld(v3(cart.handleHalf * k, C.handleY, C.handleU))];
// hands on a cart's handle from behind: who stands at `back` studs behind the grip, both hands on the grip
function pushPose(c, cart, back = 1.55, lean = 0.22) {
  cart.updateMatrixWorld(true);
  const hp = cart.localToWorld(v3(0, 0, C.handleU - back)); hp.y = cart.position.y;
  const yaw = cart.rotation.y; place(c, hp, yaw); c.torso.rotation.x = lean;
  const [a, b] = handlePts(cart);
  c.root.updateMatrixWorld(true);
  const sA = c.arms[0].getWorldPosition(v3()), dA = sA.distanceTo(a), dB = sA.distanceTo(b);
  const L = dA < dB ? a : b, Rr = dA < dB ? b : a;
  reach(c, 0, L, v3(c.sx[0] * 0.6, -1, -0.3)); reach(c, 1, Rr, v3(c.sx[1] * 0.6, -1, -0.3));
  return yaw;
}

// ---- the hook: the basket snap and the groceries (ballistic, a bounce, then at rest) ----
function itemAt(it, t) {
  const a = t - it.t0;
  if (a < 0) return { p: it.p0.clone(), r: it.r0.clone() };
  const g = 34, vy = it.v.y, y0 = it.p0.y - it.rest;
  const tl = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;         // first landing
  let p, spin = Math.min(a, tl);
  if (a < tl) p = it.p0.clone().add(v3(it.v.x * a, vy * a - 0.5 * g * a * a, it.v.z * a));
  else { const b = a - tl, v2 = (g * tl - vy) * 0.28, tb = 2 * v2 / g, base = it.p0.clone().add(v3(it.v.x * tl, -y0, it.v.z * tl));
    const fr = Math.min(b, tb + 0.35); const slide = 0.25 * (1 - Math.exp(-fr * 4));
    p = base.add(v3(it.v.x * slide, b < tb ? v2 * b - 0.5 * g * b * b : 0, it.v.z * slide)); p.y += it.rest; return { p, r: it.rEnd.clone() }; }
  p.y += 0;   // above the rest height during flight
  const r = new THREE.Euler(it.r0.x + it.w.x * spin, it.r0.y + it.w.y * spin, it.r0.z + it.w.z * spin);
  const k = smooth(tl - 0.12, tl, a); return { p, r: new THREE.Euler(lerp(r.x, it.rEnd.x, k), lerp(r.y, it.rEnd.y, k), lerp(r.z, it.rEnd.z, k)) };
}

// ---- Bro ----
function poseBro(t) {
  const c = W.bro; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.04, armsOff = 0, stretch = 0, jit = 0, noArms = false;
  if (ft < T.chair) {                                         // the hook: in aisle 9, the basket snaps, arms stretch and pop off
    const p = v3(0.6, 0, 1.2 - Math.min(ft, 0.4) * 1.5); place(c, p, Math.PI);
    stretch = smooth(T.rip - 0.05, T.rip + 0.45, t);
    fc = ft < 0.9 ? 'shocked' : ft < T.rip ? 'scream' : ft < T.off ? 'pain' : 'cry';
    // both hands were on the basket handle; after the snap the arms hang, stretched to the floor
    if (ft < T.snap + 0.05) { const h = W.handTop; hr = h.clone().add(v3(0.25, 0, 0)); hl = h.clone().add(v3(-0.25, 0, 0)); }
    armsOff = smooth(T.off, T.off + 0.5, t);
    look = ft < T.rip ? v3(0.6, 0, -2.5) : W.camPos.clone(); lean = 0.08 + 0.1 * stretch;
  } else if (ft < T.casters) { c.root.visible = false; return;
  } else if (ft < T.lot) {                                    // pushing the cart round the corner; the possessed wheel
    const yaw = pushPose(c, W.cart1, 1.55, 0.18);
    fc = ft < T.poss ? 'happy' : ft < T.wobble ? 'surprised' : ft < T.vib ? 'nervous' : 'AUUUUGH';
    if (ft >= T.wobble) jit = 0.06 + 0.16 * smooth(T.wobble, T.vib, t);
    look = ft < T.wobble ? W.cart1.localToWorld(v3(0, 1, 4)) : W.camPos.clone();
    hr = hl = null; lean = 0.18;
    if (jit) { c.root.position.x += Math.sin(t * 157) * jit; c.root.position.z += Math.sin(t * 131 + 1) * jit; c.torso.rotation.z = Math.sin(t * 143) * jit * 1.2; c.head.rotation.z = Math.sin(t * 171) * jit * 2; }
    c.root.updateMatrixWorld(true); const [a, b] = handlePts(W.cart1); const sA = c.arms[0].getWorldPosition(v3());
    const L = sA.distanceTo(a) < sA.distanceTo(b) ? a : b, Rr = L === a ? b : a; reach(c, 0, L, v3(c.sx[0] * 0.6, -1, -0.3)); reach(c, 1, Rr, v3(c.sx[1] * 0.6, -1, -0.3));
    c.torso.rotation.x = lean; noArms = true;
    void yaw;
  } else if (ft < T.grab - 0.05) {                            // the lot: shoves the cart away, walks off on his phone
    const cs = W.cartStart.clone();
    if (ft < T.shove + 0.15) { pushPose(c, W.cart2, 1.55, 0.2); fc = 'bored'; noArms = true; }
    else { const u = smooth(T.shove + 0.2, T.shove + 2.2, t); const p = cs.clone().add(v3(-1.9 + u * 4, 0, -0.6 - u * 6)); place(c, p, 2.55); walkCycle(c, t * 9, 0.5 * (1 - smooth(T.shove + 2.0, T.shove + 2.3, t)));
      hr = side(c, 0, 0.8, 4.9, 0.9); fc = 'smug'; look = W.cart2.position.clone().add(v3(0, 2, 0)); W.phone.visible = true; }
    if (ft >= T.weld - 0.3) { c.root.visible = false; return; }
  } else if (ft < T.ignite) {                                 // back at the handle, smug
    pushPose(c, W.cart2, 1.5, 0.28); fc = 'smug'; noArms = true; look = W.cart2.localToWorld(v3(0, 1, 8));
  } else if (ft < T.land) {                                   // the ride: holding on, flying behind like a flag
    const k = smooth(T.ignite, T.air, t); const cart = W.cart2; cart.updateMatrixWorld(true);
    const [a, b] = handlePts(cart);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    // the body streams behind the handle: torso along -forward, arms reaching forward to the grip
    const fwd = v3(0, 0, 1).applyQuaternion(cart.quaternion), up = v3(0, 1, 0);
    const flag = k * (0.75 + 0.15 * Math.sin(t * 23));
    const yaw = cart.rotation.y; c.root.rotation.set(-flag * 1.25, yaw, Math.sin(t * 17) * 0.08 * k, 'YXZ');
    // put the shoulders just behind the grip
    c.root.position.copy(mid); c.root.updateMatrixWorld(true);
    const sh = c.arms[0].getWorldPosition(v3()).add(c.arms[1].getWorldPosition(v3())).multiplyScalar(0.5);
    const want = mid.clone().addScaledVector(fwd, -lerp(0.9, 0.55, k)).addScaledVector(up, lerp(-0.6, -0.2, k));
    c.root.position.add(want.sub(sh)); c.root.updateMatrixWorld(true);
    reach(c, 0, c.arms[0].getWorldPosition(v3()).distanceTo(a) < c.arms[0].getWorldPosition(v3()).distanceTo(b) ? a : b, v3(0, -1, 0));
    reach(c, 1, c.arms[1].getWorldPosition(v3()).distanceTo(a) < c.arms[1].getWorldPosition(v3()).distanceTo(b) ? a : b, v3(0, -1, 0));
    c.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 19 + i * 2.5) * 0.5 * k; });
    fc = ft < T.launch ? 'grin' : ft < T.air + 0.6 ? 'scream' : 'terrified'; noArms = true;
  } else {                                                    // flung over the stack, draped over the corral's end rail
    const k = smooth(T.land, T.drape, t);
    const rail = W.rail.clone();
    const p0 = W.cart2.localToWorld(v3(0, 4, -1));
    // a short arc from the handle to the rail, a forward flip
    const p = lp3(p0, rail, easeOut(k)); p.y += Math.sin(k * Math.PI) * 4.5;
    W.drapeAt(c, t, k, p);
    fc = ft < T.drape ? 'terrified' : 'dizzy'; noArms = true; look = null;
  }
  if (!noArms) for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s, 0.06 + stretch * 0.02); }
  if (stretch > 0 || armsOff > 0) {                           // noodle arms: longer and down to the floor, then they drop off
    for (const s of [0, 1]) { const a = c.arms[s];
      a.scale.y = 1 + stretch * 1.15; a.rotation.x = 0.05 * stretch; a.rotation.z = c.sx[s] * 0.06;
      // popped off: the body's arm hides, a loose copy drops from the shoulder and lies on the floor beside him
      const cl = W.armCl[s]; cl.visible = armsOff > 0;
      if (armsOff > 0) { a.visible = false; c.root.updateMatrixWorld(true); const sh = a.getWorldPosition(v3());
        const fall = easeIn(clamp((t - T.off) / 0.32)); const lie = v3(sh.x + c.sx[s] * (0.9 + 0.5 * fall) * Math.cos(c.root.rotation.y), 0.55, sh.z - c.sx[s] * 0.9 * Math.sin(c.root.rotation.y));
        cl.position.copy(sh).lerp(lie, fall); cl.scale.set(QS, QS * 2.15, QS);
        cl.rotation.set(0, c.root.rotation.y, c.sx[s] * Math.PI / 2 * fall, 'YXZ');
        if (t > T.off + 0.32 && t < T.off + 0.5) cl.position.y += Math.sin((t - T.off - 0.32) / 0.18 * Math.PI) * 0.25; } } }
  else { c.arms.forEach((a) => a.scale.set(1, 1, 1)); W.armCl.forEach((x) => { x.visible = false; }); }
  if (look) lookAtP(c, look, 0.8);
  if (ft < T.chair || ft >= T.casters) face(c, fc, t, 0.35, { noBlink: ['scream', 'AUUUUGH', 'terrified', 'dizzy'].includes(fc) });
  W.phone.visible = W.phone.visible && c.root.visible;
  c.root.updateMatrixWorld(true);
}

// ---- You (the inventor) ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'focused', look = null, lean = 0.04;
  W.drill.visible = false; W.torch.visible = false; W.mask.visible = false;
  if (ft < T.chair - 0.05) { c.root.visible = false; return; }
  if (ft < T.great) {                                        // kneeling at the chair: the drill on a caster, then the baskets
    const ch = W.chair.position; place(c, ch.clone().add(v3(-2.6, 0, 1.4)), Math.PI * 0.62);
    sitPose(c, 0.85, 1.2); c.root.position.y = -0.55; lean = 0.25;
    const tgt = ft < T.baskets - 0.4 ? W.chair.localToWorld(v3(-0.85, 0.05, 0.78)) : W.chair.localToWorld(v3(-0.2, 2.6, 0.4));
    const k = (Math.sin(t * 24) + 1) * 0.03;
    hr = tgt.clone().add(v3(-0.5, 0.35 + k, 0.1)); hl = tgt.clone().add(v3(-0.4, 0.8, -0.4));
    W.drill.visible = ft < T.baskets - 0.4; fc = ft < T.baskets - 0.4 ? 'focused' : 'grin'; look = tgt;
  } else if (ft < T.forty - 0.1) {                            // "Great": pushes it, proud
    const u = (t - T.great);
    W.chairPos = W.chairStart.clone().add(v3(0, 0, u * 3.2));
    const back = W.chairPos.clone().add(v3(0, 0, -2.2)); place(c, back, 0);
    walkCycle(c, t * 9, 0.4); lean = 0.25;
    hr = W.chair.localToWorld(v3(-0.75, 4.2, -0.95)); hl = W.chair.localToWorld(v3(0.75, 4.2, -0.95));
    fc = 'happy'; look = W.camPos.clone();
  } else if (ft < T.side) { c.root.visible = false; return;
  } else if (ft < T.casters) {                                 // the side cutaway: at the end of the nest, then the kid seat
    const last = W.nest[W.nest.length - 1]; last.updateMatrixWorld(true);
    const p = last.localToWorld(v3(-1.3, 0, -1.6)); p.y = 0; place(c, p, Math.PI * 0.5 + 0.6);
    fc = ft < T.seat ? 'smug' : 'happy'; look = last.localToWorld(v3(0, 2.2, 0));
    if (ft >= T.seat - 0.2) { hr = last.localToWorld(v3(0.3, C.H1 - 0.9, -0.25)); }
    if (ft < T.hinge + 0.6 && ft >= T.hinge - 0.2) { hr = W.demo.localToWorld(v3(0.3, C.H1 - 0.3, 0.1)); }
  } else if (ft < T.weld - 0.05) { c.root.visible = false; return;
  } else if (ft < T.grab) {                                   // welding the NOS bottles under the bottom rack: kneeling, mask on
    const cart = W.cart2; cart.updateMatrixWorld(true);
    const p = cart.localToWorld(v3(2.6, 0, 1.4)); p.y = 0; place(c, p, cart.rotation.y - Math.PI * 0.5);
    sitPose(c, 0.85, 1.25); c.root.position.y = -0.55; lean = 0.35;
    const tgt = W.weldAt(t);
    hr = tgt.clone().add(v3(-0.25, 0.2, 0)); hl = tgt.clone().add(v3(-0.6, -0.1, 0.5));
    W.torch.visible = true; W.mask.visible = true; fc = 'focused'; look = tgt;
  } else if (ft < T.congr - 0.1) { c.root.visible = false; return;
  } else {                                                     // congratulations: a thumbs-up by the corral
    const p = CORR.clone().add(v3(-3.5, 0, 5.2)); place(c, p, Math.PI * 0.9);
    hr = side(c, 0, 1.0, 5.4, 0.9); fc = 'grin'; look = W.camPos.clone();
  }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2);
  c.root.updateMatrixWorld(true);
  if (W.drill.visible) { const h = c.elbow[0].localToWorld(v3(0, -c.J.fa * 0.93, 0)); W.drill.position.copy(h); W.drill.quaternion.copy(c.elbow[0].getWorldQuaternion(new THREE.Quaternion())); }
  if (W.torch.visible) { const h = c.elbow[0].localToWorld(v3(0, -c.J.fa * 0.93, 0)); W.torch.position.copy(h); W.torch.lookAt(W.weldAt(t)); }
}

// ---- extras: anime avatars and Animal Crossing villagers ----
function poseExtras(t) {
  const ft = W.ft;
  for (const e of W.extras) {
    const on = ft >= e.from && ft < e.to; e.root.visible = on;
    if (!on) continue;
    if (e.kind === 'av') { const c = e.c; rs(c); place(c, e.p, e.yaw); e.pose && e.pose(c, t); face(c, e.face || 'neutral', t, e.ph || 0.5, { noBlink: e.face === 'dizzy' }); if (e.look) lookAtP(c, typeof e.look === 'function' ? e.look() : e.look, 0.7); c.root.updateMatrixWorld(true); }
    else { const v = e.v; if (e.walk) { walkBetween(v, t, e.walk[0], e.walk[1], e.walk[2], e.walk[3], { clip: e.clip || 'walk' }); } else { v.root.position.copy(e.p); v.root.rotation.y = e.yaw; v.body(e.clip || 'idle', t + e.ph * 3); }
      v.fx({}); v.face({ eyes: blinkEyes(t, e.ph * 9 + 1, e.eyes || 'open'), talk: e.talk ? talkEnvelope(t, e.talk) : 0 }); }
  }
}

// ---- props over time ----
function propsAt(t) {
  const ft = W.ft;
  const inStore = ft < T.lot;
  W.store.visible = inStore; W.lot.visible = !inStore;
  // the hook: the basket and the groceries
  W.basket.visible = ft < T.chair; if (ft >= T.chair) W.armCl.forEach((x) => { x.visible = false; });
  { const sn = smooth(T.snap - 0.02, T.snap + 0.22, t);
    W.basket.position.copy(W.basketP0).add(v3(0, -easeIn(clamp((t - T.snap) / 0.32)) * (W.basketP0.y - 0.0), 0)); W.basket.position.y = Math.max(0, W.basket.position.y);
    W.basket.rotation.set(0.2 * sn, 0.4, 0.5 * sn - 0.15 * smooth(T.snap + 0.3, T.snap + 0.5, t));
    W.basket.handles[0].rotation.z = -1.3 * sn; W.basket.handles[1].rotation.z = -0.9 * sn; }
  for (const it of W.items) { it.o.visible = ft < T.chair; if (!it.o.visible) continue; const s = itemAt(it, t); it.o.position.copy(s.p); it.o.rotation.copy(s.r); }
  // the chair cart and the jam
  W.chair.visible = ft >= T.chair - 0.1 && ft < T.forty - 0.1;
  if (W.chair.visible) {
    const wk = smooth(T.wheels - 0.1, T.wheels + 0.35, t);
    W.chair.wheels.forEach((w, i) => { const k = smooth(T.wheels - 0.1 + i * 0.18, T.wheels + 0.15 + i * 0.18, t); w.visible = k > 0.02; w.scale.setScalar(Math.max(0.01, k)); });
    W.chair.baskets.forEach((b, i) => { const k = smooth(T.baskets - 0.15 + i * 0.22, T.baskets + 0.1 + i * 0.22, t); b.visible = k > 0.01; b.position.y = b.userData.y0 + (1 - k) * 3; });
    const p = ft >= T.great ? (W.chairPos || W.chairStart) : W.chairStart;
    W.chair.position.copy(p).setY(wk * W.chair.lift * 0 + (wk > 0.5 ? W.chair.lift : 0));
  }
  W.jam.visible = ft >= T.forty - 0.1 && ft < T.side;
  if (W.jam.visible) W.jam.children.forEach((ch) => { const d = ch.userData; const a = t - d.t0; ch.visible = a > -0.01;
    const u = easeOut(clamp(a / d.dur)); ch.position.copy(d.from).lerp(d.to, u); ch.rotation.set(d.r.x * u, d.r.y, d.r.z * u); if (a > d.dur && a < d.dur + 0.25) ch.position.y += Math.sin((a - d.dur) / 0.25 * Math.PI) * 0.4; });
  // the nesting demo
  W.bay.visible = ft >= T.side - 0.05 && ft < T.casters;
  if (W.bay.visible) {
    // the demo cart: its gate swings up and down on "hinge"
    const gk = smooth(T.hinge, T.hinge + 0.35, t) * (1 - smooth(T.hinge + 0.75, T.hinge + 1.0, t));
    W.demo.gateK(gk);
    W.demo.wire.emissive.set('#33d6ff'); W.demo.wire.emissiveIntensity = 0.9 * Math.max(0, Math.sin(clamp((t - T.taper) / 0.9) * Math.PI));
    W.demo.visible = ft < T.nest - 0.02;
    // the nest: cart k slides in from the right, the cart in front swings its gate up as it arrives
    const n = W.nest.length;
    for (let k = 0; k < n; k++) { const cart = W.nest[k];
      const ta = T.nest + (k - 1) * 0.2, u = k === 0 ? 1 : easeOut(clamp((t - ta) / 0.26));
      const x = W.nestX(k) - (1 - u) * 14; cartPose(cart, v3(x, 0, BAY.z), Math.PI / 2);
      cart.visible = ft >= T.nest - 0.02 && (k === 0 || t >= ta - 0.02);
      // my gate: up while a cart behind me is inside (its front past my rear wall)
      const nx = W.nest[k + 1]; let g = 0; if (nx && nx.visible) { const front = nx.position.x + C.L; g = smooth(cart.position.x - 0.1, cart.position.x + 1.4, front); }
      cart.gateK(g); cart.seatK(k === n - 1 ? smooth(T.seat, T.seat + 0.35, t) : 0);
    }
  }
  // aisle 9 cart (the wobble)
  W.cart1.visible = ft >= T.casters - 0.05 && ft < T.lot;
  if (W.cart1.visible) {
    const u = clamp((t - T.casters) / (T.lot - T.casters));
    // round the end-cap from the cross aisle (heading -x) into aisle 9 (heading -z), then down the aisle
    const path = W.cartPath(u); cartPose(W.cart1, path.p, path.yaw, 0, 0);
    const shim = ft >= T.wobble ? (0.25 + 0.75 * smooth(T.wobble, T.vib, t)) : 0;
    W.cart1.casters.forEach((cs, i) => { cs.wh.rotation.x = -path.s / X.CART.wheelR * 1;
      cs.piv.rotation.y = cs.front ? path.steer + (i === 0 ? shim * Math.sin(t * 2 * Math.PI * 22) * 0.9 : 0) : 0; });
    if (shim > 0) { W.cart1.position.x += Math.sin(t * 149) * 0.05 * shim; W.cart1.rotation.z = Math.sin(t * 137) * 0.03 * shim; W.cart1.updateMatrixWorld(true); }
    W.groc.forEach((g, i) => { g.position.copy(g.userData.p0); if (shim > 0) { g.position.y += Math.abs(Math.sin(t * 40 + i * 2)) * 0.25 * shim; g.rotation.z = Math.sin(t * 33 + i) * 0.2 * shim; } });
  }
  // the lot cart: the shove, the weld, the NOS ride, the dunk
  W.cart2.visible = !inStore;
  if (W.cart2.visible) cart2At(t);
  W.flyer = W.cart2;
  W.nos(t);
  // the corral stack
  W.stack.forEach((cart, k) => { cartPose(cart, W.stackPos(k), Math.PI / 2); cart.gateK(1); cart.seatK(0); });
  W.stack[W.stack.length - 1].gateK(smooth(W.cart2.position.x + C.L - 0.4, W.cart2.position.x + C.L + 1.0, W.stackPos(W.stack.length - 1).x + C.L + 0.8) * 0 + smooth(T.land + 0.05, T.lock - 0.1, t));
  // the quarter
  W.coin.visible = ft >= T.quarter - 0.02 && ft < T.end;
  if (W.coin.visible) { const a = t - T.quarter; W.cart2.updateMatrixWorld(true); const p0 = W.cart2.lock.localToWorld(v3(0, -0.12, -0.15)); W.coin.position.copy(p0).add(v3(0, a * 6 - 0.5 * 14 * a * a, -a * 0.8)); W.coin.position.y = Math.max(W.coin.position.y, 0.06);
    W.coin.rotation.set(a * 20, 0, 0); }
  W.phone.visible = ft >= T.shove + 0.2 && ft < T.weld - 0.3;
  if (W.phone.visible) { W.bro.root.updateMatrixWorld(true); const h = W.bro.elbow[0].localToWorld(v3(0, -W.bro.J.fa * 0.93, 0)); W.phone.position.copy(h); W.phone.rotation.copy(W.bro.root.rotation); }
  W.sparksOn = ft >= T.weld && ft < T.grab - 0.1;
}

// the lot cart's pose over time
function cart2At(t) {
  const ft = W.ft, c = W.cart2, start = W.cartStart, yaw = Math.PI / 2;
  const stopX = BUMP.x - 1.15 - (C.L - 0.12) - 0.22;   // front wheels resting against the bump
  let p = start.clone(), pitch = 0, roll = 0, spin = 0;
  if (ft < T.shove) p = start.clone();
  else if (ft < T.ignite) { const u = easeOut(clamp((t - T.shove) / (T.bump - T.shove))); p.x = lerp(start.x, stopX, u); if (t > T.bump && t < T.bump + 0.25) pitch = 0.04 * Math.sin((t - T.bump) / 0.25 * Math.PI); spin = (p.x - start.x); }
  else if (ft < T.air) { const u = clamp((t - T.ignite) / (T.air - T.ignite)); p.x = stopX + 4.5 * u * u; p.y = smooth(0.5, 1, u) * 1.0; pitch = 0.42 * smooth(0.25, 0.9, u); spin = 40 * u; }
  else if (ft < T.land) { const u = clamp((t - T.air) / (T.land - T.air)); const x0 = stopX + 4.5, x1 = W.landX;
    p.x = lerp(x0, x1, u); p.y = 1.0 + 4 * u * (1 - u) * 17 * (1 - 0.15 * u) - u * 1.0; pitch = lerp(0.42, -0.35, easeInOut(u)); roll = Math.sin(u * Math.PI) * 0.12; spin = 40 + u * 60; }
  else { const u = easeOut(clamp((t - T.land) / (T.lock - T.land))); p.x = lerp(W.landX, W.flyX, u); p.y = 0; pitch = -0.35 * (1 - smooth(T.land, T.land + 0.12, t)); spin = 100;
    if (t > T.lock && t < T.lock + 0.2) roll = 0.03 * Math.sin((t - T.lock) / 0.2 * Math.PI * 3); }
  p.z = start.z; cartPose(c, p, yaw, pitch, roll);
  c.casters.forEach((cs) => { cs.wh.rotation.x = -spin / C.wheelR * 0.3; cs.piv.rotation.y = 0; });
  c.updateMatrixWorld(true);
}

// ---- particles: sparks, flames' smoke, tire smoke, debris ----
function particles(t) {
  const ft = W.ft, sl = [], dl = [];
  // welding sparks (stepped at 30 fps)
  if (W.sparksOn) { const tip = W.weldAt(t); for (let j = 0; j < 10; j++) { const s = Math.floor(t * 30) * 13 + j; sl.push({ t0: Math.floor(t * 30) / 30 - (j % 4) * 0.04, pos: tip, vel: v3((R(s) - 0.5) * 10, 2 + R(s + 1) * 6, (R(s + 2) - 0.5) * 10), dur: 0.4, size: 0.07, len: 1.2, color: j % 2 ? '#fff6c0' : '#ffb24a', g: 30, spin: 0 }); } }
  // the snap: a few plastic chips
  if (ft >= T.snap && ft < T.snap + 1.0) for (let j = 0; j < 14; j++) sl.push({ t0: T.snap, pos: W.handTop.clone(), vel: v3((R(j) - 0.5) * 10, 3 + R(j + 1) * 6, (R(j + 2) - 0.5) * 8), dur: 1.0, size: 0.18, len: 0.5, color: '#26282c', g: 34, floor: 0.05 });
  // the jam: chair-cart clatter dust
  if (ft >= T.forty && ft < T.side) for (let j = 0; j < 24; j++) dl.push({ t0: T.forty + j * 0.06, pos: W.jamAt.clone().add(v3((R(j) - 0.5) * 12, 0.5, (R(j + 3) - 0.5) * 6)), vel: v3((R(j + 5) - 0.5) * 4, 1, (R(j + 6) - 0.5) * 2), size: 3, grow: 2, dur: 1.4, color: '#d8d2c6', alpha: 0.35, rise: 0.6 });
  // the NOS: exhaust smoke and the tire smoke at the launch
  if (ft >= T.ignite && ft < T.land) { const rate = 50; W.cart2.updateMatrixWorld(true);
    for (let k = Math.ceil(Math.max(T.ignite, t - 1.6) * rate); k <= Math.floor(t * rate); k++) { const tt = k / rate; const p = W.trailAt(tt); dl.push({ t0: tt, pos: p, vel: v3(-4 + (R(k) - 0.5) * 2, 1 + R(k + 1), (R(k + 2) - 0.5) * 2), size: 1.4, grow: 2.6, dur: 1.6, color: k % 3 ? '#cfd8e6' : '#9fb0c8', alpha: 0.55, rise: 0.5 }); } }
  if (ft >= T.ignite && ft < T.air + 1.5) for (let j = 0; j < 40; j++) { const tt = T.ignite + j * 0.012; dl.push({ t0: tt, pos: v3(W.landStartX + (R(j) - 0.5) * 2, 0.4, W.cartStart.z + (R(j + 1) - 0.5) * 2.4), vel: v3(-6 - R(j + 2) * 6, 1.5 + R(j + 3) * 2, (R(j + 4) - 0.5) * 6), size: 2.4, grow: 3.0, dur: 2.0, color: '#e6e8ec', alpha: 0.7, rise: 0.8 }); }
  // the dunk: sparks and a clatter
  if (ft >= T.land && ft < T.land + 1.2) { const p = v3(W.landX + 1.5, 0.3, CORR.z); for (let j = 0; j < 40; j++) sl.push({ t0: T.land + R(j) * 0.05, pos: p.clone().add(v3(R(j + 1) * 2, 0, (R(j + 2) - 0.5) * 2)), vel: v3(4 + R(j + 3) * 8, 2 + R(j + 4) * 5, (R(j + 5) - 0.5) * 8), dur: 0.6, size: 0.07, len: 1.4, color: j % 2 ? '#fff6c0' : '#ffb24a', g: 28, spin: 0 });
    for (let j = 0; j < 12; j++) dl.push({ t0: T.land + j * 0.02, pos: p.clone(), vel: v3((R(j + 40) - 0.2) * 6, 1, (R(j + 41) - 0.5) * 6), size: 2, grow: 2.4, dur: 1.4, color: '#d8d2c6', alpha: 0.45, rise: 0.6 }); }
  W.spl.set(t, sl); W.smoke.set(t, dl);
}

// ---- shots (9:16; action wide: full bodies) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const bro = () => W.bro.root.position, you = () => W.you.root.position;
  add('hook', 0, (u) => ({ pos: v3(4.2 - u * 0.8, 4.4, -9.5 + u * 0.6), look: v3(0.4, 2.6, 0.2), fov: 60 }));
  add('arms', T.rip - 0.08, (u) => ({ pos: v3(-3.4 + u * 0.4, 3.6, -8.6 + u * 0.8), look: v3(0.5, 2.7, 0.9), fov: 56 }));
  add('chair', T.chair - 0.05, (u) => { const p = W.chairStart; return { pos: p.clone().add(v3(3.2 - u * 0.6, 4.6, 9.0 - u * 0.8)), look: p.clone().add(v3(-1.5, 2.0, 0.5)), fov: 60 }; });
  add('great', T.great - 0.02, (u) => { const p = W.chairPos || W.chairStart; return { pos: p.clone().add(v3(3.8, 4.8, 9.5)), look: p.clone().add(v3(0, 2.8, -0.6)), fov: 60 }; });
  add('jam', T.forty - 0.1, (u) => ({ pos: W.jamAt.clone().add(v3(9 - u * 2, 11 - u * 1.5, -24 + u * 4)), look: W.jamAt.clone().add(v3(0, 2.0, 0)), fov: 62 }));
  add('side', T.side - 0.03, (u) => { const x = BAY.x + lerp(0.3, 1.6, smooth(0.45, 0.6, u)); return { pos: v3(x, 4.2, BAY.z + 12.5), look: v3(x, 2.0, BAY.z), fov: 56 }; });
  add('casters', T.casters - 0.03, (u, t) => { W.cart1.updateMatrixWorld(true); const p = W.cart1.localToWorld(v3(-6.5, 1.6, 6.5)); p.y = 1.6; return { pos: p, look: W.cart1.localToWorld(v3(0, 1.4, 0.6)), fov: 58 }; });
  add('possessed', T.poss - 0.02, (u, t) => { W.cart1.updateMatrixWorld(true); const w = W.cart1.casters[0].piv.getWorldPosition(v3()); const p = W.cart1.localToWorld(v3(-3.6, 0.9, 7.0)); p.y = 0.95; return { pos: p, look: w.clone().add(v3(0, 0.6, 0)), fov: 52 }; });
  add('vibrate', T.vib - 0.02, (u, t) => { W.cart1.updateMatrixWorld(true); const p = W.cart1.localToWorld(v3(-4.0, 4.6, 7.8)); return { pos: p, look: W.cart1.localToWorld(v3(0, 2.6, -0.8)), fov: 58 }; });
  add('lot', T.lot, (u) => ({ pos: W.cartStart.clone().add(v3(-12 + u * 1.5, 4.5, 7)), look: W.cartStart.clone().add(v3(3 + u * 2, 2.2, -1.5)), fov: 60 }));
  add('weld', T.weld - 0.02, (u) => { const c = W.cart2.position; return { pos: c.clone().add(v3(-5.6 + u * 0.5, 1.9, -0.4)), look: c.clone().add(v3(1.4, 1.1, -1.9)), fov: 58 }; });
  add('grab', T.grab - 0.05, (u) => { const c = W.cart2.position; return { pos: c.clone().add(v3(-6.5, 4.6, 8.0 - u * 0.8)), look: c.clone().add(v3(0, 3.0, 0)), fov: 58 }; });
  add('launch', T.ignite - 0.02, (u, t) => { const c = W.cart2.position; return { pos: v3(W.landStartX - 9, 2.2, W.cartStart.z + 8.5), look: c.clone().add(v3(1.5, 2.6, 0)), fov: 58 }; });
  add('flight', T.air + 0.12, (u, t) => { const c = W.cart2.position; return { pos: v3(c.x - 7, Math.max(6, c.y * 0.55 + 3), LOT.z + 27), look: v3(c.x + 1.5, (c.y + 3) * 0.62, LOT.z), fov: 62 }; });
  add('dunk', T.land - 0.25, (u) => ({ pos: CORR.clone().add(v3(-12 + u * 1.5, 8.5, 15 - u * 1.5)), look: CORR.clone().add(v3(1.5, 2.6, 0)), fov: 60 }));
  add('payoff', T.pay - 0.05, (u) => ({ pos: W.rail.clone().add(v3(-5.4 + u * 0.4, 0.2, 8.6 - u * 0.6)), look: W.rail.clone().add(v3(-1.2, -1.2, 0)), fov: 58 }));
  add('congr', T.congr - 0.02, (u) => ({ pos: CORR.clone().add(v3(-9 - u * 8, 6 + u * 14, 15 + u * 12)), look: CORR.clone().add(v3(0, 2.5 - u * 0.5, 1)), fov: 60 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function colourAt(t) {
  const cm = W.cm, ft = W.realFt;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (ft >= T.launch && ft < T.launch + 2 / 60) return cm.set({ mono: 1, contrast: 1.6, only: [W.cart2], keepSat: 1.4 });
  if (ft >= T.land && ft < T.land + 2 / 60) return cm.set({ mono: 1, contrast: 1.6, only: [W.cart2], keepSat: 1.4 });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.realFt; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const lp = W.cart2.localToWorld(v3(0, 1, -1));
  if (ft >= T.launch && ft < T.launch + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; at(lp); }
  if (ft >= T.land && ft < T.land + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; at(lp); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.launch, 0.55, 0.05, lp); sw(T.land + 0.02, 0.5, 0.04, lp);
  if (im.uChroma) im.uChroma.value = 0;
  // the cyan launch ring (kit material) on the ground
  { const a = t - T.launch; W.ring.visible = a > 0 && a < 0.9 && W.lot.visible; if (W.ring.visible) { W.ring.position.set(W.landStartX + 1, 0.15, W.cartStart.z); W.ring.scale.setScalar(1 + a * 26); const u = W.ring.material.uniforms; if (u.uOpacity) u.uOpacity.value = 1 - a / 0.9; if (u.uTime) u.uTime.value = t; W.ring.rotation.set(-Math.PI / 2, 0, 0); } }
  const sh = W.shotName, f = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  W.afx.set(ft, { streak: sh === 'flight' ? 0.7 : sh === 'launch' && ft > T.launch ? 0.5 : 0, angle: 0.08,
    focus: Math.max(f(T.snap, 0.4, 0.7), f(T.off, 0.4, 0.6), f(T.forty, 0.5, 0.5), f(T.launch, 0.6, 0.95), f(T.land, 0.5, 0.9), f(T.wobble, 0.35, 0.6)), cx: 0.5, cy: 0.45 });
}

function renderAt(t) {
  const real = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  W.realFt = real; W.ft = real;
  const env = real < T.lot ? W.STORE : W.ENV; applyEnv(ctx, env);
  W.rims.forEach((l) => { l.visible = true; });
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  for (let pass = 0; pass < 2; pass++) { propsAt(real); poseBro(real); poseYou(real); poseExtras(real); W.scene.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.snap, 0.3, 0.4), sk(T.launch, 0.7, 1.2), sk(T.land, 0.6, 1.1), sk(T.wobble, 3.4, 0.25), sk(T.forty, 0.4, 0.5));
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  // the rims sit behind the subject, relative to the camera
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x); W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  vfx(real, cam);
  particles(real); W.scene.updateMatrixWorld(true);
  colourAt(t);
  const flash = (real > T.launch && real < T.launch + 0.08 ? 0.35 : 0) + (real > T.land && real < T.land + 0.06 ? 0.25 : 0);
  const steady = ['hook', 'chair', 'side', 'payoff', 'weld', 'grab'].includes(sh.name);
  const span = ['flight', 'congr', 'jam', 'dunk', 'launch'].includes(sh.name) ? 70 : 30;
  frame(ctx, real, sh, { steady, shake: 0, flash, flashColor: '#e6f6ff', shadowSpan: span, capT: t, captionsOff: T.end + 5 });
  ctx.cap.style.opacity = '1';   // words switch cleanly (a scale pop, no fade)
  return sh.name;
}

// ---- the sets ----
function buildStore(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ft = X.floorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(16, 30);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 240), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.16, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0); floor.receiveShadow = true; g.add(floor);
  // gondolas: aisles along z; aisle 9 is x in (-5.4, 5.4)
  for (const x of [-8.0, 8.0, -24, 24, -40, 40]) for (const z of [-60, -10]) { const gd = X.gondola(44, 7.2, Math.abs(x) + z); gd.position.set(x, 0, z); g.add(gd); }
  // end caps with a cereal pyramid (aisle 9's ends)
  // the ceiling (casts no shadow: the sun is the store's key light through it), light strips
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(130, 240), std2('#dcdcd8')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 17; ceil.castShadow = false; ceil.receiveShadow = false; g.add(ceil);
  const lm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 2.2 });
  for (const x of [-16, 0, 16, -32, 32]) for (let z = -90; z < 50; z += 9) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 6), lm); s.position.set(x, 16.8, z); s.castShadow = false; g.add(s); }
  // walls: back, sides, the front with the entrance opening at x in (-6, 6)
  const wm = std2('#e8e2d6'), wb = std2('#2d66c4');
  const wall = (w, h, x, y, z, ry = 0, m = wm) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = false; b.receiveShadow = true; g.add(b); return b; };
  wall(130, 17, 0, 8.5, -95); wall(240, 17, -60, 8.5, 0, Math.PI / 2); wall(240, 17, 60, 8.5, 0, Math.PI / 2);
  wall(52, 17, -32, 8.5, 44); wall(52, 17, 32, 8.5, 44); wall(12, 6, 0, 14, 44);
  wall(130, 1.2, 0, 1.6, -94.6, 0, wb);
  // outside the entrance: a bright daylight plane (opaque)
  const day = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff0ff').multiplyScalar(1.4) })); day.position.set(0, 8, 52); day.rotation.y = Math.PI; g.add(day);
  const lotFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), std2('#55585e')); lotFloor.rotation.x = -Math.PI / 2; lotFloor.position.set(0, 0.01, 49); g.add(lotFloor);
  // aisle signs
  const s9 = X.aisleSign(9, ['DAIRY', 'CEREAL']); s9.position.set(0, 12.2, -2); g.add(s9);
  const s9b = X.aisleSign(9, ['DAIRY', 'CEREAL']); s9b.position.set(0, 12.2, -40); g.add(s9b);
  for (const [x, n, w] of [[-16, 8, ['BAKERY', 'BREAD']], [16, 10, ['SNACKS', 'SODA']], [-32, 7, ['PASTA', 'SAUCE']], [32, 11, ['FROZEN', 'ICE']]]) { const s = X.aisleSign(n, w, n % 2 ? '#d8302a' : '#1f62c8'); s.position.set(x, 12.2, -10); g.add(s); }
  // the self-checkout row near the entrance (x 8..20, z 34), the banner over it
  W.kiosks = []; for (let i = 0; i < 3; i++) { const k = X.kiosk(); k.position.set(10 + i * 5, 0, 36); k.rotation.y = Math.PI; g.add(k); W.kiosks.push(k); }
  const bn = X.banner('TOY FAN TV', 'AISLE 9  -  SELF CHECKOUT'); bn.position.set(15, 10.5, 36.5); g.add(bn);
  // the song covers by the entrance (the channel's easter eggs: small, in the background)
  return g;
}
const std2 = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });

async function buildCars() {
  const src = await loadModel('sf845_cars');
  src.updateMatrixWorld(true);
  const bodies = []; src.traverse((o) => { if (/[ _]body$/i.test(o.name)) bodies.push(o); });
  const wheels = []; src.traverse((o) => { if (/^Wheel_[A-Z]\d*$/.test(o.name)) wheels.push(o); });
  const out = {};
  for (const b of bodies) {
    const bb = new THREE.Box3().setFromObject(b), wh = wheels.filter((w) => { const c = new THREE.Box3().setFromObject(w).getCenter(v3()); return c.x > bb.min.x - 1e-3 && c.x < bb.max.x && c.z > bb.min.z && c.z < bb.max.z; });
    out[b.name.replace(/[ _]?body$/i, '').toLowerCase()] = { body: b, wheels: wh };
  }
  return { src, out };
}
// one car (deep clone of body + its wheels), scaled to `len` studs, length along x, base on y = 0
function carOf(cars, name, len, colour) {
  const e = cars.out[name]; if (!e) return null;
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  for (const o of [e.body, ...e.wheels]) { const c = o.clone(true); c.applyMatrix4(o.parent.matrixWorld); inner.add(c);
    c.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.clone(); if (colour && /body/i.test(m.name) && !/glass|optic/i.test(m.material.name || '')) { m.material.color.set(colour); } } }); }
  inner.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(inner), s = b.getSize(v3());
  if (s.z > s.x) { inner.rotation.y = Math.PI / 2; inner.updateMatrixWorld(true); }
  const b2 = new THREE.Box3().setFromObject(inner), s2 = b2.getSize(v3()), k = len / s2.x;
  inner.scale.setScalar(k); inner.updateMatrixWorld(true);
  const b3 = new THREE.Box3().setFromObject(inner); inner.position.set(-(b3.min.x + b3.max.x) / 2, -b3.min.y, -(b3.min.z + b3.max.z) / 2);
  g.userData.size = b3.getSize(v3());
  return g;
}

async function buildLot(scene) {
  const g = new THREE.Group(); scene.add(g);
  const lt = X.lotTex(); lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(6, 6);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85 })); ground.rotation.x = -Math.PI / 2; ground.position.copy(LOT); ground.receiveShadow = true; g.add(ground);
  // bays: four sedans parked nose-north (+z → their length along z) in a row along x, between the bump and the corral
  const lines = X.bayLines(6, 9, 20); lines.position.copy(LOT).add(v3(4, 0, -10)); g.add(lines);
  const lines2 = X.bayLines(8, 9, 20); lines2.position.copy(LOT).add(v3(0, 0, 18)); g.add(lines2);
  const bump = X.speedBump(18); bump.rotation.y = 0; bump.position.copy(BUMP); g.add(bump);
  // the store front to the north
  const sf = X.storeFront(150, 16); sf.position.copy(LOT).add(v3(0, 0, -62)); g.add(sf);
  // the corral (rails along x: rotated so its open end faces -x)
  const co = X.corral(16, 2.9, 4.4); co.position.copy(CORR); co.rotation.y = -Math.PI / 2; g.add(co); W.corral = co;
  // lamp posts, planters, distant trees (simple)
  const pm = std2('#3a3f46'), lampM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6e0', emissiveIntensity: 0.6 });
  for (const [x, z] of [[-60, -40], [-20, -40], [20, -40], [60, -40], [90, 10], [-90, 10]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 18, 10), pm); p.position.copy(LOT).add(v3(x, 9, z)); p.castShadow = true; g.add(p);
    const h = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 1.2), pm); h.position.copy(LOT).add(v3(x + 1.4, 18, z)); g.add(h); const l = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.9), lampM); l.position.copy(h.position).add(v3(0, -0.3, 0)); g.add(l); }
  const tm = std2('#3f8a3a'), trunk = std2('#6b4a2f');
  for (let i = 0; i < 26; i++) { const tx = -150 + i * 12 + R(i) * 4, tz = -50 + R(i + 1) * 3; const tr = new THREE.Group(); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + R(i + 2) * 4, 1), tm); c.position.y = 12; tr.add(c); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 10, 8), trunk); s.position.y = 5; tr.add(s); tr.position.copy(LOT).add(v3(tx, 0, tz)); tr.scale.setScalar(0.8 + R(i + 2) * 0.3); g.add(tr); }
  return g;
}

export async function setup() {
  // anime avatars that exist on this checkout (inv-043 exports farm_yuji / farm_luffy)
  let avIdx = {}; try { avIdx = await (await fetch('/web/assets/avatars/index.json')).json(); } catch (e) { avIdx = {}; }
  W.anime = ANIME.filter((a) => avIdx[a]);
  ctx = await initStage('ep845', { look: 'pro', avatars: [YOU, BRO, TOY, ...W.anime] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.08; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green{color:#5dff6a}#cap .orange{color:#ffa63a}#cap .pink{color:#ff6ad5}'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'sad', 'angry', 'terrified', 'scared', 'bored', 'pain', 'cry', 'dizzy', 'AUUUUGH', 'blink']);
  W.STORE = { ...DAY, ...P({ top: '#dfe6ee', horizon: '#eef2f6', haze: '#e8ecef', sunColor: '#fff3e2', hemiSky: '#f4f7ff', hemiGround: '#b9b2a6' }),
    sunDir: v3(-0.35, 0.85, 0.4), sunI: 2.6, sunDisc: 0, hemiI: 1.05, amb: 0.22, envI: 0.55, exposure: 1.05, bloom: 0, vig: 0, saturation: 1.34, contrast: 1.13,
    clarity: 0.42, bounce: 0.45, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.ENV = { ...DAY, ...P({ top: '#3f86e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a8a80' }),
    sunDir: v3(0.5, 0.6, 0.62), sunI: 3.1, sunDisc: 0, hemiI: 0.85, amb: 0.14, envI: 0.4, exposure: 1.05, bloom: 0, vig: 0, saturation: 1.34, contrast: 1.13,
    clarity: 0.42, bounce: 0.4, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
  applyEnv(ctx, W.ENV); applyEnv(ctx, W.STORE);   // build both environment maps up front (the first lot frame rendered white)
  // pink and cyan rims (no shadows)
  W.rims = [new THREE.DirectionalLight('#ff3399', 1.1), new THREE.DirectionalLight('#1ab2ff', 1.2)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  // ---- the store ----
  W.store = buildStore(scene);
  // the hook's basket and groceries
  W.basket = X.handBasket(); W.basketP0 = v3(0.6, 2.2, 0.9); W.basket.position.copy(W.basketP0); scene.add(W.basket);
  W.store.add(W.basket);
  W.handTop = W.basketP0.clone().add(v3(0, 2.3, 0));
  W.items = [];
  for (let i = 0; i < 6; i++) { const o = X.milkJug(['#d8302a', '#1f62c8', '#2f9a4a'][i % 3]); W.store.add(o);
    const a = -0.6 + (i / 5) * 2.4 + (R(i) - 0.5) * 0.3, sp = 5 + R(i + 1) * 4;
    W.items.push({ o, t0: T.snap + 0.02 + R(i + 2) * 0.05, p0: W.basketP0.clone().add(v3((i % 3 - 1) * 0.5, 0.6, (i < 3 ? -0.3 : 0.3))), v: v3(Math.cos(a) * sp, 5 + R(i + 3) * 4, -Math.sin(a) * sp * 0.6 - 1.5),
      w: v3(R(i + 4) * 8 - 4, R(i + 5) * 6, R(i + 6) * 8 - 4), r0: new THREE.Euler(0, R(i) * 6, 0), rEnd: new THREE.Euler(0, R(i + 7) * 6.28, Math.PI / 2), rest: 0.42 }); }
  for (let i = 0; i < 5; i++) { const o = X.cerealBox(i); W.store.add(o);
    const a = 0.3 + (i / 4) * 2.4, sp = 6 + R(i + 11) * 4;
    W.items.push({ o, t0: T.snap + 0.04 + R(i + 12) * 0.06, p0: W.basketP0.clone().add(v3((i % 2 - 0.5) * 0.6, 1.1, 0)), v: v3(-Math.cos(a) * sp, 6 + R(i + 13) * 4, -Math.sin(a) * sp * 0.5 - 1),
      w: v3(R(i + 14) * 10 - 5, R(i + 15) * 8, R(i + 16) * 10 - 5), r0: new THREE.Euler(0, 0, 0), rEnd: new THREE.Euler(-Math.PI / 2, R(i + 17) * 6.28, 0), rest: 0.0 }); }
  // the chair cart (beat 2) and the jam
  W.chair = X.chairCart(); W.chairStart = v3(-4, 0, 28); W.chair.position.copy(W.chairStart); W.store.add(W.chair);
  W.chair.baskets.forEach((b) => { b.userData.y0 = b.position.y; });
  W.jamAt = v3(0, 0, 42);
  W.jam = new THREE.Group(); W.store.add(W.jam);
  for (let i = 0; i < 40; i++) { const ch = X.chairCart(); const row = Math.floor(i / 8), col = i % 8;
    const to = W.jamAt.clone().add(v3((col - 3.5) * 1.55 + (R(i) - 0.5) * 0.6, (row % 2) * 1.4 + (row > 2 ? 2.2 : 0), (row - 2) * 1.6 + (R(i + 1) - 0.5)));
    ch.userData = { t0: T.forty - 0.6 + i * 0.045, dur: 0.35, from: to.clone().add(v3((R(i + 2) - 0.5) * 6, 3, -14 - R(i + 3) * 8)), to, r: new THREE.Euler((R(i + 4) - 0.5) * 1.2, (R(i + 5) - 0.5) * 3, (R(i + 6) - 0.5) * 1.4) };
    ch.scale.setScalar(0.92); W.jam.add(ch); }
  // the nesting bay: a demo cart, then six carts nesting along +x
  W.bay = new THREE.Group(); W.store.add(W.bay);
  W.demo = X.makeCart({}); cartPose(W.demo, v3(BAY.x - 1.2, 0, BAY.z), Math.PI / 2); W.bay.add(W.demo);
  W.nest = []; for (let k = 0; k < 6; k++) { const c = X.makeCart({}); W.nest.push(c); W.bay.add(c); }
  W.nestX = (k) => BAY.x + 4 - k * C.NEST;
  // aisle 9's cart with groceries in it
  W.cart1 = X.makeCart({}); W.store.add(W.cart1);
  W.groc = []; for (let i = 0; i < 4; i++) { const o = i < 2 ? X.milkJug() : X.cerealBox(i); o.scale.setScalar(0.85); o.userData.p0 = v3(-0.45 + (i % 2) * 0.9, X.CART.F1 + 0.05 + (i > 1 ? 0 : 0), 0.7 + Math.floor(i / 2) * 1.1); o.position.copy(o.userData.p0); W.cart1.add(o); W.groc.push(o); }
  // its path: from the cross aisle (x = 16, z = 34, heading -x) round the end cap into aisle 9 (heading -z) and down it
  W.cartPath = (u) => {
    const a = v3(16, 0, 31), b = v3(1.5, 0, 31), c = v3(0.5, 0, 22), d = v3(0.5, 0, 2);
    const curve = new THREE.CatmullRomCurve3([a, b.clone().add(v3(-2, 0, -1)), c, d]); const s = easeInOut(u) * 0.55 + u * 0.45;
    const p = curve.getPointAt(s), tg = curve.getTangentAt(s), yaw = Math.atan2(tg.x, tg.z);
    const tg2 = curve.getTangentAt(Math.min(1, s + 0.04)), steer = wrap(Math.atan2(tg2.x, tg2.z) - yaw) * 4;
    return { p, yaw, s: s * curve.getLength(), steer: clamp(steer, -0.9, 0.9) };
  };
  // the channel's easter eggs: the two song covers as store posters (inside over the entrance, outside on the store front)
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)));
    const [ll, so] = await Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]);
    const poster = (tex, parent, p, ry, sz = 4.2) => { if (!tex) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); const fr = new THREE.Mesh(new THREE.BoxGeometry(sz + 0.4, sz + 0.4, 0.15), std2('#1b1b1f')); fr.position.z = -0.09; m.add(fr); m.position.copy(p); m.rotation.y = ry; parent.add(m); };
    W.eggs = { ll, so, poster }; poster(ll, W.store, v3(-10, 9, 43.6), Math.PI); poster(so, W.store, v3(10, 9, 43.6), Math.PI); }
  // ---- the lot ----
  W.lot = await buildLot(scene);
  const cars = await buildCars();
  W.carList = Object.keys(cars.out);
  W.eggs.poster(W.eggs.ll, W.lot, LOT.clone().add(v3(-41, 6.5, -61.7)), 0, 5); W.eggs.poster(W.eggs.so, W.lot, LOT.clone().add(v3(41, 6.5, -61.7)), 0, 5);
  const picks = [['sedan', '#c8102e'], ['sedan', '#1b2a4a'], ['sedan', '#e8e8e4'], ['sedan', '#2b6f4a']];
  W.cars = [];
  picks.forEach(([n, col], i) => { const car = carOf(cars, n, 16.2, col) || carOf(cars, W.carList[i % W.carList.length], 16.2, col); if (!car) return; car.rotation.y = Math.PI / 2; car.position.copy(LOT).add(v3(-9 + i * 9 - 4.5 + 4.5, 0, 0)); car.position.x = LOT.x - 13.5 + i * 9; car.position.z = LOT.z; W.lot.add(car); W.cars.push(car); });
  // background cars in the far row
  ['hatchback', 'compact', 'minivan', 'offroad', 'pickup', 'coupe'].forEach((n, i) => { const car = carOf(cars, n, n === 'pickup' ? 18 : 15.5, ['#f2c12e', '#7a7f86', '#3a6fd8', '#55595f', '#a23a2a', '#e8e8e4'][i]); if (!car) return; car.rotation.y = Math.PI / 2; car.position.copy(LOT).add(v3(-31.5 + i * 9, 0, 28)); W.lot.add(car); });
  W.cartStart = LOT.clone().add(v3(-44, 0, 0));
  W.cart2 = X.makeCart({ nos: true }); W.lot.add(W.cart2);
  W.stackPos = (k) => v3(CORR.x + 8 - 0.6 - C.L - k * C.NEST, 0, CORR.z);
  W.stack = []; for (let k = 0; k < 7; k++) { const c = X.makeCart({}); W.stack.push(c); W.lot.add(c); }
  W.flyX = W.stackPos(W.stack.length).x; W.landX = W.flyX - 2.6;
  W.landStartX = BUMP.x - 1.15 - (C.L - 0.12) - 0.22 + 4.5;
  W.rail = CORR.clone().add(v3(8 + 1.2, 4.4, 0));          // the curved end's apex (local -z end → world +x)
  // the NOS: bottles grow on as they're welded; the flames light at the ignition
  W.nos = (t) => { const k = smooth(T.nitrous - 0.15, T.nitrous + 0.25, t); W.cart2.nos.visible = W.ft >= T.nitrous - 0.15; W.cart2.nos.scale.setScalar(Math.max(0.01, k));
    const fk = W.ft >= T.ignite && W.ft < T.land ? smooth(T.ignite, T.ignite + 0.15, t) * (1 - smooth(T.land - 0.3, T.land, t)) : 0; W.cart2.flame(fk, t); };
  W.weldAt = (t) => W.cart2.localToWorld(v3(0.36 * (Math.sin(t * 3) > 0 ? 1 : -1), 0.42, 1.2 + 0.5 * Math.sin(t * 1.7)));
  W.trailAt = (tt) => { const c = W.cart2; return c.localToWorld(v3(0, 0.4, -1.6)); };
  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.arms.forEach((a) => { a.userData.p0 = a.position.clone(); }); return c; };
  W.you = mk(YOU, '#e2bea0'); W.bro = mk(BRO, '#7c563e');
  W.armCl = W.bro.arms.map((a) => { const x = a.clone(true); x.visible = false; scene.add(x); return x; });
  const mkPlain = (av) => { const c = makeCharacter({ avatar: av, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.arms.forEach((a) => { a.userData.p0 = a.position.clone(); }); return c; };
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.bro]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // You's store apron (green, over the hoodie) and props
  { const c = W.you; rs(c); c.root.updateMatrixWorld(true); const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) tb.expandByObject(o); });
    const sz = tb.getSize(v3()), cen = c.torso.worldToLocal(tb.getCenter(v3()));
    const ap = canvasApron(); const apron = new THREE.Mesh(new THREE.PlaneGeometry(sz.x * 0.82, sz.y * 1.25), new THREE.MeshStandardMaterial({ map: ap, roughness: 0.8, side: THREE.DoubleSide }));
    apron.position.copy(cen).add(v3(0, -sz.y * 0.2, tb.max.z - tb.getCenter(v3()).z + 0.03)); c.torso.add(apron); W.apron = apron; }
  W.drill = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.3), std2('#f2a62a')); b.position.y = -0.3; W.drill.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), std2('#888', { metalness: 0.8 })); n.rotation.x = Math.PI / 2; n.position.set(0, 0.05, 0.45); W.drill.add(n); } scene.add(W.drill);
  W.torch = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), std2('#3a3f46')); b.rotation.x = Math.PI / 2; W.torch.add(b); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe8ff').multiplyScalar(3) })); tip.position.z = 0.5; W.torch.add(tip); } scene.add(W.torch);
  W.mask = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.12), std2('#2a2e35', { roughness: 0.4 })); { const c = W.you; c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); const cen = c.head.worldToLocal(hb.getCenter(v3())); W.mask.position.copy(cen).add(v3(0, 0, hb.getSize(v3()).z / 2 + 0.06)); W.mask.scale.set(hb.getSize(v3()).x, hb.getSize(v3()).y * 0.9, 1); c.head.add(W.mask); }
  W.phone = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.05), std2('#111', { roughness: 0.3 })); scene.add(W.phone);
  W.coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.2 })); W.coin.rotation.x = Math.PI / 2; scene.add(W.coin);
  // ---- extras ----
  W.extras = [];
  const av = (name, o) => { if (!avIdx[name]) return; const c = mkPlain(name); c.sx = [1, -1]; W.extras.push({ kind: 'av', c, root: c.root, ...o }); };
  av(TOY, { from: T.forty - 0.2, to: T.poss, p: v3(15, 0, 38.6), yaw: Math.PI, face: 'neutral', pose: (c, t) => { const k = W.kiosks[1]; k.updateMatrixWorld(true); const s = k.localToWorld(k.scanAt.clone()); const sw = Math.sin(t * 3) * 0.4; reach(c, 0, s.clone().add(v3(0.4 + sw, 0.7, 0)), v3(0.5, -1, 0)); reach(c, 1, s.clone().add(v3(-0.4 + sw, 0.7, 0)), v3(-0.5, -1, 0)); W.vinyl.position.copy(s).add(v3(sw, 0.75, 0)); W.vinyl.rotation.set(-Math.PI / 2 + 0.2, 0, 0); } });
  W.vinyl = X.vinyl(); W.store.add(W.vinyl);
  av('farm_gojo', { from: 0, to: T.chair, p: v3(-4.6, 0, -18), yaw: -Math.PI * 0.5, face: 'neutral', pose: (c) => { reach(c, 0, v3(-6.4, 4.9, -17.6)); } });
  av('farm_sukuna', { from: T.forty - 0.2, to: T.side, p: v3(-6, 0, 46.5), yaw: Math.PI, face: 'angry' });
  av('farm_yuji', { from: T.forty - 0.2, to: T.side, p: v3(4.5, 0, 47.5), yaw: Math.PI, face: 'neutral' });
  av('farm_luffy', { from: T.lot - 0.1, to: T.end + 1, p: LOT.clone().add(v3(-20, 0, 26)), yaw: 0.6, face: 'neutral' });
  if (Q.get('noacnh') !== '1') {
    try {
      await loadVillagers(VILL);
      const vil = (id, o) => { const v = makeVillager(id, { unit: 4.4 }); scene.add(v.root); W.extras.push({ kind: 'v', v, root: v.root, ph: R(W.extras.length), ...o }); };
      vil('bob', { from: 0, to: T.chair, p: v3(2.4, 0, -14), yaw: Math.PI * 0.55, clip: 'idle' });
      vil('rosie', { from: 0, to: T.chair, p: v3(-2.8, 0, 9), yaw: Math.PI, clip: 'shock' });
      vil('timmy_tommy_nook', { from: T.chair - 0.1, to: T.forty, p: v3(-9, 0, 31), yaw: Math.PI * 0.4, clip: 'clap' });
      vil('punchy', { from: T.forty - 0.2, to: T.side, p: v3(-2.5, 0, 48), yaw: Math.PI, clip: 'shock' });
      vil('apollo', { from: T.forty - 0.2, to: T.side, p: v3(1.5, 0, 49), yaw: Math.PI, clip: 'react_big' });
      vil('ankha', { from: T.forty - 0.2, to: T.side, p: v3(-6.5, 0, 36.5), yaw: 0.2, clip: 'shrug' });
      vil('raymond', { from: T.casters - 0.1, to: T.lot, p: v3(-3.5, 0, 12), yaw: Math.PI * 0.5, clip: 'shock' });
      vil('isabelle', { from: T.lot - 0.1, to: T.weld, p: LOT.clone().add(v3(-21, 0, -15)), yaw: Math.PI * 0.7, clip: 'shock' });
      vil('marshal', { from: T.land - 0.4, to: T.end + 1, p: CORR.clone().add(v3(-3, 0, -6.5)), yaw: 0.1, clip: 'cheer' });
      vil('lolly', { from: T.land - 0.4, to: T.end + 1, p: CORR.clone().add(v3(3, 0, -7.2)), yaw: -0.1, clip: 'clap' });
    } catch (e) { console.warn('acnh skipped: ' + e.message); }
  }
  // Bro's drape over the end rail: hips on the rail, legs inside, torso and head hanging outside (+x), swinging a little
  W.drapeAt = (c, t, k, p) => {
    const sw = Math.sin((t - T.drape) * 5) * 0.08 * Math.exp(-Math.max(0, t - T.drape) * 0.8) * (k >= 1 ? 1 : 0);
    const flip = lerp(-1.0, Math.PI - 0.35, easeOut(k)) + sw;
    c.root.rotation.set(flip, Math.PI / 2, 0, 'YXZ');
    c.legs.forEach((l) => { l.rotation.x = -2.5 * smooth(0.5, 1, k); }); c.knee?.forEach((n) => { n.rotation.x = 0.3 * smooth(0.5, 1, k); });
    for (const s of [0, 1]) { c.arms[s].rotation.set(-0.2 - 0.2 * Math.sin(t * 2 + s), 0, c.sx[s] * 0.2); }
    c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const hip = c.hips.getWorldPosition(v3());
    const want = k >= 1 ? W.rail.clone().add(v3(0, 0.62, 0)) : p;
    c.root.position.copy(want.sub(hip)); c.root.updateMatrixWorld(true);
  };
  // effects
  W.spl = splinters(scene, 900, new THREE.BoxGeometry(0.12, 0.12, 1)); W.smoke = smoke(scene, 260);
  { const tex = K.createVfxTextureAtlas(false); W.ring = new THREE.Mesh(K.createPolarRingGeometry(0.85, 1.0, 96, 4, 0.05), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#0a2a60', colorMid: '#1ab2ff', colorInner: '#9fe8ff', colorHot: '#ffffff', additive: true })); W.ring.frustumCulled = false; scene.add(W.ring); }
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  W.ft = 0; W.realFt = 0; W.camPos = v3();
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) {   // the fast moments: a short shutter (no see-through doubles)
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.snap - 0.1 && t < T.snap + 1.4) || (t > T.wobble && t < T.lot) || (t > T.ignite - 0.1 && t < T.drape + 0.3) || (t > T.forty - 0.7 && t < T.forty + 1.6) || (t > T.nest - 0.2 && t < T.nest + 1.5) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  W.cm.keep(W.cart2);
  { const sv = W.store.visible, lv = W.lot.visible; W.store.visible = W.lot.visible = true; renderer.compile(scene, camera); W.store.visible = sv; W.lot.visible = lv; }   // compile both sets up front (the first lot frame came out white)
  window.__ep845 = { W, THREE, ctx, T };
  console.warn('ep845 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' ') + ' cars ' + W.carList.join(',') + ' anime ' + W.anime.join(','));
  return expose(ctx, (t) => renderAt(t), 30.4, T);
}

function canvasApron() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = '#2f8a4a'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#ffffff'; g.font = '900 34px Arial'; g.textAlign = 'center'; g.fillText('FRESHMART', 128, 70);
  g.fillStyle = '#ffd23f'; g.fillRect(70, 100, 116, 60); g.fillStyle = '#1b1b1f'; g.font = '800 26px Arial'; g.fillText('STAFF', 128, 140);
  g.strokeStyle = '#1f5f33'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 312);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
