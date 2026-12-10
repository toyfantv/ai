// ep1009 "The Pale Lady Lost Her Husband": a beat-for-beat 3D remake of YouTube Short IwJF3NCRmEU (WhyNot? ComicDubs, comic by Catarium,
// 11.8 s) on its ORIGINAL audio, unchanged (tools/ep1009/mkep.py). The comic's panels become shots in a warm-lit gothic garden hall;
// its speech balloons stay balloons (an HTML layer over the render, comic lettering in Gochi Hand), timed to the voices.
// 0 "Oh." 0.64 "Oh no." | 1.6 "Oh dear." | 2.5 "Nobody move." 3.44 (off screen) "My lady?" | 4.18 "I lost my husband." 5.5 "Oh..."
// 5.96 "Now be careful where you step." | 7.64 floor level: "He is very tiny" | 8.7 "and blends in with the tiles." | 10.8 "Why..."
// (the husband, nose to the tiles, the Lady's hem sliding in; the comic's grey for the last panel).
// Set kit: engine/palelady1009.js (metres; M() = 3.4 units a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, noise1 } from '../engine/core.js';
import { loadAlti, altiCanvas } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as PL from '../engine/palelady1009.js';

const { S, M, hash } = T7, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1009', qn = (k, d) => +(Q.get(k) ?? d);
const BASE = { ...DAY, ...P({ top: '#3a2618', horizon: '#5a3a22', haze: '#3a2618', sunColor: '#ffe2c0', hemiSky: '#fff0e2', hemiGround: '#9a7a5a' }),
  sunDir: v3(-0.5, 0.78, 0.55), sunI: qn('sun', 2.3), hemiI: qn('hemi', 0.7), amb: 0.1, envI: 0.4, bounce: 0.3, exposure: qn('ex', 0.8),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.04), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// where things stand (metres)
const LADY = { x: -0.62, z: -0.45 }, CHAIR = { x: 0.38, z: -0.72, ry: -0.38 }, HUSB = { x: 0.2, z: -0.16, ry: 0.0 };

// ---- the Lady's poses: arms [[fwd, out, elbow, twist] right (-x), left (+x)], bend, head
const POSE = {
  rest: { arms: [[0.12, 0.14, 0.25], [0.12, 0.14, 0.25]], bend: 0.02 },
  alarm: { arms: [[0.7, 1.15, 2.1, 0.2], [0.7, 1.15, 2.1, -0.2]], bend: -0.08, headX: -0.08 },
  dear: { arms: [[1.25, -0.42, 2.05], [1.25, -0.42, 2.05]], bend: 0.12, headX: 0.18 },
  stop: { arms: [[1.45, 0.12, 0.12, 0.3], [0.15, 0.18, 0.4]], bend: -0.06, headX: -0.04 },
  chest: { arms: [[0.15, 0.1, 0.35], [0.95, -0.5, 1.75]], bend: 0.14, headX: 0.32, headZ: -0.12 },
  point: { arms: [[0.95, 0.32, 0.18], [0.25, 0.12, 0.35]], bend: 0.3, headX: 0.42 },
  tiny: { arms: [[1.05, 0.15, 1.45], [0.2, 0.12, 0.3]], bend: 0.12, headX: 0.25, headZ: 0.22 },
};
// [t, pose, yaw]
const KEYS = [[0, 'alarm', 0.05], [1.4, 'alarm', 0.05], [1.6, 'dear', 0.5], [2.3, 'dear', 0.5], [2.5, 'stop', -0.05], [4.0, 'stop', -0.05], [4.2, 'chest', -0.55],
  [5.85, 'chest', -0.55], [6.1, 'point', 0.55], [7.4, 'point', 0.55], [7.6, 'tiny', 0.45], [10.45, 'tiny', 0.45], [10.7, 'point', 0.7]];
function ladyAt(t) {
  let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = easeInOut(clamp((t - a[0]) / Math.max(1e-3, b[0] - a[0])));
  const A = POSE[a[1]], B = POSE[b[1]], mix = (p, q) => lerp(p ?? 0, q ?? 0, k);
  const p = { arms: [0, 1].map((j) => [0, 1, 2, 3].map((n) => mix(A.arms[j][n], B.arms[j][n]))), bend: mix(A.bend, B.bend), headX: mix(A.headX, B.headX), headY: 0, headZ: mix(A.headZ, B.headZ) };
  const yaw = lerp(a[2], b[2], k);
  if (t < 1.4) { p.headY = 0.35 * Math.sin(t * 9) * smooth(0.75, 0.85, t) * (1 - smooth(1.25, 1.4, t)); p.arms.forEach((r, j) => { r[1] += 0.12 * Math.sin(t * 18 + j * 2) * smooth(0.0, 0.1, t); }); }   // "Oh no": a frantic look round
  if (t > 2.46 && t < 2.76) p.arms[0][0] += 0.15 * Math.sin((t - 2.46) / 0.3 * PI);   // the "stop" hand snaps out
  if (t > 7.6 && t < 10.3) { const pinch = 0.08 * Math.sin(t * 6); p.arms[0][2] += pinch; }
  return { p, yaw };
}

// ---- comic balloons (screen pixels on the 1080 x 1920 frame). kind: 'lady' (rounded, tail), 'off' (round, an off-screen voice), 'whisper'
// [t0, t1, text, x, y, w, tailX, tailY, kind]   x, y = the balloon's centre; tail = where its point goes
const BAL = [   // word times: faster-whisper on the original (video-farm assets/youtube/IwJF3NCRmEU/analysis/words.json)
  [0.0, 0.62, 'OH', 300, 420, 230, 420, 600, 'lady'], [0.62, 1.42, 'OH NO', 300, 420, 300, 430, 600, 'lady'],
  [1.56, 2.3, 'OH DEAR', 780, 520, 330, 640, 700, 'lady'],
  [2.46, 4.05, 'NOBODY|MOVE', 790, 430, 330, 640, 600, 'lady'], [3.4, 4.05, 'MY|LADY?', 860, 1500, 270, 0, 0, 'off'],
  [4.14, 5.92, 'I LOST|MY|HUSBAND', 300, 380, 330, 460, 560, 'lady'], [5.48, 5.92, 'OH...', 230, 1500, 270, 0, 0, 'off'],
  [5.92, 7.44, 'NOW|BE|CAREFUL', 260, 380, 280, 400, 560, 'lady'], [6.5, 7.44, 'WHERE|YOU STEP', 800, 560, 300, 640, 640, 'lady'],
  [7.6, 8.68, 'HE IS|VERY', 260, 360, 270, 0, 0, 'lady'], [8.2, 8.68, 'TINY', 800, 1480, 330, 0, 0, 'lady'],
  [8.68, 10.5, 'AND|BLENDS|IN', 260, 360, 270, 0, 0, 'lady'], [9.7, 10.5, 'WITH THE|TILES', 800, 1480, 360, 0, 0, 'lady'],
  [10.76, 99, 'WHY...', 470, 1080, 0, 0, 0, 'whisper'],
];
function balloonSVG(b, t) {
  const [t0, , text, x, y, w, tx, ty, kind] = b, lines = text.split('|');
  const pop = 0.82 + 0.18 * easeOut(clamp((t - t0) / 0.09));
  if (kind === 'whisper') {   // small shaky lettering, no balloon (the comic's "WHY...")
    const n = Math.min(text.length, Math.floor((t - t0) / 0.07) + 1);
    return `<div style="position:absolute;left:${x}px;top:${y}px;transform:rotate(-62deg) scale(${pop.toFixed(3)});transform-origin:0 0;font:84px Gochi;letter-spacing:4px;color:#111;-webkit-text-stroke:1px #111">${text.slice(0, n)}</div>`;
  }
  const lh = kind === 'off' ? 66 : 64, fs = kind === 'off' ? 62 : 58, h = lines.length * lh + (kind === 'off' ? 70 : 56);
  let shape;
  if (kind === 'off') shape = `<ellipse cx="${w / 2 + 10}" cy="${h / 2 + 10}" rx="${w / 2}" ry="${h / 2}" fill="#fff" stroke="#111" stroke-width="7"/>`;
  else {
    const r = Math.min(60, h / 2), bx = 10, by = 10;
    let tail = '';
    if (tx || ty) {   // tail from the balloon's edge toward (tx, ty)
      const dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ex = w / 2 + 10 + ux * Math.min(w * 0.42, Math.abs(dx) + 20), ey = h / 2 + 10 + uy * (h / 2 - 4);
      const px = ex + ux * 70, py = ey + uy * 70, nx = -uy * 26, ny = ux * 26;
      tail = `<path d="M${ex + nx},${ey + ny} L${px},${py} L${ex - nx},${ey - ny} Z" fill="#fff" stroke="#111" stroke-width="7" stroke-linejoin="round"/>`;
    }
    shape = tail + `<rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="#fff" stroke="#111" stroke-width="7"/>` + (tail ? tail.replace(/stroke="#111" stroke-width="7"/, 'stroke="none"').replace(/L/, 'L') : '');
  }
  const txt = lines.map((s, i) => `<text x="${w / 2 + 10}" y="${10 + h / 2 + (i - (lines.length - 1) / 2) * lh + fs * 0.35}" text-anchor="middle" font-family="Gochi" font-size="${fs}" fill="#111" stroke="#111" stroke-width="1.2">${s}</text>`).join('');
  const W0 = w + 120, H0 = h + 120;
  return `<svg width="${W0}" height="${H0}" viewBox="-50 -50 ${W0} ${H0}" style="position:absolute;left:${x - w / 2 - 60}px;top:${y - h / 2 - 60}px;overflow:visible;transform:scale(${pop.toFixed(3)});transform-origin:${w / 2 + 60}px ${h / 2 + 60}px">${shape}${txt}</svg>`;
}
function balloons(t) {
  const on = BAL.filter((b) => t >= b[0] && t < b[1]);
  const html = on.map((b) => balloonSVG(b, t)).join('');
  if (html !== W.balLast) { W.bal.innerHTML = html; W.balLast = html; }
}

// ---- cameras (metres): [name, t0, t1, fn(u, t) -> { pos, look, fov }]
const LH = () => { W.lady.head.updateMatrixWorld(true); const p = W.lady.head.localToWorld(v3(0, 0.08, 0)); return [p.x / S, p.y / S, p.z / S]; };
const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
function handP() { W.hus.hand.updateMatrixWorld(true); const p = W.hus.hand.localToWorld(v3(-0.02, 0, 0)); return [p.x / S, p.y / S, p.z / S]; }
const SHOTS = [
  ['oh', 0, 1.42, (u) => ({ pos: L3([0.1, 1.45, 3.9], [0.0, 1.55, 3.45], u), look: [-0.4, 1.62, -0.5], fov: 50 })],
  ['dear', 1.42, 2.3, (u) => ({ pos: L3([1.55, 1.85, 1.75], [1.45, 1.9, 1.55], u), look: [-0.55, 1.82, -0.45], fov: 44 })],
  ['move', 2.3, 4.05, (u, t) => { const k = easeOut(smooth(2.46, 2.78, t)); return { pos: L3([-0.45, 1.5, 3.5], [-0.5, 1.72, 2.55], 0.15 + 0.85 * k), look: [-0.6, 1.72, -0.45], fov: 48 - 2 * u }; }],
  ['lost', 4.05, 5.92, (u) => ({ pos: L3([-2.25, 1.05, 2.5], [-2.05, 1.0, 2.25], u), look: [-0.15, 1.05, -0.4], fov: 54 })],
  ['careful', 5.92, 7.44, (u) => ({ pos: L3([0.75, 1.35, 3.3], [0.7, 1.25, 3.0], u), look: [-0.15, 0.95, -0.4], fov: 54 })],
  ['tiny', 7.44, 8.68, (u) => { const h = handP(); return { pos: L3([h[0] - 0.24, 0.045, h[2] + 0.36], [h[0] - 0.2, 0.05, h[2] + 0.3], u), look: [h[0] + 0.07, 0.03, h[2] - 0.02], fov: 42 }; }],
  ['tiles', 8.68, 10.5, (u) => { const h = handP(); return { pos: L3([h[0] + 0.02, 0.5, h[2] + 0.42], [h[0] + 0.05, 0.42, h[2] + 0.36], u), look: [h[0] + 0.06, 0.0, h[2] - 0.03], fov: 44 }; }],
  ['why', 10.5, 99, (u) => { const h = handP(); return { pos: L3([h[0] + 0.15, 0.05, h[2] + 0.2], [h[0] + 0.13, 0.046, h[2] + 0.175], u), look: [h[0] - 0.01, 0.03, h[2] - 0.035], fov: 52 }; }],
];

function renderAt(t) {
  const mono = t >= 10.5;
  applyEnv(ctx, { ...BASE, saturation: mono ? 0.0 : BASE.saturation, contrast: mono ? 1.12 : BASE.contrast });
  // the Lady
  const { p, yaw } = ladyAt(t); const L = W.lady;
  L.setPose(p); L.root.rotation.y = yaw;
  let lx = LADY.x, lz = LADY.z; if (t > 10.5) { const k = easeInOut(smooth(10.55, 11.7, t)); lx += 0.07 * k; lz += 0.18 * k; }   // she glides toward him
  L.root.position.copy(M(lx, 0, lz)); L.root.position.y += 0.004 * S * Math.sin(t * 1.7);
  L.crown.rotation.set(0.03 * noise1(t * 0.7), 0.04 * noise1(t * 0.5 + 3), 0.03 * noise1(t * 0.6 + 7));
  // the husband: claws twitch; on "Why..." the hand reaches a little further
  const H = W.hus; H.claws.forEach((c, i) => { c.rotation.y = 0.12 * Math.sin(t * 5 + i) * smooth(7.4, 7.6, t); });
  H.hand.rotation.z = 0.1 * smooth(10.7, 11.3, t); H.head.rotation.y = 0.0;
  const face = t < 10.5 ? 'sad' : 'cry'; if (W.faceNow !== face) { W.faceNow = face; H.faceMat.map = W.faces[face]; H.faceMat.needsUpdate = true; }
  // the shot
  const sh0 = SHOTS.find((s) => t >= s[1] && t < s[2]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh0[1]) / (Math.min(sh0[2], ctx.dur) - sh0[1]));
  W.scene.updateMatrixWorld(true);
  const c = sh0[3](u, t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || 50; } }
  const sh = { name: sh0[0], pos: M(...pos), look: M(...look), fov };
  // dust motes in the window light
  { const d = W.dust, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < d.count; i++) { const x = -3.5 + 7 * hash(i * 1.3) + 0.15 * Math.sin(t * 0.3 + i), y = 0.1 + 4.2 * ((hash(i * 2.1) + t * 0.01 * (0.5 + hash(i))) % 1), z = -2.4 + 5 * hash(i * 3.7) + 0.15 * Math.cos(t * 0.25 + i * 2), s = 0.002 + 0.0025 * hash(i * 5); m4.compose(M(x, y, z), q, v3(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, m4); } d.instanceMatrix.needsUpdate = true; }
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 3 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.7).add(v3(0, dd * 0.9, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); }
  // flicker of the sconce flames
  W.flames.forEach((f, i) => { const k = 1 + 0.12 * noise1(t * 6 + i * 3) + 0.05 * Math.sin(t * 23 + i); f.light.intensity = f.base * k; f.mesh.scale.setScalar(k); });
  let afx = {};
  if (t > 2.46 && t < 2.92) afx = { focus: 0.9 * (1 - smooth(2.72, 2.92, t)), cx: 0.5, cy: 0.33 };   // "NOBODY MOVE": anime focus lines
  if (t > 8.2 && t < 8.5) afx = { focus: 0.55 * (1 - smooth(8.36, 8.5, t)), cx: 0.42, cy: 0.5 };   // "TINY"
  W.fxA.set(t, afx);
  balloons(t);
  frame(ctx, t, sh, { steady: sh.name === 'why' || sh.name === 'tiny', shadowSpan: sh.name === 'tiny' || sh.name === 'tiles' || sh.name === 'why' ? 3 : 14, captionsOff: 0 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.02; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  { const st = document.createElement('style'); st.textContent = "@font-face { font-family: 'Gochi'; src: url('/web/fonts/GochiHand-Regular.ttf') format('truetype'); }"; document.head.appendChild(st); await document.fonts.load('60px Gochi'); }
  W.bal = document.createElement('div'); Object.assign(W.bal.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none', overflow: 'hidden' });
  document.getElementById('stage').insertBefore(W.bal, document.getElementById('black'));
  await loadAlti(['sad', 'cry']);
  W.faces = Object.fromEntries(['sad', 'cry'].map((n) => { const tx = new THREE.CanvasTexture(altiCanvas(n)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return [n, tx]; }));
  await loadPF(['berry-bush-ee4812', 'tropical-fern-bush-c70147', 'fern-clump-90ff4b', 'hanging-vine-run-4184f3', 'wall-torch-sconce-6ddb52', 'flower-planter-550bfb']);
  const eggs = await Promise.all(['llamacorn', 'roblox_song'].map(async (n) => { const tx = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; return tx; }));
  // the hall
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.O = PL.hall(R, { eggs });
  const ch = PL.armchair(); ch.position.set(CHAIR.x, 0, CHAIR.z); ch.rotation.y = CHAIR.ry; R.add(ch);
  // garden beds under the windows, vines from the beam, ferns at the column feet
  for (const [x, z, s, id] of [[-2.9, -2.15, 1.25, 'berry-bush-ee4812'], [-1.65, -2.2, 1.1, 'tropical-fern-bush-c70147'], [-0.5, -2.15, 1.2, 'berry-bush-ee4812'], [0.75, -2.25, 1.15, 'tropical-fern-bush-c70147'],
    [1.75, -2.15, 1.25, 'berry-bush-ee4812'], [3.0, -2.2, 1.15, 'tropical-fern-bush-c70147'], [-3.9, -1.2, 1.0, 'fern-clump-90ff4b'], [3.95, -1.0, 1.0, 'fern-clump-90ff4b'], [-1.4, -1.85, 0.8, 'fern-clump-90ff4b']]) scene.add(pf(id, { x: x * S, z: z * S, s, ry: hash(x * 3) * 6 }));
  for (const x of [-3.0, -1.6, -0.6, 0.9, 1.9, 3.1]) scene.add(pf('hanging-vine-run-4184f3', { x: x * S, y: 4.52 * S, z: (PL.HALL.z0 + 0.45) * S, s: 1.0 + 0.3 * hash(x), ry: 0 }));
  scene.add(pf('flower-planter-550bfb', { x: -3.3 * S, z: 0.6 * S, s: 1.1, ry: 0.4 }));
  // light: a warm shadow key (the stage sun, from the front left), warm sconces, window glow from behind, a gentle rim
  W.flames = [];
  for (const x of [-1.12, 1.12]) {
    scene.add(pf('wall-torch-sconce-6ddb52', { x: x * S, y: 1.75 * S, z: (PL.HALL.z0 + 0.45) * S, s: 1.0 }));
    const l = new THREE.PointLight('#ffb070', qn('pl', 8), 5 * S, 1.4); l.position.copy(M(x, 2.25, PL.HALL.z0 + 0.75)); scene.add(l);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05 * S, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffcf7a', toneMapped: false })); fl.scale.set(1, 1.6, 1); fl.position.copy(M(x, 2.16, PL.HALL.z0 + 0.62)); scene.add(fl);
    W.flames.push({ light: l, base: l.intensity, mesh: fl });
  }
  for (const x of [-2.25, 0, 2.25]) { const l = new THREE.PointLight('#ffc890', qn('wl', 5), 5 * S, 1.5); l.position.copy(M(x, 2.4, PL.HALL.z0 + 0.6)); scene.add(l); }
  { const l = new THREE.PointLight('#ffc890', qn('fl', 3), 4 * S, 1.6); l.position.copy(M(0.6, 0.6, 1.2)); scene.add(l); }   // warm bounce off the tiles, reaches the husband
  W.rimP = new THREE.DirectionalLight('#ffd2a0', qn('rim', 0.9)); scene.add(W.rimP, W.rimP.target);
  { const n = 160, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.32, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  // the cast
  const L = W.lady = PL.lady(); L.root.scale.setScalar(S); scene.add(L.root);
  const H = W.hus = PL.husband(W.faces.sad); H.root.scale.setScalar(S); H.root.position.copy(M(HUSB.x, 0, HUSB.z)); H.root.rotation.y = HUSB.ry; scene.add(H.root);
  W.fxA = installActionFX(ctx);
  window.__ep1009 = { W, THREE, ctx };
  return expose(ctx, renderAt, 4.6, {});
}
