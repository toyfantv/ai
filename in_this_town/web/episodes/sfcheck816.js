// Check page for the ep816 models (Sketchfab, CC-BY): one model a second on a grey floor, the camera at the
// yaw given by ?yaw= (degrees, 0 = from +z). node render.js stills sfcheck816 0.3 0.5 1.5 2.5 ...
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
import { S } from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';

const LIST = (new URLSearchParams(location.search).get('list') || 'sf816_tillamook:40,sf816_fresnel:4,sf816_lighthouse:40').split(',').map((x) => { const [n, z, h, ax] = x.split(':'); return [n, +z, ax || 'y', h ? h.split('|') : []]; });
export async function setup() {
  const q = new URLSearchParams(location.search), yaw = THREE.MathUtils.degToRad(+(q.get('yaw') || 30));
  const ctx = await initStage('sfcheck816', { look: 'pro' });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#7a7f88', roughness: 0.9 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; ctx.scene.add(g);
  const objs = [];
  for (const [name, size, axis, hide] of LIST) { const m = await X.loadModel(name); const w = X.fitModel(m, size ? { size, axis: axis || 'y', hide: ['WaterPlane', ...hide] } : { hide: ['WaterPlane'] }); if (!size) w.userData.inner.scale.setScalar(2.6 * S); w.visible = false; ctx.scene.add(w); w.updateMatrixWorld(true); objs.push(w); }
  return expose(ctx, (t) => {
    applyEnv(ctx, { ...DAY, fogNear: 1e5, fogFar: 2e5 });
    const i = Math.min(objs.length - 1, Math.floor(t)); objs.forEach((o, j) => { o.visible = j === i; });
    const b = new THREE.Box3().setFromObject(objs[i]), c = b.getCenter(v3()), r = b.getSize(v3()).length() * 0.62;
    frame(ctx, t, { name: LIST[i][0], pos: c.clone().add(v3(Math.sin(yaw) * r * 1.4, r * 0.35, Math.cos(yaw) * r * 1.4)), look: c, fov: 50 }, { steady: true });
    return LIST[i][0];
  }, 1.0, {});
}
