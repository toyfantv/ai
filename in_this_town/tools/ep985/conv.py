"""blender -b --disable-autoexec --python conv.py -- in.glb out.glb : plain GLB (no Draco, JPEG textures)"""
import bpy, sys
a, b = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a)
for im in bpy.data.images: print('IMG', im.name, tuple(im.size), im.file_format)
for m in bpy.data.materials: m.name = m.name.split('.')[0] if m.name.startswith(('Body','Lashes','Muzzle','Tongue')) else m.name
bpy.ops.export_scene.gltf(filepath=b, export_format='GLB', export_image_format='JPEG', export_draco_mesh_compression_enable=False)
