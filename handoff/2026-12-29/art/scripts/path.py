from toy import *
import toy, subj, json
W,Hh=390,844
N=[(288,612),(128,560),(236,462),(110,352),(268,300),(172,212)]   # five stations and the exam, bottom to top, in points
PLACE=(76,470)
R3=math.radians
def icon(kind,c,z,p,s=1,h=.16):
    if kind=='check': tube([(-.3*s,.02*s,z),(-.08*s,-.2*s,z),(.34*s,.24*s,z)],.09*s,c,p=p,res=1)
    if kind=='play': extr(rpoly([(-.24*s,.33*s),(-.24*s,-.33*s),(.36*s,0)][::-1],.12*s),h,.07,c,(0,0,z),p=p)
    if kind=='lock':
        box(.5*s,.4*s,h,.08,c,(0,-.1*s,z),p=p); tube([(-.15*s,.08*s,z),(-.13*s,.27*s,z),(0,.34*s,z),(.13*s,.27*s,z),(.15*s,.08*s,z)],.055*s,c,p=p)
    if kind=='star': extr(rpoly(star(.44*s,.24*s),.06*s),h,.07,c,(0,0,z),p=p)
    if kind=='again': 
        tube([(.3*s*math.cos(a),.3*s*math.sin(a),z) for a in [R3(60+i*30) for i in range(10)]],.075*s,c,p=p); extr(rpoly([(-.19*s,0),(.19*s,0),(0,.25*s)],.045),h,.022,c,(.3*s,-.02*s,z),(0,0,R3(5)),p=p)
def route(cam,z,ext=True):
    P=[cam.at(x,y,z) for x,y in N]; a=cam.at(420,668,z); return ([a] if ext else [])+P
def jelly(g,a,b,kind,ic,s=1):
    box(1.9,1.72,.42,.2,b,(0,0,.24),p=g); box(1.74,1.56,.62,.28,mat(a,.22,.8,sss=.45),(0,0,.66),p=g,puff=.12); icon(kind,ic,1.1,g,1.1)
def candy(k,spp):
    reset('vinyl'); cam=Cam(W,Hh,48,50,k); world('#ffffff','#d8f6ff',.95); sun(54,-35,2.3,'#fff6ea',14); area((7,-14,9),(0,0,0),8,380,'#ffd9ec')
    bpy.ops.mesh.primitive_plane_add(size=80); o=bpy.context.object; o.data.materials.append(mat('#5AD9E8',.6,0,sss=0))
    F='#FFF7FB'; K='#FF9FCB'
    def cream(pts,c,h): blob([(cam.at(x,y).x,cam.at(x,y).y,-.25,r) for x,y,r in pts],mat(c,.45,.2),res=.16)
    cream([(-10,760,2.3),(70,775,1.6),(-20,690,1.5),(120,820,1.5)],K,1); cream([(405,250,1.7),(395,205,1.3),(410,310,1.2)],K,1)
    cream([(-5,120,2.2),(70,95,1.7),(135,70,1.6),(-15,190,1.3)],F,1); cream([(400,90,2.2),(330,75,1.6),(270,60,1.4),(405,150,1.2)],F,1); cream([(410,700,1.8),(400,630,1.0),(350,745,1.4)],F,1); cream([(-14,372,1.25),(-10,330,.9)],F,1)
    P=route(cam,.2); tube([(p.x,p.y,.2) for p in P[:4]],.19,'#FFFFFF'); tube([(p.x,p.y,.2) for p in P[3:]],.19,'#A9ECF4')
    S=[('#FF3D8B','#C81E63','check','#ffffff',1,-10),('#F6A9C9','#D583A8','again','#B23A72',.98,8),('#FFC414','#E89A00','play','#ffffff',1.22,-5),('#C9F3F8','#8FD8E2','lock','#5FB9C6',.94,10),('#C9F3F8','#8FD8E2','lock','#5FB9C6',.94,-8)]
    for i,(x,y) in enumerate(N[:5]):
        a,b,kd,ic,s,rz=S[i]; jelly(grp(cam.at(x,y),(R3(12),0,R3(rz)),s),a,b,kd,ic)
        if i==2: 
            v=cam.at(x,y); lathe([(1.62+.1*math.cos(t),.1+.1*math.sin(t)) for t in [2*math.pi*j/16 for j in range(17)]],'#FFFFFF',(v.x,v.y,.06))
    # the exam: a cake
    g=grp(cam.at(N[5][0],N[5][1]+14),(0,0,0),1.0); cyl(1.5,.16,.08,'#FFFFFF',(0,0,.08),p=g); cyl(1.2,.8,.16,'#FF7FB6',(0,0,.55),p=g); cyl(1.24,.3,.14,F,(0,0,.98),p=g,dome=.03); cyl(.78,.66,.14,'#FFC414',(0,0,1.35),p=g); cyl(.82,.26,.12,F,(0,0,1.68),p=g,dome=.03)
    for i in range(9): t=2*math.pi*i/9; ball(.15,['#FF3D5E','#2F7BFF','#8EDB2E'][i%3],(1.04*math.cos(t),1.04*math.sin(t),1.2),p=g)
    for i in range(10): t=2*math.pi*(i+.5)/10; tube([(1.21*math.cos(t),1.21*math.sin(t),.98),(1.24*math.cos(t),1.24*math.sin(t),.98-.18-.16*(i%3))],.12,F,p=g)
    extr(rpoly(star(.56,.33),.13),.24,.055,'#FF3D8B',(0,0,2.3),(R3(80),0,0),p=g)
    def lolly(x,y,s,c1,c2,rz=0):
        g=grp(cam.at(x,y),(0,0,rz),s); tube([(0,0,0),(0,0,1.5)],.07,'#FFFFFF',p=g); q=grp((0,0,2.1),(R3(80),0,0)); q.parent=g; cyl(.78,.36,.17,c1,p=q); tube([((.08+.075*t)*math.cos(t),(.08+.075*t)*math.sin(t),.2) for t in [j*.5 for j in range(17)]],.065,c2,p=q)
    lolly(350,400,1.0,'#FF3D5E','#FFFFFF',.2); lolly(38,318,.9,'#8A5BFF','#FFFFFF',-.2); lolly(352,206,.8,'#FF8A1F','#FFFFFF')
    def drop(x,y,s,c): g=grp(cam.at(x,y),(0,0,0),s); lathe([(.62*math.cos(t)**.7 if t<1.57 else 0,.95*math.sin(t)) for t in [j*math.pi/2/14 for j in range(15)]],mat(c,.3,sss=.4),(0,0,0),p=g)
    for a in((44,560,.72,'#8EDB2E'),(68,578,.5,'#FF3D5E'),(352,520,.75,'#8A5BFF'),(328,540,.48,'#FFC414'),(190,378,.42,'#FF3D8B'),(206,390,.3,'#8EDB2E'),(66,246,.55,'#FF3D5E'),(200,528,.34,'#8A5BFF')): drop(*a)
    def donut(x,y,s,c,rz,t=35): 
        g=grp(cam.at(x,y,.3),(R3(t),0,rz),s); lathe([(.62+.34*math.cos(t),.34*math.sin(t)) for t in [2*math.pi*j/24 for j in range(25)]],'#F2A65A',p=g); lathe([(.62+.37*math.cos(t),.06+.33*math.sin(t)) for t in [math.pi*j/16 for j in range(17)]],c,p=g)
        random.seed(3)
        for j in range(18): a=j*2.399; r=.62+random.uniform(-.17,.17); tube([(r*math.cos(a)-.05*math.cos(j),r*math.sin(a)-.05*math.sin(j),.4),(r*math.cos(a)+.05*math.cos(j),r*math.sin(a)+.05*math.sin(j),.4)],.035,['#ffffff','#FFC414','#2F7BFF','#8EDB2E'][j%4],p=g)
    donut(196,640,.95,'#8A5BFF',0); donut(40,640,.7,'#FF3D8B',.4,20)
    v=cam.at(*PLACE); cyl(.92,.34,.16,'#FFFFFF',(v.x,v.y,.17)); cyl(.76,.1,.05,'#FFD9EA',(v.x,v.y,.36))
    finish(cam,'candy',spp)
def house(p,wall,roof,lit,big=0,door='#8A4B3C',dim=False):
    box(1.15,1.0,.95,.14,wall,(0,0,.55),p=p); q=grp((0,0,1.0)); q.parent=p
    extr(rpoly([(-.78,0),(.78,0),(0,.78)],.14),1.25,.12,roof,(0,0,.0),(R3(90),0,0),p=q)
    box(.2,.2,.45,.06,wall,(.36,.1,.62),p=q)
    box(.3,.1,.5,.1,door,(-.24,-.5,.38),p=p); ball(.03,'#FFC94D',(-.16,-.56,.38),p=p)
    w=mat('#FFC22E',em=2.0) if lit and not dim else mat('#F0B25C',em=.25) if dim else mat('#8E7B78')
    box(.42,.1,.4,.09,w,(.27,-.5,.6),p=p); cyl(.12,.1,.03,w,(0,-.63,.34),(R3(90),0,0),p=q)
def warm(k,spp):
    reset('clay'); cam=Cam(W,Hh,44,50,k); world('#fff4e6','#ffe0cc',.92); sun(34,-50,2.5,'#ffe3bf',10); area((8,-10,8),(0,0,0),9,200,'#ffd3dc')
    G='#F9E3C4'
    bpy.ops.mesh.primitive_plane_add(size=80); o=bpy.context.object; o.data.materials.append(mat(G,.85,sss=0))
    for x,y,rx,ry,h,c in((-30,735,190,95,.5,'#CFE0B4'),(425,640,140,110,.6,'#CFE0B4'),(-50,400,110,95,.6,'#F6CDB4'),(440,400,120,110,.7,'#CFE0B4'),(-40,250,130,90,.8,'#BFD8B8'),(400,150,190,90,.9,'#F3B9AE'),(60,95,210,80,1.0,'#F0A9A4'),(250,40,220,70,1.2,'#B9D3C0')):
        v=cam.at(x,y); ball(1,mat(c,.85,sss=0),v,(rx/50,ry/50*1.2,h))
    P=route(cam,.03); tube([(p.x,p.y,-.12) for p in P],.36,'#FFFBF0')
    H=[('#FFF7EA','#F08A5D',1,0),('#F3E6D8','#DDB3A6',1,1),('#FFF7EA','#E4577E',1,0),('#F4E8DA','#D8CBBE',0,0),('#F4E8DA','#D8CBBE',0,0)]
    for i,(x,y) in enumerate(N[:5]):
        g=grp(cam.at(x,y+10),(0,0,R3([-14,12,-6,14,-12][i])),1.3 if i==2 else 1.02); wl,rf,l,d=H[i]; cyl(1.05,.2,.1,'#FFFBF0' if i<3 else '#F6EAD6',(0,0,.06),p=g); house(g,wl,rf,l,dim=bool(d))
        if l and not d:
            for px,pz,pr in((.40,1.93,.10),(.50,2.16,.14),(.42,2.44,.18)): ball(pr,'#FFFDF6',(px,.1,pz),p=g)
            lt=bpy.data.lights.new('p','POINT'); lt.energy=16*(1.6 if i==2 else 1); lt.color=srgb('#FFB52E')[:3]; lt.shadow_soft_size=.3; q=bpy.data.objects.new('p',lt); bpy.context.collection.objects.link(q); q.parent=g; q.location=(.25,-1.05,.45)
        if i==2: tube([(-.78,-.3,0),(-.78,-.3,2.0)],.05,'#8A4B3C',p=g); extr(rpoly([(0,0),(0,.5),(.7,.25)][::-1],.06),.09,.04,'#FFC94D',(-.75,-.3,1.5),(R3(90),0,0),p=g)
    g=grp(cam.at(N[5][0],N[5][1]+6),(0,0,0),1.0); cyl(1.35,.24,.1,'#FFF0D9',(0,0,.08),p=g); box(1.7,1.0,1.1,.14,'#F7D6D0',(0,.1,.7),p=g)
    for sx in(-1,1): cyl(.42,1.6,.1,'#FFF3E0',(sx*.95,0,.9),p=g); lathe([(.58,0),(.56,.06),(.3,.45),(.03,.85),(0,.87)],'#7FA8A0',(sx*.95,0,1.68),p=g); 
    lathe([(.62,0),(.6,.06),(.34,.5),(.03,1.0),(0,1.02)],'#D9487A',(0,.1,1.22),p=g); tube([(0,.1,2.2),(0,.1,2.75)],.04,'#8A4B3C',p=g); extr(rpoly([(0,0),(0,.36),(.52,.18)][::-1],.05),.09,.04,'#FFC94D',(.02,.1,2.38),(R3(90),0,0),p=g); box(.42,.12,.62,.18,'#8A4B3C',(0,-.42,.5),p=g)
    def tree(x,y,s,c,pine=0):
        g=grp(cam.at(x,y),(0,0,0),s); tube([(0,0,0),(0,0,.6)],.1,'#9A5B45',p=g)
        if pine:
            for i in range(3): lathe([(.62-.13*i,0),(.6-.13*i,.08),(.3-.08*i,.42),(.02,.66),(0,.67)],c,(0,0,.42+i*.38),p=g)
        else: ball(.58,c,(0,0,1.0),(1,1,1.08),p=g); ball(.34,c,(.4,-.1,.78),p=g)
    A='#A3C98F';B='#7DB5A2';C='#F5A9A6'
    for a in((350,520,1.0,A,0),(330,540,.7,B,1),(40,600,1.0,B,1),(66,620,.75,A,0),(214,640,.7,C,0),(350,400,.9,C,0),(326,412,.6,A,0),(34,392,.9,A,0),(190,392,.5,B,1),(186,300,.6,A,0),(352,250,.8,B,1),(330,238,.6,B,1),(60,268,.75,C,0),(56,214,.8,B,1),(292,188,.7,A,0),(320,196,.5,C,0),(180,520,.45,A,0)): tree(*a)
    v=cam.at(*PLACE); cyl(.85,.42,.12,'#B9785A',(v.x,v.y,.2)); cyl(.72,.06,.03,'#F3DCC3',(v.x,v.y,.42))
    finish(cam,'warm',spp)
CAP=glow=shroom=None
def night_kit():
    global CAP,glow,shroom
    CAP=[('#FF6FB0','#FFD0E6',.9,55),('#C98A66','#F0C39A',.16,6),('#FFB21E','#FFF3B0',1.25,130),('#7C78BE','#9A95D6',0,0),('#7C78BE','#9A95D6',0,0)]
    def glow(edge,core,em):
        m=mat(edge,em=0,kind='gloss',rough=.45,coat=.15,sss=.3).copy(); nt=m.node_tree; b=nt.nodes['Principled BSDF']; lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.42; mx=nt.nodes.new('ShaderNodeValToRGB'); mx.color_ramp.elements[0].color=srgb(core); mx.color_ramp.elements[1].color=srgb(edge); nt.links.new(lw.outputs['Facing'],mx.inputs[0]); nt.links.new(mx.outputs[0],b.inputs['Base Color']); nt.links.new(mx.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em; return m
    def shroom(g,edge,core,em):
        lathe([(.46,0),(.5,.12),(.38,.5),(.33,1.25),(0,1.35)],glow('#EBC3A6' if em>.5 else '#A9A3D6','#FFF3E2' if em>.5 else '#C4C0EA',em*.4),p=g); q=grp((0,0,1.12),(R3(2),0,0)); q.parent=g
        lathe([(0,.06),(.5,-.02),(1.0,-.1),(1.2,.0),(1.17,.2),(.98,.52),(.6,.78),(0,.9)],glow(edge,core,em),p=q)
        for a,el,r in((-90,30,.17),(-38,30,.12),(-142,34,.13),(-70,64,.13),(25,42,.1),(165,45,.1)):
            a,el=R3(a),R3(el); d=(1.13*math.cos(a)*math.cos(el),1.13*math.sin(a)*math.cos(el),.88*math.sin(el)+.03); sp=ball(r,mat('#FFFDF2' if em>.5 else '#D9D8F8',em=em*.7,kind='gloss'),d,(1,1,.45),p=q); sp.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler()
def night(k,spp):
    reset('clay'); cam=Cam(W,Hh,35,50,k); world('#a7a6e0','#7d5fae',.5); sun(38,48,1.25,'#d5d6ff',12)
    G='#4E4C93'
    bpy.ops.mesh.primitive_plane_add(size=80); o=bpy.context.object; o.data.materials.append(mat(G,.9,sss=0))
    for x,y,rx,ry,h,c in((-30,735,190,95,.5,'#3F7F86'),(440,700,140,80,.5,'#6A559F'),(-60,400,110,85,.6,'#4F7C92'),(450,400,120,90,.7,'#3F7F86'),(-50,260,130,80,.8,'#6A559F'),(410,170,170,80,.9,'#5B4E96'),(50,120,200,75,1.0,'#474389'),(260,60,240,70,1.2,'#3D3A7C')):
        v=cam.at(x,y); ball(1,mat(c,.9,sss=0),v,(rx/50,ry/50*1.2,h))
    P=route(cam,.03); tube([(p.x,p.y,.1) for p in P[:4]],.11,mat('#9FF3E2',em=1.6,kind='gloss')); tube([(p.x,p.y,.1) for p in P[3:]],.11,'#7A76BE')
    night_kit()
    for i,(x,y) in enumerate(N[:5]):
        v=cam.at(x,y+30); s=1.05 if i==2 else .78; g=grp(v,(0,0,R3([8,-10,0,10,-8][i])),s); ed,co,em,e=CAP[i]; cyl(1.2,.18,.08,'#7F78C8' if i<3 else '#625DA8',(0,0,.06),p=g); shroom(g,ed,co,em)
        if e:
            l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=srgb(ed)[:3]; l.shadow_soft_size=.6; o=bpy.data.objects.new('p',l); bpy.context.collection.objects.link(o); o.location=v+Vector((0,-1.5,.9))
    v=cam.at(N[5][0]-6,N[5][1]+6,0); ball(1.16,mat('#FFF1C2',em=1.5),(v.x,v.y+.86,.86)); 
    for dx,dz,r in((-.5,.5,.28),(.45,.1,.2),(.1,.75,.16),(-.1,-.1,.14)): ball(r,mat('#F3D88F',em=1.0),(v.x+dx*.86,v.y+.86-math.sqrt(max(0,1.142**2-(dx*dx+dz*dz)*.74)),.86+dz*.86),(1,.3,1))
    l=bpy.data.lights.new('m','POINT'); l.energy=170; l.color=srgb('#FFE3A0')[:3]; l.shadow_soft_size=1; o=bpy.data.objects.new('m',l); bpy.context.collection.objects.link(o); o.location=(v.x,v.y-1.6,1.6)
    def fern(x,y,s,c):
        g=grp(cam.at(x,y),(0,0,0),s)
        for a in range(-60,61,24): t=R3(a); tube([(0,0,0),(math.sin(t)*.45,-.1,.6*math.cos(t)+.1),(math.sin(t)*1.0,-.25,.75*math.cos(t)+.05)],.12,c,p=g,taper=[1,.9,.35])
    for a in((350,520,1.0,'#3FB6A8'),(40,602,1.1,'#4F8CE8'),(214,650,.7,'#3FB6A8'),(352,396,.9,'#8A6BEA'),(30,392,.9,'#3FB6A8'),(186,322,.6,'#4F8CE8'),(350,236,.8,'#3FB6A8'),(48,250,.8,'#8A6BEA'),(292,190,.6,'#4F8CE8')): fern(*a)
    def mini(x,y,s,c,em): g=grp(cam.at(x,y),(0,0,0),s); shroom(g,c,'#ffffff' if False else c,em)
    for a in((328,536,.34,'#5FE3E8',.9),(312,548,.22,'#5FE3E8',.9),(66,626,.24,'#FF8FC0',.7),(330,410,.22,'#B79CFF',.9),(60,398,.2,'#7FE9FF',.8),(82,262,.2,'#FF8FC0',.6),(320,250,.2,'#7FE9FF',.6)): mini(*a)
    random.seed(8)
    for i in range(26): ball(random.uniform(.025,.05),mat('#FFE9A0',em=5),cam.at(random.uniform(15,375),random.uniform(140,660),random.uniform(.8,2.4)))
    v=cam.at(*PLACE); cyl(.85,.4,.14,'#7F78C8',(v.x,v.y,.2)); cyl(.7,.06,.03,'#A39CE2',(v.x,v.y,.41))
    finish(cam,'night',spp)
def finish(cam,n,spp): shot(os.environ.get("OUT","out")+f"/path-{n}.png",spp)
if __name__=='__main__':
    n,k,spp=sys.argv[-3],float(sys.argv[-2]),int(sys.argv[-1]); {'candy':candy,'warm':warm,'night':night}[n](k,spp)
