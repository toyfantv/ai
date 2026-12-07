import * as THREE from 'three';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { v3 } from '../engine/core.js';
import { loadCat, makeCat, COATS } from '../engine/cat985.js';
export async function setup() {
  const ctx = await initStage('cat985test', { look: 'pro' }); await loadCat(); const { scene } = ctx;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#c89a6a' })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const ks = ['ginger', 'ginger', 'ginger', 'ginger', 'ginger', 'ginger', 'grey', 'black', 'cream', 'brown'], c = ks.map((k, i) => { const x = makeCat({ coat: k, collar: i === 1 ? '#d8242a' : null }); x.root.scale.setScalar(8); scene.add(x.root); return x; });
  const E = { ...DAY, ...P({ sunColor: '#ffcf98', hemiSky: '#cfe0f6', hemiGround: '#a8744a' }), sunDir: v3(0.5, 0.7, 0.6), sunI: 2.5, hemiI: 0.9, envI: 0.5, bloom: 0, fogNear: 1e5, fogFar: 2e5, saturation: 1.25, contrast: 1.05 };
  const R = (t) => { applyEnv(ctx, E); c.forEach((x) => { x.root.visible = false; x.root.rotation.y = 0; });
    const put = (i, x, z, ry, o) => { c[i].root.visible = true; c[i].root.position.set(x, 0, z); c[i].root.rotation.y = ry; c[i].pose({ t, ...o }); };
    let sh;
    if (t < 1) { put(0, 0, 0, 0.15, { noBlink: 1 }); sh = { pos: v3(0.6, 3.2, 8.5), look: v3(0, 2.2, 0), fov: 48 }; }
    else if (t < 2) { put(0, -3, 0, Math.PI / 2, { stand: 1, walk: t * 8 }); put(1, 2.5, 0, 0.7, { lid: 1 }); put(2, -3, -6, Math.PI * 0.8, {}); put(3, 3, 5, -0.8, { lie: 1, lid: 0.5 }); put(4, -3, 6, 0.3, { crouch: 1, ears: 1, pupil: 0.18, mouth: 0, slant: 0.5, lid: 0.15 }); put(5, 3, -6, -0.8, { stand: 1, walk: 1 }); sh = { pos: v3(0, 12, 22), look: v3(0, 1.5, 0), fov: 42 }; }
    else { [6, 7, 8, 9, 0].forEach((i, k) => put(i, (k - 2) * 3.2, Math.abs(k - 2) * -0.8, 0, { ph: k, yaw: (2 - k) * 0.2 })); c.slice(6).forEach((x) => x.root.scale.setScalar(5)); sh = { pos: v3(0, 4, 24), look: v3(0, 2, 0), fov: 42 }; }
    frame(ctx, t, sh, { steady: true, shadowSpan: 25 }); };
  return expose(ctx, R, 0);
}
