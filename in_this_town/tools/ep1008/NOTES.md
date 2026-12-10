# ep1008: "Gotham Chess mates you in real life" (remake of YouTube vx7hLjIz9dw, fiddydinky, on its original audio)
The original is a 3D animation in one attic gaming bedroom, shot as one take of whip pans plus one hard cut (19.93 s).
This keeps its beats on the original soundtrack: the player at his desk, he jumps up when he sees the streamer watching,
the GUESS THE ELO stream (a live webcam inset), the rook sac, the blunder, "You Lost", hands up, the empty webcam, the knock,
the troll face ("a cheeky boy"), he hides in the closet, a giant marble rook flies in and smashes it, he turns to marble
and shatters like a taken piece. The streamer is a generic stand-in avatar (farm_ep31_teen), not the real person.
Hero: farm_jake_blue with his hair recoloured blond (blond()). Props + room: engine/chess1008.js (procedural, metres x S).
Captions: three-word groups, the spoken word yellow, swears censored with one * (mkep.py from faster-whisper word times).
    python tools/ep1008/mkep.py ; python tools/runpod_render.py render ep1008 --fps 60 --samples 1 ; python tools/ep1008/finish.py
Gotchas:
- S = his hip height / 0.7 m (blocky Roblox proportions); with 0.9 the room was tiny round him.
- The stone() restore must skip the Alti face material (it has an emissiveMap), or every frame resets the face to neutral.
- Whip pans are eased between camera keys: check the path does not pass through his head (1.9 s) or the PC tower.
- The webcam inset is a render target of a little room at x +60 m; the sun's shadow is off for that render (deterministic).
