"""The lesson, drawn in every state: python3 lesson.py NAME K SPP. Names: try sel miss root why ex end db dbx"""
from worlds import *
import worlds, toy, sys
import path as PT
TRI=[(195,380),(98,542),(292,542)]                       # 32768, 20480, 28672
def disc(g,c,off,s,em=1.4):
    cyl(1.16,.24,.1,c,(0,0,.1),p=g); z=.225
    if s=='root': torus(1.0,.065,gm(GOLD,1.3*em),(0,0,z),g)
    elif s=='sel': torus(1.0,.05,off,(0,0,z),g); torus(1.4,.085,gm('#FFFFFF' if em<1.2 else '#FFF3CF',.75*em),(0,0,.07),g)
    else: torus(1.0,.05,off,(0,0,z),g)
KEEP=TRI
LOOK={'idle':('#8E66FF','#CDB8FF',.55,14),'sel':('#A886FF','#F0E6FF',.95,45),'miss':('#6F6AA8','#8F8BC4',0,0),'root':('#FFB21E','#FFF3B0',1.35,150),'pink':('#FF6FB0','#FFD0E6',.8,30),'mint':('#35C9C4','#C9FFF4',.8,30),'off':('#7C78BE','#9A95D6',0,0)}
def switch(cam,x,y,s,look,rz=0,lift=0,ports=4):
    e,c,em,w=LOOK[look]; lit=em>.3
    g=grp(cam.at(x,y),(0,0,0),s); disc(g,'#8E87D6' if look!='off' else '#6660AC','#5B56A0',look)
    q=grp((0,0,.2+lift),(0,0,R3(rz))); q.parent=g; box(1.42,.95,.56,.18,gm('#5C62E8' if look not in('off','miss') else '#5A58B4'),(0,0,.34),p=q); box(1.2,.08,.3,.07,'#221F58',(0,-.47,.34),p=q)
    for j in range(4): box(.19,.08,.15,.03,gm('#F3EEFF'),(-.42+j*.28,-.5,.3),p=q); ball(.035,gm(['#8FF5E0','#FFD65A','#FF8FC8','#8FF5E0'][j],2.5 if lit else 0),(-.42+j*.28,-.51,.43),p=q)
    m=grp((0,0,.42),(R3(7) if look=='miss' else 0,R3(-7) if look=='miss' else 0,0),.74); m.parent=q; m.scale=(.74,.74,.68 if look=='miss' else .74); PT.shroom(m,e,c,em)
    if w: light(cam.at(x,y)+Vector((0,-1.7*s,1.3*s)),e,w*s*s*.8)
    return g
def ground(cam,hills=1):
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#4E4C93',.9,sss=0))
    if hills:
        for x,y,rx,ry,h,c in((-40,760,200,90,.5,'#3F7F86'),(450,740,170,90,.5,'#6A559F'),(-90,330,120,85,.6,'#4F7C92'),(480,400,130,95,.7,'#3F7F86'),(-30,190,190,80,.9,'#4A468C'),(430,170,190,90,.9,'#51498F'),(195,60,330,90,1.2,'#3D3A7C')): ball(1,mat(c,.9,sss=0),cam.at(x,y),(rx/50,ry/50*1.2,h))
def night0(w,h,k,u=50,e=40):
    reset('clay'); cam=Cam(w,h,e,u,k); world('#a7a6e0','#7d5fae',.52); sun(40,48,1.3,'#d5d6ff',12); PT.night_kit(); return cam
def fern(g,s,c):
    for a in range(-60,61,24): t=R3(a); tube([(0,0,0),(math.sin(t)*.45*s,-.1*s,(.6*math.cos(t)+.1)*s),(math.sin(t)*s,-.25*s,(.75*math.cos(t)+.05)*s)],.12*s,c,p=g,taper=[1,.9,.35])
def mini(g,s,c,em): g.scale=(s,s,s); PT.shroom(g,c,c,em)
def flies(cam,n,x0,x1,y0,y1,seed=8):
    random.seed(seed)
    while n:
        x,y=random.uniform(x0,x1),random.uniform(y0,y1)
        if all(abs(x-a)>86 or not -122<y-b<62 for a,b in KEEP): n-=1; v=cam.at(x,y); ball(random.uniform(.025,.045),gm('#FFE9A0',4),(v.x,v.y,.0+.02))
def cable(cam,a,b,on,packs=(),r=.12):
    A,B=cam.at(*a),cam.at(*b); m=gm('#8FF5E0',1.7) if on==1 else gm('#A9A3E8',.22) if on==0 else gm('#6D69AE',0); tube([(A.x,A.y,.14),((A.x+B.x)/2,(A.y+B.y)/2,.14),(B.x,B.y,.14)],r,m,res=4)
    for t in packs: v=A.lerp(B,t); box(.42,.3,.24,.08,gm('#FFFFFF',2.2),(v.x,v.y,.24),(0,0,math.atan2(B.y-A.y,B.x-A.x)))
def ring3(name,looks,links,k,spp):
    cam=night0(W,Hh,k); ground(cam); T,L,Rr=TRI
    cable(cam,T,L,links[0],(.5,) if links[0]==1 else ()); cable(cam,L,Rr,links[1],(.5,) if links[1]==1 else ()); cable(cam,T,Rr,links[2])
    for i,(p,l) in enumerate(zip(TRI,looks)): switch(cam,*p,1.24 if l=='root' else 1.15 if l=='sel' else 1.16,l,[0,-9,9][i],.16 if l=='root' else .03 if l=='sel' else 0)
    lay(cam,[(fern,30,420,.8,'#4F8CE8'),(fern,362,398,.8,'#8A6BEA'),(fern,356,640,.9,'#3FB6A8'),(fern,28,664,.9,'#3FB6A8'),(mini,344,452,.24,'#5FE3E8',.8),(mini,56,446,.2,'#FF8FC0',.7),(mini,196,640,.22,'#5FE3E8',.7),(fern,176,652,.55,'#8A6BEA'),(fern,40,290,.6,'#3FB6A8'),(fern,350,280,.6,'#3FB6A8')]); flies(cam,20,20,370,270,660); shot(OUT(name),spp)
def do(n,k,spp):
    global KEEP
    if n=='try': ring3('l-try',['idle']*3,(0,0,0),k,spp)
    if n=='sel': ring3('l-sel',['sel','idle','idle'],(0,0,0),k,spp)
    if n=='miss': ring3('l-miss',['miss','idle','idle'],(0,0,0),k,spp)
    if n=='root': ring3('l-root',['mint','root','pink'],(1,1,0),k,spp)
    if n=='ex':
        cam=night0(362,132,k,37); ground(cam,0); a,b=(60,86),(214,86); cable(cam,a,b,1,(.5,)); switch(cam,*a,1.0,'off',-8); switch(cam,*b,1.06,'root',8,.1); lay(cam,[(fern,8,108,.7,'#4F8CE8'),(fern,350,104,.7,'#3FB6A8'),(mini,136,56,.22,'#5FE3E8',.8),(mini,318,112,.2,'#FF8FC0',.7)]); shot(OUT('l-ex'),spp)
    if n=='why':
        cam=night0(W,Hh,k); ground(cam); a,b,c=(62,318),(195,366),(330,318); KEEP=[a,b,c,(195,330)]
        for p in(a,c): cable(cam,b,p,1,(.52,))
        switch(cam,*a,.9,'mint',-12); switch(cam,*c,.9,'pink',12); v=cam.at(*b); cyl(2.1,.9,.18,'#7F78C8',(v.x,v.y,.4)); cyl(1.86,.12,.05,'#9C95E0',(v.x,v.y,.88)); q=switch(cam,*b,1.62,'root',0); q.location.z=.92
        lay(cam,[(fern,28,420,.9,'#4F8CE8'),(fern,360,424,.9,'#3FB6A8'),(mini,64,438,.26,'#FF8FC0',.8),(mini,326,440,.26,'#5FE3E8',.8),(fern,30,240,.7,'#3FB6A8'),(fern,356,236,.7,'#8A6BEA')]); flies(cam,18,20,370,120,440,3); shot(OUT('l-why'),spp)
    if n=='end':
        worlds.ST[:]=['lit','dim','lit','no','no']; worlds.CAPS=[('#FF6FB0','#FFD0E6',.95,50),('#C98A66','#F0C39A',.14,5),('#FFB21E','#FFF3B0',1.55,190),('#7C78BE','#9A95D6',0,0),('#7C78BE','#9A95D6',0,0)]; worlds.NEXT=34; worlds.NAME='l-end'; worlds.OUT=OUT; switching(k,spp)
    if n=='db':
        reset('clay'); cam=Cam(W,Hh,40,50,k); world('#fff4e6','#ffe0cc',.92); sun(36,-50,2.5,'#ffe3bf',10); area((8,-10,8),(0,0,0),9,200,'#ffd3dc')
        bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#F9E3C4',.85,sss=0))
        for x,y,rx,ry,h,c in((-40,770,200,100,.5,'#CFE0B4'),(440,740,160,100,.5,'#CFE0B4'),(-80,420,120,95,.6,'#F6CDB4'),(480,430,130,110,.7,'#CFE0B4'),(-30,200,200,110,.9,'#BFD8B8'),(430,190,200,110,.9,'#F5BFB4'),(195,56,330,86,1.2,'#F6CDB4')): ball(1,mat(c,.85,sss=0),cam.at(x,y),(rx/50,ry/50*1.2,h))
        P=[cam.at(-30,560),cam.at(74,520),cam.at(195,548),cam.at(316,520),cam.at(420,560)]; tube([(p.x,p.y,-.1) for p in P],.34,'#FFFBF0')
        for i,(x,y,c,d) in enumerate(((70,520,'#F08A8A','#D9606A'),(195,552,'#FFC23A','#EE9A1F'),(320,520,'#6FBFA0','#3E9A7C'))):
            s='sel' if i==1 else 'idle'; g=grp(cam.at(x,y),(0,0,0),1.24 if i==1 else 1.06); disc(g,'#C98A6B','#A96F53',s,1.0); q=grp((0,.1,.78+(.16 if i==1 else 0)),(R3(-40),0,0),1.0); q.parent=g
            box(2.12,.2,1.44,.13,c,(0,.02,0),p=q); box(1.94,.2,1.26,.1,'#FFFFFF',(0,-.02,0),p=q); box(.4,.1,.42,.05,d,(-.68,-.12,.32),p=q); ball(.09,'#FFFFFF',(-.68,-.18,.32),(1,.4,1),p=q)
            for j,w in enumerate((.9,.62)): box(w,.06,.06,.025,'#E9DCCB',(.86-w/2,-.12,-.32-.16*j),p=q)
        def tree(g,s,c,pine=0):
            g.scale=(s,s,s); tube([(0,0,0),(0,0,.6)],.1,'#9A5B45',p=g)
            if pine:
                for i in range(3): lathe([(.62-.13*i,0),(.6-.13*i,.08),(.3-.08*i,.42),(.02,.66),(0,.67)],c,(0,0,.42+i*.38),p=g)
            else: ball(.58,c,(0,0,1.0),(1,1,1.08),p=g); ball(.34,c,(.4,-.1,.78),p=g)
        A,B,C='#A3C98F','#7DB5A2','#F5A9A6'; lay(cam,[(tree,34,662,.95,B,1),(tree,62,676,.6,A),(tree,358,650,.95,A),(tree,330,668,.6,C),(tree,28,418,.7,A),(tree,364,410,.75,B,1),(tree,196,436,.5,C),(tree,196,668,.45,B,1)]); shot(OUT('l-db'),spp)
    if n=='dbx':
        reset('clay'); cam=Cam(362,196,10,50,k); world('#bfe6ff','#ffe9d6',.95); sun(40,-40,2.4,'#ffe3bf',12); area((6,-10,6),(0,0,0),8,160,'#ffd3dc'); g=grp(cam.at(181,184),(0,0,0),1.0)
        bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,cam.at(181,184).z)); bpy.context.object.data.materials.append(mat('#CFE0A8',.85,sss=0))
        for x,r,c in((-3.1,1.5,'#A9D3BF'),(3.2,1.9,'#BFD8A0')): ball(1,mat(c,.85,sss=0),(x,5,0),(r*1.4,1,r))
        for f in range(3):
            z=.44+f*.92; box(5.3,1.3,.9,.14,'#FFF3E2' if f%2==0 else '#FBE0CC',(0,0,z),p=g)
            for j,w in enumerate((1.5,1.5,1.3)): x=(1.7,.06,-1.55)[j]; box(w+.1,.12,.64,.12,'#F0B27A',(x,-.64,z),p=g); box(w,.12,.54,.1,mat('#FFFFFF',.8,sss=0),(x,-.69,z),p=g)
        extr(rpoly([(-3.0,0),(3.0,0),(2.1,.78),(-2.1,.78)],.16),1.7,.09,'#E4577E',(0,0,2.72),(R3(90),0,0),p=g)
        for x,s in((-3.3,.8),(3.35,.75)): t=grp((x,-.2+cam.at(181,184).y,0)); [lathe([(.62-.13*i,0),(.6-.13*i,.08),(.3-.08*i,.42),(.02,.66),(0,.67)],'#7DB5A2',(0,0,.3+i*.38),p=t) for i in range(3)]; t.scale=(s,s,s)
        shot(OUT('l-dbx'),spp)
OUT=lambda n: os.environ.get('OUT','out')+f'/{n}.png'
if __name__=='__main__':
    for n in sys.argv[1].split(','): do(n,float(sys.argv[2]),int(sys.argv[3]))
