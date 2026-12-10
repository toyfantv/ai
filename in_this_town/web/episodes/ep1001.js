// ep1001 "Baby Egg Stole His Dad's Moustache?!": a parody remake of YouTube Short Bh-w20O-EvY (Xonova USA, 26 s, 9:16) on its
// ORIGINAL audio, unchanged (build/ep1001/mix.wav via tools/ep1001/mktl.py). The Short's format: a story panel on top, a drink-runner
// game underneath. Here both are one three.js scene: the runner track (layer 0, the main camera) and a beach stage far away
// (layer 1) filmed by a second camera into a render target, composited into the top of the frame by a pass after the AO.
// Cast (code-built parodies, engine/egg1001.js): a blue spiky speedster, a round red-coated doctor with a huge orange moustache,
// his bald baby with a little one. Alti Wyre faces; the baby's troll face (Alti 'trolle') once he has the big moustache.
// Warm light (amber key, warm bounce, gentle rims), vivid and clear, render samples 1. Every state is a pure function of t.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (the story camera)  ?gcam=... (the game camera)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, lerp, smooth, v3, U } from '../engine/core.js';
import { loadAlti, attachAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import * as E from '../engine/egg1001.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const { R } = E, PI = Math.PI;
const SX = 1000;                  // the story stage's origin (x); it looks down -z at the sea
const SPLIT = 0.46;               // the story panel: the top 46% of the frame
const V = 17;                     // the runner's speed (units a second)

// ---- the story's beats (read off the original at 3 fps; the lines from its audio) ----
const B = { peek: 0, startle: 1.9, hold: 4.4, wink: 7.85, arrive: 11.1, land: 11.55, talk: 12.3, reach: 14.0, stand: 15.4, son: 16.35, flash: 17.86, after: 17.95, yank: 19.95, off: 21.35, scream: 21.75, face: 22.8, close: 24.6, end: 26.1 };
const LINES = [];   // [speaker, text, t0, t1]: filled from the timeline (mktl.py)

// ---- helpers ----
const ease = (a, b, t) => smooth(a, b, t);
function K(list, t) {   // keyframes [[t, v]] eased (numbers or Vector3s)
  if (t <= list[0][0]) return list[0][1];
  for (let i = 0; i < list.length - 1; i++) { const [t0, a] = list[i], [t1, b] = list[i + 1]; if (t < t1) { const k = smooth(t0, t1, t); return a.isVector3 ? a.clone().lerp(b, k) : lerp(a, b, k); } }
  return list[list.length - 1][1];
}
const wp = (o, p = v3(0, 0, 0)) => { o.updateMatrixWorld(true); return o.localToWorld(p.clone()); };
function talk(who, t) { for (const [w, txt, a, b] of LINES) if (w === who && t >= a && t < b + 0.04) return visemeAt(txt, a, b + 0.04, t); return null; }
function face(c, name, t, ph, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph), viseme: o.talk === false ? undefined : (talk(c.who, t) || undefined) }); }
const PF = new Map();
const PFIDS = ['palm-tree-a307da', 'date-palm-657fdb', 'chilean-palm-45fef5', 'beach-parasol-fd4530', 'striped-deck-chair-70b506', 'beach-ball-4b2a9b', 'beach-bucket-dc52dd', 'pool-lounger-9c6e46', 'beach-flag-pole-2bf334', 'palm-sapling-ef7ae4'];
async function loadPF() { const l = new GLTFLoader(); await Promise.all(PFIDS.map(async (id) => { try { PF.set(id, await l.loadAsync(`/web/assets/polyfork/${id}.glb`)); } catch (e) { console.warn('pf ' + id, e.message); } })); }
function pf(id, { x = 0, y = 0, z = 0, ry = 0, s = 1 } = {}, parent) {
  const g = PF.get(id); if (!g) return new THREE.Group();
  const m = g.scene.clone(true); m.scale.setScalar(3.4 * s); m.position.set(x, y, z); m.rotation.set(0, ry, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  (parent || W.scene).add(m); return m;
}
const onLayer = (o, n) => o.traverse((x) => x.layers.set(n));

// =================================================================== the runner (bottom)
const px = (t) => 3.0 * Math.sin(t * 0.85 + 0.4) + 1.1 * Math.sin(t * 2.05 + 1.3);
const pz = (t) => -V * t;
const PADS = [[4.45, 'red'], [13.55, 'yellow'], [19.35, 'green'], [20.4, 'red'], [21.45, 'yellow']];
const PADCOL = { red: '#ff3346', yellow: '#ffe21c', green: '#3be24a' };
function kindAt(t) { let k = 'yellow'; for (const [a, c] of PADS) if (t >= a) k = c; return k; }
function buildRunner(scene) {
  E.track(scene, 900);
  // palms, parasols and loungers along both sides
  const ids = ['palm-tree-a307da', 'date-palm-657fdb', 'palm-tree-a307da', 'chilean-palm-45fef5'];
  for (let i = 0; i < 70; i++) {
    const s = i % 2 ? 1 : -1, z = 20 - i * 7.2 - R(i) * 4, x = s * (E.TRACK_W / 2 + 4 + R(i + 3) * 18);
    pf(ids[i % 4], { x, z, ry: R(i + 5) * 6, s: 1.1 + R(i + 7) * 0.6 });
    if (i % 5 === 2) pf('beach-parasol-fd4530', { x: s * (E.TRACK_W / 2 + 3 + R(i + 9) * 6), z: z - 2, ry: R(i) * 6, s: 1.2 });
    if (i % 7 === 4) pf('striped-deck-chair-70b506', { x: s * (E.TRACK_W / 2 + 4 + R(i + 2) * 6), z: z + 2, ry: s > 0 ? -PI / 2 : PI / 2, s: 1.2 });
    if (i % 9 === 1) pf('beach-ball-4b2a9b', { x: s * (E.TRACK_W / 2 + 2.5 + R(i + 4) * 4), y: -0.6, z: z + 3, s: 1.3 });
  }
  // the pickups: drinks in the runner's path (collected) and to its sides (missed), gems after the second pad
  W.items = []; W.gems = []; W.popT = [];
  const kinds = ['red', 'green', 'yellow'];
  const proto = { red: E.drink('red', 0.42), green: E.drink('green', 0.42), yellow: E.drink('yellow', 0.42) };
  let n = 0;
  for (let t = 0.45; t < 26.3; t += 0.33) {
    if (PADS.some(([a]) => Math.abs(a - t) < 0.3)) continue;
    const z = pz(t), x = clamp(px(t), -4.6, 4.6), take = R(t * 13) > 0.18;
    const k = kinds[Math.floor(R(t * 7 + 1) * 3)];
    if (take) { const m = proto[k].clone(); m.position.set(x + (R(t * 3) - 0.5) * 0.6, 0, z); scene.add(m); W.items.push({ m, tc: t }); n++; }
    if (R(t * 5 + 2) > 0.45) { const s = x > 0 ? -1 : 1, x2 = clamp(x + s * (3.5 + R(t) * 1.5), -5.2, 5.2), m = proto[kinds[(Math.floor(R(t * 9) * 3))]].clone(); m.position.set(x2, 0, z - 1.2); scene.add(m); W.items.push({ m, tc: null }); }
  }
  for (let t = 12.2; t < 19.2; t += 0.62) { const g = E.gem(); g.position.set(clamp(px(t), -4.6, 4.6), 1.0, pz(t)); scene.add(g); W.gems.push({ m: g, tc: t }); }
  for (let t = 22.2; t < 26.3; t += 0.9) { const g = E.gem(); g.position.set(clamp(px(t) + 3.4 * (R(t) > 0.5 ? 1 : -1), -4.9, 4.9), 1.0, pz(t)); scene.add(g); W.gems.push({ m: g, tc: null }); }
  W.collect = W.items.filter((i) => i.tc !== null).map((i) => i.tc).sort((a, b) => a - b);
  W.gemT = W.gems.filter((i) => i.tc !== null).map((i) => i.tc);
  // the pads
  W.pads = PADS.map(([t, c]) => { const p = E.pad(PADCOL[c]); p.position.set(clamp(px(t), -3.0, 3.0), 0, pz(t)); scene.add(p); return { p, t }; });
  // obstacles: spiked rollers off the path, a swinging mallet the runner slips past (t 3.9)
  W.rollers = [];
  for (const t of [2.6, 8.3, 10.6, 15.4, 18.1, 23.3, 25.4]) { const r = E.spikeRoller(), x = px(t), s = x > 0 ? -1 : 1; r.position.set(clamp(x + s * 4.2, -5.2, 5.2), 0, pz(t)); scene.add(r); W.rollers.push(r); }
  W.ham = E.hammer(); W.hamT = 3.9; W.ham.position.set(0, 8.4, pz(W.hamT)); scene.add(W.ham);
  W.player = E.player(); scene.add(W.player);
  // drops and "+1"s
  const plus = E.canvasTex(256, 128, (x, w, h) => { x.font = '900 96px ITTInter, Arial'; x.textAlign = 'center'; x.lineWidth = 14; x.strokeStyle = '#0d5a1a'; x.strokeText('+1', w / 2, 100); x.fillStyle = '#7dff5a'; x.fillText('+1', w / 2, 100); void h; });
  W.plus = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: plus, transparent: true, depthTest: false })); s.scale.set(1.6, 0.8, 1); s.renderOrder = 9; s.visible = false; scene.add(s); W.plus.push(s); }
  const dg = new THREE.SphereGeometry(0.12, 8, 6);
  W.drops = new THREE.InstancedMesh(dg, new THREE.MeshStandardMaterial({ roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.15 }), 160); W.drops.frustumCulled = false; scene.add(W.drops);
}
function hamAngle(t) { return 1.15 * Math.cos((t - W.hamT) * 3.4) * (px(W.hamT) > 0 ? -1 : 1); }
function poseRunner(t) {
  const x = px(t), z = pz(t), dx = (px(t + 0.02) - px(t - 0.02)) / 0.04, kind = kindAt(t);
  const p = W.player; p.position.set(x, Math.abs(Math.sin(t * 8.5)) * 0.22, z); p.rotation.set(-0.06, -dx * 0.06, -dx * 0.05);
  // the face: open eyes on a pad and for a beat after, otherwise the happy ^^ face
  const onPad = PADS.some(([a]) => t > a - 0.25 && t < a + 0.55);
  p.set(kind, onPad ? 'open' : 'happy');
  const sq = PADS.reduce((m, [a]) => Math.max(m, t > a && t < a + 0.3 ? Math.sin((t - a) / 0.3 * PI) : 0), 0);
  p.scale.set(1 + 0.12 * sq, 1 - 0.14 * sq, 1 + 0.12 * sq);
  for (const it of W.items) it.m.visible = it.tc === null || t < it.tc;
  for (const it of W.items) if (it.m.visible) it.m.rotation.y = Math.sin(t * 2 + it.m.position.z) * 0.3;
  for (const g of W.gems) { g.m.visible = g.tc === null || t < g.tc; g.m.rotation.y = t * 2.5 + g.m.position.z; g.m.position.y = 1.0 + Math.sin(t * 4 + g.m.position.z) * 0.15; }
  for (const { p: pd, t: a } of W.pads) { const k = t > a && t < a + 0.6 ? (t - a) / 0.6 : 0; pd.ring.scale.set(1 + 0.5 * k, 1 + 0.5 * k, 0.5); pd.ring.material.emissiveIntensity = 0.25 + (k > 0 ? 1.5 * (1 - k) : 0); }
  for (const r of W.rollers) r.rotation.y = t * 2.2;
  W.ham.arm.rotation.z = hamAngle(t);
  // pops: the last few pickups
  const recent = W.collect.filter((a) => t >= a && t < a + 0.45).slice(-6);
  W.plus.forEach((s, i) => { const a = recent[i]; if (a === undefined) { s.visible = false; return; } const u = (t - a) / 0.45; s.visible = true; s.position.set(px(a) + 0.9, 3.6 + 1.6 * u, pz(a) - 0.4 - V * (t - a) * 0.95); s.material.opacity = 1 - u * u; });
  // splash drops from each pickup, in its own colour
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
  for (const it of W.items) { if (it.tc === null || t < it.tc || t > it.tc + 0.4) continue; const u = (t - it.tc) / 0.4, c0 = it.m.children[0]?.material?.color || col.set('#fff');
    for (let j = 0; j < 8 && n < 160; j++, n++) { const a = R(it.tc * 31 + j) * PI * 2, sp = 2 + 3 * R(j + it.tc), y = 1.2 + 6 * u - 14 * u * u * 0.4; m4.makeScale(1 - u, 1 - u, 1 - u); m4.setPosition(it.m.position.x + Math.cos(a) * sp * u, y, it.m.position.z + Math.sin(a) * sp * u - V * (t - it.tc) * 0.6); W.drops.setMatrixAt(n, m4); W.drops.setColorAt(n, col.copy(c0)); } }
  for (; n < 160; n++) { m4.makeScale(0, 0, 0); W.drops.setMatrixAt(n, m4); }
  W.drops.instanceMatrix.needsUpdate = true; if (W.drops.instanceColor) W.drops.instanceColor.needsUpdate = true;
}
function gameCam(t) {
  const x = px(t), z = pz(t);
  const q = Q.get('gcam'); if (q) { const o = q.split(',').map(Number); return { name: 'game', pos: v3(o[0], o[1], o[2] + z), look: v3(o[3], o[4], o[5] + z), fov: o[6] || 58 }; }
  return { name: 'game', pos: v3(x * 0.5, qn('gy', 10), z + qn('gz', 16)), look: v3(x * 0.4, qn('gly', 3.2), z - qn('gl', 40)), fov: qn('gf', 50) };
}

// =================================================================== the story stage (top)
function buildStage(scene) {
  const g = new THREE.Group(); g.position.set(SX, 0, 0); scene.add(g); W.stage = g;
  const sandT = E.canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#ffe7b0'; x.fillRect(0, 0, w, h); for (let k = 0; k < 5000; k++) { x.fillStyle = `rgba(${R(k) > 0.5 ? '255,244,210' : '205,165,95'},${0.08 + 0.12 * R(k + 5)})`; x.fillRect(R(k + 1) * w, R(k + 2) * h, 2 + 3 * R(k + 3), 2); } });
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(8, 8);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-PI / 2), E.std('#ffffff', { map: sandT, roughness: 0.92 })); sand.receiveShadow = true; g.add(sand);
  // the shoreline and the sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2000).rotateX(-PI / 2), E.std('#14b2e2', { roughness: 0.15, metalness: 0.1, emissive: '#0a72a0', emissiveIntensity: 0.3 })); sea.position.set(0, 0.02, -1060); g.add(sea);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(400, 3).rotateX(-PI / 2), E.std('#ffffff', { roughness: 0.6, transparent: true, opacity: 0.8 })); foam.position.set(0, 0.04, -60.5); g.add(foam);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(400, 10).rotateX(-PI / 2), E.std('#d9b874', { roughness: 0.3 })); wet.position.set(0, 0.01, -56); g.add(wet);
  // the game's track runs off into the distance behind them (the Short's look), with a few drinks on it
  const tr = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 50), E.std('#f2f2f8', { roughness: 0.45 })); tr.position.set(-6, 0.0, -32); tr.receiveShadow = true; g.add(tr);
  for (let i = 0; i < 12; i++) { const d = E.drink(['red', 'green', 'yellow'][i % 3], 0.42); d.position.set(-9 + R(i) * 6, 0.3, -12 - i * 3.2); g.add(d); }
  // palms, parasols, a lounger, a ball and a bucket: a dressed beach
  const P0 = [[-16, -26, 0.8], [14, -30, 0.85], [-26, -36, 0.8], [26, -40, 0.85], [6, -46, 0.75], [-7, -52, 0.8], [34, -48, 0.9], [-36, -44, 0.85], [18, -54, 0.75], [-20, -56, 0.8], [10, -38, 0.7], [-11, -40, 0.7], [-30, -22, 0.75], [30, -24, 0.8]];
  const ids = ['palm-tree-a307da', 'date-palm-657fdb', 'chilean-palm-45fef5'];
  P0.forEach(([x, z, s], i) => pf(ids[i % 3], { x, z, ry: R(i) * 6, s }, g));
  pf('beach-parasol-fd4530', { x: 8.5, z: -4.5, ry: 0.4, s: 1.4 }, g);
  pf('striped-deck-chair-70b506', { x: 10.5, z: -3.5, ry: -0.6, s: 1.3 }, g);
  pf('pool-lounger-9c6e46', { x: -9, z: -12, ry: 0.5, s: 1.3 }, g);
  pf('beach-ball-4b2a9b', { x: -6.5, z: -3.5, s: 1.4 }, g);
  pf('beach-bucket-dc52dd', { x: 8.6, z: -2.2, s: 1.2 }, g);
  pf('beach-flag-pole-2bf334', { x: 18, z: -16, s: 1.4 }, g);
  // the easter eggs: a TOY FAN TV sign stuck in the sand, the two song covers on a beach hut board
  const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; res(x); }, undefined, () => res(null)));
  return Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]).then(([ll, so]) => {
    const card = E.canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 150); x.font = '700 34px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 210); });
    const board = (tex, x, z, ry, w, h, y = 2.4) => { if (!tex) return; const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.15), E.std('#8a5a32', { roughness: 0.8 })); fr.position.y = y; fr.castShadow = true; b.add(fr);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), E.std('#ffffff', { map: tex, roughness: 0.6 })); m.position.set(0, y, 0.08); b.add(m);
      for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, y, 0.16), E.std('#7a4c2a')); l.position.set(s * w * 0.4, y / 2 - h / 2, -0.05); l.castShadow = true; b.add(l); } };
    board(card, -13.5, -8, 0.35, 4.2, 2.1, 2.6); board(ll, 14.5, -12, -0.4, 2.4, 2.4, 3.0); board(so, 17.4, -13.2, -0.5, 2.4, 2.4, 3.0);
  });
}

// ---- the cast ----
function castFace(c, skin, alti, who) {
  c.who = who; attachAlti(c, c.faceProxy, { skin, alti }, {});
  c.faceProxy.forEach((m) => { m.visible = false; });
  c.faceSheet.layers.set(1);
}
const at = (x, y, z) => v3(SX + x, y, z);
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; c.root.position.y -= c.soleY * c.root.scale.y; }
// the speedster (HS): his right hand (arms[0]) holds the baby from 4.4 to 17
function poseHS(t) {
  const c = W.hs; c.reset();
  if (t < B.hold) {
    if (t < B.startle) {   // bent over the box, one hand pulling a flap back, peering in
      place(c, at(-1.6, 0, 0.3), 1.05);
      const bend = ease(0.0, 0.5, t); c.hips.rotation.x = 0.0; c.torso.rotation.x = 0.42 * bend; c.neck.rotation.x = 0.15 * bend;
      c.arms[1].rotation.set(-1.35, 0, 0.25); c.elbow[1].rotation.x = -0.35; c.arms[0].rotation.set(-0.5, 0, -0.25); c.elbow[0].rotation.x = -0.6;
      c.legs[0].rotation.x = -0.15; c.legs[1].rotation.x = 0.15; c.knee[0].rotation.x = 0.2;
      face(c, t < 0.8 ? 'focused' : 'surprised', t, 0.2);
    } else {   // the jump back: arms flung out, mouth open
      const k = ease(B.startle, B.startle + 0.35, t), hop = Math.sin(clamp((t - B.startle) / 0.42) * PI) * 0.9;
      place(c, at(lerp(-1.6, -2.4, k), hop, lerp(0.3, 0.9, k)), lerp(1.05, 0.55, k));
      c.root.position.y = c.root.position.y + hop;
      const tr = Math.sin(t * 40) * 0.03 * (t > B.startle + 0.4 ? 1 : 0);
      c.torso.rotation.x = -0.18 * k; c.arms[0].rotation.set(-0.3, 0, -1.25 + tr); c.arms[1].rotation.set(-0.3, 0, 1.25 - tr); c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.35;
      c.legs[0].rotation.set(-0.3 * k, 0, -0.18 * k); c.legs[1].rotation.set(0.25 * k, 0, 0.18 * k); c.knee[0].rotation.x = 0.3 * k; c.knee[1].rotation.x = 0.15 * k;
      face(c, 'shocked', t, 0.2, { noBlink: true });
    }
    return;
  }
  // holding the baby on his right palm, at chest height
  place(c, at(-2.2, 0, 1.6), 0.28);
  const hold = () => { c.arms[0].rotation.set(-0.25, 0, -1.15); c.elbow[0].rotation.set(-1.0, 0, 0); c.hands[0].rotation.set(0.3, 0, 1.0); };
  if (t < B.after) {
    hold(); c.arms[1].rotation.set(0.05, 0, 0.18); c.elbow[1].rotation.x = -0.25;
    c.torso.rotation.z = Math.sin(t * 1.7) * 0.02;
    if (t > B.arrive && t < B.after) { c.neck.rotation.y = -0.45 * ease(B.arrive, B.arrive + 0.25, t); c.torso.rotation.y = -0.12 * ease(B.arrive, B.arrive + 0.3, t); }
    if (t > B.reach && t < B.stand) { const k = ease(B.reach, B.reach + 0.3, t) * (1 - ease(B.stand - 0.2, B.stand, t)); c.torso.rotation.y += 0.25 * k; c.root.position.x -= 0.3 * k; }
    let fc = 'smug';
    if (t >= B.wink && t < B.arrive) fc = 'cute';
    else if (t >= B.arrive && t < B.talk) fc = 'surprised'; else if (t >= B.talk && t < B.reach) fc = 'nervous'; else if (t >= B.reach && t < B.stand) fc = 'scared'; else if (t >= B.stand && t < B.son) fc = 'nervous'; else if (t >= B.son) fc = 'surprised';
    if (t >= B.son) { c.neck.rotation.y = -0.6; c.arms[1].rotation.set(-0.9, 0, 0.5); c.elbow[1].rotation.x = -0.9; c.hands[1].rotation.z = 0.5; }
    face(c, fc, t, 0.2);
  } else {   // laughing at the doctor, hands at his belly
    const ph = Math.sin(t * 14) * 0.06;
    c.arms[0].rotation.set(-0.55, 0, -0.35); c.elbow[0].rotation.x = -1.4; c.arms[1].rotation.set(-0.55, 0, 0.35); c.elbow[1].rotation.x = -1.4;
    c.torso.rotation.x = 0.12 + ph; c.neck.rotation.x = -0.1 - ph; c.neck.rotation.y = -0.3;
    face(c, t > B.scream ? 'hysterical' : 'laugh', t, 0.2, { noBlink: true });
  }
}
// the doctor (DR)
function poseDR(t) {
  const c = W.dr; c.reset(); c.root.visible = t >= B.arrive;
  if (!c.root.visible) return;
  const X0 = 2.2, home = at(X0, 0, 1.4);
  if (t < B.talk) {   // the leap in from the right, the landing, a stamp
    const k = ease(B.arrive, B.land, t), air = Math.sin(clamp((t - B.arrive + 0.15) / (B.land - B.arrive + 0.15)) * PI) * 1.1 * (1 - k * 0.2);
    place(c, at(lerp(7.5, X0, k), 0, lerp(0.6, 1.4, k)), lerp(-1.2, -0.25, k)); c.root.position.y += t < B.land ? air : 0;
    if (t < B.land) { c.arms[0].rotation.set(-0.6, 0, -1.4); c.arms[1].rotation.set(-0.6, 0, 1.4); c.legs[0].rotation.x = -0.9; c.legs[1].rotation.x = 0.6; c.knee[1].rotation.x = 0.9; c.torso.rotation.x = 0.1; }
    else { const st = Math.sin(clamp((t - B.land) / 0.6) * PI); c.legs[1].rotation.x = -1.0 * st; c.knee[1].rotation.x = 0.8 * st; c.hips.position.y -= 0.25 * (1 - ease(B.land, B.land + 0.25, t)); c.knee[0].rotation.x = 0.4 * (1 - ease(B.land, B.land + 0.25, t)); c.legs[0].rotation.x = -0.2 * (1 - ease(B.land, B.land + 0.25, t));
      c.arms[0].rotation.set(-0.4, 0, -0.9); c.arms[1].rotation.set(-0.4, 0, 0.9); c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.6; }
    face(c, 'angry', t, 0.5, { noBlink: true });
    return;
  }
  place(c, home, -0.35);
  if (t < B.after) {   // bent toward the baby, talking; then both hands out for him
    const lean = t < B.stand ? ease(B.talk, B.talk + 0.4, t) : 1 - ease(B.stand, B.stand + 0.4, t);
    c.torso.rotation.x = 0.32 * lean; c.neck.rotation.x = -0.15 * lean; c.neck.rotation.y = -0.25;
    const g = Math.sin(t * 5) * 0.15;
    if (t > B.reach && t < B.stand) { const r = ease(B.reach, B.reach + 0.35, t); c.arms[0].rotation.set(-1.2 * r, 0, -0.35); c.arms[1].rotation.set(-1.25 * r, 0, 0.35); c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.3; }
    else { c.arms[0].rotation.set(-0.5 + g, 0, -0.55); c.elbow[0].rotation.x = -0.9; c.arms[1].rotation.set(-0.2, 0, 0.45); c.elbow[1].rotation.x = -0.5; }
    face(c, t < B.reach ? 'angry' : t < B.stand ? 'smirk' : 'suspicious', t, 0.5);
    return;
  }
  if (t < B.yank) {   // bald: staring at the little moustache in his hands
    c.arms[0].rotation.set(-1.0, 0, -0.25); c.elbow[0].rotation.x = -0.7; c.arms[1].rotation.set(-1.0, 0, 0.25); c.elbow[1].rotation.x = -0.7;
    c.neck.rotation.x = 0.35; c.torso.rotation.x = 0.08;
    face(c, t < 19.5 ? 'shocked' : 'cry', t, 0.5, { noBlink: true }); return;
  }
  if (t < B.off) {   // the yank: pulled over toward the baby by his moustache, arms flailing
    const k = ease(B.yank, B.yank + 0.5, t), wob = Math.sin(t * 18) * 0.12;
    c.root.rotation.y = -0.35 - 0.5 * k; c.torso.rotation.z = -0.32 * k; c.torso.rotation.x = 0.18 * k; c.neck.rotation.z = -0.2 * k;
    c.arms[0].rotation.set(-1.0 + wob, 0, -1.1); c.arms[1].rotation.set(-1.6 - wob, 0, 0.9); c.elbow[0].rotation.x = -0.6; c.elbow[1].rotation.x = -0.4;
    face(c, 'pain', t, 0.5, { noBlink: true }); return;
  }
  // it comes off: shocked, then the scream with fists up, then hands on his cheeks
  if (t < B.scream) { const sp = 1 - ease(B.off, B.off + 0.3, t); c.torso.rotation.x = -0.2 * sp; c.arms[0].rotation.set(-0.3, 0, -0.5); c.arms[1].rotation.set(-0.3, 0, 0.5); face(c, 'shocked', t, 0.5, { noBlink: true }); return; }
  if (t < B.face) { const sh = Math.sin(t * 30) * 0.05; c.arms[0].rotation.set(0, 0, -2.5 + sh); c.arms[1].rotation.set(0, 0, 2.5 - sh); c.elbow[0].rotation.set(-1.6, 0, 0); c.elbow[1].rotation.set(-1.6, 0, 0); c.neck.rotation.x = -0.25; c.torso.rotation.x = -0.1; face(c, 'scream', t, 0.5, { noBlink: true }); return; }
  c.arms[0].rotation.set(-2.3, 0, -0.3); c.arms[1].rotation.set(-2.3, 0, 0.3); c.elbow[0].rotation.set(-1.9, 0, 0); c.elbow[1].rotation.set(-1.9, 0, 0); c.neck.rotation.x = 0.05;
  c.torso.rotation.z = Math.sin(t * 6) * 0.06;
  face(c, 'terrified', t, 0.5, { noBlink: true });
}
// the baby (BB)
function sitPose(c) { c.legs[0].rotation.set(-1.45, 0, -0.15); c.legs[1].rotation.set(-1.45, 0, 0.15); c.knee[0].rotation.x = 0.25; c.knee[1].rotation.x = 0.25; }
function poseBB(t) {
  const c = W.bb; c.reset(); c.root.scale.setScalar(0.82);
  if (t < B.hold) {   // sitting in the box on the blanket
    sitPose(c); c.root.position.copy(W.box.position).add(v3(0, 0.12 - (c.o.hipY - 0.1) + 0.2, 0)); c.root.rotation.y = -0.5; c.root.position.y = 0.12 + 0.11 - (c.o.hipY - c.o.hipY);
    c.root.position.y = 0.16 - (c.o.hipY - 0.62) ; c.hips.position.y = 0.2;
    c.arms[0].rotation.set(-0.4, 0, -0.3); c.arms[1].rotation.set(-0.4, 0, 0.3);
    if (t > 4.0) { const sh = Math.sin(t * 22) * 0.15; c.arms[0].rotation.set(-1.3 + sh, 0, -0.4); c.arms[1].rotation.set(-1.3 - sh, 0, 0.4); c.elbow[0].rotation.x = c.elbow[1].rotation.x = -1.2; }
    face(c, t < B.startle ? 'neutral' : t < 4.0 ? 'smug' : 'fury', t, 0.8, { noBlink: t > 4.0 }); return;
  }
  if (t < B.after) {   // on the speedster's palm
    sitPose(c); W.hs.root.updateMatrixWorld(true);
    const h = wp(W.hs.hands[0], v3(0, 0.25, 0.05));
    c.root.position.copy(h); c.hips.position.y = 0.12; c.root.rotation.y = 0.55;
    const mad = t < 7.7, sh = Math.sin(t * 22) * 0.15 * (mad ? 1 : 0);
    if (mad) { c.arms[0].rotation.set(-1.3 + sh, 0, -0.4); c.arms[1].rotation.set(-1.3 - sh, 0, 0.4); c.elbow[0].rotation.x = c.elbow[1].rotation.x = -1.2; }
    else { c.arms[0].rotation.set(-0.4, 0, -0.35); c.arms[1].rotation.set(-0.4, 0, 0.35); }
    c.neck.rotation.y = t > B.arrive ? 0.5 : -0.4; c.neck.rotation.x = mad ? -0.15 : 0;
    face(c, mad ? 'fury' : t < B.arrive ? 'cute' : t < B.reach ? 'happy' : 'grin', t, 0.8, { noBlink: mad }); return;
  }
  const X = 4.6;
  if (t < B.yank) {   // on the sand, the doctor's big moustache on his face, howling at the loss of his own
    sitPose(c); place(c, at(X, 0, 2.0), -0.6); c.hips.position.y = 0.2; c.root.position.y = 0;
    c.arms[0].rotation.set(-0.3, 0, -1.0); c.arms[1].rotation.set(-0.3, 0, 1.0);
    face(c, 'trolle', t, 0.8); return;
  }
  if (t < B.off) {   // standing, leaning back, both hands on the moustache, pulling
    place(c, at(X + 0.3, 0, 1.8), -1.5); const tug = Math.sin(t * 14) * 0.06;
    c.torso.rotation.x = -0.45 + tug; c.legs[0].rotation.x = -0.5; c.legs[1].rotation.x = 0.3; c.knee[0].rotation.x = 0.3;
    c.arms[0].rotation.set(-1.5, 0, 0.2); c.arms[1].rotation.set(-1.5, 0, -0.2);
    face(c, 'fury', t, 0.8, { noBlink: true }); return;
  }
  // the winner: standing proud in the huge moustache
  place(c, at(X, 0, 2.0), -0.55);
  c.arms[0].rotation.set(0.2, 0, -0.5); c.elbow[0].rotation.x = -1.6; c.arms[1].rotation.set(0.2, 0, 0.5); c.elbow[1].rotation.x = -1.6;
  c.torso.rotation.x = -0.08 + Math.sin(t * 3) * 0.02;
  face(c, 'trolle', t, 0.8);
}
// the moustaches: the doctor's (big) and the baby's (little) move between faces
function poseStaches(t) {
  const D = W.dr, Bb = W.bb, big = D.stache, little = Bb.stache;
  const onFace = (st, c, p, s) => { if (st.parent !== c.head) c.head.add(st); st.position.copy(p); st.rotation.set(0, 0, 0); st.scale.set(s, s, s); st.visible = true; };
  if (t < B.after) { onFace(big, D, D.stacheHome.p, 1); onFace(little, Bb, v3(0, 0.32, 0.6), 1); return; }
  if (t < B.yank) {   // swapped: the big one on the baby, the little one in the doctor's hands
    onFace(big, Bb, v3(0, 0.4, 0.6), 0.5);
    W.scene.add(little); D.root.updateMatrixWorld(true);
    const a = wp(D.hands[0]), b = wp(D.hands[1]); little.position.copy(a.lerp(b, 0.5)).add(v3(0, 0.25, 0)); little.rotation.set(0, D.root.rotation.y, 0); little.scale.setScalar(1.5); little.visible = true;
    return;
  }
  little.visible = false;
  if (t < B.off) {   // stretched between his face and the baby's fists
    D.root.updateMatrixWorld(true); Bb.root.updateMatrixWorld(true);
    const f = wp(D.head, D.stacheHome.p), h = wp(Bb.hands[0]).lerp(wp(Bb.hands[1]), 0.5), d = h.clone().sub(f), L = d.length();
    W.scene.add(big); big.position.copy(f.clone().lerp(h, 0.5)); big.rotation.set(0, 0, 0); big.rotation.y = Math.atan2(-d.z, d.x); big.rotation.z = Math.atan2(d.y, Math.hypot(d.x, d.z));
    big.scale.set(Math.max(1, L / 3.0) * (1 + 0.04 * Math.sin(t * 30)), 1, 1); big.visible = true;
    return;
  }
  onFace(big, Bb, v3(0, 0.4, 0.6), 0.5);
}

// ---- the story camera's shots (panel aspect 1080 x 883) ----
function storyShot(t) {
  const q = Q.get('dbgcam'); if (q) { const o = q.split(',').map(Number); return { name: 'dbg', pos: v3(o[0] + SX, o[1], o[2]), look: v3(o[3] + SX, o[4], o[5]), fov: o[6] || 40 }; }
  const s = (name, a, b, p0, p1, l0, l1, f0, f1 = f0) => { const u = clamp((t - a) / (b - a)); return { name, pos: at(...p0).lerp(at(...p1), u), look: at(...l0).lerp(at(...l1), u), fov: lerp(f0, f1, u) }; };
  if (t < B.hold) return s('box', 0, B.hold, [-0.8, 3.6, 11.8], [-1.2, 3.4, 11.0], [-0.3, 2.1, 0], [-0.7, 2.1, 0], 44);
  if (t < B.arrive) return s('hold', B.hold, B.arrive, [-1.2, 3.7, 9.6], [-1.4, 3.6, 8.6], [-3.0, 3.0, 1.6], [-3.0, 3.0, 1.6], 42, 40);
  if (t < B.flash) return s('arrive', B.arrive, B.flash, [0.4, 4.0, 13.2], [0.2, 3.8, 12.4], [0.4, 2.9, 0], [0.2, 2.9, 0], 44, 42);
  if (t < B.yank) return s('after', B.after, B.yank, [0.8, 3.8, 12.8], [0.9, 3.7, 12.2], [1.0, 2.6, 0.3], [1.0, 2.6, 0.3], 44, 43);
  if (t < B.close) return s('yank', B.yank, B.close, [1.0, 3.9, 13.6], [1.1, 3.7, 12.6], [1.3, 2.6, 0.3], [1.2, 2.7, 0.3], 44, 42);
  const h = wp(W.bb.head, v3(0, 0.45, 0));
  return { name: 'close', pos: h.clone().add(v3(-0.9 + 0.3 * smooth(B.close, B.end, t), 0.35, 3.9 - 0.5 * smooth(B.close, B.end, t))), look: h.clone().add(v3(0, -0.15, 0)), fov: 34 };
}

// =================================================================== the frame
function hud(t, sh) {
  const g = W.hudG, n = W.collect.filter((a) => a <= t).length, gm = W.gemT.filter((a) => a <= t).length;
  g.clearRect(0, 0, 1080, 1920);
  // focus lines on the panel for the doctor's entrance and the yank
  const f = (a, d) => (t > a && t < a + d ? 1 - (t - a) / d : 0);
  const k = Math.max(f(B.arrive, 0.5), f(B.off, 0.45), f(B.scream, 0.4) * 0.7);
  if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, 1080, SPLIT * 1920); g.clip(); const X = 540, Y = SPLIT * 1920 * 0.48; g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) { if (R(i * 3.1 + Math.floor(t * 30)) > 0.35 + 0.6 * k) continue; const a = (i + R(i)) / 90 * PI * 2, w = 0.004 + 0.01 * R(i * 7.7), r0 = 330 + 140 * R(i * 1.3 + Math.floor(t * 30));
      g.beginPath(); g.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0 * 0.8); g.lineTo(X + Math.cos(a - w) * 1500, Y + Math.sin(a - w) * 1500); g.lineTo(X + Math.cos(a + w) * 1500, Y + Math.sin(a + w) * 1500); g.closePath(); g.fill(); }
    g.restore(); }
  // the counters (top left, as in the Short): a green cup and a pink gem
  g.save(); g.translate(26, 26);
  g.fillStyle = '#2ee04a'; g.strokeStyle = '#0b5a18'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(8, 10); g.lineTo(62, 10); g.lineTo(54, 84); g.lineTo(16, 84); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#2ee04a'; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 12); g.lineTo(52, -12); g.lineTo(68, -14); g.stroke();
  g.font = '900 64px ITTInter, Arial'; g.lineWidth = 12; g.strokeStyle = '#0d2a4a'; g.fillStyle = '#fff'; g.strokeText(String(n), 84, 72); g.fillText(String(n), 84, 72);
  g.translate(0, 104); g.fillStyle = '#ff3cd2'; g.strokeStyle = '#7a0a5e'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(36, 54); g.lineTo(4, 18); g.lineTo(16, 4); g.lineTo(56, 4); g.lineTo(68, 18); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 12; g.strokeStyle = '#0d2a4a'; g.fillStyle = '#fff'; g.font = '900 56px ITTInter, Arial'; g.strokeText(String(gm), 84, 50); g.fillText(String(gm), 84, 50);
  g.restore();
  void sh;
}
const COMP = {
  uniforms: { tDiffuse: { value: null }, tStory: { value: null }, split: { value: 1 - SPLIT }, mono: { value: 0 }, impact: { value: 0 }, tint: { value: new THREE.Color('#9dffb0') }, tintK: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tStory; uniform float split, mono, impact, tintK; uniform vec3 tint; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      if (vUv.y > split) {
        vec2 su = vec2(vUv.x, (vUv.y - split) / (1.0 - split));
        vec3 s = texture2D(tStory, su).rgb;
        float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
        s = mix(s, vec3(l), mono);
        s = mix(s, s * tint * 1.25, tintK);
        if (impact > 0.5) { float v = smoothstep(0.16, 0.24, l); s = vec3(v) * 1.6; }
        c.rgb = s;
      }
      gl_FragColor = c;
    }`,
};
function renderAt(t) {
  poseRunner(t);
  poseHS(t); poseBB(t); poseDR(t); poseStaches(t);
  [W.hs, W.bb, W.dr].forEach((c) => c.root.updateMatrixWorld(true));
  // the story panel first: its own camera into the render target, the sun moved onto the stage for its shadows
  const ss = storyShot(t), sc = W.scam; sc.position.copy(ss.pos); sc.fov = ss.fov; sc.updateProjectionMatrix(); sc.lookAt(ss.look);
  const sun = ctx.sun, sd = ctx.env.sunDir.clone().normalize(), foc = at(0.5, 1, 0);
  sun.target.position.copy(foc); sun.position.copy(foc).addScaledVector(sd, 120); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  W.rims.forEach((l, i) => { l.visible = true; const f = ss.look.clone().sub(ss.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x); l.position.copy(ss.look).addScaledVector(f, 20).addScaledVector(r, i ? 14 : -14).add(v3(0, 9, 0)); l.target.position.copy(ss.look); l.target.updateMatrixWorld(); });
  W.keyS.visible = true; sun.castShadow = false; const si = sun.intensity; sun.intensity = si * qn('ssun', 0.45);
  const r = ctx.renderer, ac = r.autoClear; r.setRenderTarget(W.srt); r.autoClear = true; r.clear(); r.render(W.scene, sc); r.setRenderTarget(null); r.autoClear = ac;
  W.rims.forEach((l) => { l.visible = false; }); W.keyS.visible = false; sun.intensity = si; sun.castShadow = true;
  // the composite's beats: a green flash into the swap, the impact frame and a mono beat on the yank
  const u = W.comp.uniforms;
  u.tintK.value = t > B.flash - 0.12 && t < B.after + 0.05 ? 1 - Math.abs(t - (B.flash + 0.02)) / 0.14 : 0;
  u.impact.value = Math.round(t * 60) === Math.round(B.off * 60) ? 1 : 0;
  const m = t - B.off - 1 / 60; u.mono.value = m >= 0 && m < 0.22 ? 1 - smooth(0.16, 0.22, m) : 0;
  // the game: the main camera
  const sh = gameCam(t);
  hud(t, ss);
  const shake = Math.max(t > B.land && t < B.land + 0.3 ? 0.6 * (1 - (t - B.land) / 0.3) : 0, t > B.off && t < B.off + 0.3 ? 0.4 : 0);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: 45 });
  void shake;
  return ss.name;
}

export async function setup() {
  ctx = await initStage('ep1001', { look: 'pro' });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.updateProjectionMatrix();
  // the lines: speaker, text, start, end (mktl.py writes them from the original's audio)
  for (const l of ctx.TL.lines) LINES.push([l.role, l.text, l.start, l.end]);
  await Promise.all([loadAlti(['neutral', 'happy', 'smug', 'grin', 'surprised', 'nervous', 'scared', 'laugh', 'hysterical', 'shocked', 'focused', 'angry', 'smirk', 'suspicious', 'skeptic', 'pain', 'scream', 'terrified', 'cute', 'fury', 'cry', 'trolle']), loadPF()]);
  // ---- light: the warm recipe (amber key, warm bounce, cool dim fill), vivid and clear (no haze, no bloom) ----
  W.ENV = { ...DAY, ...P({ top: '#1f86ee', horizon: '#bfe6ff', haze: '#cfeaff', sunColor: '#ffd49c', hemiSky: '#c8dcf4', hemiGround: '#b08a56' }),
    sunDir: v3(qn('sx', 0.55), 0.62, qn('sz', 0.6)), sunI: qn('sun', 2.2), sunDisc: 0, hemiI: qn('hem', 0.6), amb: 0.06, envI: 0.4, bounce: 0.32, exposure: qn('ex', 1.15),
    bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
  applyEnv(ctx, W.ENV);
  U.skinGlow = 0.12;
  // ---- the runner ----
  buildRunner(scene);
  // ---- the story stage (layer 1) ----
  const stageDone = buildStage(scene);
  W.hs = E.speedster(); W.dr = E.doctor(); W.bb = E.baby(); W.box = E.cardboardBox();
  for (const c of [W.hs, W.dr, W.bb]) scene.add(c.root);
  W.box.position.copy(at(0.2, 0, -0.2)); W.box.rotation.y = -0.35; scene.add(W.box);
  castFace(W.hs, '#f2c08e', { y: -0.05, size: 0.95 }, 'hs');
  castFace(W.dr, '#f3c3a0', { y: -0.02, size: 0.9 }, 'dr');
  castFace(W.bb, '#f6cbab', { y: -0.05, size: 0.95 }, 'bb');
  await stageDone;
  // a warm key spot over the stage (shadows) and two rims; only the story render turns them on
  W.keyS = new THREE.SpotLight('#ffc07e', qn('key', 900), 90, 0.55, 0.5, 1.2); W.keyS.position.copy(at(-22, 22, 16)); W.keyS.castShadow = true; W.keyS.shadow.mapSize.set(2048, 2048); W.keyS.shadow.bias = -0.0003; W.keyS.shadow.normalBias = 0.02; W.keyS.shadow.radius = 3; W.keyS.target.position.copy(at(0.5, 2, 0)); scene.add(W.keyS); scene.add(W.keyS.target); W.keyS.visible = false;
  W.rims = [new THREE.DirectionalLight('#ff9a66', qn('rim', 0.8)), new THREE.DirectionalLight('#8fc0ff', qn('rim2', 0.55))]; W.rims.forEach((l) => { scene.add(l); scene.add(l.target); l.visible = false; });
  // layers: the stage, the cast and the box on layer 1; the sky on both
  const stageObjs = [W.stage, W.hs.root, W.dr.root, W.bb.root, W.box, W.dr.stache, W.bb.stache];
  stageObjs.forEach((o) => onLayer(o, 1));
  ctx.sky.mesh ? ctx.sky.mesh.layers.enable(1) : scene.traverse((o) => { if (o.material && o.material.uniforms && o.material.uniforms.uTop) o.layers.enable(1); });
  W.scam = new THREE.PerspectiveCamera(42, 1080 / (1920 * SPLIT), 0.1, 4000); W.scam.layers.set(1);
  const pr = window.devicePixelRatio;
  W.srt = new THREE.WebGLRenderTarget(1080 * pr, Math.round(1920 * SPLIT * pr), { type: THREE.HalfFloatType, samples: 4 });
  W.comp = new ShaderPass(COMP); W.comp.uniforms.tStory.value = W.srt.texture; ctx.composer.insertPass(W.comp, 2);
  // the HUD and panel effects: a 2D canvas over the frame
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' });
  document.getElementById('stage').insertBefore(cv, document.getElementById('flash')); W.hudG = cv.getContext('2d');
  renderer.compile(scene, camera);
  window.__ep1001 = { W, THREE, ctx, B };
  return expose(ctx, (t) => renderAt(t), 24.8, {});
}
