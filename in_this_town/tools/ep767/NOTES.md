# ep767: You've Rowed Four Thousand Miles (UNH-008)

Script: `D:\Claude\crash-sandbox\stories\scripts\UNH-008_youve_rowed_four_thousand_miles.md`;
brief: `UNH-002-006_PRODUCTION_BRIEF.md` beside it. 9:16, 60 fps, 60.27 s (20 narrator lines, a 1.2 s tail).

## Files
- `web/episodes/ep767.js`: the episode (four sets: the café garden with the fountain, the street, the bay with the pier
  and the seaplane, the open sea / the planet; cast poses, 44 shots, the whirlpool climax, colour vs mono, ponlook finish).
- `web/engine/rowed767.js`: the built props (bouquet, the two cards that open, café table, teacup, pen, the fountain with
  its water, hedges, the swan topiary, straw hat, shears, the thumbs-up glove, movers' bibs, seaplane, fish school, the
  winking fish, the planet, wake dots, crisp packet, the REBOUND name board, rackets). `wrapS` scales each prop by S (3.4)
  and forwards its handles (`set`, `update`, ...): the wrapper's local units are metres.
- `episodes/ep767_youve_rowed_four_thousand_miles.json`: 20 narrator lines (Antoni, `el:ErXwobaYiN019PkySvjV`, pitch
  1.1, tempo 1.12) + caption highlights; written by `tools/ep767/mkjson.py` (`--fit` places each line on the script's
  time; the "someone ... about her hedges" pause is two clips a second apart).
- `tools/ep767/`: `mkjson.py`, `st.sh` (stills on the Intel graphics), `sheet.py`, `mids.py` (one mid-time per shot),
  `clip.sh` / `clipcheck.sh` / `clipsheet.py` (the clipping review), `mix.py` (sound + music -> `build/ep767/mix.wav`),
  `finish.py` (mux, master to -14 LUFS, audit, final sheet, the take folder for finalize.py).
- Music: `D:\Claude\crash-sandbox\assets\music\rowed_four_thousand_miles\bed_a.mp3` (Lyria 3 Pro, $0.08, 171 s: ukulele,
  nylon guitar, pizzicato, glockenspiel). In from frame 0, duller (low-passed, -2 dB) for the flashback, cut dead on
  "round", out for the circle / whirlpool / flight / landing, back on the song's own ending from "She is still kind".
- Plates: `web/assets/ponlai/ep767_sea0..5.jpg` (golden-hour open sea, Ponlai; only 0, 1, 5 used: 2-4 have islands),
  `ep767_storm.jpg` (overcast storm, for the circle shots only). Licences: `web/assets/polyfork/LICENCE_ep767.md`.

## Cast
Lead `farm_trend_rich_boy` (Alti Wyre faces; skin darkens to a sunburn after the trip), crush `farm_trend_oldmoney_girl`
(Alti Wyre faces, no `lash:` eyes). Villagers (local-only models, never committed or uploaded, never named on screen):
the horse gardener (straw hat, shears, a white glove for the thumbs-up), two tigers in movers' bibs carrying the house,
the dodo seaplane pilot (cap, salute). Villager unit = 0.8 x the lead's height.

## Ponlai (every shot)
- Sky: `skyRing` (homework761) with per-plate gains. Garden / bay: the `fight_sky` ring (gains 1.07, .99, .99, .95,
  2.6, 2.53). Sea: the three open-sea plates round the horizon (mirrored on the second half; `?seagain=` per plate,
  default 1, 1, .9, .9, .9, 1). The storm plate ring only for `c_top`, `c_ant`, `c_lip`, `c_plunge`, `c_beam`
  (`W.isStorm`), with ENV_STORM lighting on the same shots (shot-based, so no mid-shot change).
- The stage's own sky sphere (r ~530 m round the origin) is hidden when the camera is outside it (out at sea it showed
  as a big blue ball behind the flying boat).
- Finish: `heightFog(scene, { colour '#cddff0', density 0.0011, top 2.0, falloff 0.014 })` with `hookAll()` (sprites and
  points get `fog = false`), `installPonlai(ctx, { key 0.24, strength 0.4, maxEV 0.6, localTone { hinge 0.2, high
  0.26, low 0.16, width 100 }, shadowContrast { pivot 0.05, slope 0.1 }, lut { white [1, .995, .985], shadows tint
  [-.004, .002, .012] sat .96, mids tint [.004, .002, -.002] sat 1.04, highs tint [.01, .006, -.006] sat .97, contrast
  .08, a skin band (hue 32) } })`, then the impact pass and colormono (the flashback is monochrome except the bouquet
  and card 1; a colour burst on the pier).
- No halo: the local tone's base made edge-aware in this episode's HDR pass (ep762's fix, 24 log-luminance-weighted taps
  on three rings; ponlook.js untouched; `?oldlt=1` = the old base). 100% crops new vs old at 24.43 / 36.04 / 49.61 /
  54.67 in `build/ep767/halo/crops.jpg`: no pale ring on either side of the dark jacket / hair / helmet edges against the
  sky and the hedges. Grade clarity 0.12. The transparent VFX (vortex, helix beams, lightning, sparkles, the globe group)
  carry `userData.noAO`.

## Clipping review (2026-11-29, before the full render)
Geometric probe `bash tools/ep767/clip.sh <t...>` (`?clipchk=1`): every visible character's vertices against the café
table, the fountain wall, the ground, the boat's floor / sides / thwart and the house floor (the tigers). It found the
lead sitting 5 cm into the boat's thwart (raised 6 cm) and the crush's toes 2-6 cm into the fountain wall at the rim
(her spot moved 0.12 m out). After the fixes all 35 moments read "none" (3.98 ... 59.8).
Three angles (`clipcheck.sh` shot / +90 / -90, `build/ep767/clipA.jpg`, `clipB.jpg`): 3.98 walk with the bouquet, 5.43
the offer, 6.87 writing, 8.17 / 8.6 the card across the table, 14.23 / 15.72 seated, the sip, 18.81 / 19.4 the shuffle
and sit, 21.87 the tigers under the house, 23.08 the lead in the doorway, 24.43 / 25.33 the pier, 27.9 the drop into the
boat, 29.55 / 31.24 seated in the boat with the rackets, 52.19 / 52.7 / 53.45 the second card over the rim, 54.67 the
horse's shears and glove, 56.07 the card tucked away, 59.03 the boat over the rim. Fixed from them: the tucked card's
hand covered his mouth (now at the jacket's side).

## Shot fixes in the last pass
- The card inserts (`W.overCard`): the camera sat inside the lead's head (black blob); now 0.27 m in front of the card
  (fov 50), aimed at the text page (the card's +x).
- `g_swan`: wider, the horse whole; the glove on the free hoof (the shears are in the other), raised with `armUp`, set out
  from the body so the thumb clears the snout.
- `f_two`: an over-the-shoulder two-shot (the empty chair B no longer fills the frame). `c_arc`: a low chase beside the
  flying boat (sky only behind; the beam hidden for that shot).

## Script deviations
- The lead appears in the house's open front doorway (the house model has a doorway, no usable upstairs window).

## Debug
- `RENDER_QUERY="probe=1"` positions per still; `clipchk=1`; `alt=&altY=&altF=`; `dbgcam=x,y,z,lx,ly,lz,fov`; `vis=1`
  lists visible scene children near the camera (or huge); `oldlt=1`; `clar=`; `seagain=`; `meet=`.

## Sound
`tools/ep767/mix.py`: ProSoundEffects clips reused from the sibling caches (sea lap, harbour gulls, wind, birds, splash,
thud, creaks, latch, crumple, clothes, scrape...) plus synthesised oar strokes, pen scribble, the seaplane's prop drone,
thunder, the whirlpool roar, a falling whistle on the drop, grass scrapes as he rows across the lawn, drips. Wordless
blips for the horse, the tigers and the pilot. Music ducked -7 dB under the narrator, the bed at -15 dB.

## Final (2026-11-29)
`youve_rowed_four_thousand_miles_403_9x16.mp4` / `_16x9.mp4` (403 replaced 401, now in recordings/finals/_old: see the skirt below) (recordings/finals, Drive `Video Farm Finals`, and
`output/Relatable_Originals/ROW767_YouveRowedFourThousandMiles_*`): 60.275 s, 60 fps, 1080x1920 / 1920x1080 (blurred
fill), -13.9 LUFS, -3.0 dBTP, decodes clean. Rendered on the GTX 1060 under the gpu lock (owner ep767) in 118 min
(21.9 min of it cooling, 39 pauses), after waiting for ep766's lock. Transcript (faster-whisper small): every line as
written (whisper hears "rowed" as "rode", and "forget her" as "forget them" under the music; the clip alone reads "her").
Moodreel on the final: 45 shots, mean 1.34 s, longest 2.48 s (g_out), shortest 0.03 s (the impact frame at the plunge);
between the references (WougJ0JXP4U mean 0.95 s, PWtIXobUd9E 2.07 s).

## The crush's skirt (403, 2026-11-29)
After 401 (the coordinator's check, two sibling videos had a girl reading as unclothed): front / back / side stills of
`farm_trend_oldmoney_girl` showed her cropped sweater over bare skin-coloured hips and upper legs (only a thin navy hem:
the layered pleated skirt is missing from the export). `skirtLegs()` in ep767.js (ep765's plaidBottoms approach)
repaints the skin pixels of her two UpperLeg textures as navy pleats; stills checked standing (front / back / side) and
seated (her legs parallel, knees together, under the table). The lead (`farm_trend_rich_boy`) is fully clothed (jacket
and trousers). The garden frames (193-1287, 2830-3616) were re-rendered (22 min, gpu lock), then finish.py and
finalize.py again: 403, 60.275 s, 60 fps, -13.9 LUFS, -3.0 dBTP.
