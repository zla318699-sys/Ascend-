import {F} from './kit.mjs';import fs from 'fs';
const IM=n=>fs.existsSync(`/root/work/out/f/${n}.png`)?`/root/work/out/f/${n}.png`:`/root/work/out/${n}.png`;
const NAV=['اليوم','ذاكر','المراجعة','المكتبة','الخطة','الامتحانات','مستواك','المزيد'];
const head=(f,on)=>{f.mark(1308,30,32);let r=1270;NAV.forEach((s,i)=>{const t=f.T(s,{s:17,wt:i==on?700:500,r,y:32});if(i==on)f.rect(t.x,66,t.width,3,{c:'accent',rad:1.5});r=t.x-34});f.I('search',148,34,24);f.I('bell',100,34,24)};
const rows=[['٥:٣٠','مراجعة ١٣ بطاقة','قرّبت تتنسي، ١٠ دقايق',1],['٥:٤٠','درس: منع الحلقات: STP','وقفت في نصه، ١٥ دقيقة'],['٥:٥٥','تدريب: Databases','تبديل المواد بيثبّت أكتر، ١٥ دقيقة'],['٦:٢٠','درس: المعالج بينفّذ التعليمة إزاي؟','الدرس اللي عليه الدور، ١٥ دقيقة']];
const subj=[['Switching',36,'٣٦٪'],['Databases',21,'٢١٪'],['Processors',0],['شبكات ٢',0],['Computer Services',0]];
const drops=(f,xr,y,step)=>'سحنثرخج'.split('').forEach((d,i)=>{const x=xr-i*step;f.path(`M${x} ${y}c5 7 9 12 9 18a9 9 0 0 1-18 0c0-6 4-11 9-18Z`,{st:'field-border',sw:1.5});f.T(d,{s:15,c:'text-muted',cx:x,y:y+32})});
export const LES=['كل شجرة ليها جذر. الجذر هنا سويتش بيتم اختياره تلقائيًا: صاحب أقل Bridge ID.','الـ Bridge ID مكوّن من الأولوية (Priority) وبعدها عنوان MAC.','الأولوية الافتراضية 32768، وبتتغيّر بمضاعفات 4096.','لو الأولوية متساوية، صاحب أقل عنوان MAC بيكسب.'];
const EX='مثال: سويتش A أولويته 24576 وسويتش B أولويته 32768. A هو الجذر، حتى لو عنوان MAC بتاعه أكبر.';
const CAP='وصلة SW2-SW3 زيادة، فالمنفذ عند SW3 وقف. كده مفيش حلقة، والوصلة احتياطي.';
const stp=(f,cx,cy,v='32768')=>{f.rect(cx-82,cy,164,46,{st:'on-feature',so:.5,rad:23});f.I('minus',cx-70,cy+12,22,'on-feature',2);f.I('plus',cx+48,cy+12,22,'on-feature',2);f.T(v,{f:'l',wt:600,s:18,c:'on-feature',cx,y:cy+8.5})};
const plate=(f,n,mac,cx,cy,z=26)=>{f.T(n,{f:'l',wt:700,s:z,cx,y:cy-z*1.35,lh:1.3});f.T('32768:'+mac,{f:'m',s:z*.7,cx,y:cy,lh:1.4,c:'text-muted'})};
export function A1(){const f=new F('A1-today-desktop',1440,1400);f.img(IM('cl_desk'),0,0,1440,1400);head(f,0);
 f.T('صباح الخير يا زين',{s:21,r:1340,y:180});f.T('منع الحلقات: STP',{f:'d',s:92,lh:1.2,r:1340,y:214});f.T('وقفت عند الجزء ٣ من ٤ في Switching، ومكانك محفوظ.',{s:20,r:1340,y:344});
 const b=f.B('كمّل الدرس',1340,410,{h:64,pad:44,s:20});f.T('حوالي ١٥ دقيقة',{s:17,r:b.x-24,y:428});
 const by=676,bh=520;f.rect(94,by+7,1252,bh,{c:'border-strong',rad:3,sh:[[44,60,-26,.45]]});f.rect(97,by+4,1246,bh,{c:'surface-raised',rad:3,st:'border-strong'});f.rect(100,by,1240,bh,{c:'surface',rad:3,sh:[[1,2,0,.12]]});
 f.rect(600,by,120,bh,{g:[[0,'#22362B',0],[1,'#22362B',.12]]});f.rect(720,by,90,bh,{g:[[0,'#22362B',.16],[.35,'#22362B',.04],[1,'#22362B',0]]});
 f.T('رحلة النهارده',{f:'d',s:32,r:1284,y:by+42,lh:1.4});f.T('الخطة كلها',{s:17,wt:500,c:'primary-text',x:790,y:by+56});
 rows.forEach(([h,a,c,on],i)=>{const y=by+116+i*96;if(i)f.rect(790,y,494,1,{c:'border-strong'});f.T(h,{f:'d',s:28,c:on?'accent-text':'text',r:1284,y:y+20,lh:1.4});f.T(a,{s:19,wt:600,r:1184,y:y+17});f.T(c,{s:16,c:'text-muted',r:1184,y:y+50});if(on)f.B('ابدأها',892,y+24,{h:48,pad:24,s:17,c:'surface-raised',tc:'primary-text',st:'primary',so:.55,sh:null})});
 f.T('عندك ٢:٢٥ ساعة فاضية النهارده، و١٣ بطاقة مستنياك. امتحان Switching بعد ٧ أيام.',{f:'r',wt:600,s:30,lh:1.75,w:460,r:640,y:by+42});
 f.rect(156,by+236,484,1,{c:'border-strong'});f.T('أقرب حاجة للنسيان',{s:16,c:'text-muted',r:640,y:by+254});const h=f.T('الهَب',{f:'d',s:30,r:640,y:by+282,lh:1.4});f.T('آخر مرة شفته أمس',{s:16,c:'text-muted',r:h.x-18,y:by+292});f.T('راجعه',{s:17,wt:500,c:'primary-text',x:156,y:by+290});
 f.rect(156,by+350,484,1,{c:'border-strong'});f.T('هدف الأسبوع ٦ ساعات',{s:19,wt:600,r:640,y:by+376});f.T('لسه ما بدأتش الأسبوع ده.',{s:16,c:'text-muted',r:640,y:by+410});drops(f,404,by+378,38);
 f.T('موادك',{f:'d',s:30,r:1340,y:1236,lh:1.4});f.T('المكتبة',{s:17,wt:500,c:'primary-text',x:100,y:1246});
 subj.forEach(([s,p,l],i)=>{const r=1340-i*252,w=220;f.T(s,{s:20,wt:600,r,y:1296});if(p)f.T(l,{s:16,c:'text-muted',x:r-w,y:1299});f.rect(r-w,1338,w,3,{c:'border-strong',rad:1.5});if(p)f.rect(r-w*p/100,1337,w*p/100,5,{c:'primary',rad:2.5})});return f}
export function A2(){const f=new F('A2-lesson-desktop',1440,900,'surface');f.img(IM('desk'),0,0,800,900);f.rect(0,0,800,170,{g:[[0,'#22362B',.55],[1,'#22362B',0]],dir:'v'});f.rect(800,0,640,900,{c:'surface'});f.rect(800,0,90,900,{g:[[0,'#22362B',.2],[.35,'#22362B',.05],[1,'#22362B',0]]});
 f.I('x',1366,30,26);for(let i=0;i<4;i++)f.rect(1240-i*84,41,76,4,{c:i<2?'primary':i==2?'accent':'border-strong',rad:2});f.T('الجزء ٣ من ٤',{s:16,c:'text-muted',r:970,y:30});
 f.T('Root Bridge',{f:'d',s:64,lh:1.2,r:1340,y:98});let y=204;for(const s of LES){const t=f.T(s,{f:'r',s:22,lh:1.8,w:476,r:1340,y});y+=t.height+14}
 y+=14;const ex=f.T(EX,{s:17,lh:1.75,w:436,r:1316,y});f.rect(1337,y+4,3,ex.height-8,{c:'accent',rad:1.5});y+=ex.height+26;f.T('في STP الأقل هو اللي بيحكم.',{f:'d',s:34,c:'accent-text',r:1340,y,lh:1.5});
 f.B('فهمت، اسألني',1340,782,{h:60,pad:38,s:19});f.T('اشرحها بطريقة تانية',{s:17,wt:500,c:'primary-text',r:1116,y:798});f.T('شرح تمهيدي كتبه فريق ASCEND، مش من ملفاتك.',{s:15,c:'text-muted',r:1340,y:856,lh:1.5});
 let x=48;for(const s of['كبّر المعمل','ملاحظة','اسأل']){const t=f.T(s,{s:16,wt:500,c:'on-feature',x,y:30});x+=t.width+28}f.T('شجرة الامتداد',{f:'d',s:28,c:'on-feature',r:752,y:22,lh:1.4});
 plate(f,'SW1','0A',400,214);plate(f,'SW2','0B',613,618);plate(f,'SW3','0C',187,618);f.tag('الجذر',400,152,'accent','on-accent');f.tag('Root Port',690,518,'surface','text');f.tag('Root Port',108,518,'surface','text');
 f.rect(241,524,30,30,{c:'error',rad:15,sh:[[4,10,-2,.4]]});f.I('x',247,530,18,'on-error',3);f.T('متوقف',{s:17,wt:700,c:'on-feature',x:284,y:527});
 f.T('الأولوية',{s:16,c:'on-feature-muted',cx:630,y:176});stp(f,630,208);stp(f,613,704);stp(f,187,704);f.T(CAP,{s:18,wt:500,c:'on-feature',w:704,r:752,y:774});
 let r=752;[['الجذر',0],['Root Port',1],['المنفذ المتوقف',2]].forEach(([s,i])=>{const t=f.T(s,{s:16,wt:i==2?700:500,c:i==2?'on-feature':'on-feature-muted',r,y:836});f.rect(t.x,868,t.width,3,{c:i==2?'accent':'on-feature',op:i==2?1:.35,rad:1.5});r=t.x-30});
 f.rect(48,820,56,56,{c:'accent',rad:28});f.I('play',64,836,24,'on-accent',2);f.I('back',122,836,24,'on-feature');f.T('المس كابل عشان تقطعه',{s:16,c:'on-feature-muted',x:164,y:835});return f}

export const TABS=[['اليوم','sun'],['ذاكر','book'],['المراجعة','back'],['المكتبة','lib'],['المزيد','more']];
const bar=(f,on)=>{const y=f.h-84;f.rect(0,y,390,84,{c:'surface-raised',sh:[[-10,30,-10,.16]]});TABS.forEach(([s,k],i)=>{const cx=390-39-i*78;if(i==on)f.rect(cx-22,y,44,3,{c:'accent',rad:1.5});f.I(k,cx-12,y+14,24,i==on?'text':'text-muted',i==on?2:1.6);f.T(s,{s:15,wt:i==on?700:400,c:i==on?'text':'text-muted',cx,y:y+42})})};
const paper=(f,y,h)=>{f.rect(0,y,390,h,{c:'surface',sh:[[-14,34,-12,.30]]})};
export function A1p(){const f=new F('A1-today-phone',390,1850);f.img(IM('cl_phone'),0,0,390,680);f.mark(338,50,30);f.I('bell',24,53,24);f.I('search',66,53,24);
 f.T('صباح الخير يا زين',{s:17,r:366,y:98});f.T('منع الحلقات: STP',{f:'d',s:45,lh:1.2,r:366,y:124});f.T('وقفت عند الجزء ٣ من ٤ في Switching، ومكانك محفوظ.',{s:17,w:270,r:366,y:186,lh:1.65});
 paper(f,640,1210);f.B('كمّل الدرس',366,666,{w:342,h:60,s:19});
 f.T('رحلة النهارده',{f:'d',s:28,r:366,y:762,lh:1.4});f.T('الخطة كلها',{s:16,wt:500,c:'primary-text',x:24,y:772});
 rows.forEach(([h,a,c,on],i)=>{const y=812+i*88;if(i)f.rect(24,y,342,1,{c:'border-strong'});f.T(h,{f:'d',s:24,c:on?'accent-text':'text',r:366,y:y+18,lh:1.4});f.T(a,{s:17,wt:600,r:298,y:y+15});f.T(c,{s:15,c:'text-muted',r:298,y:y+44});if(on)f.B('ابدأها',104,y+22,{h:44,pad:18,s:16,c:'surface-raised',tc:'primary-text',st:'primary',so:.55,sh:null})});
 f.rect(0,1176,390,1,{c:'border-strong'});const t=f.T('عندك ٢:٢٥ ساعة فاضية النهارده، و١٣ بطاقة مستنياك. امتحان Switching بعد ٧ أيام.',{f:'r',wt:600,s:23,lh:1.7,w:342,r:366,y:1196});
 let y=1196+t.height+18;f.rect(24,y,342,1,{c:'border-strong'});const h=f.T('الهَب',{f:'d',s:25,r:366,y:y+14,lh:1.4});f.T('أقرب حاجة للنسيان',{s:15,c:'text-muted',r:h.x-14,y:y+20});f.T('راجعه',{s:16,wt:500,c:'primary-text',x:24,y:y+19});
 y+=64;f.rect(24,y,342,1,{c:'border-strong'});f.T('هدف الأسبوع ٦ ساعات',{s:17,wt:600,r:366,y:y+16});f.T('لسه ما بدأتش',{s:15,c:'text-muted',r:366,y:y+44});drops(f,186,y+18,25);
 y+=92;f.rect(24,y,342,1,{c:'border-strong'});f.T('موادك',{f:'d',s:25,r:366,y:y+14,lh:1.4});subj.forEach(([s,p,l],i)=>{const yy=y+62+Math.floor(i/2)*58,r=366-(i%2)*178,w=164;f.T(s,{s:17,wt:600,r,y:yy});if(p)f.T(l,{s:15,c:'text-muted',x:r-w,y:yy+1});f.rect(r-w,yy+34,w,3,{c:'border-strong',rad:1.5});if(p)f.rect(r-w*p/100,yy+33,w*p/100,5,{c:'primary',rad:2.5})});
 bar(f,0);return f}
export function A2p(){const f=new F('A2-lesson-phone',390,1600,'surface');f.I('x',342,52,26);for(let i=0;i<4;i++)f.rect(272-i*58,63,52,4,{c:i<2?'primary':i==2?'accent':'border-strong',rad:2});f.T('٣ من ٤',{s:15,c:'text-muted',x:24,y:53});
 f.T('Root Bridge',{f:'d',s:46,lh:1.2,r:366,y:102});let y=172;for(const s of LES){const t=f.T(s,{f:'r',s:20,lh:1.75,w:342,r:366,y});y+=t.height+10}
 y+=10;const ex=f.T(EX,{s:17,lh:1.7,w:322,r:348,y});f.rect(363,y+4,3,ex.height-8,{c:'accent',rad:1.5});y+=ex.height+20;f.T('في STP الأقل هو اللي بيحكم.',{f:'d',s:28,c:'accent-text',r:366,y,lh:1.5});y+=56;f.T('اشرحها بطريقة تانية',{s:16,wt:500,c:'primary-text',r:366,y});y+=52;
 const Y=y;f.img(IM('deskm'),0,Y,390,730);f.rect(0,Y,390,14,{g:[[0,'#22362B',.35],[1,'#22362B',0]],dir:'v'});f.T('شجرة الامتداد',{f:'d',s:25,c:'on-feature',r:366,y:Y+22,lh:1.4});f.I('full',24,Y+28,22,'on-feature');
 plate(f,'SW1','0A',196,Y+140,21.5);plate(f,'SW2','0B',294,Y+377,21.5);plate(f,'SW3','0C',97,Y+377,21.5);f.tag('الجذر',196,Y+97,'accent','on-accent',{s:15,p:24});
 f.T('Root\nPort',{s:15,wt:700,c:'on-feature',cx:334,y:Y+276,lh:1.35});f.T('Root\nPort',{s:15,wt:700,c:'on-feature',cx:58,y:Y+276,lh:1.35});f.rect(128,Y+310,24,24,{c:'error',rad:12,sh:[[4,10,-2,.4]]});f.I('x',133,Y+315,14,'on-error',3.4);f.T('متوقف',{s:15,wt:700,c:'on-feature',cx:195,y:Y+298});
 stp(f,294,Y+436);stp(f,97,Y+436);f.T(CAP,{s:17,wt:500,c:'on-feature',w:342,r:366,y:Y+504,lh:1.7});
 let r=366;[['الجذر',0],['Root Port',1],['المنفذ المتوقف',2]].forEach(([s,i])=>{const t=f.T(s,{s:15,wt:i==2?700:500,c:i==2?'on-feature':'on-feature-muted',r,y:Y+612});f.rect(t.x,Y+640,t.width,3,{c:i==2?'accent':'on-feature',op:i==2?1:.35,rad:1.5});r=t.x-20});f.rect(24,Y+600,50,50,{c:'accent',rad:25});f.I('play',38,Y+614,22,'on-accent',2);
 f.h=Y+668+98;f.rect(0,Y+668,390,98,{c:'surface-raised'});f.B('فهمت، اسألني',366,Y+684,{w:342,h:58,s:19});return f}
export function A3(){const f=new F('A3-review-desktop',1440,900);f.img(IM('cards'),0,0,1440,900);head(f,2);
 f.T('Switching',{s:18,wt:600,r:1096,y:196});f.T('أول مراجعة ليها',{s:16,c:'text-muted',x:330,y:198});f.T('اشرح «الهَب» بكلامك',{f:'d',s:66,lh:1.25,r:1096,y:246});
 for(let i=0;i<3;i++)f.rect(330,444+i*58,766,1,{c:'field-border',op:.7});f.T('اكتب اللي فاكره',{f:'r',s:23,c:'text-muted',r:1084,y:396});f.rect(1094,400,2,34,{c:'primary'});
 f.B('قلتها في سري، ورّيني',1096,748,{h:62,pad:40,s:19});f.B('مش فاكر',847,748,{h:62,pad:34,s:19,c:'surface',tc:'primary-text',sh:[[1,2,0,.1],[12,22,-12,.3]]});f.T('١ من ١٣',{f:'d',s:26,x:330,y:752,lh:1.3});f.T('حوالي ١٠ دقايق',{s:16,x:330,y:784});return f}
export function A3p(){const f=new F('A3-review-phone',390,844);f.img(IM('cardsm'),0,0,390,844);f.I('x',342,52,26);f.T('١ من ١٣',{f:'d',s:23,x:24,y:48,lh:1.4});f.T('حوالي ١٠ دقايق',{s:15,x:102,y:53});
 f.T('Switching',{s:16,wt:600,r:334,y:150});f.T('أول مراجعة ليها',{s:15,c:'text-muted',x:56,y:151});f.T('اشرح «الهَب» بكلامك',{f:'d',s:40,lh:1.35,w:280,r:334,y:184});for(let i=0;i<4;i++)f.rect(56,374+i*50,278,1,{c:'field-border',op:.7});f.T('اكتب اللي فاكره',{f:'r',s:20,c:'text-muted',r:324,y:334});f.rect(332,338,2,28,{c:'primary'});
 f.B('قلتها في سري، ورّيني',366,672,{w:342,h:60,s:19});f.B('مش فاكر',366,746,{w:342,h:56,s:18,c:'surface',tc:'primary-text',sh:[[1,2,0,.1],[10,20,-12,.3]]});return f}
