// before and after: node rboard.mjs K
import {L,S as OLD} from './lui.mjs';import {S as NEW} from './rui.mjs';import {page} from './wui.mjs';import fs from 'fs';
const k=+process.argv[2]||1.5,G=30,W0=390,CH=844,LB=112,HD=96,W=LB+W0*3+G*4,H=HD+(CH+G)*2+G,p=new L(W,H,k,'w_windows'),X=p.x;p.fill(p.rr(0,0,W,H,0),'#F4F2FB');
const col=[['الصفحة الأولى','عالم ليه أفق، وحاجة واحدة واضحة تبدأ بيها'],['التجربة','مثال محلول، ورسمة واضحة، وتلميح'],['الشرح','المعلومة، والترتيب، وجملة تفتكرها، والمصدر']];
const rows=[['قبل',[()=>page(0,k),()=>OLD.try(k),()=>OLD.why(k)]],['بعد',[()=>NEW.path(k),()=>NEW.try(k),()=>NEW.why(k)]]];
for(let r=0;r<2;r++){const y=HD+r*(CH+G);X.save();X.translate(W-LB/2-6,y+CH/2);p.fill(p.rr(-46,-34,92,68,24),r?'#FFC62B':'#E3DEF3');p.T(rows[r][0],0,0,34,{d:1,a:'c',c:r?'#3B2300':'#5D5688'});X.restore();for(let c=0;c<3;c++){const q=await rows[r][1][c](),x=W-LB-G-(c+1)*W0-c*G+10;if(!r){p.T(col[c][0],x+W0-8,34,30,{d:1,c:'#2A2350'});p.T(col[c][1],x+W0-8,70,18.5,{c:'#6A6390'})}p.sh('#2B235C40',26,0,10,()=>p.fill(p.rr(x,y,W0,CH,40),'#fff'));X.save();X.clip(p.rr(x,y,W0,CH,40));X.drawImage(q.c,x,y,W0,CH);X.restore()}}
fs.writeFileSync('ui/r-board.jpg',p.c.toBuffer('image/jpeg',90));
