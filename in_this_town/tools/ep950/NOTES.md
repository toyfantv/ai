# ep950: How Did WW2 Guns Fire Through Propellers? (remake of YouTube 8yqGuA4wgNc, Cutaway Lab, on its original audio)
The Spitfire and Spandau are the original's own CC BY Sketchfab models (web/assets/models/sf950_*), re-exported through Blender
(three.js dropped KHR_materials_pbrSpecularGlossiness) with the prop split into Hub + Blade_U/L/D/R. Blades break with
clipping planes (stub + flying tip clone). Sky: engine/sky950.js (scrolling puff sprites).
    python tools/ep950/mkep.py ; python tools/runpod_render.py render ep950 --fps 60 --samples 1 ; python tools/ep950/finish.py
Stills: SZ=360 COLS=6 bash tools/ep950/shots.sh <name> <t...> -> build/ep950/<name>.jpg
