"""Seven worlds on one path. The places of the stations, their stands, their rings of light and the camera are the same in all seven."""
from toy import *
import toy
W,Hh=390,844; N=[(288,606),(126,556),(236,462),(108,352),(270,300),(172,214)]; PLACE=(60,464); R3=math.radians
GOLD='#FFC21F'; SC=[.95,.95,1.12,.95,.95]; ST=['lit','dim','here','no','no']
def P3(P,z=0): return [Vector((p.x,p.y,z)) for p in P]
def flat(o):
    o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons)); return o
def gm(c,em=0,rough=.4): return mat(c,rough,.2,em,'gloss')
def pm(c,em=0,sss=0): return mat(c,.9,0,em,'paper',sss)
def plain(c,rough=.8): return mat(c,rough,0,0,'gloss',0)
def torus(R,r,c,loc=(0,0,0),p=None): return lathe([(R+r*math.cos(t),r*math.sin(t)) for t in [2*math.pi*j/14 for j in range(15)]],c,loc,p=p)
def light(v,c,e,size=.5):
    l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=srgb(c)[:3]; l.shadow_soft_size=size; o=bpy.data.objects.new('p',l); bpy.context.collection.objects.link(o); o.location=v; return o
def stand(cam,i,c,off,em=1.0):
    """the stand of a station: a disc and its ring of light. All of it lit, a third of it lit, a double ring, or none."""
    g=grp(cam.at(*N[i]),(0,0,0),SC[i]); cyl(1.16,.24,.1,c,(0,0,.1),p=g); s=ST[i]; z=.225
    if s=='lit': torus(1.0,.06,gm(GOLD,1.1*em),(0,0,z),g)
    elif s=='here': torus(1.0,.065,gm(GOLD,1.3*em),(0,0,z),g); torus(1.42,.075,gm('#FFFFFF' if em<1.2 else '#FFF0B8',.5*em),(0,0,.06),g)
    else: torus(1.0,.05,off,(0,0,z),g)
    if s=='dim': tube([(1.0*math.cos(R3(a)),1.0*math.sin(R3(a)),z+.012) for a in range(-128,-51,11)],.062,gm(GOLD,1.0*em),p=g,res=4)
    q=grp((0,0,.2)); q.parent=g; return q,s
def place(cam,c1,c2): v=cam.at(*PLACE); cyl(.95,.3,.13,c1,(v.x,v.y,.15)); cyl(.8,.08,.04,c2,(v.x,v.y,.31))
def spl(P,n=120):
    """a smooth line through the stations, with the direction at every point"""
    out=[]; Q=[P[0]]+list(P)+[P[-1]]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1],Q[i],Q[i+1],Q[i+2]
        for k in range(n//(len(P)-1)):
            t=k/(n//(len(P)-1)); out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-1].copy()); return out
def ribbon(L,w,h,c,z=0,p=None):
    V=[];F=[]
    for i,v in enumerate(L):
        t=(L[min(i+1,len(L)-1)]-L[max(i-1,0)]); n=Vector((-t.y,t.x,0)).normalized()*w/2
        V+=[v+n+Vector((0,0,z)),v-n+Vector((0,0,z)),v-n+Vector((0,0,z+h)),v+n+Vector((0,0,z+h))]
        if i: a=4*(i-1);b=4*i; F+=[(a+3,b+3,b+2,a+2),(a,a+3,b+3,b)[::-1],(a+1,b+1,b+2,a+2)[::-1],(a,b,b+1,a+1)]
    me=bpy.data.meshes.new('r'); me.from_pydata(V,[],F); me.update(); o=_add0(me,c,p); return flat(o)
def _add0(me,c,p): return toy._add(me,'r',c,parent=p)
def ang(L,i): t=L[min(i+1,len(L)-1)]-L[max(i-1,0)]; return math.atan2(t.y,t.x)
def gear(R,h,c,loc=(0,0,0),rot=(0,0,0),p=None,n=9,hole=.36):
    P=[]
    for i in range(n):
        a=2*math.pi*i/n; w=math.pi/n
        for d,r in((-.62,.8),(-.36,1.0),(.36,1.0),(.62,.8)): P.append((R*r*math.cos(a+d*w),R*r*math.sin(a+d*w)))
    H=[(R*hole*math.cos(-2*math.pi*k/28),R*hole*math.sin(-2*math.pi*k/28)) for k in range(28)]
    return extr(P,h,min(.05,h*.3),c,loc,rot,p,holes=(H,))
def smoke(g,x,y,z,s=1,c='#FFFDF6'):
    for px,pz,pr in((0,0,.10),(.10,.22,.14),(.02,.5,.18)): ball(pr*s,c,(x+px*s,y,z+pz*s),p=g)
def lay(cam,L):
    for f,x,y,*a in L: f(grp(cam.at(x,y),(0,0,0)),*a)
# 1 ---------------------------------------------------------------- Switching: night, the cables are the path
CAPS=None; NEXT=0; NAME='switching'
def switching(k,spp):
    reset('clay'); cam=Cam(W,Hh,40,50,k); world('#a7a6e0','#7d5fae',.52); sun(40,48,1.3,'#d5d6ff',12); import path as PT; PT.night_kit()
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#4E4C93',.9,sss=0))
    for x,y,rx,ry,h,c in((-30,735,190,95,.5,'#3F7F86'),(450,700,140,80,.5,'#6A559F'),(-70,390,110,85,.6,'#4F7C92'),(455,410,115,90,.7,'#3F7F86'),(-60,260,130,80,.8,'#6A559F'),(420,170,160,80,.9,'#5B4E96'),(40,110,200,75,1.0,'#474389'),(270,50,240,70,1.2,'#3D3A7C')): ball(1,mat(c,.9,sss=0),cam.at(x,y),(rx/50,ry/50*1.2,h))
    P=[cam.at(420,664)]+[cam.at(*n) for n in N]; on=gm('#8FF5E0',1.7); off=gm('#8580C4',0)
    A=spl(P3(P[:4],.12),150); B=spl(P3(P[3:],.12),150); tube(A[:-3:6]+[A[-1]],.1,on,res=4); tube(B[:-3:6]+[B[-1]],.1,off,res=4); NEXT and (tube(B[:NEXT:4],.112,on,res=4),box(.34,.24,.2,.07,gm('#FFFFFF',2.4),(B[NEXT].x,B[NEXT].y,.2),(0,0,ang(B,NEXT))))
    for i in (26,38,76,88,126): v=A[i]; box(.34,.24,.2,.07,gm('#FFFFFF',2.2),(v.x,v.y,.2),(0,0,ang(A,i)))
    CAP=CAPS or [('#FF6FB0','#FFD0E6',.95,50),('#C98A66','#F0C39A',.14,5),('#FFB21E','#FFF3B0',1.3,120),('#7C78BE','#9A95D6',0,0),('#7C78BE','#9A95D6',0,0)]
    for i in range(5):
        g,s=stand(cam,i,'#8E87D6' if i<3 else '#6660AC','#5B56A0',1.5); e,c,em,w=CAP[i]; body='#5C62E8' if i<3 else '#6A66B2'
        q=grp((0,0,0),(0,0,R3([10,-10,0,10,-10][i]))); q.parent=g; box(1.42,.95,.56,.18,gm(body),(0,0,.34),p=q); box(1.2,.08,.3,.07,'#221F58',(0,-.47,.34),p=q)
        for j in range(4): box(.19,.08,.15,.03,gm('#F3EEFF' if i<3 else '#A7A3DC'),(-.42+j*.28,-.5,.3),p=q); ball(.035,gm(['#8FF5E0','#FFD65A','#FF8FC8','#8FF5E0'][j],2.5 if s in('lit','here') else .5 if s=='dim' else 0),(-.42+j*.28,-.51,.43),p=q)
        m=grp((0,0,.42),(0,0,0),.74); m.parent=q; PT.shroom(m,e,c,em)
        if w: light(cam.at(*N[i])+Vector((0,-1.5,1.2)),e,w)
    v=cam.at(*N[5]); g=grp(v); ball(1.06,gm('#FFF1C2',1.25),(0,.5,1.12),p=g); cyl(.95,.2,.09,'#8E87D6',(0,0,.08),p=g)
    for dx,dz,r in((-.45,.4,.23),(.38,.13,.15),(.09,.61,.12),(-.11,-.09,.11)): ball(r,gm('#F3D88F',.9),(dx,.5-math.sqrt(max(0,1.046**2-dx*dx-dz*dz)),1.12+dz),(1,.3,1),p=g)
    box(.44,.2,.34,.09,gm('#5C62E8'),(.32,-.52,.5),(R3(-20),0,0),p=g); box(.28,.12,.18,.05,'#221F58',(.32,-.63,.5),(R3(-20),0,0),p=g); light(v+Vector((0,-1.8,1.6)),'#FFE3A0',150,1)
    def fern(g,s,c):
        for a in range(-60,61,24): t=R3(a); tube([(0,0,0),(math.sin(t)*.45*s,-.1*s,(.6*math.cos(t)+.1)*s),(math.sin(t)*s,-.25*s,(.75*math.cos(t)+.05)*s)],.12*s,c,p=g,taper=[1,.9,.35])
    def mini(g,s,c,em): g.scale=(s,s,s); PT.shroom(g,c,c,em)
    lay(cam,[(fern,358,530,.8,'#3FB6A8'),(fern,30,590,.9,'#4F8CE8'),(fern,204,640,.6,'#3FB6A8'),(fern,352,396,.8,'#8A6BEA'),(fern,24,388,.7,'#3FB6A8'),(fern,346,236,.7,'#3FB6A8'),(fern,48,262,.7,'#8A6BEA'),(mini,336,522,.32,'#5FE3E8',.9),(mini,320,534,.2,'#5FE3E8',.9),(mini,52,632,.24,'#FF8FC0',.7),(mini,338,412,.24,'#B79CFF',.9),(mini,66,284,.2,'#FF8FC0',.7),(mini,326,252,.22,'#5FE3E8',.8)])
    random.seed(8)
    for i in range(24): ball(random.uniform(.025,.045),gm('#FFE9A0',4),cam.at(random.uniform(15,375),random.uniform(140,650),random.uniform(1.2,2.4)))
    place(cam,'#8E87D6','#A39CE2'); shot(OUT(NAME),spp)
# 2 ---------------------------------------------------------------- Databases: a village, every house a table
def databases(k,spp):
    reset('clay'); cam=Cam(W,Hh,40,50,k); world('#fff4e6','#ffe0cc',.92); sun(36,-50,2.5,'#ffe3bf',10); area((8,-10,8),(0,0,0),9,200,'#ffd3dc')
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#F9E3C4',.85,sss=0))
    for x,y,rx,ry,h,c in((-30,735,190,95,.5,'#CFE0B4'),(440,665,120,90,.5,'#CFE0B4'),(-60,390,110,95,.6,'#F6CDB4'),(450,410,115,110,.7,'#CFE0B4'),(-60,240,130,90,.8,'#BFD8B8'),(420,150,190,90,.9,'#F3B9AE'),(40,90,210,80,1.0,'#F0A9A4'),(260,40,240,70,1.2,'#B9D3C0')): ball(1,mat(c,.85,sss=0),cam.at(x,y),(rx/50,ry/50*1.2,h))
    P=[cam.at(420,664)]+[cam.at(*n) for n in N]; tube([(p.x,p.y,-.1) for p in P],.36,'#FFFBF0')
    def silo(g,c1,c2,roof,s,n=3,r=.66,h=.4,door=1,cols=3):
        on=gm('#FFD23F',1.9); dm=mat('#B99A88'); of=mat('#8E7B78'); 
        for b in range(n): cyl(r,h,.1,c1 if b%2==0 else c2,(0,0,.02+h*(b+.5)),p=g)
        lathe([(r+.2,0),(r+.18,.07),(r*.62,.42),(.05,.82),(0,.83)],roof,(0,0,n*h+.0),p=g)
        for b in range(n):
            for j in range(cols):
                a=R3(-90+(j-(cols-1)/2)*34)
                if b==0 and door:
                    if j==(cols-1)//2: box(.3,.12,.36,.1,'#A5553A',(0,-r+.0,.2),p=g); ball(.03,'#FFC94D',(.08,-r-.07,.2),p=g)
                    continue
                m=on if s in('lit','here') else (on if (b==n-1 and j==0) else dm) if s=='dim' else of
                fr='#C46A45' if s in('lit','here') else '#A9826E' if s=='dim' else '#A5968C'; box(.31,.1,.29,.06,fr,((r-.01)*math.cos(a),(r-.01)*math.sin(a),h*(b+.5)+.02),(0,0,a+math.pi/2),p=g); box(.23,.1,.21,.04,m,((r+.02)*math.cos(a),(r+.02)*math.sin(a),h*(b+.5)+.02),(0,0,a+math.pi/2),p=g)
    C=[('#FFFFFF','#FFF4E6','#F08A5D'),('#F3E6D8','#EAD3C6','#DDA898'),('#FFFFFF','#FFEFF1','#E4577E'),('#F0E5D8','#E6DACB','#CFC1B2'),('#F0E5D8','#E6DACB','#CFC1B2')]
    for i in range(5):
        g,s=stand(cam,i,'#C98A6B' if i<3 else '#DDBFA6','#A96F53' if i<3 else '#C4A48A',1.15); q=grp((0,0,0),(0,0,R3([-8,8,-4,8,-8][i])),.98); q.parent=g; silo(q,*C[i],s)
        if s in('lit','here'): light(cam.at(*N[i])+Vector((0,-1.5,.8)),'#FFC86A',6)
    g=grp(cam.at(*N[5]),(0,0,0),1.0); cyl(1.5,.24,.1,'#FFFBF0',(0,0,.08),p=g); on='here'
    for sx in(-1,1): t=grp((sx*.82,.1,.16),(0,0,0),.9); t.parent=g; silo(t,'#FFFBF2','#FBE3DA','#7DB5A2','here',4,.46,.36,0,2)
    t=grp((0,0,.16)); t.parent=g; silo(t,'#FBE3DA','#FFFBF2','#E4577E','here',4,.62,.44,1,3); tube([(0,0,2.45),(0,0,3.0)],.04,'#8A4B3C',p=g); extr(rpoly([(0,0),(0,.34),(.5,.17)][::-1],.05),.09,.04,'#FFC94D',(.02,0,2.64),(R3(90),0,0),p=g)
    def key(g,s,rz):
        g.scale=(s,s,s); q=grp((0,0,.55),(R3(78),0,R3(rz))); q.parent=g; Y=gm('#FFC02E',0,.3); torus(.36,.13,Y,(0,.55,0),q); tube([(0,.22,0),(0,-.7,0)],.11,Y,p=q); box(.34,.18,.18,.06,Y,(.2,-.6,0),p=q); box(.28,.16,.18,.06,Y,(.17,-.32,0),p=q)
    def tree(g,s,c,pine=0):
        g.scale=(s,s,s); tube([(0,0,0),(0,0,.6)],.1,'#9A5B45',p=g)
        if pine:
            for i in range(3): lathe([(.62-.13*i,0),(.6-.13*i,.08),(.3-.08*i,.42),(.02,.66),(0,.67)],c,(0,0,.42+i*.38),p=g)
        else: ball(.58,c,(0,0,1.0),(1,1,1.08),p=g); ball(.34,c,(.4,-.1,.78),p=g)
    A,B,C='#A3C98F','#7DB5A2','#F5A9A6'
    lay(cam,[(tree,356,530,.95,A),(tree,332,545,.65,B,1),(tree,30,592,.95,B,1),(tree,56,610,.7,A),(tree,204,632,.65,C),(tree,354,396,.85,C),(tree,22,392,.8,A),(tree,188,388,.45,B,1),(key,186,316,.62,14),(tree,352,248,.75,B,1),(tree,332,236,.55,B,1),(tree,48,266,.7,C),(tree,38,210,.75,B,1),(tree,306,186,.6,A),(key,344,456,.7,-14)])
    place(cam,'#C98A6B','#F6E6CF'); shot(OUT('databases'),spp)
# 3 ---------------------------------------------------------------- Visual Basic: sweets, everything is a control
def vb(k,spp):
    reset('vinyl'); cam=Cam(W,Hh,40,50,k); world('#ffffff','#d8f6ff',.95); sun(52,-35,2.3,'#fff6ea',14); area((7,-14,9),(0,0,0),8,380,'#ffd9ec')
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#5AD9E8',.6,0,sss=0)); F='#FFF7FB'; K='#FF9FCB'
    def cream(pts,c): blob([(cam.at(x,y).x,cam.at(x,y).y,-.25,r) for x,y,r in pts],mat(c,.45,.2),res=.18)
    cream([(-10,750,2.2),(70,775,1.6),(-22,690,1.4),(120,820,1.5)],K); cream([(410,262,1.5),(404,215,1.2),(414,310,1.0)],K); cream([(-12,120,2.1),(60,92,1.7),(130,60,1.6),(-18,185,1.2)],F); cream([(404,90,2.1),(330,68,1.6),(262,50,1.4),(410,150,1.1)],F); cream([(414,700,1.6),(404,640,.9),(350,750,1.4)],F); cream([(-18,366,1.1),(-14,330,.8)],F)
    P=[cam.at(420,664)]+[cam.at(*n) for n in N]; tube([(p.x,p.y,.12) for p in P[:4]],.19,'#FFFFFF'); tube([(p.x,p.y,.12) for p in P[3:]],.19,'#A9ECF4')
    S=[('#FF3D8B','#C81E63','#FFFFFF'),('#F3A6C6','#D07FA4','#FFF0F7'),('#8A5BFF','#6236D6','#FFFFFF'),('#C9F3F8','#8FD8E2','#66BFCB'),('#C9F3F8','#8FD8E2','#66BFCB')]
    for i in range(5):
        a,b,w=S[i]; g,s=stand(cam,i,'#FFFFFF' if i<3 else '#DDF6FA','#A5DFE8',.8); q=grp((0,0,0),(R3(16),0,R3([-8,8,-4,8,-8][i])),.84); q.parent=g; box(1.72,1.5,.5,.22,b,(0,0,.4),p=q); box(1.56,1.36,.62,.27,mat(a,.22,.8,sss=.45),(0,0,.82),p=q,puff=.11); z=1.25; m=mat(w,.35,.4,sss=0)
        if i==0: box(.95,.46,.16,.22,m,(0,0,z),p=q); ball(.17,a,(.22,0,z+.08),(1,1,.6),p=q)
        if i==1: box(.95,.14,.14,.06,m,(0,0,z),p=q); ball(.2,m,(-.18,0,z+.06),(1,1,.7),p=q)
        if i==2: extr(rpoly([(x*.95-.3,y*.95+.5) for x,y in [(0,0),(0,-1.0),(.24,-.78),(.4,-1.12),(.58,-1.04),(.43,-.71),(.74,-.7)]][::-1],.06),.18,.05,m,(0,0,z+.05),p=q)
        if i==3: torus(.28,.07,m,(0,0,z+.03),q); ball(.13,m,(0,0,z+.03),(1,1,.6),p=q)
        if i==4: box(.6,.6,.12,.14,m,(0,0,z),p=q)
    g=grp(cam.at(*N[5]),(0,0,0),.98); cyl(1.5,.2,.09,'#FFFFFF',(0,0,.08),p=g); cyl(1.18,.8,.16,'#FF7FB6',(0,0,.55),p=g); cyl(1.22,.3,.14,F,(0,0,.98),p=g,dome=.03); cyl(.78,.62,.14,GOLD,(0,0,1.33),p=g); cyl(.82,.26,.12,F,(0,0,1.64),p=g,dome=.03)
    for i in range(9): t=2*math.pi*i/9; ball(.15,['#FF3D5E','#2F7BFF','#8EDB2E'][i%3],(1.02*math.cos(t),1.02*math.sin(t),1.2),p=g)
    for i in range(10): t=2*math.pi*(i+.5)/10; tube([(1.19*math.cos(t),1.19*math.sin(t),.98),(1.22*math.cos(t),1.22*math.sin(t),.8-.16*(i%3))],.12,F,p=g)
    extr(rpoly(star(.54,.32),.12),.24,.055,'#FF3D8B',(0,0,2.26),(R3(82),0,0),p=g)
    def lolly(g,s,c,rz=0):
        g.scale=(s,s,s); tube([(0,0,0),(0,0,1.5)],.07,'#FFFFFF',p=g); q=grp((0,0,2.1),(R3(82),0,rz)); q.parent=g; cyl(.78,.36,.17,c,p=q); tube([((.08+.075*t)*math.cos(t),(.08+.075*t)*math.sin(t),.2) for t in [j*.5 for j in range(17)]],.065,'#FFFFFF',p=q)
    def drop(g,s,c): g.scale=(s,s,s); lathe([(.62*math.cos(t)**.7 if t<1.57 else 0,.95*math.sin(t)) for t in [j*math.pi/2/14 for j in range(15)]],mat(c,.3,sss=.4),p=g)
    def toggle(g,s,c,rz): g.scale=(s,s,s); q=grp((0,0,.3),(R3(26),0,R3(rz))); q.parent=g; box(1.5,.8,.5,.24,c,p=q); ball(.33,'#FFFFFF',(.36,0,.2),(1,1,.8),p=q)
    def check(g,s,c,rz): g.scale=(s,s,s); q=grp((0,0,.4),(R3(30),0,R3(rz))); q.parent=g; box(.95,.95,.5,.22,c,p=q); tube([(-.24,.0,.3),(-.06,-.17,.3),(.27,.2,.3)],.075,'#FFFFFF',p=q,res=1)
    lay(cam,[(lolly,352,392,.86,'#FF3D5E',.1),(lolly,30,322,.8,'#8A5BFF',-.1),(lolly,352,212,.72,'#FF8A1F'),(toggle,352,524,.62,'#8EDB2E',-14),(check,34,590,.6,'#FF8A1F',12),(drop,66,612,.42,'#FF3D5E'),(toggle,196,640,.6,'#8A5BFF',8),(drop,188,390,.36,'#FF3D8B'),(drop,202,398,.26,'#8EDB2E'),(drop,60,262,.46,'#FF3D5E'),(drop,328,540,.34,GOLD),(check,196,268,.34,'#2F7BFF',-10)])
    place(cam,'#FFFFFF','#FFD9EA'); shot(OUT('vb'),spp)
OUT=lambda n: os.environ.get('OUT','out')+f'/w-{n}.png'
