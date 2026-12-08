# ep930: Studio Safety Day (original kids'-TV parody, 17.8 s, 9:16) -> final studio_safety_day_507
Lead: Gus the Huggosaurus, an original felt triceratops made and rigged in Tripo (web/assets/models/tripo930_gus). New lines
(lines.json, TikTok voices) and a synthesized soundtrack (mix.py).
    python tools/ep930/voice.py ; python tools/ep930/mix.py
    python tools/runpod_render.py render ep930 --fps 60 --samples 1 ; python tools/ep930/finish.py
Gotcha: Tripo's biped faces +x (turned in loadGus); the jaw is a morph target over the lower beak.
