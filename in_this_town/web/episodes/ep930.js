// ep930 "Gus's Safety Show": an original kids'-TV parody, 17.8 s, 9:16. Gus the Huggosaurus (our own Tripo-made felt triceratops)
// hosts Studio Safety Day; a kid asks about the big red lever. New lines + a synthesized soundtrack (tools/ep930). Warm, vivid, samples 1.
// Every state is a pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, smooth, easeOut, v3 } from '../engine/core.js';
import { makeCharacter, pose } from '../engine/character.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
const Q = new URLSearchParams(location.search), H = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const T = { kid: 4.6, oh: 7.15, pull: 9.8, all: 10.6, blast: 12.55, calm: 14.8, end: 17.8 };
let ctx; const W = {};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
const rb = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, r), cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const ENV = { ...DAY, ...P({ top: '#3a2418', horizon: '#5a3a24', haze: '#4a2e1c', sunColor: '#ffc587', hemiSky: '#c8d0e8', hemiGround: '#7a4a28' }), sunDir: v3(-0.5, 0.75, 0.7), sunI: 2.0, hemiI: 1.0, amb: 0.12, envI: 0.4, bounce: 0.3, exposure: 1.2, sunDisc: 0, bloom: 0, vig: 0, saturation: 1.0, contrast: 1.0, clarity: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0 };

// ---- Gus
const JAW = { y: +(Q.get('jy') ?? 0.655), x: +(Q.get('jx') ?? 0.1) };
function jaw(o) {
  const P0 = o.geometry.attributes.position, n = P0.count, pos = new Float32Array(n * 3), d = new Float32Array(n * 3); let hit = 0;
  for (let i = 0; i < n; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i); pos.set([x, y, z], i * 3); const k = smooth(JAW.x, JAW.x + 0.1, x) * smooth(0.565, 0.6, y) * (1 - smooth(JAW.y - 0.015, JAW.y + 0.005, y)) * (1 - smooth(0.12, 0.17, Math.abs(z))); if (k > 0.01) hit++; d[i * 3 + 1] = -0.035 * k; d[i * 3] = -0.008 * k; }
  o.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.geometry.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; o.geometry.morphTargetsRelative = true; o.updateMorphTargets(); console.warn('jaw verts ' + hit);
}
const GH = 9.2;
async function loadGus() {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const g = (await L.loadAsync('/web/assets/models/tripo930_gus/model.glb')).scene;
  const root = new THREE.Group(); g.scale.setScalar(GH); g.rotation.y = -Math.PI / 2; root.add(g); root.updateMatrixWorld(true);
  const B = {}; g.traverse((o) => { if (o.isMesh) { jaw(o); W.jaw = o; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } if (o.isBone) { const n = o.name.replace(/^mixamorig:?/, ''); B[n] = o; o.userData = { q: o.quaternion.clone(), w: o.getWorldQuaternion(new THREE.Quaternion()), pw: o.parent.getWorldQuaternion(new THREE.Quaternion()) }; } });
  // rotate a bone about the body's own axes (x side, y up, z front), from the bind pose
  const rot = (n, x, y = 0, z = 0) => { const b = B[n]; if (!b) return; const { q, pw } = b.userData, r = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); b.quaternion.copy(pw.clone().invert().multiply(r).multiply(pw).multiply(q)); };
  const reset = () => Object.values(B).forEach((b) => b.quaternion.copy(b.userData.q));
  return { root, g, B, rot, reset };
}
function talk(t, who) { const l = ctx.TL.lines.find((l) => l.role === who && t >= l.start && t < l.end); return l ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17) * Math.sin(t * 6.1 + 1)) : 0; }
function poseGus(t) {
  const G = W.gus, R = G.rot, k = talk(t, 'gus'), b = Math.sin(t * 5.2), wave = t < 2 ? smooth(0.1, 0.4, t) * (1 - smooth(1.7, 2, t)) : 0, mad = smooth(T.pull, T.pull + 0.5, t) * (1 - smooth(T.calm, T.calm + 0.3, t)), pull = smooth(T.pull - 0.5, T.pull - 0.1, t) * (1 - smooth(T.pull + 0.7, T.pull + 1, t)), up = smooth(T.all, T.all + 0.3, t) * (1 - smooth(T.calm - 0.2, T.calm + 0.2, t));
  W.jaw.morphTargetInfluences[0] = lerp(-0.5, 1.1, k); G.reset(); const sway = (1 - mad) * b * 0.05;
  R('Spine', -0.06 * up + 0.03 * k, 0, sway); R('Neck', 0.04 * k, 0, 0); R('Head', -0.1 * k + 0.08 * up + 0.14 * mad * (1 - up), lerp(0, t > T.kid && t < T.oh ? -0.4 : 0, 1) , 0.1 * Math.sin(t * 2.3) * (1 - mad));
  R('LeftArm', 0.35 * up - 0.25 * pull, 0, 0.9 * up + (0.3 * k) * (1 - up) - 0.05 * pull); R('RightArm', 0.35 * up, 0, -(0.9 * up + 1.1 * wave + 0.3 * k * (1 - up))); R('RightForeArm', 0, 0, -wave * (0.5 + 0.4 * Math.sin(t * 13)));
  G.root.position.y = Math.abs(b) * 0.1 * (1 - mad); G.root.scale.set(1 + 0.012 * k, 1 - 0.015 * k + 0.015 * up, 1 + 0.012 * k);
}

function grip(t) {
  const k = smooth(T.pull - 0.5, T.pull - 0.15, t) * (1 - smooth(T.pull + 0.45, T.pull + 0.8, t)); if (k <= 0) return;
  const G = W.gus; W.ball.updateWorldMatrix(true, false); const target = W.ball.getWorldPosition(v3(0, 0, 0)).add(v3(-0.15, 0.3, 0.35));
  for (let n = 0; n < 4; n++) for (const name of ['LeftForeArm', 'LeftArm']) { const b = G.B[name]; G.root.updateMatrixWorld(true); const o = b.getWorldPosition(v3(0, 0, 0)), h = G.B.LeftHandMiddle1.getWorldPosition(v3(0, 0, 0)), q = new THREE.Quaternion().setFromUnitVectors(h.sub(o).normalize(), target.clone().sub(o).normalize()); q.slerp(new THREE.Quaternion(), 1 - k); const pw = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(pw.clone().invert().multiply(q).multiply(pw)); }
  G.root.updateMatrixWorld(true); if (Q.get('dbg')) console.warn('grip ' + t + ' gap ' + G.B.LeftHandMiddle1.getWorldPosition(v3(0, 0, 0)).distanceTo(target).toFixed(2));
}
// ---- the studio
function stage(scene) {
  const G = new THREE.Group(); scene.add(G);
  const plank = tex(1024, 1024, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = ['#b5713c', '#a8662f', '#c07c46', '#9c5c2c'][i % 4]; x.fillRect(i * 64, 0, 64, h); x.fillStyle = 'rgba(60,28,8,.55)'; x.fillRect(i * 64, 0, 2, h); for (let j = 0; j < 30; j++) { x.fillStyle = 'rgba(70,35,10,.10)'; x.fillRect(i * 64 + H(i * 31 + j) * 60, H(j * 7 + i) * h, 2, 120); } } }); plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
  add(G, new THREE.PlaneGeometry(120, 120), std('#fff', { map: plank, roughness: 0.45 }), 0, 0, 0, -Math.PI / 2);
  const rug = tex(1024, 1024, (x) => { ['#1f8a86', '#f3d9a4', '#e0683a', '#f3d9a4', '#f0a63c', '#1f8a86'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(512, 512, 510 - i * 82, 0, 7); x.fill(); }); }); add(G, new THREE.CircleGeometry(8.5, 72), std('#fff', { map: rug, roughness: 1 }), 0, 0.03, 1, -Math.PI / 2);
  // backdrop: painted hills, sun rays and the show's sign
  const bd = tex(2048, 2048, (x, w, h) => { x.fillStyle = '#f7c66a'; x.fillRect(0, 0, w, h); x.save(); x.translate(1024, 1150); for (let i = 0; i < 28; i++) { x.rotate(Math.PI / 14); x.fillStyle = i % 2 ? '#f5b24e' : '#fbd88c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(1900, -210); x.lineTo(1900, 210); x.fill(); } x.restore(); [['#3fa08c', 1250, 120], ['#2b8678', 1430, 90], ['#5aa64a', 1600, 110]].forEach(([c, y, a], k) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, y + a * Math.sin(i * 0.0042 + k * 2)); x.lineTo(w, h); x.fill(); }); for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffe9a8', '#f2754a', '#fff'][i % 3]; x.beginPath(); x.arc(H(i) * w, 1680 + H(i * 3) * 340, 11, 0, 7); x.fill(); } });
  add(G, new THREE.PlaneGeometry(44, 44), std('#fff', { map: bd, roughness: 1 }), 0, 16, -11);
  const sign = tex(2048, 512, (x) => { x.fillStyle = '#b5362c'; x.fillRect(0, 0, 2048, 512); x.strokeStyle = '#ffe2a0'; x.lineWidth = 22; x.strokeRect(34, 34, 1980, 444); x.fillStyle = '#fff3d0'; x.font = '900 190px ITTInter'; x.textAlign = 'center'; x.fillText('STUDIO', 1024, 225); x.fillStyle = '#ffd24a'; x.fillText('SAFETY DAY', 1024, 425); });
  W.sign = new THREE.Group(); W.sign.position.set(0, 17.2, -9.8); G.add(W.sign); add(W.sign, rb(13, 3.5, 0.5), std('#8a2820'), 0, 0, 0); add(W.sign, new THREE.PlaneGeometry(12.6, 3.15), std('#fff', { map: sign }), 0, 0, 0.27); for (let i = 0; i < 26; i++) { const a = i / 26, s = a * 32 % 16; const x = i < 13 ? -6.3 + i * 1.05 : 6.3 - (i - 13) * 1.05; add(W.sign, new THREE.SphereGeometry(0.17, 14, 10), std('#ffe6a0', { emissive: '#ffb84a', emissiveIntensity: 1.2 }), x, i < 13 ? 1.75 : -1.75, 0.3); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) add(G, cyl(0.75, 0.85, 34, 18), std(i % 2 ? '#a32c28' : '#8a2220', { roughness: 0.95 }), s * (9.6 + i * 1.15), 16, -8 + i * 0.8);   // curtains
  for (const [x, z, r, c] of [[-6.8, -6, 1.6, '#e0683a'], [-8.4, -4, 1.1, '#1f8a86'], [7.4, -7, 1.3, '#f0a63c']]) { add(G, cyl(0.18, 0.28, 4.5), std('#8a5a30'), x, 2.2, z); add(G, new THREE.SphereGeometry(r, 28, 20), std(c, { roughness: 0.95 }), x, 4.6 + r * 0.4, z); }   // lollipop trees
  ['#e0683a', '#1f8a86', '#f0a63c'].forEach((c, i) => add(G, rb(1.5, 1.5, 1.5, 0.15), std(c), -6.6 + (i % 2) * 1.7, 0.75 + (i === 2 ? 1.5 : 0), -2.6 - i * 0.1, 0, 0.3 * i));
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(-8 + i * 4, 23, -2); g.rotation.x = 0.5; G.add(g); add(g, cyl(0.6, 0.8, 1.5), std('#22242a', { metalness: 0.5 })); add(g, new THREE.CircleGeometry(0.62, 24), std('#fff', { emissive: '#ffd08a', emissiveIntensity: 1.6 }), 0, -0.77, 0, Math.PI / 2); } add(G, rb(26, 0.35, 0.35), std('#2a2c32'), 0, 24, -2);
  // the confetti machine + its lever
  const M = W.machine = new THREE.Group(); M.position.set(5.6, 0, -1.0); M.rotation.y = -0.15; G.add(M);
  add(M, rb(3.8, 4.4, 3.2, 0.35), std('#1f8a86', { metalness: 0.25, roughness: 0.4 }), 0, 2.2, 0); add(M, cyl(1.9, 0.75, 2.2, 36), std('#f0b23c', { metalness: 0.5, roughness: 0.3, side: 2 }), 0, 5.4, 0); for (const y of [0.5, 3.9]) add(M, rb(3.95, 0.3, 3.35, 0.1), std('#f3d9a4'), 0, y, 0);
  const lab = tex(1024, 512, (x) => { x.fillStyle = '#f3d9a4'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#8a2820'; x.font = '900 128px ITTInter'; x.textAlign = 'center'; x.fillText('CONFETTI', 512, 215); x.font = '900 84px ITTInter'; x.fillText('1 PINCH ONLY', 512, 370); }); add(M, new THREE.PlaneGeometry(2.7, 1.35), std('#fff', { map: lab }), 0, 2.7, 1.62);
  W.lever = new THREE.Group(); W.lever.position.set(-2.1, 2.7, 1.0); M.add(W.lever); add(M, rb(0.5, 0.9, 0.9), std('#33363c', { metalness: 0.6 }), -2.0, 2.5, 0.8); add(W.lever, cyl(0.12, 0.12, 2.1), std('#c8ccd2', { metalness: 0.9, roughness: 0.25 }), -0.2, 1.05, 0); W.ball = add(W.lever, new THREE.SphereGeometry(0.42, 28, 20), std('#e02a20', { roughness: 0.3 }), -0.2, 2.2, 0);
  W.beacon = add(M, new THREE.SphereGeometry(0.4, 20, 14), std('#e03a20', { emissive: '#ff3a10', emissiveIntensity: 0 }), 1.4, 4.75, 1.1);
}
// ---- the young audience (seen from behind or in a row facing Gus) and the confetti
const KIDS = [[-4.6, 3.6, '#e88a3c', '#6a3c1c'], [-6.4, 1.2, '#3a9a8e', '#2a1a10'], [4.6, 3.8, '#d85a4a', '#c08a3a']];
function kids(scene) { W.kids = KIDS.map(([x, z, shirt, hair], i) => { const c = makeCharacter({ shirt, hair, pants: '#33486a', female: i === 0, caustic: false, scale: 0.82, skin: ['#f1c7a1', '#c98d5c', '#e8b48a'][i] }); c.root.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(c.root); return c; }); }
function poseKids(t) { W.kids.forEach((c, i) => { const [x, z] = KIDS[i], run = smooth(T.blast + 0.1, T.blast + 0.3, t), d = Math.max(0, t - T.blast - 0.15) * 9, dir = x < 0 ? -1 : 1, ask = i === 0 && t > T.kid && t < T.oh; const ex = t > T.blast ? 'shock' : 'neutral'; if (c.expr !== ex) c.setFace(ex); pose(c, 'idle', t + i); c.root.visible = t < T.calm - 0.3 && !(t > T.oh && t < T.blast); c.root.position.set(x * (1 - 0.25 * run) , 0, z + d * 0.75); c.root.rotation.y = lerp(Math.atan2(-x, 1 - z), dir * 0.15, run); if (ask) { c.root.rotation.y = 1.0; c.arms[1].rotation.x = -2.7; c.neck.rotation.x = -0.3; } if (run > 0.5) { const s = Math.sin(t * 17 + i * 2); c.legs[0].rotation.x = s; c.legs[1].rotation.x = -s; c.arms.forEach((a, j) => { a.rotation.x = -2.8 + 0.3 * Math.sin(t * 20 + j); }); } }); }
const NC = 4200, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = v3(0, 0, 0), _s = v3(1, 1, 1);
function confetti(scene) { const I = W.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.27), std('#fff', { side: 2, roughness: 0.6 }), NC); const C = ['#f0a63c', '#1f9a94', '#e8552e', '#ffe08a', '#e0405a', '#4a9ae0'].map((c) => new THREE.Color(c)); for (let i = 0; i < NC; i++) I.setColorAt(i, C[i % 6]); I.frustumCulled = false; I.castShadow = true; scene.add(I); }
function poseConfetti(t) { const I = W.conf; for (let i = 0; i < NC; i++) { const t0 = T.blast + H(i) * H(i * 1.9) * 1.6, a = t - t0; if (a < 0) { _m.makeScale(0, 0, 0); I.setMatrixAt(i, _m); continue; } const an = H(i * 2.3) * 6.283, v = (4 + 17 * H(i * 3.1)) * (1 - Math.exp(-a * 1.3)) / 1.3, x = 5.6 + Math.cos(an) * v - 5.0 * (1 - Math.exp(-a)), z = -2.4 + Math.sin(an) * v * 0.9 + 3 * (1 - Math.exp(-a)), vy = 16 + 14 * H(i * 5.7), drag = (1 - Math.exp(-a * 1.8)) / 1.8, y = 6.2 + vy * drag - 5.2 * Math.max(0, a - 0.25), g = 0.05 + H(i * 8.1) * 0.22, fl = y > g; if (t >= T.calm - 1e-3 && Math.max(g, y) > 0.5 && z > 1.2 && Math.abs(x) < 4.2) { _m.makeScale(0, 0, 0); I.setMatrixAt(i, _m); continue; } _p.set(x + (fl ? 0.3 * Math.sin(a * 4 + i) : 0), Math.max(g, y), z); if (fl) _e.set(a * (3 + 5 * H(i)), a * 4 * H(i * 1.7), i); else _e.set(-Math.PI / 2 + 0.3 * (H(i * 4) - 0.5), 0, i); _m.compose(_p, _q.setFromEuler(_e), _s); I.setMatrixAt(i, _m); } I.instanceMatrix.needsUpdate = true; }

const SHOTS = [
  { name: 'hello', t0: () => 0, t1: () => T.kid, f: (u) => ({ pos: v3(lerp(-1.5, 0.8, u), 5.6, lerp(21, 17.5, u)), look: v3(0.4, 6.4, -1), fov: 52 }) },
  { name: 'kid', t0: () => T.kid, t1: () => T.oh, f: (u) => ({ pos: v3(lerp(0.4, 0, u), 4.2, 10.6), look: v3(-4.0, 3.5, 3.2), fov: 48 }) },
  { name: 'oh', t0: () => T.oh, t1: () => T.pull - 0.35, f: (u) => ({ pos: v3(-1.6, 6.2, lerp(12.5, 11, u)), look: v3(0.9, 5.9, 0), fov: 52 }) },
  { name: 'lever', t0: () => T.pull - 0.35, t1: () => T.all, f: (u) => ({ pos: v3(2.4, 5.8, 13), look: v3(2.2, 5.4, 0), fov: lerp(52, 46, u) }) },
  { name: 'mad', t0: () => T.all, t1: () => T.blast, f: (u) => ({ pos: v3(0, 6.6, lerp(12.5, 9.8, u)), look: v3(0, 6.7, 0), fov: 52, roll: 0.06 * Math.sin(u * 4) }) },
  { name: 'blast', t0: () => T.blast, t1: () => T.calm - 1e-3, f: (u) => ({ pos: v3(-1, 7, lerp(21, 25, u)), look: v3(0.8, 6.6, 0), fov: 60 }) },
  { name: 'calm', t0: () => T.calm - 1e-3, t1: () => 99, f: (u) => ({ pos: v3(0, 5.2, lerp(15.5, 12.5, u)), look: v3(0, 5.6, 0), fov: 50 }) },
];
export async function setup() {
  ctx = await initStage('ep930', { look: 'pro' }); const { scene } = ctx; stage(scene); kids(scene); confetti(scene);
  W.gus = await loadGus(); scene.add(W.gus.root);
  W.red = new THREE.PointLight('#ff5a20', 0, 40, 1.4); W.red.position.set(5, 7, 1); W.warm = new THREE.SpotLight('#ffd39a', 260, 60, 0.5, 0.6, 1.4); W.warm.position.set(-6, 20, 12); W.warm.target.position.set(0, 4, 0); W.rim = new THREE.DirectionalLight('#ffd9a0', 1.1); W.rim.position.set(6, 12, -8); scene.add(W.red, W.warm, W.warm.target, W.rim);
  const render = (t) => {
    applyEnv(ctx, ENV); poseGus(t); poseKids(t); poseConfetti(t);
    W.lever.rotation.z = lerp(0.1, 0.75, easeOut(clamp((t - T.pull) / 0.22))); grip(t); const al = t > T.pull + 0.1 && t < T.calm ? 0.5 + 0.5 * Math.sin(t * 18) : 0; W.beacon.material.emissiveIntensity = al * 3; W.red.intensity = al * 60;
    const j = t > T.pull && t < T.blast ? 0.07 * (t - T.pull) : 0; W.machine.position.x = 5.6 + j * Math.sin(t * 70); W.sign.rotation.z = t > T.blast + 0.2 ? -0.5 * easeOut(clamp((t - T.blast - 0.2) / 0.5)) * (1 + 0.3 * Math.exp(-(t - T.blast)) * Math.sin(t * 9)) : 0;
    let sh = shotAt(SHOTS, t); const d = Q.get('dbgcam'); if (d) { const a = d.split(',').map(Number); sh = { name: 'dbg', pos: v3(a[0], a[1], a[2]), look: v3(a[3], a[4], a[5]), fov: a[6] || 45 }; }
    frame(ctx, t, sh, { steady: !!d, shake: t > T.blast && t < T.blast + 0.6 ? 1.2 * (1 - (t - T.blast) / 0.6) : 0, shadowSpan: 30 });
  };
  return expose(ctx, render, 11, {});
}
