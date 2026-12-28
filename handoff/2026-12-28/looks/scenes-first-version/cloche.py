import sys,time; from geo import *
from PIL import Image
def scene(cam):
    S={'type':'scene','integrator':{'type':'path','max_depth':9},}
    wall=plastic('#E5E6DE',.9,1,.2); table=plastic('#F3F4EE',.55,1,.6)
    S['wall']=rect('wall',(0,4.2,14),(60,0,0),(0,0,32),wall); S['table']=rect('t',(0,-6,0),(40,0,0),(0,20.4,0),table)
    S['wall']['to_world']=S['wall']['to_world']
    # plinth: honed stone slab and brass tray
    v,f,n=rbox(4.7,4.7,.42,.05); v,n=move(v,(0,0,.21),0,n); S['pl']=mesh('pl',v,f,n,plastic('#2B4538',.38))
    tray=smooth([(0,.46),(1.2,.46),(1.86,.47),(1.93,.53),(1.96,.62),(1.99,.62),(2.0,.52),(1.96,.44),(1.0,.42),(0,.42)],8)
    S['tray']=mesh('tray',*lathe(tray)[:2],lathe(tray)[2],metal('#C08A4A',.28))
    pot=smooth([(0,.5),(.55,.5),(.66,.54),(.74,.8),(.84,1.3),(.9,1.55),(.9,1.62),(.86,1.64),(.82,1.6),(.8,1.5),(0,1.5)],10)
    S['pot']=mesh('pot',*lathe(pot)[:2],lathe(pot)[2],plastic('#FBFCF7',.5))
    soil=[(0,1.53),(.4,1.55),(.79,1.51)]; S['soil']=mesh('soil',*lathe(soil)[:2],lathe(soil)[2],plastic('#35291f',1,1,0))
    # the plant: three stems with opposite leaves
    stems=[];L1=[];L2=[]
    r=np.random.default_rng(11)
    spec=[((0,0,1.5),(.05,.0,2.5),(-.06,.05,3.6),(.02,0,4.65),8,1.0),((.12,.05,1.5),(.45,.1,2.2),(.62,.15,2.9),(.78,.1,3.55),5,.82),((-.12,-.03,1.5),(-.4,-.12,2.1),(-.66,-.2,2.65),(-.82,-.25,3.1),4,.78)]
    for b,(a,c,d,e,k,sc) in enumerate(spec):
        P=bez((a,c,d,e),70); stems.append(tube(P,np.linspace(.05,.018,70)*sc**.5,14))
        for i in range(k):
            t=.24+.74*(i/(k-1)) if k>1 else .9; p=P[int(t*69)]; az=i*np.pi/2+b*.7+.62+r.uniform(-.25,.25)
            size=(1.02-.62*t)*1.3*sc
            for s in(0,np.pi):
                el=.55+.55*t+r.uniform(-.12,.12)
                q=leaf(size*r.uniform(.92,1.08),size*.34,p,az+s+r.uniform(-.15,.15),el,droop=.95-.35*t+r.uniform(-.1,.15),fold=.24,wave=.03,ph=r.uniform(0,6))
                (L1 if r.random()<.6 else L2).append(q)
    for nm,pp,m in(('st',stems,plastic('#6B705C',.6)),('l1',L1,leafmat('#93AF8F',.42)),('l2',L2,leafmat('#6E9174',.38))):
        v,f,n=join(pp); S[nm]=mesh(nm,v,f,n,m)
    gl=smooth([(1.72,.48),(1.72,1.6),(1.72,2.9),(1.7,3.9),(1.55,4.7),(1.2,5.3),(.68,5.62),(.2,5.7),(0,5.7)],10)
    S['glass']=mesh('gl',*lathe(gl)[:2],lathe(gl)[2],{'type':'thindielectric','int_ior':1.52,'specular_transmittance':{'type':'rgb','value':[.93,.95,.94]}})
    lip=[(1.72+.03*np.cos(a),.5+.03*np.sin(a)) for a in np.linspace(0,2*np.pi,14)]; S['lip']=mesh('lip',*lathe(lip)[:2],lathe(lip)[2],{'type':'thindielectric','int_ior':1.7})
    kn=smooth([(0,5.68),(.16,5.7),(.1,5.8),(.09,5.88),(.2,6.0),(.2,6.12),(.12,6.24),(0,6.27)],9); S['kn']=mesh('kn',*lathe(kn)[:2],lathe(kn)[2],metal('#C08A4A',.22))
    # light: a low sun from the left front through a branch, and the sky
    sun=np.array([-39,-45,45.]);tgt=np.array([0,0,2.4]);d=tgt-sun;d/=np.linalg.norm(d);a=np.cross(d,[0,0,1]);a/=np.linalg.norm(a);b=np.cross(a,d)
    S['sun']=rect('sun',sun,b*2.2,a*2.2,None,[x*2250 for x in(1.0,.885,.70)])
    S['sky']={'type':'constant','radiance':{'type':'rgb','value':[.36,.385,.39]}}
    S['strip']=rect('strip',(-11,-9,5.5),(1.1,-1.35,0),(0,0,8),None,[13,12.7,12])
    G=[];r=np.random.default_rng(5)
    for k,(ox,oy) in enumerate([(3.4,1.7),(5.2,.4),(6.6,2.6),(1.6,3.3)]):
        c=sun+d*58; P=bez((c+a*(ox+3.2)+b*(oy+2.6),c+a*(ox+1.7)+b*(oy+1.7),c+a*ox+b*(oy+.7),c+a*(ox-1.2)+b*(oy-.9)),50); G.append(tube(P,.035,8))
        for i in range(9):
            p=P[int((.12+.86*i/8)*49)]
            for s in(-1,1):
                dr=(-a*.55-b*.75)+s*(a*.9-b*.5); az=np.arctan2(dr[1],dr[0]); G.append(leaf(1.0*r.uniform(.8,1.15),.27,p,az,np.arcsin(np.clip(dr[2]/np.linalg.norm(dr),-1,1)),droop=.2,fold=.1,twist=r.uniform(-.5,.5)))
    v,f,n=join(G); S['gobo']=mesh('gobo',v,f,n,plastic('#4c7055',.8))
    return S
if __name__=='__main__':
    which,k,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
    C={'desk':((4.2,-24,5.6),(4.2,0,3.2),32.5,1440,1400,380),'phone':((-.4,-24,7.0),(.30,0,5.15),17,390,680,340)}[which]
    w,h=int(C[3]*k),int(C[4]*k); cy=C[5]*k; run(scene(None),camera(C[0],C[1],C[2],w,h,8,.10,(0,0,3),cy=cy),spp,'/root/work/out/cl_'+which,float(sys.argv[4]) if len(sys.argv)>4 else 1.25,h=int(sys.argv[5]) if len(sys.argv)>5 else 4)
