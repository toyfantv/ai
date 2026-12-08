import sys,json
from faster_whisper import WhisperModel
m=WhisperModel("base.en",device="cpu",compute_type="int8")
seg,_=m.transcribe(sys.argv[1],word_timestamps=True,beam_size=1,temperature=0,condition_on_previous_text=False,vad_filter=False)
out=[]
for s in seg:
    print(f"{s.start:.2f}-{s.end:.2f} {s.text}",flush=True)
    for w in s.words: out.append([w.word.strip(),round(w.start,2),round(w.end,2)])
json.dump(out,open(sys.argv[2],"w"))
print(" ".join(f"{w}@{a}" for w,a,b in out))
