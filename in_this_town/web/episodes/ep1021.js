// ep1021 "How a Shed Becomes Alcatraz": a beat-for-beat remake of YouTube Short 8h033m3Wfr4 (Liam3d, 57.56 s, 9:16) on its ORIGINAL audio,
// unchanged (tools/ep1021/mkep.py: two-word captions mid-frame, the spoken word coloured, as the Short has them).
// 0 a guard locks a prisoner in a wooden shed | 1.44 "you have a jail!" | 2.82 he kicks the side wall out (impact frame) and strolls out (troll face)
// | 4.2 the stone cell builds itself round him | 5.7 iron bars drop in | 7.18 "This is a cell" (a grey world, the cell in colour) | 8.08 he saws
// a bar with a smuggled blade | 10.38 chrome steel bars slam down; the blade snaps (impact frame) | 12.6 he pushes out the back blocks and crawls out
// | 14.58 cells drop in back to back, the hall rises round them | 17.68 no cell touches an outside wall | 19.6 he digs up into the next cell (the
// neighbour's troll face) | 21.34 "This is a cell block" (mono) | 22.52 the prisoners rush the guards | 25.2 a steel cage lifts the guards up |
// 27.72 rifles | 29.54 "This is a gun gallery" (mono) | 30.88 dinner: every prisoner holds a knife | 33.1 tear gas drops from the ceiling | 35.32
// the spoon count (one slot red) | 37.44 he climbs the wall and runs | 39.48 the prison moves to a rock in a freezing bay | 42.52 a boat; he looks
// down from the cliff | 46.12 cold breath | 48.3 he jumps with a plank and the current drags him out | 50.82 dusk: the metal detector | 51.8 the
// searchlight | 53.2 the city he'll never reach | 55.0 "Congratulations! You have built Alcatraz."
// Sets: engine/alca1021.js (metres; M() = 3.4 studs a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, mixP, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { softTex } from '../engine/toaster769.js';
import * as A from '../engine/alca1021.js';

const { BX, DX, IX, IZ, SEA_Y, CELL, BLK, HALL, GAL, DIN, WALLZ } = A;
const S = 3.4, M = (x, y, z) => v3(x * S, y * S, z * S), PI = Math.PI;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1021', qn = (k, d) => +(Q.get(k) ?? d);
// warm light: an amber sun key, a dimmer cool-ish fill, cream whites (memory threejs-no-ghosting-vivid)
const BASE = { ...DAY, ...P({ top: '#3c86de', horizon: '#ffe2bc', haze: '#d8e6f2', sunColor: '#ffc283', hemiSky: '#ffe4c4', hemiGround: '#9a7048' }),
  sunDir: v3(0.42, 0.62, 0.66), sunI: qn('sun', 2.5), hemiI: qn('hemi', 0.75), amb: 0.12, envI: 0.45, bounce: 0.35, exposure: qn('ex', 0.9),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.14), contrast: qn('con', 1.07), clarity: qn('cla', 0.22), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const INSIDE = { ...BASE, sunI: qn('isun', 2.9), hemiI: 0.55, amb: 0.1, exposure: qn('iex', 1.0) };
const DUSKE = { ...BASE, ...P({ top: '#2a2f6a', horizon: '#ff9a62', haze: '#c88a8a', sunColor: '#ff9a58', hemiSky: '#b890a8', hemiGround: '#4a3438' }),
  sunDir: v3(-0.2, 0.16, 0.98), sunI: qn('dsun', 1.6), hemiI: 0.5, amb: 0.1, envI: 0.3, bounce: 0.25, exposure: qn('dex', 1.0), saturation: 1.12 };

// ---------------- rig helpers (the ep1014 / ep1016 set) ----------------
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
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
// a point in metres relative to the body: r = to its right, u = up, f = forward
const bpm = (c, r, u, f) => { const y = c.root.rotation.y; return c.root.position.clone().addScaledVector(rgt(y), r * S).addScaledVector(fwd(y), f * S).add(v3(0, u * S, 0)); };
const hipM = (c) => c.hipY * c.K / S;   // hip height in metres when standing
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.2; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.2; c.arms[0].rotation.x = -p * amp * 0.8; c.arms[1].rotation.x = p * amp * 0.8; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.9; }
function run(c, t, sp = 15, amp = 0.95) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.4; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.4; c.arms[0].rotation.x = -p * amp * 0.9; c.arms[1].rotation.x = p * amp * 0.9; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -1.1 * amp; c.torso.rotation.x = 0.18 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.5 + Math.abs(Math.cos(t * sp)) * 0.05 * c.J.thigh; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.07 + s; c.arms[1].rotation.z = -0.07 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
function sitOn(c, x, seatY, z, yaw, t, ph = 0) {   // on a bench: thighs flat, shins down, the seat under the hips
  place(c, x, 0, z, yaw); const k = c.K;
  for (const i of [0, 1]) { c.legs[i].rotation.x = -1.48; c.knee[i].rotation.x = 1.42; c.legs[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.06; }
  c.root.position.y = seatY * S + 0.03 * S - c.hipY * k;
  c.root.position.addScaledVector(fwd(yaw), -c.J.thigh * k * 0.62);
  idle(c, t, ph); c.root.updateMatrixWorld(true);
}
function face(c, name, t, o = {}) { if (!c.alti) return; c.setFace(name, { blink: o.closed ? true : blinkAt(t, o.ph ?? 0.3) }); }
// world position of a hand (the end of the forearm)
const handP = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.92, 0)); };
// put a prop in a hand: its +y along the forearm (or `dir`), rolled by `roll`
function holdIn(o, c, sd, dir = null, up = null) {
  const h = handP(c, sd); o.visible = true; o.position.copy(h);
  const e = c.elbow[sd].getWorldPosition(v3()); const d = dir ? dir.clone().normalize() : h.clone().sub(e).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d); o.quaternion.copy(q); if (up) o.rotateY(up);
}

// ---------------- the cast ----------------
const SHIRT = '#3f6aa6', PANTS = '#2b3e62';
const CAST = [
  { k: 'hero', av: 'farm_ep30_boy', h: 1.78, shirt: SHIRT, pants: PANTS, skin: '#e8b48c' },
  { k: 'g1', av: 'farm_prison_guard', h: 1.86, shirt: '#28324a', pants: '#1e2230' },
  { k: 'g2', av: 'farm_police_sergeant', h: 1.84, shirt: '#28324a', pants: '#1e2230' },
  ...['farm_marcus', 'farm_john', 'farm_noah', 'farm_omar', 'farm_daniel', 'farm_kai', 'farm_leo', 'farm_ethan', 'farm_jake', 'farm_finn'].map((av, i) => ({ k: 'p' + i, av, h: 1.7 + 0.14 * hash(i * 3.3), shirt: SHIRT, pants: PANTS })),
];
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };
function makeOne(sp, scene) {
  const c = makeCharacter({ avatar: sp.av, alti: sp.k === 'hero' || sp.k === 'p0' || sp.k === 'p3', caustic: false, scale: 1, ...(sp.skin ? { skin: sp.skin } : {}) }); scene.add(c.root); c.K = 1; c.alti = sp.k === 'hero' || sp.k === 'p0' || sp.k === 'p3';
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint(sp.shirt, 0.6, 0.5)); repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, tint(sp.pants, 0.6, 0.5));
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
  c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = sp.h / hgt; c.foot = bb.min.y;
  c.root.visible = false; c.sp = sp; return c;
}

// ---------------- word times (faster-whisper, video-farm assets/youtube/8h033m3Wfr4/analysis/words.json) ----------------
// key beats, seconds
const T = { lock: 1.2, burst: 3.26, stone: 4.2, bars: 5.7, cell: 7.18, saw: 8.08, cut: 10.08, steel: 10.38, snap: 11.96, dig: 12.6, build: 14.58, hallUp: 16.55,
  noTouch: 17.68, dig2: 19.6, block: 21.34, rush: 22.52, cage: 25.2, rifles: 27.72, gallery: 29.54, dinner: 30.88, knife: 32.3, gas: 33.1, gasBurst: 34.55,
  spoon: 35.32, climb: 37.44, bay: 39.48, boat: 42.52, keepIn: 44.54, cold: 46.12, jump: 48.3, dusk: 50.82, light: 51.8, city: 53.2, congrats: 55.0 };

// ---------------- the island's cliff spot (facing the city, +z) ----------------
let EDGE = null;   // { x, z, out: unit vector out to sea, side } in world metres, set in setup
const E = (along, out, y = 0) => v3(EDGE.x + EDGE.out.x * out + EDGE.side.x * along, y, EDGE.z + EDGE.out.z * out + EDGE.side.z * along);

// ---------------- the cast per beat ----------------
function cast(t) {
  const all = W.cast; all.forEach(rs);
  const H = W.c.hero, G1 = W.c.g1, G2 = W.c.g2, Pp = W.P;
  W.props.forEach((o) => { o.visible = false; });
  if (t < T.stone) {   // ---- the shed
    if (t < 2.82) {   // inside the doorway, then shut in (seen through the door gap only at the start)
      place(H, 0.15, 0, -0.1, 0.2); idle(H, t); face(H, 'skeptic', t);
      const gx = lerp(0.95, 1.05, ease(0, 0.5, t));
      place(G1, gx, 0, 1.35, -1.25 + 0.9 * ease(1.3, 1.7, t)); idle(G1, t, 1);
      if (t < 1.35) { const dh = W.O.door.localToWorld(v3(0.9, 1.15, 0.05)); arm(G1, R_(G1), t < 0.6 ? dh : W.O.lock.getWorldPosition(v3()).add(v3(0.05 * S, 0.02 * S, 0.12 * S)), v3(0, -1, 0)); }
      else { arm(G1, R_(G1), bpm(G1, -0.05, 1.05, 0.22), v3(0, -1, 0)); arm(G1, L_(G1), bpm(G1, 0.05, 1.02, 0.22), v3(0, -1, 0)); }   // hands clasped, proud
      if (t > 1.6) G1.neck.rotation.x = -0.12;
    } else {
      // the kick: the +x wall bursts at T.burst, he steps out over the boards
      const out = ease(T.burst + 0.15, 4.0, t);
      const hx = lerp(0.35, 2.05, out), hz = lerp(0.0, 0.35, out);
      place(H, hx, 0, hz, lerp(PI / 2, 0.35, ease(3.75, 4.05, t)));
      if (t < T.burst + 0.1) { const kk = pulse(2.95, T.burst - 0.02, T.burst + 0.05, T.burst + 0.3, t); H.legs[R_(H)].rotation.x = -1.35 * kk; H.knee[R_(H)].rotation.x = 0.25 * kk; H.torso.rotation.x = -0.22 * kk; H.arms[0].rotation.z = 0.5 * kk; H.arms[1].rotation.z = -0.5 * kk; }
      else if (out > 0 && out < 1) walk(H, t, 8.5, 0.5); else idle(H, t);
      face(H, t > 3.62 ? 'trolle' : 'angry', t);
      const jump = ease(T.burst, T.burst + 0.25, t);
      place(G1, 1.15 - 0.35 * jump, 0, 1.45 + 0.2 * jump, -0.35 - 0.5 * jump); idle(G1, t, 1);
      G1.arms[0].rotation.z = 1.1 * jump * (G1.leftSide === 0 ? 1 : -1); G1.arms[1].rotation.z = -1.1 * jump * (G1.leftSide === 0 ? 1 : -1); G1.torso.rotation.x = -0.15 * jump; G1.neck.rotation.y = 0.5 * jump;
    }
    return;
  }
  if (t < T.build) {   // ---- the stone cell
    if (t < T.dig) {
      const atWin = ease(5.95, 6.35, t);
      const z = lerp(0.1, 0.56, atWin); place(H, 0, 0, z, 0); idle(H, t);
      if (t < T.bars) { H.neck.rotation.x = -0.35 * Math.sin(clamp((t - 4.25) / 1.3) * PI); H.neck.rotation.y = 0.5 * Math.sin(t * 2.3); face(H, 'surprised', t); }
      const wz = CELL.d / 2 - CELL.t / 2 - 0.035, gripY = 1.42;
      if (t > 6.2 && t < T.saw + 0.7) { arm(H, L_(H), M(0.3, gripY, wz), v3(1, -1, 0), atWin); arm(H, R_(H), M(-0.3, gripY - 0.03, wz), v3(-1, -1, 0), atWin); face(H, t > T.cell ? 'focused' : 'angry', t); }
      if (t >= T.saw + 0.7 && t < T.dig - 0.1) {   // saw the bar: left hand grips, the blade in the right goes back and forth
        arm(H, L_(H), M(0.29, 1.45, wz - 0.02), v3(1, -1, 0));
        const sawOn = (t > 8.85 && t < T.cut) || (t > 10.95 && t < T.snap);
        const sx = sawOn ? 0.05 * Math.sin(t * 26) : 0;
        const bar = t < T.steel ? -0.09 : -0.06, by = t < T.steel ? 1.38 : 1.5;
        arm(H, R_(H), M(bar - 0.1 + sx, by - 0.02, wz - 0.07), v3(-1, -1, 0));
        const bl = W.blade; holdIn(bl, H, R_(H), v3(1, 0, 0)); bl.rotation.set(0, 0, 0); bl.position.copy(handP(H, R_(H)));
        bl.userData.tip.visible = t < T.snap;
        face(H, t > T.snap ? 'shocked' : t > T.cut && t < T.steel ? 'smirk' : t > T.steel && t < 10.95 ? 'surprised' : 'focused', t);
      }
    } else {   // dig out the back: crawl out through the hole, then up on the knees
      const k = ease(13.3, 14.35, t), z = lerp(-0.55, -2.15, k);
      place(H, 0.12, 0.2, z, PI); H.root.rotation.x = 1.38; H.root.position.y = 0.16 * S;
      const p = Math.sin(t * 9);
      H.arms[0].rotation.x = -2.7 + 0.45 * p; H.arms[1].rotation.x = -2.7 - 0.45 * p; H.legs[0].rotation.x = 0.25 * p; H.legs[1].rotation.x = -0.25 * p; H.knee[0].rotation.x = 0.6 + 0.3 * p; H.knee[1].rotation.x = 0.6 - 0.3 * p;
      H.neck.rotation.x = -0.9;
      if (t > 14.2) { const up = ease(14.2, 14.55, t); H.root.rotation.x = lerp(1.38, 0.35, up); H.root.position.y = lerp(0.16, 0.42, up) * S; H.knee[0].rotation.x = H.knee[1].rotation.x = lerp(0.6, 1.5, up); H.legs[0].rotation.x = H.legs[1].rotation.x = lerp(0, -0.6, up); H.neck.rotation.x = lerp(-0.9, -0.2, up); }
      face(H, 'smug', t);
    }
    return;
  }
  if (t < T.dinner) {   // ---- the cell block
    const cellPos = (side, i, tier = 0) => ({ x: BX - BLK.n * BLK.cw / 2 + BLK.cw / 2 + i * BLK.cw, y: tier * BLK.ch + 0.14, z: side * BLK.cd / 2 });
    const inCell = (c, side, i, tier, dx, dz, ph) => { const p = cellPos(side, i, tier); place(c, p.x + dx, p.y, p.z + dz, side > 0 ? 0 : PI); idle(c, t, ph); };
    if (t < T.rush) {
      // prisoners in their cells (the aerial and the interior)
      const fill = [[1, 0, 0], [1, 3, 0], [1, 5, 0], [-1, 1, 0], [-1, 4, 0], [1, 1, 1], [1, 4, 1], [-1, 0, 1], [-1, 3, 1], [-1, 5, 1]];
      fill.forEach(([sd, i, tr], k) => { const ci = W.B.cells.find((c) => c.side === sd && c.i === i && c.tier === tr); if (ci && ci.g.visible) { inCell(Pp[k], sd, i, tr, (hash(k) - 0.5) * 0.6, sd * 0.55, k); Pp[k].root.position.y = ci.g.position.y * S + 0.14 * S; } });
      if (t < T.dig2) { const ci = W.B.cells.find((c) => c.side === 1 && c.i === 2 && c.tier === 0); if (ci.g.visible) { inCell(H, 1, 2, 0, 0.1, 0.5, 9); H.root.position.y = ci.g.position.y * S + 0.14 * S; face(H, 'skeptic', t); } }
      else if (t < T.block) {   // he comes up through the floor of the cell behind his own (side -1, i 2)
        Pp[3].root.visible = false;
        const p = cellPos(-1, 2, 0), up = ease(19.75, 20.55, t);
        place(H, p.x - 0.25, lerp(-1.5, 0.14, up), p.z + 0.15, PI * 0.85);
        for (const i of [0, 1]) { H.arms[i].rotation.x = lerp(-2.6, -0.2, up); }
        if (up > 0.9) idle(H, t);
        H.neck.rotation.y = up > 0.95 ? 0.7 * Math.sin((t - 20.6) * 3) : 0; face(H, t > 20.6 ? 'shocked' : 'focused', t);
        // the neighbour on his bunk watches (troll face)
        const n = Pp[3]; sitOn(n, p.x + BLK.cw / 2 - 0.5, 0.68, p.z + 0.35, -PI / 2, t, 2); face(n, t > 20.55 ? 'trolle' : 'skeptic', t);
      } else { inCell(H, 1, 2, 0, 0.1, 0.5, 9); face(H, 'skeptic', t); }
      return;
    }
    // the rush, the cage, the rifles: guards at the end wall, the crowd from the block's end
    const gy = W.galY(t) / 1;
    for (const [c, zz, ph] of [[G1, -0.75, 1], [G2, 0.75, 2]]) {
      place(c, BX + GAL.x + 0.5, gy + 0.06, zz, -PI / 2); idle(c, t, ph);
      const panic = ease(24.3, 24.6, t) * (1 - ease(25.8, 26.2, t));
      if (panic > 0) { arm(c, R_(c), bpm(c, 0.35, 1.75, 0.35), v3(1, 0, 0), panic); arm(c, L_(c), bpm(c, -0.35, 1.75, 0.35), v3(-1, 0, 0), panic); c.torso.rotation.x = -0.12 * panic; }
      if (t > T.rifles) {   // rifles up, aimed down at the crowd
        const up = ease(T.rifles + 0.05, T.rifles + 0.45, t), rf = c === G1 ? W.rifle1 : W.rifle2;
        const aim = bpm(c, 0.05, 1.32, 0.75).add(v3(0, -0.45 * S * up, 0));
        arm(c, R_(c), bpm(c, 0.18, 1.32, 0.12), v3(1, -1, 0), up); arm(c, L_(c), bpm(c, -0.02, 1.28, 0.48).add(v3(0, -0.18 * S * up, 0)), v3(-1, -1, 0), up);
        rf.visible = true; rf.position.copy(bpm(c, 0.08, 1.33, 0.25)); rf.lookAt(aim); rf.scale.setScalar(S);
      }
    }
    const crowd = Pp.slice(0, 10);
    crowd.forEach((c, k) => {
      const row = k % 5, col = Math.floor(k / 5);
      const x0 = BX + 1.5 + row * 1.3 + hash(k) * 0.4, z0 = 5.4 + col * 1.5 + (hash(k * 2) - 0.5) * 0.4;
      const x1 = BX + 10.9 - col * 1.25 - hash(k * 5) * 0.2, z1 = -3.9 + row * 1.95 + (hash(k * 3) - 0.5) * 0.3;
      const go = ease(23.0 + hash(k * 7) * 0.4, 25.0 + hash(k) * 0.3, t), xm = BX + 8.6 + col * 0.5;
      const px = go < 0.5 ? lerp(x0, xm, go * 2) : lerp(xm, x1, go * 2 - 1), pz = go < 0.5 ? lerp(z0, 4.6 + col * 0.9, go * 2) : lerp(4.6 + col * 0.9, z1, go * 2 - 1);
      const hd = go < 0.5 ? Math.atan2(xm - x0, 4.6 + col * 0.9 - z0) : Math.atan2(x1 - xm, z1 - 4.6 - col * 0.9);
      place(c, px, 0, pz, go >= 1 ? PI / 2 : hd);
      if (go > 0 && go < 1) run(c, t + k * 0.37, 13.5, 0.85); else idle(c, t, k);
      if (t > 25.6) {   // reaching up at the cage (and jumping)
        c.root.rotation.y = Math.atan2(BX + GAL.x - c.root.position.x / S, -c.root.position.z / S * 0.3); c.root.updateMatrixWorld(true);
        const r = ease(25.6 + hash(k) * 0.4, 26.1 + hash(k) * 0.4, t), j = Math.max(0, Math.sin((t + hash(k * 3)) * 6.5)) * 0.18 * r;
        c.root.position.y = j * S; c.root.updateMatrixWorld(true);
        arm(c, R_(c), bpm(c, 0.25, 2.2 + 0.1 * Math.sin(t * 5 + k), 0.35), v3(1, 0, 0), r); if (k % 2) arm(c, L_(c), bpm(c, -0.25, 2.15, 0.3), v3(-1, 0, 0), r);
      }
    });
    return;
  }
  if (t < T.climb) {   // ---- the dining hall
    const seats = [];
    for (const [tx, tz] of [[-5, -2.6], [0, -2.6], [5, -2.6], [-5, 1.6], [0, 1.6], [5, 1.6]]) for (const s of [-1, 1]) for (const sx of [-0.9, 0.9]) seats.push([DX + tx + sx, tz + s * 0.75, s > 0 ? PI : 0]);
    const use = [[4, 3], [5, 0], [6, 1], [7, 2], [12, 4], [13, 5], [14, 6], [15, 7], [16, 8], [17, 9], [0, 'hero']];
    if (t < T.spoon) {
      for (const [si, who] of use) {
        const c = who === 'hero' ? H : Pp[who], [x, z, yaw] = seats[si]; sitOn(c, x, 0.48, z, yaw, t, si);
        const raise = ease(T.knife - 0.55 + hash(si) * 0.35, T.knife - 0.15 + hash(si) * 0.35, t), kn = W.knives[si % W.knives.length];
        arm(c, L_(c), bpm(c, -0.2, 0.84, 0.42), v3(-1, -1, 0));
        arm(c, R_(c), bpm(c, 0.28, lerp(0.86, 1.85, raise) + 0.05 * Math.sin(t * 4 + si), lerp(0.42, 0.2, raise)), v3(1, 0, 0));
        if (t > T.knife - 1.2) { holdIn(kn, c, R_(c), v3(0.1, 1, 0.15)); kn.scale.setScalar(S); kn.position.copy(handP(c, R_(c))); }
        if (t > T.gas) { const look = ease(T.gas + 0.3, T.gas + 0.7, t); c.neck.rotation.x = -0.7 * look; }
        if (c.alti) face(c, who === 3 && t > T.knife ? 'trolle' : t > T.gasBurst ? 'scared' : 'neutral', t, { ph: si * 0.3 });
      }
    } else {   // the spoon count: a guard at the board, the escapee slips past behind
      place(G1, DX + DIN.x0 + 1.25, 0, -3.3, -PI / 2 - 0.2); idle(G1, t, 1);
      const k = clamp((t - 35.5) / 1.6), sp = W.D.spoons[Math.min(23, Math.floor(k * 24))];
      if (t < 37.0) arm(G1, R_(G1), sp.getWorldPosition(v3()).add(v3(0.12 * S, 0, 0)), v3(0, -1, 0)); else arm(G1, R_(G1), W.D.redSlot.getWorldPosition(v3()).add(v3(0.12 * S, 0, 0)), v3(0, -1, 0));
      G1.neck.rotation.x = -0.1;
      const hx = lerp(DX - 3.0, DX - 6.6, ease(35.4, 37.4, t)); place(H, hx, 0, -0.6, -PI / 2 - 0.25); walk(H, t, 7, 0.4); face(H, 'nervous', t); H.neck.rotation.y = -0.6;
      for (const [si, who] of use.slice(0, 8)) { const c = Pp[who]; const [x, z, yaw] = seats[si]; sitOn(c, x, 0.48, z, yaw, t, si); }
    }
    return;
  }
  if (t < T.bay) {   // ---- the wall climb
    const k = ease(37.6, 38.75, t);
    if (t < 38.85) {
      place(H, BX + 2, 0, WALLZ + 0.55, PI);
      const y = lerp(0, 2.35, k); H.root.position.y = y * S; H.root.updateMatrixWorld(true);
      const top = 3.5, p = Math.sin(t * 9);
      arm(H, R_(H), M(BX + 2 + 0.25, top + 0.05 * Math.max(0, p), WALLZ + 0.25), v3(1, 0, 1)); arm(H, L_(H), M(BX + 2 - 0.25, top + 0.05 * Math.max(0, -p), WALLZ + 0.25), v3(-1, 0, 1));
      H.legs[0].rotation.x = -0.6 - 0.5 * Math.max(0, p); H.legs[1].rotation.x = -0.6 - 0.5 * Math.max(0, -p); H.knee[0].rotation.x = 1.0; H.knee[1].rotation.x = 1.0;
      H.root.rotation.x = 0.12;
      face(H, 'focused', t);
    } else {   // over the top, running away into the field
      const r = ease(38.85, 39.48, t); place(H, BX + 2 - 0.3 * r, 0, WALLZ - 1.2 - 3.6 * r, PI + 0.05); run(H, t, 14, 0.9); face(H, 'happy', t);
    }
    return;
  }
  // ---- the island
  if (t < T.dusk) {
    if (t < T.keepIn) return;
    const a = E(0.3, -1.0), yaw = Math.atan2(EDGE.out.x, EDGE.out.z);
    if (t < T.jump) {
      place(H, a.x, 0, a.z, yaw); idle(H, t);
      H.neck.rotation.x = 0.55;   // looks down at the water
      if (t > T.cold) {   // shivering, arms wrapped round
        const sh = 0.035 * Math.sin(t * 38);
        arm(H, R_(H), bpm(H, -0.12, 1.22 + sh * 0.5, 0.2), v3(1, 0, 0)); arm(H, L_(H), bpm(H, 0.12, 1.2 - sh * 0.5, 0.22), v3(-1, 0, 0)); H.torso.rotation.z = sh; H.neck.rotation.x = 0.2;
        face(H, 'scared', t);
      } else face(H, 'sad', t);
      if (t > 47.15) {   // picks up the plank, holds it over his head
        const up = ease(47.2, 47.9, t); H.torso.rotation.x = 0.6 * pulse(47.2, 47.45, 47.55, 47.9, t);
        const L = bpm(H, -0.45, lerp(0.4, 2.15, up), 0.12), R = bpm(H, 0.45, lerp(0.4, 2.15, up), 0.12);
        arm(H, R_(H), R, v3(1, 0, 0)); arm(H, L_(H), L, v3(-1, 0, 0));
        W.plankH.visible = true; W.plankH.position.copy(L.clone().add(R).multiplyScalar(0.5)).add(v3(0, 0.04 * S, 0)); W.plankH.rotation.set(0, yaw, 0); W.plankH.scale.setScalar(S);
        face(H, 'focused', t);
      }
    } else {   // the jump, the splash, the current drags him away
      const fall = clamp((t - 48.35) / 0.85), out = lerp(-1.0, 7.8, easeOut(clamp((t - 48.3) / 0.8)));
      const drag = Math.max(0, t - 49.2), yy = lerp(0, SEA_Y - 1.05, easeIn(fall)) + 0.9 * Math.sin(Math.min(1, fall * 1.6) * PI);
      const p = E(0.3 + drag * drag * 1.6 + drag * 2.5, out + drag * 6.5);
      place(H, p.x, Math.max(yy, SEA_Y - 1.05), p.z, yaw + drag * 0.6);
      const L = bpm(H, -0.45, 2.15, 0.1), R = bpm(H, 0.45, 2.15, 0.1); arm(H, R_(H), R, v3(1, 0, 0)); arm(H, L_(H), L, v3(-1, 0, 0));
      if (fall < 1) { H.legs[0].rotation.x = -0.4; H.knee[0].rotation.x = 0.9; } else { H.legs[0].rotation.x = 0.4 * Math.sin(t * 8); H.legs[1].rotation.x = -0.4 * Math.sin(t * 8); }
      W.plankH.visible = true; W.plankH.position.copy(L.clone().add(R).multiplyScalar(0.5)).add(v3(0, 0.04 * S, 0)); W.plankH.rotation.set(0.25 * Math.sin(t * 3), yaw + drag * 0.6, 0.2 * Math.sin(t * 2.3)); W.plankH.scale.setScalar(S);
      face(H, t > 49.25 ? 'terrified' : 'scream', t);
    }
    return;
  }
  // dusk: the metal detector, the searchlight, the city view
  if (t < T.light) {
    const d = W.I.detector.getWorldPosition(v3()).divideScalar(S);
    const k = ease(50.85, 51.75, t); place(H, d.x, 0, d.z - 1.3 + 2.3 * k, 0); walk(H, t, 7, 0.45); face(H, 'nervous', t);
    place(G1, d.x + 1.35, 0, d.z + 0.6, -PI / 2 - 0.4); idle(G1, t, 1); arm(G1, R_(G1), bpm(G1, -0.05, 1.05, 0.22), v3(0, -1, 0)); arm(G1, L_(G1), bpm(G1, 0.05, 1.02, 0.22), v3(0, -1, 0));
    return;
  }
  if (t >= T.city && t < T.congrats) {
    const a = E(0.1, -1.05), yaw = Math.atan2(EDGE.out.x, EDGE.out.z); place(H, a.x, 0, a.z, yaw); idle(H, t);
    const hb = E(0.1, -0.62); arm(H, R_(H), M(hb.x + EDGE.side.x * 0.22, 1.5, hb.z + EDGE.side.z * 0.22), v3(1, 0, 0)); arm(H, L_(H), M(hb.x - EDGE.side.x * 0.22, 1.45, hb.z - EDGE.side.z * 0.22), v3(-1, 0, 0));
    H.neck.rotation.x = -0.05; face(H, 'sad', t);
  }
}

// ---------------- sets per beat ----------------
function sets(t) {
  const O = W.O, B = W.B, D = W.D, I = W.I;
  // the shed and its flying boards
  O.shed.visible = t < T.stone;
  O.door.rotation.y = -1.3 * (1 - ease(0.3, 0.8, t));
  O.lock.position.y = (1.02 + 0.0 * ease(0.95, 1.12, t)); O.shackle.position.y = lerp(0.04, 0.01, ease(0.95, 1.12, t));
  for (const b of O.flyB) {
    const dt = Math.max(0, t - T.burst - b.s * 0.03);
    if (dt <= 0) { b.g.position.set(A.SHED.w / 2, A.SHED.h / 2, b.z); b.g.rotation.set(0, 0, 0); continue; }
    const vx = 2.6 + 1.6 * b.s, vy = 1.4 + 1.8 * hash(b.s * 9), vz = (b.z) * 1.2 + (hash(b.s * 5) - 0.5) * 1.6;
    const land = (vy + Math.sqrt(vy * vy + 2 * 9.8 * (A.SHED.h / 2 - 0.03))) / 9.8, tt = Math.min(dt, land);
    const x = A.SHED.w / 2 + vx * tt * (dt > land ? 1 : 1) + (dt > land ? 0.4 * (1 - Math.exp(-(dt - land) * 4)) : 0), y = A.SHED.h / 2 + vy * tt - 4.9 * tt * tt, z = b.z + vz * tt;
    b.g.position.set(x, dt > land ? 0.03 : y, z); b.g.rotation.set(dt > land ? 0 : 3 * tt * (b.s - 0.5), (b.s - 0.5) * 1.2 * Math.min(1, dt * 2), dt > land ? PI / 2 : -(2.4 + b.s) * tt);
  }
  // the stone cell
  O.cell.visible = t >= T.stone && t < T.build;
  for (const b of O.blocks) {
    const at = 4.25 + b.order / 7.0 * 1.15, k = clamp((t - at) / 0.13);
    b.m.visible = t >= at; b.m.position.copy(b.p0); b.m.position.y += (1 - easeIn(k)) * 0.7; b.m.rotation.set(0, 0, 0);
  }
  for (const [n, b] of O.backOut.entries()) { const k = ease(13.0 + n * 0.08, 13.4 + n * 0.08, t); if (k > 0) { b.m.position.z = b.p0.z - 0.7 * k - (t > 13.5 ? 0 : 0); b.m.position.y = Math.max(0.2, b.p0.y - 0.25 * k); b.m.rotation.x = -0.5 * k; } }
  O.roof.visible = t > 5.45; O.roof.position.y = CELL.h + 0.11 + 1.2 * (1 - easeIn(clamp((t - 5.45) / 0.15)));
  const barsY = 1.1 * (1 - easeIn(clamp((t - 5.82) / 0.2)));
  O.iron.visible = t > 5.8 && t < T.steel; O.iron.position.y = barsY;
  O.ironCut.visible = O.iron.visible; { const k = Math.max(0, t - T.cut); O.ironCut.position.set(-0.09 - 0.1 * k, CELL.win.y0 + 0.17 - Math.min(1.3, 4.9 * k * k), CELL.d / 2 - CELL.t / 2 + 0.5 * Math.min(k, 0.6)); O.ironCut.rotation.set(2 * k, 0, 3 * k); }
  O.steel.visible = t >= T.steel; O.steel.position.y = 1.3 * (1 - easeIn(clamp((t - T.steel - 0.12) / 0.14)));
  // the cell block, the hall, the gallery
  const blockOn = t >= T.build && t < T.dinner;
  B.g.visible = blockOn;
  for (const c of B.cells) { const at = T.build + 0.15 + c.order * 0.75, k = clamp((t - at) / 0.3); c.g.visible = t >= at; c.g.position.copy(c.p0); c.g.position.y += (1 - easeIn(k)) * 7; }
  B.walkway.visible = t > 16.2; B.walkway.position.y = 4 * (1 - easeIn(clamp((t - 16.2) / 0.25)));
  { const k = ease(T.hallUp, 17.4, t); B.walls.forEach((w) => { w.scale.y = Math.max(0.001, k); w.visible = k > 0; }); }
  B.roof.visible = t >= T.noTouch; B.keys.visible = t >= T.noTouch;
  B.gallery.visible = t >= T.cage; B.gallery.position.set(GAL.x + 0.5, W.galY(t) - 0.06, 0);
  B.gallery.children.forEach((o, i) => { if (i > 0) o.position.y = (o.userData.y0 ??= o.position.y) + 2.6 * (1 - easeIn(clamp((t - T.cage - 0.05) / 0.3))); });
  W.hole.visible = t >= T.dig2 && t < T.block;
  // the dining hall
  D.g.visible = t >= T.dinner && t < T.climb;
  D.cans.forEach((c, i) => { const k = ease(T.gas + 0.25 + i * 0.12, T.gas + 0.65 + i * 0.12, t); c.userData.body.parent.children.forEach(() => {}); c.position.y = DIN.h - 1.3 * k; c.userData.wire.scale.y = 0.02 + 1.3 * k; c.userData.wire.position.y = 1.3 * k / 2 + 0.0; });
  D.redSlot.material.opacity = t > 36.35 ? 0.55 + 0.45 * Math.max(0, Math.sin((t - 36.35) * 12)) : 0;
  // the wall
  O.pwall.visible = (t >= T.build && t < T.dinner) || (t >= T.climb && t < T.bay);
  O.grass.visible = t < T.bay && !(t >= T.noTouch && t < T.climb);
  // the island
  const isl = t >= T.bay; I.g.visible = isl; W.sea.visible = isl; W.floes.visible = isl; W.city.visible = isl; W.boat.visible = isl && t < T.keepIn;
  const dk = t >= T.dusk ? 1 : 0;
  I.winMat.emissiveIntensity = 1.6 * dk;
  W.cityMats.forEach((m) => { m.emissiveIntensity = 0.32 * dk; m.color.set(dk ? '#5a5866' : '#ffffff'); });
  I.detStrips.forEach((s) => { s.material.color.set(t > 51.15 && t < T.light && Math.sin((t - 51.15) * 22) > -0.2 ? '#ff2a2a' : '#5a1010'); });
  I.detLamp.material.color.set(t > 51.15 ? (Math.sin(t * 20) > 0 ? '#ff4030' : '#601810') : '#401008');
  W.beam.visible = t >= T.light; W.beamLight.visible = W.beam.visible; W.beamLight.intensity = W.beam.visible ? 60 : 0;
  { const sw = t < T.city ? lerp(-0.7, 0.6, ease(T.light, T.city, t)) : 0.55 * Math.sin((t - T.city) * 0.9) + 0.1;
    W.lightHead.rotation.y = W.lightYaw0 + sw; W.lightHead.updateMatrixWorld(true); }
  { const bt = clamp((t - T.boat) / 2.2); W.boat.position.copy(E(-16 + 26 * bt, 16, SEA_Y)).multiplyScalar(S); W.boat.position.y = SEA_Y * S + 0.05 * Math.sin(t * 2) * S; W.boat.rotation.set(0.03 * Math.sin(t * 1.7), Math.atan2(EDGE.side.x, EDGE.side.z), 0.04 * Math.sin(t * 1.3)); }
  W.sea.material.color.set(dk ? '#16325a' : '#1d5378');
  W.sea.u.uT.value = t; W.sea.u.uZen.value.set(dk ? '#3a3f80' : '#5d8fd0'); W.sea.u.uHor.value.set(dk ? '#e8906a' : '#d8e8f4');
  W.sea.position.y = SEA_Y * S;
  W.fence.visible = t >= T.city;
  W.plankG.visible = isl && t < 47.2; if (W.plankG.visible) { const p = E(-0.9, -1.4); W.plankG.position.copy(M(p.x, 0.04, p.z)); W.plankG.rotation.y = Math.atan2(EDGE.out.x, EDGE.out.z) + 1.3; W.plankG.scale.setScalar(S); }
  W.tower.visible = isl;
}

// ---------------- effects (pure in t) ----------------
function effects(t, camPos) {
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = v3();
  // sparks: from the blade on the bar
  { const on = (t > 8.85 && t < T.cut) || (t > 10.95 && t < T.snap + 0.25), sp = W.sparks, n = sp.count; const src = M(t < T.steel ? -0.09 : -0.06, t < T.steel ? 1.38 : 1.5, CELL.d / 2 - CELL.t / 2 + 0.03);
    for (let i = 0; i < n; i++) { const life = 0.35, ph = (t * 3.1 + hash(i)) % 1, age = ph * life, burst = t > T.snap && t < T.snap + 0.25 ? 1.8 : 1;
      if (!on) { tm.makeScale(0, 0, 0); sp.setMatrixAt(i, tm); continue; }
      const vx = (hash(i * 3) - 0.5) * 2.4 * burst, vy = (0.6 + hash(i * 5) * 1.6) * burst, vz = (0.4 + hash(i * 7) * 1.2) * burst;
      const p = src.clone().add(v3(vx * age, vy * age - 4.9 * age * age, vz * age).multiplyScalar(S));
      const vel = v3(vx, vy - 9.8 * age, vz).normalize(); q.setFromUnitVectors(v3(0, 1, 0), vel);
      tm.compose(p, q, s3.set(0.006 * S, 0.05 * S * (1 - ph), 0.006 * S)); sp.setMatrixAt(i, tm); }
    sp.instanceMatrix.needsUpdate = true; sp.visible = on; }
  // the snapped blade tip flies off
  W.tipFly.visible = t > T.snap && t < T.snap + 0.6; if (W.tipFly.visible) { const k = t - T.snap; W.tipFly.position.copy(M(0.12 + 1.5 * k, 1.5 + 2.2 * k - 4.9 * k * k, CELL.d / 2 - CELL.t / 2 + 0.2 + 1.2 * k)); W.tipFly.rotation.set(9 * k, 7 * k, 0); }
  // smoke: tear gas (34.55 ->), the breath on the cliff, splash spray, dust from the burst and the dig
  const puffs = [];
  if (t > T.gasBurst && t < T.spoon) for (const [i, cn] of W.D.cans.entries()) { const cp = cn.getWorldPosition(v3()).add(v3(0, -0.55 * S, 0)); for (let k = 0; k < 42; k++) { const age = (t - T.gasBurst) - k * 0.012; if (age < 0) continue; const dir = v3(hash(k * 3 + i) - 0.5, -0.5 - hash(k * 5 + i) * 0.8, hash(k * 7 + i) - 0.5).normalize(); const d = (1 - Math.exp(-age * 1.3)) * (1.8 + 3.2 * hash(k + i * 9)); puffs.push({ p: cp.clone().addScaledVector(dir, d * S).add(v3(0, -0.5 * age * S, 0)), r: (0.5 + 1.3 * age) * (0.7 + 0.6 * hash(k)), a: 0.8 * clamp(age * 5), c: '#e6e4d2' }); } }
  if (t > 46.3 && t < 48.25) for (let k = 0; k < 4; k++) { const ph = ((t - 46.3) * 0.9 + k * 0.25) % 1; const hd = W.c.hero.head.getWorldPosition(v3()), f = fwd(W.c.hero.root.rotation.y); puffs.push({ p: hd.clone().addScaledVector(f, (0.15 + 0.35 * ph) * S).add(v3(0, (-0.02 + 0.08 * ph) * S, 0)), r: 0.07 + 0.2 * ph, a: 0.55 * (1 - ph), c: '#f4f8ff' }); }
  if (t > 49.15 && t < 50.82) { const age = t - 49.18, hp = W.c.hero.root.position.clone(); for (let k = 0; k < 22; k++) { const a = hash(k) * 2 * PI, v = 2 + 3 * hash(k * 3); const tt = age; const y = SEA_Y + Math.max(0, v * 1.2 * tt - 4.9 * tt * tt); puffs.push({ p: v3(hp.x / S + Math.cos(a) * v * 0.4 * tt * 1.5, y, hp.z / S + Math.sin(a) * v * 0.4 * tt * 1.5).multiplyScalar(S), r: 0.25 + 0.4 * tt, a: 0.85 * (1 - clamp(tt / 1.1)), c: '#ffffff' }); }
    for (let k = 0; k < 10; k++) { const ph = ((t - 49.2) * 1.3 + k * 0.1) % 1; const back = W.c.hero.root.position.clone().addScaledVector(EDGE.out3, -(0.4 + 2.4 * ph) * S); puffs.push({ p: back.add(v3((hash(k) - 0.5) * 0.8 * S, (SEA_Y + 0.05) * S - back.y, 0)), r: 0.35 + 0.3 * ph, a: 0.5 * (1 - ph), c: '#f4fbff' }); } }
  if (t > T.burst && t < T.stone) { const age = t - T.burst; for (let k = 0; k < 10; k++) puffs.push({ p: M(1.0 + age * (1 + hash(k) * 1.5), 0.15 + 0.6 * hash(k * 3) + 0.2 * age, -0.8 + 1.6 * hash(k * 5)), r: 0.2 + 0.5 * age, a: 0.45 * (1 - clamp(age / 0.9)), c: '#d6c6a8' }); }
  if (t > 13.05 && t < 14.0) { const age = t - 13.05; for (let k = 0; k < 8; k++) puffs.push({ p: M(-0.4 + 0.9 * hash(k), 0.15 + 0.3 * hash(k * 3), -1.4 - age * 0.6 * hash(k * 2)), r: 0.18 + 0.4 * age, a: 0.4 * (1 - clamp(age / 0.9)), c: '#c8bfae' }); }
  if (t > 19.75 && t < 20.9) { const age = t - 19.75, p = W.hole.position.clone(); for (let k = 0; k < 8; k++) puffs.push({ p: p.clone().add(v3((hash(k) - 0.5) * 0.9 * S, (0.1 + 0.5 * hash(k * 3) * age) * S, (hash(k * 5) - 0.5) * 0.9 * S)), r: 0.15 + 0.35 * age, a: 0.4 * (1 - clamp(age / 1.1)), c: '#cfc6b6' }); }
  W.puffs.forEach((sp, i) => { const p = puffs[i]; if (!p) { sp.visible = false; return; } sp.visible = true; sp.position.copy(p.p); sp.scale.setScalar(p.r * S); sp.material.opacity = p.a; sp.material.color.set(p.c); });
  // the current: foam streaks dragging out to sea
  { const on = t > 47.0 && t < T.dusk, fl = W.foam; for (let i = 0; i < fl.count; i++) { if (!on) { tm.makeScale(0, 0, 0); fl.setMatrixAt(i, tm); continue; } const ph = (t * 0.35 + hash(i)) % 1; const p = E((hash(i * 3) - 0.5) * 24 + ph * 18, 2 + hash(i * 5) * 26 + ph * 10, SEA_Y + 0.03); q.setFromAxisAngle(v3(0, 1, 0), Math.atan2(EDGE.side.x + EDGE.out.x * 0.7, EDGE.side.z + EDGE.out.z * 0.7)); tm.compose(p.multiplyScalar(S), q, s3.set((0.5 + 0.6 * hash(i * 9)) * S * Math.sin(ph * PI), 1, (1.6 + 2 * hash(i)) * S * Math.sin(ph * PI))); fl.setMatrixAt(i, tm); } fl.instanceMatrix.needsUpdate = true; }
  // ice floes drift on the bay
  { const f = W.floes; for (let i = 0; i < f.count; i++) { const a = hash(i * 1.3) * 2 * PI, r = 62 + Math.pow(hash(i * 2.7), 0.7) * 380; const dx = 0.6 * t * (0.5 + hash(i)), x = IX + Math.cos(a) * r * 1.2 + dx, z = IZ + Math.sin(a) * r; const s = 1.2 + 4.5 * hash(i * 4.1); q.setFromAxisAngle(v3(0, 1, 0), hash(i * 6) * 6 + 0.05 * t); tm.compose(M(x, SEA_Y + 0.06 + 0.04 * Math.sin(t * 1.5 + i), z), q, s3.set(s * S, 1, s * S * (0.6 + 0.4 * hash(i * 8)))); f.setMatrixAt(i, tm); } f.instanceMatrix.needsUpdate = true; }
  // dust in the hall's sunbeams
  { const d = W.dust, on = t >= T.noTouch && t < T.climb, base = t < T.dinner ? M(BX, 0, 0) : M(DX, 0, 0); for (let i = 0; i < d.count; i++) { if (!on) { tm.makeScale(0, 0, 0); d.setMatrixAt(i, tm); continue; } const x = -12 + 24 * hash(i * 1.3) + 0.2 * Math.sin(t * 0.3 + i), y = 0.3 + 8 * ((hash(i * 2.1) + t * 0.008 * (0.5 + hash(i))) % 1), z = -8 + 16 * hash(i * 3.7) + 0.2 * Math.cos(t * 0.25 + i * 2), s = 0.008 + 0.01 * hash(i * 5); tm.compose(base.clone().add(M(x, y, z)), q.identity(), s3.set(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, tm); } d.instanceMatrix.needsUpdate = true; }
  void camPos;
}

// ---------------- the shots (metres, world) ----------------
const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const toM = (p) => [p.x / S, p.y / S, p.z / S];
const heroHead = () => { const c = W.c.hero; c.root.updateMatrixWorld(true); return toM(c.head.getWorldPosition(v3())); };
const SHOTS = [
  ['door', 0, 1.44, (u) => ({ pos: L3([0.05, 1.5, 4.6], [0.1, 1.45, 4.1], u), look: [0.2, 1.1, 0.6], fov: 48 })],
  ['jail', 1.44, 2.82, (u) => ({ pos: L3([0.4, 1.35, 5.3], [0.5, 1.4, 4.8], u), look: [0.55, 1.2, 0.8], fov: 50 })],
  ['kick', 2.82, 4.2, (u) => ({ pos: L3([4.6, 1.5, 4.0], [4.3, 1.45, 3.6], u), look: [1.6, 1.1, 0.4], fov: 54 })],
  ['stone', 4.2, 5.7, (u) => ({ pos: L3([3.2, 2.9, 4.6], [2.9, 2.6, 4.2], u), look: [0, 1.15, 0.2], fov: 50 })],
  ['bars', 5.7, 7.18, (u) => ({ pos: L3([0.45, 1.5, 3.6], [0.3, 1.52, 3.1], u), look: [0, 1.55, 0.9], fov: 50 })],
  ['cell', 7.18, 8.08, (u) => ({ pos: L3([5.2, 2.6, 6.2], [4.9, 2.55, 5.8], u), look: [0, 1.25, 0], fov: 46 })],
  ['saw', 8.08, 10.38, (u) => ({ pos: L3([-0.85, 1.55, 3.0], [-0.65, 1.55, 2.7], u), look: [-0.05, 1.55, 1.0], fov: 46 })],
  ['steel', 10.38, 12.6, (u) => ({ pos: L3([0.7, 1.6, 3.0], [0.55, 1.58, 2.7], u), look: [-0.05, 1.58, 1.0], fov: 46 })],
  ['dig', 12.6, 14.58, (u) => ({ pos: L3([2.9, 1.2, -4.9], [2.6, 1.1, -4.6], u), look: [0.1, 0.55, -1.7], fov: 50 })],
  ['build', 14.58, 17.68, (u) => ({ pos: L3([BX + 20, 17, 22], [BX + 16, 21, 19], u), look: [BX + 0.5, 2.2, 0], fov: 46 })],
  ['notouch', 17.68, 19.6, (u) => ({ pos: L3([BX + 10.5, 2.4, 8.6], [BX + 7.5, 2.5, 8.8], u), look: [BX - 2, 2.6, 1.0], fov: 60 })],
  ['dig2', 19.6, 21.34, (u) => { const x = BX - BLK.n * BLK.cw / 2 + BLK.cw / 2 + 2 * BLK.cw; return { pos: L3([x + 0.55, 1.6, -3.5], [x + 0.5, 1.55, -3.3], u), look: [x + 0.1, 0.75, -1.0], fov: 58 }; }],
  ['block', 21.34, 22.52, (u) => ({ pos: L3([BX - 12.5, 7.5, 9.0], [BX - 12, 7.2, 8.4], u), look: [BX + 0.5, 2.6, 0], fov: 52 })],
  ['rush', 22.52, 25.2, (u) => ({ pos: L3([BX - 1.5, 2.6, 8.6], [BX + 2.5, 2.8, 8.9], u), look: L3([BX + 9, 1.2, 1.5], [BX + 12, 1.4, 0], u), fov: 58 })],
  ['cage', 25.2, 27.72, (u) => ({ pos: L3([BX + 4.0, 1.4, 6.6], [BX + 4.6, 1.6, 6.0], u), look: L3([BX + 12, 2.4, 0], [BX + 12.2, 5.6, 0], u), fov: 58 })],
  ['rifles', 27.72, 29.54, (u) => ({ pos: L3([BX + 7.6, 2.4, 6.8], [BX + 7.9, 2.6, 6.2], u), look: [BX + 11.8, 5.6, 0], fov: 60 })],
  ['gallery', 29.54, 30.88, (u) => ({ pos: L3([BX + 5.5, 5.4, 8.2], [BX + 6.0, 5.6, 7.8], u), look: [BX + 12.6, 6.8, 0], fov: 52 })],
  ['dinner', 30.88, 33.1, (u) => ({ pos: L3([DX + 0.4, 2.3, 5.6], [DX + 0.2, 2.0, 4.6], u), look: [DX - 0.3, 1.0, -0.3], fov: 54 })],
  ['gas', 33.1, 35.32, (u) => ({ pos: L3([DX - 1.0, 1.7, 3.4], [DX - 1.2, 1.9, 3.2], u), look: L3([DX - 3.0, 4.2, -0.6], [DX - 3.0, 5.0, -0.6], u), fov: 62 })],
  ['spoon', 35.32, 37.44, (u) => ({ pos: L3([DX - 5.4, 1.75, -0.5], [DX - 5.8, 1.75, -0.9], u), look: [DX - 8.6, 1.55, -3.4], fov: 54 })],
  ['climb', 37.44, 39.48, (u, t) => (t < 38.85 ? { pos: L3([BX + 4.2, 1.6, WALLZ + 5.0], [BX + 4.0, 2.1, WALLZ + 4.4], u), look: [BX + 2, 2.6, WALLZ], fov: 52 } : { pos: [BX + 3.0, 4.6, WALLZ + 0.9], look: [BX + 1.7, 1.0, WALLZ - 4.0], fov: 52 })],
  ['bay', 39.48, 42.52, (u) => ({ pos: L3([IX + 95, 52, IZ + 110], [IX + 70, 38, IZ + 88], easeOut(u)), look: [IX, -2, IZ + 4], fov: 46 })],
  ['boat', 42.52, 44.54, (u) => { const a = E(-8, -3), b = toM(W.boat.position); return { pos: [a.x, 5.0 + 0.3 * u, a.z], look: [b[0], SEA_Y + 0.8, b[2]], fov: 46 }; }],
  ['keepin', 44.54, 46.12, (u) => { const p = E(3.2, 2.6), l = E(0.3, -0.6); return { pos: L3([p.x, 1.4, p.z], [p.x - EDGE.out.x * 0.3, 1.35, p.z - EDGE.out.z * 0.3], u), look: [l.x, 1.0, l.z], fov: 50 }; }],
  ['cold', 46.12, 48.3, (u) => { const p = E(2.0, 1.6), l = E(0.3, -1.0); return { pos: L3([p.x, 1.75, p.z], [p.x - EDGE.out.x * 0.2, 1.7, p.z - EDGE.out.z * 0.2], u), look: [l.x, 1.35, l.z], fov: 48 }; }],
  ['drag', 48.3, 50.82, (u, t) => { const p = E(-7, 4.5), h = toM(W.c.hero.root.position); return { pos: [p.x, 3.4, p.z], look: [h[0], Math.max(SEA_Y + 0.6, h[1] + 1.0), h[2]], fov: 52 }; }],
  ['detect', 50.82, 51.8, (u) => { const d = toM(W.I.detector.getWorldPosition(v3())); return { pos: L3([d[0] + 0.5, 1.55, d[2] + 3.6], [d[0] + 0.4, 1.5, d[2] + 3.2], u), look: [d[0], 1.25, d[2]], fov: 50 }; }],
  ['light', 51.8, 53.2, (u) => { const l = toM(W.lightHead.getWorldPosition(v3())), o = EDGE.out, sd = EDGE.side; return { pos: [l[0] - sd.x * 3.4 - o.x * 2.2, l[1] + 1.4, l[2] - sd.z * 3.4 - o.z * 2.2], look: [l[0] + o.x * 14, l[1] - 5, l[2] + o.z * 14], fov: 60 }; }],
  ['city', 53.2, 55.0, (u) => { const p = E(0.6, -3.4), l = E(0, 40); return { pos: L3([p.x, 1.75, p.z], [p.x + EDGE.out.x * 0.4, 1.72, p.z + EDGE.out.z * 0.4], u), look: [l.x, 2.5, l.z], fov: 50 }; }],
  ['congrats', 55.0, 99, (u) => ({ pos: L3([IX - 14, 46, IZ - 100], [IX - 10, 40, IZ - 86], easeOut(u)), look: [IX, -2, IZ + 40], fov: 50 })],
];
const SPAN = { build: 160, bay: 400, boat: 300, drag: 140, congrats: 400, block: 140, notouch: 120, rush: 100, cage: 100, rifles: 100, gallery: 100, dinner: 90, gas: 90, spoon: 60, cell: 40, light: 260, city: 200, climb: 60 };

function renderAt(t) {
  const sh0 = SHOTS.find((s) => t >= s[1] && t < s[2]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh0[1]) / (Math.min(sh0[2], ctx.dur) - sh0[1]));
  const indoor = (t >= T.noTouch && t < T.climb), dusk = t >= T.dusk;
  applyEnv(ctx, dusk ? DUSKE : indoor ? INSIDE : BASE);
  sets(t); cast(t);
  W.hallLights.forEach((l) => { l.visible = t >= T.noTouch && t < T.dinner; }); W.dinLights.forEach((l) => { l.visible = t >= T.dinner && t < T.climb; });
  W.duskLights.forEach((l) => { l.visible = dusk; });
  W.scene.updateMatrixWorld(true);
  const c = sh0[3](u, t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || 50; } }
  const sh = { name: sh0[0], pos: M(...pos), look: M(...look), fov };
  effects(t, sh.pos);
  // the rim light follows the shot: behind and above the subject, opposite the camera
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.6).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = dusk ? 1.2 : 0.75; }
  // colour vs mono: "This is a cell" / "This is a cell block" / "This is a gun gallery"
  const MONO = [[T.cell, T.saw, [W.O.cell, W.c.hero.root]], [T.block, T.rush, [W.B.g]], [T.gallery, T.dinner, [W.B.gallery, W.c.g1.root, W.c.g2.root, W.rifle1, W.rifle2]]];
  const mb = MONO.find(([a, b]) => t >= a && t < b);
  if (W.cm && !Q.get('nocm')) W.cm.set(mb ? { mono: 1, contrast: 1.15, tint: '#f0e2cc', tintAmt: 0.25, keepAmt: 1, keepSat: 1.12, only: mb[2], burst: null } : { mono: 0 });
  // action FX: impact frames (one clean frame each) on the burst and the snap; focus lines on the reveals
  let afx = {};
  if ((t >= T.burst && t < T.burst + 1 / 60) || (t >= T.snap && t < T.snap + 1 / 60)) afx = { impact: 1, focus: 1, cx: 0.5, cy: 0.5 };
  else if (t > T.burst && t < T.burst + 0.35) afx = { focus: 0.7 * (1 - smooth(T.burst + 0.15, T.burst + 0.35, t)), cx: 0.5, cy: 0.52 };
  else if (t > T.steel + 0.22 && t < T.steel + 0.55) afx = { focus: 0.6 * (1 - smooth(T.steel + 0.4, T.steel + 0.55, t)), cx: 0.5, cy: 0.42 };
  else if (t > 22.9 && t < 24.6) afx = { streak: 0.35, angle: 0.08 };
  else if (t > T.jump + 0.05 && t < T.jump + 0.6) afx = { streak: 0.45, angle: 1.45 };
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shadowSpan: SPAN[sh.name] ?? 26, shake: (t > T.burst && t < T.burst + 0.3 ? 1.2 : 0) + (t > T.steel + 0.22 && t < T.steel + 0.4 ? 0.8 : 0) + (t > 49.15 && t < 49.5 ? 1 : 0) });
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [...new Set(CAST.map((c) => c.av))] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 12000; camera.updateProjectionMatrix();
  // captions: mid-frame, two words, the spoken one coloured (the Short's style)
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #5cff5a; } #cap .pink { color: #ff5ad0; } #cap .yellow { color: #ffe23a; } #cap .red { color: #ff3b3b; } #cap .cyan { color: #4ff0ff; } #cap .purple { color: #c58bff; }'; document.head.appendChild(st);
    Object.assign(ctx.cap.style, { top: '880px', fontSize: '84px', webkitTextStroke: '18px #000', letterSpacing: '0px' }); }
  await loadAlti(['neutral', 'skeptic', 'angry', 'trolle', 'surprised', 'focused', 'smirk', 'shocked', 'smug', 'scared', 'nervous', 'happy', 'sad', 'terrified', 'scream']);
  const PFS = ['oak-tree-50ee7c', 'pine-tree-3ea075', 'broadleaf-oak-997c22', 'grass-tuft-62e90c', 'lookout-watchtower-f1a5ce', 'anti-aircraft-searchlight-ba3f07', 'small-fishing-boat-4ac0e3',
    'office-tower-1538cc', 'apartment-tower-ceadb5', 'glass-office-tower-948312', 'art-deco-setback-tower-b3a788', 'plank-bench-c46528', 'medium-rock-e08405'];
  await loadPF(PFS);
  // the sets
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  W.O = A.field(R); W.B = A.block(R); W.D = A.diner(R); W.I = A.island(R);
  W.galY = (t) => (t < T.cage + 0.55 ? 0 : lerp(0, GAL.y, ease(T.cage + 0.55, T.cage + 1.6, t)));
  // the hole in the cell floor (19.6 s): a dark pit with broken slab chunks round it
  { const x = BX - BLK.n * BLK.cw / 2 + BLK.cw / 2 + 2 * BLK.cw - 0.25, z = -BLK.cd / 2 + 0.15; const g = new THREE.Group(); g.position.copy(M(x, 0.145, z)); scene.add(g); W.hole = g;
    const pit = new THREE.Mesh(new THREE.CircleGeometry(0.42 * S, 20).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#14110e' })); pit.position.y = 0.004 * S; g.add(pit);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI + hash(k), r = (0.45 + 0.12 * hash(k * 3)) * S; const ch = new THREE.Mesh(new THREE.BoxGeometry(0.16 * S, 0.06 * S, 0.12 * S), new THREE.MeshStandardMaterial({ color: '#cfc7b6', roughness: 0.9 })); ch.position.set(Math.cos(a) * r, 0.03 * S, Math.sin(a) * r); ch.rotation.set(hash(k) * 0.6, a, hash(k * 2) * 0.5); ch.castShadow = true; g.add(ch); } }
  // field dressing: trees round the meadow, rocks, tufts
  for (let i = 0; i < 26; i++) { const a = hash(i * 2.3) * 2 * PI, r = 18 + 30 * hash(i * 4.1); const id = ['oak-tree-50ee7c', 'pine-tree-3ea075', 'broadleaf-oak-997c22'][i % 3]; scene.add(pf(id, { x: Math.cos(a) * r * S, z: Math.sin(a) * r * S - 8 * S, s: 0.9 + 0.5 * hash(i), ry: hash(i * 7) * 6 })); }
  for (let i = 0; i < 18; i++) { const a = hash(i * 3.9) * 2 * PI, r = 24 + 26 * hash(i * 5.1); scene.add(pf(['oak-tree-50ee7c', 'pine-tree-3ea075'][i % 2], { x: (BX + Math.cos(a) * r) * S, z: (WALLZ - 8 - Math.abs(Math.sin(a)) * r * 0.8) * S, s: 1 + 0.4 * hash(i), ry: hash(i) * 6 })); }
  for (let i = 0; i < 40; i++) { const a = hash(i * 5.7) * 2 * PI, r = 3 + 14 * hash(i * 1.9); scene.add(pf('grass-tuft-62e90c', { x: Math.cos(a) * r * S, z: Math.sin(a) * r * S, s: 1 + hash(i), ry: hash(i) * 6 })); }
  for (let i = 0; i < 6; i++) scene.add(pf('medium-rock-e08405', { x: (-8 + 16 * hash(i * 9)) * S, z: (-16 + 5 * hash(i * 3)) * S, s: 0.8 + 0.6 * hash(i), ry: hash(i) * 6 }));
  // the island: sea, floes, a watchtower, the searchlight on the prison roof, a fence on the cliff walk, the plank, the boat, the city
  W.sea = A.sea(scene);
  { const g = new THREE.CircleGeometry(1, 7); g.rotateX(-PI / 2); const f = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#f2f6fa', roughness: 0.6 }), 420); f.receiveShadow = true; f.frustumCulled = false; scene.add(f); W.floes = f; }
  { const N = W.I.pts.length; let best = 0; for (let i = 0; i < N; i++) if (W.I.pts[i][1] > W.I.pts[best][1]) best = i; const [px, pz] = W.I.pts[best], [ax, az] = W.I.pts[(best + 1) % N], [bx2, bz2] = W.I.pts[(best - 1 + N) % N];
    const side = v3(ax - bx2, 0, az - bz2).normalize(), out = v3(side.z, 0, -side.x); if (out.z < 0) out.negate();
    EDGE = { x: IX + px * 0.985, z: IZ + pz * 0.985, out, side: v3(-out.z, 0, out.x), out3: out.clone() }; }
  { const e = E(-9, -6); W.tower = pf('lookout-watchtower-f1a5ce', { x: e.x * S, z: e.z * S, s: 1.0, ry: 0.4 }); scene.add(W.tower); }
  { // the searchlight on the prison roof's front corner; a beam cone with a soft falloff, and a real spot light along it
    const base = M(IX - 6 + 14.5, 9.5, IZ - 4 + 6.2); const g = new THREE.Group(); g.position.copy(base); scene.add(g); W.light = g;
    const head = new THREE.Group(); head.position.set(0, 1.55 * S, 0); g.add(head);
    const sl = pf('anti-aircraft-searchlight-ba3f07', { s: 1.0, y: -1.55 * S }); head.add(sl); W.lightHead = head; W.lightYaw0 = Math.atan2(EDGE.out.x, EDGE.out.z);
    const bt = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,244,214,0.42)'); gr.addColorStop(0.6, 'rgba(255,236,200,0.08)'); gr.addColorStop(1, 'rgba(255,236,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); return c; })());
    const len = 120; const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * S, 12 * S, len * S, 32, 1, true), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, opacity: 0.55 }));
    cone.rotation.x = -PI / 2 - 0.12; cone.position.set(0, -len / 2 * S * Math.sin(0.12), len / 2 * S); cone.userData.noAO = true; cone.castShadow = false; head.add(cone); W.beam = cone;
    const sp = new THREE.SpotLight('#fff0d0', 60, 220 * S, 0.06, 0.5, 1.2); sp.position.set(0, 0, 0); head.add(sp); const tg = new THREE.Object3D(); tg.position.set(0, -12 * S, 100 * S); head.add(tg); sp.target = tg; W.beamLight = sp; }
  { const bars = new THREE.Group(); scene.add(bars); W.fence = bars; const iron = A.IRON();
    for (let k = -14; k <= 14; k++) { const p = E(k * 0.2, -0.62); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * S, 0.022 * S, 1.9 * S, 8), iron); b.position.copy(M(p.x, 0.95, p.z)); b.castShadow = true; bars.add(b); }
    for (const y of [0.15, 1.05, 1.85]) { const a = E(-2.9, -0.62), b = E(2.9, -0.62); const r = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 0.05 * S, 5.8 * S), iron); r.position.copy(M((a.x + b.x) / 2, y, (a.z + b.z) / 2)); r.rotation.y = Math.atan2(EDGE.side.x, EDGE.side.z); bars.add(r); }
    for (const k of [-3, 3]) { const p = E(k, -0.62); const post = new THREE.Mesh(new THREE.BoxGeometry(0.12 * S, 2.0 * S, 0.12 * S), iron); post.position.copy(M(p.x, 1.0, p.z)); bars.add(post); } }
  // the fence must not stand between him and the plank / the jump: it covers only the city-view stretch, just right of his jump spot
  W.plankG = A.plank(); scene.add(W.plankG); W.plankH = A.plank(); scene.add(W.plankH);
  W.boat = pf('small-fishing-boat-4ac0e3', { s: 1.2 }); scene.add(W.boat);
  { // the city across the bay, on the far shore in the cliff's facing direction
    const city = new THREE.Group(); scene.add(city); W.city = city; W.cityMats = [];
    const ids = ['office-tower-1538cc', 'apartment-tower-ceadb5', 'glass-office-tower-948312', 'art-deco-setback-tower-b3a788'];
    const c0 = E(0, 820);
    const shore = new THREE.Mesh(new THREE.BoxGeometry(1400 * S, 6 * S, 160 * S), new THREE.MeshStandardMaterial({ color: '#4a5040', roughness: 0.95 })); shore.position.copy(M(c0.x + EDGE.out.x * 80, SEA_Y + 1.5, c0.z + EDGE.out.z * 80)); shore.rotation.y = Math.atan2(EDGE.side.x, EDGE.side.z) + PI / 2; city.add(shore);
    for (let i = 0; i < 46; i++) { const along = (hash(i * 1.7) - 0.5) * 900, back = hash(i * 3.3) * 120; const p = E(along, 820 + back); const id = ids[i % 4]; const s = id.startsWith('art') ? 0.5 + 0.3 * hash(i) : 1.2 + 1.3 * hash(i * 5);
      const m = pf(id, { x: p.x * S, y: (SEA_Y + 4) * S, z: p.z * S, s, ry: hash(i) * 6 }); m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffb868'); o.material.emissiveIntensity = 0; W.cityMats.push(o.material); o.castShadow = false; } }); city.add(m); } }
  // the props held in hands
  W.blade = A.blade(); W.blade.scale.setScalar(S); scene.add(W.blade);
  W.tipFly = new THREE.Mesh(new THREE.BoxGeometry(0.1 * S, 0.025 * S, 0.006 * S), new THREE.MeshStandardMaterial({ color: '#dfe6ec', metalness: 1, roughness: 0.2 })); scene.add(W.tipFly);
  W.knives = []; for (let i = 0; i < 18; i++) { const k = A.knife(); scene.add(k); W.knives.push(k); }
  W.rifle1 = A.rifle(); W.rifle2 = A.rifle(); scene.add(W.rifle1, W.rifle2);
  W.props = [W.blade, ...W.knives, W.rifle1, W.rifle2, W.plankH];
  // effects
  { const g = new THREE.BoxGeometry(1, 1, 1); const sp = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffb84a', toneMapped: false }), 60); sp.frustumCulled = false; sp.userData.noAO = true; sp.castShadow = false; scene.add(sp); W.sparks = sp; }
  W.puffs = []; for (let i = 0; i < 260; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, opacity: 0.5 })); m.visible = false; m.userData.noAO = true; scene.add(m); W.puffs.push(m); }
  { const f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#eef8ff', map: softTex, transparent: true, opacity: 0.5, depthWrite: false }), 90); f.frustumCulled = false; f.userData.noAO = true; scene.add(f); W.foam = f; }
  { const n = 220, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6bc', transparent: true, opacity: 0.32, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  // lights: warm lamps in the hall and the dining hall, warm dusk window glow, a rim that follows the shot
  W.hallLights = []; for (const [x, z] of [[-9, -4.5], [-3, -4.5], [3, -4.5], [9, -4.5], [-9, 4.5], [-3, 4.5], [3, 4.5], [9, 4.5]]) { const l = new THREE.PointLight('#ffc07a', qn('hl', 22), 12 * S, 1.3); l.position.copy(M(BX + x, HALL.h - 1.2, z)); scene.add(l); W.hallLights.push(l); }
  { const l = new THREE.PointLight('#ffb870', qn('gl', 10), 8 * S, 1.4); l.position.copy(M(BX + 11, 8.5, 0)); scene.add(l); W.hallLights.push(l); }
  W.dinLights = []; for (const [x, z] of [[-6, 3.2], [0, 3.2], [6, 3.2], [-6, -3], [0, -3], [6, -3]]) { const l = new THREE.PointLight('#ffc07a', qn('dl', 14), 9 * S, 1.3); l.position.copy(M(DX + x, DIN.h - 0.6, z)); scene.add(l); W.dinLights.push(l); }
  W.duskLights = []; { const d = W.I.detector.getWorldPosition(v3()); const l = new THREE.PointLight('#ffb060', 10, 10 * S, 1.4); l.position.copy(d).add(M(0.8, 3.2, 1.8)); scene.add(l); W.duskLights.push(l); const l2 = new THREE.PointLight('#ff3a2a', 4, 3 * S, 1.6); l2.position.copy(d).add(M(0, 1.2, 0.3)); scene.add(l2); W.duskLights.push(l2);
    const e = E(0.2, -2.2); const l3 = new THREE.PointLight('#ffb070', 9, 9 * S, 1.4); l3.position.copy(M(e.x, 3.0, e.z)); scene.add(l3); W.duskLights.push(l3); }
  W.rimP = new THREE.DirectionalLight('#ffd6a8', 0.75); scene.add(W.rimP, W.rimP.target);
  // the cast
  W.cast = CAST.map((sp) => makeOne(sp, scene)); W.c = Object.fromEntries(W.cast.map((c) => [c.sp.k, c])); W.P = W.cast.filter((c) => /^p\d/.test(c.sp.k));
  W.fxA = installActionFX(ctx);
  W.cm = installColorMono(ctx);
  window.__ep1021 = { W, THREE, ctx, EDGE };
  return expose(ctx, renderAt, 3.9, {});
}
