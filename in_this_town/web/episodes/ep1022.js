// ep1022 "Cinema Seat Kicker -> Hard Techno": a beat-for-beat remake of YouTube Short 1uPSwkGqPG8 (HOZONE, 25.02 s, 9:16) on its
// ORIGINAL audio, unchanged (Korean narration + the track; tools/ep1022/finish.py copies it and draws the Korean subtitle line).
// 0 a bald producer talks to camera in a cinema; a kid behind keeps kicking his seat | 1.2 the row: kick kick kick; 2.6 he stands, turns and
// politely asks | 4.9 "but you're a producer" (troll face) | 6.53 the kid kicks again: a step sequencer appears, the kick sampled | 8.0 he
// stands and conducts: add bass | 11.3 the kid kicks on the beat: hi-hats | 13.1 his face, the camera punching in on every beat: vocals + FX
// | 17.63 the drop (one impact frame): HARD TECHNO, cuts on the beat, the whole cinema bobbing, amber beams | 23.0 a music-player card.
// Sets built here (metres; M() = 3.4 studs a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { softTex } from '../engine/toaster769.js';
import { popcornTub } from '../engine/amusement.js';

const S = 3.4, M = (x, y, z) => v3(x * S, y * S, z * S), PI = Math.PI;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1022', qn = (k, d) => +(Q.get(k) ?? d);
// warm light indoors: the screen is the shadow-casting key (amber), amber sconces, a warm rim; navy acoustic walls stay dark
const ENV = { ...DAY, ...P({ top: '#0c0f1c', horizon: '#120f18', haze: '#0d0c14', sunColor: '#ffc68c', hemiSky: '#ffcf9c', hemiGround: '#3a1a18' }),
  sunDir: v3(0.18, 0.5, 1).normalize(), sunI: qn('sun', 2.6), hemiI: qn('hemi', 0.42), amb: 0.08, envI: 0.25, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---------------- rig helpers (the ep1021 set) ----------------
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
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
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.07 + s; c.arms[1].rotation.z = -0.07 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
const SIT_L = -1.48, SIT_K = 1.42;
function sitOn(c, x, seatY, z, yaw, t, ph = 0) {   // thighs flat on the cushion, shins down, the seat under the hips
  place(c, x, 0, z, yaw); const k = c.K;
  for (const i of [0, 1]) { c.legs[i].rotation.x = SIT_L; c.knee[i].rotation.x = SIT_K; c.legs[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.06; }
  c.root.position.y = seatY * S + 0.03 * S - c.hipY * k;
  c.root.position.addScaledVector(fwd(yaw), -c.J.thigh * k * 0.62);
  idle(c, t, ph); c.root.updateMatrixWorld(true);
}
const hipU = (c) => c.hipY * c.K / S;   // the hips' height above the root, metres
const handP = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.92, 0)); };

// ---------------- word times (read off the Short's burned-in captions at 5 fps) and the beat ----------------
const BEAT = 0.41, B0 = 9.53;                       // hard techno ~146 bpm; a kick on 9.53 + k * BEAT
const T = { stand: 2.55, ask: 3.0, producer: 4.9, kick1: 6.53, bass: 8.0, hats: 11.3, vox: 13.1, drop: 17.63, end: 23.0 };
// the kid's kicks: the thumps before the beat starts, then every beat
const KICKS = [0.2, 0.62, 1.45, 1.85, 2.12, 2.45, 6.54, 6.98, 7.52, 7.93, 8.3, 8.71, 9.12];
for (let k = 0; B0 + k * BEAT < T.end; k++) KICKS.push(+(B0 + k * BEAT).toFixed(3));
// the narrator's lines (romanised Korean: only to time the lip sync)
const SAY = [[0.0, 2.55, 'manyak aiga yeonghwagwaneseo gyesok uijareul chandamyeon'], [2.6, 5.0, 'daebubuneun jeongjunghage geumanhae dallago butakamnida'],
  [5.0, 6.5, 'hajiman dangsineun peurodyusoyeyo'], [6.6, 8.2, 'geuraeseo geu kigeul saemplinghamnida'], [8.2, 10.0, 'beiseureul chugahamnida'],
  [11.6, 13.0, 'haiaeseul chugahamnida'], [14.8, 17.0, 'bokeolgwa epeuekseureul chugahamnida'], [17.6, 18.9, 'geurigo hadeu tekeunoreul mandeumnida']];
const visAt = (t) => { const s = SAY.find(([a, b]) => t >= a && t < b); return s ? visemeAt(s[2], s[0], s[1], t) : null; };
// English word captions (the Short's own, one word at a time)
const CAPS = [[0.0, 'If'], [0.2, 'a'], [0.4, 'kid'], [0.62, 'keeps'], [0.8, 'kicking'], [1.0, 'your'], [1.2, 'seat'], [1.45, 'at'], [1.6, 'the'], [1.8, 'movies,'], [2.25, null],
  [2.6, 'most'], [2.8, 'people'], [3.0, 'politely'], [3.6, 'ask'], [3.85, 'them'], [4.2, 'to'], [4.35, 'stop,'], [4.65, null], [4.8, 'but'], [5.2, 'you'], [5.4, 'are'], [5.5, 'a'],
  [5.6, 'producer,'], [6.55, 'so'], [6.8, 'you'], [6.95, 'sample'], [7.2, 'the'], [7.4, 'kick,'], [8.15, 'add'], [8.6, 'bass,'], [9.9, null], [11.6, 'add'], [11.8, 'hi-hats,'],
  [12.95, null], [14.8, 'add'], [15.2, 'vocals'], [15.6, 'and'], [15.8, 'FX,'], [16.95, null], [17.6, 'and'], [17.8, 'make'], [18.0, null]];

// ---------------- the hall (metres) ----------------
const ROW = (r) => ({ z: -1.05 * r, y: 0.34 * r });
const XS = Array.from({ length: 13 }, (_, i) => -3.9 + 0.62 * i);
const X0 = XS[0];                                    // the producer's and the kid's seats, one in from the left aisle
const SEAT_TOP = 0.49;
const BACK_Z = -0.25;                                 // the backrest's centre behind the seat centre
const SCREEN = { z: 7.4, y0: 0.9, w: 12.4, h: 5.4 };

function velvet(col) { return new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.82, sheen: 1, sheenColor: new THREE.Color('#ff6a70'), sheenRoughness: 0.45 }); }
function seatParts() {   // one cinema seat: cushion, backrest, armrests with cup holders (origin: the floor under the seat centre, facing +z)
  return {
    cushion: new RoundedBoxGeometry(0.5, 0.14, 0.5, 3, 0.05),
    back: new RoundedBoxGeometry(0.54, 0.74, 0.15, 3, 0.06),
    shell: new RoundedBoxGeometry(0.56, 0.5, 0.06, 2, 0.02),
    arm: new RoundedBoxGeometry(0.08, 0.1, 0.58, 2, 0.035),
    post: new THREE.BoxGeometry(0.06, 0.52, 0.4),
    cup: new THREE.TorusGeometry(0.045, 0.012, 6, 14).rotateX(PI / 2),
  };
}
function buildHall(scene) {
  const R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.R = R;
  const carpet = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#4a171c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${hash(i) > 0.5 ? '255,190,150' : '20,5,8'},${0.05 + 0.08 * hash(i * 3)})`; g.fillRect(hash(i * 5) * 256, hash(i * 7) * 256, 2, 2); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(210,150,80,0.16)'; g.lineWidth = 3; g.beginPath(); g.arc(hash(i * 2) * 256, hash(i * 9) * 256, 20 + 30 * hash(i), 0, 2 * PI); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1.2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const mCarpet = new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.96 });
  const mNose = new THREE.MeshStandardMaterial({ color: '#2a1a16', roughness: 0.7 });
  const mLed = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe0b0').multiplyScalar(1.6), toneMapped: false });
  const mWall = new THREE.MeshStandardMaterial({ color: '#1c2544', roughness: 0.95 });
  const mWall2 = new THREE.MeshStandardMaterial({ color: '#151c36', roughness: 0.95 });
  const mCeil = new THREE.MeshStandardMaterial({ color: '#0e121e', roughness: 0.9 });
  const add = (geo, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = o.receiveShadow = true; R.add(o); return o; };
  const XL = -5.45, XR = 4.35, ZB = -7.9;
  // the floor in front of the first row, the risers (each row a step up), the aisle with its step lights
  add(new THREE.BoxGeometry(XR - XL, 0.2, 12), mCarpet, (XL + XR) / 2, -0.1, 3.0);
  for (let r = 1; r <= 7; r++) {
    const { z, y } = ROW(r), d = r === 7 ? 1.6 : 1.05, zc = r === 7 ? z - 0.3 : z;
    add(new THREE.BoxGeometry(XR - XL, y, d), mCarpet, (XL + XR) / 2, y / 2, zc);
    add(new THREE.BoxGeometry(XR - XL, 0.035, 0.05), mNose, (XL + XR) / 2, y - 0.017, z + 0.52);
    for (const x0 of [XL + 0.08, -4.42]) add(new THREE.BoxGeometry(0.7, 0.025, 0.03), mLed, x0 + 0.35, y - 0.06, z + 0.535);   // the aisle step lights
  }
  // the aisle's white edge strips (the Short's bright lines)
  for (let r = 1; r <= 7; r++) { const { z, y } = ROW(r); add(new THREE.BoxGeometry(0.03, 0.02, 1.0), mLed, -4.43, y + 0.012, z); }
  // walls: acoustic panels in navy, a darker band, a ceiling with cove strips
  const panel = new RoundedBoxGeometry(1.5, 2.2, 0.12, 2, 0.04);
  for (let i = 0; i < 8; i++) { const z = 6 - i * 1.7, y = 1.6 + 0.34 * Math.max(0, -z / 1.05) * 0.6; add(panel, i % 2 ? mWall : mWall2, XL, y + 0.9, z, PI / 2); add(panel, i % 2 ? mWall2 : mWall, XR, y + 0.9, z, -PI / 2); }
  add(new THREE.BoxGeometry(0.1, 9, 16), mWall2, XL - 0.1, 4.0, 0.0); add(new THREE.BoxGeometry(0.1, 9, 16), mWall2, XR + 0.1, 4.0, 0.0);
  add(new THREE.BoxGeometry(XR - XL + 0.4, 9, 0.1), mWall2, (XL + XR) / 2, 4.0, ZB);
  add(new THREE.BoxGeometry(XR - XL + 0.4, 0.1, 16), mCeil, (XL + XR) / 2, 7.6, 0);
  // the screen wall and the glowing screen (a warm sunset film), masking borders
  add(new THREE.BoxGeometry(XR - XL + 0.4, 9, 0.1), mWall2, (XL + XR) / 2, 4.0, SCREEN.z + 0.15);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 448; W.scrC = c; W.scrG = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; W.scrT = t;
    const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: true }); W.scrM = m;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), m); s.rotation.y = PI; s.position.set(-0.5, SCREEN.y0 + SCREEN.h / 2, SCREEN.z); s.userData.noAO = true; R.add(s); W.screen = s; }
  const mBlack = new THREE.MeshStandardMaterial({ color: '#08080a', roughness: 1 });
  add(new THREE.BoxGeometry(SCREEN.w + 0.8, 0.4, 0.06), mBlack, -0.5, SCREEN.y0 - 0.2, SCREEN.z - 0.02); add(new THREE.BoxGeometry(SCREEN.w + 0.8, 0.4, 0.06), mBlack, -0.5, SCREEN.y0 + SCREEN.h + 0.2, SCREEN.z - 0.02);
  // sconces on the side walls (amber, glowing up-lights)
  const mSc = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb060').multiplyScalar(1.5), toneMapped: false }), mScB = new THREE.MeshStandardMaterial({ color: '#3a2a1c', metalness: 0.6, roughness: 0.4 });
  W.sconces = [];
  for (const x of [XL + 0.08, XR - 0.08]) for (const z of [4.2, 1.0, -2.4, -5.6]) {
    const y = 3.2 + Math.max(0, -z) * 0.22; const b = add(new THREE.CylinderGeometry(0.16, 0.08, 0.32, 14, 1, true), mScB, x, y, z); b.material.side = THREE.DoubleSide;
    add(new THREE.CircleGeometry(0.15, 14), mSc, x, y + 0.155, z, 0, -PI / 2);
    // the wash on the wall: a soft additive sprite
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#ffa850', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(x + (x < 0 ? 0.07 : -0.07), y + 0.7, z); sp.scale.set(1.4, 1.9, 1); sp.userData.noAO = true; R.add(sp);
    const l = new THREE.PointLight('#ffb468', qn('scl', 6), 5.5 * S, 1.5); l.position.copy(M(x + (x < 0 ? 0.6 : -0.6), y + 0.3, z)); scene.add(l); W.sconces.push(l);
  }
  // the seats: instanced rows, the producer's seat on its own (it folds up and jolts)
  const P = seatParts(), red = velvet('#8e1424'), red2 = velvet('#6e0e1a'), mArm = new THREE.MeshStandardMaterial({ color: '#1c1416', roughness: 0.5 }), mCup = new THREE.MeshStandardMaterial({ color: '#2a2224', roughness: 0.35, metalness: 0.3 });
  const spots = []; for (let r = 1; r <= 6; r++) for (const x of XS) if (!(r === 2 && x === X0)) spots.push([x, r]);
  const inst = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.castShadow = o.receiveShadow = true; R.add(o); return o; };
  const iC = inst(P.cushion, red, spots.length), iB = inst(P.back, red, spots.length), iS = inst(P.shell, red2, spots.length);
  const arms = []; for (let r = 1; r <= 6; r++) for (let i = 0; i <= XS.length; i++) arms.push([XS[0] - 0.31 + 0.62 * i, r]);
  const iA = inst(P.arm, mArm, arms.length), iP = inst(P.post, mArm, arms.length), iU = inst(P.cup, mCup, arms.length);
  const o3 = new THREE.Object3D();
  spots.forEach(([x, r], i) => { const { z, y } = ROW(r);
    o3.position.set(x, y + 0.42, z + 0.04); o3.rotation.set(0, 0, 0); o3.updateMatrix(); iC.setMatrixAt(i, o3.matrix);
    o3.position.set(x, y + 0.88, z + BACK_Z); o3.rotation.set(-0.16, 0, 0); o3.updateMatrix(); iB.setMatrixAt(i, o3.matrix);
    o3.position.set(x, y + 0.78, z + BACK_Z - 0.1); o3.rotation.set(-0.16, 0, 0); o3.updateMatrix(); iS.setMatrixAt(i, o3.matrix); });
  arms.forEach(([x, r], i) => { const { z, y } = ROW(r);
    o3.position.set(x, y + 0.64, z - 0.02); o3.rotation.set(0, 0, 0); o3.updateMatrix(); iA.setMatrixAt(i, o3.matrix);
    o3.position.set(x, y + 0.3, z - 0.06); o3.updateMatrix(); iP.setMatrixAt(i, o3.matrix);
    o3.position.set(x, y + 0.7, z + 0.2); o3.updateMatrix(); iU.setMatrixAt(i, o3.matrix); });
  // his seat: the back on a hinge at the cushion line (jolts on a kick), the cushion folds up when he stands
  const hs = new THREE.Group(); const r2 = ROW(2); hs.position.set(X0, r2.y, r2.z); R.add(hs); W.hseat = hs;
  const hinge = new THREE.Group(); hinge.position.set(0, 0.48, BACK_Z + 0.03); hs.add(hinge); W.hback = hinge;
  const b1 = new THREE.Mesh(P.back, red); b1.position.set(0, 0.4, -0.06); b1.rotation.x = -0.16; const b2 = new THREE.Mesh(P.shell, red2); b2.position.set(0, 0.3, -0.16); b2.rotation.x = -0.16;
  [b1, b2].forEach((o) => { o.castShadow = o.receiveShadow = true; hinge.add(o); });
  const fold = new THREE.Group(); fold.position.set(0, 0.42, -0.21); hs.add(fold); W.hfold = fold;
  const c1 = new THREE.Mesh(P.cushion, red); c1.position.set(0, 0, 0.25); c1.castShadow = c1.receiveShadow = true; fold.add(c1);
}

// the film on the screen: a slow sunset over hills, a silhouetted rider (canvas, redrawn at 12 fps)
function drawScreen(t) {
  const g = W.scrG, w = 1024, h = 448, q = Math.floor(t * 12) / 12;
  if (W._scrQ === q) return; W._scrQ = q;
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#3a2a5c'); sky.addColorStop(0.45, '#ff8a4a'); sky.addColorStop(0.7, '#ffd49a'); sky.addColorStop(1, '#ffb070');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const sx = 640 - q * 6, sy = 270 + q * 1.2; const sun = g.createRadialGradient(sx, sy, 0, sx, sy, 120); sun.addColorStop(0, 'rgba(255,248,220,1)'); sun.addColorStop(0.25, 'rgba(255,220,150,0.9)'); sun.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
  for (const [k, col, amp, yb] of [[0.0021, '#7a3a3a', 40, 320], [0.0037, '#4a2030', 30, 360], [0.006, '#24121c', 22, 400]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, yb - amp * Math.sin(x * k + yb + q * 0.05) - amp * 0.5 * Math.sin(x * k * 2.7 + 1)); g.lineTo(w, h); g.fill(); }
  const rx = 120 + q * 22; g.fillStyle = '#120a10'; g.fillRect(rx, 352, 46, 14); g.beginPath(); g.arc(rx + 50, 352, 8, 0, 2 * PI); g.fill(); g.fillRect(rx + 14, 330, 10, 22);
  for (const l of [0, 1]) g.fillRect(rx + 4 + l * 32 + 4 * Math.sin(q * 12 + l * 2), 364, 5, 18);
  W.scrT.needsUpdate = true;
}

// ---------------- the cast ----------------
const CAST = [
  { k: 'hero', av: 'farm_daniel', h: 1.78, shirt: '#56653a', pants: '#2a3040', skin: '#e9b48e', alti: true, bald: true },   // the bald producer, olive shirt
  { k: 'kid', av: 'farm_bacon_hair', h: 1.3, shirt: '#8fe02a', pants: '#3a4a6a', skin: '#efc39a', alti: true },
  { k: 'mom', av: 'farm_classic_mom', h: 1.66, shirt: '#d8363e', pants: '#2c3250', skin: '#f0c4a0' },
  { k: 'dad', av: 'farm_chloe', h: 1.8, shirt: '#5aa0e8', pants: '#3a3a44', skin: '#e6b08a' },
  ...['farm_beanie_guy', 'farm_charlotte', 'farm_bella_a', 'farm_ava', 'farm_bacon_girl', 'farm_caveman_ug', 'farm_danielle', 'farm_domino_king', 'farm_city_man', 'farm_casey', 'farm_claire', 'farm_builders_club']
    .map((av, i) => ({ k: 'x' + i, av, h: 1.62 + 0.2 * hash(i * 3.3), shirt: ['#2f8f8a', null, '#c84a5a', null, '#e0a030', null, null, '#3a6ad0', null, null, null, '#7a4ab0'][i] })),
];
const EXTRA_SEATS = [[4, 2], [6, 2], [9, 3], [7, 1], [10, 1], [2, 4], [5, 4], [8, 4], [3, 5], [11, 5], [6, 6], [9, 6]];   // [seat index, row]
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };
function makeOne(sp, scene) {
  const c = makeCharacter({ avatar: sp.av, alti: !!sp.alti, caustic: false, scale: 1, ...(sp.skin ? { skin: sp.skin } : {}) }); scene.add(c.root); c.K = 1; c.alti = !!sp.alti;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (sp.bald && /acc_/i.test(o.material?.name || '')) o.visible = false; } });
  if (sp.shirt) { repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint(sp.shirt, 0.6, 0.5)); }
  if (sp.pants) repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, tint(sp.pants, 0.6, 0.5));
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
  c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = sp.h / hgt;
  c.root.visible = false; c.sp = sp; return c;
}
function face(c, name, t, o = {}) { if (!c.alti) return; c.setFace(name, { blink: o.closed ? true : (o.noBlink ? false : blinkAt(t, o.ph ?? 0.3)), viseme: o.viseme || undefined }); }

// the kick envelope: 1 at contact, the foot drawn back between kicks
function kickK(t) {
  let best = 0, idx = -1;
  for (let i = 0; i < KICKS.length; i++) { const tk = KICKS[i]; const k = t < tk ? 1 - clamp((tk - t) / 0.11) : 1 - clamp((t - tk - 0.04) / 0.2); if (k > best) { best = k; idx = i; } }
  return { k: easeInOut(best), i: idx };
}
const lastKick = (t) => { let tk = -9; for (const k of KICKS) if (k <= t) tk = k; return tk; };
const kidKicking = (t) => !(t > 2.6 && t < 6.45);   // he stops while he's asked
const beatK = (t) => { const ph = ((t - B0) / BEAT) % 1, p = ph < 0 ? ph + 1 : ph; return Math.exp(-p * 7); };   // 1 on each beat, decaying

// ---------------- the cast per beat ----------------
function cast(t, shot) {
  W.cast.forEach(rs);
  const H = W.c.hero, K = W.c.kid, MO = W.c.mom, DA = W.c.dad;
  const r2 = ROW(2), r3 = ROW(3);
  const drop = t >= T.drop && t < T.end, bk = beatK(t);
  // ---- the producer
  const standing = (t >= T.stand && t < T.producer) || (t >= T.bass && t < T.hats);
  const kick = kickK(t), jolt = kidKicking(t) ? Math.max(0, 1 - Math.max(0, t - lastKick(t)) / 0.22) * (t - lastKick(t) >= 0 ? 1 : 0) : 0;
  if (!standing) {
    sitOn(H, X0, r2.y + SEAT_TOP, r2.z + 0.12, 0, t, 1);
    H.torso.rotation.x += 0.1 * jolt; H.neck.rotation.x = -0.12 * jolt;
    const sp = SAY.find(([a, b]) => t >= a && t < b);
    if (shot === 'intro' || shot === 'producer' || shot === 'vox' || shot === 'd_face') {
      // talking to camera: small head moves, hands resting on the armrests
      H.neck.rotation.y = 0.06 * Math.sin(t * 1.7); H.neck.rotation.x += 0.03 * Math.sin(t * 2.3);
    }
    arm(H, R_(H), bpm(H, 0.3, hipU(H) + 0.15, 0.3), v3(1, -1, 0)); arm(H, L_(H), bpm(H, -0.3, hipU(H) + 0.15, 0.3), v3(-1, -1, 0));
    if (t >= T.producer && t < T.kick1) {   // "but you're a producer": a smug point at himself
      const p = ease(5.45, 5.7, t) * (1 - ease(6.3, 6.5, t)); if (p > 0) arm(H, R_(H), bpm(H, 0.06, 1.12, 0.22), v3(1, -1, 0), p);
    }
    if (drop) {   // the drop: head-banging, both hands up on the beat
      const nod = Math.sin(((t - B0) / BEAT) * 2 * PI); H.neck.rotation.x = 0.22 * Math.max(0, nod) - 0.05; H.torso.rotation.x = 0.08 * Math.max(0, nod);
      if (t > 18.47) { const up = ease(18.47, 18.7, t); arm(H, R_(H), bpm(H, 0.55, hipU(H) + 0.95 + 0.1 * bk, 0.05), v3(1, 0, 0), up); arm(H, L_(H), bpm(H, -0.55, hipU(H) + 0.95 + 0.1 * bk, 0.05), v3(-1, 0, 0), up); }
    }
    let ex = 'neutral';
    if (t < T.stand) ex = t > 0.6 ? 'skeptic' : 'neutral';
    else if (t < T.kick1) ex = t > 5.95 ? 'trolle' : 'smug';
    else if (t < T.drop) ex = t > 17.0 ? 'focused' : 'smug';
    else ex = t > 18.47 && t < 18.87 ? 'trolle' : 'laugh';
    face(H, ex, t, { viseme: ex === 'trolle' || ex === 'laugh' ? null : sp ? visAt(t) : null, ph: 0.1 });
    W.hfold.rotation.x = 0;
  } else {
    // stands up and turns round to the kid (the cushion folds up behind him)
    const t0 = t < T.producer ? T.stand : T.bass;
    const up = t < T.producer ? ease(t0, t0 + 0.35, t) : 1, turn = t < T.producer ? ease(t0 + 0.2, t0 + 0.5, t) : 1;
    const z = lerp(r2.z + 0.12 - 0.62 * H.J.thigh * H.K / S, r2.z + 0.34, up);
    place(H, X0, r2.y, z, lerp(0, PI, turn)); idle(H, t, 2);
    if (up < 1) { for (const i of [0, 1]) { H.legs[i].rotation.x = SIT_L * (1 - up); H.knee[i].rotation.x = SIT_K * (1 - up); } H.root.position.y = lerp(r2.y * S + (SEAT_TOP + 0.03) * S - H.hipY * H.K, r2.y * S, up); }
    if (t < T.producer) {   // politely: one open hand, palm up
      const g = ease(T.ask - 0.1, T.ask + 0.25, t) * (1 - ease(4.6, 4.85, t));
      arm(H, R_(H), bpm(H, 0.22, 1.12 + 0.03 * Math.sin(t * 5), 0.42), v3(1, -1, 0), g); arm(H, L_(H), bpm(H, -0.24, 1.0, 0.2), v3(-1, -1, 0), g * 0.6);
      H.neck.rotation.x = 0.18; H.neck.rotation.y = 0.04 * Math.sin(t * 3);
      face(H, 'happy', t, { viseme: visAt(t), ph: 0.4 });
    } else {   // add bass: he conducts the kid's kicks, nodding on the beat
      const nod = Math.sin(((t - B0) / BEAT) * 2 * PI);
      H.neck.rotation.x = 0.16 + 0.1 * Math.max(0, nod);
      arm(H, R_(H), bpm(H, 0.25, 1.25 + 0.12 * bk, 0.45), v3(1, -1, 0)); arm(H, L_(H), bpm(H, -0.3, 1.05 + 0.08 * Math.sin(t * 7.6), 0.3), v3(-1, -1, 0));
      face(H, 'smug', t, { viseme: visAt(t), ph: 0.4 });
    }
    W.hfold.rotation.x = -1.35 * up;   // folded up
  }
  W.hback.rotation.x = 0.07 * jolt;
  // ---- the kid behind: scooted forward, kicking with alternate feet; popcorn in the lap
  sitOn(K, X0, r3.y + SEAT_TOP, r3.z + 0.26, 0, t, 3);
  K.torso.rotation.x = -0.12;
  const kicking = kidKicking(t);
  for (const sd of [0, 1]) {
    const mine = kicking && kick.i >= 0 && kick.i % 2 === sd ? kick.k : 0;
    const side = sd === K.rightSide ? -1 : 1, x = X0 + side * 0.09;
    const rest = M(x, r3.y + 0.18, r3.z + 0.5), hit = M(x, r2.y + 0.86, r2.z + BACK_Z - 0.13 + 0.07 * jolt);
    leg(K, sd, rest.clone().lerp(hit, mine), v3(0, 1, 0.6));
  }
  arm(K, L_(K), bpm(K, -0.13, hipU(K) + 0.13, 0.27), v3(-1, -1, 0)); arm(K, R_(K), bpm(K, 0.13, hipU(K) + 0.16, 0.3), v3(1, -1, 0));
  if (drop) { arm(K, R_(K), bpm(K, 0.25, 1.35 + 0.12 * bk, 0.2), v3(1, 0, 0)); }
  W.pop.visible = true; W.pop.position.copy(bpm(K, 0, hipU(K) - 0.02, 0.24)); W.pop.rotation.set(0.15, 0, 0);
  if (t >= T.end) { face(K, 'trolle', t); } else face(K, !kicking ? 'skeptic' : drop ? 'trolle' : (kick.k > 0.5 ? 'grin' : 'smirk'), t, { ph: 0.7 });
  // ---- his parents beside him, and the house
  sitOn(MO, X0 + 0.62, r3.y + SEAT_TOP, r3.z + 0.12, 0, t, 4); arm(MO, R_(MO), bpm(MO, 0.3, hipU(MO) + 0.15, 0.3), v3(1, -1, 0)); arm(MO, L_(MO), bpm(MO, -0.1, hipU(MO) + 0.06, 0.35), v3(-1, -1, 0));
  sitOn(DA, X0 + 1.24, r3.y + SEAT_TOP, r3.z + 0.12, 0, t, 5); arm(DA, L_(DA), bpm(DA, -0.1, hipU(DA) + 0.05, 0.38), v3(-1, -1, 0)); arm(DA, R_(DA), bpm(DA, 0.3, hipU(DA) + 0.15, 0.3), v3(1, -1, 0));
  W.X.forEach((c, i) => { const [si, r] = EXTRA_SEATS[i], rr = ROW(r); sitOn(c, XS[si], rr.y + SEAT_TOP, rr.z + 0.12, 0, t, i);
    arm(c, R_(c), bpm(c, 0.3, hipU(c) + 0.15, 0.3), v3(1, -1, 0)); arm(c, L_(c), bpm(c, -0.3, hipU(c) + 0.15, 0.3), v3(-1, -1, 0)); });
  if (drop) {   // the whole house bobs on the beat; the parents too
    [MO, DA, ...W.X].forEach((c, i) => { const nod = Math.max(0, Math.sin(((t - B0) / BEAT) * 2 * PI + 0.4 * hash(i))); c.neck.rotation.x = 0.2 * nod; c.torso.rotation.x = 0.06 * nod;
      if (i % 3 === 1 && t > 19.0) { const up = ease(19.0 + 0.2 * hash(i), 19.3 + 0.2 * hash(i), t); arm(c, R_(c), bpm(c, 0.25, 1.5 + 0.1 * bk, 0.22), v3(1, 0, 0), up); arm(c, L_(c), bpm(c, -0.25, 1.5 + 0.1 * bk, 0.22), v3(-1, 0, 0), up); } });
  } else { MO.neck.rotation.y = t > 2.7 && t < 4.9 ? -0.5 : 0; DA.neck.rotation.y = t > 2.7 && t < 4.9 ? -0.4 : 0; }
  if (t >= T.end) [H, MO, DA, ...W.X].forEach((c) => { c.root.visible = false; });
}

// ---------------- the shots (metres, world) ----------------
const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const r2 = ROW(2), r3 = ROW(3);
const HEAD = [X0, r2.y + 1.42, r2.z - 0.15], KIDH = [X0, r3.y + 1.02, r3.z + 0.05];
const CAM = {
  intro: (u) => ({ pos: L3([X0 + 0.5, 2.02, -0.3], [X0 + 0.45, 2.0, -0.45], u), look: [X0 + 0.08, 1.7, -2.3], fov: 54 }),
  row: (u) => ({ pos: L3([-5.3, 2.0, -1.15], [-5.3, 2.2, -1.0], easeOut(u)), look: L3([-3.7, 1.55, -2.45], [-3.7, 1.65, -2.4], u), fov: 68 }),
  producer: (u) => ({ pos: L3([X0 + 0.45, 2.0, -0.4], [X0 + 0.4, 1.98, -0.6], u), look: [X0 + 0.06, 1.72, -2.3], fov: 52 }),
  kick1: (u) => ({ pos: L3([-5.35, 2.05, -2.42], [-5.33, 2.0, -2.52], u), look: [-3.75, 1.62, -2.75], fov: 78 }),
  bass: (u) => ({ pos: L3([-5.3, 2.45, -0.8], [-5.28, 2.35, -1.05], u), look: L3([-3.75, 1.7, -2.45], [-3.75, 1.7, -2.55], u), fov: 68 }),
  hats: (u) => ({ pos: L3([-4.6, 2.78, -1.5], [-4.62, 2.7, -1.62], u), look: [-3.75, 1.5, -3.0], fov: 60 }),
  vox: (u, t) => { const pf = t > 17.0 ? ease(17.0, 17.6, t) : 0, pulse = t < 17.0 ? 5 * beatK(t) : 0; return { pos: L3([X0 + 0.42, 1.99, -0.45], [X0 + 0.25, 1.95, -0.95], pf), look: [X0 + 0.05, 1.74, -2.3], fov: 50 - pulse - 6 * pf }; },
  wide: (u) => ({ pos: L3([1.6, 3.4, 5.2], [1.0, 3.0, 4.2], u), look: [-1.6, 1.6, -3.0], fov: 62 }),
  end: (u) => ({ pos: L3([X0 + 0.05, 2.15, -2.2], [X0 + 0.05, 2.13, -2.3], u), look: [X0, 1.92, -3.05], fov: 46 }),
};
const SHOTS = [
  ['intro', 0, 1.2, 'intro'], ['row', 1.2, 4.9, 'row'], ['producer', 4.9, 6.53, 'producer'], ['kick1', 6.53, 8.0, 'kick1'], ['bass', 8.0, 11.3, 'bass'],
  ['hats', 11.3, 13.1, 'hats'], ['vox', 13.1, 17.63, 'vox'],
  ['d_kick', 17.63, 18.07, 'kick1'], ['d_row', 18.07, 18.47, 'row'], ['d_face', 18.47, 18.87, 'producer'], ['d_hats', 18.87, 19.27, 'hats'], ['d_wide', 19.27, 19.7, 'wide'],
  ['d_kick2', 19.7, 20.5, 'kick1'], ['d_face2', 20.5, 20.93, 'producer'], ['d_wide2', 20.93, 22.17, 'wide'], ['d_row2', 22.17, 23.0, 'kick1'], ['end', 23.0, 99, 'end'],
];

// ---------------- overlay: the step sequencer, the word captions, HARD TECHNO, the player card ----------------
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const PAT = { KICK: [0, 4, 8, 12], BASS: [2, 3, 6, 7, 10, 11, 14, 15], HATS: [2, 6, 10, 14, 1, 5, 9, 13], VOX: [0, 1, 2, 3, 8, 9, 12], ACID: [0, 3, 6, 8, 10, 11, 14] };
function sequencer(g, t) {
  if (t < T.kick1 || t >= T.end) return;
  const a = clamp((t - T.kick1) / 0.15), x0 = 52, y0 = 340, w = 976, rows = [['KICK', 'KICK', T.kick1], ['BASS', 'BASS', 8.45], ['HATS', 'HATS', 11.65], [t >= 17.9 ? 'ACID SYNTH' : 'VOX · FX', t >= 17.9 ? 'ACID' : 'VOX', 14.85]];
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(10,12,20,0.62)'; rrect(g, x0, y0, w, 180, 16); g.fill(); g.strokeStyle = 'rgba(255,220,120,0.25)'; g.lineWidth = 2; g.stroke();
  const cx = 236, cw = 44, gap = 3.6, ch = 26;
  const step = Math.floor((t - B0) / (BEAT / 4)), st = ((step % 16) + 16) % 16;
  rows.forEach(([label, key, on], ri) => {
    const y = y0 + 22 + ri * 37, live = t >= on;
    g.fillStyle = live ? 'rgba(255,236,200,0.9)' : 'rgba(255,236,200,0.35)'; g.font = "900 22px 'ITTInter', sans-serif"; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(label, x0 + 22, y + ch / 2);
    for (let i = 0; i < 16; i++) {
      let lit = false;
      if (live) { if (key === 'KICK' && t < B0) { lit = KICKS.some((k) => k >= T.kick1 && k <= t && Math.floor(((k - T.kick1) / (BEAT / 4))) % 16 === i); } else lit = PAT[key].includes(i); }
      const hot = lit && i === st && t >= B0;
      g.fillStyle = hot ? '#fff2a0' : lit ? '#e2b71e' : (i % 4 === 0 ? 'rgba(120,108,70,0.45)' : 'rgba(90,82,56,0.35)');
      rrect(g, cx + i * (cw + gap), y, cw, ch, 4); g.fill();
    }
  });
  if (t >= B0 - 0.6) { const px = cx + (((t - B0) / (BEAT * 4)) % 1 + 1) % 1 * 16 * (cw + gap); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(px, y0 + 12, 3, 158); }
  g.restore();
}
function captions(g, t) {
  let cur = null; for (const c of CAPS) if (t >= c[0]) cur = c;
  if (!cur || !cur[1] || t >= T.end) return;
  const a = clamp((t - cur[0]) / 0.08), s = 0.86 + 0.14 * easeOut(a);
  g.save(); g.translate(540, 1500); g.scale(s, s); g.font = "900 78px 'ITTInter', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,0.92)'; g.strokeText(cur[1], 0, 0); g.fillStyle = '#ffffff'; g.fillText(cur[1], 0, 0); g.restore();
}
function hardTechno(g, t) {
  if (t < 18.0 || t >= 21.3) return;
  const bk = beatK(t), s = 1 + 0.06 * bk;
  g.save(); g.translate(540, 1330); g.scale(s, s); g.font = "900 150px 'ITTInter', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(255,40,30,0.95)'; g.shadowBlur = 40;
  for (const [txt, y] of [['HARD', -80], ['TECHNO', 80]]) { g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#7a0a0a'; g.strokeText(txt, 0, y); }
  g.shadowBlur = 0;
  for (const [txt, y] of [['HARD', -80], ['TECHNO', 80]]) { g.fillStyle = '#ffffff'; g.fillText(txt, 0, y); }
  g.restore();
}
const ART = { x: 70, y: 190, w: 940, h: 940 };
function player(g, t) {
  if (t < T.end) return;
  const bg = g.createLinearGradient(0, 0, 0, 1920); bg.addColorStop(0, '#6a1416'); bg.addColorStop(0.55, '#4a0c0e'); bg.addColorStop(1, '#2e0607');
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
  g.clearRect(ART.x, ART.y, ART.w, ART.h);   // the album art is the 3D frame showing through
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = "900 22px 'ITTInter', sans-serif"; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('UP TO NO GOOD (TECHNO)', ART.x + 18, ART.y + 30);
  g.fillStyle = '#ffffff'; g.font = "900 54px 'ITTInter', sans-serif"; g.fillText('Up to No Good (Techno)', 70, 1270);
  g.fillStyle = 'rgba(255,255,255,0.68)'; g.font = "900 32px 'ITTInter', sans-serif"; g.fillText('Igzistance, HOZONE', 70, 1328);
  g.fillStyle = '#1ed760'; g.beginPath(); g.arc(985, 1290, 30, 0, 2 * PI); g.fill(); g.strokeStyle = '#0c2a14'; g.lineWidth = 7; g.beginPath(); g.moveTo(970, 1291); g.lineTo(981, 1302); g.lineTo(1001, 1278); g.stroke();
  const el = 32 + (t - T.end), fr = el / 122;
  g.fillStyle = 'rgba(255,255,255,0.3)'; rrect(g, 70, 1410, 940, 8, 4); g.fill(); g.fillStyle = '#ffffff'; rrect(g, 70, 1410, 940 * fr, 8, 4); g.fill(); g.beginPath(); g.arc(70 + 940 * fr, 1414, 13, 0, 2 * PI); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = "900 24px 'ITTInter', sans-serif"; g.fillText(`0:${String(Math.floor(el)).padStart(2, '0')}`, 70, 1452); g.textAlign = 'right'; g.fillText(`-1:${String(Math.max(0, 30 - Math.floor(t - T.end))).padStart(2, '0')}`, 1010, 1452);
  // the controls: shuffle, previous, pause, next, repeat
  const cy = 1590; g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(80, cy - 18); g.lineTo(130, cy + 18); g.moveTo(80, cy + 18); g.lineTo(130, cy - 18); g.stroke();
  g.beginPath(); g.moveTo(320, cy); g.lineTo(276, cy - 26); g.lineTo(276, cy + 26); g.fill(); g.fillRect(262, cy - 26, 8, 52);
  g.beginPath(); g.arc(540, cy, 72, 0, 2 * PI); g.fill(); g.fillStyle = '#3a0809'; g.fillRect(516, cy - 28, 16, 56); g.fillRect(548, cy - 28, 16, 56);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(760, cy); g.lineTo(804, cy - 26); g.lineTo(804, cy + 26); g.fill(); g.save(); g.translate(1540, 0); g.scale(-1, 1); g.beginPath(); g.moveTo(760, cy); g.lineTo(804, cy - 26); g.lineTo(804, cy + 26); g.fill(); g.fillRect(810, cy - 26, 8, 52); g.restore();
  g.beginPath(); rrect(g, 950, cy - 20, 60, 40, 12); g.stroke();
  g.lineWidth = 4; g.globalAlpha = 0.7; g.beginPath(); rrect(g, 80, 1760, 40, 32, 6); g.stroke(); g.beginPath(); g.moveTo(960, 1765); g.lineTo(1000, 1765); g.moveTo(960, 1778); g.lineTo(1000, 1778); g.moveTo(960, 1791); g.lineTo(1000, 1791); g.stroke(); g.globalAlpha = 1;
}
function overlay(t) {
  const ov = W.ov, g = W.og, sc = ov.width / 1080; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height); g.setTransform(sc, 0, 0, sc, 0, 0);
  player(g, t); sequencer(g, t); captions(g, t); hardTechno(g, t);
}

// ---------------- effects ----------------
function effects(t) {
  const drop = t >= T.drop && t < T.end, bk = beatK(t);
  // amber beams from the ceiling, sweeping on the beat in the drop
  W.beams.forEach((b, i) => { b.visible = drop; if (!drop) return; const sw = Math.sin(t * 1.3 + i * 1.7) * 0.5, tl = 0.35 + 0.15 * Math.sin(t * 0.9 + i);
    b.rotation.set(tl, sw, 0); b.children[0].material.opacity = 0.16 + 0.22 * bk * (i % 2 ? 1 : 0.6); b.userData.l.intensity = (12 + 30 * bk) * qn('bm', 1); });
  W.sconces.forEach((l) => { l.intensity = qn('scl', 6) * (drop ? 0.7 + 0.6 * bk : 1); });
  // the screen glows brighter on the beat in the drop
  W.scrM.color.setScalar(drop ? 0.9 + 0.35 * bk : 1);
  // dust in the projector beam
  { const d = W.dust, o3 = W._o3 || (W._o3 = new THREE.Object3D()); for (let i = 0; i < d.count; i++) { const x = -5 + 9.5 * hash(i * 1.3) + 0.15 * Math.sin(t * 0.3 + i), y = 1.6 + 5 * ((hash(i * 2.1) + t * 0.01 * (0.5 + hash(i))) % 1), z = -7 + 13 * hash(i * 3.7) + 0.15 * Math.cos(t * 0.25 + i * 2), s = 0.008 + 0.01 * hash(i * 5); o3.position.copy(M(x, y, z)); o3.scale.setScalar(s * S); o3.updateMatrix(); d.setMatrixAt(i, o3.matrix); } d.instanceMatrix.needsUpdate = true; }
  // popcorn hopping out of the tub on each kick
  { const p = W.kern, o3 = W._o3; const tk = lastKick(t), age = t - tk, on = kidKicking(t) && age >= 0 && age < 0.5 && t < T.end; const base = W.pop.position.clone().add(v3(0, 0.12 * S, 0));
    for (let i = 0; i < p.count; i++) { if (!on || i > 5) { o3.scale.setScalar(0); o3.updateMatrix(); p.setMatrixAt(i, o3.matrix); continue; } const a = hash(i + tk * 7) * 2 * PI, v = 0.5 + 0.6 * hash(i * 3 + tk); o3.position.copy(base).add(v3(Math.cos(a) * 0.25 * age, v * age - 4.9 * age * age, Math.sin(a) * 0.25 * age).multiplyScalar(S)); o3.rotation.set(age * 9, age * 7, 0); o3.scale.setScalar(0.028 * S); o3.updateMatrix(); p.setMatrixAt(i, o3.matrix); }
    p.instanceMatrix.needsUpdate = true; }
}

function renderAt(t) {
  const sh0 = SHOTS.find((s) => t >= s[1] && t < s[2]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh0[1]) / (Math.min(sh0[2], ctx.dur) - sh0[1]));
  applyEnv(ctx, ENV);
  cast(t, sh0[0]);
  drawScreen(t);
  W.scene.updateMatrixWorld(true);
  const c = CAM[sh0[3]](u, t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || 50; } }
  const sh = { name: sh0[0], pos: M(...pos), look: M(...look), fov };
  effects(t);
  // the rim follows the shot: behind and above the subject, opposite the camera
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 4 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.6).add(v3(0, dd * 0.9, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = qn('rim', 1.1); }
  // the album art: the kid in red light, monochrome red
  if (W.cm && !Q.get('nocm')) W.cm.set(t >= T.end ? { mono: 1, contrast: 1.45, tint: '#ff2a22', tintAmt: 0.85 } : { mono: 0 });
  let afx = {};
  if (t >= T.drop && t < T.drop + 1 / 60) afx = { impact: 1, focus: 1, cx: 0.5, cy: 0.45 };
  else if (t > T.drop && t < T.drop + 0.4) afx = { focus: 0.7 * (1 - smooth(T.drop + 0.2, T.drop + 0.4, t)), cx: 0.5, cy: 0.5 };
  else if (t > 17.05 && t < T.drop) afx = { focus: 0.45 * smooth(17.05, 17.6, t), cx: 0.5, cy: 0.42 };
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shadowSpan: sh0[3] === 'wide' ? 40 : 18, shake: t > T.drop && t < T.drop + 0.3 ? 0.9 : 0 });
  overlay(t);
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [...new Set(CAST.map((c) => c.av))] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  try { const ff = new FontFace('ITTInter', "url('/web/fonts/Inter-Black.otf')", { weight: '900' }); await ff.load(); document.fonts.add(ff); } catch (e) { console.warn('font', e.message); }
  await loadAlti(['neutral', 'skeptic', 'smug', 'happy', 'focused', 'laugh', 'grin', 'smirk', 'trolle']);
  U.skinGlow = 0.08;
  { const glc = ctx.renderer.domElement, ov = document.createElement('canvas'); ov.width = glc.width; ov.height = glc.height; Object.assign(ov.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px' }); glc.after(ov); W.ov = ov; W.og = ov.getContext('2d'); }
  buildHall(scene);
  // the popcorn tub in the kid's lap, kernels that hop out on each kick
  { const p = popcornTub(); p.scale.setScalar(0.27 * S / 0.85 * 1.0); p.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); const g = new THREE.Group(); p.position.y = 0.11 * S; g.add(p); scene.add(g); W.pop = g; }
  { const k = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#f1e6bc', roughness: 0.9 }), 8); k.frustumCulled = false; scene.add(k); W.kern = k; }
  // beams for the drop: four ceiling spots, amber / red, with soft visible cones
  W.beams = [];
  const bt = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); return c; })());
  [[-4.0, -1.5, '#ffb050'], [-1.2, 1.0, '#ff5a3a'], [1.5, -2.5, '#ffb050'], [3.6, 1.8, '#ff6a40']].forEach(([x, z, col], i) => {
    const g = new THREE.Group(); g.position.copy(M(x, 7.4, z)); scene.add(g);
    const len = 8; const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * S, 1.3 * S, len * S, 24, 1, true), new THREE.MeshBasicMaterial({ map: bt, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, opacity: 0.2 }));
    cone.position.y = -len / 2 * S; cone.userData.noAO = true; g.add(cone);
    const sp = new THREE.SpotLight(col, 20, 14 * S, 0.2, 0.6, 1.3); g.add(sp); const tg = new THREE.Object3D(); tg.position.set(0, -10 * S, 0); g.add(tg); sp.target = tg; g.userData.l = sp; W.beams.push(g); });
  { const n = 160, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.28, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  W.rimP = new THREE.DirectionalLight('#ffd2a0', 1.1); scene.add(W.rimP, W.rimP.target);
  // a soft warm fill from the screen side (no shadows) so faces in the rows read
  { const f = new THREE.PointLight('#ffc890', qn('fill', 14), 16 * S, 1.2); f.position.copy(M(-0.5, 3.2, 4.5)); scene.add(f); }
  W.cast = CAST.map((sp) => makeOne(sp, scene)); W.c = Object.fromEntries(W.cast.map((c) => [c.sp.k, c])); W.X = W.cast.filter((c) => /^x\d/.test(c.sp.k));
  W.fxA = installActionFX(ctx);
  W.cm = installColorMono(ctx);
  window.__ep1022 = { W, THREE, ctx };
  return expose(ctx, renderAt, 18.6, {});
}
