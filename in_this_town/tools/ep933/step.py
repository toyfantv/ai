# step.py <out> <start s>:<step frames>:<count> ...   frame-step rows from build/ep933/frames
import sys
from PIL import Image
rows=[]
for a in sys.argv[2:]:
    s,d,n=a.split(':'); f0=round(float(s)*60); rows.append([Image.open(f'build/ep933/frames/{f0+int(d)*i:05d}.jpg').resize((200,356)) for i in range(int(n))])
S=Image.new('RGB',(200*max(map(len,rows)),356*len(rows)))
for j,r in enumerate(rows):
    for i,im in enumerate(r): S.paste(im,(200*i,356*j))
S.save(sys.argv[1])
