# ep1006 His Friends Buried Him In The Sand (YouTube o-NE34mX3GQ, AuraRoblox)
Final: crash-sandbox recordings/finals/his_friends_buried_him_in_the_sand/his_friends_buried_him_in_the_sand_538_9x16.mp4
(1080x1920 60 fps, 28.6 s, original audio copied; -14.7 LUFS, peak -1.4 dB; luma 131.6 -> 120.6 after gamma 0.859).
Render: runpod_render.py render ep1006 --fps 60 --samples 1 on an RTX 3070 at $0.13/h, 3.9 min, about $0.008.
Build: python tools/ep1006/mktl.py (timeline + mix), RunPod render, python tools/ep1006/finish.py, then finalize.py
--take recordings/his_friends_buried_him_in_the_sand/ep1006 --recipe story --cuts 9x16 --no-captions.
Gotchas: the polar ground's triangles must face up (winding a0,a1,b0 / a1,b1,b0) or GTAO's front-face prepass sees the
buried body through the sand; the sea is a plane clipped at the tide line so it never pools in hollows inland; the
bubble's picture needs its own water disc during the render-target pass; LatheGeometry mounds need a material clone
with vertexColors off (else black).
