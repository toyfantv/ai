# sheet of a video: python srcsheet.py <video> <out> <t0> <t1> <step> [cols]
import sys,cv2,numpy as np
v,o,a,b,s=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:6]); cols=int(sys.argv[6]) if len(sys.argv)>6 else 8; W=270;H=480
c=cv2.VideoCapture(v); f=c.get(5); want=[a+i*s for i in range(int((b-a)/s+1e-6))]; ims=[]; n=0;k=0
while k<len(want):
    if not c.grab(): break
    if n>=round(want[k]*f):
        _,im=c.retrieve(); im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA); cv2.rectangle(im,(0,0),(86,24),(0,0,0),-1); cv2.putText(im,f"{want[k]:.2f}",(2,19),0,.65,(0,255,255),2); ims.append(im);k+=1
    n+=1
while len(ims)%cols: ims.append(np.zeros((H,W,3),np.uint8))
cv2.imwrite(o,np.vstack([np.hstack(ims[i:i+cols]) for i in range(0,len(ims),cols)]),[1,85])
