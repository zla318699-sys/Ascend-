import {F} from './kit.mjs';import fs from 'fs';import {execFileSync} from 'child_process';
const f=new F('0-A-and-B-side-by-side',2560,2010);let y=130;
const put=(file,x,y,w,h,ih)=>{const b=fs.readFileSync(file).toString('base64');const c=f.def(`<clipPath id="ID"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/></clipPath>`);f.rect(x,y,w,h,{c:'surface',rad:14,sh:[[10,26,-8,.28]]});f.add(`<g clip-path="url(#${c})"><image x="${x}" y="${y}" width="${w}" height="${ih}" preserveAspectRatio="xMidYMin" href="data:image/png;base64,${b}"/></g>`)};
const H=560,ph=390/844*H;const half=[['A','كتاب نباتي فاخر',2500],['B','استوديو المعرفة',1240]];
for(const [k,name,r] of half){f.T(`${k}: ${name}`,{f:'d',s:44,r,y:34,lh:1.4})}
for(const [n,h,t] of [['1-today',{A:1400,B:1060}],['2-lesson',{A:900,B:900}],['3-review',{A:900,B:900}]]){
 for(const [k,,r] of half){const v=Math.min(h[k],1060),w=1440/v*H,pf=`out/${k}${n}-phone.png`,pd={A1:1850,B1:1596,A2:1482,B2:844,A3:844,B3:844}[k+n[0]];put(`out/${k}${n}-desktop.png`,r-w,y,w,H,h[k]/v*H);put(pf,r-w-28-ph,y,ph,H,pd/844*H)}
 y+=H+60}
f.save(1);
