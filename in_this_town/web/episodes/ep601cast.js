// ep601 cast check: candidate avatars in a row, front at t<1, three-quarter at t>=1.  RENDER_QUERY=only=farm_a,farm_b,...
import * as THREE from 'three';
import { v3 } from '../engine/core.js';
import { makeCharacter, pose } from '../engine/character.js';
import { hasAvatar } from '../engine/roblox.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
export async function setup() {
  const want = (new URLSearchParams(location.search).get('only') || 'farm_jake').split(',');
  const ctx = await initStage('ep601cast', { look: 'pro', avatars: want });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#888', roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ctx.scene.add(ground);
  const keys = want.filter(hasAvatar), n = keys.length;
  const list = keys.map((k, i) => { const c = makeCharacter({ avatar: k, caustic: false }); ctx.scene.add(c.root); c.root.position.set(0, 0, 0); return c; });
  return expose(ctx, (t) => {
    applyEnv(ctx, DAY);
    const k = Math.floor(t); list.forEach((c, j) => { c.root.visible = j === k; pose(c, 'idle', 0.3); c.root.rotation.y = (t % 1) >= 0.5 ? 0.7 : 0; });
    frame(ctx, t, { pos: v3(0, 4.5, 16), look: v3(0, 3, 0), fov: 34 }, { steady: true });
    return 'cast';
  }, 20, { avatars: keys });
}
