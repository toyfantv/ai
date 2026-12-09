// ep945: a beat-for-beat remake of YouTube Short eKneO_Vq964 (Classic Film Rewinds, "Remember the Pen Fights in School?",
// 26.7 s, 9:16) on its ORIGINAL audio, unchanged, with its word captions (a beige box, the spoken word in red).
// Shots (the source's cuts): 0 pen tip into skin | 2.0 the blue dot (top) | 2.53 skin section, ink cloud | 4.8 the pen's barrel
// | 6.2 an ink drop | 8.85 the brass tip | 9.25 cut in half | 10.7 the ball rolls ink into the section | 12.7 a macrophage eats ink
// | 14.17 close | 15.63 cells holding ink | 17.73 the dot fades (top) | 20.5 x-ray arm, lymph to the armpit | 23.4 the dot | 24.27 prison bars.
// Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { M, pen, tip, dropRig, skinTextures, skinMat, skinSurface, section, tissue, macrophage, freeInk, arm } from '../engine/pen945.js';
const Q = new URLSearchParams(location.search), PI = Math.PI;
let ctx; const W = {};
const X = { sk: 0, bl: 1000, pd: 2000, dr: 3000, tp: 4000, ts: 5000, ar: 6000 };
const ENV = { ...DAY, ...P({ top: '#5fb4f5', horizon: '#a9dcff', haze: '#8fcfff', sunColor: '#ffcb8c', hemiSky: '#fff0dc', hemiGround: '#d49a74' }),
  sunDir: v3(0.5, 0.6, 0.6), sunI: 2.6, hemiI: 1.0, amb: 0.1, envI: 0.6, bounce: 0.35, exposure: 1.0, sunDisc: 0, bloom: 0, vig: 0,
  saturation: 1.06, contrast: 0.98, clarity: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const E = (o) => ({ ...ENV, ...o });
const T = { dot: 2.0, sec: 2.533, bar: 4.8, drop: 6.2, tip: 8.85, cut: 9.25, roll: 10.7, cell: 12.7, close: 14.17, hold: 15.63, fade: 17.733, arm: 20.5, dot2: 23.4, bars: 24.27, end: 26.7 };
const AX = v3(-0.5, 1, 0.3).normalize();   // the pen's axis in the opening shot

// ---- shots
function shot(t) {
  const s = (a, b) => clamp((t - a) / (b - a));
  if (t < T.dot) { const u = s(0, T.dot); return { name: 'stab', set: 'sk', env: E({ sunDir: v3(0.55, 0.5, -0.6), sunI: 2.8 }), pos: v3(lerp(8, 7, u), lerp(5.6, 4.8, u), lerp(38, 33, u)), look: v3(lerp(-0.6, -0.8, u), lerp(2.6, 2.2, u), 0), fov: 34 }; }
  if (t < T.sec) { const u = s(T.dot, T.sec); return { name: 'dot', set: 'sk', env: E({ sunDir: v3(0.8, 0.38, -0.45), sunI: 2.9 }), pos: v3(0.4, lerp(17, 15, u), 3.2), look: v3(0, 0, 0), fov: 34 }; }
  if (t < T.bar) { const u = smooth(0, 1, s(T.sec, T.bar)); return { name: 'section', set: 'bl', env: E({ sunDir: v3(0.35, 0.75, 0.55) }), pos: v3(X.bl + lerp(2, 0.5, u), lerp(7, 1.5, u), lerp(30, 19, u)), look: v3(X.bl + lerp(0.5, 0, u), lerp(-3.5, -5.5, u), 0), fov: 38 }; }
  if (t < T.drop) { const u = s(T.bar, T.drop), sx = lerp(74, 44, u), L = v3(X.pd, 0, 0).addScaledVector(W.pdAx, sx); return { name: 'barrel', set: 'pd', env: E({ sunDir: v3(0.6, 0.5, 0.65) }), pos: L.clone().add(v3(-6, -4, 30)), look: L, fov: 42 }; }
  if (t < T.tip) { const u = s(T.drop, T.tip); return { name: 'drop', set: 'dr', env: E({ sunDir: v3(0.55, 0.65, 0.7), sunI: 2.4 }), pos: v3(X.dr + 0.6, lerp(-2.6, -4.2, u), 19), look: v3(X.dr, lerp(-3.6, -6.4, u), 0), fov: 40 }; }
  if (t < T.cut) { const u = s(T.tip, T.cut); return { name: 'tip', set: 'tp', env: E({ sunDir: v3(0.4, 0.7, 0.7) }), pos: v3(X.tp + lerp(2.2, 1.8, u), 0.2, lerp(11.5, 10.5, u)), look: v3(X.tp - 0.4, 1.2, 0), fov: 38 }; }
  if (t < T.roll) { const u = smooth(0, 1, s(T.cut, T.roll)); return { name: 'cut', set: 'tp', env: E({ sunDir: v3(0.3, 0.6, 0.8) }), pos: v3(X.tp + lerp(-1.2, 0.2, u), lerp(2.6, 0.9, u), lerp(10.5, 6.2, u)), look: v3(X.tp + lerp(-0.6, -0.1, u), lerp(1.6, 0.5, u), 0), fov: 38 }; }
  if (t < T.cell) { const u = s(T.roll, T.cell); return { name: 'roll', set: 'bl', env: E({ sunDir: v3(0.35, 0.75, 0.6) }), pos: v3(X.bl + lerp(0.8, 0.5, u), lerp(1.2, 0.6, u), lerp(10, 9, u)), look: v3(X.bl + 0.2, lerp(-0.6, -1.4, u), 0), fov: 38 }; }
  if (t < T.close) { const u = s(T.cell, T.close); return { name: 'eat', set: 'ts', env: E({ sunDir: v3(0.4, 0.7, 0.6), sunI: 2.2 }), pos: v3(X.ts + lerp(-1, 0.5, u), lerp(1, 0.4, u), lerp(28, 24, u)), look: v3(X.ts + lerp(-1.5, 0.3, u), 0, 0), fov: 40 }; }
  if (t < T.hold) { const u = s(T.close, T.hold); return { name: 'close', set: 'ts', env: E({ sunDir: v3(0.4, 0.7, 0.6), sunI: 2.2 }), pos: v3(X.ts + 0.5 + lerp(0, 1.5, u), 0.6, lerp(15, 13, u)), look: v3(X.ts + 0.3, 0, 0), fov: 40 }; }
  if (t < T.fade) { const u = smooth(0, 1, s(T.hold, T.fade)); return { name: 'hold', set: 'ts', env: E({ sunDir: v3(0.4, 0.7, 0.6), sunI: 2.2 }), pos: v3(X.ts + lerp(4, 2, u), lerp(-2, 6, u), lerp(20, 42, u)), look: v3(X.ts + lerp(2, 0, u), lerp(-1, 0, u), -6), fov: 40 }; }
  if (t < T.arm) { const u = s(T.fade, T.arm); return { name: 'fade', set: 'sk', env: E({ sunDir: v3(0.85, 0.34, -0.3), sunI: 2.9 }), pos: v3(0.6, lerp(19, 16, u), 3.6), look: v3(0, 0, 0), fov: 36 }; }
  if (t < T.dot2) { const k1 = smooth(T.arm, 22.4, t), k2 = smooth(22.2, 23.2, t), L = v3(X.ar + lerp(0, 6, k2), lerp(4, 46, k1) + 4 * k2, 0); return { name: 'arm', set: 'ar', env: E({ sunDir: v3(-0.4, 0.6, 0.7), sunI: 1.8 }), pos: L.clone().add(v3(lerp(-11, -3, k2), lerp(-4, 2, k1), lerp(26, 36, k2))), look: L, fov: 40 }; }
  if (t < T.bars) { const u = s(T.dot2, T.bars); return { name: 'dot2', set: 'sk', env: E({ sunDir: v3(0.7, 0.5, -0.3), sunI: 2.6 }), pos: v3(0.3, lerp(15, 14, u), 2.2), look: v3(0, 0, 0), fov: 36 }; }
  { const u = s(T.bars, T.end); return { name: 'bars', set: 'sk', env: E({ sunDir: v3(0.12, 1, 0.1), sunI: 3.0 }), pos: v3(0.2, lerp(15.5, 13.5, u), 2.0), look: v3(0, 0, 0), fov: 36 }; }
}

// ---- the world at t
function pose(t, sh) {
  for (const k of Object.keys(W.sets)) W.sets[k].visible = k === sh.set;
  const sk = W.skin, U = sk.mesh.material.userData.u;
  if (sh.set === 'sk') {
    const n = sh.name;
    sk.mesh.material.color.set(n === 'stab' ? '#e3a084' : n === 'dot' ? '#c07a56' : n === 'fade' ? '#b8714c' : '#f4b693');
    U.uDot.value = n === 'stab' ? 0 : n === 'dot' ? smooth(T.dot - 0.05, T.dot + 0.4, t) : n === 'fade' ? lerp(1, 0.32, smooth(18.35, 20.3, t)) : n === 'dot2' ? 0.8 : 0.85;
    U.uDotR.value = n === 'dot' ? lerp(0.3, 0.7, smooth(T.dot, T.dot + 0.45, t)) : n === 'fade' ? lerp(0.7, 0.85, smooth(18.35, 20.3, t)) : 0.6;
    const D = n === 'stab' ? lerp(0.35, 1.7, smooth(0, 1.95, t)) : 0; sk.dent(D, 2.3);
    W.pen.visible = n === 'stab'; W.pen.position.set(0, sk.h0 - D, 0).addScaledVector(AX, 0.5);
    W.bars.visible = n === 'bars';
  }
  if (sh.set === 'bl') {
    const roll = sh.name === 'roll'; W.tip2.visible = roll;
    if (roll) {
      const x = lerp(-0.9, 0.5, smooth(11.0, 12.2, t)), y = t < 11.0 ? lerp(1.4, 0.5, smooth(T.roll, 11.0, t)) : t < 12.2 ? lerp(0.5, -0.45, smooth(11.0, 11.5, t)) : lerp(-0.45, 9, smooth(12.2, 12.62, t));
      W.tip2.position.set(x + (t > 12.2 ? 6 * smooth(12.2, 12.62, t) : 0), y, 0); W.tip2.children[0].rotation.z = -x / 0.5;
      W.sec.inkM.uniforms.uK.value = lerp(0, 0.2, smooth(11.05, 11.75, t)) + 0.1 * smooth(11.75, 12.6, t);
      W.sec.inkM.uniforms.uC.value.set(lerp(-0.9, 0.3, smooth(11.0, 12.2, t)), 8.0);
    } else { W.sec.inkM.uniforms.uK.value = 1; W.sec.inkM.uniforms.uC.value.set(-1, 8.5); }
  }
  if (sh.set === 'dr') W.drop.set(t - T.drop);
  if (sh.set === 'tp') { W.tipFull.visible = sh.name === 'tip'; W.tipCut.visible = sh.name === 'cut'; }
  if (sh.set === 'ts') {
    const c = W.cell, eat = sh.name === 'eat';
    c.g.position.set((eat ? lerp(-9, 0.5, smooth(T.cell, 13.6, t)) : 0), eat ? lerp(-1, 0, smooth(T.cell, 13.6, t)) : 0, 0); c.g.rotation.y = 0.25 * t; c.set(t);
    W.free.g.visible = eat; c.chunks.forEach((m, i) => { m.visible = !eat || i < 6; });
    if (eat) W.free.L.forEach((m, i) => {
      const home = c.chunks[i % c.chunks.length].userData.home.clone().applyEuler(c.g.rotation).add(c.g.position).add(v3(X.ts, 0, 0)), ta = 12.95 + i * 0.012;
      const p = v3(X.ts + 1.5, 0, 0).add(m.userData.p).add(v3(Math.sin(t * 1.3 + m.userData.ph) * 0.3, Math.cos(t * 1.1 + m.userData.ph) * 0.3, 0));
      m.position.copy(p.lerp(home, smooth(ta, ta + 0.45, t))); m.scale.setScalar(lerp(1, 1.4, smooth(ta, ta + 0.45, t)));
    });
    W.others.forEach((o, i) => { o.g.visible = sh.name === 'hold'; if (o.g.visible) { o.set(t + i * 3); o.g.rotation.y = 0.2 * t + i; } });
  }
  if (sh.set === 'ar') W.arm.set(t - T.arm, smooth(22.75, 23.35, t));
}

// ---- the 2D layer: the Short's caption box, the spoken word in red
function ui(t) {
  const x = W.ui; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1080, 1920); if (Q.get('noui')) return;
  const c = ctx.TL.chunks.find((q) => t >= q.start && t < q.end); if (!c) return;
  let k = 0; c.ts.forEach((s, i) => { if (t >= s) k = i; });
  const size = 76; x.font = `900 ${size}px ITTInter, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'left';
  const sp = size * 0.36, ws = c.ws.map((w) => x.measureText(w).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  const bw = tw + 76, bh = 140, bx = 540 - bw / 2, by = 1331;
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(bx + 5, by + 7, bw, bh); x.fillStyle = '#e5dfd0'; x.fillRect(bx, by, bw, bh);
  let X0 = 540 - tw / 2; c.ws.forEach((w, i) => { x.fillStyle = i === k ? '#d2141e' : '#121212'; x.fillText(w, X0, by + bh / 2 + 4); X0 += ws[i] + sp; });
}

export async function setup() {
  ctx = await initStage('ep945', { look: 'pro' }); const { scene, camera } = ctx; camera.near = 0.05; camera.far = 3000; camera.updateProjectionMatrix();
  if (ctx.sky.mesh) ctx.sky.mesh.visible = false;
  ctx.pro.gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.2, thickness: 0.4, scale: 1.0, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
  // the backdrop: the Short's blue studio gradient, warmed low down; it rides with the camera
  scene.add(camera);
  W.bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthWrite: false, fog: false, uniforms: {},
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 v; void main(){ vec2 p = (v - vec2(0.5, 0.56)) * vec2(0.62, 1.0); float r = length(p);
      vec3 c = mix(vec3(0.66, 0.88, 1.0), vec3(0.16, 0.46, 0.88), smoothstep(0.0, 0.62, r));
      c = mix(c, vec3(1.0, 0.8, 0.56), 0.22 * smoothstep(0.55, 0.0, length((v - vec2(0.85, 0.08)) * vec2(0.7, 1.0))));
      gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0); }` }));
  W.bg.userData.noAO = true; W.bg.position.z = -2000; W.bg.renderOrder = -5; camera.add(W.bg);
  W.rim = new THREE.DirectionalLight('#ffb878', 1.3); scene.add(W.rim, W.rim.target);
  W.sets = {}; for (const k of Object.keys(X)) { W.sets[k] = new THREE.Group(); W.sets[k].position.x = X[k]; scene.add(W.sets[k]); }
  // skin (the stab, the dots, the bars)
  const tx = skinTextures(), sm = skinMat(tx); W.skin = skinSurface(sm); W.sets.sk.add(W.skin.mesh);
  W.pen = pen(); W.pen.quaternion.setFromUnitVectors(v3(0, 1, 0), AX); W.sets.sk.add(W.pen);
  W.bars = new THREE.Group(); const barM = new THREE.MeshStandardMaterial({ color: '#3a3a40', metalness: 0.6, roughness: 0.4 });
  for (let i = -7; i <= 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 80, 16), barM); b.rotation.x = PI / 2; b.position.set(i * 1.7 + 0.5, 17, 0); b.castShadow = true; W.bars.add(b); }
  W.sets.sk.add(W.bars);
  // the cross-section and the rolling tip
  W.sec = section(tx, sm); W.sets.bl.add(W.sec.g); W.tip2 = new THREE.Group(); const t2 = tip(true); t2.rotation.z = 0.32; W.tip2.add(t2); W.sets.bl.add(W.tip2);
  // the barrel (a whole pen, diagonal)
  const p2 = pen(); W.pdAx = v3(0.42, 0.9, -0.1).normalize(); p2.quaternion.setFromUnitVectors(v3(0, 1, 0), W.pdAx); W.sets.pd.add(p2);
  // the drop
  W.drop = dropRig(); W.sets.dr.add(W.drop.g);
  // the brass tip, whole and cut
  W.tipFull = tip(false); W.tipFull.rotation.z = 0.62; W.tipCut = tip(true); W.tipCut.rotation.z = 0.5; W.sets.tp.add(W.tipFull, W.tipCut);
  // tissue + cells
  W.sets.ts.add(tissue()); W.cell = macrophage(4, 3); W.sets.ts.add(W.cell.g); W.free = freeInk(34, 9); W.sets.ts.add(W.free.g); W.free.g.position.x = -X.ts;
  W.others = [[6, 9, -8, 2.8], [-6, -10, -4, 3], [10, -4, -15, 2.6], [-11, 7, -12, 2.6], [2, -16, -18, 2.4]].map(([x, y, z, r], i) => { const o = macrophage(r, 20 + i, 24); o.g.position.set(x, y, z); W.sets.ts.add(o.g); return o; });
  W.arm = arm(); W.sets.ar.add(W.arm.g);
  { const cvs = document.createElement('canvas'); cvs.width = 1080; cvs.height = 1920; Object.assign(cvs.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' }); document.getElementById('stage').insertBefore(cvs, document.getElementById('cap')); W.ui = cvs.getContext('2d'); }
  const render = (t) => {
    t = Math.min(t, ctx.dur - 0.001);
    let sh = shot(t); const d = Q.get('dbgcam'); if (d) { const a = d.split(',').map(Number); sh = { ...sh, pos: v3(a[0], a[1], a[2]), look: v3(a[3], a[4], a[5]), fov: a[6] || 40 }; }
    applyEnv(ctx, sh.env); pose(t, sh);
    const h = 2 * 2000 * Math.tan((sh.fov * PI) / 360); W.bg.scale.set(h * 1080 / 1920 * 1.02, h * 1.02, 1);
    const back = sh.look.clone().sub(sh.pos).setY(0).normalize(); W.rim.target.position.copy(sh.look); W.rim.position.copy(sh.look).addScaledVector(back, 40).add(v3(-15, 30, 0));
    frame(ctx, t, sh, { steady: true, shadowSpan: sh.set === 'ts' ? 40 : sh.set === 'ar' ? 60 : 30 });
    ui(t); return sh.name;
  };
  return expose(ctx, render, 1.0, {});
}
