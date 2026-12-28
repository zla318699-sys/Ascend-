"""Single bright grains left in the glass: small spots much lighter than what is round them."""
import sys,os,shutil,numpy as np,cv2
from scipy.ndimage import label,find_objects
for n in sys.argv[1:]:
    p=f'/root/work/out/f/{n}.png';raw=f'/root/work/out/raw/{n}.png'
    if not os.path.exists(raw): shutil.copy(p,raw)
    im=cv2.imread(raw);g=im.astype(int).max(-1);md=cv2.medianBlur(im,21).astype(int).max(-1);m=(g-md>14).astype(np.uint8);lab,k=label(m);keep=np.zeros_like(m);c=0
    for i,s in enumerate(find_objects(lab),1):
        h,w=s[0].stop-s[0].start,s[1].stop-s[1].start
        if h<=11 and w<=11: keep[s]|=(lab[s]==i).astype(np.uint8);c+=1
    keep=cv2.dilate(keep,np.ones((5,5),np.uint8));cv2.imwrite(p,cv2.inpaint(im,keep,3,cv2.INPAINT_TELEA));print(n,c,'spots')
