#!/usr/bin/env node
// closeups.js <t> <name,...>   front + back close stills of W.<name> characters at time t -> build/ep849/close/<name>_<side>.jpg
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'build', 'ep849', 'close');
const [t, names] = [Number(process.argv[2]), process.argv[3].split(',')];
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((req, rsp) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/web/index.html';
  if (p.startsWith('/episodes/') || p.startsWith('/engine/')) p = '/web' + p;
  const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
  rsp.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' });
  fs.createReadStream(f).pipe(rsp);
});
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 0.4 });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/?ep=ep849&fps=30&samples=1&${process.env.Q || ''}`);
  await pg.waitForFunction(() => typeof window.__render === 'function' && window.__ep849, null, { timeout: 300000 });
  for (const n of names) for (const sd of ['front', 'back']) {
    await pg.evaluate(([t, n, sd]) => {
      window.__render(t); const { W, ctx, THREE } = window.__ep849; const c = W[n]; for (const o of W.cast) if (o !== c) o.root.visible = false; for (const v of W.vill) v.root.visible = false; c.root.position.set(0.2 * 3.4, c.root.position.y, -4 * 3.4); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(c.root), ctr = box.getCenter(new THREE.Vector3()), h = box.max.y - box.min.y;
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; f.normalize(); if (sd === 'back') f.negate();
      ctx.camera.position.copy(ctr).addScaledVector(f, h * 1.25).add(new THREE.Vector3(0, h * 0.1, 0)); ctx.camera.fov = 50; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(ctr);
      const cap = document.getElementById('cap'); if (cap) cap.style.opacity = 0;
      ctx.composer.render();
    }, [t, n, sd]);
    await pg.screenshot({ path: path.join(OUT, `${n}_${sd}.jpg`), type: 'jpeg', quality: 90 });
  }
  await b.close(); srv.close();
});
