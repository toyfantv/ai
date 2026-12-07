import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { v3 } from '../engine/core.js';
export async function setup() {
  const ctx = await initStage('dog985test', { look: 'pro' }); const { scene } = ctx;
  const g = await new GLTFLoader().loadAsync('/web/assets/models/sf985/labrador.glb'); g.scene.scale.setScalar(2); g.scene.position.set(0, 0, 0); scene.add(g.scene);
  const mx = new THREE.AnimationMixer(g.scene); mx.clipAction(g.animations[0]).play(); console.warn('dur ' + g.animations[0].duration + ' ' + g.animations[0].tracks.map((t) => t.name).join(' ').slice(0, 900));
  g.scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; console.warn(o.name, o.isSkinnedMesh, JSON.stringify(o.morphTargetDictionary || {}), o.parent.name); } });
  const t2 = await new GLTFLoader().loadAsync('/web/assets/polyfork/garbage-truck-a7ffbf.glb'); t2.scene.scale.setScalar(4); t2.scene.position.set(-30, 0, -50); t2.scene.rotation.y = 0.6; scene.add(t2.scene);
  const R = (t) => { applyEnv(ctx, { ...DAY, bloom: 0, fogNear: 1e5, fogFar: 2e5 }); mx.setTime(t % 4); g.scene.updateMatrixWorld(true); const h = g.scene.getObjectByName('Head_1'); const p = h.getWorldPosition(v3()); if (t < 0.1) console.warn('head', p.toArray().map((x) => x.toFixed(2)).join());
    const bx = new THREE.Box3().setFromObject(g.scene, true); if (t < 0.1) console.warn(JSON.stringify(bx));
    frame(ctx, t, t < 4 ? { pos: v3(22, 9, 22), look: v3(0, 4, 0), fov: 45 } : t < 5 ? { pos: v3(0, 6, 28), look: v3(0, 4, 0), fov: 40 } : { pos: v3(10, 25, 25), look: v3(-30, 6, -50), fov: 45 }, { steady: true }); };
  return expose(ctx, R, 0);
}
