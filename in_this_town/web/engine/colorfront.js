// The colour front (TWIST-001, episode 301): a world drained of colour, one object that keeps it, and a wave that gives
// the colour back while that object goes grey. The set keeps its real colours; this pass decides how much of them shows.
// It runs on the finished picture, before the pro look's last grade, and reads the scene depth the ambient-occlusion pass
// already renders (ctx.pro.gtao.depthTexture) to rebuild each pixel's world position:
//   const cf = installColorFront(ctx, { blue: '#2f7cff' });
//   cf.set({ centre, R, lag, band, glow, keep: object3D, keepOn, tip, tipR, tipGlow, spill, spillR, forget, forgetR, forgetHue, ceil, amount });   // every frame
// - outside the front (distance from `centre` > R) the picture is a warm silver grey; inside it the colours are back, blue
//   hues first and the rest `lag` units behind; a band of blue light `band` wide rides the front (`glow` scales it);
// - `keep` is an Object3D whose world matrix maps the unit cube onto the kept object (the door leaf): it is the inverse
//   of the world, coloured until the front crosses it and grey after;
// - `spill` + `spillR`: blue only, near a point (blue light leaking from the gap of a door); `tip` + `tipR`: whatever is
//   within tipR of the point is stained blue (the fingertips that touched the door);
// - the sky has no depth, so its pixels are placed on a ceiling at height `ceil`: the front crosses it as a ripple that
//   runs out to the horizon with the one on the ground. R <= 0: no wave yet.
// - `forget` + `forgetR` (+ `forgetHue`, default 0 = red): a second front that takes ONE hue family away (reds, pinks and
//   magentas by default) within forgetR of a point, whatever the blue front is doing (episode 351: the next morning, red goes).
// Sprites, points, lines and anything with userData.noAO are not in the depth buffer: they take the state of what is behind.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const FS = `
  varying vec2 vUv;
  uniform sampler2D tDiffuse, tDepth;
  uniform mat4 uInvProj, uCamW, uKeepInv;
  uniform vec3 uCam, uCentre, uTip, uSpill, uBlue, uMono, uForget;
  uniform float uR, uLag, uBand, uGlow, uKeep, uKeepLift, uTipR, uTipGlow, uSpillR, uCeil, uAmount, uFar, uForgetR, uForgetHue;
  // 1 for the blue family (cyan to indigo), 0 for everything else
  float blueness(vec3 c){
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), ch = mx - mn;
    if (ch < 0.012) return 0.0;
    float h = mx == c.r ? mod((c.g - c.b) / ch, 6.0) : (mx == c.g ? (c.b - c.r) / ch + 2.0 : (c.r - c.g) / ch + 4.0);
    return smoothstep(2.55, 3.0, h) * (1.0 - smoothstep(4.45, 4.9, h)) * smoothstep(0.012, 0.05, ch);
  }
  // 1 near the hue uForgetHue (0..6 on the hexagon: 0 red), with enough chroma; skin (orange, about 0.5) stays out
  float hueness(vec3 c, float hc){
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), ch = mx - mn;
    if (ch < 0.03) return 0.0;
    float h = mx == c.r ? mod((c.g - c.b) / ch, 6.0) : (mx == c.g ? (c.b - c.r) / ch + 2.0 : (c.r - c.g) / ch + 4.0);
    float d = abs(h - hc); d = min(d, 6.0 - d);
    return (1.0 - smoothstep(0.22, 0.42, d)) * smoothstep(0.05, 0.14, ch);
  }
  void main(){
    vec4 src = texture2D(tDiffuse, vUv); vec3 c = src.rgb;
    float z = texture2D(tDepth, vUv).x;
    vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); v /= v.w;
    vec3 p = (uCamW * vec4(v.xyz, 1.0)).xyz;
    bool sky = z > 0.9999995;
    if (sky) { vec3 d = normalize(p - uCam); float t = d.y > 0.003 ? min((uCeil - uCam.y) / d.y, uFar) : uFar; p = uCam + d * t; }
    float dist = length(p - uCentre);
    float L = dot(c, vec3(0.25, 0.6, 0.15));
    vec3 mono = L * uMono;
    float wb = blueness(c);
    float soft = 0.25 + uR * 0.035;
    float inB = uR > 0.0 ? 1.0 - smoothstep(uR - soft, uR, dist) : 0.0;                          // blue is back
    float RA = uR - uLag;
    float inA = RA > 0.0 ? 1.0 - smoothstep(RA - soft * 2.0, RA, dist) : 0.0;                     // everything is back
    float sat = max(inA, inB * wb);
    float sp = uSpillR > 0.0 ? 1.0 - smoothstep(uSpillR * 0.3, uSpillR, length(p - uSpill)) : 0.0;   // blue light from the gap
    sat = max(sat, sp * wb);
    vec3 q = abs((uKeepInv * vec4(p, 1.0)).xyz);
    float box = sky ? 0.0 : step(q.x, 0.5) * step(q.y, 0.5) * step(q.z, 0.5) * uKeep;                // the kept object
    sat = mix(sat, 1.0, box * smoothstep(0.1, 0.45, wb) * (1.0 - inB));   // it keeps its blue paint (not a hand laid on it) until the front crosses it
    sat = mix(sat, 0.0, box * inB);                                        // and is grey after, all of it
    vec3 o = mix(mix(mono, mono * 0.7 + 0.2, box * inB * uKeepLift), c, sat);   // its grey is lifted a little: weathered wood, not black
    if (uR > 0.0) {                                                                               // the band of blue light
      float bw = uBand * (1.0 + uR * 0.03);
      float bk = exp(-pow((dist - uR) / bw, 2.0)) * uGlow * (sky ? 0.8 : 1.0);
      o = mix(o, uBlue * (0.4 + 1.05 * L), clamp(bk * 0.8, 0.0, 1.0));
      o += uBlue * bk * 0.3;
    }
    if (uTipR > 0.0 && !sky) {                                                                    // stained fingertips
      float td = length(p - uTip), tk = 1.0 - smoothstep(uTipR * 0.5, uTipR, td);
      o = mix(o, uBlue * (0.34 + 1.0 * L), tk);
      o += uBlue * 0.3 * exp(-pow((td - uTipR * 0.78) / (uTipR * 0.16 + 0.001), 2.0)) * uTipGlow;   // a bright rim where it is still soaking in
    }
    if (uForgetR > 0.0 && !sky) {                                                                 // a hue taken away
      float fk = 1.0 - smoothstep(uForgetR * 0.8 - 0.3, uForgetR, length(p - uForget));
      o = mix(o, dot(o, vec3(0.25, 0.6, 0.15)) * uMono, fk * hueness(c, uForgetHue));
    }
    gl_FragColor = vec4(mix(c, o, uAmount), src.a);
  }`;

class ColorFrontPass extends Pass {
  constructor(camera, depth, o = {}) {
    super();
    this.camera = camera; this.depth = depth;
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, tDepth: { value: depth }, uInvProj: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() },
        uKeepInv: { value: new THREE.Matrix4().makeScale(0, 0, 0) }, uCam: { value: new THREE.Vector3() }, uCentre: { value: new THREE.Vector3() },
        uTip: { value: new THREE.Vector3() }, uSpill: { value: new THREE.Vector3() }, uBlue: { value: new THREE.Color(o.blue || '#2f7cff') },
        uMono: { value: new THREE.Vector3(1.014, 1.0, 0.972) }, uR: { value: 0 }, uLag: { value: 12 }, uBand: { value: 1.2 }, uGlow: { value: 1 },
        uKeep: { value: 1 }, uKeepLift: { value: 1 }, uTipGlow: { value: 0 }, uTipR: { value: 0 }, uSpillR: { value: 0 }, uForget: { value: new THREE.Vector3() }, uForgetR: { value: 0 }, uForgetHue: { value: 0 }, uCeil: { value: 170 }, uAmount: { value: 1 }, uFar: { value: 9000 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS });
    this.fs = new FullScreenQuad(this.mat);
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms, cam = this.camera;
    u.tDiffuse.value = readBuffer.texture; u.tDepth.value = this.depth;
    u.uInvProj.value.copy(cam.projectionMatrixInverse); u.uCamW.value.copy(cam.matrixWorld); u.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fs.render(renderer);
  }
}

export function installColorFront(ctx, o = {}) {
  const { composer, camera } = ctx;
  if (!ctx.pro) throw new Error('installColorFront needs the pro look (its depth comes from the GTAO pass)');
  const pass = new ColorFrontPass(camera, ctx.pro.gtao.depthTexture, o);
  const i = composer.passes.indexOf(ctx.pro.grade);
  composer.insertPass(pass, i < 0 ? composer.passes.length : i);
  const u = pass.mat.uniforms, inv = new THREE.Matrix4();
  ctx.colorFront = {
    pass,
    set(p = {}) {
      if (p.centre) u.uCentre.value.copy(p.centre);
      u.uR.value = p.R ?? 0; u.uLag.value = p.lag ?? 12; u.uBand.value = p.band ?? 1.2; u.uGlow.value = p.glow ?? 1;
      if (p.keep) { p.keep.updateWorldMatrix(true, false); u.uKeepInv.value.copy(inv.copy(p.keep.matrixWorld).invert()); }
      u.uKeep.value = p.keepOn ?? (p.keep ? 1 : 0);
      if (p.tip) u.uTip.value.copy(p.tip); u.uTipR.value = p.tipR ?? 0; u.uTipGlow.value = p.tipGlow ?? 0;
      if (p.spill) u.uSpill.value.copy(p.spill); u.uSpillR.value = p.spillR ?? 0;
      if (p.forget) u.uForget.value.copy(p.forget); u.uForgetR.value = p.forgetR ?? 0; u.uForgetHue.value = p.forgetHue ?? 0;
      u.uCeil.value = p.ceil ?? 170; u.uAmount.value = p.amount ?? 1;
      if (p.mono) u.uMono.value.set(p.mono[0], p.mono[1], p.mono[2]);
    },
  };
  return ctx.colorFront;
}
