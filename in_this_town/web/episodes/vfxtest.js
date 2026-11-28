// AAA VFX kit check (engine/vfxkit, ported from threejs-game-skills' threejs-aaa-vfx-builder): one of each effect on a grey stage,
// every value a pure function of t. A 3 s "cast": anticipation (sigil + vortex build) 0-1.0, hold dip 1.0-1.1, climax 1.1 (impact
// frame + shockwave), payload (dome, beam, lightning, slash) 1.1-2.2, aftermath 2.2-3.0.
//   node render.js stills vfxtest 1 0.6 1.05 1.12 1.5 2.6
//   RENDER_QUERY="mode=3" ... picks the impact-frame mode (0 dial, 1 slash cut, 2 eclipse, 3 crystal, 4 RGB glitch)
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DUSK } from '../engine/stage.js';
import * as K from '../engine/vfxkit/index.js';

export async function setup() {
  const q = new URLSearchParams(location.search);
  const ctx = await initStage('vfxtest', { look: 'pro' });
  const { scene, camera } = ctx;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#3a3f4a', roughness: 0.85 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 1.6), new THREE.MeshStandardMaterial({ color: '#c96a4a' }));
  box.position.set(0, 1.6, -6); box.castShadow = true; scene.add(box);

  const tex = K.createVfxTextureAtlas(false);
  const vortex = new THREE.Mesh(K.createPolarRingGeometry(0.4, 4.2, 96, 12, 0.15), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap }));
  vortex.position.y = 0.04;   // the polar ring is built flat (XZ) already scene.add(vortex);
  const sigil = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), K.createSdfSigilMaterial({ style: 1 }));
  sigil.position.set(0, 2.4, 0); scene.add(sigil);
  const dome = new THREE.Mesh(K.createEnergyDomeGeometry(3.2), K.createEnergyDomeMaterial(tex.noise));
  dome.position.set(0, 0, -6); scene.add(dome);
  const slash = new THREE.Mesh(K.createArcRibbonGeometry({ radiusStart: 2.6, radiusEnd: 3.0, yStart: 1.2, yEnd: 2.4 }), K.createEnergyRibbonMaterial(tex.noise, { colorMid: '#ff8a3a', colorOuter: '#5a1a08' }));
  slash.position.set(0, 0, -6); scene.add(slash);
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const bolt = K.createLightningStrip(24, boltMat); scene.add(bolt.mesh);

  const impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(impact);
  const mode = +(q.get('mode') || 1);
  const target = v3(0, 1.6, -6), A = v3(-5, 4, -4), B = v3(0, 2.6, -6);

  return expose(ctx, (t) => {
    applyEnv(ctx, DUSK);
    const build = K.easeInCubic(K.remap(t, 0, 1.0)), dip = 1 - K.pulseEnvelope(t, 0.98, 1.02, 1.08, 1.1);
    const pay = K.pulseEnvelope(t, 1.1, 1.16, 2.0, 2.6), cool = K.remap(t, 2.2, 3.0);
    const vu = vortex.material.uniforms; vu.uTime.value = t; vu.uOpacity.value = (t < 1.1 ? build * dip : 1 - cool); vu.uDissolve.value = cool * 0.9;
    const su = sigil.material.uniforms; if (su.uTime) su.uTime.value = t; if (su.uOpacity) su.uOpacity.value = build * dip;
    sigil.visible = t < 1.1;
    const du = dome.material.uniforms; if (du.uTime) du.uTime.value = t; if (du.uOpacity) du.uOpacity.value = pay;
    dome.visible = pay > 0.001; dome.scale.setScalar(0.6 + 0.4 * K.easeOutBack(K.remap(t, 1.1, 1.4)));
    const ru = slash.material.uniforms; if (ru.uTime) ru.uTime.value = t; if (ru.uOpacity) ru.uOpacity.value = K.pulseEnvelope(t, 1.1, 1.14, 1.3, 1.6);
    slash.visible = t > 1.1 && t < 1.6;
    // frame() renders, so every VFX value (and anything camera-facing) is set BEFORE it: pose the camera first
    const sh = { pos: v3(9 * Math.sin(0.2 + t * 0.15), 5.5, 10 + 2 * Math.cos(t * 0.15)), look: v3(0, 1.8, -4), fov: 62 };
    camera.position.copy(sh.pos); camera.fov = sh.fov; camera.updateProjectionMatrix(); camera.lookAt(sh.look); camera.updateMatrixWorld();
    sigil.quaternion.copy(camera.quaternion);
    bolt.mesh.visible = t > 1.1 && t < 2.2;
    if (bolt.mesh.visible) bolt.update(A, B, { cameraPos: camera.position, seed: Math.floor(t * 24) + 1, widthStart: 0.18, widthEnd: 0.05 });
    // optical post: 2-frame impact at 1.1 s (60 fps), shockwave out over 0.6 s
    const u = impact.uniforms; K.resetImpactPostUniforms(impact); u.uTime.value = t;
    K.setImpactTargetWorldPos(impact, target, camera);
    u.uImpactMode.value = mode; u.uImpactFrame.value = t >= 1.1 && t < 1.135 ? 1 : 0;
    const sw = K.remap(t, 1.1, 1.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.06 * (1 - sw) : 0;
    u.uHeatHaze.value = 0.6 * pay;
    frame(ctx, t, sh, { steady: true });
    return 'vfxtest';
  }, 1.5, {});
}
