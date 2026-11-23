// LIM-002 "The Elevator Has No Ground Floor" (script: video-farm stories/scripts/LIM-002_elevator_no_ground_floor.md). Liminal, ~17 s, a loop.
// Quinn is alone in a fluorescent lift whose display flickers between 0 and -0. The doors open on a corridor she has seen before;
// she presses L and the display counts down past zero; the doors open on the same corridor, and on her. The other Quinn steps in
// and takes her place under the display; the lights stutter once, and the Quinn we were standing behind is out in the corridor as
// the doors close. The last shot is frame 0 (one Quinn, the display, 0 / -0), so the replay has no seam.
// Every line is Quinn's, said on screen with her mouth moving (no voice-over): each line has a shot on her face.
// Look: the Ponlai finish (engine/ponlook.js): height fog down the corridor, metered exposure, local tone mapping, a 32^3 grade.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, mixP } from '../engine/stage.js';
import { dust } from '../engine/atmos.js';
import { jointify } from '../engine/infinitetower.js';
import { elevatorCar, liminalHall, dressHall, loadArt } from '../engine/elevator.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';

const _DOWN = new THREE.Vector3(0, -1, 0), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _ps = new THREE.Vector3();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); pw.decompose(_pp, _pq, _ps); const d = world.clone().sub(sh).applyQuaternion(_pq.clone().invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
// Quinn: the farm library's short black bob (Mia, Episode 21), her lavender hoodie recoloured to a yellow jacket at load. Twice.
const AV = 'farm_mia', QSCALE = 0.93, SKIN = '#ebc296';
// the corridor's Polyfork parts (CC BY 4.0), named here so `tools/models.py credits ep202` finds them
const PF = ['pf_guest_room_door', 'pf_wet_floor_sign', 'pf_exit_sign', 'pf_ice_machine', 'pf_floor_plant', 'pf_fire_extinguisher', 'pf_waste_bin'];
const QS = v3(1.7, 0, 5.0);         // her spot under the display (frame 0, and where the other one ends up)
const HS = v3(1.0, 0, 3.1);         // at the open doors, looking out
const AB = v3(-1.5, 0, 7.9);        // backed into the far corner
const B0 = v3(0, 0, -3.4);          // out in the corridor, facing the doors
const DISP = v3(0, 9.8, 0.5);
const ROOM = { ...DAY, ...P({ top: '#f3efe8', horizon: '#efe6de', haze: '#efe3da', sunColor: '#f7fff3', hemiSky: '#f6f8f0', hemiGround: '#d9cdbd' }),
  sunDir: v3(0.08, 1, 0.22), sunI: 1.5, sunDisc: 0, hemiI: 1.15, amb: 0.36, envI: 0.75, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.06, contrast: 1.0,
  clarity: 0.3, bounce: 0.28, fogNear: 60, fogFar: 250, stars: 0, moon: 0, win: 0, lamp: 0 };
const DARK = { ...ROOM, ...P({ top: '#0b0c0d', horizon: '#0b0c0d', haze: '#0c0d0e' }), sunI: 0.03, hemiI: 0.05, amb: 0.02, envI: 0.03, bounce: 0 };

// ---- helpers (LIM-001, Remakes 11-14) ----
const armLen = (c) => { if (!c._alen) { c.reset(); const r = c.root.rotation.clone(), p = c.root.position.clone(); c.root.rotation.set(0, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3()), bx = new THREE.Box3(); c.arms[0].traverse((o) => { if (o.isMesh && !o.userData.worn) bx.expandByObject(o); }); c._alen = sh.y - bx.min.y - 0.12 * (c.spec.scale || 1); c.root.rotation.copy(r); c.root.position.copy(p); c.root.updateMatrixWorld(true); } return c._alen; };
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const HY = (c) => (c.hipY ?? 2) * (c.spec.scale || 1);
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const H = (c) => { c.root.updateMatrixWorld(true); const s = c.spec.scale || 1; return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * s, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { if (Q.get('dbgface')) name = Q.get('dbgface').split(',')[Math.floor(t) % Q.get('dbgface').split(',').length]; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme, gaze: o.gaze }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), a = wrap(yawTo(n, p) - c.root.rotation.y); c.neck.rotation.y = clamp(a, -1.2, 1.2) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.6, Math.hypot(p.x - n.x, p.z - n.z)) * 0.6, -0.5, 0.12) * k; }
// legs and arms from the distance covered, so the feet don't slide; k fades the stride in and out at the ends of a move
function walk(c, dist, k = 1, amp = 0.5) {
  const stride = 2 * HY(c) * Math.sin(amp) * 0.95, ph = Math.PI * dist / stride, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * 0.9; c.knee[1].rotation.x = Math.max(0, -cs) * a * 0.9; }
  c.arms[0].rotation.x = sn * a * 0.55; c.arms[1].rotation.x = -sn * a * 0.55;
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * 0.06 * k;
}
const ends = (d, D, r = 0.7) => clamp(Math.min(d, D - d) / r);

// ---- the timeline ----
const COUNT = 0.36;   // seconds a floor on the way down
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const chime1 = e(0) + 0.12, open1 = e(0) + 0.32;
  const press = e(1) + 0.42, close1 = press + 0.05, shut1 = close1 + 0.62, move = shut1 + 0.03;
  const arrive = e(2) + 0.3, open2 = arrive + 0.22, reveal = open2 + 0.36;
  const stepIn = e(3) + 0.14, stepEnd = stepIn + 1.3, turnEnd = stepEnd + 0.36;
  const flick = turnEnd + 0.06, swap = flick + 0.16, flickEnd = flick + 0.3;
  const close2 = s(4) + 0.45, shut2 = close2 + 1.5;
  return { chime1, open1, press, close1, shut1, move, count: COUNT, arrive, open2, reveal, stepIn, stepEnd, turnEnd, flick, swap, flickEnd, close2, shut2, end: ctx.dur };
}
// the doors: 0 shut, 1 open. The last closing is slow and steady, so her face stays in the gap to the end of her line
function doorK(t) {
  const E = EV, mv = (t0, d) => easeInOut(clamp((t - t0) / d)), lin = (t0, d) => { const u = clamp((t - t0) / d); return lerp(u, smooth(0, 1, u), 0.35); };
  if (t < E.shut1 + 0.2) return mv(E.open1, 0.85) * (1 - mv(E.close1, 0.62));
  return mv(E.open2, 0.85) * (1 - lin(E.close2, 1.5));
}
// the display: 0 / -0 flickering while the car sits there (tau: time from the loop point), a steady 0 with the doors open,
// counting down past zero once she has pressed L, -0 when it stops
const FL = [0.5, 0.34, 0.42, 0.26, 0.48, 0.3], FLP = FL.reduce((a, b) => a + b, 0);
function flicker(tau) { let u = ((tau % FLP) + FLP) % FLP, i = 0; while (u >= FL[i]) { u -= FL[i]; i++; } return { text: i % 2 ? '0' : '-0', blank: u > FL[i] - 0.034, arrow: 0 }; }
function dispState(t) {
  const E = EV;
  if (t < E.chime1) return flicker(t);
  if (t < E.move) return { text: '0', blank: false, arrow: 0 };
  if (t < E.arrive) { const u = (t - E.move) / COUNT, n = 1 + Math.floor(u); return { text: '-' + n, blank: u % 1 > 0.93, arrow: (t * 3.2) % 1 < 0.62 ? 1 : 0.15 }; }
  if (t < E.shut2 + 0.05) return { text: '-0', blank: false, arrow: 0 };
  return flicker(t - ctx.dur);
}
// the lights: one stutter, and in the dark of it they trade places
function lightK(t) {
  const u = t - EV.flick; if (u < 0 || u >= 0.3) return 1;
  return u < 0.05 ? 0.3 : u < 0.09 ? 1 : u < 0.24 ? 0.05 : u < 0.27 ? 0.9 : 0.2;
}

// ---- people ----
// the lavender hoodie becomes a yellow jacket: its baked textures are redrawn once, and both Quinns share the materials
async function yellowJacket(c) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh || seen.has(o.material)) return; seen.add(o.material); const m = o.material;
    if (!m.map) { const k = m.color; if (k && k.b > k.g * 1.2 && k.r > k.g) m.color.set('#eeb81c'); return; }
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; if (!/UpperTorso|LowerTorso|UpperArm|LowerArm/.test(src)) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
      const ramp = [[0.35, 122, 78, 8], [0.7, 196, 138, 12], [1.0, 242, 190, 26], [1.3, 255, 222, 92], [1.7, 255, 240, 170]];
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i], gg = a[i + 1], b = a[i + 2], lum = 0.3 * r + 0.59 * gg + 0.11 * b; if (lum < 24) continue;
        if (!(b > gg * 1.1 && r > gg * 1.02 && Math.max(r, gg, b) - Math.min(r, gg, b) > 18)) continue;
        const v = clamp(lum / 140, ramp[0][0], 1.7); let j = 0; while (j < ramp.length - 2 && v > ramp[j + 1][0]) j++;
        const u = clamp((v - ramp[j][0]) / (ramp[j + 1][0] - ramp[j][0]));
        a[i] = lerp(ramp[j][1], ramp[j + 1][1], u); a[i + 1] = lerp(ramp[j][2], ramp[j + 1][2], u); a[i + 2] = lerp(ramp[j][3], ramp[j + 1][3], u);
      }
      g.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = m.map.flipY; t.wrapS = m.map.wrapS; t.wrapT = m.map.wrapT; m.map = t; m.needsUpdate = true;
    })());
  });
  await Promise.all(jobs);
}
async function people() {
  for (const k of ['qa', 'qb']) {
    const c = makeCharacter({ avatar: AV, alti: true, skin: SKIN, caustic: false, scale: QSCALE });
    ctx.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.key = k;
    c.root.visible = false; rs(c); c.root.updateMatrixWorld(true); armLen(c); W[k] = c;
  }
  await yellowJacket(W.qa);
}
// where to stand so the end of the right arm just meets a point on the button panel
function standFor(c, T, yaw = Math.PI) {
  place(c, v3(0, 0, 0), yaw); c.root.updateMatrixWorld(true);
  const sh = c.arms[0].getWorldPosition(v3()), Lc = armLen(c) + 0.12 * (c.spec.scale || 1) + 0.012, dy = T.y - sh.y, dx = 0.1;
  return v3(T.x + dx - sh.x, 0, T.z + Math.sqrt(Math.max(0.1, Lc * Lc - dy * dy - dx * dx)) - sh.z);
}
// standing under the display, watching it (frame 0 and the last shot are this, tau seconds either side of the loop point)
function watch(c, tau, k = 1) {
  place(c, QS, Math.PI);
  c.torso.rotation.x = Math.sin(tau * 2.1) * 0.02; c.arms[0].rotation.z = -0.05; c.arms[1].rotation.z = 0.05;
  c.arms[0].rotation.x = Math.sin(tau * 2.1) * 0.03; c.arms[1].rotation.x = -Math.sin(tau * 2.1) * 0.03;
  lookAtP(c, DISP, 0.6 * k);
}
// the other Quinn's way in: from the corridor, over the sill, to the spot under the display
function pathAt(d) { const T = W.path, s = clamp(d, 0, T.total); let i = 1; while (i < T.cum.length - 1 && T.cum[i] < s) i++; const u = (s - T.cum[i - 1]) / Math.max(1e-6, T.cum[i] - T.cum[i - 1]); const p = lp3(T.pts[i - 1], T.pts[i], u), tg = T.pts[i].clone().sub(T.pts[i - 1]); return { p, yaw: Math.atan2(tg.x, tg.z) }; }

// Quinn says every line on screen: her mouth moves with it (the user's rule, 2026-11-22: no off-screen girl's voice)
function stageA(t) {
  const c = W.qa, E = EV, s = (i) => L(i).start, e = (i) => L(i).end, TB = W.car.panel.at('L'), say = (i) => talk(i, t);
  if (t >= E.swap) {
    // out in the corridor, where the other one stood: a breath of not understanding, then "Wait. Which one left?"
    const step = smooth(s(4) - 0.1, s(4) + 0.55, t), k1 = smooth(E.swap + 0.3, E.swap + 0.75, t), p = B0.clone().add(v3(0, 0, 0.5 * step));
    place(c, p, 0); walk(c, 0.5 * step, ends(0.5 * step, 0.5, 0.25), 0.3);
    c.torso.rotation.x = 0.1 * step - 0.05 * (1 - k1); c.neck.rotation.x = 0.18 * (1 - k1) * smooth(E.swap + 0.02, E.swap + 0.2, t);
    c.arms[1].rotation.set(-0.35 - 0.2 * step, 0, 0.28); if (c.elbow) c.elbow[1].rotation.x = -0.75;
    const reach = smooth(s(4) - 0.05, s(4) + 0.4, t);
    c.arms[0].rotation.set(-0.35, 0, -0.28); if (c.elbow) c.elbow[0].rotation.x = -0.75 * (1 - reach) - 0.22 * reach;
    aimArm(c, 0, v3(p.x - 1.25, 6.05, p.z + 1.55), reach);
    face(c, t < s(4) - 0.05 ? 'gasp' : 'scared', t, 0.2, { noBlink: true, viseme: say(4) });
    return;
  }
  if (t >= e(3) + 0.85) {
    // the far corner: she watches the other one come in
    place(c, AB, 2.72); c.torso.rotation.x = -0.07;
    const sh = Math.sin(t * 31) * 0.012;
    c.arms[0].rotation.set(-0.5 + sh, 0, -0.3); c.arms[1].rotation.set(-0.5 - sh, 0, 0.3); if (c.elbow) c.elbow.forEach((k) => { k.rotation.x = -1.25; });
    lookAtP(c, H(W.qb), 1); face(c, 'scared', t, 0.2, { noBlink: true });
    return;
  }
  if (t >= e(3) - 0.12) {
    // backing away from the doors as the other one starts in
    const k = smooth(e(3) - 0.1, e(3) + 0.85, t), p = lp3(QS.clone().add(v3(0, 0, 0.3)), AB, k), D = QS.distanceTo(AB) - 0.2;
    place(c, p, lerp(Math.PI, 2.72, k)); walk(c, -D * k, ends(D * k, D, 0.6), 0.36);
    c.torso.rotation.x = -0.07; c.arms[0].rotation.set(-0.5 * k, 0, -0.27 - 0.03 * k); c.arms[1].rotation.set(-0.5 * k, 0, 0.27 + 0.03 * k); if (c.elbow) c.elbow.forEach((q) => { q.rotation.x = -0.3 - 0.95 * k; });
    lookAtP(c, t >= E.stepIn ? H(W.qb) : W.b0Head, 1); face(c, 'gasp', t, 0.2, { noBlink: true, viseme: say(3) });
    return;
  }
  if (t >= E.press + 0.7) {
    // back under the display, watching it count the wrong way; then the doors, and who is behind them
    const k = smooth(E.press + 0.72, E.press + 1.26, t), p = lp3(W.PS, QS, k), D = W.PS.distanceTo(QS);
    if (k < 1) { place(c, p, Math.PI); walk(c, -D * k, ends(D * k, D, 0.5), 0.34); lookAtP(c, DISP, 0.6); }
    else {
      watch(c, t, 1);
      const dn = smooth(E.arrive + 0.05, E.arrive + 0.45, t), rec = smooth(E.reveal, E.reveal + 0.28, t);
      if (dn > 0) lookAtP(c, lp3(DISP, v3(0, 5.2, -2.5), dn), lerp(0.6, 1, dn));
      c.torso.rotation.x += -0.08 * rec; c.root.position.z += 0.3 * rec; c.arms[0].rotation.z = -0.05 - 0.22 * rec; c.arms[1].rotation.z = 0.05 + 0.22 * rec;
      if (c.elbow) c.elbow.forEach((q) => { q.rotation.x = -0.3 * rec; });
    }
    face(c, t >= E.reveal ? 'gasp' : t > s(2) - 0.15 ? 'scared' : 'nervous', t, 0.15, { noBlink: t >= E.reveal, viseme: say(2) ?? say(3) });
    return;
  }
  if (t >= E.press - 0.38) {
    // at the panel: the right hand comes up to L, presses, comes away
    const k = smooth(E.press - 0.34, E.press - 0.02, t) * (1 - smooth(E.press + 0.3, E.press + 0.68, t)), pk = W.pressK(t);
    place(c, W.PS.clone().add(v3(0, 0, -0.05 * pk)), Math.PI);
    c.torso.rotation.y = -0.1 * k; c.arms[1].rotation.z = 0.06;
    aimArm(c, 0, TB, k);
    lookAtP(c, t < E.press + 0.3 ? TB : DISP, 0.9); face(c, 'nervous', t, 0.15, {});
    return;
  }
  if (t >= e(0) + 0.65) {
    // a step to the opening doors, a look out as she says it; then across to the buttons
    const D1 = QS.distanceTo(HS), k1 = smooth(e(0) + 0.7, e(0) + 1.3, t), D2 = HS.distanceTo(W.PS), k2 = smooth(e(1) - 0.32, E.press - 0.38, t);
    const p = k2 > 0 ? lp3(HS, W.PS, k2) : lp3(QS, HS, k1);
    place(c, p, Math.PI);
    if (k2 > 0) walk(c, D2 * k2, ends(D2 * k2, D2, 0.4), 0.3); else walk(c, D1 * k1, ends(D1 * k1, D1, 0.5), 0.38);
    c.torso.rotation.x += 0.07 * k1 * (1 - k2);
    const sweep = Math.sin((t - s(1)) * 2.4 + 0.4) * 0.45;
    lookAtP(c, k2 > 0.5 ? TB : v3(sweep * 6, 4.6, -14), 1);
    face(c, 'nervous', t, 0.15, { viseme: say(1) });
    return;
  }
  // frame 0: under the display; the chime pulls her eyes down to the doors
  watch(c, t, 1);
  const dn = smooth(E.chime1 + 0.1, E.chime1 + 0.5, t);
  if (dn > 0) lookAtP(c, lp3(DISP, v3(0, 5.2, -6), dn), lerp(0.6, 1, dn));
  face(c, 'nervous', t, 0.15, { viseme: say(0) });
}

function stageB(t) {
  const c = W.qb, E = EV;
  if (t < E.arrive - 0.2) { c.root.visible = false; return; }
  face(c, 'neutral', t, 0.6, { noBlink: true });
  if (t < E.stepIn) {
    // out in the corridor: perfectly still
    place(c, B0, 0); c.arms[0].rotation.z = -0.02; c.arms[1].rotation.z = 0.02;
    lookAtP(c, H(W.qa), 0.85); c.neck.rotation.z = 0.09 * smooth(L(3).start + 0.3, L(3).end, t);
    return;
  }
  if (t < E.stepEnd) {
    const k = clamp((t - E.stepIn) / (E.stepEnd - E.stepIn)), d = W.path.total * lerp(k, smooth(0, 1, k), 0.6), q = pathAt(d);
    place(c, q.p, q.yaw); walk(c, d, ends(d, W.path.total, 0.8), 0.46);
    lookAtP(c, W.abHead, 0.8);
    return;
  }
  if (t < E.turnEnd) {
    // she turns her back on the corner and faces the doors
    const k = smooth(E.stepEnd, E.turnEnd, t), y0 = pathAt(W.path.total).yaw;
    place(c, QS, lerp(y0, Math.PI, k));
    const st = Math.sin(k * Math.PI * 2) * Math.sin(k * Math.PI) * 0.2; c.legs[0].rotation.x = -Math.max(0, st); c.legs[1].rotation.x = -Math.max(0, -st);
    if (c.knee) { c.knee[0].rotation.x = Math.max(0, st) * 1.6; c.knee[1].rotation.x = Math.max(0, -st) * 1.6; }
    c.arms[0].rotation.z = -0.05; c.arms[1].rotation.z = 0.05;
    lookAtP(c, W.abHead, 0.8 * (1 - smooth(0.25, 0.8, k)));
    return;
  }
  // under the display, in her place: her eyes go up to it
  watch(c, t - ctx.dur, smooth(E.flickEnd + 0.55, E.flickEnd + 1.5, t));
}

// ---- shots ----
// frame 0 and the last shot: behind her shoulder, the display over the closed doors; a slow push that carries across the loop point
function OPEN(tau) { const p = v3(0.9, 6.9, 13.6), l = v3(0.6, 6.75, 0.3), d = l.clone().sub(p).normalize(); return { pos: p.addScaledVector(d, 0.3 * tau), look: l, fov: 50 }; }
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const cap = (w, after) => { const c = ctx.TL.captions.find((x) => x.start >= after - 0.01 && x.text.toUpperCase().includes(w)); return c ? c.start : after; };
  const DOORS = (u) => ({ pos: lp3(v3(0.4, 7.5, 13.6), v3(0.4, 7.45, 13.1), u), look: v3(-0.5, 5.0, -5), fov: 58 });
  add('open', 0, (u, t) => OPEN(t));
  add('face1', s(0) + 0.62, (u) => { const h = H(W.qa); return { pos: lp3(v3(-4.2, 5.1, 0.9), v3(-4.0, 5.1, 1.2), u), look: h.clone().add(v3(0.3, -0.7, 0)), fov: 50 }; });
  add('doors1', E.chime1 - 0.02, DOORS);
  // from the corridor, through the open doors: she says it to the corridor
  add('hall1', s(1) - 0.05, (u) => { const h = H(W.qa); return { pos: lp3(v3(-1.0, 4.7, -4.7), v3(-0.9, 4.7, -4.3), u), look: v3(lerp(1.0, h.x, 0.6), 3.9, 3.1), fov: 40 }; });
  add('press', e(1) + 0.12, (u) => { const T = W.car.panel.at('L'); return { pos: lp3(v3(4.45, 5.35, 4.3), v3(4.4, 5.3, 4.0), u), look: T.clone().add(v3(0.25, 0.45, 0)), fov: 50 }; });
  add('down', E.move + 0.02, (u) => ({ pos: lp3(v3(-1.5, 5.8, 10.6), v3(-1.4, 5.8, 10.2), u), look: v3(0.25, 9.55, 0.4), fov: 42 }));
  add('face2', E.move + 0.62, (u) => { const h = H(W.qa); return { pos: lp3(v3(-3.4, 5.0, 1.2), v3(-3.0, 5.05, 1.6), easeInOut(u)), look: h.clone().add(v3(0.25, -0.6, 0)), fov: 48 }; });
  add('doors2', E.arrive - 0.02, DOORS);
  // over the other one's shoulder: the first Quinn says it to her own face
  add('rev', s(3) - 0.05, (u) => ({ pos: lp3(v3(-2.0, 5.2, -6.9), v3(-1.95, 5.2, -6.6), u), look: v3(1.9, 4.3, 5.3), fov: 30 }));
  add('swap', e(3) + 0.1, (u) => ({ pos: lp3(v3(-0.9, 8.6, 17.0), v3(-0.9, 8.55, 16.6), u), look: v3(-0.2, 4.0, -1.5), fov: 52 }));
  add('gap', s(4) - 0.04, (u) => ({ pos: lp3(v3(-0.3, 4.9, 6.2), v3(-0.3, 4.9, 5.6), u), look: v3(0, 4.0, -2.9), fov: 36 }));
  add('end', E.shut2 + 0.03, (u, t) => OPEN(t - ctx.dur));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  const E = EV, lk = lightK(t);
  applyEnv(ctx, lk > 0.999 ? ROOM : mixP(DARK, ROOM, lk));
  W.hf.U.hfColour.value.set('#f0e4da').multiplyScalar(lk);
  W.car.setLight(lk); W.hall.setLight(lk); W.hall.flick(t); W.dust.update(t);
  W.pt.forEach((p) => { p.intensity = p.userData.I * lk; });
  const ds = dispState(t); W.car.display.set(ds.text, ds); W.hall.indicator.set(ds.text, ds);
  W.red.intensity = ds.blank ? 0 : 24 * Math.min(1, W.car.display.litDots / 24);
  W.car.open(doorK(t));
  W.car.panel.press('L', W.pressK(t)); W.car.panel.lit('L', t >= E.press && t < E.arrive ? 1 : 0);
  // the people: where they are depends only on t; the original first (the other one looks at her)
  W.qa.root.visible = true; W.qb.root.visible = true;
  if (t >= E.stepIn && t < E.swap) { stageB(t); stageA(t); } else { stageA(t); stageB(t); }
  ctx.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  { const dq = Q.get('dbgchar'); if (dq) { const q = dq.split(';'), one = q[Math.round(t * 100) % q.length].split(','), c = W[one[0]]; const hp = H(c).add(v3(0, -0.2, 0)), f = c.root.rotation.y + (+one[1]) * Math.PI / 180, dist = (+one[4] || 4.2) * (c.spec.scale || 1); sh = { ...sh, pos: hp.clone().add(v3(Math.sin(f) * dist, +one[2], Math.cos(f) * dist)), look: hp.clone().add(v3(0, +(one[3] || 0), 0)), fov: 40 }; } }
  if (ctx.thumbMode) sh = { ...sh, pos: v3(0.9, 6.6, 15.6), look: v3(0.6, 8.9, 0.3), fov: 50 };   // the display lower, under the title
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.car.cull(sh.pos);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: 40, shadows: true, black: 0, captionsOff: L(4).end + 0.45 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep202', { look: 'pro', avatars: [AV], models: PF }); L = ctx.L;
  EV = events();
  // a caption leaves soon after its line: nothing sits over the doors opening
  for (const c of ctx.TL.captions) { const ln = ctx.TL.lines.find((l) => c.start >= l.start - 0.02 && c.start < l.end); if (ln) c.end = Math.min(c.end, ln.end + 0.18); }
  await loadAlti(['neutral', 'nervous', 'scared', 'shocked', 'terrified', 'gasp', 'blink', ...(Q.get('dbgface') ? Q.get('dbgface').split(',') : [])]);
  const { scene, camera } = ctx; camera.far = 900; camera.near = 0.05; camera.updateProjectionMatrix();
  const art = await loadArt();
  W.car = elevatorCar(art); scene.add(W.car);
  W.hall = liminalHall(art); scene.add(W.hall); W.props = dressHall(W.hall);
  W.dust = dust(scene, { count: 380, color: '#f6f4ea', size: 26, height: 11, centre: v3(0, 5.5, -2), pointSize: 0.5, amount: 0.22 });
  // lights: the ceiling key is the stage's 'sun' (straight down, shadows); the car's panel, the corridor's troffers and the display's red spill are local
  const PL = (c, I, d, p) => { const l = new THREE.PointLight(c, I, d, 1.6); l.position.copy(p); l.userData.I = I; scene.add(l); return l; };
  W.pt = [PL('#f3fff0', 150, 24, v3(0, 9.9, 5.0)), PL('#fff6ea', 170, 34, v3(0, 12.4, -7.5)), PL('#fff6ea', 150, 34, v3(0, 12.4, -21.1)), PL('#fff6ea', 120, 34, v3(0, 12.4, -34.7))];
  W.red = new THREE.PointLight('#ff3a1c', 30, 10, 1.7); W.red.position.set(0.2, 9.4, 1.5); scene.add(W.red);
  await people();
  W.PS = standFor(W.qa, W.car.panel.at('L'));
  place(W.qb, B0, 0); W.b0Head = H(W.qb); place(W.qa, AB, 2.72); W.abHead = H(W.qa);   // fixed points to look at, so no pose reads another frame's
  W.pressK = (t) => smooth(EV.press - 0.05, EV.press, t) * (1 - smooth(EV.press + 0.16, EV.press + 0.26, t));
  { const C1 = v3(0.1, 0, 0.6), pts = [], cum = [0]; for (let i = 0; i <= 48; i++) { const u = i / 48; pts.push(B0.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(C1, 2 * u * (1 - u)).addScaledVector(QS, u * u)); if (i) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); } W.path = { pts, cum, total: cum[48] }; }
  W.shots = shots();
  // the finish: a pale haze that swallows the far corridor, metered exposure, local tone, the grade (a faint fluorescent green in the whites)
  W.hf = heightFog(scene, { colour: '#f0e4da', density: 0.0042, top: 4.0, falloff: 0.1 });
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.5, maxEV: 0.6,
    localTone: { hinge: 0.2, high: 0.1, low: 0.06, width: 110 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [0.988, 1.0, 0.975], shadows: { tint: [-0.004, 0.004, 0.008], sat: 0.92 }, mids: { tint: [0, 0.003, -0.002], sat: 1.02 }, highs: { tint: [0.008, 0.008, -0.006], sat: 0.95 },
      contrast: 0.12, bands: [{ hue: 47, width: 20, chroma: 0.16, bright: 0.03 }, { hue: 4, width: 20, chroma: 0.22, bright: 0.03 }, { hue: 172, width: 34, chroma: -0.06 }] } });
  console.warn('PS', W.PS.toArray().map((x) => x.toFixed(2)).join(','), 'arm', armLen(W.qa).toFixed(2), 'head', H(W.qa).toArray().map((x) => x.toFixed(2)).join(','), 'path', W.path.total.toFixed(2));
  window.__ep202 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, 0, EV);
}
