// A cute, furry, rigged cat (ep985 "From Cardboard Box to a Cat Villa"). The sculpt is BlenderKit's "Ragdoll Cat" by Eliska Pantuckova
// (royalty-free: web/assets/models/local/cat985, this PC only); the rig (analytic skin weights), coat, shell fur, eyes, whiskers are ours.
//   await loadCat(); const c = makeCat({ coat: 'ginger' }); scene.add(c.root);
//   c.pose({ t, stand: 0..1, walk: phase, lie: 0..1, crouch: 0..1, yaw, pitch, roll (head), gaze: [x, y], lid: 0..1, slant, pupil, ears, tail, shiver, mouth: 0..1 })
// Native metres: sits 0.53 tall, faces +z, paws at y = 0. The rest pose is the sit.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
let SRC = null;
export const COATS = {
  ginger: { a: '#f29a45', b: '#c8621e', w: '#fff3e2', eye: ['#7fd43a', '#1e5a1a'], stripe: 1, white: 1 },
  grey: { a: '#8f98a6', b: '#3f4652', w: '#f6f4ef', eye: ['#58b8f0', '#12406e'], stripe: 1, white: 1 },
  black: { a: '#33302f', b: '#1c1a1a', w: '#f2eee8', eye: ['#f2c030', '#7a4a08'], stripe: 0.3, white: 0.75 },
  cream: { a: '#ffe2b4', b: '#e8b070', w: '#fffaf0', eye: ['#58b8f0', '#12406e'], stripe: 0.55, white: 1 },
  brown: { a: '#a87848', b: '#4a2e1a', w: '#f4e6d0', eye: ['#a8d83a', '#4a6a12'], stripe: 1, white: 0.9 },
};
// ---- bones: [name, parent, x, y, z] (rest, metres)
const BONES = [['hip', null, 0, 0.06, -0.07], ['chest', 'hip', 0, 0.13, -0.02], ['head', 'chest', 0, 0.22, -0.005], ['earL', 'head', 0.108, 0.41, 0], ['earR', 'head', -0.108, 0.41, 0],
  ['mouth', 'head', 0, 0.286, 0.12], ['fL', 'chest', 0.05, 0.14, 0.03], ['fR', 'chest', -0.05, 0.14, 0.03], ['hL', 'hip', 0.075, 0.1, -0.09], ['hR', 'hip', -0.075, 0.1, -0.09],
  ['t1', 'hip', 0, 0.03, -0.14], ['t2', 't1', 0, 0.065, -0.2], ['t3', 't2', 0, 0.11, -0.205]];
const IDX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
function weights(x, y, z) {
  const ax = Math.abs(x), s = x >= 0 ? 'L' : 'R', w = {};
  const head = sm(0.198, 0.234, y);
  const ear = head * sm(0.395, 0.445, y) * sm(0.05, 0.085, ax);
  const mouth = head * 0.9 * (1 - sm(0.010, 0.026, Math.hypot(x, (y - 0.279) * 1.3))) * sm(0.09, 0.11, z) * (1 - sm(0.287, 0.293, y));
  const body = 1 - head;
  const tail = body * sm(0.146, 0.17, -z) * (1 - sm(0.05, 0.068, ax)) * (1 - sm(0.17, 0.185, y));
  const front = (body - tail) * sm(-0.012, 0.03, z) * (1 - sm(0.1, 0.168, y)) * sm(0.002, 0.02, ax);
  const hind = (body - tail - front) * sm(0.042, 0.068, ax) * sm(0.05, 0.085, -z) * (1 - sm(0.095, 0.15, y));
  const rest = body - tail - front - hind, ch = sm(-0.1, 0.02, z + (y - 0.1) * 0.5);
  w['ear' + s] = ear; w.mouth = mouth; w.head = head - ear - mouth; w['f' + s] = front; w['h' + s] = hind; w.chest = rest * ch; w.hip = rest * (1 - ch);
  const k2 = sm(0.04, 0.085, y), k3 = sm(0.095, 0.13, y); w.t1 = tail * (1 - k2); w.t2 = tail * k2 * (1 - k3); w.t3 = tail * k2 * k3;
  return Object.entries(w).filter((e) => e[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 4);
}
// how long the fur is (metres) at a rest point
function furLen(x, y, z) {
  const ax = Math.abs(x); let f = 0.0085;
  if (y > 0.235) { f = 0.0075; const front = sm(0.02, 0.09, z);
    f *= lerp(1, 0.45, front * (1 - sm(0.37, 0.42, y)));                                    // short on the face
    const eye = Math.hypot((ax - 0.072) / 0.062, (y - 0.345) / 0.06); f *= lerp(1, sm(0.95, 1.35, eye), sm(0.0, 0.03, z));  // none in the eye sockets
    const mo = Math.hypot(x, y - 0.282) / 0.028; f *= lerp(1, sm(0.8, 1.4, mo), sm(0.06, 0.1, z));
    const no = Math.hypot(x, y - 0.319) / 0.02; f *= lerp(1, sm(0.8, 1.5, no), sm(0.08, 0.12, z));
    if (y > 0.4 && ax > 0.06) f = 0.0045; if (ax > 0.14 && y < 0.33) f = 0.011; }
  else { if (z > 0.02 && y > 0.1 && ax < 0.06) f = 0.014; if (z < -0.15) f = 0.016; if (y < 0.05) f = Math.min(f, 0.005); }
  return f;
}
export async function loadCat() {
  const g = await new GLTFLoader().loadAsync('/web/assets/models/local/cat985/cat_plain.glb'); g.scene.updateMatrixWorld(true);
  const P = {}; g.scene.traverse((o) => { if (o.isMesh) { const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); P[o.material.name] = { geo, mat: o.material }; } });
  const geo = P.Body.geo, p = geo.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), fl = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = weights(x, y, z), tot = w.reduce((a, e) => a + e[1], 0); w.forEach(([b, k], j) => { si[i * 4 + j] = IDX[b]; sw[i * 4 + j] = k / tot; }); fl[i] = furLen(x, y, z); }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setAttribute('aFur', new THREE.BufferAttribute(fl, 1));
  SRC = { geo, map: P.Body.mat.map, parts: P }; return SRC;
}
const GLSL = `
  float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 coat(vec3 p, vec3 n, vec3 cA, vec3 cB, vec3 cW, float kS, float kW, vec3 tex){
    float ax = abs(p.x), j = (n3(p*70.)-.5), j2 = (n3(p*220.)-.5);
    vec3 c = cA * (1. + .16*(n3(p*28.)-.5) + .22*j2);
    float st = 0.;
    if (p.y > .23) {                                   // the head: an M on the brow, bars on the cheeks, rings behind
      float brow = smoothstep(.375,.395,p.y) * (1.-smoothstep(.44,.47,p.y)) * smoothstep(-.02,.04,p.z) * (1.-smoothstep(.062,.075,ax));
      st = max(st, brow * smoothstep(.25,.6, cos(p.x*172. + j*1.6)));
      float ck = smoothstep(.1,.125,ax) * smoothstep(-.06,0.,p.z)*(1.-smoothstep(.37,.39,p.y)) * smoothstep(.27,.29,p.y);
      st = max(st, ck * smoothstep(.2,.6, sin(p.y*210. + p.z*70. + j*2.)));
      float bk = (1.-smoothstep(-.05,.0,p.z));
      st = max(st, bk * smoothstep(.1,.55, sin(p.y*115. + ax*35. + j*2.6)) * .85);
    } else {                                           // the body, legs and tail: bands
      float tl = smoothstep(.15,.172,-p.z);
      float b = mix(sin((p.z*1.0 + p.y*.35)*150. + j*2.4), sin((p.y - p.z*.6)*190.), tl);
      if (p.z > -.0 && p.y < .14) b = sin(p.y*190. + j*2.);
      st = smoothstep(.05,.5,b) * .95;
    }
    c = mix(c, cB*(1.+.25*j2), st*kS);
    float w = 0.;                                      // white: muzzle, blaze, chest, belly, socks, the tail's tip
    vec3 q = (p - vec3(0.,.282,.12)) / vec3(.085,.05,.1); w = max(w, 1.-smoothstep(.85,1.05, length(q) + j*.25));
    if (p.y > .23 && p.z > .0) { w = max(w, 1.-smoothstep(.262,.282, p.y + ax*.12 + j*.02)); w = max(w, (1.-smoothstep(.006,.015, ax + j*.008 + max(0.,p.y-.33)*.12)) * (1.-smoothstep(.4,.425,p.y))); }
    if (p.y <= .235 && p.z > -.03) w = max(w, (1.-smoothstep(.045,.062, ax + j*.02)) * smoothstep(.0,.03,p.z) );
    w = max(w, (1.-smoothstep(.05,.062, p.y + j*.02)) * step(-.13,p.z) * step(p.y,.2));
    w = max(w, smoothstep(.15,.172,-p.z) * smoothstep(.112,.13,p.y + j*.02) * step(p.y,.2));
    c = mix(c, cW*(1.+.1*j2), w*kW);
    float bl = 1.-smoothstep(.2,1.,length((vec3(ax,p.y,p.z)-vec3(.088,.293,.1))/vec3(.034,.024,.06))); c = mix(c, vec3(1.,.36,.3), bl*.42);
    float el = (p.y-.4)/.125, ei = smoothstep(.0,.12,el) * (1.-smoothstep(.75,.9,el)) * (1.-smoothstep(.55,.95, abs(ax-.105-.01*el)/(.045*(1.05-el)))) * smoothstep(.1,.4,n.z);
    c = mix(c, vec3(.95,.5,.42), ei*.9);
    float mo = (1.-smoothstep(.017,.024, length(vec2(p.x, (p.y-.2775)*1.15)))) * step(.08,p.z); c = mix(c, mix(tex, vec3(.35,.06,.06), .45*(1.-dot(tex,vec3(.33)))), mo);
    return c;
  }`;
const SHELLS = 14;
function furMaterial(coat, shell, shared) {
  const m = new THREE.MeshStandardMaterial({ roughness: shell === 0 ? 0.95 : 0.8, map: SRC.map, envMapIntensity: 0.8 });
  if (shell > 0) m.alphaToCoverage = true;
  const U = { uShell: { value: shell }, cA: { value: new THREE.Color(coat.a) }, cB: { value: new THREE.Color(coat.b) }, cW: { value: new THREE.Color(coat.w) }, kS: { value: coat.stripe }, kW: { value: coat.white }, uWind: shared.wind, uWet: shared.wet };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFur; uniform float uShell, uWind, uWet; varying vec3 vRest, vRN; varying float vFur;')
      .replace('#include <begin_vertex>', `vRest = position; vRN = normal; vFur = aFur;
        vec3 comb = normalize(normal + vec3(0., -.55, -.25) * uShell);
        vec3 transformed = position + comb * aFur * uShell * (1. - .45*uWet) + vec3(sin(position.y*60. + uWind*5.), 0., 0.) * aFur * uShell * .08;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uShell, kS, kW, uWet; uniform vec3 cA, cB, cW; varying vec3 vRest, vRN; varying float vFur;' + GLSL)
      .replace('#include <map_fragment>', `vec3 tex = texture2D(map, vMapUv).rgb;
        if (uShell > 0.) { if (vFur < .0008) discard; vec3 q = mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6) * vRest * 430. + .6*sin(vRest.yzx*900.); vec3 ip = floor(q), fp = fract(q) - .5; float hh = h31(ip) * .75 + .3; float r = length(fp) / .75; if (uShell > hh * (1.05 - r)) discard; }
        vec3 cc = coat(vRest, normalize(vRN), cA, cB, cW, kS, kW, tex);
        diffuseColor.rgb = cc * mix(mix(.7, 1., smoothstep(.0012,.0002,vFur)), 1.1, uShell) * (1. - .25*uWet);`); };
  m.customProgramCacheKey = () => 'cat985fur';
  return m;
}
function eyeMaterial(coat, side, st) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.7 });
  const U = { uG: st.g[side > 0 ? 0 : 1], uLid: st.lid, uSl: st.slant, uPup: st.pupil, uSide: { value: side }, eA: { value: new THREE.Color(coat.eye[0]) }, eB: { value: new THREE.Color(coat.eye[1]) }, lA: { value: new THREE.Color(coat.a) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', 'vec3 transformed = position; vL = normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec3 uG, eA, eB, lA; uniform float uLid, uSl, uPup, uSide; float gGlow; float gLid;')
      .replace('#include <map_fragment>', `vec3 d = normalize(vL), g = normalize(uG); float a = acos(clamp(dot(d, g), -1., 1.));
        vec3 rx = normalize(cross(vec3(0.,1.,0.), g)), uy = cross(g, rx); vec2 e = vec2(dot(d, rx), dot(d, uy));
        float ang = atan(e.y, e.x); float R = .70;
        vec3 iris = mix(eB, eA, clamp(.5 - e.y*1.0 + .25*smoothstep(uPup, R, a), 0., 1.)); iris *= .85 + .25*sin(ang*38.)*smoothstep(uPup,R,a);
        iris = mix(iris, eB*.35, smoothstep(R-.14, R-.01, a));
        vec3 c = mix(iris, vec3(.97,.96,.93), smoothstep(R-.015, R+.015, a));
        c = mix(vec3(.012,.01,.014), c, smoothstep(uPup-.02, uPup+.02, length(vec2(e.x*1.12, e.y*.95))));
        float h1 = 1.-smoothstep(.15,.175,length(e - vec2(-.21,.25))), h2 = 1.-smoothstep(.065,.08,length(e - vec2(.2,-.2))), h3 = 1.-smoothstep(.035,.05,length(e - vec2(.06,.34)));
        c = mix(c, vec3(1.), max(h1, max(h2*.85, h3*.8)));
        float cut = mix(.80, -.50, uLid) + uSl * uSide * d.x * .7; float shut = smoothstep(.93,.99,uLid); gLid = max(shut, smoothstep(cut-.012, cut+.012, d.y));
        float shade = smoothstep(cut-.28, cut, d.y); c *= 1. - .42*shade;
        gGlow = max(h1, h2*.8) * (1.-gLid);
        c = mix(c, lA*(.94+.1*sin(d.x*120.)*sin(d.y*90.)), gLid); c = mix(c, vec3(.05,.025,.02), smoothstep(.075,.035,abs(d.y-cut)) * smoothstep(.02,.2,uLid) * (1.-shut)); c = mix(c, vec3(.07,.03,.02), shut * smoothstep(.06,.03,abs(e.y + .34 - .75*e.x*e.x)) * (1.-smoothstep(.5,.56,abs(e.x))));
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .9, gLid);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(.65)*gGlow + diffuseColor.rgb * .10 * (1.-gLid);'); };
  m.customProgramCacheKey = () => 'cat985eye'; return m;
}
export function makeCat({ coat = 'ginger', shells = SHELLS, collar = null } = {}) {
  const C = COATS[coat], root = new THREE.Group(), B = {}, list = [];
  for (const [n, par, x, y, z] of BONES) { const b = new THREE.Bone(); b.name = n; const q = par ? BONES[IDX[par]] : [0, 0, 0, 0, 0]; b.position.set(x - q[2], y - q[3], z - q[4]); b.userData.r = b.position.clone(); (par ? B[par] : root).add(b); B[n] = b; list.push(b); }
  root.updateMatrixWorld(true); const skel = new THREE.Skeleton(list);
  const shared = { wind: { value: 0 }, wet: { value: 0 } };
  const fur = [];
  for (let i = 0; i <= shells; i++) { const m = new THREE.SkinnedMesh(SRC.geo, furMaterial(C, i / shells, shared)); m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; if (i) m.userData.noAO = true; root.add(m); fur.push(m); }
  const to = (bone, mesh, r) => { const b = BONES[IDX[bone]]; mesh.geometry = mesh.geometry.clone().translate(-b[2], -b[3], -b[4]); B[bone].add(mesh); return mesh; };
  // the eyes
  const E = { g: [{ value: v3(0.41, 0.11, 0.91) }, { value: v3(-0.41, 0.11, 0.91) }], lid: { value: 0 }, slant: { value: 0 }, pupil: { value: 0.36 } };
  for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0738, 48, 32), eyeMaterial(C, s, E)); m.position.set(s * 0.0425, 0.334 - 0.22, 0.0685 + 0.005); B.head.add(m); m.userData.noAO = true; }
  // lashes, nose, tongue; whiskers; a collar
  const dark = new THREE.MeshStandardMaterial({ color: '#2a1710', roughness: 0.7 }), pink = new THREE.MeshPhysicalMaterial({ color: '#f07a78', roughness: 0.35, clearcoat: 0.6 });
  const lash = to('head', new THREE.Mesh(SRC.parts.Lashes.geo, dark)); to('head', new THREE.Mesh(SRC.parts.Muzzle.geo, pink)).scale.setScalar(1);
  to('mouth', new THREE.Mesh(SRC.parts.Tongue.geo, pink));
  const wm = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.4, emissive: '#fff4e0', emissiveIntensity: 0.25 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const a = v3(s * 0.04, 0.296 - i * 0.009 - 0.22, 0.142 - 0.005 * i + 0.005), b = v3(s * 0.11, 0.306 - i * 0.02 - 0.22, 0.15), c2 = v3(s * 0.185, 0.302 - i * 0.034 - 0.22, 0.115);
    const tg = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c2), 14, 0.0011, 5); const p = tg.attributes.position; for (let k = 0; k < p.count; k++) { /* taper */ const u = Math.floor(k / 6) / 14, cp = new THREE.QuadraticBezierCurve3(a, b, c2).getPoint(u); p.setXYZ(k, lerp(cp.x, p.getX(k), 1 - 0.85 * u), lerp(cp.y, p.getY(k), 1 - 0.85 * u), lerp(cp.z, p.getZ(k), 1 - 0.85 * u)); }
    const m = new THREE.Mesh(tg, wm); m.userData.noAO = true; B.head.add(m); }
  let collarG = null;
  if (collar) { const b = BONES[IDX.chest]; collarG = new THREE.Group(); collarG.position.set(0, 0.2 - b[3], -b[4] + 0.004); B.chest.add(collarG);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.0085, 12, 48), new THREE.MeshStandardMaterial({ color: collar, roughness: 0.5 })); band.rotation.x = Math.PI / 2; band.scale.set(1, 1.02, 1.3); collarG.add(band);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.018, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 0.9, roughness: 0.25 })); bell.position.set(0, -0.018, 0.092); collarG.add(bell); }
  root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.castShadow = false; });
  function pose(o = {}) {
    const { t = 0, stand = 0, walk = 0, lie = 0, crouch = 0, yaw = 0, pitch = 0, roll = 0, gaze = [0, 0], lid = 0, slant = 0, pupil = 0.4, ears = 0, tail = 1, shiver = 0, mouth = 1, wet = 0, breathe = 1, sq = 1, gait = 1, ph = 0 } = o;
    for (const b of list) { b.position.copy(b.userData.r); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); }
    const br = Math.sin(t * 2.6 + ph) * 0.012 * breathe, sh = shiver * Math.sin(t * 75 + ph) * 0.0035;
    // sit -> stand: the body tips forward, the rump lifts, the haunches reach down; lie: tips forward and down
    const a = stand * 0.62 + lie * 0.5;
    B.hip.rotation.x = a; B.hip.position.y += stand * (0.05 + Math.abs(Math.sin(walk)) * 0.012 * gait) - lie * 0.018; B.hip.position.z -= stand * 0.02;
    B.hip.rotation.z = stand * Math.sin(walk) * 0.05 * gait; B.hip.rotation.y = stand * Math.sin(walk) * 0.06 * gait;
    B.chest.scale.setScalar(1 + br); B.hip.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    B.hip.position.y -= crouch * 0.012; B.chest.rotation.x = crouch * 0.25; B.head.position.y -= crouch * 0.045; B.hip.position.x += sh;
    B.head.rotation.set(pitch - a - crouch * 0.12, yaw, roll - B.hip.rotation.z * 0.8, 'YXZ'); B.head.position.x += sh * 1.5; B.head.position.y -= br * 0.2 * 0.0; B.head.position.z += lie * 0.012;
    const sw = (k) => Math.sin(walk + k);
    for (const [n, s, k] of [['fL', 1, 0], ['fR', -1, Math.PI]]) { const b = B[n]; b.rotation.x = -a + stand * sw(k) * 0.5 * gait - lie * 1.15; b.position.y += stand * Math.max(0, -Math.cos(walk + k)) * 0.02 * gait; b.scale.y = 1 + stand * 0.12; }
    for (const [n, s, k] of [['hL', 1, Math.PI], ['hR', -1, 0]]) { const b = B[n]; b.rotation.x = -a + stand * sw(k) * 0.5 * gait; b.position.y += stand * Math.max(0, -Math.cos(walk + k)) * 0.02 * gait; b.scale.y = 1 + stand * 0.62; b.scale.z = 1 - stand * 0.1; }
    const ts = Math.sin(t * 2.1 + ph) * tail;
    B.t1.rotation.set(-a * 0.2 + stand * 0.2, ts * 0.12, ts * 0.22); B.t2.rotation.set(stand * 0.25, 0, ts * 0.28); B.t3.rotation.set(Math.sin(t * 2.1 + ph - 0.8) * 0.12 * tail, 0, Math.sin(t * 2.1 + ph - 0.7) * 0.32 * tail);
    if (stand) { B.t2.scale.y = 1 + 0.9 * stand; B.t3.scale.y = 1 + 0.5 * stand; }
    const tw = Math.max(0, Math.sin(t * 1.7 + ph * 3) - 0.94) * 6;                  // an ear twitch now and then
    B.earL.rotation.set(-ears * 0.35, 0, -ears * 0.75 - tw * 0.25); B.earR.rotation.set(-ears * 0.35, 0, ears * 0.75);
    B.mouth.scale.y = lerp(0.12, 1, mouth);
    const bl = (() => { const c = (t * 0.31 + ph * 0.37) % 1; return c < 0.035 ? Math.sin(c / 0.035 * Math.PI) : 0; })();
    E.lid.value = Math.max(lid, o.noBlink ? 0 : bl); lash.visible = lid < 0.95; E.slant.value = slant; E.pupil.value = pupil;
    for (const i of [0, 1]) { const s = i ? -1 : 1; E.g[i].value.set(s * 0.36 + gaze[0] * 0.45, 0.10 + gaze[1] * 0.4, 0.92); }
    shared.wind.value = t; shared.wet.value = wet;
  }
  pose();
  return { root, B, pose, fur, E, collar: collarG };
}
