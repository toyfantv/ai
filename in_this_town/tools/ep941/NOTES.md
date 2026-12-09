# ep941: a parody purple dinosaur (remake of YouTube uY3boilc6Nk on its original audio, copied bit for bit)
The lead was made and rigged in Tripo (web/assets/models/tripo941_dino): the face (eyes, lids, brows, mouth cards) is built in ep941.js and laid on the muzzle by ray casts.
    python tools/ep941/mkep.py ; python tools/runpod_render.py render ep941 --fps 60 --samples 1 ; python tools/ep941/finish.py
Gotcha: ray cast a baked triangle soup, not the SkinnedMesh (60 s page loads).
