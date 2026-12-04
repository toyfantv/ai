#!/usr/bin/env node
// ep877 clipping probe: node tools/ep877/clipcheck.js <t0> <t1> <step>  -> build/ep877/clipcheck.json + the worst frames printed
// (body vertices below the surface under them, and vertices of one body inside a part of the other; window.__clip877 in the episode)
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
  await pg.goto(`http://127.0.0.1:${srv.address().port}/?ep=ep877&fps=60&samples=1${process.env.Q ? '&' + process.env.Q : ''}`);
  await pg.waitForFunction(() => typeof window.__clip877 === "function", null, { timeout: 180000 });
  const out = [];
  for (let t = t0; t <= t1 + 1e-6; t += st) out.push(await pg.evaluate((t) => window.__clip877(t), t));
  fs.writeFileSync(path.join(ROOT, 'build/ep877/clipcheck.json'), JSON.stringify(out));
  const by = {}; for (const r of out) { const k = r.shot; by[k] = by[k] || { n: 0, seatMin: 9, board: 0, fr: 0, headLow: 9, t0: r.t }; const o = by[k]; o.n++; o.seatMin = Math.min(o.seatMin, r.seatGap); o.board = Math.max(o.board, r.boardHit); o.fr = Math.max(o.fr, r.frHit); o.headLow = Math.min(o.headLow, r.headLow); }
  console.log('frames', out.length); for (const [k, o] of Object.entries(by)) console.log(k.padEnd(9), 'from', o.t0, 'seatGapMin', o.seatMin, 'boardHit', o.board, 'frHit', o.fr, 'headLow', o.headLow);
  console.log('seat clips (<-0.03):', out.filter((r) => r.seatGap < -0.03).map((r) => r.t).join(' ') || 'none');
  await b.close(); srv.close();
})();
