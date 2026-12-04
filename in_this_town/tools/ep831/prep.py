"""ep831 (remake of YouTube Short qY-PKN5g3aM, "How Electrical Outlets Work", a ZackD-style 3D short, 24 s): build/ep831/timeline.json
+ mix.wav. The soundtrack is the reference's original audio as it is (video-farm assets/youtube/qY-PKN5g3aM/orig.wav). Nothing is
spoken in it (faster-whisper finds no words, only music and effects), so there are no captions, as in the reference."""
import json, os, shutil, subprocess
VF = os.environ.get('VIDEO_FARM_DIR', 'D:/Claude/crash-sandbox')
REF = f'{VF}/assets/youtube/qY-PKN5g3aM'
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{REF}/orig.wav']).decode().strip())
os.makedirs('build/ep831', exist_ok=True)
json.dump({'lines': [], 'captions': [], 'scenes': {}, 'duration': round(DUR, 3), 'audio': 'mix.wav'}, open('build/ep831/timeline.json', 'w'), indent=1)
shutil.copy(f'{REF}/orig.wav', 'build/ep831/orig.wav'); shutil.copy(f'{REF}/orig.wav', 'build/ep831/mix.wav')
print('duration', DUR)
