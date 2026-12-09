// ep950: a shot-for-shot remake of YouTube Short 8yqGuA4wgNc (Cutaway Lab, "How Did WW2 Guns Fire Through Propellers?", 20.7 s,
// 9:16) on its ORIGINAL audio, unchanged. The same CC BY models the original credits: "Spitfire F Mk IX (War Thunder)" by KojfDiscord
// (web/assets/models/sf950_spitfire, prop split off in Blender) and "Spandau LMG 08/15 machine gun" by jkillgore (sf950_spandau);
// the synchronizer (engine, cam, follower, push rod, trigger link) is our own. Sky: engine/sky950.js.
// 0 gun close | 2.0 wide, ring | 4.0 muzzle, shots, blade hit 5.15 | 5.4 tips fly | 6.6 x-ray | 9.0 head-on, muzzle rings |
// 10.2 the cam | 11.6 trigger | 12.8 bullet through the gap | 14.8 wide ring | 16.0 front orbit, tracers | 17.6 the near miss | 20.04 loop.
// Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { skyWorld } from '../engine/sky950.js';

const Q = new URLSearchParams(location.search), PI = Math.PI;
const H = (i) => { const x = Math.sin(i * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
const k01 = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => easeInOut(k01(t, a, b));
let ctx; const W = {};
const DUR = 20.666;
const T = { s2: 2.0, s3: 4.0, hit1: 5.15, s4: 5.4, hit2: 6.13, s5: 6.6, s6: 9.0, s7: 10.2, s8: 11.6, s8b: 12.0, s9: 12.8, s10: 14.8, s11: 16.0, s12: 17.6, loop: 20.04 };
const AX = v3(0, 0.042, 2.24);          // the prop axis point (prop plane), the shaft along +z

// ---- light: a warm amber sun, warm bounce off the cloud sea, gentle rims; vivid and clear
const SKY = { ...DAY, ...P({ top: '#2a6fd0', horizon: '#c8dcef', haze: '#d4dde8', sunColor: '#ffcf92', hemiSky: '#c6d8f0', hemiGround: '#eed2ae' }),
  sunDir: v3(0.5, 0.62, 0.62), sunI: 2.9, sunDisc: 0, hemiI: 0.9, amb: 0.1, envI: 0.5, exposure: 0.86, bloom: 0, vig: 0,
  saturation: 1.2, contrast: 1.06, clarity: 0.3, bounce: 0.5, fogNear: 260, fogFar: 1500, stars: 0, moon: 0, win: 0, lamp: 0 };
const env = (dir) => ({ ...SKY, sunDir: dir });

// ---- helpers
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, ...o });
const add = (par, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,200,0.8)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const starTex = canvasTex(256, 256, (c, w) => { c.translate(w / 2, w / 2); for (let i = 0; i < 7; i++) { c.rotate(PI * 2 / 7 + 0.3 * H(i)); const l = w * (0.3 + 0.2 * H(i + 3)); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -w * 0.05); c.lineTo(l, 0); c.lineTo(0, w * 0.05); c.fill(); } const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.18); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w * 0.18, 0, 7); c.fill(); });
const smokeTex = canvasTex(128, 128, (c, w) => { for (let i = 0; i < 9; i++) { const x = w * (0.3 + 0.4 * H(i)), y = w * (0.3 + 0.4 * H(i + 5)), r = w * (0.15 + 0.15 * H(i + 9)); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(150,140,130,0.55)'); g.addColorStop(1, 'rgba(150,140,130,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
const addSprite = (map, color = '#fff', blending = THREE.AdditiveBlending) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, blending, transparent: true, depthWrite: false, fog: false })); s.userData.noAO = true; ctx.scene.add(s); s.visible = false; return s; };

async function load(name) { return (await new GLTFLoader().loadAsync(`/web/assets/models/${name}/model.glb`)).scene; }

// ---- the plane: the Spitfire with its prop on a pivot; x-ray copies of every material
async function plane() {
  const g = await load('sf950_spitfire'); const P0 = new THREE.Group(); P0.add(g); ctx.scene.add(P0); g.updateMatrixWorld(true);
  const parts = {}, meshes = [];
  g.traverse((o) => { if (o.isMesh) { meshes.push(o); parts[o.name] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material; if (m.transparent && m.map) { m.transparent = false; m.alphaTest = 0.5; } if (!m.map && m.transparent) { m.opacity = Math.min(m.opacity, 0.35); o.castShadow = false; } } });
  const piv = new THREE.Group(); piv.position.copy(AX); P0.add(piv);
  const blades = [];
  for (const [k, n] of [[0, 'Blade_U'], [1, 'Blade_L'], [2, 'Blade_D'], [3, 'Blade_R']]) { const b = parts[n]; piv.attach(b); b.material = b.material.clone(); b.material.clippingPlanes = []; blades[k] = b; }
  piv.attach(parts.Hub);
  for (const m of meshes) { m.userData.mat = m.material; const x = m.material.clone(); x.transparent = true; x.depthWrite = false; x.alphaTest = 0; x.opacity = 0.2; x.clippingPlanes = m.material.clippingPlanes; m.userData.xmat = x; }
  // the blur disc for full-speed shots: soft streaks and the yellow tip ring
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.68, 96), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    map: canvasTex(1024, 1024, (c, w) => { const r0 = w / 2; c.translate(r0, r0);
      for (let r = 0.2; r < 1.0; r += 0.004) { const a = r > 0.9 ? 0.16 : 0.07 + 0.04 * Math.sin(r * 40); c.strokeStyle = r > 0.9 ? `rgba(240,196,40,${a})` : `rgba(30,32,36,${a})`; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * r0, 0, 7); c.stroke(); } }) }));
  disc.position.copy(AX).add(v3(0, 0, 0.04)); disc.userData.noAO = true; P0.add(disc);
  return { P0, g, parts, meshes, piv, blades, disc };
}

// ---- the guns: two Spandaus side by side on the cowling, muzzles just behind the prop
const GX = 0.16, MZ = 1.9;
async function guns(top) {
  const src = await load('sf950_spandau'); src.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const m = o.material; m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; } });
  src.updateMatrixWorld(true);
  const bb = new THREE.Box3(); src.traverse((o) => { if (o.isMesh && /Gunbarrel|MainGun/.test(o.material.name)) bb.expandByObject(o); });
  const s = 1.45 / (bb.max.z - bb.min.z), bar = new THREE.Box3(); src.traverse((o) => { if (o.isMesh && o.material.name === 'Gunbarrel') bar.expandByObject(o); });
  const bore = v3((bar.min.x + bar.max.x) / 2, (bar.min.y + bar.max.y) / 2, bb.max.z);
  const yB = top + 0.13, out = [];
  for (const sd of [-1, 1]) { const w = new THREE.Group(); const c = src.clone(true); c.scale.setScalar(s); c.position.copy(bore).multiplyScalar(-s); w.add(c); w.position.set(sd * GX, yB, MZ); ctx.scene.add(w); w.muzzle = v3(sd * GX, yB, MZ); out.push(w); }
  return { list: out, yB, len: 1.45 };
}

// ---- the synchronizer: engine block, the cam on its drive, a follower, push rod, the link to the trigger
const CR = 0.11, BUMP = 0.045;
const camR = (a) => CR + BUMP * Math.pow(Math.max(0, Math.cos(a)), 8);
function mech(top, yB) {
  const M = new THREE.Group(); ctx.scene.add(M);
  const iron = std('#4a4e55', { roughness: 0.45, metalness: 0.6 }), dark = std('#2c2e33', { roughness: 0.5, metalness: 0.5 }), alu = std('#9aa1a8', { roughness: 0.35, metalness: 0.7 });
  // a V12: crankcase, two cylinder banks, valve covers, the reduction gear housing at the front
  add(M, new THREE.BoxGeometry(0.42, 0.34, 1.55), iron, 0, -0.2, 0.85);
  for (const sd of [-1, 1]) { const b = add(M, new THREE.BoxGeometry(0.2, 0.3, 1.45), alu, sd * 0.15, -0.05, 0.85); b.rotation.z = -sd * 0.52; const v = add(M, new THREE.BoxGeometry(0.15, 0.06, 1.4), dark, sd * 0.24, 0.07, 0.85); v.rotation.z = -sd * 0.52;
    for (let i = 0; i < 6; i++) add(M, new THREE.CylinderGeometry(0.018, 0.018, 0.08, 10), dark, sd * 0.32, 0.01, 0.3 + i * 0.22).rotation.z = PI / 2; }
  const gh = add(M, new THREE.CylinderGeometry(0.27, 0.3, 0.32, 40), alu, 0, AX.y, 1.86); gh.rotation.x = PI / 2;
  // the cam, its plane the y-z plane (axis +x), driven off the gear housing under the right gun
  const C = v3(GX + 0.1, top - 0.24, 1.55);
  const sh = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = i / 96 * PI * 2, r = camR(a); sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const cg = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 4 }); cg.translate(0, 0, -0.02); cg.rotateY(PI / 2);
  const camMat = std('#a27a58', { roughness: 0.55, metalness: 0.1 });
  const cam = new THREE.Group(); cam.position.copy(C); M.add(cam); add(cam, cg, camMat);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; const b = add(cam, new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12), dark, 0.028, Math.cos(a) * 0.07, Math.sin(a) * 0.07); b.rotation.z = PI / 2; }
  add(M, new THREE.CylinderGeometry(0.022, 0.022, 0.2, 16), dark, C.x - 0.07, C.y, C.z).rotation.z = PI / 2;   // its shaft into the drive
  // follower block + push rod up to the gun, the link back to the trigger lever
  const hiMat = std('#8f949b', { roughness: 0.4, metalness: 0.6 });
  const fol = add(M, new THREE.BoxGeometry(0.06, 0.05, 0.07), hiMat, C.x, 0, C.z);
  const guide = add(M, new THREE.BoxGeometry(0.075, 0.09, 0.03), dark, C.x, C.y + CR + 0.11, C.z - 0.06);
  const rod = add(M, new THREE.CylinderGeometry(0.012, 0.012, 1, 12), hiMat, C.x, 0, C.z);
  const zT = MZ - 1.16, link = add(M, new THREE.CylinderGeometry(0.01, 0.01, 1, 12), hiMat, C.x, 0, 0); link.rotation.x = PI / 2;
  const lever = new THREE.Group(); lever.position.set(C.x, yB - 0.075, zT); M.add(lever); add(lever, new THREE.BoxGeometry(0.022, 0.09, 0.02), dark, 0, -0.045, 0);
  add(M, new THREE.BoxGeometry(C.x - GX + 0.03, 0.018, 0.018), hiMat, (C.x + GX) / 2, yB - 0.085, zT);   // the cross arm to the trigger
  void guide;
  return { M, C, cam, camMat, fol, rod, link, lever, hiMat, zT };
}

// ---- prop angle and how the blades are drawn, per shot. mode: 'blur' full speed (ghost blades + disc), 'slow'
function propState(t) {
  if (t < T.s3 || (t >= T.s10 && t < T.s12) || t >= T.loop) return { mode: 'blur', th: 1.35 * t };
  if (t < T.s5) return { mode: 'slow', th: 1.6 * (t - T.hit1) };
  if (t < T.s6) return { mode: 'slow', th: 0.55 * t };
  if (t < T.s7) return { mode: 'slow', th: 1.2 * (t - 9.3) };
  if (t < T.s9) return { mode: 'slow', th: 0.6 + 0.8 * t };
  if (t < T.s10) return { mode: 'slow', th: 2.2 * (t - 13.62) - 0.26 };
  return { mode: 'slow', th: 0.7 * (t - 20.2) + 0.26 };
}
const bladeDir = (th, k) => v3(-Math.sin(th + k * PI / 2), Math.cos(th + k * PI / 2), 0);

// ---- the break: blade k is cut at radius RC at time th0; the tip flies off tumbling
const RC = 0.6, BREAKS = [{ k: 0, t0: T.hit1, sd: 1 }, { k: 3, t0: T.hit2, sd: -1 }];
function tipPose(b, t, P0) {   // world matrix of the flying tip at t (its geometry is the blade's, in pivot space)
  const u = t - b.t0, d = bladeDir(propState(b.t0).th, b.k), tan = v3(-d.y, d.x, 0);
  const o = new THREE.Object3D(); o.position.copy(AX).add(d.clone().multiplyScalar(RC + 0.3)).add(d.clone().multiplyScalar(2.2 * u)).add(tan.multiplyScalar(1.1 * u)).add(v3(0, -1.2 * u * u, -3.2 * u * u - 0.8 * u));
  o.quaternion.setFromEuler(new THREE.Euler(3.1 * u * b.sd, 1.4 * u, 4.4 * u * b.sd)); o.updateMatrix();
  // back to the pivot frame: tip mesh = o * T(-(AX + d*(RC+0.3))) applied to pivot-space geometry rotated by th0
  const back = new THREE.Matrix4().makeTranslation(-(AX.x + d.x * (RC + 0.3)), -(AX.y + d.y * (RC + 0.3)), -AX.z);
  const piv0 = new THREE.Matrix4().compose(AX, new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), propState(b.t0).th), v3(1, 1, 1));
  return P0.matrixWorld.clone().multiply(o.matrix).multiply(back).multiply(piv0).multiply(new THREE.Matrix4().makeTranslation(-AX.x, -AX.y, -AX.z));
}

const bulletZ = (t) => (t < T.s10 ? 1.95 + 0.5 * (t - T.s9) : 1.92 + 0.066 * (t - T.s12));
// ---- cameras
const C3 = (x, y, z, lx, ly, lz, fov, name, roll = 0) => ({ name, pos: v3(x, y, z), look: v3(lx, ly, lz), fov, roll });
function shot(t) {
  const yB = W.g.yB, C = W.m.C;
  if (t < T.s2 || t >= T.loop) { const u = t >= T.loop ? 1.2 + (t - T.loop) : t; return C3(2.6 - 0.12 * u, 1.15 - 0.02 * u, 1.45 - 0.04 * u, 0.0, 0.45, 1.75, 46, 'gun'); }
  if (t < T.s3) { const u = k01(t, T.s2, T.s3), a = lerp(0.72, 0.62, u), d = 12.5; return C3(Math.sin(a) * d, 1.7, 0.6 + Math.cos(a) * d, 0.2, 0.05, 0.4, 40, 'wide'); }
  if (t < T.s4) { const u = t - T.s3; return C3(0.95 + 0.02 * u, 0.86, 1.25 + 0.05 * u, 0.05, 0.7, 2.25, 56, 'muzzle'); }
  if (t < T.s5) { const u = t - T.s4; return C3(-3.4 + 0.3 * u, 0.1, 6.4 - 0.2 * u, 0.1, 0.55, 1.6, 48, 'break'); }
  if (t < T.s6) { const u = ez(t, T.s5, T.s6); return C3(lerp(1.75, 1.45, u), lerp(1.35, 1.2, u), lerp(2.6, 2.4, u), 0.08, 0.3, 1.3, 46, 'xray'); }
  if (t < T.s7) { const u = t - T.s6; return C3(0, 0.42, 6.8 - 0.25 * u, 0, 0.36, 2, 34, 'headon'); }
  if (t < T.s8) { const u = t - T.s7; return C3(C.x + 0.62 - 0.04 * u, C.y + 0.12, C.z + 0.16, C.x, C.y + 0.08, C.z, 42, 'cam'); }
  if (t < T.s8b) { const u = t - T.s8; return C3(GX + 0.42, yB + 0.1, 1.55 - 0.35 * u, GX, yB - 0.03, 0.8 - 0.3 * u, 50, 'trig1'); }
  if (t < T.s9) { const u = t - T.s8b; return C3(GX + 0.3, yB - 0.12, 0.3 + 0.05 * u, GX, yB - 0.09, W.m.zT + 0.1, 48, 'trig2'); }
  if (t < T.s10) { const z = bulletZ(t); return C3(-GX - 0.5, yB + 0.05, z - 0.14, -GX, yB + 0.02, z - 0.05, 36, 'gap'); }
  if (t < T.s11) { const u = k01(t, T.s10, T.s11), a = lerp(0.75, 0.66, u), d = 10.5; return C3(Math.sin(a) * d, 1.2, 0.9 + Math.cos(a) * d, 0.1, 0.1, 0.9, 42, 'wide2'); }
  if (t < T.s12) { const u = ez(t, T.s11, T.s12), a = lerp(-0.42, 0.5, u), d = 7.6; return C3(Math.sin(a) * d, lerp(0.6, 1.0, u), 2 + Math.cos(a) * d, 0, 0.25, 1.2, 42, 'orbit'); }
  { const z = bulletZ(t); return C3(-GX - 0.45, yB + 0.09, z - 0.2, -GX, yB + 0.02, z + 0.06, 38, 'miss'); }
}
// the sun per shot: always keyed from the camera's side, warm
function sunFor(n) {
  return { gun: v3(0.6, 0.62, 0.5), wide: v3(0.55, 0.6, 0.6), muzzle: v3(0.7, 0.55, -0.1), break: v3(-0.6, 0.55, 0.6), xray: v3(0.55, 0.7, 0.4), headon: v3(0.35, 0.6, 0.75),
    cam: v3(0.6, 0.6, 0.4), trig1: v3(0.6, 0.6, 0.3), trig2: v3(0.6, 0.5, -0.4), gap: v3(-0.65, 0.55, 0.3), wide2: v3(0.55, 0.6, 0.6), orbit: v3(0.2, 0.6, 0.78), miss: v3(-0.6, 0.6, 0.2) }[n] || v3(0.5, 0.6, 0.6);
}

export async function setup() {
  ctx = await initStage('ep950', { look: 'pro' }); const { scene, renderer, camera } = ctx; camera.far = 3000; renderer.localClippingEnabled = true;
  Object.assign(ctx.cap.style, { top: '1215px', fontSize: '66px', letterSpacing: '0px', webkitTextStroke: '7px rgba(0,0,0,0.9)', textShadow: '0 5px 14px rgba(0,0,0,0.55)' });
  W.sky = skyWorld(scene);
  W.p = await plane();
  // the cowling's top over the gun station, by a ray
  const rc = new THREE.Raycaster(), hull = W.p.meshes.filter((m) => !/Blade|Hub/.test(m.name));
  const topAt = (x, z) => { rc.set(v3(x, 5, z), v3(0, -1, 0)); const h = rc.intersectObjects(hull, false)[0]; return h ? h.point.y : 0.45; };
  const top = Math.max(topAt(GX, 1.2), topAt(-GX, 1.2), topAt(GX, 0.6), topAt(GX, 1.6));
  W.top = top;
  W.g = await guns(top);
  W.m = mech(top, W.g.yB);
  // tips that fly: clones of the broken blades
  W.tips = BREAKS.map((b) => { const src = W.p.blades[b.k]; const m = new THREE.Mesh(src.geometry, src.material.clone()); m.matrixAutoUpdate = false; m.castShadow = true; m.material.clippingPlanes = [new THREE.Plane()]; scene.add(m); m.visible = false; return m; });
  // ring annotation around the prop disc, a bright bead running round it
  W.ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.035, 12, 160), new THREE.MeshBasicMaterial({ color: '#f2a23a', transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  W.ring.position.copy(AX).add(v3(0, 0, 0.08)); W.ring.userData.noAO = true; W.p.P0.add(W.ring);
  W.bead = addSprite(glowTex, '#ffd9a0');
  // muzzle markers for the head-on shot
  W.marks = W.g.list.map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffd21a', depthTest: false, transparent: true, fog: false })); m.renderOrder = 10; m.userData.noAO = true; scene.add(m); return m; });
  // muzzle flashes + their light, sparks, splinters, smoke, tracers, the bullet
  W.flash = W.g.list.map(() => addSprite(starTex, '#ffe2a8')); W.fl = new THREE.PointLight('#ffb050', 0, 1.2, 2); scene.add(W.fl);
  W.sparks = Array.from({ length: 60 }, () => addSprite(glowTex, '#ffb860'));
  W.smoke = Array.from({ length: 14 }, () => addSprite(smokeTex, '#ffffff', THREE.NormalBlending));
  const spl = std('#2a2b2e', { roughness: 0.7 }); W.splinters = Array.from({ length: 36 }, (_, i) => { const m = add(scene, new THREE.BoxGeometry(0.012 + 0.03 * H(i), 0.004, 0.05 + 0.12 * H(i + 2)), i % 4 ? spl : std('#f0c030')); m.visible = false; return m; });
  const trMat = new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  W.tracers = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), trMat); m.userData.noAO = true; m.visible = false; scene.add(m); return m; });
  W.bullet = new THREE.Group(); scene.add(W.bullet);
  { const cu = std('#c87a3a', { metalness: 0.85, roughness: 0.28 }); const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector2(0.011 * Math.sqrt(Math.sin(Math.min(1, u * 1.6) * PI / 2)) * (u > 0.97 ? 0.85 : 1), u * 0.058)); }
    const g = new THREE.LatheGeometry(pts.reverse(), 32); g.rotateX(PI / 2); g.translate(0, 0, -0.03); add(W.bullet, g, cu);
    W.trail = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0005, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8c0', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); W.trail.userData.noAO = true; scene.add(W.trail); }
  W.rim = new THREE.DirectionalLight('#ffe2b8', 1.1); scene.add(W.rim, W.rim.target);

  const render = (t) => {
    const sh0 = shot(t), dc = Q.get('dbgcam'); let sh = sh0; if (dc) { const a = dc.split(',').map(Number); sh = C3(a[0], a[1], a[2], a[3], a[4], a[5], a[6] || 45, sh0.name); }
    const n = sh.name, sd = sunFor(n); applyEnv(ctx, env(sd));
    W.rim.position.copy(sd).multiplyScalar(-40).setY(25); W.rim.target.position.set(0, 0, 1);
    camera.near = ['muzzle', 'gap', 'miss', 'cam', 'trig1', 'trig2'].includes(n) ? 0.01 : 0.08; camera.updateProjectionMatrix();
    W.sky.update(t, n === 'gap' || n === 'miss' ? 2.5 : ['muzzle', 'break', 'cam', 'trig1', 'trig2', 'xray'].includes(n) ? 8 : 38);
    const P = W.p, ps = propState(t);
    P.P0.updateMatrixWorld(true);
    P.piv.rotation.z = ps.th; P.piv.updateMatrixWorld(true);
    const blur = ps.mode === 'blur';
    P.disc.visible = blur; P.disc.rotation.z = -t * 3;
    // x-ray: the hull fades to a ghost from 6.6 through the trigger shots
    const xr = t >= T.s5 && t < T.s9 ? (n === 'headon' ? 0 : ez(t, T.s5, T.s5 + 0.15)) : 0;
    for (const m of P.meshes) { const ghost = xr > 0 || (blur && /Blade|Hub/.test(m.name) && m.name !== 'Hub'); m.material = ghost ? m.userData.xmat : m.userData.mat;
      if (ghost) m.userData.xmat.opacity = blur && /Blade/.test(m.name) ? (xr > 0 ? 0.2 : 0.34) : lerp(1, 0.2, xr); m.castShadow = !ghost; }
    W.m.M.visible = xr > 0 || n === 'cam' || n.startsWith('trig');
    // broken blades
    for (const [i, b] of BREAKS.entries()) {
      const broken = t >= b.t0 && t < T.s5, bl = P.blades[b.k], mat = bl.material === bl.userData.mat ? bl.material : bl.userData.xmat;
      for (const mm of [bl.userData.mat, bl.userData.xmat]) mm.clippingPlanes = [];
      if (broken) { const d = bladeDir(ps.th, b.k), pl = new THREE.Plane(d.clone().negate(), d.dot(AX) + RC); pl.applyMatrix4(P.P0.matrixWorld); mat.clippingPlanes = [pl]; }
      const tip = W.tips[i]; tip.visible = broken && t - b.t0 < 2.2;
      if (tip.visible) { tip.matrix.copy(tipPose(b, t, P.P0)); tip.matrixWorld.copy(tip.matrix); const d0 = bladeDir(0, b.k); const pl = new THREE.Plane(d0.clone(), -(d0.dot(AX) + RC)); pl.applyMatrix4(tip.matrix); tip.material.clippingPlanes = [pl]; }
    }
    // the cam and its follower, push rod, the link, the trigger lever
    const M = W.m, ca = n === 'cam' ? 2.4 * (t - 10.86) : n.startsWith('trig') ? 2.4 * (t - 11.86) : 1.3 * (t - 7.9);
    M.cam.rotation.x = -ca; const lift = camR(ca) - CR, fy = M.C.y + CR + lift + 0.025;
    M.fol.position.y = fy; M.rod.position.y = (fy + W.g.yB - 0.06) / 2; M.rod.scale.y = W.g.yB - 0.06 - fy;
    const pull = lift / BUMP; M.link.position.set(M.C.x, W.g.yB - 0.085, (M.C.z + M.zT) / 2 + 0.02 * pull); M.link.scale.y = M.C.z - M.zT;
    M.lever.rotation.x = -0.5 * pull;
    const camHi = (t > 7.5 && t < T.s6), rodHi = n === 'cam' && t > 11.12;
    M.camMat.emissive.set(camHi ? '#ff7a10' : '#000'); M.camMat.emissiveIntensity = camHi ? 0.55 + 0.25 * Math.sin(t * 9) : 0;
    M.hiMat.emissive.set(rodHi || (n.startsWith('trig')) ? '#ff8a20' : '#000'); M.hiMat.emissiveIntensity = rodHi || n.startsWith('trig') ? 0.7 : 0;
    // ring + bead
    const ringOn = n === 'wide' || n === 'wide2' || n === 'orbit';
    W.ring.visible = ringOn; W.ring.material.opacity = 0.85 * smooth(0, 0.25, t - (n === 'wide' ? T.s2 : n === 'wide2' ? T.s10 : T.s11));
    W.bead.visible = ringOn; if (ringOn) { const a = t * 2.6; W.bead.position.copy(AX).add(v3(Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0.08)); W.bead.scale.setScalar(0.45); }
    // muzzle markers: red while a blade covers that muzzle
    W.marks.forEach((mk, i) => { mk.visible = n === 'headon'; if (!mk.visible) return; const g = W.g.list[i].muzzle; mk.position.set(g.x, g.y, g.z + 0.02); mk.lookAt(camera.position);
      const ang = Math.atan2(-g.x, g.y - AX.y); let cov = false; for (let k = 0; k < 4; k++) { let d = (ps.th + k * PI / 2 - ang) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; if (Math.abs(d) < 0.2) cov = true; }
      mk.material.color.set(cov ? '#ff2a2a' : '#ffd21a'); mk.scale.setScalar(1 + 0.08 * Math.sin(t * 12)); });
    // gunfire: muzzle flashes at fixed beats; S3 shots in the gaps, then the one that hits; S11 bursts (with tracers)
    const fires = [4.40, 4.62, T.hit1 - 0.01, T.hit2 - 0.01, 16.18, 16.26, 16.34, 16.42];
    let fk = 0; W.flash.forEach((f) => { f.visible = false; });
    for (const tf of fires) { const u = t - tf; if (u >= 0 && u < 0.05) { const i = Math.round(tf * 100) % 2, f = W.flash[i], m = W.g.list[i].muzzle; f.visible = true; f.position.set(m.x, m.y, m.z + 0.09); f.scale.setScalar((n === 'orbit' ? 0.5 : 0.32) * (1 - u * 8)); f.material.rotation = tf * 7; fk = Math.max(fk, 1 - u * 20); } }
    W.fl.intensity = 0.8 * fk; W.fl.position.set(0, W.g.yB + 0.1, MZ + 0.2);
    W.tracers.forEach((tr, i) => { const tf = 16.18 + 0.08 * (i >> 1), u = t - tf; tr.visible = n === 'orbit' && u > 0 && u < 0.35; if (!tr.visible) return; const m = W.g.list[i % 2].muzzle, z = MZ + 0.4 + 40 * u; tr.position.set(m.x, m.y, z + 3); tr.rotation.x = PI / 2; tr.scale.set(1, 6, 1); });
    // the hit: sparks, splinters, smoke from the cut, for each break
    let si = 0, pi = 0, mi = 0; for (const o of [...W.sparks, ...W.splinters, ...W.smoke]) o.visible = false;
    for (const b of BREAKS) { const u = t - b.t0; if (u < 0 || u > 1.4 || t >= T.s5) continue; const d = bladeDir(propState(b.t0).th, b.k), hp = AX.clone().add(d.clone().multiplyScalar(RC));
      for (let i = 0; i < 30; i++) { const s = W.sparks[si++]; if (!s || u > 0.5) continue; const dir = v3(H(i) - 0.5, H(i + 7) - 0.3, H(i + 3) * 0.8 - 0.2).normalize(); s.visible = true; s.position.copy(hp).add(dir.multiplyScalar(u * (2 + 3 * H(i + 11)))).add(v3(0, -2 * u * u, -2 * u)); s.scale.setScalar(0.05 * (1 - u * 2)); }
      for (let i = 0; i < 18; i++) { const s = W.splinters[pi++]; if (!s) continue; const dir = v3(H(i + 20) - 0.5, H(i + 27) - 0.25, H(i + 23) - 0.6).normalize(); s.visible = true; s.position.copy(hp).add(dir.multiplyScalar(u * (1.2 + 2.5 * H(i + 31)))).add(v3(0, -3 * u * u, -2.5 * u * u)); s.rotation.set(u * 9 * H(i), u * 7, u * 11 * H(i + 1)); }
      for (let i = 0; i < 7; i++) { const s = W.smoke[mi++]; if (!s) continue; s.visible = true; s.material.opacity = 0.75 * (1 - u / 1.4); s.position.copy(hp).add(v3((H(i) - 0.5) * 0.3, (H(i + 3) - 0.3) * 0.3 + 0.1 * u, -0.9 * u)); s.scale.setScalar(0.12 + 0.45 * u * (0.6 + H(i + 5))); }
    }
    // the bullet in the macro shots
    const bOn = n === 'gap' || n === 'miss'; W.bullet.visible = W.trail.visible = bOn;
    if (bOn) { const g = W.g.list[0].muzzle, z = bulletZ(t); W.bullet.position.set(g.x, g.y, z); W.bullet.rotation.z = t * 6;
      const tl = n === 'gap' ? 0.25 : 0.14; W.trail.position.set(g.x, g.y, z - 0.03 - tl / 2); W.trail.rotation.x = -PI / 2; W.trail.scale.set(1, tl, 1); }
    const flash = Math.max(0, 1 - Math.abs(t - T.hit1 - 0.01) / 0.03) * 0.6;
    frame(ctx, t, sh, { steady: true, flash, flashColor: '#fff4e0', shadowSpan: ['wide', 'wide2', 'orbit', 'break', 'headon'].includes(n) ? 9 : 3 });
  };
  return expose(ctx, render, 0.6, {});
}
