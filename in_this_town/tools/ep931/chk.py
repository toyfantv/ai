import glob
from PIL import Image
f=sorted(glob.glob('build/ep931/chk/*.jpg'));w,h=288,512
o=Image.new('RGB',(w*9,h*((len(f)+8)//9)))
for i,x in enumerate(f): o.paste(Image.open(x).resize((w,h)),(i%9*w,i//9*h))
o.save('build/ep931/chk.png')
