// ep946: a beat-for-beat remake of YouTube Short -qVT8I2gUYI (ROBzone S2, "Roblox Sell Lemons", 15.6 s, 9:16) on its ORIGINAL audio.
// A tycoon button: lemon tree -> lemon column -> metal tower -> glass skyscraper, a giant meme face on the lemon plot laughing at
// him, the leap off the top, the plot resets, and he lands back on the bare baseplate. Kit: engine/lemon946.js.
// Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { H, std, add, tex, studTex, sandTex, faceTextures, makeLead, makeButton, sparkleTex, stages, clouds, puffs } from '../engine/lemon946.js';
const Q = new URLSearchParams(location.search), q0 = (k, d) => +(Q.get(k) ?? d), PI = Math.PI;
// cuts and beats (seconds of the original)
const T = { B1: 0.933, B2: 1.367, C: 2.133, D: 2.65, E: 5.0, F: 6.383, G: 7.167, H: 8.6, I: 9.483, J: 10.5, K: 12.233, L: 12.467, M: 13.283, N: 13.9, O: 14.2,
  tree: 2.65, col: 3.95, metal: 5.5, sky: 8.45, gone: 12.63, green: 13.283, jump: 11.38 };
let ctx; const W = {};
const ENV = { ...DAY, ...P({ top: '#1f9ff0', horizon: '#a6e4ff', haze: '#a6e4ff', sunColor: '#ffd9a4', hemiSky: '#fff0dc', hemiGround: '#c89c68' }), sunDir: v3(-0.42, 0.82, 0.62), sunI: 2.5, hemiI: 1.0, amb: 0.12, envI: 0.4, bounce: 0.32,
  exposure: q0('ex', 0.95), sunDisc: 0, bloom: 0, vig: 0, saturation: 1.04, contrast: 0.98, clarity: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const FZ = 6, FS = 80;   // the ground face: centre z and size (eyes at x +-21, z -13; mouth z ~ +15)

// ---------------------------------------------------------------- the lead
const L = () => W.lead;
function pose(t) {
  const P_ = L(); P_.reset(); const r = P_.root, A = P_.arms, G = P_.legs, base = buttonY(t) + 1.25; let face = 'smile';
  const squat = (d) => { const a = Math.acos(clamp((2 - d) / 2, -1, 1)); P_.hips.position.y = 2 - d; G[0].rotation.z = -a; G[1].rotation.z = a; };
  const idle = (k = 1) => { A[0].rotation.set(0.05 * Math.sin(t * 3), 0, -0.06 * k); A[1].rotation.set(-0.05 * Math.sin(t * 3), 0, 0.06 * k); P_.neck.rotation.y = 0.05 * Math.sin(t * 1.7); };
  if (t < T.B1) { // looking over at the next plot, swinging his arm
    r.position.set(10, 0, 9); r.rotation.y = -PI / 2 - 0.25; const u = t / T.B1; A[1].rotation.set(lerp(-0.4, -2.1, easeInOut(clamp(u * 1.4))), 0, 0.15); A[0].rotation.set(0.35 * Math.sin(t * 6), 0, -0.05); G[0].rotation.x = 0.25 * Math.sin(t * 8); G[1].rotation.x = -0.25 * Math.sin(t * 8); P_.neck.rotation.y = 0.2; face = 'open';
  } else if (t < T.B2 + 0.03) { r.position.set(0, 0, -3.7); idle(); face = 'open'; }
  else if (t < T.C) { // the hop onto the button
    const u = clamp((t - T.B2 - 0.03) / 0.4), y = u < 1 ? lerp(0, 1.25, u) + 2.0 * Math.sin(PI * u) : 1.25; r.position.set(0, y, lerp(-3.7, 0, easeInOut(u)));
    if (u < 1) { A.forEach((a, i) => a.rotation.set(-2.6 * Math.sin(PI * u), 0, (i ? 1 : -1) * 0.3)); G[0].rotation.x = -0.6 * Math.sin(PI * u); G[1].rotation.x = 0.3 * Math.sin(PI * u); face = 'open'; }
    else { const k = clamp((t - T.B2 - 0.43) / 0.12); squat(0.35 * Math.sin(PI * k)); A[0].rotation.set(0, 0, -0.7); A[1].rotation.set(0, 0, 0.7); face = 'smile'; }
  } else if (t < T.D) { r.position.set(0, base - (t > 2.32 ? 0.28 : 0), 0); const k = smooth(T.C, T.C + 0.15, t); squat(0.18 * k); A[0].rotation.set(-0.2, 0, -0.55 - 0.1 * Math.sin(t * 30)); A[1].rotation.set(-0.2, 0, 0.55 + 0.1 * Math.sin(t * 30)); face = 'strain'; }
  else if (t < T.G) { r.position.set(0, base, 0); idle(); A[0].rotation.z = -0.15; A[1].rotation.z = 0.15; face = 'smile'; }
  else if (t < T.J) { // the top of the metal tower: smug, then laughing; rides the skyscraper up
    r.position.set(0, base, 0); const lean = smooth(7.55, 7.75, t);
    A[0].rotation.set(-0.1, 0, lerp(-0.55, -1.25, lean)); A[1].rotation.set(lerp(-0.1, -0.5, lean), 0, lerp(0.55, 0.25, lean)); P_.hips.rotation.z = 0.12 * lean; P_.neck.rotation.set(0.06 * Math.sin(t * 18) * lean, -0.25 * lean, -0.1 * lean); r.rotation.y = 0.35 * lean;
    face = t < 7.6 ? 'smug' : 'laugh'; if (t >= T.H) { idle(); face = 'smug'; }
  } else if (t < T.K) { // the roof: then the leap into the sky
    const c = smooth(T.jump - 0.18, T.jump - 0.04, t) * (1 - smooth(T.jump - 0.02, T.jump + 0.06, t));
    if (t < T.jump) { r.position.set(0, base, 0); idle(); squat(0.5 * c); A[0].rotation.z = -0.3 - 0.5 * c; A[1].rotation.z = 0.3 + 0.5 * c; face = t > 11.0 ? 'smug' : 'smile'; }
    else { const u = t - T.jump; r.position.copy(jumpPos(t)); r.rotation.set(-0.4, u * 3, 0.3 * Math.sin(u * 6)); A[0].rotation.set(-2.9, 0, -0.2); A[1].rotation.set(-2.9, 0, 0.2); G[0].rotation.x = 0.4; G[1].rotation.x = -0.3; face = 'laugh'; }
  } else if (t < T.O) { // falling back down (seen in shot N)
    const u = clamp((t - T.N) / (T.O - T.N)); r.position.set(0, lerp(30, 2.5, u * u * 0.5 + u * 0.5), -4); r.rotation.set(PI * 0.9 + 0.6 * u, 0.4 * u, 0.2); A[0].rotation.set(-2.7, 0, -0.5); A[1].rotation.set(-2.7, 0, 0.5); G[0].rotation.x = 0.5; G[1].rotation.x = -0.5; face = 'open';
  } else { // back on the baseplate
    const u = t - T.O, land = Math.max(0, 1 - u / 0.3); r.position.set(0, 0, -4); squat(0.6 * Math.sin(PI * clamp(u / 0.35)) * (u < 0.35 ? 1 : 0)); A[0].rotation.set(-0.6 * land, 0, -0.5 * land - 0.05); A[1].rotation.set(-0.6 * land, 0, 0.5 * land + 0.05);
    const mad = smooth(14.78, 14.95, t); r.rotation.y = 0.55 * mad; P_.hips.rotation.z = -0.06 * mad; A[0].rotation.set(lerp(A[0].rotation.x, -0.9 + 0.1 * Math.sin(t * 9), mad), 0, lerp(-0.05, -0.35, mad)); P_.neck.rotation.set(-0.08 * mad, -0.35 * mad, 0.05 * mad);
    face = u < 0.3 ? 'open' : t < 14.8 ? 'smile' : 'angry';
  }
  r.visible = !(t >= T.K && t < T.N);
  P_.setFace(face);
}

// ---------------------------------------------------------------- the plot
const jumpPos = (t) => { const u = t - T.jump; return v3(-3 * easeOut(clamp(u / 0.9)), W.st.sky.top + 1.25 + 70 * (1 - Math.pow(1 - clamp(u / 0.85), 2)), -25 * clamp(u / 0.85)); };
function stageAt(t) { if (t < T.tree || t >= T.gone) return null; if (t < T.col) return ['tree', T.tree]; if (t < T.metal) return ['column', T.col]; if (t < T.sky) return ['metal', T.metal]; return ['sky', T.sky]; }
function buttonY(t) { const s = stageAt(t); if (!s) return 0; const st = W.st[s[0]]; return st.top * (s[0] === 'sky' ? riseK(t) : 1); }
const riseK = (t) => lerp(33.6 / 121, 1, easeOut(clamp((t - T.sky) / 0.4)));
function plot(t) {
  for (const k of Object.keys(W.st)) { W.st[k].real.visible = W.st[k].ghost.visible = false; }
  const s = stageAt(t); W.btn.visible = t < T.gone;
  if (s) { const [k, t0] = s, st = W.st[k], u = t - t0, gh = u < 0.28; const g = gh ? st.ghost : st.real; g.visible = true; const pop = 0.82 + 0.18 * easeOut(clamp(u / 0.2)); g.scale.set(pop, k === 'sky' ? riseK(t) : pop, pop); if (k !== 'sky') g.scale.y = pop; }
  W.btn.position.y = buttonY(t); const pressed = t > 2.32 && t < T.tree; W.btn.userData.top.position.y = pressed ? 0.72 : 1.0; W.btn.userData.top.material.color.set(pressed ? '#9a9ca2' : '#ffd31a'); W.btn.userData.top.material.emissiveIntensity = pressed ? 0 : 0.25;
  const yel = t >= T.tree && t < T.green; W.ground.material = yel ? W.sandM : W.studM;
  W.face.visible = yel; const fk = t < T.col ? 'laugh' : t < 4.65 ? 'flat' : t < T.metal ? 'laugh' : t < T.F ? 'grimace' : t < T.G ? 'sideLaugh' : t < 12.66 ? 'side' : 'pout'; W.face.material.map = W.FT[fk];
}

// ---------------------------------------------------------------- cameras
const cam = (name, pos, look, fov = 55, roll = 0) => ({ name, pos, look, fov, roll });
const pv = (a, b, k) => a.clone().lerp(b, k);
function shot(t) {
  if (t < T.B1) { const u = t / T.B1, w = smooth(0.82, T.B1, t); return cam('A', v3(lerp(15.6, 15.0, u), 5.4, lerp(12.4, 11.8, u)), v3(lerp(-60, -30, w), lerp(8, 6, w), lerp(-6, 40, w * w)), 50); }
  if (t < T.B2) { const u = (t - T.B1) / (T.B2 - T.B1); return cam('B1', v3(0, 5.2, lerp(19, 17.5, u)), v3(0, 2.9, -1), 52); }
  if (t < T.C) { const u = (t - T.B2) / (T.C - T.B2); return cam('B2', v3(0, 5.3, lerp(13.5, 12.6, u)), v3(0, 3.6, -0.5), 54); }
  if (t < T.D) { const u = (t - T.C) / (T.D - T.C); return cam('C', v3(0.6, 5.6, lerp(10.4, 9.6, u)), v3(0, 4.3, 0), 50); }
  if (t < T.E) { const k = easeOut(clamp((t - T.D) / 0.5)), k2 = smooth(3.9, 4.4, t); const p = pv(v3(0, 32, 20), v3(0, 46, 52), k).lerp(v3(0, 60, 62), k2), l = pv(v3(0, 12, 0), v3(0, 8, 3), k).lerp(v3(0, 13, 3), k2); return cam('D', p, l, 50); }
  if (t < T.F) { const k = smooth(T.metal, T.metal + 0.5, t); return cam('E', pv(v3(0, 50, 46), v3(0, 68, 62), k), pv(v3(0, 16, 2), v3(0, 21, 2), k), 52); }
  if (t < T.G) { const u = (t - T.F) / (T.G - T.F); return cam('F', v3(lerp(-27, -26, u), 9, lerp(1, 0, u)), v3(-16.5, 0, -9), 46, -0.1); }
  if (t < T.H) { const y = buttonY(t) + 1.25, u = (t - T.G) / (T.H - T.G); return cam('G', v3(0.4, Math.min(y, 33.85) + 4.0, lerp(13.5, 12.5, u)), v3(0, Math.min(y, 33.85) + 3.0, 0), 50); }
  if (t < T.I) { const u = (t - T.H) / (T.I - T.H); return cam('H', v3(24, 5, 50), v3(lerp(-2, 2, u), lerp(80, 100, u), 0), 62, 0.12); }
  if (t < T.J) { const u = (t - T.I) / (T.J - T.I); return cam('I', v3(0, lerp(117, 115, u), 21), v3(0, 0, 6), 66); }
  if (t < T.K) { const u = (t - T.J) / (T.K - T.J), up = smooth(T.jump, T.jump + 0.5, t); const jy = t > T.jump ? jumpPos(t).y : 0; return cam('J', v3(0, 126 + 6 * up, lerp(60, 55, u)), v3(0, lerp(125, jy - 4, up), -4), 52); }
  if (t < T.L) return cam('K', v3(0, 117, 21), v3(0, 0, 6), 70);
  if (t < T.M) { const u = (t - T.L) / (T.M - T.L), k = easeOut(clamp(u / 0.55)); return cam('L', v3(0, lerp(135, 62, k), lerp(16, 9, k)), v3(0, 0, lerp(-2, 4, k)), 62); }
  if (t < T.N) return cam('M', v3(0, 22, 0.6), v3(0, 0, 0), 60);
  if (t < T.O) return cam('N', v3(0, 6, 30), v3(0, 15, -6), 60);
  const u = t - T.O; return cam('O', v3(0, 3.9, lerp(10.5, 9.6, clamp(u / 1.4))), v3(0, 2.9, -4), 52);
}

export async function setup() {
  ctx = await initStage('ep946', { look: 'pro' }); const { scene } = ctx; ctx.camera.far = 5000;
  // ground: the plot (green studs, later yellow sand), the next plot over (a yellow rise with a grinning face), the baseplate, the dirt wall
  W.studM = std('#ffffff', { map: studTex('#25c22a', [30, 35]), roughness: 0.75 }); W.sandM = std('#ffffff', { map: sandTex([6, 7]), roughness: 0.85 });
  W.ground = add(scene, new THREE.PlaneGeometry(120, 140), W.studM, 0, 0, 0, -PI / 2); W.ground.castShadow = false;
  const bp = add(scene, new THREE.PlaneGeometry(3000, 3000), std('#ffffff', { map: studTex('#22b828', [750, 750]), roughness: 0.75 }), 0, -0.05, 0, -PI / 2); bp.castShadow = false;
  const nb = new THREE.Group(); nb.position.set(-60, 0, 0); nb.rotation.z = -0.42; scene.add(nb); add(nb, new THREE.PlaneGeometry(220, 140), std('#ffffff', { map: sandTex([10, 7]), roughness: 0.85 }), -110, 0.02, 0, -PI / 2).castShadow = false;
  W.FT = faceTextures(); const nf = add(nb, new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: W.FT.grin, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4 }), -45, 0.06, 2, -PI / 2, 0, PI / 2); nf.castShadow = false;
  W.face = add(scene, new THREE.PlaneGeometry(FS, FS), new THREE.MeshStandardMaterial({ map: W.FT.laugh, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4 }), 0, 0.04, FZ, -PI / 2); W.face.castShadow = false;
  const wm = std('#ffffff', { map: studTex('#8a4a22', [130, 3]), roughness: 0.85 }); add(scene, new THREE.BoxGeometry(520, 12, 6), wm, 0, 6, -74);
  for (const sx of [-1, 1]) add(scene, new THREE.BoxGeometry(6, 12, 300), wm, sx * 263, 6, 75);
  // tall grass tufts on the green
  { const gm = std('#4fd04a', { roughness: 0.7, side: 2 }), g = new THREE.BufferGeometry(); const pos = []; for (let i = 0; i < 260; i++) { const x = (H(i) - 0.5) * 230, z = -70 + H(i + 9) * 120; if (Math.abs(x) < 9 && Math.abs(z) < 9) continue; for (let b = 0; b < 4; b++) { const a = H(i * 4 + b) * PI, h = 1.2 + 1.6 * H(i + b * 7), w = 0.18, ox = x + (H(i + b) - 0.5) * 1.2, oz = z + (H(i + b * 3) - 0.5) * 1.2, dx = Math.cos(a) * w, dz = Math.sin(a) * w, lean = 0.3 * (H(b + i * 2) - 0.5); pos.push(ox - dx, 0, oz - dz, ox + dx, 0, oz + dz, ox + lean, h, oz + lean * 0.5); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); W.grass = new THREE.Mesh(g, gm); W.grass.castShadow = true; W.grass.receiveShadow = true; scene.add(W.grass); }
  // the button, the four upgrades, the lead
  W.btn = makeButton(); scene.add(W.btn);
  W.st = stages(); for (const s of Object.values(W.st)) scene.add(s.real, s.ghost);
  W.lead = makeLead(); scene.add(W.lead.root);
  W.sp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sparkleTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(W.sp);
  W.cl = clouds(scene); W.pf = puffs(scene); W.pf2 = puffs(scene, 18);
  // leaves shaken off the tree
  W.leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 0.4), std('#46c03a', { side: 2, roughness: 0.6 }), 40); scene.add(W.leaves);
  // sun glare for the low angle on the skyscraper (a camera-space sprite)
  W.glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.25, 'rgba(255,236,200,0.75)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
  W.glare.renderOrder = 10; ctx.camera.add(W.glare); scene.add(ctx.camera); W.glare.position.set(-0.55, 1.1, -2); W.glare.scale.setScalar(1.4);
  W.rim = new THREE.DirectionalLight('#ffd6a0', 1.1); W.rim.position.set(30, 60, -80); scene.add(W.rim, W.rim.target);
  // the title, as the Short has it (top of frame, white with a dark edge)
  const ti = document.createElement('div'); ti.innerHTML = 'Sell Lemons<br>be like'; Object.assign(ti.style, { position: 'absolute', left: '0', right: '0', top: '150px', textAlign: 'center', fontFamily: 'ITTInter, sans-serif', fontWeight: '800', fontSize: '76px', lineHeight: '1.08', color: '#fff', webkitTextStroke: '11px #1a1a24', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35)', pointerEvents: 'none' });
  if (!Q.get('notitle')) document.getElementById('stage').appendChild(ti);

  const render = (t) => {
    applyEnv(ctx, ENV); pose(t); plot(t);
    // build effects: a puff and a ring at each upgrade, the sparkle on the button, the jump ring, the landing splat
    W.pf.hide(); W.pf2.hide(); const by = buttonY(t);
    for (const [t0, sz] of [[T.tree, 9], [T.col, 8], [T.metal, 11]]) { W.pf.burst(t, t0, v3(0, 5, 0), sz, 0.45); W.pf.ring(t, t0, v3(0, 0.3, 0), 4, sz * 2.2, 0.6, 1.5); }
    W.pf.burst(t, T.sky - 0.05, v3(0, 30, 0), 13, 0.5);
    if (t > T.jump - 0.03 && t < T.jump + 0.55) W.pf.ring(t, T.jump - 0.02, v3(0, by + 1.6, 0), 1.5, 9, 0.55, 3);
    if (t >= T.M && t < T.N) { W.pf2.burst(t, T.M - 0.05, v3(0, 0.2, 0), 7, 0.4); W.pf.ring(t, T.M - 0.08, v3(0, 0.2, 0), 3, 9, 0.45, 2); }
    { const u = clamp((t - 1.43) / 0.28); W.sp.visible = u > 0 && u < 1; W.sp.position.set(0.9, 1.4, 1.9); W.sp.scale.setScalar(2.4 * Math.sin(PI * u)); W.sp.rotation.z = u * 1.5; }
    { const on = t > T.tree + 0.2 && t < T.col; W.leaves.visible = on; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < 40; i++) { const ph = (t - T.tree) * 0.6 + H(i) , u = ph % 1, a = H(i + 3) * PI * 2, r = 6.5 + 4 * u; q.setFromEuler(e.set(t * 3 + i, t * 2 + i * 2, 0)); m.compose(v3(Math.cos(a) * r, 9.2 + 6 * H(i + 1) - 10 * u * u, Math.sin(a) * r), q, v3(1, 1, 1).multiplyScalar(Math.sin(PI * u))); W.leaves.setMatrixAt(i, m); } W.leaves.instanceMatrix.needsUpdate = true; }
    let sh = shot(t); const d = Q.get('dbgcam'); if (d) { const a = d.split(',').map(Number); sh = { name: 'dbg', pos: v3(a[0], a[1], a[2]), look: v3(a[3], a[4], a[5]), fov: a[6] || 50 }; }
    W.glare.visible = sh.name === 'H'; W.glare.material.opacity = 0.9 + 0.1 * Math.sin(t * 9);
    W.grass.visible = !(t >= T.tree && t < T.green);
    // clouds face the camera
    ctx.camera.position.copy(sh.pos); ctx.camera.lookAt(sh.look); W.cl.face(ctx.camera);
    const span = { A: 40, B1: 20, B2: 20, C: 16, D: 50, E: 50, F: 40, G: 16, H: 90, I: 90, J: 60, K: 90, L: 70, M: 30, N: 40, O: 20 }[sh.name] || 60;
    frame(ctx, t, sh, { steady: true, shadowSpan: span, shake: sh.name === 'O' && t < T.O + 0.25 ? 0.6 * (1 - (t - T.O) / 0.25) : 0 });
  };
  return expose(ctx, render, 3.4, {});
}
