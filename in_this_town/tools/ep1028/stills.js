#!/usr/bin/env node
// Deterministic frame renderer.
//   node render.js stills <ep> <scale> t1 t2 ...        -> build/<ep>/stills/t_<t>.jpg
//   node render.js frames <ep> <fps> <start> <end> [scale] -> build/<ep>/frames/%05d.jpg for frame indices [start,end)
//   node render.js bake <ep> <fps>                       -> build/<ep>/bake/ (scene.glb, bake.json...: web/engine/blendbake.js)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = require('path').join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.obj': 'text/plain', '.mtl': 'text/plain' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/web/index.html';
      if (p.startsWith('/episodes/') || p.startsWith('/engine/')) p = '/web' + p;
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function openPage(ep, scale, fps = 30, before = null) {
  const srv = await serve();
  // RENDER_GL_ARGS (JSON array) / RENDER_CHANNEL let a GPU machine pick a hardware GL backend.
  const glArgs = process.env.RENDER_GL_ARGS ? JSON.parse(process.env.RENDER_GL_ARGS)
    : process.platform === 'win32'   // this PC: the NVIDIA card, about 10 times software GL
      ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--force_high_performance_gpu']
      : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const opts = { args: glArgs };
  if (process.env.RENDER_CHANNEL) opts.channel = process.env.RENDER_CHANNEL;
  const browser = await chromium.launch(opts);
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text().slice(0, 400)); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  if (before) await before(page);
  // RENDER_LOOK overrides the episode's look; RENDER_SAMPLES = sub-frames per frame (pro look: motion blur, soft shadows)
  const look = process.env.RENDER_LOOK ? `&look=${process.env.RENDER_LOOK}` : '';
  await page.goto(`http://127.0.0.1:${srv.address().port}/?ep=${ep}&fps=${fps}&samples=${process.env.RENDER_SAMPLES || 1}${look}${process.env.RENDER_QUERY ? '&' + process.env.RENDER_QUERY : ''}`, { timeout: 240000 });
  await page.waitForFunction(() => window.__ready !== undefined, null, { timeout: 600000 });
  const info = await page.evaluate(() => window.__ready);
  return { srv, browser, page, info };
}

async function shoot(page, t, file) {
  await page.evaluate((t) => window.__render(t), t);
  if (process.env.PROBE) console.log('PROBE', t, await page.evaluate(process.env.PROBE));
  await page.screenshot({ path: file, type: 'jpeg', quality: 93, timeout: 240000, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
}

(async () => {
  const [mode, ep, a, ...rest] = process.argv.slice(2);
  if (mode === 'probe') { // print the WebGL renderer string for the current GL args
    const opts = { args: process.env.RENDER_GL_ARGS ? JSON.parse(process.env.RENDER_GL_ARGS) : [] };
    if (process.env.RENDER_CHANNEL) opts.channel = process.env.RENDER_CHANNEL;
    const b = await chromium.launch(opts); const p = await b.newPage();
    console.log(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'none';
      const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); }));
    await b.close(); return;
  }
  const out = path.join(ROOT, 'build', ep);
  if (mode === 'stills') {
    const scale = parseFloat(a);
    const { srv, browser, page, info } = await openPage(ep, scale);
    fs.writeFileSync(path.join(out, 'events.json'), JSON.stringify(info, null, 1));
    fs.mkdirSync(path.join(out, 'stills'), { recursive: true });
    for (const t of rest.map(Number)) {
      const t0 = Date.now();
      await shoot(page, t, path.join(out, 'stills', `t_${t.toFixed(2)}.jpg`));
      console.log('still', t, Date.now() - t0, 'ms');
    }
    await browser.close(); srv.close();
  } else if (mode === 'bake') {
    // the episode staged here, rendered in Blender (video-farm tools/blender/three_take.py): no frames drawn, the scene + motion saved
    const fps = parseFloat(a || '30'), dir = path.join(out, 'bake'); fs.mkdirSync(dir, { recursive: true });
    process.env.RENDER_QUERY = 'bake=1' + (process.env.RENDER_QUERY ? '&' + process.env.RENDER_QUERY : '');
    const { srv, browser, page } = await openPage(ep, 1, fps, (pg) => pg.exposeFunction('__bakeSave', (name, b64, append) => {
      const f = path.join(dir, path.basename(name)); const b = Buffer.from(b64, 'base64'); if (append) fs.appendFileSync(f, b); else fs.writeFileSync(f, b); }));
    const t0 = Date.now(); const r = await page.evaluate((fps) => window.__bake(fps), fps);
    console.log('baked', JSON.stringify(r), ((Date.now() - t0) / 1000).toFixed(0), 's ->', dir);
    await browser.close(); srv.close();
  } else if (mode === 'thumb') {
    const { srv, browser, page } = await openPage(ep, 1);
    await page.evaluate((txt) => window.__thumb(txt), rest.join(' ') || a);
    await page.screenshot({ path: path.join(out, 'thumbnail.jpg'), type: 'jpeg', quality: 94, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    await browser.close(); srv.close();
  } else if (mode === 'frames') {
    const fps = parseFloat(a); const [s, e, sc] = rest.map(Number);
    const { srv, browser, page, info } = await openPage(ep, sc || 1, fps);
    fs.writeFileSync(path.join(out, 'events.json'), JSON.stringify(info, null, 1));
    // RENDER_FRAMES_DIR: write the frames somewhere else (a test pass that must not touch build/<ep>/frames)
    const dir = process.env.RENDER_FRAMES_DIR || path.join(out, 'frames'); fs.mkdirSync(dir, { recursive: true });
    const last = Math.min(e, Math.ceil(info.duration * fps));
    // RENDER_PARENT_PID: the guard that started this worker (tools/render_guarded.py); when it is gone the worker stops too,
    // so a killed guard leaves no unguarded render behind
    const parent = Number(process.env.RENDER_PARENT_PID || 0);
    const orphaned = () => { if (!parent) return false; try { process.kill(parent, 0); return false; } catch (err) { return err.code === 'ESRCH'; } };
    const t0 = Date.now();
    for (let i = s; i < last; i++) {
      const f = path.join(dir, `${String(i).padStart(5, '0')}.jpg`);
      if (fs.existsSync(f)) continue;
      // RENDER_PAUSE_FILE: while that file exists the worker waits here with its page loaded (a thermal guard can pause a render without paying the start-up again)
      while (process.env.RENDER_PAUSE_FILE && fs.existsSync(process.env.RENDER_PAUSE_FILE) && !orphaned()) await new Promise((r) => setTimeout(r, 1000));
      if (orphaned()) { console.error(`guard ${parent} is gone: stopping at frame ${i}`); break; }
      await shoot(page, i / fps, f + '.tmp.jpg');
      fs.renameSync(f + '.tmp.jpg', f);
      if (i % 30 === 0) console.log(`frame ${i}/${last} ${((Date.now() - t0) / (i - s + 1)).toFixed(0)}ms/frame`);
    }
    await browser.close(); srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
