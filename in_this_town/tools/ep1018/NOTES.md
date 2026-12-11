# ep1018: "1s vs 1h" (remake of YouTube xDnToe-5KYc, Capybluh, on its original audio)
A noob "cooks" a shrimp on a skewer with a hair dryer for 1 second / 1 minute / 10 minutes / 1 hour (56.3 s, 9:16). The only on-screen
text is the Short's own timer bar (1s 1m 10m 1h, the current one green), a DOM bar in the episode. No TTS, no word captions.
Beats: 0 aim (troll face) | 2.27 CU 1 s | 4.27 the raw shrimp leaps off the skewer, hops round, onto his head, down and away | 12.0 CU 1 min |
17.4 one brow up | 18.9 bites it raw (Nausea, Regret, snooze) | 28.2 CU 10 min, it turns orange + steam | 34.7 eats happy (Awesome, Cheerful, Omg) |
43.4 CU 1 h, the dryer right over it, it chars black (embers, smoke) | 52.0 frown, it crumbles to ash (54.0), UGH.
Set kit: engine/shrimp1018.js (code-built shrimp with cook stages + crumble, hair dryer, oak table running toward the camera so nothing
shows under it, warm kitchen with an evening window + pendants), Polyfork kitchen props (LICENCE_ep1018.md). Noob = farm_noob at 1.5 m.
    python tools/ep1018/mkep.py ; python tools/runpod_render.py render ep1018 --fps 60 --samples 1 ; python tools/ep1018/finish.py
Gotchas:
- The table must not reach under the noob (he stood inside its footprint once): its back edge is at z -0.5, his torso front at -0.51.
- IK'd resting arms on an R6 noob turned into floating "diamonds" at the frame edges: hang them with plain rotations instead.
- Ember emissive on the charring shrimp read as a red / pink shrimp: keep it at 0.35 x and short (47.3-49.6).
