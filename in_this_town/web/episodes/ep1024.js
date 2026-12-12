// ep1024 "What Happens If You Step on a Landmine?": a beat-for-beat remake of YouTube Short nV2ltzdiyBM (ZipStories, 22.70 s, 9:16)
// on its ORIGINAL audio, unchanged (tools/ep1024/mkep.py: two-word captions mid-frame, the spoken word coloured).
// 0 he steps on a buried mine (green glow) | 1.58 the cut-away: his boot on the pressure plate | 2.55 he unties the boot and steps out of it
// | 3.5 runs off barefoot, the boot left on the mine | 4.7 "Indian Bollywood movies": the hero run at the camera (troll face) | 6.2 real
// life: the foot lifts, the plate glows | 7.45 he runs | 8.5 BOOM (impact frame), thrown | 9.44 again on the mine: crouch, the dive |
// 11.0 prone | 11.9 the second mine under him: BOOM | 13.95 "stop moving": frozen on the mine | 15.5 warns a hiker off | 17.0 the phone,
// calls for help | 20.55 the foot lifts off | 21.15 he steps away | 21.9 BOOM, "your last".
// Metres; M() = 3.4 units a metre. Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { softTex } from '../engine/toaster769.js';
import { explosion } from '../engine/melon957.js';
import * as K from '../engine/vfxkit/index.js';

const S = 3.4, M = (x, y, z) => v3(x * S, y * S, z * S), PI = Math.PI;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1024', qn = (k, d) => +(Q.get(k) ?? d);
// warm light: an amber sun key low-ish from the front right, a warm sky fill, cream whites (memory threejs-no-ghosting-vivid)
const BASE = { ...DAY, ...P({ top: '#1f7fd8', horizon: '#bfe4ff', haze: '#e6dcc4', sunColor: '#ffc283', hemiSky: '#ffe2bc', hemiGround: '#a2764a' }),
  sunDir: v3(0.5, 0.58, 0.64), sunI: qn('sun', 2.6), hemiI: qn('hemi', 0.72), amb: 0.12, envI: 0.45, bounce: 0.35, exposure: qn('ex', 0.92),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.14), contrast: qn('con', 1.07), clarity: qn('cla', 0.22), fogNear: 60 * S, fogFar: 420 * S, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---------------- rig helpers (the ep1014 / ep1021 set) ----------------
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
const bpm = (c, r, u, f) => { const y = c.root.rotation.y; return c.root.position.clone().addScaledVector(rgt(y), r * S).addScaledVector(fwd(y), f * S).add(v3(0, u * S, 0)); };
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.2; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.2; c.arms[0].rotation.x = -p * amp * 0.8; c.arms[1].rotation.x = p * amp * 0.8; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.9; }
function run(c, t, sp = 15, amp = 0.95) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.4; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.4; c.arms[0].rotation.x = -p * amp * 0.9; c.arms[1].rotation.x = p * amp * 0.9; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -1.1 * amp; c.torso.rotation.x = 0.18 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.5 + Math.abs(Math.cos(t * sp)) * 0.05 * c.J.thigh; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.07 + s; c.arms[1].rotation.z = -0.07 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
function face(c, name, t, o = {}) { if (!c.alti) return; c.setFace(name, { blink: o.closed ? true : blinkAt(t, o.ph ?? 0.3) }); }
const handP = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.92, 0)); };
// the arms' z-spread on the body's own sides (+ = away from the body)
const spread = (c, a) => { c.arms[c.leftSide].rotation.z = (c.lsx > 0 ? 1 : -1) * a; c.arms[c.rightSide].rotation.z = (c.lsx > 0 ? -1 : 1) * a; };

// ---------------- the cast ----------------
const CAST = [
  { k: 'hero', av: 'farm_ep30_boy', h: 1.78, shirt: '#4f86d6', pants: '#5c7fb4', boots: '#b08a58', skin: '#e8b48c', alti: true },
  { k: 'hiker', av: 'farm_city_man', h: 1.8, shirt: '#c0532e', pants: '#5a4a3a' },
];
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2], i / 4, cv.width, cv.height); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };
// denim: the tint plus a faded, slightly mottled wash
const denim = (h) => { const c = hex(h); return (r, g, b, i, w) => { const x = i % w, y = (i / w) | 0; const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, n = 0.92 + 0.16 * hash(((x >> 2) * 7 + (y >> 1) * 13) % 997); const k = (0.55 + 0.55 * l) * n; return c.map((v) => Math.min(255, v * k)); }; };
function makeOne(sp, scene) {
  const c = makeCharacter({ avatar: sp.av, alti: !!sp.alti, caustic: false, scale: 1, ...(sp.skin ? { skin: sp.skin } : {}) }); scene.add(c.root); c.K = 1; c.alti = !!sp.alti;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  repaint(c, /UpperTorso|UpperArm/i, tint(sp.shirt, 0.6, 0.5)); repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, sp.k === 'hero' ? denim(sp.pants) : tint(sp.pants, 0.6, 0.5));
  if (sp.boots) repaint(c, /Foot/i, tint(sp.boots, 0.55, 0.6));
  // the right foot: a boot material and a bare-skin one (he steps out of the boot at 3.2 s)
  c.footR = []; c.root.traverse((o) => { if (o.isMesh && /RightFoot/i.test(o.material?.name || '')) { c.footR.push(o); o.userData.boot = o.material; const m = o.material.clone(); m.map = null; m.color = new THREE.Color(sp.skin || '#e8b48c'); m.roughness = 0.6; o.userData.bare = m; } });
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.lsx = 1;
  c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = sp.h / hgt; c.foot = bb.min.y;
  c.root.visible = false; c.sp = sp; return c;
}
const bare = (c, on) => c.footR.forEach((o) => { o.material = on ? o.userData.bare : o.userData.boot; });

// ---------------- beats (seconds; the Short's own frames) ----------------
const E1 = 8.5, E2 = 11.9, E3 = 21.9;
let MX = 0.1;   // the mine's x: under his right foot when he stands at the origin facing +z (set in setup)
const MINE_B_Z = 2.15;
const LIEY = qn('liey', 0.13);

// glowing windows of the pressure plate (green): stepping on, lifting off, frozen
const GLOW = [[0.7, 2.6], [6.85, 7.5], [14.2, 15.1], [20.6, 21.85]];
const glowAt = (t) => { for (const [a, b] of GLOW) if (t >= a && t < b) return 0.55 + 0.45 * Math.sin((t - a) * 11); return 0; };

// thrown by a blast: the body flies on an arc, tumbling, and lands lying (prone = face down) at `to`
function thrown(c, t, t0, from, to, yaw, apex, land, prone = true) {
  const u = clamp((t - t0) / (land - t0)), k = easeOut(u);
  const x = lerp(from[0], to[0], u), z = lerp(from[2], to[2], u), y = 4 * apex * u * (1 - u);
  place(c, x, 0, z, yaw);
  const spin = (prone ? 1 : -1) * (PI / 2) * k + (prone ? 1 : -1) * 2 * PI * (u < 1 ? Math.min(1, u * 1.05) : 1) * 0;
  c.root.rotation.x = spin; c.root.rotation.z = 0.5 * Math.sin(u * PI);
  c.root.position.y = (y + LIEY * smooth(0.6, 1, u)) * S;
  const fl = Math.sin(t * 17) * (1 - u);
  spread(c, 1.2 + 0.5 * fl); c.arms[0].rotation.x = -0.6 + 0.6 * fl; c.arms[1].rotation.x = -0.4 - 0.6 * fl;
  c.legs[0].rotation.x = 0.5 * fl - 0.2; c.legs[1].rotation.x = -0.5 * fl + 0.1; c.knee[0].rotation.x = 0.6 + 0.4 * fl; c.knee[1].rotation.x = 0.5 - 0.3 * fl;
  c.neck.rotation.x = 0.3 * fl;
}
function lying(c, t, x, z, yaw, prone = true, ph = 0) {
  place(c, x, 0, z, yaw); c.root.rotation.x = prone ? PI / 2 : -PI / 2; c.root.position.y = LIEY * S;
  spread(c, 1.15); c.arms[0].rotation.x = prone ? -0.25 : 0.25; c.arms[1].rotation.x = prone ? -0.15 : 0.15;
  c.legs[0].rotation.z = 0.12; c.legs[1].rotation.z = -0.12; c.knee[0].rotation.x = 0.15; c.neck.rotation.x = (prone ? -0.45 : 0.25) + 0.03 * Math.sin(t * 2 + ph);
}

// ---------------- the cast per beat ----------------
function cast(t) {
  W.cast.forEach(rs);
  const H = W.c.hero, B = W.c.hiker; bare(H, false); W.phone.visible = false;
  // the right foot is on the mine at the origin; the left beside it
  if (t < 3.5) {
    place(H, 0, 0, 0, 0); idle(H, t);
    if (t < 0.9) {   // the big step down onto the plate
      const k = ease(0.05, 0.88, t); const R = R_(H);
      H.legs[R].rotation.x = lerp(-1.15, 0, k); H.knee[R].rotation.x = lerp(1.25, 0, k); H.torso.rotation.x = 0.06;
      spread(H, 0.45 - 0.3 * k); H.root.position.z = lerp(-0.25, 0, k) * S;
      face(H, 'happy', t);
    } else if (t < 2.55) { face(H, t > 1.5 ? 'nervous' : 'surprised', t); H.neck.rotation.x = 0.45; spread(H, 0.18); }
    else {   // crouch and untie the right boot, then step out of it
      const dn = pulse(2.55, 2.85, 3.12, 3.35, t);
      H.hips.position.y = H.hipY - 0.5 * dn * H.J.thigh; H.torso.rotation.x = 0.95 * dn; H.neck.rotation.x = 0.35 * dn;
      for (const i of [0, 1]) { H.legs[i].rotation.x = -0.75 * dn; H.knee[i].rotation.x = 1.25 * dn; }
      const fp = W.footR.clone().add(M(0.0, 0.12, 0.08)); if (dn > 0.2) { arm(H, R_(H), fp.clone().add(M(-0.05, 0, 0)), v3(0, -1, 0.5), dn); arm(H, L_(H), fp.clone().add(M(0.07, 0.04, 0)), v3(0, -1, 0.5), dn); H.elbow.forEach((e) => { e.rotation.x += 0.15 * Math.sin(t * 30) * dn; }); }
      if (t > 3.18) { bare(H, true); const up = pulse(3.18, 3.3, 3.42, 3.5, t); H.legs[R_(H)].rotation.x -= 0.5 * up; H.knee[R_(H)].rotation.x += 0.6 * up; }
      face(H, 'focused', t);
    }
  } else if (t < 6.2) {   // runs off barefoot; the Bollywood hero run at the camera
    bare(H, true);
    const t0 = 3.55, d = Math.max(0, t - t0) * 3.1;
    const turn = ease(3.5, 3.7, t);
    place(H, 0, 0, -d, lerp(0, PI, turn));
    if (t > 3.6) { if (t < 4.7) run(H, t, 15, 0.95); else run(H, t * 0.62, 15, 1.05); } else idle(H, t);
    if (t >= 4.7) { H.torso.rotation.x = 0.05; H.neck.rotation.x = -0.08; spread(H, 0.35 + 0.1 * Math.sin(t * 9.3)); }
    face(H, t > 4.9 ? 'trolle' : 'scared', t);
  } else if (t < E1) {   // real life: on the mine again; the foot lifts, he turns and runs
    place(H, 0, 0, 0, 0); idle(H, t);
    const lift = ease(6.9, 7.2, t);
    if (t < 7.45) { H.legs[R_(H)].rotation.x = -0.35 * lift; H.knee[R_(H)].rotation.x = 0.6 * lift; face(H, 'nervous', t); }
    else { const d = Math.max(0, t - 7.5) * 1.7; place(H, 0, 0, -0.05 - d, lerp(0, PI, ease(7.45, 7.6, t))); run(H, t, 13, 0.8); face(H, 'scared', t); }
  } else if (t < 9.44) {   // E1: thrown, lands on his front
    thrown(H, t, E1, [0, 0, -1.75], [0.3, 0, -3.5], PI, 2.6, 9.25, false);
    if (t >= 9.25) lying(H, t, 0.3, -3.5, PI, false);
    face(H, 'shocked', t, { closed: t > 9.25 });
  } else if (t < 11.9) {   // jumping away: crouch, dive forward, prone on the second mine
    if (t < 10.3) { place(H, 0, 0, 0, 0); idle(H, t); const c = ease(9.75, 10.2, t); H.hips.position.y = H.hipY - 0.35 * c * H.J.thigh; for (const i of [0, 1]) { H.legs[i].rotation.x = -0.55 * c; H.knee[i].rotation.x = 1.0 * c; } H.torso.rotation.x = 0.35 * c; spread(H, 0.15 + 0.2 * c); H.arms.forEach((a) => { a.rotation.x = 0.6 * c; }); face(H, 'focused', t); }
    else {
      const u = clamp((t - 10.3) / 0.62), zf = lerp(0, 0.95, u);
      place(H, 0, 0, zf, 0); H.root.rotation.x = PI / 2 * easeOut(smooth(0, 0.75, u)); H.root.position.y = (0.9 * 4 * u * (1 - u) * 0.55 + LIEY * smooth(0.7, 1, u)) * S;
      H.arms.forEach((a) => { a.rotation.x = lerp(0.6, -2.9, ease(0, 0.4, u)); }); H.legs[0].rotation.x = 0.15; H.legs[1].rotation.x = 0.05;
      face(H, u < 1 ? 'happy' : 'smug', t);
      if (t > 10.92) { lying(H, t, 0, 0.95, 0, true); H.arms.forEach((a) => { a.rotation.x = -2.6; }); spread(H, 0.35); face(H, t > 11.55 ? 'surprised' : 'smug', t); }
    }
  } else if (t < 13.95) {   // E2: thrown again, lands on his back
    thrown(H, t, E2, [0, 0, 0.95], [-0.3, 0, 5.4], 0, 3.0, 12.95, false);
    if (t >= 12.95) lying(H, t, -0.3, 5.4, 0, false);
    face(H, 'shocked', t, { closed: t > 12.95 });
  } else if (t < 21.15) {   // stop moving, warn, call
    place(H, 0, 0, 0, 0); idle(H, t);
    if (t < 15.5) { spread(H, 0.32); face(H, 'scared', t); H.neck.rotation.x = 0.12 * ease(14.0, 14.4, t); }
    else if (t < 16.95) {   // warns the hiker off: looks to his right, the right arm waves
      const k = ease(15.5, 15.75, t); H.neck.rotation.y = -0.75 * k; H.torso.rotation.y = -0.18 * k;
      arm(H, R_(H), bpm(H, 0.62 + 0.12 * Math.sin(t * 13), 1.72, 0.18), v3(1, 0, -0.4), k);
      face(H, 'scream', t);
    } else if (t < 20.6) {   // the phone: out of the pocket, dial, to the ear
      const out = ease(16.95, 17.35, t), ear = ease(19.0, 19.35, t);
      const dial = bpm(H, 0.08, 1.12, 0.3), earP = bpm(H, 0.13, 1.62, 0.04);
      const tgt = ear > 0 ? dial.clone().lerp(earP, ear) : bpm(H, 0.22, 0.95, 0.06).lerp(dial, out);
      arm(H, R_(H), tgt, v3(1, -1, -0.6));
      if (ear < 0.5 && out > 0.6) arm(H, L_(H), bpm(H, -0.02, 1.1 + 0.01 * Math.sin(t * 20), 0.28), v3(-1, -1, -0.3), out);
      H.neck.rotation.x = 0.35 * out * (1 - ear) + 0.05; H.neck.rotation.y = -0.2 * ear;
      const p = W.phone; p.visible = true; const hp = handP(H, R_(H)), hd = H.head.getWorldPosition(v3()), yw = H.root.rotation.y;
      if (ear < 0.5) { p.position.copy(hp).addScaledVector(fwd(yw), 0.05 * S).add(v3(0, 0.03 * S, 0)); p.lookAt(hd); }
      else { p.position.copy(hp).lerp(hd.clone().addScaledVector(rgt(yw), 0.25 * S).add(v3(0, -0.02 * S, 0)), ear); p.lookAt(p.position.clone().addScaledVector(rgt(yw), S)); }
      face(H, ear > 0.5 ? 'nervous' : 'focused', t);
    } else {   // the next move: the right foot lifts off the plate
      const lift = ease(20.65, 20.95, t); H.legs[R_(H)].rotation.x = -0.4 * lift; H.knee[R_(H)].rotation.x = 0.7 * lift; face(H, 'nervous', t);
    }
  } else if (t < E3) {   // steps away, sideways to his left (-x): a few steps
    const d = Math.max(0, t - 21.2) * 1.2;
    place(H, -d, 0, 0, lerp(0, -PI / 2, ease(21.15, 21.35, t))); if (t > 21.25) walk(H, t, 9, 0.55); else idle(H, t); face(H, 'happy', t);
  } else {   // E3
    thrown(H, t, E3, [-0.84, 0, 0], [-4.2, 0, 0.4], -PI / 2, 2.8, 22.7 + 0.3, false);
    face(H, 'shocked', t);
  }
  // the hiker, far off: walks along, stops and backs away at the warning
  if (t >= 15.5 && t < 16.95) {
    const k = ease(15.95, 16.25, t), x = -7.3 + 1.25 * Math.min(t - 15.5, 0.6) - 0.55 * Math.max(0, t - 16.3);
    place(B, x, 0, -6.8, PI / 2 + 0.35 * k); if (k < 0.5) walk(B, t, 8, 0.5); else if (t > 16.3) walk(B, t, 7, 0.35); else idle(B, t, 1);
    if (k > 0.5) { arm(B, R_(B), bpm(B, 0.3, 1.55, 0.35), v3(1, 0, 0), k); arm(B, L_(B), bpm(B, -0.3, 1.55, 0.35), v3(-1, 0, 0), k); }
  }
}

// ---------------- the sets ----------------
function earthTex() {
  const n = 1024, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
  g.fillStyle = '#77705a'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { const x = hash(i * 7.7) * n, y = hash(i * 8.9) * n, r = 10 + 50 * hash(i * 2.9); g.fillStyle = `rgba(${hash(i * 3) > 0.5 ? '104,122,60' : '128,124,66'},${0.12 + 0.16 * hash(i * 4)})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, hash(i) * 3, 0, 2 * PI); g.fill(); }
  for (let i = 0; i < 2600; i++) { const x = hash(i * 1.3) * n, y = hash(i * 2.7) * n, r = 6 + 40 * hash(i * 3.9); const l = hash(i * 5.1); g.fillStyle = `rgba(${l > 0.5 ? '168,134,92' : '120,92,60'},${0.08 + 0.12 * hash(i * 7)})`; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + 0.5 * hash(i)), hash(i * 9) * 3, 0, 2 * PI); g.fill(); }
  for (let i = 0; i < 9000; i++) { const x = hash(i * 4.3) * n, y = hash(i * 6.1) * n, r = 0.8 + 2.2 * hash(i * 8.3); g.fillStyle = hash(i * 2.2) > 0.6 ? 'rgba(70,52,34,0.55)' : 'rgba(200,170,128,0.5)'; g.fillRect(x, y, r, r); }
  for (let i = 0; i < 700; i++) { const x = hash(i * 9.3) * n, y = hash(i * 3.1) * n; g.strokeStyle = `rgba(${hash(i) > 0.5 ? '96,120,52' : '140,128,62'},0.55)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 5) - 0.5) * 10, y - 6 - 8 * hash(i * 7)); g.stroke(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; return tx;
}
function soilTex() {   // the cut-away face: dark topsoil, strata, pebbles, roots
  const w = 1024, h = 512, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a3a22'); gr.addColorStop(0.08, '#6e4a2c'); gr.addColorStop(0.5, '#7a5634'); gr.addColorStop(1, '#5c3e26'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let b = 0; b < 7; b++) { const y0 = 40 + b * 70 + 20 * hash(b); g.fillStyle = `rgba(${hash(b) > 0.5 ? '140,104,66' : '70,46,28'},0.25)`; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + 10 * Math.sin(x * 0.01 + b)); g.lineTo(w, y0 + 30); g.lineTo(0, y0 + 30); g.fill(); }
  for (let i = 0; i < 900; i++) { const x = hash(i * 1.7) * w, y = 18 + hash(i * 2.9) * h, r = 1.5 + 6 * Math.pow(hash(i * 4.4), 3); g.fillStyle = hash(i) > 0.5 ? 'rgba(170,150,120,0.8)' : 'rgba(60,40,26,0.7)'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, hash(i) * 3, 0, 2 * PI); g.fill(); }
  g.strokeStyle = 'rgba(200,170,120,0.5)'; g.lineWidth = 1.5; for (let i = 0; i < 40; i++) { let x = hash(i * 3.3) * w, y = 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (hash(i * 9 + k) - 0.5) * 18; y += 6 + 10 * hash(i + k); g.lineTo(x, y); } g.stroke(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.anisotropy = 8; return tx;
}
// the landmine: an olive-drab disc, a ribbed rim, a pressure plate with a green glow ring
function makeMine() {
  const g = new THREE.Group();
  const od = new THREE.MeshStandardMaterial({ color: '#4f5a34', roughness: 0.55, metalness: 0.25 }), dk = new THREE.MeshStandardMaterial({ color: '#2f3520', roughness: 0.6, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * S, 0.16 * S, 0.07 * S, 40), od); body.position.y = -0.035 * S; g.add(body);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; const r = new THREE.Mesh(new THREE.BoxGeometry(0.012 * S, 0.05 * S, 0.02 * S), dk); r.position.set(Math.cos(a) * 0.155 * S, -0.035 * S, Math.sin(a) * 0.155 * S); r.rotation.y = -a; g.add(r); }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * S, 0.09 * S, 0.018 * S, 32), dk); plate.position.y = 0.006 * S; g.add(plate);
  const ringM = new THREE.MeshBasicMaterial({ color: '#58ff6a', toneMapped: false, transparent: true, opacity: 0 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115 * S, 0.012 * S, 8, 40), ringM); ring.rotation.x = PI / 2; ring.position.y = 0.004 * S; g.add(ring);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#5cff70', transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(0.5 * S); halo.position.y = 0.03 * S; halo.userData.noAO = true; g.add(halo);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.01 * S, 8, 6), new THREE.MeshBasicMaterial({ color: '#7dff86', toneMapped: false })); led.position.set(0.05 * S, 0.017 * S, 0.03 * S); g.add(led);
  const lt = new THREE.PointLight('#5cff70', 0, 1.6 * S, 1.6); lt.position.y = 0.12 * S; g.add(lt);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { ringM, halo, lt };
  return g;
}
function setGlow(m, k) { m.userData.ringM.opacity = k; m.userData.halo.material.opacity = 0.75 * k; m.userData.lt.intensity = 3.2 * k; }
function boot() {   // the tan boot left on the plate
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#a8824f', roughness: 0.8 }), sole = new THREE.MeshStandardMaterial({ color: '#3a2c20', roughness: 0.9 });
  const add = (geo, mat, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x * S, y * S, z * S); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(0.11 * S, 0.025 * S, 0.29 * S), sole, 0, 0.0125, 0.02);
  const toe = add(new THREE.SphereGeometry(0.055 * S, 16, 10), m, 0, 0.05, 0.1); toe.scale.set(1, 0.75, 1.3);
  add(new THREE.BoxGeometry(0.1 * S, 0.07 * S, 0.17 * S), m, 0, 0.06, -0.02);
  add(new THREE.CylinderGeometry(0.05 * S, 0.055 * S, 0.16 * S, 16), m, 0, 0.16, -0.06);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.07 * S, 0.006 * S, 0.008 * S), sole, 0, 0.1 + i * 0.03, 0.0 - i * 0.015, 0.4);
  return g;
}

function sets(t) {
  const sec = W.secOn(t);
  W.ground.visible = !sec; W.cut.visible = sec;
  // mine A: gone after each of its blasts until the scene resets
  const goneA = (t >= E1 && t < 9.44) || t >= E3;
  W.mineA.visible = !goneA; W.mineB.visible = t >= 9.44 && t < E2;
  setGlow(W.mineA, glowAt(t)); setGlow(W.mineB, t > 11.55 && t < E2 ? 0.55 + 0.45 * Math.sin(t * 14) : 0);
  W.boot.visible = t >= 3.2 && t < 6.2;
  W.craterA.visible = goneA; W.craterB.visible = t >= E2 && t < 13.95;
}

// ---------------- the explosions + effects (pure in t) ----------------
const BLASTS = [[E1, () => M(MX, 0, 0)], [E2, () => M(0.05, 0, MINE_B_Z)], [E3, () => M(MX, 0, 0)]];
function effects(t) {
  const bl = BLASTS.filter(([e]) => t >= e).pop(), age = bl ? t - bl[0] : -1, c = bl ? bl[1]() : v3();
  const on = age >= 0 && age < 1.9 && !(bl && bl[0] === E1 && t >= 9.44) && !(bl && bl[0] === E2 && t >= 13.95);
  W.ex.set(on ? age + 0.02 : -1, c.clone().add(M(0, 0.9, 0)), 2.6);
  W.exL.intensity = on ? 60 * Math.exp(-age * 3.0) : 0; W.exL.position.copy(c).add(M(0.3, 1.2, 1.4));
  // debris: clods and stones flung out on arcs
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = v3(), db = W.debris;
  for (let i = 0; i < db.count; i++) {
    if (!on || age > 1.6) { tm.makeScale(0, 0, 0); db.setMatrixAt(i, tm); continue; }
    const a = hash(i * 3.1) * 2 * PI, sp = 3 + 7 * hash(i * 5.7), up = 5 + 9 * hash(i * 7.3), tt = age;
    let y = up * tt - 4.9 * tt * tt; const x = Math.cos(a) * sp * tt, z = Math.sin(a) * sp * tt; if (y < 0) y = 0;
    q.setFromEuler(new THREE.Euler(tt * 9 * hash(i), tt * 7 * hash(i * 2), 0)); const s = (0.03 + 0.07 * hash(i * 9)) * S;
    tm.compose(c.clone().add(M(x, y + 0.05, z)), q, s3.set(s, s * 0.8, s)); db.setMatrixAt(i, tm);
  }
  db.instanceMatrix.needsUpdate = true;
  // smoke: a grey column that rises and spreads after the fireball, dust skirting the ground
  const puffs = [];
  if (on && age > 0.25) for (let k = 0; k < 46; k++) { const a = age - 0.25 - k * 0.012; if (a < 0) continue; const ang = hash(k * 3.7) * 2 * PI, rr = (0.3 + 1.4 * hash(k * 2.3)) * (1 - Math.exp(-a * 2)); const y = (0.3 + 3.2 * hash(k * 5.1)) * (1 - Math.exp(-a * 1.6)) + 0.4 * a; puffs.push({ p: c.clone().add(M(Math.cos(ang) * rr, y, Math.sin(ang) * rr)), r: (0.7 + 1.1 * hash(k)) * (0.6 + 0.9 * a), a: 0.85 * clamp(a * 4) * (1 - clamp((age - 1.3) / 0.6)), col: hash(k * 9) > 0.4 ? '#5a5652' : '#77706a' }); }
  if (on && age > 0.05) for (let k = 0; k < 16; k++) { const a = age - 0.05; const ang = k / 16 * 2 * PI + hash(k), rr = 0.4 + 3.4 * (1 - Math.exp(-a * 3)); puffs.push({ p: c.clone().add(M(Math.cos(ang) * rr, 0.15 + 0.2 * a, Math.sin(ang) * rr)), r: 0.5 + 0.9 * a, a: 0.6 * (1 - clamp(a / 1.6)), col: '#b49a76' }); }
  // the take-off scuff (barefoot run) and the dive's landing dust
  if (t > 10.88 && t < 11.6) { const a = t - 10.88; for (let k = 0; k < 8; k++) puffs.push({ p: M(-0.4 + 0.8 * hash(k), 0.1 + 0.2 * a, 1.2 + 1.4 * hash(k * 3)), r: 0.2 + 0.4 * a, a: 0.45 * (1 - clamp(a / 0.7)), col: '#c8ad86' }); }
  W.puffs.forEach((sp, i) => { const p = puffs[i]; if (!p) { sp.visible = false; return; } sp.visible = true; sp.position.copy(p.p); sp.scale.setScalar(p.r * S); sp.material.opacity = p.a; sp.material.color.set(p.col); });
  // ambient: drifting dust motes / pollen in the warm light
  { const d = W.motes; for (let i = 0; i < d.count; i++) { const x = -8 + 16 * hash(i * 1.3) + 0.3 * Math.sin(t * 0.4 + i), y = 0.2 + 3.2 * ((hash(i * 2.1) + t * 0.02 * (0.5 + hash(i))) % 1), z = -10 + 16 * hash(i * 3.7) + 0.3 * Math.cos(t * 0.3 + i * 2), s = 0.006 + 0.008 * hash(i * 5); tm.compose(M(x, y, z), q.identity(), s3.set(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, tm); } d.instanceMatrix.needsUpdate = true; }
}

// ---------------- the shots (metres, world) ----------------
const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const toM = (p) => [p.x / S, p.y / S, p.z / S];
const heroAt = () => toM(W.c.hero.root.position);
const SHOTS = [
  ['step', 0, 1.0, (u) => ({ pos: L3([0.9, 1.05, 4.4], [0.8, 1.0, 4.1], u), look: [0.1, 0.8, 0], fov: 52 })],
  ['boots', 1.0, 1.55, (u) => ({ pos: L3([MX + 1.05, 0.38, 1.55], [MX + 0.95, 0.36, 1.4], u), look: [MX - 0.1, 0.05, 0], fov: 50 })],
  ['section1', 1.55, 2.55, (u) => ({ pos: L3([MX + 0.12, 0.5, 1.75], [MX + 0.1, 0.47, 1.6], u), look: [MX, -0.3, 0], fov: 50, sec: 1 })],
  ['untie', 2.55, 3.1, (u) => ({ pos: L3([2.3, 1.35, 3.0], [2.15, 1.3, 2.8], u), look: [MX, 0.5, 0], fov: 50 })],
  ['stepout', 3.1, 3.55, (u) => ({ pos: L3([MX + 0.6, 0.5, 1.75], [MX + 0.55, 0.48, 1.65], u), look: [MX, -0.25, 0], fov: 52, sec: 1 })],
  ['runaway', 3.55, 4.7, (u) => { const h = heroAt(); return { pos: L3([0.9, 1.2, 3.0], [0.8, 1.25, 2.6], u), look: [h[0], 0.9, h[2]], fov: 52 }; }],
  ['bolly', 4.7, 6.2, (u) => { const h = heroAt(); return { pos: [0.3, 1.0, h[2] - lerp(4.6, 3.8, u)], look: [h[0], 0.95, h[2]], fov: 54 }; }],
  ['section2', 6.2, 7.45, (u) => ({ pos: L3([MX + 0.12, 0.5, 1.75], [MX + 0.1, 0.47, 1.6], u), look: [MX, -0.3, 0], fov: 50, sec: 1 })],
  ['tryrun', 7.45, E1, (u) => ({ pos: L3([4.0, 1.25, -0.4], [4.2, 1.3, -0.9], u), look: [0, 0.9, -1.2], fov: 54 })],
  ['boom1', E1, 9.44, (u) => ({ pos: L3([9.0, 2.2, -1.3], [9.4, 2.1, -1.6], u), look: [0, 1.6, -1.6], fov: 62 })],
  ['jumpprep', 9.44, 10.3, (u) => ({ pos: L3([1.9, 1.1, 3.8], [1.7, 1.05, 3.5], u), look: [0.1, 0.85, 0.4], fov: 52 })],
  ['dive', 10.3, 11.0, (u) => ({ pos: L3([4.4, 1.05, 1.4], [4.3, 0.95, 1.7], u), look: [0, 0.55, 1.2], fov: 56 })],
  ['prone', 11.0, E2, (u) => ({ pos: L3([3.1, 0.75, 2.3], [2.9, 0.7, 2.2], u), look: [0, 0.3, 1.9], fov: 54 })],
  ['boom2', E2, 13.0, (u) => ({ pos: L3([9.0, 2.2, 3.3], [9.4, 2.1, 3.6], u), look: [0, 1.6, 3.4], fov: 62 })],
  ['backlie', 13.0, 13.95, (u) => ({ pos: L3([3.4, 1.1, 5.0], [3.2, 1.05, 4.8], u), look: [-0.3, 0.25, 4.5], fov: 52 })],
  ['still', 13.95, 15.0, (u) => ({ pos: L3([0.35, 1.05, 4.3], [0.3, 1.05, 3.9], u), look: [0.05, 0.85, 0], fov: 52 })],
  ['medium', 15.0, 15.5, (u) => ({ pos: L3([0.25, 1.35, 2.75], [0.22, 1.35, 2.6], u), look: [0, 1.12, 0], fov: 52 })],
  ['warn', 15.5, 16.95, (u) => ({ pos: L3([1.25, 1.5, 3.7], [1.2, 1.48, 3.5], u), look: [-2.0, 1.0, -3.0], fov: 56 })],
  ['phone', 16.95, 19.4, (u) => ({ pos: L3([1.45, 1.45, 2.35], [1.3, 1.42, 2.15], u), look: [0, 1.15, 0], fov: 50 })],
  ['ear', 19.4, 20.55, (u) => ({ pos: L3([-1.0, 1.55, 2.2], [-0.95, 1.55, 2.0], u), look: [0, 1.3, 0], fov: 50 })],
  ['section3', 20.55, 21.15, (u) => ({ pos: L3([MX + 0.12, 0.5, 1.75], [MX + 0.1, 0.47, 1.6], u), look: [MX, -0.3, 0], fov: 50, sec: 1 })],
  ['last', 21.15, 99, (u) => ({ pos: L3([0.4, 1.3, 5.0], [0.2, 1.35, 5.4], u), look: [-0.9, 1.1, 0], fov: 56 })],
];
const SPAN = { boom1: 30, boom2: 30, last: 30, bolly: 40, runaway: 30 };

function renderAt(t) {
  const sh0 = SHOTS.find((s) => t >= s[1] && t < s[2]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh0[1]) / (Math.min(sh0[2], ctx.dur) - sh0[1]));
  applyEnv(ctx, BASE);
  cast(t); sets(t);
  W.scene.updateMatrixWorld(true);
  const c = sh0[3](u, t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || 50; } }
  const sh = { name: sh0[0], pos: M(...pos), look: M(...look), fov };
  effects(t);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.6).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = 0.8; }
  // impact frames: one clean frame at each blast; focus lines after; speed lines on the hero run
  let afx = {};
  const hit = [E1, E2, E3].find((e) => t >= e && t < e + 1 / 60), after = [E1, E2, E3].find((e) => t > e && t < e + 0.4);
  if (hit != null) afx = { impact: 1, focus: 1, cx: 0.5, cy: 0.55 };
  else if (after != null) afx = { focus: 0.7 * (1 - smooth(after + 0.15, after + 0.4, t)), cx: 0.5, cy: 0.55 };
  else if (t > 4.9 && t < 6.15) afx = { focus: 0.35, cx: 0.5, cy: 0.42 };
  else if (t > 10.3 && t < 10.85) afx = { streak: 0.4, angle: 0.05 };
  W.fxA.set(t, afx);
  const shake = [E1, E2, E3].reduce((s, e) => s + (t > e && t < e + 0.45 ? 1.4 * (1 - (t - e) / 0.45) : 0), 0);
  frame(ctx, t, sh, { steady: true, shadowSpan: SPAN[sh.name] ?? 14, shake });
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [...new Set(CAST.map((c) => c.av))] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.03; camera.far = 12000; camera.updateProjectionMatrix();
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #5cff5a; } #cap .pink { color: #ff5ad0; } #cap .yellow { color: #ffe23a; } #cap .red { color: #ff3b3b; } #cap .cyan { color: #4ff0ff; } #cap .purple { color: #c58bff; }'; document.head.appendChild(st);
    Object.assign(ctx.cap.style, { top: '1400px', fontSize: '84px', webkitTextStroke: '18px #000', letterSpacing: '0px' }); }
  await loadAlti(['neutral', 'happy', 'surprised', 'nervous', 'focused', 'scared', 'trolle', 'shocked', 'smug', 'scream']);
  const PFS = ['grass-tuft-62e90c', 'marram-grass-tuft-8c7a99', 'medium-rock-e08405', 'boulder-field-cluster-08e364', 'olive-tree-3cb4a4', 'barbed-wire-fence-section-a01906', 'flowering-agave-84b67c', 'limestone-boulder-60c5ca'];
  await loadPF(PFS);
  // the ground: dry earth with sparse grass, a gentle rise to distant hills
  const etx = earthTex(); etx.repeat.set(40, 40);
  const gm = new THREE.MeshStandardMaterial({ map: etx, roughness: 0.95 });
  const gg = new THREE.PlaneGeometry(240 * S, 240 * S, 160, 160).rotateX(-PI / 2); { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / S, z = p.getZ(i) / S, d = Math.hypot(x, z); const hgt = Math.max(0, d - 22) * 0.05 * (1 + 0.6 * Math.sin(x * 0.07) * Math.cos(z * 0.05)) + 0.8 * Math.max(0, d - 50) * 0.04 * (1 + Math.sin(x * 0.05 + z * 0.03)); p.setY(i, hgt * S); } gg.computeVertexNormals(); }
  W.ground = new THREE.Mesh(gg, gm); W.ground.receiveShadow = true; scene.add(W.ground);
  // the cut-away: the same ground as a block whose front face slices through the mine (shown only in the section shots)
  { const g = new THREE.Group(); scene.add(g); W.cut = g; const stx = soilTex(); stx.repeat.set(6, 1);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(60 * S, 60 * S).rotateX(-PI / 2), gm); top.position.set(0, 0, -30 * S); top.receiveShadow = true; g.add(top);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(60 * S, 1.5 * S), new THREE.MeshStandardMaterial({ map: stx, roughness: 1 })); front.position.set(0, -0.75 * S, 0); front.receiveShadow = true; g.add(front);
    // the hole the mine sits in, seen in the cut: a darker pocket
    const pk = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.12 * S), new THREE.MeshStandardMaterial({ color: '#3a2616', roughness: 1 })); pk.position.set(0, -0.045 * S, 0.002 * S); g.add(pk); W.pocket = pk;
    const below = new THREE.Mesh(new THREE.PlaneGeometry(60 * S, 60 * S).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 1 })); below.position.set(0, -1.5 * S, 30 * S); g.add(below); }
  W.secOn = (t) => SHOTS.some((s) => s[3].length >= 0 && t >= s[1] && t < s[2] && /^section|stepout/.test(s[0]));
  // dressing: grass tufts, little yellow flowers, rocks, olive trees and agaves further out, a broken barbed-wire fence
  const clearR = (x, z) => Math.hypot(x - 0.2, z - 0.5) > 1.6 && !(Math.abs(x) < 1.3 && z < 0 && z > -12) && !(Math.abs(z) < 1.2 && x < 0 && x > -6) && !(Math.abs(x) < 1.0 && z > 0 && z < 7);
  for (let i = 0; i < 140; i++) { const a = hash(i * 2.3) * 2 * PI, r = 1.8 + 24 * Math.pow(hash(i * 4.1), 0.8); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (!clearR(x, z)) continue; scene.add(pf('grass-tuft-62e90c', { x: x * S, z: z * S, s: 0.6 + 0.6 * hash(i), ry: hash(i * 7) * 6 })); }
  { const fm = new THREE.MeshStandardMaterial({ color: '#ffc52a', roughness: 0.5 }), sm = new THREE.MeshStandardMaterial({ color: '#5d8a32', roughness: 0.8 }); const n = 260;
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025 * S, 8, 6), fm, n), st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004 * S, 0.005 * S, 1, 5), sm, n); fl.castShadow = st.castShadow = true;
    const tm = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    for (let i = 0; i < 900 && k < n; i++) { const a = hash(i * 5.3) * 2 * PI, r = 1.2 + 20 * Math.pow(hash(i * 1.9), 0.9), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!clearR(x, z)) continue; const h = 0.12 + 0.25 * hash(i * 3); tm.compose(M(x, h, z), q, v3(1, 0.55, 1)); fl.setMatrixAt(k, tm); tm.compose(M(x, h / 2, z), q, v3(1, h * S, 1)); st.setMatrixAt(k, tm); k++; }
    fl.count = st.count = k; scene.add(fl, st); }
  for (let i = 0; i < 0; i++) { const a = hash(i * 3.9) * 2 * PI, r = 11 + 16 * hash(i * 5.1), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!clearR(x, z)) continue; scene.add(pf(i % 4 ? 'medium-rock-e08405' : 'limestone-boulder-60c5ca', { x: x * S, z: z * S, s: 0.25 + 0.25 * hash(i), ry: hash(i) * 6 })); }
  for (let i = 0; i < 16; i++) { const a = hash(i * 6.1) * 2 * PI, r = 26 + 40 * hash(i * 2.2); scene.add(pf(i % 3 ? 'olive-tree-3cb4a4' : 'flowering-agave-84b67c', { x: Math.cos(a) * r * S, z: Math.sin(a) * r * S, y: Math.max(0, r - 22) * 0.05 * S, s: 0.9 + 0.5 * hash(i), ry: hash(i * 7) * 6 })); }
  scene.add(pf('boulder-field-cluster-08e364', { x: 14 * S, z: -18 * S, s: 1.2, ry: 0.6 }), pf('boulder-field-cluster-08e364', { x: -16 * S, z: 12 * S, s: 1.0, ry: 2.2 }));
  for (let i = 0; i < 6; i++) scene.add(pf('barbed-wire-fence-section-a01906', { x: (-14 + i * 3.1) * S, z: (-15 - 0.4 * hash(i)) * S, s: 1, ry: 0.05 * (hash(i) - 0.5) + (i === 3 ? 0.4 : 0) }));
  // a warning sign by the fence: a red triangle on a post
  { const g = new THREE.Group(); g.position.copy(M(-4.0, 0, -14.6)); g.rotation.y = 0.25; scene.add(g); const post = new THREE.Mesh(new THREE.BoxGeometry(0.07 * S, 1.4 * S, 0.07 * S), new THREE.MeshStandardMaterial({ color: '#6a4a2c', roughness: 0.9 })); post.position.y = 0.7 * S; g.add(post);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#d82a1e'; x.beginPath(); x.moveTo(128, 8); x.lineTo(250, 240); x.lineTo(6, 240); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(128, 40); x.lineTo(222, 222); x.lineTo(34, 222); x.closePath(); x.fill(); x.fillStyle = '#111'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.fillText('MINES', 128, 200); x.beginPath(); x.arc(128, 128, 30, 0, 2 * PI); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(117, 124, 8, 0, 2 * PI); x.arc(139, 124, 8, 0, 2 * PI); x.fill();
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * S, 0.6 * S), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 })); sg.position.set(0, 1.25 * S, 0.04 * S); sg.castShadow = true; g.add(sg); }
  // the mines, the boot, scorch marks
  W.mineA = makeMine(); W.mineB = makeMine(); scene.add(W.mineA, W.mineB);
  W.boot = boot(); scene.add(W.boot);
  const scorch = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1.2 * S, 40).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: softTex, color: '#1a120c', transparent: true, opacity: 0.85, depthWrite: false, roughness: 1 })); m.position.y = 0.01 * S; scene.add(m); return m; };
  W.craterA = scorch(); W.craterB = scorch();
  // the phone
  { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.095 * S, 0.185 * S, 0.014 * S), new THREE.MeshStandardMaterial({ color: '#ff7a2a', roughness: 0.4 })); g.add(b);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.082 * S, 0.16 * S), new THREE.MeshBasicMaterial({ color: '#bfe8ff', toneMapped: false })); scr.position.z = 0.0075 * S; g.add(scr); scene.add(g); W.phone = g; }
  // the explosion, its light, debris, smoke, ambient motes
  W.ex = explosion(scene); W.exL = new THREE.PointLight('#ff9a3a', 0, 22 * S, 1.3); scene.add(W.exL);
  { const geo = K.createDebrisChunkGeometry(); const d = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 0.95 }), 70); d.frustumCulled = false; d.castShadow = true; scene.add(d); W.debris = d; }
  const atlas = K.createVfxTextureAtlas(false);
  W.puffs = []; for (let i = 0; i < 80; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: atlas.smokePuff || softTex, transparent: true, depthWrite: false, opacity: 0.5 })); m.visible = false; m.userData.noAO = true; scene.add(m); W.puffs.push(m); }
  { const n = 160, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6bc', transparent: true, opacity: 0.35, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.motes = d; }
  W.rimP = new THREE.DirectionalLight('#ffd6a8', 0.8); scene.add(W.rimP, W.rimP.target);
  // the cast
  W.cast = CAST.map((sp) => makeOne(sp, scene)); W.c = Object.fromEntries(W.cast.map((c) => [c.sp.k, c]));
  { const H = W.c.hero; rs(H); place(H, 0, 0, 0, 0); H.root.updateMatrixWorld(true); const f = H.footR[0]; const bb = new THREE.Box3().setFromObject(f); const ctr = bb.getCenter(v3());
    MX = ctr.x / S; W.footR = v3(ctr.x, 0, ctr.z); W.mineA.position.set(ctr.x, 0, ctr.z); W.mineB.position.copy(M(0.05, 0, MINE_B_Z));
    W.boot.position.set(ctr.x, 0.008 * S, ctr.z); W.craterA.position.set(ctr.x, 0.012 * S, ctr.z); W.craterB.position.copy(M(0.05, 0.012, MINE_B_Z));
    W.cut.position.set(0, 0, ctr.z + 0.1 * S); W.pocket.position.x = ctr.x; rs(H); }
  W.fxA = installActionFX(ctx);
  window.__ep1024 = { W, THREE, ctx };
  return expose(ctx, renderAt, 5.5, {});
}
