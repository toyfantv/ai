#!/usr/bin/env python3
"""ep816: Sketchfab API helper (the MCP server timed out this session). The key is the user env SKETCHFAB_API_KEY (never printed).
    python tools/ep816/sf.py search "<query>" [n]       downloadable CC BY / CC0 models: uid, licence, faces, name, author
    python tools/ep816/sf.py get <uid> <name> "<used for>"   -> web/assets/models/<name>/model.glb + LICENCE.md"""
import json, os, sys, urllib.parse, urllib.request, pathlib, zipfile, io, shutil
KEY = os.environ.get('SKETCHFAB_API_KEY') or ''
if not KEY:
    try:
        import winreg
        KEY = winreg.QueryValueEx(winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment'), 'SKETCHFAB_API_KEY')[0]
    except Exception: pass
H = {'Authorization': f'Token {KEY}'}
def js(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60))
def search(q, n=12):
    out = []
    for lic in ['cc0', 'by']:
        u = 'https://api.sketchfab.com/v3/search?' + urllib.parse.urlencode({'type': 'models', 'q': q, 'downloadable': 'true', 'license': lic, 'count': 24, 'sort_by': '-likeCount'})
        for r in js(u)['results']:
            out.append((r['uid'], lic, r.get('faceCount'), r['likeCount'], r['name'][:60], r['user']['displayName'][:24]))
    for x in out[:int(n)]: print(*x, sep=' | ')
def get(uid, name, used):
    d = js(f'https://api.sketchfab.com/v3/models/{uid}')
    dl = js(f'https://api.sketchfab.com/v3/models/{uid}/download')
    dst = pathlib.Path('web/assets/models') / name; dst.mkdir(parents=True, exist_ok=True)
    if 'glb' in dl:
        (dst / 'model.glb').write_bytes(urllib.request.urlopen(dl['glb']['url'], timeout=300).read())
    else:
        z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(dl['gltf']['url'], timeout=300).read()))
        tmp = pathlib.Path('build/ep816/_sfz') / name; shutil.rmtree(tmp, ignore_errors=True); z.extractall(tmp)
        gl = next(tmp.rglob('*.gltf'))
        import subprocess
        subprocess.run(['npx', 'gltf-pipeline', '-i', str(gl), '-o', str(dst / 'model.glb')], check=True, shell=True)
    lic = d['license']
    (dst / 'LICENCE.md').write_text(f"# {d['name']}\n\n\"{d['name']}\" by {d['user']['displayName']}, {d['viewerUrl']}, licensed under {lic['label']} ({lic.get('url','')}).\n"
        f"Downloaded 2026-12-01 through the Sketchfab API for ep816 (LITE-001); used unmodified ({used}).\n", encoding='utf8')
    print('ok', name, (dst / 'model.glb').stat().st_size // 1024, 'KB', lic['label'], d.get('faceCount'))
if __name__ == '__main__':
    {'search': search, 'get': get}[sys.argv[1]](*sys.argv[2:])
