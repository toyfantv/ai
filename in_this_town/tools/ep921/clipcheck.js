#!/usr/bin/env node
// ep921 clipping probe: node tools/ep921/clipcheck.js <t0> <t1> <step>  -> build/ep921/clipcheck.json + the worst frames printed
// (body vertices below the surface under them, and vertices of one body inside a part of the other; window.__clip921 in the episode)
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
  await pg.goto(`http://127.0.0.1:${srv.address().port}/?ep=ep921&fps=60&samples=1${process.env.Q ? '&' + process.env.Q : ''}`);
  await pg.waitForFunction(() => typeof window.__clip921 === "function", null, { timeout: 180000 });
  if (process.env.EVAL) { for (const t of [t0, t1]) console.log(t, JSON.stringify(await pg.evaluate(([t, e]) => { window.__clip921(t); const { W, THREE, T } = window.__ep921; return eval(e); }, [t, process.env.EVAL]))); await b.close(); srv.close(); return; }
  const out = [];
  for (let t = t0; t <= t1 + 1e-6; t += st) out.push(await pg.evaluate((t) => window.__clip921(t), t));
  fs.writeFileSync(path.join(ROOT, 'build/ep921/clipcheck.json'), JSON.stringify(out));
  const keys = ['youLow','frLow','youInChair','frInYou','frInChair'];
  const bad = out.filter((r) => r.youLow < -0.03 || r.frLow < -0.03 || r.youInChair > 0 || r.frInYou > 0 || r.frInChair > 0);
  console.log('frames', out.length, 'flagged', bad.length);
  const by = {}; for (const r of bad) { (by[r.shot] = by[r.shot] || []).push(r); }
  for (const [k, L] of Object.entries(by)) console.log(k.padEnd(8), L.length, 'e.g.', JSON.stringify(L[0]), '...', JSON.stringify(L[L.length - 1]));
  await b.close(); srv.close();
})();
