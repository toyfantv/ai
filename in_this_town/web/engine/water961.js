// ep961: the pool's water (a cutaway pool: the cut face at z = 0 shows the water's section like an aquarium).
// Opaque shading, so nothing blends or ghosts: each frame the scene without the water is drawn to a colour + depth target, and mirrored
// about the water line to a reflection target; the surface, the section, the streams, crowns and drops shade from those two.
//   surface  waves + ripple rings (with wall bounces), refraction, depth colour (Beer-Lambert), caustics on what's under it, planar
//            reflection by Fresnel, warm sun glitter, foam where anything pierces it and where it's churned, algae patches
//   section  the same water seen from the side, with light shafts through it and a bright meniscus
//   glass    drops, crowns and pours that refract what's behind them
// Everything is a pure function of t.
import * as THREE from 'three';
import { v3, rng, clamp, smooth } from './core.js';

const NE = 14;
const COMMON = /* glsl */`
uniform sampler2D tScene, tDepth, tRefl; uniform mat4 uInvVP, uReflM; uniform vec2 uRes; uniform vec3 uCam, uSun, uSunCol, uAbs, uScat, uSky;
uniform float uT, uL, uAmp, uCaus, uAlgae, uRay, uLed, uDens; uniform vec4 uEv[${NE}]; uniform vec3 uBox; uniform vec3 uLedCol; uniform vec3 uLedP[4];
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p)*.5 + vn(p*2.03+7.1)*.25 + vn(p*4.1+3.7)*.125 + vn(p*8.2)*.0625; }
float ring(vec2 p, vec2 c, float a, float amp){ float r = length(p - c), d = r - 5.2 * a; return amp * exp(-a*1.0) * exp(-d*d*.3) * cos(d*2.4) / (1. + .13*r); }
float hgt(vec2 p){
  float t = uT, h = 0.;
  h += sin(dot(p, vec2(.62,.35)) + t*1.7)*.30 + sin(dot(p, vec2(-.48,.82)) + t*2.1)*.24 + sin(dot(p, vec2(1.3,-.9)) - t*2.8)*.13 + sin(dot(p, vec2(-1.9,-1.2)) + t*3.4)*.08 + sin(dot(p, vec2(2.6,1.9)) - t*4.1)*.05;
  h *= uAmp;
  for (int i = 0; i < ${NE}; i++) { vec4 e = uEv[i]; float a = t - e.z; if (a <= 0. || a > 4.5 || e.w == 0.) continue;
    h += ring(p, e.xy, a, e.w) + .7*ring(p, vec2(2.*uBox.x - e.x, e.y), a, e.w) + .7*ring(p, vec2(2.*uBox.y - e.x, e.y), a, e.w) + .7*ring(p, vec2(e.x, 2.*uBox.z - e.y), a, e.w); }
  return h;
}
float caust(vec2 q){ float s = 0.; for (int k = 0; k < 2; k++) { vec2 p = mod(q*(k==0?.42:.31) + float(k)*2.1, 6.2831853) - 250.; vec2 i = p; float c = 1., it = .005, tt0 = uT*(k==0?.75:.6) + 23.;
    for (int n = 0; n < 4; n++) { float tt = tt0 * (1. - 3.5/float(n+1)); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); c += 1./length(vec2(p.x/(sin(i.x+tt)/it), p.y/(cos(i.y+tt)/it))); }
    c /= 4.; c = 1.17 - pow(c, 1.4); s += clamp(pow(abs(c), 8.), 0., 1.4); } return s*.6; }
vec3 wpos(vec2 uv){ vec4 c = uInvVP * vec4(uv*2.-1., texture2D(tDepth, uv).r*2.-1., 1.); return c.xyz / c.w; }
// what lies behind the water at P, seen through "thick" of it
vec3 through(vec3 col, vec3 P, float thick){
  float dp = max(0., uL - P.y); vec2 cp = P.xz + uSun.xz/max(uSun.y,.25)*dp;
  float c = caust(cp) * smoothstep(0., .5, dp);
  col *= 1. + uSunCol * c * uCaus;
  float led = 0.; for (int i = 0; i < 4; i++) led += exp(-distance(P, uLedP[i])*.22);
  col += uLedCol * led * uLed * (.35 + .65*c) * .4;
  vec3 tr = exp(-uAbs * (thick + dp*.4));
  return col*tr + (uScat + uLedCol*uLed*.16) * (1. - exp(-uDens*thick));
}
`;
const SURF_V = `varying vec3 vW; ${COMMON}
void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.y = uL + hgt(w.xz); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SURF_F = `varying vec3 vW; ${COMMON}
void main(){
  vec2 suv = gl_FragCoord.xy / uRes; vec3 V = normalize(vW - uCam); float e = .06, dist = distance(vW, uCam);
  float h0 = hgt(vW.xz); vec2 g = vec2(hgt(vW.xz + vec2(e,0.)) - h0, hgt(vW.xz + vec2(0.,e)) - h0) / e;
  vec2 mp = vW.xz*2.3 + vec2(uT*.7, -uT*.5), mq = vW.xz*4.7 - vec2(uT*.9, uT*.6); float me = .05, k = .55*uAmp/.12/(1.+dist*.02);
  g += k*.16*vec2(vn(mp+vec2(me,0.))-vn(mp-vec2(me,0.)), vn(mp+vec2(0.,me))-vn(mp-vec2(0.,me)))/me*.5;
  g += k*.07*vec2(vn(mq+vec2(me,0.))-vn(mq-vec2(me,0.)), vn(mq+vec2(0.,me))-vn(mq-vec2(0.,me)))/me*.5;
  vec3 n = normalize(vec3(-g.x, 1., -g.y)); bool under = V.y > 0.; if (under) n = -n;
  vec3 P0 = wpos(suv); float th0 = distance(vW, P0);
  vec2 off = (viewMatrix * vec4(n.x, 0., n.z, 0.)).xy * .22 * clamp(th0*.14, 0., 1.) * clamp(14./dist, .25, 1.2);
  vec2 uv2 = clamp(suv + off, .002, .998); vec3 P = wpos(uv2);
  if (P.y > uL + .05 || P.z > .02 || dot(P - uCam, V) < dot(vW - uCam, V)) { uv2 = suv; P = P0; }
  float thick = distance(vW, P);
  vec3 col = through(texture2D(tScene, uv2).rgb, P, thick);
  if (under) { gl_FragColor = vec4(mix(col, uScat*2. , .45), 1.); return; }
  float F = .02 + .98*pow(1. - max(dot(n, -V), 0.), 5.); F = min(F*.95, .7);
  vec4 rp = uReflM * vec4(vW, 1.); vec2 ruv = rp.xy/rp.w + n.xz*vec2(.16,.22)*clamp(20./dist,.3,1.); vec3 refl = texture2D(tRefl, clamp(ruv, .003, .997)).rgb;
  col = mix(col, refl, F*(1.-uAlgae*.5));
  vec3 H = normalize(uSun - V); float nh = max(dot(n, H), 0.);
  col += uSunCol * (pow(nh, 900.)*9. + pow(nh, 120.)*.35);
  // foam: where something pierces the surface, along the walls, and where it has been churned
  float lace = fbm(vW.xz*3.2 + g*2. + vec2(uT*.25, -uT*.18)), cells = abs(vn(vW.xz*2.4 + uT*.2)*2.-1.);
  float foam = (1. - smoothstep(.05, .5 + lace*.5, th0)) * smoothstep(.22, .6, lace + .2) * .85;
  for (int i = 0; i < ${NE}; i++) { vec4 ev = uEv[i]; float a = uT - ev.z; if (a <= 0. || a > 3.2 || abs(ev.w) < .1) continue; float r = distance(vW.xz, ev.xy), R = (1.2 + 3.2*sqrt(a))*min(1.5, abs(ev.w)*2.2);
    foam += (1. - smoothstep(R*.55, R, r + cells*.8)) * smoothstep(.2 + a*.16, .5 + a*.16, lace + .12*cells) * exp(-a*.55) * .95; }
  foam = clamp(foam, 0., .92);
  col = mix(col, (uSunCol*.28 + uSky*.35 + uLedCol*uLed*.3), foam*(1.-.6*uAlgae));
  if (uAlgae > 0.) { float al = fbm(vW.xz*.55 + 3.), pt = smoothstep(.62 - .2*uAlgae, .66 - .2*uAlgae, al); col = mix(col, vec3(.16,.26,.035)*(.7+.9*lace)*(uSunCol*.3+.4), pt*uAlgae*.92); }
  gl_FragColor = vec4(col, 1.);
}`;
const FACE_V = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FACE_F = `varying vec3 vW; ${COMMON}
void main(){
  float top = uL + hgt(vec2(vW.x, 0.)), d = top - vW.y; if (d < 0.) discard;
  vec2 suv = gl_FragCoord.xy / uRes; vec3 V = normalize(vW - uCam);
  vec3 P0 = wpos(suv); float th0 = distance(vW, P0);
  vec2 q = vW.xy*.9 + vec2(uT*.35, uT*.5); vec2 off = (vec2(vn(q), vn(q+9.3)) - .5) * .011 * clamp(th0*.15, 0., 1.);
  vec2 uv2 = clamp(suv + off, .002, .998); vec3 P = wpos(uv2); if (P.z > .02 || P.y > uL) { uv2 = suv; P = P0; }
  float thick = distance(vW, P); float tir = 0.;
  if (V.y > .001) { float ts = d / V.y; if (ts < thick) { thick = ts; tir = 1.; P = vW + V*ts; } }
  vec3 base = texture2D(tScene, uv2).rgb;
  if (tir > .5) { vec2 m = P.xz*1.2; base = uScat*1.6 + uSunCol*.10*vn(m + uT) + uSky*.12*vn(m*2.1 - uT*1.3); }
  vec3 col = through(base, P, thick);
  // light shafts, from the caustics carried down the sun's direction
  float g = 0.; for (int i = 0; i < 6; i++) { vec3 s = vW + V*min(thick, 16.)*(float(i)+.5)/6.; float dp = max(0., uL - s.y); g += caust((s.xz + uSun.xz/max(uSun.y,.25)*dp)*.55) * exp(-dp*.2); }
  col += (uSunCol*.6+uLedCol*uLed) * g/6. * uRay;
  col += (uSky*.5 + uSunCol*.35 + uLedCol*uLed*.4) * (smoothstep(.16, .02, d)*.55 + smoothstep(1.2, 0., d)*.07);
  gl_FragColor = vec4(col, 1.);
}`;
const GLASS_V = `varying vec3 vN, vW2; varying float vF; attribute float foam;
void main(){ mat4 im = mat4(1.);
#ifdef USE_INSTANCING
  im = instanceMatrix;
#endif
  vec4 w = modelMatrix * im * vec4(position, 1.); vW2 = w.xyz; vF = foam; vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(im) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLASS_F = `varying vec3 vN, vW2; varying float vF; ${COMMON} uniform float uWhite;
void main(){ vec2 suv = gl_FragCoord.xy/uRes; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 V = normalize(vW2 - uCam);
  float n2 = vn(vW2.xy*3.1 + vec2(0., uT*9.)) + vn(vW2.zy*5.3 + vec2(0., uT*13.)); n = normalize(n + vec3(n2-1., 0., 0.)*.25);
  vec3 col = texture2D(tScene, clamp(suv - n.xy*.028, .002, .998)).rgb * vec3(.80,.95,1.);
  float f = pow(1. - abs(n.z), 2.5); col += uSky*(.10 + .55*f); vec3 sv = normalize(mat3(viewMatrix)*uSun); col += uSunCol*(pow(max(dot(n, normalize(sv + vec3(0,0,1))), 0.), 70.)*2.2 + .05);
  col += uLedCol*uLed*.5;
  col = mix(col, uSunCol*.24 + uSky*.42 + uLedCol*uLed*.6, clamp(uWhite + vF*.8*(.6+.4*n2), 0., .9));
  gl_FragColor = vec4(col, 1.); }`;

export function makeWater(ctx, o) {
  const { renderer, scene, camera } = ctx, pr = window.devicePixelRatio, RW = Math.round(1080 * pr), RH = Math.round(1920 * pr);
  const rt = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  rt.depthTexture = new THREE.DepthTexture(RW, RH, THREE.UnsignedIntType);
  const rr = new THREE.WebGLRenderTarget(RW >> 1, RH >> 1, { type: THREE.HalfFloatType, samples: 4 });
  const U = { tScene: { value: rt.texture }, tDepth: { value: rt.depthTexture }, tRefl: { value: rr.texture }, uInvVP: { value: new THREE.Matrix4() }, uReflM: { value: new THREE.Matrix4() },
    uRes: { value: new THREE.Vector2(RW, RH) }, uCam: { value: v3(0, 0, 0) }, uSun: { value: v3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 0.9, 0.7) }, uAbs: { value: v3(0.1, 0.03, 0.02) }, uScat: { value: v3(0, 0.1, 0.15) }, uSky: { value: new THREE.Color(0.6, 0.8, 1) },
    uT: { value: 0 }, uL: { value: -1 }, uAmp: { value: 0.12 }, uCaus: { value: 1 }, uAlgae: { value: 0 }, uRay: { value: 0.3 }, uLed: { value: 0 }, uDens: { value: 0.1 }, uLedCol: { value: new THREE.Color(0.5, 0.95, 1) },
    uLedP: { value: o.leds }, uBox: { value: v3(o.x0, o.x1, o.zb) }, uEv: { value: Array.from({ length: NE }, () => new THREE.Vector4(0, 0, 1e6, 0)) } };
  const sm = (vs, fs, ex = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...ex }, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide });
  const grp = new THREE.Group(); scene.add(grp);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 150, 80).rotateX(-Math.PI / 2).translate(0.5, 0, -0.5), sm(SURF_V, SURF_F)); surf.frustumCulled = false;
  const face = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(o.profile.map((p) => new THREE.Vector2(p[0], p[1])))), sm(FACE_V, FACE_F)); face.position.z = 0.015;
  const glass = (white) => sm(GLASS_V, GLASS_F, { uWhite: { value: white } });
  const withFoam = (g, f = 0) => { g.setAttribute('foam', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(f), 1)); return g; };
  grp.add(surf, face);
  // drops
  const ND = 2600, drops = new THREE.InstancedMesh(withFoam(new THREE.SphereGeometry(0.13, 10, 8)), glass(0.22), ND); drops.frustumCulled = false; drops.count = 0; grp.add(drops);
  // crowns
  const CT = 64, CR = 8, crown = () => { const g = new THREE.CylinderGeometry(1, 1, 1, CT, CR, true); withFoam(g); const m = new THREE.Mesh(g, glass(0.42)); m.frustumCulled = false; m.visible = false; grp.add(m); return m; };
  const crowns = Array.from({ length: 6 }, crown);
  // streams
  const streams = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(withFoam(new THREE.CylinderGeometry(1, 1, 1, 18, 60, true)), glass(0.12)); m.frustumCulled = false; m.visible = false; grp.add(m); return m; });
  for (const m of grp.children) { m.userData.noAO = true; m.castShadow = false; m.receiveShadow = false; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v3(), P = v3(), UP = v3(0, 1, 0), cam2 = new THREE.PerspectiveCamera(), clip = new THREE.Plane(v3(0, 1, 0), 0);
  const W = { U, grp, surf, face, full: o.full,
    // ev: [{x,z,t0,amp}]  list: [{t0,at,n,speed,up,size,crown}]  str: [{from,vel,r,yEnd,t0,t1}]
    set(t, { level, ev = [], list = [], str = [], show = true }) {
      U.uT.value = t; U.uL.value = level; grp.visible = true; surf.visible = face.visible = show;
      const xl = o.xAt(level); surf.position.set(xl, 0, 0); surf.scale.set(o.x1 - xl, 1, -o.zb);
      const live = ev.filter((e) => t - e.t0 > 0 && t - e.t0 < 4.5).sort((a, b) => b.t0 - a.t0);
      U.uEv.value.forEach((e, i) => { const s = live[i]; if (s) e.set(s.x, s.z, s.t0, s.amp); else e.set(0, 0, 1e6, 0); });
      let k = 0, c = 0;
      for (const s of list) { const a = t - s.t0; if (a < 0 || a > 1.25) continue; const R = rng(Math.round(s.t0 * 997) + 13);
        for (let i = 0; i < (s.n ?? 40) && k < ND; i++) { const th = R() * 6.283, sp = (s.speed ?? 5) * (0.3 + R()), up = (s.up ?? 12) * (0.35 + R() * 0.8), sz = (s.size ?? 1) * (0.3 + R() * R() * 1.5), a2 = a - R() * 0.05; if (a2 < 0) continue;
          P.set(s.at.x + Math.cos(th) * sp * a2, s.at.y + up * a2 - 18 * a2 * a2, s.at.z + Math.sin(th) * sp * a2); if (P.y < s.at.y - 0.3 || P.z > 3) continue;
          const vy = up - 36 * a2, st = 1 + Math.min(1.5, Math.abs(vy) * 0.05); Q.setFromUnitVectors(UP, S.set(Math.cos(th) * sp, vy, Math.sin(th) * sp).normalize()); S.set(sz / Math.sqrt(st), sz * st, sz / Math.sqrt(st)); M.compose(P, Q, S); drops.setMatrixAt(k++, M); }
        if (s.crown && a < 0.85 && c < crowns.length) { const m = crowns[c++], pa = m.geometry.attributes.position, fa = m.geometry.attributes.foam, z = s.crown, hh = z * 2.3 * Math.sin(Math.PI * Math.pow(a / 0.85, 0.75)), r0 = z * (0.35 + 1.5 * Math.sqrt(a)); m.visible = true; m.position.copy(s.at).setY(s.at.y - 0.12);
          for (let i = 0; i < pa.count; i++) { const col = i % (CT + 1), row = Math.floor(i / (CT + 1)), v = 1 - row / CR, th = col / CT * 6.2832, j = 0.62 + 0.38 * Math.sin(th * 5 + s.t0) * Math.sin(th * 3 - s.t0 * 2) + 0.28 * Math.max(0, Math.sin(th * 11 + s.t0 * 7)), rr2 = r0 * (1 + 0.75 * v * v) + 0.1 * Math.sin(th * 13) * v;
            pa.setXYZ(i, Math.cos(th) * rr2, hh * j * v, Math.sin(th) * rr2); fa.setX(i, smooth(0.35, 1, v) * 0.8 + a * 0.5); }
          pa.needsUpdate = fa.needsUpdate = true; m.geometry.computeVertexNormals(); } }
      for (; c < crowns.length; c++) crowns[c].visible = false;
      drops.count = k; drops.instanceMatrix.needsUpdate = true;
      streams.forEach((m, si) => { const s = str[si]; m.visible = !!s; if (!s) return; const pa = m.geometry.attributes.position, fa = m.geometry.attributes.foam, G = 36, disc = s.vel.y * s.vel.y + 2 * G * Math.max(0.01, s.from.y - s.yEnd), T = (s.vel.y + Math.sqrt(disc)) / G;
        const head = s.t0 != null ? clamp((t - s.t0) / T) : 1, tail = s.t1 != null ? clamp((t - s.t1) / T) : 0; if (tail >= head) { m.visible = false; return; }
        for (let i = 0; i < pa.count; i++) { const col = i % 19, row = Math.floor(i / 19), u = tail + (head - tail) * (row / 60), q = u * T, th = col / 18 * 6.2832, vy = s.vel.y - G * q, L = Math.hypot(s.vel.x, vy, s.vel.z), nx = s.vel.x / L, ny = vy / L, nz = s.vel.z / L;
          const ax = v3(nx, ny, nz), b1 = Math.abs(ny) > 0.95 ? v3(1, 0, 0) : v3(0, 1, 0); const e1 = b1.cross(ax).normalize(), e2 = ax.clone().cross(e1), r = s.r * (1 + 0.18 * Math.sin(th * 3 + q * 9 - t * 24) + 0.14 * Math.sin(th * 2 - q * 17 + t * 31)) * (1 - 0.25 * u + 0.35 * u * u);
          pa.setXYZ(i, s.from.x + s.vel.x * q + (e1.x * Math.cos(th) + e2.x * Math.sin(th)) * r, s.from.y + s.vel.y * q - 0.5 * G * q * q + (e1.y * Math.cos(th) + e2.y * Math.sin(th)) * r, s.from.z + s.vel.z * q + (e1.z * Math.cos(th) + e2.z * Math.sin(th)) * r); fa.setX(i, 0.1 + 0.6 * u); }
        pa.needsUpdate = fa.needsUpdate = true; m.geometry.computeVertexNormals(); });
    },
    // the two extra passes; call right before the frame, with the camera already placed (sh: the shot)
    pre(hide = []) {
      camera.updateMatrixWorld(); U.uCam.value.copy(camera.position);
      U.uInvVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      grp.visible = false; const vis = hide.map((h) => h.visible); hide.forEach((h) => { h.visible = false; });
      const tm = renderer.toneMapping, old = renderer.getRenderTarget(); renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      if (surf.visible) { const L = U.uL.value; cam2.copy(camera, false); const f = camera.getWorldDirection(v3()), up = v3(0, 1, 0).applyQuaternion(camera.quaternion);
        cam2.position.copy(camera.position); cam2.position.y = 2 * L - camera.position.y; cam2.up.set(up.x, -up.y, up.z); cam2.lookAt(cam2.position.x + f.x, cam2.position.y - f.y, cam2.position.z + f.z); cam2.updateMatrixWorld(); cam2.projectionMatrix.copy(camera.projectionMatrix); cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert();
        U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);
        clip.constant = -L; renderer.clippingPlanes = [clip]; const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(rr); renderer.clear(); renderer.render(scene, cam2); renderer.clippingPlanes = []; renderer.shadowMap.autoUpdate = au; }
      renderer.setRenderTarget(old); renderer.toneMapping = tm; grp.visible = true; hide.forEach((h, i) => { h.visible = vis[i]; });
    } };
  return W;
}
