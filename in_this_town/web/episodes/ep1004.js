// ep1004 "Chicky's Halloween Mask (BTS)": a parody remake of YouTube Short Y4d4JO8j0LQ (Ben_L_007, 10.7 s, 9:16) on its ORIGINAL
// audio, unchanged (tools/ep1004/mkep.py, finish.py). The frame is the Short's split layout: a blurred backdrop, "Final Render" | "BTS"
// labels, the finished shot on the left and the same moment as a pastel animation-viewport playblast (rig lines, control curves) on the
// right. Every frame renders the scene twice (the BTS pass first, then the final) and a 2D canvas composes them.
// 0 Chicky to camera, talking | 0.7 whip to the mask wall, her hand points | 3.1 back to her, talking | 4.0 push-in on her eyes
// 5.2 whip to the wall, down past the troll mask to the painted bear | 7.6 whip back across the wall | 8.55 she's in a horse-head mask
// Set kit: engine/chick1004.js (metres). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?pass=bts|final (one pass, full frame)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import * as K from '../engine/chick1004.js';

const PI = Math.PI, S = 3.4, M = (x, y, z) => v3(x * S, y * S, z * S);
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1004', qn = (k, d) => +(Q.get(k) ?? d);
const REVEAL = 8.55;
const BASE = { ...DAY, ...P({ top: '#2a2018', horizon: '#3a2a20', haze: '#22180f', sunColor: '#ffbf7a', hemiSky: '#ffd8b0', hemiGround: '#7a4a30' }),
  sunDir: v3(-0.55, 0.75, 0.55), sunI: qn('sun', 2.4), hemiI: qn('hemi', 0.75), amb: 0.1, envI: 0.35, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.0), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const BTSENV = { ...BASE, ...P({ top: '#8a96b0', horizon: '#8a96b0', haze: '#8a96b0', sunColor: '#ffffff', hemiSky: '#ffffff', hemiGround: '#b8b8c8' }),
  sunDir: v3(-0.3, 0.9, 0.4), sunI: 0.9, hemiI: 1.9, amb: 0.35, envI: 0.2, bounce: 0, saturation: 1.0, contrast: 1.0, clarity: 0 };
// her lines: word times from faster-whisper (filled by tools/ep1004/mkep.py into the timeline: ctx.TL.words) + the voice envelope
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
const talkAmt = (t) => { const e = ctx.TL.env; if (!e) return 0; const i = Math.floor(t * 60); const sp = (ctx.TL.speech || []).some(([a, b]) => t >= a - 0.03 && t < b + 0.03); return sp ? clamp(e[clamp(i, 0, e.length - 1)] || 0) : 0; };

// ---- Chicky's pose, a pure function of t
const HOME = { x: 0, z: -0.25 };
function pose(t) {
  const C = W.ch, rev = t >= REVEAL;
  C.root.position.copy(M(HOME.x, 0, HOME.z)); C.root.rotation.set(0, 0, 0);
  // body yaw: faces the camera (+z), turns toward the wall (+x) when she shows the masks
  const towall = ease(0.55, 0.95, t) * (1 - ease(2.95, 3.3, t)) + ease(5.0, 5.35, t) * (1 - ease(8.05, 8.4, t));
  C.root.rotation.y = 0.55 * towall + 0.06 * Math.sin(t * 0.9);
  const br = Math.sin(t * 2.1) * 0.012;
  C.hips.position.y = K.J.hipY + br * 0.5; C.torso.rotation.set(0.02 + br, 0, 0);
  // head: looks at the camera, or the wall; a tilt on the talk beats
  C.neck.rotation.order = 'YXZ';
  C.neck.rotation.y = 0.6 * towall + 0.08 * noise1(t * 0.7);
  C.neck.rotation.x = -0.04 + 0.12 * towall * ease(5.3, 6.2, t) + (rev ? -0.05 - 0.07 * talkAmt(t) : 0);
  C.neck.rotation.z = 0.08 * Math.sin(t * 1.3) + (rev ? 0.14 * ease(REVEAL + 0.3, REVEAL + 0.9, t) : 0) + 0.1 * ease(3.35, 3.6, t) * (1 - ease(4.0, 4.3, t));
  // arms: the left (the wall side, +x) rises to point at the masks while she browses; else relaxed at the sides
  for (const a of C.arms) {
    a.sh.rotation.set(0.04, 0, 0.12 * -a.s); a.el.rotation.set(-0.15, 0, 0); a.hand.rotation.set(0, 0, 0);
    const wallArm = a.s > 0;
    if (wallArm) {
      const up = ease(0.85, 1.25, t) * (1 - ease(2.6, 3.0, t)), tap = Math.max(0, Math.sin((t - 1.3) * 5)) * 0.12 * up;
      a.sh.rotation.x = lerp(0.04, -1.12, up) - tap; a.sh.rotation.z = lerp(-0.12, -0.35, up); a.el.rotation.x = lerp(-0.15, -0.55, up) + tap;
      const up2 = ease(5.6, 6.1, t) * (1 - ease(7.3, 7.7, t));   // the second browse: a hand to the chin, considering
      a.sh.rotation.x += -0.55 * up2; a.el.rotation.x += -1.6 * up2; a.sh.rotation.z += 0.25 * up2;
    } else {
      const g = ease(3.4, 3.6, t) * (1 - ease(4.6, 4.9, t));   // a little open-hand gesture while talking
      a.sh.rotation.x -= 0.45 * g; a.el.rotation.x -= 0.7 * g; a.sh.rotation.z += 0.12 * g;
      if (rev) { const h = ease(REVEAL + 0.4, REVEAL + 0.9, t); a.sh.rotation.x -= 0.2 * h; a.sh.rotation.z += 0.25 * h; a.el.rotation.x -= 0.9 * h; }   // a hand on the hip
    }
  }
  if (rev) { const a = C.arms.find((x) => x.s > 0), h = ease(REVEAL + 0.4, REVEAL + 0.9, t); a.sh.rotation.x -= 0.2 * h; a.sh.rotation.z -= 0.25 * h; a.el.rotation.x -= 0.9 * h; }
  // legs: planted (the feet's soles on the floor; checked side-on)
  for (const l of C.legs) { l.hip.rotation.set(0, 0, 0.03 * l.s); l.knee.rotation.set(0, 0, 0); l.ank.rotation.set(0, 0, -0.03 * l.s); }
  // face: jaw from the voice, blinks, eyes on the camera / masks, brows
  const tk = talkAmt(t);
  C.jaw.rotation.x = 0.06 + 0.5 * tk;
  const bl = blink(t);
  for (const e of C.eyes) { e.lid.visible = bl > 0.02; e.lid.scale.y = Math.max(0.001, bl * 1.0); e.lid.position.y = lerp(0.05, 0.0, bl); e.ball.rotation.y = -0.25 * towall * e.s * 0 + 0.3 * towall; e.ball.rotation.x = -0.12 * towall * ease(5.3, 6.2, t); }
  for (const b of C.brows) { b.position.y = 0.39 + 0.02 * tk + 0.025 * ease(4.1, 4.4, t) * (1 - ease(4.8, 5.0, t)); }
  // the reveal: the chick head is swapped for the horse mask
  C.chickHead.visible = !rev; C.horse.visible = rev;
  if (rev) { for (const e of C.horseEyes) e.rotation.y = 0.05 * Math.sin(t * 2); }
  C.root.updateMatrixWorld(true);
}
function blink(t) { for (const b of [0.35, 2.2, 4.85, 6.7, 9.4]) { const k = (t - b) / 0.16; if (k > 0 && k < 1) return Math.sin(k * PI); } return 0; }

// ---- the final-render camera (metres). Keyframes [t, pos, look, fov]; a whip is a short eased move.
const HEAD = () => { const p = W.ch.neck.localToWorld(v3(0, 0.38, 0.08)); return [p.x / S, p.y / S, p.z / S]; };
function track(K, t) { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = easeInOut(clamp((t - a[0]) / (b[0] - a[0]))); const L = (u, v) => u.map((x, j) => lerp(x, v[j], k)); return { pos: L(a[1], b[1]), look: L(a[2], b[2]), fov: lerp(a[3], b[3], k) }; }
function camFinal(t) {
  const h = HEAD();
  const FACE = (dz, fov, dy = 0) => ({ pos: [h[0] + 0.05, h[1] - 0.05 + dy, h[2] + dz], look: [h[0], h[1] - 0.18 + dy, h[2]], fov });
  if (t < 0.7) { const c = FACE(1.95, 40); c.pos[2] -= 0.08 * t; return { name: 'face', ...c }; }
  if (t < 3.1) {   // the whip to the wall, then a slow drift across the top rows with her hand in the frame
    const K2 = [[0.7, FACE(1.9, 40).pos, FACE(1.9, 40).look, 40], [0.98, [-0.45, 1.95, 0.75], [0.95, 2.0, 0.05], 58], [3.1, [-0.42, 1.9, 0.7], [0.95, 1.9, -0.25], 58]];
    return { name: 'masks', ...track(K2, t) };
  }
  if (t < 4.0) { const k = ease(3.1, 3.38, t), f = FACE(1.85, 40), from = [[-0.42, 1.9, 0.7], [0.95, 1.9, -0.25]]; return { name: 'face', pos: from[0].map((x, j) => lerp(x, f.pos[j], k)), look: from[1].map((x, j) => lerp(x, f.look[j], k)), fov: lerp(58, 40, k) }; }
  if (t < 5.15) { const k = ease(4.0, 4.9, t), f = FACE(lerp(1.85, 1.4, k), lerp(40, 37, k), 0.08 * k); return { name: 'close', ...f }; }
  if (t < 7.6) {   // whip to the wall, then down past the troll mask to the painted bear, and hold
    const f = FACE(1.4, 37, 0.08);
    const K2 = [[5.15, f.pos, f.look, 36], [5.38, [-0.4, 1.95, 0.95], [0.95, 2.25, 0.0], 56], [6.05, [-0.35, 1.8, 0.8], [0.95, 1.72, -0.1], 50], [6.45, [-0.25, 1.75, 1.15], [0.95, 1.7, 0.5], 46], [7.6, [-0.2, 1.72, 1.12], [0.95, 1.68, 0.52], 44]];
    return { name: 'masks2', ...track(K2, t) };
  }
  if (t < REVEAL) {   // whip back up across the wall, then round to her
    const K2 = [[7.6, [-0.2, 1.72, 1.12], [0.95, 1.68, 0.52], 44], [8.05, [-0.4, 1.95, 0.75], [0.95, 2.15, 0.3], 58], [8.4, [-0.2, 1.85, 1.6], [0.6, 1.9, -0.3], 54], [REVEAL, [0.05, 1.75, 2.45], [0, 1.72, -0.25], 46]];
    return { name: 'whip', ...track(K2, t) };
  }
  const k = ease(REVEAL, 10.7, t); return { name: 'horse', pos: [0.05 - 0.04 * k, 1.75, lerp(2.45, 2.3, k)], look: [0, 1.72, -0.25], fov: 46 };
}
// ---- the BTS viewport camera: fixed and wide, slightly behind her on the far side from the wall (a playblast)
const camBTS = () => ({ name: 'bts', pos: [qn('bx', -2.6), qn('by', 2.05), qn('bz', 2.3)], look: [0.45, 1.25, -0.7], fov: qn('bf', 52) });

// ---- BTS pass: pastel clay materials on everything; final materials back afterwards
const PASTEL = ['#8fd3c6', '#e3a1b8', '#b4a4e6', '#e8d98a', '#9ec0e8', '#d8b08e', '#a8dca0', '#f0b48a'];
function setPass(bts) {
  for (const [o, fin, clay] of W.swap) o.material = bts ? clay : fin;
  W.ch.root.traverse((o) => { if (o.isMesh) o.castShadow = !bts; });
  for (const o of W.btsOnly) o.visible = bts;
  for (const o of W.finalOnly) o.visible = !bts;
}
function buildSwap(scene) {
  W.swap = []; const cache = new Map();
  const clayOf = (o, i) => {
    const n = o.userData.clay || PASTEL[i % PASTEL.length];
    if (!cache.has(n)) cache.set(n, new THREE.MeshLambertMaterial({ color: n }));
    return cache.get(n);
  };
  let i = 0;
  scene.traverse((o) => { if (!o.isMesh || o.userData.noSwap) return; W.swap.push([o, o.material, clayOf(o, (o.parent ? o.parent.id : 0) + (i++ % 3))]); });
}

// ---- the 2D compositor
function comp(btsImg, t) {
  const g = W.g, cv = W.cv, w = 1080, h = 1920, gl = ctx.renderer.domElement;
  // backdrop: the final frame zoomed, blurred and dimmed
  g.save(); g.filter = 'blur(38px) brightness(0.55) saturate(0.9)'; g.drawImage(gl, -540, -560, w * 2, h * 1.6); g.restore();
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, w, h);
  // panels: final left, BTS right; each panel is a half-size 9:16 frame
  const PY = 480, PW = 538, PH = 960;
  g.drawImage(gl, 0, 0, gl.width, gl.height, 0, PY, PW, PH);
  g.drawImage(btsImg, 0, 0, btsImg.width, btsImg.height, 542, PY, PW, PH);
  g.fillStyle = '#111'; g.fillRect(538, PY, 4, PH);
  // the BTS overlays: rig bones and control curves, projected with the BTS camera
  drawRig(g, 542, PY, PW, PH, t);
  // labels and the caption
  g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = '#ffffff';
  g.font = '800 66px ITTInter, Arial, sans-serif'; g.fillText('Final Render', 266, 430); g.fillText('BTS', 805, 430);
  g.font = '600 33px ITTInter, Arial, sans-serif'; g.shadowBlur = 6; g.shadowOffsetY = 2;
  g.fillText('Chicky picked her', 268, 1225); const l2 = 'Halloween costume', wl = g.measureText(l2).width; g.fillText(l2, 252, 1268);
  g.restore();
  // a small horse head after the caption, drawn (the Short's emoji)
  horseIcon(g, 252 + wl / 2 + 22, 1258, 30);
}
function horseIcon(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 30, s / 30);
  g.fillStyle = '#7a4424'; g.beginPath(); g.moveTo(-10, 12); g.quadraticCurveTo(-14, -6, -4, -14); g.lineTo(-2, -20); g.lineTo(2, -13); g.quadraticCurveTo(14, -8, 15, 6); g.quadraticCurveTo(15, 12, 8, 12); g.closePath(); g.fill();
  g.fillStyle = '#2a1a12'; g.beginPath(); g.ellipse(11, 7, 5, 4, 0, 0, 2 * PI); g.fill(); g.fillStyle = '#f2ece4'; g.fillRect(2, -10, 3, 14);
  g.fillStyle = '#111'; g.beginPath(); g.arc(-2, -4, 1.8, 0, 2 * PI); g.fill(); g.restore();
}
const _p = new THREE.Vector3();
function drawRig(g, ox, oy, pw, ph, t) {
  const cam = W.btsCam, C = W.ch;
  const pr = (wp) => { _p.copy(wp).project(cam); return [ox + (_p.x * 0.5 + 0.5) * pw, oy + (0.5 - _p.y * 0.5) * ph, _p.z]; };
  const wpos = (o, x = 0, y = 0, z = 0) => o.localToWorld(v3(x, y, z));
  g.save(); g.beginPath(); g.rect(ox, oy, pw, ph); g.clip();
  // control curves: big loose wire loops around the set (the Short's viewport is full of them)
  g.strokeStyle = 'rgba(20,20,24,0.7)'; g.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    const c = W.curves[i]; g.beginPath();
    for (let k = 0; k <= 48; k++) { const a = (k / 48) * 2 * PI, p = M(c.x + Math.cos(a) * c.rx, c.y + Math.sin(a) * c.ry, c.z + Math.sin(a + c.ph) * c.rz); const q = pr(p); if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }
    g.stroke();
  }
  for (const [a, b] of W.wires) { const p = pr(M(...a)), q = pr(M(...b)); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
  // the skeleton: black bones, joint rings
  g.strokeStyle = '#0c0c10'; g.lineWidth = 2.2;
  const chain = (pts) => { g.beginPath(); pts.forEach((p, i) => { const q = pr(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); };
  chain([wpos(C.hips), wpos(C.torso, 0, 0.3, 0), wpos(C.neck), wpos(C.head, 0, 0.3, 0), wpos(C.head, 0, 0.62, 0)]);
  for (const a of C.arms) chain([wpos(C.neck, 0, -0.1, 0), wpos(a.sh), wpos(a.el), wpos(a.hand), wpos(a.hand, 0, -0.16, 0)]);
  for (const l of C.legs) chain([wpos(C.hips), wpos(l.hip), wpos(l.knee), wpos(l.ank), wpos(l.ank, 0, -0.04, 0.16)]);
  g.lineWidth = 1.6;
  const ring = (o, r, axis = 'y') => { g.beginPath(); for (let k = 0; k <= 32; k++) { const a = (k / 32) * 2 * PI, lp = axis === 'y' ? v3(Math.cos(a) * r, 0, Math.sin(a) * r) : v3(0, Math.cos(a) * r, Math.sin(a) * r); const q = pr(o.localToWorld(lp)); if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke(); };
  ring(C.hips, 0.42); ring(C.torso, 0.36); ring(C.neck, 0.2); for (const a of C.arms) { ring(a.el, 0.1, 'x'); ring(a.hand, 0.1); } for (const l of C.legs) ring(l.ank, 0.14);
  // the timeline playhead strip, as a playblast would show it
  g.restore();
}

function renderScene(t, bts) {
  applyEnv(ctx, bts ? BTSENV : BASE);
  pose(t);
  for (const b of W.O.balloons) b.b.position.y = (b.y0 + 0.02 * Math.sin(t * 1.1 + b.ph)) * 1;
  for (const [i, s] of W.O.stars.entries()) s.rotation.y = 0.4 * Math.sin(t * 0.6 + i);
  const c = bts ? camBTS() : camFinal(t); let pos = c.pos.slice(), look = c.look.slice();
  if (!bts) { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); c.fov = o[6] || 50; } }
  const sh = { name: c.name, pos: M(...pos), look: M(...look), fov: c.fov };
  if (!bts) { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 3 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, dd * 0.9).add(v3(0, dd * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); }
  W.rimP.intensity = bts ? 0 : 0.9; for (const l of W.lamps) l.visible = !bts;
  setPass(bts);
  W.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shadows: !bts, shadowSpan: 10, captionsOff: 0 });
  if (bts) { W.btsCam.position.copy(ctx.camera.position); W.btsCam.quaternion.copy(ctx.camera.quaternion); W.btsCam.fov = ctx.camera.fov; W.btsCam.aspect = ctx.camera.aspect; W.btsCam.updateProjectionMatrix(); W.btsCam.updateMatrixWorld(true); }
  return c.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro' });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  U.skinGlow = 0;
  // the troll face for its mask (Alti Wyre pack, git-ignored)
  const troll = await new Promise((res) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(im, 0, 0, 512, 512); res(c); }; im.onerror = () => { const c = document.createElement('canvas'); c.width = c.height = 8; res(c); }; im.src = '/web/assets/faces/alti/10150887492.png'; });
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  W.O = K.room(R, { troll });
  const ch = W.ch = K.chicky(); ch.root.scale.setScalar(S); scene.add(ch.root);
  // clay colours for the BTS pass (the Short's viewport: teal body, pink / yellow / lavender parts, a pale wall, a blue-grey floor)
  const tag = (o, c) => o.traverse((m) => { if (m.isMesh) m.userData.clay = c; });
  tag(W.O.floor, '#8ea4c6'); tag(W.O.wall, '#e6d9a2');
  ch.root.traverse((m) => { if (m.isMesh) m.userData.clay = '#8fcfc0'; });
  ch.legs.forEach((l, i) => tag(l.hip, i ? '#b4a4e6' : '#a8b4e8')); ch.legs.forEach((l) => tag(l.ank, '#e8b0a0'));
  ch.arms.forEach((a, i) => { tag(a.sh, i ? '#e8a0a8' : '#e3c08a'); tag(a.el, '#b4a4e6'); tag(a.hand, '#b4a4e6'); });
  tag(ch.chickHead, '#d8c49a'); tag(ch.horse, '#b88a6a'); tag(ch.jaw, '#e8b0a0');
  W.O.masks.forEach((o, i) => tag(o.m, ['#8fd3e6', '#e3a1c8', '#b4a4e6', '#a8dca0', '#e8d98a'][(i * 3) % 5]));
  buildSwap(scene);
  W.btsOnly = []; W.finalOnly = [];
  // control-curve loops and stray wires for the viewport overlay (metres)
  W.curves = Array.from({ length: 9 }, (_, i) => ({ x: -0.5 + 1.4 * K.hash(i * 3.1), y: 1.6 + 1.2 * K.hash(i * 5.3), z: -1.6 + 1.8 * K.hash(i * 7.7), rx: 0.3 + 0.9 * K.hash(i + 2), ry: 0.08 + 0.3 * K.hash(i + 9), rz: 0.2 + 0.6 * K.hash(i + 4), ph: K.hash(i) * 6 }));
  W.wires = Array.from({ length: 14 }, (_, i) => [[-0.6 + 1.6 * K.hash(i * 2.3), 3.1, -1.8 + 2.4 * K.hash(i * 4.1)], [-0.4 + 1.4 * K.hash(i * 6.1), 0.6 + 1.8 * K.hash(i * 8.9), -1.5 + 2.2 * K.hash(i * 1.7)]]);
  W.btsCam = new THREE.PerspectiveCamera(56, 1080 / 1920, 0.05, 2000);
  // light: a warm shadow key (the stage sun), warm panel lights, a warm rim; the arcade glow behind her
  W.lamps = [];
  for (const [x, y, z] of W.O.lights) { const l = new THREE.PointLight('#ffb468', qn('pl', 9), 5.5 * S, 1.4); l.position.copy(M(x, y, z)); scene.add(l); W.lamps.push(l); }
  { const l = new THREE.PointLight('#ff9a5a', qn('arc', 6), 4 * S, 1.5); l.position.copy(M(-1.0, 1.5, -3.2)); scene.add(l); W.lamps.push(l); }
  { const l = new THREE.PointLight('#ffc890', qn('face', 5), 3 * S, 1.6); l.position.copy(M(0.4, 2.0, 1.4)); scene.add(l); W.lamps.push(l); }   // a warm fill on her face
  W.rimP = new THREE.DirectionalLight('#ffd2a0', 0.9); scene.add(W.rimP, W.rimP.target);
  // the compositor canvas, over everything
  const cv = W.cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none', zIndex: 50 });
  document.getElementById('stage').appendChild(cv); W.g = cv.getContext('2d');
  W.btsBuf = document.createElement('canvas'); W.btsBuf.width = 1080; W.btsBuf.height = 1920;
  const only = Q.get('pass');
  const run = (t) => {
    const acc = (f) => (ctx.pro && ctx.pro.accumulate ? ctx.pro.accumulate(f, t) : f(t));
    if (only) { cv.style.display = 'none'; return acc((u) => renderScene(u, only === 'bts')); }
    acc((u) => renderScene(u, true));
    W.btsBuf.getContext('2d').drawImage(ctx.renderer.domElement, 0, 0, 1080, 1920);
    const name = acc((u) => renderScene(u, false));
    comp(W.btsBuf, t);
    return name;
  };
  window.__ep1004 = { W, THREE, ctx };
  const out = expose(ctx, (t) => renderScene(t, false), 9.5, {});
  window.__render = run; run(0);
  return out;
}
