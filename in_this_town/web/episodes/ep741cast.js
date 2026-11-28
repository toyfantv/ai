// ep741 casting check: candidate avatars in a row (node render.js stills ep741cast 0.4 0)
import { v3 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, DAY } from '../engine/stage.js';
const L = (new URLSearchParams(location.search).get('who') || 'farm_daniel,farm_jake,farm_noah,farm_ethan,farm_kai,farm_grayson,farm_gerald,farm_hc_dex,farm_john,farm_sam,farm_oliver,farm_leo').split(',');
export async function setup() {
  const ctx = await initStage('ep741cast', { look: 'pro', avatars: L });
  await loadAlti(['neutral']);
  L.forEach((a, i) => { const c = makeCharacter({ avatar: a, alti: true, caustic: false }); c.root.position.set((i % 6) * 5 - 12.5, 0, Math.floor(i / 6) * -9); ctx.scene.add(c.root); c.setFace('neutral', {}); });
  return expose(ctx, (t) => { applyEnv(ctx, DAY); frame(ctx, t, { name: 'x', pos: v3(0, 5, 34), look: v3(0, 3.5, -4), fov: 42 }, { steady: true }); return 'x'; }, 0, {});
}
