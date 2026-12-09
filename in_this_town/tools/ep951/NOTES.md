# ep951: "Why Do Drummers Cut a Hole in a Brand-New Drum?" (remake of YouTube 6fD_fCZGPmo, FlashIQ, on its original audio)
The original is real footage (twelve clips of people melting / cutting bass-drum ports); this is an animated explainer that keeps
its twelve shots and their cut times. Everything is procedural (engine/drum951.js): drums with a port-melt head shader (uHole,
uRing glow, uScorch, uCut for the knife), hot cup / bottle with a heat ring, oven mitts, knife, kick mics, arrows, smoke, air.
Sets dress with Polyfork openplan / neighborhood parts. Captions: one word each from faster-whisper word times.
    python tools/ep951/mkep.py ; python tools/runpod_render.py render ep951 --fps 60 --samples 1 ; python tools/ep951/finish.py
Gotchas: a mitt posed from the forearm floats beside the cup: pressAt() puts the mitt's palm on the cup and the hand inside it.
Props added to a set group are offset by the group's x: keep moving props (mics) in the scene root.
