"""Contrast of every line of text with what is really behind it: the same picture drawn without letters. The worst tenth of the pixels counts."""
import json,glob,numpy as np
from PIL import Image
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def L(a): return lin(np.asarray(a,float)/255)@np.array([.2126,.7152,.0722])
low=[];n=0
for f in sorted(glob.glob('bg/*.json')):
    im=np.array(Image.open(f[:-4]+'png').convert('RGB'))
    for t in json.load(open(f)):
        x,y,w,h=[int(round(t[k])) for k in 'xywh'];b=im[max(y,0):y+h,max(x,0):x+w].reshape(-1,3)
        if not len(b): continue
        fg=float(L(np.array([int(t['c'][i:i+2],16) for i in(1,3,5)])));bg=L(b);r=(np.maximum(bg,fg)+.05)/(np.minimum(bg,fg)+.05);v=float(np.percentile(r,10));n+=1
        need=4.5 if t['z']>=24 else 5.5
        if v<7: low.append((round(v,2),f[3:-5],t['z'],t['l'][:40]))
print(n,'lines of text');[print(*x) for x in sorted(low) if x[0]<5.5];print('between 5.5 and 7:',len([x for x in low if x[0]>=5.5]))
