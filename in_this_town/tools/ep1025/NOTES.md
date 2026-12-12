# ep1025: How a Log Becomes a Raft (remake of YouTube yw_E9dojmwk, HowItsBuilt, 63.4 s, 9:16)

The Short's original audio (copied unchanged) over a three.js remake, beat for beat: he shoves a log off a palm beach and sits
on it; it rolls him off (impact frame, splash); six more logs drop in, drift apart, get roped (LASHING, mono beat); they twist;
two crossbeams (CROSSBEAMS, mono); waves wash over him; a raised deck pole by pole; the current spins the raft away; the
steering oar (mono); slow drift; the A-frame mast rises and the square sail drops and fills (speed lines, mono); pushed
sideways; daggerboards pushed down (mono); the sun burns (sweat, sun disc); a hut of leaves; rope rubbing through (fibres);
a groove cut with a knife (chips), the rope sinks in; 1947: a crew of six sails it; DAY 1 -> 101 while the sun sweeps;
"That's how it's built" (everyone cheering, troll face).

- Director `web/episodes/ep1025.js`; kit `web/engine/raft1025.js` (the raft in raft-local metres: logs, ropes, grooves, beams,
  deck, oar, mast + billowing sail, daggerboards, hut, knife). Beach = isles.js makeIsland + palms / bushes / rocks; sea =
  alca1021.js sea (opaque, no ghosting); gulls = skiff821.js.
- People ride in `W.ride` (the raft's pose without its scale): `bpm()` returns WORLD points through the parent, so the IK
  works on a moving, rolling raft. The roll-off beat rolls W.ride about the log's axis.
- Words: video-farm `assets/youtube/yw_E9dojmwk/analysis/words.json`. One-word captions ("dagger boards" joined as
  "Daggerboards"); labels drawn by the director in `#lbl`.
- Cast: farm_ep30_boy (hero, orange shirt, Alti faces + troll face at the end), crew farm_omar / kai / leo / ethan / jake
  (farm_fisherman and farm_noah are creatures: don't use them as people).
- Seated poses: `sitFlat` needs hips at seat + 0.13 m or the legs sink through the deck (checked side-on).
- Build: `python tools/ep1025/mkep.py`; stills `bash tools/ep1025/st.sh <scale> <t...>` / `shots.sh <name> <t...>`
  (`RENDER_QUERY=rcam=x,y,z,lx,ly,lz,fov` = a raft-local camera); render `python tools/runpod_render.py render ep1025 --fps 60
  --samples 1`; finish `python tools/ep1025/finish.py`; video-farm `python tools/finalize.py how_a_log_becomes_a_raft
  --take recordings/how_a_log_becomes_a_raft/ep1025 --recipe story --cuts 9x16 --no-captions`.
