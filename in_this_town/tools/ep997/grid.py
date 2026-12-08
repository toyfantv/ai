import sys
from PIL import Image
n=sys.argv[2:];c=min(5,len(n));w=380 if c>3 else 620;h=w*16//9;o=Image.new('RGB',(c*w,-(-len(n)//c)*h))
for i,k in enumerate(n): o.paste(Image.open(f'build/ep997/{k}.jpg').resize((w,h)),(i%c*w,i//c*h))
o.save(sys.argv[1])
