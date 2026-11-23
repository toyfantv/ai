"""LORE-002: put a Ponlai panorama strip and / or an establishing clip (video-farm tools/ponlai_pano.py outputs in
D:\Claude\crash-sandbox\shots\ponlai) where the director reads them.
    python tools/ep122_ponlai.py --pano <name> --clip <name> [--fps 60]
pano -> web/assets/ponlai/lore002_sky.jpg + .json (the strip's mapping and the sun's elevation)
clip -> build/ep122/clip/NNNNN.jpg + info.json (each frame's camera in the set's metres, the fov Ponlai drew with)"""
import argparse, json, os, pathlib, shutil
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = pathlib.Path(r"D:\Claude\crash-sandbox\shots\ponlai"); ROOT = pathlib.Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(); ap.add_argument("--pano"); ap.add_argument("--clip"); ap.add_argument("--fps", type=float, default=60); a = ap.parse_args()
if a.pano:
    im = Image.open(SRC / f"{a.pano}.png").convert("RGB"); meta = json.loads((SRC / f"{a.pano}.json").read_text())
    out = ROOT / "web" / "assets" / "ponlai"; im.save(out / "lore002_sky.jpg", quality=93, subsampling=0)
    meta["source"] = f"Ponlai (MIT, github.com/HuberyLL/ponlai) panorama, video-farm tools/ponlai_pano.py pano {a.pano}"
    (out / "lore002_sky.json").write_text(json.dumps(meta, indent=1), newline="\n")
    print("pano", im.size, "sun", round(meta["elevation"], 2), "el", round(meta["el_min"], 1), round(meta["el_max"], 1))
if a.clip:
    d = SRC / a.clip; info = json.loads((d / "info.json").read_text()); out = ROOT / "build" / "ep122" / "clip"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for f in info["frames"]:
        Image.open(d / f["file"]).convert("RGB").save(out / f["file"].replace(".png", ".jpg"), quality=95, subsampling=0)
    info["fps"] = a.fps
    (out / "info.json").write_text(json.dumps(info), newline="\n")
    print("clip", len(info["frames"]), "frames, vfov", round(info["frames"][0]["vfov"], 2), "worst pose error", max(f.get("off", 0) for f in info["frames"]), max(f.get("ang", 0) for f in info["frames"]))
