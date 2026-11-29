// ISLE-001 "Today Is My First Day on This Island" (The Island That Keeps Me, episode 1; the Flicky style), ~61 s, 9:16, 60 fps.
// He wakes face-down on a golden beach; a cat villager holding a lei says [welcome back!], then corrects herself. His ticket says
// GETAWAY PACKAGE, the back SENTENCE. The mayor is a voice in the palm-tree PA. Everyone works, everyone owes. He swims home for
// hours and the island never gets smaller; a wave far too big throws him onto the rocks (the ink death burst is drawn in post by
// video-farm tools/edit/inkframes.py on this render's mask pass), he wakes in a tent in sepia to the same PA clip, a whispered
// warning, and at night on the forbidden hill: forty-one graves wearing his hat, 41 still wet, two round eyes in the trees, a
// leaf, and grave 42 already dug. The mayor is the raccoon (the user, 2026-11-28; model sp_rco, never named), only his eyes catch the lantern.
// three.js r187 (index.html loads node_modules/three187 for isle* episodes). Villagers are the local models (engine/acnh.js:
// never named on screen). Sets: engine/isle.js on engine/isles.js. Ponlai plates (seaSky) + heightFog + the ponlook finish;
// the vfxkit impact pass on the rock hit. The grade per beat (warm / sepia / night), halation, grain, the ink burst and the
// burn are post passes (video-farm tools/edit/flicky_grade.py + inkframes.py).
//   ?bake=1      staged here, rendered in Blender: window.__bake(fps) saves the scene + motion (engine/blendbake.js; node render.js bake isle01 30)
//   ?mask=1      the character-ID pass for inkframes: the lead white, everything else black, his joints logged (MASK ...)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { dust, shaft, sparkles } from '../engine/atmos.js';
import { palmTime } from '../engine/isles.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, talkEnvelope, blinkEyes, loadProp } from '../engine/acnh.js';
import { loadAlti } from '../engine/altiface.js';
import { bakeEpisode } from '../engine/blendbake.js';
import { buildIsland, loadFaces, makeLead, LEAD_AVATARS, strawHat, rest, walk, sitFloor, lei, ticket, paHorn, noticeboard, leaf, tent, cemetery, lantern, bridge, ushanka,
  palms, scatter, rockGeo, bushGeo, hash, tex } from '../engine/isle.js';

let ctx;
const W = {};
const Q = new URLSearchParams(location.search);
const MASK = Q.get('mask') === '1';
const BAKE = Q.get('bake') === '1';

// ---- palettes ----
const GOLD = { ...DAY, ...P({ top: '#5a86c8', horizon: '#ffd7a0', haze: '#f2cf9e', sunColor: '#ffc27a', hemiSky: '#ffe0b8', hemiGround: '#a07a48' }),
  sunDir: v3(0.8, 0.3, 0.35), sunI: 3.4, sunDisc: 0, hemiI: 0.75, amb: 0.1, envI: 0.4, exposure: 1.0, bloom: 0.12, vig: 0, saturation: 1.12, contrast: 1.06,
  clarity: 0.3, bounce: 0.45, fogNear: 260, fogFar: 1800, stars: 0, moon: 0, win: 0, lamp: 0 };
const DUSK = { ...GOLD, ...P({ top: '#3a4a8a', horizon: '#ff8a50', haze: '#e08a68', sunColor: '#ff8a4a', hemiSky: '#c89aa8', hemiGround: '#6a4a40' }), sunDir: v3(0.85, 0.12, 0.3), sunI: 2.6, hemiI: 0.6 };
const SEPIA = { ...GOLD, ...P({ top: '#a89c78', horizon: '#c8bc98', haze: '#b8ac88', sunColor: '#e8dcb8', hemiSky: '#e6dcbc', hemiGround: '#7a6e50' }),
  sunDir: v3(0.1, 1, 0.15), sunI: 0.5, hemiI: 1.15, amb: 0.25, envI: 0.35, bounce: 0.2, saturation: 0.75, contrast: 0.98, bloom: 0.08 };
const NIGHT = { ...GOLD, ...P({ top: '#040814', horizon: '#14203e', haze: '#0a1022', sunColor: '#8ea8ff', hemiSky: '#2a3a70', hemiGround: '#0c0c14' }),
  sunDir: v3(-0.5, 0.75, -0.3), sunI: 0.45, hemiI: 0.28, amb: 0.05, envI: 0.12, bounce: 0.08, saturation: 1.05, contrast: 1.08, bloom: 0.2, fogNear: 220, fogFar: 1400 };
const WHITE = { ...SEPIA, ...P({ haze: '#ffffff', horizon: '#ffffff', top: '#ffffff', hemiSky: '#ffffff', hemiGround: '#e8e8e8', sunColor: '#ffffff' }), sunDir: v3(0.2, 0.6, 1), sunI: 1.6, hemiI: 1.4, saturation: 1, bloom: 0 };
const ENVS = { gold: GOLD, dusk: DUSK, sepia: SEPIA, night: NIGHT, white: WHITE, black: NIGHT };
const HF = { gold: { colour: '#f2d8b0', density: 0.0022, top: 3, falloff: 0.05 }, dusk: { colour: '#e8a07a', density: 0.0026, top: 3, falloff: 0.05 },
  sepia: { colour: '#c8bc98', density: 0.004, top: 3, falloff: 0.08 }, night: { colour: '#0e1630', density: 0.006, top: 6, falloff: 0.05 } };
const PL = { gold: { key: 0.2, strength: 0.38, maxEV: 0.6 }, dusk: { key: 0.19, strength: 0.38, maxEV: 0.6 }, sepia: { key: 0.22, strength: 0.4, maxEV: 0.6 },
  night: { key: 0.12, strength: 0.35, maxEV: 0.6 }, white: { key: 0.5, strength: 0, maxEV: 0.1 }, black: { key: 0.12, strength: 0, maxEV: 0.1 } };

// ---- the timeline: line starts and word chunks from the narration ----
let T = {};
function capT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.toLowerCase().includes(word) && ++k === n) return c.start; throw new Error('no caption ' + word); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = { l: (i) => L(i).start, e: (i) => L(i).end };
  Object.assign(T, {
    s2: L(1).start - 0.12, back: L(1).start, mean: L(2).start, s3: L(3).start - 0.1, s4: L(4).start - 0.05, flip: capT('the back says'),
    s5: L(5).start, s6: L(6).start - 0.05, mayor: capT("that's the mayor") + 0.45, s7: L(7).start - 0.05, s7b: capT('everyone here owes'),
    s8: L(8).start - 0.05, s9: L(9).start - 0.05, s10: L(10).start - 0.05, s10b: capT('the island never'), l10e: L(10).end,
  });
  T.s11 = T.l10e + 0.08; T.lift = T.s11 + 0.35; T.hit = T.s11 + 1.02; T.ink = T.hit + 0.12; T.wake = L(11).start - 0.2;
  Object.assign(T, { s15: L(13).start - 0.1, s16: L(14).start - 0.1, s17: L(15).start - 0.1, s18: L(16).start - 0.1, s19: L(17).start - 0.1,
    s20: L(17).end + 0.35, s21: L(18).start - 0.3, end: ctx.dur });
}

// ---- rig helpers ----
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function headP(c) { c.root.updateMatrixWorld(true); return c.head.getWorldPosition(v3()); }
function vHead(v) { const h = v.model.getObjectByName('Head') || v.model; v.root.updateMatrixWorld(true); return h.getWorldPosition(v3()); }

// ---- the lead each frame ----
function poseLead(t, sh) {
  const c = W.lead; rest(c); c.root.visible = true; c.root.rotation.order = 'YXZ'; c.setFlicky('flat');
  W.lei.visible = false; W.ticket.visible = false; W.lant.visible = false; c.hat.visible = true;
  const B = W.beach;
  if (t < T.s9) {                                                               // on the beach: face down, then sitting up
    const up = smooth(T.mean - 0.2, T.mean + 0.55, t);
    if (up <= 0) { c.root.position.copy(B.lead).add(v3(0, 0.55, 0)); c.root.rotation.set(Math.PI / 2, B.yawLand, 0); c.neck.rotation.y = 0.5; c.arms.forEach((a, i) => a.rotation.set(-0.3, 0, (i ? -1 : 1) * 0.5)); }
    else {                                                                      // a push up onto his knees and round to sit facing her
      sitFloor(c); c.root.position.copy(B.leadSit); c.root.rotation.set(Math.PI / 2 * (1 - up), lerp(B.yawLand, B.yawSit, up), 0); c.root.position.y += 0.55 * (1 - up);
      c.torso.rotation.x = -0.12 * up; c.neck.rotation.x = -0.32 * up;   // looking up at her
      c.arms.forEach((a, i) => a.rotation.set(-0.25, 0, (i ? -1 : 1) * 0.12));
    }
    // the lei: in her hands, dropped over his head on [i mean...], then round his neck
    const drop = smooth(T.mean + 0.25, T.mean + 0.75, t);
    W.lei.visible = true;
    if (drop <= 0) { const w = W.dot.model.getObjectByName('Wrist_R'), w2 = W.dot.model.getObjectByName('Wrist_L'); W.dot.root.updateMatrixWorld(true);
      const p = w ? w.getWorldPosition(v3()).lerp(w2 ? w2.getWorldPosition(v3()) : w.getWorldPosition(v3()), 0.5) : vHead(W.dot);
      W.lei.position.copy(p).add(v3(0, -0.2, 0)).addScaledVector(B.toSea, 0.6); W.lei.rotation.set(Math.PI / 2 - 0.2, B.yawSit, 0); }
    else { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()).add(v3(0, -0.15, 0)); const s = W.lei.position.clone();
      W.lei.position.lerpVectors(s, n, drop); W.lei.rotation.set(lerp(Math.PI / 2 - 0.2, 0.18, drop), B.yawSit, 0); if (drop >= 1) W.lei.position.copy(n); }
    if (t >= T.s4 && t < T.s5) { W.lei.visible = false; }
  } else if (t < T.s10) {                                                       // walking into the surf
    const u = clamp((t - T.s9) / (T.s10 - T.s9));
    const p = B.leadSit.clone().lerp(B.surf, u); p.y = Math.max(W.ground(p.x, p.z), -4); c.root.position.copy(p); c.root.rotation.set(0, B.yawSea, 0); walk(c, (t - T.s9) * 7.5);
    c.root.updateMatrixWorld(true); W.lei.visible = true; W.lei.position.copy(c.neck.getWorldPosition(v3()).add(v3(0, -0.15, 0))); W.lei.rotation.set(0.18, B.yawSea, 0);
  } else if (t < T.s11) {                                                       // swimming: the same place both times
    c.root.position.copy(W.swimP).add(v3(0, -0.55, 0)); c.root.rotation.set(Math.PI / 2 - 0.12, B.yawSea, 0);
    const ph = (t - T.s10) * 5.2; c.arms[0].rotation.x = -Math.PI + Math.sin(ph) * 1.6 + 1.6; c.arms[1].rotation.x = -Math.PI + Math.sin(ph + Math.PI) * 1.6 + 1.6;
    c.legs[0].rotation.x = Math.sin(ph * 2.2) * 0.3; c.legs[1].rotation.x = -Math.sin(ph * 2.2) * 0.3; c.neck.rotation.x = -0.6;
    W.lei.visible = true; c.root.updateMatrixWorld(true); W.lei.position.copy(c.neck.getWorldPosition(v3())); W.lei.rotation.set(Math.PI / 2 - 0.12 + 0.18, B.yawSea, 0);
  } else if (t < T.wake) {                                                      // the wave: lifted, thrown, the rock
    const R = W.rock, k = smooth(T.lift, T.hit, t);
    const a = W.waveP.clone().add(v3(0, -0.4, 0)), b = R.top.clone(), mid = a.clone().lerp(b, 0.5).add(v3(0, 16, 0));
    const p = a.clone().multiplyScalar((1 - k) * (1 - k)).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(b, k * k);
    c.root.position.copy(p);
    if (t < T.hit) { c.root.rotation.set(Math.PI / 2 + k * 5.5, R.yaw, k * 1.4); c.arms.forEach((ar, i) => ar.rotation.set(-1.2 - k, 0, (i ? -1 : 1) * (0.6 + k))); c.legs.forEach((l, i) => l.rotation.set((i ? 1 : -1) * 0.5 * k, 0, (i ? -1 : 1) * 0.2)); }
    else { c.root.position.copy(R.top).add(v3(0, 0.5, 0)); c.root.rotation.set(Math.PI / 2, R.yaw + 0.4, 0.25); c.arms.forEach((ar, i) => ar.rotation.set(-0.4, 0, (i ? -1 : 1) * 1.3)); c.legs.forEach((l, i) => l.rotation.set(0, 0, (i ? -1 : 1) * 0.25)); c.neck.rotation.set(0, 0.9, 0); }
    c.hat.visible = t < T.lift + 0.15;   // the sea takes the hat
  } else if (t < T.s17) {                                                       // the tent: lying back on the cot, the jolt upright
    const tt = W.tentG, cot = tt.cot; c.root.position.copy(tt.localToWorld(v3(cot.x, cot.top, 0.2))); c.root.rotation.set(0, W.tentYaw, 0);
    sitFloor(c); c.hips.position.y = 0.5;
    const jolt = smooth(T.wake + 0.12, T.wake + 0.3, t);
    c.torso.rotation.x = lerp(-Math.PI / 2 + 0.05, 0, jolt); c.neck.rotation.x = lerp(-0.2, 0.08, jolt);
    c.arms.forEach((a, i) => a.rotation.set(-0.35 * jolt, 0, (i ? -1 : 1) * (0.12 + 0.25 * (1 - jolt))));
    if (t >= T.s15 && t < T.s16) c.setFlicky('emoji');
    if (t >= T.s16) { c.neck.rotation.y = 0.35; }
  } else {                                                                      // the night: up the hill, then at the graves
    const H = W.hill;
    if (t < T.s18) { const u = clamp((t - T.s17) / (T.s18 - T.s17)); const p = H.pathA.clone().lerp(H.pathB, u); p.y = W.groundM(p.x, p.z); c.root.position.copy(p); c.root.rotation.set(0, yawTo(H.pathA, H.pathB), 0); walk(c, (t - T.s17) * 5.5, 0.45); }
    else { const u = t < T.s19 ? smooth(T.s18, T.s18 + 2.6, t) : 1; const p = H.stand0.clone().lerp(H.stand1, u); p.y = W.ground(p.x, p.z); c.root.position.copy(p); c.root.rotation.set(0, H.yawGraves, 0); if (u > 0 && u < 1) walk(c, (t - T.s18) * 5, 0.35 * Math.sin(u * Math.PI));
      if (t > T.s20) { c.neck.rotation.x = -0.35; c.neck.rotation.y = 0.15; }
      if (t > T.s21) { c.neck.rotation.x = 0.35; c.neck.rotation.y = -0.4; } }
    // the lantern in his right hand
    W.lant.visible = true; c.arms[1].rotation.set(-0.55, 0, -0.15); c.root.updateMatrixWorld(true);
    const hand = c.arms[1].localToWorld(v3(0, -1.75, 0.2)); W.lant.position.copy(hand).add(v3(0, -1.25, 0));
  }
  // the ticket in both hands (an insert)
  if (t >= T.s4 && t < T.s5) W.ticket.visible = true;
  W.ticket.rotation.y = Math.PI * easeInOut(smooth(T.flip + 0.25, T.flip + 0.6, t)); W.ticket.position.z = 0.6 * Math.sin(Math.PI * smooth(T.flip + 0.25, T.flip + 0.6, t));
  W.ticketHands.forEach((h) => { h.visible = t >= T.s4 && t < T.s5; });
}

function poseVillagers(t, sh) {
  const B = W.beach, D = W.dot;
  // Dot: on the beach (S1-S3), at the tent flap (S16)
  D.root.visible = t < T.s4 || (t >= T.s6 && t < T.s8) || (t >= T.s16 && t < T.s17);
  if (t < T.s4) {
    D.root.position.copy(B.dot); D.root.rotation.y = yawTo(B.dot, B.leadSit);
    D.body('idle', t);
    const talk = talkEnvelope(t, [[T.back, T.e(1)], [T.mean, T.e(2)]]);
    D.face({ eyes: 'happy', talk });
  } else if (t >= T.s6 && t < T.s8) {
    D.root.position.copy(W.plaza.dot); D.root.rotation.y = W.plaza.dotYaw; D.body('idle', t);
    const look = smooth(T.mayor, T.mayor + 0.12, t) * (1 - smooth(T.mayor + 1.0, T.mayor + 1.25, t)); D.fx({ lean: -0.32 * look });
    D.face({ eyes: look > 0.5 ? 'wide' : blinkEyes(t, 3) });
  } else if (t >= T.s16) {
    D.root.position.copy(W.flapP); D.root.rotation.y = W.tentYaw + Math.PI; D.body('idle', t); D.fx({ lean: 0.22 });
    D.face({ eyes: 'sad', talk: talkEnvelope(t, [ctx.TL.lines[14].start, ctx.TL.lines[14].end], { rate: 7 }) });
  }
  // Brindle at his weeds; the ostriches at the bridge; everyone looks up at the speaker on "mayor"
  const look = smooth(T.mayor, T.mayor + 0.12, t) * (1 - smooth(T.mayor + 1.0, T.mayor + 1.25, t));
  const work = (v, ph) => { v.body('idle', t + ph); v.fx({ lean: look > 0 ? -0.32 * look : 0.35 + 0.18 * Math.sin((t + ph) * 9), squash: look > 0 ? null : [1 - 0.02 * Math.sin((t + ph) * 18), 1 + 0.04 * Math.sin((t + ph) * 18)] }); };
  for (const v of [W.rolf, W.phil, W.queenie]) v.root.visible = t >= T.s5 && t < T.s9;
  work(W.rolf, 0); work(W.phil, 0.3); work(W.queenie, 0.71);
  W.rolf.face({ eyes: look > 0.5 ? 'wide' : 'angry' }); W.phil.face({ eyes: look > 0.5 ? 'wide' : blinkEyes(t, 5) }); W.queenie.face({ eyes: look > 0.5 ? 'wide' : blinkEyes(t, 9) });
  // the weeds he pulls fly onto the pile; the hammers rise and fall
  W.weedFly.forEach((w, i) => { const ph = ((t * 1.6 + i / W.weedFly.length) % 1); const a = W.plaza.weedFrom, b = W.plaza.weedPile; w.position.lerpVectors(a, b, ph); w.position.y += Math.sin(ph * Math.PI) * 4; w.rotation.set(ph * 6, ph * 4, 0); w.visible = look <= 0; });
  [W.phil, W.queenie].forEach((v, i) => { const h = W.hammers[i], wr = v.model.getObjectByName('Wrist_R'); v.root.updateMatrixWorld(true); if (wr) { h.position.copy(wr.getWorldPosition(v3())); } h.rotation.set(0, v.root.rotation.y, -0.6 - 0.9 * Math.max(0, Math.sin((t + i * 0.37) * 9)) * (look > 0 ? 0 : 1)); });
}

// ---- the wave ----
function makeWave(scene) {
  const g = new THREE.PlaneGeometry(80, 1, 160, 60);
  const u = { uRise: { value: 0 }, uT: { value: 0 }, uDeep: { value: new THREE.Color('#0a4c6e') }, uLight: { value: new THREE.Color('#3fb8c4') }, uSun: { value: new THREE.Color('#ffc27a') } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, depthWrite: true,
    vertexShader: `uniform float uRise, uT; varying float vV, vX, vF; varying vec3 vN, vW;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float x = position.x, v = uv.y; vX = uv.x; vV = v;
        float side = 1.0 - pow(abs(uv.x - 0.5) * 2.0, 10.0);
        float R = 9.5 * uRise * side + 0.5, Th = 3.14159 * (0.45 + 0.75 * smoothstep(0.35, 1.0, uRise)) * v;
        vec3 p = vec3(x, R * sin(Th), R * (1.0 - cos(Th)) - 9.0 * (1.0 - v) * uRise);
        p.y += (vn(vec2(x * 0.15, v * 4.0 + uT * 2.0)) - 0.5) * 1.4 * uRise; p.z += (vn(vec2(x * 0.1 + 7.0, uT)) - 0.5) * 2.0 * uRise;
        vF = smoothstep(0.72, 0.98, v) + smoothstep(0.55, 0.8, vn(vec2(x * 0.4, v * 9.0 - uT * 3.0))) * 0.5 * v;
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * vec3(0.0, -sin(Th), cos(Th)));
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uDeep, uLight, uSun; varying float vV, vX, vF; varying vec3 vN, vW;
      void main(){ vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - abs(dot(V, normalize(vN))), 2.0);
        vec3 c = mix(uDeep, uLight, smoothstep(0.1, 0.8, vV) * 0.8 + fr * 0.3);
        c += uSun * 0.25 * smoothstep(0.4, 0.9, vV);
        c = mix(c, vec3(0.96, 0.98, 1.0), clamp(vF, 0.0, 1.0));
        float a = smoothstep(0.0, 0.04, vX) * smoothstep(1.0, 0.96, vX) * mix(0.92, 1.0, vF);
        gl_FragColor = vec4(c, a); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.noAO = true; scene.add(mesh); mesh.u = u;
  return mesh;
}
// spray: points thrown off the lip
function spray(scene, n = 900) {
  const g = new THREE.BufferGeometry(), seed = new Float32Array(n), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { seed[i] = hash(i * 1.37); pos[i * 3] = (hash(i) - 0.5) * 32; pos[i * 3 + 1] = hash(i + 4) ; pos[i * 3 + 2] = hash(i + 9); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uR: { value: 0 } },
    vertexShader: `attribute float seed; uniform float uK, uR; varying float a;
      void main(){ vec3 p = position; float k = clamp(uK - seed * 0.25, 0.0, 1.0);
        vec3 q = vec3(p.x, 9.5 * uR + k * (6.0 + p.y * 10.0) - k * k * 14.0, 9.5 * uR + k * (8.0 + p.z * 14.0));
        vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (3.0 + seed * 7.0) * 160.0 / max(1.0, -mv.z);
        a = (k > 0.0 ? 1.0 : 0.0) * (1.0 - k) * step(0.001, uR); }`,
    fragmentShader: `varying float a; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); gl_FragColor = vec4(0.97, 0.99, 1.0, a * smoothstep(0.5, 0.15, d) * 0.85); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.noAO = true; scene.add(p); return p;
}

// splash: droplets around the lead in the water (the user, 2026-11-29: "add water splashes"), positions on the CPU (the bake's cache too)
const SPL = 700;
function splashPts(scene) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(SPL * 3), seed = new Float32Array(SPL);
  for (let i = 0; i < SPL; i++) { seed[i] = hash(i * 2.31 + 5); pos[i * 3 + 1] = -5000; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#f4fbff', size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
  p.frustumCulled = false; p.userData.noAO = true; scene.add(p); return p;
}
function splashAt(t) {   // -> true when any droplet is out
  const B = W.beach, pa = W.splash.geometry.attributes.position, sd = W.splash.geometry.attributes.seed, G = 32;
  const fwd = B.surf.clone().sub(B.leadSit).setY(0).normalize(), side = v3(-fwd.z, 0, fwd.x);
  let any = false;
  for (let i = 0; i < SPL; i++) {
    const s = sd.getX(i), L = 0.45 + 0.4 * hash(i + 11), off = hash(i + 23) * L, k = t - T.s9 + off, cyc = Math.floor(k / L), a = k - cyc * L, tb = t - a;
    let o = null, amp = 0;
    const h1 = hash(i * 3.1 + cyc * 17.3), h2 = hash(i * 5.7 + cyc * 7.9), h3 = hash(i * 1.9 + cyc * 3.3);
    if (tb >= T.s9 && tb < T.s10) {   // wading: round the shins where they meet the water, more as it deepens
      const u = clamp((tb - T.s9) / (T.s10 - T.s9)), p = B.leadSit.clone().lerp(B.surf, u), depth = -W.ground(p.x, p.z);
      if (depth > 0.05 && h3 < 0.25 + 0.75 * clamp(depth / 2)) { const ang = (h1 - 0.5) * 2.6, r = 0.7 + 0.6 * h2;
        o = p.setY(0).addScaledVector(fwd, Math.cos(ang) * r + 0.3).addScaledVector(side, Math.sin(ang) * r * 1.3); amp = 0.55 + 0.45 * clamp(depth / 1.5); }
    } else if (tb >= T.s10 && tb < T.s11) {   // swimming: the hands slapping in ahead, the feet kicking behind
      const p = W.swimP.clone(); p.y = 0;
      if (h3 < 0.55) { const ph = (tb - T.s10) * 5.2, hand = Math.sin(ph) > 0 ? 1 : -1; o = p.addScaledVector(fwd, 2.2 + 1.2 * h1).addScaledVector(side, hand * (1.1 + 0.5 * h2)); amp = 1.0; }
      else { o = p.addScaledVector(fwd, -2.6 - 1.2 * h1).addScaledVector(side, (h2 - 0.5) * 1.6); amp = 0.6; }
    }
    if (!o) { pa.setXYZ(i, 0, -5000, 0); continue; }
    const vy = (4.5 + 6 * hash(i * 9.1 + cyc)) * amp, vh = (1.2 + 2.8 * h2) * amp, dir = (h1 - 0.5) * 6.28;
    const y = vy * a - 0.5 * G * a * a;
    if (y < -0.05) { pa.setXYZ(i, 0, -5000, 0); continue; }
    pa.setXYZ(i, o.x + Math.cos(dir) * vh * a, Math.max(y, 0), o.z + Math.sin(dir) * vh * a); any = true;
  }
  pa.needsUpdate = true; return any;
}

// ---- the bake's vertex caches: the wave and its spray, evaluated here as their shaders do on the GPU ----
function bakeCaches() {
  const fr = (x) => x - Math.floor(x), h2 = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
  const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), fx), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), fx), fy); };
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const wg = W.wave.geometry, wp = wg.attributes.position, wu = wg.attributes.uv, n = wp.count, out = new Float32Array(n * 3), p = v3();
  const wave = { name: 'wave', count: n, index: Uint32Array.from(wg.index.array), uv: Float32Array.from(wu.array), meta: {},
    at: () => { const st = W.bakeState; if (!W.wave.visible || !st || st.rise <= 0.001) return null; const R0 = st.rise, uT = st.t; W.wave.updateMatrixWorld(true);
      for (let i = 0; i < n; i++) { const x = wp.getX(i), u = wu.getX(i), v = wu.getY(i), side = 1 - Math.pow(Math.abs(u - 0.5) * 2, 10);
        const R = 9.5 * R0 * side + 0.5, Th = Math.PI * (0.45 + 0.75 * sm(0.35, 1, R0)) * v;
        p.set(x, R * Math.sin(Th), R * (1 - Math.cos(Th)) - 9 * (1 - v) * R0);
        p.y += (vn(x * 0.15, v * 4 + uT * 2) - 0.5) * 1.4 * R0; p.z += (vn(x * 0.1 + 7, uT) - 0.5) * 2 * R0;
        p.applyMatrix4(W.wave.matrixWorld); out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z; }
      return out; } };
  const sg = W.spray.geometry, sp = sg.attributes.position, ss = sg.attributes.seed, m = sp.count, so = new Float32Array(m * 3);
  const spray = { name: 'spray', kind: 'points', count: m, index: null, uv: null, meta: { seed: Array.from(ss.array) },
    at: () => { const st = W.bakeState; if (!W.spray.visible || !st || st.rise <= 0.001) return null; W.spray.updateMatrixWorld(true); let any = false;
      for (let i = 0; i < m; i++) { const k = clamp(st.uK - ss.getX(i) * 0.25), a = (k > 0 ? 1 : 0) * (1 - k);
        if (a <= 0.02) { so[i * 3] = 0; so[i * 3 + 1] = -5000; so[i * 3 + 2] = 0; continue; } any = true;
        p.set(sp.getX(i), 9.5 * st.rise + k * (6 + sp.getY(i) * 10) - k * k * 14, 9.5 * st.rise + k * (8 + sp.getZ(i) * 14)).applyMatrix4(W.spray.matrixWorld);
        so[i * 3] = p.x; so[i * 3 + 1] = p.y; so[i * 3 + 2] = p.z; }
      return any ? so : null; } };
  const sgp = W.splash.geometry.attributes.position, ns = sgp.count;
  const splash = { name: 'splash', kind: 'points', count: ns, index: null, uv: null, meta: { seed: Array.from(W.splash.geometry.attributes.seed.array) },
    at: () => (W.splashOn ? Float32Array.from(sgp.array) : null) };
  return [wave, spray, splash];
}

// ---- shots ----
const cam = (pos, look, fov) => ({ pos, look, fov });
function shots() {
  const B = W.beach, PZ = W.plaza, H = W.hill, out = [];
  const S = (name, t0, t1, set, f, o = {}) => out.push({ name, t0: typeof t0 === 'function' ? t0 : () => t0, t1: typeof t1 === 'function' ? t1 : () => t1, set, f, ...o });
  const side = B.side, sea = B.toSea, land = B.toLand;
  // S1: low on the sand from the sea side, him face down, Dot over him, the palms and the PA up the beach
  S('s1', 0, () => T.s2, 'gold', (u) => cam(B.lead.clone().addScaledVector(sea, 5.5 - u * 0.5).addScaledVector(side, 6.5).add(v3(0, 2.2, 0)), B.lead.clone().addScaledVector(land, 4.6).add(v3(0, 2.6, 0)), 60), { steady: true });
  // S2: Dot from his eye line, low
  S('s2', () => T.s2, () => T.s3, 'gold', (u) => { const e = B.leadSit.clone().add(v3(0, 2.4, 0)).addScaledVector(side, 4.2).addScaledVector(land, 1.0); return cam(e.clone().addScaledVector(land, -u * 0.4), vHead(W.dot).add(v3(0, -1.0, 0)).addScaledVector(side, 0.8), 52); }, { steady: true });
  // S3: him sitting, the lei crooked, Dot a soft foreground
  S('s3', () => T.s3, () => T.s4, 'gold', (u) => { const h = headP(W.lead); return cam(B.dot.clone().addScaledVector(side, 3.2).addScaledVector(land, 2.5).add(v3(0, 4.2, 0)), h.clone().add(v3(0, -1.4, 0)), 50 - u * 3); }, { steady: true });
  // S4: the ticket insert (its own little stage on the sand)
  S('s4', () => T.s4, () => T.s5, 'gold', (u) => { const tp = W.ticketRoot.position; return cam(tp.clone().add(v3(0, 7.2 - u * 0.5, 2.0)), tp.clone(), 36); }, { steady: true });
  // S5: the PA horn on its palm, the plaza behind
  S('s5', () => T.s5, () => T.s6, 'gold', (u) => cam(PZ.hornCam.clone().lerp(PZ.hornCam2, easeInOut(u)), PZ.horn.clone().add(v3(0, -1.5, 0)), 56), { steady: true });
  // S6: the plaza wide, full bodies; everyone looks up on "mayor"
  S('s6', () => T.s6, () => T.s7, 'gold', (u) => cam(PZ.wideCam.clone().addScaledVector(PZ.dir, -u * 1.2), PZ.c.clone().add(v3(0, 3.5, 0)), 66), { steady: true });
  // S7a: Brindle at the weeds; S7b: the ostriches at the bridge
  S('s7a', () => T.s7, () => T.s7b, 'gold', (u) => cam(PZ.rolfCam, W.rolf.root.position.clone().add(v3(0, 2.4, 0)), 58));
  S('s7b', () => T.s7b, () => T.s8, 'gold', (u) => cam(PZ.bridgeCam.clone().addScaledVector(PZ.dir, u * 1.2), PZ.bridge.clone().addScaledVector(PZ.dir, -2.2).add(v3(0, 2.8, 0)), 58));
  // S8: the noticeboard over his shoulder
  S('s8', () => T.s8, () => T.s9, 'gold', (u) => cam(PZ.boardCam.clone().lerp(PZ.boardCam2, easeInOut(u)), PZ.board.clone().add(v3(-0.5, 5.3, 0)), 46), { steady: true });
  // S9: from the sea looking back: he walks into the surf
  S('s9', () => T.s9, () => T.s10, 'gold', (u) => cam(B.surf.clone().addScaledVector(sea, 14).add(v3(0, 2.4, 0)).addScaledVector(side, -1.5), B.surf.clone().lerp(B.leadSit, 0.5).add(v3(0, 3, 0)), 56));
  // S10a / b: high over the swimmer, the island behind him: the same framing both times, only the light changes
  const swimCam = () => cam(W.swimP.clone().addScaledVector(sea, 17).addScaledVector(side, 2).add(v3(0, 5, 0)), W.swimP.clone().addScaledVector(land, 7).add(v3(0, -0.6, 0)), 62);
  S('s10a', () => T.s10, () => T.s10b, 'gold', swimCam, { steady: true });
  S('s10b', () => T.s10b, () => T.s11, 'dusk', swimCam, { steady: true });
  // S11: wide from the rocks, full body: the wave rears behind him, throws him onto the rock
  S('s11', () => T.s11, () => T.ink + 0.02, 'dusk', (u, t) => { const R = W.rock; const k = smooth(T.lift + 0.2, T.hit, t); return cam(R.cam, R.top.clone().lerp(W.waveP, 0.4 - 0.36 * k).add(v3(0, 5 - 3.2 * k, 0)), 56 + 4 * k); }, { steady: true });
  S('s12', () => T.ink + 0.02, () => T.wake, 'black', () => cam(W.rock.cam, W.rock.top, 60), { steady: true });
  // S14: the tent, sepia: he jolts upright
  S('s14', () => T.wake, () => T.s15, 'sepia', (u) => { const tt = W.tentG; return cam(tt.localToWorld(v3(0.2, 4.7, 5.8 - u * 0.4)), tt.localToWorld(v3(W.tentG.cot.x, 2.7, 0.0)), 70 - u * 3); /* just inside the doorway (the cot moved to the centre line) */ }, { steady: true });
  // S15: the emoji-eyes insert on white
  S('s15', () => T.s15, () => T.s16, 'white', () => { const h = W.white.head; return cam(h.clone().add(v3(0, 0.1, 5.2)), h.clone().add(v3(0, -0.2, 0)), 34); }, { steady: true });
  // S16: Dot at the flap, seen from inside
  S('s16', () => T.s16, () => T.s17, 'sepia', (u) => { const tt = W.tentG; return cam(tt.localToWorld(v3(2.6, 2.6, 1.5 - u * 0.3)), vHead(W.dot).add(v3(0, -0.6, 0)), 54); /* beside his knees, looking out at the flap */ }, { steady: true });
  // S17: night, the hill path, the lantern; the plaza far below
  S('s17', () => T.s17, () => T.s18, 'night', (u) => cam(H.pathCam, W.lead.root.position.clone().add(v3(0, 3, 0)), 64));
  // S18: the cemetery from behind him, a slow push in
  S('s18', () => T.s18, () => T.s19, 'night', (u) => { const c0 = H.backCam, c1 = H.backCam2; return cam(c0.clone().lerp(c1, easeInOut(u)), H.gravesC.clone().add(v3(0, 1.5, 0)), 62); });
  // S19: the front marker, 41
  S('s19', () => T.s19, () => T.s20, 'night', (u) => { const m = W.cem.markers[41]; m.updateMatrixWorld(true); const p = m.localToWorld(v3(0, 1.6, 0)); return cam(m.localToWorld(v3(1.0, 2.8, 7.0 - u * 0.8)), p, 40); }, { steady: true });
  // S20: over his shoulder into the trees: the eyes
  S('s20', () => T.s20, () => T.s21, 'night', (u) => { const h = headP(W.lead); return cam(h.clone().addScaledVector(H.fwd, -3.2).add(v3(1.4, 0.8, 0)), W.eyes.position.clone().lerp(h, 0.25 * (1 - u)), 48); }, { steady: true });
  // S21: the tilt from 41 to 42
  S('s21', () => T.s21, () => T.end + 1, 'night', (u) => { const m41 = W.cem.markers[41], m42 = W.cem.markers[42]; const a = m41.localToWorld(v3(0, 1.3, 0)), b = W.cem.pit.getWorldPosition(v3()).add(v3(0, 0.4, 0)); const k = easeInOut(clamp(u * 1.6));
    return cam(a.clone().lerp(b, k).add(v3(1.5, 5.5, 6.2)), a.clone().lerp(b, k), 50); }, { steady: true });
  return out;
}

// ---- the mask pass: the lead white, the rest black, the joints logged ----
function maskPass(t) {
  const { renderer, scene, camera } = ctx;
  if (!W.maskMats) { W.maskMats = { white: new THREE.MeshBasicMaterial({ color: '#ffffff' }), black: new THREE.MeshBasicMaterial({ color: '#000000' }) }; }
  const lead = new Set(); W.lead.root.traverse((o) => lead.add(o)); W.lei.traverse((o) => lead.add(o));
  const saved = [];
  scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite || o.isInstancedMesh) { saved.push([o, o.material, o.visible]);
    if (o.isPoints || o.isSprite || (o.material && o.material.transparent && !lead.has(o) && !o.material.alphaTest)) o.visible = false;
    else o.material = lead.has(o) ? W.maskMats.white : W.maskMats.black; } });
  const bg = scene.background, fog = scene.fog, tm = renderer.toneMapping; scene.background = new THREE.Color('#000000'); scene.fog = null; renderer.toneMapping = THREE.NoToneMapping;
  W.sky.forEach((s) => { s.visible = false; });
  renderer.setRenderTarget(null); renderer.render(scene, camera);
  for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
  scene.background = bg; scene.fog = fog; renderer.toneMapping = tm;
  // the joints, as video-farm's take_masks.py writes them (R6 part names, c / top / bottom in pixels)
  const c = W.lead; c.root.updateMatrixWorld(true);
  const px = (p) => { const q = p.clone().project(camera); return [+((q.x * 0.5 + 0.5) * 1080).toFixed(1), +((1 - (q.y * 0.5 + 0.5)) * 1920).toFixed(1)]; };
  const part = (obj, top, bot) => ({ c: px(obj.localToWorld(top.clone().lerp(bot, 0.5))), top: px(obj.localToWorld(top)), bottom: px(obj.localToWorld(bot)) });
  const d = c.dims || { arm: 1.85, leg: 2, torso: 2, head: 1.25 };
  const parts = { Head: part(c.neck, v3(0, d.head + 0.05, 0), v3(0, 0.05, 0)), Torso: part(c.torso, v3(0, d.torso, 0), v3(0, 0, 0)),
    'Left Arm': part(c.arms[0], v3(0, 0, 0), v3(0, -d.arm, 0)), 'Right Arm': part(c.arms[1], v3(0, 0, 0), v3(0, -d.arm, 0)),
    'Left Leg': part(c.legs[0], v3(0, 0, 0), v3(0, -d.leg, 0)), 'Right Leg': part(c.legs[1], v3(0, 0, 0), v3(0, -d.leg, 0)) };
  for (const k in parts) console.warn('MASKP ' + JSON.stringify([k, parts[k]]));
}

// ---- each frame ----
function renderAt(t) {
  const sh0 = shotAt(W.shots, t), def = W.shots.find((s) => s.name === sh0.name), set = def.set;
  applyEnv(ctx, ENVS[set]);
  const e = ENVS[set];
  W.seaM.u.uT.value = t; W.seaM.u.uTop.value.copy(e.top); W.seaM.u.uHor.value.copy(e.horizon); W.seaM.u.uFogC.value.copy(e.haze); W.seaM.u.uSun.value.copy(e.sunDir).normalize(); W.seaM.u.uSunC.value.copy(e.sunColor);
  W.seaM.u.uDim.value = set === 'night' ? 0.25 : set === 'sepia' ? 0.8 : 1;
  W.sky.forEach((s, i) => { s.visible = (set === 'gold' && i === 0) || (set === 'dusk' && i === 1) || (set === 'night' && i === 2); });
  { const h = HF[set] || HF.gold, u = W.hf.U; u.hfColour.value.set(h.colour); u.hfDensity.value = set === 'white' ? 0 : h.density; u.hfTop.value = h.top; u.hfFalloff.value = h.falloff; }
  if (W.pl) W.pl.set(PL[set]);
  palmTime(t);
  // sets visible by shot
  W.whiteSet.visible = set === 'white'; W.island.visible = set !== 'white'; W.seaM.visible = set !== 'white' && set !== 'sepia';
  W.tentG.canvasMat.emissiveIntensity = set === 'sepia' ? 0.55 : 0;
  W.tentLight.intensity = set === 'sepia' ? 260 : 0;
  // the lead, the villagers
  poseLead(t, sh0);
  if (sh0.name === 's19' || sh0.name === 's21') W.lead.root.visible = false;
  poseVillagers(t, sh0);
  // the emoji insert: a separate head on white (the lead's own head pose would put the hat in the way)
  W.white.lead.root.visible = set === 'white';
  // the wave
  const rise = smooth(T.s11 - 0.1, T.lift + 0.3, t) * (1 - smooth(T.hit + 0.05, T.hit + 0.6, t));
  W.wave.visible = t > T.s11 - 0.2 && t < T.ink + 0.1; W.wave.u.uRise.value = rise; W.wave.u.uT.value = t;
  W.spray.material.uniforms.uK.value = clamp((t - T.lift) / 0.9); W.spray.material.uniforms.uR.value = rise; W.spray.visible = W.wave.visible;
  W.splashOn = t >= T.s9 && t < T.s11 + 0.6 && splashAt(t); W.splash.visible = W.splashOn;
  // the blood on the rock: one frame of colour, then the ink
  const bl = smooth(T.hit, T.hit + 0.06, t);
  W.blood.forEach((b, i) => { b.visible = t >= T.hit && t < T.ink + 0.2; b.scale.setScalar(bl * b.userData.s); });
  // night: lantern on, eyes, feather, fireflies, the torches and the bridge coming apart far below
  const night = set === 'night';
  W.lant.light.intensity = night ? 90 : 0; W.moonKey.intensity = night ? 0.9 : 0;
  W.eyes.visible = night && t > T.s20 - 0.05; W.eyes.scale.setScalar(1); W.nook.body('idle', t); W.nook.face({ eyes: blinkEyes(t, 13) });
  { const u = clamp((t - (T.s20 + 0.4)) / 2.2), m41 = W.cem.markers[41]; m41.updateMatrixWorld(true); const land = m41.localToWorld(v3(0.1, 2.25, 0.1)), top = W.eyes.position.clone().add(v3(-1, -1.5, 1.5));
    const p = top.clone().lerp(land, easeOut(u)); p.x += Math.sin(u * 9) * 1.2 * (1 - u); p.z += Math.cos(u * 9) * 1.2 * (1 - u);
    W.feather2.position.copy(p); W.feather2.rotation.set(0.6 + Math.sin(u * 11) * 0.8 * (1 - u), u * 6, Math.cos(u * 8) * 0.7 * (1 - u) + (u >= 1 ? 1.2 : 0)); W.feather2.visible = night && t > T.s20 + 0.4; }
  W.fireflies.visible = night; W.fireflies.update(t);
  W.torches.forEach((f, i) => { f.visible = night; f.position.copy(W.plaza.bridge).add(v3(Math.sin(t * 0.7 + i * 2) * 5 + (i - 1) * 4, 3.2, Math.cos(t * 0.5 + i) * 3)); f.children[0].intensity = night ? 30 + 8 * Math.sin(t * 23 + i * 5) : 0; });
  W.br.planks.forEach((p, i) => { const t0 = T.s17 + 0.2 + hash(i) * 2.0, k = night ? clamp((t - t0) / 0.6) : 0; const h0 = p.userData.h0 ?? (p.userData.h0 = p.position.y);
    p.position.y = h0 - k * k * 4.2; p.rotation.z = k * (hash(i + 3) - 0.5) * 2; p.visible = !(night && t > t0 + 0.8); });
  W.dust.visible = set === 'gold' || set === 'sepia'; W.dust.update(t);
  W.beam.visible = set === 'gold' && ['s1', 's3', 's8'].includes(sh0.name);
  // the impact pass: the rock hit
  { const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
    if (t > T.hit && t < T.hit + 0.4) { const k = (t - T.hit) / 0.4; K.setImpactTargetWorldPos(im, W.rock.top, ctx.camera); u.uShockwaveProgress.value = k; u.uShockwaveStrength.value = 0.35 * (1 - k); u.uFlash.value = t < T.hit + 0.035 ? 0.25 : 0; } }
  W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  if (Q.get('dbgcam')) { const d = Q.get('dbgcam').split(',').map(Number); sh = { name: sh.name, pos: v3(d[0], d[1], d[2]), look: v3(d[3], d[4], d[5]), fov: d[6] || 60 }; }
  if (Q.get('noroof')) W.tentG.children[0].visible = false;
  if (BAKE) { ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.up.set(0, 1, 0); ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld(true);
    W.bakeState = { rise, uK: clamp((t - T.lift) / 0.9), t }; return { shot: sh.name, set, look: sh.look.clone() }; }
  if (MASK) { ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.up.set(0, 1, 0); ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld(true); maskPass(t); ctx.cap.innerHTML = ''; return; }
  frame(ctx, t, sh, { steady: def.steady, shadowSpan: ['s6', 's10a', 's10b', 's17', 's18'].includes(sh.name) ? 140 : 70, black: set === 'black' ? 1 : 0 });
  // Flicky captions: static hand lettering, no pop
  ctx.cap.style.transform = 'none'; ctx.cap.style.opacity = ctx.cap.innerHTML ? '1' : '0';
}

export async function setup() {
  // the hand-lettered caption face (Gochi Hand, OFL)
  const ff = new FontFace('GochiHand', 'url(/web/fonts/GochiHand-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
  ctx = await initStage('isle01', { look: 'pro', avatars: LEAD_AVATARS });
  await loadAlti(['neutral']);   // the face sheet's index (the castaway wears the Flicky faces on it)
  { const s = ctx.cap.style; s.fontFamily = 'GochiHand, sans-serif'; s.fontWeight = '400'; s.fontSize = '86px'; s.letterSpacing = '0px'; s.lineHeight = '1.0';
    s.webkitTextStroke = '0px'; s.textShadow = '0 0 14px rgba(0,0,0,0.85), 0 3px 4px rgba(0,0,0,0.9)'; s.top = '1330px'; s.textTransform = 'lowercase'; }
  timeline();
  const { scene } = ctx; W.scene = scene;
  // the island, the sea
  const isl = buildIsland(scene); W.island = isl.I.group; W.seaM = isl.sea; W.ground = isl.ground; W.at = isl.at;
  { const rc = new THREE.Raycaster(), dn = v3(0, -1, 0); W.groundM = (x, z) => { W.island.updateMatrixWorld(true); rc.set(v3(x, 200, z), dn); const h = rc.intersectObject(W.island, true)[0]; return h ? h.point.y : W.ground(x, z); }; }   // the terrain MESH's height (the analytic one sits up to 0.3 under its facets)
  const aB = Math.PI / 2;
  const B = {}; W.beach = B;
  B.toSea = v3(Math.cos(aB), 0, Math.sin(aB)); B.toLand = B.toSea.clone().negate(); B.side = v3(-B.toSea.z, 0, B.toSea.x);
  B.yawLand = Math.atan2(B.toLand.x, B.toLand.z); B.yawSea = Math.atan2(B.toSea.x, B.toSea.z);
  const g = (p) => { p.y = W.ground(p.x, p.z); return p; };
  B.lead = g(W.at(0.93, aB)); B.leadSit = B.lead.clone();
  B.dot = g(B.lead.clone().addScaledVector(B.toLand, 8.2).addScaledVector(B.side, -0.4));
  B.yawSit = Math.atan2(B.dot.x - B.leadSit.x, B.dot.z - B.leadSit.z);
  B.surf = g(W.at(1.06, aB));
  W.swimP = W.at(1.0, aB).addScaledVector(B.toSea, 60); W.swimP.y = 0;
  console.warn('beach ' + B.lead.toArray().map((x) => x.toFixed(1)) + ' surf y ' + B.surf.y.toFixed(2));
  // the lead
  const faces = await loadFaces();
  W.lead = makeLead(faces); scene.add(W.lead.root); W.lead.root.userData.bakeTag = 'lead';
  W.lei = lei(1.2); scene.add(W.lei);
  W.lant = lantern(); scene.add(W.lant);
  // the villagers (local models)
  await loadVillagers(['rosie', 'rolf', 'phil', 'queenie', 'sp_rco']);
  const VU = 0.8 * 5.3;
  W.dot = makeVillager('rosie', { unit: VU }); W.rolf = makeVillager('rolf', { unit: VU }); W.phil = makeVillager('phil', { unit: VU }); W.queenie = makeVillager('queenie', { unit: VU });
  for (const v of [W.dot, W.rolf, W.phil, W.queenie]) scene.add(v.root);
  W.dot.root.userData.bakeTag = 'villager:dot'; W.rolf.root.userData.bakeTag = 'villager:rolf'; W.phil.root.userData.bakeTag = 'villager:phil'; W.queenie.root.userData.bakeTag = 'villager:queenie';
  // palms along the beach and round the plaza, rocks at the point
  const pl = [];
  for (let i = 0; i < 26; i++) { const a = aB - 0.7 + i * 0.056, u = 0.8 + hash(i) * 0.06; const p = W.at(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 1.0 + hash(i + 3) * 0.5, ry: hash(i + 5) * 6 }); }
  for (let i = 0; i < 18; i++) { const a = hash(i + 40) * Math.PI * 2, u = 0.35 + hash(i + 41) * 0.4; const p = W.at(u, a); pl.push({ x: p.x, y: p.y, z: p.z, s: 1.1 + hash(i + 42) * 0.4, ry: hash(i + 43) * 6 }); }
  W.palmList = pl;
  // the plaza
  const PZ = {}; W.plaza = PZ; const aP = aB + 0.18;
  PZ.c = g(W.at(0.52, aP)); PZ.dir = v3(Math.cos(aP), 0, Math.sin(aP)); PZ.side = v3(-PZ.dir.z, 0, PZ.dir.x);
  const yawOut = Math.atan2(PZ.dir.x, PZ.dir.z);
  W.resTent = await loadProp('resident_service_tent', { height: VU * 2.4 }); W.resTent.position.copy(g(PZ.c.clone().addScaledVector(PZ.dir, -17))); W.resTent.rotation.y = yawOut; scene.add(W.resTent);
  PZ.board = g(PZ.c.clone().addScaledVector(PZ.side, 14).addScaledVector(PZ.dir, 4)); W.board = noticeboard('98,000'); W.board.position.copy(PZ.board); W.board.rotation.y = yawOut - 0.35; scene.add(W.board);
  W.feather1 = leaf(0.9); W.board.add(W.feather1); W.feather1.position.set(-2.1, 3.65, 0.24); W.feather1.rotation.z = 0.6;
  PZ.board = W.board.position.clone();
  // the PA palm
  PZ.palm = g(PZ.c.clone().addScaledVector(PZ.side, -8).addScaledVector(PZ.dir, 2)); palms(scene, [{ x: PZ.palm.x, y: PZ.palm.y, z: PZ.palm.z, s: 1.25, ry: 0.3 }]);
  W.horn = paHorn(); PZ.horn = PZ.palm.clone().add(v3(0, 11, 0)).addScaledVector(PZ.dir, 0.9); W.horn.position.copy(PZ.horn); W.horn.rotation.y = yawOut - 0.4; W.horn.rotation.x = 0.25; scene.add(W.horn);
  PZ.hornCam = PZ.palm.clone().addScaledVector(PZ.dir, 9).addScaledVector(PZ.side, 3).add(v3(0, 4, 0)); PZ.hornCam2 = PZ.hornCam.clone().addScaledVector(PZ.dir, -2).add(v3(0, 1, 0));
  // the workers
  W.rolf.root.position.copy(g(PZ.c.clone().addScaledVector(PZ.side, -3).addScaledVector(PZ.dir, 3))); W.rolf.root.rotation.y = yawOut + 0.6;
  PZ.weedFrom = W.rolf.root.position.clone().addScaledVector(PZ.dir, 1.2).add(v3(0, 0.3, 0)); PZ.weedPile = W.rolf.root.position.clone().addScaledVector(PZ.side, 3).add(v3(0, 0.5, 0));
  const weed = await loadProp('unit_icon_plt_weed', { height: 1.2 });
  W.weedFly = []; for (let i = 0; i < 4; i++) { const w = weed.clone(true); scene.add(w); W.weedFly.push(w); }
  for (let i = 0; i < 14; i++) { const w = weed.clone(true); const p = PZ.weedPile.clone().add(v3((hash(i) - 0.5) * 2.4, -0.5 + Math.floor(i / 5) * 0.8, (hash(i + 1) - 0.5) * 2.4)); w.position.copy(p); w.rotation.set(hash(i + 2) * 3, hash(i + 3) * 6, 0); scene.add(w); }
  for (let i = 0; i < 10; i++) { const w = weed.clone(true); const p = g(PZ.c.clone().addScaledVector(PZ.dir, 4 + hash(i + 7) * 5).addScaledVector(PZ.side, -6 + hash(i + 8) * 6)); w.position.copy(p); scene.add(w); }
  PZ.bridge = g(PZ.c.clone().addScaledVector(PZ.side, 3).addScaledVector(PZ.dir, 9)); W.br = bridge(); W.br.position.copy(PZ.bridge); W.br.rotation.y = yawOut + Math.PI / 2; scene.add(W.br);
  W.phil.root.position.copy(g(PZ.bridge.clone().addScaledVector(PZ.side, -3).addScaledVector(PZ.dir, -3.4))); W.phil.root.rotation.y = yawOut;
  W.queenie.root.position.copy(g(PZ.bridge.clone().addScaledVector(PZ.side, 3).addScaledVector(PZ.dir, -3.4))); W.queenie.root.rotation.y = yawOut;
  W.hammers = [0, 1].map(() => { const h = new THREE.Group(); const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.7), new THREE.MeshStandardMaterial({ color: '#555b62', metalness: 0.6, roughness: 0.4 })); head.position.y = 0.9; h.add(head); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), new THREE.MeshStandardMaterial({ color: '#7a5532' })); hd.position.y = 0.45; h.add(hd); scene.add(h); return h; });
  PZ.dot = g(PZ.c.clone().addScaledVector(PZ.side, 5).addScaledVector(PZ.dir, 1)); PZ.dotYaw = yawOut + 0.3;
  PZ.wideCam = PZ.c.clone().addScaledVector(PZ.dir, 24).addScaledVector(PZ.side, 3).add(v3(0, 6, 0));
  PZ.rolfCam = W.rolf.root.position.clone().addScaledVector(v3(Math.sin(yawOut + 0.6), 0, Math.cos(yawOut + 0.6)), 8).addScaledVector(PZ.side, 3).add(v3(0, 5.5, 0));
  PZ.bridgeCam = PZ.bridge.clone().addScaledVector(PZ.dir, -1.7).addScaledVector(PZ.side, -15).add(v3(0, 4.2, 0));
  PZ.boardCam = PZ.board.clone().addScaledVector(v3(Math.sin(yawOut - 0.35), 0, Math.cos(yawOut - 0.35)), 9).add(v3(1.5, 6, 0)); PZ.boardCam2 = PZ.board.clone().addScaledVector(v3(Math.sin(yawOut - 0.35), 0, Math.cos(yawOut - 0.35)), 6.5).add(v3(0.6, 5.6, 0));
  // the lead's stand-in at the board (his shoulder in the foreground of S8): a second copy of him
  W.leadBoard = makeLead(faces); scene.add(W.leadBoard.root); W.leadBoard.root.position.copy(g(PZ.board.clone().addScaledVector(v3(Math.sin(yawOut - 0.35), 0, Math.cos(yawOut - 0.35)), 4.6).addScaledVector(v3(Math.cos(yawOut - 0.35), 0, -Math.sin(yawOut - 0.35)), 1.6))); W.leadBoard.root.rotation.y = yawOut - 0.35 + Math.PI;
  // the ticket insert: a sand patch away from everything, two gloved hands
  W.ticket = ticket(); const tp = g(W.at(0.9, aB - 0.5)); W.ticketRoot = new THREE.Group(); W.ticketRoot.position.copy(tp).add(v3(0, 0.5, 0)); W.ticketRoot.rotation.x = -Math.PI / 2 + 0.15; W.ticketRoot.add(W.ticket); scene.add(W.ticketRoot);
  W.ticketHands = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: 0.7 })); m.position.copy(tp).add(v3(s * 1.2, 0.62, 0.05)); m.castShadow = true; scene.add(m); return m; });
  // the rocks at the point, and the one he hits
  { const R = {}; W.rock = R; const aR = aB + 0.42; R.top = W.at(1.02, aR); const rg = rockGeo(4), rm = new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.55, metalness: 0.05, flatShading: true });
    const list = [{ x: R.top.x, y: R.top.y - 1.5, z: R.top.z, s: 2.2 }]; for (let i = 0; i < 14; i++) { const a = aR - 0.08 + hash(i + 70) * 0.16, u = 0.98 + hash(i + 71) * 0.1; const p = W.at(u, a); list.push({ x: p.x, y: p.y - 1, z: p.z, s: 1.2 + hash(i + 72) * 1.8, ry: hash(i) * 6 }); }
    scatter(scene, rg, rm, list); R.top.y = W.ground(R.top.x, R.top.z) + 2.2 * 0.8 * 1.0 + 0.6;
    const sea2 = v3(Math.cos(aR), 0, Math.sin(aR)); R.yaw = Math.atan2(-sea2.x, -sea2.z);
    W.waveP = R.top.clone().addScaledVector(sea2, 14); W.waveP.y = 0;
    R.cam = R.top.clone().addScaledVector(v3(-sea2.z, 0, sea2.x), 24).addScaledVector(sea2, -6).add(v3(0, 5, 0));
    W.wave = makeWave(scene); W.wave.position.copy(W.waveP).addScaledVector(sea2, 10); W.wave.rotation.y = Math.atan2(-sea2.x, -sea2.z); W.wave.position.y = -1;
    W.spray = spray(scene); W.spray.position.copy(W.wave.position); W.spray.rotation.y = W.wave.rotation.y;
    W.splash = splashPts(scene);
    // toon blood: flat red splats on the rock
    W.blood = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 12), new THREE.MeshBasicMaterial({ color: '#d0101a', side: THREE.DoubleSide })); const a = hash(i + 90) * 6.28, r = 0.6 + hash(i + 91) * 2.2;
      m.position.copy(R.top).add(v3(Math.cos(a) * r, 0.62 + hash(i) * 0.3, Math.sin(a) * r)); m.lookAt(R.cam); m.userData.s = 0.35 + hash(i + 92) * 0.7; m.scale.set(1, 0.6, 1); scene.add(m); W.blood.push(m); } }
  // his tent (near the plaza), Dot at its flap
  W.tentG = tent({ cotX: 0, cotTop: 1.6 }); /* the cot under the ridge: the seated lead clears the sloped canvas (he clipped it at x -1.6) */ const tP = g(W.at(0.62, aP - 0.3)); { let mx = -1e9; for (let i = -6; i <= 6; i++) for (let j = -7; j <= 7; j++) mx = Math.max(mx, W.ground(tP.x + i, tP.z + j)); tP.y = mx + 0.05;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 14), new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.9 })); deck.position.copy(tP).add(v3(0, -3.02, 0)); deck.receiveShadow = true; deck.castShadow = true; scene.add(deck); W.deck = deck; }
  W.tentG.position.copy(tP); W.tentYaw = yawOut + 0.4; W.tentG.rotation.y = W.tentYaw; W.deck.rotation.y = W.tentYaw; scene.add(W.tentG); W.tentG.updateMatrixWorld(true);
  W.flapP = W.tentG.localToWorld(v3(0.4, 0, W.tentG.dims.L / 2 + 0.2));
  W.tentLight = new THREE.PointLight('#e8dcb0', 0, 30, 1.2); W.tentLight.position.copy(W.tentG.localToWorld(v3(0, 6, 0))); scene.add(W.tentLight);
  // the emoji insert: a head on white, far off in the sky (its own little white room)
  { const wg = new THREE.Group(); wg.position.set(0, 600, 0); scene.add(wg); W.whiteSet = wg;
    const wall = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, toneMapped: false, fog: false })); wg.add(wall);
    const L2 = makeLead(faces); L2.setFlicky('emoji'); L2.root.position.set(0, -4.6, 0); wg.add(L2.root); const k = new THREE.DirectionalLight('#ffffff', 2.2); k.position.set(3, 6, 10); wg.add(k); wg.add(k.target);
    W.white = { lead: L2, head: v3(0, 600 - 4.6 + 4.65, 0) }; }
  { const keep = [[W.plaza.c, 24], [W.plaza.board, 8], [W.tentG.position, 10], [W.plaza.bridge, 10], [W.rock.top, 8]];
    palms(scene, W.palmList.filter((p) => keep.every(([c, r]) => Math.hypot(p.x - c.x, p.z - c.z) > r))); }
  // the hill and the cemetery
  { const H = {}; W.hill = H; const aH = aB - 0.05;
    H.gravesC = g(W.at(0.16, aH)); H.fwd = v3(-Math.cos(aH), 0, -Math.sin(aH));
    W.cem = cemetery({ ground: W.ground, origin: H.gravesC, hat: strawHat }); W.cem.position.copy(H.gravesC); W.cem.rotation.y = Math.atan2(-H.fwd.x, -H.fwd.z); scene.add(W.cem); W.cem.updateMatrixWorld(true);
    // re-seat each marker on the ground under it
    W.cem.markers.forEach((m) => { if (!m) return; const wp = m.getWorldPosition(v3()); m.position.y += W.ground(wp.x, wp.z) - wp.y; });
    { const wp = W.cem.pit.getWorldPosition(v3()); W.cem.pit.position.y += W.ground(wp.x, wp.z) - wp.y + 0.03; }
    W.cem.updateMatrixWorld(true);
    const m41 = W.cem.markers[41].getWorldPosition(v3());
    H.stand1 = m41.clone().addScaledVector(H.fwd, -4.2).addScaledVector(v3(-H.fwd.z, 0, H.fwd.x), 1.2); H.stand0 = H.stand1.clone().addScaledVector(H.fwd, -4);
    H.yawGraves = Math.atan2(H.fwd.x, H.fwd.z);
    { const side = v3(-H.fwd.z, 0, H.fwd.x); H.pathB = H.stand0.clone().addScaledVector(H.fwd, -1.7).addScaledVector(side, 5); H.pathA = H.pathB.clone().addScaledVector(H.fwd, -11).addScaledVector(side, 9); }   // beside the services tent, not through it
    H.pathCam = H.pathB.clone().addScaledVector(H.fwd, 5).addScaledVector(v3(-H.fwd.z, 0, H.fwd.x), 3); H.pathCam.y = W.ground(H.pathCam.x, H.pathCam.z) + 6.5;
    H.backCam = H.stand0.clone().addScaledVector(H.fwd, -9).add(v3(0, 7, 0)); H.backCam2 = H.stand0.clone().addScaledVector(H.fwd, -5).add(v3(0, 5.5, 0));
    // dark trees behind the graves, the eyes high in them
    const trunkM = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.9 }), leafM = new THREE.MeshStandardMaterial({ color: '#16301e', roughness: 0.9, flatShading: true });
    const tl = [], ll = []; for (let i = 0; i < 16; i++) { const p = H.gravesC.clone().addScaledVector(H.fwd, 18 + hash(i + 200) * 10).addScaledVector(v3(-H.fwd.z, 0, H.fwd.x), (i - 7.5) * 4.2); p.y = W.ground(p.x, p.z); tl.push({ x: p.x, y: p.y + 6, z: p.z, s: 1 }); ll.push({ x: p.x, y: p.y + 13 + hash(i) * 3, z: p.z, s: 3.6 + hash(i + 1) * 1.5, ry: hash(i + 2) * 6 }); }
    scatter(scene, new THREE.CylinderGeometry(0.5, 0.8, 12, 8), trunkM, tl); scatter(scene, bushGeo(), leafM, ll);
    // the mayor up in the trees: the raccoon on a branch, his eyes at the group's origin (the S20 camera looks at it), facing the lead
    W.eyes = new THREE.Group(); W.nook = makeVillager('sp_rco', { unit: VU }); W.nook.root.userData.bakeTag = 'villager:mayor'; W.eyes.add(W.nook.root); W.nook.root.position.set(0, -VU * 0.78, 0);
    { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 9, 8), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.9 })); br.rotation.z = Math.PI / 2 + 0.12; br.position.set(0.8, -VU * 0.78 - 0.3, 0); br.castShadow = br.receiveShadow = true; W.eyes.add(br); }
    W.eyes.position.copy(H.gravesC).addScaledVector(H.fwd, 16.5).add(v3(0.5, 0, 0)); W.eyes.position.y = W.ground(W.eyes.position.x, W.eyes.position.z) + 9.5; W.eyes.lookAt(H.stand1.clone().add(v3(0, 4, 0))); scene.add(W.eyes);
    W.feather2 = leaf(1.1); scene.add(W.feather2); }
  // night lights: the moon key; torches far below on the plaza
  W.moonKey = new THREE.DirectionalLight('#9fb6ff', 0); W.moonKey.position.set(-200, 300, -100); scene.add(W.moonKey);
  W.torches = [0, 1, 2].map(() => { const f = new THREE.Group(); const l = new THREE.PointLight('#ff9a40', 0, 30, 1.6); f.add(l); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffcc70', toneMapped: false })); f.add(fl); scene.add(f); return f; });
  W.fireflies = sparkles(scene, { count: 160, pointSize: 0.3, size: 40, height: 10, centre: W.hill.pathA.clone().lerp(W.hill.stand0, 0.5).add(v3(0, 4, 0)), color: '#d8ff90' });
  // dust in the low sun; a beam
  W.dust = dust(scene, { count: 700, size: 40, height: 14, centre: B.lead.clone().add(v3(0, 5, 0)), color: '#fff0c8' });
  W.beam = shaft(scene, { from: B.lead.clone().add(v3(18, 22, 4)), to: B.lead.clone().add(v3(-2, 0, -3)), top: 5, bottom: 12, amount: 0.06, color: '#ffd9a0' });
  // Ponlai plates at infinity: a golden-hour ring, a sunset ring, a moonlit night ring (tools/ponlai.py, video-farm)
  const plate = async (name, fb) => { for (const u of [`/web/assets/ponlai/${name}.jpg`, `/web/assets/ponlai/${fb}.jpg`]) { const r = await fetch(u, { method: 'HEAD' }); if (r.ok) return loadPlate(u); } return null; };
  const ring = async (pre, fbs, pitch) => { const ps = []; for (let i = 0; i < 6; i++) { const tx = await plate(`${pre}${i}`, fbs[i % fbs.length]); if (tx) ps.push({ tex: tx, yaw: -i * 60, pitch, fov: 54, aspect: 16 / 9, gain: 1 }); } return ps; };
  W.sky = [seaSky(scene, await ring('isle_day', ['fight_sky0', 'fight_sky1', 'fight_sky2', 'fight_sky3', 'fight_sky4', 'fight_sky5'], 8), { gain: 1.0, sea: '#2d649e', sky: '#5a86c8' }),
    seaSky(scene, await ring('isle_dusk', ['heart_dusk'], 8), { gain: 1.0, sea: '#3a3a5a', sky: '#e08a68' }),
    seaSky(scene, await ring('isle_night', ['rule_n0', 'rule_n1', 'rule_n2', 'rule_s0'], 10), { gain: 0.9, twinkle: 0.5, sea: '#05080f', sky: '#0c1426' })];
  if (ctx.sky && ctx.sky.mesh) ctx.sky.mesh.visible = false;
  W.hf = heightFog(scene, HF.gold);
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
    vFogDepth = - mvPosition.z;
    vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
  #endif`;
  W.pl = installPonlai(ctx, { ...PL.gold, highlight: 4, localTone: { hinge: 0.18, high: 0.22, low: 0.14, width: 90 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.99, 0.97], shadows: { tint: [-0.004, 0.0, 0.012], sat: 1.04 }, mids: { tint: [0.006, 0.002, -0.004], sat: 1.05 }, highs: { tint: [0.01, 0.004, -0.008], sat: 1.0 }, contrast: 0.08 } });
  W.hf.hookAll?.();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(2)]))));
  { const f = (v) => v.toArray().map((x) => +x.toFixed(1)).join(','); W.tentG.updateMatrixWorld(true);
    console.warn('POS rolf ' + f(W.rolf.root.position) + ' phil ' + f(W.phil.root.position) + ' queenie ' + f(W.queenie.root.position) + ' bridge ' + f(W.plaza.bridge) + ' plaza ' + f(W.plaza.c) + ' board ' + f(W.plaza.board) + ' rolfCam ' + f(W.plaza.rolfCam) + ' bridgeCam ' + f(W.plaza.bridgeCam)
      + ' tent ' + f(W.tentG.position) + ' tentYaw ' + W.tentYaw.toFixed(2) + ' rock ' + f(W.rock.top) + ' rockCam ' + f(W.rock.cam) + ' wave ' + f(W.wave.position) + ' swim ' + f(W.swimP)); }
  window.__isle01 = { W, THREE, ctx, T };
  if (BAKE) window.__bake = (fps) => bakeEpisode({ scene, camera: ctx.camera, fps, dur: ctx.dur, renderAt, caches: bakeCaches(),
    extra: () => ({ T: Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number')), captions: ctx.TL.captions, lines: ctx.TL.lines }) });
  return expose(ctx, renderAt, 2, T);
}
