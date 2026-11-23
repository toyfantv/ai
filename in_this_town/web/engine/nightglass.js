// The night window (Episode 401, RULE-001): a pane that mirrors the lit room over the dark sea behind it, and the sea and
// sky themselves as Ponlai plates at infinity.
//
//   const sky = seaSky(scene, [{ tex, yaw, pitch, fov, aspect }, ...], { gain });   // plates sampled by view direction
//   const glass = nightGlass(ctx, { x0, x1, y0, y1, z });                             // the pane, facing +z (the room)
//   per frame:  pose the room AS THE REFLECTION;  glass.capture(pos, look, fov, [things to hide], solid);
//   `solid` (0..1): how much whoever is on layer 1 (the figure) blocks the sea behind the pane. A reflection only adds light, so a
//   dark sleeve vanishes against moonlit water; a second pass of the figure alone is a mask that dims the sea behind it.
//               pose the room as it really is;    frame(ctx, t, { pos, look, fov }, { steady: true });
//
// The reflection is a real mirror pass (the room rendered from the camera's mirror image behind the glass, projected back
// onto the pane), so its light, shadows and props are exact. What makes it a character is that the room may be posed
// differently for that pass: the reflection is the same rig a beat late, and then doing something else.
import * as THREE from 'three';

// ---- plates at infinity ----
// yaw: degrees from north (-z) toward east (+x); pitch: degrees above the horizon; fov: vertical degrees; aspect: w / h.
// A plate's sea and sky are far away, so they are sampled by direction alone: the horizon sits at the camera's eye level
// from anywhere in the set, and a cut or a push never slides them.
const MAXP = 6;
export function seaSky(scene, plates, o = {}) {
  const basis = (p) => {
    const y = THREE.MathUtils.degToRad(p.yaw || 0), e = THREE.MathUtils.degToRad(p.pitch || 0);
    const f = new THREE.Vector3(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e));
    const r = new THREE.Vector3(Math.cos(y), 0, Math.sin(y)), u = new THREE.Vector3().crossVectors(r, f);
    return new THREE.Matrix3().set(r.x, r.y, r.z, u.x, u.y, u.z, f.x, f.y, f.z);   // rows: world -> plate (right, up, forward)
  };
  const tans = (p) => { const ty = Math.tan(THREE.MathUtils.degToRad(p.fov) / 2); return new THREE.Vector2(ty * p.aspect, ty); };
  const blank = new THREE.DataTexture(new Uint8Array([8, 12, 24, 255]), 1, 1); blank.needsUpdate = true;
  const U = { n: { value: 0 }, tex: { value: [] }, M: { value: [] }, tn: { value: [] }, g: { value: [] }, gain: { value: o.gain ?? 1 },
    time: { value: 0 }, twinkle: { value: o.twinkle ?? 0 }, sea: { value: new THREE.Color(o.sea || '#0a1426') }, sky: { value: new THREE.Color(o.sky || '#0d1630') } };
  for (let i = 0; i < MAXP; i++) { U.tex.value.push(blank); U.M.value.push(new THREE.Matrix3()); U.tn.value.push(new THREE.Vector2(1, 1)); U.g.value.push(0); }
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform int n; uniform sampler2D tex[${MAXP}]; uniform mat3 M[${MAXP}]; uniform vec2 tn[${MAXP}]; uniform float g[${MAXP}];
      uniform float gain, time, twinkle; uniform vec3 sea, sky;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      vec4 plate(sampler2D t, mat3 m, vec2 tg, float gi, vec3 dir){
        vec3 q = m * dir; if (q.z <= 0.001 || gi <= 0.0) return vec4(0.0);
        vec2 uv = vec2(q.x / q.z / tg.x, q.y / q.z / tg.y) * 0.5 + 0.5;
        vec2 e = min(uv, 1.0 - uv); float w = smoothstep(0.0, 0.06, e.x) * smoothstep(0.0, 0.03, e.y);
        if (w <= 0.0) return vec4(0.0);
        return vec4(texture2D(t, clamp(uv, 0.001, 0.999)).rgb * gi, 1.0) * w; }
      void main(){
        vec3 dir = normalize(d); vec4 a = vec4(0.0);
        ${Array.from({ length: MAXP }, (_, i) => `if (n > ${i}) a += plate(tex[${i}], M[${i}], tn[${i}], g[${i}], dir);`).join('\n        ')}
        vec3 far = mix(sea, sky, smoothstep(-0.02, 0.03, dir.y));
        vec3 c = a.a > 0.0 ? mix(far, a.rgb / a.a, min(a.a, 1.0)) : far;
        // a still plate's moon path glitters: the bright specks on the water breathe (nothing above the horizon moves)
        if (twinkle > 0.0 && dir.y < 0.0) { float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
          vec2 p = dir.xz / max(-dir.y, 0.03) * 9.0;                        // where the ray meets the water, in camera heights: specks, not streaks
          float s = vn(p + vec2(time * 0.9, time * 0.35)) * vn(p * 0.47 - vec2(time * 0.6, 0.0));
          c *= mix(1.0, 0.55 + 2.2 * s, twinkle * smoothstep(0.035, 0.22, L) * smoothstep(0.01, 0.09, -dir.y)); }
        gl_FragColor = vec4(c * gain, 1.0); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m);
  mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.userData.noAO = true; mesh.castShadow = false;
  scene.add(mesh);
  mesh.setPlate = (i, p) => { U.tex.value[i] = p.tex; U.M.value[i] = basis(p); U.tn.value[i] = tans(p); U.g.value[i] = p.gain ?? 1; U.n.value = Math.max(U.n.value, i + 1); };
  mesh.setTex = (i, tex) => { U.tex.value[i] = tex; };
  mesh.setGain = (i, g) => { U.g.value[i] = g; };
  mesh.U = U;
  plates.forEach((p, i) => mesh.setPlate(i, p));
  return mesh;
}
export async function loadPlate(url) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true;
  return t;
}

// ---- the pane ----
export function nightGlass(ctx, { x0, x1, y0, y1, z, gain = 0.62, through = 0.8, tint = '#eef3ff' }) {
  const { renderer, scene } = ctx, pr = window.devicePixelRatio;
  const rt = new THREE.WebGLRenderTarget(Math.round(1080 * pr), Math.round(1920 * pr), { type: THREE.HalfFloatType, samples: 4 });
  const vcam = new THREE.PerspectiveCamera();
  const mask = new THREE.WebGLRenderTarget(Math.round(540 * pr), Math.round(960 * pr)), maskMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const texM = new THREE.Matrix4(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const U = { tMirror: { value: rt.texture }, texM: { value: texM }, gain: { value: gain }, through: { value: through }, tint: { value: new THREE.Color(tint) },
    knock: { value: new THREE.Vector4(0, 0, 0, 0) }, sheen: { value: 0.012 }, on: { value: 1 }, tMask: { value: mask.texture }, solid: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform mat4 texM; varying vec4 vUv; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUv = texM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tMirror, tMask; uniform float gain, through, sheen, on, solid; uniform vec3 tint; uniform vec4 knock; varying vec4 vUv; varying vec3 vW;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec2 uv = vUv.xy / vUv.w; float ring = 0.0;
        // a rap on the pane: it flexes, and what it mirrors shivers round the knuckles (knock: x, y, strength, age)
        if (knock.z > 0.0) { vec2 dp = vW.xy - knock.xy; float r = length(dp);
          float wv = sin(r * 9.0 - knock.w * 46.0) * exp(-knock.w * 9.0) * exp(-r * 0.9) * knock.z;
          uv += normalize(dp + 1e-4) * wv * 0.013;
          ring = exp(-pow((r - 0.12 - knock.w * 3.4) * 3.2, 2.0)) * exp(-knock.w * 7.5) * knock.z; }
        vec3 refl = texture2D(tMirror, clamp(uv, 0.001, 0.999)).rgb;
        float fig = texture2D(tMask, clamp(uv, 0.001, 0.999)).r * solid * on;
        float c = abs(normalize(cameraPosition - vW).z);                    // the pane's normal is +z
        float fres = pow(1.0 - c, 3.0);
        float R = mix(gain, 1.0, fres) * on;
        // old glass: salt haze toward the bottom rail, a few faint streaks
        float streak = h21(vec2(floor(vW.x * 23.0), 3.0)) * smoothstep(0.75, 1.0, h21(vec2(floor(vW.x * 23.0), 9.0)));
        float haze = sheen * (0.6 + 2.2 * smoothstep(3.6, 2.2, vW.y) + 1.5 * streak * smoothstep(8.8, 5.0, vW.y));
        gl_FragColor = vec4(refl * R * (1.0 + 0.3 * fig) * tint + vec3(0.55, 0.62, 0.8) * (haze + 0.11 * ring), 1.0 - through * (1.0 - 0.75 * fres) * (1.0 - fig)); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); mesh.renderOrder = 30; mesh.userData.noAO = true; mesh.castShadow = false; mesh.receiveShadow = false;
  scene.add(mesh);
  const corners = [new THREE.Vector3(x0, y0, z), new THREE.Vector3(x1, y0, z), new THREE.Vector3(x0, y1, z), new THREE.Vector3(x1, y1, z), new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, z)];
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), tcam = new THREE.PerspectiveCamera(), box = new THREE.Box3();
  const tgt = new THREE.Vector3(), hidden = [];
  const G = { mesh, U, rt, vcam,
    // is the pane in this shot at all? (a shot that never sees it skips the mirror pass)
    inView(pos, look, fov) {
      if (pos.z <= z + 0.02) return false;
      tcam.position.copy(pos); tcam.fov = fov; tcam.aspect = 1080 / 1920; tcam.near = 0.05; tcam.far = 900; tcam.updateProjectionMatrix();
      tcam.up.set(0, 1, 0); tcam.lookAt(look); tcam.updateMatrixWorld(true);
      fr.setFromProjectionMatrix(pm.multiplyMatrices(tcam.projectionMatrix, tcam.matrixWorldInverse));
      box.setFromPoints(corners); box.expandByScalar(0.05);
      return fr.intersectsBox(box);
    },
    // render the room, as it is posed right now, from the camera's mirror image; hide = objects that are not part of the room
    capture(pos, look, fov, hide = [], solid = 0) {
      U.solid.value = solid;
      if (!G.inView(pos, look, fov)) { mesh.visible = pos.z > z; U.on.value = 0; return false; }
      mesh.visible = true; U.on.value = 1;
      vcam.fov = fov; vcam.aspect = 1080 / 1920; vcam.near = 0.05; vcam.far = 900; vcam.updateProjectionMatrix();
      vcam.position.set(pos.x, pos.y, 2 * z - pos.z); vcam.up.set(0, 1, 0);
      vcam.lookAt(tgt.set(look.x, look.y, 2 * z - look.z)); vcam.updateMatrixWorld(true);
      texM.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
      hidden.length = 0;
      for (const o of [mesh, ...hide]) if (o && o.visible) { o.visible = false; hidden.push(o); }
      scene.updateMatrixWorld(true);
      const prev = renderer.getRenderTarget(), ac = renderer.autoClear;
      renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vcam);
      if (solid > 0) {   // the figure alone (layer 1), white on black
        const bg = scene.background, om = scene.overrideMaterial, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
        scene.background = null; scene.overrideMaterial = maskMat; vcam.layers.set(1); renderer.setClearColor(0x000000, 1);
        renderer.setRenderTarget(mask); renderer.clear(); renderer.render(scene, vcam);
        vcam.layers.set(0); scene.overrideMaterial = om; scene.background = bg; renderer.setClearColor(cc, ca);
      }
      renderer.setRenderTarget(prev); renderer.autoClear = ac;
      for (const o of hidden) o.visible = true;
      return true;
    },
    // a rap at world x, y: strength 0..1, age in seconds since it landed
    rap(x, y, strength, age) { U.knock.value.set(x, y, strength, Math.max(0, age)); },
  };
  return G;
}
