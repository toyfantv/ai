"""Blender turnaround of Gus: front / 3-4 / side / back. blender -b -P turn.py -- model.glb outdir"""
import bpy, sys, math
from mathutils import Vector
src, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
P = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' for c in o.bound_box]
lo = Vector(map(min, zip(*P))); hi = Vector(map(max, zip(*P))); c = (lo + hi) / 2; h = max(hi - lo); print('BOUNDS', lo, hi)
for o in bpy.data.objects:
    if o.type == 'ARMATURE': print('BONES', [(b.name, [round(x, 3) for x in o.matrix_world @ b.head_local]) for b in o.data.bones])
s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .75, .7, 1)
L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = 2; L.rotation_euler = (.8, .2, .4); s.collection.objects.link(L)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam
s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.cycles.device = 'CPU'; s.render.resolution_x = 420; s.render.resolution_y = 520
for i, a in enumerate((-90, -45, 0, 90)):
    r = math.radians(a); cam.location = c + Vector((math.cos(r), math.sin(r), .12)) * h * 2.1; cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{out}/turn_{i}.png'; bpy.ops.render.render(write_still=True)
