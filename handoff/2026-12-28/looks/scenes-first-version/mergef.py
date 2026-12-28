from fontTools.ttLib import TTFont
from fontTools import merge
import json,os,sys
W={400:'Regular',500:'Medium',600:'SemiBold',700:'Bold'}; O='/root/work/pic/fonts/'; M={}
def up(f,s,d,w):
    from fontTools.ttLib.scaleUpem import scale_upem
    if s=='ATK': scale_upem(f,TTFont(f'{d}/package/files/{d}-arabic-{w}-normal.woff2')['head'].unitsPerEm)
def name(f,fam,w):
    n=f['name']; n.names=[]
    for i,s in((1,fam),(2,'Regular'),(4,f'{fam} {W[w]}'),(6,f'{fam}-{W[w]}'),(16,fam),(17,W[w])): n.setName(s,i,3,1,0x409)
    f['OS/2'].usWeightClass=w; f['OS/2'].fsSelection=64; f['head'].macStyle=0
for d,fam,subs in(('alyamama','AscendDisplay',('arabic','latin')),('vazirmatn','AscendUI',('arabic','ATK')),('atkinson-hyperlegible-next','AscendLatin',('latin',)),('atkinson-hyperlegible-mono','AscendMono',('latin',))):
    for w in W:
        fs=[]
        for s in subs:
            f=TTFont(f'{d}/package/files/{d}-{s}-{w}-normal.woff2') if s!='ATK' else TTFont(f'atkinson-hyperlegible-next/package/files/atkinson-hyperlegible-next-latin-{w}-normal.woff2'); f.flavor=None; up(f,s,d,w); p=f'/tmp/{d}-{s}-{w}.ttf'; f.save(p); fs.append(p)
        f=TTFont(fs[0]) if len(fs)==1 else merge.Merger().merge(fs)
        name(f,fam,w); out=O+f'{fam}-{w}.ttf'; f.save(out); h=TTFont(out); M[f'{fam}-{w}']=[h['hhea'].ascent/h['head'].unitsPerEm,-h['hhea'].descent/h['head'].unitsPerEm]
        if w==400: c=h.getBestCmap(); print(fam,len(c),0x661 in c,0x645 in c,0x41 in c,0x31 in c,0xab in c,0x200f in c)
json.dump(M,open(O+'metrics.json','w')); print(M)
