#!/usr/bin/env node
// ep825 clipping probe: node tools/ep825/clipcheck.js <t0> <t1> <step>  -> build/ep825/clipcheck.json + the worst frames printed
// (body vertices below the surface under them, and vertices of one body inside a part of the other; window.__clip825 in the episode)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const [t0, t1, st] = process.argv.slice(2).map(Number);
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/web/index.html'; if (p.startsWith('/episodes/') || p.startsWith('/engine/')) p = '/web' + p;
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 0.25 });
  pg.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/?ep=ep825&fps=60&samples=1`);
  await pg.waitForFunction(() => typeof window.__clip825 === "function", null, { timeout: 180000 });
  const out = [];
  for (let t = t0; t <= t1 + 1e-6; t += st) out.push(await pg.evaluate((t) => window.__clip825(t), t));
  fs.writeFileSync(path.join(ROOT, 'build/ep825/clipcheck.json'), JSON.stringify(out));
  const low = [...out].sort((a, b) => a.low - b.low).slice(0, 8), deep = out.filter((r) => r.hit).sort((a, b) => b.deep - a.deep).slice(0, 8);
  console.log('frames', out.length, '| lowest above surface:'); low.forEach((r) => console.log(' ', r.t, r.shot, r.low, r.lowWho));
  console.log('body-in-body frames', out.filter((r) => r.hit).length); deep.forEach((r) => console.log(' ', r.t, r.shot, r.hit, r.deep, r.pair));
  await b.close(); srv.close();
})();
