#!/usr/bin/env bash
# Runs inside the RunPod pod (started by tools/runpod_render.py): the code is unpacked in /w already.
# Serves :8000 at once (status.txt, the asset upload, then video.mp4 / frames.tar), installs Chromium while the
# episode's assets upload (ASSET_CHUNKS > 0), finds a hardware WebGL backend, checks with the asset trace that every
# file the page loaded on the home PC loads here too, renders frames [FROM, TO) at FPS with SAMPLES sub-frames, and
# encodes the video (whole episode) and/or packs the frames (OUTPUT = video | frames | both).
cd /w; mkdir -p out
st() { echo "$*" > out/status.txt; echo "[status] $*"; }
node tools/runpod/serve.js out 8000 &
st "setup"
export DEBIAN_FRONTEND=noninteractive
FPS=${FPS:-30}; SAMPLES=${SAMPLES:-1}; SCALE=${SCALE:-1}; OUTPUT=${OUTPUT:-video}
npx -y "playwright@$PW_VERSION" install --with-deps chromium >out/install.log 2>&1 || true
apt-get update -qq && apt-get install -y -qq ffmpeg fonts-inter libegl1 libgl1 libvulkan1 >/dev/null 2>&1
npm i --no-save --silent "playwright@$PW_VERSION" three@0.170.0 >/dev/null 2>&1
nvidia-smi -L > out/gpu.txt 2>&1
if [ "${ASSET_CHUNKS:-0}" -gt 0 ]; then
  st "waiting for assets"
  for ((i=0; i<1800; i++)); do grep -q '^ok' out/assets.txt 2>/dev/null && break; sleep 1; done
  grep -q '^ok' out/assets.txt || { st "FAILED assets $(cat out/assets.txt)"; sleep infinity; }
fi
# the home PC's Inter ships with the assets (identical captions); the distro's copy only if it didn't
[ -f web/fonts/Inter-Black.otf ] || { mkdir -p web/fonts; cp /usr/share/fonts/opentype/inter/Inter-Black.otf web/fonts/ 2>/dev/null; }
CHOSEN=""
# --disable-gpu-compositing: WebGL stays on the GPU, the page is composited in software. Without it, on NVIDIA through
# ANGLE/EGL a layer that isn't redrawn between frames (an overlay canvas, static DOM) is clobbered from the second frame on
# (ep801, 2026-11-28: a blue haze over every frame after a worker's first; with it the frames match the home PC's).
for combo in \
  'chromium|["--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE,DefaultANGLEVulkan","--ignore-gpu-blocklist","--enable-gpu","--disable-gpu-compositing"]' \
  'chromium|["--use-gl=angle","--use-angle=gl-egl","--ignore-gpu-blocklist","--enable-gpu","--disable-gpu-compositing"]' \
  '|["--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE,DefaultANGLEVulkan","--ignore-gpu-blocklist","--disable-gpu-compositing"]' \
  '|["--use-gl=egl","--ignore-gpu-blocklist","--disable-gpu-compositing"]'; do
  ch="${combo%%|*}"; args="${combo#*|}"
  r=$(RENDER_CHANNEL="$ch" RENDER_GL_ARGS="$args" timeout 90 node render.js probe 2>&1 | tail -1)
  echo "probe [$ch] $args -> $r" >> out/probe.txt
  if echo "$r" | grep -qi nvidia; then CHOSEN="$combo"; break; fi
done
if [ -z "$CHOSEN" ]; then st "NOGPU"; sleep infinity; fi
export RENDER_CHANNEL="${CHOSEN%%|*}" RENDER_GL_ARGS="${CHOSEN#*|}"
if [ -f runpod_trace.json ]; then   # the home PC's trace: every file that loaded there must load here
  st "checking assets"
  node tools/runpod/trace.js "$EP" --step "$(node -e "console.log(require('./runpod_trace.json').times[1]||1e9)")" --out out/trace.json >out/trace.log 2>&1
  miss=$(node -e "const a=require('./runpod_trace.json').files,b=(()=>{try{return require('./out/trace.json').files}catch{return null}})();
    if(!b){console.log('trace failed');process.exit()}
    console.log(Object.keys(a).filter(k=>a[k]===200&&b[k]!==200).slice(0,8).join(' '))")
  if [ -n "$miss" ]; then st "FAILED missing $miss"; sleep infinity; fi
fi
N=$(node -e "console.log(Math.ceil(${DURATION:-0}*$FPS))")   # the page's own duration (tools/runpod_render.py)
FROM=${FROM:-0}; TO=${TO:-$N}; [ "$TO" -gt "$N" ] && TO=$N
W=${WORKERS:-4}; PER=$(( (TO - FROM + W - 1) / W )); T=$((TO - FROM))
export RENDER_SAMPLES="$SAMPLES"; unset RENDER_FRAMES_DIR; FR=build/$EP/frames; mkdir -p "$FR"
st "rendering 0/$T"
nvidia-smi --query-gpu=memory.used,memory.total,utilization.gpu --format=csv,noheader -l 5 > out/gpu_mem.log 2>&1 &
for ((w=0; w<W; w++)); do
  a=$((FROM + w*PER)); b=$((FROM + (w+1)*PER)); [ "$b" -gt "$TO" ] && b=$TO; [ "$a" -ge "$b" ] && continue
  node render.js frames "$EP" "$FPS" "$a" "$b" "$SCALE" > out/render_$w.log 2>&1 &
done
while pgrep -f "render.js frames" >/dev/null; do st "rendering $(ls $FR 2>/dev/null | grep -vc tmp)/$T"; sleep 10; done
c=$(ls $FR 2>/dev/null | grep -vc tmp)
if [ "$c" -lt "$T" ]; then st "FAILED frames $c/$T"; sleep infinity; fi
if [ "$OUTPUT" != video ]; then st "packing frames"; tar cf out/frames.tar -C $FR . || { st "FAILED pack"; sleep infinity; }; fi
if [ "$OUTPUT" != frames ]; then
  st "encoding"
  ffmpeg -y -loglevel error -framerate "$FPS" -start_number "$FROM" -i "$FR/%05d.jpg" -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p out/video.mp4 \
    || { st "FAILED encode"; sleep infinity; }
fi
st "DONE"
sleep infinity
