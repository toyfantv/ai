"""RULE-001 (ep401) final frames on the GTX 1060, in bursts (LIM-002's supervisor): the card throttles to 139 MHz near 78 C, so
the workers are stopped when the clock drops to that and started again once it has cooled (existing frames are skipped).
Holds the shared gpu lock for the whole run and gives it back at the end.   python build/ep401/render_supervised.py [first last]"""
import json, math, os, re, subprocess, sys, time
ROOT = r'D:\Claude\itt-renderer\in_this_town'; os.chdir(ROOT)
LOCK = r'D:\Claude\crash-sandbox\tools\studio_lock.py'; OWNER = 'rule-001'; EP = 'ep401'
N = math.ceil(json.load(open(f'build/{EP}/timeline.json'))['duration'] * 60)
A, B = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, N)
FR = os.path.join('build', EP, 'frames'); os.makedirs(FR, exist_ok=True)
W = 3; step = math.ceil((B - A) / W); RANGES = [(A + i * step, min(B, A + (i + 1) * step)) for i in range(W)]


def gpu():
    try:
        o = subprocess.run(['nvidia-smi', '--query-gpu=temperature.gpu,clocks.current.graphics', '--format=csv,noheader,nounits'], capture_output=True, text=True).stdout.split(',')
        return int(o[0]), int(o[1])
    except Exception:
        return 0, 9999


def have(i): return os.path.exists(os.path.join(FR, f'{i:05d}.jpg'))
def count(): return sum(have(i) for i in range(A, B))
def missing(a, b): return any(not have(i) for i in range(a, b))


def start():
    env = {**os.environ, 'FPS': '60', 'RENDER_SAMPLES': '4'}
    return [subprocess.Popen(['node', 'render.js', 'frames', EP, '60', str(a), str(b), '1'], env=env, stdout=open(f'build/{EP}/render_{i}.log', 'a'), stderr=subprocess.STDOUT)
            for i, (a, b) in enumerate(RANGES) if missing(a, b)]


def stop(ps):
    for p in ps:
        subprocess.run(['taskkill', '/PID', str(p.pid), '/T', '/F'], capture_output=True)


def lock(cmd, *a):
    return subprocess.run([sys.executable, LOCK, cmd, OWNER, '--lock', 'gpu', *a], capture_output=True, text=True)


r = lock('acquire', '--wait', '14400', '--note', 'RULE-001 final render (three.js, bursts)')
if r.returncode:
    print('no gpu lock:', r.stdout, r.stderr); sys.exit(1)
print(f'gpu lock acquired; frames {A}..{B} of {N}', flush=True)
t0 = time.time(); burst = 0; total = B - A


def cool(first=False):
    """Never wait for cooling without a limit (the card idles at 69-73 C with Studio and OBS open): a burst starts at once
    unless the card is at 76 C or more; after a stop, again at 72 C or after three minutes, whichever comes first."""
    w0 = time.time()
    while time.time() - w0 < 180:
        T, C = gpu()
        if first and T < 76:
            break
        if T <= 72 and (first or time.time() - w0 > 15):
            break
        time.sleep(5)
    lock('beat'); return time.time() - w0


try:
    cool(True)
    while count() < total and burst < 200:
        burst += 1; ps = start(); slow = 0; b0 = time.time(); c0 = count(); beat = time.time()
        if not ps:
            break
        while any(p.poll() is None for p in ps):
            time.sleep(4); T, C = gpu()
            slow = slow + 1 if (C <= 160 and time.time() - b0 > 25) else 0
            if slow >= 2:
                break
            if time.time() - beat > 120:
                lock('beat'); beat = time.time()
        stop(ps); lock('beat')
        T, C = gpu(); print(f'burst {burst}: {count() - c0} frames in {time.time() - b0:.0f} s, {count()}/{total}, gpu {T} C {C} MHz', flush=True)
        if count() >= total:
            break
        w = cool(); print(f'  waited {w:.0f} s, gpu {gpu()[0]} C', flush=True)
finally:
    lock('release')
for f in os.listdir(FR):
    if f.endswith('.tmp.jpg'):
        os.remove(os.path.join(FR, f))
print(f'done: {count()}/{total} frames in {(time.time() - t0) / 60:.1f} min', flush=True)
