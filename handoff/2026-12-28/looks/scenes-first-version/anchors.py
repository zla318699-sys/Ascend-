import lab,json
from lab import *
for nm in('desk','deskm','studio','studiom','today','todaym'):
    fn,o,t,fv,w,h,cy=CAM[nm]; S,at,cb=fn(); r=lambda p:[round(x) for x in project(p,o,t,fv,w,h,cy)]
    print(nm,w,h)
    for id,a in at.items():
        rz=RZ.get(id,0); c=lambda x,y,z:r(move(np.array([[x,y,z]]),a,0)[0]); print(' ',id,'top quad',c(-W/2,D/2,.65),c(W/2,D/2,.65),c(W/2,-D/2,.65),c(-W/2,-D/2,.65),'ports',{i:r(port(a,i,0,rz)) for i in range(1,7)})
    for k_,v in cb.items(): print('  cable',k_,[r(p) for p in v[::23]])
