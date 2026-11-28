// Colour vs monochrome (2026-11-27, ep731): the world drops to black-and-white (or one tint) while chosen objects keep
// their colour; colour can burst back in as a growing circle from a point; a monochrome freeze-frame with one colour
// accent is this plus the director holding t. A post pass with a per-object colour mask, appended last to ctx.composer.
//
//   import { installColorMono } from '../engine/colormono.js';
//   const cm = installColorMono(ctx);                 // in setup, after initStage / installPonlai (it goes last)
//   cm.keep(car);                                     // these keep their colour (any Object3D, recursive); cm.keep(car, false) undoes it
//   // every frame, BEFORE frame(ctx, ...) (which renders). Everything left out goes back to its default, so set() is pure in t:
//   cm.set({ mono: 1,                 // 0 = full colour (the pass is skipped), 1 = the world is monochrome
//            tint: '#9fb6d8', tintAmt: 0.6,     // a one-colour (duotone) world instead of grey; 0 = neutral grey
//            contrast: 1.2,           // the monochrome's contrast (punchy B&W)
//            keepAmt: 1, keepSat: 1.15,         // how much the kept objects keep their colour, and a saturation lift on them
//            only: [obj, ...],        // optional: keep just these this frame (else every object given to keep())
//            invert: 0,               // 1 = the kept objects go grey and the world stays in colour
//            burst: { at: Vector3 | null, x: 0.5, y: 0.5, r: 0.4, soft: 0.08, ring: 0.6, ringColour: '#ffffff' } });
//            // colour comes back inside a circle (r in frame heights; at = a world point, projected; else x, y in 0..1 from the
//            // bottom left) with a bright ring on its edge: grow r from 0 to ~1.3 over 0.3-0.5 s for "colour bursts back in"
//
// How the mask is made: two extra renders into a mask target each frame the pass is on (everything black, which writes
// depth, then the kept objects white with LessEqual depth), so a kept object behind a wall stays hidden. Sprites, points,
// lines and see-through materials are left out of the black pass (smoke must not cut holes in a kept object). Shadow maps
// are not re-rendered for it, and scene.fog is not touched (no shader recompiles).
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const LAYER = 7;
const ColorMonoShader = {
  uniforms: {
    tDiffuse: { value: null }, tMask: { value: null }, px: { value: new THREE.Vector2(1 / 1080, 1 / 1920) }, aspect: { value: 1080 / 1920 },
    mono: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, tintAmt: { value: 0 }, contrast: { value: 1.15 },
    keepAmt: { value: 1 }, keepSat: { value: 1.12 }, invert: { value: 0 }, useMask: { value: 0 },
    burstC: { value: new THREE.Vector2(0.5, 0.5) }, burstR: { value: -1 }, burstSoft: { value: 0.08 }, burstRing: { value: 0 }, ringCol: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse, tMask; uniform vec2 px, burstC; uniform vec3 tint, ringCol;
    uniform float aspect, mono, tintAmt, contrast, keepAmt, keepSat, invert, useMask, burstR, burstSoft, burstRing;
    varying vec2 vUv;
    void main() {
      vec4 src = texture2D(tDiffuse, vUv); vec3 c = src.rgb;
      float m = 0.0;
      if (useMask > 0.5) {            // a soft 9-tap mask, so the kept edge doesn't fizz
        vec2 d = px * 1.5;
        m = texture2D(tMask, vUv).r * 0.25
          + (texture2D(tMask, vUv + vec2(d.x, 0.0)).r + texture2D(tMask, vUv - vec2(d.x, 0.0)).r + texture2D(tMask, vUv + vec2(0.0, d.y)).r + texture2D(tMask, vUv - vec2(0.0, d.y)).r) * 0.125
          + (texture2D(tMask, vUv + d).r + texture2D(tMask, vUv - d).r + texture2D(tMask, vUv + vec2(d.x, -d.y)).r + texture2D(tMask, vUv + vec2(-d.x, d.y)).r) * 0.0625;
      }
      if (invert > 0.5) m = 1.0 - m;
      float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float Lc = clamp((L - 0.5) * contrast + 0.5, 0.0, 1.0);
      vec3 duo = Lc < 0.5 ? mix(tint * 0.08, tint, Lc * 2.0) : mix(tint, vec3(1.0), (Lc - 0.5) * 2.0);
      vec3 g = mix(vec3(Lc), duo, tintAmt);
      vec3 kc = clamp(mix(vec3(L), c, keepSat), 0.0, 1.0);
      float inside = 0.0, ring = 0.0;
      if (burstR >= 0.0) {
        float dd = length((vUv - burstC) * vec2(aspect, 1.0));
        inside = 1.0 - smoothstep(burstR - burstSoft, burstR, dd);
        float w = max(burstSoft * 0.6, 0.004);
        ring = burstRing * exp(-pow((dd - burstR + burstSoft * 0.5) / w, 2.0));
      }
      float keepK = m * keepAmt;
      vec3 base = mix(c, kc, keepK * mono);
      vec3 col = mix(base, g, mono * (1.0 - max(keepK, inside)));
      col += ringCol * ring * mono;
      gl_FragColor = vec4(col, src.a);
    }`,
};

export function installColorMono(ctx, o = {}) {
  const { renderer, composer, scene, camera } = ctx;
  const pr = window.devicePixelRatio, W = 1080 * pr, H = 1920 * pr;
  const pass = new ShaderPass(ColorMonoShader);
  pass.uniforms.px.value.set(1 / W, 1 / H);
  composer.addPass(pass);
  const maskRT = new THREE.WebGLRenderTarget(W, H, { samples: o.samples ?? 4, depthBuffer: true });
  pass.uniforms.tMask.value = maskRT.texture;
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, toneMapped: false });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false, depthFunc: THREE.LessEqualDepth,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  const kept = new Set();
  let only = null, burstAt = null;
  const tmp = new THREE.Vector3();
  const see = (m) => [].concat(m).some((x) => x && (x.transparent && x.opacity < 0.98 || x.depthWrite === false || x.visible === false));
  const renderMask = () => {
    const bg = scene.background, ov = scene.overrideMaterial, lm = camera.layers.mask, au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear;
    const prevRT = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    const hid = [];
    scene.traverse((x) => { if (x.visible && (x.isSprite || x.isPoints || x.isLine || (x.isMesh && see(x.material)))) { x.visible = false; hid.push(x); } });
    const tagged = [];
    if (only) for (const ob of only) ob.traverse((x) => { if (!x.layers.isEnabled(LAYER)) { x.layers.enable(LAYER); tagged.push(x); } });
    const untag = [];
    if (only) for (const ob of kept) if (!only.includes(ob)) ob.traverse((x) => { if (x.layers.isEnabled(LAYER) && !tagged.includes(x)) { x.layers.disable(LAYER); untag.push(x); } });
    scene.background = null; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true);
    renderer.autoClear = false;
    scene.overrideMaterial = black; renderer.render(scene, camera);
    for (const x of hid) if (x.isMesh && x.layers.isEnabled(LAYER)) x.visible = true;   // a see-through kept part still keeps colour
    camera.layers.set(LAYER); scene.overrideMaterial = white; renderer.render(scene, camera);
    camera.layers.mask = lm; scene.overrideMaterial = ov; scene.background = bg; renderer.shadowMap.autoUpdate = au; renderer.autoClear = ac;
    for (const x of hid) x.visible = true;
    for (const x of tagged) x.layers.disable(LAYER);
    for (const x of untag) x.layers.enable(LAYER);
    renderer.setRenderTarget(prevRT); renderer.setClearColor(cc, ca);
  };
  const render0 = pass.render.bind(pass);
  pass.render = (r, wb, rb, dt, mask) => {
    const u = pass.uniforms;
    if (u.useMask.value > 0.5) renderMask();
    if (burstAt) { tmp.copy(burstAt).project(camera); u.burstC.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5); }
    render0(r, wb, rb, dt, mask);
  };
  pass.enabled = false;
  const cm = {
    pass, maskRT, layer: LAYER,
    keep(obj, on = true) { if (!obj) return cm; obj.traverse((x) => (on ? x.layers.enable(LAYER) : x.layers.disable(LAYER))); if (on) kept.add(obj); else kept.delete(obj); return cm; },
    set(s = {}) {
      const u = pass.uniforms, mono = s.mono ?? 0;
      pass.enabled = mono > 0.001;
      u.mono.value = mono;
      u.tint.value.set(s.tint ?? '#ffffff'); u.tintAmt.value = s.tintAmt ?? 0; u.contrast.value = s.contrast ?? 1.15;
      u.keepAmt.value = s.keepAmt ?? 1; u.keepSat.value = s.keepSat ?? 1.12; u.invert.value = s.invert ? 1 : 0;
      only = s.only ?? null;
      const anyKept = only ? only.length > 0 : kept.size > 0;
      u.useMask.value = anyKept && (u.keepAmt.value > 0.001 || s.invert) ? 1 : 0;
      const b = s.burst;
      if (b && (b.r ?? 0) >= 0) {
        u.burstR.value = b.r ?? 0.4; u.burstSoft.value = b.soft ?? 0.08; u.burstRing.value = b.ring ?? 0.6; u.ringCol.value.set(b.ringColour ?? '#ffffff');
        burstAt = b.at ?? null; if (!burstAt) u.burstC.value.set(b.x ?? 0.5, b.y ?? 0.5);
      } else { u.burstR.value = -1; u.burstRing.value = 0; burstAt = null; }
      return cm;
    },
  };
  ctx.colorMono = cm;
  return cm;
}
