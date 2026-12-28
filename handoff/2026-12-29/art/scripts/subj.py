from toy import *
import toy
# palette per style: body, body2, light, dark, accent, accent2
def pal():
    return {'clay':dict(ink='#3B2F4A',cream='#FFF1D6',coral='#FF7A5C',mint='#8FD3A3',sky='#8CC8EE',sun='#FFC94D',grape='#A98BE0',pink='#FF9FB8',leaf='#5FB36A',soil='#7A4B3A',white='#FFFDF6'),
            'vinyl':dict(ink='#1E2A6B',cream='#FFF6E6',coral='#FF4F6D',mint='#3ED6B0',sky='#4DB4FF',sun='#FFC61A',grape='#7C5CFF',pink='#FF8AC4',leaf='#35C878',soil='#6D3BD1',white='#FFFFFF')}[toy.STYLE]
R=lambda a,b:a if toy.STYLE=='clay' else b
def switch(g,c,led=('#FFC94D','#FF7A5C','#8FD3A3','#FFC94D','#FF7A5C'),w=2.5,n=5):
    P=pal(); h=R(1.0,1.1); d=1.35
    box(w,d,h,R(.28,.46),c,(0,0,h/2+.12),p=g,puff=R(.03,.09))
    box(w-.5,.12,h*.5,R(.1,.12),P['ink'],(0,-d/2+.0,h/2+.02),p=g)
    for i in range(n):
        x=(i-(n-1)/2)*(w-.75)/n; box((w-.75)/n*.74,.1,h*.27,.05,P['cream'],(x,-d/2-.06,h/2-.04),p=g); box((w-.75)/n*.4,.08,h*.12,.02,P['ink'],(x,-d/2-.1,h/2-.05),p=g)
        ball(.055,mat(led[i%len(led)],em=.6),(x,-d/2-.06,h/2+.2),p=g)
    for sx in(-1,1): 
        for sy in(-1,1): cyl(.17,.2,.06,P['ink'],(sx*(w/2-.42),sy*.38,.1),p=g)
def chip(g):
    P=pal(); c=R(P['grape'],P['grape']); box(1.9,1.9,.5,R(.18,.25),c,(0,0,.45),p=g,puff=R(.02,.08)); box(1.05,1.05,.2,.1,P['sun'],(0,0,.72),p=g,puff=R(.02,.06))
    for s in range(4):
        q=grp((0,0,0),(0,0,s*math.pi/2)); q.parent=g
        for i in range(4): tube([((i-1.5)*.4,-.95,.42),((i-1.5)*.4,-1.2,.38),((i-1.5)*.4,-1.27,.1)],.085,P['cream'],p=q)
def database(g):
    P=pal()
    for i,c in enumerate((P['coral'],P['cream'],P['coral'])): cyl(1.02,.6,R(.2,.28),c,(0,0,.32+i*.6),p=g,dome=.05 if i==2 else 0)
    for i in range(3): ball(.09,P['sun'] if i!=1 else P['coral'],(-.32,-.98,.36+i*.6),p=g); 
def window(g):
    P=pal(); r=(math.radians(-8),0,0); q=grp((0,0,0),r); q.parent=g
    box(2.2,.5,1.9,R(.24,.25),P['sky'],(0,0,1.1),p=q,puff=R(.02,.06)); 
    for sx in(-1,1):
        for sz in(-1,1): box(.84,.22,.7,.14,P['white'],(sx*.47,-.24,1.1+sz*.4),p=q,puff=.03)
    box(1.2,.8,.2,.1,P['sky'],(0,.05,.12),p=g)
def form(g):  # Visual Basic: a window with a button and a pointer
    P=pal(); q=grp((0,0,0),(math.radians(-8),0,0)); q.parent=g
    box(2.3,.42,1.8,R(.22,.21),P['white'],(0,0,1.05),p=q,puff=.02); box(2.3,.5,.46,R(.2,.23),P['pink'],(0,-.0,1.76),p=q)
    for i,c in enumerate((P['sun'],P['mint'],P['white'])): ball(.09,c,(-.85+i*.27,-.27,1.76),p=q)
    box(1.25,.2,.46,.2,P['coral'],(.0,-.25,.66),p=q,puff=.03); box(1.6,.12,.14,.06,R('#E9DCC0','#D9E2FF'),(0,-.22,1.22),p=q)
    A=[(0,0),(0,-1.0),(.24,-.78),(.4,-1.12),(.58,-1.04),(.43,-.71),(.74,-.7)]
    extr(rpoly([(x*.95,y*.95) for x,y in A][::-1],.07),.26,.09,P['ink'],(.42,-.55,.82),(math.radians(82),0,0),p=q)
def report(g):
    P=pal(); q=grp((0,0,0),(math.radians(-10),0,0)); q.parent=g
    box(1.75,.3,2.15,R(.2,.15),P['leaf'],(0,.05,1.15),p=q); box(1.42,.12,1.75,.12,P['white'],(0,-.16,1.08),p=q)
    box(.8,.3,.32,.14,P['sun'],(0,-.16,2.14),p=q,puff=.02)
    for i,w in enumerate((.95,.95,.6)): box(w,.07,.13,.05,R('#D9C7A8','#B9C6F5'),((.95-w)/2,-.24,1.55-i*.33),p=q)
    P2=[(-.3,0),(-.08,-.22),(.36,.3)]; tube([(x*.8+.2,-.27,.52+z*.8) for x,z in P2],.075,P['coral'],p=q)
def tools(g):  # Computer Services: a monitor and a spanner
    P=pal(); box(2.0,.45,1.45,R(.2,.22),P['mint'],(-.1,.1,1.25),p=g,puff=R(.02,.04)); box(1.6,.16,1.02,.14,P['ink'],(-.1,-.14,1.28),p=g); cyl(.2,.5,.08,P['mint'],(-.1,.15,.42),p=g); cyl(.62,.18,.08,P['mint'],(-.1,.15,.12),p=g)
    tube([(-.55,-.24,1.42),(-.35,-.24,1.42),(-.22,-.24,1.62),(-.02,-.24,1.0),(.12,-.24,1.36),(.35,-.24,1.36)],.045,mat(P['sun'],em=.5),p=g)
    q=grp((.98,-.5,.95),(math.radians(-6),math.radians(-24),0)); q.parent=g; box(.32,.24,1.3,.12,P['sun'],(0,0,-.1),p=q)
    C=[(math.cos(a)*.42,math.sin(a)*.42) for a in [math.radians(125+i*290/24) for i in range(25)]]; I=[(math.cos(a)*.18,math.sin(a)*.18+.06) for a in [math.radians(55-i*290/14) for i in range(15)]]
    extr(C+I,.26,.07,P['sun'],(0,0,.72),(math.radians(90),0,0),p=q)
ALL=dict(switching=lambda g:switch(g,pal()['sky']),processors=chip,databases=database,windows=window,vb=form,reports=report,services=tools)
if __name__=='__main__':
    st=sys.argv[-2]; spp=int(sys.argv[-1]); reset(st); cam=Cam(840,420,26,100,1.5)
    world('#ffffff','#ffe9d0' if st=='clay' else '#cfe6ff',.75); sun(48,-38,2.6); area((6,-9,5),(0,0,1),6,220,'#dfe9ff')
    for i,(n,f) in enumerate(ALL.items()):
        x=[-2.9,0,2.9,-3.1,-1.03,1.03,3.1][i]; y=[2.4]*3+[-2.2]*4; g=grp((x,y[i],-1.0),(0,0,math.radians(18 if i%2 else -18)),.88); f(g)
    catcher(-1.0); shot(f'out/subj-{st}.png',spp)
