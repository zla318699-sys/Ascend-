"""The balance: a calm path with room for the names, and a plain, exact diagram for the lesson. python3 balance.py NAME K SPP"""
from lesson import *
import lesson, worlds, toy
ROWS=[(84,382),(106,464),(80,550),(108,638),(82,715)]
def path2(name,lit,k,spp):
    reset('clay'); cam=Cam(W,Hh,40,50,k); world('#aeadda','#7f6aa8',.5); sun(40,48,1.15,'#d5d6ff',12); PT.night_kit()
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#605E94',.9,sss=0))
    for x,y,rx,ry,h,c in((-60,300,150,70,.5,'#5C5890'),(470,470,120,110,.35,'#5C5890'),(-70,640,110,80,.4,'#55808A'),(460,770,150,70,.4,'#5C5890')): ball(1,mat(c,.9,sss=0),cam.at(x,y),(rx/50,ry/50*1.2,h))
    P=[cam.at(*p) for p in ROWS]; L=spl(P3(P,.12),200); on=gm('#8FF5E0',1.1); off=gm('#8E8BC0',0); cut=100+(50 if lit else 0)
    tube(L[:cut:5]+[L[cut]],.07,on,res=4); tube(L[cut::5]+[L[-1]],.07,off,res=4)
    LK=['pink','dim','root' if lit else 'here','off']
    look={'pink':('#FF6FB0','#FFD0E6',.75,16),'dim':('#C98A66','#F0C39A',.14,3),'here':('#8E66FF','#D9C8FF',.6,16),'root':('#FFB21E','#FFF3B0',1.25,50),'off':('#8683BC','#A19CD2',0,0)}
    for i in range(4):
        e,c,em,w=look[LK[i]]; s=.78 if i==2 else .68; g=grp(P[i],(0,0,0),s); l=LK[i]
        cyl(1.16,.24,.1,'#8E87D6' if l!='off' else '#7470AE',(0,0,.1),p=g); z=.225
        if l in('pink','root'): torus(1.0,.065,gm(GOLD,1.2),(0,0,z),g)
        elif l=='here': torus(1.0,.065,gm(GOLD,1.3),(0,0,z),g); torus(1.42,.075,gm('#FFF0B8',.6),(0,0,.06),g)
        else: torus(1.0,.05,'#5B56A0',(0,0,z),g)
        if l=='dim': tube([(math.cos(R3(a)),math.sin(R3(a)),z+.012) for a in range(-128,-51,11)],.065,gm(GOLD,1.1),p=g,res=4)
        q=grp((0,0,.2),(0,0,R3([10,-8,6,-8][i]))); q.parent=g; box(1.42,.95,.56,.18,gm('#5C62E8' if l!='off' else '#6A66B2'),(0,0,.34),p=q); box(1.2,.08,.3,.07,'#221F58',(0,-.47,.34),p=q)
        for j in range(4): box(.19,.08,.15,.03,gm('#F3EEFF' if l!='off' else '#A7A3DC'),(-.42+j*.28,-.5,.3),p=q)
        m=grp((0,0,.42),(0,0,0),.74); m.parent=q; PT.shroom(m,e,c,em)
        if w: light(P[i]+Vector((0,-1.1,.9)),e,w)
    v=P[4]; g=grp(v,(0,0,0),.62); cyl(1.1,.2,.09,'#8E87D6',(0,0,.08),p=g); ball(1.0,gm('#FFF1C2',.85),(0,.3,1.1),p=g)
    for dx,dz,r in((-.42,.38,.22),(.36,.12,.15),(.09,.58,.12),(-.11,-.09,.11)): ball(r,gm('#F3D88F',.6),(dx,.3-math.sqrt(max(0,.985**2-dx*dx-dz*dz)),1.1+dz),(1,.3,1),p=g)
    lay(cam,[(fern,26,424,.55,'#4F8CE8'),(fern,30,590,.6,'#3FB6A8'),(mini,30,500,.16,'#5FE3E8',.7),(fern,146,744,.5,'#8A6BEA'),(mini,28,752,.18,'#FF8FC0',.6)]); shot(OUT(name),spp)
# the diagram: a device that reads as a switch, seen from above, with room on its lid for its name and number
def dev(cam,x,y,st,s=1.0):
    g=grp(cam.at(x,y),(0,0,0),s); C={'idle':('#474CC2','#3A3FA6'),'sel':('#474CC2','#3A3FA6'),'miss':('#77749C','#65628A'),'root':('#474CC2','#3A3FA6'),'plain':('#474CC2','#3A3FA6')}[st]; z=.1 if st in('sel','root') else 0
    if st=='sel': extr(rpoly([(-1.62,-1.1),(1.62,-1.1),(1.62,1.1),(-1.62,1.1)],.34),.08,.03,mat('#B9B3F0',.6,sss=0),(0,0,.02),(0,0,0),g)
    if st=='root': o=extr(rpoly([(-1.62,-1.1),(1.62,-1.1),(1.62,1.1),(-1.62,1.1)],.34),.08,.03,gm(GOLD,.55),(0,0,.02),(0,0,0),g)
    box(2.76,1.72,.62,.17,mat(C[0],.55,.15,sss=0),(0,0,.36+z),p=g); box(2.44,.08,.34,.06,mat('#201D4E',.6,sss=0),(0,-.85,.34+z),p=g)
    for j in range(8): box(.21,.07,.17,.03,mat('#EDEBFA',.6,sss=0),(-1.03+j*.295,-.89,.3+z),p=g); ball(.028,gm('#7CF0C8' if st!='miss' else '#B8B4D2',1.6 if st!='miss' else 0),(-1.03+j*.295,-.9,.45+z),p=g)
def wire(cam,a,b,c='#6F6AA6',r=.055):
    A,B=cam.at(*a),cam.at(*b); tube([(A.x,A.y,.2),((A.x+B.x)/2,(A.y+B.y)/2,.12),(B.x,B.y,.2)],r,mat(c,.6,sss=0),res=6)
def studio(w,h,k):
    reset('vinyl'); cam=Cam(w,h,52,40,k); world('#ffffff','#f3efff',.98); sun(58,-35,1.7,'#fff8ee',16); area((5,-10,10),(0,0,0),9,200,'#ffffff')
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('#F4F2FC',.9,sss=0)); return cam
T3=[(181,64),(82,176),(280,176)]
def dia(name,st,wires,k,spp,h=238):
    cam=studio(362,h,k); a,b,c=T3
    for (p,q),col in zip(((a,b),(b,c),(a,c)),wires): wire(cam,p,q,col,.075 if col!='#6F6AA6' else .055)
    for p,s in zip(T3,st): dev(cam,*p,s)
    shot(OUT(name),spp)
def do2(n,k,spp):
    D='#6F6AA6'
    if n=='path': path2('b-path',0,k,spp)
    if n=='lit': path2('b-lit',1,k,spp)
    if n=='try': dia('b-try',['idle']*3,(D,D,D),k,spp)
    if n=='sel': dia('b-sel',['sel','idle','idle'],(D,D,D),k,spp)
    if n=='miss': dia('b-miss',['miss','idle','idle'],(D,D,D),k,spp)
    if n=='root': dia('b-root',['plain','root','plain'],('#2FA58C','#2FA58C','#C9C5DE'),k,spp)
    if n=='ex': cam=studio(362,104,k); wire(cam,(96,54),(262,54),'#2FA58C',.075); dev(cam,96,54,'plain',.86); dev(cam,262,54,'root',.86); shot(OUT('b-ex'),spp)
    if n=='mush':
        reset('clay'); cam=Cam(120,110,24,40,k); world('#cfd0f0','#a88fd0',.8); sun(40,48,1.6,'#e5e6ff',12); PT.night_kit(); g=grp(cam.at(60,88),(0,0,0),1.0); PT.shroom(g,'#FFB21E','#FFF3B0',1.1); bpy.context.scene.render.film_transparent=True; bpy.context.scene.render.image_settings.color_mode='RGBA'; shot(OUT('b-mush'),spp)
if __name__=='__main__':
    for n in sys.argv[1].split(','): do2(n,float(sys.argv[2]),int(sys.argv[3]))
