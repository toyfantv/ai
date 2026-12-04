#!/usr/bin/env python3
"""Render an episode's frames on a cheap RunPod GPU pod (never over $0.50 an hour).

  python tools/runpod_render.py render ep06                 # all of it: launch, upload, wait, fetch, delete (exit 2: render locally)
  python tools/runpod_render.py assets ep06                 # the files that would ship, from the asset trace
  python tools/runpod_render.py launch ep06                 # pod + upload; prints PROXY_HOST when the pod has everything
  python tools/runpod_render.py status ep06                 # pod state + render status
  python tools/runpod_render.py fetch  ep06                 # video.mp4 -> build/ep06/video_gpu.mp4
  python tools/runpod_render.py delete ep06                 # terminate the pod (always do this) and print what it cost

  launch options: --fps 60 --samples 4 --scale 1 (the same as the local render, so the frames match)
                  --from 1200 --to 1260 (a frame range [from, to)), --output video|frames|both, --workers 4
                  --work DIR (state, video, cost log; default build/<ep>), --no-trace (old file heuristic)
  fetch options:  --what frames --frames-dir DIR (unpack the pod's frames there; for --output frames|both)
  render options: the launch ones + --frames-dir (for frames) --tries 3 (pods to try when one has no hardware WebGL)
                  --timeout 90 (minutes per pod) --gpu "<type>" (only that GPU type, still under the cap)

How the episode gets to the pod (2026-11-27):
  * the files the page really loads: tools/runpod/trace.js opens the episode here in software GL, renders it every 10 s
    and records each request (cached per code fingerprint in build/_runpod/);
  * code (web/engine, the episode, render.js, the timeline) + those assets go in the env var when they fit (MAX_BUNDLE:
    the pod API answers 500 at about 1.25 MB). Otherwise only tools/runpod rides there, and code + assets go as one
    plain tar in 8 MB chunks PUT to https://<podId>-8000.proxy.runpod.net/up/<i> with a random one-pod token, checked
    against its SHA-256 on the pod. The pod installs Chromium meanwhile, so the upload costs almost no pod time.
  * on the pod the same trace runs again with the GPU backend: a file that loaded here and not there stops the render.
  * Chrome on the pod runs with --disable-gpu-compositing (tools/runpod/run.sh): without it a layer not redrawn between
    frames was clobbered on NVIDIA/ANGLE (ep801's blue haze, 2026-11-28); with it the frames match this PC's.
Files under web/assets/models/local (licence: this PC only) never leave: such an episode renders locally. The exception is
local/acnh (Animal Crossing exports, allowed on RunPod by the user on 2026-11-28).

The key is the user env RUNPOD_API_KEY (Authorization: Bearer; never printed). If no GPU at or under the cap is
available, the upload fails, or the pod can't get hardware WebGL, render locally (make_episode.sh does that by itself;
tools/render_guarded.py for finals on this PC).
"""
import argparse
import base64
import hashlib
import io
import json
import os
import re
import secrets
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.request

CAP = 0.50   # the user's rule: never a GPU over $0.50 an hour
MAX_PRICE = min(float(os.environ.get("RUNPOD_MAX_PRICE", CAP)), CAP)
# The pod API takes the bundle as an env var and answers 500 when it is too big: 0.06 MB went through, 1.25 MB did not (2026-11-06).
MAX_BUNDLE = int(float(os.environ.get("RUNPOD_MAX_BUNDLE_MB", "1")) * 1e6)
CHUNK = 8 * 1024 * 1024
KEY = os.environ.get("RUNPOD_API_KEY", "proxy-injected")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "itt-render/1.1"
REST = "https://api.runpod.io/v2"   # REST v2 (rest.runpod.io/v1 is gone, 2026-11-27)
CODE = ["web/engine", "web/index.html", "web/fonts/README.txt", "render.js", "package.json", "tools/runpod"]


def api(method, url, body=None):
    req = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None,
                                 {"Authorization": f"Bearer {KEY}", "Content-Type": "application/json", "User-Agent": UA}, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        t = r.read()
        return json.loads(t) if t else {}


def gpu_prices():
    q = "{ gpuTypes { id securePrice communityPrice lowestPrice(input:{gpuCount:1}){ uninterruptablePrice stockStatus } } }"
    d = api("POST", "https://api.runpod.io/graphql", {"query": q})["data"]["gpuTypes"]
    out = []
    for g in d:
        for cloud, price in (("COMMUNITY", g.get("communityPrice")), ("SECURE", g.get("securePrice"))):
            if price and 0 < price <= MAX_PRICE and (g.get("lowestPrice") or {}).get("stockStatus"):
                out.append((price, cloud, g["id"]))
    return sorted(out)


# ---------- what the episode loads ----------

def code_files(ep):
    files = [f"web/episodes/{ep}.js"] + ([f"build/{ep}/timeline.json"] if os.path.exists(os.path.join(ROOT, "build", ep, "timeline.json")) else [])
    for p in CODE:
        full = os.path.join(ROOT, p)
        if os.path.isdir(full):
            for d, _, fs in os.walk(full):
                files += [os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, "/") for f in fs]
        else:
            files.append(p)
    return sorted(f for f in files if not f.endswith(".otf"))


def fingerprint(ep):
    h = hashlib.sha256()
    for f in code_files(ep):
        if f.startswith("tools/runpod/"):   # the pod's own scripts don't change what the page loads
            continue
        h.update(f.encode()); h.update(open(os.path.join(ROOT, f), "rb").read())
    for d, ds, fs in os.walk(os.path.join(ROOT, "web", "assets")):   # optional files (a sky plate added later) change it too
        ds.sort()
        for f in sorted(fs):
            h.update(os.path.relpath(os.path.join(d, f), ROOT).encode())
    return h.hexdigest()[:16]


def trace(ep):
    """The files the page requested (path -> status), from tools/runpod/trace.js; cached per code fingerprint."""
    cache = os.path.join(ROOT, "build", "_runpod", f"trace_{ep}_{fingerprint(ep)}.json")
    if os.path.exists(cache):
        return json.load(open(cache))
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    print(f"tracing {ep}'s assets (software GL, no GPU) ...", flush=True)
    env = {k: v for k, v in os.environ.items() if k not in ("RENDER_GL_ARGS", "RENDER_CHANNEL")}
    r = subprocess.run(["node", "tools/runpod/trace.js", ep, "--out", cache], cwd=ROOT, env=env,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=1800)
    print(r.stdout.strip().splitlines()[-1] if r.stdout.strip() else "", flush=True)
    if r.returncode != 0 or not os.path.exists(cache):
        raise RuntimeError("trace failed: " + r.stdout[-400:])
    return json.load(open(cache))


def heuristic_assets(ep):
    """The pre-trace rule: every web/assets file except avatars / models the episode doesn't name."""
    code = open(os.path.join(ROOT, f"web/episodes/{ep}.js"), encoding="utf-8").read()
    used = set(re.findall(r"\w+", code)) | {"farm_" + n for n in re.findall(r"farm\(['\"](\w+)", code)}
    out = ["web/fonts/Inter-Black.otf"]
    for d, _, fs in os.walk(os.path.join(ROOT, "web/assets")):
        for f in fs:
            p = os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, "/")
            m = re.match(r"web/assets/(?:avatars/(farm_\w+)|models/(?:local/)?(\w+)(?:/|$))", p)
            if "web/assets/models/local" in p or (m and (m.group(1) or m.group(2)) not in used):
                continue
            out.append(p)
    return sorted(out)


def asset_set(ep, use_trace=True):
    tr = None
    if use_trace:
        try:
            tr = trace(ep)
        except Exception as e:   # the page doesn't even load here: a pod would make wrong frames
            print("TRACE_FAILED (render locally, or --no-trace for the old file heuristic):", str(e)[-300:]); sys.exit(2)
    if tr is None:
        return heuristic_assets(ep), None
    code = set(code_files(ep))
    files = sorted(p for p, s in tr["files"].items() if s == 200 and p not in code and not p.startswith("node_modules/"))
    if tr.get("external"):
        print("note: the page also fetched from the internet:", tr["external"][:5])
    return files, tr


def tar_bytes(files, extra=None):
    """A deterministic plain tar (sorted, mtime 0) so the same files give the same SHA-256."""
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w", format=tarfile.USTAR_FORMAT) as tf:
        for name, data in sorted((extra or {}).items()):
            ti = tarfile.TarInfo(name); ti.size = len(data); ti.mode = 0o644
            tf.addfile(ti, io.BytesIO(data))
        for p in sorted(set(files)):
            data = open(os.path.join(ROOT, p), "rb").read()
            if p.endswith(".sh"):   # a Windows checkout (core.autocrlf) gives CRLF, which bash on the pod can't run
                data = data.replace(b"\r\n", b"\n")
            ti = tarfile.TarInfo(p); ti.size = len(data); ti.mode = 0o644
            tf.addfile(ti, io.BytesIO(data))
    return buf.getvalue()


def gz_b64(raw):
    import gzip
    return base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()


# ---------- pod ----------

def work_dir(a):
    d = a.work or os.path.join(ROOT, "build", a.ep)
    os.makedirs(d, exist_ok=True)
    return d


def state_file(a):
    return os.path.join(work_dir(a), "runpod.json")


def http(host, name, data=None, headers=None, method=None, timeout=600):
    req = urllib.request.Request(f"https://{host}/{name}", data, dict({"User-Agent": UA}, **(headers or {})), method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def upload(host, token, raw):
    n = (len(raw) + CHUNK - 1) // CHUNK
    t0 = time.time()
    while True:   # the proxy answers once serve.js is up (image pull + start: a few minutes)
        try:
            s = http(host, "assets.txt", timeout=30).decode().strip()
            break
        except Exception:
            if time.time() - t0 > 1200:
                raise RuntimeError("the pod's proxy never answered")
            time.sleep(10)
    print(f"pod up after {time.time() - t0:.0f} s ({s}); uploading {len(raw) / 1e6:.1f} MB in {n} chunk(s)", flush=True)
    t1 = time.time()
    for attempt in range(2):
        for i in range(n):
            part = raw[i * CHUNK:(i + 1) * CHUNK]
            for k in range(4):
                try:
                    s = http(host, f"up/{i}", part, {"X-Upload-Token": token, "X-Chunk-Size": str(len(part)),
                                                     "Content-Type": "application/octet-stream"}, "PUT", 300).decode().strip()
                    break
                except Exception as e:
                    if k == 3:
                        raise RuntimeError(f"chunk {i} failed: {e}")
                    time.sleep(5 * (k + 1))
        if s.startswith("ok"):
            print(f"assets uploaded in {time.time() - t1:.0f} s, checked on the pod", flush=True)
            return
        print("pod says:", s, "- sending again", flush=True)
    raise RuntimeError(f"upload not accepted: {s}")


class Fail(Exception):
    """RunPod can't be used for this render: the caller renders locally."""


def launch(a, skip=()):
    ep = a.ep
    files, tr = asset_set(ep, not a.no_trace)
    # web/assets/models/local stays on this PC, except the Animal Crossing exports (local/acnh): the user allowed those on
    # RunPod on 2026-11-28 ("it's ok to send the job or models to runpod, since this is not a commercial project")
    local_only = [f for f in files if f.startswith("web/assets/models/local") and not f.startswith("web/assets/models/local/acnh/")]
    if local_only:
        raise Fail(f"LOCAL_ONLY: the episode loads files whose licence keeps them on this PC: {local_only[:3]}")
    asize = sum(os.path.getsize(os.path.join(ROOT, f)) for f in files)
    extra = {"runpod_trace.json": json.dumps(tr).encode()} if tr else {}
    inline = gz_b64(tar_bytes(code_files(ep) + files, extra))
    if len(inline) <= MAX_BUNDLE:
        code, assets = inline, b""
        print(f"bundle {len(code) / 1e6:.2f} MB (code + {len(files)} assets inline)")
    else:
        # only the pod's own scripts ride in the env var; the episode's code and assets go up together
        boot = sorted(f for f in code_files(ep) if f.startswith("tools/runpod/"))
        code, assets = gz_b64(tar_bytes(boot, extra)), tar_bytes(code_files(ep) + files)
        print(f"bundle {len(code) / 1e6:.2f} MB inline (pod scripts); code + {len(files)} assets "
              f"{len(assets) / 1e6:.1f} MB by upload")
    options = [o for o in gpu_prices() if o[2] not in skip and (not a.gpu or o[2] == a.gpu)]
    if not options:
        raise Fail(f"NO_GPU_UNDER_CAP (${MAX_PRICE:.2f}/h)")
    print("candidates:", options[:8])
    pw = json.load(open(os.path.join(ROOT, "node_modules", "playwright", "package.json")))["version"] \
        if os.path.exists(os.path.join(ROOT, "node_modules", "playwright")) else os.environ.get("PW_VERSION", "1.63.0")
    token = secrets.token_hex(16)
    sha = hashlib.sha256(assets).hexdigest() if assets else ""
    nchunks = (len(assets) + CHUNK - 1) // CHUNK
    start = "set -e; mkdir -p /w && cd /w && echo \"$CODE_B64\" | base64 -d | tar xz; bash tools/runpod/run.sh"
    env = {"CODE_B64": code, "EP": ep, "PW_VERSION": pw, "WORKERS": str(a.workers), "NVIDIA_DRIVER_CAPABILITIES": "all",
           "FPS": str(a.fps), "SAMPLES": str(a.samples), "SCALE": str(a.scale), "OUTPUT": a.output,
           "DURATION": str(tr["duration"] if tr else json.load(open(os.path.join(ROOT, "build", ep, "timeline.json")))["duration"]),
           "UPLOAD_TOKEN": token, "ASSET_CHUNKS": str(nchunks), "ASSET_SHA256": sha}
    if a.frm is not None:
        env["FROM"] = str(a.frm)
    if a.to is not None:
        env["TO"] = str(a.to)
    for price, cloud, gpu in options[:10]:   # REST v2 takes one GPU type per request: cheapest first
        body = {"name": f"itt-render-{ep}", "image": "node:22-bookworm", "cloud": cloud, "disk": 30,
                "gpu": {"id": gpu, "count": 1}, "ports": ["8000/http"], "entrypoint": ["bash", "-c", start], "env": env}
        try:
            pod = api("POST", f"{REST}/pods", body)
        except urllib.error.HTTPError as e:
            print(f"{gpu} ({cloud}, ${price}/h): create failed {e.code} {e.read()[:160]!r}"); continue
        cost = pod.get("cost")
        print(f"pod {pod.get('id')} {cloud} {gpu} cost/h={cost}")
        if cost is None or float(cost) > MAX_PRICE:
            api("DELETE", f"{REST}/pods/{pod['id']}")
            print("deleted: over the price cap or no price"); continue
        host = f"{pod['id']}-8000.proxy.runpod.net"
        json.dump({"id": pod["id"], "host": host, "cost": float(cost), "cloud": cloud, "gpu": gpu, "created": time.time(),
                   "range": [a.frm, a.to], "fps": a.fps, "samples": a.samples}, open(state_file(a), "w"))
        if assets:
            try:
                upload(host, token, assets)
            except Exception as e:
                api("DELETE", f"{REST}/pods/{pod['id']}")
                raise Fail(f"UPLOAD_FAILED {e}; pod deleted, render locally")
        print("PROXY_HOST", host, flush=True)
        return gpu
    raise Fail("NO_GPU_AVAILABLE")


def delete(a):
    s = json.load(open(state_file(a)))
    try:
        api("DELETE", f"{REST}/pods/{s['id']}")
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
    mins = (time.time() - s["created"]) / 60
    usd = mins / 60 * s["cost"]
    print(f"deleted {s['id']} ({s.get('gpu')}): up {mins:.1f} min at ${s['cost']:.3f}/h = about ${usd:.3f} "
          "(RunPod bills by the second)", flush=True)
    with open(os.path.join(work_dir(a), "runpod_cost.jsonl"), "a") as f:
        f.write(json.dumps({"ep": a.ep, "pod": s["id"], "gpu": s.get("gpu"), "cost_h": s["cost"], "minutes": round(mins, 2),
                            "usd": round(usd, 4), "range": s.get("range"), "deleted": time.strftime("%Y-%m-%d %H:%M")}) + "\n")
    return usd


def fetch(a, what):
    s = json.load(open(state_file(a)))
    if what == "video":
        out = os.path.join(work_dir(a), "video_gpu.mp4")
        for k in range(4):   # streamed, retried: one stalled read through the proxy lost a finished render (ep873, 2026-12-04)
            try:
                req = urllib.request.Request(f"https://{s['host']}/video.mp4", None, {"User-Agent": UA}); n = 0
                with urllib.request.urlopen(req, timeout=120) as r, open(out, "wb") as f:
                    while True:
                        b = r.read(1 << 20)
                        if not b:
                            break
                        f.write(b); n += len(b)
                print("saved", out, n); break
            except Exception as e:
                print(f"video fetch try {k + 1} failed: {e}", flush=True)
                if k == 3:
                    raise
                time.sleep(10)
    else:
        if not a.frames_dir:
            sys.exit("--frames-dir is required for frames")
        data = http(s["host"], "frames.tar")
        os.makedirs(a.frames_dir, exist_ok=True)
        with tarfile.open(fileobj=io.BytesIO(data)) as tf:
            tf.extractall(a.frames_dir, filter="data")
        print("frames:", len([f for f in os.listdir(a.frames_dir) if f.endswith(".jpg")]), "in", a.frames_dir)


def render(a):
    """launch, wait, fetch, delete; a pod without hardware WebGL (NOGPU) is deleted and the next one tried."""
    skip, total = [], 0.0
    for attempt in range(a.tries):
        gpu = launch(a, skip)
        s = json.load(open(state_file(a)))
        try:
            t0, st = time.time(), ""
            while time.time() - t0 < a.timeout * 60:
                try:
                    st = http(s["host"], "status.txt", timeout=60).decode().strip()
                except Exception:
                    st = st or "?"
                print(time.strftime("%H:%M:%S"), st, flush=True)
                if st.startswith(("DONE", "NOGPU", "FAILED")):
                    break
                time.sleep(15)
            for f in [f"render_{w}.log" for w in range(a.workers)] + ["trace.log", "probe.txt", "assets.txt", "gpu_mem.log"]:   # the pod's logs
                try:
                    open(os.path.join(work_dir(a), "pod_" + f), "wb").write(http(s["host"], f, timeout=60))
                except Exception:
                    pass
            if st.startswith("DONE"):
                if a.output in ("video", "both"):
                    fetch(a, "video")
                if a.output in ("frames", "both"):
                    fetch(a, "frames")
                return
            if not st.startswith("NOGPU"):
                raise Fail(f"POD_{st or 'TIMEOUT'} (logs: {work_dir(a)}/pod_*)")
            print(f"{gpu}: no hardware WebGL on that host, trying another", flush=True)
            if attempt:   # one more try on the same type first: hosts differ
                skip.append(gpu)
        finally:
            total += delete(a)
            print(f"RunPod spend so far ${total:.3f}", flush=True)
    raise Fail("NO_HARDWARE_GL after %d pods" % a.tries)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["render", "launch", "status", "fetch", "delete", "assets"])
    ap.add_argument("ep")
    ap.add_argument("--fps", type=float, default=30)
    ap.add_argument("--samples", type=int, default=int(os.environ.get("RENDER_SAMPLES", 1)))
    ap.add_argument("--scale", type=float, default=1)
    ap.add_argument("--from", dest="frm", type=int)
    ap.add_argument("--to", type=int)
    ap.add_argument("--output", choices=["video", "frames", "both"], default="video")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--work")
    ap.add_argument("--no-trace", action="store_true")
    ap.add_argument("--what", choices=["video", "frames"], default="video")
    ap.add_argument("--frames-dir")
    ap.add_argument("--gpu", help="only this GPU type (still under the cap)")
    ap.add_argument("--tries", type=int, default=3, help="render: pods to try when one has no hardware WebGL")
    ap.add_argument("--timeout", type=float, default=90, help="render: minutes to wait for one pod")
    a = ap.parse_args()
    if a.fps == int(a.fps):
        a.fps = int(a.fps)
    try:
        if a.cmd == "launch":
            launch(a)
        elif a.cmd == "render":
            render(a)
    except Fail as e:
        print(e); sys.exit(2)
    if a.cmd in ("launch", "render"):
        return
    elif a.cmd == "assets":   # what would ship, without a pod
        files, tr = asset_set(a.ep, not a.no_trace)
        size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in files)
        print(f"{len(files)} files, {size / 1e6:.1f} MB ({'trace' if tr else 'heuristic'})")
        for f in files:
            print(" ", f)
    elif a.cmd == "status":
        s = json.load(open(state_file(a)))
        pod = api("GET", f"{REST}/pods/{s['id']}")
        print("pod:", pod.get("status"), "cost/hr:", pod.get("cost"), f"up {(time.time() - s['created']) / 60:.1f} min")
        for f in ("status.txt", "assets.txt", "gpu.txt", "probe.txt"):
            try:
                print(f"{f}:", http(s["host"], f, timeout=60).decode().strip())
            except Exception as e:
                print(f"{f}: (unavailable: {e})")
    elif a.cmd == "fetch":
        fetch(a, a.what)
    elif a.cmd == "delete":
        delete(a)

if __name__ == "__main__":
    main()
