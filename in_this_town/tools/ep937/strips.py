# frame-step strips of the fast moments: python tools/ep937/strips.py
import cv2, numpy as np
c=cv2.VideoCapture('build/ep937/video_gpu.mp4'); R=[]
for t in [1.12,7.72,8.40,9.33,17.18,18.9,28.3,35.2,40.28,43.4,44.05,50.68,56.25,57.22]:
    c.set(cv2.CAP_PROP_POS_FRAMES,round(t*60)); L=[]
    for i in range(20):
        f=c.read()[1]
        if i%2==0: L.append(cv2.resize(f,(216,384)))
    cv2.putText(L[0],f'{t}',(4,24),0,.8,(0,255,0),2); R.append(np.hstack(L))
for k in (0,1): cv2.imwrite(f'build/ep937/strips{k}.jpg',np.vstack(R[k*7:k*7+7]))
c.set(cv2.CAP_PROP_POS_FRAMES,0); S=[]; i=0; C=0
while True:
    ok,f=c.read()
    if not ok: break
    if i%30==0: S.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).mean()); C+= (f.min(2)>=250).mean()*100
    i+=1
print('luma',np.mean(S),'clip%',C/len(S))
