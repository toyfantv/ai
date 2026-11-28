// Tiny file server for the pod: node serve.js <dir> <port>
//   GET  /<name>   a file from <dir> (status.txt, video.mp4, frames.tar, assets.txt ...)
//   PUT  /up/<i>   chunk i of the episode's asset tarball (tools/runpod_render.py), header X-Upload-Token = env
//                  UPLOAD_TOKEN. When all ASSET_CHUNKS chunks are in, they are joined, checked against ASSET_SHA256
//                  and unpacked into /w; <dir>/assets.txt says how far it got ("waiting k/n", "ok", "bad ...").
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const [dir, port] = process.argv.slice(2);
const TOKEN = process.env.UPLOAD_TOKEN || '';
const N = Number(process.env.ASSET_CHUNKS || 0);
const SHA = process.env.ASSET_SHA256 || '';
const W = process.env.ASSET_ROOT || '/w', UP = path.join(W, 'up');
const state = (s) => fs.writeFileSync(path.join(dir, 'assets.txt'), s + '\n');
if (N) { fs.mkdirSync(UP, { recursive: true }); state(`waiting 0/${N}`); }
let done = false;

function assemble() {
  const have = fs.readdirSync(UP).filter((f) => /^\d+$/.test(f)).length;
  if (have < N) { state(`waiting ${have}/${N}`); return; }
  const h = crypto.createHash('sha256'), tar = path.join(UP, 'assets.tar'), fd = fs.openSync(tar, 'w');
  for (let i = 0; i < N; i++) { const b = fs.readFileSync(path.join(UP, String(i))); h.update(b); fs.writeSync(fd, b); }
  fs.closeSync(fd);
  const got = h.digest('hex');
  if (got !== SHA) {   // a chunk went wrong: drop them all, the uploader sends them again
    state(`bad sha ${got.slice(0, 12)} waiting 0/${N}`);
    for (let i = 0; i < N; i++) fs.rmSync(path.join(UP, String(i)), { force: true });
    return;
  }
  try { execFileSync('tar', ['xf', path.relative(W, tar)], { cwd: W }); } catch (e) { state(`bad tar ${e.message.slice(0, 200)}`); return; }
  fs.rmSync(tar); for (let i = 0; i < N; i++) fs.rmSync(path.join(UP, String(i)), { force: true });
  done = true; state('ok');
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const m = url.match(/^\/up\/(\d+)$/);
  if (req.method === 'PUT' && m) {
    if (!TOKEN || req.headers['x-upload-token'] !== TOKEN || !N || +m[1] >= N) { res.writeHead(403); res.end('no'); req.resume(); return; }
    if (done) { res.writeHead(200); res.end('ok\n'); req.resume(); return; }
    const tmp = path.join(UP, `${m[1]}.part${process.hrtime.bigint()}`);
    const w = fs.createWriteStream(tmp);
    req.pipe(w);
    req.on('aborted', () => { w.destroy(); fs.rmSync(tmp, { force: true }); });
    w.on('finish', () => {
      const want = Number(req.headers['x-chunk-size'] || -1);
      if (want >= 0 && fs.statSync(tmp).size !== want) { fs.rmSync(tmp, { force: true }); res.writeHead(400); res.end('short chunk\n'); return; }
      fs.renameSync(tmp, path.join(UP, m[1]));
      try { assemble(); } catch (e) { state(`bad ${e.message.slice(0, 200)}`); }
      res.writeHead(200); res.end(fs.readFileSync(path.join(dir, 'assets.txt')));
    });
    return;
  }
  const f = path.join(dir, path.basename(url) || 'status.txt');
  if (!fs.existsSync(f)) { res.writeHead(404); res.end('missing'); return; }
  res.writeHead(200, { 'Content-Length': fs.statSync(f).size }); fs.createReadStream(f).pipe(res);
}).listen(+port, '0.0.0.0');
