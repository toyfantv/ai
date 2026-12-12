import sys,glob
from PIL import Image
d,out=sys.argv[1],sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 8
fs=sorted(glob.glob(d+'/t_*.jpg'),key=lambda f:float(f.split('t_')[-1][:-4]))
ims=[Image.open(f) for f in fs]; w,h=ims[0].size; W=240; H=int(h*W/w)
rows=(len(ims)+cols-1)//cols; s=Image.new('RGB',(cols*W,rows*H))
for k,i in enumerate(ims): s.paste(i.resize((W,H)),((k%cols)*W,(k//cols)*H))
s.save(out,quality=88); print(len(ims))
