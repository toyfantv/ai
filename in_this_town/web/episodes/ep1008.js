// ep1008: a beat-for-beat remake of YouTube Short vx7hLjIz9dw (fiddydinky, "Gotham Chess mates you in real life", 23.27 s, 9:16)
// on its ORIGINAL audio, unchanged. The original is a 3D animation in one attic gaming bedroom, one take of whip pans:
// 0 orbit round the player at his desk | 2.0 he jumps up (behind the monitor) | 2.75 the monitor: the streamer's GUESS THE ELO
// stream | 4.0 he sits back down | 5.0 over his shoulder | 5.75 his POV: the rook sac | 7.0 over the shoulder | 8.0 POV: the
// blunder | 9.75 behind the chair, he slumps | 11.0 he stands, hands up: done for | 12.5 POV: the streamer's webcam is empty |
// 15.0 he hears the knock | 17.0 hands on hips, the troll face: a cheeky boy | 18.7 he runs into the closet | 19.93 (the one hard
// cut) a giant rook flies in and smashes the closet | 21.0 he stands in the wreck | 21.95 he shatters like a taken piece.
// The streamer is a stand-in (a generic avatar), not the real person. Props: engine/chess1008.js. Pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)
import * as THREE from 'three';
import { clamp, lerp, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { rs, reach, measure, legs } from '../engine/rig953.js';
import * as C from '../engine/chess1008.js';
const { PI, H, SEAT, MON, CLOSET, DOOR, RH } = C;

const Q = new URLSearchParams(location.search), q0 = (k, d) => +(Q.get(k) ?? d);
let ctx, S = 1; const W = {};
const k01 = (t, a, b) => clamp((t - a) / (b - a)), ez = (t, a, b) => easeInOut(k01(t, a, b));
const M = (x, y, z) => v3(x, y, z).multiplyScalar(S);
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// ---- the beats (seconds; the word times are in build/ep1008/timeline.json)
const TB = { jump: 1.95, sitBack: 4.05, sac: 6.78, blunder: 9.3, lose: 9.84, stand2: 11.0, pov3: 12.45, knock: 15.0, cheeky: 17.0, run: 18.62, cut: 19.93, hit: 20.75, wreck: 21.0, stone: 21.82, shatter: 21.95, end: 23.27 };

// ---- light: a warm amber key through the window (the sun), warm bounce, a warm desk lamp, gentle rims
const ENV = { ...DAY, ...P({ top: '#7fb6ec', horizon: '#ffe2c0', haze: '#f0d8bc', sunColor: '#ffc98e', hemiSky: '#ffe8d0', hemiGround: '#a8724a' }), sunDir: v3(0.75, 0.62, 0.32), sunI: q0('sun', 2.5), sunDisc: 0, hemiI: q0('hem', 0.78), amb: 0.12, envI: 0.35, exposure: q0('ex', 1.0), bloom: 0, vig: 0, saturation: q0('sat', 1.1), contrast: 1.05, clarity: 0.3, bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- characters
const AV = { hero: 'farm_jake_blue', host: 'farm_ep31_teen' };
function makeChar(id) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: 1 }); c.q = 1; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  c.R = c.sx[0] < 0 ? 0 : 1; c.L = 1 - c.R;   // his right / left arm index (facing +z, his right is -x)
  c.root.visible = false; return c;
}
function blond(c) {   // his hair to the original's blond: the strands' light and dark kept, the hue moved
  c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (/acc_/i.test(m.name || '') && m.map && m.map.image) {
    const im = m.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data;
    let mx = 1; for (let i = 0; i < a.length; i += 4) mx = Math.max(mx, 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]);
    for (let i = 0; i < a.length; i += 4) { const l = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / mx, k = 0.62 + 0.55 * l; a[i] = Math.min(255, 236 * k); a[i + 1] = Math.min(255, 196 * k); a[i + 2] = Math.min(255, 112 * k); }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = m.map.flipY; t.wrapS = m.map.wrapS; t.wrapT = m.map.wrapT; m.map = t; m.color.set('#ffffff'); m.needsUpdate = true; } });
}
const _bc = new THREE.Vector3();
function soleY(c) { c.root.updateMatrixWorld(true); let lo = 1e9; c.legs.forEach((l) => l.traverse((m) => { if (!m.isMesh) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); })); return lo; }
function plant(c, floor = 0) { const d = soleY(c) - floor; c.root.position.y -= d; c.root.updateMatrixWorld(true); }
function at(c, p, yaw) { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.yaw = yaw; c.root.updateMatrixWorld(true); }
const loc = (c, x, y, z) => c.root.localToWorld(v3(x, y, z));   // a point in his own frame (local units = world units)
function face(c, nm, t, ph = 0.3) { c.setFace(nm, { blink: nm === 'trolle' ? false : blinkAt(t, ph) }); }
// seated: thighs forward, shins down, the pelvis on the seat; k = 0 standing .. 1 seated
function seat(c, k, lean = 0) {
  const s = easeInOut(k);
  for (const i of [0, 1]) { c.legs[i].rotation.x = -1.5 * s; c.knee[i].rotation.x = 1.52 * s; }
  c.hips.position.y = lerp(c.hipY ?? c.hips.position.y, W.seatHip, s);
  c.torso.rotation.x = lean; c.root.updateMatrixWorld(true);
}
// the shoulders' height and a few body points, from the pose
const neckP = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()); };

// ---- the hero over time
function heroAt(t) {
  const h = W.hero, R = h.R, L = h.L, ch = W.chair, CHP = W.chairP;
  h.head.visible = true; ch.top.rotation.y = 0; ch.position.copy(CHP); ch.rotation.y = PI;
  const seatAt = (p, k = 1, lean = 0.2) => { at(h, p, PI); seat(h, k, lean); };
  const sitP = M(0.03, 0, -1.97);
  const typing = (amp = 1, ph = 0) => {   // left hand on the keys, right on the mouse, small moves
    const kb = W.kbP.clone().add(M(-0.06 + 0.03 * Math.sin(t * 9 + ph) * amp, 0.04 + 0.015 * Math.abs(Math.sin(t * 13 + ph)) * amp, 0.02)), ms = W.mouseP.clone().add(M(0.015 * Math.sin(t * 3.1) * amp, 0.05, 0.03 + 0.012 * Math.sin(t * 2.3) * amp));
    reach(h, L, kb, v3(-0.12, -1, 0.9)); reach(h, R, ms, v3(0.12, -1, 0.9));
  };
  const standP = M(0.45, 0, -1.3), midP = M(-0.45, 0, -0.95);
  if (t < TB.jump) { seatAt(sitP); typing(); h.neck.rotation.y = 0.05 * Math.sin(t * 1.3); face(h, 'focused', t, 0.2); return; }
  if (t < TB.sitBack) {   // jumps up, both arms up: Gotham is watching
    const k = ez(t, TB.jump, TB.jump + 0.22); at(h, sitP.clone().lerp(standP, k), PI + 0.35 * k); seat(h, 1 - k, 0.12 * (1 - k) - 0.1 * k); plant(h, 0); if (k < 1) h.root.position.y += M(0, 0.12, 0).y * Math.sin(k * PI);
    ch.position.copy(CHP).add(M(0, 0, 0.28 * k)); ch.top.rotation.y = 0.5 * k;
    const n = neckP(h), up = ez(t, TB.jump + 0.08, TB.jump + 0.3), wig = 0.04 * Math.sin(t * 16);
    for (const s of [0, 1]) reach(h, s, n.clone().add(loc(h, h.sx[s] * lerp(0.35, 0.55, up), lerp(-0.6, 0.75 + wig, up), 0.1).sub(h.root.position)), v3(h.sx[s] * 0.6, 0, -0.5));
    face(h, 'shocked', t, 0.5); return;
  }
  if (t < 5.0) {   // sits back down, nervous
    const k = ez(t, TB.sitBack, TB.sitBack + 0.45); at(h, standP.clone().lerp(sitP, k), PI + 0.35 * (1 - k)); seat(h, k, 0.12 * k); if (k < 1) plant(h, 0); if (k >= 1) seat(h, 1, 0.12);
    ch.position.copy(CHP).add(M(0, 0, 0.28 * (1 - k))); ch.top.rotation.y = 0.5 * (1 - k);
    if (k > 0.6) typing(0.4); else { const n = neckP(h); for (const s of [0, 1]) reach(h, s, n.clone().add(loc(h, h.sx[s] * 0.3, -0.75, 0.25).sub(h.root.position)), v3(h.sx[s] * 0.5, -1, 0)); }
    face(h, 'nervous', t, 0.4); return;
  }
  if (t < 9.75) {   // the game: the rook sac (smirk), the blunder (shocked)
    seatAt(sitP); typing(t > TB.blunder ? 0.2 : 1, 1.7);
    face(h, t < 7.95 ? 'smirk' : t < TB.blunder ? 'focused' : 'shocked', t, 0.6); h.neck.rotation.x = t > TB.blunder ? -0.08 : 0; return;
  }
  if (t < TB.stand2) {   // he lost: slumps, hands to his head
    const k = ez(t, 9.75, 10.15); seatAt(sitP, 1, lerp(0.12, 0.42, k)); h.neck.rotation.x = 0.35 * k; const n = neckP(h);
    if (k < 0.5) typing(0.2); else for (const s of [0, 1]) reach(h, s, n.clone().add(loc(h, h.sx[s] * 0.16, 0.3, 0.2).sub(h.root.position)), v3(h.sx[s] * 1, 0.2, 0.3));
    face(h, 'cry', t, 0.2); return;
  }
  if (t < TB.pov3) {   // up again, palms out: you're done for
    const k = ez(t, TB.stand2, TB.stand2 + 0.3); at(h, sitP.clone().lerp(standP, k), PI + 0.45 * k); seat(h, 1 - k, 0.15 * (1 - k)); plant(h, 0);
    ch.position.copy(CHP).add(M(0, 0, 0.28 * k)); ch.top.rotation.y = -0.4 * k;
    const n = neckP(h), u = ez(t, TB.stand2 + 0.15, TB.stand2 + 0.45), sh = 0.03 * Math.sin(t * 14);
    for (const s of [0, 1]) reach(h, s, n.clone().add(loc(h, h.sx[s] * lerp(0.25, 0.48, u), lerp(-0.7, 0.05 + sh, u), lerp(0.1, 0.32, u)).sub(h.root.position)), v3(h.sx[s] * 0.8, -1, -0.2));
    face(h, 'scared', t, 0.3); return;
  }
  if (t < TB.knock) {   // POV: back at the desk, pointing at the screen (his head hidden: the camera is his eyes)
    seatAt(sitP, 1, 0.18); h.head.visible = false; const u = ez(t, 12.6, 13.1);
    reach(h, L, W.kbP.clone().add(M(-0.05, 0.05, 0.02)), v3(-0.5, -1, 0.3));
    reach(h, R, W.mouseP.clone().add(M(0, 0.05, 0.03)).lerp(W.monC.clone().add(M(0.18 + 0.02 * Math.sin(t * 2), -0.1, 0.42)), u), v3(0.6, -1, 0.2));
    return;
  }
  if (t < TB.run) {   // he hears the knock (hand to his ear, toward the door); then the cheeky boy, hands on hips
    const k = ez(t, TB.knock, TB.knock + 0.35);
    if (t < TB.cheeky) {
      at(h, sitP.clone().lerp(midP, k), lerp(PI, yawTo(midP, M(DOOR.x, 0, 3)) - 0.5, ez(t, 15.2, 15.9))); seat(h, 1 - k, 0); plant(h, 0);
      ch.position.copy(CHP).add(M(0.25 * k, 0, 0.15 * k)); ch.top.rotation.y = 0.6 * k;
      const n = neckP(h), u = ez(t, 15.85, 16.15);
      reach(h, L, n.clone().add(loc(h, h.sx[L] * 0.3, -0.75, 0.05).sub(h.root.position)), v3(h.sx[L] * 0.5, -1, 0));
      reach(h, R, n.clone().add(loc(h, lerp(h.sx[R] * 0.3, h.sx[R] * 0.22, u), lerp(-0.75, 0.38, u), lerp(0.05, -0.02, u)).sub(h.root.position)), v3(h.sx[R] * 1, -0.6, 0));
      h.neck.rotation.y = 0.35 * u; face(h, t < 15.9 ? 'surprised' : 'suspicious', t, 0.5);
    } else {
      at(h, midP, 0.05); seat(h, 0, 0); plant(h, 0); ch.position.copy(CHP).add(M(0.25, 0, 0.15)); ch.top.rotation.y = 0.6;
      const n = neckP(h), sway = 0.02 * Math.sin(t * 3);
      for (const s of [0, 1]) reach(h, s, n.clone().add(loc(h, h.sx[s] * 0.34, -1.02, -0.04 + sway).sub(h.root.position)), v3(h.sx[s] * 1, 0.2, -0.4));
      h.torso.rotation.z = 0.04 * Math.sin(t * 2.4); face(h, 'trolle', t);
    }
    return;
  }
  ch.position.copy(CHP).add(M(0.25, 0, 0.15)); ch.top.rotation.y = 0.6;
  const inside = M(CLOSET.x - 0.1, 0.06, CLOSET.z), front = M(CLOSET.x + 0.75, 0, CLOSET.z);
  if (t < TB.cut) {   // he runs to the closet, steps in, turns round
    const P0 = midP, d1 = P0.distanceTo(front), u = k01(t, TB.run, 19.45), e = easeInOut(u);
    let p, yaw;
    if (u < 1) { p = P0.clone().lerp(front, e); yaw = yawTo(P0, front); } else { const k = ez(t, 19.45, 19.8); p = front.clone().lerp(inside, k).setY(0); yaw = lerp(-PI / 2, -PI / 2 - PI, ez(t, 19.55, 19.9)); }
    at(h, p, yaw); const dist = u < 1 ? d1 * e : d1 + front.distanceTo(inside) * ez(t, 19.45, 19.8), gait = u < 1 ? 0.75 * Math.sin(PI * clamp(u * 1.3)) : 0.25 * (1 - ez(t, 19.6, 19.85));
    legs(h, dist / M(0.72, 0, 0).x * PI, gait, 0); plant(h, u < 1 ? 0 : 0.06 * S * ez(t, 19.45, 19.6));
    h.torso.rotation.x = u < 1 ? 0.15 : 0; for (const s of [0, 1]) { const sw = Math.sin(dist / M(0.72, 0, 0).x * PI) * (s ? 1 : -1) * gait; h.arms[s].rotation.x = -sw * 0.9; h.elbow[s].rotation.x = -0.5; }
    face(h, 'scared', t, 0.3); return;
  }
  // in the closet, facing the room
  at(h, inside, PI / 2); seat(h, 0, 0); plant(h, 0.06 * S);
  const n = neckP(h), u = t < TB.wreck ? 0 : ez(t, TB.wreck, TB.wreck + 0.2);
  for (const s of [0, 1]) reach(h, s, n.clone().add(loc(h, h.sx[s] * lerp(0.22, 0.4, u), lerp(-0.85, -0.2, u), lerp(-0.08, 0.25, u)).sub(h.root.position)), loc(h, h.sx[s] * 0.15, -1, -0.3).sub(h.root.position));
  face(h, t < TB.wreck ? 'scared' : 'terrified', t, 0.3);
}
// his materials to white marble (the moment before he breaks): k 0..1, restored from the originals every frame
function stone(k) {
  if (k <= 0 && !W.stoned) return; W.stoned = k > 0;
  for (const [m, o] of W.heroMats) { if (k <= 0) { m.color.copy(o.color); m.map = o.map; } else { m.color.copy(o.color).lerp(W.marbleC, k); m.map = k > 0.55 ? W.marbleTex : o.map; } m.needsUpdate = true; }
}

// ---- the streamer (his webcam, far away in its own little room)
function hostAt(t, live) {
  const g = W.host, p = W.studioP;
  W.hostChair.visible = true; W.hostChair.top.rotation.y = 0;
  if (live) { g.root.visible = false; W.hostChair.top.rotation.y = 0.35 * Math.sin(t * 0.9 + 0.5) * Math.exp(-Math.max(0, t - 12.4) * 0.25) + 0.25; return; }
  at(g, p.clone().add(M(0, 0, 0.05)), 0); seat(g, 1, 0.08);
  const n = neckP(g), u = 0.5 + 0.5 * Math.sin(t * 2.2);
  reach(g, g.R, n.clone().add(loc(g, g.sx[g.R] * 0.3, lerp(-0.55, -0.35, u), 0.45).sub(g.root.position)), v3(g.sx[g.R] * 0.6, -1, 0.2));
  reach(g, g.L, n.clone().add(loc(g, g.sx[g.L] * 0.32, -0.62, 0.42).sub(g.root.position)), v3(g.sx[g.L] * 0.6, -1, 0.2));
  g.neck.rotation.y = 0.12 * Math.sin(t * 1.7); g.neck.rotation.x = 0.05 * Math.sin(t * 2.9);
  face(g, t < 3.6 ? 'smug' : 'happy', t, 0.8);
}

// ---- the camera: keys (t, pos, look, fov) in metres; eased between keys; 'cut' holds the previous key until its time
const KEYS = [
  [0.0, [-1.45, 1.62, 0.15], [0.0, 0.95, -2.3], 64], [0.85, [1.35, 1.58, -0.1], [0.0, 0.95, -2.3], 64], [1.3, [-0.15, 1.5, 0.35], [0.0, 0.95, -2.3], 64],
  [1.8, [1.65, 1.55, -0.7], [0.0, 0.92, -2.2], 64],
  [2.02, [1.4, 1.62, -2.9], [0.25, 1.1, -1.35], 64], [2.62, [1.36, 1.6, -2.86], [0.28, 1.08, -1.35], 64],
  [2.8, [0.0, 1.06, -1.98], [0.0, 1.12, -2.78], 58], [3.9, [0.0, 1.07, -2.1], [0.0, 1.13, -2.78], 56],
  [4.15, [1.65, 1.45, -2.75], [-0.1, 1.0, -1.75], 64], [4.95, [1.6, 1.46, -2.7], [-0.1, 1.0, -1.8], 64],
  [5.3, [0.62, 1.55, -1.05], [0.0, 1.0, -2.75], 64], [5.7, [0.55, 1.5, -1.12], [0.0, 1.05, -2.75], 64],
  ['pov', 5.85, 6.95], [7.05, [-0.5, 1.45, -1.3], [0.12, 1.08, -2.75], 62], [7.9, [-0.42, 1.42, -1.4], [0.12, 1.08, -2.75], 60],
  ['pov', 8.05, 9.6], [9.8, [0.05, 1.05, -0.55], [0.0, 1.02, -2.6], 64], [10.2, [0.08, 1.08, -0.6], [0.0, 1.02, -2.6], 64],
  [10.35, [1.95, 1.6, -0.95], [0.0, 1.0, -2.25], 62], [10.9, [1.88, 1.6, -1.0], [0.0, 1.0, -2.25], 62],
  [11.1, [1.4, 1.62, -2.9], [0.25, 1.1, -1.35], 64], [12.35, [1.36, 1.6, -2.86], [0.25, 1.1, -1.35], 64],
  ['pov', 12.55, 15.0], [15.3, [1.25, 1.55, -2.6], [-0.35, 1.15, -0.95], 64], [16.9, [1.1, 1.52, -2.5], [-0.35, 1.15, -0.95], 62],
  [17.1, [-0.45, 1.25, 0.95], [-0.45, 1.0, -0.95], 66], [18.45, [-0.45, 1.26, 0.8], [-0.45, 1.0, -0.95], 64],
  [18.72, [0.9, 1.6, -2.3], [-1.2, 1.0, 0.4], 64], [19.15, [0.0, 1.55, -0.9], [-2.4, 1.0, 1.35], 64], [19.85, [-1.1, 1.45, 0.75], [-2.95, 1.1, 1.4], 64],
  ['cut', TB.cut], [TB.cut, [1.2, 1.45, -1.1], [-1.6, 1.08, 1.1], 66], [TB.hit, [0.85, 1.4, -0.75], [-2.3, 1.05, 1.3], 64], [TB.wreck - 0.01, [0.82, 1.4, -0.72], [-2.3, 1.05, 1.3], 64],
  ['cut', TB.wreck], [TB.wreck, [-1.0, 1.35, 1.5], [-2.9, 1.05, 1.36], 62], [TB.end, [-0.72, 1.45, 1.55], [-2.9, 0.95, 1.36], 64],
];
const isPov = (t) => KEYS.some((k) => k[0] === 'pov' && t >= k[1] - 0.12 && t < k[2] + 0.1);
function povCam(t) { const h = W.hero; h.root.updateMatrixWorld(true); const n = h.neck.getWorldPosition(v3()); const pos = n.clone().add(M(0.02, q0('povy', 0.3), q0('povz', 0.1))); const look = W.monC.clone().add(M(0.02 * Math.sin(t * 0.7), -q0('povl', 0.3), 0)); return { name: 'pov', pos, look, fov: q0('povf', 70) }; }
function camAt(t) {
  const dc = Q.get('dbgcam'); if (dc) { const a = dc.split(',').map(Number); return { name: 'dbg', pos: M(a[0], a[1], a[2]), look: M(a[3], a[4], a[5]), fov: a[6] || 60 }; }
  for (const k of KEYS) if (k[0] === 'pov' && t >= k[1] && t < k[2]) return povCam(t);
  // keys as resolved camera states (a pov entry resolves to the pov camera at its ends)
  const ks = []; for (const k of KEYS) { if (k[0] === 'pov') { ks.push({ t: k[1], f: () => povCam(k[1]) }); ks.push({ t: k[2] - 1e-4, f: () => povCam(k[2]) }); } else if (k[0] === 'cut') ks.push({ t: k[1], cut: true }); else ks.push({ t: k[0], f: () => ({ pos: M(...k[1]), look: M(...k[2]), fov: k[3] }) }); }
  let i = 0; while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
  const a = ks[i].cut ? ks[i + 1] : ks[i], b = ks.slice(i + 1).find((x) => !x.cut) || a;
  const cutAhead = ks[i + 1] && ks[i + 1].cut;
  if (!b || a === b || cutAhead || t <= a.t) { const s = (a.f || b.f)(); return { name: 'k' + i, ...s }; }
  const A = a.f(), B = b.f(), e = easeInOut(k01(t, a.t, b.t));
  // look blending through a direction (a whip pan swings the view, not the look point)
  const da = A.look.clone().sub(A.pos).normalize(), db = B.look.clone().sub(B.pos).normalize(), pos = A.pos.clone().lerp(B.pos, e);
  const dl = A.pos.distanceTo(A.look) * (1 - e) + B.pos.distanceTo(B.look) * e, dir = da.clone().lerp(db, e).normalize();
  return { name: 'k' + i, pos, look: pos.clone().addScaledVector(dir, dl), fov: lerp(A.fov, B.fov, e), whip: da.angleTo(db) / Math.max(0.05, b.t - a.t) };
}

// ---- shards: deterministic ballistic pieces that settle on the floor
function shardSys(n, geo, mat) { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; W.scene.add(im); return { im, list: [] }; }
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
function shardsAt(sys, t) {
  const g = 9.8 * S * 1.3; let n = 0;
  for (const p of sys.list) {
    const tau = t - p.t0; if (tau < 0) continue;
    const floor = (p.p0.x < (CLOSET.x + CLOSET.d / 2) * S && Math.abs(p.p0.z - CLOSET.z * S) < CLOSET.w * S / 2 ? 0.06 * S : 0) + p.sz * 0.25;
    const a = 0.5 * g, b = p.v.y, c = p.p0.y - floor, th = (b + Math.sqrt(b * b + 4 * a * c)) / (2 * a);
    let x, y, z, rt;
    if (tau < th) { x = p.p0.x + p.v.x * tau; z = p.p0.z + p.v.z * tau; y = p.p0.y + p.v.y * tau - a * tau * tau; rt = tau; }
    else { const sl = 0.22 * (1 - Math.exp(-(tau - th) * 5)); x = p.p0.x + p.v.x * (th + sl); z = p.p0.z + p.v.z * (th + sl); y = floor; rt = th + sl * 0.5; }
    // keep the pieces out of the closet's back and the walls
    x = Math.max(x, (CLOSET.x - CLOSET.d / 2 + 0.05) * S); x = Math.min(x, (C.ROOM.x1 - 0.1) * S); z = clamp(z, (C.ROOM.z0 + 0.1) * S, (C.ROOM.z1 - 0.1) * S);
    _e.set(p.r0.x + p.w.x * rt, p.r0.y + p.w.y * rt, p.r0.z + p.w.z * rt); _q.setFromEuler(_e); _s.setScalar(p.sz);
    _m4.compose(_s.set(x, y, z), _q, v3(p.sz, p.sz * (p.sy || 1), p.sz)); sys.im.setMatrixAt(n, _m4); if (p.col) sys.im.setColorAt(n, p.col); n++;
  }
  sys.im.count = n; sys.im.instanceMatrix.needsUpdate = true; if (sys.im.instanceColor) sys.im.instanceColor.needsUpdate = true;
}

// ---- the shots
function hideAll() { W.rook.visible = false; W.host.root.visible = false; W.mon.cam.visible = false; for (const s of [W.sh.hero, W.sh.rook, W.sh.wood]) s.im.count = 0; }
function render(t) {
  hideAll(); applyEnv(ctx, ENV); const cam = ctx.camera, h = W.hero;
  stone(t >= TB.stone && t < TB.shatter ? k01(t, TB.stone, TB.shatter - 0.03) : 0);
  heroAt(t); h.root.visible = t < TB.shatter; if (isPov(t)) h.head.visible = false;
  // the monitor
  const live = t >= TB.pov3, stream = (t >= 2.0 && t < 5.45) || live;
  const page = live ? W.pages.live : stream ? W.pages.stream : t < TB.sac ? W.pages.s0 : t < TB.blunder ? W.pages.s1 : t < TB.lose ? W.pages.s2 : W.pages.s3;
  if (W.mon.screenMat.map !== page) { W.mon.screenMat.map = page; W.mon.screenMat.needsUpdate = true; }
  // fans cycle colour
  W.mon.fans.forEach((f, i) => f.material.emissive.setHSL((t * 0.15 + i * 0.12) % 1, 0.9, 0.55));
  // the closet doors: he opens them, gets in, pulls them shut; the rook breaks them
  const op = t < 18.95 ? 0 : t < 19.55 ? ez(t, 18.95, 19.2) : 1 - ez(t, 19.55, 19.9);
  W.room.door.rotation.y = t >= TB.cut - 0.3 ? -1.75 * ez(t, TB.cut - 0.3, TB.cut - 0.1) : 0;
  W.closet.doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * 1.7 * op; d.visible = t < TB.hit; });
  // the rook: in through the door, across the room, into the closet
  if (t >= TB.cut - 0.4 && t < TB.hit) {
    W.rook.visible = true; const u = k01(t, TB.cut - 0.25, TB.hit), A = M(DOOR.x, 1.05, 3.4), B = M(CLOSET.x + CLOSET.d / 2 + 0.25, 1.0, CLOSET.z), p = A.clone().lerp(B, u); p.y += Math.sin(u * PI) * 0.35 * S;
    const dir = B.clone().sub(A).normalize(); W.rook.position.copy(p); W.rook.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); W.rook.rotateY(t * 7); W.rook.rotateZ(0.25 * Math.sin(t * 5));
    W.rook.position.addScaledVector(dir, -RH * 0.5 * S);
  }
  if (t >= TB.hit) { shardsAt(W.sh.wood, t); shardsAt(W.sh.rook, t); }
  if (t >= TB.shatter) shardsAt(W.sh.hero, t);
  // the streamer's webcam (rendered into the monitor's inset while the stream page is on screen)
  const sh = camAt(t);
  if (stream) {
    W.mon.cam.visible = true; hostAt(t, live); const r = ctx.renderer, sun = ctx.sun, cs = sun.castShadow; sun.castShadow = false;
    r.setRenderTarget(W.rt); r.render(W.scene, W.cam2); r.setRenderTarget(null); sun.castShadow = cs;
  }
  // effects: focus lines on the two shocks, streaks on the whips and the flying rook, one impact frame on the hit
  let focus = 0, streak = 0, angle = 0, impact = 0, cx = 0.5, cy = 0.45;
  if (t >= 2.05 && t < 2.62) focus = 0.75; if (t >= TB.blunder && t < 9.6) { focus = 0.6; cy = 0.4; }
  if (t >= 17.15 && t < 17.5) focus = 0.45;
  if (t >= TB.cut + 0.2 && t < TB.hit) { streak = 0.7; angle = 0.12; }
  if (sh.whip && sh.whip > 6) { streak = Math.max(streak, clamp((sh.whip - 6) / 10) * 0.8); angle = 0; }
  if (t >= TB.hit && t < TB.hit + 2 / 60) impact = 1;
  W.afx.set(t, { focus, streak, angle, cx, cy, impact });
  const u = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); u.uTime.value = t;
  if (t >= TB.hit && t < TB.hit + 0.35) { K.setImpactTargetWorldPos(W.impact, M(CLOSET.x + 0.3, 1.1, CLOSET.z), sh.pos ? cam : cam); u.uShockwaveProgress.value = k01(t, TB.hit, TB.hit + 0.35); u.uShockwaveStrength.value = 0.5; }
  const shake = t >= TB.hit && t < TB.wreck + 0.3 ? 1.6 * Math.exp(-(t - TB.hit) * 4) : t >= TB.shatter && t < TB.shatter + 0.5 ? 0.5 * Math.exp(-(t - TB.shatter) * 5) : 0;
  frame(ctx, t, sh, { steady: true, shake, shadowSpan: 9 * S, capT: t });
  // the captions pop once per three-word group (the original's style), not on every word
  const cc = ctx.TL.captions, ci = cc.findIndex((c) => t >= c.start && t < c.end);
  if (ci >= 0) { let g = ci; while (g > 0 && cc[g - 1].text === cc[ci].text) g--; const a = clamp((t - cc[g].start) / 0.16), sc = a < 1 ? lerp(0.6, 1.08, easeOut(a)) : 1.08 - 0.08 * clamp((t - cc[g].start - 0.16) / 0.1); ctx.cap.style.transform = `scale(${sc.toFixed(3)})`; }
}

export async function setup() {
  ctx = await initStage('ep1008', { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 2000; camera.updateProjectionMatrix(); if (ctx.pro) ctx.pro.shutter = 0;
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1300px', webkitTextStroke: '13px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', fontWeight: '900', fontStyle: 'normal', color: '#ffffff' }); ctx.capFade = false;
  { const st = document.createElement('style'); st.textContent = '#cap .yellow { color: #ffc81e; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'focused', 'shocked', 'nervous', 'smirk', 'cry', 'scared', 'surprised', 'suspicious', 'trolle', 'terrified', 'smug', 'happy', 'blink']); U.skinGlow = 0.08;
  W.hero = makeChar(AV.hero); blond(W.hero); W.host = makeChar(AV.host);
  S = W.hero.m.hip / q0('hipm', 0.7); W.S = S;   // units a metre: his hip joint stands 0.9 m up
  W.seatHip = (SEAT + 0.07) * S;
  const R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.R = R;
  W.room = C.room(R); W.mon = C.desk(R);
  W.chair = C.chair(); W.chair.scale.setScalar(S); scene.add(W.chair); W.chairP = M(0.03, 0, -1.99);
  W.closet = C.closet(); W.closet.position.set(CLOSET.x, 0, CLOSET.z); W.closet.rotation.y = PI / 2; R.add(W.closet);
  W.rook = C.rook(); W.rook.scale.setScalar(S); scene.add(W.rook);
  W.kbP = M(-0.2, C.DESK.top + 0.03, -2.33); W.mouseP = M(0.42, C.DESK.top + 0.01, -2.33); W.monC = M(MON.x, MON.y, MON.z);
  W.pages = { s0: C.chessSite(0), s1: C.chessSite(1), s2: C.chessSite(2), s3: C.chessSite(3), stream: C.streamPage(1, false), live: C.streamPage(1, true) };
  { const cr = C.CAMR, m = W.mon.cam; m.position.set((cr.x + cr.w / 2) / 1280 * MON.w - MON.w / 2, MON.h / 2 - (cr.y + cr.h / 2) / 720 * MON.h, 0.004); m.scale.set(cr.w / 1280 * MON.w, cr.h / 720 * MON.h, 1); }
  // the streamer's room: far off (x +60 m), a warm lamp, shelves, a chess board, his chair; the webcam camera faces him
  { const g = new THREE.Group(); g.position.set(60, 0, 0); R.add(g); W.studio = g;
    const wl = C.ctex(512, 512, (x, w) => { x.fillStyle = '#3a2a24'; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#40302a' : '#352620'; x.fillRect(i * 64, 0, 64, w); } }, { repeat: [3, 1] });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), C.std('#ffffff', { map: wl, roughness: 0.9 })); back.position.set(0, 1.5, -1.2); g.add(back);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), C.std('#5a3a28')); fl.rotation.x = -PI / 2; g.add(fl);
    for (const sy of [1.3, 1.75, 2.2]) { C.box(g, 1.4, 0.03, 0.25, C.std('#8a5a34'), 1.2, sy, -1.05); for (let i = 0; i < 8; i++) C.box(g, 0.05, 0.25 + 0.06 * H(i * sy), 0.18, C.std(['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#8e44ad'][i % 5]), 0.6 + i * 0.07, sy + 0.14, -1.05); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.34), C.glow('#ffd23a', 1.3)); sign.position.set(-1.1, 1.9, -1.18); g.add(sign);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), C.std('#ffffff', { map: C.ctex(512, 512, (x) => C.drawBoard(x, C.POS.b0, 0, 0, 512, { coords: false })) })); bm.position.set(-1.1, 1.25, -1.18); g.add(bm);
    const lp = new THREE.PointLight('#ffb878', 3.2 * S * S, 6 * S, 1.6); lp.position.set(0.9, 2.2, 1.0); g.add(lp); const lp2 = new THREE.PointLight('#ff9a5a', 1.6 * S * S, 6 * S, 1.6); lp2.position.set(-1.6, 1.6, 0.4); g.add(lp2);
    W.studioP = M(60, 0, 0); }
  W.hostChair = C.chair(); W.hostChair.scale.setScalar(S); W.hostChair.position.copy(W.studioP); scene.add(W.hostChair);
  W.cam2 = new THREE.PerspectiveCamera(44, C.CAMR.w / C.CAMR.h, 0.05 * S, 50 * S); W.cam2.position.copy(M(60, 1.25, 1.55)); W.cam2.lookAt(M(60, 1.08, 0));
  W.rt = new THREE.WebGLRenderTarget(768, Math.round(768 * C.CAMR.h / C.CAMR.w), { samples: 4 }); W.rt.texture.colorSpace = THREE.SRGBColorSpace; W.mon.camMat.map = W.rt.texture; W.mon.camMat.needsUpdate = true;
  // lights: the warm desk lamp, a ceiling light, a warm rim from behind the desk
  const lamp = new THREE.PointLight('#ffbe7a', q0('lamp', 1.6) * S * S, 5 * S, 1.7); lamp.position.copy(W.mon.lampP.clone().multiplyScalar(S)); scene.add(lamp);
  const ceil = new THREE.PointLight('#ffd8a8', q0('ceil', 1.4) * S * S, 9 * S, 1.6); ceil.position.copy(M(-0.6, 2.5, -0.4)); scene.add(ceil);
  const led = new THREE.PointLight('#ff9a50', 0.8 * S * S, 2.5 * S, 1.8); led.position.copy(M(0, 0.7, -2.9)); scene.add(led);
  W.rim = new THREE.DirectionalLight('#ffd9a8', q0('rim', 0.55)); W.rim.position.copy(M(-3, 4, -8)); scene.add(W.rim, W.rim.target);
  // the marble he turns into, and the three shard sets
  W.marbleC = new THREE.Color('#e9e7e2'); W.marbleTex = W.rook.children[0].material.map;
  W.heroMats = []; W.hero.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (!m.emissiveMap && !W.heroMats.find((x) => x[0] === m)) W.heroMats.push([m, { color: m.color.clone(), map: m.map }]); });
  W.sh = {
    hero: shardSys(320, K.createShardGeometry(), C.std('#ffffff', { roughness: 0.32, map: W.marbleTex })),
    rook: shardSys(70, K.createDebrisChunkGeometry(), C.std('#ffffff', { roughness: 0.3, map: W.marbleTex })),
    wood: shardSys(90, new THREE.BoxGeometry(1, 1, 1), C.std('#ffffff', { roughness: 0.6 })),
  };
  // the hero's pieces: points on his body as he stands in the closet the moment before
  heroAt(TB.shatter - 0.01); W.hero.root.updateMatrixWorld(true);
  const pts = []; W.hero.root.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position || !o.visible) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += Math.max(1, Math.floor(pa.count / 60))) pts.push(v3().fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld)); });
  const ctr = W.hero.root.position.clone().add(M(0, 1.0, 0)), cc = new THREE.Color();
  for (let i = 0; i < 320; i++) { const p0 = pts[Math.floor(H(i * 3.7) * pts.length)].clone(), out = p0.clone().sub(ctr).setY(0).normalize(); const hgt = (p0.y - W.hero.root.position.y) / (1.8 * S);
    W.sh.hero.list.push({ p0, v: out.multiplyScalar((0.3 + 0.6 * H(i)) * S).add(M(0.4 + 0.6 * H(i * 5), 0.3 + 0.8 * H(i * 7), (H(i * 9) - 0.5) * 0.6)), t0: TB.shatter + 0.12 * (1 - hgt) * H(i * 2) , sz: (0.06 + 0.07 * H(i * 11)) * S, sy: 1, r0: v3(H(i) * 6, H(i * 2) * 6, H(i * 3) * 6), w: v3(H(i * 4) * 10 - 5, H(i * 5) * 10 - 5, H(i * 6) * 10 - 5), col: cc.setHSL(0.08, 0.05, 0.78 + 0.18 * H(i * 13)).clone() }); }
  const hit = M(CLOSET.x + CLOSET.d / 2 + 0.2, 1.0, CLOSET.z);
  for (let i = 0; i < 70; i++) { const a = H(i) * PI * 2;
    W.sh.rook.list.push({ p0: hit.clone().add(M(Math.cos(a) * 0.3 * H(i * 3), (H(i * 4) - 0.3) * 1.2, Math.sin(a) * 0.4 * H(i * 5))), v: M(0.6 + 1.6 * H(i * 7), 0.4 + 1.6 * H(i * 8), (H(i * 9) - 0.5) * 3.2), t0: TB.hit, sz: (0.08 + 0.12 * H(i * 11)) * S, r0: v3(H(i) * 6, H(i * 2) * 6, 0), w: v3(H(i * 4) * 14 - 7, H(i * 5) * 14 - 7, 0), col: cc.setHSL(0.1, 0.05, 0.86 + 0.1 * H(i * 13)).clone() }); }
  for (let i = 0; i < 90; i++) {
    W.sh.wood.list.push({ p0: M(CLOSET.x + CLOSET.d / 2 + 0.02, 0.15 + 1.9 * H(i * 3), CLOSET.z + (H(i * 4) - 0.5) * CLOSET.w * 0.95), v: M(0.8 + 2.6 * H(i * 7), 0.2 + 1.8 * H(i * 8), (H(i * 9) - 0.5) * 4), t0: TB.hit, sz: (0.05 + 0.06 * H(i * 11)) * S, sy: 3 + 4 * H(i * 12), r0: v3(H(i) * 6, H(i * 2) * 6, H(i * 3) * 6), w: v3(H(i * 4) * 18 - 9, H(i * 5) * 18 - 9, H(i * 6) * 18 - 9), col: cc.set(H(i * 13) > 0.5 ? '#e0bc8c' : '#c99a62').clone() }); }
  W.afx = installActionFX(ctx);
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  return expose(ctx, render, 17.5, {});
}
