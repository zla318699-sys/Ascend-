from worlds import *
import worlds, toy
# 4 ---------------------------------------------------------------- Processors: a small factory on a circuit board
def processors(k,spp):
    reset('vinyl'); cam=Cam(W,Hh,40,50,k); world('#ffffff','#e2ffd9',.9); sun(48,-38,2.4,'#fff3e0',14); area((7,-14,9),(0,0,0),8,300,'#fff0d0')
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(plain('#63BF9C',.65)); T=plain('#9BDDBE',.6); D=plain('#58B577',.7)
    def trace(pts,c=T,r=.07):
        Q=[cam.at(x,y,.0) for x,y in pts]; tube([(q.x,q.y,0) for q in Q],r,c,res=1)
        for q in (Q[0],Q[-1]): cyl(.17,.08,.03,GOLD,(q.x,q.y,.03)); cyl(.07,.1,.02,'#3F9474',(q.x,q.y,.04))
    for t in([(20,130),(60,130),(60,190),(100,220)],[(30,110),(110,110),(130,130)],[(370,120),(330,120),(300,160),(250,160)],[(380,180),(345,180),(330,200)],[(14,420),(14,520),(50,560)],[(376,560),(376,470),(330,430)],[(30,650),(110,650),(140,680),(260,680)],[(376,330),(340,330),(330,310)],[(24,300),(50,300),(70,280)],[(180,420),(150,440),(150,500)],[(200,600),(200,640),(330,700)]): trace(t)
    P=[cam.at(424,664)]+[cam.at(*n) for n in N]; L=spl(P3(P,0),264); ribbon(L,.86,.11,'#FFC21F',.0); ribbon(L,.68,.03,'#51407A',.11)
    for i in range(0,len(L),2): v=L[i]; box(.05,.66,.035,.012,'#6C589A',(v.x,v.y,.145),(0,0,ang(L,i)))
    cols=['#FF5A5F','#FFFFFF','#2F9BFF','#FFC21F']
    for n,i in enumerate((22,31,68,76,116,124,164,172,214,248)):
        v=L[i]; q=grp((v.x,v.y,.33),(0,0,ang(L,i))); box(.4,.4,.36,.09,cols[n%4] if i<130 else '#CFE6D2',p=q)
        if i<130:
            if n%2: box(.05,.03,.2,.01,'#51407A',(-.04 if False else 0,-.2,0),p=q)
            else: tube([(.08*math.cos(a),-.205,.1*math.sin(a)) for a in [math.pi*2*j/10 for j in range(10)]],.022,'#FFFFFF' if n%4!=1 else '#51407A',p=q,closed=True)
    B=[('#8A5BFF','#6D3FE0','#FF5A5F'),('#BBA6E6','#A08AD0','#E9A3A5'),('#8A5BFF','#6D3FE0','#2F9BFF'),('#D3DCD2','#BFCABF','#B9C6BA'),('#D3DCD2','#BFCABF','#B9C6BA')]
    def machine(g,c,d,t,s,rz):
        q=grp((0,0,0),(0,0,R3(rz))); q.parent=g; box(1.3,1.0,.95,.2,c,(0,0,.62),p=q,puff=.03)
        for sx in(-1,1):
            for j in range(3): tube([(sx*.62,-.3+j*.3,.55),(sx*.82,-.3+j*.3,.5),(sx*.86,-.3+j*.3,.06)],.07,GOLD if s!='no' else '#D8D6C2',p=q)
        em=1.7 if s in('lit','here') else .18 if s=='dim' else 0; cc='#FFC93A' if em>1 else '#C79B52' if em else '#8D9A90'
        box(.86,.12,.52,.1,d,(0,-.5,.62),p=q); box(.68,.1,.36,.08,gm(cc,em),(0,-.545,.62),p=q)
        for j in range(3): box(.03,.05,.3,.01,d,(-.17+j*.17,-.585,.62),p=q)
        cyl(.2,.5,.07,d,(-.34,.1,1.3),p=q); cyl(.25,.12,.05,t,(-.34,.1,1.55),p=q); gear(.34,.16,t,(.28,-.05,1.24),(R3(68),0,0),q,8)
        if em>1: smoke(q,-.34,.1,1.72,.8,'#FFFFFF')
    for i in range(5):
        g,s=stand(cam,i,'#FFFDF4' if i<3 else '#D9E8D6','#B8D3BA',.9); machine(g,*B[i],s,[-8,8,-4,8,-8][i])
    g=grp(cam.at(*N[5]),(0,0,0),1.0); cyl(1.6,.2,.09,'#FFFDF4',(0,0,.08),p=g); box(2.2,1.2,1.25,.16,'#FF7A5C',(0,.1,.8),p=g)
    for j in range(3): extr(rpoly([(0,0),(.7,0),(0,.55)],.05),1.16,.06,'#FFF3E0',(-1.05+j*.7,.1,1.38),(R3(90),0,0),p=g)
    for x,h in((.62,.95),(.98,.7)): cyl(.19,h,.07,'#8A5BFF',(x,.45,1.4+h/2),p=g); cyl(.23,.16,.06,GOLD,(x,.45,1.4+h),p=g)
    smoke(g,.62,.45,2.5,.8,'#FFFFFF'); gear(.56,.2,GOLD,(0,-.58,.98),(R3(88),0,0),g,10); cyl(.17,.24,.06,'#8A5BFF',(0,-.62,.98),(R3(90),0,0),p=g)
    for sx in(-1,1): box(.4,.1,.42,.08,gm('#FFE08A',.7),(sx*.76,-.5,.92),p=g)
    def cap(g,s,c): g.scale=(s,s,s); cyl(.42,1.0,.14,c,(0,0,.55),p=g); cyl(.43,.14,.04,'#FFFFFF',(0,0,.86),p=g); cyl(.3,.08,.03,'#D9DDE8',(0,0,1.07),p=g)
    def coil(g,s,c): 
        g.scale=(s,s,s); torus(.42,.2,'#51407A',(0,0,.24),g)
        for j in range(12): q=grp((0,0,.24),(0,0,2*math.pi*j/12)); q.parent=g; tube([(.42+.24*math.cos(a),0,.24*math.sin(a)) for a in [math.pi*2*t/10 for t in range(10)]],.05,c,p=q,closed=True)
    def res(g,s,rz): g.scale=(s,s,s); q=grp((0,0,.26),(0,0,R3(rz))); q.parent=g; tube([(-.42,0,0),(.42,0,0)],.22,'#FFE2B0',p=q); [cyl(.235,.1,.03,c,(x,0,0),(0,R3(90),0),p=q) for x,c in((-.26,'#FF5A5F'),(-.02,'#8A5BFF'),(.22,'#2F9BFF'))]; tube([(-.62,0,0),(-.95,0,0),(-1.0,0,-.24)],.045,'#D9DDE8',p=q); tube([(.62,0,0),(.95,0,0),(1.0,0,-.24)],.045,'#D9DDE8',p=q)
    lay(cam,[(cap,356,520,.8,'#2F9BFF'),(cap,336,536,.55,'#FF5A5F'),(coil,30,598,.8,'#FF9A3D'),(res,196,642,.62,12),(cap,352,398,.75,'#FF5A5F'),(coil,30,384,.62,'#2F9BFF'),(res,348,240,.6,-24),(cap,44,262,.7,'#FFC21F'),(cap,64,274,.45,'#2F9BFF'),(cap,62,204,.55,'#FF5A5F')])
    place(cam,'#FFFDF4','#D9F2DA'); shot(OUT('processors'),spp)
# 5 ---------------------------------------------------------------- Windows: islands in the sky, every program an island
def windows(k,spp):
    reset('vinyl'); cam=Cam(W,Hh,40,50,k); world('#ffffff','#ffd9e6',.95); sun(50,-38,2.3,'#fff1dc',12); area((-7,-14,-2),(0,0,0),8,260,'#ffd0e4'); cl=mat('#FFFFFF',.7,.0,.12,sss=.3)
    def isle(g,r,top,s=1):
        lathe([(0,.0),(r*.8,.0),(r*.97,-.04),(r,-.14),(r*.98,-.3),(r*.86,-.46)],top,(0,0,.0),p=g); random.seed(int(r*100)); lathe([(r*.93,-.24),(r*.86,-.7),(r*.62,-1.15),(r*.4,-1.5),(r*.14,-1.9),(0,-1.95)],plain('#E3A27C' if s else '#D5C3CC',.7),p=g)
        for a in (-150,-118,-84,-52,-24): tube([(r*.98*math.cos(R3(a)),r*.98*math.sin(R3(a)),-.2),(r*.98*math.cos(R3(a)),r*.98*math.sin(R3(a)),-.42-.16*(a%3))],.13*r,top,p=g)
    P=[cam.at(424,664)]+[cam.at(*n) for n in N]; L=spl(P3(P,-.06),264)
    for i in range(4,len(L)-6,4):
        v=L[i]; lit=i<132; box(.17,.66,.09,.04,'#FFFFFF' if lit else '#D9DDF6',(v.x,v.y,-.08),(0,0,ang(L,i)))
    for sg in(-1,1):
        for a,b,c in((0,132,'#FF7FA8'),(131,263,'#C9CDEE')):
            Q=[]
            for i in range(a,b,6): t=ang(L,i)+math.pi/2; Q.append((L[i].x+sg*.36*math.cos(t),L[i].y+sg*.36*math.sin(t),.02))
            tube(Q,.045,c,res=4)
    def prog(g,i,s):
        lit=s in('lit','here'); em=1.5 if lit else .15 if s=='dim' else 0; C=['#FFC21F','#9DB4E8','#2F86FF','#C6CCE6','#C6CCE6'][i]; q=grp((0,0,0),(0,0,R3([-10,10,-6,10,-10][i]))); q.parent=g; pane=gm('#FFD95C' if lit else '#D9B77A' if em else '#A9B0CE',em*.8)
        if i==0: # folder
            box(1.3,.24,.95,.1,'#E89A00',(0,.16,.62),p=q); box(.5,.24,.2,.09,'#E89A00',(-.34,.16,1.12),p=q); box(1.02,.06,.7,.06,'#FFFFFF',(0,.0,.74),p=q); box(1.3,.22,.78,.12,C,(0,-.14,.52),(R3(8),0,0),p=q); box(.44,.08,.14,.06,pane,(.3,-.3,.3),(R3(8),0,0),p=q)
        if i==1: # recycle bin
            lathe([(0,0),(.42,.0),(.48,.06),(.6,.98),(.58,1.04),(.5,1.04),(.5,.9)],C,(0,0,.06),p=q); [tube([(.46*math.cos(R3(a)),.46*math.sin(R3(a)),.2),(.57*math.cos(R3(a)),.57*math.sin(R3(a)),.96)],.035,'#D7E1FA',p=q) for a in range(-160,0,28)]; ball(.24,'#FFFFFF',(-.12,-.05,1.12),p=q); ball(.2,'#F4E6C8',(.2,.05,1.1),p=q); torus(.59,.06,pane,(0,0,1.08),q)
        if i==2: # an open window
            box(1.5,.3,1.3,.16,C,(0,.05,.78),p=q,puff=.02); box(1.5,.34,.3,.13,'#1557C9',(0,.05,1.36),p=q); [ball(.06,c,(-.52+j*.18,-.14,1.36),p=q) for j,c in enumerate(('#FF5A7A','#FFC21F','#7BE08A'))]; box(1.2,.08,.8,.08,pane,(0,-.12,.72),p=q); box(.05,.05,.8,.01,'#FFFFFF',(0,-.17,.72),p=q); box(1.2,.05,.05,.01,'#FFFFFF',(0,-.17,.72),p=q)
        if i==3: # settings
            gear(.62,.26,C,(0,0,.74),(R3(84),0,0),q,8,.34); cyl(.2,.1,.04,pane,(0,-.05,.74),(R3(90),0,0),p=q); box(.6,.4,.16,.07,'#B3BADA',(0,0,.08),p=q)
        if i==4: # notepad
            r=(R3(-10),0,0); box(1.0,.2,1.2,.1,C,(0,.05,.72),r,p=q); box(.84,.08,.92,.06,'#F2F4FF',(0,-.09,.66),r,p=q); [box(.6,.04,.07,.02,'#A9B0CE',(0,-.15,.92-.2*j),r,p=q) for j in range(3)]; [tube([(-.32+.21*j,-.1,1.24),(-.32+.21*j,-.02,1.42),(-.32+.21*j,.12,1.3)],.035,'#8F97BC',p=q) for j in range(4)]
    G='#7ED97A'
    for i in range(5):
        g0=grp(cam.at(*N[i]),(0,0,0),SC[i]); isle(g0,1.36,G if i<3 else '#CBD8E6',i<3); g,s=stand(cam,i,'#FFFFFF' if i<3 else '#E4E9F6','#BFC8E4',.8); prog(g,i,s)
    g=grp(cam.at(*N[5]),(0,0,0),1.0); isle(g,1.72,G); cyl(1.45,.2,.09,'#FFFFFF',(0,0,.08),p=g)
    A=[(-1.0,0),(1.0,0),(1.0,1.35)]+[(math.cos(R3(a)),1.35+math.sin(R3(a))) for a in range(10,180,10)]+[(-1.0,1.35)]; extr(A,.5,.12,'#7A6BFF',(0,.1,.16),(R3(90),0,0),p=g); I=[(x*.78,.16+y*.86) for x,y in A]; extr(I,.16,.04,gm('#FFDF7A',.95),(0,-.16,.2),(R3(90),0,0),p=g)
    box(.12,.14,1.95,.05,'#FFFFFF',(0,-.26,1.28),p=g); box(1.56,.14,.12,.05,'#FFFFFF',(0,-.26,1.3),p=g); extr(rpoly(star(.32,.19),.06),.16,.04,'#FF5A7A',(0,.0,2.72),(R3(84),0,0),p=g)
    for sx in(-1,1): ball(.34,'#FF8FB8',(sx*1.18,-.3,.36),p=g); ball(.24,'#FFC2D8',(sx*1.36,-.5,.28),p=g)
    def cloud(x,y,s,z=-1.2): v=cam.at(x,y,z); o=blob([(-.9,0,0,.55),(-.3,.1,.28,.7),(.4,.05,.2,.62),(.95,0,-.02,.45),(0,-.1,-.1,.6)],cl,v,res=.11); o.scale=(s,s*.8,s)
    for a in((20,150,1.2),(372,152,1.1),(196,392,.62),(14,392,.95),(372,436,.95),(372,300,.6),(18,560,.8),(206,640,.95),(366,600,.75),(40,652,1.2),(330,748,1.6),(60,770,1.7),(200,790,1.4),(20,262,.7)): cloud(*a)
    def balloon(g,s,c):
        g.scale=(s,s,s); ball(.62,c,(0,0,1.7),(1,1,1.12),p=g); [tube([(.6*math.cos(R3(a))*f,.6*math.sin(R3(a))*f,z) for f,z in((.55,2.27),(1.0,1.75),(.6,1.15))],.05,'#FFFFFF',p=g) for a in(-130,-90,-50)]; box(.34,.34,.26,.07,'#C98A5E',(0,0,.6),p=g); [tube([(sx*.14,0,.72),(sx*.3,0,1.2)],.02,'#8A5A44',p=g) for sx in(-1,1)]
    lay(cam,[(balloon,350,260,.8,'#FF5A7A'),(balloon,30,330,.62,'#FFC21F'),(balloon,354,548,.62,'#7A6BFF')])
    v=cam.at(*PLACE); g=grp(v); isle(g,1.0,G); place(cam,'#FFFFFF','#E8F0FF'); shot(OUT('windows'),spp)
# 6 ---------------------------------------------------------------- Reports: folded paper
def reports(k,spp):
    reset('vinyl'); cam=Cam(W,Hh,40,50,k); world('#ffffff','#fff0cc',.85); sun(38,-48,2.6,'#fff6e4',6); area((8,-10,8),(0,0,0),9,120,'#ffe0ea'); Y=['#FFE7A0','#FFE08C','#FFEDB4']
    random.seed(5); nx,ny=16,26; V=[];Fc=[]
    for j in range(ny+1):
        for i in range(nx+1): V.append(((i-nx/2)*1.25+(j%2)*.6+random.uniform(-.2,.2),(j-ny/2)*1.2+random.uniform(-.2,.2),random.uniform(-.34,-.02)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; b=a+1; c=a+nx+1; d=c+1; Fc+=[(a,b,c),(b,d,c)] if j%2==0 else [(a,b,d),(a,d,c)]
    me=bpy.data.meshes.new('g'); me.from_pydata(V,[],Fc); o=flat(toy._add(me,'g',pm(Y[0])))
    for c in Y[1:]: me.materials.append(pm(c))
    for f in me.polygons: f.material_index=random.randrange(3)
    def sheet(P,c,p=None,loc=(0,0,0),rot=(0,0,0),t=.035,em=0): return extr(P,t,.008,pm(c,em),loc,rot,p)
    def poly(V,F,c,p,em=0): me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); me.update(); return flat(toy._add(me,'p',pm(c,em),parent=p))
    P=[cam.at(424,664)]+[cam.at(*n) for n in N]; L=spl(P3(P,0),264); ribbon(L[:133],.62,.05,pm('#FFFFFF'),.0); ribbon(L[132:],.62,.05,pm('#FFF0C0'),.0)
    for i in range(3,len(L)-4,6): v=L[i]; box(.3,.09,.03,.01,pm('#FF6F61' if i<132 else '#E9C877'),(v.x,v.y,.06),(0,0,ang(L,i)))
    C=[('#FF6F61','#D94B40'),('#E9B2A6','#CC9187'),('#1FA6A0','#137C78'),('#D9D2E8','#C2B9D8'),('#D9D2E8','#C2B9D8')]
    def report(g,c,d,s,i):
        q=grp((0,0,0),(0,0,R3([-10,10,-5,10,-10][i])),1.06); q.parent=g; lit=s in('lit','here'); e=.5 if lit else .04 if s=='dim' else 0; f=grp((0,-.12,.0),(R3(-9),0,0)); f.parent=q; O=math.radians(90)
        sheet([(-.68,0),(.68,0),(.68,1.5),(.1,1.5),(0,1.66),(-.52,1.66),(-.68,1.5)],d,f,(0,.16,.02),(O,0,0),.05)
        pg='#FFF3C4' if lit else '#FFFFFF' if i<3 else '#FBF6EA'
        sheet([(-.56,.1),(.56,.1),(.56,1.2),(.28,1.48),(-.56,1.48)],pg,f,(0,.08,.04),(O,0,0),.035,e); sheet([(.28,1.48),(.56,1.2),(.28,1.2)],'#FFD23F' if lit else d,f,(0,.045,.04),(O,0,0),.03,e)
        ac='#E8503F' if lit else '#CDB7A6'; ln='#D9A441' if lit else '#D5C9B6'; box(.5,.03,.15,.01,pm(ac),(-.22,.04,1.22),p=f)
        for j,(w,h) in enumerate(((.22,.2),(.22,.36),(.22,.28))): box(.16,.03,h,.01,pm(['#1FA6A0','#FF6F61','#8A5BFF'][j] if i in(0,2) else ln),(-.36+j*.25,.04,.72+h/2),p=f)
        for x in(.38,): [box(.26,.03,.06,.01,pm(ln),(x-.03,.04,.98-.12*k),p=f) for k in range(3)]
        sheet([(-.68,0),(.68,0),(.68,.42),(.0,.56),(-.68,.42)],c,f,(0,.0,.02),(O,0,0),.05)
        extr([(.13*math.cos(R3(a)),.13*math.sin(R3(a))) for a in range(0,360,30)],.05,.01,pm('#FFFFFF' if i<3 else '#FBF6EA'),(0,-.04,.27),(O,0,0),f)
    for i in range(5):
        g,s=stand(cam,i,pm(['#8570DC','#A99BE3','#8570DC'][i]) if i<3 else pm('#EFEAF7'),pm('#7C6AC4' if i<3 else '#D3CAE4'),.9); report(g,*C[i],s,i)
        if s in('lit','here'): light(cam.at(*N[i])+Vector((0,-1.6,.7)),'#FFB52E',14)
    # the exam: a book that opens into a paper castle
    g=grp(cam.at(*N[5]),(0,0,0),1.0); 
    for sx in(-1,1): box(1.55,1.9,.1,.02,pm('#1FA6A0'),(sx*.78,0,.12),(0,R3(-sx*5),0),p=g); box(1.45,1.78,.12,.02,pm('#FFFFFF'),(sx*.75,0,.22),(0,R3(-sx*5),0),p=g)
    def tower(x,y,r,h,c,rf,hh=.8): t=lathe([(r,0),(r,h),(0,h)],pm(c),(x,y,.26),(0,0,R3(22.5)),g,8); flat(t); t=lathe([(r*1.32,0),(0.01,hh)],pm(rf),(x,y,.26+h),(0,0,R3(22.5)),g,8); flat(t)
    tower(0,.3,.52,1.35,'#FFFFFF','#FF6F61',.95); tower(-.88,.1,.34,.95,'#FFE9DC','#1FA6A0',.7); tower(.88,.1,.34,.95,'#FFE9DC','#1FA6A0',.7); box(1.5,.08,.62,.01,pm('#FFF6E6'),(0,-.2,.56),p=g)
    for x in(-.5,.5): box(.2,.05,.26,.01,pm('#FFC93A',.9),(x,-.25,.62),p=g)
    sheet([(-.2,0),(.2,0),(.2,.3)]+[(.2*math.cos(R3(a)),.3+.2*math.sin(R3(a))) for a in range(20,180,20)]+[(-.2,.3)],'#D94B40',g,(0,-.25,.27),(R3(90),0,0)); box(.2,.05,.26,.01,pm('#FFC93A',.9),(0,-.24,1.2),p=g); tube([(0,.3,2.5),(0,.3,2.98)],.025,pm('#8A5A44'),p=g); sheet([(0,0),(0,.32),(.46,.16)][::-1],'#FFFFFF',g,(.02,.3,2.64),(R3(90),0,0))
    def tree(g,s,c,c2):
        g.scale=(s,s,s); flat(lathe([(.09,0),(.09,.4)],pm('#C98A5E'),p=g,seg=5))
        for j in range(3): flat(lathe([(.66-.15*j,0),(.02,.7-.05*j)],pm(c if j%2==0 else c2),(0,0,.32+j*.36),(0,0,R3(j*30)),g,6))
    def plane(g,s,rz,h,c='#FFFFFF'):
        g.scale=(s,s,s); q=grp((0,0,h),(R3(14),R3(-8),R3(rz))); q.parent=g; poly([(1.0,0,0),(-.7,.75,.16),(-.55,.12,.0),(-.62,0,-.34),(-.55,-.12,0),(-.7,-.75,.16)],[(0,1,2),(0,2,3),(0,3,4),(0,4,5)],c,q); poly([(1.0,0,-.001),(-.62,0,-.34),(-.55,.1,-.02),(-.55,-.1,-.02)],[(0,1,2),(0,3,1)],'#F2D9D2' if c=='#FFFFFF' else c,q)
    def boat(g,s,c,rz):
        g.scale=(s,s,s); q=grp((0,0,0),(0,0,R3(rz))); q.parent=g; poly([(-1,0,.55),(1,0,.55),(-.55,-.3,0),(.55,-.3,0),(-.55,.3,0),(.55,.3,0),(0,-.32,.4),(0,.32,.4),(0,0,1.0),(-.42,0,.45),(.42,0,.45)],[(0,2,3,1,6),(1,5,4,0,7),(2,4,5,3),(9,10,8),(9,6,8),(6,10,8)],c,q)
    def pencil(g,s,rz): g.scale=(s,s,s); q=grp((0,0,.16),(0,R3(90),R3(rz))); q.parent=g; flat(lathe([(0,-1),(.16,-1),(.16,.7)],pm('#FF6F61'),p=q,seg=6)); flat(lathe([(.16,.7),(.05,1.0)],pm('#FFE9C9'),p=q,seg=6)); flat(lathe([(.05,1.0),(0,1.12)],pm('#4A3B4F'),p=q,seg=6)); flat(lathe([(0,-1.25),(.165,-1.25),(.165,-1.0)],pm('#FFFFFF'),p=q,seg=6))
    A,B='#8CCB7F','#6FB56A'; T1,T2='#46BDB6','#1FA6A0'; K1,K2='#FFA79C','#FF8578'
    lay(cam,[(tree,356,528,.95,A,B),(tree,336,544,.6,T1,T2),(tree,28,598,.95,T1,T2),(tree,52,614,.6,A,B),(pencil,200,646,.62,16),(tree,354,398,.85,K1,K2),(tree,18,392,.7,A,B),(plane,184,400,.62,28,1.0),(tree,352,248,.8,A,B),(tree,336,238,.5,K1,K2),(tree,42,270,.7,T1,T2),(boat,46,216,.5,'#FFFFFF',-12),(plane,330,180,.74,152,1.3),(plane,344,486,.5,200,1.2,'#FFFFFF'),(plane,40,150,.6,24,1.2)])
    place(cam,pm('#FFFFFF'),pm('#FFF3CC')); shot(OUT('reports'),spp)
# 7 ---------------------------------------------------------------- Computer Services: a bench, and a tape measure for a path
def services(k,spp):
    reset('vinyl'); cam=Cam(W,Hh,40,50,k); world('#ffffff','#ffeedd',.85); sun(46,-42,2.3,'#fff8ee',12); area((7,-14,9),(0,0,0),8,260,'#ffe6d0'); random.seed(4)
    bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,-.12)); bpy.context.object.data.materials.append(plain('#A06F4C',.8))
    for j in range(-11,12):
        x0=-16+random.uniform(0,6)
        while x0<14: L0=random.uniform(6,10); box(L0-.05,1.55,.5,.06,plain(random.choice(['#E2BC95','#DAB088','#E8C6A2','#D5A97F']),.6),(x0+L0/2,j*1.6,-.25)); x0+=L0
    P=[cam.at(424,664)]+[cam.at(*n) for n in N]; L=spl(P3(P,0),264); ribbon(L[:133],.7,.07,'#FFD02E',.0); ribbon(L[132:],.7,.07,'#EFD9AE',.0)
    for i in range(1,len(L)-2,2):
        v=L[i]; t=ang(L,i); n=Vector((-math.sin(t),math.cos(t),0)); w=.34 if i%6==1 else .18; q=v+n*(.34-w/2); box(.045,w,.02,.006,'#3A3346' if i<132 else '#B79E77',(q.x,q.y,.08),(0,0,t))
    def device(g,i,s):
        lit=s in('lit','here'); q=grp((0,0,0),(0,0,R3([-12,12,-6,12,-12][i]))); q.parent=g; sc=gm('#FFD95C',1.25) if lit else gm('#9A7B45',.12) if s=='dim' else plain('#6F6A78',.5); C=['#20B8A6','#8FC2BC','#FF5D4D','#D9CDBF','#D9CDBF'][i]; D=['#148577','#6FA39D','#C93B2D','#BDB0A1','#BDB0A1'][i]; ln='#8A4A00' if lit else '#CBB48A' if s=='dim' else '#8D8894'
        if i in(0,2): # a monitor
            box(1.5,.36,1.08,.16,C,(0,.05,1.02),p=q,puff=.02); box(1.22,.1,.78,.1,sc,(0,-.14,1.05),p=q); cyl(.15,.4,.05,D,(0,.1,.36),p=q); cyl(.48,.14,.06,D,(0,.08,.1),p=q)
            tube([(-.45,-.2,1.05),(-.2,-.2,1.05),(-.08,-.2,1.28),(.08,-.2,.82),(.2,-.2,1.05),(.45,-.2,1.05)],.032,ln,p=q,res=1)
        if i in(1,4): # a case
            box(.86,1.0,1.45,.14,C,(0,.05,.76),p=q); box(.6,.08,.3,.06,sc,(0,-.45,1.16),p=q); cyl(.25,.08,.03,D,(0,-.45,.62),(R3(90),0,0),p=q); [box(.07,.05,.24,.02,C,(.12*math.cos(R3(a)),-.5,.62+.12*math.sin(R3(a))),(0,R3(-a+90),0),p=q) for a in(90,210,330)]; ball(.05,sc,(.24,-.46,.9),p=q)
        if i==3: # a laptop
            box(1.36,.85,.12,.05,C,(0,-.15,.1),p=q); box(1.36,.1,.95,.08,C,(0,.36,.62),(R3(-14),0,0),p=q); box(1.14,.06,.74,.06,sc,(0,.29,.63),(R3(-14),0,0),p=q); [box(1.1,.1,.03,.01,D,(0,-.02-.16*j,.17),p=q) for j in range(3)]
        if lit: light(cam.at(*N[i])+Vector((0,-1.7,.9)),'#FFC040',16)
    for i in range(5):
        g,s=stand(cam,i,'#4A5CA8' if i<3 else '#9A93A8','#7A84B8' if i<3 else '#B9B3C2',.95); device(g,i,s)
    # the exam: the great toolbox
    g=grp(cam.at(*N[5]),(0,0,0),1.0); cyl(1.6,.2,.09,'#4A5CA8',(0,0,.08),p=g); R0,R1='#FF4B3E','#C92F24'
    def screwd(p,x,y,z,c,rx,rz,s=1): q=grp((x,y,z),(R3(rx),0,R3(rz)),s); q.parent=p; tube([(0,0,0),(0,0,.95)],.06,'#DDE2EC',p=q); lathe([(0,.9),(.15,.92),(.2,1.05),(.16,1.3),(.2,1.55),(.14,1.72),(0,1.74)],c,p=q,seg=24)
    def spanner(p,x,y,z,rx,ry,s=1,c='#DDE2EC'):
        q=grp((x,y,z),(R3(rx),R3(ry),0),s); q.parent=p; box(.28,.18,1.5,.08,c,(0,0,.6),p=q); O=[(math.cos(a)*.42,math.sin(a)*.42) for a in [R3(125+i*290/24) for i in range(25)]]; I=[(math.cos(a)*.18,math.sin(a)*.18+.06) for a in [R3(55-i*290/14) for i in range(15)]]; extr(O+I,.2,.05,c,(0,0,1.55),(R3(90),0,0),p=q)
    spanner(g,-.55,.3,.7,0,-14,1.0,'#FFD02E'); screwd(g,.35,.3,.75,'#20B8A6',0,0,1.05).__class__ if False else screwd(g,.35,.3,.75,'#20B8A6',0,0,1.05); screwd(g,.82,.25,.7,'#FFD02E',6,0,.9)
    box(2.3,1.15,1.05,.14,R0,(0,.05,.72),p=g); box(2.36,1.21,.2,.08,R1,(0,.05,1.2),p=g); [box(.26,.14,.34,.07,'#FFD02E',(sx*.72,-.56,1.12),p=g) for sx in(-1,1)]; extr(rpoly(star(.3,.18),.06),.12,.04,'#FFFFFF',(0,-.56,.7),(R3(90),0,0),p=g); tube([(-.7,.05,1.25),(-.62,.05,1.66),(.0,.05,1.74),(.62,.05,1.66),(.7,.05,1.25)],.09,'#3A3346',p=g)
    def nut(g,s,c='#DDE2EC'): g.scale=(s,s,s); extr([(.5*math.cos(R3(a)),.5*math.sin(R3(a))) for a in range(0,360,60)],.32,.06,c,(0,0,.17),(0,0,.3),g,holes=([(.25*math.cos(-R3(a)),.25*math.sin(-R3(a))) for a in range(0,360,20)],))
    def screw(g,s,rz): g.scale=(s,s,s); q=grp((0,0,.2),(0,R3(84),R3(rz))); q.parent=g; cyl(.3,.16,.06,'#DDE2EC',(0,0,-.5),p=q); tube([(0,0,-.42),(0,0,.4)],.11,'#C3CAD8',p=q); [torus(.12,.035,'#DDE2EC',(0,0,-.3+.13*j),q) for j in range(6)]
    def drv(g,s,c,rz): g.scale=(s,s,s); q=grp((0,0,.22),(0,R3(88),R3(rz))); q.parent=g; screwd(q,0,0,-.9,c,0,0)
    def spn(g,s,rz,c='#DDE2EC'): g.scale=(s,s,s); q=grp((0,0,.12),(R3(-90),0,0)); f=grp((0,0,0),(0,0,R3(rz))); f.parent=g; q.parent=f; spanner(q,0,0,-.7,0,0,1,c)
    def tapeb(g,s): g.scale=(s,s,s); q=grp((0,0,0),(0,0,.3)); q.parent=g; box(1.1,.6,1.0,.3,'#20B8A6',(0,0,.52),p=q); cyl(.3,.64,.05,'#FFFFFF',(0,0,.55),(R3(90),0,0),p=q); cyl(.12,.68,.04,'#FF5D4D',(0,0,.55),(R3(90),0,0),p=q)
    lay(cam,[(tapeb,354,524,.8),(nut,330,548,.42),(drv,34,600,.66,'#FF5D4D',62),(nut,70,630,.4,'#FFD02E'),(spn,196,640,.6,104,'#DDE2EC'),(drv,356,396,.6,'#20B8A6',118),(nut,340,430,.36),(spn,22,372,.5,14,'#FF5D4D'),(screw,188,398,.5,30),(screw,350,268,.55,-30),(nut,330,250,.34,'#FFD02E'),(drv,40,240,.55,'#8A5BFF',70),(nut,60,284,.4),(screw,336,180,.5,40)])
    place(cam,'#4A5CA8','#7E8DD0'); shot(OUT('services'),spp)
F=dict(switching=worlds.switching,databases=worlds.databases,vb=worlds.vb,processors=processors,windows=windows,reports=reports,services=services)
if __name__=='__main__': F[sys.argv[-3]](float(sys.argv[-2]),int(sys.argv[-1]))
