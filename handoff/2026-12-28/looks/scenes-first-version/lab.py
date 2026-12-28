import sys; from geo import *
W,D,H=4.3,2.35,.6
RZ={}
BODY={'c':'#344E41','f':'#1d2e25'}
def switch(S,id,at,led):
    x,y,z=at; q=lambda v,n:move(v,at,RZ.get(id,0),n)
    def put(nm,w,d,h,r,c,m):
        v,f,n=rbox(w,d,h,r,10); v=v+np.array(c); v,n=q(v,n); S[f'{id}{nm}']=mesh(f'{id}{nm}',v,f,n,m)
    put('b',W,D,H,.09,(0,0,H/2+.05),plastic(BODY['c'],.34))
    put('f',W-.16,.05,H-.14,.02,(0,-D/2,H/2+.05),plastic(BODY['f'],.4))
    put('t',W-.5,.02,.012,.005,(0,-D/2+.12,H+.052),metal('#E1AD73',.25))
    st=[];ho=[];
    for i in range(8):
        px=(i-3.5)*.455; v,f,n=rbox(.34,.05,.27,.02,6); st.append((*q(v+np.array([px,-D/2-.02,.30]),n),f)); v,f,n=rbox(.27,.06,.19,.01,6); ho.append((*q(v+np.array([px,-D/2-.026,.29]),n),f))
        c=led.get(i); r=.026; s=trimesh.creation.icosphere(subdivisions=2,radius=r); vv=np.array(s.vertices)+np.array([px,-D/2-.028,.515])
        m={'type':'twosided','b':{'type':'diffuse','reflectance':rgb('#6B705C')}} if not c else None
        d=mesh(f'{id}l{i}',move(vv,at,RZ.get(id,0)),s.faces,s.vertices/r,m or {'type':'diffuse','reflectance':rgb('#000000')})
        if c: d['emitter']={'type':'area','radiance':rgb(c,2.6)}
        S[f'{id}l{i}']=d
    for nm,pp,m in(('st',st,metal('#ced0d1',.35)),('ho',ho,plastic('#0c1410',.6))):
        v,f,n=join([(a,c,b) for a,b,c in pp]); S[id+nm]=mesh(id+nm,v,f,n,m)
    v=[];
    for (sx,sy) in((-1,-1),(1,-1),(-1,1),(1,1)):
        a,f,n=rbox(.3,.3,.08,.03,6); a,n=q(a+np.array([sx*(W/2-.4),sy*(D/2-.35),.04]),n); v.append((a,f,n))
    S[id+'ft']=mesh(id+'ft',*join(v),plastic('#1d2e25',.7))
def port(at,i,out=0,rz=0): return move(np.array([[(i-3.5)*.455,-D/2-.03-out,.29]]),at,rz)[0]
def plug(S,nm,at,i,c='#FBFCF7',rz=0):
    v,f,n=rbox(.23,.42,.17,.03,8); v,n=move(v+np.array([(i-3.5)*.455,-D/2-.2,.29]),at,rz,n); S[nm]=mesh(nm,v,f,n,plastic(c,.3))
def spline(P,n=140):
    from scipy.interpolate import CubicSpline
    P=np.array(P,float); s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)**.5)]); return CubicSpline(s,P)(np.linspace(0,s[-1],n))
def gem(S,nm,p,r=.17,m=None):
    V=np.array([[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r*1.25],[0,0,-r*1.25]])+p; F=np.array([[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]); S[nm]=mesh(nm,V[F].reshape(-1,3),np.arange(24).reshape(8,3),None,m or metal('#E1AD73',.18))
GO='#7fe0a4'; AM='#ffb547'
def studio(X=5.1,Y=-1.9):
    S={'type':'scene','integrator':{'type':'path','max_depth':7}}
    S['floor']=rect('fl',(0,0,0),(500,0,0),(0,500,0),plastic('#DDDFD2',.55,1,.6))
    at={'SW1':(0,2.6,1.7),'SW2':(X,Y,.45),'SW3':(-X,Y,.45)}; q=X/5.1; o=Y+1.9; RZ.clear(); BODY.update(c='#344E41',f='#1d2e25')
    for id,a in at.items():
        root=id=='SW1'
        switch(S,id,a,{2:GO,5:GO} if root else ({2:GO,5:GO} if id=='SW2' else {5:GO,2:AM}))
        v,f,n=rbox(5.3 if root or X>5 else 4.7,3.3,a[2],.05,10); S[id+'pl']=mesh(id+'pl',v+np.array([a[0],a[1],a[2]/2]),f,n,plastic('#F6F6EF',.5))
        if root:
            v,f,n=rbox(5.34,3.34,.05,.02,8); S['rim']=mesh('rim',v+np.array([a[0],a[1],a[2]-.16]),f,n,metal('#E1AD73',.25))
    z=.09
    def cab(nm,A,i,B,j,mid,c,r=.075):
        p,q=port(at[A],i,.3),port(at[B],j,.3); P=spline([p,p+np.array([0,-.35,-.02]),*mid,q+np.array([0,-.35,-.02]),q]); S[nm]=mesh(nm,*tube(P,r,18),c); plug(S,nm+'a',at[A],i);plug(S,nm+'b',at[B],j); return P
    live=plastic('#344E41',.28); off=plastic('#F4F4EC',.5)
    M=X<5
    a=cab('c12','SW1',5,'SW2',2,[(.42,-.9,.5),(.27,-3.0,z),(.42,-5.7,z),(1.5,-6.5,z)] if M else [(1.55*q,-1.0,.5),(2.2*q,-3.0+o*.5,z),(3.4*q,-4.6+o,z)],live)
    b=cab('c13','SW1',2,'SW3',5,[(-.42,-.9,.5),(-.27,-3.0,z),(-.42,-5.7,z),(-1.5,-6.5,z)] if M else [(-1.55*q,-1.0,.5),(-2.2*q,-3.0+o*.5,z),(-3.4*q,-4.6+o,z)],live)
    c=cab('c23','SW2',5,'SW3',2,[(3.7,-6.4,z),(2.4,-7.8,z),(0,-8.2,z),(-2.4,-7.8,z),(-3.7,-6.4,z)] if M else [(5.4*q,-5.2+o,z),(3.2*q,-6.6+o,z),(0,-7.0+o,z),(-3.2*q,-6.6+o,z),(-5.4*q,-5.2+o,z)],off)
    for k,P in(('a',a),('b',b)):
        for j,t in enumerate((.36,.62)): gem(S,f'g{k}{j}',P[int(t*139)]+np.array([0,0,.12]))
    # engraved geometry: rings of cost round the root, and two axes
    for r,wd in((7.0,.03),(11.5,.018),(16.5,.014)):
        n=240;an=np.linspace(0,2*np.pi,n);V=np.vstack([np.stack([(r+e*wd)*np.cos(an),2.6-1.4+(r+e*wd)*np.sin(an),np.full(n,.004)],1) for e in(-1,1)]);F=[]
        for i in range(n-1):F+=[[i,i+1,n+i+1],[i,n+i+1,n+i]]
        S[f'ring{int(r*10)}']=mesh(f'ring{int(r*10)}',V,F,None,{'type':'twosided','b':{'type':'diffuse','reflectance':rgb('#B27935' if r<8 else '#AEB3A2')}})
    for x in(-15,-10,-5,0,5,10,15): S[f'ax{x}']=rect('a',(x,0,.002),(.03,0,0),(0,60,0),{'type':'diffuse','reflectance':rgb('#BFC3B3')})
    for y in(-15,-10,-5,0,5,10,15): S[f'ay{y}']=rect('a',(0,y,.002),(60,0,0),(0,.03,0),{'type':'diffuse','reflectance':rgb('#BFC3B3')})
    sun=np.array([-14,10,20.]);d=-sun/np.linalg.norm(sun);u=np.cross(d,[0,0,1]);u/=np.linalg.norm(u);w=np.cross(u,d)
    S['sun']=rect('s',sun,w*4,u*4,None,[x*78 for x in(1,.92,.78)]); S['sky']={'type':'constant','radiance':{'type':'rgb','value':[.62,.65,.655]}}
    S['fill']=rect('fi',(4,-42,20),(18,0,0),(0,6,10),None,[1.6,1.6,1.55])
    return S,at,{'a':a,'b':b,'c':c}
def desk(X=3.7,Y=-3.6,T=4.0):
    """the practice table of direction A: dark leather seen from above, the switches in cream"""
    S={'type':'scene','integrator':{'type':'path','max_depth':7}}
    BODY.update(c='#E9E6D6',f='#22362B'); RZ.update(SW2=np.pi,SW3=np.pi)
    S['floor']=rect('fl',(0,0,0),(500,0,0),(0,500,0),plastic('#2f4a3c',.6,1,.7))
    at={'SW1':(0,T,0),'SW2':(X,Y,0),'SW3':(-X,Y,0)}; q=X/3.7
    # turned by half a circle, port i lies on the other side: SW2 meets the root at its left end, SW3 at its right end
    for id in at: switch(S,id,at[id],{'SW1':{2:GO,5:GO},'SW2':{6:GO,3:GO},'SW3':{1:GO,4:AM}}[id])
    z=.09
    def cab(nm,A,i,B,j,mid,c,r=.08):
        da,db=(np.array([0,-1. if not RZ.get(k) else 1.,0]) for k in(A,B)); p,q=port(at[A],i,.3,RZ.get(A,0)),port(at[B],j,.3,RZ.get(B,0))
        P=spline([p,p+da*.35+np.array([0,0,-.1]),*mid,q+db*.35+np.array([0,0,-.1]),q]); S[nm]=mesh(nm,*tube(P,r,18),c); plug(S,nm+'a',at[A],i,'#22362B',RZ.get(A,0));plug(S,nm+'b',at[B],j,'#22362B',RZ.get(B,0)); return P
    live=plastic('#DDA15E',.33); off=plastic('#7d8a7c',.55)
    a=cab('c12','SW1',5,'SW2',3,([(1.6,1.0,z),(2.75,.1,z)] if X<3 else [(1.0,1.5,z),(3.2,.3,z),(3.9,-1.0,z)]),live)
    b=cab('c13','SW1',2,'SW3',4,([(-1.6,1.0,z),(-2.75,.1,z)] if X<3 else [(-1.0,1.5,z),(-3.2,.3,z),(-3.9,-1.0,z)]),live)
    c=cab('c23','SW2',6,'SW3',1,([(0,-.45,z)] if X<3 else [(2.2,-1.35,z),(0,-.85,z),(-2.2,-1.35,z)]),off)
    for k,P in(('a',a),('b',b)):
        for j,t in enumerate((.3,.62)): gem(S,f'g{k}{j}',P[int(t*139)]+np.array([0,0,.14]),.19,plastic('#FBFCF7',.2))
    sun=np.array([-15,14,20.]);d=-sun/np.linalg.norm(sun);u=np.cross(d,[0,0,1]);u/=np.linalg.norm(u);w=np.cross(u,d)
    S['sun']=rect('s',sun,w*3.4,u*3.4,None,[x*165 for x in(1,.9,.74)]); S['sky']={'type':'constant','radiance':{'type':'rgb','value':[.55,.58,.58]}}
    return S,at,{'a':a,'b':b,'c':c}
def gobo(sun,d,a,b,spots,seed,k=1.,dist=17.2):
    G=[];r=np.random.default_rng(seed)
    for ox,oy in spots:
        c=sun+d*dist; P=bez((c+a*(ox+3.2)+b*(oy+2.6),c+a*(ox+1.7)+b*(oy+1.7),c+a*ox+b*(oy+.7),c+a*(ox-1.2)+b*(oy-.9)),50); G.append(tube(P,.035,8))
        for i in range(9):
            p=P[int((.12+.86*i/8)*49)]
            for s_ in(-1,1):
                dr=(-a*.55-b*.75)+s_*(a*.9-b*.5); az=np.arctan2(dr[1],dr[0]); G.append(leaf(k*r.uniform(.8,1.15),.27*k,p,az,np.arcsin(np.clip(dr[2]/np.linalg.norm(dr),-1,1)),droop=.2,fold=.1,twist=r.uniform(-.5,.5)))
    return join(G)
def suns(S,sun,size,pw,sky):
    sun=np.array(sun,float);d=-sun/np.linalg.norm(sun);u=np.cross(d,[0,0,1]);u/=np.linalg.norm(u);w=np.cross(u,d)
    S['sun']=rect('s',sun,w*size,u*size,None,[x*pw for x in(1,.9,.74)]); S['sky']={'type':'constant','radiance':{'type':'rgb','value':sky}}; return sun,d,u,w
def cards(w=11.6,h=7.6,ox=0):
    """review in direction A: a stack of thick cards on a sunlit table"""
    S={'type':'scene','integrator':{'type':'path','max_depth':6}}; r=np.random.default_rng(4)
    S['floor']=rect('fl',(0,0,0),(500,0,0),(0,500,0),plastic('#CDD0C1',.7,1,.4))
    for i in range(7):
        t=i==6; v,f,n=rbox(w,h,.15,.05,6); q=(0,0) if t else (r.uniform(-.13,.13),r.uniform(-.13,.13)); v,n=move(v,(q[0],q[1],.08+i*.158),0 if t else r.uniform(-.022,.022),n)
        S[f'c{i}']=mesh(f'c{i}',v,f,n,plastic('#FAFBF5' if i!=3 else '#DDA15E',.8,1,.3))
    sun,d,u,b=suns(S,(-42,33,57.),2.0,3300,[.545,.54,.505])
    v,f,n=gobo(sun,d,u,b,[(5.2,-1.5),(8.2,.6),(2.6,3.4),(6.4,3.8),(-6.0,4.4)] if w>9 else [(1.4,3.0),(4.4,1.2),(-1.5,5.0)],3,1.25,60); S['gobo']=mesh('gobo',v,f,n,plastic('#4c7055',.8))
    return S,{},{}
def index(n=13,R=17.,span=44,k=1.):
    """review in direction B: the cards of the day stand in an arc, the first one is taken out"""
    S={'type':'scene','integrator':{'type':'path','max_depth':7}}; RZ.clear()
    S['floor']=rect('fl',(0,0,0),(500,0,0),(0,500,0),plastic('#DDDFD2',.55,1,.6))
    for i in range(n):
        a=np.radians(90+span/2-span*i/(n-1)); c=np.array([R*np.cos(a),R*np.sin(a)-R,0.]); on=i==n-1
        if on: c=c+np.array([-1.2*k,-3.4*k,0])*0
        v,f,nn=rbox(1.18*k,.12,1.75*k,.04,8); lift=.75*k if on else 0; v,nn=move(v+np.array([0,0,.89*k+lift]),c,a-np.pi/2-.5,nn); S[f'c{i}']=mesh(f'c{i}',v,f,nn,plastic('#DDA15E' if on else ('#344E41'),.45))
    m=240;an=np.radians(np.linspace(20,160,m))
    for j,(rr,wd,co) in enumerate(((R,.02,'#B27935'),(R-3.2,.014,'#AEB3A2'),(R+3.4,.014,'#AEB3A2'))):
        V=np.vstack([np.stack([(rr+e*wd)*np.cos(an),(rr+e*wd)*np.sin(an)-R,np.full(m,.004)],1) for e in(-1,1)]);F=[]
        for i in range(m-1):F+=[[i,i+1,m+i+1],[i,m+i+1,m+i]]
        S[f'ring{j}']=mesh(f'ring{j}',V,F,None,{'type':'twosided','b':{'type':'diffuse','reflectance':rgb(co)}})
    suns(S,(-14,10,20.),4,78,[.62,.65,.655]); S['fill']=rect('fi',(4,-42,20),(18,0,0),(0,6,10),None,[1.6,1.6,1.55]); return S,{},{}
import functools as ft
CAM={'studio':(studio,(3.5,-40,22),(3.5,-1.9,.6),28.5,1440,900,450),'studiom':(ft.partial(studio,2.95,-3.1),(0,-34,26),(0,-2.1,.4),16.4,390,844,262),
 'today':(studio,(-15,-32,11.5),(1.7,-.4,2.5),31,1440,1060,440),'todaym':(ft.partial(studio,2.95,-3.1),(-8,-31,17),(-.1,-1.9,1.0),18.6,390,760,462),
 'desk':(desk,(0,-11,36),(0,-.35,0),22,800,900,450),'deskm':(ft.partial(desk,2.62,-3.3,3.5),(0,-11,36),(0,.0,0),16.4,390,730,262),
 'cards':(cards,(0,-15,37.5),(0,-.25,0),26.5,1440,900,440),'cardsm':(ft.partial(cards,5.4,7.2),(0,-13,38),(0,-.4,0),9.0,390,844,362),
 'dial':(index,(1.6,-30,13),(1.6,-4.9,.2),31,1440,900,450),'dialm':(ft.partial(index,13,9.,58,.8),(0,-30,14),(0,-1.2,.6),17.5,390,844,205)}
if __name__=='__main__':
    nm,k,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); fn,o,t,fv,w,h,cy=CAM[nm]; S,at,cb=fn()
    run(S,camera(o,t,fv,int(w*k),int(h*k),8,cy=cy*k),spp,'/root/work/out/'+nm,float(sys.argv[4]) if len(sys.argv)>4 else 1.0,h=int(sys.argv[5]) if len(sys.argv)>5 else 4)
