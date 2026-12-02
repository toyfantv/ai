// Check page for ep812's split launch complex and the crane: node render.js stills rk812check 0.5 0.5 1.5 2.5 3.5 4.5 5.5
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { loadModel, fitModel } from '../engine/unh770.js';
import * as X from '../engine/rocket812.js';

const S = 3.4;
export async function setup() {
  const ctx = await initStage('rk812check', { look: 'pro' });
  ctx.camera.far = 20000; ctx.camera.updateProjectionMatrix();
  const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#7a7f88', roughness: 0.9 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; ctx.scene.add(g);
  const sat = fitModel(await loadModel('sf812_saturn'), { size: 120 }); ctx.scene.add(sat); sat.updateMatrixWorld(true);
  const sp = X.splitComplex(sat); sat.visible = false;
  const all = new THREE.Group(); all.add(sp.pad, sp.tower, ...sp.stages); ctx.scene.add(all);
  const eng = X.engineCluster(7); eng.position.set(sp.axis.x, sp.axis.y0 + 1, sp.axis.z); all.add(eng);
  const pf = async (id) => { const r = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); r.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); return r.scene; };
  const crane = new THREE.Group(); const mast = await pf('tower-crane-mast-1784a3'), top = await pf('tower-crane-top-d8d9c9');
  for (let i = 0; i < 3; i++) { const m = mast.clone(true); m.position.y = i * 15; crane.add(m); } top.position.y = 45; crane.add(top); crane.scale.setScalar(S); crane.position.set(-300, 0, 0); ctx.scene.add(crane);
  const tb = new THREE.Box3().setFromObject(top);
  console.warn('rk812 axis ' + JSON.stringify(sp.axis) + ' cut ' + JSON.stringify(sp.cut) + ' top ' + JSON.stringify([tb.min, tb.max]) + ' counts ' + [sp.pad, sp.tower, ...sp.stages].map((x) => x.children.length).join(','));
  const B = new THREE.Box3().setFromObject(all), c = B.getCenter(v3()), H = B.getSize(v3()).y;
  return expose(ctx, (t) => {
    applyEnv(ctx, DAY);
    const k = Math.floor(t);
    sp.pad.visible = k === 0 || k === 1; sp.tower.visible = k === 0 || k === 2; sp.stages.forEach((s, i) => { s.visible = k === 0 || k === 3; s.position.y = k === 3 ? i * 40 : 0; }); eng.visible = k === 0 || k === 3;
    crane.visible = k === 4;
    const look = k === 4 ? v3(-300, 160, 0) : c, d = k === 4 ? 700 : H * 1.3;
    frame(ctx, t, { name: 'x', pos: look.clone().add(v3(d * 0.6, d * 0.25, d * 0.8)), look, fov: 50 }, { steady: true, shadowSpan: 400 });
    return 'x';
  }, 0.5, {});
}
