"""Take the caustic speckle (sun off the brass ring) off a white plinth: an ellipse, painted in from its edge. NAME:cx,cy,rx,ry"""
import sys,shutil,os,numpy as np,cv2
for a in sys.argv[1:]:
    n,b=a.split(':');cx,cy,rx,ry=map(int,b.split(','));p=f'/root/work/out/f/{n}.png';raw=f'/root/work/out/raw/{n}.png'
    if not os.path.exists(raw): shutil.copy(p,raw)
    im=cv2.imread(raw);m=np.zeros(im.shape[:2],np.uint8);cv2.ellipse(m,(cx,cy),(rx,ry),0,0,360,255,-1);out=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
    bl=cv2.GaussianBlur(out,(0,0),4);k=cv2.GaussianBlur(m,(0,0),2)[...,None]/255.;out=(out*(1-k)+bl*k).astype(np.uint8);cv2.imwrite(p,out)
