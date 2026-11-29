#!/usr/bin/env node
// Asset trace: which files does an episode's page actually load?
//   node tools/runpod/trace.js <ep> [--step 10] [--out trace.json]
// Serves the repo exactly as render.js does, opens ?ep=<ep>, waits for __ready, then renders at t = 0, step, 2*step, ...
// up to the duration (lazy loads), and writes every request the page made: { path: status }. tools/runpod_render.py
// ships the 200s under web/assets and web/fonts to the pod; on the pod the same trace runs again and the render stops
// if a file that loaded here is missing there (frames would differ).
// Nothing is written under build/<ep>/. GL: RENDER_GL_ARGS / RENDER_CHANNEL as in render.js; by default software GL
// (SwiftShader), so the trace needs no GPU and no `gpu` lock.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.dirname(path.dirname(__dirname));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.obj': 'text/plain', '.mtl': 'text/plain' };

const argv = process.argv.slice(2);
const ep = argv[0];
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const step = parseFloat(opt('--step', '10'));
const outFile = opt('--out', null);
// --shoot DIR --frames 1506,1518 [--fps 60 --samples 4]: also save those frames as render.js would (reference stills
// that never touch build/<ep>/)
const shootDir = opt('--shoot', null), shootFrames = (opt('--frames', '') || '').split(',').filter(Boolean).map(Number);
const fps = parseFloat(opt('--fps', '60')), samples = opt('--samples', process.env.RENDER_SAMPLES || '1');
const seen = {};

function serve() {   // the same mapping as render.js serve()
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/web/index.html';
      if (p.startsWith('/episodes/') || p.startsWith('/engine/')) p = '/web' + p;
      const f = path.join(ROOT, p);
      const ok = f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory();
      const key = path.relative(ROOT, f).split(path.sep).join('/');
      if (!(key in seen) || ok) seen[key] = ok ? 200 : 404;
      if (!ok) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  if (!ep) { console.error('usage: trace.js <ep> [--step s] [--out file]'); process.exit(2); }
  const srv = await serve();
  const args = process.env.RENDER_GL_ARGS ? JSON.parse(process.env.RENDER_GL_ARGS)
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const o = { args };
  if (process.env.RENDER_CHANNEL) o.channel = process.env.RENDER_CHANNEL;
  const browser = await chromium.launch(o);
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const external = new Set();
  page.on('request', (r) => { const u = r.url(); if (!/^https?:\/\/127\.0\.0\.1[:/]/.test(u) && !u.startsWith('data:') && !u.startsWith('blob:')) external.add(u); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  const look = process.env.RENDER_LOOK ? `&look=${process.env.RENDER_LOOK}` : '';   // the same URL as render.js
  await page.goto(`http://127.0.0.1:${srv.address().port}/?ep=${ep}&fps=${fps}&samples=${shootDir ? samples : 1}${look}${process.env.RENDER_QUERY ? '&' + process.env.RENDER_QUERY : ''}`);
  await page.waitForFunction(() => window.__ready !== undefined, null, { timeout: 600000 });
  const info = await page.evaluate(() => window.__ready);
  const times = [];
  for (let t = 0; t <= info.duration + 1e-6; t += step) times.push(+t.toFixed(3));
  if (shootDir) {
    fs.mkdirSync(shootDir, { recursive: true });
    for (const i of shootFrames) {
      await page.evaluate((t) => window.__render(t), i / fps);
      await page.screenshot({ path: path.join(shootDir, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
      console.error('shot', i);
    }
  } else for (const t of times) await page.evaluate((t) => window.__render(t), t);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await browser.close(); srv.close();
  const res = { ep, duration: info.duration, times, files: seen, external: [...external] };
  const txt = JSON.stringify(res, null, 1);
  if (outFile) fs.writeFileSync(outFile, txt); else console.log(txt);
  console.error(`trace ${ep}: ${Object.keys(seen).length} paths, ${Object.values(seen).filter((s) => s !== 200).length} missing, ${external.size} external`);
})().catch((e) => { console.error(e); process.exit(1); });
