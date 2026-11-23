// RULE-001 "Never Answer the Second Knock" (script: video-farm stories/scripts/RULE-001_never_answer_the_second_knock.md). Rules horror, ~60 s.
// Eli, a night guard, alone in a watch hut at the end of a pier. The last guard taped four rules by the door. At two something
// knocks on the door: nobody, planks and water. Then his reflection in the black sea window falls a beat behind him, then two,
// then lifts a hand he didn't lift, and waves; and the second knock is its knuckles on the inside of the glass.
// The reflection is a real mirror pass (engine/nightglass.js): the room is posed once as the reflection sees it and once as it
// is, so the same rig is its own double. The sea, the moon path and the sky are Ponlai plates at infinity (tools/ponlai.py).
// No music, no sting, no camera shake; the last frame is the third rap.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, noise1, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, NIGHT } from '../engine/stage.js';
import { dust } from '../engine/atmos.js';
import { jointify } from '../engine/infinitetower.js';
import { loadArt } from '../engine/elevator.js';
import { loadPF } from '../engine/shadowtown.js';
import { watchHut, torch as makeTorch, HUT, HUT_PF } from '../engine/watchhut.js';
import { seaSky, nightGlass, loadPlate } from '../engine/nightglass.js';
import { installPonlai } from '../engine/ponlook.js';
import { jitter } from '../engine/look.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const SKYQ = parseFloat(Q.get('skyg') || '1');
const LAMP = parseFloat(Q.get('lamp') || '48'), BOUNCE = parseFloat(Q.get('bounce') || '34');
const EXPO = { log: 0.5, hand: 0.7, chain: 0.8 }, LAMPCUT = { log: 0.3, hand: 0.55 };   // ...and the lamp held back, so the ink survives   // inserts on lit paper and brass
const AV = Q.get('av') || 'farm_ep31_guard', QS = 0.93, SKIN = Q.get('skin') ? '#' + Q.get('skin') : '#e8b98c';
// The pier's Polyfork parts (CC BY 4.0) are HUT_PF in engine/watchhut.js; their credit lines are in web/assets/polyfork/LICENCE.md.
const ROOM = { ...NIGHT, ...P({ top: '#070b1c', horizon: '#0b1228', haze: '#0a1022', sunColor: '#a9c2ff', hemiSky: '#3b4f8c', hemiGround: '#20222e' }),
  sunDir: v3(-0.2, 0.4, -0.9), sunI: 1.15, sunDisc: 0, hemiI: 0.5, amb: 0.22, envI: 0.16, exposure: 1.0, bloom: 0.0, vig: 0, saturation: 1.1, contrast: 1.0,
  clarity: 0.3, bounce: 0, fogNear: 600, fogFar: 3000, stars: 0, moon: 0, win: 0, lamp: 0 };
const OUT = { ...ROOM, sunI: 1.5, hemiI: 0.85, amb: 0.4, envI: 0.3 };
// the Ponlai stills behind the window and the door: [file, yaw from north, pitch, vertical fov]
const PLATES = [['rule_n0', 0, 5, 54], ['rule_n1', -66, 5, 54], ['rule_n2', 66, 5, 54], ['rule_s0', 180, 5, 54], ['rule_d0', 0, -36, 60]];   // d0: the water under the window, looking down
const SKYG = { ext: 1.0, pier: 0.9, water: 0.9, sea: 1.0 }, SKY_IN = 0.36;   // how bright the plates are: dimmer behind the lit window

// ---- helpers (LIM-002, LIM-001) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3(), _m4 = new THREE.Matrix4();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { if (Q.get('dbgface')) name = Q.get('dbgface').split(',')[Math.floor(t) % Q.get('dbgface').split(',').length]; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1, lim = 1.15) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function walk(c, dist, k = 1, amp = 0.5) {
  const hy = (c.hipY ?? 2) * QS, stride = 2 * hy * Math.sin(amp) * 0.95, ph = Math.PI * dist / stride, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * 0.9; c.knee[1].rotation.x = Math.max(0, -cs) * a * 0.9; }
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * 0.06 * k;
}
const ends = (d, D, r = 0.7) => clamp(Math.min(d, D - d) / r);
// keys: [[time, Vector3], ...] in order; eased between, held outside
function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1].clone();
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lp3(ks[i - 1][1], ks[i][1], smooth(ks[i - 1][0], ks[i][0], t));
  return ks[ks.length - 1][1].clone();
}
// two-bone arm: the end of the forearm goes to T; `pole` is where the elbow leans (world)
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
const handAt = (c, side) => { c.root.updateMatrixWorld(true); return v3(0, -c.J.fa, 0).applyMatrix4(c.elbow[side].matrixWorld); };

// ---- the timeline ----
const RAP = 0.66;              // seconds between raps (the door's and the glass's are the same knock)
const LAG = { turn: 0.78, rub: 1.3, lift: 1.25 };   // how late the reflection is, per thing he does
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const turn = -0.4;                                  // frame 0: the leaf is already half over, in his hand
  const nudge = s(2) + 0.55;                          // he reaches for the lamp and turns it up
  const glance = s(3) - 0.1;                          // a look back at the note
  const pick = s(4) + 0.5, penDown = s(4) + 1.75;     // the pen comes down on the fresh page
  const ext0 = s(5) - 0.12, ext1 = e(5) + 0.3;
  const click = e(6) + 0.35;                          // 1:59 -> 2:00
  const k1 = click + 0.5, k3 = k1 + 2 * RAP;          // three raps on the door
  const stand = s(7) - 0.5, toDoor = e(7) + 0.05, atDoor = toDoor + 0.1;   // the cut takes him across the room
  const open = e(7) + 0.5, sweep = s(8) + 2.45;      // the door swings out; the beam leaves the planks for the water
  const lean = s(9) - 0.4;                            // his back shuts it
  const sit = s(10) - 0.12, logIt = s(10) + 0.25, penOff = s(10) + 1.55, lookUp = s(10) + 2.1;
  const rub = s(11) + 0.3, rubEnd = rub + 1.25;       // he rubs his eye; in the glass it happens after he has stopped
  const lift = s(12) - 0.3, liftDown = s(12) + 1.05;  // he lifts his hand, and lays it flat again
  const wave = e(12) + 0.62;                          // the hand in the glass never came down: it waves
  const chain = s(14) - 0.4, chainStop = s(14) + 0.8, chainBack = s(15) + 0.2;
  const square = s(16) - 0.1;                         // it stops waving and looks straight at him
  const reachGlass = e(17) + 0.02, g1 = e(17) + 0.62, g3 = g1 + 2 * RAP;   // the second knock
  return { turn, nudge, glance, pick, penDown, ext0, ext1, click, k1, k3, rap: RAP, stand, toDoor, atDoor, open, sweep, lean, sit, logIt, penOff, lookUp, rub, rubEnd, lift, liftDown,
    wave, chain, chainStop, chainBack, square, reachGlass, g1, g3, end: ctx.dur };
}
// a rap: 1 at the hit, gone in a fifth of a second
const rapK = (t, t0, n = 3) => { let k = 0; for (let i = 0; i < n; i++) { const u = t - (t0 + i * RAP); if (u >= 0 && u < 0.22) k = Math.max(k, 1 - u / 0.22); } return k; };

// ---- Eli ----
// where things are (set once the rig and the hut are measured)
const G = {};
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const bx = new THREE.Box3(); c.arms[0].traverse((o) => { if (o.isMesh) bx.expandByObject(o); });
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  G.armT = (bx.max.x - bx.min.x) / 2; G.legT = (lb.max.z - lb.min.z) / 2;
  G.hip = c.hipY * QS; G.thigh = c.J.thigh * QS; G.shin = c.J.shin * QS; G.ua = c.J.ua * QS; G.fa = c.J.fa * QS;
  G.sitH = G.hip + 0.06;                                  // a tall stool: the hips stay near standing height
  G.seatY = G.sitH - G.legT - 0.01; G.footY = G.sitH - G.shin - 0.07 * G.thigh;
  G.deskY = G.sitH + G.legT + 0.3;
}
function layout() {
  const { z0 } = HUT, dy = W.hut.deskY, hT = G.armT + 0.012, bk = W.hut.book, bp = bk.position;
  G.seat = v3(0, 0, W.hut.stool.position.z + 0.08);
  sitBase(W.eli, 0); G.eyes = H(W.eli);                                     // where his face is when he sits
  G.mirror = v3(0, G.eyes.y, 2 * HUT.zg - G.seat.z);                        // and where it is in the glass
  G.L = v3(bp.x - bk.PW / 2 - 0.8, dy + hT, bp.z + 0.32);                   // left hand flat on the desk
  G.page = v3(bp.x + 0.48, dy + bk.top * 0.8 + hT + 0.012, bp.z + 0.46);    // right hand flat on tonight's page
  G.spine = v3(bp.x - 0.42, dy + bk.top, bp.z);                             // the spine, where his fingers take the leaf
  G.penRest = v3(bp.x + bk.PW / 2 + 0.5, dy + 0.035, bp.z + 0.32);          // the pen lying on the desk
  G.penOff = v3(0.36, hT - 0.07, 0.4);                                      // from the pen's point to the hand that holds it
  G.pt = v3(bp.x - 0.3, dy + bk.top * 0.8 + 0.012, bp.z + 0.13);            // the first rule of tonight's page
  G.write = G.pt.clone().add(G.penOff);
  G.lampTouch = W.hut.lamp.position.clone().add(v3(-0.62, 1.0, 0.5));
  G.pageL = v3(bp.x - 0.5, dy + bk.top * 0.8 + hT + 0.012, bp.z + 0.46);    // left hand flat on tonight's page
  G.eye = G.eyes.clone().add(v3(-0.3, 0.0, -0.62));                         // his left eye, from in front
  G.up = v3(-1.05, G.eyes.y + 0.5, G.seat.z - 0.8);                         // a hand held up beside his face
  G.knock = v3(-1.0, G.eyes.y - 0.05, HUT.zg + 0.012 + G.armT);             // knuckles on the glass
  G.stand = v3(0.2, 0, 0.5); G.door = v3(2.25, 0, 5.2); G.leanAt = v3(2.4, 0, HUT.z1 + 0.3 - 0.2 - 0.47 * QS - 0.05);
}
// sitting on the stool, facing the window: feet on the ring, a little breath
function sitBase(c, t, lean = 0.05) {
  place(c, G.seat, Math.PI); c.hips.position.y = G.sitH / QS;
  c.legs.forEach((l) => { l.rotation.x = -1.5; }); c.knee.forEach((k) => { k.rotation.x = 1.5; });
  c.torso.rotation.x = lean + Math.sin(t * 1.9) * 0.01;
}
const POLE_R = v3(0.3, -1, 0.55), POLE_L = v3(-0.3, -1, 0.55);

// The desk scenes. `D` is how late this body is at each thing (0 for him, LAG for his reflection); `own` lets the reflection
// stop copying. Everything is a function of t.
function poseDesk(c, t, D, own) {
  const E = EV, s = (i) => L(i).start, e = (i) => L(i).end, first = t < E.stand;
  let lean = 0.05, look = G.mirror.clone(), lookK = 0.85, fc = 'neutral', noBlink = false, say, R, tremble = 0, lim = 1.15;
  let Lh = G.L.clone();
  if (first) {
    // --- before the knock ---  (his left hand turns the leaf; his right is by the pen)
    const tt = t - D.turn, kt = clamp((tt - E.turn) / 0.82), th = Math.PI * easeInOut(kt);
    const PD = W.hut.book.PD, hov = G.penRest.clone().add(v3(0, G.armT + 0.05, 0.1));
    const arc = (a) => G.spine.clone().add(v3(0, Math.sin(a) * PD * 0.9 + G.armT * 0.72 + 0.04, Math.cos(a) * PD * 0.9));
    R = hov.clone();
    if (tt < E.turn + 0.7) Lh = arc(Math.min(th, 2.3));                      // his fingers take the leaf over
    else Lh = key(tt, [[E.turn + 0.7, arc(2.3)], [E.turn + 1.2, G.L]]);
    c.ud.turn = kt;
    look = tt < E.turn + 1.3 ? G.spine.clone().add(v3(0.3, 0, -0.2)) : G.mirror.clone(); lookK = 0.9;
    if (t > E.nudge - 0.1) {                                                // he reaches over and turns the lamp up
      R = key(t, [[E.nudge, hov], [E.nudge + 0.55, G.lampTouch], [E.nudge + 1.2, G.lampTouch], [E.nudge + 1.75, hov]]);
      if (t < E.nudge + 1.5) { look = G.lampTouch; lookK = 0.8; } lean = 0.05 + 0.12 * smooth(E.nudge, E.nudge + 0.5, t) * (1 - smooth(E.nudge + 1.2, E.nudge + 1.7, t));
    }
    if (t > E.glance) {                                                     // a look over his shoulder at the note, then at the black water
      const g = smooth(E.glance, E.glance + 0.4, t) * (1 - smooth(E.glance + 1.05, E.glance + 1.5, t));
      c.ud.twist = 0.3 * g; lim = 0.85; look = lp3(G.mirror, v3(-4.5, 4.6, 6.5), g); lookK = 1; fc = g > 0.3 ? 'skeptic' : 'neutral';
    }
    if (t > E.pick - 0.1) {                                                 // the pen: picked up, set on the fresh page, writing
      R = key(t, [[E.pick, hov], [E.pick + 0.3, hov.clone().add(v3(0, -0.04, -0.05))], [E.penDown, G.write]]);
      look = G.write; lookK = 0.9; fc = 'focused';
      if (t > E.penDown) { const w = t - E.penDown; R = G.write.clone().add(v3(0.02 * Math.sin(w * 17) + Math.min(0.22, w * 0.03), 0.012 * Math.abs(Math.sin(w * 8.5)), 0.012 * Math.cos(w * 13))); }
    }
    if (t > E.k1 - 0.02) {                                                  // the knock: the pen comes off the page, his head comes round
      const g = smooth(E.k1, E.k1 + 0.16, t), tw = smooth(E.k1 + 0.25, E.k1 + 0.8, t);
      R = lp3(G.write, G.write.clone().add(v3(0.05, 0.3, 0.12)), g); c.ud.twist = 0.5 * tw;
      look = lp3(G.write, v3(3.5, 4.6, 7), tw); lookK = 1; fc = g > 0.5 ? 'surprised' : 'focused'; noBlink = true;
    }
  } else {
    // --- after the knock ---  (the pen is his right hand's; what he tries on the glass, he tries with his left)
    R = G.page.clone(); fc = 'nervous'; look = G.mirror.clone(); lookK = 0.9;
    if (t < E.lookUp + 0.3) {                                               // he sits, logs it, puts the pen down, looks up
      const w = t - E.logIt;
      R = key(t, [[E.sit, G.write.clone().add(v3(0, 0.25, 0.1))], [E.logIt, G.write], [E.penOff, G.write.clone().add(v3(0.2, 0, 0))], [E.penOff + 0.4, G.penRest.clone().add(v3(0, G.armT + 0.05, 0.1))], [E.lookUp + 0.25, G.page]]);
      if (w > 0 && t < E.penOff) R.add(v3(0.02 * Math.sin(w * 17), 0.012 * Math.abs(Math.sin(w * 8.5)), 0.012 * Math.cos(w * 13)));
      const up = smooth(E.lookUp - 0.25, E.lookUp + 0.2, t); look = lp3(G.write, G.mirror, up); fc = up > 0.5 ? 'nervous' : 'focused';
      lean = 0.05 + 0.1 * smooth(E.sit, E.sit + 0.25, t) * (1 - smooth(E.sit + 0.3, E.sit + 0.8, t));
    }
    // he rubs his eye
    { const tr = t - D.rub, a = smooth(E.rub, E.rub + 0.3, tr) * (1 - smooth(E.rubEnd - 0.32, E.rubEnd, tr));
      if (a > 0) { Lh = lp3(Lh, G.eye.clone().add(v3(0.035 * Math.sin(tr * 15), 0.03 * Math.cos(tr * 15), 0)), a); c.ud.closed = a > 0.6; c.neck.userData.dip = 0.12 * a; } }
    // he lifts his hand, to see; and lays it flat on the log
    { const tl = t - D.lift, a = smooth(E.lift, E.lift + 0.45, tl), b = own ? 0 : smooth(E.liftDown, E.liftDown + 0.45, tl);
      if (a > 0) Lh = lp3(lp3(G.L, G.up, a), G.pageL, b);
      if (!own && t > E.lift - 0.2) fc = 'skeptic'; }
    if (!own) {
      if (t > E.liftDown + 0.4) { fc = 'scared'; noBlink = t > E.wave; }
      say = talk(13, t);
      // his other hand creeps toward the lamp chain and stops short
      if (t > E.chain - 0.05 && t < E.chainBack + 0.6) {
        const tip = W.chainTip.clone().add(v3(-0.3, -0.02, 0.22));
        R = key(t, [[E.chain, G.page], [E.chainStop, tip], [E.chainBack, tip], [E.chainBack + 0.55, G.page]]);
        look = t < E.chainBack ? lp3(G.mirror, W.chainTip, 0.5) : G.mirror.clone(); lean = 0.05 + 0.1 * smooth(E.chain, E.chainStop, t) * (1 - smooth(E.chainBack, E.chainBack + 0.5, t));
        c.ud.twist = -0.22 * smooth(E.chain, E.chainStop, t) * (1 - smooth(E.chainBack, E.chainBack + 0.5, t));
        tremble = smooth(E.chain + 0.4, E.chainStop, t) * 0.5;
      }
      if (t > E.square) { tremble = 1; lean = 0.02; }                        // frozen: only the hands shake
      if (t > E.wave) fc = 'scared';
    } else {
      // --- the reflection, on its own ---
      fc = 'neutral'; noBlink = true; lookK = 1; look = G.mirror.clone();
      if (t > E.wave - 0.1) {                                               // the hand that never came down waves, slowly
        const w = t - E.wave, a = smooth(E.wave - 0.1, E.wave + 0.3, t) * (1 - smooth(E.square, E.square + 0.5, t));
        Lh = lp3(Lh, G.up.clone().add(v3(0.36 * Math.sin(w * 4.6), 0.07 * Math.cos(w * 9.2) + 0.1, 0)), a);
        c.ud.tilt = -0.1 * a;
      }
      if (t > E.square) {                                                   // it lowers the hand and sits square to him
        const q = smooth(E.square, E.square + 0.55, t); Lh = lp3(Lh, G.pageL, q); lean = lerp(0.05, 0.0, q);
      }
      if (t > E.reachGlass) {                                               // and leans in, and knocks
        const q = smooth(E.reachGlass, E.g1 - 0.14, t); lean = 0.27 * q;
        const back = G.knock.clone().add(v3(0.14, 0.26, 0.6)); let Kp = lp3(G.pageL, back, q);   // drawn back and up, so the rap is a swing the camera sees
        for (let i = 0; i < 3; i++) { const u = t - (E.g1 + i * RAP); if (u > -0.13 && u < 0.3) Kp = lp3(back, G.knock, u < 0 ? smooth(-0.13, 0, u) : 1 - smooth(0.03, 0.3, u)); }
        Lh = Kp;
      }
    }
  }
  sitBase(c, t, lean);
  c.torso.rotation.y = c.ud.twist || 0; c.ud.twist = 0;
  const sh = tremble ? v3(Math.sin(t * 47) * 0.008, 0, Math.sin(t * 53 + 1) * 0.008).multiplyScalar(tremble) : null;
  if (sh) { R.add(sh); Lh.add(v3(sh.z, 0, -sh.x)); }
  reach(c, 0, R, POLE_R); reach(c, 1, Lh, POLE_L);
  lookAtP(c, look, lookK, lim); c.neck.rotation.x += c.neck.userData.dip || 0; c.neck.userData.dip = 0; c.neck.rotation.z = c.ud.tilt || 0; c.ud.tilt = 0;
  face(c, fc, t, 0.3, { viseme: say, noBlink, closed: c.ud.closed }); c.ud.closed = false;
  return { turn: first ? easeInOut(c.ud.turn ?? 1) : 1, penIn: first ? t > E.pick + 0.3 : t < E.penOff + 0.38 };
}

// On his feet: the torch, the door, his back against it. The same for him and for the glass.
function poseUp(c, t) {
  const E = EV, door = W.hut.door;
  let open = 0, torchK = 1, beam;
  if (t < E.toDoor) {                                                       // up off the stool, torch on the door
    const st = smooth(E.stand, E.stand + 0.5, t);
    place(c, lp3(G.stand.clone().add(v3(0, 0, -0.5)), G.stand, st), 0); walk(c, 0.5 * st, ends(0.5 * st, 0.5, 0.25), 0.3);
    beam = v3(2.6, 4.0, HUT.z1); c.torso.rotation.x = -0.04; c.arms[1].rotation.set(-0.25, 0, 0.16); c.elbow[1].rotation.x = -0.5;
    aimArm(c, 0, beam); lookAtP(c, beam, 1); face(c, 'scared', t, 0.2, { viseme: talk(7, t), noBlink: true });
  } else if (t < E.atDoor) {                                                // across the room
    const D = G.stand.distanceTo(G.door), k = smooth(E.toDoor, E.atDoor, t), p = lp3(G.stand, G.door, k);
    place(c, p, yawTo(G.stand, G.door) * (1 - smooth(0.6, 1, k))); walk(c, D * k, ends(D * k, D, 0.6), 0.42);
    beam = v3(2.6, 3.8, HUT.z1 + 0.3); aimArm(c, 0, beam); lookAtP(c, beam, 1); face(c, 'nervous', t, 0.2, { noBlink: true });
  } else if (t < E.lean) {                                                  // the latch, the door, the empty pier, the water
    open = 1.82 * easeInOut(clamp((t - E.open) / 0.95));
    door.open(open); door.latch(smooth(E.open - 0.22, E.open - 0.05, t) * (1 - smooth(E.open + 0.3, E.open + 0.6, t)));
    place(c, G.door, 0); c.torso.rotation.x = 0.05 * smooth(E.open, E.open + 0.6, t);
    const pk = smooth(E.open - 0.4, E.open - 0.12, t) * (1 - smooth(E.open + 0.45, E.open + 0.95, t));
    c.arms[1].rotation.set(-0.15, 0, 0.1); c.elbow[1].rotation.x = -0.25;
    if (pk > 0) reach(c, 1, door.handle().add(v3(-0.12, 0, -0.22)), v3(0.8, -0.8, -0.3), pk);
    const sw = smooth(E.sweep, E.sweep + 0.9, t), run = smooth(E.open + 0.2, E.open + 1.9, t);
    beam = lp3(lp3(v3(2.5, 0.5, 14), v3(2.3, -0.2, 70), run), v3(-14 + 3 * Math.sin(t * 1.3), HUT.sea, 46), sw);
    aimArm(c, 0, beam); lookAtP(c, beam, 1); face(c, sw > 0.6 ? 'suspicious' : 'nervous', t, 0.2, {});
  } else {                                                                  // he turns, and his back shuts it; a breath, half a laugh
    const k = smooth(E.lean, E.lean + 0.5, t);
    open = 0.4 * (1 - smooth(E.lean + 0.05, E.lean + 0.42, t)); door.open(open); door.latch(0);
    place(c, lp3(G.door.clone().add(v3(0.1, 0, 0.5)), G.leanAt, k), Math.PI); walk(c, -0.6 * k, ends(0.6 * k, 0.6, 0.25), 0.3);
    const rel = smooth(E.lean + 0.5, E.lean + 1.2, t);
    c.torso.rotation.x = -0.07 * rel; c.neck.rotation.x = -0.2 * rel * (1 - smooth(L(9).start + 0.3, L(9).start + 0.9, t));
    c.arms[0].rotation.set(0.05, 0, -0.1); c.elbow[0].rotation.x = -0.12; c.arms[1].rotation.set(0.05, 0, 0.12); c.elbow[1].rotation.x = -0.1;
    torchK = 1 - smooth(E.lean + 0.2, E.lean + 0.5, t);
    face(c, t > L(9).start - 0.15 ? 'happy' : 'nervous', t, 0.2, { viseme: talk(9, t) });
  }
  return { open, torchK };
}

// One pass of the room: who = 'real' or 'refl'. Returns nothing; everything it sets is a function of t.
function stage(t, who) {
  const E = EV, c = W.eli, hut = W.hut, refl = who === 'refl';
  const up = t >= E.stand && t < E.sit;
  // the door: shut and still, but for the knock
  hut.door.open(0); hut.door.latch(0);
  const dk = rapK(t, E.k1); hut.door.jolt(dk); hut.door.latch(dk * 0.9);
  let st, us = null;
  if (up) us = poseUp(c, t);
  else { const own = refl && t > E.lift + LAG.lift - 0.05; st = poseDesk(c, t, refl ? LAG : { turn: 0, rub: 0, lift: 0 }, own); }
  // props that follow the pose
  hut.book.turn(up ? 1 : st.turn); hut.book.entry(t > E.logIt + 0.7 ? 1 : 0);
  const penIn = !up && st.penIn;
  W.penHand.visible = penIn; W.penDesk.visible = !penIn;
  if (penIn) { const hand = handAt(c, 0), tip = hand.clone().sub(G.penOff), d = hand.clone().sub(tip).normalize(); W.penHand.position.copy(tip).addScaledVector(d, 0.41); W.penHand.quaternion.setFromUnitVectors(v3(0, 1, 0), d); }
  W.torch.visible = up; W.torchDesk.visible = !up;
  W.torch.setOn(up ? us.torchK : 0, 1300);
  W.pool.visible = false;
  if (up && us.torchK > 0.02) { c.root.updateMatrixWorld(true); const tip = W.torch.tip(), d = W.torch.spot.target.getWorldPosition(v3()).sub(tip).normalize();
    if (d.y < -0.03) { const k = (HUT.sea + 0.05 - tip.y) / d.y, hit = tip.clone().addScaledVector(d, k), r = k * 0.2;
      if (hit.z > HUT.z1 + 4) { W.pool.visible = true; W.pool.position.copy(hit); W.pool.rotation.z = Math.atan2(d.x, d.z); W.pool.scale.set(r, Math.min(r / Math.max(0.12, -d.y), r * 5), 1); W.pool.material.opacity = us.torchK * clamp(1.6 - k / 90) * 0.5; } } }
  c.root.updateMatrixWorld(true);
}

// ---- shots ----
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const cap = (w, after) => { const c = ctx.TL.captions.find((x) => x.start >= after - 0.01 && x.text.toUpperCase().includes(w)); return c ? c.start : after; };
  const zg = HUT.zg, ey = G.eyes.y, N = W.hut.noteAt, nh = W.hut.noteH;
  // over his shoulder: his back low in the frame, the middle light of the window above him, and who is in it
  const OTS = (x, y, z, fov, lx = 0.1, ly = ey - 1.05) => (u) => ({ pos: lp3(v3(x, y, z), v3(x * 0.94, y - 0.1, z - 0.5), u), look: v3(lx, ly, zg), fov });
  // from the sea side, through the glass: his face, and the room behind him
  const SEA = (x, z, fov, lx = 0, ly = ey - 0.35, lz = G.seat.z, dy = 0.55) => (u) => ({ pos: lp3(v3(x, ey + dy, z), v3(x * 0.9, ey + dy, z + 0.3), u), look: v3(lx, ly, lz), fov });
  const rule = (i) => N.y + nh / 2 - nh * [0.262, 0.415, 0.615, 0.815][i]; W.ruleY = rule;
  add('open', 0, OTS(-1.7, ey + 2.7, 3.2, 46, -0.15));
  add('note', s(1) - 0.08, (u) => ({ pos: v3(N.x + 0.12, N.y - 0.6, -0.7 + 0.45 * u), look: v3(N.x, N.y - 1.02, N.z), fov: 34 }));
  add('desk', s(2) - 0.06, (u) => ({ pos: lp3(v3(-4.3, ey + 1.3, 1.0), v3(-4.0, ey + 1.2, 0.7), u), look: v3(1.5, ey - 1.1, -4.3), fov: 48 }));
  add('glance', s(3) - 0.12, SEA(-1.0, zg - 2.6, 50, 0.4));
  add('log', s(4) - 0.06, (u) => { const b = W.hut.book.position; return { pos: lp3(v3(b.x, ey + 1.35, b.z + 0.3), v3(b.x, ey + 1.15, b.z + 0.3), u), look: v3(b.x, W.hut.deskY, b.z), fov: 54 }; });
  add('ext', E.ext0, (u) => ({ pos: lp3(v3(2.5, 5.2, 80), v3(2.5, 5.2, 67), u), look: v3(2.1, 5.2 + Math.tan(2.5 * Math.PI / 180) * lerp(80, 67, u), 0), fov: 50 }));
  add('write', E.ext1, OTS(1.25, ey + 2.8, 3.7, 50, 0.1));
  add('clock', e(6) - 0.75, (u) => { const k = W.hut.clock.position; return { pos: v3(k.x - 0.5, k.y - 1.2, k.z - 6.0), look: k.clone().add(v3(0, -0.1, 0)), fov: 22 }; });
  add('knock', E.k1 - 0.3, (u) => ({ pos: lp3(v3(-1.5, ey + 0.05, zg - 3.6), v3(-1.35, ey + 0.05, zg - 3.3), u), look: v3(0.75, ey + 0.25, 2.0), fov: 46 }));
  add('who', E.stand + 0.14, (u) => ({ pos: lp3(v3(3.9, 4.5, 6.3), v3(3.7, 4.5, 6.1), u), look: v3(0.05, 3.55, 0.5), fov: 44 }));
  add('pier', E.toDoor + 0.1, (u) => ({ pos: lp3(v3(0.75, 5.5, 2.0), v3(1.0, 5.3, 2.8), u), look: v3(2.75, 3.7, 16), fov: 50 }));
  add('water', E.sweep + 0.2, (u) => ({ pos: lp3(v3(1.6, 5.0, 9.6), v3(1.4, 5.0, 10.0), u), look: v3(-13.5, -3.6, 46), fov: 46 }));
  add('lean', E.lean - 0.02, (u) => ({ pos: lp3(v3(0.6, 4.6, -1.3), v3(0.8, 4.6, -0.7), u), look: v3(2.2, 3.3, 6.6), fov: 42 }));
  add('sits', E.sit, OTS(1.2, ey + 2.9, 3.8, 50));
  add('rub', s(11) - 0.06, OTS(-2.0, ey + 2.4, 2.9, 44, -0.25, ey - 0.8));
  add('lift', s(12) - 0.45, OTS(-1.7, ey + 2.7, 3.4, 46, -0.35, ey - 0.9));
  add('wave', E.wave - 0.12, (u) => ({ pos: lp3(v3(-1.9, ey + 2.2, 2.2), v3(-1.8, ey + 2.1, 1.8), u), look: v3(-0.55, ey - 0.45, zg), fov: 36 }));
  add('notmine', s(13) - 0.1, SEA(0.8, zg - 2.4, 50, -0.05, ey - 0.6, G.seat.z, 0.75));
  add('chain', s(14) - 0.05, (u) => { const k = W.chainTip; return { pos: lp3(v3(k.x + 2.5, k.y + 0.6, k.z + 1.7), v3(k.x + 2.25, k.y + 0.55, k.z + 1.55), u), look: k.clone().add(v3(-0.4, 0.0, 0)), fov: 36 }; });
  add('rule1', cap('SO YOU CAN', s(14)) - 0.04, (u) => ({ pos: v3(N.x + 0.05, rule(0) - 0.25, -0.3 + 0.3 * u), look: v3(N.x + 0.06, rule(0) - 0.44, N.z), fov: 20 }));
  add('rule3', s(15) - 0.05, (u) => ({ pos: v3(N.x + 0.05, rule(2) - 0.25, -0.3 + 0.3 * u), look: v3(N.x + 0.06, rule(2) - 0.44, N.z), fov: 20 }));
  // the empty sea: outside the glass, looking where he looks; nothing in the frame but the moving Ponlai clip
  add('sea', cap('OUT HERE', s(15)) - 0.2, (u) => ({ pos: v3(0, 5.0, zg - 3), look: v3(0, 5.0 + Math.tan(5 * Math.PI / 180) * 100, zg - 103), fov: lerp(58, 56, u) }));
  add('square', s(16) - 0.05, OTS(-1.1, ey + 2.5, 3.0, 42, -0.1, ey - 0.8));
  add('frozen', cap('WAVED BACK', s(16)) - 0.05, SEA(-0.5, zg - 1.9, 44, 0, ey - 0.3, G.seat.z, 0.35));
  add('hand', s(17) - 0.05, (u) => ({ pos: lp3(v3(G.pageL.x - 1.15, W.hut.deskY + 2.3, G.pageL.z + 1.25), v3(G.pageL.x - 1.05, W.hut.deskY + 2.15, G.pageL.z + 1.15), u), look: G.pageL.clone().add(v3(0.15, -0.3, -0.12)), fov: 36 }));
  add('second', e(17) + 0.04, (u) => ({ pos: lp3(v3(-2.45, ey + 2.75, 2.5), v3(-2.3, ey + 2.6, 2.0), u), look: v3(-0.6, ey - 0.8, zg), fov: 42 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const OUTSIDE = new Set(['ext', 'water', 'sea']);
// the moon's shadow camera, placed as frame() will place it, so the mirror pass and the room can share one set of shadow maps
function sunFor(sh, span) {
  const { sun } = ctx, sub = ctx.sub, jit = sub && sub.N > 1 ? jitter(sub.i) : null;
  const dir = sh.look.clone().sub(sh.pos).normalize(), focus = sh.pos.clone().addScaledVector(dir, 30); focus.y = Math.max(0, Math.min(focus.y, 40));
  sun.target.position.copy(focus); const sd = ctx.env.sunDir.clone().normalize(); if (jit) { sd.x += jit[0] * 0.09; sd.z += jit[1] * 0.09; sd.normalize(); }
  sun.position.copy(focus).add(sd.multiplyScalar(Math.max(180, span * 1.6)));
  const sc = sun.shadow.camera; if (sc.right !== span) { sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.far = Math.max(500, span * 5); sc.updateProjectionMatrix(); }
  sun.target.updateMatrixWorld(true); sun.updateMatrixWorld(true);
}

function renderAt(t) {
  const E = EV, hut = W.hut;
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { name: 'thumb', pos: v3(-2.3, G.eyes.y + 2.6, 2.0), look: v3(-0.6, G.eyes.y - 0.3, HUT.zg), fov: 44 };   // the face in the glass sits under the title
  const out = OUTSIDE.has(sh.name);
  applyEnv(ctx, EXPO[sh.name] ? { ...ROOM, exposure: EXPO[sh.name] } : out ? OUT : ROOM);
  // the lamp: turned up when he nudges it; the room's light is its light
  const lampK = 0.72 + 0.28 * smooth(E.nudge + 0.6, E.nudge + 1.0, t);
  hut.lamp.setOn(lampK); W.lampL.intensity = W.lampL.userData.I * lampK * (LAMPCUT[sh.name] ?? 1); W.deskB.intensity = W.deskB.userData.I * lampK;
  hut.lamp.swing(0.05 * Math.sin(t * 1.3) * smooth(E.chainStop - 0.3, E.chainStop, t) * (1 - smooth(E.chainBack, E.chainBack + 1.5, t)));
  W.chainTip = hut.lamp.chainTip();
  // the clock: the minute hand clicks over, with a tick of overshoot
  { const u = t - E.click, m = u < 0 ? 59 : 60 + 0.35 * Math.exp(-u * 26) * Math.cos(u * 60); hut.clock.set(u < 0 ? 1 + 59 / 60 : 2, m); }
  // inserts get a little light of their own; the door side is dark otherwise
  const pinI = sh.name === 'rule1' ? 0 : sh.name === 'rule3' ? 2 : -1;
  W.insert.intensity = sh.name === 'note' ? 30 : pinI >= 0 ? 5 : sh.name === 'clock' ? 16 : sh.name === 'lean' || sh.name === 'who' ? 9 : 0;
  W.pin.intensity = pinI >= 0 ? 36 : 0; if (pinI >= 0) { W.pin.target.position.set(hut.noteAt.x + 0.08, W.ruleY(pinI), hut.noteAt.z); W.pin.position.set(hut.noteAt.x + 0.6, W.ruleY(pinI) + 0.3, hut.noteAt.z - 5.5); }
  if (sh.name === 'log') { W.insert.intensity = 7; W.insert.position.set(0.9, G.deskY + 2.2, HUT.z0 + 1.9); }
  else if (sh.name === 'hand') { W.insert.intensity = 9; W.insert.position.set(G.pageL.x - 1.2, G.deskY + 1.8, G.pageL.z + 1.3); }
  else if (sh.name === 'chain') { W.insert.intensity = 7; W.insert.position.copy(W.chainTip).add(v3(1.0, 0.5, 1.7)); }
  else W.insert.position.copy(sh.name === 'clock' ? hut.clock.position.clone().add(v3(-1.5, -1.0, -3.5)) : sh.name === 'who' ? v3(2.6, 3.4, 5.6) : hut.noteAt.clone().add(v3(1.2, 0.5, -3.2)));
  W.dust.update(t);
  // the plates: the pier shot has the moving sea
  { const moving = !!W.clip && (sh.name === 'ext' || sh.name === 'sea'); if (W.clip) W.clip.apply(moving ? t : null); W.sky.U.twinkle.value = moving ? 0 : 0.5; }   // the clip's water moves by itself
  W.sky.U.time.value = t; W.sky.U.gain.value = (SKYG[sh.name] ?? SKY_IN) * SKYQ;
  hut.outside.visible = out || sh.name === 'pier' || sh.name === 'lean' || sh.name === 'who';
  // the glass: the room as the reflection has it, then the room as it is
  const seen = W.glass.inView(sh.pos, sh.look, sh.fov);
  // the figure in the glass grows more solid as it stops being him
  const solid = 0.5 + 0.38 * smooth(E.lift, E.wave + 0.5, t);
  const span = out ? 110 : 30, apart = t < E.turn + LAG.turn + 1.6 || t > E.rub - 0.2;   // is the reflection doing anything he isn't?
  if (seen) { stage(t, 'refl'); sunFor(sh, span); ctx.renderer.shadowMap.needsUpdate = true; W.glass.capture(sh.pos, sh.look, sh.fov, [hut.outside, W.dust], solid); }
  else W.glass.capture(sh.pos, sh.look, sh.fov);
  stage(t, Q.get('dbgrefl') ? 'refl' : 'real');
  ctx.renderer.shadowMap.needsUpdate = !seen || apart || !!Q.get('shadows2');
  if (sh.name === 'log') W.glass.mesh.visible = false;   // straight down the pane it is only a smear
  // a rap on the glass: the pane flexes round the knuckles
  { let age = 9, k = 0; for (let i = 0; i < 3; i++) { const u = t - (E.g1 + i * RAP); if (u >= 0 && u < 0.5) { age = u; k = 1; } } W.glass.rap(G.knock.x, G.knock.y, k, age); }
  W.eli.root.visible = !out;
  ctx.scene.updateMatrixWorld(true);
  { const dq = Q.get('dbgchar'); if (dq) { const o = dq.split(',').map(Number), c = W.eli, hp = H(c).add(v3(0, -0.2, 0)), f = c.root.rotation.y + o[0] * Math.PI / 180, dist = o[3] || 4.2; sh = { ...sh, pos: hp.clone().add(v3(Math.sin(f) * dist, o[1] || 0, Math.cos(f) * dist)), look: hp.clone().add(v3(0, o[2] || 0, 0)), fov: 40 }; W.glass.mesh.visible = false; } }
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: span, shadows: true, black: 0, captionsOff: L(17).end + 0.3 });
  return sh.name;
}

// the pier shot's sea is a Ponlai clip: one frame of it per video frame, loaded as the frame is asked for
function clipPlates(sky, dir, n, plate) {
  const still = { tex: sky.U.tex.value[0], M: sky.U.M.value[0], tn: sky.U.tn.value[0], g: sky.U.g.value[0] };
  let cur = -1, tex = null, on = false;
  // two shots play it: the pier from its first frame, the empty sea from further in
  let WIN = null;
  const win = (t) => { if (!WIN) { const sea = W.shots.find((x) => x.name === 'sea'); WIN = [[EV.ext0, EV.ext1, 0], [sea.t0(), sea.t1(), 150]]; } return WIN.find((w) => t >= w[0] - 0.05 && t <= w[1] + 0.05); };
  const idx = (t) => { const w = win(t); return Math.max(0, Math.min(n - 1, w[2] + Math.round((t - w[0]) * 60))); };
  return {
    async prepare(t) {
      if (!win(t)) return;
      const i = idx(t); if (i === cur) return;
      const img = await new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => no(new Error('plate frame ' + i)); m.src = `${dir}/${String(i).padStart(5, '0')}.jpg`; });
      if (tex) tex.dispose();
      tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; cur = i;
    },
    apply(t) {
      if (t !== null && tex) { if (!on) { sky.setPlate(0, { ...plate, tex }); on = true; } sky.setTex(0, tex); }
      else if (on) { sky.U.tex.value[0] = still.tex; sky.U.M.value[0] = still.M; sky.U.tn.value[0] = still.tn; sky.U.g.value[0] = still.g; on = false; }
    },
  };
}

export async function setup() {
  ctx = await initStage('ep401', { look: 'pro', avatars: [AV, ...(Q.get('lineup') ? Q.get('lineup').split(',') : [])], models: [] }); L = ctx.L;
  EV = events();
  // a caption leaves soon after its line: nothing sits over the knocks
  for (const c of ctx.TL.captions) { const ln = ctx.TL.lines.find((l) => c.start >= l.start - 0.02 && c.start < l.end); if (ln) c.end = Math.min(c.end, ln.end + 0.2); }
  await loadAlti(['neutral', 'nervous', 'scared', 'surprised', 'suspicious', 'skeptic', 'focused', 'happy', 'smirk', 'shocked', 'bored', 'gasp', 'blink', ...(Q.get('dbgface') ? Q.get('dbgface').split(',') : [])]);
  await loadPF(HUT_PF);
  const { scene, camera } = ctx; camera.far = 6000; camera.near = 0.05; camera.updateProjectionMatrix();
  ctx.sky.mesh.visible = false;
  ctx.renderer.shadowMap.autoUpdate = false;   // see renderAt: the passes share shadow maps where they can
  const art = await loadArt();
  // Eli first: the stool, the desk and the sill are built to him
  U.skinGlow = 0.1;   // a face in a dark room: the pro look's skin glow would make it a lamp
  const c = makeCharacter({ avatar: AV, alti: true, skin: SKIN, caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.layers.enable(1); } }); jointify(c); c.ud = {}; W.eli = c; measure(c);
  W.hut = watchHut({ deskY: G.deskY, seatY: G.seatY, footY: G.footY, art }); scene.add(W.hut);
  layout();
  // the pen and the torch: one of each in his hand, one of each lying on the desk
  const penM = new THREE.MeshStandardMaterial({ color: '#1d3f9a', roughness: 0.4 }), nib = new THREE.MeshStandardMaterial({ color: '#d9d9de', roughness: 0.3, metalness: 0.6 });
  const pen = () => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), penM), n = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 8), nib); n.position.y = -0.36; n.rotation.x = Math.PI; g.add(b, n); b.castShadow = true; return g; };
  W.penDesk = pen(); W.penDesk.rotation.set(0, 0.5, Math.PI / 2); W.penDesk.position.copy(G.penRest); scene.add(W.penDesk);
  W.penHand = pen(); W.penHand.traverse((o) => o.layers.enable(1)); scene.add(W.penHand);
  W.torch = makeTorch(); W.torch.rotation.x = -Math.PI / 2; W.torch.position.set(0, -c.J.fa - 0.02, 0); W.torch.scale.setScalar(1 / QS); c.elbow[0].add(W.torch);
  W.torch.spot.castShadow = true; W.torch.spot.shadow.mapSize.set(1024, 1024); W.torch.spot.shadow.bias = -0.0015;
  W.torchDesk = makeTorch(); W.torchDesk.remove(W.torchDesk.spot); W.torchDesk.rotation.y = 1.25; W.torchDesk.position.set(-2.9, G.deskY + 0.2, HUT.z0 + 1.3); scene.add(W.torchDesk);
  // lights: the moon is the stage's 'sun' (through the window, shadows); the lamp is the key, with shadows; the page throws some back up
  const bulb = W.hut.lamp.bulb();
  W.lampL = new THREE.PointLight('#ffc37a', LAMP, 0, 2); W.lampL.position.copy(bulb).add(v3(0, -0.12, 0.05)); W.lampL.userData.I = LAMP;
  W.lampL.castShadow = true; W.lampL.shadow.mapSize.set(1024, 1024); W.lampL.shadow.bias = -0.004; W.lampL.shadow.normalBias = 0.04; W.lampL.shadow.camera.near = 0.2; W.lampL.shadow.camera.far = 40; scene.add(W.lampL);
  W.deskB = new THREE.SpotLight('#ffd3a0', BOUNCE, 9, 0.8, 1, 1.4); W.deskB.position.set(0.3, G.deskY + 0.35, HUT.z0 + 0.25); W.deskB.userData.I = BOUNCE;
  { const tg = new THREE.Object3D(); tg.position.set(0, G.eyes ? G.eyes.y : 4.6, HUT.z0 + 2.0); scene.add(tg); W.deskB.target = tg; } scene.add(W.deskB);
  W.insert = new THREE.PointLight('#ffd7a0', 0, 12, 1.4); scene.add(W.insert);
  W.pin = new THREE.SpotLight('#ffe6bd', 0, 16, 0.1, 1, 1.2); scene.add(W.pin); scene.add(W.pin.target);
  W.porch = new THREE.PointLight('#ffb866', 60, 40, 1.6); W.porch.position.copy(W.hut.porchGlow.position).add(v3(0, -0.4, 0.5)); scene.add(W.porch);
  for (const i of [0, 1]) { const p = new THREE.PointLight('#ffb866', 46, 34, 1.6); p.position.copy(W.hut.lanterns[i].position).add(v3(-1.6, 7.0, 0)); scene.add(p); }
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    W.pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: '#bfd0e8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    W.pool.rotation.x = -Math.PI / 2; W.pool.rotation.order = 'YXZ'; W.pool.userData.noAO = true; W.pool.visible = false; scene.add(W.pool); }
  W.dust = dust(scene, { count: 260, color: '#ffe2b0', size: 16, height: 6, centre: v3(1.2, 4.6, -2.6), pointSize: 0.45, amount: 0.2 });
  // the sea and the sky: Ponlai plates at infinity (north = the moon over open water, behind the window; south = the pier's dark)
  const plates = [];
  for (const [name, yaw, pitch, fov] of PLATES) {
    try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/${name}.jpg`), yaw, pitch, fov, aspect: 16 / 9, gain: 1 }); } catch { plates.push({ tex: null, yaw, pitch, fov, aspect: 16 / 9, gain: 0 }); }
  }
  const blank = new THREE.DataTexture(new Uint8Array([8, 12, 24, 255]), 1, 1); blank.needsUpdate = true;
  plates.forEach((p) => { if (!p.tex) p.tex = blank; });
  W.sky = seaSky(scene, plates, { gain: 0.5, twinkle: 0.5, sea: '#0a1528', sky: '#0e1832' });
  { let n = 0; try { n = (await (await fetch('/build/ep401/plates/pier/count.json')).json()).frames; } catch { n = 0; }
    if (n > 0 && Q.get('clip') !== '0') W.clip = clipPlates(W.sky, '/build/ep401/plates/pier', n, { yaw: 0, pitch: 4, fov: 62, aspect: 9 / 16, gain: 1 }); }
  W.glass = nightGlass(ctx, { x0: HUT.win.x0, x1: HUT.win.x1, y0: W.hut.sill, y1: HUT.win.y1, z: HUT.zg, gain: parseFloat(Q.get('refl') || '0.8'), through: 0.85 });
  W.chainTip = W.hut.lamp.chainTip();
  W.shots = shots();
  // the finish: metered exposure, a little local tone, cool shadows under warm lamp light
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('key') || '0.075'), strength: 0.45, maxEV: 0.9, highlight: 6,
    localTone: { hinge: 0.12, high: 0.14, low: 0.1, width: 100 }, shadowContrast: { pivot: 0.03, slope: 0.08 },
    lut: { white: [1.0, 0.995, 0.985], shadows: { tint: [-0.006, 0.002, 0.016], sat: 1.05 }, mids: { tint: [0.002, 0, -0.002], sat: 1.04 }, highs: { tint: [0.012, 0.006, -0.01], sat: 0.96 },
      contrast: 0.14, bands: [{ hue: 32, width: 26, chroma: 0.14, bright: 0.02 }, { hue: 220, width: 40, chroma: 0.12 }] } });
  console.warn('ep401', JSON.stringify({ hip: +G.hip.toFixed(2), thigh: +G.thigh.toFixed(2), shin: +G.shin.toFixed(2), ua: +G.ua.toFixed(2), fa: +G.fa.toFixed(2), armT: +G.armT.toFixed(2), legT: +G.legT.toFixed(2), deskY: +G.deskY.toFixed(2), seatY: +G.seatY.toFixed(2), eyes: G.eyes.toArray().map((x) => +x.toFixed(2)), dur: ctx.dur }));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep401 = { W, THREE, ctx, L, EV, G };
  const info = expose(ctx, renderAt, EV.g1 + 0.02, EV);
  if (W.clip) { const base = window.__render; window.__render = async (t) => { await W.clip.prepare(t); return base(t); }; }
  return info;
}
