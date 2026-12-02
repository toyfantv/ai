"""glbinfo.py <glb>: node names + mesh names + per-node world bbox (rough, via trimesh if present)"""
import sys, json, struct
f=open(sys.argv[1],'rb'); f.read(12); n=struct.unpack('<I',f.read(4))[0]; f.read(4); j=json.loads(f.read(n))
print('nodes',len(j.get('nodes',[])),'meshes',len(j.get('meshes',[])),'materials',len(j.get('materials',[])))
for i,nd in enumerate(j['nodes'][:80]):
    print(i, nd.get('name'), 'mesh' if 'mesh' in nd else '', nd.get('children',[])[:8], [round(x,2) for x in nd.get('translation',[])], [round(x,2) for x in nd.get('scale',[])])
for m in j['materials'][:40]: print('mat', m.get('name'))
