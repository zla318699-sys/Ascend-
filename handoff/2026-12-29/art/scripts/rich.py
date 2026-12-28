"""The roomy version: a night world with a real horizon on the path, a strip of it over the lesson, and a tray for the diagrams.
python3 rich.py path,lit,band,try,sel,miss,root,ex K SPP"""
from balance import *
import balance
ST5=[(98,596),(294,522),(118,418),(268,326),(96,226)]
def water(cam,x,y,rx,ry,c='#2A3C8F'):
    m=mat(c,.08,.6,sss=0).copy(); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.07; b.inputs['Specular IOR Level'].default_value=.9
    v=cam.at(x,y); P=[(rx/50*math.cos(t)*(1+.07*math.sin(3*t)+.05*math.cos(5*t)),ry/50/math.sin(cam.e)*math.sin(t)*(1+.08*math.cos(2*t))) for t in [2*math.pi*i/60 for i in range(60)]]
    extr([(a*1.045,b_*1.05) for a,b_ in P],.10,.04,mat('#7A74C6',.8,sss=0),(v.x,v.y,.0)); extr(P,.12,.02,m,(v.x,v.y,.02))
def tower(cam,x,y,s,h,c='#4A48A8',on=1,rz=0):
    g=grp(cam.at(x,y),(0,0,rz),s); box(.9,.7,h,.12,gm(c),(0,0,h/2),p=g)
    for i in range(int(h/.34)):
        for j in range(3): box(.16,.05,.13,.03,gm(['#FFD65A','#8FF5E0','#FFB4D8'][(i*2+j)%3],(2.6 if (i+j*2)%3 else .3) if on else 0),(-.24+j*.24,-.35,.26+i*.32),p=g)
def lantern(cam,x,y,s,c='#FFC85A',em=2.2):
    g=grp(cam.at(x,y),(0,0,0),s); tube([(0,0,0),(0,0,.9)],.07,'#8E87D6',p=g); ball(.26,gm(c,em),(0,0,1.08),p=g)
def gate(cam,x,y,s):
    g=grp(cam.at(x,y),(0,0,0),s); cyl(.92,.14,.06,'#F2C9A8',(0,0,.06),p=g); A=[(-.62,.1,0),(-.62,.1,.9)]+[(-.62*math.cos(t),.1,.9+.62*math.sin(t)) for t in [math.pi*i/14 for i in range(1,14)]]+[(.62,.1,.9),(.62,.1,0)]
    tube(A,.13,'#FFE9D2',p=g); extr([(.52*math.cos(t),.52*math.sin(t)) for t in [math.pi*i/20 for i in range(21)]]+[(-.52,-.85),(.52,-.85)],.04,.01,gm('#FFB070',1.5),(0,.16,.92),(R3(90),0,0),g)
    q=grp((0,-.02,.1),(0,0,R3(-10)),.52); q.parent=g; PT.house(q,'#FFF7EA','#E4577E',1); ball(.13,gm(GOLD,1.6),(0,.1,1.62),p=g); light(cam.at(x,y)+Vector((0,-.9,.8)),'#FFB070',26,.4)
def scene(w,h,k,stars=1):
    reset('clay'); cam=Cam(w,h,40,50,k); world('#a9b0ee','#8a63bb',.55); sun(38,50,1.25,'#cfd6ff',10); area((-9,-6,7),(0,0,0),7,140,'#FFB98A'); PT.night_kit(); return cam
def grass(cam,top,c='#5A57A6'):
    a=cam.at(0,top).y; bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(80,60,1); o.location=(0,a-30,0); o.data.materials.append(mat(c,.9,sss=0))
def hill(cam,x,y,rx,ry,h,c): ball(1,mat(c,.92,sss=0),cam.at(x,y),(rx/50,ry/50*1.2,h))
def path3(name,lit,k,spp):
    cam=scene(W,Hh,k); grass(cam,236)
    for a in((345,214,150,22,1.05,'#4B4799'),(205,214,120,20,.7,'#5550A8'),(10,214,120,22,.95,'#4B4799'),(430,262,90,34,.9,'#4E6FA6'),(-40,320,90,60,.7,'#5C55AE'),(440,430,120,70,.6,'#4F8595'),(-60,520,110,70,.55,'#4F8595'),(470,700,140,90,.5,'#6A559F'),(-50,740,170,90,.5,'#4F8595')): hill(cam,*a)
    water(cam,246,616,108,28); gate(cam,346,284,.86)
    G=[cam.at(300,336),cam.at(330,322),cam.at(350,298)]; tube(spl(P3(G,.08),40),.05,gm('#FFC79A',.6),res=4)
    P=[cam.at(-14,640)]+[cam.at(*p) for p in ST5]; L=spl(P3(P,.12),250); n=len(L)-1; cut=int(n*(.6 if not lit else .8)); on=gm('#8FF5E0',1.5); off=gm('#8E8BC0',0)
    tube(L[:cut:5]+[L[cut]],.085,on,res=4); tube(L[cut::5]+[L[-1]],.085,off,res=4)
    for f in ((.08,.28,.34,.5) if not lit else (.08,.28,.34,.5,.68,.74)): i=int(n*f); v=L[i]; box(.32,.22,.18,.06,gm('#FFFFFF',2.2),(v.x,v.y,.2),(0,0,ang(L,i)))
    LK=['pink','dim','root' if lit else 'here','next' if lit else 'off']
    look={'pink':('#FF6FB0','#FFD0E6',.95,34),'dim':('#C98A66','#F0C39A',.16,5),'here':('#8E66FF','#DCCBFF',.85,40),'root':('#FFB21E','#FFF3B0',1.35,95),'next':('#8E66FF','#DCCBFF',.7,30),'off':('#7C78BE','#A19CD2',0,0)}
    for i in range(4):
        l=LK[i]; e,c,em,w=look[l]; big=i==(3 if lit else 2); s=1.06 if big else .88; g=grp(cam.at(*ST5[i]),(0,0,0),s)
        cyl(1.16,.24,.1,'#9690E0' if l!='off' else '#6F6AB4',(0,0,.1),p=g); z=.225
        if l in('pink','root'): torus(1.0,.065,gm(GOLD,1.4),(0,0,z),g)
        elif l in('here','next'): torus(1.0,.065,gm(GOLD,1.5),(0,0,z),g); torus(1.42,.075,gm('#FFF0B8',.8),(0,0,.06),g)
        else: torus(1.0,.05,'#5B56A0',(0,0,z),g)
        if l=='dim': tube([(math.cos(R3(a)),math.sin(R3(a)),z+.012) for a in range(-128,-51,11)],.065,gm(GOLD,1.3),p=g,res=4)
        q=grp((0,0,.2),(0,0,R3([10,-10,6,-9][i]))); q.parent=g; box(1.42,.95,.56,.18,gm('#5C62E8' if l!='off' else '#6A66B2'),(0,0,.34),p=q); box(1.2,.08,.3,.07,'#221F58',(0,-.47,.34),p=q)
        for j in range(4): box(.19,.08,.15,.03,gm('#F3EEFF' if l!='off' else '#A7A3DC'),(-.42+j*.28,-.5,.3),p=q); ball(.035,gm(['#8FF5E0','#FFD65A','#FF8FC8','#8FF5E0'][j],2.6 if em>.4 else .5 if em else 0),(-.42+j*.28,-.51,.43),p=q)
        m=grp((0,0,.42),(0,0,0),.74); m.parent=q; PT.shroom(m,e,c,em)
        if w: light(cam.at(*ST5[i])+Vector((0,-1.5,1.1)),e,w)
    v=cam.at(*ST5[4]); g=grp(v,(0,0,0),.95); ball(1.12,gm('#FFF1C2',1.3),(0,.4,1.2),p=g); cyl(1.05,.2,.09,'#9690E0',(0,0,.08),p=g)
    for dx,dz,r in((-.47,.42,.24),(.40,.14,.16),(.1,.64,.13),(-.12,-.1,.12)): ball(r,gm('#F3D88F',.95),(dx,.4-math.sqrt(max(0,1.104**2-dx*dx-dz*dz)),1.2+dz),(1,.3,1),p=g)
    light(v+Vector((0,-2.0,1.8)),'#FFE3A0',150,1)
    for a in((192,243,.36,1.5),(208,241,.36,2.5),(226,243,.36,1.9),(243,242,.36,2.2)): tower(cam,*a)
    F=[(fern,30,480,.8,'#3FB6A8'),(fern,372,560,.85,'#3FB6A8'),(fern,196,480,.55,'#4F8CE8'),(fern,214,352,.55,'#3FB6A8'),(fern,24,352,.7,'#8A6BEA'),(fern,372,404,.6,'#4F8CE8'),(fern,190,270,.5,'#8A6BEA'),(fern,366,640,.9,'#4F8CE8'),(fern,190,660,.7,'#3FB6A8'),
       (mini,42,466,.24,'#5FE3E8',1.0),(mini,58,474,.15,'#5FE3E8',1.0),(mini,208,462,.16,'#FF8FC0',.8),(mini,358,408,.2,'#B79CFF',.9),(mini,38,338,.2,'#FF8FC0',.8),(mini,206,556,.16,'#B79CFF',.9),(mini,362,548,.24,'#FFC85A',.9),(mini,34,664,.3,'#5FE3E8',.9),(mini,54,674,.18,'#FF8FC0',.9)]
    if lit: F+=[(mini,346,312,.2,'#FFC85A',1.1),(mini,214,330,.2,'#5FE3E8',1.0),(mini,54,398,.24,'#FFC85A',1.1),(mini,186,398,.2,'#FFC85A',1.1),(mini,226,398,.16,'#FF8FC0',1.0),(mini,176,300,.16,'#B79CFF',1.0)]
    lay(cam,F)
    for a in((186,602,.62),(312,604,.62),(206,300,.5)): lantern(cam,*a)
    random.seed(8)
    for i in range(34 if lit else 24): ball(random.uniform(.022,.042),gm('#FFE9A0',4.5),cam.at(random.uniform(15,375),random.uniform(260,640),random.uniform(1.0,2.2)))
    shot(OUT(name),spp)
def tray(w,h,k):
    cam=studio(w,h,k); a=cam.at(9,9); b=cam.at(w-9,h-9)
    x0,x1,y0,y1=a.x,b.x,b.y,a.y
    extr(rpoly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],.42),.12,.05,mat('#FFFFFF',.7,sss=0),(0,0,.0)); extr(rpoly([(x0+.16,y0+.2),(x1-.16,y0+.2),(x1-.16,y1-.2),(x0+.16,y1-.2)],.32),.10,.02,mat('#D9D5F4',.85,sss=0),(0,0,.045))
    return cam
def do3(n,k,spp):
    D='#8A84C4'; G='#2FA58C'
    if n=='path': path3('r-path',0,k,spp)
    if n=='lit': path3('r-lit',1,k,spp)
    if n=='band':
        cam=scene(390,116,k); grass(cam,66)
        for a in((40,70,130,26,.75,'#4B4799'),(200,72,130,22,.55,'#5550A8'),(360,70,120,28,.8,'#4B4799'),(-10,118,90,40,.5,'#4F8595')): hill(cam,*a)
        for i,(x,y,s,c,co,em) in enumerate(((62,100,.52,'#FFB21E','#FFF3B0',1.3),(104,92,.3,'#FF6FB0','#FFD0E6',1.0),(27,88,.24,'#5FE3E8','#C9FFF4',1.0))): g=grp(cam.at(x,y),(0,0,0),s); PT.shroom(g,c,co,em); light(cam.at(x,y)+Vector((0,-.8,.6)),c,10*s)
        lay(cam,[(fern,128,98,.4,'#3FB6A8'),(fern,12,104,.45,'#8A6BEA')])
        shot(OUT('r-band'),spp)
    if n in('try','sel','miss','root'):
        st={'try':['idle']*3,'sel':['sel','idle','idle'],'miss':['miss','idle','idle'],'root':['plain','root','plain']}[n]; wr={'root':(G,G,'#BDB8DC')}.get(n,(D,D,D))
        cam=tray(362,224,k); T=[(181,60),(84,164),(278,164)]; a,b,c=T
        for (p,q),col in zip(((a,b),(b,c),(a,c)),wr): wire(cam,p,q,col,.085)
        for p,s in zip(T,st): dev(cam,*p,s,.96)
        shot(OUT('r-'+n),spp)
    if n=='ex': cam=tray(362,108,k); wire(cam,(84,56),(250,56),G,.085); dev(cam,84,56,'plain',.8); dev(cam,250,56,'root',.8); shot(OUT('r-ex'),spp)
if __name__=='__main__':
    for n in sys.argv[1].split(','): do3(n,float(sys.argv[2]),int(sys.argv[3]))
