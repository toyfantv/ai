// cast check for ep938 (lineup of candidates)
import * as THREE from 'three';
import { v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
const ids = ['farm_jake_blue','farm_ep35_nora','farm_john','farm_daniel','farm_city_man','farm_lumber_joe','farm_old_man','farm_grandpa','farm_classic_mom','farm_claire','farm_ep31_dana','farm_young_kid','farm_ep29_kid','farm_ep30_boy','farm_ep31_boy','farm_red_kid','farm_roblox_boy','farm_ep37_brother','farm_lt_teddy','farm_marcus','farm_rs_milo','farm_robloxian','farm_noah','farm_ethan'];
export async function setup() {
  const ctx = await initStage('cast938', { look: 'pro', avatars: ids }); await loadAlti(['neutral']); U.skinGlow = 0.1;
  const gs = ids.map((a, i) => { try { const c = makeCharacter({ avatar: a, alti: true, skin: '#f0c8a0', caustic: false }); c.root.position.set((i % 6 - 2.5) * 4.6, 24 - Math.floor(i / 6) * 8, 0); ctx.scene.add(c.root); return c.root; } catch (e) { console.warn(a, e.message); } });
  return expose(ctx, (t) => { applyEnv(ctx, { ...DAY, bloom: 0 }); gs.forEach((c) => { if (c) c.rotation.y = t >= 1 ? Math.PI : 0.3; }); frame(ctx, t, { pos: v3(0, 15, 60), look: v3(0, 15, 0), fov: 46 }, { steady: true }); return 'c'; }, 0.5, {});
}
