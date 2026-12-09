// ep941: a beat-for-beat remake of YouTube Short uY3boilc6Nk (animunch, 12.84 s, 9:16) on its ORIGINAL audio, unchanged. The lead is a parody
// purple dinosaur of our own design (Tripo: web/assets/models/tripo941_dino). No captions (the Short has none). Sets: engine/yard941.js.
// 0 song + sway | 5.3 the flamethrower | 6.0 aim, kids gasp | 7.96 green-ray close-up | 10.85 the yard burns | 11.45 whip pan | 11.85 clubhouse.
// Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { yard, fireField, HOUSE, H, std, add, rb, cyl, tex } from '../engine/yard941.js';
const Q = new URLSearchParams(location.search), q0 = (k, d) => +(Q.get(k) ?? d), PI = Math.PI;
const T = { grab: 5.2, aim: 6.0, cu: 7.96, yard: 10.85, pan: 11.42, porch: 11.86 };
let ctx; const W = {};
const ENV = { ...DAY, ...P({ top: '#3a9cf0', horizon: '#c8e9ff', haze: '#c8e9ff', sunColor: '#ffdcae', hemiSky: '#fff2e6', hemiGround: '#c8a27c' }), sunDir: v3(-0.5, 0.75, 0.7), sunI: 2.4, hemiI: 1.05, amb: 0.1, envI: 0.35, bounce: 0.3, exposure: q0('ex', 0.98), sunDisc: 0, bloom: 0, vig: 0, saturation: 0.98, contrast: 0.98, clarity: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const FIRE = { ...ENV, ...P({ top: '#3a9cf0', horizon: '#d4ecff', haze: '#d4ecff', sunColor: '#ffcf94', hemiSky: '#ffe8d0', hemiGround: '#c89a70' }) };
const EVIL = { ...ENV, ...P({ top: '#1c8a20', horizon: '#1c8a20', haze: '#1c8a20', sunColor: '#ffb066', hemiSky: '#e8f0c0', hemiGround: '#5a8a30' }), sunDir: v3(-0.75, 0.2, 0.75), sunI: 2.5, hemiI: 1.0, exposure: 1.18 };
// ---- mouths, 1/8 s steps traced off the original. G grin, A wide, E talk with teeth, e small, O round, S shut
const MOUTH = 'GAGEAEEOeeSSSeOEEAAESEEGGGGEAAEOAEEAOGESSSEEAAEGAAAAGGGGGGGGGGGGGeeAeAAAGAGAeSAAAGAAAAAAAAAAAAAAAAAAAAAA';
function mouthTex() {
  const R = {}; const mk = (w, top, dep, teeth, tongue) => tex(1024, 640, (x) => {
    const p = new Path2D(); p.moveTo(512 - w, 150 - top); p.quadraticCurveTo(512, 235, 512 + w, 150 - top); p.bezierCurveTo(512 + w * 0.86, 150 + dep, 512 + w * 0.4, 190 + dep, 512, 190 + dep); p.bezierCurveTo(512 - w * 0.4, 190 + dep, 512 - w * 0.86, 150 + dep, 512 - w, 150 - top); p.closePath();
    x.fillStyle = '#33081c'; x.fill(p); x.save(); x.clip(p);
    if (tongue) { x.fillStyle = '#e0383c'; x.beginPath(); x.ellipse(512, 225 + dep, w * 0.62, dep * 0.46, 0, 0, 7); x.fill(); x.strokeStyle = '#a81e2c'; x.lineWidth = 8; x.beginPath(); x.moveTo(512, 150 + dep * 0.75); x.lineTo(512, 200 + dep); x.stroke(); }
    if (teeth) { x.strokeStyle = '#fffbee'; x.lineWidth = teeth * 2; x.beginPath(); x.moveTo(512 - w, 150 - top); x.quadraticCurveTo(512, 235, 512 + w, 150 - top); x.stroke(); }
    if (teeth > 100) { x.fillStyle = '#fffbee'; x.fillRect(0, 0, 1024, 640); x.strokeStyle = '#c9b8a8'; x.lineWidth = 6; x.beginPath(); x.moveTo(512 - w, 170 + dep * 0.1); x.quadraticCurveTo(512, 220 + dep * 0.8, 512 + w, 170 + dep * 0.1); x.stroke(); for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(512 + i * w * 0.21, 0); x.lineTo(512 + i * w * 0.2, 640); x.stroke(); } }
    x.restore(); x.strokeStyle = '#4a1466'; x.lineWidth = 18; x.lineJoin = 'round'; x.stroke(p); });
  R.A = mk(400, 30, 360, 44, 1); R.E = mk(380, 40, 190, 38, 1); R.e = mk(290, 0, 150, 26, 1); R.G = mk(410, 70, 190, 200, 0); R.O = tex(1024, 640, (x) => { x.fillStyle = '#33081c'; x.beginPath(); x.ellipse(512, 300, 120, 140, 0, 0, 7); x.fill(); x.lineWidth = 18; x.strokeStyle = '#4a1466'; x.stroke(); });
  R.S = tex(1024, 640, (x) => { x.lineWidth = 24; x.lineCap = 'round'; x.strokeStyle = '#4a1466'; x.beginPath(); x.moveTo(110, 120); x.quadraticCurveTo(512, 290, 914, 120); x.stroke(); }); return R;
}
async function loadDino() {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const g = (await L.loadAsync('/web/assets/models/tripo941_dino/model.glb')).scene;
  const root = new THREE.Group(); g.rotation.y = -PI / 2; root.add(g); root.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(g); const s = 8.2 / (bb.max.y - bb.min.y); g.scale.multiplyScalar(s); root.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(g); g.position.y -= bb.min.y; root.updateMatrixWorld(true);
  const B = {}, meshes = []; g.traverse((o) => { if (o.isMesh) { meshes.push(o); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.material.color.set('#fff2ff'); o.material.roughness = 0.75; o.material.metalness = 0; } if (o.isBone) { B[o.name.replace(/^mixamorig:?/, '')] = o; o.userData = { q: o.quaternion.clone(), pw: o.parent.getWorldQuaternion(new THREE.Quaternion()) }; } });
  const rot = (n, x, y = 0, z = 0) => { const b = B[n]; if (!b) return; const { pw } = b.userData, r = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); b.quaternion.premultiply(pw.clone().invert().multiply(r).multiply(pw)); };
  const D = { root, g, B, rot, meshes, bb, reset: () => Object.values(B).forEach((b) => b.quaternion.copy(b.userData.q)) };
  // hand IK (cyclic, from the pose so far); tg in the dino's own space
  D.hand = (sd, tg, k = 1) => { if (k <= 0) return; const t = D.root.localToWorld(tg.clone()), tip = B[sd + 'HandMiddle1'] || B[sd + 'HandIndex1'] || B[sd + 'Hand']; for (let n = 0; n < 8; n++) for (const nm of [sd + 'ForeArm', sd + 'Arm']) { const b = B[nm]; D.root.updateMatrixWorld(true); const o = b.getWorldPosition(v3()), h = tip.getWorldPosition(v3()), r = new THREE.Quaternion().setFromUnitVectors(h.sub(o).normalize(), t.clone().sub(o).normalize()); r.slerp(new THREE.Quaternion(), 1 - k); const pw = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(pw.clone().invert().multiply(r).multiply(pw)); } D.root.updateMatrixWorld(true); };
  // ---- the face, laid on the bind-pose muzzle by ray casts, then parented to the head bone
  const tri = []; for (const m of meshes) { const g0 = m.geometry, pa = g0.attributes.position, ix = g0.index, n = ix ? ix.count : pa.count, V = [], v = v3(); for (let i = 0; i < pa.count; i++) { m.getVertexPosition(i, v); V.push(v.clone().applyMatrix4(m.matrixWorld)); } for (let i = 0; i < n; i += 3) { const a = V[ix ? ix.getX(i) : i], b = V[ix ? ix.getX(i + 1) : i + 1], c = V[ix ? ix.getX(i + 2) : i + 2]; if (a.y > 4.4 && a.y < 6.6 && a.z > 1 && Math.abs(a.x) < 2.2) tri.push(...a.toArray(), ...b.toArray(), ...c.toArray()); } } const skin = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)), new THREE.MeshBasicMaterial({ side: 2 }));
  const rc = new THREE.Raycaster(), hit = (x, y) => { rc.set(v3(x, y, 20), v3(0, 0, -1)); const h = rc.intersectObject(skin)[0]; return h ? h.point : null; };
  const F = new THREE.Group(); root.add(F); const MY = q0('my', 5.42), MW = q0('mw', 1.75), MH = q0('mh', 1.5), nx = 44, ny = 26, geo = new THREE.PlaneGeometry(1, 1, nx, ny), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) * 2 * MW, y = MY + pos.getY(i) * MH, p = hit(x, y); if (p) pos.setXYZ(i, x, y, p.z); else pos.setXYZ(i, x, y, NaN); }
  { let last = 0; for (let i = 0; i < pos.count; i++) if (!isNaN(pos.getZ(i))) last = Math.max(last, pos.getZ(i)); const idx = []; const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].some((k) => isNaN(pos.getZ(ix[i + k])) || pos.getZ(ix[i + k]) < last - 2.6)) idx.push(ix[i], ix[i + 1], ix[i + 2]); for (let i = 0; i < pos.count; i++) if (isNaN(pos.getZ(i))) pos.setZ(i, 0); geo.setIndex(idx); geo.computeVertexNormals(); for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + 0.035); }
  W.mt = mouthTex(); W.mouth = new THREE.Mesh(geo, std('#fff', { map: W.mt.S, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4 })); W.mouth.receiveShadow = true; F.add(W.mouth);
  W.eyes = [-1, 1].map((sd) => { const E = new THREE.Group(); E.position.set(sd * q0('exx', 0.98), q0('ey', 7.95), q0('ez', 1.75)); F.add(E); const r = q0('er', 0.62); add(E, new THREE.SphereGeometry(r, 32, 24), std('#fffdf6', { roughness: 0.25 })); const pu = new THREE.Group(); E.add(pu); add(pu, new THREE.SphereGeometry(r * 0.46, 24, 16), std('#160b1e', { roughness: 0.2 }), 0, 0, r * 0.86).scale.z = 0.55; add(pu, new THREE.SphereGeometry(r * 0.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), -r * 0.14, r * 0.17, r * 1.1);
    const lid = add(E, new THREE.SphereGeometry(r * 1.07, 32, 16, 0, PI * 2, 0, PI / 2), std('#8a3cc8', { side: 2 })), br = add(E, new THREE.CapsuleGeometry(0.1, 0.75, 6, 12), std('#4a1a78'), 0, r * 1.32, r * 0.75); br.rotation.z = PI / 2; return { E, pu, pm: pu.children[0], lid, br, sd }; });
  F.updateMatrixWorld(true); D.B.Head && D.B.Head.attach(F); D.F = F; return D;
}
// ---- the flamethrower: muzzle toward -x, pistol grip at the origin
function gunMesh() {
  const g = new THREE.Group(), st = std('#9aa0a8', { metalness: 0.6, roughness: 0.35 }), dk = std('#2c2d33', { metalness: 0.4, roughness: 0.5 }), rz = [0, 0, PI / 2];
  add(g, rb(2.5, 0.62, 0.5, 0.12), st, -0.9, 0.5, 0); add(g, rb(1.7, 0.2, 0.36, 0.06), std('#c4c9d0', { metalness: 0.7, roughness: 0.3 }), -0.8, 0.88, 0); add(g, cyl(0.4, 0.4, 1.3, 32), dk, -2.6, 0.5, 0, ...rz); for (let i = 0; i < 4; i++) add(g, cyl(0.44, 0.44, 0.09, 32), std('#45474f', { metalness: 0.5 }), -2.15 - i * 0.28, 0.5, 0, ...rz); add(g, cyl(0.2, 0.2, 0.9, 24), st, -3.5, 0.5, 0, ...rz); add(g, cyl(0.31, 0.26, 0.32, 24), dk, -3.95, 0.5, 0, ...rz); add(g, rb(0.34, 0.95, 0.36, 0.1), dk, 0, -0.1, 0, 0, 0, 0.2); add(g, rb(0.3, 0.62, 0.36, 0.1), dk, -2.5, -0.1, 0); add(g, cyl(0.2, 0.2, 0.28, 20), dk, 0.06, -0.66, 0); add(g, cyl(0.06, 0.06, 0.16, 12), std('#ffb020', { emissive: '#ff8a10', emissiveIntensity: 1.5 }), -4.0, 0.12, 0); add(g, new THREE.TorusGeometry(0.2, 0.05, 8, 20), st, -0.32, 0.1, 0); return g;
}
const hoseMat = std('#70757e', { metalness: 0.3, roughness: 0.5 });
function hose(a, b, sag) { const m = a.clone().lerp(b, 0.5); m.y = Math.min(a.y, b.y) - sag; const c = new THREE.CatmullRomCurve3([a, a.clone().add(v3(0.05, -0.5, 0)), m, b.clone().add(v3(0.4, -0.3, 0)), b]); if (W.hose.geometry) W.hose.geometry.dispose(); W.hose.geometry = new THREE.TubeGeometry(c, 44, 0.12, 12); }
// the song's sway, -1 (leans to screen left) .. 1, traced from the original
const SW = [[0, -1], [0.18, -0.9], [0.45, 0], [0.75, 0.9], [1.1, 1], [1.6, 0.9], [2.0, 0], [2.35, -0.85], [2.8, -1], [3.25, -0.9], [3.55, 0], [3.95, 0.9], [4.3, 1], [4.55, 0.6], [4.85, 0], [99, 0]];
const key = (K, t) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return lerp(x, y, easeInOut(clamp((t - a) / (b - a)))); };
function poseDino(t) {
  const D = W.dino, yd = t >= T.yard, cu = t >= T.cu && !yd, sw = t < 5 ? key(SW, t) : 0, aim = smooth(T.grab + 0.35, T.aim, t), beat = Math.abs(Math.sin(t * PI / 0.42)), R = D.rot; D.reset();
  D.root.position.set(0, 0, 0); D.root.rotation.set(0, 0, 0); D.root.scale.setScalar(1);
  if (yd) { D.root.position.set(3.5, 0, 0); D.root.rotation.y = -0.92; D.root.position.y = 0; }
  const ch = MOUTH[Math.floor(t * 8 + 1e-6)] || 'A', open = { A: 1, E: 0.5, e: 0.3, O: 0.35, G: 0.2, S: 0 }[yd ? 'A' : ch];
  W.mouth.material.map = W.mt[yd ? 'A' : ch]; W.mouth.visible = yd || ch !== 'S';
  R('Hips', 0, 0, -0.03 * sw); R('Spine', 0.02 * open, 0, -0.07 * sw); R('Spine1', 0, 0.06 * sw, -0.06 * sw); R('Spine2', -0.04 * aim, 0, -0.04 * sw);
  const glance = t > 6.4 && t < T.cu ? key([[6.4, 0], [6.55, 0.35], [6.75, 0.35], [6.9, -0.4], [7.1, -0.4], [7.25, 0], [99, 0]], t) : 0;
  R('Head', -0.07 * open + (cu ? 0.1 + 0.03 * Math.sin(t * 23) * open : 0) + (yd ? -0.08 + 0.04 * Math.sin(t * 25) : 0) + 0.03 * beat * (t < 5 ? 1 : 0), glance + 0.16 * sw + (yd ? 0.12 : 0), -0.07 * sw + (cu ? 0.05 * Math.sin(t * 4.2) : 0));
  if (sw > 0) { R('RightUpLeg', 0, 0, -0.16 * sw); R('RightFoot', -0.22 * sw, 0, 0); } else { R('LeftUpLeg', 0, 0, -0.16 * sw); R('LeftFoot', 0.22 * sw, 0, 0); }
  // arms: to the kids on the sway, over the belly between; then the gun
  const bl = 1 - Math.abs(sw), grab = smooth(T.grab - 0.35, T.grab, t), back = grab * (1 - smooth(T.grab + 0.1, T.grab + 0.45, t));
  const RS = v3(lerp(-1.0, -2.6, 1 - bl), lerp(3.2, 3.0 + 0.2 * sw, 1 - bl), lerp(3.6, 2.6, 1 - bl)), LS = v3(lerp(1.0, 2.6, 1 - bl), lerp(3.2, 3.0 - 0.2 * sw, 1 - bl), lerp(3.6, 2.6, 1 - bl)); LS.lerp(v3(2.6, 3.0, -1.3), back);
  // the gun: swung from behind his back, up, over and down across the belly
  const G = W.gun; G.visible = t > T.grab + 0.1; const gp = cu ? v3(1.55, 3.0, 3.8) : yd ? v3(1.55, 3.1, 3.7) : v3(1.55, 3.1, 3.75), k = smooth(T.grab + 0.1, T.grab + 0.45, t), k2 = smooth(T.grab + 0.45, T.aim, t);
  if (yd || cu || t > T.grab) {
    const up = v3(2.8, 3.7, 2.6); let p = v3(2.85, 2.6, -1.3).lerp(up, k).lerp(gp, k2), rz = lerp(-1.52, 0, Math.pow(k2, 1.3)), ry = 0; p.z += 2.6 * Math.sin(PI * Math.pow(k2, 0.6));
    if (cu) { const u = easeOut(clamp((t - T.cu) / 0.3)); rz = lerp(0.35, -0.12, u) + 0.012 * Math.sin(t * 30); p.y = lerp(2.2, gp.y, u); ry = 0.12; }
    if (yd) { rz = 0.03 * Math.sin(t * 40); ry = 0.45; p = v3(1.35, 3.0, 3.35); }
    G.position.copy(p); G.rotation.set(0, ry, rz); G.scale.setScalar(1.12); D.root.updateMatrixWorld(true); G.updateMatrixWorld(true);
    const lh = D.root.worldToLocal(G.localToWorld(v3(0.1, 0.0, 0.15))), rh = D.root.worldToLocal(G.localToWorld(v3(-2.45, 0.0, 0.1))); LS.lerp(lh, grab); RS.lerp(rh, k2); if (cu || yd) { LS.copy(lh); RS.copy(rh); }
  }
  D.hand('Right', RS); D.hand('Left', LS); D.root.updateMatrixWorld(true);
  W.hose.visible = W.tank.visible = G.visible; W.tank.visible = t > T.grab + 0.4; if (G.visible) hose(D.root.worldToLocal(G.localToWorld(v3(0.06, -0.8, 0))), v3(2.2, 2.4, -1.7), lerp(0.4, 0.8, k2));
  // face
  const mad = t < T.aim - 0.1 ? 0 : t < T.cu ? 1 : yd ? 1 : 0.3, bk = blinkAt(t, 0.2) && t < 5.8;
  for (const e of W.eyes) { const s = e.sd, lidA = bk ? 1.9 : cu ? (t % 1.1 > 0.75 ? 0.5 : -0.2) : mad ? 0.5 : 0.25; e.lid.rotation.set(-0.75 + lidA * 0.9, 0, mad && !cu ? -s * -0.35 : 0); e.br.position.y = 0.66 + (cu ? 0.1 : 0) - 0.05 * mad; e.br.rotation.z = PI / 2 + (cu ? -s * -0.25 : mad ? s * 0.42 : -s * 0.16); const tw = cu ? 0.06 * Math.sin(t * 37 + s) : 0; e.pu.rotation.set(cu ? -0.12 : -0.22, (t < 5 ? 0.35 * sw : t < T.cu ? glance : yd ? -0.3 : -s * 0.12) + tw, 0); e.pm.scale.set(cu ? 0.8 : 1, cu ? 0.8 : 1, 0.55); e.E.scale.setScalar(cu ? 1.16 : 1); }
}
// ---- the children
const CAST = { girl: ['farm_lily', '#ff86c4'], boy: ['farm_finn', '#ff8a2c'], blond: ['farm_oliver', null], yel: ['farm_ep33_girl', '#ffd83c'], teal: ['farm_ep31_boy', '#7ae8d8'], grey: ['farm_jake', null], zoe: ['farm_zoe', null] };
function mkKid([av, tint], ph) {
  const c = makeCharacter({ avatar: av, alti: true, skin: '#f2c79a', caustic: false, scale: 1 }); ctx.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  if (tint) c.torso.traverse((o) => { let n = o; while (n && n !== c.torso) { if (n === c.neck || n === c.head) return; n = n.parent; } if (o.isMesh && o.material && o.material.color) { let a = o; while (a.parent && a.parent !== c.torso && !c.arms.includes(a.parent)) a = a.parent; const bx = new THREE.Box3().setFromObject(o), hand = c.arms.includes(a.parent) && bx.max.y < 3.0; if (!hand) { o.material = o.material.clone(); if (av === 'farm_lily') o.material.map = null; o.material.color.set(tint); } } });
  if (tint) c.arms.forEach((A) => A.children.filter((m) => m.isMesh).forEach((m) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, y = (b.min.y + b.max.y) / 2; if (y > (av === 'farm_finn' || av === 'farm_lily' ? -0.75 : -1.35)) { m.material = m.material.clone(); if (av === 'farm_lily') m.material.map = null; m.material.color.set(tint); } }));
  if (av === 'farm_lily') { const b = new THREE.Box3(); c.torso.children.filter((m) => m.isMesh).forEach((m) => { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); }); const h = new THREE.Shape(); h.moveTo(0, -0.4); h.bezierCurveTo(-0.75, 0.1, -0.35, 0.65, 0, 0.25); h.bezierCurveTo(0.35, 0.65, 0.75, 0.1, 0, -0.4); const z = isFinite(b.max.z) ? b.max.z : 0.5, q = new THREE.Mesh(new THREE.ShapeGeometry(h, 20), std('#8a8cf0')); q.position.set(0, isFinite(b.max.y) ? lerp(b.min.y, b.max.y, 0.62) : 1.2, z + 0.02); c.torso.add(q); }
  jointify(c); c.ph = ph; c.root.scale.setScalar(KS); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const l = c.root.worldToLocal(c.arms[0].getWorldPosition(v3())).x > 0; c.sd = { L: l ? 0 : 1, R: l ? 1 : 0 }; c.foot = new THREE.Box3().setFromObject(c.root).min.y; return c;
}
const KS = 0.84;
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.order = 'YXZ'; c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(KS); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((a) => a.quaternion.identity()); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); if (c.hipY) c.hips.position.y = c.hipY; }
const kidsHide = () => Object.values(W.kid).forEach((c) => { c.root.visible = false; });
function stand(c, t, x, sd) { // sd: -1 on screen left
  rs(c); c.root.visible = true; const gasp = t > 6.12, sw = t < 5 ? key(SW, t) : 0; c.root.position.set(x + sd * (sd > 0 ? 0.95 * smooth(5.15, 5.4, t) - 0.6 * smooth(5.85, 6.1, t) : 0.25 * smooth(6.1, 6.25, t)), -c.foot, 2.3); c.root.rotation.y = -sd * (gasp ? 0.62 : 0.5); c.torso.rotation.z = -0.07 * sw; c.neck.rotation.set(gasp ? 0.05 : -0.18, -sd * 0.35, 0.05 * Math.sin(t * 7.5)); 
  const inr = c.arms[sd < 0 ? c.sd.L : c.sd.R], out = c.arms[sd < 0 ? c.sd.R : c.sd.L], el = c.elbow[c.arms.indexOf(inr)];
  if (!gasp) { inr.rotation.set(-0.7 - 0.12 * Math.sin(t * 7.5), 0, 0); el.rotation.x = -0.35; out.rotation.x = 0.15 * Math.sin(t * 7.5); } else { const q = 0.04 * Math.sin(t * 60); for (const a of [inr, out]) { a.rotation.set(-0.7 + q, 0, 0); c.elbow[c.arms.indexOf(a)].rotation.x = -1.2; } }
  const shout = sd > 0 && t > 6.6 && t < 7.74; c.setFace(!gasp ? (t < 5.5 ? 'happy' : 'neutral') : shout ? (Math.floor(t * 9) % 2 ? 'scream' : 'terrified') : 'shocked', { blink: !gasp && blinkAt(t, c.ph) });
}
function run(c, t, x, z, dir, o = {}) { // dir: travel direction along x
  rs(c); c.root.visible = true; const ph = t * 17 + c.ph * 7, s = Math.sin(ph), am = 0.95; c.legs[0].rotation.x = s * am; c.legs[1].rotation.x = -s * am; c.knee[0].rotation.x = Math.max(0, -Math.cos(ph)) * 1.1 + 0.1; c.knee[1].rotation.x = Math.max(0, Math.cos(ph)) * 1.1 + 0.1;
  c.torso.rotation.x = 0.2; c.neck.rotation.set(-0.15, -dir * 0.55, 0.1 * Math.sin(ph)); if (o.reach) c.arms.forEach((a, i) => { a.rotation.x = -1.45 + 0.2 * Math.sin(ph + i * 3); }); else c.arms.forEach((a, i) => { const ss = i === c.sd.L ? 1 : -1; a.rotation.set(-2.75 + 0.25 * Math.sin(ph * 1.2 + i * 2), 0, ss * 0.8); });
  c.root.rotation.y = dir * 0.9; c.root.position.set(x, -c.foot, z); c.root.updateMatrixWorld(true); const lo = Math.min(...c.knee.map((k, i) => k.localToWorld(v3(0, -c.J.shin, 0)).y)); c.root.position.y = -lo + 0.28 * Math.abs(Math.cos(ph)); c.setFace(Math.floor(t * 7 + c.ph * 9) % 2 ? 'scream' : 'terrified', { blink: false });
  // slapstick: the seat of the clothes is alight
  const n = o.fire ?? 5; for (let i = 0; i < n; i++) W.fire.put(x - dir * (0.35 + 0.2 * i), 1.5 + 0.3 * i, z - 0.5 - 0.05 * i, 1.3 - 0.1 * i, 1.5 + 0.4 * H(i + c.ph), i * 0.31 + c.ph, { lx: -dir * 1.1 });
}
// ---- fire
const JET0 = () => W.gun.localToWorld(v3(-4.2, 0.5, 0));
function burn(t) {
  const F = W.fire, gr = smooth(T.yard - 0.1, T.yard + 0.15, t);
  for (let i = 0; i < 80; i++) F.put(-40 + i * 0.95 + H(i), 5.9 + 0.9 * H(i * 3), -13.6 - (i % 3) * 0.5, 3.3, (4.2 + 2.4 * H(i * 7)) * gr, H(i));
  const K = W.yard.house, pt = (x, y, z, w, h, s) => { const p = K.localToWorld(v3(x, y, z)); F.put(p.x, p.y, p.z, w, h, s); };
  for (let i = 0; i < 24; i++) pt(-7.5 + i * 0.68, HOUSE.deck + 9.5, 2.6 - 1.4 * H(i), 3.0, 2.6 + 2.2 * H(i * 5), H(i * 2)); for (let i = 0; i < 24; i++) pt(-6 + i * 0.52, HOUSE.deck - 0.25, 0.9 + 0.6 * H(i), 2.7, 3.1 + 1.6 * H(i * 4), H(i * 3)); pt(-6.6, 0, 8.6, 2.2, 4.2, 0.4); pt(-6.1, 0, 8.9, 1.5, 2.8, 0.8); pt(7.4, 0.6, 7.2, 2, 3.4, 0.2);
  if (t >= T.yard) { W.dino.root.updateMatrixWorld(true); const a = JET0(), b = K.localToWorld(v3(5.2, 4.6, 5.5)), reach = clamp((t - T.yard + 0.05) / 0.22); for (const [N, kind, sc] of [[80, 1, 1], [64, 2, 0.62]]) for (let i = 0; i < N; i++) { const ph = i / N + t * 1.9, u = ph % 1, j = Math.floor(ph) * 7 + i; if (u > reach) continue; const sp = (0.1 + 1.6 * u) * sc, p = a.clone().lerp(b, u); p.y += (H(j) - 0.5) * sp + 1.1 * u * (1 - u); p.z += (H(j * 3) - 0.5) * sp; const w = (0.55 + 3.4 * Math.pow(u, 0.75)) * sc * (kind > 1 ? 1 - 0.45 * u : 1); F.put(p.x, p.y, p.z, w * 1.4, w, H(j), { blob: kind }); } W.fl.position.copy(a).add(v3(-2, 0.5, 1.5)); }
}
// ---- cameras
const C1 = { pos: v3(0, 5.2, 20), look: v3(0, 5.15, 0), fov: 40 };
function shot(t) {
  if (t < T.cu) { const k = Math.pow(smooth(7.78, T.cu, t), 2); return { name: 'song', pos: v3(0, lerp(5.6, 5.8, k), lerp(20.5 - 0.06 * t, 11, k)), look: v3(0, lerp(5.3, 5.6, k), 0), fov: 44 }; }
  if (t < T.yard) { const u = t - T.cu, k = 1 - easeOut(clamp(u / 0.28)); return { name: 'evil', pos: v3(0, 4.9, 15 + 3 * k - 0.4 * u), look: v3(0, 5.2, 2), fov: 41, roll: 0.02 * Math.sin(t * 3) }; }
  const k = easeInOut(clamp((t - T.pan) / (T.porch - T.pan))); return { name: 'yard', pos: v3(lerp(0.1, -13.5, k), lerp(8.6, 6.6, k), lerp(26, 25, k)), look: v3(lerp(0.2, -18.2, k), lerp(5.0, 5.7, k), lerp(0, -4, k)), fov: lerp(37, 39, k) };
}
export async function setup() {
  ctx = await initStage('ep941', { look: 'pro', avatars: Object.values(CAST).map((c) => c[0]) }); const { scene } = ctx; ctx.camera.far = 3000;
  await loadAlti(['neutral', 'happy', 'shocked', 'scared', 'scream', 'terrified', 'blink']); U.skinGlow = 0.08;
  const KIT = {}; await Promise.all(Object.entries({ slide: 'playground-slide', swing: 'backyard-swing-set', tree: 'broad-canopy-shade-tree' }).map(async ([k, n]) => { KIT[k] = (await new GLTFLoader().loadAsync(`/web/assets/pfkits/neighborhood/${n}.glb`)).scene; KIT[k].traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); }));
  W.yard = yard(scene, (k, par, x, y, z, ry, s) => { const o = KIT[k].clone(true); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(3.4 * s); par.add(o); return o; });
  W.dino = await loadDino(); scene.add(W.dino.root); W.gun = gunMesh(); W.hose = new THREE.Mesh(new THREE.BufferGeometry(), hoseMat); W.hose.castShadow = true; W.hose.frustumCulled = false; W.tank = new THREE.Group(); for (const s of [-1, 1]) { add(W.tank, new THREE.CapsuleGeometry(0.62, 1.5, 8, 24), std('#8d939c', { metalness: 0.6, roughness: 0.35 }), s * 0.68, 0, 0); add(W.tank, cyl(0.2, 0.2, 0.35), std('#d8a020'), s * 0.68, 1.5, 0); } W.tank.position.set(0, 3.5, q0('tz', -2.3)); W.tank.position.z = q0('tz', 0.2); W.dino.root.add(W.gun, W.hose, W.tank);
  W.kid = {}; let i = 0; for (const [k, a] of Object.entries(CAST)) W.kid[k] = mkKid(a, 0.13 + 0.17 * i++);
  W.fire = fireField(scene, 900);
  W.rays = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uT; float h(float n){return fract(sin(n*91.7)*4375.5);} float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);} void main(){ vec2 p=v; float a=atan(p.y,p.x)/6.28318+.5,r=length(p); float k=0.; for(int j=0;j<3;j++){ float N=j==0?34.:j==1?58.:90.; float x=a*N+uT*(j==1?-2.2:1.5); float i=mod(floor(x),N),f=fract(x); f=f*f*(3.-2.*f); k+=mix(h(i+float(j)*7.),h(mod(i+1.,N)+float(j)*7.),f)/(float(j)+1.); } k=smoothstep(.75,1.5,k); vec3 c=mix(vec3(.01,.22,.01),vec3(.05,.42,.03),smoothstep(12.,3.,r)); c=mix(c,vec3(.75,.95,.6),k*smoothstep(11.5,3.,r)*.9); gl_FragColor=vec4(c,1.); }' })); W.rays.position.set(0, 4.9, -6); W.rays.userData.noAO = true; scene.add(W.rays);
  W.rim = new THREE.DirectionalLight('#ffd9a0', 1.0); W.rim.position.set(6, 9, -9); W.fl = new THREE.PointLight('#ff8a2a', 0, 30, 1.3); scene.add(W.rim, W.fl);
  const render = (t) => {
    const yd = t >= T.yard, cu = t >= T.cu && !yd; applyEnv(ctx, cu ? EVIL : yd ? FIRE : ENV); W.yard.G.visible = !cu; W.rays.visible = cu; W.rays.material.uniforms.uT.value = t; W.rim.color.set(cu ? '#b8ff7a' : '#ffd9a0'); W.rim.intensity = cu ? 2.2 : 1.0; W.fl.intensity = yd ? 34 + 9 * Math.sin(t * 31) : 0; W.yard.rainbow.visible = !yd && !cu; scene.background && 0;
    W.yard.tree.visible = yd; W.yard.stars.forEach((s, i) => { s.visible = !yd && !cu; const k = Math.max(0, Math.sin(t * 3.1 + i * 2.1)); s.scale.setScalar(0.15 + 1.1 * k * k); s.material.opacity = k; });
    poseDino(t); kidsHide(); W.fire.begin(t); const K = W.kid;
    if (t < T.cu) { stand(K.girl, t, -3.95, -1); stand(K.boy, t, 3.95, 1); }
    if (yd) { const u = t - T.yard; burn(t);
      run(K.boy, t, -2.6 + 8 * u, 8 + 1.0 * u, 1); run(K.teal, t, 1.4 + 9 * u, 6.6, 1, { reach: 1 }); if (u < 0.5) run(K.zoe, t, -3.6 - 8 * u, 6.2, -1, { fire: 0 });
      run(K.girl, t, 3.6 - 13.6 * Math.min(u, 0.5) - 23 * Math.max(0, u - 0.5), 5.2, -1); run(K.grey, t, -1.4 - 8 * Math.min(u, 0.4) - 24 * Math.max(0, u - 0.4), 4.1, -1, { fire: 3 });
      run(K.blond, t, key2([[11.2, 8], [11.6, 2], [11.85, -11.5], [12.12, -15], [12.45, -24], [13, -34]], t), lerp(5.2, 7, smooth(11.5, 11.9, t)), -1, { reach: 1 });
      if (t > 11.45 && t < 11.95) run(K.yel, t, lerp(-8.0, -5.4, (t - 11.45) / 0.5), 9.2, 1); }
    W.fire.end();
    let sh = shot(t); const dc = (Q.get('dc') || '').split(';').map((x) => x.split('|')).find((x) => Math.abs(+x[0] - t) < 0.004 && x[1]), d = dc ? dc[1] : Q.get('dbgcam'); if (d) { const a = d.split(',').map(Number); sh = { name: 'dbg', pos: v3(a[0], a[1], a[2]), look: v3(a[3], a[4], a[5]), fov: a[6] || 45 }; }
    frame(ctx, t, sh, { steady: true, shake: yd && t < T.yard + 0.3 ? 0.5 * (1 - (t - T.yard) / 0.3) : 0, shadowSpan: cu ? 12 : 30 });
  };
  return expose(ctx, render, 9.2, {});
}
const key2 = (K, t) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return lerp(x, y, clamp((t - a) / (b - a))); };
