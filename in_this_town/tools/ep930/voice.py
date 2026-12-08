"""ep930: Gus's newly written lines in TikTok voices -> build/ep930/voice/NN.wav"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, 'D:/Claude/crash-sandbox/tools')
import tts
R = Path(__file__).resolve().parents[2]
for l in json.loads((R / 'tools/ep930/lines.json').read_text(encoding='utf8')):
    o = R / f"build/ep930/voice/{l['id']:02d}.wav"
    if not o.exists(): tts.tiktok(l['text'], l['voice'], o)
    d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(o)], capture_output=True, text=True).stdout.strip()
    print(l['id'], l['who'], d, l['text'])
