# ep942: How To Free A Tractor Stuck In Mud (remake of YouTube RBvYNSXb3-Y, Zack D. Films, on its original audio)
Everything is procedural: the tractor, field, sack, rope and clods are in web/engine/tractor942.js (no third-party models).
    python tools/ep942/mkep.py ; python tools/runpod_render.py render ep942 --fps 60 --samples 1 ; python tools/ep942/finish.py
Stills: SZ=360 COLS=6 bash tools/ep942/shots.sh <name> <t...>  (RENDER_QUERY="dbgcam=x,y,z,lx,ly,lz,fov" for a free camera)
- The rope is rebuilt each frame: knot on the rim's ring, over the sidewall, round the tread to a departure point at the bottom
  rear, then along the ground to the sack. The wheel's spin decides how much rope is wound in, which moves the sack.
- Units: the tractor is built in metres in a group scaled by M = 3.3; the farm avatars are made at scale 1.2 to match.
