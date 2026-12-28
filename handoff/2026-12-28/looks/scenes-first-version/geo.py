import numpy as np, trimesh, mitsuba as mi
mi.set_variant('llvm_ad_rgb')
from mitsuba import ScalarTransform4f as T
rng=np.random.default_rng(7)
def lin(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
    return [float(x) for x in np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)]
def rgb(h,k=1): return {'type':'rgb','value':[x*k for x in lin(h)]}
def mesh(name,v,f,n=None,bsdf=None):
    import os; os.makedirs('/tmp/ply',exist_ok=True); fn=f'/tmp/ply/{os.getpid()}_{name}.ply'
    v=np.asarray(v,'<f4'); f=np.asarray(f,'<i4'); vn=np.hstack([v,np.asarray(n,'<f4')]) if n is not None else v
    F=np.empty(len(f),dtype=[('c','u1'),('i','<i4',3)]); F['c']=3; F['i']=f
    pr='xyz'; h='ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%len(v)+''.join(f'property float {c}\n' for c in 'xyz')+(''.join(f'property float n{c}\n' for c in 'xyz') if n is not None else '')+'element face %d\nproperty list uchar int vertex_indices\nend_header\n'%len(f)
    open(fn,'wb').write(h.encode()+vn.tobytes()+F.tobytes()); return {'type':'ply','filename':fn,'bsdf':bsdf}
def rbox(w,d,h,r,seg=16):
    s=trimesh.creation.uv_sphere(radius=1,count=[seg+1,seg*2]); p=s.vertices
    V=[];N=[]
    for x in(-1,1):
        for y in(-1,1):
            for z in(-1,1):
                k=(p[:,0]*x>=-1e-6)&(p[:,1]*y>=-1e-6)&(p[:,2]*z>=-1e-6); q=p[k]
                V.append(q*r+np.array([x*(w/2-r),y*(d/2-r),z*(h/2-r)])); N.append(q)
    V=np.vstack(V);N=np.vstack(N)
    H=trimesh.Trimesh(V,process=False).convex_hull if False else __import__('scipy.spatial',fromlist=['x']).ConvexHull(V,qhull_options='QJ Pp')
    F=H.simplices.copy(); c=V[F]; fn=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]); ctr=c.mean(1)
    flip=(fn*(ctr)).sum(1)<0; F[flip]=F[flip][:,::-1]
    return V,F,N
def move(v,at=(0,0,0),rz=0,n=None):
    c,s=np.cos(rz),np.sin(rz); R=np.array([[c,-s,0],[s,c,0],[0,0,1]])
    v=v@R.T+np.array(at); return (v,n@R.T) if n is not None else v
def tube(P,r,seg=20):
    P=np.asarray(P,float); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]
    u=np.cross(t[0],[0,0,1]); 
    if np.linalg.norm(u)<1e-3:u=np.array([1,0,0.])
    u/=np.linalg.norm(u); V=[];N=[]
    a=np.linspace(0,2*np.pi,seg,endpoint=False)
    rr=np.broadcast_to(np.asarray(r,float),(len(P),))
    for i in range(len(P)):
        u=u-t[i]*(u@t[i]); u/=np.linalg.norm(u); w=np.cross(t[i],u)
        d=np.cos(a)[:,None]*u+np.sin(a)[:,None]*w; V.append(P[i]+d*rr[i]); N.append(d)
    F=[]
    for i in range(len(P)-1):
        for j in range(seg):
            k=(j+1)%seg; A,B,C,D=i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j; F+=[[A,B,C],[A,C,D]]
    return np.vstack(V),np.array(F),np.vstack(N)
def bez(p,n=60):
    p=[np.array(x,float) for x in p]; t=np.linspace(0,1,n)[:,None]
    return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]
def lathe(prof,seg=96):
    prof=np.array(prof,float); a=np.linspace(0,2*np.pi,seg,endpoint=False)
    d=np.gradient(prof,axis=0); nn=np.stack([d[:,1],-d[:,0]],1); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
    V=np.vstack([np.stack([r*np.cos(a),r*np.sin(a),np.full(seg,z)],1) for r,z in prof])
    N=np.vstack([np.stack([x*np.cos(a),x*np.sin(a),np.full(seg,z)],1) for x,z in nn])
    F=[]
    for i in range(len(prof)-1):
        for j in range(seg):
            k=(j+1)%seg;A,B,C,D=i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j;F+=[[A,B,C],[A,C,D]]
    return V,np.array(F),N
def smooth(prof,n=8):
    from scipy.interpolate import splprep,splev
    p=np.array(prof,float).T; tck,_=splprep(p,s=0,k=min(3,p.shape[1]-1)); return np.array(splev(np.linspace(0,1,n*p.shape[1]),tck)).T
def leaf(L,W,base,az,el,droop=.6,fold=.35,twist=0,ns=36,nw=14,wave=.03,ph=0):
    """leaf from base going in azimuth az, elevation el, bending down by droop (radians over its length)"""
    s=np.linspace(0,1,ns); ang=el-droop*s**1.3
    dx=np.cos(ang);dz=np.sin(ang); X=np.concatenate([[0],np.cumsum((dx[1:]+dx[:-1])/2)*(s[1]-s[0])])*L; Z=np.concatenate([[0],np.cumsum((dz[1:]+dz[:-1])/2)*(s[1]-s[0])])*L
    w=W*np.clip(np.sin(np.pi*np.clip(s,0,1)**.78),0,None)**.9*(1-.15*s)+W*.03*(1-s)
    q=np.linspace(-1,1,2*nw+1); V=[]
    for i in range(ns):
        nrm=np.array([-np.sin(ang[i]),0,np.cos(ang[i])])
        for u in q:
            y=u*w[i]*np.cos(fold*(1-.4*s[i])); up=abs(u)**1.4*w[i]*np.sin(fold*(1-.4*s[i]))+wave*L*np.sin(9*s[i]+ph+2*u)*abs(u)**2*.6 - (.012*L if abs(u)<1e-6 else 0)
            V.append(np.array([X[i],y,Z[i]])+nrm*up)
    V=np.array(V); m=2*nw+1;F=[]
    for i in range(ns-1):
        for j in range(m-1): A=i*m+j;F+=[[A,A+1,A+m+1],[A,A+m+1,A+m]]
    if twist: 
        c,s_=np.cos(twist),np.sin(twist); V[:,1],V[:,2]=V[:,1]*c-V[:,2]*s_,V[:,1]*s_+V[:,2]*c
    V=move(V,base,az); F=np.array(F); tm=trimesh.Trimesh(V,F,process=False); return V,F,tm.vertex_normals.copy()
def join(parts):
    V=[];F=[];N=[];o=0
    for v,f,n in parts: V.append(v);F.append(np.asarray(f)+o);N.append(n);o+=len(v)
    return np.vstack(V),np.vstack(F),np.vstack(N)
def rect(name,origin,ex,ey,bsdf=None,emit=None):
    o,ex,ey=map(lambda a:np.array(a,float),(origin,ex,ey)); n=np.cross(ex,ey);n/=np.linalg.norm(n)
    M=np.eye(4);M[:3,0]=ex/2;M[:3,1]=ey/2;M[:3,2]=n;M[:3,3]=o
    d={'type':'rectangle','to_world':mi.ScalarTransform4f(M)}
    if bsdf:d['bsdf']=bsdf
    if emit:d['emitter']={'type':'area','radiance':{'type':'rgb','value':emit}}
    return d
def plastic(h,rough=.3,k=1,spec=1): return {'type':'twosided','b':{'type':'principled','base_color':rgb(h,k),'roughness':rough,'specular':.5*spec}}
def metal(h,rough=.25): return {'type':'twosided','b':{'type':'principled','base_color':rgb(h),'roughness':rough,'metallic':1.0,'specular':.5}}
def leafmat(h,rough=.45,tr=.7): return {'type':'principledthin','base_color':rgb(h),'roughness':rough,'diff_trans':tr,'eta':1.45,'spec_trans':0.0}
def tone(img,exp=1.0,gamma_lift=0):
    a=np.maximum(np.array(img)[...,:3]*exp,0)
    # gentle filmic shoulder that leaves values under .6 alone
    k=.72; b=np.where(a<k,a,k+(1-k)*(1-np.exp(-(a-k)/(1-k))))
    s=np.where(b<=.0031308,b*12.92,1.055*b**(1/2.4)-.055); return (np.clip(s,0,1)*255+.5).astype(np.uint8)
def camera(org,tgt,fov,w,h,spp,ap=0,focus=None,up=(0,0,1),axis='x',cy=None):
    cy=h/2 if cy is None else cy; full=int(round(2*max(cy,h-cy)))
    c={'type':'thinlens' if ap else 'perspective','fov':fov,'fov_axis':axis,'to_world':T().look_at(origin=list(org),target=list(tgt),up=list(up)),
       'film':{'type':'hdrfilm','width':w,'height':full,'crop_offset_x':0,'crop_offset_y':int(round(full/2-cy)),'crop_width':w,'crop_height':h,'rfilter':{'type':'gaussian'},'pixel_format':'rgb'},'sampler':{'type':'independent','sample_count':spp}}
    if ap:c['aperture_radius']=ap;c['focus_distance']=float(np.linalg.norm(np.array(org)-np.array(focus if focus is not None else tgt)))
    return c
def project(pt,org,tgt,fov,w,h,cy=None,axis='x'):
    cy=h/2 if cy is None else cy
    o,t=np.array(org,float),np.array(tgt,float);f=t-o;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f)
    d=np.array(pt,float)-o;z=d@f;k=(w if axis=='x' else h)/2/np.tan(np.radians(fov)/2);return [float(w/2+k*(d@r)/z),float(cy-k*(d@u)/z)]

def clean(im,passes=1):
    """take out single bright grains: a pixel much brighter than the middle of its neighbours"""
    from scipy.ndimage import median_filter
    im=np.array(im)[...,:3].copy()
    for _ in range(passes):
        md=np.stack([median_filter(im[...,c],5) for c in range(3)],-1); L=im.mean(-1);M=md.mean(-1); k=L>M*1.6+.04; im[k]=md[k]
    return im

def run(S,cam,spp,out,exp=1.,passes=1,h=3,budget=240):
    """render in small passes, stop at the time budget, clean and save"""
    import time,cv2
    from PIL import Image
    S['sensor']=cam; s=mi.load_dict(S); t=time.time(); acc=0;n=0;k=8
    while n<spp and time.time()-t<budget:
        acc=acc+np.array(mi.render(s,spp=k,seed=n+1)); n+=k
    im=clean(acc/(n/k),passes); np.save(out+'.npy',im.astype(np.float32)); u=tone(im,exp)
    if h: u=cv2.fastNlMeansDenoisingColored(u[...,::-1].copy(),None,h,h,5,15)[...,::-1]
    Image.fromarray(u).save(out+'.png'); print(out,u.shape,n,'spp',round(time.time()-t),'s mean',round(float(im.mean()),3),flush=True)
