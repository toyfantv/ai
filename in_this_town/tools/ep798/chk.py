"""chk.py <outdir> name:t:x,y,z,lx,ly,lz,fov ... : close-up debug stills (dbgcam) on the Intel graphics -> <outdir>/<name>_<t>.jpg + sheet.jpg"""
import glob, os, shutil, subprocess, sys
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
env = dict(os.environ, RENDER_GL_ARGS='["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-gpu"]')
for spec in sys.argv[2:]:
    name, t, cam = spec.split(':')
    for f in glob.glob('build/ep798/stills/*.jpg'): os.remove(f)
    env['RENDER_QUERY'] = f'dbgcam={cam}'
    subprocess.run(['node', 'render.js', 'stills', 'ep798', '0.35', t], env=env, capture_output=True)
    for f in glob.glob('build/ep798/stills/*.jpg'): shutil.copy(f, os.path.join(out, f'{name}_{t}.jpg'))
subprocess.run([sys.executable, 'tools/ep798/strip.py', os.path.join(out, '*.jpg'), os.path.join(out, '..', os.path.basename(out) + '_sheet.jpg')])
