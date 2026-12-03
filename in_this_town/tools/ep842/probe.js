#!/usr/bin/env node
// probe.js "<js expression using W, T, E>" t1 t2 ...   evaluates the expression after __render(t) (Intel graphics, no gpu lock)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const [expr, ...ts] = process.argv.slice(2);
const srv = http.createServer((req, rsp) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/web/index.html';
  if (p.startsWith('/episodes/') || p.startsWith('/engine/')) p = '/web' + p;
  const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
  rsp.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' });
  fs.createReadStream(f).pipe(rsp);
});
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 0.25 });
  pg.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/?ep=ep842&fps=30&samples=1`);
  await pg.waitForFunction(() => typeof window.__render === "function" && window.__ep842, null, { timeout: 300000 });
  for (const t of ts.map(Number)) {
    const r = await pg.evaluate(([t, ex]) => { window.__render(t); window.__T = t; const { W, T, E, THREE } = window.__ep842; const v3s = (v) => v && v.x !== undefined ? [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)] : v; try { const o = eval(ex); return JSON.stringify(o, (k, v) => (v && v.isVector3 ? v3s(v) : typeof v === 'number' ? +v.toFixed(3) : v)); } catch (e) { return 'ERR ' + e.message; } }, [t, expr]);
    console.log(t, r);
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT.replace('%t', t), type: 'jpeg', quality: 92 });
  }
  await b.close(); srv.close();
});
