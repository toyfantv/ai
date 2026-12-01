# ep771: UNH-012 "Your Crush Asks to Borrow a Pencil"

Script: crash-sandbox `stories/scripts/UNH-012_your_crush_asks_to_borrow_a_pencil.md` (104 words, 31.18 s, 17 pictures,
~3.4 words/s). Director `web/episodes/ep771.js`, props / effects `web/engine/school771.js`, model check page
`web/episodes/chk771.js` (`node render.js stills chk771 0.3 <n>`, `?view=front|side|top`).

## Pipeline

    python tools/ep771/narr.py            # narration (Liam, eleven-v4, OpenRouter) -> episodes/ep771_your_crush_borrow_pencil.json + build/ep771/timeline.json
    python tools/ep771/fetch.py           # Roblox ProSoundEffects clips -> build/ep771/sfx
    bash tools/ep771/st.sh ep771 0.3 <t...>        # stills (Intel graphics); RENDER_QUERY passes debug options
    PYTHONPATH=C:/tools/Manim/Lib/site-packages python tools/ep771/mix.py
    bash tools/ep771/render_intel.sh ep771         # 1871 frames, 60 fps, 4 sub-frames, three workers
    python tools/ep771/finish.py                   # 9:16 + 16:9 blurred fill, -14 LUFS, audit.json, take folder
    (crash-sandbox) python tools/finalize.py your_crush_asks_to_borrow_a_pencil --take recordings/your_crush_asks_to_borrow_a_pencil/ep771 --recipe pencil --cuts 9x16,16x9

Debug query options: `lineup=<deg>[,seated]` (cast on the teal backdrop), `dbgcam=x,y,z,lx,ly,lz,fov` (set-local metres),
`orbit=<deg>,<k>[,dy]` (swing the shot's camera round its look point), `clipchk=1`, `probe=1`, and the light knobs
(`kcl kof kpa kdet hk hk2 hhem hx cx ox px`, defaults measured below).

## Things that bit

- **The desk model faces local +x** (the seat, ASIENTO1, sits 0.16 m behind the desk centre, top 0.38 m): `rotation.y = PI/2`
  turns pupils to face the board (-z). Measure the seat from the ASIENTO1 node, not SILLA (its box is the whole set).
- **The swan scan stands on a black museum disc that is part of the main mesh.** setup() drops every triangle wholly in the
  bottom 7.5% of its height (`swancut`), so the legs end at the disc's top and touch the floor. Brightened x1.25.
- **Wall-facing actions (the sharpener, the calendar)** always show the back from a room camera: shoot them along the wall
  in profile, and turn the head to camera (`neck.rotation.y` < 0 turns him to his right). The calendar moved to the office's
  side wall for this; the window behind shows the day skip.
- **Avatar yaw**: yaw 0 faces +z; a positive yaw turns the face toward +x. The crush leaning toward the lead is `PI + k`.
- The tech-boy avatar's black face mask (an accessory, `t_acc_Accessory_Black_Mask...`) hides the cartoon mouth: hidden on
  the lead (blush, grin read).
- A `MeshBasicMaterial` must not get an `emissiveMap` (three.js throws in refreshUniformsCommon).
- Euler order: a prop spun about its own long axis needs `rotation.order = 'YXZ'` (the baguette in the sharpener).
- The narrow hero locker (0.41 m) cannot hold the janitor without his shoulders passing through: he stands just out of it.

## Light (measured on the shot stills, bright.py: L*)

Every shot L* 36-55 with at most ~5% clipped pixels (the target from the ep769 rebuild: L* 40-60, under 5%): classroom
41-43, corridor 36-41 (the janitor shot 36.7 / 5.2% clipped: a white swan on white tiles), gym 52-54, office 42-53, PA booth
39, detention 43. The auto key (ponlook) is clamped, so the speakers / glint / fair shots get a per-shot scene exposure
(`SHOTX`) as well as a key trim (`SHOTK`). Keys: one shadowed spot per room (corridor, gym floods, PA) or the sun through the blinds (classroom, office);
a warm / cool rim per set; dust motes in the sunbeams; ponlook local tone + LUT.
