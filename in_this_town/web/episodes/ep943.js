// ep943: a beat-for-beat 3D remake of MindFlip Stories' Short "He Laughed At My Upside-Down Umbrella... Then The Desert Came"
// (YouTube 2UnkUY28ySw, 14.07 s, 9:16, a 2D stickman gag) on its ORIGINAL audio, unchanged. No captions (the Short has none).
// 0 rain: two riders on electric kick scooters, umbrellas on poles; Gus laughs and points at Flip's upside-down umbrella, full of rain
// 6.0 the desert: Gus bakes (pink, then lobster red, sweat, steam, his battery drains); Flip's bowl of rain drips through a tube onto his head
// 9.25 close-up: Gus, shocked, battery empty | 9.783 wide: Gus dries out into a beige husk; Flip rides on, blissful.
// Sets and props: engine/umbrella943.js. Warm amber key (rain too), vivid and clear; render --samples 1; a pure function of t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?lineup=farm_a,farm_b (cast check)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { splashes } from '../engine/castle781.js';
import { installActionFX } from '../engine/actionfx.js';
import { puff } from '../engine/base940.js';
import { rs, reach, measure, face, lookAtP } from '../engine/rig953.js';
import * as M from '../engine/umbrella943.js';

const { HP, R1, MS, add } = M;
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const T = { desert: 6.0, cu: 9.25, back: 9.7833, end: 14.07 };
const AV = { gus: Q.get('gus') || 'farm_guest_2016', flip: Q.get('flip') || 'farm_guest_2016' };
const V = 5.2, GAP = 5.5, ZG = 1.5, ZF = -1.3;     // ride speed, Flip's lead, the lanes
let ctx; const W = {};
const k01 = (t, a, b) => clamp((t - a) / (b - a)), ez = (t, a, b) => easeInOut(k01(t, a, b));

// ---- light: a warm amber key in both sets; the rain is darker and cooler-skied but still warm-keyed
const DES = { ...DAY, ...P({ top: '#2f86e8', horizon: '#cfe8f6', haze: '#f0dcc0', sunColor: '#ffd6a0', hemiSky: '#ffe8cc', hemiGround: '#c8904c' }), sunDir: v3(-0.55, 0.62, 0.56), sunI: qn('sun', 2.6), sunDisc: 0, hemiI: qn('hem', 1.0), amb: 0.1, envI: 0.35, exposure: qn('ex', 1.0), bloom: 0, vig: 0, saturation: qn('sat', 1.08), contrast: qn('con', 1.05), clarity: 0.3, bounce: 0.3, fogNear: 220, fogFar: 520, stars: 0, moon: 0, win: 0, lamp: 0 };
const RAIN = { ...DES, ...P({ top: '#3e4656', horizon: '#8a8a8e', haze: '#80848c', sunColor: '#ffc890', hemiSky: '#aab4c8', hemiGround: '#5a5040' }), sunDir: v3(-0.4, 0.7, 0.6), sunI: qn('rsun', 1.75), hemiI: qn('rhem', 0.85), exposure: qn('rex', 1.04), saturation: 1.05, fogNear: 50, fogFar: 230 };

// ---------------- the riders
function makeChar(id) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: 1 }); c.q = 1; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  c.root.traverse((o) => { if (o.isMesh && /^m_acc_/.test(o.material?.name || '')) o.visible = false; });   // no hats or hair: bald stick-figure heads
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c;
}
// repaint: clothes (torso / upper arms), trousers, shoes, and the skin (head + hands) - all our own materials, so they can change per frame
function dress(c, cloth, pants, shoe, skin) {
  c.root.updateMatrixWorld(true); const ranked = (grp) => { const l = []; grp.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); l.push([o, (bb.min.y + bb.max.y) / 2]); } }); return l.sort((x, y) => y[1] - x[1]).map((x) => x[0]); };
  const inAny = (o, gs) => gs.some((g) => g.getObjectById(o.id));
  c.torso.traverse((o) => { if (o.isMesh && !inAny(o, [c.neck, ...c.arms, ...c.legs])) o.material = cloth; }); c.hips.traverse((o) => { if (o.isMesh && !inAny(o, [c.neck, c.torso, ...c.arms, ...c.legs])) o.material = pants; });
  c.arms.forEach((a) => { const l = ranked(a); l.forEach((o, i) => { o.material = i < l.length - 1 ? cloth : skin; }); }); c.legs.forEach((g) => { const l = ranked(g); l.forEach((o, i) => { o.material = i === l.length - 1 ? shoe : pants; }); });
  c.head.traverse((o) => { if (o.isMesh && o.visible && !o.material.polygonOffset && !/^m_acc_/.test(o.material?.name || '')) o.material = skin; });
}
// standing on the deck, facing +x: front foot forward, back foot behind, hands on the grips; planted on the deck by the ankles
function ride(c, S, x, z, t, o = {}) {
  rs(c); c.root.visible = true; c.root.position.set(x + qn('rx', -0.05), 0, z); c.root.rotation.y = HP; const bob = Math.sin(t * (o.cad || 3.2) + (o.ph || 0));
  const cr = o.crouch || 0; c.legs[0].rotation.x = -0.28 - 0.25 * cr; c.knee[0].rotation.x = 0.22 + 0.6 * cr + 0.04 * bob; c.legs[1].rotation.x = 0.32 - 0.2 * cr; c.knee[1].rotation.x = 0.3 + 0.55 * cr + 0.04 * bob;
  c.torso.rotation.x = (o.lean ?? 0.1) + 0.02 * bob; c.torso.rotation.z = o.tilt || 0; if (o.sc) c.root.scale.set(o.sc[0], o.sc[1], o.sc[0]);
  c.root.updateMatrixWorld(true); const lo = Math.min(...c.knee.map((k) => k.localToWorld(v3(0, -c.J.shin, 0)).y));
  c.root.position.y = S.deckY + c.m.foot * (o.sc ? o.sc[1] : 1) - lo; c.root.updateMatrixWorld(true);
  const pole = v3(0, -1, 0);
  for (const s of [0, 1]) if (!(o.free && o.free[s])) reach(c, s, S.grip(armSide(c, s)).add(v3(qn('gx', -0.12), qn('gy', 0.14), 0)), pole);
}
// which side of the body an arm is on, in world z (+1: the camera's side)
const armSide = (c, s) => { c.root.updateMatrixWorld(true); return c.arms[s].getWorldPosition(v3()).z > c.arms[1 - s].getWorldPosition(v3()).z ? 1 : -1; };
const nearArm = (c) => (armSide(c, 0) > 0 ? 0 : 1);   // the arm on the camera's side (+z)

// ---------------- the shots
function shotAt(t) {
  const gx = V * t, mid = gx + GAP * 0.5;
  if (t >= T.cu && t < T.back) { const u = easeOut(k01(t, T.cu, T.cu + 0.4)), h = W.gus.head.getWorldPosition(v3()); return { name: 'cu', pos: v3(h.x + lerp(9.0, 7.4, u), h.y + 0.5, h.z + lerp(5.6, 4.6, u)), look: v3(h.x + 0.6, h.y - 0.55, h.z), fov: 42 }; }
  const des = t >= T.desert, u = des ? (t < T.cu ? k01(t, T.desert, T.cu) : k01(t, T.back, T.end)) : k01(t, 0, T.desert);
  const d = lerp(des ? qn('cd', 18.5) : qn('cd', 18.5) + 0.8, qn('cd', 18.5) - 1.2, easeInOut(u)), ox = lerp(qn('cx', 13.5), qn('cx', 13.5) - 1.0, u);
  return { name: des ? 'desert' : 'rain', pos: v3(mid + ox, qn('cy', 9.4), d), look: v3(mid - 0.6, 5.0, -0.3), fov: 48 };
}

// ---------------- per frame
const DROPS = [], SPL = [], PF = [];
function renderAt(t) {
  const tq = Math.round(t * 60) / 60, des = t >= T.desert, cu = t >= T.cu && t < T.back;
  DROPS.length = SPL.length = PF.length = 0;
  W.rainSet.visible = !des; W.desSet.visible = des;
  const gx = V * t, fx = gx + GAP;
  // the scooters and umbrellas
  W.sG.g.position.set(gx, 0, ZG); W.sF.g.position.set(fx, 0, ZF);
  for (const S of [W.sG, W.sF]) { const sp = -t * V / S.R; S.g.wF.rotation.z = S.g.wB.rotation.z = sp; S.g.updateMatrixWorld(true); }
  W.uG.position.set(gx + W.sG.sock.x, W.sG.deckY, ZG); W.uF.position.set(fx + W.sF.sock.x, W.sF.deckY, ZF);
  W.uF.fill(des ? lerp(0.93, 0.72, k01(t, T.desert, T.end)) : lerp(0.55, 0.96, smooth(0, 2.2, t)));
  // batteries
  const bl = des ? lerp(1, 0.12, k01(t, T.desert + 0.3, T.cu - 0.1)) : 1; W.sG.bt.draw(t >= T.cu ? 0 : bl, t >= T.cu ? Math.floor(t * 5) % 2 === 0 : true); W.sF.bt.draw(1, true);
  // ---- Gus
  const g = W.gus, sk = W.gSkin, cl = W.gCloth, pa = W.gPants;
  const SK0 = new THREE.Color('#e6d2c0'), PINK = new THREE.Color('#f09a84'), RED = new THREE.Color('#ff5a2e'), DRY = new THREE.Color('#d6c096'), CL0 = new THREE.Color('#8c919c'), PA0 = new THREE.Color('#6a7080'), DUST = new THREE.Color('#c8b088');
  const burn = des ? smooth(T.desert, T.desert + 1.0, t) : 0, red = des ? smooth(T.desert + 0.9, T.desert + 2.1, t) : 0, dry = smooth(T.back + 0.15, T.back + 1.35, t);
  sk.color.copy(SK0).lerp(PINK, burn).lerp(RED, red).lerp(DRY, dry); cl.color.copy(CL0).lerp(DUST, dry * 0.85); pa.color.copy(PA0).lerp(DUST, dry * 0.8);
  if (!des) {   // laughing and pointing at Flip's umbrella
    const lb = Math.abs(Math.sin(t * 9.5)); ride(g, W.sG, gx, ZG, t, { lean: -0.12 - 0.06 * lb, free: [nearArm(g) === 0, nearArm(g) === 1] });
    g.root.updateMatrixWorld(true); const s = nearArm(g), sh0 = g.arms[s].getWorldPosition(v3()), tgt = W.uF.position.clone().add(v3(0, 8.3, 0)), dir = tgt.sub(sh0).normalize();
    reach(g, s, sh0.clone().addScaledVector(dir, (g.J.ua + g.J.fa) * 0.97 + 0.0).add(v3(0, 0.12 * Math.sin(t * 19), 0)), v3(0, -1, 0));
    g.neck.rotation.x = -0.25 - 0.12 * lb; lookAtP(g, W.uF.position.clone().add(v3(0, 7, 6)), 0.55); g.neck.rotation.x = -0.18 - 0.14 * lb;
    face(g, Math.floor(t * 4) % 3 === 2 ? 'hysterical' : 'laugh', t, 0.2);
  } else if (t < T.back) {   // baking: hunched, wipes his brow, droops
    const wipe = t > 6.45 && t < 7.35, w = Math.sin((t - 6.45) * 13);
    ride(g, W.sG, gx, ZG, t, { lean: 0.32 + 0.05 * Math.sin(t * 2), crouch: 0.25, free: [wipe && nearArm(g) === 0, wipe && nearArm(g) === 1] });
    if (wipe) { const s = nearArm(g), h = g.head.getWorldPosition(v3()); reach(g, s, h.add(v3(0.95 + 0.06 * w, 0.75, 0.6 * w + 0.2)), v3(0, -0.4, 1)); }
    g.neck.rotation.x = cu ? -0.1 : 0.15 + 0.08 * Math.sin(t * 3); g.neck.rotation.y = cu ? -0.75 : -0.45;
    face(g, cu ? 'gasp' : t < 8.4 ? 'pain' : 'dizzy', t, 0.5);
    // sweat flying off, steam once he is red
    for (let i = 0; i < 14; i++) { const t0 = 6.25 + i * 0.21 + R1(i) * 0.1; if (t > t0 && t < t0 + 0.7 && t0 < T.cu) DROPS.push({ t0, at: g.head.getWorldPosition(v3()).add(v3(0.5 * R1(i + 3) - 0.1, 0.9 + 0.4 * R1(i + 2), 0.5 - R1(i + 5))), n: 3, speed: 3.5, up: 5, size: 0.9, ring: false }); }
    if (t > T.desert + 1.3 && !cu) for (let i = 0; i < 16; i++) { const t0 = T.desert + 1.3 + i * 0.14, u = (t - t0) / 1.1; if (u > 0 && u < 1) { const p = g.torso.getWorldPosition(v3()).add(v3(-0.6 + 1.4 * R1(i), 1.2 + R1(i + 1) * 2.8, 0.4 + R1(i + 2) * 0.6)); PF.push([p.x - 1.2 * u, p.y + 2.6 * u, p.z, (0.35 + 0.5 * u) * (1 - u) * 1.6, '#fff4ea']); } }
  } else {   // a dried-out husk
    const sh = lerp(1, 0.84, dry);
    ride(g, W.sG, gx, ZG, t, { lean: lerp(0.32, 0.4, dry), crouch: lerp(0.25, 0.42, dry), sc: [sh, lerp(1, 0.95, dry)], cad: 1.2 });
    g.neck.rotation.x = lerp(0.1, -0.12, dry); g.neck.rotation.y = -0.65; g.torso.rotation.z = 0.04 * Math.sin(t * 1.5);
    face(g, dry < 0.5 ? 'dizzy' : 'sleepy', t, 0.5);
    for (let i = 0; i < 10; i++) { const t0 = T.back + 0.3 + i * 0.35, u = (t - t0) / 0.9; if (u > 0 && u < 1) { const p = g.torso.getWorldPosition(v3()).add(v3(-0.8 + R1(i + 9) * 1.4, -0.6 + R1(i + 8) * 2.2, 0.6)); PF.push([p.x - 1.5 * u, p.y - 0.8 * u * u, p.z, 0.45 * (1 - u), '#cdb48a']); } }
  }
  // ---- Flip: calm, smiling; in the desert his bowl dribbles onto his head
  const f = W.flip; ride(f, W.sF, fx, ZF, t, { lean: 0.08, ph: 1.3 }); f.neck.rotation.y = -0.7; f.neck.rotation.x = des ? -0.05 : 0.02;
  face(f, Math.floor(t * 0.8) % 3 === 2 ? 'happy' : 'cute', t, 0.8);
  W.tube.visible = des; W.tube.position.set(fx, 0, ZF);
  if (des) { const hp = f.head.getWorldPosition(v3()).add(v3(0.45, 1.25, 0)); for (let i = 0; i < 26; i++) { const u = ((t * 1.9 + i / 26) % 1); DROPS.push(null); W.trk.push([hp.x + 0.05 * Math.sin(i * 3), W.tubeEnd.y - u * (W.tubeEnd.y - hp.y), hp.z + 0.05 * Math.cos(i * 5), 0.11]); }
    for (let i = 0; i < 12; i++) { const t0 = T.desert + i * 0.67; if (t > t0) SPL.push({ t0, at: hp.clone().add(v3(0, -0.1, 0)), n: 5, speed: 2.2, up: 3, size: 0.6, ring: false }); } }
  // ---- rain: overflow off Flip's bowl, drops off both canopies
  if (!des) for (let i = 0; i < 40; i++) { const t0 = (i * 0.15) % 6, a = R1(i) * 6.28; const src = i % 2 ? W.uF : W.uG, r = 2.7, y = i % 2 ? src.position.y + 7.2 + 1.2 : src.position.y + 7.6 - 0.2; if (t > t0) SPL.push({ t0, at: v3(src.position.x + Math.cos(a) * r, y, src.position.z + Math.sin(a) * r), n: 3, speed: 1.2, up: 1.5, size: 0.5, ring: false }); }
  W.flow.forEach((s, i) => { s.visible = !des; if (des) return; const a = [0.4, 2.2, 3.9][i] + 0.1 * Math.sin(t * 3 + i); s.position.set(W.uF.position.x + Math.cos(a) * 2.75, W.uF.position.y + 0.1, W.uF.position.z + Math.sin(a) * 2.75); s.scale.set(1, 8.35 * (0.75 + 0.25 * smooth(0.5, 2.5, t)), 1); });
  if (Q.get('dbgr')) { const c = W.flip; c.root.updateMatrixWorld(true); const o = [0, 1].map((s) => { const w = c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)), g = W.sF.grip(armSide(c, s)), sh = c.arms[s].getWorldPosition(v3()); return { s, side: armSide(c, s), wrist: w.toArray().map((x) => +x.toFixed(2)), grip: g.toArray().map((x) => +x.toFixed(2)), sh: sh.toArray().map((x) => +x.toFixed(2)), arm: +(c.J.ua + c.J.fa).toFixed(2) }; }); console.warn('DBGR', JSON.stringify(o), 'root', c.root.position.x.toFixed(2), 'fx', fx.toFixed(2)); }
  // ---- the desert's extras: tumbleweed, birds, the sun
  if (des) { const u = k01(t, 6.9, 9.25), x = lerp(gx - 4, gx + 7, u) - 3 + (t - 6.9) * 0; W.tw.visible = t > 6.9 && t < 9.25; W.tw.position.set(V * 6.9 + 15 - (t - 6.9) * 3.2, 0.75 + 0.5 * Math.abs(Math.sin(t * 5.5)), 4.4); W.tw.rotation.z = (t - 6.9) * 3.2 / 0.75; W.tw.rotation.x = 0.4; void x; } else W.tw.visible = false;
  // camera
  let sh = shotAt(t); { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { name: 'dbg', pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 45 }; } }
  if (des) { const o = new THREE.Object3D(); o.position.copy(sh.pos); o.lookAt(sh.look); o.updateMatrixWorld(true); const D = 300, hh = D * Math.tan((sh.fov / 2) * Math.PI / 180); W.desSet.sun.position.copy(o.localToWorld(v3(hh * 0.5625 * 0.55, hh * 0.72, -D))); W.desSet.sun.scale.setScalar(hh * 0.36);
    W.desSet.birds.forEach((b, i) => { b.position.copy(o.localToWorld(v3(hh * 0.5625 * (-0.1 + 0.18 * i) + (t * 4 % 30) - 10, hh * (0.62 + 0.06 * Math.sin(i * 2)), -D))); const fl = 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + i)); b.scale.set(hh * 0.05, hh * 0.025 * fl, 1); }); }
  // effects
  W.rain.visible = !des; if (!des) { const M4 = new THREE.Matrix4(), c = sh.look; for (let i = 0; i < W.rainN; i++) { const x = c.x - 22 + R1(i) * 44, z = -12 + R1(i + 0.5) * 26, y = 30 - ((t * 38 + R1(i + 0.7) * 30) % 30); M4.makeTranslation(x + y * 0.06, y, z); W.rain.setMatrixAt(i, M4); } W.rain.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 60; i++) { const t0 = Math.floor(t * 10) / 10 - (i % 6) * 0.1; SPL.push({ t0: t0 + R1(i) * 0.1, at: v3(sh.look.x - 16 + R1(i + Math.floor(t * 10) * 7) * 32, 0.02, -4 + R1(i * 3 + Math.floor(t * 10)) * 8), n: 3, speed: 1.4, up: 2.2, size: 0.45, ring: 0.18 }); } }
  W.drops.set(t, DROPS.filter(Boolean), 40); W.spl.set(t, SPL, 40);
  W.trkM.count = 0; { const M4 = new THREE.Matrix4(); W.trk.forEach((p, i) => { if (i < 40) { M4.makeScale(p[3], p[3] * 1.8, p[3]).setPosition(p[0], p[1], p[2]); W.trkM.setMatrixAt(i, M4); W.trkM.count = i + 1; } }); W.trkM.instanceMatrix.needsUpdate = true; } W.trk.length = 0;
  W.pufs.begin(); for (const p of PF) W.pufs.add(...p); W.pufs.end();
  applyEnv(ctx, des ? DES : RAIN);
  const afx = { focus: 0, streak: 0, impact: 0 }; if (t >= T.cu && t < T.cu + 0.45) Object.assign(afx, { focus: 0.7 * (1 - (t - T.cu) / 0.45), color: 'rgba(255,250,235,0.55)', cx: 0.5, cy: 0.38, inner: 0.55 }); W.afx.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: cu ? 16 : 34 });
  return sh.name;
}

// ---------------- setup
export async function setup() {
  const lineup = Q.get('lineup') ? Q.get('lineup').split(',') : null;
  ctx = await initStage('ep943', { look: 'pro', avatars: lineup || [AV.gus, AV.flip] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.3; camera.updateProjectionMatrix();
  await loadAlti(['neutral', 'happy', 'cute', 'laugh', 'hysterical', 'pain', 'dizzy', 'shocked', 'gasp', 'sleepy', 'blink']); U.skinGlow = 0.08;
  if (lineup) { const cs = lineup.map((id, i) => { const c = makeChar(id); c.root.position.set((i - (lineup.length - 1) / 2) * 3.2, 0, 0); c.root.rotation.y = 0.3; face(c, 'happy', 0); return c; }); void cs; applyEnv(ctx, DES);
    return expose(ctx, () => { frame(ctx, 0, { pos: v3(0, 4.2, 22), look: v3(0, 3.4, 0), fov: 40 }, { steady: true }); return 'lineup'; }, 0, {}); }
  await loadPF(['grass-tuft-62e90c', 'medium-rock-e08405', 'pine-tree-3ea075', 'oak-tree-50ee7c', 'red-barn-d41683', 'saguaro-cactus-6b27eb', 'saguaro-cactus-8b588d', 'prickly-pear-cactus-57e065', 'tamarisk-bush-ba4337', 'red-scoria-rock-35bb9c']);
  W.rainSet = M.rainSet(scene); W.desSet = M.desertSet(scene);
  // riders
  W.gSkin = MS({ color: '#e6d2c0', roughness: 0.7 }); W.gCloth = MS({ color: '#8c919c', roughness: 0.9 }); W.gPants = MS({ color: '#6a7080', roughness: 0.9 });
  W.gus = makeChar(AV.gus); dress(W.gus, W.gCloth, W.gPants, MS({ color: '#2f6ae0', roughness: 0.6 }), W.gSkin);
  W.flip = makeChar(AV.flip); dress(W.flip, MS({ color: '#f4f3ee', roughness: 0.85 }), MS({ color: '#e8e6df', roughness: 0.85 }), MS({ color: '#ffc21e', roughness: 0.6 }), MS({ color: '#f6dcc6', roughness: 0.7 }));
  { const f = W.flip; f.root.updateMatrixWorld(true); const bb = new THREE.Box3(); f.head.traverse((o) => { if (o.isMesh && !o.material.polygonOffset) bb.union(new THREE.Box3().setFromObject(o)); }); const hs = M.spikes(); const top = f.head.worldToLocal(v3((bb.min.x + bb.max.x) / 2, bb.max.y - (bb.max.y - bb.min.y) * qn('hy', 0.42), (bb.min.z + bb.max.z) / 2 - (bb.max.z - bb.min.z) * 0.06)); hs.position.copy(top); hs.scale.setScalar(((bb.max.x - bb.min.x) / 2) * qn('hs', 1.12) / 0.78); f.head.add(hs); }
  W.sG = M.scooter('#3a3d46', '#3a7cff'); W.sF = M.scooter('#3a3d46', '#ffcc22'); scene.add(W.sG.g, W.sF.g);
  W.uG = M.umbrella(true, 7.6, 2.75, '#23252d'); W.uF = M.umbrella(false, 7.2, 2.75, '#23252d'); scene.add(W.uG, W.uF);
  // Flip's tube: from inside the bowl over its rim and down in a curl to just above his head (in his scooter's frame)
  { const hx = 0.25 + 0.45, hy = W.sF.deckY + 7.05, s0 = v3(W.sF.sock.x + 1.2, W.sF.deckY + 7.2 + 0.7, 0); const pts = [s0, v3(W.sF.sock.x + 2.55, W.sF.deckY + 7.2 + 1.35, 0.3), v3(W.sF.sock.x + 3.05, W.sF.deckY + 7.6, 0.5), v3(hx + 0.95, hy + 0.3, 0.45), v3(hx + 0.2, hy + 0.1, 0.25)];
    W.tube = new THREE.Group(); add(W.tube, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.08, 10), new THREE.MeshPhysicalMaterial({ color: '#9fe4ff', roughness: 0.1, transparent: true, opacity: 0.6, emissive: '#3aa8d8', emissiveIntensity: 0.25 })); scene.add(W.tube); W.tubeEnd = v3(0, hy + 0.1, 0); }
  W.trk = []; W.trkM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), MS({ color: '#7fd4ff', roughness: 0.05, emissive: '#2a9ad0', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }), 40); W.trkM.frustumCulled = false; W.trkM.userData.noAO = true; scene.add(W.trkM);
  W.flow = [0, 1, 2].map(() => { const m = add(scene, new THREE.CylinderGeometry(0.05, 0.035, 1, 8).translate(0, -0.5, 0), MS({ color: '#9adcff', roughness: 0.1, transparent: true, opacity: 0.55, emissive: '#3a90c0', emissiveIntensity: 0.2 })); m.castShadow = false; return m; });
  W.tw = M.tumbleweed(); W.tw.scale.setScalar(0.85); scene.add(W.tw);
  W.rainN = 1400; W.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 1.0, 0.03), new THREE.MeshBasicMaterial({ color: '#dfe8f4', transparent: true, opacity: 0.38, depthWrite: false }), W.rainN); W.rain.frustumCulled = false; W.rain.userData.noAO = true; scene.add(W.rain);
  W.drops = splashes(scene, 300, 6, {}); W.spl = splashes(scene, 700, 6, {}); W.pufs = puff(scene, 120);
  { const rim = new THREE.DirectionalLight('#ffd2a0', qn('rim', 0.85)); rim.position.set(30, 40, -60); scene.add(rim, rim.target); W.rim = rim; const bn = new THREE.DirectionalLight('#ffb98a', qn('bn', 0.35)); bn.position.set(10, -4, 40); scene.add(bn, bn.target); }
  if (ctx.pro) ctx.pro.shutter = 0; W.afx = installActionFX(ctx);
  console.warn('ep943', JSON.stringify(W.gus.m)); { const L = []; W.flip.head.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); L.push([o.name, o.material?.name, !!o.material?.polygonOffset, o.material?.map?.image?.src?.slice(-40), b.min.y.toFixed(2), b.max.y.toFixed(2), o.visible]); } }); console.warn('HEAD', JSON.stringify(L)); }
  return expose(ctx, renderAt, 7.6, {});
}
