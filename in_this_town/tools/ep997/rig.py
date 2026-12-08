"""The crocodile's rig (web/assets/models/sf997_croc/model.glb -> rig.json): per-vertex lower-jaw and head weights (bytes, base64),
the faces of its left eyeball (removed on the fake one). Frame: x side, y up, z toward the snout (the glb's own x, z, -y / 100)."""
import json, struct, base64, numpy as np
D = 'web/assets/models/sf997_croc/'
d = open(D + 'model.glb', 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]
p = J['meshes'][0]['primitives'][0]
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]; k = {'SCALAR': 1, 'VEC3': 3}[a['type']]; st = bv.get('byteStride') or k * t().nbytes
    return np.stack([np.frombuffer(B, t, k, o + j * st) for j in range(a['count'])])
V = acc(p['attributes']['POSITION']).astype(float); F = acc(p['indices']).reshape(-1, 3).astype(int)
P = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1) / 100
key = {}; wi = np.array([key.setdefault(tuple(q), len(key)) for q in np.round(P, 4)]); par = list(range(len(key)))
def f(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for a, b, c in wi[F]: par[f(a)] = f(b); par[f(b)] = f(c)
comp = np.array([f(i) for i in wi]); u, cn = np.unique(comp, return_counts=True); big = u[cn.argmax()]
ss = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
jaw = ss(11.0, 15.7, P[:, 2]) * np.where(P[:, 2] > 15.75, P[:, 1] < 5.52, 1 - ss(4.4, 6.6, P[:, 1]))
head = ss(9.0, 15.0, P[:, 2]) * np.where(P[:, 2] > 15.75, P[:, 1] >= 5.52, ss(4.4, 6.6, P[:, 1]))
eye = []
for k in u:
    m = comp == k; q = P[m]
    if k != big and q[:, 2].min() > 15: up = q[:, 1].max() > 5.7; jaw[m] = 0 if up else 1; head[m] = 1 if up else 0
    if k != big and 14 < q[:, 2].min() < 14.6 and q[:, 1].min() > 8.5:
        head[m] = ss(9, 15, 14.7); jaw[m] = 0
        if q[:, 0].mean() > 0: eye = np.where(m[F[:, 0]])[0].tolist()
b = lambda a: base64.b64encode(np.round(a * 255).astype(np.uint8).tobytes()).decode()
json.dump({'n': len(P), 'jaw': b(jaw), 'head': b(head), 'eye': eye}, open(D + 'rig.json', 'w'))
print(len(P), len(eye))
