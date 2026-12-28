P=../r3d/bin/python
$P lab.py studiom 1 16 1.1 ; $P lab.py today .5 16 1.15; $P lab.py todaym 1 16 1.15; $P lab.py deskm 1 16 1.2; $P lab.py cards .5 16 1.1; $P lab.py cardsm .5 16 1.1; $P lab.py dial .5 16 1.1;$P lab.py dialm 1 16 1.1; $P cloche.py desk .5 24 1.3;  $P cloche.py phone .7 24 1.3
$P - <<'Q'
from PIL import Image
g=[['today','cards'],['dial','cl_desk'],['studiom','todaym','deskm','cardsm'],['dialm','cl_phone']]; W=1460;S=Image.new('RGB',(W,460*2+460+410),'#fff');y=0
for r in g:
    x=0;H=0
    for n in r: i=Image.open(f'/root/work/out/{n}.png'); i.thumbnail((720,600)) ; S.paste(i,(x,y)); x+=i.width+10;H=max(H,i.height)
    y+=H+10
S.save('/root/look/lab.png')
Q
