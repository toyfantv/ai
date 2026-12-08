import sys
from PIL import Image
import glob,os
# sheet.py out.jpg cols w t...
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); h=w*16//9; ts=sys.argv[4:]
d=os.path.join(os.path.dirname(__file__),'../../build/ep973/stills/')
rows=-(-len(ts)//cols); im=Image.new('RGB',(cols*w,rows*h))
import numpy as np
for i,t in enumerate(ts):
    a=Image.open(d+'t_%.2f.jpg'%float(t)).convert('RGB'); g=np.asarray(a.convert('L')); print(t,round(g.mean()),'clip %.1f%%'%((g>250).mean()*100))
    im.paste(a.resize((w,h)),(i%cols*w,i//cols*h))
im.save(out,quality=88)
